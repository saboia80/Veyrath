import { describe, expect, it } from 'vitest'
import { creatureDefinition } from '../src/cards/alpha'
import { createGame, execute } from '../src/engine'
import { currentAttack } from '../src/engine/effects/creatures'
import { previewCreatureAttack } from '../src/engine/combat/preview'
import { calculateAffinityDamage, factionProfile } from '../src/engine/rules/affinity'
import type { Creature, Faction, GameState, Modifier } from '../src/types/game'

const factions: Faction[] = ['Primordial', 'Tecnológica', 'Arcana', 'Abissal', 'Celestial']
const pairings = factions.flatMap((attacker, a) => factions.map((defender, d) => ({
  attacker, defender, relation: d === (a + 1) % 5 ? 'advantage' : a === (d + 1) % 5 ? 'disadvantage' : 'neutral',
  damage: d === (a + 1) % 5 ? 1150 : 1000,
})))
function creature(id: string, definitionId: string, resistance?: number): Creature {
  const card = creatureDefinition(definitionId)
  return { id, definitionId, summonedTurn: 1, attacked: false, resistance: resistance ?? card.resistance, maxResistance: card.resistance, modifiers: [] }
}
function battle(attacker = 'alpha-003', defender = 'alpha-009') {
  const game = createGame(undefined, () => 0)
  game.phase = 'Combate'
  game.turn = 3
  game.players[0].creatures[0] = creature('attacker', attacker)
  game.players[1].creatures[0] = creature('defender', defender)
  return game
}
function strike(game: GameState, core = false) {
  const result = execute(game, { type: 'attack', attackerId: 'attacker', target: core ? { type: 'core' } : { type: 'creature', id: 'defender' } })
  if (!result.ok) throw new Error(result.error)
  return result.state
}
function trap(game: GameState, definitionId: string, slot = 0) {
  game.players[1].support[slot] = { id: 'hidden-' + slot, definitionId, order: slot, placedTurn: 2 }
}
function modifier(kind: 'attack' | 'shield', amount: number, expiresTurn: number | null = null): Modifier {
  return { kind, amount, expiresTurn, removable: true, negative: false }
}

