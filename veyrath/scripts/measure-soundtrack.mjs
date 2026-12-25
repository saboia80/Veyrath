// Local browser harness for the shipped MP3s. No page instrumentation ships with the game.
import { preview } from 'vite'
import { tmpdir } from 'node:os'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'

export function instrument() {
  const Native = window.AudioContext
  const probe = window.ost = { contexts:0, created:0, peak:0, tracks:[], streams:new Map(), frames:[], framesOn:false, errors:[], musicRequests:0 }
  probe.ledger=[]
  probe.describe = () => ({ visible:document.visibilityState,context:probe.ctx?.state,events:probe.ledger.slice(-12),streams:probe.snapshot() })
  document.addEventListener('visibilitychange',()=>probe.ledger.push([performance.now(),document.visibilityState]))
  const pause = HTMLMediaElement.prototype.pause
  HTMLMediaElement.prototype.pause = function(){
    probe.ledger.push([performance.now(),'pause call',new Error().stack.slice(0,198)])
    return pause.call(this)
  }
  window.AudioContext = class extends Native {
    constructor(...args) {
      super(...args)
      probe.ctx = this
      probe.contexts++
    }
    createMediaElementSource(media) {
      const node = super.createMediaElementSource(media)
      const record = { serial: ++probe.created, start:performance.now(), id:'', ready:null, high:0 }
      probe.streams.set(media,record)
      probe.peak = Math.max(probe.peak,probe.streams.size)
      const connect = node.connect.bind(node)
      node.connect = (gain,...args) => {
        record.trim = gain.gain
        return connect(gain,...args)
      }
      const disconnect = node.disconnect.bind(node)
      node.disconnect = () => {
        probe.streams.delete(media)
        disconnect()
      }
      for (const kind of ['pause','waiting','playing','ended','stalled']) media.addEventListener(kind,()=>probe.ledger.push([performance.now(),kind,record.serial,media.currentTime]))
      media.addEventListener('playing',()=>{
        if(record.ready !== null) return
        record.id = media.src.match(/music-(?:battle-0[12]|main-menu|preparation|victory|defeat)/)?.[0]
        record.ready = performance.now() - record.start
        probe.tracks.push({id:record.id,ms:Math.round(record.ready),serial:record.serial})
      })
      media.addEventListener('error',()=>probe.errors.push(media.error?.code))
      return node
    }
    createGain() {
      const node = super.createGain()
      ;(probe.gains ??= []).push(node.gain)
      return node
    }
  }
  probe.snapshot = () => [...probe.streams].map(([m,r])=>({id:r.id, serial:r.serial, pos:m.currentTime, duration:m.duration, loop:m.loop, paused:m.paused, gain:r.trim.value}))
  probe.sample = enabled => {
    probe.frames.length=0
    probe.framesOn=enabled
    probe.peak=probe.streams.size
    probe.createdAt=probe.created
    probe.first=performance.now()
    probe.liveHeap=performance.memory?.usedJSHeapSize
    let before
    const frame = t => {
      if(!probe.framesOn) return
      if(before!==undefined) probe.frames.push(t-before)
      before=t
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  probe.end = () => {
    probe.framesOn=false
    const times=probe.frames.sort((a,b)=>a-b)
    const ms=performance.now()-probe.first
    return { ms,frames:times.length, fps:1000*times.length/ms, p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],
      heapBefore:probe.liveHeap,heapAfter:performance.memory?.usedJSHeapSize,contexts:probe.contexts,
      opened:probe.created-probe.createdAt,peak:probe.peak,active:probe.streams.size,errors:probe.errors.slice() }
  }
}

export async function browser(run) {
  const chrome=process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  const profile=await mkdtemp(join(tmpdir(),'veyrath-ost-'))
  const server=await preview({preview:{host:'127.0.0.1',port:0,open:false},logLevel:'error'})
  const base='http://127.0.0.1:'+server.httpServer.address().port
  const child=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true})
  let ws
  try {
    let port
    for(let i=0;i<120&&!port;i++){
      try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0]}catch{await sleep(100)}
    }
    const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
    ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
    await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej})
    let seq=0
    const listeners = new Map()
    const pending=new Map()
    ws.onmessage = message=>{
      const answer=JSON.parse(message.data)
      if(answer.method) {listeners.get(answer.method)?.(answer.params);return}
      const task=pending.get(answer.id)
      if(!task)return
      pending.delete(answer.id)
      if(answer.error) task.reject(Error(task.method+' · '+answer.error.message))
      else task.resolve(answer.result)
    }
    function cdp(method,params={}) {
      return new Promise((resolve,reject)=>{ pending.set(++seq,{resolve,reject,method:method+' '+String(params.expression??'').slice(0,120)});ws.send(JSON.stringify({id:seq,method,params})) })
    }
    const evaluate=async expression=>{
      const response=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
      if(response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description??response.exceptionDetails.text)
      return response.result.value
    }
    async function until(condition, timeout=9000) {
      const limit=Date.now()+timeout
      while(Date.now()<limit) {
        try { if(await evaluate(condition))return } catch { /* navigating */ }
        await sleep(55)
      }
      throw Error('Tempo limite: '+condition+' · '+await evaluate("JSON.stringify([location.href,window.ost?.describe(),document.body.innerText.slice(0,250)])"))
    }
    async function click(selector) {
      await until('!!document.querySelector('+JSON.stringify(selector)+')')
      await evaluate('document.querySelector('+JSON.stringify(selector)+').click()')
      await sleep(80)
    }
    async function gesture() {
      for(const type of ['keyDown','keyUp']) await cdp('Input.dispatchKeyEvent',{type,key:'Tab',code:'Tab',windowsVirtualKeyCode:9})
      await until("ost.ctx?.state==='running'")
    }
    const resize = (width,height) => cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
    await cdp('Page.enable')
    await cdp('Page.bringToFront')
    await cdp('Emulation.setFocusEmulationEnabled',{enabled:true})
    await cdp('Runtime.enable')
    await cdp('Network.enable')
    await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'('+instrument.toString()+')()'})
    await resize(1366,768)
    console.log((await cdp('Browser.getVersion')).product)
    await run({cdp,evaluate,base,until,click,gesture,resize,listeners})
  } finally {
    ws?.close()
    child.kill()
    await server.close()
    await sleep(300)
    await rm(profile,{force:true,recursive:true,maxRetries:12,retryDelay:240})
  }
}

