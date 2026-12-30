import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { AudioOwnerPin } from '../../shared/audio-owners'
import type { DictationCapabilities } from '../../shared/dictation'
import { getTranscriptionOwner } from '../api'
import { useKeepAwake } from '../keep-awake'
import {
  beginSpan,
  cancelSpan,
  rebaseSpan,
  renderSpan,
  settleSpan,
  type DictationSpan,
  type RenderedSpan,
} from './draft-span'
import {
  LiveDictationClient,
  LiveDictationStartError,
  fetchDictationCapabilities,
  type LiveDictationCallbacks,
} from './live-dictation-client'
import { caretLine } from './caret-line'
import { createListeningLevelSource, type ListeningLevelSource } from './level'
import { PCM, voiceRecordings, type VoiceRecording, type VoiceRecordings } from './voice-recordings'

export type LiveDictationStatus = 'idle' | 'connecting' | 'listening' | 'finishing'

/**
 * How dictation ended: `finished` once its final words are stored (or when it
 * was stopped before it heard anything), `cancelled` by Cancel or by an edit
 * that took the dictated words over, and `failed` when it broke, could not
 * start, or recorded instead.
 */
export type LiveDictationOutcome = 'finished' | 'cancelled' | 'failed'

/** How close to the end of a scrolled text box still counts as at its end. */
const FOLLOW_SLACK_PX = 8

export interface LiveDictationClientLike {
  start(owner?: AudioOwnerPin): Promise<void>
  stop(): Promise<void>
  cancel(): void
}

export interface LiveDictationDependencies {
  captureOwner(): Promise<AudioOwnerPin | undefined>
  fetchCapabilities(): Promise<DictationCapabilities>
  createClient(callbacks: LiveDictationCallbacks): LiveDictationClientLike
  audioWorkletSupported(): boolean
  /** False outside a secure context, where browsers offer no microphone. */
  microphoneSupported(): boolean
  /** Keeps the audio until its text is stored. */
  recordings: Pick<VoiceRecordings, 'begin'>
  /** Where the line holding a position sits in the text box's scrolled content. */
  caretLine(textarea: HTMLTextAreaElement, index: number): { top: number; bottom: number }
}

export interface UseLiveDictationOptions {
  textarea: () => HTMLTextAreaElement | null
  /** The stored draft, which dictation starts from. */
  getDraft: () => string
  /**
   * Stores the draft: with each confirmed word, with every word on screen when
   * the page is hidden, and, with the caret, when dictation ends.
   */
  setDraft: (draft: string, selection?: [number, number]) => void
  /** Whose draft it is: a session's key, or Oracle. */
  target: () => string
  /** Today's record-and-upload dictation. */
  startFallback: (owner: AudioOwnerPin | undefined) => void
  /** The composer's polite live region. */
  announce: (message: string) => void
  /** Shows a failure where the composer shows its other errors, so it is seen and stays. */
  onError: (message: string) => void
  /** Dictation ended, and how; called after any `setDraft`. */
  onEnd?: (outcome: LiveDictationOutcome) => void
  measureListeningLevel?: boolean
  dependencies?: Partial<LiveDictationDependencies>
}

export interface LiveDictation {
  status: LiveDictationStatus
  seconds: number
  tentativeWords: number
  listeningLevel?: ListeningLevelSource
  /** What the text box shows while dictating: the draft with the dictated words in it. */
  draft: string | undefined
  start(): Promise<void>
  stop(): void
  cancel(): void
  /** The text box changed while dictating; `previous` is the draft it showed. */
  onUserEdit(previous: string, next: string): void
}

interface Stream {
  client?: LiveDictationClientLike
  span?: DictationSpan
  rendered?: RenderedSpan
  text: string
  ended: boolean
  /** The dictated words in the stored draft, and the draft they were stored with. */
  storedText: string
  storedDraft?: string
  recording?: VoiceRecording
  /** Why the stream failed, once it has. */
  failure?: string
}

const defaultDependencies: LiveDictationDependencies = {
  captureOwner: getTranscriptionOwner,
  fetchCapabilities: () => fetchDictationCapabilities(),
  createClient: (callbacks) => new LiveDictationClient(callbacks),
  audioWorkletSupported: () => typeof globalThis.AudioWorkletNode === 'function',
  microphoneSupported: () => typeof globalThis.navigator?.mediaDevices?.getUserMedia === 'function',
  recordings: voiceRecordings,
  caretLine,
}

