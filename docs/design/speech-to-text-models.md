# Speech-to-text models

## Status

Implements #767: Settings → Models → Speech to text lists each
speech-to-text model this release runs and how fast and how accurately it
transcribed on the computer that transcribes for the hub. Downloading,
deleting, and switching models are #737; each card leaves room for them.

## Goal

Choose between models with numbers measured where they run, as VoiceInk's
model library does with its speed and accuracy meters, without inventing a
figure for a model that was never measured there.

## How it works

```
browser (Settings)          hub                                transcribing computer
GET  /api/transcription/models ─▶ local, or relay ─▶ /node-api/transcription/models
POST /api/transcription/models/measure ─────────▶ /node-api/transcription/models/measure
                                                   SpeechModelMeasurements (one at a time)
                                                   └─ the recording path: upload, ffprobe,
                                                      ffmpeg, then Parakeet or Whisper
                                                   <data>/transcription/model-measurements.json
```

1. The hub answers for itself, or asks the paired computer named by
   `AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER` over the node API, as live
   dictation's capabilities are routed. It validates the answer; a computer
   without the routes gets "Update <computer>…", and an offline or unpaired
   one is named, with the catalogue still listed and every state unknown.
2. `LocalTranscriptionModels` (`server/speech-model-catalog.ts`) reports each
   catalogue model's state from the files it loads: Parakeet's model
   directory, the configured Whisper model and `whisper-cli`, and each voice
   profile's recognizer files where voice-install activates it. A model is
   **In use** when this computer transcribes with it, or when Oracle voice here
   runs it. A model that is no longer installed shows no earlier numbers.
3. **Measure on <computer>** starts `SpeechModelMeasurements`
   (`server/speech-model-measurement.ts`). It reads and verifies the committed
   clips (`fixtures/voice`, which releases carry), waits while a recording or
   live dictation is being transcribed, loads the model, decodes an untimed
   warm-up clip, then times every clip from upload to transcript. The
   recording service and live dictation count the work they start, so a clip
   during which any started, however briefly, is measured again. Waiting and
   repeated clips share a 10-minute budget, after which the measurement gives
   up. On a node that has not loaded Parakeet yet, measuring loads it, as a
   first recording would. `server/speech-model-engines.ts` measures
   Parakeet with the warm worker that already transcribes, or loads one just
   for the measurement, and Whisper through `whisper-cli`, each with a
   transcription service of its own whose job files never meet a recording's.
4. The result replaces that model's previous one in a small versioned JSON
   file in the data directory. It names the model id and version, engine,
   threads, time, and each clip's timing and word errors; never audio or
   recognized text. A failure keeps the previous result and is shown on the
   card.

`scripts/measure-speech-models.ts` runs the same module from a checkout, for
the computer's installed models, and writes where the server reads.

## Meters

| Step | Speed: real-time factor | Quality: clean word error rate |
| ---: | --- | --- |
| 5 | 0.10 or less | 5% or less |
| 4 | up to 0.20 | up to 10% |
| 3 | up to 0.35 | up to 15% |
| 2 | up to 0.60 | up to 25% |
| 1 | above 0.60 | above 25% |

- **Speed** is processing time over audio time, pooled over every clip, and
  is also stated as how long 10 s of speech takes. It includes what a
  recording pays on that computer: probing, conversion, and for Whisper
  loading the model on every run.
- **Quality** is word edits over reference words on the four clean FLEURS
  clips, English and Portuguese together and each apart. The other clips
  (pink and white noise, a second voice, a false start and restart, silence)
  are scored apart and shown under the meters, because they would otherwise
  decide the score: on development, Parakeet heard nothing in the noisy
  English clip, which alone adds 10 errors to the 77 words of clean speech.
  Words heard in silence count against those clips.
- Bounds are inclusive, live in `shared/transcription-models.ts`, and change
  only with evidence from measurements, recorded here.

## Evidence

Measured on development (6 logical CPUs) on 2026-12-05 with
`scripts/measure-speech-models.ts`, holding the host's gate lock so no test run
shared the CPU:

| Model | Threads | Speed | 10 s of speech | Quality: clean WER (en, pt) | Harder clips |
| --- | ---: | --- | ---: | --- | ---: |
| Parakeet Ultra | 4 | 5 of 5, 0.07× | 0.7 s | 4 of 5, 5.2% (8.8%, 2.3%) | 45.5% |
| Whisper small | 3 | 1 of 5, 1.27× | 13 s | 4 of 5, 7.8% (11.8%, 4.7%) | 56.8% |

Whisper spends about 7 s of every clip loading its model, which a recording
pays too, so its factor is worst on short clips. Parakeet heard nothing in the
noisy English clip and missed most of the false start, which is why the
harder clips are kept out of the quality step: counted in, they would put
Parakeet at 2 of 5 (19.8%) and Whisper at 1 of 5 (25.6%), and the English rate
would mostly measure the corpus's three hard English clips. Nine clips are a
rough comparison between models on one computer, not a benchmark: one word is
1.3 points of the clean rate.

## Not covered

- Oracle voice's streaming recognizers (Nemotron 3.5, Zipformer English) are
  listed but not measured yet: their engine needs a voice besides the
  recognizer.
- No published figures are shown. One would have to cite its source and be
  labelled as published, never as measured here.
- Downloading, deleting, and switching models (#737).
