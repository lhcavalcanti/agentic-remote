import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdir, readFile, rm, symlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { buildPhonePairArtifact, verifyPhonePairBundle } from './build-phone-pair.js'

let directory: string
beforeEach(async () => {
  directory = resolve(`.phone-pair-build-test-${randomBytes(8).toString('hex')}`)
  await mkdir(directory, { mode: 0o700 })
})
afterEach(async () => { await rm(directory, { recursive: true, force: true }) })

it('produces a reproducible single-file root tool with builtin-only bootstrap and deferred dependency initialization', async () => {
  const first = await buildPhonePairArtifact(join(directory, 'first'))
  const second = await buildPhonePairArtifact(join(directory, 'second'))
  const bytes = await readFile(first.path)
  expect(first.sha256).toBe(createHash('sha256').update(bytes).digest('hex'))
  expect(second.sha256).toBe(first.sha256)
  expect(await readFile(second.path)).toEqual(bytes)
  const source = bytes.toString('utf8')
  expect(source).toMatch(/^#!\/usr\/bin\/env -S -i PATH=\/usr\/sbin:\/usr\/bin:\/sbin:\/bin \/usr\/bin\/node\n/)
  const match = /^const phonePairPayload = "([A-Za-z0-9+/=]+)";$/m.exec(source)
  expect(match).not.toBeNull()
  const payload = Buffer.from(match![1], 'base64').toString('utf8')
  expect(payload).toContain('runPhoneEnrollmentCommand')
  let library: Record<string, unknown>
  try { library = await import(/* @vite-ignore */ `data:text/javascript;base64,${match![1]}`) as Record<string, unknown> } catch (error) {
    throw new Error(`Bundled payload initialization failed: ${String((error as Error).message).slice(0, 160)}`)
  }
  expect(typeof library.runPhoneEnrollmentCommand).toBe('function')
  const rendered = await (library.renderPhoneEnrollmentQr as (text: string) => Promise<string>)('synthetic packaged QR')
  expect(rendered).toMatch(/[▀▄█]/)
  expect(payload).not.toContain(process.cwd())
  expect(source.replace(match![0], '')).not.toContain('QRCode')
  const result = spawnSync(process.execPath, [first.path, '--help'], { env: {}, encoding: 'utf8', timeout: 10_000 })
  expect(result.status).toBe(1)
  expect(result.stderr).toMatch(/root|Linux/)
  expect(result.stdout).toBe('')
  const alias = join(directory, 'symlink-entry')
  await symlink(first.path, alias)
  const aliased = spawnSync(process.execPath, [alias, '--help'], { env: {}, encoding: 'utf8', timeout: 10_000 })
  expect(aliased.status).toBe(1)
  expect(aliased.stderr).toMatch(/root|Linux|symlink/)
  expect(aliased.stdout).toBe('')
}, 30_000)

it('rejects external third-party imports, dynamic chunks and assets rather than claiming a self-contained artifact', () => {
  expect(() => verifyPhonePairBundle([{ type: 'chunk', imports: ['qrcode'], dynamicImports: [], code: '' }])).toThrow()
  expect(() => verifyPhonePairBundle([{ type: 'chunk', imports: ['node:fs'], dynamicImports: ['worker.js'], code: '' }])).toThrow()
  expect(() => verifyPhonePairBundle([{ type: 'asset', source: 'extra' }])).toThrow()
  expect(() => verifyPhonePairBundle([{ type: 'chunk', imports: ['node:fs'], dynamicImports: [], code: 'require("worker-owned-library")' }])).toThrow()
})

it('ships syntactically valid owner-reviewed inline POSIX setup without executing installer commands', async () => {
  const setup = await readFile(resolve('config/phone-pair-owner-setup.sh.example'), 'utf8')
  const body = setup.split("<<'PHONE_PAIR_OWNER'\n")[1].split('\nPHONE_PAIR_OWNER')[0]
  for (const input of [setup, body]) {
    const syntax = spawnSync('/bin/sh', ['-n'], { input, encoding: 'utf8', timeout: 5000 })
    expect(syntax.status).toBe(0)
    expect(syntax.stderr).toBe('')
  }
})
