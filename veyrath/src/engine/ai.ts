import { catalog, creatureDefinition } from '../cards/alpha'
import { abilitiesBlocked, currentAttack, currentShield, locateCreature } from './effects/creatures'
import { abilityTargetChoiceError, abilityTargets, activeAbilityCommandError } from './effects/abilities'
import { attackError, summonError } from './combat/combat'
import { fusionError, fusionMaterials, fusionSlots } from './convergence/validation'
import { castSpellError } from './effects/spells'
import { setTrapError } from './effects/traps'
import { discardForDrawError } from './turns/draw'
import type { CardInstance, Command, Creature, GameState, Modifier, PlayerId, Player, Phase } from '../types/game'

export type LegalAction = Command

export interface ObservedCard {
  readonly id: string
  readonly definitionId: string
}

export type ObservedModifier =
  | { readonly kind: 'attack' | 'shield'; readonly amount: number; readonly expiresTurn: number | null; readonly negative: boolean; readonly removable: boolean }
  | { readonly kind: 'abilityBlock'; readonly expiresTurn: number | null; readonly negative: boolean; readonly removable: boolean }

export interface ObservedCreature extends ObservedCard {
  readonly attack: number
  readonly resistance: number
  readonly maxResistance: number
  readonly shield: number
  readonly summonedTurn: number
  readonly attacked: boolean
  readonly modifiers: readonly ObservedModifier[]
}

export interface ObservedPlayer {
  readonly id: PlayerId
  readonly core: number
  readonly essence: number
  readonly capacity: number
  readonly resonance: number
  readonly spellsActivated: number
  readonly deckCount: number
  readonly handCount: number
  readonly creatures: readonly (ObservedCreature | null)[]
  readonly supportOccupied: readonly boolean[]
  readonly ruins: readonly ObservedCard[]
  readonly void: readonly ObservedCard[]
}

export type OwnHiddenCard =
  | { readonly zone: 'deck'; readonly definitionId: string; readonly count: number }
  | { readonly zone: 'support'; readonly slot: number; readonly placedTurn: number; readonly card: ObservedCard }
  | { readonly zone: 'convergence'; readonly card: ObservedCard }

export type ObservedPendingChoice =
  | { readonly kind: 'discard'; readonly drawnCard: ObservedCard; readonly discardCardIds: readonly string[] }
  | { readonly kind: 'abilityTarget'; readonly sourceId: string; readonly abilityId: string; readonly targetIds: readonly string[]; readonly maySkip: boolean }

export interface AiObservation {
  readonly observer: PlayerId
  readonly active: PlayerId
  readonly turn: number
  readonly phase: Phase
  readonly finished: boolean
  readonly players: readonly [ObservedPlayer, ObservedPlayer]
  readonly hand: readonly ObservedCard[]
  readonly ownHiddenCards: readonly OwnHiddenCard[]
  readonly pendingChoice: ObservedPendingChoice | null
  readonly dimension: (ObservedCard & { readonly owner: PlayerId }) | null
}

export interface AiInput {
  readonly observation: AiObservation
  readonly legalActions: readonly LegalAction[]
}

function observedCard(card: CardInstance): ObservedCard {
  return { id: card.id, definitionId: card.definitionId }
}

function observedModifier(modifier: Modifier): ObservedModifier {
  const common = {
    expiresTurn: modifier.expiresTurn,
    negative: modifier.negative,
    removable: modifier.removable,
  }
  return modifier.kind === 'abilityBlock'
    ? { kind: modifier.kind, ...common }
    : { kind: modifier.kind, amount: modifier.amount, ...common }
}

function observedCreature(creature: Creature, state: GameState): ObservedCreature {
  return {
    id: creature.id,
    definitionId: creature.definitionId,
    attack: currentAttack(creature, state),
    resistance: creature.resistance,
    maxResistance: creature.maxResistance,
    shield: currentShield(creature),
    summonedTurn: creature.summonedTurn,
    attacked: creature.attacked,
    modifiers: (creature.modifiers ?? []).map(observedModifier),
  }
}

