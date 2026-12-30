# Voice

The microphone in a session composer and **Dictate to Oracle** turn speech into
text you can edit before sending. Transcription runs on your own computers:
the hub, or a paired computer you select. Oracle's spoken
[Conversation mode](oracle.md#conversation-mode) is separate and off by default.

## Live dictation

When the computer that transcribes audio runs the Parakeet engine, the
microphone in a session composer and **Dictate to Oracle** show the words in
the text box while you speak; Stop leaves the final text about a second later,
and Cancel takes the dictated words back out. The text box grows and keeps
the newest words in view. Nothing is sent until you send it: Enter, or Send,
while listening stops and sends the final words. The hub relays the stream to
the selected transcription computer, which decodes it with the warm worker;
audio and text stay in memory there and are never logged.

With UI v2 on, bars beside **Listening** show the microphone level from
the same audio capture. Reduced motion uses a segmented level meter instead
of a scrolling waveform.

The screen stays on while the microphone is in use, where the browser can keep
it on (iPhone from iOS 16.4, and 18.4 for an app on the Home Screen).

An iPhone or iPad asks for the microphone once each time the app on the Home
Screen is opened. So that it does not ask before every recording, the
microphone stays ready, muted, for up to five minutes after one, and the orange
dot can stay on that long; leaving the app turns it off. In a Safari tab, set
Microphone to Allow in the website settings and it stops asking. Other browsers
that ask each time keep it ready the same way; Settings > Speech to text says
how yours stops asking.

## When a recording is cut off

If the phone locks, the page closes, the connection breaks, or the text cannot
be made, what you said is not lost. This browser keeps the audio of every dictation and
recording until its text is in the message box. If the text never came, a row
above that message box says "Recording from 4:12 PM wasn't finished (0:42)."
and why, where that is known. A recording in which nothing was said leaves no
row.

- **Get the text** transcribes it and adds the text to your message. After a
  broken connection, the words that were already there appear twice.
- **Discard** deletes it.

Nothing is sent until you choose. The audio stays on that device, for up to 24
hours: it is deleted once you have its text, when you discard it, or the next
time you open the app after that. Oracle's Conversation keeps no audio.

## Limits of live dictation

One live stream runs at a time per transcription computer. With that computer
offline or on an older release, with another stream running, or in a browser
without AudioWorklet, the microphone records and uploads as before. Without a
working Parakeet model there, the reason is announced and a recording fails
too, with recovery steps. See
[Live dictation](design/live-dictation.md) for the method and limits.

## Parakeet engine

Voice works out of the box: the computer that transcribes keeps Parakeet TDT
0.6B (Moondream's Parakeet Ultra post-training of NVIDIA's v3) loaded in a warm
worker process. On four CPU threads it turns a ten-second dictation into text
in about 0.7 s (see [Comparing models](#comparing-models)).

`setup`, and so `update` and every promotion, installs the model before it
restarts the service, on any computer that may transcribe: a hub that
transcribes for itself, and every node, since a hub can name it in
`AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER`. It shows the CC-BY-4.0 notices before
downloading 487 MB, verifies the archive like the voice profiles, and activates
it in `<data dir>/models/oracle-voice/active/parakeet-ultra/` (671 MB; the data
directory is `~/.agentic-remote` unless `AGENTIC_REMOTE_DATA_DIR` names
another). A later setup reuses the verified model without network access, and
setup adds nothing to the environment file. To install or reactivate it by
hand, run `agentic-remote voice-install parakeet-ultra` and restart. It will not
replace an installed copy that fails its integrity check: move
`<data dir>/models/oracle-voice/profiles/parakeet-ultra` aside first.

- A hub whose `AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER` names another computer
  downloads nothing. Only Linux x86-64 has a pinned model; on other platforms
  setup reports that it skipped the model.
- `setup --no-voice-model`, or `AGENTIC_REMOTE_VOICE_MODEL=off`, skips it, and
  setup keeps that setting for later setups and promotions; set it to `on` to
  install the model again. Opting out leaves an installed model in place,
  where `auto` still finds it.
- A download or verification failure does not block setup, promotion, or chat.
  Voice is unavailable without a working model. The next setup retries, and
  `agentic-remote doctor` reports the model as active, missing, skipped, or failed.
- `AGENTIC_REMOTE_PARAKEET_MODEL_DIR` overrides the installed model directory.
  Repair that directory or clear the override if the custom model is broken.
  `AGENTIC_REMOTE_TRANSCRIPTION_ENGINE` still accepts `auto` (default) or
  `parakeet`; any other value stops the service from starting. The retired
  `whisper` value warns and behaves like `auto`, and the old
  `AGENTIC_REMOTE_WHISPER_*` settings are ignored; `agentic-remote doctor`
  warns about both until setup drops them. A hub that sends recordings
  elsewhere ignores these settings and loads no model.
- A hub that transcribes for itself loads the model at startup. A node loads it
  on its first recording or live dictation and keeps it loaded, so a node that
  is sent no audio never spends the memory.
- `AGENTIC_REMOTE_PARAKEET_THREADS` sets its CPU threads, 1 to 16 (default 4,
  or fewer on a smaller CPU).
- The worker holds about 1.4 GiB of memory. It decodes one recording at a time
  with one more waiting; a third concurrent recording gets a `429`.
- If the model or worker is unavailable, or a decode exceeds ten minutes,
  recordings return `503` with recovery guidance. A crashing worker can restart
  up to three times in ten minutes.
- Parakeet covers 25 European languages, including English and Portuguese.
  There is no separate engine for other languages.

## Comparing models

Settings → Models → Speech to text lists every speech-to-text model this
release runs, with its size, languages, licence, and whether the computer that
transcribes has it installed or in use. Each card shows the **Speed** and
**Quality** the model's maker or packager published, with the test set, the
hardware, and a link to the source. They are not measured on your computer:
most were measured on datacenter GPUs at full precision, while this app runs
int8 builds on the CPU. A model without a published figure says so; see
[Speech-to-text models](design/speech-to-text-models.md) for the sources and
how the figures were chosen.

From 3.4 the same page downloads a model from its pinned source, switches
recordings and live dictation to it without a restart (after any recording
or dictation in progress ends), and deletes a model it downloaded. The
choice is kept on the computer that transcribes, in
`transcription/active-model.json` in its data directory; without it, the
default model applies. Parakeet Ultra came with setup and stays.

## Transcribing on another computer

By default the hub transcribes audio with the Parakeet model that setup installs.
In **App settings → Oracle → Audio computers**, choose **Dictation and
transcription** to use a paired computer instead. This setting is independent
of the **Conversation** selection.

The hub streams the recording to that computer's authenticated node API and
keeps nothing on disk; only the transcript comes back. Sessions, uploads, and
Knowledge are unaffected.

- The engine and model belong on the computer that transcribes. If a
  delegating hub has not loaded its own engine, install the model there and
  restart after switching transcription back to it.
- The legacy `AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER` setting is imported once.
  An ambiguous, missing, or previously detached pairing requires explicit
  selection. Setup uses the saved owner after that.
- Removing or replacing the selected computer stops forwarding audio, even if
  the replacement keeps the same name. An offline computer or an older release
  without the endpoint also fails explicitly rather than using another computer.
- The hub forwards at most two recordings at a time and leaves the rest of the
  admission to that computer's engine.

## Packaged media binaries

Audio transcription runs packaged `ffmpeg`/`ffprobe` binaries and verifies them
against known SHA-256 digests before use. A `503` mentioning packaged media
binaries means the digest did not match the table in
`server/transcription-service.ts` — expected after bumping `ffmpeg-static` or
`ffprobe-static`, and `pnpm test` reports the replacement digests.
