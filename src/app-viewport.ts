export const appViewportSettleDelays = [50, 250, 500] as const

/**
 * The closed installed shell isn't sized from the reported height. On a
 * compact phone even the fixed viewport can be short, so use the large
 * viewport in normal flow. Wider installed layouts keep their fixed edges.
 * In both cases `height` is only an estimate for JS layout calculations.
 */
export function appViewportGeometry({
  innerHeight,
  visualHeight,
  visualOffsetTop,
  layoutWidth,
  standalone,
  keyboardOpen,
}: {
  innerHeight: number
  visualHeight?: number
  visualOffsetTop?: number
  layoutWidth: number
  standalone: boolean
  keyboardOpen: boolean
}): { fillsWindow: boolean; fillsScreen: boolean; height: number; offsetTop: number } {
  if (standalone && !keyboardOpen) {
    return { fillsWindow: true, fillsScreen: layoutWidth <= 500, height: innerHeight, offsetTop: 0 }
  }
  return {
    fillsWindow: false,
    fillsScreen: false,
    height: visualHeight || innerHeight,
    offsetTop: visualOffsetTop || 0,
  }
}

export function resetStandaloneDocumentScroll(
  viewport: Pick<Window, 'scrollX' | 'scrollY' | 'scrollTo'>,
  fillsScreen: boolean,
) {
  if (fillsScreen && (viewport.scrollX || viewport.scrollY)) {
    viewport.scrollTo({ left: 0, top: 0, behavior: 'instant' })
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
