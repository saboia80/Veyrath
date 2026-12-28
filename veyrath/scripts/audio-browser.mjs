import assert from 'node:assert/strict'

// Test-only monitoring of Web Audio output. No microphone, recording or production globals.
function monitor() {
  window.addEventListener('error',e=>{if(e.message) document.body?.setAttribute('data-audio-error',e.message)})
  const Real = window.AudioContext
  window.probe = { count:0, starts:[], active:0, peak:0, ended:0, level:0, requests:0 }
  const probe = window.probe
  window.AudioContext = class extends Real {
    constructor(...args) {
      super(...args)
      probe.count++
      probe.context = this
    }
    createDynamicsCompressor() {
      const compressor = super.createDynamicsCompressor()
      const meter = this.createAnalyser()
      compressor.connect(meter)
      const data = new Float32Array(meter.fftSize)
      function sample() {
        meter.getFloatTimeDomainData(data)
        for (const value of data) probe.level = Math.max(probe.level,Math.abs(value))
        if (meter.context.state !== 'closed') requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
      return compressor
    }
    createBufferSource() {
      const source = super.createBufferSource()
      const start = source.start.bind(source)
      source.start = (...args) => {
        probe.starts.push({ time:performance.now(), stage:document.querySelector('.cin-layer')?.dataset.stage ?? '', duration:args[2] })
        probe.peak = Math.max(probe.peak, ++probe.active)
        source.addEventListener('ended',()=>{probe.active--; probe.ended++},{once:true})
        return start(...args)
      }
      return source
    }
  }
  const request = window.fetch
  window.fetch = (...args) => {
    if (String(args[0]).includes('/assets/audio/')) probe.requests++
    return request(...args)
  }
}

export async function verifyAudio({ cdp, evaluate, click, waitFor, open, shot, base, fusionBase, delay }) {
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'('+monitor.toString()+')()'})
  const gesture = async () => {
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9})
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9})
    await waitFor(()=>evaluate("window.probe.context?.state==='running'"))
  }
  const screen = async (url,w,h) => {
    await cdp('Emulation.setDeviceMetricsOverride',{width:w,height:h,mobile:false,deviceScaleFactor:1})
    await cdp('Page.navigate',{url})
    await waitFor(()=>evaluate("document.readyState==='complete' && !!document.querySelector('.vx-menu,.vx-menu-links')"))
  }
  const start = async (i=0) => {
    await click('.field.active .convergence-button')
    await click('.fusion-card:has([data-card-id=alpha-'+(i===0?'026':'033')+']) .vc-action')
    await click('[data-material=fixture-0-'+i+']')
    await click('[data-material=fixture-0-'+(i+1)+']')
    await click('[data-slot="'+i+'"]')
    await click('.fusion-confirm')
    await waitFor(()=>evaluate("!!document.querySelector('.cin-layer')"))
  }
  const fixture = fusionBase + '/__fusion-fixture?cin=full'
  const ended = () => waitFor(()=>evaluate("!document.querySelector('.cin-layer,.vfx-layer') && window.probe.active===0"),160)
  const matrix = [[1920,1080],[1600,900],[1366,768],[1280,720]]
  for(const [w,h] of matrix) {
    await screen(base+'/',w,h)
    assert.equal(await evaluate('window.probe.count'),0)
    await gesture()
    await click('.menu-settings')
    await waitFor(()=>evaluate("document.querySelectorAll('.audio-sliders input').length===5"))
    assert.equal(await evaluate("window.probe.count"),1)
    assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.audio-options input,.audio-options select,.audio-options button')].every(n=>n.getBoundingClientRect().right<=innerWidth)"))
    await evaluate("document.querySelector('.audio-options').scrollIntoView({block:'end',behavior:'instant'})")
    await delay(160)
    await shot('audio-configuracoes-'+w+'x'+h+'.png')
    await click('.audio-actions button')
    await waitFor(()=>evaluate("window.probe.level>0"))
    assert.equal(await evaluate("window.probe.count"),1)
    const played=await evaluate("window.probe.starts.length")
    await click('.audio-checks input')
    await click('.audio-actions button')
    assert.equal(await evaluate("window.probe.starts.length"),played)
    await evaluate("localStorage.setItem('veyrath.audio.v1',JSON.stringify({...JSON.parse(localStorage.getItem('veyrath.audio.v1')),muted:false,ui:32}))")
    await cdp('Page.reload',{ignoreCache:true})
    await waitFor(()=>evaluate("!!document.querySelector('.menu-settings')&&window.probe.count===0"))
    await gesture()
    await click('.menu-settings')
    await waitFor(()=>evaluate("document.querySelector('[data-channel=ui]')?.value==='32'"))
    await click('.audio-actions button:last-child')
    assert.equal(await evaluate("document.querySelector('[data-channel=ui]').value"),'65')
    assert.equal(await evaluate("window.probe.requests"),0)
    await click('.vx-home')
    await click('.menu-duel')
    await waitFor(()=>evaluate("!!document.querySelector('.db-start:not([disabled])')"))
    await click('.db-start')
    await waitFor(()=>evaluate("!!document.querySelector('.bf-app')"))
    await click('.bf-advance')
    await waitFor(()=>evaluate("window.probe.starts.some(x=>x.duration>0 && x.duration<=.42)"))
    await click('.bf-masthead-controls button:nth-child(3)')
    await click('.bf-masthead-controls button:nth-child(3)')
    await waitFor(()=>evaluate("window.probe.active===0"))
    assert.equal(await evaluate('window.probe.count'),1)
    await open(fixture,w,h)
    assert.equal(await evaluate('window.probe.count'),0)
    await gesture()
    await start()
    await waitFor(()=>evaluate("window.probe.starts.some(x=>x.stage==='materials')"))
    await click('.cin-skip')
    await ended()
    assert.equal(await evaluate("window.probe.starts.some(x=>x.stage==='reveal'||x.stage==='materialize')"),false)
    assert.equal(await evaluate("document.querySelectorAll('.field.active .field-card').length"),4)
    assert.equal(await evaluate('window.probe.count'),1)
    console.log(w+'x'+h+': ativação, Web Audio real, saída medida, mute, recarga, reinícios e pulo aprovados')
  }
  for(const muted of [true,false]) {
    await open(fixture,1366,768)
    await evaluate("localStorage.setItem('veyrath.audio.v1',JSON.stringify({schema:1,muted:"+muted+"}))")
    await open(fixture,1366,768)
    if(!muted) await gesture()
    await evaluate(`(()=>{const times=[];window.audioFrames=times;const sample=t=>{times.push(t);if(t-times[0]<12000)requestAnimationFrame(sample)};requestAnimationFrame(sample)})()`)
    await start()
    await ended()
    await start(2)
    await ended()
    const report=await evaluate(`(()=>{const t=window.audioFrames,d=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b),p=window.probe;return {ms:t.at(-1)-t[0],frames:d.length,p50:d[Math.floor(d.length*.5)],p95:d[Math.floor(d.length*.95)],heap:performance.memory?.usedJSHeapSize,contexts:p.count,peak:p.peak,active:p.active,starts:p.starts.length,ended:p.ended,markers:p.starts.filter(x=>x.stage).map(x=>x.stage),magnitude:p.level,remaining:document.querySelectorAll('.cin-layer,.vfx-layer').length}})()`)
    console.log('Áudio 1366x768, 1×, intensidade média, mute='+muted+' '+JSON.stringify(report))
    assert.equal(report.contexts,muted?0:1)
    assert.equal(report.remaining,0)
    assert.equal(report.active,0)
    assert.equal(report.starts,report.ended)
    if(muted) assert.equal(report.starts,0)
    else {
      assert.deepEqual(report.markers,Array(2).fill(['materials','fracture','reveal','reveal','materialize']).flat())
      assert.ok(report.magnitude>0 && report.magnitude<=1)
    }
  }
  await open(fixture,1366,768)
  await gesture()
  await start()
  await evaluate("window.confirm=()=>true;setTimeout(()=>document.querySelector('.bf-masthead-controls button:last-child').click(),0)")
  await waitFor(()=>evaluate("location.href==='about:blank'"))
  await screen(base+'/',1366,768)
  await evaluate("window.originalContext=window.AudioContext;window.AudioContext=class {constructor(){throw Error('blocked')}}")
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await waitFor(()=>evaluate("!!document.querySelector('.audio-retry')"))
  await click('.menu-settings')
  assert.ok(await evaluate("!!document.querySelector('.audio-options')"))
  await evaluate("window.AudioContext=window.originalContext")
  await gesture()
  await waitFor(()=>evaluate("!document.querySelector('.audio-retry')"))
  await open(fixture+'&reset=1',1366,768)
  await gesture()
  await evaluate("window.__resume=window.probe.context")
  await click('.bf-masthead-controls button:nth-child(3)')
  assert.equal(await evaluate("window.__resume===window.probe.context"),true)
  await evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
  await waitFor(()=>evaluate("window.probe.context.state==='suspended'"))
  await evaluate("Object.defineProperty(document,'hidden',{value:false,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))")
  await gesture()
  assert.equal(await evaluate('window.probe.count'),1)
  console.log('Saída durante reprodução, bloqueio, recuperação e suspensão aprovados')
}
