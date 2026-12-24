import { delta, playerAnchor } from '../events'
import type { GameState, PlayerId, ResonanceCategory } from '../../types/game'
import { RULES } from '../rules/config'

export const RESONANCE_CATEGORIES: Readonly<Record<ResonanceCategory, string>> = Object.freeze({
  combatKill: 'Destruição em combate',
  voluntarySacrifice: 'Sacrifício voluntário',
  spellResolved: 'Magia resolvida',
  trapResolved: 'Armadilha resolvida',
})

export function resonanceUsed(state: GameState, owner: PlayerId, category: ResonanceCategory): boolean {
  return state.players[owner].resonanceUses?.[category] === state.turn
}

export function gainResonance(state: GameState, owner: PlayerId, amount: number, origin: string): number {
  if (!Number.isSafeInteger(amount) || amount <= 0) return 0
  const player = state.players[owner]
  const received = Math.max(0, Math.min(amount, RULES.maxResonance - player.resonance))
  player.resonance += received
  delta(state, playerAnchor('resonance', owner), received, 'RESSONÂNCIA')
  state.history.push('Jogador ' + (owner + 1) + ' · Ressonância por ' + origin + ': +' + received +
    ' (' + player.resonance + '/' + RULES.maxResonance + ').')
  return received
}

export function rewardResonance(state: GameState, owner: PlayerId, category: ResonanceCategory): number {
  if (resonanceUsed(state, owner, category)) return 0
  const player = state.players[owner]
  player.resonanceUses = { ...player.resonanceUses, [category]: state.turn }
  return gainResonance(state, owner, 1, RESONANCE_CATEGORIES[category].toLowerCase())
}

export function canSpendResonance(state: GameState, owner: PlayerId, amount: number): boolean {
  return Number.isSafeInteger(amount) && amount >= 0 && state.players[owner].resonance - amount >= RULES.minResonance
}

export function spendResonance(state: GameState, owner: PlayerId, amount: number, origin: string): boolean {
  if (!canSpendResonance(state, owner, amount)) return false
  if (amount === 0) return true
  const player = state.players[owner]
  player.resonance -= amount
  delta(state, playerAnchor('resonance', owner), -amount, 'RESSONÂNCIA')
  state.history.push('Jogador ' + (owner + 1) + ' consumiu ' + amount + ' de Ressonância por ' + origin +
    ' (' + player.resonance + '/' + RULES.maxResonance + ').')
  return true
}
