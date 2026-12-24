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
build() {
    local products="$1/.build/phone-derived/Build/Products/Debug-iphonesimulator"
    local flags=(-parse-as-library -swift-version 6)
    if [[ -n "${3:-}" ]]; then flags+=(-D LEGACY_RELAUNCH); fi
    plutil -replace CFBundleVersion -string "$2" "$plist"
    xcrun --sdk iphonesimulator swiftc -target arm64-apple-ios26.0-simulator -package-name apple \
        "${flags[@]}" -I "$products" "$products/AgenticKit.o" "$products/PhoneUI.o" \
        -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __entitlements -Xlinker "$ent" \
        "${3:-$1}/Tests/LoginChecks/ManagedChecks.swift" -o "$app/Relaunch"
    # Simulator entitlements are linked into __TEXT, not macOS code-signing rights.
    codesign --force --sign - "$app"
    codesign --verify --strict "$app"
}
if [[ "${3:-}" == settings ]]; then
    build "${2:-$PWD}" 1 "$PWD"
else
    build "${2:-$PWD}" 1
fi
sim="$(xcrun simctl create "$id" com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro "${1:?Specify an installed iOS runtime identifier}")"
trap 'xcrun simctl delete "$sim"' EXIT
xcrun simctl bootstatus "$sim" -b > "$root/boot.log"
xcrun simctl install "$sim" "$app"
run() {
    local step="$1" result
    result="$(xcrun simctl get_app_container "$sim" "$id" data)/Documents/result"
    rm -f "$result"
    local output="$root/${operation:-initial}-$step.log"
    xcrun simctl launch --stdout="$output" "$sim" "$id" "$step"
    for _ in {1..300}; do
        if test -f "$result" && grep -q "$step" "$result"; then break; fi
        sleep 0.1
    done
    if ! grep "PASS $step" "$result"; then
        grep -E '^(PASS|FAIL) phone-' "$result" || true
        grep -E '^phone-(login|replace|restore): profile=|^FAIL ' "$output" || true
        xcrun simctl spawn "$sim" log show --last 45s --style compact \
            --predicate "process == 'Relaunch'" | tail -12
        exit 1
    fi
    if [[ "$step" == phone-login && -n "${2:-}" ]]; then
        # Upgrade only a persisted profile with a visible compatibility pointer.
        prefs="$(xcrun simctl get_app_container "$sim" "$id" data)/Library/Preferences/$id.plist"
        saved=0
        for _ in {1..100}; do
            if [[ -f "$prefs" ]] && plutil -extract profiles raw "$prefs" >/dev/null 2>&1 &&
               plutil -p "$prefs" | grep -q 'nativeLogin.v1.'; then
                saved=1
                break
            fi
            sleep 0.1
        done
        [[ "$saved" == 1 ]] || { echo 'Old login was not persisted'; exit 1; }
        echo 'PASS existing login saved before upgrade'
    fi
    xcrun simctl terminate "$sim" "$id"
}
settings() {
    for step in settings-seed settings-pick settings-startup clean settings-seed settings-late settings-startup clean; do
        run "phone-$step"
    done
}
if [[ "${3:-}" == settings ]]; then
    settings
    exit 0
fi
run phone-login "${2:-}"
if [[ -n "${2:-}" ]]; then
    build "$PWD" 2
    xcrun simctl install "$sim" "$app"
    run phone-legacy-locked
else
    run phone-replace
fi
for step in phone-restore phone-commit phone-temporary phone-reopen phone-interrupt phone-blocked phone-clean; do
    run "$step"
done
for step in phone-login phone-uncertain phone-blocked phone-clean phone-login phone-other-issuer \
            phone-locked-return phone-locked-session phone-blocked phone-temporary phone-restore phone-clean phone-transitions; do
    run "$step"
done
settings
for step in offline-poll restore clean offline-events restore clean; do
    run "phone-$step"
done
if [[ "${3:-}" == rollback ]]; then
    # Reuse only the driver; link the old libraries without changing them.
    cp -R "$app" "$root/Current.app"
    build "${2:?Specify the built legacy apple directory}" 1 "$PWD"
    for operation in legacy-locked switch logout commit commit-logout tombstone; do
        echo "CASE rollback-$operation"
        # Isolate scenarios, but keep the same container through all four launches.
        xcrun simctl uninstall "$sim" "$id"
        xcrun simctl install "$sim" "$app"
        run phone-login "$2"
        xcrun simctl install "$sim" "$root/Current.app"
        if [[ "$operation" == legacy-locked || "$operation" == switch ]]; then
            run "phone-$operation"
            xcrun simctl install "$sim" "$app"
            if [[ "$operation" == legacy-locked ]]; then run phone-restore; else run phone-denied; fi
            xcrun simctl install "$sim" "$root/Current.app"
            run phone-clean
            continue
        fi
        run phone-restore
        if [[ "$operation" == tombstone ]]; then run phone-logout; fi
        xcrun simctl install "$sim" "$app"
        if [[ "$operation" != logout ]]; then run phone-switch; fi
        if [[ "$operation" == *logout ]]; then run phone-logout; fi
        xcrun simctl install "$sim" "$root/Current.app"
        run phone-denied
        run phone-switch
        run phone-reopen
        run phone-clean
    done
fi
