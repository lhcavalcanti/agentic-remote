import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComputerSummary, SessionDetail } from '../shared/contracts.js'
import { sessionMessage, type StoreSessionReferenceInput } from '../shared/session-references.js'
import { SESSION_REFERENCE_RECORD } from './session-reference.js'
import { referableComputer, SessionReferences } from './session-references.js'

describe('SessionReferences', () => {
  const text = `# Another session, for reference\n\n${SESSION_REFERENCE_RECORD}\n\n- Title: \`Course Platform\`\n\n> ${SESSION_REFERENCE_RECORD}\n`
  const input: StoreSessionReferenceInput = {
    name: 'session_studio_course.md',
    text,
    target: { computerId: 'studio', sessionId: 'course', computerName: 'Studio', title: 'Course Platform', provider: 'copilot' },
  }
  const target = { computerId: 'studio', sessionId: 'course', title: 'Course Platform' }
  const from = { computerId: 'laptop', sessionId: 'asker', title: 'Deploy', lineage: 'first' }
  const session = { id: 'course', status: 'idle', messages: [] } as unknown as SessionDetail

  const uploadFile = vi.fn()
  const grant = vi.fn()
  const revoke = vi.fn()
  const open = vi.fn()
  const spend = vi.fn()
  const route = vi.fn()
  const read = vi.fn()
  const ask = vi.fn()
  const send = vi.fn()
  const self = vi.fn()
  const command = vi.fn()
  const error = vi.fn()
  let references: SessionReferences
  let folder: string
  let file: string
  const stored = () => readFile(file, 'utf8')

  beforeEach(async () => {
    vi.resetAllMocks()
    folder = await mkdtemp(path.join(tmpdir(), "user's references-"))
    file = path.join(folder, 'file.md')
    uploadFile.mockImplementation(async (_sessionId, name, data: Buffer) => {
      await writeFile(file, data)
      return { name, path: file, size: data.length }
    })
    open.mockResolvedValue({ ownerId: 'asker', target })
    spend.mockResolvedValue(9)
    route.mockReturnValue('studio-here')
    read.mockResolvedValue(session)
    ask.mockResolvedValue({ answer: 'Yes.' })
    self.mockReturnValue(from)
    command.mockResolvedValue('/home/demo/.local/bin/agentic-remote')
    references = new SessionReferences({ uploadFile }, { grant, revoke, open, spend }, { route, read, ask, send, self },
      () => 'Laptop', { error }, command)
  })

  afterEach(() => rm(folder, { recursive: true, force: true }))

  it('tells the reader how to ask, apart from what is the other session\'s own', async () => {
    expect(await references.store('asker', input)).toEqual({
      file: { name: input.name, path: file, size: Buffer.byteLength(await stored()) },
    })
    const said = await stored()
    // The very command, whatever the folder is called.
    expect(said).toContain(`\n    /home/demo/.local/bin/agentic-remote ask '${file.replace("'", "'\\''")}' 'your question'\n`)
    expect(said).toContain(`\n    /home/demo/.local/bin/agentic-remote tell '${file.replace("'", "'\\''")}' 'your message'\n`)
    expect(said).toContain("write an apostrophe inside them as '\\''.")
    expect(said.split(SESSION_REFERENCE_RECORD)[0]).toContain('## Use it')
    expect(said.endsWith(text.slice(text.indexOf(SESSION_REFERENCE_RECORD)))).toBe(true)
    expect(grant).toHaveBeenCalledExactlyOnceWith(file, target)
  })

  it('names the file by its whole path, also when the data folder is a relative one', async () => {
    uploadFile.mockImplementationOnce(async (_sessionId, name, data: Buffer) => {
      await writeFile(file, data)
      return { name, path: path.relative(process.cwd(), file), size: data.length }
    })
    await references.store('asker', input)
    expect(await stored()).toContain(` ask '${file.replace("'", "'\\''")}' `)
    expect(grant).toHaveBeenCalledExactlyOnceWith(file, target)
  })

  it.each([
    ['a Claude session', () => ({ ...input, target: { ...input.target, provider: 'claude' as const } }), 'Only Copilot sessions can be asked or told anything.'],
    ['a computer out of reach', () => { route.mockReturnValue(undefined); return input }, 'Laptop cannot reach Studio.'],
    ['a computer without the command', () => { command.mockResolvedValue(undefined); return input },
      'The agentic-remote command is not installed on Laptop.'],
  ])('gives the summary alone for %s, with the reason', async (_case, make, summaryOnly) => {
    expect(await references.store('asker', make())).toMatchObject({ summaryOnly })
    expect(await stored()).toBe(text)
    expect(grant).not.toHaveBeenCalled()
  })

  it('gives the summary alone when the permission could not be stored, with the reason', async () => {
    grant.mockRejectedValue(new Error('disk full'))
    expect(await references.store('asker', input)).toMatchObject({ summaryOnly: 'The permission to use it could not be stored.' })
    expect(await stored()).toBe(text)
    expect(error).toHaveBeenCalledOnce()
    // Nor does a half-written one take its place, or stay beside it.
    expect(await readdir(folder)).toEqual(['file.md'])
  })

  it('takes the permission back when the file cannot say how to use it', async () => {
    grant.mockImplementation(() => rm(folder, { recursive: true }))
    expect(await references.store('asker', input)).toMatchObject({ summaryOnly: 'The permission to use it could not be stored.' })
    expect(revoke).toHaveBeenCalledExactlyOnceWith(file)
  })

  it.each([
    [{}, {}, undefined],
    [{ status: 'running', activity: 'Editing\nfiles' }, {},
      'Course Platform is in the middle of its work, which this answer cannot see. It is running: Editing files.'],
    [{ status: 'waiting', pendingPermission: { requestId: 'one' } }, {},
      'Course Platform is in the middle of its work, which this answer cannot see. It waits for the user to allow something.'],
    [{ status: 'waiting', pendingUserInput: { requestId: 'one' } }, { contextTrimmed: true }, [
      'Course Platform is too long to read whole, so this comes from its latest messages.',
      'Course Platform is in the middle of its work. It waits for the user to answer a question.',
    ].join('\nNote: ')],
    [{ pendingUserInput: { requestId: 'one', stale: true } }, {}, undefined],
    [{ status: 'error' }, {}, 'Course Platform did not finish its last turn.'],
    [{ interruption: { reason: 'restart' } }, {}, 'Course Platform did not finish its last turn.'],
  ])('answers, and says what the answer may miss: %o %o', async (state, how, note) => {
    read.mockResolvedValue({ ...session, ...state })
    ask.mockResolvedValue({ answer: 'Yes.', ...how })
    expect(await references.ask(file, 'Is it done?')).toBe(note ? `Yes.\n\nNote: ${note}` : 'Yes.')
    expect(ask).toHaveBeenCalledExactlyOnceWith('studio-here', 'course', 'Is it done?')
  })

  it.each([[3, ''], [2, '\n\nNote: 2 questions left for this mention.'], [1, '\n\nNote: 1 question left for this mention.'],
    [0, '\n\nNote: no questions left for this mention.']])('says when few questions are left: %i', async (left, note) => {
    spend.mockResolvedValue(left)
    expect(await references.ask(file, 'Is it done?')).toBe(`Yes.${note}`)
  })

  it('takes one question at a time from a session, and uses up only what it asks', async () => {
    let answer!: (value: { answer: string }) => void
    ask.mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
    const first = references.ask(file, 'First?')
    await vi.waitFor(() => expect(ask).toHaveBeenCalledOnce())
    await expect(references.ask('/uploads/asker/other.md', 'Second?')).rejects.toMatchObject({
      statusCode: 409, message: 'Your last question is still being answered. Wait for it, then try again.',
    })
    // A recovery meanwhile gives the session a new ID, and it is still one.
    self.mockReturnValueOnce({ ...from, sessionId: 'asker-recovered' })
    await expect(references.ask(file, 'Third?')).rejects.toMatchObject({ statusCode: 409 })
    expect(spend).toHaveBeenCalledOnce()
    answer({ answer: 'One.' })
    expect(await first).toBe('One.')
    expect(await references.ask(file, 'Again?')).toBe('Yes.')
  })

  it.each([
    ['its computer is not paired any more', () => route.mockReturnValue(undefined)],
    ['it is not listed', () => read.mockResolvedValue(undefined)],
    ['its computer does not know it', () => read.mockRejectedValue(Object.assign(new Error('Session not found'), { statusCode: 404 }))],
  ])('asks for a new mention when %s', async (_case, arrange) => {
    arrange()
    await expect(references.ask(file, 'Is it done?')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Course Platform is not there any more: it was cleared or deleted, or its computer is no longer paired. ' +
        'Ask the user to mention the session again with @.',
    })
    expect(spend).not.toHaveBeenCalled()
  })

  it('passes on a refusal written for the user, without using up a question when nothing was asked', async () => {
    read.mockRejectedValueOnce(Object.assign(new Error('Studio is offline.'), { statusCode: 503 }))
    await expect(references.ask(file, 'Is it done?')).rejects
      .toMatchObject({ name: 'SessionReferenceError', message: 'Studio is offline.', statusCode: 503 })
    expect(spend).not.toHaveBeenCalled()
  })

  it.each([
    ['has no status', new Error('ECONNRESET 10.0.0.1')],
    ['is a computer\'s own word for an unknown one', Object.assign(new Error('Fork point not found'), { statusCode: 404 })],
    ['came from a computer that failed', Object.assign(new Error('Unexpected server error'), { statusCode: 500 })],
  ])('logs a failure that %s, and says only that there is no answer', async (_case, failure) => {
    ask.mockRejectedValueOnce(failure)
    await expect(references.ask(file, 'Is it done?')).rejects.toMatchObject({
      statusCode: 502, message: 'Course Platform could not answer. Try again later, or read its summary.',
    })
    expect(error).toHaveBeenCalledExactlyOnceWith({ err: failure }, 'A mentioned session could not be used')
  })

  describe('telling it something', () => {
    const tell = () => references.tell(file, '/clear the cache')

    it('puts the message in its queue, as from the session it is and not from the user', async () => {
      expect(await tell()).toBe('Course Platform has your message in its queue, and reads it once it is free. ' +
        'Nothing comes back here by itself.')
      expect(open).toHaveBeenCalledExactlyOnceWith(file, 'tells')
      expect(self).toHaveBeenCalledExactlyOnceWith('asker')
      expect(send).toHaveBeenCalledExactlyOnceWith('studio-here', 'course', sessionMessage(from, '/clear the cache'))
      expect(spend.mock.invocationCallOrder[0]).toBeLessThan(send.mock.invocationCallOrder[0]!)
    })

    it('says when it was the last', async () => {
      spend.mockResolvedValue(0)
      expect(await tell()).toContain('\n\nNote: no messages left for this mention.')
    })

    it.each([
      ['closed', { isOpen: false }],
      ['interrupted', { interruption: { detectedAt: '2026-12-31T00:00:00.000Z' } }],
    ])('sends nothing to one that is %s', async (state, session_) => {
      read.mockResolvedValue({ ...session, ...session_ })
      await expect(tell()).rejects.toMatchObject({
        statusCode: 409, message: `Course Platform is ${state}. Nothing was sent. Ask the user to reopen it first.`,
      })
      expect(spend).not.toHaveBeenCalled()
      expect(send).not.toHaveBeenCalled()
    })

    it('says that nothing was sent when it failed before that', async () => {
      const nothing = { statusCode: 502, message: 'Course Platform could not be reached. Nothing was sent. Try again later.' }
      read.mockRejectedValueOnce(new Error('ECONNREFUSED'))
      await expect(tell()).rejects.toMatchObject(nothing)
      spend.mockRejectedValueOnce(new Error('disk full'))
      await expect(tell()).rejects.toMatchObject(nothing)
      expect(send).not.toHaveBeenCalled()
    })

    it.each([
      ['a refusal', Object.assign(new Error('The session service is stopping.'), { statusCode: 409, uncertainDelivery: false }), 409,
        'The session service is stopping.'],
      ['a lost answer', Object.assign(new Error('Studio did not answer.'), { statusCode: 504, uncertainDelivery: true }), 502,
        'Course Platform may or may not have your message. Do not send it again: ask the user to look there.'],
      ['an unknown failure', new Error('ECONNRESET'), 502,
        'Course Platform may or may not have your message. Do not send it again: ask the user to look there.'],
    ])('tells %s from a message that may have arrived', async (_case, failure, statusCode, message) => {
      send.mockRejectedValue(failure)
      await expect(tell()).rejects.toMatchObject({ statusCode, message })
    })
  })
})

describe('referableComputer', () => {
  const computer = (change: Partial<ComputerSummary>): ComputerSummary =>
    ({ id: 'studio', name: 'Studio', isLocal: false, online: true, version: '3.27.0', ...change })
  it.each([
    [computer({}), undefined],
    [computer({ isLocal: true, version: undefined }), undefined],
    [computer({ online: false }), { statusCode: 503, message: 'Studio is offline. Reconnect it and try again.' }],
    [computer({ version: '1.15.0' }), { statusCode: 409, message: 'Update Studio to refer to its sessions.' }],
    [computer({ version: undefined }), { statusCode: 409, message: 'Update Studio to refer to its sessions.' }],
    [computer({ id: 'other' }), { statusCode: 404, message: 'Computer not found' }],
  ])('gives a computer whose sessions can be read without opening them: %o', (found, refusal) => {
    const get = () => referableComputer([found], 'studio')
    if (refusal) expect(get).toThrow(expect.objectContaining(refusal))
    else expect(get()).toBe(found)
  })
})
