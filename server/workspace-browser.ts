import { constants } from 'node:fs'
import {
  lstat,
  open,
  readdir,
  realpath,
  stat,
} from 'node:fs/promises'
import type { Stats } from 'node:fs'
import path from 'node:path'
import type {
  WorkspaceEntry,
  WorkspaceEntryKind,
  WorkspaceFile,
  WorkspaceListing,
  WorkspaceSearchResponse,
  WorkspaceSearchResult,
} from '../shared/contracts.js'
import { validateKnowledgeRoot } from './session-directory.js'

const MAX_DIRECTORY_ENTRIES = 2_000
const MAX_TEXT_BYTES = 2 * 1024 * 1024
const MAX_PDF_BYTES = 25 * 1024 * 1024
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const imageMimeTypes = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
])
const MAX_SEARCH_FILES = 5_000
const MAX_SEARCH_RESULTS = 50
const MAX_SEARCH_TEXT_BYTES = 20 * 1024 * 1024
const searchableExtensions = new Set([
  '.csv',
  '.htm',
  '.html',
  '.json',
  '.log',
  '.md',
  '.markdown',
  '.tsv',
  '.txt',
  '.yaml',
  '.yml',
])
const skippedSearchDirectories = new Set([
  'build',
  'coverage',
  'dist',
  'node_modules',
])

interface VerifiedReadPolicy {
  isAllowed: (
    extension: string,
    kind: Exclude<WorkspaceEntryKind, 'directory'>,
  ) => boolean
  byteLimit: (
    extension: string,
    kind: Exclude<WorkspaceEntryKind, 'directory'>,
  ) => number
  tooLargeMessage: (limit: number) => string
  unsupportedMessage: string
}

const previewReadPolicy: VerifiedReadPolicy = {
  isAllowed: (extension, kind) =>
    kind !== 'file' || searchableExtensions.has(extension),
  byteLimit: (_extension, kind) =>
    kind === 'pdf'
      ? MAX_PDF_BYTES
      : kind === 'image'
        ? MAX_IMAGE_BYTES
        : MAX_TEXT_BYTES,
  tooLargeMessage: (limit) =>
    `File is too large to preview (maximum ${Math.floor(limit / 1024 / 1024)} MiB)`,
  unsupportedMessage: 'This file type cannot be previewed',
}

const searchReadPolicy: VerifiedReadPolicy = {
  isAllowed: (extension) => searchableExtensions.has(extension),
  byteLimit: () => MAX_TEXT_BYTES,
  tooLargeMessage: () => 'Workspace search file is too large',
  unsupportedMessage: 'This file type cannot be searched',
}

export class WorkspaceBrowserError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message)
  }
}

class WorkspaceSearchBudgetReached extends Error {}

export async function listWorkspace(
  rootPath: string,
  requestedPath = '.',
  confinementPath?: string,
): Promise<WorkspaceListing> {
  const root = await validateKnowledgeRoot(rootPath, confinementPath)
  const resolved = await resolveWorkspacePath(root, requestedPath)
  if (!(await stat(resolved)).isDirectory()) {
    throw new WorkspaceBrowserError('Workspace path must be a folder', 400)
  }

  const entries: WorkspaceEntry[] = []
  for (const entry of await readdir(resolved, { withFileTypes: true })) {
    if (
      !isVisibleComponent(entry.name) ||
      entries.length >= MAX_DIRECTORY_ENTRIES
    ) {
      continue
    }
    const candidate = path.join(resolved, entry.name)
    let realCandidate: string
    try {
      realCandidate = await realpath(candidate)
    } catch {
      continue
    }
    if (!isVisibleWorkspaceTarget(root, realCandidate)) {
      continue
    }
    let metadata
    try {
      metadata = await stat(realCandidate)
    } catch {
      continue
    }
    if (!metadata.isDirectory() && !metadata.isFile()) {
      continue
    }
    entries.push({
      name: entry.name,
      path: relativePath(root, realCandidate),
      kind: metadata.isDirectory() ? 'directory' : fileKind(entry.name),
      size: metadata.isFile() ? metadata.size : undefined,
    })
  }
  entries.sort((left, right) => {
    if (left.kind === 'directory' && right.kind !== 'directory') return -1
    if (left.kind !== 'directory' && right.kind === 'directory') return 1
    return left.name.localeCompare(right.name, undefined, {
      sensitivity: 'base',
    })
  })

  const currentPath = relativePath(root, resolved)
  return {
    path: currentPath,
    parent:
      resolved === root ? undefined : relativePath(root, path.dirname(resolved)),
    entries,
  }
}

