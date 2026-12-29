#!/bin/bash
# Relaunch a signed, nonactivating synthetic Mac app between steps, so each step
# reads the saved login from the real device vault in a new process.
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
plutil -insert CFBundleVersion -string 1 "$plist"
cp "$checks" "$app/Contents/MacOS/Relaunch"
codesign --force --sign - --entitlements Resources/App.entitlements "$app"
codesign --verify --strict "$app"
for platform in mac phone; do
    for step in login restore refused retry logout idle clean; do
        "$app/Contents/MacOS/Relaunch" --cold "$platform-$step"
    done
done
for step in settings-seed settings-pick settings-startup clean settings-seed settings-late settings-startup clean; do
    "$app/Contents/MacOS/Relaunch" --cold "phone-$step"
done
