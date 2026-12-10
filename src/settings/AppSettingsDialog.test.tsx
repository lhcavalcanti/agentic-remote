// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { PushDeviceSummary } from '../../shared/contracts'
import { SubmissionError } from '../../shared/submission-error'
import { defaultHubFeatureFlags, effectivePreviewFeatures } from '../../shared/feature-flags'
import { getPushDevices, revokePushDevice } from '../api'
import { PreviewFeaturesContext } from '../preview-features'
import {
  activePushSubscription,
  claimPushDeviceSubscription,
  cleanupRevokedPushDevice,
  disablePushNotifications,
  enablePushNotifications,
  pushDeviceManagementId,
  pushSubscription,
  refreshPushDeviceSubscription,
} from '../pwa'
import { AppSettingsDialog } from './AppSettingsDialog'
import type { AppSettingsDialogProps } from './types'

vi.mock('../api', async (importOriginal) => ({
  ...await importOriginal<typeof import('../api')>(),
  getManager: vi.fn(async () => ({ available: false })),
  getPushDevices: vi.fn(),
  revokePushDevice: vi.fn(async () => undefined),
}))

vi.mock('../pwa', async (importOriginal) => ({
  ...await importOriginal<typeof import('../pwa')>(),
  pushNotificationsSupported: () => true,
  activePushSubscription: vi.fn(),
  claimPushDeviceSubscription: vi.fn(),
  cleanupRevokedPushDevice: vi.fn(async () => undefined),
  disablePushNotifications: vi.fn(async () => undefined),
  enablePushNotifications: vi.fn(),
  pushDeviceManagementId: vi.fn(),
  pushSubscription: vi.fn(async () => null),
  refreshPushDeviceSubscription: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

const noop = () => {}
const runtime = { model: '', reasoningEffort: '', contextTier: 'default', mode: '' } as const
const props: AppSettingsDialogProps = {
  open: true,
  computers: [],
  initialSection: 'settings-notifications',
  onClose: noop,
  onApplyUpdate: noop,
  onUpdateReady: noop,
  defaultRuntimes: { copilot: runtime, claude: runtime },
  onDefaultRuntimesChange: noop,
  defaultSessionFolders: {},
  onDefaultSessionFoldersChange: noop,
  newSessionBackend: 'terminal',
  onNewSessionBackendChange: noop,
  accentTheme: 'agentic',
  onAccentThemeChange: noop,
  appearance: 'graphite',
  onAppearanceChange: noop,
  settingsSync: { status: 'synced', values: {}, conflicts: [], deviceCopy: true },
  oracleResponseStyle: 'balanced',
  onOracleResponseStyleChange: noop,
  notificationScope: 'all',
  onNotificationScopeChange: noop,
  onTranscriptionOwnerChange: noop,
  onConversationOwnerChange: noop,
  statusline: {
    enabled: true, computer: true, provider: true, path: true, status: true,
    queue: true, backgroundTasks: true, sessionId: false, model: true, effort: true,
    contextTier: true, contextUsage: true, mode: true, permissions: true, update: true,
  },
  onStatuslineChange: noop,
  collapsedCategoryShows: 'attention-unread',
  onCollapsedCategoryShowsChange: noop,
  shortcuts: [],
  shortcutOverrides: {},
  onShortcutsChange: noop,
  updatingApp: false,
}

const subscription: PushSubscription = {
  endpoint: 'https://push.example.test/device',
  expirationTime: null,
  getKey: () => null,
  options: { applicationServerKey: null, userVisibleOnly: true },
  toJSON: () => ({ endpoint: 'https://push.example.test/device' }),
  unsubscribe: async () => true,
}

it('opens Settings as a page with the same categories when UI v2 is enabled', async () => {
  vi.mocked(getPushDevices).mockResolvedValue([])
  const preferences = { uiV2: true }
  const onClose = vi.fn()
  render(
    <PreviewFeaturesContext.Provider value={{
      preferences, hubFlags: defaultHubFeatureFlags,
      effective: effectivePreviewFeatures(preferences, defaultHubFeatureFlags), set: noop,
    }}>
      <AppSettingsDialog {...props} onClose={onClose} />
    </PreviewFeaturesContext.Provider>,
  )

  const page = screen.getByRole('main', { name: 'App settings' })
  expect(screen.queryByRole('dialog', { name: 'App settings' })).not.toBeInTheDocument()
  const categories = within(page).getByRole('navigation', { name: 'Settings categories' })
  const buttons = within(categories).getAllByRole('button')
  expect(buttons).toHaveLength(8)
  for (const [index, name] of ['Models', 'Folders', 'Remote machines', 'Oracle', 'Notifications', 'Interface', 'Skills', 'App'].entries()) {
    expect(buttons[index]).toHaveAccessibleName(new RegExp(`^${name}\\s*(?:Hub · every device|This device)$`))
  }
  expect(within(page).getByRole('region', { name: 'Notifications' })).toBeInTheDocument()
  fireEvent.click(within(page).getByRole('button', { name: 'Close settings' }))
  expect(onClose).toHaveBeenCalledOnce()
})

it('keeps the selected settings category and search when the preview presentation changes', () => {
  vi.mocked(getPushDevices).mockResolvedValue([])
  const tree = (uiV2: boolean) => <PreviewFeaturesContext.Provider value={{
    preferences: { uiV2 }, hubFlags: defaultHubFeatureFlags,
    effective: effectivePreviewFeatures({ uiV2 }, defaultHubFeatureFlags), set: noop,
  }}>
    <AppSettingsDialog {...props} />
  </PreviewFeaturesContext.Provider>
  const { rerender } = render(tree(false))
  const dialog = screen.getByRole('dialog', { name: 'App settings' })
  fireEvent.change(within(dialog).getByRole('searchbox'), { target: { value: 'Desktop rail' } })
  fireEvent.click(within(dialog).getByRole('button', { name: /^Interface/ }))

  rerender(tree(true))
  const page = screen.getByRole('main', { name: 'App settings' })
  expect(within(page).getByRole('searchbox')).toHaveValue('Desktop rail')
  expect(within(page).getByRole('heading', { name: 'Interface' })).toBeVisible()
  expect(within(page).getByRole('checkbox', { name: 'Desktop rail' })).toBeVisible()

  rerender(tree(false))
  expect(within(screen.getByRole('dialog', { name: 'App settings' })).getByRole('searchbox'))
    .toHaveValue('Desktop rail')
})

it('allows local opt-out when the hub device inventory cannot be loaded', async () => {
  vi.mocked(pushSubscription).mockResolvedValue(subscription)
  vi.mocked(activePushSubscription).mockResolvedValue(subscription)
  vi.mocked(getPushDevices).mockRejectedValue(new Error('Hub is unreachable'))

  render(<AppSettingsDialog {...props} />)

  expect(await screen.findByRole('button', { name: 'Disable notifications' })).toBeEnabled()
  expect(screen.getByText('Hub is unreachable')).toBeInTheDocument()
  expect(screen.queryByText('No push devices are enrolled.')).not.toBeInTheDocument()
})

it.each([false, true])('shows a confirmed empty inventory even if local storage is blocked (%s)', async (blocked) => {
  vi.mocked(getPushDevices).mockResolvedValue([])
  if (blocked) {
    vi.mocked(pushDeviceManagementId).mockImplementation(() => {
      throw new DOMException('Storage is blocked', 'SecurityError')
    })
  }
  render(<AppSettingsDialog {...props} />)

  if (blocked) expect(await screen.findByRole('alert')).toHaveTextContent('Storage is blocked')
  expect(await screen.findByText('No push devices are enrolled.')).toBeInTheDocument()
})

it('hides a cached empty inventory after a failed fetch and shows it again after recovery', async () => {
  vi.mocked(getPushDevices)
    .mockResolvedValueOnce([])
    .mockRejectedValueOnce(new Error('Hub is unreachable'))
    .mockResolvedValueOnce([])
  const { rerender } = render(<AppSettingsDialog {...props} />)
  expect(await screen.findByText('No push devices are enrolled.')).toBeInTheDocument()

  rerender(<AppSettingsDialog {...props} open={false} />)
  rerender(<AppSettingsDialog {...props} />)

  expect(await screen.findByRole('alert')).toHaveTextContent('Hub is unreachable')
  expect(screen.queryByText('No push devices are enrolled.')).not.toBeInTheDocument()

  rerender(<AppSettingsDialog {...props} open={false} />)
  rerender(<AppSettingsDialog {...props} />)
  expect(await screen.findByText('No push devices are enrolled.')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it.each([false, true])('marks the active v1 re-enrollment despite an old saved grant (old row still listed: %s)', async (listed) => {
  const old = { managementId: '16f2f833-fdc5-4e8d-aeb7-1683dc4a119c', label: 'Previous browser', generic: true }
  const current = { managementId: 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489', label: 'Re-enabled browser', generic: false }
  vi.mocked(pushSubscription).mockResolvedValue(subscription)
  vi.mocked(activePushSubscription).mockResolvedValue(subscription)
  vi.mocked(pushDeviceManagementId).mockReturnValue(old.managementId)
  vi.mocked(getPushDevices).mockResolvedValue(listed ? [old, current] : [current])
  vi.mocked(refreshPushDeviceSubscription).mockRejectedValueOnce(new SubmissionError('Push endpoint is already enrolled', 409))
  vi.mocked(claimPushDeviceSubscription).mockResolvedValue(current.managementId)

  render(<AppSettingsDialog {...props} />)

  const row = (await screen.findByText(current.label)).closest('li')!
  expect(await within(row).findByText('Current device')).toBeInTheDocument()
  expect(claimPushDeviceSubscription).toHaveBeenCalledWith(subscription, old.managementId)
  expect(screen.getByRole('button', { name: 'Disable notifications' })).toBeEnabled()
})

it('keeps Disable usable when refreshing the enrolled browser fails transiently', async () => {
  const device = { managementId: 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489', label: 'Browser', generic: false }
  vi.mocked(pushSubscription).mockResolvedValue(subscription)
  vi.mocked(activePushSubscription).mockResolvedValue(subscription)
  vi.mocked(pushDeviceManagementId).mockReturnValue(device.managementId)
  vi.mocked(getPushDevices).mockResolvedValue([device])
  vi.mocked(refreshPushDeviceSubscription).mockRejectedValue(new SubmissionError('Hub temporarily unavailable', 503))

  render(<AppSettingsDialog {...props} />)

  await screen.findByText('Hub temporarily unavailable')
  const disable = screen.getByRole('button', { name: 'Disable notifications' })
  expect(disable).toBeEnabled()
  expect(screen.getByText('Current device')).toBeInTheDocument()
  fireEvent.click(disable)
  await waitFor(() => expect(disablePushNotifications).toHaveBeenCalledOnce())
})

it('shows Enable when the saved grant is revoked and the hub confirms no active match', async () => {
  const device = { managementId: 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489', label: 'Browser', generic: false }
  vi.mocked(pushSubscription).mockResolvedValue(subscription)
  vi.mocked(activePushSubscription).mockResolvedValue(subscription)
  vi.mocked(pushDeviceManagementId).mockReturnValue(device.managementId)
  vi.mocked(getPushDevices).mockResolvedValue([device])
  vi.mocked(refreshPushDeviceSubscription).mockRejectedValue(new SubmissionError('Device revoked', 410))
  vi.mocked(claimPushDeviceSubscription).mockResolvedValue(null)

  render(<AppSettingsDialog {...props} />)

  expect(await screen.findByRole('button', { name: 'Enable notifications' })).toBeEnabled()
  expect(claimPushDeviceSubscription).toHaveBeenCalledWith(subscription, device.managementId)
  expect(screen.queryByText('Current device')).not.toBeInTheDocument()
})

it('allows local opt-out before the hub inventory and public key have replied', async () => {
  let releaseInventory!: (devices: PushDeviceSummary[]) => void
  let releaseKeyCheck!: (value: PushSubscription | null) => void
  vi.mocked(pushSubscription).mockResolvedValue(subscription)
  vi.mocked(getPushDevices).mockReturnValue(new Promise((resolve) => { releaseInventory = resolve }))
  vi.mocked(activePushSubscription).mockReturnValue(new Promise((resolve) => { releaseKeyCheck = resolve }))
  try {
    render(<AppSettingsDialog {...props} />)

    expect(await screen.findByRole('button', { name: 'Disable notifications' })).toBeEnabled()
  } finally {
    await act(async () => {
      releaseInventory([])
      releaseKeyCheck(null)
    })
  }
})

it.each(['other device', 'this device'] as const)(
  'does not show push enabled after revoking %s while holding a stale browser status',
  async (target) => {
    const currentId = 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489'
    const managementId = target === 'this device' ? currentId : '16f2f833-fdc5-4e8d-aeb7-1683dc4a119c'
    let finishRefresh!: (value: boolean) => void
    const refresh = new Promise<boolean>((resolve) => { finishRefresh = resolve })
    vi.mocked(activePushSubscription).mockResolvedValue(subscription)
    vi.mocked(pushDeviceManagementId).mockReturnValue(currentId)
    vi.mocked(getPushDevices)
      .mockResolvedValueOnce([{ managementId, label: 'Browser', generic: false }])
      .mockResolvedValue([])
    vi.mocked(claimPushDeviceSubscription).mockResolvedValue(null)
    vi.mocked(refreshPushDeviceSubscription).mockReturnValue(refresh)
    vi.mocked(cleanupRevokedPushDevice).mockImplementation(async (id) => {
      if (id === currentId) vi.mocked(pushDeviceManagementId).mockReturnValue(undefined)
    })

    try {
      render(<AppSettingsDialog {...props} />)
      const revoke = await screen.findByRole('button', { name: 'Revoke notifications for Browser' })
      if (target === 'this device') {
        await waitFor(() => expect(refreshPushDeviceSubscription).toHaveBeenCalledWith(subscription, currentId))
      } else {
        await screen.findByRole('button', { name: 'Enable notifications' })
      }
      fireEvent.click(revoke)
      await screen.findByText('Push notifications revoked for Browser.')
      expect(revokePushDevice).toHaveBeenCalledWith(managementId)
      await act(async () => { finishRefresh(true) })
      expect(screen.getByRole('button', { name: 'Enable notifications' })).toBeEnabled()
    } finally {
      finishRefresh(true)
    }
  },
)

it('keeps a successful re-enrollment when an unrelated revoke returns an older inventory', async () => {
  const other = { managementId: '16f2f833-fdc5-4e8d-aeb7-1683dc4a119c', label: 'Other browser', generic: false }
  const current = { managementId: 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489', label: 'This browser', generic: false }
  let releaseInventory!: (devices: PushDeviceSummary[]) => void
  const oldInventory = new Promise<PushDeviceSummary[]>((resolve) => { releaseInventory = resolve })
  vi.mocked(activePushSubscription).mockResolvedValue(subscription)
  vi.mocked(claimPushDeviceSubscription).mockResolvedValue(null)
  vi.mocked(pushDeviceManagementId).mockReturnValue('9eac2659-771d-4c40-a177-57db7d975bdf')
  vi.mocked(getPushDevices)
    .mockResolvedValueOnce([other])
    .mockReturnValueOnce(oldInventory)
    .mockResolvedValue([current])
  vi.mocked(enablePushNotifications).mockImplementation(async () => {
    vi.mocked(pushDeviceManagementId).mockReturnValue(current.managementId)
    return subscription
  })

  try {
    render(<AppSettingsDialog {...props} />)
    const enable = await screen.findByRole('button', { name: 'Enable notifications' })
    fireEvent.click(screen.getByRole('button', { name: 'Revoke notifications for Other browser' }))
    await waitFor(() => expect(getPushDevices).toHaveBeenCalledTimes(2))
    fireEvent.click(enable)
    expect(await screen.findByRole('button', { name: 'Disable notifications' })).toBeEnabled()
    await act(async () => { releaseInventory([]) })
    expect(screen.getByRole('button', { name: 'Disable notifications' })).toBeEnabled()
    expect(screen.getByText('Current device')).toBeInTheDocument()
  } finally {
    releaseInventory([])
  }
})

it('lets a pending legacy claim resolve browser status after revoking another device', async () => {
  const other = { managementId: '16f2f833-fdc5-4e8d-aeb7-1683dc4a119c', label: 'Other browser', generic: false }
  const current = { managementId: 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489', label: 'This browser', generic: false }
  let releaseClaim!: (managementId: string) => void
  const pendingClaim = new Promise<string>((resolve) => { releaseClaim = resolve })
  vi.mocked(activePushSubscription).mockResolvedValue(subscription)
  vi.mocked(getPushDevices).mockResolvedValueOnce([other, current]).mockResolvedValue([current])
  vi.mocked(claimPushDeviceSubscription).mockReturnValue(pendingClaim)
  vi.mocked(refreshPushDeviceSubscription).mockResolvedValue(true)

  try {
    render(<AppSettingsDialog {...props} />)
    const revoke = await screen.findByRole('button', { name: 'Revoke notifications for Other browser' })
    await waitFor(() => expect(claimPushDeviceSubscription).toHaveBeenCalledWith(subscription))
    fireEvent.click(revoke)
    await screen.findByText('Push notifications revoked for Other browser.')
    vi.mocked(pushDeviceManagementId).mockReturnValue(current.managementId)
    await act(async () => { releaseClaim(current.managementId) })
    expect(screen.getByRole('button', { name: 'Disable notifications' })).toBeEnabled()
    expect(screen.getByText('Current device')).toBeInTheDocument()
  } finally {
    releaseClaim(current.managementId)
  }
})

it('allows Disable after Enable succeeds while the inventory refresh is still pending', async () => {
  const device = { managementId: 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489', label: 'New browser', generic: false }
  let releaseInventory!: (devices: PushDeviceSummary[]) => void
  const heldInventory = new Promise<PushDeviceSummary[]>((resolve) => { releaseInventory = resolve })
  vi.mocked(activePushSubscription).mockResolvedValue(null)
  vi.mocked(getPushDevices).mockResolvedValueOnce([]).mockReturnValueOnce(heldInventory).mockResolvedValue([])
  vi.mocked(enablePushNotifications).mockImplementation(async () => {
    vi.mocked(pushDeviceManagementId).mockReturnValue(device.managementId)
    return subscription
  })

  try {
    render(<AppSettingsDialog {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Enable notifications' }))
    await waitFor(() => expect(getPushDevices).toHaveBeenCalledTimes(2))
    const disable = await screen.findByRole('button', { name: 'Disable notifications' })
    expect(disable).toBeEnabled()
    expect(screen.queryByText('No push devices are enrolled.')).not.toBeInTheDocument()
    fireEvent.click(disable)
    await waitFor(() => expect(disablePushNotifications).toHaveBeenCalledOnce())
    await act(async () => { releaseInventory([device]) })
    expect(screen.getByRole('button', { name: 'Enable notifications' })).toBeEnabled()
    expect(screen.queryByText(device.label, { exact: true })).not.toBeInTheDocument()
  } finally {
    releaseInventory([])
  }
})

it('clears Checking when Enable completes after Settings reopened', async () => {
  const current = { managementId: 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489', label: 'This browser', generic: false }
  let releaseEnable!: (value: PushSubscription) => void
  let releaseCheck!: (value: PushSubscription | null) => void
  const pendingEnable = new Promise<PushSubscription>((resolve) => { releaseEnable = resolve })
  const reopenedCheck = new Promise<PushSubscription | null>((resolve) => { releaseCheck = resolve })
  vi.mocked(getPushDevices).mockResolvedValue([])
  vi.mocked(activePushSubscription).mockResolvedValueOnce(null).mockReturnValueOnce(reopenedCheck)
  vi.mocked(enablePushNotifications).mockReturnValue(pendingEnable)

  try {
    const { rerender } = render(<AppSettingsDialog {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Enable notifications' }))
    expect(enablePushNotifications).toHaveBeenCalledOnce()
    rerender(<AppSettingsDialog {...props} open={false} />)
    rerender(<AppSettingsDialog {...props} />)
    await waitFor(() => expect(activePushSubscription).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('button', { name: /Checking/ })).toBeDisabled()

    vi.mocked(getPushDevices).mockResolvedValue([current])
    vi.mocked(pushDeviceManagementId).mockReturnValue(current.managementId)
    await act(async () => { releaseEnable(subscription) })
    expect(screen.getByRole('button', { name: 'Disable notifications' })).toBeEnabled()
    await act(async () => { releaseCheck(null) })
    expect(screen.getByRole('button', { name: 'Disable notifications' })).toBeEnabled()
  } finally {
    releaseEnable(subscription)
    releaseCheck(null)
  }
})

it.each(['blocked storage', 'pending cleanup'] as const)(
  'removes a hub-revoked row despite %s',
  async (failure) => {
    const device = { managementId: 'c41fdb8b-a444-4032-b8f1-d4cbb21bc489', label: 'Browser', generic: false }
    let releaseCleanup!: () => void
    const cleanupPending = new Promise<void>((resolve) => { releaseCleanup = resolve })
    vi.mocked(getPushDevices).mockResolvedValueOnce([device]).mockResolvedValue([])
    vi.mocked(activePushSubscription).mockResolvedValue(null)
    vi.mocked(cleanupRevokedPushDevice).mockReturnValue(
      failure === 'pending cleanup' ? cleanupPending : Promise.resolve(),
    )
    try {
      render(<AppSettingsDialog {...props} />)
      const revoke = await screen.findByRole('button', { name: 'Revoke notifications for Browser' })
      await screen.findByRole('button', { name: 'Enable notifications' })
      if (failure === 'blocked storage') {
        vi.mocked(pushDeviceManagementId).mockImplementation(() => {
          throw new DOMException('Storage is blocked', 'SecurityError')
        })
      }

      fireEvent.click(revoke)
      await screen.findByText('Push notifications revoked for Browser.')
      expect(screen.queryByRole('button', { name: 'Revoke notifications for Browser' })).not.toBeInTheDocument()
      expect(revokePushDevice).toHaveBeenCalledWith(device.managementId)
      expect(getPushDevices).toHaveBeenCalledTimes(2)
    } finally {
      releaseCleanup()
    }
  },
)
