import { describe, expect, it } from 'vitest'
import { creatureDefinition } from '../src/cards/alpha'
import { createGame, execute } from '../src/engine'
import type { Creature, GameState, Modifier } from '../src/types/game'

const mod = (kind: 'attack' | 'shield', amount: number): Modifier => ({ kind, amount, expiresTurn: null, negative: amount < 0, removable: true })
function creature(id: string, definitionId: string, attack: number, resistance: number): Creature {
  return { id, definitionId, resistance, maxResistance: Math.max(resistance, creatureDefinition(definitionId).resistance),
    summonedTurn: 1, attacked: false, modifiers: [mod('attack', attack - creatureDefinition(definitionId).attack)] }
}
function duel(attacker = 'alpha-002', defender = 'alpha-005', ar = 1400, dr = 2000) {
  const state = createGame(undefined, () => 0)
  state.turn = 3
  state.phase = 'Combate'
  state.players[0].creatures[0] = creature('a', attacker, 800, ar)
  state.players[1].creatures[0] = creature('d', defender, 1200, dr)
  return state
}
function equalAttackDuel(attackerResistance = 600, defenderResistance = 500) {
  const state = duel('alpha-001', 'alpha-013', attackerResistance, defenderResistance)
  state.players[0].creatures[0]!.modifiers = []
  state.players[1].creatures[0]!.modifiers = []
  return state
}
function hit(state: GameState, direct = false) {
  const result = execute(state, { type: 'attack', attackerId: 'a', target: direct ? { type: 'core' } : { type: 'creature', id: 'd' } })
  if (!result.ok) throw new Error(result.error)
  return result
}
function setTrap(state: GameState, owner: 0 | 1, definitionId: string, placedTurn = 2) {
  state.players[owner].support[0] = { id: 't' + owner, definitionId, order: 0, placedTurn }
}

