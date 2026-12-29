#!/bin/bash
# After make phone-build: link only the model and synthetic provider into a
# disposable, signed test host. Never register the product or its callback.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(mktemp -d "$PWD/.build/sim-relaunch.XXXXXXXX")"
app="$root/Relaunch.app"
id="local.synthetic.relaunch.$(uuidgen)"
mkdir "$app"
plist="$app/Info.plist"
plutil -create xml1 "$plist"
plutil -insert CFBundleIdentifier -string "$id" "$plist"
plutil -insert CFBundleExecutable -string Relaunch "$plist"
plutil -insert CFBundlePackageType -string APPL "$plist"
plutil -insert CFBundleName -string Relaunch "$plist"
plutil -insert CFBundleVersion -string 1 "$plist"
plutil -insert CFBundleShortVersionString -string 1.0 "$plist"
plutil -insert MinimumOSVersion -string 26.0 "$plist"
plutil -insert LSRequiresIPhoneOS -bool YES "$plist"
plutil -insert CFBundleSupportedPlatforms -json '["iPhoneSimulator"]' "$plist"
plutil -insert UIDeviceFamily -json '[1]' "$plist"
plutil -insert UIApplicationSceneManifest -json '{"UIApplicationSupportsMultipleScenes":false,"UISceneConfigurations":{}}' "$plist"
plutil -insert UILaunchScreen -json '{}' "$plist"
ent="$root/entitlements.plist"
plutil -create xml1 "$ent"
plutil -insert application-identifier -string "$id" "$ent"
products="$PWD/.build/phone-derived/Build/Products/Debug-iphonesimulator"
xcrun --sdk iphonesimulator swiftc -target arm64-apple-ios26.0-simulator -package-name apple \
    -parse-as-library -swift-version 6 -I "$products" "$products/AgenticKit.o" "$products/PhoneUI.o" \
    -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __entitlements -Xlinker "$ent" \
    Tests/LoginChecks/ManagedChecks.swift -o "$app/Relaunch"
# Simulator entitlements are linked into __TEXT, not macOS code-signing rights.
codesign --force --sign - "$app"
codesign --verify --strict "$app"
sim="$(xcrun simctl create "$id" com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro "${1:?Specify an installed iOS runtime identifier}")"
trap 'xcrun simctl delete "$sim"' EXIT
xcrun simctl bootstatus "$sim" -b > "$root/boot.log"
xcrun simctl install "$sim" "$app"
run() {
    local step="$1" result
    result="$(xcrun simctl get_app_container "$sim" "$id" data)/Documents/result"
    rm -f "$result"
    local output="$root/$step.log"
    xcrun simctl launch --stdout="$output" "$sim" "$id" "$step"
    for _ in {1..300}; do
        if test -f "$result" && grep -q "$step" "$result"; then break; fi
        sleep 0.1
    done
    if ! grep "PASS $step" "$result"; then
        grep -E '^phone-[a-z]+: saved=|^FAIL ' "$output" || true
        xcrun simctl spawn "$sim" log show --last 45s --style compact \
            --predicate "process == 'Relaunch'" | tail -12
        exit 1
    fi
    xcrun simctl terminate "$sim" "$id"
}
for step in login restore refused retry logout idle clean \
            settings-seed settings-pick settings-startup clean settings-seed settings-late settings-startup clean; do
    run "phone-$step"
done
