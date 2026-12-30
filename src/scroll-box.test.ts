// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { watchScrollBox } from './scroll-box'

describe('watchScrollBox', () => {
  let resized: () => void
  let box: HTMLElement
  let client: { width: number; height: number }
  let outerHeight: number
  let nextFrame: () => void
  const onLayout = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] })
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { resized = callback }
      observe() {}
      disconnect() {}
    })
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) => { nextFrame = callback })
    client = { width: 400, height: 600 }
    outerHeight = 600
    box = document.createElement('div')
    box.className = 'timeline'
    box.innerHTML = '<div class="message-stack"><article><button>Show all</button></article><article></article></div>'
    document.body.append(box)
    Object.defineProperties(box, {
      clientWidth: { get: () => client.width },
      clientHeight: { get: () => client.height },
      offsetWidth: { get: () => 400 },
      offsetHeight: { get: () => outerHeight },
    })
    onLayout.mockReset()
  })

  /** Gives the message at `index` another height, as laid out. */
  function setHeight(index: number, height: number) {
    Object.defineProperty(box.querySelectorAll('article')[index], 'offsetHeight', { configurable: true, value: height })
  }
  function resizeMessage(index: number, height: number) {
    setHeight(index, height)
    resized()
  }
  /** Presses the first message's button, which opens something when given a height. */
  function pressButton(height?: number) {
    box.querySelector('button')!.click()
    if (height) setHeight(0, height)
    nextFrame()
    if (height) resized()
  }

  afterEach(() => {
    box.remove()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('leaves the message a button opens something in alone, also when that loads late or brings up the scrollbar', () => {
    const watch = watchScrollBox(box, onLayout)
    client.width = 385
    pressButton(80)
    resizeMessage(0, 400)
    expect(onLayout).not.toHaveBeenCalled()

    resizeMessage(1, 90)
    expect(onLayout).toHaveBeenCalledTimes(1)
    watch.stop()
  })

  it('follows another message after the box resized around what a button opened', () => {
    const watch = watchScrollBox(box, onLayout)
    pressButton(80)
    outerHeight = 500
    resizeMessage(0, 120)
    expect(onLayout).toHaveBeenCalledTimes(1)
    resizeMessage(1, 90)
    expect(onLayout).toHaveBeenCalledTimes(2)
    watch.stop()
  })

  it('does not take a message the box rewrapped before the next frame for one a button opened something in', () => {
    const watch = watchScrollBox(box, onLayout)
    box.querySelector('button')!.click()
    outerHeight = 500
    setHeight(0, 80)
    nextFrame()
    resized()
    expect(onLayout).toHaveBeenCalledTimes(1)
    resizeMessage(0, 300)
    expect(onLayout).toHaveBeenCalledTimes(2)
    watch.stop()
  })

  it('takes a scroll past the end for the reader\'s own only when they scroll on through what they opened', () => {
    const watch = watchScrollBox(box, onLayout)
    box.scrollTop = 300
    box.dispatchEvent(new WheelEvent('wheel', { deltaY: 40 }))
    expect(watch.movedByLayout(200)).toBe(true)
    expect(watch.holdsOpened()).toBe(false)
    vi.advanceTimersByTime(300)

    pressButton(80)
    expect(watch.holdsOpened()).toBe(true)
    // The browser keeps what was opened in place as something above it grows.
    expect(watch.movedByLayout(200)).toBe(true)
    box.dispatchEvent(new WheelEvent('wheel', { deltaY: 40 }))
    expect(watch.movedByLayout(200)).toBe(false)
    vi.advanceTimersByTime(300)
    document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'PageDown' }))
    expect(watch.movedByLayout(200)).toBe(false)
    client.width = 300
    expect(watch.movedByLayout(200)).toBe(true)
    watch.stop()
  })

  it('leaves what was opened alone only until the next click anywhere', () => {
    const watch = watchScrollBox(box, onLayout)
    pressButton(80)
    document.body.click()
    resizeMessage(0, 500)
    expect(onLayout).toHaveBeenCalledTimes(1)
    watch.stop()
  })

  it('reports what grows on its own after a button that opens nothing, in its message or another', () => {
    const watch = watchScrollBox(box, onLayout)
    pressButton()
    resizeMessage(1, 300)
    expect(onLayout).toHaveBeenCalledTimes(1)
    resizeMessage(0, 300)
    expect(onLayout).toHaveBeenCalledTimes(2)
    watch.stop()
  })

  it('takes a scroll at a new width for the browser\'s, unless the reader is scrolling up', () => {
    const watch = watchScrollBox(box, onLayout)
    box.scrollTop = 100
    expect(watch.movedByLayout(200)).toBe(false)
    client.height = 300
    expect(watch.movedByLayout(200)).toBe(false)
    client.width = 300
    expect(watch.movedByLayout(200)).toBe(true)

    box.dispatchEvent(new WheelEvent('wheel', { deltaY: 40 }))
    expect(watch.movedByLayout(200)).toBe(true)
    box.dispatchEvent(new WheelEvent('wheel', { deltaY: -40 }))
    expect(watch.movedByLayout(200)).toBe(false)
    // Momentum goes on for as long as the scrolls follow each other.
    for (let step = 0; step < 5; step += 1) {
      vi.advanceTimersByTime(200)
      box.dispatchEvent(new Event('scroll'))
    }
    expect(watch.readerScrollingUp()).toBe(true)
    vi.advanceTimersByTime(300)
    expect(watch.movedByLayout(200)).toBe(true)
    watch.stop()
  })

  it('reads a finger moving down, and the keys that go up, as scrolling up', () => {
    const watch = watchScrollBox(box, onLayout)
    const touch = (type: string, clientY: number) =>
      box.dispatchEvent(Object.assign(new Event(type), { touches: [{ clientY }] }))
    touch('touchstart', 300)
    touch('touchmove', 280)
    expect(watch.readerScrollingUp()).toBe(false)
    touch('touchmove', 310)
    expect(watch.readerScrollingUp()).toBe(true)
    touch('touchmove', 290)
    expect(watch.readerScrollingUp()).toBe(false)

    const press = (init: KeyboardEventInit) =>
      document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }))
    press({ key: 'PageDown' })
    press({ key: ' ' })
    expect(watch.readerScrollingUp()).toBe(false)
    press({ key: 'PageUp' })
    expect(watch.readerScrollingUp()).toBe(true)
    watch.stop()
  })

  it('holds the end back from a reader on their way up, and puts it in view once they stop', () => {
    const watch = watchScrollBox(box, onLayout)
    expect(watch.waitsForReader()).toBe(false)
    for (let step = 0; step < 4; step += 1) {
      box.dispatchEvent(new WheelEvent('wheel', { deltaY: -10 }))
      expect(watch.waitsForReader()).toBe(true)
      vi.advanceTimersByTime(200)
    }
    expect(onLayout).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(onLayout).toHaveBeenCalledOnce()

    // Nothing came meanwhile, so nothing moves the view when they stop.
    box.dispatchEvent(new WheelEvent('wheel', { deltaY: -10 }))
    vi.advanceTimersByTime(1_000)
    expect(onLayout).toHaveBeenCalledOnce()
    watch.stop()
  })

  it('counts a finger that rests on the screen as on its way until it lets go, also when what it touched is gone', () => {
    const watch = watchScrollBox(box, onLayout)
    const row = box.querySelector('article')!
    const touch = (type: string, clientY: number) =>
      row.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches: type === 'touchend' ? [] : [{ clientY }] }))
    touch('touchstart', 300)
    touch('touchmove', 310)
    vi.advanceTimersByTime(5_000)
    expect(watch.waitsForReader()).toBe(true)
    row.remove()
    touch('touchend', 310)
    expect(onLayout).not.toHaveBeenCalled()
    vi.advanceTimersByTime(300)
    expect(watch.readerScrollingUp()).toBe(false)
    expect(onLayout).toHaveBeenCalledOnce()
    watch.stop()
  })

  it('leaves what was opened after a wait alone, and a wait that was started over', () => {
    const watch = watchScrollBox(box, onLayout)
    box.dispatchEvent(new WheelEvent('wheel', { deltaY: -10 }))
    expect(watch.waitsForReader()).toBe(true)
    pressButton(80)
    vi.advanceTimersByTime(1_000)
    expect(onLayout).not.toHaveBeenCalled()

    document.body.click()
    box.dispatchEvent(new WheelEvent('wheel', { deltaY: -10 }))
    expect(watch.waitsForReader()).toBe(true)
    watch.startOver()
    expect(watch.readerScrollingUp()).toBe(false)
    vi.advanceTimersByTime(1_000)
    expect(onLayout).not.toHaveBeenCalled()
    watch.stop()
  })

  it('goes on while a second finger taps, and does nothing once stopped', () => {
    const watch = watchScrollBox(box, onLayout)
    const touch = (type: string, fingers: number, clientY = 310) =>
      box.dispatchEvent(Object.assign(new Event(type), { touches: Array.from({ length: fingers }, () => ({ clientY })) }))
    touch('touchstart', 1, 300)
    touch('touchmove', 1)
    expect(watch.waitsForReader()).toBe(true)
    vi.advanceTimersByTime(1_000)
    touch('touchstart', 2)
    touch('touchend', 1)
    expect(watch.readerScrollingUp()).toBe(true)
    touch('touchend', 0)
    vi.advanceTimersByTime(300)
    expect(onLayout).toHaveBeenCalledOnce()

    touch('touchstart', 1, 300)
    touch('touchmove', 1)
    expect(watch.waitsForReader()).toBe(true)
    watch.stop()
    touch('touchend', 0)
    vi.advanceTimersByTime(1_000)
    expect(onLayout).toHaveBeenCalledOnce()
  })

  it('counts the keys that scroll with a button focused, which takes Space alone, and none while typing', () => {
    const watch = watchScrollBox(box, onLayout)
    const press = (target: Element, init: KeyboardEventInit) => {
      vi.advanceTimersByTime(300)
      target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }))
    }
    const button = box.querySelector('button')!
    press(button, { key: 'PageUp' })
    expect(watch.readerScrollingUp()).toBe(true)
    press(button, { key: ' ', shiftKey: true })
    expect(watch.readerScrollingUp()).toBe(false)
    // The composer, and a tree beside the conversation.
    for (const elsewhere of ['textarea', 'div'].map((tag) => document.body.appendChild(document.createElement(tag)))) {
      press(elsewhere, { key: 'PageUp' })
      expect(watch.readerScrollingUp()).toBe(false)
      elsewhere.remove()
    }

    pressButton(80)
    box.scrollTop = 300
    press(button, { key: 'PageDown' })
    expect(watch.movedByLayout(200)).toBe(false)
    watch.stop()
  })
})
