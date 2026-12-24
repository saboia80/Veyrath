import { catalog } from '../cards/alpha'
import { cardFactions } from '../cards/factions'
import type { CardDefinition } from '../types/game'
import type { SavedDeck } from './types'

export function compatibility(deck: SavedDeck) {
  const main=deck.main.map(id=>catalog[id]).filter(Boolean)
  return deck.convergence.flatMap(id=>{
    const c=catalog[id]
    if(!c?.convergence)return []
    const recipe=c.convergence
    const materials=recipe.factions.map(f=>[...new Set(main.filter(m=>m.kind==='creature'&&!m.convergence&&m.cost>=recipe.minOriginalCost&&m.faction===f).map(m=>m.name))])
    const count=materials.filter(m=>m.length>0).length
    return [{id,name:c.name,factions:recipe.factions,materials,status:count===2?'compatible':count===1?'partial':'missing'}]
  })
}
export function deckStatistics(deck: SavedDeck) {
  const main=deck.main.map(id=>catalog[id]).filter((c):c is Exclude<CardDefinition,{convergence:unknown}>=>!!c&&!c.convergence)
  const types={creature:0,spell:0,trap:0,convergence:deck.convergence.length}
  const curve:Record<number,number>={},factions:Record<string,number>={},creatureCurve:Record<number,number>={},hybrids:Record<string,number>={}
  let cost=0,attack=0,resistance=0
  for(const c of main){
    const value=c.cost!
    types[c.kind]++;curve[value]=(curve[value]??0)+1;cost+=value
    factions[c.faction]=(factions[c.faction]??0)+1
    if(c.kind==='creature'){attack+=c.attack;resistance+=c.resistance;creatureCurve[value]=(creatureCurve[value]??0)+1}
  }
  for(const id of deck.convergence){const c=catalog[id];if(c?.convergence){const label=cardFactions(c).join(' + ');hybrids[label]=(hybrids[label]??0)+1}}
  return {types,curve,factions,hybrids,creatureCurve,averageCost:main.length?cost/main.length:0,averageAttack:types.creature?attack/types.creature:0,averageResistance:types.creature?resistance/types.creature:0}
}
