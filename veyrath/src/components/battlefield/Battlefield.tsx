import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { GameState, Player } from '../../types/game'
import { RULES, PHASES } from '../../engine/rules/config'
import { reducedMotion, type VisualSettings } from '../../visual/settings'
import { OFFICIAL_VISUAL_ART } from '../../visual/artwork'
import { OfficialIcon } from '../visual/OfficialArt'

export function ArenaEnvironment({ settings }: { settings: VisualSettings }) {
  const [systemReduced, setSystemReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden)
  const [failedBackground, setFailedBackground] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => setSystemReduced(media.matches)
    const updateVisibility = () => setVisible(!document.hidden)
    media.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      media.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [])

  const ambient = settings.ambient && !reducedMotion(settings, systemReduced) && visible
  return <div className="bf-environment" aria-hidden="true" data-ambient={ambient ? 'on' : 'off'} data-intensity={settings.intensity} data-official-background={failedBackground ? 'false' : 'true'}>
    {!failedBackground
      ? <img className="bf-official-arena" src={OFFICIAL_VISUAL_ART.arena} alt="" onError={() => setFailedBackground(true)}/>
      : <svg className="bf-arena-structure" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs>
        <linearGradient id="bf-platform" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#514565"/><stop offset=".48" stopColor="#171a2a"/><stop offset="1" stopColor="#40364d"/>
        </linearGradient>
        <radialGradient id="bf-fracture">
          <stop stopColor="#b48aff" stopOpacity=".55"/><stop offset=".65" stopColor="#7044ad" stopOpacity=".18"/><stop offset="1" stopColor="#4c2b72" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <ellipse className="bf-portal-aura" cx="600" cy="350" rx="270" ry="230" fill="url(#bf-fracture)"/>
      <path d="M70 105 225 68 355 98 475 57 600 82 726 53 850 91 982 63 1134 112 1088 287 1135 472 1002 610 846 585 722 638 594 605 457 649 332 598 198 626 79 568 112 390 65 260Z"
        fill="url(#bf-platform)" fillOpacity=".22" stroke="#c6a56b" strokeOpacity=".25" strokeWidth="2"/>
      <path d="M160 140 316 119 441 142 600 111 758 143 889 117 1041 153 1013 291 1051 440 920 551 769 524 606 574 454 535 303 568 170 510 192 388 147 262Z"
        stroke="#a66cff" strokeOpacity=".22" strokeWidth="2" strokeDasharray="4 13"/>
      <path className="bf-portal-ring" d="M600 205 725 273 750 350 725 427 600 495 475 427 450 350 475 273Z"
        stroke="#d8b7ff" strokeOpacity=".48" strokeWidth="2"/>
      <path d="m600 230 100 56 20 64-20 64-100 56-100-56-20-64 20-64zM600 254v192M485 350h230M500 286l200 128m0-128L500 414"
        stroke="#c6a56b" strokeOpacity=".3" strokeWidth="1.5"/>
      <path d="M80 350h370m300 0h370M600 80v125m0 290v125" stroke="#a66cff" strokeOpacity=".18" strokeWidth="2" strokeDasharray="8 12"/>
      <path className="bf-crystal bf-crystal-left" d="m116 262 18-56 22 58-20 38zM1050 479l24-73 28 75-27 44z"
        fill="#9a74d5" fillOpacity=".26" stroke="#d5b6ff" strokeOpacity=".56"/>
      <path className="bf-crystal bf-crystal-right" d="m1057 190 19-59 24 64-22 43zM131 479l19-57 22 61-20 38z"
        fill="#9a74d5" fillOpacity=".2" stroke="#d5b6ff" strokeOpacity=".5"/>
    </svg>}
    <span className="bf-environment-vignette"/>
  </div>
}

