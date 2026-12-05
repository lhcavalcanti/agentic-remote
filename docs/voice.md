# Voice

The microphone in a session composer and **Dictate to Oracle** turn speech into
text you can edit before sending. Transcription runs on your own computers:
the hub, or a paired computer you name. Oracle's spoken
[Conversation mode](oracle.md#conversation-mode) is separate and off by default.

## Live dictation

When the computer that transcribes audio runs the Parakeet engine, the
microphone in a session composer and **Dictate to Oracle** show the words in
the text box while you speak; Stop leaves the final text about a second later,
and Cancel takes the dictated words back out. The text box grows and keeps
the newest words in view. Nothing is sent until you send it: Enter, or Send,
while listening stops and sends the final words. The hub relays the stream to
that computer (itself, or the one named by
`AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER`), which decodes it with the warm
worker; audio and text stay in memory and are never logged.

One live stream runs at a time per transcription computer. Without the
Parakeet engine, with that computer offline or on an older release, with
another stream running, or in a browser without AudioWorklet, the microphone
records and uploads as before. See
[Live dictation](design/live-dictation.md) for the method and limits.

## Parakeet engine

Voice works out of the box: the computer that transcribes keeps Parakeet TDT
0.6B (Moondream's Parakeet Ultra post-training of NVIDIA's v3) loaded in a warm
worker process. On four CPU threads it turns a ten-second dictation into text
in about 0.7 s, where Whisper small, which loads its model for every
recording, took about 8 s on the same computer (see
[Comparing models](#comparing-models)).

`setup`, and so `update` and every promotion, installs the model before it
restarts the service, on any computer that may transcribe: a hub that
transcribes for itself, and every node, since a hub can name it in
`AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER`. It shows the CC-BY-4.0 notices before
downloading 487 MB, verifies the archive like the voice profiles, and activates
it in `<data dir>/models/oracle-voice/active/parakeet-ultra/` (671 MB; the data
directory is `~/.agentic-remote` unless `AGENTIC_REMOTE_DATA_DIR` names
another). A later setup reuses the verified model without network access, and
setup adds nothing to the environment file. To install or reactivate it by
hand, run `agentic-remote voice-install parakeet-ultra` and restart.

- A hub whose `AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER` names another computer
  downloads nothing. Only Linux x86-64 has a pinned model; on other platforms
  setup reports that it skipped the model.
- `setup --no-voice-model`, or `AGENTIC_REMOTE_VOICE_MODEL=off`, skips it, and
  setup keeps that setting for later setups and promotions; set it to `on` to
  install the model again. Opting out leaves an installed model in place,
  where `auto` still finds it.
- A download or verification failure is a warning, not a failed setup or
  promotion: `auto` transcribes with Whisper until a later setup succeeds, and
  the next setup retries. `agentic-remote doctor` reports the model as active,
  missing, skipped (and why), or failed at the last setup.
- `AGENTIC_REMOTE_TRANSCRIPTION_ENGINE` is `auto` (default), `whisper` or
  `parakeet`; any other value stops the service from starting. `auto` uses
  Parakeet when its model directory holds the model, otherwise Whisper, and
  logs which and why at startup. `AGENTIC_REMOTE_PARAKEET_MODEL_DIR` points
  either at another model directory instead of the installed one. Only the
  computer that transcribes reads these: a hub that sends recordings to another
  computer ignores its own and loads no model.
- A hub that transcribes for itself loads the model at startup. A node loads it
  on its first recording or live dictation and keeps it loaded, so a node that
  is sent no audio never spends the memory.
- `AGENTIC_REMOTE_PARAKEET_THREADS` sets its CPU threads, 1 to 16 (default 4,
  or fewer on a smaller CPU).
- The worker holds about 1.4 GiB of memory. It decodes one recording at a time
  with one more waiting; a third concurrent recording gets a `429`.
- Whisper stays the fallback, so keep `whisper-cli` and its model there too. A
  missing model, a worker that exits or stops responding, or a decode past its
  10-minute deadline sends the recording to Whisper, which gets 10 minutes of
  its own; when both fail, the `503` names both causes. A crashing worker
  restarts up to three times in ten minutes, and a missing model disables
  Parakeet until the next restart. A hub waits for the assigned computer
  longer than both deadlines together.
- Parakeet covers 25 European languages, including English and Portuguese.
  For other languages, set `AGENTIC_REMOTE_TRANSCRIPTION_ENGINE=whisper`.

## Comparing models

Settings → Models → Speech to text lists every speech-to-text model this
release runs, with its size, languages, licence, and whether the computer that
transcribes has it installed or in use. Each card rates **Speed** and
**Quality** in five steps and shows the numbers behind them: how long 10 s of
speech takes there, and the share of words wrong on clean English and
Portuguese speech, with noisy and interrupted clips scored apart.

**Measure on <computer>** times the committed FLEURS clips through the same
path a recording takes on that computer and keeps the result there. It runs
one model at a time, waits while a recording or live dictation is being
transcribed, and takes a few seconds for Parakeet and under two minutes for
Whisper. A model it has not measured says so instead of showing a number.
Oracle voice's streaming recognizers are listed but not measured yet. To
measure from a shell, run `node --import tsx scripts/measure-speech-models.ts`
in a checkout with that computer's transcription settings; see
[Speech-to-text models](design/speech-to-text-models.md).

## Transcribing on another computer

By default the hub transcribes audio itself, with the Parakeet model that setup
installs and with `whisper-cli` and its model as the fallback. Set
`AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER` to the name or id of a paired computer
to run transcription there instead:

```bash
AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER=workstation
```

The hub streams the recording to that computer's authenticated node API and
keeps nothing on disk; only the transcript comes back. Sessions, uploads, and
Knowledge are unaffected, and naming the hub's own computer matches the default.

- The engines and their models belong on the named computer, not the hub: a
  hub that names another computer downloads and loads no model.
- `setup` reads the assignment back from the environment file it replaces, so it
  survives updates. Clear it by deleting the line and re-running setup.
- An unpaired or offline computer fails the recording with a `503`; one on a
  release without the endpoint reports a `409`.
- The hub forwards at most two recordings at a time and leaves the rest of the
  admission to that computer's engine.

## Packaged media binaries

Audio transcription runs packaged `ffmpeg`/`ffprobe` binaries and verifies them
against known SHA-256 digests before use. A `503` mentioning packaged media
binaries means the digest did not match the table in
`server/transcription-service.ts` — expected after bumping `ffmpeg-static` or
`ffprobe-static`, and `pnpm test` reports the replacement digests.
