import { describe, expect, it } from 'vitest'
import { creatureDefinition } from '../src/cards/alpha'
import { officialArtByCard } from '../src/cards/artwork'
import { createGame, execute } from '../src/engine'
import { currentAttack, currentShield } from '../src/engine/effects/creatures'
import { createAiInput, enumerateLegalActions } from '../src/engine/ai'
import { changeDeck, inclusionError } from '../src/decks/validation'
import type { SavedDeck } from '../src/decks/types'
import type { Command, Creature, Faction, GameState } from '../src/types/game'

const material: Record<Faction, string> = { Primordial:'alpha-002', Abissal:'alpha-005', Tecnológica:'alpha-008', Celestial:'alpha-011', Arcana:'alpha-014' }
function unit(id: string, definitionId: string): Creature { const d=creatureDefinition(definitionId); return {id,definitionId,resistance:d.resistance,maxResistance:d.resistance,summonedTurn:1,attacked:false,modifiers:[]} }
function setup(id: string): GameState { const s=createGame(undefined,()=>0,[[id],[]]); s.turn=9; s.phase='Convergência'; s.players[0].essence=10; s.players[0].capacity=10; s.players[0].resonance=6; const recipe=creatureDefinition(id).convergence!; s.players[0].creatures[0]=unit('m1',material[recipe.factions[0]]); s.players[0].creatures[1]=unit('m2',material[recipe.factions[1]]); return s }
function fuse(s: GameState): Command { return {type:'converge',cardId:s.players[0].convergence[0].id,materials:['m1','m2'],slot:0} }
function act(s: GameState,c: Command): GameState { const r=execute(s,c); if(!r.ok) throw Error(r.error); return r.state }
function block(c: Creature) { c.modifiers!.push({kind:'abilityBlock',expiresTurn:99,negative:true,removable:true}) }

