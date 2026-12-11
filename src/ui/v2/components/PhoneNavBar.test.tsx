// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { SettingsPageNavigationContext } from '../../../settings/settings-page-navigation'
import { PhoneNavBar } from './PhoneNavBar'

afterEach(cleanup)

it('orders the phone navigation buttons from Settings to New session', () => {
  const actions = { onOracle: vi.fn(), onSessions: vi.fn(), onSettings: vi.fn(), onNewSession: vi.fn() }
  render(<PhoneNavBar {...actions}
    oracle={{ available: true, status: 'idle', unread: false, queued: 0 }}
    needsCount={0} oracleOpen={false} sessionsOpen={false} />)

  expect(screen.getAllByRole('button')).toEqual([
    screen.getByRole('button', { name: 'Settings' }),
    screen.getByRole('button', { name: 'Sessions' }),
    screen.getByRole('button', { name: 'Oracle' }),
    screen.getByRole('button', { name: 'New session' }),
  ])
})

it('offers navigation and starts New session only on activation', () => {
  const actions = { onOracle: vi.fn(), onSessions: vi.fn(), onSettings: vi.fn(), onNewSession: vi.fn() }
  render(<PhoneNavBar {...actions}
    oracle={{ available: true, status: 'working', unread: true, queued: 0 }}
    needsCount={0} oracleOpen={false} sessionsOpen={false} />)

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
    needsCount={0} oracleOpen={false} sessionsOpen={true} onOracle={onOracle}
    onSessions={vi.fn()} onSettings={vi.fn()} onNewSession={vi.fn()} />)
  const oracle = screen.getByRole<HTMLButtonElement>('button', { name: 'Oracle, unavailable' })
  expect(oracle.disabled).toBe(true)
  fireEvent.click(oracle)
  expect(onOracle).not.toHaveBeenCalled()
})

it('shows a live Sessions badge with an accessible count without changing the button name', () => {
  const actions = { onOracle: vi.fn(), onSessions: vi.fn(), onSettings: vi.fn(), onNewSession: vi.fn() }
  const bar = (needsCount: number) => <PhoneNavBar {...actions}
    oracle={{ available: true, status: 'idle', unread: false, queued: 0 }}
    needsCount={needsCount} oracleOpen={false} sessionsOpen={false} />
  const { rerender } = render(bar(2))
  const sessions = screen.getByRole('button', { name: 'Sessions' })
  expect(sessions.getAttribute('aria-describedby')).toBeTruthy()
  expect(screen.getByText('2', { exact: true }).getAttribute('aria-hidden')).toBe('true')
  expect(screen.getByText('2 sessions need you').hasAttribute('hidden')).toBe(true)
  fireEvent.click(sessions)
  expect(actions.onSessions).toHaveBeenCalledOnce()

  rerender(bar(1))
  expect(screen.getByText('1 session needs you')).toBeTruthy()
  rerender(bar(0))
  expect(sessions.hasAttribute('aria-describedby')).toBe(false)
  expect(screen.queryByText(/sessions? needs? you/)).toBeNull()
})

it('marks only Settings as current even if Oracle remains open behind it', () => {
  const actions = { onOracle: vi.fn(), onSessions: vi.fn(), onSettings: vi.fn(), onNewSession: vi.fn() }
  render(<SettingsPageNavigationContext.Provider value={true}>
    <PhoneNavBar {...actions}
      oracle={{ available: true, status: 'idle', unread: false, queued: 0 }}
      needsCount={0} oracleOpen={true} sessionsOpen={false} />
  </SettingsPageNavigationContext.Provider>)
  const bar = screen.getByRole('navigation', { name: 'Phone navigation' }).parentElement
  expect(bar?.hasAttribute('data-settings-active')).toBe(true)
  expect(screen.getByRole('button', { name: 'Settings' }).getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('button', { name: 'Sessions' }).hasAttribute('aria-current')).toBe(false)
  expect(screen.getByRole('button', { name: 'Oracle' }).getAttribute('aria-expanded')).toBe('false')
})
