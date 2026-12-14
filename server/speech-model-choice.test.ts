import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readSpeechModelChoice, speechModelChoiceFile, writeSpeechModelChoice } from './speech-model-choice.js'

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function data(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'speech-model-choice-'))
  roots.push(root)
  return root
}

describe('the chosen speech-to-text model', () => {
  it('is kept in its own small file, owner-only, written whole', async () => {
    const root = await data()
    expect(readSpeechModelChoice(root)).toBeUndefined()
    await writeSpeechModelChoice(root, { modelId: 'zipformer-en', chosenAt: '2026-12-08T04:00:00.000Z' })
    expect(readSpeechModelChoice(root)).toEqual({
      modelId: 'zipformer-en', version: 'sherpa-onnx-streaming-zipformer-en-20M-2023-02-17', chosenAt: '2026-12-08T04:00:00.000Z',
    })
    const file = speechModelChoiceFile(root)
    expect(file).toBe(path.join(root, 'transcription', 'active-model.json'))
    expect((await stat(file)).mode & 0o777).toBe(0o600)
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ schemaVersion: 1, modelId: 'zipformer-en' })
  })

  it('is ignored when unreadable, of another format, or for a model or build this release does not run', async () => {
    const root = await data()
    const file = speechModelChoiceFile(root)
    await mkdir(path.dirname(file), { recursive: true })
    const valid = { schemaVersion: 1, modelId: 'zipformer-en', version: 'sherpa-onnx-streaming-zipformer-en-20M-2023-02-17', chosenAt: '2026-12-08T04:00:00.000Z' }
    for (const content of [
      '{not json',
      JSON.stringify({ ...valid, schemaVersion: 2 }),
      JSON.stringify({ ...valid, modelId: 'whisper-small' }),
      JSON.stringify({ ...valid, version: 'sherpa-onnx-streaming-zipformer-en-20M-2022-01-01' }),
    ]) {
      await writeFile(file, content)
      expect(readSpeechModelChoice(root), content).toBeUndefined()
    }
  })
})
