import { describe, expect, it, vi } from 'vitest'
import {
  SIDE_QUESTION_CONTEXT_BUDGET,
  SIDE_QUESTION_TOOL_TEXT_MAX,
  SideQuestionError,
  completedSideQuestionHistory,
  sideQuestionBoundary,
  sideQuestionEncodedLength,
  sideQuestionExcerpt,
  sideQuestionBudget,
  sideQuestionExcerptPrompt,
  sideQuestionPrompt,
  sideQuestionReplaySize,
  sideQuestionSize,
  withSideQuestionTimeout,
} from './side-question.js'

type HistoryEvent = { id?: string; type: string; agentId?: string; data?: unknown }

/** A completed synthetic turn: a prompt, tool calls with results, and a reply. */
function turn(
  name: string,
  options: { prompt?: string; reply?: string; tools?: number; output?: number; args?: number } = {},
): HistoryEvent[] {
  const tools = Array.from({ length: options.tools ?? 0 }, (_, index) => `${name}-tool-${index}`)
  return [
    { id: `${name}-user`, type: 'user.message', data: { content: options.prompt ?? `prompt ${name}` } },
    {
      id: `${name}-call`,
      type: 'assistant.message',
      data: {
        content: '',
        toolRequests: tools.map((toolCallId) => ({
          toolCallId, name: 'synthetic_read', arguments: { path: 'p'.repeat(options.args ?? 8) },
        })),
      },
    },
    ...tools.map((toolCallId) => ({
      id: `${toolCallId}-done`,
      type: 'tool.execution_complete',
      data: { toolCallId, success: true, result: { content: 'o'.repeat(options.output ?? 16) } },
    })),
    { id: `${name}-reply`, type: 'assistant.message', data: { content: options.reply ?? `reply ${name}` } },
    { id: `${name}-end`, type: 'assistant.turn_end', data: { turnId: name } },
  ]
}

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

  it('stops before a run that a steering message after an intermediate turn end shows is unfinished', () => {
    const history = [
      { id: 'u1', type: 'user.message', data: { delivery: 'idle' } },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'u2', type: 'user.message', data: { delivery: 'idle' } },
      { id: 'a2', type: 'assistant.message' },
      { id: 'e2', type: 'assistant.turn_end' },
      { id: 's2', type: 'user.message', data: { delivery: 'steering' } },
    ]
    expect(sideQuestionBoundary(history)).toBe('u2')
    expect(completedSideQuestionHistory(history).map((event) => event.id)).toEqual(['u1', 'e1'])
    // A memory the runtime adds does not reopen the run before it.
    expect(sideQuestionBoundary([
      ...history.slice(0, 5),
      { id: 'm', type: 'user.message', data: { source: 'memory' } },
    ])).toBe('m')
  })

  it.each([
    ['a turn start', { id: 't2', type: 'assistant.turn_start' }],
    ['a reply', { id: 'a3', type: 'assistant.message' }],
    ['a tool start', { id: 'x2', type: 'tool.execution_start' }],
  ])('stops before a run that %s after its last turn end, with no new prompt, shows is unfinished', (_name, open) => {
    const history = [
      { id: 'u1', type: 'user.message', data: { delivery: 'idle' } },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'c1', type: 'session.usage_checkpoint' },
      { id: 'u2', type: 'user.message', data: { delivery: 'idle' } },
      { id: 'a2', type: 'assistant.message' },
      { id: 'e2', type: 'assistant.turn_end' },
      open,
    ]
    expect(sideQuestionBoundary(history)).toBe('u2')
    expect(completedSideQuestionHistory(history).map((event) => event.id)).toEqual(['u1', 'e1', 'c1'])
  })

  it('treats a last turn end with nothing after it as inside the run only when the session is running', () => {
    const history = [
      { id: 'u1', type: 'user.message', data: { delivery: 'idle' } },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 'u2', type: 'user.message', data: { delivery: 'idle' } },
      { id: 'e2', type: 'assistant.turn_end' },
    ]
    expect(sideQuestionBoundary(history)).toBeUndefined()
    expect(sideQuestionBoundary(history, { running: true })).toBe('u2')
  })

  const runningHistory = [
    { id: 'u1', type: 'user.message', data: { delivery: 'idle' } },
    { id: 'e1', type: 'assistant.turn_end' },
    { id: 'u2', type: 'user.message', data: { delivery: 'idle' } },
    { id: 'a2', type: 'assistant.message' },
    { id: 'e2', type: 'assistant.turn_end' },
  ]

  it.each([
    'session.usage_checkpoint',
    'session.usage_record',
    'session.info',
    'session.title_changed',
    'session.model_change',
    'session.binary_asset',
    'session.warning',
    'session.compaction_complete',
    'system.notification',
  ])('keeps a running session\'s run unfinished after its turn end and a %s', (type) => {
    const history = [...runningHistory, { id: 'b', type }]
    expect(sideQuestionBoundary(history, { running: true })).toBe('u2')
    expect(sideQuestionExcerpt(history, 10_000, { running: true })?.turns).toBe(1)
    // Not running, the log decides as before.
    expect(sideQuestionBoundary(history)).toBeUndefined()
  })

  it.each(['abort', 'session.idle', 'session.error', 'session.shutdown'])(
    'counts a running session\'s run as finished once a %s follows its turn end',
    (type) => {
      const history = [...runningHistory, { id: 'c', type: 'session.usage_checkpoint' }, { id: 'end', type }]
      expect(sideQuestionBoundary(history, { running: true })).toBeUndefined()
      expect(sideQuestionExcerpt(history, 10_000, { running: true })?.turns).toBe(2)
      // A run that starts again after it is unfinished once more.
      expect(sideQuestionBoundary([...history, { id: 't3', type: 'assistant.turn_start' }], { running: true }))
        .toBe('u2')
    },
  )

  it('keeps a finished run whole, whatever follows its last turn end', () => {
    const finished = [
      { id: 'u1', type: 'user.message', data: { delivery: 'idle' } },
      { id: 'e1', type: 'assistant.turn_end' },
      { id: 't1', type: 'assistant.turn_start' },
      { id: 'a1', type: 'assistant.message' },
      { id: 'e2', type: 'assistant.turn_end' },
      { id: 'c1', type: 'session.usage_checkpoint' },
      { id: 'n1', type: 'system.notification' },
      { id: 'b1', type: 'assistant.turn_start', agentId: 'background' },
    ]
    expect(sideQuestionBoundary(finished)).toBeUndefined()
    expect(completedSideQuestionHistory(finished)).toHaveLength(finished.length)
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

describe('side question history', () => {
  it('leaves out an unfinished turn', () => {
    const done = turn('one')
    const history = [
      ...done,
      { id: 'two-user', type: 'user.message', data: { content: 'still running' } },
      { id: 'two-start', type: 'assistant.turn_start' },
    ]
    expect(completedSideQuestionHistory(history)).toEqual(done)
    expect(completedSideQuestionHistory(done)).toEqual(done)
  })

  it('estimates what a fork replays since the last compaction, foreground only', () => {
    const before = turn('old', { prompt: 'x'.repeat(10_000) })
    const after = turn('new', { prompt: 'abc', reply: 'de', tools: 2, output: 100, args: 30 })
    const background = turn('bg', { prompt: 'y'.repeat(5_000), tools: 1, output: 5_000 })
      .map((event) => ({ ...event, agentId: 'background' }))
    const compacted = [
      ...before,
      { id: 'compact', type: 'session.compaction_complete', data: { success: true, summaryContent: 's'.repeat(40) } },
      ...after,
      ...background,
    ]
    const size = sideQuestionReplaySize(compacted).characters
    // Prompt, reply, summary, both outputs and both requests' arguments.
    expect(size).toBeGreaterThanOrEqual(3 + 2 + 40 + 200 + 60)
    expect(size).toBeLessThan(1_000)
    expect(sideQuestionReplaySize([...before, ...after]).characters).toBeGreaterThan(10_000)
    expect(sideQuestionReplaySize([
      ...turn('r'),
      { id: 'r2', type: 'assistant.message', data: { content: '', reasoningOpaque: 'r'.repeat(2_000) } },
    ]).characters).toBeGreaterThan(2_000)
  })

  it('cannot size native attachments or binary tool results, which the runtime sizes itself', () => {
    expect(sideQuestionReplaySize([
      ...turn('img'),
      {
        id: 'img-done',
        type: 'tool.execution_complete',
        data: {
          toolCallId: 'img-tool',
          success: true,
          result: { content: 'x', binaryResultsForLlm: [{ type: 'image', data: 'b', mimeType: 'image/png' }] },
        },
      },
    ])).toEqual({ characters: Infinity, tokens: Infinity })
    expect(sideQuestionReplaySize([
      { id: 'u', type: 'user.message', data: { content: 'q', attachments: [{ type: 'file', path: '/p', displayName: 'p' }] } },
      ...turn('after'),
    ]).tokens).toBe(Infinity)
    expect(sideQuestionReplaySize([
      { id: 'u', type: 'user.message', data: { content: 'q', attachments: [] } },
      ...turn('after'),
    ]).tokens).toBeLessThan(100)
  })

  it('counts characters as they are encoded for the provider', () => {
    expect(sideQuestionEncodedLength('a"b\\c\n')).toBe(9)
    expect(sideQuestionReplaySize(turn('q', { prompt: '"'.repeat(1_000), reply: '' })).characters)
      .toBeGreaterThanOrEqual(2_000)
  })

  it('estimates tokens at a UTF-8 byte each, three quarters for ASCII letters and digits and half for spaces', () => {
    expect(sideQuestionSize('abcd')).toEqual({ characters: 4, tokens: 3 })
    expect(sideQuestionSize('a b')).toEqual({ characters: 3, tokens: 2 })
    expect(sideQuestionSize('漢')).toEqual({ characters: 1, tokens: 3 })
    expect(sideQuestionSize('"\n')).toEqual({ characters: 4, tokens: 2 })
    expect(sideQuestionReplaySize(turn('w', { prompt: '漢'.repeat(1_000), reply: '' })).tokens)
      .toBeGreaterThanOrEqual(3_000)
    // Base64 takes about 0.72 tokens a character, more than a token per two bytes.
    const encoded = Buffer.from(Array.from({ length: 3_000 }, (_, index) => (index * 151 + 7) % 256)).toString('base64')
    expect(sideQuestionSize(encoded).tokens).toBeGreaterThanOrEqual(0.75 * encoded.length)
    // Prose stays well under a token per byte.
    expect(sideQuestionSize('the quick brown fox '.repeat(100)).tokens).toBe(1_400)
  })

  it('cannot size a partial read, which only a long log has', () => {
    const compacted = [
      ...turn('old'),
      { id: 'compact', type: 'session.compaction_complete', data: { success: true, summaryContent: 'sum' } },
      ...turn('new'),
    ]
    expect(sideQuestionReplaySize(compacted, { partial: true }).characters).toBe(Infinity)
    expect(sideQuestionReplaySize(compacted).characters).toBeLessThan(1_000)
  })

  it('ignores a compaction that did not succeed', () => {
    const before = turn('old', { prompt: 'x'.repeat(10_000) })
    expect(sideQuestionReplaySize([
      ...before,
      { id: 'compact', type: 'session.compaction_complete', data: { success: false } },
      ...turn('new'),
    ]).characters).toBeGreaterThan(10_000)
  })
})

describe('side question excerpt', () => {
  it('keeps every completed turn whole when they fit', () => {
    const excerpt = sideQuestionExcerpt([...turn('one'), ...turn('two', { tools: 1 })], 10_000)!
    expect(excerpt).toMatchObject({ turns: 2, omittedTurns: 0 })
    expect(excerpt.text.indexOf('prompt one')).toBeLessThan(excerpt.text.indexOf('prompt two'))
    expect(excerpt.text).toContain('reply two')
    expect(excerpt.text).toContain('synthetic_read')
    expect(excerpt.text.length).toBeLessThanOrEqual(10_000)
  })

  it('drops the oldest turns first to stay within its budget', () => {
    const history = Array.from({ length: 20 }, (_, index) =>
      turn(`t${index}`, { prompt: `prompt t${index} ${'x'.repeat(1_000)}` })).flat()
    const excerpt = sideQuestionExcerpt(history, 5_000)!
    expect(excerpt.text.length).toBeLessThanOrEqual(5_000)
    expect(excerpt.turns).toBeGreaterThan(1)
    expect(excerpt.turns + excerpt.omittedTurns).toBe(20)
    expect(excerpt.text).toContain('prompt t19')
    expect(excerpt.text).not.toContain('prompt t0 ')
  })

  it('shortens long tool calls and output with a marker, keeping the conversation whole', () => {
    const prompt = `long prompt ${'p'.repeat(SIDE_QUESTION_TOOL_TEXT_MAX * 2)}`
    const reply = `long reply ${'r'.repeat(SIDE_QUESTION_TOOL_TEXT_MAX * 2)}`
    const excerpt = sideQuestionExcerpt(
      turn('one', { prompt, reply, tools: 1, output: 50_000, args: 50_000 }),
      100_000,
    )!
    expect(excerpt.text).toContain(prompt)
    expect(excerpt.text).toContain(reply)
    expect(excerpt.text).toMatch(/characters left out/)
    expect(excerpt.text.length).toBeLessThan(prompt.length + reply.length + SIDE_QUESTION_TOOL_TEXT_MAX * 3)
  })

  it('leaves out the tool calls of a turn whose shortened tools still do not fit', () => {
    const excerpt = sideQuestionExcerpt(
      turn('busy', { prompt: 'what happened', reply: 'all done', tools: 400, output: 50_000 }),
      20_000,
    )!
    expect(excerpt.turns).toBe(1)
    expect(excerpt.text).toContain('what happened')
    expect(excerpt.text).toContain('all done')
    expect(excerpt.text).toMatch(/400 tool calls left out/)
    expect(excerpt.text.length).toBeLessThanOrEqual(20_000)
  })

  it('includes the compaction summary only when there is room for it', () => {
    const history = [
      ...turn('old'),
      { id: 'compact', type: 'session.compaction_complete', data: { success: true, summaryContent: 'summary text' } },
      ...turn('new'),
    ]
    const roomy = sideQuestionExcerpt(history, 10_000)!
    expect(roomy.text).toContain('summary text')
    expect(roomy.text).not.toContain('prompt old')
    expect(roomy.text.indexOf('summary text')).toBeLessThan(roomy.text.indexOf('prompt new'))
    const tight = sideQuestionExcerpt([
      ...turn('old'),
      { id: 'compact', type: 'session.compaction_complete', data: { success: true, summaryContent: 's'.repeat(5_000) } },
      ...turn('new'),
    ], 1_000)!
    expect(tight.text).toContain('prompt new')
    expect(tight.text).not.toContain('sssss')
    expect(tight.omittedTurns).toBeGreaterThan(0)
  })

  it('leaves out background agents and the unfinished turn', () => {
    const excerpt = sideQuestionExcerpt([
      ...turn('one'),
      ...turn('bg').map((event) => ({ ...event, agentId: 'background' })),
      { id: 'two-user', type: 'user.message', data: { content: 'still running' } },
    ], 10_000)!
    expect(excerpt.text).toContain('prompt one')
    expect(excerpt.text).not.toContain('prompt bg')
    expect(excerpt.text).not.toContain('still running')
  })

  it('keeps a steered turn together, refusing rather than dropping its prompt', () => {
    const steered: HistoryEvent[] = [
      { id: 's-user', type: 'user.message', data: { content: `original ${'p'.repeat(5_000)}`, delivery: 'idle' } },
      { id: 's-reply', type: 'assistant.message', data: { content: 'first reply' } },
      { id: 's-end', type: 'assistant.turn_end' },
      { id: 's-steer', type: 'user.message', data: { content: 'steer', delivery: 'steering' } },
      { id: 's-after', type: 'assistant.message', data: { content: 'after steer' } },
      { id: 's-end2', type: 'assistant.turn_end' },
    ]
    const roomy = sideQuestionExcerpt([...turn('old'), ...steered], 20_000)!
    expect(roomy).toMatchObject({ turns: 2, omittedTurns: 0 })
    expect(roomy.text.indexOf('original')).toBeLessThan(roomy.text.indexOf('after steer'))
    expect(sideQuestionExcerpt([...turn('old'), ...steered], 2_000)).toBeUndefined()
  })

  it('keeps what a turn did after a compaction landed inside it', () => {
    const excerpt = sideQuestionExcerpt([
      ...turn('old'),
      { id: 'c-user', type: 'user.message', data: { content: 'prompt c', delivery: 'idle' } },
      { id: 'c-before', type: 'assistant.message', data: { content: 'before compaction' } },
      { id: 'compact', type: 'session.compaction_complete', data: { success: true, summaryContent: 'summary text' } },
      { id: 'c-memory', type: 'user.message', data: { content: 'memory note', source: 'memory' } },
      { id: 'c-after', type: 'assistant.message', data: { content: 'after compaction' } },
      { id: 'c-end', type: 'assistant.turn_end' },
    ], 10_000)!
    expect(excerpt.turns).toBe(1)
    expect(excerpt.text).toContain('summary text')
    expect(excerpt.text).toContain('after compaction')
    expect(excerpt.text).not.toContain('memory note')
  })

  it('measures its budget in encoded characters', () => {
    expect(sideQuestionExcerpt(turn('q', { prompt: '"'.repeat(3_000) }), 5_000)).toBeUndefined()
    const excerpt = sideQuestionExcerpt(
      Array.from({ length: 10 }, (_, index) => turn(`t${index}`, { prompt: '\n'.repeat(500) })).flat(),
      5_000,
    )!
    expect(sideQuestionEncodedLength(excerpt.text)).toBeLessThanOrEqual(5_000)
  })

  it('fits the excerpt to three quarters of the model window in estimated tokens', () => {
    expect(sideQuestionBudget()).toEqual({ characters: SIDE_QUESTION_CONTEXT_BUDGET, tokens: Infinity })
    expect(sideQuestionBudget(128_000)).toEqual({ characters: SIDE_QUESTION_CONTEXT_BUDGET, tokens: 96_000 })
    const wide = turn('wide', { prompt: '漢'.repeat(1_000) })
    expect(sideQuestionExcerpt(wide, { characters: 10_000, tokens: 1_000 })).toBeUndefined()
    const fitted = sideQuestionExcerpt(
      Array.from({ length: 10 }, (_, index) => turn(`w${index}`, { prompt: '漢'.repeat(300) })).flat(),
      { characters: 10_000, tokens: 2_500 },
    )!
    expect(fitted.turns).toBeGreaterThan(0)
    expect(fitted.omittedTurns).toBeGreaterThan(0)
    expect(sideQuestionSize(fitted.text).tokens).toBeLessThanOrEqual(2_500)
  })

  it('notes the attachments a record leaves out', () => {
    const excerpt = sideQuestionExcerpt([
      {
        id: 'u', type: 'user.message',
        data: { content: 'look', attachments: [{ type: 'blob', data: 'AAAA' }, { type: 'file', path: '/p' }] },
      },
      { id: 'e', type: 'assistant.turn_end' },
    ], 10_000)!
    expect(excerpt.text).toContain('look\n(2 attachments left out)')
    expect(excerpt.text).not.toContain('AAAA')
  })

  it('keeps a run whose prompt the read left out only once a later prompt shows it finished', () => {
    const remains: HistoryEvent[] = [
      { id: 'r-reply', type: 'assistant.message', data: { content: 'remaining reply' } },
      { id: 'r-end', type: 'assistant.turn_end' },
    ]
    expect(sideQuestionExcerpt(remains, 10_000)).toBeUndefined()
    const finished = sideQuestionExcerpt([...remains, ...turn('next')], 10_000)!
    expect(finished.turns).toBe(2)
    expect(finished.text).toContain('remaining reply')
    const started = sideQuestionExcerpt([
      ...remains,
      { id: 'n-user', type: 'user.message', data: { content: 'newer prompt', delivery: 'idle' } },
    ], 10_000)!
    expect(started.turns).toBe(1)
    expect(started.text).toContain('remaining reply')
    expect(started.text).not.toContain('newer prompt')
  })

  it('cannot fit when steering shows the only run the read holds, whose prompt it left out, is unfinished', () => {
    const steered: HistoryEvent[] = [
      { id: 'r-reply', type: 'assistant.message', data: { content: 'remaining reply' } },
      { id: 'r-end', type: 'assistant.turn_end' },
      { id: 's', type: 'user.message', data: { content: 'steer', delivery: 'steering' } },
    ]
    expect(sideQuestionExcerpt(steered, 10_000)).toBeUndefined()
    expect(sideQuestionExcerpt([
      { id: 'compact', type: 'session.compaction_complete', data: { success: true, summaryContent: 'sum' } },
      ...steered,
    ], 10_000)).toBeUndefined()
  })

  it('leaves out a run that went on past its last turn end without a new prompt', () => {
    const excerpt = sideQuestionExcerpt([
      ...turn('done', { reply: 'finished reply' }),
      { id: 'r-user', type: 'user.message', data: { content: 'running prompt', delivery: 'idle' } },
      { id: 'r-mid', type: 'assistant.message', data: { content: 'partial reply' } },
      { id: 'r-end', type: 'assistant.turn_end' },
      { id: 'r-next', type: 'assistant.turn_start' },
      { id: 'r-more', type: 'assistant.message', data: { content: 'more partial work' } },
    ], 10_000)!
    expect(excerpt.turns).toBe(1)
    expect(excerpt.text).toContain('finished reply')
    expect(excerpt.text).not.toContain('running prompt')
    expect(excerpt.text).not.toContain('partial')
    const between = [
      ...turn('done', { reply: 'finished reply' }),
      { id: 'r-user', type: 'user.message', data: { content: 'running prompt', delivery: 'idle' } },
      { id: 'r-mid', type: 'assistant.message', data: { content: 'partial reply' } },
      { id: 'r-end', type: 'assistant.turn_end' },
    ]
    expect(sideQuestionExcerpt(between, 10_000)!.turns).toBe(2)
    const running = sideQuestionExcerpt(between, 10_000, { running: true })!
    expect(running.turns).toBe(1)
    expect(running.text).not.toContain('partial')
  })

  it('cannot fit when a partial read starts inside a run that went on past its last turn end', () => {
    const remains: HistoryEvent[] = [
      { id: 'r-mid', type: 'assistant.message', data: { content: 'partial reply' } },
      { id: 'r-end', type: 'assistant.turn_end' },
      { id: 'r-next', type: 'assistant.turn_start' },
    ]
    expect(sideQuestionExcerpt(remains, 10_000)).toBeUndefined()
    expect(sideQuestionExcerpt([
      { id: 'compact', type: 'session.compaction_complete', data: { success: true, summaryContent: 'sum' } },
      ...remains,
    ], 10_000)).toBeUndefined()
  })

  it('cannot fit when the latest completed turn alone is over budget', () => {
    expect(sideQuestionExcerpt(turn('huge', { prompt: 'x'.repeat(20_000) }), 10_000)).toBeUndefined()
    expect(sideQuestionExcerpt([], 10_000)).toMatchObject({ turns: 0, omittedTurns: 0 })
  })

  it('asks over the excerpt within the budget it was given', () => {
    const excerpt = sideQuestionExcerpt(turn('one'), 10_000)!
    const prompt = sideQuestionExcerptPrompt(excerpt, 'What changed?', [{ question: 'Before?', answer: 'Yes.' }])
    expect(prompt).toContain(excerpt.text)
    expect(prompt).toContain('Before?')
    expect(prompt.endsWith('Follow-up question: What changed?')).toBe(true)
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
