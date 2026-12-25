import { useCallback, useEffect, useRef, useState } from 'react'
import { resultScene } from './audio/controller'
import { onceCommitted, useAudio } from './audio/session'
import { combatSignals } from './audio/events'
import type { CSSProperties } from 'react'
import { creatureDefinition, definition } from './cards/alpha'
import { createGame, execute } from './engine'
import { abilitiesBlocked, locateCreature } from './engine/effects/creatures'
import { abilityTargets, activeAbilityError } from './engine/effects/abilities'
import { factionLabel } from './cards/factions'
import { ConvergenceDialog } from './components/ConvergenceDialog'
import { ResonanceGuide } from './components/ResonanceGuide'
import { ArenaEnvironment, AuxiliaryZones, BattleHistory, CreatureZone, DimensionalZone, PhaseBar, PlayerStatus, SupportZone } from './components/battlefield/Battlefield'
import type { CardDefinition, Command, GameState, Player, PlayerId } from './types/game'
import { CardBack, CardControl } from './components/cards/Card'
import { previewCreatureAttack } from './engine/combat/preview'
import { AffinityGuide, CombatEstimate } from './components/cards/AffinityInfo'
import { CardInspector } from './components/cards/CardInspector'
import { cardDescription as description, cardInformation, kindLabel } from './components/cards/cardInformation'
import { DEFAULT_VISUAL_SETTINGS, type VisualSettings } from './visual/settings'
import { DuelAnimations } from './components/battlefield/DuelAnimations'
import { measureArena, type VisualBatch } from './visual/arenaGeometry'
import { AnimationQueue } from './visual/duelAnimation'
import './App.css'
import './components/battlefield/battlefield.css'