function ResourceIndicators({ player }: { player: Player }) {
  const crystalCount = Math.max(RULES.maxEssence, player.essence)
  return   <div className="bf-resources resources">
    <div className="bf-resource bf-essence" data-duel-anchor={'essence-' + player.id} aria-label={`Essência ${player.essence} disponível, capacidade ${player.capacity} de ${RULES.maxEssence}`}>
      <span className="bf-resource-heading"><OfficialIcon name="essence"/> Essência <b>{player.essence}/{player.capacity}</b></span>
      <span className="bf-crystals" aria-hidden="true">{Array.from({ length: crystalCount }, (_, index) =>
        <i key={index} className={index < player.essence ? (index < player.capacity ? 'charged' : 'overflow') : index < player.capacity ? 'empty' : 'sealed'}/>)}</span>
      <small>Disponível / capacidade</small>
    </div>
    <div className="bf-resource bf-resonance resonance-resource" data-duel-anchor={'resonance-' + player.id} aria-label={`Ressonância ${player.resonance} de ${RULES.maxResonance}`}>
      <span className="bf-resource-heading"><OfficialIcon name="resonance"/> Ressonância <b>{player.resonance}/{RULES.maxResonance}</b></span>
      <span className="bf-resonance-meter" aria-hidden="true">{Array.from({ length: RULES.maxResonance }, (_, index) =>
        <i key={index} className={index < player.resonance ? 'charged' : 'empty'}/>)}</span>
      <progress className="bf-sr-only-progress" max={RULES.maxResonance} value={player.resonance} aria-label={`Ressonância do Jogador ${player.id + 1}`}/>
      <small>Energia dimensional acumulada</small>
    </div>
  </div>
}

export function PlayerStatus({ player, active, onAttackCore, attackCoreDisabled }: {
  player: Player
  active: boolean
  onAttackCore?: () => void
  attackCoreDisabled?: boolean
}) {
  return <header className="bf-player-status" data-active={active}>
    <div className="bf-player-identity">
      <span className="bf-player-mark" aria-hidden="true">{active ? '✦' : '◇'}</span>
      <span><small>{active ? 'JOGADOR ATIVO' : 'ADVERSÁRIO'}</small><strong>Jogador {player.id + 1}</strong></span>
    </div>
    <div className="bf-core-status" data-duel-anchor={'core-' + player.id} aria-label={`Núcleo Vital do Jogador ${player.id + 1}: ${player.core} de ${RULES.core}`}>
      <div><span className="bf-core-label"><OfficialIcon name="vitalCore"/> NÚCLEO VITAL</span><b>{player.core.toLocaleString('pt-BR')} <small>/ {RULES.core.toLocaleString('pt-BR')}</small></b></div>
      <progress max={RULES.core} value={Math.min(player.core, RULES.core)} aria-label={`Vida do Núcleo do Jogador ${player.id + 1}`}/>
    </div>
    <ResourceIndicators player={player}/>
    {onAttackCore && <button className="bf-core-action" disabled={attackCoreDisabled} onClick={onAttackCore}>Atacar Núcleo</button>}
  </header>
}

export function CreatureZone({ playerId, slot, state, children, instanceId }: {
  playerId: number
  slot: number
  state: 'empty' | 'ready' | 'used' | 'new' | 'selected' | 'target' | 'blocked' | 'occupied'
  instanceId?: string
  children?: ReactNode
}) {
  const indicator = state === 'selected' ? 'Selecionada' : state === 'target' ? 'Alvo elegível' : state === 'ready' ? 'Pronta para atacar' : undefined
  return <div className="bf-creature-zone" data-duel-anchor={'field-' + playerId + '-' + slot} data-field-instance={instanceId} data-state={state} aria-label={`Zona de criatura ${slot + 1} do Jogador ${playerId + 1}${state === 'empty' ? ', vazia' : indicator ? ', ' + indicator : ''}`}>
    {children ?? <><span className="bf-zone-rune" aria-hidden="true">◇</span><small>CRIATURA {String(slot + 1).padStart(2, '0')}</small><span className="bf-empty-label">Zona disponível</span></>}
    {indicator && <span className="bf-zone-indicator" aria-hidden="true">{indicator}</span>}
  </div>
}

export function SupportZone({ playerId, slot, occupied, children }: {
  playerId: number
  slot: number
  occupied: boolean
  children?: ReactNode
}) {
  return <div className="bf-support-zone" data-duel-anchor={'support-' + playerId + '-' + slot} data-occupied={occupied} aria-label={`Zona de suporte ${slot + 1} do Jogador ${playerId + 1}${occupied ? ', ocupada' : ', vazia'}`}>
    {children ?? <><span aria-hidden="true">✧</span><small>SUPORTE {slot + 1}</small></>}
  </div>
}

