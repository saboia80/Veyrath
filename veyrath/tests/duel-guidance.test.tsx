import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import App from '../src/App'
import { createGame, execute } from '../src/engine'
import { duelGuidance } from '../src/components/battlefield/duelGuidance'
import type { GameState } from '../src/types/game'

function fresh(): GameState {
  const game = createGame(undefined, () => 0, undefined, 0)
  game.turn = 2
  game.phase = 'Combate'
  game.players[0].creatures[0] = { id: 'ready', definitionId: 'alpha-001', resistance: 600,
    maxResistance: 600, summonedTurn: 1, attacked: false, modifiers: [] }
  return game
}
function guide(game: GameState, extra: Partial<Parameters<typeof duelGuidance>[0]> = {}) {
  return duelGuidance({ game, mode: 'local', aiBlocked: false, aiStatus: 'idle', animating: false,
    attackerSelected: false, spellSelected: false, abilitySelected: false, ...extra })
}

describe('Orientação do duelo', () => {
  it('mostra ataques realmente disponíveis e reconhece o atacante selecionado', () => {
    const game = fresh()
    expect(guide(game)).toContain('criatura pronta')
    expect(guide(game, { attackerSelected: true })).toContain('alvo destacado')
    game.turn = 1
    expect(guide(game)).toContain('Nenhum ataque disponível')
  })
  it('prioriza escolhas obrigatórias, resultado e ações em andamento', () => {
    const game = fresh()
    game.pendingDraw = { id: 'drawn', definitionId: 'alpha-001' }
    expect(guide(game, { animating: true, spellSelected: true })).toContain('descartar')
    game.pendingDraw = null
    game.pendingAbility = { owner: 0, sourceId: 'ready', abilityId: 'unused' }
    expect(guide(game, { animating: true })).toContain('dispense a habilidade')
    game.outcome = { kind: 'Empate' }
    expect(guide(game)).toContain('Partida encerrada')
    game.outcome = null
    game.pendingAbility = null
    expect(guide(game, { animating: true })).toContain('conclusão da ação')
  })
  it('não revela a compra ou escolha da IA e informa que está aguardando', () => {
    const game = fresh()
    game.active = 1
    game.pendingDraw = { id: 'secret-draw', definitionId: 'alpha-025' }
    const first = guide(game, { mode: 'ai', aiBlocked: true, aiStatus: 'thinking' })
    game.pendingDraw.definitionId = 'alpha-024'
    expect(guide(game, { mode: 'ai', aiBlocked: true, aiStatus: 'thinking' })).toBe(first)
    expect(first).toBe('Adversário pensando...')
    const markup = renderToStaticMarkup(<App initialGame={game} mode="ai"/>)
    expect(markup).not.toContain('secret-draw')
    expect(markup).not.toContain('Intervenção Astral')
  })
  it('apresenta orientação de descarte e rótulos das criaturas prontas', () => {
    const game = fresh()
    const combat = renderToStaticMarkup(<App initialGame={game}/> )
    expect(combat).toContain('Pronta para atacar')
    game.pendingDraw = { id: 'drawn', definitionId: 'alpha-001' }
    const pending = renderToStaticMarkup(<App initialGame={game}/> )
    expect(pending).toContain('Escolha uma carta da sua mão para enviar às Ruínas e receber a nova carta.')
    expect(pending).not.toContain('Selecione uma criatura pronta para atacar')
  })
  for (const mode of ['local', 'ai'] as const) {
    it(`organiza oito opções e a nova carta sem permitir descartá-la no modo ${mode}`, () => {
      const game = fresh()
      game.phase = 'Preparação'
      game.players[0].hand = Array.from({ length: 8 }, (_, i) => ({ id: `hand-${i}`, definitionId: 'alpha-001' }))
      game.pendingDraw = { id: 'new-card', definitionId: 'alpha-002' }
      const markup = renderToStaticMarkup(<App initialGame={game} mode={mode}/> )
      expect(markup.match(/aria-label="Descartar: Tharok, Presa Selvagem"/g)).toHaveLength(8)
      expect(markup).toContain('aria-label="Nova carta comprada"')
      expect(markup).toContain('✦ Nova carta')
      expect(markup).not.toContain('Descartar: Sylvara')
      expect(markup).toMatch(/<button class="bf-advance" disabled=/)
      expect(markup).toMatch(/<button disabled="">Encerrar turno/)
      expect(execute(game, { type: 'discard', cardId: 'new-card' }).ok).toBe(false)
      const result = execute(game, { type: 'discard', cardId: 'hand-0' })
      expect(result.ok).toBe(true)
      if (!result.ok) return
      const restored = renderToStaticMarkup(<App initialGame={result.state} mode={mode}/> )
      expect(restored).not.toContain('aria-label="Nova carta comprada"')
      expect(restored).not.toContain('discard-required')
      expect(result.state.players[0].hand.map(card => card.id)).toContain('new-card')
    })
  }
})