describe('Afinidades 0.4.0', () => {
  it.each(pairings)('$attacker contra $defender: $relation', ({ attacker, defender, relation, damage }) => {
    expect(calculateAffinityDamage(1000, attacker, defender)).toMatchObject({ relation, damage, bonus: damage - 1000 })
  })
  it.each([[300,345],[400,460],[500,575],[800,920],[1000,1150],[2400,2760],[2600,2990],[10,12],[1,1],[0,0]])('arredonda %i ATQ para %i', (attack, damage) => {
    expect(calculateAffinityDamage(attack, 'Primordial', 'Tecnológica').damage).toBe(damage)
  })
  it('expõe perfis e prepara múltiplas facções sem acumular bônus', () => {
    expect(factionProfile('Primordial')).toEqual({ advantageOver: 'Tecnológica', vulnerableTo: 'Celestial' })
    expect(calculateAffinityDamage(1000, ['Primordial', 'Arcana', 'Primordial'], ['Tecnológica', 'Abissal']).damage).toBe(1150)
    expect(calculateAffinityDamage(1000, ['Primordial', 'Celestial'], ['Tecnológica', 'Primordial']).damage).toBe(1150)
  })
  it('considera modificadores ativos, conserva ATQ e registra bônus uma só vez', () => {
    const game = battle()
    const attacker = game.players[0].creatures[0]!
    attacker.modifiers = [modifier('attack', 600, 3), modifier('attack', 200)]
    const next = strike(game)
    expect(currentAttack(next.players[0].creatures[0]!)).toBe(3200)
    expect(next.history.filter(line => line.startsWith('Vantagem '))).toEqual(['Vantagem Primordial sobre Tecnológica. ATQ 3200 · bônus +480 · dano antes das reduções 3680.'])
    expect(next.players[1].core).toBe(3620)
  })
  it('aplica a diferença de ATQ como dano de retorno, absorvido pelo escudo do atacante', () => {
    const game = battle('alpha-008', 'alpha-003')
    const attacker = game.players[0].creatures[0]!
    attacker.resistance = 2500
    attacker.modifiers = [modifier('shield', 500)]
    const preview = previewCreatureAttack(game, attacker, game.players[1].creatures[0]!)
    expect(preview).toMatchObject({
      counterDamage: 1500, attackerShield: 500, attackerEffectiveDamage: 1000,
      attackerResistance: 2500, attackerRemainingResistance: 1500, attackerDestroyed: false,
    })
    const next = strike(game)
    expect(next.players[0].creatures[0]?.resistance).toBe(1500)
    expect(next.players[0].creatures[0]?.modifiers).toEqual([])
    expect(next.history).toContain('Escudo absorveu 500 de dano.')
    expect(next.history).toContain('Vektor-7, Sentinela Neural recebeu 1000 de dano.')
  })
  it('estima retorno de ATQ igual apenas se a defensora sobreviver', () => {
    const game = battle('alpha-001', 'alpha-013')
    const attacker = game.players[0].creatures[0]!
    const defender = game.players[1].creatures[0]!
    expect(previewCreatureAttack(game, attacker, defender)).toMatchObject({ counterDamage: 400, attackerRemainingResistance: 200 })
    defender.resistance = 400
    expect(previewCreatureAttack(game, attacker, defender)).toMatchObject({ destroyed: true, counterDamage: 0 })

    const strongerAttacker = battle('alpha-003', 'alpha-003')
    strongerAttacker.players[0].creatures[0]!.modifiers = [modifier('attack', 1)]
    expect(previewCreatureAttack(strongerAttacker, strongerAttacker.players[0].creatures[0]!, strongerAttacker.players[1].creatures[0]!))
      .toMatchObject({ counterDamage: 0 })
  })
  it('usa Protocolo, escudo e Ruptura sem multiplicar novamente o excedente', () => {
    const game = battle()
    game.players[1].creatures[0]!.resistance = 1000
    game.players[1].creatures[0]!.modifiers = [modifier('shield', 400)]
    game.players[1].creatures[1] = creature('elytron', 'alpha-033')
    trap(game, 'alpha-023')
    const next = strike(game)
    expect(next.players[1].creatures[0]).toBeNull()
    expect(next.players[1].creatures[1]?.resistance).toBe(2800)
    expect(next.players[1].core).toBe(4740)
    expect(next.history.some(line => line.startsWith('Vantagem '))).toBe(true)
    expect(next.history).toContain('Reduções de ataque: 2760 → 1660.')
    expect(next.history).toContain('Escudo absorveu 400 de dano.')
    expect(next.history).toContain('Omega Kryon, Titã Mecânico recebeu 1260 de dano.')
    expect(next.history).toContain('Ruptura causou 260 de dano ao Núcleo.')
  })
  it('revalida redução sucessiva usando o dano ampliado', () => {
    const game = battle('alpha-002','alpha-009')
    trap(game,'alpha-023')
    trap(game,'alpha-023',1)
    const next = strike(game)
    expect(next.players[1].support.slice(0,2)).toEqual([null,null])
    expect(next.players[1].creatures[0]?.resistance).toBe(2300)
  })
  it('cancela dano quando o atacante destruído pela Fúria tinha vantagem', () => {
    const game = battle('alpha-001','alpha-007')
    game.players[0].creatures[0]!.resistance = 600
    trap(game, 'alpha-021')
    trap(game, 'alpha-023',1)
    const next = strike(game)
    expect(next.players[0].creatures[0]).toBeNull()
    expect(next.players[1].creatures[0]?.resistance).toBe(600)
    expect(next.players[1].support[1]).not.toBeNull()
    expect(next.history).toContain('Ataque cancelado.')
    expect(next.history.some(line => line.startsWith('Vantagem '))).toBe(false)
  })
  it('ataques diretos permanecem sem bônus e podem ser cancelados', () => {
    const game = battle()
    game.players[1].creatures[0] = null
    expect(strike(game,true).players[1].core).toBe(2600)
    trap(game,'alpha-024')
    const next = strike(game,true)
    expect(next.players[1].core).toBe(5000)
    expect(next.history).toContain('Ataque cancelado.')
  })
  it('Fúria da Floresta e Último Suspiro causam dano fixo', () => {
    const game = battle('alpha-003','alpha-007')
    trap(game,'alpha-021')
    trap(game,'alpha-022',1)
    const next = strike(game)
    expect(next.history).toContain('Vaelthar, Dragão das Origens recebeu 600 de dano.')
    expect(next.history).toContain('Vaelthar, Dragão das Origens recebeu 500 de dano.')
  })
  it('Descarga do Caos causa 800 mesmo contra Abissal', () => {
    const game = battle('alpha-015','alpha-006')
    game.phase = 'Preparação'
    game.players[0].resonance = 2
    const result = execute(game,{ type:'activateAbility',sourceId:'attacker',targetId:'defender' })
    if (!result.ok) throw new Error(result.error)
    expect(result.state.players[1].creatures[0]?.resistance).toBe(1200)
    expect(result.state.history.some(line => line.startsWith('Vantagem '))).toBe(false)
  })
  it('Sobrecarga Neural aplica apenas seu efeito e o ataque posterior recebe afinidade', () => {
    const game = battle()
    game.phase = 'Preparação'
    game.players[0].essence = 10
    game.players[0].hand.push({ id:'boost',definitionId:'alpha-018' })
    const result = execute(game,{type:'cast',cardId:'boost',targetId:'attacker'})
    if (!result.ok) throw new Error(result.error)
    expect(currentAttack(result.state.players[0].creatures[0]!)).toBe(3000)
    expect(previewCreatureAttack(result.state,result.state.players[0].creatures[0]!,result.state.players[1].creatures[0]!).damage).toBe(3450)
  })
  it('prévia usa apenas dados visíveis, prevê escudo e não modifica o estado', () => {
    const game = battle()
    const attacker = game.players[0].creatures[0]!
    const defender = game.players[1].creatures[0]!
    defender.modifiers = [modifier('shield', 500)]
    const preview = previewCreatureAttack(game, attacker, defender)
    trap(game, 'alpha-023')
    const before = JSON.stringify(game)
    expect(previewCreatureAttack(game, attacker, defender)).toEqual(preview)
    expect(preview).toMatchObject({attack:2400,bonus:360,damage:2760,protection:0,shield:500,effectiveDamage:2260,resistance:2300,remainingResistance:40,destroyed:false})
    expect(JSON.stringify(game)).toBe(before)
    expect(JSON.stringify(preview)).not.toContain('hidden')
    const next = strike(game)
    expect(next.players[1].creatures[0]?.resistance).toBe(840)
  })
})
