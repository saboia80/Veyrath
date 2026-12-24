import { createHash } from 'node:crypto'
import { readFile, readdir, stat } from 'node:fs/promises'
import { basename, join } from 'node:path'
import assert from 'node:assert/strict'

const digest = data => createHash('sha256').update(data).digest('hex')
async function manifest(file, count) {
  const document = JSON.parse(await readFile('scripts/'+file,'utf8'))
  assert.equal(document.assets.length,count)
  const checked = new Set()
  for (const item of document.assets) {
    assert.ok(!checked.has(item.path))
    checked.add(item.path)
    const data = await readFile(item.path)
    assert.equal(digest(data), item.sha256, item.path)
    if (item.bytes) assert.equal(item.bytes, data.length)
  }
  console.log(file,checked.size,'SHA-256 aprovados')
  return document.assets
}
await manifest('official-art-manifest.json',50)
const tracks = await manifest('official-music-manifest.json',6)
if (!process.argv.includes('--source-only')) {
  const directory = 'dist/assets'
  const built = await readdir(directory)
  const code = await readFile(join(directory, built.find(f=>/^index-.*\.js$/.test(f))),'utf8')
  const mp3 = built.filter(file=>file.endsWith('.mp3'))
  assert.equal(mp3.length,6)
  for(const item of tracks) {
    const matches = mp3.filter(file=>file.startsWith(basename(item.path,'.mp3')+'-'))
    assert.equal(matches.length,1)
    assert.ok(code.includes(matches[0]))
    assert.equal(digest(await readFile(join(directory,matches[0]))),item.sha256)
    assert.equal((await stat(join(directory,matches[0]))).size,item.bytes)
  }
  assert.doesNotMatch(code,/data:audio\/[^;]+;base64,/)
  console.log('Seis URLs locais, um MP3 por tema, bytes idênticos no build')
}
