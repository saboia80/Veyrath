export type EffectIntensity = 'low' | 'medium' | 'high'
export interface DuelSettings { enabled: boolean; intensity: EffectIntensity; speed: 0.5 | 1 | 1.5 | 2; indicators: boolean; particles: boolean }
export const DEFAULT_DUEL_SETTINGS: Readonly<DuelSettings> = Object.freeze({ enabled: true, intensity: 'medium', speed: 1, indicators: true, particles: true })
export type CinematicMode = 'full' | 'reduced' | 'off'
export interface VisualSettings { cinematic?: CinematicMode; schema: 1; ambient: boolean; reducedMotion: boolean; intensity: EffectIntensity; duel?: DuelSettings }
export const VISUAL_SETTINGS_KEY = 'veyrath.visual.v1'
export const DEFAULT_VISUAL_SETTINGS: Readonly<VisualSettings> = Object.freeze({schema:1,ambient:true,reducedMotion:false,intensity:'medium'})
export interface VisualStorage { getItem(key:string):string|null; setItem(key:string,value:string):void }
export function parseVisualSettings(raw:unknown):VisualSettings {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Configurações inválidas.')
  const value=raw as Record<string,unknown>
  if(value.schema!==1||typeof value.ambient!=='boolean'||typeof value.reducedMotion!=='boolean'||typeof value.intensity!=='string'||!['low','medium','high'].includes(value.intensity))throw new Error('Schema visual desconhecido ou inválido.')
  const settings: VisualSettings = {schema:1,ambient:value.ambient,reducedMotion:value.reducedMotion,intensity:value.intensity as EffectIntensity}
  if (value.duel !== undefined) {
    if (!value.duel || typeof value.duel !== 'object' || Array.isArray(value.duel)) throw new Error('Configurações de duelo inválidas.')
    const duel = value.duel as Partial<DuelSettings>
    const { enabled, intensity, speed, indicators, particles } = duel
    if (typeof enabled !== 'boolean' || typeof indicators !== 'boolean' || typeof particles !== 'boolean' ||
        (intensity !== 'low' && intensity !== 'medium' && intensity !== 'high') ||
        (speed !== 0.5 && speed !== 1 && speed !== 1.5 && speed !== 2)) throw new Error('Configurações de duelo inválidas.')
    settings.duel = { enabled, intensity, speed, indicators, particles }
  }
  const mode = value.cinematic
  if (mode !== undefined) {
    if (mode !== 'full' && mode !== 'reduced' && mode !== 'off') throw new Error('Modo cinematográfico inválido.')
    settings.cinematic = mode
  }
  return settings
}
export function readVisualSettings(storage:VisualStorage):{settings:VisualSettings;error?:string} {
  try{
    const raw=storage.getItem(VISUAL_SETTINGS_KEY)
    return {settings:raw===null?{...DEFAULT_VISUAL_SETTINGS}:parseVisualSettings(JSON.parse(raw))}
  }catch(error){return {settings:{...DEFAULT_VISUAL_SETTINGS},error:'Não foi possível carregar as configurações. '+String(error)}}
}
export function saveVisualSettings(storage:VisualStorage,settings:VisualSettings):void {
  storage.setItem(VISUAL_SETTINGS_KEY,JSON.stringify(parseVisualSettings(settings)))
}
export function reducedMotion(settings:VisualSettings,systemReduced:boolean):boolean {
  return settings.reducedMotion||systemReduced
}
