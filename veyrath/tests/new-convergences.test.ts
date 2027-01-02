import { describe, expect, it } from 'vitest'
import { catalog, creatureDefinition } from '../src/cards/alpha'
import { officialArtByCard } from '../src/cards/artwork'
import { createGame, execute } from '../src/engine'
import { currentAttack, currentShield } from '../src/engine/effects/creatures'
import { createAiInput, enumerateLegalActions } from '../src/engine/ai'
import { changeDeck, inclusionError } from '../src/decks/validation'
import { validateConvergenceDeck } from '../src/engine/convergence/validation'
import { planCinematic } from '../src/visual/cinematics'
import { DEFAULT_DUEL_SETTINGS, DEFAULT_VISUAL_SETTINGS } from '../src/visual/settings'
import type { Command, Creature, Faction, GameState } from '../src/types/game'
import type { SavedDeck } from '../src/decks/types'

const material:Record<Faction,string>={Primordial:'alpha-002',Abissal:'alpha-005',Tecnológica:'alpha-008',Celestial:'alpha-011',Arcana:'alpha-014'}
function unit(id:string,definitionId:string):Creature {const d=creatureDefinition(definitionId);return {id,definitionId,resistance:d.resistance,maxResistance:d.resistance,summonedTurn:1,attacked:false,modifiers:[]}}
function setup(id:string):GameState {const s=createGame(undefined,()=>0,[[id],[]]);s.turn=9;s.phase='Convergência';s.players[0].essence=10;s.players[0].capacity=10;s.players[0].resonance=6;const card=creatureDefinition(id);if(!card.convergence)throw Error('Receita ausente');s.players[0].creatures[0]=unit('m1',material[card.convergence.factions[0]]);s.players[0].creatures[1]=unit('m2',material[card.convergence.factions[1]]);return s}
function act(s:GameState,c:Command):GameState {const r=execute(s,c);if(!r.ok)throw Error(r.error);return r.state}
function command(s:GameState):Command{return {type:'converge',cardId:s.players[0].convergence[0].id,materials:['m1','m2'],slot:0}}
function block(c:Creature) {c.modifiers!.push({kind:'abilityBlock',expiresTurn:99,negative:true,removable:true})}

