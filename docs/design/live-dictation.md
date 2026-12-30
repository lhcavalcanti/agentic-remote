# Live dictation

## Status

Implements #722 on top of the Parakeet worker from #721. It does not replace
record-and-upload dictation, which remains the fallback, and it is separate
from Oracle Conversation mode: nothing it hears is sent to Oracle or spoken.
Since #736 it works out of the box: setup installs the Parakeet model on every
computer that transcribes, and the default `auto` engine finds it.

## Goal

Words appear in the session composer and in **Dictate to Oracle** while the
user speaks, and the final text is ready about a second after Stop. Speech is
decoded on the computer that transcribes audio for the hub, by the warm
Parakeet worker, and no computer stores audio, partial text or transcripts.
The browser keeps the audio until its text is in the draft.

## How it works

```
browser                         hub                           transcription computer
AudioWorklet → 16 kHz PCM16 ──▶ /api/dictation (ticket) ──▶ /node-api/dictation (node token)
100 ms frames                   relay: checks and bounds      LiveDictationHost
                                every message                 LiveDictationSession
draft span at the caret ◀────── text / final ◀──────────────  word agreement over Parakeet passes
```

1. The microphone control asks `GET /api/dictation/capabilities`. When the
   transcription computer can stream, it takes a ticket for its captured
   pairing (`POST /api/dictation/pinned-tickets`) and opens the `/api/dictation`
   WebSocket. A hub without the pinned ticket route cannot start that capture;
   the browser does not retry through the legacy ticket route.
2. The hub sends the stream to the exact pairing selected for Dictation, or
   to itself if selected. A paired computer is reached over its authenticated
   node API; the hub only relays.
3. That computer runs one `LiveDictationSession` per stream. About every
   750 ms it decodes the audio from a second before the last confirmed word
   to the end, plus a second of silence, with the worker's idle-only
   `tryDecode`, so it never queues behind a recording being transcribed.
4. Word agreement confirms the words two consecutive passes agree on
   (LocalAgreement-2); the rest of the latest pass is tentative. Each change
   goes back as `text`: the newly confirmed words, and the tentative words
   that replace the last ones.
5. At Stop, a stream of 12 s or less is decoded whole for its final text. A
   longer one keeps its confirmed words verbatim and decodes only the tail.

VoiceInk's local Parakeet live text (`Beingpax/VoiceInk@b5d1be9`, GPLv3)
uses the same method. It is a design reference only; no code was copied.

## Word agreement

| Parameter | Value |
|---|---|
| Pass interval | 750 ms; a pass needs 500 ms of new audio and 400 ms of unconfirmed audio |
| Lead-in | Each window starts 1 s before the last confirmed word |
| Padding | 1 s of zeros after every window |
| Alignment | A pass is lined up with the confirmed text by finding the last confirmed word again by its text, within 0.3 s of where it was; failing that, words starting more than 0.12 s before the confirmed end are old |
| Agreement | Longest common prefix of the two latest hypotheses after the confirmed text, compared case- and punctuation-blind; the newest spelling is kept |
| Window bound | Past 15 s of unconfirmed audio, tentative words ending 5 s before its end are confirmed |
| Silence | 2 s or more of unconfirmed audio without a word moves the confirmed end to 0.5 s before the window's end |
| Pass timeout | 10 s; three failed passes in a row end the stream with its confirmed text |
| Final text | Whole decode up to 12 s of audio; otherwise confirmed words plus a tail decode from the same lead-in |
| Memory | Once a stream is longer than 12 s, audio before the next window is dropped |

Words come from the per-token `timestamps` and `durations` Parakeet returns:
a token starting with a space starts a word, and punctuation joins the word
before it. A word ends no later than the audio in its window; the last
token's duration otherwise runs on into the padding.

Parakeet drops or garbles a word that starts right at the beginning of its
window. Starting each window at the first tentative word, as a first version
did, lost words on real speech: a pass that missed the word at its start
moved the next window past it for good. The lead-in keeps every unconfirmed
word in context. Durations are not trusted for alignment either, because a
word's duration runs on through the pause after it; when two passes confirm
a word, the earlier of their end times counts.

## Stream limits and policies

| Limit | Value |
|---|---|
| Sample rate | 16 kHz mono PCM16 |
| Frames | 100 ms (3,200 bytes) recommended; a frame over 32 KiB is fatal `frame_too_large` |
| Max stream audio | 15 min; reaching it ends the stream with a `final` and `{ reason: 'duration_limit' }` |
| Backlog | Inbound frames waiting at the session plus relay `bufferedAmount` ≤ 384,000 bytes (12 s); over it is fatal `backpressure` |
| Heartbeats | Every 5 s both ways; 15 s without any frame or heartbeat is fatal `stalled` |
| Stop → final timeout | 30 s server side; the client waits 35 s, then keeps the committed text and shows the error |
| Concurrency | At most one active live stream per transcription computer. A second `start` gets fatal `busy`, and that client falls back to record-and-upload. The node enforces it; the hub also tracks it to fail fast. |
| Tickets | A separate `VoiceTicketStore` instance (30 s TTL, single use, origin/address bound) |
| Engine warm-up | A hub that transcribes for itself starts the worker at startup; a node starts it for its first recording or stream and keeps it loaded. Until then capabilities report it as live. A stream started while the worker is still starting waits up to 60 s for it; a stopped worker, before its first use or after a crash, is started first. The browser waits 75 s for `ready`, so a hub that takes 10 s to reach the node still outlasts the warm-up |

