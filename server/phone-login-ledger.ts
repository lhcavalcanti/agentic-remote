import { createHash, randomBytes } from 'node:crypto'
import { constants } from 'node:fs'
import { mkdir, open, rename, unlink, type FileHandle } from 'node:fs/promises'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { isAbsolute, join } from 'node:path'
import { z } from 'zod'

const digest = z.string().regex(/^[0-9a-f]{64}$/)
const record = z.strictObject({
  version: z.literal(2),
  binding: digest,
  generation: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  sequence: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER - 1),
  deadline: z.number().finite().positive().optional(),
})
export type PhoneGrantState = z.infer<typeof record>
const failure = (cause?: unknown) => new Error('Phone grant state unavailable', { cause })
const missing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT'
const lockOwner = z.strictObject({ version: z.literal(2), pid: z.number().int().positive().max(2147483647) })
async function removeTemporary(path: string) {
  try { await unlink(path) } catch (error) { if (!missing(error)) throw error }
}

// This hub-owned record restricts root authority. It never supplies authority,
// stores bearer tokens, or moves with an immutable release.
export class PhoneGrantLedger {
  private queue: Promise<void> = Promise.resolve()

  constructor(private readonly directory: string) {
    if (!isAbsolute(directory)) throw failure()
  }

  private async directoryHandle(create = false) {
    if (create) await mkdir(this.directory, { recursive: true, mode: 0o700 })
    const handle = await open(this.directory, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
    try {
      const stat = await handle.stat()
      if (!stat.isDirectory() || stat.uid !== process.getuid?.() || stat.mode & 0o022) throw failure()
      return handle
    } catch (error) {
      await handle.close()
      throw error
    }
  }

  private async read(binding: string): Promise<PhoneGrantState | undefined> {
    digest.parse(binding)
    let handle
    try {
      handle = await open(join(this.directory, `${binding}.json`),
        constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    } catch (error) {
      if (missing(error)) return undefined
      throw error
    }
    try {
      const stat = await handle.stat()
      if (!stat.isFile() || stat.uid !== process.getuid?.() || stat.mode & 0o077 || stat.size > 4096) throw failure()
      const state = record.parse(JSON.parse(await handle.readFile('utf8')))
      if (state.binding !== binding) throw failure()
      return state
    } finally {
      await handle.close()
    }
  }

  async snapshot(binding: string): Promise<PhoneGrantState | undefined> {
    try {
      const directory = await this.directoryHandle()
      try { return await this.read(binding) } finally { await directory.close() }
    } catch (error) {
      if (missing(error)) return undefined
      throw failure(error)
    }
  }

  private async guard(directory: FileHandle, binding: string) {
    const stat = await directory.stat({ bigint: true })
    const identity = createHash('sha256').update(`${stat.dev}:${stat.ino}:${binding}`).digest('hex')
    const deadline = performance.now() + 5_000
    for (;;) {
      const server = createServer(socket => socket.destroy())
      try {
        await new Promise<void>((resolve, reject) => {
          server.once('error', reject)
          server.once('listening', () => { server.removeListener('error', reject); resolve() })
          // Linux abstract sockets release atomically on process death.
          if (process.platform === 'linux') server.listen({ path: `\0agenticremote.phone.v2.${identity}` })
          else server.listen({ host: '127.0.0.1', port: 32768 + parseInt(identity.slice(0, 8), 16) % 28232, exclusive: true })
        })
        return () => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
      } catch (error) {
        if ((error as NodeJS.ErrnoException)?.code !== 'EADDRINUSE' || performance.now() >= deadline) throw error
        await delay(10)
      }
    }
  }

  private async recoverLock(path: string) {
    const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    try {
      const stat = await handle.stat()
      if (!stat.isFile() || stat.uid !== process.getuid?.() || stat.mode & 0o077 || stat.size > 128) throw failure()
      if (process.platform === 'linux' && stat.size === 0) {
        // Every Linux writer holds the abstract-socket guard before creating
        // this file. Holding that guard proves an incomplete owner is stale.
        await unlink(path)
        return
      }
      const owner = lockOwner.parse(JSON.parse(await handle.readFile('utf8')))
      try { process.kill(owner.pid, 0) } catch (error) {
        if ((error as NodeJS.ErrnoException)?.code !== 'ESRCH') throw failure()
        // The kernel guard excludes other recovering or new writers. A live,
        // reused or inaccessible PID is never treated as a dead owner.
        await unlink(path)
        return
      }
      throw failure()
    } finally {
      await handle.close()
    }
  }

  private exclusive<T>(binding: string, change: (directory: FileHandle) => Promise<T>): Promise<T> {
    const operation = this.queue.then(async () => {
      digest.parse(binding)
      const directory = await this.directoryHandle(true)
      const lockPath = join(this.directory, `${binding}.lock`)
      let lock: FileHandle | undefined
      let release: (() => Promise<void>) | undefined
      const acquire = () => open(lockPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
      try {
        // Mac fixtures need the port only for stale-owner recovery; ordinary
        // exclusive file creation must not collide with unrelated TCP users.
        if (process.platform === 'linux') release = await this.guard(directory, binding)
        try {
          lock = await acquire()
        } catch (error) {
          if ((error as NodeJS.ErrnoException)?.code !== 'EEXIST') throw error
          release ??= await this.guard(directory, binding)
          try {
            lock = await acquire()
          } catch (error) {
            if ((error as NodeJS.ErrnoException)?.code !== 'EEXIST') throw error
            await this.recoverLock(lockPath)
            lock = await acquire()
          }
        }
        await lock.writeFile(JSON.stringify({ version: 2, pid: process.pid }))
        await lock.sync()
        return await change(directory)
      } finally {
        try {
          if (lock) {
            await lock.close()
            await unlink(lockPath)
          }
        } finally {
          try { await release?.() } finally { await directory.close() }
        }
      }
    }).catch(error => { throw failure(error) })
    this.queue = operation.then(() => {}, () => {})
    return operation
  }

  async assertReady(binding: string): Promise<void> {
    await this.exclusive(binding, async directory => {
      await this.read(binding)
      const path = join(this.directory, `${binding}.${randomBytes(16).toString('hex')}.tmp`)
      const handle = await open(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
      try {
        try { await handle.writeFile('ready'); await handle.sync() } finally { await handle.close() }
        await directory.sync()
      } finally {
        await removeTemporary(path)
      }
    })
  }

  private update(binding: string, change: (prior: PhoneGrantState | undefined) => PhoneGrantState): Promise<PhoneGrantState> {
    return this.exclusive(binding, async directory => {
      const next = record.parse(change(await this.read(binding)))
      const temporary = join(this.directory, `${binding}.${randomBytes(16).toString('hex')}.tmp`)
      const output = await open(temporary, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
      try {
        try {
          await output.writeFile(JSON.stringify(next))
          await output.sync()
        } finally {
          await output.close()
        }
        await rename(temporary, join(this.directory, `${binding}.json`))
        await directory.sync()
      } finally {
        await removeTemporary(temporary)
      }
      return next
    })
  }

  record(binding: string, deadline: number | undefined): Promise<PhoneGrantState> {
    return this.update(binding, prior => ({
      version: 2, binding,
      generation: prior?.generation ?? randomBytes(32).toString('base64url'),
      sequence: prior?.sequence ?? 0,
      ...(deadline === undefined ? {} : { deadline }),
    }))
  }

  ensure(binding: string): Promise<PhoneGrantState> {
    return this.update(binding, prior => prior ?? {
      version: 2, binding, generation: randomBytes(32).toString('base64url'), sequence: 0,
    })
  }

  consume(binding: string, generation: string, sequence: number): Promise<PhoneGrantState> {
    return this.update(binding, prior => {
      if (!prior || prior.generation !== generation || sequence <= prior.sequence) throw failure()
      return { ...prior, sequence }
    })
  }
}
