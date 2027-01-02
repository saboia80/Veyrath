import { catalog } from '../cards/alpha'
import { cardFactions, hasFaction } from '../cards/factions'
import { attackTargetBonus, calculateCreatureCombatDamage, estimateCombatLosses } from './combat/damage'
import type { AiInput, AiObservation, LegalAction, ObservedCreature, ObservedPlayer } from './ai'
import type { ActionEvaluation } from './ai-decision'
import type { PlayerId } from '../types/game'
import type { SpellDefinition } from '../types/game'

/** A bounded, public-information projection. No engine commands are executed here. */
export const AI_PLAN_LIMITS = Object.freeze({ roots: 12, branches: 6, phaseSkips: 2 })
type Score = (input: AiInput, action: LegalAction) => ActionEvaluation
type Projected = { input: AiInput; skips: number; steps: number }

function key(action: LegalAction): string { return JSON.stringify(action) }
function other(id: PlayerId): PlayerId { return id === 0 ? 1 : 0 }
function own(input: AiInput): ObservedPlayer { return input.observation.players[input.observation.observer] }
function enemy(input: AiInput): ObservedPlayer { return input.observation.players[other(input.observation.observer)] }
function cardInHand(input: AiInput, id: string) { return input.observation.hand.find(card => card.id === id) }
function firstEmpty(creatures: ObservedPlayer['creatures']): number { return creatures.findIndex(creature => !creature) }
function projectedShieldAttack(creature: ObservedCreature, shield: number, turn: number): number {
  const card = catalog[creature.definitionId]
  const ability = card?.kind === 'creature' ? card.ability : undefined
  if (ability?.continuous?.kind !== 'selfShield' || creature.modifiers.some(m => m.kind === 'abilityBlock' && (m.expiresTurn === null || m.expiresTurn > turn))) return creature.attack
  return Math.max(0, creature.attack + (shield > 0 && creature.shield <= 0 ? ability.continuous.amount : shield <= 0 && creature.shield > 0 ? -ability.continuous.amount : 0))
}
export function observedSpellCost(input: AiInput, spell: SpellDefinition): number {
  const dimension = input.observation.dimension && catalog[input.observation.dimension.definitionId]
  const discount = !spell.dimensional && own(input).spellsActivated === 0 && dimension?.kind === 'spell'
    ? dimension.spellDiscount ?? 0 : 0
  return Math.max(0, spell.cost - discount)
}

function publicProtection(defender: ObservedCreature, creatures: ObservedPlayer['creatures'], turn: number): number {
  return creatures.reduce((amount, source) => {
    if (!source || source.modifiers.some(modifier => modifier.kind === 'abilityBlock' &&
      (modifier.expiresTurn === null || modifier.expiresTurn > turn))) return amount
    const definition = catalog[source.definitionId]
    if (definition?.kind !== 'creature' || definition.ability.trigger !== 'creatureAttacked' || (source.id === defender.id ? !definition.ability.protectSelf : !!definition.ability.protectSelf)) return amount
    const targetDefinition = catalog[defender.definitionId]
    if (definition.ability.protectFaction && (!targetDefinition || !hasFaction(targetDefinition,definition.ability.protectFaction))) return amount
    return amount + definition.ability.effects.reduce((sum, effect) => sum + (effect.kind === 'reduceDamage' ? effect.amount : 0), 0)
  }, 0)
}

