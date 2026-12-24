import type { DuelEvent } from '../engine/events'

export type Anchors = ReadonlyMap<string, DOMRect>
export interface VisualBatch { action?: import('../types/game').Command['type']; startingTurn?: number; id: number; before: Anchors; events: readonly DuelEvent[] }

export function measureArena(root: HTMLElement | null): Anchors {
  const result = new Map<string, DOMRect>()
  for (const node of root?.querySelectorAll<HTMLElement>('[data-duel-anchor]') ?? []) {
    const key = node.dataset.duelAnchor!
    result.set(key, node.getBoundingClientRect())
    const card = node.querySelector<HTMLElement>('.field-card .vc-card')
    if (card) result.set('card-' + key, card.getBoundingClientRect())
  }
  return result
}
