import { emit, fieldAnchor, playerAnchor } from '../events'
import { hasFaction } from '../../cards/factions'
import { creatureDefinition, definition } from '../../cards/alpha'
import type { AbilityDefinition, AbilityEvent, CardInstance, Command, Creature, GameState, PlayerId } from '../../types/game'
import { canSpendResonance, spendResonance } from '../resources/resonance'
import { RULES } from '../rules/config'
import { other } from '../rules/outcome'
import { abilitiesBlocked, locateCreature } from './creatures'
import { applyEffect, type TriggerEvent } from './resolution'
import { trapReactions } from './traps'

export class AbilityCycleError extends Error {}
export interface Reaction { owner: PlayerId; order: number; resolve: () => void }
interface FieldAbilitySource { owner: PlayerId; order: number; creature: Creature; ability: AbilityDefinition }
function ordered<T extends { owner: PlayerId; order: number }>(state: GameState, reactions: T[]): T[] {
  return reactions.sort((a, b) => Number(a.owner !== state.active) - Number(b.owner !== state.active) || a.order - b.order)
}
function usageKey(ability: AbilityDefinition, creature: Creature): string {
  return ability.limit?.scope === 'player' ? ability.id : ability.id + ':' + creature.id
}
export function abilityUses(state: GameState, owner: PlayerId, creature: Creature): number {
  const ability = creatureDefinition(creature.definitionId).ability
  const usage = state.players[owner].abilityUses[usageKey(ability, creature)]
  return usage?.turn === state.turn ? usage.count : 0
}
function limitReached(state: GameState, owner: PlayerId, creature: Creature, ability: AbilityDefinition): boolean {
  return !!ability.limit && abilityUses(state, owner, creature) >= ability.limit.count
}
export function abilityTargets(state: GameState, owner: PlayerId, ability: AbilityDefinition, sourceId?: string): CardInstance[] {
  const target = ability.target
  if (!target) return []
  if (target.kind === 'ruins') {
    if (!state.players[owner].creatures.includes(null)) return []
    return state.players[owner].ruins.filter(instance => {
      const card = definition(instance.definitionId)
      return card.kind === 'creature' && !card.convergence && card.cost <= target.maxCost
    })
  }
  if (target.kind === 'allyFactionOther' || target.kind === 'allyFaction') return state.players[owner].creatures.filter((c): c is Creature => !!c && (target.kind === 'allyFaction' || c.id !== sourceId) && hasFaction(creatureDefinition(c.definitionId), target.faction))
  if (target.kind === 'allyOther' || target.kind === 'ally') return state.players[owner].creatures.filter((c): c is Creature => !!c && (target.kind === 'ally' || c.id !== sourceId))
  if (target.kind === 'creatureRuinsToHand') {
    if (state.players[owner].hand.length >= RULES.handLimit) return []
    return state.players[owner].ruins.filter(instance => { const card = definition(instance.definitionId); return card.kind === 'creature' && !card.convergence && hasFaction(card, target.faction) && (target.maxCost === undefined || card.cost <= target.maxCost) && (target.exactCost === undefined || card.cost === target.exactCost) })
  }
  if (target.kind === 'instantSpellRuins' || target.kind === 'spellRuinsToHand') {
    if (state.players[owner].hand.length >= RULES.handLimit) return []
    return state.players[owner].ruins.filter(instance => {
      const card = definition(instance.definitionId)
      return card.kind === 'spell' && (target.kind === 'instantSpellRuins' ? !card.dimensional : card.faction === target.faction)
    })
  }
  return state.players[other(owner)].creatures.filter((c): c is Creature => !!c &&
    (target.maxResistance === undefined || c.resistance <= target.maxResistance))
}
function perform(state: GameState, owner: PlayerId, creature: Creature, ability: AbilityDefinition, targetId?: string, event?: TriggerEvent, secondaryTargetId?: string): void {
  const p = state.players[owner]
  if (!spendResonance(state, owner, ability.resonanceCost ?? 0, ability.name)) return
  if (ability.limit) p.abilityUses[usageKey(ability, creature)] = { turn: state.turn, count: abilityUses(state, owner, creature) + 1 }
  const location = locateCreature(state, creature.id)
  emit(state, { kind: 'effect', at: location ? fieldAnchor({ owner, slot: location.slot }) : playerAnchor('core', owner), category: 'ability', label: ability.name, sourceDefinitionId: creature.definitionId })
  state.history.push('Habilidade ativada: ' + ability.name + ' (' + definition(creature.definitionId).name + ').')
  for (const effect of ability.effects) applyEffect(state, effect, { owner, source: creature, targetId, secondaryTargetId, event, abilityId: ability.id })
}
function reaction(state: GameState, owner: PlayerId, creature: Creature, trigger: AbilityDefinition['trigger'], deceased = false, event?: TriggerEvent): Reaction | undefined {
  const ability = abilityForTrigger(creature, trigger)
  if (!ability) return undefined
  return { owner, order: creature.order ?? creature.summonedTurn, resolve: () => {
    const current = deceased ? creature : locateCreature(state, creature.id)?.creature
    if (!current || abilitiesBlocked(current) || limitReached(state, owner, current, ability)) return
    if (!canSpendResonance(state, owner, ability.resonanceCost ?? 0)) return
    if (ability.target) {
      if (!abilityTargets(state, owner, ability, current.id).length) {
        state.history.push(ability.name + ': sem alvos válidos.')
        return
      }
      state.pendingAbility = { owner, sourceId: current.id, abilityId: ability.id, ...(deceased ? { sourceSnapshot: current } : {}) }
      state.history.push(ability.name + ': aguarda escolha de alvo.')
      return
    }
    perform(state, owner, current, ability, undefined, event)
  } }
}
function abilityForTrigger(creature: Creature, trigger: AbilityDefinition['trigger']): AbilityDefinition | undefined {
  const ability = creatureDefinition(creature.definitionId).ability
  if (ability.trigger === trigger) return ability
  const extra = ability.additionalTriggers?.find(item => item.trigger === trigger)
  return extra ? { ...ability, trigger: extra.trigger, effects: extra.effects, target: undefined, requiredTarget: undefined } : undefined
}
function fieldAbilitySources(state: GameState, owner: PlayerId, trigger: AbilityDefinition['trigger'], excludeId?: string): FieldAbilitySource[] {
  return state.players[owner].creatures.flatMap(creature => {
    if (!creature || creature.id === excludeId) return []
    const ability = abilityForTrigger(creature, trigger)
    return ability ? [{ owner, order: creature.order ?? creature.summonedTurn, creature, ability }] : []
  })
}
function fieldReactions(state: GameState, owner: PlayerId, trigger: AbilityDefinition['trigger'], excludeId?: string, event?: TriggerEvent): Reaction[] {
  return fieldAbilitySources(state, owner, trigger, excludeId).flatMap(({ creature }) => {
    const result = reaction(state, owner, creature, trigger, false, event)
    return result ? [result] : []
  })
}
function eventReactions(state: GameState, event: AbilityEvent): Reaction[] {
  switch (event.kind) {
    case 'trapChoice': return [{owner:event.owner,order:event.source.order ?? 0,resolve:()=>{ state.pendingAbility = {owner:event.owner,sourceId:event.source.id,abilityId:event.ability.id,sourceSnapshot:event.source,reactionAbility:event.ability} }}]
    case 'summoned':
    case 'renewalSource':
    case 'combatSurvived': {
      const source = locateCreature(state, event.sourceId)?.creature
      const result = source && reaction(state, event.owner, source, event.kind === 'renewalSource' ? 'renewal' : event.kind)
      return result ? [result] : []
    }
    case 'sacrifice': { const own = event.sourceCreature && reaction(state, event.owner, event.sourceCreature, 'sacrifice', true); const traps = trapReactions(state,{type:'creatureSacrificed',actor:event.owner,damage:0,cancelled:false}); return [...fieldReactions(state, event.owner, 'sacrifice', event.sourceId), ...(own ? [own] : []), ...traps] }
    case 'combatDeath': {
      const reactions: Reaction[] = event.suppressCreature ? [] : fieldReactions(state, event.owner, 'allyCombatDeath', event.creature.id)
      const dead = !event.suppressCreature && reaction(state, event.owner, event.creature, 'combatDestroyed', true)
      if (dead) reactions.push(dead)
      const killer = locateCreature(state, event.killerId)
      if (killer && killer.player.id !== event.owner) {
        const result = !event.suppressCreature && reaction(state, killer.player.id, killer.creature, 'combatKill')
        if (result) reactions.push(result)
      }
      if (!killer || killer.player.id !== event.owner) reactions.push(...trapReactions(state, { type: 'creatureDestroyed', actor: other(event.owner),
        attackerId: event.killerId, defenderId: event.creature.id, destroyedDefinitionId:event.creature.definitionId, returnedDamage:event.returnedDamage, damage: 0, cancelled: false }))
      return reactions
    }
    default: return fieldReactions(state, event.owner, event.kind)
  }
}
export function processAbilityEvents(state: GameState): void {
  let count = 0
  while (state.abilityEvents.length > 0 && !state.pendingAbility && !state.pendingDraw) {
    if (++count > 100) throw new AbilityCycleError('Resolução excedeu o limite de gatilhos.')
    const event = state.abilityEvents.shift()!
    if (event.kind === 'renewal') {
      const sources = ordered(state,fieldAbilitySources(state,event.owner,'renewal'))
      state.abilityEvents.unshift(...sources.map(source => ({kind:'renewalSource' as const,owner:source.owner,sourceId:source.creature.id})))
      continue
    }
    for (const candidate of ordered(state, eventReactions(state, event))) candidate.resolve()
  }
}
export function resolveDirectAttackAbilities(state: GameState, event: TriggerEvent): void {
  if (event.type !== 'coreAttacked' || event.cancelled) return
  for (const candidate of ordered(state, fieldReactions(state, other(event.actor), 'directAttack', undefined, event))) candidate.resolve()
}
export function resolveCreatureAttackProtections(state: GameState, owner: PlayerId, event: TriggerEvent): void {
  if (event.type !== 'creatureAttacked' || event.cancelled || event.damage <= 0 || !event.defenderId) return
  const defender = locateCreature(state,event.defenderId)?.creature
  const reactions = ordered(state, fieldAbilitySources(state, owner, 'creatureAttacked')
    .filter(source => (source.creature.id === event.defenderId ? !!source.ability.protectSelf : !source.ability.protectSelf) && (!source.ability.protectFaction || (!!defender && hasFaction(creatureDefinition(defender.definitionId),source.ability.protectFaction))))
    .flatMap(source => { const candidate = reaction(state, owner, source.creature, 'creatureAttacked', false, event); return candidate ? [candidate] : [] }))
  for (const candidate of reactions) {
    if (event.cancelled || event.damage <= 0) break
    candidate.resolve()
  }
}
export function previewCreatureAttackProtection(state: GameState, owner: PlayerId, targetId: string, damage: number): number {
  let remaining = Math.max(0, damage)
  const target = locateCreature(state,targetId)?.creature
  const sources = ordered(state, fieldAbilitySources(state, owner, 'creatureAttacked').filter(source => (source.creature.id === targetId ? !!source.ability.protectSelf : !source.ability.protectSelf) && (!source.ability.protectFaction || (!!target && hasFaction(creatureDefinition(target.definitionId),source.ability.protectFaction)))))
  for (const { creature, ability } of sources) {
    if (remaining <= 0) break
    if (abilitiesBlocked(creature) || limitReached(state, owner, creature, ability)) continue
    const reduction = ability.effects.reduce((total, effect) => total + (effect.kind === 'reduceDamage' ? effect.amount : 0), 0)
    remaining = Math.max(0, remaining - reduction)
  }
  return Math.max(0, damage) - remaining
}
export function activeAbilityError(state: GameState, sourceId: string): string | undefined {
  if (state.outcome || state.pendingDraw || state.pendingResolution || state.pendingAbility) return 'Conclua a resolução ou escolha pendente.'
  if (state.phase !== 'Preparação') return 'Ative habilidades durante a Preparação.'
  const entry = locateCreature(state, sourceId)
  if (!entry || entry.player.id !== state.active) return 'Escolha uma criatura aliada válida.'
  const ability = creatureDefinition(entry.creature.definitionId).ability
  if (ability.trigger !== 'activated') return 'Esta habilidade não é ativável manualmente.'
  if (abilitiesBlocked(entry.creature)) return 'Habilidade bloqueada.'
  if (limitReached(state, entry.player.id, entry.creature, ability)) return 'Habilidade já utilizada neste turno.'
  if (!canSpendResonance(state, entry.player.id, ability.resonanceCost ?? 0)) return 'Ressonância insuficiente.'
  if (ability.requiresDamagedCore && entry.player.core >= RULES.core) return 'O Núcleo Vital já está completo.'
  if (ability.target && !abilityTargets(state, entry.player.id, ability, sourceId).length) return 'Nenhum alvo válido ou espaço disponível.'
  if (ability.secondEnemyTarget && !state.players[other(entry.player.id)].creatures.some(Boolean)) return 'Nenhuma criatura inimiga disponível.'
}
export function activeAbilityCommandError(state: GameState, sourceId: string, targetId?: string, secondaryTargetId?: string): string | undefined {
  const error = activeAbilityError(state, sourceId)
  if (error) return error
  const entry = locateCreature(state, sourceId)!
  const ability = creatureDefinition(entry.creature.definitionId).ability
  if (ability.target ? !abilityTargets(state, entry.player.id, ability, sourceId).some(c => c.id === targetId) : targetId !== undefined) return 'Alvo inválido para a habilidade.'
  if (ability.secondEnemyTarget ? locateCreature(state,secondaryTargetId)?.player.id !== other(entry.player.id) : secondaryTargetId !== undefined) return 'Segundo alvo inválido para a habilidade.'
}
export function activateAbility(state: GameState, command: Extract<Command, { type: 'activateAbility' }>): string | undefined {
  const error = activeAbilityCommandError(state, command.sourceId, command.targetId, command.secondaryTargetId)
  if (error) return error
  const entry = locateCreature(state, command.sourceId)!
  const ability = creatureDefinition(entry.creature.definitionId).ability
  perform(state, entry.player.id, entry.creature, ability, command.targetId, undefined, command.secondaryTargetId)
  processAbilityEvents(state)
}
export function abilityTargetChoiceError(state: GameState, targetId?: string): string | undefined {
  const pending = state.pendingAbility
  if (!pending) return 'Não há escolha de habilidade pendente.'
  const current = locateCreature(state, pending.sourceId)?.creature ?? pending.sourceSnapshot
  if (!current || abilitiesBlocked(current)) return 'Origem da habilidade inválida.'
  const ability = pending.reactionAbility ?? creatureDefinition(current.definitionId).ability
  if (ability.id !== pending.abilityId) return 'Habilidade inválida.'
  if (targetId === undefined && ability.requiredTarget) return 'Escolha um alvo para a habilidade.'
  if (targetId !== undefined && !canSpendResonance(state, pending.owner, ability.resonanceCost ?? 0)) return 'Ressonância insuficiente.'
  if (targetId !== undefined && !abilityTargets(state, pending.owner, ability, pending.sourceId).some(c => c.id === targetId)) return 'Alvo inválido para a habilidade.'
}
export function chooseAbilityTarget(state: GameState, targetId?: string): string | undefined {
  const error = abilityTargetChoiceError(state, targetId)
  if (error) return error
  const pending = state.pendingAbility!
  const source = locateCreature(state, pending.sourceId)?.creature ?? pending.sourceSnapshot!
  const ability = pending.reactionAbility ?? creatureDefinition(source.definitionId).ability
  state.pendingAbility = null
  if (targetId !== undefined) perform(state, pending.owner, source, ability, targetId)
  else state.history.push(ability.name + ': efeito opcional dispensado.')
  processAbilityEvents(state)
}

