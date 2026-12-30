// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { discardRecording, finishRecording, rows, unfinishedRecordings, type Recording } from './kept-audio'
import { UnfinishedRecording } from './UnfinishedRecording'

vi.mock('./kept-audio', async (importOriginal) => ({
  reasonOf: (await importOriginal<typeof import('./kept-audio')>()).reasonOf,
  rows: new Set(), RECORDINGS_CHANGED: 'changed', unfinishedRecordings: vi.fn(), finishRecording: vi.fn(), discardRecording: vi.fn(),
}))

const at = (hour: number, minute: number) => new Date(2026, 11, 30, hour, minute).getTime()
const recording = (id: string, startedAt: number, target = 'studio:one') => ({ id, target, startedAt, type: 'audio/wav', seconds: 42 })

describe('an unfinished recording', () => {
  const place = vi.fn(() => true)
  const show = async (target = 'studio:one') => {
    const view = render(<UnfinishedRecording belongs={(other) => other === target} place={place} />)
    await act(async () => undefined)
    return view
  }
  const row = () => screen.queryByRole('group', { name: 'Unfinished recording' })
  const button = (name: string) => screen.getByRole('button', { name })

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 30, 17, 0), toFake: ['Date'] })
    vi.mocked(unfinishedRecordings).mockReset().mockResolvedValue([
      recording('first', at(16, 12)), recording('second', at(16, 30)), recording('other', at(16, 0), 'studio:two'),
    ])
    vi.mocked(finishRecording).mockReset()
    vi.mocked(discardRecording).mockReset().mockResolvedValue()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('is offered where it belongs, the oldest first and one at a time', async () => {
    await show()
    expect(row()).toHaveTextContent('Recording from 4:12 PM wasn’t finished (0:42).')
    expect(screen.getAllByRole('button').map((element) => element.textContent)).toEqual(['Get the text', 'Discard'])
    expect(finishRecording).not.toHaveBeenCalled()
    cleanup()
    await show('oracle')
    expect(row()).not.toBeInTheDocument()
  })

  it('gets its text once, and goes when that is in the message', async () => {
    let done!: () => void
    vi.mocked(finishRecording).mockReturnValueOnce(new Promise((resolve) => { done = resolve }))
    await show()
    fireEvent.click(button('Get the text'))
    fireEvent.click(button('Get the text'))
    fireEvent.click(button('Discard'))
    expect(row()).toHaveTextContent('Getting the text…')
    expect(finishRecording).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'first' }), place)
    expect(discardRecording).not.toHaveBeenCalled()

    // Another recording ends meanwhile, and the list leaves out the one being read.
    let listed!: (left: Recording[]) => void
    vi.mocked(unfinishedRecordings).mockResolvedValueOnce([recording('second', at(16, 30))])
      .mockReturnValueOnce(new Promise((resolve) => { listed = resolve }))
    await act(async () => { window.dispatchEvent(new Event('changed')) })
    expect(row()).toHaveTextContent('Getting the text…')
    // It is not offered again for the moment until the list is there.
    await act(async () => done())
    expect(row()).toHaveTextContent('Getting the text…')
    await act(async () => listed([recording('second', at(16, 30))]))
    expect(row()).toHaveTextContent('Recording from 4:30 PM')
  })

  it('stays with the reason when that fails, until it works or is discarded', async () => {
    vi.mocked(finishRecording).mockResolvedValue()
    await show()
    vi.mocked(unfinishedRecordings).mockResolvedValue([{ ...recording('first', at(16, 12)), reason: 'The audio file could not be decoded' }])
    await act(async () => { fireEvent.click(button('Get the text')) })
    expect(row()).toHaveTextContent('Recording from 4:12 PM wasn’t finished (0:42). The audio file could not be decoded.')
    expect(discardRecording).not.toHaveBeenCalled()
    fireEvent.click(button('Discard'))
    expect(discardRecording).toHaveBeenCalledExactlyOnceWith('first')
  })

  it('says why when its audio could not be read, though nothing could be stored', async () => {
    vi.mocked(finishRecording).mockRejectedValueOnce(new Error('Internal error'))
    await show()
    await act(async () => { fireEvent.click(button('Get the text')) })
    expect(row()).toHaveTextContent('Recording from 4:12 PM wasn’t finished (0:42). Internal error')
    expect(button('Get the text')).not.toHaveAttribute('aria-disabled')
  })

  it.each([
    ['tab', () => document.dispatchEvent(new Event('visibilitychange'))],
    ['window beside it', () => window.dispatchEvent(new Event('focus'))],
  ])('comes back in a %s the reader returns to, after the one that was reading it was closed', async (_label, returnTo) => {
    const left = await unfinishedRecordings()
    vi.mocked(unfinishedRecordings).mockResolvedValue([])
    await show()
    expect(row()).not.toBeInTheDocument()
    vi.mocked(unfinishedRecordings).mockResolvedValue(left)
    await act(async () => { returnTo() })
    expect(row()).toHaveTextContent('Recording from 4:12 PM')
  })

  it.each([
    ['when nothing is in its place', true, {}, 'studio:one'],
    ['but not of another session', false, {}, 'studio:two'],
    ['but not while the keyboard hides it', false, { hidden: true }, 'studio:one'],
    ['but not behind the line of a held queue', false, { behind: true }, 'studio:one'],
    ['but not behind an older recording', false, {}, 'studio:one', true],
  ] as const)('alone says why the text of a recording did not come, %s', async (_label, says, props, target, older?: boolean) => {
    vi.mocked(unfinishedRecordings).mockResolvedValue(older ? [recording('older', at(16, 0))] : [])
    render(<UnfinishedRecording belongs={(other) => other === 'studio:one'} place={place} {...props} />)
    await act(async () => undefined)
    expect([...rows].some((takes) => takes(target))).toBe(says)
    cleanup()
    expect(rows.size).toBe(0)
  })

  it('says so when it cannot be deleted', async () => {
    vi.mocked(discardRecording).mockRejectedValueOnce(new DOMException('Internal error', 'UnknownError'))
    await show()
    await act(async () => { fireEvent.click(button('Discard')) })
    expect(row()).toHaveTextContent('Recording from 4:12 PM wasn’t finished (0:42). This browser could not delete it.')
  })

  it('stays busy in its session while another session gets a text too', async () => {
    const finished: Record<string, () => void> = {}
    vi.mocked(finishRecording).mockImplementation(({ id }) => new Promise((resolve) => { finished[id] = resolve }))
    const inSession = (target: string) => <UnfinishedRecording belongs={(other) => other === target} place={place} />
    const { rerender } = await show()
    fireEvent.click(button('Get the text'))
    rerender(inSession('studio:two'))
    fireEvent.click(button('Get the text'))
    vi.mocked(unfinishedRecordings).mockResolvedValue([])
    rerender(inSession('studio:one'))
    expect(row()).toHaveTextContent('Getting the text…')
    fireEvent.click(button('Discard'))
    expect(discardRecording).not.toHaveBeenCalled()
    await act(async () => finished.first())
    expect(row()).not.toBeInTheDocument()
    rerender(inSession('studio:two'))
    expect(row()).toHaveTextContent('Getting the text…')
  })
})
