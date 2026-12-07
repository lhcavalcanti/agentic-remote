import type { ChatMessage } from '../shared/contracts'
import {
  activityKindFromMessage,
  activityStatusFromMessage,
  activityStatusLabel,
  compactActivityText,
  formatActivityDuration,
} from './activity-presentation'

/** A tool call, with the calls made inside it when it is an agent's or a skill's. */
export interface ActivityNode {
  message: ChatMessage
  children: ActivityNode[]
}

/**
 * What the transcript draws, in order: a message, one call (an agent or a
 * skill with the calls made inside it), or a run of calls in a row, drawn as
 * one line. `index` is where the item starts among the messages given.
 */
export type TranscriptItem =
  | { kind: 'message'; message: ChatMessage; index: number }
  | { kind: 'call'; node: ActivityNode; index: number }
  | { kind: 'run'; key: string; nodes: ActivityNode[]; index: number }

/**
 * What the reader has done with a fold, by its key: opened it; closed it;
 * closed it where it is past the rendered history, which keeps it drawn in
 * place until they move to another session and then counts as closed; or
 * nothing yet, the key only kept so a run the reader is at keeps its line as
 * earlier calls of it are read. A fold with no state, or only its key kept,
 * opens around a call whose row the reader has open.
 */
export type ActivityFoldState = 'open' | 'closed' | 'closed-pinned' | 'anchored'
export type ActivityFoldStates = Readonly<Record<string, ActivityFoldState>>

/** How many calls in a row are drawn as one line. */
const RUN_MINIMUM = 2

/**
 * How a stretch of the transcript nests and folds, worked out in its own
 * order, so a row drawn without what stood between it and its neighbours
 * still nests and folds as it did beside them.
 */
export interface ActivityLayout {
  /** The calls under each agent's or skill's row. */
  children: ReadonlyMap<string, readonly ChatMessage[]>
  /** The row each nested call goes under. */
  parents: ReadonlyMap<string, string>
  /** Each call of a run, by the run's key. */
  runKeys: ReadonlyMap<string, string>
  /**
   * Every fold's rows, by its key: a run's calls; an agent's or a skill's own
   * row and every call made inside it, nested ones included.
   */
  members: ReadonlyMap<string, readonly string[]>
}

/**
 * Where each row goes. A call made inside an agent or a skill goes under it
 * when it follows it directly, nested calls in between included; otherwise
 * it stays where it happened. A run is two or more calls in a row with
 * nothing else between them, outside any agent or skill, keyed by its first
 * call, or by one of its calls `keys` already names, so a run the reader has
 * turned keeps its key as earlier calls of it are read. Rows in `carried`
 * come first, as rows the transcript keeps from before the stretch: calls
 * may nest under them, but they never join a run.
 */
export function activityLayout(
  messages: readonly ChatMessage[],
  { carried = [], keys }: { carried?: readonly ChatMessage[]; keys?: ActivityFoldStates } = {},
): ActivityLayout {
  const all = carried.length ? [...carried, ...messages] : messages
  const indexes = new Map<string, number>()
  all.forEach((message, index) => {
    if (message.role === 'activity') indexes.set(message.id, index)
  })
  const children = new Map<string, ChatMessage[]>()
  const parents = new Map<string, string>()
  for (const [parentId, parentIndex] of indexes) {
    // A child can own activity of its own, and those entries are grouped under
    // it rather than this parent. Walking over them keeps the parent's later
    // calls in its group instead of stopping at the first nested one.
    const owned = new Set([parentId])
    for (let index = parentIndex + 1; index < all.length; index += 1) {
      const message = all[index]!
      if (message.role !== 'activity' || !message.activityGroupId || !owned.has(message.activityGroupId)) {
        break
      }
      owned.add(message.id)
      if (message.activityGroupId !== parentId) continue
      const siblings = children.get(parentId)
      if (siblings) siblings.push(message)
      else children.set(parentId, [message])
      parents.set(message.id, parentId)
    }
  }

  const carriedIds = new Set(carried.map((message) => message.id))
  const runs: string[][] = []
  let run: string[] = []
  const settle = () => {
    if (run.length >= RUN_MINIMUM) runs.push(run)
    run = []
  }
  for (const message of all) {
    if (message.role !== 'activity') {
      settle()
    } else if (!parents.has(message.id)) {
      if (activityKindFromMessage(message) === 'tool' && !carriedIds.has(message.id)) run.push(message.id)
      else settle()
    }
  }
  settle()
  const runKeys = new Map<string, string>()
  const members = new Map<string, string[]>()
  for (const calls of runs) {
    const key = calls.find((id) => keys !== undefined && Object.hasOwn(keys, id)) ?? calls[0]!
    for (const id of calls) runKeys.set(id, key)
    members.set(key, calls)
  }
  const inside = (id: string, path: ReadonlySet<string>, into: string[]) => {
    for (const child of children.get(id) ?? []) {
      if (path.has(child.id)) continue
      into.push(child.id)
      inside(child.id, new Set(path).add(child.id), into)
    }
    return into
  }
  for (const parentId of children.keys()) {
    members.set(parentId, [
      ...(members.get(parentId) ?? [parentId]),
      ...inside(parentId, new Set([parentId]), []),
    ])
  }
  return { children, parents, runKeys, members }
}