Audio frames reuse the Oracle voice codec (`shared/oracle-voice.ts`) as
microphone frames of generation 1, numbered from 1 with no gaps; a gap or a
repeat is fatal `protocol`. Control messages are version 1 JSON
(`shared/dictation.ts`): the browser sends `start`, `stop`, `cancel` and
`heartbeat`; the computer answers `ready`, `text`, `final`, `error` and
`heartbeat`.

## In the composer

- Dictated text is a span at the caret, replacing any selection. Confirmed and
  tentative words are both in the text box; the span is redrawn on each
  update, with a space only where the words would otherwise touch.
- The text box shows the draft with the span while dictating. The saved draft
  follows with the confirmed words as they come, and with the tentative ones
  too when the page is hidden, so a page the phone ends keeps them.
- An edit beside the span is kept and the span moves with it. An edit that
  touches the dictated words hands the text over: dictation is cancelled, the
  user's text stays, and "Dictation stopped" is announced.
- The microphone control becomes **Stop dictation**, with **Cancel
  dictation** beside it and a status that says *Connecting…*, *Listening ·
  0:07* or *Finishing…*. The composer has an accent edge, grows with the words
  up to its maximum height, and past it keeps the newest words in view, also
  when they push text that follows them down, unless the reader scrolled away
  from them. Before such text, their line is measured on a hidden copy of the
  box that wraps the same way.
- Enter, Send, Ctrl/⌘+Enter and Queue stop dictation and, once the final text
  arrives (*Finishing…*), send or queue it as they would typed text. Nothing
  is sent if dictation is cancelled or fails, if another session was opened
  meanwhile, or if Oracle was closed; the text stays in the draft.
- On a desktop, a click on the microphone hands the keyboard to the text box
  once listening begins, and a click on Stop leaves it there, so Enter sends
  without a click into the box first. Otherwise the clicked button would hold
  the keyboard in Chromium, where Enter only stops, and Safari would drop it.
  Started from the keyboard, the microphone keeps focus, so pressing again
  stops; a phone keeps its keyboard down. The hand-off waits for listening, so
  a start that falls back to recording leaves the text box alone, and it is
  skipped if the keyboard was moved elsewhere meanwhile.
- Stop puts the final text in the span. Cancel restores the draft and any
  selection it replaced, keeping edits made beside the span.
- The saved draft can still change underneath, as when a send that failed
  gives its words back. Every save keeps that change: text added before or
  after the draft saved last stays around the result, a change elsewhere in it
  stays where it is, and any other keeps the saved draft with the dictated
  words after it.
- Asking a side question and editing a queued message wait until dictation
  ends.
