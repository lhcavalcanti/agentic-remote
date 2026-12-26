import { Writable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { composerTookPaste, confirmationLine, queuedSubmitKey, TmuxTerminalSessionController, typedText } from './terminal-session.js'

const processAdapter = vi.hoisted(() => ({ run: vi.fn() }))
vi.mock('node:child_process', () => {
  const execFile = vi.fn()
  Object.defineProperty(execFile, Symbol.for('nodejs.util.promisify.custom'), { value: processAdapter.run })
  return { execFile }
})

// A promisified execFile also hands back its child, whose stdin load-buffer reads.
function withStdin(run: (args: string[], input: () => Promise<string>) => Promise<unknown>) {
  return (file: string, args: string[]) => {
    let text = ''
    let finished!: () => void
    const ended = new Promise<void>((resolve) => { finished = resolve })
    const stdin = new Writable({
      write(chunk, _encoding, callback) { text += chunk; callback() },
      final(callback) { finished(); callback() },
    })
    return Object.assign(run([file, ...args], async () => { await ended; return text }), { child: { stdin } })
  }
}

const text = 'Keep possible native input'
const composer = (draft = '') => `╻▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄\n┃ ${draft}\n╹▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀\n / commands\n`
// Messages that quote Copilot's paste placeholders, drawn whole or scrolled
// to their end: over 800 characters with the legacy form, and over ten lines
// with the current one.
const quotesLegacy = `Synthetic note: the older CLI drew [Pasted text #N +L lines] for a long paste. ${'filler words '.repeat(60)}It ended as [Pasted text #2 +40 lines] there.`
const quotesCurrent = [
  ...Array.from({ length: 10 }, (_, index) => `Synthetic line ${index + 1}`),
  'It drew [Paste #3 - 12 lines] in place of a long paste, the note said',
  'Synthetic line 12',
].join('\n')
// Over ten lines, quoting the marker Copilot draws for it, and one that
// quotes a marker with another line count.
const quotesOwnMarker = [...Array.from({ length: 11 }, (_, index) => `Synthetic line ${index + 1}`), 'It drew [Paste #1 - 12 lines]'].join('\n')
const quotesOtherMarker = quotesOwnMarker.replace('12 lines]', '9 lines]')
const drawnWhole = (content: string) => content.split('\n').join('\n┃ ')
const drawnScrolled = (content: string) => content.includes('\n')
  ? content.split('\n').slice(-3).join('\n┃ ')
  : content.slice(-100)

afterEach(() => {
  vi.restoreAllMocks()
  processAdapter.run.mockReset()
})

describe('Native send effect classification', () => {
  it.each([
    { failureAt: 'preflight capture', uncertain: false },
    { failureAt: 'load-buffer', uncertain: false },
    { failureAt: 'paste spawn', uncertain: false },
    { failureAt: 'paste acknowledgement', uncertain: true },
    { failureAt: 'post-paste capture', uncertain: true },
    { failureAt: 'post-paste capture spawn', uncertain: true },
    { failureAt: 'Enter acknowledgement', uncertain: true },
    // Putting flow control back is best effort: the key was already sent.
    { failureAt: 'terminal settings restoration', uncertain: false },
  ])('classifies $failureAt without inventing confirmed delivery', async ({ failureAt, uncertain }) => {
    const controller = new TmuxTerminalSessionController()
    const owner = { pid: 1234, target: '%owned', rootPid: 1234 }
    vi.spyOn(controller as unknown as {
      owner(id: string): Promise<typeof owner>
    }, 'owner').mockResolvedValue(owner)
    controller['inputReadySessions'].set('owned', owner)
    let pasted = false
    let submits = 0
    const failure = Object.assign(new Error(`Synthetic ${failureAt} failure`),
      ['paste spawn', 'post-paste capture spawn'].includes(failureAt)
        ? { code: 'ENOENT', syscall: 'spawn tmux' } : { code: 73 })
    const output = (stdout = '') => ({ stdout, stderr: '' })
    let loaded = ''
    // Named buffers tmux holds. A failed load may still have stored the text.
    const stored = new Set<string>()
    const loadedBuffers: string[] = []
    const deleted: string[] = []
    const bufferOf = (args: string[]) => args[args.indexOf('-b') + 1]!
    processAdapter.run.mockImplementation(withStdin(async ([file, ...args], input) => {
      if (file === 'stty') {
        if (args.includes('-a')) return output('ixon')
        if (args.at(-1) === 'ixon' && failureAt === 'terminal settings restoration') throw failure
        return output()
      }
      expect(file).toBe('tmux')
      if (args[0] === 'capture-pane') {
        if ((!pasted && failureAt === 'preflight capture') ||
            (pasted && ['post-paste capture', 'post-paste capture spawn'].includes(failureAt))) throw failure
        return output(composer(pasted ? text : ''))
      }
      if (args[0] === 'load-buffer') {
        expect(args.slice(-1)).toEqual(['-'])
        loaded = await input()
        stored.add(bufferOf(args))
        loadedBuffers.push(bufferOf(args))
        if (failureAt === 'load-buffer') throw failure
        return output()
      }
      if (args[0] === 'delete-buffer') {
        deleted.push(bufferOf(args))
        stored.delete(bufferOf(args))
        return output()
      }
      if (args[0] === 'paste-buffer') {
        if (failureAt === 'paste spawn') throw failure
        pasted = true
        expect(args).toContain('-d')
        stored.delete(bufferOf(args))
        if (failureAt === 'paste acknowledgement') throw failure
        return output()
      }
      if (args[0] === 'display-message') return output('/dev/pts/synthetic')
      if (args[0] === 'send-keys') {
        submits += 1
        if (failureAt === 'Enter acknowledgement') throw failure
        return output()
      }
      throw new Error(`Unexpected native operation: ${file} ${args.join(' ')}`)
    }))
    const result = await controller.send('owned', text, failureAt === 'terminal settings restoration')
      .then((value) => ({ value }), (error: unknown) => ({ error }))
    expect(loaded).toBe(failureAt === 'preflight capture' ? '' : text)
    const sentAnyway = failureAt === 'terminal settings restoration'
    if (sentAnyway) {
      expect(result).toEqual({ value: true })
    } else if (uncertain) {
      expect(result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: true, cause: failure } })
    } else if (failureAt === 'load-buffer') {
      // tmux's own error names the command, so it is not passed on.
      expect(result).toMatchObject({ error: { statusCode: 422, uncertainDelivery: false } })
      expect(result).not.toHaveProperty('error.cause')
    } else {
      expect(result).toEqual({ error: failure })
    }
    expect(pasted).toBe(uncertain || sentAnyway)
    expect(submits).toBe(['Enter acknowledgement', 'terminal settings restoration'].includes(failureAt) ? 1 : 0)
    expect(controller.sending('owned')).toBe(false)
    expect([...stored]).toEqual([])
    // Whether the paste happened is unknown until tmux acknowledges it, so
    // only an acknowledged paste skips the delete; -d removed that buffer.
    const acknowledged = pasted && failureAt !== 'paste acknowledgement'
    expect(deleted).toEqual(acknowledged ? [] : loadedBuffers)
  })

  it('returns false without effects when the owner is gone before sending', async () => {
    const controller = new TmuxTerminalSessionController()
    vi.spyOn(controller as unknown as {
      owner(id: string): Promise<{ pid: number; target: string } | undefined>
    }, 'owner')
      .mockResolvedValue(undefined)
    await expect(controller.send('missing', text, false)).resolves.toBe(false)
    expect(processAdapter.run).not.toHaveBeenCalled()
    expect(controller.sending('missing')).toBe(false)
  })
})

