import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, test } from '@playwright/test'
import { buildApp, type BuildAppOptions } from '../server/app'
import type { ParakeetChildMessage, ParakeetParentMessage } from '../server/parakeet-worker-protocol'
import { ParakeetWorker, type ParakeetChildProcess } from '../server/parakeet-worker'
import { SPEECH_MODEL_ASSETS } from '../server/speech-model-assets'
import { readSpeechModelChoice } from '../server/speech-model-choice'
import { registerStaticFiles } from '../server/static-files'
import { installedParakeetModelDirectory, PARAKEET_MODEL_FILES, type ParakeetConfig } from '../server/transcription-engine-config'
import { audioOwnerBinding } from '../shared/audio-owners'
import { fixtureFrontendDist } from './fixture-frontend'
import { BrowserTestSessionService } from './fixtures/fake-voice'

/** A worker child that loads at once and hears nothing, whatever model it is given. */
class InstantChild extends EventEmitter implements ParakeetChildProcess {
  readonly pid = 4_243

  constructor() {
    super()
    this.#post({ type: 'ready' })
  }

  send(message: ParakeetParentMessage, callback?: (error: Error | null) => void): boolean {
    callback?.(null)
    this.#post({ type: 'result', id: message.id, result: { text: '', tokens: [], timestamps: [], durations: [] } })
    return true
  }

  kill(signal: NodeJS.Signals = 'SIGTERM'): boolean {
    setImmediate(() => this.emit('exit', null, signal))
    return true
  }

  #post(message: ParakeetChildMessage): void {
    setImmediate(() => this.emit('message', message))
  }
}

const ENVIRONMENT = [
  'AGENTIC_REMOTE_ALLOWED_ORIGINS',
  'AGENTIC_REMOTE_ORACLE_VOICE',
  'AGENTIC_REMOTE_PARAKEET_MODEL_DIR',
  'AGENTIC_REMOTE_PARAKEET_THREADS',
  'AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER',
  'AGENTIC_REMOTE_TRANSCRIPTION_ENGINE',
] as const

/**
 * The whole path from Settings to the disk, as production manages
 * development's models: a hub that sends its audio to a paired computer, and
 * that computer downloading a stand-in Zipformer from its pinned address,
 * switching to it and back, and deleting it. Only the archive and the worker's
 * child process are stand-ins.
 */
