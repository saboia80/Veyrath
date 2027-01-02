import { describe, expect, it } from 'vitest'
import { createGame, execute } from '../src/engine'
import { catalog } from '../src/cards/alpha'
import { officialArtByCard } from '../src/cards/artwork'
import { currentAttack, currentShield } from '../src/engine/effects/creatures'
import { creatureAttackDamage } from '../src/engine/combat/preview'
import { createAiInput, enumerateLegalActions } from '../src/engine/ai'
import type { Command, Creature, GameState } from '../src/types/game'

const unit = (id:string, definitionId:string, resistance:number):Creature => ({id,definitionId,resistance,maxResistance:resistance,summonedTurn:0,attacked:false,modifiers:[]})
function setup():GameState { const s=createGame(undefined,()=>0.5,undefined,0);s.turn=3;s.phase='Preparação';s.players[0].capacity=10;s.players[0].essence=10;s.players[0].hand=[];return s }
function act(s:GameState,c:Command):GameState { const r=execute(s,c);if(!r.ok)throw new Error(r.error);return r.state }
function summon(s:GameState,id:string,definitionId:string):GameState {s.players[0].hand.push({id,definitionId});return act(s,{type:'summon',cardId:id})}
function cast(s:GameState,id:string,definitionId:string,targetId?:string):GameState {s.players[0].hand.push({id,definitionId});return act(s,{type:'cast',cardId:id,targetId})}

