import { experimentalDecks } from '../cards/alpha'
import { experimentalConvergenceDecks } from '../cards/alpha002'
import type { SavedDeck } from './types'

export function initialDecks(now=new Date().toISOString()): SavedDeck[] {
  return experimentalDecks.map((main,i)=>({id:'preset-alpha-'+(i+1),name:'Alpha 001 · Deck '+(i+1),description:'Deck experimental original',createdAt:now,updatedAt:now,schema:1,format:'alpha',main:[...main],convergence:[...experimentalConvergenceDecks[i]],featured:i===0?'alpha-003':'alpha-006',preset:true}))
}