test('manages the models of the paired computer that transcribes, from download to delete', async ({ page }) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'ar-speech-models-e2e-'))
  const saved = Object.fromEntries(ENVIRONMENT.map((name) => [name, process.env[name]]))
  const closers: Array<() => Promise<unknown>> = []
  let release = () => {}
  try {
    for (const name of ENVIRONMENT) delete process.env[name]
    process.env.AGENTIC_REMOTE_ORACLE_VOICE = 'off'
    process.env.AGENTIC_REMOTE_PARAKEET_THREADS = '2'

    // The transcribing computer has Parakeet where setup puts it.
    const nodeRoot = path.join(directory, 'node')
    const parakeet = installedParakeetModelDirectory(nodeRoot)
    await mkdir(parakeet, { recursive: true })
    await Promise.all(PARAKEET_MODEL_FILES.map((file) => writeFile(path.join(parakeet, file), 'model')))

    // A stand-in Zipformer in the pinned layout, whose second half waits until the progress has been seen.
    const asset = SPEECH_MODEL_ASSETS['zipformer-en']
    const source = path.join(directory, 'archive', asset.directory)
    await mkdir(source, { recursive: true })
    let expandedBytes = 0
    for (const file of asset.files) {
      const content = Buffer.alloc(64 * 1_024, file)
      await writeFile(path.join(source, file), content)
      expandedBytes += content.length
    }
    const archive = path.join(directory, 'zipformer.tar.bz2')
    await promisify(execFile)('tar', ['-cjf', archive, '-C', path.dirname(source), asset.directory])
    const bytes = await readFile(archive)
    const released = new Promise<void>((resolve) => { release = resolve })
    const served = http.createServer((_request, response) => {
      response.writeHead(200, { 'content-length': String(bytes.length) })
      response.write(bytes.subarray(0, bytes.length >> 1))
      void released.then(() => response.end(bytes.subarray(bytes.length >> 1)))
    })
    await new Promise<void>((resolve) => served.listen(0, '127.0.0.1', resolve))
    closers.push(() => new Promise((resolve) => served.close(resolve)))
    const assets = {
      ...SPEECH_MODEL_ASSETS,
      'zipformer-en': {
        ...asset,
        url: `http://127.0.0.1:${(served.address() as AddressInfo).port}/zipformer.tar.bz2`,
        bytes: bytes.length,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        expandedBytes,
        entryCount: asset.files.length + 1,
      },
    }

    const loaded: ParakeetConfig[] = []
    const node = await buildApp({
      role: 'node',
      dataDirectory: nodeRoot,
      logger: false,
      managerAgent: false,
      service: new BrowserTestSessionService() as unknown as BuildAppOptions['service'],
      parakeetWorkerFactory: (config) => {
        loaded.push(config)
        return new ParakeetWorker(config, {}, { fork: () => new InstantChild() })
      },
      speechModelDownloads: { assets, allowHttp: true, freeBytes: async () => 10 ** 12 },
    })
    closers.push(() => node.app.close())
    const nodeUrl = await node.app.listen({ host: '127.0.0.1', port: 0 })

    const hub = await buildApp({
      role: 'hub',
      dataDirectory: path.join(directory, 'hub'),
      logger: false,
      managerAgent: false,
      service: new BrowserTestSessionService() as unknown as BuildAppOptions['service'],
      transcriptionService: { async initialize() {}, async stop() {} } as BuildAppOptions['transcriptionService'],
    })
    closers.push(() => hub.app.close())
    await registerStaticFiles(hub.app, path.resolve(fixtureFrontendDist))
    const studio = await hub.manager!.registerComputer({ baseUrl: nodeUrl, token: node.identity.token, name: 'Studio' })
    const profile = hub.settingsProfileStore!
    const selected = await profile.update({
      transcriptionOwner: { value: audioOwnerBinding(studio), baseRevision: profile.snapshot().revision },
    })
    expect(selected.conflicts).toEqual([])
    await expect.poll(() => hub.manager!.listComputers().some(({ id, online }) => id === studio.id && online)).toBe(true)
    const hubUrl = await hub.app.listen({ host: '127.0.0.1', port: 0 })

    await page.goto(hubUrl)
    const sessions = page.getByRole('button', { name: 'Open sessions', exact: true })
    if (await sessions.isVisible()) await sessions.click()
    await page.getByRole('button', { name: 'App settings', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'App settings', exact: true })
    await dialog.getByRole('button', { name: /^Models/ }).click()
    const speech = dialog.getByRole('region', { name: 'Speech to text', exact: true })
    const zipformer = speech.getByRole('listitem', { name: 'Zipformer English', exact: true })
    const parakeetCard = speech.getByRole('listitem', { name: 'Parakeet Ultra', exact: true })
    const settled = { timeout: 15_000 }
    await expect(speech.getByRole('group', { name: 'Transcribing computer' })).toContainText('Studio')
    await expect(parakeetCard.getByText('In use', { exact: true })).toBeVisible()
    await expect(zipformer.getByText('Not installed', { exact: true })).toBeVisible()

    await zipformer.getByRole('button', { name: 'Download 128 MB, Zipformer English', exact: true }).click()
    const progress = zipformer.getByRole('progressbar', { name: 'Downloading Zipformer English', exact: true })
    await expect(progress).toHaveAttribute('value', String(bytes.length >> 1), settled)
    release()
    await expect(speech.getByRole('status').filter({ hasText: 'Downloaded Zipformer English on Studio' })).toBeAttached(settled)
    await expect(zipformer.getByText('Installed', { exact: true })).toBeVisible()
    await expect(zipformer).toContainText('downloaded in Settings')
    expect(await readdir(path.join(nodeRoot, 'models', 'speech'))).toEqual([asset.directory])

    await zipformer.getByRole('button', { name: 'Use for dictation, Zipformer English', exact: true }).click()
    // Announced once the switch has ended, choice written.
    await expect(speech.getByRole('status').filter({ hasText: 'Studio now transcribes with Zipformer English' })).toBeAttached(settled)
    await expect(zipformer.getByText('In use', { exact: true })).toBeVisible()
    expect(loaded.at(-1)).toEqual({
      modelDirectory: path.join(nodeRoot, 'models', 'speech', asset.directory),
      threads: 2,
      recognizer: 'zipformer',
    })
    expect(readSpeechModelChoice(nodeRoot)?.modelId).toBe('zipformer-en')
    await expect(zipformer.getByRole('button', { name: 'Delete Zipformer English', exact: true })).toHaveCount(0)

    await parakeetCard.getByRole('button', { name: 'Use for dictation, Parakeet Ultra', exact: true }).click()
    await expect(speech.getByRole('status').filter({ hasText: 'Studio now transcribes with Parakeet Ultra' })).toBeAttached(settled)
    await expect(parakeetCard.getByText('In use', { exact: true })).toBeVisible()
    expect(readSpeechModelChoice(nodeRoot)?.modelId).toBe('parakeet-ultra')

    await zipformer.getByRole('button', { name: 'Delete Zipformer English', exact: true }).click()
    await zipformer.getByRole('group', { name: 'Confirm deleting Zipformer English', exact: true })
      .getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(zipformer.getByText('Not installed', { exact: true })).toBeVisible(settled)
    expect(await readdir(path.join(nodeRoot, 'models', 'speech'))).toEqual([])
  } finally {
    release()
    for (const close of closers.reverse()) await close().catch(() => undefined)
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
    await rm(directory, { recursive: true, force: true })
  }
})
