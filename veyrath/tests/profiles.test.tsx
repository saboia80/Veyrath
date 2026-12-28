import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { AUDIO_KEY, DEFAULT_AUDIO, readAudio, saveAudio, validStoredAudio } from '../src/audio/settings'
import { initialDecks } from '../src/decks/presets'
import { readDecks, saveDecks, STORAGE_KEY } from '../src/decks/storage'
import { createGame } from '../src/engine'
import { DEFAULT_VISUAL_SETTINGS, readVisualSettings, saveVisualSettings, VISUAL_SETTINGS_KEY } from '../src/visual/settings'
import { PROFILE_BACKUP_KEY, PROFILE_KEY, PROFILE_SELECTION_KEY, createProfile, loadProfiles, profileStorage, renameProfile, saveProfiles, selectProfile } from '../src/profiles/storage'
import { ProfileMenu } from '../src/components/visual/ProfileMenu'
import { readProfileAvatar, saveProfileAvatar } from '../src/profiles/avatar'
import { MainMenu } from '../src/components/visual/MainMenu'
import { DuelSetup } from '../src/components/decks/DuelSetup'
import { OFFICIAL_VISUAL_ART } from '../src/visual/artwork'

class Memory {
  data = new Map<string,string>()
  failKey = ''
  getItem(key: string) { return this.data.get(key) ?? null }
  setItem(key: string,value: string) { if (key === this.failKey) throw new Error('Quota'); this.data.set(key,value) }
}

