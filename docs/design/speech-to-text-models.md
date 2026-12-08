# Speech-to-text models

## Status

Settings → Models → Speech to text lists each speech-to-text model this
release runs, its state on the computer that transcribes for the hub, and the
speed and quality its publishers measured. #767 first showed figures measured
on that computer; the owner asked for published benchmarks instead (#737,
2026-12-08), so the measurement runner, its cache, and its routes are gone.
Downloading, deleting, and switching models are #737's next part.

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

## Not covered

- Downloading, deleting, and switching models (#737).
- `scripts/transcription-benchmark.ts` still measures Parakeet on a checkout's
  fixture clips for developers; nothing shows its output.
