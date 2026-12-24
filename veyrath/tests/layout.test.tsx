import { describe, expect, it } from 'vitest'
import { placeHoverPreview } from '../src/components/cards/hoverPlacement'
import { renderToStaticMarkup } from 'react-dom/server'
import App from '../src/App'
import { createGame } from '../src/engine'
import { CardBack } from '../src/components/cards/Card'

describe('Layout e prévia 0.3.3', () => {
  it.each([[1920,1080],[1600,900],[1366,768],[1280,720]])('mantém a prévia dentro da tela %i×%i e fora da carta', (width,height) => {
    for (const left of [5, width/2-70, width-150]) for (const top of [5,height/2-90,height-200]) {
      const anchor = { left, right:left+140, top, bottom:top+190 }
      const p = placeHoverPreview(anchor,{width,height})
      expect(p.left).toBeGreaterThanOrEqual(0)
      expect(p.top).toBeGreaterThanOrEqual(0)
      expect(p.left+p.width).toBeLessThanOrEqual(width)
      expect(p.top+p.height).toBeLessThanOrEqual(height)
      expect(p.left >= anchor.right || p.left+p.width <= anchor.left || p.top >= anchor.bottom || p.top+p.height <= anchor.top).toBe(true)
    }
  })
  it('expõe a contagem real de uma a oito cartas ao dimensionamento, sem modificar partida', () => {
    for(let count=1;count<=8;count++){
      const game=createGame(undefined,()=>0)
      game.players[0].hand=[...game.players[0].hand,...game.players[0].deck].slice(0,count)
      const before=JSON.stringify(game)
      const html=renderToStaticMarkup(<App initialGame={game}/>)
      expect(html).toContain('--hand-count:'+count)
      expect(html.match(/class="vc-control hand-card-control/g)).toHaveLength(count)
      expect(JSON.stringify(game)).toBe(before)
    }
  })
  it('verso neutro não expõe dados nem prévia', () => {
    const markup=renderToStaticMarkup(<CardBack/>)
    expect(markup).not.toContain('vc-hover-preview')
    expect(markup).not.toContain('data-card-id')
    expect(markup).not.toContain('data-faction')
  })
})

