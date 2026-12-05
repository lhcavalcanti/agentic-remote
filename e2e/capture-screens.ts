import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from '@playwright/test'
import { assertNoHorizontalOverflow, createUIScenes, uiContextOptions, uiSceneNames, uiViewports } from './ui-scenes'
import { fixtureBaseUrl } from './workspace-fixtures'
import { captureOutputDirectory, startFixtureFrontend } from './fixture-frontend'

const { values } = parseArgs({
  // pnpm forwards the conventional separator after the script name.
  args: process.argv.slice(2).filter((argument) => argument !== '--'),
  options: {
    'output-dir': { type: 'string' },
    'base-url': { type: 'string' },
    'no-build': { type: 'boolean', default: false },
    'oracle-host-status': { type: 'boolean', default: false },
    scale: { type: 'string', default: '1' },
    scene: { type: 'string', multiple: true },
    viewport: { type: 'string', multiple: true },
    help: { type: 'boolean' },
  },
})

if (values.help) {
  console.log('pnpm screens -- --output-dir <dir> [--scene <name> ...] [--viewport desktop|foldable|phone ...] [--scale 1|2|3] [--base-url <loopback origin>] [--no-build] [--oracle-host-status]\n' +
    `Scenes: ${uiSceneNames.join(', ')}\n` +
    'Builds once and starts/stops a frontend-only server on an ephemeral loopback port.\n' +
    '--scale captures at that many device pixels per CSS pixel (default 1, as the UI locks do).\n' +
    '--no-build reuses the worktree-local Playwright frontend build; --base-url uses an already-running frontend instead.\n' +
    '--oracle-host-status uses a read-only host-pressure answer in the oracle-panel scene.\n' +
    'All domain traffic is mocked. Production ports 4317/4318 and system temporary output directories are refused.')
  process.exit(0)
}
if (!values['output-dir']) throw new Error('Required: --output-dir <directory>')
const externalUrl = values['base-url'] ? fixtureBaseUrl(values['base-url']).origin : undefined
for (const name of values.scene ?? []) {
  if (!uiSceneNames.some((scene) => scene === name)) throw new Error(`Unknown scene: ${name}`)
}
for (const name of values.viewport ?? []) {
  if (!uiViewports.some((viewport) => viewport.name === name)) throw new Error(`Unknown viewport: ${name}`)
}
const scale = Number(values.scale)
if (![1, 2, 3].includes(scale)) throw new Error(`Unsupported scale: ${values.scale} (use 1, 2 or 3)`)
const outputDir = await captureOutputDirectory(values['output-dir'])
await mkdir(outputDir, { recursive: true })
const frontend = externalUrl ? undefined : await startFixtureFrontend(values['no-build'])
try {
  const scenes = createUIScenes(externalUrl ?? frontend!.url, { oracleHostStatus: values['oracle-host-status'] })
  const browser = await chromium.launch()
  try {
    for (const viewport of uiViewports.filter((viewport) => !values.viewport?.length || values.viewport.includes(viewport.name))) {
      for (const scene of scenes.filter((scene) => !values.scene?.length || values.scene.includes(scene.name))) {
        const context = await browser.newContext({
          ...uiContextOptions,
          deviceScaleFactor: scale,
          viewport: viewport.viewport,
          isMobile: viewport.isMobile,
          hasTouch: viewport.hasTouch,
        })
        try {
          const page = await context.newPage()
          const fixture = await scene.setup(page)
          try {
            await assertNoHorizontalOverflow(page)
            const name = values['oracle-host-status'] && scene.name === 'oracle-panel' ? 'oracle-host-status' : scene.name
            const path = join(outputDir, `${viewport.name}-${name}.png`)
            let previous: Buffer | undefined
            let stable: Buffer | undefined
            for (let attempt = 0; attempt < 6; attempt++) {
              const frame = await page.screenshot({ animations: 'disabled', caret: 'hide' })
              if (previous?.equals(frame)) {
                stable = frame
                break
              }
              previous = frame
            }
            if (!stable) throw new Error(`${viewport.name}-${scene.name} did not settle.`)
            await writeFile(path, stable)
            console.log(path)
          } finally {
            fixture.assertHealthy()
          }
        } finally {
          await context.close()
        }
      }
    }
  } finally {
    await browser.close()
  }
} finally {
  await frontend?.close()
}
