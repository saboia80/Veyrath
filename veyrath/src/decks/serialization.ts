import { listIssues } from '../engine/validation/deck'
import { newDeck } from './types'
import type { SavedDeck } from './types'

const keys=['id','name','description','createdAt','updatedAt','schema','format','main','convergence','featured','preset']
function isText(v:unknown,max:number): v is string {return typeof v==='string'&&v.length<=max}
function isDate(v:unknown): v is string{return typeof v==='string'&&Number.isFinite(Date.parse(v))}
export function parseDeck(value:unknown, allowPreset=false):SavedDeck {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Deck inválido.')
  const d=value as Record<string,unknown>
  if(Object.keys(d).some(key=>!keys.includes(key))||d.schema!==1||d.format!=='alpha'||!isText(d.id,128)||!d.id||!isText(d.name,100)||!d.name.trim()||!isDate(d.createdAt)||!isDate(d.updatedAt))throw new Error('Schema ou metadados inválidos.')
  if(d.description!==undefined&&!isText(d.description,1000)||d.preset!==undefined&&(!allowPreset||d.preset!==true))throw new Error('Metadados não permitidos.')
  if(!Array.isArray(d.main)||!Array.isArray(d.convergence)||![...d.main,...d.convergence].every(x=>typeof x==='string'))throw new Error('Listas de cartas inválidas.')
  const errors=[...listIssues(d.main,'main',true),...listIssues(d.convergence,'convergence',true)]
  if(errors.length)throw new Error(errors.map(x=>x.message).join(' '))
  if(d.featured!==undefined&&(typeof d.featured!=='string'||![...d.main,...d.convergence].includes(d.featured)))throw new Error('Carta de destaque inválida.')
  return {id:d.id,name:d.name.trim(),description:d.description as string|undefined,createdAt:d.createdAt,updatedAt:d.updatedAt,schema:1,format:'alpha',main:[...d.main],convergence:[...d.convergence],featured:d.featured as string|undefined,...(d.preset===true?{preset:true as const}:{})}
}
export function exportDeck(deck:SavedDeck):string {
  const {preset: _preset,...data}=deck
  return JSON.stringify(parseDeck(data),null,2)
}
export function importDeck(json:string):SavedDeck {
  if(json.length>100_000)throw new Error('Arquivo muito grande.')
  const deck=parseDeck(JSON.parse(json))
  return {...newDeck(deck.name),description:deck.description,main:deck.main,convergence:deck.convergence,featured:deck.featured}
}
