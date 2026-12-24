// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultHubFeatureFlags, effectivePreviewFeatures, type PreviewFeatures } from '../../../../shared/feature-flags'
import { PreviewFeaturesContext } from '../../../preview-features'
import type { OracleIndicator } from '../../../ManagerAssistant'
import { DesktopRail } from './DesktopRail'

afterEach(cleanup)

const allFlags = { notificationCenter: true, hostMonitor: true, scheduler: true }

function rail(order: readonly string[] | undefined, preferences: PreviewFeatures = {
  uiV2: true, hostMonitorView: true, notificationPanel: true, schedulerView: true,
}, oracle: Partial<OracleIndicator> = { available: true }) {
  const hubFlags = { ...defaultHubFeatureFlags, ...allFlags }
  return render(<PreviewFeaturesContext value={{
    preferences, hubFlags, effective: effectivePreviewFeatures(preferences, hubFlags), set: vi.fn(),
  }}>
    <DesktopRail brandIcon="/icon.svg" knowledgeOpen={false} oracleOpen={false} order={order} unreadCount={3}
      oracle={{ available: false, status: 'idle', unread: false, queued: 0, ...oracle }}
      onKnowledge={vi.fn()} onManageComputers={vi.fn()} onNewSession={vi.fn()} onOpen={vi.fn()} onOracle={vi.fn()}
      onRecentlyClosed={vi.fn()} onSessions={vi.fn()} onSettings={vi.fn()} />
  </PreviewFeaturesContext>)
}

function names(container: HTMLElement, selector: string) {
  return within(container.querySelector<HTMLElement>(selector)!).getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
}

it('puts Oracle right after Sessions and keeps the hub actions pinned at the bottom', () => {
  const { container } = rail(undefined)
  expect(names(container, '.v2-rail__primary')).toEqual([
    'Sessions', 'Oracle', 'Knowledge', 'Recently closed', 'Host monitor', 'Notifications, 3 unread', 'Scheduler',
  ])
  expect(names(container, '.shell-rail__footer')).toEqual(['Manage computers', 'App settings'])
  expect(container.querySelector('.v2-rail__primary')?.firstElementChild?.tagName).toBe('IMG')
})

it('follows a saved order, filling in entries it does not name', () => {
  const { container } = rail(['scheduler', 'knowledge', 'future-entry', 'sessions'])
  expect(names(container, '.v2-rail__primary')).toEqual([
    'Scheduler', 'Knowledge', 'Recently closed', 'Host monitor', 'Notifications, 3 unread', 'Sessions', 'Oracle',
  ])
})

it('leaves out entries that are off without moving the rest', () => {
  const { container } = rail(['notifications', 'oracle', 'sessions'], { uiV2: true, schedulerView: true }, {
    available: false, confirmedUnavailable: true, unavailableReason: 'Oracle is turned off on this hub.',
  })
  expect(names(container, '.v2-rail__primary')).toEqual(['Scheduler', 'Knowledge', 'Recently closed', 'Sessions'])
  expect(screen.queryByRole('button', { name: /Notifications/ })).toBeNull()
})

it("holds Oracle's place until the hub says whether it is available, so nothing below it moves", () => {
  const { container } = rail(undefined, undefined, { available: false })
  expect(names(container, '.v2-rail__primary').slice(0, 3)).toEqual(['Sessions', 'Oracle, unavailable', 'Knowledge'])
  expect(screen.getByRole('button', { name: 'Oracle, unavailable' })).toBeDisabled()

  // A failed load may still be retried, so the place stays, with the reason.
  cleanup()
  const failed = rail(undefined, undefined, { available: false, unavailableReason: 'Oracle could not be reached.' })
  expect(names(failed.container, '.v2-rail__primary')[1]).toBe('Oracle, unavailable')
  expect(screen.getByRole('button', { name: 'Oracle, unavailable' })).toHaveAccessibleDescription('Oracle could not be reached.')
})
