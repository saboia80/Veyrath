export const CHANNELS = ['master','music','ui','combat','convergence'] as const
export type Channel = typeof CHANNELS[number]
export type EffectChannel = Exclude<Channel,'master'|'music'>
export interface AudioSettings extends Record<Channel, number> {
  schema: 1
  muted: boolean
  musicEnabled: boolean
  effectsEnabled: boolean
  battle: '01' | '02' | 'auto'
}
export const AUDIO_KEY = 'veyrath.audio.v1'
export const DEFAULT_AUDIO: Readonly<AudioSettings> = Object.freeze({
  schema: 1, master: 80, music: 45, ui: 65, combat: 75, convergence: 85,
  muted: false, musicEnabled: true, effectsEnabled: true, battle: '01',
})

export function parseAudio(raw: unknown): AudioSettings {
  const next = { ...DEFAULT_AUDIO }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return next
  const data = raw as Record<string, unknown>
  if (data.schema !== undefined && data.schema !== 1) return next
  for (const channel of CHANNELS) {
    const volume = data[channel]
    if (typeof volume === 'number' && Number.isFinite(volume)) next[channel] = Math.min(100, Math.max(0, Math.round(volume)))
  }
  for (const key of ['muted','musicEnabled','effectsEnabled'] as const) {
    if (typeof data[key] === 'boolean') next[key] = data[key]
  }
  if (data.battle === '02' || data.battle === 'auto') next.battle = data.battle
  return next
}

export function readAudio(): AudioSettings {
  try { return parseAudio(JSON.parse(localStorage.getItem(AUDIO_KEY) ?? 'null')) }
  catch { return { ...DEFAULT_AUDIO } }
}

export function saveAudio(settings: AudioSettings): boolean {
  try { localStorage.setItem(AUDIO_KEY, JSON.stringify(parseAudio(settings))); return true }
  catch { return false }
}

export function level(settings: AudioSettings, channel: Channel): number {
  if (channel === 'master' ? settings.muted : channel === 'music' ? !settings.musicEnabled : !settings.effectsEnabled) return 0
  return settings[channel] / 100
}
