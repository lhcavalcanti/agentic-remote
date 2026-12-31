import { mkdir, mkdtemp, readFile, rename, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { REFERENCE_LIMITS, SessionReferenceGrants } from './session-reference-grants.js'

describe('SessionReferenceGrants', () => {
  const target = { computerId: 'computer-b', sessionId: 'session-b', title: 'Course Platform' }
  const name = '0b54a8c1-3a35-4a0e-9d7e-0f5c6a5d1a11-session_computer-b_session-b.md'
  let root: string
  let uploads: string
  let file: string
  let grants: SessionReferenceGrants

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'reference-grants-'))
    uploads = path.join(root, 'uploads')
    await mkdir(path.join(uploads, 'session-a'), { recursive: true })
    file = path.join(uploads, 'session-a', name)
    await writeFile(file, '# Course Platform\n')
    grants = new SessionReferenceGrants([path.join(root, 'none'), uploads])
  })

  afterEach(() => rm(root, { recursive: true, force: true }))

  it.each(['asks', 'tells'] as const)('allows the session that owns the file its %s, also after a restart', async (use) => {
    await grants.grant(file, target)
    for (let left = REFERENCE_LIMITS[use] - 1; left >= 0; left -= 1) {
      grants = new SessionReferenceGrants([path.join(root, 'none'), uploads])
      expect(await grants.open(file, use)).toMatchObject({ ownerId: 'session-a', target })
      expect(await grants.spend(file, use)).toBe(left)
    }
    for (const again of [() => grants.open(file, use), () => grants.spend(file, use)]) {
      await expect(again()).rejects.toMatchObject({
        statusCode: 429,
        message: 'This mention has been used up. Ask the user to mention Course Platform again with @.',
      })
    }
    const other = use === 'asks' ? 'tells' : 'asks'
    expect(await grants.spend(file, other)).toBe(REFERENCE_LIMITS[other] - 1)
  })

  it('allows only asking with a mention from a release that knew nothing else', async () => {
    await writeFile(file.replace(/\.md$/, '.grant.json'), JSON.stringify({ version: 1, target, asks: 4 }))
    expect(await grants.spend(file, 'asks')).toBe(3)
    await expect(grants.spend(file, 'tells')).rejects.toMatchObject({ statusCode: 429 })
  })

  it('keeps the grant private, and gone once the uploads are', async () => {
    await grants.grant(file, target)
    const stored = file.replace(/\.md$/, '.grant.json')
    expect((await stat(stored)).mode & 0o777).toBe(0o600)
    expect(JSON.parse(await readFile(stored, 'utf8'))).toMatchObject({ target })
    await rm(path.join(uploads, 'session-a'), { recursive: true })
    await expect(grants.spend(file, 'asks')).rejects.toMatchObject({ statusCode: 404 })
  })

  it.each([
    ['a file without a grant', async () => file],
    ['a file outside the uploads', async () => {
      const outside = path.join(root, name)
      await grants.grant(file, target)
      await rename(file, outside)
      await rename(file.replace(/\.md$/, '.grant.json'), outside.replace(/\.md$/, '.grant.json'))
      return outside
    }],
    ['a way out of the uploads', async () => path.join(uploads, 'session-a', '..', '..', name)],
    ['a link to one', async () => {
      await grants.grant(file, target)
      const link = path.join(uploads, 'session-a', name.replace('0b54', '1b54'))
      await symlink(file, link)
      return link
    }],
    ['a relative path', async () => name],
    ['another upload', async () => path.join(uploads, 'session-a', 'notes.md')],
  ])('refuses %s', async (_case, make) => {
    await expect(grants.open(await make(), 'asks')).rejects.toMatchObject({
      statusCode: 404,
      message: 'This is not a session the user mentioned here. Ask the user to mention it with @.',
    })
  })

  it('refuses a grant that cannot be read rather than starting its budget over', async () => {
    await grants.grant(file, target)
    await writeFile(file.replace(/\.md$/, '.grant.json'), '{"version":1')
    await expect(grants.spend(file, 'asks')).rejects.toMatchObject({ statusCode: 404 })
  })
})
