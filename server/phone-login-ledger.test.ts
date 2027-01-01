import { mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PhoneGrantLedger } from './phone-login-ledger.js'

const binding = 'a'.repeat(64)
let directory: string
beforeEach(async () => { directory = await mkdtemp(join(tmpdir(), 'phone-grant-ledger-')) })
afterEach(async () => { await rm(directory, { recursive: true, force: true }) })

describe('restrictive phone grant ledger', () => {
  it.runIf(process.platform === 'darwin')('records while an unrelated listener occupies the old fixture guard port', async () => {
    const metadata = await stat(directory, { bigint: true })
    const identity = createHash('sha256').update(`${metadata.dev}:${metadata.ino}:${binding}`).digest('hex')
    const port = 32768 + parseInt(identity.slice(0, 8), 16) % 28232
    const blocker = createServer(socket => socket.destroy())
    await new Promise<void>((resolve, reject) => {
      blocker.once('error', error => (error as NodeJS.ErrnoException).code === 'EADDRINUSE' ? resolve() : reject(error))
      blocker.once('listening', resolve)
      blocker.listen({ host: '127.0.0.1', port, exclusive: true })
    })
    try {
      const expires = Date.now() + 60_000
      const ledger = new PhoneGrantLedger(directory)
      await expect(ledger.record(binding, expires)).resolves.toMatchObject({ deadline: expires, sequence: 0 })
      expect((await ledger.snapshot(binding))?.deadline).toBe(expires)
    } finally {
      if (blocker.listening) await new Promise<void>((resolve, reject) => blocker.close(error => error ? reject(error) : resolve()))
    }
  })

  it.runIf(process.platform === 'darwin')('waits for a contending recovery guard before recovering a dead owner', async () => {
    const metadata = await stat(directory, { bigint: true })
    const identity = createHash('sha256').update(`${metadata.dev}:${metadata.ino}:${binding}`).digest('hex')
    const blocker = createServer(socket => socket.destroy())
    await new Promise<void>((resolve, reject) => {
      blocker.once('error', reject)
      blocker.once('listening', resolve)
      blocker.listen({ host: '127.0.0.1', port: 32768 + parseInt(identity.slice(0, 8), 16) % 28232, exclusive: true })
    })
    await writeFile(join(directory, `${binding}.lock`), JSON.stringify({ version: 2, pid: 2147483647 }), { mode: 0o600 })
    const released = new Promise<void>((resolve, reject) => {
      setTimeout(() => blocker.close(error => error ? reject(error) : resolve()), 100)
    })
    try {
      const ledger = new PhoneGrantLedger(directory)
      await expect(ledger.assertReady(binding)).resolves.toBeUndefined()
      expect(await ledger.snapshot(binding)).toBeUndefined()
    } finally {
      await released
    }
  })

  it.runIf(process.platform === 'linux')('serializes independent writers rather than refusing a busy kernel guard', async () => {
    const first = new PhoneGrantLedger(directory), second = new PhoneGrantLedger(directory)
    const entries = await Promise.all([first.record(binding, undefined), second.record(binding, undefined)])
    expect(entries[0]).toEqual(entries[1])
    expect(await first.snapshot(binding)).toEqual(entries[1])
  })

  it('keeps a provider deadline and spent sequence through a hub restart', async () => {
    const ledger = new PhoneGrantLedger(directory)
    const entry = await ledger.record(binding, Date.now() + 60_000)
    await ledger.consume(binding, entry.generation, 4)
    const restarted = new PhoneGrantLedger(directory)
    expect(await restarted.snapshot(binding)).toEqual({ ...entry, sequence: 4 })
    await expect(restarted.consume(binding, entry.generation, 4)).rejects.toThrow('Phone grant state unavailable')
    await expect(restarted.consume(binding, entry.generation, 3)).rejects.toThrow('Phone grant state unavailable')
    expect((await restarted.consume(binding, entry.generation, 5)).sequence).toBe(5)
  })

  it('changes generation after state loss so captured browser requests cannot be replayed', async () => {
    const ledger = new PhoneGrantLedger(directory)
    const entry = await ledger.record(binding, Date.now() + 60_000)
    await ledger.consume(binding, entry.generation, 1)
    await rm(join(directory, `${binding}.json`))
    expect(await ledger.snapshot(binding)).toBeUndefined()
    const replacement = await ledger.record(binding, Date.now() + 60_000)
    expect(replacement.generation).not.toBe(entry.generation)
    await expect(ledger.consume(binding, entry.generation, 2)).rejects.toThrow('Phone grant state unavailable')
  })

  it('does not reset replay state when a later legacy mint has an unknown deadline', async () => {
    const ledger = new PhoneGrantLedger(directory)
    const first = await ledger.record(binding, Date.now() + 60_000)
    await ledger.consume(binding, first.generation, 7)
    const updated = await ledger.record(binding, undefined)
    expect(updated).toEqual({ version: 2, binding, generation: first.generation, sequence: 7 })
  })

  it('rejects cross-device state, corruption and nonfinite deadlines without overwriting them', async () => {
    const ledger = new PhoneGrantLedger(directory)
    await expect(ledger.record(binding, Infinity)).rejects.toThrow('Phone grant state unavailable')
    const path = join(directory, `${binding}.json`)
    const corrupt = '{"version":2,"binding":"wrong"}'
    await writeFile(path, corrupt, { mode: 0o600 })
    await expect(ledger.snapshot(binding)).rejects.toThrow('Phone grant state unavailable')
    await expect(ledger.record(binding, Date.now() + 60_000)).rejects.toThrow('Phone grant state unavailable')
    expect(await readFile(path, 'utf8')).toBe(corrupt)
  })

  it('never follows a substituted ledger symlink', async () => {
    const ledger = new PhoneGrantLedger(directory)
    const victim = join(directory, 'victim')
    await writeFile(victim, 'untouched', { mode: 0o600 })
    await symlink(victim, join(directory, `${binding}.json`))
    await expect(ledger.record(binding, Date.now() + 60_000)).rejects.toThrow('Phone grant state unavailable')
    expect(await readFile(victim, 'utf8')).toBe('untouched')
  })

  it('serializes a device sequence and rejects a simultaneous duplicate before a second mint', async () => {
    const ledger = new PhoneGrantLedger(directory)
    const entry = await ledger.record(binding, undefined)
    const results = await Promise.allSettled([
      ledger.consume(binding, entry.generation, 1), ledger.consume(binding, entry.generation, 1),
    ])
    expect(results.map(result => result.status)).toEqual(['fulfilled', 'rejected'])
    expect((await ledger.snapshot(binding))?.sequence).toBe(1)
  })

  it('recovers a dead owner without resetting its spent sequence', async () => {
    const ledger = new PhoneGrantLedger(directory)
    const entry = await ledger.record(binding, Date.now() + 60_000)
    await ledger.consume(binding, entry.generation, 4)
    await writeFile(join(directory, `${binding}.lock`), JSON.stringify({ version: 2, pid: 2147483647 }), { mode: 0o600 })
    await expect(new PhoneGrantLedger(directory).consume(binding, entry.generation, 5))
      .resolves.toEqual({ ...entry, sequence: 5 })
  })

  it('refuses a live or unidentified lock before mint readiness and preserves it', async () => {
    const ledger = new PhoneGrantLedger(directory)
    const path = join(directory, `${binding}.lock`)
    for (const bytes of [JSON.stringify({ version: 2, pid: process.pid }), ...(process.platform === 'linux' ? [] : [''])]) {
      await writeFile(path, bytes, { mode: 0o600 })
      await expect(ledger.assertReady(binding)).rejects.toThrow('Phone grant state unavailable')
      expect(await readFile(path, 'utf8')).toBe(bytes)
    }
  })

  it.runIf(process.platform === 'linux')('recovers a crash before writing the lock owner without resetting its spent sequence', async () => {
    const ledger = new PhoneGrantLedger(directory)
    const entry = await ledger.record(binding, Date.now() + 60_000)
    await ledger.consume(binding, entry.generation, 4)
    await writeFile(join(directory, `${binding}.lock`), '', { mode: 0o600 })
    await expect(new PhoneGrantLedger(directory).consume(binding, entry.generation, 5))
      .resolves.toEqual({ ...entry, sequence: 5 })
  })
  it('checks corrupt state and writable storage without creating or changing a grant record', async () => {
    const ledger = new PhoneGrantLedger(directory)
    await ledger.assertReady(binding)
    await expect(readFile(join(directory, `${binding}.json`))).rejects.toMatchObject({ code: 'ENOENT' })
    const entry = await ledger.record(binding, Date.now() + 60_000)
    await ledger.assertReady(binding)
    expect(await ledger.snapshot(binding)).toEqual(entry)
    await writeFile(join(directory, `${binding}.json`), 'corrupt', { mode: 0o600 })
    await expect(ledger.assertReady(binding)).rejects.toThrow('Phone grant state unavailable')
  })

  it('does not create replay storage while a GET reads an unknown device state', async () => {
    const absent = join(directory, 'not-created')
    expect(await new PhoneGrantLedger(absent).snapshot(binding)).toBeUndefined()
    await expect(readFile(absent)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('serializes independent writers so only one accepts a duplicate sequence', async () => {
    const first = new PhoneGrantLedger(directory)
    const entry = await first.record(binding, undefined)
    const results = await Promise.allSettled([
      first.consume(binding, entry.generation, 1),
      new PhoneGrantLedger(directory).consume(binding, entry.generation, 1),
    ])
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    expect((await first.snapshot(binding))?.sequence).toBe(1)
  })
})
