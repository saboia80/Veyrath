import { delta, emit, playerAnchor, type FusionMaterial } from '../events'
import { creatureDefinition } from '../../cards/alpha'
import { factionLabel } from '../../cards/factions'
import type { Command, GameState } from '../../types/game'
import { currentAttack, locateCreature, placeCreature } from '../effects/creatures'
import { payTribute } from '../effects/tribute'
import { spendResonance } from '../resources/resonance'
import { processAbilityEvents } from '../effects/abilities'
import { fusionError } from './validation'

export function converge(state: GameState, command: Extract<Command, { type: 'converge' }>): string | undefined {
  const owner = state.active
  const error = fusionError(state, owner, command.cardId, command.materials, command.slot)
  if (error) return error
  const player = state.players[owner]
  const index = player.convergence.findIndex(c => c.id === command.cardId)
  const source = player.convergence[index]
  const card = creatureDefinition(source.definitionId)
  if (!card.convergence) return 'Receita inválida.'
  function snapshot(id: string): FusionMaterial {
    const { creature, slot } = locateCreature(state, id)!
    return { card: { id, definitionId: creature.definitionId }, position: { owner, slot } }
  }
  const snapshots = [snapshot(command.materials[0]), snapshot(command.materials[1])] as const
  const materials = snapshots.map(({card}) => creatureDefinition(card.definitionId))
  state.history.push('Jogador ' + (owner + 1) + ' iniciou Fusão Dimensional: ' + materials.map(c => c.name + ' (' + factionLabel(c) + ')').join(' e ') + '.')
  player.essence -= card.convergence.essence
  delta(state, playerAnchor('essence', player.id), -card.convergence.essence, 'ESSÊNCIA')
  state.history.push('Essência consumida: ' + card.convergence.essence + '.')
  spendResonance(state, owner, card.convergence.resonance, 'Fusão Dimensional')
  const tributeError = payTribute(state, { actor: owner, owner, purpose: 'convergenceMaterial', ids: command.materials, count: 2 })
  if (tributeError) return tributeError
  player.convergence.splice(index, 1)
  const result = placeCreature(state, owner, source, command.slot)
  state.history.push('Convergência concluída: ' + card.name + ' · ' + factionLabel(card) + '.')
  processAbilityEvents(state)
  emit(state, { kind: 'convergence', materials: snapshots, card: { id: source.id, definitionId: source.definitionId },
    position: { owner, slot: command.slot }, attack: currentAttack(result), resistance: result.resistance })
}
