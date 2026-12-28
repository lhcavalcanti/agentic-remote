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
    first=replace
    if [[ -n "${1:-}" ]]; then first=legacy-locked; fi
    for step in "$first" restore commit temporary reopen interrupt blocked blocked; do
        "$app/Contents/MacOS/Relaunch" --cold "$platform-$step" || { failed=1; break; }
    done
    "$app/Contents/MacOS/Relaunch" --cold "$platform-clean"
    for step in login uncertain blocked clean; do
        "$app/Contents/MacOS/Relaunch" --cold "$platform-$step"
    done
    for step in login other-issuer locked-return locked-session blocked temporary restore clean; do
        "$app/Contents/MacOS/Relaunch" --cold "$platform-$step"
    done
    for step in offline-poll restore clean offline-events restore clean; do
        "$app/Contents/MacOS/Relaunch" --cold "$platform-$step"
    done
done
for step in transitions settings-seed settings-pick settings-startup clean settings-seed settings-late settings-startup clean; do
    "$app/Contents/MacOS/Relaunch" --cold "phone-$step"
done
if [[ -n "${2:-}" ]]; then
    # Link the same offline driver against the unmodified prior product.
    previous="$2/.build/debug"
    driver="$(dirname "$app")/LegacyChecks"
    xcrun swiftc -target arm64-apple-macosx26.0 -package-name apple -parse-as-library -swift-version 6 -D LEGACY_RELAUNCH \
        -Xcc "-fmodule-map-file=$2/.build/out/Intermediates.noindex/GeneratedModuleMaps/CNativeASR.modulemap" \
        -I "$previous" "$previous"/{AgenticKit,HubWeb,PhoneUI,LoginKit,CNativeASR}.o \
        -lc++ -larchive Tests/LoginChecks/{LoginChecks,ManagedChecks,BrowserChecks}.swift -o "$driver"
    for step in legacy-locked switch; do
        echo "CASE rollback-before-migration-$step"
        sign "$1" 1
        "$app/Contents/MacOS/Relaunch" --cold mac-login
        sign "$checks" 2
        "$app/Contents/MacOS/Relaunch" --cold "mac-$step"
        sign "$driver" 1
        if [[ "$step" == legacy-locked ]]; then
            "$app/Contents/MacOS/Relaunch" --cold mac-restore || failed=1
        else
            "$app/Contents/MacOS/Relaunch" --cold mac-denied || failed=1
        fi
        sign "$checks" 2
        "$app/Contents/MacOS/Relaunch" --cold mac-clean
    done
    for operation in logout commit commit-logout tombstone untouched legacy-read interrupted; do
        echo "CASE rollback-$operation"
        sign "$1" 1
        "$app/Contents/MacOS/Relaunch" --cold mac-login
        sign "$checks" 2
        "$app/Contents/MacOS/Relaunch" --cold mac-restore
        if [[ "$operation" == tombstone ]]; then "$app/Contents/MacOS/Relaunch" --cold mac-logout; fi
        if [[ "$operation" == interrupted ]]; then
            for step in commit reopen interrupt; do "$app/Contents/MacOS/Relaunch" --cold "mac-$step"; done
        fi
        sign "$driver" 1
        case "$operation" in
            untouched) "$app/Contents/MacOS/Relaunch" --cold mac-idle ;;
            legacy-read|interrupted) "$app/Contents/MacOS/Relaunch" --cold mac-denied ;;
            *)
                if [[ "$operation" != logout ]]; then "$app/Contents/MacOS/Relaunch" --cold mac-switch; fi
                if [[ "$operation" == *logout ]]; then "$app/Contents/MacOS/Relaunch" --cold mac-logout; fi
                ;;
        esac
        sign "$checks" 2
        if [[ "$operation" == untouched ]]; then
            "$app/Contents/MacOS/Relaunch" --cold mac-unchanged
        else
            "$app/Contents/MacOS/Relaunch" --cold mac-denied || failed=1
        fi
        "$app/Contents/MacOS/Relaunch" --cold mac-switch
        "$app/Contents/MacOS/Relaunch" --cold mac-reopen
        "$app/Contents/MacOS/Relaunch" --cold mac-clean
    done
fi
exit "$failed"
