import { describe, expect, it } from 'vitest'
import { alpha, catalog, creatureDefinition, experimentalDecks } from '../src/cards/alpha'
import { alpha002 } from '../src/cards/alpha002'
import { newCreatures } from '../src/cards/newCreatures'
import { createGame, execute } from '../src/engine'
import { currentAttack, currentShield } from '../src/engine/effects/creatures'
import { abilityTargets, abilityUses } from '../src/engine/effects/abilities'
import { applyEffect } from '../src/engine/effects/resolution'
import { previewCreatureAttack } from '../src/engine/combat/preview'
import { fusionError, fusionMaterials, fusionSlots, validateConvergenceDeck } from '../src/engine/convergence/validation'
import { validateDeck } from '../src/engine/validation/deck'
import type { Command, Creature, Faction, GameState, PlayerId } from '../src/types/game'

const material: Record<Faction,string> = {Primordial:'alpha-002',Abissal:'alpha-005',Tecnológica:'alpha-008',Celestial:'alpha-011',Arcana:'alpha-014'}
function game() {
  const s=createGame(undefined,()=>0)
  s.phase='Convergência';s.turn=9;s.players[0].essence=10;s.players[0].capacity=10;s.players[0].resonance=10
  return s
}
function field(s:GameState,owner:PlayerId,slot:number,definitionId:string,id:string,resistance?:number):Creature {
  const d=creatureDefinition(definitionId)
  const c={id,definitionId,resistance:resistance??d.resistance,maxResistance:d.resistance,summonedTurn:1,attacked:false,modifiers:[]} as Creature
  s.players[owner].creatures[slot]=c
  return c
}
function run(s:GameState,command:Command) {
  const r=execute(s,command)
  if(!r.ok) throw new Error(r.error)
  return r.state
}
function invalid(s:GameState,command:Command) {
  const before=JSON.stringify(s),r=execute(s,command)
  expect(r.ok).toBe(false)
  expect(r.state).toBe(s)
  expect(JSON.stringify(s)).toBe(before)
}
function recipe(s:GameState,id='alpha-026') {
  const card=creatureDefinition(id)
  if(!card.convergence) throw new Error('Receita esperada')
  field(s,0,0,material[card.convergence.factions[0]],'first',100)
  field(s,0,1,material[card.convergence.factions[1]],'second',50)
  return {type:'converge',cardId:s.players[0].convergence.find(c=>c.definitionId===id)!.id,materials:['first','second'],slot:0} as const
}
function battle(id:string, resistance?:number) {
  const s=game();s.phase='Combate'
  field(s,0,0,id,'hybrid',resistance)
  field(s,1,0,'alpha-007','enemy')
  return s
}
const attack={type:'attack',attackerId:'hybrid',target:{type:'creature',id:'enemy'}} as const
function manual(id:string) {
  const s=game();s.phase='Preparação';field(s,0,0,id,'hybrid');return s
}
const activate=(targetId?:string):Command=>({type:'activateAbility',sourceId:'hybrid',targetId})

