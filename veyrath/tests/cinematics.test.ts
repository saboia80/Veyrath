import { describe, expect, it } from 'vitest'
import { alpha002 } from '../src/cards/alpha002'
import { creatureDefinition } from '../src/cards/alpha'
import { createGame, execute } from '../src/engine'
import { afterCinematic, convergenceProfiles, planCinematic } from '../src/visual/cinematics'
import { AnimationQueue, planDuelAnimation } from '../src/visual/duelAnimation'
import { DEFAULT_DUEL_SETTINGS, DEFAULT_VISUAL_SETTINGS, readVisualSettings, saveVisualSettings } from '../src/visual/settings'
import type { DuelEvent } from '../src/engine/events'

function fixture() {
  const state = createGame(undefined, () => 0)
  state.phase = 'Convergência'
  state.turn = 3
  const p = state.players[0]
  p.essence = 10
  p.resonance = 7
  p.creatures = ['alpha-002', 'alpha-005', 'alpha-008', 'alpha-011', 'alpha-014'].map((definitionId, i) => {
    const card = creatureDefinition(definitionId)
    return { id: 'm' + i, definitionId, resistance: card.resistance, maxResistance: card.resistance, attacked: false, summonedTurn: 1, modifiers: [] }
  })
  return state
}
function fusion(state = fixture(), id = 'alpha-026', materials: readonly [string,string] = ['m0','m1'], slot = 0) {
  return execute(state, { type: 'converge', cardId: state.players[0].convergence.find(c => c.definitionId === id)!.id, materials, slot })
}
function valid(result = fusion()) {
  if (!result.ok) throw new Error(result.error)
  return result
}

describe('Cinematográficas de Convergência', () => {
  it('cobre os dez híbridos e suas facções com geometrias independentes', () => {
    expect(Object.keys(convergenceProfiles)).toEqual(alpha002.map(c => c.id))
    expect(new Set(Object.values(convergenceProfiles).map(p => p.geometry)).size).toBe(10)
    for (const card of alpha002) expect(convergenceProfiles[card.id as keyof typeof convergenceProfiles].factions).toEqual(card.factions)
  })

  it('publica somente snapshots públicos e atributos confirmados após Fusão', () => {
    const { state, events } = valid()
    const event = events.find(e => e.kind === 'convergence')!
    expect(event.materials.map(m => [m.card.definitionId, m.position.slot])).toEqual([['alpha-002', 0], ['alpha-005', 1]])
    expect(event).toMatchObject({ card: { definitionId: 'alpha-026' }, position: { owner: 0, slot: 0 }, resistance: state.players[0].creatures[0]?.resistance })
    expect(events.filter(e => e.kind === 'convergence')).toHaveLength(1)
    expect(JSON.stringify(event)).not.toContain(state.players[1].convergence[0].id)
    expect(Object.keys(event).sort()).toEqual(['attack', 'card', 'kind', 'materials', 'position', 'resistance'])
  })

  it('rejeita Fusão inválida sem gerar lote', () => {
    const state = fixture()
    const result = fusion(state, 'alpha-026', ['m0','m1'], 4)
    expect(result.ok).toBe(false)
    expect(result.state).toBe(state)
    expect(result).not.toHaveProperty('events')
  })

  it.each([.5,1,1.5,2] as const)('preserva etapas e escala duração em %s×', speed => {
    const plan = planCinematic(valid().events, DEFAULT_VISUAL_SETTINGS, { ...DEFAULT_DUEL_SETTINGS, speed }, false)!
    expect(plan.stages.map(s => s.stage)).toEqual(['materials','fracture','reveal','materialize'])
    expect(plan.duration).toBe(3640 / speed)
    expect(plan.stages.reduce((total, stage) => total + stage.duration, 0)).toBeCloseTo(plan.duration)
  })

  it('respeita movimento reduzido, preferências e animações desativadas', () => {
    const { events } = valid()
    const plan = (cinematic: 'full'|'reduced'|'off', systemReduced = false) =>
      planCinematic(events, {...DEFAULT_VISUAL_SETTINGS, cinematic}, DEFAULT_DUEL_SETTINGS, systemReduced)
    expect(plan('reduced')).toMatchObject({ duration: 1200, reduced: true, particles: 0 })
    expect(plan('full', true)).toMatchObject({ duration: 1200, reduced: true, particles: 0 })
    expect(plan('off')).toBeUndefined()
    expect(planCinematic(events, DEFAULT_VISUAL_SETTINGS, {...DEFAULT_DUEL_SETTINGS, enabled:false}, false)).toBeUndefined()
    expect(planDuelAnimation(events, DEFAULT_DUEL_SETTINGS, false).map(c => c.event.kind)).toContain('summon')
  })

  it('consome o lote visual uma vez sem repetir a invocação nem os materiais', () => {
    const { events, state } = valid()
    const plan = planCinematic(events, DEFAULT_VISUAL_SETTINGS, DEFAULT_DUEL_SETTINGS, false)!
    const remaining = afterCinematic(events, plan.event)
    expect(remaining.map(event => event.kind)).toEqual(['delta','delta'])
    expect(state.players[0].ruins.map(c => c.id)).toEqual(['m0','m1'])
    expect([state.players[0].essence, state.players[0].resonance]).toEqual([7,5])
  })

  it('aceita duas Fusões na mesma fase e mantém a ordem da fila', () => {
    const first = valid()
    const next = valid(fusion(first.state, 'alpha-033', ['m2','m3'], 3))
    const queue = new AnimationQueue<{id:number; events:readonly DuelEvent[]}>()
    expect(queue.enqueue({id:1, events:first.events})).toBe(true)
    expect(queue.enqueue({id:1, events:first.events})).toBe(false)
    expect(queue.enqueue({id:2, events:next.events})).toBe(true)
    expect(queue.shift()?.events.find(e => e.kind === 'convergence')?.card.definitionId).toBe('alpha-026')
    expect(queue.shift()?.events.find(e => e.kind === 'convergence')?.card.definitionId).toBe('alpha-033')
    expect(next.state.players[0].creatures[3]?.definitionId).toBe('alpha-033')
  })

  it('carrega preferências antigas e persiste os três modos', () => {
    let data: string | null = JSON.stringify(DEFAULT_VISUAL_SETTINGS)
    const storage = { getItem: () => data, setItem: (_: string, value: string) => { data = value } }
    expect(readVisualSettings(storage).settings).toEqual(DEFAULT_VISUAL_SETTINGS)
    for (const cinematic of ['full','reduced','off'] as const) {
      saveVisualSettings(storage, {...DEFAULT_VISUAL_SETTINGS, cinematic})
      expect(readVisualSettings(storage).settings.cinematic).toBe(cinematic)
    }
  })

  it('planejar, pular, omitir ou falhar na apresentação produz o mesmo resultado de jogo', () => {
    const expected = valid().state
    for (const mode of ['full','reduced','off','skip','error','disabled'] as const) {
      const { events, state } = valid()
      const plan = planCinematic(events, { ...DEFAULT_VISUAL_SETTINGS, cinematic: mode === 'reduced' || mode === 'off' ? mode : 'full' },
        { ...DEFAULT_DUEL_SETTINGS, enabled: mode !== 'disabled' }, false)
      if (plan && mode !== 'error') afterCinematic(events, plan.event)
      expect(state).toEqual(expected)
    }
  })
})
