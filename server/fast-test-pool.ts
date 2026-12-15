import { fork, type ChildProcess } from 'node:child_process'
import { EventEmitter, once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, statSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { PoolRunnerInitializer, PoolWorker, WorkerRequest } from 'vitest/node'
import { fastTmuxSocketKey } from './fast-tmux-socket-scope.js'

const name = 'tmux-isolated-forks'
const lifetimeDescriptor = 4
const launcher = path.join(import.meta.dirname, 'fast-test-bin', 'worker')
const workspace = realpathSync(path.join(import.meta.dirname, '..'))

interface WorkerOptions {
  entrypoint: string
  root: string
  socketRoot: string
  env: NodeJS.ProcessEnv
  execArgv: string[]
  stdout: NodeJS.WritableStream
  stderr: NodeJS.WritableStream
  report: (error: Error) => void
}

class IsolatedFastWorker implements PoolWorker {
  readonly name = name
  readonly cacheFs = true
  private readonly options: WorkerOptions
  private readonly events = new EventEmitter()
  private child?: ChildProcess
  private closed?: Promise<unknown[]>
  private directory?: string
  private shortScratch?: string

  constructor(options: WorkerOptions) {
    this.options = options
  }

  on(event: string, callback: Parameters<PoolWorker['on']>[1]) {
    this.events.on(event, callback)
  }

  off(event: string, callback: Parameters<PoolWorker['off']>[1]) {
    this.events.off(event, callback)
  }

  send(message: WorkerRequest) {
    this.child!.send(message)
  }

  deserialize(data: unknown) {
    return data
  }

  canReuse() {
    return false
  }

  async start() {
    const { entrypoint, env, execArgv, root, socketRoot, stdout, stderr } = this.options
    if (realpathSync(root) !== workspace) {
      throw new Error('The fast tmux guard requires the Agentic Remote workspace as its project root.')
    }
    const tempRoot = realpathSync(tmpdir())
    if (tempRoot.includes(path.delimiter) || path.dirname(launcher).includes(path.delimiter)) {
      throw new Error('The fast tmux guard requires paths that do not contain the PATH delimiter.')
    }
    if (!socketRoot || !path.isAbsolute(socketRoot)) {
      throw new Error('Fast workers require a private tmux scratch socket namespace.')
    }
    this.directory = mkdtempSync(path.join(tempRoot, 'fast-test-worker-'))
    this.shortScratch = mkdtempSync('/tmp/ar-fast-')
    const scratch = path.join(this.directory, 'tmp')
    mkdirSync(scratch)
    // Keep Unix socket paths short without moving tests' writable storage off disk.
    const shortTemp = path.join(this.shortScratch, 'tmp')
    symlinkSync(scratch, shortTemp, 'dir')
    mkdirSync(path.join(this.directory, 'recorder'))
    const childEnv = { ...env }
    delete childEnv.TMUX
    delete childEnv.TMUX_PANE
    const child = this.child = fork(entrypoint, [], {
      execPath: launcher,
      serialization: 'advanced',
      execArgv,
      stdio: ['ignore', 'pipe', 'pipe', 'ipc', 'pipe'],
      env: {
        ...childEnv,
        TMPDIR: scratch,
        TMUX_TMPDIR: socketRoot,
        AGENTIC_REMOTE_FAST_WORKER_DIR: this.directory,
        AGENTIC_REMOTE_FAST_SHORT_TMP: this.shortScratch,
        AGENTIC_REMOTE_FAST_SHORT_DISK_TMP: shortTemp,
        AGENTIC_REMOTE_FAST_NODE: process.execPath,
        AGENTIC_REMOTE_FAST_WORKSPACE: workspace,
      },
    })
    this.closed = new Promise((resolve) => child.once('close', (...args) => resolve(args)))
    child.on('exit', (...args) => this.events.emit('exit', ...args))
    child.on('message', (...args) => this.events.emit('message', ...args))
    child.on('error', (error) => {
      if (this.events.listenerCount('error')) this.events.emit('error', error)
    })
    child.stdout?.on('data', (data) => stdout.write(data))
    child.stderr?.on('data', (data) => stderr.write(data))
    const writer = child.stdio[lifetimeDescriptor]
    if (writer && 'resume' in writer) writer.resume()
    await once(child, 'spawn')
  }

  async stop() {
    const child = this.child
    if (child && this.closed) {
      const terminate = (signal: NodeJS.Signals) => {
        if (child.exitCode === null && child.signalCode === null) child.kill(signal)
      }
      terminate('SIGTERM')
      const kill = setTimeout(() => terminate('SIGKILL'), 1_000)
      let timeout: ReturnType<typeof setTimeout> | undefined
      try {
        await Promise.race([
          this.closed,
          new Promise<never>((_, reject) => {
            timeout = setTimeout(() => reject(new Error('Fast worker or a subprocess kept its tmux guard open')), 10_000)
          }),
        ])
      } finally {
        clearTimeout(kill)
        clearTimeout(timeout)
      }
    }

    const receipt = this.directory && path.join(this.directory, 'recorder', 'tmux.blocked')
    const refused = receipt && existsSync(receipt) && statSync(receipt).size > 0
    for (const directory of [this.directory, this.shortScratch]) {
      if (directory) rmSync(directory, { recursive: true, force: true, maxRetries: 4, retryDelay: 25 })
    }
    if (refused) {
      this.options.report(
        new Error('The fast project blocked an unmocked tmux command; mock it or use an isolated real-tmux project.'),
      )
    }
  }
}

export function createIsolatedFastWorker(options: WorkerOptions): PoolWorker {
  return new IsolatedFastWorker(options)
}

export const fastTestPool: PoolRunnerInitializer = {
  name,
  createPoolWorker: ({ distPath, project, env, execArgv }) => createIsolatedFastWorker({
    entrypoint: path.join(distPath, 'workers/forks.js'),
    root: project.config.root,
    socketRoot: project.getProvidedContext()[fastTmuxSocketKey],
    env,
    execArgv,
    stdout: project.vitest.logger.outputStream,
    stderr: project.vitest.logger.errorStream,
    report: (error) => project.vitest.state.catchError(error, 'Teardown Error'),
  }),
}
