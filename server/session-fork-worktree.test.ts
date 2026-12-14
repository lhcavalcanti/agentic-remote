import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, it } from 'vitest'
import { isWithin } from './session-directory.js'
import { createSessionForkWorktree } from './session-fork-worktree.js'

const execute = promisify(execFile)

it('copies committed files in the matching subfolder and leaves a dirty child intact', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'ar-fork-git-'))
  try {
    const repo = path.join(root, 'source')
    const cwd = path.join(repo, 'notes')
    const source = path.join(cwd, 'plan.txt')
    const git = (...args: string[]) => execute('git', ['-C', repo, ...args])
    await mkdir(cwd, { recursive: true })
    await git('init')
    await writeFile(source, 'Committed plan')
    await git('add', '--', 'notes/plan.txt')
    await git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-m', 'Add plan')
    await writeFile(source, 'Parent edits')
    const validate = async (input: string) => {
      const folder = await realpath(input)
      if (!isWithin(root, folder)) throw new Error('Outside allowed root')
      return folder
    }

    const fork = await createSessionForkWorktree(cwd, validate)
    expect(path.basename(fork.cwd)).toBe('notes')
    expect(fork.cwd).not.toBe(cwd)
    expect(await readFile(path.join(fork.cwd, 'plan.txt'), 'utf8')).toBe('Committed plan')
    expect(await readFile(source, 'utf8')).toBe('Parent edits')
    await writeFile(path.join(fork.cwd, 'plan.txt'), 'Child edits')
    await expect(fork.remove()).rejects.toThrow('was left in place')
    expect(await readFile(path.join(fork.cwd, 'plan.txt'), 'utf8')).toBe('Child edits')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
