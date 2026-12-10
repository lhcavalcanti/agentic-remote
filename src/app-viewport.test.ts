import { describe, expect, it, vi } from 'vitest'
import { appKeyboardOpen, appViewportGeometry, resetStandaloneDocumentScroll } from './app-viewport'

describe('app viewport geometry', () => {
  // A window 852px tall, as iOS and a stale read can report it.
  it.each([
    ['a shorter idle visual viewport', 852, 774],
    ['both heights short by the status bar', 793, 793],
    ['both heights taller than the window', 911, 911],
  ])('uses the screen for a compact installed app reporting %s', (_name, innerHeight, visualHeight) => {
    expect(appViewportGeometry({
      innerHeight,
      visualHeight,
      visualOffsetTop: 0,
      layoutWidth: 402,
      standalone: true,
      keyboardOpen: false,
    })).toMatchObject({ fillsWindow: true, fillsScreen: true, offsetTop: 0 })
  })

  it('keeps the existing fixed-window mode for a wide installed layout', () => {
    expect(appViewportGeometry({
      innerHeight: 1180,
      visualHeight: 1118,
      visualOffsetTop: 0,
      layoutWidth: 820,
      standalone: true,
      keyboardOpen: false,
    })).toMatchObject({ fillsWindow: true, fillsScreen: false, offsetTop: 0 })
  })

  it('follows the visual viewport while the standalone keyboard is open', () => {
    expect(appViewportGeometry({
      innerHeight: 852,
      visualHeight: 510,
      visualOffsetTop: 42,
      layoutWidth: 402,
      standalone: true,
      keyboardOpen: true,
    })).toEqual({ fillsWindow: false, fillsScreen: false, height: 510, offsetTop: 42 })
  })

  it('keeps following Safari and split-size visual viewports', () => {
    expect(appViewportGeometry({
      innerHeight: 852,
      visualHeight: 700,
      visualOffsetTop: 18,
      layoutWidth: 402,
      standalone: false,
      keyboardOpen: false,
    })).toEqual({ fillsWindow: false, fillsScreen: false, height: 700, offsetTop: 18 })
  })

  describe('standalone document scroll', () => {
    it('resets both axes without animating if the full-screen shell was scrolled', () => {
      const viewport = { scrollX: 4, scrollY: 62, scrollTo: vi.fn() }
      resetStandaloneDocumentScroll(viewport, true)
      expect(viewport.scrollTo).toHaveBeenCalledWith({ left: 0, top: 0, behavior: 'instant' })
    })

    it('leaves the document alone while the keyboard is open, in other layouts or at the origin', () => {
      const viewport = { scrollX: 0, scrollY: 62, scrollTo: vi.fn() }
      resetStandaloneDocumentScroll(viewport, false)
      resetStandaloneDocumentScroll({ ...viewport, scrollY: 0 }, true)
      expect(viewport.scrollTo).not.toHaveBeenCalled()
    })
  })

  it('detects the keyboard when iOS shrinks both reported heights', () => {
    expect(appKeyboardOpen({
      editorFocused: true,
      focusGapActive: false,
      baselineHeight: 852,
      viewportHeight: 510,
      viewportOffsetTop: 42,
    })).toBe(true)
    expect(appKeyboardOpen({
      editorFocused: true,
      focusGapActive: false,
      baselineHeight: 852,
      viewportHeight: 852,
      viewportOffsetTop: 0,
    })).toBe(false)
  })

  it('retains keyboard mode across the focus gap between editors', () => {
    expect(appKeyboardOpen({
      editorFocused: false,
      focusGapActive: true,
      baselineHeight: 852,
      viewportHeight: 510,
      viewportOffsetTop: 10,
    })).toBe(true)
    expect(appKeyboardOpen({
      editorFocused: false,
      focusGapActive: false,
      baselineHeight: 852,
      viewportHeight: 510,
      viewportOffsetTop: 10,
    })).toBe(false)
  })
})
