import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { experimentalDecks } from '../src/cards/alpha'
import { DuelSetup } from '../src/components/decks/DuelSetup'
import { initialDecks } from '../src/decks/presets'
import { createAiInput, createAiRandom, createGame } from '../src/engine'
import { chooseAiAction } from '../src/engine/ai-decision'
import { AiTurnController } from '../src/engine/ai-turn-controller'
import { AI_DIFFICULTY_OPTIONS } from '../src/engine/ai-difficulty'
import type { AiDifficulty } from '../src/engine/ai-difficulty'
import type { GameState } from '../src/types/game'

const card = (id: string, definitionId: string) => ({ id, definitionId })
const fresh = () => createGame(experimentalDecks, () => 0)
afterEach(() => vi.useRealTimers())

function prepare(state: GameState, phase: GameState['phase']): void {
  state.active = 0
  state.turn = 2
  state.phase = phase
  state.players[0].essence = 10
  state.players[0].capacity = 10
  state.players[0].resonance = 10
}

function difficultyInput(): ReturnType<typeof createAiInput> {
  const state = fresh()
  prepare(state, 'Preparação')
  state.players[0].hand = [card('tharok', 'alpha-001'), card('vornek', 'alpha-004')]
  return createAiInput(state, 0)
}

describe('Perfis de dificuldade da IA', () => {
  it('expõe os quatro perfis, seleciona Guardião por padrão e oculta a opção no modo local', () => {
    expect(AI_DIFFICULTY_OPTIONS.map(option => option.label)).toEqual([
      'Aprendiz — Fácil',
      'Guardião — Normal',
      'Arconte — Difícil',
      'Soberano — Especialista',
    ])

    const decks = initialDecks()
    const aiSetup = renderToStaticMarkup(
      <DuelSetup decks={decks} mode="ai" onStart={() => {}}/>,
    )
    expect(aiSetup).toContain('Dificuldade do adversário')
    expect(aiSetup).toContain('checked="" value="guardiao"')
    expect(aiSetup).toContain('Pondera melhor ameaças')

    const localSetup = renderToStaticMarkup(
      <DuelSetup decks={decks} mode="local" onStart={() => {}}/>,
    )
    expect(localSetup).not.toContain('Dificuldade do adversário')
    expect(localSetup).not.toContain('Aprendiz — Fácil')
  })

  it('mantém Guardião idêntico ao baseline e limita a escolha subótima do Aprendiz a ações legais próximas', () => {
    const input = difficultyInput()
    const baseline = chooseAiAction(input)!
    expect(chooseAiAction(input, { difficulty: 'guardiao' })).toEqual(baseline)

    let randomCalls = 0
    const apprentice = chooseAiAction(input, {
      difficulty: 'aprendiz',
      random: () => { randomCalls++; return 0.999 },
    })!
    expect(randomCalls).toBe(1)
    expect(input.legalActions).toContainEqual(apprentice.action)
    expect(apprentice.action.type).toBe('summon')
    expect(apprentice.score).toBeLessThan(baseline.score)
    expect(apprentice.alternatives).toContainEqual(expect.objectContaining({ action: apprentice.action }))
  })

  it('distingue o Guardião dos níveis avançados na eficiência de Essência', () => {
    const state = fresh()
    prepare(state, 'Preparação')
    state.players[0].essence = 3
    state.players[0].core = 5000
    state.players[1].core = 3000
    state.players[0].hand = [card('tharok', 'alpha-001'), card('malzeth', 'alpha-005')]
    const input = createAiInput(state, 0)

    const guardian = chooseAiAction(input, { difficulty: 'guardiao' })!
    const archon = chooseAiAction(input, { difficulty: 'arconte' })!
    const sovereign = chooseAiAction(input, { difficulty: 'soberano' })!
    expect(guardian.action).toMatchObject({ type: 'summon', cardId: 'malzeth' })
    expect(archon.action).toMatchObject({ type: 'summon', cardId: 'tharok' })
    expect(sovereign.action).toMatchObject({ type: 'summon', cardId: 'tharok' })
    for (const decision of [guardian, archon, sovereign]) {
      expect(input.legalActions).toContainEqual(decision.action)
    }
    expect(state.players[0].essence).toBe(3)
  })

  it('preserva ataque direto favorável e prioriza vitória comprovável nos níveis avançados', () => {
    const state = fresh()
    prepare(state, 'Combate')
    state.players[0].creatures[0] = {
      id: 'attacker', definitionId: 'alpha-004', resistance: 400, maxResistance: 400,
      summonedTurn: 1, attacked: false, modifiers: [],
    }
    state.players[1].core = 500
    const input = createAiInput(state, 0)

    for (const difficulty of ['aprendiz', 'guardiao', 'arconte', 'soberano'] as const satisfies readonly AiDifficulty[]) {
      const decision = chooseAiAction(input, { difficulty, random: () => 0.999 })!
      expect(decision.action).toMatchObject({ type: 'attack', target: { type: 'core' } })
      expect(decision.factors.find(factor => factor.key === 'lethal')?.score).toBeGreaterThanOrEqual(10000)
    }
    expect(chooseAiAction(input, { difficulty: 'arconte' })!.score).toBeGreaterThan(
      chooseAiAction(input, { difficulty: 'guardiao' })!.score,
    )
    expect(chooseAiAction(input, { difficulty: 'soberano' })!.score).toBeGreaterThan(
      chooseAiAction(input, { difficulty: 'arconte' })!.score,
    )
    for (const difficulty of AI_DIFFICULTY_OPTIONS.map(option => option.value)) {
      expect(input.legalActions).toContainEqual(chooseAiAction(input, { difficulty })!.action)
    }
  })

  it('aumenta a avaliação de ameaças, habilidades úteis e custo de oportunidade nos perfis altos', () => {
    const state = fresh()
    prepare(state, 'Preparação')
    state.players[0].hand = [card('judgment', 'alpha-012')]
    state.players[1].creatures[0] = {
      id: 'threat', definitionId: 'alpha-001', resistance: 500, maxResistance: 600,
      summonedTurn: 1, attacked: false, modifiers: [],
    }
    const judgmentInput = createAiInput(state, 0)
    const guardianSummon = chooseAiAction(judgmentInput, { difficulty: 'guardiao' })!
      .alternatives.find(result => result.action.type === 'summon')!
    const archonSummon = chooseAiAction(judgmentInput, { difficulty: 'arconte' })!
      .alternatives.find(result => result.action.type === 'summon')!
    expect(archonSummon.factors.find(factor => factor.key === 'ability-value')!.score)
      .toBeGreaterThan(guardianSummon.factors.find(factor => factor.key === 'ability-value')!.score)
    const sovereignSummon = chooseAiAction(judgmentInput, { difficulty: 'soberano' })!
      .alternatives.find(result => result.action.type === 'summon')!
    expect(sovereignSummon.factors.find(factor => factor.key === 'essence-cost')!.score)
      .toBeLessThan(guardianSummon.factors.find(factor => factor.key === 'essence-cost')!.score)

    const combat = fresh()
    prepare(combat, 'Combate')
    combat.players[0].creatures[0] = {
      id: 'attacker', definitionId: 'alpha-004', resistance: 400, maxResistance: 400,
      summonedTurn: 1, attacked: false, modifiers: [],
    }
    combat.players[1].creatures[0] = {
      id: 'threat', definitionId: 'alpha-001', resistance: 400, maxResistance: 600,
      summonedTurn: 1, attacked: false, modifiers: [],
    }
    const combatInput = createAiInput(combat, 0)
    const attack = (difficulty: AiDifficulty) => chooseAiAction(combatInput, { difficulty })!
      .alternatives.find(result =>
        result.action.type === 'attack' && result.action.target.type === 'creature' &&
        result.action.target.id === 'threat')!
    expect(attack('arconte').factors.find(factor => factor.key === 'enemy-destroyed')!.score)
      .toBeGreaterThan(attack('guardiao').factors.find(factor => factor.key === 'enemy-destroyed')!.score)
    expect(attack('soberano').factors.find(factor => factor.key === 'enemy-destroyed')!.score)
      .toBeGreaterThan(attack('arconte').factors.find(factor => factor.key === 'enemy-destroyed')!.score)

    const fusion = fresh()
    prepare(fusion, 'Convergência')
    fusion.players[0].convergence = [card('morvath', 'alpha-026')]
    fusion.players[0].creatures[0] = {
      id: 'material-a', definitionId: 'alpha-002', resistance: 1400, maxResistance: 1400,
      summonedTurn: 1, attacked: false, modifiers: [],
    }
    fusion.players[0].creatures[1] = {
      id: 'material-b', definitionId: 'alpha-005', resistance: 800, maxResistance: 800,
      summonedTurn: 1, attacked: false, modifiers: [],
    }
    const fusionInput = createAiInput(fusion, 0)
    const guardianFusion = chooseAiAction(fusionInput, { difficulty: 'guardiao' })!
      .alternatives.find(result => result.action.type === 'converge')!
    const sovereignFusion = chooseAiAction(fusionInput, { difficulty: 'soberano' })!
      .alternatives.find(result => result.action.type === 'converge')!
    expect(sovereignFusion.factors.find(factor => factor.key === 'material-opportunity-cost')!.score)
      .toBeLessThan(guardianFusion.factors.find(factor => factor.key === 'material-opportunity-cost')!.score)
  })

  it('mantém observações e decisões equivalentes diante de conteúdo oculto diferente em todos os perfis', () => {
    const firstState = fresh()
    const secondState = fresh()
    for (const state of [firstState, secondState]) {
      prepare(state, 'Combate')
      state.players[0].creatures[0] = {
        id: 'attacker', definitionId: 'alpha-004', resistance: 400, maxResistance: 400,
        summonedTurn: 1, attacked: false, modifiers: [],
      }
      state.players[1].support[0] = { ...card('hidden-trap', 'alpha-024'), placedTurn: 1, order: 0 }
    }
    firstState.players[1].hand = [card('enemy-hidden-a', 'alpha-021')]
    secondState.players[1].hand = [card('enemy-hidden-b', 'alpha-025')]
    secondState.players[1].support[0] = { ...card('other-hidden-trap', 'alpha-020'), placedTurn: 2, order: 9 }
    const firstInput = createAiInput(firstState, 0)
    const secondInput = createAiInput(secondState, 0)
    const observationBefore = JSON.stringify(firstInput)

    expect(firstInput).toEqual(secondInput)
    for (const difficulty of AI_DIFFICULTY_OPTIONS.map(option => option.value)) {
      const first = chooseAiAction(firstInput, { difficulty, random: () => 0.4 })
      const second = chooseAiAction(secondInput, { difficulty, random: () => 0.4 })
      expect(first).toEqual(second)
    }
    expect(JSON.stringify(firstInput)).toBe(observationBefore)
    expect(firstInput.observation.players[0].essence).toBe(firstState.players[0].essence)
    expect(firstInput.observation.players[0].core).toBe(firstState.players[0].core)
  })

  it('usa RNG injetável e reproduzível, independente do RNG utilizado para criar o duelo', () => {
    let duelRandomCalls = 0
    const state = createGame(experimentalDecks, () => { duelRandomCalls++; return 0.25 })
    const callsAfterGame = duelRandomCalls
    prepare(state, 'Preparação')
    state.players[0].hand = [card('tharok', 'alpha-001'), card('vornek', 'alpha-004')]
    const input = createAiInput(state, 0)

    const first = chooseAiAction(input, { difficulty: 'aprendiz', random: createAiRandom(321) })
    const second = chooseAiAction(input, { difficulty: 'aprendiz', random: createAiRandom(321) })
    expect(first).toEqual(second)
    expect(duelRandomCalls).toBe(callsAfterGame)
    expect(createAiRandom(0)()).toBe(createAiRandom(0)())
  })

  it('transmite a dificuldade e o RNG independentes ao controlador, sem aleatorizar escolhas obrigatórias', () => {
    vi.useFakeTimers()
    const state = fresh()
    prepare(state, 'Preparação')
    state.players[0].hand = [card('tharok', 'alpha-001'), card('vornek', 'alpha-004')]
    const input = createAiInput(state, 0)
    const expected = chooseAiAction(input, { difficulty: 'aprendiz', random: () => 0.999 })!.action
    const commands: typeof expected[] = []
    const controller = new AiTurnController({
      playerId: 0,
      getState: () => state,
      isBlocked: () => false,
      difficulty: 'aprendiz',
      random: () => 0.999,
      delayMs: 650,
      dispatch: (_current, command) => { commands.push(command); return 'applied' },
    })

    controller.kick()
    vi.advanceTimersByTime(650)
    expect(commands).toEqual([expected])
    controller.cancel()

    const pending = fresh()
    pending.pendingDraw = card('drawn', 'alpha-001')
    pending.players[0].hand = [card('discard', 'alpha-004')]
    const pendingInput = createAiInput(pending, 0)
    let randomCalls = 0
    const resolution = chooseAiAction(pendingInput, {
      difficulty: 'aprendiz',
      random: () => { randomCalls++; return 0.999 },
    })!
    expect(resolution.action).toEqual({ type: 'discard', cardId: 'discard' })
    expect(randomCalls).toBe(0)
  })
})