interface Inspection { card: CardDefinition; owner?: PlayerId; creatureId?: string; effective?: boolean }
function App({ initialGame, restartGame, onExit, visualSettings = DEFAULT_VISUAL_SETTINGS }: {
  initialGame?: GameState
  restartGame?: () => GameState
  onExit?: () => void
  visualSettings?: VisualSettings
} = {}) {
  const [game, setGame] = useState(() => initialGame ?? (restartGame ? restartGame() : createGame()))
  const audio = useAudio()
  const [initialScene] = useState(() => game.outcome ? resultScene(game.outcome) : 'battle' as const)
  useEffect(() => onceCommitted(() => {
    audio?.changeScene(initialScene)
    return () => audio?.changeScene('menu')
  }), [audio, initialScene])
  const arena = useRef<HTMLElement>(null)
  const queue = useRef(new AnimationQueue<VisualBatch>())
  const sequence = useRef(0)
  const [batch, setBatch] = useState<VisualBatch | null>(null)
  const activeBatch = useRef<number | null>(null)
  const playNextBatch = useCallback(() => {
    const next = queue.current.shift() ?? null
    activeBatch.current = next?.id ?? null
    setBatch(next)
  }, [])
  const completeBatch = useCallback((id: number) => {
    if (activeBatch.current === id) playNextBatch()
  }, [playNextBatch])
  const cancelBatches = useCallback(() => {
    queue.current.clear()
    activeBatch.current = null
    setBatch(null)
  }, [])
  const [selected, setSelected] = useState<string | null>(null)
  const [spell, setSpell] = useState<string | null>(null)
  const [manualAbility, setManualAbility] = useState<string | null>(null)
  const [zone, setZone] = useState<{ owner: PlayerId; kind: 'ruins' | 'void' } | null>(null)
  const [inspected, setInspected] = useState<CardDefinition | null>(null)
  const [inspectedCreature, setInspectedCreature] = useState<string | null>(null)
  const [detail, setDetail] = useState<Inspection | null>(null)
  const closeDetail = useCallback(() => setDetail(null), [])
  const [convergenceOpen, setConvergenceOpen] = useState(false)
  const [guide, setGuide] = useState(false)
  const [resonanceGuide, setResonanceGuide] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const active = game.players[game.active]
  const enemy = game.players[game.active === 0 ? 1 : 0]
  const pendingCard = game.pendingDraw ? definition(game.pendingDraw.definitionId) : null
  const selectedSpell = active.hand.find(c => c.id === spell)
  const spellDefinition = selectedSpell ? definition(selectedSpell.definitionId) : null
  const pendingAbility = game.pendingAbility
  const abilitySource = locateCreature(game, pendingAbility?.sourceId ?? manualAbility ?? undefined)
  const abilityDefinition = abilitySource ? creatureDefinition(abilitySource.creature.definitionId).ability : null
  const targets = abilitySource && abilityDefinition ? abilityTargets(game, abilitySource.player.id, abilityDefinition, abilitySource.creature.id) : []
  const locked = !!game.outcome || !!game.pendingDraw || !!game.pendingResolution || !!pendingAbility
  const attacker = !locked && game.phase === 'Combate' && game.turn > 1
    ? active.creatures.find(c => c?.id === selected && !c.attacked && c.summonedTurn !== game.turn) : undefined
  const dimension = game.dimension ? definition(game.dimension.definitionId) : null
  const inspectedEntry = locateCreature(game, inspectedCreature ?? undefined)
  const inspectedCombat = attacker && inspectedEntry?.player.id === enemy.id
    ? previewCreatureAttack(game, attacker, inspectedEntry.creature) : undefined
  const detailInfo = detail ? cardInformation(detail.card, { game, owner: detail.owner,
    creature: locateCreature(game, detail.creatureId)?.creature, useEffectiveCost: detail.effective }) : null
  function openCard(card: CardDefinition, owner?: PlayerId, creatureId?: string, effective = false) {
    setDetail({ card, owner, creatureId, effective })
  }
  function clearSelection() {
    setConvergenceOpen(false)
    setSelected(null)
    setSpell(null)
    setManualAbility(null)
    setZone(null)
    setInspected(null)
    setInspectedCreature(null)
    setDetail(null)
    setError('')
  }
  function send(command: Command) {
    if (game.outcome) return
    const result = execute(game, command)
    if (result.ok) {
      if (result.state.outcome) {
        cancelBatches()
        audio?.changeScene(resultScene(result.state.outcome))
        audio?.schedule(combatSignals(result.events, [], command.type, game.turn))
      }
      if (!result.state.outcome && command.type === 'setTrap') audio?.play('confirm')
      else if (command.type === 'converge' && visualSettings.cinematic !== 'off') audio?.preload(['hybrid','fracture','reveal','materialize'])
      else if (!result.events.length && !result.state.outcome) audio?.play('click')
      if (visualSettings.duel?.enabled === false && !result.state.outcome && !document.hidden) {
        audio?.schedule(combatSignals(result.events, [], command.type, game.turn))
      }
      if (result.events.length && visualSettings.duel?.enabled !== false && !document.hidden && !result.state.outcome) {
        try {
          queue.current.enqueue({ id: ++sequence.current, events: result.events, action: command.type, startingTurn: game.turn, before: measureArena(arena.current) })
          if (activeBatch.current === null) playNextBatch()
        } catch {
          cancelBatches()
        }
      }
      setNotice(result.state.history.slice(game.history.length).filter(line => line.startsWith('Armadilha ativada:') || line.startsWith('Habilidade ativada:') || line.includes('anulad') || line.includes('cancelado') || line.endsWith('resolvida.')).join(' '))
      setGame(result.state)
      clearSelection()
    } else { audio?.play('invalid'); setError(result.error) }
  }
  function reset() {
    audio?.clear()
    const fresh = restartGame ? restartGame() : createGame()
    audio?.changeScene(fresh.outcome ? resultScene(fresh.outcome) : 'battle', true)
    cancelBatches()
    setGame(fresh)
    setNotice('')
    clearSelection()
  }
  function exitToMenu() {
    if (!onExit) return
    cancelBatches()
    clearSelection()
    onExit()
  }
  function selectHand(cardId: string, card: CardDefinition) {
    if (pendingCard) return send({ type: 'discard', cardId })
    if (card.kind === 'creature') return send({ type: 'summon', cardId })
    if (card.kind === 'trap') return send({ type: 'setTrap', cardId })
    if (card.target === 'none') return send({ type: 'cast', cardId })
    audio?.play('card')
    setSpell(cardId)
    setManualAbility(null)
    setError('')
    setInspected(card)
    setInspectedCreature(null)
  }
  function startAbility(sourceId: string) {
    const problem = activeAbilityError(game, sourceId)
    if (problem) { audio?.play('invalid'); setError(problem); return }
    const source = locateCreature(game, sourceId)!
    const ability = creatureDefinition(source.creature.definitionId).ability
    if (!ability.target) return send({ type: 'activateAbility', sourceId })
    setSpell(null)
    audio?.play('card')
    setManualAbility(sourceId)
    setInspected(creatureDefinition(source.creature.definitionId))
    setInspectedCreature(sourceId)
    setError('')
    if (ability.target?.kind === 'ruins' || ability.target?.kind === 'instantSpellRuins') setZone({ owner: active.id, kind: 'ruins' })
  }
  function selectAbilityTarget(targetId: string) {
    if (pendingAbility) send({ type: 'chooseAbilityTarget', targetId })
    else if (manualAbility) send({ type: 'activateAbility', sourceId: manualAbility, targetId })
  }
  function field(player: Player) {
    const isActive = player.id === game.active
    return <section className={'field bf-player-field ' + (isActive ? 'active' : '')} data-active={isActive}>
      <PlayerStatus player={player} active={isActive}
        onAttackCore={!isActive ? () => selected && send({ type: 'attack', attackerId: selected, target: { type: 'core' } }) : undefined}
        attackCoreDisabled={locked || !selected || game.phase !== 'Combate' || enemy.creatures.some(Boolean)}/>
      <div className="bf-creature-row" role="group" aria-label={`Criaturas do Jogador ${player.id + 1}`}>
        {player.creatures.map((c, i) => {
        if (!c) return <CreatureZone playerId={player.id} slot={i} state="empty" key={i}/>
        const card = creatureDefinition(c.definitionId)
        const info = cardInformation(card, { game, owner: player.id, creature: c })
        if (!isActive && attacker) info.combat = previewCreatureAttack(game, attacker, c)
        const spellTarget = isActive && !!spell && game.phase === 'Preparação' && !locked
        const abilityTarget = !!abilityDefinition && (abilityDefinition.target?.kind === 'enemy' || abilityDefinition.target?.kind === 'allyOther') && targets.some(target => target.id === c.id)
        const canActivate = isActive && card.ability.trigger === 'activated' && !locked && !activeAbilityError(game, c.id)
        const combatTarget = !isActive && !!attacker && game.phase === 'Combate' && !locked
        const targetMode = spellTarget || abilityTarget || combatTarget
        const zoneState = selected === c.id || manualAbility === c.id ? 'selected'
          : targetMode ? 'target' : abilitiesBlocked(c) ? 'blocked'
          : c.summonedTurn === game.turn ? 'new'
          : c.attacked ? 'used' : canAttack(c, isActive) ? 'ready' : 'occupied'
        function inspect() { setInspected(card); setInspectedCreature(c!.id) }
        function click() {
          inspect()
          if (abilityTarget) return selectAbilityTarget(c!.id)
          if (spellTarget && spell) return send({ type: 'cast', cardId: spell, targetId: c!.id })
          if (pendingAbility || locked) return
          if (canActivate && game.phase === 'Preparação') return startAbility(c!.id)
          if (game.phase === 'Combate') {
            if (isActive) { audio?.play('target'); setSelected(c!.id) }
            else if (selected) send({ type: 'attack', attackerId: selected, target: { type: 'creature', id: c!.id } })
          }
        }
        return <CreatureZone key={i} playerId={player.id} slot={i} state={zoneState} instanceId={c.id}>
          <CardControl info={info} variant="field" className={'field-card ' + (selected === c.id || manualAbility === c.id ? 'selected ' : '') + (targetMode ? 'valid-target' : '')}
          disabled={!!game.outcome || (!targetMode && (locked || (!canActivate && (game.phase !== 'Combate' || (!isActive && !selected)))))}
          onPreview={inspect} onActivate={click} onInspect={() => openCard(card, player.id, c.id)}
          actionLabel={targetMode ? 'Escolher alvo' : canActivate ? 'Ativar habilidade' : isActive ? 'Selecionar criatura' : 'Atacar criatura'}/>
        </CreatureZone>
      })}</div>
      <div className="bf-support-row" role="group" aria-label={`Suportes do Jogador ${player.id + 1}`}>
        {player.support.map((trap, i) => <SupportZone key={i} playerId={player.id} slot={i} occupied={!!trap}>
          {trap ? <CardBack className="support-back" onInspect={isActive ? () => openCard(definition(trap.definitionId), player.id) : undefined}/> : undefined}
        </SupportZone>)}
      </div>
      <AuxiliaryZones player={player} active={isActive}
        onRuins={() => setZone({ owner: player.id, kind: 'ruins' })}
        onVoid={() => setZone({ owner: player.id, kind: 'void' })}
        onConvergence={() => setConvergenceOpen(true)}/>
    </section>
  }
  function canAttack(creature: NonNullable<Player['creatures'][number]>, isActive: boolean) {
    return isActive && game.phase === 'Combate' && game.turn > 1 && !locked &&
      !creature.attacked && creature.summonedTurn !== game.turn
  }
  const pendingMessage = pendingCard ? 'Descarte obrigatório pendente.'
    : pendingAbility ? 'Escolha ou dispense a habilidade pendente.'
    : game.pendingResolution ? 'Conclua a resolução pendente.' : ''
  return <main className="app bf-app" ref={arena}>
      <DuelAnimations batch={batch} root={arena} settings={visualSettings} onComplete={completeBatch} onCancel={cancelBatches}/>
      <header className="bf-masthead"><div className="bf-brand"><span className="bf-brand-mark" aria-hidden="true"><span>✧</span></span><div className="bf-brand-copy"><p className="eyebrow">SANTUÁRIO DA GRANDE FRATURA</p><h1>VEYRATH <span>/ DUELO</span></h1></div></div>
        <div className="masthead-controls bf-masthead-controls"><button onClick={() => setGuide(true)}>Afinidades</button><button onClick={() => setResonanceGuide(true)}>Ressonância</button><button onClick={reset}>Reiniciar</button>{onExit && <button onClick={() => { if (game.outcome || window.confirm("Encerrar esta partida e voltar ao menu?")) exitToMenu() }}>Menu</button>}</div>
      </header>
      <PhaseBar game={game} locked={locked} pendingMessage={pendingMessage}
        onAdvance={() => send({ type: 'advance' })} onEndTurn={() => send({ type: 'endTurn' })}/>
      <div className="layout bf-layout">
        <div className="board bf-board">
          <div className="bf-playfield">
            <ArenaEnvironment settings={visualSettings}/>
            {field(enemy)}
            <DimensionalZone active={!!dimension && !!game.dimension}>
              {dimension && game.dimension && <div className="bf-dimension-card">
                <CardControl info={cardInformation(dimension)} variant="support" className="dimension-card" onInspect={() => openCard(dimension, game.dimension?.owner)} actionLabel="Inspecionar dimensão ativa"/>
                <span><b>{dimension.name}</b><br/>Jogador {game.dimension.owner + 1} · −1 Essência na primeira magia elegível</span>
              </div>}
            </DimensionalZone>
            {field(active)}
          </div>
      <div className={'bf-hand-shell' + (pendingCard ? ' discard-required' : '')}>
      <section className="hand bf-hand" data-duel-anchor={'hand-' + active.id}>
        <div className="hand-heading"><h2>Mão · Jogador {active.id + 1}</h2><span>{pendingCard ? 'Descarte obrigatório · ' : spell ? 'Escolha uma criatura aliada · ' : abilityDefinition ? 'Escolha um alvo · ' : ''}{active.hand.length}/8 cartas</span></div>
        <div className="cards" style={{ '--hand-count': Math.max(1, active.hand.length) } as CSSProperties}>{active.hand.map(c => {
          const card = definition(c.definitionId)
          const info = cardInformation(card, { game, owner: active.id, useEffectiveCost: true })
          function inspect() { setInspected(card); setInspectedCreature(null) }
          return <CardControl key={c.id} info={info} variant="hand" className={'hand-card-control' + (spell === c.id ? ' selected' : '') + (pendingCard ? ' discard-target' : '')}
            disabled={!!game.outcome || !!pendingAbility || (!pendingCard && game.phase !== 'Preparação')}
            onPreview={inspect} onActivate={() => selectHand(c.id, card)} onInspect={() => openCard(card, active.id, undefined, true)}
            actionLabel={pendingCard ? 'Descartar' : card.kind === 'creature' ? 'Invocar' : card.kind === 'spell' ? 'Ativar magia' : 'Posicionar armadilha'}/>
        })}</div>
      </section>
      {pendingCard && <div className="pending-draw" role="status"><div><strong>Mão cheia — descarte obrigatório</strong><p>Escolha uma carta da mão para receber a nova carta.</p></div><CardControl info={cardInformation(pendingCard, { game, owner: active.id, useEffectiveCost: true })} variant="preview" className="pending-card-control" onInspect={() => openCard(pendingCard, active.id, undefined, true)}/></div>}
      </div>
    </div>
    <BattleHistory game={game} instruction={pendingCard ? 'Descarte uma carta da mão para concluir a compra.' : abilityDefinition ? abilityDefinition.name + ' · Selecione um alvo destacado.' : spellDefinition ? 'Escolha uma criatura aliada para ' + spellDefinition.name + '.' : game.phase === 'Preparação' ? 'Selecione uma carta ou habilidade.' : game.phase === 'Combate' ? 'Selecione sua criatura e depois um alvo adversário.' : 'Avance para a próxima fase.'}>
      {pendingAbility ? <button className="cancel-selection" onClick={() => send({ type: 'chooseAbilityTarget' })}>Dispensar habilidade opcional</button> : (spell || manualAbility) && <button className="cancel-selection" onClick={clearSelection}>Cancelar seleção</button>}
      {inspected && <section className="card-inspector" data-faction={inspected.faction}><small>{kindLabel[inspected.kind]} · {factionLabel(inspected)}</small><strong>{inspected.name}</strong><p>{description(inspected)}</p>
        {inspectedCombat && <CombatEstimate preview={inspectedCombat}/>}
        {inspectedEntry && inspected.kind === 'creature' && inspected.ability.trigger === 'activated' && inspectedEntry.player.id === game.active && <button className="cancel-selection" disabled={locked || !!activeAbilityError(game, inspectedEntry.creature.id)} onClick={() => startAbility(inspectedEntry.creature.id)}>{activeAbilityError(game, inspectedEntry.creature.id) ?? 'Ativar habilidade'}</button>}
      </section>}
      {notice && <p className="resolution-notice" role="status">{notice}</p>}<p role="status" className="error">{error}</p>
    </BattleHistory></div>
    {zone && !game.outcome && <div className="overlay zone-overlay"><section role="dialog" aria-modal="true" aria-label={zone.kind === 'ruins' ? 'Ruínas' : 'Vazio'} className="zone-dialog">
      <div className="zone-heading"><h2>{zone.kind === 'ruins' ? 'Ruínas' : 'Vazio'} · Jogador {zone.owner + 1}</h2><button onClick={() => { setZone(null); setManualAbility(null) }}>Fechar</button></div>
      {manualAbility && zone.kind === 'ruins' && <p>{abilityDefinition?.target?.kind === 'instantSpellRuins' ? 'Selecione uma magia instantânea para recuperar.' : 'Selecione uma criatura própria de custo até 3 para ressuscitar.'}</p>}
      <div className="zone-cards">{game.players[zone.owner][zone.kind].map(instance => {
        const card = definition(instance.definitionId)
        const eligible = !!manualAbility && (abilityDefinition?.target?.kind === 'ruins' || abilityDefinition?.target?.kind === 'instantSpellRuins') && abilitySource?.player.id === zone.owner && zone.kind === 'ruins' && targets.some(target => target.id === instance.id)
        return <CardControl key={instance.id} info={cardInformation(card)} variant="zone" className={'zone-card-control ' + (eligible ? 'valid-target' : '')} disabled={!eligible}
          onActivate={eligible ? () => selectAbilityTarget(instance.id) : undefined} onInspect={() => openCard(card, zone.owner)} actionLabel={eligible ? (abilityDefinition?.target?.kind === 'instantSpellRuins' ? 'Recuperar magia' : 'Ressuscitar') : 'Visualizar'}/>
      })}{game.players[zone.owner][zone.kind].length === 0 && <p>Zona vazia.</p>}</div>
    </section></div>}
    {game.outcome && <div className="overlay"><section role="dialog" aria-modal="true" aria-label="Resultado da partida"><p className="eyebrow">{game.outcome.kind}</p><h2>{game.outcome.kind === 'Empate' ? 'Empate' : 'Vitória do Jogador ' + (game.outcome.winner + 1)}</h2>{game.outcome.kind !== 'Empate' && <p>Derrota do Jogador {game.outcome.winner === 0 ? 2 : 1}</p>}<div className="result-actions"><button className="primary" onClick={reset}>Jogar novamente</button>{onExit && <button onClick={exitToMenu}>Voltar ao menu</button>}</div></section></div>}
    {convergenceOpen && <ConvergenceDialog game={game} onClose={() => setConvergenceOpen(false)} onInspect={card => openCard(card, active.id)} onConfirm={send}/>}
    {resonanceGuide && <ResonanceGuide game={game} onClose={() => setResonanceGuide(false)}/>}
    {guide && <AffinityGuide onClose={() => setGuide(false)}/>}
    {detailInfo && <CardInspector info={detailInfo} onClose={closeDetail}/>}
  </main>
}
export default App




