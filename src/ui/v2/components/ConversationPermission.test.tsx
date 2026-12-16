// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import type { PendingPermission } from '../../../../shared/contracts'
import { ConversationPermission } from './ConversationPermission'

const permission: PendingPermission = {
  requestId: 'fixture-permission',
  title: 'Allow the document validation command?',
  options: [
    { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
    { optionId: 'deny', name: 'Deny', kind: 'reject_once' },
  ],
}

afterEach(cleanup)

it('leaves focus with the reader after they leave terminal-only guidance in StrictMode', () => {
  const onReply = vi.fn(async () => false)
  const view = (current: PendingPermission) => (
    <StrictMode>
      <button type="button">Outside the card</button>
      <ConversationPermission disabled={false} onReply={onReply} permission={current} transcriptEnd={0} />
    </StrictMode>
  )
  const { rerender } = render(view(permission))
  act(() => screen.getByRole('button', { name: 'Allow once' }).focus())
  rerender(view({ ...permission, answerInTerminal: true, options: [] }))
  expect(screen.getByText('Answer this request in the Copilot terminal.')).toHaveFocus()
  const outside = screen.getByRole('button', { name: 'Outside the card' })
  act(() => outside.focus())
  rerender(view(permission))
  expect(outside).toHaveFocus()
})

function deferredReply() {
  let resolve!: (confirmed: boolean) => void
  const promise = new Promise<boolean>((settle) => { resolve = settle })
  return { promise, resolve }
}

it('shows who approved the current request only after the reply is confirmed', async () => {
  const reply = deferredReply()
  const onReply = vi.fn(() => reply.promise)
  const { rerender } = render(<ConversationPermission disabled={false} onReply={onReply} permission={permission} transcriptEnd={0} />)

  expect(screen.getByText('Needs your OK')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Allow once' }))
  expect(onReply).toHaveBeenCalledExactlyOnceWith('allow-once')
  expect(screen.queryByText('Approved by you')).not.toBeInTheDocument()
  await act(async () => reply.resolve(true))
  expect(screen.queryByText('Approved by you')).not.toBeInTheDocument()

  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={0} />)
  expect(await screen.findByText('Approved by you')).toBeVisible()
  expect(screen.getByRole('status')).toHaveTextContent(permission.title)
  expect(screen.getByRole('status')).toHaveTextContent('Allow once')
  expect(screen.getByRole('status').querySelector('[data-avatar="user"]')).toHaveAttribute('aria-hidden', 'true')
})

it.each([
  ['an unconfirmed Allow', 'Allow once', false],
  ['a confirmed Deny', 'Deny', true],
] as const)('does not claim approval after %s', async (_name, choice, confirmed) => {
  const reply = deferredReply()
  const onReply = () => reply.promise
  const { rerender } = render(<ConversationPermission disabled={false} onReply={onReply} permission={permission} transcriptEnd={0} />)
  fireEvent.click(screen.getByRole('button', { name: choice }))
  await act(async () => reply.resolve(confirmed))
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={0} />)
  expect(screen.queryByText('Approved by you')).not.toBeInTheDocument()
})

it('does not carry an old reply into a newer request', async () => {
  const reply = deferredReply()
  const onReply = () => reply.promise
  const { rerender } = render(<ConversationPermission disabled={false} onReply={onReply} permission={permission} transcriptEnd={0} />)
  fireEvent.click(screen.getByRole('button', { name: 'Allow once' }))
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={0}
    permission={{ ...permission, requestId: 'fixture-next', title: 'Allow the next command?' }} />)
  await act(async () => reply.resolve(true))
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={0} />)
  expect(screen.queryByText('Approved by you')).not.toBeInTheDocument()
})

it('does not reuse an approval when the terminal repeats a request ID', async () => {
  const onReply = vi.fn<(optionId: string) => Promise<boolean>>().mockResolvedValue(true)
  const { rerender } = render(<ConversationPermission disabled={false} onReply={onReply} permission={permission} transcriptEnd={0} />)
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Allow once' })))
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={0} />)
  expect(screen.getByText('Approved by you')).toBeVisible()

  rerender(<ConversationPermission disabled={false} onReply={onReply} permission={permission} transcriptEnd={0} />)
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Deny' })))
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={0} />)
  expect(screen.queryByText('Approved by you')).not.toBeInTheDocument()
})

it.each([true, false])('expires an approval when the next turn starts (late response: %s)', async (late) => {
  const reply = deferredReply()
  const onReply = () => reply.promise
  const { rerender } = render(<ConversationPermission disabled={false} onReply={onReply} permission={permission}
    transcriptEnd={520} lastUserPosition={10} />)
  fireEvent.click(screen.getByRole('button', { name: 'Allow once' }))

  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={520} lastUserPosition={10} />)
  if (!late) {
    await act(async () => reply.resolve(true))
    expect(screen.getByText('Approved by you')).toBeVisible()
  }
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={522} lastUserPosition={520} />)
  if (late) await act(async () => reply.resolve(true))
  expect(screen.queryByText('Approved by you')).not.toBeInTheDocument()
})

it('keeps an approval when paging reveals the original prompt before the held window', async () => {
  const onReply = vi.fn<(optionId: string) => Promise<boolean>>().mockResolvedValue(true)
  const { rerender } = render(<ConversationPermission disabled={false} onReply={onReply} permission={permission}
    transcriptEnd={520} />)
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Allow once' })))
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={520} />)
  expect(screen.getByText('Approved by you')).toBeVisible()
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={520} lastUserPosition={12} />)
  expect(screen.getByText('Approved by you')).toBeVisible()
})

it('anchors a receipt to the first loaded transcript rather than an unavailable one', async () => {
  const onReply = vi.fn<(optionId: string) => Promise<boolean>>().mockResolvedValue(true)
  const { rerender } = render(<ConversationPermission disabled={false} onReply={onReply} permission={permission}
    transcriptEnd={undefined} />)
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Allow once' })))
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={520} lastUserPosition={12} />)
  expect(screen.getByText('Approved by you')).toBeVisible()
  rerender(<ConversationPermission disabled={false} onReply={onReply} transcriptEnd={521} lastUserPosition={520} />)
  expect(screen.queryByText('Approved by you')).not.toBeInTheDocument()
})
