import { recordEvents } from './events'
import { experimentalConvergenceDecks } from '../cards/alpha002'
import { converge } from './convergence/convergence'
import { validateConvergenceDeck } from './convergence/validation'
import { experimentalDecks } from '../cards/alpha'
import type { Command, GameState, Player, PlayerId, Result } from '../types/game'
import { attack, summon } from './combat/combat'
import { RULES } from './rules/config'
import { resolveOutcome } from './rules/outcome'
import { advance, renew } from './turns/turns'
import { discardForDraw } from './turns/draw'
import { resumeResolution } from './effects/resolution'
import { castSpell } from './effects/spells'
import { setTrap } from './effects/traps'
import { AbilityCycleError, activateAbility, chooseAbilityTarget, processAbilityEvents } from './effects/abilities'
import { validateDeck } from './validation/deck'
export { createAiInput, enumerateLegalActions, observeGame } from './ai'
export type { AiInput, AiObservation, LegalAction, ObservedCard, ObservedCreature, ObservedModifier, ObservedPendingChoice, ObservedPlayer, OwnHiddenCard } from './ai'
export { drawInitiative } from './initiative'
export type { InitiativeDraw } from './initiative'
export { chooseAiAction, DEFAULT_AI_WEIGHTS } from './ai-decision'
export type { ActionEvaluation, AiDecision, AiDecisionOptions, AiHeuristicWeights, DecisionFactor, EvaluationConfidence } from './ai-decision'
export { AI_DIFFICULTY_OPTIONS, AI_DIFFICULTY_PROFILES, createAiRandom } from './ai-difficulty'
export type { AiDifficulty, AiDifficultyProfile } from './ai-difficulty'
export { AI_ACTION_DELAY_MS, AI_MAX_ACTIONS_PER_TURN, AI_MAX_CONSECUTIVE_FAILURES, AiTurnController, isAiTurn, pendingChoiceOwner } from './ai-turn-controller'
export type { AiChooser, AiDispatchResult, AiTurnControllerOptions, AiTurnStatus } from './ai-turn-controller'
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const item = result[i]
    result[i] = result[j]
    result[j] = item
  }
  return result
}
export function createGame(decks: readonly [readonly string[], readonly string[]] = experimentalDecks, random = Math.random, convergenceDecks: readonly [readonly string[], readonly string[]] = experimentalConvergenceDecks, startingPlayer?: PlayerId): GameState {
  const errors = [...decks.flatMap(validateDeck), ...convergenceDecks.flatMap(validateConvergenceDeck)]
  if (errors.length) throw new Error(errors.join(' '))
  const makePlayer = (id: PlayerId): Player => {
    const deck = shuffle(decks[id].map((definitionId, i) => ({ id: 'p' + id + '-' + i, definitionId })), random)
    return {
      id, core: RULES.core, essence: 1, capacity: 1, resonance: RULES.initialResonance, resonanceUses: {}, turns: 0, spellsActivated: 0, spellsResolved: 0, abilityUses: {},
      hand: deck.splice(0, RULES.initialHand), deck,
      creatures: Array(RULES.creatures).fill(null), support: Array(RULES.support).fill(null),
      ruins: [], void: [], convergence: convergenceDecks[id].map((definitionId, i) => ({ id: 'p' + id + '-fusion-' + i, definitionId })),
    }
  }
  const first = startingPlayer ?? (random() < 0.5 ? 0 : 1)
  const state: GameState = {
    players: [makePlayer(0), makePlayer(1)], active: first, first, turn: 1,
    phase: 'Renovação', pendingDraw: null, pendingResolution: null, pendingAbility: null, abilityEvents: [], dimension: null, nextTrapOrder: 0, exhausted: null, outcome: null, history: ['Jogador ' + (first + 1) + ' começa.'],
  }
  renew(state)
  return state
}
function clonePlayer(p: Player): Player {
  return { ...p, resonanceUses: { ...p.resonanceUses }, abilityUses: { ...p.abilityUses }, deck: [...p.deck], hand: [...p.hand], creatures: p.creatures.map(c => c && { ...c, modifiers: c.modifiers?.map(mod => ({ ...mod })) }),
    support: [...p.support], ruins: [...p.ruins], void: [...p.void], convergence: [...p.convergence] }
}
export function execute(state: GameState, command: Command): Result {
  if (state.outcome) return { ok: false, state, error: 'A partida terminou.' }
  if (state.pendingAbility && command.type !== 'chooseAbilityTarget') return { ok: false, state, error: 'Conclua a escolha da habilidade.' }
  if ((state.pendingDraw || state.pendingResolution) && !state.pendingAbility && command.type !== 'discard') return { ok: false, state, error: 'Descarte uma carta da mão para concluir a compra.' }
  const next: GameState = { ...state, players: [clonePlayer(state.players[0]), clonePlayer(state.players[1])], history: [...state.history], abilityEvents: [...state.abilityEvents], pendingResolution: state.pendingResolution ? { ...state.pendingResolution, effects: [...state.pendingResolution.effects] } : null }
  const events = recordEvents(next)
  let error: string | undefined
  try {
    switch (command.type) {
      case 'discard':
        error = discardForDraw(next, command.cardId)
        if (!error) resumeResolution(next)
        break
      case 'activateAbility': error = activateAbility(next, command); break
      case 'chooseAbilityTarget':
        error = chooseAbilityTarget(next, command.targetId)
        if (!error) resumeResolution(next)
        break
      case 'cast': error = castSpell(next, command); break
      case 'setTrap': error = setTrap(next, command); break
      case 'converge': error = converge(next, command); break
      case 'summon': error = summon(next, command); break
      case 'attack': error = attack(next, command); break
      case 'advance': advance(next); break
      case 'endTurn':
        while (next.turn === state.turn && !next.outcome && next.exhausted === null && !next.pendingDraw && !next.pendingAbility) advance(next)
        break
    }
    if (error) return { ok: false, state, error }
    processAbilityEvents(next)
  } catch (failure) {
    if (failure instanceof AbilityCycleError) return { ok: false, state, error: failure.message }
    throw failure
  }
  if (!next.pendingResolution && !next.pendingDraw && !next.pendingAbility && next.abilityEvents.length === 0) resolveOutcome(next)
  if (next.outcome) next.history.push(next.outcome.kind)
  return { ok: true, state: next, events }
}
