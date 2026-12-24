export interface PreviewAnchor { left: number; right: number; top: number; bottom: number }
export interface PreviewPosition { left: number; top: number; width: number; height: number }

// Favor the space beside the entire card, keeping the pointer and card actionable.
export function placeHoverPreview(anchor: PreviewAnchor, viewport: { width: number; height: number }): PreviewPosition {
  const gap = 12
  const availableRight = Math.max(0, viewport.width - anchor.right - gap * 2)
  const availableLeft = Math.max(0, anchor.left - gap * 2)
  const height = Math.max(1, Math.min(570, viewport.height - gap * 2))
  const top = Math.max(gap, Math.min(anchor.top + (anchor.bottom - anchor.top - height) / 2, viewport.height - height - gap))
  if (Math.max(availableRight, availableLeft) >= 300) {
    const right = availableRight >= availableLeft
    const width = Math.min(600, right ? availableRight : availableLeft)
    return { left: right ? anchor.right + gap : anchor.left - gap - width, top, width, height }
  }
  const below = viewport.height - anchor.bottom - gap * 2
  const above = anchor.top - gap * 2
  const useBelow = below >= above
  const fittedHeight = Math.max(1, Math.min(height, useBelow ? below : above))
  const width = Math.max(1, Math.min(600, viewport.width - gap * 2))
  return {
    left: Math.max(gap, Math.min(anchor.left, viewport.width - width - gap)),
    top: useBelow ? Math.min(anchor.bottom + gap, viewport.height - fittedHeight - gap) : Math.max(gap, anchor.top - gap - fittedHeight),
    width, height: fittedHeight,
  }
}

