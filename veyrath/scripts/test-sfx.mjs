import { browser } from './measure-soundtrack.mjs'
import { createServer } from 'vite'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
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
  }],cacheDir:'node_modules/.vite-sfx',server:{host:'127.0.0.1',port:0,hmr:false,open:false},
  optimizeDeps:{include:['react','react-dom','react-dom/client','react/jsx-dev-runtime','react/jsx-runtime'],noDiscovery:true}, logLevel:'error'})
await dev.listen()
const local='http://127.0.0.1:'+dev.httpServer.address().port
try {
await browser(async ({cdp,base,until,evaluate,click,gesture,resize,listeners})=>{
  listeners.set('Runtime.exceptionThrown',msg=>console.error(msg.exceptionDetails.exception?.description))
  listeners.set('Runtime.consoleAPICalled',msg=>{if(msg.type==='error')console.error(msg.args.map(a=>a.value).join(' '))})
  listeners.set('Network.responseReceived',({response})=>{ if(response.status>=400 && !response.url.endsWith('favicon.ico')) console.error(response.status,response.url) })
  listeners.set('Network.loadingFailed',p=>console.error(p.errorText))
  const goto=async(url,selector)=>{
    await cdp('Page.navigate',{url})
    await wait(120)
    // Wait for the React tree after Vite finishes serving the graph.

    await until('location.href==='+JSON.stringify(url)+'&&document.readyState==="complete"&&!!document.querySelector('+JSON.stringify(selector)+')',60000)
    await wait(700)
  }
  const reset=()=>click('.bf-masthead-controls button:nth-child(3)')
  async function fuse(index=0) {
    await click('.field.active .convergence-button')
    await click('.fusion-card:has([data-card-id=alpha-'+(index?'033':'026')+']) .vc-action')
    for(const n of [index,index+1]) await click('[data-material=fixture-0-'+n+']')
    await click('[data-slot="'+index+'"]')
    // Let the recipe prefetch complete before evaluating the identity of every stage.
    if(!process.argv.includes('--long')) await until("sfx.decoded>=9",15000)
    if(!process.argv.includes('--long')) await until("sfx.requests.filter(url=>url.includes('sfx-convergence-')).length>=5",9500)
    await click('.fusion-confirm')
  }
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'('+meter.toString()+')()'})
  async function duel(suffix='') {
    await goto(local+'/__ost-duel?sfx=1&'+suffix,'.field.active .convergence-button')
    await evaluate("window.confirm=()=>true")
    await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:5,y:5,button:'left',clickCount:1})
    await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:5,y:5,button:'left',clickCount:1})

    await gesture()
    console.log('Contexto iniciado',suffix)
    await until("sfx.decoded>=4",30000)
  }
  const finish=()=>until("!document.querySelector('.cin-layer,.vfx-layer') && sfx.active===0 && Math.abs(ost.gains[0].value-1)<.01",26000)
  if(process.argv.includes('--long')){
    await resize(1366,768)
    await duel()
    await evaluate('ost.sample(true)')
    const begin=Date.now()
    let rounds=0
    while(Date.now()-begin<601000){
      if(rounds)await reset()
      await fuse()
      await until("!!document.querySelector('.cin-layer')")
      await wait(850)
      if(rounds%2===1)await click('.cin-skip')
      await finish()
      await click('.bf-advance')
      await until("!document.querySelector('.vfx-layer') && !!document.querySelector('.field.active .field-card:has([data-card-id=alpha-008]) .vc-action:not([disabled])')")
      await click('.field.active .field-card:has([data-card-id=alpha-008]) .vc-action')
      await click('.field:not(.active) .field-card:has([data-card-id=alpha-006]) .vc-action')
      await wait(350)
      await finish()
      await evaluate(`(()=>{
        const key=Object.keys(localStorage).find(k=>k.endsWith('.audio.v1')) || 'veyrath.audio.v1'
        const value=JSON.stringify({schema:1,music:35+(${rounds}%4)*5, combat:65+(${rounds}%3)*5})
        localStorage.setItem(key,value)
        window.dispatchEvent(new StorageEvent('storage',{key,newValue:value}))
      })()`)
      rounds++
      if(rounds%5===0)console.log(rounds,Date.now()-begin,await evaluate('JSON.stringify(sfx.summary())'))
      await wait(600)
    }
    await wait(2500)
    const data=await evaluate('({audio:sfx.summary(),stats:ost.end()})')
    console.log('Sessão',rounds,Date.now()-begin,JSON.stringify(data))
    assert.equal(data.audio.active,0)
    assert.equal(data.audio.errors,0)
    assert.equal(data.stats.contexts,1)
    await evaluate("location.assign('about:blank')")
    await until("location.href==='about:blank'")
    await goto(base+'/','.menu-duel')
    await evaluate('window.confirm=()=>true')
    await gesture()
    for(let i=0;i<3;i++){
      await click('.menu-duel')
      await click('.db-start:not([disabled])')
      await until("!!document.querySelector('.bf-advance')")
      await click('.bf-masthead-controls button:last-child')
      await until("!!document.querySelector('.menu-duel')")
    }
    await wait(2400)
    assert.equal(await evaluate('sfx.active'),0)
    console.log('Três retornos ao menu concluídos')
    return
  }
  await goto(base+'/', '.menu-duel')
  assert.equal(await evaluate('sfx.requests.length'),0)
  await gesture()
  await until('sfx.decoded>=4',30000)
  await click('.menu-settings')
  await click('.audio-checks input')
  await click('.audio-checks input')
  await wait(1300)
  console.log('Produção',await evaluate('sfx.summary()'))
  assert.equal(await evaluate('sfx.errors'),0)
  assert.ok(await evaluate('sfx.decoded < 60 && sfx.starts.some(([path])=>path.includes("sfx-ui-"))'))
  const files=await evaluate(`(async()=>{
    const main=[...document.scripts].find(x=>x.src.includes('/assets/index-'))
    const text=await (await fetch(main.src)).text()
    const paths=[...new Set(text.match(/[/]assets[/]sfx-[a-zA-Z0-9_-]+[.]wav/g))]
    for(const path of paths){
      const response=await fetch(path)
      if(!response.ok) throw Error(path)
      await ost.ctx.decodeAudioData(await response.arrayBuffer())
    }
    return paths.length
  })()`)
  console.log('WAV decodificados no build',files)
  assert.equal(files,60)
  // Exercise the actual provider, fetched local WAVs and release hooks.
  const sizes = process.argv.includes('--decode') ? [] : [[1920,1080],[1600,900],[1366,768],[1280,720]]
  for(const [width,height] of sizes){
    await resize(width,height)
    await duel()

    await fuse()
    await until("document.querySelector('.cin-layer')?.dataset.stage==='reveal'")
    await finish()
    console.log('Primeira passagem',await evaluate("JSON.stringify([sfx.summary(),sfx.starts.filter(t=>t[2])])"))
    if(await evaluate("sfx.starts.some(t=>t[2] && t[0]==='fallback')")){
      await reset()
      await evaluate("sfx.starts.length=0")
      await fuse()
      await until("!!document.querySelector('.cin-layer')")
      await finish()
    }
    const stages=await evaluate("sfx.starts.filter(x=>x[2])")
    assert.deepEqual(stages.map(x=>x[2]),['materials','fracture','reveal','reveal','materialize'])
    assert.ok(stages.every(x=>x[0].includes('sfx-convergence-')),JSON.stringify(stages))
    assert.equal(await evaluate('ost.contexts'),1)
    await reset()
    await fuse()
    await until("document.querySelector('.cin-layer')?.dataset.stage==='fracture'")
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
    await finish()
    console.log(width,height,'cinema, Escape, ducking',await evaluate('sfx.summary()'))
  }
  await duel('final')
  await click('.bf-advance')
  await until("sfx.starts.some(s=>s[0].includes('sfx-outcome-neutral'))",12000)
  await finish()
  assert.equal(await evaluate("sfx.starts.filter(s=>s[0].includes('sfx-outcome-')).length"),2)
  await goto(local+'/?registry=1','.menu-duel')
  await gesture()
  await until('sfx.decoded>=4')
  const info=await evaluate(`(async()=>{
    const {officialEffects}=await import('/src/audio/registry.ts')
    const {BufferCache}=await import('/src/audio/mixer.ts')
    const cache=new BufferCache(ost.ctx)
    let decoded=0,maxError=0
    const list=Object.entries(officialEffects)
    // Populate the local HTTP cache in batches before timing decoder/cache behaviour.
    for(let i=0;i<list.length;i+=3){
      await Promise.all(list.slice(i,i+3).map(async([id,a])=>{
        if(!a.url)throw Error(id)
        const res=await fetch(a.url)
        if(!res.ok)throw Error(id+' '+res.status)
        await res.arrayBuffer()
      }))
    }
    for(const [id,a] of list){
      if(!a.url)throw Error(id)
      const task=cache.load(a.url)
      if(!task||task!==cache.load(a.url))throw Error('Cache '+id)
      const buf=await task.catch(err=>{throw Error(id+" "+err.message)})
      maxError=Math.max(maxError,Math.abs(buf.duration-a.duration))
      if(!buf.length)throw Error(id)
      decoded++
    }
    const size=cache.size
    cache.dispose()
    return {decoded,size,after:cache.size,maxError,stats:sfx.summary()}
  })()`)
  console.log('Chrome decode',info)
  assert.equal(info.decoded,60)
  assert.equal(info.size,24)
  assert.equal(info.after,0)
  assert.ok(info.maxError<.002)
  assert.equal(info.stats.errors,0)
  // Verify playback end to end through the production scheduler and gain graph.
  const plays=await evaluate(`(async()=>{
    const {officialEffects}=await import('/src/audio/registry.ts')
    const {AudioController}=await import('/src/audio/controller.ts')
    const {DEFAULT_AUDIO}=await import('/src/audio/settings.ts')
    const control=new AudioController({...DEFAULT_AUDIO,musicEnabled:false},()=>ost.ctx)
    control.unlock()
    const loaded=sfx.decoded
    const pause=ms=>new Promise(done=>setTimeout(done,ms))
    const urls=new Set()
    for(const [id,asset] of Object.entries(officialEffects)){
      const url=decodeURI(new URL(asset.url,location.href).href)
      const before=sfx.started
      // Resolve the Vite URL first. The controller still performs its own fetch and decode.
      await fetch(asset.url).then(r=>r.arrayBuffer())
      control.play(id)
      await pause(40)
      const sample=sfx.starts.at(-1)?.[0]
      if(before+1!==sfx.started||sample!==url) throw Error(id+' recebeu '+sample)
      urls.add(sample)
      control.clear()
    }
    const voices=control.diagnostics().voices
    const delta=sfx.decoded-loaded
    control.dispose()
    return {count:urls.size,voices,delta}
  })()`)
  console.log('Disparos oficiais no controlador',plays)
  assert.equal(plays.count,60)
  assert.equal(plays.voices,0)
  await goto(local+'/?recovery=1','.menu-duel')
  await gesture()
  await until('sfx.decoded>=4',26000)
  // Exercise real transport errors and malformed WAV bytes after an ordinary unlock.
  const recovery=await evaluate(`(async()=>{
    const {AudioController}=await import('/src/audio/controller.ts')
    const {DEFAULT_AUDIO}=await import('/src/audio/settings.ts')
    const {officialEffects}=await import('/src/audio/registry.ts')
    const engine=new AudioController({...DEFAULT_AUDIO,musicEnabled:false},()=>ost.ctx)
    const real=window.fetch
    await fetch(officialEffects.invalid.url).then(r=>r.arrayBuffer())
    const before=sfx.summary().fallback
    const failures=[404,200]
    window.fetch=(url,...args)=>{
      if(String(url).includes('sfx-ui-invalid'))return Promise.resolve(new Response('bad wav',{status:failures.shift()}))
      return real(url,...args)
    }
    engine.unlock()
    engine.play('invalid')
    await new Promise(res=>setTimeout(res,350))
    engine.unlock()
    engine.play('invalid')
    await new Promise(res=>setTimeout(res,450))
    window.fetch=real
    const fallback=sfx.summary().fallback-before
    engine.unlock()
    engine.play('invalid')
    await new Promise(res=>setTimeout(res,1100))
    const ok=sfx.starts.at(-1)[0].includes('sfx-ui-invalid')
    engine.dispose()
    return {fallback,ok, count:Object.keys(officialEffects).length}
  })()`)
  assert.deepEqual(recovery,{fallback:2,ok:true,count:60})
  console.log('Falha HTTP, decodificação e retomada aprovadas')
  await evaluate("location.assign('about:blank')")
  await until("location.href==='about:blank'")
})
} finally { await dev.close() }

