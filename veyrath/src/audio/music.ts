import { musicAsset, type Track } from './registry'
import { ramp, type Mixer } from './mixer'

interface Stream {
  id: Track
  media: HTMLAudioElement
  source: MediaElementAudioSourceNode
  gain: GainNode
  released: boolean
  playing: boolean
  attempt: number
  timer?: ReturnType<typeof setTimeout>
  watchdog?: ReturnType<typeof setTimeout>
}

export const MUSIC_FADE = { enter: 1, exit: .8, cross: 1.2 } as const
export type MusicResolver = (id: Track) => ReturnType<typeof musicAsset>

/** Streams the current track and at most one transition partner on the shared bus. */
export class MusicPlayer {
  private current?: Stream
  private outgoing?: Stream
  private completed?: Track
  private requested: Track | null = null
  private paused = false
  private blocked = false
  private retried = false
  private readonly mixer: Mixer
  private readonly resolve: MusicResolver
  private readonly onBlocked: () => void

  constructor(mixer: Mixer, resolve: MusicResolver = musicAsset, onBlocked = () => {}) {
    this.mixer = mixer
    this.resolve = resolve
    this.onBlocked = onBlocked
  }

  private release(stream: Stream) {
    if (stream.released) return
    stream.released = true
    clearTimeout(stream.timer)
    clearTimeout(stream.watchdog)
    if (stream === this.outgoing) this.outgoing = undefined
    if (stream === this.current) this.current = undefined
    const media = stream.media
    media.onerror = media.onended = media.ontimeupdate = media.onplaying = null
    media.pause()
    media.removeAttribute('src')
    media.load()
    stream.source.disconnect()
    stream.gain.disconnect()
  }

  private fadeOut(stream: Stream, seconds: number) {
    if (stream.released) return
    clearTimeout(stream.timer)
    clearTimeout(stream.watchdog)
    stream.media.ontimeupdate = null
    ramp(stream.gain.gain, 0, this.mixer.context.currentTime, seconds)
    stream.timer = setTimeout(() => this.release(stream), seconds * 1000 + 30)
  }

  private fail(stream: Stream, error?: unknown) {
    if (stream.released) return
    const relevant = this.current === stream
    this.release(stream)
    if (!relevant) return
    if (this.outgoing) {
      if (this.outgoing.id === stream.id) {
        // Keep the native loop if the second stream cannot open.
        this.current = this.outgoing
        this.outgoing = undefined
        this.current.media.ontimeupdate = null
        return
      }
      this.fadeOut(this.outgoing, MUSIC_FADE.exit)
    }
    if (error instanceof Error && error.name === 'NotAllowedError') {
      this.blocked = true
      this.onBlocked()
    }
  }

  private activate(stream: Stream) {
    if (stream !== this.current || stream.playing || this.paused || stream.released) return
    stream.playing = true
    clearTimeout(stream.watchdog)
    const asset = this.resolve(stream.id)
    const previous = this.outgoing
    const now = this.mixer.context.currentTime
    const tail = previous && previous.id === stream.id ? previous.media.duration - previous.media.currentTime : undefined
    const fade = tail !== undefined ? Math.max(.08, Math.min(asset.overlap, tail - .045)) :
      previous ? MUSIC_FADE.cross : MUSIC_FADE.enter
    if (previous) this.fadeOut(previous, fade)
    ramp(stream.gain.gain, asset.gain, now, fade)
  }

  private start(stream: Stream) {
    if (stream.released || this.paused) return
    const attempt = ++stream.attempt
    const valid = () => stream === this.current && !stream.released && attempt === stream.attempt && !this.paused
    clearTimeout(stream.watchdog)
    stream.watchdog = setTimeout(() => { if (valid()) this.fail(stream) }, 12000)
    try {
      void stream.media.play().then(() => {
        if (!valid()) return
        clearTimeout(stream.watchdog)
        this.activate(stream)
      }).catch(error => { if (valid()) this.fail(stream, error) })
    } catch (error) {
      if (valid()) this.fail(stream, error)
    }
  }