describe('Perfis locais', () => {
  it('guarda a foto no perfil correto e preserva a anterior em caso de erro', () => {
    const store = new Memory()
    const first = profileStorage(store, 'first')
    const second = profileStorage(store, 'second')
    const image = 'data:image/png;base64,aGVsbG8='
    saveProfileAvatar(first, image)
    expect(readProfileAvatar(profileStorage(store, 'first'))).toBe(image)
    expect(readProfileAvatar(second)).toBeNull()
    expect(() => saveProfileAvatar(first, 'data:image/svg+xml;base64,aGVsbG8=')).toThrow()
    expect(readProfileAvatar(first)).toBe(image)
    store.failKey = 'veyrath.profile.v1.first.veyrath.profile.avatar.v1'
    expect(() => saveProfileAvatar(first, 'data:image/jpeg;base64,d29ybGQ=')).toThrow()
    expect(readProfileAvatar(first)).toBe(image)
  })
  it('migra com cópia verificada, mantém originais e repete sem duplicar', () => {
    const store = new Memory()
    saveDecks(store, initialDecks('2026-01-01T00:00:00.000Z'))
    saveVisualSettings(store, { ...DEFAULT_VISUAL_SETTINGS, ambient:false })
    expect(saveAudio({ ...DEFAULT_AUDIO, music: 21 }, store)).toBe(true)
    const originals = [STORAGE_KEY,VISUAL_SETTINGS_KEY,AUDIO_KEY].map(key => store.getItem(key))
    const profiles = loadProfiles(store)
    const copy = profileStorage(store, profiles.activeId)
    expect([STORAGE_KEY,VISUAL_SETTINGS_KEY,AUDIO_KEY].map(key => copy.getItem(key))).toEqual(originals)
    expect([STORAGE_KEY,VISUAL_SETTINGS_KEY,AUDIO_KEY].map(key => store.getItem(key))).toEqual(originals)
    expect(JSON.parse(store.getItem(PROFILE_BACKUP_KEY)!).values[STORAGE_KEY]).toBe(originals[0])
    expect(loadProfiles(store)).toEqual(profiles)
    expect(profiles.profiles).toHaveLength(1)
  })
  it('isola decks, preferências, seleções e recursos entre perfis e recarrega', () => {
    const store = new Memory()
    let profiles = loadProfiles(store)
    const first = profileStorage(store, profiles.activeId)
    saveDecks(first, initialDecks('2026-01-01T00:00:00.000Z'))
    saveVisualSettings(first, { ...DEFAULT_VISUAL_SETTINGS, ambient:false })
    saveAudio({ ...DEFAULT_AUDIO, music: 12 }, first)
    first.setItem(PROFILE_SELECTION_KEY, '{"schema":1,"choices":{"local":["preset-alpha-2","preset-alpha-1"]}}')
    profiles = saveProfiles(store, createProfile(profiles, 'second-profile', 'Arconte'))
    const second = profileStorage(store, profiles.activeId)
    expect(readDecks(second).needsSeed).toBe(true)
    expect(readVisualSettings(second).settings.ambient).toBe(true)
    expect(readAudio(second).music).toBe(DEFAULT_AUDIO.music)
    expect(second.getItem(PROFILE_SELECTION_KEY)).toBeNull()
    saveAudio({ ...DEFAULT_AUDIO, music: 75 }, second)
    profiles = saveProfiles(store, renameProfile(profiles, 'second-profile', 'Renomeado'))
    profiles = saveProfiles(store, selectProfile(profiles, 'local-inicial'))
    expect(loadProfiles(store)).toEqual(profiles)
    expect(readAudio(first).music).toBe(12)
    expect(readAudio(second).music).toBe(75)
    expect(readDecks(first).decks).toHaveLength(2)
    expect(profiles.profiles.map(p => [p.essence,p.resonance])).toEqual([[0,0],[0,0]])
    profiles = saveProfiles(store, { ...profiles, profiles: profiles.profiles.map(p =>
      p.id === 'second-profile' ? { ...p, essence: 7, resonance: 3 } : p) })
    expect(loadProfiles(store).profiles.map(p => [p.essence,p.resonance])).toEqual([[0,0],[7,3]])
    const game = createGame(undefined, () => 0)
    expect([game.players[0].essence, game.players[0].resonance]).toEqual([1,0])
  })
  it('preserva dados em falhas de gravação e retoma uma migração parcial', () => {
    const store = new Memory()
    store.setItem(STORAGE_KEY, '{dados-invalidos')
    store.failKey = PROFILE_BACKUP_KEY
    expect(() => loadProfiles(store)).toThrow('Quota')
    expect(store.getItem(STORAGE_KEY)).toBe('{dados-invalidos')
    expect(store.getItem(PROFILE_KEY)).toBeNull()
    store.failKey = PROFILE_KEY
    expect(() => loadProfiles(store)).toThrow('Quota')
    expect(store.getItem(PROFILE_BACKUP_KEY)).toContain('{dados-invalidos')
    store.failKey = ''
    const registry = loadProfiles(store)
    expect(readDecks(profileStorage(store, registry.activeId)).error).toContain('preservados')
    expect(store.getItem(STORAGE_KEY)).toBe('{dados-invalidos')
    expect(loadProfiles(store)).toEqual(registry)
  })
  it('não substitui um registro de perfis inválido', () => {
    const store = new Memory()
    store.setItem(PROFILE_KEY, '{inválido')
    expect(() => loadProfiles(store)).toThrow()
    expect(store.getItem(PROFILE_KEY)).toBe('{inválido')
    expect(store.getItem(PROFILE_BACKUP_KEY)).toBeNull()
  })
  it('detecta preferências de áudio malformadas antes de sobrescrever', () => {
    expect(validStoredAudio(null)).toBe(true)
    expect(validStoredAudio(JSON.stringify(DEFAULT_AUDIO))).toBe(true)
    expect(validStoredAudio('{inválido')).toBe(false)
    expect(validStoredAudio('{"schema":2}')).toBe(false)
    expect(validStoredAudio('{"schema":1,"music":"alto"}')).toBe(false)
  })
  it('restaura a seleção de decks salva para cada perfil na preparação do duelo', () => {
    const store = new Memory()
    const first = profileStorage(store, 'first')
    const second = profileStorage(store, 'second')
    first.setItem(PROFILE_SELECTION_KEY, JSON.stringify({ schema: 1, choices: { local: ['preset-alpha-2', 'preset-alpha-1'] } }))
    second.setItem(PROFILE_SELECTION_KEY, JSON.stringify({ schema: 1, choices: { local: ['preset-alpha-1', 'preset-alpha-2'] } }))
    const decks = initialDecks('2026-01-01T00:00:00.000Z')
    const show = (storage: Memory | ReturnType<typeof profileStorage>) => renderToStaticMarkup(<DuelSetup decks={decks} storage={storage}
      selectionKey={PROFILE_SELECTION_KEY} onStart={()=>{}}/>)
    expect(show(first)).toContain('value="preset-alpha-2" selected=""')
    expect(show(second)).toContain('value="preset-alpha-1" selected=""')
    expect(first.getItem(PROFILE_SELECTION_KEY)).not.toBe(second.getItem(PROFILE_SELECTION_KEY))
  })
  it('mostra perfil ativo, contadores e navegação preservando o vídeo', () => {
    const active = {id:'player-one',name:'Jogador',essence:0,resonance:0}
    const profileMenu = {active,profiles:[active],error:'',onSelect:()=>{},onCreate:()=>{},onRename:()=>{}}
    const bar = renderToStaticMarkup(<ProfileMenu {...profileMenu} onSettings={()=>{}}/>)
    expect(bar).toContain('Perfil local')
    expect(bar).toContain('Jogador')
    expect(bar).toContain('Essence')
    expect(bar).toContain('Resonance')
    const menu = renderToStaticMarkup(<MainMenu profileMenu={profileMenu} settings={DEFAULT_VISUAL_SETTINGS}
      backgroundUrl={OFFICIAL_VISUAL_ART.menu.background} onNavigate={()=>{}}/>)
    expect(menu).toContain('loop=""')
    expect(menu).toContain('Contra a IA')
    expect(menu).toContain('Abrir configurações')
    expect(menu).not.toContain('4.000')
  })
})
