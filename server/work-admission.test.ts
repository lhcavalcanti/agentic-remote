import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const exec = promisify(execFile)
const script = path.resolve('bin/agentic-remote-admission')
const fixtureRunner = `
import pathlib, runpy, sys
program = runpy.run_path(sys.argv[1])
def capacity(scratch, peak, reserve):
    if sys.argv[2] == "-":
        return None
    return program["read_capacity"](scratch, peak, reserve, proc_root=pathlib.Path(sys.argv[2]))
sys.exit(program["main"](sys.argv[3:], capacity=capacity))
`

describe.skipIf(process.platform !== 'linux')('heavy-work admission', () => {
  let directory: string
  let lock: string
  let order: string
  const children: ChildProcess[] = []

  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'work-admission-'))
    lock = path.join(directory, 'gate.lock')
    order = path.join(directory, 'order')
  })

  afterEach(async () => {
    for (const child of children.splice(0)) {
      if (child.exitCode !== null || child.signalCode !== null) continue
      const exited = once(child, 'exit')
      child.kill('SIGTERM')
      await exited
    }
    await rm(directory, { force: true, recursive: true })
  })

  function args(job: string, label: string, wait: string, proc = '-') {
    return ['-c', fixtureRunner, script, proc, 'run', '--lock', lock,
      '--class', job, '--peak-mib', '128', '--reserve-mib', '128', '--scratch', directory,
      '--timeout', wait, '--', 'bash', '-c', 'printf "%s\\n" "$1" >>"$2"', 'fixture', label, order]
  }

  async function legacyHolder() {
    const child = spawn('flock', ['-F', lock, 'bash', '-c', 'echo held; read -r input'])
    children.push(child)
    await once(child.stdout, 'data')
    return child
  }

  async function status() {
    const result = await exec('python3', [script, 'status', '--lock', lock])
    return JSON.parse(result.stdout)
  }

  function waiting(job: string, label: string) {
    const child = spawn('python3', args(job, label, '8'))
    children.push(child)
    return once(child, 'exit')
  }

  it('does not bypass an existing legacy flock in no-wait mode', async () => {
    await legacyHolder()
    await expect(exec('python3', args('gate', 'forbidden', '0'))).rejects.toMatchObject({ code: 75 })
    await expect(readFile(order)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('places promotion before gates and preserves FIFO among worker checks', async () => {
    const holder = await legacyHolder()
    const worker1 = waiting('worker', 'first worker')
    await vi.waitFor(async () => expect((await status()).waiting.worker).toBe(1), { timeout: 5000 })
    const worker2 = waiting('worker', 'second worker')
    const gate = waiting('gate', 'gate')
    const promotion = waiting('promotion', 'promotion')
    await vi.waitFor(async () => expect((await status()).waiting).toEqual({ promotion: 1, gate: 1, worker: 2, supervisor: 0 }), { timeout: 5000 })
    holder.stdin!.end('\n')
    expect(await Promise.all([worker1, worker2, gate, promotion])).toEqual([[0, null], [0, null], [0, null], [0, null]])
    expect(await readFile(order, 'utf8')).toBe('promotion\ngate\nfirst worker\nsecond worker\n')
    expect((await status()).waiting).toEqual({ promotion: 0, gate: 0, worker: 0, supervisor: 0 })
  })

  it('defers under sustained memory pressure even if MemAvailable covers the declared peak', async () => {
    await writeFile(path.join(directory, 'meminfo'), 'MemAvailable: 8192000 kB\nSwapTotal: 4194304 kB\nSwapFree: 0 kB\n')
    await mkdir(path.join(directory, 'pressure'))
    await writeFile(path.join(directory, 'pressure', 'memory'), 'some avg10=8.00 avg60=5.00 avg300=0.00 total=42\nfull avg10=5.00 avg60=2.00 avg300=0.00 total=14\n')
    await expect(exec('python3', args('worker', 'forbidden', '0', directory)))
      .rejects.toMatchObject({ code: 75, stderr: expect.stringContaining('memory-pressure') })
    await expect(readFile(order)).rejects.toMatchObject({ code: 'ENOENT' })
    await writeFile(path.join(directory, 'pressure', 'memory'), 'full avg10=0.00 avg60=0.00 avg300=0.00 total=14\n')
    await exec('python3', args('worker', 'cold swap admitted', '0', directory))
    expect(await readFile(order, 'utf8')).toBe('cold swap admitted\n')
  })

  it('leaves the gate lease on the caller’s existing descriptor after the helper exits', async () => {
    const result = await exec('bash', ['-euc', `
      exec 9>"$1"
      python3 -c "$2" "$3" - acquire --lock "$1" --fd 9 --owner-pid "$$" \\
        --class gate --peak-mib 128 --scratch "$4" --timeout 0
      if flock -n "$1" true; then exit 99; fi
      echo held
    `, 'fixture', lock, fixtureRunner, script, directory])
    expect(result.stdout).toBe('held\n')
    await exec('flock', ['-n', lock, 'true'])
  })

  it('excludes a dead waiter without making the legacy holder’s lease available', async () => {
    const holder = await legacyHolder()
    const child = spawn('python3', args('promotion', 'abandoned', '8'))
    children.push(child)
    const exited = once(child, 'exit')
    await vi.waitFor(async () => expect((await status()).waiting.promotion).toBe(1), { timeout: 5000 })
    child.kill('SIGKILL')
    await exited
    expect((await status()).waiting.promotion).toBe(0)
    await expect(exec('python3', args('worker', 'forbidden', '0'))).rejects.toMatchObject({ code: 75 })
    holder.stdin!.end('\n')
    await exec('python3', args('gate', 'replacement', '8'))
    expect(await readFile(order, 'utf8')).toBe('replacement\n')
  })

  it('refuses to take over from a malformed queue rather than treating it as a different boot', async () => {
    await writeFile(`${lock}.queue.json`, JSON.stringify({ version: 1, tickets: [] }))
    await expect(exec('python3', args('promotion', 'forbidden', '0'))).rejects.toMatchObject({ code: 1 })
    await expect(readFile(order)).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
