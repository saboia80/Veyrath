import { describe, expect, it } from 'vitest'
import { creatureDefinition } from '../src/cards/alpha'
import { previewCreatureAttack } from '../src/engine/combat/preview'
import { calculateCreatureCombatDamage } from '../src/engine/combat/damage'
import { AI_DIFFICULTY_PROFILES, chooseAiAction, createAiInput, createGame, execute } from '../src/engine'
import type { AiDifficulty } from '../src/engine/ai-difficulty'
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
  it.each([['alpha-005', 1200], ['alpha-009', 1080]])('A/B: recebe todo o ATQ da defensora sem afinidade contra %s', (target, remaining) => {
    const { state, events } = hit(duel('alpha-002', target))
    expect(state.players.map(p => p.creatures[0]?.resistance)).toEqual([200, remaining])
    expect(events.filter(e => e.kind === 'hit' && e.mode === 'return')).toEqual([
      { kind: 'hit', at: 'field-0-0', from: 'field-1-0', amount: 1200, absorbed: 0, mode: 'return' },
    ])
    expect(events.filter(e => e.kind === 'attack')).toHaveLength(1)
  })

  it('divide os dois danos pela metade no Choque de Forças', () => {
    const { state, events } = hit(equalAttackDuel())
    expect(state.players.map(p => p.creatures[0]?.resistance)).toEqual([400, 300])
    expect(events.filter(e => e.kind === 'hit' && e.mode === 'return')).toEqual([
      { kind: 'hit', at: 'field-0-0', amount: 200, absorbed: 0, mode: 'return', from: 'field-1-0' },
    ])
  })

  it('mantém as duas metades mesmo quando a defensora é destruída no empate', () => {
    const { state, events } = hit(equalAttackDuel(600, 200))
    expect(state.players[0].creatures[0]?.resistance).toBe(400)
    expect(state.players[1].creatures[0]).toBeNull()
    expect(events.filter(e => e.kind === 'hit' && e.mode === 'return')).toMatchObject([{ amount: 200, absorbed: 0 }])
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

  it.each([[1300, 300, 100, 1200, 0], [1100, 200, 0, 1100, 100]])('D: escudo %i e retorno contra defensora destruída', (shield, remaining, shieldLeft, absorbed, damage) => {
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
    game.players[0].creatures[0]!.modifiers!.push(mod('shield', 1400))
    setTrap(game, 1, 'alpha-022')
    const { state, events } = hit(game)
    expect(state.players[0].creatures[0]?.resistance).toBe(500)
    expect(events.filter(e => e.kind === 'hit' && e.at === 'field-0-0')).toMatchObject([
      { mode: 'return', amount: 0, absorbed: 1200 }, { mode: 'resistance', amount: 300, absorbed: 200 },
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
    game.players[0].creatures[0]!.modifiers!.push(mod('shield', 1300))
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

describe('Combat System 2.0', () => {
  it.each([
    [2200, 2400, 'alpha-005', 2200, 2400, 200, 0],
    [2400, 2400, 'alpha-005', 1200, 1200, 1400, 1000],
    [2400, 2400, 'alpha-009', 1380, 1200, 1400, 820],
    [2401, 2400, 'alpha-005', 2401, 0, 2600, 0],
    [2100, 2400, 'alpha-009', 2415, 2400, 200, 0],
    [2401, 2400, 'alpha-009', 2761, 0, 2600, 0],
    [0, 0, 'alpha-005', 0, 0, 2600, 2200],
    [0, 2400, 'alpha-005', 0, 2400, 200, 2200],
    [7, 7, 'alpha-005', 4, 4, 2596, 2196],
    [7, 7, 'alpha-009', 4, 4, 2596, 2196],
    [401, 401, 'alpha-009', 231, 201, 2399, 1969],
  ] as const)('ATQ atuais %i e %i contra %s: prévia e execução coincidem', (left,right,definitionId,damage,counter,ar,dr) => {
    const game = duel()
    const attacker = game.players[0].creatures[0] = creature('a','alpha-002',left,2600)
    const defender = game.players[1].creatures[0] = creature('d',definitionId,right,2200)
    const before = JSON.stringify(game)
    const forecast = previewCreatureAttack(game,attacker,defender)
    expect(JSON.stringify(game)).toBe(before)
    expect(forecast).toMatchObject({ damage, counterDamage:counter, attackerRemainingResistance:ar, remainingResistance:dr })
    const {state,events} = hit(game)
    expect(state.players.map(p=>p.creatures[0]?.resistance ?? 0)).toEqual([ar,dr])
    expect(events.filter(e=>e.kind==='attack')).toMatchObject([{comparison:forecast.comparison}])
    expect(events.filter(e=>e.kind==='hit' && e.mode==='return')).toHaveLength(counter ? 1 : 0)
    if (left===right) expect(state.history.some(line=>line.includes('Choque de Forças'))).toBe(true)
  })

  it('mantém o retorno integral apesar de escudos e de um Protocolo que zera o ataque',()=>{
    const game = duel()
    setTrap(game,1,'alpha-023')
    game.players[1].creatures[0]!.modifiers!.push(mod('shield',200))
    const {state,events}=hit(game)
    expect(state.players[0].creatures[0]?.resistance).toBe(200)
    expect(state.players[1].creatures[0]?.resistance).toBe(2000)
    expect(events.filter(e=>e.kind==='hit')).toMatchObject([{mode:'return',amount:1200}])
  })

  it('a vantagem da defensora nunca multiplica o retorno',()=>{
    const data = calculateCreatureCombatDamage(2200,2400,'Tecnológica','Primordial')
    expect(data).toMatchObject({comparison:'attackerInferior', damage:2200,returnDamage:2400})
  })

  it('reduz a metade ofensiva com proteção pública e só o retorno com o escudo da atacante',()=>{
    const game = duel()
    const attacker = game.players[0].creatures[0] = creature('a','alpha-002',2400,2600)
    const defender = game.players[1].creatures[0] = creature('d','alpha-009',2400,2200)
    attacker.modifiers!.push(mod('shield',300))
    defender.modifiers!.push(mod('shield',200))
    game.players[1].creatures[1]=creature('protector','alpha-011',1500,1200)
    const preview = previewCreatureAttack(game,attacker,defender)
    expect(preview).toMatchObject({damage:1380,protection:200,effectiveDamage:980,counterDamage:1200,
      attackerEffectiveDamage:900,remainingResistance:1220,attackerRemainingResistance:1700})
    const {state}=hit(game)
    expect(state.players.map(p=>p.creatures[0]?.resistance)).toEqual([1700,1220])
  })

  it('suprime Ruptura e gatilhos na destruição mútua do empate',()=>{
    const game=duel('alpha-003','alpha-005',400,300)
    game.players[0].creatures[0]=creature('a','alpha-003',1200,400)
    setTrap(game,1,'alpha-022')
    const {state,events}=hit(game)
    expect(state.players.map(p=>p.creatures[0])).toEqual([null,null])
    expect(state.players[1].core).toBe(game.players[1].core)
    expect(state.players[1].support[0]?.id).toBe('t1')
    expect(state.players.map(p=>p.resonance)).toEqual([1,1])
    expect(events.filter(e=>e.kind==='remove').map(e=>e.simultaneous)).toEqual([true,true])
    expect(events.some(e=>e.kind==='effect'&&e.category==='ability')).toBe(false)
  })
})

describe('Combat System 2.0 — decisão local nas quatro dificuldades', () => {
  for (const difficulty of Object.keys(AI_DIFFICULTY_PROFILES) as AiDifficulty[]) {
    function evaluate(attacker: Creature, defender: Creature, scenario = duel()) {
      scenario.players[0].creatures[0] = attacker
      scenario.players[1].creatures[0] = defender
      const input = createAiInput(scenario, 0)
      const before = JSON.stringify(input)
      const decision = chooseAiAction(input, { difficulty })!
      expect(JSON.stringify(input)).toBe(before)
      return decision.alternatives.find(({action}) => action.type === 'attack' &&
        action.attackerId === attacker.id && action.target.type === 'creature' && action.target.id === defender.id)!
    }
    it(difficulty + ' prevê a metade com vantagem, os dois escudos e a destruição mútua', () => {
      const attacker = creature('a','alpha-003',2400,1100)
      const defender = creature('d','alpha-009',2400,1000)
      const mutual = evaluate(attacker,defender)
      expect(mutual.factors.map(f=>f.key)).toEqual(expect.arrayContaining(['enemy-destroyed','own-creature-loss','mutual-destruction']))
      expect(mutual.factors.map(f=>f.key)).not.toContain('rupture')
      expect(mutual.factors.map(f=>f.key)).not.toContain('combat-kill-ability')
      expect(mutual.factors.find(f=>f.key==='combat-exchange')!.explanation).toContain('Choque de Forças')
      expect(mutual.factors.find(f=>f.key==='combat-damage')!.explanation).toContain('1380')
      attacker.modifiers!.push(mod('shield',300))
      defender.modifiers!.push(mod('shield',200))
      const trade = evaluate(attacker,defender)
      expect(trade.factors.find(f=>f.key==='rupture')!.explanation).toContain('180')
      expect(trade.factors.map(f=>f.key)).not.toContain('own-creature-loss')
      expect(trade.score).toBeGreaterThan(mutual.score)
    })

    it(difficulty + ' usa retorno integral, proteção pública e mantém a privacidade das reações', () => {
      const game = duel()
      setTrap(game,1,'alpha-023')
      game.players[1].creatures[1] = creature('protector','alpha-011',1400,2000)
      const attacker = creature('a','alpha-002',2200,2600)
      const defender = creature('d','alpha-009',2400,2500)
      const target = evaluate(attacker,defender,game)
      expect(target.factors.find(f=>f.key==='combat-exchange')!.explanation).toContain('retorno 2400')
      expect(target.factors.find(f=>f.key==='combat-damage')!.explanation).toContain('2330')
      expect(target.factors.find(f=>f.key==='combat-exchange')!.confidence).toBe('uncertain')
      expect(target.factors.find(f=>f.key==='combat-exchange')!.score).toBeLessThan(0)
      const alternate = structuredClone(game)
      alternate.players[1].support[0]!.definitionId = 'alpha-021'
      expect(evaluate(attacker,defender,alternate)).toEqual(target)
      expect(evaluate(creature('a','alpha-002',2500,2600),defender,game).factors
        .find(f=>f.key==='combat-exchange')!.score).toBe(0)
    })
  }
})
