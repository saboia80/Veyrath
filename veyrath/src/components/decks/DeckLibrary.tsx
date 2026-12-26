import { useState } from 'react'
import { cardFactions } from '../../cards/factions'
import { definition } from '../../cards/alpha'
import { cardInformation } from '../cards/cardInformation'
import { deckValidation } from '../../decks/validation'
import { deckStatistics } from '../../decks/statistics'
import { normalize } from '../../decks/catalog'
import type { SavedDeck } from '../../decks/types'
import { DeckValidityBadge } from './DeckValidityBadge'
export function DeckSummary({deck}:{deck:SavedDeck}){
  const featured=deck.featured??deck.main[0]??deck.convergence[0]
  const validation=deckValidation(deck),stats=deckStatistics(deck)
  const hybridFactions=[...new Set(deck.convergence.flatMap(id=>cardFactions(definition(id))))]
  return <div className="db-summary">{featured?<img src={cardInformation(definition(featured)).fullArt} alt={'Destaque: '+definition(featured).name}/>:<div className="db-empty-art">◇</div>}
    <div><h3>{deck.name}</h3><small>{deck.preset?'Predefinido · ':''}{deck.format.toUpperCase()} · {new Date(deck.updatedAt).toLocaleDateString('pt-BR')}</small><p>{deck.main.length}/20 principal · {deck.convergence.length}/10 Convergência</p><p>{Object.keys(stats.factions).join(' · ')||'Sem facções no deck principal'}</p>{hybridFactions.length>0&&<small>Facções híbridas: {hybridFactions.join(' · ')}</small>}{validation.valid?<DeckValidityBadge/>:<strong className="db-warn">Rascunho / inválido</strong>}</div></div>
}
export function DeckLibrary({decks,onOpen,onCreate,onDuplicate,onDelete,onExport,onImport,onDuel}:{decks:SavedDeck[];onOpen:(d:SavedDeck)=>void;onCreate:(name:string)=>void;onDuplicate:(d:SavedDeck)=>void;onDelete:(d:SavedDeck)=>void;onExport:(d:SavedDeck)=>void;onImport:(file:File)=>void;onDuel:(d:SavedDeck)=>void}){
  const [query,setQuery]=useState(''),[order,setOrder]=useState('name'),[name,setName]=useState('')
  const filtered=decks.filter(d=>normalize(d.name+' '+(d.description??'')).includes(normalize(query))).sort((a,b)=>(order==='date'?b.updatedAt.localeCompare(a.updatedAt):a.name.localeCompare(b.name,'pt-BR'))||a.id.localeCompare(b.id))
  return <section className="db-library"><div className="db-library-tools"><form onSubmit={e=>{e.preventDefault();if(name.trim()){onCreate(name);setName('')}}}><input aria-label="Nome do novo deck" placeholder="Nome do novo deck" required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/><button className="primary" type="submit">Criar deck</button></form><input aria-label="Pesquisar decks" placeholder="Pesquisar decks" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Ordenar decks" value={order} onChange={e=>setOrder(e.target.value)}><option value="name">Nome</option><option value="date">Atualização recente</option></select><label className="db-file">Importar JSON<input type="file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)onImport(file);e.target.value=''}}/></label></div>
    <div className="db-library-grid">{filtered.map(d=><article className="db-panel db-library-card" key={d.id} data-saved-deck={d.id}><DeckSummary deck={d}/><div className="db-library-actions"><button onClick={()=>onOpen(d)}>{d.preset?'Inspecionar':'Editar'}</button><button onClick={()=>onDuplicate(d)}>Duplicar</button><button onClick={()=>onExport(d)}>Exportar</button><button disabled={!deckValidation(d).valid} onClick={()=>onDuel(d)}>Usar em duelo</button>{!d.preset&&<button data-danger onClick={()=>onDelete(d)}>Excluir</button>}</div></article>)}
    {!filtered.length&&<p>Nenhum deck encontrado.</p>}</div></section>
}