describe('novas Convergências do jardim e firmamento',()=>{
  it.each(['art-151','art-152','art-153','art-154','art-155'])('%s valida receita, custos e materiais',id=>{
    const s=setup(id), cmd=fuse(s), recipe=creatureDefinition(id).convergence!
    expect(officialArtByCard[id]).toBeTruthy(); expect(recipe).toMatchObject({essence:3,resonance:2,minOriginalCost:3})
    const low=structuredClone(s); low.players[0].resonance=1; expect(execute(low,cmd).ok).toBe(false)
    const noEssence=structuredClone(s); noEssence.players[0].essence=2; expect(execute(noEssence,cmd).ok).toBe(false)
    const cheap=structuredClone(s); cheap.players[0].creatures[0]=unit('m1','alpha-001'); expect(execute(cheap,cmd).ok).toBe(false)
    const wrong=structuredClone(s); wrong.players[0].creatures[0]=unit('m1',material[recipe.factions[1]]); expect(execute(wrong,cmd).ok).toBe(false)
    const next=act(s,cmd); expect(next.players[0].essence).toBe(7); expect(next.players[0].resonance).toBe(4); expect(next.players[0].ruins.map(c=>c.id)).toEqual(['m1','m2'])
    next.phase='Combate'; expect(execute(next,{type:'attack',attackerId:next.players[0].creatures[0]!.id,target:{type:'core'}}).ok).toBe(false)
  })
  it('Verdiel recupera todas as outras aliadas sem ultrapassar o máximo',()=>{
    const s=setup('art-151'); s.players[0].creatures[2]=unit('a','alpha-002'); s.players[0].creatures[2]!.resistance=300; s.players[0].creatures[3]=unit('b','alpha-001'); s.players[0].creatures[3]!.resistance-=100
    const next=act(s,fuse(s)); expect(next.players[0].creatures[2]!.resistance).toBe(700); expect(next.players[0].creatures[3]!.resistance).toBe(next.players[0].creatures[3]!.maxResistance)
  })
  it('Myrath valida alvo, custo, bloqueio e limite de uso',()=>{
    let s=act(setup('art-152'),fuse(setup('art-152'))); s.phase='Preparação'; const id=s.players[0].creatures[0]!.id; s.players[0].creatures[0]!.resistance=1000
    const cmd={type:'activateAbility',sourceId:id,targetId:id} as const; const blocked=structuredClone(s); block(blocked.players[0].creatures[0]!); expect(execute(blocked,cmd).ok).toBe(false)
    const noRes=structuredClone(s); noRes.players[0].resonance=0; expect(execute(noRes,cmd).ok).toBe(false); expect(execute(s,{...cmd,targetId:'invalido'}).ok).toBe(false)
    s=act(s,cmd); expect(s.players[0].creatures[0]!.resistance).toBe(1500); expect(s.players[0].resonance).toBe(3); expect(execute(s,cmd).ok).toBe(false)
  })
  it('Kharvox recebe ATQ permanente somente ao sobreviver e sem bloqueio',()=>{
    for(const mode of ['normal','bloqueado','mutuo']) { let s=setup('art-153'); s=act(s,fuse(s)); s.turn++; s.phase='Combate'; const c=s.players[0].creatures[0]!; if(mode==='bloqueado') block(c); if(mode==='mutuo') c.resistance=100
      s.players[1].creatures[0]=unit('enemy',mode==='mutuo'?'art-055':'alpha-001'); s.players[1].creatures[0]!.resistance=100
      s=act(s,{type:'attack',attackerId:c.id,target:{type:'creature',id:'enemy'}}); if(mode==='mutuo') expect(s.players[0].creatures[0]).toBeNull(); else { expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(mode==='normal'?2900:2600); if(mode==='normal') {s=act(s,{type:'advance'}); expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(2900)} }
    }
  })
  it('Nyzareth causa dano ao alvo inimigo, gasta 2 Ressonâncias e respeita bloqueio e limite',()=>{
    let s=setup('art-154'); s=act(s,fuse(s)); s.phase='Preparação'; const id=s.players[0].creatures[0]!.id; s.players[1].creatures[0]=unit('enemy','alpha-002')
    const cmd={type:'activateAbility',sourceId:id,targetId:'enemy'} as const; const blocked=structuredClone(s); block(blocked.players[0].creatures[0]!); expect(execute(blocked,cmd).ok).toBe(false)
    const low=structuredClone(s); low.players[0].resonance=1; expect(execute(low,cmd).ok).toBe(false); expect(execute(s,{...cmd,targetId:id}).ok).toBe(false)
    const before=s.players[1].creatures[0]!.resistance; s=act(s,cmd); expect(s.players[1].creatures[0]!.resistance).toBe(before-600); expect(s.players[0].resonance).toBe(2); expect(execute(s,cmd).ok).toBe(false)
  })
  it('Solvex escolhe outra aliada e dispensa escolha quando não há alvo',()=>{
    let s=setup('art-155'); s.players[0].creatures[2]=unit('ally','alpha-001'); s=act(s,fuse(s)); expect(s.pendingAbility).not.toBeNull(); expect(execute(s,{type:'chooseAbilityTarget'}).ok).toBe(false); expect(execute(s,{type:'chooseAbilityTarget',targetId:s.players[0].creatures[0]!.id}).ok).toBe(false)
    s=act(s,{type:'chooseAbilityTarget',targetId:'ally'}); expect(currentShield(s.players[0].creatures[2]!)).toBe(400)
    const empty=setup('art-155'); expect(act(empty,fuse(empty)).pendingAbility).toBeNull()
  })
  it('Deck Builder e observação da IA mantêm as cartas próprias e ocultam as adversárias',()=>{
    let deck={main:[],convergence:[]} as unknown as SavedDeck
    for(const id of ['art-151','art-152','art-153','art-154','art-155']) { deck=changeDeck(deck,id,1); expect(inclusionError(deck,id)).toBeTruthy() }
    const s=setup('art-155'), own=s.players[0].convergence[0].id; expect(enumerateLegalActions(s,0).some(a=>a.type==='converge'&&a.cardId===own)).toBe(true); expect(JSON.stringify(createAiInput(s,1).observation)).not.toContain('art-155')
  })
})
