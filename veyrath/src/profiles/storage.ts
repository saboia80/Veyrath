import { STORAGE_KEY } from '../decks/storage'
import { VISUAL_SETTINGS_KEY } from '../visual/settings'
import { AUDIO_KEY } from '../audio/settings'

export interface ProfileStorage { getItem(key: string): string | null; setItem(key: string, value: string): void }
export interface LocalProfile { id: string; name: string; essence: number; resonance: number }
export interface ProfileRegistry { schema: 1; activeId: string; profiles: LocalProfile[]; rewardedDuels?: string[] }
export const PROFILE_KEY = 'veyrath.profiles.v1'
export const PROFILE_BACKUP_KEY = 'veyrath.profiles.migration.v1.backup'
export const PROFILE_SELECTION_KEY = 'veyrath.duel.selection.v1'
export const DEFAULT_PROFILE_BALANCES = Object.freeze({ essence: 0, resonance: 0 })
const LEGACY_KEYS = [STORAGE_KEY, VISUAL_SETTINGS_KEY, AUDIO_KEY] as const
const INITIAL_ID = 'local-inicial'

function parseRegistry(raw: string): ProfileRegistry {
  const data: unknown = JSON.parse(raw)
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Registro de perfis inválido.')
  const registry = data as ProfileRegistry
  if (registry.schema !== 1 || !Array.isArray(registry.profiles) || !registry.profiles.length || typeof registry.activeId !== 'string') throw new Error('Schema de perfis inválido.')
  if (registry.rewardedDuels !== undefined && (!Array.isArray(registry.rewardedDuels) || registry.rewardedDuels.some(id => typeof id !== 'string'))) throw new Error('Registro de recompensas inválido.')
  const ids = new Set<string>()
  for (const profile of registry.profiles) {
    if (!profile || typeof profile.id !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(profile.id) || ids.has(profile.id) ||
      typeof profile.name !== 'string' || !profile.name.trim() || profile.name.length > 40 ||
      !Number.isSafeInteger(profile.essence) || profile.essence < 0 || !Number.isSafeInteger(profile.resonance) || profile.resonance < 0)
      throw new Error('Dados de perfil inválidos.')
    ids.add(profile.id)
  }
  if (!ids.has(registry.activeId)) throw new Error('Perfil ativo não encontrado.')
  return registry
}

export function profileStorage(storage: ProfileStorage, id: string): ProfileStorage {
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(id)) throw new Error('Identificador de perfil inválido.')
  return { getItem: key => storage.getItem(`veyrath.profile.v1.${id}.${key}`),
    setItem: (key, value) => storage.setItem(`veyrath.profile.v1.${id}.${key}`, value) }
}
function writeVerified(storage: ProfileStorage, key: string, value: string): void {
  storage.setItem(key, value)
  if (storage.getItem(key) !== value) throw new Error('Não foi possível verificar a gravação.')
}
export function loadProfiles(storage: ProfileStorage): ProfileRegistry {
  const existing = storage.getItem(PROFILE_KEY)
  if (existing !== null) return parseRegistry(existing)
  let backup = storage.getItem(PROFILE_BACKUP_KEY)
  if (backup === null) {
    backup = JSON.stringify({ schema: 1, values: Object.fromEntries(LEGACY_KEYS.map(key => [key, storage.getItem(key)])) })
    writeVerified(storage, PROFILE_BACKUP_KEY, backup)
  }
  const snapshot: unknown = JSON.parse(backup)
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) || (snapshot as { schema?: unknown }).schema !== 1 ||
    !(snapshot as { values?: unknown }).values || typeof (snapshot as { values: unknown }).values !== 'object') throw new Error('Cópia de segurança inválida.')
  const values = (snapshot as { values: Record<string, unknown> }).values
  const destination = profileStorage(storage, INITIAL_ID)
  for (const key of LEGACY_KEYS) {
    const value = values[key]
    if (value !== null && typeof value !== 'string') throw new Error('Cópia de segurança incompleta.')
    if (value !== null) {
      const previous = destination.getItem(key)
      if (previous !== null && previous !== value) throw new Error('Conflito na migração; dados preservados.')
      if (previous === null) writeVerified(destination, key, value as string)
    }
  }
  const result: ProfileRegistry = { schema: 1, activeId: INITIAL_ID, profiles: [{ id: INITIAL_ID, name: 'Jogador 1', ...DEFAULT_PROFILE_BALANCES }] }
  writeVerified(storage, PROFILE_KEY, JSON.stringify(result))
  return result
}
export function saveProfiles(storage: ProfileStorage, registry: ProfileRegistry): ProfileRegistry {
  const checked = parseRegistry(JSON.stringify(registry))
  writeVerified(storage, PROFILE_KEY, JSON.stringify(checked))
  return checked
}
export function createProfile(registry: ProfileRegistry, id: string, name: string): ProfileRegistry {
  return parseRegistry(JSON.stringify({ ...registry, activeId: id,
    profiles: [...registry.profiles, { id, name: name.trim(), ...DEFAULT_PROFILE_BALANCES }] }))
}
export function renameProfile(registry: ProfileRegistry, id: string, name: string): ProfileRegistry {
  if (!registry.profiles.some(profile => profile.id === id)) throw new Error('Perfil não encontrado.')
  return parseRegistry(JSON.stringify({ ...registry, profiles: registry.profiles.map(profile => profile.id === id ? { ...profile, name: name.trim() } : profile) }))
}
export function selectProfile(registry: ProfileRegistry, id: string): ProfileRegistry {
  return parseRegistry(JSON.stringify({ ...registry, activeId: id }))
}

export function rewardDuel(registry: ProfileRegistry, profileId: string, duelId: string, amount: number): ProfileRegistry {
  if (!duelId || !Number.isSafeInteger(amount) || amount < 0) throw new Error('Recompensa inválida.')
  if (registry.rewardedDuels?.includes(duelId)) return registry
  if (!registry.profiles.some(profile => profile.id === profileId)) throw new Error('Perfil não encontrado.')
  return parseRegistry(JSON.stringify({ ...registry, rewardedDuels: [...(registry.rewardedDuels ?? []), duelId], profiles: registry.profiles.map(profile => profile.id === profileId ? { ...profile, essence: profile.essence + amount } : profile) }))
}
