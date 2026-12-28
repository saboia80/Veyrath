import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import App from '../src/App'
import { createGame } from '../src/engine'
import { DEFAULT_VISUAL_SETTINGS } from '../src/visual/settings'
import type { Creature, GameState } from '../src/types/game'
import { OFFICIAL_VISUAL_ART } from '../src/visual/artwork'

function creature(id: string, definitionId: string, overrides: Partial<Creature> = {}): Creature {
  return {
    id, definitionId, resistance: 900, maxResistance: 1200, summonedTurn: 1, attacked: false,
    modifiers: [], ...overrides,
  }
}

function fullBattlefield(): GameState {
  const game = createGame(undefined, () => 0)
  game.turn = 4
  game.phase = 'Combate'
  game.players[0].creatures = Array.from({ length: 5 }, (_, slot) =>
    creature(`active-${slot}`, `alpha-${String(slot + 1).padStart(3, '0')}`,
      slot === 0 ? {
        resistance: 280, attacked: true,
        modifiers: [
          { kind: 'attack', amount: 300, expiresTurn: null, removable: true, negative: false },
          { kind: 'shield', amount: 420, expiresTurn: null, removable: true, negative: false },
          { kind: 'abilityBlock', expiresTurn: 5, removable: true, negative: true },
        ],
      } : slot === 1 ? { attacked: true } : {}))
  game.players[1].creatures = Array.from({ length: 5 }, (_, slot) =>
    creature(`enemy-${slot}`, `alpha-${String(slot + 6).padStart(3, '0')}`))
  game.players[0].support = Array.from({ length: 3 }, (_, slot) => ({
    id: `active-trap-${slot}`, definitionId: `alpha-${String(21 + slot).padStart(3, '0')}`, placedTurn: 2, order: slot,
  }))
  game.players[1].support = Array.from({ length: 3 }, (_, slot) => ({
    id: `enemy-trap-${slot}`, definitionId: `alpha-${String(21 + slot).padStart(3, '0')}`, placedTurn: 2, order: slot,
  }))
  game.players[0].essence = 12
  game.players[0].capacity = 8
  game.players[0].resonance = 8
  game.players[0].ruins.push({ id: 'ruin', definitionId: 'alpha-001' })
  game.players[0].void.push({ id: 'void', definitionId: 'alpha-002' })
  game.dimension = { id: 'active-dimension', definitionId: 'alpha-020', owner: 0 }
  game.history.push('Evento de referência do duelo.')
  return game
}

function endedGame(outcome: NonNullable<GameState['outcome']>): GameState {
  const game = createGame(undefined, () => 0)
  game.outcome = outcome
  return game
}

describe('Arena · apresentação do duelo', () => {
  it('renderiza as dez zonas, seis suportes, recursos, dimensões e zonas auxiliares sem mutar o motor', () => {
    const game = fullBattlefield()
    const before = JSON.stringify(game)
    const markup = renderToStaticMarkup(<App initialGame={game}/>)

    expect(markup.match(/class="bf-creature-zone/g)).toHaveLength(10)
    expect(markup.match(/class="bf-support-zone/g)).toHaveLength(6)
    expect(markup.match(/class="bf-phase-number"/g)).toHaveLength(6)
    expect(markup.match(/aria-label="Núcleo Vital do Jogador/g)).toHaveLength(2)
    expect(markup).toContain('Essência 12 disponível, capacidade 8 de 10')
    expect(markup).toContain('class="overflow"')
    expect(markup).toContain('Ressonância 8 de 10')
    expect(markup).toContain('Zona Dimensional compartilhada')
    expect(markup).toContain('Fluxo Dimensional')
    expect(markup).toContain('RUÍNAS <b>1</b>')
    expect(markup).toContain('VAZIO <b>1</b>')
    expect(markup).toContain('CONVERGÊNCIA <b>OCULTA</b>')
    expect(markup).toContain('NÚCLEO VITAL')
    expect(markup).toContain('Evento de referência do duelo.')
    expect(markup).toContain('aria-expanded="false"')
    expect(markup).toContain('hidden=""')
    expect(markup).toContain('SANTUÁRIO DA GRANDE FRATURA')
    expect(markup).toContain('data-official-background="true"')
    expect(markup).toContain(OFFICIAL_VISUAL_ART.arena)
    expect(markup).not.toContain('bf-arena-structure')
    const playfield = markup.indexOf('class="bf-playfield"')
    const environment = markup.indexOf('class="bf-environment"')
    const hand = markup.indexOf('class="bf-hand-shell"')
    const history = markup.indexOf('class="bf-history"')
    expect(playfield).toBeGreaterThanOrEqual(0)
    expect(environment).toBeGreaterThan(playfield)
    expect(hand).toBeGreaterThan(environment)
    expect(history).toBeGreaterThan(hand)
    for (const icon of Object.values(OFFICIAL_VISUAL_ART.icons)) expect(markup).toContain(icon)
    expect(JSON.stringify(game)).toBe(before)
  })

  it('mostra os atributos vivos, estados e a prévia sem revelar armadilhas do adversário', () => {
    const markup = renderToStaticMarkup(<App initialGame={fullBattlefield()}/>)
    const enemySupports = markup.match(/<div class="bf-support-row" role="group" aria-label="Suportes do Jogador 2">([\s\S]*?)<\/div><div class="bf-auxiliary-zones"/)?.[1]
    expect(enemySupports).toBeTruthy()
    expect(enemySupports).toContain('class="vc-back"')
    expect(enemySupports).not.toContain('data-card-id')
    expect(enemySupports).not.toContain('data-faction')
    expect(enemySupports).not.toContain('vc-inspect')
    expect(markup).toContain('aria-label="Deck de Convergência adversário oculto"')
    expect(markup).toContain('CONVERGÊNCIA <b>OCULTA</b>')
    expect(markup).toContain('data-state="used"')
    expect(markup).toContain('data-state="blocked"')
    expect(markup).toContain('aria-label="Atributos atuais da engine"')
    expect(markup).toContain('ESC 420')
    expect(markup).toContain('700')
  })

  it('integra animação ambiental e intensidade às preferências visuais existentes', () => {
    const markup = renderToStaticMarkup(<App initialGame={fullBattlefield()} visualSettings={{
      ...DEFAULT_VISUAL_SETTINGS, ambient: false, intensity: 'low',
    }}/>)
    expect(markup).toContain('data-ambient="off"')
    expect(markup).toContain('data-intensity="low"')
  })

  for (const { label, outcome } of [
    { label: 'vitória', outcome: { kind: 'Dominação', winner: 0 } },
    { label: 'derrota', outcome: { kind: 'Esgotamento', winner: 1 } },
    { label: 'empate', outcome: { kind: 'Empate' } },
  ] as const) {
    it(`oferece retorno ao menu e reinício após ${label} sem liberar ações`, () => {
      const markup = renderToStaticMarkup(<App initialGame={endedGame(outcome)} onExit={() => {}} visualSettings={{
        ...DEFAULT_VISUAL_SETTINGS, ambient: false, intensity: 'low',
      }}/>)

      expect(markup).toContain('aria-label="Resultado da partida"')
      expect(markup).toContain('Jogar novamente')
      expect(markup).toContain('Voltar ao menu')
      expect(markup).toContain('data-ambient="off"')
      expect(markup).toContain('data-intensity="low"')
      expect(markup).toMatch(/<button[^>]*disabled[^>]*>Atacar Núcleo<\/button>/)
    })
  }
})
