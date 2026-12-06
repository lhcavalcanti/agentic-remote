import { expect, test, type Route } from '@playwright/test'
import type { SendManagerMessageInput } from '../shared/manager'
import { FIXTURE_NOW, setupWorkspaceFixture } from './workspace-fixtures'

test('shows the Dev Tunnels upload limit without making an upload request', async ({ page, baseURL }) => {
  const hub = new URL(baseURL!)
  const tunnel = new URL('https://fixture-4317.usw2.devtunnels.ms')
  let uploads = 0
  await page.routeWebSocket('**/*', () => {})
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== tunnel.origin) return route.abort()
    if (url.pathname === '/api/manager/files' && route.request().method() === 'POST') {
      uploads += 1
      return route.fulfill({ status: 413, body: 'Request body too large' })
    }
    const headers = { ...route.request().headers(), host: hub.host }
    if ('origin' in headers) headers.origin = hub.origin
    const response = await route.fetch({
      url: `${hub.origin}${url.pathname}${url.search}`,
      headers,
      maxRedirects: 0,
    })
    await route.fulfill({ response })
  })
  await page.goto(`${tunnel.origin}/?oracle=open`)
  const panel = page.locator('#oracle-panel')
  await panel.getByLabel('Oracle attachments', { exact: true }).evaluate((element) => {
    const input = element as HTMLInputElement
    const selection = new DataTransfer()
    selection.items.add(new File([new Uint8Array(15_999_999)], 'needs-framing.pdf', { type: 'application/pdf' }))
    selection.items.add(new File([new Uint8Array(26 * 1024 * 1024)], 'over-app-limit.pdf', { type: 'application/pdf' }))
    input.files = selection.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  for (const name of ['needs-framing.pdf', 'over-app-limit.pdf']) {
    const row = panel.getByRole('listitem').filter({ hasText: name })
    await expect(row.getByText(/Microsoft Dev Tunnels.*16 MB/)).toBeVisible()
    await expect(row.getByRole('button', { name: `Retry ${name}` })).toHaveCount(0)
  }
  expect(uploads).toBe(0)
})

for (const viewport of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
]) {
  test(`attaches files explicitly in Oracle on ${viewport.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport)
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: testInfo.project.use.baseURL!,
      knowledgeMode: 'hidden',
      manager: { available: true, status: 'idle', messages: [], queued: 0, managedSessions: [] },
    })
    let pending: Route | undefined
    let retry = false
    let sent: SendManagerMessageInput | undefined
    const files = [
      { id: '00000000-0000-4000-8000-000000000001', name: 'release-notes.md', size: 23, mimeType: 'text/markdown' },
      { id: '00000000-0000-4000-8000-000000000002', name: 'architecture.png', size: 16, mimeType: 'image/png' },
      { id: '00000000-0000-4000-8000-000000000003', name: 'measurements.csv', size: 12, mimeType: 'text/csv' },
    ]
    await page.route('**/api/manager/files', async (route) => {
      const body = route.request().postDataBuffer()!.toString()
      if (body.includes('architecture.png')) {
        pending = route
      } else if (body.includes('measurements.csv') && !retry) {
        retry = true
        await route.fulfill({ status: 503, json: { error: 'Connection lost. Retry the upload.' } })
      } else {
        await route.fulfill({ status: 201, json: { file: files[body.includes('release-notes.md') ? 0 : 2] } })
      }
    })
    await page.route('**/api/manager/messages', async (route) => {
      sent = route.request().postDataJSON() as SendManagerMessageInput
      await route.fulfill({ status: 202, json: { message: {
        id: 'synthetic-turn', role: 'user', content: sent.content,
        createdAt: FIXTURE_NOW, state: 'queued', attachments: files,
      } } })
    })
    try {
      await page.goto('/?oracle=open')
      const panel = page.locator('#oracle-panel')
      await panel.getByRole('textbox', { name: 'Message Oracle' }).fill('Compare the shared notes, diagram, and measurements.')
      await panel.getByLabel('Oracle attachments', { exact: true }).setInputFiles([
        { name: 'release-notes.md', mimeType: 'text/markdown', buffer: Buffer.from('# Synthetic release notes') },
        { name: 'architecture.png', mimeType: 'image/png', buffer: Buffer.from('synthetic image') },
        { name: 'measurements.csv', mimeType: 'text/csv', buffer: Buffer.from('name,value\nA,1') },
      ])
      const chips = panel.getByRole('list', { name: 'Oracle attachments to send' })
      await expect(chips.getByText('Uploaded', { exact: false })).toBeVisible()
      await expect(chips.getByText('Uploading…', { exact: false })).toBeVisible()
      await expect(chips.getByText(/Connection lost/)).toBeVisible()
      expect(sent).toBeUndefined()
      await expect(panel.getByRole('button', { name: 'Send message', exact: true })).toBeDisabled()
      expect(await panel.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
      await expect(panel.getByRole('textbox', { name: 'Message Oracle' })).toBeInViewport()
      if (process.env.ORACLE_ATTACHMENT_SCREENSHOT) {
        await page.screenshot({ path: `${process.env.ORACLE_ATTACHMENT_SCREENSHOT}-${viewport.name}.png` })
      }
      await pending!.fulfill({ status: 201, json: { file: files[1] } })
      pending = undefined
      await panel.getByRole('button', { name: 'Retry measurements.csv' }).click()
      await expect(chips.getByText(/Uploaded/)).toHaveCount(3)
      await panel.getByRole('button', { name: 'Send message', exact: true }).click()
      await expect(chips).toHaveCount(0)
      expect(sent).toMatchObject({
        content: 'Compare the shared notes, diagram, and measurements.',
        attachmentIds: files.map((file) => file.id),
      })
      expect(JSON.stringify(sent)).not.toContain('path')
    } finally {
      if (pending) await pending.abort().catch(() => undefined)
      fixture.assertHealthy()
    }
  })
}
