import { experimentalDecks } from '../src/cards/alpha'
import { experimentalConvergenceDecks } from '../src/cards/alpha002'
import { createAiInput, createGame, execute } from '../src/engine'
import { chooseAiAction } from '../src/engine/ai-decision'
import { createAiRandom } from '../src/engine/ai-difficulty'
import type { AiDifficulty } from '../src/engine/ai-difficulty'
import type { PlayerId } from '../src/types/game'

export const BENCHMARK_SEED = 0x3509000f
export const BENCHMARK_LIMITS = Object.freeze({ turns: 60, actionsPerTurn: 80, actionsPerGame: 2400 })
export const BENCHMARK_PAIRS: readonly (readonly [AiDifficulty, AiDifficulty])[] = [
  ['aprendiz', 'guardiao'], ['aprendiz', 'arconte'], ['aprendiz', 'soberano'],
  ['guardiao', 'arconte'], ['guardiao', 'soberano'], ['arconte', 'soberano'],
]

export interface BenchmarkGame {
  readonly pair: readonly [AiDifficulty, AiDifficulty]
  readonly index: number
  readonly seed: number
  readonly seats: readonly [AiDifficulty, AiDifficulty]
  readonly first: PlayerId
  readonly winner: AiDifficulty | null
  readonly outcome: 'Dominação' | 'Esgotamento' | 'Empate' | 'interrupted'
  readonly reason?: string
  readonly turns: number
  readonly actions: number
  readonly convergence: number
  readonly illegalDecisions: number
  readonly executionFailures: number
  readonly processingMs: Readonly<Record<AiDifficulty, number>>
}

function actionKey(value: unknown): string { return JSON.stringify(value) }
function gameSeed(pair: number, index: number): number {
  return (BENCHMARK_SEED + pair * 0x10000 + index * 0x1009) >>> 0
}

export function runAiBenchmarkGame(pair: readonly [AiDifficulty, AiDifficulty], pairIndex: number, index: number): BenchmarkGame {
  const seed = gameSeed(pairIndex, index)
  const seats: [AiDifficulty, AiDifficulty] = index % 2 === 0 ? [pair[0], pair[1]] : [pair[1], pair[0]]
  const first = (Math.floor(index / 2) % 2) as PlayerId
  const gameRandom = createAiRandom(seed)
  const aiRandom = [createAiRandom(seed ^ 0xa11ce001), createAiRandom(seed ^ 0xa11ce002)] as const
  // Both players receive exactly the same deck lists; shuffle and AI randomness have separate streams.
  const deck = experimentalDecks[0]
  const convergenceDeck = experimentalConvergenceDecks[0]
  let state = createGame([deck, deck], gameRandom, [convergenceDeck, convergenceDeck], first)
  let actions = 0
  let convergence = 0
  let illegalDecisions = 0
  let executionFailures = 0
  let reason: string | undefined
  let lastTurn = state.turn
  let actionsThisTurn = 0
  const processingMs: Record<AiDifficulty, number> = { aprendiz: 0, guardiao: 0, arconte: 0, soberano: 0 }

  while (!state.outcome && state.exhausted === null) {
    if (state.turn > BENCHMARK_LIMITS.turns) { reason = 'turn-limit'; break }
    if (actions >= BENCHMARK_LIMITS.actionsPerGame) { reason = 'game-action-limit'; break }
    if (state.turn !== lastTurn) { lastTurn = state.turn; actionsThisTurn = 0 }
    if (actionsThisTurn >= BENCHMARK_LIMITS.actionsPerTurn) { reason = 'turn-action-limit'; break }

    const owner = state.pendingAbility?.owner ?? state.pendingResolution?.owner ?? state.active
    const input = createAiInput(state, owner)
    if (!input.legalActions.length) { reason = 'no-legal-action'; break }
    const start = performance.now()
    const decision = chooseAiAction(input, { difficulty: seats[owner], random: aiRandom[owner] })
    processingMs[seats[owner]] += performance.now() - start
    if (!decision || !input.legalActions.some(action => actionKey(action) === actionKey(decision.action))) {
      illegalDecisions++
      reason = 'illegal-decision'
      break
    }
    const result = execute(state, decision.action)
    if (!result.ok) { executionFailures++; reason = 'execution-failure: ' + result.error; break }
    if (decision.action.type === 'converge') convergence++
    state = result.state
    actions++
    actionsThisTurn++
  }

  const outcome = reason ? 'interrupted' : state.outcome?.kind ?? (state.exhausted !== null ? 'Esgotamento' : 'interrupted')
  const winner = state.outcome && 'winner' in state.outcome ? seats[state.outcome.winner] : null
  return { pair, index, seed, seats, first, winner, outcome, reason, turns: state.turn,
    actions, convergence, illegalDecisions, executionFailures, processingMs }
}

export function runAiBenchmark(): BenchmarkGame[] {
  return BENCHMARK_PAIRS.flatMap((pair, pairIndex) => Array.from({ length: 10 }, (_, index) =>
    runAiBenchmarkGame(pair, pairIndex, index)))
}
