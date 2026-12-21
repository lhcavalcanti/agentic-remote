import { spawn } from 'node:child_process'
import { EventEmitter, once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createInterface } from 'node:readline'
import Fastify from 'fastify'
import { afterEach, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { ComputerSummary, ManagedSession } from '../shared/contracts.js'
import {
  fetchSessionCategories, fetchSessionOrder, saveCollapsedCategoryShows, saveSessionCategoryChange,
  saveSessionOrderLane, saveSessionUnread,
} from '../src/api.js'
import { sessionNavigationView, reorderSessionLaneWithHiddenFollowers } from '../src/session-navigation-view.js'
import type { ComputerManager } from '../server/computer-manager.js'
import { registerHubRoutes } from '../server/hub-routes.js'
import type { KnowledgeStore } from '../server/knowledge-store.js'
import { SessionCategoryStore } from '../server/session-category-store.js'
import { SessionOrderStore } from '../server/session-order-store.js'

const cleanup: (() => Promise<unknown>)[] = []
afterEach(async () => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  for (const close of cleanup.splice(0).reverse()) await close()
})

async function fixture(personal = false) {
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
  const directory = await mkdtemp(path.join(tmpdir(), 'phone-organization-'))
  cleanup.push(() => rm(directory, { recursive: true, force: true }))
  const order = new SessionOrderStore(directory)
  const categories = new SessionCategoryStore(directory)
  await order.initialize()
  await categories.initialize()
  await order.bootstrap({
    forge: ['forge:s-1', 'forge:hidden', 'forge:s-2', 'forge:s-4', 'forge:unknown'],
    atlas: ['atlas:s-3'],
  })
  await categories.change(0, {
    type: 'create', id: 'field', name: personal ? 'Personal' : 'Fieldwork',
    sessions: ['atlas:s-3', 'forge:s-2'],
  })
  const computers: ComputerSummary[] = [
    { id: 'forge', name: 'Forge', online: true, isLocal: true, lifecycleGeneration: 'gen-1', providers: [] },
    { id: 'atlas', name: 'Atlas', online: false, isLocal: false, lifecycleGeneration: 'gen-2', providers: [] },
  ]
  const sessions: ManagedSession[] = [1, 2, 3, 4].map((number) => ({
    id: `s-${number}`, title: `Synthetic trail ${number}`, cwd: '/synthetic/trails', provider: 'copilot',
    executionMode: 'sdk', computerId: number === 3 ? 'atlas' : 'forge',
    computerName: number === 3 ? 'Atlas' : 'Forge', status: 'idle',
    updatedAt: '2026-12-21T18:00:00Z', messages: [],
  }))
  const manager = Object.assign(new EventEmitter(), {
    captureComputerRegistration: () => () => true,
    listComputers: () => computers,
    listSessions: async () => [],
    listSessionsWithAuthority: async () => ({
      sessions, answeredComputerIds: ['forge'], pairingGenerations: { forge: 'gen-1', atlas: 'gen-2' },
    }),
  }) as unknown as ComputerManager
  const app = Fastify()
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof z.ZodError) return reply.code(400).send({ error: error.issues[0]?.message })
    return reply.send(error)
  })
  let loseReply = false
  const writes: string[] = []
  app.addHook('onRequest', async (request) => {
    if (request.method !== 'GET') writes.push(request.method + ' ' + request.url)
  })
  app.addHook('onSend', async (request, reply, payload) => {
    if (personal && request.url === '/api/session-order' && request.method === 'GET') {
      return JSON.stringify({ sessionOrder: order.snapshot() })
    }
    if (loseReply && request.method === 'PATCH' && request.url.startsWith('/api/session-categories/')) {
      loseReply = false
      reply.code(502)
      return JSON.stringify({ error: 'Synthetic response lost after commit' })
    }
    return payload
  })
  await registerHubRoutes(app, manager, {} as KnowledgeStore, undefined, undefined, order,
    undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, categories)
  const origin = await app.listen({ host: '127.0.0.1', port: 0 })
  cleanup.push(() => app.close())
  return { app, origin, order, categories, directory, sessions, computers, writes, loseReply: () => { loseReply = true } }
}

it('guards the additive PATCH lane route, leaving legacy PUT intact', async () => {
  const f = await fixture()
  const request = (method: 'PATCH' | 'PUT', payload: object) =>
    f.app.inject({ method, url: '/api/session-order/forge', headers: { host: 'localhost' }, payload })
  const expected = f.order.snapshot().order.forge
  expect((await f.app.inject({ url: '/api/session-order', headers: { host: 'localhost' } })).json().supportsGuardedReorder).toBe(true)
  expect((await request('PATCH', { order: [...expected].reverse() })).statusCode).toBe(400)
  expect((await request('PATCH', { expected, order: [...expected].reverse(), unrelated: true })).statusCode).toBe(400)
  expect((await request('PATCH', { expected, order: [...expected].reverse() })).statusCode).toBe(200)
  expect((await request('PATCH', { expected, order: expected })).statusCode).toBe(409)
  expect((await request('PUT', { order: expected })).statusCode).toBe(200)
  expect(f.order.snapshot().order.forge).toEqual(expected)
})

