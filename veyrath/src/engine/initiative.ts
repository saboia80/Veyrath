import type { PlayerId } from '../types/game'

export interface InitiativeDraw {
  readonly rolls: readonly [number, number]
  readonly startingPlayer: PlayerId | null
}

function roll(random: () => number): number {
  const value = random()
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError('A iniciativa exige um RNG que retorne valores no intervalo [0, 1).')
  }
  return Math.floor(value * 100) + 1
}

export function drawInitiative(random: () => number): InitiativeDraw {
  const first = roll(random)
  const second = roll(random)
  return {
    rolls: [first, second],
    startingPlayer: first === second ? null : first > second ? 0 : 1,
  }
}
