// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  authoritativeRefresh,
  dispatchAuthoritativeRefresh,
  DreamerRefreshOwner,
  DreamerSettings,
  waitUntilAuthoritativeRefresh,
} from './OracleDreamer'
import { HUB_SNAPSHOT_TIMEOUT_MS, isHubReadTimeout, isHubReadUnavailable } from './hub-reachability'
import { DreamerApiError, getDreamer, saveDreamerSettings } from './dreamer-api'

vi.mock('./dreamer-api', () => ({
  getDreamer: vi.fn(),
  saveDreamerSettings: vi.fn(),
  DreamerApiError: class extends Error {
    readonly status: number
    constructor(message: string, status: number) {
      super(message)
      this.status = status
    }
  },
}))

const initial = {
  available: true,
  revision: 3,
  settings: { enabled: false, timeZone: 'Europe/Berlin' },
}
const ready = { ...initial, settings: { ...initial.settings, enabled: true } }

describe('Dreamer settings and authoritative refresh', () => {
  beforeEach(() => {
    vi.mocked(getDreamer).mockReset().mockResolvedValue(initial)
    vi.mocked(saveDreamerSettings).mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('saves explicit enablement and the edited timezone at the loaded revision', async () => {
    vi.mocked(saveDreamerSettings).mockResolvedValue({ ...ready, revision: 4 })
    render(<DreamerSettings />)
    const enabled = await screen.findByRole('checkbox', { name: 'Enable Dreamer' })
    expect(enabled).not.toBeChecked()
    fireEvent.click(enabled)
    fireEvent.change(screen.getByLabelText('Dreamer timezone'), { target: { value: 'Asia/Kathmandu' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    await screen.findByText('Dreamer settings saved.')
    expect(saveDreamerSettings).toHaveBeenCalledWith({
      revision: 3, enabled: true, timeZone: 'Asia/Kathmandu',
    })
    expect(screen.getByText(/02:00/)).toBeInTheDocument()
  })

  it('discloses that enabling Dreamer opts into Oracle model analysis', async () => {
    render(<DreamerSettings />)

    expect(await screen.findByText(/Oracle may use the selected model/i))
      .toBeInTheDocument()
    expect(screen.queryByText(/No model calls/i)).not.toBeInTheDocument()
  })

  it('retains the input and shows a save failure instead of claiming success', async () => {
    vi.mocked(saveDreamerSettings).mockRejectedValue(new DreamerApiError('Invalid timezone.', 400))
    render(<DreamerSettings />)
    fireEvent.change(await screen.findByLabelText('Dreamer timezone'), { target: { value: 'Invalid/Zone' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid timezone.')
    expect(screen.getByLabelText('Dreamer timezone')).toHaveValue('Invalid/Zone')
    expect(screen.queryByText('Dreamer settings saved.')).not.toBeInTheDocument()
  })

  it('allows disabling with the saved timezone', async () => {
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(saveDreamerSettings).mockResolvedValue({ ...initial, revision: 4 })
    render(<DreamerSettings />)
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Enable Dreamer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    await screen.findByText('Dreamer settings saved.')
    expect(saveDreamerSettings).toHaveBeenCalledWith({ revision: 3, enabled: false, timeZone: 'Europe/Berlin' })
  })

  it('refreshes conflicted settings and asks the user to review rather than overwrite', async () => {
    vi.mocked(saveDreamerSettings).mockRejectedValue(new DreamerApiError('Stale settings.', 409))
    render(<DreamerSettings />)
    await screen.findByLabelText('Dreamer timezone')
    vi.mocked(getDreamer).mockResolvedValue({ ...initial, revision: 9, settings: { enabled: true, timeZone: 'UTC' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/changed elsewhere/)
    expect(screen.getByLabelText('Dreamer timezone')).toHaveValue('UTC')
  })

  it('keeps unsaved settings when conflict recovery cannot refresh', async () => {
    vi.mocked(saveDreamerSettings).mockRejectedValue(new DreamerApiError('Stale settings.', 409))
    render(<DreamerSettings />)
    fireEvent.change(await screen.findByLabelText('Dreamer timezone'), { target: { value: 'Asia/Kathmandu' } })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Enable Dreamer' }))
    vi.mocked(getDreamer).mockRejectedValue(new Error('Hub offline.'))
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not refresh/i)
    expect(screen.getByLabelText('Dreamer timezone')).toHaveValue('Asia/Kathmandu')
    expect(screen.getByRole('checkbox', { name: 'Enable Dreamer' })).toBeChecked()
  })

  it('adopts saved settings on successful retry rather than rebasing a stale draft', async () => {
    vi.mocked(saveDreamerSettings).mockRejectedValueOnce(new DreamerApiError('Stale settings.', 409))
    render(<DreamerSettings />)
    fireEvent.change(await screen.findByLabelText('Dreamer timezone'), { target: { value: 'Asia/Kathmandu' } })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Enable Dreamer' }))
    vi.mocked(getDreamer).mockRejectedValueOnce(new Error('Hub offline.'))
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    await screen.findByText(/Could not refresh Dreamer settings/)
    vi.mocked(getDreamer).mockResolvedValue({
      ...initial, revision: 9, settings: { enabled: false, timeZone: 'UTC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Retry Dreamer' }))
    await waitFor(() => expect(screen.getByLabelText('Dreamer timezone')).toHaveValue('UTC'))
    expect(screen.getByRole('checkbox', { name: 'Enable Dreamer' })).not.toBeChecked()
    vi.mocked(saveDreamerSettings).mockResolvedValue({
      ...initial, revision: 10, settings: { enabled: false, timeZone: 'UTC' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    await screen.findByText('Dreamer settings saved.')
    expect(saveDreamerSettings).toHaveBeenLastCalledWith({
      revision: 9, enabled: false, timeZone: 'UTC',
    })
  })

  it('shows unavailable and failed-run states explicitly', async () => {
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, available: false, lastError: 'Dreamer storage is unavailable.' })
    render(<DreamerSettings />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Dreamer storage is unavailable.')
    expect(screen.queryByRole('button', { name: 'Save Dreamer' })).not.toBeInTheDocument()
  })

  it('bounds a stalled Dreamer participant in a coordinated snapshot', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    let readSignal: AbortSignal | undefined
    vi.mocked(getDreamer).mockImplementationOnce((signal) => {
      readSignal = signal
      return new Promise(() => undefined)
    })
    render(<DreamerRefreshOwner />)
    const snapshot = dispatchAuthoritativeRefresh(isHubReadTimeout).catch((error: unknown) => error)
    await vi.advanceTimersByTimeAsync(HUB_SNAPSHOT_TIMEOUT_MS)
    expect(readSignal?.aborted).toBe(true)
    expect(await snapshot).toMatchObject({ hubUnreachable: true })
  })

  it('returns an actionable refusal ahead of a sibling gateway error in a snapshot', async () => {
    vi.mocked(getDreamer).mockRejectedValueOnce(
      Object.assign(new DreamerApiError('Gateway unavailable', 502), { hubReadUnavailable: true }),
    )
    render(<DreamerRefreshOwner />)
    const refusal = new DreamerApiError('The hub refused refresh', 403)
    const refuse = (event: Event) => waitUntilAuthoritativeRefresh(event, Promise.reject(refusal))
    window.addEventListener(authoritativeRefresh, refuse)
    try {
      await expect(dispatchAuthoritativeRefresh(isHubReadUnavailable)).rejects.toBe(refusal)
    } finally {
      window.removeEventListener(authoritativeRefresh, refuse)
    }
  })

  it('settles the authoritative refresh for a hub without Dreamer but not for a failing one', async () => {
    render(<DreamerRefreshOwner />)

    vi.mocked(getDreamer).mockRejectedValueOnce(
      new DreamerApiError('Dreamer is unavailable. Try refreshing later.', 503),
    )
    await expect(dispatchAuthoritativeRefresh()).resolves.toBeUndefined()

    vi.mocked(getDreamer).mockRejectedValueOnce(
      new DreamerApiError('Dreamer is unavailable. Try refreshing later.', 500),
    )
    await expect(dispatchAuthoritativeRefresh())
      .rejects.toThrow('Dreamer is unavailable. Try refreshing later.')
  })

  it('keeps the original settings revision on a draft across background refresh', async () => {
    vi.useFakeTimers()
    render(<DreamerSettings />)
    await act(async () => undefined)
    fireEvent.change(screen.getByLabelText('Dreamer timezone'), { target: { value: 'Asia/Kathmandu' } })
    vi.mocked(getDreamer).mockResolvedValue({
      ...initial, revision: 4, settings: { enabled: true, timeZone: 'UTC' },
    })
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
    vi.mocked(saveDreamerSettings).mockRejectedValue(new DreamerApiError('Stale settings.', 409))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' })) })
    expect(saveDreamerSettings).toHaveBeenCalledWith({
      revision: 3, enabled: false, timeZone: 'Asia/Kathmandu',
    })
    expect(screen.getByRole('alert')).toHaveTextContent(/changed elsewhere/)
  })

  it('rebases an active settings draft across a revision-only authoritative refresh', async () => {
    render(<DreamerSettings />)
    fireEvent.change(await screen.findByLabelText('Dreamer timezone'), {
      target: { value: 'Asia/Kathmandu' },
    })
    vi.mocked(getDreamer).mockResolvedValue({
      ...initial,
      revision: 4,
      settings: { ...initial.settings },
    })
    await act(async () => {
      window.dispatchEvent(new Event('agentic-remote:authoritative-refresh'))
    })
    expect(screen.getByLabelText('Dreamer timezone')).toHaveValue('Asia/Kathmandu')
    vi.mocked(saveDreamerSettings).mockResolvedValue({
      ...ready,
      revision: 5,
      settings: { enabled: false, timeZone: 'Asia/Kathmandu' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    await screen.findByText('Dreamer settings saved.')
    expect(saveDreamerSettings).toHaveBeenCalledWith({
      revision: 4,
      enabled: false,
      timeZone: 'Asia/Kathmandu',
    })
  })

  describe('session progress', () => {
    const refreshedAt = '2026-10-29T11:55:00.000Z'
    const nextRefreshAt = '2026-10-29T12:00:00.000Z'
    const local = (iso: string, options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(undefined, options).format(new Date(iso)).replace(/\s+/g, ' ')
    const clock = (iso: string) => local(iso, { hour: 'numeric', minute: '2-digit' })

    beforeEach(() => {
      vi.useFakeTimers({ now: new Date('2026-10-29T11:57:00.000Z'), toFake: ['Date'] })
    })

    it('tells the user how often Dreamer refreshes session progress', async () => {
      render(<DreamerSettings />)

      expect(await screen.findByText(/refreshes session progress every 5 minutes/))
        .toBeInTheDocument()
      expect(screen.queryByText(/Session progress updated/)).not.toBeInTheDocument()
    })

    it('shows the refresh times, unreachable computers, and a failed refresh in settings', async () => {
      vi.mocked(getDreamer).mockResolvedValue({
        ...ready,
        progress: {
          refreshedAt,
          nextRefreshAt,
          staleComputers: ['prod-node', 'laptop'],
          error: 'Dreamer could not refresh session progress.',
        },
      })
      render(<DreamerSettings />)

      const updated = await screen.findByText(/Session progress updated/)
      expect(updated).toHaveTextContent(
        `Session progress updated ${clock(refreshedAt)}; next refresh ${clock(nextRefreshAt)}.`,
      )
      expect(within(updated).getByText(clock(refreshedAt))).toHaveAttribute('datetime', refreshedAt)
      expect(within(updated).getByText(clock(nextRefreshAt))).toHaveAttribute('datetime', nextRefreshAt)
      expect(screen.getByText(/unreachable computers: prod-node, laptop\./)).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('Dreamer could not refresh session progress.')
    })

    it('says when Dreamer has not refreshed session progress yet', async () => {
      vi.mocked(getDreamer).mockResolvedValue({ ...ready, progress: { nextRefreshAt, staleComputers: [] } })
      render(<DreamerSettings />)

      expect(await screen.findByText(/has not refreshed session progress yet/)).toHaveTextContent(
        `Dreamer has not refreshed session progress yet; next refresh ${clock(nextRefreshAt)}.`,
      )
      expect(screen.queryByText(/unreachable/)).not.toBeInTheDocument()
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })
  })
})
