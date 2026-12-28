import { comparisonLabels } from '../../engine/combat/damage'
import { factionLabel } from '../../cards/factions'
import type { CSSProperties } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CardHoverPreview } from './CardHoverPreview'
import { subscribeCardPreviewDismiss } from './cardPreviewDismiss'
import { placeHoverPreview, type PreviewPosition } from './hoverPlacement'
import { factionArtwork } from '../../cards/artwork'
import type { Faction } from '../../types/game'
import type { CardInformation } from './cardInformation'
import { factionIdentity, kindLabel, relationLabel } from './cardInformation'
import './cards.css'

export type CardVariant = 'hand' | 'field' | 'zone' | 'detail' | 'preview' | 'support'
interface FaceProps { info: CardInformation; variant?: CardVariant }

function Artwork({ sources, name, faction }: { sources: string[]; name: string; faction: Faction }) {
  const [index, setIndex] = useState(0)
  const src = sources[index]
  return <div className="vc-artwork" data-artwork={src ? 'image' : 'placeholder'}>
    {src ? <img src={src} alt={src === factionArtwork[faction] ? 'Ilustração provisória da facção ' + faction : 'Ilustração de ' + name} onError={() => setIndex(i => i + 1)} draggable={false} /> : <div className="vc-art-placeholder" aria-label={'Ilustração de referência da facção ' + faction}>◇</div>}
  </div>
}

function CombatBadge({ info }: { info: CardInformation }) {
  const preview = info.combat
  if (!preview) return null
  return <span className="vc-combat-badge" data-relation={preview.relation}>
    <span>{relationLabel[preview.relation]}</span>
    <span>{comparisonLabels[preview.comparison]}</span>
    <span>Golpe {preview.damage} · retorno {preview.returnDamage}</span>
    {preview.mutual && <span>Risco de destruição mútua</span>}
  </span>
}

function FallbackCardFace({ info, variant = 'hand' }: FaceProps) {
  const card = info.definition
  const faction = factionIdentity[card.faction]
  const type = card.kind === 'spell' && card.dimensional ? 'Magia dimensional' : kindLabel[card.kind]
  const stats = info.stats
  const full = variant === 'detail'
  const hybridStyle = card.convergence ? { '--hybrid-first': factionIdentity[card.factions[0]].color, '--hybrid-second': factionIdentity[card.factions[1]].color } as CSSProperties : undefined
  return <article style={hybridStyle} data-hybrid={card.convergence ? 'true' : undefined} className={'vc-card vc-' + variant + ' vc-kind-' + card.kind} data-card-id={card.id} data-faction={card.faction} data-kind={card.kind} aria-label={card.name}>
    <div className="vc-frame" aria-hidden="true"><i/><i/><i/><i/></div>
    {info.frame && <img className="vc-optional-frame" src={info.frame} alt="" aria-hidden="true" onError={event => { event.currentTarget.hidden = true }}/>}
    <header className="vc-card-header">
      <div className="vc-type"><span className="vc-faction-icon" aria-hidden="true">{faction.icon}</span><span>{factionLabel(card)} · {card.convergence ? "Épica · Fusão" : type}</span></div>
      {card.convergence ? <span className="vc-hybrid-cost" aria-label={card.convergence.essence + ' Essências e ' + card.convergence.resonance + ' Ressonâncias'}>{card.convergence.essence} E · {card.convergence.resonance} R</span> : <span className={'vc-cost' + (info.cost !== info.originalCost ? ' vc-cost-modified' : '')} aria-label={'Essência ' + info.cost + (info.cost !== info.originalCost ? ', original ' + info.originalCost : '')}>{info.cost}</span>}
      <strong className="vc-name">{card.name}</strong>
    </header>
    {card.convergence && !info.artwork.length ? <div className="vc-artwork vc-hybrid-art" data-artwork="provisional" data-artwork-ref={card.provisionalArtwork} aria-label={'Arte dimensional provisória de ' + card.name}>
      <div className="vc-hybrid-orbit"><span>{factionIdentity[card.factions[0]].icon}</span><i>✧</i><span>{factionIdentity[card.factions[1]].icon}</span></div><small>CONVERGÊNCIA</small>
    </div> : <Artwork key={card.id + ':' + info.artwork.join('|')} sources={info.artwork} name={card.name} faction={card.faction}/>}
    <div className="vc-effect">
      {variant === 'field' && card.convergence && info.combat ? <CombatBadge info={info}/> : <><strong className="vc-ability">{info.abilityName}</strong><p className="vc-description">{info.description}</p></>}
      {full && <ul className="vc-conditions">{info.conditions.map(condition => <li key={condition}>{condition}</li>)}{info.additionalCosts.map(cost => <li key={cost}>Custo adicional: {cost}</li>)}<li>{info.limit}</li></ul>}
    </div>
    {variant === 'field' && !card.convergence && <CombatBadge info={info}/>}
    {info.dynamic && <div className="vc-state" aria-label="Estado atual da criatura">
      {info.dynamic.blocked && <span className="vc-blocked">Bloqueada</span>}
      {info.dynamic.shield > 0 && <span className="vc-shield">ESC {info.dynamic.shield}</span>}
      {stats && stats.currentAttack !== stats.originalAttack && <span className={stats.currentAttack > stats.originalAttack ? 'vc-positive' : 'vc-negative'}>{stats.currentAttack > stats.originalAttack ? '+' : ''}{stats.currentAttack - stats.originalAttack} ATQ</span>}
      <span title={info.dynamic.attackStatus + ' · ' + info.dynamic.abilityStatus}>{info.dynamic.attackStatus === 'Ataque utilizado' ? 'ATQ usado' : info.dynamic.attackStatus === 'Invocada neste turno' ? 'Nova' : info.dynamic.abilityStatus === 'Habilidade manual disponível' ? 'Habilidade disponível' : info.dynamic.abilityStatus === 'Limite de ativação atingido' ? 'Habilidade usada' : 'Em campo'}</span>
    </div>}
    {stats ? <footer className="vc-stats">
      <span className="vc-attack"><small>ATQ</small><b>{stats.currentAttack}</b>{stats.currentAttack !== stats.originalAttack && <small className="vc-original">{stats.originalAttack}</small>}</span>
      <span className="vc-resistance"><small>RES</small><b>{stats.resistance}</b>{stats.resistance !== stats.maxResistance && <small className="vc-original">/{stats.maxResistance}</small>}</span>
    </footer> : <footer className="vc-kind-footer"><span aria-hidden="true">{card.kind === 'spell' ? '✧' : '▨'}</span>{type}</footer>}
  </article>
}

