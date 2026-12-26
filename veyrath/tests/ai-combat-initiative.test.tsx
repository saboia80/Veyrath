import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { experimentalDecks } from '../src/cards/alpha'
import { createAiInput, createGame, drawInitiative } from '../src/engine'
import { chooseAiAction } from '../src/engine/ai-decision'
import { InitiativeCeremony } from '../src/components/decks/InitiativeCeremony'
import { DEFAULT_VISUAL_SETTINGS } from '../src/visual/settings'
import type { GameState } from '../src/types/game'

const instance = (id: string, definitionId: string) => ({ id, definitionId })

function combatState(): GameState {
  const state = createGame(experimentalDecks, () => 0)
  state.active = 1
  state.turn = 2
  state.phase = 'Combate'
  state.players[1].creatures[0] = {
    id: 'ai-attacker', definitionId: 'alpha-004', resistance: 400, maxResistance: 400,
    summonedTurn: 1, attacked: false, modifiers: [],
  }
  state.players[0].support[0] = { ...instance('unknown-trap', 'alpha-024'), placedTurn: 1, order: 0 }
  return state
}

describe('Inteligência de combate e iniciativa', () => {
  it('prefere ataque direto positivo mesmo com risco estimado de armadilha oculta', () => {
    const input = createAiInput(combatState(), 1)
    const decision = chooseAiAction(input)!
    const directAttack = decision.alternatives.find(option =>
      option.action.type === 'attack' && option.action.target.type === 'core')!
    const advance = decision.alternatives.find(option => option.action.type === 'advance')!

    expect(directAttack.score).toBe(10.8)
    expect(advance.score).toBe(10.799)
    expect(decision.action).toEqual({ type: 'attack', attackerId: 'ai-attacker', target: { type: 'core' } })
    expect(directAttack.factors.some(factor => factor.confidence === 'uncertain')).toBe(true)
    expect(JSON.stringify(input.observation)).not.toContain('unknown-trap')
  })

  it('preserva o avanço quando ataques diretos são desfavoráveis e prioriza vitória imediata', () => {
    const risky = combatState()
    risky.players[0].support[1] = { ...instance('second-hidden-trap', 'alpha-021'), placedTurn: 1, order: 1 }
    const riskyDecision = chooseAiAction(createAiInput(risky, 1))!
    expect(riskyDecision.action).toEqual({ type: 'advance' })
    expect(riskyDecision.alternatives.find(option =>
      option.action.type === 'attack' && option.action.target.type === 'core')!.score).toBeLessThan(0)

    const lethal = combatState()
    lethal.players[0].support.fill(null)
    lethal.players[0].core = 400
    const lethalDecision = chooseAiAction(createAiInput(lethal, 1))!
    expect(lethalDecision.action).toMatchObject({ type: 'attack', target: { type: 'core' } })
    expect(lethalDecision.factors.find(factor => factor.key === 'lethal')?.score).toBe(10000)
  })

  it('mantém as restrições reais de ataque no primeiro turno e não revela armadilhas', () => {
    const state = combatState()
    state.turn = 1
    const input = createAiInput(state, 1)
    expect(input.legalActions.some(action => action.type === 'attack')).toBe(false)
    expect(chooseAiAction(input)?.action).toEqual({ type: 'advance' })
    expect(JSON.stringify(input.observation)).not.toContain('unknown-trap')
  })

  it('sorteia um número por jogador, identifica ambos os vencedores e exige novo sorteio no empate', () => {
    expect(drawInitiative(() => 0.99)).toEqual({ rolls: [100, 100], startingPlayer: null })

    let values = [0.99, 0]
    const playerOne = drawInitiative(() => values.shift()!)
    expect(playerOne).toEqual({ rolls: [100, 1], startingPlayer: 0 })
    values = [0, 0.99]
    const playerTwo = drawInitiative(() => values.shift()!)
    expect(playerTwo).toEqual({ rolls: [1, 100], startingPlayer: 1 })

    values = [0.39, 0.39, 0.12, 0.88]
    let calls = 0
    const random = () => { calls++; return values.shift()! }
    const tie = drawInitiative(random)
    expect(tie).toEqual({ rolls: [40, 40], startingPlayer: null })
    const tiebreak = drawInitiative(random)
    expect(tiebreak).toEqual({ rolls: [13, 89], startingPlayer: 1 })
    expect(calls).toBe(4)
  })

  it('usa o resultado sorteado sem um segundo sorteio oculto e preserva o sorteio legado', () => {
    const values = [0.99, 0.01]
    let calls = 0
    const random = () => { calls++; return values.shift() ?? 0.5 }
    const draw = drawInitiative(random)
    const rollCalls = calls
    const game = createGame(experimentalDecks, random, undefined, draw.startingPlayer!)
    const expectedShuffleCalls = experimentalDecks.reduce((sum, deck) => sum + deck.length - 1, 0)

    expect(draw.startingPlayer).toBe(0)
    expect(game.first).toBe(0)
    expect(calls).toBe(rollCalls + expectedShuffleCalls)
    expect(createGame(experimentalDecks, () => 0.9).first).toBe(1)
  })

  it('aguarda confirmação antes do duelo e preserva a apresentação para os dois modos', () => {
    const ai = renderToStaticMarkup(<InitiativeCeremony mode="ai" settings={DEFAULT_VISUAL_SETTINGS} random={() => 0.9} onStart={() => {}} onExit={() => {}}/>)
    expect(ai).toContain('Jogador 1 · Você')
    expect(ai).toContain('Jogador 2 · IA')
    expect(ai).toContain('Realizar sorteio')
    expect(ai).not.toContain('Iniciar duelo')
    expect(ai).not.toContain('Adversário pensando...')

    const local = renderToStaticMarkup(<InitiativeCeremony mode="local" settings={DEFAULT_VISUAL_SETTINGS} random={() => 0.9} onStart={() => {}} onExit={() => {}}/>)
    expect(local).toContain('Jogador 1')
    expect(local).toContain('Jogador 2')
    expect(local).not.toContain(' · IA')
    expect(local).toMatch(/<video[^>]*\bloop=""[^>]*\bmuted=""/)
    expect(local).toContain('initiative-background.mp4')
  })
})
