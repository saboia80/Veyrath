import { enumerateLegalActions } from '../../engine/ai'
import type { GameState } from '../../types/game'
import type { DuelMode } from '../../types/duel'

interface GuidanceContext {
  game: GameState
  mode: DuelMode
  aiBlocked: boolean
  aiStatus: 'idle' | 'waiting' | 'thinking' | 'stalled'
  animating: boolean
  attackerSelected: boolean
  spellSelected: boolean
  abilitySelected: boolean
}

/** Uses only current legality and public interaction state; never describes hidden cards. */
export function duelGuidance({ game, mode, aiBlocked, aiStatus, animating, attackerSelected,
  spellSelected, abilitySelected }: GuidanceContext): string {
  if (game.outcome) return 'Partida encerrada. Confira o resultado.'
  const choiceOwner = game.pendingAbility?.owner ?? game.pendingResolution?.owner ?? game.active
  const hiddenChoice = mode === 'ai' && choiceOwner === 1
  if (game.pendingDraw && !hiddenChoice) return 'Mão cheia: escolha uma carta da mão para descartar.'
  if (game.pendingAbility && !hiddenChoice) return 'Escolha um alvo destacado ou dispense a habilidade.'
  if (hiddenChoice || aiBlocked) {
    if (aiStatus === 'stalled') return 'A IA pausou. Reinicie a partida para continuar.'
    return animating || aiStatus === 'waiting' ? 'Aguardando a ação do adversário.' : 'Adversário pensando...'
  }
  if (game.pendingResolution) return 'Aguarde a resolução do efeito.'
  if (animating) return 'Aguarde a conclusão da ação.'
  if (abilitySelected) return 'Escolha um alvo destacado ou cancele a seleção.'
  if (spellSelected) return 'Escolha uma criatura aliada para a magia ou cancele a seleção.'
  const actions = enumerateLegalActions(game, game.active)
  if (game.phase === 'Combate') {
    const attacks = actions.filter(action => action.type === 'attack')
    if (attackerSelected && attacks.length) return 'Escolha um alvo destacado ou ataque o Núcleo, se disponível.'
    if (attacks.length) return 'Selecione uma criatura pronta para atacar ou avance a fase.'
    return 'Nenhum ataque disponível. Avance a fase.'
  }
  if (game.phase === 'Preparação') {
    const playable = actions.some(action => action.type === 'summon' || action.type === 'cast' || action.type === 'setTrap' || action.type === 'activateAbility')
    return playable ? 'Escolha uma carta ou habilidade disponível, ou avance a fase.' : 'Nenhuma jogada disponível. Avance a fase.'
  }
  if (game.phase === 'Convergência' && actions.some(action => action.type === 'converge'))
    return 'Uma Convergência está disponível. Abra a zona ou avance a fase.'
  return 'Avance para a próxima fase.'
}
