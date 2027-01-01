import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it } from 'vitest'
import {
  installedParakeetModelDirectory,
  PARAKEET_MODEL_FILES,
  PARAKEET_MODEL_NAME,
  PARAKEET_PROFILE_ID,
  readTranscriptionEngineConfig,
} from './transcription-engine-config.js'

const exec = promisify(execFile)
const repositoryCli = new URL('../bin/agentic-remote', import.meta.url)
const fixtures: string[] = []

afterEach(async () => {
  await Promise.all(fixtures.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true })))
})

async function writeExecutable(file: string, lines: string[]): Promise<void> {
  await writeFile(file, `${lines.join('\n')}\n`)
  await chmod(file, 0o755)
}

/**
 * A fresh computer for `agentic-remote setup`: a throwaway home, a repository
 * with a built app and a small pinned Parakeet archive, and stand-ins for
 * pnpm, Copilot, systemd, uname and curl, which serves the archive locally.
 */
async function freshComputer(environment: string[] = []) {
  const parent = path.join(process.cwd(), '.agentic-remote')
  await mkdir(parent, { recursive: true })
  const root = await mkdtemp(path.join(parent, 'voice-model-setup-test-'))
  fixtures.push(root)
  const home = path.join(root, 'home')
  const repository = path.join(root, 'repository')
  const bin = path.join(root, 'bin')
  const sources = path.join(root, 'sources')
  const calls = path.join(root, 'calls')
  await Promise.all([
    ...['bin', 'config', 'dist', 'server', 'shared', 'phone-pair', 'node_modules'].map((name) =>
      mkdir(path.join(repository, name), { recursive: true })),
    mkdir(path.join(home, '.config/agentic-remote'), { recursive: true }),
    mkdir(bin, { recursive: true }),
    mkdir(path.join(root, 'archive', PARAKEET_MODEL_NAME), { recursive: true }),
    mkdir(sources, { recursive: true }),
  ])
  await Promise.all([
    ...['package.json', 'tsconfig.json', 'tsconfig.server.json'].map((name) =>
      writeFile(path.join(repository, name), '{}\n')),
    writeFile(path.join(repository, 'dist/build-info.json'), '{"version":"0.0.0","buildId":"fixture"}\n'),
    writeFile(calls, ''),
  ])
  const cli = path.join(repository, 'bin/agentic-remote')
  await writeFile(cli, await readFile(repositoryCli))
  await chmod(cli, 0o755)

  await Promise.all(PARAKEET_MODEL_FILES.map((file) =>
    writeFile(path.join(root, 'archive', PARAKEET_MODEL_NAME, file), `${file}\n`)))
  const archivePath = path.join(sources, 'parakeet.tar.bz2')
  await exec('tar', ['-cjf', archivePath, '-C', path.join(root, 'archive'), PARAKEET_MODEL_NAME])
  const archive = await readFile(archivePath)
  const expandedBytes = PARAKEET_MODEL_FILES.reduce((total, file) => total + file.length + 1, 0)
  const entryCount = PARAKEET_MODEL_FILES.length + 1
  await writeFile(path.join(repository, 'config/oracle-voice-profiles.json'), `${JSON.stringify({
    schemaVersion: 1,
    profiles: [{
      id: PARAKEET_PROFILE_ID,
      kind: 'transcription',
      version: 'fixture-1',
      description: 'Fixture Parakeet transcription profile',
      language: 'en',
      modelType: 'fixture',
      modelVersion: 'fixture-1',
      platforms: ['linux-x64'],
      expandedBytes,
      entryCount,
      configuration: {
        AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'parakeet',
        AGENTIC_REMOTE_PARAKEET_MODEL_DIR: PARAKEET_MODEL_NAME,
      },
      notices: [{
        name: 'Fixture Parakeet model',
        license: 'CC-BY-4.0',
        url: 'https://fixtures.invalid/license',
      }],
      assets: [{
        id: 'parakeet-model',
        destination: '.',
        url: 'https://fixtures.invalid/parakeet.tar.bz2',
        bytes: archive.byteLength,
        sha256: createHash('sha256').update(archive).digest('hex'),
        licenseUrl: 'https://fixtures.invalid/license',
        language: 'en',
        modelType: 'fixture',
        modelVersion: 'fixture-1',
        archive: 'tar.bz2',
        expandedBytes,
        entryCount,
      }],
    }],
  }, null, 2)}\n`)

  const logged = (command: string, body: string[] = []) => writeExecutable(path.join(bin, command), [
    '#!/usr/bin/env bash',
    `printf '%s\\n' "${command} $*" >>"$TEST_CALLS"`,
    ...body,
  ])
  await Promise.all([
    logged('pnpm'),
    logged('copilot'),
    logged('systemctl'),
    logged('loginctl', ['printf "yes\\n"']),
    logged('curl', [
      'url="${*: -1}"',
      'if [[ -n "${TEST_DOWNLOAD_FAILS:-}" ]]; then',
      '  printf "curl: (6) Could not resolve host: fixtures.invalid\\n" >&2',
      '  exit 6',
      'fi',
      'cat "$TEST_SOURCES/${url##*/}"',
    ]),
    writeExecutable(path.join(bin, 'uname'), [
      '#!/usr/bin/env bash',
      'case "$1" in',
      '  -s) printf "%s\\n" "${TEST_UNAME_S:-Linux}" ;;',
      '  -m) printf "%s\\n" "${TEST_UNAME_M:-x86_64}" ;;',
      '  *) exit 64 ;;',
      'esac',
    ]),
  ])

  const environmentFile = path.join(home, '.config/agentic-remote/environment')
  await writeFile(environmentFile, environment.map((line) => `${line}\n`).join(''), { mode: 0o600 })
  // The developer's own settings must not leak into the fixture.
  const inherited = Object.fromEntries(Object.entries(process.env)
    .filter(([key]) => !key.startsWith('AGENTIC_REMOTE_')))
  const run = async (args: string[] = [], overrides: NodeJS.ProcessEnv = {}) => {
    try {
      const { stdout, stderr } = await exec(cli, ['setup', '--name', 'fixture', ...args], {
        env: {
          ...inherited,
          HOME: home,
          USER: 'fixture',
          PATH: `${bin}:${process.env.PATH}`,
          TEST_CALLS: calls,
          TEST_SOURCES: sources,
          ...overrides,
        },
        timeout: 60_000,
      })
      return { code: 0, stdout, stderr }
    } catch (error) {
      const failure = error as { code?: number; stdout?: string; stderr?: string }
      return { code: failure.code ?? 1, stdout: failure.stdout ?? '', stderr: failure.stderr ?? '' }
    }
  }
  const data = path.join(home, '.agentic-remote')
  const commands = async () => (await readFile(calls, 'utf8')).trim().split('\n').filter(Boolean)
  const downloads = async () => (await commands()).filter((line) => line.startsWith('curl '))
  return {
    data,
    environmentFile,
    run,
    commands,
    downloads,
    modelDirectory: installedParakeetModelDirectory(data),
    failureRecord: path.join(data, 'models/oracle-voice/setup-failures', PARAKEET_PROFILE_ID),
  }
}

