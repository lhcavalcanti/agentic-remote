import { readFileSync } from 'node:fs'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { speechModelFacts, speechModelIdSchema, type SpeechModelId } from '../shared/transcription-models.js'

const choiceSchema = z.object({
  schemaVersion: z.literal(1),
  modelId: speechModelIdSchema,
  /** The pinned build that was chosen; another build is not this choice. */
  version: z.string().min(1).max(200),
  chosenAt: z.iso.datetime({ offset: true }),
})

export interface SpeechModelChoice {
  modelId: SpeechModelId
  version: string
  chosenAt: string
}

/**
 * The model Settings chose for transcription on this computer. It lives
 * apart from the environment, which stays the default, so a release that
 * does not know the file ignores it and a rollback goes back to that default.
 */
export function speechModelChoiceFile(dataDirectory: string): string {
  return path.join(dataDirectory, 'transcription', 'active-model.json')
}

/** The choice, unless it is missing, unreadable, or names what this release does not run. */
export function readSpeechModelChoice(dataDirectory: string): SpeechModelChoice | undefined {
  let parsed: unknown
  try {
    parsed = JSON.parse(readFileSync(speechModelChoiceFile(dataDirectory), 'utf8'))
  } catch {
    return undefined
  }
  const choice = choiceSchema.safeParse(parsed)
  if (!choice.success || choice.data.version !== speechModelFacts(choice.data.modelId).version) return undefined
  const { modelId, version, chosenAt } = choice.data
  return { modelId, version, chosenAt }
}

export async function writeSpeechModelChoice(
  dataDirectory: string,
  choice: { modelId: SpeechModelId; chosenAt: string },
): Promise<void> {
  const file = speechModelChoiceFile(dataDirectory)
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 })
  const temporary = `${file}.${process.pid}.${Date.now()}.tmp`
  const content = {
    schemaVersion: 1,
    modelId: choice.modelId,
    version: speechModelFacts(choice.modelId).version,
    chosenAt: choice.chosenAt,
  }
  try {
    await writeFile(temporary, `${JSON.stringify(content, null, 2)}\n`, { mode: 0o600, flag: 'wx' })
    await rename(temporary, file)
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => undefined)
    throw error
  }
}
