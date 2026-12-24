import type { GameState, PlayerId } from '../../types/game'
export function other(id: PlayerId): PlayerId { return id === 0 ? 1 : 0 }
export function resolveOutcome(state: GameState): void {
  if (state.outcome) return
  const [a, b] = state.players
  if (a.core <= 0 && b.core <= 0) state.outcome = { kind: 'Empate' }
  else if (a.core <= 0) state.outcome = { kind: 'Dominação', winner: 1 }
  else if (b.core <= 0) state.outcome = { kind: 'Dominação', winner: 0 }
  else if (state.exhausted !== null) state.outcome = { kind: 'Esgotamento', winner: other(state.exhausted) }
}


