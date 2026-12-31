import { useContext, useState } from 'react'
import type { ComponentPropsWithoutRef, MouseEvent } from 'react'
import { Check, Copy, MessagesSquare, Paperclip } from 'lucide-react'
import type { ExtraProps } from 'react-markdown'
import { parseSessionReferenceFilename } from '../../../../shared/session-references'
import { mentionName } from '../../../composer/session-mentions'
import { copyText } from '../../../copy-text'
import { RevealSentMessageContext } from '../../../sent-message'
import {
  conversationAttachmentPrefix, isConversationAttachmentPath, SessionReferencesContext,
} from '../conversation-attachments'

function AttachmentChip({ path }: { path: string }) {
  const name = path.slice(path.lastIndexOf('/') + 1)
    .replace(/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}-/i, '')
  const [result, setResult] = useState<'copied' | 'failed'>()
  const reveal = useContext(RevealSentMessageContext)
  const references = useContext(SessionReferencesContext)
  const target = parseSessionReferenceFilename(name)
  const session = target && references?.sessions.find((listed) =>
    listed.computerId === target.computerId && listed.id === target.sessionId)

  async function copy({ currentTarget }: MouseEvent<HTMLButtonElement>) {
    const copied = await copyText(path)
    if (!currentTarget.isConnected) return
    if (!copied) reveal()
    setResult(copied ? 'copied' : 'failed')
  }

  if (session && references) {
    const title = mentionName(session.title)
    return (
      <span className="conversation-attachment">
        <button aria-label={`Open session ${title}`} className="conversation-attachment__copy"
          onClick={() => references.open(session)} title={`Open ${title} on ${session.computerName}`} type="button">
          <span className="conversation-attachment__chip">
            <MessagesSquare aria-hidden="true" size={12} />
            <span>{title}</span>
          </span>
        </button>
      </span>
    )
  }

  return (
    <span className={`conversation-attachment${result === 'failed' ? ' conversation-attachment--copy-failed' : ''}`}>
      <button aria-label={`Copy path for ${name}`} className="conversation-attachment__copy"
        onClick={copy} title={path} type="button">
        <span className="conversation-attachment__chip">
          <Paperclip aria-hidden="true" size={12} />
          <span>{name}</span>
          {result === 'copied' ? <Check aria-hidden="true" size={12} /> : <Copy aria-hidden="true" size={12} />}
        </span>
      </button>
      <span className={result === 'failed' ? 'conversation-attachment__fallback' : 'visually-hidden'} role="status">
        {result === 'copied' ? 'Attachment path copied.' : result === 'failed' ? (
          <>Could not copy. Select this path instead. <code>{path}</code></>
        ) : ''}
      </span>
    </span>
  )
}

/** Only a paragraph containing an upload line becomes a chip. */
export function ConversationAttachmentParagraph({ node, children, ...props }: ComponentPropsWithoutRef<'p'> & ExtraProps) {
  const [label, code] = node?.children ?? []
  const value = code?.type === 'element' && code.tagName === 'code' && code.children.length === 1
    ? code.children[0] : undefined
  if (node?.position?.start.column === 1 && node.children.length === 2 &&
      label?.type === 'text' && label.value === conversationAttachmentPrefix &&
      value?.type === 'text' && isConversationAttachmentPath(value.value)) {
    return <AttachmentChip path={value.value} />
  }
  return <p {...props}>{children}</p>
}
