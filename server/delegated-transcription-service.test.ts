import { Readable } from 'node:stream'
import { describe, expect, it, vi } from 'vitest'
import type { AudioTranscription, ComputerSummary } from '../shared/contracts.js'
import { audioOwnerBinding, type AudioOwnerBinding } from '../shared/audio-owners.js'
import type { ComputerManager } from './computer-manager.js'
import { DelegatedTranscriptionService } from './delegated-transcription-service.js'
import { RemoteNodeClient } from './remote-node-client.js'
import {
  MAX_AUDIO_BYTES,
  TranscriptionError,
  type AudioUpload,
  type TranscriptionService,
} from './transcription-service.js'

function audio(
  content: Buffer | string = 'audio data',
  filename = 'idea.m4a',
  mimeType = 'audio/x-m4a',
): AudioUpload {
  return {
    filename,
    mimeType,
    stream: Readable.from([Buffer.from(content)]),
    truncated: () => false,
  }
}

function localService(
  transcript = 'Local transcript',
): TranscriptionService & { transcribe: ReturnType<typeof vi.fn> } {
  return {
    initialize: vi.fn(async () => undefined),
    stop: vi.fn(async () => undefined),
    transcribe: vi.fn(async () => ({ transcript, durationSeconds: 1 })),
  }
}

function manager(
  computers: ComputerSummary[],
  transcribeAudio: (
    owner: AudioOwnerBinding,
    filename: string,
    mimeType: string,
    data: Buffer,
    signal?: AbortSignal,
    assertOwner?: () => void,
  ) => Promise<AudioTranscription> = async () => ({
    transcript: 'Remote transcript',
    durationSeconds: 3,
  }),
): ComputerManager {
  return {
    listComputers: () => computers,
    findComputer: (nameOrId: string) =>
      computers.find(
        (computer) =>
          computer.id.toLowerCase() === nameOrId.trim().toLowerCase() ||
          computer.name.toLowerCase() === nameOrId.trim().toLowerCase(),
      ),
    transcribeAudio: vi.fn(transcribeAudio),
  } as unknown as ComputerManager
}

const workstation: ComputerSummary = {
  id: 'computer-1',
  name: 'workstation',
  isLocal: false,
  online: true,
  lifecycleGeneration: 'workstation-generation',
}

const hubComputer: ComputerSummary = {
  id: 'computer-hub',
  name: 'hub-host',
  isLocal: true,
  online: true,
  lifecycleGeneration: 'hub-generation',
}

