export type Screen='menu'|'library'|'editor'|'setup'|'initiative'|'duel'|'catalog'|'settings'|'credits'
export const MENU_OPTIONS=[
  {screen:'setup',label:'Iniciar Duelo',icon:'duel'},
  {screen:'library',label:'Meus Decks',icon:'decks'},
  {screen:'catalog',label:'Catálogo de Cartas',icon:'catalog'},
  {screen:'settings',label:'Configurações',icon:'settings'},
  {screen:'credits',label:'Créditos',icon:'credits'},
] as const
export function needsDraftConfirmation(screen:Screen,dirty:boolean,target:Screen):boolean {
  return screen==='editor'&&dirty&&target!==screen
}
export function protectsNavigation(screen:Screen,dirty:boolean):boolean {
  return (screen==='editor'&&dirty)||screen==='duel'
}
