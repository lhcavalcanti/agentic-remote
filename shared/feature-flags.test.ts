import { describe, expect, it } from 'vitest'
import {
  defaultHubFeatureFlags,
  effectivePreviewFeatures,
  hubFlagCatalogue,
  isPreviewAvailable,
  parseFeatureFlag,
  previewFeatureNames,
  readHubFeatureFlags,
} from './feature-flags.js'
import { parseSettingValue, settingsValuesFrom } from './settings-profile.js'

describe('hub feature flags', () => {
  it.each(['on', ' ON ', 'On'])('accepts enabled value %s', (value) => {
    expect(parseFeatureFlag('AGENTIC_REMOTE_FEATURE_SCHEDULER', value)).toBe(true)
  })

  it.each(['off', ' OFF ', 'OfF'])('accepts disabled value %s', (value) => {
    expect(parseFeatureFlag('AGENTIC_REMOTE_FEATURE_SCHEDULER', value)).toBe(false)
  })

  it.each(['', ' ', 'yes', 'enabled', '2', 'on,off', 'true', 'false', '1', '0', ' TrUe ', ' FaLsE '])('rejects invalid value %j with its variable name', (value) => {
    expect(() => parseFeatureFlag('AGENTIC_REMOTE_FEATURE_SCHEDULER', value))
      .toThrow('Invalid AGENTIC_REMOTE_FEATURE_SCHEDULER: expected on|off')
  })

  it('defaults every unset flag off and reads each declared environment variable', () => {
    expect(readHubFeatureFlags({})).toEqual(defaultHubFeatureFlags)
    expect(readHubFeatureFlags({
      AGENTIC_REMOTE_FEATURE_NOTIFICATION_CENTER: 'on',
      AGENTIC_REMOTE_FEATURE_HOST_MONITOR: ' ON ',
      AGENTIC_REMOTE_FEATURE_SCHEDULER: 'On',
    })).toEqual({ notificationCenter: true, hostMonitor: true, scheduler: true })
  })

  it.each(Object.values(hubFlagCatalogue))('names $env when its value is invalid', (flag) => {
    expect(() => readHubFeatureFlags({ [flag.env]: 'sometimes' })).toThrow(`Invalid ${flag.env}`)
  })
})

describe('preview feature authority', () => {
  it('accepts UI v2 as an off-by-default profile opt-in without a hub flag', () => {
    const settings = settingsValuesFrom({ previewFeatures: { uiV2: true, futurePreview: true } })
    expect(settings.previewFeatures).toEqual({ uiV2: true })
    expect(effectivePreviewFeatures(undefined, defaultHubFeatureFlags)).toHaveProperty('uiV2', false)
    expect(effectivePreviewFeatures(settings.previewFeatures, defaultHubFeatureFlags))
      .toHaveProperty('uiV2', true)
  })

  it('retains known opt-ins and ignores unknown preview names without mutating the input', () => {
    const previews = { desktopRail: true, schedulerView: false, futurePreview: true, futureOptions: { enabled: true } }
    expect(parseSettingValue('previewFeatures', previews)).toEqual({
      ok: true, value: { desktopRail: true, schedulerView: false },
    })
    expect(settingsValuesFrom({ appearance: 'light', previewFeatures: previews })).toEqual({
      appearance: 'light', previewFeatures: { desktopRail: true, schedulerView: false },
    })
    expect(previews.futureOptions).toEqual({ enabled: true })
    expect(parseSettingValue('previewFeatures', { futurePreview: true })).toEqual({ ok: true, value: {} })
  })

  it('defaults off even when every hub feature is enabled', () => {
    expect(Object.values(effectivePreviewFeatures(undefined, {
      notificationCenter: true, hostMonitor: true, scheduler: true,
    }))).toEqual(previewFeatureNames.map(() => false))
  })

  it('allows independent previews but masks dependent preferences without changing them', () => {
    const preferences = {
      desktopRail: true, uiV2: false,
      notificationPanel: true, hostMonitorView: true, schedulerView: true,
    }
    expect(effectivePreviewFeatures(preferences, defaultHubFeatureFlags)).toEqual({
      desktopRail: true, uiV2: false,
      notificationPanel: false, hostMonitorView: false, schedulerView: false,
    })
    expect(preferences.notificationPanel).toBe(true)
    expect(effectivePreviewFeatures(preferences, {
      notificationCenter: true, hostMonitor: true, scheduler: true,
    })).toEqual(preferences)
  })

  it('checks each dependency independently', () => {
    const flags = { notificationCenter: true, hostMonitor: false, scheduler: false }
    expect(isPreviewAvailable('notificationPanel', flags)).toBe(true)
    expect(isPreviewAvailable('hostMonitorView', flags)).toBe(false)
    expect(isPreviewAvailable('schedulerView', flags)).toBe(false)
    expect(isPreviewAvailable('desktopRail', flags)).toBe(true)
  })

  it('validates partial boolean preferences and drops malformed cached settings', () => {
    expect(parseSettingValue('previewFeatures', { desktopRail: true, schedulerView: false }))
      .toEqual({ ok: true, value: { desktopRail: true, schedulerView: false } })
    for (const invalid of [null, [], true, { desktopRail: 'on' }]) {
      expect(parseSettingValue('previewFeatures', invalid).ok).toBe(false)
      expect(settingsValuesFrom({ previewFeatures: invalid })).toEqual({})
    }
  })
})