describe('delegated transcription service', () => {
  it('sends the recording to the assigned computer', async () => {
    const local = localService()
    const hub = manager([hubComputer, workstation])
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'workstation',
      local,
    })

    await expect(service.transcribe(audio())).resolves.toEqual({
      transcript: 'Remote transcript',
      durationSeconds: 3,
    })
    expect(local.transcribe).not.toHaveBeenCalled()
    expect(hub.transcribeAudio).toHaveBeenCalledWith(
      audioOwnerBinding(workstation),
      'idea.m4a',
      'audio/x-m4a',
      Buffer.from('audio data'),
      expect.any(AbortSignal),
      expect.any(Function),
    )
  })

  it('matches the assigned computer by identifier and ignores case', async () => {
    const hub = manager([hubComputer, workstation])
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: ' COMPUTER-1 ',
      local: localService(),
    })

    await expect(service.transcribe(audio())).resolves.toMatchObject({
      transcript: 'Remote transcript',
    })
  })

  it('transcribes on the hub when it is the assigned computer', async () => {
    const local = localService()
    const hub = manager([hubComputer, workstation])
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'hub-host',
      local,
    })

    await expect(service.transcribe(audio())).resolves.toEqual({
      transcript: 'Local transcript',
      durationSeconds: 1,
    })
    expect(hub.transcribeAudio).not.toHaveBeenCalled()
  })

  it('reports an assignment that is not a paired computer', async () => {
    const service = new DelegatedTranscriptionService({
      manager: manager([hubComputer]),
      computerName: 'workstation',
      local: localService(),
    })

    await expect(service.transcribe(audio())).rejects.toMatchObject({
      statusCode: 409,
      message: expect.stringContaining('did not identify one paired computer'),
    })
  })

  it('reports an assigned computer that is offline', async () => {
    const service = new DelegatedTranscriptionService({
      manager: manager([hubComputer, { ...workstation, online: false, transcriptionViaHttp: false }]),
      computerName: 'workstation',
      local: localService(),
    })

    await expect(service.transcribe(audio())).rejects.toMatchObject({
      statusCode: 503,
      message: expect.stringContaining('offline'),
    })
  })

  it.each([true, undefined])('lets the transport verify recordings when legacy support is %s', async (transcriptionViaHttp) => {
    const computer = { ...workstation, online: false, transcriptionViaHttp }
    const hub = manager([hubComputer, computer])
    const service = new DelegatedTranscriptionService({ manager: hub, computerName: computer.name, local: localService() })
    await expect(service.transcribe(audio())).resolves.toMatchObject({ transcript: 'Remote transcript' })
  })

  it('rejects an unsupported audio type before it crosses the network', async () => {
    const hub = manager([hubComputer, workstation])
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'workstation',
      local: localService(),
    })

    await expect(
      service.transcribe(audio('data', 'notes.pdf', 'application/pdf')),
    ).rejects.toMatchObject({ statusCode: 415 })
    expect(hub.transcribeAudio).not.toHaveBeenCalled()
  })

  it('rejects a recording larger than the shared limit', async () => {
    const hub = manager([hubComputer, workstation])
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'workstation',
      local: localService(),
    })
    const oversized: AudioUpload = {
      filename: 'long.m4a',
      mimeType: 'audio/x-m4a',
      stream: Readable.from([
        Buffer.alloc(MAX_AUDIO_BYTES),
        Buffer.alloc(1024),
      ]),
      truncated: () => false,
    }

    await expect(service.transcribe(oversized)).rejects.toMatchObject({
      statusCode: 413,
    })
    expect(hub.transcribeAudio).not.toHaveBeenCalled()
  })

  it('rejects a truncated recording', async () => {
    const service = new DelegatedTranscriptionService({
      manager: manager([hubComputer, workstation]),
      computerName: 'workstation',
      local: localService(),
    })

    await expect(
      service.transcribe({ ...audio(), truncated: () => true }),
    ).rejects.toMatchObject({ statusCode: 413 })
  })

  it('keeps the status code the assigned computer reported', async () => {
    const hub = manager([hubComputer, workstation], async () => {
      throw Object.assign(new Error('Whisper is not installed'), {
        statusCode: 503,
      })
    })
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'workstation',
      local: localService(),
    })

    await expect(service.transcribe(audio())).rejects.toMatchObject({
      statusCode: 503,
      message: expect.stringContaining('Whisper is not installed'),
    })
  })

  it('explains that an older computer cannot transcribe yet', async () => {
    const hub = manager([hubComputer, workstation], async () => {
      throw Object.assign(new Error('Not found'), { statusCode: 404 })
    })
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'workstation',
      local: localService(),
    })

    await expect(service.transcribe(audio())).rejects.toMatchObject({
      statusCode: 409,
      message: expect.stringContaining('does not transcribe audio yet'),
    })
  })

  it('reports an unreachable computer as a gateway failure', async () => {    const hub = manager([hubComputer, workstation], async () => {
      throw new Error('fetch failed')
    })
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'workstation',
      local: localService(),
    })

    await expect(service.transcribe(audio())).rejects.toMatchObject({
      statusCode: 502,
    })
  })

  it('forwards a second recording for the assigned computer to queue and refuses a third', async () => {
    const releases: Array<() => void> = []
    const hub = manager([hubComputer, workstation], async () => {
      await new Promise<void>((resolve) => {
        releases.push(resolve)
      })
      return { transcript: 'Remote transcript', durationSeconds: 3 }
    })
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'workstation',
      local: localService(),
    })

    const first = service.transcribe(audio())
    const second = service.transcribe(audio())
    await vi.waitFor(() => expect(releases).toHaveLength(2))
    await expect(service.transcribe(audio())).rejects.toMatchObject({
      statusCode: 429,
    })
    for (const release of releases) release()
    await expect(Promise.all([first, second])).resolves.toMatchObject([
      { transcript: 'Remote transcript' },
      { transcript: 'Remote transcript' },
    ])
  })

  it('cancels the in-flight request when the caller aborts', async () => {
    const observed: AbortSignal[] = []
    const hub = manager([hubComputer, workstation], async (
      _computerId,
      _filename,
      _mimeType,
      _data,
      signal,
    ) => {
      if (signal) {
        observed.push(signal)
      }
      await new Promise((resolve) => setTimeout(resolve, 50))
      throw new TranscriptionError('Audio transcription was cancelled', 499)
    })
    const service = new DelegatedTranscriptionService({
      manager: hub,
      computerName: 'workstation',
      local: localService(),
    })
    const controller = new AbortController()

    const pending = service.transcribe(audio(), controller.signal)
    await vi.waitFor(() => expect(observed).toHaveLength(1))
    controller.abort()
    await expect(pending).rejects.toMatchObject({ statusCode: 499 })
    expect(observed[0]?.aborted).toBe(true)
  })

  it('stops the local service it wraps', async () => {
    const local = localService()
    const service = new DelegatedTranscriptionService({
      manager: manager([hubComputer, workstation]),
      computerName: 'workstation',
      local,
    })

    await service.initialize()
    await service.stop()
    expect(local.initialize).toHaveBeenCalled()
    expect(local.stop).toHaveBeenCalled()
  })

  it('sends no recording after the selected pairing is replaced during upload', async () => {
    const computers = [hubComputer, workstation]
    let release!: () => void
    let reading!: () => void
    const started = new Promise<void>((resolve) => {
      reading = resolve
    })
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const upload = audio()
    upload.stream = Readable.from((async function* () {
      yield Buffer.from('first')
      reading()
      await gate
      yield Buffer.from('second')
    })())
    const hub = manager(computers)
    const service = new DelegatedTranscriptionService({
      manager: hub,
      owner: () => audioOwnerBinding(workstation),
      local: localService(),
    })

    const pending = service.transcribe(upload)
    await started
    computers[1] = {
      ...workstation,
      lifecycleGeneration: 'replacement-generation',
    }
    release()

    await expect(pending).rejects.toMatchObject({ statusCode: 409 })
    expect(hub.transcribeAudio).not.toHaveBeenCalled()
  })

  it('refuses captured audio after selecting another transcription computer', async () => {
    const hub = manager([hubComputer, workstation])
    const local = localService()
    const service = new DelegatedTranscriptionService({
      manager: hub, local, owner: () => audioOwnerBinding(hubComputer),
    })

    await expect(service.transcribe({ ...audio(), expectedOwner: audioOwnerBinding(workstation) }))
      .rejects.toMatchObject({ statusCode: 409 })
    expect(local.transcribe).not.toHaveBeenCalled()
    expect(hub.transcribeAudio).not.toHaveBeenCalled()
  })

  it.each([
    ['the selection changes', 409],
    ['the selected computer goes offline', 503],
  ])('sends no audio if %s during the remote identity read', async (change, statusCode) => {
    let provideInfo!: (response: Response) => void
    const info = new Promise<Response>((resolve) => { provideInfo = resolve })
    const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(info)
      .mockImplementation(async () => Response.json({ transcript: 'Unexpected audio', durationSeconds: 1 }))
    const client = new RemoteNodeClient({
      id: workstation.id, baseUrl: 'http://fixture.invalid', name: workstation.name, token: 'synthetic-only',
    }, vi.fn())
    let owner = audioOwnerBinding(workstation)
    const computers = [hubComputer, workstation]
    const hub = manager(computers, (_owner, filename, mimeType, data, signal, assertOwner) =>
      client.transcribe(filename, mimeType, data, signal, assertOwner))
    const service = new DelegatedTranscriptionService({ manager: hub, local: localService(), owner: () => owner })
    const pending = service.transcribe(audio()).catch((error: unknown) => error)
    const ready = () => Response.json({ id: workstation.id, name: workstation.name, version: 'test' })
    try {
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
      if (change === 'the selection changes') owner = audioOwnerBinding(hubComputer)
      else computers[1] = { ...workstation, online: false, transcriptionViaHttp: false }
      provideInfo(ready())
      expect(await pending).toMatchObject({ statusCode })
      expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
    } finally {
      provideInfo(ready())
      await pending
      client.stop()
      fetch.mockRestore()
    }
  })
})
