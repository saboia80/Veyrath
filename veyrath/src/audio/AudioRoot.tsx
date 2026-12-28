import { useEffect, useState, type ReactNode } from 'react'
import { AudioController } from './controller'
import { AUDIO_KEY, readAudio, saveAudio, validStoredAudio, type AudioSettings } from './settings'
import type { UiId } from './registry'

import { Session } from './session'

function interaction(target: EventTarget | null): UiId | undefined {
  if (!(target instanceof Element)) return
  const node = target.closest('button,select')
  if (!node || node.matches(':disabled,[aria-disabled="true"]') || node.closest('.audio-options')) return
  if (node.matches('[data-material],[data-slot]')) return 'material'
  if (node.matches('.cancel-selection,.zone-heading button')) return 'cancel'
  if (node.matches('.cin-skip,.fusion-header button,.bf-history-header button,.vc-inspector button')) return 'cancel'
  if (node.matches('.vx-home')) return 'close'
  if (node.matches('.fusion-card .vc-action,.zone-card-control .vc-action,.db-catalog .vc-action')) return 'card'
  if (node.matches('.vc-inspect,.convergence-button,.bf-ruins,.bf-void,.bf-masthead-controls button:nth-child(-n+2)')) return 'open'
  if (node.matches('.vx-menu-button,.vx-header nav button')) return 'navigate'
  if (node.matches('.db-start,.fusion-confirm,.bf-advance,.hand-card-control .vc-action')) return
  if (node.matches('.vc-inspector-header button')) return 'close'
  if (node.matches('.bf-masthead-controls button,.vx-setting-footer button,.vx-setting-row select,.db-setup button,.db-header button')) return 'click'
}

export function AudioRoot({children,storage}:{children:ReactNode;storage?:Pick<Storage,'getItem'|'setItem'>}) {
  const [settings,setSettings] = useState(() => readAudio(storage))
  const [invalidStoredAudio] = useState(() => {
    try {
      const raw = (storage ?? localStorage).getItem(AUDIO_KEY)
      return !validStoredAudio(raw)
    } catch { return true }
  })
  const [saved,setSaved] = useState(!invalidStoredAudio)
  const [engine] = useState(() => new AudioController(settings))
  const [status,setStatus] = useState(engine.status)
  useEffect(() => {
    const detach = engine.subscribe(() => setStatus(engine.status))
    const unlock = (event: Event) => {
      if (!event.isTrusted || (event instanceof KeyboardEvent && (event.repeat || event.isComposing || event.metaKey || event.ctrlKey || event.altKey))) return
      if (!engine.running) engine.unlock()
    }
    const click = (event: MouseEvent) => {
      const cue = interaction(event.target)
      if (cue) engine.play(cue)
    }
    const visibility = () => engine.visibility(document.hidden)
    const onStorage = (event: StorageEvent) => {
      if (storage || event.key !== AUDIO_KEY) return
      const next = readAudio(storage)
      engine.configure(next)
      setSettings(next)
    }
    window.addEventListener('storage', onStorage)
    const hide = () => engine.visibility(true)
    if (document.hidden) hide()
    window.addEventListener('pointerdown', unlock, true)
    window.addEventListener('keydown', unlock, true)
    window.addEventListener('click', click, true)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', visibility)
    return () => {
      window.removeEventListener('pointerdown', unlock, true)
      window.removeEventListener('keydown', unlock, true)
      window.removeEventListener('click', click, true)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', visibility)
      window.removeEventListener('storage', onStorage)
      detach()
      engine.dispose()
    }
  }, [engine, storage])
  function update(next: AudioSettings) {
    engine.configure(next)
    setSettings(next)
    setSaved(!invalidStoredAudio && saveAudio(next, storage))
    if (!next.muted && next.master && !engine.running) engine.unlock()
  }
  return <Session.Provider value={{ engine, settings, update, status, saved }}>
    {children}
    {status === 'blocked' && !settings.muted && settings.master > 0 && <button className="audio-retry" onClick={() => engine.unlock()}>Ativar áudio</button>}
  </Session.Provider>
}

