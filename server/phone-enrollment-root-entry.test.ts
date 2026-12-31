import { createHash, randomBytes } from 'node:crypto'
import type { PathLike } from 'node:fs'
import * as fs from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  loadRootPhonePairPayload, requireRootPhonePairApproval, resolveRootPhonePairHub,
  verifyReviewedRootPhonePairArtifact, verifyRootPhonePairArtifact,
} from './phone-enrollment-root-entry.js'

vi.mock('node:os', () => ({ platform: () => 'linux' }))
vi.mock('node:fs/promises', async original => ({ ...await original<typeof fs>() }))
let directory: string, tool: string, node: string, profile: string, accounts: string
const realOpen = fs.open, realLstat = fs.lstat
const savedExecPath = process.execPath, savedExecArgv = process.execArgv
const payload = 'globalThis.__phonePairFixture = true; export const fixture = "trusted-lazy-payload"'
const artifact = `const phonePairPayload = "${Buffer.from(payload).toString('base64')}";\n`
const expected = createHash('sha256').update(artifact).digest('hex')

beforeEach(async () => {
  directory = resolve(`.phone-pair-root-test-${randomBytes(8).toString('hex')}`)
  await fs.mkdir(directory, { mode: 0o700 })
  tool = join(directory, 'agentic-remote-phone-pair')
  node = join(directory, 'node')
  profile = join(directory, 'operator.json')
  accounts = join(directory, 'passwd')
  await fs.writeFile(tool, artifact, { mode: 0o555 })
  await fs.writeFile(node, 'synthetic node binary; never executed', { mode: 0o555 })
  await fs.writeFile(profile, JSON.stringify({ version: 1, issuerUid: 1234 }), { mode: 0o600 })
  await fs.writeFile(accounts, 'root:x:0:0:root:/root:/bin/sh\nhub:x:1234:2345:Hub:/home/hub:/bin/sh\n', { mode: 0o644 })
  Object.defineProperty(process, 'execPath', { value: node })
  Object.defineProperty(process, 'execArgv', { value: [] })
  vi.spyOn(process, 'getuid').mockReturnValue(0)
  vi.spyOn(process, 'geteuid').mockReturnValue(0)
  vi.stubEnv('NODE_OPTIONS', '')
  vi.stubEnv('NODE_PATH', '')
  const owner = (path: string) => path.includes('worker-owned') ? 1234 : 0
  vi.spyOn(fs, 'lstat').mockImplementation((async (path: PathLike) =>
    Object.assign(await realLstat(path), { uid: owner(String(path)) })) as typeof fs.lstat)
  vi.spyOn(fs, 'open').mockImplementation((async (path: PathLike, flags: string | number, mode?: number) => {
    const handle = await realOpen(path, flags, mode), stat = handle.stat.bind(handle)
    vi.spyOn(handle, 'stat').mockImplementation((async () =>
      Object.assign(await stat(), { uid: owner(String(path)) })) as typeof handle.stat)
    return handle
  }) as typeof fs.open)
  ;(globalThis as Record<string, unknown>).__phonePairFixture = false
})
afterEach(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  Object.defineProperty(process, 'execPath', { value: savedExecPath })
  Object.defineProperty(process, 'execArgv', { value: savedExecArgv })
  delete (globalThis as Record<string, unknown>).__phonePairFixture
  await fs.rm(directory, { recursive: true, force: true })
})

