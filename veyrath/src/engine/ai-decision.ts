import { catalog } from '../cards/alpha'
import { cardFactions, hasFaction } from '../cards/factions'
import { RULES } from './rules/config'
import { attackTargetBonus, calculateCreatureCombatDamage, comparisonLabels, estimateCombatLosses } from './combat/damage'
import { AI_DIFFICULTY_PROFILES } from './ai-difficulty'
import { observedSpellCost, planStrategicActions } from './ai-planner'
import type { AiDifficulty, AiDifficultyProfile } from './ai-difficulty'
import type { AiInput, LegalAction, ObservedCard, ObservedCreature, ObservedPlayer } from './ai'
import type { AbilityDefinition, CardDefinition, CreatureDefinition, Effect, PlayerId } from '../types/game'

export interface AiHeuristicWeights {
  readonly phaseAdvance: number
  readonly endTurn: number
  readonly prematureEndTurn: number
  readonly attackDamagePer100: number
  readonly creatureDamagePer100: number
  readonly creatureDestroyed: number
  readonly immediateWin: number
  readonly uncertainLethal: number
  readonly creatureLossMultiplier: number
  readonly mutualDestruction: number
  readonly essenceCost: number
  readonly resonanceCost: number
  readonly occupiedFieldNeed: number
  readonly uncertaintyPenalty: number
}

export interface AiDecisionOptions {
  readonly difficulty?: AiDifficulty
  readonly random?: () => number
  readonly weights?: Partial<AiHeuristicWeights>
  readonly hiddenResponseMultiplier?: number
}

export type EvaluationConfidence = 'known' | 'estimated' | 'uncertain'

export interface DecisionFactor {
  readonly key: string
  readonly score: number
  readonly explanation: string
  readonly confidence: EvaluationConfidence
}

export interface ActionEvaluation {
  readonly action: LegalAction
  readonly score: number
  readonly factors: readonly DecisionFactor[]
}

export interface AiDecision extends ActionEvaluation {
  readonly alternatives: readonly ActionEvaluation[]
}

export const DEFAULT_AI_WEIGHTS: AiHeuristicWeights = Object.freeze({
  phaseAdvance: 18,
  endTurn: 22,
  prematureEndTurn: -80,
  attackDamagePer100: 8,
  creatureDamagePer100: 3,
  creatureDestroyed: 80,
  immediateWin: 10000,
  uncertainLethal: 250,
  creatureLossMultiplier: 1,
  mutualDestruction: 45,
  essenceCost: 7,
  resonanceCost: 9,
  occupiedFieldNeed: 24,
  uncertaintyPenalty: 18,
})

const HEAL_PER100 = 7

function difficultyProfile(options: AiDecisionOptions): AiDifficultyProfile {
  return AI_DIFFICULTY_PROFILES[options.difficulty ?? 'guardiao']
}

