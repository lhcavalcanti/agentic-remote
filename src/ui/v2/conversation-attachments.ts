import { createContext } from 'react'
import type { Paragraph, PhrasingContent, Root, RootContent } from 'mdast'
import type { ManagedSession } from '../../../shared/contracts'
import type { SessionReferenceTarget } from '../../../shared/session-references'

/** Finds the session a prompt refers to or comes from while it is listed, and opens it. */
export const SessionReferencesContext = createContext<{
  find: (target: SessionReferenceTarget) => ManagedSession | undefined
  open: (session: ManagedSession) => void
} | undefined>(undefined)

export const conversationAttachmentPrefix = 'Attached file: '

export function isConversationAttachmentPath(path: string) {
  return path.startsWith('/') && !path.endsWith('/')
}

/** Separate upload lines from adjacent prose without reparsing the prompt. */
export function remarkConversationAttachmentLines() {
  return (root: Root) => {
    root.children = root.children.flatMap<RootContent>((node) => node.type === 'paragraph' ? splitAttachmentLines(node) : [node])
  }
}

function splitAttachmentLines(paragraph: Paragraph): Paragraph[] {
  if (paragraph.children.length < 2) return [paragraph]
  const nodes = [...paragraph.children]
  const blocks: Paragraph[] = []
  let prose: PhrasingContent[] = []

  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index]!
    const label = prose.at(-1)
    const next = nodes[index + 1]
    const position = node.position
    if (node.type !== 'inlineCode' || !position ||
        position.start.column !== conversationAttachmentPrefix.length + 1 ||
        position.start.line !== position.end.line || !isConversationAttachmentPath(node.value) ||
        label?.type !== 'text' || !label.value.endsWith(conversationAttachmentPrefix) ||
        (next && next.type !== 'break' && !(next.type === 'text' && /^[\r\n]/.test(next.value)))) {
      prose.push(node)
      continue
    }

    prose.pop()
    const before = label.value.slice(0, -conversationAttachmentPrefix.length).replace(/(?:\r\n?|\n)$/, '')
    if (before) prose.push({ ...label, value: before })
    if (prose.at(-1)?.type === 'break') prose.pop()
    if (prose.length) blocks.push({ type: 'paragraph', children: prose })
    blocks.push({
      type: 'paragraph',
      children: [{ type: 'text', value: conversationAttachmentPrefix }, node],
      position: { start: { line: position.start.line, column: 1 }, end: position.end },
    })
    prose = []

    if (next?.type === 'break') index++
    if (next?.type === 'text') {
      const after = next.value.replace(/^(?:\r\n?|\n)/, '')
      if (after) nodes[index + 1] = { ...next, value: after }
      else index++
    }
  }

  if (!blocks.length) return [paragraph]
  if (prose.length) blocks.push({ type: 'paragraph', children: prose })
  return blocks
}
