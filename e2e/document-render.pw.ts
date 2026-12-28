import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { KNOWLEDGE_FILE_PATH, createWorkspaceFixtureState, setupWorkspaceFixture } from './workspace-fixtures'

/** About `bytes` of varied Markdown, `## Section 1` onward, ending with `## {last}`. */
function longDocument(title: string, bytes: number, last: string, preface = '') {
  let source = `# ${title}\n\n${preface}`
  for (let index = 1; source.length < bytes; index += 1) {
    source += [
      `## Section ${index}`,
      '',
      `The build for **milestone ${index}** passed. ${'Reviewers read the diff and the gate ran on the exact head. '.repeat(3)}`,
      '',
      '- Owner: the release team',
      `- Plan: [plan ${index}](plans/plan-${index}.md)`,
      '',
      '```ts',
      `export const check${index} = (input: string) => input.includes('ready')`,
      '```',
      '',
      '| Check | Result |',
      '| --- | --- |',
      '| lint | passed |',
      '',
      '',
    ].join('\n')
  }
  return `${source}## ${last}\n\nThe end.\n`
}

const tinyPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

/** Serves `documents` as Knowledge files of the fixture's root. */
async function serveDocuments(page: Page, documents: Record<string, string>) {
  await page.route('**/api/knowledge/roots/*/file*', (route) => {
    const path = new URL(route.request().url()).searchParams.get('path') ?? ''
    if (path === 'handbook/images/flow.png') {
      return route.fulfill({ json: { name: 'flow.png', path, kind: 'image', mimeType: 'image/png', size: 68, base64: tinyPng } })
    }
    const content = documents[path]
    if (content === undefined) return route.fallback()
    return route.fulfill({ json: {
      name: path.split('/').at(-1), path, kind: 'markdown', mimeType: 'text/markdown', size: content.length, content,
    } })
  })
}

/**
 * When, on the page's clock, the element `id` was first seen. The page polls
 * for it itself: each evaluation Playwright makes on a huge page is a long
 * task of its own, which would be counted against the page.
 */
function appeared(page: Page, id: string): Promise<number> {
  return page.evaluate((target) => new Promise<number>((resolve) => {
    const check = () => {
      if (document.getElementById(target)) resolve(performance.now())
      else setTimeout(check, 50)
    }
    check()
  }), id)
}

/** When, on the page's clock, the last click happened: measured there, so a frozen page cannot hide it. */
function lastClick(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { lastClick: number }).lastClick)
}

interface LongFrame {
  start: number
  duration: number
  render: number
  scripts: string
}

/** Records the page's long animation frames and its last click, from before it loads. */
function watchFrames(page: Page) {
  return page.addInitScript(() => {
    const frames: LongFrame[] = []
    ;(window as unknown as { longFrames: typeof frames }).longFrames = frames
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as PerformanceEntry[] as (PerformanceEntry & {
        renderStart: number
        scripts: { invoker: string; duration: number }[]
      })[]) {
        frames.push({
          start: entry.startTime,
          duration: entry.duration,
          render: entry.renderStart ? entry.startTime + entry.duration - entry.renderStart : 0,
          scripts: entry.scripts.map((script) => `${script.invoker} ${Math.round(script.duration)} ms`).join(', '),
        })
      }
    }).observe({ type: 'long-animation-frame', buffered: true })
    document.addEventListener('click', () => {
      ;(window as unknown as { lastClick: number }).lastClick = performance.now()
    }, true)
  })
}

/** The two longest frames between `since` and `until`, longest first. */
async function longestFrames(page: Page, since: number, until: number): Promise<[LongFrame, LongFrame]> {
  const none = { start: since, duration: 0, render: 0, scripts: '' }
  const frames = await page.evaluate(([from, to]) => (window as unknown as { longFrames: LongFrame[] }).longFrames
    .filter((frame) => frame.start >= from && frame.start < to)
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 2), [since, until])
  return [frames[0] ?? none, frames[1] ?? none]
}

function describeFrames([longest, next]: [LongFrame, LongFrame], clicked: number): string {
  return `longest frames while drawing ${Math.round(longest.duration)} and ${Math.round(next.duration)} ms`
    + ` (the longest at ${Math.round(longest.start - clicked)} ms; rendering ${Math.round(longest.render)} ms; scripts: ${longest.scripts || 'none'})`
}

