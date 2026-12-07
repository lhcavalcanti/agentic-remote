import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '../shared/contracts'
import {
  activityDurationText,
  activityFoldOpen,
  activityLayout,
  itemCovering,
  activitySummaryLabel,
  runningActivityTitle,
  spokenActivityDuration,
  summarizeActivity,
  transcriptItems,
  type ActivityNode,
  type TranscriptItem,
} from './activity-runs'

const start = Date.parse('2026-09-04T16:00:00.000Z')
let tick = 0

function call(id: string, content: string, change: Partial<ChatMessage> = {}): ChatMessage {
  tick += 1
  return {
    id, role: 'activity', content, createdAt: new Date(start + tick * 1_000).toISOString(),
    activityStatus: 'completed', activityKind: 'tool', activityDurationMs: 500, ...change,
  }
}

function said(id: string, role: 'user' | 'assistant' = 'assistant'): ChatMessage {
  return { id, role, content: `Message ${id}`, createdAt: new Date(start).toISOString() }
}

const leaf = (message: ChatMessage): ActivityNode => ({ message, children: [] })
const leaves = (...messages: ChatMessage[]) => messages.map(leaf)

/** Each item as `kind:ids`, children in brackets, so a whole layout reads as one value. */
function shape(items: TranscriptItem[]): string[] {
  const node = (entry: ActivityNode): string =>
    entry.children.length ? `${entry.message.id}[${entry.children.map(node).join(',')}]` : entry.message.id
  return items.map((item) =>
    item.kind === 'message' ? `message:${item.message.id}`
      : item.kind === 'call' ? `call:${node(item.node)}`
        : `run:${item.nodes.map(node).join(',')}`)
}

describe('transcriptItems', () => {
  it('folds two or more calls in a row into one run and leaves a single call alone', () => {
    const items = transcriptItems([
      said('ask', 'user'), call('a', 'Bash\n$ ls'), said('reply'),
      call('b', 'Bash\n$ pwd'), call('c', 'View\nREADME.md'), call('d', 'Edit\nREADME.md'), said('done'),
    ])
    expect(shape(items)).toEqual(['message:ask', 'call:a', 'message:reply', 'run:b,c,d', 'message:done'])
    expect(items[3]).toMatchObject({ kind: 'run', key: 'b', index: 3 })
  })

  it('keeps an agent or skill on its own row, with its calls folded under it', () => {
    const items = transcriptItems([
      call('a', 'Bash\n$ ls'), call('b', 'View\nREADME.md'),
      call('agent', 'Agent (explore) · Find the links', { activityKind: 'agent' }),
      call('a1', 'Grep\nlinks', { activityGroupId: 'agent' }),
      call('a2', 'View\ndocs/guide.md', { activityGroupId: 'agent' }),
      call('skill', 'Skill (field-guide)', { activityKind: 'skill' }),
      call('c', 'Bash\n$ pnpm test'), call('d', 'Bash\n$ pnpm lint'),
    ])
    expect(shape(items)).toEqual(['run:a,b', 'call:agent[a1,a2]', 'call:skill', 'run:c,d'])
  })

  it('nests a skill inside an agent and keeps the agent’s later calls with it', () => {
    const items = transcriptItems([
      call('agent', 'Agent (reviewer)', { activityKind: 'agent', activityStatus: 'running' }),
      call('skill', 'Skill (navigation)', { activityKind: 'skill', activityGroupId: 'agent' }),
      call('view', 'View\ndocs/app-spec.md', { activityGroupId: 'skill' }),
      call('later', 'Grep\ncache', { activityGroupId: 'agent' }),
    ])
    expect(shape(items)).toEqual(['call:agent[skill[view],later]'])
  })

  it('leaves a call whose agent is not right above it where it happened, as calls of the run there', () => {
    const items = transcriptItems([
      call('skill', 'Skill (inventory)', { activityKind: 'skill', activityStatus: 'running' }),
      call('read', 'Read\nREADME.md'),
      call('child', 'MCP · GitHub · Search Repositories', { activityGroupId: 'skill' }),
    ])
    expect(shape(items)).toEqual(['call:skill', 'run:read,child'])
  })

  it('draws part of the transcript as it nests and folds in the whole', () => {
    const whole = [
      call('a', 'Bash\n$ ls'), call('b', 'Bash\n$ pwd'), call('c', 'Bash\n$ pnpm test'),
      call('agent', 'Agent (explore) · Find the links', { activityKind: 'agent' }),
      call('a1', 'Grep\nlinks', { activityGroupId: 'agent' }),
      said('meanwhile'),
      call('late', 'View\ndocs/guide.md', { activityGroupId: 'agent' }),
    ]
    const layout = activityLayout(whole)
    // Drawn without `a` or the answer: `b` and `c` are still one run under
    // its key, and the call that came after the answer is still not nested.
    const items = transcriptItems(whole.filter((message) => !['a', 'meanwhile'].includes(message.id)), layout)
    expect(shape(items)).toEqual(['run:b,c', 'call:agent[a1]', 'call:late'])
    expect(items[0]).toMatchObject({ kind: 'run', key: 'a' })
  })
})

