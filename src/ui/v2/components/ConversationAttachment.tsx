import { useState } from 'react'
import type { ComponentPropsWithoutRef } from 'react'
import { Check, Copy, Paperclip } from 'lucide-react'
import type { ExtraProps } from 'react-markdown'
import { copyText } from '../../../copy-text'

function AttachmentChip({ path }: { path: string }) {
  const name = path.slice(path.lastIndexOf('/') + 1)
    .replace(/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}-/i, '')
  const [result, setResult] = useState<'copied' | 'failed'>()

  return (
    <span className="conversation-attachment">
      <button aria-label={`Copy path for ${name}`} className="conversation-attachment__copy"
        onClick={async () => setResult(await copyText(path) ? 'copied' : 'failed')} title={path} type="button">
        <span className="conversation-attachment__chip">
          <Paperclip aria-hidden="true" size={12} />
          <span>{name}</span>
          {result === 'copied' ? <Check aria-hidden="true" size={12} /> : <Copy aria-hidden="true" size={12} />}
        </span>
      </button>
      <span className="visually-hidden" role="status">
        {result === 'copied' ? 'Attachment path copied.' : result === 'failed' ? `Could not copy attachment path: ${path}` : ''}
      </span>
    </span>
  )
}

/** Only the upload formatter's standalone paragraph becomes a chip. */
export function ConversationAttachmentParagraph({ node, children, ...props }: ComponentPropsWithoutRef<'p'> & ExtraProps) {
  const [label, code] = node?.children ?? []
  const value = code?.type === 'element' && code.tagName === 'code' && code.children.length === 1
    ? code.children[0] : undefined
  if (node?.position?.start.column === 1 && node.children.length === 2 &&
      label?.type === 'text' && label.value === 'Attached file: ' &&
      value?.type === 'text' && value.value.startsWith('/') && !value.value.endsWith('/')) {
    return <AttachmentChip path={value.value} />
  }
  return <p {...props}>{children}</p>
}
