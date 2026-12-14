import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'

export interface RegisteredComputer {
  /** Hub routing ID. Legacy registrations also use it as their node identity. */
  id: string
  nodeId?: string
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
  retiredComputerIds?: string[]
  detachedComputerLabels?: string[]
}

export type RegistryPublication = (publish: () => Promise<void>) => Promise<unknown>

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
    let text: string
    try {
      text = await readFile(this.filePath, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error
      }
      await this.write(this.state)
      return
    }
    const parsed = JSON.parse(text) as RegistryState | LegacyRegistryState
    if ((parsed.version !== 1 && parsed.version !== 2) || !Array.isArray(parsed.computers)) {
      throw new Error('Invalid Agentic Remote computer registry')
    }
    if (parsed.version === 1) {
      const migrated: RegistryState = {
        version: 2,
        computers: parsed.computers.map((computer) => ({ ...computer, lifecycleGeneration: this.nextUUID() })),
      }
      await this.write(migrated)
      this.state = migrated
    } else {
      const retired = parsed.retiredComputerIds ?? []
      if (!Array.isArray(retired) || retired.some((id) => typeof id !== 'string' || !id.trim()) ||
          (parsed.detachedComputerLabels !== undefined &&
            (!Array.isArray(parsed.detachedComputerLabels) ||
              parsed.detachedComputerLabels.some((label) => typeof label !== 'string' || !label.trim()))) ||
          parsed.computers.some(({ id, nodeId, lifecycleGeneration }) =>
            !lifecycleGeneration?.trim() || retired.includes(id) ||
            (nodeId !== undefined && (typeof nodeId !== 'string' || !nodeId.trim())))) {
        throw new Error('Invalid Agentic Remote computer registry')
      }
      this.state = parsed
    }
  }

  list(): DurableRegisteredComputer[] {
    return structuredClone(this.state.computers)
  }

  get(id: string): DurableRegisteredComputer | undefined {
    const computer = this.state.computers.find((entry) => entry.id === id)
    return computer ? structuredClone(computer) : undefined
  }

  isRetired(id: string, { ignoreCase = false } = {}): boolean {
    const retired = this.state.retiredComputerIds
    return (ignoreCase
      ? retired?.some((entry) => entry.toLowerCase() === id.toLowerCase())
      : retired?.includes(id)) ?? false
  }

  wasDetached(label: string): boolean {
    const normalized = label.trim().toLowerCase()
    return this.isRetired(normalized, { ignoreCase: true }) ||
      (this.state.detachedComputerLabels?.includes(normalized) ?? false)
  }

  async upsert(computer: RegisteredComputer): Promise<void> {
    const durable: DurableRegisteredComputer = {
      ...computer,
      lifecycleGeneration: computer.lifecycleGeneration ?? this.nextUUID(),
    }
    await this.commit((computers) => {
      if (this.isRetired(computer.id)) throw Object.assign(new Error('Computer routing ID is retired'), { statusCode: 409 })
      return [durable, ...computers.filter((entry) => entry.id !== computer.id)]
    })
  }

  async replace(
    id: string,
    computer: RegisteredComputer,
    publishClient?: () => void,
    publishWith?: RegistryPublication,
  ): Promise<void> {
    const durable: DurableRegisteredComputer = {
      ...computer,
      lifecycleGeneration: computer.lifecycleGeneration ?? this.nextUUID(),
    }
    await this.commit((computers) => {
      if (!computers.some((entry) => entry.id === id)) throw new Error('Computer is not registered')
      if (this.isRetired(computer.id) || computers.some((entry) => entry.id === computer.id)) {
        throw Object.assign(new Error('Replace requires a fresh computer routing ID'), { statusCode: 409 })
      }
      return [durable, ...computers.filter((entry) => entry.id !== id)]
    }, publishClient, id, publishWith)
  }

  async remove(id: string, publishClient?: () => void, publishWith?: RegistryPublication): Promise<void> {
    await this.commit((computers) => computers.filter((entry) => entry.id !== id), publishClient, id, publishWith)
  }

  retireUnregisteredRoutes(ids: readonly string[]): Promise<string[]> {
    return this.enqueue(async () => {
      const active = new Set(this.state.computers.map(({ id }) => id))
      const unregistered = [...new Set(ids.filter((id) => typeof id === 'string' && id.trim() && !active.has(id)))]
      const retired = new Set(this.state.retiredComputerIds)
      const previousSize = retired.size
      for (const id of unregistered) retired.add(id)
      if (retired.size !== previousSize) {
        const next = { ...this.state, retiredComputerIds: [...retired] }
        await this.write(next, undefined, () => { this.state = next })
      }
      return unregistered
    })
  }

  private commit(
    change: (computers: DurableRegisteredComputer[]) => DurableRegisteredComputer[],
    publishClient?: () => void,
    retire?: string,
    publishWith?: RegistryPublication,
  ): Promise<void> {
    return this.enqueue(async () => {
      const next = { ...this.state, computers: change(this.state.computers) }
      const currentIds = new Set(next.computers.map(({ id }) => id))
      const detached = this.state.computers.filter(({ id }) => !currentIds.has(id))
      if (detached.length) {
        next.detachedComputerLabels = [...new Set([
          ...(next.detachedComputerLabels ?? []),
          ...detached.flatMap(({ id, nodeId, name }) => [id, nodeId ?? id, name]
            .flatMap((label) => typeof label === 'string' ? [label.trim().toLowerCase()] : []).filter(Boolean)),
        ])]
      }
      if (retire !== undefined && this.state.computers.some(({ id }) => id === retire)) {
        next.retiredComputerIds = [...(next.retiredComputerIds ?? []), retire]
      }
      let callbackFailure: { error: unknown } | undefined
      await this.write(next, publishWith, () => {
        this.state = next
        // No await between publishing the durable generation and swapping routes.
        try { publishClient?.() }
        catch (error) { callbackFailure = { error } }
      })
      if (callbackFailure) throw callbackFailure.error
    })
  }

  private enqueue<T>(action: () => Promise<T>): Promise<T> {
    const task = this.writeQueue.then(action)
    this.writeQueue = task.then(() => undefined, () => undefined)
    return task
  }

  private async write(next: RegistryState, publishWith?: RegistryPublication, published?: () => void): Promise<void> {
    const temporaryPath = `${this.filePath}.tmp`
    await writeFile(temporaryPath, JSON.stringify(next, null, 2), { mode: 0o600 })
    const publish = async () => {
      await rename(temporaryPath, this.filePath)
      published?.()
    }
    if (publishWith) await publishWith(publish)
    else await publish()
  }
}