// Two readings confirm the paste; the third is the last one before the key.
// With `restoreFails`, putting flow control back on fails.
let restoreFails = false
async function submitQueued(
  content: string,
  last: (content: string, reading: number) => string,
  shown = (content: string) => composer(content),
  ownerAfterFlowControl?: { pid: number; target: string; rootPid: number },
  shellEvidence?: () => Promise<{ turnOver: boolean; shellsRunning: boolean }>,
  before = composer(''),
) {
  const controller = new TmuxTerminalSessionController()
  const owner = { pid: 1234, target: '%owned', rootPid: 1234 }
  vi.spyOn(controller as unknown as {
    owner(id: string): Promise<typeof owner>
  }, 'owner').mockImplementation(async () =>
    ownerAfterFlowControl && stty.includes('-ixon') ? ownerAfterFlowControl : owner)
  controller['inputReadySessions'].set('owned', owner)
  let pasted = false
  let readsAfterPaste = 0
  let lastReadWithoutFlowControl: boolean | undefined
  const keys: string[][] = []
  const stty: string[] = []
  const loaded: string[] = []
  const output = (stdout = '') => ({ stdout, stderr: '' })
  processAdapter.run.mockImplementation(withStdin(async ([file, ...args], input) => {
    if (file === 'stty') {
      stty.push(args.at(-1)!)
      if (restoreFails && args.at(-1) === 'ixon') throw new Error('Synthetic stty failure')
      return output(args.includes('-a') ? 'ixon' : '')
    }
    if (args[0] === 'capture-pane') {
      if (!pasted) return output(before)
      readsAfterPaste += 1
      if (readsAfterPaste > 2) lastReadWithoutFlowControl = stty.at(-1) === '-ixon'
      return output(readsAfterPaste <= 2 ? shown(content) : last(content, readsAfterPaste - 2))
    }
    if (args[0] === 'load-buffer') {
      loaded.push(await input())
      return output()
    }
    if (args[0] === 'delete-buffer') return output()
    if (args[0] === 'paste-buffer') {
      pasted = true
      return output()
    }
    if (args[0] === 'display-message') return output('/dev/pts/synthetic')
    if (args[0] === 'send-keys') {
      keys.push(args.slice(3))
      return output()
    }
    throw new Error(`Unexpected native operation: ${file} ${args.join(' ')}`)
  }))
  const queueDelivery = { shellEvidence: shellEvidence ?? (async () => ({ turnOver: false, shellsRunning: false })) }
  const submitted: string[] = []
  const onSubmitted = (_working: boolean | undefined, key: string) => { submitted.push(key) }
  const result = await controller.sendWhenIdle('owned', content, { queueDelivery, onSubmitted })
    .then((value) => ({ value }), (error: unknown) => ({ error }))
  return { result, keys, stty, readsAfterPaste, pasted, lastReadWithoutFlowControl, submitted, loaded }
}

