import { describe, expect, it } from 'vitest'
import { creatureDefinition } from '../src/cards/alpha'
import { officialArtByCard } from '../src/cards/artwork'
import { createGame, execute } from '../src/engine'
import { currentAttack, currentShield } from '../src/engine/effects/creatures'
import { createAiInput, enumerateLegalActions } from '../src/engine/ai'
import { changeDeck, inclusionError } from '../src/decks/validation'
import type { SavedDeck } from '../src/decks/types'
import type { Command, Creature, Faction, GameState } from '../src/types/game'

const material:Record<Faction,string>={Primordial:'alpha-002',Abissal:'alpha-005',Tecnológica:'alpha-008',Celestial:'alpha-011',Arcana:'alpha-014'}
function unit(id:string,definitionId:string):Creature {const d=creatureDefinition(definitionId);return {id,definitionId,resistance:d.resistance,maxResistance:d.resistance,summonedTurn:1,attacked:false,modifiers:[]}}
function setup(id:string):GameState {const s=createGame(undefined,()=>0,[[id],[]]);s.turn=9;s.phase='Convergência';s.players[0].essence=10;s.players[0].capacity=10;s.players[0].resonance=6;const f=creatureDefinition(id).convergence!.factions;s.players[0].creatures[0]=unit('m1',material[f[0]]);s.players[0].creatures[1]=unit('m2',material[f[1]]);return s}
function fuse(s:GameState):Command{return {type:'converge',cardId:s.players[0].convergence[0].id,materials:['m1','m2'],slot:0}}
function act(s:GameState,c:Command):GameState {const r=execute(s,c);if(!r.ok)throw Error(r.error);return r.state}
function block(c:Creature) {c.modifiers!.push({kind:'abilityBlock',expiresTurn:99,negative:true,removable:true})}

describe('últimas Convergências',()=>{
  it.each(['art-161','art-162','art-163','art-164','art-165'])('%s valida a receita, custo e materiais',id=>{
    const s=setup(id),cmd=fuse(s),recipe=creatureDefinition(id).convergence!;expect(officialArtByCard[id]).toBeTruthy();expect(recipe).toMatchObject({essence:3,resonance:2,minOriginalCost:3})
    const low=structuredClone(s);low.players[0].resonance=1;expect(execute(low,cmd).ok).toBe(false);low.players[0].resonance=6;low.players[0].essence=2;expect(execute(low,cmd).ok).toBe(false)
    const cheap=structuredClone(s);cheap.players[0].creatures[0]=unit('m1','alpha-001');expect(execute(cheap,cmd).ok).toBe(false);const wrong=structuredClone(s);wrong.players[0].creatures[0]=unit('m1',material[recipe.factions[1]]);expect(execute(wrong,cmd).ok).toBe(false)
    const n=act(s,cmd);expect(n.players[0].essence).toBe(7);expect(n.players[0].resonance).toBe(4);expect(n.players[0].ruins.map(c=>c.id)).toEqual(['m1','m2']);n.phase='Combate';expect(execute(n,{type:'attack',attackerId:n.players[0].creatures[0]!.id,target:{type:'core'}}).ok).toBe(false)
  })
  it('Aurenor exige outra aliada e cura ambos; sem alvo não cura o Núcleo',()=>{
    let s=setup('art-161');s.players[0].core=4500;s.players[0].creatures[2]=unit('ally','alpha-002');s.players[0].creatures[2]!.resistance=700;s=act(s,fuse(s));expect(s.pendingAbility).not.toBeNull();expect(execute(s,{type:'chooseAbilityTarget'}).ok).toBe(false);expect(execute(s,{type:'chooseAbilityTarget',targetId:s.players[0].creatures[0]!.id}).ok).toBe(false);s=act(s,{type:'chooseAbilityTarget',targetId:'ally'});expect(s.players[0].creatures[2]!.resistance).toBe(1200);expect(s.players[0].core).toBe(4800)
    const empty=setup('art-161');empty.players[0].core=4500;const next=act(empty,fuse(empty));expect(next.pendingAbility).toBeNull();expect(next.players[0].core).toBe(4500)
  })
  it.each([['art-162',400],['art-164',400]])('%s valida alvo, custo, bloqueio e limite', (id,amount)=>{
    let s=setup(id);s=act(s,fuse(s));s.phase='Preparação';s.players[0].creatures[1]=unit('ally','alpha-001');const source=s.players[0].creatures[0]!.id;const cmd={type:'activateAbility',sourceId:source,targetId:'ally'} as const
    const b=structuredClone(s);block(b.players[0].creatures[0]!);expect(execute(b,cmd).ok).toBe(false);const low=structuredClone(s);low.players[0].resonance=0;expect(execute(low,cmd).ok).toBe(false);expect(execute(s,{...cmd,targetId:source}).ok).toBe(false)
    s=act(s,cmd);expect(s.players[0].resonance).toBe(3);expect(execute(s,cmd).ok).toBe(false);if(id==='art-162')expect(currentShield(s.players[0].creatures[1]!)).toBe(amount);else {expect(currentAttack(s.players[0].creatures[1]!,s)).toBe(400+amount);s.phase='Combate';s=act(s,{type:'advance'});expect(currentAttack(s.players[0].creatures[1]!,s)).toBe(400)}
  })
  it('Varkron permite recusar ou causar dano somente à inimiga escolhida',()=>{
    for(const accept of [false,true]){let s=setup('art-163');s.players[1].creatures[0]=unit('enemy','alpha-002');s=act(s,fuse(s));expect(s.pendingAbility).not.toBeNull();expect(execute(s,{type:'chooseAbilityTarget',targetId:s.players[0].creatures[0]!.id}).ok).toBe(false);s=act(s,{type:'chooseAbilityTarget',targetId:accept?'enemy':undefined});expect(s.players[1].creatures[0]!.resistance).toBe(accept?900:1400)}
    const empty=setup('art-163');expect(act(empty,fuse(empty)).pendingAbility).toBeNull()
  })
  it('Caeltron recebe escudo e recupera o Núcleo até o máximo',()=>{
    let s=setup('art-165');s.players[0].core=4800;s=act(s,fuse(s));expect(currentShield(s.players[0].creatures[0]!)).toBe(500);expect(s.players[0].core).toBe(5000)
  })
  it('Deck Builder e IA preservam a privacidade das cartas adversárias',()=>{
    let d={main:[],convergence:[]} as unknown as SavedDeck;for(const id of ['art-161','art-162','art-163','art-164','art-165']){d=changeDeck(d,id,1);expect(inclusionError(d,id)).toBeTruthy()}
    const s=setup('art-163'),id=s.players[0].convergence[0].id;expect(enumerateLegalActions(s,0).some(a=>a.type==='converge'&&a.cardId===id)).toBe(true);expect(JSON.stringify(createAiInput(s,1).observation)).not.toContain('art-163')
  })
})