function observedPlayer(player: Player, state: GameState): ObservedPlayer {
  return {
    id: player.id,
    core: player.core,
    essence: player.essence,
    capacity: player.capacity,
    resonance: player.resonance,
    spellsActivated: player.spellsActivated,
    deckCount: player.deck.length,
    handCount: player.hand.length,
    creatures: player.creatures.map(creature => creature ? observedCreature(creature, state) : null),
    supportOccupied: player.support.map(Boolean),
    ruins: player.ruins.map(observedCard),
    void: player.void.map(observedCard),
  }
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function observeGame(state: GameState, observer: PlayerId): AiObservation {
  const owner = state.players[observer]
  const deckCounts = new Map<string, number>()
  for (const instance of owner.deck) deckCounts.set(instance.definitionId, (deckCounts.get(instance.definitionId) ?? 0) + 1)
  const ownHiddenCards: OwnHiddenCard[] = [...deckCounts].sort(([left], [right]) => compareText(left, right))
    .map(([definitionId, count]) => ({ zone: 'deck' as const, definitionId, count }))
  ownHiddenCards.push(...owner.support.flatMap((trap, slot) =>
    trap ? [{ zone: 'support' as const, slot, placedTurn: trap.placedTurn, card: observedCard(trap) }] : [])
  )
  const orderedConvergence = [...owner.convergence].sort((a, b) =>
    compareText(a.definitionId, b.definitionId) || compareText(a.id, b.id))
  ownHiddenCards.push(...orderedConvergence.map(card => ({ zone: 'convergence' as const, card: observedCard(card) })))

  let pendingChoice: ObservedPendingChoice | null = null
  if (state.pendingAbility) {
    const pending = state.pendingAbility
    if (pending.owner === observer && (locateCreature(state, pending.sourceId) || pending.sourceSnapshot)) {
      const source = locateCreature(state, pending.sourceId)?.creature ?? pending.sourceSnapshot!
      const ability = pending.reactionAbility ?? creatureDefinition(source.definitionId).ability
      const targets = abilityTargets(state, observer, ability, pending.sourceId)
        .map(target => target.id)
        .filter(targetId => !abilityTargetChoiceError(state, targetId))
      pendingChoice = {
        kind: 'abilityTarget',
        sourceId: pending.sourceId,
        abilityId: pending.abilityId,
        targetIds: targets,
        maySkip: !ability.requiredTarget,
      }
    }
  } else {
    const drawOwner = state.pendingResolution?.owner ?? state.active
    if (state.pendingDraw && drawOwner === observer) {
      pendingChoice = {
        kind: 'discard',
        drawnCard: observedCard(state.pendingDraw),
        discardCardIds: owner.hand.map(card => card.id),
      }
    }
  }

  return {
    observer,
    active: state.active,
    turn: state.turn,
    phase: state.phase,
    finished: state.outcome !== null || state.exhausted !== null,
    players: [observedPlayer(state.players[0], state), observedPlayer(state.players[1], state)],
    hand: owner.hand.map(observedCard),
    ownHiddenCards,
    pendingChoice,
    dimension: state.dimension ? { ...observedCard(state.dimension), owner: state.dimension.owner } : null,
  }
}

function addIfValid(actions: LegalAction[], action: Command, error?: string): void {
  if (!error) actions.push(action)
}

export function enumerateLegalActions(state: GameState, playerId: PlayerId): readonly LegalAction[] {
  if (state.outcome || state.exhausted !== null) return []

  if (state.pendingAbility) {
    if (state.pendingAbility.owner !== playerId) return []
    const actions: LegalAction[] = []
    addIfValid(actions, { type: 'chooseAbilityTarget' }, abilityTargetChoiceError(state))
    const source = locateCreature(state, state.pendingAbility.sourceId)?.creature ?? state.pendingAbility.sourceSnapshot
    if (source) {
      const ability = state.pendingAbility.reactionAbility ?? creatureDefinition(source.definitionId).ability
      for (const target of abilityTargets(state, playerId, ability, source.id)) {
        const action: Command = { type: 'chooseAbilityTarget', targetId: target.id }
        addIfValid(actions, action, abilityTargetChoiceError(state, target.id))
      }
    }
    return actions
  }

  if (state.pendingDraw || state.pendingResolution) {
    const owner = state.pendingResolution?.owner ?? state.active
    if (!state.pendingDraw || owner !== playerId) return []
    return state.players[owner].hand.flatMap(card => {
      const action: Command = { type: 'discard', cardId: card.id }
      return discardForDrawError(state, card.id) ? [] : [action]
    })
  }

  if (playerId !== state.active) return []

  const actions: LegalAction[] = [{ type: 'advance' }, { type: 'endTurn' }]
  const player = state.players[playerId]
  const enemy = state.players[playerId === 0 ? 1 : 0]

  if (state.phase === 'Preparação') {
    const creatureSlots = player.creatures.flatMap((creature, slot) => creature ? [] : [slot])
    for (const card of player.hand) {
      const definition = catalog[card.definitionId]
      if (definition?.kind === 'creature' && !definition.convergence) {
        for (const slot of creatureSlots) {
          const action: Command = { type: 'summon', cardId: card.id, slot }
          addIfValid(actions, action, summonError(state, action))
        }
      } else if (definition?.kind === 'spell') {
        const targets = definition.target === 'ally' ? player.creatures.filter((creature): creature is Creature => !!creature).map(creature => creature.id) : definition.target === 'enemy' ? enemy.creatures.filter((creature): creature is Creature => !!creature).map(creature => creature.id) : definition.target === 'ruinsCreature' ? player.ruins.map(card => card.id) : [undefined]
        for (const targetId of targets) {
          const secondaryTargets = definition.secondAllyTarget ? player.creatures.filter((creature): creature is Creature => !!creature && creature.id !== targetId).map(creature => creature.id) : definition.secondEnemyTarget ? enemy.creatures.filter((creature): creature is Creature => !!creature).map(creature => creature.id) : [undefined]
          for (const secondaryTargetId of secondaryTargets) {
            const action: Command = secondaryTargetId ? { type:'cast',cardId:card.id,targetId,secondaryTargetId } : {type:'cast',cardId:card.id,targetId}
            addIfValid(actions, action, castSpellError(state, action))
          }
        }
      } else if (definition?.kind === 'trap') {
        const supportSlots = player.support.flatMap((trap, slot) => trap ? [] : [slot])
        for (const slot of supportSlots) {
          const action: Command = { type: 'setTrap', cardId: card.id, slot }
          addIfValid(actions, action, setTrapError(state, action))
        }
      }
    }

    for (const creature of player.creatures) {
      if (!creature || abilitiesBlocked(creature)) continue
      const card = creatureDefinition(creature.definitionId)
      if (card.ability.trigger !== 'activated') continue
      const targets = card.ability.target
        ? abilityTargets(state, playerId, card.ability, creature.id).map(target => target.id)
        : [undefined]
      for (const targetId of targets) {
        const secondaryTargets = card.ability.secondEnemyTarget ? enemy.creatures.filter((unit): unit is Creature => !!unit).map(unit => unit.id) : [undefined]
        for (const secondaryTargetId of secondaryTargets) {
          const action: Command = { type: 'activateAbility', sourceId: creature.id, targetId, ...(secondaryTargetId ? {secondaryTargetId} : {}) }
          addIfValid(actions, action, activeAbilityCommandError(state, creature.id, targetId, secondaryTargetId))
        }
      }
    }
  }

  if (state.phase === 'Combate') {
    for (const card of player.hand) {
      const def = catalog[card.definitionId]
      if (def?.kind !== 'spell' || !def.combatPlayable) continue
      const targets = def.target === 'ally' ? player.creatures.filter((creature): creature is Creature => !!creature).map(creature => creature.id) : def.target === 'enemy' ? enemy.creatures.filter((creature): creature is Creature => !!creature).map(creature => creature.id) : [undefined]
      for (const targetId of targets) {
        const action: Command = { type:'cast', cardId:card.id, targetId }
        addIfValid(actions, action, castSpellError(state, action))
      }
    }
  }

  if (state.phase === 'Convergência') {
    const fusionCards = [...player.convergence].sort((a, b) =>
      compareText(a.definitionId, b.definitionId) || compareText(a.id, b.id))
    for (const instance of fusionCards) {
      const card = catalog[instance.definitionId]
      if (card?.kind !== 'creature' || !card.convergence) continue
      const first = fusionMaterials(state, playerId, card, 0)
      const second = fusionMaterials(state, playerId, card, 1)
      for (const left of first) for (const right of second) {
        if (left.id === right.id) continue
        const materials = [left.id, right.id] as const
        for (const slot of fusionSlots(state, playerId, materials)) {
          const action: Command = { type: 'converge', cardId: instance.id, materials, slot }
          addIfValid(actions, action, fusionError(state, playerId, action.cardId, action.materials, action.slot))
        }
      }
    }
  }

  if (state.phase === 'Combate' && state.turn !== 1) {
    for (const attacker of player.creatures) {
      if (!attacker || attacker.attacked || attacker.summonedTurn === state.turn) continue
      if (enemy.creatures.every(creature => !creature)) {
        const action: Command = { type: 'attack', attackerId: attacker.id, target: { type: 'core' } }
        addIfValid(actions, action, attackError(state, action))
      } else {
        for (const defender of enemy.creatures) {
          if (!defender) continue
          const action: Command = { type: 'attack', attackerId: attacker.id, target: { type: 'creature', id: defender.id } }
          addIfValid(actions, action, attackError(state, action))
        }
      }
    }
  }

  return actions
}

export function createAiInput(state: GameState, observer: PlayerId): AiInput {
  return {
    observation: observeGame(state, observer),
    legalActions: enumerateLegalActions(state, observer),
  }
}

