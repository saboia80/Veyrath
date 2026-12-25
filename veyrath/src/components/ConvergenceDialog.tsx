import { useAudio } from '../audio/session'
import { hybrids } from '../audio/registry'
import { useEffect, useRef, useState } from 'react'
import { creatureDefinition } from '../cards/alpha'
import { factionLabel } from '../cards/factions'
import type { CardDefinition, Command, GameState, HybridCreatureDefinition } from '../types/game'
import { convergenceAvailability, fusionError, fusionMaterials, fusionSlots } from '../engine/convergence/validation'
import { CardControl } from './cards/Card'
import { cardInformation } from './cards/cardInformation'
import { RULES } from '../engine/rules/config'

export function ConvergenceDialog({ game, onClose, onInspect, onConfirm }: {
  game: GameState
  onClose: () => void
  onInspect: (card: CardDefinition) => void
  onConfirm: (command: Extract<Command, { type: 'converge' }>) => void
}) {
  const audio = useAudio()
  const player = game.players[game.active]
  useEffect(() => {
    audio?.preload(['hybrid','fracture','reveal','materialize'])
  }, [audio])
  const [chosen, setChosen] = useState<string | null>(null)
  const [first, setFirst] = useState<string | null>(null)
  const [second, setSecond] = useState<string | null>(null)
  const [slot, setSlot] = useState<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    closeRef.current?.focus()
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  const instance = player.convergence.find(c => c.id === chosen)
  const definition = instance ? creatureDefinition(instance.definitionId) : undefined
  const card = definition?.convergence ? definition as HybridCreatureDefinition : undefined
  const availability = chosen ? convergenceAvailability(game, player.id, chosen) : undefined
  const slots = first && second ? fusionSlots(game, player.id, [first, second]) : []
  const destination = slot !== null && slots.includes(slot) ? slot : slots.length === 1 ? slots[0] : null
  const confirmationError = chosen && first && second && destination !== null ? fusionError(game, player.id, chosen, [first, second], destination) : 'Selecione os dois materiais e a posição.'
  function choose(id: string) {
    const key = player.convergence.find(entry => entry.id === id)?.definitionId
    if (key && Object.hasOwn(hybrids,key)) audio?.preload([key as keyof typeof hybrids])
    setChosen(id); setFirst(null); setSecond(null); setSlot(null)
  }
  return <div className="overlay fusion-overlay" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="zone-dialog fusion-dialog" ref={dialog} role="dialog" aria-modal="true" aria-label="Deck de Convergência" onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose() }
      if (event.key === 'Tab') {
        const buttons = [...(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? [])]
        if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1)?.focus() }
        if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0]?.focus() }
      }
    }}>
      <div className="zone-heading"><div><span className="eyebrow">ALPHA 002 · ECOS DA CONVERGÊNCIA</span><h2>Deck de Convergência · Jogador {player.id + 1}</h2></div><button ref={closeRef} onClick={onClose}>Cancelar / fechar ✕</button></div>
      <div className="fusion-resources"><span>{player.convergence.length}/{RULES.convergence} criaturas restantes</span><span>Essência disponível <b>{player.essence}/{player.capacity}</b></span><span>Ressonância disponível <b>{player.resonance}/{RULES.maxResonance}</b></span></div>
      <div className="fusion-content">
        <div className="fusion-catalog">
          {player.convergence.map(entry => {
            const hybrid = creatureDefinition(entry.definitionId)
            const status = convergenceAvailability(game, player.id, entry.id)
            return <div className="fusion-entry" key={entry.id} data-available={!status}>
              <CardControl info={cardInformation(hybrid)} variant="zone" className={'fusion-card ' + (chosen === entry.id ? 'selected' : '')} onActivate={() => choose(entry.id)} onInspect={() => onInspect(hybrid)} actionLabel="Selecionar receita"/>
              <small className="fusion-card-meta">{hybrid.convergence?.essence} E · {hybrid.convergence?.resonance} R · {hybrid.convergence && hybrid.rarity}</small>
              <small className="fusion-status">{status ?? 'Fusão disponível'}</small>
            </div>
          })}
          {!player.convergence.length && <p>Nenhuma criatura de Convergência restante.</p>}
        </div>
        <div className="fusion-selection">
          {card ? <>
            <h3>{card.name}</h3><p>{card.id.toUpperCase()} · Criatura de Convergência · {card.rarity}</p><p>{factionLabel(card)} · Fusão Dimensional</p>
            <p className="fusion-cost">{card.convergence.essence} Essências + {card.convergence.resonance} Ressonâncias</p>
            <p>ATQ {card.attack} · RES {card.resistance}</p>
            <p><strong>{card.ability.name}</strong> · {card.ability.description}</p>
            <p role="status" className={'fusion-status ' + (availability ? '' : 'available')}>{availability ?? 'Recursos e materiais disponíveis.'}</p>
            {([0, 1] as const).map(index => {
              const selected = index === 0 ? first : second
              const eligible = fusionMaterials(game, player.id, card, index)
              return <fieldset className="fusion-materials" key={index} disabled={!!availability || (index === 1 && !first)}>
                <legend>Material {index + 1} · {card.convergence.factions[index]} · custo original ≥ {card.convergence.minOriginalCost}</legend>
                {eligible.map(c => <button key={c.id} data-material={c.id} aria-pressed={selected === c.id} onClick={() => {
                  if (index === 0) { setFirst(c.id); setSecond(null) } else setSecond(c.id)
                  setSlot(null)
                }}>{creatureDefinition(c.definitionId).name} · RES {c.resistance}</button>)}
                {!eligible.length && <small>Nenhuma criatura elegível.</small>}
              </fieldset>
            })}
            <fieldset className="fusion-slots" disabled={!first || !second || !!availability}><legend>Posição de destino</legend>
              {slots.map(position => <button key={position} data-slot={position} aria-pressed={destination === position} onClick={() => setSlot(position)}>Espaço {position + 1}</button>)}
              {!slots.length && <small>Selecione os materiais.</small>}
            </fieldset>
            <button className="primary fusion-confirm" disabled={!!confirmationError} onClick={() => {
              if (chosen && first && second && destination !== null && !confirmationError) onConfirm({ type: 'converge', cardId: chosen, materials: [first, second], slot: destination })
            }}>Confirmar Fusão</button>
          </> : <p>Selecione uma criatura híbrida para consultar sua receita e os materiais elegíveis.</p>}
        </div>
      </div>
    </section>
  </div>
}
