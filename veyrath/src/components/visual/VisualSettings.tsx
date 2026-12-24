import { DEFAULT_DUEL_SETTINGS, DEFAULT_VISUAL_SETTINGS, type DuelSettings, type VisualSettings as Settings } from '../../visual/settings'
import { musicTracks } from '../../audio/registry'
import { CORE_ENGINE_VERSION } from '../../version'
import { AudioOptions } from './AudioOptions'
import { Panel } from './VisualPrimitives'
export function VisualSettings({settings,onChange,error}:{settings:Settings;onChange:(settings:Settings)=>void;error?:string}){
  const duel = settings.duel ?? DEFAULT_DUEL_SETTINGS
  const updateDuel = (partial: Partial<DuelSettings>) => onChange({ ...settings, duel: { ...duel, ...partial } })
  return <div className="vx-page vx-settings"><h2>Configurações</h2><p className="vx-page-intro">Apresentação e acessibilidade</p>
    <Panel>    <div className="vx-setting-row"><div><h3>Animações ambientais</h3><p>Movimento dos fragmentos no menu e brilho ambiental da arena.</p></div><label className="vx-switch"><input type="checkbox" checked={settings.ambient} onChange={e=>onChange({...settings,ambient:e.target.checked})} aria-label="Animações ambientais"/><span aria-hidden="true"/></label></div>
    <div className="vx-setting-row"><div><h3>Redução de movimento</h3><p>Suspende movimentos e transições. As preferências do sistema também são respeitadas.</p></div><label className="vx-switch"><input type="checkbox" checked={settings.reducedMotion} onChange={e=>onChange({...settings,reducedMotion:e.target.checked})} aria-label="Redução de movimento"/><span aria-hidden="true"/></label></div>
    <div className="vx-setting-row"><div><h3>Intensidade visual</h3><p>Controla a luminosidade ambiental do menu e da arena, além da presença de partículas no menu.</p></div><label><span className="vc-sr-only">Intensidade</span><select aria-label="Intensidade visual" value={settings.intensity} onChange={e=>onChange({...settings,intensity:e.target.value as Settings['intensity']})}><option value="low">Baixa</option><option value="medium">Média</option><option value="high">Alta</option></select></label></div>
    <fieldset className="vx-duel-settings"><legend>Efeitos de duelo</legend>
      <label><input type="checkbox" checked={duel.enabled} onChange={e => updateDuel({ enabled: e.target.checked })}/> Animações de duelo</label>
      <label>Intensidade de duelo <select value={duel.intensity} onChange={e => updateDuel({ intensity: e.target.value as DuelSettings['intensity'] })}><option value="low">Baixa</option><option value="medium">Média</option><option value="high">Alta</option></select></label>
      <label>Velocidade <select value={duel.speed} onChange={e => updateDuel({ speed: Number(e.target.value) as DuelSettings['speed'] })}>{[0.5, 1, 1.5, 2].map(speed => <option key={speed} value={speed}>{speed.toLocaleString('pt-BR')}×</option>)}</select></label>
      <label><input type="checkbox" checked={duel.indicators} onChange={e => updateDuel({ indicators: e.target.checked })}/> Indicadores flutuantes</label>
      <label><input type="checkbox" checked={duel.particles} onChange={e => updateDuel({ particles: e.target.checked })}/> Partículas de combate</label>
    </fieldset>
    <div className="vx-setting-row"><label htmlFor="cinematic-mode">Cinematográficas de Convergência</label><select id="cinematic-mode" value={settings.cinematic ?? 'full'} onChange={e => onChange({ ...settings, cinematic: e.target.value as Settings['cinematic'] })}><option value="full">Completa</option><option value="reduced">Reduzida</option><option value="off">Desativada</option></select></div>
    <div className="vx-setting-footer"><button onClick={()=>onChange({...DEFAULT_VISUAL_SETTINGS})}>Restaurar padrões</button>{error?<p className="db-warn" role="alert">{error}</p>:<p className="db-muted">Preferências armazenadas neste navegador.</p>}</div></Panel>
    <AudioOptions/>
    <div className="vx-settings-note"><span>✧</span><p>As preferências de apresentação afetam somente este navegador.</p></div>
  </div>
}
export function Credits(){
 return <div className="vx-page vx-credits"><h2>Créditos</h2> <Panel><p className="eyebrow">VEYRATH · ALPHA</p><h3>Veyrath — Ecos da Grande Fratura</h3><p>Core Engine {CORE_ENGINE_VERSION}</p><p>A Grande Fratura originou a realidade de Veyrath pela colisão de cinco dimensões: Primordial, Abissal, Tecnológica, Celestial e Arcana.</p><p>Jogo digital de cartas colecionáveis com duelos locais, construção de decks e Fusão Dimensional.</p><small>Identidade visual provisória · Coleções Alpha 001 e Alpha 002</small><section className="ost-credits" aria-labelledby="ost-title"><h3 id="ost-title">Veyrath Original Soundtrack — Volume I</h3><p>Direção musical · Hybrid Cinematic Fantasy</p><ol>{Object.entries(musicTracks).map(([id, title]) => <li key={id}>{title}</li>)}</ol></section></Panel></div>
}
