import { factionLabel } from '../../cards/factions'
import { useEffect, useRef } from 'react'
import type { CardInformation } from './cardInformation'
import { CardFace } from './Card'
import { FactionAffinity } from './AffinityInfo'

export function CardInspector({ info, onClose }: { info: CardInformation; onClose: () => void }) {
  const dialog = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    closeRef.current?.focus()
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
      } else if (event.key === 'Tab') {
        const focusable = [...(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex="0"]') ?? [])]
        if (!focusable.length) return
        if (event.shiftKey && document.activeElement === focusable[0]) {
          event.preventDefault(); focusable.at(-1)?.focus()
        } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
          event.preventDefault(); focusable[0].focus()
        }
      }
    }
    document.addEventListener('keydown', keydown)
    return () => {
      document.removeEventListener('keydown', keydown)
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [onClose])
  const { definition, stats, dynamic } = info
  return <div className="vc-inspector-overlay" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialog} className="vc-inspector-dialog" role="dialog" aria-modal="true" aria-labelledby="vc-inspector-title" data-faction={definition.faction}>
      <div className="vc-inspector-header"><div><small>{definition.convergence ? 'Alpha 002 · ' + definition.rarity : 'Alpha 001'} · {factionLabel(definition)}</small><h2 id="vc-inspector-title">Inspeção de carta</h2></div><button ref={closeRef} type="button" onClick={onClose} aria-label="Fechar inspeção">Fechar ✕</button></div>
      <div className="vc-inspector-content">
        <CardFace info={info} variant="detail"/>
        <section className="vc-inspector-info">
          <p className="vc-inspector-kicker">Carta {definition.id.toUpperCase()}</p><h3>{definition.name}</h3>
          <FactionAffinity info={info}/>
          <h4>Regras atuais · Core Engine</h4><strong>{info.abilityName}</strong><p>{info.description}</p><ul>{info.conditions.map(condition => <li key={condition}>{condition}</li>)}{info.additionalCosts.map(cost => <li key={cost}>Custo adicional: {cost}</li>)}<li>{info.limit}</li></ul><h4>Informações da carta</h4>
          <dl>{definition.convergence ? <><div><dt>Tipo</dt><dd>Criatura de Convergência</dd></div><div><dt>Raridade</dt><dd>{definition.rarity}</dd></div><div><dt>Invocação</dt><dd>Fusão Dimensional</dd></div><div><dt>Custo original mínimo dos materiais</dt><dd>{definition.convergence.minOriginalCost}</dd></div><div><dt>Receita</dt><dd>{definition.convergence.factions.join(' + ')}</dd></div><div><dt>Pagamento</dt><dd>{definition.convergence.essence} Essências + {definition.convergence.resonance} Ressonâncias</dd></div></> : <><div><dt>Essência original</dt><dd>{info.originalCost}</dd></div><div><dt>Custo atual</dt><dd>{info.cost}</dd></div></>}
            {stats && <><div><dt>Ataque original / atual</dt><dd>{stats.originalAttack} / {stats.currentAttack}</dd></div><div><dt>Resistência original</dt><dd>{stats.originalResistance}</dd></div><div><dt>Resistência atual / máxima</dt><dd>{stats.resistance} / {stats.maxResistance}</dd></div></>}
          </dl>
          {dynamic && <><h4>Estado em campo</h4><dl><div><dt>Escudo</dt><dd>{dynamic.shield}</dd></div><div><dt>Bloqueio</dt><dd>{dynamic.blocked ? 'Sim' : 'Não'}</dd></div></dl><p>{dynamic.attackStatus}</p><p>{dynamic.abilityStatus}</p>
            {dynamic.modifiers.length > 0 && <><h4>Modificadores</h4><ul>{dynamic.modifiers.map((modifier, index) => <li key={index}>{modifier}</li>)}</ul></>}
          </>}
          <p className="vc-inspector-footer">ESC ou clique fora para fechar</p>
        </section>
      </div>
    </section>
  </div>
}


