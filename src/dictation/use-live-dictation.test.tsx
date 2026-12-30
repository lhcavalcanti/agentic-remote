// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AudioOwnerPin } from '../../shared/audio-owners'
import type { DictationCapabilities } from '../../shared/dictation'
import {
  LiveDictationStartError,
  type LiveDictationCallbacks,
} from './live-dictation-client'
import { openMicrophone } from '../microphone'
import {
  useLiveDictation,
  type LiveDictation,
  type LiveDictationClientLike,
} from './use-live-dictation'

class FakeClient implements LiveDictationClientLike {
  readonly start = vi.fn(async () => {
    if (this.failure) throw await this.failure
  })
  readonly stop = vi.fn(async () => undefined)
  readonly cancel = vi.fn()
  failure: Error | Promise<Error> | undefined

  readonly callbacks: LiveDictationCallbacks

  constructor(callbacks: LiveDictationCallbacks) {
    this.callbacks = callbacks
  }
}

function setup(options: {
  draft?: string
  caret?: [number, number]
  capabilities?: DictationCapabilities | Error
  owner?: AudioOwnerPin
  rowSays?: boolean
  /** Whether the browser saves the draft; 'gone' when its session is. */
  saves?: boolean | 'gone'
  audioWorklet?: boolean
  microphone?: boolean
  failure?: Error | Promise<Error>
} = {}) {
  const clients: FakeClient[] = []
  const stored: Array<{ draft: string; selection?: [number, number] }> = []
  const announcements: string[] = []
  const errors: string[] = []
  const startFallback = vi.fn()
  const kept = { append: vi.fn(), end: vi.fn(), leave: vi.fn(async (_failure?: unknown) => options.rowSays ?? false) }
  const keepAudio = vi.fn(() => kept)
  const onEnd = vi.fn()
  const fetchCapabilities = vi.fn(async () => {
    const capabilities = options.capabilities ?? { live: true, computerName: 'Studio' }
    if (capabilities instanceof Error) throw capabilities
    return capabilities
  })
  const hook = { current: undefined as unknown as LiveDictation }
  let draft = options.draft ?? ''

  /** A composer: the live draft while dictating, else the stored one. */
  function Composer() {
    const [value, setValue] = useState(draft)
    const textarea = useRef<HTMLTextAreaElement>(null)
    hook.current = useLiveDictation({
      textarea: () => textarea.current,
      getDraft: () => draft,
      setDraft: (next, selection) => {
        draft = next
        stored.push({ draft: next, ...(selection ? { selection } : {}) })
        setValue(next)
        return options.saves === 'gone' ? undefined : options.saves ?? true
      },
      startFallback,
      announce: (message) => announcements.push(message),
      onError: (message) => errors.push(message),
      onEnd,
      origin: () => ({ target: 'studio:one', generation: 'first' }),
      dependencies: {
        keepAudio,
        captureOwner: async () => options.owner,
        fetchCapabilities,
        audioWorkletSupported: () => options.audioWorklet ?? true,
        microphoneSupported: () => options.microphone ?? true,
        createClient: (callbacks) => {
          const client = new FakeClient(callbacks)
          client.failure = options.failure
          clients.push(client)
          return client
        },
        // As laid out by `layOut`: a 20px line for every 20 characters.
        caretLine: (_textarea, index) => ({ top: Math.floor(index / 20) * 20, bottom: Math.floor(index / 20) * 20 + 20 }),
      },
    })
    return <textarea aria-label="Message" onChange={() => undefined} ref={textarea} value={hook.current.draft ?? value} />
  }

  const view = render(<Composer />)
  const textarea = view.getByRole('textbox') as HTMLTextAreaElement
  textarea.setSelectionRange(...(options.caret ?? [draft.length, draft.length]))
  const client = () => clients[0]
  const begin = async () => {
    await act(async () => {
      await hook.current.start()
    })
  }
  const text = (committed: string, tentative = '') => act(() => {
    client().callbacks.onText({ committed, tentative })
  })
  /** The user changes the textarea while dictating, leaving the caret at `caret`. */
  const edit = (next: string, caret: number) => {
    const previous = textarea.value
    textarea.value = next
    textarea.setSelectionRange(caret, caret)
    act(() => hook.current.onUserEdit(previous, next))
  }
  /** Something else writes the stored draft while dictating, as a failed send gives its words back. */
  const writeStored = (next: string) => {
    draft = next
  }
  return {
    hook, textarea, clients, client, stored, announcements, errors, startFallback, onEnd, begin, text, edit, writeStored,
    fetchCapabilities, kept, keepAudio,
  }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] })
})

