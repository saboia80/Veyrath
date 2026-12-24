import { createContext, useContext } from 'react'
import type { AudioController } from './controller'
import type { AudioSettings } from './settings'

interface AudioSession {
  engine: AudioController
  settings: AudioSettings
  update: (settings: AudioSettings) => void
  saved: boolean
  status: AudioController['status']
}
export const Session = createContext<AudioSession | null>(null)
export const useAudioSession = () => useContext(Session)
export const useAudio = () => useAudioSession()?.engine

// Enqueue from a passive effect. Layout effects can flush microtasks before the StrictMode replay.
export function onceCommitted(task: () => void | (() => void)) {
  let cancelled = false
  let release: void | (() => void)
  queueMicrotask(() => { if (!cancelled) release = task() })
  return () => { cancelled = true; release?.() }
}

