import { cardFactions } from '../../cards/factions'
import { creatureDefinition } from '../../cards/alpha'
import type { Creature } from '../../types/game'
import { currentAttack, currentShield } from '../effects/creatures'
import { calculateAffinityDamage } from '../rules/affinity'

export function creatureAttackDamage(attacker: Creature, defender: Creature) {
  return calculateAffinityDamage(currentAttack(attacker), cardFactions(creatureDefinition(attacker.definitionId)),
    cardFactions(creatureDefinition(defender.definitionId)))
}

export function calculateReturnDamage(attackerAttack: number, defenderAttack: number, defenderSurvives: boolean): number {
  if (defenderAttack > attackerAttack) return defenderAttack - attackerAttack
  if (defenderAttack === attackerAttack && defenderSurvives) return defenderAttack
  return 0
}

// Only visible creature attributes are needed. Hidden reactions are resolved by combat.
export function previewCreatureAttack(attacker: Creature, defender: Creature) {
  const affinity = creatureAttackDamage(attacker, defender)
  const shield = currentShield(defender)
  const effectiveDamage = Math.max(0, affinity.damage - shield)
  const resistance = defender.resistance
  const remainingResistance = Math.max(0, resistance - effectiveDamage)
  const counterDamage = calculateReturnDamage(currentAttack(attacker), currentAttack(defender), remainingResistance > 0)
  const attackerShield = currentShield(attacker)
  const attackerEffectiveDamage = Math.max(0, counterDamage - attackerShield)
  const attackerResistance = attacker.resistance
  const attackerRemainingResistance = Math.max(0, attackerResistance - attackerEffectiveDamage)
  return {
    ...affinity, shield, effectiveDamage, resistance, remainingResistance, destroyed: remainingResistance === 0,
    counterDamage, attackerShield, attackerEffectiveDamage, attackerResistance, attackerRemainingResistance,
    attackerDestroyed: attackerRemainingResistance === 0,
  }
}
export type CombatPreview = ReturnType<typeof previewCreatureAttack>
