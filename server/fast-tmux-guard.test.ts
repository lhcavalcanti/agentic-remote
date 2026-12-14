import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, it } from 'vitest'

const guardModule = new URL('./fast-tmux-guard.ts', import.meta.url)

it.each([
  ['async PATH lookup', `await assert.rejects(async () => run('tmux', [], { env: { PATH: fixture } }), denied)`],
  ['synchronous absolute path', `assert.throws(() => spawnSync(join(fixture, 'tmux')), denied)`],
  ['shell with a replacement PATH', `assert.throws(() => execSync('tmux', { env: { PATH: fixture }, stdio: 'pipe' }), denied)`],
])('blocks unmocked tmux via %s', (_label, probe) => {
  const fixture = mkdtempSync(path.join(tmpdir(), 'fast-tmux-guard-test-'))
  try {
    writeFileSync(path.join(fixture, 'tmux'), '#!/bin/sh\n: > "$0.executed"\n', { mode: 0o700 })
    const program = `
      import assert from 'node:assert/strict'
      import { execFile, execSync, spawnSync } from 'node:child_process'
      import { existsSync } from 'node:fs'
      import { join } from 'node:path'
      import { promisify } from 'node:util'
      import { installFastTmuxGuard } from ${JSON.stringify(guardModule.href)}
      const fixture = process.env.PATH
      const run = promisify(execFile)
      const denied = /fast project blocked an unmocked tmux command/
      const checkAndRestore = installFastTmuxGuard()
      ${probe}
      assert.equal(existsSync(join(fixture, 'tmux.executed')), false)
      assert.throws(checkAndRestore, denied)
    `
    const result = () => execFileSync(process.execPath, [
      '--experimental-strip-types', '--input-type=module', '-e', program,
    ], {
      env: { ...process.env, PATH: fixture },
      stdio: 'pipe',
    })
    expect(result).not.toThrow()
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})
