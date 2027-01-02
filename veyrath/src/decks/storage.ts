import { initialDecks } from './presets'
import { parseDeck } from './serialization'
import type { SavedDeck } from './types'

export const STORAGE_KEY='veyrath.decks.v1'
export interface DeckStorage {getItem(key:string):string|null;setItem(key:string,value:string):void}
export function readDecks(storage:DeckStorage):{decks:SavedDeck[];error?:string;needsSeed?:true} {
  try{
    const value=storage.getItem(STORAGE_KEY)
    if(value===null)return {decks:initialDecks(),needsSeed:true}
    const data=JSON.parse(value)
    if(!data||data.schema!==1||!Array.isArray(data.decks)||Object.keys(data).some(k=>!['schema','decks'].includes(k)))throw new Error('Schema desconhecido ou dados corrompidos.')
    const decks:SavedDeck[]=data.decks.map((deck:unknown)=>parseDeck(deck,true))
    if(new Set(decks.map(d=>d.id)).size!==decks.length)throw new Error('Identificadores duplicados.')
    const defaults=initialDecks('2026-01-01T00:00:00.000Z')
    const migrated=decks.flatMap(deck=>{
      const index=defaults.findIndex((_,i)=>deck.id==='preset-alpha-'+(i+1))
      if(deck.preset && index>=0 && deck.main.length===20)
        return [{...defaults[index],createdAt:deck.createdAt,updatedAt:deck.updatedAt}]
      const extraIndex=defaults.findIndex((_,i)=>deck.id==='preset-alpha-35-'+(i+1))
      if(deck.preset && extraIndex>=0){
        if(decks.some(existing=>existing.preset && existing.id===defaults[extraIndex].id))return []
        return [{...deck,name:defaults[extraIndex].name}]
      }
      return [deck]
    })
    return {decks:migrated}
  }catch(error){return {decks:initialDecks(),error:'Falha na leitura dos decks. Os dados originais foram preservados. '+String(error)}}
}
export function saveDecks(storage:DeckStorage,decks:SavedDeck[]):void {
  const verified=decks.map(deck=>parseDeck(deck,true))
  if(new Set(verified.map(d=>d.id)).size!==verified.length)throw new Error('Identificadores duplicados.')
  storage.setItem(STORAGE_KEY,JSON.stringify({schema:1,decks:verified}))
}
