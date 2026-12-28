import { calculateAffinityDamage } from '../rules/affinity'
import type { CreatureDefinition } from '../../types/game'
import type { FactionSet } from '../rules/affinity'

export type CombatComparison = 'attackerSuperior' | 'attackerInferior' | 'equal'

export interface CreatureCombatDamage {
  readonly comparison: CombatComparison
  readonly attack: number
  readonly attackerAttack: number
  readonly defenderAttack: number
  readonly offensiveBase: number
  readonly relation: ReturnType<typeof calculateAffinityDamage>['relation']
  readonly vulnerable: boolean
  readonly percent: number
  readonly bonus: number
  readonly damage: number
  readonly returnDamage: number
}

export function calculateCreatureCombatDamage(
  attackerAttack: number,
  defenderAttack: number,
  attackerFactions: FactionSet,
  defenderFactions: FactionSet,
): CreatureCombatDamage {
  const comparison: CombatComparison = attackerAttack > defenderAttack
    ? 'attackerSuperior'
    : attackerAttack < defenderAttack ? 'attackerInferior' : 'equal'
  const offensiveBase = comparison === 'equal' ? attackerAttack / 2 : attackerAttack
  // Apply the affinity multiplier to the exact half before rounding.
  const affinity = calculateAffinityDamage(offensiveBase, attackerFactions, defenderFactions)
  const returnBase = comparison === 'attackerInferior'
    ? defenderAttack
    : comparison === 'equal' ? defenderAttack / 2 : 0

  return {
    ...affinity,
    attack: attackerAttack,
    comparison,
    attackerAttack,
    defenderAttack,
    offensiveBase,
    returnDamage: Math.round(returnBase),
  }
}

export const comparisonLabels = {
  'attackerSuperior': 'Superioridade ofensiva',
  'attackerInferior': 'Contra-ataque integral',
  'equal': 'Choque de Forças',
} as const satisfies Record<CombatComparison, string>

interface PublicDefense {
  readonly resistance: number
  readonly shield: number
}

/** Immediate losses only. Conditional reactions run after both removals. */
export function estimateCombatLosses(
  combat: CreatureCombatDamage, attacker: PublicDefense, defender: PublicDefense, protection: number,
) {
  const effectiveDamage = Math.max(0, combat.damage - protection - defender.shield)
  const attackerEffectiveDamage = Math.max(0, combat.returnDamage - attacker.shield)
  const remainingResistance = Math.max(0, defender.resistance - effectiveDamage)
  const attackerRemainingResistance = Math.max(0, attacker.resistance - attackerEffectiveDamage)
  const destroyed = remainingResistance === 0
  const attackerDestroyed = attackerRemainingResistance === 0
  return {
    effectiveDamage, remainingResistance, destroyed,
    attackerEffectiveDamage, attackerRemainingResistance, attackerDestroyed,
    mutual: destroyed && attackerDestroyed,
    excess: Math.max(0, effectiveDamage - defender.resistance),
  }
}

export function attackTargetBonus(card: CreatureDefinition, blocked: boolean, target: { shield: number; resistance: number; maxResistance: number }): number {
  const bonus = card.ability.combatBonus
  if (blocked || !bonus) return 0
  return (bonus.condition === 'creature' || (bonus.condition === 'shielded' ? target.shield > 0 : target.resistance < target.maxResistance)) ? bonus.amount : 0
}