function meter(){
  const obj=window.sfx={nodes:new Set(),active:0,started:0,peak:0,decoded:0,errors:0,bytes:0,starts:[],buffers:new WeakMap(),times:[],requests:[]}
  const request=window.fetch
  const paths=new WeakMap()
  const original=Response.prototype.arrayBuffer
  Response.prototype.arrayBuffer=async function(){
    const data=await original.call(this)
    paths.set(data,decodeURI(this.url))
    return data
  }
  window.fetch=(url,...args)=>{
    if(String(url).includes('.wav'))obj.requests.push(decodeURI(url))
    return request(url,...args)
  }
  const decode=AudioContext.prototype.decodeAudioData
  AudioContext.prototype.decodeAudioData=async function(data){
    const time=performance.now()
    try{
      const buf=await decode.call(this,data)
      obj.times.push(performance.now()-time)
      obj.decoded++
      obj.bytes+=buf.length*buf.numberOfChannels*4
      obj.buffers.set(buf,paths.get(data))
      return buf
    }catch(error){obj.errors++;throw error}
  }
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
    const result=start.apply(this,args)
    obj.peak=Math.max(obj.peak,++obj.active)
    obj.started++
    obj.starts.push([obj.buffers.get(this.buffer)??'fallback',args[2],document.querySelector('.cin-layer')?.dataset.stage])
    const drop=()=>{ if(obj.nodes.delete(this))obj.active-- }
    obj.nodes.add(this)
    const disconnect=this.disconnect.bind(this)
    this.disconnect=(...params)=>{ const value=disconnect(...params);drop();return value }
    this.addEventListener('ended',drop,{once:true})
    return result
  }
  obj.summary=()=>({active:obj.active,peak:obj.peak,started:obj.started,decoded:obj.decoded,errors:obj.errors,bytes:obj.bytes,
    unique:new Set(obj.requests).size,requests:obj.requests.length,fallback:obj.starts.filter(t=>t[0]==='fallback').length,
    decodeP95:obj.times.toSorted((a,b)=>a-b)[Math.floor(obj.times.length*.95)]})
}
