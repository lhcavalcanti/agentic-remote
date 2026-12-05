import { describe, expect, it } from 'vitest'
import { SPEECH_MODELS } from '../../shared/transcription-models'
import { navigableSettingsSections, settingsSectionLabels, type SettingsSectionProps } from './sections'

describe('settings section registry', () => {
  it('keeps Oracle before Notifications while Remote machines stays after Folders', () => {
    expect(navigableSettingsSections.map((section) => section.title)).toEqual([
      'Models', 'Folders', 'Remote machines', 'Oracle', 'Notifications', 'Interface', 'App',
    ])
  })

  it('finds Models by the name of every speech-to-text model it lists', () => {
    const models = navigableSettingsSections.find((section) => section.id === 'settings-models')!
    const labels = settingsSectionLabels(models, {} as SettingsSectionProps)
    for (const { name } of SPEECH_MODELS) {
      expect(labels, name).toContain(name)
    }
  })
})
