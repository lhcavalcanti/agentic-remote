// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultHubFeatureFlags, effectivePreviewFeatures, type PreviewFeatures } from '../../shared/feature-flags'
import { PreviewFeaturesContext } from '../preview-features'
import { RailOrderSetting } from './RailOrderSetting'
import { navigableSettingsSections, settingsSectionLabels, type SettingsSectionProps } from './sections'

afterEach(cleanup)

function Harness({ initial, onChange = vi.fn(), onReset = vi.fn(), preferences = { notificationPanel: true } }: {
  initial?: string[]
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
  it('lists the rail in its order, marking entries that are off', () => {
    render(<Harness />)
    expect(screen.getByRole('heading', { name: 'Rail order' })).toBeVisible()
    expect(entries()).toEqual([
      'Sessions', 'Oracle', 'Knowledge', 'Recently closed', 'Host monitor (off)', 'Notifications', 'Scheduler (off)',
    ])
    expect(screen.getByRole('button', { name: 'Move Sessions up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Scheduler down' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Oracle up' })).toBeEnabled()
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

    // At the top Move up is disabled, so focus goes to the entry's other move.
    fireEvent.click(screen.getByRole('button', { name: 'Move Knowledge up' }))
    expect(entries()[0]).toBe('Knowledge')
    expect(screen.getByRole('button', { name: 'Move Knowledge up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Knowledge down' })).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Knowledge moved to position 1 of 7.')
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

  it('is found in Interface only on the desktop rail', () => {
    const section = navigableSettingsSections.find((candidate) => candidate.id === 'settings-interface')!
    const props = { shortcuts: [] } as unknown as SettingsSectionProps
    expect(settingsSectionLabels(section, props)).not.toContain('Rail order')
    expect(settingsSectionLabels(section, {
      ...props, railOrder: { value: undefined, onChange: vi.fn(), onReset: vi.fn() },
    })).toEqual(expect.arrayContaining(['Rail order', 'Move up', 'Move down', 'Reset to default']))
  })
})
