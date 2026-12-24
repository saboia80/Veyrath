import { useState } from 'react'
import { DeckSummary } from './DeckLibrary'
import { deckValidation } from '../../decks/validation'
import type { SavedDeck } from '../../decks/types'
export function DuelSetup({decks,preferred,onStart}:{decks:SavedDeck[];preferred?:string;onStart:(a:SavedDeck,b:SavedDeck)=>void}){
 const valid=decks.filter(d=>deckValidation(d).valid)
 const [first,setFirst]=useState(preferred??valid[0]?.id??''),[second,setSecond]=useState(valid[1]?.id??valid[0]?.id??'')
 const a=decks.find(d=>d.id===first),b=decks.find(d=>d.id===second)
 const ready=!!a&&!!b&&deckValidation(a).valid&&deckValidation(b).valid
 return <section className="db-setup"><h2>Preparação do duelo local</h2><div className="db-setup-grid">{([first,second] as const).map((id,i)=>{const selected=decks.find(d=>d.id===id);return <section className="db-panel" key={i}><h3>Jogador {i+1}</h3><label>Deck<select aria-label={'Deck do Jogador '+(i+1)} value={id} onChange={e=>(i===0?setFirst:setSecond)(e.target.value)}><option value="">Selecione</option>{decks.map(d=><option key={d.id} value={d.id}>{d.name}{deckValidation(d).valid?'':' (inválido)'}</option>)}</select></label>{selected&&<DeckSummary deck={selected}/>}</section>})}</div><button className="primary db-start" disabled={!ready} onClick={()=>{if(ready)onStart(a,b)}}>Iniciar duelo</button>{!ready&&<p className="db-warn">Selecione dois decks válidos.</p>}</section>
}
