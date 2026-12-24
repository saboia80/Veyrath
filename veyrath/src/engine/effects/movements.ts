import type { CardInstance, CardMovement, Player } from '../../types/game'

export function moveToDestination(player: Player, instance: CardInstance, reason: CardMovement): void {
  const destination = reason === 'void' ? player.void : player.ruins
  destination.push(instance)
}
