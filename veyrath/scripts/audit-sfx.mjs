import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import assert from 'node:assert/strict'

const manifest = 'scripts/official-sfx-manifest.json'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const initial = process.argv.includes('--baseline')
const originals = []
for (const group of ['art','music']) {
  const {assets} = JSON.parse(await readFile('scripts/official-'+group+'-manifest.json','utf8'))
  for (const asset of assets) {
    const hash = sha(await readFile(asset.path))
    assert.equal(hash,asset.sha256,asset.path)
    originals.push({path:asset.path,sha256:hash})
  }
}

function analyse(bytes) {
  assert.equal(bytes.toString('ascii',0,4),'RIFF')
  assert.equal(bytes.toString('ascii',8,12),'WAVE')
  const sections = new Map()
  for(let pos=12;pos+8<=bytes.length;){
    const size = bytes.readUInt32LE(pos+4)
    assert.ok(pos+8+size<=bytes.length)
    sections.set(bytes.toString('ascii',pos,pos+4),bytes.subarray(pos+8,pos+8+size))
    pos+=8+size+(size%2)
  }
  const fmt=sections.get('fmt ')
  const data=sections.get('data')
  const rate=fmt.readUInt32LE(4)
  const channels=fmt.readUInt16LE(2)
  const bits=fmt.readUInt16LE(14)
  assert.equal(fmt.readUInt16LE(0),1)
  assert.equal(bits,24)
  const frame=channels*3
  assert.ok(data.length>0 && data.length%frame===0)
  let peak=0,sum=0,clipped=0,first=data.length,last=0
  const full=2**23
  for(let i=0;i<data.length;i+=3){
    const x=data.readIntLE(i,3)
    if(x===-full || x===full-1)clipped++
    const sample=Math.abs(x)/full
    if(sample>peak)peak=sample
    sum+=sample*sample
    if(sample>10**(-50/20)){
      first=Math.min(first,i)
      last=i
    }
  }
  const ms=offset=>+(Math.floor(offset/frame)*1000/rate).toFixed(3)
  const rms=Math.sqrt(sum/(data.length/3))
  return {format:'WAVE PCM signed LE',rate,channels,bits,frames:data.length/frame,duration:ms(data.length)/1000,
    peak,rms,clipped,leadingMs:ms(first),trailingMs:ms(data.length-last-3),pcmSha256:sha(data)}
}
const assets=[]
for(const name of (await readdir('src/audio/sfx',{recursive:true})).sort()){
  if(!name.toLowerCase().endsWith('.wav'))continue
  const path='src/audio/sfx/'+name.replaceAll('\\','/')
  const bytes=await readFile(path)
  assets.push({path,bytes:bytes.length,sha256:sha(bytes),...analyse(bytes)})
}
assert.equal(assets.length,60)
assert.equal(new Set(assets.map(a=>a.pcmSha256)).size,60,'Duplicação de PCM')
assert.equal(new Set(assets.map(a=>basename(a.path))).size,60)
const snapshot={originals,assets}
if(initial)await writeFile(manifest,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(snapshot,JSON.parse(await readFile(manifest,'utf8')))
console.log(originals.length+assets.length,'SHA-256 conferidos. PCM distintos',assets.length,'bytes',assets.reduce((n,a)=>n+a.bytes,0))
for(const attr of ['duration','peak','rms','clipped','leadingMs','trailingMs']){
  const ordered=assets.toSorted((a,b)=>a[attr]-b[attr])
  console.log(attr,ordered[0][attr],ordered.at(-1)[attr],basename(ordered.at(-1).path))
}
if(!initial && !process.argv.includes('--source-only')){
  const files=await readdir('dist/assets')
  const built=files.filter(f=>f.endsWith('.wav'))
  assert.equal(built.length,60)
  for(const asset of assets){
    const copies=built.filter(f=>f.startsWith(basename(asset.path,'.wav')+'-'))
    assert.equal(copies.length,1,asset.path)
    assert.equal(sha(await readFile(join('dist/assets',copies[0]))),asset.sha256)
  }
  console.log('60 WAV únicos no build, bytes idênticos')
}