describe('activityLayout', () => {
  it('lists each run by its first call, and each agent or skill with every call inside it', () => {
    const { runKeys, members, parents } = activityLayout([
      call('a', 'Bash\n$ ls'), call('b', 'View\nREADME.md'), said('reply'),
      call('agent', 'Agent (explore) · Find the links', { activityKind: 'agent' }),
      call('skill', 'Skill (field-guide)', { activityKind: 'skill', activityGroupId: 'agent' }),
      call('view', 'View\ndocs/guide.md', { activityGroupId: 'skill' }),
      call('grep', 'Grep\nlinks', { activityGroupId: 'agent' }),
      call('c', 'Bash\n$ pnpm test'),
    ])
    expect(Object.fromEntries(runKeys)).toEqual({ a: 'a', b: 'a' })
    expect(Object.fromEntries(parents)).toEqual({ skill: 'agent', view: 'skill', grep: 'agent' })
    expect(Object.fromEntries(members)).toEqual({
      a: ['a', 'b'],
      agent: ['agent', 'skill', 'view', 'grep'],
      skill: ['skill', 'view'],
    })
  })

  it('keeps the key the reader turned a run by as earlier calls of it are read', () => {
    const later = [call('c', 'Bash\n$ ls'), call('d', 'Bash\n$ pwd')]
    const keys = { c: 'closed' } as const
    expect(activityLayout(later, { keys }).runKeys.get('d')).toBe('c')
    const earlier = [call('a', 'View\nREADME.md'), call('b', 'Bash\n$ pnpm test')]
    const { runKeys, members } = activityLayout([...earlier, ...later], { keys })
    expect([...runKeys.values()]).toEqual(['c', 'c', 'c', 'c'])
    expect(members.get('c')).toEqual(['a', 'b', 'c', 'd'])
  })

  it('nests held calls under a row carried from before them, which never joins a run', () => {
    const { parents, runKeys } = activityLayout([
      call('a1', 'Bash\n$ ls', { activityGroupId: 'agent' }), call('a2', 'View\nREADME.md', { activityGroupId: 'agent' }),
      said('reply'), call('x', 'Bash\n$ pwd'), call('y', 'Bash\n$ pnpm test'),
    ], {
      carried: [
        call('running', 'Bash\n$ pnpm dev', { activityStatus: 'running' }),
        call('agent', 'Agent (explore) · Find the links', { activityKind: 'agent' }),
      ],
    })
    expect(Object.fromEntries(parents)).toEqual({ a1: 'agent', a2: 'agent' })
    expect(Object.fromEntries(runKeys)).toEqual({ x: 'x', y: 'x' })
  })
})

describe('itemCovering', () => {
  it('finds the item a message is drawn in, a fold that started before it included', () => {
    const items = transcriptItems([said('ask', 'user'), call('a', 'Bash\n$ ls'), call('b', 'Bash\n$ pwd'), said('done')])
    expect(itemCovering(items, 0)).toBe(0)
    expect(itemCovering(items, 2)).toBe(1)
    expect(itemCovering(items, 3)).toBe(2)
  })
})

