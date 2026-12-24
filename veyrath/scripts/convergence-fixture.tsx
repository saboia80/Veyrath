import { StrictMode } from 'react'
import { DEFAULT_DUEL_SETTINGS, DEFAULT_VISUAL_SETTINGS, type CinematicMode } from '../src/visual/settings'
import { AudioRoot } from '../src/audio/AudioRoot'
import { createRoot } from 'react-dom/client'
import App from '../src/App'
import { createGame } from '../src/engine'
import { creatureDefinition } from '../src/cards/alpha'
import '../src/index.css'

const game = createGame(undefined, () => 0)
game.phase = 'Convergência'
game.turn = 12
for (const player of game.players) {
  player.capacity = 10
  player.essence = 10
  player.resonance = 7
  const ids = player.id ? ['alpha-006','alpha-009','alpha-012','alpha-015','alpha-004'] : ['alpha-002','alpha-005','alpha-008','alpha-011','alpha-014']
  player.creatures = ids.map((definitionId, slot) => {
    const card = creatureDefinition(definitionId)
    return { id: 'fixture-' + player.id + '-' + slot, definitionId, resistance: card.resistance - 100,
      maxResistance: card.resistance, summonedTurn: 1, attacked: false, modifiers: [] }
  })
}
game.players[0].hand = ['alpha-001','alpha-003','alpha-016','alpha-018','alpha-021','alpha-007','alpha-010','alpha-023'].map((definitionId, index) => ({ id:'fixture-hand-'+index, definitionId }))
if (new URLSearchParams(location.search).has('combat')) {
  game.phase = 'Combate'
  for (const [owner, definitionId] of [[0, 'alpha-026'], [1, 'alpha-033']] as const) {
    const player = game.players[owner]
    const card = creatureDefinition(definitionId)
    const index = player.convergence.findIndex(c=>c.definitionId===definitionId)
    const [instance] = player.convergence.splice(index, 1)
    player.creatures[0] = { ...instance, resistance:card.resistance - 100, maxResistance:card.resistance, summonedTurn:1, attacked:false, modifiers:owner===0?[{kind:'shield',amount:500,expiresTurn:null,negative:false,removable:true}]:[] }
  }
}
const query = new URLSearchParams(location.search)
if (query.has('final')) {
  game.players[1].core = 0
  if (query.has('tie')) game.players[0].core = 0
}
const settings = { ...DEFAULT_VISUAL_SETTINGS,
  cinematic: (query.get('cin') ?? 'full') as CinematicMode, reducedMotion: query.has('reduced'),
  duel: { ...DEFAULT_DUEL_SETTINGS, enabled: !query.has('off'), speed: query.has('fast') ? 2 as const : 1 as const },
}
createRoot(document.getElementById('root')!).render(<StrictMode><AudioRoot><App initialGame={game} restartGame={() => structuredClone(game)}
  onExit={() => location.assign('about:blank')} visualSettings={settings}/></AudioRoot></StrictMode>)
