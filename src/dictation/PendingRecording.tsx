import type { PendingRecording } from './voice-recordings'

/** Where dictation says what it is doing: a recording that is still to become text. */
export function PendingRecordingRow({
  recording: { state, found },
  onRetry,
  onDiscard,
  className = '',
}: {
  recording: PendingRecording
  onRetry: () => void
  onDiscard: () => void
  className?: string
}) {
  const failed = state === 'failed'
  return (
    <div className={`recording-panel recording-panel--pending ${className}`.trim()} role="status">
      <span className="recording-panel__status">
        <i aria-hidden="true" />
        {failed ? 'Not transcribed'
          : found ? 'Transcribing a recording that was cut off…' : 'Transcribing what you said…'}
      </span>
      {failed ? (
        <>
          <button className="recording-panel__cancel" onClick={onDiscard} type="button">Discard</button>
          <button className="recording-panel__stop" onClick={onRetry} type="button">Try again</button>
        </>
      ) : null}
    </div>
  )
}
