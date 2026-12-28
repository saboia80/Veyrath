import { describe, expect, it } from 'vitest'
import { duelEssence } from '../src/profiles/rewards'
import { rewardDuel, saveProfiles, loadProfiles } from '../src/profiles/storage'

const win = { kind: 'Dominação', winner: 0 } as const
const loss = { kind: 'Dominação', winner: 1 } as const

describe('recompensas de duelo', () => {
  it('calcula os valores por modo e não recompensa empates', () => {
    expect([duelEssence('ai', win), duelEssence('ai', loss), duelEssence('local', win), duelEssence('local', loss)]).toEqual([100, 50, 125, 62])
    expect(duelEssence('ai', {kind:'Empate'})).toBe(0)
  })
  it('credita apenas o perfil indicado e evita repetir a recompensa após recarga', () => {
    const data = new Map<string,string>()
    const storage = {getItem: (key:string) => data.get(key) ?? null, setItem: (key:string, value:string) => { data.set(key,value) }}
    const initial = {schema:1 as const, activeId:'a', profiles:[{id:'a',name:'A',essence:0,resonance:7},{id:'b',name:'B',essence:4,resonance:2}]}
    saveProfiles(storage, rewardDuel(initial, 'a', 'partida-1', 125))
    const restored = loadProfiles(storage)
    expect(restored.profiles.map(p => [p.essence,p.resonance])).toEqual([[125,7],[4,2]])
    expect(rewardDuel(restored, 'a', 'partida-1', 125)).toEqual(restored)
  })
})
