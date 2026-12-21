#!/bin/bash
# Prepare a static Apple silicon SDK at build time only. Never fetch model data.
set -euo pipefail
cd "$(dirname "$0")/.."
cache=.build/asr-proof
sdk="$cache/sdk-v2.0.4"
notice=THIRD-PARTY-NOTICES.txt
mode=${1:-prepare}
case "$mode" in
    prepare) mkdir -p "$cache" ;;
    resources|verify)
        app=${2:?Pass the staged app path}
        dest="$app/Contents/Resources/SpeechLicenses"
        if [ "$mode" = resources ]; then
            mkdir -p "$dest"
            install -m 644 "$notice" "$dest/$notice"
        else
            cmp "$dest/$notice" "$notice"
            nm -gU "$app/Contents/MacOS/AgenticRemote" | grep ' T _SherpaOnnxCreateOnlineRecognizer$' >/dev/null
            nm -gU "$app/Contents/MacOS/AgenticRemote" | grep ' T _SherpaOnnxCreateOfflineRecognizer$' >/dev/null
        fi ;;
    *) echo 'usage: bash scripts/asr-bundle.sh [resources|verify app]' >&2; exit 2 ;;
esac

valid() {
    test -f "$1" && test ! -L "$1" && test "$(shasum -a 256 "$1" | cut -d ' ' -f1)" = "$2"
}

fetch() {
    if ! valid "$1" "$2"; then
        local partial="$1.partial-$$"
        curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
            --max-time 240 --retry 2 -o "$partial" "$3"
        if ! valid "$partial" "$2"; then
            rm -f "$partial"
            echo "Digest mismatch for $1" >&2
            exit 1
        fi
        mv -f "$partial" "$1"
    fi
}

raw=https://raw.githubusercontent.com
if [ "$mode" = prepare ]; then
    test "$(uname -m)" = arm64
    fetch "$cache/sdk.tar.bz2" c59422852f4af8d8efbc797785b9e0c0b09c973b2fc01020b375f33b08e71d2c \
        https://github.com/k2-fsa/sherpa-onnx/releases/download/v2.0.4/sherpa-onnx-v2.0.4-osx-arm64-static-no-tts-lib.tar.bz2
    mkdir -p "$sdk"
    test ! -L "$sdk"
    tar -xjf "$cache/sdk.tar.bz2" -C "$sdk" --strip-components 1
    fetch "$sdk/c-api.h" 584fab7e0a2e5efc2655fcf181f5949bf2fb506fbec0994c042cdf57b3ed277b \
        "$raw/k2-fsa/sherpa-onnx/v2.0.4/sherpa-onnx/c-api/c-api.h"
fi

license() {
    case "$mode" in
        prepare) fetch "$sdk/$1" "$2" "$raw/$3" ;;
        resources) valid "$sdk/$1" "$2"; install -m 644 "$sdk/$1" "$dest/$1" ;;
        verify) valid "$dest/$1" "$2" ;;
    esac
}
license Apache-2.0.txt cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30 k2-fsa/sherpa-onnx/v2.0.4/LICENSE
license ONNX-Runtime.txt 2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c microsoft/onnxruntime/v1.28.2/LICENSE
license ONNX-ThirdPartyNotices.txt 0e07b95f3a8d6230037707c5c4a2b554d12c4cb67369669ac255635528ffcee2 microsoft/onnxruntime/v1.28.2/ThirdPartyNotices.txt
license utf8proc.txt 3b510150d34f248a221bb88e1d811238d6c6c18b51231822c42974c39bb07256 JuliaStrings/utf8proc/v2.12.0/LICENSE.md
license KissFFT.txt a2840585f8411be8e6826a31ef15ae65c950bd74a2437a73b013398a934ad0c6 mborgerding/kissfft/febd4caeed32e33ad8b2e0bb5ea77542c40f18ec/COPYING
license BSD-3-Clause.txt 4d6bcab46f27d6d0c878e8305d4bdcfe040d52bf6656b9771f04c9fb9902c0ed mborgerding/kissfft/febd4caeed32e33ad8b2e0bb5ea77542c40f18ec/LICENSES/BSD-3-Clause
license Kaldi.txt a682d6efd1ee5dee08a8e405c233c2c198ea70ae0718129daa83ab58cfe31c5d k2-fsa/kaldifst/v1.9.2/LICENSE
license OpenFST.txt 4300529197035fd3452350718a0b8cee984e9412c9932d7f35fcde849fc97a4b csukuangfj/openfst/v1.8.5-2026-11-21/COPYING
license SimpleSentencePiece.txt c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4 pkufool/simple-sentencepiece/v0.7/LICENSE
