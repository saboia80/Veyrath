import { delta, emit, playerAnchor } from '../events'
import type { GameState } from '../../types/game'
import { PHASES, RULES } from '../rules/config'
import { other } from '../rules/outcome'
import { expireModifiers } from '../effects/creatures'
import { processAbilityEvents } from '../effects/abilities'
import { drawOne } from './draw'
export function renew(state: GameState): void {
  const p = state.players[state.active]
  p.turns++
  p.spellsActivated = 0
  p.spellsResolved = 0
  p.capacity = Math.min(p.turns, RULES.maxEssence)
  delta(state, playerAnchor('essence', p.id), p.capacity - p.essence, 'ESSÊNCIA')
  p.essence = p.capacity
  p.creatures.forEach(c => { if (c) c.attacked = false })
  state.history.push('Jogador ' + (p.id + 1) + ' renovou Essência.')
  state.abilityEvents.push({ kind: 'renewal', owner: p.id })
  processAbilityEvents(state)
}
export function advance(state: GameState): void {
  if (state.phase === 'Encerramento') {
    state.active = other(state.active)
    state.turn++
    for (const player of state.players) player.resonanceUses = {}
    state.phase = 'Renovação'
    renew(state)
  } else {
    state.phase = PHASES[PHASES.indexOf(state.phase) + 1]
    if (state.phase === 'Compra' && state.turn !== 1) drawOne(state, state.active)
    if (state.phase === 'Encerramento') {
      state.abilityEvents.push({ kind: 'turnEnd', owner: state.active })
      processAbilityEvents(state)
      expireModifiers(state)
    }
  }
  emit(state, { kind: 'phase', owner: state.active, turn: state.turn, phase: state.phase })
  state.history.push('Turno ' + state.turn + ' · ' + state.phase)
}


