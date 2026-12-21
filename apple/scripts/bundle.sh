#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-release}"
case "$mode" in
    release) out=dist ;;
    debug) out=.build/preview5 ;;
    *) echo "Use: scripts/bundle.sh [release|debug]" >&2; exit 2 ;;
esac
bash scripts/asr-bundle.sh
export AGENTIC_ASR_SDK=1
swift build -c "$mode" --product AgenticRemote
swift build -c "$mode" --product TunnelLogin
bin=$(swift build -c "$mode" --show-bin-path)
mkdir -p "$out"
stage=$(mktemp -d .build/pack.XXXXXXXX)
app="$stage/Agentic Remote.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$stage/AppIcon.iconset"
swift scripts/icon.swift "$stage/AppIcon.iconset"
iconutil -c icns "$stage/AppIcon.iconset" -o "$app/Contents/Resources/AppIcon.icns"
cp Resources/Info.plist "$app/Contents/"
bash scripts/asr-bundle.sh resources "$app"
bash scripts/document-bundle.sh "$app/Contents/Resources"
if [[ "$mode" = debug ]]; then
    plutil -replace CFBundleIdentifier -string local.lcavalcanti.agentic-remote.preview5 "$app/Contents/Info.plist"
    # A preview must not take the installed app's sign-in callback.
    plutil -remove CFBundleURLTypes "$app/Contents/Info.plist"
fi
install -m 755 "$bin/AgenticRemote" "$app/Contents/MacOS/AgenticRemote"
login="$app/Contents/XPCServices/TunnelLogin.xpc"
mkdir -p "$login/Contents/MacOS"
cp Resources/LoginInfo.plist "$login/Contents/Info.plist"
plutil -replace CFBundleIdentifier -string "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist").TunnelLogin" "$login/Contents/Info.plist"
install -m 755 "$bin/TunnelLogin" "$login/Contents/MacOS/TunnelLogin"
# The isolated service must validate the signed containing app, not just its caller's identifier.
access="$stage/Login.entitlements"
cp Resources/Login.entitlements "$access"
plutil -insert com\\.apple\\.security\\.temporary-exception\\.files\\.absolute-path\\.read-only.2 -string "$PWD/$out/Agentic Remote.app/" "$access"
if [[ "$mode" = release ]]; then
    plutil -insert com\\.apple\\.security\\.temporary-exception\\.files\\.absolute-path\\.read-only.3 -string "$HOME/Applications/Agentic Remote.app/" "$access"
fi
codesign --force --timestamp=none --options runtime --entitlements "$access" --sign - "$login"
codesign --force --timestamp=none --options runtime --entitlements Resources/App.entitlements --sign - "$app"
bash scripts/verify.sh "$app"
destination="$out/Agentic Remote.app"
if [[ -e "$destination" || -L "$destination" ]]; then
    test ! -L "$destination"
    test "$(plutil -extract CFBundleIdentifier raw "$destination/Contents/Info.plist")" = "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist")"
    mv "$destination" "$stage/previous.app"
fi
mv "$app" "$destination"
rm -rf "$stage"
echo "$destination"
