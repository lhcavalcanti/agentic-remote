// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PendingUserInput } from '../../../shared/contracts'
import { UserInputCard } from './PromptCards'

afterEach(cleanup)

const question = [
  'Review this **synthetic** recording request before answering.',
  '',
  '| Field | Current | Proposed |',
  '| --- | --- | --- |',
  '| Duration | None | 180 minutes |',
  '| Destination | None | `cache-only` |',
  '',
  '**Environment:** `test`',
  '',
  '```json',
  '{',
  '  "TestName": "example-recording",',
  '  "CacheOnly": true',
  '}',
  '```',
  '',
  'No operation is executed by this example.',
].join('\n')

const request: PendingUserInput = {
  requestId: 'synthetic-question',
  question,
  choices: ['Confirm', 'Decline'],
  allowFreeform: true,
}

describe('agent question Markdown', () => {
  it.each([false, true])('renders safe breaks without executing HTML in structured=%s questions', (structured) => {
    const onReply = vi.fn()
    const { container } = render(<UserInputCard request={{
      ...request,
      question: 'First<br>second<br/>third<br />fourth\n\n<script>bad()</script>\n\n<div>inert</div>',
      ...(structured ? {
        form: { fields: [{ name: 'note', title: 'Note', type: 'string' as const, required: false }] },
      } : {}),
    }} disabled={false} onReply={onReply} />)
    const message = container.querySelector('.user-input-card__question')!
    expect(message.querySelectorAll('br')).toHaveLength(3)
    expect(message.querySelector('script, div')).toBeNull()
    expect(message.textContent).toContain('<script>bad()</script>')
    expect(message.textContent).toContain('<div>inert</div>')
    expect(onReply).not.toHaveBeenCalled()
  })

  it.each([false, true])('renders rich text with structured form=%s', (structured) => {
    const onReply = vi.fn()
    const { container } = render(<UserInputCard
      request={structured ? {
        ...request,
        form: { fields: [{ name: 'note', title: 'Optional note', type: 'string', required: false }] },
      } : request}
      disabled={false}
      onReply={onReply}
    />)

    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader')).toHaveLength(3)
    expect(within(table).getByRole('cell', { name: '180 minutes' })).toBeVisible()
    expect(container.querySelector('strong')).toHaveTextContent('synthetic')
    expect(container.querySelector('pre > code.language-json')?.textContent).toBe(
      '{\n  "TestName": "example-recording",\n  "CacheOnly": true\n}\n',
    )
    expect(container.querySelector('h3 table, h3 pre, p table, p pre')).toBeNull()
    expect(onReply).not.toHaveBeenCalled()
  })

  it('keeps ordinary choices and freeform answers unchanged', () => {
    const onReply = vi.fn()
    render(<UserInputCard request={{ ...request, question: 'Which option?' }} disabled={false} onReply={onReply} />)
    expect(screen.getByRole('heading', { name: 'Which option?', level: 3 })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onReply).toHaveBeenLastCalledWith({ answer: 'Confirm', wasFreeform: false })
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: 'A different option' } })
    fireEvent.submit(input.closest('form')!)
    expect(onReply).toHaveBeenLastCalledWith({ answer: 'A different option', wasFreeform: true })
  })

  it('keeps structured values and cancellation separate from Markdown', () => {
    const onReply = vi.fn()
    render(<UserInputCard request={{
      ...request,
      form: { fields: [{ name: 'note', title: 'Optional note', type: 'string', required: false }] },
    }} disabled={false} onReply={onReply} />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Optional note' }), {
      target: { value: 'Keep **this** literal' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onReply).toHaveBeenLastCalledWith({
      answer: '{"note":"Keep **this** literal"}',
      values: { note: 'Keep **this** literal' },
      wasFreeform: false,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onReply).toHaveBeenLastCalledWith({ action: 'cancel', answer: '', wasFreeform: false })
  })

  it('does not turn raw HTML or unsafe links into executable content', () => {
    const { container } = render(<UserInputCard request={{
      ...request,
      question: '<script>alert("example")</script>\n\n[Unsafe](javascript:alert%281%29)\n\n**Readable**',
    }} disabled={false} onReply={vi.fn()} />)
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('a')?.getAttribute('href')).not.toMatch(/^javascript:/i)
    expect(container.querySelector('strong')).toHaveTextContent('Readable')
  })

  it('opens an external link in a new tab, leaving the question in place', () => {
    render(<UserInputCard request={{ ...request, question: 'Read [the notes](https://example.test/notes) first.' }} disabled={false} onReply={vi.fn()} />)
    const link = screen.getByRole('link', { name: 'the notes' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('identifies the MCP recipient without loading images in its Markdown', () => {
    const { container } = render(<UserInputCard request={{
      ...request,
      mcpServerName: 'preview-index',
      question: 'Choose a preview.\n\n![Preview unavailable](https://example.test/preview.png)\n\n' +
        '[![Open preview](https://example.test/link.png)](https://example.test/preview)\n\n' +
        '[![](https://example.test/unlabeled.png)](https://example.test/unlabeled)\n\n**Read only**',
      form: { fields: [] },
    }} disabled={false} onReply={vi.fn()} />)
    expect(screen.getByText('preview-index')).toBeVisible()
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('Preview unavailable')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Open preview' })).toHaveAttribute('href', 'https://example.test/preview')
    expect(container.querySelectorAll('a')).toHaveLength(1)
    expect(screen.getByText('Read only')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Submit' }).closest('form')).toHaveAccessibleDescription(
      'Answers are sent to MCP server preview-index.',
    )
  })

  it('submits a fractional MCP number and one Unicode character, omitting an untouched optional checklist', () => {
    const onReply = vi.fn()
    render(<UserInputCard request={{
      ...request, mcpServerName: 'preview-index', form: { fields: [
        { name: 'factor', title: 'Preview scale', type: 'number', required: true },
        { name: 'label', title: 'Short label', type: 'string', required: true, minLength: 1, maxLength: 1 },
        { name: 'extras', title: 'Extras', type: 'array', required: false, minItems: 1,
          options: [{ value: 'notes', label: 'Notes' }] },
      ] },
    }} disabled={false} onReply={onReply} />)
    const factor = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Preview scale' })
    const label = screen.getByRole('textbox', { name: 'Short label' })
    expect(label).toHaveAccessibleDescription('Use exactly 1 character.')
    expect(screen.getByText('Use exactly 1 character.')).toBeVisible()
    fireEvent.change(factor, { target: { value: '1.5' } })
    fireEvent.change(label, { target: { value: '🙂a' } })
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled()
    fireEvent.change(label, { target: { value: '🙂' } })
    expect(factor.validity.stepMismatch).toBe(false)
    expect(label).not.toHaveAttribute('maxlength')
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onReply).toHaveBeenCalledExactlyOnceWith({
      answer: '',
      values: { factor: 1.5, label: '🙂' }, wasFreeform: false,
    })
  })

  it('lets an integer field submit an integer above a fractional minimum', () => {
    const onReply = vi.fn()
    render(<UserInputCard request={{
      ...request, mcpServerName: 'preview-index', form: { fields: [
        { name: 'copies', title: 'Preview copies', type: 'integer', required: true, minimum: 1.5, maximum: 3.5 },
      ] },
    }} disabled={false} onReply={onReply} />)
    const copies = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Preview copies' })
    fireEvent.change(copies, { target: { value: '2' } })
    expect(copies.validity.stepMismatch).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onReply).toHaveBeenCalledExactlyOnceWith({ answer: '', values: { copies: 2 }, wasFreeform: false })
  })

  it('does not duplicate large MCP form values into the limited plain-answer field', () => {
    const onReply = vi.fn()
    render(<UserInputCard request={{
      ...request, mcpServerName: 'preview-index', form: { fields: [
        { name: 'first', title: 'First note', type: 'string', required: true },
        { name: 'second', title: 'Second note', type: 'string', required: true },
      ] },
    }} disabled={false} onReply={onReply} />)
    const first = 'a'.repeat(11_000)
    const second = 'b'.repeat(11_000)
    fireEvent.change(screen.getByRole('textbox', { name: 'First note' }), { target: { value: first } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Second note' }), { target: { value: second } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onReply.mock.calls[0]?.[0].answer.length).toBe(0)
    expect(onReply.mock.calls[0]?.[0].values.first).toBe(first)
    expect(onReply.mock.calls[0]?.[0].values.second).toBe(second)
    expect(onReply).toHaveBeenCalledOnce()
  })

  it('explains why an MCP text value over the reply limit cannot be submitted', () => {
    const onReply = vi.fn()
    render(<UserInputCard request={{
      ...request, mcpServerName: 'preview-index', form: { fields: [
        { name: 'note', title: 'Preview note', type: 'string', required: true, maxLength: 15_000 },
      ] },
    }} disabled={false} onReply={onReply} />)
    const note = screen.getByRole('textbox', { name: 'Preview note' })
    const submit = screen.getByRole('button', { name: 'Submit' })
    const fits = '🙂'.repeat(10_000)
    fireEvent.change(note, { target: { value: `${fits}🙂` } })
    expect(submit).toBeDisabled()
    expect(note).toHaveAccessibleDescription(/shorten.*reply limit/i)
    fireEvent.submit(note.closest('form')!)
    expect(onReply).not.toHaveBeenCalled()

    fireEvent.change(note, { target: { value: fits } })
    expect(submit).toBeEnabled()
    expect(note).toHaveAccessibleDescription('Use at most 15000 characters.')
    fireEvent.click(submit)
    expect(onReply).toHaveBeenCalledExactlyOnceWith({ answer: '', values: { note: fits }, wasFreeform: false })
  })

  it('blocks an MCP reply whose individually legal values exceed the JSON byte limit together', () => {
    const onReply = vi.fn()
    const text = '🙂'.repeat(10_000)
    const fields = Array.from({ length: 27 }, (_, index) => ({
      name: `note${index}`, title: `Note ${index}`, type: 'string' as const, required: true, default: text,
    }))
    render(<UserInputCard request={{
      ...request, mcpServerName: 'preview-index', form: { fields },
    }} disabled={false} onReply={onReply} />)

    const submit = screen.getByRole('button', { name: 'Submit' })
    const note = screen.getByRole('textbox', { name: 'Note 0' })
    expect(submit).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent(/answers are too large to send together/i)
    fireEvent.submit(note.closest('form')!)
    expect(onReply).not.toHaveBeenCalled()

    fireEvent.change(note, { target: { value: 'Short note' } })
    expect(submit).toBeEnabled()
    fireEvent.click(submit)
    expect(onReply).toHaveBeenCalledExactlyOnceWith({
      answer: '', wasFreeform: false,
      values: { ...Object.fromEntries(fields.map(({ name }) => [name, text])), note0: 'Short note' },
    })
  })

  it('lets users omit an empty default when it alone pushes an MCP reply over the limit', () => {
    const onReply = vi.fn()
    const text = '🙂'.repeat(10_000)
    const notes = Array.from({ length: 26 }, (_, index) => ({
      name: `note${index}`, title: `Note ${index}`, type: 'string' as const, required: true, default: text,
    }))
    const tail = 'a'.repeat(8220)
    render(<UserInputCard request={{
      ...request, mcpServerName: 'preview-index', form: { fields: [
        ...notes,
        { name: 'tail', title: 'Tail', type: 'string', required: true, default: tail },
        { name: 'blank', title: 'Blank field', type: 'string', required: false, maxLength: 0, default: '' },
      ] },
    }} disabled={false} onReply={onReply} />)

    const submit = screen.getByRole('button', { name: 'Submit' })
    expect(submit).toBeDisabled()
    const omit = screen.getByRole('checkbox', { name: 'Leave blank defaults unanswered' })
    omit.focus()
    fireEvent.click(omit)
    expect(omit).toBeChecked()
    expect(omit).toHaveFocus()
    expect(submit).toBeEnabled()
    fireEvent.click(submit)
    expect(onReply).toHaveBeenCalledExactlyOnceWith({
      answer: '', wasFreeform: false,
      values: { ...Object.fromEntries(notes.map(({ name }) => [name, text])), tail },
    })

    fireEvent.change(screen.getByRole('textbox', { name: 'Tail' }), { target: { value: 'Short note' } })
    omit.focus()
    fireEvent.click(omit)
    expect(omit).not.toBeChecked()
    expect(omit).toHaveFocus()
    expect(submit).toBeEnabled()
    fireEvent.click(submit)
    expect(onReply.mock.lastCall?.[0].values).toHaveProperty('blank', '')
  })

  it('lets an optional MCP choice be cleared without sending an empty value', () => {
    const onReply = vi.fn()
    render(<UserInputCard request={{
      ...request, mcpServerName: 'preview-index', form: { fields: [
        { name: 'tone', title: 'Preview tone', type: 'string', required: false, default: 'light',
          options: [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }] },
      ] },
    }} disabled={false} onReply={onReply} />)
    const choice = screen.getByRole('button', { name: 'Preview tone' })
    expect(choice).toHaveTextContent('Light')
    fireEvent.click(choice)
    fireEvent.click(screen.getByRole('option', { name: 'Dark' }))
    fireEvent.click(choice)
    fireEvent.click(screen.getByRole('option', { name: 'Leave unanswered' }))
    expect(choice).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onReply).toHaveBeenCalledExactlyOnceWith({ answer: '', wasFreeform: false, values: {} })
  })
})