afterEach(() => {
  cleanup()
  document.body.replaceChildren()
  vi.useRealTimers()
})

describe('live dictation in a composer', () => {
  it('shows confirmed and tentative words at the caret, and stores only the final text', async () => {
    const harness = setup({ draft: 'Please the bug', caret: [7, 7] })
    await harness.begin()
    expect(harness.hook.current.status).toBe('listening')
    expect(harness.announcements).toEqual(['Listening'])
    harness.text('', 'fix')
    expect(harness.textarea.value).toBe('Please fix the bug')
    expect(harness.hook.current.tentativeWords).toBe(1)
    harness.text('fix', 'that')
    expect(harness.textarea.value).toBe('Please fix that the bug')
    expect(harness.stored).toEqual([])

    await act(async () => harness.hook.current.stop())
    expect(harness.hook.current.status).toBe('finishing')
    expect(harness.client().stop).toHaveBeenCalled()
    act(() => harness.client().callbacks.onFinal('fix that login'))
    expect(harness.stored).toEqual([{ draft: 'Please fix that login the bug', selection: [21, 21] }])
    expect(harness.textarea.value).toBe('Please fix that login the bug')
    expect(harness.hook.current.status).toBe('idle')
    expect(harness.hook.current.draft).toBeUndefined()
    expect(harness.onEnd).toHaveBeenCalledOnce()
  })

  it('counts the seconds while listening', async () => {
    const harness = setup()
    await harness.begin()
    act(() => {
      vi.advanceTimersByTime(7_100)
    })
    expect(harness.hook.current.seconds).toBe(7)
  })

  it('restores the draft and its selection on Cancel', async () => {
    const harness = setup({ draft: 'Send the old words now', caret: [9, 18] })
    await harness.begin()
    harness.text('new', 'words')
    expect(harness.textarea.value).toBe('Send the new words now')
    act(() => harness.hook.current.cancel())
    expect(harness.client().cancel).toHaveBeenCalled()
    expect(harness.stored).toEqual([{ draft: 'Send the old words now', selection: [9, 18] }])
    expect(harness.hook.current.draft).toBeUndefined()
    expect(harness.announcements.at(-1)).toBe('Dictation cancelled')
  })

  it('keeps an edit made before the dictated words and goes on dictating', async () => {
    const harness = setup({ draft: 'Hi there', caret: [8, 8] })
    await harness.begin()
    harness.text('my friend')
    expect(harness.textarea.value).toBe('Hi there my friend')
    harness.edit('Hi! there my friend', 3)
    harness.text('my friend', 'again')
    expect(harness.textarea.value).toBe('Hi! there my friend again')
    expect(harness.client().cancel).not.toHaveBeenCalled()
    expect(harness.stored).toEqual([])
  })

  it('hands the draft to the user when they edit the dictated words', async () => {
    const harness = setup({ draft: 'Hi there', caret: [8, 8] })
    await harness.begin()
    harness.text('my friend')
    harness.edit('Hi there my fiend', 13)
    expect(harness.client().cancel).toHaveBeenCalled()
    expect(harness.stored).toEqual([{ draft: 'Hi there my fiend', selection: [13, 13] }])
    expect(harness.announcements.at(-1)).toBe('Dictation stopped')
    expect(harness.hook.current.status).toBe('idle')
    act(() => harness.client().callbacks.onFinal('my friend'))
    expect(harness.stored).toHaveLength(1)
  })

  it('stops and keeps the confirmed words when the microphone is interrupted', async () => {
    const harness = setup()
    await harness.begin()
    harness.text('kept', 'maybe')
    await act(async () => harness.client().callbacks.onInterrupted?.('The page went to the background'))
    expect(harness.client().stop).toHaveBeenCalled()
    expect(harness.announcements.at(-1)).toBe('Dictation stopped: the microphone was interrupted')
    act(() => harness.client().callbacks.onFinal('kept'))
    expect(harness.stored.at(-1)?.draft).toBe('kept')
  })

  it('moves the caret with the words only while it sits at their end', async () => {
    const harness = setup({ draft: 'Note:', caret: [5, 5] })
    harness.textarea.focus()
    await harness.begin()
    harness.text('', 'one')
    expect(harness.textarea.selectionStart).toBe(9)
    harness.text('one', 'two')
    expect(harness.textarea.value).toBe('Note: one two')
    expect(harness.textarea.selectionStart).toBe(13)
    harness.textarea.setSelectionRange(2, 2)
    harness.text('one two', 'three')
    expect(harness.textarea.selectionStart).toBe(2)
  })

  it('does not focus a composer that is not focused', async () => {
    const harness = setup({ draft: 'Note:', caret: [5, 5] })
    await harness.begin()
    harness.text('', 'one')
    expect(harness.textarea.value).toBe('Note: one')
    expect(document.activeElement).not.toBe(harness.textarea)
  })
})

