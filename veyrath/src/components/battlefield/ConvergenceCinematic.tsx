import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useAudio, onceCommitted } from '../../audio/session'
import { stageSignals } from '../../audio/events'
import { creatureDefinition } from '../../cards/alpha'
import { officialArtByCard, officialConvergenceFrame } from '../../cards/artwork'
import { fieldAnchor } from '../../engine/events'
import type { Anchors } from '../../visual/arenaGeometry'
import type { CinematicPlan, CinematicProfile } from '../../visual/cinematics'
import './convergenceCinematic.css'

const patterns: Record<CinematicProfile['geometry'], string> = {
  roots: 'M0 135Q60 122 100 63T245 18M40 120l18-36 28-16M101 65l-9-35M118 59l38 17M245 18Q177 64 162 126T0 220M162 126l49 12M143 152l-5 35',
  circuit: 'M4 96h52l36-30h78l35-34h50M0 166h54l34-30h73l38-34h57M48 56h32l26-24h44M100 214h58l40-36h58M56 96v70m105-30v-70',
  bloom: 'M128 128C15 111 46 20 128 128C73 25 165 4 128 128C220 28 252 105 128 128C252 154 220 228 128 128C165 250 73 230 128 128C47 232 10 151 128 128Z',
  spiral: 'M128 128c-12-20 30-39 53-18 36 33-4 90-61 76C41 168 35 70 93 43c70-33 144 18 145 78M128 128c12 20-30 39-53 18C39 113 79 56 136 70c79 18 85 116 27 143C93 246 19 195 18 135',
  machine: 'M20 128l46-70h124l46 70-46 70H66ZM54 128l34-45h80l34 45-34 45H88ZM128 16v35m0 154v35M8 128h40m160 0h40M65 59l-18-28m145 166 18 28',
  eclipse: 'M171 24a112 112 0 1 0 0 208 96 96 0 0 1 0-208ZM95 24a112 112 0 1 1 0 208 96 96 0 0 0 0-208Z',
  ritual: 'M128 20l105 180H23ZM128 236 23 56h210ZM128 69l54 59-54 59-54-59ZM17 128h37m148 0h37',
  astral: 'M128 15 91 91l-76 37 76 37 37 76 37-76 76-37-76-37ZM54 54l74 28 74-28-28 74 28 74-74-28-74 28 28-74Z',
  lattice: 'M128 10l94 59v118l-94 59-94-59V69ZM128 49l63 40v78l-63 40-63-40V89ZM34 69l157 98M222 69 65 167m63-157v236M34 187l157-98m31 98L65 89',
  resonance: 'M18 128a110 110 0 1 0 220 0 110 110 0 1 0-220 0M45 128a83 83 0 1 0 166 0 83 83 0 1 0-166 0M74 128a54 54 0 1 0 108 0 54 54 0 1 0-108 0M128 6v244M6 128h244',
}
const titles = { materials: 'Ativação dos materiais', fracture: 'Fratura dimensional', reveal: 'Revelação', materialize: 'Materialização' }
const midpoint = (rect: DOMRect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })

function Portrait({ id, name }: { id: string; name: string }) {
  const [failed, setFailed] = useState(false)
  const art = officialArtByCard[id]
  return art && !failed ? <img className="cin-art" src={art} alt={name} draggable={false} onError={() => setFailed(true)}/>
    : <div className="cin-art cin-fallback" role="img" aria-label={name + ' · arte indisponível'}>◇</div>
}

