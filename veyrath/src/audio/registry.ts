import type { Faction } from '../types/game'
import type { EffectChannel } from './settings'

// Only local files deliberately added to the project can be discovered by Vite.
const files = import.meta.glob<string>('../assets/audio/*/*.{ogg,mp3,m4a,wav,webm}', { eager: true, query: '?url&no-inline', import: 'default' })
export function assetUrl(folder: string, id: string, assets = files): string | undefined {
  for (const ext of ['ogg','mp3','m4a','wav','webm']) {
    const path = '../assets/audio/' + folder + '/' + id + '.' + ext
    if (Object.hasOwn(assets, path)) return assets[path]
  }
}
export const musicTracks = {
  'music-main-menu': 'Echoes of the Great Fracture',
  'music-preparation': 'Sanctuary of the Five Realms',
  'music-battle-01': 'Clash of Dimensions',
  'music-battle-02': 'Beyond the Fracture',
  'music-victory': 'Ascension of the Victor',
  'music-defeat': 'Fallen Into the Void',
} as const
export type Track = keyof typeof musicTracks
const officialMusic = import.meta.glob<string>('./music/*.mp3', { eager: true, query: '?url&no-inline', import: 'default' })

// Measured loudness and edge silence guide the initial trim and streaming overlap.
// These values only apply to presentation. No source file is edited.
export const musicProfiles = {
  'music-main-menu': { category: 'menu', gain: .42, overlap: 1.65 },
  'music-preparation': { category: 'preparation', gain: .42, overlap: 1.65 },
  'music-battle-01': { category: 'battle', gain: .71, overlap: 1.45 },
  'music-battle-02': { category: 'battle', gain: .53, overlap: 2.1 },
  'music-victory': { category: 'result', gain: .72, overlap: 0 },
  'music-defeat': { category: 'result', gain: .46, overlap: 0 },
} as const satisfies Record<Track, { category: string; gain: number; overlap: number }>

export function musicAsset(id: Track) {
  const profile = musicProfiles[id]
  const path = './music/' + id + '.mp3'
  return { id, channel: 'music', title: musicTracks[id], loop: profile.category !== 'result',
    ...profile, url: Object.hasOwn(officialMusic, path) ? officialMusic[path] : undefined,
    file: 'src/audio/music/' + id + '.mp3', origin: 'fornecida pelo proprietário', status: 'oficial' } as const
}

export interface SoundProfile {
  texture: 'wood' | 'dark' | 'digital' | 'air' | 'crystal' | 'rift'
  center: number
  noise: number
  duration: number
}
export const factions = {
  Primordial: { texture: 'wood', center: 185, noise: .33, duration: .32 },
  Abissal: { texture: 'dark', center: 86, noise: .48, duration: .44 },
  Tecnológica: { texture: 'digital', center: 415, noise: .21, duration: .24 },
  Celestial: { texture: 'air', center: 590, noise: .13, duration: .48 },
  Arcana: { texture: 'crystal', center: 525, noise: .19, duration: .4 },
  convergence: { texture: 'rift', center: 151, noise: .38, duration: .49 },
} as const satisfies Record<Faction | 'convergence', SoundProfile>

export const ui = { navigate: 345, click: 260, confirm: 460, cancel: 188, card: 315, target: 245, material: 385,
  invalid: 127, open: 395, close: 215, test: 290 }
export const combat = { phase: 320, turn: 164, draw: 490, windup: 148, impact: 94, direct: 71, return: 207,
  shield: 530, destruction: 105, mutual: 65, sacrifice: 134, void: 114, heal: 460, revive: 385, spell: 401,
  dimension: 223, trap: 252, cancelSpell: 176, cancelAttack: 154, ability: 334, blocked: 115, attackUp: 352,
  attackDown: 180, resistance: 128, essenceIn: 380, essenceOut: 256, resonanceIn: 470, resonanceOut: 290, ending: 103 }
export type UiId = keyof typeof ui
export type ProceduralId = UiId | keyof typeof combat | Faction | 'hybrid' | 'fracture' | 'materialize' | keyof typeof hybrids
export const hybrids = {
  'alpha-026': 97, 'alpha-027': 225, 'alpha-028': 348, 'alpha-029': 281, 'alpha-030': 123,
  'alpha-031': 149, 'alpha-032': 131, 'alpha-033': 367, 'alpha-034': 312, 'alpha-035': 422,
} as const

