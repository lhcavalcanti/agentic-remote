import { randomUUID } from 'node:crypto'
import { lstat, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { parseSessionReferenceFilename } from '../shared/session-references.js'

export interface ReferenceTarget {
  /** The computer's own identity, which every hub knows it by; its routing ID can differ between hubs. */
  computerId: string
  sessionId: string
  /** As the user saw it when they chose it. */
  title: string
}

interface StoredGrant {
  version: 1
  target: ReferenceTarget
  /** How many questions are left. */
  asks: number
}

export const REFERENCE_ASKS = 10

export class SessionReferenceError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message)
    this.name = 'SessionReferenceError'
  }
}

const grantPath = (file: string) => file.replace(/\.md$/, '.grant.json')
const notMentioned = () => new SessionReferenceError(
  'This is not a session the user mentioned here. Ask the user to mention it with @.', 404)

/**
 * What a session may do with the ones mentioned to it. The mention's file, in
 * that session's own uploads, is the permission: what is left of it is kept
 * beside it, so it goes when they go.
 */
export class SessionReferenceGrants {
  /** `uploads` are the folders that hold each session's own, one for each provider. */
  constructor(private readonly uploads: readonly string[]) {}

  async grant(file: string, target: ReferenceTarget): Promise<void> {
    await this.save(file, { version: 1, target, asks: REFERENCE_ASKS })
  }

  /** Whose mention it is, and of what, while it has questions left. */
  async open(file: string): Promise<{ ownerId: string; target: ReferenceTarget; asks: number }> {
    const ownerId = await this.owner(file)
    const { target, asks } = await this.read(file)
    if (asks < 1) {
      throw new SessionReferenceError(
        `This mention has been used up. Ask the user to mention ${target.title} again with @.`, 429)
    }
    return { ownerId, target, asks }
  }

  /**
   * Takes one question, stored as used before this resolves, and says how many
   * are left. Its caller lets a session take one at a time.
   */
  async spend(file: string): Promise<number> {
    const { target, asks } = await this.open(file)
    await this.save(file, { version: 1, target, asks: asks - 1 })
    return asks - 1
  }

  /** The session whose uploads hold the file, which must be a mention stored there and nothing else. */
  private async owner(file: string): Promise<string> {
    const folder = path.dirname(file)
    if (!path.isAbsolute(file) || path.normalize(file) !== file || !parseSessionReferenceFilename(path.basename(file))) {
      throw notMentioned()
    }
    try {
      const [real, entry, ...roots] = await Promise.all([
        realpath(folder), lstat(file), ...this.uploads.map((root) => realpath(root).catch(() => undefined)),
      ])
      if (!roots.includes(path.dirname(real)) || !entry.isFile()) throw notMentioned()
      return path.basename(real)
    } catch {
      throw notMentioned()
    }
  }

  private async read(file: string): Promise<StoredGrant> {
    try {
      const grant = JSON.parse(await readFile(grantPath(file), 'utf8')) as StoredGrant
      const { target, asks } = grant
      if (grant.version !== 1 || ![target.computerId, target.sessionId, target.title].every((value) => typeof value === 'string') ||
          !Number.isInteger(asks)) throw notMentioned()
      return grant
    } catch {
      throw notMentioned()
    }
  }

  private async save(file: string, grant: StoredGrant): Promise<void> {
    const next = `${grantPath(file)}.${randomUUID()}.tmp`
    try {
      await writeFile(next, `${JSON.stringify(grant)}\n`, { flag: 'wx', mode: 0o600 })
      await rename(next, grantPath(file))
    } catch (error) {
      await rm(next, { force: true })
      throw error
    }
  }
}