function FullArtFace({ info, variant, onError }: FaceProps & { onError: () => void }) {
  const card = info.definition
  const stats = info.stats
  const dynamic = info.dynamic
  const changedCost = info.cost !== info.originalCost
  const type = card.kind === 'spell' && card.dimensional ? 'Magia dimensional' : kindLabel[card.kind]
  return <article className={'vc-card vc-full-art vc-' + variant + ' vc-kind-' + card.kind} data-card-id={card.id} data-convergence={card.convergence ? "true" : undefined} data-faction={card.faction} data-kind={card.kind} aria-label={card.name}>
    <div className="vc-full-art-window"><img className="vc-official-image" src={info.fullArt} alt={'Arte oficial de ' + card.name} draggable={false} onError={onError}/></div>
    <span className="vc-sr-only">{card.name} · {card.convergence ? "Criatura de Convergência · " + card.rarity + " · " + card.convergence.modality + " Dimensional" : type} · {factionLabel(card)}</span>
    {changedCost && variant !== 'detail' ? <div className="vc-cost-adjustment"><span className="vc-cost vc-live-cost" aria-label={'Essência ' + info.cost + ', original ' + info.originalCost}>{info.cost}</span><span>Essência atual</span></div>
      : <span className="vc-cost vc-sr-only" aria-label={card.convergence ? card.convergence.essence + ' Essências e ' + card.convergence.resonance + ' Ressonâncias' : 'Essência ' + info.cost}>{info.cost}</span>}
    {variant === 'field' && stats && <div className="vc-live-panel" aria-label="Atributos atuais da engine">
      <CombatBadge info={info}/>
      <div className="vc-stats"><span className="vc-attack"><small>ATQ</small><b className={stats.currentAttack > stats.originalAttack ? 'vc-positive' : stats.currentAttack < stats.originalAttack ? 'vc-negative' : ''}>{stats.currentAttack}</b></span>
        <span className="vc-resistance"><small>RES</small><b>{stats.resistance}</b>{stats.resistance !== stats.maxResistance && <small className="vc-original">/{stats.maxResistance}</small>}</span></div>
      {dynamic && <div className="vc-state" aria-label="Estado atual da criatura">
        {dynamic.blocked && <span className="vc-blocked">Bloqueada</span>}
        {dynamic.shield > 0 && <span className="vc-shield">ESC {dynamic.shield}</span>}
        {stats.currentAttack !== stats.originalAttack && <span title={'ATQ original: ' + stats.originalAttack} className={stats.currentAttack > stats.originalAttack ? 'vc-positive' : 'vc-negative'}>{stats.currentAttack > stats.originalAttack ? '+' : ''}{stats.currentAttack - stats.originalAttack} ATQ</span>}
        <span title={dynamic.attackStatus + ' · ' + dynamic.abilityStatus}>{dynamic.attackStatus === 'Ataque utilizado' ? 'ATQ usado' : dynamic.attackStatus === 'Invocada neste turno' ? 'Nova' : dynamic.abilityStatus === 'Habilidade manual disponível' ? 'Habilidade disponível' : dynamic.abilityStatus === 'Limite de ativação atingido' ? 'Habilidade usada' : 'Em campo'}</span>
      </div>}
    </div>}
  </article>
}