/**
 * Drawing on the page would freeze it for seconds. A host's passing hiccup can
 * stretch one frame, but a slower renderer stretches many.
 */
function expectNoFreeze([longest, next]: [LongFrame, LongFrame], bound = 250) {
  expect(longest.duration).toBeLessThan(2_000)
  expect(next.duration).toBeLessThan(bound)
}

test('a large Knowledge document opens at once and draws without freezing the page', async ({ page }, testInfo) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const plan = `# Plan 1\n\n${'The plan for the first milestone, step by step. '.repeat(400)}\n`
  await watchFrames(page)
  const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked' })
  await serveDocuments(page, {
    [KNOWLEDGE_FILE_PATH]: '# Agent workspace\n\n[Open the checklist](release-checklist.md)\n',
    'handbook/release-checklist.md': longDocument('Release checklist', 2 * 1024 * 1024 - 8192, 'Final checks'),
    'handbook/plans/plan-1.md': plan,
  })
  try {
    await page.goto('/')
    const reader = page.locator('.workspace-preview__content.markdown-body')
    await reader.getByRole('link', { name: 'Open the checklist' }).click()
    const opened = await appeared(page, 'section-1')
    const drawn = await appeared(page, 'final-checks')
    const clicked = await lastClick(page)
    const frames = await longestFrames(page, clicked, drawn)
    console.log(`2 MB document: opening after ${Math.round(opened - clicked)} ms, whole after ${Math.round(drawn - clicked)} ms, ${describeFrames(frames, clicked)}`)
    expect(opened - clicked).toBeLessThan(2_000)
    expectNoFreeze(frames)

    await page.getByRole('button', { name: 'Document outline' }).click()
    await page.getByRole('navigation', { name: 'Document outline' }).getByRole('button', { name: 'Final checks' }).click()
    await expect(reader.getByRole('heading', { name: 'Final checks' })).toBeInViewport()

    // Leaving while the document is still being parsed does not hold up the next one.
    await page.goto('/')
    await reader.getByRole('link', { name: 'Open the checklist' }).click()
    await appeared(page, 'section-1')
    await reader.getByRole('link', { name: 'plan 1', exact: true }).click()
    const arrived = await appeared(page, 'plan-1')
    const leaving = await lastClick(page)
    console.log(`next document after leaving mid-parse: ${Math.round(arrived - leaving)} ms`)
    expect(arrived - leaving).toBeLessThan(2_000)
  } finally {
    fixture.assertHealthy()
  }
})

/** About `bytes` of Markdown made of `unit` repeated. */
function repeated(bytes: number, unit: (index: number) => string): string {
  let body = ''
  for (let index = 1; body.length < bytes; index += 1) body += unit(index)
  return body
}

// Chromium lays a table, or a paragraph's text, out whole each time content
// is added to it, so the frames that fill a long one grow with it: a few
// tenths of a second by 1 MB.
for (const [shape, bound, selector, count, body] of [
  ['table', 1_000, 'table', 1, () => `| Check | Result | Owner |\n| --- | --- | --- |\n${repeated(1024 * 1024, (index) => `| check ${index} | **passed** in ${index} ms | team ${index % 7} |\n`)}`],
  ['list', 250, 'ul', 1, () => repeated(1024 * 1024, (index) => `- Change ${index}: fixed [item ${index}](plans/plan-${index}.md) with *care*\n`)],
  ['fence', 250, 'pre', 1, () => `\`\`\`text\n${repeated(1024 * 1024, (index) => `2026-11-12T10:00:00Z INFO request ${index} served\n`)}\`\`\`\n`],
  ['plain paragraph', 1_000, 'p', 2, () => repeated(1024 * 1024, (index) => `plain words in sentence ${index}.${index % 8 === 0 ? '\n' : ' '}`)],
] as const) test(`a Knowledge document that is one long ${shape} opens at once and draws without freezing the page`, async ({ page }, testInfo) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  await watchFrames(page)
  const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked' })
  const content = body()
  await serveDocuments(page, {
    [KNOWLEDGE_FILE_PATH]: '# Agent workspace\n\n[Open the report](report.md)\n',
    'handbook/report.md': `# Report\n\n${content}\n## Final checks\n\nThe end.\n`,
  })
  try {
    await page.goto('/')
    const reader = page.locator('.workspace-preview__content.markdown-body')
    await reader.getByRole('link', { name: 'Open the report' }).click()
    const opened = await appeared(page, 'report')
    const drawn = await appeared(page, 'final-checks')
    const clicked = await lastClick(page)
    const frames = await longestFrames(page, clicked, drawn)
    console.log(`1 MB ${shape}: opening after ${Math.round(opened - clicked)} ms, whole after ${Math.round(drawn - clicked)} ms, ${describeFrames(frames, clicked)}`)
    expect(opened - clicked).toBeLessThan(2_000)
    expectNoFreeze(frames, bound)
    await expect(reader.locator(selector)).toHaveCount(count)
    if (shape === 'fence') {
      // Drawn in pieces, the fence still copies all of its text.
      await expect(reader.getByRole('button', { name: 'Copy code' })).toBeEnabled()
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: { writeText: async (text: string) => { (window as unknown as { copied: string }).copied = text } },
        })
      })
      await reader.getByRole('button', { name: 'Copy code' }).click()
      await expect(reader.getByRole('button', { name: 'Code copied' })).toBeVisible()
      const code = content.slice('```text\n'.length, -'```\n'.length)
      expect(await page.evaluate(() => (window as unknown as { copied: string }).copied.length)).toBe(code.length)
      expect(await page.evaluate(() => (window as unknown as { copied: string }).copied.slice(-60))).toBe(code.slice(-60))
    }
  } finally {
    fixture.assertHealthy()
  }
})

