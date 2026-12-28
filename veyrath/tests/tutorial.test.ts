import { describe, expect, it } from 'vitest'
import { createGame, execute } from '../src/engine'

describe('cenário do duelo guiado', () => {
  it('é reproduzível e permite avançar e invocar pelas regras reais', () => {
    let game = createGame(undefined, () => 0.999, undefined, 0)
    expect(game.players[0].hand.map(card => card.definitionId)).toEqual(createGame(undefined, () => 0.999, undefined, 0).players[0].hand.map(card => card.definitionId))
    for (let i = 0; i < 2; i++) {
      const next = execute(game, { type: 'advance' })
      expect(next.ok).toBe(true)
      if (!next.ok) throw new Error(next.error)
      game = next.state
    }
    expect(game.phase).toBe('Preparação')
    const card = game.players[0].hand.find(item => item.definitionId === 'alpha-001')!
    const summoned = execute(game, { type: 'summon', cardId: card.id })
    expect(summoned.ok).toBe(true)
    if (!summoned.ok) throw new Error(summoned.error)
    expect(summoned.state.players[0].creatures.some(Boolean)).toBe(true)
  })
})
