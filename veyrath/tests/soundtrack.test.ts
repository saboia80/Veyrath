import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioController, resultScene, sceneMusic } from '../src/audio/controller'
import type { Mixer } from '../src/audio/mixer'
import { MUSIC_FADE, MusicPlayer } from '../src/audio/music'
import { musicAsset, musicTracks, type Track } from '../src/audio/registry'
import { DEFAULT_AUDIO, parseAudio } from '../src/audio/settings'
import { createGame, execute } from '../src/engine'

const ids = Object.keys(musicTracks) as Track[]
const menu = 'music-main-menu'
const prep = 'music-preparation'
const first = 'music-battle-01'
const second = 'music-battle-02'

function fakeMedia(stalledIndex?: number) {
  const media: Media[] = []
  class Media {
    src = ''
    currentTime = 0
    duration = 60
    paused = true
    loop = false
    play = vi.fn(async () => { this.paused = false })
    pause = vi.fn(() => { this.paused = true })
    removeAttribute = vi.fn(() => { this.src = '' })
    load = vi.fn()
    onplaying: (() => void) | null = null
    onended: (() => void) | null = null
    onerror: (() => void) | null = null
    ontimeupdate: (() => void) | null = null
    constructor() {
      if (media.length === stalledIndex) this.play.mockImplementation(() => new Promise<void>(() => {}))
      media.push(this)
    }
  }
  vi.stubGlobal('Audio',Media)
  const node = () => ({
    gain: { value: 0, cancelAndHoldAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
    connect: vi.fn(), disconnect: vi.fn(),
  })
  const gains: ReturnType<typeof node>[] = []
  const sources: ReturnType<typeof node>[] = []
  const ctx = { currentTime: 1, state:'running',
    createGain: () => { const g=node();gains.push(g);return g },
    createMediaElementSource: () => { const n=node();sources.push(n);return n },
  }
  const mixer = { context:ctx, bus: node } as unknown as Mixer
  const resolve = (id:Track) => ({...musicAsset(id),url:'/local/'+id+'.mp3'})
  return { media, sources, mixer, gains, resolve, player: new MusicPlayer(mixer,resolve), ctx }
}

describe('OST oficial — 0.8.5a', () => {
  beforeEach(()=>vi.useFakeTimers())
  afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals()})

  it.each(ids)('registra %s no diretório oficial com ganho e política de loop',id=>{
    const track=musicAsset(id)
    expect(track.file).toBe('src/audio/music/'+id+'.mp3')
    expect(track.url).toContain(id+'.mp3')
    expect(track.status).toBe('oficial')
    expect(track.loop).toBe(!['music-victory','music-defeat'].includes(id))
    expect(track.gain).toBeGreaterThan(.3)
    expect(track.gain).toBeLessThan(.73)
  })

  it('mantém o hotseat neutro e só resolve vitória ou derrota a partir da perspectiva explícita',()=>{
    const outcome={kind:'Dominação',winner:1} as const
    expect(resultScene(outcome)).toBe('ended')
    expect(resultScene(outcome,1)).toBe('victory')
    expect(resultScene(outcome,0)).toBe('defeat')
    expect(resultScene({kind:'Empate'},0)).toBe('ended')
    expect(sceneMusic('ended',DEFAULT_AUDIO)).toBeNull()
    expect(sceneMusic('victory',DEFAULT_AUDIO)).toBe('music-victory')
    expect(sceneMusic('defeat',DEFAULT_AUDIO)).toBe('music-defeat')
  })

  it('preserva escolha anterior e aceita alternância persistida',()=>{
    expect(parseAudio({schema:1,battle:'02'}).battle).toBe('02')
    expect(parseAudio({schema:1,battle:'auto'}).battle).toBe('auto')
    expect(parseAudio({schema:1,battle:'corrupt'}).battle).toBe('01')
    expect(sceneMusic('menu',DEFAULT_AUDIO)).toBe(menu)
    expect(sceneMusic('preparation',DEFAULT_AUDIO)).toBe(prep)
  })

  it('usa um stream ao trocar fases e dois durante a transição, com ganhos próprios',async()=>{
    const {player,media,gains,sources}=fakeMedia()
    player.select(first)
    await Promise.resolve()
    for(let i=0;i<20;i++) player.select(first)
    expect(media).toHaveLength(1)
    player.select(second)
    await Promise.resolve()
    expect(gains[1].gain.linearRampToValueAtTime).toHaveBeenCalledWith(musicAsset(second).gain,1+MUSIC_FADE.cross)
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0,1+MUSIC_FADE.cross)
    await vi.advanceTimersByTimeAsync(1300)
    expect(sources[0].disconnect).toHaveBeenCalledOnce()
    expect(media[0].src).toBe('')
    player.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reduz gradualmente o tema antigo se a nova mídia demorar para iniciar',async()=>{
    const {player,media,gains,sources}=fakeMedia(1)
    player.select(menu)
    await Promise.resolve()
    player.select(prep)
    await vi.advanceTimersByTimeAsync(1601)
    expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0,1+MUSIC_FADE.exit)
    expect(media[0].paused).toBe(false)
    await vi.advanceTimersByTimeAsync(850)
    expect(sources[0].disconnect).toHaveBeenCalledOnce()
    player.dispose()
  })

  it('retoma no mesmo tempo depois de pausar e ignora callbacks antigos',async()=>{
    const {player,media}=fakeMedia()
    player.select(menu)
    await Promise.resolve()
    media[0].currentTime=25
    player.pause()
    expect(media[0].paused).toBe(true)
    player.resume()
    await Promise.resolve()
    expect(media[0].currentTime).toBe(25)
    expect(media[0].play).toHaveBeenCalledTimes(2)
    player.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserva a origem ao desfazer uma navegação rápida e invalida a mídia obsoleta',async()=>{
    const {player,media}=fakeMedia()
    player.select(menu)
    await Promise.resolve()
    media[0].currentTime=36
    player.select(prep)
    const late=media[1].onerror
    player.select(menu)
    late?.()
    await vi.advanceTimersByTimeAsync(2100)
    expect(media).toHaveLength(2)
    expect(media[0].currentTime).toBe(36)
    expect(media[0].src).toContain(menu)
    expect(media[1].src).toBe('')
    player.dispose()
  })

  it.each([menu,prep,first,second] as const)('sobrepõe a cauda de %s, com loop nativo de reserva',async id=>{
    const {player,media,sources}=fakeMedia()
    player.select(id)
    await Promise.resolve()
    media[0].currentTime=59
    media[0].ontimeupdate?.()
    media[0].ontimeupdate?.()
    expect(media).toHaveLength(2)
    await Promise.resolve()
    await vi.advanceTimersByTimeAsync(1200)
    expect(sources[0].disconnect).toHaveBeenCalledOnce()
    expect(media[1].loop).toBe(true)
    player.dispose()
  })

  it('mantém o loop nativo se a segunda leitura falhar',async()=>{
    const {player,media}=fakeMedia()
    player.select(menu)
    await Promise.resolve()
    media[0].currentTime=59
    media[0].ontimeupdate?.()
    media[1].onerror?.()
    await vi.advanceTimersByTimeAsync(1700)
    expect(media[0].paused).toBe(false)
    expect(media[0].loop).toBe(true)
    expect(media[1].src).toBe('')
    player.dispose()
  })

  it('sobrepõe o loop mesmo quando a atualização de tempo chega perto do fim',async()=>{
    const {player,media}=fakeMedia()
    player.select(menu)
    await Promise.resolve()
    media[0].currentTime=59.8
    media[0].ontimeupdate?.()
    expect(media).toHaveLength(2)
    player.dispose()
  })

  it('preserva a cauda do tema ao retornar rapidamente do encerramento ao menu',async()=>{
    const {player,media,sources}=fakeMedia()
    player.select(first)
    await Promise.resolve()
    player.select(null)
    player.select(menu)
    await Promise.resolve()
    expect(media).toHaveLength(2)
    expect(media[0].pause).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1300)
    expect(media[0].pause).toHaveBeenCalledOnce()
    expect(sources[0].disconnect).toHaveBeenCalledOnce()
    player.dispose()
  })

  it.each(['music-victory','music-defeat'] as const)('executa %s uma vez e libera as conexões',async id=>{
    const {player,media,sources}=fakeMedia()
    player.select(id)
    await Promise.resolve()
    expect(media[0].loop).toBe(false)
    expect(media[0].ontimeupdate).toBeFalsy()
    media[0].onended?.()
    player.resume()
    player.select(id)
    expect(media).toHaveLength(1)
    expect(sources[0].disconnect).toHaveBeenCalledOnce()
    player.dispose()
  })

  it('trata recusa de autoplay com nova tentativa por gesto',async()=>{
    const {mixer,resolve,media}=fakeMedia()
    const blocked=vi.fn()
    const player=new MusicPlayer(mixer,resolve,blocked)
    const original=globalThis.Audio
    vi.stubGlobal('Audio',class extends original {
      constructor(){
        super()
        if(media.length===1)vi.mocked(this.play).mockRejectedValueOnce(new DOMException('bloqueado','NotAllowedError'))
      }
    })
    player.select(menu)
    await vi.advanceTimersByTimeAsync(10)
    expect(blocked).toHaveBeenCalledOnce()
    player.resume()
    expect(media).toHaveLength(2)
    player.dispose()
  })

  it('falha ou ausência do arquivo deixa o duelo livre para mudar de faixa',async()=>{
    const {mixer,resolve,media}=fakeMedia()
    const player=new MusicPlayer(mixer,id=>({...resolve(id),url:id===menu?undefined:resolve(id).url}))
    player.select(menu)
    expect(media).toHaveLength(0)
    player.select(prep)
    media[0].onerror?.()
    player.select(first)
    await Promise.resolve()
    expect(media[0].src).toBe('')
    expect(media[1].src).toContain(first)
    player.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('limpa a tentativa pendente sem aguardar play() e suporta descarte repetido',async()=>{
    const {player,media,sources}=fakeMedia()
    const Original=globalThis.Audio
    vi.stubGlobal('Audio',class extends Original {
      constructor(){super();vi.mocked(this.play).mockImplementation(()=>new Promise(()=>{}))}
    })
    player.select(menu)
    await vi.advanceTimersByTimeAsync(12050)
    expect(media[0].src).toBe('')
    expect(sources[0].disconnect).toHaveBeenCalledOnce()
    player.dispose()
    player.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('o motor conclui a mesma sequência com músicas ligadas, desligadas e indisponíveis',()=>{
    const initial=createGame(undefined,()=>0)
    function match(mode:'on'|'off'|'failure'){
      const {mixer,resolve}=fakeMedia()
      const music=new MusicPlayer(mixer,id=>({...resolve(id),url:mode==='failure'?undefined:resolve(id).url}))
      const engine = new AudioController({...DEFAULT_AUDIO,musicEnabled:mode!=='off'})
      let game=structuredClone(initial)
      for(let i=0;i<20&&!game.outcome;i++){
        const action=game.pendingDraw?{type:'discard' as const,cardId:game.players[game.active].hand[0].id}:{type:'endTurn' as const}
        const result=execute(game,action)
        if(!result.ok)throw new Error(result.error)
        game=result.state
        music.select(sceneMusic(game.outcome?'ended':'battle',{...DEFAULT_AUDIO,musicEnabled:mode!=='off'}))
        engine.changeScene(game.outcome?'ended':'battle')
      }
      music.dispose()
      engine.dispose()
      return game
    }
    expect(match('on')).toEqual(match('off'))
    expect(match('on')).toEqual(match('failure'))
  })
})
