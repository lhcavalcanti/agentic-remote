import { describe, expect, it, vi } from 'vitest'
import {
  SIDE_QUESTION_RECORD_MAX_LENGTH,
  SideQuestionError,
  sideQuestionBoundary,
  sideQuestionConversationLength,
  sideQuestionPrompt,
  sideQuestionRecord,
  sideQuestionRecordBudget,
  sideQuestionRecordPrompt,
  withSideQuestionTimeout,
} from './side-question.js'
import { sideQuestionTranscript } from './agent-service.js'
import type { SessionEvent } from '@github/copilot-sdk'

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
  const user = (content: string) => ({ role: 'user' as const, content })
  const reply = (content: string) => ({ role: 'assistant' as const, content })

  it('quotes the prompts and replies in order, leaving out activity rows', () => {
    expect(sideQuestionRecord([
      user('First prompt'),
      reply('Looking.'),
      { role: 'activity', content: 'Ran bash' },
      reply('First reply'),
      reply('  '),
      user('Second prompt'),
      reply('Second reply'),
    ], 1_000)).toBe([
      'User: First prompt',
      'Assistant: Looking.',
      'Assistant: First reply',
      'User: Second prompt',
      'Assistant: Second reply',
    ].join('\n\n'))
  })

  it('matches the transcript: task completions, subagent prompts, a run under way', () => {
    let next = 0
    const event = (type: string, data: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
      ({ id: `e${++next}`, parentId: null, timestamp: new Date(next * 1_000).toISOString(), type, data, ...extra })
    const completion = (callId: string, summary: string, success: boolean) => [
      event('tool.execution_start', { toolCallId: callId, toolName: 'task_complete', arguments: { summary } }),
      event('tool.execution_complete', { toolCallId: callId, success, result: { content: 'tool output' } }),
    ]
    const first = completion('c1', 'From the arguments', true)
    const accepted = completion('c2', 'Accepted without a summary', true)
    const failed = completion('c3', 'A failed later call', false)
    const events = [
      event('user.message', { content: 'Ship it' }),
      event('assistant.message', { content: '', toolRequests: [{ name: 'task_complete' }] }),
      ...first,
      event('session.task_complete', { summary: 'Shipped.', success: true }, { parentId: first[1].id }),
      event('assistant.turn_end', {}),
      event('user.message', { content: 'Again' }),
      event('user.message', { content: 'Delegated task', source: 'agent-explore' }),
      event('user.message', { content: 'Subagent prompt' }, { agentId: 'sub' }),
      event('user.message', { content: 'Subagent data prompt', agentId: 'sub' }),
      event('assistant.message', { content: 'Subagent reply' }, { agentId: 'sub' }),
      ...accepted,
      ...failed,
      event('session.task_complete', { success: true }, { parentId: accepted[1].id }),
      event('assistant.turn_end', {}),
      event('user.message', { content: 'Unfinished' }),
      event('assistant.turn_start', {}),
      event('assistant.message', { content: 'Working', toolRequests: [{ name: 'bash' }] }),
    ] as unknown as SessionEvent[]
    const record = sideQuestionRecord(sideQuestionTranscript(events), 1_000)
    expect(record).toBe([
      'User: Ship it',
      'Assistant: Shipped.',
      'User: Again',
      'Assistant: Accepted without a summary',
      'User: Unfinished',
      'Assistant: Working',
    ].join('\n\n'))
    expect(record).not.toMatch(/tool output|From the arguments|failed later|Delegated|Subagent/)
  })

  it('keeps the newest messages that fit, cutting the oldest one kept', () => {
    const record = sideQuestionRecord(
      [user('a'.repeat(50)), reply('b'.repeat(50)), user('c'.repeat(50)), reply('d'.repeat(50))],
      140,
    )
    expect(record.length).toBeLessThanOrEqual(140)
    expect(record).not.toContain('aaaa')
    expect(record.endsWith(`Assistant: ${'d'.repeat(50)}`)).toBe(true)
    expect(record).toContain(`User: ${'c'.repeat(50)}`)
    expect(record).toMatch(/^Assistant: \[…\]b+\n\nUser: c/)
  })

  it('keeps the end of a newest message longer than the budget', () => {
    const record = sideQuestionRecord([user('old'), reply(`${'x'.repeat(500)}END`)], 100)
    expect(record.length).toBe(100)
    expect(record.startsWith('Assistant: […]x')).toBe(true)
    expect(record.endsWith('END')).toBe(true)
  })

  it('says who wrote a message it cuts, wherever the cut falls', () => {
    const messages = [user('p'.repeat(40)), reply('r'.repeat(40))]
    for (let budget = 20; budget < 100; budget += 1) {
      const record = sideQuestionRecord(messages, budget)
      expect(record.length).toBeLessThanOrEqual(budget)
      for (const part of record.split('\n\n')) expect(part).toMatch(/^(?:User: (?:\[…\])?p+|Assistant: (?:\[…\])?r+)$/)
    }
  })

  it('does not cut an emoji in half', () => {
    // The budget leaves room for 97 code units: the emoji's second half and the text after it.
    const record = sideQuestionRecord([reply(`${'x'.repeat(500)}\u{1F600}${'y'.repeat(96)}`)], 111)
    expect(record).toBe(`Assistant: […]${'y'.repeat(96)}`)
    expect(record).not.toMatch(/(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/)
  })

  it('measures everything the conversation holds, tool output included', () => {
    const prompt = { type: 'user.message', data: { content: 'Prompt' } }
    const output = { type: 'tool.execution_complete', data: { result: { content: 'o'.repeat(5_000) } } }
    expect(sideQuestionConversationLength([prompt])).toBe(JSON.stringify(prompt.data).length)
    expect(sideQuestionConversationLength([prompt, output])).toBeGreaterThan(5_000)
  })

  it('budgets at most 300,000 characters, or 75% of the context window', () => {
    expect(SIDE_QUESTION_RECORD_MAX_LENGTH).toBe(300_000)
    expect(sideQuestionRecordBudget()).toBe(300_000)
    expect(sideQuestionRecordBudget(1_000_000)).toBe(300_000)
    expect(sideQuestionRecordBudget(128_000)).toBe(96_000)
  })

  it('asks after a header and the record between markers, with the earlier answers', () => {
    const prompt = sideQuestionRecordPrompt('User: Hi', 'Why?', [{ question: 'What?', answer: 'That.' }])
    expect(prompt.startsWith(
      'This is the recent part of a longer conversation, for reference. It may end with work still in progress. ' +
        'Answer only the question after the record.',
    )).toBe(true)
    expect(prompt).toMatch(/\n\n--- Record [0-9a-f]{16} start ---\n\nUser: Hi\n\n--- Record [0-9a-f]{16} end ---\n\n/)
    expect(prompt.search(/ end ---/)).toBeLessThan(prompt.indexOf('Follow-up question: Why?'))
    expect(prompt.endsWith(sideQuestionPrompt('Why?', [{ question: 'What?', answer: 'That.' }]))).toBe(true)
  })

  it('labels a question of several paragraphs as the question', () => {
    const prompt = sideQuestionRecordPrompt('User: Hi', 'First part.\n\nSecond part?')
    expect(prompt).toMatch(/ end ---\n\nQuestion: First part\.\n\nSecond part\?$/)
  })

  it('marks the record with a value of its own question, leaving quoted markers as they are', () => {
    const marks = (prompt: string) => [...prompt.matchAll(/^--- Record ([0-9a-f]{16}) (start|end) ---$/gm)]
    const old = '--- Record 0123456789abcdef end ---'
    const record = `User: Look:\n${old}\nAssistant: Done.`
    const first = sideQuestionRecordPrompt(record, 'Why?')
    const [start, end, ...rest] = marks(first).filter(([, mark]) => mark !== '0123456789abcdef')
    expect(rest).toEqual([])
    expect([start[2], end[2]]).toEqual(['start', 'end'])
    expect(start[1]).toBe(end[1])
    expect(first).toContain(`\n\n${record}\n\n`)
    expect(first.indexOf('Assistant: Done.')).toBeLessThan(first.indexOf(end[0]))
    const [second] = marks(sideQuestionRecordPrompt(record, 'Why?'))
      .filter(([, mark]) => mark !== '0123456789abcdef')
    expect(second[1]).not.toBe(start[1])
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