function candidates(input: AiInput): LegalAction[] {
  const { phase, turn } = input.observation
  const player = own(input)
  const opponent = enemy(input)
  const actions: LegalAction[] = [{ type: 'advance' }]
  if (phase === 'Preparação') {
    for (const card of input.observation.hand) {
      const definition = catalog[card.definitionId]
      if (definition?.kind === 'creature' && !definition.convergence && definition.cost <= player.essence) {
        const slot = firstEmpty(player.creatures)
        if (slot >= 0) actions.push({ type: 'summon', cardId: card.id, slot })
      }
      if (definition?.kind === 'spell' && !definition.secondAllyTarget && !definition.secondEnemyTarget && observedSpellCost(input, definition) <= player.essence) {
        if (definition.target === 'ally') {
          for (const creature of player.creatures) {
            if (creature && (!definition.targetFaction || (catalog[creature.definitionId] && hasFaction(catalog[creature.definitionId], definition.targetFaction)))) actions.push({ type: 'cast', cardId: card.id, targetId: creature.id })
          }
        } else if (definition.target === 'none') actions.push({ type: 'cast', cardId: card.id })
      }
    }
  } else if (phase === 'Convergência') {
    for (const hidden of input.observation.ownHiddenCards) {
      if (hidden.zone !== 'convergence') continue
      const definition = catalog[hidden.card.definitionId]
      if (definition?.kind !== 'creature' || !definition.convergence ||
        definition.convergence.essence > player.essence || definition.convergence.resonance > player.resonance) continue
      const [leftFaction, rightFaction] = definition.convergence.factions
      const materials = player.creatures.filter((creature): creature is ObservedCreature => !!creature)
      for (const left of materials) for (const right of materials) {
        if (left.id === right.id) continue
        const leftCard = catalog[left.definitionId]
        const rightCard = catalog[right.definitionId]
        if (leftCard?.kind !== 'creature' || rightCard?.kind !== 'creature' || leftCard.convergence || rightCard.convergence ||
          leftCard.faction !== leftFaction || rightCard.faction !== rightFaction ||
          (leftCard.cost ?? 0) < definition.convergence.minOriginalCost ||
          (rightCard.cost ?? 0) < definition.convergence.minOriginalCost) continue
        actions.push({ type: 'converge', cardId: hidden.card.id, materials: [left.id, right.id],
          slot: player.creatures.findIndex(creature => creature?.id === left.id) })
      }
    }
  } else if (phase === 'Combate' && turn > 1) {
    for (const attacker of player.creatures) {
      if (!attacker || attacker.attacked || attacker.summonedTurn === turn) continue
      const defenders = opponent.creatures.filter((creature): creature is ObservedCreature => !!creature)
      if (!defenders.length) actions.push({ type: 'attack', attackerId: attacker.id, target: { type: 'core' } })
      else for (const defender of defenders) actions.push({ type: 'attack', attackerId: attacker.id,
        target: { type: 'creature', id: defender.id } })
    }
  }
  return actions
}