describe('The last reading before a queued message is submitted', () => {
  const question = [
    '╭────────────────────────────────────────╮',
    ...['Question', 'Describe your deployment plan.', '', '❯ Type your answer...', '', 'enter to submit · esc to cancel']
      .map((row) => `│ ${row.padEnd(39)}│`),
    '╰────────────────────────────────────────╯',
  ].join('\n')
  const footer = (draft: string, row: string) => composer(draft).replace(' / commands', row)

  // The reading and its plumbing, once each: Ctrl+Q with flow control off
  // around it, nothing pressed when the reading refuses, Enter beside shells.
  it('presses Ctrl+Q once at an idle prompt, with flow control off around it', async () => {
    const sent = await submitQueued(text, (content) => composer(content))
    expect(sent.result).toEqual({ value: true })
    expect(sent.readsAfterPaste).toBe(3)
    expect(sent.keys).toEqual([['-H', '11']])
    expect(sent.stty).toEqual(['-a', '-ixon', 'ixon'])
    expect(sent.submitted).toEqual(['queue'])
  })

  it('reports a sent key as sent when putting flow control back fails', async () => {
    restoreFails = true
    try {
      const sent = await submitQueued(text, (content) => composer(content))
      expect(sent.result).toEqual({ value: true })
      expect(sent.keys).toEqual([['-H', '11']])
      expect(sent.submitted).toEqual(['queue'])
    } finally {
      restoreFails = false
    }
  })

  it('takes the last reading after flow control is off, and restores it', async () => {
    const sent = await submitQueued(text, (content) => composer(content))
    expect(sent.lastReadWithoutFlowControl).toBe(true)
    expect(sent.stty).toEqual(['-a', '-ixon', 'ixon'])
  })

  it('presses nothing, and says so, when the last reading refuses ten times more', async () => {
    let logReads = 0
    const sent = await submitQueued(text, () => question, undefined, undefined,
      async () => { logReads += 1; return { turnOver: false, shellsRunning: false } })
    expect(sent.result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: true } })
    expect([sent.readsAfterPaste - 2, logReads]).toEqual([11, 11])
    expect(sent.keys).toEqual([])
    expect(sent.stty).toEqual(['-a', '-ixon', 'ixon'])
  })

  it('reads the log and the pane again past a blank repaint, and then presses Ctrl+Q', async () => {
    let logReads = 0
    const sent = await submitQueued(text, (content, reading) => reading === 1 ? '' : composer(content), undefined, undefined,
      async () => { logReads += 1; return { turnOver: false, shellsRunning: false } })
    expect(sent.result).toEqual({ value: true })
    expect([sent.readsAfterPaste - 2, logReads]).toEqual([2, 2])
    expect(sent.keys).toEqual([['-H', '11']])
    expect(sent.stty).toEqual(['-a', '-ixon', 'ixon'])
  })

  it('presses Enter when the log and the pane show only background shells running', async () => {
    const sent = await submitQueued(text, (content) => footer(content, ' ● Waiting for background shells ctrl+c interrupt'),
      undefined, undefined, async () => ({ turnOver: true, shellsRunning: true }))
    expect(sent.result).toEqual({ value: true })
    expect(sent.keys).toEqual([['Enter']])
    expect(sent.stty).toEqual(['-a', '-ixon', 'ixon'])
    expect(sent.submitted).toEqual(['Enter'])
  })

  it.each([
    ['still over', true, [['Enter']], 'Enter'],
    ['a new turn', false, [['-H', '11']], 'queue'],
  ])('reads the log again after a busy row cut to its key, and finds the turn %s', async (_, stillOver, keys, key) => {
    let logReads = 0
    const sent = await submitQueued(text, (content) => footer(content, '  ctrl+c interrupt'), undefined, undefined,
      async () => {
        logReads += 1
        return { turnOver: logReads === 1 || stillOver, shellsRunning: true }
      })
    expect(sent.result).toEqual({ value: true })
    expect(logReads).toBe(2)
    expect(sent.keys).toEqual(keys)
    expect(sent.submitted).toEqual([key])
  })

  it('presses nothing when a dialog opens while the log is read again for Enter', async () => {
    let logReads = 0
    const shells = (content: string) => footer(content, ' ● Waiting for background shells ctrl+c interrupt')
    const sent = await submitQueued(text, (content) => logReads >= 2 ? question : shells(content), undefined, undefined,
      async () => { logReads += 1; return { turnOver: true, shellsRunning: true } })
    expect(sent.result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: true } })
    expect(sent.keys).toEqual([])
  })

  it('types a CRLF message with one break per line, so its collapse marker counts its lines', async () => {
    const lines = Array.from({ length: 12 }, (_, index) => `Synthetic line ${index + 1}`)
    const marker = () => composer('[Paste #1 - 12 lines]')
    const sent = await submitQueued(lines.join('\r\n'), marker, marker)
    expect(sent.loaded).toEqual([lines.join('\n')])
    expect(sent.result).toEqual({ value: true })
    expect(sent.keys).toEqual([['-H', '11']])
  })

  it.each([
    ['a carriage return', '\r'],
    ['NEL', '\u0085'],
    ['a line separator', '\u2028'],
    ['a paragraph separator', '\u2029'],
  ])('types %s as one line feed', (_, separator) => {
    expect(typedText(`Synthetic first${separator}Synthetic second\r\n`)).toBe('Synthetic first\nSynthetic second\n')
  })

  it('confirms a message on its last line that draws anything', async () => {
    const content = 'Synthetic first line\n\u001b[0m'
    expect(confirmationLine(content)).toBe('Synthetic first line')
    const sent = await submitQueued(content, () => composer('Synthetic first line'), () => composer('Synthetic first line'))
    expect(sent.result).toEqual({ value: true })
    expect(sent.keys).toEqual([['-H', '11']])
  })

  it.each([
    ['legacy', quotesLegacy],
    ['current', quotesCurrent],
  ])('confirms and queues a message quoting the %s placeholder', async (_, content) => {
    const sent = await submitQueued(content, (pasted) => composer(drawnScrolled(pasted)), (pasted) => composer(drawnScrolled(pasted)))
    expect(sent.result).toEqual({ value: true })
    expect(sent.keys).toEqual([['-H', '11']])
  })

  it('refuses the paste up front, quietly, when a picker\'s hint is below the prompt', async () => {
    const sent = await submitQueued(text, (content) => composer(content), undefined, undefined, undefined,
      footer('', ' ↑/↓ to select · enter to confirm'))
    expect(sent.result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: false, reasonCode: 'terminal-not-ready.queue' } })
    expect(sent.pasted).toBe(false)
    expect(sent.keys).toEqual([])
  })

  it('checks the owner once flow control is off, right before the key', async () => {
    const sent = await submitQueued(text, (content) => composer(content), undefined,
      { pid: 4321, target: '%owned', rootPid: 4321 })
    expect(sent.result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: true } })
    expect(sent.keys).toEqual([])
    expect(sent.stty).toEqual(['-a', '-ixon', 'ixon'])
  })
})

