import { useEffect, useRef, useState } from 'react'
import type {
  AgentProvider,
  PushDeviceSummary,
  RuntimeModelOption,
} from '../../shared/contracts'
import {
  getProviderRuntimeOptions,
  getPushDevices,
  revokePushDevice,
  sendTestPushNotification,
  updatePushDevice,
} from '../api'
import { DialogFrame } from '../components/DialogFrame'
import {
  activePushSubscription,
  claimPushDeviceSubscription,
  checkForPwaUpdate,
  cleanupRevokedPushDevice,
  disablePushNotifications,
  enablePushNotifications,
  installedAsApp,
  pushDeviceManagementId,
  pushNotificationsSupported,
  pushSubscription,
  refreshPushDeviceSubscription,
} from '../pwa'
import { providerName } from '../session-presentation'
import { computerProviders, normalizedRuntimeSelection } from '../session-setup/runtime-presentation'
import { useOracleSettings } from '../use-oracle-settings'
import {
  mergeRuntimeModelOptions,
  sameRuntimeSelection,
} from './runtime-defaults'
import { navigableSettingsSections, schedulerSettingsSection, skillsSettingsSection } from './sections'
import { SettingsNavigation } from './SettingsNavigation'
import { usePreviewFeature } from '../preview-features'
import type { SettingsSectionProps } from './sections'
import type { AppSettingsDialogProps } from './types'

