/**
 * How the app shell is sized. An installed app with the keyboard closed
 * fills its window from both edges in CSS (`fillsWindow`), because the height
 * that window reports through `innerHeight` and `visualViewport` can be short
 * by a safe area until iOS settles it, or stale after a launch or resume that
 * fired no resize: a shell sized from it left a band below the composer or
 * pushed the composer off the screen. `height` is then only an estimate of
 * the room there is. Otherwise the shell follows the visual viewport.
 */
export function appViewportGeometry({
  innerHeight,
  visualHeight,
  visualOffsetTop,
  standalone,
  keyboardOpen,
}: {
  innerHeight: number
  visualHeight?: number
  visualOffsetTop?: number
  standalone: boolean
  keyboardOpen: boolean
}): { fillsWindow: boolean; height: number; offsetTop: number } {
  if (standalone && !keyboardOpen) {
    return { fillsWindow: true, height: innerHeight, offsetTop: 0 }
  }
  return {
    fillsWindow: false,
    height: visualHeight || innerHeight,
    offsetTop: visualOffsetTop || 0,
  }
}

export function appKeyboardOpen({
  editorFocused,
  focusGapActive,
  baselineHeight,
  viewportHeight,
  viewportOffsetTop,
}: {
  editorFocused: boolean
  focusGapActive: boolean
  baselineHeight: number
  viewportHeight: number
  viewportOffsetTop: number
}): boolean {
  const viewportOccluded =
    baselineHeight - viewportHeight > 80 ||
    viewportOffsetTop > 20
  return (
    viewportOccluded &&
    (editorFocused || focusGapActive)
  )
}