export function ConvergenceCinematic({ plan, before, destination, arena, onFinish }: {
  plan: CinematicPlan; before: Anchors; destination: DOMRect; arena: HTMLElement; onFinish: () => void
}) {
  const [index, setIndex] = useState(0)
  const audio = useAudio()
  useLayoutEffect(() => {
    const release = audio?.begin('cinematic', [], true)
    audio?.preload(plan.stages.flatMap((_, i) => stageSignals(plan, i).map(s => s.id)))
    return release
  }, [audio, plan])
  useEffect(() => onceCommitted(() => audio?.begin('stage', stageSignals(plan, index))), [audio, plan, index])
  const skip = useRef<HTMLButtonElement>(null)
  const { event, profile } = plan
  const card = creatureDefinition(event.card.definitionId)
  const { stage, duration } = plan.stages[index]
  const viewport = { x: window.innerWidth / 2, y: window.innerHeight * .48 }
  const final = midpoint(destination)
  useLayoutEffect(() => {
    const previous = document.activeElement
    const zone = arena.querySelector<HTMLElement>('[data-duel-anchor="' + fieldAnchor(event.position) + '"]')
    const result = zone?.dataset.fieldInstance === event.card.id ? zone.querySelector<HTMLElement>('.field-card') : null
    if (result) result.dataset.cinematicPending = 'true'
    skip.current?.focus({ preventScroll: true })
    const button = skip.current
    const onKey = (key: KeyboardEvent) => {
      if (key.key === 'Escape' && !key.defaultPrevented && !arena.querySelector('[aria-modal="true"]')) {
        key.preventDefault()
        onFinish()
      }
    }
    document.addEventListener('keydown', onKey)
    const timers = plan.stages.slice(1).map(({ start }, i) => window.setTimeout(() => setIndex(i + 1), start))
    timers.push(window.setTimeout(onFinish, plan.duration))
    return () => {
      timers.forEach(timer => window.clearTimeout(timer))
      document.removeEventListener('keydown', onKey)
      if (result) delete result.dataset.cinematicPending
      if (arena.isConnected && (document.activeElement === button || document.activeElement === document.body) && !arena.querySelector('[aria-modal="true"]')) {
        const fallback = arena.querySelector<HTMLElement>('.field.active .convergence-button:not([disabled]), .bf-advance:not([disabled])')
        if (previous instanceof HTMLElement && previous !== document.body && previous.isConnected) previous.focus({ preventScroll: true })
        else fallback?.focus({ preventScroll: true })
      }
    }
  }, [arena, event, plan, onFinish])

  const style = {
    '--cin-a': profile.color[0], '--cin-b': profile.color[1], '--cin-intensity': plan.intensity,
    '--cin-stage': duration + 'ms', '--cin-total': plan.duration + 'ms',
    '--cin-final-x': final.x - viewport.x + 'px', '--cin-final-y': final.y - viewport.y + 'px',
    '--cin-final-scale': Math.min(.75, destination.height / Math.min(window.innerHeight * .49, 430)),
  } as CSSProperties
  return <section className="cin-layer" aria-label="Cinematográfica de Convergência" data-profile={card.id} data-stage={stage}
    data-motion={plan.reduced ? 'reduced' : 'full'} data-dissolve={profile.dissolve} data-reveal={profile.reveal} style={style}>
    <div className="cin-dim" aria-hidden="true"/>
    <div className="cin-progress" aria-hidden="true"><i/></div>
    <p className="cin-stage" role="status">{titles[stage]}</p>
    <button ref={skip} type="button" className="cin-skip" onClick={onFinish}>Pular cinematográfica <kbd>Esc</kbd></button>
    <svg className="cin-geometry" viewBox="0 0 256 256" aria-hidden="true">
      <circle cx="128" cy="128" r="120" pathLength="100" className="cin-outer"/>
      <circle cx="128" cy="128" r="94" pathLength="100" className="cin-inner"/>
      <path d={patterns[profile.geometry]} className="cin-pattern"/>
      <path d="M133 14l-19 61 16 24-22 40 24 5-13 38 9 58m2-141 38-14 20-29m-80 83-32 15-16 43" className="cin-rift"/>
    </svg>
    {Array.from({length:plan.particles}, (_, i) => <i key={i} aria-hidden="true" className="cin-particle" style={{
      '--cin-angle': i * 360 / plan.particles + 'deg', '--cin-index': i % 5, '--cin-particle-color': profile.color[i % 2],
    } as CSSProperties}>{profile.particles[i % 2]}</i>)}
    {(stage === 'materials' || stage === 'fracture') && event.materials.map((material, i) => {
      const base = creatureDefinition(material.card.definitionId)
      const key = fieldAnchor(material.position)
      const rect = before.get('card-' + key) ?? before.get(key)
      const start = rect ? midpoint(rect) : { x: viewport.x + (i ? 1 : -1) * 140, y: viewport.y }
      const side = i ? 1 : -1
      return <figure className="cin-material" key={material.card.id} style={{
        '--cin-from-x': start.x - viewport.x + 'px', '--cin-from-y': start.y - viewport.y + 'px',
        '--cin-side': side, '--cin-tint': profile.color[profile.factions.indexOf(base.faction) === 1 ? 1 : 0],
      } as CSSProperties}>
        <Portrait id={base.id} name={base.name}/><figcaption>{base.faction}</figcaption>
      </figure>
    })}
    {(stage === 'reveal' || stage === 'materialize') && <div className="cin-result">
      <div className="cin-card">
        {officialConvergenceFrame && <img className="cin-frame" src={officialConvergenceFrame} alt="" onError={e => { e.currentTarget.hidden = true }}/>}
        <Portrait id={card.id} name={card.name}/>
      </div>
      <div className="cin-info"><small>CONVERGÊNCIA</small><h2>{card.name}</h2><p>{profile.factions.join(' + ')}</p>
        <p className="cin-stats"><span>ATQ <b>{event.attack}</b></span><span>RES <b>{event.resistance}</b></span></p>
      </div>
    </div>}
    {stage === 'materialize' && <i className="cin-impact" aria-hidden="true"/>}
  </section>
}
