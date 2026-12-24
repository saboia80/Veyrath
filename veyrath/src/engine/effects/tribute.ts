import { creatureDefinition } from '../../cards/alpha'
import type { Creature, GameState, PlayerId, TributePurpose } from '../../types/game'
import { CONVERGENCE_MATERIAL_REQUIREMENTS } from '../convergence/recipes'
export { CONVERGENCE_MATERIAL_REQUIREMENTS } from '../convergence/recipes'
import { rewardResonance } from '../resources/resonance'
import { locateCreature, removeCreature } from './creatures'

// Internal contract for authorized effects. There is no public tribute command.
export interface TributeRequest {
  actor: PlayerId
  owner: PlayerId
  purpose: TributePurpose
  ids: readonly string[]
  count: number
  sourceId?: string
  eligible?: (creature: Creature) => boolean
}

export function tributeError(state: GameState, request: TributeRequest): string | undefined {
  const { actor, owner, purpose, ids, count, eligible } = request
  if (state.outcome || state.pendingDraw || state.pendingAbility) return 'Há uma escolha incompatível.'
  if (state.pendingResolution && (state.pendingResolution.owner !== actor || state.pendingResolution.source.id !== request.sourceId)) return 'Há uma resolução incompatível.'
  if (purpose === 'forcedSacrifice' ? actor === owner : actor !== owner) return 'Controlador não autorizado.'
  if (!Number.isSafeInteger(count) || count < 1 || ids.length !== count || new Set(ids).size !== count) return 'Quantidade de tributos inválida.'
  if (purpose === 'convergenceMaterial' && count !== CONVERGENCE_MATERIAL_REQUIREMENTS.count) return 'Quantidade de materiais inválida.'
  for (const id of ids) {
    const entry = locateCreature(state, id)
    if (!entry || entry.player.id !== owner || (eligible && !eligible(entry.creature))) return 'Criatura inelegível para tributo.'
    if (purpose === 'convergenceMaterial') {
      const card = creatureDefinition(entry.creature.definitionId)
      if (card.convergence || card.cost < CONVERGENCE_MATERIAL_REQUIREMENTS.minOriginalCost) return 'Material deve ser convencional e ter custo original suficiente.'
    }
  }
}

export function payTribute(state: GameState, request: TributeRequest): string | undefined {
  const error = tributeError(state, request)
  if (error) return error
  for (const id of request.ids) removeCreature(state, id, request.purpose)
  if (request.purpose === 'voluntarySacrifice') rewardResonance(state, request.owner, 'voluntarySacrifice')
}