export async function readWorkspaceFile(
  rootPath: string,
  requestedPath: string,
  confinementPath?: string,
): Promise<WorkspaceFile> {
  const root = await validateKnowledgeRoot(rootPath, confinementPath)
  const resolved = await resolveWorkspacePath(root, requestedPath)
  const metadata = await stat(resolved)
  const extension = path.extname(resolved).toLowerCase()
  const kind = fileKind(resolved)
  const data = await readVerifiedWorkspaceFile(
    root,
    resolved,
    metadata,
    previewReadPolicy,
  )
  const binary = kind === 'pdf' || kind === 'image'
  return {
    name: path.basename(resolved),
    path: relativePath(root, resolved),
    kind,
    mimeType:
      kind === 'pdf'
        ? 'application/pdf'
        : kind === 'image'
          ? imageMimeTypes.get(extension) || 'application/octet-stream'
          : kind === 'html'
            ? 'text/html; charset=utf-8'
            : 'text/plain; charset=utf-8',
    size: data.length,
    ...(binary
      ? { base64: data.toString('base64') }
      : { content: data.toString('utf8') }),
  }
}

export async function searchWorkspace(
  rootPath: string,
  query: string,
  requestedPath = '.',
): Promise<WorkspaceSearchResponse> {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (normalizedQuery.length < 2) {
    throw new WorkspaceBrowserError(
      'Search needs at least two characters',
      400,
    )
  }
  const root = await validateKnowledgeRoot(rootPath)
  const searchRoot = await resolveWorkspacePath(root, requestedPath)
  if (!(await stat(searchRoot)).isDirectory()) {
    throw new WorkspaceBrowserError('Search path must be a folder', 400)
  }
  const results: WorkspaceSearchResult[] = []
  const visitedDirectories = new Set<string>()
  let visitedFiles = 0
  const textBudget = { remaining: MAX_SEARCH_TEXT_BYTES }
  let truncated = false

  async function visit(directory: string): Promise<void> {
    if (visitedDirectories.has(directory)) {
      return
    }
    visitedDirectories.add(directory)
    if (
      truncated ||
      visitedFiles >= MAX_SEARCH_FILES ||
      results.length >= MAX_SEARCH_RESULTS
    ) {
      truncated = true
      return
    }
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (truncated) {
        return
      }
      if (
        !isVisibleComponent(entry.name) ||
        (entry.isDirectory() && skippedSearchDirectories.has(entry.name))
      ) {
        continue
      }
      let candidate: string
      try {
        candidate = await realpath(path.join(directory, entry.name))
      } catch {
        continue
      }
      if (!isVisibleWorkspaceTarget(root, candidate)) {
        continue
      }
      const metadata = await stat(candidate).catch(() => undefined)
      if (metadata?.isDirectory()) {
        await visit(candidate)
        continue
      }
      if (!metadata?.isFile()) {
        continue
      }
      visitedFiles += 1
      const kind = fileKind(entry.name)
      const result: WorkspaceSearchResult = {
        name: entry.name,
        path: relativePath(root, candidate),
        kind,
      }
      if (entry.name.toLocaleLowerCase().includes(normalizedQuery)) {
        results.push(result)
      } else if (
        searchableExtensions.has(path.extname(entry.name).toLowerCase()) &&
        metadata.size <= MAX_TEXT_BYTES
      ) {
        if (metadata.size > textBudget.remaining) {
          truncated = true
          return
        }
        let content: string | undefined
        try {
          const data = await readVerifiedWorkspaceFile(
            root,
            candidate,
            metadata,
            searchReadPolicy,
            entry.name,
            textBudget,
          )
          content = data.toString('utf8')
        } catch (error) {
          if (error instanceof WorkspaceSearchBudgetReached) {
            truncated = true
            return
          }
          if (!(error instanceof WorkspaceBrowserError)) {
            throw error
          }
        }
        if (content !== undefined) {
          const lines = content.split(/\r?\n/)
          const lineIndex = lines.findIndex((line) =>
            line.toLocaleLowerCase().includes(normalizedQuery),
          )
          if (lineIndex >= 0) {
            results.push({
              ...result,
              line: lineIndex + 1,
              snippet: lines[lineIndex].trim().slice(0, 240),
            })
          }
        }
      }
      if (
        visitedFiles >= MAX_SEARCH_FILES ||
        results.length >= MAX_SEARCH_RESULTS
      ) {
        truncated = true
        return
      }
    }
  }

  await visit(searchRoot)
  return { results, truncated }
}

