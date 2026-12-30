import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

const root = new URL('../', import.meta.url)

async function text(path: string): Promise<string> {
  return readFile(new URL(path, root), 'utf8')
}

describe('release version policy', () => {
  it('keeps the app version a plain release number', async () => {
    const app = JSON.parse(await text('package.json')) as { version: string }
    expect(app.version).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('teaches agents the patch, minor, and major release rules', async () => {
    const skill = await text(
      '.github/skills/agentic-remote-navigation/SKILL.md',
    )

    expect(skill).toContain('**PATCH** (`1.0.0` → `1.0.1`) for fixes and hotfixes')
    expect(skill).toContain(
      '**MINOR** (`1.0.0` → `1.1.0`) for features and code refactoring',
    )
    expect(skill).toContain(
      '**MAJOR** (`1.0.0` → `2.0.0`) for redesigns and breaking changes',
    )
    expect(skill).toContain('use the highest applicable')
  })
})
