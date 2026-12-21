#!/bin/bash
# Use only the official self-contained release (the same version as the web reader).
# No package manager, install hooks, dynamic imports or runtime asset downloads.
set -euo pipefail
resources=${1:?Usage: bash scripts/document-bundle.sh RESOURCES [verify]}
mode=${2:-bundle}
dest="$resources/LocalDocuments"
cache="$(dirname "$0")/../.build/document-sdk"
archive="$cache/mermaid-12.4.1.tgz"
digest=451500a73f3f24f6c973ba489dd12cdefa393511d14c3425037b5ba022a34dd6
url=https://registry.npmjs.org/mermaid/-/mermaid-12.4.1.tgz

verify() {
    test -f "$1" && test ! -L "$1" && test "$(shasum -a 256 < "$1" | cut -d ' ' -f1)" = "$2"
}

case "$mode" in
    bundle)
        mkdir -p "$cache" "$dest"
        test ! -L "$cache" && test ! -L "$dest" || exit 1
        if [[ ! -e "$archive" ]]; then
            part="$archive.partial-$$"
            trap 'rm -f "$part"' EXIT
            curl --disable --fail --silent --show-error --proto '=https' --retry 2 --max-time 180 \
                --output "$part" "$url"
            verify "$part" "$digest" || { echo "Mermaid download failed verification" >&2; exit 1; }
            mv "$part" "$archive"
        fi
        verify "$archive" "$digest" || { echo "Invalid Mermaid archive: $archive" >&2; exit 1; }
        ;;
    verify) test ! -L "$dest" ;;
    *) echo "Usage: bash scripts/document-bundle.sh RESOURCES [verify]" >&2; exit 2 ;;
esac

asset() {
    local path="$dest/$2"
    if [[ "$mode" = bundle ]]; then
        test ! -L "$path"
        tar -xOzf "$archive" "package/$1" > "$path"
        chmod 644 "$path"
    fi
    verify "$path" "$3" || { echo "Invalid document resource: $path" >&2; exit 1; }
}

asset dist/mermaid.min.js mermaid.min.js 9b5293fd4b93ee841010d1089147c585d2a29a7f9605070d2a0d8d3c32f90820
asset LICENSE Mermaid-LICENSE.txt ec9fb67dcb25eccc416ed56e1aab819222c805a2a4bfe4cb19e7556bf2ffde80
asset THIRD_PARTY_NOTICES Mermaid-THIRD-PARTY-NOTICES.txt f02144da250c3edd48ec98363e65b5504d9d3470f6d18e830b20800b33f9b6d6
