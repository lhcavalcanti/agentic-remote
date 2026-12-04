import { EventEmitter } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NodeInfo } from '../shared/contracts.js'
import { ComputerManager } from './computer-manager.js'
import { ComputerRegistry } from './computer-registry.js'
import { NodeIdentityStore } from './node-identity.js'
import { RemoteNodeClient } from './remote-node-client.js'
import type { SessionService } from './session-service.js'

const directories: string[] = []

afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(directories.splice(0).map((directory) =>
    rm(directory, { recursive: true, force: true }),
  ))
})

describe('computer pairing lifecycle', () => {
  it('keeps Add non-destructive, rejects reconnect substitution, and rotates Replace generation', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'computer-pairing-test-'))
    directories.push(directory)
    const peers: Record<string, NodeInfo> = {
      'http://peer-a.test': { id: 'peer-a', name: 'Peer A', version: 'test' },
      'http://peer-b.test': { id: 'peer-b', name: 'Peer B', version: 'test' },
      'http://peer-c.test': { id: 'peer-b', name: 'Peer B replacement', version: 'test' },
    }
    vi.spyOn(RemoteNodeClient.prototype, 'getInfo').mockImplementation(async function (this: RemoteNodeClient) {
      const info = peers[this.computer.baseUrl]
      if (!info) throw new Error('Unknown synthetic peer')
      return info
    })
    const registry = new ComputerRegistry(directory)
    const service = Object.assign(new EventEmitter(), { providers: () => [] }) as unknown as SessionService
    const identity = {
      info: { id: 'hub', name: 'Hub', version: 'test' },
      lifecycleGeneration: 'hub-generation',
    } as unknown as NodeIdentityStore
    const manager = new ComputerManager(service, identity, registry)
    await manager.initialize()

    const added = await manager.addComputer({ baseUrl: 'http://peer-a.test', token: 'token-a', name: 'Build peer' })
      .catch((error: unknown) => { throw error })
    const firstGeneration = added.lifecycleGeneration
    const firstClient = manager['clients'].get('peer-a')
    await expect(manager.addComputer({ baseUrl: 'http://peer-a.test', token: 'token-a', name: 'Changed name' }))
      .rejects.toMatchObject({ statusCode: 409 })
    expect(manager['clients'].get('peer-a')).toBe(firstClient)
    expect(manager.listComputers().find((computer) => computer.id === 'peer-a')).toMatchObject({
      name: 'Build peer', lifecycleGeneration: firstGeneration,
    })

    await registry.upsert({
      id: 'peer-a', name: 'Build peer', baseUrl: 'http://peer-b.test', token: 'token-b',
      lifecycleGeneration: firstGeneration,
    })
    await expect(manager.reconnectComputer('peer-a')).rejects.toMatchObject({ statusCode: 409 })
    expect(manager['clients'].get('peer-a')).toBe(firstClient)
    expect(manager.listComputers().find((computer) => computer.id === 'peer-a')?.lifecycleGeneration)
      .toBe(firstGeneration)

    const replaced = await manager.replaceComputer('peer-a', { baseUrl: 'http://peer-b.test', token: 'token-b', confirm: true })
    expect(replaced.id).toBe('peer-b')
    expect(replaced.lifecycleGeneration).not.toBe(firstGeneration)
    expect(registry.list().map((computer) => computer.id)).toEqual(['peer-b'])

    const currentClient = manager['clients'].get('peer-b')!
    manager['sessionCache'].set('peer-b', [])
    manager['metadataClients'].set('peer-b', currentClient)
    const events: Array<{ type: string; computerId?: string }> = []
    manager.on('event', (event) => {
      if (event.type === 'computer.removed') events.push(event)
    })
    await manager.replaceComputer('peer-b', {
      baseUrl: 'http://peer-c.test', token: 'token-c', confirm: true,
    })
    expect(manager['sessionCache'].has('peer-b')).toBe(false)
    expect(manager['metadataClients'].has('peer-b')).toBe(false)
    expect(events).toContainEqual({ type: 'computer.removed', computerId: 'peer-b' })
    manager.stop()
  })
})