describe('Deck de Convergência e Fusão',()=>{
  it('definições únicas, Alpha 001 e deck principal preservados, deck separado e validado',()=>{
    expect(alpha).toHaveLength(25)
    expect(alpha002).toHaveLength(10)
    expect(Object.keys(catalog)).toHaveLength(alpha.length + alpha002.length + newCreatures.length)
    const s=game()
    expect(s.players.every(p=>p.convergence.length===10&&p.hand.length===5&&p.deck.length===15)).toBe(true)
    expect(new Set(s.players.flatMap(p=>[...p.deck,...p.hand,...p.convergence]).map(c=>c.id)).size).toBe(60)
    expect(validateConvergenceDeck([])).toEqual([])
    expect(validateConvergenceDeck(alpha002.map(c=>c.id))).toEqual([])
    expect(validateConvergenceDeck([...alpha002.map(c=>c.id),'alpha-026'])).not.toEqual([])
    expect(validateConvergenceDeck(['alpha-026','alpha-026'])).not.toEqual([])
    expect(validateConvergenceDeck(['alpha-001','alpha-016','alpha-025','missing'])).toHaveLength(4)
    expect(validateDeck([...experimentalDecks[0].slice(1),'alpha-026'])).not.toEqual([])
    expect(()=>createGame(undefined,()=>0,[['alpha-001'],[]])).toThrow()
    expect(createGame(undefined,()=>0,[[],[]]).players[0].convergence).toHaveLength(0)
    s.phase='Renovação'
    const ids=s.players[0].convergence.map(c=>c.id)
    expect(run(s,{type:'advance'}).players[0].convergence.map(c=>c.id)).toEqual(ids)
  })
  it.each(alpha002.map(c=>[c.id,c.name] as const))('%s %s: receita, custo e movimentação atômicos',(id)=>{
    const s=game(),command=recipe(s,id),card=creatureDefinition(id)
    s.players[0].creatures[0]!.modifiers=[{kind:'shield',amount:400,expiresTurn:null,negative:false,removable:true}]
    s.players[0].creatures[1]!.modifiers=[{kind:'attack',amount:600,expiresTurn:null,negative:false,removable:true}]
    field(s,0,2,'alpha-004','vornek')
    const before=JSON.stringify(s)
    expect(fusionError(s,0,command.cardId,command.materials,command.slot)).toBeUndefined()
    const next=run(s,command)
    expect(JSON.stringify(s)).toBe(before)
    expect(next.players[0].essence).toBe(7)
    expect(next.players[0].resonance).toBe(8)
    expect(next.players[0].creatures[0]).toMatchObject({id:command.cardId,definitionId:id,resistance:card.resistance,maxResistance:card.resistance,summonedTurn:9,attacked:false,modifiers:[]})
    expect(next.players[0].creatures[1]).toBeNull()
    expect(next.players[0].ruins.map(c=>c.id)).toEqual(['first','second'])
    expect(next.players[0].convergence).toHaveLength(9)
    expect(currentAttack(next.players[0].creatures[2]!)).toBe(500)
    expect(next.history.some(x=>x.includes('Convergência concluída: '+card.name))).toBe(true)
    invalid(next,command)
    const combat=run(next,{type:'advance'})
    invalid(combat,{type:'attack',attackerId:command.cardId,target:{type:'core'}})
  })
  it('campo completo permite escolher apenas espaços liberados e duas fusões no mesmo turno',()=>{
    const s=game(),command=recipe(s)
    field(s,0,2,'alpha-002','p2')
    field(s,0,3,'alpha-008','tech')
    field(s,0,4,'alpha-011','guard')
    expect(fusionSlots(s,0,command.materials)).toEqual([0,1])
    invalid(s,{...command,slot:4})
    const first=run(s,{...command,slot:1})
    const second=run(first,{type:'converge',cardId:first.players[0].convergence.find(c=>c.definitionId==='alpha-027')!.id,materials:['p2','tech'],slot:3})
    expect(second.players[0].creatures.filter(c=>c&&creatureDefinition(c.definitionId).convergence)).toHaveLength(2)
    expect(second.players[0].essence).toBe(4)
    expect(second.players[0].resonance).toBe(6)
  })
  it('rejeita fase, recursos, materiais e posição inválidos sem consumir nada',()=>{
    const s=game(),cmd=recipe(s)
    expect(fusionMaterials(s,0,alpha002[0],0).map(c=>c.id)).toEqual(['first'])
    invalid(s,{...cmd,materials:['first','first']})
    invalid(s,{...cmd,materials:['first','missing']})
    invalid(s,{...cmd,cardId:'absent'})
    invalid(s,{...cmd,slot:5})
    s.phase='Preparação';invalid(s,cmd);s.phase='Convergência'
    s.players[0].essence=2;invalid(s,cmd);s.players[0].essence=10
    s.players[0].resonance=1;invalid(s,cmd);s.players[0].resonance=10
    field(s,1,0,'alpha-005','enemy');invalid(s,{...cmd,materials:['first','enemy']})
    s.players[0].ruins.push({id:'ruin',definitionId:'alpha-005'});invalid(s,{...cmd,materials:['first','ruin']})
    field(s,0,1,'alpha-004','second');invalid(s,cmd)
    field(s,0,1,'alpha-008','second');invalid(s,cmd)
    field(s,0,1,'alpha-030','second');invalid(s,cmd)
    field(s,0,1,'alpha-005','second')
    s.pendingDraw={id:'pending',definitionId:'alpha-001'};invalid(s,cmd)
    s.pendingDraw=null;s.phase='Preparação'
    s.players[0].hand.push({id:'illegal',definitionId:'alpha-026'})
    invalid(s,{type:'summon',cardId:'illegal'})
  })
  it('híbridos destruídos vão às Ruínas, não voltam ao deck e não são recuperados por Nharvok',()=>{
    const s=game(),cmd=recipe(s)
    let n=run(s,cmd)
    n.active=1;n.phase='Combate';n.turn++
    // A tie now deals only half damage. The superior attacker still sends the hybrid to the ruins.
    field(n,1,0,'alpha-003','dragon').modifiers!.push({kind:'attack',amount:100,expiresTurn:null,negative:false,removable:true})
    n=run(n,{type:'attack',attackerId:'dragon',target:{type:'creature',id:cmd.cardId}})
    expect(n.players[0].ruins.some(c=>c.id===cmd.cardId)).toBe(true)
    expect(n.players[0].convergence).toHaveLength(9)
    n.active=0;n.phase='Preparação';field(n,0,0,'alpha-006','necromancer')
    invalid(n,{type:'activateAbility',sourceId:'necromancer',targetId:cmd.cardId})
  })
})
describe('Habilidades híbridas',()=>{
  it('Morvath recupera 600 ao eliminar por ataque ou Dano de Retorno e respeita RES máxima',()=>{
    const s=battle('alpha-026',1000)
    expect(run(s,attack).players[0].creatures[0]?.resistance).toBe(1600)
    s.players[0].creatures[0]!.resistance=2100
    expect(run(s,attack).players[0].creatures[0]?.resistance).toBe(2200)
    s.players[0].creatures[0]!.modifiers=[{kind:'abilityBlock',expiresTurn:10,negative:true,removable:true}]
    expect(run(s,attack).players[0].creatures[0]?.resistance).toBe(2100)
  })
  it('Morvath recupera RES quando o Dano de Retorno elimina a atacante',()=>{
    const s=game()
    s.phase='Combate'
    s.players[0].creatures[0]=field(s,0,0,'alpha-001','attacker')
    field(s,1,0,'alpha-026','defender',1000)
    const next=run(s,{type:'attack',attackerId:'attacker',target:{type:'creature',id:'defender'}})
    expect(next.players[0].creatures[0]).toBeNull()
    expect(next.players[1].creatures[0]?.resistance).toBe(1200)
  })
  it('Sylzhar ganha Ressonância quando o Dano de Retorno elimina a atacante',()=>{
    const s=game()
    s.phase='Combate'
    field(s,0,0,'alpha-013','attacker')
    field(s,1,0,'alpha-029','defender')
    s.players[1].resonance=0
    const next=run(s,{type:'attack',attackerId:'attacker',target:{type:'creature',id:'defender'}})
    expect(next.players[0].creatures[0]).toBeNull()
    expect(next.players[1].resonance).toBe(2)
  })
  it('Azrael cura o Núcleo quando o Dano de Retorno elimina a atacante',()=>{
    const s=game()
    s.phase='Combate'
    field(s,0,0,'alpha-013','attacker')
    field(s,1,0,'alpha-031','defender')
    s.players[1].core=4500
    const next=run(s,{type:'attack',attackerId:'attacker',target:{type:'creature',id:'defender'}})
    expect(next.players[0].creatures[0]).toBeNull()
    expect(next.players[1].core).toBe(4900)
  })
  it('suprime Predação Etérea na destruição mútua',()=>{
    const s=game()
    s.phase='Combate'
    const attacker=field(s,0,0,'alpha-013','attacker',100)
    const defender=field(s,1,0,'alpha-029','sylzhar',300)
    const next=run(s,{type:'attack',attackerId:attacker.id,target:{type:'creature',id:defender.id}})
    expect(next.players[0].creatures[0]).toBeNull()
    expect(next.players[1].creatures[0]).toBeNull()
    expect(next.players[1].resonance).toBe(1)
  })
  it('Vaeltron substitui escudo próprio e mantém escudo de outra origem',()=>{
    let s=game();s.phase='Encerramento';s.active=1
    const c=field(s,0,0,'alpha-027','hybrid')
    c.modifiers=[{kind:'shield',amount:100,sourceId:'carapaca-biomecanica',expiresTurn:null,negative:false,removable:true},{kind:'shield',amount:200,sourceId:'other',expiresTurn:null,negative:false,removable:true}]
    s=run(s,{type:'advance'})
    expect(currentShield(s.players[0].creatures[0]!)).toBe(700)
    s=run(s,{type:'endTurn'});s=run(s,{type:'endTurn'})
    expect(currentShield(s.players[0].creatures[0]!)).toBe(700)
  })
  it('Aelgor cura todos aliados incluindo a si, e Sylvara reconhece híbrido Primordial',()=>{
    const s=game();s.phase='Combate'
    field(s,0,0,'alpha-028','hybrid',2800)
    field(s,0,1,'alpha-002','sylvara',1000)
    field(s,0,2,'alpha-031','azrael',1000)
    field(s,1,0,'alpha-001','enemy',100)
    const n=run(s,{type:'advance'})
    expect(n.players[0].creatures.map(c=>c?.resistance)).toEqual([3000,1300,1300,undefined,undefined])
    expect(n.players[1].creatures[0]?.resistance).toBe(100)
  })
  it('Sylzhar tem Ruptura e gera recompensa específica além da universal',()=>{
    const s=battle('alpha-029');s.players[0].resonance=5
    const n=run(s,attack)
    expect(n.players[0].resonance).toBe(7)
    expect(n.players[1].core).toBeLessThan(5000)
    s.players[0].resonance=9
    expect(run(s,attack).players[0].resonance).toBe(10)
  })
  it('Nhartron sacrifica outra aliada, gera Essência e recompensa; Vornek reage, uma vez por turno',()=>{
    const s=manual('alpha-030');s.players[0].essence=7;s.players[0].resonance=0
    field(s,0,1,'alpha-001','victim');field(s,0,2,'alpha-004','vornek')
    invalid(s,activate('hybrid'));invalid(s,activate('enemy'))
    const n=run(s,activate('victim'))
    expect(n.players[0].creatures[1]).toBeNull()
    expect(n.players[0].essence).toBe(9)
    expect(n.players[0].resonance).toBe(1)
    expect(currentAttack(n.players[0].creatures[2]!)).toBe(700)
    invalid(n,activate('vornek'))
  })
  it('Azrael cura 400 do Núcleo após destruir por ataque',()=>{
    const s=battle('alpha-031');s.players[0].core=4500
    expect(run(s,attack).players[0].core).toBe(4900)
    s.players[0].core=4900;expect(run(s,attack).players[0].core).toBe(5000)
  })
  it('Vhorzeth recupera somente magia instantânea sem comprar, respeita mão e custo',()=>{
    const s=manual('alpha-032')
    s.players[0].ruins.push({id:'spell',definitionId:'alpha-016'},{id:'dim',definitionId:'alpha-020'},{id:'trap',definitionId:'alpha-025'})
    invalid(s,activate('dim'));invalid(s,activate('trap'))
    s.players[0].resonance=1;invalid(s,activate('spell'));s.players[0].resonance=4
    const n=run(s,activate('spell'))
    expect(n.players[0].resonance).toBe(2)
    expect(n.players[0].hand.some(c=>c.id==='spell')).toBe(true)
    expect(n.players[0].ruins.some(c=>c.id==='spell')).toBe(false)
    expect(n.players[0].deck).toEqual(s.players[0].deck)
    invalid(n,activate('spell'))
    s.players[0].hand.push(...s.players[0].deck.splice(0,3))
    invalid(s,activate('spell'))
  })
  it('Elytron reduz 300 de ataque a outra criatura aliada',()=>{
    const s=battle('alpha-026')
    const target=s.players[1].creatures[0]!
    target.definitionId='alpha-009'
    target.resistance=3000
    target.maxResistance=3000
    const barrier=field(s,1,1,'alpha-033','barrier')
    const preview=previewCreatureAttack(s,s.players[0].creatures[0]!,target)
    expect(preview).toMatchObject({protection:300,effectiveDamage:2460,remainingResistance:540})
    const next=run(s,attack)
    expect(next.players[1].creatures[0]?.resistance).toBe(540)
    expect(abilityUses(next,1,barrier)).toBe(1)
  })
  it('Nexzhar gera ambos recursos na primeira magia concluída, mas não por magia anulada',()=>{
    let s=manual('alpha-034');s.players[0].essence=10;s.players[0].resonance=0
    s.players[0].hand.push({id:'flux',definitionId:'alpha-020'},{id:'heal',definitionId:'alpha-016'},{id:'second',definitionId:'alpha-016'})
    s.players[1].support[0]={id:'seal',definitionId:'alpha-025',order:1,placedTurn:1}
    s=run(s,{type:'cast',cardId:'flux'})
    expect(s.players[0].resonance).toBe(0)
    s=run(s,{type:'cast',cardId:'heal',targetId:'hybrid'})
    expect(s.players[0].resonance).toBe(2)
    expect(s.players[0].essence).toBe(7)
    s=run(s,{type:'cast',cardId:'second',targetId:'hybrid'})
    expect(s.players[0].resonance).toBe(2)
  })
  it('Aethyra cura até 600 sem alvo, valida vida, bloqueio, custo e limite',()=>{
    const s=manual('alpha-035');s.players[0].resonance=4
    invalid(s,activate())
    s.players[0].core=4600
    s.players[0].resonance=1;invalid(s,activate());s.players[0].resonance=4
    s.players[0].creatures[0]!.modifiers=[{kind:'abilityBlock',expiresTurn:10,negative:true,removable:true}]
    invalid(s,activate());s.players[0].creatures[0]!.modifiers=[]
    invalid(s,activate('bogus'))
    const n=run(s,activate())
    expect(n.players[0].core).toBe(5000)
    expect(n.players[0].resonance).toBe(2)
    n.players[0].core=4600;invalid(n,activate())
    s.active=1;invalid(s,activate())
  })
  it('dano independente não dispara predadores híbridos e recuperação rejeita híbridos diretamente',()=>{
    const s=battle('alpha-026',1000)
    applyEffect(s,{kind:'damageCreature',target:'chosen',amount:1000},{owner:0,source:{id:'hybrid',definitionId:'alpha-026'},targetId:'enemy'})
    expect(s.players[0].creatures[0]?.resistance).toBe(1000)
    s.players[0].ruins.push({id:'dead-hybrid',definitionId:'alpha-026'})
    applyEffect(s,{kind:'resurrect'},{owner:0,source:{id:'x',definitionId:'alpha-006'},targetId:'dead-hybrid'})
    expect(s.players[0].ruins.some(c=>c.id==='dead-hybrid')).toBe(true)
    expect(abilityTargets(s,0,creatureDefinition('alpha-006').ability)).not.toContainEqual({id:'dead-hybrid',definitionId:'alpha-026'})
  })
})
describe('Afinidade híbrida',()=>{
  it('convencional contra híbrida e híbrida contra convencional aplicam uma vantagem',()=>{
    const s=battle('alpha-026')
    const a=s.players[0].creatures[0]!,d=s.players[1].creatures[0]!
    expect(previewCreatureAttack(s,a,d).damage).toBe(2760)
    d.definitionId='alpha-010'
    expect(previewCreatureAttack(s,a,d).damage).toBe(2760)
    expect(previewCreatureAttack(s,d,a)).toMatchObject({relation:'advantage',damage:345,vulnerable:true})
  })
  it('vantagens simultâneas concedem só 15% e vulnerabilidade mista não reduz dano',()=>{
    const s=battle('alpha-026')
    const d=field(s,1,0,'alpha-033','enemy')
    d.modifiers=[{kind:'shield',amount:400,expiresTurn:null,negative:false,removable:true}]
    expect(previewCreatureAttack(s,s.players[0].creatures[0]!,d)).toMatchObject({relation:'advantage',damage:2760,bonus:360,vulnerable:true,effectiveDamage:2360})
  })
})