export function CardFace({ info, variant = 'hand' }: FaceProps) {
  const [failedArt, setFailedArt] = useState<string>()
  return info.fullArt && failedArt !== info.fullArt
    ? <FullArtFace info={info} variant={variant} onError={() => { console.warn("Veyrath: falha ao carregar arte oficial", info.definition.id, info.fullArt); setFailedArt(info.fullArt) }}/>
    : <FallbackCardFace info={info} variant={variant}/>
}


interface ControlProps extends FaceProps {
  onInspect: () => void
  onActivate?: () => void
  onPreview?: () => void
  disabled?: boolean
  className?: string
  actionLabel?: string
}
export function CardControl({ info, variant, onInspect, onActivate, onPreview, disabled, className = '', actionLabel }: ControlProps) {
  const available = !!onActivate && !disabled
  const [hover, setHover] = useState<PreviewPosition | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const releaseDismiss = useRef<(() => void) | null>(null)
  const hidePreview = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
    releaseDismiss.current?.()
    releaseDismiss.current = null
    setHover(null)
  }, [])
  useEffect(() => {
    return () => {
      if (timer.current !== null) clearTimeout(timer.current)
      timer.current = null
      releaseDismiss.current?.()
      releaseDismiss.current = null
    }
  }, [])
  return <div className={'vc-control ' + className}
    onPointerEnter={event => {
      if (event.pointerType !== 'mouse') return
      const anchor = event.currentTarget.getBoundingClientRect()
      hidePreview()
      releaseDismiss.current = subscribeCardPreviewDismiss(hidePreview)
      timer.current = setTimeout(() => {
        timer.current = null
        setHover(placeHoverPreview(anchor, { width: innerWidth, height: innerHeight }))
      }, 280)
    }}
    onPointerLeave={hidePreview} onPointerDown={hidePreview}
    onContextMenu={event => { event.preventDefault(); event.stopPropagation(); hidePreview(); onInspect() }}>
    <CardFace info={info} variant={variant}/>
    <button type="button" className="vc-action" aria-disabled={!available} aria-label={actionLabel ? actionLabel + ': ' + info.definition.name : info.definition.name}
      onClick={event => { hidePreview(); if (event.button === 0 && available) onActivate() }} onMouseEnter={onPreview} onFocus={onPreview}/>
    <button type="button" className="vc-inspect" aria-label={'Inspecionar ' + info.definition.name} title="Inspecionar carta (botão direito)" onClick={event => { event.stopPropagation(); hidePreview(); onInspect() }}>⌕</button>
    {hover && <CardHoverPreview info={info} position={hover}><CardFace info={info} variant="detail"/></CardHoverPreview>}
  </div>
}

export function CardBack({ onInspect, className = '' }: { onInspect?: () => void; className?: string }) {
  return <div className={'vc-back-control ' + className} onContextMenu={event => { if (onInspect) { event.preventDefault(); onInspect() } }}>
    <div className="vc-back" aria-label="Carta oculta" role="img">
      <div className="vc-back-ring"><div className="vc-fracture" aria-hidden="true">{[0, 1, 2, 3, 4].map(shard => <i key={shard}/>)}</div></div>
    </div>
    {onInspect && <button type="button" className="vc-inspect vc-back-inspect" aria-label="Inspecionar sua carta oculta" title="Inspecionar sua carta" onClick={onInspect}>⌕</button>}
  </div>
}





