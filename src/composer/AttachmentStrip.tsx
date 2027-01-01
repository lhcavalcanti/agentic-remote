import { FileText, MessagesSquare, RefreshCw, X } from 'lucide-react'
import type { ComposerProps } from './types'

export function AttachmentStrip({
  selectedAttachments,
  uploadingFile,
  onlyReferencePending,
  transcribing,
  sending,
  queueActionId,
  attachmentSize,
  onRetryAttachment,
  onRemoveAttachment,
}: Pick<ComposerProps,
  'selectedAttachments' | 'uploadingFile' | 'onlyReferencePending' | 'transcribing' | 'sending' |
  'queueActionId' | 'attachmentSize' | 'onRetryAttachment' | 'onRemoveAttachment'
>) {
  return (
    <ul aria-label="Attachments" aria-live="polite" className="composer-attachments">
      {selectedAttachments.map((attachment) => (
        <li
          aria-label={`${attachment.name} attachment`}
          className={`composer-attachment composer-attachment--${attachment.status}`}
          key={attachment.id}
        >
          {attachment.reference
            ? <MessagesSquare aria-hidden="true" size={18} />
            : <FileText aria-hidden="true" size={18} />}
          <span className="composer-attachment__details">
            <strong>{attachment.name}</strong>
            <small>
              {attachment.error ||
                (attachment.status === 'uploading' ? 'Uploading…' : 'Attached')}
              {/* The hub writes a reference's file, so its size is known only then. */}
              {attachment.reference && !attachment.size ? null : ` · ${attachmentSize(attachment.size)}`}
            </small>
            {attachment.summaryOnly
              ? <small className="composer-attachment__reason">Summary only. {attachment.summaryOnly}</small> : null}
          </span>
          {attachment.status === 'failed' && attachment.retryable ? (
            <button
              aria-label={`Retry ${attachment.name}`}
              className="composer-attachment__action"
              disabled={(uploadingFile && !onlyReferencePending) || transcribing || sending}
              onClick={() => onRetryAttachment(attachment)}
              type="button"
            >
              <RefreshCw size={15} />
            </button>
          ) : null}
          <button
            aria-label={`Remove ${attachment.name}`}
            className="composer-attachment__action"
            disabled={attachment.status === 'uploading' || sending || queueActionId !== undefined}
            onClick={() => onRemoveAttachment(attachment)}
            type="button"
          >
            <X size={15} />
          </button>
        </li>
      ))}
    </ul>
  )
}
