# Speech-to-text models

## Status

Settings → Models → Speech to text lists each speech-to-text model this
release runs, its state on the computer that transcribes for the hub, and the
speed and quality its publishers measured. #767 first showed figures measured
on that computer; the owner asked for published benchmarks instead (#737,
2026-12-08), so the measurement runner, its cache, and its routes are gone.
Since 3.4 Settings also downloads, deletes, and switches the models (#737);
see Managing models below.

## Goal

Choose between models with figures their makers published, as VoiceInk's
model library shows speed and accuracy, without inventing a figure or
presenting one measured elsewhere as measured here.

## How it works

```
browser (Settings)                hub                     transcribing computer
GET /api/transcription/models ─▶ local, or relay ─▶ /node-api/transcription/models
                                                   LocalTranscriptionModels: state per model
SpeechModelCard ◀─ SPEECH_MODEL_BENCHMARKS (shared/transcription-models.ts), by id and pinned build
```

1. The hub answers for itself, or asks the paired computer named by
   `AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER` over the node API, as live
   dictation's capabilities are routed. It validates the answer; a computer
   without the route gets "Update <computer>…", and an offline or unpaired
   one is named, with the catalogue still listed and every state unknown.
2. `LocalTranscriptionModels` (`server/speech-model-catalog.ts`) reports each
   catalogue model's state from the files it loads: Parakeet's model
   directory, and each voice profile's recognizer files where voice-install
   activates it. A model is **In use** when this computer transcribes with it,
   or when Oracle voice here runs it. The engine is Parakeet, reported as
   unavailable, with Parakeet not **In use**, when this computer has no model
   to load (missing, or rejected by its last setup) or its worker has failed.
3. The card takes the published figures from the catalogue the page was built
   with, matched by model id and pinned build, so they do not depend on the
   transcribing computer's release. A build the figures were not checked
   against shows "No published benchmark". A directory set by
   `AGENTIC_REMOTE_PARAKEET_MODEL_DIR` or Oracle voice's configuration counts
   as the pinned build only when it is where setup or voice-install put it,
   followed through links, whatever it is called; the list reports any other
   as the `custom` build, since its weights may differ.
4. Each model in the list carries `measurable: false`, because hubs on
   releases 2.16 to 3.2 require that field. Drop it once no host runs them.
   An older node's measurement fields are ignored and its `measurable` read
   as false, and the cache those releases kept,
   `<data>/transcription/model-measurements.json`, is no longer read; it is
   left in place, so a rollback still shows its figures.

## Choosing the figures

- Use the exact model when its maker or packager published figures for it.
  Otherwise use the model it was built from, and the card's caveat says so.
  Never compute a figure apart from turning a published real-time factor into
  times real time, and never show one without its source and date.
- **Speed** is times real time: seconds of audio one device transcribes per
  second. A streaming model whose source publishes no such figure shows how
  many live streams one device keeps up with at once instead.
- **Quality** is the error rate: the source's own average over several test
  sets when it publishes one, otherwise its hardest English test set, so a
  model measured only on clean read speech does not look better than one
  measured on meetings and calls. Its other figures (by language, or on an
  easier set) follow. Nemotron's average counts characters for Japanese and
  Korean, so it reads as word and character errors.
- Each figure names its hardware, or says that its source does not, so no one
  reads the Zipformer speed example's CPU into its quality figures.
- No meter or score: the figures come from different test sets and hardware
  (a B200, an H100, one CPU thread), so one scale would rank them misleadingly.
  The 5-step meters #767 used would also have put every model on the same step.

## Figures (read 2026-12-08)

| Model | Speed | Quality: word error rate | Source |
| --- | --- | --- | --- |
| Parakeet Ultra | 9,743× real time, LibriSpeech test-clean, one NVIDIA B200 GPU, 128 requests at a time | 5.80%, average of the Open ASR Leaderboard's 7 English test sets; FLEURS English 3.55%, Portuguese 3.96% | [Moondream model card](https://huggingface.co/moondream/parakeet-ultra), 2026-09-22 |
| Nemotron 3.5 streaming | 480 live streams at once, 160 ms chunks, one NVIDIA H100 GPU; the audio is not named | 10.00% word and character errors (characters for Japanese and Korean), FLEURS average of 19 locales, 160 ms chunks with the language given, hardware not stated; English 8.88%, Portuguese 6.10%; 10.67% detecting the language | [NVIDIA model card](https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b), 2026-06-04 |
| Zipformer English | 26× real time (real-time factor 0.038), one LibriSpeech clip, one CPU thread, int8 | 9.79%, LibriSpeech test-other, greedy search, hardware not stated; test-clean 3.94% | Speed: [sherpa-onnx documentation](https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html#csukuangfj-sherpa-onnx-streaming-zipformer-en-20m-2023-02-17-english); quality: [icefall model card](https://huggingface.co/desh2608/icefall-asr-librispeech-pruned-transducer-stateless7-streaming-small), 2023-02-12 |

- Every figure is for the weights this app ships. Moondream's and NVIDIA's
  ran full-precision models on datacenter GPUs; this app runs int8
  sherpa-onnx builds on the CPU, which is slower. The int8 Parakeet build's own
  card measures FLEURS English at 8.51% with its own harness, a reminder that
  harnesses and text normalization move these numbers.
- The Open ASR Leaderboard lists Parakeet Ultra at 5.32%: Moondream's
  self-reported mean over eight sets, including whole TED-LIUM talks. The
  card's 5.80% average leaves that long-form set out, as its source does.
- Nemotron publishes no real-time factor, only how many streams one H100
  serves. Zipformer's only published speed is the sherpa-onnx documentation's
  example run on one clip, so it says so.

## Managing models

```
browser          hub /api/transcription/pinned-models/:id/{download,use}, DELETE …/:id[/download]
                  └─ local, or the paired computer's /node-api/transcription/models/… (pairing token, no browser Origin)
transcribing computer
  SpeechModelDownloads   pinned asset → <data>/models/speech/.staging-*/ → checked → unpacked → renamed into <data>/models/speech/<build>
  SpeechModelManager     use: load beside the current model, wait for quiet, swap, then write <data>/transcription/active-model.json
  SwitchableSpeechWorker the one worker recordings and live dictation call; the swap replaces what it runs
```

- **Download** fetches only the speech-to-text archive pinned in the model's
  profile (`server/speech-model-assets.ts`, kept in step with
  `config/oracle-voice-profiles.json` by a test), over HTTPS, redirects
  included. It checks the disk first (archive + unpacked size + 100 MB),
  streams under the pinned size while hashing, and unpacks with the very
  Python `voice-install` runs (`server/speech-model-archive.ts`, kept
  identical by a test): regular files and directories only, no escaping
  paths, and the pinned entry count and size. Only a checked tree is renamed
  into place; staging and trash directories are removed after a failure and
  at the next start, and the extractor ends with the server that started it
  (at once on Linux, where the kernel kills it; within 0.2 s elsewhere), so
  nothing unpacks after a crash. One download runs at a time. It can be
  cancelled until the checked model is being put in place, and a cancel
  answers once the download has stopped.
- **Use** builds a worker for the chosen model and starts it while the
  current one keeps serving. Once nothing is being transcribed (recordings or
  live dictation, which a switch never interrupts), it swaps them, stops the
  old worker, and writes the choice. A model that fails to load or stops
  before it takes over, or a computer that stays busy for 10 minutes, leaves
  the current model in place. Only a copy found where setup, voice-install,
  or Settings put it can be used: setup's Parakeet does not count once setup
  has failed to verify it (as `auto` has it; a forced `parakeet` engine still
  loads it), but a copy Settings downloaded does.
  At start, an installed chosen model replaces the environment's default; a
  missing one is logged and the default applies. Releases before 3.4 ignore
  the file, so a rollback returns to the default.
- **Delete** moves a model Settings downloaded aside into a trash directory,
  then removes it. The model in use (even after its worker failed), one being
  switched to, one Oracle voice loads, and models setup, voice-install, or
  `AGENTIC_REMOTE_PARAKEET_MODEL_DIR` put there are kept: setup reinstalls
  the default, and voice-install's profiles belong to Oracle voice. Nothing
  can start using a model while it is being deleted.
- **Streaming models transcribe** through the same worker: Nemotron and
  Zipformer load as sherpa-onnx online recognizers that decode each window as
  a finished stream, with 0.4 s of trailing silence. On the committed clips,
  Zipformer missed a window's first two seconds unless primed with a second
  of silence, which it now is; Nemotron did not need it, and detects the
  language itself since dictation names none. Zipformer writes in capitals,
  which become lower case with "I" kept. Nemotron's int8 160 ms build ran at
  about real time on development's CPU with 4 threads, so it suits
  recordings better than live dictation there. A recording therefore gets
  twice its length with either streaming model (at least Parakeet's ten
  minutes), and a hub waits for the longest such recording.
- **The page** runs one change at a time, keeps showing a download or switch
  through a moment the computer is out of reach, names the model in use as
  the engine, and asks again whether live dictation works once another model
  takes over.

## Not covered

- `agentic-remote doctor` still checks only Parakeet, the default model.
- `scripts/transcription-benchmark.ts` still measures Parakeet on a checkout's
  fixture clips for developers; nothing shows its output.
