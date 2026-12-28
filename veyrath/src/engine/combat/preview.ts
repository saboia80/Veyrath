import { cardFactions } from '../../cards/factions'
import { creatureDefinition } from '../../cards/alpha'
import type { Creature } from '../../types/game'
import { abilitiesBlocked, currentAttack, currentShield, locateCreature } from '../effects/creatures'
import { attackTargetBonus, calculateCreatureCombatDamage, estimateCombatLosses } from './damage'
import { previewCreatureAttackProtection } from '../effects/abilities'
import type { GameState } from '../../types/game'

export function creatureAttackDamage(attacker: Creature, defender: Creature, state?: GameState) {
  return calculateCreatureCombatDamage(
    currentAttack(attacker, state) + attackTargetBonus(creatureDefinition(attacker.definitionId), abilitiesBlocked(attacker), {shield:currentShield(defender),resistance:defender.resistance,maxResistance:defender.maxResistance}), currentAttack(defender, state),
    cardFactions(creatureDefinition(attacker.definitionId)),
    cardFactions(creatureDefinition(defender.definitionId)),
  )
}

// Only visible creature attributes are needed. Hidden reactions are resolved by combat.
export function previewCreatureAttack(state: GameState, attacker: Creature, defender: Creature) {
  const affinity = creatureAttackDamage(attacker, defender, state)
  const defenderLocation = locateCreature(state, defender.id)
  const protection = defenderLocation
    ? previewCreatureAttackProtection(state, defenderLocation.player.id, defender.id, affinity.damage) : 0
  const shield = currentShield(defender)
  const attackerShield = currentShield(attacker)
  const losses = estimateCombatLosses(affinity,
    { resistance: attacker.resistance, shield: attackerShield },
    { resistance: defender.resistance, shield }, protection)
  return {
    ...affinity, ...losses, protection, shield, attackerShield,
    resistance: defender.resistance,
    counterDamage: affinity.returnDamage, attackerResistance: attacker.resistance,
  }
}
export type CombatPreview = ReturnType<typeof previewCreatureAttack>
