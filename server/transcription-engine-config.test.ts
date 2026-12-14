import { chmod, mkdir, mkdtemp, rm, utimes, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  installedParakeetModelDirectory,
  PARAKEET_MODEL_FILES,
  parakeetSetupFailureRecord,
  readTranscriptionEngineConfig,
  transcriptionWorkerThreads,
} from './transcription-engine-config.js'

const dataDirectory = '/srv/agentic-remote'
const installedModelDirectory = path.join(
  dataDirectory,
  'models/oracle-voice/active/parakeet-ultra',
  'sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8',
)
const directories: string[] = []

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true })))
})

async function temporaryDirectory(): Promise<string> {
  const parent = path.join(process.cwd(), '.agentic-remote')
  await mkdir(parent, { recursive: true })
  const directory = await mkdtemp(path.join(parent, 'engine-config-test-'))
  directories.push(directory)
  return directory
}

async function writeModel(directory: string, files: readonly string[] = PARAKEET_MODEL_FILES) {
  await mkdir(directory, { recursive: true })
  await Promise.all(files.map((file) => writeFile(path.join(directory, file), 'model')))
}

/** A data directory where `voice-install parakeet-ultra` activated the model. */
async function installedModel(files: readonly string[] = PARAKEET_MODEL_FILES): Promise<string> {
  const directory = await temporaryDirectory()
  await writeModel(installedParakeetModelDirectory(directory), files)
  return directory
}

describe('automatic transcription engine', () => {
  it.each([undefined, '', '   ', 'auto', ' AUTO '])(
    'chooses Parakeet for %j when the installed model is present',
    async (engine) => {
      const data = await installedModel()
      const modelDirectory = installedParakeetModelDirectory(data)

      expect(readTranscriptionEngineConfig(
        { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: engine },
        data,
        8,
      )).toEqual({
        engine: 'parakeet',
        parakeet: { modelDirectory, threads: 4 },
        automatic: { modelDirectory },
      })
    },
  )

  it.each([undefined, '', 'auto'])('leaves voice unavailable for %j when no model is installed', (engine) => {
    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: engine },
      dataDirectory,
      8,
    )).toEqual({
      engine: 'unavailable',
      automatic: { modelDirectory: installedModelDirectory, missingFile: 'encoder.int8.onnx' },
    })
  })

  it('reports the missing model file', async () => {
    const data = await installedModel(PARAKEET_MODEL_FILES.filter((file) => file !== 'tokens.txt'))

    expect(readTranscriptionEngineConfig({}, data, 8)).toEqual({
      engine: 'unavailable',
      automatic: {
        modelDirectory: installedParakeetModelDirectory(data),
        missingFile: 'tokens.txt',
      },
    })
  })

  it.skipIf(process.getuid?.() === 0)('leaves voice unavailable when the model directory cannot be read', async () => {
    const data = await installedModel()
    const modelDirectory = installedParakeetModelDirectory(data)
    await chmod(modelDirectory, 0o000)
    try {
      expect(readTranscriptionEngineConfig({}, data, 8)).toEqual({
        engine: 'unavailable',
        automatic: { modelDirectory, missingFile: 'encoder.int8.onnx' },
      })
    } finally {
      await chmod(modelDirectory, 0o700)
    }
  })

  it('leaves automatic voice unavailable while the last setup could not verify the installed model', async () => {
    const data = await installedModel()
    const record = parakeetSetupFailureRecord(data)
    await mkdir(path.dirname(record), { recursive: true })
    await writeFile(record, 'voice profile integrity check failed: parakeet-ultra 1\n')
    // setup records a failure after the profile was last activated
    await utimes(path.dirname(installedParakeetModelDirectory(data)), new Date(1_000_000), new Date(1_000_000))

    expect(readTranscriptionEngineConfig({}, data, 8)).toEqual({
      engine: 'unavailable',
      automatic: { modelDirectory: installedParakeetModelDirectory(data), setupFailed: true },
    })
    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'parakeet' },
      data,
      8,
    )).toMatchObject({ engine: 'parakeet' })
  })

  it('chooses Parakeet again once the model is activated after the failure', async () => {
    const data = await installedModel()
    const record = parakeetSetupFailureRecord(data)
    await mkdir(path.dirname(record), { recursive: true })
    await writeFile(record, 'download failed after 3 attempts for parakeet-ultra\n')
    await utimes(record, new Date(1_000_000), new Date(1_000_000))

    expect(readTranscriptionEngineConfig({}, data, 8)).toMatchObject({
      engine: 'parakeet',
      automatic: { modelDirectory: installedParakeetModelDirectory(data) },
    })
  })

  it('chooses Parakeet from a configured model directory that holds a model', async () => {
    const data = await temporaryDirectory()
    await writeModel(path.join(data, 'models/parakeet'))

    expect(readTranscriptionEngineConfig(
      {
        AGENTIC_REMOTE_PARAKEET_MODEL_DIR: 'models/parakeet',
        AGENTIC_REMOTE_PARAKEET_THREADS: '2',
      },
      data,
      8,
    )).toEqual({
      engine: 'parakeet',
      parakeet: { modelDirectory: path.join(data, 'models/parakeet'), threads: 2 },
      automatic: { modelDirectory: path.join(data, 'models/parakeet') },
    })
  })

  it('leaves a configured model directory to its own files after a failed setup', async () => {
    const data = await installedModel()
    const record = parakeetSetupFailureRecord(data)
    await mkdir(path.dirname(record), { recursive: true })
    await writeFile(record, 'download failed after 3 attempts for parakeet-ultra\n')
    await writeModel(path.join(data, 'models/parakeet'))

    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_PARAKEET_MODEL_DIR: 'models/parakeet' },
      data,
      8,
    )).toMatchObject({ engine: 'parakeet' })
  })

  it('keeps to a configured model directory that lacks the model', async () => {
    const data = await installedModel()
    const configured = path.join(data, 'models/parakeet')
    await writeModel(configured, PARAKEET_MODEL_FILES.filter((file) => file !== 'joiner.int8.onnx'))

    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_PARAKEET_MODEL_DIR: configured },
      data,
      8,
    )).toEqual({
      engine: 'unavailable',
      automatic: { modelDirectory: configured, missingFile: 'joiner.int8.onnx' },
    })
  })

  it('reads Parakeet threads only when it chooses Parakeet', async () => {
    const data = await installedModel()

    expect(() => readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_PARAKEET_THREADS: 'x' },
      data,
      8,
    )).toThrow('AGENTIC_REMOTE_PARAKEET_THREADS must be an integer from 1 to 16')
    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_PARAKEET_THREADS: 'x' },
      dataDirectory,
      8,
    )).toMatchObject({ engine: 'unavailable' })
  })

  it('gives a model chosen in Settings the configured threads, or the default where the setting is unusable', () => {
    expect(transcriptionWorkerThreads({ AGENTIC_REMOTE_PARAKEET_THREADS: '2' }, 8)).toBe(2)
    // Without Parakeet nothing else reads it, so it must not stop the server.
    expect(transcriptionWorkerThreads({ AGENTIC_REMOTE_PARAKEET_THREADS: 'x' }, 8)).toBe(4)
    expect(transcriptionWorkerThreads({}, 2)).toBe(2)
  })
})

