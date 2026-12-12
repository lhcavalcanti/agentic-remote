import { useSyncExternalStore } from 'react'

export const listeningVisualChoices = { bars: 'Bars', center: 'Center', halo: 'Halo' } as const
export type ListeningVisualChoice = keyof typeof listeningVisualChoices

const storageKey = 'agentic-remote:listening-visual'
const changed = 'agentic-remote:listening-visual-changed'
let fallback: ListeningVisualChoice | undefined

function isChoice(value: string | null): value is ListeningVisualChoice {
  return value !== null && Object.hasOwn(listeningVisualChoices, value)
}

function readChoice(): ListeningVisualChoice {
  if (fallback) return fallback
  try {
    const stored = window.localStorage.getItem(storageKey)
    return isChoice(stored) ? stored : 'bars'
  } catch {
    return 'bars'
  }
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) notify()
  }
  window.addEventListener(changed, notify)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(changed, notify)
    window.removeEventListener('storage', onStorage)
  }
}

const subscribeDisabled = () => () => {}
const disabledChoice = () => undefined

export function useListeningVisual(enabled: boolean) {
  return useSyncExternalStore(enabled ? subscribe : subscribeDisabled, enabled ? readChoice : disabledChoice)
}

export function setListeningVisual(value: string) {
  if (!isChoice(value)) return
  try {
    window.localStorage.setItem(storageKey, value)
    fallback = undefined
  } catch {
    fallback = value
  }
  window.dispatchEvent(new Event(changed))
}
