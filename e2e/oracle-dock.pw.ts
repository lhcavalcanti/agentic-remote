import { devices, expect, test, type Locator, type Page } from '@playwright/test'
import type { DreamerSnapshot } from '../shared/dreamer'
import type { ManagerMessage, ManagerSnapshot } from '../shared/manager'
import { oracleLauncher } from './ui-scenes'
import {
  createWorkspaceFixtureState, FIXTURE_NOW, fixtureComputers, fixtureKnowledgeFiles, KNOWLEDGE_DOCUMENT_TITLE,
  KNOWLEDGE_FILE_PATH, setupWorkspaceFixture,
} from './workspace-fixtures'
import { settledLayout } from './settled-layout'

// Several windows tall, so only the transcript's own scroll can hold it.
function longConversation(): ManagerSnapshot {
  const start = Date.parse(FIXTURE_NOW) - 60 * 60_000
  const messages: ManagerMessage[] = Array.from({ length: 24 }, (_, index) => ({
    id: `dock-${index}`,
    role: index % 2 ? 'assistant' : 'user',
    content: index % 2
      ? `Checked the sessions. ${'The plan is on track and its checks pass. '.repeat(8)}`
      : `What changed in round ${index / 2 + 1}?`,
    createdAt: new Date(start + index * 60_000).toISOString(),
  }))
  return {
    available: true,
    status: 'idle',
    messages,
    queued: 0,
    managedSessions: [],
  }
}

// The kind of status table Oracle answers with: one-word cells and full SHAs.
function tableAnswer(): ManagerSnapshot {
  const sha = '4b49f552accc8adba70bb585b4f4bc9758ec6148'
  const createdAt = new Date(Date.parse(FIXTURE_NOW) - 5 * 60_000).toISOString()
  return {
    available: true,
    status: 'idle',
    messages: [
      { id: 'table-question', role: 'user', content: 'Where are the open pull requests?', createdAt },
      {
        id: 'table-answer',
        role: 'assistant',
        content: [
          '| PR | Head | Review | Gate | Version |',
          '|---|---|---|---|---|',
          ...[7, 8, 9].map((pr) => `| #54${pr} | \`${sha}\` | APPROVE | success | 1.46.1${pr - 7} |`),
        ].join('\n'),
        createdAt,
      },
    ],
    queued: 0,
    managedSessions: [],
  }
}

async function openDockedOracle(page: Page) {
  await page
    .locator('main')
    .getByRole('button', { name: /^Oracle/ })
    .first()
    .click()
  await page.getByRole('button', { name: 'Dock Oracle', exact: true }).click()
  await expect(page.locator('#oracle-panel')).toHaveAttribute('data-placement', 'docked')
}

