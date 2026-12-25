import { describe, expect, it } from 'vitest'
import { alpha, creatureDefinition, definition, experimentalDecks } from '../src/cards/alpha'
import { createGame, execute } from '../src/engine'
import { abilitiesBlocked, currentAttack, currentShield } from '../src/engine/effects/creatures'
import { abilityTargets, abilityUses, processAbilityEvents, resolveCreatureAttackProtections } from '../src/engine/effects/abilities'
import { applyEffect } from '../src/engine/effects/resolution'
import type { Command, Creature, GameState, PlayerId } from '../src/types/game'

function fresh(): GameState {
  const s = createGame(experimentalDecks, () => 0)
  s.turn = 3
  s.phase = 'Preparação'
  for (const p of s.players) { p.essence = 10; p.capacity = 10; p.hand = [] }
  return s
}
function creature(id: string, definitionId: string, resistance?: number, order = 0): Creature {
  const card = creatureDefinition(definitionId)
  return { id, definitionId, resistance: resistance ?? card.resistance, maxResistance: card.resistance,
    summonedTurn: 1, modifiers: [], attacked: false, order }
}
function field(s: GameState, owner: PlayerId, slot: number, definitionId: string, id: string, resistance?: number): Creature {
  const c = creature(id, definitionId, resistance, s.nextTrapOrder++)
  s.players[owner].creatures[slot] = c
  return c
}
function command(s: GameState, action: Command): GameState {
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
function summon(s: GameState, definitionId: string, id: string): GameState {
  s.players[s.active].hand.push({ id, definitionId })
  return command(s, { type: 'summon', cardId: id })
}
function cast(s: GameState, definitionId: string, id: string, targetId?: string): GameState {
  s.players[s.active].hand.push({ id, definitionId })
  return command(s, { type: 'cast', cardId: id, targetId })
}
function endPhase(s: GameState): GameState {
  s.phase = 'Combate'
  return command(s, { type: 'advance' })
}
function attack(s: GameState, attackerId: string, targetId: string): GameState {
  s.phase = 'Combate'
  return command(s, { type: 'attack', attackerId, target: { type: 'creature', id: targetId } })
}
function block(c: Creature, turn: number) {
  c.modifiers!.push({ kind: 'abilityBlock', expiresTurn: turn, negative: true, removable: true })
}
function trap(s: GameState, owner: PlayerId, slot: number, definitionId: string) {
  s.players[owner].support[slot] = { id: 'trap-' + owner + '-' + slot, definitionId, placedTurn: s.turn - 1, order: s.nextTrapOrder++ }
}

describe('Core Engine 0.3 — habilidades Primordiais', () => {
  it('registra quinze habilidades únicas e disponibiliza todas as criaturas nos baralhos', () => {
    const creatures = alpha.filter(c => c.kind === 'creature')
    expect(creatures).toHaveLength(15)
    expect(new Set(creatures.map(c => c.ability.id)).size).toBe(15)
    for (const c of creatures) expect(experimentalDecks.flat()).toContain(c.id)
  })
  it('Tharok regenera no próprio Encerramento, respeitando o máximo', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-001', 'ally', 500)
    field(s, 1, 0, 'alpha-001', 'enemy', 200)
    const n = endPhase(s)
    expect(n.players[0].creatures[0]?.resistance).toBe(600)
    expect(n.players[1].creatures[0]?.resistance).toBe(200)
    expect(s.players[0].creatures[0]?.resistance).toBe(500)
  })
  it('Sylvara cura outras Primordiais, excluindo a si e as demais facções', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-002', 'sylvara', 500)
    field(s, 0, 1, 'alpha-003', 'dragon', 1200)
    field(s, 0, 2, 'alpha-004', 'abyss', 100)
    field(s, 1, 0, 'alpha-003', 'enemy', 1000)
    const n = endPhase(s)
    expect(n.players[0].creatures.map(c => c?.resistance)).toEqual([500, 1500, 100, undefined, undefined])
    expect(n.players[1].creatures[0]?.resistance).toBe(1000)
  })
  it('Vaelthar cura 500 apenas ao destruir e Ruptura considera o escudo', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-003', 'dragon', 2400)
    const defender = field(s, 1, 0, 'alpha-008', 'vektor', 800)
    defender.modifiers!.push({ kind: 'shield', amount: 400, expiresTurn: null, negative: false, removable: true })
    const n = attack(s, 'dragon', 'vektor')
    expect(n.players[0].creatures[0]?.resistance).toBe(2600)
    expect(n.players[1].core).toBe(3440)
    expect(n.players[1].creatures[0]).toBeNull()
  })
  it('Vaelthar bloqueado não regenera nem causa Ruptura', () => {
    const s = fresh()
    const dragon = field(s, 0, 0, 'alpha-003', 'dragon', 1000)
    block(dragon, 4)
    field(s, 1, 0, 'alpha-001', 'prey')
    const n = attack(s, 'dragon', 'prey')
    expect(n.players[0].creatures[0]?.resistance).toBe(1000)
    expect(n.players[1].core).toBe(5000)
  })
})
describe('Core Engine 0.3 — habilidades Abissais', () => {
  it('Vornek ganha ATQ permanente por sacrifícios de outras aliadas, até duas vezes por turno', () => {
    let s = fresh()
    field(s, 0, 0, 'alpha-004', 'vornek')
    for (let i = 1; i <= 3; i++) {
      field(s, 0, i, 'alpha-001', 'victim-' + i)
      s = cast(s, 'alpha-017', 'pact-' + i, 'victim-' + i)
    }
    expect(currentAttack(s.players[0].creatures[0]!)).toBe(900)
    expect(abilityUses(s, 0, s.players[0].creatures[0]!)).toBe(2)
    s = endPhase(s)
    expect(currentAttack(s.players[0].creatures[0]!)).toBe(900)
    s = command(s, { type: 'advance' })
    s = command(s, { type: 'endTurn' })
    s.phase = 'Preparação'
    s.players[0].essence = 10
    field(s, 0, 1, 'alpha-001', 'later')
    s = cast(s, 'alpha-017', 'pact-later', 'later')
    expect(currentAttack(s.players[0].creatures[0]!)).toBe(1100)
  })
  it('Vornek não recebe bônus por destruição, Vazio ou descarte', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-004', 'vornek')
    field(s, 0, 1, 'alpha-001', 'ally')
    field(s, 1, 0, 'alpha-005', 'killer')
    s.active = 1
    let n = attack(s, 'killer', 'ally')
    expect(currentAttack(n.players[0].creatures[0]!)).toBe(500)
    field(n, 0, 1, 'alpha-001', 'new')
    applyEffect(n, { kind: 'banish', target: 'chosen' }, { owner: 1, source: { id: 'x', definitionId: 'alpha-012' }, targetId: 'new' })
    processAbilityEvents(n)
    expect(currentAttack(n.players[0].creatures[0]!)).toBe(500)
    n.active = 0
    n.pendingDraw = { id: 'draw', definitionId: 'alpha-002' }
    n.players[0].hand.push({ id: 'discard', definitionId: 'alpha-001' })
    n = command(n, { type: 'discard', cardId: 'discard' })
    expect(currentAttack(n.players[0].creatures[0]!)).toBe(500)
  })
  it('Malzeth causa 400 ao Núcleo adversário quando destruído em combate, inclusive por Fúria', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-003', 'killer')
    field(s, 1, 0, 'alpha-005', 'malzeth')
    const n = attack(s, 'killer', 'malzeth')
    expect(n.players[0].core).toBe(4600)
    const trapState = fresh()
    field(trapState, 0, 0, 'alpha-005', 'malzeth', 600)
    field(trapState, 1, 0, 'alpha-002', 'defender')
    trap(trapState, 1, 0, 'alpha-021')
    const after = attack(trapState, 'malzeth', 'defender')
    expect(after.players[0].creatures[0]).toBeNull()
    expect(after.players[1].core).toBe(4600)
    expect(after.players[1].creatures[0]?.resistance).toBe(1400)
  })
  it('Malzeth não ativa por sacrifício ou dano de habilidade na Preparação', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-005', 'malzeth')
    const n = cast(s, 'alpha-017', 'pact', 'malzeth')
    expect(n.players[1].core).toBe(5000)
    const t = fresh()
    field(t, 0, 0, 'alpha-015', 'mage')
    field(t, 1, 0, 'alpha-005', 'malzeth')
    t.players[0].resonance = 2
    const done = command(t, { type: 'activateAbility', sourceId: 'mage', targetId: 'malzeth' })
    expect(done.players[0].core).toBe(5000)
    expect(done.players[1].creatures[0]).toBeNull()
  })
  it('Nharvok ressuscita criatura de custo até 3 sem custo extra, com atributos originais e gatilho de invocação', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-006', 'nharvok')
    const former = { ...creature('krx', 'alpha-007', 100), modifiers: [{ kind: 'attack', amount: 300, expiresTurn: null, negative: false, removable: false } as const] }
    s.players[0].ruins.push(former, { id: 'extra', definitionId: 'alpha-001' }, { id: 'expensive', definitionId: 'alpha-003' })
    s.players[0].void.push({ id: 'void', definitionId: 'alpha-013' })
    s.players[1].ruins.push({ id: 'enemy', definitionId: 'alpha-001' })
    s.players[0].essence = 3
    invalid(s, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'expensive' })
    invalid(s, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'void' })
    invalid(s, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'enemy' })
    const n = command(s, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'krx' })
    const returned = n.players[0].creatures[1]!
    expect([returned.id, returned.resistance, returned.maxResistance, currentAttack(returned)]).toEqual(['krx', 600, 600, 300])
    expect(returned.modifiers).toEqual([])
    expect(returned.summonedTurn).toBe(n.turn)
    expect(n.players[0].essence).toBe(4)
    expect(n.players[0].ruins.map(c => c.id)).toEqual(['extra', 'expensive'])
    invalid(n, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'extra' })
    n.phase = 'Combate'
    invalid(n, { type: 'attack', attackerId: 'krx', target: { type: 'core' } })
  })
  it('Nharvok exige espaço, Preparação e habilidade desbloqueada', () => {
    const s = fresh()
    const source = field(s, 0, 0, 'alpha-006', 'nharvok')
    s.players[0].ruins.push({ id: 'ally', definitionId: 'alpha-001' })
    for (let i = 1; i < 5; i++) field(s, 0, i, 'alpha-001', 'occupied-' + i)
    invalid(s, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'ally' })
    s.players[0].creatures[4] = null
    s.phase = 'Combate'
    invalid(s, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'ally' })
    s.phase = 'Preparação'
    block(source, 4)
    invalid(s, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'ally' })
  })
})
describe('Core Engine 0.3 — habilidades Tecnológicas', () => {
  it('KRX recupera uma Essência, limitada à capacidade, com limite compartilhado', () => {
    let s = fresh()
    s.players[0].capacity = 3
    s.players[0].essence = 3
    s = summon(s, 'alpha-007', 'krx-1')
    expect(s.players[0].essence).toBe(3)
    s = summon(s, 'alpha-007', 'krx-2')
    expect(s.players[0].essence).toBe(2)
    expect(abilityUses(s, 0, s.players[0].creatures[1]!)).toBe(1)
    s = command(s, { type: 'endTurn' })
    s.phase = 'Preparação'
    s.players[1].capacity = 3
    s.players[1].essence = 3
    s = summon(s, 'alpha-007', 'enemy-krx')
    expect(s.players[1].essence).toBe(3)
  })
  it('Vektor recebe escudo na Renovação própria, absorve dano e o substitui na próxima Renovação', () => {
    let s = fresh()
    field(s, 0, 0, 'alpha-008', 'vektor')
    s.active = 1
    s.phase = 'Encerramento'
    s = command(s, { type: 'advance' })
    expect(currentShield(s.players[0].creatures[0]!)).toBe(400)
    applyEffect(s, { kind: 'damageCreature', target: 'chosen', amount: 150 }, { owner: 1, source: { id: 'x', definitionId: 'alpha-015' }, targetId: 'vektor' })
    expect(currentShield(s.players[0].creatures[0]!)).toBe(250)
    expect(s.players[0].creatures[0]?.resistance).toBe(1300)
    s = command(s, { type: 'endTurn' })
    s = command(s, { type: 'endTurn' })
    expect(currentShield(s.players[0].creatures[0]!)).toBe(400)
    applyEffect(s, { kind: 'damageCreature', target: 'chosen', amount: 600 }, { owner: 1, source: { id: 'x', definitionId: 'alpha-015' }, targetId: 'vektor' })
    expect(currentShield(s.players[0].creatures[0]!)).toBe(0)
    expect(s.players[0].creatures[0]?.resistance).toBe(1100)
  })
  it('Omega suspende resolução, valida alvo e bloqueia até Encerramento adversário preservando modificadores', () => {
    let s = fresh()
    const target = field(s, 1, 0, 'alpha-008', 'target')
    target.modifiers!.push({ kind: 'shield', amount: 250, expiresTurn: null, negative: false, removable: true })
    field(s, 0, 0, 'alpha-001', 'ally')
    s = summon(s, 'alpha-009', 'omega')
    expect(s.pendingAbility?.sourceId).toBe('omega')
    invalid(s, { type: 'advance' })
    invalid(s, { type: 'chooseAbilityTarget', targetId: 'ally' })
    s = command(s, { type: 'chooseAbilityTarget', targetId: 'target' })
    expect(s.pendingAbility).toBeNull()
    expect(abilitiesBlocked(s.players[1].creatures[0]!)).toBe(true)
    expect(currentShield(s.players[1].creatures[0]!)).toBe(250)
    s = command(s, { type: 'endTurn' })
    expect(currentShield(s.players[1].creatures[0]!)).toBe(250)
    expect(abilitiesBlocked(s.players[1].creatures[0]!)).toBe(true)
    s = endPhase(s)
    expect(abilitiesBlocked(s.players[1].creatures[0]!)).toBe(false)
  })
  it('Purificação remove bloqueio e permite ativar novamente habilidade manual', () => {
    let s = fresh()
    field(s, 1, 0, 'alpha-015', 'target')
    field(s, 0, 0, 'alpha-001', 'enemy')
    s = summon(s, 'alpha-009', 'omega')
    s = command(s, { type: 'chooseAbilityTarget', targetId: 'target' })
    s = command(s, { type: 'endTurn' })
    s.phase = 'Preparação'
    s.players[1].resonance = 2
    s.players[1].essence = 10
    invalid(s, { type: 'activateAbility', sourceId: 'target', targetId: 'enemy' })
    s = cast(s, 'alpha-019', 'cleanse', 'target')
    expect(abilitiesBlocked(s.players[1].creatures[0]!)).toBe(false)
    s = command(s, { type: 'activateAbility', sourceId: 'target', targetId: 'enemy' })
    expect(s.players[0].creatures[0]).toBeNull()
  })
  it('habilidades opcionais não suspendem se não houver alvo; permitem dispensar quando há', () => {
    let s = summon(fresh(), 'alpha-009', 'omega')
    expect(s.pendingAbility).toBeNull()
    s = fresh()
    field(s, 1, 0, 'alpha-001', 'enemy')
    s = summon(s, 'alpha-009', 'omega')
    s = command(s, { type: 'chooseAbilityTarget' })
    expect(s.pendingAbility).toBeNull()
    expect(abilitiesBlocked(s.players[1].creatures[0]!)).toBe(false)
  })
})
describe('Core Engine 0.3 — habilidades Celestiais', () => {
  it('Aelion recupera 300 de Núcleo ao ser invocado, até 5000', () => {
    let s = fresh()
    s.players[0].core = 4500
    s = summon(s, 'alpha-010', 'aelion-1')
    expect(s.players[0].core).toBe(4800)
    s = summon(s, 'alpha-010', 'aelion-2')
    expect(s.players[0].core).toBe(5000)
  })
  it.each([['alpha-011', 200], ['alpha-033', 300]] as const)(
    '%s reduz o dano de ataque a outra criatura aliada em até %i',
    (definitionId, reduction) => {
      const s = fresh()
      field(s, 0, 0, 'alpha-013', 'attacker')
      const source = field(s, 1, 0, definitionId, 'protector')
      const target = field(s, 1, 1, 'alpha-002', 'target')
      const n = attack(s, 'attacker', 'target')
      expect(n.players[1].creatures[1]?.resistance).toBe(target.resistance - Math.max(0, 400 - reduction))
      expect(abilityUses(n, 1, source)).toBe(1)
    },
  )
  it('acumula fontes de tipos diferentes e permite que uma fonte proteja outra', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-013', 'attacker')
    const seraphys = field(s, 1, 0, 'alpha-011', 'seraphys')
    const elytron = field(s, 1, 1, 'alpha-033', 'elytron')
    const target = field(s, 1, 2, 'alpha-009', 'target')
    const n = attack(s, 'attacker', 'target')
    expect(n.players[1].creatures[2]?.resistance).toBe(target.resistance)
    expect(abilityUses(n, 1, seraphys)).toBe(1)
    expect(abilityUses(n, 1, elytron)).toBe(1)

    const mutual = fresh()
    field(mutual, 0, 0, 'alpha-013', 'attacker')
    const source = field(mutual, 1, 0, 'alpha-011', 'seraphys')
    const protectedSource = field(mutual, 1, 1, 'alpha-033', 'elytron')
    const result = attack(mutual, 'attacker', 'elytron')
    expect(result.players[1].creatures[1]?.resistance).toBe(protectedSource.resistance - 200)
    expect(abilityUses(result, 1, source)).toBe(1)
    expect(abilityUses(result, 1, protectedSource)).toBe(0)
  })
  it('acumula proteções de múltiplas instâncias da mesma habilidade', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-003', 'attacker')
    const first = field(s, 1, 0, 'alpha-011', 'seraphys-1')
    const second = field(s, 1, 1, 'alpha-011', 'seraphys-2')
    field(s, 1, 2, 'alpha-002', 'target', 3000)
    const n = attack(s, 'attacker', 'target')
    expect(n.players[1].creatures[2]?.resistance).toBe(1000)
    expect(abilityUses(n, 1, first)).toBe(1)
    expect(abilityUses(n, 1, second)).toBe(1)
  })
  it('limita cada instância por turno global e renova o limite no turno seguinte', () => {
    let s = fresh()
    field(s, 0, 0, 'alpha-013', 'attacker-1')
    field(s, 0, 1, 'alpha-013', 'attacker-2')
    field(s, 0, 2, 'alpha-013', 'attacker-3')
    const source = field(s, 1, 0, 'alpha-011', 'seraphys')
    const target1 = field(s, 1, 1, 'alpha-002', 'target-1')
    const target2 = field(s, 1, 2, 'alpha-002', 'target-2')
    const target3 = field(s, 1, 3, 'alpha-002', 'target-3')
    s = attack(s, 'attacker-1', 'target-1')
    s = attack(s, 'attacker-2', 'target-2')
    expect(s.players[1].creatures[1]?.resistance).toBe(target1.resistance - 200)
    expect(s.players[1].creatures[2]?.resistance).toBe(target2.resistance - 400)
    expect(abilityUses(s, 1, s.players[1].creatures[0]!)).toBe(1)
    s.turn++
    s = attack(s, 'attacker-3', 'target-3')
    expect(s.players[1].creatures[3]?.resistance).toBe(target3.resistance - 200)
    expect(abilityUses(s, 1, s.players[1].creatures[0]!)).toBe(1)
    expect(source.id).toBe('seraphys')
  })
  it.each(['alpha-011', 'alpha-033'] as const)('%s não protege a si mesma', definitionId => {
    const s = fresh()
    field(s, 0, 0, 'alpha-013', 'attacker')
    const target = field(s, 1, 0, definitionId, 'target')
    const n = attack(s, 'attacker', 'target')
    expect(n.players[1].creatures[0]?.resistance).toBe(target.resistance - 400)
    expect(abilityUses(n, 1, target)).toBe(0)
  })
  it('ignora fontes bloqueadas e não consome proteções além do dano necessário', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-013', 'attacker')
    const blocked = field(s, 1, 0, 'alpha-011', 'blocked')
    const active = field(s, 1, 1, 'alpha-033', 'active')
    const target = field(s, 1, 2, 'alpha-002', 'target')
    block(blocked, s.turn + 1)
    const n = attack(s, 'attacker', 'target')
    expect(n.players[1].creatures[2]?.resistance).toBe(target.resistance - 100)
    expect(abilityUses(n, 1, blocked)).toBe(0)
    expect(abilityUses(n, 1, active)).toBe(1)

    const short = fresh()
    const first = field(short, 1, 0, 'alpha-011', 'first')
    const second = field(short, 1, 1, 'alpha-033', 'second')
    const third = field(short, 1, 2, 'alpha-011', 'third')
    const event = { type: 'creatureAttacked', actor: 0, defenderId: 'target', damage: 100, cancelled: false } as const
    resolveCreatureAttackProtections(short, 1, event)
    expect(event.damage).toBe(0)
    expect(abilityUses(short, 1, first)).toBe(1)
    expect(abilityUses(short, 1, second)).toBe(0)
    expect(abilityUses(short, 1, third)).toBe(0)
  })
  it('não consome proteção após cancelamento, destruição prévia do atacante ou dano independente', () => {
    const cancelled = fresh()
    const source = field(cancelled, 1, 0, 'alpha-011', 'seraphys')
    const event = { type: 'creatureAttacked', actor: 0, defenderId: 'target', damage: 500, cancelled: true } as const
    resolveCreatureAttackProtections(cancelled, 1, event)
    expect(abilityUses(cancelled, 1, source)).toBe(0)

    const trapped = fresh()
    field(trapped, 0, 0, 'alpha-013', 'attacker').resistance = 500
    const protector = field(trapped, 1, 0, 'alpha-011', 'protector')
    const target = field(trapped, 1, 1, 'alpha-002', 'target')
    trap(trapped, 1, 0, 'alpha-021')
    const afterTrap = attack(trapped, 'attacker', 'target')
    expect(afterTrap.players[0].creatures[0]).toBeNull()
    expect(afterTrap.players[1].creatures[1]?.resistance).toBe(target.resistance)
    expect(abilityUses(afterTrap, 1, protector)).toBe(0)

    const independent = fresh()
    const guardian = field(independent, 1, 0, 'alpha-011', 'guardian')
    const victim = field(independent, 1, 1, 'alpha-002', 'victim')
    const victimResistance = victim.resistance
    applyEffect(independent, { kind: 'damageCreature', target: 'chosen', amount: 500 },
      { owner: 0, source: { id: 'spell', definitionId: 'alpha-015' }, targetId: victim.id })
    expect(independent.players[1].creatures[1]?.resistance).toBe(victimResistance - 500)
    expect(abilityUses(independent, 1, guardian)).toBe(0)
  })
  it('não protege contra ataques diretos nem contra Dano de Retorno', () => {
    const direct = fresh()
    field(direct, 0, 0, 'alpha-003', 'attacker')
    const seraphys = field(direct, 1, 0, 'alpha-011', 'seraphys')
    direct.phase = 'Combate'
    invalid(direct, { type: 'attack', attackerId: 'attacker', target: { type: 'core' } })
    direct.players[1].creatures[0] = null
    const coreHit = command(direct, { type: 'attack', attackerId: 'attacker', target: { type: 'core' } })
    expect(coreHit.players[1].core).toBe(2600)
    expect(abilityUses(coreHit, 1, seraphys)).toBe(0)

    const returned = fresh()
    const attacker = field(returned, 0, 0, 'alpha-013', 'attacker')
    const guardian = field(returned, 0, 1, 'alpha-011', 'guardian')
    field(returned, 1, 0, 'alpha-003', 'defender')
    const afterReturn = attack(returned, attacker.id, 'defender')
    expect(afterReturn.players[0].creatures[0]).toBeNull()
    expect(abilityUses(afterReturn, 0, guardian)).toBe(0)
  })
  it('Elyzhar remove criatura com até 1000 RES ao Vazio, sem Legado ou Fome de Almas', () => {
    let s = fresh()
    field(s, 1, 0, 'alpha-005', 'malzeth')
    field(s, 1, 1, 'alpha-002', 'too-high', 1001)
    field(s, 1, 2, 'alpha-004', 'vornek')
    s = summon(s, 'alpha-012', 'elyzhar')
    invalid(s, { type: 'chooseAbilityTarget', targetId: 'too-high' })
    s = command(s, { type: 'chooseAbilityTarget', targetId: 'malzeth' })
    expect(s.players[1].void).toEqual([{ id: 'malzeth', definitionId: 'alpha-005' }])
    expect(s.players[1].ruins).toEqual([])
    expect(s.players[0].core).toBe(5000)
    expect(currentAttack(s.players[1].creatures[2]!)).toBe(500)
    s.active = 1
    field(s, 1, 0, 'alpha-006', 'nharvok')
    invalid(s, { type: 'activateAbility', sourceId: 'nharvok', targetId: 'malzeth' })
  })
  it('Elyzhar prossegue sem seleção quando todos os alvos têm mais de 1000 RES', () => {
    const s = fresh()
    field(s, 1, 0, 'alpha-002', 'enemy')
    const n = summon(s, 'alpha-012', 'elyzhar')
    expect(n.pendingAbility).toBeNull()
    expect(n.players[1].creatures[0]?.id).toBe('enemy')
  })
})
describe('Core Engine 0.3 — habilidades Arcanas e encadeamento', () => {
  it('Zyren gera uma Ressonância por invocação, limitada a dez', () => {
    let s = fresh()
    s.players[0].resonance = 9
    s = summon(s, 'alpha-013', 'zyren-1')
    expect(s.players[0].resonance).toBe(10)
    s = summon(s, 'alpha-013', 'zyren-2')
    expect(s.players[0].resonance).toBe(10)
  })
  it('Nyxara considera primeira magia bem-sucedida, não a primeira ativada; magia anulada não gera', () => {
    let s = fresh()
    field(s, 0, 0, 'alpha-014', 'nyxara')
    trap(s, 1, 0, 'alpha-025')
    s = cast(s, 'alpha-020', 'cancelled')
    expect(s.players[0].resonance).toBe(0)
    expect(s.players[0].spellsResolved).toBe(0)
    s = cast(s, 'alpha-020', 'first-success')
    expect(s.players[0].resonance).toBe(2)
    s = cast(s, 'alpha-016', 'second-success', 'nyxara')
    expect(s.players[0].resonance).toBe(2)
    s = command(s, { type: 'endTurn' })
    s = command(s, { type: 'endTurn' })
    s.phase = 'Preparação'
    s.players[0].essence = 10
    s = cast(s, 'alpha-016', 'new-turn', 'nyxara')
    expect(s.players[0].resonance).toBe(4)
  })
  it('Nyxara só gera após Pacto resolver a compra pendente', () => {
    let s = fresh()
    field(s, 0, 0, 'alpha-014', 'nyxara')
    field(s, 0, 1, 'alpha-001', 'victim')
    s.players[0].hand = s.players[0].deck.splice(0, 7)
    s = cast(s, 'alpha-017', 'pact', 'victim')
    expect(s.pendingDraw).not.toBeNull()
    expect(s.players[0].resonance).toBe(1)
    s = command(s, { type: 'discard', cardId: s.players[0].hand[0].id })
    expect(s.pendingResolution).toBeNull()
    expect(s.players[0].resonance).toBe(3)
  })
  it('Zhaevor exige Ressonância, alvo inimigo, Preparação e limita cada instância', () => {
    let s = fresh()
    field(s, 0, 0, 'alpha-015', 'mage')
    field(s, 0, 1, 'alpha-015', 'mage-2')
    field(s, 1, 0, 'alpha-003', 'enemy')
    invalid(s, { type: 'activateAbility', sourceId: 'mage', targetId: 'enemy' })
    s.players[0].resonance = 4
    invalid(s, { type: 'activateAbility', sourceId: 'mage', targetId: 'mage-2' })
    s.phase = 'Combate'
    invalid(s, { type: 'activateAbility', sourceId: 'mage', targetId: 'enemy' })
    s.phase = 'Preparação'
    s = command(s, { type: 'activateAbility', sourceId: 'mage', targetId: 'enemy' })
    expect(s.players[0].resonance).toBe(2)
    expect(s.players[1].creatures[0]?.resistance).toBe(1800)
    invalid(s, { type: 'activateAbility', sourceId: 'mage', targetId: 'enemy' })
    s = command(s, { type: 'activateAbility', sourceId: 'mage-2', targetId: 'enemy' })
    expect(s.players[0].resonance).toBe(0)
    expect(s.players[1].creatures[0]?.resistance).toBe(1000)
  })
  it('gatilhos simultâneos respeitam jogador ativo e ordem de entrada entre criaturas e armadilhas', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-003', 'dragon', 500)
    trap(s, 1, 0, 'alpha-022')
    field(s, 1, 0, 'alpha-005', 'malzeth')
    s.players[0].core = 400
    s.players[1].core = 900
    const n = attack(s, 'dragon', 'malzeth')
    expect(n.outcome).toEqual({ kind: 'Empate' })
    const predator = n.history.findIndex(line => line.includes('Habilidade ativada: Predador Ancestral'))
    const breath = n.history.findIndex(line => line.includes('Armadilha ativada: Último Suspiro'))
    const legacy = n.history.findIndex(line => line.includes('Habilidade ativada: Legado Sombrio'))
    expect(predator).toBeLessThan(breath)
    expect(breath).toBeLessThan(legacy)
    expect(legacy).toBeLessThan(n.history.indexOf('Empate'))
    expect(n.abilityEvents).toEqual([])
  })
  it('bloqueio impede gatilho de Malzeth mesmo depois de removido do campo', () => {
    const s = fresh()
    field(s, 0, 0, 'alpha-003', 'dragon')
    block(field(s, 1, 0, 'alpha-005', 'malzeth'), 4)
    const n = attack(s, 'dragon', 'malzeth')
    expect(n.players[0].core).toBe(5000)
  })
  it('limite de processamento evita laço ou fila anormal sem modificar estado original', () => {
    const s = fresh()
    s.abilityEvents = Array.from({ length: 101 }, () => ({ kind: 'renewal' as const, owner: 0 as const }))
    invalid(s, { type: 'advance' })
  })
  it('simula duelo completo com escolhas, habilidades e efeitos usando comandos públicos', () => {
    let seed = 38
    const random = () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296 }
    let s = createGame(experimentalDecks, random)
    for (let step = 0; step < 450 && !s.outcome; step++) {
      const p = s.players[s.active]
      if (s.pendingDraw) { s = command(s, { type: 'discard', cardId: p.hand[0].id }); continue }
      if (s.pendingAbility) {
        const source = p.creatures.find(c => c?.id === s.pendingAbility?.sourceId)!
        const target = abilityTargets(s, p.id, creatureDefinition(source.definitionId).ability)[0]
        s = command(s, { type: 'chooseAbilityTarget', targetId: target?.id })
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
          if (result.ok) s = result.state
          if (s.pendingDraw || s.pendingAbility || s.outcome) break
        }
        if (!s.pendingDraw && !s.pendingAbility && !s.outcome) for (const c of s.players[s.active].creatures) {
          if (!c) continue
          const ability = creatureDefinition(c.definitionId).ability
          if (ability.trigger !== 'activated') continue
          const target = abilityTargets(s, s.active, ability)[0]
          if (!target) continue
          const result = execute(s, { type: 'activateAbility', sourceId: c.id, targetId: target.id })
          if (result.ok) s = result.state
        }
      } else if (s.phase === 'Combate') {
        for (const c of p.creatures) {
          if (!c || s.outcome) continue
          const enemy = s.players[s.active === 0 ? 1 : 0]
          const target = enemy.creatures.find(Boolean)
          const result = execute(s, { type: 'attack', attackerId: c.id, target: target ? { type: 'creature', id: target.id } : { type: 'core' } })
          if (result.ok) s = result.state
        }
      }
      if (!s.outcome && !s.pendingDraw && !s.pendingAbility) s = command(s, { type: 'advance' })
    }
    expect(s.outcome).not.toBeNull()
    expect(s.history.filter(line => line.startsWith('Habilidade ativada:')).length).toBeGreaterThan(3)
    expect(s.abilityEvents).toEqual([])
    expect(s.pendingAbility).toBeNull()
  })
})

