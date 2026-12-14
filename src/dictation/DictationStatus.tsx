import { recordingDuration } from '../voice-recorder'
import type { LiveDictationStatus } from './use-live-dictation'
import type { ListeningLevelSource } from './level'
import { ListeningVisual } from './ListeningVisual'

export type ActiveDictationStatus = Exclude<LiveDictationStatus, 'idle'>

/** What dictation is doing, in words: "Listening · 0:07". */
function dictationStatusLabel(status: ActiveDictationStatus, seconds: number): string {
  if (status === 'connecting') return 'Connecting…'
  if (status === 'finishing') return 'Finishing…'
  return `Listening · ${recordingDuration(seconds)}`
}

/**
 * The compact status beside the dictation controls. Its timer changes every
 * second, so it is not a live region; the composer announces the changes
 * that matter.
 */
export function DictationStatus({
  status,
  seconds,
  className = '',
  bars,
}: {
  status: ActiveDictationStatus
  seconds: number
  className?: string
  bars?: ListeningLevelSource
}) {
  return (
    <span className={`dictation-status dictation-status--${status} ${className}`.trim()}>
      {status === 'listening' && bars
        ? <ListeningVisual source={bars} variant="bars" />
        : <i aria-hidden="true" />}
      {dictationStatusLabel(status, seconds)}
    </span>
  )
}
