import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionDetail } from '../shared/contracts.js'
import type { StoreSessionReferenceInput } from '../shared/session-references.js'
import { SessionReferenceError, type SessionReferenceGrants } from './session-reference-grants.js'
import { SessionReferences } from './session-references.js'

describe('SessionReferences', () => {
  const text = '# Another session, for reference\n\n- Title: `Course Platform`\n\n## Latest messages, oldest first\n\n> ## Latest messages, oldest first\n'
  const input: StoreSessionReferenceInput = {
    name: 'session_studio_course.md',
    text,
    target: { computerId: 'studio', sessionId: 'course', computerName: 'Studio', title: 'Course Platform', provider: 'copilot' },
  }
  const target = { computerId: 'studio', sessionId: 'course', title: 'Course Platform' }
  const session = { id: 'course', status: 'idle', messages: [] } as unknown as SessionDetail

  const uploadFile = vi.fn()
  const grant = vi.fn()
  const route = vi.fn()
  const read = vi.fn()
  const ask = vi.fn()
  const command = vi.fn()
  const error = vi.fn()
  let references: SessionReferences
  const stored = () => (uploadFile.mock.calls[0]![2] as Buffer).toString('utf8')

  beforeEach(() => {
    vi.resetAllMocks()
    uploadFile.mockResolvedValue({ name: input.name, path: '/uploads/asker/file.md', size: 1 })
    route.mockReturnValue('studio-here')
    read.mockResolvedValue(session)
    ask.mockResolvedValue({ answer: 'Yes.' })
    command.mockResolvedValue('/home/demo/.local/bin/agentic-remote')
    references = new SessionReferences({ uploadFile }, { grant } as unknown as SessionReferenceGrants,
      { route, read, ask }, () => 'Laptop', { error }, command)
  })

  it('tells the reader how to ask, above the other session\'s own words', async () => {
    expect(await references.store('asker', input)).toEqual({ file: { name: input.name, path: '/uploads/asker/file.md', size: 1 } })
    expect(stored()).toContain('    /home/demo/.local/bin/agentic-remote ask <the path of this file> "your question"\n')
    expect(stored().indexOf('## Ask it')).toBeLessThan(stored().indexOf('\n## Latest messages, oldest first\n'))
    expect(stored().split('## Ask it')).toHaveLength(2)
    expect(grant).toHaveBeenCalledExactlyOnceWith('/uploads/asker/file.md', target)
  })

  it.each([
    ['a Claude session', () => ({ ...input, target: { ...input.target, provider: 'claude' as const } }), 'Only Copilot sessions can be asked.'],
    ['a computer out of reach', () => { route.mockReturnValue(undefined); return input }, 'Laptop cannot reach Studio.'],
    ['a computer without the command', () => { command.mockResolvedValue(undefined); return input },
      'The agentic-remote command is not installed on Laptop.'],
  ])('gives the summary alone for %s, with the reason', async (_case, make, summaryOnly) => {
    expect(await references.store('asker', make())).toMatchObject({ summaryOnly })
    expect(stored()).toBe(text)
    expect(grant).not.toHaveBeenCalled()
  })

  it('says so when the permission could not be stored', async () => {
    grant.mockRejectedValue(new Error('disk full'))
    expect(await references.store('asker', input)).toMatchObject({ summaryOnly: 'The permission to ask it could not be stored.' })
    expect(error).toHaveBeenCalledOnce()
  })

  it.each([
    [{}, undefined],
    [{ status: 'running', activity: 'Editing\nfiles' }, 'It is running: Editing files.'],
    [{ status: 'running' }, 'It is running.'],
    [{ status: 'waiting', pendingPermission: { requestId: 'one' } }, 'It waits for the user to allow something.'],
    [{ status: 'waiting', pendingUserInput: { requestId: 'one' } }, 'It waits for the user to answer a question.'],
    [{ status: 'idle', pendingUserInput: { requestId: 'one', stale: true } }, undefined],
  ])('adds what the session is in the middle of: %o', async (state, busy) => {
    read.mockResolvedValue({ ...session, ...state })
    expect(await references.ask(target, 'Is it done?')).toEqual({ answer: 'Yes.', ...(busy ? { busy } : {}) })
    expect(ask).toHaveBeenCalledExactlyOnceWith('studio-here', 'course', 'Is it done?')
  })

  it.each([
    ['its computer is not paired any more', () => route.mockReturnValue(undefined)],
    ['it is not listed', () => read.mockResolvedValue(undefined)],
    ['its computer does not know it', () => read.mockRejectedValue(Object.assign(new Error('Session not found'), { statusCode: 404 }))],
    ['it went while it was asked', () => ask.mockRejectedValue(Object.assign(new Error('Session not found'), { statusCode: 404 }))],
  ])('asks for a new mention when %s', async (_case, arrange) => {
    arrange()
    await expect(references.ask(target, 'Is it done?')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Course Platform is not there any more: it was cleared or deleted, or its computer was paired again. ' +
        'Ask the user to mention the session again with @.',
    })
  })

  it('passes on a refusal written for the user, and nothing else', async () => {
    ask.mockRejectedValueOnce(Object.assign(new Error('Studio is offline.'), { statusCode: 503 }))
    await expect(references.ask(target, 'Is it done?')).rejects.toEqual(new SessionReferenceError('Studio is offline.', 503))
    ask.mockRejectedValueOnce(new Error('ECONNRESET 10.0.0.1'))
    await expect(references.ask(target, 'Is it done?')).rejects.not.toBeInstanceOf(SessionReferenceError)
  })
})