async function exists(file: string): Promise<boolean> {
  return stat(file).then(() => true, () => false)
}

describe('setup installs the default voice model', () => {
  it('activates parakeet-ultra on a fresh computer before restarting the service', async () => {
    const computer = await freshComputer()

    const result = await computer.run()

    expect(result, result.stderr).toMatchObject({ code: 0 })
    expect(result.stdout.indexOf('CC-BY-4.0')).toBeGreaterThanOrEqual(0)
    expect(result.stdout.indexOf('CC-BY-4.0')).toBeLessThan(result.stdout.indexOf('Downloading parakeet-model'))
    for (const file of PARAKEET_MODEL_FILES) {
      expect(await readFile(path.join(computer.modelDirectory, file), 'utf8')).toBe(`${file}\n`)
    }
    // Setup creates the data directory before the server would, as owner-only as it does.
    expect((await stat(computer.data)).mode & 0o777).toBe(0o700)
    const commands = await computer.commands()
    expect(commands.findIndex((line) => line.startsWith('curl ')))
      .toBeLessThan(commands.indexOf('systemctl --user restart agentic-remote.service'))
    expect(commands).toContain('systemctl --user restart agentic-remote.service')
    // The engine finds the installed model by itself.
    const environment = await readFile(computer.environmentFile, 'utf8')
    expect(environment).not.toContain('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE')
    expect(environment).not.toContain('AGENTIC_REMOTE_PARAKEET_MODEL_DIR')
    expect(result.stdout).not.toContain('Set these values')
    expect(result.stdout).toContain('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE defaults to auto')
  })

  it.each([' Whisper ', '"whisper"', "'Whisper'", '" whisper "'])('replaces a retired Whisper engine setting of %j without skipping Parakeet installation', async (value) => {
    const computer = await freshComputer([`AGENTIC_REMOTE_TRANSCRIPTION_ENGINE=${value}`])

    const result = await computer.run()

    expect(result, result.stderr).toMatchObject({ code: 0 })
    expect(result.stderr).toMatch(/whisper.*no longer supported/i)
    expect(await readFile(computer.environmentFile, 'utf8')).not.toContain('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE')
    expect(await exists(path.join(computer.modelDirectory, 'tokens.txt'))).toBe(true)
  })

  it('reuses the installed model on the next setup without any network request', async () => {
    const computer = await freshComputer()
    expect(await computer.run()).toMatchObject({ code: 0 })

    const result = await computer.run()

    expect(result, result.stderr).toMatchObject({ code: 0 })
    expect(result.stdout).toContain(`Voice profile ${PARAKEET_PROFILE_ID} fixture-1 is already installed.`)
    expect(await computer.downloads()).toHaveLength(1)
    expect(await exists(path.join(computer.modelDirectory, 'tokens.txt'))).toBe(true)
  })

  it('downloads nothing on a hub that sends its recordings to another computer', async () => {
    const computer = await freshComputer(['AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER=workstation'])

    const result = await computer.run()

    expect(result, result.stderr).toMatchObject({ code: 0 })
    expect(result.stdout).toContain('Voice model: skipped; this hub sends recordings to workstation.')
    expect(result.stdout).not.toContain('CC-BY-4.0')
    expect(await computer.downloads()).toEqual([])
    expect(await exists(path.join(computer.data, 'models'))).toBe(false)
  })

  it.each(['FIXTURE', 'NODE-ID'])('installs on a hub whose assignment %s names this computer', async (assignment) => {
    const computer = await freshComputer([`AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER=${assignment}`])
    await mkdir(computer.data, { recursive: true })
    await writeFile(path.join(computer.data, 'node.json'), JSON.stringify({
      version: 2, id: 'node-id', name: 'fixture', token: 'token', lifecycleGeneration: 'generation',
    }))

    const result = await computer.run()

    expect(result, result.stderr).toMatchObject({ code: 0 })
    expect(await exists(path.join(computer.modelDirectory, 'tokens.txt'))).toBe(true)
  })

  it('installs for a saved hub-local owner instead of using the old delegated assignment', async () => {
    const computer = await freshComputer(['AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER=workstation'])
    await mkdir(computer.data, { recursive: true })
    await writeFile(path.join(computer.data, 'node.json'), JSON.stringify({
      version: 2, id: 'node-id', name: 'fixture', token: 'synthetic-only', lifecycleGeneration: 'generation',
    }))
    await writeFile(path.join(computer.data, 'settings-profile.json'), JSON.stringify({
      version: 1,
      values: { transcriptionOwner: { computerId: 'node-id', computerName: 'fixture', lifecycleGeneration: 'generation' } },
    }))

    const result = await computer.run()
    expect(result, result.stderr).toMatchObject({ code: 0 })
    expect(await exists(path.join(computer.modelDirectory, 'tokens.txt'))).toBe(true)
  })

  it.each([
    ['--no-voice-model', ['--no-voice-model'], {}],
    ['AGENTIC_REMOTE_VOICE_MODEL=off', [], { AGENTIC_REMOTE_VOICE_MODEL: 'off' }],
  ])('skips the download for %s and keeps the opt-out for later setups', async (_label, args, overrides) => {
    const computer = await freshComputer()

    const result = await computer.run(args, overrides)
    const later = await computer.run()

    for (const run of [result, later]) {
      expect(run, run.stderr).toMatchObject({ code: 0 })
      expect(run.stdout).toContain('Voice model: skipped; turned off by AGENTIC_REMOTE_VOICE_MODEL=off.')
    }
    expect(await computer.downloads()).toEqual([])
    const environment = await readFile(computer.environmentFile, 'utf8')
    expect(environment.split('\n').filter((line) => line.startsWith('AGENTIC_REMOTE_VOICE_MODEL=')))
      .toEqual(['AGENTIC_REMOTE_VOICE_MODEL=off'])
  })

  it('warns and still succeeds when the download fails, then retries on the next setup', async () => {
    const computer = await freshComputer()

    const failed = await computer.run([], { TEST_DOWNLOAD_FAILS: '1' })

    expect(failed, failed.stderr).toMatchObject({ code: 0 })
    expect(failed.stderr).toContain(
      `Warning: could not install the voice model ${PARAKEET_PROFILE_ID}: `
      + 'download failed after 3 attempts for parakeet-model. '
      + 'Without a working Parakeet model, voice is unavailable. The next setup retries.',
    )
    expect(await computer.commands()).toContain('systemctl --user restart agentic-remote.service')
    expect(await exists(computer.modelDirectory)).toBe(false)
    expect(await readFile(computer.failureRecord, 'utf8'))
      .toBe('download failed after 3 attempts for parakeet-model\n')

    const retried = await computer.run()

    expect(retried, retried.stderr).toMatchObject({ code: 0 })
    expect(retried.stderr).not.toContain('Warning: could not install')
    expect(await exists(path.join(computer.modelDirectory, 'tokens.txt'))).toBe(true)
    expect(await exists(computer.failureRecord)).toBe(false)
    expect(await computer.downloads()).toHaveLength(4)
  })

  it('disables transcription when an installed model fails verification', async () => {
    const computer = await freshComputer()
    expect(await computer.run()).toMatchObject({ code: 0 })
    expect(readTranscriptionEngineConfig({}, computer.data)).toMatchObject({ engine: 'parakeet' })
    await writeFile(path.join(computer.modelDirectory, 'tokens.txt'), 'tampered\n')

    const result = await computer.run()

    expect(result, result.stderr).toMatchObject({ code: 0 })
    expect(result.stderr).toContain(
      `Warning: could not install the voice model ${PARAKEET_PROFILE_ID}: `
      + `voice profile integrity check failed: ${PARAKEET_PROFILE_ID} fixture-1. `
      + 'Without a working Parakeet model, voice is unavailable. The next setup retries.',
    )
    expect(readTranscriptionEngineConfig({}, computer.data)).toMatchObject({
      engine: 'unavailable',
      automatic: { setupFailed: true },
    })
  })

  it('skips the download on a platform without a pinned model', async () => {
    const computer = await freshComputer()

    const result = await computer.run([], { TEST_UNAME_S: 'Darwin', TEST_UNAME_M: 'arm64' })

    expect(result, result.stderr).toMatchObject({ code: 0 })
    expect(result.stdout).toContain(`Voice model: skipped; ${PARAKEET_PROFILE_ID} has no model for Darwin arm64.`)
    expect(await computer.downloads()).toEqual([])
  })
})
