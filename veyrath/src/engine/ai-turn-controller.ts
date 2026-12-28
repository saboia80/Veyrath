import { createAiInput } from './ai'
import { chooseAiAction } from './ai-decision'
import type { AiDecision } from './ai-decision'
import type { AiDifficulty } from './ai-difficulty'
import type { AiInput } from './ai'
import type { Command, GameState, PlayerId } from '../types/game'

export const AI_ACTION_DELAY_MS = 650
export const AI_MAX_ACTIONS_PER_TURN = 80
export const AI_MAX_CONSECUTIVE_FAILURES = 3

export type AiTurnStatus = 'idle' | 'waiting' | 'thinking' | 'stalled'
export type AiDispatchResult = 'applied' | 'rejected' | 'stale'
export type AiChooser = (input: AiInput) => AiDecision | null

export interface AiTurnControllerOptions {
  readonly playerId: PlayerId
  readonly getState: () => GameState
  readonly isBlocked: () => boolean
  readonly dispatch: (state: GameState, command: Command) => AiDispatchResult
  readonly difficulty?: AiDifficulty
  readonly random?: () => number
  readonly choose?: AiChooser
  readonly delayMs?: number
  readonly maxActionsPerTurn?: number
  readonly maxFailures?: number
  readonly onStatus?: (status: AiTurnStatus) => void
  readonly onError?: (message: string) => void
}

export function pendingChoiceOwner(state: GameState): PlayerId | undefined {
  if (state.pendingAbility) return state.pendingAbility.owner
  if (state.pendingDraw || state.pendingResolution) return state.pendingResolution?.owner ?? state.active
  return undefined
}

export function isAiTurn(state: GameState, playerId: PlayerId): boolean {
  if (state.outcome || state.exhausted !== null) return false
  return (pendingChoiceOwner(state) ?? state.active) === playerId
}

function actionKey(command: Command): string {
  return JSON.stringify(command)
}

function boundedInteger(value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.max(min, Math.min(max, Math.floor(value)))
}

export class AiTurnController {
  private readonly choose: AiChooser
  private readonly delayMs: number
  private readonly maxActionsPerTurn: number
  private readonly maxFailures: number
  private timer?: ReturnType<typeof setTimeout>
  private generation = 0
  private executing = false
  private turnKey = ''
  private actionsThisTurn = 0
  private failureState?: GameState
  private readonly failedActions = new Set<string>()
  private consecutiveFailures = 0
  private stalledState?: GameState
  private status: AiTurnStatus = 'idle'
  private readonly options: AiTurnControllerOptions

  constructor(options: AiTurnControllerOptions) {
    this.options = options
    this.choose = options.choose ?? (input => chooseAiAction(input, {
      difficulty: options.difficulty,
      random: options.random,
    }))
    this.delayMs = boundedInteger(options.delayMs, AI_ACTION_DELAY_MS, 500, 900)
    this.maxActionsPerTurn = boundedInteger(options.maxActionsPerTurn, AI_MAX_ACTIONS_PER_TURN, 1, AI_MAX_ACTIONS_PER_TURN)
    this.maxFailures = boundedInteger(options.maxFailures, AI_MAX_CONSECUTIVE_FAILURES, 1, AI_MAX_CONSECUTIVE_FAILURES)
  }

  kick(): void {
    if (this.timer || this.executing) return
    const state = this.options.getState()
    if (!isAiTurn(state, this.options.playerId)) {
      this.publish('idle')
      return
    }

    const turnKey = `${state.active}:${state.turn}`
    if (turnKey !== this.turnKey) {
      this.turnKey = turnKey
      this.actionsThisTurn = 0
      this.clearFailures()
    } else if (this.failureState && this.failureState !== state) {
      this.clearFailures()
    }
    if (this.stalledState && this.stalledState !== state) this.stalledState = undefined
    if (this.stalledState === state) return
    if (this.options.isBlocked()) {
      this.publish('waiting')
      return
    }
    if (this.actionsThisTurn >= this.maxActionsPerTurn) {
      this.stop(state, `A IA atingiu o limite defensivo de ${this.maxActionsPerTurn} ações neste turno.`)
      return
    }

    const input = createAiInput(state, this.options.playerId)
    const failed = this.failureState === state ? this.failedActions : undefined
    const legalActions = input.legalActions.filter(action => !failed?.has(actionKey(action)))
    if (legalActions.length === 0) {
      this.stop(state, input.legalActions.length
        ? 'A IA não encontrou progresso após as ações rejeitadas.'
        : 'A IA não possui uma resposta legal para o estado atual.')
      return
    }

    const decision = this.choose({ ...input, legalActions })
    if (!decision) {
      this.stop(state, 'A estratégia não retornou uma decisão apesar de haver ações legais.')
      return
    }
    const chosenKey = actionKey(decision.action)
    if (!legalActions.some(action => actionKey(action) === chosenKey)) {
      this.stop(state, 'A estratégia retornou uma ação fora do conjunto legal.')
      return
    }

    this.publish('thinking')
    const generation = this.generation
    this.timer = setTimeout(() => {
      this.timer = undefined
      if (generation !== this.generation) return
      const current = this.options.getState()
      if (current !== state) {
        this.kick()
        return
      }
      if (!isAiTurn(current, this.options.playerId)) {
        this.publish('idle')
        return
      }
      if (this.options.isBlocked()) {
        this.publish('waiting')
        return
      }

      this.executing = true
      let result: AiDispatchResult
      try {
        result = this.options.dispatch(current, decision.action)
      } finally {
        this.executing = false
      }
      if (result === 'applied') {
        this.actionsThisTurn++
        this.clearFailures()
        return
      }
      if (result === 'stale' || this.options.getState() !== current) {
        this.kick()
        return
      }

      if (this.failureState !== current) {
        this.failureState = current
        this.failedActions.clear()
        this.consecutiveFailures = 0
      }
      this.failedActions.add(chosenKey)
      this.consecutiveFailures++
      this.options.onError?.(`A ação ${decision.action.type} da IA foi rejeitada; o estado será reavaliado.`)
      if (this.consecutiveFailures >= this.maxFailures) {
        this.stop(current, `A IA parou após ${this.consecutiveFailures} ações rejeitadas consecutivamente.`)
        return
      }
      this.kick()
    }, this.delayMs)
  }

  cancel(): void {
    this.generation++
    if (this.timer) clearTimeout(this.timer)
    this.timer = undefined
    this.executing = false
    this.status = 'idle'
  }

  reset(): void {
    this.cancel()
    this.turnKey = ''
    this.actionsThisTurn = 0
    this.clearFailures()
    this.stalledState = undefined
    this.publish('idle')
  }

  private clearFailures(): void {
    this.failureState = undefined
    this.failedActions.clear()
    this.consecutiveFailures = 0
  }

  private stop(state: GameState, message: string): void {
    this.stalledState = state
    this.options.onError?.(message)
    this.publish('stalled')
  }

  private publish(status: AiTurnStatus): void {
    if (this.status === status) return
    this.status = status
    this.options.onStatus?.(status)
  }
}
