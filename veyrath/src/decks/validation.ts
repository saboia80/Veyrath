import { catalog } from '../cards/alpha'
import { ALPHA_FORMAT, listIssues } from '../engine/validation/deck'
import type { SavedDeck } from './types'
import { compatibility } from './statistics'

export function deckValidation(deck: SavedDeck) {
  const errors = [...listIssues(deck.main,'main'),...listIssues(deck.convergence,'convergence')]
  const warnings: string[] = []
  if (!deck.main.some(id=>catalog[id]?.kind==='creature'&&!catalog[id].convergence)) warnings.push('Deck sem criaturas convencionais.')
  for (const item of compatibility(deck)) if(item.status!=='compatible') warnings.push(item.name+': materiais incompletos no deck principal.')
  return {valid:errors.length===0,errors,warnings}
}
export function inclusionError(deck: SavedDeck,id:string): string | undefined {
  if (!Object.hasOwn(catalog,id)) return 'Carta desconhecida.'
  const zone=catalog[id].convergence?'convergence':'main'
  const list=deck[zone], max=zone==='main'?ALPHA_FORMAT.mainSize:ALPHA_FORMAT.convergenceSize
  const copies=zone==='main'?ALPHA_FORMAT.mainCopies:ALPHA_FORMAT.convergenceCopies
  if (list.filter(x=>x===id).length>=copies) return 'Limite de '+copies+' cópias atingido.'
  if (list.length>=max) return 'Deck '+(zone==='main'?'principal':'de Convergência')+' cheio.'
}
export function changeDeck(deck: SavedDeck,id:string,delta:1|-1): SavedDeck {
  if (!Object.hasOwn(catalog,id)) return deck
  const zone=catalog[id].convergence?'convergence':'main'
  const list=deck[zone]
  if(delta===1) return inclusionError(deck,id)?deck:{...deck,[zone]:[...list,id]}
  const index=list.indexOf(id)
  if(index<0)return deck
  const next=list.filter((_,i)=>i!==index)
  return {...deck,[zone]:next,featured:deck.featured===id&&!next.includes(id)?undefined:deck.featured}
}
