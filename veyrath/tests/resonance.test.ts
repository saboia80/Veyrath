import { describe, expect, it } from 'vitest'
import { createGame, execute } from '../src/engine'
import { creatureDefinition } from '../src/cards/alpha'
import { currentAttack } from '../src/engine/effects/creatures'
import { canSpendResonance, gainResonance, RESONANCE_CATEGORIES, resonanceUsed, rewardResonance, spendResonance } from '../src/engine/resources/resonance'
import { payTribute, tributeError } from '../src/engine/effects/tribute'
import type { Command, GameState, PlayerId, ResonanceCategory } from '../src/types/game'

function fresh() {
  const game = createGame(undefined, () => 0)
  game.turn=3; game.phase='Preparação'; game.players[0].essence=10
  return game
}
function run(game: GameState, command: Command) {
  const result=execute(game,command)
  if (!result.ok) throw new Error(result.error)
  return result.state
}
function field(game: GameState, owner: PlayerId, slot: number, definitionId: string, id: string, resistance?: number) {
  const card=creatureDefinition(definitionId)
  game.players[owner].creatures[slot]={id,definitionId,resistance:resistance??card.resistance,maxResistance:card.resistance,summonedTurn:1,attacked:false}
}
function cast(game: GameState, definitionId: string, id: string, targetId?: string) {
  game.players[0].hand.push({id,definitionId})
  return run(game,{type:'cast',cardId:id,targetId})
}
function trap(game: GameState, definitionId: string, slot=0) {
  game.players[1].support[slot]={id:'trap-'+slot,definitionId,placedTurn:2,order:slot}
}
const categories=Object.keys(RESONANCE_CATEGORIES) as ResonanceCategory[]

