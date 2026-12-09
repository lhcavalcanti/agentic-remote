// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PhoneNavBar } from './PhoneNavBar'

afterEach(cleanup)

it('offers navigation and starts New session only on activation', () => {
  const actions = { onOracle: vi.fn(), onSessions: vi.fn(), onSettings: vi.fn(), onNewSession: vi.fn() }
  render(<PhoneNavBar {...actions}
    oracle={{ available: true, status: 'working', unread: true, queued: 0 }}
    oracleOpen={false} sessionsOpen={false} />)

  const plus = screen.getByRole('button', { name: 'New session' })
  fireEvent.pointerDown(plus, { pointerType: 'touch' })
  expect(actions.onNewSession).not.toHaveBeenCalled()
  fireEvent.click(plus)
  expect(actions.onNewSession).toHaveBeenCalledOnce()

  const oracle = screen.getByRole('button', { name: 'Oracle, working, new reply' })
  fireEvent.click(oracle)
  fireEvent.click(screen.getByRole('button', { name: 'Sessions' }))
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
  expect(actions.onOracle).toHaveBeenCalledOnce()
  expect(actions.onSessions).toHaveBeenCalledOnce()
  expect(actions.onSettings).toHaveBeenCalledOnce()
  expect(actions.onNewSession).toHaveBeenCalledOnce()
})

it('keeps Oracle identified but unavailable when the hub does not offer it', () => {
  const onOracle = vi.fn()
  render(<PhoneNavBar oracle={{ available: false, status: 'idle', unread: false, queued: 0 }}
    oracleOpen={false} sessionsOpen={true} onOracle={onOracle}
    onSessions={vi.fn()} onSettings={vi.fn()} onNewSession={vi.fn()} />)
  const oracle = screen.getByRole<HTMLButtonElement>('button', { name: 'Oracle, unavailable' })
  expect(oracle.disabled).toBe(true)
  fireEvent.click(oracle)
  expect(onOracle).not.toHaveBeenCalled()
})