// Every case of the last reading, from all review rounds: the pane, the event
// log read before it, and what was pasted, to the key or to nothing pressed.
describe('queuedSubmitKey', () => {
  const footer = (draft: string, row: string) => composer(draft).replace(' / commands', row)
  // Copilot 1.0.129's composer: a marker, rules above and below, the footer.
  const marked = (draft: string, row: string) =>
    [' /work/project                                      Session: 0 AIC used', '─'.repeat(60), `❯ ${draft}`, '─'.repeat(60), row].join('\n')
  const question = [
    '╭────────────────────────────────────────╮',
    ...['Question', 'Describe your deployment plan.', '', '❯ Type your answer...', '', 'enter to submit · esc to cancel']
      .map((row) => `│ ${row.padEnd(39)}│`),
    '╰────────────────────────────────────────╯',
  ].join('\n')
  const lines = Array.from({ length: 12 }, (_, index) => `Synthetic line ${index + 1}`).join('\n')
  const scrolled = ['First synthetic line', 'Second synthetic line', 'Third synthetic line'].join('\n')
  const signed = ['Raise the synthetic limit by +100', 'Then rerun the synthetic check'].join('\n')
  const joined = `${lines}\nSynthetic final line of the queued check with 👩\u200d💻 at its end`
  const twoJoined = `${lines}\nSynthetic final line of the queued check with 👩\u200d💻 and 👨\u200d🚀 at its end`
  // Two joiners on different lines; its whole drawing without the first.
  const apart = `${lines}\nSynthetic 👩\u200d💻 line\nSynthetic final line of the queued check with 👨\u200d🚀 at its end`
  // Its tail, as a terminal that dropped the first of its two joiners drew it.
  const oneOfTwo = twoJoined.split('\n').slice(-2).map((line) => line.replace('👩\u200d💻', '👩💻'))
  const tail = scrolled.split('\n').slice(-2).join('\n┃ ')
  const shells = { turnOver: true, shellsRunning: true }
  const agentsRow = ' Autopilot · Allow All · ◉ Waiting for background agents ctrl+c clear input · ctrl+q enqueue'
  const idleDraftRow = ' Autopilot · Allow All ·  ctrl+c clear   Claude Opus 5.6 · Extra High · 1M con…'
  const shellsRow = ' ● Waiting for background shells ctrl+c interrupt'
  const unfooted = (draft: string) => composer(draft).replace(' / commands\n', '')
  // The older rounded composer, with a right side.
  const rounded = (draft: string) =>
    [`╭${'─'.repeat(40)}╮`, `│ ❯ ${draft.padEnd(37)}│`, `╰${'─'.repeat(40)}╯`, ' / commands'].join('\n')
  const legacy = Array.from({ length: 32 }, (_, index) => `Synthetic legacy line ${index + 1} ${'x'.repeat(20)}`).join('\n')

  // Pane, event log, paste, key, and the prompt as the paste's confirmation
  // drew it, without whitespace.
  type Row = [
    string,
    string,
    Parameters<typeof queuedSubmitKey>[1],
    string,
    ReturnType<typeof queuedSubmitKey>,
    string?,
  ]
  const seen = (drawn: string) => drawn.replace(/\s+/gu, '')
  const marker12 = seen('[Paste #1 - 12 lines]')
  it.each<Row>([
    // Live prompts: Ctrl+Q sends at once when idle and waits behind a turn.
    ['an idle prompt', composer(text), undefined, text, 'queue'],
    ['a turn started since the paste', footer(text, ' ◉ Working ctrl+c interrupt'), undefined, text, 'queue'],
    ['the busy row cut beside the paste', footer(text, '  ctrl+c interrupt · ctrl+q enqueue'), undefined, text, 'queue'],
    ['a queued command', composer('/compact'), undefined, '/compact', 'queue'],
    ['tabs and emoji drawn as spaces', composer('Ship  it 🚀 today ✅'), undefined, 'Ship\tit 🚀 today ✅', 'queue'],
    ['a long paste scrolled in the prompt', composer(tail), undefined, scrolled, 'queue'],
    ['its placeholder with the paste\'s line count', composer('[Paste #1 - 12 lines]'), undefined, lines, 'queue', marker12],
    ['the legacy placeholder with the paste\'s line count', composer('[Pasted text #1 +32 lines]'), undefined, legacy, 'queue', seen('[Pasted text #1 +32 lines]')],
    // The same rule as the reading before the paste: a stricter one would
    // leave a typed message unsent.
    ['a prompt drawn without a footer', unfooted(text), undefined, text, 'queue'],
    // Placeholders the message itself quotes are its text, not a collapse.
    ['a long message quoting the legacy form, whole', composer(drawnWhole(quotesLegacy)), undefined, quotesLegacy, 'queue'],
    ['a long message quoting the legacy form, scrolled', composer(drawnScrolled(quotesLegacy)), undefined, quotesLegacy, 'queue'],
    ['a long message quoting the current form, whole', composer(drawnWhole(quotesCurrent)), undefined, quotesCurrent, 'queue'],
    ['a long message quoting the current form, scrolled', composer(drawnScrolled(quotesCurrent)), undefined, quotesCurrent, 'queue'],
    ['collapsed, a message quoting its own marker', composer('[Paste #1 - 12 lines]'), undefined, quotesOwnMarker, 'queue', marker12],
    // Drawn as its confirmation drew it, a paste stays what was confirmed.
    ['a message quoting a marker, unchanged since its confirmation', composer(drawnWhole(quotesOwnMarker)), undefined, quotesOwnMarker, 'queue', seen(quotesOwnMarker)],
    // Every drawing keeps all a person sees but whitespace and variation selectors.
    ['a short scrolled tail, as its confirmation drew it', composer('Synthetic line 12'), undefined, lines, 'queue', seen('Synthetic line 12')],
    ['an é typed as e and its accent, drawn as one character, and a tab', composer('Caf\u00e9 🎉 ready to ship'), undefined, 'Cafe\u0301 🎉\tready to ship', 'queue'],
    ['an é typed as one character, drawn as e and its accent', composer('Cafe\u0301 ready to ship'), undefined, 'Caf\u00e9 ready to ship', 'queue'],
    ['an emoji drawn without its variation selector', composer('👍 synthetic deploy'), undefined, '👍\ufe0f synthetic deploy', 'queue'],
    ['an ideograph drawn without its variation selector', composer('葛 synthetic note'), undefined, '葛\u{e0100} synthetic note', 'queue'],
    ['a composer with a right side, as its confirmation drew it', rounded(text), undefined, text, 'queue', seen(text)],
    ['only an emoji, unchanged since its confirmation', composer('👍🏽'), undefined, '👍🏽', 'queue', seen('👍🏽')],
    ['a lone surrogate, drawn as the replacement character', composer('Synthetic \ufffd check'), undefined, 'Synthetic \ud800 check', 'queue'],
    ['colour codes, drawn as their colours', composer('Synthetic red check'), undefined, 'Synthetic \u001b[31mred\u001b[0m check', 'queue'],
    // One text for the prompt and the log: escape sequences as what they do, controls and separators not drawn.
    ['an erase-line code, drawn as nothing', composer('Synthetic clear check'), undefined, 'Synthetic \u001b[Kclear check', 'queue'],
    ['a hyperlink code, drawn as its text', composer('See docs now'), undefined, 'See \u001b]8;;https://example.invalid/\u001b\\docs\u001b]8;;\u001b\\ now', 'queue'],
    ['a line separator, drawn as a break', composer('Synthetic first\n┃ second check'), undefined, 'Synthetic first\u2028second check', 'queue'],
    ['a next-line control, drawn as a space', composer('Synthetic next check'), undefined, 'Synthetic\u0085next check', 'queue'],
    ['a vertical tab, drawn as a space', composer('Synthetic tab check'), undefined, 'Synthetic\vtab check', 'queue'],
    ['a form feed, drawn as a space', composer('Synthetic page check'), undefined, 'Synthetic\fpage check', 'queue'],
    ['a NUL, drawn as nothing', composer('Syntheticnull check'), undefined, 'Synthetic\0null check', 'queue'],
    ['a bell, drawn as nothing', composer('Syntheticbell check'), undefined, 'Synthetic\u0007bell check', 'queue'],
    ['CRLF line ends, drawn as breaks', composer('Synthetic first\n┃ second check'), undefined, 'Synthetic first\r\nsecond check', 'queue'],
    // The clear-input footer is a live prompt, whole or clipped, any composer.
    ['background agents beside a draft', marked(text, agentsRow), undefined, text, 'queue'],
    ['background agents, the row clipped', marked(text, ' ◉ Waiting for backgr ctrl+c clear input · ctrl+q enqueue'), undefined, text, 'queue'],
    ['background agents, the queue key clipped', marked(text, ' Autopilot · Allow All · ◎ Waiting for backgr ctrl+c clear input · ctrl+q enq  Claude Opus 5.5 · Max · (58%)'), undefined, text, 'queue'],
    ['clear input cut to its first word', marked(text, ' ◉ Waiting for background agents ctrl+c clear'), undefined, text, 'queue'],
    ['1.0.129\'s idle row over a draft', marked(text, idleDraftRow), undefined, text, 'queue'],
    ['1.0.129\'s idle row, the queue key clipped', marked(text, ' Autopilot · Allow All ·  ctrl+c clear input · ctrl+ Claude Opus 5.6 · Extra High · 1M context (5%)'), undefined, text, 'queue'],
    ['the clear-input footer below a boxed composer', footer(text, agentsRow), undefined, text, 'queue'],
    ['the clear-input footer below a scrolled paste', footer(tail, agentsRow), undefined, scrolled, 'queue'],
    // A flat prompt's edges are full rules at column 0; its text is indented.
    ['a divider drawn below a flat prompt', marked(text, `${'─'.repeat(40)}\n${agentsRow}`), undefined, text, 'queue'],
    ['a confirmation between a flat prompt and a divider below it', marked(text, `Run this synthetic command? (y/n)\n${'─'.repeat(40)}\n${agentsRow}`), undefined, text, undefined],
    ['a line of dashes typed inside a flat prompt above a quoted line', marked(`${text}\n  ${'─'.repeat(20)}\n  > a quoted line`, agentsRow), undefined, `${text}\n${'─'.repeat(20)}\n> a quoted line`, 'queue'],
    ['the same flat prompt with draft text appended', marked(`${text}\n  ${'─'.repeat(20)}\n  > a quoted line\n  and my own words`, agentsRow), undefined, `${text}\n${'─'.repeat(20)}\n> a quoted line`, undefined],
    ['a line of dashes typed inside a flat prompt', marked(`${text}\n  ${'─'.repeat(20)}`, agentsRow), undefined, `${text}\n${'─'.repeat(20)}`, 'queue'],
    // Enter needs both the log and the pane to show only shells.
    ['the log and the shells row', footer(text, shellsRow), shells, text, 'Enter'],
    ['the log, the shells row cut short', footer(text, ' ● Waiting for backgr ctrl+c interrupt'), shells, text, 'Enter'],
    ['the log and the keyless shells row', footer(text, ' ● Waiting for background shells · 1m 06s'), shells, text, 'Enter'],
    // 1.0.122 at 80 to 100 columns cuts the wait's row this far; the log read again decides.
    ['the log, the busy row cut to its key', footer(text, '  ctrl+c interrupt'), shells, text, 'Enter'],
    ['the log, the busy row cut to its spinner', footer(text, ' ● ctrl+c interrupt'), shells, text, 'Enter'],
    // Without its row Copilot is idle, and Ctrl+Q at an idle prompt sends at once.
    ['the log and an idle footer', composer(text), shells, text, 'queue'],
    ['the log and a clear-input footer', marked(text, idleDraftRow), shells, text, 'queue'],
    ['the log and background agents', marked(text, agentsRow), shells, text, 'queue'],
    ['the log and a turn running', footer(text, ' ◉ Working ctrl+c interrupt'), shells, text, 'queue'],
    ['the shells row without the log', footer(text, shellsRow), undefined, text, 'queue'],
    // Main's admission takes this pane as idle.
    ['the log, no footer drawn', unfooted(text), shells, text, 'queue'],
    ['the log, only a divider below the prompt', composer(text).replace(' / commands', '─'.repeat(40)), shells, text, 'queue'],
    ['the shells row with the turn not over', footer(text, shellsRow), { turnOver: false, shellsRunning: true }, text, 'queue'],
    ['the shells row with no shell in the log', footer(text, shellsRow), { turnOver: true, shellsRunning: false }, text, 'queue'],
    // The prompt visibly is not this paste, or does not have the keyboard.
    ['words after the paste', composer(`${text} and my own words`), undefined, text, undefined],
    ['words before the paste', composer(`My own words ${text}`), undefined, text, undefined],
    ['collapsed, text appended after its placeholder', composer('[Paste #1 - 12 lines] and my own words'), undefined, lines, undefined, marker12],
    ['collapsed, a placeholder with another line count', composer('[Paste #1 - 9 lines]'), undefined, lines, undefined, marker12],
    ['collapsed, the legacy placeholder with another line count', composer('[Pasted text #1 +9 lines]'), undefined, legacy, undefined, seen('[Pasted text #1 +32 lines]')],
    ['collapsed, a message quoting a marker with another line count', composer('[Paste #1 - 9 lines]'), undefined, quotesOtherMarker, undefined, marker12],
    ['collapsed, another paste\'s marker', composer('[Paste #2 - 12 lines]'), undefined, lines, undefined, marker12],
    // A draft that replaced the paste is not it, whatever the paste contains.
    ['a draft that replaced the paste', composer('An unrelated synthetic draft'), undefined, text, undefined, seen(text)],
    ['a draft that replaced the paste, its confirmation unread', composer('An unrelated synthetic draft'), undefined, text, undefined],
    ['a short draft that occurs in the paste', composer('ok'), undefined, 'The synthetic plan looks ok to ship', undefined, seen('The synthetic plan looks ok to ship')],
    ['the paste with words typed after it since its confirmation', composer(`${text} and more`), undefined, text, undefined, seen(text)],
    // All of the paste plus anything else is never ours alone, even confirmed that way.
    ['a draft beside the paste since before its confirmation', composer(`${text} and my own words`), undefined, text, undefined, seen(`${text} and my own words`)],
    ['a draft beside its marker since before its confirmation', composer('[Paste #1 - 12 lines] and my own words'), undefined, lines, undefined, seen('[Paste #1 - 12 lines] and my own words')],
    ['a short scrolled tail the confirmation did not draw', composer('Synthetic line 12'), undefined, lines, undefined],
    ['the first line deleted after a confirmation that saw it all', composer('Synthetic second line of the queued check message'), undefined, 'Synthetic first line\nSynthetic second line of the queued check message', undefined, seen('Synthetic first line\nSynthetic second line of the queued check message')],
    // A paste leaves the cursor at its end, so the prompt shows its end.
    ['a long paste scrolled to its middle', composer(lines.split('\n').slice(4, 7).join('\n┃ ')), undefined, lines, undefined, seen(lines.split('\n').slice(-3).join(''))],
    ['a middle part of the paste, as its confirmation drew it', composer('Synthetic line 6'), undefined, lines, undefined, seen('Synthetic line 6')],
    // A drawing is not trusted for what its visible characters contradict.
    ['an edited earlier line with the last line intact, as its confirmation drew it', composer(scrolled.replace('First', 'Edited').split('\n').join('\n┃ ')), undefined, scrolled, undefined, seen(scrolled.replace('First', 'Edited'))],
    ['a sign changed on an earlier line with the last line intact, as its confirmation drew it', composer(signed.replace('+100', '-100').split('\n').join('\n┃ ')), undefined, signed, undefined, seen(signed.replace('+100', '-100'))],
    ['a superscript two replaced by a two, as its confirmation drew it', composer('Synthetic area in m2'), undefined, 'Synthetic area in m²', undefined, seen('Synthetic area in m2')],
    ['an é replaced by e', composer('Cafe ready to ship'), undefined, 'Caf\u00e9 ready to ship', undefined],
    // A composer without a right side keeps a border glyph typed at its end.
    ['a │ typed after the paste in a one-sided composer, as its confirmation drew it', composer(`${text}│`), undefined, text, undefined, seen(`${text}│`)],
    ['a ┃ typed after the paste in a one-sided composer, as its confirmation drew it', composer(`${text} ┃`), undefined, text, undefined, seen(`${text}┃`)],
    ['a │ typed after the paste in a composer with a right side, as its confirmation drew it', rounded(`${text}│`), undefined, text, undefined, seen(`${text}│`)],
    ['another symbol before the same words', composer('❌ synthetic deploy'), undefined, '✅ synthetic deploy', undefined],
    ['only an emoji, changed since its confirmation', composer('👍'), undefined, '👍🏽', undefined, seen('👍🏽')],
    ['confirmed as text, now a placeholder it does not contain', composer('[Paste #1 - 12 lines]'), undefined, lines, undefined],
    ['confirmed as text, now only the placeholder it quotes', composer('[Paste #1 - 12 lines]'), undefined, quotesOwnMarker, undefined],
    ['a placeholder for a paste never collapsed', composer('[Paste #1 - 1 lines]'), undefined, text, undefined],
    ['a typed `>` where no marker is drawn', composer(`> ${text}`), undefined, text, undefined],
    ['a `>` typed after the marker', marked(`> ${text}`, agentsRow), undefined, text, undefined],
    ['words beside the paste over the clear-input footer', marked(`${text} and my own words`, agentsRow), undefined, text, undefined],
    ['a visibly empty prompt', composer(''), undefined, text, undefined],
    ['a visibly empty prompt over the clear-input footer', marked('', agentsRow), undefined, text, undefined],
    ['a question open', question, undefined, text, undefined],
    ['a question below the clear-input footer', `${marked(text, agentsRow)}\n${question}`, undefined, text, undefined],
    ['a clipped picker\'s hint below the prompt', footer(text, ' ↑/↓ to select · enter to confirm'), undefined, text, undefined],
    ['a picker\'s hint cut after its Enter key', footer(text, ' ↑/↓ to select · enter'), undefined, text, undefined],
    ['a picker\'s hint cut inside the word after its Enter key', footer(text, ' ↑/↓ to select · enter t'), undefined, text, undefined],
    ['the prompt quoting a picker\'s hint', composer('↑/↓ to select · enter to confirm'), undefined, '↑/↓ to select · enter to confirm', 'queue'],
    // What the confirmation saw allows only its own continuation.
    ['seen whole, still whole', composer(lines.split('\n').join('\n┃ ')), undefined, lines, 'queue', seen(lines)],
    ['seen whole, now its end', composer(lines.split('\n').slice(-3).join('\n┃ ')), undefined, lines, undefined, seen(lines)],
    ['seen whole, now its marker', composer('[Paste #1 - 12 lines]'), undefined, lines, undefined, seen(lines)],
    ['seen as its marker, now the whole text', composer(lines.split('\n').join('\n┃ ')), undefined, lines, 'queue', marker12],
    ['seen as its marker, now its end', composer(lines.split('\n').slice(-3).join('\n┃ ')), undefined, lines, undefined, marker12],
    ['seen as its marker, now only its last line', composer('Synthetic line 12'), undefined, lines, undefined, marker12],
    ['seen as a scrolled part, now the whole text', composer(lines.split('\n').join('\n┃ ')), undefined, lines, 'queue', seen(lines.split('\n').slice(-2).join(''))],
    ['seen as a scrolled part, now a longer end', composer(lines.split('\n').slice(-3).join('\n┃ ')), undefined, lines, 'queue', seen(lines.split('\n').slice(-2).join(''))],
    ['seen as a scrolled part, now a marker', composer('[Paste #1 - 12 lines]'), undefined, lines, undefined, seen(lines.split('\n').slice(-2).join(''))],
    ['unread, now the whole text', composer(lines.split('\n').join('\n┃ ')), undefined, lines, 'queue'],
    ['unread, now its end', composer(lines.split('\n').slice(-3).join('\n┃ ')), undefined, lines, 'queue'],
    ['unread, now its marker', composer('[Paste #1 - 12 lines]'), undefined, lines, undefined],
    // Joiners the confirmation drew where we wrote them count, in place.
    ['seen whole with a joiner, now without it', composer('Synthetic 👩💻'), undefined, 'Synthetic 👩\u200d💻', undefined, seen('Synthetic 👩\u200d💻')],
    ['seen whole with a joiner, now moved to another emoji', composer('Synthetic 👩💻 and 👨\u200d🚀'), undefined, 'Synthetic 👩\u200d💻 and 👨🚀', undefined, seen('Synthetic 👩\u200d💻 and 👨🚀')],
    ['a scrolled tail seen with its joiner, now without it', composer(joined.split('\n').slice(-2).join('\n┃ ').replace('\u200d', '')), undefined, joined, undefined, seen(joined.split('\n').slice(-2).join(''))],
    ['a scrolled tail seen with its joiner, unchanged', composer(joined.split('\n').slice(-2).join('\n┃ ')), undefined, joined, 'queue', seen(joined.split('\n').slice(-2).join(''))],
    ['a scrolled tail seen with its joiner, now scrolled to its exact end', composer(joined.split('\n').at(-1)!), undefined, joined, 'queue', seen(joined.split('\n').slice(-2).join(''))],
    ['a scrolled tail seen with one of two joiners, now without it', composer(oneOfTwo.join('\n┃ ').replace('\u200d', '')), undefined, twoJoined, undefined, seen(oneOfTwo.join(''))],
    ['a scrolled tail seen with one of two joiners, unchanged', composer(oneOfTwo.join('\n┃ ')), undefined, twoJoined, 'queue', seen(oneOfTwo.join(''))],
    ['seen whole with one of two joiners, now a tail that keeps the other', composer(apart.split('\n').at(-1)!), undefined, apart, undefined, seen(apart.replace('👩\u200d💻', '👩💻'))],
    ['a joiner added after a confirmation of our text without one', composer('Synthetic 👩\u200d💻'), undefined, 'Synthetic 👩💻', undefined, seen('Synthetic 👩💻')],
    ['our joiner absent from the confirmation, shown by a tail scrolled into view', composer(joined.split('\n').at(-1)!), undefined, joined, 'queue', seen(joined.split('\n').slice(-2).join('').replace('\u200d', ''))],
    ['a joiner missing from both drawings', composer('Synthetic 👩💻'), undefined, 'Synthetic 👩\u200d💻', 'queue', seen('Synthetic 👩💻')],
    ['a scrolled tail a terminal drew without its joiner', composer(joined.split('\n').at(-1)!.replace('\u200d', '')), undefined, joined, 'queue', seen(joined.split('\n').slice(-2).join('').replace('\u200d', ''))],
    ['no prompt drawn', ' ◉ Working ctrl+c interrupt\n', undefined, text, undefined],
    ['shell mode', marked(text, ' Shell · Allow All · ◉ Waiting for background agents ctrl+c clear input · ctrl+q enqueue'), undefined, text, undefined],
  ])('%s', (_, pane, log, pasted, key, confirmed) => {
    expect(queuedSubmitKey(pane, log, pasted, confirmed)).toBe(key)
  })
})

