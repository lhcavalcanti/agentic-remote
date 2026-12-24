// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultHubFeatureFlags, effectivePreviewFeatures, type PreviewFeatures } from '../../shared/feature-flags'
import { PreviewFeaturesContext } from '../preview-features'
import { Settings } from 'lucide-react'
import { RailOrderSetting } from './RailOrderSetting'
import { SettingsNavigation } from './SettingsNavigation'
import { navigableSettingsSections, settingsSectionLabels, type SettingsSectionProps } from './sections'

afterEach(cleanup)

function Harness({ initial, onChange = vi.fn(), onReset = vi.fn(), oracleOff, preferences = { notificationPanel: true } }: {
  initial?: string[]
  oracleOff?: boolean
  onChange?: (order: string[]) => void
  onReset?: () => void
  preferences?: PreviewFeatures
}) {
  const [value, setValue] = useState(initial)
  const hubFlags = { ...defaultHubFeatureFlags, notificationCenter: true }
  return <PreviewFeaturesContext value={{
    preferences, hubFlags, effective: effectivePreviewFeatures(preferences, hubFlags), set: vi.fn(),
  }}>
    <RailOrderSetting
      oracleOff={oracleOff}
      value={value}
      onChange={(order) => { onChange(order); setValue(order) }}
      onReset={() => { onReset(); setValue(undefined) }}
    />
  </PreviewFeaturesContext>
}

function entries() {
  return within(screen.getByRole('list', { name: 'Rail order' })).getAllByRole('listitem')
    .map((item) => item.querySelector('.rail-order__name')?.textContent)
}

describe('Rail order', () => {
  it('marks Oracle off only once the hub confirms it, not while it loads', () => {
    const { rerender } = render(<Harness />)
    expect(entries()[1]).toBe('Oracle')
    rerender(<Harness oracleOff />)
    expect(entries()[1]).toBe('Oracle (off)')
    expect(screen.getByRole('button', { name: 'Move Oracle up' })).toBeInTheDocument()
  })

  it('lists the rail in its order, marking entries that are off', () => {
    render(<Harness />)
    expect(screen.getByRole('heading', { name: 'Rail order' })).toBeVisible()
    expect(entries()).toEqual([
      'Sessions', 'Oracle', 'Knowledge', 'Recently closed', 'Host monitor (off)', 'Notifications', 'Scheduler (off)',
    ])
    expect(screen.getByRole('button', { name: 'Move Sessions up' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'Move Scheduler down' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'Move Oracle up' })).not.toHaveAttribute('aria-disabled')
  })

  it('moves an entry, keeps focus on it, and announces where it went', () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const up = screen.getByRole('button', { name: 'Move Knowledge up' })
    act(() => up.focus())
    fireEvent.click(up)
    expect(onChange).toHaveBeenLastCalledWith([
      'sessions', 'knowledge', 'oracle', 'recentlyClosed', 'host', 'notifications', 'scheduler',
    ])
    expect(entries().slice(0, 3)).toEqual(['Sessions', 'Knowledge', 'Oracle'])
    expect(screen.getByRole('button', { name: 'Move Knowledge up' })).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Knowledge moved to position 2 of 7.')

    // At the top Move up stays focused but unavailable, so a quick repeat
    // press does nothing rather than landing on Move down and moving it back.
    fireEvent.click(screen.getByRole('button', { name: 'Move Knowledge up' }))
    expect(entries()[0]).toBe('Knowledge')
    const top = screen.getByRole('button', { name: 'Move Knowledge up' })
    expect(top).toHaveAttribute('aria-disabled', 'true')
    expect(top).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Knowledge moved to position 1 of 7.')
    onChange.mockClear()
    fireEvent.click(top)
    fireEvent.click(top)
    expect(onChange).not.toHaveBeenCalled()
    expect(entries().slice(0, 2)).toEqual(['Knowledge', 'Sessions'])
    expect(top).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Move Scheduler down' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'Move Knowledge down' })).not.toHaveAttribute('aria-disabled')
  })

  it('keeps entries saved by a newer release when moving others', () => {
    const onChange = vi.fn()
    render(<Harness initial={['timeline', 'sessions', 'oracle', 'agenda', 'knowledge']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Move Knowledge up' }))
    expect(onChange).toHaveBeenLastCalledWith([
      'timeline', 'sessions', 'knowledge', 'oracle', 'agenda', 'recentlyClosed', 'host', 'notifications', 'scheduler',
    ])
  })

  it('reads a saved order through normalization and resets it to the default', () => {
    const onReset = vi.fn()
    render(<Harness initial={['scheduler', 'unknown', 'sessions', 'sessions']} onReset={onReset} />)
    expect(entries()[0]).toBe('Scheduler (off)')
    const reset = screen.getByRole('button', { name: 'Reset to default' })
    act(() => reset.focus())
    fireEvent.click(reset)
    expect(onReset).toHaveBeenCalledOnce()
    expect(entries()[0]).toBe('Sessions')
    expect(screen.getByRole('status')).toHaveTextContent('Rail order reset to default.')
    expect(reset).toHaveFocus()
  })

  it('names the list for VoiceOver, which drops unmarked lists, and is found by its move labels', () => {
    render(<SettingsNavigation
      sections={[{ id: 'interface', title: 'Interface', scope: 'hub', icon: Settings, searchLabels: ['Accent color', 'Rail order', 'Move up', 'Move down'], render: () => <>
        <section className="app-settings-section"><h4>Accent color</h4></section>
        <Harness />
      </> }]}
      sectionProps={{} as SettingsSectionProps}
    />)
    expect(screen.getByRole('list', { name: 'Rail order' })).toHaveAttribute('role', 'list')
    for (const query of ['move up', 'Move down']) {
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: query } })
      expect(screen.getByRole('heading', { name: 'Rail order' })).toBeVisible()
      expect(screen.queryByRole('heading', { name: 'Accent color' })).toBeNull()
    }
  })

  it('is found in Interface only on the desktop rail', () => {
    const section = navigableSettingsSections.find((candidate) => candidate.id === 'settings-interface')!
    const props = { shortcuts: [] } as unknown as SettingsSectionProps
    expect(settingsSectionLabels(section, props)).not.toContain('Rail order')
    expect(settingsSectionLabels(section, {
      ...props, railOrder: { value: undefined, onChange: vi.fn(), onReset: vi.fn() },
    })).toEqual(expect.arrayContaining(['Rail order', 'Move up', 'Move down', 'Reset to default']))
  })
})
