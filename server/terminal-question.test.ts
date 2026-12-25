import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseTerminalUserInput, TmuxTerminalSessionController } from './terminal-session.js'

const terminal = vi.hoisted(() => ({
  pane: '', afterNavigation: '', keys: [] as string[], pastes: 0, loaded: [] as string[], refuseLoad: false,
  buffers: [] as string[], deleted: [] as string[], refusePaste: false,
  // What the pane shows once a load has finished, if it changed meanwhile.
  paneAfterLoad: '',
}))

vi.mock('node:child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:child_process')>()
  const { promisify } = await import('node:util')
  const { Writable } = await import('node:stream')
  const execFile = Object.assign(
    () => { throw new Error('Unexpected callback execFile') },
    {
      [promisify.custom]: (file: string, args: string[]) => {
        let text = ''
        let finished!: () => void
        const ended = new Promise<void>((resolve) => { finished = resolve })
        const stdin = new Writable({
          write(chunk, _encoding, callback) { text += chunk; callback() },
          final(callback) { finished(); callback() },
        })
        return Object.assign(run(file, args, async () => { await ended; return text }), { child: { stdin } })
      },
    },
  )
  async function run(file: string, args: string[], input: () => Promise<string>) {
    if (file !== 'tmux') throw new Error(`Unexpected process ${file}`)
    if (args[0] === 'capture-pane') {
      return { stdout: terminal.keys.length && terminal.afterNavigation || terminal.pane, stderr: '' }
    }
    if (args[0] === 'send-keys') terminal.keys.push(args.at(-1)!)
    else if (args[0] === 'paste-buffer') {
      if (terminal.refusePaste) throw new Error('Command failed: tmux paste-buffer')
      terminal.pastes += 1
    } else if (args[0] === 'load-buffer' && args.at(-1) === '-') {
      terminal.loaded.push(await input())
      terminal.buffers.push(args[args.indexOf('-b') + 1]!)
      if (terminal.paneAfterLoad) terminal.pane = terminal.paneAfterLoad
      if (terminal.refuseLoad) throw new Error(`Command failed: tmux ${args.join(' ')}`)
    } else if (args[0] === 'delete-buffer') {
      terminal.deleted.push(args[args.indexOf('-b') + 1]!)
    } else {
      throw new Error(`Unexpected tmux operation ${args[0]}`)
    }
    return { stdout: '', stderr: '' }
  }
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

