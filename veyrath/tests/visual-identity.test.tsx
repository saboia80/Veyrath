import { describe,it,expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MainMenu } from '../src/components/visual/MainMenu'
import { VisualSettings, Credits } from '../src/components/visual/VisualSettings'
import { DeckCatalog } from '../src/components/decks/DeckCatalog'
import { CardInspector } from '../src/components/cards/CardInspector'
import { cardInformation } from '../src/components/cards/cardInformation'
import { definition } from '../src/cards/alpha'
import { MENU_OPTIONS, needsDraftConfirmation, protectsNavigation } from '../src/visual/navigation'
import { DEFAULT_VISUAL_SETTINGS, VISUAL_SETTINGS_KEY, readVisualSettings, saveVisualSettings, parseVisualSettings, reducedMotion, type VisualStorage } from '../src/visual/settings'
import { defaultFilters, filteredCards } from '../src/decks/catalog'
import { initialDecks } from '../src/decks/presets'
import { OFFICIAL_VISUAL_ART } from '../src/visual/artwork'
import { CORE_ENGINE_VERSION } from '../src/version'
class Memory implements VisualStorage {
  raw:string|null=null
  fail=false
  getItem(key:string){expect(key).toBe(VISUAL_SETTINGS_KEY);return this.raw}
  setItem(key:string,value:string){expect(key).toBe(VISUAL_SETTINGS_KEY);if(this.fail)throw new Error('Quota');this.raw=value}
}
describe('Identidade visual e navegação',()=>{
  it('menu usa o background e a marca oficiais sem duplicar o título ou subtítulo',()=>{
    const markup=renderToStaticMarkup(<MainMenu settings={DEFAULT_VISUAL_SETTINGS} onNavigate={()=>{}} backgroundUrl={OFFICIAL_VISUAL_ART.menu.background} brandUrl={OFFICIAL_VISUAL_ART.menu.brand}/>)
    expect(MENU_OPTIONS.map(x=>x.screen)).toEqual(['setup','library','catalog','settings','credits'])
    expect(markup).toContain('Duelo local');expect(markup).toContain('Contra a IA')
    for(const option of MENU_OPTIONS.filter(item=>item.screen!=='setup'))expect(markup).toContain(option.label)
    expect(markup).toContain(CORE_ENGINE_VERSION)
    expect(markup).toContain(OFFICIAL_VISUAL_ART.menu.background)
    expect(markup).toMatch(/<video[^>]*\bautoPlay=""[^>]*\bloop=""[^>]*\bmuted=""[^>]*\bplaysInline=""/)
    expect(markup).toContain(OFFICIAL_VISUAL_ART.menu.brand)
    expect(markup.match(/class="vx-official-brand"/g)).toHaveLength(1)
    expect(markup).not.toContain('class="vx-brand-name"')
    expect(markup).not.toContain('class="vx-world"')
  })
  it('mantém marca textual e cenário SVG como fallback sem o asset oficial',()=>{
    const markup=renderToStaticMarkup(<MainMenu settings={DEFAULT_VISUAL_SETTINGS} onNavigate={()=>{}}/>)
    expect(markup).toContain('ECOS DA GRANDE FRATURA')
    expect(markup).toContain('class="vx-world"')
    expect(markup).not.toContain('vx-official-background')
  })
  it('movimento reduzido ou animações desativadas pausam cenário; intensidade afeta atributo',()=>{
    const markup=renderToStaticMarkup(<MainMenu settings={{...DEFAULT_VISUAL_SETTINGS,reducedMotion:true,intensity:'low'}} onNavigate={()=>{}}/>)
    expect(markup).toContain('data-ambient="off"')
    expect(markup).toContain('data-intensity="low"')
    expect(reducedMotion(DEFAULT_VISUAL_SETTINGS,true)).toBe(true)
    expect(reducedMotion({...DEFAULT_VISUAL_SETTINGS,reducedMotion:true},false)).toBe(true)
    expect(reducedMotion(DEFAULT_VISUAL_SETTINGS,false)).toBe(false)
  })
  it('protege editor e partida e permite navegar entre consultas',()=>{
    expect(needsDraftConfirmation('editor',true,'settings')).toBe(true)
    expect(needsDraftConfirmation('editor',true,'catalog')).toBe(true)
    expect(needsDraftConfirmation('editor',false,'catalog')).toBe(false)
    expect(protectsNavigation('duel',false)).toBe(true)
    expect(protectsNavigation('catalog',true)).toBe(false)
  })
  it('catálogo sem deck apresenta 35 artes, coleções e consulta sem controles de cópias',()=>{
    const decks=initialDecks(),before=JSON.stringify(decks)
    const markup=renderToStaticMarkup(<DeckCatalog onInspect={()=>{}}/>)
    expect((markup.match(/data-catalog-card=/g)??[])).toHaveLength(35)
    expect(markup).toContain('Alpha 001 — A Grande Fratura')
    expect(markup).toContain('Alpha 002 — Ecos da Convergência')
    expect(markup).not.toContain('db-quantity')
    expect(markup).not.toContain('Adicionar:')
    expect(JSON.stringify(decks)).toBe(before)
  })
  it('filtros reutilizados encontram Alpha 002, Alpha 001 e pesquisa sem acento',()=>{
    expect(filteredCards(undefined,{...defaultFilters,collection:'alpha002'})).toHaveLength(10)
    expect(filteredCards(undefined,{...defaultFilters,collection:'alpha001'})).toHaveLength(25)
    expect(filteredCards(undefined,{...defaultFilters,collection:'alpha002',query:'dragao'}).map(c=>c.id)).toContain('alpha-026')
    expect(filteredCards(undefined,{...defaultFilters,collection:'alpha001',type:'convergence'})).toHaveLength(0)
  })
  it('inspector e créditos preservam dados oficiais e versão',()=>{
    const inspector=renderToStaticMarkup(<CardInspector info={cardInformation(definition('alpha-026'))} onClose={()=>{}}/>)
    expect(inspector).toContain('Fusão Dimensional');expect(inspector).toContain('vc-official-image')
    const credits=renderToStaticMarkup(<Credits/>)
    expect(credits).toContain('Core Engine '+CORE_ENGINE_VERSION);expect(credits).toContain('Grande Fratura')
  })
})
describe('Configurações',()=>{
  it('carrega padrões, persiste, recarrega e restaura',()=>{
    const store=new Memory()
    expect(readVisualSettings(store).settings).toEqual(DEFAULT_VISUAL_SETTINGS)
    const custom={...DEFAULT_VISUAL_SETTINGS,ambient:false,reducedMotion:true,intensity:'high' as const}
    saveVisualSettings(store,custom);expect(readVisualSettings(store).settings).toEqual(custom)
    saveVisualSettings(store,{...DEFAULT_VISUAL_SETTINGS});expect(readVisualSettings(store).settings).toEqual(DEFAULT_VISUAL_SETTINGS)
  })
  it('dados inválidos não são substituídos automaticamente; falha de escrita é explícita',()=>{
    const store=new Memory();store.raw='{broken'
    expect(readVisualSettings(store).error).toBeTruthy();expect(store.raw).toBe('{broken')
    expect(()=>parseVisualSettings({schema:2,ambient:true,reducedMotion:false,intensity:'low'})).toThrow()
    expect(()=>parseVisualSettings({schema:1,ambient:true,reducedMotion:false,intensity:['low']})).toThrow()
    store.fail=true;expect(()=>saveVisualSettings(store,DEFAULT_VISUAL_SETTINGS)).toThrow('Quota')
    expect(store.raw).toBe('{broken')
  })
  it('tela oferece configurações funcionais sem controles de áudio',()=>{
    const markup=renderToStaticMarkup(<VisualSettings settings={DEFAULT_VISUAL_SETTINGS} onChange={()=>{}}/>)
    expect(markup).toContain('Animações ambientais');expect(markup).toContain('Redução de movimento');expect(markup).toContain('Restaurar padrões')
    expect(markup).toContain('Intensidade visual');expect(markup).not.toContain('Áudio')
  })
})
