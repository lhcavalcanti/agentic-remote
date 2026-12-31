# Composer input compatibility

These safeguards apply to the default composer described in the [application specification](../app-spec.md).

## Touch delivery choices

A blur with an unknown focus target is not evidence that focus moved outside the Steer/Queue menu. Older Safari and WKWebView can report `relatedTarget: null` between a menu item's pointerdown and click; the menu must remain mounted so the intended choice is delivered once. An outside pointerdown or confirmed outside focus still dismisses the menu without sending. Tab and Shift+Tab retain native focus movement; Escape restores the actual opener.

## Session references

The message box ignores every key of a composition, by the same two signals as below, so Enter that ends one neither chooses a session nor sends.

The reader types on while the hub writes a chosen session's file, and its `Attached file:` line then changes the box's value. Chromium cancels a composition whose box gets a new value, and the input method writes the word again after what it had so far. The line therefore waits for the composition to end, for at most five seconds, since some Android keyboards compose the last word until the box loses focus.

## Sent-message search

Enter during IME composition must remain available to the input method and must not preview a history row. Treat both the native `isComposing` signal and key code `229` as composition; the latter covers browsers that clear `isComposing` before the confirmation keydown. A subsequent ordinary Enter retains the existing preview behavior.
