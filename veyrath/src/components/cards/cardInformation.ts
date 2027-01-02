import type { CardDefinition, Creature, Faction, GameState, PlayerId } from '../../types/game'
import { cardFactions } from '../../cards/factions'
import { abilitiesBlocked, currentAttack, currentShield } from '../../engine/effects/creatures'
import { abilityUses, activeAbilityError } from '../../engine/effects/abilities'
import { effectiveCost } from '../../engine/effects/spells'
import { factionProfile } from '../../engine/rules/affinity'
import type { CombatPreview } from '../../engine/combat/preview'
import { artworkSources, officialArtByCard, officialFrameByFaction, officialConvergenceFrame } from '../../cards/artwork'

export const relationLabel = {
  advantage: 'Vantagem de facção',
  neutral: 'Combate neutro',
  disadvantage: 'Vulnerabilidade natural',
}
export const kindLabel = { creature: 'Criatura', spell: 'Magia', trap: 'Armadilha' }
export const factionIdentity: Record<Faction, { icon: string; color: string }> = {
  Primordial: { icon: '❧', color: '#86bf7a' },
  Abissal: { icon: '✷', color: '#d976b0' },
  Tecnológica: { icon: '⌬', color: '#6ac9e9' },
  Celestial: { icon: '✦', color: '#efd692' },
  Arcana: { icon: '◇', color: '#ba93ef' },
}
const abilityTiming = {
  continuous: 'Efeito contínuo em campo',
  allyCombatDeath: 'Quando outra aliada for destruída em combate',
  combatSurvived: 'Após sobreviver a um combate',
  summoned: 'Na invocação',
  renewal: 'Renovação própria',
  turnEnd: 'Encerramento próprio',
  sacrifice: 'Sacrifício de outra aliada',
  combatDestroyed: 'Destruição em combate',
  combatKill: 'Ao destruir uma inimiga em combate',
  firstSpellResolved: 'Primeira magia resolvida com sucesso',
  spellResolved: 'Magia própria resolvida com sucesso',
  directAttack: 'Ataque direto contra o próprio Núcleo',
  creatureAttacked: 'Ataque contra outra criatura aliada',
  activated: 'Preparação própria · ativação manual',
}
const trapTiming = {
  spellActivated: 'Ativação de uma magia adversária',
  creatureAttacked: 'Declaração de ataque contra uma aliada',
  coreAttacked: 'Declaração de ataque direto contra o Núcleo',
  creatureDestroyed: 'Destruição de uma aliada em combate',
  creatureSacrificed: 'Sacrifício de uma criatura aliada',
}
export interface CardContext {
  game?: GameState
  owner?: PlayerId
  creature?: Creature
  useEffectiveCost?: boolean
}
export interface CardInformation {
  definition: CardDefinition
  affinity: { advantageOver: string; vulnerableTo: string }
  combat?: CombatPreview
  fullArt?: string
  frame?: string
  artwork: string[]
  abilityName: string
  description: string
  conditions: string[]
  additionalCosts: string[]
  limit: string
  cost: number
  originalCost: number
  stats?: { currentAttack: number; originalAttack: number; resistance: number; maxResistance: number; originalResistance: number }
  dynamic?: {
    shield: number
    blocked: boolean
    modifiers: string[]
    attackStatus: string
    abilityStatus: string
  }
}
export function cardDescription(card: CardDefinition): string {
  return card.kind === 'creature'
    ? card.ability.name + ': ' + card.ability.description + (card.rupture ? ' Ruptura: ao destruir uma inimiga em combate, o dano excedente atinge o Núcleo adversário.' : '')
    : card.description
}
export function cardInformation(card: CardDefinition, context: CardContext = {}): CardInformation {
  const { game, owner, creature, useEffectiveCost } = context
  const cost = card.convergence ? card.convergence.essence : game && owner !== undefined && useEffectiveCost ? effectiveCost(game, owner, card) : card.cost
  const profiles = cardFactions(card).map(factionProfile)
  const affinity = { advantageOver: [...new Set(profiles.map(p => p.advantageOver))].join(' + '), vulnerableTo: [...new Set(profiles.map(p => p.vulnerableTo))].join(' + ') }
  const base = { definition: card, affinity, fullArt: officialArtByCard[card.id], frame: card.convergence ? officialConvergenceFrame : officialFrameByFaction[card.faction], artwork: artworkSources(card), cost, originalCost: card.convergence?.essence ?? card.cost! }
  if (card.kind === 'spell') return {
    ...base, abilityName: card.dimensional ? 'Efeito dimensional' : 'Efeito da magia', description: card.description,
    conditions: [card.combatPlayable ? 'Preparação ou Combate próprios' : 'Preparação própria', card.target === 'ally' ? 'Alvo: criatura ' + (card.targetFaction ? card.targetFaction + ' ' : '') + 'aliada' : card.target === 'enemy' ? 'Alvo: criatura inimiga' : card.target === 'ruinsCreature' ? 'Alvo: criatura elegível nas suas Ruínas' : 'Sem alvo', ...(card.secondEnemyTarget ? ['Segundo alvo: criatura inimiga'] : []), ...(card.dimensional ? ['Permanece na zona dimensional'] : []), ...(card.effects.some(effect => effect.kind === 'sacrifice') ? ['Sacrifício durante a resolução do efeito, após possível anulação'] : [])],
    additionalCosts: [], limit: card.dimensional ? 'Primeira magia elegível do turno próprio' : 'Uma resolução por ativação',
  }
  if (card.kind === 'trap') return {
    ...base, abilityName: 'Gatilho da armadilha', description: card.description,
    conditions: ['Posicionamento: Preparação própria', 'Ativação automática a partir do turno seguinte', trapTiming[card.trigger]],
    additionalCosts: [], limit: 'Uma ativação por posicionamento',
  }
  const ability = card.ability
  const conditions = [ability.protectSelf ? 'Dano de ataque inimigo contra esta criatura' : ability.trigger === 'sacrifice' && ability.target?.kind === 'allyFactionOther' ? 'Quando esta criatura for sacrificada' : abilityTiming[ability.trigger]]
  for (const extra of ability.additionalTriggers ?? []) conditions.push(abilityTiming[extra.trigger])
  if (ability.target?.kind === 'ruins') conditions.push('Alvo: criatura própria nas Ruínas, custo até ' + ability.target.maxCost + ', espaço livre')
  if (ability.target?.kind === 'enemy') conditions.push('Alvo: criatura inimiga' + (ability.target.maxResistance === undefined ? '' : ' com até ' + ability.target.maxResistance + ' RES atual'))
  if (ability.target?.kind === 'ally') conditions.push('Alvo: criatura aliada em campo')
  if (ability.target?.kind === 'allyFactionOther') conditions.push('Alvo: outra criatura ' + ability.target.faction + ' aliada')
  if (ability.target?.kind === 'allyFaction') conditions.push('Alvo: criatura ' + ability.target.faction + ' aliada')
  if (ability.target?.kind === 'allyOther') conditions.push('Alvo: outra criatura aliada em campo')
  if (ability.secondEnemyTarget) conditions.push('Segundo alvo: criatura inimiga')
  if (ability.target?.kind === 'creatureRuinsToHand') conditions.push('Alvo: criatura ' + ability.target.faction + ' nas Ruínas, com espaço na mão')
  if (ability.target?.kind === 'instantSpellRuins') conditions.push('Alvo: magia instantânea própria nas Ruínas, espaço na mão')
  if (ability.target?.kind === 'spellRuinsToHand') conditions.push('Alvo: magia ' + ability.target.faction + ' própria nas Ruínas, espaço na mão')
  if (ability.requiresDamagedCore) conditions.push('Núcleo Vital com vida a recuperar')
  if (card.convergence) conditions.unshift('Fusão · ' + card.convergence.factions.join(' + ') + ' · materiais convencionais de custo original ≥ ' + card.convergence.minOriginalCost,
    card.convergence.essence + ' Essências + ' + card.convergence.resonance + ' Ressonâncias')
  if (ability.target && ability.trigger === 'summoned') conditions.push(ability.requiredTarget ? 'Escolha obrigatória quando houver alvo' : 'Escolha opcional')
  const limit = ability.limit ? ability.limit.count + (ability.limit.count === 1 ? ' ativação' : ' ativações') + ' por turno · ' + (ability.limit.scope === 'player' ? 'por jogador' : 'por instância') : 'Conforme a condição de ativação'
  const information: CardInformation = {
    ...base, abilityName: ability.name, description: ability.description + (card.rupture ? ' Ruptura: ao destruir uma inimiga em combate, o dano excedente atinge o Núcleo adversário.' : ''),
    conditions, additionalCosts: ability.resonanceCost ? [ability.resonanceCost + ' Ressonâncias'] : [], limit,
    stats: { originalAttack: card.attack, currentAttack: creature ? currentAttack(creature, game) : card.attack,
      resistance: creature?.resistance ?? card.resistance, maxResistance: creature?.maxResistance ?? card.resistance, originalResistance: card.resistance },
  }
  if (game && owner !== undefined && creature) {
    const blocked = abilitiesBlocked(creature)
    const used = abilityUses(game, owner, creature)
    const reachedLimit = ability.limit && used >= ability.limit.count
    const attackStatus = creature.attacked ? 'Ataque utilizado' : creature.summonedTurn === game.turn ? 'Invocada neste turno'
      : game.active !== owner ? 'Aguarda turno próprio' : game.phase !== 'Combate' ? 'Disponível na fase de Combate'
      : game.turn === 1 ? 'Primeiro turno: ataque indisponível' : 'Ataque disponível'
    const abilityStatus = blocked ? 'Habilidade bloqueada' : reachedLimit ? 'Limite de ativação atingido'
      : ability.trigger === 'activated' ? activeAbilityError(game, creature.id) ?? 'Habilidade manual disponível'
      : ability.limit ? used + '/' + ability.limit.count + ' ativações neste turno' : 'Habilidade ativa'
    information.dynamic = {
      shield: currentShield(creature), blocked, attackStatus, abilityStatus,
      modifiers: (creature.modifiers ?? []).map(mod => {
        const label = mod.kind === 'abilityBlock' ? 'Bloqueio de habilidades' : (mod.kind === 'attack' ? 'ATQ ' : 'Escudo ') + (mod.amount >= 0 ? '+' : '') + mod.amount
        return label + (mod.expiresTurn === null ? ' · persistente' : ' · até o fim do turno ' + mod.expiresTurn) + (mod.removable ? ' · removível' : '')
      }),
    }
  }
  return information
}



