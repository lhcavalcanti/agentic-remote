import {
  mkdtemp,
  mkdir,
  open,
  readdir,
  rename,
  realpath,
  rm,
  stat,
  symlink,
  truncate,
  writeFile,
} from 'node:fs/promises'
import type { FileHandle } from 'node:fs/promises'
import type { Dirent } from 'node:fs'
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
    open: vi.fn(actual.open),
    readdir: vi.fn(actual.readdir),
    realpath: vi.fn(actual.realpath),
    stat: vi.fn(actual.stat),
  }
})

const directories: string[] = []
const readdirWithFileTypes = vi.mocked(readdir) as unknown as {
  mockImplementation: (
    implementation: (
      directory: string,
      options: { encoding?: 'utf8'; withFileTypes: true },
    ) => Promise<Dirent[]>,
  ) => void
}

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  )
  const actual = await vi.importActual<typeof import('node:fs/promises')>(
    'node:fs/promises',
  )
  vi.mocked(open).mockImplementation(actual.open)
  vi.mocked(readdir).mockImplementation((...args) => actual.readdir(...args))
  vi.mocked(stat).mockImplementation(async (target) => actual.stat(target))
  vi.mocked(realpath).mockImplementation(async (target) =>
    actual.realpath(target),
  )
})

async function fixture({ includeVisibleAlias = false } = {}) {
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
  if (includeVisibleAlias) {
    await symlink(
      path.join(root, 'docs', 'notes.txt'),
      path.join(root, 'docs', 'notes-link.txt'),
    )
  }
  await symlink(path.join(root, '.hidden.md'), path.join(root, 'hidden-file.md'))
  await symlink(
    path.join(root, '.private'),
    path.join(root, 'hidden-directory'),
  )
  return { root }
}

async function afterDescriptorStat(change: (filename: string) => Promise<void>) {
  const actual = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
  const handles: FileHandle[] = []
  vi.mocked(open).mockImplementation(async (filename, flags, mode) => {
    const handle = await actual.open(filename, flags, mode)
    handles.push(handle)
    vi.spyOn(handle, 'read')
    const readStat = handle.stat.bind(handle)
    vi.spyOn(handle, 'stat').mockImplementationOnce(async () => {
      const metadata = await readStat()
      await change(String(filename))
      return metadata
    })
    return handle
  })
  return async () => {
    const reads = await Promise.all(handles.flatMap((handle) =>
      vi.mocked(handle.read).mock.results.map(({ value }) => value),
    ))
    return reads.reduce((total, { bytesRead }) => total + bytesRead, 0)
  }
}

