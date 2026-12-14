import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SpeechModelId } from '../shared/transcription-models.js'
import { SPEECH_MODEL_ASSETS, type SpeechModelAsset } from './speech-model-assets.js'
import { extractVoiceArchive } from './speech-model-archive.js'
import { fileWriter, SpeechModelDownloads, type SpeechModelDownloadsOptions } from './speech-model-downloads.js'

const exec = promisify(execFile)
const roots: string[] = []
const servers: http.Server[] = []

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))))
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function root(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'speech-model-downloads-'))
  roots.push(directory)
  return directory
}

/** A small model archive in the layout the pinned ones use: one directory named after the build. */
async function modelArchive(base: string, directory = 'sherpa-onnx-streaming-zipformer-en-20M-2023-02-17') {
  const source = path.join(base, 'source')
  const top = path.join(source, directory)
  await mkdir(top, { recursive: true })
  const files = SPEECH_MODEL_ASSETS['zipformer-en'].files
  let expandedBytes = 0
  for (const file of files) {
    const content = Buffer.alloc(4_096 + file.length, file.length)
    await writeFile(path.join(top, file), content)
    expandedBytes += content.length
  }
  const archive = path.join(base, 'model.tar.bz2')
  await exec('tar', ['-cjf', archive, '-C', source, directory])
  const bytes = await readFile(archive)
  return { bytes, sha256: createHash('sha256').update(bytes).digest('hex'), expandedBytes, entryCount: files.length + 1 }
}

type Handler = (request: http.IncomingMessage, response: http.ServerResponse) => void

async function server(handler: Handler): Promise<{ url: string; requests: string[] }> {
  const requests: string[] = []
  const listening = http.createServer((request, response) => {
    requests.push(request.url ?? '')
    handler(request, response)
  })
  servers.push(listening)
  await new Promise<void>((resolve) => listening.listen(0, '127.0.0.1', resolve))
  const { port } = listening.address() as AddressInfo
  return { url: `http://127.0.0.1:${port}`, requests }
}

/** Serves `body` slowly enough for a test to act in the middle of it. */
function serve(body: Buffer, options: { chunks?: number; delayMs?: number; length?: number; cutAt?: number } = {}): Handler {
  return (_request, response) => {
    response.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': String(options.length ?? body.length) })
    const chunks = options.chunks ?? 4
    const size = Math.ceil(body.length / chunks)
    let offset = 0
    const next = () => {
      if (options.cutAt !== undefined && offset >= options.cutAt) {
        response.socket?.destroy()
        return
      }
      if (offset >= body.length) {
        response.end()
        return
      }
      response.write(body.subarray(offset, offset + size))
      offset += size
      setTimeout(next, options.delayMs ?? 5)
    }
    next()
  }
}

interface Fixture {
  data: string
  directory: string
  downloads: SpeechModelDownloads
  asset: SpeechModelAsset
  url: string
  requests: string[]
}

async function fixture(
  handler: (archive: Buffer) => Handler,
  options: Partial<SpeechModelDownloadsOptions> & { asset?: Partial<SpeechModelAsset> } = {},
): Promise<Fixture> {
  const data = await root()
  const built = await modelArchive(data)
  const { url, requests } = await server(handler(built.bytes))
  const asset: SpeechModelAsset = {
    ...SPEECH_MODEL_ASSETS['zipformer-en'],
    url: `${url}/releases/model.tar.bz2`,
    bytes: built.bytes.length,
    sha256: built.sha256,
    expandedBytes: built.expandedBytes,
    entryCount: built.entryCount,
    ...options.asset,
  }
  const directory = path.join(data, 'models', 'speech')
  const downloads = new SpeechModelDownloads({
    directory,
    computerName: () => 'development',
    installed: () => false,
    assets: { ...SPEECH_MODEL_ASSETS, 'zipformer-en': asset },
    freeBytes: async () => 10 * 1024 ** 3,
    allowHttp: true,
    now: () => new Date('2026-12-08T04:00:00.000Z'),
    ...options,
  })
  return { data, directory, downloads, asset, url, requests }
}

const settledDownload = async (downloads: SpeechModelDownloads) => {
  await vi.waitFor(() => expect(downloads.progress()).toBeUndefined(), { timeout: 10_000, interval: 20 })
}

