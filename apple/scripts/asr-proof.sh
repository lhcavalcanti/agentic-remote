#!/bin/bash
# Explicit, isolated proof; --download also fetches any missing pinned models
# (~1.1 GB total). --transfer additionally exercises the HTTPS Zipformer path.
set -euo pipefail
cd "$(dirname "$0")/.."
work=.build/asr-proof
bash scripts/asr-bundle.sh
export AGENTIC_ASR_SDK=1
say -v Samantha -r 135 -o "$work/sample.wav" --data-format=LEI16@16000 \
    '[[slnc 2000]] The quick brown fox jumps over the lazy dog. Please open the window and turn on the light.'
swift run --scratch-path "$work/build" ASRProof "$@"
