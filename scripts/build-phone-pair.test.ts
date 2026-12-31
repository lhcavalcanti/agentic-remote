import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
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
  expect(source.slice(0, 10)).toBe('#!/bin/sh\n')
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

it('reports actionable missing and old Node failures before loading any tool payload', async () => {
  const built = await buildPhonePairArtifact(join(directory, 'launcher'))
  const source = await readFile(built.path, 'utf8')
  const header = source.split(/^const phonePairPayload = /m)[0]
  const fakeNode = join(directory, 'fixture-node'), launcher = join(directory, 'fixture-launcher')
  await writeFile(launcher, header.replaceAll('/usr/bin/node', fakeNode))
  const missing = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 5000 })
  expect(missing.status).toBe(1)
  expect(missing.stderr).toMatch(/Node 22\.12.*install.*package manager/i)
  // Execute the actual generated version check against a synthetic Node process.
  await writeFile(fakeNode, `#!${process.execPath}
import { runInNewContext } from 'node:vm';
runInNewContext(process.argv[3], {
  process: { versions: { node: '20.18.0' }, stderr: process.stderr, exit: process.exit }
})
`, { mode: 0o755 })
  const old = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 5000 })
  expect(old.status).toBe(1)
  expect(old.stderr).toMatch(/Node 22\.12.*install.*package manager/i)
})

it('preserves only the untrusted sudo account suggestion in the clean launcher environment', async () => {
  const built = await buildPhonePairArtifact(join(directory, 'suggestion'))
  const header = (await readFile(built.path, 'utf8')).split(/^const phonePairPayload = /m)[0]
  const fakeNode = join(directory, 'fixture-node'), launcher = join(directory, 'fixture-launcher')
  await writeFile(fakeNode, '#!/bin/sh\n[ "$1" = "-e" ] && exit 0\nprintf "%s\\n" "${SUDO_USER-unset}" "${NODE_OPTIONS-unset}"\n', { mode: 0o755 })
  await writeFile(launcher, header.replaceAll('/usr/bin/node', fakeNode))
  const result = spawnSync('/bin/sh', [launcher], {
    env: { SUDO_USER: 'untrusted-suggestion', NODE_OPTIONS: 'synthetic-unwanted-options' }, encoding: 'utf8', timeout: 5000,
  })
  expect(result.status).toBe(0)
  expect(result.stdout).toBe('untrusted-suggestion\nunset\n')
})

it('rejects external third-party imports, dynamic chunks and assets rather than claiming a self-contained artifact', () => {
  expect(() => verifyPhonePairBundle([{ type: 'chunk', imports: ['qrcode'], dynamicImports: [], code: '' }])).toThrow()
  expect(() => verifyPhonePairBundle([{ type: 'chunk', imports: ['node:fs'], dynamicImports: ['worker.js'], code: '' }])).toThrow()
  expect(() => verifyPhonePairBundle([{ type: 'asset', source: 'extra' }])).toThrow()
  expect(() => verifyPhonePairBundle([{ type: 'chunk', imports: ['node:fs'], dynamicImports: [], code: 'require("worker-owned-library")' }])).toThrow()
})

it('ships syntactically valid owner-reviewed inline POSIX setup without executing installer commands', async () => {
  const setup = await readFile(resolve('config/phone-pair-owner-setup.sh.example'), 'utf8')
  const body = setup.match(/\/bin\/sh -euc '([\s\S]*)\n' sh [0-9a-f]{64} \\/)?.[1]
  expect(body).toBeDefined()
  for (const input of [setup, body]) {
    const syntax = spawnSync('/bin/sh', ['-n'], { input, encoding: 'utf8', timeout: 5000 })
    expect(syntax.status).toBe(0)
    expect(syntax.stderr).toBe('')
  }
})

it('matches the reproducible artifact to the actual digest pinned in the GitHub-copyable documentation', async () => {
  const built = await buildPhonePairArtifact(join(directory, 'pinned'))
  const setup = await readFile('config/phone-pair-owner-setup.sh.example', 'utf8')
  const docs = await readFile('docs/phone-login.md', 'utf8')
  expect(setup.match(/\n' sh ([0-9a-f]{64}) \\/)?.[1]).toBe(built.sha256)
  expect(docs).toContain(`\`\`\`sh\n${setup.trim()}\n\`\`\``)
  expect(setup).toContain('$HOME/.config/agentic-remote/releases/current/phone-pair/agentic-remote-phone-pair')
}, 30_000)

it('publishes the actual built root artifact with the normal immutable release assets', async () => {
  const source = join(directory, 'source'), stage = join(directory, 'stage')
  await mkdir(source); await mkdir(stage)
  for (const name of ['server', 'shared']) await mkdir(join(source, name))
  for (const name of ['package.json', 'tsconfig.json', 'tsconfig.server.json']) await writeFile(join(source, name), '{}')
  const built = await buildPhonePairArtifact(join(source, 'phone-pair'))
  const script = await readFile('bin/agentic-remote', 'utf8')
  const copy = script.match(/^    cp -a \\\n[\s\S]+?      "\$staging_dir\/"$/m)?.[0]
  expect(copy).toBeDefined()
  const result = spawnSync('/bin/bash', ['-euc', copy!], {
    env: { PATH: '/usr/bin:/bin', REPO_ROOT: source, staging_dir: stage }, encoding: 'utf8', timeout: 5000,
  })
  expect(result.status).toBe(0)
  expect(await readFile(join(stage, 'phone-pair', 'agentic-remote-phone-pair'))).toEqual(await readFile(built.path))
  const manifest = JSON.parse(await readFile('package.json', 'utf8'))
  expect(manifest.scripts.build).toContain(manifest.scripts['build:phone-pair'])
}, 30_000)
