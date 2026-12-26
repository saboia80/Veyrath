import { describe, expect, it } from 'vitest'
import { experimentalDecks } from '../src/cards/alpha'
import { createAiInput, createGame, enumerateLegalActions } from '../src/engine'
import { chooseAiAction } from '../src/engine/ai-decision'
import type { AiInput, LegalAction } from '../src/engine/ai'
import type { CardInstance, Creature, GameState } from '../src/types/game'

const card = (id: string, definitionId: string): CardInstance => ({ id, definitionId })
const fresh = () => createGame(experimentalDecks, () => 0)

function creature(id: string, definitionId: string, resistance = 1000, maxResistance = resistance, summonedTurn = 1): Creature {
  return { id, definitionId, resistance, maxResistance, summonedTurn, attacked: false, modifiers: [] }
}

function prepare(state: GameState, phase: GameState['phase'], turn = 2): void {
  state.active = 0
  state.phase = phase
  state.turn = turn
  state.players[0].essence = 10
  state.players[0].capacity = 10
  state.players[0].resonance = 10
}

function actionFor(input: AiInput, predicate: (action: LegalAction) => boolean) {
  const decision = chooseAiAction(input)
  expect(decision).not.toBeNull()
  return decision!.alternatives.find(result => predicate(result.action))
}

function inputFor(state: GameState): AiInput {
  return createAiInput(state, 0)
}

