// Pane drawings and fake Copilot pieces shared by the real-tmux test files.
// Functions here are embedded into fixture scripts with `toString()`, so they
// must stay self-contained.

// Copilot CLI 1.0.121, 1.0.123 and 1.0.124 draw the same detached 80x24 view
// (scratch path redacted). The third choice is hidden until it is highlighted.
export const clippedFolderTrustPane = [
  ' [Current]  Sessions   Issues   Pull requests   Gists',
  '',
  '                                                                               ┃',
  '╭──────────────────────────────────────────────────────────────────────────────╮',
  '│ Confirm folder trust                                                         │',
  '│ ──────────────────────────────────────────────────────────────────────────── │',
  '│ ╭──────────────────────────────────────────────────────────────────────────╮ │',
  '│ │ /home/user/tmp-trust-858-project                                        │ │',
  '│ ╰──────────────────────────────────────────────────────────────────────────╯ │',
  '│                                                                              │',
  '│ Copilot can read files in this folder and, with your permission, edit them   │',
  '│ or run code and shell commands. It will remember your permissions for the    │',
  '│ rest of this session.                                                        │',
  '│                                                                              │',
  '│ Git commands run in this folder may use configuration from the enclosing     │',
  '│ repository and execute programs configured by that repository.               │',
  '│                                                                              │',
  '│ Do you trust the files in this folder?                                       │',
  '│                                                                              │',
  '│ ❯ 1. Yes                                                                     │',
  '│   2. Yes, and remember this folder for future sessions                       │',
  '│                                                                              │',
  '│ ↑/↓ to navigate · pgup/pgdn to scroll · enter to select · esc to cancel      │',
  '╰──────────────────────────────────────────────────────────────────────────────╯',
].join('\n')

export const scrolledFolderTrustPane = clippedFolderTrustPane.split('\n')
  .filter((_line, index) => index !== 15)
  .map((line, index) => index === 18 ? line.replace('❯', ' ') : line)
  .toSpliced(20, 0, '│ ❯ 3. No (Esc)                                                                │')
  .join('\n')

const mcpOnce = 'Yes'
const mcpDeny = 'No, and tell Copilot what to do differently (Esc)'

// Synthetic panes follow the Copilot CLI 1.0.128 dialog templates, including
// the nested arguments box. The longer menus exercise non-first Yes rows.
export function mcpPermissionPane(
  count = 3,
  selected = 1,
  repo = 'example',
  { tool = 'List branches', server = 'Source Control' } = {},
): string {
  const mcpAlways = `Yes, and don't ask again for tool "${tool}" from "${server}" in this directory`
  const mcpTool = `Yes, and approve tool "${tool}" from server "${server}" for the rest of the running session`
  const mcpServer = `Yes, and approve all tools from server "${server}" for the rest of the running session`
  const choices = count === 3 ? [mcpOnce, mcpAlways, mcpDeny]
    : count === 4 ? [mcpTool, mcpOnce, mcpServer, mcpDeny]
      : [mcpAlways, mcpTool, mcpServer, mcpOnce, mcpDeny]
  return [
    '╭──────────────────────────────────────────╮',
    ...[
      tool,
      '────────────────────────────────────────',
      '╭──────────────────────────────────────╮',
      '│ {',
      `│   "repository": "${repo}"`,
      '│ }',
      '╰──────────────────────────────────────╯',
      'Do you want to use',
      'this tool?',
      ...choices.flatMap((label, index) => {
        const words = label.match(/.{1,36}(?:\s|$)/gu) ?? []
        return words.map((row, part) => part ? `     ${row}` : `${selected === index + 1 ? '❯' : ' '} ${index + 1}. ${row}`)
      }),
      '↑/↓ to navigate · enter to select',
      '· esc to cancel',
    ].map((line) => `│ ${line.padEnd(40)} │`),
    '╰──────────────────────────────────────────╯',
  ].join('\n')
}

export function readyComposer(text = '', working = false): string {
  return [
    '╻▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄',
    `┃ ${text}`,
    '╹▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀',
    working ? ' ◉ Working · esc interrupt' : ' / commands',
  ].join('\n')
}

/** Source for a fixture script's atomic `writeReceipt(value)`. */
export function fixtureReceiptWriter(filename: string): string {
  return `
import { renameSync, writeFileSync } from 'node:fs'
const receiptPath = ${JSON.stringify(filename)}
const writeReceipt = (value) => {
  writeFileSync(receiptPath + '.tmp', JSON.stringify(value))
  renameSync(receiptPath + '.tmp', receiptPath)
}
`
}
