import { delta, emit, fieldAnchor, playerAnchor, type DuelEvent } from '../events'
import { cardFactions, factionLabel } from '../../cards/factions'
import { creatureDefinition, definition } from '../../cards/alpha'
import type { Command, GameState } from '../../types/game'
import { rewardResonance } from '../resources/resonance'
import { other } from '../rules/outcome'
import { abilitiesBlocked, changeCore, currentAttack, damageCreature, healCreature, locateCreature, placeCreature, removeCreature } from '../effects/creatures'
import { resolveTraps } from '../effects/traps'
import { processAbilityEvents, resolveCreatureAttackProtections, resolveDirectAttackAbilities } from '../effects/abilities'
import type { TriggerEvent } from '../effects/resolution'
import { creatureAttackDamage } from './preview'
import { calculateCreatureCombatDamage, comparisonLabels } from './damage'

export function summonError(state: GameState, command: Extract<Command, { type: 'summon' }>): string | undefined {
  if (state.phase !== 'Preparação') return 'Invoque durante a Preparação.'
  const p = state.players[state.active]
  const instance = p.hand.find(c => c.id === command.cardId)
  if (!instance) return 'Carta indisponível na mão.'
  const card = definition(instance.definitionId)
  if (card.kind !== 'creature') return 'Esta carta não é uma criatura.'
  if (card.convergence) return 'Criatura híbrida exige Fusão Dimensional.'
  if (card.cost === undefined) return 'Criatura híbrida exige Fusão Dimensional.'
  const slot = command.slot ?? p.creatures.indexOf(null)
  if (!Number.isInteger(slot) || slot < 0 || slot >= p.creatures.length || p.creatures[slot] !== null) return 'Espaço de criatura indisponível.'
  if (p.essence < card.cost) return 'Essência insuficiente.'
}

export function summon(state: GameState, command: Extract<Command, { type: 'summon' }>): string | undefined {
  const error = summonError(state, command)
  if (error) return error
  const p = state.players[state.active]
  const index = p.hand.findIndex(c => c.id === command.cardId)
  const instance = p.hand[index]
  const card = creatureDefinition(instance.definitionId)
  const cost = card.cost
  if (cost === undefined) return 'Criatura híbrida exige Fusão Dimensional.'
  const slot = command.slot ?? p.creatures.indexOf(null)
  p.essence -= cost
  delta(state, playerAnchor('essence', p.id), -cost, 'ESSÊNCIA')
  p.hand.splice(index, 1)
  placeCreature(state, p.id, instance, slot)
  processAbilityEvents(state)
}

export function attackError(state: GameState, command: Extract<Command, { type: 'attack' }>): string | undefined {
  if (state.phase !== 'Combate') return 'Ataque durante o Combate.'
  if (state.turn === 1) return 'O primeiro jogador não pode atacar neste turno.'
  const p = state.players[state.active]
  const enemy = state.players[other(state.active)]
  const attacker = p.creatures.find(c => c?.id === command.attackerId)
  if (!attacker) return 'Atacante inválido.'
  if (attacker.attacked || attacker.summonedTurn === state.turn) return 'Criatura ainda não pode atacar.'
  if (definition(attacker.definitionId).kind !== 'creature') return 'Atacante inválido.'
  const target = command.target
  if (target.type === 'core' && enemy.creatures.some(Boolean)) return 'O Núcleo está protegido por criaturas.'
  const defender = target.type === 'creature' ? locateCreature(state, target.id) : undefined
  if (target.type === 'creature' && defender?.player.id !== enemy.id) return 'Alvo inválido.'
}

