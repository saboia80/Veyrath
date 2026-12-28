import type { Faction } from '../../types/game'

export const AFFINITY_BONUS_PERCENT = 15
export const FACTION_ADVANTAGES: Readonly<Record<Faction, Faction>> = Object.freeze({
  Primordial: 'Tecnológica',
  Tecnológica: 'Arcana',
  Arcana: 'Abissal',
  Abissal: 'Celestial',
  Celestial: 'Primordial',
})

export type FactionSet = Faction | readonly Faction[]
export type AffinityRelation = 'advantage' | 'neutral' | 'disadvantage'

export function affinityRelation(attacker: FactionSet, defender: FactionSet): AffinityRelation {
  const attackers = typeof attacker === 'string' ? [attacker] : attacker
  const defenders = typeof defender === 'string' ? [defender] : defender
  if (attackers.some(faction => defenders.includes(FACTION_ADVANTAGES[faction]))) return 'advantage'
  if (defenders.some(faction => attackers.includes(FACTION_ADVANTAGES[faction]))) return 'disadvantage'
  return 'neutral'
}

export function calculateAffinityDamage(attack: number, attacker: FactionSet, defender: FactionSet) {
  const relation = affinityRelation(attacker, defender)
  const percent = relation === 'advantage' ? AFFINITY_BONUS_PERCENT : 0
  const damage = percent ? Math.round(attack * (100 + percent) / 100) : Math.round(attack)
  return { relation, vulnerable: affinityRelation(defender, attacker) === 'advantage', attack, percent, bonus: damage - Math.round(attack), damage }
}

export function factionProfile(faction: Faction) {
  const vulnerableTo = (Object.keys(FACTION_ADVANTAGES) as Faction[]).find(candidate => FACTION_ADVANTAGES[candidate] === faction)!
  return { advantageOver: FACTION_ADVANTAGES[faction], vulnerableTo }
}
