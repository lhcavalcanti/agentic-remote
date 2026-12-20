.PHONY: test app run phone-assets phone-check phone-login-check phone-build
test:
	swift build --product Checks
	"$$(swift build --show-bin-path)/Checks" --layout
	/usr/bin/python3 Tests/fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/parity_fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/events_fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/local_speech_fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/hub_admin_fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/lifecycle_fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/reading_fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/knowledge_browser_fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/composer_extras_fixture.py "$$(swift build --show-bin-path)/Checks"
	/usr/bin/python3 -B Tests/computer_admin_fixture.py "$$(swift build --show-bin-path)/Checks"
	swift run LoginChecks
	swift build --product WebChecks
	/usr/bin/python3 Tests/web_fixture.py "$$(swift build --show-bin-path)/WebChecks"
	/usr/bin/python3 -B Tests/protected_fixture.py "$$(swift build --show-bin-path)/WebChecks"

phone-assets:
	bash scripts/document-bundle.sh .build/phone
	install -m 644 .build/phone/LocalDocuments/mermaid.min.js Sources/PhoneUI/Renderer/
	cd Sources/PhoneUI/Renderer && shasum -a 256 -c SHA256SUMS
	swift scripts/icon.swift iPhone/Assets.xcassets/AppIcon.appiconset --iphone

phone-check: phone-assets
	swift build --product PhoneChecks
	/usr/bin/python3 -B Tests/phone_fixture.py "$$(swift build --show-bin-path)/PhoneChecks"

phone-login-check: phone-assets
	swift build --product PhoneChecks
	cd .. && APPLE_PHONE_CHECKS=1 node_modules/.bin/vitest run server/phone-login-issuer.test.ts server/phone-login.test.ts

phone-build: phone-assets
	xcodebuild -project iPhone/AgenticRemote.xcodeproj -scheme AgenticPhone \
		-destination 'generic/platform=iOS Simulator' -derivedDataPath .build/phone-derived \
		CODE_SIGNING_ALLOWED=NO build

app:
	bash scripts/bundle.sh

run: app
	open "dist/Agentic Remote.app"
