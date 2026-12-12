import { execFile } from 'node:child_process'
import { lstat, mkdtemp, rmdir } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { isWithin } from './session-directory.js'

const execute = promisify(execFile)
type ValidateDirectory = (folder: string) => Promise<string>

function unavailable(message: string, cause?: unknown) {
  return Object.assign(new Error(message, { cause }), { statusCode: 409 })
}

export async function createSessionForkWorktree(cwd: string, validate: ValidateDirectory) {
  const git = async (folder: string, args: string[]) => (
    await execute('git', ['-C', folder, '-c', 'core.hooksPath=/dev/null', ...args], {
      timeout: 30_000, maxBuffer: 1024 * 1024,
    })
  ).stdout.trim()
  let repository: string
  let commit: string
  try {
    repository = await validate(await git(cwd, ['rev-parse', '--show-toplevel']))
    commit = await git(repository, ['rev-parse', '--verify', 'HEAD^{commit}'])
  } catch (error) {
    throw unavailable('New worktree needs a Git repository with a committed HEAD. Choose Same folder or commit first.', error)
  }
  if (!/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(commit) || !isWithin(repository, cwd)) {
    throw unavailable('Could not verify the parent repository for a worktree.')
  }
  const parent = await validate(path.dirname(repository))
  const container = await mkdtemp(path.join(parent, 'session-fork-'))
  const owner = await lstat(container)
  const checkout = path.join(container, 'checkout')
  let created = false
  const remove = async () => {
    const current = await lstat(container)
    if (current.dev !== owner.dev || current.ino !== owner.ino) {
      throw unavailable('The fork worktree directory changed and was left in place.')
    }
    if (created) {
      if (await validate(checkout) !== checkout ||
          await git(checkout, ['rev-parse', '--show-toplevel']) !== checkout ||
          await git(checkout, ['rev-parse', '--verify', 'HEAD']) !== commit ||
          await git(checkout, ['status', '--porcelain', '--untracked-files=all', '--ignored', '--ignore-submodules=none'])) {
        throw unavailable('The fork worktree changed and was left in place.')
      }
      await git(repository, ['worktree', 'remove', '--', checkout])
    }
    await rmdir(container)
  }
  try {
    await git(repository, ['worktree', 'add', '--detach', '--', checkout, commit])
    created = true
    const folder = await validate(path.join(checkout, path.relative(repository, cwd)))
    if (!isWithin(checkout, folder)) throw unavailable('Fork working directory is outside the worktree.')
    return { cwd: folder, remove }
  } catch (error) {
    try {
      await remove()
    } catch (cleanupError) {
      throw unavailable('Could not prepare the fork worktree; its files were left in place for review.', new AggregateError([error, cleanupError]))
    }
    throw unavailable('Could not prepare a worktree with the parent’s working directory.', error)
  }
}
