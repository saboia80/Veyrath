import { hasFaction } from '../../cards/factions'
import { definition, creatureDefinition } from '../../cards/alpha'
import type { CardInstance, Creature, CreatureRemoval, GameState, PlayerId } from '../../types/game'
import { delta, emit, fieldAnchor, playerAnchor } from '../events'
import { moveToDestination } from './movements'
import { RULES } from '../rules/config'
export function locateCreature(state: GameState, id: string | undefined) {
  if (!id) return undefined
  for (const player of state.players) {
    const slot = player.creatures.findIndex(c => c?.id === id)
    const creature = player.creatures[slot]
    if (creature) return { player, slot, creature }
  }
  return undefined
}
export function currentAttack(creature: Creature, state?: GameState): number {
  let bonus = (creature.modifiers ?? []).reduce((sum, mod) => sum + (mod.kind === 'attack' ? mod.amount : 0), 0)
  const card = creatureDefinition(creature.definitionId)
  if (!abilitiesBlocked(creature) && card.ability.continuous?.kind === 'selfShield' && currentShield(creature) > 0) bonus += card.ability.continuous.amount
  const location = state && locateCreature(state, creature.id)
  if (location) {
    const { player } = location
    const continuous = !abilitiesBlocked(creature) && card.ability.continuous
    if (continuous && continuous.kind === 'resonance' && player.resonance >= continuous.minimum) bonus += continuous.amount
    if (continuous && continuous.kind === 'coreLead' && player.core > state!.players[player.id === 0 ? 1 : 0].core) bonus += continuous.amount
    if (continuous && continuous.kind === 'allyFaction' && player.creatures.some(c => c && c.id !== creature.id && hasFaction(creatureDefinition(c.definitionId), continuous.faction))) bonus += continuous.amount
    if (continuous && continuous.kind === 'ruinsCreatures' && player.ruins.filter(c => definition(c.definitionId).kind === 'creature').length >= continuous.minimum) bonus += continuous.amount
    for (const ally of player.creatures) {
      if (!ally || ally.id === creature.id || abilitiesBlocked(ally)) continue
      const aura = creatureDefinition(ally.definitionId).ability.continuous
      if (aura?.kind === 'allyAura' && hasFaction(card, aura.faction)) bonus += aura.amount
    }
  }
  return Math.max(0, card.attack + bonus)
}
export function currentShield(creature: Creature): number {
  return (creature.modifiers ?? []).reduce((sum, mod) => sum + (mod.kind === 'shield' ? mod.amount : 0), 0)
}
export function abilitiesBlocked(creature: Creature): boolean {
  return (creature.modifiers ?? []).some(mod => mod.kind === 'abilityBlock')
}
export function expireModifiers(state: GameState): void {
  for (const p of state.players) {
    for (const c of p.creatures) {
      if (!c?.modifiers) continue
      const before = currentAttack(c)
      c.modifiers = c.modifiers.filter(mod => mod.expiresTurn === null || mod.expiresTurn > state.turn)
      delta(state, fieldAnchor({ owner: p.id, slot: p.creatures.indexOf(c) }), currentAttack(c) - before, 'ATQ')
    }
  }
}
export function placeCreature(state: GameState, owner: PlayerId, instance: CardInstance, slot: number, returned = false): Creature {
  const card = creatureDefinition(instance.definitionId)
  const creature: Creature = { id: instance.id, definitionId: instance.definitionId, resistance: card.resistance,
    maxResistance: card.resistance, summonedTurn: state.turn, attacked: false, modifiers: [], order: state.nextTrapOrder++ }
  state.players[owner].creatures[slot] = creature
  state.history.push('Jogador ' + (owner + 1) + (returned ? ' ressuscitou ' : ' invocou ') + card.name + '.')
  emit(state, { kind: 'summon', position: { owner, slot }, card: { id: instance.id, definitionId: instance.definitionId }, returned })
  state.abilityEvents.push({ kind: 'summoned', owner, sourceId: creature.id })
  return creature
}
export function removeCreature(state: GameState, id: string, reason: CreatureRemoval,
  combat?: { killerId?: string; simultaneous?: boolean; returnedDamage?: boolean }): boolean {
  const location = locateCreature(state, id)
  if (!location) return false
  const { player, slot, creature } = location
  player.creatures[slot] = null
  const instance = { id: creature.id, definitionId: creature.definitionId }
  moveToDestination(player, instance, reason)
  emit(state, { kind: 'remove', position: { owner: player.id, slot }, card: instance, reason, simultaneous: combat?.simultaneous })
  const label: Record<CreatureRemoval, string> = {
    void: 'enviada ao Vazio', combatDestruction: 'destruída', effectDestruction: 'destruída',
    voluntarySacrifice: 'sacrificada como Tributo voluntário', forcedSacrifice: 'sacrificada por efeito forçado', convergenceMaterial: 'enviada às Ruínas como material',
  }
  state.history.push(definition(creature.definitionId).name + ' foi ' + label[reason] + '.')
  if (reason === 'voluntarySacrifice' || reason === 'forcedSacrifice') state.abilityEvents.push({ kind: 'sacrifice', owner: player.id, sourceId: creature.id, sourceCreature: creature })
  if ((reason === 'combatDestruction' || reason === 'effectDestruction') && combat) state.abilityEvents.push({ kind: 'combatDeath', owner: player.id, creature, killerId: combat.killerId, suppressCreature: combat.simultaneous, returnedDamage: combat.returnedDamage })
  return true
}
export function damageCreature(state: GameState, id: string, amount: number, combat?: { killerId?: string; deferRemoval?: boolean; returnFrom?: string }): { destroyed: boolean; excess: number } {
  const location = locateCreature(state, id)
  if (!location) return { destroyed: false, excess: 0 }
  const { creature, player, slot } = location
  const before = creature.resistance
  let damage = Math.max(0, amount)
  for (const modifier of creature.modifiers ?? []) {
    if (modifier.kind !== 'shield') continue
    const reduction = Math.min(damage, modifier.amount)
    modifier.amount -= reduction
    damage -= reduction
    if (reduction) state.history.push('Escudo absorveu ' + reduction + ' de dano.')
  }
  if (creature.modifiers) creature.modifiers = creature.modifiers.filter(mod => mod.kind !== 'shield' || mod.amount > 0)
  const remaining = creature.resistance - damage
  creature.resistance = Math.max(0, remaining)
  state.history.push(definition(creature.definitionId).name + ' recebeu ' + damage + ' de dano.')
  const absorbed = Math.max(0, amount) - damage
  if (combat?.returnFrom && (absorbed || before !== creature.resistance)) {
    state.history.push('Dano de Retorno: ' + (before - creature.resistance) + ' RES' + (absorbed ? ', ' + absorbed + ' absorvido pelo escudo' : '') + '.')
  }
  if (absorbed || before !== creature.resistance) emit(state, { kind: 'hit', at: fieldAnchor({ owner: player.id, slot }), amount: before - creature.resistance, absorbed, mode: combat?.returnFrom ? 'return' : 'resistance', from: combat?.returnFrom,
    ...(absorbed && !currentShield(creature) ? { shieldBroken: true as const } : {}) })
  const destroyed = remaining <= 0 && (combat?.deferRemoval || removeCreature(state, id, combat?.killerId ? 'combatDestruction' : 'effectDestruction', combat))
  return { destroyed, excess: Math.max(0, -remaining) }
}
export function healCreature(state: GameState, creature: Creature, amount: number): void {
  const healed = Math.min(amount, creature.maxResistance - creature.resistance)
  creature.resistance += healed
  const location = locateCreature(state, creature.id)
  if (location) delta(state, fieldAnchor({ owner: location.player.id, slot: location.slot }), healed, 'RES')
  state.history.push(definition(creature.definitionId).name + ' recuperou ' + healed + ' de resistência.')
}
export function changeCore(state: GameState, id: PlayerId, change: number, cause?: 'rupture'): void {
  const p = state.players[id]
  const before = p.core
  p.core = Math.max(0, Math.min(RULES.core, p.core + change))
  if (p.core < before) emit(state, { kind: 'hit', at: playerAnchor('core', id), amount: before - p.core, absorbed: 0, mode: 'core', ...(cause === 'rupture' ? { rupture:true as const } : {}) })
  else delta(state, playerAnchor('core', id), p.core - before, 'NÚCLEO')
  state.history.push('Núcleo do Jogador ' + (id + 1) + ': ' + before + ' → ' + p.core + '.')
}