  private watchTail(stream: Stream) {
    const asset = this.resolve(stream.id)
    if (!asset.loop) return
    stream.media.ontimeupdate = () => {
      if (this.paused || this.current !== stream || this.outgoing || !stream.playing) return
      const left = stream.media.duration - stream.media.currentTime
      if (left > .28 && left <= asset.overlap && stream.media.duration > asset.overlap * 2) this.open(stream.id, true)
    }
  }

  private open(id: Track, repeating = false) {
    const context = this.mixer.context
    const asset = this.resolve(id)
    if (!asset.url || this.paused) return
    let media: HTMLAudioElement | undefined
    let source: MediaElementAudioSourceNode | undefined
    let gain: GainNode | undefined
    try {
      media = new Audio()
      media.loop = asset.loop
      media.preload = 'auto'
      source = context.createMediaElementSource(media)
      gain = context.createGain()
      gain.gain.value = 0
      source.connect(gain)
      gain.connect(this.mixer.bus('music'))
      const stream: Stream = { id, media, source, gain, released: false, playing: false, attempt: 0 }
      if (this.outgoing) this.release(this.outgoing)
      if (this.current) {
        const previous = this.current
        if (previous.media.paused) this.release(previous)
        else {
          this.outgoing = previous
          previous.media.ontimeupdate = null
          // A stalled request cannot keep a prior scene alive indefinitely.
          if (!previous.playing) this.fadeOut(previous, .62)
          else if (!repeating) previous.timer = setTimeout(() => this.fadeOut(previous, MUSIC_FADE.exit), 1600)
        }
      }
      this.current = stream
      media.onerror = () => this.fail(stream)
      media.onplaying = () => this.activate(stream)
      media.onended = () => {
        if (stream === this.current && !asset.loop) this.completed = id
        this.release(stream)
      }
      this.watchTail(stream)
      media.src = asset.url
      this.start(stream)
    } catch {
      if (this.current?.media === media && this.current) this.fail(this.current)
      else {
        source?.disconnect()
        gain?.disconnect()
        media?.pause()
        if (this.current && !repeating) this.fadeOut(this.current, MUSIC_FADE.exit)
      }
    }
  }

  select(id: Track | null) {
    if (this.requested === id) return
    this.requested = id
    this.completed = undefined
    this.blocked = this.retried = false
    if (this.outgoing && this.outgoing.id === id && !this.paused && this.outgoing.playing) {
      const restored = this.outgoing
      this.outgoing = undefined
      clearTimeout(restored.timer)
      const incoming = this.current
      this.current = restored
      if (incoming) {
        if (incoming.playing) {
          this.outgoing = incoming
          this.fadeOut(incoming, .62)
        } else this.release(incoming)
      }
      this.watchTail(restored)
      ramp(restored.gain.gain, this.resolve(restored.id).gain, this.mixer.context.currentTime, .6)
      return
    }
    if (this.outgoing) this.release(this.outgoing)
    if (this.current && (this.paused || this.current.media.paused)) this.release(this.current)
    if (this.paused) return
    if (id && this.resolve(id)?.url) this.open(id)
    else if (this.current) {
      this.outgoing = this.current
      this.current = undefined
      this.fadeOut(this.outgoing, MUSIC_FADE.exit)
    }
  }

  pause() {
    this.paused = true
    if (this.outgoing) this.release(this.outgoing)
    if (this.current) {
      clearTimeout(this.current.watchdog)
      this.current.attempt++
      this.current.media.pause()
    }
  }
  resume() {
    this.paused = false
    if (this.current?.media.paused) this.start(this.current)
    else if (!this.current && this.requested && !this.completed && (this.blocked || !this.retried)) {
      this.retried = !this.blocked
      this.blocked = false
      this.open(this.requested)
    }
  }
  dispose() {
    if (this.current) this.release(this.current)
    if (this.outgoing) this.release(this.outgoing)
    this.completed = undefined
    this.requested = null
    this.paused = false
    this.blocked = this.retried = false
  }
}
