import { useState } from 'react'
import type { PushDeviceSummary } from '../../shared/contracts'

export type PushDeviceInventoryProps = {
  devices: PushDeviceSummary[] | undefined
  currentDeviceId?: string
  loading: boolean
  inventoryFailed: boolean
  busyDeviceId?: string
  error?: string
  message?: string
  onRename: (managementId: string, label: string) => Promise<void>
  onGenericChange: (managementId: string, generic: boolean) => Promise<void>
  onRevoke: (managementId: string) => Promise<void>
}

export function PushDeviceInventory({
  devices,
  currentDeviceId,
  loading,
  inventoryFailed,
  busyDeviceId,
  error,
  message,
  onRename,
  onGenericChange,
  onRevoke,
}: PushDeviceInventoryProps) {
  return (
    <section aria-labelledby="push-devices-heading" className="push-device-inventory">
      <div className="app-settings-section__title">
        <h4 id="push-devices-heading">Push devices</h4>
      </div>
      <p className="dialog-message">
        Detailed notifications are the default. Generic text changes only that
        device; notification scope, session mutes, and urgency still apply.
      </p>
      {loading ? <p className="dialog-message" role="status">Loading push devices…</p> : null}
      {!loading && !inventoryFailed && devices?.length === 0 ? (
        <p className="dialog-message">No push devices are enrolled.</p>
      ) : null}
      {devices?.length ? (
        <ul aria-label="Push devices" className="push-device-list">
          {devices.map((device) => (
            <PushDeviceRow
              busy={busyDeviceId === device.managementId}
              current={device.managementId === currentDeviceId}
              device={device}
              key={`${device.managementId}:${device.label}`}
              onGenericChange={onGenericChange}
              onRename={onRename}
              onRevoke={onRevoke}
            />
          ))}
        </ul>
      ) : null}
      <p className="dialog-message push-device-independence">
        Revoking push stops notifications to a browser but does not change
        gateway access. Removing gateway access blocks browser access to the
        hub but does not stop push notifications; manage it through your
        gateway’s access controls.
      </p>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {message ? <p className="app-settings-section__result" role="status">{message}</p> : null}
    </section>
  )
}

function PushDeviceRow({
  device,
  current,
  busy,
  onRename,
  onGenericChange,
  onRevoke,
}: {
  device: PushDeviceSummary
  current: boolean
  busy: boolean
  onRename: PushDeviceInventoryProps['onRename']
  onGenericChange: PushDeviceInventoryProps['onGenericChange']
  onRevoke: PushDeviceInventoryProps['onRevoke']
}) {
  const [label, setLabel] = useState(device.label)
  const normalizedLabel = label.trim()
  return (
    <li className="push-device">
      <div className="push-device__heading">
        <strong>{device.label}</strong>
        {current ? <span className="push-device__current">Current device</span> : null}
        <span className="push-device__privacy-state">
          {device.generic ? 'Generic text' : 'Detailed text'}
        </span>
      </div>
      <p className="push-device__id">
        <span>Management ID</span>
        <code>{device.managementId}</code>
      </p>
      <form
        className="push-device__rename"
        onSubmit={(event) => {
          event.preventDefault()
          void onRename(device.managementId, normalizedLabel)
        }}
      >
        <label className="field">
          <span>Device label</span>
          <input
            aria-label={`Device label for ${device.label}`}
            onChange={(event) =>
              setLabel(Array.from(event.target.value).slice(0, 64).join(''))}
            value={label}
          />
        </label>
        <button
          className="secondary-button"
          disabled={busy || !normalizedLabel || normalizedLabel === device.label}
          type="submit"
        >
          Save label
        </button>
      </form>
      <label className="push-device__generic">
        <input
          aria-label={`Use generic notification text for ${device.label}`}
          checked={device.generic}
          disabled={busy}
          onChange={(event) =>
            void onGenericChange(device.managementId, event.target.checked)}
          type="checkbox"
        />
        <span>Use generic notification text</span>
      </label>
      <button
        aria-label={`Revoke notifications for ${device.label}`}
        className="danger-button push-device__revoke"
        disabled={busy}
        onClick={() => void onRevoke(device.managementId)}
        type="button"
      >
        Revoke
      </button>
    </li>
  )
}
