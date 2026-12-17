import type { PermissionRequestedData } from '@github/copilot-sdk'
import path from 'node:path'
import type { PendingPermission } from '../shared/contracts.js'

export type TerminalNativeApproval = PermissionRequestedData & { completed?: boolean }

export const terminalEventPermissionPrefix = 'terminal-permission:event:'

export function isNativeTerminalApproval(permission: PendingPermission | undefined): boolean {
  return permission?.requestId.startsWith(terminalEventPermissionPrefix) ?? false
}

export function permissionActivity(permission: PendingPermission | undefined): string | undefined {
  return isNativeTerminalApproval(permission) ? 'Waiting for permission' : permission?.title
}

interface Presentation {
  kind: string
  title: string
  /** Complete non-chrome rows before the menu, absent when the event cannot prove them. */
  rows?: string[]
}

const oneLine = (value: string) => typeof value === 'string' && value.length > 0 &&
  value === value.trim() && !/[\p{Cc}\p{Bidi_Control}]/u.test(value)
const outside = 'outside the sandbox, bypassing its protections.'
const warning = (text: string, reason?: string) => [`⚠ ${text}`, ...(reason ? [`Reason: ${reason}`] : [])]
const operation = new Map([
  ['Create file', 'create'], ['Delete file', 'delete'], ['Edit file', 'edit'],
  ['Move and update file', 'move and update'], ['Update file', 'update'], ['Write file', 'write'],
])
const completedOperation = new Map([
  ['create', 'created'], ['delete', 'deleted'], ['edit', 'edited'],
  ['update', 'updated'], ['write', 'written'],
])

function visibleDiff(file: string, diff: string): string[] | undefined {
  // Only accept an exact, single-hunk preview. Ink may collapse large pieces,
  // dedent or transform whitespace in other diffs; those need a human.
  if (typeof diff !== 'string') return undefined
  const lines = diff.replace(/\n$/u, '').split('\n')
  const start = lines.findIndex((line) => line.startsWith('@@ '))
  const hunk = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?: .*)?$/u.exec(lines[start] ?? '')
  const headers = lines.slice(0, start)
  if (!hunk || headers.filter((line) => line.startsWith('--- ')).length !== 1 ||
      headers.filter((line) => line.startsWith('+++ ')).length !== 1) return undefined
  let old = Number(hunk[1])
  let next = Number(hunk[3])
  const oldStart = old
  const newStart = next
  let additions = 0
  let deletions = 0
  const body: string[] = []
  for (const line of lines.slice(start + 1)) {
    const [marker] = line
    const content = line.slice(1)
    if (!'+- '.includes(marker ?? '\0') || !oneLine(content)) return undefined
    if (marker === '+') additions += 1
    if (marker === '-') deletions += 1
    const number = marker === '-' ? old : next
    if (marker !== '+') old += 1
    if (marker !== '-') next += 1
    body.push(`${number} ${marker} \u00a0\u00a0${content}`)
  }
  if (!body.length || old - oldStart !== Number(hunk[2] ?? 1) || next - newStart !== Number(hunk[4] ?? 1)) return undefined
  const directory = file.slice(0, file.lastIndexOf('/'))
  return [`${path.posix.basename(file)} +${additions} -${deletions}`, ...(directory ? [directory] : []), ...body]
}

