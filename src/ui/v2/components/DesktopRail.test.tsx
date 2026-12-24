// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultHubFeatureFlags, effectivePreviewFeatures, type PreviewFeatures } from '../../../../shared/feature-flags'
import { PreviewFeaturesContext } from '../../../preview-features'
import { DesktopRail } from './DesktopRail'

afterEach(cleanup)

const allFlags = { notificationCenter: true, hostMonitor: true, scheduler: true }

function rail(order: readonly string[] | undefined, preferences: PreviewFeatures = {
  uiV2: true, hostMonitorView: true, notificationPanel: true, schedulerView: true,
}, oracleAvailable = true) {
  const hubFlags = { ...defaultHubFeatureFlags, ...allFlags }
  return render(<PreviewFeaturesContext value={{
    preferences, hubFlags, effective: effectivePreviewFeatures(preferences, hubFlags), set: vi.fn(),
  }}>
    <DesktopRail brandIcon="/icon.svg" knowledgeOpen={false} oracleOpen={false} order={order} unreadCount={3}
      oracle={{ available: oracleAvailable, status: 'idle', unread: false, queued: 0 }}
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
  const { container } = rail(['notifications', 'oracle', 'sessions'], { uiV2: true, schedulerView: true }, false)
  expect(names(container, '.v2-rail__primary')).toEqual(['Scheduler', 'Knowledge', 'Recently closed', 'Sessions'])
  expect(screen.queryByRole('button', { name: /Notifications/ })).toBeNull()
})