test.describe('desktop v2 side panel', () => {
  test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false })

  async function launch(page: Page, baseUrl: string, appearance?: 'light') {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2: true }
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl, knowledgeMode: 'hidden', manager: longConversation(), state, preserveStorageOnReload: true, appearance,
    })
    const computers = structuredClone(fixtureComputers)
    for (const provider of computers[0].providers ?? []) {
      if (provider.id === 'copilot') provider.supportsSideQuestions = true
    }
    await page.route('**/api/computers', (route) => route.fulfill({ json: { computers } }))
    await page.goto(fixture.url)
    await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
    return { ...fixture, state }
  }

  for (const from of [960, 961]) {
    test(`moves a focused Oracle selection from ${from}px without dropping the next key`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: from, height: 800 })
      const fixture = await launch(page, baseURL!)
      try {
        if (from === 960) await page.getByRole('navigation', { name: 'Phone navigation' })
          .getByRole('button', { name: 'Oracle', exact: true }).click()
        const editor = page.getByRole('textbox', { name: 'Message Oracle' })
        await editor.fill('Review these notes')
        await editor.evaluate((field: HTMLTextAreaElement) => field.setSelectionRange(7, 12, 'backward'))
        await page.setViewportSize({ width: from === 960 ? 961 : 960, height: 800 })
        await expect(page.getByRole(from === 960 ? 'tabpanel' : 'dialog', { name: 'Oracle' })).toBeVisible()
        await expect(editor).toBeFocused()
        expect(await editor.evaluate((field: HTMLTextAreaElement) =>
          [field.selectionStart, field.selectionEnd, field.selectionDirection])).toEqual([7, 12, 'backward'])
        await page.keyboard.type('X')
        await expect(editor).toHaveValue('Review X notes')
      } finally { fixture.assertHealthy() }
    })
  }

  test('keeps a queued Oracle edit and its selection separate from both drafts on a phone round trip', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 960, height: 800 })
    const fixture = await launch(page, baseURL!)
    try {
      const session = page.getByRole('textbox', { name: 'Message', exact: true })
      await session.fill('Session draft')
      await page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Oracle', exact: true }).click()
      const composer = page.getByRole('textbox', { name: 'Message Oracle' })
      await composer.fill('Oracle draft')
      fixture.emit({ type: 'manager.message', message: {
        id: 'pending-review', role: 'user', state: 'queued', content: 'Review the guide', createdAt: FIXTURE_NOW,
      } })
      await page.getByRole('button', { name: 'Edit queued message: Review the guide' }).click()
      const editor = page.getByRole('textbox', { name: 'Edit queued message 1' })
      await editor.fill('Review these notes')
      await editor.evaluate((field: HTMLTextAreaElement) => field.setSelectionRange(7, 12, 'backward'))
      for (const width of [1440, 960]) {
        await page.setViewportSize({ width, height: 800 })
        await expect(page.getByRole(width > 960 ? 'tabpanel' : 'dialog', { name: 'Oracle' })).toBeVisible()
        await expect(editor).toBeFocused()
        await expect(editor).toHaveValue('Review these notes')
        expect(await editor.evaluate((field: HTMLTextAreaElement) =>
          [field.selectionStart, field.selectionEnd, field.selectionDirection])).toEqual([7, 12, 'backward'])
      }
      await page.keyboard.type('X')
      await expect(editor).toHaveValue('Review X notes')
      await expect(composer).toHaveValue('Oracle draft')
      await expect(page.locator('main textarea[aria-label="Message"]')).toHaveValue('Session draft')
      expect(fixture.requests.filter(({ method, path }) => method !== 'GET' && path.startsWith('/api/manager/messages'))).toEqual([])
    } finally { fixture.assertHealthy() }
  })

  test('keeps the focused Oracle model control available across phone and desktop layouts', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const model = page.getByRole('button', { name: /^Oracle model:/ })
      await model.focus()
      for (const width of [960, 961]) {
        await page.setViewportSize({ width, height: 800 })
        await expect(page.getByRole(width > 960 ? 'tabpanel' : 'dialog', { name: 'Oracle' })).toBeVisible()
        await expect(model).toBeFocused()
      }
      await page.keyboard.press('Enter')
      await expect(page.getByRole('main', { name: 'App settings' })).toBeVisible()
    } finally { fixture.assertHealthy() }
  })

  test('does not take focus from the session or Settings when crossing 960px', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const message = page.getByRole('textbox', { name: 'Message', exact: true })
      await message.fill('Keep typing here')
      for (const width of [960, 961]) {
        await page.setViewportSize({ width, height: 800 })
        await expect(page.getByRole('tab', { name: 'Oracle' })).toBeVisible({ visible: width > 960 })
        await expect(message).toBeFocused()
      }
      await page.getByRole('button', { name: 'App settings', exact: true }).click()
      const search = page.getByRole('searchbox', { name: 'Search settings' })
      await search.fill('Models')
      for (const width of [960, 961]) {
        await page.setViewportSize({ width, height: 800 })
        await expect(page.getByRole('navigation', { name: 'Phone navigation' })).toBeVisible({ visible: width <= 960 })
        await expect(search).toBeFocused()
      }
    } finally { fixture.assertHealthy() }
  })

  test('waits for Oracle composition to finish before moving the editor', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 960, height: 800 })
    const fixture = await launch(page, baseURL!)
    try {
      await page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Oracle', exact: true }).click()
      const editor = page.getByRole('textbox', { name: 'Message Oracle' })
      await editor.fill('Editing')
      const original = await editor.elementHandle()
      await editor.dispatchEvent('compositionstart')
      await page.setViewportSize({ width: 961, height: 800 })
      await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
      expect(await original.evaluate((field) => field === document.activeElement)).toBe(true)
      await editor.dispatchEvent('compositionend')
      await expect(page.getByRole('tab', { name: 'Oracle' })).toBeVisible()
      await expect(editor).toBeFocused()
      await expect(editor).toHaveValue('Editing')
    } finally { fixture.assertHealthy() }
  })

  test('keeps keyboard sidebar resizing reversible at the split minimum', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 1056, height: 800 })
    const fixture = await launch(page, baseURL!)
    try {
      await expect(page.getByRole('tab', { name: 'Oracle' })).toBeVisible()
      const sidebar = page.getByRole('separator', { name: 'Resize sidebar' })
      await sidebar.press('Shift+ArrowRight')
      await expect(sidebar).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(sidebar).toHaveAttribute('aria-valuenow', '292')
      await page.keyboard.press('Home')
      await page.setViewportSize({ width: 1055, height: 800 })
      await expect(page.getByRole('navigation', { name: 'App navigation' })
        .getByRole('button', { name: 'Sessions', exact: true })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  test('retains divider focus and hands collapsed Sessions focus to its rail button', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const rail = page.getByRole('navigation', { name: 'App navigation' }).getByRole('button', { name: 'Sessions', exact: true })
      const panel = page.getByRole('separator', { name: 'Resize side panel' })
      const search = page.getByRole('searchbox', { name: 'Search sessions' })
      for (const source of [panel, search, page.getByRole('button', { name: /^Review session recovery,/ }),
        page.getByRole('separator', { name: 'Resize sidebar' })]) {
        await page.setViewportSize({ width: 1080, height: 800 })
        await expect(search).toBeVisible()
        await source.focus()
        await expect(source).toBeFocused()
        await page.setViewportSize({ width: 961, height: 800 })
        await expect(search).toBeHidden()
        await expect(source === panel ? panel : rail).toBeFocused()
      }
      await panel.focus()
      await page.setViewportSize({ width: 960, height: 800 })
      await expect(page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Oracle', exact: true })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  for (const action of ['immediate', 'switch tabs', 'return before read', 'close', 'change session', 'change root', 'navigate again'] as const) {
    test(`handles a Knowledge file selection: ${action}`, async ({ page, baseURL }) => {
      const fixture = await launch(page, baseURL!)
      const knowledge = page.getByRole('tab', { name: 'Knowledge' })
      const oracle = page.getByRole('tab', { name: 'Oracle' })
      const title = page.locator('#knowledge-panel .workspace-preview__header strong').first()
      let release!: () => void
      const gate = new Promise<void>((resolve) => { release = resolve })
      const checklist = (url: URL) => url.pathname.endsWith('/file') &&
        url.searchParams.get('path') === 'handbook/release-checklist.md'
      try {
        await knowledge.click()
        await expect(title).toHaveText('agent-workspace.md')
        if (action !== 'immediate') await page.route(checklist, async (route) => {
          await gate
          await route.fallback()
        }, { times: 1 })
        const response = page.waitForResponse((res) => checklist(new URL(res.url())))
        await Promise.all([
          page.waitForRequest((req) => checklist(new URL(req.url()))),
          page.getByRole('treeitem', { name: /release-checklist\.md/ }).click(),
        ])
        if (action === 'immediate') await expect(title).toHaveText('release-checklist.md')
        await oracle.click()
        const editor = page.getByRole('textbox', { name: 'Message Oracle' })
        await editor.fill('Keep this focus')
        if (action === 'close') await page.getByRole('button', { name: 'Hide side panel' }).click()
        if (action === 'change session') await page.getByRole('button', { name: /^Draft the weekly summary,/ }).click()
        if (action === 'change root') {
          const key = 'fixture-studio:fixture-plan-workspace'
          const binding = { ...fixture.state.bindings.get(key)!, revision: 2, root: fixture.state.roots[1], rootId: fixture.state.roots[1].id }
          fixture.state.bindings.set(key, binding)
          fixture.emit({ type: 'session.knowledge.updated', computerId: binding.computerId, sessionId: binding.sessionId, binding })
        }
        if (action === 'return before read') await knowledge.click()
        if (action === 'navigate again') {
          await knowledge.click()
          await page.getByRole('treeitem', { name: /agent-workspace\.md/ }).click()
        }
        release()
        expect((await response).status()).toBe(200)
        if (action === 'return before read') {
          await expect(page.getByRole('heading', { name: 'Release checklist' })).toBeVisible()
          await expect(knowledge).toBeFocused()
        } else if (action === 'switch tabs' || action === 'immediate') {
          await expect(title).toHaveText('release-checklist.md')
          await expect(editor).toBeFocused()
          await knowledge.click()
          await expect(page.getByRole('heading', { name: 'Release checklist' })).toBeVisible()
        } else {
          if (action === 'close') await page.getByRole('button', { name: 'Show side panel' }).click()
          await knowledge.click()
          if (action === 'change root') await expect(page.locator('#knowledge-panel')).toContainText('Build playbooks')
          else await expect(page.getByRole('heading', { name: KNOWLEDGE_DOCUMENT_TITLE })).toBeVisible()
          await expect(page.locator('#knowledge-panel [aria-current="page"][data-knowledge-path="handbook/release-checklist.md"]')).toHaveCount(0)
        }
      } finally {
        release()
        fixture.assertHealthy()
      }
    })
  }

  test('abandons a pending Knowledge file when another branch is expanded after returning from Oracle', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    const knowledge = page.getByRole('tab', { name: 'Knowledge' })
    const title = page.locator('#knowledge-panel .workspace-preview__header strong').first()
    let release!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    const checklist = (url: URL) => url.pathname.endsWith('/file') &&
      url.searchParams.get('path') === 'handbook/release-checklist.md'
    try {
      await knowledge.click()
      await expect(title).toHaveText('agent-workspace.md')
      await page.route(checklist, async (route) => {
        await gate
        await route.fallback()
      }, { times: 1 })
      const response = page.waitForResponse((res) => checklist(new URL(res.url())))
      await Promise.all([
        page.waitForRequest((req) => checklist(new URL(req.url()))),
        page.getByRole('treeitem', { name: /release-checklist\.md/ }).click(),
      ])
      await page.getByRole('tab', { name: 'Oracle' }).click()
      await expect(page.getByRole('tabpanel', { name: 'Oracle' })).toBeVisible()
      await knowledge.click()
      const reference = page.getByRole('treeitem', { name: 'reference' })
      await reference.click()
      await expect(reference).toHaveAttribute('aria-expanded', 'true')
      await expect(page.getByRole('treeitem', { name: /reading-patterns\.md/ })).toBeVisible()
      // Refresh waits while a file is being read, so it shows the read was abandoned.
      await expect(page.getByRole('button', { name: 'Refresh current folder' })).toBeEnabled()
      release()
      await (await response).finished()
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
      await expect(title).toHaveText('agent-workspace.md')
      await expect(page.locator('#knowledge-panel [aria-current="page"][data-knowledge-path="handbook/release-checklist.md"]')).toHaveCount(0)
    } finally {
      release()
      fixture.assertHealthy()
    }
  })

  for (const collapsing of ['the current branch', 'another branch', 'all folders', 'all folders at the root'] as const) {
    test(`${collapsing === 'another branch' ? 'keeps' : 'abandons'} a pending Knowledge file when collapsing ${collapsing}`, async ({ page, baseURL }) => {
      const fixture = await launch(page, baseURL!)
      const title = page.locator('#knowledge-panel .workspace-preview__header strong').first()
      const folder = page.getByRole('group', { name: 'Knowledge folder' })
      const handbook = page.getByRole('treeitem', { name: 'handbook' })
      let release!: () => void
      const gate = new Promise<void>((resolve) => { release = resolve })
      const checklist = (url: URL) => url.pathname.endsWith('/file') &&
        url.searchParams.get('path') === 'handbook/release-checklist.md'
      try {
        await page.getByRole('tab', { name: 'Knowledge' }).click()
        await expect(title).toHaveText('agent-workspace.md')
        await expect(folder.getByRole('button', { name: 'handbook' })).toHaveAttribute('aria-current', 'true')
        if (collapsing === 'another branch') {
          await page.getByRole('treeitem', { name: 'reference' }).click()
          await expect(folder.getByRole('button', { name: 'reference' })).toHaveAttribute('aria-current', 'true')
        }
        if (collapsing === 'all folders at the root') {
          await folder.getByRole('button', { name: 'Field notes' }).click()
          await expect(folder.getByRole('button', { name: 'Field notes' })).toHaveAttribute('aria-current', 'true')
        }
        await page.route(checklist, async (route) => {
          await gate
          await route.fallback()
        }, { times: 1 })
        const response = page.waitForResponse((res) => checklist(new URL(res.url())))
        await Promise.all([
          page.waitForRequest((req) => checklist(new URL(req.url()))),
          page.getByRole('treeitem', { name: /release-checklist\.md/ }).click(),
        ])
        if (collapsing.startsWith('all folders')) {
          await page.getByRole('button', { name: 'Collapse all folders' }).click()
        } else {
          await handbook.click()
        }
        await expect(handbook).toHaveAttribute('aria-expanded', 'false')
        // Refresh waits while a file is being read, so it shows whether the read was kept.
        const refresh = page.getByRole('button', { name: 'Refresh current folder' })
        if (collapsing === 'another branch') await expect(refresh).toBeDisabled()
        else await expect(refresh).toBeEnabled()
        release()
        await (await response).finished()
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
        if (collapsing !== 'another branch') {
          await expect(folder.getByRole('button', { name: 'Field notes' })).toHaveAttribute('aria-current', 'true')
          // The root breadcrumb closed the document before the file was chosen.
          if (collapsing === 'all folders at the root') {
            await expect(page.locator('#knowledge-panel').getByRole('heading', { name: 'Choose a document' })).toBeVisible()
          } else {
            await expect(title).toHaveText('agent-workspace.md')
          }
        } else {
          await expect(folder.getByRole('button', { name: 'reference' })).toHaveAttribute('aria-current', 'true')
          await expect(title).toHaveText('release-checklist.md')
        }
      } finally {
        release()
        fixture.assertHealthy()
      }
    })
  }

  test('keeps a folder retry on its way when another branch opens during a pending Knowledge file', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    const reader = page.locator('#knowledge-panel')
    const title = reader.locator('.workspace-preview__header strong').first()
    const handbook = page.getByRole('treeitem', { name: 'handbook' })
    const reference = page.getByRole('treeitem', { name: 'reference' })
    let releaseFile!: () => void
    let releaseRetry!: () => void
    const fileGate = new Promise<void>((resolve) => { releaseFile = resolve })
    const retryGate = new Promise<void>((resolve) => { releaseRetry = resolve })
    const checklist = (url: URL) => url.pathname.endsWith('/file') &&
      url.searchParams.get('path') === 'handbook/release-checklist.md'
    const referenceListing = (url: URL) => url.pathname.endsWith('/entries') &&
      url.searchParams.get('path') === 'reference'
    let listings = 0
    try {
      await page.getByRole('tab', { name: 'Knowledge' }).click()
      await expect(title).toHaveText('agent-workspace.md')
      // The first listing fails, and its retry waits.
      await page.route(referenceListing, async (route) => {
        if (++listings === 1) {
          await route.fulfill({ status: 500, json: { error: 'The folder could not be read.' } })
          return
        }
        await retryGate
        await route.fallback()
      })
      await page.route(checklist, async (route) => {
        await fileGate
        await route.fallback()
      }, { times: 1 })
      await handbook.click()
      await expect(handbook).toHaveAttribute('aria-expanded', 'false')
      await reference.click()
      const retry = page.getByRole('button', { name: 'Retry loading reference' })
      await expect(retry).toBeVisible()
      const fileResponse = page.waitForResponse((res) => checklist(new URL(res.url())))
      await Promise.all([
        page.waitForRequest((req) => checklist(new URL(req.url()))),
        reader.getByRole('link', { name: 'release checklist' }).click(),
      ])
      const retryResponse = page.waitForResponse((res) => referenceListing(new URL(res.url())))
      await Promise.all([
        page.waitForRequest((req) => referenceListing(new URL(req.url()))),
        retry.click(),
      ])
      // Opening another branch moves the current folder, which abandons the file.
      await handbook.click()
      await expect(handbook).toHaveAttribute('aria-expanded', 'true')
      releaseRetry()
      releaseFile()
      await (await retryResponse).finished()
      await (await fileResponse).finished()
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
      await expect(page.getByRole('treeitem', { name: /reading-patterns\.md/ })).toBeVisible()
      await expect(title).toHaveText('agent-workspace.md')
    } finally {
      releaseFile()
      releaseRetry()
      fixture.assertHealthy()
    }
  })

  for (const arrival of ['on Oracle', 'after returning', 'then Preview'] as const) {
    test(arrival === 'on Oracle'
      ? 'shows a linked section that finished loading on the Oracle tab once Knowledge returns'
      : arrival === 'after returning'
        ? 'leaves focus on the Knowledge tab when a linked section arrives after returning from Oracle'
        : 'leaves focus on Preview when a linked section drawn behind Oracle shows', async ({ page, baseURL }) => {
      const fixture = await launch(page, baseURL!)
      const knowledge = page.getByRole('tab', { name: 'Knowledge' })
      const reader = page.locator('#knowledge-panel')
      const title = reader.locator('.workspace-preview__header strong').first()
      const checklistPath = 'handbook/release-checklist.md'
      const file = (path: string) => (url: URL) => url.pathname.endsWith('/file') && url.searchParams.get('path') === path
      const serve = (path: string, content: string) =>
        ({ json: { ...fixtureKnowledgeFiles[path], content, size: Buffer.byteLength(content) } })
      let release!: () => void
      const gate = new Promise<void>((resolve) => { release = resolve })
      let held = false
      try {
        await page.route(file(KNOWLEDGE_FILE_PATH), (route) => route.fulfill(serve(KNOWLEDGE_FILE_PATH,
          fixtureKnowledgeFiles[KNOWLEDGE_FILE_PATH].content!.replace('(release-checklist.md)', '(release-checklist.md#recovery)'))))
        // Long enough that the section starts well below the reader's first screen.
        await page.route(file(checklistPath), async (route) => {
          if (!held) {
            held = true
            await gate
          }
          await route.fulfill(serve(checklistPath, fixtureKnowledgeFiles[checklistPath].content!
            .replace('## Recovery', `${'Rehearse each step before sharing it.\n\n'.repeat(40)}## Recovery`)))
        })
        await knowledge.click()
        await expect(title).toHaveText('agent-workspace.md')
        const response = page.waitForResponse((res) => file(checklistPath)(new URL(res.url())))
        await Promise.all([
          page.waitForRequest((req) => file(checklistPath)(new URL(req.url()))),
          reader.getByRole('link', { name: 'release checklist' }).click(),
        ])
        await page.getByRole('tab', { name: 'Oracle' }).click()
        const editor = page.getByRole('textbox', { name: 'Message Oracle' })
        await editor.fill('Keep this focus')
        if (arrival === 'after returning') {
          await knowledge.click()
          await expect(knowledge).toBeFocused()
        }
        release()
        await (await response).finished()
        if (arrival !== 'after returning') {
          // The document is drawn while Knowledge is hidden, and given frames to settle.
          await expect(title).toHaveText('release-checklist.md')
          await expect(reader.getByRole('link', { name: 'workspace field guide', includeHidden: true })).toBeAttached()
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
          await expect(editor).toBeFocused()
        }
        if (arrival === 'on Oracle') await knowledge.click()
        if (arrival === 'then Preview') {
          // Back on Knowledge, the reader moves to Preview before the section is shown.
          // React shows the pane within a few microtasks; the section waits for a later frame.
          await page.evaluate(async () => {
            document.getElementById('tab-knowledge')!.click()
            const pane = document.getElementById('pane-knowledge')!
            for (let tick = 0; tick < 20 && pane.hidden; tick += 1) await Promise.resolve()
            ;[...document.querySelectorAll<HTMLElement>('#knowledge-panel button')]
              .find((button) => button.textContent?.trim() === 'Preview')!.focus()
          })
        }
        await expect(reader.getByRole('heading', { name: 'Recovery' })).toBeInViewport()
        await expect(arrival === 'then Preview' ? reader.getByRole('button', { name: 'Preview', exact: true }) : knowledge)
          .toBeFocused()
      } finally {
        release()
        fixture.assertHealthy()
      }
    })
  }

  test('keeps a link the reader moves to focused and in view while a linked section draws', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    const reader = page.locator('#knowledge-panel')
    const title = reader.locator('.workspace-preview__header strong').first()
    const checklistPath = 'handbook/release-checklist.md'
    const file = (path: string) => (url: URL) => url.pathname.endsWith('/file') && url.searchParams.get('path') === path
    const serve = (path: string, content: string) =>
      ({ json: { ...fixtureKnowledgeFiles[path], content, size: Buffer.byteLength(content) } })
    let release!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    let held = false
    try {
      await page.route(file(KNOWLEDGE_FILE_PATH), (route) => route.fulfill(serve(KNOWLEDGE_FILE_PATH,
        fixtureKnowledgeFiles[KNOWLEDGE_FILE_PATH].content!.replace('(release-checklist.md)', '(release-checklist.md#recovery)'))))
      await page.route(file(checklistPath), async (route) => {
        if (!held) {
          held = true
          await gate
        }
        // The link lies far below the section's heading.
        await route.fulfill(serve(checklistPath, fixtureKnowledgeFiles[checklistPath].content!
          .replace('## Recovery', `${'Rehearse each step before sharing it.\n\n'.repeat(40)}## Recovery`)
          .replace('Return to the', `${'Keep each step where the next reader finds it.\n\n'.repeat(40)}Return to the`)))
      })
      await page.getByRole('tab', { name: 'Knowledge' }).click()
      await expect(title).toHaveText('agent-workspace.md')
      await Promise.all([
        page.waitForRequest((req) => file(checklistPath)(new URL(req.url()))),
        reader.getByRole('link', { name: 'release checklist' }).click(),
      ])
      // The reader tabs to a link in the new document as soon as it is drawn,
      // before the section is shown.
      await page.evaluate(() => {
        const panel = document.getElementById('knowledge-panel')!
        const observer = new MutationObserver(() => {
          const link = [...panel.querySelectorAll<HTMLElement>('.workspace-preview__content a')]
            .find((anchor) => anchor.textContent?.trim() === 'workspace field guide')
          if (!link) return
          observer.disconnect()
          link.focus()
        })
        observer.observe(panel, { childList: true, subtree: true })
      })
      release()
      await expect(title).toHaveText('release-checklist.md')
      const link = reader.getByRole('link', { name: 'workspace field guide' })
      await expect(link).toBeFocused()
      // Past the frame after the drawn document, where the section would be shown.
      await expect(reader.getByRole('button', { name: 'Document outline' })).toBeEnabled()
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
      await expect(link).toBeFocused()
      await expect(link).toBeInViewport()
    } finally {
      release()
      fixture.assertHealthy()
    }
  })

  test('keeps drafts, reader position and one width while switching tabs and hiding', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const tabs = page.getByRole('tablist', { name: 'Side panel' })
      const oracle = tabs.getByRole('tab', { name: 'Oracle' })
      const knowledge = tabs.getByRole('tab', { name: 'Knowledge' })
      await expect(tabs.getByRole('tab')).toHaveText(['Oracle', 'Knowledge'])
      await expect(oracle).toHaveAttribute('aria-selected', 'true')
      const message = page.getByRole('textbox', { name: 'Message', exact: true })
      const editor = page.getByRole('textbox', { name: 'Message Oracle' })
      await expect(editor).not.toBeFocused()
      await message.fill('Keep the session draft')
      await editor.fill('Only for Oracle')
      const resize = page.getByRole('separator', { name: 'Resize side panel' })
      await expect(resize).toHaveAttribute('aria-valuenow', '388')
      await resize.press('Shift+ArrowLeft')
      await oracle.press('ArrowRight')
      await expect(knowledge).toBeFocused()
      const reader = page.getByRole('tabpanel', { name: 'Knowledge' })
      // The panel keeps one width; its content sits past the divider's strip.
      const panel = page.locator('#side-panel')
      await expect(panel).toHaveCSS('width', '420px')
      await expect(reader.getByRole('tree')).toBeVisible()
      await expect(reader.getByRole('heading', { name: KNOWLEDGE_DOCUMENT_TITLE })).toBeVisible()
      const content = reader.locator('.workspace-preview__content')
      await content.evaluate((element) => { element.scrollTop = 120 })
      await expect(content).toHaveJSProperty('scrollTop', 120)
      await knowledge.press('Home')
      await expect(oracle).toBeFocused()
      await expect(editor).toHaveValue('Only for Oracle')
      await expect(message).toHaveValue('Keep the session draft')
      await oracle.press('End')
      await expect(content).toHaveJSProperty('scrollTop', 120)
      await page.getByRole('button', { name: 'Hide side panel' }).press('Enter')
      await expect(tabs).toBeHidden()
      const show = page.getByRole('button', { name: 'Show side panel' })
      await expect(show).toBeFocused()
      await show.press('Enter')
      await expect(knowledge).toBeFocused()
      await expect(content).toHaveJSProperty('scrollTop', 120)
      await page.reload()
      await expect(panel).toHaveCSS('width', '420px')
      await resize.press('Home')
      await expect(panel).toHaveCSS('width', '388px')
    } finally { fixture.assertHealthy() }
  })

  test('collapses Sessions before chat is squeezed and keeps Ask and settings independent', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const panel = page.getByRole('tabpanel', { name: 'Oracle' })
      const chat = page.locator('main.conversation')
      const sessions = page.getByRole('searchbox', { name: 'Search sessions' })
      for (const width of [1440, 1080, 961]) {
        await page.setViewportSize({ width, height: 900 })
        await expect(panel).toBeVisible()
        await expect(sessions).toBeVisible({ visible: width !== 961 })
        await settledLayout(page)
        const bounds = (await chat.boundingBox())!
        expect(bounds.width).toBeGreaterThanOrEqual(360)
        expect((await panel.boundingBox())!.x).toBeGreaterThanOrEqual(bounds.x + bounds.width)
        await expect(page.getByRole('button', { name: /^(Un)?dock Oracle/i })).toHaveCount(0)
        await expect(chat.locator('.oracle-bubble')).toHaveCount(0)
      }
      const rail = page.getByRole('navigation', { name: 'App navigation' })
      await rail.getByRole('button', { name: 'Sessions', exact: true }).click()
      await expect(sessions).toBeFocused()
      await expect(panel).toBeHidden()
      await page.getByRole('button', { name: 'Show side panel' }).click()
      await chat.getByRole('button', { name: 'Ask a side question' }).click()
      await chat.getByRole('textbox', { name: 'Side question' }).fill('Which section?')
      await expect(chat.getByRole('region', { name: 'Side questions' })).toBeVisible()
      await expect(panel).toBeVisible()
      await panel.getByRole('button', { name: /^Oracle model:/ }).click()
      const settings = page.getByRole('main', { name: 'App settings' })
      await expect(settings).toBeVisible()
      expect((await settings.boundingBox())!.y).toBeGreaterThan(0)
      await page.keyboard.press('Escape')
      await expect(panel.getByRole('button', { name: /^Oracle model:/ })).toBeFocused()
      await expect(chat.getByRole('textbox', { name: 'Side question' })).toHaveValue('Which section?')
      await chat.getByRole('textbox', { name: 'Side question' }).press('Escape')
      await chat.getByRole('button', { name: 'Configure model, effort, and context' }).click()
      await expect(page.getByRole('dialog', { name: 'Model and context' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(panel).toBeVisible()
    } finally { fixture.assertHealthy() }
  })

  test('keeps the session reader and Oracle shortcut separate across session changes and links', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const editor = page.getByRole('textbox', { name: 'Message Oracle' })
      const message = page.getByRole('textbox', { name: 'Message', exact: true })
      await message.fill('First session draft')
      await message.press('ControlOrMeta+Alt+o')
      await expect(editor).toBeFocused()
      await editor.press('ControlOrMeta+Alt+p')
      await expect(page.locator('#oracle-panel')).toHaveAttribute('data-placement', 'docked')
      await editor.press('ControlOrMeta+Alt+o')
      await expect(message).toBeFocused()
      await page.getByRole('tab', { name: 'Knowledge' }).click()
      const guide = page.getByRole('heading', { name: KNOWLEDGE_DOCUMENT_TITLE })
      await expect(guide).toBeVisible()
      await page.getByRole('button', { name: /^Review session recovery,/ }).click()
      await expect(page.getByRole('heading', { name: 'Release checklist' })).toBeVisible()
      await expect(guide).toBeHidden()
      await page.getByRole('button', { name: /^Plan the knowledge workspace,/ }).click()
      await expect(guide).toBeVisible()
      await expect(message).toHaveValue('First session draft')
      await page.goto(`${fixture.url}&oracle=open`)
      await expect(editor).toBeVisible()
      await expect(guide).toBeHidden()
      await page.getByRole('button', { name: 'Hide side panel' }).click()
      await page.goto(fixture.url)
      await expect(page.getByRole('button', { name: 'Show side panel' })).toBeVisible()
      await page.goto(`${fixture.url}&file=handbook/release-checklist.md`)
      await expect(page.getByRole('heading', { name: 'Release checklist' })).toBeVisible()
    } finally { fixture.assertHealthy() }
  })

  test('offers Knowledge alone when the hub has no Oracle', async ({ page, baseURL }) => {
    const state = createWorkspaceFixtureState()
    state.settings.values.previewFeatures = { uiV2: true }
    const fixture = await setupWorkspaceFixture(page, { baseUrl: baseURL!, state, knowledgeMode: 'hidden' })
    try {
      await page.goto(fixture.url)
      await expect(page.getByRole('tablist', { name: 'Side panel' }).getByRole('tab')).toHaveText(['Knowledge'])
      await expect(page.getByRole('heading', { name: KNOWLEDGE_DOCUMENT_TITLE })).toBeVisible()
      await page.getByRole('button', { name: 'Hide side panel' }).click()
      await page.getByRole('button', { name: 'Show side panel' }).click()
      await expect(page.getByRole('tab', { name: 'Knowledge' })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  test('does not recall session history from an inspector control', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      await page.getByRole('tab', { name: 'Oracle' }).press('ArrowUp')
      await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeEmpty()
    } finally { fixture.assertHealthy() }
  })

  test('keeps a paused Oracle reader in place unless a new decision is waiting', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const transcript = page.getByRole('list', { name: 'Oracle conversation' })
      const oracle = page.getByRole('tab', { name: 'Oracle' })
      const knowledge = page.getByRole('tab', { name: 'Knowledge' })
      await transcript.evaluate((element) => { element.scrollTop = 140 })
      await expect(page.locator('#oracle-panel .manager-transcript__follow')).toBeVisible()
      await knowledge.click()
      await oracle.click()
      await expect(transcript).toHaveJSProperty('scrollTop', 140)
      await knowledge.click()
      fixture.emit({ type: 'manager.message', message: {
        id: 'decision', role: 'activity', content: 'Close the review?', createdAt: FIXTURE_NOW,
        confirmation: { kind: 'close-session', computerId: 'fixture-studio', sessionId: 'review', title: 'Review', state: 'pending' },
      } })
      fixture.emit({ type: 'manager.message', message: {
        id: 'reply', role: 'assistant', content: 'Please confirm.', createdAt: FIXTURE_NOW,
      } })
      await expect(page.getByRole('button', { name: 'Oracle, new reply', exact: true })).toBeVisible()
      await oracle.click()
      await expect(transcript.getByRole('button', { name: 'Keep it' })).toBeInViewport()
    } finally { fixture.assertHealthy() }
  })

  // The Oracle message at the top of the transcript's view.
  function firstVisibleMessage(transcript: Locator) {
    return transcript.evaluate((list) => {
      const top = list.getBoundingClientRect().top
      return [...list.querySelectorAll<HTMLElement>(':scope > li[data-oracle-message]')]
        .find((item) => item.getBoundingClientRect().bottom > top + 1)?.dataset.oracleMessage
    })
  }

  test('keeps a paused Oracle reader inside a reply that rewraps shorter', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 961, height: 700 })
    const fixture = await launch(page, baseURL!)
    try {
      const transcript = page.getByRole('list', { name: 'Oracle conversation' })
      const reply = transcript.locator(':scope > li[data-oracle-message="dock-1"]')
      // Four fifths into the reply, once the docked panel has settled.
      let tall = 0
      await expect(async () => {
        tall = await reply.evaluate((item) => {
          const list = item.parentElement!
          const box = item.getBoundingClientRect()
          list.scrollTop += box.top - list.getBoundingClientRect().top + box.height * 0.8
          return box.height
        })
        expect(await firstVisibleMessage(transcript)).toBe('dock-1')
      }).toPass()
      await expect(page.locator('#oracle-panel .manager-transcript__follow')).toBeVisible()
      await page.getByRole('textbox', { name: 'Message Oracle' }).focus()
      await page.setViewportSize({ width: 960, height: 700 })
      await expect(page.getByRole('dialog', { name: 'Oracle' })).toBeVisible()
      await settledLayout(page)
      expect(await reply.evaluate((item) => item.getBoundingClientRect().height)).toBeLessThan(tall * 0.8)
      await expect.poll(() => firstVisibleMessage(transcript)).toBe('dock-1')
    } finally { fixture.assertHealthy() }
  })

  // Four fifths into a reply, then 961 -> 960 -> 961 px: the reader stays
  // there while the phone sheet and the side panel each settle their width.
  async function phoneRoundTrip(page: Page, baseUrl: string) {
    await page.setViewportSize({ width: 961, height: 700 })
    const fixture = await launch(page, baseUrl)
    try {
      const transcript = page.getByRole('list', { name: 'Oracle conversation' })
      const reply = transcript.locator(':scope > li[data-oracle-message="dock-1"]')
      const near = async () => {
        const share = await reply.evaluate((item) => {
          const list = item.parentElement!
          const box = item.getBoundingClientRect()
          return (list.getBoundingClientRect().top - box.top) / box.height
        })
        return Math.abs(share - 0.8) < 0.02
      }
      const editor = page.getByRole('textbox', { name: 'Message Oracle' })
      await editor.fill('Keep my place')
      await editor.focus()
      await expect(async () => {
        await reply.evaluate((item) => {
          const list = item.parentElement!
          const box = item.getBoundingClientRect()
          list.scrollTop += box.top - list.getBoundingClientRect().top + box.height * 0.8
        })
        expect(await firstVisibleMessage(transcript)).toBe('dock-1')
        expect(await near()).toBe(true)
      }).toPass()
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
      await page.setViewportSize({ width: 960, height: 700 })
      await expect(page.getByRole('dialog', { name: 'Oracle' })).toBeVisible()
      await expect.poll(near).toBe(true)
      // The phone sheet finishes settling before the window widens again.
      await page.waitForTimeout(1_000)
      expect(await near()).toBe(true)
      await page.setViewportSize({ width: 961, height: 700 })
      await expect(page.getByRole('tabpanel', { name: 'Oracle' })).toBeVisible()
      await expect(editor).toBeFocused()
      await page.waitForTimeout(500)
      expect(await firstVisibleMessage(transcript)).toBe('dock-1')
      expect(await near()).toBe(true)
      await expect(editor).toHaveValue('Keep my place')
    } finally { fixture.assertHealthy() }
  }

  test('returns a paused Oracle reader to the same place after a phone round trip', async ({ page, baseURL }) => {
    await phoneRoundTrip(page, baseURL!)
  })

  test('returns a paused Oracle reader to the same place with native scrollbars and reduced motion', async ({
    browserName, playwright, baseURL,
  }) => {
    test.skip(browserName !== 'chromium', 'Only headless Chromium hides scrollbars by default.')
    // Scrollbars that take width change how far the panel's settling rewraps the reply.
    const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })
    try {
      const context = await browser.newContext({
        ...devices['Desktop Chrome'], hasTouch: false, baseURL, serviceWorkers: 'block', reducedMotion: 'reduce',
      })
      await phoneRoundTrip(await context.newPage(), baseURL!)
    } finally { await browser.close() }
  })

  // How far into a message the transcript's top is, as a share of its height.
  function readerShare(reply: Locator) {
    return reply.evaluate((item) => {
      const list = item.parentElement!
      const box = item.getBoundingClientRect()
      return (list.getBoundingClientRect().top - box.top) / box.height
    })
  }

  function nextFrames(page: Page) {
    return page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  }

  test('returns a paused Oracle reader to their message after the panel is resized on Knowledge', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const transcript = page.getByRole('list', { name: 'Oracle conversation' })
      const reply = transcript.locator(':scope > li[data-oracle-message="dock-1"]')
      await expect(async () => {
        await reply.evaluate((item) => {
          const list = item.parentElement!
          const box = item.getBoundingClientRect()
          list.scrollTop += box.top - list.getBoundingClientRect().top + box.height * 0.8
        })
        expect(Math.abs(await readerShare(reply) - 0.8)).toBeLessThan(0.02)
      }).toPass()
      await nextFrames(page)
      const tabs = page.getByRole('tablist', { name: 'Side panel' })
      await tabs.getByRole('tab', { name: 'Knowledge' }).click()
      await expect(page.getByRole('tree')).toBeVisible()
      const resize = page.getByRole('separator', { name: 'Resize side panel' })
      for (let step = 0; step < 4; step += 1) await resize.press('Shift+ArrowLeft')
      await expect(resize).toHaveAttribute('aria-valuenow', '516')
      await tabs.getByRole('tab', { name: 'Oracle' }).click()
      await expect(transcript).toBeVisible()
      await nextFrames(page)
      expect(await firstVisibleMessage(transcript)).toBe('dock-1')
      expect(Math.abs(await readerShare(reply) - 0.8)).toBeLessThan(0.02)
    } finally { fixture.assertHealthy() }
  })

  test('keeps a paused Oracle reader paused when widening brings the end within reach', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const transcript = page.getByRole('list', { name: 'Oracle conversation' })
      const follow = page.locator('#oracle-panel .manager-transcript__follow')
      const distance = () => transcript.evaluate((list) => list.scrollHeight - list.scrollTop - list.clientHeight)
      // 100 px above the end: past the 48 px that still counts as following.
      await expect(async () => {
        await transcript.evaluate((list) => { list.scrollTop = list.scrollHeight - list.clientHeight - 100 })
        await expect(follow).toBeVisible({ timeout: 500 })
      }).toPass()
      await nextFrames(page)
      const resize = page.getByRole('separator', { name: 'Resize side panel' })
      let nearest = await distance()
      for (let step = 0; step < 24 && nearest > 48; step += 1) {
        await resize.press('ArrowLeft')
        await nextFrames(page)
        nearest = Math.min(nearest, await distance())
        await expect(follow).toBeVisible()
      }
      expect(nearest).toBeLessThanOrEqual(48)
      await nextFrames(page)
      await expect(follow).toBeVisible()
    } finally { fixture.assertHealthy() }
  })

  test('hands Oracle tab focus to the phone Oracle button', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 961, height: 700 })
    const fixture = await launch(page, baseURL!)
    try {
      const oracle = page.getByRole('tab', { name: 'Oracle' })
      await oracle.focus()
      await expect(oracle).toBeFocused()
      await page.setViewportSize({ width: 960, height: 700 })
      await expect(page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Oracle', exact: true })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  for (const [from, to] of [[961, 960], [960, 961]] as const) {
    test(`keeps a paused Oracle reader on its message from ${from}px to ${to}px`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: from, height: 700 })
      const fixture = await launch(page, baseURL!)
      try {
        if (from === 960) await page.getByRole('navigation', { name: 'Phone navigation' })
          .getByRole('button', { name: 'Oracle', exact: true }).click()
        const transcript = page.getByRole('list', { name: 'Oracle conversation' })
        const topMessage = () => firstVisibleMessage(transcript)
        await transcript.locator(':scope > li[data-oracle-message="dock-1"]').evaluate((item) => {
          const list = item.parentElement!
          list.scrollTop += item.getBoundingClientRect().top - list.getBoundingClientRect().top
        })
        await expect(page.locator('#oracle-panel .manager-transcript__follow')).toBeVisible()
        await expect.poll(topMessage).toBe('dock-1')
        const editor = page.getByRole('textbox', { name: 'Message Oracle' })
        await editor.focus()
        await page.setViewportSize({ width: to, height: 700 })
        await expect(page.getByRole(to > 960 ? 'tabpanel' : 'dialog', { name: 'Oracle' })).toBeVisible()
        await expect(editor).toBeFocused()
        await expect.poll(topMessage).toBe('dock-1')
        await expect(page.locator('#oracle-panel .manager-transcript__follow')).toBeVisible()
      } finally { fixture.assertHealthy() }
    })
  }

  for (const target of ['tab', 'file'] as const) {
    test(`hands focus from the Knowledge ${target} to the phone reader`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 961, height: 700 })
      const fixture = await launch(page, baseURL!)
      try {
        const knowledge = page.getByRole('tab', { name: 'Knowledge' })
        await knowledge.click()
        await expect(page.locator('#knowledge-panel .workspace-preview__header strong').first())
          .toHaveText('agent-workspace.md')
        const control = target === 'tab' ? knowledge : page.getByRole('treeitem', { name: /agent-workspace\.md/ })
        await control.focus()
        await expect(control).toBeFocused()
        await page.setViewportSize({ width: 390, height: 844 })
        await expect(page.getByRole('button', { name: 'Back to files', exact: true })).toBeFocused()
      } finally { fixture.assertHealthy() }
    })
  }

  test('keeps a Knowledge file focused when the window widens from the phone drawer', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 961, height: 700 })
    const fixture = await launch(page, baseURL!)
    try {
      await page.getByRole('tab', { name: 'Knowledge' }).click()
      await expect(page.locator('#knowledge-panel .workspace-preview__header strong').first())
        .toHaveText('agent-workspace.md')
      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByRole('button', { name: 'Back to files', exact: true }).click()
      const drawerFile = page.locator('.sidebar .sidebar-knowledge').getByRole('treeitem', { name: /release-checklist\.md/ })
      await expect(drawerFile).toBeVisible()
      await drawerFile.focus()
      await expect(drawerFile).toBeFocused()
      await page.setViewportSize({ width: 961, height: 700 })
      await expect(page.locator('#knowledge-panel').getByRole('treeitem', { name: /release-checklist\.md/ })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  // From a tall phone drawer into the shorter side panel tree.
  async function toPhoneDrawerFiles(page: Page) {
    await page.setViewportSize({ width: 961, height: 700 })
    await page.getByRole('tab', { name: 'Knowledge' }).click()
    await expect(page.locator('#knowledge-panel .workspace-preview__header strong').first())
      .toHaveText('agent-workspace.md')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Back to files', exact: true }).click()
    const drawer = page.locator('.sidebar .sidebar-knowledge')
    await expect(drawer).toBeVisible()
    return drawer
  }

  for (const offset of ['without', 'with'] as const) {
    test(`scrolls a focused Knowledge file into the side panel tree when the window widens ${offset} a remembered tree offset`, async ({ page, baseURL }) => {
      const fixture = await launch(page, baseURL!)
      try {
        if (offset === 'with') {
          // The side panel tree remembers where it was left: here, back at its top.
          await page.setViewportSize({ width: 961, height: 700 })
          await page.getByRole('tab', { name: 'Knowledge' }).click()
          const panel = page.locator('#knowledge-panel')
          await panel.getByRole('treeitem', { name: /^reference/ }).click()
          await expect(panel.getByRole('treeitem', { name: /session-context\.md/ })).toBeVisible()
          const panelTree = panel.locator('.knowledge-tree')
          await panelTree.evaluate((tree) => { tree.scrollTop = tree.scrollHeight })
          await nextFrames(page)
          await panelTree.evaluate((tree) => { tree.scrollTop = 0 })
          await nextFrames(page)
        }
        const drawer = await toPhoneDrawerFiles(page)
        const reference = drawer.getByRole('treeitem', { name: /^reference/ })
        if (await reference.getAttribute('aria-expanded') !== 'true') await reference.click()
        const drawerFile = drawer.getByRole('treeitem', { name: /session-context\.md/ })
        await expect(drawerFile).toBeInViewport({ ratio: 1 })
        await drawerFile.focus()
        await page.setViewportSize({ width: 961, height: 700 })
        const file = page.locator('#knowledge-panel').getByRole('treeitem', { name: /session-context\.md/ })
        await expect(file).toBeFocused()
        await expect.poll(() => file.evaluate((element) => {
          const box = element.getBoundingClientRect()
          const view = element.closest('.knowledge-tree')!.getBoundingClientRect()
          return box.top >= view.top - 1 && box.bottom <= view.bottom + 1
        })).toBe(true)
        // And still in view once the tree's own restore has settled.
        await nextFrames(page)
        await nextFrames(page)
        expect(await file.evaluate((element) => {
          const box = element.getBoundingClientRect()
          const view = element.closest('.knowledge-tree')!.getBoundingClientRect()
          return box.top >= view.top - 1 && box.bottom <= view.bottom + 1
        })).toBe(true)
      } finally { fixture.assertHealthy() }
    })
  }

  test('keeps a focused Knowledge breadcrumb focused when the window widens', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const drawer = await toPhoneDrawerFiles(page)
      const crumbs = drawer.getByRole('group', { name: 'Knowledge folder' }).getByRole('button')
      const crumb = crumbs.first()
      const name = (await crumb.textContent())!.trim()
      await crumb.focus()
      await expect(crumb).toBeFocused()
      await page.setViewportSize({ width: 961, height: 700 })
      await expect(page.locator('#knowledge-panel').getByRole('group', { name: 'Knowledge folder' })
        .getByRole('button', { name, exact: true })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  test('reopens the last-used Oracle tab when Show side panel is pressed while Oracle loads', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      await expect(page.getByRole('tab', { name: 'Oracle' })).toHaveAttribute('aria-selected', 'true')
      await page.getByRole('button', { name: 'Hide side panel' }).click()
      const show = page.getByRole('button', { name: 'Show side panel' })
      await expect(show).toBeVisible()
      let release!: () => void
      const answered = new Promise<void>((done) => { release = done })
      await page.route((url) => url.pathname === '/api/manager', async (route) => {
        await answered
        await route.fallback()
      })
      await page.reload()
      await show.click()
      await expect(page.getByRole('tabpanel', { name: 'Knowledge' })).toBeHidden()
      release()
      const oracle = page.getByRole('tab', { name: 'Oracle' })
      await expect(oracle).toHaveAttribute('aria-selected', 'true')
      await expect(oracle).toBeFocused()
      await expect(page.getByRole('tabpanel', { name: 'Knowledge' })).toBeHidden()
    } finally { fixture.assertHealthy() }
  })

  test('opens and keeps Knowledge when Oracle turns out unavailable after Show side panel', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const fixture = await launch(page, baseURL!)
    try {
      await expect(page.getByRole('tab', { name: 'Oracle' })).toHaveAttribute('aria-selected', 'true')
      await page.getByRole('button', { name: 'Hide side panel' }).click()
      const show = page.getByRole('button', { name: 'Show side panel' })
      await expect(show).toBeVisible()
      let release!: () => void
      const answered = new Promise<void>((done) => { release = done })
      await page.route((url) => url.pathname === '/api/manager', async (route) => {
        await answered
        await route.fulfill({ json: {
          available: false, unavailableReason: 'Oracle is turned off on this hub.', status: 'offline',
          messages: [], queued: 0, managedSessions: [],
        } })
      })
      await page.reload()
      await show.click()
      release()
      const knowledge = page.getByRole('tab', { name: 'Knowledge' })
      await expect(knowledge).toHaveAttribute('aria-selected', 'true')
      await expect(knowledge).toBeFocused()
      await expect(page.locator('#knowledge-panel .workspace-preview__header strong').first())
        .toHaveText('agent-workspace.md')
      await page.setViewportSize({ width: 960, height: 700 })
      await expect(page.getByRole('button', { name: 'Back to files', exact: true })).toBeFocused()
    } finally { fixture.assertHealthy() }
  })

  for (const pressed of ['while Oracle loads', 'after Oracle failed to load'] as const) {
    test(`opens Oracle once a retry loads it when Show side panel is pressed ${pressed}`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const fixture = await launch(page, baseURL!)
      try {
        await expect(page.getByRole('tab', { name: 'Oracle' })).toHaveAttribute('aria-selected', 'true')
        await page.getByRole('button', { name: 'Hide side panel' }).click()
        const show = page.getByRole('button', { name: 'Show side panel' })
        await expect(show).toBeVisible()
        let release!: () => void
        const answered = new Promise<void>((done) => { release = done })
        let recovered = false
        // The hub answers, but with an error: unlike a gateway's 503, the app
        // takes this as a failed load rather than a hub that is restarting.
        await page.route((url) => url.pathname === '/api/manager', async (route) => {
          if (recovered) return route.fallback()
          await answered
          await route.fulfill({ status: 500, json: {
            statusCode: 500, error: 'Internal Server Error', message: 'Oracle snapshot failed',
          } })
        })
        const failed = page.waitForResponse((res) => new URL(res.url()).pathname === '/api/manager')
        await page.reload()
        if (pressed === 'while Oracle loads') await show.click()
        release()
        expect((await failed).status()).toBe(500)
        if (pressed !== 'while Oracle loads') {
          // The phone bar says why Oracle can't be opened once the app has the failure.
          await page.setViewportSize({ width: 960, height: 700 })
          await expect(page.getByRole('navigation', { name: 'Phone navigation' })
            .getByRole('button', { name: 'Oracle, unavailable' })).toHaveAccessibleDescription(/^Oracle could not be reached/)
          await page.setViewportSize({ width: 1280, height: 800 })
          await show.click()
        }
        // Knowledge stands in while Oracle can't be reached, without becoming the chosen tab.
        const knowledge = page.getByRole('tab', { name: 'Knowledge' })
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        await expect(knowledge).toBeFocused()
        recovered = true
        await page.evaluate(() => window.dispatchEvent(new Event('agentic-remote:authoritative-refresh')))
        const oracle = page.getByRole('tab', { name: 'Oracle' })
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        await expect(oracle).toBeFocused()
        await expect(page.getByRole('tabpanel', { name: 'Knowledge' })).toBeHidden()
      } finally { fixture.assertHealthy() }
    })
  }

  for (const reloading of [false, true]) {
    test(`keeps a file opened while Knowledge stands in for Oracle, and its saved layout${reloading ? ' across a reload' : ''}`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const fixture = await launch(page, baseURL!)
      try {
        const oracle = page.getByRole('tab', { name: 'Oracle' })
        const knowledge = page.getByRole('tab', { name: 'Knowledge' })
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        // Knowledge is saved to open expanded.
        await knowledge.click()
        await page.getByRole('button', { name: 'Expand knowledge panel' }).click()
        await expect(page.getByRole('button', { name: 'Minimize knowledge panel' })).toBeVisible()
        await oracle.click()
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        await page.getByRole('button', { name: 'Hide side panel' }).click()
        const show = page.getByRole('button', { name: 'Show side panel' })
        await expect(show).toBeVisible()
        let recovered = false
        await page.route((url) => url.pathname === '/api/manager', (route) => recovered
          ? route.fallback()
          : route.fulfill({ status: 500, json: {
            statusCode: 500, error: 'Internal Server Error', message: 'Oracle snapshot failed',
          } }))
        await page.reload()
        await show.click()
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        const title = page.locator('#knowledge-panel .workspace-preview__header strong').first()
        await expect(title).toHaveText('agent-workspace.md')
        await page.getByRole('treeitem', { name: /release-checklist\.md/ }).click()
        await expect(title).toHaveText('release-checklist.md')
        recovered = true
        await page.evaluate(() => window.dispatchEvent(new Event('agentic-remote:authoritative-refresh')))
        // Oracle's tab is back, but the file the user opened stays in front.
        await expect(oracle).toBeVisible()
        await expect(oracle).toHaveAttribute('aria-selected', 'false')
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        await expect(title).toHaveText('release-checklist.md')
        await expect(title).toBeVisible()
        if (reloading) {
          await page.reload()
          await expect(knowledge).toHaveAttribute('aria-selected', 'true')
          await expect(page.getByRole('button', { name: 'Expand knowledge panel' })).toBeVisible()
        }
        // Standing in docked didn't replace the layout Knowledge is saved to open in.
        await page.getByRole('button', { name: 'Hide side panel' }).click()
        await show.click()
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        await expect(page.getByRole('button', { name: 'Minimize knowledge panel' })).toBeVisible()
      } finally { fixture.assertHealthy() }
    })
  }

  for (const outcome of ['arrives', 'is abandoned', 'fails'] as const) {
    test(outcome === 'arrives'
      ? 'keeps Knowledge in front of Oracle once a file opened while it stands in arrives'
      : `hands the side panel back to Oracle when a file opened while Knowledge stands in ${outcome}`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const fixture = await launch(page, baseURL!)
      let release!: () => void
      const gate = new Promise<void>((resolve) => { release = resolve })
      try {
        const oracle = page.getByRole('tab', { name: 'Oracle' })
        const knowledge = page.getByRole('tab', { name: 'Knowledge' })
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        await page.getByRole('button', { name: 'Hide side panel' }).click()
        const show = page.getByRole('button', { name: 'Show side panel' })
        await expect(show).toBeVisible()
        let recovered = false
        await page.route((url) => url.pathname === '/api/manager', (route) => recovered
          ? route.fallback()
          : route.fulfill({ status: 500, json: {
            statusCode: 500, error: 'Internal Server Error', message: 'Oracle snapshot failed',
          } }))
        await page.reload()
        await show.click()
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        const title = page.locator('#knowledge-panel .workspace-preview__header strong').first()
        await expect(title).toHaveText('agent-workspace.md')
        const checklist = (url: URL) => url.pathname.endsWith('/file') &&
          url.searchParams.get('path') === 'handbook/release-checklist.md'
        await page.route(checklist, async (route) => {
          await gate
          if (outcome === 'fails') {
            await route.fulfill({ status: 500, json: { error: 'The file could not be read.' } })
          } else {
            await route.fallback()
          }
        }, { times: 1 })
        const response = page.waitForResponse((res) => checklist(new URL(res.url())))
        await Promise.all([
          page.waitForRequest((req) => checklist(new URL(req.url()))),
          page.getByRole('treeitem', { name: /release-checklist\.md/ }).click(),
        ])
        if (outcome === 'is abandoned') {
          await page.getByRole('button', { name: 'Collapse all folders' }).click()
          await expect(page.getByRole('button', { name: 'Refresh current folder' })).toBeEnabled()
        } else {
          // While the file is being read, Knowledge stays in front of an Oracle that loads.
          recovered = true
          await page.evaluate(() => window.dispatchEvent(new Event('agentic-remote:authoritative-refresh')))
          await expect(oracle).toBeVisible()
          await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        }
        release()
        await (await response).finished()
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
        if (outcome === 'is abandoned') {
          recovered = true
          await page.evaluate(() => window.dispatchEvent(new Event('agentic-remote:authoritative-refresh')))
        }
        if (outcome === 'arrives') {
          await expect(title).toHaveText('release-checklist.md')
          await expect(knowledge).toHaveAttribute('aria-selected', 'true')
          await expect(oracle).toHaveAttribute('aria-selected', 'false')
        } else {
          // The pending hand-off to Oracle resumes, and takes the focus left in Knowledge.
          await expect(oracle).toHaveAttribute('aria-selected', 'true')
          await expect(oracle).toBeFocused()
          await expect(page.getByRole('tabpanel', { name: 'Knowledge' })).toBeHidden()
        }
      } finally {
        release()
        fixture.assertHealthy()
      }
    })
  }

  for (const input of ['pointer', 'keyboard'] as const) {
    test(`switches to Oracle with the ${input} while a file opened in stand-in Knowledge is still read`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const fixture = await launch(page, baseURL!)
      let release!: () => void
      const gate = new Promise<void>((resolve) => { release = resolve })
      try {
        const oracle = page.getByRole('tab', { name: 'Oracle' })
        const knowledge = page.getByRole('tab', { name: 'Knowledge' })
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        await page.getByRole('button', { name: 'Hide side panel' }).click()
        const show = page.getByRole('button', { name: 'Show side panel' })
        await expect(show).toBeVisible()
        let recovered = false
        await page.route((url) => url.pathname === '/api/manager', (route) => recovered
          ? route.fallback()
          : route.fulfill({ status: 500, json: {
            statusCode: 500, error: 'Internal Server Error', message: 'Oracle snapshot failed',
          } }))
        await page.reload()
        await show.click()
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        const title = page.locator('#knowledge-panel .workspace-preview__header strong').first()
        await expect(title).toHaveText('agent-workspace.md')
        const checklist = (url: URL) => url.pathname.endsWith('/file') &&
          url.searchParams.get('path') === 'handbook/release-checklist.md'
        await page.route(checklist, async (route) => {
          await gate
          await route.fallback()
        }, { times: 1 })
        const response = page.waitForResponse((res) => checklist(new URL(res.url())))
        await Promise.all([
          page.waitForRequest((req) => checklist(new URL(req.url()))),
          page.getByRole('treeitem', { name: /release-checklist\.md/ }).click(),
        ])
        recovered = true
        await page.evaluate(() => window.dispatchEvent(new Event('agentic-remote:authoritative-refresh')))
        await expect(oracle).toBeVisible()
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        if (input === 'pointer') {
          await oracle.click()
        } else {
          await knowledge.focus()
          await page.keyboard.press('ArrowLeft')
        }
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        await expect(oracle).toBeFocused()
        // The file still arrives, without taking the panel back from Oracle.
        release()
        await (await response).finished()
        await expect(title).toHaveText('release-checklist.md')
        await expect(page.getByRole('tabpanel', { name: 'Knowledge', includeHidden: true })).toBeHidden()
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        await expect(oracle).toBeFocused()
        await knowledge.click()
        await expect(title).toHaveText('release-checklist.md')
        await expect(title).toBeVisible()
      } finally {
        release()
        fixture.assertHealthy()
      }
    })
  }

  for (const focus of ['the file', 'Knowledge\'s tab', 'the session composer'] as const) {
    test(focus === 'the session composer'
      ? 'leaves focus in the session composer when Knowledge standing in since startup gives way to Oracle'
      : `hands focus left on ${focus} to Oracle's tab when Knowledge standing in since startup gives way`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const fixture = await launch(page, baseURL!)
      let release!: () => void
      const gate = new Promise<void>((resolve) => { release = resolve })
      try {
        const oracle = page.getByRole('tab', { name: 'Oracle' })
        const knowledge = page.getByRole('tab', { name: 'Knowledge' })
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        let recovered = false
        await page.route((url) => url.pathname === '/api/manager', (route) => recovered
          ? route.fallback()
          : route.fulfill({ status: 500, json: {
            statusCode: 500, error: 'Internal Server Error', message: 'Oracle snapshot failed',
          } }))
        // Oracle was open, so Knowledge stands in on its own after the reload.
        await page.reload()
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        const title = page.locator('#knowledge-panel .workspace-preview__header strong').first()
        await expect(title).toHaveText('agent-workspace.md')
        const checklist = (url: URL) => url.pathname.endsWith('/file') &&
          url.searchParams.get('path') === 'handbook/release-checklist.md'
        await page.route(checklist, async (route) => {
          await gate
          await route.fulfill({ status: 500, json: { error: 'The file could not be read.' } })
        }, { times: 1 })
        const response = page.waitForResponse((res) => checklist(new URL(res.url())))
        const file = page.getByRole('treeitem', { name: /release-checklist\.md/ })
        await Promise.all([page.waitForRequest((req) => checklist(new URL(req.url()))), file.click()])
        const composer = page.getByRole('textbox', { name: 'Message', exact: true })
        if (focus === 'the session composer') await composer.focus()
        if (focus === 'Knowledge\'s tab') await knowledge.focus()
        recovered = true
        await page.evaluate(() => window.dispatchEvent(new Event('agentic-remote:authoritative-refresh')))
        await expect(oracle).toBeVisible()
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        release()
        await (await response).finished()
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        await expect(focus === 'the session composer' ? composer : oracle).toBeFocused()
      } finally {
        release()
        fixture.assertHealthy()
      }
    })
  }

  for (const opened of ['on startup', 'by Show side panel'] as const) {
    test(`leaves focus on the page when Knowledge standing in ${opened} gives way to Oracle after a click elsewhere`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const fixture = await launch(page, baseURL!)
      try {
        const oracle = page.getByRole('tab', { name: 'Oracle' })
        const knowledge = page.getByRole('tab', { name: 'Knowledge' })
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        if (opened === 'by Show side panel') {
          await page.getByRole('button', { name: 'Hide side panel' }).click()
          await expect(page.getByRole('button', { name: 'Show side panel' })).toBeVisible()
        }
        let recovered = false
        await page.route((url) => url.pathname === '/api/manager', (route) => recovered
          ? route.fallback()
          : route.fulfill({ status: 500, json: {
            statusCode: 500, error: 'Internal Server Error', message: 'Oracle snapshot failed',
          } }))
        await page.reload()
        if (opened === 'by Show side panel') {
          await page.getByRole('button', { name: 'Show side panel' }).click()
          await expect(knowledge).toBeFocused()
        }
        await expect(knowledge).toHaveAttribute('aria-selected', 'true')
        const reference = page.getByRole('treeitem', { name: 'reference' })
        await reference.click()
        await expect(reference).toBeFocused()
        // Clicking blank conversation space only blurs Knowledge.
        await page.locator('.timeline').click({ position: { x: 4, y: 4 } })
        await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true)
        recovered = true
        await page.evaluate(() => window.dispatchEvent(new Event('agentic-remote:authoritative-refresh')))
        await expect(oracle).toHaveAttribute('aria-selected', 'true')
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
        await expect(oracle).not.toBeFocused()
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
      } finally { fixture.assertHealthy() }
    })
  }

  test('leaves focus on the page when Oracle opens after Show side panel and a click elsewhere', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const fixture = await launch(page, baseURL!)
    try {
      const oracle = page.getByRole('tab', { name: 'Oracle' })
      await expect(oracle).toHaveAttribute('aria-selected', 'true')
      await page.getByRole('button', { name: 'Hide side panel' }).click()
      const show = page.getByRole('button', { name: 'Show side panel' })
      await expect(show).toBeVisible()
      let release!: () => void
      const answered = new Promise<void>((done) => { release = done })
      await page.route((url) => url.pathname === '/api/manager', async (route) => {
        await answered
        await route.fallback()
      })
      await page.reload()
      // Show side panel is pressed while Oracle loads, then the user moves on
      // before any tab appears.
      await show.click()
      await page.locator('.timeline').click({ position: { x: 4, y: 4 } })
      await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true)
      release()
      await expect(oracle).toHaveAttribute('aria-selected', 'true')
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
      await expect(oracle).not.toBeFocused()
      expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
    } finally { fixture.assertHealthy() }
  })

  test('drops a pending Show side panel once the window narrows to the phone layout', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const fixture = await launch(page, baseURL!)
    try {
      await expect(page.getByRole('tab', { name: 'Oracle' })).toHaveAttribute('aria-selected', 'true')
      await page.getByRole('button', { name: 'Hide side panel' }).click()
      const show = page.getByRole('button', { name: 'Show side panel' })
      await expect(show).toBeVisible()
      let release!: () => void
      const answered = new Promise<void>((done) => { release = done })
      await page.route((url) => url.pathname === '/api/manager', async (route) => {
        await answered
        await route.fulfill({ json: {
          available: false, unavailableReason: 'Oracle is turned off on this hub.', status: 'offline',
          messages: [], queued: 0, managedSessions: [],
        } })
      })
      await page.reload()
      await show.click()
      await page.setViewportSize({ width: 960, height: 700 })
      const message = page.getByRole('textbox', { name: 'Message', exact: true })
      await message.click()
      await page.keyboard.type('Still typing')
      const response = page.waitForResponse((res) => new URL(res.url()).pathname === '/api/manager')
      release()
      await (await response).finished()
      // The phone bar says why Oracle is off once the app has the hub's answer,
      // and the phone still has no reader over the composer.
      await expect(page.getByRole('navigation', { name: 'Phone navigation' })
        .getByRole('button', { name: 'Oracle, unavailable' })).toHaveAccessibleDescription('Oracle is turned off on this hub.')
      await expect(page.getByRole('button', { name: 'Back to files', exact: true })).toHaveCount(0)
      await expect(message).toBeFocused()
      await expect(message).toHaveValue('Still typing')
      // Back on the desktop the panel shows Knowledge, and typing keeps its place.
      await page.setViewportSize({ width: 1280, height: 800 })
      await expect(page.getByRole('tab', { name: 'Knowledge' })).toHaveAttribute('aria-selected', 'true')
      await expect(message).toBeFocused()
      await expect(message).toHaveValue('Still typing')
    } finally { fixture.assertHealthy() }
  })

  test.describe('side panel divider', () => {
    // The contrast of the divider's painted stripe against the panel, and how
    // wide a pointer still lands on it mid-transcript.
    async function divider(page: Page) {
      return page.getByRole('separator', { name: 'Resize side panel' }).evaluate((resizer) => {
        const parse = (color: string) => {
          const srgb = color.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/)
          if (srgb) return { rgb: srgb.slice(1, 4).map((value) => Number(value) * 255), alpha: Number(srgb[4] ?? 1) }
          const values = color.match(/[\d.]+/g)!.map(Number)
          return { rgb: values.slice(0, 3), alpha: values[3] ?? 1 }
        }
        const luminance = (rgb: number[]) => {
          const [r, g, b] = rgb.map((value) => {
            const channel = value / 255
            return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
          })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        let backdrop = 'rgba(0, 0, 0, 0)'
        for (let element: Element | null = document.getElementById('side-panel'); element && parse(backdrop).alpha === 0; element = element.parentElement) {
          backdrop = getComputedStyle(element).backgroundColor
        }
        const under = parse(backdrop).rgb
        const stripe = parse(getComputedStyle(resizer, '::after').backgroundColor)
        const painted = stripe.rgb.map((value, index) => value * stripe.alpha + under[index] * (1 - stripe.alpha))
        const [light, dark] = [luminance(painted), luminance(under)].sort((a, b) => b - a)
        const box = resizer.getBoundingClientRect()
        const y = window.innerHeight / 2
        let width = 0
        for (let x = Math.floor(box.left) - 40; x <= box.right + 40; x += 1) {
          if (document.elementFromPoint(x, y) === resizer) width += 1
        }
        return { contrast: (light + 0.05) / (dark + 0.05), width }
      })
    }

    // The point of each control nearest the divider still belongs to it.
    async function neighboursClear(page: Page, knowledge = false) {
      const controls = knowledge ? [
        page.getByRole('tab', { name: 'Oracle' }),
        page.getByRole('button', { name: 'Choose Knowledge root' }),
        page.getByRole('treeitem', { name: /agent-workspace\.md/ }),
      ] : [
        page.getByRole('tab', { name: 'Oracle' }),
        page.getByRole('button', { name: 'Session actions', exact: true }),
        page.getByRole('textbox', { name: 'Message Oracle' }),
        page.getByRole('main').getByRole('button', { name: 'Send message', exact: true }),
      ]
      const resizer = await page.getByRole('separator', { name: 'Resize side panel' }).boundingBox()
      const centre = resizer!.x + resizer!.width / 2
      for (const control of controls) {
        const box = (await control.boundingBox())!
        const x = box.x > centre ? box.x + 1 : box.x + box.width - 1
        expect(await control.evaluate((element, point) =>
          element.contains(document.elementFromPoint(point.x, point.y)), { x, y: box.y + box.height / 2 })).toBe(true)
      }
    }

    // The chat's own edge, where its scrollbar sits, stays the chat's.
    async function chatEdgeClear(page: Page) {
      const chat = (await page.getByRole('main').boundingBox())!
      expect(await page.getByRole('main').evaluate((main, point) =>
        main.contains(document.elementFromPoint(point.x, point.y)), {
        x: chat.x + chat.width - 1, y: chat.y + chat.height / 2,
      })).toBe(true)
    }

    test('offers a 32px target with a 3:1 stripe in Light, clear of the chat scrollbar and panel controls', async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const fixture = await launch(page, baseURL!, 'light')
      try {
        await page.getByRole('separator', { name: 'Resize side panel' }).focus()
        await expect.poll(async () => (await divider(page)).contrast).toBeGreaterThanOrEqual(3)
        expect((await divider(page)).width).toBeGreaterThanOrEqual(32)
        await neighboursClear(page)
        await chatEdgeClear(page)
        await page.getByRole('tab', { name: 'Knowledge' }).click()
        await expect(page.getByRole('treeitem', { name: /agent-workspace\.md/ })).toBeVisible()
        expect((await divider(page)).width).toBeGreaterThanOrEqual(32)
        await neighboursClear(page, true)
      } finally { fixture.assertHealthy() }
    })

    test.describe('on touch', () => {
      test.use({ hasTouch: true, isMobile: true })

      test('offers a 44px target clear of the chat scrollbar and panel controls', async ({ page, baseURL }) => {
        await page.setViewportSize({ width: 961, height: 700 })
        const fixture = await launch(page, baseURL!, 'light')
        try {
          expect((await divider(page)).width).toBeGreaterThanOrEqual(44)
          await neighboursClear(page)
          await chatEdgeClear(page)
          await page.getByRole('tab', { name: 'Knowledge' }).click()
          await expect(page.getByRole('treeitem', { name: /agent-workspace\.md/ })).toBeVisible()
          await neighboursClear(page, true)
        } finally { fixture.assertHealthy() }
      })

      test('fits the header, tree and its 44px buttons at the minimum width', async ({ page, baseURL }) => {
        await page.setViewportSize({ width: 961, height: 700 })
        const fixture = await launch(page, baseURL!)
        try {
          await page.getByRole('tab', { name: 'Knowledge' }).click()
          const tree = page.getByRole('tree')
          await expect(tree).toBeVisible()
          const resize = page.getByRole('separator', { name: 'Resize side panel' })
          for (let step = 0; step < 8; step += 1) await resize.press('ArrowRight')
          await expect(resize).toHaveAttribute('aria-valuenow', '340')
          expect((await divider(page)).width).toBeGreaterThanOrEqual(44)
          const panel = page.locator('#side-panel')
          expect(await panel.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
          const right = await page.evaluate(() => window.innerWidth)
          for (const part of [panel.locator('.side-panel__header'), tree]) {
            const box = (await part.boundingBox())!
            expect(box.x + box.width).toBeLessThanOrEqual(right)
          }
          for (const name of ['Expand knowledge panel', 'Hide side panel']) {
            const button = page.getByRole('button', { name, exact: true })
            const box = (await button.boundingBox())!
            expect(box.width).toBeGreaterThanOrEqual(44)
            expect(box.x + box.width).toBeLessThanOrEqual(right)
            for (const x of [box.x + 1, box.x + box.width - 1]) {
              expect(await button.evaluate((element, point) =>
                element.contains(document.elementFromPoint(point.x, point.y)), { x, y: box.y + box.height / 2 })).toBe(true)
            }
          }
        } finally { fixture.assertHealthy() }
      })
    })
  })

  test('keeps Source through the phone breakpoint and room for expanded reading with a wide sidebar', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      const sidebar = page.getByRole('separator', { name: 'Resize sidebar' })
      for (let i = 0; i < 8; i++) await sidebar.press('Shift+ArrowRight')
      await page.getByRole('tab', { name: 'Knowledge' }).click()
      const source = page.locator('#knowledge-panel').getByRole('button', { name: 'Source' })
      await source.click()
      await page.setViewportSize({ width: 960, height: 650 })
      await expect(page.getByRole('navigation', { name: 'Phone navigation' })).toBeVisible()
      await expect(source).toHaveAttribute('aria-pressed', 'true')
      await page.setViewportSize({ width: 961, height: 650 })
      await page.getByRole('button', { name: 'Expand knowledge panel' }).click()
      await expect(source).toHaveAttribute('aria-pressed', 'true')
      await settledLayout(page)
      expect((await page.locator('.knowledge-panel__reader').boundingBox())!.width).toBeGreaterThanOrEqual(340)
    } finally { fixture.assertHealthy() }
  })

  test('reserves the legacy placement shortcut without offering unpinning in Settings', async ({ page, baseURL }) => {
    const fixture = await launch(page, baseURL!)
    try {
      await page.getByRole('button', { name: 'App settings', exact: true }).click()
      const settings = page.getByRole('main', { name: 'App settings' })
      await settings.getByRole('button', { name: /^Interface/ }).click()
      await expect(settings.getByRole('button', { name: /Dock or undock Oracle/ })).toHaveCount(0)
      await settings.getByRole('button', { name: 'Change the keys for Open or close knowledge' }).click()
      await page.keyboard.press('ControlOrMeta+Alt+p')
      await expect(settings.getByText(/already does|reserved/)).toBeVisible()
    } finally { fixture.assertHealthy() }
  })
})