describe('the screen while dictating', () => {
  const release = vi.fn(async () => undefined)
  const request = vi.fn(async () => ({ release }))

  beforeEach(() => {
    release.mockClear()
    request.mockClear()
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
  })

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  it.each([
    ['it finishes', (harness: ReturnType<typeof setup>) => harness.client().callbacks.onFinal('words')],
    ['it is cancelled', (harness: ReturnType<typeof setup>) => harness.hook.current.cancel()],
    ['its page goes away', () => cleanup()],
  ])('stays on from the tap until %s', async (_label, end) => {
    const harness = setup()
    let answer!: (capabilities: DictationCapabilities) => void
    harness.fetchCapabilities.mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
    let started: Promise<void> | undefined
    await act(async () => { started = harness.hook.current.start() })
    expect(harness.hook.current.status).toBe('connecting')
    expect(request).toHaveBeenCalledExactlyOnceWith('screen')
    await act(async () => {
      answer({ live: true, computerName: 'Studio' })
      await started
    })
    expect(harness.hook.current.status).toBe('listening')
    expect(release).not.toHaveBeenCalled()
    await act(async () => end(harness))
    expect(release).toHaveBeenCalledOnce()
  })

  it('is not waited for', async () => {
    request.mockReturnValueOnce(new Promise(() => undefined))
    const harness = setup()
    await harness.begin()
    expect(harness.hook.current.status).toBe('listening')
  })

  it('goes back to normal when dictation cannot start', async () => {
    const harness = setup()
    let refuse!: (error: Error) => void
    harness.fetchCapabilities.mockReturnValueOnce(new Promise((_resolve, reject) => { refuse = reject }))
    let started: Promise<void> | undefined
    await act(async () => { started = harness.hook.current.start() })
    expect(release).not.toHaveBeenCalled()
    await act(async () => {
      refuse(new Error('Studio is offline'))
      await started
    })
    expect(harness.startFallback).toHaveBeenCalledOnce()
    expect(release).toHaveBeenCalledOnce()
  })
})

describe('ending beside other changes', () => {
  it('keeps words the stored draft gained while dictating, and adds the dictated words after them', async () => {
    const harness = setup()
    await harness.begin()
    harness.text('spoken words')
    harness.writeStored('Sent first')
    act(() => harness.client().callbacks.onFinal('spoken words.'))
    expect(harness.stored).toEqual([{ draft: 'Sent first\n\nspoken words.', selection: [25, 25] }])
  })

  it('leaves a stored draft that changed while dictating as it is on Cancel', async () => {
    const harness = setup({ draft: 'Mine' })
    await harness.begin()
    harness.text('spoken')
    harness.writeStored('Restored')
    act(() => harness.hook.current.cancel())
    expect(harness.stored).toEqual([{ draft: 'Restored' }])
  })

  it('shows why a stream failed, keeps its confirmed words and says it stopped', async () => {
    const harness = setup({ draft: 'Note:' })
    await harness.begin()
    harness.text('kept words', 'maybe')
    await act(async () => {
      const { callbacks } = harness.client()
      callbacks.onError({ code: 'engine_failed', message: 'Live dictation could not decode three times in a row', fatal: true })
      callbacks.onError({ code: 'unavailable', message: 'The dictation connection closed', fatal: true })
      callbacks.onFinal('kept words')
    })
    expect(harness.errors).toEqual(['Live dictation could not decode three times in a row'])
    expect(harness.stored.at(-1)?.draft).toBe('Note: kept words')
    expect(harness.announcements).toEqual(['Listening', 'Dictation stopped'])
  })
})