describe('trusted builtin-only root entry', () => {
  it('checks trusted physical code before initializing a self-contained payload', async () => {
    const approval = await verifyRootPhonePairArtifact(tool)
    expect(approval.sha256).toBe(expected)
    expect((globalThis as Record<string, unknown>).__phonePairFixture).toBe(false)
    const loaded = await loadRootPhonePairPayload(tool)
    expect(loaded.module.fixture).toBe('trusted-lazy-payload')
    expect((globalThis as Record<string, unknown>).__phonePairFixture).toBe(true)
    await requireRootPhonePairApproval(loaded.approval, `data:text/javascript;base64,${Buffer.from(payload).toString('base64')}`)
    await expect(requireRootPhonePairApproval(loaded.approval, 'file:///worker-owned/command.ts')).rejects.toThrow()
  })

  it.each(['worker-file', 'worker-parent', 'group-writable-file', 'group-writable-parent', 'symlink', 'hardlink', 'parent-symlink', 'tsx-entry'])(
    'rejects %s without initializing any payload', async kind => {
      let path = tool
      if (kind === 'worker-file') {
        path = join(directory, 'worker-owned-tool')
        await fs.copyFile(tool, path)
      } else if (kind === 'worker-parent') {
        const parent = join(directory, 'worker-owned-parent')
        await fs.mkdir(parent, { mode: 0o700 })
        path = join(parent, 'tool')
        await fs.copyFile(tool, path)
      } else if (kind === 'group-writable-file') await fs.chmod(tool, 0o775)
      else if (kind === 'group-writable-parent') await fs.chmod(directory, 0o775)
      else if (kind === 'symlink') {
        path = join(directory, 'alias')
        await fs.symlink(tool, path)
      } else if (kind === 'hardlink') await fs.link(tool, join(directory, 'other-link'))
      else if (kind === 'parent-symlink') {
        await fs.symlink(directory, join(directory, 'alias-parent'))
        path = join(directory, 'alias-parent', 'agentic-remote-phone-pair')
      } else {
        path = join(directory, 'entry.ts')
        await fs.copyFile(tool, path)
      }
      await expect(loadRootPhonePairPayload(path)).rejects.toThrow()
      expect((globalThis as Record<string, unknown>).__phonePairFixture).toBe(false)
    })

  it('refuses non-root identities and preloaded/worker Node execution', async () => {
    vi.spyOn(process, 'getuid').mockReturnValue(1234)
    await expect(loadRootPhonePairPayload(tool)).rejects.toThrow(/root/i)
    vi.spyOn(process, 'getuid').mockReturnValue(0)
    Object.defineProperty(process, 'execArgv', { value: ['--import', 'tsx'] })
    await expect(loadRootPhonePairPayload(tool)).rejects.toThrow(/preload|argument/i)
    Object.defineProperty(process, 'execArgv', { value: [] })
    vi.stubEnv('NODE_OPTIONS', '--import /worker-owned/preload.js')
    await expect(loadRootPhonePairPayload(tool)).rejects.toThrow(/preload|environment/i)
    vi.stubEnv('NODE_OPTIONS', '')
    await fs.chmod(node, 0o775)
    await expect(loadRootPhonePairPayload(tool)).rejects.toThrow()
    expect((globalThis as Record<string, unknown>).__phonePairFixture).toBe(false)
  })

  it('rejects an entry substituted between lstat and open', async () => {
    const open = vi.mocked(fs.open).getMockImplementation()!
    let changed = false
    vi.spyOn(fs, 'open').mockImplementation((async (...args: Parameters<typeof fs.open>) => {
      if (String(args[0]) === tool && !changed) {
        changed = true
        await fs.rename(tool, join(directory, 'prior'))
        await fs.writeFile(tool, artifact, { mode: 0o555 })
      }
      return open(...args)
    }) as typeof fs.open)
    await expect(loadRootPhonePairPayload(tool)).rejects.toThrow(/changed|substitut/i)
    expect((globalThis as Record<string, unknown>).__phonePairFixture).toBe(false)
  })

  it('hashes the root-private COPY against the independent reviewed hash and never executes mismatches', async () => {
    const source = join(directory, 'worker-owned-source')
    await fs.writeFile(source, artifact)
    const copy = join(directory, 'root-copy')
    await fs.copyFile(source, copy)
    await fs.chmod(copy, 0o500)
    await fs.writeFile(source, 'source substituted after copy')
    expect((await verifyReviewedRootPhonePairArtifact(copy, expected)).sha256).toBe(expected)
    await expect(verifyReviewedRootPhonePairArtifact(copy, 'a'.repeat(64))).rejects.toThrow(/hash.*mismatch/i)
    await fs.chmod(copy, 0o600)
    await fs.writeFile(copy, 'root copy no longer matches review')
    await expect(verifyReviewedRootPhonePairArtifact(copy, expected)).rejects.toThrow(/hash.*mismatch/i)
    expect((globalThis as Record<string, unknown>).__phonePairFixture).toBe(false)
  })

  it('pins approval to the same artifact bytes and payload', async () => {
    const loaded = await loadRootPhonePairPayload(tool)
    await fs.chmod(tool, 0o600)
    await fs.writeFile(tool, artifact + '// replacement\n')
    await expect(requireRootPhonePairApproval(loaded.approval, `data:text/javascript;base64,${Buffer.from(payload).toString('base64')}`)).rejects.toThrow(/changed/i)
  })
})

describe('root-trusted operator identity', () => {
  it('derives non-root hub UID and primary GID without reading any live account database', async () => {
    expect(await resolveRootPhonePairHub({ operatorConfigPath: profile, accountDatabasePath: accounts }))
      .toEqual({ hubUid: 1234, hubGid: 2345 })
    expect(await resolveRootPhonePairHub({ hubUid: 3456, hubGid: 4567 }))
      .toEqual({ hubUid: 3456, hubGid: 4567 })
    expect(await resolveRootPhonePairHub({ hubUid: 1234, accountDatabasePath: accounts }))
      .toEqual({ hubUid: 1234, hubGid: 2345 })
  })

  it.each(['root-uid', 'root-gid', 'duplicate-uid', 'worker-profile', 'writable-db', 'symlink-db', 'unknown-profile-field'])(
    'fails closed on %s', async kind => {
      let operatorConfigPath = profile
      if (kind === 'root-uid') await fs.writeFile(profile, JSON.stringify({ version: 1, issuerUid: 0 }))
      else if (kind === 'root-gid') await fs.writeFile(accounts, 'hub:x:1234:0:Hub:/home/hub:/bin/sh\n')
      else if (kind === 'duplicate-uid') await fs.appendFile(accounts, 'other:x:1234:2345:Other:/home/other:/bin/sh\n')
      else if (kind === 'worker-profile') {
        operatorConfigPath = join(directory, 'worker-owned-profile')
        await fs.copyFile(profile, operatorConfigPath)
      } else if (kind === 'writable-db') await fs.chmod(accounts, 0o664)
      else if (kind === 'symlink-db') {
        await fs.rename(accounts, join(directory, 'real-passwd'))
        await fs.symlink(join(directory, 'real-passwd'), accounts)
      } else await fs.writeFile(profile, JSON.stringify({ version: 1, issuerUid: 1234, issuerCredential: 'must not be copied' }))
      await expect(resolveRootPhonePairHub({ operatorConfigPath, accountDatabasePath: accounts })).rejects.toThrow()
    })
})
