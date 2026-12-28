import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '../shared/contracts.js'
import { buildRecoveryBrief } from './recovery-context.js'
import { assertTerminalMessageFits } from './terminal-session.js'

function message(
  id: string,
  role: ChatMessage['role'],
  content: string,
): ChatMessage {
  return {
    id,
    role,
    content,
    createdAt: '2026-09-09T00:00:00.000Z',
  }
}

describe('buildRecoveryBrief', () => {
  it('keeps earliest goal and newest context while excluding activities and identifiers', () => {
    const messages = [
      message('notice-id', 'notice', 'Opened the project'),
      message('goal-id', 'user', 'Build resilient session recovery'),
      message('activity-id', 'activity', 'tool call opaque-tool-123'),
      message('answer-id', 'assistant', 'I will preserve the queue and runtime'),
      ...Array.from({ length: 12 }, (_, index) =>
        message(`middle-${index}`, 'assistant', `middle ${index} ${'x'.repeat(900)}`)),
      message('latest-user-id', 'user', 'Newest constraint: never restore tool state'),
      message('latest-answer-id', 'assistant', 'Ready to recover with text context only'),
    ]

    const brief = buildRecoveryBrief(messages)

    expect(brief.prompt).toContain('Build resilient session recovery')
    expect(brief.prompt).toContain('Newest constraint: never restore tool state')
    expect(brief.prompt).toContain('Ready to recover with text context only')
    expect(brief.prompt).toContain('Context truncated: yes')
    expect(brief.prompt).not.toContain('opaque-tool-123')
    expect(brief.prompt).not.toContain('goal-id')
    expect(brief.prompt).not.toContain('activity-id')
    expect(brief.prompt).toContain('Do not call tools or take further action')
    expect(brief.truncated).toBe(true)
    expect(brief.messageCount).toBeLessThan(16)
  })

  it('bounds individual and total context size deterministically', () => {
    const messages = Array.from({ length: 30 }, (_, index) =>
      message(`message-${index}`, index % 2 ? 'assistant' : 'user', `${index}:${'z'.repeat(4_000)}`))

    const first = buildRecoveryBrief(messages)
    const second = buildRecoveryBrief(messages)

    expect(second).toEqual(first)
    expect(first.prompt.length).toBeLessThan(9_000)
    expect(first.prompt).toContain('0:')
    expect(first.prompt).toContain('29:')
    expect(first.truncated).toBe(true)
  })

  it('keeps the whole seed of a Chinese, Japanese or Korean history within the terminal paste limit', () => {
    // Three UTF-8 bytes a character: 8,000 characters of history made a
    // seed near 24 KB that Recover could never type into a terminal.
    const messages = Array.from({ length: 30 }, (_, index) =>
      message(`message-${index}`, index % 2 ? 'assistant' : 'user', `${index}:${'漢字かな한글'.repeat(80)}`))

    const brief = buildRecoveryBrief(messages)

    expect(() => assertTerminalMessageFits(brief.prompt)).not.toThrow()
    expect(brief.prompt).toContain('0:')
    expect(brief.prompt).toContain('29:')
    expect(brief.truncated).toBe(true)
  })

  it('keeps the newest turn after long Chinese, Japanese or Korean opening messages', () => {
    const messages = [
      message('notice', 'notice', `opening-notice ${'漢'.repeat(1_600)}`),
      message('goal', 'user', `opening-goal ${'漢'.repeat(1_600)}`),
      message('answer', 'assistant', `opening-answer ${'漢'.repeat(1_600)}`),
      ...Array.from({ length: 5 }, (_, index) =>
        message(`recent-${index}`, index % 2 ? 'assistant' : 'user', `recent-${index} ${'字'.repeat(1_400)}`)),
    ]

    const brief = buildRecoveryBrief(messages)

    expect(brief.prompt).toContain('opening-goal')
    expect(brief.prompt).toContain('recent-4')
    expect(() => assertTerminalMessageFits(brief.prompt)).not.toThrow()
  })

  it('cuts a long message on a character boundary, never inside an emoji', () => {
    // The 1,600-character cut falls between the two halves of the emoji.
    const brief = buildRecoveryBrief([message('long', 'user', `${'a'.repeat(1_598)}😀${'b'.repeat(100)}`)])

    expect(brief.prompt).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/)
    expect(brief.prompt).toContain(`${'a'.repeat(1_598)}…`)
    expect(brief.truncated).toBe(true)
  })
})
