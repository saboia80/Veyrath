import type { ConvergenceEvent, DuelEvent } from '../engine/events'
import type { Faction } from '../types/game'
import type { DuelSettings, VisualSettings } from './settings'

export interface CinematicProfile {
  factions: readonly [Faction, Faction]
  color: readonly [string, string]
  particles: readonly [string, string]
  geometry: 'roots' | 'circuit' | 'bloom' | 'spiral' | 'machine' | 'eclipse' | 'ritual' | 'astral' | 'lattice' | 'resonance'
  dissolve: 'smoke' | 'scan' | 'petals' | 'shards'
  reveal: 'veil' | 'scan' | 'halo'
  intensity: number
  duration: number
}
export const convergenceProfiles = {
  'alpha-026': { factions: ['Primordial','Abissal'], color: ['#a0eaae','#db517e'], particles: ['❧','◆'], geometry: 'roots', dissolve: 'smoke', reveal: 'veil', intensity: .92, duration: 3640 },
  'alpha-027': { factions: ['Primordial','Tecnológica'], color: ['#90d884','#67eafa'], particles: ['❧','▰'], geometry: 'circuit', dissolve: 'scan', reveal: 'scan', intensity: .82, duration: 3580 },
  'alpha-028': { factions: ['Primordial','Celestial'], color: ['#9ae3a5','#f8d783'], particles: ['❧','✦'], geometry: 'bloom', dissolve: 'petals', reveal: 'halo', intensity: .83, duration: 3600 },
  'alpha-029': { factions: ['Primordial','Arcana'], color: ['#92dfaa','#b881f0'], particles: ['❧','◇'], geometry: 'spiral', dissolve: 'petals', reveal: 'veil', intensity: .86, duration: 3620 },
  'alpha-030': { factions: ['Abissal','Tecnológica'], color: ['#f37495','#77e3f7'], particles: ['◆','▰'], geometry: 'machine', dissolve: 'scan', reveal: 'scan', intensity: .87, duration: 3580 },
  'alpha-031': { factions: ['Abissal','Celestial'], color: ['#ee7491','#ffe4a4'], particles: ['◆','✦'], geometry: 'eclipse', dissolve: 'smoke', reveal: 'halo', intensity: .94, duration: 3640 },
  'alpha-032': { factions: ['Abissal','Arcana'], color: ['#d078a2','#c290ff'], particles: ['◆','◇'], geometry: 'ritual', dissolve: 'smoke', reveal: 'veil', intensity: .84, duration: 3620 },
  'alpha-033': { factions: ['Tecnológica','Celestial'], color: ['#70e9f8','#f8dc98'], particles: ['▰','✦'], geometry: 'astral', dissolve: 'scan', reveal: 'halo', intensity: .83, duration: 3560 },
  'alpha-034': { factions: ['Tecnológica','Arcana'], color: ['#79e8ee','#bf95f7'], particles: ['▰','◇'], geometry: 'lattice', dissolve: 'shards', reveal: 'scan', intensity: .88, duration: 3600 },
  'alpha-035': { factions: ['Celestial','Arcana'], color: ['#ffe1a5','#c5a0ff'], particles: ['✦','◇'], geometry: 'resonance', dissolve: 'shards', reveal: 'halo', intensity: .92, duration: 3660 },
} as const satisfies Record<string, CinematicProfile>

export type CinematicStage = 'materials' | 'fracture' | 'reveal' | 'materialize'
const reusedConvergenceProfiles: Readonly<Record<string, keyof typeof convergenceProfiles>> = {
  'art-146':'alpha-026', 'art-147':'alpha-027', 'art-148':'alpha-031', 'art-149':'alpha-034', 'art-150':'alpha-035',
}
export interface CinematicPlan {
  event: ConvergenceEvent
  profile: CinematicProfile
  stages: readonly { stage: CinematicStage; start: number; duration: number }[]
  duration: number
  reduced: boolean
  particles: number
  intensity: number
}

export function planCinematic(events: readonly DuelEvent[], settings: VisualSettings, duel: DuelSettings, motionReduced: boolean): CinematicPlan | undefined {
  if (!duel.enabled || settings.cinematic === 'off') return
  const event = events.find(e => e.kind === 'convergence')
  if (!event) return
  const id = event.card.definitionId
  const profile = (convergenceProfiles as Readonly<Record<string, CinematicProfile>>)[id] ?? convergenceProfiles[reusedConvergenceProfiles[id]]
  if (!profile) return
  const reduced = motionReduced || settings.cinematic === 'reduced'
  const duration = (reduced ? 1200 : profile.duration) / duel.speed
  const stages: CinematicStage[] = ['materials','fracture','reveal','materialize']
  const boundaries = reduced ? [0,.20,.34,.79,1] : [0,.20,.45,.80,1]
  const intensity = profile.intensity * { low: .65, medium: .85, high: 1 }[duel.intensity]
  return { event, profile, duration, reduced, intensity, particles: reduced || !duel.particles ? 0 : { low: 6, medium: 12, high: 18 }[duel.intensity],
    stages: stages.map((stage, i) => ({ stage, start: boundaries[i] * duration, duration: (boundaries[i+1] - boundaries[i]) * duration })) }
}

export function afterCinematic(events: readonly DuelEvent[], event: ConvergenceEvent): DuelEvent[] {
  return events.filter(item => item.kind !== 'convergence' &&
    !(item.kind === 'summon' && item.card.id === event.card.id) &&
    !(item.kind === 'remove' && item.reason === 'convergenceMaterial' && event.materials.some(material => material.card.id === item.card.id)))
}
