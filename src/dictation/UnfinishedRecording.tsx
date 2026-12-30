import { useCallback, useEffect, useState } from 'react'
import { DeliveryWaitLine } from '../composer/QueueHoldLine'
import { messageTimeParts } from '../message-time'
import { recordingDuration } from '../voice-recorder'
import { discardRecording, finishRecording, reasonOf, RECORDINGS_CHANGED, rows, unfinishedRecordings, type Recording } from './kept-audio'

/** Where index.css has this row wait for the line of a held queue. */
const roomForOne = '(max-height: 420px), (max-height: 600px) and (orientation: portrait)'

/** Offers the text of a recording whose page ended before it came. Nothing happens to it by itself. */
export function UnfinishedRecording({ belongs, place, hidden, behind, onFocusLost }: {
  belongs: (target: string) => boolean
  /** Puts the text where a finished recording's goes; false when that could not be saved. */
  place: (text: string) => boolean
  hidden?: boolean
  /** The line of a held queue shows, which this waits for where there is room for one. */
  behind?: boolean
  onFocusLost?: () => void
}) {
  const [found, setFound] = useState<Recording[]>([])
  const [reading, setReading] = useState<Recording[]>([])
  const look = useCallback(() => unfinishedRecordings().then(setFound).catch(() => undefined), [])
  useEffect(() => {
    void look()
    window.addEventListener(RECORDINGS_CHANGED, look)
    return () => window.removeEventListener(RECORDINGS_CHANGED, look)
  }, [look])
  const working = reading.find(({ target }) => belongs(target))
  const recording = working ?? found.find(({ target }) => belongs(target))
  useEffect(() => {
    const takes = (target: string) => belongs(target) && !hidden && !recording && !(behind && window.matchMedia(roomForOne).matches)
    rows.add(takes)
    return () => { rows.delete(takes) }
  }, [belongs, hidden, behind, recording])
  if (!recording) return null
  const reason = recording.reason?.replace(/[^.!?…]$/, '$&.')
  const explain = (reason: string) => setFound((left) => left.map((other) =>
    other.id === recording.id ? { ...other, reason } : other))
  const get = () => {
    setReading((others) => [...others, recording])
    // The list first, so that it is not offered again for a moment.
    void finishRecording(recording, place).then(look, (failure) => look().then(() => explain(reasonOf(failure))))
      .then(() => setReading((others) => others.filter((other) => other !== recording)))
  }
  const discard = () => void discardRecording(recording.id).catch(() => explain('This browser could not delete it.'))
  const time = messageTimeParts(new Date(recording.startedAt).toISOString())?.label
  return (
    <DeliveryWaitLine
      action={{ text: 'Get the text', disabled: Boolean(working), onClick: get, onFocusLost }}
      hidden={hidden}
      key={recording.id}
      label="Unfinished recording"
      other={{ text: 'Discard', disabled: Boolean(working), onClick: discard }}
      reason={working ? 'Getting the text…'
        : `Recording from ${time} wasn’t finished (${recordingDuration(recording.seconds)}).${reason ? ` ${reason}` : ''}`}
    />
  )
}
