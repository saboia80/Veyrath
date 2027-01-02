import { delta, emit, playerAnchor } from '../events'
import { hasFaction } from '../../cards/factions'
import { definition } from '../../cards/alpha'
import type { Command, GameState, PlayerId, SetTrap, TrapDefinition } from '../../types/game'
import { rewardResonance } from '../resources/resonance'
import { other } from '../rules/outcome'
import { currentShield, locateCreature } from './creatures'
import { applyEffect, type TriggerEvent } from './resolution'
import { abilityTargets, processAbilityEvents, type Reaction } from './abilities'
export function setTrap(state: GameState, command: Extract<Command, { type: 'setTrap' }>): string | undefined {
  const error = setTrapError(state, command)
  if (error) return error
  const p = state.players[state.active]
  const index = p.hand.findIndex(c => c.id === command.cardId)
  const instance = p.hand[index]
  const card = definition(instance.definitionId)
  if (card.kind !== 'trap') return 'Esta carta não é uma armadilha.'
  const slot = command.slot ?? p.support.indexOf(null)
  p.essence -= card.cost
  delta(state, playerAnchor('essence', p.id), -card.cost, 'ESSÊNCIA')
  p.hand.splice(index, 1)
  p.support[slot] = { ...instance, placedTurn: state.turn, order: state.nextTrapOrder++ }
  state.history.push('Jogador ' + (p.id + 1) + ' posicionou uma armadilha.')
}

export function setTrapError(state: GameState, command: Extract<Command, { type: 'setTrap' }>): string | undefined {
  if (state.phase !== 'Preparação') return 'Posicione armadilhas durante a Preparação.'
  const p = state.players[state.active]
  const instance = p.hand.find(c => c.id === command.cardId)
  if (!instance) return 'Carta indisponível na mão.'
  const card = definition(instance.definitionId)
  if (card.kind !== 'trap') return 'Esta carta não é uma armadilha.'
  const slot = command.slot ?? p.support.indexOf(null)
  if (!Number.isInteger(slot) || slot < 0 || slot >= p.support.length || p.support[slot] !== null) return 'Espaço de suporte indisponível.'
  if (p.essence < card.cost) return 'Essência insuficiente.'
}
function eligible(state: GameState, owner: PlayerId, trap: SetTrap, card: TrapDefinition, event: TriggerEvent): boolean {
  if (trap.placedTurn >= state.turn || event.cancelled || card.trigger !== event.type || (event.type === 'creatureSacrificed' ? owner !== event.actor : owner !== other(event.actor))) return false
  if (event.type === 'creatureSacrificed') return true
  if (event.type === 'spellActivated') return !card.spellTargetFaction || !!event.spellTargetIds?.some(id => { const target = locateCreature(state,id); return !!target && target.player.id === owner && hasFaction(definition(target.creature.definitionId),card.spellTargetFaction!) })
  if (event.type === 'creatureDestroyed') {
    if (event.returnedDamage && !card.triggerOnReturn) return false
    if (card.victimFaction && (!event.destroyedDefinitionId || !hasFaction(definition(event.destroyedDefinitionId),card.victimFaction))) return false
    if (card.independentOfKiller) return true
    if (!locateCreature(state, event.attackerId)) return false
    if (card.choiceAbility) return true
  }
  const attacker = locateCreature(state, event.attackerId)
  if (!attacker || attacker.player.id !== event.actor) return false
  if (event.type === 'coreAttacked') return state.players[owner].creatures.every(c => !c)
  if (event.type === 'creatureDestroyed') return true
  const defender = locateCreature(state, event.defenderId)
  if (!defender || defender.player.id !== owner) return false
  if (card.defenderFaction && !hasFaction(definition(defender.creature.definitionId), card.defenderFaction)) return false
  if (card.defenderHasShield && currentShield(defender.creature) <= 0) return false
  return !card.effects.some(effect => effect.kind === 'reduceDamage') || event.damage > 0
}
export function trapReactions(state: GameState, event: TriggerEvent): Reaction[] {
  return state.players.flatMap(p => p.support.flatMap(trap => {
    if (!trap) return []
    const card = definition(trap.definitionId)
    if (card.kind !== 'trap' || card.trigger !== event.type) return []
    return [{ owner: p.id, order: trap.order, resolve: () => {
      const slot = p.support.findIndex(t => t?.id === trap.id)
      if (slot < 0 || !eligible(state, p.id, trap, card, event)) return
      if (card.choiceAbility && !abilityTargets(state,p.id,card.choiceAbility,trap.id).length) return
      p.support[slot] = null
      emit(state, { kind: 'effect', at: 'support-' + p.id + '-' + slot, category: 'trap', label: card.name })
      p.ruins.push({ id: trap.id, definitionId: trap.definitionId })
      state.history.push('Armadilha ativada: ' + card.name + '.')
      if (card.choiceAbility) state.abilityEvents.push({kind:'trapChoice',owner:p.id,ability:card.choiceAbility,source:{...trap,resistance:0,maxResistance:0,summonedTurn:trap.placedTurn,attacked:false,modifiers:[]}})
      for (const effect of card.effects) applyEffect(state, effect, { owner: p.id, source: trap, event })
      if (event.cancelled) state.history.push(card.name + ' anulou a ação.')
      rewardResonance(state, p.id, 'trapResolved')
    } }]
  }))
}
export function resolveTraps(state: GameState, event: TriggerEvent): void {
  const reactions = trapReactions(state, event).sort((a, b) =>
    Number(a.owner !== state.active) - Number(b.owner !== state.active) || a.order - b.order)
  for (const reaction of reactions) {
    reaction.resolve()
    processAbilityEvents(state)
  }
}
