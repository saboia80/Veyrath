import { creatureDefinition } from '../cards/alpha'
import type { DuelEvent } from '../engine/events'
import type { Command } from '../types/game'
import type { CinematicPlan } from '../visual/cinematics'
import type { Cue } from '../visual/duelAnimation'
import { hybrids, type EffectId } from './registry'

export interface Signal { id: EffectId; delay: number; limit?: number }
type Action = Command['type']
export function combatSignals(events: readonly DuelEvent[], cues: readonly Cue[], action?: Action, firstTurn?: number): Signal[] {
  const result: Signal[] = []
  const delays = new Map(cues.map(cue => [cue.event, cue.delay]))
  const isFusion = events.some(e => e.kind === 'convergence')
  const cancelled = events.some(e => e.kind === 'effect' && e.category === 'cancel')
  let mutual = false
  let draw = 0
  const firstHit = events.find(event => event.kind === 'hit' && event.mode !== 'return')
  const phase = events.findLast(e => e.kind === 'phase')
  for (const e of events) {
    const delay = delays.get(e) ?? 0
    const add = (id: EffectId, offset = delay) => { result.push({ id, delay: offset }) }
    switch (e.kind) {
      case 'draw': add('draw', delays.get(e) ?? draw++ * 85); break
      case 'phase':
        if (e === phase) {
          add('phase')
          if (firstTurn !== undefined && e.turn !== firstTurn) add('turn')
        }
        break
      case 'convergence': add('hybrid', cues.find(cue => cue.event.kind === 'summon' && cue.event.card.id === e.card.id)?.delay ?? 0); break
      case 'summon': {
        if (isFusion && events.some(x => x.kind === 'convergence' && x.card.id === e.card.id)) break
        if (e.returned) add('revive')
        else {
          const card = creatureDefinition(e.card.definitionId)
          add(card.convergence ? 'hybrid' : card.faction)
        }
        break
      }
      case 'attack':
        if (cancelled) break
        add('windup')
        add(typeof e.to === 'number' ? 'direct' : 'impact', (firstHit && delays.get(firstHit)) ?? Math.min(180, (cues.find(c => c.event === e)?.duration ?? 0) * .38))
        break
      case 'hit':
        if (e.absorbed > 0) add('shield')
        if (e.mode === 'return' && e.amount > 0) add('return')
        else if (e.amount > 0 && !events.some(other => other.kind === 'attack')) add(e.mode === 'core' ? 'direct' : 'resistance')
        break
      case 'remove':
        if (e.reason === 'convergenceMaterial') break
        if (e.simultaneous) {
          if (!mutual) add('mutual')
          mutual = true
        } else if (e.reason === 'void') add('void')
        else if (e.reason === 'voluntarySacrifice' || e.reason === 'forcedSacrifice') add('sacrifice')
        else add('destruction')
        break
      case 'effect':
        if (e.category === 'cancel') add(action === 'cast' ? 'cancelSpell' : 'cancelAttack')
        else if (!cancelled || (e.category !== 'spell' && e.category !== 'dimension')) add(e.category)
        break
      case 'delta': {
        const gain = e.amount > 0
        if (e.stat === 'ESSÊNCIA') add(gain ? 'essenceIn' : 'essenceOut')
        if (e.stat === 'RESSONÂNCIA') add(gain ? 'resonanceIn' : 'resonanceOut')
        if (e.stat === 'ATQ') add(gain ? 'attackUp' : 'attackDown')
        if (e.stat === 'RES' || e.stat === 'NÚCLEO') add(gain ? 'heal' : 'resistance')
        if (e.stat === 'ESCUDO' && gain) add('shield')
        break
      }
    }
  }
  return result
}

export function stageSignals(plan: CinematicPlan, index: number): Signal[] {
  const { stage, duration } = plan.stages[index]
  const signal = (id: EffectId): Signal => ({ id, delay: 0, limit: duration / 1000 })
  switch (stage) {
    case 'materials': return plan.profile.factions.map(signal)
    case 'fracture': return [signal('fracture')]
    case 'reveal': return [signal(Object.hasOwn(hybrids, plan.event.card.definitionId) ? plan.event.card.definitionId as keyof typeof hybrids : 'hybrid')]
    case 'materialize': return [signal('materialize')]
  }
}