it.runIf(process.env.APPLE_PHONE_CHECKS === '1')('syncs the real phone and web clients through isolated hubs without replay', async () => {
  const work = await fixture()
  const personal = await fixture(true)
  const realFetch = globalThis.fetch
  vi.stubGlobal('fetch', (input: string | URL | Request, init?: RequestInit) =>
    realFetch(typeof input === 'string' ? new URL(input, work.origin) : input, init))
  const phone = spawn(path.resolve('apple/.build/debug/PhoneChecks'),
    [work.origin, 'organizationIntegration', personal.origin], { stdio: ['pipe', 'pipe', 'inherit'], timeout: 25_000 })
  cleanup.push(async () => { if (phone.exitCode == null) phone.kill() })
  const exit = once(phone, 'close')
  const events: string[] = []
  let trips = ''
  let uncertainWrites = 0
  for await (const line of createInterface({ input: phone.stdout })) {
    if (!line.startsWith('organization:')) continue
    const event = line.slice('organization:'.length)
    events.push(event)
    const groups = await fetchSessionCategories()
    const order = await fetchSessionOrder()
    if (event === 'drag-positioned') {
      expect(groups.categories.map(({ name }) => name)).toEqual(['Trips', 'Fieldwork'])
      expect(groups.categories[0]).toMatchObject({ collapsed: true, sessions: ['forge:s-1', 'atlas:s-3'] })
      expect(groups.categories[1].sessions).toEqual(['forge:s-2'])
      expect(order.order.forge).toEqual(['forge:s-1', 'forge:hidden', 'forge:s-2', 'forge:s-4', 'forge:unknown'])
    } else if (event === 'phone-written') {
      expect(groups.categories.map(({ name }) => name)).toEqual(['Trips', 'Fieldwork'])
      expect(groups.categories[0]).toMatchObject({ collapsed: true, sessions: ['atlas:s-3'] })
      expect(groups.collapsedShows).toBe('none')
      trips = groups.categories[0].id
      const base = ['forge:s-1', 'forge:hidden', 'forge:s-2', 'forge:s-4', 'forge:unknown']
      expect(order.order.forge).toEqual(reorderSessionLaneWithHiddenFollowers(
        base, 'forge:s-4', 'forge:s-1', new Set(['forge:s-1', 'forge:s-4'])))
      const byId = new Map(work.sessions.map((session) => [`${session.computerId}:${session.id}`, session]))
      const web = sessionNavigationView(work.computers,
        new Map(work.computers.map((computer) => [computer.id, work.sessions.filter((s) => s.computerId === computer.id)])),
        {}, '', 'all', undefined, undefined, {
          categories: groups.categories.map((category) => ({
            category, sessions: category.sessions.flatMap((id) => byId.get(id) ? [byId.get(id)!] : []),
          })), collapsedShows: groups.collapsedShows,
        })
      expect(web.categories[0].sessions).toEqual([])
      let updated = await saveSessionCategoryChange(groups.revision, { type: 'update', categoryId: 'field', name: 'Web field' })
      updated = await saveSessionCategoryChange(updated.revision,
        { type: 'move', categoryId: 'field', sessions: ['forge:s-4'], index: 0 })
      await saveCollapsedCategoryShows(updated.revision, 'attention')
      await saveSessionOrderLane('forge', [...order.order.forge].reverse())
    } else if (event === 'category-race') {
      await saveSessionCategoryChange(groups.revision, { type: 'update', categoryId: trips, name: 'Web trips' })
    } else if (event === 'lane-race') {
      await saveSessionOrderLane('forge', [...order.order.forge].reverse())
    } else if (event === 'unread-race') {
      await saveSessionUnread('forge', 's-4', true)
    } else if (event === 'uncertain') {
      uncertainWrites = work.writes.length
      work.loseReply()
    } else if (event === 'uncertain-read') {
      expect(work.writes.length - uncertainWrites).toBe(1)
      expect(groups.categories.find(({ id }) => id === trips)?.name).toBe('Saved without reply')
    }
    phone.stdin.write('continue\n')
  }
  const [code, signal] = await exit
  expect({ code, signal }).toEqual({ code: 0, signal: null })
  expect(events).toEqual(['drag-positioned', 'phone-written', 'web-read', 'category-race', 'lane-race', 'unread-race', 'uncertain', 'uncertain-read', 'finished'])
  expect(personal.writes).toEqual([])
  const reopened = new SessionCategoryStore(work.directory)
  await reopened.initialize()
  expect(reopened.snapshot()).toEqual(work.categories.snapshot())
}, 35_000)
