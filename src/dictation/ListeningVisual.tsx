import { useEffect, useRef } from 'react'
import type { ListeningLevelSource } from './level'

const meterTicks = 5
const meterPath = (ticks: number, height: number) => Array.from({ length: ticks }, (_, index) =>
  `M${20 + index * 32} ${24 - height / 2}v${height}`).join('')

/** Audio samples update only this decorative element, never the React tree. */
export function ListeningVisual({ source }: { source: ListeningLevelSource }) {
  const visual = useRef<HTMLSpanElement>(null)
  const signal = useRef<SVGPathElement>(null)

  useEffect(() => {
    const element = visual.current
    const path = signal.current
    if (!element || !path) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const history = new Float32Array(9)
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
  }, [source])

  return (
    <span aria-hidden="true" className="listening-visual listening-visual--bars" ref={visual}>
      <svg viewBox="0 0 168 48" focusable="false">
        <path className="listening-visual__ticks" d={meterPath(meterTicks, 6)} />
        <path className="listening-visual__signal" ref={signal} />
      </svg>
    </span>
  )
}
