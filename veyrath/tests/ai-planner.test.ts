import { describe, expect, it } from 'vitest'
import { experimentalDecks } from '../src/cards/alpha'
import { createAiInput, createGame } from '../src/engine'
import { chooseAiAction } from '../src/engine/ai-decision'
import { AI_PLAN_LIMITS, observedSpellCost, planStrategicActions } from '../src/engine/ai-planner'
import { catalog } from '../src/cards/alpha'
import type { CardInstance, Creature, GameState } from '../src/types/game'

const card = (id: string, definitionId: string): CardInstance => ({ id, definitionId })
const creature = (id: string, definitionId: string, resistance: number): Creature => ({
  id, definitionId, resistance, maxResistance: resistance, summonedTurn: 1, attacked: false, modifiers: [],
})
function state(phase: GameState['phase']): GameState {
  const game = createGame(experimentalDecks, () => 0)
  game.active = 0
  game.turn = 2
  game.phase = phase
  game.players[0].essence = 10
  game.players[0].capacity = 10
  game.players[0].resonance = 10
  game.players[0].hand = []
  return game
}
function decide(game: GameState, difficulty: 'aprendiz' | 'guardiao' | 'arconte' | 'soberano' = 'soberano') {
  const input = createAiInput(game, 0)
  const decision = chooseAiAction(input, { difficulty })
  if (decision) expect(input.legalActions).toContainEqual(decision.action)
  return decision
}

