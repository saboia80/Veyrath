import { describe, expect, it } from 'vitest'
import { alpha, experimentalDecks } from '../src/cards/alpha'
import { createGame, execute, shuffle } from '../src/engine'
import { validateDeck } from '../src/engine/validation/deck'
import { resolveOutcome } from '../src/engine/rules/outcome'
import type { Command, Creature, GameState } from '../src/types/game'

const fresh = () => createGame(experimentalDecks, () => 0)
function action(state: GameState, command: Command) {
  const result = execute(state, command)
  expect(result.ok).toBe(true)
  if (!result.ok) throw new Error(result.error)
  return result.state
}
function invalid(state: GameState, command: Command) {
  const snapshot = JSON.stringify(state)
  const result = execute(state, command)
  expect(result.ok).toBe(false)
  expect(result.state).toBe(state)
  expect(JSON.stringify(state)).toBe(snapshot)
}
function creature(id: string, definitionId: string, resistance: number): Creature {
  return { id, definitionId, resistance, maxResistance: resistance, summonedTurn: 1, attacked: false }
}
function battle() {
  const state = fresh()
  state.turn = 3
  state.phase = 'Combate'
  state.players[0].creatures[0] = creature('attacker', 'alpha-005', 800)
  state.players[1].creatures[0] = creature('defender', 'alpha-011', 1500)
  return state
}
const strike = { type: 'attack', attackerId: 'attacker', target: { type: 'creature', id: 'defender' } } as const
const direct = { type: 'attack', attackerId: 'attacker', target: { type: 'core' } } as const
function seeded(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
describe('Core Engine 0.1', () => {
  it('inicializa dois jogadores e zonas e escolhe o iniciador', () => {
    const s = fresh()
    expect(s.active).toBe(0)
    expect(createGame(experimentalDecks, () => .99).active).toBe(1)
    for (const p of s.players) {
      expect([p.core, p.essence, p.capacity, p.resonance]).toEqual([5000, 1, 1, 0])
      expect(p.creatures).toEqual(Array(5).fill(null))
      expect(p.support).toEqual(Array(3).fill(null))
      expect(p.convergence).toHaveLength(10)
      expect(p.convergence.every(c => c.id.startsWith("p" + p.id + "-fusion-"))).toBe(true)
    }
    expect(s.dimension).toBeNull()
  })
  it('valida baralhos e os 15 identificadores', () => {
    expect(new Set(alpha.filter(c => c.kind === 'creature').map(c => c.id)).size).toBe(15)
    experimentalDecks.forEach(d => expect(validateDeck(d)).toEqual([]))
    expect(validateDeck(Array(20).fill('alpha-001'))).not.toEqual([])
    expect(validateDeck(['unknown'])).not.toEqual([])
    expect(() => createGame([[], experimentalDecks[1]])).toThrow()
  })
  it('distribui cinco cartas por jogador com instâncias únicas', () => {
    const s = fresh()
    const all = s.players.flatMap(p => [...p.hand, ...p.deck])
    expect(s.players.map(p => [p.hand.length, p.deck.length])).toEqual([[5, 30], [5, 30]])
    expect(new Set(all.map(c => c.id)).size).toBe(70)
  })
  it('embaralha de modo determinístico e preserva entrada', () => {
    const list = [1, 2, 3, 4, 5]
    expect(shuffle(list, seeded(7))).toEqual(shuffle(list, seeded(7)))
    expect(list).toEqual([1, 2, 3, 4, 5])
    expect(createGame(experimentalDecks, seeded(5))).toEqual(createGame(experimentalDecks, seeded(5)))
  })
  it('percorre as seis fases e alterna o jogador', () => {
    let s = fresh()
    for (const phase of ['Compra', 'Preparação', 'Convergência', 'Combate', 'Encerramento', 'Renovação']) {
      s = action(s, { type: 'advance' })
      expect(s.phase).toBe(phase)
    }
    expect([s.turn, s.active]).toEqual([2, 1])
    expect(s.players[0].hand.length).toBe(5)
    s = action(s, { type: 'advance' })
    expect(s.players[1].hand.length).toBe(6)
  })
  it('restaura Essência e cresce até dez', () => {
    let s = fresh()
    s.players[0].essence = 0
    for (let i = 0; i < 22; i++) {
      s = action(s, { type: 'endTurn' })
      if (s.pendingDraw) {
        s = action(s, { type: 'discard', cardId: s.players[s.active].hand[0].id })
        s = action(s, { type: 'endTurn' })
      }
    }
    expect(s.players[0].capacity).toBe(10)
    expect(s.players[0].essence).toBe(10)
    expect(s.players[1].capacity).toBe(10)
  })
  it('exige descarte de uma carta da mão para concluir a compra', () => {
    let s = action(fresh(), { type: 'endTurn' })
    const p = s.players[1]
    p.hand.push(...p.deck.splice(0, 3))
    const purchased = p.deck[0]
    const discarded = p.hand[3]
    const deckSize = p.deck.length
    s = action(s, { type: 'advance' })
    expect(s.phase).toBe('Compra')
    expect(s.pendingDraw).toEqual(purchased)
    expect(s.players[1].hand).toEqual(p.hand)
    expect(s.players[1].deck).toHaveLength(deckSize - 1)
    expect(s.players[1].ruins).toEqual([])
    invalid(s, { type: 'advance' })
    invalid(s, { type: 'endTurn' })
    invalid(s, { type: 'discard', cardId: purchased.id })
    invalid(s, { type: 'discard', cardId: s.players[0].hand[0].id })
    invalid(s, { type: 'summon', cardId: discarded.id })
    invalid(s, direct)
    const next = action(s, { type: 'discard', cardId: discarded.id })
    expect(next.pendingDraw).toBeNull()
    expect(next.phase).toBe('Compra')
    expect(next.players[1].hand).toHaveLength(8)
    expect(next.players[1].hand[3]).toEqual(purchased)
    expect(next.players[1].ruins).toEqual([discarded])
    expect(next.players[1].deck).toHaveLength(deckSize - 1)
    expect(s.pendingDraw).toEqual(purchased)
    invalid(next, { type: 'discard', cardId: next.players[1].hand[0].id })
    expect(action(next, { type: 'advance' }).phase).toBe('Preparação')
  })
  it('interrompe o encerramento de turno quando o descarte é obrigatório', () => {
    let s = action(fresh(), { type: 'endTurn' })
    const p = s.players[1]
    p.hand.push(...p.deck.splice(0, 3))
    invalid(s, { type: 'discard', cardId: p.hand[0].id })
    s = action(s, { type: 'endTurn' })
    expect(s.phase).toBe('Compra')
    expect(s.active).toBe(1)
    expect(s.turn).toBe(2)
    expect(s.pendingDraw).not.toBeNull()
    s = action(s, { type: 'discard', cardId: p.hand[0].id })
    s = action(s, { type: 'endTurn' })
    expect(s.turn).toBe(3)
    expect(s.active).toBe(0)
  })
  it('resolve esgotamento mesmo com a mão cheia', () => {
    const s = action(fresh(), { type: 'endTurn' })
    const p = s.players[1]
    p.hand.push(...p.deck.splice(0, 3))
    p.deck = []
    const next = action(s, { type: 'advance' })
    expect(next.outcome).toEqual({ kind: 'Esgotamento', winner: 0 })
    expect(next.pendingDraw).toBeNull()
    expect(next.players[1].hand).toHaveLength(8)
  })
  it('invoca, paga, registra resistência e preserva estado original', () => {
    let s = fresh()
    s = action(action(s, { type: 'advance' }), { type: 'advance' })
    const card = s.players[0].hand.find(c => c.definitionId === 'alpha-001')!
    const next = action(s, { type: 'summon', cardId: card.id })
    expect(next.players[0].essence).toBe(0)
    expect(next.players[0].creatures[0]?.resistance).toBe(600)
    expect(next.players[0].hand).toHaveLength(4)
    expect(s.players[0].essence).toBe(1)
  })
  it('recusa invocação fora de fase, carta ausente, custo e campo lotado', () => {
    const s = fresh()
    const card = s.players[0].hand[0]
    invalid(s, { type: 'summon', cardId: card.id })
    s.phase = 'Preparação'
    invalid(s, { type: 'summon', cardId: 'fake' })
    s.players[0].essence = 0
    invalid(s, { type: 'summon', cardId: card.id })
    s.players[0].essence = 10
    s.players[0].creatures.fill(creature('occupied', 'alpha-001', 600))
    invalid(s, { type: 'summon', cardId: card.id })
  })
  it('valida fase, primeiro turno, invocação, alvo, proteção e ataque usado', () => {
    const s = battle()
    invalid(s, direct)
    invalid(s, { ...strike, target: { type: 'creature', id: 'fake' } })
    s.phase = 'Preparação'
    invalid(s, strike)
    s.phase = 'Combate'
    s.turn = 1
    invalid(s, strike)
    s.turn = 3
    s.players[0].creatures[0]!.summonedTurn = 3
    invalid(s, strike)
    s.players[0].creatures[0]!.summonedTurn = 1
    s.players[0].creatures[0]!.attacked = true
    invalid(s, strike)
  })
  it('acumula dano, não causa contra-ataque, destrói e envia às Ruínas', () => {
    const s = battle()
    let next = action(s, strike)
    expect(next.players[1].creatures[0]?.resistance).toBe(120)
    expect(next.players[1].creatures[0]?.maxResistance).toBe(1500)
    expect(next.players[0].creatures[0]?.resistance).toBe(800)
    invalid(next, strike)
    next = action(action(next, { type: 'endTurn' }), { type: 'endTurn' })
    next.phase = 'Combate'
    next = action(next, strike)
    expect(next.players[1].creatures[0]).toBeNull()
    expect(next.players[1].ruins[0].id).toBe('defender')
    expect(next.players[1].core).toBe(5000)
  })
  it('aplica Ruptura apenas sobre dano excedente', () => {
    const s = battle()
    s.players[0].creatures[0] = creature('attacker', 'alpha-003', 2600)
    const next = action(s, strike)
    expect(next.players[1].core).toBe(4100)
    expect(next.players[1].creatures[0]).toBeNull()
  })
  it('ataca diretamente e resolve Dominação, bloqueando ações', () => {
    const s = battle()
    s.players[1].creatures[0] = null
    s.players[1].core = 1000
    const next = action(s, direct)
    expect(next.players[1].core).toBe(0)
    expect(next.outcome).toEqual({ kind: 'Dominação', winner: 0 })
    invalid(next, direct)
    invalid(next, { type: 'advance' })
    invalid(next, { type: 'endTurn' })
  })
  it('perde ao comprar com baralho vazio', () => {
    const s = action(fresh(), { type: 'endTurn' })
    s.players[1].deck = []
    expect(action(s, { type: 'advance' }).outcome).toEqual({ kind: 'Esgotamento', winner: 0 })
  })
  it('resolve empate quando ambos os Núcleos chegam a zero', () => {
    const s = fresh()
    s.players[0].core = 0
    s.players[1].core = 0
    resolveOutcome(s)
    expect(s.outcome).toEqual({ kind: 'Empate' })
  })
  it('simula duelo completo com estratégia de invocação e ataque', () => {
    let s = createGame(experimentalDecks, seeded(9))
    let attacks = 0
    let summons = 0
    for (let step = 0; step < 240 && !s.outcome; step++) {
      const p = s.players[s.active]
      const enemy = s.players[s.active === 0 ? 1 : 0]
      if (s.phase === 'Preparação') {
        for (const card of [...p.hand]) {
          const result = execute(s, { type: 'summon', cardId: card.id })
          if (result.ok) { s = result.state; summons++ }
        }
      }
      if (s.phase === 'Combate') {
        for (const c of p.creatures) {
          if (!c || s.outcome) continue
          const opponent = s.players[enemy.id]
          const target = opponent.creatures.find(Boolean)
          const result = execute(s, { type: 'attack', attackerId: c.id, target: target ? { type: 'creature', id: target.id } : { type: 'core' } })
          if (result.ok) { s = result.state; attacks++ }
        }
      }
      if (s.pendingAbility) s = action(s, { type: 'chooseAbilityTarget' })
      if (s.pendingDraw) s = action(s, { type: 'discard', cardId: s.players[s.active].hand[0].id })
      if (!s.outcome) s = action(s, { type: 'advance' })
    }
    expect(s.outcome).not.toBeNull()
    expect(summons).toBeGreaterThan(0)
    expect(attacks).toBeGreaterThan(0)
  })
})



