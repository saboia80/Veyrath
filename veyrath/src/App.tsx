import { useCallback, useEffect, useRef, useState } from 'react'
import { resultScene } from './audio/controller'
import { onceCommitted, useAudio } from './audio/session'
import { combatSignals } from './audio/events'
import type { CSSProperties } from 'react'
import { creatureDefinition, definition } from './cards/alpha'
import { createGame, execute } from './engine'
import { AiTurnController, isAiTurn, pendingChoiceOwner } from './engine/ai-turn-controller'
import type { AiDifficulty } from './engine/ai-difficulty'
import { abilitiesBlocked, locateCreature } from './engine/effects/creatures'
import { abilityTargets, activeAbilityError } from './engine/effects/abilities'
import { factionLabel, hasFaction } from './cards/factions'
import { ConvergenceDialog } from './components/ConvergenceDialog'
import { ResonanceGuide } from './components/ResonanceGuide'
import { ArenaEnvironment, AuxiliaryZones, BattleHistory, CreatureZone, DimensionalZone, PhaseBar, PlayerStatus, SupportZone } from './components/battlefield/Battlefield'
import { duelGuidance } from './components/battlefield/duelGuidance'
import type { CardDefinition, Command, GameState, Player, PlayerId } from './types/game'
import type { DuelMode } from './types/duel'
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
function App({ initialGame, restartGame, onRestart, onExit, mode = 'local', difficulty = 'guardiao', aiRandom, visualSettings = DEFAULT_VISUAL_SETTINGS, tutorial = false, onTutorialNormal, onTutorialComplete, onDuelResult }: {
  initialGame?: GameState
  restartGame?: () => GameState
  onRestart?: () => void
  onExit?: () => void
  mode?: DuelMode
  difficulty?: AiDifficulty
  aiRandom?: () => number
  visualSettings?: VisualSettings
  tutorial?: boolean
  onTutorialNormal?: () => void
  onTutorialComplete?: () => void
  onDuelResult?: (outcome: NonNullable<GameState['outcome']>) => string
} = {}) {
  const [game, setGame] = useState(() => initialGame ?? (restartGame ? restartGame() : createGame()))
  const [rewardMessage, setRewardMessage] = useState('')
  const [tutorialStep, setTutorialStep] = useState(0)
  const gameRef = useRef(game)
  gameRef.current = game
  const audio = useAudio()
  const [initialScene] = useState(() => game.outcome ? resultScene(game.outcome, mode === 'ai' ? 0 : undefined) : 'battle' as const)
  useEffect(() => onceCommitted(() => {
    audio?.changeScene(initialScene)
    return () => audio?.changeScene('menu')
  }), [audio, initialScene])
  const arena = useRef<HTMLElement>(null)
  const queue = useRef(new AnimationQueue<VisualBatch>())
  const sequence = useRef(0)
  const [batch, setBatch] = useState<VisualBatch | null>(null)
  const batchRef = useRef(batch)
  batchRef.current = batch
  const modeRef = useRef(mode)
  modeRef.current = mode
  const [aiStatus, setAiStatus] = useState<'idle' | 'waiting' | 'thinking' | 'stalled'>('idle')
  const choiceOwner = pendingChoiceOwner(game)
  const humanPendingChoice = mode === 'ai' && choiceOwner === 0
  const aiOwnsTurn = mode === 'ai' && isAiTurn(game, 1)
  const aiCommandsBlocked = aiOwnsTurn && !humanPendingChoice
  const humanPendingRef = useRef(humanPendingChoice)
  humanPendingRef.current = humanPendingChoice
  const dispatchAiRef = useRef<(state: GameState, command: Command) => boolean>(() => false)
  const aiControllerRef = useRef<AiTurnController | null>(null)
  if (!aiControllerRef.current) {
    aiControllerRef.current = new AiTurnController({
      playerId: 1,
      getState: () => gameRef.current,
      isBlocked: () => modeRef.current !== 'ai' || batchRef.current !== null || humanPendingRef.current,
      difficulty,
      random: aiRandom,
      dispatch: (state, command) => {
        if (gameRef.current !== state) return 'stale'
        return dispatchAiRef.current(state, command)
          ? 'applied'
          : gameRef.current === state ? 'rejected' : 'stale'
      },
      onStatus: setAiStatus,
      onError: message => console.warn('[Veyrath AI]', message),
    })
  }
  const activeBatch = useRef<number | null>(null)
  const playNextBatch = useCallback(() => {
    const next = queue.current.shift() ?? null
    activeBatch.current = next?.id ?? null
    batchRef.current = next
    setBatch(next)
  }, [])
  const completeBatch = useCallback((id: number) => {
    if (activeBatch.current === id) playNextBatch()
  }, [playNextBatch])
  const cancelBatches = useCallback(() => {
    queue.current.clear()
    activeBatch.current = null
    batchRef.current = null
    setBatch(null)
  }, [])
  const [selected, setSelected] = useState<string | null>(null)
  const [spell, setSpell] = useState<string | null>(null)
  const [spellFirst, setSpellFirst] = useState<string | null>(null)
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
  const interactionPlayerId = choiceOwner ?? game.active
  const active = game.players[interactionPlayerId]
  const enemy = game.players[interactionPlayerId === 0 ? 1 : 0]
  const handPlayer = game.players[mode === 'ai' ? 0 : interactionPlayerId]
  const pendingCardOwner = game.pendingResolution?.owner ?? game.active
  const pendingCard = game.pendingDraw && (mode !== 'ai' || pendingCardOwner === 0)
    ? definition(game.pendingDraw.definitionId) : null
  const visiblePendingAbility = game.pendingAbility && (mode !== 'ai' || game.pendingAbility.owner === 0)
    ? game.pendingAbility : null
  const pendingAbility = visiblePendingAbility
  const abilitySource = locateCreature(game, pendingAbility?.sourceId ?? manualAbility ?? undefined) ?? (pendingAbility?.sourceSnapshot ? {player:game.players[pendingAbility.owner],creature:pendingAbility.sourceSnapshot,slot:-1} : undefined)
  const abilityDefinition = pendingAbility?.reactionAbility ?? (abilitySource ? creatureDefinition(abilitySource.creature.definitionId).ability : null)
  const targets = abilitySource && abilityDefinition ? abilityTargets(game, abilitySource.player.id, abilityDefinition, abilitySource.creature.id) : []
  const locked = !!game.outcome || !!game.pendingDraw || !!game.pendingResolution || !!game.pendingAbility || aiCommandsBlocked
  const attacker = !locked && game.phase === 'Combate' && game.turn > 1
    ? active.creatures.find(c => c?.id === selected && !c.attacked && c.summonedTurn !== game.turn) : undefined
  const dimension = game.dimension ? definition(game.dimension.definitionId) : null
  const inspectedEntry = locateCreature(game, inspectedCreature ?? undefined)
  const inspectedCombat = attacker && inspectedEntry?.player.id === enemy.id
    ? previewCreatureAttack(game, attacker, inspectedEntry.creature) : undefined
  const detailInfo = detail ? cardInformation(detail.card, { game, owner: detail.owner,
    creature: locateCreature(game, detail.creatureId)?.creature, useEffectiveCost: detail.effective }) : null
  useEffect(() => {
    if (mode === 'ai') aiControllerRef.current?.kick()
    else aiControllerRef.current?.reset()
  }, [mode, game, batch])
  useEffect(() => () => aiControllerRef.current?.cancel(), [])
  function openCard(card: CardDefinition, owner?: PlayerId, creatureId?: string, effective = false) {
    setDetail({ card, owner, creatureId, effective })
  }
  function clearSelection() {
    setConvergenceOpen(false)
    setSelected(null)
    setSpell(null)
    setSpellFirst(null)
    setManualAbility(null)
    setZone(null)
    setInspected(null)
    setInspectedCreature(null)
    setDetail(null)
    setError('')
  }
  function send(command: Command, origin: 'human' | 'ai' = 'human', expectedState?: GameState): boolean {
    const current = expectedState ?? gameRef.current
    if (expectedState && gameRef.current !== expectedState) return false
    if (origin === 'human' && mode === 'ai' && isAiTurn(gameRef.current, 1) && pendingChoiceOwner(gameRef.current) !== 0) return false
    if (current.outcome) return false
    const result = execute(current, command)
    if (result.ok) {
      if (tutorial && origin === 'human') {
        if (command.type === 'summon') setTutorialStep(step => Math.max(step, 4))
        if (command.type === 'attack') { setTutorialStep(5); onTutorialComplete?.() }
      }
      if (result.state.outcome) {
        if (!tutorial && onDuelResult) setRewardMessage(onDuelResult(result.state.outcome))
        cancelBatches()
        audio?.changeScene(resultScene(result.state.outcome, mode === 'ai' ? 0 : undefined))
        audio?.schedule(combatSignals(result.events, [], command.type, current.turn))
      }
      if (!result.state.outcome && command.type === 'setTrap') audio?.play('confirm')
      else if (command.type === 'converge' && visualSettings.cinematic !== 'off') audio?.preload(['hybrid','fracture','reveal','materialize'])
      else if (!result.events.length && !result.state.outcome) audio?.play('click')
      if (visualSettings.duel?.enabled === false && !result.state.outcome && !document.hidden) {
        audio?.schedule(combatSignals(result.events, [], command.type, current.turn))
      }
      if (result.events.length && visualSettings.duel?.enabled !== false && !document.hidden && !result.state.outcome) {
        try {
          queue.current.enqueue({ id: ++sequence.current, events: result.events, action: command.type, startingTurn: current.turn, before: measureArena(arena.current) })
          if (activeBatch.current === null) playNextBatch()
        } catch {
          cancelBatches()
        }
      }
      setNotice(result.state.history.slice(current.history.length).filter(line => line.startsWith('Armadilha ativada:') || line.startsWith('Habilidade ativada:') || line.includes('anulad') || line.includes('cancelado') || line.endsWith('resolvida.')).join(' '))
      gameRef.current = result.state
      setGame(result.state)
      clearSelection()
      return true
    }
    if (origin === 'human') {
      audio?.play('invalid')
      setError(result.error)
    }
    return false
  }
  dispatchAiRef.current = (state, command) => send(command, 'ai', state)
  function reset() {
    aiControllerRef.current?.reset()
    audio?.clear()
    if (onRestart) {
      cancelBatches()
      clearSelection()
      onRestart()
      return
    }
    const fresh = restartGame ? restartGame() : createGame()
    audio?.changeScene(fresh.outcome ? resultScene(fresh.outcome, mode === 'ai' ? 0 : undefined) : 'battle', true)
    cancelBatches()
    gameRef.current = fresh
    setGame(fresh)
    setNotice('')
    clearSelection()
  }
  function exitToMenu() {
    if (!onExit) return
    aiControllerRef.current?.reset()
    cancelBatches()
    clearSelection()
    onExit()
  }
  function selectHand(cardId: string, card: CardDefinition) {
    if (pendingCard) return send({ type: 'discard', cardId })
    if (card.kind === 'creature') return send({ type: 'summon', cardId })
    if (card.kind === 'trap') return send({ type: 'setTrap', cardId })
    if (card.target === 'none') return send({ type: 'cast', cardId })
    if (card.target === 'ruinsCreature') setZone({owner:game.active,kind:'ruins'})
    audio?.play('card')
    setSpell(cardId)
    setSpellFirst(null)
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
    setSpellFirst(null)
    setInspected(creatureDefinition(source.creature.definitionId))
    setInspectedCreature(sourceId)
    setError('')
    if (ability.target?.kind === 'ruins' || ability.target?.kind === 'instantSpellRuins' || ability.target?.kind === 'spellRuinsToHand' || ability.target?.kind === 'creatureRuinsToHand') setZone({ owner: active.id, kind: 'ruins' })
  }
  function selectAbilityTarget(targetId: string) {
    if (pendingAbility) send({ type: 'chooseAbilityTarget', targetId })
    else if (manualAbility && abilityDefinition?.secondEnemyTarget) {
      if (!spellFirst) { setSpellFirst(targetId); return }
      send({ type: 'activateAbility', sourceId: manualAbility, targetId:spellFirst, secondaryTargetId:targetId })
    } else if (manualAbility) send({ type: 'activateAbility', sourceId: manualAbility, targetId })
  }
  function field(player: Player) {
    const isActor = player.id === interactionPlayerId
    const isGameActive = player.id === game.active
    const canInspectPrivate = mode === 'ai' ? player.id === 0 : isActor
    return <section className={'field bf-player-field ' + (isActor ? 'active' : '')} data-active={isGameActive}>
      <PlayerStatus player={player} active={isGameActive}
        onAttackCore={!isGameActive ? () => selected && send({ type: 'attack', attackerId: selected, target: { type: 'core' } }) : undefined}
        attackCoreDisabled={locked || !selected || game.active !== interactionPlayerId || game.phase !== 'Combate' || enemy.creatures.some(Boolean)}/>
      <div className="bf-creature-row" role="group" aria-label={`Criaturas do Jogador ${player.id + 1}`}>
        {player.creatures.map((c, i) => {
        if (!c) return <CreatureZone playerId={player.id} slot={i} state="empty" key={i}/>
        const card = creatureDefinition(c.definitionId)
        const info = cardInformation(card, { game, owner: player.id, creature: c })
        if (!isActor && attacker) info.combat = previewCreatureAttack(game, attacker, c)
        const selectedSpell = spell && handPlayer.hand.find(item => item.id === spell)
        const selectedSpellCard = selectedSpell ? definition(selectedSpell.definitionId) : undefined
        const spellTarget = !!spell && selectedSpellCard?.kind === 'spell' && ((spellFirst && selectedSpellCard.secondEnemyTarget) ? !isActor : ((isActor && selectedSpellCard.target === 'ally') || (!isActor && selectedSpellCard.target === 'enemy'))) && (!spellFirst || c.id !== spellFirst) && (game.phase === 'Preparação' || (game.phase === 'Combate' && selectedSpellCard.combatPlayable)) && (!selectedSpellCard.targetFaction || hasFaction(card, selectedSpellCard.targetFaction)) && !locked
        const abilityTarget = !!abilityDefinition && ((!!manualAbility && !!spellFirst && !!abilityDefinition.secondEnemyTarget) ? !isActor : (abilityDefinition.target?.kind === 'enemy' || abilityDefinition.target?.kind === 'allyOther' || abilityDefinition.target?.kind === 'ally' || abilityDefinition.target?.kind === 'allyFactionOther' || abilityDefinition.target?.kind === 'allyFaction') && targets.some(target => target.id === c.id))
        const canActivate = isActor && game.active === player.id && !aiCommandsBlocked && card.ability.trigger === 'activated' && !locked && !activeAbilityError(game, c.id)
        const combatTarget = !isActor && !!attacker && game.phase === 'Combate' && !locked
        const targetMode = spellTarget || abilityTarget || combatTarget
        const zoneState = selected === c.id || manualAbility === c.id ? 'selected'
          : targetMode ? 'target' : canAttack(c, isActor) ? 'ready' : abilitiesBlocked(c) ? 'blocked'
          : c.summonedTurn === game.turn ? 'new' : c.attacked ? 'used' : 'occupied'
        function inspect() { setInspected(card); setInspectedCreature(c!.id) }
        function click() {
          inspect()
          if (abilityTarget) return selectAbilityTarget(c!.id)
          if (spellTarget && spell) {
            if (selectedSpellCard?.kind === 'spell' && (selectedSpellCard.secondAllyTarget || selectedSpellCard.secondEnemyTarget)) { if (!spellFirst) { setSpellFirst(c!.id); return } return send({ type:'cast',cardId:spell,targetId:spellFirst,secondaryTargetId:c!.id }) }
            return send({ type: 'cast', cardId: spell, targetId: c!.id })
          }
          if (pendingAbility || locked) return
          if (canActivate && game.phase === 'Preparação') return startAbility(c!.id)
          if (game.phase === 'Combate') {
            if (isActor) { audio?.play('target'); setSelected(c!.id) }
            else if (selected) send({ type: 'attack', attackerId: selected, target: { type: 'creature', id: c!.id } })
          }
        }
        return <CreatureZone key={i} playerId={player.id} slot={i} state={zoneState} instanceId={c.id}>
          <CardControl info={info} variant="field" className={'field-card ' + (selected === c.id || manualAbility === c.id ? 'selected ' : '') + (targetMode ? 'valid-target' : '')}
          disabled={!!game.outcome || (aiCommandsBlocked && !targetMode) || (!targetMode && (locked || (!canActivate && (game.phase !== 'Combate' || (isActor ? !canAttack(c, isActor) : !attacker)))))}
          onPreview={inspect} onActivate={click} onInspect={() => openCard(card, player.id, c.id)}
          actionLabel={targetMode ? 'Escolher alvo' : canActivate ? 'Ativar habilidade' : isActor ? 'Selecionar criatura' : 'Atacar criatura'}/>
        </CreatureZone>
      })}</div>
      <div className="bf-support-row" role="group" aria-label={`Suportes do Jogador ${player.id + 1}`}>
        {player.support.map((trap, i) => <SupportZone key={i} playerId={player.id} slot={i} occupied={!!trap}>
          {trap ? <CardBack className="support-back" onInspect={canInspectPrivate ? () => openCard(definition(trap.definitionId), player.id) : undefined}/> : undefined}
        </SupportZone>)}
      </div>
      <AuxiliaryZones player={player} active={canInspectPrivate}
        convergenceDisabled={mode === 'ai' && game.active !== 0}
        onRuins={() => setZone({ owner: player.id, kind: 'ruins' })}
        onVoid={() => setZone({ owner: player.id, kind: 'void' })}
        onConvergence={() => setConvergenceOpen(true)}/>
    </section>
  }
  function canAttack(creature: NonNullable<Player['creatures'][number]>, isActive: boolean) {
    return isActive && game.phase === 'Combate' && game.turn > 1 && !locked &&
      !creature.attacked && creature.summonedTurn !== game.turn
  }
  const topPlayer = mode === 'ai' ? game.players[1] : enemy
  const bottomPlayer = mode === 'ai' ? game.players[0] : active
  const pendingMessage = duelGuidance({ game, mode, aiBlocked: aiCommandsBlocked, aiStatus, animating: !!batch,
    attackerSelected: !!attacker, spellSelected: !!spell, abilitySelected: !!manualAbility })
  const lesson = tutorialStep===0 ? 'Seu objetivo é reduzir o Núcleo Vital adversário a zero.' : tutorialStep===1 ? 'A Essência disponível aparece no seu campo; o custo está no canto de cada carta.' : tutorialStep===2 ? 'Avance até Preparação. Se já passou dessa fase, encerre o turno e aguarde a próxima Preparação.' : tutorialStep===3 ? 'Clique em uma criatura da sua mão para invocá-la, se tiver Essência suficiente.' : tutorialStep===4 ? 'No primeiro turno não é possível atacar. Avance e encerre o turno; depois da IA, vá até Combate, selecione sua criatura e escolha um alvo. Se precisar, invoque outra criatura na Preparação.' : 'Você realizou um ataque! O combate aplica dano e pode provocar retorno. Continue jogando ou escolha o próximo passo.'
  const shownStep = tutorialStep===2 && game.active===0 && game.phase==='Preparação' ? 3 : tutorialStep
  return <main className={'app bf-app'+(tutorial?' bf-tutorial-step-'+shownStep:'')} ref={arena}>
      <DuelAnimations batch={batch} root={arena} settings={visualSettings} onComplete={completeBatch} onCancel={cancelBatches}/>
      <header className="bf-masthead"><div className="bf-brand"><span className="bf-brand-mark" aria-hidden="true"><span>✧</span></span><div className="bf-brand-copy"><p className="eyebrow">SANTUÁRIO DA GRANDE FRATURA</p><h1>VEYRATH <span>/ DUELO</span></h1></div></div>
        <div className="masthead-controls bf-masthead-controls"><button onClick={() => setGuide(true)}>Afinidades</button><button onClick={() => setResonanceGuide(true)}>Ressonância</button><button onClick={reset}>Reiniciar</button>{onExit && <button onClick={() => { if (game.outcome || window.confirm("Encerrar esta partida e voltar ao menu?")) exitToMenu() }}>Menu</button>}</div>
      </header>
      {aiCommandsBlocked && <p className={'ai-thinking'+(aiStatus==='stalled'?' stalled':'')} role="status" aria-live="polite">{pendingMessage}</p>}
      <PhaseBar game={game} locked={locked} pendingMessage={pendingCard ? 'Descarte obrigatório pendente.' : pendingMessage}
        onAdvance={() => send({ type: 'advance' })} onEndTurn={() => send({ type: 'endTurn' })}/>
      <div className="layout bf-layout">
        <div className="board bf-board">
          <div className="bf-playfield">
            <ArenaEnvironment settings={visualSettings}/>
              {field(topPlayer)}
            <DimensionalZone active={!!dimension && !!game.dimension}>
              {dimension && game.dimension && <div className="bf-dimension-card">
                <CardControl info={cardInformation(dimension)} variant="support" className="dimension-card" onInspect={() => openCard(dimension, game.dimension?.owner)} actionLabel="Inspecionar dimensão ativa"/>
                <span><b>{dimension.name}</b><br/>Jogador {game.dimension.owner + 1} · −1 Essência na primeira magia elegível</span>
              </div>}
            </DimensionalZone>
            {field(bottomPlayer)}
          </div>
      <div className={'bf-hand-shell' + (pendingCard ? ' discard-required' : '')}>
      <section className="hand bf-hand" data-duel-anchor={'hand-' + active.id}>
        <div className="hand-heading">{pendingCard
          ? <div className="discard-heading"><h2>Mão cheia — descarte obrigatório</h2><p>Escolha uma carta da sua mão para enviar às Ruínas e receber a nova carta.</p></div>
          : <h2>{mode==='ai'?'Sua mão':'Mão · Jogador '+(handPlayer.id+1)}</h2>}
          <span>{pendingCard ? 'Escolha uma das ' + handPlayer.hand.length + ' cartas' : (spell || abilityDefinition ? (spellFirst ? 'Escolha o segundo alvo destacado · ' : 'Escolha um alvo destacado · ') : '') + handPlayer.hand.length + '/8 cartas'}</span></div>
        <div className="cards" style={{ '--hand-count': Math.max(1, handPlayer.hand.length + (pendingCard ? 1 : 0)) } as CSSProperties}>{handPlayer.hand.map(c => {
          const card = definition(c.definitionId)
          const info = cardInformation(card, { game, owner: handPlayer.id, useEffectiveCost: true })
          function inspect() { setInspected(card); setInspectedCreature(null) }
          return <CardControl key={c.id} info={info} variant="hand" className={'hand-card-control' + (spell === c.id ? ' selected' : '') + (pendingCard ? ' discard-target' : '')}
            disabled={!!game.outcome || !!game.pendingAbility || (aiCommandsBlocked && !humanPendingChoice) || (!pendingCard && ((game.phase !== 'Preparação' && !(game.phase === 'Combate' && card.kind === 'spell' && card.combatPlayable)) || game.active !== handPlayer.id))}
            onPreview={inspect} onActivate={() => selectHand(c.id, card)} onInspect={() => openCard(card, handPlayer.id, undefined, true)}
            actionLabel={pendingCard ? 'Descartar' : card.kind === 'creature' ? 'Invocar' : card.kind === 'spell' ? 'Ativar magia' : 'Posicionar armadilha'}/>
        })}
          {pendingCard && <div className="pending-draw" role="group" aria-label="Nova carta comprada"><span className="pending-draw-label">✦ Nova carta</span><CardControl info={cardInformation(pendingCard, { game, owner: handPlayer.id, useEffectiveCost: true })} variant="preview" className="pending-card-control" onInspect={() => openCard(pendingCard, handPlayer.id, undefined, true)}/></div>}
        </div>
      </section>
      </div>
    </div>
    <BattleHistory game={game} instruction={pendingCard ? '' : pendingMessage}>
      {tutorial&&<section className="bf-tutorial" aria-label="Duelo guiado" aria-live="polite"><strong>Duelo guiado</strong><p>{pendingCard?'Escolha uma carta da mão para descartar.':pendingAbility?'Conclua a escolha da habilidade.':aiCommandsBlocked?'Aguardando o adversário.':shownStep===3&&tutorialStep===2?'Clique em uma criatura da mão para invocá-la.':lesson}</p>{tutorialStep<2&&<button onClick={()=>setTutorialStep(tutorialStep+1)}>Próximo</button>}{tutorialStep===5&&<><button onClick={onTutorialNormal}>Iniciar duelo normal</button><button onClick={exitToMenu}>Voltar ao menu</button></>}<button onClick={()=>{if(window.confirm('Sair do tutorial e voltar ao menu?'))exitToMenu()}}>Sair do tutorial</button></section>}
      {pendingAbility && abilityDefinition?.target?.kind === 'creatureRuinsToHand' && <button onClick={() => setZone({owner:pendingAbility.owner,kind:'ruins'})}>Escolher criatura nas Ruínas</button>}
      {pendingAbility && abilityDefinition?.target?.kind === 'spellRuinsToHand' && <button onClick={() => setZone({owner:pendingAbility.owner,kind:'ruins'})}>Escolher magia nas Ruínas</button>}
      {pendingAbility && !abilityDefinition?.requiredTarget ? <button className="cancel-selection" onClick={() => send({ type: 'chooseAbilityTarget' })}>Dispensar habilidade opcional</button> : !pendingAbility && (spell || manualAbility) && <button className="cancel-selection" onClick={clearSelection}>Cancelar seleção</button>}
      {inspected && <section className="card-inspector" data-faction={inspected.faction}><small>{kindLabel[inspected.kind]} · {factionLabel(inspected)}</small><strong>{inspected.name}</strong><p>{description(inspected)}</p>
        {inspectedCombat && <CombatEstimate preview={inspectedCombat}/>}
        {inspectedEntry && inspected.kind === 'creature' && inspected.ability.trigger === 'activated' && inspectedEntry.player.id === game.active && <button className="cancel-selection" disabled={locked || !!activeAbilityError(game, inspectedEntry.creature.id)} onClick={() => startAbility(inspectedEntry.creature.id)}>{activeAbilityError(game, inspectedEntry.creature.id) ?? 'Ativar habilidade'}</button>}
      </section>}
      {notice && <p className="resolution-notice" role="status">{notice}</p>}<p role="status" className="error">{error}</p>
    </BattleHistory></div>
    {zone && !game.outcome && <div className="overlay zone-overlay"><section role="dialog" aria-modal="true" aria-label={zone.kind === 'ruins' ? 'Ruínas' : 'Vazio'} className="zone-dialog">
      <div className="zone-heading"><h2>{zone.kind === 'ruins' ? 'Ruínas' : 'Vazio'} · Jogador {zone.owner + 1}</h2><button onClick={() => { setZone(null); setManualAbility(null); setSpell(null) }}>Fechar</button></div>
      {(manualAbility || pendingAbility) && zone.kind === 'ruins' && <p>{abilityDefinition?.target?.kind === 'instantSpellRuins' ? 'Selecione uma magia instantânea para recuperar.' : abilityDefinition?.target?.kind === 'spellRuinsToHand' ? 'Selecione uma magia elegível para recuperar.' : abilityDefinition?.target?.kind === 'creatureRuinsToHand' ? 'Selecione uma criatura elegível para recuperar.' : 'Selecione uma criatura própria de custo até 3 para ressuscitar.'}</p>}
      <div className="zone-cards">{game.players[zone.owner][zone.kind].map(instance => {
        const card = definition(instance.definitionId)
        const spellCard = spell && handPlayer.hand.find(item => item.id === spell)
        const spellDefinition = spellCard ? definition(spellCard.definitionId) : undefined
        const spellEligible = !!spell && zone.owner === game.active && zone.kind === 'ruins' && spellDefinition?.kind === 'spell' && spellDefinition.target === 'ruinsCreature' && card.kind === 'creature' && !card.convergence && (!spellDefinition.ruinsFaction || hasFaction(card,spellDefinition.ruinsFaction)) && (spellDefinition.ruinsMaxCost === undefined || card.cost <= spellDefinition.ruinsMaxCost)
        const eligible = spellEligible || (!!(manualAbility || pendingAbility) && (abilityDefinition?.target?.kind === 'ruins' || abilityDefinition?.target?.kind === 'instantSpellRuins' || abilityDefinition?.target?.kind === 'spellRuinsToHand' || abilityDefinition?.target?.kind === 'creatureRuinsToHand') && abilitySource?.player.id === zone.owner && zone.kind === 'ruins' && targets.some(target => target.id === instance.id))
        return <CardControl key={instance.id} info={cardInformation(card)} variant="zone" className={'zone-card-control ' + (eligible ? 'valid-target' : '')} disabled={!eligible}
          onActivate={eligible ? () => { if (spellEligible && spell) send({type:'cast',cardId:spell,targetId:instance.id}); else selectAbilityTarget(instance.id) } : undefined} onInspect={() => openCard(card, zone.owner)} actionLabel={eligible ? (abilityDefinition?.target?.kind === 'instantSpellRuins' || abilityDefinition?.target?.kind === 'spellRuinsToHand' || abilityDefinition?.target?.kind === 'creatureRuinsToHand' ? 'Recuperar carta' : 'Ressuscitar') : 'Visualizar'}/>
      })}{game.players[zone.owner][zone.kind].length === 0 && <p>Zona vazia.</p>}</div>
    </section></div>}
    {game.outcome && <div className="overlay"><section role="dialog" aria-modal="true" aria-label="Resultado da partida"><p className="eyebrow">{game.outcome.kind}</p><h2>{game.outcome.kind === 'Empate' ? 'Empate' : 'Vitória do Jogador ' + (game.outcome.winner + 1)}</h2>{game.outcome.kind !== 'Empate' && <p>Derrota do Jogador {game.outcome.winner === 0 ? 2 : 1}</p>}{rewardMessage && <p role="status">{rewardMessage}</p>}<div className="result-actions"><button className="primary" onClick={reset}>Jogar novamente</button>{onExit && <button onClick={exitToMenu}>Voltar ao menu</button>}</div></section></div>}
    {convergenceOpen && <ConvergenceDialog game={game} onClose={() => setConvergenceOpen(false)} onInspect={card => openCard(card, active.id)} onConfirm={send}/>}
    {resonanceGuide && <ResonanceGuide game={game} onClose={() => setResonanceGuide(false)}/>}
    {guide && <AffinityGuide onClose={() => setGuide(false)}/>}
    {detailInfo && <CardInspector info={detailInfo} onClose={closeDetail}/>}
  </main>
}
export default App





