/// <reference types="node" />
import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { alpha002 } from '../src/cards/alpha002'
import { newCreatures } from '../src/cards/newCreatures'
import { ConvergenceDialog } from '../src/components/ConvergenceDialog'
import { alpha, definition } from '../src/cards/alpha'
import { artworkSources, factionArtwork, officialArtByCard, officialFrameByFaction, assetRegistryErrors, officialCardFiles, officialFrameFiles, officialConvergenceFrame, officialConvergenceFrameFile, resolveAssetRegistry } from '../src/cards/artwork'
import { CardBack, CardControl, CardFace } from '../src/components/cards/Card'
import { subscribeCardPreviewDismiss } from '../src/components/cards/cardPreviewDismiss'
import { CombatEstimate } from '../src/components/cards/AffinityInfo'
import { previewCreatureAttack } from '../src/engine/combat/preview'
import { ResonanceGuide } from '../src/components/ResonanceGuide'
import { rewardResonance } from '../src/engine/resources/resonance'
import { CardInspector } from '../src/components/cards/CardInspector'
import { cardInformation, factionIdentity, kindLabel } from '../src/components/cards/cardInformation'
import { createGame } from '../src/engine'
import type { Creature } from '../src/types/game'

describe('Veyrath Card Art Integration 0.3.2', () => {
  it('renderiza as 25 cartas com nome, identidade, tipo, custo e ilustração', () => {
    for (const card of alpha) {
      const markup = renderToStaticMarkup(<CardFace info={cardInformation(card)} variant="detail"/>)
      expect(markup).toContain(card.name)
      expect(markup).toContain('data-card-id="' + card.id + '"')
      expect(markup).toContain('data-faction="' + card.faction + '"')
      expect(markup).toContain('data-kind="' + card.kind + '"')
      expect(markup).toContain(kindLabel[card.kind])
      expect(markup).toContain('Essência ' + card.cost)
      expect(markup).toContain(officialArtByCard[card.id])
      expect(markup).toContain('vc-official-image')
      expect(markup).not.toContain('vc-frame')
    }
    expect(alpha).toHaveLength(25)
  })
  it('atribui identidade distinta às cinco facções', () => {
    expect(Object.keys(factionIdentity)).toHaveLength(5)
    expect(new Set(Object.values(factionIdentity).map(identity => identity.icon)).size).toBe(5)
    expect(new Set(Object.values(factionArtwork)).size).toBe(5)
  })
  it('distingue criaturas, magias e armadilhas e mostra atributos só para criaturas', () => {
    for (const card of alpha) {
      const info = cardInformation(card)
      const markup = renderToStaticMarkup(<CardFace info={info} variant="field"/>)
      expect(markup).toContain('vc-kind-' + card.kind)
      if (card.kind === 'creature') {
        expect(info.stats?.originalAttack).toBe(card.attack)
        expect(info.stats?.maxResistance).toBe(card.resistance)
        expect(markup).toContain('vc-stats')
      } else {
        expect(info.stats).toBeUndefined()
        expect(markup).not.toContain('vc-stats')
        expect(markup).toContain('vc-official-image')
      }
    }
  })
  it('mantém todas as descrições oficiais e mostra condições, limites e custos adicionais', () => {
    for (const card of alpha) {
      const info = cardInformation(card)
      expect(info.description).toContain(card.kind === 'creature' ? card.ability.description : card.description)
      expect(info.conditions.length).toBeGreaterThan(0)
      expect(info.limit).not.toBe('')
      if (card.kind === 'creature') expect(info.abilityName).toBe(card.ability.name)
    }
    const discharge = cardInformation(definition('alpha-015'))
    expect(discharge.additionalCosts).toEqual(['2 Ressonâncias'])
    expect(discharge.limit).toContain('1 ativação')
    expect(cardInformation(definition('alpha-003')).description).toContain('Ruptura')
  })
  it('apresenta atributos originais e atuais, escudos, efeitos positivos, negativos e bloqueio sem alterar estado', () => {
    const game = createGame(undefined, () => 0)
    const card = definition('alpha-008')
    const creature: Creature = { id: 'fixture', definitionId: card.id, resistance: 900, maxResistance: 1300, summonedTurn: 0, attacked: true,
      modifiers: [
        { kind: 'attack', amount: 600, expiresTurn: 3, negative: false, removable: true },
        { kind: 'attack', amount: -200, expiresTurn: 3, negative: true, removable: true },
        { kind: 'shield', amount: 250, expiresTurn: null, negative: false, removable: true },
        { kind: 'abilityBlock', expiresTurn: 3, negative: true, removable: true },
      ] }
    game.players[0].creatures[0] = creature
    const before = JSON.stringify(game)
    const info = cardInformation(card, { game, owner: 0, creature })
    expect(info.stats).toEqual({ originalAttack: 900, currentAttack: 1300, resistance: 900, maxResistance: 1300, originalResistance: 1300 })
    expect(info.dynamic?.shield).toBe(250)
    expect(info.dynamic?.blocked).toBe(true)
    expect(info.dynamic?.attackStatus).toBe('Ataque utilizado')
    expect(info.dynamic?.modifiers.join(' ')).toContain('ATQ -200')
    const markup = renderToStaticMarkup(<CardInspector info={info} onClose={() => undefined}/>)
    expect(markup).toContain('Bloqueio')
    expect(markup).toContain('ATQ +600')
    expect(markup).toContain('ATQ -200')
    expect(markup).toContain('250')
    expect(JSON.stringify(game)).toBe(before)
  })
  it('mostra custo dinâmico dimensional sem alterar custo original', () => {
    const game = createGame(undefined, () => 0)
    game.dimension = { id: 'dimension', definitionId: 'alpha-020', owner: 0 }
    const info = cardInformation(definition('alpha-016'), { game, owner: 0, useEffectiveCost: true })
    expect(info.cost).toBe(1)
    expect(info.originalCost).toBe(2)
    expect(renderToStaticMarkup(<CardFace info={info} variant="field"/>)).toContain('vc-live-cost')
  })
  it('seleciona ilustração própria opcional com fallback original da facção e evita duplicação', () => {
    const card = definition('alpha-001')
    expect(artworkSources(card)).toEqual([factionArtwork.Primordial])
    expect(artworkSources(card, { [card.id]: '/artwork/tharok.jpg' })).toEqual(['/artwork/tharok.jpg', factionArtwork.Primordial])
    expect(artworkSources(card, { [card.id]: factionArtwork.Primordial })).toEqual([factionArtwork.Primordial])
  })
  it('o verso não contém identidade, facção, tipo nem dados do catálogo', () => {
    const markup = renderToStaticMarkup(<CardBack/>)
    expect(markup).toContain('Carta oculta')
    expect(markup).not.toContain('data-card-id')
    expect(markup).not.toContain('data-faction')
    expect(markup).not.toContain('data-kind')
    expect(markup).not.toContain('Inspecionar')
    for (const card of alpha) expect(markup).not.toContain(card.name)
  })
  it('oferece inspeção independente da ativação, mesmo em carta sem ação permitida', () => {
    const info = cardInformation(definition('alpha-001'))
    const markup = renderToStaticMarkup(<CardControl info={info} onInspect={() => undefined} disabled/>)
    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain('aria-label="Inspecionar Tharok, Presa Selvagem"')
    expect(markup).toContain('vc-inspect')
    expect(renderToStaticMarkup(<CardInspector info={info} onClose={() => undefined}/>)).toContain('aria-modal="true"')
  })
})

