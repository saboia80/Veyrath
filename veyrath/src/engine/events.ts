import type { CombatComparison } from './combat/damage'
import type { CardInstance, CreatureRemoval, GameState, Phase, PlayerId } from '../types/game'

export interface FieldPosition { owner: PlayerId; slot: number }
export type VisualAnchor = string
export interface ConvergenceEvent {
  kind: 'convergence'
  materials: readonly [FusionMaterial, FusionMaterial]
  card: CardInstance
  position: FieldPosition
  attack: number
  resistance: number
}
export interface FusionMaterial { card: CardInstance; position: FieldPosition }
export type DuelEvent =
  | ConvergenceEvent
  | { kind: 'draw'; owner: PlayerId }
  | { kind: 'summon'; position: FieldPosition; card: CardInstance; returned: boolean }
  | { kind: 'remove'; position: FieldPosition; card: CardInstance; reason: CreatureRemoval; simultaneous?: boolean }
  | { kind: 'attack'; from: FieldPosition; to: FieldPosition | PlayerId; card: CardInstance; survives: boolean; comparison?: CombatComparison }
  | { kind: 'hit'; at: VisualAnchor; amount: number; absorbed: number; mode: 'resistance' | 'return' | 'core'; from?: VisualAnchor; shieldBroken?: true; rupture?: true }
  | { kind: 'delta'; at: VisualAnchor; amount: number; stat: 'RES' | 'NÚCLEO' | 'ATQ' | 'ESSÊNCIA' | 'RESSONÂNCIA' | 'ESCUDO' }
  | { kind: 'effect'; at: VisualAnchor; category: 'spell' | 'dimension' | 'trap' | 'ability' | 'blocked' | 'cancel'; label: string; sourceDefinitionId?: string }
  | { kind: 'phase'; owner: PlayerId; phase: Phase; turn: number }

export const fieldAnchor = ({ owner, slot }: FieldPosition) => 'field-' + owner + '-' + slot
export const playerAnchor = (kind: string, owner: PlayerId) => kind + '-' + owner

// The journal belongs only to the current transaction. It is never cloned or persisted.
const journals = new WeakMap<GameState, DuelEvent[]>()
export function recordEvents(state: GameState): DuelEvent[] {
  const events: DuelEvent[] = []
  journals.set(state, events)
  return events
}
export function emit(state: GameState, event: DuelEvent): void {
  journals.get(state)?.push(event)
}
export function delta(state: GameState, at: VisualAnchor, amount: number, stat: Extract<DuelEvent, { kind: 'delta' }>['stat']): void {
  if (amount) emit(state, { kind: 'delta', at, amount, stat })
}
