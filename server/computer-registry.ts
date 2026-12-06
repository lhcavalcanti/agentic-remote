import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'

export interface RegisteredComputer {
  id: string
  name: string
  baseUrl: string
  token: string
  lifecycleGeneration?: string
  requiresKnowledgePairingPin?: true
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
        const migrated: RegistryState = {
          version: 2,
          computers: parsed.computers.map((computer) => ({
            ...computer,
            lifecycleGeneration: this.nextUUID(),
          })),
        }
        await this.write(migrated)
        this.state = migrated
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
      await this.write(this.state)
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
    await this.commit((computers) => [
      durable,
      ...computers.filter((entry) => entry.id !== computer.id),
    ])
  }

  async replace(id: string, computer: RegisteredComputer, publishClient?: () => void): Promise<void> {
    const durable: DurableRegisteredComputer = {
      ...computer,
      lifecycleGeneration: computer.lifecycleGeneration ?? this.nextUUID(),
    }
    await this.commit((computers) => {
      if (!computers.some((entry) => entry.id === id)) throw new Error('Computer is not registered')
      if (computer.id !== id && computers.some((entry) => entry.id === computer.id)) {
        throw Object.assign(new Error('The replacement computer is already registered'), { statusCode: 409 })
      }
      return [durable, ...computers.filter((entry) => entry.id !== id)]
    }, publishClient)
  }

  async remove(id: string): Promise<void> {
    await this.commit((computers) => computers.filter((entry) => entry.id !== id))
  }

  private commit(
    change: (computers: DurableRegisteredComputer[]) => DurableRegisteredComputer[],
    publishClient?: () => void,
  ): Promise<void> {
    const task = this.writeQueue.then(async () => {
      const next = { ...this.state, computers: change(this.state.computers) }
      await this.write(next)
      this.state = next
      // No await between publishing the durable generation and swapping routes.
      publishClient?.()
    })
    this.writeQueue = task.catch(() => undefined)
    return task
  }

  private async write(next: RegistryState): Promise<void> {
    const temporaryPath = `${this.filePath}.tmp`
    await writeFile(temporaryPath, JSON.stringify(next, null, 2), { mode: 0o600 })
    await rename(temporaryPath, this.filePath)
  }
}
