import { createHash, randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import type { PathLike } from 'node:fs'
import * as fs from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  loadRootPhonePairPayload, requireRootPhonePairApproval, resolveRootPhonePairHub,
  verifyReviewedRootPhonePairArtifact, verifyRootPhonePairArtifact,
  verifyRootSystemExecutable,
  phonePairFailureMessage,
} from './phone-enrollment-root-entry.js'

vi.mock('node:os', () => ({ platform: () => 'linux' }))
vi.mock('node:fs/promises', async original => ({ ...await original<typeof fs>() }))
vi.mock('node:child_process', () => ({ execFile: vi.fn() }))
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
  const syntheticSystemPath = (path: PathLike) =>
    ['/usr/bin/node', '/usr/bin/getent', '/usr/bin/env', '/bin/sh'].includes(String(path)) ? node :
      ['/usr', '/usr/bin', '/bin'].includes(String(path)) ? directory : path
  // Keep real fixture modes, but isolate external writable checkout ancestors.
  const modeFor = (path: PathLike, mode: number) => String(syntheticSystemPath(path)) === directory || String(syntheticSystemPath(path)).startsWith(`${directory}/`) ? mode : mode & ~0o022
  vi.spyOn(fs, 'lstat').mockImplementation((async (path: PathLike) => {
    const stat = await realLstat(syntheticSystemPath(path))
    return Object.assign(stat, { uid: owner(String(path)), mode: modeFor(path, stat.mode) })
  }) as typeof fs.lstat)
  vi.spyOn(fs, 'open').mockImplementation((async (path: PathLike, flags: string | number, mode?: number) => {
    const handle = await realOpen(syntheticSystemPath(path), flags, mode), stat = handle.stat.bind(handle)
    vi.spyOn(handle, 'stat').mockImplementation((async () => {
      const result = await stat()
      return Object.assign(result, { uid: owner(String(path)), mode: modeFor(path, result.mode) })
    }) as typeof handle.stat)
    return handle
  }) as typeof fs.open)
  vi.mocked(execFile).mockImplementation(((path: string, args: string[], _options: unknown, callback: Function) => {
    if (path !== '/usr/bin/getent' || JSON.stringify(args.slice(0, 4)) !== '["-s","files","--","passwd"]') {
      throw new Error('Only the pinned files-only account lookup is allowed')
    }
    void fs.readFile(accounts, 'utf8').then(database => {
      const lines = database.split('\n').filter(line => line.split(':')[0] === args[4])
      callback(lines.length ? null : new Error('missing account'), `${lines.join('\n')}\n`, '')
    })
  }) as unknown as typeof execFile)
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

it.each(['/usr/bin/env', '/bin/sh'])('refuses unsafe bootstrap executable %s before loading dependencies', async binary => {
  const stat = vi.mocked(fs.lstat).getMockImplementation()!
  vi.spyOn(fs, 'lstat').mockImplementation((async path => {
    const found = await stat(path)
    return String(path) === binary ? Object.assign(found, { mode: Number(found.mode) | 0o020 }) : found
  }) as typeof fs.lstat)
  await expect(loadRootPhonePairPayload(tool)).rejects.toThrow(/writable|protected|unsafe/i)
  expect((globalThis as Record<string, unknown>).__phonePairFixture).toBe(false)
})