it('híbrido aceita cura, Sobrecarga, bloqueio e Purificação sem duplicar efeitos',()=>{
  let s=manual('alpha-029')
  s.players[0].creatures[0]!.resistance=1000
  s.players[0].hand.push({id:'heal',definitionId:'alpha-016'},{id:'boost',definitionId:'alpha-018'},{id:'cleanse',definitionId:'alpha-019'})
  s=run(s,{type:'cast',cardId:'heal',targetId:'hybrid'})
  expect(s.players[0].creatures[0]?.resistance).toBe(1800)
  s=run(s,{type:'cast',cardId:'boost',targetId:'hybrid'})
  expect(currentAttack(s.players[0].creatures[0]!)).toBe(2900)
  applyEffect(s,{kind:'blockAbilities',target:'chosen'},{owner:1,source:{id:'omega',definitionId:'alpha-009'},targetId:'hybrid'})
  expect(s.players[0].creatures[0]?.modifiers?.some(m=>m.kind==='abilityBlock')).toBe(true)
  s=run(s,{type:'cast',cardId:'cleanse',targetId:'hybrid'})
  expect(s.players[0].creatures[0]?.modifiers?.some(m=>m.kind==='abilityBlock')).toBe(false)
  expect(currentAttack(s.players[0].creatures[0]!)).toBe(2900)
})
it('híbrido bloqueado não ativa Nhartron ou Nexzhar',()=>{
  const s=manual('alpha-030')
  field(s,0,1,'alpha-001','victim')
  s.players[0].creatures[0]!.modifiers=[{kind:'abilityBlock',expiresTurn:10,negative:true,removable:true}]
  invalid(s,activate('victim'))
  const n=manual('alpha-034');n.players[0].resonance=0
  n.players[0].creatures[0]!.modifiers=[{kind:'abilityBlock',expiresTurn:10,negative:true,removable:true}]
  n.players[0].hand.push({id:'flux',definitionId:'alpha-020'})
  const done=run(n,{type:'cast',cardId:'flux'})
  expect(done.players[0].resonance).toBe(1)
  expect(done.players[0].essence).toBe(8)
})