/**
 * The transcript's rows as drawn: each message, each call or run of calls
 * folded into one line, and each agent's or skill's row with the calls made
 * inside it. `layout`, worked out over the whole held transcript, says how
 * the rows nest and fold when only some of it is drawn; without it, they are
 * worked out from the rows given.
 */
export function transcriptItems(
  messages: readonly ChatMessage[],
  layout: ActivityLayout = activityLayout(messages),
): TranscriptItem[] {
  const drawn = new Set(messages.map((message) => message.id))
  // A repeated id must not nest a row inside itself.
  const ancestors = new Set<string>()
  const node = (message: ChatMessage): ActivityNode => {
    ancestors.add(message.id)
    const result = {
      message,
      children: (layout.children.get(message.id) ?? [])
        .filter((child) => drawn.has(child.id) && !ancestors.has(child.id))
        .map(node),
    }
    ancestors.delete(message.id)
    return result
  }

  const items: TranscriptItem[] = []
  let run: Array<{ node: ActivityNode; index: number }> = []
  let runKey: string | undefined
  const settle = () => {
    if (run.length >= RUN_MINIMUM && runKey !== undefined) {
      items.push({ kind: 'run', key: runKey, nodes: run.map((entry) => entry.node), index: run[0]!.index })
    } else {
      for (const entry of run) items.push({ kind: 'call', ...entry })
    }
    run = []
    runKey = undefined
  }
  messages.forEach((message, index) => {
    if (message.role !== 'activity') {
      settle()
      items.push({ kind: 'message', message, index })
      return
    }
    // Drawn under the row it goes under, when that row is drawn.
    const parent = layout.parents.get(message.id)
    if (parent !== undefined && drawn.has(parent)) return
    const entry = { node: node(message), index }
    const key = layout.runKeys.get(message.id)
    if (key === undefined) {
      settle()
      items.push({ kind: 'call', ...entry })
      return
    }
    if (key !== runKey) settle()
    runKey = key
    run.push(entry)
  })
  settle()
  return items
}

/**
 * Which of `items` holds the message at `index`: the item starting there, or
 * the fold that started before it and goes on past it.
 */
export function itemCovering(items: readonly TranscriptItem[], index: number): number | undefined {
  let covering: number | undefined
  for (const [position, item] of items.entries()) {
    if (item.index > index) break
    covering = position
  }
  return covering
}

type Category =
  | 'commands' | 'reads' | 'edits' | 'searches' | 'web' | 'queries'
  | 'agentStarts' | 'agentChecks' | 'agentMessages' | 'skills' | 'mcp' | 'tools'

const count = (value: number, one: string, many = `${one}s`) => `${value} ${value === 1 ? one : many}`

const phrases: Record<Category, (value: number) => string> = {
  commands: (value) => `ran ${count(value, 'command')}`,
  reads: (value) => `read ${count(value, 'file')}`,
  edits: (value) => `edited ${count(value, 'file')}`,
  searches: (value) => (value === 1 ? 'searched once' : `searched ${value} times`),
  web: (value) => `fetched ${count(value, 'page')}`,
  queries: (value) => `ran ${count(value, 'query', 'queries')}`,
  agentStarts: (value) => `started ${count(value, 'agent')}`,
  agentChecks: (value) => `checked ${count(value, 'agent')}`,
  agentMessages: (value) => `messaged ${count(value, 'agent')}`,
  skills: (value) => `used ${count(value, 'skill')}`,
  mcp: (value) => `used ${count(value, 'MCP tool')}`,
  tools: (value) => `used ${count(value, 'tool')}`,
}

