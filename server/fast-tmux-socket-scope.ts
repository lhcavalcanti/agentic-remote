import { mkdtempSync, readdirSync, realpathSync, rmdirSync, watch } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { TestProject } from 'vitest/node'

export const fastTmuxSocketKey = 'fastTmuxSocketRoot'

declare module 'vitest' {
  interface ProvidedContext {
    [fastTmuxSocketKey]: string
  }
}

export function createFastTmuxSocketScope(parent = process.env.TMUX_TMPDIR || tmpdir()) {
  const prefix = path.join(realpathSync(parent), 'fast-')
  const socket = path.join(`${prefix}XXXXXX`, `tmux-${process.getuid?.()}`, 'default')
  if (Buffer.byteLength(socket) > 107) {
    throw new Error('The fast tmux scratch socket path is too long; use a shorter TMUX_TMPDIR.')
  }
  const directory = mkdtempSync(prefix)
  let touched = false
  const changes = watch(directory, { persistent: false }, () => { touched = true })
  return {
    directory,
    finish() {
      changes.close()
      const empty = readdirSync(directory).length === 0
      if (empty) rmdirSync(directory)
      if (touched || !empty) {
        throw new Error(`Unexpected activity in the fast tmux scratch socket namespace: ${directory}`)
      }
    },
  }
}

export default function setup(project: TestProject): void {
  const scope = createFastTmuxSocketScope()
  project.provide(fastTmuxSocketKey, scope.directory)
  project.vitest.onClose(async () => scope.finish())
}
