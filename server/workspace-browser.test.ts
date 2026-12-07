import {
  mkdtemp,
  mkdir,
  rename,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  listWorkspace,
  readWorkspaceFile,
  searchWorkspace,
} from './workspace-browser.js'

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>()
  return {
    ...actual,
    realpath: vi.fn(actual.realpath),
    stat: vi.fn(actual.stat),
  }
})

const directories: string[] = []

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
  const actual = await vi.importActual<typeof import('node:fs/promises')>(
    'node:fs/promises',
  )
  vi.mocked(stat).mockImplementation(async (target) => actual.stat(target))
  vi.mocked(realpath).mockImplementation(async (target) =>
    actual.realpath(target),
  )
})

async function fixture() {
  const parent = await mkdtemp(path.join(tmpdir(), 'workspace-browser-test-'))
  directories.push(parent)
  const root = path.join(parent, 'project')
  const outside = path.join(parent, 'outside')
  await mkdir(path.join(root, 'docs'), { recursive: true })
  await mkdir(path.join(root, '.git'))
  await mkdir(path.join(root, '.private'))
  await mkdir(outside)
  await writeFile(path.join(root, 'README.md'), '# Guide\nUseful knowledge.\n')
  await writeFile(path.join(root, 'docs', 'notes.txt'), 'Search target line\n')
  await writeFile(path.join(root, '.git', 'config'), 'secret metadata')
  await writeFile(
    path.join(root, '.private', 'secret.txt'),
    'Canonical hidden leakphrase\n',
  )
  await writeFile(
    path.join(root, '.hidden.md'),
    'Canonical hidden filename leakphrase\n',
  )
  await writeFile(path.join(outside, 'private.md'), 'outside')
  await symlink(path.join(outside, 'private.md'), path.join(root, 'outside.md'))
  await symlink(root, path.join(root, 'docs', 'project-loop'))
  await symlink(
    path.join(root, 'docs', 'notes.txt'),
    path.join(root, 'docs', 'notes-link.txt'),
  )
  await symlink(path.join(root, '.hidden.md'), path.join(root, 'hidden-file.md'))
  await symlink(
    path.join(root, '.private'),
    path.join(root, 'hidden-directory'),
  )
  return { root }
}

