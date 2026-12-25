import { factionLabel } from '../../cards/factions'
import { useEffect, useRef } from 'react'
import { AFFINITY_BONUS_PERCENT, FACTION_ADVANTAGES } from '../../engine/rules/affinity'
import type { CombatPreview } from '../../engine/combat/preview'
import { factionIdentity, relationLabel, type CardInformation } from './cardInformation'
import type { Faction } from '../../types/game'

export function FactionAffinity({ info }: { info: CardInformation }) {
  return <div className="vc-affinity-profile">
    <strong>Afinidade · {factionLabel(info.definition)}</strong>
    <span>Vantagem sobre {info.affinity.advantageOver}</span>
    <span>Vulnerável a {info.affinity.vulnerableTo}</span>
  </div>
}

export function CombatEstimate({ preview }: { preview: CombatPreview }) {
  return <div className="vc-combat-estimate" data-relation={preview.relation}>
    <strong>{relationLabel[preview.relation]}{preview.percent > 0 ? ' +' + preview.percent + '%' : ''}</strong>
    {preview.relation === 'advantage' && preview.vulnerable && <span>Vulnerabilidade simultânea · sem penalidade</span>}
    <span>ATQ {preview.attack} · bônus +{preview.bonus}</span>
    <span>Dano {preview.damage} · proteção {preview.protection} · escudo {preview.shield}</span>
    <span>Dano efetivo estimado {preview.effectiveDamage}</span>
    <span>RES {preview.resistance} → {preview.remainingResistance}</span>
    <span>{preview.destroyed ? 'Destruição estimada' : 'Sobrevivência estimada'}</span>
    {preview.counterDamage > 0 && <>
      <span>Dano de retorno {preview.counterDamage} · efetivo {preview.attackerEffectiveDamage} · escudo {preview.attackerShield}</span>
      <span>RES do atacante {preview.attackerResistance} → {preview.attackerRemainingResistance}</span>
      <span>{preview.attackerDestroyed ? 'Destruição do atacante estimada' : 'Sobrevivência do atacante estimada'}</span>
    </>}
    <small>Efeitos ocultos podem alterar o resultado.</small>
  </div>
}

export function AffinityGuide({ onClose }: { onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    closeButton.current?.focus()
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  return <div className="vc-inspector-overlay" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="affinity-guide" role="dialog" aria-modal="true" aria-label="Guia de afinidades" onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose() }
      if (event.key === 'Tab') event.preventDefault()
    }}>
      <div className="zone-heading"><h2>Guia de afinidades</h2><button ref={closeButton} onClick={onClose}>Fechar ✕</button></div>
      <p>Ataques entre criaturas com vantagem de facção recebem +{AFFINITY_BONUS_PERCENT}% de dano.</p>
      <ul>{(Object.entries(FACTION_ADVANTAGES) as [Faction, Faction][]).map(([faction, target]) =>
        <li key={faction}><span data-faction={faction}>{factionIdentity[faction].icon} {faction}</span><span aria-label="tem vantagem sobre">→</span><span data-faction={target}>{factionIdentity[target].icon} {target}</span></li>)}</ul>
      <p>Demais relações causam dano normal. O bônus considera o ATQ atual, antes de reduções e escudos. Se o defensor tiver ATQ atual maior, a diferença causa dano de retorno ao atacante; se os ATQs forem iguais, o defensor sobrevivente causa retorno igual ao próprio ATQ. Escudos absorvem esse dano. Ataques diretos e efeitos independentes seguem suas regras próprias.</p>
    </section>
  </div>
}