describe('composerTookPaste with a message quoting a placeholder', () => {
  it.each([
    ['legacy, whole', quotesLegacy, drawnWhole],
    ['legacy, scrolled', quotesLegacy, drawnScrolled],
    ['current, whole', quotesCurrent, drawnWhole],
    ['current, scrolled', quotesCurrent, drawnScrolled],
  ])('confirms the %s message', (_, content, drawn) => {
    expect(composerTookPaste(composer(), composer(drawn(content)), content)).toBe(true)
  })

  it.each([
    ['colour codes, drawn as their colours', 'Synthetic \u001b[1;31mred\u001b[0m check', 'Synthetic red check'],
    ['a lone surrogate, drawn as the replacement character', 'Synthetic \ud800 check', 'Synthetic \ufffd check'],
    ['a NUL, drawn as nothing', 'Synthetic\0null check', 'Syntheticnull check'],
    ['a next-line control, drawn as a space', 'Synthetic\u0085next check', 'Synthetic next check'],
  ])('confirms %s', (_, content, drawn) => {
    expect(composerTookPaste(composer(), composer(drawn), content)).toBe(true)
  })

  it('takes the lone marker it quotes as its collapse only with its line count', () => {
    expect(composerTookPaste(composer(), composer('[Paste #1 - 12 lines]'), quotesOwnMarker)).toBe(true)
    expect(composerTookPaste(composer(), composer('[Paste #1 - 9 lines]'), quotesOtherMarker)).toBe(false)
  })

  it('does not take a line that draws nothing as the paste arriving', () => {
    const content = 'Synthetic first line\n\u001b[0m'
    expect(composerTookPaste(composer(), composer(), '\u001b[0m', content)).toBe(false)
    expect(composerTookPaste(composer(), composer('Synthetic first line'), '\u001b[0m', content)).toBe(true)
  })
})
