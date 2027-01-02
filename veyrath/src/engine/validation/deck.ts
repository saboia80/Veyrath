import { catalog } from '../../cards/alpha'
import { RULES } from '../rules/config'

export type DeckZone = 'main' | 'convergence'
export type DeckIssueCode = 'incomplete' | 'size' | 'copies' | 'unknown' | 'incompatible'
export interface DeckIssue { zone: DeckZone; code: DeckIssueCode; message: string; cardId?: string }
export const ALPHA_FORMAT = Object.freeze({ id:'alpha' as const, mainSize:RULES.deckSize, mainCopies:RULES.copies, convergenceSize:RULES.convergence, convergenceCopies:1 })
export function listIssues(deck: readonly string[], zone: DeckZone, allowDraft = false): DeckIssue[] {
  const issues: DeckIssue[] = []
  const max = zone === 'main' ? ALPHA_FORMAT.mainSize : ALPHA_FORMAT.convergenceSize
  const copies = zone === 'main' ? ALPHA_FORMAT.mainCopies : ALPHA_FORMAT.convergenceCopies
  if (deck.length > max) issues.push({zone,code:'size',message:'Limite de '+max+' cartas excedido.'})
  if (zone === 'main' && !allowDraft && deck.length < max) issues.push({zone,code:'incomplete',message:'Deck principal precisa de '+max+' cartas. Faltam '+(max-deck.length)+'.'})
  const counts = new Map<string,number>()
  for (const id of deck) {
    const card = Object.hasOwn(catalog,id) ? catalog[id] : undefined
    if (!card) issues.push({zone,code:'unknown',cardId:id,message:'Carta desconhecida: '+id})
    else if (Boolean(card.convergence) !== (zone==='convergence')) issues.push({zone,code:'incompatible',cardId:id,message:'Tipo incompatível: '+card.name})
    counts.set(id,(counts.get(id)??0)+1)
  }
  for(const [id,count] of counts) if(count>copies) issues.push({zone,code:'copies',cardId:id,message:'Limite de '+copies+' cópias excedido: '+id})
  return issues
}
export function validateDeck(deck: readonly string[]): string[] {
  return listIssues(deck,'main').map(issue=>issue.message)
}
