import { describe, expect, it } from 'vitest'
import { createGame, execute } from '../src/engine'
import { catalog } from '../src/cards/alpha'
import { currentAttack, currentShield } from '../src/engine/effects/creatures'
import { previewCreatureAttack } from '../src/engine/combat/preview'
import { enumerateLegalActions } from '../src/engine/ai'
import type { Command, Creature, GameState } from '../src/types/game'

const unit=(id:string,definitionId:string,resistance:number):Creature=>({id,definitionId,resistance,maxResistance:resistance,summonedTurn:0,attacked:false,modifiers:[]})
function setup():GameState {const s=createGame(undefined,()=>0.5,undefined,0); s.turn=3; s.phase='Preparação'; s.players[0].capacity=10; s.players[0].essence=10; s.players[0].resonance=10; s.players[0].hand=[]; return s}
function act(s:GameState,c:Command):GameState {const r=execute(s,c);if(!r.ok)throw new Error(r.error);return r.state}
function summon(s:GameState,id:string,def:string):GameState {s.players[0].hand.push({id,definitionId:def});return act(s,{type:'summon',cardId:id})}

describe('cartas Tecnológicas',()=>{
  it('registra as 19 cartas com IDs distintos e os custos de 7 a 9 são alcançáveis',()=>{
    for(let i=59;i<=77;i++) expect(catalog[`art-${String(i).padStart(3,'0')}`]).toBeDefined()
    for(const id of ['art-073','art-074','art-075']) {let s=setup(); s=summon(s,id,id); expect(s.players[0].creatures[0]?.definitionId).toBe(id)}
  })
  it.each([['art-059',200],['art-069',600]] as const)('%s concede escudo uma vez por jogador em cada turno', (def,shield)=>{
    let s=setup(); s=summon(s,'primeiro',def); s=summon(s,'segundo',def); expect(currentShield(s.players[0].creatures[0]!)).toBe(shield); expect(currentShield(s.players[0].creatures[1]!)).toBe(0)
  })
  it('Operador exige outra criatura e respeita limite por jogador',()=>{
    let s=setup(); s.players[0].creatures[0]=unit('alvo','alpha-001',1000); s=summon(s,'operador','art-062'); expect(s.pendingAbility).not.toBeNull(); expect(execute(s,{type:'chooseAbilityTarget'}).ok).toBe(false); expect(execute(s,{type:'chooseAbilityTarget',targetId:'operador'}).ok).toBe(false); s=act(s,{type:'chooseAbilityTarget',targetId:'alvo'}); s=summon(s,'outro','art-062'); expect(s.pendingAbility).toBeNull(); expect(currentShield(s.players[0].creatures[0]!)).toBe(300)
  })
  it('Guardião conta Tecnológicas aliadas e respeita o teto e o limite por jogador',()=>{
    let s=setup(); s.players[0].creatures[0]=unit('a','art-061',700); s.players[0].creatures[1]=unit('b','alpha-007',800); s.players[0].creatures[2]=unit('c','art-060',600); s=summon(s,'g','art-066'); expect(currentShield(s.players[0].creatures[3]!)).toBe(600); s=summon(s,'g2','art-066'); expect(currentShield(s.players[0].creatures[4]!)).toBe(0)
  })
  it('Hyperion acumula escudos apenas em outras Tecnológicas',()=>{
    let s=setup(); s.players[0].creatures[0]=unit('aliada','art-061',700); s.players[0].creatures[0]!.modifiers=[{kind:'shield',amount:200,expiresTurn:null,negative:false,removable:true}]; s.players[0].creatures[1]=unit('outra','alpha-001',600); s=summon(s,'hyperion','art-074'); expect(currentShield(s.players[0].creatures[0]!)).toBe(700); expect(currentShield(s.players[0].creatures[1]!)).toBe(0); expect(currentShield(s.players[0].creatures[2]!)).toBe(0)
  })
  it.each([['art-061',900,200],['art-073',2500,400]] as const)('%s aplica bônus apenas com escudo e habilidade ativa',(id,base,bonus)=>{
    const s=setup(); const c=unit('alvo',id,3000); s.players[0].creatures[0]=c; expect(currentAttack(c,s)).toBe(base); c.modifiers!.push({kind:'shield',amount:300,expiresTurn:null,negative:false,removable:true}); expect(currentAttack(c,s)).toBe(base+bonus); c.modifiers!.push({kind:'abilityBlock',expiresTurn:3,negative:true,removable:true}); expect(currentAttack(c,s)).toBe(base); c.modifiers=c.modifiers!.filter(m=>m.kind!=='abilityBlock' && m.kind!=='shield'); expect(currentAttack(c,s)).toBe(base)
  })
  it.each([false,true])('Androide determina bônus na ativação conforme escudo: %s',shield=>{
    let s=setup(); s.players[0].creatures[0]=unit('androide','art-064',1100); if(shield)s.players[0].creatures[0]!.modifiers!.push({kind:'shield',amount:200,expiresTurn:null,negative:false,removable:true}); s=act(s,{type:'activateAbility',sourceId:'androide'}); expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(shield?1600:1500); s.phase='Combate'; s=act(s,{type:'advance'}); expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(1200)
  })
  it('T-1 seleciona outra Tecnológica e Nexus concede bônus com durações independentes',()=>{
    let s=setup(); s.players[0].creatures[0]=unit('reparo','art-060',600); s.players[0].creatures[1]=unit('alvo','art-061',700); s.players[0].creatures[1]!.resistance=200; s.players[0].creatures[2]=unit('nexus','art-075',3200); s.players[0].creatures[3]=unit('outra','alpha-001',600)
    expect(execute(s,{type:'activateAbility',sourceId:'reparo',targetId:'outra'}).ok).toBe(false); s=act(s,{type:'activateAbility',sourceId:'reparo',targetId:'alvo'}); expect(s.players[0].creatures[1]?.resistance).toBe(400)
    expect(enumerateLegalActions(s,0)).toContainEqual({type:'activateAbility',sourceId:'nexus',targetId:'alvo'}); s=act(s,{type:'activateAbility',sourceId:'nexus',targetId:'alvo'}); expect(s.players[0].resonance).toBe(8); expect(currentShield(s.players[0].creatures[1]!)).toBe(600); expect(currentAttack(s.players[0].creatures[1]!,s)).toBe(1500); s.phase='Combate'; s=act(s,{type:'advance'}); expect(currentShield(s.players[0].creatures[1]!)).toBe(600); expect(currentAttack(s.players[0].creatures[1]!,s)).toBe(1100)
  })
  it('Médicos na Renovação aguardam escolhas obrigatórias separadas',()=>{
    let s=setup(); s.active=1; s.phase='Encerramento'; s.players[0].creatures[0]=unit('med1','art-068',1800); s.players[0].creatures[1]=unit('med2','art-068',1800); s.players[0].creatures[2]=unit('alvo','art-061',700); s.players[0].creatures[2]!.resistance=100
    s=act(s,{type:'advance'}); expect(s.pendingAbility?.sourceId).toBe('med1'); expect(execute(s,{type:'chooseAbilityTarget'}).ok).toBe(false); s=act(s,{type:'chooseAbilityTarget',targetId:'alvo'}); expect(s.pendingAbility?.sourceId).toBe('med2'); s=act(s,{type:'chooseAbilityTarget',targetId:'alvo'}); expect(s.players[0].creatures[2]?.resistance).toBe(700); expect(s.pendingAbility).toBeNull()
  })
  it('bônus do Batedor desaparece quando o escudo é consumido em ataque real',()=>{
    let s=setup(); s.phase='Combate'; s.players[0].creatures[0]=unit('atacante','alpha-005',2000); s.players[1].creatures[0]=unit('batedor','art-061',2000); s.players[1].creatures[0]!.modifiers!.push({kind:'shield',amount:100,expiresTurn:null,negative:false,removable:true}); expect(currentAttack(s.players[1].creatures[0]!,s)).toBe(1100); s=act(s,{type:'attack',attackerId:'atacante',target:{type:'creature',id:'batedor'}}); expect(currentShield(s.players[1].creatures[0]!)).toBe(0); expect(currentAttack(s.players[1].creatures[0]!,s)).toBe(900)
  })
  it('Lyra acumula escudo e Inquisidor bloqueia a habilidade até Encerramento',()=>{
    let s=setup(); s.players[0].creatures[0]=unit('lyra','art-065',1300); s.players[0].creatures[1]=unit('inquisidor','art-070',2000); s.players[1].creatures[0]=unit('inimiga','art-061',700); s.players[1].creatures[0]!.modifiers!.push({kind:'shield',amount:100,expiresTurn:null,negative:false,removable:true}); s=act(s,{type:'activateAbility',sourceId:'lyra',targetId:'lyra'}); expect(currentShield(s.players[0].creatures[0]!)).toBe(400); s=act(s,{type:'activateAbility',sourceId:'inquisidor',targetId:'inimiga'}); expect(currentAttack(s.players[1].creatures[0]!,s)).toBe(900); s.phase='Combate'; s=act(s,{type:'advance'}); expect(currentAttack(s.players[1].creatures[0]!,s)).toBe(1100)
  })
  it('Interceptor usa bônus na prévia e na resolução contra escudo',()=>{
    let s=setup(); s.phase='Combate'; s.players[0].creatures[0]=unit('atacante','art-067',2000); s.players[1].creatures[0]=unit('defensora','alpha-001',3000); s.players[1].creatures[0]!.modifiers!.push({kind:'shield',amount:500,expiresTurn:null,negative:false,removable:true}); expect(previewCreatureAttack(s,s.players[0].creatures[0]!,s.players[1].creatures[0]!).attackerAttack).toBe(1900); s=act(s,{type:'attack',attackerId:'atacante',target:{type:'creature',id:'defensora'}}); expect(s.history.some(x=>x.includes('ATQ 1900'))).toBe(true); expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(1600)
  })
  it('Autômato e Protetor reduzem ataques apenas nos alvos permitidos',()=>{
    let s=setup(); s.phase='Combate'; s.players[0].creatures[0]=unit('atacante','alpha-005',2000); s.players[1].creatures[0]=unit('aut','art-063',2000); s.players[1].creatures[1]=unit('prot','art-072',2700); expect(previewCreatureAttack(s,s.players[0].creatures[0]!,s.players[1].creatures[0]!).protection).toBe(500); s=act(s,{type:'attack',attackerId:'atacante',target:{type:'creature',id:'aut'}}); expect(s.players[1].abilityUses['blindagem-de-contencao:aut']?.count).toBe(1); expect(s.players[1].abilityUses['salvaguarda-da-rede:prot']?.count).toBe(1)
    let t=setup(); t.phase='Combate'; t.players[0].creatures[0]=unit('atk','alpha-005',2000); t.players[1].creatures[0]=unit('primordial','alpha-001',2000); t.players[1].creatures[1]=unit('prot','art-072',2700); expect(previewCreatureAttack(t,t.players[0].creatures[0]!,t.players[1].creatures[0]!).protection).toBe(0)
  })
  it('Aranha recebe escudo ao eliminar e magias restauram ou acumulam escudo',()=>{
    let s=setup(); s.phase='Combate'; s.players[0].creatures[0]=unit('aranha','art-071',2100); s.players[1].creatures[0]=unit('inimiga','alpha-004',100); s=act(s,{type:'attack',attackerId:'aranha',target:{type:'creature',id:'inimiga'}}); expect(currentShield(s.players[0].creatures[0]!)).toBe(500)
    let t=setup(); t.players[0].creatures[0]=unit('alvo','alpha-001',600); t.players[0].creatures[0]!.resistance=100; t.players[0].hand.push({id:'heal',definitionId:'art-076'},{id:'escudo',definitionId:'art-077'}); t=act(t,{type:'cast',cardId:'heal',targetId:'alvo'}); t=act(t,{type:'cast',cardId:'escudo',targetId:'alvo'}); expect(t.players[0].creatures[0]?.resistance).toBe(500); expect(currentShield(t.players[0].creatures[0]!)).toBe(300)
  })
})
