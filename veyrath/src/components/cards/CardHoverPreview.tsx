import { factionLabel } from '../../cards/factions'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import type { CardInformation } from './cardInformation'
import { CombatEstimate, FactionAffinity } from './AffinityInfo'
import type { PreviewPosition } from './hoverPlacement'

export function CardHoverPreview({ info, position, children }: { info: CardInformation; position: PreviewPosition; children: ReactNode }) {
  return createPortal(<div className="vc-hover-preview" style={position} role="tooltip" aria-label={'Prévia de ' + info.definition.name} data-faction={info.definition.faction}>
    <div className="vc-hover-art">{children}</div>
    <div className="vc-hover-info">
      <strong>{info.definition.name}</strong>
      <small>{info.definition.convergence && (info.definition.id.toUpperCase() + " · Criatura de Convergência · ")}{factionLabel(info.definition)} · {info.definition.convergence ? info.definition.rarity + ' · ' + info.definition.convergence.modality + ' · ' + info.definition.convergence.essence + ' E + ' + info.definition.convergence.resonance + ' R' : 'Essência ' + info.cost + (info.cost !== info.originalCost ? ' (original ' + info.originalCost + ')' : '')}</small>
      {info.stats && <p className="vc-hover-stats">ATQ {info.stats.currentAttack} · RES {info.stats.resistance}/{info.stats.maxResistance}</p>}
      {info.combat && <CombatEstimate preview={info.combat}/>}
      <FactionAffinity info={info}/>
      <h4>{info.abilityName}</h4><p>{info.description}</p>
      {info.conditions.map(condition => <small key={condition}>{condition}</small>)}
      {info.additionalCosts.map(cost => <small key={cost}>Custo: {cost}</small>)}
      <small>{info.limit}</small>
      {info.dynamic && <div className="vc-hover-status"><p>{info.dynamic.attackStatus} · {info.dynamic.abilityStatus}</p>{info.dynamic.shield > 0 && <p>Escudo {info.dynamic.shield}</p>}{info.dynamic.modifiers.map((modifier,i) => <small key={i}>{modifier}</small>)}</div>}
      <small className="vc-hover-hint">Botão direito para inspeção completa</small>
    </div>
  </div>, document.body)
}

