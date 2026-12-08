import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it } from 'vitest'
import { extractVoiceArchive, VOICE_ARCHIVE_EXTRACTOR } from './speech-model-archive.js'

const exec = promisify(execFile)
const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function root(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'speech-model-archive-'))
  roots.push(directory)
  return directory
}

/** A tar.bz2 of one top-level directory, and the pinned counts for it. */
async function archive(base: string, files: Record<string, string | Buffer>, extra?: (top: string) => Promise<void>) {
  const source = path.join(base, 'source')
  const top = path.join(source, 'model-v1')
  await mkdir(top, { recursive: true })
  let bytes = 0
  for (const [name, content] of Object.entries(files)) {
    await writeFile(path.join(top, name), content)
    bytes += Buffer.byteLength(content)
  }
  await extra?.(top)
  const file = path.join(base, 'model.tar.bz2')
  await exec('tar', ['-cjf', file, '-C', source, 'model-v1'])
  return { file, bytes, entries: Object.keys(files).length + 1 }
}

describe('voice archive extraction', () => {
  it('runs the very checks voice-install applies', async () => {
    const script = await readFile(new URL('../bin/agentic-remote', import.meta.url), 'utf8')
    const body = script.slice(script.indexOf('voice_extract_archive() {'))
    const heredoc = body.slice(body.indexOf("<<'PY'\n") + "<<'PY'\n".length, body.indexOf('\nPY\n'))
    expect(heredoc.length).toBeGreaterThan(1_000)
    expect(VOICE_ARCHIVE_EXTRACTOR).toBe(`${heredoc}\n`)
  })

  it('unpacks an archive that matches its pinned entry count and size', async () => {
    const base = await root()
    const { file, bytes, entries } = await archive(base, { 'tokens.txt': 'a b c', 'encoder.onnx': Buffer.alloc(2048, 7) })
    const destination = path.join(base, 'tree')
    await extractVoiceArchive({ archive: file, type: 'tar.bz2', destination, expectedBytes: bytes, expectedEntries: entries })
    expect((await readdir(path.join(destination, 'model-v1'))).sort()).toEqual(['encoder.onnx', 'tokens.txt'])
    expect(await readFile(path.join(destination, 'model-v1', 'tokens.txt'), 'utf8')).toBe('a b c')
  })

  it('refuses links and archives that differ from what was pinned', async () => {
    const base = await root()
    const linked = await archive(base, { 'tokens.txt': 'a b c' }, (top) => symlink('/etc/passwd', path.join(top, 'escape')))
    await expect(extractVoiceArchive({
      archive: linked.file, type: 'tar.bz2', destination: path.join(base, 'linked'), expectedBytes: linked.bytes, expectedEntries: linked.entries + 1,
    })).rejects.toThrow('voice archives may contain only regular files and directories')

    const other = await root()
    const plain = await archive(other, { 'tokens.txt': 'a b c' })
    await expect(extractVoiceArchive({
      archive: plain.file, type: 'tar.bz2', destination: path.join(other, 'short'), expectedBytes: plain.bytes, expectedEntries: plain.entries + 1,
    })).rejects.toThrow(`archive entry count mismatch: expected ${plain.entries + 1}, got ${plain.entries}`)
    await expect(extractVoiceArchive({
      archive: plain.file, type: 'tar.bz2', destination: path.join(other, 'large'), expectedBytes: plain.bytes - 1, expectedEntries: plain.entries,
    })).rejects.toThrow(`archive expanded bytes exceed pinned ${plain.bytes - 1}`)
  })

  it('stops unpacking when cancelled', async () => {
    const base = await root()
    const { file, bytes, entries } = await archive(base, { 'encoder.onnx': Buffer.alloc(64 * 1024 * 1024) })
    const controller = new AbortController()
    const extracting = extractVoiceArchive({
      archive: file, type: 'tar.bz2', destination: path.join(base, 'tree'), expectedBytes: bytes, expectedEntries: entries, signal: controller.signal,
    })
    controller.abort()
    await expect(extracting).rejects.toMatchObject({ name: 'AbortError' })
  })
})
