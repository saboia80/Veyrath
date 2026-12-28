import { useState } from 'react'
import { catalog } from '../../cards/alpha'
import { factionLabel } from '../../cards/factions'
import type { CardDefinition, Faction } from '../../types/game'
import { CardControl } from '../cards/Card'
import { cardInformation, factionIdentity } from '../cards/cardInformation'
import { defaultFilters, filteredCards, cardCost, cardType, type Filters, type CatalogSort, type CatalogType } from '../../decks/catalog'
import { inclusionError, changeDeck } from '../../decks/validation'
import type { SavedDeck } from '../../decks/types'
import { ALPHA_FORMAT } from '../../engine/validation/deck'

const typeNames={creature:'Criatura',spell:'Magia',trap:'Armadilha',convergence:'Convergência'}
export function DeckCatalog({deck,onChange,onInspect,readonly=false}:{deck?:SavedDeck;onChange?:(deck:SavedDeck)=>void;onInspect:(card:CardDefinition)=>void;readonly?:boolean}){
  const [filters,setFilters]=useState<Filters>(defaultFilters)
  const change=(id:string,delta:1|-1)=>{if(deck&&!readonly)onChange?.(changeDeck(deck,id,delta))}
  const set=<K extends keyof Filters>(key:K,value:Filters[K])=>setFilters(f=>({...f,[key]:value}))
  const cards=filteredCards(deck,filters)
  return <section className="db-panel db-catalog"><div className="db-catalog-header"><h2>{deck?"Catálogo":"Catálogo de Cartas"} <small>{cards.length}/{Object.values(catalog).length}{!deck && cards.length === Object.values(catalog).length ? ' (100% COMPLETO)' : ''}</small></h2><input aria-label="Pesquisar cartas" placeholder="Nome, ID, habilidade ou efeito" value={filters.query} onChange={e=>set('query',e.target.value)}/>
      <div className="db-factions">{(Object.keys(factionIdentity) as Faction[]).map(f=><button key={f} style={{color:factionIdentity[f].color}} aria-pressed={filters.factions.includes(f)} onClick={()=>set('factions',filters.factions.includes(f)?filters.factions.filter(x=>x!==f):[...filters.factions,f])}>{factionIdentity[f].icon} {f}</button>)}</div>
      <div className="db-filters">
        {!deck&&<label>Coleção<select value={filters.collection} onChange={e=>set('collection',e.target.value as Filters['collection'])}><option value="all">Todas</option><option value="alpha001">Alpha 001 — A Grande Fratura</option><option value="alpha002">Alpha 002 — Ecos da Convergência</option></select></label>}
        <label>Tipo<select value={filters.type} onChange={e=>set('type',e.target.value as CatalogType)}><option value="all">Todos</option>{Object.entries(typeNames).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>
        <label>Custo<select value={filters.cost} onChange={e=>set('cost',e.target.value)}><option value="all">Todos</option>{[...new Set(Object.values(catalog).map(cardCost))].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true})).map(c=><option key={c}>{c}</option>)}</select></label>
        <label>Raridade<select value={filters.rarity} onChange={e=>set('rarity',e.target.value)}><option value="all">Todas</option><option>Épica</option><option>Não definida</option></select></label>
        {deck&&<label>Presença<select value={filters.presence} onChange={e=>set('presence',e.target.value)}><option value="all">Todas</option><option value="present">No deck</option><option value="absent">Ausentes</option><option value="available">Disponíveis</option></select></label>}
        <label>Ordenar<select value={filters.sort} onChange={e=>set('sort',e.target.value as CatalogSort)}>{[['name','Nome'],['id','ID'],['cost','Custo'],['attack','ATQ'],['resistance','RES'],['faction','Facção'],['type','Tipo']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        <button onClick={()=>setFilters(defaultFilters)}>Limpar Filtros</button>
      </div></div>
      <div className="db-card-grid">{cards.map(card=>{
        const list=deck?(card.convergence?deck.convergence:deck.main):[],count=list.filter(x=>x===card.id).length,reason=deck?inclusionError(deck,card.id):undefined
        return <div className="db-catalog-item" data-catalog-card={card.id} key={card.id}>
          <CardControl info={cardInformation(card)} variant="zone" className="db-catalog-card" onInspect={()=>onInspect(card)} onActivate={()=>deck?change(card.id,1):onInspect(card)} disabled={!!deck&&(readonly||!!reason)} actionLabel={deck?"Adicionar":"Inspecionar"}/>
          <strong className="db-card-name">{card.name}</strong><small>{factionLabel(card)} · {cardCost(card)} · {typeNames[cardType(card)]}</small>
          {deck&&<div className="db-quantity"><button disabled={readonly||count===0} onClick={()=>change(card.id,-1)} aria-label={'Remover '+card.name}>−</button><b>{count}/{card.convergence?1:ALPHA_FORMAT.mainCopies}</b><button disabled={readonly||!!reason} title={reason} onClick={()=>change(card.id,1)} aria-label={'Adicionar '+card.name}>+</button></div>}
          {deck&&reason&&<small className="db-muted">{reason}</small>}
        </div>
      })}{!cards.length&&<p>Nenhuma carta encontrada.</p>}</div>
    </section>
}