function controllerFor(pane: string, afterNavigation = '') {
  terminal.pane = pane
  terminal.afterNavigation = afterNavigation
  terminal.keys = []
  terminal.pastes = 0
  terminal.loaded = []
  terminal.refuseLoad = false
  terminal.buffers = []
  terminal.deleted = []
  terminal.refusePaste = false
  terminal.paneAfterLoad = ''
  const controller = new TmuxTerminalSessionController()
  controller['boundOwner'] = vi.fn(async () => ({ pid: 4242, target: '%1', rootPid: 4242 }))
  controller['boundTarget'] = vi.fn(async () => '%1')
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
      choices: ['Stable releases with a longer\nsupport window', 'Other package managers'],
      allowFreeform: true,
    })
  })

  it.each([
    ['Preview', false, ['Up', 'Up', 'Up', 'Down', 'Down', 'Enter']],
    ['My channel', true, ['Up', 'Up', 'Up', 'Down', 'Enter']],
  ] as const)('uses the visible row for %s when Other is not last', async (answer, wasFreeform, keys) => {
    vi.useFakeTimers()
    const pane = questionPane('❯ 1. Stable', '  2. Other (type your answer)', '  3. Preview')
    const editor = questionPane('❯ Type your answer...')
      .replace('↑/↓ to select · enter to confirm · esc cancel', 'enter to submit · esc cancel')
    const preview = questionPane('  1. Stable', '  2. Other (type your answer)', '❯ 3. Preview')
    const controller = controllerFor(pane, wasFreeform ? editor : preview)
    const reply = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, answer, wasFreeform)
    await vi.runAllTimersAsync()
    await expect(reply).resolves.toBe(true)
    expect(terminal.keys).toEqual(keys)
    expect(terminal.pastes).toBe(wasFreeform ? 1 : 0)
    expect(terminal.loaded).toEqual(wasFreeform ? [answer] : [])
    // paste-buffer -d already deleted it, so nothing delays Enter.
    expect(terminal.deleted).toEqual([])
  })

  it('presses nothing when another question with the same title replaces the choices during the load', async () => {
    vi.useFakeTimers()
    const pane = questionPane('❯ 1. Stable', '  2. Other (type your answer)', '  3. Preview')
    const editor = questionPane('❯ Type your answer...')
      .replace('↑/↓ to select · enter to confirm · esc cancel', 'enter to submit · esc cancel')
    const controller = controllerFor(pane, editor)
    terminal.paneAfterLoad = questionPane('❯ 1. Stable', '  2. Nightly', '  3. Other (type your answer)')
    const reply = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, 'My channel', true)
      .then(() => undefined, (error: unknown) => error)
    await vi.runAllTimersAsync()
    expect(await reply).toMatchObject({
      message: 'The terminal text field could not be verified. Answer in the terminal.',
    })
    expect(terminal.keys).toEqual([])
    expect(terminal.pastes).toBe(0)
    expect(terminal.buffers).toHaveLength(1)
    expect(terminal.deleted).toEqual(terminal.buffers)
  })

  it('refuses a free-text answer tmux will not load with a fixed error, leaving the question as it was for a retry', async () => {
    vi.useFakeTimers()
    const pane = questionPane('❯ 1. Stable', '  2. Other (type your answer)', '  3. Preview')
    const editor = questionPane('❯ Type your answer...')
      .replace('↑/↓ to select · enter to confirm · esc cancel', 'enter to submit · esc cancel')
    const controller = controllerFor(pane, editor)
    terminal.refuseLoad = true
    const secret = 'Confidential channel name'
    const reply = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, secret, true)
      .then(() => undefined, (error: unknown) => error)
    await vi.runAllTimersAsync()
    const error = await reply
    expect(error).toMatchObject({ statusCode: 422, uncertainDelivery: false })
    expect(error instanceof Error && `${error.message}\n${error.stack}`).not.toContain('Confidential')
    expect(terminal.loaded).toEqual([secret])
    expect(terminal.pastes).toBe(0)
    // Refused before the first key: the choices are still showing.
    expect(terminal.keys).toEqual([])
    expect(terminal.deleted).toEqual(terminal.buffers)

    terminal.refuseLoad = false
    const retry = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, 'Short channel', true)
    await vi.runAllTimersAsync()
    await expect(retry).resolves.toBe(true)
    expect(terminal.keys).toEqual(['Up', 'Up', 'Up', 'Down', 'Enter'])
    expect(terminal.pastes).toBe(1)
  })

  it('deletes a free-text answer\'s buffer from tmux when the paste fails, submitting nothing', async () => {
    vi.useFakeTimers()
    const pane = questionPane('❯ 1. Stable', '  2. Other (type your answer)', '  3. Preview')
    const editor = questionPane('❯ Type your answer...')
      .replace('↑/↓ to select · enter to confirm · esc cancel', 'enter to submit · esc cancel')
    const controller = controllerFor(pane, editor)
    terminal.refusePaste = true
    const reply = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, 'Private channel', true)
      .then(() => undefined, (error: unknown) => error)
    await vi.runAllTimersAsync()
    expect(await reply).toMatchObject({ message: 'Command failed: tmux paste-buffer' })
    expect(terminal.buffers).toHaveLength(1)
    expect(terminal.deleted).toEqual(terminal.buffers)
    expect(terminal.keys).not.toContain('Enter')
  })

  it('distinguishes numbers, placeholders and control-like words inside wrapped choices', () => {
    const pane = questionPane(
      '❯ 1. Read section',
      '     2. on the checklist',
      '     type your answer',
      '     confirm the Enter description',
      '  2. Continue',
    ).replace('enter to confirm · esc cancel', 'enter to confirm\n│ · esc cancel')
    expect(parseTerminalUserInput(pane)).toMatchObject({
      choices: ['Read section\n2. on the checklist\ntype your answer\nconfirm the Enter description', 'Continue'],
      allowFreeform: false,
    })
  })

  it.each(['', ' ', '  '])('preserves canonical choice spacing (%j) through a terminal resize', (separator) => {
    const first = '/' + 'a'.repeat(23)
    const label = `${first}${separator}other-half`
    const source = { requestId: 'native-log-question', question: 'Which file?', choices: [label, 'Skip'], allowFreeform: false }
    const pane = [
      '╭' + '─'.repeat(30) + '╮',
      '│ Question',
      '│ Which file?',
      '│ ❯ 1. ' + first + '│',
      '│      other-half',
      '│   2. Skip',
      '│ ↑/↓ select · enter confirm',
      '╰' + '─'.repeat(30) + '╯',
    ].join('\n')
    const wide = [
      '╭' + '─'.repeat(60) + '╮', '│ Question', '│ Which file?', `│ ❯ 1. ${label}`,
      '│   2. Skip', '│ ↑/↓ select · enter confirm', '╰' + '─'.repeat(60) + '╯',
    ].join('\n')
    expect(parseTerminalUserInput(pane, source)?.choices).toEqual([label, 'Skip'])
    expect(parseTerminalUserInput(wide, source)?.requestId).toBe(parseTerminalUserInput(pane, source)?.requestId)
    expect(parseTerminalUserInput(pane)?.choices[0]).toBe(`${first}\nother-half`)
    expect(parseTerminalUserInput(wide)?.requestId).not.toBe(parseTerminalUserInput(pane)?.requestId)
    expect(parseTerminalUserInput(pane, { ...source, choices: ['Another file', 'Skip'] })?.choices[0])
      .toBe(`${first}\nother-half`)
  })

  it('shows a question starting with Enter instead of treating it as a footer', () => {
    const pane = questionPane('❯ 1. Stable', '  2. Preview')
      .replace('Which release channel should we use?', 'Enter the release channel, then confirm.')
    expect(parseTerminalUserInput(pane)).toMatchObject({
      question: 'Enter the release channel, then confirm.', choices: ['Stable', 'Preview'],
    })
  })

  it('uses the logged label when wide glyphs make the painted columns differ from string length', () => {
    const wide = '界'.repeat(12)
    const pane = questionPane(`❯ 1. ${wide}`, '     id', '  2. Skip')
    const source = {
      requestId: 'native-wide-question', question: 'Which release channel should we use?',
      choices: [`${wide}id`, 'Skip'], allowFreeform: false,
    }
    expect(parseTerminalUserInput(pane, source)?.choices).toEqual(source.choices)
  })

  it('does not identify a choice if its wrapped rows fit two canonical labels', () => {
    const pane = questionPane('❯ 1. draft', '     File more', '  2. draftFi', '     le more')
      .replace(/─+/gu, '─'.repeat(14))
    const source = {
      requestId: 'native-ambiguous-question', question: 'Which release channel should we use?',
      choices: ['draft File more', 'draftFile more'], allowFreeform: false,
    }
    expect(parseTerminalUserInput(pane, source)).toBeUndefined()
  })

  it('answers an unchanged pane-only card when its matching log arrives before the reply', async () => {
    vi.useFakeTimers()
    const pane = questionPane('❯ 1. Stable', '  2. Preview')
    const controller = controllerFor(pane, questionPane('  1. Stable', '❯ 2. Preview'))
    const card = (await controller.pendingUserInput('synthetic-question'))!
    const source = { ...card, requestId: 'native-later-log' }
    expect(await controller.pendingUserInput('synthetic-question', source, card.requestId)).toEqual(card)
    const attempted = controller.replyUserInput('synthetic-question', card, 'Preview', false, source)
      .catch((error: unknown) => error)
    await vi.runAllTimersAsync()
    expect(await attempted).toBe(true)
    expect(terminal.keys).toContain('Enter')
  })

  it('updates the pane-only card when the log proves Other is a fixed choice', async () => {
    vi.useFakeTimers()
    const literal = 'Other (type your answer)'
    const pane = questionPane('❯ 1. Stable', `  2. ${literal}`)
    const controller = controllerFor(pane, questionPane('  1. Stable', `❯ 2. ${literal}`))
    const card = (await controller.pendingUserInput('synthetic-question'))!
    expect(card).toMatchObject({ choices: ['Stable'], allowFreeform: true })
    const source = {
      ...card, requestId: 'native-fixed-options', choices: ['Stable', literal], allowFreeform: false,
    }
    expect(await controller.pendingUserInput('synthetic-question', source, card.requestId, card.requestId))
      .toEqual(card)
    const updated = (await controller.pendingUserInput('synthetic-question', source, card.requestId))!
    expect(updated).toMatchObject({ choices: ['Stable', literal], allowFreeform: false })
    expect(updated.requestId).not.toBe(card.requestId)
    const attempted = controller.replyUserInput('synthetic-question', updated, literal, false, source)
      .catch((error: unknown) => error)
    await vi.runAllTimersAsync()
    expect(await attempted).toBe(true)
    expect(terminal.pastes).toBe(0)
    expect(terminal.keys).toContain('Enter')
  })

  it('does not paste text when a replacement question differs only in internal spacing', async () => {
    vi.useFakeTimers()
    const question = 'Which release channel should we use?'
    const pane = questionPane('❯ 1. Stable', '  2. Other (type your answer)').replace(question, 'Describe release  candidate')
    const editor = questionPane('❯ Type your answer...').replace(question, 'Describe release candidate')
      .replace('↑/↓ to select · enter to confirm · esc cancel', 'enter to submit · esc cancel')
    const controller = controllerFor(pane, editor)
    const attempted = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, 'Custom', true)
      .catch((error: unknown) => error)
    await vi.runAllTimersAsync()
    expect(await attempted).toMatchObject({ message: expect.stringMatching(/answer in the terminal/i) })
    expect(terminal.pastes).toBe(0)
    expect(terminal.keys).not.toContain('Enter')
  })

  it('does not paste or submit text if a lookalike Other row never becomes a native text field', async () => {
    vi.useFakeTimers()
    const pane = questionPane('❯ 1. Stable', '  2. Other (type your', '     answer)')
    const controller = controllerFor(pane, pane.replace('❯ 1.', '  1.').replace('  2.', '❯ 2.'))
    const attempted = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, 'Custom', true)
      .catch((error: unknown) => error)
    await vi.runAllTimersAsync()
    expect(await attempted).toMatchObject({ message: expect.stringMatching(/answer in the terminal/i) })
    expect(terminal.pastes).toBe(0)
    expect(terminal.keys).not.toContain('Enter')
    // The answer was loaded before the keys; nothing of it stays in tmux.
    expect(terminal.deleted).toEqual(terminal.buffers)
  })

  it('does not submit if navigation leaves a different choice highlighted', async () => {
    vi.useFakeTimers()
    const pane = questionPane('❯ 1. Stable', '  2. Preview')
    const controller = controllerFor(pane)
    const attempted = controller.replyUserInput('synthetic-question', parseTerminalUserInput(pane)!, 'Preview', false)
      .catch((error: unknown) => error)
    await vi.runAllTimersAsync()
    expect(await attempted).toMatchObject({ message: expect.stringMatching(/answer in the terminal/i) })
    expect(terminal.keys).not.toContain('Enter')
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

  it('does not show indistinguishable buttons when the browser collapses a wrap to a space', () => {
    expect(parseTerminalUserInput(questionPane('❯ 1. Stable channel', '  2. Stable', '     channel')))
      .toBeUndefined()
  })

  it('still dismisses a native question whose labels cannot safely be answered from a card', async () => {
    const pane = questionPane('❯ 1. Stable', '  2. Stable').replace(' · esc cancel', '')
    const controller = controllerFor(pane)
    await controller.cancel('synthetic-question')
    expect(terminal.keys).toEqual(['Escape'])
  })
})
