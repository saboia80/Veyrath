import { useState } from 'react'
import { useAudio } from '../../audio/session'
import { drawInitiative } from '../../engine'
import type { InitiativeDraw } from '../../engine'
import type { PlayerId } from '../../types/game'
import type { DuelMode } from '../../types/duel'
import type { VisualSettings } from '../../visual/settings'
import { DimensionalScene } from '../visual/MainMenu'
import initiativeBackground from '../../assets/initiative-background.mp4'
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
      <DimensionalScene ambient={settings.ambient && !settings.reducedMotion} intensity={settings.intensity} backgroundUrl={initiativeBackground}/>
      <div className="vx-initiative-content">
        <p className="vx-initiative-eyebrow">SANTUÁRIO DA GRANDE FRATURA</p>
        <h1>Sorteio da iniciativa</h1>
        <p className="vx-initiative-intro">Cada jogador recebe um número de 1 a 100. O maior número inicia o duelo.</p>
        <img className="vx-initiative-coin" src="/src/assets/initiative-coin.png" alt="" aria-hidden="true" />
        <div className="vx-initiative-panels">
          {([0, 1] as const).map(player => {
            const isWinner = winner === player
            const label = player === 0
              ? mode === 'ai' ? 'Jogador 1 · Você' : 'Jogador 1'
              : mode === 'ai' ? 'Jogador 2 · IA' : 'Jogador 2'
            return <section className="vx-initiative-panel" data-winner={isWinner ? 'true' : undefined} key={player}>
              <span>{label}</span>
              <strong className="vx-initiative-number" key={reveal + ':' + player}>
                {draw ? draw.rolls[player] : '—'}
              </strong>
              <small>{isWinner ? 'Vencedor · inicia o duelo' : 'Iniciativa'}</small>
            </section>
          })}
        </div>
        <p className="vx-initiative-result" role="status" aria-live="polite">
          {!draw ? 'Realize o sorteio para definir quem começa.'
            : draw.startingPlayer === null ? 'Empate. Um novo sorteio é necessário.'
              : `Jogador ${draw.startingPlayer + 1} inicia o duelo.`}
        </p>
        <div className="vx-initiative-actions">
          {(!draw || winner === null) && <button onClick={performDraw}>
            {winner === null ? 'Desempatar' : 'Realizar sorteio'}
          </button>}
          {winner !== null && winner !== undefined && <button className="primary" onClick={startDuel}>Iniciar duelo</button>}
          <button className="vx-initiative-exit" onClick={onExit}>Voltar ao menu</button>
        </div>
      </div>
    </section>
  </main>
}
