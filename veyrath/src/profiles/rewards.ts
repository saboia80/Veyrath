import type { Outcome } from '../types/game'
import type { DuelMode } from '../types/duel'

export function duelEssence(mode: DuelMode, outcome: Outcome): number {
  if (outcome.kind === 'Empate') return 0
  return mode === 'ai' ? (outcome.winner === 0 ? 100 : 50) : (outcome.winner === 0 ? 125 : 62)
}