const followUpTitle = 'Review the checklist'
const dreamerWithTasks: DreamerSnapshot = {
  available: true,
  revision: 3,
  settings: { enabled: true, timeZone: 'UTC' },
  plan: {
    id: 'fixture-morning-plan',
    localDate: FIXTURE_NOW.slice(0, 10),
    createdAt: FIXTURE_NOW,
    timeZone: 'UTC',
    coverage: [],
    omitted: 0,
    items: [{ id: 'review', label: followUpTitle, reason: 'Follow up on the draft.', source: 'task', taskId: 'fixture-review', status: 'pending' }],
  },
  tasks: [{
    id: 'fixture-review', revision: 1, title: followUpTitle, summary: 'The draft is ready.',
    nextAction: 'Read the draft.', owner: 'user', status: 'ready', sourceEventIds: [], attempts: [],
    createdAt: FIXTURE_NOW, updatedAt: FIXTURE_NOW,
  }],
}

for (const viewport of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
]) {
  for (const uiV2 of [false, true]) {
    test(`omits Dreamer from ${viewport.name} Oracle with UI v2 ${uiV2 ? 'on' : 'off'}`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      const state = createWorkspaceFixtureState()
      state.settings.values.previewFeatures = { uiV2 }
      const fixture = await setupWorkspaceFixture(page, {
        baseUrl: baseURL!, knowledgeMode: 'hidden', manager: longConversation(), state, dreamer: dreamerWithTasks,
      })
      try {
        // The socket's startup refresh still reads Dreamer independently of Oracle.
        const [startupDreamer] = await Promise.all([
          page.waitForResponse((response) =>
            response.request().method() === 'GET' && new URL(response.url()).pathname === '/api/manager/dreamer'),
          page.goto(fixture.url),
        ])
        expect(await startupDreamer.json()).toEqual(dreamerWithTasks)
        if (uiV2) await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
        const launcher = oracleLauncher(page)
        await expect(launcher).toBeVisible()
        const reads = () => fixture.requests.filter(({ path }) => path.startsWith('/api/manager/dreamer')).length
        const beforeOpen = reads()
        if (!uiV2 || viewport.name === 'phone') await launcher.click()
        const oracle = page.locator('#oracle-panel')
        await expect(oracle.getByRole('textbox', { name: 'Message Oracle' })).toBeVisible()
        await expect(oracle).not.toContainText(/Morning plan|Loading Dreamer|Retry Dreamer/)
        await expect(oracle).not.toContainText(followUpTitle)
        expect(reads()).toBe(beforeOpen)
      } finally { fixture.assertHealthy() }
    })
  }
}

