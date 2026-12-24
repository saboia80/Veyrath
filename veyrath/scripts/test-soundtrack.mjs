import { browser } from './measure-soundtrack.mjs'
import { createServer } from 'vite'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'

const dev=await createServer({configFile:false,plugins:[react(),{
    name:'ost-duel-local',
    configureServer(server) {
      server.middlewares.use(async (req,res,next)=>{
        if(new URL(req.url,'http://localhost').pathname!=='/__ost-duel')return next()
        const html=await server.transformIndexHtml(req.url,'<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"></head><body><div id="root"></div><script type="module" src="/scripts/convergence-fixture.tsx"></script></body></html>')
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
        res.end(html)
      })
    }
  }],cacheDir:'node_modules/.vite-ost',server:{host:'127.0.0.1',port:0,hmr:false,open:false},
  optimizeDeps:{include:['react','react-dom','react-dom/client','react/jsx-dev-runtime','react/jsx-runtime'],noDiscovery:true}, logLevel:'error'})
await dev.listen()
const local='http://127.0.0.1:'+dev.httpServer.address().port
try {
await browser(async ({cdp,base,until,evaluate,click,gesture,resize,listeners})=>{
  const shot=async id=>{
    const snap=await cdp('Page.captureScreenshot',{format:'png',fromSurface:true})
    await writeFile('docs/screenshots/ost-'+id+'.png',Buffer.from(snap.data,'base64'))
  }
  const requests=[]
  listeners.set('Network.requestWillBeSent',p=>{if(p.request.url.includes('.mp3'))requests.push(p.request.url)})
  await cdp('Network.setBlockedURLs',{urls:['*/__ost-test/fail.mp3']})
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.confirm=()=>true
    const makeMedia=AudioContext.prototype.createMediaElementSource
    AudioContext.prototype.createMediaElementSource=function(media){
      const node=makeMedia.call(this,media),rec=ost.streams.get(media)
      const meter=this.createAnalyser()
      ost.overlap??=new Set()
      AudioNode.prototype.connect.call(node,meter)
      const samples=new Float32Array(1024)
      function measure(){
        if(!ost.streams.has(media))return
        if(ost.streams.size===2 && ost.snapshot().every(s=>s.gain>.001&&!s.paused)) ost.overlap.add(ost.snapshot().at(-1).id)
        meter.getFloatTimeDomainData(samples)
        for(const s of samples)rec.high=Math.max(rec.high,Math.abs(s))
        requestAnimationFrame(measure)
      }
      requestAnimationFrame(measure)
      return node
    }
  `})
  const goto=async(url,selector)=>{
    await cdp('Page.navigate',{url})
    await until('location.href==='+JSON.stringify(url)+'&&document.readyState==="complete"&&!!document.querySelector('+JSON.stringify(selector)+')',20000)
    await wait(200)
  }
  const current=async(name,alone=true)=>{
    await until("ost.snapshot().some(s=>s.id==='music-"+name+"' && !s.paused && s.pos>.07)"+(alone?"&&ost.streams.size===1":''))
    return evaluate('ost.snapshot().at(-1)')
  }
  const volume=async (channel,value)=>{
    await evaluate(`(()=>{const el=document.querySelector('[data-channel=${channel}]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${value});el.dispatchEvent(new Event('input',{bubbles:true}))})()`)
    await wait(95)
  }
  const theme=async choice=>{
    await evaluate(`(()=>{const sel=document.querySelector('#battle-track');sel.value='${choice}';sel.dispatchEvent(new Event('change',{bubbles:true}))})()`)
    await wait(70)
  }
  const reset=()=>click('.bf-masthead-controls button:nth-child(3)')
  const exit=async()=>{await click('.bf-masthead-controls button:last-child');await until("!!document.querySelector('.menu-duel')")}
  if(!process.argv.includes('--fusion')) {
  const dims = [[1920,1080],[1600,900],[1366,768],[1280,720]]
  const readMusic = () => evaluate('ost.snapshot()')
  for (const [width,height] of process.argv.includes('--short') ? [] : dims) {
    console.log('Matriz',width,height)
    await resize(width,height)
    requests.length=0
    await goto(base+'/?size='+width,'.menu-duel')
    assert.equal(await evaluate('ost.contexts'),0)
    assert.equal(requests.length,0)
    await gesture()
    const first=await current('main-menu')
    await click('.menu-settings')
    await until("!!document.querySelector('#battle-track')")
    await volume('music',34)
    assert.ok(Math.abs(await evaluate('ost.gains[2].value')-.34)<.002)
    await click('.audio-checks input')
    await until("ost.snapshot()[0]?.paused")
    const pos=(await readMusic())[0].pos
    await wait(230)
    assert.ok(Math.abs((await readMusic())[0].pos-pos)<.05)
    await click('.audio-checks input')
    await until('ost.snapshot()[0].pos>'+pos)
    await click('.audio-checks label:nth-child(2) input')
    await until("ost.snapshot()[0]?.paused")
    await click('.audio-checks label:nth-child(2) input')
    await volume('music',45)
    await theme('auto')
    await evaluate("document.querySelector('.audio-options').scrollIntoView({block:'end',behavior:'instant'})")
    await wait(150)
    await shot('mixer-'+width+'x'+height)
    await until("!ost.snapshot()[0]?.paused")
    await click('.vx-home')
    await click('.menu-credits')
    assert.equal(await evaluate("document.querySelectorAll('.ost-credits li').length"),6)
    await evaluate("document.querySelector('.ost-credits').scrollIntoView({block:'center',behavior:'instant'})")
    await wait(150)
    assert.ok(await evaluate("[...document.querySelectorAll('.ost-credits li')].every(n=>n.getBoundingClientRect().right<=innerWidth&&n.getBoundingClientRect().bottom<=innerHeight)"))
    await shot('creditos-'+width+'x'+height)
    await click('.vx-home')
    await click('.menu-catalog')
    await click('.db-catalog-card .vc-inspect')
    await until("!!document.querySelector('.vc-inspector-dialog')")
    await click('.vc-inspector-header button')
    await click('.vx-home')
    await click('.menu-library')
    await click('.db-library-actions button:first-child')
    await until("!!document.querySelector('.db-editor-header')")
    await click('.db-editor-header button:first-child')
    await click('.vx-home')
    console.log('Mesmo fluxo de música depois de navegar', first.serial)
    const menu=await current('main-menu')
    assert.equal(menu.serial,first.serial)
    assert.ok(menu.pos>first.pos)
    assert.ok(requests.every(url=>url.includes('music-main-menu')))
    await click('.menu-duel')
    await current('preparation')
    assert.ok(await evaluate("ost.overlap.has('music-preparation')"))
    await click('.db-start:not([disabled])')
    const battle=await current('battle-01')
    for(let k=0;k<6;k++)await click('.bf-advance')
    await click('.hand-card-control .vc-inspect')
    await click('.vc-inspector-header button')
    const same=await current('battle-01')
    assert.equal(same.serial,battle.serial)
    await reset()
    await current('battle-02')
    await reset()
    await reset()
    await current('battle-02')
    await exit()
    await current('main-menu')
    assert.equal(await evaluate("ost.contexts"),1)
    assert.ok(await evaluate("ost.peak<=2 && !ost.errors.length"))
    assert.ok(await evaluate("[...ost.streams.values()][0].high>0"))
    console.log('Produção', width, height, await evaluate("JSON.stringify(ost.tracks)"))
  }
  if(!process.argv.includes('--short')) await goto(base+'/?measure=1','.menu-duel')
  else await goto(base+'/?quick=1','.menu-duel')
  await gesture()
  await current('main-menu')
  await click('.menu-settings')
  await wait(1250)
  for (const muted of process.argv.includes('--short') ? [] : [false,true]) {
    if (muted) await click('.audio-checks input')
    await evaluate('ost.sample(true)')
    await wait(10600)
    console.log('Menu 1280x720, mute='+muted, JSON.stringify(await evaluate('ost.end()')))
  }
  if(!process.argv.includes('--short'))await click('.audio-checks input')
  await theme('02')
  await cdp('Network.setCacheDisabled',{cacheDisabled:true})
  await goto(base+'/?manual=2','.menu-duel')
  await cdp('Network.setCacheDisabled',{cacheDisabled:false})
  await until("!!document.querySelector('.menu-duel') && ost.contexts===0")
  await gesture()
  await click('.menu-duel')
  await click('.db-start:not([disabled])')
  const manualBattle=await current('battle-02')
  await reset()
  assert.equal((await current('battle-02')).serial,manualBattle.serial)
  await exit()
  await current('main-menu')
  await evaluate("window.originalPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=()=>Promise.reject(new DOMException('blocked','NotAllowedError'))")
  await click('.menu-duel')
  await until("!!document.querySelector('.audio-retry')")
  await evaluate("HTMLMediaElement.prototype.play=window.originalPlay")
  await click('.audio-retry')
  await current('preparation')
  await click('.vx-home')
  await current('main-menu')
  for (const failure of ['missing','invalid','network']) {
    await evaluate(`void Object.defineProperty(HTMLMediaElement.prototype,'src',{configurable:true,get:window.urlAccess?.get??(window.urlAccess=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src')).get,set(url){urlAccess.set.call(this,url.includes('music-preparation')?(${JSON.stringify(failure)}==='missing'?'/not-found.mp3':${JSON.stringify(failure)}==='network'?'/__ost-test/fail.mp3':'/index.html'):url)}})`)
    await click('.menu-duel')
    await until('ost.streams.size===0')
    await evaluate("void Object.defineProperty(HTMLMediaElement.prototype,'src',urlAccess)")
    await click('.db-start:not([disabled])')
    await current('battle-02')
    await exit()
    await current('main-menu')
  }
  const checkLoop=async id=>{
    const prior=await current(id)
    assert.ok(prior.loop)
    await evaluate("(()=>{const song=[...ost.streams.keys()][0];song.currentTime=song.duration-2.65})()")
    await until("ost.created>"+prior.serial)
    await until("ost.streams.size===1 && ost.snapshot()[0].serial>"+prior.serial)
    assert.ok(await evaluate("ost.overlap.has('music-"+id+"')&&ost.snapshot()[0].pos>.2&&ost.snapshot()[0].pos<5&&ost.peak<=2"))
  }
  await checkLoop('main-menu')
  await click('.menu-duel')
  await checkLoop('preparation')
  await click('.db-start:not([disabled])')
  await checkLoop('battle-02')
  await evaluate(`(() => {
    const key = Object.keys(localStorage).find(k => k.endsWith('.audio.v1'))
    if (!key) throw Error('Preferências de áudio ausentes')
    const newValue = JSON.stringify({...JSON.parse(localStorage.getItem(key)), battle:'01'})
    localStorage.setItem(key, newValue)
    window.dispatchEvent(new StorageEvent('storage', {key, newValue, storageArea:localStorage}))
  })()`)
  await checkLoop('battle-01')
  await exit()
  await current('main-menu')
  console.log('Quatro caudas com sobreposição e troca manual durante o duelo aprovadas')
  await goto(local+'/?dev=1','.menu-duel')
  await gesture()
  await current('main-menu')
  await click('.menu-duel')
  await current('preparation')
  await click('.db-start:not([disabled])')
  await current('battle-01')
  await exit()
  await current('main-menu')
  // Independent verification of one-shots. The real hotseat screen remains neutral.
  await goto(local+'/?results=1','.menu-duel')
  await evaluate(`(async()=>{
    const { AudioController }=await import('/src/audio/controller.ts')
    const { DEFAULT_AUDIO }=await import('/src/audio/settings.ts')
    window.suite=new AudioController(DEFAULT_AUDIO)
    suite.changeScene('victory')
  })()`)
  await cdp('Runtime.evaluate',{expression:"suite.unlock()",userGesture:true})
  for(const id of ['victory','defeat']){
    if(id==='defeat')await evaluate("suite.changeScene('defeat')")
    const stream=await current(id)
    assert.equal(stream.loop,false)
    await until("[...ost.streams.values()][0].high>0")
    await until('ost.streams.size===0',21000)
    await evaluate("suite.changeScene('"+id+"')")
    await wait(150)
    assert.equal(await evaluate("ost.streams.size"),0)
  }
  await evaluate('suite.dispose()')
  await until("ost.ctx.state==='closed'")
  console.log('Dev, seis músicas, temas de resultado isolados, retomada e falhas aprovados')
  }
  const readMusic = () => evaluate('ost.snapshot()')
  const sizes = [[1920,1080],[1600,900],[1366,768],[1280,720]]
  // The same public App and provider under StrictMode. Test markup is only served by the local Vite instance.
  async function fixture(suffix='') {
    await goto(local+'/__ost-duel?'+suffix,'.field.active .convergence-button')
    await gesture()
    await current('battle-01')
  }
  async function fuse(index=0) {
    await click('.field.active .convergence-button')
    await click('.fusion-card:has([data-card-id=alpha-'+(index?'033':'026')+']) .vc-action')
    for(const n of [index,index+1]) await click('[data-material=fixture-0-'+n+']')
    await click('[data-slot="'+index+'"]')
    await click('.fusion-confirm')
  }
  const recovered=async()=>{
    await until("!document.querySelector('.cin-layer')&&Math.abs(ost.gains[0].value-1)<.005")
    assert.equal(await evaluate('ost.created'),1)
    assert.ok(await evaluate('ost.snapshot()[0].pos>.3 && !ost.snapshot()[0].paused'))
  }
  const duck=async()=>{
    await until("document.querySelector('.cin-layer') && Math.abs(ost.gains[0].value-Math.pow(10,-.3))<.01")
    assert.equal(await evaluate("ost.streams.size"),1)
    assert.ok(await evaluate("Math.abs(ost.gains[2].value-.45)<.002"))
  }
  for(const [i,[width,height]] of sizes.entries()) {
    await resize(width,height)
    await fixture('speed='+[.5,1,1.5,2][i])
    const before=(await readMusic())[0]
    await fuse()
    await duck()
    if(i===0) await click('.cin-skip')
    if(i===1) await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
    await recovered()
    const after=(await readMusic())[0]
    assert.equal(before.serial,after.serial)
    assert.ok(before.pos<after.pos)
    if(i===2) {
      await fuse(2)
      await duck()
      await recovered()
    }
    await fixture('cin=reduced&speed='+[.5,1,1.5,2][i])
    await fuse()
    await duck()
    await recovered()
    await fixture('cin=off')
    await fuse()
    await wait(480)
    assert.equal(await evaluate('ost.gains[0].value'),1)
    assert.equal(await evaluate("document.querySelectorAll('.cin-layer').length"),0)
    await until("!!document.querySelector('.field.active [data-card-id=alpha-026]')")
    console.log('Ducking real, ganho restaurado e cursor preservado',width,height)
  }
  await fixture('speed=1')
  await fuse()
  await duck()
  await reset()
  await recovered()
  await evaluate("location.assign('about:blank')")
  await until("location.href==='about:blank'")
  for (const scenario of ['final','final&tie']) {
    await fixture(scenario)
    await click('.bf-advance')
    await until("!!document.querySelector('.overlay [aria-label=\"Resultado da partida\"]')")
    await until("ost.streams.size===0")
    assert.ok(await evaluate("!ost.tracks.some(t=>/victory|defeat/.test(t.id))"))
    await click('.overlay button.primary')
    await current('battle-01')
  }

})
} finally { await dev.close() }