describe('speech model downloads', () => {
  it('downloads the pinned archive, checks it, and installs it in one step', async () => {
    const { downloads, directory, asset, requests } = await fixture((archive) => serve(archive, { chunks: 8, delayMs: 20 }))
    const started = await downloads.start('zipformer-en')
    expect(started).toEqual({
      modelId: 'zipformer-en', phase: 'downloading', receivedBytes: 0, totalBytes: asset.bytes, startedAt: '2026-12-08T04:00:00.000Z',
    })
    await vi.waitFor(() => expect(downloads.progress()?.receivedBytes).toBeGreaterThan(0), { interval: 5 })
    await settledDownload(downloads)
    expect(downloads.lastFailure()).toBeUndefined()
    expect(requests).toEqual(['/releases/model.tar.bz2'])
    const installed = path.join(directory, asset.directory)
    expect((await readdir(installed)).sort()).toEqual([...asset.files].sort())
    // Nothing is left of the staging area.
    expect(await readdir(directory)).toEqual([asset.directory])
  })

  it('refuses a download whose bytes differ from the pinned digest, and keeps nothing of it', async () => {
    const { downloads, directory } = await fixture((archive) => serve(archive), { asset: { sha256: '0'.repeat(64) } })
    await downloads.start('zipformer-en')
    await settledDownload(downloads)
    expect(downloads.lastFailure()).toMatchObject({ modelId: 'zipformer-en', message: expect.stringContaining('checksum') })
    expect(await readdir(directory)).toEqual([])
  })

  it('stops a download that grows past its pinned size, or ends short of it', async () => {
    const larger = await fixture((archive) => serve(Buffer.concat([archive, Buffer.alloc(1_024)])))
    await larger.downloads.start('zipformer-en')
    await settledDownload(larger.downloads)
    expect(larger.downloads.lastFailure()?.message).toContain('larger than its pinned')
    expect(await readdir(larger.directory)).toEqual([])

    const shorter = await fixture((archive) => serve(archive.subarray(0, archive.length - 100)))
    await shorter.downloads.start('zipformer-en')
    await settledDownload(shorter.downloads)
    expect(shorter.downloads.lastFailure()?.message).toContain('ended after')
    expect(await readdir(shorter.directory)).toEqual([])
  })

  it('reports a connection that drops partway', async () => {
    const { downloads, directory } = await fixture((archive) => serve(archive, { chunks: 8, cutAt: Math.floor(archive.length / 2) }))
    await downloads.start('zipformer-en')
    await settledDownload(downloads)
    expect(downloads.lastFailure()?.message).toMatch(/^The download of Zipformer English stopped/)
    expect(await readdir(directory)).toEqual([])
  })

  it('checks free disk space before fetching anything', async () => {
    const { downloads, requests, asset } = await fixture((archive) => serve(archive), {
      freeBytes: async () => 50_000_000,
    })
    await expect(downloads.start('zipformer-en')).rejects.toMatchObject({
      statusCode: 507,
      message: expect.stringMatching(/^Not enough free space on development for Zipformer English: it needs \d+ MB and 50 MB is free$/),
    })
    expect(requests).toEqual([])
    expect(downloads.progress()).toBeUndefined()
    expect(asset.bytes).toBeGreaterThan(0)
  })

  it('asks about free space where the models directory will be, before creating it', async () => {
    const asked: string[] = []
    const { downloads, data, directory } = await fixture((archive) => serve(archive), {
      freeBytes: async (where: string) => {
        asked.push(where)
        return 1_000
      },
    })
    await expect(downloads.start('zipformer-en')).rejects.toMatchObject({ statusCode: 507 })
    expect(asked).toEqual([data])
    await expect(readdir(directory)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('reports a disk that fills up while writing, and keeps nothing of it', async () => {
    const { downloads, directory } = await fixture((archive) => serve(archive, { chunks: 4 }), {
      openFile: async () => ({
        write: async () => { throw Object.assign(new Error('no space left on device'), { code: 'ENOSPC' }) },
        close: async () => undefined,
      }),
    })
    await downloads.start('zipformer-en')
    await settledDownload(downloads)
    expect(downloads.lastFailure()?.message).toBe('The disk on development filled up while downloading Zipformer English')
    expect(await readdir(directory)).toEqual([])
  })

  it('cancels a download in progress, keeping nothing and recording no failure', async () => {
    const { downloads, directory } = await fixture((archive) => serve(archive, { chunks: 20, delayMs: 50 }))
    await downloads.start('zipformer-en')
    await vi.waitFor(() => expect(downloads.progress()?.receivedBytes).toBeGreaterThan(0), { interval: 5 })
    expect(downloads.cancel('zipformer-en')).toBe('cancelled')
    await downloads.settled()
    expect(downloads.progress()).toBeUndefined()
    expect(downloads.lastFailure()).toBeUndefined()
    expect(await readdir(directory)).toEqual([])
    expect(downloads.cancel('zipformer-en')).toBe('not-downloading')
  })

  it('answers a cancel that comes while the disk is being checked once the download has ended', async () => {
    let checked: (() => void) | undefined
    const { downloads, requests } = await fixture((archive) => serve(archive), {
      freeBytes: () => new Promise<number>((resolve) => { checked = () => resolve(10 * 1024 ** 3) }),
    })
    const starting = downloads.start('zipformer-en')
    expect(downloads.cancel('zipformer-en')).toBe('cancelled')
    let settled = false
    const stopping = downloads.settled().then(() => { settled = true })
    await vi.waitFor(() => expect(checked).toBeDefined())
    expect(settled).toBe(false)
    checked!()
    await starting
    await stopping
    expect(downloads.progress()).toBeUndefined()
    expect(downloads.lastFailure()).toBeUndefined()
    expect(requests).toEqual([])
  })

  it('refuses a cancel once the unpacked model is being put in place, and installs it', async () => {
    let lateCancel: string | undefined
    const { downloads, directory, asset } = await fixture((archive) => serve(archive), {
      extract: async (input) => {
        await extractVoiceArchive(input)
        // Arrives just after unpacking ends, while the model is being put in place.
        setImmediate(() => { lateCancel = downloads.cancel('zipformer-en') })
      },
    })
    await downloads.start('zipformer-en')
    await downloads.settled()
    expect(lateCancel).toBe('installing')
    expect(downloads.lastFailure()).toBeUndefined()
    expect(await readdir(directory)).toEqual([asset.directory])
  })

  it('runs one download at a time, and refuses a model that is installed already', async () => {
    const { downloads } = await fixture((archive) => serve(archive, { chunks: 20, delayMs: 50 }), {
      installed: (id: SpeechModelId) => id === 'parakeet-ultra',
    })
    await downloads.start('zipformer-en')
    await expect(downloads.start('nemotron-streaming')).rejects.toMatchObject({
      statusCode: 409, message: 'development is already downloading Zipformer English',
    })
    await expect(downloads.start('parakeet-ultra')).rejects.toMatchObject({
      statusCode: 409, message: 'Parakeet Ultra is already installed on development',
    })
    downloads.cancel('zipformer-en')
    await downloads.settled()
  })

  it('fetches only over HTTPS, redirects included', async () => {
    const plain = await fixture((archive) => serve(archive), { allowHttp: false })
    await expect(plain.downloads.start('zipformer-en')).rejects.toMatchObject({ statusCode: 409, message: expect.stringContaining('HTTPS') })
    expect(plain.requests).toEqual([])

    const redirected = await fixture(() => (_request, response) => {
      response.writeHead(302, { location: 'file:///etc/passwd' })
      response.end()
    })
    await redirected.downloads.start('zipformer-en')
    await settledDownload(redirected.downloads)
    expect(redirected.downloads.lastFailure()?.message).toContain('redirected to an address that is not HTTPS')
  })

  it('writes every byte of a chunk the disk takes in parts', async () => {
    const written: number[] = []
    const write = vi.fn(async (buffer: Uint8Array, offset: number, length: number) => {
      const taken = Math.min(length, 3)
      written.push(...buffer.subarray(offset, offset + taken))
      return { bytesWritten: taken, buffer }
    })
    await fileWriter({ write, close: async () => undefined }).write(Uint8Array.from([1, 2, 3, 4, 5, 6, 7]))
    expect(written).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('fails rather than retrying forever when the disk takes none of a chunk', async () => {
    const write = vi.fn(async (buffer: Uint8Array) => ({ bytesWritten: 0, buffer }))
    await expect(fileWriter({ write, close: async () => undefined }).write(Uint8Array.from([1, 2])))
      .rejects.toThrow('The disk took none of the download')
  })

  it('removes what an interrupted download or delete left behind', async () => {
    const { downloads, directory } = await fixture((archive) => serve(archive))
    await mkdir(path.join(directory, '.staging-zipformer-en-abc123', 'tree'), { recursive: true })
    await mkdir(path.join(directory, '.trash-zipformer-en-def456'), { recursive: true })
    await mkdir(path.join(directory, 'sherpa-onnx-streaming-zipformer-en-20M-2023-02-17'), { recursive: true })
    await downloads.removeLeftovers()
    expect(await readdir(directory)).toEqual(['sherpa-onnx-streaming-zipformer-en-20M-2023-02-17'])
  })
})
