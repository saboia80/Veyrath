import { describe,it,expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { DeckBuilder } from '../src/components/decks/DeckBuilder'
import { DeckLibrary } from '../src/components/decks/DeckLibrary'
import { DuelSetup } from '../src/components/decks/DuelSetup'
import { initialDecks } from '../src/decks/presets'
import { newDeck } from '../src/decks/types'
import { officialArtByCard } from '../src/cards/artwork'
describe('Deck Builder — interface',()=>{
  it('catálogo de artes oficiais e limites de um rascunho vazio',()=>{
    const deck=newDeck('Vazio')
    const markup=renderToStaticMarkup(<DeckBuilder deck={deck} onChange={()=>{}} onInspect={()=>{}}/>)
    expect((markup.match(/data-catalog-card=/g)??[]).length).toBe(Object.keys(officialArtByCard).length)
    for(const url of Object.values(officialArtByCard))expect(markup).toContain(url)
    expect(markup).toContain('0/20');expect(markup).toContain('0/10')
    expect(markup).toContain('Pesquisar cartas');expect(markup).toContain('Não definida')
    expect(markup).toContain('Deck principal precisa de 35 cartas.')
  })
  it('biblioteca permite inspecionar e duplicar presets e bloqueia duelo inválido',()=>{
    const decks=[...initialDecks(),newDeck('Rascunho')]
    const noop=()=>{}
    const markup=renderToStaticMarkup(<DeckLibrary decks={decks} onOpen={noop} onCreate={noop} onDuplicate={noop} onDelete={noop} onExport={noop} onImport={noop} onDuel={noop}/>)
    expect(markup).toContain('Rascunho');expect(markup).toContain('Duplicar')
    expect(markup).toContain('Importar JSON');expect(markup).toContain('Exportar')
    expect(markup).toContain('disabled=""')
  })
  it('preparação impede iniciar rascunhos e aceita dois presets válidos',()=>{
    const empty=newDeck('Rascunho'),decks=[...initialDecks(),empty]
    const blocked=renderToStaticMarkup(<DuelSetup decks={decks} preferred={empty.id} onStart={()=>{}}/>)
    expect(blocked).toContain('disabled=""')
    expect(blocked).toContain('Selecione dois decks válidos.')
    const ready=renderToStaticMarkup(<DuelSetup decks={decks} onStart={()=>{}}/>)
    expect(ready).not.toContain('Selecione dois decks válidos.')
    expect(ready).toContain('Preparação do Duelo Local')
    expect(ready).toContain('Destaque:')
    expect(ready.match(/Válido para duelo/g)).toHaveLength(2)
  })
  it('aceita o mesmo deck válido para os dois jogadores',()=>{
    const decks=initialDecks()
    const storage={getItem:()=>JSON.stringify({schema:1,choices:{local:[decks[0].id,decks[0].id]}}),setItem:()=>{}}
    const markup=renderToStaticMarkup(<DuelSetup decks={decks} storage={storage} selectionKey="selection" onStart={()=>{}}/>)
    expect(markup.match(new RegExp('value="'+decks[0].id+'" selected=""','g'))).toHaveLength(2)
    expect(markup).not.toContain('Selecione dois decks válidos.')
  })
  it('reutiliza o selo somente para decks válidos na preparação e no construtor',()=>{
    const valid=initialDecks()[0],invalid=newDeck('Inválido')
    const setup=renderToStaticMarkup(<DuelSetup decks={[valid,invalid]} preferred={invalid.id} onStart={()=>{}}/>)
    expect(setup).toContain('Rascunho · faltam 35 cartas')
    expect(setup.match(/db-valid-badge/g)).toHaveLength(1)
    const builder=renderToStaticMarkup(<DeckBuilder deck={valid} onChange={()=>{}} onInspect={()=>{}}/>)
    expect(builder).toContain('db-valid-badge')
    expect(builder).toContain('Deck válido para duelo.')
  })
})
