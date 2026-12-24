import { DEFAULT_AUDIO, level, parseAudio, type AudioSettings } from './settings'
import { effectAsset, type EffectId, type Track } from './registry'
import { BufferCache, Mixer, ramp, transient } from './mixer'
import { MusicPlayer } from './music'
import type { Signal } from './events'

export const MAX_VOICES = 10
interface Voice {
  source: AudioBufferSourceNode
  gain: GainNode
  priority: number
  scope: string
  start: number
}
import type { Outcome, PlayerId } from '../types/game'

export function resultScene(result: Outcome, viewpoint?: PlayerId): Scene {
  if (result.kind === 'Empate' || viewpoint === undefined) return 'ended'
  return viewpoint === result.winner ? 'victory' : 'defeat'
}

export type Scene = 'menu' | 'preparation' | 'battle' | 'ended' | 'victory' | 'defeat'
export function sceneMusic(scene: Scene, settings: AudioSettings): Track | null {
  if (!settings.musicEnabled || settings.muted || scene === 'ended') return null
  if (scene === 'victory') return 'music-victory'
  if (scene === 'defeat') return 'music-defeat'
  if (scene === 'menu') return 'music-main-menu'
  if (scene === 'preparation') return 'music-preparation'
  return settings.battle === '02' ? 'music-battle-02' : 'music-battle-01'
}

