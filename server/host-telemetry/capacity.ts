import { readFile, stat, statfs } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { CapacitySpace, HostCapacity } from '../../shared/host-telemetry.js'
import { parseMeminfoFields } from './parsers.js'

interface LockIdentity {
  dev: bigint
  ino: bigint
}

export interface HostCapacityOptions {
  readText?: (path: string) => Promise<string>
  lockIdentity?: (path: string) => Promise<LockIdentity | null>
  readSpace?: (path: string) => Promise<{ bsize: number; blocks: number; bavail: number }>
}

function space(totalBytes: number | undefined, availableBytes: number | undefined): CapacitySpace | null {
  if (totalBytes === undefined || availableBytes === undefined ||
      !Number.isSafeInteger(totalBytes) || !Number.isSafeInteger(availableBytes) ||
      availableBytes < 0 || availableBytes > totalBytes) return null
  return { totalBytes, availableBytes }
}

async function statLock(path: string): Promise<LockIdentity | null> {
  try {
    return await stat(path, { bigint: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

function flockQueue(text: string, identity: LockIdentity | null): NonNullable<HostCapacity['gateLock']> {
  let held = false
  let waiting = 0
  if (identity) {
    // Linux dev_t encodes split major/minor bits; /proc/locks lists them separately in hex.
    const major = ((identity.dev >> 8n) & 0xfffn) | ((identity.dev >> 32n) & ~0xfffn)
    const minor = (identity.dev & 0xffn) | ((identity.dev >> 12n) & ~0xffn)
    for (const line of text.split('\n')) {
      const lock = /^\s*\d+:\s+(?:(->)\s+)?FLOCK\s+ADVISORY\s+(?:WRITE|READ)\s+-?\d+\s+([0-9a-f]+):([0-9a-f]+):(\d+)\s+0\s+EOF\s*$/i.exec(line)
      if (!lock || BigInt(`0x${lock[2]}`) !== major || BigInt(`0x${lock[3]}`) !== minor ||
          BigInt(lock[4]) !== identity.ino) continue
      if (lock[1]) waiting++
      else held = true
    }
  }
  return { held, waiting }
}

export function createHostCapacityReader(dataDirectory: string, options: HostCapacityOptions = {}) {
  const readText = options.readText ?? ((path) => readFile(path, 'utf8'))
  const lockIdentity = options.lockIdentity ?? statLock
  const readSpace = options.readSpace ?? statfs
  const lock = join(process.env.XDG_STATE_HOME || join(homedir(), '.local', 'state'), 'agentic-remote', 'gates', 'gate.lock')
  return async (): Promise<HostCapacity> => {
    const [meminfo, disk, gateLock] = await Promise.all([
      readText('/proc/meminfo').then(parseMeminfoFields).catch(() => null),
      readSpace(dataDirectory).then(({ bsize, blocks, bavail }) =>
        space(bsize * blocks, bsize * bavail)).catch(() => null),
      Promise.all([readText('/proc/locks'), lockIdentity(lock)])
        .then(([text, identity]) => flockQueue(text, identity)).catch(() => null),
    ])
    return {
      sampledAt: new Date().toISOString(),
      memory: space(meminfo?.get('MemTotal'), meminfo?.get('MemAvailable')),
      swap: space(meminfo?.get('SwapTotal'), meminfo?.get('SwapFree')),
      disk,
      gateLock,
    }
  }
}