for (const viewport of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
]) test(`documents still draw diagrams, code, tables, images, and section links on ${viewport.name}`, async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: viewport.width, height: viewport.height })
  // Long enough to be drawn from its opening, with the diagram in that opening.
  const content = longDocument('Field guide', 96 * 1024, 'Late section', [
    '[Jump to the end](#late-section)',
    '',
    '![Flow chart](images/flow.png)',
    '',
    '```mermaid',
    'graph TD; Draft-->Review',
    '```',
    '',
    '| Step | Owner |',
    '| --- | --- |',
    '| Review | Ana |',
    '',
    '',
  ].join('\n'))
  const fixture = await setupWorkspaceFixture(page, {
    baseUrl: testInfo.project.use.baseURL!,
    knowledgeMode: viewport.name === 'phone' ? 'hidden' : 'docked',
  })
  await serveDocuments(page, { [KNOWLEDGE_FILE_PATH]: content })
  try {
    await page.goto('/')
    if (viewport.name === 'phone') await page.getByRole('button', { name: 'Session knowledge', exact: true }).click()
    const reader = page.locator('.workspace-preview__content.markdown-body')
    const diagram = reader.locator('.mermaid-diagram svg')
    await expect(diagram).toBeVisible({ timeout: 30_000 })
    await diagram.evaluate((svg) => svg.setAttribute('data-first-drawing', 'yes'))
    await expect(reader.locator('figure.document-code').first().getByRole('button', { name: 'Copy code' })).toBeVisible()
    await expect(reader.getByRole('cell', { name: 'Ana' })).toBeVisible()
    await expect(reader.getByRole('img', { name: 'Flow chart' })).toHaveAttribute('src', /^(blob|data):/)
    await reader.getByRole('link', { name: 'Jump to the end' }).click()
    await expect(reader.getByRole('heading', { name: 'Late section' })).toBeInViewport()
    // The whole document agreed with its opening, so the diagram was never drawn again.
    await expect(diagram).toHaveAttribute('data-first-drawing', 'yes')
  } finally {
    fixture.assertHealthy()
  }
})

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map((value) => {
      const channel = Number(value) / 255
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * The name and description Chrome itself computes. Playwright's own
 * computation gives an SVG link no role, since Mermaid links by `xlink:href`.
 */
async function chromeAccessibility(page: Page, selector: string) {
  const cdp = await page.context().newCDPSession(page)
  try {
    const { result } = await cdp.send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` })
    const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false })
    const node = nodes[0]
    return { role: node?.role?.value, name: node?.name?.value, description: node?.description?.value }
  } finally {
    await cdp.detach()
  }
}

for (const appearance of ['graphite', 'light'] as const) {
  test(`a diagram node shows a readable tooltip on hover without a page error in ${appearance}`, async ({ page }, testInfo) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    const content = [
      '# Review flow',
      '',
      '```mermaid',
      'graph TD',
      '  Draft-->Review',
      '  click Review "https://example.com/review" "Open the review notes"',
      '```',
      '',
    ].join('\n')
    const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked', appearance })
    await serveDocuments(page, { [KNOWLEDGE_FILE_PATH]: content })
    try {
      await page.goto('/')
      const reader = page.locator('.workspace-preview__content.markdown-body')
      const node = reader.locator('.mermaid-diagram g.node[title]')
      await expect(node).toBeVisible({ timeout: 30_000 })

      await node.hover()
      const tooltip = page.locator('.mermaidTooltip')
      await expect(tooltip).toHaveText('Open the review notes')
      await expect.poll(() => tooltip.evaluate((element) => Number(getComputedStyle(element).opacity))).toBeGreaterThan(0.5)
      // Mermaid paints its own pale fill and leaves the text to inherit the
      // page's, which on the dark theme is light too.
      const colors = await tooltip.evaluate((element) => {
        const style = getComputedStyle(element)
        return { text: style.color, fill: style.backgroundColor }
      })
      expect(contrastRatio(colors.text, colors.fill)).toBeGreaterThanOrEqual(4.5)
      // It repeats the node's hover text, and stays at the end of the page;
      // the node carries that text itself.
      await expect(tooltip).toHaveAttribute('aria-hidden', 'true')
      await expect(reader.locator('.mermaid-diagram a')).toHaveAccessibleDescription('Open the review notes')
      // Named by its visible label alone; the description is read once, after it.
      expect(await chromeAccessibility(page, '.workspace-preview__content .mermaid-diagram a')).toEqual({
        role: 'link',
        name: 'Review',
        description: 'Open the review notes',
      })

      await page.mouse.move(0, 0)
      await expect.poll(() => tooltip.evaluate((element) => Number(getComputedStyle(element).opacity))).toBe(0)
    } finally {
      fixture.assertHealthy()
    }
  })
}