describe('Ressonância universal',()=>{
  it('inicia zerada, limita saldo e valida consumo',()=>{
    const game=fresh()
    expect(game.players.map(p=>p.resonance)).toEqual([0,0])
    expect(canSpendResonance(game,0,1)).toBe(false)
    expect(spendResonance(game,0,1,'teste')).toBe(false)
    expect(gainResonance(game,0,20,'teste')).toBe(10)
    expect(gainResonance(game,0,1,'teste')).toBe(0)
    expect(spendResonance(game,0,-1,'teste')).toBe(false)
    expect(spendResonance(game,0,2,'teste')).toBe(true)
    expect(game.players[0].resonance).toBe(8)
    expect(createGame().players[0].resonance).toBe(0)
  })
  it.each(categories)('limite independente por jogador e turno: %s',category=>{
    const game=fresh()
    expect(rewardResonance(game,0,category)).toBe(1)
    expect(rewardResonance(game,0,category)).toBe(0)
    expect(rewardResonance(game,1,category)).toBe(1)
    expect(resonanceUsed(game,0,category)).toBe(true)
    const next=run(game,{type:'endTurn'})
    expect(next.players.map(p=>p.resonance)).toEqual([1,1])
    expect(resonanceUsed(next,0,category)).toBe(false)
    expect(rewardResonance(next,0,category)).toBe(1)
    expect(rewardResonance(next,1,category)).toBe(1)
  })
  it('categorias independentes e recompensa no limite não pode ser repetida após consumo',()=>{
    const game=fresh()
    for(const category of categories) rewardResonance(game,0,category)
    expect(game.players[0].resonance).toBe(4)
    const capped=fresh(); capped.players[0].resonance=10
    expect(rewardResonance(capped,0,'spellResolved')).toBe(0)
    spendResonance(capped,0,2,'teste')
    expect(rewardResonance(capped,0,'spellResolved')).toBe(0)
  })
  it('Pacto e Vornek mais Nyxara concedem categorias e habilidade independentes após descarte',()=>{
    let game=fresh()
    field(game,0,0,'alpha-004','vornek')
    field(game,0,1,'alpha-014','nyxara')
    field(game,0,2,'alpha-001','victim')
    game.players[0].hand=game.players[0].deck.splice(0,7)
    game=cast(game,'alpha-017','pact','victim')
    expect(game.pendingDraw).not.toBeNull()
    expect(game.players[0].resonance).toBe(1)
    expect(currentAttack(game.players[0].creatures[0]!)).toBe(700)
    expect(game.players[0].ruins.some(c=>c.id==='victim')).toBe(true)
    expect(resonanceUsed(game,0,'spellResolved')).toBe(false)
    const snapshot=JSON.stringify(game)
    expect(execute(game,{type:'advance'}).ok).toBe(false)
    expect(JSON.stringify(game)).toBe(snapshot)
    const done=run(game,{type:'discard',cardId:game.players[0].hand[0].id})
    expect(done.players[0].resonance).toBe(3)
    expect(done.pendingResolution).toBeNull()
    expect(execute(done,{type:'discard',cardId:'pact'}).ok).toBe(false)
    expect(game.players[0].resonance).toBe(1)
  })
  it('Selo recompensa controlador, anula Pacto antes do sacrifício e não paga posicionamento',()=>{
    let game=fresh()
    field(game,0,0,'alpha-001','victim')
    trap(game,'alpha-025')
    game=cast(game,'alpha-017','pact','victim')
    expect(game.players.map(p=>p.resonance)).toEqual([0,1])
    expect(game.players[0].creatures[0]?.id).toBe('victim')
    expect(resonanceUsed(game,1,'trapResolved')).toBe(true)
  })
  it('Fluxo Dimensional gera apenas na ativação, segunda magia não repete categoria',()=>{
    let game=fresh()
    field(game,0,0,'alpha-001','ally')
    game=cast(game,'alpha-020','flux')
    expect(game.players[0].resonance).toBe(1)
    game=cast(game,'alpha-016','heal','ally')
    expect(game.players[0].resonance).toBe(1)
    game=run(game,{type:'endTurn'})
    expect(game.players[0].resonance).toBe(1)
  })
  it('combate com afinidade e Ruptura recompensa uma vez; armadilha e habilidade não contam como ataque',()=>{
    let game=fresh();game.phase='Combate'
    field(game,0,0,'alpha-003','dragon')
    field(game,0,1,'alpha-003','dragon2')
    field(game,1,0,'alpha-007','enemy')
    field(game,1,1,'alpha-007','enemy2')
    trap(game,'alpha-023')
    game=run(game,{type:'attack',attackerId:'dragon',target:{type:'creature',id:'enemy'}})
    expect(game.players.map(p=>p.resonance)).toEqual([1,1])
    expect(game.players[1].core).toBe(3640)
    game=run(game,{type:'attack',attackerId:'dragon2',target:{type:'creature',id:'enemy2'}})
    expect(game.players[0].resonance).toBe(1)
  })
  it('Fúria destrói atacante e recompensa somente armadilha',()=>{
    const game=fresh();game.phase='Combate'
    field(game,0,0,'alpha-001','attacker',600)
    field(game,1,0,'alpha-007','enemy')
    trap(game,'alpha-021')
    const next=run(game,{type:'attack',attackerId:'attacker',target:{type:'creature',id:'enemy'}})
    expect(next.players.map(p=>p.resonance)).toEqual([0,1])
    expect(next.players[1].creatures[0]?.resistance).toBe(600)
  })
  it('Descarga do Caos destrói sem recompensa universal e registra consumo',()=>{
    const game=fresh()
    game.players[0].resonance=2
    field(game,0,0,'alpha-015','mage')
    field(game,1,0,'alpha-007','enemy')
    const next=run(game,{type:'activateAbility',sourceId:'mage',targetId:'enemy'})
    expect(next.players[0].resonance).toBe(0)
    expect(next.players[1].creatures[0]).toBeNull()
    expect(next.history.some(line=>line.includes('consumiu 2 de Ressonância'))).toBe(true)
  })
  it('escudo e dano insuficiente impedem prêmio de destruição',()=>{
    const game=fresh();game.phase='Combate'
    field(game,0,0,'alpha-001','attacker')
    field(game,1,0,'alpha-007','enemy',100)
    game.players[1].creatures[0]!.modifiers=[{kind:'shield',amount:500,expiresTurn:null,negative:false,removable:true}]
    const next=run(game,{type:'attack',attackerId:'attacker',target:{type:'creature',id:'enemy'}})
    expect(next.players[0].resonance).toBe(0)
    expect(next.players[1].creatures[0]?.resistance).toBe(100)
  })
  it('dois Protocolos no mesmo ataque geram apenas uma Ressonância ao controlador',()=>{
    const game=fresh();game.phase='Combate'
    field(game,0,0,'alpha-003','attacker')
    field(game,1,0,'alpha-009','enemy')
    trap(game,'alpha-023');trap(game,'alpha-023',1)
    const next=run(game,{type:'attack',attackerId:'attacker',target:{type:'creature',id:'enemy'}})
    expect(next.players[1].resonance).toBe(1)
    expect(next.players[1].support.slice(0,2)).toEqual([null,null])
    expect(next.players[0].resonance).toBe(0)
  })
  it('ataque direto não gera e armadilha posicionada não recompensa',()=>{
    let game=fresh()
    field(game,0,0,'alpha-001','attacker')
    game.players[0].hand.push({id:'trap',definitionId:'alpha-021'})
    game=run(game,{type:'setTrap',cardId:'trap'})
    expect(game.players[0].resonance).toBe(0)
    game.phase='Combate'
    game=run(game,{type:'attack',attackerId:'attacker',target:{type:'core'}})
    expect(game.players[0].resonance).toBe(0)
  })
})
describe('Contratos de tributo',()=>{
  it('valida controle, duplicidade, quantidade, elegibilidade e escolhas sem mutação',()=>{
    const game=fresh()
    field(game,0,0,'alpha-001','ally')
    field(game,1,0,'alpha-007','enemy')
    const request={actor:0,owner:0,purpose:'voluntarySacrifice',ids:['ally'],count:1} as const
    const snapshot=JSON.stringify(game)
    for (const invalid of [{...request,ids:['enemy']},{...request,ids:['ally','ally'],count:2},{...request,ids:[]},{...request,eligible:()=>false},{...request,owner:1 as const}]){
      expect(payTribute(game,invalid)).toBeDefined()
      expect(JSON.stringify(game)).toBe(snapshot)
    }
    game.pendingDraw={id:'draw',definitionId:'alpha-001'}
    expect(tributeError(game,request)).toBeDefined()
    game.pendingDraw=null
    expect(payTribute(game,request)).toBeUndefined()
    expect(game.players[0].ruins.some(c=>c.id==='ally')).toBe(true)
    expect(game.players[0].resonance).toBe(1)
    expect(payTribute(game,request)).toBeDefined()
  })
  it('sacrifício forçado e materiais não geram recompensa universal',()=>{
    const game=fresh()
    field(game,1,0,'alpha-002','forced')
    expect(payTribute(game,{actor:0,owner:1,purpose:'forcedSacrifice',ids:['forced'],count:1})).toBeUndefined()
    field(game,0,0,'alpha-002','first')
    field(game,0,1,'alpha-009','second')
    expect(payTribute(game,{actor:0,owner:0,purpose:'convergenceMaterial',ids:['first','second'],count:2})).toBeUndefined()
    expect(game.players.map(p=>p.resonance)).toEqual([0,0])
    expect(game.players[0].ruins.map(c=>c.id)).toEqual(['first','second'])
    expect(game.abilityEvents.filter(e=>e.kind==='sacrifice')).toHaveLength(1)
  })
})
