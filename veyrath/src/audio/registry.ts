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
export type EffectId = UiId | keyof typeof combat | Faction | 'hybrid' | 'fracture' | 'materialize' | keyof typeof hybrids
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
  channel: EffectChannel
  gain: number
  priority: number
  cooldown: number
  url?: string
  origin: string
  status: 'provisório' | 'oficial'
}
export function effectAsset(id: EffectId): EffectAsset {
  const uiSound = Object.hasOwn(ui, id)
  const faction = Object.hasOwn(factions, id)
  const hybrid = Object.hasOwn(hybrids, id)
  const ordinary = Object.hasOwn(combat, id)
  const channel = uiSound ? 'ui' : ordinary || faction ? 'combat' : 'convergence'
  const folder = faction ? 'factions' : id === 'ending' ? 'results' : channel
  const url = assetUrl(folder, id)
  const important = ['mutual','ending','direct','return','cancelAttack','cancelSpell','invalid'].includes(id)
  const profile: SoundProfile = faction ? factions[id as Faction] : hybrid ?
    { ...factions.convergence, texture: signatures[id as keyof typeof hybrids], center: hybrids[id as keyof typeof hybrids], duration: .57 } :
    uiSound ? { texture: 'wood', center: ui[id as UiId], noise: .25, duration: id === 'test' ? .32 : .085 } :
    ordinary ? { texture: important ? 'dark' : 'wood', center: combat[id as keyof typeof combat],
      noise: ['draw','windup','void','destruction'].includes(id) ? .76 : .32, duration: important ? .31 : .18 } :
    { ...factions.convergence, center: id === 'fracture' ? 93 : id === 'materialize' ? 265 : 170 }
  return { ...profile, id, channel, url, priority: important || channel === 'convergence' ? 3 : uiSound ? 1 : 2,
    cooldown: id === 'navigate' ? 135 : uiSound ? 65 : 32, gain: uiSound ? .18 : .25,
    origin: url ? 'proprietário' : 'Web Audio local', status: url ? 'oficial' : 'provisório' }
}
