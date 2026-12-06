import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { buildApp, type BuildAppOptions } from '../server/app'
import { registerStaticFiles } from '../server/static-files'
import type { SessionDetail } from '../shared/contracts'
import { fixtureFrontendDist } from './fixture-frontend'
import { BrowserTestSessionService } from './fixtures/fake-voice'

function session(id: string, title: string): SessionDetail {
  return {
    id, title, cwd: '/synthetic', updatedAt: '2026-07-22T00:00:00.000Z',
    status: 'idle', isOpen: true, messages: [],
  }
}

test('refreshes current sessions while keeping sessions from a slow paired computer', async ({ page }) => {
  const directory = await mkdtemp(join(tmpdir(), 'ar-session-list-e2e-'))
  const runtimes: Awaited<ReturnType<typeof buildApp>>[] = []
  async function runtime(role: 'hub' | 'node', read: () => SessionDetail) {
    const app = await buildApp({
      role,
      dataDirectory: join(directory, role),
      logger: false,
      managerAgent: false,
      service: Object.assign(new BrowserTestSessionService(), {
        listSessions: () => [read()],
        getSession: read,
      }) as unknown as BuildAppOptions['service'],
      transcriptionService: {
        async initialize() {},
        async stop() {},
      } as BuildAppOptions['transcriptionService'],
    })
    runtimes.push(app)
    return app
  }

  let release: (() => void) | undefined
  const blocked = new Promise<void>((resolve) => { release = resolve })
  let stall = false
  let stalledRequests = 0
  let local = session('local', 'Initial hub session')
  const remote = session('remote', 'Cached paired-computer session')
  try {
    const node = await runtime('node', () => remote)
    node.app.addHook('onRequest', async (request) => {
      if (stall && request.routeOptions.url === '/node-api/sessions') {
        stalledRequests += 1
        await blocked
      }
    })
    const address = await node.app.listen({ host: '127.0.0.1', port: 0 })
    const hub = await runtime('hub', () => local)
    await registerStaticFiles(hub.app, resolve(fixtureFrontendDist))
    await hub.manager!.registerComputer({ baseUrl: address, token: node.identity.token, name: 'Slow fixture' })
    const url = await hub.app.listen({ host: '127.0.0.1', port: 0 })
    await page.goto(`${url}/?computer=${hub.identity.info.id}&session=${local.id}`)

    const list = page.getByRole('navigation', { name: 'Sessions', exact: true })
    const refresh = list.getByRole('button', { name: /Refresh sessions/ })
    await expect(list.getByText(remote.title, { exact: true })).toBeVisible()
    await expect(list.getByText(local.title, { exact: true })).toBeVisible()
    await expect(refresh).toBeEnabled()
    local = { ...local, title: 'Updated hub session', revision: 2 }
    stall = true
    await refresh.click()
    await expect(list.getByText(local.title, { exact: true })).toBeVisible({ timeout: 10_000 })
    await expect(list.getByText(remote.title, { exact: true })).toBeVisible()
    expect(stalledRequests).toBeGreaterThan(0)
  } finally {
    release?.()
    for (const runtime of runtimes.reverse()) await runtime.app.close()
    await rm(directory, { recursive: true, force: true })
  }
})
