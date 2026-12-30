// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { watchScrollBox } from './scroll-box'

describe('watchScrollBox', () => {
  let resized: () => void
  let box: HTMLElement
  let client: { width: number; height: number }
  const onLayout = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['performance'] })
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { resized = callback }
      observe() {}
      disconnect() {}
    })
    client = { width: 400, height: 600 }
    box = document.createElement('div')
    box.innerHTML = '<div><button>Show all</button><p>Text</p></div>'
    document.body.append(box)
    Object.defineProperties(box, {
      clientWidth: { get: () => client.width },
      clientHeight: { get: () => client.height },
      offsetWidth: { get: () => 400 },
      offsetHeight: { get: () => 600 },
    })
    onLayout.mockReset()
  })

  afterEach(() => {
    box.remove()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('leaves what a button opens alone, also when it brings up the scrollbar', () => {
    const watch = watchScrollBox(box, onLayout)
    const button = box.querySelector('button')!
    button.addEventListener('click', () => { button.textContent = 'Show less' })
    button.click()
    client.width = 385
    resized()
    expect(onLayout).not.toHaveBeenCalled()

    vi.advanceTimersByTime(300)
    resized()
    expect(onLayout).toHaveBeenCalledOnce()
    watch.stop()
  })

  it.each(['p', 'button'])('reports what grows after a click on a %s that opens nothing', (target) => {
    const watch = watchScrollBox(box, onLayout)
    box.querySelector<HTMLElement>(target)!.click()
    resized()
    expect(onLayout).toHaveBeenCalledOnce()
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

    const press = (init: KeyboardEventInit) => window.dispatchEvent(new KeyboardEvent('keydown', init))
    press({ key: 'PageDown' })
    press({ key: ' ' })
    expect(watch.readerScrollingUp()).toBe(false)
    press({ key: 'PageUp' })
    expect(watch.readerScrollingUp()).toBe(true)
    watch.stop()
  })
})