describe('explicit transcription engine', () => {
  it('uses the installed Parakeet model even when the retired engine is named', async () => {
    const data = await installedModel()

    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'whisper' },
      data,
      8,
    )).toMatchObject({ engine: 'parakeet' })
  })

  it('accepts the engine names irrespective of case', () => {
    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'WHISPER' },
      dataDirectory,
      8,
    )).toMatchObject({ engine: 'unavailable' })
    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: ' Parakeet ' },
      dataDirectory,
      8,
    )).toEqual({
      engine: 'parakeet',
      parakeet: { modelDirectory: installedModelDirectory, threads: 4 },
    })
  })

  it('defaults Parakeet to at most four threads', () => {
    expect(readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'parakeet' },
      dataDirectory,
      2,
    )).toMatchObject({ parakeet: { threads: 2 } })
  })

  it('rejects any other engine at startup', () => {
    expect(() => readTranscriptionEngineConfig(
      { AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'gpu' },
      dataDirectory,
      8,
    )).toThrow('AGENTIC_REMOTE_TRANSCRIPTION_ENGINE must be auto or parakeet')
  })

  it.each(['0', '17', 'x', '2.5'])('rejects %j Parakeet threads', (threads) => {
    expect(() => readTranscriptionEngineConfig(
      {
        AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'parakeet',
        AGENTIC_REMOTE_PARAKEET_THREADS: threads,
      },
      dataDirectory,
      8,
    )).toThrow('AGENTIC_REMOTE_PARAKEET_THREADS must be an integer from 1 to 16')
  })

  it('uses configured threads and an absolute model directory as given', () => {
    expect(readTranscriptionEngineConfig(
      {
        AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'parakeet',
        AGENTIC_REMOTE_PARAKEET_THREADS: ' 16 ',
        AGENTIC_REMOTE_PARAKEET_MODEL_DIR: '  /opt/models/parakeet  ',
      },
      dataDirectory,
      2,
    )).toEqual({
      engine: 'parakeet',
      parakeet: { modelDirectory: '/opt/models/parakeet', threads: 16 },
    })
  })

  it('resolves a relative model directory against the data directory', () => {
    expect(readTranscriptionEngineConfig(
      {
        AGENTIC_REMOTE_TRANSCRIPTION_ENGINE: 'parakeet',
        AGENTIC_REMOTE_PARAKEET_MODEL_DIR: 'models/parakeet',
      },
      dataDirectory,
      8,
    )).toMatchObject({
      parakeet: { modelDirectory: path.join(dataDirectory, 'models/parakeet') },
    })
  })

})