export function terminalApprovalPresentation(data: PermissionRequestedData): Presentation | undefined {
  const request = data.permissionRequest
  if (!request) return undefined
  const show = (title: string, rows?: string[], kind: string = request.kind): Presentation => ({
    kind, title, rows: rows?.every(oneLine) ? rows : undefined,
  })
  const prompt = data.promptRequest
  if (prompt?.kind === 'path') {
    const access = prompt.accessKind === 'shell' ? 'read or write' : prompt.accessKind
    if (!Array.isArray(prompt.paths) || !prompt.paths.length || !prompt.paths.every(oneLine)) {
      return show('Allow path access', undefined, 'path')
    }
    const title = `Allow ${access} access to ${prompt.paths.join(', ')}`
    const target = request.kind === 'read' && prompt.accessKind === 'read' ? request.path
      : request.kind === 'write' && prompt.accessKind === 'write' ? request.fileName : undefined
    if (!target || (request.kind !== 'read' && request.kind !== 'write') ||
        request.intention || (request.resolvedPath && request.resolvedPath !== target) ||
        prompt.paths.length !== 1 || prompt.paths[0] !== target || prompt.readOnlyDirectories?.length) {
      return show(title, undefined, 'path')
    }
    return show(title, [
      'Allow path access',
      `This action may ${access} the following path outside the paths currently allowed for this session.`,
      target, 'Do you want to allow this?',
    ], 'path')
  }
  switch (request.kind) {
    case 'shell': {
      if (!request.requestSandboxBypass) return undefined
      const title = `Run outside the sandbox: ${request.fullCommandText}`
      if (!oneLine(request.fullCommandText) || request.requestSandboxPermissive ||
          request.sandboxPathGrant || request.warning) return show(title)
      return show(title, [
        request.intention, request.fullCommandText,
        ...warning(`This command will run ${outside}`, request.requestSandboxBypassReason),
        'Do you want to run this command outside the sandbox?',
      ])
    }
    case 'write': {
      const file = request.fileName
      const intention = request.intention
      if (typeof intention !== 'string') return show(`Write ${file}`)
      const edit = request.fileEdits?.length === 1 ? request.fileEdits[0] : undefined
      const from = intention === 'Move and update file' && edit?.after?.path === file && edit.before?.path !== file
        ? edit.before?.path : undefined
      const baseIntention = intention.split(':', 1)[0].trim()
      const verb = operation.get(baseIntention)
      const suffix = request.requestSandboxBypass ? ' outside the sandbox' : ''
      const unchanged = Boolean(from && edit?.before?.content === edit?.after?.content && !request.diff)
      const action = verb ? baseIntention.replace(/ file$/u, '') : intention ? `Perform "${intention}" on` : 'Write'
      const title = from
        ? `Move ${from} to ${file}${unchanged ? '' : ' and update it'}${suffix}`
        : `${action} ${file}${suffix}`
      if (!oneLine(file) || (request.resolvedPath && request.resolvedPath !== file) || request.sandboxPathGrant ||
          (request.fileEdits && !edit) || (intention === 'Move and update file' && !from)) return show(title)
      const diff = unchanged ? [] : visibleDiff(file, request.diff)
      if (!diff) return show(title)
      const heading = unchanged ? 'Move file' : from ? intention : verb ? baseIntention : intention || 'File operation'
      const question = from
        ? `Do you want to move ${from} to ${file}${unchanged ? '' : ' and update it'}${suffix}?`
        : `Do you want to ${verb ?? (intention ? `perform "${intention}" on` : 'modify')} ${file}${suffix}?`
      const description = unchanged ? 'This file will be moved' : from ? 'This file will be moved and updated' :
        verb ? `This file will be ${completedOperation.get(verb) ?? 'modified'}` :
          intention ? `The "${intention}" operation will run` : 'This file will be modified'
      return show(title, [
        heading,
        ...(request.requestSandboxBypass ? warning(`${description} ${outside}`, request.requestSandboxBypassReason) : []),
        ...diff, question,
      ])
    }
    case 'read': {
      const readOperation = request.intention?.startsWith('Read file:') ? 'read this file'
        : request.intention?.startsWith('List directory:') ? 'list this directory' : 'read this path'
      const subject = readOperation === 'list this directory' ? 'List' : 'Read'
      const title = `${subject} ${request.path}${request.requestSandboxBypass ? ' outside the sandbox' : ''}`
      if (!oneLine(request.path) || (request.resolvedPath && request.resolvedPath !== request.path) ||
          request.sandboxPathGrant ||
          (readOperation === 'read this path' ? request.intention : !oneLine(request.intention))) return show(title)
      const description = readOperation === 'list this directory' ? 'This directory will be listed'
        : readOperation === 'read this file' ? 'This file will be read' : 'This path will be read'
      return show(title, [
        request.intention || 'Read files',
        ...(request.requestSandboxBypass ? warning(`${description} ${outside}`, request.requestSandboxBypassReason) : []),
        request.path, `Do you want to ${readOperation}${request.requestSandboxBypass ? ' outside the sandbox' : ''}?`,
      ])
    }
    case 'url':
      return show(`Fetch ${request.url}${request.requestSandboxBypass ? ' outside the sandbox policy' : ''}`, [
        request.intention,
        ...(request.requestSandboxBypass ? warning('This fetch goes against your sandbox network policy.', request.requestSandboxBypassReason)
          : ['Copilot is attempting to access the following URL:']),
        request.url, ...(request.redirectedFrom ? [`Redirected here from ${request.redirectedFrom}.`] : []),
        request.requestSandboxBypass ? 'Do you want to ignore the policy and fetch this URL anyway?' : 'Do you want to allow this access?',
      ])
    case 'memory': {
      const curate = request.action === 'vote'
      const user = request.scope === 'user'
      const repo = request.scope === 'repository'
      const scope = user ? ' for the current user' : repo ? ` for ${request.repoNwo || 'this repository'}` : ''
      const title = curate ? `Curate memory${scope} (${request.direction || 'vote'}): ${request.fact}` : `Store memory${scope}: ${request.fact}`
      if (!oneLine(request.fact) || (curate && !request.direction) ||
          (request.scope !== undefined && !user && !repo)) return show(title)
      const visibility = user ? 'Applied in your agent sessions across all repositories'
        : repo ? request.repoNwo ? `Visible to all collaborators of ${request.repoNwo}` : 'Visible to all repository collaborators'
          : 'Visibility depends on memory configuration'
      const qualifier = repo ? curate
        ? request.repoNwo ? ` It applies to ${request.repoNwo} and is shared with all collaborators.`
          : ' It applies to this repository and is shared with all repository collaborators.'
        : request.repoNwo ? ` It will be shared with all collaborators of ${request.repoNwo}.`
          : ' It will be shared with all repository collaborators.'
        : ''
      return show(title, [
        curate ? 'Curate Memory' : user ? 'Store User Memory' : repo ? 'Store Repository Memory' : 'Store Memory',
        ...(curate ? ['Direction:', request.direction!] : ['Subject:', ...(request.subject ? [request.subject] : [])]),
        'Fact:', request.fact,
        ...(curate ? ['Reason:', ...(request.reason ? [request.reason] : [])] : ['Citations:', ...(request.citations ? [request.citations] : [])]),
        'Visibility:', visibility,
        `Allow Copilot to ${curate ? 'curate' : 'store'} this memory${user ? ' for the current user' : ''}?${qualifier}`,
      ])
    }
    case 'custom-tool': {
      const title = `Use ${request.toolName}`
      if (['image_generate', 'generate_image', 'run_program', 'change_session_directory'].includes(request.toolName)) return show(title)
      return show(title, [
        `Run extension tool "${request.toolName}"`,
        ...(request.toolDescription ? [request.toolDescription] : []),
        ...(request.args === undefined ? [] : JSON.stringify(request.args, null, 2).split('\n').map((line) => line.trimStart())),
      ])
    }
    case 'hook': {
      if (typeof request.toolArgs === 'string' && !oneLine(request.toolArgs)) return show(`Allow hook for ${request.toolName}`)
      const args = request.toolArgs === undefined ? [] :
        (typeof request.toolArgs === 'string' ? request.toolArgs : JSON.stringify(request.toolArgs, null, 2))
          .split('\n').map((line, index) => index ? line.trimStart() : `Args: ${line}`)
      return show(`Allow hook for ${request.toolName}`, [
        'Hook permission request', ...(request.hookMessage ? [request.hookMessage] : []),
        `Tool: ${request.toolName}`, ...args, 'Do you want to allow this tool call?',
      ])
    }
    default:
      return undefined
  }
}