describe('summarizeActivity', () => {
  it('names what the calls did in the order each kind first came, with plurals', () => {
    expect(summarizeActivity(leaves(
      call('a', 'Bash · Check the links\n$ pnpm links'), call('b', 'View\nREADME.md'),
      call('c', 'Bash\n$ pnpm test'), call('d', 'Edit\nREADME.md'),
    )).text).toBe('Ran 2 commands, read 1 file, and edited 1 file')
    expect(summarizeActivity(leaves(call('a', 'View\na.md'), call('b', 'Bash\n$ ls'))).text)
      .toBe('Read 1 file and ran 1 command')
    expect(summarizeActivity(leaves(call('a', 'Bash\n$ ls'), call('b', 'Bash\n$ pwd'))).text).toBe('Ran 2 commands')
  })

  it('names at most three kinds, then counts the calls left', () => {
    expect(summarizeActivity(leaves(
      call('a', 'Bash\n$ ls'), call('b', 'View\na.md'), call('c', 'Edit\na.md'),
      call('d', 'Grep\nTODO'), call('e', 'Sql'), call('f', 'Sql'),
    )).text).toBe('Ran 1 command, read 1 file, edited 1 file, and 3 more')
  })

  it.each([
    ['Bash', 'Ran 1 command'],
    ['Read Bash', 'Ran 1 command'],
    ['Write Bash', 'Ran 1 command'],
    ['Stop Bash', 'Ran 1 command'],
    ['List Bash', 'Ran 1 command'],
    ['PowerShell', 'Ran 1 command'],
    ['BashOutput', 'Ran 1 command'],
    ['View', 'Read 1 file'],
    ['Read', 'Read 1 file'],
    ['Edit', 'Edited 1 file'],
    ['Create', 'Edited 1 file'],
    ['Write', 'Edited 1 file'],
    ['Grep', 'Searched once'],
    ['Glob', 'Searched once'],
    ['Lexical Code Search', 'Searched once'],
    ['MCP · GitHub · Search Code', 'Searched once'],
    ['Web Fetch', 'Fetched 1 page'],
    ['Web Search', 'Fetched 1 page'],
    ['Sql', 'Ran 1 query'],
    ['Session Store Sql', 'Ran 1 query'],
    ['Task', 'Started 1 agent'],
    ['Read Agent', 'Checked 1 agent'],
    ['List Agents', 'Checked 1 agent'],
    ['Write Agent', 'Messaged 1 agent'],
    ['MCP · GitHub · Get Issue', 'Used 1 MCP tool'],
    ['Report Intent', 'Used 1 tool'],
    ['TodoWrite', 'Used 1 tool'],
  ])('reads %s as “%s”', (title, text) => {
    expect(summarizeActivity(leaves(call('a', `${title} · Something\ndetail`))).text).toBe(text)
  })

  it('counts agents and skills by their kind', () => {
    expect(summarizeActivity(leaves(
      call('a', 'Agent (explore) · Find the links', { activityKind: 'agent' }),
      call('b', 'Agent (task) · Fix the links', { activityKind: 'agent' }),
      call('c', 'Skill (field-guide)', { activityKind: 'skill' }),
    )).text).toBe('Started 2 agents and used 1 skill')
  })

  it('counts files rather than calls, where the calls name them', () => {
    expect(summarizeActivity(leaves(
      call('a', 'View\nREADME.md'), call('b', 'View\nREADME.md'), call('c', 'Edit\na.md'),
      call('d', 'Edit\nb.md'), call('e', 'Edit\na.md'), call('f', 'Write'), call('g', 'Write'),
    )).text).toBe('Read 1 file and edited 4 files')
  })

  it('counts every call made inside, nested ones included', () => {
    const view = call('view', 'View\ndocs/app-spec.md')
    const summary = summarizeActivity([
      { message: call('skill', 'Skill (navigation)', { activityKind: 'skill' }), children: [leaf(view)] },
      leaf(call('bash', 'Bash\n$ ls', { activityStatus: 'failed' })),
    ])
    expect(summary).toMatchObject({ text: 'Used 1 skill, read 1 file, and ran 1 command', calls: 3, failed: 1 })
    expect(summary.ids).toEqual(['skill', 'view', 'bash'])
  })

  it('counts failures', () => {
    expect(summarizeActivity(leaves(
      call('a', 'Bash\n$ ls', { activityStatus: 'failed' }), call('b', 'Bash\n$ pwd'),
      call('c', 'View\nmissing.md', { activityStatus: 'failed' }),
    ))).toMatchObject({ calls: 3, failed: 2 })
  })

  it('spans the first start to the last finish', () => {
    const summary = summarizeActivity(leaves(
      call('a', 'Bash\n$ ls', { createdAt: '2026-09-04T16:00:00.000Z', activityDurationMs: 2_000 }),
      call('b', 'Bash\n$ pnpm test', { createdAt: '2026-09-04T16:00:10.000Z', activityDurationMs: 62_000 }),
      call('c', 'View\na.md', { createdAt: '2026-09-04T16:00:20.000Z', activityDurationMs: 40 }),
    ))
    expect(summary.startedAt).toBe(Date.parse('2026-09-04T16:00:00.000Z'))
    expect(summary.finishedAt).toBe(Date.parse('2026-09-04T16:01:12.000Z'))
    expect(summary.loggedUntil).toBe(Date.parse('2026-09-04T16:01:12.000Z'))
    expect(summary.running).toBeUndefined()
  })

  it('leaves the finish unknown when a finished call has none recorded, as an abort leaves it', () => {
    const summary = summarizeActivity(leaves(
      call('a', 'Bash\n$ ls', { createdAt: '2026-09-04T16:00:00.000Z', activityDurationMs: 2_000 }),
      call('b', 'Bash\n$ pnpm dev', { createdAt: '2026-09-04T16:00:10.000Z', activityStatus: 'failed', activityDurationMs: undefined }),
    ))
    expect(summary.startedAt).toBe(Date.parse('2026-09-04T16:00:00.000Z'))
    expect(summary.finishedAt).toBeUndefined()
    expect(activityDurationText(summary, Date.parse('2026-09-04T17:00:00.000Z'))).toBe('—')
    expect(activitySummaryLabel(summary, 'Activity')).toBe('Activity: ran 2 commands; 1 failed')
  })

  it('names the newest call still running, nested or not, and has no finish yet', () => {
    const newest = call('newest', 'Bash · Check the links\n$ pnpm links', { activityStatus: 'running', activityDurationMs: undefined })
    const summary = summarizeActivity([
      leaf(call('older', 'Bash\n$ pnpm dev', { activityStatus: 'running', activityDurationMs: undefined })),
      { message: call('skill', 'Skill (links)', { activityKind: 'skill' }), children: [leaf(newest)] },
      leaf(call('done', 'View\na.md')),
    ])
    expect(summary.running?.id).toBe('newest')
    expect(summary.finishedAt).toBeUndefined()
  })
})