test('still loads and saves Dreamer in Oracle Settings', async ({ page, baseURL }) => {
  const state = createWorkspaceFixtureState()
  state.settings.values.previewFeatures = { uiV2: true }
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, knowledgeMode: 'hidden', manager: longConversation(), state, dreamer: dreamerWithTasks,
  })
  try {
    await page.goto(fixture.url)
    await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
    await page.getByRole('tabpanel', { name: 'Oracle' }).getByRole('button', { name: /^Oracle model:/ }).click()
    const dreamer = page.getByRole('main', { name: 'App settings' }).getByRole('region', { name: 'Dreamer settings' })
    const enabled = dreamer.getByRole('checkbox', { name: 'Enable Dreamer' })
    const timezone = dreamer.getByRole('textbox', { name: 'Dreamer timezone' })
    await expect(enabled).toBeChecked()
    await expect(timezone).toHaveValue('UTC')
    await enabled.uncheck()
    await timezone.fill('Europe/Berlin')
    const saved = page.waitForRequest((request) =>
      request.method() === 'PUT' && new URL(request.url()).pathname === '/api/manager/dreamer/settings')
    await dreamer.getByRole('button', { name: 'Save Dreamer' }).click()
    expect((await saved).postDataJSON()).toEqual({ revision: 3, enabled: false, timeZone: 'Europe/Berlin' })
    await expect(dreamer.getByRole('status')).toHaveText('Dreamer settings saved.')
  } finally { fixture.assertHealthy() }
})

