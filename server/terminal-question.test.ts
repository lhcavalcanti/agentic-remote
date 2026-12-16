import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseTerminalUserInput, TmuxTerminalSessionController } from './terminal-session.js'

const terminal = vi.hoisted(() => ({ pane: '', keys: [] as string[] }))

vi.mock('node:child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:child_process')>()
  const { promisify } = await import('node:util')
  const execFile = Object.assign(
    () => { throw new Error('Unexpected callback execFile') },
    {
      [promisify.custom]: async (file: string, args: string[]) => {
        if (file !== 'tmux') throw new Error(`Unexpected process ${file}`)
        if (args[0] === 'capture-pane') return { stdout: terminal.pane, stderr: '' }
        if (args[0] === 'send-keys') terminal.keys.push(args.at(-1)!)
        else if (args[0] !== 'set-buffer' && args[0] !== 'paste-buffer') {
          throw new Error(`Unexpected tmux operation ${args[0]}`)
        }
        return { stdout: '', stderr: '' }
      },
    },
  )
  return { ...actual, execFile }
})

const questionPane = (...rows: string[]) => [
  '╭───────────────────────────────────────────────────────────╮',
  '│ Question',
  '│ Which release channel should we use?',
  ...rows.map((row) => `│ ${row}`),
  '│ ↑/↓ to select · enter to confirm · esc cancel',
  '╰───────────────────────────────────────────────────────────╯',
].join('\n')

function controllerFor(pane: string) {
  terminal.pane = pane
  terminal.keys = []
  const controller = new TmuxTerminalSessionController()
  controller['boundOwner'] = vi.fn(async () => ({ pid: 4242, target: '%1', rootPid: 4242 }))
  return controller
}

afterEach(() => {
  vi.useRealTimers()
})

describe('legacy terminal questions', () => {
  it('keeps wrapped choice labels and recognizes the wrapped Other row', () => {
    const pane = questionPane(
      '❯ 1. Stable releases with a longer',
      '     support window',
      '  2. Other (type your',
      '     answer)',
      '  3. Other package managers',
    )
    expect(parseTerminalUserInput(pane)).toMatchObject({
      choices: ['Stable releases with a longer support window', 'Other package managers'],
      allowFreeform: true,
    })
  })

  it.each([
    ['Preview', false, ['Up', 'Up', 'Up', 'Down', 'Down', 'Enter']],
    ['My channel', true, ['Up', 'Up', 'Up', 'Down', 'Enter']],
  ] as const)('uses the visible row for %s when Other is not last', async (answer, wasFreeform, keys) => {
    vi.useFakeTimers()
    const pane = questionPane('❯ 1. Stable', '  2. Other (type your answer)', '  3. Preview')
    const controller = controllerFor(pane)
    const reply = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, answer, wasFreeform)
    await vi.runAllTimersAsync()
    await expect(reply).resolves.toBe(true)
    expect(terminal.keys).toEqual(keys)
  })

  it('rejects a reply if the same labels have moved around the Other row', async () => {
    const listed = questionPane('❯ 1. Stable', '  2. Preview', '  3. Other (type your answer)')
    const controller = controllerFor(questionPane('❯ 1. Stable', '  2. Other (type your answer)', '  3. Preview'))
    await expect(controller.replyUserInput('synthetic-question', parseTerminalUserInput(listed)!, 'Preview', false))
      .rejects.toThrow('no longer active')
    expect(terminal.keys).toEqual([])
  })

  it('does not present two indistinguishable labels as answerable choices', () => {
    expect(parseTerminalUserInput(questionPane('❯ 1. Stable', '  2. Stable'))).toBeUndefined()
  })
})