if(process.argv.includes('--soak')) await browser(async ({base,cdp,evaluate,until,gesture,click,resize})=>{
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('veyrath.audio.v1',JSON.stringify({schema:1,battle:'auto'}));window.confirm=()=>true"})
  await resize(1366,768)
  await cdp('Page.navigate',{url:base+'/'})
  await until("!!document.querySelector('.menu-duel')")
  await gesture()
  await until("ost.snapshot()[0]?.pos>.12")
  await evaluate('ost.sample(true)')
  for (const [scene, duration] of [['menu',126],['preparation',144],['battle-01',145],['battle-02',121],['battle-01',71]]) {
    if (scene==='preparation') await click('.menu-duel')
    if (scene==='battle-01' && await evaluate("!!document.querySelector('.db-start')")) await click('.db-start:not([disabled])')
    else if(scene.startsWith('battle-')){
      await click('.bf-masthead-controls button:nth-child(3)')
    }
    await until("ost.snapshot().some(s=>s.id==='music-"+(scene==='menu'?'main-menu':scene)+"' && !s.paused)")
    const start=Date.now()
    while(Date.now()-start < duration*1000) {
      await sleep(Math.min(25000,Math.max(10,start+duration*1000-Date.now())))
      const sample=await evaluate('ost.snapshot()')
      if (sample.every(t=>t.paused)) console.log('Pausa observada',await evaluate('JSON.stringify(ost.describe())'))
      console.log(scene,Date.now()-start,JSON.stringify(sample))
    }
  }
  const data=await evaluate('({stats:ost.end(),streams:ost.snapshot(),starts:ost.tracks})')
  console.log('Sustentado',JSON.stringify(data))
  assert.equal(data.stats.contexts,1)
  assert.ok(data.stats.peak<=2 && data.stats.active===1)
  assert.deepEqual(data.stats.errors,[])
  for (const name of ['main-menu','preparation','battle-01','battle-02']) assert.ok(data.starts.filter(e=>e.id==='music-'+name).length>=2)
})
