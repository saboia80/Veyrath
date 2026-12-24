import type { DuelEvent } from '../engine/events'
import type { DuelSettings } from './settings'

export interface Cue { event: DuelEvent; delay: number; duration: number }
const durations = { draw: 320, summon: 560, attack: 520, hit: 470, remove: 440, delta: 560, effect: 480, phase: 420 } satisfies Record<Exclude<DuelEvent['kind'], 'convergence'>, number>

export function planDuelAnimation(events: readonly DuelEvent[], settings: DuelSettings, reduced: boolean): Cue[] {
  if (!settings.enabled) return []
  let draw = 0
  let impact = 0
  let removal = 0
  let feedback = 0
  return events.flatMap((event, index) => {
    if (event.kind === 'convergence') return []
    if (!settings.indicators && event.kind === 'delta') return []
    if (event.kind === 'phase' && events.slice(index + 1).some(next => next.kind === 'phase')) return []
    let delay = 0
    if (event.kind === 'attack') {
      impact = reduced ? 0 : 200
      removal = reduced ? 120 : 480
    }
    if (event.kind === 'draw') delay = (draw++) * (reduced ? 90 : 260)
    if (event.kind === 'hit') delay = impact + (event.mode === 'return' && !reduced ? 150 : 0)
    if (event.kind === 'remove') delay = removal
    if (event.kind === 'summon' && events.some(next => next.kind === 'remove' && next.reason === 'convergenceMaterial')) delay = reduced ? 120 : 300
    if (event.kind === 'effect' && removal) delay = removal + (reduced ? 60 : 220)
    if (event.kind === 'delta') delay = (feedback++) * 55 + impact
    return [{ event, delay: delay / settings.speed, duration: (reduced ? 260 : durations[event.kind]) / settings.speed }]
  })
}

export class AnimationQueue<T extends { id: number }> {
  private accepted = 0
  private pending: T[] = []
  enqueue(batch: T): boolean {
    if (batch.id <= this.accepted) return false
    this.accepted = batch.id
    // Keep the latest confirmed batches if input outpaces presentation.
    this.pending = [...this.pending.slice(-2), batch]
    return true
  }
  shift(): T | undefined { return this.pending.shift() }
  clear(): void { this.pending = [] }
}
