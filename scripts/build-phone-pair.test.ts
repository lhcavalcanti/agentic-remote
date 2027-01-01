import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdir, readFile, rm, symlink, writeFile, access, link, chmod, lstat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { buildPhonePairArtifact, verifyPhonePairBundle, phonePairNodeTrustShell } from './build-phone-pair.js'

let directory: string
beforeEach(async () => {
  directory = resolve(`.phone-pair-build-test-${randomBytes(8).toString('hex')}`)
  await mkdir(directory, { mode: 0o700 })
})
afterEach(async () => { await rm(directory, { recursive: true, force: true }) })

async function shellFixture(header: string, nodePath: string, unsafe?: { path: string; kind: 'owner' | 'writable' }, realOwners = false) {
  const stat = join(directory, 'fixture-stat'), launcher = join(directory, 'fixture-launcher')
  // Only filesystem ownership/mode boundaries are synthetic. Actual generated
  // shell resolves real fixture links; the Node stand-in records any invocation.
  await writeFile(stat, `#!${process.execPath}
import { lstatSync } from 'node:fs';
const p=process.argv.at(-1), s=lstatSync(p), unsafe=${JSON.stringify(unsafe ?? null)};
const uid=unsafe?.path===p&&unsafe.kind==='owner'?1000:${realOwners ? 's.uid' : '0'};
const inside=p===${JSON.stringify(directory)}||p.startsWith(${JSON.stringify(`${directory}/`)});
const protectedMode=${realOwners ? 's.mode' : 'inside ? s.mode : s.mode & ~18'};
const mode=unsafe?.path===p&&unsafe.kind==='writable'?protectedMode|16:protectedMode;
console.log(process.argv[3]==='%d:%i'?s.dev+':'+s.ino:uid+' '+mode.toString(16)+' '+s.dev+':'+s.ino);
`, { mode: 0o755 })
  await writeFile(launcher, header.replaceAll('/usr/bin/node', nodePath)
    .replaceAll('usr/bin/node', nodePath.slice(1)).replaceAll('/usr/bin/stat', stat))
  return launcher
}

it.each(['home-folder', 'intermediate-link', 'writable-parent'] as const)('generated shell refuses %s before invoking Node', async kind => {
  const built = await buildPhonePairArtifact(join(directory, 'guard'))
  const header = (await readFile(built.path, 'utf8')).split(/^const phonePairPayload = /m)[0]
  const folder = join(directory, 'home')
  await mkdir(folder, { mode: 0o755 })
  const marker = join(directory, 'node-spawned'), target = join(kind === 'home-folder' ? folder : directory, 'stand-in-node')
  await writeFile(target, `#!/bin/sh\nprintf spawned >> '${marker}'\nexit 0\n`, { mode: 0o755 })
  const entry = join(directory, 'node'), intermediate = join(directory, 'intermediate')
  await symlink(kind === 'intermediate-link' ? 'intermediate' : target, entry)
  if (kind === 'intermediate-link') await symlink(target, intermediate)
  const unsafe = { path: kind === 'intermediate-link' ? intermediate : kind === 'home-folder' ? target : directory,
    kind: kind === 'writable-parent' ? 'writable' as const : 'owner' as const }
  const launcher = await shellFixture(header, entry, unsafe)
  const result = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 30000 })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain("A copy in a home folder, such as one from nvm, doesn't count.")
  await expect(access(marker)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('exported shell accepts the real root-owned /usr/bin/env system program without synthetic owners', async context => {
  // An unmapped root in Bubblewrap reports these real paths as non-root.
  // Only this real-ownership test is inapplicable; synthetic cases still run.
  if ((await Promise.all(['/', '/usr', '/usr/bin', '/usr/bin/env'].map(path => lstat(path))))
    .some(stat => stat.uid !== 0)) return context.skip()
  const launcher = await shellFixture(phonePairNodeTrustShell('/usr/bin/env') + '\nprintf trusted\n', '/unused', undefined, true)
  const result = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 30000 })
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toBe('trusted')
})

it('generated shell follows relative alternatives and directory links and accepts a 116-link protected program', async () => {
  const built = await buildPhonePairArtifact(join(directory, 'protected'))
  const header = (await readFile(built.path, 'utf8')).split(/^const phonePairPayload = /m)[0]
  const binaries = join(directory, 'binaries'), alternatives = join(directory, 'alternatives')
  await mkdir(binaries, { mode: 0o755 }); await mkdir(alternatives, { mode: 0o755 })
  const marker = join(directory, 'node-spawned'), target = join(binaries, 'node')
  await writeFile(target, `#!/bin/sh\nprintf spawned >> '${marker}'\nexit 0\n`, { mode: 0o755 })
  await Promise.all(Array.from({ length: 115 }, (_, index) => link(target, join(binaries, `alias-${index}`))))
  await symlink('../binaries/node', join(alternatives, 'node'))
  await symlink('alternatives', join(directory, 'bin'))
  const launcher = await shellFixture(header, join(directory, 'bin', 'node'))
  const result = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 30000 })
  expect(result.status, result.stderr).toBe(0)
  expect(await readFile(marker, 'utf8')).toBe('spawnedspawned')
})