describe('summary text around the counts', () => {
  const finished = summarizeActivity(leaves(
    call('a', 'Bash\n$ ls', { createdAt: '2026-09-04T16:00:00.000Z', activityDurationMs: 1_000 }),
    call('b', 'View\na.md', { createdAt: '2026-09-04T16:00:30.000Z', activityStatus: 'failed', activityDurationMs: 42_000 }),
  ))
  const running = summarizeActivity(leaves(
    call('a', 'Bash\n$ ls', { createdAt: '2026-09-04T16:00:00.000Z' }),
    call('b', 'Bash · Check the links\n$ pnpm links', { createdAt: '2026-09-04T16:00:05.000Z', activityStatus: 'running', activityDurationMs: undefined }),
  ))

  it('labels a finished run with its failures and spoken duration', () => {
    expect(activitySummaryLabel(finished, 'Activity'))
      .toBe('Activity: ran 1 command and read 1 file; 1 failed; 1 min 12 s')
  })

  it('labels a running run with its newest call, leaving out the ticking time', () => {
    expect(activitySummaryLabel(running, 'Activity in agent(explore)'))
      .toBe('Activity in agent(explore): ran 2 commands; running: Bash · Check the links')
  })

  it('shows a finished duration as rows do, and whole seconds while running', () => {
    expect(activityDurationText(finished)).toBe('1m 12s')
    expect(activityDurationText(running, 34_600)).toBe('34s')
    expect(activityDurationText(running, 65_000)).toBe('1m 05s')
  })

  it('counts a running time from what the owning computer logged, never another clock', () => {
    // The newest call started five seconds after the first.
    expect(activityDurationText(running)).toBe('5s')
  })

  it('says durations in words a screen reader reads as time', () => {
    expect(spokenActivityDuration(72_000)).toBe('1 min 12 s')
    expect(spokenActivityDuration(34_000)).toBe('34 s')
    expect(spokenActivityDuration(2_400)).toBe('2.4 s')
    expect(spokenActivityDuration(80)).toBe('80 ms')
  })

  it('titles a running call by what it does, or by what it works on', () => {
    expect(runningActivityTitle(call('a', 'Bash · Check the links\n$ pnpm links'))).toBe('Bash · Check the links')
    expect(runningActivityTitle(call('b', 'View\nhandbook/agent-workspace.md'))).toBe('View · handbook/agent-workspace.md')
    expect(runningActivityTitle(call('c', 'Report Intent'))).toBe('Report Intent')
  })
})

describe('activityFoldOpen', () => {
  const ids = ['a', 'b']
  it('is folded until opened, and the reader’s choice wins', () => {
    expect(activityFoldOpen('a', ids, undefined, undefined)).toBe(false)
    expect(activityFoldOpen('a', ids, { a: 'open' }, undefined)).toBe(true)
    expect(activityFoldOpen('a', ids, { a: 'closed' }, { b: true })).toBe(false)
  })

  it('opens by itself around a call the reader has open, so a run forming under it does not hide it', () => {
    expect(activityFoldOpen('a', ids, undefined, { b: true })).toBe(true)
    expect(activityFoldOpen('a', ids, undefined, { b: false, z: true })).toBe(false)
  })

  it('reserving the run key for paging does not override an open call', () => {
    expect(activityFoldOpen('a', ids, { a: 'anchored' }, { b: true })).toBe(true)
    expect(activityFoldOpen('a', ids, { a: 'anchored' }, undefined)).toBe(false)
  })
})
