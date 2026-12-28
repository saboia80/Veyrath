import { emit } from '../events'
import { definition } from '../../cards/alpha'
import type { GameState, PlayerId } from '../../types/game'
import { moveToDestination } from '../effects/movements'
import { RULES } from '../rules/config'
export function drawOne(state: GameState, owner: PlayerId): void {
  const p = state.players[owner]
  const card = p.deck.shift()
  if (!card) {
    state.exhausted = owner
    state.history.push('Baralho do Jogador ' + (owner + 1) + ' esgotado.')
    return
  }
  if (p.hand.length >= RULES.handLimit) {
    state.pendingDraw = card
    state.history.push('Mão cheia. Escolha uma carta da mão para descartar.')
  } else {
    p.hand.push(card)
    emit(state, { kind: 'draw', owner })
    state.history.push('Jogador ' + (p.id + 1) + ' comprou uma carta.')
  }
}
export function discardForDrawError(state: GameState, cardId: string): string | undefined {
  if (!state.pendingDraw) return 'Não há descarte obrigatório pendente.'
  const owner = state.pendingResolution?.owner ?? state.active
  if (!state.players[owner].hand.some(card => card.id === cardId)) return 'Escolha uma carta da sua mão.'
}
export function discardForDraw(state: GameState, cardId: string): string | undefined {
  const error = discardForDrawError(state, cardId)
  if (error) return error
  const purchased = state.pendingDraw!
  const owner = state.pendingResolution?.owner ?? state.active
  const player = state.players[owner]
  const index = player.hand.findIndex(card => card.id === cardId)
  const [discarded] = player.hand.splice(index, 1, purchased)
  moveToDestination(player, discarded, 'discard')
  state.pendingDraw = null
  emit(state, { kind: 'draw', owner })
  state.history.push('Jogador ' + (player.id + 1) + ' descartou ' + definition(discarded.definitionId).name + ' às Ruínas e recebeu a carta comprada.')
}

