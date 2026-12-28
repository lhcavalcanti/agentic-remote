import { CONNECTION_DROP_MAX_SECONDS, type ConnectionDropCause } from '../shared/connection-drops'
import { postConnectionDrop } from './api'

const KEY = 'agentic-remote:connection-drop'
/** This page made the slot, so the loss didn't outlive it. */
let started = false

/** Keeps the current loss over a reload or a sign-in. One slot for all pages, so one outage is one line. */
export function noteConnectionDrop(cause: ConnectionDropCause): void {
  try {
    const before = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { at?: number } | null
    localStorage.setItem(KEY, JSON.stringify({ at: before?.at ?? Date.now(), cause }))
    if (!before) started = true
  } catch { /* storage blocked: no record */ }
}

/** The hub is back: sends the loss once, best effort. */
export function sendConnectionDrop(): void {
  const samePage = started
  started = false
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return
    localStorage.removeItem(KEY)
    const drop = JSON.parse(raw) as { at: number; cause: ConnectionDropCause } | null
    if (!drop) return
    const seconds = Math.min(CONNECTION_DROP_MAX_SECONDS, Math.max(0, Math.round((Date.now() - drop.at) / 1000)))
    void postConnectionDrop({ cause: drop.cause, seconds, samePage }).catch(() => undefined)
  } catch { /* as above */ }
}
