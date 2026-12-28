import { describe, expect, it } from 'vitest'
import { createGame } from '../src/engine'
import { currentAttack } from '../src/engine/effects/creatures'
import { previewCreatureAttack } from '../src/engine/combat/preview'
import { observeGame } from '../src/engine/ai'
import type { Creature } from '../src/types/game'
const creature=(id:string,definitionId:string,resistance=1000):Creature=>({id,definitionId,resistance,maxResistance:resistance,summonedTurn:0,attacked:false,modifiers:[]})
describe('bônus contínuos',()=>{
  it('acompanha aliadas, bloqueios, Ruínas e alimenta prévia e IA',()=>{
    const s=createGame(undefined,()=>.5,undefined,0)
    const wolf=creature('wolf','art-022',400), colossus=creature('colossus','art-025',3000), sentinel=creature('sentinel','art-024',2300)
    s.players[0].creatures[0]=wolf; s.players[0].creatures[1]=colossus; s.players[1].creatures[0]=sentinel
    expect(currentAttack(wolf,s)).toBe(900)
    expect(previewCreatureAttack(s,wolf,sentinel).attackerAttack).toBe(900)
    expect(observeGame(s,0).players[0].creatures[0]?.attack).toBe(900)
    colossus.modifiers!.push({kind:'abilityBlock',expiresTurn:null,negative:true,removable:true})
    expect(currentAttack(wolf,s)).toBe(700)
    s.players[0].creatures[1]=null
    expect(currentAttack(wolf,s)).toBe(500)
    s.players[1].ruins.push(...[1,2,3].map(i=>({id:`r${i}`,definitionId:'alpha-001'})))
    expect(currentAttack(sentinel,s)).toBe(2100)
    sentinel.modifiers!.push({kind:'abilityBlock',expiresTurn:null,negative:true,removable:true})
    expect(currentAttack(sentinel,s)).toBe(1700)
  })
  it('Javali e Carrasco mostram o bônus por alvo na prévia',()=>{ const s=createGame(undefined,()=>.5,undefined,0); const boar=creature('b','art-028',800), enemy=creature('e','alpha-002',1400); s.players[0].creatures[0]=boar; s.players[1].creatures[0]=enemy; enemy.modifiers!.push({kind:'shield',amount:300,expiresTurn:null,negative:false,removable:true}); expect(previewCreatureAttack(s,boar,enemy).attackerAttack).toBe(1100); enemy.modifiers=[]; expect(previewCreatureAttack(s,boar,enemy).attackerAttack).toBe(900); const executioner=creature('c','art-029',900); s.players[0].creatures[0]=executioner; enemy.resistance=1000; expect(previewCreatureAttack(s,executioner,enemy).attackerAttack).toBe(1600) })
})