describe('Dano de Retorno oficial', () => {
  it.each([['alpha-005', 1200], ['alpha-009', 1080]])('A/B: aplica a diferença de ATQ sem o bônus de afinidade contra %s', (target, remaining) => {
    const { state, events } = hit(duel('alpha-002', target))
    expect(state.players.map(p => p.creatures[0]?.resistance)).toEqual([1000, remaining])
    expect(events.filter(e => e.kind === 'hit' && e.mode === 'return')).toEqual([
      { kind: 'hit', at: 'field-0-0', from: 'field-1-0', amount: 400, absorbed: 0, mode: 'return' },
    ])
    expect(events.filter(e => e.kind === 'attack')).toHaveLength(1)
  })

  it('Tharok e Zyren com ATQ igual trocam dano quando Zyren sobrevive', () => {
    const { state, events } = hit(equalAttackDuel())
    expect(state.players.map(p => p.creatures[0]?.resistance)).toEqual([200, 100])
    expect(events.filter(e => e.kind === 'hit' && e.mode === 'return')).toEqual([
      { kind: 'hit', at: 'field-0-0', amount: 400, absorbed: 0, mode: 'return', from: 'field-1-0' },
    ])
  })

  it('ATQ igual não gera retorno se o ataque destruir a defensora', () => {
    const { state, events } = hit(equalAttackDuel(600, 300))
    expect(state.players[0].creatures[0]?.resistance).toBe(600)
    expect(state.players[1].creatures[0]).toBeNull()
    expect(events.some(e => e.kind === 'hit' && e.mode === 'return')).toBe(false)
  })

  it('não retorna dano quando o ATQ atacante é maior', () => {
    const state = duel()
    state.players[0].creatures[0]!.modifiers = [mod('attack', 1400 - 800)]
    expect(hit(state).events.some(e => e.kind === 'hit' && e.mode === 'return')).toBe(false)
  })

  it.each(['alpha-003', 'alpha-026', 'alpha-029', 'alpha-031'])('C: suprime gatilhos de %s e Legado Sombrio no mesmo combate', attacker => {
    const game = duel(attacker, 'alpha-005', 300, 700)
    game.players[0].core = 3500
    game.players[1].core = 100
    setTrap(game, 1, 'alpha-022')
    const { state, events } = hit(game)
    expect(state.players.map(p => p.creatures[0])).toEqual([null, null])
    expect(state.players.map(p => p.ruins.at(-1)?.id)).toEqual(['a', 'd'])
    expect(state.players.map(p => p.resonance)).toEqual([1, 1])
    expect(events.filter(e => e.kind === 'remove').map(e => e.simultaneous)).toEqual([true, true])
    expect(events.some(e => e.kind === 'effect' && e.category === 'ability')).toBe(false)
    expect(state.players[1].support[0]?.id).toBe('t1')
    expect(state.players[1].core).toBe(100)
    expect(state.outcome).toBeNull()
  })

  it.each([[500, 300, 100, 400, 0], [200, 100, 0, 200, 200]])('D: escudo %i e retorno contra defensora destruída', (shield, remaining, shieldLeft, absorbed, damage) => {
    const game = duel('alpha-002', 'alpha-009', 300, 700)
    game.players[0].creatures[0]!.modifiers!.push(mod('shield', shield))
    const { state, events } = hit(game)
    expect(state.players[1].creatures[0]).toBeNull()
    const survivor = state.players[0].creatures[0]!
    expect(survivor.resistance).toBe(remaining)
    expect(survivor.modifiers?.flatMap(m => m.kind === 'shield' ? [m.amount] : [])[0] ?? 0).toBe(shieldLeft)
    expect(events).toContainEqual(expect.objectContaining({ kind: 'hit', mode: 'return', amount: damage, absorbed }))
  })

  it('preserva Protocolo elegível no ataque original e a armadilha do atacante diante de retorno letal', () => {
    const game = duel('alpha-002', 'alpha-005', 300, 700)
    setTrap(game, 1, 'alpha-023')
    setTrap(game, 0, 'alpha-022')
    const { state, events } = hit(game)
    expect(state.players[1].support[0]).toBeNull()
    expect(state.players[1].creatures[0]?.resistance).toBe(700)
    expect(state.players[0].support[0]?.id).toBe('t0')
    expect(state.players[0].creatures[0]).toBeNull()
    expect(events.filter(e => e.kind === 'hit')).toHaveLength(1)
  })

  it('Último Suspiro ainda atinge o atacante sobrevivente e escudos absorvem o efeito', () => {
    const game = duel('alpha-002', 'alpha-009', 800, 700)
    game.players[0].creatures[0]!.modifiers!.push(mod('shield', 600))
    setTrap(game, 1, 'alpha-022')
    const { state, events } = hit(game)
    expect(state.players[0].creatures[0]?.resistance).toBe(500)
    expect(events.filter(e => e.kind === 'hit' && e.at === 'field-0-0')).toMatchObject([
      { mode: 'return', amount: 0, absorbed: 400 }, { mode: 'resistance', amount: 300, absorbed: 200 },
    ])
  })

  it('preserva a habilidade de eliminação da defensora se apenas a atacante morre', () => {
    const game = duel('alpha-002', 'alpha-029', 300, 2000)
    const { state, events } = hit(game)
    expect(state.players[0].creatures[0]).toBeNull()
    expect(state.players[1].creatures[0]).not.toBeNull()
    expect(state.players[1].resonance).toBe(2)
    expect(events).toContainEqual(expect.objectContaining({ category: 'ability', label: 'Predação Etérea' }))
  })

  it('Ruptura letal preserva resolução de vitória com atacante sobrevivente', () => {
    const game = duel('alpha-003', 'alpha-009', 300, 700)
    game.players[0].creatures[0]!.modifiers!.push(mod('shield', 500))
    game.players[1].core = 220
    expect(hit(game).state.outcome).toMatchObject({ winner: 0 })
  })

  it('ataque direto causa dano de Núcleo sem retorno e pode ser cancelado', () => {
    const game = duel()
    game.players[1].creatures[0] = null
    expect(hit(game, true).events).toContainEqual(expect.objectContaining({ kind: 'hit', mode: 'core', amount: 800 }))
    setTrap(game, 1, 'alpha-024')
    const { state, events } = hit(game, true)
    expect(state.players[1].core).toBe(5000)
    expect(events.map(event => event.kind)).not.toContain('attack')
    expect(events).toContainEqual(expect.objectContaining({ category: 'cancel' }))
  })
})
