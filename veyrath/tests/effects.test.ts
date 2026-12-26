import { describe, expect, it } from 'vitest'
import { alpha, definition, experimentalDecks } from '../src/cards/alpha'
import { createGame, execute } from '../src/engine'
import { currentAttack, currentShield } from '../src/engine/effects/creatures'
import { applyEffect, resumeResolution } from '../src/engine/effects/resolution'
import { effectiveCost } from '../src/engine/effects/spells'
import type { Command, Creature, GameState, Modifier, PlayerId } from '../src/types/game'

const ids = { heal: 'alpha-016', pact: 'alpha-017', boost: 'alpha-018', cleanse: 'alpha-019', dimension: 'alpha-020',
  fury: 'alpha-021', breath: 'alpha-022', protocol: 'alpha-023', astral: 'alpha-024', seal: 'alpha-025' }
function state() {
  const s = createGame(experimentalDecks, () => .2)
  s.turn = 3
  s.phase = 'Preparação'
  s.players[0].essence = 10
  s.players[1].essence = 10
  return s
}
function creature(id: string, definitionId = 'alpha-002', resistance = 1400, maxResistance = 1400): Creature {
  return { id, definitionId, resistance, maxResistance, summonedTurn: 1, attacked: false, modifiers: [] }
}
function inHand(s: GameState, definitionId: string, id: string, owner: PlayerId = s.active) {
  s.players[owner].hand.push({ id, definitionId })
  return id
}
function command(s: GameState, action: Command) {
  const result = execute(s, action)
  if (!result.ok) throw new Error(result.error)
  return result.state
}
function invalid(s: GameState, action: Command) {
  const before = JSON.stringify(s)
  const result = execute(s, action)
  expect(result.ok).toBe(false)
  expect(result.state).toBe(s)
  expect(JSON.stringify(s)).toBe(before)
}
function cast(s: GameState, definitionId: string, targetId?: string, id = definitionId) {
  inHand(s, definitionId, id)
  return command(s, { type: 'cast', cardId: id, targetId })
}
function trap(s: GameState, owner: PlayerId, definitionId: string, slot: number, order = slot, placedTurn = 2) {
  s.players[owner].support[slot] = { id: 'trap-' + owner + '-' + slot, definitionId, placedTurn, order }
}
function battle(attackResistance = 800, defendResistance = 1400) {
  const s = state()
  s.phase = 'Combate'
  s.players[0].creatures[0] = creature('attacker', 'alpha-005', attackResistance, 800)
  s.players[1].creatures[0] = creature('defender', 'alpha-002', defendResistance)
  return s
}
const strike: Command = { type: 'attack', attackerId: 'attacker', target: { type: 'creature', id: 'defender' } }
const direct: Command = { type: 'attack', attackerId: 'attacker', target: { type: 'core' } }

