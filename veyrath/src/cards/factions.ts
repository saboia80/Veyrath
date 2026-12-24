import type { CardDefinition, Faction } from '../types/game'

export function cardFactions(card: CardDefinition): readonly Faction[] {
  return card.factions ?? [card.faction]
}
export function factionLabel(card: CardDefinition): string {
  return cardFactions(card).join(' + ')
}
export function hasFaction(card: CardDefinition, faction: Faction): boolean {
  return cardFactions(card).includes(faction)
}