async function searchBatch(root: string, count: number, size: number) {
  for (let index = 0; index < count; index += 1) {
    const file = path.join(root, `batch-${index}.txt`)
    await writeFile(file, 'x')
    await truncate(file, size)
  }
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
    const { root } = await fixture({ includeVisibleAlias: true })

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

  it('refuses preview and omits search content after a file identity swap', async () => {
    const { root } = await fixture()
    const file = path.join(await realpath(root), 'docs', 'notes.txt')
    const actual = await vi.importActual<typeof import('node:fs/promises')>(
      'node:fs/promises',
    )

    function swapAfterDiscovery() {
      let replaced = false
      vi.mocked(stat).mockImplementation(async (target) => {
        const metadata = await actual.stat(target)
        if (!replaced && String(target) === file) {
          replaced = true
          await rename(file, `${file}-original`)
          await writeFile(file, 'Private replacement line\n')
        }
        return metadata
      })
    }

    swapAfterDiscovery()
    await expect(searchWorkspace(root, 'private')).resolves.toEqual({
      results: [],
      truncated: false,
    })

    await rename(`${file}-original`, file)
    swapAfterDiscovery()
    await expect(readWorkspaceFile(root, 'docs/notes.txt')).rejects.toMatchObject(
      { statusCode: 403 },
    )
  })

  it('closes verified handles when descriptor confinement is refused', async () => {
    const { root } = await fixture()
    const actual = await vi.importActual<typeof import('node:fs/promises')>(
      'node:fs/promises',
    )
    const closeSpies: Array<ReturnType<typeof vi.spyOn>> = []
    vi.mocked(open).mockImplementation(async (target, flags, mode) => {
      const handle = await actual.open(target, flags, mode)
      closeSpies.push(vi.spyOn(handle, 'close'))
      return handle
    })
    vi.mocked(realpath).mockImplementation(async (target) => {
      if (/^\/(?:proc\/self|dev)\/fd\/\d+$/.test(String(target))) {
        return path.join(root, 'different.txt')
      }
      return actual.realpath(target)
    })

    await expect(readWorkspaceFile(root, 'README.md')).rejects.toMatchObject({
      statusCode: 403,
    })
    await expect(searchWorkspace(root, 'target')).resolves.toEqual({
      results: [],
      truncated: false,
    })
    expect(closeSpies).toHaveLength(3)
    for (const closeSpy of closeSpies) {
      expect(closeSpy).toHaveBeenCalledOnce()
    }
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
    const { root } = await fixture({ includeVisibleAlias: true })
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

  it('stops at the file budget after a refused read in a nested directory', async () => {
    const temporaryParent = await mkdtemp(
      path.join(tmpdir(), 'workspace-search-budget-'),
    )
    directories.push(temporaryParent)
    const parent = await realpath(temporaryParent)
    const root = path.join(parent, 'project')
    const nested = path.join(root, 'nested')
    await mkdir(nested, { recursive: true })
    const filler = path.join(root, 'filler.txt')
    const refused = path.join(nested, 'refused.txt')
    const afterBudget = path.join(root, 'boundary-hit.txt')
    await writeFile(filler, 'ordinary text')
    await writeFile(refused, 'original')
    await writeFile(afterBudget, 'boundary-hit in file content')

    const actual = await vi.importActual<typeof import('node:fs/promises')>(
      'node:fs/promises',
    )
    const entries = await actual.readdir(root, { withFileTypes: true })
    const entryFor = (name: string) => {
      const entry = entries.find((candidate) => candidate.name === name)
      if (!entry) {
        throw new Error(`Missing fixture entry: ${name}`)
      }
      return entry
    }
    readdirWithFileTypes.mockImplementation(async (directory) => {
      if (String(directory) === root) {
        return [
          ...Array.from({ length: 4_999 }, () => entryFor('filler.txt')),
          entryFor('nested'),
          entryFor('boundary-hit.txt'),
        ]
      }
      return actual.readdir(String(directory), { withFileTypes: true })
    })

    let replaced = false
    vi.mocked(stat).mockImplementation(async (target) => {
      const metadata = await actual.stat(target)
      if (!replaced && String(target) === refused) {
        replaced = true
        await rename(refused, `${refused}-original`)
        await writeFile(refused, 'private replacement')
      }
      return metadata
    })

    await expect(searchWorkspace(root, 'boundary-hit')).resolves.toEqual({
      results: [],
      truncated: true,
    })
    expect(replaced).toBe(true)
    expect(
      vi.mocked(stat).mock.calls.some(([target]) => String(target) === afterBudget),
    ).toBe(false)
    expect(
      vi.mocked(realpath).mock.calls.some(([target]) => String(target) === afterBudget),
    ).toBe(false)
  })

  it('refuses a preview that grows past its limit after descriptor validation', async () => {
    const { root } = await fixture()
    const bytesRead = await afterDescriptorStat((filename) => truncate(filename, 2 * 1024 * 1024 + 8_192))

    const error = await readWorkspaceFile(root, 'README.md').then(
      () => undefined,
      (caught: unknown) => caught,
    )
    expect(error).toMatchObject({ statusCode: 413 })
    expect(await bytesRead()).toBe(2 * 1024 * 1024 + 1)
  })

  it('charges the search budget for bytes read rather than stale sizes of shrinking files', async () => {
    const { root } = await fixture()
    await searchBatch(root, 10, 2 * 1024 * 1024)
    await writeFile(path.join(root, 'final.txt'), 'Budget marker in file content')
    await afterDescriptorStat(async (filename) => {
      if (path.basename(filename).startsWith('batch-')) await truncate(filename, 1)
    })

    await expect(searchWorkspace(root, 'budget marker')).resolves.toEqual({
      results: [{ name: 'final.txt', path: 'final.txt', kind: 'file', line: 1, snippet: 'Budget marker in file content' }],
      truncated: false,
    })
  })

  it('counts reads of growing files against the search budget even when they are refused', async () => {
    const { root } = await fixture()
    await searchBatch(root, 11, 1)
    const bytesRead = await afterDescriptorStat(async (filename) => {
      if (path.basename(filename).startsWith('batch-')) await truncate(filename, 2 * 1024 * 1024 + 1)
    })

    await expect(searchWorkspace(root, 'budget marker')).resolves.toEqual({
      results: [],
      truncated: true,
    })
    expect(await bytesRead()).toBe(20 * 1024 * 1024)
  })

  it('keeps earlier matches when an unreadable candidate is larger than the remaining search budget', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'workspace-search-budget-'))
    directories.push(directory)
    const root = await realpath(directory)
    const hit = 'Budget marker in file content'
    await writeFile(path.join(root, 'a-match.txt'), hit)
    await searchBatch(root, 10, 2 * 1024 * 1024)
    await truncate(path.join(root, 'batch-9.txt'), 2 * 1024 * 1024 - Buffer.byteLength(hit) - 1)
    const unreadable = path.join(root, 'z-unreadable.txt')
    await writeFile(unreadable, 'Cannot read this file.')
    const actual = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
    readdirWithFileTypes.mockImplementation(async (directory) =>
      (await actual.readdir(directory, { withFileTypes: true }))
        .sort((left, right) => left.name.localeCompare(right.name)),
    )
    vi.mocked(open).mockImplementation(async (filename, flags, mode) => {
      if (filename === unreadable) {
        throw Object.assign(new Error('Permission denied'), { code: 'EACCES' })
      }
      return actual.open(filename, flags, mode)
    })

    await expect(searchWorkspace(root, 'budget marker')).resolves.toEqual({
      results: [{ name: 'a-match.txt', path: 'a-match.txt', kind: 'file', line: 1, snippet: hit }],
      truncated: true,
    })
    expect(vi.mocked(open).mock.calls.some(([filename]) => filename === unreadable)).toBe(false)
  })

  it('searches an allowed text alias without broadening refused alias types', async () => {
    const { root } = await fixture()
    const extensionless = path.join(root, 'docs', 'content')
    await writeFile(extensionless, 'Aliased target line\n')
    await symlink(extensionless, path.join(root, 'docs', 'content.txt'))
    await symlink(
      path.join(root, 'docs', 'notes.txt'),
      path.join(root, 'docs', 'notes'),
    )

    await expect(searchWorkspace(root, 'aliased')).resolves.toEqual({
      results: [
        {
          name: 'content.txt',
          path: 'docs/content',
          kind: 'file',
          line: 1,
          snippet: 'Aliased target line',
        },
      ],
      truncated: false,
    })
    await expect(searchWorkspace(root, 'search target')).resolves.toEqual({
      results: [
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
    await expect(
      readWorkspaceFile(root, 'docs/content.txt'),
    ).rejects.toMatchObject({
      statusCode: 415,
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
