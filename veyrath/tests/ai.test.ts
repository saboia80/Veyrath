import { describe, expect, it, vi } from 'vitest'
import { experimentalDecks } from '../src/cards/alpha'
import { createGame, execute } from '../src/engine'
import { createAiInput, enumerateLegalActions, observeGame } from '../src/engine/ai'
import type { CardInstance, Command, Creature } from '../src/types/game'

const card = (id: string, definitionId: string): CardInstance => ({ id, definitionId })
const fresh = () => createGame(experimentalDecks, () => 0)

function creature(id: string, definitionId: string, summonedTurn = 1): Creature {
  return { id, definitionId, resistance: 1000, maxResistance: 1000, summonedTurn, attacked: false, modifiers: [] }
}

function commandsOfType<T extends Command['type']>(actions: readonly Command[], type: T): Extract<Command, { type: T }>[] {
  return actions.filter((action): action is Extract<Command, { type: T }> => action.type === type)
}

describe('Fundação de observação e ações legais da IA', () => {
  it('observa ambos os jogadores sem revelar mão, baralho ou armadilhas do adversário', () => {
    const state = fresh()
    state.players[0].hand = [card('own-hand', 'alpha-001')]
    state.players[0].deck = [card('own-deck-a', 'alpha-007'), card('own-deck-b', 'alpha-007')]
    state.players[0].support[0] = { ...card('own-trap', 'alpha-021'), placedTurn: 1, order: 0 }
    state.players[0].convergence = [card('own-fusion', 'alpha-026')]
    state.players[1].hand = [card('secret-hand-id', 'alpha-025')]
    state.players[1].deck = [card('secret-deck-id', 'alpha-007')]
    state.players[1].support[1] = { ...card('secret-trap-id', 'alpha-025'), placedTurn: 1, order: 1 }

    const first = observeGame(state, 0)
    const second = observeGame(state, 1)

    expect(first.hand).toEqual([card('own-hand', 'alpha-001')])
    expect(first.players[1]).toMatchObject({ handCount: 1, deckCount: 1, supportOccupied: [false, true, false] })
    expect(first.ownHiddenCards).toContainEqual({ zone: 'deck', definitionId: 'alpha-007', count: 2 })
    expect(first.ownHiddenCards).toContainEqual({ zone: 'support', slot: 0, placedTurn: 1, card: card('own-trap', 'alpha-021') })
    expect(first.ownHiddenCards).toContainEqual({ zone: 'convergence', card: card('own-fusion', 'alpha-026') })
    expect(JSON.stringify(first)).not.toContain('secret-hand-id')
    expect(JSON.stringify(first)).not.toContain('secret-deck-id')
    expect(JSON.stringify(first)).not.toContain('secret-trap-id')
    expect(JSON.stringify(first)).not.toContain('alpha-025')

    expect(second.observer).toBe(1)
    expect(second.hand).toEqual([card('secret-hand-id', 'alpha-025')])
    expect(second.players[0].handCount).toBe(1)
    expect(second.ownHiddenCards.some(hidden => hidden.zone === 'support' && hidden.card.id === 'secret-trap-id')).toBe(true)
  })

  it('mantém observação e ações equivalentes quando só mudam dados ocultos e metadados internos', () => {
    const left = fresh()
    const right = fresh()
    for (const state of [left, right]) {
      state.phase = 'Combate'
      state.turn = 2
      state.players[0].creatures[0] = creature('public-attacker', 'alpha-001')
      state.players[1].hand = [card('hidden-hand', 'alpha-025')]
      state.players[1].deck = [card('hidden-deck', 'alpha-007')]
      state.players[1].support[0] = { ...card('hidden-trap', 'alpha-025'), placedTurn: 1, order: 7 }
    }
    left.players[0].deck = [card('own-a', 'alpha-001'), card('own-b', 'alpha-002')]
    right.players[0].deck = [card('own-b-reordered', 'alpha-002'), card('own-a-reordered', 'alpha-001')]
    right.players[1].hand[0] = card('different-hidden-hand', 'alpha-024')
    right.players[1].deck[0] = card('different-hidden-deck', 'alpha-010')
    right.players[1].support[0] = { ...card('different-hidden-trap', 'alpha-024'), placedTurn: 1, order: 91 }
    right.players[1].convergence = [card('opponent-fusion', 'alpha-035')]
    right.nextTrapOrder = 999
    right.history.push('Metadado interno não público.')

    expect(observeGame(left, 0)).toEqual(observeGame(right, 0))
    expect(enumerateLegalActions(left, 0)).toEqual(enumerateLegalActions(right, 0))
  })

  it('copia dados mutáveis e não altera estado nem consome RNG', () => {
    const random = vi.fn(() => 0)
    const state = createGame(experimentalDecks, random)
    random.mockClear()
    state.phase = 'Preparação'
    state.players[0].creatures[0] = creature('modified', 'alpha-001')
    state.players[0].creatures[0]!.modifiers = [{ kind: 'attack', amount: 100, expiresTurn: null, negative: false, removable: true }]
    const snapshot = JSON.stringify(state)

    const input = createAiInput(state, 0)
    const observed = input.observation.players[0].creatures[0]!
    Reflect.set(observed.modifiers[0], 'amount', 999)

    expect(input.observation.players[0].creatures[0]).not.toBe(state.players[0].creatures[0])
    expect(state.players[0].creatures[0]!.modifiers![0]).toMatchObject({ amount: 100 })
    expect(JSON.stringify(state)).toBe(snapshot)
    expect(random).not.toHaveBeenCalled()
  })

  it('gera avanço automático de compra e somente ações do jogador ativo', () => {
    const state = fresh()
    state.active = 0
    state.turn = 2
    state.phase = 'Renovação'

    const activeActions = enumerateLegalActions(state, 0)
    expect(activeActions).toEqual([{ type: 'advance' }, { type: 'endTurn' }])
    expect(enumerateLegalActions(state, 1)).toEqual([])
  })

  it('enumera invocações, magias com alvos próprios e armadilhas conforme custo e espaço', () => {
    const state = fresh()
    state.phase = 'Preparação'
    state.players[0].essence = 2
    state.players[0].hand = [
      card('cheap-creature', 'alpha-001'),
      card('expensive-creature', 'alpha-003'),
      card('ally-spell', 'alpha-016'),
      card('trap', 'alpha-021'),
    ]
    state.players[0].creatures[0] = creature('ally', 'alpha-001')
    state.players[1].creatures[0] = creature('enemy', 'alpha-005')

    const actions = enumerateLegalActions(state, 0)
    expect(commandsOfType(actions, 'summon')).toEqual([1, 2, 3, 4].map(slot => ({ type: 'summon', cardId: 'cheap-creature', slot })))
    expect(commandsOfType(actions, 'cast')).toContainEqual({ type: 'cast', cardId: 'ally-spell', targetId: 'ally' })
    expect(commandsOfType(actions, 'cast').some(action => action.targetId === 'enemy')).toBe(false)
    expect(commandsOfType(actions, 'setTrap')).toHaveLength(3)
    expect(commandsOfType(actions, 'summon').some(action => action.cardId === 'expensive-creature')).toBe(false)
    for (const action of actions) expect(execute(state, action).ok).toBe(true)
    state.players[0].essence = 1
    expect(commandsOfType(enumerateLegalActions(state, 0), 'cast')).toEqual([])
    expect(commandsOfType(enumerateLegalActions(state, 0), 'setTrap')).toEqual([])
  })

  it('respeita alvos de ataque e não deixa armadilhas desconhecidas suprimirem uma opção legal', () => {
    const state = fresh()
    state.phase = 'Combate'
    state.turn = 2
    state.players[0].creatures[0] = creature('attacker', 'alpha-001')
    state.players[1].support[0] = { ...card('unknown-trap', 'alpha-024'), placedTurn: 1, order: 0 }

    let attacks = commandsOfType(enumerateLegalActions(state, 0), 'attack')
    expect(attacks).toContainEqual({ type: 'attack', attackerId: 'attacker', target: { type: 'core' } })

    state.players[1].creatures[1] = creature('defender', 'alpha-005')
    attacks = commandsOfType(enumerateLegalActions(state, 0), 'attack')
    expect(attacks).toContainEqual({ type: 'attack', attackerId: 'attacker', target: { type: 'creature', id: 'defender' } })
    expect(attacks.some(action => action.target.type === 'core')).toBe(false)
    state.turn = 1
    expect(commandsOfType(enumerateLegalActions(state, 0), 'attack')).toEqual([])
  })

  it('oferece habilidades manuais somente quando o alvo e os requisitos são válidos', () => {
    const state = fresh()
    state.phase = 'Preparação'
    state.players[0].creatures[0] = creature('manual-source', 'alpha-006')
    state.players[0].ruins = [card('eligible-ruin', 'alpha-001'), card('hybrid-ruin', 'alpha-026')]

    const actions = commandsOfType(enumerateLegalActions(state, 0), 'activateAbility')
    expect(actions).toContainEqual({ type: 'activateAbility', sourceId: 'manual-source', targetId: 'eligible-ruin' })
    expect(actions.some(action => action.targetId === 'hybrid-ruin')).toBe(false)

    state.players[0].creatures[0]!.modifiers = [{ kind: 'abilityBlock', expiresTurn: 3, negative: true, removable: true }]
    expect(commandsOfType(enumerateLegalActions(state, 0), 'activateAbility')).toEqual([])
  })

  it('enumera Fusão com materiais, recursos e destino válidos', () => {
    const state = fresh()
    state.phase = 'Convergência'
    state.players[0].essence = 3
    state.players[0].resonance = 2
    state.players[0].convergence = [card('fusion-card', 'alpha-026')]
    state.players[0].creatures[0] = creature('primordial', 'alpha-003')
    state.players[0].creatures[1] = creature('abyssal', 'alpha-005')

    const actions = commandsOfType(enumerateLegalActions(state, 0), 'converge')
    expect(actions.length).toBeGreaterThan(0)
    expect(actions[0]).toMatchObject({ cardId: 'fusion-card', materials: ['primordial', 'abyssal'] })

    state.players[0].essence = 2
    expect(commandsOfType(enumerateLegalActions(state, 0), 'converge')).toEqual([])
    state.players[0].essence = 3
    state.players[0].resonance = 1
    expect(commandsOfType(enumerateLegalActions(state, 0), 'converge')).toEqual([])
  })

  it('restringe escolhas pendentes ao responsável e inclui apenas descartes legais', () => {
    const abilityState = fresh()
    abilityState.active = 1
    abilityState.pendingAbility = { owner: 0, sourceId: 'source', abilityId: 'dominio-das-ruinas' }
    abilityState.players[0].creatures[0] = creature('source', 'alpha-006')
    abilityState.players[0].ruins = [card('target', 'alpha-001')]
    expect(enumerateLegalActions(abilityState, 1)).toEqual([])
    expect(commandsOfType(enumerateLegalActions(abilityState, 0), 'chooseAbilityTarget')).toEqual([
      { type: 'chooseAbilityTarget' },
      { type: 'chooseAbilityTarget', targetId: 'target' },
    ])
    expect(observeGame(abilityState, 0).pendingChoice).toMatchObject({ kind: 'abilityTarget', targetIds: ['target'], maySkip: true })
    expect(observeGame(abilityState, 1).pendingChoice).toBeNull()

    const drawState = fresh()
    drawState.pendingDraw = card('drawn', 'alpha-016')
    drawState.players[0].hand = [card('discard-one', 'alpha-001'), card('discard-two', 'alpha-002')]
    const discards = commandsOfType(enumerateLegalActions(drawState, 0), 'discard')
    expect(discards).toEqual([{ type: 'discard', cardId: 'discard-one' }, { type: 'discard', cardId: 'discard-two' }])
    expect(enumerateLegalActions(drawState, 1)).toEqual([])
    expect(observeGame(drawState, 0).pendingChoice).toMatchObject({ kind: 'discard', drawnCard: card('drawn', 'alpha-016') })
    expect(observeGame(drawState, 1).pendingChoice).toBeNull()
  })

  it('retorna nenhuma ação para partidas encerradas ou sem resposta permitida', () => {
    const state = fresh()
    state.outcome = { kind: 'Dominação', winner: 0 }
    expect(enumerateLegalActions(state, 0)).toEqual([])
    state.outcome = null
    state.exhausted = 1
    expect(enumerateLegalActions(state, 0)).toEqual([])

    state.exhausted = null
    state.pendingResolution = { owner: 0, source: card('pending-spell', 'alpha-016'), effects: [] }
    expect(enumerateLegalActions(state, 0)).toEqual([])
  })
})
