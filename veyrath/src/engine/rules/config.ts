import type { Phase } from '../../types/game'
export const RULES = Object.freeze({
  core: 5000, deckSize: 35, copies: 3, initialHand: 5, handLimit: 8,
  maxEssence: 10, initialResonance: 0, minResonance: 0, maxResonance: 10, creatures: 5, support: 3, convergence: 10,
})
export const PHASES: readonly Phase[] = ['Renovação', 'Compra', 'Preparação', 'Convergência', 'Combate', 'Encerramento']

