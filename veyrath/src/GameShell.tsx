import { useCallback, useEffect, useState } from 'react'
import App from './App'
import { useAudio } from './audio/session'
import { createAiRandom, createGame } from './engine'
import type { AiDifficulty } from './engine/ai-difficulty'
import { InitiativeCeremony } from './components/decks/InitiativeCeremony'
import { DeckLibrary } from './components/decks/DeckLibrary'
import { DeckBuilder } from './components/decks/DeckBuilder'
import { DuelSetup } from './components/decks/DuelSetup'
import { CardInspector } from './components/cards/CardInspector'
import { cardInformation } from './components/cards/cardInformation'
import type { CardDefinition, GameState, PlayerId } from './types/game'
import type { DuelMode } from './types/duel'
import { readDecks, saveDecks, STORAGE_KEY } from './decks/storage'
import { newDeck, copyDeck, duplicateDeck, type SavedDeck } from './decks/types'
import { exportDeck, importDeck, parseDeck } from './decks/serialization'
import { MainMenu } from './components/visual/MainMenu'
import { VisualSettings, Credits } from './components/visual/VisualSettings'
import { Brand, Confirmation } from './components/visual/VisualPrimitives'
import { DeckCatalog } from './components/decks/DeckCatalog'
import { DEFAULT_VISUAL_SETTINGS, readVisualSettings, saveVisualSettings, type VisualSettings as Settings } from './visual/settings'
import { OFFICIAL_VISUAL_ART } from './visual/artwork'
import { MENU_OPTIONS, needsDraftConfirmation, protectsNavigation, type Screen } from './visual/navigation'
import './components/visual/visual.css'
import { deckValidation } from './decks/validation'
import './components/decks/decks.css'
import type { ProfileStorage } from './profiles/storage'
import { PROFILE_SELECTION_KEY } from './profiles/storage'
import type { ProfileMenuProps } from './components/visual/ProfileMenu'

