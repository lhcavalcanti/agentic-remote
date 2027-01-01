import { defineConfig, devices } from '@playwright/test'
import { fixtureFrontendBuildCommand, fixtureFrontendDist } from './e2e/fixture-frontend'

export default defineConfig({
  testDir: './e2e',
  testMatch: ['**/*.pw.ts', '**/oracle-conversation.test.ts'],
  fullyParallel: false,
  workers: 1,
  projects: [
    {
      name: 'chromium',
      testMatch: ['**/*.pw.ts', '**/oracle-conversation.test.ts'],
      use: {
        ...devices['Desktop Chrome'], hasTouch: true,
        // Partial raster redraws only the invalidated part of a tile, so the
        // pixels next to it keep whatever an earlier frame left there: a
        // glyph's antialiased fringe after its line moves, or an icon edge.
        // Which frames got rasterized depends on load, so screenshot locks
        // drifted by a pixel (#968); whole tiles make them depend on the page.
        launchOptions: { args: ['--disable-partial-raster'] },
      },
    },
    {
      name: 'firefox',
      testMatch: '**/oracle-conversation.test.ts',
      use: { ...devices['Desktop Firefox'], hasTouch: true },
    },
    {
      name: 'webkit',
      testMatch: ['**/oracle-conversation.test.ts', '**/oracle-dock.pw.ts', '**/phone-login-pages.pw.ts'],
      use: { ...devices['Desktop Safari'], hasTouch: true },
    },
  ],
  use: {
    baseURL: 'http://127.0.0.1:4395',
    hasTouch: true,
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `${fixtureFrontendBuildCommand} && AGENTIC_REMOTE_RELEASE_DIR=$PWD/${fixtureFrontendDist} AGENTIC_REMOTE_ALLOWED_ORIGINS=http://127.0.0.1:4395 pnpm tsx e2e/fixtures/fake-voice.ts --serve --port 4395`,
    url: 'http://127.0.0.1:4395/health',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
