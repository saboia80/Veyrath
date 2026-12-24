import { describe,it,expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { DeckBuilder } from '../src/components/decks/DeckBuilder'
import { DeckLibrary } from '../src/components/decks/DeckLibrary'
import { DuelSetup } from '../src/components/decks/DuelSetup'
import { initialDecks } from '../src/decks/presets'
import { newDeck } from '../src/decks/types'
import { officialArtByCard } from '../src/cards/artwork'
describe('Deck Builder — interface',()=>{
  it('catálogo de 35 artes oficiais e limites de um rascunho vazio',()=>{
    const deck=newDeck('Vazio')
    const markup=renderToStaticMarkup(<DeckBuilder deck={deck} onChange={()=>{}} onInspect={()=>{}}/>)
    expect((markup.match(/data-catalog-card=/g)??[]).length).toBe(35)
    for(const url of Object.values(officialArtByCard))expect(markup).toContain(url)
    expect(markup).toContain('0/20');expect(markup).toContain('0/10')
    expect(markup).toContain('Pesquisar cartas');expect(markup).toContain('Não definida')
    expect(markup).toContain('Deck principal precisa de 20 cartas.')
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
  })
})
