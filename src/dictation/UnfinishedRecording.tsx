import { useEffect, useState } from 'react'
import { DeliveryWaitLine } from '../composer/QueueHoldLine'
import { messageTimeParts } from '../message-time'
import { recordingDuration } from '../voice-recorder'
import { discardRecording, finishRecording, RECORDINGS_CHANGED, unfinishedRecordings, type Recording } from './kept-audio'

/** Offers the text of a recording whose page ended before it came. Nothing happens to it by itself. */
export function UnfinishedRecording({ belongs, place, hidden, onFocusLost }: {
  belongs: (target: string) => boolean
  /** Puts the text where a finished recording's goes; false when that could not be saved. */
  place: (text: string) => boolean
  hidden?: boolean
  onFocusLost?: () => void
}) {
  const [found, setFound] = useState<Recording[]>([])
  const [work, setWork] = useState<{ recording: Recording; failure?: string }>()
  useEffect(() => {
    const look = () => void unfinishedRecordings().then(setFound, () => undefined)
    look()
    window.addEventListener(RECORDINGS_CHANGED, look)
    return () => window.removeEventListener(RECORDINGS_CHANGED, look)
  }, [])
  const working = work && !work.failure && belongs(work.recording.target)
  const recording = working ? work.recording : found.find(({ target }) => belongs(target))
  if (!recording) return null
  const get = () => {
    setWork({ recording })
    finishRecording(recording, place).then(
      () => setWork(undefined),
      (error: unknown) => setWork({ recording, failure: error instanceof Error ? error.message : String(error) }),
    )
  }
  const failure = work?.recording.id === recording.id && work.failure ? ` ${work.failure}` : ''
  const time = messageTimeParts(new Date(recording.startedAt).toISOString())?.label
  return (
    <DeliveryWaitLine
      action={{ text: 'Get the text', disabled: Boolean(working), onClick: get, onFocusLost }}
      hidden={hidden}
      key={recording.id}
      label="Unfinished recording"
      other={{ text: 'Discard', disabled: Boolean(working), onClick: () => void discardRecording(recording.id) }}
      reason={working ? 'Getting the text…'
        : `Recording from ${time} wasn’t finished (${recordingDuration(recording.seconds)}).${failure}`}
    />
  )
}
