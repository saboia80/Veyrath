import { useAudioSession } from '../../audio/session'
import { CHANNELS, DEFAULT_AUDIO, type AudioSettings } from '../../audio/settings'
import { Panel } from './VisualPrimitives'
import './audioOptions.css'

const names = { master: 'Geral', music: 'Música', ui: 'Interface', combat: 'Combate', convergence: 'Convergência' }

export function AudioOptions() {
  const session = useAudioSession()
  if (!session) return null
  const { settings, update, saved, engine } = session
  function change(values: Partial<AudioSettings>) { update({ ...settings, ...values }) }
  return <section className="audio-options" aria-labelledby="audio-heading">
    <Panel><h3 className="vx-settings-panel-title" id="audio-heading">Áudio</h3>
      <div className="audio-checks">
        <label><input type="checkbox" checked={settings.muted} onChange={e => change({ muted: e.target.checked })}/> Silenciar áudio</label>
        <label><input type="checkbox" checked={settings.musicEnabled} onChange={e => change({ musicEnabled: e.target.checked })}/> Música</label>
        <label><input type="checkbox" checked={settings.effectsEnabled} onChange={e => change({ effectsEnabled: e.target.checked })}/> Efeitos sonoros</label>
      </div>
      <div className="audio-sliders">{CHANNELS.map(channel => <label key={channel}>
        <span>{names[channel]}</span>
        <input type="range" min="0" max="100" step="1" value={settings[channel]} data-channel={channel}
          aria-valuetext={settings[channel] + '%'} onChange={e => change({ [channel]: e.target.valueAsNumber })}/>
        <output>{settings[channel]}%</output>
      </label>)}</div>
      <div className="vx-setting-row"><label htmlFor="battle-track">Tema de combate</label>
        <select id="battle-track" value={settings.battle} onChange={e => change({ battle: e.target.value as AudioSettings['battle'] })}>
          <option value="auto">Automático · alternar por duelo</option><option value="01">Clash of Dimensions</option><option value="02">Beyond the Fracture</option>
        </select>
      </div>
      <p className="db-muted">Trilha oficial · Volume I. Efeitos sonoros provisórios.</p>
      <div className="audio-actions">
        <button type="button" disabled={settings.muted || !settings.effectsEnabled || !settings.master || !settings.ui}
          onClick={() => { engine.unlock(); engine.play('test') }}>Testar interface</button>
        <button type="button" onClick={() => update({ ...DEFAULT_AUDIO })}>Restaurar áudio</button>
      </div>
      {!saved && <p role="alert">Preferências de áudio aplicadas apenas nesta sessão.</p>}
    </Panel>
  </section>
}
