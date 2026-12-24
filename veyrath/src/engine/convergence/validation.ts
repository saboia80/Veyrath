import { catalog, creatureDefinition } from '../../cards/alpha'
import type { Creature, GameState, HybridCreatureDefinition, PlayerId } from '../../types/game'
import { canSpendResonance } from '../resources/resonance'
import { listIssues } from '../validation/deck'
import { tributeError } from '../effects/tribute'

export function validateConvergenceDeck(deck: readonly string[]): string[] {
  return listIssues(deck,'convergence').map(issue=>issue.message)
}

export function fusionMaterials(state: GameState, owner: PlayerId, card: HybridCreatureDefinition, factionIndex: 0 | 1): Creature[] {
  return state.players[owner].creatures.filter((creature): creature is Creature => {
    if (!creature) return false
    const material = creatureDefinition(creature.definitionId)
    return !material.convergence && material.cost >= card.convergence.minOriginalCost && material.faction === card.convergence.factions[factionIndex]
  })
}

export function fusionSlots(state: GameState, owner: PlayerId, materials: readonly string[]): number[] {
  return state.players[owner].creatures.flatMap((c, slot) => !c || materials.includes(c.id) ? [slot] : [])
}

export function convergenceAvailability(state: GameState, owner: PlayerId, cardId: string): string | undefined {
  const player = state.players[owner]
  const instance = player.convergence.find(c => c.id === cardId)
  const card = instance && catalog[instance.definitionId]
  if (!card?.convergence) return 'Carta indisponível no Deck de Convergência.'
  if (state.active !== owner || state.phase !== 'Convergência') return 'Realize a Fusão na fase de Convergência própria.'
  if (state.outcome || state.pendingAbility || state.pendingDraw || state.pendingResolution || state.exhausted !== null) return 'Conclua a resolução ou escolha pendente.'
  if (player.essence < card.convergence.essence || !canSpendResonance(state, owner, card.convergence.resonance)) return 'Recursos insuficientes.'
  if (!fusionMaterials(state, owner, card, 0).length || !fusionMaterials(state, owner, card, 1).length) return 'Materiais elegíveis insuficientes.'
}

export function fusionError(state: GameState, owner: PlayerId, cardId: string, materials: readonly string[], slot: number): string | undefined {
  const error = convergenceAvailability(state, owner, cardId)
  if (error) return error
  const card = creatureDefinition(state.players[owner].convergence.find(c => c.id === cardId)!.definitionId) as HybridCreatureDefinition
  const paymentError = tributeError(state, { actor: owner, owner, purpose: 'convergenceMaterial', ids: materials, count: 2 })
  if (paymentError) return paymentError
  if (![0, 1].every(index => fusionMaterials(state, owner, card, index as 0 | 1).some(c => materials.includes(c.id)))) return 'Facções dos materiais incompatíveis.'
  if (!Number.isInteger(slot) || !fusionSlots(state, owner, materials).includes(slot)) return 'Posição de destino indisponível.'
}