describe('planejamento estratégico limitado', () => {
  it('mantém Aprendiz e Guardião sem fatores de planejamento', () => {
    const game = state('Preparação')
    game.players[0].hand = [card('buff', 'alpha-018')]
    game.players[0].creatures[0] = creature('ally', 'alpha-005', 800)
    for (const difficulty of ['aprendiz', 'guardiao'] as const) {
      expect(decide(game, difficulty)?.factors.some(factor => factor.key === 'short-plan')).toBe(false)
    }
  })

  it('projeta Sobrecarga Neural antes do combate a partir de dados visíveis', () => {
    const game = state('Preparação')
    game.players[0].hand = [card('buff', 'alpha-018')]
    game.players[0].creatures[0] = creature('ally', 'alpha-014', 1000)
    game.players[1].creatures[0] = creature('enemy', 'alpha-005', 800)
    const decision = decide(game, 'soberano')
    expect(decision?.action).toEqual({ type: 'cast', cardId: 'buff', targetId: 'ally' })
    expect(decision?.factors.find(factor => factor.key === 'short-plan')?.explanation).toContain('attack')
  })

  it('busca a ordem de ataques que abre o Núcleo e reavalia após mudança real', () => {
    const game = state('Combate')
    game.players[0].creatures[0] = creature('small', 'alpha-001', 600)
    game.players[0].creatures[1] = creature('big', 'alpha-003', 2600)
    game.players[1].creatures[0] = creature('guard', 'alpha-001', 300)
    game.players[1].core = 500
    const first = decide(game, 'soberano')
    expect(first?.action).toEqual({ type: 'attack', attackerId: 'big', target: { type: 'creature', id: 'guard' } })
    game.players[1].creatures[0] = null
    const second = decide(game, 'soberano')
    expect(second?.action).toEqual({ type: 'attack', attackerId: 'big', target: { type: 'core' } })
  })

  it('elimina a ameaça maior quando a troca é segura', () => {
    const game = state('Combate')
    game.players[0].creatures[0] = creature('attacker', 'alpha-006', 2000)
    game.players[1].creatures[0] = creature('small', 'alpha-001', 600)
    game.players[1].creatures[1] = creature('threat', 'alpha-003', 2600)
    expect(decide(game, 'soberano')?.action).toEqual({ type: 'attack', attackerId: 'attacker',
      target: { type: 'creature', id: 'threat' } })
  })

  it('considera a perda da própria criatura em uma troca destrutiva', () => {
    const game = state('Combate')
    game.players[0].creatures[0] = creature('important', 'alpha-003', 2600)
    game.players[1].creatures[0] = creature('small', 'alpha-001', 600)
    game.players[1].creatures[1] = creature('danger', 'alpha-006', 2000)
    const decision = decide(game, 'soberano')
    const risky = decision?.alternatives.find(candidate => candidate.action.type === 'attack' &&
      candidate.action.target.type === 'creature' && candidate.action.target.id === 'danger')
    expect(risky?.factors.some(factor => factor.key === 'own-creature-loss')).toBe(true)
    expect(decision?.action).toEqual({ type: 'attack', attackerId: 'important',
      target: { type: 'creature', id: 'small' } })
  })

  it('não altera escolha por identidade de armadilha oculta', () => {
    const game = state('Combate')
    game.players[0].creatures[0] = creature('big', 'alpha-003', 2600)
    game.players[1].creatures[0] = creature('guard', 'alpha-001', 600)
    game.players[1].support[0] = { ...card('hidden', 'alpha-021'), placedTurn: 1, order: 0 }
    const first = decide(game)?.action
    game.players[1].support[0] = { ...card('hidden2', 'alpha-024'), placedTurn: 1, order: 0 }
    expect(decide(game)?.action).toEqual(first)
  })

  it('prepara materiais compatíveis sem tratar Convergência como sacrifício', () => {
    const game = state('Preparação')
    game.players[0].hand = [card('primordial', 'alpha-002')]
    game.players[0].creatures[0] = creature('abyssal', 'alpha-005', 100)
    game.players[1].creatures[0] = creature('threat', 'alpha-003', 2600)
    game.players[0].convergence = [card('fusion', 'alpha-026')]
    const decision = decide(game, 'soberano')
    expect(decision?.action.type).toBe('summon')
  })

  it('considera Convergência vantajosa com materiais já enfraquecidos', () => {
    const game = state('Convergência')
    game.players[0].creatures[0] = creature('primordial', 'alpha-002', 100)
    game.players[0].creatures[1] = creature('technology', 'alpha-008', 100)
    game.players[1].creatures[0] = creature('threat', 'alpha-003', 2600)
    game.players[0].convergence = [card('fusion', 'alpha-027')]
    expect(decide(game, 'soberano')?.action.type).toBe('converge')
  })

  it('recusa Convergência cara quando os materiais atuais são melhores', () => {
    const game = state('Convergência')
    game.players[0].creatures[0] = creature('dragon', 'alpha-003', 2600)
    game.players[0].creatures[1] = creature('demon', 'alpha-006', 2000)
    game.players[0].convergence = [card('fusion', 'alpha-026')]
    expect(decide(game, 'soberano')?.action).toEqual({ type: 'advance' })
  })

  it('não planeja durante descarte obrigatório e devolve null sem ações', () => {
    const game = state('Preparação')
    game.pendingDraw = card('drawn', 'alpha-001')
    game.players[0].hand = [card('discard', 'alpha-007')]
    const decision = decide(game)
    expect(decision?.action).toEqual({ type: 'discard', cardId: 'discard' })
    expect(decision?.factors.some(factor => factor.key === 'short-plan')).toBe(false)
    game.outcome = { kind: 'Empate' }
    expect(decide(game)).toBeNull()
  })

  it('usa o custo efetivo público e evita gastar Essência em buff sem ataque disponível', () => {
    const game = state('Preparação')
    game.players[0].hand = [card('buff', 'alpha-018')]
    game.players[0].creatures[0] = { ...creature('ally', 'alpha-014', 1000), attacked: true }
    const spell = catalog['alpha-018']
    expect(spell.kind).toBe('spell')
    if (spell.kind !== 'spell') return
    game.dimension = { ...card('dimension', 'alpha-020'), owner: 1 }
    expect(observedSpellCost(createAiInput(game, 0), spell)).toBe(1)
    game.players[0].spellsActivated = 1
    expect(observedSpellCost(createAiInput(game, 0), spell)).toBe(2)
    expect(decide(game, 'soberano')?.action).toEqual({ type: 'advance' })
  })

  it('limita as projeções com vários atacantes e nunca devolve ação projetada como ação real', () => {
    const game = state('Combate')
    for (let slot = 0; slot < 5; slot++) {
      game.players[0].creatures[slot] = creature(`ally-${slot}`, 'alpha-001', 600)
      game.players[1].creatures[slot] = creature(`enemy-${slot}`, 'alpha-004', 400)
    }
    const input = createAiInput(game, 0)
    const alternatives = chooseAiAction(input, { difficulty: 'guardiao' })!.alternatives
    let evaluated = 0
    const result = planStrategicActions(input, alternatives, (_, action) => {
      evaluated++
      return { action, score: 1, factors: [] }
    }, 3)
    expect(evaluated).toBeLessThan(1500)
    expect(input.legalActions).toContainEqual(result?.action)
  })

  it('expõe limites explícitos de candidatos e profundidade', () => {
    expect(AI_PLAN_LIMITS).toEqual({ roots: 12, branches: 6, phaseSkips: 2 })
  })
})