export function AuxiliaryZones({ player, active, onRuins, onVoid, onConvergence, convergenceDisabled = false }: {
  player: Player
  active: boolean
  onRuins: () => void
  onVoid: () => void
  onConvergence: () => void
  convergenceDisabled?: boolean
}) {
  return <div className="bf-auxiliary-zones" aria-label={`Zonas auxiliares do Jogador ${player.id + 1}`}>
    <span className="bf-deck-pile" data-duel-anchor={'deck-' + player.id} aria-label={`Baralho: ${player.deck.length} cartas`}>
      <i aria-hidden="true"/><i aria-hidden="true"/><i aria-hidden="true"/><span>BARALHO <b>{player.deck.length}</b></span>
    </span>
    <button className="bf-zone-action bf-ruins" data-duel-anchor={'ruins-' + player.id} onClick={onRuins}><OfficialIcon name="ruins"/> RUÍNAS <b>{player.ruins.length}</b></button>
    <button className="bf-zone-action bf-void" data-duel-anchor={'void-' + player.id} onClick={onVoid}><OfficialIcon name="void"/> VAZIO <b>{player.void.length}</b></button>
    {active
      ? <button className="bf-zone-action bf-convergence convergence-button" disabled={convergenceDisabled} onClick={onConvergence}><OfficialIcon name="convergence"/> CONVERGÊNCIA <b>{player.convergence.length}/{RULES.convergence}</b></button>
      : <span className="bf-zone-action bf-hidden-zone convergence-hidden" aria-label="Deck de Convergência adversário oculto"><OfficialIcon name="convergence"/> CONVERGÊNCIA <b>OCULTA</b></span>}
  </div>
}

export function DimensionalZone({ active, children }: { active: boolean; children?: ReactNode }) {
  return <section className="bf-dimensional-zone dimension" data-duel-anchor="dimension" data-active={active} aria-label="Zona Dimensional compartilhada">
    <span className="bf-dimension-caption"><i/> FRATURA DIMENSIONAL <i/></span>
    <div className="bf-portal">
      <span className="bf-portal-rune" aria-hidden="true">◇</span>
      {children ?? <span className="bf-dimension-empty">PORTAL INATIVO · ZONA COMPARTILHADA</span>}
    </div>
  </section>
}

export function PhaseBar({ game, locked, pendingMessage, onAdvance, onEndTurn }: {
  game: GameState
  locked: boolean
  pendingMessage: string
  onAdvance: () => void
  onEndTurn: () => void
}) {
  return <section className="bf-phasebar turnbar" aria-label="Progresso do turno">
    <div className="bf-turn-label" data-duel-anchor="phase"><small>TURNO {game.turn} · JOGADOR {game.active + 1}</small><strong>{game.phase}</strong></div>
    <nav aria-label="Fases do duelo"><ol>{PHASES.map((phase, index) =>
      <li key={phase} data-step={String(index + 1).padStart(2, '0')} className={game.phase === phase ? 'current' : ''} aria-current={game.phase === phase ? 'step' : undefined}>
        <span className="bf-phase-number" data-step={String(index + 1).padStart(2, '0')} aria-hidden="true"/><span>{phase}</span>
      </li>)}</ol></nav>
    <div className="bf-phase-actions">
      <span className="bf-phase-status" role="status" aria-live="polite">{pendingMessage}</span>
      <div className="controls"><button className="bf-advance" disabled={locked} onClick={onAdvance}>Avançar fase <span aria-hidden="true">→</span></button>
        <button disabled={locked} onClick={onEndTurn}>Encerrar turno</button></div>
    </div>
  </section>
}

export function BattleHistory({ game, instruction, children }: {
  game: GameState
  instruction: string
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return <aside className="bf-history" data-open={open}>
    <div className="bf-history-heading"><div><span className="bf-section-kicker">REGISTRO DA PARTIDA</span><h2>Crônicas</h2></div>
      <button aria-expanded={open} aria-controls="bf-history-events" onClick={() => setOpen(value => !value)}>
        {open ? 'Recolher' : `Histórico · ${game.history.length}`}<span aria-hidden="true">{open ? '⌃' : '⌄'}</span>
      </button>
    </div>
    {instruction && <p className="bf-instruction">{instruction}</p>}
    {children}
    <ol id="bf-history-events" className="bf-history-events" aria-label="Eventos anteriores da partida" hidden={!open}>
      {[...game.history].reverse().map((event, index) => <li key={game.history.length - index}>{event}</li>)}
      {!game.history.length && <li>A partida ainda não registrou eventos.</li>}
    </ol>
  </aside>
}
