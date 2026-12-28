import { CHANNELS, level, type AudioSettings, type Channel } from './settings'
import type { EffectAsset } from './registry'

export function ramp(param: AudioParam, value: number, now: number, seconds = .025) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now)
  else {
    param.cancelScheduledValues(now)
    param.setValueAtTime(param.value, now)
  }
  param.linearRampToValueAtTime(value, now + seconds)
}

export class Mixer {
  readonly buses = new Map<Channel, GainNode>()
  readonly duck: GainNode
  private readonly limiter: DynamicsCompressorNode
  readonly context: AudioContext
  constructor(context: AudioContext, settings: AudioSettings) {
    this.context = context
    this.limiter = context.createDynamicsCompressor()
    this.limiter.threshold.value = -10
    this.limiter.ratio.value = 12
    this.limiter.attack.value = .003
    this.limiter.release.value = .18
    this.limiter.connect(context.destination)
    this.duck = context.createGain()
    for (const channel of CHANNELS) {
      const bus = context.createGain()
      this.buses.set(channel, bus)
      bus.gain.value = level(settings, channel)
      bus.connect(channel === 'master' ? this.limiter : channel === 'music' ? this.duck : this.bus('master'))
    }
    this.duck.connect(this.bus('master'))
  }
  bus(channel: Channel) { return this.buses.get(channel)! }
  set(settings: AudioSettings) {
    for (const channel of CHANNELS) ramp(this.bus(channel).gain, level(settings, channel), this.context.currentTime)
  }
  attenuate(on: boolean) {
    ramp(this.duck.gain, on ? 10 ** (-6 / 20) : 1, this.context.currentTime, on ? .12 : .36)
  }
  dispose() {
    for (const bus of this.buses.values()) bus.disconnect()
    this.duck.disconnect()
    this.limiter.disconnect()
  }
}

// Non-melodic, single transient. Seeded noise is independent of the game's RNG.
export function transient(context: AudioContext, asset: EffectAsset): AudioBuffer {
  const size = Math.ceil(context.sampleRate * asset.duration)
  const buffer = context.createBuffer(1, size, context.sampleRate)
  const data = buffer.getChannelData(0)
  let seed = asset.center
  let filtered = 0
  let phase = 0
  for (let i = 0; i < size; i++) {
    const t = i / size
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    filtered += (noise - filtered) * (asset.texture === 'dark' ? .09 : .35)
    const attack = Math.min(1, i / (.006 * context.sampleRate))
    const envelope = attack * (1 - t) ** (asset.texture === 'air' ? 1.6 : 2.6)
    phase += 2 * Math.PI * asset.center * (1 + .55 * Math.exp(-t * 10)) / context.sampleRate
    let body = Math.sin(phase)
    switch (asset.texture) {
      case 'wood': body *= .8 + .2 * Math.cos(phase * 1.39); break
      case 'digital': body *= Math.sin(phase * .16) ** 2; break
      case 'dark': body = Math.tanh(1.75 * body); break
      case 'air': body = body * .57 + Math.sin(phase * 2.01) * .32; break
      case 'crystal': body = Math.sin(phase + .68 * Math.sin(phase * 1.56)); break
      case 'rift': body = Math.sin(phase + Math.sin(phase * .42) * t * 3); break
    }
    data[i] = envelope * (body * (1 - asset.noise) + filtered * asset.noise)
  }
  return buffer
}

export class BufferCache {
  private readonly loaded = new Map<string, Promise<AudioBuffer>>()
  private readonly ready = new Map<string, AudioBuffer>()
  private readonly pending = new Map<string, AbortController>()
  private readonly failed = new Set<string>()
  private disposed = false
  private readonly context: AudioContext
  constructor(context: AudioContext) { this.context = context }
  get size() { return this.loaded.size }
  peek(url: string) { return this.ready.get(url) }
  load(url: string) {
    const existing = this.loaded.get(url)
    if (existing) return existing
    if (this.failed.has(url) || this.disposed || this.pending.size >= 6) return
    if (this.loaded.size >= 24) {
      const oldest = [...this.loaded.keys()].find(key => !this.pending.has(key))
      if (oldest) { this.loaded.delete(oldest); this.ready.delete(oldest) }
    }
    const abort = new AbortController()
    const timeout = setTimeout(() => abort.abort(), 10000)
    abort.signal.onabort = () => clearTimeout(timeout)
    this.pending.set(url, abort)
    const request = Promise.resolve().then(async () => {
      const response = await fetch(url, { signal: abort.signal, mode: 'same-origin' })
      if (!response.ok) throw new Error('Efeito indisponível')
      const bytes = await response.arrayBuffer()
      if (bytes.byteLength > 3_000_000 || this.disposed) throw new Error('Efeito fora do limite')
      const decoded = await this.context.decodeAudioData(bytes)
      if (!Number.isFinite(decoded.duration) || decoded.duration <= 0 || decoded.duration > 4) throw new Error('Efeito longo demais')
      if (this.disposed || abort.signal.aborted) throw new Error('Efeito cancelado')
      this.ready.set(url, decoded)
      return decoded
    }).catch(error => {
      this.loaded.delete(url)
      this.failed.add(url)
      throw error
    }).finally(() => { clearTimeout(timeout); this.pending.delete(url) })
    this.loaded.set(url, request)
    return request
  }
  retry() { this.failed.clear() }
  dispose() {
    this.disposed = true
    for (const abort of this.pending.values()) abort.abort()
    this.ready.clear()
    this.loaded.clear()
    this.pending.clear()
    this.failed.clear()
  }
}
