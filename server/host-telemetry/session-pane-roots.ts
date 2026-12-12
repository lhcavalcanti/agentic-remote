import { readFileSync } from 'node:fs'
import { setImmediate as yieldToEventLoop } from 'node:timers/promises'
import { parseProcessStat } from './process-proc.js'
import { execTmux, noServerOnTmuxSocket, tmuxSockets, tmuxTarget, tmuxTargetSocket } from '../tmux-socket-routing.js'
import { tmuxNotInstalled } from '../tmux-errors.js'

const MAX_ANCESTRY_READS = 4096
const ANCESTRY_YIELD_INTERVAL = 32
const MAX_RETAINED_ROOTS = 4096

function paneEntries(output: string, socket?: string): Array<[string, number]> {
  return output.split('\n').flatMap((line): Array<[string, number]> => {
    const [target, pid] = line.split('\t')
    return target && pid ? [[tmuxTarget(target, socket), Number(pid)]] : []
  })
}

async function listSocketPanes(socket?: string): Promise<Array<[string, number]>> {
  try {
    const { stdout } = await execTmux([
      'list-panes', '-a', '-F', '#{pane_id}\t#{pane_pid}',
    ], { timeout: 2_000, maxBuffer: 1024 * 1024, socket })
    return paneEntries(stdout, socket)
  } catch (error) {
    if (tmuxNotInstalled(error) || await noServerOnTmuxSocket(error, socket)) return []
    throw error
  }
}

async function listReachablePanes() {
  const sockets = await tmuxSockets()
  const results = await Promise.allSettled(sockets.map(listSocketPanes))
  return {
    entries: results.flatMap((result) => result.status === 'fulfilled' ? result.value : []),
    unreadable: new Set(sockets.filter((_, index) => results[index].status === 'rejected')),
  }
}

export interface SessionPaneRoot {
  sessionId: string
  panePid: number
  paneStartTime?: number
}

interface BoundPaneRoot extends SessionPaneRoot {
  target: string
  ownerPid: number
  ownerStartTime: number
}

/** Observations come only from the terminal controller's existing owner checks. */
export class SessionPaneRoots {
  private readonly roots = new Map<string, BoundPaneRoot>()

  constructor(
    private readonly readStat = async (pid: number) => readFileSync(`/proc/${pid}/stat`, 'utf8'),
    private readonly listPanes?: () => Promise<string>,
    private readonly yieldTraversal: () => Promise<void> = () => yieldToEventLoop(),
  ) {}

  async observe(sessionId: string, pane: { target: string; rootPid: number }, ownerPid: number, ownerStartTime: number | undefined): Promise<void> {
    if (ownerStartTime === undefined) return
    const previous = this.roots.get(sessionId)
    if (previous?.target === pane.target && previous.panePid === pane.rootPid &&
        previous.ownerPid === ownerPid && previous.ownerStartTime === ownerStartTime) {
      this.roots.delete(sessionId)
      this.roots.set(sessionId, previous)
      return
    }
    try {
      const observed = parseProcessStat(await this.readStat(pane.rootPid))
      const owner = ownerPid === pane.rootPid ? observed : parseProcessStat(await this.readStat(ownerPid))
      if (observed?.pid !== pane.rootPid || owner?.pid !== ownerPid || owner.startTime !== ownerStartTime) return
      this.roots.delete(sessionId)
      this.roots.set(sessionId, {
        sessionId, target: pane.target, panePid: pane.rootPid, paneStartTime: observed.startTime,
        ownerPid, ownerStartTime,
      })
      while (this.roots.size > MAX_RETAINED_ROOTS) this.roots.delete(this.roots.keys().next().value!)
    } catch {
      // Telemetry must not change whether a terminal operation succeeds.
    }
  }

  forget(sessionId: string): void {
    this.roots.delete(sessionId)
  }

  async listSessionPaneRoots(): Promise<SessionPaneRoot[]> {
    if (!this.roots.size) return []
    const observedRoots = [...this.roots.values()]
    try {
      const { entries, unreadable } = this.listPanes
        ? { entries: paneEntries(await this.listPanes()), unreadable: undefined }
        : await listReachablePanes()
      const panes = new Map(entries)
      const candidates = observedRoots.filter((root) => {
        if (this.roots.get(root.sessionId) !== root) return false
        // An unreadable socket cannot confirm a root, but it cannot prove
        // the pane gone either. Verify it again when the socket recovers.
        if (unreadable?.has(tmuxTargetSocket(root.target))) return false
        if (panes.get(root.target) === root.panePid) return true
        this.retire(root)
        return false
      })
      const roots: SessionPaneRoot[] = []
      let reads = 0
      const readStat = async (pid: number) => {
        reads += 1
        try {
          return parseProcessStat(await this.readStat(pid))
        } finally {
          if (reads % ANCESTRY_YIELD_INTERVAL === 0) await this.yieldTraversal()
        }
      }
      for (const root of candidates) {
        if (reads >= MAX_ANCESTRY_READS) break
        if (this.roots.get(root.sessionId) !== root) continue
        try {
          const owner = await readStat(root.ownerPid)
          if (owner?.pid !== root.ownerPid || owner.startTime !== root.ownerStartTime) {
            this.retire(root)
            continue
          }
          let current = owner
          const visited = new Set<number>()
          while (current.pid !== root.panePid && !visited.has(current.pid) && reads < MAX_ANCESTRY_READS) {
            visited.add(current.pid)
            const parent = await readStat(current.ppid)
            if (!parent || parent.pid !== current.ppid || parent.startTime > current.startTime) break
            current = parent
          }
          if (current.pid !== root.panePid || current.startTime !== root.paneStartTime) {
            if (reads < MAX_ANCESTRY_READS || current.pid === root.panePid) this.retire(root)
            continue
          }
          if (this.roots.get(root.sessionId) !== root) continue
          const { sessionId, panePid, paneStartTime } = root
          roots.push({ sessionId, panePid, paneStartTime })
        } catch {
          // A surviving shell pane no longer belongs to a session whose owner exited.
          this.retire(root)
        }
      }
      return roots
    } catch {
      return []
    }
  }

  private retire(root: BoundPaneRoot): void {
    if (this.roots.get(root.sessionId) === root) this.roots.delete(root.sessionId)
  }
}
