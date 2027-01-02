import { describe, expect, it } from 'vitest'
import { createGame, execute } from '../src/engine'
import { catalog } from '../src/cards/alpha'
import { officialArtByCard } from '../src/cards/artwork'
import { creatureAttackDamage } from '../src/engine/combat/preview'
import { createAiInput, enumerateLegalActions } from '../src/engine/ai'
import type { Command, Creature, GameState } from '../src/types/game'

const unit=(id:string,definitionId:string,resistance:number):Creature=>({id,definitionId,resistance,maxResistance:resistance,summonedTurn:0,attacked:false,modifiers:[]})
function setup():GameState {const s=createGame(undefined,()=>0.5,undefined,0);s.turn=3;s.phase='Preparação';s.players[0].capacity=10;s.players[0].essence=10;s.players[0].hand=[];return s}
function act(s:GameState,c:Command):GameState {const r=execute(s,c);if(!r.ok)throw new Error(r.error);return r.state}
function hidden(s:GameState,definitionId:string,owner:0|1=1) {s.players[owner].support[0]={id:'trap',definitionId,placedTurn:1,order:0}}

describe('magias e armadilhas Celestiais restantes',()=>{
  it('registra seis definições únicas com as artes correspondentes',()=>{
    const names=['Julgamento Radiante','Retorno à Alvorada','Luz Protetora','Asas da Salvação','Resposta do Firmamento','Muralha do Alvorecer']
    names.forEach((name,i)=>{const id='art-'+(140+i);expect(catalog[id].name).toBe(name);expect(catalog[id].faction).toBe('Celestial');expect(officialArtByCard[id]).toBeTruthy()})
  })
  it('Julgamento causa 700 após escudo, exige inimiga e paga o custo',()=>{
    let s=setup();s.players[0].creatures[0]=unit('a','art-088',600);s.players[1].creatures[0]=unit('e','alpha-005',1200)
    s.players[1].creatures[0]!.modifiers!.push({kind:'shield',amount:200,expiresTurn:null,negative:false,removable:true});s.players[0].hand.push({id:'j',definitionId:'art-140'})
    expect(execute(s,{type:'cast',cardId:'j',targetId:'a'}).ok).toBe(false)
    expect(enumerateLegalActions(s,0)).toContainEqual({type:'cast',cardId:'j',targetId:'e'})
    s=act(s,{type:'cast',cardId:'j',targetId:'e'});expect(s.players[1].creatures[0]?.resistance).toBe(700);expect(s.players[0].essence).toBe(6);expect(s.players[0].ruins.some(c=>c.id==='j')).toBe(true)
  })
  it('Retorno valida custo, facção e espaço e a criatura não ataca no turno de invocação',()=>{
    let s=setup();s.players[0].ruins.push({id:'ok',definitionId:'art-092'},{id:'alto',definitionId:'art-098'},{id:'outra',definitionId:'alpha-001'});s.players[0].hand.push({id:'r',definitionId:'art-141'})
    expect(execute(s,{type:'cast',cardId:'r',targetId:'alto'}).ok).toBe(false);expect(execute(s,{type:'cast',cardId:'r',targetId:'outra'}).ok).toBe(false)
    const full=structuredClone(s);full.players[0].creatures=full.players[0].creatures.map((_,i)=>unit('f'+i,'alpha-001',600))
    expect(execute(full,{type:'cast',cardId:'r',targetId:'ok'}).ok).toBe(false);expect(full.players[0].essence).toBe(10)
    s=act(s,{type:'cast',cardId:'r',targetId:'ok'});expect(s.players[0].creatures[0]?.summonedTurn).toBe(3);expect(s.players[0].essence).toBe(5)
    s.phase='Combate';expect(execute(s,{type:'attack',attackerId:'ok',target:{type:'core'}}).ok).toBe(false)
  })
  it.each([['art-142',400],['art-143',500]] as const)('%s reduz dano ou aplica escudo antes do combate',(def,reduction)=>{
    let s=setup();s.phase='Combate';s.players[0].creatures[0]=unit('a','alpha-005',2000);s.players[1].creatures[0]=unit('d','art-113',2000);hidden(s,def)
    const damage=creatureAttackDamage(s.players[0].creatures[0]!,s.players[1].creatures[0]!,s).damage
    s=act(s,{type:'attack',attackerId:'a',target:{type:'creature',id:'d'}})
    expect(s.players[1].creatures[0]?.resistance).toBe(2000-Math.max(0,damage-reduction));expect(s.players[1].ruins.some(c=>c.id==='trap')).toBe(true);expect(s.players[1].resonance).toBe(1)
  })
  it.each([['alpha-001',5000],['alpha-005',4800]] as const)('Muralha limita dano direto de %s ao mínimo zero',(attacker,expected)=>{
    let s=setup();s.phase='Combate';s.players[0].creatures[0]=unit('a',attacker,2000);hidden(s,'art-145')
    s=act(s,{type:'attack',attackerId:'a',target:{type:'core'}});expect(s.players[1].core).toBe(expected);expect(s.players[1].ruins.some(c=>c.id==='trap')).toBe(true)
  })
  it('Resposta cura no máximo até 5000 e ignora destruição por efeito ou vítima não Celestial',()=>{
    let s=setup();s.phase='Combate';s.players[1].core=4800;s.players[0].creatures[0]=unit('a','art-055',3200);s.players[1].creatures[0]=unit('d','art-088',100);hidden(s,'art-144')
    s=act(s,{type:'attack',attackerId:'a',target:{type:'creature',id:'d'}});expect(s.players[1].core).toBe(5000);expect(s.players[1].resonance).toBe(1)
    let t=setup();t.phase='Combate';t.players[0].creatures[0]=unit('a','art-055',3200);t.players[1].creatures[0]=unit('d','alpha-001',100);hidden(t,'art-144')
    t=act(t,{type:'attack',attackerId:'a',target:{type:'creature',id:'d'}});expect(t.players[1].support[0]?.id).toBe('trap')
    let u=setup();u.players[1].creatures[0]=unit('d','art-088',100);hidden(u,'art-144');u.players[0].hand.push({id:'j',definitionId:'art-140'})
    u=act(u,{type:'cast',cardId:'j',targetId:'d'});expect(u.players[1].support[0]?.id).toBe('trap')
  })
  it.each([false,true])('Resposta reage à destruição da Celestial por ataque ou retorno; mútua %s',mutual=>{
    let s=setup();s.phase='Combate';s.players[0].core=4100;s.players[0].creatures[0]=unit('cel','art-088',100);s.players[1].creatures[0]=unit('e','art-055',mutual?100:3000);hidden(s,'art-144',0)
    s=act(s,{type:'attack',attackerId:'cel',target:{type:'creature',id:'e'}})
    expect(s.players[0].creatures[0]).toBeNull();expect(s.players[1].creatures[0]===null).toBe(mutual);expect(s.players[0].core).toBe(4600);expect(s.players[0].ruins.some(c=>c.id==='trap')).toBe(true)
  })
  it('Resposta também ativa quando a defensora Celestial morre em destruição mútua',()=>{
    let s=setup();s.phase='Combate';s.players[1].core=4000;s.players[0].creatures[0]=unit('a','art-088',100);s.players[1].creatures[0]=unit('d','art-055',100)
    // A vítima do defensor também precisa ser Celestial.
    s.players[1].creatures[0]!.definitionId='art-104';hidden(s,'art-144')
    s=act(s,{type:'attack',attackerId:'a',target:{type:'creature',id:'d'}})
    expect(s.players[0].creatures[0]).toBeNull();expect(s.players[1].creatures[0]).toBeNull();expect(s.players[1].core).toBe(4500)
  })
  it('a identidade da armadilha posicionada continua oculta para a IA adversária',()=>{
    const s=setup();hidden(s,'art-144',1);const observation=createAiInput(s,0).observation
    expect(JSON.stringify(observation)).not.toContain('art-144')
  })
})