describe('Prévia da carta', () => {
  it('compartilha listeners globais e os remove após a última prévia ativa', () => {
    const target = new EventTarget()
    const add = vi.spyOn(target, 'addEventListener')
    const remove = vi.spyOn(target, 'removeEventListener')
    const first = vi.fn()
    const second = vi.fn()
    const releaseFirst = subscribeCardPreviewDismiss(first, target)
    const releaseSecond = subscribeCardPreviewDismiss(second, target)

    expect(add).toHaveBeenCalledTimes(3)
    target.dispatchEvent(new Event('scroll'))
    expect(first).toHaveBeenCalledOnce()
    expect(second).toHaveBeenCalledOnce()
    releaseFirst()
    expect(remove).not.toHaveBeenCalled()
    releaseSecond()
    releaseSecond()
    expect(remove).toHaveBeenCalledTimes(3)
    target.dispatchEvent(new Event('scroll'))
    expect(first).toHaveBeenCalledOnce()
    expect(second).toHaveBeenCalledOnce()
  })
})

describe('Registro de artes oficiais', () => {
  it('associa os IDs a arquivos únicos e as cinco molduras a facções', () => {
    expect(assetRegistryErrors).toEqual([])
    expect(Object.keys(officialArtByCard).sort()).toEqual([...alpha, ...alpha002, ...newCreatures].map(card => card.id).sort())
    expect(new Set(Object.values(officialArtByCard)).size).toBe(alpha.length + alpha002.length + newCreatures.length)
    expect(Object.keys(officialFrameByFaction)).toHaveLength(5)
    expect(new Set(Object.values(officialFrameByFaction)).size).toBe(5)
    for (const card of alpha) {
      const file = officialCardFiles[card.id as keyof typeof officialCardFiles]
      expect(file).toBe((card.kind === 'creature' ? 'creatures/' : 'Spells/') + card.name + '.webp')
      const bytes = readFileSync(resolve('src/art', file))
      expect(bytes.subarray(0,4).toString()).toBe('RIFF')
      expect(bytes.subarray(8,12).toString()).toBe('WEBP')
    }
    for (const file of Object.values(officialFrameFiles)) {
      expect(readFileSync(resolve('src/art', file)).subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a')
    }
  })
  it('detecta arquivo ausente, chave ausente e caminho duplicado sem escolher arte incorreta', () => {
    const result = resolveAssetRegistry({ a: 'same.webp', b: 'same.webp', c: 'missing.webp', extra: 'x.webp' }, {
      '../art/same.webp': '/same.webp',
    }, ['a','b','c','d'])
    expect(result.urls).toEqual({})
    expect(result.errors).toHaveLength(5)
    expect(result.errors.join(' ')).toContain('Associação duplicada')
    expect(result.errors.join(' ')).toContain('Arquivo ausente')
    expect(result.errors.join(' ')).toContain('Sem associação')
    expect(result.errors.join(' ')).toContain('Identificador desconhecido')
  })
  it('usa a renderização em camadas e a moldura quando a arte completa está ausente', () => {
    const info = cardInformation(definition('alpha-001'))
    const markup = renderToStaticMarkup(<CardFace info={{...info, fullArt: undefined}} variant="detail"/>)
    expect(markup).toContain(factionArtwork.Primordial)
    expect(markup).toContain(officialFrameByFaction.Primordial)
    expect(markup).toContain('Regeneração Selvagem')
    expect(markup).toContain('vc-stats')
    expect(markup).not.toContain('vc-official-image')
  })
  it('renderiza a mesma arte completa em todos os contextos sem moldura extra', () => {
    const info = cardInformation(definition('alpha-009'))
    for (const variant of ['hand','field','zone','detail','preview','support'] as const) {
      const markup = renderToStaticMarkup(<CardFace info={info} variant={variant}/>)
      expect(markup).toContain('vc-' + variant)
      expect(markup).toContain(info.fullArt)
      expect(markup).not.toContain('vc-frame')
      expect(markup).not.toContain('vc-effect')
    }
    const inspected = renderToStaticMarkup(<CardInspector info={info} onClose={() => undefined}/>)
    expect(inspected).toContain(info.description)
    expect(inspected).toContain('Regras atuais')
  })
})


describe('Informação de afinidade', () => {
  it('mostra perfil separado das habilidades e mantém o verso oculto', () => {
    const info = cardInformation(definition('alpha-003'))
    const markup = renderToStaticMarkup(<CardInspector info={info} onClose={() => {}}/>)
    expect(markup).toContain('Vantagem sobre Tecnológica')
    expect(markup).toContain('Vulnerável a Celestial')
    expect(markup).toContain(info.description)
    expect(renderToStaticMarkup(<CardBack/>)).not.toContain('Afinidade')
  })

  it('apresenta os estados de combate com texto, sem depender da cor', () => {
    const attacker: Creature = { id:'attack', definitionId:'alpha-003', resistance:2600,maxResistance:2600,summonedTurn:1,attacked:false }
    for (const [id,relation,label] of [['alpha-009','advantage','Vantagem de facção'],['alpha-004','neutral','Combate neutro'],['alpha-010','disadvantage','Vulnerabilidade natural']]) {
      const defender: Creature = { id:'defender', definitionId:id, resistance:1000,maxResistance:1000,summonedTurn:1,attacked:false }
      const game=createGame()
      game.players[1].creatures[0]=defender
      const preview = previewCreatureAttack(game,attacker,defender)
      const info = cardInformation(definition(id),{ creature:defender })
      info.combat=preview
      const badge=renderToStaticMarkup(<CardControl info={info} variant="field" onInspect={()=>{}}/>)
      expect(badge).toContain('data-relation="'+relation+'"')
      expect(badge).toContain(label)
      const text=renderToStaticMarkup(<CombatEstimate preview={preview}/>)
      expect(text).toContain('Efeitos ocultos podem alterar o resultado.')
      expect(text).toContain('Destruição estimada')
      expect(text).toContain(relation==='advantage' ? '+15%' : 'bônus +0')
    }
  })

  it('mostra Choque de Forças e as perdas estimadas das duas criaturas sem revelar o suporte', () => {
    const game = createGame()
    const attacker: Creature = { id:'attack', definitionId:'alpha-003', resistance:1200, maxResistance:2600,
      summonedTurn:1, attacked:false }
    const defender: Creature = { ...attacker,id:'defender',resistance:1100 }
    game.players[0].creatures[0] = attacker
    game.players[1].creatures[0] = defender
    game.players[1].support[0] = {id:'hidden',definitionId:'alpha-023',placedTurn:1,order:0}
    const preview = previewCreatureAttack(game,attacker,defender)
    const markup = renderToStaticMarkup(<CombatEstimate preview={preview}/>)
    for (const text of ['Choque de Forças','Dano ofensivo 1200','Dano de Retorno 1200',
      'RES da defensora: 1100 → 0','RES da atacante: 1200 → 0','Destruição mútua estimada']) {
      expect(markup).toContain(text)
    }
    expect(markup).not.toContain(definition('alpha-023').name)
    expect(markup).not.toContain('hidden')
  })

  it('explica superioridade, retorno integral e empate com os valores estimados pelo motor', () => {
    const game = createGame(undefined, () => 0)
    const attacker: Creature = { id:'attacker', definitionId:'alpha-004', resistance:2600, maxResistance:2600,
      summonedTurn:1, attacked:false, modifiers:[{kind:'attack',amount:1700,expiresTurn:null,negative:false,removable:true}] }
    const defender: Creature = { id:'defender', definitionId:'alpha-005', resistance:2200, maxResistance:2200,
      summonedTurn:1, attacked:false, modifiers:[{kind:'attack',amount:1200,expiresTurn:null,negative:false,removable:true}] }
    game.players[0].creatures[0] = attacker
    game.players[1].creatures[0] = defender
    let text = renderToStaticMarkup(<CombatEstimate preview={previewCreatureAttack(game,attacker,defender)}/>)
    expect(text).toContain('Prévia de combate · estimativa')
    expect(text).toContain('ATQ 2200 × 2400')
    expect(text).toContain('Seu ATQ é menor: a atacante pode receber 2400 de Dano de Retorno e ficar com 200 de RES.')
    expect(text).toContain('Destruição estimada da defensora')
    attacker.modifiers![0] = {kind:'attack',amount:1900,expiresTurn:null,negative:false,removable:true}
    text = renderToStaticMarkup(<CombatEstimate preview={previewCreatureAttack(game,attacker,defender)}/>)
    expect(text).toContain('ATQs iguais: cada criatura causa metade')
    expect(text).toContain('RES da atacante: 2600 → 1400')
    attacker.modifiers![0] = {kind:'attack',amount:2000,expiresTurn:null,negative:false,removable:true}
    text = renderToStaticMarkup(<CombatEstimate preview={previewCreatureAttack(game,attacker,defender)}/>)
    expect(text).toContain('Seu ATQ é maior: a atacante não recebe Dano de Retorno.')
  })

  it('mostra afinidade, proteção e escudos públicos sem consultar armadilhas ou mutar a partida', () => {
    const game = createGame(undefined, () => 0)
    const attacker: Creature = { id:'attacker', definitionId:'alpha-003', resistance:2600,maxResistance:2600,
      summonedTurn:1,attacked:false, modifiers:[{kind:'shield',amount:100,expiresTurn:null,negative:false,removable:true}] }
    const defender: Creature = { id:'defender', definitionId:'alpha-007', resistance:1000,maxResistance:1000,
      summonedTurn:1,attacked:false, modifiers:[{kind:'shield',amount:300,expiresTurn:null,negative:false,removable:true}] }
    game.players[0].creatures[0] = attacker
    game.players[1].creatures[0] = defender
    game.players[1].creatures[1] = {id:'guard',definitionId:'alpha-011',resistance:1500,maxResistance:1500,summonedTurn:1,attacked:false}
    game.players[1].support[0] = {id:'secret',definitionId:'alpha-023',placedTurn:1,order:0}
    const before = JSON.stringify(game)
    const text = renderToStaticMarkup(<CombatEstimate preview={previewCreatureAttack(game,attacker,defender)}/>)
    expect(text).toContain('Vantagem de facção +15%')
    expect(text).toContain('proteção da defensora 200 · escudo 300')
    expect(text).toContain('escudo da atacante 100')
    expect(text).toContain('Efeitos ocultos podem alterar o resultado.')
    expect(text).not.toContain('Protocolo de Emergência')
    expect(text).not.toContain('secret')
    expect(JSON.stringify(game)).toBe(before)
    game.players[1].support[0] = {id:'different-secret',definitionId:'alpha-021',placedTurn:1,order:0}
    expect(renderToStaticMarkup(<CombatEstimate preview={previewCreatureAttack(game,attacker,defender)}/>)).toBe(text)
  })

  it('exibe as descrições oficiais atualizadas no catálogo e no Card Inspector', () => {
    const expected = [
      ['alpha-026', 'inclusive por Dano de Retorno'],
      ['alpha-029', 'inclusive por Dano de Retorno'],
      ['alpha-031', 'inclusive por Dano de Retorno'],
      ['alpha-033', 'reduza esse dano em até 300 pontos'],
    ] as const
    for (const [id, text] of expected) {
      const info = cardInformation(definition(id))
      expect(info.description).toContain(text)
      expect(renderToStaticMarkup(<CardInspector info={info} onClose={() => {}}/>)).toContain(text)
    }
  })
})

it('guia de Ressonância exibe saldos e limites do turno sem revelar cartas ocultas', () => {
  const game = createGame(undefined,()=>0)
  game.players[1].support[0] = { id:'private',definitionId:'alpha-025',placedTurn:1,order:0 }
  rewardResonance(game,0,'combatKill')
  rewardResonance(game,1,'trapResolved')
  const before=JSON.stringify(game)
  const markup=renderToStaticMarkup(<ResonanceGuide game={game} onClose={()=>{}}/>)
  expect(markup.match(/data-used="true"/g)).toHaveLength(2)
  expect(markup.match(/data-used="false"/g)).toHaveLength(6)
  expect(markup).toContain('Sacrifício voluntário')
  expect(markup).not.toContain('alpha-025')
  expect(markup).not.toContain('private')
  expect(JSON.stringify(game)).toBe(before)
})

describe('Alpha 002 — apresentação de Convergência', () => {
  it('renderiza dez híbridos com arte oficial, duas facções e custos separados', () => {
    for (const hybrid of alpha002) {
      const info = cardInformation(hybrid)
      const face = renderToStaticMarkup(<CardFace info={info} variant="detail"/>)
      expect(face).toContain(hybrid.name)
      expect(face).toContain(hybrid.factions.join(' + '))
      expect(face).toContain('Épica')
      expect(face).toContain('3 Essências e 2 Ressonâncias')
      expect(face).toContain('vc-official-image')
      expect(face).toContain(info.fullArt)
      expect(face).not.toContain('vc-optional-frame')
      expect(face).not.toContain('vc-effect')
      const inspector = renderToStaticMarkup(<CardInspector info={info} onClose={()=>{}}/>)
      expect(inspector).toContain('Fusão Dimensional')
      expect(inspector).toContain('Vantagem sobre')
      expect(inspector).toContain('Vulnerável a')
    }
  })
  it('painel contém somente deck do jogador ativo e apresenta receita indisponível fora da fase', () => {
    const game = createGame(undefined,()=>0,[['alpha-026'],['alpha-035']])
    const before=JSON.stringify(game)
    const markup=renderToStaticMarkup(<ConvergenceDialog game={game} onClose={()=>{}} onInspect={()=>{}} onConfirm={()=>{}}/>)
    expect(markup).toContain('Morvath')
    expect(markup).not.toContain('Aethyra')
    expect(markup).toContain('Realize a Fusão na fase de Convergência própria.')
    expect(JSON.stringify(game)).toBe(before)
  })
})

it('mapeia os dez arquivos de Convergence e a moldura independente sem duplicação', () => {
  expect(officialConvergenceFrame).toBeTruthy()
  expect(readFileSync(resolve('src/art', officialConvergenceFrameFile)).subarray(8,12).toString()).toBe('WEBP')
  for (const card of alpha002) {
    const path = officialCardFiles[card.id as keyof typeof officialCardFiles]
    expect(path).toBe('Convergence/' + card.name + '.webp')
    expect(readFileSync(resolve('src/art',path)).subarray(8,12).toString()).toBe('WEBP')
    expect(officialArtByCard[card.id]).toBeTruthy()
  }
})
it('fallback híbrido utiliza a própria identidade e moldura convergente quando a arte falha', () => {
  const info=cardInformation(definition('alpha-026'))
  const face=renderToStaticMarkup(<CardFace info={{...info,fullArt:undefined}} variant="detail"/>)
  expect(face).toContain('data-artwork="provisional"')
  expect(face).toContain(officialConvergenceFrame)
  expect(face).toContain(info.abilityName)
  expect(face).not.toContain('vc-official-image')
  expect(face).not.toContain(factionArtwork.Primordial)
})
it('híbrido oficial em campo mantém ATQ, RES, escudo e bloqueio no painel dinâmico',()=>{
  const game=createGame(undefined,()=>0)
  const creature:Creature={id:'hybrid',definitionId:'alpha-027',resistance:1800,maxResistance:2800,summonedTurn:0,attacked:false,modifiers:[
    {kind:'attack',amount:600,expiresTurn:null,negative:false,removable:true},
    {kind:'shield',amount:500,expiresTurn:null,negative:false,removable:true},
    {kind:'abilityBlock',expiresTurn:2,negative:true,removable:true}]}
  game.players[0].creatures[0]=creature
  const info=cardInformation(definition('alpha-027'),{game,owner:0,creature})
  const face=renderToStaticMarkup(<CardFace info={info} variant="field"/>)
  for(const expected of ['vc-official-image','vc-live-panel','2800','1800','ESC 500','Bloqueada','+600']) expect(face).toContain(expected)
  expect(face).not.toContain('vc-optional-frame')
})
