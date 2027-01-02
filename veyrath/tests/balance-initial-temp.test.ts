import { it, expect } from 'vitest'
import { writeFileSync } from 'node:fs'
import { catalog } from '../src/cards/alpha'
import { newDeck } from '../src/decks/types'
import { deckValidation } from '../src/decks/validation'
import { createAiInput, createGame, execute } from '../src/engine'
import { chooseAiAction } from '../src/engine/ai-decision'
import { createAiRandom } from '../src/engine/ai-difficulty'
import type { PlayerId } from '../src/types/game'

it.skipIf(process.env.VEYRATH_BALANCE_INITIAL !== '1')('avalia decks de 35 usando motor e ações legais',()=>{
 const byName=(name:string)=>{const card=Object.values(catalog).find(c=>c.name===name);if(!card)throw Error(name);return card.id}
 const specs=[
  {name:'Primordial',cards:['Tharok, Presa Selvagem','Sylvara, Guardiã Ancestral','Vaelthar, Dragão das Origens','Broto Vigia','Coruja da Mata Antiga','Cervo da Aurora Verde','Druida de Verdan','Renascimento Selvagem','Seiva Renovadora','Fúria da Floresta'],ally:['Seraphys, Guardião da Luz','Aelion, Mensageiro Astral'],hybrids:['Aelgor, Guardião da Criação','Verdiel, Guardião do Jardim Celeste','Aurenor, Dragão do Jardim Solar']},
  {name:'Abissal',cards:['Vornek, Devorador de Almas','Malzeth, Ceifador do Vazio','Nharvok, Soberano da Ruína','Rastejante do Véu','Devorador de Ecos','Fera do Véu Partido','Cavaleiro do Luto','Pacto da Escuridão','Colheita de Almas','Último Suspiro'],ally:['Nyxara, Tecelã Dimensional','Zyren, Aprendiz do Éter'],hybrids:['Vhorzeth, Feiticeiro Proibido','Nyzareth, Feiticeira do Véu Proibido','Morzyra, Senhora do Éter Sombrio']},
  {name:'Tecnológica',cards:['KRX-01, Unidade Exploradora','Vektor-7, Sentinela Neural','Omega Kryon, Titã Mecânico','Drone Sentinela','Operador de Campo V-2','Guardião de Circuitos','Titã de Aço K-12','Barreira Portátil','Protocolo de Reparo','Blindagem Reativa'],ally:['Seraphys, Guardião da Luz','Aelion, Mensageiro Astral'],hybrids:['Elytron, Serafim Mecânico','Solvex, Sentinela do Firmamento','Caeltron, Guardião da Aurora Mecânica']},
  {name:'Celestial',cards:['Aelion, Mensageiro Astral','Seraphys, Guardião da Luz','Elyzhar, Juiz Celestial','Mensageiro do Alvorecer','Sentinela de Luz','Cavaleira da Alvorada','Sacerdotisa do Horizonte','Círculo de Cura','Luz Revigorante','Asas da Salvação'],ally:['Sylvara, Guardiã Ancestral','Tharok, Presa Selvagem'],hybrids:['Aelgor, Guardião da Criação','Verdiel, Guardião do Jardim Celeste','Aurenor, Dragão do Jardim Solar']},
  {name:'Arcana',cards:['Zyren, Aprendiz do Éter','Nyxara, Tecelã Dimensional','Zhaevor, Arquimago do Caos','Aprendiz das Runas','Escriba Dimensional','Maga das Correntes Astrais','Oráculo da Fratura','Fluxo Dimensional','Pulso Arcano','Selo da Anulação'],ally:['Malzeth, Ceifador do Vazio','Vornek, Devorador de Almas'],hybrids:['Vhorzeth, Feiticeiro Proibido','Nyzareth, Feiticeira do Véu Proibido','Morzyra, Senhora do Éter Sombrio']},
 ]
 const decks=specs.map(s=>{const main=[...s.cards.flatMap(n=>Array(3).fill(byName(n))),...Array(3).fill(byName(s.ally[0])),...Array(2).fill(byName(s.ally[1]))];const convergence=s.hybrids.map(byName);const d={...newDeck(s.name),main,convergence};expect(deckValidation(d).valid).toBe(true);expect(deckValidation(d).warnings).toEqual([]);return d})
 const games=[]
 for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)for(let swap=0;swap<2;swap++){
  const seed=20270101+a*1000+b*10+swap, seats=swap?[b,a]:[a,b], first=((a+b)%2 as PlayerId)
  const rng=[createAiRandom(seed^0xa11ce001),createAiRandom(seed^0xa11ce002)]
  let state=createGame([decks[seats[0]].main,decks[seats[1]].main],createAiRandom(seed),[decks[seats[0]].convergence,decks[seats[1]].convergence],first)
  expect(state.players.map(p=>p.hand.length)).toEqual([5,5])
  let actions=0,lastTurn=state.turn,turnActions=0,reason='',illegal=0,fail=0
  const summons:Record<string,number>={},convergences:Record<string,number>={}
  while(!state.outcome&&state.exhausted===null){
   if(state.turn>60||actions>=2400){reason='limite da partida';break}
   if(lastTurn!==state.turn){lastTurn=state.turn;turnActions=0}if(turnActions>=80){reason='limite do turno';break}
   const owner=state.pendingAbility?.owner??state.pendingResolution?.owner??state.active
   const input=createAiInput(state,owner);if(!input.legalActions.length){reason='sem ação legal';break}
   const decision=chooseAiAction(input,{difficulty:'guardiao',random:rng[owner]})
   if(!decision||!input.legalActions.some(x=>JSON.stringify(x)===JSON.stringify(decision.action))){illegal++;reason='decisão ilegal';break}
   const action=decision.action
   if(action.type==='summon'||action.type==='converge'){
    const instance=(action.type==='summon'?state.players[owner].hand:state.players[owner].convergence).find(c=>c.id===action.cardId)
    if(!instance)throw Error('instância não encontrada');const card=catalog[instance.definitionId]
    const key=card.name+(action.type==='summon'?' (custo '+('cost' in card?card.cost:'?')+')':'')
    const counts=action.type==='summon'?summons:convergences;counts[key]=(counts[key]??0)+1
   }
   const result=execute(state,action);if(!result.ok){fail++;reason='falha de execução: '+result.error;break}
   state=result.state;actions++;turnActions++
  }
  games.push({seed,seats:seats.map(i=>specs[i].name),first,turns:state.turn,actions,outcome:reason?'interrompida':state.outcome?.kind??'Esgotamento',winner:state.outcome&&'winner'in state.outcome?specs[seats[state.outcome.winner]].name:null,reason,illegal,fail,summons,convergences})
 }
 writeFileSync('balance-initial-temp.json',JSON.stringify({specs,games},null,2))
 expect(games).toHaveLength(20)
},120000)
