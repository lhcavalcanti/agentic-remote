import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'

export interface RegisteredComputer {
  id: string
  name: string
  baseUrl: string
  token: string
  lifecycleGeneration?: string
}

interface DurableRegisteredComputer extends RegisteredComputer {
  lifecycleGeneration: string
}

interface LegacyRegisteredComputer {
  id: string
  name: string
  baseUrl: string
  token: string
}

interface LegacyRegistryState {
  version: 1
  computers: LegacyRegisteredComputer[]
}

interface RegistryState {
  version: 2
  computers: DurableRegisteredComputer[]
}

export class ComputerRegistry {
  private readonly filePath: string
  private state: RegistryState = { version: 2, computers: [] }
  private writeQueue: Promise<void> = Promise.resolve()
  private readonly nextUUID: () => string

  constructor(
    private readonly directory: string,
    options: { randomUUID?: () => string } = {},
  ) {
    this.filePath = path.join(directory, 'computers.json')
    this.nextUUID = options.randomUUID ?? randomUUID
  }

  async initialize(): Promise<void> {
    await mkdir(this.directory, { recursive: true, mode: 0o700 })
    try {
      const parsed = JSON.parse(
        await readFile(this.filePath, 'utf8'),
      ) as RegistryState | LegacyRegistryState
      if (
        (parsed.version !== 1 && parsed.version !== 2) ||
        !Array.isArray(parsed.computers)
      ) {
        throw new Error('Invalid Agentic Remote computer registry')
      }
      if (parsed.version === 1) {
        this.state = {
          version: 2,
          computers: parsed.computers.map((computer) => ({
            ...computer,
            lifecycleGeneration: this.nextUUID(),
          })),
        }
        await this.persist()
      } else {
        if (parsed.computers.some(({ lifecycleGeneration }) =>
          !lifecycleGeneration?.trim()
        )) {
          throw new Error('Invalid Agentic Remote computer registry')
        }
        this.state = parsed
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error
      }
      await this.persist()
    }
  }

  list(): DurableRegisteredComputer[] {
    return structuredClone(this.state.computers)
  }

  get(id: string): DurableRegisteredComputer | undefined {
    const computer = this.state.computers.find((entry) => entry.id === id)
    return computer ? structuredClone(computer) : undefined
  }

  async upsert(computer: RegisteredComputer): Promise<void> {
    const durable: DurableRegisteredComputer = {
      ...computer,
      lifecycleGeneration: computer.lifecycleGeneration ?? this.nextUUID(),
    }
    this.state.computers = [
      durable,
      ...this.state.computers.filter((entry) => entry.id !== computer.id),
    ]
    await this.persist()
  }

  async replace(id: string, computer: RegisteredComputer): Promise<void> {
    const existing = this.state.computers.find((entry) => entry.id === id)
    if (!existing) throw new Error('Computer is not registered')
    if (computer.id !== id && this.state.computers.some((entry) => entry.id === computer.id)) {
      throw Object.assign(new Error('The replacement computer is already registered'), { statusCode: 409 })
    }
    const durable: DurableRegisteredComputer = {
      ...computer,
      lifecycleGeneration: computer.lifecycleGeneration ?? this.nextUUID(),
    }
    this.state.computers = [
      durable,
      ...this.state.computers.filter((entry) => entry.id !== id && entry.id !== computer.id),
    ]
    await this.persist()
  }

  async remove(id: string): Promise<void> {
    this.state.computers = this.state.computers.filter((entry) => entry.id !== id)
    await this.persist()
  }

  private async persist(): Promise<void> {
    const snapshot = JSON.stringify(this.state, null, 2)
    const task = this.writeQueue.then(async () => {
      const temporaryPath = `${this.filePath}.tmp`
      await writeFile(temporaryPath, snapshot, {
        mode: 0o600,
      })
      await rename(temporaryPath, this.filePath)
    })
    this.writeQueue = task.catch(() => undefined)
    await task
  }
}