it.each([false, true])('generated shell preserves a trailing-newline link target (unsafe=%s)', async unsafeTarget => {
  const built = await buildPhonePairArtifact(join(directory, 'exact-target'))
  const header = (await readFile(built.path, 'utf8')).split(/^const phonePairPayload = /m)[0]
  const checkedMarker = join(directory, 'checked-path-spawned'), exactMarker = join(directory, 'exact-path-spawned')
  const normalized = join(directory, 'program'), exact = `${normalized}\n`, entry = join(directory, 'node')
  await writeFile(normalized, `#!/bin/sh\nprintf normalized >> '${checkedMarker}'\nexit 0\n`, { mode: 0o755 })
  await writeFile(exact, `#!/bin/sh\nprintf exact >> '${exactMarker}'\nexit 0\n`, { mode: 0o755 })
  await symlink('program\n', entry)
  const launcher = await shellFixture(header, entry, unsafeTarget ? { path: exact, kind: 'owner' } : undefined)
  const result = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 60000 })
  expect(result.status, result.stderr).toBe(unsafeTarget ? 1 : 0)
  await expect(access(checkedMarker)).rejects.toMatchObject({ code: 'ENOENT' })
  if (unsafeTarget) await expect(access(exactMarker)).rejects.toMatchObject({ code: 'ENOENT' })
  else expect(await readFile(exactMarker, 'utf8')).toBe('exactexact')
})

it('synthetic shell fixtures preserve real writable modes inside their own folder', async () => {
  const built = await buildPhonePairArtifact(join(directory, 'umask002'))
  const header = (await readFile(built.path, 'utf8')).split(/^const phonePairPayload = /m)[0]
  const marker = join(directory, 'node-spawned'), target = join(directory, 'node')
  await chmod(directory, 0o775)
  await writeFile(target, `#!/bin/sh\nprintf spawned >> '${marker}'\nexit 0\n`, { mode: 0o775 })
  const allowed = await shellFixture(header, target)
  const accepted = spawnSync('/bin/sh', [allowed], { env: {}, encoding: 'utf8', timeout: 60000 })
  expect(accepted.status, accepted.stderr).toBe(1)
  await expect(access(marker)).rejects.toMatchObject({ code: 'ENOENT' })
  const refused = await shellFixture(header, target, { path: directory, kind: 'writable' })
  const denied = spawnSync('/bin/sh', [refused], { env: {}, encoding: 'utf8', timeout: 60000 })
  expect(denied.status).toBe(1)
  await expect(access(marker)).rejects.toMatchObject({ code: 'ENOENT' })
})

it('generated shell stops bounded symlink cycles before invoking Node', async () => {
  const built = await buildPhonePairArtifact(join(directory, 'cycle'))
  const header = (await readFile(built.path, 'utf8')).split(/^const phonePairPayload = /m)[0]
  await symlink('second', join(directory, 'first')); await symlink('first', join(directory, 'second'))
  const launcher = await shellFixture(header, join(directory, 'first'))
  const result = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 60000 })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain("A copy in a home folder")
}, 120000)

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
  await shellFixture(header, fakeNode)
  const missing = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 60000 })
  expect(missing.status).toBe(1)
  expect(missing.stderr).toMatch(/Node 22\.12.*install.*package manager/i)
  // Execute the actual generated version check against a synthetic Node process.
  await writeFile(fakeNode, `#!${process.execPath}
import { runInNewContext } from 'node:vm';
runInNewContext(process.argv[3], {
  process: { versions: { node: '20.18.0' }, stderr: process.stderr, exit: process.exit }
})
`, { mode: 0o755 })
  const old = spawnSync('/bin/sh', [launcher], { env: {}, encoding: 'utf8', timeout: 60000 })
  expect(old.status).toBe(1)
  expect(old.stderr).toMatch(/Node 22\.12.*install.*package manager/i)
})

it('preserves only the untrusted sudo account suggestion in the clean launcher environment', async () => {
  const built = await buildPhonePairArtifact(join(directory, 'suggestion'))
  const header = (await readFile(built.path, 'utf8')).split(/^const phonePairPayload = /m)[0]
  const fakeNode = join(directory, 'fixture-node'), launcher = join(directory, 'fixture-launcher')
  await writeFile(fakeNode, '#!/bin/sh\n[ "$1" = "-e" ] && exit 0\nprintf "%s\\n" "${SUDO_USER-unset}" "${NODE_OPTIONS-unset}"\n', { mode: 0o755 })
  await shellFixture(header, fakeNode)
  const result = spawnSync('/bin/sh', [launcher], {
    env: { SUDO_USER: 'untrusted-suggestion', NODE_OPTIONS: 'synthetic-unwanted-options' }, encoding: 'utf8', timeout: 60000,
  })
  expect(result.status, result.stderr).toBe(0)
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
  await mkdir(source, { mode: 0o755 }); await mkdir(stage, { mode: 0o755 })
  for (const name of ['server', 'shared']) await mkdir(join(source, name), { mode: 0o755 })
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
