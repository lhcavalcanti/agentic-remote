#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
swift build --product LoginChecks
checks="$(swift build --show-bin-path)/LoginChecks"
app="$(mktemp -d "$PWD/.build/relaunch.XXXXXXXX")/Relaunch.app"
id="local.synthetic.relaunch.$(uuidgen)"
mkdir -p "$app/Contents/MacOS"
plist="$app/Contents/Info.plist"
plutil -create xml1 "$plist"
plutil -insert CFBundleIdentifier -string "$id" "$plist"
plutil -insert CFBundleExecutable -string Relaunch "$plist"
plutil -insert CFBundlePackageType -string APPL "$plist"
plutil -insert LSBackgroundOnly -bool YES "$plist"
sign() {
    cp "$1" "$app/Contents/MacOS/Relaunch"
    plutil -replace CFBundleVersion -string "$2" "$plist"
    codesign --force --sign - --entitlements Resources/App.entitlements "$app"
    codesign --verify --strict "$app"
    codesign -dv --verbose=2 "$app" 2>&1 | grep -E '^(Identifier|Signature|TeamIdentifier|CDHash)='
}
failed=0
for platform in mac phone; do
    sign "${1:-$checks}" 1
    "$app/Contents/MacOS/Relaunch" --cold "$platform-login"
    sign "$checks" 2
    for step in replace restore commit temporary reopen interrupt blocked blocked; do
        "$app/Contents/MacOS/Relaunch" --cold "$platform-$step" || { failed=1; break; }
    done
    "$app/Contents/MacOS/Relaunch" --cold "$platform-clean"
done
exit "$failed"