/** Reads and edits count the files they name, so three edits to one file edited one. */
const fileCategories = new Set<Category>(['reads', 'edits'])

/** Tool names, lowercased without spaces, by what they do. First match wins. */
const toolNames: Array<[Category, RegExp]> = [
  ['commands', /bash|shell/],
  ['web', /^web(?:fetch|search)$/],
  ['agentStarts', /^(?:agent|task)$/],
  ['agentChecks', /^(?:readagent|listagents)$/],
  ['agentMessages', /^writeagent$/],
  ['skills', /^skill$/],
  ['reads', /^(?:view|read|readfile|notebookread)$/],
  ['edits', /^(?:edit|create|write|multiedit|notebookedit|applypatch)$/],
  ['searches', /^(?:grep|glob)$|search/],
  ['queries', /sql$/],
]

const squash = (value = '') => value.toLowerCase().replace(/[^a-z0-9]/g, '')

function categoryOf(message: ChatMessage): Category {
  const kind = activityKindFromMessage(message)
  if (kind === 'agent') return 'agentStarts'
  if (kind === 'skill') return 'skills'
  const parts = (message.content.split('\n', 1)[0] ?? '').split(' · ')
  if (parts[0] === 'MCP') {
    const tool = squash(parts.length > 2 ? parts[2] : parts[1])
    return tool.includes('search') ? 'searches' : tool.startsWith('fetch') ? 'web' : 'mcp'
  }
  const name = squash(parts[0])
  return toolNames.find(([, pattern]) => pattern.test(name))?.[0] ?? 'tools'
}

/** The path, query or command a row names on the lines under its title. */
function rowSubject(message: ChatMessage): string {
  const newline = message.content.indexOf('\n')
  return newline < 0 ? '' : compactActivityText(message.content.slice(newline + 1))
}

