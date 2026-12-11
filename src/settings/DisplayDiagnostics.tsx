import { useEffect, useState } from 'react'
import { appViewportSettleDelays } from '../app-viewport'
import { installedAsApp } from '../pwa'

function rounded(value: number) {
  return Math.round(value * 100) / 100
}

function readDisplay() {
  const probe = document.createElement('span')
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;transition-property:none'
  document.body.append(probe)
  // Measuring an actual box resolves env() even when WebKit leaves it
  // unresolved in a computed custom property.
  const height = (value: string) => {
    if (!CSS.supports('height', value)) return 'unavailable'
    probe.style.height = value
    return rounded(probe.getBoundingClientRect().height)
  }
  const units = ['100vh', '100dvh', '100lvh'].map(height)
  const insets = ['top', 'right', 'bottom', 'left'].map((side) => height(`env(safe-area-inset-${side}, 0px)`))
  probe.remove()

  const viewport = window.visualViewport
  const header = document.querySelector('.conversation-header')
  return {
    screenHeight: window.screen.height,
    innerHeight: window.innerHeight,
    clientHeight: document.documentElement.clientHeight,
    viewport: viewport ? `${rounded(viewport.height)} px, top ${rounded(viewport.offsetTop)} px` : 'unavailable',
    units: units.join(' / '),
    insets: insets.join(' / '),
    scrollY: rounded(window.scrollY),
    headerPadding: header ? getComputedStyle(header).paddingTop : undefined,
    standalone: installedAsApp(),
  }
}

function DisplayMeasurements() {
  const [display, setDisplay] = useState<ReturnType<typeof readDisplay>>()
  useEffect(() => {
    let frame: number | undefined
    let timers: number[] = []
    const refresh = () => {
      if (frame !== undefined) return
      frame = window.requestAnimationFrame(() => {
        frame = undefined
        setDisplay(readDisplay())
      })
    }
    const viewport = window.visualViewport
    const resample = () => {
      refresh()
      for (const timer of timers) window.clearTimeout(timer)
      timers = appViewportSettleDelays.map((delay) => window.setTimeout(refresh, delay))
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') resample()
    }
    const events = ['resize', 'scroll']
    const settlingEvents = ['pageshow', 'orientationchange']
    for (const event of events) window.addEventListener(event, refresh)
    for (const event of settlingEvents) window.addEventListener(event, resample)
    viewport?.addEventListener('resize', refresh)
    viewport?.addEventListener('scroll', refresh)
    document.addEventListener('visibilitychange', onVisibilityChange)
    resample()
    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame)
      for (const timer of timers) window.clearTimeout(timer)
      for (const event of events) window.removeEventListener(event, refresh)
      for (const event of settlingEvents) window.removeEventListener(event, resample)
      viewport?.removeEventListener('resize', refresh)
      viewport?.removeEventListener('scroll', refresh)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  if (!display) return null
  return (
    <p className="dialog-message">
      Screen height: {display.screenHeight} px<br />
      innerHeight: {display.innerHeight} px<br />
      clientHeight: {display.clientHeight} px<br />
      visualViewport: {display.viewport}<br />
      100vh / 100dvh / 100lvh: {display.units} px<br />
      Safe area (top/right/bottom/left): {display.insets} px<br />
      scrollY: {display.scrollY} px<br />
      {display.headerPadding ? <>Header top padding: {display.headerPadding}<br /></> : null}
      Standalone: {display.standalone ? 'yes' : 'no'}
    </p>
  )
}

export function DisplayDiagnostics() {
  const [expanded, setExpanded] = useState(false)
  if (!installedAsApp()) return null
  return (
    <details className="dialog-message display-diagnostics" onToggle={(event) => setExpanded(event.currentTarget.open)}>
      <summary>Display</summary>
      {expanded ? <DisplayMeasurements /> : null}
    </details>
  )
}
