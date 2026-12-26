import { definition } from '../../cards/alpha'
import { factionLabel } from '../../cards/factions'
import type { CardDefinition } from '../../types/game'
import { DeckCatalog } from './DeckCatalog'
import { cardInformation, factionIdentity } from '../cards/cardInformation'
import { cardCost } from '../../decks/catalog'
import { inclusionError, changeDeck, deckValidation } from '../../decks/validation'
import { deckStatistics, compatibility } from '../../decks/statistics'
import type { SavedDeck } from '../../decks/types'
import { ALPHA_FORMAT } from '../../engine/validation/deck'
import { DeckValidityBadge } from './DeckValidityBadge'

export function DeckBuilder({deck, onChange, onInspect, readonly=false}:{
  deck:SavedDeck;onChange:(deck:SavedDeck)=>void;onInspect:(card:CardDefinition)=>void;readonly?:boolean
}){
  const change=(id:string,delta:1|-1)=>{if(!readonly)onChange(changeDeck(deck,id,delta))}
  const validation=deckValidation(deck)
  const compatible=compatibility(deck)
  const stats=deckStatistics(deck)
  function deckList(zone:'main'|'convergence'){
    const ids=deck[zone],max=zone==='main'?ALPHA_FORMAT.mainSize:ALPHA_FORMAT.convergenceSize
    return <section className="db-panel db-list" data-zone={zone}><h3>{zone==='main'?'Deck principal':'Deck de Convergência'} <span>{ids.length}/{max}</span></h3>
      {!ids.length&&<p className="db-muted">Adicione cartas pelo catálogo.</p>}
      {[...new Set(ids)].map(id=>{
        const card=definition(id),count=ids.filter(x=>x===id).length
        const match=compatible.find(c=>c.id===id)
        return <div className="db-deck-row" key={id} data-deck-card={id}>
          <button className="db-thumb" onClick={()=>onInspect(card)} aria-label={'Inspecionar '+card.name}><img src={cardInformation(card).fullArt} alt=""/></button>
          <div><strong>{card.name}</strong><small>{cardCost(card)} · {factionLabel(card)}</small>
          {match&&<small className={match.status==='compatible'?'db-good':'db-warn'}>{match.status==='compatible'?'Materiais compatíveis':match.status==='partial'?'Uma facção ausente':'Materiais ausentes'}</small>}
          {match&&<small>{match.factions.map((f,i)=>f+': '+(match.materials[i].join(', ')||'nenhum')).join(' · ')}</small>}</div>
          <div className="db-row-controls"><button disabled={readonly} aria-label={'Remover '+card.name} onClick={()=>change(id,-1)}>−</button><b>{count}</b><button disabled={readonly||!!inclusionError(deck,id)} title={inclusionError(deck,id)} aria-label={'Adicionar '+card.name} onClick={()=>change(id,1)}>+</button>
          <button disabled={readonly} aria-label={'Destacar '+card.name} aria-pressed={deck.featured===id} onClick={()=>onChange({...deck,featured:id})}>★</button></div>
        </div>
      })}
    </section>
  }
  return <div className="db-builder">
    <DeckCatalog deck={deck} onChange={onChange} onInspect={onInspect} readonly={readonly}/>
    <div className="db-side">{deckList('main')}{deckList('convergence')}
      <section className="db-panel db-statistics"><h3>Estatísticas</h3><div className="db-stat-tiles"><div>Criaturas <b>{stats.types.creature}</b></div><div>Magias <b>{stats.types.spell}</b></div><div>Armadilhas <b>{stats.types.trap}</b></div><div>Fusões <b>{stats.types.convergence}</b></div></div>
      <h4>Curva de Essência · média {stats.averageCost.toFixed(1)}</h4><div className="db-curve">{Array.from({length:11},(_,cost)=><div key={cost}><span>{stats.curve[cost]??0}</span><i style={{height:Math.max(2,(stats.curve[cost]??0)/Math.max(1,...Object.values(stats.curve))*70)}}/><small>{cost}</small></div>)}</div>
      <h4>Facções · principal</h4>{Object.entries(factionIdentity).map(([f,identity])=><div key={f} className="db-faction-stat"><span style={{color:identity.color}}>{f}</span><b>{stats.factions[f]??0}</b></div>)}
      <h4>Composição híbrida</h4><div className="db-hybrid-composition">{Object.entries(stats.hybrids).map(([f,n])=><p key={f}>{f}: {n}</p>)}</div>
      <p>ATQ médio {stats.averageAttack.toFixed(0)} · RES média {stats.averageResistance.toFixed(0)}</p><p>Criaturas por custo: {Object.entries(stats.creatureCurve).map(([cost,n])=>cost+': '+n).join(' · ')||'—'}</p>
      <h4>Validação</h4>{validation.errors.map((issue,i)=><p key={i} className="db-warn">{issue.message}</p>)}{validation.warnings.map((warning,i)=><p className="db-muted" key={i}>{warning}</p>)}{validation.valid&&<DeckValidityBadge>Deck válido para duelo.</DeckValidityBadge>}</section>
    </div>
  </div>
}
