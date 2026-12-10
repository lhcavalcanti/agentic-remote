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
