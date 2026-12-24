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
    return {decks}
  }catch(error){return {decks:initialDecks(),error:'Falha na leitura dos decks. Os dados originais foram preservados. '+String(error)}}
}
export function saveDecks(storage:DeckStorage,decks:SavedDeck[]):void {
  const verified=decks.map(deck=>parseDeck(deck,true))
  if(new Set(verified.map(d=>d.id)).size!==verified.length)throw new Error('Identificadores duplicados.')
  storage.setItem(STORAGE_KEY,JSON.stringify({schema:1,decks:verified}))
}