it('does not disclose unexpected failure payloads in the root terminal', () => {
  expect(phonePairFailureMessage(new Error('synthetic-sensitive-failure'))).not.toContain('synthetic-sensitive-failure')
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
  it('creates a missing private profile on the first trusted run and preserves it on later runs', async () => {
    await fs.unlink(profile)
    expect(await resolveRootPhonePairHub({
      operatorConfigPath: profile, accountDatabasePath: accounts, isTTY: true, askServiceAccount: async () => 'hub',
    })).toEqual({ hubUid: 1234, hubGid: 2345 })
    expect(await fs.readFile(profile, 'utf8')).toBe('{"version":1,"issuerUid":1234}\n')
    expect((await fs.stat(profile)).mode & 0o777).toBe(0o600)
    const bytes = await fs.readFile(profile)
    await resolveRootPhonePairHub({
      operatorConfigPath: profile, accountDatabasePath: accounts, isTTY: true,
      askServiceAccount: async () => { throw new Error('must not ask again') },
    })
    expect(await fs.readFile(profile)).toEqual(bytes)
    expect((await fs.readdir(directory)).filter(name => name.includes('.setup-'))).toEqual([])
  })

  it.each(['root', 'unknown', 'duplicate', 'interrupted', 'rename-failure', 'locked', 'unsafe-parent'])(
    'does not publish first-run identity on %s', async kind => {
      await fs.unlink(profile)
      if (kind === 'duplicate') await fs.appendFile(accounts, 'other:x:1234:2345:Other:/home/other:/bin/sh\n')
      if (kind === 'rename-failure') vi.spyOn(fs, 'rename').mockRejectedValue(new Error('synthetic atomic failure'))
      if (kind === 'locked') await fs.writeFile(`${profile}.setup-lock`, 'existing owner lock', { mode: 0o600 })
      if (kind === 'unsafe-parent') await fs.chmod(directory, 0o775)
      await expect(resolveRootPhonePairHub({
        operatorConfigPath: profile, accountDatabasePath: accounts, isTTY: true,
        askServiceAccount: async () => {
          if (kind === 'interrupted') throw new Error('synthetic interruption')
          return kind === 'root' ? 'root' : kind === 'unknown' ? 'absent' : 'hub'
        },
      })).rejects.toThrow()
      await expect(fs.readFile(profile)).rejects.toMatchObject({ code: 'ENOENT' })
      if (kind === 'locked') expect(await fs.readFile(`${profile}.setup-lock`, 'utf8')).toBe('existing owner lock')
      else expect((await fs.readdir(directory)).filter(name => name.includes('.setup-'))).toEqual([])
    })

  it('never asks or writes first-run identity without a root TTY', async () => {
    await fs.unlink(profile)
    await expect(resolveRootPhonePairHub({
      operatorConfigPath: profile, accountDatabasePath: accounts, isTTY: false,
      askServiceAccount: async () => { throw new Error('must not prompt') },
    })).rejects.toThrow(/terminal|TTY/i)
    await expect(fs.readFile(profile)).rejects.toMatchObject({ code: 'ENOENT' })
    expect((await fs.readdir(directory)).filter(name => name.includes('.setup-'))).toEqual([])
  })

  it('refuses a getent response not exactly matching the requested local account', async () => {
    await fs.unlink(profile)
    vi.mocked(execFile).mockImplementation(((_path: string, _args: string[], _options: unknown, callback: Function) => {
      callback(null, 'other:x:1234:2345:Hub:/home/hub:/bin/sh\n', '')
    }) as unknown as typeof execFile)
    await expect(resolveRootPhonePairHub({
      operatorConfigPath: profile, accountDatabasePath: accounts, isTTY: true, askServiceAccount: async () => 'hub',
    })).rejects.toThrow(/account|match/i)
    await expect(fs.readFile(profile)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('gives an actionable repair before loading dependencies on old Node', async () => {
    const version = process.versions.node
    Object.defineProperty(process.versions, 'node', { value: '20.18.0', configurable: true })
    try {
      await expect(loadRootPhonePairPayload(tool)).rejects.toThrow(/install.*\/usr\/bin\/node.*package manager/i)
      expect((globalThis as Record<string, unknown>).__phonePairFixture).toBe(false)
    } finally { Object.defineProperty(process.versions, 'node', { value: version, configurable: true }) }
  })

  describe('trusted system executable aliases', () => {
    it('accepts protected system programs with 116 real hardlinks, including symlink aliases', async () => {
      await fs.chmod(node, 0o755)
      await Promise.all(Array.from({ length: 115 }, (_, index) => fs.link(node, join(directory, `system-hardlink-${index}`))))
      const env = join(directory, 'env')
      await fs.symlink('node', env)
      for (const path of [node, env, '/usr/bin/env', '/bin/sh', '/usr/bin/node', '/usr/bin/getent']) {
        expect((await verifyRootSystemExecutable(path)).stat.nlink).toBe(116)
      }
    })

    it.each(['tool', 'settings'])('still refuses 116 hardlinks for its own %s', async kind => {
      const path = kind === 'tool' ? tool : profile
      await Promise.all(Array.from({ length: 115 }, (_, index) => fs.link(path, join(directory, `own-hardlink-${index}`))))
      expect((await fs.lstat(path)).nlink).toBe(116)
      await expect(kind === 'tool' ? verifyRootPhonePairArtifact(path) :
        resolveRootPhonePairHub({ operatorConfigPath: path, accountDatabasePath: accounts })).rejects.toThrow(/hardlinks/i)
    })

    it.each([
      ['owner', /root-owned/i], ['writable', /group.*writ/i],
      ['not-executable', /not executable/i], ['directory', /regular file/i],
      ['symlink-owner', /root-owned.*symlink|symlink.*root-owned/i],
    ])('names the actual path and reason on %s without disclosing file contents', async (kind, reason) => {
      const path = join(directory, kind === 'owner' || kind === 'symlink-owner' ? `worker-owned-${kind}` : `unsafe-${kind}`)
      if (kind === 'directory') await fs.mkdir(path, { mode: 0o755 })
      else if (kind === 'symlink-owner') await fs.symlink('node', path)
      else {
        await fs.writeFile(path, 'PRIVATE_FIXTURE_CONTENT_NOT_A_DIAGNOSTIC', { mode: 0o755 })
        if (kind === 'writable') await fs.chmod(path, 0o775)
        if (kind === 'not-executable') await fs.chmod(path, 0o644)
      }
      const error = await verifyRootSystemExecutable(path).catch(error => error as Error)
      expect(error).toBeInstanceOf(Error)
      expect((error as Error).message).toContain(path)
      expect((error as Error).message).toMatch(reason as RegExp)
      expect((error as Error).message).not.toContain('PRIVATE_FIXTURE_CONTENT_NOT_A_DIAGNOSTIC')
    })

    it('permits unrelated root-owned entries to change protected directory timestamps during verification', async () => {
      const original = vi.mocked(fs.open).getMockImplementation()!
      vi.spyOn(fs, 'open').mockImplementation((async (path: PathLike, flags: string | number, mode?: number) => {
        if (String(path) === directory) {
          await new Promise(resolve => setTimeout(resolve, 5))
          await fs.writeFile(join(directory, 'root-owned-concurrent-entry'), 'synthetic root publication', { mode: 0o600 })
        }
        return original(path, flags, mode)
      }) as typeof fs.open)
      expect((await verifyRootSystemExecutable(node)).path).toBe(node)
    })

    it('accepts root-protected relative and directory symlinks for OS executables only', async () => {
      const bin = join(directory, 'system-bin'), alias = join(directory, 'system-alias')
      await fs.mkdir(bin, { mode: 0o755 })
      await fs.writeFile(join(bin, 'real-node'), 'synthetic OS executable', { mode: 0o755 })
      await fs.symlink('real-node', join(bin, 'node'))
      await fs.symlink('system-bin', alias)
      expect((await verifyRootSystemExecutable(join(alias, 'node'))).path).toBe(join(bin, 'real-node'))
      await expect(verifyRootPhonePairArtifact(join(alias, 'node'))).rejects.toThrow()
    })

    it.each(['worker-link', 'writable-parent', 'writable-target', 'cycle', 'substitution'])(
      'rejects unsafe system resolution on %s', async kind => {
        const bin = join(directory, 'system-bin')
        await fs.mkdir(bin, { mode: 0o755 })
        const target = join(bin, 'executable'), link = join(bin, kind === 'worker-link' ? 'worker-owned-link' : 'link')
        await fs.writeFile(target, 'synthetic', { mode: 0o755 })
        await fs.symlink(kind === 'cycle' ? 'link' : 'executable', link)
        if (kind === 'writable-parent') await fs.chmod(bin, 0o775)
        if (kind === 'writable-target') await fs.chmod(target, 0o777)
        if (kind === 'substitution') {
          const readlink = fs.readlink
          vi.spyOn(fs, 'readlink').mockImplementation((async (path: PathLike) => {
            const result = await readlink(path)
            if (String(path) === link) { await fs.unlink(link); await fs.symlink('executable', link) }
            return result
          }) as typeof fs.readlink)
        }
        await expect(verifyRootSystemExecutable(link)).rejects.toThrow()
      })
  })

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
