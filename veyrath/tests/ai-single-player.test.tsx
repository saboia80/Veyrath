import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { experimentalDecks } from '../src/cards/alpha'
import { resultScene } from '../src/audio/controller'
import { MainMenu } from '../src/components/visual/MainMenu'
import { DuelSetup } from '../src/components/decks/DuelSetup'
import { initialDecks } from '../src/decks/presets'
import { createGame, execute } from '../src/engine'
import { AiTurnController, isAiTurn, pendingChoiceOwner } from '../src/engine/ai-turn-controller'
import App from '../src/App'
import { DEFAULT_VISUAL_SETTINGS } from '../src/visual/settings'
import type { Command, GameState } from '../src/types/game'

const card = (id: string, definitionId: string) => ({ id, definitionId })
const fresh = () => createGame(experimentalDecks, () => 0)

function controllerFor(
  getState: () => GameState,
  dispatch: (state: GameState, command: Command) => 'applied' | 'rejected' | 'stale',
  overrides: Partial<ConstructorParameters<typeof AiTurnController>[0]> = {},
) {
  return new AiTurnController({
    playerId: 1,
    getState,
    isBlocked: () => false,
    dispatch,
    delayMs: 500,
    ...overrides,
  })
}

function singlePlayerState(): GameState {
  const state = fresh()
  state.active = 1
  state.turn = 2
  state.phase = 'Preparação'
  state.players[0].hand = [card('human-hand-instance', 'alpha-001')]
  state.players[1].hand = [card('ai-private-hand-instance', 'alpha-025')]
  state.players[1].support[0] = { ...card('ai-private-trap-instance', 'alpha-024'), placedTurn: 1, order: 0 }
  state.players[1].convergence = [card('ai-private-convergence-instance', 'alpha-026')]
  return state
}

afterEach(() => vi.useRealTimers())