async function readVerifiedWorkspaceFile(
  root: string,
  resolved: string,
  metadata: Stats,
  policy: VerifiedReadPolicy,
  typePath = resolved,
  budget?: { remaining: number },
): Promise<Buffer> {
  if (!metadata.isFile()) {
    throw new WorkspaceBrowserError('Workspace path must be a file', 400)
  }
  const extension = path.extname(typePath).toLowerCase()
  const kind = fileKind(typePath)
  const limit = policy.byteLimit(extension, kind)
  if (metadata.size > limit) {
    throw new WorkspaceBrowserError(policy.tooLargeMessage(limit), 413)
  }
  if (!policy.isAllowed(extension, kind)) {
    throw new WorkspaceBrowserError(policy.unsupportedMessage, 415)
  }
  const linked = await lstat(resolved)
  if (
    !linked.isFile() ||
    linked.dev !== metadata.dev ||
    linked.ino !== metadata.ino
  ) {
    throw new WorkspaceBrowserError(
      'Workspace file changed while opening',
      403,
    )
  }
  const handle = await open(
    resolved,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
  ).catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === 'ELOOP') {
      throw new WorkspaceBrowserError(
        'Workspace file changed while opening',
        403,
      )
    }
    throw error
  })
  try {
    const opened = await handle.stat()
    if (
      !opened.isFile() ||
      opened.dev !== linked.dev ||
      opened.ino !== linked.ino
    ) {
      throw new WorkspaceBrowserError(
        'Workspace file changed while opening',
        403,
      )
    }
    await assertOpenedFilePath(root, resolved, handle.fd)
    if (opened.size > limit) {
      throw new WorkspaceBrowserError(policy.tooLargeMessage(limit), 413)
    }
    // One byte beyond the file limit detects growth without reading to EOF.
    // A search never spends that probe byte beyond its remaining budget.
    const cap = Math.min(limit + 1, budget?.remaining ?? Infinity)
    const chunks: Buffer[] = []
    let size = 0
    while (size < cap) {
      const expected = size <= opened.size ? opened.size - size + 1 : Infinity
      const buffer = Buffer.allocUnsafe(Math.min(cap - size, expected, 64 * 1024))
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, size)
      if (bytesRead === 0) break
      chunks.push(buffer.subarray(0, bytesRead))
      size += bytesRead
      if (budget) budget.remaining -= bytesRead
    }
    if (size > limit) {
      throw new WorkspaceBrowserError(policy.tooLargeMessage(limit), 413)
    }
    if (budget?.remaining === 0 && (await handle.stat()).size > size) {
      throw new WorkspaceSearchBudgetReached()
    }
    return chunks.length === 1 ? chunks[0]! : Buffer.concat(chunks, size)
  } finally {
    await handle.close()
  }
}

async function resolveWorkspacePath(
  root: string,
  requestedPath: string,
): Promise<string> {
  const value = requestedPath.trim() || '.'
  if (
    path.isAbsolute(value) ||
    !hasOnlyVisibleRequestedComponents(value)
  ) {
    throw new WorkspaceBrowserError('Workspace path is not allowed', 400)
  }
  let resolved: string
  try {
    resolved = await realpath(path.resolve(root, value))
  } catch {
    throw new WorkspaceBrowserError('Workspace path was not found', 404)
  }
  if (!isWithin(root, resolved)) {
    throw new WorkspaceBrowserError(
      'Workspace browsing is restricted to the session folder',
      403,
    )
  }
  if (!hasOnlyVisibleCanonicalComponents(root, resolved)) {
    throw new WorkspaceBrowserError('Workspace path is not allowed', 400)
  }
  return resolved
}

function isVisibleComponent(component: string): boolean {
  return component === '.' || !component.startsWith('.')
}

function hasOnlyVisibleRequestedComponents(requestedPath: string): boolean {
  // Windows accepts either separator; POSIX treats a backslash as a name byte.
  return requestedPath.split(path.sep === '\\' ? /[\\/]+/ : '/').every(isVisibleComponent)
}

function hasOnlyVisibleCanonicalComponents(
  root: string,
  candidate: string,
): boolean {
  return path.relative(root, candidate).split(path.sep).every(isVisibleComponent)
}

function isVisibleWorkspaceTarget(root: string, candidate: string): boolean {
  return isWithin(root, candidate) && hasOnlyVisibleCanonicalComponents(root, candidate)
}

async function assertOpenedFilePath(
  root: string,
  expectedPath: string,
  fileDescriptor: number,
): Promise<void> {
  const descriptorPath =
    process.platform === 'linux'
      ? `/proc/self/fd/${fileDescriptor}`
      : process.platform === 'darwin'
        ? `/dev/fd/${fileDescriptor}`
        : undefined
  if (!descriptorPath) {
    throw new WorkspaceBrowserError(
      'Workspace file confinement cannot be verified on this platform',
      503,
    )
  }
  let openedPath: string
  try {
    openedPath = await realpath(descriptorPath)
  } catch {
    throw new WorkspaceBrowserError(
      'Workspace file confinement could not be verified',
      503,
    )
  }
  if (openedPath !== expectedPath || !isVisibleWorkspaceTarget(root, openedPath)) {
    throw new WorkspaceBrowserError(
      'Workspace file changed while opening',
      403,
    )
  }
}

function fileKind(filename: string): Exclude<WorkspaceEntryKind, 'directory'> {
  const extension = path.extname(filename).toLowerCase()
  if (extension === '.md' || extension === '.markdown') return 'markdown'
  if (extension === '.html' || extension === '.htm') return 'html'
  if (extension === '.pdf') return 'pdf'
  if (imageMimeTypes.has(extension)) return 'image'
  return 'file'
}

function isWithin(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate)
  return (
    relative === '' ||
    (!relative.startsWith('..') && !path.isAbsolute(relative))
  )
}

function relativePath(root: string, candidate: string): string {
  return path.relative(root, candidate).split(path.sep).join('/') || '.'
}