describe('keeping the audio', () => {
  const failure = { code: 'unavailable', message: 'The dictation connection closed', fatal: true }

  it.each([
    ['is deleted once the final text is stored', 'end', (harness: ReturnType<typeof setup>) => harness.client().callbacks.onFinal('all of it')],
    ['is deleted on Cancel', 'end', (harness: ReturnType<typeof setup>) => harness.hook.current.cancel()],
    ['is deleted when an edit takes the words over', 'end', (harness: ReturnType<typeof setup>) => harness.edit('al of', 2)],
    ['stays with the reason when the final text does not come', 'leave', (harness: ReturnType<typeof setup>) => {
      harness.client().callbacks.onError(failure)
      harness.client().callbacks.onFinal('all of')
    }],
    ['stays when its page goes away', 'leave', () => cleanup()],
  ] as const)('%s', async (_label, how, end) => {
    const harness = setup()
    await harness.begin()
    expect(harness.keepAudio).toHaveBeenCalledExactlyOnceWith({ target: 'studio:one', generation: 'first' })
    const sound = new Int16Array(1_600)
    harness.client().callbacks.onAudio?.(sound)
    expect(harness.kept.append).toHaveBeenCalledExactlyOnceWith(sound)
    harness.text('all of', 'it')
    // Nothing of it reaches the draft before it ends, as before.
    expect(harness.stored).toEqual([])
    act(() => { end(harness) })
    expect(harness.kept[how]).toHaveBeenCalledOnce()
    expect(harness.kept[how === 'end' ? 'leave' : 'end']).not.toHaveBeenCalled()
    if (harness.errors.length > 0) expect(harness.kept.leave).toHaveBeenCalledWith(failure.message)
  })
})

describe('keeping the audio until its text is saved', () => {
  const unsaved = 'Check whether the message has its text.'
  const finish = (harness: ReturnType<typeof setup>) => harness.client().callbacks.onFinal('all of it')
  const takeOver = (harness: ReturnType<typeof setup>) => harness.edit('al of', 2)

  it.each([
    ['finished, and could not be saved', false, finish, unsaved],
    ['finished after its session was closed', 'gone', finish, undefined],
    ['taken over by an edit that could not be saved', false, takeOver, unsaved],
  ] as const)('leaves that of one %s', async (_label, saves, end, reason) => {
    const harness = setup({ saves })
    await harness.begin()
    harness.text('all of', 'it')
    await act(async () => { end(harness) })
    expect(harness.kept.leave).toHaveBeenCalledExactlyOnceWith(reason)
    expect(harness.kept.end).not.toHaveBeenCalled()
  })

  it('deletes that of a cancelled one, also when the restored draft could not be saved', async () => {
    const harness = setup({ saves: false })
    await harness.begin()
    harness.text('all of', 'it')
    await act(async () => { harness.hook.current.cancel() })
    expect(harness.kept.end).toHaveBeenCalledOnce()
    expect(harness.kept.leave).not.toHaveBeenCalled()
  })
})

describe('saying why it failed', () => {
  it.each([[false, ['The dictation connection closed']], [true, []]])('leaves that to the row where it does (%s)', async (rowSays, errors) => {
    const harness = setup({ rowSays })
    await harness.begin()
    harness.client().callbacks.onAudio?.(new Int16Array(1_600))
    await act(async () => {
      harness.client().callbacks.onError({ code: 'unavailable', message: 'The dictation connection closed', fatal: true })
      harness.client().callbacks.onFinal('all of')
    })
    expect(harness.errors).toEqual(errors)
    expect(harness.announcements).toContain('Dictation stopped')
  })
})

