import { spawn } from 'node:child_process'
import { createServer as httpServer } from 'node:http'
import { mkdir, mkdtemp, readFile, readdir, writeFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer as viteServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const captures = join(root, 'docs', 'screenshots')
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

async function waitFor(check, attempts = 420) {
  for (let i = 0; i < attempts; i++) {
    try {
      const result = await check()
      if (result) return result
    } catch { /* The browser or UI may still be starting. */ }
    await delay(80)
  }
  throw new Error('Tempo limite ao aguardar a condição visual.')
}

async function galleryHtml() {
  const vite = await viteServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  try {
    const { CardFace } = await vite.ssrLoadModule('/src/components/cards/Card.tsx')
    const { cardInformation } = await vite.ssrLoadModule('/src/components/cards/cardInformation.ts')
    const { definition } = await vite.ssrLoadModule('/src/cards/alpha.ts')
    const { default: App } = await vite.ssrLoadModule('/src/App.tsx')
    const { createGame } = await vite.ssrLoadModule('/src/engine/index.ts')
    const css = (await readdir(join(dist, 'assets'))).find(name => name.endsWith('.css'))
    const samples = ['alpha-001', 'alpha-004', 'alpha-008', 'alpha-019', 'alpha-025'].map(id => {
      const card = definition(id)
      return '<section class="sample"><h2>' + card.faction + '</h2>' + renderToStaticMarkup(createElement(CardFace, { info: cardInformation(card), variant: 'detail' })) + '</section>'
    }).join('')
    const gallery = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/><link rel="stylesheet" href="/assets/' + css + '"><style>body{margin:0;background:radial-gradient(ellipse at top,#251e38,#080b14 70%);color:#f3eef9;font-family:system-ui,sans-serif}.gallery{max-width:1690px;margin:auto;padding:68px 45px}.gallery>header{margin-bottom:42px}h1{font-size:44px;letter-spacing:.12em;color:#eee2fa}.gallery>header p{color:#a69bcb;letter-spacing:.1em;text-transform:uppercase}.samples{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:20px}.sample h2{font-size:19px;font-weight:500;letter-spacing:.08em;margin-bottom:12px;color:#d8d5e9}.sample .vc-detail{width:100%;height:auto;aspect-ratio:2/3}.gallery .note{margin-top:36px;color:#9fa8bf;font-size:15px}</style></head><body><main class="gallery"><header><p>Veyrath · Alpha 001 · 0.8.4b</p><h1>Cinco facções</h1></header><div class="samples">' + samples + '</div><p class="note">Artes oficiais Alpha 0.0.1 · regras atuais consultáveis no inspetor</p></main></body></html>'
    const layouts = {}
    for (let count = 1; count <= 8; count++) {
      const game = createGame(undefined, () => 0)
      game.turn = 12
      game.phase = 'Preparação'
      game.dimension = { id:'fixture-dimension',definitionId:'alpha-020',owner:0 }
      for (const p of game.players) {
        p.essence = 8; p.capacity = 10
        p.creatures = Array.from({length:5},(_,i) => {
          const id = 'alpha-' + String((p.id ? 6 : 1) + i).padStart(3,'0')
          const card = definition(id)
          return {id:'fixture-field-'+p.id+'-'+i,definitionId:id,summonedTurn:1,attacked:i===1,resistance:card.resistance,maxResistance:card.resistance,modifiers:i===0?[{kind:'shield',amount:400,expiresTurn:null,negative:false,removable:true}]:[]}
        })
        p.support = Array.from({length:3},(_,i)=>({id:'fixture-trap-'+p.id+'-'+i,definitionId:'alpha-'+String(21+i),placedTurn:1,order:i}))
      }
      game.players[0].hand = ['alpha-009','alpha-012','alpha-001','alpha-014','alpha-016','alpha-022','alpha-008','alpha-025'].slice(0,count).map((definitionId,i)=>({id:'fixture-hand-'+i,definitionId}))
      layouts[count] = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="/assets/'+css+'"></head><body><div id="root">' + renderToStaticMarkup(createElement(App,{initialGame:game})) + '</div></body></html>'
    }
    return { gallery, layouts }
  } finally { await vite.close() }
}

const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png', '.gif':'image/gif', '.mp4':'video/mp4', '.svg':'image/svg+xml', '.webp':'image/webp' }
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const artManifest = JSON.parse(await readFile(join(root,'scripts','official-art-manifest.json'),'utf8'))
assert.equal(artManifest.schemaVersion,1)
assert.equal(artManifest.originalAssetCount,50)
assert.equal(artManifest.assets.length,50)
assert.equal(artManifest.derivedIcons.length,6)
const artFolders = ['creatures','Spells','Convergence','molduras','Arenas','Backgrounds','Branding','Icons']
const actualOriginalPaths = []
for (const folder of artFolders) {
  for (const name of await readdir(join(root,'src','art',folder))) {
    if (/\.(webp|png|gif|mp4)$/i.test(name)) actualOriginalPaths.push('src/art/'+folder+'/'+name)
  }
}
assert.deepEqual(actualOriginalPaths.sort(),artManifest.assets.map(asset=>asset.path).sort(),'O manifesto deve cobrir exatamente todos os assets originais')
for (const asset of artManifest.assets) {
  const bytes = await readFile(join(root,asset.path))
  assert.equal(bytes.length,asset.bytes,asset.path+' teve o tamanho alterado')
  assert.equal(sha(bytes),asset.sha256,asset.path+' teve o SHA-256 alterado')
}
const sourceIcons = artManifest.assets.filter(asset=>asset.path.startsWith('src/art/Icons/'))
const shippedOriginals = artManifest.assets.filter(asset=>!asset.path.startsWith('src/art/Icons/'))
assert.equal(sourceIcons.length,6)
assert.equal(shippedOriginals.length,44)
for (const icon of artManifest.derivedIcons) {
  const bytes = await readFile(join(root,icon.path))
  assert.equal(bytes.length,icon.bytes,icon.path+' teve o tamanho alterado')
  assert.equal(sha(bytes),icon.sha256,icon.path+' teve o SHA-256 alterado')
}
const built = new Set()
for (const name of await readdir(join(dist,'assets'))) {
  if (/\.(webp|png|gif|mp4)$/i.test(name)) built.add(sha(await readFile(join(dist,'assets',name))))
}
const setupHall = { path:'src/assets/duel-setup-hall.png', format:'PNG', width:1344, height:756,
  bytes:1083964, sha256:'5d08f89d975ae014e86434c8473ce7bc0693b3334ef10fd59d4e6e9ebf7c6526' }
const setupArtwork = [setupHall,
  {path:'src/assets/card_frame.png',format:'PNG',width:1344,height:756,bytes:1391479,sha256:'dbc4dbff8e06fccb414f24ba0d064a98798ba50f78cdc1f517cc04a190788be2'},
  {path:'src/assets/btn_start_duel.png',format:'PNG',width:1344,height:756,bytes:958629,sha256:'cc994a1bf4625883ec784256ed1ba623e609e2f71e7c481559bd64378aea5215'},
  {path:'src/assets/badge_valid.png',format:'PNG',width:1024,height:1024,bytes:505961,sha256:'45060fdb6a97911b3ce2c19b18e955658b8103ec5aefc1cef570608b355c9f03'},
  {path:'src/assets/profile-bar.png',format:'PNG',width:1344,height:756,bytes:365304,sha256:'edbd50817ff4862f3a7e5bf049eac83d2e0d86b964c0a01fb4b8efa066741c95'},
  {path:'src/assets/menu-button.png',format:'PNG',width:1344,height:756,bytes:636733,sha256:'d812adcec3e0cff1c5886b69525cbc14cd5b69bede62842bda908b436780a0f5'},
  {path:'src/assets/player-title.png',format:'PNG',width:1344,height:756,bytes:664924,sha256:'29efea44549016741e56c5e86c08ed0ec261aee516bdff6c810ecb91affc01ed'},
  {path:'src/assets/initiative-background.mp4',format:'MP4',bytes:14894512,sha256:'9dde17f6a8aecb6ea3fbe3e11e8d11ea6eb53820b8bc2b0223987bd35bdb4418'},
  {path:'src/assets/initiative-frame.png',format:'PNG',width:895,height:1120,bytes:1215604,sha256:'26ee466615f4817997577f7ef28a1dbbc38c3c298a6b8858ec4909e7551a3f32'},
  {path:'src/assets/initiative-coin.png',format:'PNG',width:1024,height:1024,bytes:0,sha256:'5156c282a0bb352342d9f41a950c5ec5b7926b983b487a27c5fd074cb7327ae9'},
]
for (const asset of setupArtwork) {
  const bytes = await readFile(join(root,asset.path))
  assert.equal(bytes.length,asset.bytes,asset.path+' teve o tamanho alterado')
  assert.equal(sha(bytes),asset.sha256,asset.path+' teve o SHA-256 alterado')
}
const expectedBuiltAssets = [...shippedOriginals,...artManifest.derivedIcons,...setupArtwork]
const expectedBuiltHashes = new Set(expectedBuiltAssets.map(asset=>asset.sha256))
assert.equal(expectedBuiltAssets.length,59)
assert.equal(expectedBuiltHashes.size,59,'Os assets compilados devem ser únicos')
assert.equal(built.size,59,'O build deve incluir as artes da preparação e do menu')
assert.deepEqual([...built].sort(),[...expectedBuiltHashes].sort(),'Os bytes emitidos devem corresponder aos originais permitidos e aos derivados registrados')
assert.ok(sourceIcons.every(asset=>!built.has(asset.sha256)),'Os ícones originais grandes não devem ser enviados ao cliente')
const sourceIconBytes = sourceIcons.reduce((sum,asset)=>sum+asset.bytes,0)
const optimizedIconBytes = artManifest.derivedIcons.reduce((sum,asset)=>sum+asset.bytes,0)
assert.ok(optimizedIconBytes<sourceIconBytes*.1,'Os ícones derivados devem reduzir em pelo menos 90% o payload dos ícones')
const emittedImages = new Map()
for (const name of await readdir(join(dist,'assets'))) {
  if (!/\.(webp|png|gif)$/i.test(name)) continue
  emittedImages.set(sha(await readFile(join(dist,'assets',name))),name)
}
const decodeInput = expectedBuiltAssets.filter(asset=>asset.format!=='MP4').map(asset=>({
  name:emittedImages.get(asset.sha256),width:asset.width,height:asset.height,
}))
console.log('50 assets originais auditados; 57 imagens e 2 vídeos verificados, incluindo 6 ícones reduzidos em '+Math.round((1-optimizedIconBytes/sourceIconBytes)*100)+'%')
const { gallery, layouts } = await galleryHtml()
const server = httpServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    if (pathname === '/__card-gallery') { res.writeHead(200, {'Content-Type':mime['.html']}); res.end(gallery); return }
    // SSR gallery uses Vite development URLs for the original assets.
    if (pathname.startsWith('/__layout/')) { const html=layouts[Number(pathname.split('/').at(-1))]; res.writeHead(html?200:404,{'Content-Type':mime['.html']}); res.end(html); return }
    const sourceRoot = pathname.startsWith('/src/art/') ? join(root,'src','art')
      : pathname.startsWith('/src/assets/') ? join(root,'src','assets') : undefined
    const allowed = sourceRoot ?? dist
    const file = sourceRoot ? resolve(root, '.' + pathname) : resolve(dist, '.' + (pathname === '/' ? '/index.html' : pathname))
    if (file !== allowed && !file.startsWith(allowed + sep)) { res.writeHead(403); res.end(); return }
    const data = await readFile(file)
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' })
    res.end(data)
  } catch { res.writeHead(404); res.end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
const profile = await mkdtemp(join(tmpdir(), 'veyrath-cards-'))
await mkdir(captures, { recursive:true })
const browser = spawn(chrome, ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir=' + profile,'about:blank'], { stdio:'ignore', windowsHide:true })
let socket, fusionVite
try {
  const port = await waitFor(async () => (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0])
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
  const ws = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl)
  socket = ws
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once:true }); ws.addEventListener('error', reject, { once:true }) })
  let nextId = 0
  const calls = new Map()
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data)
    if(message.method==='Page.javascriptDialogOpening'&&message.params.type==='beforeunload'){ws.send(JSON.stringify({id:++nextId,method:'Page.handleJavaScriptDialog',params:{accept:true}}));return}
    if (!message.id) return
    const call = calls.get(message.id)
    if (!call) return
    calls.delete(message.id)
    if (message.error) call.reject(new Error(message.error.message))
    else call.resolve(message.result)
  })
  function cdp(method, params = {}) {
    return new Promise((resolve, reject) => { const id = ++nextId; calls.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })) })
  }
  async function evaluate(expression) {
    const result = await cdp('Runtime.evaluate', { expression, awaitPromise:true, returnByValue:true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text)
    return result.result.value
  }
  async function click(selector) { await evaluate('document.querySelector(' + JSON.stringify(selector) + ')?.click()'); await delay(70) }
  async function open(url, width, height) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor:1, mobile:false })
    await cdp('Page.navigate', { url })
    if (url===base+'/') {
      await waitFor(()=>evaluate("!!document.querySelector('.db-menu')"))
      await click('.menu-duel')
      await waitFor(()=>evaluate("!!document.querySelector('.db-start:not([disabled])')"))
      await click('.db-start')
    }
    try { await waitFor(() => evaluate("document.readyState==='complete' && !!document.querySelector('.vc-card')"),520) }
    catch(error){
      if(!url.includes('/__fusion-fixture'))throw error
      console.log('Fixture recarregada:', await evaluate("location.href + ' · ' + document.body.innerText.slice(0,180)"))
      await cdp('Page.navigate',{url:url+(url.includes('?')?'&':'?')+'retry='+Date.now()})
      await waitFor(()=>evaluate("document.readyState==='complete' && !!document.querySelector('.vc-card')"),540)
    }
    await delay(250)
  }
  async function shot(name) {
    const result = await cdp('Page.captureScreenshot', { format:'png', fromSurface:true })
    await writeFile(join(captures, name), Buffer.from(result.data, 'base64'))
  }
  const digest = () => evaluate("JSON.stringify({turn:document.querySelector('.turnbar').innerText,history:document.querySelector('aside ol').innerText,hand:[...document.querySelectorAll('.hand-card-control .vc-card')].map(c=>c.dataset.cardId),fields:[...document.querySelectorAll('.field-card .vc-card')].map(c=>c.dataset.cardId),resources:[...document.querySelectorAll('.resources')].map(c=>c.innerText)})")
  async function inspectTest() {
    const before = await digest()
    const point = await evaluate("(()=>{const r=document.querySelector('.hand-card-control .vc-action').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    await cdp('Input.dispatchMouseEvent', { type:'mousePressed', x:point[0], y:point[1], button:'right', buttons:2, clickCount:1 })
    await cdp('Input.dispatchMouseEvent', { type:'mouseReleased', x:point[0], y:point[1], button:'right', buttons:0, clickCount:1 })
    await waitFor(() => evaluate("!!document.querySelector('.vc-inspector-dialog')"))
    assert.equal(await digest(), before, 'Botão direito não deve executar ação')
    await cdp('Input.dispatchKeyEvent', { type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27 })
    await cdp('Input.dispatchKeyEvent', { type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27 })
    await waitFor(() => evaluate("!document.querySelector('.vc-inspector-dialog')"))
    await click('.hand-card-control .vc-inspect')
    await waitFor(() => evaluate("!!document.querySelector('.vc-inspector-dialog')"))
    await click('.vc-inspector-header button')
    await waitFor(() => evaluate("!document.querySelector('.vc-inspector-dialog')"))
    await click('.hand-card-control .vc-inspect')
    await click('.vc-inspector-overlay')
    await waitFor(() => evaluate("!document.querySelector('.vc-inspector-dialog')"))
    assert.equal(await digest(), before, 'Inspeção acessível e fechamento não devem modificar partida')
  }
  const deckOnly = process.argv.includes('--deck-only')
  const audioOnly = process.argv.includes('--audio-only')
  const fusionOnly = process.argv.includes('--fusion-only') || audioOnly
  const duelOnly = process.argv.includes('--duel-only')
  const identityOnly=process.argv.includes('--identity-only')
  const animationOnly = process.argv.includes('--animation-only')
  await cdp('Page.enable')
  await cdp('Page.bringToFront')
  await cdp('Emulation.setFocusEmulationEnabled',{enabled:true})
  await cdp('Runtime.enable')
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source:"let seed=26;Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}" })
  await cdp('Network.enable')
  if (!deckOnly && !identityOnly && !animationOnly) {
  if (!fusionOnly) {
  await cdp('Network.setBlockedURLs', { urls:[base + '/assets/*.webp'] })
  await open(base + '/', 1366, 768)
  await waitFor(() => evaluate("document.querySelectorAll('.vc-artwork img').length===5 && [...document.querySelectorAll('.vc-artwork img')].every(i=>i.complete&&i.naturalWidth>0)"))
  await cdp('Network.setBlockedURLs', { urls:[base + '/assets/*.webp', base + '/assets/cards/artwork/*'] })
  await open(base + '/', 1366, 768)
  await waitFor(() => evaluate("document.querySelectorAll('.vc-art-placeholder').length===document.querySelectorAll('.vc-card').length"))
  assert.equal(await evaluate("document.querySelectorAll('.vc-art-placeholder').length"), 5, 'Arte indisponível deve ter fallback visual')
  await waitFor(() => evaluate("!!document.querySelector('.bf-arena-structure')&&document.querySelectorAll('.vx-official-icon-fallback').length===document.querySelectorAll('.vx-official-icon').length"))
  assert.equal(await evaluate("!!document.querySelector('.bf-official-arena')"),false)
  await shot('arena-fallback-1366x768.png')
  await cdp('Network.setBlockedURLs', { urls:[] })
  console.log('Fallback de ilustrações ausentes aprovado no navegador')
  await open(base + '/', 1366, 768)
  const decoded = await evaluate(`Promise.all(${JSON.stringify(decodeInput)}.map(record=>new Promise(resolve=>{
    const img=new Image();img.onload=()=>resolve({name:record.name,width:img.naturalWidth,height:img.naturalHeight,expectedWidth:record.width,expectedHeight:record.height});
    img.onerror=()=>resolve({name:record.name,width:0,height:0,expectedWidth:record.width,expectedHeight:record.height});img.src='/assets/'+encodeURIComponent(record.name);
  })))`)
  assert.equal(decoded.length,57)
  assert.ok(decoded.every(img => img.width===img.expectedWidth&&img.height===img.expectedHeight), 'Todas as imagens devem decodificar nas dimensões registradas')
  console.log('57 imagens decodificadas no Chrome com dimensões registradas')
  for (const [width, height] of [[1920,1080],[1600,900],[1366,768],[1280,720]]) {
    await open(base + '/', width, height)
    await waitFor(()=>evaluate("document.querySelector('.bf-official-arena')?.complete&&document.querySelector('.bf-official-arena').naturalWidth===1344&&[...document.querySelectorAll('.vx-official-icon img')].every(i=>i.complete&&i.naturalWidth===256)"))
    assert.ok(await evaluate("document.querySelectorAll('.bf-playfield .field-card').length===0&&!document.querySelector('.bf-dimensional-zone').dataset.active.includes('true')"))
    const arenaBounds=await evaluate("(()=>{const r=document.querySelector('.bf-environment').getBoundingClientRect(),p=document.querySelector('.bf-playfield').getBoundingClientRect(),h=document.querySelector('.bf-hand-shell').getBoundingClientRect(),s=document.querySelector('.bf-history').getBoundingClientRect();return {inside:r.left>=p.left&&r.top>=p.top&&r.right<=p.right&&r.bottom<=p.bottom,aboveHand:r.bottom<=h.top,clearOfHistory:r.right<=s.left}})()")
    assert.ok(arenaBounds.inside&&arenaBounds.aboveHand&&arenaBounds.clearOfHistory,JSON.stringify(arenaBounds))
    await shot('arena-vazia-'+width+'x'+height+'.png')
    await click('.controls button:first-child')
    await click('.controls button:first-child')
    assert.equal(await evaluate("document.querySelector('nav .current').textContent"), 'Preparação')
    await inspectTest()
    const beforeGuide = await digest()
    await click('.masthead-controls button:first-child')
    await waitFor(() => evaluate("!!document.querySelector('.affinity-guide')"))
    assert.equal(await evaluate("document.querySelectorAll('.affinity-guide li').length"), 5)
    assert.ok(await evaluate("document.querySelector('.affinity-guide').innerText.includes('+15%')"))
    if (width === 1920) await shot('guia-afinidades-1920x1080.png')
    await click('.affinity-guide button')
    assert.equal(await digest(), beforeGuide)
    await cdp('Input.dispatchMouseEvent', { type:'mouseMoved', x:2, y:2 })
    await delay(80)
    const beforeHover = await digest()
    const hoverPoint = await evaluate("(()=>{const r=document.querySelector('.hand-card-control .vc-action').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
    await cdp('Input.dispatchMouseEvent', { type:'mouseMoved', ...hoverPoint })
    await waitFor(() => evaluate("!!document.querySelector('.vc-hover-preview')"))
    assert.ok(await evaluate("(()=>{const r=document.querySelector('.vc-hover-preview').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&getComputedStyle(document.querySelector('.vc-hover-preview')).pointerEvents==='none'})()"))
    assert.ok(await evaluate("(()=>{const r=document.querySelector('.vc-hover-preview').getBoundingClientRect();return !("+hoverPoint.x+">=r.left&&"+hoverPoint.x+"<=r.right&&"+hoverPoint.y+">=r.top&&"+hoverPoint.y+"<=r.bottom)})()"))
    assert.equal(await digest(), beforeHover)
    if(width===1920) await shot('hover-1920x1080.png')
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
    await waitFor(() => evaluate("!document.querySelector('.vc-hover-preview')"))
    // Play both sides with the same seeded shuffle until the board displays creatures and an actual hidden trap.
    const combatRun = evaluate(`(async()=>{
      const pause=()=>new Promise(r=>setTimeout(r,35));
      let summoned=0,traps=0,hidden=false,committedAttack=false;
      for(let i=0;i<130;i++){
        const active=document.querySelector('.field.active'),enemy=document.querySelector('.field:not(.active)'),phase=document.querySelector('nav .current').textContent;
        if(document.querySelector('.overlay:not(.vc-inspector-overlay)')) break;
        const pending=document.querySelector('.pending-card-control');
        if(pending){document.querySelector('.hand-card-control .vc-action')?.click();await pause();continue;}
        const skip=[...document.querySelectorAll('.cancel-selection')].find(b=>b.textContent.includes('Dispensar'));
        if(skip){const target=enemy.querySelector('.valid-target .vc-action');(target||skip).click();await pause();continue;}
        const hiddenCards=[...enemy.querySelectorAll('.support-back')];
        if(hiddenCards.length) hidden=hiddenCards.every(c=>!c.querySelector('[data-card-id],[data-faction],[data-kind],.vc-inspect')&&c.innerText.trim()==='');
        if(hidden&&summoned>=4&&active.querySelectorAll('.field-card').length&&enemy.querySelectorAll('.field-card').length&&phase==='Preparação'&&document.querySelectorAll('.hand-card-control').length>=3) break;
        if(phase==='Preparação'){
          const essence=Number(active.querySelector('.resources b').textContent.split('/')[0]), cards=[...document.querySelectorAll('.hand-card-control')];
          const affordable=cards.filter(c=>Number(c.querySelector('.vc-cost').textContent)<=essence);
          const trap=affordable.find(c=>c.querySelector('[data-kind="trap"]'));
          const creature=affordable.find(c=>c.querySelector('[data-kind="creature"]'));
          if(trap&&active.querySelectorAll('.support-back').length<1){trap.querySelector('.vc-action').click();traps++;await pause();continue;}
          if(creature&&active.querySelectorAll('.field-card').length<2){creature.querySelector('.vc-action').click();summoned++;await pause();continue;}
          document.querySelector('.controls button:first-child').click();await pause();continue;
        }
        if(phase==='Combate'&&!committedAttack){
          const candidates=[...active.querySelectorAll('.field-card')].filter(c=>c.innerText.includes('Em campo')||c.innerText.includes('Habilidade disponível'));
          const cycle=['Primordial','Tecnológica','Arcana','Abissal','Celestial'];
          const enemyFactions=[...enemy.querySelectorAll('.field-card .vc-card')].map(c=>c.dataset.faction);
          const attacker=candidates.find(c=>enemyFactions.includes(cycle[(cycle.indexOf(c.querySelector('.vc-card').dataset.faction)+1)%5]))||candidates[0];
          const target=enemy.querySelector('.field-card');
          if(attacker&&target){
            attacker.querySelector('.vc-action').click();await pause();
            const marked = enemy.querySelector('.vc-combat-badge[data-relation="advantage"]') || enemy.querySelector('.vc-combat-badge');
            if(marked&&!window.__affinityCapture){
              const targetControl=marked.closest('.field-card');
              targetControl.querySelector('.vc-action').focus();await pause();
              const r=targetControl.getBoundingClientRect();
              window.__affinityCapture={x:r.x+r.width/2,y:r.y+r.height/2,relation:marked.dataset.relation};
              for(let j=0;j<600&&!window.__affinityResume;j++) await pause();
              targetControl.querySelector('.vc-action').click();
            }else target.querySelector('.vc-action').click();
            await pause();committedAttack=[...document.querySelectorAll('aside li')].some(li=>li.textContent.includes('declarou um ataque'));
          }
        }
        document.querySelector('.controls button:first-child').click();await pause();
      }
      return {summoned,traps,hidden,committedAttack};
    })()`)
    const affinityPoint = await waitFor(() => evaluate("window.__affinityCapture"), 200)
    assert.equal(affinityPoint.relation, 'advantage', 'O duelo preparado deve exibir uma vantagem real')
    const beforeEstimate = await digest()
    await cdp('Input.dispatchMouseEvent', {type:'mouseMoved',x:affinityPoint.x,y:affinityPoint.y})
    await waitFor(() => evaluate("!!document.querySelector('.vc-hover-preview .vc-combat-estimate')"))
    assert.ok(await evaluate("document.querySelector('.vc-hover-preview .vc-combat-estimate').innerText.includes('Efeitos ocultos')"))
    assert.ok(await evaluate("document.querySelector('.vc-hover-preview .vc-affinity-profile').innerText.includes('Vulnerável a')"))
    assert.ok(await evaluate("(()=>{const r=document.querySelector('.vc-hover-preview').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"))
    assert.ok(await evaluate("[...document.querySelectorAll('.vc-full-art .vc-combat-badge')].every(b=>{const a=b.getBoundingClientRect(),i=b.closest('.vc-card').querySelector('.vc-official-image').getBoundingClientRect();return a.left>=i.right-1})"), 'Indicadores não devem cobrir a arte')
    assert.equal(await digest(),beforeEstimate)
    assert.equal(await evaluate("!!document.querySelector('.field:not(.active) .support-back [data-faction]')"),false)
    await shot('afinidade-'+width+'x'+height+'.png')
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
    await evaluate("window.__affinityResume=true")
    const result = await combatRun
    console.log('Prévia de afinidade '+width+'x'+height+': '+affinityPoint.relation)
    assert.ok(result.summoned >= 4 && result.traps > 0 && result.hidden && result.committedAttack, JSON.stringify(result))
    assert.ok(await evaluate("document.documentElement.scrollHeight<=innerHeight"), 'A página não deve rolar')
    assert.ok(await evaluate("[...document.querySelectorAll('.vc-stats')].every(s=>{const a=s.querySelector('.vc-attack').getBoundingClientRect(),b=s.querySelector('.vc-resistance').getBoundingClientRect();return a.right<=b.left+1||a.bottom<=b.top+1})"), 'Ataque e resistência devem ocupar colunas independentes')
    try {
      await waitFor(() => evaluate("[...document.querySelectorAll('.app .vc-card')].every(c=>{const i=c.querySelector('.vc-official-image');return i&&i.complete&&i.naturalWidth>0&&getComputedStyle(i).objectFit==='contain'})"))
    } catch (error) {
      console.log('Cartas com problema',await evaluate("[...document.querySelectorAll('.app .vc-card')].map(c=>[c.dataset.cardId,c.parentElement.className,c.querySelector('.vc-official-image')?.naturalWidth])"))
      throw error
    }
    const hiddenPoint = await evaluate("(()=>{const r=document.querySelector('.field:not(.active) .support-back')?.getBoundingClientRect();return r?{x:r.x+r.width/2,y:r.y+r.height/2}:null})()")
    if(hiddenPoint){await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...hiddenPoint});await delay(400);assert.equal(await evaluate("!!document.querySelector('.vc-hover-preview')"),false)}
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
    await shot('campo-' + width + 'x' + height + '.png')
    if(width===1366){
      await click('.bf-history-heading button')
      assert.equal(await evaluate("document.querySelector('.bf-history-heading button').getAttribute('aria-expanded')"),'true')
      assert.equal(await evaluate("document.querySelector('#bf-history-events').hidden"),false)
      await shot('arena-historico-aberto-1366x768.png')
      await click('.bf-history-heading button')
    }
    const beforeResonance = await digest()
    assert.ok(await evaluate("[...document.querySelectorAll('.resonance-resource progress')].length===2 && [...document.querySelectorAll('.resonance-resource progress')].every(p=>p.max===10&&p.value>=0&&p.value<=10)"))
    await click('.masthead-controls button:nth-child(2)')
    await waitFor(() => evaluate("!!document.querySelector('.resonance-guide')"))
    assert.equal(await evaluate("document.querySelectorAll('.resonance-guide tbody tr').length"),4)
    assert.equal(await evaluate("document.querySelectorAll('.resonance-guide td[data-used]').length"),8)
    assert.ok(await evaluate("(()=>{const r=document.querySelector('.resonance-guide').getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"))
    assert.equal(await evaluate("!!document.querySelector('.resonance-guide [data-card-id]')"),false)
    await shot('ressonancia-guia-'+width+'x'+height+'.png')
    await click('.resonance-guide button')
    assert.equal(await digest(),beforeResonance)
    await shot('ressonancia-campo-'+width+'x'+height+'.png')
    // A real Fluxo Dimensional activation after the next renewal exercises a universal category.
    await click('.controls button:last-child')
    await click('.controls button:last-child')
    await click('.controls button:first-child')
    await click('.controls button:first-child')
    assert.equal(await evaluate("document.querySelector('nav .current').textContent"),'Preparação')
    assert.ok(await evaluate("!!document.querySelector('.hand-card-control:has([data-card-id=alpha-020]) .vc-action')"))
    await click('.hand-card-control:has([data-card-id=alpha-020]) .vc-action')
    assert.ok(await evaluate("[...document.querySelectorAll('aside li')].some(li=>li.textContent.includes('Ressonância por magia resolvida')||li.textContent.includes('Ressonância por armadilha resolvida'))"))
    const afterResolution = await digest()
    await click('.masthead-controls button:nth-child(2)')
    assert.ok(await evaluate("!!document.querySelector('.resonance-guide td[data-used=true]')"))
    await shot('ressonancia-categorias-'+width+'x'+height+'.png')
    await click('.resonance-guide button')
    assert.equal(await digest(),afterResolution)


    await click('.hand-card-control .vc-inspect')
    await waitFor(() => evaluate("!!document.querySelector('.vc-inspector-dialog')"))
    if (width === 1920) await shot('inspecao-1920x1080.png')
    await click('.vc-inspector-header button')
    // Fill the hand without spending cards, and inspect while a discard is pending.
    await evaluate(`(async()=>{
      const pause=()=>new Promise(r=>setTimeout(r,40));
      for(let i=0;i<50&&!document.querySelector('.pending-card-control')&&!document.querySelector('.overlay:not(.vc-inspector-overlay)');i++){
        const end=document.querySelector('.controls button:last-child');if(end.disabled)break;end.click();await pause();
      }
    })()`)
    assert.ok(await evaluate("!!document.querySelector('.pending-card-control')"), 'O cenário deve alcançar descarte obrigatório')
    if(width===1366) await shot('arena-descarte-obrigatorio-1366x768.png')
    await inspectTest()
    await click('.pending-card-control .vc-inspect')
    await waitFor(() => evaluate("!!document.querySelector('.vc-inspector-dialog')"))
    await click('.vc-inspector-header button')
    await click('.hand-card-control .vc-action')
    assert.ok(await evaluate("document.querySelectorAll('.hand-card-control').length<=8"), 'Limite de mão preservado')
    console.log(width + 'x' + height + ': ', JSON.stringify(result), 'inspeção, descarte e layout aprovados')
    const measurements = []
    for(let count=1;count<=8;count++){
      await open(base+'/__layout/'+count,width,height)
      await waitFor(()=>evaluate("[...document.querySelectorAll('.vc-official-image')].every(i=>i.complete&&i.naturalWidth>0)"))
      await waitFor(()=>evaluate("document.querySelector('.bf-official-arena')?.complete&&[...document.querySelectorAll('.vx-official-icon img')].every(i=>i.complete&&i.naturalWidth===256)"))
      assert.equal(await evaluate("document.querySelector('.bf-dimensional-zone').dataset.active"),'true')
      const metrics = await evaluate(`(()=>{
        const rect=e=>e.getBoundingClientRect(), hand=[...document.querySelectorAll('.hand-card-control')], fields=[...document.querySelectorAll('.field-card')];
        const arena=rect(document.querySelector('.bf-environment')),playfield=rect(document.querySelector('.bf-playfield')),handShell=rect(document.querySelector('.bf-hand-shell')),history=rect(document.querySelector('.bf-history'));
        const arenaInPlayfield=arena.left>=playfield.left&&arena.top>=playfield.top&&arena.right<=playfield.right&&arena.bottom<=playfield.bottom&&arena.bottom<=handShell.top&&arena.right<=history.left;
        const painted=i=>{const r=rect(i),s=Math.min(r.width/i.naturalWidth,r.height/i.naturalHeight);return [+(i.naturalWidth*s).toFixed(1),+(i.naturalHeight*s).toFixed(1)]};
        const cards=[...hand,...fields], inside=cards.every(c=>{const r=rect(c);return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1});
        const supportClearance=[...document.querySelectorAll('.field')].every(f=>{const support=rect(f.querySelector('.bf-support-row')),row=rect(f.querySelector('.bf-creature-row'));return row.bottom<=support.top+1&&[...f.querySelectorAll('.bf-creature-zone')].every(z=>rect(z).bottom<=support.top+1)});
        return {count:hand.length,fields:fields.length,supports:document.querySelectorAll('.support-back').length,arenaInPlayfield,handArt:painted(hand[0].querySelector('img')),fieldArt:painted(fields[0].querySelector('img')),inside,supportClearance,
          horizontalScroll:document.querySelector('.cards').scrollWidth>document.querySelector('.cards').clientWidth+1,
          boardBottom:rect(document.querySelector('.board')).bottom,viewport:innerHeight,
          containsImages:cards.every(c=>getComputedStyle(c.querySelector('.vc-official-image')).objectFit==='contain'), discountOverlap:hand.some(c=>{const d=c.querySelector('.vc-cost-adjustment'),i=c.querySelector('.vc-inspect');return d&&i&&rect(d).right>rect(i).left+1})};
      })()`)
      assert.equal(metrics.count,count)
      assert.equal(metrics.fields,10)
      assert.equal(metrics.supports,6)
      assert.ok(metrics.inside&&metrics.supportClearance&&metrics.arenaInPlayfield&&!metrics.horizontalScroll&&metrics.boardBottom<=height+1&&metrics.containsImages&&!metrics.discountOverlap,JSON.stringify(metrics))
      assert.ok(metrics.handArt[0]>=(width===1920?160:width===1600?140:width===1366?115:105),JSON.stringify(metrics))
      assert.ok(metrics.fieldArt[0]>=47,JSON.stringify(metrics))
      measurements.push(metrics)
      if(count===5||count===8) await shot('layout-'+width+'x'+height+'-mao-'+count+'.png')
    }
    console.log('Matriz '+width+'x'+height+': '+JSON.stringify(measurements.map(m=>({n:m.count,hand:m.handArt,field:m.fieldArt}))))
  }
  }
  if (!duelOnly) {
  // The actual App receives a controlled full-field state through its existing initialGame entry.
  // The fixture is served by an isolated Vite server and never enters the production bundle.
  fusionVite = await viteServer({ optimizeDeps:{ include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime'], noDiscovery:true }, server:{ host:'127.0.0.1', port:0, hmr:false }, appType:'custom', plugins:[{
    name:'convergence-visual-fixture',
    configureServer(vite) {
      vite.middlewares.use(async (req,res,next) => {
        if(new URL(req.url,'http://localhost').pathname!=='/__fusion-fixture') return next()
        const html=await vite.transformIndexHtml(req.url,'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/scripts/convergence-fixture.tsx"></script></body></html>')
        res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});res.end(html)
      })
    }
  }]})
  await fusionVite.listen()
  const fusionBase='http://127.0.0.1:'+fusionVite.httpServer.address().port
  if(audioOnly) {
    const { verifyAudio } = await import('./audio-browser.mjs')
    await verifyAudio({cdp,evaluate,click,waitFor,open,shot,base,fusionBase,delay})
  } else {
  const chooseRecipe='.fusion-card:has([data-card-id=alpha-026]) .vc-action'
  for(const [width,height] of [[1920,1080],[1600,900],[1366,768],[1280,720]]) {
    await open(fusionBase+'/__fusion-fixture?screen='+width+'x'+height,width,height)
    const before=await digest()
    assert.equal(await evaluate("document.querySelectorAll('.field.active .field-card').length"),5)
    assert.equal(await evaluate("document.querySelectorAll('.field:not(.active) .convergence-button').length"),0)
    await click('.field.active .convergence-button')
    assert.equal(await evaluate("document.querySelectorAll('.fusion-entry').length"),10)
    await waitFor(()=>evaluate("[...document.querySelectorAll('.fusion-card img.vc-official-image')].length===10 && [...document.querySelectorAll('.fusion-card img.vc-official-image')].every(i=>i.complete&&i.naturalWidth>0)"))
    assert.ok(await evaluate("[...document.querySelectorAll('.fusion-card')].every(c=>{const i=c.querySelector('.vc-inspect').getBoundingClientRect(),a=c.querySelector('.vc-official-image').getBoundingClientRect();return i.top>=a.bottom-1&&getComputedStyle(c.querySelector('.vc-official-image')).objectFit==='contain'&&!c.querySelector('.vc-optional-frame,.vc-frame')})"), 'A lupa e as molduras devem preservar toda a arte')


    await click(chooseRecipe)
    assert.ok(await evaluate("document.querySelector('.fusion-confirm').disabled"))
    assert.equal(await evaluate("document.querySelectorAll('.fusion-materials button').length"),2)
    await click('[data-material=fixture-0-0]')
    await click('[data-material=fixture-0-1]')
    await click('[data-slot="1"]')
    assert.equal(await evaluate("document.querySelector('.fusion-confirm').disabled"),false)
    assert.equal(await digest(),before)
    await shot('convergencia-selecao-'+width+'x'+height+'.png')
    await click('.fusion-dialog .zone-heading button')
    assert.equal(await digest(),before)
    await click('.field.active .convergence-button')
    await click('.fusion-card:has([data-card-id=alpha-026]) .vc-inspect')
    await waitFor(()=>evaluate("!!document.querySelector('.vc-inspector-dialog')"))
    assert.ok(await evaluate("document.querySelector('.vc-inspector-dialog').innerText.includes('Fusão Dimensional')"))
    assert.ok(await evaluate("document.querySelector('.vc-inspector-dialog').innerText.includes('Primordial + Abissal')"))
    await waitFor(()=>evaluate("document.querySelector('.vc-inspector-dialog .vc-official-image')?.naturalWidth===831"))
    if(width===1920) await shot('convergencia-inspetor-1920x1080.png')
    await click('.vc-inspector-header button')
    await click(chooseRecipe)
    await click('[data-material=fixture-0-0]')
    await click('[data-material=fixture-0-1]')
    await click('[data-slot="1"]')
    await click('.fusion-confirm')
    await waitFor(()=>evaluate("!!document.querySelector('.field.active [data-card-id=alpha-026]')"))
    assert.equal(await evaluate("document.querySelectorAll('.field.active .field-card').length"),4)
    await waitFor(()=>evaluate("document.querySelector('.field.active [data-card-id=alpha-026] .vc-official-image')?.naturalWidth===831"))
    assert.ok(await evaluate("document.querySelector('.field.active .convergence-button').innerText.includes('9/10')"))
    assert.ok(await evaluate("document.querySelector('.field.active .resources').innerText.includes('7/10')&&document.querySelector('.field.active .resonance-resource').innerText.includes('5/10')"))
    assert.ok(await evaluate("document.querySelector('aside ol').innerText.includes('Convergência concluída')"))
    assert.ok(await evaluate("document.documentElement.scrollHeight<=innerHeight"))
    await waitFor(()=>evaluate("!!document.querySelector('.cin-layer')"))
    await click('.cin-skip')
    await shot('convergencia-campo-'+width+'x'+height+'.png')
    assert.equal(await evaluate("document.querySelectorAll('.cin-layer,.vfx-cue[data-effect=hybrid]').length"),0)
    const point=await evaluate("(()=>{const r=document.querySelector('.field.active .field-card:has([data-card-id=alpha-026]) .vc-action').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point})
    await waitFor(()=>evaluate("!!document.querySelector('.vc-hover-preview')"))
    assert.ok(await evaluate("document.querySelector('.vc-hover-preview').innerText.includes('Primordial + Abissal')"))
    await waitFor(()=>evaluate("document.querySelector('.vc-hover-preview .vc-official-image')?.naturalWidth===831"))
    assert.ok(await evaluate("(()=>{const r=document.querySelector('.vc-hover-preview').getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"))
    if(width===1366) await shot('convergencia-hover-1366x768.png')
    console.log(width+'x'+height+': Fusão confirmada no campo cheio, cancelamento, privacidade e inspeção aprovados')
  }
  const cinematicScreen = (suffix, w = 1366, h = 768) => open(fusionBase + '/__fusion-fixture?' + suffix, w, h)
  const factionSlots = [
    [0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[1,4],[2,3],[2,4],[3,4],
  ]
  async function confirmFusion(index, slot) {
    await click('.field.active .convergence-button')
    await click('.fusion-card:has([data-card-id=alpha-' + String(index + 26).padStart(3,'0') + ']) .vc-action')
    for (const i of factionSlots[index]) await click('[data-material=fixture-0-' + i + ']')
    await click('[data-slot="' + slot + '"]')
    assert.equal(await evaluate("document.querySelector('.fusion-confirm').disabled"), false)
    await click('.fusion-confirm')
  }
  async function stage(name) {
    await waitFor(()=>evaluate("document.querySelector('.cin-layer')?.dataset.stage===" + JSON.stringify(name)))
  }
  async function gone() { await waitFor(()=>evaluate("!document.querySelector('.cin-layer,[data-cinematic-pending]')")) }
  const resolutions = [[1920,1080],[1600,900],[1366,768],[1280,720]]
  for (let i=0;i<10;i++) {
    const [w,h] = resolutions[i % resolutions.length]
    const slot = factionSlots[i][i % 2]
    await cinematicScreen('cin=full',w,h)
    await confirmFusion(i,slot)
    const id = 'alpha-' + String(i+26).padStart(3,'0')
    assert.equal(await evaluate("document.querySelectorAll('.cin-layer').length"),1)
    if(i===0) {
      await stage('materials')
      await shot('cinematografica-materiais-'+w+'x'+h+'.png')
      await stage('fracture')
      await delay(240)
      await shot('cinematografica-fratura-'+w+'x'+h+'.png')
    }
    await stage('reveal')
    await waitFor(()=>evaluate("document.querySelector('.cin-layer')?.dataset.stage==='reveal' && document.querySelector('.cin-card .cin-art')?.naturalWidth > 0 && Number(getComputedStyle(document.querySelector('.cin-result')).opacity) >= .92"))
    const revealed = await evaluate(`(()=>{const layer=document.querySelector('.cin-layer'), art=layer.querySelector('.cin-card .cin-art'), info=layer.querySelector('.cin-info'), btn=layer.querySelector('.cin-skip'); const bounds=[art,info,btn].every(x=>{const r=x.getBoundingClientRect(); return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight});return { id:layer.dataset.profile, bounds, fit:getComputedStyle(art).objectFit, text:info.innerText, hidden:document.querySelectorAll('[data-cinematic-pending]').length };})()`)
    assert.equal(revealed.id,id)
    assert.equal(revealed.bounds,true)
    assert.equal(revealed.fit,'contain')
    assert.match(revealed.text,/CONVERGÊNCIA[\s\S]*ATQ[\s\S]*RES/)
    assert.equal(revealed.hidden,1)
    await shot('cinematografica-'+id+'-'+w+'x'+h+'.png')
    if(i===0) { await stage('materialize'); await delay(240); await shot('cinematografica-materializacao-'+w+'x'+h+'.png') }
    await click('.cin-skip')
    await gone()
    assert.equal(await evaluate("document.querySelectorAll('.vfx-cue[data-effect=hybrid]').length"),0)
    assert.ok(await evaluate("!!document.querySelector('[data-duel-anchor=field-0-"+slot+"] [data-card-id="+id+"]')"))
  }
  for (const phase of ['materials','fracture','reveal','materialize']) {
    await cinematicScreen('cin=full')
    await confirmFusion(0,0)
    await stage(phase)
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
    await gone()
    assert.ok(await evaluate("!!document.querySelector('.field.active [data-card-id=alpha-026]')"))
  }
  await cinematicScreen('cin=reduced')
  await confirmFusion(0,0)
  await stage('reveal')
  assert.equal(await evaluate("document.querySelector('.cin-layer').dataset.motion"),'reduced')
  assert.equal(await evaluate("document.querySelectorAll('.cin-particle').length"),0)
  await shot('cinematografica-reduzida-1366x768.png')
  await gone()
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await cinematicScreen('cin=full')
  await confirmFusion(0,0)
  assert.equal(await evaluate("document.querySelector('.cin-layer').dataset.motion"),'reduced')
  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  await gone()
  await cinematicScreen('cin=off')
  await confirmFusion(0,0)
  assert.equal(await evaluate("document.querySelectorAll('.cin-layer').length"),0)
  assert.ok(await evaluate("!!document.querySelector('[data-effect=hybrid]')"))
  await cinematicScreen('cin=full&off=1')
  await confirmFusion(0,0)
  assert.equal(await evaluate("document.querySelectorAll('.cin-layer,.vfx-layer').length"),0)
  await cinematicScreen('cin=full')
  await confirmFusion(0,0)
  await stage('materials')
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false})
  await gone()
  assert.ok(await evaluate("!!document.querySelector('.field.active [data-card-id=alpha-026]')"))
  await cinematicScreen('cin=full')
  await confirmFusion(0,0)
  await stage('materials')
  await evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
  await gone()
  assert.ok(await evaluate("!!document.querySelector('.field.active [data-card-id=alpha-026]')"))
  await cinematicScreen('cin=full')
  await confirmFusion(0,0)
  await stage('reveal')
  await evaluate("document.querySelector('.cin-card .cin-art').dispatchEvent(new Event('error'))")
  await waitFor(()=>evaluate("!!document.querySelector('.cin-card .cin-fallback')"))
  await shot('cinematografica-fallback-1366x768.png')
  await click('.bf-masthead-controls button:nth-child(3)')
  await gone()
  assert.ok(await evaluate("!document.querySelector('.field.active .field-card [data-card-id=alpha-026]')"))
  await cinematicScreen('cin=full')
  await confirmFusion(0,0)
  await confirmFusion(7,3)
  assert.ok(await evaluate("!!document.querySelector('.field.active [data-card-id=alpha-033]')"))
  await waitFor(()=>evaluate("document.querySelector('.cin-layer')?.dataset.profile==='alpha-033'"))
  await gone()
  await cinematicScreen('cin=full')
  const offscreen = await evaluate("(async()=>{ const frames=[]; let first; const done=new Promise(resolve=>{function sample(t){first??=t;frames.push(t);if(t-first>=5200)resolve();else requestAnimationFrame(sample)}requestAnimationFrame(sample)}); window.__cinFrames=done.then(()=>frames);return true })()")
  assert.equal(offscreen,true)
  await confirmFusion(0,0)
  await stage('materials')
  const metrics = await evaluate(`(async()=>{const start=performance.now();let max=0; await new Promise(resolve=>{function step(){max=Math.max(max,document.querySelectorAll('.cin-material,.cin-geometry,.cin-result,.cin-particle,.cin-impact').length);if(document.querySelector('.cin-layer'))requestAnimationFrame(step);else resolve()}requestAnimationFrame(step)});const dt=performance.now()-start; const times=await window.__cinFrames;const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);return {sample:times.at(-1)-times[0], frames:gaps.length, durationFromFirstObservation:dt, p50:gaps[Math.floor(gaps.length*.5)], p95:gaps[Math.floor(gaps.length*.95)], heap:performance.memory?.usedJSHeapSize??null,max}})()`)
  console.log('Cinematográfica Chrome headless 1366x768, 1×, intensidade média: '+JSON.stringify(metrics))
  await cinematicScreen('cin=full')
  await confirmFusion(0,0)
  await stage('materials')
  await evaluate("window.confirm=()=>true;setTimeout(()=>document.querySelector('.bf-masthead-controls button:last-child').click(),0)")
  await waitFor(()=>evaluate("location.href==='about:blank'"))
  console.log('Dez perfis, quatro resoluções, Escape nas quatro etapas, movimento reduzido, fila, fallback e cancelamento aprovados')
  await open(base+'/',1366,768)
  const firstOpen=Date.now()
  await click('.field.active .convergence-button')
  await waitFor(()=>evaluate("[...document.querySelectorAll('.fusion-card .vc-official-image')].length===10&&[...document.querySelectorAll('.fusion-card .vc-official-image')].every(i=>i.complete&&i.naturalWidth>0)"))
  const firstOpenMs=Date.now()-firstOpen
  const firstUrls=await evaluate("[...document.querySelectorAll('.fusion-card .vc-official-image')].map(i=>i.src)")
  await click('.fusion-dialog .zone-heading button')
  await evaluate("performance.clearResourceTimings()")
  const secondOpen=Date.now()
  await click('.field.active .convergence-button')
  await waitFor(()=>evaluate("[...document.querySelectorAll('.fusion-card .vc-official-image')].length===10&&[...document.querySelectorAll('.fusion-card .vc-official-image')].every(i=>i.complete&&i.naturalWidth>0)"))
  const repeatOpenMs=Date.now()-secondOpen
  assert.deepEqual(await evaluate("[...document.querySelectorAll('.fusion-card .vc-official-image')].map(i=>i.src)"),firstUrls)
  const repeatTransfer=await evaluate("performance.getEntriesByType('resource').filter(e=>"+JSON.stringify(firstUrls)+".includes(e.name)).reduce((sum,e)=>sum+e.transferSize,0)")
  console.log('Deck oficial no build: '+JSON.stringify({firstOpenMs,repeatOpenMs,repeatTransfer}))
  await cdp('Network.setBlockedURLs',{urls:[base+'/assets/*.webp']})
  await open(base+'/',1366,768)
  await click('.field.active .convergence-button')
  await waitFor(()=>evaluate("document.querySelectorAll('.fusion-card [data-artwork=provisional]').length===10"))
  assert.ok(await evaluate("document.querySelector('.fusion-card:has([data-card-id=alpha-026])').innerText.includes('Morvath')"))
  await cdp('Network.setBlockedURLs',{urls:[]})
  console.log('Fallback das dez artes híbridas aprovado no navegador')
  for (const [width,height] of [[1366,768],[1280,720]]) {
    await open(fusionBase+'/__fusion-fixture?combat=1',width,height)
    await click('.field.active .field-card:has([data-card-id=alpha-026]) .vc-action')
    const target='.field:not(.active) .field-card:has([data-card-id=alpha-033])'
    assert.ok(await evaluate("document.querySelector("+JSON.stringify(target+" .vc-combat-badge")+")?.innerText.includes('2760')"))
    const point=await evaluate("(()=>{const r=document.querySelector("+JSON.stringify(target+" .vc-action")+").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point})
    await waitFor(()=>evaluate("!!document.querySelector('.vc-hover-preview .vc-combat-estimate')"))
    assert.ok(await evaluate("document.querySelector('.vc-hover-preview').innerText.includes('Vulnerabilidade simultânea')"))
    await shot('convergencia-afinidade-'+width+'x'+height+'.png')
    await click(target+' .vc-action')
    assert.equal(await evaluate("!!document.querySelector("+JSON.stringify(target)+")"),false)
    assert.ok(await evaluate("document.querySelector('.field.active .resonance-resource').innerText.includes('8/10')"))
    console.log(width+'x'+height+': ataque híbrido com vantagem e vulnerabilidade simultânea aprovado')
  }
  }
  }
  }
  if (!fusionOnly && !duelOnly && !identityOnly && !animationOnly) {
  // Real production navigation and persistence of a custom deck.
  async function menu(width,height){
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
    await cdp('Page.navigate',{url:base+'/'})
    await waitFor(()=>evaluate("!!document.querySelector('.db-menu')"))
  }
  async function library(width,height){
    await menu(width,height);await click('.menu-library')
    await waitFor(()=>evaluate("!!document.querySelector('.db-library')"))
  }
  await library(1920,1080)
  await shot('deck-library-1920x1080.png')
  await evaluate("document.querySelector('input[aria-label=\\\"Nome do novo deck\\\"]').focus()")
  await cdp('Input.insertText',{text:'Playtest 009 personalizado'})
  await click('.db-library-tools form button')
  await waitFor(()=>evaluate("!!document.querySelector('.db-builder')"))
  assert.equal(await evaluate("document.querySelectorAll('.db-catalog-item').length"),35)
  await shot('deck-editor-vazio-1920x1080.png')
  await click('.db-editor-header button.primary')
  await waitFor(()=>evaluate("document.querySelector('.db-editor-header').innerText.includes('Salvo')"))
  const draftId=await evaluate("JSON.parse(localStorage.getItem('veyrath.decks.v1')).decks.find(d=>d.name==='Playtest 009 personalizado').id")
  await click('.db-editor-header button:first-child')
  assert.ok(await evaluate("document.querySelector("+JSON.stringify('[data-saved-deck="'+draftId+'"] .db-library-actions button:nth-child(4)')+").disabled"))
  await click('[data-saved-deck="'+draftId+'"] .db-library-actions button:first-child')
  // 20 cards, 10 hybrids, independent controls.
  for(const [id,count] of [['alpha-001',3],['alpha-002',3],['alpha-005',3],['alpha-008',3],['alpha-011',3],['alpha-014',3],['alpha-016',2]]){
    for(let i=0;i<count;i++)await click('.db-catalog-item[data-catalog-card='+id+'] .db-quantity button:last-child')
  }
  for(let i=26;i<=35;i++)await click('.db-catalog-item[data-catalog-card=alpha-0'+i+'] .db-quantity button:last-child')
  assert.ok(await evaluate("document.querySelector('.db-list[data-zone=main] h3').innerText.includes('20/20') && document.querySelector('.db-list[data-zone=convergence] h3').innerText.includes('10/10')"))
  assert.ok(await evaluate("document.querySelector('.db-editor-header').innerText.includes('Alterações não salvas')"))
  await click('.db-editor-header button.primary')
  await waitFor(()=>evaluate("document.querySelector('.db-editor-header').innerText.includes('Salvo')"))
  const customId=await evaluate("JSON.parse(localStorage.getItem('veyrath.decks.v1')).decks.find(d=>d.name==='Playtest 009 personalizado').id")
  await shot('deck-editor-completo-1920x1080.png')
  await click('[data-deck-card=alpha-001] .db-row-controls button:first-child')
  await click('.db-editor-header button:first-child')
  await waitFor(()=>evaluate("!!document.querySelector('.db-leave')"))
  await shot('deck-alteracoes-pendentes-1920x1080.png')
  await click('.db-leave button:last-child')
  assert.ok(await evaluate("document.querySelector('.db-list[data-zone=main] h3').innerText.includes('19/20')"))
  await click('.db-editor-header button:first-child')
  await click('.db-leave button:nth-of-type(2)')
  await click('[data-saved-deck="'+customId+'"] .db-library-actions button:first-child')
  assert.ok(await evaluate("document.querySelector('.db-list[data-zone=main] h3').innerText.includes('20/20')"))
  // Search with actual keyboard input, inspect and hover.
  await evaluate("document.querySelector('input[aria-label=\\\"Pesquisar cartas\\\"]').focus()")
  await cdp('Input.insertText',{text:'dragao'})
  await waitFor(()=>evaluate("document.querySelectorAll('.db-catalog-item').length<35&&!!document.querySelector('[data-catalog-card=alpha-026]')"))
  await shot('deck-pesquisa-1920x1080.png')
  await click('.db-filters button')
  await evaluate("(()=>{const e=document.querySelector('.db-filters select');e.value='convergence';e.dispatchEvent(new Event('change',{bubbles:true}))})()")
  await waitFor(()=>evaluate("document.querySelectorAll('.db-catalog-item').length===10"))
  await shot('deck-filtros-1920x1080.png')
  await evaluate("document.querySelector('[data-catalog-card=alpha-026]').scrollIntoView({block:'center'})")
  const deckHover=await evaluate("(()=>{const r=document.querySelector('[data-catalog-card=alpha-026] .vc-action').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...deckHover})
  await waitFor(()=>evaluate("!!document.querySelector('.vc-hover-preview')"))
  await shot('deck-hover-1920x1080.png')
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
  await click('.db-catalog-item[data-catalog-card=alpha-026] .vc-inspect')
  await waitFor(()=>evaluate("!!document.querySelector('.vc-inspector-dialog')"))
  await shot('deck-inspector-1920x1080.png')
  await click('.vc-inspector-header button')
  for(const [width,height] of [[1920,1080],[1600,900],[1366,768],[1280,720]]){
    await library(width,height)
    await shot('deck-library-'+width+'x'+height+'.png')
    await click('[data-saved-deck="'+customId+'"] .db-library-actions button:first-child')
    await waitFor(()=>evaluate("!!document.querySelector('.db-builder')"))
    assert.ok(await evaluate("document.querySelector('.db-list[data-zone=main] h3').innerText.includes('20/20') && document.querySelector('.db-list[data-zone=convergence] h3').innerText.includes('10/10')"))
    await shot('deck-editor-completo-'+width+'x'+height+'.png')
    if(width===1366){await evaluate("document.querySelector('.db-side').scrollTop=document.querySelector('.db-side').scrollHeight");await delay(100);await shot('deck-estatisticas-1366x768.png')}
    assert.ok(await evaluate("document.querySelector('.db-statistics').innerText.includes('Materiais') || document.querySelector('.db-statistics').innerText.includes('Deck válido')"))
  }
  // Make the saved convergence list distinct from the presets.
  await click('[data-deck-card=alpha-035] .db-row-controls button:first-child')
  await click('.db-editor-header button.primary')
  await waitFor(()=>evaluate("document.querySelector('.db-editor-header').innerText.includes('Salvo')"))
  await click('.db-editor-header button:first-child')
  await click('[data-saved-deck="'+customId+'"] .db-library-actions button:nth-child(4)')
  await waitFor(()=>evaluate("!!document.querySelector('.db-setup')"))
  await evaluate("(()=>{const e=document.querySelector('select[aria-label=\\\"Deck do Jogador 2\\\"]');e.value="+JSON.stringify(customId)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()")
  await shot('deck-preparacao-1280x720.png')
  assert.ok(await evaluate("!document.querySelector('.db-start').disabled"))
  await click('.db-start')
  await waitFor(()=>evaluate("!!document.querySelector('.app')"))
  assert.equal(await evaluate("document.querySelectorAll('.hand-card-control').length"),5)
  assert.ok(await evaluate("document.querySelector('.convergence-button').innerText.includes('9/10')&&document.querySelector('.convergence-hidden').innerText.includes('OCULTA')&&!document.querySelector('.convergence-hidden').innerText.includes('9/10')"))
  await shot('deck-duelo-personalizado-1280x720.png')
  console.log('Deck personalizado: criação, pesquisa, salvamento, recarga, quatro resoluções e duelo aprovados')
  }
  if(identityOnly) {
    async function menuIdentity(width,height){
      await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
      await cdp('Page.navigate',{url:base+'/'})
      await waitFor(()=>evaluate("!!document.querySelector('.vx-main-menu')"))
      await delay(260)
    }
    for(const [width,height] of [[1920,1080],[1600,900],[1366,768],[1280,720]]){
      await menuIdentity(width,height)
      assert.equal(await evaluate("document.querySelectorAll('.vx-menu-links button').length"),5)
      await waitFor(()=>evaluate("document.querySelector('.vx-official-background')?.readyState>=2&&document.querySelector('.vx-official-background').videoWidth>0&&document.querySelector('.vx-official-background').loop&&document.querySelector('.vx-official-brand')?.complete&&document.querySelector('.vx-official-brand').naturalWidth===1600"))
      assert.equal(await evaluate("!!document.querySelector('.vx-world,.vx-brand-name,.vx-brand-subtitle')"),false)
      assert.ok(await evaluate("[...document.querySelectorAll('.vx-menu-links button,.vx-official-brand')].every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth})"))
      await shot('identidade-menu-'+width+'x'+height+'.png')
      await waitFor(()=>evaluate("!!localStorage.getItem('veyrath.decks.v1')"))
      const saved=await evaluate("localStorage.getItem('veyrath.decks.v1')")
      await click('.menu-catalog')
      await waitFor(()=>evaluate("document.querySelectorAll('.db-catalog-item').length===35"))
      await waitFor(()=>evaluate("[...document.querySelectorAll('.db-catalog-card .vc-official-image')].every(i=>i.complete&&i.naturalWidth>0)"))
      assert.equal(await evaluate("document.querySelectorAll('.db-quantity').length"),0)
      await delay(250)
      await shot('identidade-catalogo-'+width+'x'+height+'.png')
      await evaluate("(()=>{const s=document.querySelector('.db-filters select');s.value='alpha002';s.dispatchEvent(new Event('change',{bubbles:true}))})()")
      await waitFor(()=>evaluate("document.querySelectorAll('.db-catalog-item').length===10"))
      await evaluate("document.querySelector('input[aria-label=\\\"Pesquisar cartas\\\"]').focus()")
      await cdp('Input.insertText',{text:'dragao'})
      await waitFor(()=>evaluate("document.querySelectorAll('.db-catalog-item').length===2"))
      await click('.db-catalog-item[data-catalog-card=alpha-026] .vc-inspect')
      await waitFor(()=>evaluate("!!document.querySelector('.vc-inspector-dialog .vc-official-image')"))
      if(width===1366)await shot('identidade-inspector-1366x768.png')
      await click('.vc-inspector-header button')
      const point=await evaluate("(()=>{const r=document.querySelector('[data-catalog-card=alpha-026] .vc-action').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
      await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
      await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point})
      await waitFor(()=>evaluate("!!document.querySelector('.vc-hover-preview .vc-official-image')"))
      assert.ok(await evaluate("(()=>{const r=document.querySelector('.vc-hover-preview').getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()"))
      if(width===1366)await shot('identidade-hover-1366x768.png')
      await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
      assert.equal(await evaluate("localStorage.getItem('veyrath.decks.v1')"),saved)
      await click('.vx-home')
      await click('.menu-settings')
      await waitFor(()=>evaluate("!!document.querySelector('.vx-settings')"))
      await delay(250)
      await shot('identidade-configuracoes-'+width+'x'+height+'.png')
      await click('.vx-home')
      await click('.menu-credits')
      await waitFor(()=>evaluate("!!document.querySelector('.vx-credits')"))
      await delay(250)
      if(width===1366)await shot('identidade-creditos-1366x768.png')
      await click('.vx-home')
      await click('.menu-library')
      await waitFor(()=>evaluate("!!document.querySelector('.db-library')"))
      if(width===1366)await shot('identidade-meus-decks-1366x768.png')
      await click('.vx-home')
      await click('.menu-duel')
      await waitFor(()=>evaluate("!!document.querySelector('.db-start:not([disabled])')"))
      if(width===1366)await shot('identidade-preparacao-1366x768.png')
      console.log(width+'x'+height+': menu, catálogo, configurações, créditos e navegação aprovados')
    }
    await menuIdentity(1366,768)
    await evaluate("document.querySelector('.vx-official-background').src='/missing-menu-background.mp4';document.querySelector('.vx-official-brand').src='/missing-menu-brand.webp'")
    await waitFor(()=>evaluate("document.querySelector('.vx-scene').dataset.officialBackground==='false'&&!!document.querySelector('.vx-world,.vx-brand-name,.vx-brand-subtitle')"))
    assert.ok(await evaluate("!!document.querySelector('.vx-world')&&!!document.querySelector('.vx-brand-name')&&!!document.querySelector('.vx-brand-subtitle')"))
    await shot('identidade-fallback-1366x768.png')
    await menuIdentity(1366,768)
    await click('.menu-settings')
    await click('input[aria-label="Animações ambientais"]')
    await click('input[aria-label="Redução de movimento"]')
    await evaluate("(()=>{const e=document.querySelector('select[aria-label=\\\"Intensidade visual\\\"]');e.value='low';e.dispatchEvent(new Event('change',{bubbles:true}))})()")
    await click('.vx-home')
    await waitFor(()=>evaluate("document.querySelector('.vx-scene')?.dataset.intensity==='low'&&document.querySelector('.vx-scene').dataset.ambient==='off'"))
    await shot('identidade-menu-reduzido-1366x768.png')
    await click('.menu-duel')
    await waitFor(()=>evaluate("!!document.querySelector('.db-start:not([disabled])')"))
    await click('.db-start')
    await waitFor(()=>evaluate("document.querySelector('.bf-official-arena')?.complete&&document.querySelector('.bf-official-arena').naturalWidth===1344&&document.querySelector('.bf-environment').dataset.intensity==='low'&&document.querySelector('.bf-environment').dataset.ambient==='off'"))
    assert.ok(await evaluate("document.querySelector('.bf-environment').dataset.intensity==='low'&&document.querySelector('.bf-environment').dataset.ambient==='off'"))
    await shot('arena-configuracao-reduzida-1366x768.png')
    await menuIdentity(1366,768)
    assert.ok(await evaluate("document.querySelector('.vx-scene').dataset.intensity==='low'&&document.querySelector('.vx-shell').dataset.reducedMotion==='true'"))
    await click('.menu-settings')
    await click('.vx-setting-footer button')
    await click('.vx-home')
    await waitFor(()=>evaluate("document.querySelector('.vx-scene').dataset.intensity==='medium'&&document.querySelector('.vx-scene').dataset.ambient==='on'"))
    await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
    await waitFor(()=>evaluate("document.querySelector('.vx-scene').dataset.ambient==='off'&&document.querySelector('.vx-official-background').paused"))
    await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
    await waitFor(()=>evaluate("document.querySelector('.vx-scene').dataset.ambient==='on'"))
    await click('.menu-duel')
    await click('.db-start')
    await waitFor(()=>evaluate("!!document.querySelector('.app')"))
    await shot('identidade-campo-1366x768.png')
    console.log('Preferências persistidas, restauração, redução do sistema operacional e duelo aprovados')
  }
  if (animationOnly) {
    fusionVite = await viteServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, plugins: [{
      name: 'duel-animation-fixture',
      configureServer(vite) { vite.middlewares.use(async (req, res, next) => {
        if (new URL(req.url, 'http://localhost').pathname !== '/__animation-fixture') return next()
        const html = await vite.transformIndexHtml(req.url, '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/scripts/animation-fixture.tsx"></script></body></html>')
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html)
      }) }
    }] })
    await fusionVite.listen()
    const fixture = 'http://127.0.0.1:' + fusionVite.httpServer.address().port + '/__animation-fixture?scenario='
    const owner = (id, slot = 0) => '[data-duel-anchor=field-' + id + '-' + slot + '] .vc-action'
    async function strike() {
      await click(owner(0))
      await click(owner(1))
    }
    async function cue(selector) {
      await waitFor(() => evaluate('!!document.querySelector(' + JSON.stringify('.vfx-layer ' + selector) + ')'))
    }
    async function clear() { await waitFor(() => evaluate("!document.querySelector('.vfx-layer')")) }
    async function captureCue(selector, title, percent = .44) {
      await cue(selector)
      await evaluate('(() => { for (const animation of Array.from(document.querySelectorAll(' + JSON.stringify('.vfx-layer ' + selector) + ')).flatMap(node=>node.getAnimations({subtree:true}))) { const t=animation.effect.getTiming(); animation.pause(); animation.currentTime=t.delay+t.duration*' + percent + ' } })()')
      const bounds = await evaluate("Array.from(document.querySelectorAll('.vfx-caption')).every(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})")
      assert.ok(bounds, 'Indicadores devem permanecer dentro da janela')
      await shot('animacao-' + title + '.png')
    }
    for (const [width, height] of [[1920,1080],[1600,900],[1366,768],[1280,720]]) {
      const size = width + 'x' + height
      await open(fixture + 'return', width, height)
      await strike()
      assert.equal(await evaluate("document.querySelectorAll('.vfx-cue[data-kind=attack]').length"), 1, 'StrictMode reproduz o lote uma vez')
      await captureCue('[data-effect=return]', 'retorno-' + size)
      await clear()
      await open(fixture + 'occupied', width, height)
      await strike()
      assert.equal(await evaluate("document.querySelectorAll('.field-card').length"), 10)
      assert.equal(await evaluate("document.querySelectorAll('.hand-card-control').length"), 8)
      await captureCue('[data-effect=return]', 'campo-cheio-' + size)
      await clear()
      await open(fixture + 'mutual', width, height)
      await strike()
      assert.equal(await evaluate("document.querySelectorAll('.vfx-cue[data-kind=remove]').length"), 2)
      assert.equal(await evaluate("new Set([...document.querySelectorAll('.vfx-cue[data-kind=remove]')].map(x=>x.style.getPropertyValue('--vx-delay'))).size"), 1)
      await captureCue('[data-kind=remove]', 'mutua-' + size)
      await click('.bf-masthead-controls button:nth-child(3)')
      await clear()
      console.log(size + ': retorno, destruição mútua, campo cheio, mão de oito e reinício aprovados')
    }
    await open(fixture + 'single', 1366, 768)
    await strike()
    await captureCue('[data-kind=attack]', 'ataque-1366x768')
    await captureCue('[data-kind=remove]', 'destruicao-1366x768')
    await open(fixture + 'shield', 1366, 768)
    await strike()
    await captureCue('[data-effect=return]', 'escudo-1366x768')
    assert.match(await evaluate("document.querySelector('[data-effect=return]').textContent"), /400 ABSORVIDO/)
    await cdp('Emulation.setDeviceMetricsOverride', { width:1280, height:720, deviceScaleFactor:1, mobile:false })
    await clear()
    await open(fixture + 'core', 1366, 768)
    await click(owner(0))
    await click('.bf-core-action')
    await captureCue('[data-effect=core]', 'ataque-direto-1366x768')
    await open(fixture + 'full', 1366, 768)
    await click('.bf-advance')
    assert.ok(await evaluate("!!document.querySelector('.pending-draw')"))
    assert.equal(await evaluate("document.querySelectorAll('.vfx-cue[data-kind=draw]').length"), 0)
    await click('.hand-card-control .vc-action')
    await captureCue('[data-kind=draw]', 'compra-1366x768')
    assert.equal(await evaluate("document.querySelectorAll('.vfx-cue[data-kind=draw] .vc-card').length"), 0)
    await open(fixture + 'summon', 1366, 768)
    for (const faction of ['Primordial','Abissal','Tecnológica','Celestial','Arcana']) {
      await click('.hand-card-control .vc-action')
      await captureCue('[data-effect="' + faction + '"]', 'invocacao-' + faction + '-1366x768')
      await clear()
    }
    await open(fixture + 'spell', 1366, 768)
    await click('.hand-card-control .vc-action')
    await click(owner(0))
    await captureCue('[data-kind=delta]', 'cura-1366x768')
    await cue('[data-effect=spell]')
    await clear()
    await click('.hand-card-control .vc-action')
    await captureCue('[data-effect=dimension]', 'magia-dimensional-1366x768')
    await open(fixture + 'cancel', 1366, 768)
    await click('.hand-card-control .vc-action')
    await click(owner(0))
    await captureCue('[data-effect=trap]', 'armadilha-1366x768')
    await cue('[data-effect=cancel]')
    assert.equal(await evaluate("document.querySelectorAll('[data-effect=spell]').length"), 0)
    await open(fixture + 'resurrect', 1366, 768)
    await click(owner(0))
    await click('.zone-cards .valid-target .vc-action')
    await captureCue('[data-kind=summon]', 'ressurreicao-1366x768')
    await clear()
    await click('.bf-advance')
    await captureCue('[data-kind=phase]', 'fase-1366x768')
    await open(fixture + 'return&reduced=1', 1366, 768)
    await strike()
    await cue('[data-effect=return]')
    assert.equal(await evaluate("document.querySelector('.vfx-layer').dataset.motion"), 'reduced')
    assert.equal(await evaluate("document.querySelectorAll('.vfx-layer .vc-card, .vfx-particle').length"), 0)
    await captureCue('[data-effect=return]', 'movimento-reduzido-1366x768')
    await open(fixture + 'return&off=1', 1366, 768)
    await strike()
    assert.equal(await evaluate("document.querySelectorAll('.vfx-layer').length"), 0)
    assert.match(await evaluate("document.querySelector('[data-duel-anchor=field-0-0]').textContent"), /1000|1\.000/)
    await open(fixture + 'return', 1366, 768)
    await click(owner(0))
    await evaluate("document.querySelector('[data-duel-anchor=field-0-0]').getBoundingClientRect=()=>{throw Error('Geometry unavailable')}")
    await click(owner(1))
    assert.equal(await evaluate("document.querySelectorAll('.vfx-layer').length"), 0)
    assert.match(await evaluate("document.querySelector('[data-duel-anchor=field-0-0]').textContent"), /1000|1\.000/)
    await open(fixture + 'return', 1366, 768)
    await click(owner(0))
    const measured = await evaluate(`(async()=>{ document.querySelector('${owner(1)}').click(); const times=[]; let first; await new Promise(resolve=>{function frame(t){first??=t;times.push(t);if(t-first>=1000)resolve();else requestAnimationFrame(frame)}requestAnimationFrame(frame)}); const steps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b); return {frames:steps.length, p50:steps[Math.floor(steps.length*.5)], p95:steps[Math.floor(steps.length*.95)], heap:performance.memory?.usedJSHeapSize??null, effects:document.querySelectorAll('.vfx-cue').length} })()`)
    console.log('Benchmark Chrome headless 1366x768, 0,5×, 1 segundo: ' + JSON.stringify(measured))
    for (let i = 0; i < 2; i++) {
      await click('.bf-masthead-controls button:nth-child(3)')
      await clear()
      await strike()
      await cue('[data-effect=return]')
      assert.equal(await evaluate("document.querySelectorAll('.vfx-layer').length"), 1)
    }
    await clear()
    console.log('Dois reinícios no mesmo componente, sem efeitos órfãos no DOM')
    await evaluate("window.confirm=()=>true;setTimeout(()=>document.querySelector('.bf-masthead-controls button:last-child').click(),0)")
    await waitFor(()=>evaluate("location.href==='about:blank'"))
  }
  await open(base + '/__card-gallery', 1920, 1080)
  assert.equal(await evaluate("document.querySelectorAll('.sample .vc-card').length"), 5)
  await shot('faccoes-1920x1080.png')
  console.log('Capturas salvas em ' + captures)
} finally {
  socket?.close()
  await fusionVite?.close()
  browser.kill()
  server.close()
  await delay(300)
  const absolute = resolve(profile)
  if (absolute.startsWith(resolve(tmpdir()) + sep) && absolute.includes('veyrath-cards-')) {
    try { await stat(absolute); await rm(absolute, { recursive:true, force:true, maxRetries:2 }) } catch { /* The isolated Chrome profile may be closing. */ }
  }
}








