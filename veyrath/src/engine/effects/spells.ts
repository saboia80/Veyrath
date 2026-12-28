import { delta, emit, playerAnchor } from '../events'
import { hasFaction } from '../../cards/factions'
import { definition } from '../../cards/alpha'
import type { Command, GameState, PlayerId, CardDefinition } from '../../types/game'
import { locateCreature } from './creatures'
import { resumeResolution, type TriggerEvent } from './resolution'
import { resolveTraps } from './traps'
export function effectiveCost(state: GameState, owner: PlayerId, card: CardDefinition): number {
  if (card.convergence) throw new Error("Criatura híbrida possui custo próprio de Fusão.")
  if (card.kind !== 'spell' || card.dimensional || owner !== state.active || state.players[owner].spellsActivated !== 0 || !state.dimension) return card.cost
  const dimension = definition(state.dimension.definitionId)
  return dimension.kind === 'spell' ? Math.max(0, card.cost - (dimension.spellDiscount ?? 0)) : card.cost
}
export function castSpellError(state: GameState, command: Extract<Command, { type: 'cast' }>): string | undefined {
  const p = state.players[state.active]
  const source = p.hand.find(c => c.id === command.cardId)
  if (!source) return 'Carta indisponível na mão.'
  const card = definition(source.definitionId)
  if (card.kind !== 'spell') return 'Esta carta não é uma magia.'
  if (state.phase !== 'Preparação' && !(state.phase === 'Combate' && card.combatPlayable)) return 'Ative esta magia na fase permitida.'
  if (card.target === 'ally' && locateCreature(state, command.targetId)?.player.id !== p.id) return 'Escolha uma criatura aliada válida.'
  if (card.target === 'enemy' && locateCreature(state, command.targetId)?.player.id !== (p.id === 0 ? 1 : 0)) return 'Escolha uma criatura inimiga válida.'
  if (card.secondAllyTarget && (!command.secondaryTargetId || command.secondaryTargetId === command.targetId || locateCreature(state,command.secondaryTargetId)?.player.id !== p.id)) return 'Escolha outra criatura aliada para receber o efeito.'
  if (card.secondEnemyTarget && locateCreature(state,command.secondaryTargetId)?.player.id !== (p.id === 0 ? 1 : 0)) return 'Escolha uma criatura inimiga válida.'
  if (!card.secondAllyTarget && !card.secondEnemyTarget && command.secondaryTargetId !== undefined) return 'Esta magia não possui segundo alvo.'
  if (card.targetFaction && command.targetId) { const target = locateCreature(state,command.targetId); if (!target || !hasFaction(definition(target.creature.definitionId),card.targetFaction)) return 'Escolha uma criatura da facção exigida.' }
  if (card.target === 'ruinsCreature') {
    const item = p.ruins.find(c => c.id === command.targetId); const target = item && definition(item.definitionId)
    if (!target || target.kind !== 'creature' || target.convergence || (card.ruinsFaction && !hasFaction(target,card.ruinsFaction)) || (card.ruinsMaxCost !== undefined && target.cost > card.ruinsMaxCost)) return 'Escolha uma criatura elegível nas suas Ruínas.'
    if (card.requiresFreeCreatureSlot && !p.creatures.includes(null)) return 'Espaço de criatura indisponível.'
  }
  if (card.target === 'none' && command.targetId !== undefined) return 'Esta magia não possui alvo.'
  const cost = effectiveCost(state, p.id, card)
  if (p.essence < cost) return 'Essência insuficiente.'
}

export function castSpell(state: GameState, command: Extract<Command, { type: 'cast' }>): string | undefined {
  const error = castSpellError(state, command)
  if (error) return error
  const p = state.players[state.active]
  const index = p.hand.findIndex(c => c.id === command.cardId)
  const source = p.hand[index]
  const card = definition(source.definitionId)
  if (card.kind !== 'spell') return 'Esta carta não é uma magia.'
  const cost = effectiveCost(state, p.id, card)
  p.essence -= cost
  delta(state, playerAnchor('essence', p.id), -cost, 'ESSÊNCIA')
  p.spellsActivated++
  p.hand.splice(index, 1)
  state.history.push('Jogador ' + (p.id + 1) + ' ativou ' + card.name + ' por ' + cost + ' de Essência.')
  const event: TriggerEvent = { type: 'spellActivated', actor: p.id, spellTargetIds: [command.targetId, command.secondaryTargetId].filter((id): id is string => !!id), damage: 0, cancelled: false }
  resolveTraps(state, event)
  if (event.cancelled) {
    p.ruins.push(source)
    emit(state, { kind: 'effect', at: 'phase', category: 'cancel', label: 'Magia anulada · ' + card.name })
    state.history.push(card.name + ' foi anulada.')
    return
  }
  state.pendingResolution = { owner: p.id, source, targetId: command.targetId, secondaryTargetId: command.secondaryTargetId, effects: [...card.effects] }
  resumeResolution(state)
}

