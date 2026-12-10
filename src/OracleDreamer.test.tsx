// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  authoritativeRefresh,
  dispatchAuthoritativeRefresh,
  DreamerMorningPlan,
  DreamerRefreshOwner,
  DreamerSettings,
  waitUntilAuthoritativeRefresh,
} from './OracleDreamer'
import { HUB_SNAPSHOT_TIMEOUT_MS, isHubReadTimeout, isHubReadUnavailable } from './hub-reachability'
import {
  completeDreamerTask,
  dispatchDreamerTask,
  DreamerApiError,
  getDreamer,
  resolveDreamerTask,
  saveDreamerSettings,
  updateDreamerPlan,
} from './dreamer-api'

vi.mock('./dreamer-api', () => ({
  getDreamer: vi.fn(),
  resolveDreamerTask: vi.fn(),
  completeDreamerTask: vi.fn(),
  dispatchDreamerTask: vi.fn(),
  saveDreamerSettings: vi.fn(),
  updateDreamerPlan: vi.fn(),
  DreamerApiError: class extends Error {
    readonly status: number
    readonly notOffered: boolean
    constructor(message: string, status: number, notOffered = false) {
      super(message)
      this.status = status
      this.notOffered = notOffered
    }
  },
}))

const initial = {
  available: true,
  revision: 3,
  settings: { enabled: false, timeZone: 'Europe/Berlin' },
}
const plan = {
  id: 'daily-plan',
  localDate: '2026-10-29',
  timeZone: 'Europe/Berlin',
  createdAt: '2026-10-29T01:00:00.000Z',
  coverage: ['Session journal metadata only.', 'Durable todos unavailable.'],
  omitted: 2,
  items: [
    { id: 'a', label: 'Review failed session', reason: 'Last observed status was error.', source: 'session' as const, status: 'pending' as const },
    { id: 'b', label: 'Review remembered decision', reason: 'Active memory metadata.', source: 'memory' as const, status: 'pending' as const },
  ],
}
const ready = { ...initial, settings: { ...initial.settings, enabled: true }, plan }
const dispatchableTask = {
  id: 'oracle-task-a',
  revision: 4,
  title: 'Run the focused queue test',
  summary: 'The queue regression needs execution.',
  nextAction: 'Start the follow-up.',
  owner: 'oracle' as const,
  status: 'ready' as const,
  sourceEventIds: ['a'.repeat(64)],
  attempts: [],
  createdAt: '2026-10-29T04:00:00.000Z',
  updatedAt: '2026-10-29T04:10:00.000Z',
}
const completionCandidate = {
  source: 'root-task-complete' as const,
  computerId: 'computer-a',
  sessionId: 'session-a',
  sessionRevision: 7,
  messageId: 'completion-message',
  toolCallId: 'task-complete-call',
  completedAt: '2026-10-29T03:20:00.000Z',
  resultDigest: 'a'.repeat(64),
  summary: '**Done.** The requested change passed its focused checks.',
}

async function openMorningPlan() {
  fireEvent.click(await screen.findByText('Morning plan'))
  await screen.findByRole('list', { name: 'Dreamer priorities' })
}

