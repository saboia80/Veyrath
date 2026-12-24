import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { OFFICIAL_VISUAL_ART } from '../src/visual/artwork'

interface AssetRecord {
  path: string
  format: string
  width: number
  height: number
  hasAlphaChannel: boolean
  hasTransparency: boolean
  bytes: number
  sha256: string
}

const manifest = JSON.parse(readFileSync(resolve('scripts/official-art-manifest.json'), 'utf8')) as {
  schemaVersion: number
  originalAssetCount: number
  assets: AssetRecord[]
  derivedIcons: (AssetRecord & { name: string; source: string })[]
}

function fileMatches(record: AssetRecord, path = record.path) {
  const bytes = readFileSync(resolve(path))
  return {
    bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  }
}

describe('Integração de arte oficial', () => {
  it('fixa os 50 arquivos originais sem renomeá-los ou alterar seus bytes', () => {
    expect(manifest.schemaVersion).toBe(1)
    expect(manifest.originalAssetCount).toBe(50)
    expect(manifest.assets).toHaveLength(50)
    for (const asset of manifest.assets) {
      const actual = fileMatches(asset)
      expect(actual.bytes, asset.path).toBe(asset.bytes)
      expect(actual.sha256, asset.path).toBe(asset.sha256)
    }
    expect(manifest.assets.map(asset => asset.path)).toEqual(expect.arrayContaining([
      'src/art/Arenas/Sanctuary of the Great Fracture..webp',
      'src/art/Backgrounds/Portal of the Great Fracture..webp',
      'src/art/Branding/VEYRATH.webp',
      'src/art/Icons/Convergence..webp',
      'src/art/Icons/Essence..webp',
      'src/art/Icons/Resonance..webp',
      'src/art/Icons/Ruins..webp',
      'src/art/Icons/Vital Core..webp',
      'src/art/Icons/Void..webp',
    ]))
  })

  it('mantém seis derivados quadrados, transparentes, íntegros e muito menores', () => {
    expect(manifest.derivedIcons).toHaveLength(6)
    const iconBytes = manifest.assets.filter(asset => asset.path.includes('/Icons/')).reduce((sum, asset) => sum + asset.bytes, 0)
    const derivedBytes = manifest.derivedIcons.reduce((sum, icon) => {
      expect(icon.width).toBe(256)
      expect(icon.height).toBe(256)
      expect(icon.format).toBe('WEBP')
      expect(icon.hasAlphaChannel).toBe(true)
      expect(icon.hasTransparency).toBe(true)
      const actual = fileMatches(icon, icon.path)
      expect(actual.bytes, icon.path).toBe(icon.bytes)
      expect(actual.sha256, icon.path).toBe(icon.sha256)
      return sum + icon.bytes
    }, 0)
    expect(derivedBytes).toBeLessThan(iconBytes * 0.1)
    expect(Object.keys(OFFICIAL_VISUAL_ART.icons).sort()).toEqual([
      'convergence', 'essence', 'resonance', 'ruins', 'vitalCore', 'void',
    ])
  })
})