describe('cinco novas Convergências',()=>{
  it.each(['art-146','art-147','art-148','art-149','art-150'])('%s preserva receita, pagamento, Ruínas e restrição de ataque',id=>{
    const s=setup(id), cmd=command(s), definition=creatureDefinition(id)
    expect(officialArtByCard[id]).toBeTruthy();expect(definition.convergence).toMatchObject({essence:3,resonance:2,minOriginalCost:3})
    const insufficient=structuredClone(s);insufficient.players[0].resonance=1;expect(execute(insufficient,cmd).ok).toBe(false)
    const noEssence=structuredClone(s);noEssence.players[0].essence=2;expect(execute(noEssence,cmd).ok).toBe(false)
    const cheap=structuredClone(s);cheap.players[0].creatures[0]=unit('m1','alpha-001');expect(execute(cheap,cmd).ok).toBe(false)
    const wrong=structuredClone(s);wrong.players[0].creatures[0]=unit('m1',material[definition.convergence!.factions[1]]);expect(execute(wrong,cmd).ok).toBe(false)
    const r=execute(s,cmd);if(!r.ok)throw Error(r.error)
    expect(r.state.players[0].essence).toBe(7);expect(r.state.players[0].resonance).toBe(4)
    expect(r.state.players[0].ruins.map(c=>c.id)).toEqual(['m1','m2']);expect(r.state.players[0].creatures[0]?.summonedTurn).toBe(9)
    const battle=structuredClone(r.state);battle.phase='Combate';expect(execute(battle,{type:'attack',attackerId:battle.players[0].creatures[0]!.id,target:{type:'core'}}).ok).toBe(false)
    expect(planCinematic(r.events,DEFAULT_VISUAL_SETTINGS,DEFAULT_DUEL_SETTINGS,false)?.profile.factions).toEqual(definition.factions)
  })
  it('Thalvyr sacrifica outra aliada, cura até 800 e respeita bloqueio e limite',()=>{
    let s=setup('art-146');s=act(s,command(s));s.phase='Preparação';const c=s.players[0].creatures[0]!;c.resistance=1000;s.players[0].creatures[1]=unit('ally','alpha-001')
    const ability={type:'activateAbility',sourceId:c.id,targetId:'ally'} as const
    expect(execute(s,{...ability,targetId:c.id}).ok).toBe(false)
    const blocked=structuredClone(s);block(blocked.players[0].creatures[0]!);expect(execute(blocked,ability).ok).toBe(false)
    s=act(s,ability);expect(s.players[0].creatures[0]?.resistance).toBe(1800);expect(s.players[0].ruins.some(x=>x.id==='ally')).toBe(true)
    s.players[0].creatures[1]=unit('ally2','alpha-001');expect(execute(s,{...ability,targetId:'ally2'}).ok).toBe(false)
  })
  it('Kryvora recebe escudo na fusão e cura apenas na Renovação própria, salvo bloqueio',()=>{
    let s=setup('art-147');s=act(s,command(s));expect(currentShield(s.players[0].creatures[0]!)).toBe(500)
    s.players[0].creatures[0]!.resistance=2000;s.phase='Encerramento';s.active=1
    const blocked=structuredClone(s);block(blocked.players[0].creatures[0]!)
    s=act(s,{type:'advance'});expect(s.players[0].creatures[0]?.resistance).toBe(2300)
    const b=act(blocked,{type:'advance'});expect(b.players[0].creatures[0]?.resistance).toBe(2000)
  })
  it('Lumivor cura Núcleo só se sobreviver; destruição mútua suprime habilidade',()=>{
    for(const mutual of [false,true]){let s=setup('art-148');s=act(s,command(s));s.phase='Combate';s.turn++;s.players[0].core=4800;s.players[0].creatures[0]!.resistance=mutual?100:2300;s.players[1].creatures[0]=unit('enemy',mutual?'art-055':'alpha-001');s.players[1].creatures[0]!.resistance=100
      s=act(s,{type:'attack',attackerId:s.players[0].creatures[0]!.id,target:{type:'creature',id:'enemy'}});expect(s.players[0].core).toBe(mutual?4800:5000)}
  })
  it('Lumivor bloqueado não cura depois de eliminar uma inimiga',()=>{
    let s=setup('art-148');s=act(s,command(s));s.phase='Combate';s.turn++;s.players[0].core=4000;block(s.players[0].creatures[0]!);s.players[1].creatures[0]=unit('enemy','alpha-001');s.players[1].creatures[0]!.resistance=100
    s=act(s,{type:'attack',attackerId:s.players[0].creatures[0]!.id,target:{type:'creature',id:'enemy'}});expect(s.players[0].core).toBe(4000)
  })
  it('Velystron gasta Ressonância, protege uma aliada e limita uso por turno',()=>{
    let s=setup('art-149');s=act(s,command(s));s.phase='Preparação';s.players[0].creatures[1]=unit('ally','alpha-001');const source=s.players[0].creatures[0]!.id
    expect(execute(s,{type:'activateAbility',sourceId:source,targetId:'invalid'}).ok).toBe(false)
    const blocked=structuredClone(s);block(blocked.players[0].creatures[0]!);expect(execute(blocked,{type:'activateAbility',sourceId:source,targetId:'ally'}).ok).toBe(false)
    s=act(s,{type:'activateAbility',sourceId:source,targetId:'ally'});expect(s.players[0].resonance).toBe(3);expect(currentShield(s.players[0].creatures[1]!)).toBe(500)
    expect(execute(s,{type:'activateAbility',sourceId:source,targetId:'ally'}).ok).toBe(false)
  })
  it('Aelyra permite recusar ou escolher outra aliada; ATQ expira e escudo permanece',()=>{
    for(const accept of [false,true]){let s=setup('art-150');s.players[0].creatures[2]=unit('ally','alpha-001');s=act(s,command(s));expect(s.pendingAbility).not.toBeNull()
      s=act(s,{type:'chooseAbilityTarget',targetId:accept?'ally':undefined});expect(currentAttack(s.players[0].creatures[2]!,s)).toBe(accept?800:400);expect(currentShield(s.players[0].creatures[2]!)).toBe(accept?400:0)
      s.phase='Combate';s=act(s,{type:'advance'});expect(currentAttack(s.players[0].creatures[2]!,s)).toBe(400);expect(currentShield(s.players[0].creatures[2]!)).toBe(accept?400:0)}
  })
  it('Aelyra sem outra aliada não cria escolha pendente',()=>{
    const s=setup('art-150');const next=act(s,command(s));expect(next.pendingAbility).toBeNull()
  })
  it('Deck Builder permite uma cópia por híbrido e mantém limite de dez',()=>{
    let d={main:[],convergence:[]} as unknown as SavedDeck
    for(const id of ['art-146','art-147','art-148','art-149','art-150']){expect(catalog[id].convergence).toBeDefined();d=changeDeck(d,id,1);expect(inclusionError(d,id)).toBeTruthy()}
    expect(validateConvergenceDeck(d.convergence)).toEqual([])
    for(const id of ['alpha-026','alpha-027','alpha-028','alpha-029','alpha-030'])d=changeDeck(d,id,1)
    expect(d.convergence).toHaveLength(10);expect(inclusionError(d,'alpha-031')).toBeTruthy()
  })
  it('IA enumera Aelyra e mantém oculto o Deck de Convergência adversário',()=>{
    const s=setup('art-150');const own=s.players[0].convergence[0].id
    expect(enumerateLegalActions(s,0).some(a=>a.type==='converge'&&a.cardId===own)).toBe(true)
    const observed=createAiInput(s,1).observation;expect(JSON.stringify(observed)).not.toContain('art-150');expect(JSON.stringify(observed)).not.toContain(own)
  })
})