/** How a text box's lines are measured: as the page lays them out, unless a test lays them out itself. */
function lineMeasure(options: UseLiveDictationOptions): LiveDictationDependencies['caretLine'] {
  return options.dependencies?.caretLine ?? caretLine
}

/** Whether the dictated words, which end at `rendered.end`, are in view in the text box. */
function wordsInView(
  textarea: HTMLTextAreaElement,
  rendered: RenderedSpan,
  measure: LiveDictationDependencies['caretLine'],
): boolean {
  if (rendered.end === rendered.draft.length) {
    return textarea.scrollHeight - textarea.scrollTop - textarea.clientHeight <= FOLLOW_SLACK_PX
  }
  const line = measure(textarea, rendered.end)
  return line.top >= textarea.scrollTop - FOLLOW_SLACK_PX &&
    line.bottom <= textarea.scrollTop + textarea.clientHeight + FOLLOW_SLACK_PX
}

/**
 * Live dictation into one composer. While it runs, the text box shows the
 * draft with the confirmed and tentative words at the caret; the stored draft
 * follows with the confirmed ones, so a page that is ended keeps them. The
 * audio is kept too, and transcribed again when the final text does not come.
 */
export function useLiveDictation(options: UseLiveDictationOptions): LiveDictation {
  const optionsRef = useRef(options)
  useLayoutEffect(() => {
    optionsRef.current = options
  })
  const [status, setStatus] = useState<LiveDictationStatus>('idle')
  useKeepAwake(status !== 'idle')
  const [listeningLevel, setListeningLevel] = useState<ListeningLevelSource>()
  const [seconds, setSeconds] = useState(0)
  const [view, setView] = useState<{ draft: string; tentativeWords: number }>()
  const streamRef = useRef<Stream | undefined>(undefined)
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const selectionRef = useRef<[number, number] | undefined>(undefined)
  // Where the next words end, when they are to be scrolled into view.
  const followRef = useRef<{ end: number; atEnd: boolean } | undefined>(undefined)

  const stopTimer = useCallback(() => {
    if (timerRef.current !== undefined) clearInterval(timerRef.current)
    timerRef.current = undefined
  }, [])

  /** Stores `result`, the draft with the dictated words in it, keeping whatever reached the stored draft meanwhile. */
  const store = useCallback((stream: Stream, result: string, selection?: [number, number]) => {
    const settled = settleSpan(
      stream.span!, optionsRef.current.getDraft(), result, selection ?? [result.length, result.length], stream.storedDraft)
    stream.storedDraft = result
    return settled
  }, [])

  /** Stores the dictated words so far, so they outlive the page. */
  const checkpoint = useCallback((stream: Stream, text: string) => {
    if (!stream.span) return
    stream.storedText = text
    const rendered = renderSpan(stream.span, text)
    const { draft, selection } = store(stream, rendered.draft, [rendered.end, rendered.end])
    optionsRef.current.setDraft(draft)
    stream.recording?.place({ text, start: (selection?.[1] ?? draft.length) - text.length, length: draft.length })
  }, [store])

  /** Ends the stream in this composer and stores `result`, the draft the user saw. */
  const settle = useCallback((
    stream: Stream,
    outcome: LiveDictationOutcome,
    result?: string,
    selection?: [number, number],
  ) => {
    stream.ended = true
    if (streamRef.current === stream) streamRef.current = undefined
    stopTimer()
    setView(undefined)
    setListeningLevel(undefined)
    setStatus('idle')
    setSeconds(0)
    if (result !== undefined && stream.span) {
      const settled = store(stream, result, selection)
      optionsRef.current.setDraft(settled.draft, settled.selection)
    }
    if (outcome !== 'failed' || !stream.recording?.recover()) stream.recording?.drop()
    optionsRef.current.onEnd?.(outcome)
  }, [stopTimer, store])

  const ensureSpan = (stream: Stream): void => {
    if (stream.span) return
    const draft = optionsRef.current.getDraft()
    const textarea = optionsRef.current.textarea()
    const start = textarea?.selectionStart ?? draft.length
    const end = textarea?.selectionEnd ?? start
    stream.span = beginSpan(draft, start, end)
    stream.rendered = renderSpan(stream.span, '')
  }

  /** Shows `text` in the span, keeping the caret where the user left it. */
  const show = useCallback((stream: Stream, text: string, tentativeWords: number) => {
    ensureSpan(stream)
    const previous = stream.rendered!
    const next = renderSpan(stream.span!, text)
    const textarea = optionsRef.current.textarea()
    selectionRef.current = undefined
    // The newest words stay in view as they run past the bottom of the box,
    // at its end or before text that follows them; a reader who scrolled away
    // from them is left there.
    followRef.current = textarea && wordsInView(textarea, previous, lineMeasure(optionsRef.current))
      ? { end: next.end, atEnd: next.end === next.draft.length }
      : undefined
    if (textarea && textarea === globalThis.document?.activeElement) {
      const caret = textarea.selectionStart
      const caretEnd = textarea.selectionEnd
      const shift = next.draft.length - previous.draft.length
      const place = (position: number) => position === previous.end
        ? next.end
        : position > previous.end ? position + shift : Math.min(position, next.end)
      selectionRef.current = [place(caret), caretEnd === caret ? place(caret) : place(caretEnd)]
    }
    stream.rendered = next
    stream.text = text
    setView({ draft: next.draft, tentativeWords })
  }, [])

  useLayoutEffect(() => {
    const textarea = optionsRef.current.textarea()
    const selection = selectionRef.current
    selectionRef.current = undefined
    if (selection) textarea?.setSelectionRange(selection[0], selection[1])
    const follow = followRef.current
    followRef.current = undefined
    if (!follow || !textarea) return
    if (follow.atEnd) {
      textarea.scrollTop = textarea.scrollHeight
      return
    }
    // Their line, and the box's padding below it, come into view.
    const line = lineMeasure(optionsRef.current)(textarea, follow.end)
    const padding = Number.parseFloat(getComputedStyle(textarea).paddingBottom) || 0
    const below = line.bottom + padding - textarea.scrollTop - textarea.clientHeight
    if (below > 0) textarea.scrollTop += below
  }, [view])

  const finish = useCallback((stream: Stream, text: string) => {
    if (stream.ended) return
    ensureSpan(stream)
    // A page hidden before its stream broke stored more words than were confirmed.
    const final = stream.failure && stream.storedText.startsWith(text) ? stream.storedText : text
    if (stream.failure) checkpoint(stream, final)
    const rendered = renderSpan(stream.span!, final)
    settle(stream, stream.failure ? 'failed' : 'finished', rendered.draft, [rendered.end, rendered.end])
    // A failure was already shown with its reason, or its recording is being transcribed.
    optionsRef.current.announce(stream.failure ? 'Dictation stopped' : 'Dictation finished')
  }, [checkpoint, settle])

  const stop = useCallback(() => {
    const stream = streamRef.current
    if (!stream || stream.ended) return
    if (!stream.span) {
      // Still connecting: nothing was dictated yet.
      stream.client?.cancel()
      settle(stream, 'finished')
      return
    }
    setStatus('finishing')
    stopTimer()
    void stream.client?.stop()
    stream.recording?.flush()
  }, [settle, stopTimer])

  const cancel = useCallback(() => {
    const stream = streamRef.current
    if (!stream || stream.ended) return
    stream.client?.cancel()
    if (stream.span) {
      const restored = cancelSpan(stream.span)
      settle(stream, 'cancelled', restored.draft, [restored.selectionStart, restored.selectionEnd])
    } else {
      settle(stream, 'cancelled')
    }
    optionsRef.current.announce('Dictation cancelled')
  }, [settle])

  const start = useCallback(async () => {
    if (streamRef.current) return
    const stream: Stream = { text: '', storedText: '', ended: false }
    streamRef.current = stream
    setStatus('connecting')
    let owner: AudioOwnerPin | undefined
    const fallback = (reason?: string) => {
      settle(stream, 'failed')
      optionsRef.current.startFallback(owner)
      optionsRef.current.announce(reason ? `Recording instead. ${reason}` : 'Recording instead')
    }
    const fail = (error: unknown) => {
      if (stream.ended) return
      settle(stream, 'failed')
      optionsRef.current.onError(error instanceof Error && error.message ? error.message : 'Live dictation could not start')
    }
    const deps: LiveDictationDependencies = { ...defaultDependencies, ...optionsRef.current.dependencies }
    if (!deps.microphoneSupported()) return fallback('This page cannot use the microphone')
    try {
      owner = await deps.captureOwner()
    } catch (error) {
      return fail(error)
    }
    if (stream.ended) return
    let capabilities: DictationCapabilities | undefined
    try {
      capabilities = await deps.fetchCapabilities()
    } catch {
      capabilities = undefined
    }
    if (stream.ended) return
    if (!capabilities) return fallback()
    if (!capabilities.live) return fallback(capabilities.reason)
    if (!deps.audioWorkletSupported()) return fallback('This browser cannot stream audio')

    const levelSource = optionsRef.current.measureListeningLevel ? createListeningLevelSource() : undefined
    const recording = deps.recordings.begin({ target: optionsRef.current.target(), owner, type: PCM })
    stream.recording = recording
    const client = deps.createClient({
      onAudio: (pcm16) => recording.append(pcm16),
      onLevel: levelSource?.publish,
      onText: ({ committed, tentative }) => {
        if (stream.ended) return
        const text = [committed, tentative].filter(Boolean).join(' ')
        show(stream, text, tentative ? tentative.split(/\s+/u).length : 0)
        // The words a hidden page stored stay until more than those are confirmed.
        if (!stream.storedText.startsWith(committed)) checkpoint(stream, committed)
      },
      onFinal: (text) => finish(stream, text),
      onError: (error) => {
        // The first fatal error says why; a closing connection after it adds nothing.
        if (stream.ended || !error.fatal || stream.failure !== undefined) return
        stream.failure = error.message
        // With its audio kept, it is transcribed again instead.
        if (!recording.heard) optionsRef.current.onError(error.message)
      },
      onInterrupted: () => {
        if (stream.ended) return
        optionsRef.current.announce('Dictation stopped: the microphone was interrupted')
        stop()
      },
    })
    stream.client = client
    try {
      await client.start(owner)
    } catch (error) {
      if (stream.ended) return
      if (error instanceof LiveDictationStartError && error.fallback) return fallback(error.message)
      fail(error)
      return
    }
    if (stream.ended) return
    ensureSpan(stream)
    setView({ draft: stream.rendered!.draft, tentativeWords: 0 })
    setListeningLevel(levelSource)
    setStatus('listening')
    const startedAt = performance.now()
    setSeconds(0)
    timerRef.current = setInterval(() => {
      setSeconds(Math.floor((performance.now() - startedAt) / 1_000))
    }, 250)
    optionsRef.current.announce('Listening')
  }, [checkpoint, finish, settle, show, stop])

  const onUserEdit = useCallback((previous: string, next: string) => {
    const stream = streamRef.current
    if (!stream?.span || !stream.rendered || stream.ended) return
    const textarea = optionsRef.current.textarea()
    const caret = textarea?.selectionStart ?? next.length
    const rebased = rebaseSpan(stream.span, stream.rendered, previous, next, caret)
    if (rebased === 'takeover') {
      stream.client?.cancel()
      settle(stream, 'cancelled', next, [caret, caret])
      optionsRef.current.announce('Dictation stopped')
      return
    }
    stream.span = rebased
    const rendered = renderSpan(rebased, stream.text)
    stream.rendered = rendered
    const shift = rendered.draft.length - next.length
    selectionRef.current = textarea && textarea === globalThis.document?.activeElement
      ? [caret > rendered.start ? caret + shift : caret, caret > rendered.start ? caret + shift : caret]
      : undefined
    setView((current) => ({ draft: rendered.draft, tentativeWords: current?.tentativeWords ?? 0 }))
  }, [settle])

  // A hidden page may never be shown again, so all of it is stored.
  useEffect(() => {
    const hidden = () => {
      const stream = streamRef.current
      if (globalThis.document.visibilityState !== 'hidden' || !stream || stream.ended) return
      if (stream.text !== stream.storedText) checkpoint(stream, stream.text)
      stream.recording?.flush()
    }
    globalThis.document.addEventListener('visibilitychange', hidden)
    return () => globalThis.document.removeEventListener('visibilitychange', hidden)
  }, [checkpoint])

  // Unmounting releases the microphone and drops the stream; the next page finds its audio.
  useEffect(() => () => {
    const stream = streamRef.current
    if (!stream || stream.ended) return
    stream.ended = true
    stream.client?.cancel()
    stream.recording?.letGo()
    stopTimer()
  }, [stopTimer])

  return {
    status,
    seconds,
    tentativeWords: view?.tentativeWords ?? 0,
    listeningLevel: status === 'listening' ? listeningLevel : undefined,
    draft: view?.draft,
    start,
    stop,
    cancel,
    onUserEdit,
  }
}
