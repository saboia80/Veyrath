import { catalog } from '../cards/alpha'
import { cardFactions, factionLabel } from '../cards/factions'
import type { CardDefinition, Faction } from '../types/game'
import { inclusionError } from './validation'
import type { SavedDeck } from './types'
export type CatalogType='creature'|'spell'|'trap'|'convergence'|'all'
export type CatalogSort='name'|'id'|'cost'|'attack'|'resistance'|'faction'|'type'
export interface Filters {collection?: "all"|"alpha001"|"alpha002";query:string;factions:Faction[];type:CatalogType;cost:string;rarity:string;presence:string;sort:CatalogSort}
export const defaultFilters:Filters={collection:"all",query:'',factions:[],type:'all',cost:'all',rarity:'all',presence:'all',sort:'name'}
export const normalize=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('pt-BR')
export const cardType=(c:CardDefinition)=>c.convergence?'convergence':c.kind
export const cardCost=(c:CardDefinition)=>c.convergence?'Fusão '+c.convergence.essence+' E + '+c.convergence.resonance+' R':String(c.cost)
export function filteredCards(deck:SavedDeck|undefined,filters:Filters):CardDefinition[]{
  const q=normalize(filters.query.trim()), all=deck?[...deck.main,...deck.convergence]:[]
  return Object.values(catalog).filter(c=>{
    const info=c.kind==='creature'?c.ability.name+' '+c.ability.description:c.description
    return (!filters.collection||filters.collection==="all"||(filters.collection==="alpha002")===!!c.convergence)&&(!q||normalize(c.name+' '+c.id+' '+info).includes(q))&&
      (!filters.factions.length||cardFactions(c).some(f=>filters.factions.includes(f)))&&
      (filters.type==='all'||filters.type===cardType(c))&&
      (filters.cost==='all'||filters.cost===cardCost(c))&&
      (filters.rarity==='all'||filters.rarity===(c.convergence?c.rarity:'Não definida'))&&
      (filters.presence==='all'||(filters.presence==='present'&&all.includes(c.id))||(filters.presence==='absent'&&!all.includes(c.id))||(filters.presence==='available'&&!!deck&&!inclusionError(deck,c.id)))
  }).sort((a,b)=>{
    const key=filters.sort
    if(key==='attack'||key==='resistance'){
      if(a.kind!=='creature'||b.kind!=='creature')return Number(b.kind==='creature')-Number(a.kind==='creature')||a.id.localeCompare(b.id)
      return a[key]-b[key]||a.id.localeCompare(b.id)
    }
    if(key==='cost')return Number(!!a.convergence)-Number(!!b.convergence)||(a.convergence?.essence??a.cost!)-(b.convergence?.essence??b.cost!)||a.id.localeCompare(b.id)
    const value=(c:CardDefinition)=>key==='faction'?factionLabel(c):key==='type'?cardType(c):c[key]
    return value(a).localeCompare(value(b),'pt-BR')||a.id.localeCompare(b.id)
  })
}
