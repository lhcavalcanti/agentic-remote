import { describe, expect, it } from 'vitest'
import { compactDialogReason, isCompactBeforeSwitchDialog } from './terminal-model-switch.js'

const rule = '─'.repeat(80)
const dialog = (used = '170,291') => [
  '╭' + '─'.repeat(78) + '╮',
  '│ Compact conversation before switching?',
  '│ ' + '─'.repeat(76),
  `│ Your conversation is using ~${used} tokens, which exceeds`,
  "│ fixture-configurable's prompt limit of 136,000 tokens.",
  '│',
  '│ ❯ 1. Compact and switch',
  '│   2. Keep current model (Esc)',
  '│',
  '│ ↑/↓ to navigate · enter to select · esc to cancel',
  '╰' + '─'.repeat(78) + '╯',
]
const composer = ['', rule, '❯', rule, ' ~/src/project   fixture-default']

describe('isCompactBeforeSwitchDialog', () => {
  it('recognizes the dialog Copilot is showing', () => {
    expect(isCompactBeforeSwitchDialog(['● Earlier output', '', ...dialog(), ''].join('\n'))).toBe(true)
  })

  it('ignores a dialog already answered, left in the scrollback above the prompt', () => {
    expect(isCompactBeforeSwitchDialog(['● Earlier output', ...dialog(), ...composer].join('\n'))).toBe(false)
  })

  it('ignores the title quoted in the conversation or typed in the prompt', () => {
    expect(isCompactBeforeSwitchDialog([
      '● It asked "Compact conversation before switching?" last time.',
      '', rule, '❯ What does Compact conversation before switching? mean', rule, ' ~/src/project',
    ].join('\n'))).toBe(false)
  })
})

describe('compactDialogReason', () => {
  it('reads the dialog showing, not an earlier one in the scrollback', () => {
    expect(compactDialogReason([...dialog('90,000'), ...composer, ...dialog()].join('\n')))
      .toBe('the conversation (~170k tokens) is over its 136k limit')
  })
})
