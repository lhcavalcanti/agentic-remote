import { Writable } from 'node:stream'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TmuxTerminalSessionController } from './terminal-session.js'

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
    { failureAt: 'terminal settings restoration', uncertain: true },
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
        if (failureAt === 'load-buffer') throw failure
        return output()
      }
      if (args[0] === 'delete-buffer') return output()
      if (args[0] === 'paste-buffer') {
        if (failureAt === 'paste spawn') throw failure
        pasted = true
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
    if (uncertain) {
      expect(result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: true, cause: failure } })
    } else if (failureAt === 'load-buffer') {
      // tmux's own error names the command, so it is not passed on.
      expect(result).toMatchObject({ error: { statusCode: 422, uncertainDelivery: false } })
      expect(result).not.toHaveProperty('error.cause')
    } else {
      expect(result).toEqual({ error: failure })
    }
    expect(pasted).toBe(uncertain)
    expect(submits).toBe(['Enter acknowledgement', 'terminal settings restoration'].includes(failureAt) ? 1 : 0)
    expect(controller.sending('owned')).toBe(false)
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

describe('The last reading before a queued message is submitted', () => {
  const question = [
    '╭────────────────────────────────────────╮',
    ...['Question', 'Describe your deployment plan.', '', '❯ Type your answer...', '', 'enter to submit · esc to cancel']
      .map((row) => `│ ${row.padEnd(39)}│`),
    '╰────────────────────────────────────────╯',
  ].join('\n')
  const footer = (draft: string, row: string) => composer(draft).replace(' / commands', row)

  // Two readings confirm the paste; the third is the last one before the key.
  async function submitQueued(
    content: string,
    last: (content: string) => string,
    shown = (content: string) => composer(content),
    ownerAfterFlowControl?: { pid: number; target: string; rootPid: number },
    shellEvidence?: () => Promise<{ turnOver: boolean; shellsRunning: boolean }>,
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
    const keys: string[][] = []
    const stty: string[] = []
    const output = (stdout = '') => ({ stdout, stderr: '' })
    processAdapter.run.mockImplementation(withStdin(async ([file, ...args], input) => {
      if (file === 'stty') {
        stty.push(args.at(-1)!)
        return output(args.includes('-a') ? 'ixon' : '')
      }
      if (args[0] === 'capture-pane') {
        if (!pasted) return output(composer(''))
        readsAfterPaste += 1
        return output(readsAfterPaste <= 2 ? shown(content) : last(content))
      }
      if (args[0] === 'load-buffer') {
        await input()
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
    const result = await controller.sendWhenIdle('owned', content, { shellEvidence })
      .then((value) => ({ value }), (error: unknown) => ({ error }))
    return { result, keys, stty, readsAfterPaste }
  }

  // Ctrl+Q submits at an idle prompt and waits for a turn already running,
  // so no turn starting after this reading can catch the message out.
  const lines = Array.from({ length: 12 }, (_, index) => `Synthetic line ${index + 1}`).join('\n')
  const placeholder = '[Paste #1 - 12 lines]'
  const scrolled = ['First synthetic line', 'Second synthetic line', 'Third synthetic line'].join('\n')
  const tail = (content: string) => composer(content.split('\n').slice(-2).join('\n┃ '))
  // A rendering that does not show the whole paste proves nothing, so it never
  // holds the queue; only somebody's text visibly beside the paste does.
  it.each([
    ['an idle prompt', text, (content: string) => composer(content), undefined],
    ['a turn started since the paste', text, (content: string) => footer(content, ' ◉ Working ctrl+c interrupt'), undefined],
    ['the row cut beside the paste', text, (content: string) => footer(content, '  ctrl+c interrupt · ctrl+q enqueue'), undefined],
    ['a queued command', '/compact', (content: string) => composer(content), undefined],
    ['a paste shown as its placeholder alone', lines, () => composer(placeholder), () => composer(placeholder)],
    ['a long paste scrolled in the prompt', scrolled, tail, tail],
    ['tabs and emoji', 'Ship\tit 🚀 today ✅', (content: string) => composer(content.replace('\t', '  ')), (content: string) => composer(content.replace('\t', '  '))],
  ])('presses Ctrl+Q once at %s, with flow control off around it', async (_, content, last, shown) => {
    const sent = await submitQueued(content, last, shown)
    expect(sent.result).toEqual({ value: true })
    expect(sent.readsAfterPaste).toBe(3)
    expect(sent.keys).toEqual([['-H', '11']])
    expect(sent.stty).toEqual(['-a', '-ixon', 'ixon'])
  })

  // Copilot 1.0.129 as it draws a draft beside background agents: the row
  // offers to clear the input, whole or cut short, which no footer grammar
  // takes for a live prompt. The prompt's own marker over the confirmed paste
  // with nothing open over it is.
  const agents = (content: string, row: string) =>
    [' /work/project                                      Session: 0 AIC used', '─'.repeat(60), `❯ ${content}`, '─'.repeat(60), row].join('\n')
  it.each([
    ' Autopilot · Allow All · ◉ Waiting for background agents ctrl+c clear input · ctrl+q enqueue',
    ' ◉ Waiting for backgr ctrl+c clear input · ctrl+q enqueue',
    ' Autopilot · Allow All · ◎ Waiting for backgr ctrl+c clear input · ctrl+q enq  Claude Opus 5.5 · Max · (58%)',
  ])('presses Ctrl+Q once beside background agents: %s', async (row) => {
    const sent = await submitQueued(text, (content) => agents(content, row))
    expect(sent.result).toEqual({ value: true })
    expect(sent.keys).toEqual([['-H', '11']])
  })

  it.each([
    ['the prompt beside background agents holds other words', text,
      (content: string) => agents(`${content} and my own words`, ' ◉ Waiting for background agents ctrl+c clear input · ctrl+q enqueue'), undefined],
    ['a question has opened below the prompt beside background agents', text,
      (content: string) => `${agents(content, ' ◉ Waiting for background agents ctrl+c clear input · ctrl+q enqueue')}\n${question}`, undefined],
    ['the prompt is in shell mode', text,
      (content: string) => agents(content, ' Shell · Allow All · ◉ Waiting for background agents ctrl+c clear input · ctrl+q enqueue'), undefined],
  ])('presses nothing when %s', async (_, content, last, shown) => {
    const sent = await submitQueued(content, last, shown)
    expect(sent.result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: true } })
    expect(sent.keys).toEqual([])
  })

  it.each([
    ['the prompt holds words after the paste', text, (content: string) => composer(`${content} and my own words`), undefined],
    ['the prompt holds words before the paste', text, (content: string) => composer(`My own words ${content}`), undefined],
    ['the prompt holds words beside its placeholder', lines, () => composer(`${placeholder} and my own words`), () => composer(placeholder)],
    // This composer draws no prompt marker, so a leading `>` is somebody's.
    ['a quote marker was typed before the paste', text, (content: string) => composer(`> ${content}`), undefined],
    ['the prompt is visibly empty', text, () => composer(''), undefined],
    ['a question has opened', text, () => question, undefined],
    ['no prompt is drawn', text, () => ' ◉ Working ctrl+c interrupt\n', undefined],
  ])('presses nothing when %s', async (_, content, last, shown) => {
    const sent = await submitQueued(content, last, shown)
    expect(sent.result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: true } })
    expect(sent.keys).toEqual([])
    expect(sent.stty).toEqual([])
  })

  it('presses Enter when the log and the pane show only background shells running', async () => {
    const sent = await submitQueued(text, (content) => footer(content, ' ● Waiting for background shells ctrl+c interrupt'),
      undefined, undefined, async () => ({ turnOver: true, shellsRunning: true }))
    expect(sent.result).toEqual({ value: true })
    expect(sent.keys).toEqual([['Enter']])
    expect(sent.stty).toEqual([])
  })

  it('checks the owner once flow control is off, right before the key', async () => {
    const sent = await submitQueued(text, (content) => composer(content), undefined,
      { pid: 4321, target: '%owned', rootPid: 4321 })
    expect(sent.result).toMatchObject({ error: { statusCode: 409, uncertainDelivery: true } })
    expect(sent.keys).toEqual([])
    expect(sent.stty).toEqual(['-a', '-ixon', 'ixon'])
  })
})
