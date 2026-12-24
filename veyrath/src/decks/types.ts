export interface SavedDeck {
  id: string
  name: string
  description?: string
  createdAt: string
  updatedAt: string
  schema: 1
  format: 'alpha'
  main: string[]
  convergence: string[]
  featured?: string
  preset?: true
}
export interface DeckLibraryData { schema: 1; decks: SavedDeck[] }
export function newDeck(name: string, now = new Date().toISOString(), id = crypto.randomUUID()): SavedDeck {
  return {id,name:name.trim(),createdAt:now,updatedAt:now,schema:1,format:'alpha',main:[],convergence:[]}
}
export function duplicateDeck(deck: SavedDeck, name = deck.name.slice(0,91)+' — cópia'): SavedDeck {
  return {...newDeck(name),description:deck.description,main:[...deck.main],convergence:[...deck.convergence],featured:deck.featured}
}
export function copyDeck(deck: SavedDeck): SavedDeck {
  return {...deck,main:[...deck.main],convergence:[...deck.convergence]}
}
