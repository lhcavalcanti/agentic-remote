import { useEffect, useState } from 'react'
import type { ManagedSession } from '../../shared/contracts'
import { getRuntimeOptions } from '../api'

/**
 * The display names of a session's runtime models, by id, read from the
 * catalog the runtime dialog uses while a change is queued for it.
 */
export function useRuntimeModelNames(
  session: ManagedSession | undefined,
): Record<string, string> | undefined {
  const [catalog, setCatalog] = useState<{ key: string; names: Record<string, string> }>()
  const computerId = session?.computerId
  const sessionId = session?.id
  const key = computerId && sessionId ? `${computerId}:${sessionId}` : undefined
  const wanted = Boolean(session?.pendingRuntime)
  const loaded = catalog?.key === key
  useEffect(() => {
    if (!wanted || loaded || !computerId || !sessionId) return
    let active = true
    void getRuntimeOptions(computerId, sessionId)
      .then((options) => {
        if (!active) return
        setCatalog({
          key: `${computerId}:${sessionId}`,
          names: Object.fromEntries(options.models.map((model) => [model.id, model.name])),
        })
      })
      // Without the catalog the summary names models by id.
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [computerId, loaded, sessionId, wanted])
  return loaded ? catalog?.names : undefined
}
