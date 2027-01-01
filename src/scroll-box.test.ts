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
  /** What a finger does: those then on the screen are `down`, as `[id, y]`, wherever they landed. */
  function touch(type: string, [identifier, clientY]: [number, number], down: [number, number][] = [[identifier, clientY]], on: Element = box) {
    const list = (fingers: [number, number][]) => fingers.map(([id, y]) => ({ identifier: id, clientY: y }))
    on.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches: list(down), changedTouches: list([[identifier, clientY]]) }))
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

  describe('with a view above the end', () => {
    /** A message as tall as given, where the ones before it and the box's scroll put it. */
    function message(height: number) {
      const row = document.createElement('article')
      let tall = height
      Object.defineProperties(row, {
        offsetHeight: { get: () => tall, set: (next: number) => { tall = next } },
        getBoundingClientRect: { value: () => {
          const rows = [...row.parentElement!.children] as HTMLElement[]
          const bottom = rows.slice(0, rows.indexOf(row) + 1).reduce((sum, { offsetHeight }) => sum + offsetHeight, 0) - box.scrollTop
          return { top: bottom - tall, bottom }
        } },
      })
      return row
    }
    const grow = (row: Element, by: number) => { (row as unknown as { offsetHeight: number }).offsetHeight += by }

    /** Messages of these heights with their end in view, of which the last 600 show. */
    function following(heights: number[]) {
      const stack = box.querySelector('.message-stack')!
      stack.replaceChildren(...heights.map(message))
      Object.defineProperty(box, 'scrollHeight', {
        configurable: true,
        get: () => ([...stack.children] as HTMLElement[]).reduce((sum, { offsetHeight }) => sum + offsetHeight, 0),
      })
      const watch = watchScrollBox(box, onLayout)
      const end = heights.reduce((sum, height) => sum + height, 0) - client.height
      box.scrollTop = end
      watch.endInView()
      return { watch, end, stack, rows: [...stack.children] }
    }

    it.each<[string, (rows: Element[], stack: Element) => number]>([
      ['the oldest leaves and another of its height comes', ([first], stack) => {
        first.remove()
        stack.append(message(200))
        return 200
      }],
      ['tools in view fold and the reply grows as much', ([, , , tools, , reply]) => {
        grow(tools, -150)
        grow(reply, 150)
        return 150
      }],
      ['the activity at the end goes and a message comes', ([, , , , , last], stack) => {
        last.remove()
        stack.append(message(500))
        return 200
      }],
      ['the last one folds and the next comes', ([, , , , , last], stack) => {
        grow(last, -120)
        stack.append(message(500))
        return 120
      }],
      ['tools above the reply are drawn anew, and the reply grows, once the oldest left', ([first, , , , tools, reply]) => {
        first.remove()
        tools.replaceWith(message(180))
        grow(reply, 90)
        return 200
      }],
      ['tools above the reply fold into a new row as the oldest leaves, and the reply grows', ([first, , , , tools, reply]) => {
        first.remove()
        tools.replaceWith(message(140))
        grow(reply, 90)
        return 260
      }],
      ['one more leaves once the reply has grown', ([first, second, , , , reply]) => {
        first.remove()
        grow(reply, 500)
        second.remove()
        return 200
      }],
      ['the box gets taller once the reply has grown', ([first, , , , , reply]) => {
        first.remove()
        grow(reply, 500)
        client.height += 150
        return 200
      }],
      ['all of it is replaced', (_rows, stack) => {
        stack.replaceChildren(message(5000))
        return 300
      }],
    ])('takes it for the browser\'s when %s', (_what, change) => {
      const { watch, end, stack, rows } = following([200, 200, 200, 200, 200, 200])
      // The browser moves the view by as much as the conversation got shorter in between.
      box.scrollTop = end - change(rows, stack)
      expect(watch.movedByLayout(end)).toBe(true)
      watch.stop()
    })

    it('takes the start for the browser\'s when all of it fitted for a moment, and else for the reader\'s', () => {
      const { watch, end, rows } = following([200, 200, 300])
      box.scrollTop = 0
      expect(watch.movedByLayout(end)).toBe(false)
      grow(rows[2], 50)
      expect(watch.movedByLayout(end)).toBe(false)
      // Without what the last one grew, 1 px still doesn't fit, and then all of it does.
      grow(rows[0], -99)
      expect(watch.movedByLayout(end)).toBe(false)
      grow(rows[0], -1)
      expect(watch.movedByLayout(end)).toBe(true)
      grow(rows[1], -150)
      expect(watch.movedByLayout(end)).toBe(true)
      watch.stop()
    })

    it('takes it for the reader\'s when they went there, also as the conversation changes', () => {
      const { watch, end, stack, rows } = following([200, 200, 200, 200, 200, 200])
      // As finding text does, without a wheel, a finger or a key.
      box.scrollTop = end - 300
      expect(watch.movedByLayout(end)).toBe(false)
      grow(rows[5], 90)
      expect(watch.movedByLayout(end)).toBe(false)
      // Tools below fold by more than the way up.
      grow(rows[4], -195)
      box.scrollTop = end - 100
      expect(watch.movedByLayout(end)).toBe(false)
      rows[0].remove()
      stack.append(message(200))
      box.scrollTop -= 200
      expect(watch.movedByLayout(end)).toBe(false)
      watch.stop()
    })

    it('takes it for the reader\'s when the last one is drawn anew as they go', () => {
      const { watch, end, rows } = following([200, 200, 200, 200, 200, 200])
      rows[5].replaceWith(message(200))
      box.scrollTop = end - 100
      expect(watch.movedByLayout(end)).toBe(false)
      watch.stop()
    })

    it('leaves it to a reader on their way up until they start over', () => {
      const { watch, end, stack, rows } = following([200, 200, 200, 200, 200, 200])
      box.dispatchEvent(new WheelEvent('wheel', { deltaY: -40 }))
      rows[0].remove()
      stack.append(message(200))
      box.scrollTop = end - 200
      expect(watch.movedByLayout(end)).toBe(false)
      watch.startOver()
      expect(watch.movedByLayout(end)).toBe(true)
      watch.stop()
    })
  })

  it('reads a finger moving down, and the keys that go up, as scrolling up', () => {
    const watch = watchScrollBox(box, onLayout)
    touch('touchstart', [1, 300])
    touch('touchmove', [1, 280])
    expect(watch.readerScrollingUp()).toBe(false)
    touch('touchmove', [1, 310])
    expect(watch.readerScrollingUp()).toBe(true)
    touch('touchmove', [1, 290])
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
    touch('touchstart', [1, 300], undefined, row)
    touch('touchmove', [1, 310], undefined, row)
    vi.advanceTimersByTime(5_000)
    expect(watch.waitsForReader()).toBe(true)
    row.remove()
    touch('touchend', [1, 310], [], row)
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
    touch('touchstart', [1, 300])
    touch('touchmove', [1, 310])
    expect(watch.waitsForReader()).toBe(true)
    vi.advanceTimersByTime(1_000)
    touch('touchstart', [2, 500], [[1, 310], [2, 500]])
    touch('touchend', [2, 500], [[1, 310]])
    expect(watch.readerScrollingUp()).toBe(true)
    touch('touchend', [1, 310], [])
    vi.advanceTimersByTime(300)
    expect(onLayout).toHaveBeenCalledOnce()

    touch('touchstart', [3, 300])
    touch('touchmove', [3, 310])
    expect(watch.waitsForReader()).toBe(true)
    watch.stop()
    touch('touchend', [3, 310], [])
    vi.advanceTimersByTime(1_000)
    expect(onLayout).toHaveBeenCalledOnce()
  })

  it('follows a finger whose message is redrawn before it moves, and none once started over or stopped', () => {
    const watch = watchScrollBox(box, onLayout)
    const row = box.querySelector('article')!
    touch('touchstart', [1, 300], undefined, row)
    row.remove()
    touch('touchmove', [1, 310], undefined, row)
    expect(watch.waitsForReader()).toBe(true)
    // Another session shows now, while the finger is still down on a row of the last one.
    watch.startOver()
    touch('touchmove', [1, 320], undefined, row)
    expect(watch.readerScrollingUp()).toBe(false)

    touch('touchstart', [1, 300])
    watch.stop()
    touch('touchmove', [1, 320])
    expect(watch.readerScrollingUp()).toBe(false)
    vi.advanceTimersByTime(1_000)
    expect(onLayout).not.toHaveBeenCalled()
  })

  it('counts only the fingers that landed in it, whichever came first', () => {
    const watch = watchScrollBox(box, onLayout)
    touch('touchstart', [1, 300])
    touch('touchmove', [1, 310])
    expect(watch.waitsForReader()).toBe(true)
    // Another rests outside the conversation, which hears nothing of it.
    touch('touchend', [1, 310], [[2, 800]])
    vi.advanceTimersByTime(300)
    expect(watch.readerScrollingUp()).toBe(false)
    expect(onLayout).toHaveBeenCalledOnce()

    touch('touchstart', [3, 300], [[2, 800], [3, 300]])
    touch('touchmove', [3, 310], [[2, 800], [3, 310]])
    expect(watch.readerScrollingUp()).toBe(true)
    watch.stop()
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
