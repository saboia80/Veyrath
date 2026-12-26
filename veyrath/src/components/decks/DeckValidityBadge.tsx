export function DeckValidityBadge({ children = 'Válido para duelo' }: { children?: string }) {
  return <strong className="db-valid-badge db-good">{children}</strong>
}
