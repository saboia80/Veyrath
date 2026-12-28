import { describe, expect, it } from 'vitest'
import { createGame, execute } from '../src/engine'
import { enumerateLegalActions } from '../src/engine/ai'
import { currentAttack } from '../src/engine/effects/creatures'
import type { Command, Creature, GameState } from '../src/types/game'

const creature = (id:string, definitionId:string, resistance:number):Creature => ({id,definitionId,resistance,maxResistance:resistance,summonedTurn:0,attacked:false,modifiers:[]})
function setup():GameState { const s=createGame(undefined,()=>0.5,undefined,0); s.turn=3; s.phase='Preparação'; s.players[0].capacity=10; s.players[0].essence=10; s.players[0].hand=[]; return s }
function act(s:GameState,c:Command):GameState { const r=execute(s,c); if (!r.ok) throw new Error(r.error); return r.state }

describe('cartas Abissais adicionais',()=>{
  it.each([false,true])('Colheita recupera Abissal de custo até 4 e cura o Núcleo, respeitando anulação: %s',cancel=>{
    let s=setup(); s.players[0].core=4800; s.players[0].ruins.push({id:'valida',definitionId:'art-033'},{id:'cara',definitionId:'art-002'},{id:'outra',definitionId:'alpha-001'}); s.players[0].hand.push({id:'colheita',definitionId:'art-058'}); if(cancel)s.players[1].support[0]={id:'selo',definitionId:'alpha-025',placedTurn:1,order:0}
    expect(execute(s,{type:'cast',cardId:'colheita',targetId:'cara'}).ok).toBe(false); expect(execute(s,{type:'cast',cardId:'colheita',targetId:'outra'}).ok).toBe(false)
    expect(enumerateLegalActions(s,0)).toContainEqual({type:'cast',cardId:'colheita',targetId:'valida'})
    s=act(s,{type:'cast',cardId:'colheita',targetId:'valida'}); expect(s.players[0].essence).toBe(7); expect(s.players[0].hand.some(c=>c.id==='valida')).toBe(!cancel); expect(s.players[0].core).toBe(cancel?4800:5000)
  })
  it('Dragão sacrifica outra criatura, aumenta ATQ por um turno e respeita o limite',()=>{
    let s=setup(); s.players[0].creatures[0]=creature('dragao','art-044',2600); s.players[0].creatures[1]=creature('tributo','alpha-001',600)
    expect(execute(s,{type:'activateAbility',sourceId:'dragao',targetId:'dragao'}).ok).toBe(false)
    s=act(s,{type:'activateAbility',sourceId:'dragao',targetId:'tributo'}); expect(s.players[0].creatures[1]).toBeNull(); expect(currentAttack(s.players[0].creatures[0]!)).toBe(3200)
    expect(execute(s,{type:'activateAbility',sourceId:'dragao',targetId:'tributo'}).ok).toBe(false)
    s.phase='Combate'; s=act(s,{type:'advance'}); expect(currentAttack(s.players[0].creatures[0]!)).toBe(2600)
  })
  it.each([true,false])('Vharuun permite aceitar ou recusar a recuperação (%s)',accept=>{
    let s=setup(); s.players[0].ruins.push({id:'alvo',definitionId:'alpha-004'},{id:'outro',definitionId:'alpha-001'},{id:'caro',definitionId:'alpha-006'}); s.players[0].hand.push({id:'vharuun',definitionId:'art-045'})
    s=act(s,{type:'summon',cardId:'vharuun'}); expect(s.pendingAbility).not.toBeNull(); expect(execute(s,{type:'chooseAbilityTarget',targetId:'outro'}).ok).toBe(false); expect(execute(s,{type:'chooseAbilityTarget',targetId:'caro'}).ok).toBe(false)
    s=act(s,{type:'chooseAbilityTarget',targetId:accept?'alvo':undefined}); expect(s.players[0].hand.some(c=>c.id==='alvo')).toBe(accept)
  })
  it.each(['Preparação','Combate'] as const)('Sussurro é jogável em %s e aparece nas ações legais',phase=>{
    let s=setup(); s.phase=phase; s.players[0].creatures[0]=creature('aliado','alpha-001',600); s.players[0].hand.push({id:'magia',definitionId:'art-046'})
    expect(enumerateLegalActions(s,0)).toContainEqual({type:'cast',cardId:'magia',targetId:'aliado'}); s=act(s,{type:'cast',cardId:'magia',targetId:'aliado'}); expect(currentAttack(s.players[0].creatures[0]!)).toBe(700)
  })
  it.each(['art-049','art-050'] as const)('%s exige inimiga e funciona nas duas fases',id=>{
    for(const phase of ['Preparação','Combate'] as const){
      let s=setup(); s.phase=phase; s.players[0].creatures[0]=creature('aliada','alpha-001',600); s.players[1].creatures[0]=creature('inimiga','alpha-005',800); s.players[0].hand.push({id:'magia',definitionId:id})
      expect(execute(s,{type:'cast',cardId:'magia',targetId:'aliada'}).ok).toBe(false)
      expect(enumerateLegalActions(s,0)).toContainEqual({type:'cast',cardId:'magia',targetId:'inimiga'})
      s=act(s,{type:'cast',cardId:'magia',targetId:'inimiga'})
      if(id==='art-049') expect(currentAttack(s.players[1].creatures[0]!)).toBe(900)
      else expect(s.players[1].creatures[0]?.modifiers?.some(m=>m.kind==='abilityBlock')).toBe(true)
      s.phase='Combate'; s=act(s,{type:'advance'}); expect(s.players[1].creatures[0]?.modifiers).toHaveLength(0)
    }
  })
  it.each([['art-047',2],['art-048',3]] as const)('magia %s restringe as Ruínas e aplica o destino correto', (id,maxCost)=>{
    let s=setup(); s.players[0].ruins.push({id:'valido',definitionId:'alpha-004'},{id:'facção',definitionId:'alpha-001'},{id:'custo',definitionId:'alpha-006'}); s.players[0].hand.push({id:'magia',definitionId:id})
    expect(execute(s,{type:'cast',cardId:'magia',targetId:'facção'}).ok).toBe(false); expect(execute(s,{type:'cast',cardId:'magia',targetId:'custo'}).ok).toBe(false)
    expect(enumerateLegalActions(s,0)).toContainEqual({type:'cast',cardId:'magia',targetId:'valido'}); s=act(s,{type:'cast',cardId:'magia',targetId:'valido'})
    if(maxCost===2) expect(s.players[0].hand.some(c=>c.id==='valido')).toBe(true)
    else expect(s.players[0].creatures.some(c=>c?.id==='valido' && c.summonedTurn===s.turn)).toBe(true)
  })
  it.each([false,true])('Tributo exige alvos opostos e preserva sacrifício em anulação: %s',cancel=>{
    let s=setup(); s.players[0].creatures[0]=creature('aliada','alpha-001',600); s.players[1].creatures[0]=creature('inimiga','alpha-005',1200); s.players[0].hand.push({id:'tributo',definitionId:'art-054'}); if(cancel)s.players[1].support[0]={id:'selo',definitionId:'alpha-025',placedTurn:1,order:0}
    expect(execute(s,{type:'cast',cardId:'tributo',targetId:'aliada',secondaryTargetId:'aliada'}).ok).toBe(false)
    expect(enumerateLegalActions(s,0)).toContainEqual({type:'cast',cardId:'tributo',targetId:'aliada',secondaryTargetId:'inimiga'})
    s=act(s,{type:'cast',cardId:'tributo',targetId:'aliada',secondaryTargetId:'inimiga'}); expect(s.players[0].creatures[0]===null).toBe(!cancel); expect(s.players[1].creatures[0]?.resistance).toBe(cancel?1200:600)
  })
  it('Zarveth escolhe sacrifício e inimiga e só pode usar uma vez',()=>{
    let s=setup(); s.players[0].creatures[0]=creature('zarveth','art-055',3200); s.players[0].creatures[1]=creature('aliada','alpha-001',600); s.players[1].creatures[0]=creature('inimiga','alpha-005',1200)
    expect(enumerateLegalActions(s,0)).toContainEqual({type:'activateAbility',sourceId:'zarveth',targetId:'aliada',secondaryTargetId:'inimiga'})
    expect(execute(s,{type:'activateAbility',sourceId:'zarveth',targetId:'zarveth',secondaryTargetId:'inimiga'}).ok).toBe(false)
    s=act(s,{type:'activateAbility',sourceId:'zarveth',targetId:'aliada',secondaryTargetId:'inimiga'}); expect(s.players[0].creatures[1]).toBeNull(); expect(s.players[1].creatures[0]?.resistance).toBe(400)
    expect(execute(s,{type:'activateAbility',sourceId:'zarveth',targetId:'aliada',secondaryTargetId:'inimiga'}).ok).toBe(false)
  })
  it('Fome concede ATQ e cura a sobrevivente após eliminação',()=>{
    let s=setup(); s.players[0].creatures[0]=creature('aliada','alpha-005',800); s.players[0].creatures[0]!.resistance=200; s.players[1].creatures[0]=creature('inimiga','alpha-001',600); s.players[0].hand.push({id:'fome',definitionId:'art-051'})
    s=act(s,{type:'cast',cardId:'fome',targetId:'aliada'}); expect(currentAttack(s.players[0].creatures[0]!)).toBe(1800); s.phase='Combate'; s=act(s,{type:'attack',attackerId:'aliada',target:{type:'creature',id:'inimiga'}}); expect(s.players[0].creatures[0]?.resistance).toBe(600)
  })
  it('Eco do Sacrifício pede uma Abissal após sacrifício aliado',()=>{
    let s=setup(); s.players[0].creatures[0]=creature('tributo','alpha-001',600); s.players[0].creatures[1]=creature('abissal','alpha-004',400); s.players[0].support[0]={id:'eco',definitionId:'art-056',placedTurn:1,order:0}; s.players[0].hand.push({id:'pacto',definitionId:'alpha-017'})
    s=act(s,{type:'cast',cardId:'pacto',targetId:'tributo'}); expect(s.pendingAbility?.owner).toBe(0); s=act(s,{type:'chooseAbilityTarget',targetId:'abissal'}); expect(currentAttack(s.players[0].creatures[1]!)).toBe(1100); expect(s.pendingResolution).toBeNull()
  })
  it('Abraço altera a comparação antes de aplicar dano e retorno',()=>{
    let s=setup(); s.phase='Combate'; s.players[0].creatures[0]=creature('atacante','alpha-005',2000); s.players[1].creatures[0]=creature('defensora','alpha-001',2000); s.players[1].support[0]={id:'abraco',definitionId:'art-057',placedTurn:1,order:0}
    s=act(s,{type:'attack',attackerId:'atacante',target:{type:'creature',id:'defensora'}}); expect(s.history.some(x=>x.includes('ATQ 800 × 400'))).toBe(true); expect(currentAttack(s.players[0].creatures[0]!)).toBe(1200)
  })
  it('Abraço transforma empate em inferioridade e mantém o ATQ após o combate',()=>{
    let s=setup(); s.phase='Combate'; s.players[0].creatures[0]=creature('atacante','alpha-005',2000); s.players[1].creatures[0]=creature('defensora','alpha-005',2000); s.players[1].support[0]={id:'abraco',definitionId:'art-057',placedTurn:1,order:0}
    s=act(s,{type:'attack',attackerId:'atacante',target:{type:'creature',id:'defensora'}})
    expect(s.history.some(x=>x.includes('Contra-ataque integral: ATQ 800 × 1200'))).toBe(true)
    expect(s.players[1].creatures[0]?.resistance).toBe(1200); expect(s.players[0].creatures[0]?.resistance).toBe(800); expect(currentAttack(s.players[0].creatures[0]!)).toBe(1200)
  })
  it('Fome perde seus efeitos no Encerramento e rejeita aliada não Abissal',()=>{
    let s=setup(); s.players[0].creatures[0]=creature('abissal','alpha-005',800); s.players[0].creatures[1]=creature('outra','alpha-001',600); s.players[0].hand.push({id:'fome',definitionId:'art-051'})
    expect(execute(s,{type:'cast',cardId:'fome',targetId:'outra'}).ok).toBe(false); s=act(s,{type:'cast',cardId:'fome',targetId:'abissal'}); s.phase='Combate'; s=act(s,{type:'advance'}); expect(s.players[0].creatures[0]?.modifiers).toHaveLength(0)
  })
  it.each([false,true])('Vingança só ativa quando a inimiga sobrevive: destruição mútua %s',mutual=>{
    let s=setup(); s.phase='Combate'; s.players[0].creatures[0]=creature('atacante','alpha-005',mutual?100:2000); s.players[1].creatures[0]=creature('vitima','alpha-004',100); s.players[1].support[0]={id:'vinganca',definitionId:'art-052',placedTurn:1,order:0}
    if(mutual) s.players[1].creatures[0]!.modifiers=[{kind:'attack',amount:700,expiresTurn:null,negative:false,removable:true}]
    s=act(s,{type:'attack',attackerId:'atacante',target:{type:'creature',id:'vitima'}}); expect(s.players[0].core).toBe(mutual?5000:4600)
  })
  it('Pacto da Última Sombra reduz o ataque direto e fere a atacante',()=>{
    let s=setup(); s.phase='Combate'; s.players[0].creatures[0]=creature('atacante','alpha-005',1200); s.players[1].support[0]={id:'pacto',definitionId:'art-053',placedTurn:1,order:0}
    s=act(s,{type:'attack',attackerId:'atacante',target:{type:'core'}}); expect(s.players[1].core).toBe(4600); expect(s.players[0].creatures[0]?.resistance).toBe(800)
  })
})
