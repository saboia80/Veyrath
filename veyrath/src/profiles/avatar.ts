import type { ProfileStorage } from './storage'

export const PROFILE_AVATAR_KEY = 'veyrath.profile.avatar.v1'
export const MAX_AVATAR_BYTES = 1024 * 1024
const DATA_IMAGE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/

export function readProfileAvatar(storage: ProfileStorage): string | null {
  const value = storage.getItem(PROFILE_AVATAR_KEY)
  return value && value.length <= Math.ceil(MAX_AVATAR_BYTES / 3) * 4 + 32 && DATA_IMAGE.test(value) ? value : null
}

export function saveProfileAvatar(storage: ProfileStorage, value: string): void {
  if (value.length > Math.ceil(MAX_AVATAR_BYTES / 3) * 4 + 32 || !DATA_IMAGE.test(value)) throw new Error('Imagem inválida ou maior que 1 MB.')
  storage.setItem(PROFILE_AVATAR_KEY, value)
  if (storage.getItem(PROFILE_AVATAR_KEY) !== value) throw new Error('Não foi possível confirmar a gravação da imagem.')
}
