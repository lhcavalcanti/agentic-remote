import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { recordingDuration } from '../voice-recorder'
import type { ListeningVisualChoice } from './listening-visual-setting'
import type { ListeningLevelSource } from './level'

const meterTicks = 5
const meterPath = (ticks: number, height: number) => Array.from({ length: ticks }, (_, index) =>
  `M${20 + index * 32} ${24 - height / 2}v${height}`).join('')

/** Audio samples update only this decorative element, never the React tree. */
export function ListeningVisual({ variant, source }: { variant: ListeningVisualChoice; source: ListeningLevelSource }) {
  const visual = useRef<HTMLSpanElement>(null)
  const signal = useRef<SVGPathElement>(null)

  useEffect(() => {
    const element = visual.current
    const path = signal.current
    if (!element || !path) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const history = new Float32Array(variant === 'center' ? 21 : 9)
    let next = 0
    let latest = 0
    let frame = 0
    const draw = () => {
      frame = 0
      if (document.hidden || element.closest('[inert]') ||
        element.checkVisibility?.({ checkVisibilityCSS: true }) === false) return
      element.dataset.motion = motion.matches ? 'static' : 'live'
      if (motion.matches) {
        path.setAttribute('d', meterPath(Math.ceil(latest * meterTicks), 14))
      } else if (variant === 'halo') {
        element.style.setProperty('--listening-scale', String(1 + 0.22 * latest))
      } else {
        let shape = ''
        for (let index = 0; index < history.length; index += 1) {
          const x = 4 + 160 * index / (history.length - 1)
          const half = 3 + 18 * history[(next + index) % history.length]
          shape += `M${x.toFixed(2)} ${(24 - half).toFixed(2)}V${(24 + half).toFixed(2)}`
        }
        path.setAttribute('d', shape)
      }
    }
    const schedule = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame)
        frame = 0
      } else if (!frame) {
        frame = requestAnimationFrame(draw)
      }
    }
    const unsubscribe = source.subscribe((rms) => {
      if (document.hidden) return
      // Speech seldom reaches full scale; leave the bottom of the range quiet.
      latest = Math.min(1, Math.max(0, (rms - 0.01) * 3))
      history[next] = latest
      next = (next + 1) % history.length
      schedule()
    })
    schedule()
    motion.addEventListener('change', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      unsubscribe()
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [source, variant])

  return (
    <span aria-hidden="true" className={`listening-visual listening-visual--${variant}`} ref={visual}>
      {variant === 'halo' ? <span className="listening-visual__ring" /> : null}
      <svg viewBox="0 0 168 48" focusable="false">
        <path className="listening-visual__ticks" d={meterPath(meterTicks, 6)} />
        <path className="listening-visual__signal" ref={signal} />
      </svg>
    </span>
  )
}

export function ListeningStage({ source, seconds, onStop, microphone, phone, oracle = false, oracleOverlay = false, yieldToRequest = false }: {
  source: ListeningLevelSource
  seconds: number
  onStop: () => void
  microphone: RefObject<HTMLButtonElement | null>
  phone: boolean
  oracle?: boolean
  oracleOverlay?: boolean
  yieldToRequest?: boolean
}) {
  const stage = useRef<HTMLDivElement>(null)
  const stop = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const button = stop.current
    if (!button || typeof ResizeObserver === 'undefined') return
    let ownedFocus = document.activeElement === button
    const trackFocus = (event: FocusEvent) => { ownedFocus = event.target === button }
    const releaseFocus = () => {
      if (button.getClientRects().length) ownedFocus = false
    }
    // Observe the button itself: a container query can hide it without resizing the window.
    const observer = new ResizeObserver(() => {
      if (!ownedFocus || button.getClientRects().length) return
      ownedFocus = false
      if (document.activeElement === button || document.activeElement === document.body) {
        microphone.current?.focus({ preventScroll: true })
      }
    })
    document.addEventListener('focusin', trackFocus)
    button.addEventListener('blur', releaseFocus)
    observer.observe(button)
    return () => {
      observer.disconnect()
      document.removeEventListener('focusin', trackFocus)
      button.removeEventListener('blur', releaseFocus)
    }
  }, [microphone])

  useLayoutEffect(() => {
    // Hand focus back before hiding the extra Stop when a decision arrives.
    if (yieldToRequest && document.activeElement === stop.current) {
      microphone.current?.focus({ preventScroll: true })
    }
    if (stage.current) stage.current.hidden = yieldToRequest
  }, [microphone, yieldToRequest])

  return (
    <div className={`listening-stage${oracle ? ' listening-stage--oracle' : ''}`}
      data-oracle-open={oracleOverlay ? '' : undefined} ref={stage}>
      <div className="listening-stage__card">
        <span aria-hidden="true" className="listening-stage__status">Listening · {recordingDuration(seconds)}</span>
        {yieldToRequest ? null : <ListeningVisual source={source} variant="center" />}
        <button className="secondary-button listening-stage__stop" ref={stop} type="button"
          onMouseDown={(event) => { if (!phone) event.preventDefault() }}
          onClick={(event) => {
            if (document.activeElement === event.currentTarget) microphone.current?.focus({ preventScroll: true })
            onStop()
          }}>Stop</button>
      </div>
    </div>
  )
}