function project(input: AiInput, action: LegalAction): AiInput | null {
  const observation = input.observation
  const observer = observation.observer
  const players: [ObservedPlayer, ObservedPlayer] = [
    { ...observation.players[0], creatures: [...observation.players[0].creatures] },
    { ...observation.players[1], creatures: [...observation.players[1].creatures] },
  ]
  let hand = [...observation.hand]
  const player = players[observer]
  const opponent = players[other(observer)]
  let phase = observation.phase
  let ownCreatures = [...player.creatures]
  let enemyCreatures = [...opponent.creatures]
  let essence = player.essence
  let resonance = player.resonance
  let enemyCore = opponent.core
  let hidden = [...observation.ownHiddenCards]
  if (action.type === 'advance') {
    if (phase === 'Preparação') phase = 'Convergência'
    else if (phase === 'Convergência') phase = 'Combate'
    else return null
  } else if (action.type === 'cast') {
    const card = cardInHand(input, action.cardId)
    const definition = card && catalog[card.definitionId]
    if (definition?.kind !== 'spell' || observedSpellCost(input, definition) > essence) return null
    // A resolução pode gerar Ressonância e alterar bônus contínuos.
    if (ownCreatures.some(creature => creature && catalog[creature.definitionId]?.kind === 'creature' && (catalog[creature.definitionId] as import('../types/game').CreatureDefinition).ability.continuous?.kind === 'resonance')) return null
    // Only deterministic, visible effects are projected. Draws and hidden reactions are unknown.
    if (definition.effects.some(effect => !['modifyAttack', 'shield', 'healCreature'].includes(effect.kind))) return null
    const slot = ownCreatures.findIndex(creature => creature?.id === action.targetId)
    if (slot < 0) return null
    const target = ownCreatures[slot]!
    let attack = target.attack
    let shield = target.shield
    let resistance = target.resistance
    for (const effect of definition.effects) {
      if (effect.kind === 'modifyAttack') attack = Math.max(0, attack + effect.amount)
      if (effect.kind === 'shield') shield += effect.amount
      if (effect.kind === 'healCreature') resistance = Math.min(target.maxResistance, resistance + effect.amount)
    }
    attack += projectedShieldAttack(target,shield,observation.turn) - target.attack
    ownCreatures[slot] = { ...target, attack, shield, resistance }
    essence -= observedSpellCost(input, definition)
    hand = hand.filter(candidate => candidate.id !== card!.id)
  } else if (action.type === 'summon') {
    const card = cardInHand(input, action.cardId)
    const definition = card && catalog[card.definitionId]
    const slot = action.slot ?? firstEmpty(ownCreatures)
    if (definition?.kind !== 'creature' || definition.convergence || definition.cost > essence || slot < 0 || ownCreatures[slot]) return null
    const leadBonus = definition.ability.continuous?.kind === 'coreLead' && player.core > opponent.core ? definition.ability.continuous.amount : 0
    const resonanceBonus = definition.ability.continuous?.kind === 'resonance' && resonance >= definition.ability.continuous.minimum ? definition.ability.continuous.amount : 0
    ownCreatures[slot] = { ...card!, attack: definition.attack + leadBonus + resonanceBonus, resistance: definition.resistance,
      maxResistance: definition.resistance, shield: 0, summonedTurn: observation.turn, attacked: false, modifiers: [] }
    essence -= definition.cost
    hand = hand.filter(candidate => candidate.id !== card!.id)
  } else if (action.type === 'converge') {
    const hiddenCard = hidden.find(item => item.zone === 'convergence' && item.card.id === action.cardId)
    const definition = hiddenCard?.zone === 'convergence' && catalog[hiddenCard.card.definitionId]
    if (!definition || definition.kind !== 'creature' || !definition.convergence ||
      definition.convergence.essence > essence || definition.convergence.resonance > resonance) return null
    const slots = action.materials.map(id => ownCreatures.findIndex(creature => creature?.id === id))
    if (slots.some(slot => slot < 0) || slots[0] === slots[1] ||
      (ownCreatures[action.slot] && !slots.includes(action.slot))) return null
    for (const slot of slots) ownCreatures[slot] = null
    ownCreatures[action.slot] = { id: action.cardId, definitionId: definition.id, attack: definition.attack,
      resistance: definition.resistance, maxResistance: definition.resistance, shield: 0,
      summonedTurn: observation.turn, attacked: false, modifiers: [] }
    essence -= definition.convergence.essence
    resonance -= definition.convergence.resonance
    hidden = hidden.filter(item => item !== hiddenCard)
  } else if (action.type === 'attack') {
    if (phase !== 'Combate') return null
    const slot = ownCreatures.findIndex(creature => creature?.id === action.attackerId)
    if (slot < 0) return null
    const attacker = ownCreatures[slot]!
    ownCreatures[slot] = { ...attacker, attacked: true }
    if (action.target.type === 'core') {
      if (enemyCreatures.some(Boolean)) return null
      enemyCore = Math.max(0, enemyCore - attacker.attack)
    } else {
      const targetId = action.target.id
      const targetSlot = enemyCreatures.findIndex(creature => creature?.id === targetId)
      if (targetSlot < 0) return null
      const defender = enemyCreatures[targetSlot]!
      const attackerDefinition = catalog[attacker.definitionId]
      const defenderDefinition = catalog[defender.definitionId]
      if (attackerDefinition?.kind !== 'creature' || defenderDefinition?.kind !== 'creature') return null
      const damage = calculateCreatureCombatDamage(attacker.attack + attackTargetBonus(attackerDefinition, attacker.modifiers.some(m => m.kind === 'abilityBlock' && (m.expiresTurn === null || m.expiresTurn > observation.turn)), defender), defender.attack,
        cardFactions(attackerDefinition), cardFactions(defenderDefinition))
      const protection = publicProtection(defender, enemyCreatures, observation.turn)
      const losses = estimateCombatLosses(damage, attacker, defender, protection)
      const attackerShield = Math.max(0, attacker.shield - damage.returnDamage)
      const defenderShield = Math.max(0, defender.shield - Math.max(0, damage.damage - protection))
      ownCreatures[slot] = losses.attackerDestroyed ? null : { ...attacker, attacked: true,
        resistance: losses.attackerRemainingResistance, shield: attackerShield, attack:projectedShieldAttack(attacker,attackerShield,observation.turn) }
      enemyCreatures[targetSlot] = losses.destroyed ? null : { ...defender, resistance: losses.remainingResistance,
        shield:defenderShield, attack:projectedShieldAttack(defender,defenderShield,observation.turn) }
      if (losses.destroyed && !losses.mutual && attackerDefinition.rupture) enemyCore = Math.max(0, enemyCore - losses.excess)
    }
  } else return null
  if (resonance !== player.resonance) {
    for (let i = 0; i < ownCreatures.length; i++) {
      const creature = ownCreatures[i]; const definition = creature && catalog[creature.definitionId]
      if (!creature || definition?.kind !== 'creature' || definition.ability.continuous?.kind !== 'resonance' || creature.modifiers.some(m => m.kind === 'abilityBlock' && (m.expiresTurn === null || m.expiresTurn > observation.turn))) continue
      const bonus = definition.ability.continuous
      ownCreatures[i] = { ...creature, attack: Math.max(0, creature.attack + (resonance >= bonus.minimum ? bonus.amount : 0) - (player.resonance >= bonus.minimum ? bonus.amount : 0)) }
    }
  }
  if (enemyCore !== opponent.core) {
    for (const [creatures, beforeLead, afterLead] of [[ownCreatures, player.core > opponent.core, player.core > enemyCore], [enemyCreatures, opponent.core > player.core, enemyCore > player.core]] as const) {
      if (beforeLead === afterLead) continue
      for (let i = 0; i < creatures.length; i++) {
        const creature = creatures[i]; const definition = creature && catalog[creature.definitionId]
        if (!creature || definition?.kind !== 'creature' || definition.ability.continuous?.kind !== 'coreLead' || creature.modifiers.some(m => m.kind === 'abilityBlock' && (m.expiresTurn === null || m.expiresTurn > observation.turn))) continue
        creatures[i] = {...creature,attack:Math.max(0,creature.attack + (afterLead ? definition.ability.continuous.amount : -definition.ability.continuous.amount))}
      }
    }
  }
  players[observer] = { ...player, creatures: ownCreatures, essence, resonance, handCount: hand.length,
    spellsActivated: player.spellsActivated + (action.type === 'cast' ? 1 : 0) }
  players[other(observer)] = { ...opponent, creatures: enemyCreatures, core: enemyCore }
  const projected: AiObservation = { ...observation, players, hand, ownHiddenCards: hidden, phase }
  return { observation: projected, legalActions: candidates({ observation: projected, legalActions: [] }) }
}