test('returns focus to the Oracle model button after switching UI versions in Settings', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const state = createWorkspaceFixtureState()
  state.settings.values.previewFeatures = { uiV2: true }
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: baseURL!, knowledgeMode: 'hidden', manager: longConversation(), state,
  })
  try {
    await page.goto(fixture.url)
    await page.getByRole('navigation', { name: 'Phone navigation' })
      .getByRole('button', { name: /^Oracle(?:,|$)/ }).click()
    const oracle = page.locator('#oracle-panel')
    const editor = oracle.getByRole('textbox', { name: 'Message Oracle' })
    const model = oracle.getByRole('button', { name: /^Oracle model:/ })
    await editor.focus()
    await expect(editor).toBeFocused()
    // Safari pointer activation can leave the editor focused until Settings opens.
    await model.evaluate((button: HTMLButtonElement) => button.click())
    const settings = page.getByRole('main', { name: 'App settings' })
    await settings.getByRole('button', { name: /^All settings$/ }).click()
    await settings.getByRole('button', { name: /^Interface/ }).click()
    // Let category navigation finish moving focus before pressing Space.
    await expect(settings.getByRole('heading', { name: 'Interface', exact: true })).toBeFocused()
    await settings.getByRole('checkbox', { name: 'UI v2' }).press('Space')
    const legacy = page.getByRole('dialog', { name: 'App settings' })
    await legacy.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(legacy).toBeHidden()
    await expect(model).toBeFocused()

    await model.press('Enter')
    await legacy.getByRole('searchbox', { name: 'Search settings' }).fill('UI v2')
    await legacy.getByRole('button', { name: /^Interface/ }).press('Enter')
    await expect(legacy.getByRole('heading', { name: 'Interface', exact: true })).toBeFocused()
    await legacy.getByRole('checkbox', { name: 'UI v2' }).press('Space')
    await settings.getByRole('button', { name: 'Close settings', exact: true }).press('Enter')
    await expect(settings).toBeHidden()
    await expect(model).toBeFocused()
  } finally {
    fixture.assertHealthy()
  }
})