export default function GameShell({storage = window.localStorage, profileMenu}:{storage?:ProfileStorage;profileMenu?:ProfileMenuProps}={}){
  const [loaded]=useState(()=>{try{return readDecks(storage)}catch(error){return {decks:[],error:String(error)}}})
  const [decks,setDecks]=useState(loaded.decks)
  const [storageError,setStorageError]=useState(loaded.error??'')
  const [message,setMessage]=useState('')
  const [visualLoaded]=useState(()=>{try{return readVisualSettings(storage)}catch{return {settings:{...DEFAULT_VISUAL_SETTINGS},error:'Armazenamento de preferências indisponível.'}}})
  const [settings,setSettings]=useState(visualLoaded.settings)
  const [visualError,setVisualError]=useState(visualLoaded.error)
  const [screen,setScreen]=useState<Screen>('menu')
  const audio = useAudio()
  useEffect(() => {
    if (screen !== 'duel') audio?.changeScene(screen === 'setup' || screen === 'initiative' ? 'preparation' : 'menu')
  }, [screen, audio])
  const [draft,setDraft]=useState<SavedDeck|null>(null)
  const [original,setOriginal]=useState('')
  const [leave,setLeave]=useState<Screen|null>(null)
  const [preferred,setPreferred]=useState<string>()
  const [duelMode,setDuelMode]=useState<DuelMode>('local')
  const [difficulty,setDifficulty]=useState<AiDifficulty>('guardiao')
  const [aiRandom]=useState(()=>{
    const seed=new Uint32Array(1)
    window.crypto.getRandomValues(seed)
    return createAiRandom(seed[0]??0)
  })
  const [duel,setDuel]=useState<{decks:readonly [SavedDeck,SavedDeck];mode:DuelMode;difficulty:AiDifficulty}|null>(null)
  const [duelGame,setDuelGame]=useState<GameState|null>(null)
  const [inspected,setInspected]=useState<CardDefinition|null>(null)
  const closeInspector=useCallback(()=>setInspected(null),[])
  const dirty=!!draft&&JSON.stringify(draft)!==original&&!draft.preset
  useEffect(()=>{
    if(!('needsSeed' in loaded)||!loaded.needsSeed)return
    try{if(storage.getItem(STORAGE_KEY)===null)saveDecks(storage,loaded.decks)}
    catch(error){queueMicrotask(()=>setStorageError('Falha ao gravar decks iniciais: '+String(error)))}
  },[loaded,storage])
  useEffect(()=>{
    if(!protectsNavigation(screen,dirty))return
    const protect=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    window.addEventListener('beforeunload',protect)
    return ()=>window.removeEventListener('beforeunload',protect)
  },[dirty,screen])
  function persist(next:SavedDeck[]){
    if(storageError){setMessage(storageError);return false}
    try{
      const current=readDecks(storage)
      if(current.error){setStorageError(current.error);setMessage(current.error);return false}
      if(JSON.stringify(current.decks)!==JSON.stringify(decks.map(d=>parseDeck(d,true)))){setMessage('Os decks foram alterados em outra aba. Recarregue antes de salvar.');return false}
      saveDecks(storage,next);setDecks(next);setMessage('Salvo.');return true
    }catch(error){setMessage('Falha ao salvar: '+String(error));return false}
  }
  function openEditor(deck:SavedDeck,isNew=false){setDraft(copyDeck(deck));setOriginal(isNew?'':JSON.stringify(deck));setMessage('');setScreen('editor')}
  function save(){
    if(!draft||draft.preset)return false
    if(!draft.name.trim()){setMessage('Informe um nome.');return false}
    const next={...draft,name:draft.name.trim(),updatedAt:new Date().toISOString()}
    const list=decks.some(d=>d.id===next.id)?decks.map(d=>d.id===next.id?next:d):[...decks,next]
    setMessage('Salvando…')
    if(!persist(list))return false
    setDraft(next);setOriginal(JSON.stringify(next));return true
  }
  function navigate(target:Screen){if(needsDraftConfirmation(screen,dirty,target)){setLeave(target);return}setScreen(target);setMessage('')}
  const cancelLeave=useCallback(()=>setLeave(null),[])
  function updateSettings(next:Settings){
    if(visualLoaded.error){setVisualError(visualLoaded.error+' Os dados salvos foram preservados.');return}
    setSettings(next)
    try{saveVisualSettings(storage,next);setVisualError(undefined)}
    catch(error){setVisualError('Falha ao salvar preferências: '+String(error))}
  }
  function download(deck:SavedDeck){try{const url=URL.createObjectURL(new Blob([exportDeck(deck)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='veyrath-'+deck.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(error){setMessage(String(error))}}
  async function upload(file:File){try{if(file.size>100_000)throw new Error('Arquivo muito grande.');const value=importDeck(await file.text());if(persist([...decks,value]))setMessage('Deck importado.')}catch(error){setMessage('Falha ao importar: '+String(error))}}
  function start(a:SavedDeck,b:SavedDeck){if(!deckValidation(a).valid||!deckValidation(b).valid)return;setDuel({decks:[copyDeck(a),copyDeck(b)],mode:duelMode,difficulty:duelMode==='ai'?difficulty:'guardiao'});setDuelGame(null);setScreen('initiative')}
  function beginDuel(startingPlayer:PlayerId){
    if(!duel)return
    const game=createGame(
      [duel.decks[0].main,duel.decks[1].main],
      Math.random,
      [duel.decks[0].convergence,duel.decks[1].convergence],
      startingPlayer,
    )
    setDuelGame(game)
    setScreen('duel')
  }
  function returnToInitiative(){setDuelGame(null);setScreen('initiative')}
  function returnToMenu(){setDuel(null);setDuelGame(null);setScreen('menu')}
  if(screen==='initiative'&&duel){
    return <InitiativeCeremony mode={duel.mode} settings={settings} random={Math.random} onStart={beginDuel} onExit={returnToMenu}/>
  }
  if(screen==='duel'&&duel&&duelGame){
    return <App initialGame={duelGame} mode={duel.mode} difficulty={duel.difficulty} aiRandom={aiRandom}
      onRestart={returnToInitiative} onExit={returnToMenu} visualSettings={settings}/>
  }
  return <main className={'db-shell vx-shell'+(screen==='menu'?' vx-shell-menu':'')+(screen==='setup'&&duelMode==='local'?' vx-shell-local-setup':'')} data-reduced-motion={settings.reducedMotion?'true':'false'}>
    {screen!=='menu'&&<header className="db-header vx-header"><button className="vx-home" aria-label="Voltar ao menu" onClick={()=>navigate('menu')}><Brand compact/></button>{screen==='setup'&&duelMode==='local'&&<div className="db-setup-breadcrumb" aria-label="Caminho de navegação">MENU <span>/</span> DUELO LOCAL <span>/</span> <strong>PREPARAÇÃO DO DUELO</strong></div>}<nav aria-label="Navegação global"><button onClick={()=>navigate('menu')}>Menu</button>{MENU_OPTIONS.map(option=><button key={option.screen} aria-current={screen===option.screen?'page':undefined} onClick={()=>{if(option.screen==='setup')setPreferred(undefined);navigate(option.screen)}}>{option.label}</button>)}</nav></header>}
    {storageError&&<p className="db-error" role="alert">{storageError}</p>}{message&&<p className="db-message" role="status">{message}</p>}
    {screen==='menu'&&<MainMenu profileMenu={profileMenu} settings={settings} backgroundUrl={OFFICIAL_VISUAL_ART.menu.background} brandUrl={OFFICIAL_VISUAL_ART.menu.brand} onNavigate={target=>{if(target==='setup'){setPreferred(undefined);setDuelMode('local')}navigate(target)}} onStartMode={selectedMode=>{setPreferred(undefined);setDuelMode(selectedMode);navigate('setup')}}/>}
    {screen==='catalog'&&<div className="vx-catalog-page"><DeckCatalog onInspect={setInspected}/></div>}
    {screen==='settings'&&<VisualSettings settings={settings} onChange={updateSettings} error={visualError}/>}
    {screen==='credits'&&<Credits/>}
    {screen==='library'&&<DeckLibrary decks={decks} onOpen={openEditor} onCreate={name=>openEditor(newDeck(name),true)} onDuplicate={deck=>{const copy=duplicateDeck(deck);if(persist([...decks,copy]))openEditor(copy)}} onDelete={deck=>{if(!deck.preset&&window.confirm('Excluir '+deck.name+'?'))persist(decks.filter(d=>d.id!==deck.id))}} onExport={download} onImport={upload} onDuel={deck=>{setPreferred(deck.id);setDuelMode('local');setScreen('setup')}}/>}
    {screen==='editor'&&draft&&<><div className="db-editor-header"><button onClick={()=>navigate('library')}>← Meus Decks</button><label>Nome<input aria-label="Nome do deck" disabled={!!draft.preset} maxLength={100} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>Descrição<input aria-label="Descrição do deck" disabled={!!draft.preset} maxLength={1000} value={draft.description??''} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><span className={deckValidation(draft).valid?'db-good':'db-warn'}>{deckValidation(draft).valid?'Deck válido':'Rascunho'}</span><span>{draft.preset?'Predefinido':dirty?'Alterações não salvas':'Salvo'}</span><button className="primary" disabled={!!draft.preset||!dirty||!!storageError} onClick={save}>Salvar</button>{draft.preset&&<button onClick={()=>openEditor(duplicateDeck(draft),true)}>Personalizar cópia</button>}</div><DeckBuilder deck={draft} onChange={setDraft} onInspect={setInspected} readonly={!!draft.preset}/></>}
    {screen==='setup'&&<DuelSetup decks={decks} preferred={preferred} mode={duelMode} difficulty={difficulty} storage={storage} selectionKey={PROFILE_SELECTION_KEY}
      onDifficultyChange={setDifficulty} onStart={start}/>}
    {leave&&<Confirmation title="Alterações não salvas" onClose={cancelLeave}><p>Deseja salvar o deck antes de sair?</p><button onClick={()=>{if(save()){setScreen(leave);setLeave(null)}}}>Salvar e sair</button><button onClick={()=>{setScreen(leave);setLeave(null);setDraft(null)}}>Descartar alterações e sair</button><button onClick={cancelLeave}>Continuar editando</button></Confirmation>}
    {inspected&&<CardInspector info={cardInformation(inspected)} onClose={closeInspector}/>}
  </main>
}
