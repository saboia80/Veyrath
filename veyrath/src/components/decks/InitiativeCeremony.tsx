import { useState } from 'react'
import { useAudio } from '../../audio/session'
import { drawInitiative } from '../../engine'
import type { InitiativeDraw } from '../../engine'
import type { PlayerId } from '../../types/game'
import type { DuelMode } from '../../types/duel'
import type { VisualSettings } from '../../visual/settings'
import { DimensionalScene } from '../visual/MainMenu'
import initiativeBackground from '../../assets/initiative-background.png'
import initiativeCoin from '../../assets/initiative-coin.png'
import './initiative.css'

export function InitiativeCeremony({ mode, settings, random, onStart, onExit }: {
  mode: DuelMode
  settings: VisualSettings
  random: () => number
  onStart: (startingPlayer: PlayerId) => void
  onExit: () => void
}) {
  const [draw, setDraw] = useState<InitiativeDraw | null>(null)
  const [reveal, setReveal] = useState(0)
  const audio = useAudio()
  const winner = draw?.startingPlayer

  function performDraw() {
    setDraw(drawInitiative(random))
    setReveal(value => value + 1)
    audio?.play('reveal')
  }

  function startDuel() {
    if (winner === null || winner === undefined) return
    audio?.play('confirm')
    onStart(winner)
  }

  return <main className="db-shell vx-shell vx-initiative-shell" data-reduced-motion={settings.reducedMotion ? 'true' : 'false'}>
    <section className="vx-initiative">
      <DimensionalScene ambient={false} intensity={settings.intensity}/>
      <img className="vx-initiative-image-background" src={initiativeBackground} alt="" aria-hidden="true" />
      <div className="vx-initiative-content">
        <p className="vx-initiative-eyebrow"><span>✦</span> SANTUÁRIO DA GRANDE FRATURA <span>✦</span></p>
        <h1>Sorteio da iniciativa</h1>
        <p className="vx-initiative-intro">Cada jogador recebe um número de 1 a 100. O maior número inicia o duelo.</p>
        <div className="vx-initiative-stage">
          {([0, 1] as const).map(player => {
            const isWinner = winner === player
            const label = player === 0
              ? mode === 'ai' ? 'Jogador 1 · Você' : 'Jogador 1'
              : mode === 'ai' ? 'Jogador 2 · IA' : 'Jogador 2'
            return <section className="vx-initiative-panel" data-winner={isWinner ? 'true' : undefined} data-player={player} key={player}>
              <span className="vx-initiative-label">{label}</span>
              <div className="vx-initiative-orb" data-winner={isWinner ? 'true' : undefined}>
                <strong className="vx-initiative-number" key={reveal + ':' + player}>
                  {draw ? draw.rolls[player] : '—'}
                </strong>
              </div>
              <small className="vx-initiative-sub">{draw ? `Iniciativa: ${draw.rolls[player]}` : 'Iniciativa'}</small>
              {isWinner && <small className="vx-initiative-winner-tag">Vencedor · inicia o duelo</small>}
            </section>
          })}
          <div className="vx-initiative-center" aria-hidden="true">
            <span className="vx-initiative-rune-ring"/>
            <span className="vx-initiative-vortex"/>
            <img className="vx-initiative-coin" src={initiativeCoin} alt=""/>
          </div>
        </div>
        <p className="vx-initiative-result" role="status" aria-live="polite">
          {!draw ? 'Realize o sorteio para definir quem começa.'
            : draw.startingPlayer === null ? 'Empate. Um novo sorteio é necessário.'
              : `Jogador ${draw.startingPlayer + 1} inicia o duelo.`}
        </p>
        <div className="vx-initiative-actions">
          {(!draw || winner === null) && <button className="vx-init-btn primary vx-initiative-draw" onClick={performDraw}>
            {winner === null ? 'Desempatar' : 'Realizar sorteio'}
          </button>}
          {winner !== null && winner !== undefined && <button className="vx-init-btn primary vx-initiative-draw" onClick={startDuel}>Iniciar duelo</button>}
          <button className="vx-init-btn vx-initiative-exit" onClick={onExit}>Voltar ao menu</button>
        </div>
      </div>
    </section>
  </main>
}
