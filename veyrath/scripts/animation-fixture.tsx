import { StrictMode } from 'react'
import { AudioRoot } from '../src/audio/AudioRoot'
import { createRoot } from 'react-dom/client'
import App from '../src/App'
import { createGame } from '../src/engine'
import { creatureDefinition } from '../src/cards/alpha'
import type { Creature, GameState, Modifier } from '../src/types/game'
import { DEFAULT_DUEL_SETTINGS, DEFAULT_VISUAL_SETTINGS } from '../src/visual/settings'
import '../src/index.css'

const query = new URLSearchParams(location.search)
const scenario = query.get('scenario') ?? 'return'
const game = createGame(undefined, () => 0)
const make = (id: string, definitionId: string, resistance?: number, modifiers: Modifier[] = []): Creature => {
  const card = creatureDefinition(definitionId)
  return { id, definitionId, resistance: resistance ?? card.resistance, maxResistance: card.resistance,
    summonedTurn: 1, attacked: false, modifiers }
}
game.turn = 3
game.phase = 'Combate'
game.players[0].capacity = game.players[0].essence = 10
const [own, foe] = game.players
const setHand = (ids: string[]) => { own.hand = ids.map((definitionId, i) => ({ id: 'hand-' + i, definitionId })) }
own.creatures[0] = make('a', 'alpha-002', scenario === 'mutual' ? 300 : 1400)
foe.creatures[0] = make('d', 'alpha-005', scenario === 'mutual' || scenario === 'single' ? 700 : 2000)
if (scenario === 'shield') own.creatures[0].modifiers = [{ kind: 'shield', amount: 500, expiresTurn: null, negative: false, removable: true }]
if (scenario === 'core') foe.creatures[0] = null
if (scenario === 'draw' || scenario === 'full') {
  game.phase = 'Renovação'
  if (scenario === 'full') own.hand.push(...own.deck.splice(0, 3))
}
if (scenario === 'summon') {
  game.phase = 'Preparação'
  own.creatures[0] = null
  setHand(['alpha-001', 'alpha-004', 'alpha-007', 'alpha-010', 'alpha-013'])
}
if (scenario === 'spell' || scenario === 'cancel' || scenario === 'resurrect') {
  game.phase = 'Preparação'
  own.creatures[0] = make('a', scenario === 'resurrect' ? 'alpha-006' : 'alpha-002', 400)
  own.ruins = [{ id: 'revive', definitionId: 'alpha-001' }]
  setHand(['alpha-016', 'alpha-020', 'alpha-021'])
  if (scenario === 'cancel') foe.support[0] = { id: 'hidden', definitionId: 'alpha-025', placedTurn: 2, order: 1 }
}
if (scenario === 'resurrect') own.resonance = 5
if (scenario === 'occupied') {
  own.creatures = Array.from({ length: 5 }, (_, i) => make('a' + i, 'alpha-002'))
  foe.creatures = Array.from({ length: 5 }, (_, i) => make('d' + i, 'alpha-005', 2000))
  own.hand.push(...own.deck.splice(0, 3))
}
const fresh = (): GameState => structuredClone(game)
createRoot(document.getElementById('root')!).render(<StrictMode><AudioRoot><App initialGame={fresh()} restartGame={fresh}
  onExit={() => location.assign('about:blank')} visualSettings={{ ...DEFAULT_VISUAL_SETTINGS,
    reducedMotion: query.has('reduced'), duel: { ...DEFAULT_DUEL_SETTINGS, speed: 0.5, enabled: !query.has('off') } }}/></AudioRoot></StrictMode>)