// Timbre of the reveal, independent of the two faction transients at activation.
const signatures = {
  'alpha-026': 'dark', 'alpha-027': 'digital', 'alpha-028': 'air', 'alpha-029': 'crystal',
  'alpha-030': 'rift', 'alpha-031': 'dark', 'alpha-032': 'crystal', 'alpha-033': 'air',
  'alpha-034': 'digital', 'alpha-035': 'rift',
} as const satisfies Record<keyof typeof hybrids, SoundProfile['texture']>

export interface EffectAsset extends SoundProfile {
  id: EffectId
  official?: OfficialEffect
  channel: EffectChannel
  gain: number
  priority: number
  cooldown: number
  url?: string
  origin: string
  status: 'provisório' | 'oficial'
}
function procedural(id: ProceduralId): EffectAsset {
  const uiSound = Object.hasOwn(ui, id)
  const faction = Object.hasOwn(factions, id)
  const hybrid = Object.hasOwn(hybrids, id)
  const ordinary = Object.hasOwn(combat, id)
  const channel = uiSound ? 'ui' : ordinary || faction ? 'combat' : 'convergence'
  const important = ['mutual','ending','direct','return','cancelAttack','cancelSpell','invalid'].includes(id)
  const profile: SoundProfile = faction ? factions[id as Faction] : hybrid ?
    { ...factions.convergence, texture: signatures[id as keyof typeof hybrids], center: hybrids[id as keyof typeof hybrids], duration: .57 } :
    uiSound ? { texture: 'wood', center: ui[id as UiId], noise: .25, duration: id === 'test' ? .32 : .085 } :
    ordinary ? { texture: important ? 'dark' : 'wood', center: combat[id as keyof typeof combat],
      noise: ['draw','windup','void','destruction'].includes(id) ? .76 : .32, duration: important ? .31 : .18 } :
    { ...factions.convergence, center: id === 'fracture' ? 93 : id === 'materialize' ? 265 : 170 }
  return { ...profile, id, channel, priority: important || channel === 'convergence' ? 3 : uiSound ? 1 : 2,
    cooldown: id === 'navigate' ? 135 : uiSound ? 65 : 32, gain: uiSound ? .18 : .25,
    origin: 'Web Audio local', status: 'provisório' }
}


const waves = import.meta.glob<string>('./sfx/**/*.wav', {
  eager: true, query: '?url&no-inline', import: 'default',
})

type Category = 'UI' | 'Combat' | 'Abilities' | 'Resources' | 'Factions' | 'Convergence' | 'Outcome'
type LoadPolicy = 'preload' | 'demand'
const channelByCategory = {
  UI: 'ui', Combat: 'combat', Abilities: 'combat', Resources: 'combat',
  Factions: 'combat', Convergence: 'convergence', Outcome: 'combat',
} as const satisfies Record<Category, EffectChannel>

function wav(path: string, fallback: ProceduralId, gain: number, priority: number,
  duration: number, loading: LoadPolicy, cooldown: number, maxInstances: number) {
  const category = path.split('/')[0] as Category
  const key = './sfx/' + path
  return { file: 'src/audio/sfx/' + path, category, channel: channelByCategory[category],
    url: Object.hasOwn(waves, key) ? waves[key] : undefined, fallback, gain, priority, duration,
    loading, cooldown, maxInstances }
}