test('a hand-drawn class diagram node is described by the text its tooltip shows', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const content = [
    '# Model',
    '',
    '```mermaid',
    '---',
    'config:',
    '  look: handDrawn',
    '---',
    'classDiagram',
    '  class Animal',
    '  click Animal href "https://example.com/animal" "R&amp;D notes"',
    '```',
    '',
  ].join('\n')
  const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked' })
  await serveDocuments(page, { [KNOWLEDGE_FILE_PATH]: content })
  try {
    await page.goto('/')
    const described = page.locator('.workspace-preview__content .mermaid-diagram [aria-describedby]')
    await expect(described).toHaveCount(1, { timeout: 30_000 })
    await expect(described).toHaveAccessibleDescription('R&D notes')
  } finally {
    fixture.assertHealthy()
  }
})

test('a diagram node that is not a link is named by its label and described by its tooltip', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const content = [
    '# Plan',
    '',
    '```mermaid',
    'graph TD',
    '  Plan-->Build',
    '  click Plan call plan() "R&amp;D notes"',
    '```',
    '',
  ].join('\n')
  const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked' })
  await serveDocuments(page, { [KNOWLEDGE_FILE_PATH]: content })
  try {
    await page.goto('/')
    const described = page.locator('.workspace-preview__content .mermaid-diagram [aria-describedby]')
    await expect(described).toHaveCount(1, { timeout: 30_000 })
    expect(await chromeAccessibility(page, '.workspace-preview__content .mermaid-diagram [aria-describedby]')).toMatchObject({
      name: 'Plan',
      description: 'R&D notes',
    })
  } finally {
    fixture.assertHealthy()
  }
})