describe('Utility AI determinística', () => {
  it('retorna ausência de decisão sem ações e escolhe somente entre opções legais', () => {
    const state = fresh()
    state.outcome = { kind: 'Empate' }
    expect(chooseAiAction(inputFor(state))).toBeNull()

    state.outcome = null
    prepare(state, 'Preparação')
    state.players[0].hand = [card('tharok', 'alpha-001')]
    const input = inputFor(state)
    const decision = chooseAiAction(input)!
    expect(input.legalActions).toContainEqual(decision.action)
  })

  it('prioriza vitória imediata e reduz a confiança diante de armadilha oculta', () => {
    const state = fresh()
    prepare(state, 'Combate')
    state.players[0].creatures[0] = creature('finisher', 'alpha-003')
    state.players[1].core = 400

    const clearInput = inputFor(state)
    const clearDecision = chooseAiAction(clearInput)!
    expect(clearDecision.action).toEqual({ type: 'attack', attackerId: 'finisher', target: { type: 'core' } })
    expect(clearDecision.factors.find(factor => factor.key === 'lethal')?.score).toBe(10000)

    state.players[1].support[0] = { ...card('unknown', 'alpha-024'), placedTurn: 1, order: 0 }
    const hiddenInput = inputFor(state)
    expect(hiddenInput.legalActions).toContainEqual({ type: 'attack', attackerId: 'finisher', target: { type: 'core' } })
    const hiddenDecision = chooseAiAction(hiddenInput)!
    expect(hiddenDecision.action).toEqual({ type: 'attack', attackerId: 'finisher', target: { type: 'core' } })
    expect(hiddenDecision.factors.find(factor => factor.key === 'lethal')?.score).toBeLessThan(10000)
    expect(hiddenDecision.factors.some(factor => factor.confidence === 'uncertain')).toBe(true)
  })

  it('estima afinidade, proteções públicas, escudos e Ruptura', () => {
    const state = fresh()
    prepare(state, 'Combate')
    state.players[0].creatures[0] = creature('attacker', 'alpha-003')
    state.players[1].creatures[0] = creature('protected', 'alpha-007', 1000)
    state.players[1].creatures[0]!.modifiers = [
      { kind: 'shield', amount: 300, expiresTurn: null, negative: false, removable: true },
    ]
    state.players[1].creatures[1] = creature('seraphys', 'alpha-011')
    state.players[1].creatures[2] = creature('elytron', 'alpha-033')

    const input = inputFor(state)
    const evaluation = actionFor(input, action =>
      action.type === 'attack' && action.target.type === 'creature' && action.target.id === 'protected')!
    expect(evaluation.factors.find(factor => factor.key === 'combat-damage')?.explanation).toContain('Afinidade favorável')
    expect(evaluation.factors.find(factor => factor.key === 'visible-protection')?.explanation).toContain('500')
    expect(evaluation.factors.find(factor => factor.key === 'protection-use-limit')?.confidence).toBe('uncertain')
    expect(evaluation.factors.find(factor => factor.key === 'rupture')?.explanation).toContain('960')
    state.players[1].creatures[2]!.modifiers = [
      { kind: 'abilityBlock', expiresTurn: 3, negative: true, removable: true },
    ]
    const blocked = actionFor(inputFor(state), action =>
      action.type === 'attack' && action.target.type === 'creature' && action.target.id === 'protected')!
    expect(blocked.factors.find(factor => factor.key === 'visible-protection')?.explanation).toContain('200')

    const disadvantageState = fresh()
    prepare(disadvantageState, 'Combate')
    disadvantageState.players[0].creatures[0] = creature('primordial-attacker', 'alpha-003')
    disadvantageState.players[1].creatures[0] = creature('celestial-defender', 'alpha-010')
    const disadvantageInput = inputFor(disadvantageState)
    const disadvantage = actionFor(disadvantageInput, action =>
      action.type === 'attack' && action.target.type === 'creature' && action.target.id === 'celestial-defender')!
    expect(disadvantage.factors.find(factor => factor.key === 'combat-damage')?.explanation).toContain('Afinidade desfavorável')
  })

  it('evita combate desfavorável e considera a destruição mútua como troca custosa', () => {
    const state = fresh()
    prepare(state, 'Combate')
    state.players[0].creatures[0] = creature('weak-attacker', 'alpha-001', 600)
    state.players[1].creatures[0] = creature('strong-defender', 'alpha-009', 2300)
    let input = inputFor(state)
    let decision = chooseAiAction(input)!
    expect(decision.action.type).not.toBe('attack')

    state.players[0].creatures[0] = creature('mutual-attacker', 'alpha-002', 1400)
    state.players[1].creatures[0] = creature('mutual-defender', 'alpha-003', 300)
    input = inputFor(state)
    const mutual = actionFor(input, action =>
      action.type === 'attack' && action.target.type === 'creature' && action.target.id === 'mutual-defender')!
    expect(mutual.factors.some(factor => factor.key === 'mutual-destruction')).toBe(true)
    decision = chooseAiAction(input)!
    expect(decision.action.type).not.toBe('attack')
  })

  it('prefere cura efetiva e evita desperdiçar a magia em uma criatura íntegra', () => {
    const state = fresh()
    prepare(state, 'Preparação')
    state.players[0].hand = [card('heal', 'alpha-016')]
    state.players[0].creatures[0] = creature('wounded', 'alpha-001', 100, 1000)
    state.players[0].creatures[1] = creature('healthy', 'alpha-002', 1400, 1400)

    const input = inputFor(state)
    const decision = chooseAiAction(input)!
    expect(decision.action).toEqual({ type: 'cast', cardId: 'heal', targetId: 'wounded' })
    const wasted = actionFor(input, action =>
      action.type === 'cast' && action.targetId === 'healthy')!
    expect(wasted.score).toBeLessThan(18)
  })

  it('prioriza invocação de valor quando os recursos permitem e respeita custos legais', () => {
    const state = fresh()
    prepare(state, 'Preparação')
    state.players[0].hand = [card('cheap', 'alpha-001'), card('large', 'alpha-003')]
    const input = inputFor(state)
    const decision = chooseAiAction(input)!
    expect(decision.action).toMatchObject({ type: 'summon', cardId: 'large' })

    state.players[0].essence = 1
    const poorInput = inputFor(state)
    const poorDecision = chooseAiAction(poorInput)!
    expect(poorInput.legalActions).toContainEqual(poorDecision.action)
    expect(poorDecision.alternatives.some(result => result.action.type === 'summon' && result.action.cardId === 'large')).toBe(false)

    const judgment = fresh()
    prepare(judgment, 'Preparação')
    judgment.players[0].hand = [card('judgment', 'alpha-012')]
    judgment.players[1].creatures[0] = creature('banishable', 'alpha-001', 500)
    const withTarget = actionFor(inputFor(judgment), action => action.type === 'summon')!
    expect(withTarget.factors.find(factor => factor.key === 'ability-value')!.score).toBeGreaterThan(0)
    judgment.players[1].creatures[0] = null
    const withoutTarget = actionFor(inputFor(judgment), action => action.type === 'summon')!
    expect(withoutTarget.factors.find(factor => factor.key === 'ability-value')!.score).toBe(0)
  })

  it('escolhe alvo útil para habilidade manual e valoriza armadilha conforme o tabuleiro', () => {
    const state = fresh()
    prepare(state, 'Preparação')
    state.players[0].creatures[0] = creature('mage', 'alpha-015')
    state.players[1].creatures[0] = creature('weak-enemy', 'alpha-001', 500)
    let input = inputFor(state)
    let decision = chooseAiAction(input)!
    expect(decision.action).toEqual({ type: 'activateAbility', sourceId: 'mage', targetId: 'weak-enemy' })

    state.players[0].creatures[0] = creature('ally', 'alpha-001')
    state.players[0].hand = [card('trap', 'alpha-021')]
    state.players[1].creatures[0] = creature('attacker', 'alpha-003')
    input = inputFor(state)
    decision = chooseAiAction(input)!
    expect(decision.action.type).toBe('setTrap')
  })

  it('resolve escolha pendente de habilidade usando somente alvos permitidos', () => {
    const state = fresh()
    prepare(state, 'Preparação')
    state.players[0].creatures[0] = creature('ruins-source', 'alpha-006')
    state.players[0].ruins = [card('small-ruin', 'alpha-001'), card('better-ruin', 'alpha-002')]
    state.pendingAbility = { owner: 0, sourceId: 'ruins-source', abilityId: 'dominio-das-ruinas' }

    const input = inputFor(state)
    const decision = chooseAiAction(input)!
    expect(input.legalActions).toContainEqual(decision.action)
    expect(decision.action).toEqual({ type: 'chooseAbilityTarget', targetId: 'better-ruin' })
  })

  it('avalia materiais da Convergência pelo custo de oportunidade', () => {
    const state = fresh()
    prepare(state, 'Convergência')
    state.players[0].convergence = [card('morvath', 'alpha-026')]
    state.players[0].creatures[0] = creature('weak-primordial', 'alpha-002')
    state.players[0].creatures[1] = creature('weak-abyssal', 'alpha-005')
    state.players[0].creatures[2] = creature('strong-primordial', 'alpha-003')
    state.players[0].creatures[3] = creature('strong-abyssal', 'alpha-006')

    const input = inputFor(state)
    const decision = chooseAiAction(input)!
    expect(decision.action).toMatchObject({ type: 'converge', materials: ['weak-primordial', 'weak-abyssal'] })
    expect(decision.factors.some(factor => factor.key === 'material-opportunity-cost')).toBe(true)

    state.players[0].creatures[0] = creature('strong-primordial', 'alpha-003')
    state.players[0].creatures[1] = creature('strong-abyssal', 'alpha-006')
    state.players[0].creatures[2] = null
    state.players[0].creatures[3] = null
    const costlyInput = inputFor(state)
    const costlyDecision = chooseAiAction(costlyInput)!
    expect(costlyDecision.action).toEqual({ type: 'advance' })
    expect(costlyDecision.alternatives.find(result => result.action.type === 'converge')!.score).toBeLessThan(18)
  })

  it('preserva cartas úteis ao descartar e escolhe avanço em vez de encerrar cedo', () => {
    const state = fresh()
    state.pendingDraw = card('drawn', 'alpha-001')
    state.players[0].hand = [card('small', 'alpha-001'), card('large', 'alpha-003')]
    let input = inputFor(state)
    let decision = chooseAiAction(input)!
    expect(decision.action).toEqual({ type: 'discard', cardId: 'small' })

    state.pendingDraw = null
    state.phase = 'Renovação'
    state.pendingResolution = null
    input = inputFor(state)
    decision = chooseAiAction(input)!
    expect(decision.action).toEqual({ type: 'advance' })
  })

  it('usa desempate determinístico, explica alternativas e não modifica a entrada', () => {
    const state = fresh()
    prepare(state, 'Combate')
    state.players[0].creatures[0] = creature('attacker', 'alpha-001')
    const input = inputFor(state)
    const before = JSON.stringify(input)
    const first = chooseAiAction(input)!
    const second = chooseAiAction(input)!

    expect(first).toEqual(second)
    expect(first.alternatives).toHaveLength(input.legalActions.length)
    expect(first.alternatives[0].action).toEqual(first.action)
    expect(first.factors.length).toBeGreaterThan(0)
    expect(JSON.stringify(input)).toBe(before)
    expect(input.legalActions).toContainEqual(first.action)

    const preparation = fresh()
    prepare(preparation, 'Preparação')
    preparation.players[0].hand = [card('single-summon', 'alpha-001')]
    const ordered = inputFor(preparation)
    const reversed: AiInput = { ...ordered, legalActions: [...ordered.legalActions].reverse() }
    expect(chooseAiAction(ordered)?.action).toEqual(chooseAiAction(reversed)?.action)
    expect(chooseAiAction(ordered)?.action).toMatchObject({ type: 'summon', cardId: 'single-summon', slot: 0 })
  })

  it('produz a mesma decisão quando só diferem identidades ocultas inimigas', () => {
    const firstState = fresh()
    const secondState = fresh()
    for (const state of [firstState, secondState]) {
      prepare(state, 'Combate')
      state.players[0].creatures[0] = creature('attacker', 'alpha-003')
      state.players[1].support[1] = { ...card('hidden-trap', 'alpha-024'), placedTurn: 1, order: 3 }
    }
    firstState.players[1].hand = [card('hidden-hand-a', 'alpha-025')]
    secondState.players[1].hand = [card('hidden-hand-b', 'alpha-021')]
    secondState.players[1].support[1] = { ...card('other-trap', 'alpha-021'), placedTurn: 2, order: 99 }

    const firstInput = inputFor(firstState)
    const secondInput = inputFor(secondState)
    expect(firstInput.observation).toEqual(secondInput.observation)
    expect(firstInput.legalActions).toEqual(secondInput.legalActions)
    expect(chooseAiAction(firstInput)).toEqual(chooseAiAction(secondInput))
  })

  it('permite configurar os pesos sem ampliar o conjunto de ações legais', () => {
    const state = fresh()
    prepare(state, 'Combate')
    state.players[0].creatures[0] = creature('attacker', 'alpha-001')
    const input = inputFor(state)
    const decision = chooseAiAction(input, { weights: { phaseAdvance: 1000 } })!

    expect(decision.action).toMatchObject({ type: 'attack', attackerId: 'attacker', target: { type: 'core' } })
    expect(input.legalActions).toContainEqual(decision.action)
    expect(enumerateLegalActions(state, 0)).toContainEqual(decision.action)
  })
})
