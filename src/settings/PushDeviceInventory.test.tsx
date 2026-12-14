// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PushDeviceInventory } from './PushDeviceInventory'

afterEach(cleanup)

describe('PushDeviceInventory', () => {
  it('shows only safe inventory fields, marks the current device, and supports management actions', () => {
    const onRename = vi.fn(async () => undefined)
    const onGenericChange = vi.fn(async () => undefined)
    const onRevoke = vi.fn(async () => undefined)
    const managementId = 'c0d8c156-6c8c-4c48-b5a3-5474ea06cd8b'
    render(
      <PushDeviceInventory
        currentDeviceId={managementId}
        inventoryFailed={false}
        devices={[
          { managementId, label: 'Desk browser', generic: false },
          {
            managementId: '5c21fb2b-dad8-4942-b695-4f084025f205',
            label: 'Phone',
            generic: true,
          },
        ]}
        loading={false}
        onGenericChange={onGenericChange}
        onRename={onRename}
        onRevoke={onRevoke}
      />,
    )

    expect(screen.getAllByText('Management ID')).toHaveLength(2)
    expect(screen.getByText(managementId)).toBeInTheDocument()
    expect(screen.getByText('Current device')).toBeInTheDocument()
    expect(screen.getByText('Detailed text')).toBeInTheDocument()
    expect(screen.getByText('Generic text')).toBeInTheDocument()
    expect(screen.queryByText(/endpoint|encryption key|grant/i)).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('textbox', { name: 'Device label for Desk browser' }), {
      target: { value: 'Studio laptop' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Save label' })[0])
    expect(onRename).toHaveBeenCalledWith(managementId, 'Studio laptop')
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: 'Use generic notification text for Desk browser',
      }),
    )
    expect(onGenericChange).toHaveBeenCalledWith(managementId, true)
    fireEvent.click(screen.getByRole('button', { name: 'Revoke notifications for Desk browser' }))
    expect(onRevoke).toHaveBeenCalledWith(managementId)
    expect(
      within(screen.getByRole('region', { name: 'Push devices' })).getByText(
        /Removing gateway access blocks browser access to the hub but does not stop push notifications/,
      ),
    ).toBeInTheDocument()
  })

  it('allows 64 astral characters without counting their UTF-16 halves', () => {
    const label = '😀'.repeat(64)
    const onRename = vi.fn(async () => undefined)
    render(
      <PushDeviceInventory
        inventoryFailed={false}
        devices={[{
          managementId: 'c0d8c156-6c8c-4c48-b5a3-5474ea06cd8b',
          label: 'Desk browser',
          generic: false,
        }]}
        loading={false}
        onGenericChange={vi.fn(async () => undefined)}
        onRename={onRename}
        onRevoke={vi.fn(async () => undefined)}
      />,
    )

    const input = screen.getByRole('textbox', { name: 'Device label for Desk browser' })
    fireEvent.change(input, { target: { value: label } })
    expect(input).toHaveValue(label)
    fireEvent.click(screen.getByRole('button', { name: 'Save label' }))
    expect(onRename).toHaveBeenCalledWith(
      'c0d8c156-6c8c-4c48-b5a3-5474ea06cd8b',
      label,
    )
  })
})