function shortlist(input: AiInput, score: Score, limit: number): ActionEvaluation[] {
  const ranked = input.legalActions.filter(action => action.type !== 'advance' && action.type !== 'endTurn')
    .map(action => score(input, action)).sort((a, b) => b.score - a.score || key(a.action).localeCompare(key(b.action)))
  const advance = input.legalActions.find(action => action.type === 'advance')
  const actions = ranked.slice(0, advance ? limit - 1 : limit)
  if (advance) actions.push(score(input, advance))
  return actions
}

export function planStrategicActions(input: AiInput, alternatives: readonly ActionEvaluation[], score: Score,
  depth: 2 | 3): { action: LegalAction; score: number; explanation: string } | null {
  const mandatory = input.observation.pendingChoice
  if (mandatory || input.legalActions.length === 0) return null
  const roots = [...alternatives.slice(0, AI_PLAN_LIMITS.roots - 5)]
  // Give a low immediate utility setup spell or phase transition a chance to reveal its follow-up.
  for (const type of ['cast', 'summon', 'converge', 'attack', 'advance'] as const) {
    const extra = alternatives.find(candidate => candidate.action.type === type)
    if (extra && !roots.includes(extra)) roots.push(extra)
  }
  for (const candidate of alternatives) {
    if (roots.length >= AI_PLAN_LIMITS.roots) break
    if (!roots.includes(candidate)) roots.push(candidate)
  }
  let best: { action: LegalAction; score: number; explanation: string } | null = null
  for (const root of roots) {
    const first = project(input, root.action)
    if (!first) continue
    let branchBest = root.score
    let description = 'Avaliação imediata; próxima ação reavaliada após a resposta real.'
    let frontier: { node: Projected; value: number; path: string[] }[] = [{
      node: { input: first, skips: root.action.type === 'advance' ? 1 : 0, steps: root.action.type === 'advance' ? 0 : 1 },
      value: root.score, path: [root.action.type],
    }]
    for (let level = 0; level < depth + AI_PLAN_LIMITS.phaseSkips && frontier.length; level++) {
      const next: typeof frontier = []
      for (const { node, value, path } of frontier) {
        if (node.steps >= depth || node.input.observation.players[other(input.observation.observer)].core <= 0) continue
        for (const candidate of shortlist(node.input, score, AI_PLAN_LIMITS.branches)) {
          const skip = candidate.action.type === 'advance'
          if (skip && node.skips >= AI_PLAN_LIMITS.phaseSkips) continue
          const follow = project(node.input, candidate.action)
          if (!follow) continue
          const steps = node.steps + (skip ? 0 : 1)
          const valueNext = value + (skip ? 0 : candidate.score * Math.pow(0.55, steps - 1))
          const pathNext = [...path, candidate.action.type]
          if (valueNext > branchBest) {
            branchBest = valueNext
            description = `Projeção pública de até ${depth} ações: ${pathNext.join(' → ')}. Respostas ocultas não são garantidas.`
          }
          next.push({ node: { input: follow, skips: node.skips + (skip ? 1 : 0), steps }, value: valueNext, path: pathNext })
        }
      }
      frontier = next.sort((a, b) => b.value - a.value).slice(0, AI_PLAN_LIMITS.branches)
    }
    if (!best || branchBest > best.score) best = { action: root.action, score: branchBest, explanation: description }
  }
  return best
}