describe('Single-player e controlador de turno da IA', () => {
  it('oferece duelo local e contra IA no menu e adapta a seleção dos decks', () => {
    const menu = renderToStaticMarkup(<MainMenu settings={DEFAULT_VISUAL_SETTINGS} onNavigate={() => {}} onStartMode={() => {}}/>)
    expect(menu).toContain('Duelo local')
    expect(menu).toContain('Contra a IA')

    const decks = initialDecks()
    const setup = renderToStaticMarkup(<DuelSetup decks={decks} mode="ai" onStart={() => {}}/>)
    expect(setup).toContain('Preparação do duelo contra IA')
    expect(setup).toContain('Deck do jogador humano')
    expect(setup).toContain('Deck do adversário IA')
    expect(setup).toContain('Iniciar duelo contra IA')

    const local = renderToStaticMarkup(<DuelSetup decks={decks} mode="local" onStart={() => {}}/>)
    expect(local).toContain('Preparação do duelo local')
    expect(local).toContain('Deck do Jogador 1')
    expect(local).toContain('Deck do Jogador 2')
  })

  it('respeita o sorteio do primeiro jogador e agenda uma única ação após o intervalo', () => {
    vi.useFakeTimers()
    let state = createGame(experimentalDecks, () => 0.9)
    expect(state.first).toBe(1)
    const commands: Command[] = []
    const controller = controllerFor(() => state, (current, command) => {
      if (state !== current) return 'stale'
      const result = execute(state, command)
      if (!result.ok) return 'rejected'
      state = result.state
      commands.push(command)
      return 'applied'
    })

    expect(isAiTurn(state, 1)).toBe(true)
    controller.kick()
    controller.kick()
    expect(vi.getTimerCount()).toBe(1)
    vi.advanceTimersByTime(499)
    expect(commands).toHaveLength(0)
    vi.advanceTimersByTime(1)
    expect(commands).toHaveLength(1)
    expect(state.phase).not.toBe('Renovação')
    controller.cancel()
  })

  it('aguarda animações bloqueantes e cancela timers em replay de efeitos', () => {
    vi.useFakeTimers()
    let state = fresh()
    state.active = 1
    let blocked = true
    let commands = 0
    const controller = controllerFor(() => state, (current, command) => {
      const result = execute(current, command)
      if (!result.ok) return 'rejected'
      state = result.state
      commands++
      return 'applied'
    }, { isBlocked: () => blocked })

    controller.kick()
    expect(vi.getTimerCount()).toBe(0)
    blocked = false
    controller.kick()
    controller.cancel()
    controller.kick()
    expect(vi.getTimerCount()).toBe(1)
    vi.advanceTimersByTime(500)
    expect(commands).toBe(1)
    controller.cancel()
  })

  it('descarta escolhas do humano durante o turno da IA e resolve o descarte da própria IA', () => {
    vi.useFakeTimers()
    let state = fresh()
    state.active = 1
    const drawn = card('human-draw', 'alpha-001')
    state.pendingDraw = drawn
    state.pendingResolution = { owner: 0, source: card('human-source', 'alpha-017'), effects: [] }
    expect(pendingChoiceOwner(state)).toBe(0)
    expect(isAiTurn(state, 1)).toBe(false)
    let commands: Command[] = []
    let controller = controllerFor(() => state, (_current, command) => {
      commands.push(command)
      return 'applied'
    })
    controller.kick()
    vi.runOnlyPendingTimers()
    expect(commands).toHaveLength(0)
    controller.cancel()

    state = fresh()
    state.active = 0
    const aiDraw = card('ai-draw', 'alpha-001')
    state.pendingDraw = aiDraw
    state.pendingResolution = { owner: 1, source: card('ai-source', 'alpha-017'), effects: [] }
    state.players[1].hand = [card('ai-discard', 'alpha-003')]
    commands = []
    controller = controllerFor(() => state, (current, command) => {
      const result = execute(current, command)
      if (!result.ok) return 'rejected'
      state = result.state
      commands.push(command)
      return 'applied'
    })
    controller.kick()
    vi.advanceTimersByTime(500)
    expect(commands).toEqual([{ type: 'discard', cardId: 'ai-discard' }])
    expect(state.pendingDraw).toBeNull()
    expect(state.players[1].hand.some(item => item.id === 'ai-draw')).toBe(true)
    controller.cancel()
  })

  it('resolve escolhas pendentes próprias da IA e não executa escolhas pertencentes ao humano', () => {
    vi.useFakeTimers()
    let state = fresh()
    state.active = 0
    state.pendingAbility = { owner: 1, sourceId: 'ai-source', abilityId: 'dominio-das-ruinas' }
    state.players[1].creatures[0] = {
      id: 'ai-source', definitionId: 'alpha-006', resistance: 2000, maxResistance: 2000,
      summonedTurn: 1, attacked: false, modifiers: [],
    }
    state.players[1].ruins = [card('ai-ruin', 'alpha-001')]
    const commands: Command[] = []
    const controller = controllerFor(() => state, (current, command) => {
      const result = execute(current, command)
      if (!result.ok) return 'rejected'
      state = result.state
      commands.push(command)
      return 'applied'
    })
    controller.kick()
    vi.advanceTimersByTime(500)
    expect(commands).toEqual([{ type: 'chooseAbilityTarget', targetId: 'ai-ruin' }])
    controller.cancel()

    state.active = 1
    state.pendingAbility = { owner: 0, sourceId: 'human-source', abilityId: 'dominio-das-ruinas' }
    state.players[0].creatures[0] = {
      id: 'human-source', definitionId: 'alpha-006', resistance: 2000, maxResistance: 2000,
      summonedTurn: 1, attacked: false, modifiers: [],
    }
    state.players[0].ruins = [card('human-ruin', 'alpha-001')]
    controller.kick()
    vi.runOnlyPendingTimers()
    expect(commands).toHaveLength(1)
  })

  it('reavalia uma ação rejeitada, não repete comandos e limita falhas consecutivas', () => {
    vi.useFakeTimers()
    let state = fresh()
    state.active = 1
    state.phase = 'Preparação'
    state.players[1].hand = [card('summon-card', 'alpha-001')]
    const commands: Command[] = []
    const controller = controllerFor(() => state, (current, command) => {
      commands.push(command)
      if (commands.length === 1) return 'rejected'
      state = { ...current, active: 0 }
      return 'applied'
    })
    controller.kick()
    vi.advanceTimersByTime(500)
    expect(commands).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(commands).toHaveLength(2)
    expect(commands[0]).not.toEqual(commands[1])
    expect(isAiTurn(state, 1)).toBe(false)
    controller.cancel()

    state = fresh()
    state.active = 1
    state.phase = 'Preparação'
    state.players[1].hand = [card('repeatable', 'alpha-001')]
    const failures: Command[] = []
    let status = 'idle'
    const failing = controllerFor(() => state, (_current, command) => {
      failures.push(command)
      return 'rejected'
    }, { onStatus: value => { status = value } })
    failing.kick()
    vi.advanceTimersByTime(1500)
    expect(failures).toHaveLength(3)
    expect(new Set(failures.map(command => JSON.stringify(command))).size).toBe(3)
    expect(status).toBe('stalled')
    failing.cancel()
  })

  it('termina o turno completo sem forçar fases e interrompe ciclos acima do limite', () => {
    vi.useFakeTimers()
    let state = fresh()
    state.active = 1
    state.turn = 2
    state.phase = 'Preparação'
    state.players[1].hand = []
    state.players[1].creatures.fill(null)
    state.players[1].convergence = []
    const commands: Command[] = []
    const controller = controllerFor(() => state, (current, command) => {
      const result = execute(current, command)
      if (!result.ok) return 'rejected'
      state = result.state
      commands.push(command)
      return 'applied'
    })
    for (let step = 0; step < 20 && isAiTurn(state, 1); step++) {
      controller.kick()
      vi.advanceTimersByTime(650)
    }
    expect(state.active).toBe(0)
    expect(commands.some(command => command.type === 'advance')).toBe(true)
    expect(commands.some(command => command.type === 'endTurn')).toBe(true)
    controller.cancel()

    state = fresh()
    state.active = 1
    let calls = 0
    let status = 'idle'
    const capped = controllerFor(() => state, (_current, _command) => {
      calls++
      return 'applied'
    }, { maxActionsPerTurn: 1, onStatus: value => { status = value } })
    capped.kick()
    vi.advanceTimersByTime(500)
    capped.kick()
    expect(calls).toBe(1)
    expect(status).toBe('stalled')
    capped.cancel()
  })

  it('ignora estado obsoleto e mantém o resultado musical local neutro', () => {
    vi.useFakeTimers()
    let state = fresh()
    state.active = 1
    let calls = 0
    const controller = controllerFor(() => state, () => {
      calls++
      return 'applied'
    })
    controller.kick()
    state = { ...state, active: 0 }
    vi.advanceTimersByTime(500)
    expect(calls).toBe(0)
    controller.cancel()

    expect(resultScene({ kind: 'Dominação', winner: 0 }, 0)).toBe('victory')
    expect(resultScene({ kind: 'Dominação', winner: 1 }, 0)).toBe('defeat')
    expect(resultScene({ kind: 'Empate' }, 0)).toBe('ended')
    expect(resultScene({ kind: 'Dominação', winner: 0 })).toBe('ended')
  })

  it('mantém apenas informações humanas visíveis e bloqueia comandos durante o turno da IA', () => {
    const markup = renderToStaticMarkup(<App initialGame={singlePlayerState()} mode="ai" onExit={() => {}}/>)
    expect(markup).toContain('Sua mão')
    expect(markup).toContain('Adversário pensando...')
    expect(markup).toContain('data-card-id="alpha-001"')
    expect(markup).not.toContain('Selo da Anulação')
    expect(markup).not.toContain('Intervenção Astral')
    expect(markup).not.toContain('Morvath, Dragão Corrompido')
    expect(markup).toContain('CONVERGÊNCIA <b>OCULTA</b>')
    expect(markup).toContain('aria-disabled="true"')
  })

  it('mantém escolhas obrigatórias humanas acessíveis durante o turno da IA', () => {
    const state = singlePlayerState()
    const drawn = card('human-drawn', 'alpha-002')
    state.pendingDraw = drawn
    state.pendingResolution = { owner: 0, source: card('human-source', 'alpha-017'), effects: [] }
    const markup = renderToStaticMarkup(<App initialGame={state} mode="ai" onExit={() => {}}/>)
    expect(markup).toContain('Escolha uma carta da sua mão para enviar às Ruínas e receber a nova carta.')
    expect(markup).toContain('Mão cheia — descarte obrigatório')
    expect(markup).toContain('data-card-id="alpha-001"')
    expect(markup).not.toContain('Adversário pensando...')
    expect(markup).toContain('aria-disabled="false"')
  })

  it('exibe as opções de reinício e retorno ao menu em resultados de vitória e empate', () => {
    const state = fresh()
    state.outcome = { kind: 'Dominação', winner: 0 }
    const result = renderToStaticMarkup(<App initialGame={state} mode="ai" onExit={() => {}}/>)
    expect(result).toContain('Vitória do Jogador 1')
    expect(result).toContain('Jogar novamente')
    expect(result).toContain('Voltar ao menu')

    state.outcome = { kind: 'Empate' }
    const draw = renderToStaticMarkup(<App initialGame={state} mode="ai" onExit={() => {}}/>)
    expect(draw).toContain('Empate')
    expect(draw).toContain('Jogar novamente')
    expect(draw).toContain('Voltar ao menu')
  })
})