describe('workspace browser', () => {
  it.skipIf(path.sep !== '/')('preserves visible POSIX names with literal backslashes before dots', async () => {
    const { root } = await fixture()
    const name = 'visible\\.notes.md'
    const folder = 'field\\.notes'
    const content = 'Synthetic backslash fixture\n'
    await mkdir(path.join(root, folder))
    await writeFile(path.join(root, name), content)
    await writeFile(path.join(root, folder, 'note.md'), content)
    await writeFile(path.join(root, folder, '.hidden.md'), 'Hidden backslash fixture\n')
    await symlink(path.join(root, name), path.join(root, 'visible-alias.md'))

    await expect(listWorkspace(root)).resolves.toMatchObject({ entries: expect.arrayContaining([
      expect.objectContaining({ name, path: name }),
      expect.objectContaining({ name: folder, path: folder }),
      expect.objectContaining({ name: 'visible-alias.md', path: name }),
    ]) })
    await expect(readWorkspaceFile(root, name)).resolves.toMatchObject({ path: name, content })
    await expect(readWorkspaceFile(root, 'visible-alias.md')).resolves.toMatchObject({ path: name, content })
    await expect(readWorkspaceFile(root, `${folder}/.hidden.md`)).rejects.toMatchObject({ statusCode: 400 })
    const search = await searchWorkspace(root, 'backslash fixture')
    expect(search.results.map(({ name, path }) => [name, path])).toEqual(expect.arrayContaining([
      [name, name], ['visible-alias.md', name], ['note.md', `${folder}/note.md`],
    ]))
    expect(search.results).toHaveLength(3)
  })

  it('lists safe visible entries while omitting hidden canonical targets', async () => {
    const { root } = await fixture()
    await expect(listWorkspace(root)).resolves.toEqual({
      path: '.',
      entries: [
        { name: 'docs', path: 'docs', kind: 'directory' },
        {
          name: 'README.md',
          path: 'README.md',
          kind: 'markdown',
          size: 26,
        },
      ],
    })
  })

  it('reads Markdown while rejecting traversal and escaping symlinks', async () => {
    const { root } = await fixture()
    await expect(readWorkspaceFile(root, 'README.md')).resolves.toMatchObject({
      path: 'README.md',
      kind: 'markdown',
      content: '# Guide\nUseful knowledge.\n',
    })
    await expect(readWorkspaceFile(root, '../outside/private.md')).rejects.toThrow(
      'not allowed',
    )
    await expect(readWorkspaceFile(root, 'outside.md')).rejects.toThrow(
      'restricted to the session folder',
    )
  })

  it('rejects requested and canonical hidden preview targets without content', async () => {
    const { root } = await fixture()

    for (const requestedPath of [
      '.hidden.md',
      '.private/secret.txt',
      'hidden-file.md',
      'hidden-directory/secret.txt',
    ]) {
      await expect(
        readWorkspaceFile(root, requestedPath),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'Workspace path is not allowed',
      })
    }
  })

  it('keeps visible in-root symlink targets listable and previewable', async () => {
    const { root } = await fixture()

    await expect(listWorkspace(root, 'docs')).resolves.toMatchObject({
      entries: expect.arrayContaining([
        {
          name: 'notes-link.txt',
          path: 'docs/notes.txt',
          kind: 'file',
          size: 19,
        },
      ]),
    })
    await expect(
      readWorkspaceFile(root, 'docs/notes-link.txt'),
    ).resolves.toMatchObject({
      path: 'docs/notes.txt',
      content: 'Search target line\n',
    })
  })

  it('maps a deleted legacy unconfined root through folder validation', async () => {
    const { root } = await fixture()
    await rm(root, { recursive: true })

    await expect(listWorkspace(root)).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringContaining('does not exist'),
    })
  })

  it('maps an unreadable legacy unconfined root through folder validation', async () => {
    const { root } = await fixture()
    const actual = await vi.importActual<typeof import('node:fs/promises')>(
      'node:fs/promises',
    )
    vi.mocked(realpath).mockImplementation(async (target) => {
      if (String(target) === root) {
        throw Object.assign(new Error('PRIVATE_REALPATH_IO'), {
          code: 'EACCES',
        })
      }
      return actual.realpath(target)
    })

    const error = await readWorkspaceFile(root, 'README.md').catch(
      (caught: unknown) => caught,
    )
    expect(error).toMatchObject({
      statusCode: 400,
      message: expect.stringContaining('not readable'),
    })
    expect((error as Error).message).not.toContain('PRIVATE_REALPATH_IO')
  })

  it('refuses a confined read after the root is replaced by a symlink', async () => {
    const parent = await mkdtemp(path.join(tmpdir(), 'knowledge-read-race-'))
    directories.push(parent)
    const cwd = path.join(parent, 'project')
    const root = path.join(cwd, 'knowledge')
    const outside = path.join(parent, 'outside')
    await mkdir(root, { recursive: true })
    await mkdir(outside)
    await writeFile(path.join(root, 'safe.md'), 'safe')
    await writeFile(path.join(outside, 'private.md'), 'private')
    await rename(root, `${root}-original`)
    await symlink(outside, root)

    await expect(
      readWorkspaceFile(root, 'private.md', cwd),
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('refuses a file replaced by an escaping symlink after resolution', async () => {
    const parent = await mkdtemp(path.join(tmpdir(), 'knowledge-file-race-'))
    directories.push(parent)
    const cwd = path.join(parent, 'project')
    const root = path.join(cwd, 'knowledge')
    const outside = path.join(parent, 'outside')
    const file = path.join(root, 'safe.md')
    const privateFile = path.join(outside, 'private.md')
    await mkdir(root, { recursive: true })
    await mkdir(outside)
    await writeFile(file, 'safe')
    await writeFile(privateFile, 'private')
    const actual = await vi.importActual<typeof import('node:fs/promises')>(
      'node:fs/promises',
    )
    let replaced = false
    vi.mocked(stat).mockImplementation(async (target) => {
      const metadata = await actual.stat(target)
      if (!replaced && String(target) === file) {
        replaced = true
        await rename(file, `${file}-original`)
        await symlink(privateFile, file)
      }
      return metadata
    })

    await expect(
      readWorkspaceFile(root, 'safe.md', cwd),
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('refuses an escaping parent swapped after file resolution', async () => {
    const parent = await mkdtemp(path.join(tmpdir(), 'knowledge-parent-race-'))
    directories.push(parent)
    const cwd = path.join(parent, 'project')
    const root = path.join(cwd, 'knowledge')
    const folder = path.join(root, 'docs')
    const outside = path.join(parent, 'outside')
    const file = path.join(folder, 'safe.md')
    await mkdir(folder, { recursive: true })
    await mkdir(outside)
    await writeFile(file, 'safe')
    await writeFile(path.join(outside, 'safe.md'), 'private')
    const actual = await vi.importActual<typeof import('node:fs/promises')>(
      'node:fs/promises',
    )
    let replaced = false
    vi.mocked(realpath).mockImplementation(async (target) => {
      const resolved = await actual.realpath(target)
      if (!replaced && String(target) === file) {
        replaced = true
        await rename(folder, `${folder}-original`)
        await symlink(outside, folder)
      }
      return resolved
    })

    await expect(
      readWorkspaceFile(root, 'docs/safe.md', cwd),
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('searches names and bounded text while skipping hidden metadata', async () => {
    const { root } = await fixture()
    await expect(searchWorkspace(root, 'target')).resolves.toEqual({
      results: [
        {
          name: 'notes-link.txt',
          path: 'docs/notes.txt',
          kind: 'file',
          line: 1,
          snippet: 'Search target line',
        },
        {
          name: 'notes.txt',
          path: 'docs/notes.txt',
          kind: 'file',
          line: 1,
          snippet: 'Search target line',
        },
      ],
      truncated: false,
    })
    await expect(searchWorkspace(root, 'secret')).resolves.toEqual({
      results: [],
      truncated: false,
    })
  })

  it('rejects hidden search roots and excludes canonical hidden targets', async () => {
    const { root } = await fixture()

    await expect(searchWorkspace(root, 'hidden', '.private')).rejects.toMatchObject(
      {
        statusCode: 400,
        message: 'Workspace path is not allowed',
      },
    )
    await expect(
      searchWorkspace(root, 'hidden', 'hidden-directory'),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Workspace path is not allowed',
    })
    await expect(searchWorkspace(root, 'leakphrase')).resolves.toEqual({
      results: [],
      truncated: false,
    })
    await expect(searchWorkspace(root, 'hidden-file')).resolves.toEqual({
      results: [],
      truncated: false,
    })
  })

})

describe('workspace images', () => {
  it('reads an image as base64 with its real mime type', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'workspace-image-'))
    directories.push(root)
    await mkdir(path.join(root, 'docs'))
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>'
    await writeFile(path.join(root, 'docs', 'diagram.svg'), svg)
    await writeFile(path.join(root, 'docs', 'shot.png'), Buffer.from([0x89, 0x50]))

    const listing = await listWorkspace(root, 'docs')
    expect(
      listing.entries.map((entry) => [entry.name, entry.kind]),
    ).toEqual(
      expect.arrayContaining([
        ['diagram.svg', 'image'],
        ['shot.png', 'image'],
      ]),
    )

    const file = await readWorkspaceFile(root, 'docs/diagram.svg')
    expect(file.kind).toBe('image')
    expect(file.mimeType).toBe('image/svg+xml')
    expect(file.content).toBeUndefined()
    expect(Buffer.from(file.base64 || '', 'base64').toString('utf8')).toBe(svg)

    expect((await readWorkspaceFile(root, 'docs/shot.png')).mimeType).toBe(
      'image/png',
    )
  })

  describe('workspace HTML', () => {
    it('classifies, reads, and searches .html and .htm as bounded text', async () => {
      const root = await mkdtemp(path.join(tmpdir(), 'workspace-html-'))
      directories.push(root)
      const fullDocument = '<!doctype html><style>p{color:green}</style><p>Searchable page</p>'
      const snippet = '<section>Compact snippet</section>'
      await writeFile(path.join(root, 'page.html'), fullDocument)
      await writeFile(path.join(root, 'snippet.htm'), snippet)

      const listing = await listWorkspace(root)
      expect(
        listing.entries.map((entry) => [entry.name, entry.kind]),
      ).toEqual([
        ['page.html', 'html'],
        ['snippet.htm', 'html'],
      ])
      await expect(readWorkspaceFile(root, 'page.html')).resolves.toMatchObject({
        kind: 'html',
        mimeType: 'text/html; charset=utf-8',
        content: fullDocument,
      })
      await expect(readWorkspaceFile(root, 'snippet.htm')).resolves.toMatchObject({
        kind: 'html',
        mimeType: 'text/html; charset=utf-8',
        content: snippet,
      })
      await expect(searchWorkspace(root, 'searchable')).resolves.toMatchObject({
        results: [
          expect.objectContaining({
            name: 'page.html',
            kind: 'html',
            snippet: fullDocument,
          }),
        ],
      })
    })

    it('applies the 2 MiB text-preview limit to HTML', async () => {
      const root = await mkdtemp(path.join(tmpdir(), 'workspace-html-large-'))
      directories.push(root)
      await writeFile(path.join(root, 'large.html'), 'x'.repeat(2 * 1024 * 1024 + 1))

      await expect(readWorkspaceFile(root, 'large.html')).rejects.toThrow(
        'maximum 2 MiB',
      )
    })
  })

  it('keeps refusing types that are not previewable', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'workspace-image-'))
    directories.push(root)
    await writeFile(path.join(root, 'app.bin'), 'binary')

    await expect(readWorkspaceFile(root, 'app.bin')).rejects.toThrow(
      'This file type cannot be previewed',
    )
  })

  it('refuses an image outside the root', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'workspace-image-'))
    directories.push(root)
    const outside = await mkdtemp(path.join(tmpdir(), 'workspace-outside-'))
    directories.push(outside)
    await writeFile(path.join(outside, 'secret.png'), 'x')
    await mkdir(path.join(root, 'docs'))

    await expect(
      readWorkspaceFile(root, '../' + path.basename(outside) + '/secret.png'),
    ).rejects.toThrow()
  })
})
