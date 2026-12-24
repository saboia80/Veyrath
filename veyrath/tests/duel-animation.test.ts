import { describe, expect, it } from 'vitest'
import { createGame, execute } from '../src/engine'
import type { DuelEvent } from '../src/engine/events'
import { AnimationQueue, planDuelAnimation } from '../src/visual/duelAnimation'
import { DEFAULT_DUEL_SETTINGS, parseVisualSettings, DEFAULT_VISUAL_SETTINGS, readVisualSettings, saveVisualSettings } from '../src/visual/settings'

const draw: DuelEvent = { kind: 'draw', owner: 0 }
const phase: DuelEvent = { kind: 'phase', turn: 2, owner: 0, phase: 'Compra' }

describe('Apresentação do duelo', () => {
  it('enfileira em ordem, rejeita duplicação, limita atraso e cancela pendências', () => {
    const queue = new AnimationQueue<{ id: number }>()
    expect(queue.enqueue({ id: 1 })).toBe(true)
    expect(queue.enqueue({ id: 1 })).toBe(false)
    for (let id = 2; id <= 5; id++) queue.enqueue({ id })
    expect(queue.shift()).toEqual({ id: 3 })
    expect(queue.shift()).toEqual({ id: 4 })
    queue.clear()
    expect(queue.shift()).toBeUndefined()
    expect(queue.enqueue({ id: 4 })).toBe(false)
    expect(queue.enqueue({ id: 6 })).toBe(true)
  })

  it('sequencia compras; velocidade e movimento reduzido mudam apenas a apresentação', () => {
    const regular = planDuelAnimation([draw, draw, phase], DEFAULT_DUEL_SETTINGS, false)
    expect(regular.map(c => c.delay)).toEqual([0, 260, 0])
    expect(planDuelAnimation([draw], { ...DEFAULT_DUEL_SETTINGS, speed: 2 }, false)[0].duration).toBe(160)
    expect(planDuelAnimation([draw], DEFAULT_DUEL_SETTINGS, true)[0].duration).toBe(260)
    expect(planDuelAnimation([draw], { ...DEFAULT_DUEL_SETTINGS, enabled: false }, false)).toEqual([])
  })

  it('ataque, retorno e duas destruições compartilham um lote com ordem coerente', () => {
    const from = { owner: 0, slot: 0 } as const
    const to = { owner: 1, slot: 0 } as const
    const card = { id: 'x', definitionId: 'alpha-001' }
    const cues = planDuelAnimation([
      { kind: 'attack', from, to, card, survives: false },
      { kind: 'hit', at: 'field-1-0', mode: 'resistance', amount: 500, absorbed: 0 },
      { kind: 'hit', at: 'field-0-0', mode: 'return', amount: 400, absorbed: 0 },
      { kind: 'remove', position: from, card, simultaneous: true, reason: 'combatDestruction' },
      { kind: 'remove', position: to, card, simultaneous: true, reason: 'combatDestruction' },
    ], DEFAULT_DUEL_SETTINGS, false)
    expect(cues.map(c => c.delay)).toEqual([0, 200, 350, 480, 480])
  })

  it('persiste controles e carrega configurações de versões anteriores', () => {
    let data: string | null = JSON.stringify(DEFAULT_VISUAL_SETTINGS)
    const storage = { getItem: () => data, setItem: (_: string, value: string) => { data = value } }
    expect(readVisualSettings(storage).settings).toEqual(DEFAULT_VISUAL_SETTINGS)
    const custom = { ...DEFAULT_VISUAL_SETTINGS, duel: { ...DEFAULT_DUEL_SETTINGS, speed: 1.5 as const, indicators: false, particles: false } }
    saveVisualSettings(storage, custom)
    expect(readVisualSettings(storage).settings).toEqual(custom)
    expect(() => parseVisualSettings({ ...custom, duel: { ...custom.duel, speed: 10 } })).toThrow()
  })

  it('protege identidade da compra e mantém descarte obrigatório e determinismo', () => {
    const run = (enabled: boolean) => {
      const game = createGame(undefined, () => 0)
      game.turn = 2
      game.players[0].hand.push(...game.players[0].deck.splice(0, 3))
      const pending = execute(game, { type: 'advance' })
      if (!pending.ok) throw new Error(pending.error)
      expect(pending.state.pendingDraw).not.toBeNull()
      expect(pending.events.some(e => e.kind === 'draw')).toBe(false)
      const discard = execute(pending.state, { type: 'discard', cardId: pending.state.players[0].hand[0].id })
      if (!discard.ok) throw new Error(discard.error)
      expect(discard.events).toEqual([draw])
      expect(discard.state.players[0].hand).toHaveLength(8)
      planDuelAnimation(discard.events, { ...DEFAULT_DUEL_SETTINGS, enabled }, false)
      return discard.state
    }
    expect(run(true)).toEqual(run(false))
  })

  it('selo revela a armadilha válida, sem evento de magia resolvida', () => {
    const game = createGame(undefined, () => 0)
    game.phase = 'Preparação'
    game.turn = 2
    game.players[0].essence = 5
    game.players[0].hand[0] = { id: 'spell', definitionId: 'alpha-020' }
    game.players[1].support[0] = { id: 'hidden', definitionId: 'alpha-025', placedTurn: 1, order: 0 }
    game.players[1].support[1] = { id: 'still-hidden', definitionId: 'alpha-024', placedTurn: 1, order: 1 }
    const result = execute(game, { type: 'cast', cardId: 'spell' })
    if (!result.ok) throw new Error(result.error)
    expect(result.state.dimension).toBeNull()
    expect(result.events.filter(e => e.kind === 'effect').map(e => e.category)).toEqual(['trap', 'cancel'])
    expect(JSON.stringify(result.events)).not.toContain('Intervenção Astral')
  })
})
