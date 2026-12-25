import { definition, creatureDefinition } from '../cards/alpha'
import type { DuelEvent } from '../engine/events'
import type { Command } from '../types/game'
import type { CinematicPlan } from '../visual/cinematics'
import type { Cue } from '../visual/duelAnimation'
import { hybrids, type EffectId } from './registry'

export interface Signal { id: EffectId; delay: number; limit?: number; scale?: number }
const resourcesIds = new Set<EffectId>(['essenceIn', 'essenceOut', 'resonanceIn', 'resonanceOut'])
type Action = Command['type']
export function combatSignals(events: readonly DuelEvent[], cues: readonly Cue[], action?: Action, firstTurn?: number): Signal[] {
  const result: Signal[] = []
  const delays = new Map(cues.map(cue => [cue.event, cue.delay]))
  const isFusion = events.some(e => e.kind === 'convergence')
  const cancelled = events.some(e => e.kind === 'effect' && e.category === 'cancel')
  if (action === 'discard' && events.some(event => event.kind === 'draw')) result.push({ id: 'discard', delay: 0 })
  let mutual = false
  let draw = 0
  const attack = events.find(event => event.kind === 'attack')
  const afterAttack = attack ? events.slice(events.indexOf(attack) + 1) : []
  const firstHit = afterAttack.find(event => event.kind === 'hit' && event.mode !== 'return')
  const phase = events.findLast(e => e.kind === 'phase')
  for (const e of events) {
    const delay = delays.get(e) ?? 0
    const add = (id: EffectId, offset = delay) => { result.push({ id, delay: offset }) }
    switch (e.kind) {
      case 'draw': add('draw', delays.get(e) ?? draw++ * 85); break
      case 'phase':
        if (e === phase) {
          if (firstTurn !== undefined && e.turn !== firstTurn) add('turn')
          else add('phase')
        }
        break
      case 'convergence': add('hybrid', cues.find(cue => cue.event.kind === 'summon' && cue.event.card.id === e.card.id)?.delay ?? 0); break
      case 'summon': {
        if (isFusion && events.some(x => x.kind === 'convergence' && x.card.id === e.card.id)) break
        if (e.returned) add('revive')
        else {
          const card = creatureDefinition(e.card.definitionId)
          if (card.convergence) add('hybrid')
          else {
            add('summon')
            add(card.faction, delay + 35)
          }
        }
        break
      }
      case 'attack':
        if (cancelled) break
        add('windup')
        add(typeof e.to === 'number' ? 'direct' : 'impact', (firstHit && delays.get(firstHit)) ?? Math.min(180, (cues.find(c => c.event === e)?.duration ?? 0) * .38))
        break
      case 'hit':
        if (e.absorbed > 0) add(e.shieldBroken ? 'shieldBreak' : 'shield')
        if (e.rupture && e.amount > 0) { add('rupture'); break }
        if (e.mode === 'return' && e.amount > 0) add('return')
        else if (e.amount > 0 && (e.mode === 'core' || !attack)) {
          if (e.mode === 'core' && e !== firstHit) add('direct')
          else if (e.mode !== 'core') add('resistance')
        }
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
        else if (e.category === 'ability' && e.sourceDefinitionId) {
          add('ability')
          const source = definition(e.sourceDefinitionId)
          if (source.kind === 'creature' && !source.convergence) add(`skill-${source.faction}`, delay + 40)
        }
        else if (!cancelled || (e.category !== 'spell' && e.category !== 'dimension')) add(e.category)
        break
      case 'delta': {
        if (!e.amount) break
        const gain = e.amount > 0
        if (e.stat === 'ESSÊNCIA') add(gain ? 'essenceIn' : 'essenceOut')
        if (e.stat === 'RESSONÂNCIA') add(gain ? 'resonanceIn' : 'resonanceOut')
        if (e.stat === 'ATQ') add(gain ? 'attackUp' : 'attackDown')
        if (e.stat === 'RES' || e.stat === 'NÚCLEO') add(gain ? 'heal' : 'resistance')
        if (e.stat === 'ESCUDO' && e.amount < 0) add('attackDown')
        break
      }
    }
  }
  // Group bursts of the same resource without merging opposing deltas.
  const resources = new Map<EffectId, number>()
  return result.filter(s => {
    if (!resourcesIds.has(s.id)) return true
    const prior = resources.get(s.id)
    if (prior !== undefined && Math.abs(s.delay - prior) < 175) return false
    resources.set(s.id, s.delay)
    return true
  })
}

export function stageSignals(plan: CinematicPlan, index: number): Signal[] {
  const { stage, duration } = plan.stages[index]
  const signal = (id: EffectId, scale = 1): Signal => ({
    id, delay: 0, limit: duration / 1000, scale: scale * plan.intensity,
  })
  const id = plan.event.card.definitionId
  const signature = Object.hasOwn(hybrids,id) ? id as keyof typeof hybrids : 'hybrid'
  switch (stage) {
    case 'materials': return [signal('hybrid')]
    case 'fracture': return plan.reduced ? [] : [signal('fracture')]
    case 'reveal': return plan.reduced ? [signal(signature)] : [signal('reveal'),signal(signature)]
    case 'materialize': return [signal('materialize')]
  }
}