export function AppSettingsDialog(props: AppSettingsDialogProps) {
  const scheduler = usePreviewFeature('schedulerView')
  const schedulerSections = scheduler
    ? [...navigableSettingsSections.slice(0, 5), schedulerSettingsSection, ...navigableSettingsSections.slice(5)]
    : navigableSettingsSections
  const navigationSections = [
    ...schedulerSections.slice(0, -1), skillsSettingsSection, schedulerSections.at(-1)!,
  ]
  const {
    open,
    computers,
    onClose,
    onUpdateReady,
    defaultRuntimes,
    onDefaultRuntimesChange,
    initialSection,
  } = props
  const [enabled, setEnabled] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const [pushDevices, setPushDevices] = useState<PushDeviceSummary[]>([])
  const [currentPushDeviceId, setCurrentPushDeviceId] = useState<string>()
  const [pushDevicesLoading, setPushDevicesLoading] = useState(false)
  const pushDeviceInventoryRequest = useRef(0)
  const pushBrowserStatusRequest = useRef(0)
  const pendingPushBrowserStatus = useRef<number | undefined>(undefined)
  const [busyPushDeviceId, setBusyPushDeviceId] = useState<string>()
  const [pushDeviceError, setPushDeviceError] = useState<string>()
  const [pushDeviceMessage, setPushDeviceMessage] = useState<string>()
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [updateMessage, setUpdateMessage] = useState<string>()
  const [testingNotification, setTestingNotification] = useState(false)
  const [testMessage, setTestMessage] = useState<string>()
  const [runtimeModels, setRuntimeModels] = useState<
    Partial<Record<AgentProvider, RuntimeModelOption[]>>
  >({})
  const [runtimeCatalogsComplete, setRuntimeCatalogsComplete] = useState<
    Partial<Record<AgentProvider, boolean>>
  >({})
  const [runtimeLoading, setRuntimeLoading] = useState(false)
  const oracle = useOracleSettings(open)
  const [hubCopilotModels, setHubCopilotModels] = useState<RuntimeModelOption[]>()
  const [hubCopilotError, setHubCopilotError] = useState<string>()
  const [runtimeErrors, setRuntimeErrors] = useState<
    Partial<Record<AgentProvider, string>>
  >({})
  const supported = pushNotificationsSupported()
  const ios =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent)
  const requiresInstall = ios && !installedAsApp()
  const permissionBlocked =
    supported &&
    typeof Notification !== 'undefined' &&
    Notification.permission === 'denied'

  async function refreshPushDeviceInventory(): Promise<PushDeviceSummary[]> {
    const requestId = ++pushDeviceInventoryRequest.current
    const devices = await getPushDevices()
    if (requestId === pushDeviceInventoryRequest.current) {
      setPushDevices(devices)
    }
    return devices
  }

  function commitBrowserPushStatus(active: boolean) {
    pushBrowserStatusRequest.current += 1
    setEnabled(active)
    setLoading(false)
  }

  useEffect(() => {
    if (!open) {
      return
    }
    let active = true
    const requestId = ++pushBrowserStatusRequest.current
    pendingPushBrowserStatus.current = requestId
    const statusIsCurrent = () => active && requestId === pushBrowserStatusRequest.current
    setLoading(true)
    setError(undefined)
    setPushDevicesLoading(true)
    setPushDeviceError(undefined)
    setPushDeviceMessage(undefined)
    void (async () => {
      try {
        const inventory = refreshPushDeviceInventory().catch((caught: unknown) => {
          if (active) setPushDeviceError(caught instanceof Error ? caught.message : String(caught))
          return undefined
        }).finally(() => {
          if (active) setPushDevicesLoading(false)
        })
        const browserSubscription = supported && !requiresInstall ? await pushSubscription() : null
        if (!statusIsCurrent()) return
        if (browserSubscription) {
          // Local opt-out must not wait on the hub's inventory or VAPID key.
          setEnabled(true)
          setLoading(false)
        }
        let devices = await inventory
        if (!statusIsCurrent()) return
        let currentId: string | undefined
        try {
          currentId = pushDeviceManagementId()
        } catch (caught) {
          if (statusIsCurrent()) {
            setPushDeviceError(caught instanceof Error ? caught.message : String(caught))
          }
        }
        if (!devices) {
          setCurrentPushDeviceId(currentId)
          setEnabled(Boolean(browserSubscription))
          return
        }
        const subscription = supported && !requiresInstall
          ? await activePushSubscription(browserSubscription)
          : null
        if (!statusIsCurrent()) return
        if (subscription && !currentId) {
          try {
            currentId = await claimPushDeviceSubscription(subscription)
            if (currentId) devices = await refreshPushDeviceInventory()
          } catch (caught) {
            if (statusIsCurrent()) {
              setPushDeviceError(caught instanceof Error ? caught.message : String(caught))
            }
          }
        }
        if (!statusIsCurrent()) return
        let currentIsActive = Boolean(
          currentId && devices.some((device) => device.managementId === currentId),
        )
        if (subscription && currentIsActive) {
          try {
            currentIsActive = await refreshPushDeviceSubscription(subscription)
          } catch (caught) {
            currentIsActive = false
            if (statusIsCurrent()) {
              setPushDeviceError(
                caught instanceof Error ? caught.message : String(caught),
              )
            }
          }
        }
        if (statusIsCurrent()) {
          setCurrentPushDeviceId(currentId)
          setEnabled(Boolean(subscription && currentIsActive))
        }
      } catch (caught) {
        if (statusIsCurrent()) {
          setPushDeviceError(caught instanceof Error ? caught.message : String(caught))
        }
      } finally {
        if (pendingPushBrowserStatus.current === requestId) pendingPushBrowserStatus.current = undefined
        if (statusIsCurrent()) setLoading(false)
        if (active) setPushDevicesLoading(false)
      }
    })()
    return () => {
      active = false
      pushDeviceInventoryRequest.current += 1
    }
  }, [open, requiresInstall, supported])

  useEffect(() => {
    if (!open) {
      return
    }
    let active = true
    const providers: AgentProvider[] = ['copilot', 'claude']
    const sources = providers.flatMap((provider) => {
      const providerComputers = computers.filter(
        (candidate) =>
          candidate.online &&
          computerProviders(candidate).some(
            (capability) =>
              capability.id === provider && capability.available,
          ),
      )
      return providerComputers.map((computer) => ({ provider, computer }))
    })
    setRuntimeLoading(true)
    setRuntimeModels({})
    setHubCopilotModels(undefined)
    setHubCopilotError(undefined)
    setRuntimeCatalogsComplete({})
    setRuntimeErrors(
      Object.fromEntries(
        providers
          .filter(
            (provider) =>
              !sources.some((source) => source.provider === provider),
          )
          .map((provider) => [
            provider,
            `${providerName(provider)} is not available on an online computer.`,
          ]),
      ),
    )
    void Promise.allSettled(
      sources.map(async ({ provider, computer }) => ({
        provider,
        options: await getProviderRuntimeOptions(computer.id, provider),
      })),
    ).then((results) => {
      if (!active) {
        return
      }
      const models: Partial<Record<AgentProvider, RuntimeModelOption[]>> = {}
      const complete: Partial<Record<AgentProvider, boolean>> = {}
      const errors: Partial<Record<AgentProvider, string>> = {}
      for (const provider of providers) {
        const hasOfflineProviderComputer = computers.some(
          (computer) => !computer.isLocal && !computer.online,
        )
        // Discovery only asks computers that advertise the provider, and a
        // node can synthesize Copilot-only metadata it never confirmed. Any
        // online computer left unasked is therefore an unknown rather than a
        // no, and a saved model must not be retired on an unknown.
        const queried = new Set(
          sources
            .filter((source) => source.provider === provider)
            .map((source) => source.computer.id),
        )
        const hasUnqueriedProviderComputer = computers.some(
          (computer) => computer.online && !queried.has(computer.id),
        )
        const providerResults = results.filter(
          (_result, index) => sources[index].provider === provider,
        )
        const catalogs = providerResults.flatMap((result) =>
          result.status === 'fulfilled'
            ? [result.value.options.models]
            : [],
        )
        if (catalogs.length > 0) {
          models[provider] = mergeRuntimeModelOptions(catalogs)
          complete[provider] =
            !hasOfflineProviderComputer &&
            !hasUnqueriedProviderComputer &&
            providerResults.every((result) => result.status === 'fulfilled')
        } else if (providerResults.length === 0) {
          errors[provider] =
            `${providerName(provider)} is not available on an online computer.`
        } else {
          const failure = providerResults.find(
            (result) => result.status === 'rejected',
          )
          errors[provider] =
            failure?.status === 'rejected'
              ? failure.reason instanceof Error
                ? failure.reason.message
                : String(failure.reason)
              : `Unable to load ${providerName(provider)} models.`
        }
      }
      // Oracle runs on the hub, so its choices come from the hub's own catalog.
      const hubCatalog = results.find(
        (_result, index) =>
          sources[index].provider === 'copilot' && sources[index].computer.isLocal,
      )
      setHubCopilotModels(
        hubCatalog?.status === 'fulfilled' ? hubCatalog.value.options.models : [],
      )
      setHubCopilotError(
        hubCatalog?.status === 'rejected'
          ? hubCatalog.reason instanceof Error
            ? hubCatalog.reason.message
            : String(hubCatalog.reason)
          : undefined,
      )
      setRuntimeModels(models)
      setRuntimeCatalogsComplete(complete)
      setRuntimeErrors(errors)
      setRuntimeLoading(false)
    })
    return () => {
      active = false
    }
  }, [computers, open])

  useEffect(() => {
    let changed = false
    const next = { ...defaultRuntimes }
    for (const provider of ['copilot', 'claude'] as const) {
      const models = runtimeModels[provider]
      if (!models || !runtimeCatalogsComplete[provider]) {
        continue
      }
      const normalized = normalizedRuntimeSelection(
        defaultRuntimes[provider],
        models,
      )
      if (
        normalized &&
        !sameRuntimeSelection(normalized, defaultRuntimes[provider])
      ) {
        next[provider] = normalized
        changed = true
      }
    }
    if (changed) {
      onDefaultRuntimesChange(next)
    }
  }, [
    defaultRuntimes,
    onDefaultRuntimesChange,
    runtimeCatalogsComplete,
    runtimeModels,
  ])

  if (!open) {
    return null
  }

  async function retryHubCopilotModels() {
    const hub = computers.find((computer) => computer.isLocal)
    if (!hub) {
      return
    }
    setHubCopilotModels(undefined)
    setHubCopilotError(undefined)
    try {
      setHubCopilotModels((await getProviderRuntimeOptions(hub.id, 'copilot')).models)
    } catch (caught) {
      setHubCopilotModels([])
      setHubCopilotError(caught instanceof Error ? caught.message : String(caught))
    }
  }

  async function toggle() {
    pushBrowserStatusRequest.current += 1
    setSubmitting(true)
    setError(undefined)
    setPushDeviceError(undefined)
    try {
      if (enabled) {
        await disablePushNotifications()
      } else {
        await enablePushNotifications()
      }
      commitBrowserPushStatus(!enabled)
      await refreshPushDeviceInventory()
      setCurrentPushDeviceId(pushDeviceManagementId())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
      if (enabled) {
        await activePushSubscription().then((subscription) => {
          if (!subscription) commitBrowserPushStatus(false)
        }, () => undefined)
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function checkForUpdate() {
    setCheckingUpdate(true)
    setUpdateMessage(undefined)
    try {
      const registration = await checkForPwaUpdate()
      if (registration) {
        onUpdateReady(registration.registration)
        setUpdateMessage('An update is ready to install.')
      } else {
        setUpdateMessage('Agentic Remote is up to date.')
      }
    } catch (caught) {
      setUpdateMessage(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setCheckingUpdate(false)
    }
  }

  async function testNotification() {
    setTestingNotification(true)
    setTestMessage(undefined)
    try {
      const result = await sendTestPushNotification()
      setTestMessage(
        result.sent > 0
          ? `Test notification sent to ${result.sent} device${
              result.sent === 1 ? '' : 's'
            }.`
          : 'No active notification subscriptions were found.',
      )
    } catch (caught) {
      setTestMessage(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setTestingNotification(false)
    }
  }

  async function changePushDevice(
    managementId: string,
    updates: { label?: string; generic?: boolean },
  ) {
    const previousLabel = pushDevices.find(
      (device) => device.managementId === managementId,
    )?.label
    setBusyPushDeviceId(managementId)
    setPushDeviceError(undefined)
    setPushDeviceMessage(undefined)
    try {
      await updatePushDevice(managementId, updates)
      await refreshPushDeviceInventory()
      setPushDeviceMessage(
        updates.label !== undefined
          ? `Label saved: ${updates.label}.`
          : `Generic notification text is ${updates.generic ? 'on' : 'off'} for ${previousLabel ?? 'this device'}.`,
      )
    } catch (caught) {
      setPushDeviceError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setBusyPushDeviceId(undefined)
    }
  }

  async function revokeDevice(managementId: string) {
    const label = pushDevices.find(
      (device) => device.managementId === managementId,
    )?.label
    setBusyPushDeviceId(managementId)
    setPushDeviceError(undefined)
    setPushDeviceMessage(undefined)
    try {
      await revokePushDevice(managementId)
      setPushDevices((devices) => devices.filter((device) => device.managementId !== managementId))
      setPushDeviceMessage(`Push notifications revoked for ${label ?? 'this device'}.`)
      let currentId: string | undefined
      try {
        currentId = pushDeviceManagementId()
      } catch (error) {
        setPushDeviceError(error instanceof Error ? error.message : String(error))
      }
      const couldStillBeEnrolled = currentId && currentId !== managementId
      setCurrentPushDeviceId(couldStillBeEnrolled ? currentId : undefined)
      if (!couldStillBeEnrolled && (currentId ||
          pendingPushBrowserStatus.current !== pushBrowserStatusRequest.current)) {
        commitBrowserPushStatus(false)
      }
      const requestId = pushBrowserStatusRequest.current
      void cleanupRevokedPushDevice(managementId).catch((error: unknown) => {
        setPushDeviceError(error instanceof Error ? error.message : String(error))
      })
      const devices = await refreshPushDeviceInventory()
      if (couldStillBeEnrolled && requestId === pushBrowserStatusRequest.current &&
          !devices.some((device) => device.managementId === currentId)) {
        commitBrowserPushStatus(false)
      }
    } catch (caught) {
      setPushDeviceError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setBusyPushDeviceId(undefined)
    }
  }

  const sectionProps: SettingsSectionProps = {
    ...props,
    oracle,
    runtimeErrors,
    runtimeLoading,
    runtimeModels,
    hubCopilotModels,
    hubCopilotError,
    retryHubCopilotModels,
    supported,
    requiresInstall,
    permissionBlocked,
    enabled,
    loading,
    submitting,
    toggle,
    testingNotification,
    testNotification,
    testMessage,
    error,
    pushDevices,
    currentPushDeviceId,
    pushDevicesLoading,
    busyPushDeviceId,
    pushDeviceError,
    pushDeviceMessage,
    onPushDeviceRename: (managementId, label) =>
      changePushDevice(managementId, { label }),
    onPushDeviceGenericChange: (managementId, generic) =>
      changePushDevice(managementId, { generic }),
    onPushDeviceRevoke: revokeDevice,
    checkingUpdate,
    checkForUpdate,
    updateMessage,
  }

  return (
    <DialogFrame
      className="app-settings-dialog app-settings-dialog--navigation"
      eyebrow="Application"
      onClose={onClose}
      title="App settings"
    >
      <SettingsNavigation key={initialSection ?? 'default'} initialSection={initialSection}
        sectionProps={sectionProps} sections={navigationSections} />
    </DialogFrame>
  )
}
