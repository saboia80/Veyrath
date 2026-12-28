import { describe, expect, it } from 'vitest'
import { createGame, execute } from '../src/engine'
import { currentAttack } from '../src/engine/effects/creatures'
import type { Creature, GameState } from '../src/types/game'

function unit(id: string, definitionId: string, resistance: number): Creature {
  return {id, definitionId, resistance, maxResistance: resistance, summonedTurn: 0, attacked: false, modifiers: []}
}
function apply(game: GameState, action: Parameters<typeof execute>[1]): GameState {
  const result = execute(game, action)
  if (!result.ok) throw new Error(result.error)
  return result.state
}
function setup(): GameState {
  const game = createGame(undefined, () => 0.5, undefined, 0)
  game.turn = 3; game.phase = 'Preparação'; game.players[0].essence = 10; game.players[0].capacity = 10
  return game
}
describe('novas criaturas', () => {
  it('Broto escolhe outra aliada e recupera resistência', () => {
    let game = setup(); const ally = unit('ally', 'alpha-001', 600); ally.resistance = 200
    game.players[0].creatures[0] = ally; game.players[0].hand.push({id:'broto',definitionId:'art-001'})
    game = apply(game,{type:'summon',cardId:'broto'})
    expect(game.pendingAbility?.sourceId).toBe('broto')
    game = apply(game,{type:'chooseAbilityTarget',targetId:'ally'})
    expect(game.players[0].creatures[0]?.resistance).toBe(400)
  })
  it('Besta ganha ATQ permanente ao destruir inimiga em combate', () => {
    let game = setup(); game.phase = 'Combate'
    game.players[0].creatures[0] = unit('beast','art-002',2000)
    game.players[1].creatures[0] = unit('enemy','alpha-004',400)
    game = apply(game,{type:'attack',attackerId:'beast',target:{type:'creature',id:'enemy'}})
    expect(currentAttack(game.players[0].creatures[0]!)).toBe(2700)
  })
  it('Acólita consome Ressonância e fortalece outra aliada', () => {
    let game = setup(); game.players[0].resonance = 1
    game.players[0].creatures[0] = unit('acolyte','art-003',900)
    game.players[0].creatures[1] = unit('ally','alpha-001',600)
    game = apply(game,{type:'activateAbility',sourceId:'acolyte',targetId:'ally'})
    expect(game.players[0].resonance).toBe(0)
    expect(currentAttack(game.players[0].creatures[1]!)).toBe(700)
  })
})

