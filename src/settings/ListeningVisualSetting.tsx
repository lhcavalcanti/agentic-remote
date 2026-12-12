import { listeningVisualChoices, setListeningVisual, useListeningVisual } from '../dictation/listening-visual-setting'
import { SettingScope } from './controls'

export function ListeningVisualSetting() {
  const choice = useListeningVisual(true)
  return (
    <section className="app-settings-section">
      <div className="app-settings-section__title">
        <h4><label htmlFor="settings-listening-visual">Listening visual</label></h4>
        <SettingScope synced={false} />
      </div>
      <select className="dialog-select" id="settings-listening-visual"
        value={choice} onChange={(event) => setListeningVisual(event.currentTarget.value)}>
        {Object.entries(listeningVisualChoices).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </section>
  )
}