function weightOptions(options: AiDecisionOptions, profile: AiDifficultyProfile): AiHeuristicWeights {
  return { ...DEFAULT_AI_WEIGHTS, ...profile.weights, ...options.weights }
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function actionKey(action: LegalAction): string {
  switch (action.type) {
    case 'discard': return `discard:${action.cardId}`
    case 'advance': return 'advance'
    case 'endTurn': return 'endTurn'
    case 'summon': return `summon:${action.cardId}:${action.slot ?? -1}`
    case 'cast': return `cast:${action.cardId}:${action.targetId ?? ''}:${action.secondaryTargetId ?? ''}`
    case 'setTrap': return `setTrap:${action.cardId}:${action.slot ?? -1}`
    case 'activateAbility': return `activateAbility:${action.sourceId}:${action.targetId ?? ''}:${action.secondaryTargetId ?? ''}`
    case 'converge': return `converge:${action.cardId}:${action.materials[0]}:${action.materials[1]}:${action.slot}`
    case 'chooseAbilityTarget': return `chooseAbilityTarget:${action.targetId ?? ''}`
    case 'attack':
      return action.target.type === 'core'
        ? `attack:${action.attackerId}:core`
        : `attack:${action.attackerId}:creature:${action.target.id}`
  }
}

function copyAction(action: LegalAction): LegalAction {
  if (action.type === 'attack') return { ...action, target: { ...action.target } }
  if (action.type === 'converge') return { ...action, materials: [...action.materials] as [string, string] }
  return { ...action }
}

function playerAt(input: AiInput, id: PlayerId): ObservedPlayer {
  return input.observation.players[id]
}

function ownPlayer(input: AiInput): ObservedPlayer {
  return playerAt(input, input.observation.observer)
}

function enemyId(input: AiInput): PlayerId {
  return input.observation.observer === 0 ? 1 : 0
}

function enemyPlayer(input: AiInput): ObservedPlayer {
  return playerAt(input, enemyId(input))
}

function findCreature(input: AiInput, id: string): { creature: ObservedCreature; owner: PlayerId } | undefined {
  for (const player of input.observation.players) {
    const creature = player.creatures.find(candidate => candidate?.id === id)
    if (creature) return { creature, owner: player.id }
  }
  return undefined
}

function findCard(input: AiInput, id: string): ObservedCard | undefined {
  const fromHand = input.observation.hand.find(card => card.id === id)
  if (fromHand) return fromHand
  for (const player of input.observation.players) {
    const card = [...player.ruins, ...player.void].find(candidate => candidate.id === id)
    if (card) return card
  }
  for (const hidden of input.observation.ownHiddenCards) {
    if (hidden.zone !== 'deck' && hidden.card.id === id) return hidden.card
  }
  return undefined
}

function isAbilityBlocked(creature: ObservedCreature, turn: number): boolean {
  return creature.modifiers.some(modifier =>
    modifier.kind === 'abilityBlock' && (modifier.expiresTurn === null || modifier.expiresTurn > turn))
}

function creatureDefinition(definitionId: string): CreatureDefinition | undefined {
  const definition = catalog[definitionId]
  return definition?.kind === 'creature' ? definition : undefined
}

function definitionValue(definition: CardDefinition | undefined): number {
  if (!definition) return 0
  if (definition.kind === 'creature') {
    const effectValue = definition.ability.effects.reduce((sum, effect) => sum + genericEffectValue(effect), 0)
    return definition.attack * 0.2 + definition.resistance * 0.12 +
      (definition.cost ?? 18) * 8 + Math.min(45, effectValue * 0.35)
  }
  if (definition.kind === 'spell') {
    return 16 + definition.cost * 5 + Math.min(35, definition.effects.reduce((sum, effect) => sum + genericEffectValue(effect), 0) * 0.25)
  }
  return 15 + definition.cost * 4
}

function cardValue(definitionId: string): number {
  return definitionValue(catalog[definitionId])
}

function genericEffectValue(effect: Effect): number {
  switch (effect.kind) {
    case 'damageCreature':
    case 'damageCore':
      return effect.amount * 0.07
    case 'healCreature':
    case 'healCore':
    case 'healAllies':
    case 'shieldAllies':
      return effect.amount * 0.055
    case 'modifyAttack':
    case 'shield':
      return Math.abs(effect.amount) * 0.035
    case 'sacrifice':
      return -18
    case 'cleanse':
    case 'recoverCreature':
    case 'recoverInstantSpell':
    case 'recoverSpell':
      return 18
    case 'banish':
    case 'blockAbilities':
      return 32
    case 'gainEssence':
      return effect.amount * 10
    case 'gainResonance':
      return effect.amount * 8
    case 'draw':
      return effect.count * 12
    case 'resurrect':
      return 30
    case 'reduceDamage':
    case 'reduceCombatAttack':
    case 'removeShield':
      return effect.amount * 0.04
    case 'dimension':
      return 16
    case 'cancel':
      return 22
  }
}

function addFactor(
  factors: DecisionFactor[],
  key: string,
  score: number,
  explanation: string,
  confidence: EvaluationConfidence = 'estimated',
): void {
  factors.push({ key, score, explanation, confidence })
}

function resourceCostScore(input: AiInput, essence: number, resonance: number, weights: AiHeuristicWeights): number {
  const player = ownPlayer(input)
  const essencePressure = player.essence <= 2 ? 1.25 : player.essence >= player.capacity - 1 ? 0.65 : 1
  return -(essence * weights.essenceCost * essencePressure + resonance * weights.resonanceCost)
}

function enemyTrapRisk(input: AiInput): number {
  return enemyPlayer(input).supportOccupied.filter(Boolean).length
}

function responseMultiplier(input: AiInput, options: AiDecisionOptions): number {
  const configured = options.hiddenResponseMultiplier
  const multiplier = configured !== undefined && Number.isFinite(configured) ? configured : 0.72
  return enemyTrapRisk(input) > 0 ? Math.max(0, Math.min(1, multiplier)) : 1
}

function protectionPotential(input: AiInput, defender: ObservedCreature, rawDamage: number): {
  readonly amount: number
  readonly unknownUseLimit: boolean
} {
  const location = findCreature(input, defender.id)
  if (!location) return { amount: 0, unknownUseLimit: false }
  let remainingDamage = rawDamage
  let amount = 0
  let unknownUseLimit = false
  for (const protector of playerAt(input, location.owner).creatures) {
    if (!protector || isAbilityBlocked(protector, input.observation.turn)) continue
    const definition = creatureDefinition(protector.definitionId)
    const defenderCard = catalog[defender.definitionId]
    if (!definition || definition.ability.trigger !== 'creatureAttacked' || (protector.id === defender.id ? !definition.ability.protectSelf : !!definition.ability.protectSelf) || (definition.ability.protectFaction && (!defenderCard || !hasFaction(defenderCard,definition.ability.protectFaction)))) continue
    const reduction = definition.ability.effects
      .filter((effect): effect is Extract<Effect, { kind: 'reduceDamage' }> => effect.kind === 'reduceDamage')
      .reduce((sum, effect) => sum + effect.amount, 0)
    if (reduction <= 0 || remainingDamage <= 0) continue
    const applied = Math.min(reduction, remainingDamage)
    amount += applied
    remainingDamage -= applied
    if (definition.ability.limit) unknownUseLimit = true
  }
  return { amount, unknownUseLimit }
}

function coreDamageScore(amount: number, weights: AiHeuristicWeights): number {
  return amount / 100 * weights.attackDamagePer100
}

function creatureDamageScore(amount: number, weights: AiHeuristicWeights): number {
  return amount / 100 * weights.creatureDamagePer100
}

function effectTarget(input: AiInput, action: LegalAction, sourceId?: string): ObservedCreature | undefined {
  const targetId = action.type === 'chooseAbilityTarget' || action.type === 'activateAbility' || action.type === 'cast'
    ? action.targetId
    : undefined
  if (targetId) return findCreature(input, targetId)?.creature
  if (sourceId) return findCreature(input, sourceId)?.creature
  return undefined
}

function evaluateEffects(
  input: AiInput,
  effects: readonly Effect[],
  action: LegalAction,
  sourceId: string | undefined,
  weights: AiHeuristicWeights,
  profile: AiDifficultyProfile,
): number {
  const actor = input.observation.observer
  const own = ownPlayer(input)
  const enemy = enemyPlayer(input)
  const defaultTarget = effectTarget(input, action, sourceId)
  const targetCard = action.type === 'chooseAbilityTarget' || action.type === 'activateAbility' || action.type === 'cast'
    ? action.targetId ? findCard(input, action.targetId) : undefined
    : undefined

  return effects.reduce((total, effect) => {
    const target = 'target' in effect && effect.target === 'secondary' && (action.type === 'cast' || action.type === 'activateAbility') && action.secondaryTargetId ? findCreature(input, action.secondaryTargetId)?.creature : 'target' in effect && effect.target === 'self' && sourceId ? findCreature(input, sourceId)?.creature : defaultTarget
    const targetLocation = target ? findCreature(input, target.id) : undefined
    switch (effect.kind) {
      case 'healCreature': {
        if (!target || targetLocation?.owner !== actor) return total
        const useful = Math.min(effect.amount, Math.max(0, target.maxResistance - target.resistance))
        return total + useful / 100 * HEAL_PER100 * profile.survivalMultiplier
      }
      case 'damageCreature': {
        if (!target || targetLocation?.owner === actor) return total
        const amount = effect.resonanceBonus && own.resonance >= effect.resonanceBonus.minimum ? effect.resonanceBonus.amount : effect.amount
        const damage = Math.min(target.resistance, Math.max(0, amount - target.shield))
        const killed = target.resistance > 0 && damage >= target.resistance
        return total + (creatureDamageScore(damage, weights) +
          (killed ? weights.creatureDestroyed + cardValue(target.definitionId) * 0.25 : 0)) * profile.threatMultiplier
      }
      case 'healCore': {
        const recipient = effect.target === 'owner' ? own : enemy
        const useful = Math.min(effect.amount, Math.max(0, RULES.core - recipient.core))
        const score = useful / 100 * HEAL_PER100
        return total + (recipient.id === actor
          ? score * profile.survivalMultiplier
          : -score * profile.threatMultiplier)
      }
      case 'damageCore': {
        const recipient = effect.target === 'owner' ? own : enemy
        const useful = Math.min(effect.amount, Math.max(0, recipient.core))
        const score = coreDamageScore(useful, weights)
        return total + (recipient.id === actor
          ? -score * profile.survivalMultiplier
          : score * profile.threatMultiplier)
      }
      case 'modifyAttack': {
        if (!target || !targetLocation) return total
        const friendly = targetLocation.owner === actor
        return total + Math.abs(effect.amount) / 100 * (effect.negative ? (friendly ? -2 : 2) : (friendly ? 3 : -3))
      }
      case 'shield': {
        if (!target || targetLocation?.owner !== actor) return total
        return total + effect.amount / 100 * 2 * profile.survivalMultiplier
      }
      case 'sacrifice': {
        if (!target || targetLocation?.owner !== actor) return total
        return total - cardValue(target.definitionId) * 0.55
      }
      case 'cleanse': {
        if (!target || targetLocation?.owner !== actor) return total
        const removable = target.modifiers.filter(modifier => modifier.negative && modifier.removable).length
        return total + removable * 22
      }
      case 'banish': {
        if (!target || targetLocation?.owner === actor) return total
        return total + (weights.creatureDestroyed + cardValue(target.definitionId) * 0.45) * profile.threatMultiplier
      }
      case 'blockAbilities': {
        if (!target || targetLocation?.owner === actor) return total
        const definition = creatureDefinition(target.definitionId)
        const abilityValue = definition ? genericEffectValue(definition.ability.effects[0] ?? { kind: 'cancel' }) : 0
        return total + (22 + Math.max(0, abilityValue * 0.2)) * profile.threatMultiplier
      }
      case 'healAllies': {
        return total + own.creatures.reduce((sum, creature) => {
          if (!creature || (effect.excludeSource && creature.id === sourceId)) return sum
          if (effect.faction && !cardFactions(catalog[creature.definitionId]).includes(effect.faction)) return sum
          return sum + Math.min(effect.amount, Math.max(0, creature.maxResistance - creature.resistance)) /
            100 * HEAL_PER100 * profile.survivalMultiplier
        }, 0)
      }
      case 'shieldAllies': return total + own.creatures.reduce((sum, creature) => { const card = creature && catalog[creature.definitionId]; return creature && card && (!effect.excludeSource || creature.id !== sourceId) && (hasFaction(card,effect.faction) || (!!effect.additionalFaction && hasFaction(card,effect.additionalFaction))) ? sum + effect.amount / 50 * profile.survivalMultiplier : sum }, 0)
      case 'gainEssence':
        return total + Math.min(effect.amount, Math.max(0, own.capacity - own.essence)) * 11
      case 'gainResonance':
        return total + Math.min(effect.amount, Math.max(0, RULES.maxResonance - own.resonance)) * 9
      case 'resurrect':
        return total + (targetCard ? cardValue(targetCard.definitionId) * 0.55 : 0)
      case 'recoverCreature':
        return total + (targetCard && catalog[targetCard.definitionId]?.kind === 'creature' ? cardValue(targetCard.definitionId) * 0.5 : 0)
      case 'recoverInstantSpell':
      case 'recoverSpell':
        return total + (targetCard && catalog[targetCard.definitionId]?.kind === 'spell' ? cardValue(targetCard.definitionId) * 0.5 : 0)
      case 'draw': {
        const available = Math.min(effect.count, own.deckCount)
        const room = Math.max(0, RULES.handLimit - own.handCount)
        return total + Math.min(available, room) * 16
      }
      case 'reduceDamage':
      case 'reduceCombatAttack':
        return total + effect.amount / 100 * 2 * profile.survivalMultiplier
      case 'removeShield':
        return total + (target && targetLocation?.owner !== actor ? Math.min(effect.amount,target.shield) / 100 * 2 * profile.threatMultiplier : 0)
      case 'dimension':
        return total + (own.essence < own.capacity ? 18 : 5)
      case 'cancel':
        return total + 20
    }
  }, 0)
}

function findAbility(abilityId: string): AbilityDefinition | undefined {
  for (const definition of Object.values(catalog)) {
    if (definition.kind === 'creature' && definition.ability.id === abilityId) return definition.ability
    if (definition.kind === 'trap' && definition.choiceAbility?.id === abilityId) return definition.choiceAbility
  }
  return undefined
}

function possibleAbilityTargets(input: AiInput, ability: AbilityDefinition, sourceId: string): readonly string[] {
  const target = ability.target
  if (!target) return []
  if (target.kind === 'enemy') {
    return enemyPlayer(input).creatures.flatMap(creature =>
      creature && (target.maxResistance === undefined || creature.resistance <= target.maxResistance) ? [creature.id] : [])
  }
  if (target.kind === 'allyFactionOther' || target.kind === 'allyFaction') return ownPlayer(input).creatures.flatMap(creature => { const def = creature && catalog[creature.definitionId]; return creature && (target.kind === 'allyFaction' || creature.id !== sourceId) && def && hasFaction(def,target.faction) ? [creature.id] : [] })
  if (target.kind === 'allyOther' || target.kind === 'ally') {
    return ownPlayer(input).creatures.flatMap(creature => creature && (target.kind === 'ally' || creature.id !== sourceId) ? [creature.id] : [])
  }
  if (target.kind === 'creatureRuinsToHand') return ownPlayer(input).ruins.flatMap(card => { const def = catalog[card.definitionId]; return def?.kind === 'creature' && !def.convergence && hasFaction(def,target.faction) && (target.maxCost === undefined || def.cost <= target.maxCost) && (target.exactCost === undefined || def.cost === target.exactCost) ? [card.id] : [] })
  if (target.kind === 'spellRuinsToHand') return ownPlayer(input).ruins.flatMap(card => { const def = catalog[card.definitionId]; return def?.kind === 'spell' && def.faction === target.faction ? [card.id] : [] })
  if (target.kind === 'ruins') {
    return ownPlayer(input).ruins.flatMap(card => {
      const definition = catalog[card.definitionId]
      return definition?.kind === 'creature' && (definition.cost ?? Infinity) <= target.maxCost ? [card.id] : []
    })
  }
  return ownPlayer(input).ruins.flatMap(card => {
    const definition = catalog[card.definitionId]
    return definition?.kind === 'spell' && !definition.dimensional ? [card.id] : []
  })
}

function summonedAbilityValue(
  input: AiInput,
  ability: AbilityDefinition,
  sourceId: string,
  weights: AiHeuristicWeights,
  profile: AiDifficultyProfile,
): number {
  const targetIds = possibleAbilityTargets(input, ability, sourceId)
  if (!ability.target) return evaluateEffects(input, ability.effects, { type: 'summon', cardId: sourceId }, sourceId, weights, profile)
  return targetIds.reduce((best, targetId) => Math.max(best,
    evaluateEffects(input, ability.effects, { type: 'chooseAbilityTarget', targetId }, sourceId, weights, profile)), 0)
}

function evaluateAttack(
  input: AiInput,
  action: Extract<LegalAction, { type: 'attack' }>,
  weights: AiHeuristicWeights,
  options: AiDecisionOptions,
  profile: AiDifficultyProfile,
): DecisionFactor[] {
  const factors: DecisionFactor[] = []
  const attackerLocation = findCreature(input, action.attackerId)
  if (!attackerLocation) return factors
  const attacker = attackerLocation.creature
  const attackerDefinition = creatureDefinition(attacker.definitionId)
  const confidence = enemyTrapRisk(input) > 0 ? 'uncertain' : 'estimated'
  const multiplier = responseMultiplier(input, options)

  if (action.target.type === 'core') {
    const damage = Math.min(enemyPlayer(input).core, attacker.attack)
    const damageScore = coreDamageScore(damage, weights) * multiplier
    addFactor(factors, 'direct-damage', damageScore, `Dano direto estimado de ${damage} ao Núcleo adversário.`, confidence)
    if (damage >= enemyPlayer(input).core && damage > 0) {
      const lethalScore = enemyTrapRisk(input) > 0 ? weights.uncertainLethal : weights.immediateWin
      addFactor(factors, 'lethal', lethalScore, enemyTrapRisk(input) > 0
        ? 'Ataque potencialmente letal; uma resposta oculta pode interrompê-lo.'
        : 'Vitória imediata estimada sem respostas ocultas visíveis.', confidence)
    }
    if (enemyTrapRisk(input) > 0) {
      addFactor(factors, 'hidden-response-risk', -weights.uncertaintyPenalty * enemyTrapRisk(input),
        'Há zona inimiga ocupada; uma armadilha desconhecida pode interromper o ataque.', 'uncertain')
    }
    return factors
  }

  const defenderLocation = findCreature(input, action.target.id)
  if (!defenderLocation) return factors
  const defender = defenderLocation.creature
  const defenderDefinition = creatureDefinition(defender.definitionId)
  if (!attackerDefinition || !defenderDefinition) return factors
  const affinity = calculateCreatureCombatDamage(attacker.attack + attackTargetBonus(attackerDefinition, isAbilityBlocked(attacker, input.observation.turn), defender), defender.attack,
    cardFactions(attackerDefinition), cardFactions(defenderDefinition))
  const protection = protectionPotential(input, defender, affinity.damage)
  const exchangeConfidence = protection.unknownUseLimit ? 'uncertain' : confidence
  const { effectiveDamage, destroyed: defenderDestroyed, attackerDestroyed, mutual, excess,
    attackerEffectiveDamage, attackerRemainingResistance, remainingResistance,
  } = estimateCombatLosses(affinity, attacker, defender, protection.amount)
  const damageScore = creatureDamageScore(Math.min(effectiveDamage, defender.resistance), weights) * multiplier
  addFactor(factors, 'combat-damage', damageScore, `${affinity.relation === 'advantage' ? 'Afinidade favorável: ' : affinity.relation === 'disadvantage' ? 'Afinidade desfavorável: ' : ''}${effectiveDamage} de dano estimado após proteções e escudos.`, exchangeConfidence)

  // A destroyed attacker is already charged at its full card value.
  const received = attacker.resistance - attackerRemainingResistance
  const survivalCost = attackerDestroyed ? 0 : creatureDamageScore(received, weights) * profile.survivalMultiplier
  addFactor(factors, 'combat-exchange', survivalCost ? -survivalCost : 0,
    `${comparisonLabels[affinity.comparison]} · retorno ${affinity.returnDamage}, efetivo ${attackerEffectiveDamage}. RES estimada: atacante ${attackerRemainingResistance}, defensora ${remainingResistance}.`, exchangeConfidence)

  if (protection.amount > 0) {
    addFactor(factors, 'visible-protection', 0, `Proteções públicas podem reduzir até ${protection.amount} de dano.`, protection.unknownUseLimit ? 'uncertain' : 'known')
  }
  if (protection.unknownUseLimit) {
    addFactor(factors, 'protection-use-limit', 0, 'O uso restante das proteções por turno não está na observação; a redução é estimada pelo máximo disponível.', 'uncertain')
  }

  if (defenderDestroyed) {
    const killScore = (weights.creatureDestroyed + cardValue(defender.definitionId) * 0.25) *
      multiplier * profile.threatMultiplier
    addFactor(factors, 'enemy-destroyed', killScore, 'A criatura adversária seria destruída segundo os atributos públicos.', exchangeConfidence)
  }
  if (attackerDestroyed) {
    addFactor(factors, 'own-creature-loss',
      -cardValue(attacker.definitionId) * weights.creatureLossMultiplier * profile.survivalMultiplier,
      'A criatura atacante seria destruída pelo Dano de Retorno estimado.', exchangeConfidence)
  }
  if (mutual) {
    addFactor(factors, 'mutual-destruction', -weights.mutualDestruction,
      'A troca destruiria ambas as criaturas; habilidades de combate com gatilho de eliminação mútua não são contabilizadas.', exchangeConfidence)
  }

  if (!mutual && defenderDestroyed && attackerDefinition.ability.trigger === 'combatKill' &&
      !isAbilityBlocked(attacker, input.observation.turn)) {
    const benefit = evaluateEffects(input, attackerDefinition.ability.effects, action, attacker.id, weights, profile)
    addFactor(factors, 'combat-kill-ability', Math.max(0, benefit) * multiplier * profile.abilityValueMultiplier,
      'Benefício estimado da habilidade própria ao eliminar a criatura.', exchangeConfidence)
  }
  if (!mutual && attackerDestroyed && defenderDefinition.ability.trigger === 'combatKill' &&
      !isAbilityBlocked(defender, input.observation.turn)) {
    addFactor(factors, 'enemy-combat-kill', -genericEffectValue(defenderDefinition.ability.effects[0] ?? { kind: 'cancel' }) * 0.4,
      'A habilidade pública da criatura adversária pode ser ativada pela eliminação.', exchangeConfidence)
  }
  if (defenderDestroyed && !mutual && defenderDefinition.ability.trigger === 'combatDestroyed' &&
      !isAbilityBlocked(defender, input.observation.turn)) {
    const coreLoss = defenderDefinition.ability.effects.reduce((sum, effect) =>
      effect.kind === 'damageCore' && effect.target === 'opponent' ? sum + effect.amount : sum, 0)
    if (coreLoss > 0) addFactor(factors, 'death-trigger-risk',
      -coreDamageScore(coreLoss, weights) * profile.survivalMultiplier,
      `A habilidade pública da criatura destruída pode causar ${coreLoss} de dano ao seu Núcleo.`, exchangeConfidence)
  }

  if (defenderDestroyed && !mutual && attackerDefinition.rupture && !isAbilityBlocked(attacker, input.observation.turn)) {
    const ruptureDamage = Math.min(enemyPlayer(input).core, excess)
    if (ruptureDamage > 0) {
      addFactor(factors, 'rupture', coreDamageScore(ruptureDamage, weights) * multiplier,
        `Ruptura pode causar ${ruptureDamage} de dano excedente ao Núcleo adversário.`, exchangeConfidence)
      if (ruptureDamage >= enemyPlayer(input).core) {
        addFactor(factors, 'rupture-lethal', enemyTrapRisk(input) > 0 ? weights.uncertainLethal : weights.immediateWin,
          enemyTrapRisk(input) > 0 ? 'Ruptura potencialmente letal, sujeita a respostas ocultas.' : 'Ruptura pode encerrar a partida imediatamente.',
          confidence)
      }
    }
  }
  if (enemyTrapRisk(input) > 0) {
    addFactor(factors, 'hidden-response-risk', -weights.uncertaintyPenalty * enemyTrapRisk(input),
      'Uma armadilha inimiga desconhecida pode alterar este combate.', 'uncertain')
  }
  return factors
}

function bestCombatAttack(
  input: AiInput,
  weights: AiHeuristicWeights,
  options: AiDecisionOptions,
  profile: AiDifficultyProfile,
): {
  readonly score: number
  readonly confidence: EvaluationConfidence
} | undefined {
  let best: { score: number; confidence: EvaluationConfidence } | undefined
  for (const action of input.legalActions) {
    if (action.type !== 'attack') continue
    const factors = evaluateAttack(input, action, weights, options, profile)
    const score = scoreFactors(factors)
    if (score <= (best?.score ?? 0)) continue
    best = {
      score,
      confidence: factors.some(factor => factor.confidence === 'uncertain') ? 'uncertain' : 'estimated',
    }
  }
  return best
}

function evaluateAction(
  input: AiInput,
  action: LegalAction,
  weights: AiHeuristicWeights,
  options: AiDecisionOptions,
  profile: AiDifficultyProfile,
): ActionEvaluation {
  const factors: DecisionFactor[] = []
  const own = ownPlayer(input)

  switch (action.type) {
    case 'advance': {
      const combatAttack = input.observation.phase === 'Combate'
        ? bestCombatAttack(input, weights, options, profile)
        : undefined
      const progressScore = combatAttack
        ? Math.min(weights.phaseAdvance, combatAttack.score - 0.001)
        : weights.phaseAdvance
      addFactor(factors, 'phase-progress', progressScore,
        combatAttack
          ? `Adia o avanço para aproveitar um ataque favorável estimado em ${combatAttack.score}.`
          : `Avança da fase ${input.observation.phase}.`,
        combatAttack?.confidence ?? 'known')
      break
    }
    case 'endTurn':
      addFactor(factors, 'turn-flow', input.observation.phase === 'Encerramento' ? weights.endTurn : weights.prematureEndTurn,
        input.observation.phase === 'Encerramento' ? 'Encerra o turno na fase apropriada.' : 'Evita encerrar o turno antes das fases restantes.',
        'known')
      break
    case 'summon': {
      const card = findCard(input, action.cardId)
      const definition = card ? catalog[card.definitionId] : undefined
      if (definition?.kind !== 'creature') break
      const occupied = own.creatures.filter(Boolean).length
      const emptyRatio = own.creatures.length > 0 ? (own.creatures.length - occupied) / own.creatures.length : 0
      const attackNeed = enemyPlayer(input).core < own.core ? 1.2 : 1
      const defenseNeed = own.core < enemyPlayer(input).core ? 1.4 * profile.survivalMultiplier : 1
      addFactor(factors, 'creature-stats', definition.attack * 0.02 * attackNeed + definition.resistance * 0.012 * defenseNeed,
        `Desenvolvimento de campo com ${definition.attack} ATQ e ${definition.resistance} RES.`)
      addFactor(factors, 'field-development', weights.occupiedFieldNeed * emptyRatio,
        `Ocupação atual: ${occupied}/${own.creatures.length} zonas de criatura.`)
      const cost = definition.cost ?? 0
      addFactor(factors, 'essence-cost', resourceCostScore(input, cost, 0, weights), `Custo de ${cost} Essência.`)
      const summonEffects = definition.ability.trigger === 'summoned'
        ? summonedAbilityValue(input, definition.ability, action.cardId, weights, profile) * profile.abilityValueMultiplier
        : definition.ability.trigger === 'renewal' || definition.ability.trigger === 'turnEnd'
          ? genericEffectValue(definition.ability.effects[0] ?? { kind: 'cancel' }) * 0.45 * profile.abilityValueMultiplier
          : 0
      addFactor(factors, 'ability-value', summonEffects, `Valor estimado da habilidade ${definition.ability.name}.`)
      break
    }
    case 'cast': {
      const card = findCard(input, action.cardId)
      const definition = card ? catalog[card.definitionId] : undefined
      if (definition?.kind !== 'spell') break
      const benefit = evaluateEffects(input, definition.effects, action, undefined, weights, profile)
      addFactor(factors, 'spell-benefit', benefit * profile.abilityValueMultiplier, `Benefício estimado de ${definition.name}.`)
      const cost = options.difficulty === 'arconte' || options.difficulty === 'soberano'
        ? observedSpellCost(input, definition) : definition.cost
      addFactor(factors, 'essence-cost', resourceCostScore(input, cost, 0, weights),
        `Custo ${cost} Essência conforme dimensão e magias ativadas observáveis.`)
      if (enemyTrapRisk(input) > 0) addFactor(factors, 'hidden-response-risk', -weights.uncertaintyPenalty * 0.5,
        'Uma resposta oculta pode anular a magia.', 'uncertain')
      break
    }
    case 'setTrap': {
      const card = findCard(input, action.cardId)
      const definition = card ? catalog[card.definitionId] : undefined
      if (definition?.kind !== 'trap') break
      const enemyReady = enemyPlayer(input).creatures.filter(creature => creature && !creature.attacked).length
      const ownCreatures = own.creatures.filter(Boolean).length
      const triggerValue = definition.trigger === 'creatureAttacked'
        ? Math.min(3, enemyReady) * 20 + (ownCreatures ? 15 : 0)
        : definition.trigger === 'creatureDestroyed'
          ? Math.min(3, ownCreatures) * 10
          : definition.trigger === 'coreAttacked'
            ? (own.core < RULES.core && enemyReady ? 24 : 7)
            : definition.trigger === 'spellActivated'
              ? (enemyPlayer(input).handCount > 0 ? 20 : 8)
              : 10
      addFactor(factors, 'trap-utility', triggerValue * profile.survivalMultiplier,
        `Utilidade defensiva estimada para o gatilho ${definition.trigger}.`)
      addFactor(factors, 'essence-cost', resourceCostScore(input, definition.cost, 0, weights), `Custo de ${definition.cost} Essência.`)
      const occupiedSupport = own.supportOccupied.filter(Boolean).length
      const supportCapacity = own.supportOccupied.length
      addFactor(factors, 'support-space', supportCapacity
        ? -(occupiedSupport / supportCapacity) * 12
        : 0, `Ocupação das zonas de suporte: ${occupiedSupport}/${supportCapacity}.`)
      break
    }
    case 'activateAbility': {
      const source = findCreature(input, action.sourceId)?.creature
      const definition = source && creatureDefinition(source.definitionId)
      if (!definition) break
      addFactor(factors, 'ability-benefit',
        evaluateEffects(input, definition.ability.effects, action, source.id, weights, profile) * profile.abilityValueMultiplier,
        `Benefício estimado de ${definition.ability.name}.`)
      if (definition.ability.resonanceCost) {
        addFactor(factors, 'resonance-cost', resourceCostScore(input, 0, definition.ability.resonanceCost, weights),
          `Custo de ${definition.ability.resonanceCost} Ressonância.`)
      }
      break
    }
    case 'converge': {
      const card = findCard(input, action.cardId)
      const definition = card ? catalog[card.definitionId] : undefined
      if (definition?.kind !== 'creature' || !definition.convergence) break
      const outputValue = definition.attack * 0.02 + definition.resistance * 0.012 +
        Math.min(40, definition.ability.effects.reduce((sum, effect) => sum + genericEffectValue(effect), 0) *
          0.25 * profile.abilityValueMultiplier) + 20
      addFactor(factors, 'convergence-result', outputValue, `Valor estimado da criatura resultante ${definition.name}.`)
      const materialValue = action.materials.reduce((sum, id) => {
        const material = findCreature(input, id)?.creature
        const materialDefinition = material && creatureDefinition(material.definitionId)
        const abilityValue = materialDefinition
          ? materialDefinition.ability.effects.reduce((value, effect) => value + genericEffectValue(effect), 0) * 0.2
          : 0
        return sum + (material ? material.attack * 0.02 + material.resistance * 0.012 + 10 + abilityValue : 0)
      }, 0)
      addFactor(factors, 'material-opportunity-cost', -materialValue * 0.45 * profile.opportunityCostMultiplier,
        'Custo de oportunidade estratégico dos materiais utilizados.')
      if (options.difficulty === 'arconte' || options.difficulty === 'soberano') {
        const remainingMaterialResistance = action.materials.reduce((sum, id) =>
          sum + (findCreature(input, id)?.creature.resistance ?? 0), 0)
        const survivalUpgrade = Math.max(0, definition.resistance - remainingMaterialResistance) / 100 *
          2 * profile.survivalMultiplier
        addFactor(factors, 'field-upgrade', survivalUpgrade,
          'Compara a RES atual pública dos materiais com a criatura convergente; materiais são consumidos pela Convergência.')
      }
      addFactor(factors, 'convergence-resources', resourceCostScore(input, definition.convergence.essence, definition.convergence.resonance, weights),
        `Custo de ${definition.convergence.essence} Essência e ${definition.convergence.resonance} Ressonância.`)
      break
    }
    case 'attack': {
      const attackFactors = evaluateAttack(input, action, weights, options, profile)
      return { action: copyAction(action), score: scoreFactors(attackFactors), factors: attackFactors }
    }
    case 'chooseAbilityTarget': {
      if (!action.targetId) {
        addFactor(factors, 'skip-choice', 0, 'Ignora a escolha opcional.')
        break
      }
      const pending = input.observation.pendingChoice
      const ability = pending?.kind === 'abilityTarget' ? findAbility(pending.abilityId) : undefined
      if (ability) addFactor(factors, 'choice-benefit',
        evaluateEffects(input, ability.effects, action, pending?.kind === 'abilityTarget' ? pending.sourceId : undefined, weights, profile) *
          profile.abilityValueMultiplier,
        `Benefício estimado do alvo para ${ability.name}.`)
      break
    }
    case 'discard': {
      const discarded = input.observation.hand.find(card => card.id === action.cardId)
      const pending = input.observation.pendingChoice
      const drawnValue = pending?.kind === 'discard' ? cardValue(pending.drawnCard.definitionId) : 0
      addFactor(factors, 'hand-value', drawnValue - (discarded ? cardValue(discarded.definitionId) : 0),
        'Preserva cartas de maior valor estratégico na mão.')
      break
    }
  }

  const evaluated = factors
  return { action: copyAction(action), score: scoreFactors(evaluated), factors: evaluated }
}

function scoreFactors(factors: readonly DecisionFactor[]): number {
  return Math.round(factors.reduce((sum, factor) => sum + factor.score, 0) * 1000) / 1000
}

export function chooseAiAction(input: AiInput, options: AiDecisionOptions = {}): AiDecision | null {
  if (input.observation.finished || input.legalActions.length === 0) return null
  const profile = difficultyProfile(options)
  const weights = weightOptions(options, profile)
  const alternatives = input.legalActions
    .map(action => evaluateAction(input, action, weights, options, profile))
    .sort((left, right) => right.score - left.score || compareText(actionKey(left.action), actionKey(right.action)))
  if (!input.observation.pendingChoice && (options.difficulty === 'arconte' || options.difficulty === 'soberano')) {
    const planned = planStrategicActions(input, alternatives,
      (projected, action) => evaluateAction(projected, action, weights, options, profile),
      options.difficulty === 'arconte' ? 2 : 3)
    if (planned && planned.score > alternatives[0].score) {
      const selected = alternatives.find(candidate => actionKey(candidate.action) === actionKey(planned.action))!
      const chosen = { ...selected, score: planned.score,
        factors: [...selected.factors, { key: 'short-plan', score: planned.score - selected.score,
          explanation: planned.explanation, confidence: 'estimated' as const }] }
      return { ...chosen, alternatives }
    }
  }
  const best = alternatives[0]
  let chosen = best
  const suboptimalActionTypes = new Set<LegalAction['type']>(['summon', 'setTrap', 'activateAbility', 'converge'])
  if (options.difficulty === 'aprendiz' && options.random && !input.observation.pendingChoice &&
      best && suboptimalActionTypes.has(best.action.type)) {
    const nearby = alternatives.filter(alternative =>
      alternative.action.type === best.action.type &&
      alternative.score < best.score &&
      alternative.score >= best.score - profile.apprenticeChoiceWindow)
    if (nearby.length) {
      const sample = options.random()
      if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
        throw new RangeError('O RNG da IA deve retornar um número finito entre 0 (inclusive) e 1 (exclusive).')
      }
      const candidates = [best, ...nearby]
      chosen = candidates[Math.floor(sample * candidates.length)]
    }
  }
  return { ...chosen, alternatives }
}