export class AudioController {
  private mixer?: Mixer
  private music?: MusicPlayer
  private cache?: BufferCache
  private context?: AudioContext
  private voices = new Set<Voice>()
  private readonly generated = new Map<EffectId, AudioBuffer>()
  private readonly last = new Map<string, number>()
  private readonly groups = new Map<string,number>()
  private scene: Scene = 'menu'
  private chosen?: '01' | '02'
  private previous?: '01' | '02'
  private ducked = false
  private hidden = false
  private generation = 0
  private resuming?: Promise<void>
  private settings: AudioSettings
  private readonly create: () => AudioContext
  status: 'waiting'|'blocked'|'ready' = 'waiting'
  private notify = () => {}
  get running() { return this.context?.state === 'running' }
  subscribe(listener: () => void) {
    this.notify = listener
    return () => { this.notify = () => {} }
  }
  constructor(settings: AudioSettings = DEFAULT_AUDIO, create = () => new AudioContext()) {
    this.settings = parseAudio(settings)
    this.create = create
  }
  private report(status: AudioController['status']) {
    if (this.status === status) return
    this.status = status
    this.notify()
  }
  private updateMusic() {
    try {
      if (this.context?.state !== 'running' || this.hidden || !this.music) return
      const settings = this.settings
      const audible = settings.musicEnabled && !settings.muted && settings.music > 0 && settings.master > 0
      if (!audible) this.music.pause()
      this.music.select(sceneMusic(this.scene, { ...settings, battle: this.chosen ?? settings.battle, muted: false, musicEnabled: true }))
      if (audible) this.music.resume()
    } catch { this.music?.dispose() }
  }
  unlock() {
    if (this.hidden || this.settings.muted || !this.settings.master) return
    try {
      if (this.context?.state === 'closed') this.dispose()
      this.cache?.retry()
      if (!this.context) {
        const context = this.create()
        this.context = context
        this.mixer = new Mixer(context, this.settings)
        this.music = new MusicPlayer(this.mixer, undefined, () => this.report('blocked'))
        this.cache = new BufferCache(context)
        if (this.ducked) this.mixer.attenuate(true)
        context.onstatechange = () => {
          if (context !== this.context || this.hidden) return
          if (context.state === 'running') {
            this.report('ready')
            this.updateMusic()
          } else {
            this.clear()
            this.report('blocked')
          }
        }
      }
      const context = this.context
      if (context.state === 'running') {
        this.report('ready')
        this.updateMusic()
        return
      }
      if (this.resuming) return
      this.report('blocked')
      this.resuming = context.resume().then(() => {
        if (context !== this.context || this.hidden || context.state !== 'running') return
        this.report('ready')
        this.updateMusic()
      }).catch(() => { if (context === this.context) this.report('blocked') })
        .finally(() => { if (context === this.context) this.resuming = undefined })
    } catch {
      this.dispose()
      this.report('blocked')
    }
  }
  configure(value: AudioSettings) {
    const next = parseAudio(value)
    if (this.scene === 'battle' && next.battle !== this.settings.battle && next.battle !== 'auto') {
      this.chosen = this.previous = next.battle
    }
    this.settings = next
    if (next.muted || !next.effectsEnabled || !next.master) {
      this.generation++
      this.last.clear()
      for (const voice of this.voices) this.stop(voice, false)
    }
    this.mixer?.set(next)
    this.updateMusic()
  }
  changeScene(scene: Scene, restart = false) {
    if (scene === this.scene && !restart) return
    if (scene === 'battle') {
      this.chosen = this.settings.battle === 'auto' ? (this.previous === '01' ? '02' : '01') : this.settings.battle
      this.previous = this.chosen
    }
    if (scene === 'menu' || scene === 'ended' || this.scene === 'menu') this.clear()
    this.scene = scene
    this.updateMusic()
    if (scene === 'ended') this.play('ending')
  }
  private drop(voice: Voice) {
    this.voices.delete(voice)
    voice.source.onended = null
    voice.source.disconnect()
    voice.gain.disconnect()
  }
  private stop(voice: Voice, immediate: boolean) {
    const now = this.context?.currentTime ?? 0
    const hard = immediate || voice.start > now
    try {
      if (!hard) ramp(voice.gain.gain, 0, now, .018)
      voice.source.stop(now + (hard ? 0 : .02))
    } finally {
      if (hard) this.drop(voice)
    }
  }
  private cancel(scope: string) {
    this.groups.delete(scope)
    for (const voice of this.voices) if (voice.scope === scope) this.stop(voice, false)
  }
  clear() {
    this.generation++
    this.groups.clear()
    this.last.clear()
    for (const voice of this.voices) this.stop(voice, true)
    this.ducked = false
    this.mixer?.attenuate(false)
  }
  schedule(signals: readonly Signal[], scope = 'duel') {
    const mixer = this.mixer
    if (!mixer || this.hidden || mixer.context.state !== 'running' || this.settings.muted || !this.settings.master || !this.settings.effectsEnabled) return
    const generation = this.generation
    const token = this.groups.get(scope)
    const base = mixer.context.currentTime
    for (const { id, delay, limit } of signals) {
      try {
        const asset = effectAsset(id)
        const channel = scope === 'stage' ? 'convergence' : asset.channel
        if (!level(this.settings, channel)) continue
        const start = base + delay / 1000
        const key = scope + ':' + id
        const last = this.last.get(key)
        if (last !== undefined && Math.abs(start - last) * 1000 < asset.cooldown) continue
        this.last.set(key, start)
        const play = (buffer?: AudioBuffer) => {
          const ctx = mixer.context
          if (generation !== this.generation || this.groups.get(scope) !== token || ctx.state !== 'running' ||
              this.hidden || !level(this.settings, channel) || ctx.currentTime - start > .15) return
          if (this.voices.size >= MAX_VOICES) {
            const low = [...this.voices].sort((a,b) => a.priority - b.priority)[0]
            if (low.priority >= asset.priority) return
            this.stop(low, true)
          }
          if (!buffer) {
            buffer = this.generated.get(id)
            if (!buffer) {
              buffer = transient(ctx, asset)
              if (this.generated.size >= 24) this.generated.delete(this.generated.keys().next().value!)
              this.generated.set(id, buffer)
            }
          }
          const source = ctx.createBufferSource()
          const gain = ctx.createGain()
          const when = Math.max(ctx.currentTime, start)
          const length = Math.min(buffer.duration, limit ?? 1.2)
          const voice = { source, gain, priority: asset.priority, scope, start: when }
          try {
            source.buffer = buffer
            gain.gain.setValueAtTime(0, when)
            gain.gain.linearRampToValueAtTime(asset.gain, when + Math.min(.008, length / 4))
            gain.gain.setValueAtTime(asset.gain, when + length * .76)
            gain.gain.linearRampToValueAtTime(0, when + length)
            source.connect(gain)
            gain.connect(mixer.bus(channel))
            source.onended = () => this.drop(voice)
            this.voices.add(voice)
            source.start(when, 0, length)
          } catch { this.drop(voice) }
        }
        const pending = asset.url && this.cache?.load(asset.url)
        if (pending) void pending.then(play, () => play()).catch(() => {})
        else play()
      } catch { /* A missing sound never aborts the presentation. */ }
    }
  }
  play(id: EffectId) { this.schedule([{id, delay:0}], 'interface') }
  begin(scope: string, signals: readonly Signal[], duck = false) {
    this.cancel(scope)
    const token = ++this.serial
    this.groups.set(scope, token)
    if (duck) {
      this.ducked = true
      this.mixer?.attenuate(true)
    }
    this.schedule(signals, scope)
    return () => {
      if (this.groups.get(scope) !== token) return
      this.cancel(scope)
      if (duck) {
        this.ducked = false
        this.mixer?.attenuate(false)
      }
    }
  }
  private serial = 0
  visibility(hidden: boolean) {
    this.hidden = hidden
    if (hidden) {
      this.clear()
      this.music?.pause()
      void this.context?.suspend().catch(() => {})
    } else if (this.context && this.status === 'ready') this.unlock()
  }
  diagnostics() {
    return { state: this.context?.state ?? 'idle', voices: this.voices.size, ducked: this.ducked,
      generated: this.generated.size, cached: this.cache?.size ?? 0, groups: this.groups.size }
  }
  dispose() {
    this.clear()
    this.music?.dispose()
    this.cache?.dispose()
    this.generated.clear()
    this.mixer?.dispose()
    const context = this.context
    this.context = undefined
    this.music = undefined
    this.mixer = undefined
    this.cache = undefined
    this.resuming = undefined
    if (context) {
      context.onstatechange = null
      if (context.state !== 'closed') void context.close().catch(() => {})
    }
    this.report('waiting')
  }
}
