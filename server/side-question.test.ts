import { describe, expect, it, vi } from 'vitest'
import {
  SIDE_QUESTION_RECORD_MAX_LENGTH,
  SideQuestionError,
  sideQuestionBoundary,
  sideQuestionPrompt,
  sideQuestionRecord,
  sideQuestionRecordBudget,
  sideQuestionRecordPrompt,
  withSideQuestionTimeout,
} from './side-question.js'

describe('side question prompt', () => {
  it('asks a first question as it was typed', () => {
    expect(sideQuestionPrompt('What changed?')).toBe('What changed?')
    expect(sideQuestionPrompt('What changed?', [])).toBe('What changed?')
  })

  it('carries earlier answers, oldest first, ahead of a follow-up', () => {
    expect(sideQuestionPrompt('And then?', [
      { question: 'First?', answer: 'One.' },
      { question: 'Second?', answer: 'Two.' },
    ])).toBe([
      'Earlier side questions about this conversation, with your answers:',
      'Question: First?\nAnswer: One.\n\nQuestion: Second?\nAnswer: Two.',
      'Follow-up question: And then?',
    ].join('\n\n'))
  })
})

describe('side question boundary', () => {
  it('forks everything when no turn is unfinished', () => {
    expect(sideQuestionBoundary([])).toBeUndefined()
    expect(sideQuestionBoundary([
      { id: 's', type: 'session.start' },
      { id: 'u1', type: 'user.message' },
      { id: 'a1', type: 'assistant.message' },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'c1', type: 'session.usage_checkpoint' },
    ])).toBeUndefined()
  })

  it('stops before the first prompt after the last completed turn', () => {
    expect(sideQuestionBoundary([
      { id: 'u1', type: 'user.message' },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'u2', type: 'user.message' },
      { id: 't2', type: 'assistant.turn_start' },
      { id: 'u3', type: 'user.message' },
    ])).toBe('u2')
    expect(sideQuestionBoundary([
      { id: 's', type: 'session.start' },
      { id: 'u1', type: 'user.message' },
      { id: 't1', type: 'tool.execution_start' },
    ])).toBe('u1')
  })

  it('ignores a pending prompt it cannot name', () => {
    expect(sideQuestionBoundary([
      { id: 'e1', type: 'assistant.turn_end' },
      { type: 'user.message' },
    ])).toBeUndefined()
  })

  it.each([{ agentId: 'background' }, { data: { agentId: 'background' } }])(
    'does not let a background completion hide the foreground fork boundary',
    (background) => {
      expect(sideQuestionBoundary([
        { id: 'done', type: 'assistant.turn_end' },
        { id: 'running', type: 'user.message' },
        { id: 'background-done', type: 'assistant.turn_end', ...background },
      ])).toBe('running')
    },
  )
})