describe('falling back to recording', () => {
  it('passes the captured pairing to recording when live startup reports offline', async () => {
    const owner = { computerId: 'original-route', lifecycleGeneration: 'original-generation' }
    const harness = setup({
      owner, failure: new LiveDictationStartError('node_offline', 'Cannot continue live', true),
    })
    await harness.begin()

    expect(harness.client().start).toHaveBeenCalledWith(owner)
    expect(harness.startFallback).toHaveBeenCalledWith(owner)
  })

  it.each([
    ['live dictation is unavailable', { capabilities: { live: false, reason: 'Studio is offline', computerName: 'Studio' } },
      'Recording instead. Studio is offline'],
    ['the capabilities cannot be read', { capabilities: new Error('offline') }, 'Recording instead'],
    ['the browser has no AudioWorklet', { audioWorklet: false }, 'Recording instead. This browser cannot stream audio'],
    ['the page cannot use the microphone', { microphone: false }, 'Recording instead. This page cannot use the microphone'],
    ['the transcription computer is busy', { failure: new LiveDictationStartError('busy', 'Live dictation is already in use on Studio', true) },
      'Recording instead. Live dictation is already in use on Studio'],
  ])('records and uploads when %s', async (_label, options, announcement) => {
    const harness = setup(options)
    await harness.begin()
    expect(harness.startFallback).toHaveBeenCalledTimes(1)
    expect(harness.onEnd).toHaveBeenCalledOnce()
    expect(harness.announcements).toEqual([announcement])
    expect(harness.hook.current.status).toBe('idle')
    expect(harness.hook.current.draft).toBeUndefined()
  })

  it.each([
    ['stops the microphone recording was to take over when dictation is cancelled meanwhile', 'audio-suspended', 1],
    ['leaves a later recording\'s ready microphone alone when a cancelled start fails late', 'unavailable', 0],
  ])('%s', async (_name, code, stops) => {
    const track = Object.assign(new EventTarget(), { stop: vi.fn(), enabled: true, muted: false, readyState: 'live' })
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async () => ({ state: 'prompt' }) } })
    const microphone = await openMicrophone({ getUserMedia: async () => ({ getTracks: () => [track] }) as unknown as MediaStream })
    let refuse!: (error: Error) => void
    const harness = setup({ failure: new Promise((resolve) => { refuse = resolve }) })
    let starting!: Promise<void>
    await act(async () => { starting = Promise.resolve(harness.hook.current.start()) })
    act(() => harness.hook.current.cancel())
    microphone.release()
    expect(track.stop).not.toHaveBeenCalled()
    refuse(new LiveDictationStartError(code, 'It did not start', true))
    await act(() => starting)
    expect(harness.startFallback).not.toHaveBeenCalled()
    expect(track.stop).toHaveBeenCalledTimes(stops)
    window.dispatchEvent(new Event('pagehide'))
    Reflect.deleteProperty(navigator, 'permissions')
  })

  it('asks the hub nothing when the page cannot use the microphone', async () => {
    const harness = setup({ microphone: false })
    await harness.begin()
    expect(harness.fetchCapabilities).not.toHaveBeenCalled()
    expect(harness.clients).toEqual([])
  })

  it('shows a start failure that recording cannot fix', async () => {
    const harness = setup({ failure: new LiveDictationStartError('permission-denied', 'Microphone permission was denied', false) })
    await harness.begin()
    expect(harness.startFallback).not.toHaveBeenCalled()
    expect(harness.errors).toEqual(['Microphone permission was denied'])
    expect(harness.announcements).toEqual([])
    expect(harness.hook.current.status).toBe('idle')
  })
})

describe('saying how it ended', () => {
  it('finishes when the final words arrive', async () => {
    const harness = setup({ draft: 'Note: ' })
    await harness.begin()
    harness.text('', 'ship it')
    act(() => harness.hook.current.stop())
    act(() => harness.client().callbacks.onFinal('ship it'))
    expect(harness.onEnd).toHaveBeenCalledExactlyOnceWith('finished')
  })

  it('is cancelled by Cancel', async () => {
    const harness = setup({ draft: 'Keep ' })
    await harness.begin()
    harness.text('', 'not this')
    act(() => harness.hook.current.cancel())
    expect(harness.onEnd).toHaveBeenCalledExactlyOnceWith('cancelled')
  })

  it('is cancelled by an edit that takes the dictated words over', async () => {
    const harness = setup({ draft: 'Hi there', caret: [8, 8] })
    await harness.begin()
    harness.text('my friend')
    harness.edit('Hi there my fiend', 13)
    expect(harness.onEnd).toHaveBeenCalledExactlyOnceWith('cancelled')
  })

  it('fails when the stream fails, keeping its confirmed words', async () => {
    const harness = setup()
    await harness.begin()
    act(() => {
      const { callbacks } = harness.client()
      callbacks.onError({ code: 'engine_failed', message: 'Live dictation could not decode three times in a row', fatal: true })
      callbacks.onFinal('kept words')
    })
    expect(harness.stored.at(-1)?.draft).toBe('kept words')
    expect(harness.onEnd).toHaveBeenCalledExactlyOnceWith('failed')
  })

  it('fails when it cannot start, or records instead', async () => {
    const refused = setup({ failure: new LiveDictationStartError('permission-denied', 'Microphone permission was denied', false) })
    await refused.begin()
    expect(refused.onEnd).toHaveBeenCalledExactlyOnceWith('failed')
    cleanup()
    const recording = setup({ audioWorklet: false })
    await recording.begin()
    expect(recording.onEnd).toHaveBeenCalledExactlyOnceWith('failed')
  })
})

