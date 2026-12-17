import type { PermissionRequestedData } from '@github/copilot-sdk'

const denial = 'No, and tell Copilot what to do differently (Esc to stop)'
const file = '/workspace/report.md'
const fact = 'Keep fixture reports short.'
const box = (...rows: string[]) => ['╭──────────────────╮', ...rows.map((row) => `│ ${row} │`), '╰──────────────────╯']

type Fixture = {
  name: string
  title: string
  heading: string
  question?: string
  body: string[]
  choices: string[]
  request: Omit<PermissionRequestedData, 'requestId'>
}

const write = { kind: 'write', fileName: file, canOfferSessionApproval: true } as const
const writeAlways = 'Yes, and approve all file operations for this session (including after resume)'
const sandboxAlways = 'Yes, and disable the sandbox for the rest of this session'
const memoryAlways = 'Yes, and allow memory updates without asking for this session'
const writeMenu = [writeAlways, 'Yes', denial]
const sandboxMenu = [sandboxAlways, 'Yes', denial]
const diffHeader = `--- a${file}\n+++ b${file}\n`

// Only sanitized data and display strings from Copilot CLI 1.0.128.
// Put broader approvals first in fixtures that include them.
export const terminalApprovalFixtures: Fixture[] = [
  {
    name: 'write', title: `Write ${file}`, heading: 'File operation',
    question: `Do you want to modify ${file}?`,
    body: ['report.md +1 -0', '/workspace', '1 + \u00a0\u00a0new'],
    choices: writeMenu,
    request: { permissionRequest: { ...write, intention: '', diff: `${diffHeader}@@ -0,0 +1 @@\n+new\n` } },
  },
  {
    name: 'edit', title: `Edit ${file}`, heading: 'Edit file',
    question: `Do you want to edit ${file}?`,
    body: ['report.md +1 -1', '/workspace', '1 - \u00a0\u00a0old', '1 + \u00a0\u00a0new'],
    choices: writeMenu,
    request: { permissionRequest: { ...write, intention: 'Edit file', diff: `${diffHeader}@@ -1 +1 @@\n-old\n+new\n` } },
  },
  {
    name: 'delete', title: `Delete ${file}`, heading: 'Delete file',
    question: `Do you want to delete ${file}?`,
    body: ['report.md +0 -1', '/workspace', '1 - \u00a0\u00a0old'],
    choices: writeMenu,
    request: { permissionRequest: { ...write, intention: 'Delete file', diff: `${diffHeader}@@ -1 +0,0 @@\n-old\n` } },
  },
  {
    name: 'move', title: `Move /workspace/draft.md to ${file}`, heading: 'Move file',
    question: `Do you want to move /workspace/draft.md to ${file}?`, body: [],
    choices: writeMenu,
    request: {
      permissionRequest: {
        ...write, intention: 'Move and update file', diff: '',
        fileEdits: [{ before: { path: '/workspace/draft.md', content: 'fixture' }, after: { path: file, content: 'fixture' } }],
      },
    },
  },
  {
    name: 'read', title: `Read ${file}`, heading: 'Read files',
    question: 'Do you want to read this path?', body: box(file), choices: ['Yes', denial],
    request: { permissionRequest: { kind: 'read', path: file, intention: '' } },
  },
  {
    name: 'read file', title: `Read ${file}`, heading: `Read file: ${file}`,
    question: 'Do you want to read this file?', body: box(file), choices: ['Yes', denial],
    request: { permissionRequest: { kind: 'read', path: file, intention: `Read file: ${file}` } },
  },
  {
    name: 'path access', title: `Allow read access to ${file}`, heading: 'Allow path access',
    question: 'Do you want to allow this?',
    body: ['This action may read the following path outside the paths currently allowed for this session.', ...box(file)],
    choices: ['Yes, and remember this path for this session', 'Yes', 'No (Esc)'],
    request: {
      permissionRequest: { kind: 'read', path: file, intention: '' },
      promptRequest: { kind: 'path', accessKind: 'read', paths: [file] },
    },
  },
  {
    name: 'sandbox read', title: `Read ${file} outside the sandbox`, heading: 'Read files',
    question: 'Do you want to read this path outside the sandbox?',
    body: ['⚠ This path will be read outside the sandbox, bypassing its protections.', ...box(file)], choices: sandboxMenu,
    request: { permissionRequest: { kind: 'read', path: file, intention: '', requestSandboxBypass: true } },
  },
  {
    name: 'sandbox command', title: 'Run outside the sandbox: printf fixture', heading: 'Print fixture',
    question: 'Do you want to run this command outside the sandbox?',
    body: [...box('printf fixture'), '⚠ This command will run outside the sandbox, bypassing its protections.'],
    choices: sandboxMenu,
    request: {
      permissionRequest: {
        kind: 'shell', commands: [], fullCommandText: 'printf fixture', intention: 'Print fixture',
        hasWriteFileRedirection: false, possiblePaths: [], possibleUrls: [], canOfferSessionApproval: false,
        requestSandboxBypass: true,
      },
    },
  },
  {
    name: 'URL policy', title: 'Fetch https://example.invalid/report outside the sandbox policy', heading: 'Fetch fixture',
    question: 'Do you want to ignore the policy and fetch this URL anyway?',
    body: ['⚠ This fetch goes against your sandbox network policy.', ...box('https://example.invalid/report')],
    choices: sandboxMenu,
    request: { permissionRequest: { kind: 'url', url: 'https://example.invalid/report', intention: 'Fetch fixture', requestSandboxBypass: true } },
  },
  {
    name: 'memory store', title: `Store memory: ${fact}`, heading: 'Store Memory',
    question: 'Allow Copilot to store this memory?',
    body: box('Subject:', 'Fixture reports', 'Fact:', fact, 'Citations:', 'fixture.md:1', 'Visibility:', 'Visibility depends on memory configuration'),
    choices: [memoryAlways, 'Yes', denial],
    request: { permissionRequest: { kind: 'memory', action: 'store', subject: 'Fixture reports', fact, citations: 'fixture.md:1' } },
  },
  {
    name: 'memory curate', title: `Curate memory (upvote): ${fact}`, heading: 'Curate Memory',
    question: 'Allow Copilot to curate this memory?',
    body: box('Direction:', 'upvote', 'Fact:', fact, 'Reason:', 'Matches fixtures.', 'Visibility:', 'Visibility depends on memory configuration'),
    choices: [memoryAlways, 'Yes', denial],
    request: { permissionRequest: { kind: 'memory', action: 'vote', direction: 'upvote', fact, reason: 'Matches fixtures.' } },
  },
  {
    name: 'repository memory', title: `Store memory for demo/reports: ${fact}`, heading: 'Store Repository Memory',
    question: 'Allow Copilot to store this memory? It will be shared with all collaborators of demo/reports.',
    body: box('Subject:', 'Fixture reports', 'Fact:', fact, 'Citations:', 'fixture.md:1', 'Visibility:', 'Visible to all collaborators of demo/reports'),
    choices: [memoryAlways, 'Yes', denial],
    request: { permissionRequest: { kind: 'memory', action: 'store', scope: 'repository', repoNwo: 'demo/reports',
      subject: 'Fixture reports', fact, citations: 'fixture.md:1' } },
  },
  {
    name: 'custom tool', title: 'Use check_report', heading: 'Run extension tool "check_report"',
    body: ['Check the fixture report', '{', '  "report": "example"', '}'],
    choices: ['Yes, and approve "check_report" for the rest of the session', 'Yes', 'No', 'No, and tell Copilot why... (Esc to stop)'],
    request: { permissionRequest: { kind: 'custom-tool', toolName: 'check_report', toolDescription: 'Check the fixture report', args: { report: 'example' } } },
  },
  {
    name: 'hook', title: 'Allow hook for check_report', heading: 'Hook permission request',
    question: 'Do you want to allow this tool call?',
    body: ['Review the fixture', ...box('Tool: check_report', 'Args: {', '  "report": "example"', '}')],
    choices: ['Yes', 'No (Esc to stop)'],
    request: { permissionRequest: { kind: 'hook', toolName: 'check_report', hookMessage: 'Review the fixture', toolArgs: { report: 'example' } } },
  },
]

export function terminalApprovalPane(fixture: Fixture, selected = 1): string {
  return [
    '╭' + '─'.repeat(106) + '╮',
    ...[
      fixture.heading,
      '─'.repeat(104),
      ...fixture.body,
      ...(fixture.question ? [fixture.question] : []),
      ...fixture.choices.map((label, index) => `${selected === index + 1 ? '❯' : ' '} ${index + 1}. ${label}`),
      '↑/↓ to navigate · enter to select · esc to cancel',
    ].map((line) => `│ ${line.padEnd(104)} │`),
    '╰' + '─'.repeat(106) + '╯',
  ].join('\n')
}
