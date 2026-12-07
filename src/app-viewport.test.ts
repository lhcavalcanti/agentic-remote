import { describe, expect, it } from 'vitest'
import { appKeyboardOpen, appViewportGeometry } from './app-viewport'

describe('app viewport geometry', () => {
  // A window 852px tall, as iOS and a stale read can report it.
  it.each([
    ['a shorter idle visual viewport', 852, 774],
    ['both heights short by the status bar', 793, 793],
    ['both heights taller than the window', 911, 911],
  ])('lets an installed window fill itself when it reports %s', (_name, innerHeight, visualHeight) => {
    expect(appViewportGeometry({
      innerHeight,
      visualHeight,
      visualOffsetTop: 0,
      standalone: true,
      keyboardOpen: false,
    })).toMatchObject({ fillsWindow: true, offsetTop: 0 })
  })

  it('follows the visual viewport while the standalone keyboard is open', () => {
    expect(appViewportGeometry({
      innerHeight: 852,
      visualHeight: 510,
      visualOffsetTop: 42,
      standalone: true,
      keyboardOpen: true,
    })).toEqual({ fillsWindow: false, height: 510, offsetTop: 42 })
  })

  it('keeps following Safari and split-size visual viewports', () => {
    expect(appViewportGeometry({
      innerHeight: 852,
      visualHeight: 700,
      visualOffsetTop: 18,
      standalone: false,
      keyboardOpen: false,
    })).toEqual({ fillsWindow: false, height: 700, offsetTop: 18 })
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