describe('following the newest words', () => {
  const view = 60
  /** Lays the text box out as a 60px view of 20px lines, one line per 20 characters, scrolled to `top`. */
  function layOut(textarea: HTMLTextAreaElement, top: number) {
    let scrollTop = 0
    const height = () => Math.max(view, Math.ceil(textarea.value.length / 20) * 20)
    Object.defineProperties(textarea, {
      clientHeight: { configurable: true, get: () => view },
      scrollHeight: { configurable: true, get: height },
      scrollTop: {
        configurable: true,
        get: () => scrollTop,
        set: (value: number) => { scrollTop = Math.max(0, Math.min(value, height() - view)) },
      },
    })
    textarea.scrollTop = top
  }
  const end = (textarea: HTMLTextAreaElement) => textarea.scrollHeight - textarea.clientHeight
  const longDraft = 'Earlier notes that already fill the box '.repeat(3)

  it('keeps the newest words in view as they run past the bottom of the box', async () => {
    const harness = setup({ draft: longDraft })
    layOut(harness.textarea, 1_000)
    expect(harness.textarea.scrollTop).toBe(end(harness.textarea))
    await harness.begin()
    harness.text('one two three four five six seven', 'eight')
    expect(harness.textarea.scrollTop).toBeGreaterThan(0)
    expect(harness.textarea.scrollTop).toBe(end(harness.textarea))
    harness.text('one two three four five six seven eight nine ten eleven twelve', 'thirteen fourteen')
    expect(harness.textarea.scrollTop).toBe(end(harness.textarea))
  })

  it('leaves a reader who scrolled back to reread where they are', async () => {
    const harness = setup({ draft: longDraft })
    layOut(harness.textarea, 1_000)
    await harness.begin()
    harness.text('one two three', '')
    harness.textarea.scrollTop = 0
    harness.text('one two three four five six seven eight nine ten eleven', 'twelve')
    expect(harness.textarea.scrollTop).toBe(0)
    // Back at the end, it follows again.
    harness.textarea.scrollTop = end(harness.textarea)
    harness.text('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen', 'sixteen')
    expect(harness.textarea.scrollTop).toBe(end(harness.textarea))
  })

  describe('before text that follows them', () => {
    const draft = `Start. ${'The notes that come after them stay below. '.repeat(3)}`
    /** Where the dictated words end, on the 20-character lines `layOut` models. */
    const wordsEnd = (textarea: HTMLTextAreaElement, last: string) => textarea.value.indexOf(last) + last.length
    const inView = (textarea: HTMLTextAreaElement, index: number) => {
      const top = Math.floor(index / 20) * 20
      return top >= textarea.scrollTop && top + 20 <= textarea.scrollTop + textarea.clientHeight
    }

    it('keeps the newest words in view as they push that text down, on an unfocused box', async () => {
      const harness = setup({ draft, caret: [7, 7] })
      layOut(harness.textarea, 0)
      await harness.begin()
      harness.text('one two three four five six seven eight nine ten', 'eleven')
      expect(document.activeElement).not.toBe(harness.textarea)
      expect(harness.textarea.scrollTop).toBeGreaterThan(0)
      expect(inView(harness.textarea, wordsEnd(harness.textarea, 'eleven'))).toBe(true)
      harness.text('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen', 'sixteen')
      expect(inView(harness.textarea, wordsEnd(harness.textarea, 'sixteen'))).toBe(true)
      expect(harness.textarea.value.endsWith(draft.slice(7))).toBe(true)
    })

    it('leaves a reader who scrolled away from them where they are', async () => {
      const harness = setup({ draft, caret: [7, 7] })
      layOut(harness.textarea, 0)
      await harness.begin()
      harness.text('one two three', '')
      harness.textarea.scrollTop = end(harness.textarea)
      const away = harness.textarea.scrollTop
      expect(inView(harness.textarea, wordsEnd(harness.textarea, 'three'))).toBe(false)
      harness.text('one two three four five six seven eight nine ten eleven', 'twelve')
      expect(harness.textarea.scrollTop).toBe(away)
    })
  })
})
