import { comparisonLabels } from '../../engine/combat/damage'
import { useAudio } from '../../audio/session'
import { combatSignals } from '../../audio/events'
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { creatureDefinition, definition } from '../../cards/alpha'
import { fieldAnchor, playerAnchor, type DuelEvent } from '../../engine/events'
import { planDuelAnimation, type Cue } from '../../visual/duelAnimation'
import { DEFAULT_DUEL_SETTINGS, reducedMotion, type VisualSettings } from '../../visual/settings'
import { CardBack, CardFace } from '../cards/Card'
import { cardInformation } from '../cards/cardInformation'
import { afterCinematic, planCinematic, type CinematicPlan } from '../../visual/cinematics'
import { ConvergenceCinematic } from './ConvergenceCinematic'
import './duelAnimations.css'

import { measureArena, type Anchors, type VisualBatch } from '../../visual/arenaGeometry'
const factionStyle = {
  Primordial: ['#82d194', '❧'], Abissal: ['#e57caa', '◆'],
  Tecnológica: ['#61dcef', '▰'], Celestial: ['#ffe2a3', '✦'],
  Arcana: ['#c993ff', '◇'], Convergence: ['#dcd1ff', '✧'],
}
const movements = {
  combatDestruction: 'Destruída · Ruínas', effectDestruction: 'Destruída · Ruínas',
  voluntarySacrifice: 'Tributo · Ruínas', forcedSacrifice: 'Sacrifício · Ruínas',
  convergenceMaterial: 'Material · Ruínas', void: 'Removida · Vazio',
}
const center = (rect: DOMRect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
function label(event: DuelEvent) {
  switch (event.kind) {
    case 'hit': return [
      event.amount ? '−' + event.amount + ' ' + ({ resistance: 'RES', return: 'RETORNO', core: 'NÚCLEO' }[event.mode]) : '',
      event.absorbed ? event.absorbed + ' ABSORVIDO' + (event.mode === 'return' && !event.amount ? ' · RETORNO' : '') : '',
    ].filter(Boolean).join(' · ')
    case 'delta': return (event.amount > 0 ? '+' : '−') + Math.abs(event.amount) + ' ' + event.stat
    case 'phase': return event.phase + ' · Jogador ' + (event.owner + 1)
    case 'effect': return event.label
    case 'draw': return 'Jogador ' + (event.owner + 1) + ' recebeu uma carta'
    case 'summon': return (event.returned ? 'Ressurreição · ' : 'Invocação · ') + definition(event.card.definitionId).name
    case 'remove': return definition(event.card.definitionId).name + ' · ' + movements[event.reason]
    case 'attack': return event.comparison ? comparisonLabels[event.comparison] : ''
    case 'convergence': return ''
  }
}

function renderCue(cue: Cue, index: number, before: Anchors, after: Anchors, reduced: boolean, indicators: boolean, particles: boolean, stack: Map<string, number>) {
  const { event } = cue
  const get = (key: string) => after.get(key) ?? before.get(key)
  let anchor = 'phase'
  let from: DOMRect | undefined
  let to: DOMRect | undefined
  let tint = '#d7adff'
  let symbol = '✦'
  let content
  let caption = label(event)
  let variant: string = event.kind
  switch (event.kind) {
    case 'draw':
      anchor = playerAnchor('hand', event.owner)
      from = before.get(playerAnchor('deck', event.owner))
      to = after.get(anchor)
      if (!to) return null
      if (!reduced) content = <CardBack/>
      caption = ''
      break
    case 'attack':
      anchor = fieldAnchor(event.from)
      from = before.get('card-' + anchor) ?? before.get(anchor)
      to = typeof event.to === 'number' ? get(playerAnchor('core', event.to)) : get(fieldAnchor(event.to))
      if (!reduced) content = <CardFace info={cardInformation(definition(event.card.definitionId))} variant="field"/>
      if (!indicators) caption = ''
      variant = event.survives ? 'attack' : 'attack-lost'
      break
    case 'summon': {
      anchor = fieldAnchor(event.position)
      const card = creatureDefinition(event.card.definitionId)
      const [color, particle] = factionStyle[card.convergence ? 'Convergence' : card.faction]
      tint = color
      symbol = particle
      variant = card.convergence ? 'hybrid' : card.faction
      caption = event.returned ? 'RESSURREIÇÃO' : ''
      break
    }
    case 'remove':
      anchor = fieldAnchor(event.position)
      from = before.get('card-' + anchor) ?? before.get(anchor)
      to = get(playerAnchor(event.reason === 'void' ? 'void' : 'ruins', event.position.owner))
      caption = movements[event.reason]
      if (!reduced && from) content = <CardFace info={cardInformation(definition(event.card.definitionId))} variant="field"/>
      variant = event.reason
      break
    case 'hit':
      anchor = event.at
      from = event.from ? get(event.from) : undefined
      to = get(anchor)
      variant = event.mode
      tint = event.mode === 'return' ? '#f1adff' : '#ffab93'
      if (!indicators) caption = ''
      break
    case 'delta':
      anchor = event.at
      tint = event.amount > 0 ? '#a6ebc0' : '#ffc293'
      break
    case 'effect':
      anchor = event.at
      variant = event.category
      break
  }
  const rect = get(anchor)
  if (!rect) return null
  const path = !reduced && from && to ? { from, to } : { from: rect, to: rect }
  const origin = center(path.from)
  const target = center(path.to)
  const captionIndex = stack.get(anchor) ?? 0
  if (caption) stack.set(anchor, captionIndex + 1)
  const captionX = Math.max(112, Math.min(window.innerWidth - 112, center(rect).x))
  const row = captionIndex % 5
  const baseY = Math.max(17, Math.min(window.innerHeight - 131, rect.top))
  const captionY = Math.min(window.innerHeight - 16, baseY + row * 26)
  const width = event.kind === 'draw' ? 54 : (from?.width ?? rect.width)
  const height = event.kind === 'draw' ? 81 : (from?.height ?? rect.height)
  const style = {
    '--vx-x': origin.x + 'px', '--vx-y': origin.y + 'px',
    '--vx-dx': target.x - origin.x + 'px', '--vx-dy': target.y - origin.y + 'px',
    '--vx-width': width + 'px', '--vx-height': height + 'px', '--vx-color': tint,
    '--vx-delay': cue.delay + 'ms', '--vx-duration': cue.duration + 'ms',
  } as CSSProperties
  return <div key={index} className="vfx-cue" data-effect={variant} data-kind={event.kind} style={style}>
    <div className="vfx-object">{content ?? <i className="vfx-ring"/>}
      {particles && event.kind === 'summon' && Array.from({ length: 6 }, (_, i) => <b className="vfx-particle" style={{ '--vfx-angle': i * 60 + 'deg' } as CSSProperties} key={i}>{symbol}</b>)}
    </div>
    {caption && <span className="vfx-caption" style={{ left: captionX, top: captionY }}>{caption}</span>}
  </div>
}

function animateFieldCards(root: HTMLElement, cues: Cue[], reduced: boolean, animations: Animation[]): void {
  for (const { event, delay, duration } of cues) {
    if (event.kind !== 'summon' && (event.kind !== 'attack' || !event.survives || reduced)) continue
    const position = event.kind === 'summon' ? event.position : event.from
    const zone = root.querySelector<HTMLElement>('[data-duel-anchor="' + fieldAnchor(position) + '"]')
    if (zone?.dataset.fieldInstance !== event.card.id) continue
    const card = zone.querySelector('.field-card .vc-card')
    if (!card?.animate) continue
    const frames = event.kind === 'attack'
      ? [{ opacity: 1 }, { opacity: .35, offset: .22 }, { opacity: .35, offset: .72 }, { opacity: 1 }]
      : reduced ? [{ opacity: .75 }, { opacity: 1 }]
        : [{ opacity: .16, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }]
    animations.push(card.animate(frames, { delay, duration, easing: 'ease-out', fill: 'none' }))
  }
}

export function DuelAnimations({ batch, settings, root, onComplete, onCancel }: {
  batch: VisualBatch | null; settings: VisualSettings; root: RefObject<HTMLElement | null>; onComplete: (id: number) => void; onCancel: () => void
}) {
  const audio = useAudio()
  const [cinematic, setCinematic] = useState<{ id: number; plan: CinematicPlan; destination: DOMRect; arena: HTMLElement; settings: VisualSettings } | null>(null)
  const started = useRef<{ id: number; settings: VisualSettings; plan: CinematicPlan } | null>(null)
  const [finished, setFinished] = useState(0)
  const finishCinematic = useCallback(() => { if (batch) setFinished(batch.id) }, [batch])
  const [presentation, setPresentation] = useState<{ id: number; cues: Cue[]; after: Anchors; reduced: boolean } | null>(null)
  const duel = settings.duel ?? DEFAULT_DUEL_SETTINGS
  useLayoutEffect(() => {
    if (!batch) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const finish = () => onComplete(batch.id)
    if (document.hidden || !duel.enabled || !root.current) { finish(); return }
    let timer: ReturnType<typeof setTimeout>
    let frame: number
    const fieldAnimations: Animation[] = []
    try {
      const reduced = reducedMotion(settings, motion.matches)
      const plan = planCinematic(batch.events, settings, duel, reduced)
      const after = measureArena(root.current)
      const destination = plan && (after.get('card-' + fieldAnchor(plan.event.position)) ?? after.get(fieldAnchor(plan.event.position)))
      const prior = started.current?.id === batch.id ? started.current : null
      const interrupted = prior && prior.settings !== settings
      if (plan && destination && finished !== batch.id && !interrupted) {
        const arena = root.current
        frame = requestAnimationFrame(() => {
          started.current = { id: batch.id, settings, plan }
          setCinematic({ id: batch.id, plan, destination, arena, settings })
        })
      } else {
        const consumed = interrupted ? prior.plan : finished === batch.id ? plan : undefined
        const events = consumed ? afterCinematic(batch.events, consumed.event) : batch.events
        const cues = planDuelAnimation(events, duel, reduced)
        if (!cues.length) {
          frame = requestAnimationFrame(() => {
            try { audio?.schedule(combatSignals(events, cues, batch.action, batch.startingTurn)) }
            finally { finish() }
          })
        } else {
        const next = { id: batch.id, cues, reduced, after }
        frame = requestAnimationFrame(() => {
          try {
            if (root.current) animateFieldCards(root.current, cues, reduced, fieldAnimations)
            audio?.schedule(combatSignals(events, cues, batch.action, batch.startingTurn))
            setPresentation(next)
            timer = setTimeout(finish, Math.max(...cues.map(cue => cue.delay + cue.duration)) + 70)
          } catch {
            finish()
          }
        })
        }
      }
    } catch {
      finish()
      return
    }
    const cancel = () => { audio?.clear(); onCancel() }
    const visibility = () => { if (document.hidden) cancel() }
    window.addEventListener('resize', cancel)
    window.addEventListener('scroll', cancel, true)
    motion.addEventListener('change', cancel)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      for (const animation of fieldAnimations) animation.cancel()
      window.removeEventListener('resize', cancel)
      window.removeEventListener('scroll', cancel, true)
      motion.removeEventListener('change', cancel)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [audio, batch, duel, finished, onComplete, onCancel, root, settings])
  const active = batch && presentation?.id === batch.id ? presentation : null
  const stack = new Map<string, number>()
  return <>
    {batch && cinematic?.id === batch.id && cinematic.settings === settings && finished !== batch.id && <ConvergenceCinematic key={batch.id} plan={cinematic.plan}
      before={batch.before} destination={cinematic.destination} arena={cinematic.arena} onFinish={finishCinematic}/>}
    <span role="status" aria-live="polite" className="vfx-announcement">{batch?.events.map(label).filter(Boolean).join('. ')}</span>
    {active && batch && <div className="vfx-layer" data-motion={active.reduced ? 'reduced' : 'full'} data-intensity={duel.intensity} aria-hidden="true">
      {active.cues.map((cue, i) => renderCue(cue, i, batch.before, active.after, active.reduced, duel.indicators, !active.reduced && duel.particles && duel.intensity !== 'low', stack))}
    </div>}
  </>
}