async function expectDockedInsideWindow(
  page: Page,
  viewport: { width: number; height: number },
) {
  const panel = page.locator('#oracle-panel')
  await expect(panel).toHaveAttribute('data-placement', 'docked')
  for (const region of [panel, page.locator('.workspace')]) {
    const bounds = await region.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.y).toBe(0)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height)
  }
  const transcript = panel.locator('.manager-transcript')
  expect(
    await transcript.evaluate((list) => list.scrollHeight > list.clientHeight),
  ).toBe(true)
  await expect(
    panel.getByRole('button', { name: 'Undock Oracle', exact: true }),
  ).toBeInViewport({ ratio: 1 })
  await expect(
    panel.getByRole('textbox', { name: 'Message Oracle', exact: true }),
  ).toBeInViewport({ ratio: 1 })
}

for (const viewport of [
  { name: 'beside the sessions', width: 1280, height: 800, knowledge: 'hidden' },
  { name: 'beside docked Knowledge', width: 1920, height: 1080, knowledge: 'docked' },
] as const) {
  test(`keeps docked Oracle inside the window ${viewport.name}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: testInfo.project.use.baseURL!,
      knowledgeMode: viewport.knowledge,
      manager: longConversation(),
      preserveStorageOnReload: true,
    })
    try {
      await page.goto('/')
      await openDockedOracle(page)
      await expectDockedInsideWindow(page, viewport)

      // Opening straight into the docked panel is where the page used to scroll.
      await page.goto('/?oracle=open')
      await expectDockedInsideWindow(page, viewport)
    } finally {
      fixture.assertHealthy()
    }
  })
}

test('leaves the classic docked Oracle reader scroll offset alone while resizing', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'hidden', manager: longConversation(), preserveStorageOnReload: true,
  })
  try {
    await page.goto('/')
    await openDockedOracle(page)
    const transcript = page.getByRole('list', { name: 'Oracle conversation' })
    await transcript.locator(':scope > li[data-oracle-message="dock-1"]').evaluate((item) => {
      const list = item.parentElement!
      const box = item.getBoundingClientRect()
      list.scrollTop += box.top - list.getBoundingClientRect().top + box.height * 0.8
    })
    const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    await frames()
    const before = await transcript.evaluate((list) => list.scrollTop)
    expect(before).toBeGreaterThan(0)
    const resize = page.getByRole('separator', { name: 'Resize Oracle' })
    for (let step = 0; step < 4; step += 1) await resize.press('Shift+ArrowLeft')
    await frames()
    expect(await transcript.evaluate((list) => list.scrollTop)).toBe(before)
  } finally { fixture.assertHealthy() }
})

// The panel takes its width from the conversation, which can be left as
// narrow as 360px; its header and status line must still fit in that column.
for (const viewport of [
  { name: 'at its narrowest', width: 1100, height: 800 },
  { name: 'beside the default panel', width: 1280, height: 800 },
] as const) {
  test(`fits the conversation beside docked Oracle ${viewport.name}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: testInfo.project.use.baseURL!,
      knowledgeMode: 'hidden',
      manager: longConversation(),
      preserveStorageOnReload: true,
    })
    try {
      await page.goto('/')
      await openDockedOracle(page)
      const conversation = page.locator('main.conversation')
      const knowledge = conversation.getByRole('button', {
        name: 'Session knowledge',
        exact: true,
      })
      await expect(knowledge).toBeVisible()
      await expect(knowledge.locator('.header-action-label')).toBeHidden()

      const statusline = page.getByTestId('web-statusline')
      expect(
        await statusline.evaluate((line) => line.scrollWidth <= line.clientWidth),
      ).toBe(true)
      const lineBox = await statusline.boundingBox()
      const tasksBox = await statusline
        .getByTitle('View background tasks', { exact: true })
        .boundingBox()
      expect(tasksBox!.x + tasksBox!.width).toBeLessThanOrEqual(lineBox!.x + lineBox!.width)
    } finally {
      fixture.assertHealthy()
    }
  })
}

