import { comparisonLabels } from '../../engine/combat/damage'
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
    <strong>Prévia de combate · estimativa</strong>
    <strong>{relationLabel[preview.relation]}{preview.percent > 0 ? ' +' + preview.percent + '%' : ''}</strong>
    {preview.relation === 'advantage' && preview.vulnerable && <span>Vulnerabilidade simultânea · sem penalidade</span>}
    <strong>{comparisonLabels[preview.comparison]} · ATQ {preview.attackerAttack} × {preview.defenderAttack}</strong>
    <span className="vc-combat-explanation">{preview.comparison === 'attackerSuperior'
      ? 'Seu ATQ é maior: a atacante não recebe Dano de Retorno.'
      : preview.comparison === 'attackerInferior'
        ? `Seu ATQ é menor: a atacante pode receber ${preview.returnDamage} de Dano de Retorno e ficar com ${preview.attackerRemainingResistance} de RES.`
        : 'ATQs iguais: cada criatura causa metade do próprio ATQ antes da afinidade e das proteções.'}</span>
    <span>Base {preview.offensiveBase.toLocaleString('pt-BR')} · bônus +{preview.bonus}</span>
    <span>Dano ofensivo {preview.damage} · proteção da defensora {preview.protection} · escudo {preview.shield}</span>
    <span>Dano de Retorno {preview.returnDamage} · escudo da atacante {preview.attackerShield}</span>
    <span>RES da defensora: {preview.resistance} → {preview.remainingResistance}</span>
    <span>RES da atacante: {preview.attackerResistance} → {preview.attackerRemainingResistance}</span>
    <strong>{preview.mutual ? 'Destruição mútua estimada' : preview.destroyed ? 'Destruição estimada da defensora'
      : preview.attackerDestroyed ? 'Destruição estimada da atacante' : 'Sobrevivência estimada de ambas'}</strong>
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
      <p>Compare o ATQ atual das criaturas com seus modificadores, antes da afinidade.</p>
      <ul>
        <li>Superioridade ofensiva: com ATQ maior, a atacante causa seu ATQ inteiro e recebe zero de retorno.</li>
        <li>Contra-ataque integral: com ATQ inferior, a atacante causa seu ATQ e recebe todo o ATQ da defensora, mesmo se ela for destruída.</li>
        <li>Choque de Forças: com ATQ igual, cada criatura causa metade do seu ATQ.</li>
      </ul>
      <p>O bônus de facção incide uma vez sobre a parte ofensiva. O jogo arredonda cada dano ao final. As proteções reduzem o golpe e cada escudo absorve o dano recebido. Ataques diretos e efeitos independentes seguem suas próprias regras.</p>
    </section>
  </div>
}
