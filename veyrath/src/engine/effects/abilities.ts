import { emit, fieldAnchor, playerAnchor } from '../events'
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
  if (target.kind === 'allyOther') return state.players[owner].creatures.filter((c): c is Creature => !!c && c.id !== sourceId)
  if (target.kind === 'instantSpellRuins') {
    if (state.players[owner].hand.length >= RULES.handLimit) return []
    return state.players[owner].ruins.filter(instance => {
      const card = definition(instance.definitionId)
      return card.kind === 'spell' && !card.dimensional
    })
  }
  return state.players[other(owner)].creatures.filter((c): c is Creature => !!c &&
    (target.maxResistance === undefined || c.resistance <= target.maxResistance))
}
function perform(state: GameState, owner: PlayerId, creature: Creature, ability: AbilityDefinition, targetId?: string, event?: TriggerEvent): void {
  const p = state.players[owner]
  if (!spendResonance(state, owner, ability.resonanceCost ?? 0, ability.name)) return
  if (ability.limit) p.abilityUses[usageKey(ability, creature)] = { turn: state.turn, count: abilityUses(state, owner, creature) + 1 }
  const location = locateCreature(state, creature.id)
  emit(state, { kind: 'effect', at: location ? fieldAnchor({ owner, slot: location.slot }) : playerAnchor('core', owner), category: 'ability', label: ability.name, sourceDefinitionId: creature.definitionId })
  state.history.push('Habilidade ativada: ' + ability.name + ' (' + creatureDefinition(creature.definitionId).name + ').')
  for (const effect of ability.effects) applyEffect(state, effect, { owner, source: creature, targetId, event, abilityId: ability.id })
}
function reaction(state: GameState, owner: PlayerId, creature: Creature, trigger: AbilityDefinition['trigger'], deceased = false, event?: TriggerEvent): Reaction | undefined {
  const ability = creatureDefinition(creature.definitionId).ability
  if (ability.trigger !== trigger) return undefined
  return { owner, order: creature.order ?? creature.summonedTurn, resolve: () => {
    const current = deceased ? creature : locateCreature(state, creature.id)?.creature
    if (!current || abilitiesBlocked(current) || limitReached(state, owner, current, ability)) return
    if (ability.target) {
      if (!abilityTargets(state, owner, ability, current.id).length) {
        state.history.push(ability.name + ': sem alvos válidos.')
        return
      }
      state.pendingAbility = { owner, sourceId: current.id, abilityId: ability.id }
      state.history.push(ability.name + ': aguarda escolha de alvo.')
      return
    }
    perform(state, owner, current, ability, undefined, event)
  } }
}
function fieldAbilitySources(state: GameState, owner: PlayerId, trigger: AbilityDefinition['trigger'], excludeId?: string): FieldAbilitySource[] {
  return state.players[owner].creatures.flatMap(creature => {
    if (!creature || creature.id === excludeId) return []
    const ability = creatureDefinition(creature.definitionId).ability
    return ability.trigger === trigger ? [{ owner, order: creature.order ?? creature.summonedTurn, creature, ability }] : []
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
    case 'summoned': {
      const source = locateCreature(state, event.sourceId)?.creature
      const result = source && reaction(state, event.owner, source, 'summoned')
      return result ? [result] : []
    }
    case 'sacrifice': return fieldReactions(state, event.owner, 'sacrifice', event.sourceId)
    case 'combatDeath': {
      const reactions: Reaction[] = []
      const dead = !event.suppressCreature && reaction(state, event.owner, event.creature, 'combatDestroyed', true)
      if (dead) reactions.push(dead)
      const killer = locateCreature(state, event.killerId)
      if (killer && killer.player.id !== event.owner) {
        const result = !event.suppressCreature && reaction(state, killer.player.id, killer.creature, 'combatKill')
        if (result) reactions.push(result)
        if (!event.returnedDamage) reactions.push(...trapReactions(state, { type: 'creatureDestroyed', actor: killer.player.id,
          attackerId: killer.creature.id, defenderId: event.creature.id, damage: 0, cancelled: false }))
      }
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
    for (const candidate of ordered(state, eventReactions(state, event))) candidate.resolve()
  }
}
export function resolveDirectAttackAbilities(state: GameState, event: TriggerEvent): void {
  if (event.type !== 'coreAttacked' || event.cancelled) return
  for (const candidate of ordered(state, fieldReactions(state, other(event.actor), 'directAttack', undefined, event))) candidate.resolve()
}
export function resolveCreatureAttackProtections(state: GameState, owner: PlayerId, event: TriggerEvent): void {
  if (event.type !== 'creatureAttacked' || event.cancelled || event.damage <= 0 || !event.defenderId) return
  const reactions = ordered(state, fieldReactions(state, owner, 'creatureAttacked', event.defenderId, event))
  for (const candidate of reactions) {
    if (event.cancelled || event.damage <= 0) break
    candidate.resolve()
  }
}
export function previewCreatureAttackProtection(state: GameState, owner: PlayerId, targetId: string, damage: number): number {
  let remaining = Math.max(0, damage)
  const sources = ordered(state, fieldAbilitySources(state, owner, 'creatureAttacked', targetId))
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
}
export function activeAbilityCommandError(state: GameState, sourceId: string, targetId?: string): string | undefined {
  const error = activeAbilityError(state, sourceId)
  if (error) return error
  const entry = locateCreature(state, sourceId)!
  const ability = creatureDefinition(entry.creature.definitionId).ability
  if (ability.target ? !abilityTargets(state, entry.player.id, ability, sourceId).some(c => c.id === targetId) : targetId !== undefined) return 'Alvo inválido para a habilidade.'
}
export function activateAbility(state: GameState, command: Extract<Command, { type: 'activateAbility' }>): string | undefined {
  const error = activeAbilityCommandError(state, command.sourceId, command.targetId)
  if (error) return error
  const entry = locateCreature(state, command.sourceId)!
  const ability = creatureDefinition(entry.creature.definitionId).ability
  perform(state, entry.player.id, entry.creature, ability, command.targetId)
  processAbilityEvents(state)
}
export function abilityTargetChoiceError(state: GameState, targetId?: string): string | undefined {
  const pending = state.pendingAbility
  if (!pending) return 'Não há escolha de habilidade pendente.'
  const entry = locateCreature(state, pending.sourceId)
  if (!entry || entry.player.id !== pending.owner || abilitiesBlocked(entry.creature)) return 'Origem da habilidade inválida.'
  const ability = creatureDefinition(entry.creature.definitionId).ability
  if (ability.id !== pending.abilityId) return 'Habilidade inválida.'
  if (targetId !== undefined && !abilityTargets(state, pending.owner, ability, pending.sourceId).some(c => c.id === targetId)) return 'Alvo inválido para a habilidade.'
}
export function chooseAbilityTarget(state: GameState, targetId?: string): string | undefined {
  const error = abilityTargetChoiceError(state, targetId)
  if (error) return error
  const pending = state.pendingAbility!
  const entry = locateCreature(state, pending.sourceId)!
  const ability = creatureDefinition(entry.creature.definitionId).ability
  state.pendingAbility = null
  if (targetId !== undefined) perform(state, entry.player.id, entry.creature, ability, targetId)
  else state.history.push(ability.name + ': efeito opcional dispensado.')
  processAbilityEvents(state)
}

