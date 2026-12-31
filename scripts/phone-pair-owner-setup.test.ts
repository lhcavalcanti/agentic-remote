import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdir, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'

let directory: string, installed: string, input: string, body: string
beforeEach(async () => {
  directory = resolve(`.phone-owner-setup-test-${randomBytes(8).toString('hex')}`)
  installed = join(directory, 'installed'); input = join(directory, 'artifact')
  await mkdir(directory, { mode: 0o700 }); await mkdir(installed, { mode: 0o755 })
  const setup = await readFile('config/phone-pair-owner-setup.sh.example', 'utf8')
  const script = setup.match(/\/bin\/sh -euc '([\s\S]*)\n' sh [0-9a-f]{64} \\/)?.[1]
  expect(script).toBeDefined()
  const copy = `
const fs = require("node:fs"), path = require("node:path");
const fields = Object.fromEntries(process.argv.slice(1).filter(a => a.includes("=")).map(a => a.split("=")));
if (fields.conv !== "excl" || fields.iflag !== "nofollow,nonblock" || fields.oflag !== "nofollow") throw Error("Unsafe copy flags");
if ((fs.statSync(path.dirname(fields.of)).mode & 511) !== 448) throw Error("Stage is not private");
const source = fs.openSync(fields.if, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
if (!fs.fstatSync(source).isFile()) throw Error("Input is not regular");
const output = fs.openSync(fields.of, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, 384);
const buffer = Buffer.alloc(65536);
for (let block = 0; block < 257; block++) { const n = fs.readSync(source, buffer); if (!n) break; fs.writeSync(output, buffer, 0, n); }
fs.closeSync(source); fs.closeSync(output);
if (fs.existsSync(fields.if + ".mutate")) fs.writeFileSync(fields.if, "worker changed source after copy");
if (fs.existsSync(fields.if + ".extra")) fs.writeFileSync(path.join(path.dirname(fields.of), "unexpected"), "preserve");
`
  // Only privilege/OS portability boundaries are simulated. Copy bytes,
  // private modes, checksums, replacement and narrow cleanup are real.
  body = `
mktemp() { d=${installed}/.phone-pair.synthetic; /bin/mkdir -m 0700 "$d"; printf "%s\\n" "$d"; }
timeout() { shift 3; "$@"; }
dd() { ${JSON.stringify(process.execPath)} -e '${copy}' "$@"; }
stat() { shift 2; [ "$1" != -- ] || shift; ${JSON.stringify(process.execPath)} -e 'console.log(require("node:fs").statSync(process.argv[1]).size)' "$1"; }
sha256sum() { ${process.platform === 'darwin' ? '/usr/bin/shasum -a 256' : '/usr/bin/sha256sum'} "$@"; }
install() { shift 6; /usr/bin/install -m 0755 "$@"; }
mv() { shift; /bin/mv "$@"; }
${script!.replaceAll('/usr/local/bin', installed)}
`
})
afterEach(async () => { await rm(directory, { recursive: true, force: true }) })
function install(expected: string) {
  return spawnSync('/bin/sh', ['-euc', body, 'fixture', expected, input], {
    env: { PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 10_000,
  })
}

it('hashes the private copy before atomic installation and never executes artifact code', async () => {
  const bytes = `printf executed > '${join(directory, 'executed')}'\n`
  await writeFile(input, bytes, { mode: 0o600 }); await writeFile(`${input}.mutate`, '')
  const result = install(createHash('sha256').update(bytes).digest('hex'))
  expect(result.stderr).toBe('')
  expect(result.status).toBe(0)
  expect(await readFile(join(installed, 'agentic-remote-phone-pair'), 'utf8')).toBe(bytes)
  expect((await stat(join(installed, 'agentic-remote-phone-pair'))).mode & 0o777).toBe(0o755)
  expect(await readFile(input, 'utf8')).toBe('worker changed source after copy')
  expect(await readdir(installed)).toEqual(['agentic-remote-phone-pair'])
  await expect(stat(join(directory, 'executed'))).rejects.toMatchObject({ code: 'ENOENT' })
})

it('preserves the installed tool on hash mismatch and removes only private staging files', async () => {
  await writeFile(join(installed, 'agentic-remote-phone-pair'), 'previous', { mode: 0o755 })
  await writeFile(input, 'unreviewed', { mode: 0o600 })
  const result = install('0'.repeat(64))
  expect(result.status).toBe(1)
  expect(result.stdout).toMatch(/FAILED/)
  expect(await readFile(join(installed, 'agentic-remote-phone-pair'), 'utf8')).toBe('previous')
  expect(await readdir(installed)).toEqual(['agentic-remote-phone-pair'])
})

it('preserves unexpected staging content rather than recursively deleting it', async () => {
  await writeFile(input, 'unreviewed'); await writeFile(`${input}.extra`, '')
  expect(install('0'.repeat(64)).status).not.toBe(0)
  expect(await readFile(join(installed, '.phone-pair.synthetic', 'unexpected'), 'utf8')).toBe('preserve')
  expect(await readdir(join(installed, '.phone-pair.synthetic'))).toEqual(['unexpected'])
})

it.each(['symlink', 'oversized'])('refuses %s input without replacing the installed tool', async kind => {
  await writeFile(join(installed, 'agentic-remote-phone-pair'), 'previous', { mode: 0o755 })
  if (kind === 'symlink') {
    await writeFile(join(directory, 'target'), 'unreviewed'); await symlink('target', input)
  } else await writeFile(input, Buffer.alloc(16 * 1024 * 1024 + 1))
  expect(install('0'.repeat(64)).status).not.toBe(0)
  expect(await readFile(join(installed, 'agentic-remote-phone-pair'), 'utf8')).toBe('previous')
  expect(await readdir(installed)).toEqual(['agentic-remote-phone-pair'])
})
