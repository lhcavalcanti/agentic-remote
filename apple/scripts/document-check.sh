#!/bin/bash
# Exercise the app's actual WebKit implementation without opening the app or connecting to a hub.
set -euo pipefail
cd "$(dirname "$0")/.."
out=.build/document-sdk/page-test
bash scripts/document-bundle.sh "$out"
flags=(-parse-as-library -swift-version 6 -package-name DocumentCheck)
swiftc "${flags[@]}" -module-name AgenticKit -emit-module -emit-module-path "$out/AgenticKit.swiftmodule" \
    -c Sources/AgenticKit/LocalDocument.swift -o "$out/AgenticKit.o"
swiftc "${flags[@]}" -D LOCAL_DOCUMENT_RENDER_CHECK -I "$out" \
    Sources/AgenticRemote/LocalDocumentRenderer.swift Tests/Checks/LocalDocumentRendering.swift \
    "$out/AgenticKit.o" -o "$out/document-check"
"$out/document-check"
