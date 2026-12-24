import { useEffect, useRef } from 'react'
import type { GameState, ResonanceCategory } from '../types/game'
import { RESONANCE_CATEGORIES, resonanceUsed } from '../engine/resources/resonance'
import { RULES } from '../engine/rules/config'

export function ResonanceGuide({ game, onClose }: { game: GameState; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    close.current?.focus()
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  return <div className="vc-inspector-overlay" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="affinity-guide resonance-guide" role="dialog" aria-modal="true" aria-label="Guia de Ressonância" onKeyDown={event => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab') event.preventDefault()
    }}>
      <div className="zone-heading"><h2>Ressonância · Turno {game.turn}</h2><button ref={close} onClick={onClose}>Fechar ✕</button></div>
      <p>Recurso acumulado de 0 a {RULES.maxResonance}. Cada categoria concede +1 por jogador a cada turno global.</p>
      <table><thead><tr><th>Categoria</th>{game.players.map(p => <th key={p.id}>Jogador {p.id + 1}<br/>{p.resonance}/{RULES.maxResonance}</th>)}</tr></thead><tbody>
        {(Object.entries(RESONANCE_CATEGORIES) as [ResonanceCategory, string][]).map(([category, label]) => <tr key={category}><th scope="row">{label}</th>{game.players.map(p => <td key={p.id} data-used={resonanceUsed(game,p.id,category)}>{resonanceUsed(game,p.id,category) ? 'Utilizada' : 'Disponível'}</td>)}</tr>)}
      </tbody></table>
      <p>Habilidades específicas de Zyren e Nyxara geram pontos adicionais. Descarga do Caos de Zhaevor consome 2. A Renovação preserva o saldo. Sacrifícios exigem uma ação autorizada.</p>
    </section>
  </div>
}