describe('side question record', () => {
  const user = (content: string, attachments?: unknown[]) =>
    ({ type: 'user.message', data: { content, ...(attachments ? { attachments } : {}) } })
  const reply = (content: string, extra: Record<string, unknown> = {}) =>
    ({ type: 'assistant.message', data: { content, ...extra } })

  it('keeps the prompts and replies in order, without tool output or reasoning', () => {
    const { record } = sideQuestionRecord([
      { type: 'session.start', data: {} },
      user('First prompt'),
      { type: 'assistant.turn_start', data: {} },
      reply('Looking.', { reasoningText: 'hidden reasoning', toolRequests: [{ name: 'bash' }] }),
      { type: 'tool.execution_complete', data: { result: { content: 'tool output' } } },
      reply('First reply'),
      { type: 'assistant.turn_end', data: {} },
      user('Second prompt'),
      reply('Second reply'),
    ], 1_000)
    expect(record).toBe([
      'User: First prompt',
      'Assistant: Looking.',
      'Assistant: First reply',
      'User: Second prompt',
      'Assistant: Second reply',
    ].join('\n\n'))
    expect(record).not.toMatch(/tool output|hidden reasoning/)
  })

  it('leaves out subagents and empty tool-only replies', () => {
    const { record } = sideQuestionRecord([
      user('Prompt'),
      reply('', { toolRequests: [{ name: 'task' }] }),
      { type: 'assistant.message', agentId: 'sub', data: { content: 'Subagent says' } },
      { type: 'user.message', data: { content: 'Subagent task', agentId: 'sub' } },
      reply('Reply'),
    ], 1_000)
    expect(record).toBe('User: Prompt\n\nAssistant: Reply')
  })

  it('leaves out prompts a subagent sent, named only by their source', () => {
    const { record } = sideQuestionRecord([
      user('Prompt'),
      { type: 'user.message', data: { content: 'Delegated task', source: 'agent-explore' } },
      reply('Reply'),
    ], 1_000)
    expect(record).toBe('User: Prompt\n\nAssistant: Reply')
  })

  it('keeps an accepted task completion summary as the reply, without its tool output', () => {
    const start = (summary?: string) => ({
      type: 'tool.execution_start',
      data: { toolName: 'task_complete', toolCallId: 't', arguments: summary ? { summary } : {} },
    })
    const done = (data: Record<string, unknown>) => ({ type: 'session.task_complete', data })
    expect(sideQuestionRecord([
      user('Do it'), reply('', { toolRequests: [{ name: 'task_complete' }] }),
      start('From the tool'), { type: 'tool.execution_complete', data: { result: { content: 'tool output' } } },
      done({ summary: 'Done: shipped.' }),
    ], 1_000).record).toBe('User: Do it\n\nAssistant: Done: shipped.')
    expect(sideQuestionRecord([user('Do it'), start('From the tool'), done({})], 1_000).record)
      .toBe('User: Do it\n\nAssistant: From the tool')
    expect(sideQuestionRecord([user('Do it'), done({ summary: 'Not yet', outcome: 'continue' })], 1_000).record)
      .toBe('User: Do it')
    expect(sideQuestionRecord([user('Do it'), done({ summary: 'Failed', success: false })], 1_000).record)
      .toBe('User: Do it')
  })

  it('names attachments instead of carrying them', () => {
    const { record } = sideQuestionRecord([
      user('See these', [
        { type: 'blob', displayName: 'screenshot.png', data: 'A'.repeat(5_000), mimeType: 'image/png' },
        { type: 'file', path: '/work/notes.md', displayName: 'notes.md' },
        { type: 'directory', path: '/work/src' },
      ]),
    ], 1_000)
    expect(record).toBe('User: See these\n(Attached: screenshot.png, notes.md, src)')
  })

  it('keeps the newest messages that fit, cutting the oldest one kept', () => {
    const events = [user('a'.repeat(50)), reply('b'.repeat(50)), user('c'.repeat(50)), reply('d'.repeat(50))]
    const { record, length } = sideQuestionRecord(events, 140)
    expect(record.length).toBeLessThanOrEqual(140)
    expect(record).not.toContain('aaaa')
    expect(record.endsWith(`Assistant: ${'d'.repeat(50)}`)).toBe(true)
    expect(record).toContain(`User: ${'c'.repeat(50)}`)
    expect(record).toMatch(/^\[…\]b+\n\nUser: c/)
    expect(length).toBeGreaterThan(140)
  })

  it('keeps the end of a newest message longer than the budget', () => {
    const { record } = sideQuestionRecord([user('old'), reply(`${'x'.repeat(500)}END`)], 100)
    expect(record.length).toBe(100)
    expect(record.startsWith('[…]')).toBe(true)
    expect(record.endsWith('END')).toBe(true)
  })

  it('includes a run still under way, since it is only quoted', () => {
    const { record } = sideQuestionRecord([
      user('Done'), reply('Finished'), { type: 'assistant.turn_end', data: {} },
      user('Unfinished'), { type: 'assistant.turn_start', data: {} }, reply('Working', { toolRequests: [{}] }),
    ], 1_000)
    expect(record.endsWith('User: Unfinished\n\nAssistant: Working')).toBe(true)
  })

  it('measures everything the conversation holds, tool output included', () => {
    const small = sideQuestionRecord([user('Prompt'), reply('Reply')], 1_000)
    const heavy = sideQuestionRecord([
      user('Prompt'),
      { type: 'tool.execution_complete', data: { result: { content: 'o'.repeat(5_000) } } },
      reply('Reply'),
    ], 1_000)
    expect(heavy.record).toBe(small.record)
    expect(heavy.length).toBeGreaterThan(5_000)
  })

  it('budgets at most 300,000 characters, or 75% of the context window', () => {
    expect(SIDE_QUESTION_RECORD_MAX_LENGTH).toBe(300_000)
    expect(sideQuestionRecordBudget()).toBe(300_000)
    expect(sideQuestionRecordBudget(1_000_000)).toBe(300_000)
    expect(sideQuestionRecordBudget(128_000)).toBe(96_000)
  })

  it('asks after a header and the record, with the earlier answers', () => {
    const prompt = sideQuestionRecordPrompt('User: Hi', 'Why?', [{ question: 'What?', answer: 'That.' }])
    expect(prompt.startsWith(
      'This is the recent part of a longer conversation, for reference. It may end with work still in progress. Answer only the question at the end.',
    )).toBe(true)
    expect(prompt.indexOf('User: Hi')).toBeLessThan(prompt.indexOf('Follow-up question: Why?'))
    expect(prompt.endsWith(sideQuestionPrompt('Why?', [{ question: 'What?', answer: 'That.' }]))).toBe(true)
  })
})

describe('side question timeout', () => {
  it('settles with the answer and clears its timer', async () => {
    vi.useFakeTimers()
    try {
      await expect(withSideQuestionTimeout(Promise.resolve('done'), 1_000)).resolves.toBe('done')
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('rejects with a gateway timeout when the answer takes too long', async () => {
    vi.useFakeTimers()
    try {
      const waiting = withSideQuestionTimeout(new Promise(() => {}), 120_000)
      const rejection = expect(waiting).rejects.toMatchObject({
        name: 'SideQuestionError',
        statusCode: 504,
        message: 'The side question was not answered within 120 seconds.',
      })
      await vi.advanceTimersByTimeAsync(120_000)
      await rejection
      expect(new SideQuestionError('x', 400)).toBeInstanceOf(Error)
    } finally {
      vi.useRealTimers()
    }
  })
})
