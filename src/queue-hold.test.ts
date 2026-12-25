import { describe, expect, it } from 'vitest'
import { heldMessage, heldMessageText, queueHoldQuote, queueHoldReason } from './queue-hold'

const hold = { reason: 'unconfirmed' as const, count: 2, acknowledges: 'synthetic-token' }

describe('the held message named in a hold (#1052)', () => {
  it('quotes the failed message the hold acknowledges, whitespace collapsed', () => {
    const session = { queueHold: hold, failedPrompt: { content: '  Check the\n\nhandbook   links', failedAt: 'synthetic-token' } }
    expect(heldMessageText(session)).toBe('  Check the\n\nhandbook   links')
    expect(queueHoldQuote(session)).toBe('Check the handbook links')
  })

  it('quotes the failed head when the hold is a head error', () => {
    const session = {
      queueHold: { reason: 'failed' as const, count: 1, acknowledges: 'head@synthetic' },
      failedPrompt: { content: 'Synthetic older failure', failedAt: 'other-token' },
      queuedPrompts: [{ id: 'head', content: 'Synthetic head text', createdAt: 'synthetic' }],
    }
    expect(queueHoldQuote(session)).toBe('Synthetic head text')
  })

  // #1069: one place for the held message, from either source, with the
  // text a command was sent as.
  it('names the held command and the text it was sent as, from a failure or the head', () => {
    const typed = { content: '/allow-all on', submitted: '/yolo on', command: true }
    expect(heldMessage({ queueHold: hold, failedPrompt: { ...typed, failedAt: 'synthetic-token' } }))
      .toEqual({ content: '/allow-all on', submitted: '/yolo on' })
    expect(heldMessage({
      queueHold: { reason: 'failed', count: 0, acknowledges: 'head@synthetic' },
      queuedPrompts: [{ id: 'head', createdAt: 'synthetic', ...typed }],
    })).toEqual({ content: '/allow-all on', submitted: '/yolo on' })
    expect(heldMessage({
      queueHold: hold, failedPrompt: { content: 'Synthetic text', submitted: 'other', failedAt: 'synthetic-token' },
    })).toEqual({ content: 'Synthetic text' })
    expect(heldMessage({ queueHold: hold, failedPrompt: { content: 'Synthetic text', failedAt: 'other-token' } }))
      .toBeUndefined()
  })

  it('cuts at about 30 characters without halving an emoji or a joined sequence', () => {
    const long = `${'a'.repeat(28)}👩‍👩‍👧 trailing words`
    const quote = queueHoldQuote({ queueHold: hold, failedPrompt: { content: long, failedAt: 'synthetic-token' } })!
    expect(quote.endsWith('…')).toBe(true)
    const body = quote.slice(0, -1)
    expect(body).toBe('a'.repeat(28))
    expect(Array.from(quote).length).toBeLessThanOrEqual(31)
    const emoji = queueHoldQuote({ queueHold: hold, failedPrompt: { content: `${'b'.repeat(29)}😀😀`, failedAt: 'synthetic-token' } })!
    expect(emoji).toBe(`${'b'.repeat(29)}😀…`)
    expect(emoji).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/)
  })

  it('ends the quote at a word when a space is close to the cut, and cuts a long word where it is', () => {
    const quote = (content: string) => queueHoldQuote({ queueHold: hold, failedPrompt: { content, failedAt: 'synthetic-token' } })
    expect(quote('Please verify these links still work today')).toBe('Please verify these links…')
    const url = quote('See https://synthetic.example.invalid/a/long/path')!
    expect(url).toBe(`${Array.from('See https://synthetic.example.invalid').slice(0, 30).join('')}…`)
  })

  it('quotes the words the user wrote, not an attachment line or a collapsed paste', () => {
    const attached = 'Attached file: `/synthetic/upload.png`\nPlease look at this'
    expect(queueHoldQuote({ queueHold: hold, failedPrompt: { content: attached, failedAt: 'synthetic-token' } }))
      .toBe('Please look at this')
    const pasted = '[Paste #1 - 40 lines] summarise it'
    expect(queueHoldQuote({ queueHold: hold, failedPrompt: { content: pasted, failedAt: 'synthetic-token' } }))
      .toBe('summarise it')
    const onlyFile = 'Attached file: `/synthetic/upload.png`'
    expect(queueHoldQuote({ queueHold: hold, failedPrompt: { content: onlyFile, failedAt: 'synthetic-token' } }))
      .toBeUndefined()
  })

  it.each([
    { reason: 'unconfirmed' as const, count: 2, text: '2 messages are waiting behind “Synthetic text”, which may not have arrived.' },
    { reason: 'failed' as const, count: 1, text: '1 message is waiting behind “Synthetic text”, which wasn’t sent.' },
    { reason: 'unconfirmed' as const, count: 0, text: 'Your message “Synthetic text” may not have arrived.' },
    { reason: 'failed' as const, count: 0, text: 'Your queued message “Synthetic text” wasn’t sent.' },
  ])('names the message in the reason ($reason, $count behind)', ({ reason, count, text }) => {
    expect(queueHoldReason({ reason, count, acknowledges: 'synthetic-token' }, 'Synthetic text')).toBe(text)
  })

  it('says "your earlier message" when there is nothing to quote', () => {
    expect(queueHoldReason(hold)).toBe('2 messages are waiting behind your earlier message, which may not have arrived.')
  })
})