describe('Dreamer settings and morning review', () => {
  beforeEach(() => {
    vi.mocked(getDreamer).mockReset().mockResolvedValue(initial)
    vi.mocked(resolveDreamerTask).mockReset()
    vi.mocked(completeDreamerTask).mockReset()
    vi.mocked(dispatchDreamerTask).mockReset()
    vi.mocked(saveDreamerSettings).mockReset()
    vi.mocked(updateDreamerPlan).mockReset()
  })

  it('lets readers retry a stalled first read without flashing Morning plan', async () => {
    let resolveStalled!: (snapshot: typeof ready) => void
    vi.mocked(getDreamer)
      .mockImplementationOnce(() => new Promise((resolve) => { resolveStalled = resolve }))
      .mockResolvedValue(initial)
    render(<DreamerMorningPlan />)
    expect(await screen.findByRole('status')).toHaveTextContent('Loading Dreamer')
    expect(screen.queryByText('Morning plan')).not.toBeInTheDocument()

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Retry Dreamer' })) })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    await act(async () => { resolveStalled(ready) })
    expect(screen.queryByText('Morning plan')).not.toBeInTheDocument()
  })

  it('keeps initial Dreamer unavailability out of Oracle on a hub that does not offer it', async () => {
    const message = 'Dreamer is unavailable. Try refreshing later.'
    vi.mocked(getDreamer).mockRejectedValue(new DreamerApiError(message, 503, true))
    render(<DreamerMorningPlan />)
    await act(async () => { await dispatchAuthoritativeRefresh() })

    expect(screen.queryByText(message)).not.toBeInTheDocument()
    expect(screen.queryByText('Morning plan')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry Dreamer' })).not.toBeInTheDocument()
  })

  it('keeps initial gateway failures retryable without an assertive Oracle alert', async () => {
    const message = 'Dreamer gateway unavailable.'
    vi.mocked(getDreamer).mockRejectedValue(Object.assign(new DreamerApiError(message, 503), { hubReadUnavailable: true }))
    render(<DreamerMorningPlan />)

    expect(await screen.findByText(message)).toHaveAttribute('role', 'status')
    expect(screen.getByRole('button', { name: 'Retry Dreamer' })).toBeEnabled()
    vi.mocked(getDreamer).mockResolvedValue(ready)
    fireEvent.click(screen.getByRole('button', { name: 'Retry Dreamer' }))
    await screen.findByText('Morning plan')
  })

  it.each([false, true])('keeps focus on the right control after a keyboard retry (moved away: %s)', async (movedAway) => {
    let resolveRetry!: (snapshot: typeof ready) => void
    vi.mocked(getDreamer)
      .mockRejectedValueOnce(new Error('Dreamer could not be reached.'))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveRetry = resolve }))
    const user = userEvent.setup()
    render(<><DreamerMorningPlan /><button type="button">Other Oracle control</button></>)
    await screen.findByText('Dreamer could not be reached.')
    const retry = screen.getByRole('button', { name: 'Retry Dreamer' })
    const other = screen.getByRole('button', { name: 'Other Oracle control' })
    retry.focus()
    await user.keyboard('{Enter}')
    if (movedAway) {
      await user.tab()
      expect(other).toHaveFocus()
    }

    await act(async () => { resolveRetry(ready) })
    const summary = screen.getByText('Morning plan')
    expect(movedAway ? other : summary).toHaveFocus()
  })

  it.each([false, true])('moves focus from Retry when the read finishes (inline confirmation: %s)', async (inlineConfirmation) => {
    let resolveRead!: (snapshot: typeof ready) => void
    const read = new Promise<typeof ready>((resolve) => { resolveRead = resolve })
    if (inlineConfirmation) vi.mocked(getDreamer).mockRejectedValueOnce(new Error('Dreamer could not be reached.'))
    vi.mocked(getDreamer).mockReturnValueOnce(read)
    const user = userEvent.setup()
    render(<>
      <DreamerMorningPlan />
      {inlineConfirmation ? <div role="alertdialog" aria-label="Start a new conversation">Keep this one</div> : null}
    </>)
    if (inlineConfirmation) await screen.findByText('Dreamer could not be reached.')
    const retry = screen.getByRole('button', { name: 'Retry Dreamer' })
    retry.focus()
    if (inlineConfirmation) await user.keyboard('{Enter}')

    await act(async () => { resolveRead(ready) })
    expect(screen.getByText('Morning plan')).toHaveFocus()
  })

  it('keeps an initial storage failure visible and retryable in Oracle', async () => {
    const message = 'Dreamer is unavailable. Try refreshing later.'
    vi.mocked(getDreamer).mockRejectedValue(new DreamerApiError(message, 503))
    render(<DreamerMorningPlan />)

    expect(await screen.findByText(message)).toHaveAttribute('role', 'status')
    expect(screen.queryByText('Morning plan')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry Dreamer' })).toBeEnabled()
  })

  it('hides Morning plan after saving disabled settings even if a refresh fails', async () => {
    const retained = { ...ready, tasks: [dispatchableTask] }
    vi.mocked(getDreamer).mockResolvedValue(retained)
    vi.mocked(saveDreamerSettings).mockResolvedValue({
      ...retained,
      revision: 4,
      settings: { ...retained.settings, enabled: false },
    })
    render(<><DreamerSettings /><DreamerMorningPlan /></>)
    await openMorningPlan()
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Enable Dreamer' }))
    vi.mocked(getDreamer).mockRejectedValue(new Error('Hub offline.'))
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))

    expect(await screen.findByText('Dreamer settings saved.')).toBeVisible()
    expect(screen.queryByText('Morning plan')).not.toBeInTheDocument()
  })

  it('hides retained work while Dreamer is disabled and shows it again when enabled', async () => {
    const retained = { ...initial, plan: { ...plan, items: [] }, tasks: [dispatchableTask] }
    vi.mocked(getDreamer).mockResolvedValue(retained)
    render(<DreamerMorningPlan />)
    await act(async () => { await dispatchAuthoritativeRefresh() })
    expect(screen.queryByText('Morning plan')).not.toBeInTheDocument()

    vi.mocked(getDreamer).mockResolvedValue({
      ...retained,
      revision: 4,
      settings: { ...retained.settings, enabled: true },
    })
    await act(async () => { await dispatchAuthoritativeRefresh() })

    fireEvent.click(screen.getByText('Morning plan'))
    expect(screen.getByText(`${plan.localDate} (${plan.timeZone})`)).toBeVisible()
    expect(screen.getByText(dispatchableTask.title)).toBeVisible()

    vi.mocked(getDreamer).mockResolvedValue({ ...retained, revision: 5 })
    await act(async () => { await dispatchAuthoritativeRefresh() })
    expect(screen.queryByText('Morning plan')).not.toBeInTheDocument()
  })

  it('distinguishes journal suggestions from durable follow-up work', async () => {
    const journalPlan = {
      ...plan,
      items: [{
        ...plan.items[0],
        computerId: 'computer-a',
        sessionId: 'session-a',
      }],
    }
    const investigated = {
      ...ready,
      revision: 4,
      plan: {
        ...journalPlan,
        items: [{ ...journalPlan.items[0], status: 'skipped' as const }],
      },
      tasks: [{
        id: 'oracle-task-a',
        revision: 1,
        title: 'Review failed session',
        summary: 'Last observed status was error.',
        nextAction: 'Oracle will reproduce the failure.',
        owner: 'oracle' as const,
        status: 'queued' as const,
        sourceEventIds: ['a'.repeat(64)],
        attempts: [{
          id: 'attempt-a',
          requestId: 'request-a',
          managerMessageId: 'manager-a',
          status: 'queued' as const,
          sessionRefs: [],
        }],
        createdAt: '2026-10-29T04:00:00.000Z',
        updatedAt: '2026-10-29T04:00:00.000Z',
      }],
    }
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, plan: journalPlan })
    vi.mocked(updateDreamerPlan).mockResolvedValue(investigated)
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    expect(screen.getByText('Oracle has not investigated or assigned this work.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ask Oracle to investigate' }))
    await screen.findByText('Follow-up work')
    expect(updateDreamerPlan).toHaveBeenCalledWith({
      revision: 3,
      planId: 'daily-plan',
      investigate: {
        itemId: 'a',
        requestId: expect.any(String),
      },
    })
    expect(screen.getByText('queued · Oracle')).toBeInTheDocument()
    expect(screen.queryByText('Plan saved.')).toBeInTheDocument()
  })

  it('shows blocked evidence and retries a durable task without claiming completion', async () => {
    const blockedTask = {
      id: 'oracle-task-a',
      revision: 4,
      title: 'Run the focused queue test',
      summary: 'The queue regression needs execution.',
      nextAction: 'Reconnect the execution session, then retry.',
      owner: 'oracle' as const,
      status: 'blocked' as const,
      blockedReason: 'Execution stopped without verified completion.',
      sourceEventIds: ['a'.repeat(64)],
      attempts: [{
        id: 'attempt-old',
        requestId: 'request-old',
        managerMessageId: 'manager-old',
        status: 'failed' as const,
        sessionRefs: [],
        error: 'Execution backend unavailable.',
      }, {
        id: 'attempt-a',
        requestId: 'request-a',
        managerMessageId: 'manager-a',
        status: 'blocked' as const,
        sessionRefs: [{ computerId: 'computer-a', sessionId: 'execution-a' }],
        error: 'Execution stopped without verified completion.',
      }],
      evidence: [{
        id: 'evidence-a',
        kind: 'test' as const,
        label: 'pnpm vitest run queue',
        status: 'failed' as const,
        result: '1 test failed',
      }],
      createdAt: '2026-10-29T04:00:00.000Z',
      updatedAt: '2026-10-29T04:10:00.000Z',
    }
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, tasks: [blockedTask] })
    vi.mocked(dispatchDreamerTask).mockResolvedValue({
      ...ready,
      tasks: [{ ...blockedTask, revision: 5, status: 'queued' as const }],
    })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    expect(screen.getByText(blockedTask.blockedReason)).toBeInTheDocument()
    fireEvent.click(screen.getByText('Execution evidence (1)'))
    expect(screen.getByText('1 test failed')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Attempt history (2)'))
    expect(screen.getByText(/Attempt 1: failed/)).toHaveTextContent('Execution backend unavailable.')
    expect(screen.getByRole('link', { name: 'Open session' })).toHaveAttribute(
      'href',
      '/?computer=computer-a&session=execution-a',
    )
    expect(screen.queryByRole('button', { name: 'Confirm completed' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(dispatchDreamerTask).toHaveBeenCalledWith(
      'oracle-task-a',
      { revision: 4, requestId: expect.any(String) },
    ))
    expect(await screen.findByText('queued · Oracle')).toBeInTheDocument()
  })

  it('reviews and confirms only trusted task completion evidence', async () => {
    const task = {
      id: 'oracle-task-a',
      revision: 6,
      title: 'Run the focused queue test',
      summary: 'The queue regression needs execution.',
      nextAction: 'Review the verified result.',
      owner: 'oracle' as const,
      status: 'review' as const,
      sourceEventIds: ['a'.repeat(64)],
      attempts: [{
        id: 'attempt-a',
        requestId: 'request-a',
        managerMessageId: 'manager-a',
        status: 'review' as const,
        sessionRefs: [{ computerId: 'computer-a', sessionId: 'execution-a' }],
      }],
      completionCandidate: {
        ...completionCandidate,
        attemptId: 'attempt-a',
        sessionId: 'execution-a',
      },
      createdAt: '2026-10-29T04:00:00.000Z',
      updatedAt: '2026-10-29T04:10:00.000Z',
    }
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, plan: undefined, tasks: [task] })
    vi.mocked(completeDreamerTask).mockResolvedValue({
      ...ready,
      tasks: [{ ...task, revision: 7, status: 'completed' as const }],
    })
    render(<DreamerMorningPlan />)
    fireEvent.click(await screen.findByText('Morning plan'))
    await screen.findByText('Follow-up work')
    expect(screen.getByText('No morning suggestions yet.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Review result' }))
    expect(screen.getByText('Verified execution result')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm completed' }))
    await waitFor(() => expect(completeDreamerTask).toHaveBeenCalledWith(
      'oracle-task-a',
      {
        revision: 6,
        attemptId: 'attempt-a',
        computerId: 'computer-a',
        sessionId: 'execution-a',
        sessionRevision: 7,
        messageId: 'completion-message',
        resultDigest: 'a'.repeat(64),
      },
    ))
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('investigates once with a canonical UUID when randomUUID is unavailable', async () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => bytes.forEach((_, index) => { bytes[index] = index }),
    })
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(updateDreamerPlan).mockResolvedValue({ ...ready, revision: 4 })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    fireEvent.click(screen.getByRole('button', { name: 'Ask Oracle to investigate' }))

    await waitFor(() => expect(updateDreamerPlan).toHaveBeenCalledTimes(1))
    expect(updateDreamerPlan).toHaveBeenCalledWith({
      revision: 3,
      planId: 'daily-plan',
      investigate: {
        itemId: 'a',
        requestId: '00010203-0405-4607-8809-0a0b0c0d0e0f',
      },
    })
  })

  it('dispatches once with a canonical UUID when randomUUID is unavailable', async () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => bytes.forEach((_, index) => { bytes[index] = index }),
    })
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, tasks: [dispatchableTask] })
    vi.mocked(dispatchDreamerTask).mockResolvedValue({
      ...ready,
      tasks: [{ ...dispatchableTask, revision: 5 }],
    })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    fireEvent.click(screen.getByRole('button', { name: 'Start work' }))

    await waitFor(() => expect(dispatchDreamerTask).toHaveBeenCalledTimes(1))
    expect(dispatchDreamerTask).toHaveBeenCalledWith('oracle-task-a', {
      revision: 4,
      requestId: '00010203-0405-4607-8809-0a0b0c0d0e0f',
    })
  })

  it('prefers randomUUID for a successful dispatch on secure origins', async () => {
    const randomUUID = vi.fn(() => '123e4567-e89b-42d3-a456-426614174000')
    vi.stubGlobal('crypto', {
      randomUUID,
      getRandomValues: vi.fn(() => { throw new Error('fallback should not run') }),
    })
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, tasks: [dispatchableTask] })
    vi.mocked(dispatchDreamerTask).mockResolvedValue({
      ...ready,
      tasks: [{ ...dispatchableTask, revision: 5 }],
    })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    fireEvent.click(screen.getByRole('button', { name: 'Start work' }))

    await waitFor(() => expect(dispatchDreamerTask).toHaveBeenCalledTimes(1))
    expect(randomUUID).toHaveBeenCalledOnce()
    expect(dispatchDreamerTask).toHaveBeenCalledWith('oracle-task-a', {
      revision: 4,
      requestId: '123e4567-e89b-42d3-a456-426614174000',
    })
  })

  it('reports UUID generation failures and unlocks both actions for retry', async () => {
    vi.stubGlobal('crypto', {
      getRandomValues: () => { throw new Error('Entropy unavailable.') },
    })
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, tasks: [dispatchableTask] })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    const investigate = screen.getByRole('button', { name: 'Ask Oracle to investigate' })
    fireEvent.click(investigate)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Secure random request IDs are unavailable in this browser. Check browser support and try again.',
    )
    expect(investigate).toBeEnabled()
    expect(updateDreamerPlan).not.toHaveBeenCalled()

    const dispatch = screen.getByRole('button', { name: 'Start work' })
    fireEvent.click(dispatch)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Secure random request IDs are unavailable in this browser. Check browser support and try again.',
    )
    expect(dispatch).toBeEnabled()
    expect(dispatchDreamerTask).not.toHaveBeenCalled()
  })

  it('reports rejected requests once and unlocks both actions for retry', async () => {
    vi.stubGlobal('crypto', {
      randomUUID: () => '123e4567-e89b-42d3-a456-426614174000',
    })
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, tasks: [dispatchableTask] })
    vi.mocked(updateDreamerPlan).mockRejectedValue(new Error('Investigation failed. Try again.'))
    vi.mocked(dispatchDreamerTask).mockRejectedValue(new Error('Dispatch failed. Try again.'))
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    fireEvent.click(screen.getByRole('button', { name: 'Ask Oracle to investigate' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Investigation failed. Try again.')
    expect(screen.getByRole('button', { name: 'Ask Oracle to investigate' })).toBeEnabled()
    expect(updateDreamerPlan).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Start work' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Dispatch failed. Try again.')
    expect(screen.getByRole('button', { name: 'Start work' })).toBeEnabled()
    expect(dispatchDreamerTask).toHaveBeenCalledTimes(1)
  })

  it('replays the original investigation after losing its response from the stale plan', async () => {
    const firstRequest = '123e4567-e89b-42d3-a456-426614174000'
    const nextRequest = '123e4567-e89b-42d3-a456-426614174001'
    vi.stubGlobal('crypto', {
      randomUUID: vi.fn().mockReturnValueOnce(firstRequest).mockReturnValue(nextRequest),
    })
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(updateDreamerPlan)
      .mockRejectedValueOnce(new Error('Investigation response lost.'))
      .mockResolvedValueOnce({
        ...ready,
        revision: 4,
        plan: {
          ...plan,
          items: [{ ...plan.items[0], status: 'skipped', taskId: dispatchableTask.id }, plan.items[1]],
        },
        tasks: [{ ...dispatchableTask, status: 'failed' }],
      })
      .mockResolvedValueOnce({ ...ready, revision: 5 })
      .mockResolvedValueOnce({ ...ready, revision: 6 })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    fireEvent.click(screen.getByRole('button', { name: 'Ask Oracle to investigate' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Investigation response lost.')
    fireEvent.click(screen.getByRole('button', { name: 'Ask Oracle to investigate' }))
    await screen.findByText('Follow-up work')

    const original = {
      revision: 3, planId: plan.id, investigate: { itemId: 'a', requestId: firstRequest },
    }
    expect(updateDreamerPlan).toHaveBeenNthCalledWith(1, original)
    expect(updateDreamerPlan).toHaveBeenNthCalledWith(2, original)

    fireEvent.click(screen.getByRole('button', { name: 'Restore Review failed session' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ask Oracle to investigate' }))
    await waitFor(() => expect(updateDreamerPlan).toHaveBeenNthCalledWith(4, {
      revision: 5, planId: plan.id, investigate: { itemId: 'a', requestId: nextRequest },
    }))
  })

  it('retries an unconfirmed investigation with its original ID and the refreshed revision', async () => {
    vi.mocked(getDreamer).mockResolvedValueOnce(ready).mockResolvedValue({ ...ready, revision: 4 })
    vi.mocked(updateDreamerPlan)
      .mockRejectedValueOnce(new Error('Investigation response lost.'))
      .mockResolvedValueOnce({ ...ready, revision: 5 })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    const investigate = screen.getByRole('button', { name: 'Ask Oracle to investigate' })
    fireEvent.click(investigate)
    expect(await screen.findByRole('alert')).toHaveTextContent('Investigation response lost.')
    const requestId = vi.mocked(updateDreamerPlan).mock.calls[0]?.[0].investigate?.requestId
    expect(requestId).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh morning plan' }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())

    fireEvent.click(investigate)
    await waitFor(() => expect(updateDreamerPlan).toHaveBeenLastCalledWith({
      revision: 4, planId: plan.id, investigate: { itemId: 'a', requestId },
    }))
  })

  it.each([
    ['investigation', 'Ask Oracle to investigate'],
    ['dispatch', 'Start work'],
  ])('does not let a refresh started before a failed %s erase its error', async (action, button) => {
    const loaded = { ...ready, tasks: [dispatchableTask] }
    vi.mocked(getDreamer).mockResolvedValue(loaded)
    const failure = new Error(`${action} failed. Try again.`)
    vi.mocked(updateDreamerPlan).mockRejectedValue(failure)
    vi.mocked(dispatchDreamerTask).mockRejectedValue(failure)
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    let finish!: (value: typeof loaded) => void
    vi.mocked(getDreamer).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh morning plan' }))
    fireEvent.click(screen.getByRole('button', { name: button }))
    expect(await screen.findByRole('alert')).toHaveTextContent(failure.message)

    await act(async () => { finish(loaded) })
    expect(screen.getByRole('alert')).toHaveTextContent(failure.message)
    expect(screen.getByRole('button', { name: button })).toBeEnabled()
    expect(screen.queryByRole('status', { name: 'Dreamer data freshness' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Refresh morning plan' }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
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

  it('lets the user complete or dismiss user-owned follow-up work', async () => {
    const userTask = {
      id: 'oracle-task-user',
      revision: 2,
      title: 'Choose the production window',
      summary: 'Oracle needs an explicit decision.',
      nextAction: 'Choose the rollout window.',
      owner: 'user' as const,
      status: 'ready' as const,
      sourceEventIds: ['d'.repeat(64)],
      attempts: [],
      createdAt: '2026-10-29T04:00:00.000Z',
      updatedAt: '2026-10-29T04:00:00.000Z',
    }
    vi.mocked(getDreamer).mockResolvedValue({
      ...ready,
      tasks: [userTask],
    })
    vi.mocked(resolveDreamerTask)
      .mockResolvedValueOnce({
        ...ready,
        tasks: [{ ...userTask, revision: 3, status: 'completed' as const }],
      })
      .mockResolvedValueOnce({
        ...ready,
        tasks: [{ ...userTask, revision: 3, status: 'dismissed' as const }],
      })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    fireEvent.click(screen.getByRole('button', { name: 'Mark complete' }))
    await waitFor(() => expect(resolveDreamerTask).toHaveBeenCalledWith(
      userTask.id,
      { revision: userTask.revision, status: 'completed' },
    ))
    expect(await screen.findByText('completed · Needs you')).toBeInTheDocument()

    vi.mocked(getDreamer).mockResolvedValue({
      ...ready,
      tasks: [userTask],
    })
    await act(async () => {
      window.dispatchEvent(new Event('agentic-remote:authoritative-refresh'))
    })
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    await waitFor(() => expect(resolveDreamerTask).toHaveBeenLastCalledWith(
      userTask.id,
      { revision: userTask.revision, status: 'dismissed' },
    ))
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

  it('shows a dated priority list and honest coverage without claiming task completion', async () => {
    vi.mocked(getDreamer).mockResolvedValue(ready)
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    expect(screen.getByText(/2026-10-29/)).toBeInTheDocument()
    expect(screen.getByText('Durable todos unavailable.')).toBeInTheDocument()
    expect(screen.getByText(/2 additional candidates/)).toBeInTheDocument()
    expect(screen.getByText(/Suggestions are observations, not proof that work ran/)).toBeInTheDocument()
    const items = within(screen.getByRole('list', { name: 'Dreamer priorities' })).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Review failed session')
    expect(items[1]).toHaveTextContent('Review remembered decision')
  })

  it('requires explicit confirmation before applying authoritative session completion evidence', async () => {
    const proposed = {
      ...ready,
      plan: {
        ...plan,
        items: [{
          ...plan.items[0],
          source: 'carry' as const,
          computerId: 'computer-a',
          sessionId: 'session-a',
          completionCandidate,
        }, plan.items[1]],
      },
    }
    const completed = {
      ...proposed,
      revision: 4,
      plan: {
        ...proposed.plan,
        items: [{
          ...proposed.plan.items[0],
          status: 'done' as const,
          completionCandidate: undefined,
          completion: {
            ...completionCandidate,
            summary: undefined,
            confirmedAt: '2026-10-29T04:00:00.000Z',
          },
        }, plan.items[1]],
      },
    }
    vi.mocked(getDreamer).mockResolvedValue(proposed)
    vi.mocked(updateDreamerPlan).mockResolvedValue(completed)
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    const sessionItem = within(screen.getByRole('list', {
      name: 'Dreamer priorities',
    })).getAllByRole('listitem')[0]

    expect(within(sessionItem).queryByRole('button', { name: 'Done' })).toBeNull()
    fireEvent.click(within(sessionItem).getByRole('button', {
      name: 'Review completion evidence for Review failed session',
    }))
    expect(within(sessionItem).getByText(/requested change passed/)).toBeInTheDocument()
    expect(sessionItem).toHaveTextContent('computer-a / session-a · revision 7')
    fireEvent.click(within(sessionItem).getByRole('button', {
      name: 'Confirm Review failed session completed',
    }))

    await screen.findByRole('button', { name: 'Restore Review failed session' })
    expect(updateDreamerPlan).toHaveBeenCalledWith({
      revision: 3,
      planId: 'daily-plan',
      completion: {
        itemId: 'a',
        computerId: 'computer-a',
        sessionId: 'session-a',
        sessionRevision: 7,
        messageId: 'completion-message',
        resultDigest: 'a'.repeat(64),
      },
    })
  })

  it('does not offer completion for unverified session text', async () => {
    vi.mocked(getDreamer).mockResolvedValue(ready)
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    const items = within(screen.getByRole('list', {
      name: 'Dreamer priorities',
    })).getAllByRole('listitem')
    expect(within(items[0]).queryByRole('button', { name: 'Done' })).toBeNull()
    expect(within(items[0]).queryByRole('button', {
      name: /completion evidence/i,
    })).toBeNull()
    expect(within(items[1]).getByRole('button', { name: 'Done' })).toBeEnabled()
  })

  it('distinguishes an unavailable completion source from unverified text', async () => {
    vi.mocked(getDreamer).mockResolvedValue({
      ...ready,
      plan: {
        ...plan,
        items: [{
          ...plan.items[0],
          computerId: 'computer-a',
          sessionId: '51a9d338-ec8f-4f3f-9f56-2de6c43519f7',
          completionSourceUnavailable: true,
          sourceState: 'unavailable' as const,
          sourceStateReason: 'The owning session is offline or unavailable. Reconnect it, then refresh.',
        }],
      },
    })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    expect(screen.getByText(/owning session is offline or unavailable/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry evidence for Review failed session' }))
      .toBeEnabled()
    expect(screen.getByRole('button', { name: 'Refresh morning plan' })).toBeEnabled()
  })

  it.each([
    ['desktop', 1440],
    ['phone', 390],
  ])('renders one authoritative review card with its full identity on %s', async (_layout, width) => {
    const previousWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
    vi.mocked(getDreamer).mockResolvedValue({
      ...ready,
      plan: {
        ...plan,
        items: [{
          ...plan.items[0],
          label: 'Session is waiting',
          reason: 'Authoritative session state reports that input is required.',
          computerId: 'computer-a',
          sessionId: '5932eac7-7370-4b17-a539-0cadf719f34b',
          sourceState: 'pending' as const,
          sourceStateReason: 'No verified root task completion is available. Resolve the session, then refresh.',
        }],
      },
    })
    try {
      render(<DreamerMorningPlan />)
      await openMorningPlan()
      const items = within(screen.getByRole('list', {
        name: 'Dreamer priorities',
      })).getAllByRole('listitem')
      expect(items).toHaveLength(1)
      expect(items[0]).toHaveTextContent(
        'computer-a / 5932eac7-7370-4b17-a539-0cadf719f34b',
      )
      expect(items[0]).toHaveTextContent(/No verified root task completion/)
      expect(items[0]).not.toHaveTextContent('Open session review')
      expect(items[0]).not.toHaveTextContent('Journal metadata reports an open session')
    } finally {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        value: previousWidth,
      })
    }
  })

  it('retries authoritative evidence without duplicating the review card or replaying an edit', async () => {
    const sessionId = '1b31e2dd-8810-46fc-884a-a3532b5b9148'
    vi.mocked(getDreamer)
      .mockResolvedValueOnce({
        ...ready,
        plan: {
          ...plan,
          items: [{
            ...plan.items[0],
            computerId: 'computer-a',
            sessionId,
            completionSourceUnavailable: true,
            sourceState: 'unavailable' as const,
            sourceStateReason: 'The owning session is offline or unavailable. Reconnect it, then refresh.',
          }],
        },
      })
      .mockResolvedValueOnce({
        ...ready,
        revision: 4,
        plan: {
          ...plan,
          items: [{
            ...plan.items[0],
            computerId: 'computer-a',
            sessionId,
            completionCandidate: {
              ...completionCandidate,
              sessionId,
            },
            sourceState: 'verified-completion' as const,
            sourceStateReason: 'Review the verified result before confirming completion.',
          }],
        },
      })

    render(<DreamerMorningPlan />)
    await openMorningPlan()
    fireEvent.click(screen.getByRole('button', {
      name: 'Retry evidence for Review failed session',
    }))

    expect(await screen.findByRole('button', {
      name: 'Review completion evidence for Review failed session',
    })).toBeEnabled()
    expect(within(screen.getByRole('list', {
      name: 'Dreamer priorities',
    })).getAllByRole('listitem')).toHaveLength(1)
    expect(updateDreamerPlan).not.toHaveBeenCalled()
  })

  it('persists exact reordered IDs using the current plan and revision', async () => {
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(updateDreamerPlan).mockResolvedValue({
      ...ready, revision: 4, plan: { ...plan, items: [plan.items[1], plan.items[0]] },
    })
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    fireEvent.click(screen.getByRole('button', { name: 'Move Review remembered decision up' }))
    await waitFor(() => {
      expect(within(screen.getByRole('list', { name: 'Dreamer priorities' })).getAllByRole('listitem')[0])
        .toHaveTextContent('Review remembered decision')
    })
    expect(updateDreamerPlan).toHaveBeenCalledWith({ revision: 3, planId: 'daily-plan', order: ['b', 'a'] })
  })

  it.each(['done', 'skipped'] as const)('persists %s only in the plan and offers restore', async (status) => {
    const targetIndex = status === 'done' ? 1 : 0
    const target = plan.items[targetIndex]
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(updateDreamerPlan).mockResolvedValue({
      ...ready,
      revision: 4,
      plan: {
        ...plan,
        items: plan.items.map((item, index) =>
          index === targetIndex ? { ...item, status } : item),
      },
    })
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    const item = within(screen.getByRole('list', { name: 'Dreamer priorities' }))
      .getAllByRole('listitem')[targetIndex]
    fireEvent.click(within(item).getByRole('button', { name: status === 'done' ? 'Done' : 'Skip' }))
    await screen.findByRole('button', { name: `Restore ${target.label}` })
    expect(updateDreamerPlan).toHaveBeenCalledWith({
      revision: 3, planId: 'daily-plan', item: { id: target.id, status },
    })
    vi.mocked(updateDreamerPlan).mockResolvedValue({ ...ready, revision: 5 })
    fireEvent.click(screen.getByRole('button', { name: `Restore ${target.label}` }))
    await waitFor(() => expect(updateDreamerPlan).toHaveBeenLastCalledWith({
      revision: 4, planId: 'daily-plan', item: { id: target.id, status: 'pending' },
    }))
  })

  it('can investigate a restored session suggestion with a fresh task identity', async () => {
    const investigatedItem = {
      ...plan.items[0],
      status: 'skipped' as const,
      computerId: 'computer-a',
      sessionId: 'session-a',
      taskId: 'oracle-task-old',
    }
    const investigated = {
      ...ready,
      revision: 4,
      plan: { ...plan, items: [investigatedItem, plan.items[1]] },
    }
    const restored = {
      ...investigated,
      revision: 5,
      plan: {
        ...investigated.plan,
        items: [{ ...investigatedItem, status: 'pending' as const, taskId: undefined }, plan.items[1]],
      },
    }
    vi.mocked(getDreamer).mockResolvedValue(investigated)
    vi.mocked(updateDreamerPlan)
      .mockResolvedValueOnce(restored)
      .mockResolvedValueOnce({
        ...restored,
        revision: 6,
        plan: {
          ...restored.plan,
          items: [{
            ...investigatedItem,
            taskId: 'oracle-task-new',
          }, plan.items[1]],
        },
      })
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    fireEvent.click(screen.getByRole('button', { name: 'Restore Review failed session' }))
    const investigate = await screen.findByRole('button', { name: 'Ask Oracle to investigate' })
    fireEvent.click(investigate)

    await waitFor(() => expect(updateDreamerPlan).toHaveBeenLastCalledWith({
      revision: 5,
      planId: 'daily-plan',
      investigate: {
        itemId: 'a',
        requestId: expect.any(String),
      },
    }))
  })

  it('refreshes stale plans and does not replay a conflicting action', async () => {
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(updateDreamerPlan).mockRejectedValue(new DreamerApiError('Stale plan.', 409))
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, revision: 8, plan: { ...plan, items: [plan.items[1]] } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Done' })[0])
    expect(await screen.findByRole('alert')).toHaveTextContent(/changed elsewhere/)
    expect(screen.queryByText('Review failed session')).not.toBeInTheDocument()
    expect(updateDreamerPlan).toHaveBeenCalledTimes(1)
  })

  it('shows unavailable and failed-run states explicitly', async () => {
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, available: false, lastError: 'Dreamer storage is unavailable.' })
    render(<DreamerSettings />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Dreamer storage is unavailable.')
    expect(screen.queryByRole('button', { name: 'Save Dreamer' })).not.toBeInTheDocument()
  })

  it('keeps a retained plan read-only when storage becomes unavailable', async () => {
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, available: false, lastError: 'Dreamer storage is unavailable.' })
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    expect(screen.getAllByRole('button', { name: 'Done' })[0]).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Review failed session down' })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('Dreamer storage is unavailable.')
  })

  it('updates an already open morning view after settings enable Dreamer', async () => {
    render(<><DreamerSettings /><DreamerMorningPlan /></>)
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Enable Dreamer' }))
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(saveDreamerSettings).mockResolvedValue(ready)
    fireEvent.click(screen.getByRole('button', { name: 'Save Dreamer' }))
    fireEvent.click(await screen.findByText('Morning plan'))
    expect(await screen.findByText('Review failed session')).toBeInTheDocument()
  })

  it('refreshes overnight plans while Oracle stays open without executing an action', async () => {
    vi.useFakeTimers()
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, plan: undefined })
    render(<DreamerMorningPlan />)
    await act(async () => undefined)
    vi.mocked(getDreamer).mockResolvedValue({ ...ready, revision: 4 })
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
    expect(screen.getByText('Review failed session')).toBeInTheDocument()
    expect(updateDreamerPlan).not.toHaveBeenCalled()
  })

  it('refreshes on the authoritative app signal and keeps stale plan data visible on failure', async () => {
    vi.mocked(getDreamer).mockResolvedValueOnce(ready)
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    vi.mocked(getDreamer).mockRejectedValueOnce(new Error('Hub offline.'))
    await act(async () => {
      window.dispatchEvent(new Event('agentic-remote:authoritative-refresh'))
    })

    expect(getDreamer).toHaveBeenCalledTimes(2)
    expect(screen.getByText('Review failed session')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Dreamer data freshness' }))
      .toHaveTextContent('Data may be stale')
    expect(screen.getByRole('alert')).toHaveTextContent('Hub offline.')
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

  it('settles the authoritative refresh while an open view still shows Dreamer unavailable', async () => {
    vi.mocked(getDreamer).mockResolvedValueOnce(ready)
    render(<DreamerMorningPlan />)
    await openMorningPlan()

    vi.mocked(getDreamer).mockRejectedValueOnce(
      new DreamerApiError('Dreamer is unavailable. Try refreshing later.', 503),
    )
    await act(async () => {
      await expect(dispatchAuthoritativeRefresh()).resolves.toBeUndefined()
    })

    expect(screen.getByText('Review failed session')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Dreamer data freshness' }))
      .toHaveTextContent('Data may be stale')
    expect(screen.getByRole('alert'))
      .toHaveTextContent('Dreamer is unavailable. Try refreshing later.')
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

  it('does not replace a saved edit with an older delayed refresh response', async () => {
    vi.mocked(getDreamer).mockResolvedValue(ready)
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    let release!: (snapshot: typeof ready) => void
    vi.mocked(getDreamer).mockImplementationOnce(() => new Promise((resolve) => { release = resolve }))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh morning plan' }))
    vi.mocked(updateDreamerPlan).mockResolvedValue({
      ...ready, revision: 4, plan: { ...plan, items: [{ ...plan.items[0], status: 'done' }, plan.items[1]] },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Done' })[0])
    await screen.findByRole('button', { name: 'Restore Review failed session' })
    await act(async () => { release(ready) })
    expect(screen.getByRole('button', { name: 'Restore Review failed session' })).toBeInTheDocument()
  })

  it('locks stale edits after 503 and clears the error only after successful refresh', async () => {
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(updateDreamerPlan).mockRejectedValue(new DreamerApiError('Storage offline.', 503))
    render(<DreamerMorningPlan />)
    await openMorningPlan()
    fireEvent.click(screen.getAllByRole('button', { name: 'Done' })[0])
    expect(await screen.findByRole('alert')).toHaveTextContent('Storage offline.')
    expect(screen.getAllByRole('button', { name: 'Done' })[0]).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh morning plan' }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(screen.getAllByRole('button', { name: 'Done' })[0]).toBeEnabled()
  })

  it.each(['timer', 'focus'])('clears a recovered action error after %s refresh', async (trigger) => {
    vi.useFakeTimers()
    vi.mocked(getDreamer).mockResolvedValue(ready)
    vi.mocked(updateDreamerPlan).mockRejectedValue(new DreamerApiError('Storage offline.', 503))
    render(<DreamerMorningPlan />)
    await act(async () => undefined)
    fireEvent.click(screen.getByText('Morning plan'))
    await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: 'Done' })[0]) })
    expect(screen.getByRole('alert')).toHaveTextContent('Storage offline.')
    await act(async () => {
      if (trigger === 'timer') await vi.advanceTimersByTimeAsync(30_000)
      else window.dispatchEvent(new Event('focus'))
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Done' })[0]).toBeEnabled()
    expect(updateDreamerPlan).toHaveBeenCalledTimes(1)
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

    it('shows in the morning plan when session progress was updated', async () => {
      vi.mocked(getDreamer).mockResolvedValue({
        ...ready,
        progress: {
          refreshedAt: '2026-10-28T09:00:00.000Z',
          nextRefreshAt,
          staleComputers: ['prod-node'],
          error: 'Dreamer could not refresh session progress.',
        },
      })
      render(<DreamerMorningPlan />)
      await openMorningPlan()

      expect(screen.getByText(/Session progress updated/)).toHaveTextContent(
        `Session progress updated ${local('2026-10-28T09:00:00.000Z', { month: 'short', day: 'numeric' })}.`,
      )
      expect(screen.queryByText(/next refresh/)).not.toBeInTheDocument()
      expect(screen.getByText(/unreachable computers: prod-node\./)).toBeInTheDocument()
      expect(screen.getByText('Dreamer could not refresh session progress.')).toBeInTheDocument()
    })

    it('shows no session progress in the morning plan while it is absent', async () => {
      vi.mocked(getDreamer).mockResolvedValue(ready)
      render(<DreamerMorningPlan />)
      await openMorningPlan()

      expect(screen.queryByText(/session progress/i)).not.toBeInTheDocument()
    })
  })
})