describe('Core Engine 0.2 — magias e efeitos', () => {
  it('registra 25 cartas e inclui todas as magias e armadilhas nos baralhos', () => {
    expect(new Set(alpha.map(c => c.id)).size).toBe(25)
    expect(alpha.filter(c => c.kind === 'spell')).toHaveLength(5)
    expect(alpha.filter(c => c.kind === 'trap')).toHaveLength(5)
    for (const id of Object.values(ids)) expect(experimentalDecks.flat()).toContain(id)
    for (const deck of experimentalDecks) {
      expect(deck).toHaveLength(20)
      for (const id of new Set(deck)) expect(deck.filter(c => c === id).length).toBeLessThanOrEqual(3)
    }
  })
  it('Renascimento recupera até 800 sem ultrapassar resistência máxima', () => {
    const s = state()
    s.players[0].creatures[0] = creature('ally', 'alpha-002', 900)
    const n = cast(s, ids.heal, 'ally')
    expect(n.players[0].creatures[0]?.resistance).toBe(1400)
    expect(n.players[0].essence).toBe(8)
    expect(n.players[0].ruins).toContainEqual({ id: ids.heal, definitionId: ids.heal })
    expect(s.players[0].creatures[0]?.resistance).toBe(900)
  })
  it('bloqueia tipo errado, alvo inexistente/inimigo, custo insuficiente e fase errada', () => {
    const s = state()
    inHand(s, ids.heal, 'spell')
    s.players[1].creatures[0] = creature('enemy')
    s.players[0].creatures[0] = creature('ally')
    invalid(s, { type: 'cast', cardId: 'spell', targetId: 'enemy' })
    invalid(s, { type: 'cast', cardId: 'spell', targetId: 'missing' })
    invalid(s, { type: 'summon', cardId: 'spell' })
    invalid(s, { type: 'setTrap', cardId: 'spell' })
    s.players[0].essence = 1
    invalid(s, { type: 'cast', cardId: 'spell', targetId: 'ally' })
    s.phase = 'Combate'
    s.players[0].essence = 10
    invalid(s, { type: 'cast', cardId: 'spell', targetId: 'ally' })
  })
  it('Pacto sacrifica a aliada e compra duas cartas', () => {
    const s = state()
    s.players[0].creatures[0] = creature('ally')
    const drawn = s.players[0].deck.slice(0, 2)
    const n = cast(s, ids.pact, 'ally')
    expect(n.players[0].creatures[0]).toBeNull()
    expect(n.players[0].ruins.map(c => c.id)).toEqual(['ally', ids.pact])
    expect(n.players[0].hand.slice(-2)).toEqual(drawn)
    expect(n.pendingResolution).toBeNull()
  })
  it('Pacto pausa a segunda compra ao atingir oito cartas', () => {
    const s = state()
    const p = s.players[0]
    p.creatures[0] = creature('ally')
    p.hand.push(...p.deck.splice(0, 2))
    const drawn = p.deck.slice(0, 2)
    const n = cast(s, ids.pact, 'ally')
    expect(n.pendingDraw).toEqual(drawn[1])
    expect(n.players[0].hand).toContainEqual(drawn[0])
    expect(n.players[0].hand).toHaveLength(8)
    expect(n.pendingResolution?.source.id).toBe(ids.pact)
    invalid(n, { type: 'advance' })
    invalid(n, { type: 'endTurn' })
    invalid(n, { type: 'discard', cardId: drawn[1].id })
    const discardId = n.players[0].hand[0].id
    const done = command(n, { type: 'discard', cardId: discardId })
    expect(done.pendingDraw).toBeNull()
    expect(done.pendingResolution).toBeNull()
    expect(done.players[0].hand).toContainEqual(drawn[1])
    expect(done.players[0].ruins.map(c => c.id)).toContain(discardId)
    expect(done.players[0].ruins.map(c => c.id)).toContain(ids.pact)
  })
  it('uma resolução que começa a comprar com mão cheia exige descarte para cada compra', () => {
    const s = state()
    const p = s.players[0]
    p.hand.push(...p.deck.splice(0, 3))
    const [first, second] = p.deck
    s.pendingResolution = { owner: 0, source: { id: 'source', definitionId: ids.pact }, effects: [{ kind: 'draw', count: 2 }] }
    resumeResolution(s)
    expect(s.pendingDraw).toEqual(first)
    expect(s.players[0].hand).toHaveLength(8)
    let n = command(s, { type: 'discard', cardId: p.hand[0].id })
    expect(n.pendingDraw).toEqual(second)
    expect(n.pendingResolution).not.toBeNull()
    expect(n.players[0].hand).toContainEqual(first)
    invalid(n, { type: 'endTurn' })
    n = command(n, { type: 'discard', cardId: n.players[0].hand[1].id })
    expect(n.pendingDraw).toBeNull()
    expect(n.pendingResolution).toBeNull()
    expect(n.players[0].hand).toHaveLength(8)
    expect(n.players[0].hand).toContainEqual(second)
    expect(n.players[0].ruins).toHaveLength(3)
  })
  it('Sobrecarga aumenta o dano de ataque e expira no Encerramento', () => {
    const s = state()
    s.players[0].creatures[0] = creature('attacker', 'alpha-005', 800, 800)
    s.players[1].creatures[0] = creature('defender', 'alpha-003', 2600, 2600)
    // Keep the caster alive for the expiry check and prevent a combat-kill heal.
    s.players[0].creatures[0]!.modifiers!.push({ kind:'shield', amount:1800, expiresTurn:null, negative:false, removable:true })
    let n = cast(s, ids.boost, 'attacker')
    expect(currentAttack(n.players[0].creatures[0]!)).toBe(1800)
    n = command(command(n, { type: 'advance' }), { type: 'advance' })
    n = command(n, strike)
    expect(n.players[1].creatures[0]?.resistance).toBe(800)
    n = command(n, { type: 'advance' })
    expect(n.phase).toBe('Encerramento')
    expect(currentAttack(n.players[0].creatures[0]!)).toBe(1200)
  })
  it('Purificação remove só efeitos negativos removíveis, sem curar dano', () => {
    const s = state()
    const ally = creature('ally', 'alpha-002', 500)
    const positive: Modifier = { kind: 'attack', amount: 600, expiresTurn: 3, negative: false, removable: true }
    const unremovable: Modifier = { kind: 'attack', amount: -100, expiresTurn: 3, negative: true, removable: false }
    ally.modifiers = [positive, { ...unremovable, removable: true }, unremovable]
    s.players[0].creatures[0] = ally
    const n = cast(s, ids.cleanse, 'ally')
    expect(n.players[0].creatures[0]?.modifiers).toEqual([positive, unremovable])
    expect(n.players[0].creatures[0]?.resistance).toBe(500)
    expect(ally.modifiers).toHaveLength(3)
  })
  it('Fluxo custa 2, desconta a primeira magia elegível de cada turno próprio e substitui a anterior', () => {
    let s = state()
    s.players[0].creatures[0] = creature('ally')
    s = cast(s, ids.dimension, undefined, 'flux-a')
    expect(s.players[0].essence).toBe(8)
    expect(s.dimension?.owner).toBe(0)
    expect(effectiveCost(s, 0, definition(ids.heal))).toBe(2)
    s = command(s, { type: 'endTurn' })
    s = command(command(s, { type: 'advance' }), { type: 'advance' })
    s.players[1].essence = 10
    s.players[1].creatures[0] = creature('ally-b')
    expect(effectiveCost(s, 1, definition(ids.heal))).toBe(1)
    expect(effectiveCost(s, 1, definition(ids.dimension))).toBe(2)
    s = cast(s, ids.heal, 'ally-b')
    expect(s.players[1].essence).toBe(9)
    expect(effectiveCost(s, 1, definition(ids.heal))).toBe(2)
    s = cast(s, ids.dimension, undefined, 'flux-b')
    expect(s.dimension?.id).toBe('flux-b')
    expect(s.players[0].ruins).toContainEqual({ id: 'flux-a', definitionId: ids.dimension })
    expect(s.players[1].essence).toBe(7)
    s = command(s, { type: 'endTurn' })
    expect(effectiveCost(s, 0, definition(ids.heal))).toBe(1)
  })
  it('magia anulada com desconto consome a primeira ativação do turno', () => {
    const s = state()
    s.dimension = { id: 'existing-dimension', definitionId: ids.dimension, owner: 1 }
    s.players[0].creatures[0] = creature('ally', 'alpha-002', 900)
    trap(s, 1, ids.seal, 0)
    let n = cast(s, ids.heal, 'ally')
    expect(n.players[0].essence).toBe(9)
    expect(n.players[0].creatures[0]?.resistance).toBe(900)
    expect(effectiveCost(n, 0, definition(ids.heal))).toBe(2)
    trap(n, 1, ids.seal, 1)
    n = cast(n, ids.dimension, undefined, 'cancelled-dimension')
    expect(n.dimension?.id).toBe('existing-dimension')
    expect(n.players[0].ruins.map(c => c.id)).toContain('cancelled-dimension')
  })
  it('verifica empate somente depois de concluir efeitos e descarte pendente', () => {
    const s = state()
    s.players[0].core = 100
    s.players[1].core = 100
    s.players[0].hand.push(...s.players[0].deck.splice(0, 3))
    s.pendingResolution = { owner: 0, source: { id: 'chain', definitionId: ids.pact }, effects: [
      { kind: 'damageCore', target: 'opponent', amount: 100 },
      { kind: 'draw', count: 1 },
      { kind: 'damageCore', target: 'owner', amount: 100 },
    ] }
    resumeResolution(s)
    expect(s.players[1].core).toBe(0)
    expect(s.outcome).toBeNull()
    expect(s.pendingDraw).not.toBeNull()
    const n = command(s, { type: 'discard', cardId: s.players[0].hand[0].id })
    expect(n.outcome).toEqual({ kind: 'Empate' })
    expect(n.pendingResolution).toBeNull()
  })
  it('primitivas de escudo, dano e recuperação de Núcleo respeitam limites', () => {
    const s = state()
    s.players[0].creatures[0] = creature('ally')
    const context = { owner: 0 as const, source: { id: 'fixture', definitionId: ids.heal }, targetId: 'ally' }
    applyEffect(s, { kind: 'shield', target: 'chosen', amount: 500, duration: 0, negative: false, removable: true }, context)
    applyEffect(s, { kind: 'damageCreature', target: 'chosen', amount: 600 }, context)
    expect(s.players[0].creatures[0]?.resistance).toBe(1300)
    expect(s.players[0].creatures[0]?.modifiers).toEqual([])
    applyEffect(s, { kind: 'damageCore', target: 'opponent', amount: 100 }, context)
    expect(s.players[1].core).toBe(4900)
    applyEffect(s, { kind: 'healCore', target: 'opponent', amount: 600 }, context)
    expect(s.players[1].core).toBe(5000)
  })
  it('esgotamento durante Pacto é verificado após descarte e finalização da magia', () => {
    const s = state()
    const p = s.players[0]
    p.creatures[0] = creature('ally')
    p.hand.push(...p.deck.splice(0, 2))
    p.deck = p.deck.slice(0, 1)
    let n = cast(s, ids.pact, 'ally')
    expect(n.outcome).toEqual({ kind: 'Esgotamento', winner: 1 })
    expect(n.pendingResolution).toBeNull()
    expect(n.players[0].ruins.map(c => c.id)).toContain(ids.pact)
    invalid(n, { type: 'advance' })
    // Uma fila que começa com a mão cheia deve esperar o descarte da última carta do baralho.
    const resumed = state()
    resumed.players[0].hand.push(...resumed.players[0].deck.splice(0, 3))
    resumed.players[0].deck = resumed.players[0].deck.slice(0, 1)
    resumed.pendingResolution = { owner: 0, source: { id: 'pact', definitionId: ids.pact }, effects: [{ kind: 'draw', count: 2 }] }
    resumeResolution(resumed)
    expect(resumed.pendingDraw).not.toBeNull()
    expect(resumed.outcome).toBeNull()
    n = command(resumed, { type: 'discard', cardId: resumed.players[0].hand[0].id })
    expect(n.outcome).toEqual({ kind: 'Esgotamento', winner: 1 })
    expect(n.pendingDraw).toBeNull()
    expect(n.pendingResolution).toBeNull()
  })
})
describe('Core Engine 0.2 — armadilhas', () => {
  it('paga ao posicionar e limita três suportes sem revelar nomes no histórico', () => {
    let s = state()
    for (const id of [ids.fury, ids.protocol, ids.astral]) {
      inHand(s, id, id)
      s = command(s, { type: 'setTrap', cardId: id })
    }
    expect(s.players[0].essence).toBe(5)
    expect(s.players[0].support.every(Boolean)).toBe(true)
    expect(s.history.join(' ')).not.toContain('Fúria da Floresta')
    inHand(s, ids.seal, ids.seal)
    invalid(s, { type: 'setTrap', cardId: ids.seal })
    s.phase = 'Combate'
    invalid(s, { type: 'setTrap', cardId: ids.seal })
  })
  it('Fúria causa dano e permite ataque se atacante sobrevive', () => {
    const s = battle()
    trap(s, 1, ids.fury, 0)
    const n = command(s, strike)
    expect(n.players[0].creatures[0]?.resistance).toBe(200)
    expect(n.players[1].creatures[0]?.resistance).toBe(200)
    expect(n.players[1].support[0]).toBeNull()
    expect(n.players[1].ruins[0].definitionId).toBe(ids.fury)
  })
  it('Fúria destrói atacante e cancela ataque, preservando gatilhos inválidos posteriores', () => {
    const s = battle(600)
    trap(s, 1, ids.fury, 1, 0)
    trap(s, 1, ids.protocol, 0, 1)
    const n = command(s, strike)
    expect(n.players[0].creatures[0]).toBeNull()
    expect(n.players[1].creatures[0]?.resistance).toBe(1400)
    expect(n.players[1].support[0]?.definitionId).toBe(ids.protocol)
    expect(n.history).toContain('Ataque cancelado.')
  })
  it('Protocolo reduz dano em até 800 e é consumido apenas quando tem efeito', () => {
    const s = battle()
    trap(s, 1, ids.protocol, 0, 0)
    trap(s, 1, ids.protocol, 1, 1)
    trap(s, 1, ids.protocol, 2, 2)
    const n = command(s, strike)
    expect(n.players[1].creatures[0]?.resistance).toBe(1400)
    expect(n.players[1].support.map(c => c?.definitionId ?? null)).toEqual([null, null, ids.protocol])
  })
  it('Último Suspiro causa dano após destruição e pode destruir o atacante', () => {
    const s = battle(500, 1000)
    trap(s, 1, ids.breath, 0)
    trap(s, 1, ids.breath, 1)
    const n = command(s, strike)
    expect(n.players[0].creatures[0]).toBeNull()
    expect(n.players[1].creatures[0]).toBeNull()
    expect(n.players[1].support[0]).toBeNull()
    expect(n.players[1].support[1]?.definitionId).toBe(ids.breath)
  })
  it('Último Suspiro reduz a RES atual do atacante sobrevivente e concede Ressonância ao defensor', () => {
    const s = battle(800, 1000)
    trap(s, 1, ids.breath, 0)
    const n = command(s, strike)
    expect(n.players[0].creatures[0]?.resistance).toBe(300)
    expect(n.players[0].creatures[0]?.maxResistance).toBe(800)
    expect(n.players[1].creatures[0]).toBeNull()
    expect(n.players[1].support[0]).toBeNull()
    expect(n.players[1].resonance).toBe(1)
    expect(n.history).toContain('Malzeth, Ceifador do Vazio · RES 800 → 300.')
    expect(s.players[0].creatures[0]?.resistance).toBe(800)
  })
  it.each([[400, 700, 0], [500, 800, 0], [600, 800, 100]])('Último Suspiro respeita escudo de %i', (shield, resistance, remainingShield) => {
    const s = battle(800, 1000)
    s.players[0].creatures[0]!.modifiers = [{ kind: 'shield', amount: shield, expiresTurn: null, negative: false, removable: true }]
    trap(s, 1, ids.breath, 0)
    const n = command(s, strike)
    expect(n.players[0].creatures[0]?.resistance).toBe(resistance)
    expect(currentShield(n.players[0].creatures[0]!)).toBe(remainingShield)
    expect(n.players[1].support[0]).toBeNull()
    expect(n.players[1].resonance).toBe(1)
    expect(n.history).toContain('Malzeth, Ceifador do Vazio · RES 800 → ' + resistance + '.')
  })
  it('Último Suspiro permanece oculto quando o defensor sobrevive ao ataque', () => {
    const s = battle(800, 1400)
    trap(s, 1, ids.breath, 0)
    const n = command(s, strike)
    expect(n.players[0].creatures[0]?.resistance).toBe(800)
    expect(n.players[1].creatures[0]?.resistance).toBe(200)
    expect(n.players[1].support[0]?.definitionId).toBe(ids.breath)
    expect(n.players[1].resonance).toBe(0)
  })
  it('Intervenção cancela ataque direto e consome o ataque, mantém segunda armadilha', () => {
    const s = battle()
    s.players[1].creatures[0] = null
    trap(s, 1, ids.astral, 0)
    trap(s, 1, ids.astral, 1)
    const n = command(s, direct)
    expect(n.players[1].core).toBe(5000)
    expect(n.players[0].creatures[0]?.attacked).toBe(true)
    expect(n.players[1].support[0]).toBeNull()
    expect(n.players[1].support[1]?.definitionId).toBe(ids.astral)
    invalid(n, direct)
  })
  it('Selo anula magia antes de sacrifício, sem devolver custo, e mantém segundo selo', () => {
    const s = state()
    s.players[0].creatures[0] = creature('ally')
    trap(s, 1, ids.seal, 0)
    trap(s, 1, ids.seal, 1)
    const n = cast(s, ids.pact, 'ally')
    expect(n.players[0].creatures[0]?.id).toBe('ally')
    expect(n.players[0].essence).toBe(8)
    expect(n.players[0].spellsActivated).toBe(1)
    expect(n.players[0].ruins).toContainEqual({ id: ids.pact, definitionId: ids.pact })
    expect(n.players[1].support[0]).toBeNull()
    expect(n.players[1].support[1]?.definitionId).toBe(ids.seal)
  })
  it('armadilhas recém-posicionadas e do jogador atacante não ativam', () => {
    const s = battle()
    trap(s, 1, ids.fury, 0, 0, 3)
    trap(s, 0, ids.fury, 0)
    const n = command(s, strike)
    expect(n.players[0].creatures[0]?.resistance).toBe(800)
    expect(n.players[1].creatures[0]?.resistance).toBe(200)
    expect(n.players[0].support[0]).not.toBeNull()
    expect(n.players[1].support[0]).not.toBeNull()
  })
  it('respeita ordem de entrada mesmo com espaços fora de ordem', () => {
    const s = battle(600)
    trap(s, 1, ids.protocol, 2, 0)
    trap(s, 1, ids.fury, 0, 1)
    const n = command(s, strike)
    expect(n.players[1].ruins.map(c => c.definitionId)).toEqual([ids.protocol, ids.fury])
    expect(n.players[0].creatures[0]).toBeNull()
    expect(n.players[1].creatures[0]?.resistance).toBe(1400)
  })
  it('finaliza Dominação apenas após Último Suspiro em ataque com Ruptura', () => {
    const s = battle(500, 1000)
    s.players[0].creatures[0] = creature('attacker', 'alpha-003', 500, 2600)
    s.players[1].core = 1000
    trap(s, 1, ids.breath, 0)
    const n = command(s, strike)
    expect(n.players[1].core).toBe(0)
    // Predador Ancestral recupera 500 antes do dano de Último Suspiro.
    expect(n.players[0].creatures[0]?.resistance).toBe(500)
    expect(n.players[1].support[0]).toBeNull()
    expect(n.outcome).toEqual({ kind: 'Dominação', winner: 0 })
    expect(n.history.indexOf('Armadilha ativada: Último Suspiro.')).toBeLessThan(n.history.indexOf('Dominação'))
  })
  it('simula duelo completo com magias e armadilhas pelos comandos públicos', () => {
    let seed = 17
    const random = () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296 }
    let s = createGame(experimentalDecks, random)
    let casts = 0, traps = 0, attacks = 0
    for (let step = 0; step < 350 && !s.outcome; step++) {
      const p = s.players[s.active]
      if (s.pendingAbility) {
        s = command(s, { type: 'chooseAbilityTarget' })
        continue
      }
      if (s.pendingDraw) {
        s = command(s, { type: 'discard', cardId: p.hand[0].id })
        continue
      }
      if (s.phase === 'Preparação') {
        for (const instance of p.hand) {
          const card = definition(instance.definitionId)
          const ally = s.players[s.active].creatures.find(Boolean)
          const action: Command = card.kind === 'creature' ? { type: 'summon', cardId: instance.id }
            : card.kind === 'trap' ? { type: 'setTrap', cardId: instance.id }
            : { type: 'cast', cardId: instance.id, targetId: card.target === 'ally' ? ally?.id : undefined }
          const result = execute(s, action)
          if (result.ok) {
            s = result.state
            if (card.kind === 'spell') casts++
            if (card.kind === 'trap') traps++
          }
          if (s.pendingDraw || s.pendingAbility || s.outcome) break
        }
      } else if (s.phase === 'Combate') {
        for (const c of p.creatures) {
          if (!c || s.outcome) continue
          const enemy = s.players[s.active === 0 ? 1 : 0]
          const target = enemy.creatures.find(Boolean)
          const result = execute(s, { type: 'attack', attackerId: c.id, target: target ? { type: 'creature', id: target.id } : { type: 'core' } })
          if (result.ok) { s = result.state; attacks++ }
        }
      }
      if (!s.outcome && !s.pendingDraw && !s.pendingAbility) s = command(s, { type: 'advance' })
    }
    expect(s.outcome).not.toBeNull()
    expect(casts).toBeGreaterThan(0)
    expect(traps).toBeGreaterThan(0)
    expect(attacks).toBeGreaterThan(0)
    expect(s.history.some(line => line.includes('Armadilha ativada:'))).toBe(true)
  })
})