test('scrolls a wide table in a docked Oracle answer without breaking its words', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: testInfo.project.use.baseURL!,
    knowledgeMode: 'hidden',
    manager: tableAnswer(),
    preserveStorageOnReload: true,
  })
  try {
    await page.goto('/')
    await openDockedOracle(page)
    const panel = page.locator('#oracle-panel')
    const table = panel.locator('.manager-message--assistant table')
    await expect(table).toBeVisible()
    expect(await table.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
    expect(
      await panel
        .locator('.manager-transcript')
        .evaluate((list) => list.scrollWidth <= list.clientWidth),
    ).toBe(true)

    const brokenWords = await table.evaluate((element) => {
      const broken: string[] = []
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const word = node.textContent?.trim() ?? ''
        if (!word || /\s/.test(word)) continue
        const range = document.createRange()
        range.selectNodeContents(node)
        const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
        if (lines.size > 1) broken.push(word)
      }
      return broken
    })
    expect(brokenWords).toEqual([])
  } finally {
    fixture.assertHealthy()
  }
})

test.describe('with a mouse', () => {
  // The project emulates touch; Oracle's rule must not depend on it.
  test.use({ hasTouch: false })

  test('folds a long message you send on a desktop to eight lines, as on a phone', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const createdAt = new Date(Date.parse(FIXTURE_NOW) - 5 * 60_000).toISOString()
    const steps = (count: number) =>
      Array.from({ length: count }, (_, index) => `Step ${index + 1}: rerun the checks.`).join('\n')
    const fixture = await setupWorkspaceFixture(page, {
      baseUrl: testInfo.project.use.baseURL!,
      knowledgeMode: 'hidden',
      manager: {
        available: true,
        status: 'idle',
        // Past Oracle's limit of 12 lines; and past the desktop conversation's 30.
        messages: [
          { id: 'long', role: 'user', content: steps(13), createdAt, state: 'done' },
          { id: 'very-long', role: 'user', content: steps(31), createdAt, state: 'done' },
        ],
        queued: 0,
        managedSessions: [],
      },
    })
    // Eight lines of 14px text at a 1.5 line height, inside 8px of padding above and below.
    const folded = 8 * 14 * 1.5 + 16
    try {
      await page.goto('/?oracle=open')
      const sent = page.locator('#oracle-panel .manager-message--user')
      for (const message of [sent.nth(0), sent.nth(1)]) {
        await expect(message.getByRole('button', { name: 'Show all' })).toBeVisible()
        const text = message.locator('.manager-message__text')
        expect(Math.abs((await text.boundingBox())!.height - folded)).toBeLessThan(2)
        await message.getByRole('button', { name: 'Show all' }).click()
        expect(await text.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1)
        await message.getByRole('button', { name: 'Show less' }).click()
        expect(Math.abs((await text.boundingBox())!.height - folded)).toBeLessThan(2)
      }
    } finally {
      fixture.assertHealthy()
    }
  })
})