export function attack(state: GameState, command: Extract<Command, { type: 'attack' }>): string | undefined {
  const error = attackError(state, command)
  if (error) return error
  const p = state.players[state.active]
  const enemy = state.players[other(state.active)]
  const attacker = p.creatures.find(c => c?.id === command.attackerId)!
  const card = creatureDefinition(attacker.definitionId)
  const target = command.target
  const defender = target.type === 'creature' ? locateCreature(state, target.id) : undefined
  // Pre-attack traps reduce the proposed damage; no damage is committed until they resolve.
  let affinity = defender ? creatureAttackDamage(attacker, defender.creature, state) : undefined
  attacker.attacked = true
  const event: TriggerEvent = {
    type: target.type === 'core' ? 'coreAttacked' : 'creatureAttacked',
    actor: p.id, attackerId: attacker.id, defenderId: target.type === 'creature' ? target.id : undefined,
    damage: affinity?.damage ?? currentAttack(attacker, state), cancelled: false,
  }
  state.history.push(card.name + ' declarou um ataque.')
  resolveTraps(state, event)
  if (affinity && defender && event.attackPenalty) {
    const reductions = Math.max(0, affinity.damage - event.damage)
    affinity = calculateCreatureCombatDamage(Math.max(0, affinity.attackerAttack - event.attackPenalty), affinity.defenderAttack, cardFactions(card), cardFactions(creatureDefinition(defender.creature.definitionId)))
    event.damage = Math.max(0, affinity.damage - reductions)
  }
  const attackerLocation = locateCreature(state, attacker.id)
  if (event.cancelled || !attackerLocation) {
    emit(state, { kind: 'effect', at: 'phase', category: 'cancel', label: 'Ataque cancelado' })
    state.history.push('Ataque cancelado.')
    return
  }
  const from = { owner: p.id, slot: attackerLocation.slot }
  const attackEvent: Extract<DuelEvent, { kind: 'attack' }> = { kind: 'attack', from,
    to: defender ? { owner: enemy.id, slot: defender.slot } : enemy.id,
    card: { id: attacker.id, definitionId: attacker.definitionId }, survives: true }
  if (target.type === 'core') {
    emit(state, attackEvent)
    resolveDirectAttackAbilities(state, event)
    changeCore(state, enemy.id, -event.damage)
    attackEvent.survives = !!locateCreature(state, attacker.id)
    return
  }
  if (!defender || !affinity || !locateCreature(state, target.id)) return
  attackEvent.comparison = affinity.comparison
  state.history.push(comparisonLabels[affinity.comparison] + ': ATQ ' + affinity.attackerAttack + ' × ' +
    affinity.defenderAttack + ' · ofensivo ' + affinity.damage + ' · retorno ' + affinity.returnDamage + ' antes de proteções e escudos.')
  if (affinity.relation === 'advantage') {
    state.history.push('Vantagem ' + factionLabel(card) + ' sobre ' + factionLabel(definition(defender.creature.definitionId)) +
      '. ATQ ' + affinity.attackerAttack + ' · bônus +' + affinity.bonus + ' · dano antes das reduções ' + affinity.damage + '.')
  }
  resolveCreatureAttackProtections(state, enemy.id, event)
  if (event.damage < affinity.damage) state.history.push('Reduções de ataque: ' + affinity.damage + ' → ' + event.damage + '.')
  emit(state, attackEvent)
  const { returnDamage } = affinity
  const { destroyed, excess } = damageCreature(state, target.id, event.damage, { deferRemoval: true })
  const attackerDestroyed = returnDamage > 0 && damageCreature(state, attacker.id, returnDamage, {
    deferRemoval: true, returnFrom: fieldAnchor({ owner: enemy.id, slot: defender.slot }),
  }).destroyed
  const mutual = destroyed && attackerDestroyed
  // Both outcomes are fixed before either creature's reactions are considered.
  if (destroyed) removeCreature(state, target.id, 'combatDestruction', { killerId: attacker.id, simultaneous: mutual })
  if (attackerDestroyed) removeCreature(state, attacker.id, 'combatDestruction', { killerId: defender.creature.id, simultaneous: mutual, returnedDamage: true })
  if (destroyed) rewardResonance(state, p.id, 'combatKill')
  if (attackerDestroyed) rewardResonance(state, enemy.id, 'combatKill')
  if (destroyed && !attackerDestroyed && locateCreature(state, attacker.id)) {
    for (const modifier of attacker.modifiers ?? []) if (modifier.kind === 'attack' && modifier.healOnCombatKill) healCreature(state, attacker, modifier.healOnCombatKill)
  }
  if (attackerDestroyed && !destroyed && locateCreature(state, defender.creature.id)) {
    for (const modifier of defender.creature.modifiers ?? []) if (modifier.kind === 'attack' && modifier.healOnCombatKill) healCreature(state, defender.creature, modifier.healOnCombatKill)
  }
  if (destroyed && !mutual && card.rupture && !abilitiesBlocked(attacker) && excess > 0) {
    changeCore(state, enemy.id, -excess, 'rupture')
    state.history.push('Ruptura causou ' + excess + ' de dano ao Núcleo.')
  }
  if (!attackerDestroyed && locateCreature(state, attacker.id)) state.abilityEvents.push({kind:'combatSurvived',owner:p.id,sourceId:attacker.id})
  if (!destroyed && locateCreature(state, defender.creature.id)) state.abilityEvents.push({kind:'combatSurvived',owner:enemy.id,sourceId:defender.creature.id})
  processAbilityEvents(state)
  attackEvent.survives = !!locateCreature(state, attacker.id)
}


