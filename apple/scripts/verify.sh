#!/bin/bash
set -euo pipefail
app="${1:-dist/Agentic Remote.app}"
binary="$app/Contents/MacOS/AgenticRemote"
service="$app/Contents/XPCServices/TunnelLogin.xpc"
test -x "$service/Contents/MacOS/TunnelLogin"
test "$(plutil -extract CFBundleIdentifier raw "$service/Contents/Info.plist")" = "$(plutil -extract CFBundleIdentifier raw "$app/Contents/Info.plist").TunnelLogin"
test "$(plutil -extract XPCService.JoinExistingSession raw "$service/Contents/Info.plist")" = true
test -x "$binary"
test -s "$app/Contents/Resources/AppIcon.icns"
if [[ "$(plutil -extract CFBundleVersion raw "$app/Contents/Info.plist")" -ge 10 ]]; then
    bash scripts/asr-bundle.sh verify "$app"
    bash scripts/document-bundle.sh "$app/Contents/Resources" verify
fi
test -n "$(plutil -extract NSMicrophoneUsageDescription raw "$app/Contents/Info.plist")"
test -n "$(plutil -extract NSSpeechRecognitionUsageDescription raw "$app/Contents/Info.plist")"
test "$(lipo -archs "$binary")" = arm64
plutil -lint "$app/Contents/Info.plist"
codesign --verify --deep --strict --verbose=2 "$app"
codesign -dv --verbose=4 "$app" 2>&1 | grep 'flags=.*runtime'
codesign -dv --verbose=4 "$service" 2>&1 | grep 'flags=.*runtime'
codesign -d --entitlements - --xml "$service" 2>/dev/null | /usr/bin/python3 -c '
import plistlib,sys
values = plistlib.loads(sys.stdin.buffer.read())
paths = values.pop("com.apple.security.temporary-exception.files.absolute-path.read-only", [])
if values != {"com.apple.security.app-sandbox":True, "com.apple.security.network.client":True, "com.apple.security.network.server":True}:
    sys.exit("Unexpected login component permissions")
if paths[:2] != ["/opt/homebrew/bin/devtunnel", "/opt/homebrew/Caskroom/devtunnel/"] or len(paths) not in (3,4) or not all(p.endswith("/Agentic Remote.app/") for p in paths[2:]):
    sys.exit("Unexpected login component file access")
'
codesign -d --entitlements - --xml "$app" 2>/dev/null | /usr/bin/python3 -c '
import plistlib,sys
if plistlib.loads(sys.stdin.buffer.read()) != {"com.apple.security.app-sandbox": True, "com.apple.security.network.client": True, "com.apple.security.device.audio-input": True, "com.apple.security.files.user-selected.read-only": True}:
    sys.exit("Unexpected sandbox entitlements")
'
otool -L "$binary" | awk 'NR > 1 && $1 !~ /^\/(usr\/lib|System\/Library)\// { print "Non-system dependency:", $1; exit 1 }'
echo "Verified Apple silicon, sandbox, hardened runtime, icon and system dependencies."