function joinPhrases(parts: string[]): string {
  if (parts.length < 3) return parts.join(' and ')
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`
}

export interface ActivitySummary {
  /** What the calls did, in sentence case: "Ran 6 commands and read 3 files". */
  text: string
  /** Every call, nested ones included, in the order they were made. */
  ids: string[]
  calls: number
  failed: number
  /** The newest call not finished yet. */
  running?: ChatMessage
  /** When the first call started, in milliseconds since the epoch. */
  startedAt?: number
  /** When the last call finished; unset while one runs, or when one finished unrecorded. */
  finishedAt?: number
  /**
   * The newest time the owning computer logged for these calls, a start or a
   * finish: how far the calls are known to have gone, whatever any other
   * clock says.
   */
  loggedUntil?: number
}

/**
 * What a run of calls, or the calls made inside an agent or a skill, did:
 * each kind of work in the order it first came, at most three, then how many
 * calls are left.
 */
export function summarizeActivity(nodes: readonly ActivityNode[]): ActivitySummary {
  const tallies = new Map<Category, { calls: number; subjects: Set<string>; unnamed: number }>()
  const ids: string[] = []
  let failed = 0
  let running: ChatMessage | undefined
  let startedAt: number | undefined
  let finishedAt: number | undefined
  let loggedUntil: number | undefined
  // A call an abort or a recovery ended has no recorded finish, and the run
  // may have gone on past every finish that was.
  let unknownFinish = false
  const visit = (entry: ActivityNode) => {
    const { message } = entry
    ids.push(message.id)
    const category = categoryOf(message)
    let tally = tallies.get(category)
    if (!tally) {
      tally = { calls: 0, subjects: new Set(), unnamed: 0 }
      tallies.set(category, tally)
    }
    tally.calls += 1
    const subject = rowSubject(message)
    if (subject) tally.subjects.add(subject)
    else tally.unnamed += 1
    const status = activityStatusFromMessage(message)
    if (status === 'failed') failed += 1
    if (status === 'running' || status === 'pending') running = message
    const began = Date.parse(message.createdAt)
    if (Number.isFinite(began)) {
      startedAt = startedAt === undefined ? began : Math.min(startedAt, began)
      loggedUntil = Math.max(loggedUntil ?? began, began)
      const duration = message.activityDurationMs
      if (duration !== undefined && Number.isFinite(duration) && duration >= 0) {
        finishedAt = Math.max(finishedAt ?? began, began + duration)
        loggedUntil = Math.max(loggedUntil, began + duration)
      } else if (status === 'completed' || status === 'failed') {
        unknownFinish = true
      }
    }
    entry.children.forEach(visit)
  }
  nodes.forEach(visit)
  const kinds = [...tallies].map(([category, tally]) => ({
    category,
    calls: tally.calls,
    count: fileCategories.has(category) ? tally.subjects.size + tally.unnamed : tally.calls,
  }))
  const named = kinds.slice(0, 3).map(({ category, count: value }) => phrases[category](value))
  const rest = kinds.slice(3).reduce((total, kind) => total + kind.calls, 0)
  if (rest) named.push(`${rest} more`)
  const sentence = joinPhrases(named)
  return {
    text: sentence.charAt(0).toUpperCase() + sentence.slice(1),
    ids,
    calls: ids.length,
    failed,
    running,
    startedAt,
    finishedAt: running || unknownFinish ? undefined : finishedAt,
    loggedUntil,
  }
}

/** A running call as its summary names it: by what it does, else what it works on. */
export function runningActivityTitle(message: ChatMessage): string {
  const title = message.content.split('\n', 1)[0] ?? ''
  const subject = rowSubject(message)
  const parts = title.split(' · ').length
  const described = title.startsWith('MCP ·') ? parts > 3 : parts > 1
  return described || !subject ? title : `${title} · ${subject}`
}

/** As `formatActivityDuration`, in words a screen reader says as time. */
export function spokenActivityDuration(durationMs: number): string {
  const seconds = durationMs / 1_000
  if (seconds < 1) return `${Math.round(durationMs)} ms`
  if (seconds < 10) return `${seconds.toFixed(1)} s`
  if (seconds < 60) return `${Math.round(seconds)} s`
  return `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`
}

/**
 * How long the calls took, first start to last finish, as rows show it, or
 * unknown as a row's is. While one runs, `runningMs` is the time so far, shown
 * in whole seconds; without it, the time the owning computer has logged.
 */
export function activityDurationText(summary: ActivitySummary, runningMs?: number): string {
  if (summary.startedAt === undefined) return formatActivityDuration(undefined)
  if (summary.running) {
    const known = (summary.loggedUntil ?? summary.startedAt) - summary.startedAt
    const seconds = Math.max(0, Math.floor((runningMs ?? known) / 1_000))
    return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`
  }
  return formatActivityDuration(
    summary.finishedAt === undefined ? undefined : summary.finishedAt - summary.startedAt,
  )
}

/**
 * The summary's accessible name. The time is left out while a call runs, as
 * it changes every second.
 */
export function activitySummaryLabel(summary: ActivitySummary, prefix: string): string {
  const parts = [`${prefix}: ${summary.text.charAt(0).toLowerCase()}${summary.text.slice(1)}`]
  if (summary.failed) parts.push(`${summary.failed} failed`)
  if (summary.running) {
    const status = activityStatusLabel(activityStatusFromMessage(summary.running)).toLowerCase()
    parts.push(`${status}: ${runningActivityTitle(summary.running)}`)
  } else if (summary.startedAt !== undefined && summary.finishedAt !== undefined) {
    parts.push(spokenActivityDuration(summary.finishedAt - summary.startedAt))
  }
  return parts.join('; ')
}

/**
 * Whether a run, or the calls inside an agent or a skill, show. Folded until
 * the reader opens it, and their choice is kept; until they make one, it opens
 * around a call they have open, so a run forming around that call does not
 * hide it from under them.
 */
export function activityFoldOpen(
  key: string,
  ids: readonly string[],
  folds?: ActivityFoldStates,
  rows?: Readonly<Record<string, boolean>>,
): boolean {
  const state = folds?.[key]
  if (state === 'open') return true
  if (state === 'closed' || state === 'closed-pinned') return false
  return rows !== undefined && ids.some((id) => rows[id] === true)
}
