import { afterEach, describe, expect, it, vi } from 'vitest'
import { AudioController, MAX_VOICES, sceneMusic } from '../src/audio/controller'
import { Mixer, BufferCache, transient } from '../src/audio/mixer'
import { MusicPlayer } from '../src/audio/music'
import { combatSignals, stageSignals } from '../src/audio/events'
import { officialEffects, assetUrl, effectAsset, factions, hybrids, musicAsset, musicTracks, type EffectId, type Track } from '../src/audio/registry'
import { AUDIO_KEY, CHANNELS, DEFAULT_AUDIO, level, parseAudio, readAudio, saveAudio } from '../src/audio/settings'
import { DEFAULT_DUEL_SETTINGS, DEFAULT_VISUAL_SETTINGS } from '../src/visual/settings'
import { afterCinematic, planCinematic } from '../src/visual/cinematics'
import { planDuelAnimation } from '../src/visual/duelAnimation'
import { onceCommitted } from '../src/audio/session'
import { createGame, execute } from '../src/engine'
import type { DuelEvent, ConvergenceEvent } from '../src/engine/events'
import { creatureDefinition } from '../src/cards/alpha'

function node() {
  const gain = { value: 0, cancelScheduledValues: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() }
  return { gain, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null as (()=>void) | null }
}
function fakeContext(initial: AudioContextState = 'running') {
  const sources: ReturnType<typeof node>[] = []
  const gains: ReturnType<typeof node>[] = []
  const api = {
    destination: node(), currentTime: 0, sampleRate: 24000, state: initial,
    createDynamicsCompressor: () => ({ ...node(), threshold: {}, attack: {}, release: {}, ratio: {} }),
    createGain: () => { const gain = node(); gains.push(gain); return gain },
    createBufferSource: () => { const source = node(); sources.push(source); return source },
    createBuffer: (_:number, length:number, rate:number) => {
      const data = new Float32Array(length)
      return { duration: length / rate, getChannelData: () => data }
    },
    decodeAudioData: vi.fn(async () => ({duration:.18})),
    createMediaElementSource: vi.fn(() => node()),
    resume: vi.fn(async () => { api.state = 'running' }),
    suspend: vi.fn(async () => { api.state = 'suspended' }),
    close: vi.fn(async () => { api.state = 'closed' }),
  }
  const context = api as unknown as AudioContext
  const create = vi.fn(() => context)
  const engine = new AudioController(DEFAULT_AUDIO, create)
  return { engine, context, api, create, gains, sources }
}
const snapshot: ConvergenceEvent = {
  kind:'convergence', card:{ id:'h', definitionId:'alpha-026' }, position:{owner:0,slot:0}, attack:2400, resistance:2200,
  materials:[{position:{owner:0,slot:0}, card:{id:'x',definitionId:'alpha-002'}},{position:{owner:0,slot:1},card:{id:'y',definitionId:'alpha-005'}}],
}
const gesture = () => new Promise<void>(resolve => queueMicrotask(resolve))
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('Inicialização, mixer e recursos', () => {
  it('aguarda gesto, compartilha contexto e desconecta fontes ao terminar', () => {
    const {engine, create, sources, api} = fakeContext()
    engine.play('click')
    expect(create).not.toHaveBeenCalled()
    engine.unlock()
    engine.unlock()
    engine.play('click')
    expect(create).toHaveBeenCalledTimes(1)
    expect(sources).toHaveLength(1)
    sources[0].onended?.()
    expect(sources[0].disconnect).toHaveBeenCalledOnce()
    expect(engine.diagnostics().voices).toBe(0)
    engine.dispose()
    expect(api.close).toHaveBeenCalledOnce()
  })

  it('recupera após bloqueio e ignora pedidos simultâneos de retomada', async () => {
    const {engine, api, create} = fakeContext('suspended')
    api.resume.mockRejectedValueOnce(new Error('NotAllowedError'))
    engine.unlock()
    engine.unlock()
    await vi.waitFor(()=>expect(api.resume).toHaveBeenCalledOnce())
    await gesture()
    await gesture()
    expect(engine.status).toBe('blocked')
    engine.unlock()
    await vi.waitFor(()=>expect(engine.status).toBe('ready'))
    expect(create).toHaveBeenCalledOnce()
    engine.dispose()
  })

  it('falha de inicialização é recuperável e não interrompe ações', () => {
    const {context} = fakeContext()
    const engine = new AudioController(DEFAULT_AUDIO, vi.fn(() => context).mockImplementationOnce(()=>{throw new Error('Sem áudio')}))
    engine.unlock()
    expect(engine.status).toBe('blocked')
    engine.unlock()
    expect(engine.status).toBe('ready')
    engine.dispose()
  })

  it.each(CHANNELS)('aplica ganho linear, limites e transição no canal %s', channel => {
    const {context} = fakeContext()
    const mixer = new Mixer(context, DEFAULT_AUDIO)
    const param = mixer.bus(channel).gain
    expect(param.value).toBe(DEFAULT_AUDIO[channel] / 100)
    mixer.set({...DEFAULT_AUDIO,[channel]:22})
    expect(param.linearRampToValueAtTime).toHaveBeenLastCalledWith(.22,.025)
    expect(level({...DEFAULT_AUDIO,muted:true},'master')).toBe(0)
    expect(level({...DEFAULT_AUDIO,musicEnabled:false},'music')).toBe(0)
    expect(level({...DEFAULT_AUDIO,effectsEnabled:false},'convergence')).toBe(0)
    mixer.dispose()
  })

  it('persiste preferências, migra dados parciais e trata gravação negada e valores inválidos', () => {
    const data = new Map<string,string>([['veyrath.visual.v1','antigo']])
    vi.stubGlobal('localStorage',{getItem:(key:string)=>data.get(key),setItem:(key:string,value:string)=>data.set(key,value)})
    expect(readAudio()).toEqual(DEFAULT_AUDIO)
    const settings = parseAudio({ master:150, combat:-1, ui:54, music:'alto', battle:'02', effectsEnabled:false })
    expect(settings).toMatchObject({master:100,combat:0,ui:54,music:45,battle:'02',effectsEnabled:false})
    expect(saveAudio(settings)).toBe(true)
    expect(readAudio()).toEqual(settings)
    expect(data.get('veyrath.visual.v1')).toBe('antigo')
    data.set(AUDIO_KEY,'{')
    expect(readAudio()).toEqual(DEFAULT_AUDIO)
    expect(parseAudio({schema:5,muted:true})).toEqual(DEFAULT_AUDIO)
    expect(saveAudio({...DEFAULT_AUDIO})).toBe(true)
    expect(readAudio()).toEqual(DEFAULT_AUDIO)
    vi.stubGlobal('localStorage',{setItem(){throw new Error('Quota')}})
    expect(saveAudio(settings)).toBe(false)
  })

  it('silencia, limpa no reinício e descarta atrasos antigos após suspensão', async () => {
    const {engine, sources, api} = fakeContext()
    engine.unlock()
    engine.schedule([{id:'draw',delay:340}])
    engine.visibility(true)
    expect(sources[0].stop).toHaveBeenCalled()
    expect(engine.diagnostics().voices).toBe(0)
    engine.visibility(false)
    await gesture()
    expect(api.resume).toHaveBeenCalledOnce()
    expect(sources).toHaveLength(1)
    engine.configure({...DEFAULT_AUDIO,muted:true})
    engine.play('test')
    expect(sources).toHaveLength(1)
    engine.configure({...DEFAULT_AUDIO})
    engine.play('test')
    engine.changeScene('preparation')
    expect(engine.diagnostics().voices).toBe(0)
    engine.changeScene('battle')
    engine.play('draw')
    engine.changeScene('menu')
    expect(engine.diagnostics().voices).toBe(0)
    engine.dispose()
  })

  it('limita vozes, evita repetição e prioriza retorno', () => {
    const {engine,sources} = fakeContext()
    engine.unlock()
    engine.play('navigate')
    engine.play('navigate')
    expect(sources).toHaveLength(1)
    const controls: EffectId[] = ['click','card','close','open','material','target','confirm','cancel','test','card']
    for (const id of controls) engine.play(id)
    expect(engine.diagnostics().voices).toBe(MAX_VOICES)
    engine.play('return')
    expect(sources[0].stop).toHaveBeenCalledOnce()
    expect(engine.diagnostics().voices).toBe(MAX_VOICES)
    engine.dispose()
    expect(engine.diagnostics()).toMatchObject({voices:0,generated:0,groups:0})
  })

  it('cache reaproveita requisições e libera recursos no descarte', async () => {
    const {context,api} = fakeContext()
    const cache = new BufferCache(context)
    const request = vi.fn(async()=>new Response(new ArrayBuffer(20)))
    vi.stubGlobal('fetch', request)
    expect(await Promise.all([cache.load('/one'),cache.load('/one')])).toHaveLength(2)
    expect(request).toHaveBeenCalledOnce()
    expect(api.decodeAudioData).toHaveBeenCalledOnce()
    cache.dispose()
    expect(cache.size).toBe(0)
  })

  it('inicia o preload seletivo durante a retomada, sem aguardar o contexto', async () => {
    const {engine,api} = fakeContext('suspended')
    api.resume.mockImplementation(() => new Promise<void>(() => {}))
    const request = vi.fn(() => new Promise<Response>(() => {}))
    vi.stubGlobal('fetch', request)
    engine.unlock()
    await gesture()
    expect(request).toHaveBeenCalledTimes(6)
    engine.dispose()
  })

  it.each(['rede','decodificação'])('trata falha de %s e permite nova tentativa explícita', async failure => {
    const {context,api} = fakeContext()
    const cache = new BufferCache(context)
    const request = vi.fn(async()=>new Response(new ArrayBuffer(16)))
    if (failure === 'rede') request.mockRejectedValueOnce(new Error('Offline'))
    else api.decodeAudioData.mockRejectedValueOnce(new Error('Formato inválido'))
    vi.stubGlobal('fetch',request)
    await expect(cache.load('/effect')).rejects.toThrow()
    expect(cache.load('/effect')).toBeUndefined()
    cache.retry()
    expect(await cache.load('/effect')).toEqual({duration:.18})
    cache.dispose()
  })

  it('gera transientes locais finitos com envelope limitado e sem dados do duelo', () => {
    const {context} = fakeContext()
    expect(Object.keys(factions)).toHaveLength(6)
    for (const id of [...Object.keys(factions).slice(0,5),...Object.keys(hybrids)] as EffectId[]) {
      const buffer = transient(context,effectAsset(id))
      expect(buffer.duration).toBeLessThan(.65)
      expect(buffer.getChannelData(0).every(value=>Number.isFinite(value)&&Math.abs(value)<=1)).toBe(true)
    }
  })
})