test('a tooltip by the bottom edge opens above its node', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const content = [
    '# Release flow',
    '',
    ...Array.from({ length: 40 }, (_, index) => `Step ${index + 1} of the release notes.\n`),
    '```mermaid',
    'graph TD',
    '  Draft-->Gate',
    '  click Gate "https://example.com/gate" "The full gate runs every check before the merge lane picks the change up and trains it with the others"',
    '```',
    '',
    ...Array.from({ length: 40 }, (_, index) => `Note ${index + 1} after the diagram.\n`),
  ].join('\n')
  const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked' })
  await serveDocuments(page, { [KNOWLEDGE_FILE_PATH]: content })
  try {
    await page.goto('/')
    const reader = page.locator('.workspace-preview__content.markdown-body')
    const node = reader.locator('.mermaid-diagram g.node[title]')
    await expect(node).toBeVisible({ timeout: 30_000 })
    await node.evaluate((element) => element.scrollIntoView({ block: 'end' }))
    const nodeBox = (await node.boundingBox())!
    expect(nodeBox.y + nodeBox.height).toBeGreaterThan(780)

    await node.hover()
    const tooltip = page.locator('.mermaidTooltip')
    await expect.poll(() => tooltip.evaluate((element) => Number(getComputedStyle(element).opacity))).toBeGreaterThan(0.5)
    const box = (await tooltip.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(892)
    expect(box.y + box.height).toBeLessThanOrEqual(nodeBox.y + 1)
  } finally {
    fixture.assertHealthy()
  }
})

test('a tooltip by the right edge keeps its width inside the viewport', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const content = [
    '# Release flow',
    '',
    '```mermaid',
    'graph LR',
    '  Draft-->Review-->Ship',
    '  click Ship "https://example.com/ship" "Open ReleaseChecklistForTheFinalProductionApprovalStep"',
    '```',
    '',
  ].join('\n')
  const state = createWorkspaceFixtureState()
  state.settings.values.previewFeatures = { uiV2: true }
  const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked', state })
  await serveDocuments(page, { [KNOWLEDGE_FILE_PATH]: content })
  try {
    await page.goto('/')
    await expect(page.locator('.app-shell')).toHaveAttribute('data-ui', 'v2')
    const reader = page.locator('.workspace-preview__content.markdown-body')
    const node = reader.locator('.mermaid-diagram g.node[title]')
    await expect(node).toBeVisible({ timeout: 30_000 })

    await node.hover()
    const tooltip = page.locator('.mermaidTooltip')
    await expect(tooltip).toHaveText('Open ReleaseChecklistForTheFinalProductionApprovalStep')
    await expect.poll(() => tooltip.evaluate((element) => Number(getComputedStyle(element).opacity))).toBeGreaterThan(0.5)
    const box = (await tooltip.boundingBox())!
    // Mermaid caps it at 200 px; squeezed against the edge it was half that.
    expect(box.width).toBeGreaterThan(180)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(1440)
    // A word longer than the tooltip is wide wraps rather than running out of it.
    expect(await tooltip.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0)
  } finally {
    fixture.assertHealthy()
  }
})

test('a linked node is named by its label and its tooltip read once, as its description', async ({ page }, testInfo) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 1440, height: 900 })
  const content = [
    '# Review flow',
    '',
    '```mermaid',
    'graph TD',
    '  Draft-->Review',
    '  click Review "https://example.com/review" "Open the review notes"',
    '```',
    '',
    '```mermaid',
    'classDiagram',
    '  class Shape',
    '  <<abstract>> Shape',
    '  click Shape href "https://example.com/shape" "Shape notes"',
    '```',
    '',
  ].join('\n')
  const fixture = await setupWorkspaceFixture(page, { baseUrl: testInfo.project.use.baseURL!, knowledgeMode: 'docked' })
  await serveDocuments(page, { [KNOWLEDGE_FILE_PATH]: content })
  try {
    await page.goto('/')
    const links = page.locator('.workspace-preview__content .mermaid-diagram a[aria-describedby]')
    await expect(links).toHaveCount(2, { timeout: 30_000 })
    await links.nth(1).evaluate((element) => element.setAttribute('data-test-class-link', ''))
    // A class's stereotype comes before its name, which alone names it.
    expect(await chromeAccessibility(page, '[data-test-class-link]')).toEqual({
      role: 'link',
      name: 'Shape',
      description: 'Shape notes',
    })

    const cdp = await page.context().newCDPSession(page)
    try {
      const { nodes } = await cdp.send('Accessibility.getFullAXTree')
      const named = nodes
        .filter((node) => !node.ignored && ['Open the review notes', 'Shape notes'].includes(String(node.name?.value)))
        .map((node) => node.role?.value)
      // Only the tooltip itself would carry the text, and it is hidden.
      expect(named).toEqual([])
    } finally {
      await cdp.detach()
    }
  } finally {
    fixture.assertHealthy()
  }
})