describe('cartas Arcanas',()=>{
  it('registra as 29 artes e magias comuns',()=>{
    for(let n=111;n<=139;n++){const id='art-'+n;expect(catalog[id]).toBeDefined();expect(officialArtByCard[id]).toBeTruthy()}
    for(let n=128;n<=135;n++){const card=catalog['art-'+n];expect(card.kind).toBe('spell');if(card.kind==='spell')expect(card.dimensional).toBeUndefined()}
  })
  it.each([['art-112',1,500,700],['art-122',3,2000,2400]] as const)('%s acompanha Ressonância e bloqueio',(def,threshold,base,boosted)=>{
    const s=setup();const c=unit('c',def,1800);s.players[0].creatures[0]=c;s.players[0].resonance=threshold-1
    expect(currentAttack(c,s)).toBe(base);s.players[0].resonance=threshold;expect(currentAttack(c,s)).toBe(boosted)
    expect(createAiInput(s,0).observation.players[0].creatures[0]?.attack).toBe(boosted)
    c.modifiers!.push({kind:'abilityBlock',expiresTurn:3,negative:true,removable:true});expect(currentAttack(c,s)).toBe(base)
    c.modifiers=[];s.players[0].resonance=threshold-1;expect(currentAttack(c,s)).toBe(base)
  })
  it('Aprendiz exige outra aliada e Maga permite recusar',()=>{
    let s=setup();s.players[0].creatures[0]=unit('ally','alpha-001',600);s.players[1].creatures[0]=unit('enemy','alpha-005',2000)
    s=summon(s,'aprendiz','art-111');expect(execute(s,{type:'chooseAbilityTarget'}).ok).toBe(false)
    expect(execute(s,{type:'chooseAbilityTarget',targetId:'aprendiz'}).ok).toBe(false)
    s=act(s,{type:'chooseAbilityTarget',targetId:'ally'});expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(catalog['alpha-001'].kind==='creature'?catalog['alpha-001'].attack+200:0)
    s.players[0].essence=10;s=summon(s,'maga','art-116');s=act(s,{type:'chooseAbilityTarget'});expect(currentAttack(s.players[1].creatures[0]!,s)).toBe(1200)
  })
  it('invocações geram Ressonância e escudos respeitando o teto',()=>{
    let s=setup();s.players[0].resonance=2;s=summon(s,'escriba','art-113');expect(s.players[0].resonance).toBe(3)
    s=summon(s,'golem','art-120');expect(currentShield(s.players[0].creatures[1]!)).toBe(900)
    s=summon(s,'guardiao','art-114');expect(currentShield(s.players[0].creatures[2]!)).toBe(300)
    s.players[0].essence=10;s.players[0].resonance=9;s=summon(s,'dragao','art-125');expect(s.players[0].resonance).toBe(10)
  })
  it('habilidades ativas validam alvo, custo e limite por instância',()=>{
    let s=setup();s.players[0].resonance=3;s.players[0].creatures[0]=unit('f','art-115',700);s.players[0].creatures[1]=unit('o','art-117',1400);s.players[0].creatures[2]=unit('t','art-119',1600)
    expect(execute(s,{type:'activateAbility',sourceId:'o',targetId:'o'}).ok).toBe(false)
    s=act(s,{type:'activateAbility',sourceId:'f'});expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(1300)
    expect(execute(s,{type:'activateAbility',sourceId:'f'}).ok).toBe(false)
    s=act(s,{type:'activateAbility',sourceId:'o',targetId:'f'});expect(currentShield(s.players[0].creatures[0]!)).toBe(400)
    s=act(s,{type:'activateAbility',sourceId:'t',targetId:'f'});expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(1800);expect(s.players[0].resonance).toBe(0)
  })
  it.each([['art-123',600],['art-127',900]] as const)('%s gasta duas Ressonâncias e causa dano',(def,damage)=>{
    let s=setup();s.players[0].resonance=2;s.players[0].creatures[0]=unit('a',def,3000);s.players[1].creatures[0]=unit('e','alpha-005',2000)
    s=act(s,{type:'activateAbility',sourceId:'a',targetId:'e'});expect(s.players[0].resonance).toBe(0);expect(s.players[1].creatures[0]?.resistance).toBe(2000-damage)
  })
  it('Oráculo seleciona apenas magia Arcana, permite recusa e respeita mão cheia',()=>{
    let s=setup();s.players[0].ruins.push({id:'arc',definitionId:'alpha-020'},{id:'outra',definitionId:'art-105'})
    s=summon(s,'oraculo','art-121');expect(s.pendingAbility).not.toBeNull();expect(execute(s,{type:'chooseAbilityTarget',targetId:'outra'}).ok).toBe(false)
    s=act(s,{type:'chooseAbilityTarget',targetId:'arc'});expect(s.players[0].hand.some(c=>c.id==='arc')).toBe(true)
    let t=setup();t.players[0].ruins.push({id:'arc',definitionId:'art-128'});t=summon(t,'oraculo','art-121');t=act(t,{type:'chooseAbilityTarget'});expect(t.players[0].ruins.some(c=>c.id==='arc')).toBe(true)
    let u=setup();u.players[0].ruins.push({id:'arc',definitionId:'art-128'});u.players[0].hand=Array.from({length:8},(_,i)=>({id:'h'+i,definitionId:'alpha-001'}));u=summon(u,'oraculo','art-121');expect(u.pendingAbility).toBeNull()
  })
  it('Vaelora só recupera Arcana de custo até 4',()=>{
    let s=setup();s.players[0].ruins.push({id:'ok',definitionId:'art-119'},{id:'alto',definitionId:'art-122'},{id:'outra',definitionId:'alpha-001'})
    s=summon(s,'v','art-126');expect(execute(s,{type:'chooseAbilityTarget',targetId:'alto'}).ok).toBe(false);expect(execute(s,{type:'chooseAbilityTarget',targetId:'outra'}).ok).toBe(false)
    s=act(s,{type:'chooseAbilityTarget',targetId:'ok'});expect(s.players[0].hand.some(c=>c.id==='ok')).toBe(true)
  })
  it('Canalizar soma efeito e recompensa universal, com limite',()=>{
    let s=setup();s.players[0].resonance=0;s=cast(s,'c','art-130');expect(s.players[0].resonance).toBe(2);expect(s.players[0].ruins.some(c=>c.id==='c')).toBe(true)
    s=cast(s,'d','art-130');expect(s.players[0].resonance).toBe(3)
    s.players[0].resonance=10;s=cast(s,'e','art-130');expect(s.players[0].resonance).toBe(10)
  })
  it('Quimera cresce uma vez por turno global e não ativa com magia anulada',()=>{
    let s=setup();s.players[0].creatures[0]=unit('q','art-124',2200);s=cast(s,'a','art-130');s=cast(s,'b','art-130');expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(2400)
    s.turn++;s=cast(s,'c','art-130');expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(2600)
    s.turn++;s.players[1].creatures[0]=unit('alvo','alpha-013',1000);s.players[1].support[0]={id:'selo',definitionId:'art-139',placedTurn:1,order:0};s.players[0].essence=10
    s=cast(s,'anulada','art-128','alvo');expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(2600);expect(s.players[0].essence).toBe(9)
  })
  it.each([[2,700],[3,1000]] as const)('Ruptura usa Ressonância anterior à recompensa (%i)',(res,damage)=>{
    let s=setup();s.players[0].resonance=res;s.players[1].creatures[0]=unit('e','alpha-005',2000);s=cast(s,'r','art-134','e');expect(s.players[1].creatures[0]?.resistance).toBe(2000-damage)
  })
  it('Ecos e Retorno validam facção, custo, espaço e invocação recente',()=>{
    let s=setup();s.players[0].ruins.push({id:'arc',definitionId:'art-113'},{id:'alto',definitionId:'art-122'},{id:'nao',definitionId:'alpha-001'})
    s.players[0].hand.push({id:'eco',definitionId:'art-132'});expect(execute(s,{type:'cast',cardId:'eco',targetId:'alto'}).ok).toBe(false);expect(execute(s,{type:'cast',cardId:'eco',targetId:'nao'}).ok).toBe(false)
    s=act(s,{type:'cast',cardId:'eco',targetId:'arc'});expect(s.players[0].hand.some(c=>c.id==='arc')).toBe(true)
    s.players[0].ruins.push({id:'volta',definitionId:'art-118'});s=cast(s,'ret','art-135','volta');expect(s.players[0].creatures.some(c=>c?.id==='volta'&&c.summonedTurn===s.turn)).toBe(true)
    s.phase='Combate';expect(execute(s,{type:'attack',attackerId:'volta',target:{type:'core'}}).ok).toBe(false)
  })
  it('Reação Arcana exige defensora Arcana e interrompe ataque se destruir atacante',()=>{
    for(const arcane of [false,true]){let s=setup();s.phase='Combate';s.players[0].creatures[0]=unit('a','art-113',400);s.players[1].creatures[0]=unit('d',arcane?'art-113':'alpha-001',1000);s.players[1].support[0]={id:'r',definitionId:'art-138',placedTurn:1,order:0}
      s=act(s,{type:'attack',attackerId:'a',target:{type:'creature',id:'d'}});expect(s.players[1].ruins.some(c=>c.id==='r')).toBe(arcane);if(arcane)expect(s.players[0].creatures[0]).toBeNull()}
  })
  it('ações legais da IA incluem recuperar a magia Arcana do Oráculo',()=>{
    let s=setup();s.players[0].ruins.push({id:'arc',definitionId:'art-128'});s=summon(s,'oracle','art-121')
    expect(enumerateLegalActions(s,0)).toContainEqual({type:'chooseAbilityTarget',targetId:'arc'})
  })
  it('Pulso, Escudo, Escrita e Desvio aplicam seus efeitos e expiram no Encerramento',()=>{
    let s=setup();s.players[0].creatures[0]=unit('aliada','art-112',400);s.players[1].creatures[0]=unit('inimiga','art-122',1800);s.players[1].resonance=3
    s=cast(s,'pulso','art-128','inimiga');expect(s.players[1].creatures[0]?.resistance).toBe(1500)
    s=cast(s,'escudo','art-129','aliada');expect(currentShield(s.players[0].creatures[0]!)).toBe(300)
    s=cast(s,'escrita','art-131','aliada');expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(1200)
    s=cast(s,'desvio','art-133','inimiga');expect(currentAttack(s.players[1].creatures[0]!,s)).toBe(2000)
    s.phase='Combate';s=act(s,{type:'advance'});expect(currentAttack(s.players[0].creatures[0]!,s)).toBe(700);expect(currentAttack(s.players[1].creatures[0]!,s)).toBe(2400)
  })
  it('Caçador sobrevivente ganha Ressonância além da recompensa de combate, mas não na destruição mútua',()=>{
    for(const mutual of [false,true]){let s=setup();s.phase='Combate';s.players[0].creatures[0]=unit('c','art-118',mutual?100:2000);s.players[1].creatures[0]=unit('e',mutual?'art-055':'alpha-005',100)
      s=act(s,{type:'attack',attackerId:'c',target:{type:'creature',id:'e'}});expect(s.players[0].resonance).toBe(mutual?1:2);expect(s.players[0].creatures[0]===null).toBe(mutual)}
  })
  it('Barreira reduz o dano e Reflexo concede escudo antes da resolução',()=>{
    for(const trap of ['art-136','art-137']){let s=setup();s.phase='Combate';s.players[0].creatures[0]=unit('a','alpha-005',2000);s.players[1].creatures[0]=unit('d','art-113',2000);s.players[1].support[0]={id:'t',definitionId:trap,placedTurn:1,order:0};const damage=creatureAttackDamage(s.players[0].creatures[0]!,s.players[1].creatures[0]!,s).damage
      s=act(s,{type:'attack',attackerId:'a',target:{type:'creature',id:'d'}});expect(s.players[1].ruins.some(c=>c.id==='t')).toBe(true)
      expect(s.players[1].creatures[0]!.resistance).toBe(2000-Math.max(0,damage-(trap==='art-136'?400:500)))}
  })
  it('Selo da Fratura não reage a uma magia contra criatura de outra facção',()=>{
    let s=setup();s.players[1].creatures[0]=unit('e','alpha-001',2000);s.players[1].support[0]={id:'selo',definitionId:'art-139',placedTurn:1,order:0}
    s=cast(s,'pulso','art-128','e');expect(s.players[1].creatures[0]?.resistance).toBe(1700);expect(s.players[1].support[0]?.id).toBe('selo')
  })
  it('Retorno pelas Runas exige espaço livre antes de pagar a magia',()=>{
    let s=setup();s.players[0].creatures=s.players[0].creatures.map((_,i)=>unit('c'+i,'art-112',400));s.players[0].ruins.push({id:'alvo',definitionId:'art-113'});s.players[0].hand.push({id:'ret',definitionId:'art-135'})
    expect(execute(s,{type:'cast',cardId:'ret',targetId:'alvo'}).ok).toBe(false);expect(s.players[0].essence).toBe(10)
  })
})
