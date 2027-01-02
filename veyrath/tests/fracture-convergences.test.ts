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

describe('Convergências da Fratura',()=>{
  it.each(['art-156','art-157','art-158','art-159','art-160'])('%s valida recursos, receita e materiais',id=>{
    const s=setup(id), cmd=fuse(s), recipe=creatureDefinition(id).convergence!; expect(officialArtByCard[id]).toBeTruthy(); expect(recipe).toMatchObject({essence:3,resonance:2,minOriginalCost:3})
    const low=structuredClone(s);low.players[0].resonance=1;expect(execute(low,cmd).ok).toBe(false);low.players[0].resonance=6;low.players[0].essence=2;expect(execute(low,cmd).ok).toBe(false)
    const wrong=structuredClone(s);wrong.players[0].creatures[0]=unit('m1',material[recipe.factions[1]]);expect(execute(wrong,cmd).ok).toBe(false)
    const cheap=structuredClone(s);cheap.players[0].creatures[0]=unit('m1','alpha-001');expect(execute(cheap,cmd).ok).toBe(false)
    const n=act(s,cmd);expect(n.players[0].essence).toBe(7);expect(n.players[0].resonance).toBe(4);expect(n.players[0].ruins.map(c=>c.id)).toEqual(['m1','m2']);n.phase='Combate';expect(execute(n,{type:'attack',attackerId:n.players[0].creatures[0]!.id,target:{type:'core'}}).ok).toBe(false)
  })
  it('Thornyx sacrifica outra aliada e o bônus termina no Encerramento',()=>{
    let s=setup('art-156');s=act(s,fuse(s));s.phase='Preparação';s.players[0].creatures[1]=unit('ally','alpha-001');const id=s.players[0].creatures[0]!.id;const cmd={type:'activateAbility',sourceId:id,targetId:'ally'} as const
    const b=structuredClone(s);block(b.players[0].creatures[0]!);expect(execute(b,cmd).ok).toBe(false);expect(execute(s,{...cmd,targetId:id}).ok).toBe(false)
    s=act(s,cmd);expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(3100);expect(s.players[0].ruins.some(c=>c.id==='ally')).toBe(true);s.players[0].creatures[1]=unit('ally','alpha-001');expect(execute(s,cmd).ok).toBe(false);s.phase='Combate';s=act(s,{type:'advance'});expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(2600)
  })
  it('Arvex protege cada facção elegível uma vez, inclusive híbrido',()=>{
    let s=setup('art-157');s.players[0].creatures[2]=unit('p','alpha-002');s.players[0].creatures[3]=unit('t','alpha-008');s.players[0].creatures[4]=unit('hybrid','art-147');s=act(s,fuse(s));expect(currentShield(s.players[0].creatures[0]!)).toBe(0);for(const c of s.players[0].creatures.slice(2))expect(currentShield(c!)).toBe(300)
  })
  it('Noctyra cura, paga e respeita bloqueio e limite',()=>{
    let s=setup('art-158');s=act(s,fuse(s));s.phase='Preparação';s.players[0].core=4300;const id=s.players[0].creatures[0]!.id;const cmd={type:'activateAbility',sourceId:id} as const;const b=structuredClone(s);block(b.players[0].creatures[0]!);expect(execute(b,cmd).ok).toBe(false);s=act(s,cmd);expect(s.players[0].core).toBe(4700);expect(s.players[0].resonance).toBe(3);expect(execute(s,cmd).ok).toBe(false)
  })
  it('Zyphron oferece dano opcional pago e não trava sem recurso ou alvo',()=>{
    for(const choice of ['usar','recusar','sem recurso','sem alvo']) {let s=setup('art-159');if(choice!=='sem alvo')s.players[1].creatures[0]=unit('enemy','alpha-002');if(choice==='sem recurso')s.players[0].resonance=2;s=act(s,fuse(s));if(choice==='sem recurso'||choice==='sem alvo'){expect(s.pendingAbility).toBeNull();continue}expect(s.pendingAbility).not.toBeNull();s=act(s,{type:'chooseAbilityTarget',targetId:choice==='usar'?'enemy':undefined});expect(s.players[0].resonance).toBe(choice==='usar'?3:4);expect(s.players[1].creatures[0]!.resistance).toBe(choice==='usar'?900:1400)}
  })
  it('Elythra aumenta ATQ de outra aliada e termina no Encerramento',()=>{
    let s=setup('art-160');s=act(s,fuse(s));s.phase='Preparação';s.players[0].creatures[1]=unit('ally','alpha-001');const id=s.players[0].creatures[0]!.id;const cmd={type:'activateAbility',sourceId:id,targetId:'ally'} as const;const b=structuredClone(s);block(b.players[0].creatures[0]!);expect(execute(b,cmd).ok).toBe(false);expect(execute(s,{...cmd,targetId:id}).ok).toBe(false);s=act(s,cmd);expect(currentAttack(s.players[0].creatures[1]!,s)).toBe(800);expect(s.players[0].resonance).toBe(3);expect(execute(s,cmd).ok).toBe(false);s.phase='Combate';s=act(s,{type:'advance'});expect(currentAttack(s.players[0].creatures[1]!,s)).toBe(400)
  })
  it('Deck Builder e IA preservam a privacidade',()=>{
    let d={main:[],convergence:[]} as unknown as SavedDeck;for(const id of ['art-156','art-157','art-158','art-159','art-160']){d=changeDeck(d,id,1);expect(inclusionError(d,id)).toBeTruthy()}
    const s=setup('art-159'),id=s.players[0].convergence[0].id;expect(enumerateLegalActions(s,0).some(a=>a.type==='converge'&&a.cardId===id)).toBe(true);expect(JSON.stringify(createAiInput(s,1).observation)).not.toContain('art-159')
  })
})