// Per-file playback levels, seconds, preload and overlap. Masters stay untouched.
export const officialEffects = {
  'ability': wav('Abilities/sfx-ability-activate.wav', 'ability', 0.327, 3, 1.519297, 'demand', 42, 2),
  'attackUp': wav('Abilities/sfx-ability-buff.wav', 'attackUp', 0.360, 3, 1.312993, 'demand', 42, 2),
  'attackDown': wav('Abilities/sfx-ability-debuff.wav', 'attackDown', 0.245, 3, 1.935918, 'demand', 42, 2),
  'heal': wav('Abilities/sfx-ability-heal.wav', 'heal', 0.263, 3, 1.928934, 'demand', 42, 2),
  'cancelSpell': wav('Abilities/sfx-ability-negate.wav', 'cancelSpell', 0.320, 3, 1.997982, 'demand', 42, 2),
  'revive': wav('Abilities/sfx-ability-resurrect.wav', 'revive', 0.183, 3, 2.000000, 'demand', 42, 2),
  'spell': wav('Abilities/sfx-ability-spell.wav', 'spell', 0.325, 3, 1.294014, 'demand', 42, 2),
  'trap': wav('Abilities/sfx-ability-trap.wav', 'trap', 0.307, 3, 1.399410, 'demand', 42, 2),
  'windup': wav('Combat/sfx-combat-attack.wav', 'windup', 0.360, 3, 0.411814, 'demand', 42, 2),
  'destruction': wav('Combat/sfx-combat-destroy.wav', 'destruction', 0.360, 3, 3.703628, 'demand', 42, 2),
  'direct': wav('Combat/sfx-combat-direct-attack.wav', 'direct', 0.244, 4, 0.836440, 'demand', 42, 2),
  'discard': wav('Combat/sfx-combat-discard.wav', 'card', 0.360, 3, 0.802971, 'demand', 42, 2),
  'draw': wav('Combat/sfx-combat-draw.wav', 'draw', 0.360, 3, 0.445760, 'demand', 42, 2),
  'impact': wav('Combat/sfx-combat-impact.wav', 'impact', 0.283, 3, 1.116485, 'preload', 42, 2),
  'mutual': wav('Combat/sfx-combat-mutual-destroy.wav', 'mutual', 0.321, 4, 1.639864, 'demand', 42, 2),
  'return': wav('Combat/sfx-combat-return-damage.wav', 'return', 0.360, 4, 0.728005, 'demand', 42, 2),
  'rupture': wav('Combat/sfx-combat-rupture.wav', 'direct', 0.320, 4, 1.285714, 'demand', 42, 2),
  'sacrifice': wav('Combat/sfx-combat-sacrifice.wav', 'sacrifice', 0.288, 3, 1.562018, 'demand', 42, 2),
  'shield': wav('Combat/sfx-combat-shield-absorb.wav', 'shield', 0.360, 3, 0.849342, 'demand', 42, 2),
  'shieldBreak': wav('Combat/sfx-combat-shield-break.wav', 'shield', 0.360, 4, 1.388617, 'demand', 42, 2),
  'summon': wav('Combat/sfx-combat-summon.wav', 'impact', 0.193, 3, 1.048639, 'demand', 42, 2),
  'void': wav('Combat/sfx-combat-void.wav', 'void', 0.360, 3, 1.875692, 'demand', 42, 2),
  'hybrid': wav('Convergence/sfx-convergence-activation.wav', 'hybrid', 0.360, 4, 0.978662, 'demand', 0, 1),
  'alpha-028': wav('Convergence/sfx-convergence-aelgor.wav', 'alpha-028', 0.360, 4, 1.969569, 'demand', 0, 1),
  'alpha-035': wav('Convergence/sfx-convergence-aethyra.wav', 'alpha-035', 0.360, 4, 1.881610, 'demand', 0, 1),
  'alpha-031': wav('Convergence/sfx-convergence-azrael.wav', 'alpha-031', 0.360, 4, 1.863673, 'demand', 0, 1),
  'alpha-033': wav('Convergence/sfx-convergence-elytron.wav', 'alpha-033', 0.360, 4, 1.878322, 'demand', 0, 1),
  'fracture': wav('Convergence/sfx-convergence-fracture.wav', 'fracture', 0.231, 4, 1.851837, 'demand', 0, 1),
  'materialize': wav('Convergence/sfx-convergence-materialize.wav', 'materialize', 0.197, 4, 1.000000, 'demand', 0, 1),
  'alpha-026': wav('Convergence/sfx-convergence-morvath.wav', 'alpha-026', 0.298, 4, 1.765850, 'demand', 0, 1),
  'alpha-034': wav('Convergence/sfx-convergence-nexzhar.wav', 'alpha-034', 0.360, 4, 1.122132, 'demand', 0, 1),
  'alpha-030': wav('Convergence/sfx-convergence-nhartron.wav', 'alpha-030', 0.300, 4, 1.970884, 'demand', 0, 1),
  'reveal': wav('Convergence/sfx-convergence-reveal.wav', 'hybrid', 0.085, 4, 0.993129, 'demand', 0, 1),
  'alpha-029': wav('Convergence/sfx-convergence-sylzhar.wav', 'alpha-029', 0.360, 4, 1.814399, 'demand', 0, 1),
  'alpha-027': wav('Convergence/sfx-convergence-vaeltron.wav', 'alpha-027', 0.294, 4, 0.954921, 'demand', 0, 1),
  'alpha-032': wav('Convergence/sfx-convergence-vhorzeth.wav', 'alpha-032', 0.242, 4, 1.970023, 'demand', 0, 1),
  'skill-Abissal': wav('Factions/Abissal/sfx-faction-abyssal-ability.wav', 'Abissal', 0.123, 2, 0.778163, 'demand', 100, 1),
  'Abissal': wav('Factions/Abissal/sfx-faction-abyssal-summon.wav', 'Abissal', 0.095, 2, 0.933923, 'demand', 100, 1),
  'skill-Arcana': wav('Factions/Arcana/sfx-faction-arcane-ability.wav', 'Arcana', 0.243, 2, 0.848322, 'demand', 100, 1),
  'Arcana': wav('Factions/Arcana/sfx-faction-arcane-summon.wav', 'Arcana', 0.138, 2, 0.792676, 'demand', 100, 1),
  'skill-Celestial': wav('Factions/Celestial/sfx-faction-celestial-ability.wav', 'Celestial', 0.198, 2, 0.922857, 'demand', 100, 1),
  'Celestial': wav('Factions/Celestial/sfx-faction-celestial-summon.wav', 'Celestial', 0.207, 2, 0.930771, 'demand', 100, 1),
  'skill-Primordial': wav('Factions/Primordial/sfx-faction-primordial-ability.wav', 'Primordial', 0.208, 2, 0.808685, 'demand', 100, 1),
  'Primordial': wav('Factions/Primordial/sfx-faction-primordial-summon.wav', 'Primordial', 0.187, 2, 1.103469, 'demand', 100, 1),
  'skill-Tecnológica': wav('Factions/Tecnológica/sfx-faction-technological-ability.wav', 'Tecnológica', 0.260, 2, 0.915737, 'demand', 100, 1),
  'Tecnológica': wav('Factions/Tecnológica/sfx-faction-technological-summon.wav', 'Tecnológica', 0.142, 2, 0.875782, 'demand', 100, 1),
  'ending': wav('Outcome/sfx-outcome-neutral.wav', 'ending', 0.321, 4, 1.945034, 'demand', 500, 1),
  'resultReveal': wav('Outcome/sfx-outcome-reveal.wav', 'ending', 0.301, 4, 1.417370, 'demand', 500, 1),
  'essenceIn': wav('Resources/sfx-essence-gain.wav', 'essenceIn', 0.109, 1, 0.655578, 'demand', 175, 1),
  'essenceOut': wav('Resources/sfx-essence-spend.wav', 'essenceOut', 0.128, 1, 1.771088, 'demand', 175, 1),
  'resonanceIn': wav('Resources/sfx-resonance-gain.wav', 'resonanceIn', 0.108, 1, 1.753515, 'demand', 175, 1),
  'resonanceOut': wav('Resources/sfx-resonance-spend.wav', 'resonanceOut', 0.082, 1, 1.635986, 'demand', 175, 1),
  'cancel': wav('UI/sfx-ui-cancel.wav', 'cancel', 0.165, 2, 0.677778, 'preload', 80, 1),
  'card': wav('UI/sfx-ui-card-select.wav', 'card', 0.187, 2, 0.478209, 'preload', 80, 1),
  'click': wav('UI/sfx-ui-click.wav', 'click', 0.294, 2, 0.230091, 'preload', 80, 1),
  'confirm': wav('UI/sfx-ui-confirm.wav', 'confirm', 0.180, 2, 0.895442, 'preload', 80, 1),
  'invalid': wav('UI/sfx-ui-invalid.wav', 'invalid', 0.126, 3, 0.479320, 'demand', 80, 1),
  'open': wav('UI/sfx-ui-panel.wav', 'open', 0.231, 2, 0.716327, 'preload', 80, 1),
  'phase': wav('UI/sfx-ui-phase.wav', 'phase', 0.200, 2, 0.332676, 'demand', 80, 1),
  'turn': wav('UI/sfx-ui-turn.wav', 'turn', 0.211, 2, 1.372426, 'demand', 80, 1),
} as const
export type OfficialId = keyof typeof officialEffects
export type OfficialEffect = typeof officialEffects[OfficialId]
export type EffectId = ProceduralId | OfficialId

const redirects = {
  navigate:'open', close:'open', target:'card', material:'card', test:'click',
  dimension:'spell', cancelAttack:'cancelSpell', blocked:'cancelSpell',
} as const

export function effectAsset(id: EffectId): EffectAsset {
  const key = Object.hasOwn(redirects,id) ? redirects[id as keyof typeof redirects] : id
  if (!Object.hasOwn(officialEffects,key)) return procedural(id as ProceduralId)
  const asset = officialEffects[key as OfficialId]
  const fallback = procedural(asset.fallback)
  return { ...fallback, id, channel:asset.channel, official:asset, url:asset.url,
    gain:asset.gain, priority:asset.priority, cooldown:asset.cooldown,
    origin:'Soundza', status:asset.url ? 'oficial' : 'provisório' }
}
