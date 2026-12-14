import { createContext } from 'react'

/**
 * The calls whose line had keyboard focus when an update to the transcript
 * took that line away, as when the next call folds a single row into a run.
 * The row or fold standing for them in the same update takes focus back, and
 * the conversation lets the hand-off go once the update is drawn. Without a
 * conversation around them, rows hand nothing over.
 */
export const ActivityFocusHandoff = createContext<{ current: readonly string[] | undefined } | undefined>(undefined)