describe('Música e cenas', () => {
  it('registra seis temas, resultado local neutro e silêncio seguro', () => {
    expect(Object.keys(musicTracks)).toHaveLength(6)
    expect(sceneMusic('ended',DEFAULT_AUDIO)).toBeNull()
    expect(sceneMusic('battle',{...DEFAULT_AUDIO,battle:'02'})).toBe('music-battle-02')
    expect(sceneMusic('preparation',DEFAULT_AUDIO)).toBe('music-preparation')
    expect(assetUrl('music','missing',{})).toBeUndefined()
    expect(assetUrl('music','x',{'../assets/audio/music/x.ogg':'local'})).toBe('local')
    expect(musicAsset('music-defeat').loop).toBe(false)
  })

  it('mantém a faixa ao trocar de painel, cruza duas cenas e libera streams', () => {
    vi.useFakeTimers()
    const media: HTMLAudioElement[]=[]
    vi.stubGlobal('Audio',class {
      play=vi.fn(async()=>{})
      pause=vi.fn()
      removeAttribute=vi.fn()
      load=vi.fn()
      constructor(){media.push(this as unknown as HTMLAudioElement)}
    })
    const {context} = fakeContext()
    const mixer = new Mixer(context,DEFAULT_AUDIO)
    const music = new MusicPlayer(mixer,(id:Track)=>({...musicAsset(id),url:'/local/'+id}))
    music.select('music-main-menu')
    music.select('music-main-menu')
    expect(media).toHaveLength(1)
    expect(media[0].loop).toBe(true)
    music.select('music-preparation')
    expect(media[0].pause).not.toHaveBeenCalled()
    vi.advanceTimersByTime(720)
    expect(media[0].pause).toHaveBeenCalledOnce()
    music.dispose()
    expect(media[1].pause).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('Eventos confirmados', () => {
  it('usa o verso para compra e mantém a identidade das cartas ocultas fora dos sinais', () => {
    expect(combatSignals([{kind:'draw',owner:1}],[])).toEqual([{id:'draw',delay:0}])
    expect(combatSignals([],[],'setTrap')).toEqual([])
  })
  it.each(['cast','attack'] as const)('cancelamento de %s sem impacto ou efeito de sucesso', action => {
    const signals=combatSignals([{kind:'effect',category:'trap',at:'support-1-0',label:'qualquer texto'},
      {kind:'effect',category:'cancel',at:'phase',label:''}],[],action)
    expect(signals.map(s=>s.id)).toEqual(['trap',action==='cast'?'cancelSpell':'cancelAttack'])
  })

  it('usa o tempo de impacto e sinaliza absorção e retorno confirmado', () => {
    const events:DuelEvent[]=[
      {kind:'attack',from:{owner:0,slot:0},to:{owner:1,slot:0},card:{id:'a',definitionId:'alpha-002'},survives:true},
      {kind:'hit',at:'field-1-0',mode:'resistance',amount:800,absorbed:0},
      {kind:'hit',at:'field-0-0',mode:'return',amount:200,absorbed:200},
    ]
    const cues = planDuelAnimation(events, DEFAULT_DUEL_SETTINGS, false)
    expect(combatSignals(events,cues).map(s=>[s.id,s.delay])).toEqual([['windup',0],['impact',200],['shield',350],['return',350]])
  })

  it('mesma destruição mútua no motor com ou sem mixer, sem habilidades suprimidas', () => {
    const game = createGame(undefined,()=>0)
    game.turn=3
    game.phase='Combate'
    for (const player of game.players) {
      const definitionId = player.id ? 'alpha-005':'alpha-002'
      const card=creatureDefinition(definitionId)
      player.creatures[0]={id:'test'+player.id,definitionId,resistance:300,maxResistance:card.resistance,attacked:false,summonedTurn:1,modifiers:[]}
    }
    const replay=(engine:AudioController)=>{
      const result=execute(game,{type:'attack',attackerId:'test0',target:{type:'creature',id:'test1'}})
      if(!result.ok)throw new Error(result.error)
      const feedback=combatSignals(result.events,[])
      const cues=feedback.map(s=>s.id)
      expect(cues.filter(c=>c==='mutual')).toHaveLength(1)
      expect(cues).not.toContain('ability')
      engine.schedule(feedback)
      return result.state
    }
    const active=fakeContext().engine
    active.unlock()
    const unavailable = new AudioController(DEFAULT_AUDIO,()=>{throw new Error('indisponível')})
    unavailable.unlock()
    expect(replay(active)).toEqual(replay(unavailable))
    const muted=fakeContext().engine
    muted.configure({...DEFAULT_AUDIO,muted:true})
    expect(replay(muted)).toEqual(replay(active))
    active.dispose()
  })
})

describe('Marcadores da Convergência', () => {
  it.each([.5,1,1.5,2] as const)('acompanha os marcadores em %s× com modos completos e reduzidos', speed => {
    for(const reduced of [true,false]){
      const plan = planCinematic([snapshot],DEFAULT_VISUAL_SETTINGS,{...DEFAULT_DUEL_SETTINGS,speed},reduced)!
      expect(plan.stages).toHaveLength(4)
      expect(plan.stages.map((_,i)=>stageSignals(plan,i).map(s=>s.id))).toEqual(reduced
        ? [['hybrid'],[],['alpha-026'],['materialize']]
        : [['hybrid'],['fracture'],['reveal','alpha-026'],['materialize']])
      for(const [i,stage] of plan.stages.entries())for (const cue of stageSignals(plan,i)) expect(cue.limit).toBeCloseTo(stage.duration/1000)
    }
  })
  it('mantém uma única invocação híbrida em modo desativado e os dez perfis registrados',()=>{
    expect(Object.keys(hybrids)).toHaveLength(10)
    expect(planCinematic([snapshot],{...DEFAULT_VISUAL_SETTINGS,cinematic:'off'},DEFAULT_DUEL_SETTINGS,false)).toBeUndefined()
    expect(combatSignals([snapshot],[]).map(s=>s.id)).toEqual(['hybrid'])
    expect(combatSignals(afterCinematic([snapshot],snapshot),[])).toEqual([])
  })
  it.each([0,1,2,3])('pular na etapa %i remove grupos e restaura o ganho',stage=>{
    const { engine, gains } = fakeContext()
    engine.unlock()
    const plan=planCinematic([snapshot],DEFAULT_VISUAL_SETTINGS,DEFAULT_DUEL_SETTINGS,false)!
    const release=engine.begin('cinematic',[],true)
    const cancel=engine.begin('stage',stageSignals(plan,stage))
    expect(engine.diagnostics().ducked).toBe(true)
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(expect.closeTo(.5012,3),0.12)
    cancel()
    release()
    expect(engine.diagnostics()).toMatchObject({ducked:false,groups:0})
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(1,.36)
    engine.dispose()
    expect(engine.diagnostics().voices).toBe(0)
  })
  it('StrictMode abandona o primeiro efeito e cancela a montagem efetiva somente uma vez',async()=>{
    const play=vi.fn()
    const release=vi.fn()
    const setup=()=>onceCommitted(()=>{play();return release})
    setup()()
    const unmount=setup()
    await gesture()
    expect(play).toHaveBeenCalledOnce()
    unmount()
    expect(release).toHaveBeenCalledOnce()
  })
})

describe('Efeitos oficiais 0.8.5a', () => {
  afterEach(()=>vi.unstubAllGlobals())
  it('resolve os WAV locais com capitalização, duração e política completas',()=>{
    const actual = import.meta.glob('../src/audio/sfx/**/*.wav')
    const rows = Object.values(officialEffects)
    expect(rows).toHaveLength(60)
    expect(new Set(rows.map(s=>s.url)).size).toBe(60)
    expect(rows.map(s=>'../'+s.file).sort()).toEqual(Object.keys(actual).sort())
    for(const [id,entry] of Object.entries(officialEffects)){
      const asset = effectAsset(id as EffectId)
      expect(asset.url).toMatch(/\.wav/)
      expect(entry.duration).toBeGreaterThan(0)
      expect(entry.gain).toBeGreaterThan(0)
      expect(entry.gain).toBeLessThanOrEqual(.36)
      expect(entry.priority).toBeGreaterThanOrEqual(1)
      expect(entry.channel).toBe(entry.category==='Convergence'?'convergence':entry.category==='UI'?'ui':'combat')
      expect(effectAsset(entry.fallback).duration).toBeGreaterThan(0)
    }
    expect(Object.entries(officialEffects).filter(([,s])=>s.loading==='preload').map(([id])=>id).sort())
      .toEqual(['cancel','card','click','confirm','impact','open'])
  })

  it('só aciona ruptura e quebra com confirmação do cálculo',()=>{
    const hit = { kind:'hit', at:'field-0-0', amount:0, absorbed:200, mode:'resistance' } as const
    expect(combatSignals([hit],[]).map(s=>s.id)).toEqual(['shield'])
    expect(combatSignals([{...hit,shieldBroken:true}],[]).map(s=>s.id)).toEqual(['shieldBreak'])
    const core={...hit,amount:210,absorbed:0,mode:'core'} as const
    expect(combatSignals([core],[]).map(s=>s.id)).toEqual(['direct'])
    expect(combatSignals([{...core,rupture:true}],[]).map(s=>s.id)).toEqual(['rupture'])
    expect(combatSignals([{...core,rupture:true,amount:0}],[])).toEqual([])
    expect(combatSignals([{...hit,mode:'return',amount:80}],[]).map(s=>s.id)).toEqual(['shield','return'])
  })

  it('associa um descarte à resolução confirmada e agrupa apenas deltas efetivos',()=>{
    expect(combatSignals([{kind:'draw',owner:0}],[],'discard').map(s=>s.id)).toEqual(['discard','draw'])
    const gain = {kind:'delta',stat:'RESSONÂNCIA',amount:1,at:'resonance-0'} as const
    expect(combatSignals([gain,gain,{...gain,amount:0},{...gain,amount:-1}],[]).map(s=>s.id))
      .toEqual(['resonanceIn','resonanceOut'])
  })

  it('ativa as duas camadas corretas nas cinco facções e evita duplicá-las em híbridos',()=>{
    const tags = new Set<string>()
    for(const n of [1,4,7,10,13,26]){
      const definitionId='alpha-'+String(n).padStart(3,'0')
      const card=creatureDefinition(definitionId)
      const call=combatSignals([{kind:'summon',position:{owner:0,slot:1},card:{id:'x',definitionId},returned:false}],[])
      const trigger=combatSignals([{kind:'effect',at:'field-0-1',category:'ability',label:'',sourceDefinitionId:definitionId}],[])
      if(card.convergence){
        expect(call.map(s=>s.id)).toEqual(['hybrid'])
        expect(trigger.map(s=>s.id)).toEqual(['ability'])
      }else{
        tags.add(card.faction)
        expect(call.map(s=>s.id)).toEqual(['summon',card.faction])
        expect(trigger.map(s=>s.id)).toEqual(['ability','skill-'+card.faction])
      }
    }
    expect(tags.size).toBe(5)
  })

  it('seleciona uma assinatura real para cada revelação do catálogo',()=>{
    const seen = new Set<string>()
    for(const id of Object.keys(hybrids)){
      const event={...snapshot,card:{...snapshot.card,definitionId:id}}
      const plan=planCinematic([event],DEFAULT_VISUAL_SETTINGS,DEFAULT_DUEL_SETTINGS,false)!
      const signals=stageSignals(plan,2)
      expect(signals.map(s=>s.id)).toEqual(['reveal',id])
      const signature=effectAsset(signals[1].id)
      expect(signature.channel).toBe('convergence')
      expect(signature.url).toBeTruthy()
      seen.add(signature.url!)
      expect(stageSignals({...plan,reduced:true},2).map(s=>s.id)).toEqual([id])
      expect(stageSignals({...plan,reduced:true},1)).toEqual([])
    }
    expect(seen.size).toBe(10)
  })

  it('limita o cache, descarta nós e aceita o WAV de destruição com mais de três segundos',async()=>{
    const {api,context}=fakeContext()
    const cache=new BufferCache(context)
    vi.stubGlobal('fetch',async()=>new Response(new ArrayBuffer(40)))
    api.decodeAudioData.mockResolvedValue({duration:3.704})
    for(let n=0;n<29;n++)await cache.load('/'+n)
    expect(cache.size).toBe(24)
    expect(cache.peek('/0')).toBeUndefined()
    expect(cache.peek('/28')?.duration).toBe(3.704)
    cache.dispose()
    expect(cache.peek('/28')).toBeUndefined()
  })

  it('carrega somente após desbloqueio, coalesce cliques e descarta respostas antigas',async()=>{
    const {engine,sources}=fakeContext()
    vi.stubGlobal('location',new URL('http://localhost/'))
    const request=vi.fn(async()=>new Response(new ArrayBuffer(32)))
    vi.stubGlobal('fetch',request)
    engine.play('click')
    expect(request).not.toHaveBeenCalled()
    engine.unlock()
    engine.play('click')
    engine.play('click')
    await vi.waitFor(()=>expect(sources).toHaveLength(1))
    expect(request.mock.calls).toHaveLength(6)
    engine.begin('stage',[{id:'fracture',delay:0}])()
    await vi.waitFor(()=>expect(request).toHaveBeenCalledTimes(7))
    expect(sources).toHaveLength(1)
    engine.dispose()
  })

  it('usa o substituto uma vez em falha de mídia e cancela a leitura na desmontagem',async()=>{
    const {engine,sources}=fakeContext()
    vi.stubGlobal('location',new URL('http://localhost/'))
    vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('offline')))
    engine.unlock()
    engine.play('click')
    await vi.waitFor(()=>expect(sources).toHaveLength(1))
    expect(engine.diagnostics().generated).toBe(1)
    engine.dispose()
    expect(engine.diagnostics()).toMatchObject({voices:0,cached:0,generated:0})
  })

  it('encerra uma vez na mesa compartilhada e cancela o segundo sinal ao sair',()=>{
    const {engine,sources}=fakeContext()
    engine.unlock()
    engine.changeScene('battle')
    engine.changeScene('ended')
    engine.changeScene('ended')
    expect(sources).toHaveLength(2)
    expect(sources[0].start).toHaveBeenCalledWith(0,0,expect.any(Number))
    expect(sources[1].start).toHaveBeenCalledWith(1,0,expect.any(Number))
    engine.changeScene('menu')
    expect(sources[1].stop).toHaveBeenCalledOnce()
    expect(engine.diagnostics().voices).toBe(0)
    engine.dispose()
  })
})