- When a stream ends without its final text, the confirmed words stay,
  "Dictation stopped" is announced, and the whole recording is transcribed
  ([Nothing said is lost](#nothing-said-is-lost)). A failure before anything was
  heard shows in the composer's error area.
- Opening another session stops dictation, and its final text goes into the
  draft of the session it started in.
- **Dictate to Oracle** works the same way on Oracle's message. Closing the
  panel stops dictation and keeps its text.
- Losing the microphone, the page going to the background, or the audio
  session being interrupted (an iPhone call or lock) stops dictation, keeps
  the confirmed words and announces "Dictation stopped: the microphone was
  interrupted".

## Nothing said is lost

```
microphone ─▶ memory ─────────────┐
     │  2 s batches               ▼ no final text, or the upload failed
     └─────▶ IndexedDB ──▶ transcribeAudio(WAV or recording, same pairing) ─▶ draft
              (survives the page)                                             │
                    ▲──────────────── deleted once the text is there ─────────┘
```

`src/dictation/voice-recordings.ts` keeps every recording and dictation until
its text is in the draft; `recording-store.ts` is the IndexedDB part. The
record-and-upload paths of the composer and Oracle use it too.

| Moment | What happens |
|---|---|
| The final text or the upload's text arrives | It goes into the draft; the audio is deleted |
| The stream ends without it (closed, stalled, timed out, too slow, engine failed), or the upload fails | The row says "Transcribing what you said…"; the whole recording is transcribed once the page is visible, with four more tries over 52 s while the hub does not answer |
| That fails too, or is refused | The row says "Not transcribed" with **Try again** and **Discard**; the reason shows with the composer's errors |
| The page was ended meanwhile | The next page finds the audio ("Transcribing a recording that was cut off…") and does the same for that session or Oracle |
| Cancel, Discard, or an edit that takes the words over | The audio is deleted |
| 24 hours passed | It is deleted when a page starts |

- Dictated audio is 16 kHz PCM, 15 minutes at most (28.8 MB). It is sent as WAV
  files of up to five minutes, split at a pause, because the transcriber takes
  25 MB and Dev Tunnels 16 MB at once. Files already transcribed are not sent
  again.
- The transcript replaces the dictated words where they are unedited. Once they
  were edited or sent, only what was said after them is added at the end; where
  the two were heard differently a word may come twice, never be left out.
- It waits until nothing else is dictated or rewritten in that box.
- A Web Lock per recording keeps other tabs off it, also from deleting it.
- Without storage, or when it is full, the audio is in memory only.

## Microphone and screen

Live dictation, recording, and Oracle's recording and Conversation share two
small modules.

`src/keep-awake.ts` holds a screen wake lock from the tap until the last
capture ends. A browser drops the lock of a page it hides, so it is requested
again when the page returns. iPhones have it from iOS 16.4, and in an app on the
Home Screen from 18.4. Safari grants a page's first request only in a tap, and
older versions every request, so a recording that takes over from live
dictation keeps the lock dictation got.

`src/microphone.ts` opens the microphone. Each capture used to open and stop
its own, so an iPhone asked every time: Safari forgets the permission about a
minute after capture ends, but not while a track is live, even a disabled one.

| When a capture ends | The microphone |
|---|---|
| The permission is `granted` | Stops, as before |
| It is `prompt`, or the browser does not say | Stays on, muted, for up to 5 minutes; the next capture gets it without a question |
| The page is hidden or goes away, the track ends, or the system mutes it | Stops at once |
| It arrived after its capture was cancelled | Stops at once |

Safari reports `granted` while it captures and for that minute after, even when
it will ask again, so a `prompt` seen earlier on the page stands for that long,
unless that answer itself changed, as it does when the person sets Microphone to
Allow in the website settings. An app on the Home Screen still asks once each
time it is opened (WebKit bug 327237).

## Fallback

| Situation | Result |
|---|---|
| The transcription computer has no working Parakeet model | The reason is announced; a recording sent to the same computer also fails with recovery guidance |
| That computer is unpaired or offline | Records and uploads ("… is offline") |
| That computer runs a release without live dictation | Records and uploads ("Update … to use live dictation") |
| Another live stream is running there | Records and uploads ("… already in use") |
| The browser has no AudioWorklet, or its audio does not start | Records and uploads, without asking for the microphone twice |
| Microphone permission is denied | Shows the error; recording would fail the same way |
| Three passes fail in a row, or the final decode fails or times out | Keeps the confirmed words and transcribes the recording |
| The connection stalls, drops, or falls 12 s behind | Keeps the confirmed words and transcribes the recording |

## Privacy

Audio, partial text and final text exist only in memory on the transcription
computer. The requesting browser keeps the words in the draft, and the audio in
its own storage until the words are there, for a day at most. Text goes only to
the socket that sent the audio. The hub relays without storing. Logs carry the stream ID, audio
seconds, pass count, first-text and final latency, and the outcome, never
text. Nothing is submitted to Oracle and nothing is spoken.

## Measured results

`scripts/live-dictation-benchmark.ts` streams the clean voice fixtures in real
time, in 100 ms frames, through an in-process hub and paired node to the
node's Parakeet worker. It explicitly selects the node's new pairing in the
hub's settings after pairing, then compares the final text with the batch
engine's on the same audio. It also dictates the four clips joined by 0.5 s pauses
(35.5 s), three times. On development (Xeon W-2235, 4 threads, Parakeet Ultra
int8):

| Measure | Result | Target |
|---|---|---|
| First text after speech starts, p50 | 523 ms (clips 388–1,231 ms) | ≤ 1.5 s |
| Stop → final text, 35.5 s dictation, p50 | 251 ms (clips 334–815 ms) | ≤ 1 s |
| Word errors, the four clips | 4 of 77 words, the same as batch | ≤ batch |
| Word errors, 35.5 s dictation | 3 of 77 words per run; batch 34 of 77 | ≤ batch |

Three clips are 12 s or shorter and end with a whole decode; the 12.9 s one
ends with its confirmed words and a tail decode, and matched the batch text as
well. On the long dictation, live dictation did far better than the batch
engine, whose decode of the same audio dropped its English half. The one word
it lost there ("bhajans", where one speaker stops and another starts after the
pause) was left out by two passes in a row.

```bash
AGENTIC_REMOTE_PARAKEET_MODEL_DIR=<model directory> \
  node --import tsx scripts/live-dictation-benchmark.ts [--runs 3] [--show-text]
```
