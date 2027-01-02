import { describe,it,expect } from 'vitest'
import { newDeck, duplicateDeck, copyDeck } from '../src/decks/types'
import { changeDeck, deckValidation, inclusionError } from '../src/decks/validation'
import { initialDecks } from '../src/decks/presets'
import { readDecks, saveDecks, STORAGE_KEY, type DeckStorage } from '../src/decks/storage'
import { exportDeck, importDeck, parseDeck } from '../src/decks/serialization'
import { deckStatistics, compatibility } from '../src/decks/statistics'
import { defaultFilters, filteredCards } from '../src/decks/catalog'
import { createGame,execute } from '../src/engine'
import { experimentalDecks } from '../src/cards/alpha'
import { alpha002 } from '../src/cards/alpha002'

class Memory implements DeckStorage {
  value:string|null=null
  fail=false
  getItem(key:string){expect(key).toBe(STORAGE_KEY);return this.value}
  setItem(key:string,value:string){expect(key).toBe(STORAGE_KEY);if(this.fail)throw new Error('Quota');this.value=value}
}
describe('Construção e gerenciamento',()=>{
  it('cria rascunho vazio, nome, schema e identidade independente',()=>{
    const a=newDeck(' Meu deck '),b=newDeck('Meu deck')
    expect(a.name).toBe('Meu deck');expect(a.id).not.toBe(b.id)
    expect(a.main).toEqual([]);expect(a.convergence).toEqual([])
    expect(deckValidation(a).errors[0].code).toBe('incomplete')
  })
  it('separa cartas, limita cópias e permite remoção sem mutação',()=>{
    let d=newDeck('Teste')
    for(let i=0;i<4;i++)d=changeDeck(d,'alpha-001',1)
    expect(d.main).toHaveLength(3)
    d=changeDeck(d,'alpha-026',1);expect(changeDeck(d,'alpha-026',1)).toBe(d)
    expect(d.convergence).toEqual(['alpha-026'])
    expect(changeDeck(d,'inexistente',1)).toBe(d)
    const next=changeDeck({...d,featured:'alpha-026'},'alpha-026',-1)
    expect(next.featured).toBeUndefined();expect(d.convergence).toHaveLength(1)
  })
  it('deck misto completo e dez híbridos preservam os limites',()=>{
    let d=newDeck('Misto')
    for(const id of experimentalDecks[0])d=changeDeck(d,id,1)
    for(const c of alpha002)d=changeDeck(d,c.id,1)
    expect(deckValidation(d).valid).toBe(true);expect(d.main).toHaveLength(20);expect(d.convergence).toHaveLength(10)
    expect(inclusionError(d,'alpha-006')).toContain('cheio')
    expect(changeDeck(d,'alpha-006',1)).toBe(d)
  })
  it('duplicação e descarte de edição não alteram preset',()=>{
    const original=initialDecks()[0],copy=duplicateDeck(original)
    expect(copy.id).not.toBe(original.id);expect(copy.preset).toBeUndefined()
    expect(copy.main).toEqual(original.main);expect(copy.main).not.toBe(original.main)
    const draft=changeDeck({...copyDeck(original),name:'Renomeado'},original.main[0],-1)
    expect(draft.main).toHaveLength(19);expect(original.main).toHaveLength(20)
  })
})
describe('Persistência e JSON',()=>{
  it('semeia presets, salva e recarrega rascunhos; exclusão preserva outros',()=>{
    const storage=new Memory(),start=readDecks(storage)
    expect(start.needsSeed).toBe(true)
    const custom=changeDeck(newDeck('Personalizado'),'alpha-001',1)
    saveDecks(storage,[...start.decks,custom])
    const loaded=readDecks(storage);expect(loaded.decks).toHaveLength(3)
    expect(loaded.decks[2].main).toEqual(['alpha-001'])
    saveDecks(storage,loaded.decks.filter(d=>d.id!==custom.id))
    expect(readDecks(storage).decks).toHaveLength(2)
  })
  it('dados corrompidos e schema futuro preservam bytes',()=>{
    const storage=new Memory()
    for(const raw of ['{malformado',JSON.stringify({schema:2,decks:[]})]){
      storage.value=raw;expect(readDecks(storage).error).toBeTruthy();expect(storage.value).toBe(raw)
    }
  })
  it('falha de gravação preserva último estado salvo',()=>{
    const storage=new Memory();saveDecks(storage,initialDecks());const before=storage.value
    storage.fail=true;expect(()=>saveDecks(storage,[])).toThrow('Quota');expect(storage.value).toBe(before)
  })
  it('round-trip importa rascunho com novo ID, exportação contém somente referências',()=>{
    const d=changeDeck(changeDeck(newDeck('Draft'),'alpha-026',1),'alpha-001',1)
    const raw=exportDeck(d), imported=importDeck(raw)
    expect(imported.id).not.toBe(d.id);expect(imported.main).toEqual(d.main);expect(imported.convergence).toEqual(d.convergence)
    expect(raw).not.toContain('attack');expect(raw).not.toContain('webp')
    expect(importDeck(exportDeck(initialDecks()[0])).preset).toBeUndefined()
  })
  it('rejeita schema, identificadores, tipo, cópias e conteúdo externo',()=>{
    const d=newDeck('D')
    for(const invalid of [{...d,schema:2},{...d,main:['unknown']},{...d,main:['alpha-026']},{...d,convergence:['alpha-001']},{...d,main:Array(4).fill('alpha-001')},{...d,convergence:['alpha-026','alpha-026']},{...d,rules:{}},{...d,featured:'alpha-001'}])expect(()=>parseDeck(invalid)).toThrow()
    expect(()=>importDeck('no JSON')).toThrow()
  })
})
describe('Pesquisa, estatística e duelo',()=>{
  it('pesquisa sem acento e por habilidade, filtros híbridos e ordenação estável',()=>{
    const d=newDeck('D')
    expect(filteredCards(d,{...defaultFilters,query:'dragao'}).map(c=>c.id)).toContain('alpha-026')
    expect(filteredCards(d,{...defaultFilters,query:'predacao corrompida'}).map(c=>c.id)).toEqual(['alpha-026'])
    const filtered=filteredCards(d,{...defaultFilters,type:'convergence',factions:['Primordial'],rarity:'Épica',sort:'id'})
    expect(filtered.map(c=>c.id)).toEqual(['alpha-026','alpha-027','alpha-028','alpha-029','art-146','art-147','art-151','art-152'])
  })
  it('curva, médias e facções consideram cópias; híbridos são separados',()=>{
    const d={...newDeck('D'),main:['alpha-002','alpha-002','alpha-005','alpha-016'],convergence:['alpha-026']}
    const stats=deckStatistics(d)
    expect(stats.curve).toEqual({2:1,3:3});expect(stats.types).toEqual({creature:3,spell:1,trap:0,convergence:1})
    expect(stats.factions).toEqual({Primordial:3,Abissal:1});expect(stats.hybrids).toEqual({'Primordial + Abissal':1})
    expect(stats.averageAttack).toBe((800+800+1200)/3)
    expect(compatibility(d)[0].status).toBe('compatible')
    expect(compatibility({...d,main:['alpha-001','alpha-005']})[0].status).toBe('partial')
    expect(compatibility({...d,main:[]})[0].status).toBe('missing')
    expect(deckStatistics(newDeck('Vazio')).averageResistance).toBe(0)
  })
  it('ausência de criaturas é aviso e não impede deck legal',()=>{
    const d={...newDeck('Magias'),main:['alpha-016','alpha-017','alpha-018','alpha-019','alpha-020','alpha-021','alpha-022'].flatMap(id=>[id,id,id]).slice(0,20),convergence:['alpha-026']}
    expect(deckValidation(d).valid).toBe(true);expect(deckValidation(d).warnings).toHaveLength(2)
  })
  it('duelo com mesmo deck escolhido usa instâncias independentes e não altera listas salvas',()=>{
    const d={...initialDecks()[0],convergence:['alpha-026']}
    const before=JSON.stringify(d)
    const game=createGame([d.main,d.main],()=>0.3,[d.convergence,d.convergence])
    expect(game.players[0].hand).toHaveLength(5);expect(game.players[1].deck).toHaveLength(15)
    expect(game.players[0].convergence[0].definitionId).toBe('alpha-026')
    expect(game.players[0].convergence[0].id).not.toBe(game.players[1].convergence[0].id)
    expect(new Set(game.players.flatMap(p=>[...p.hand,...p.deck,...p.convergence]).map(c=>c.id)).size).toBe(42)
    execute(game,{type:'advance'});expect(JSON.stringify(d)).toBe(before)
    expect(()=>createGame([[],d.main])).toThrow()
  })
})
