import type { Faction, FusionRecipe } from '../../types/game'

export const CONVERGENCE_MATERIAL_REQUIREMENTS = Object.freeze({ essence: 3, resonance: 2, count: 2, minOriginalCost: 3 })

export function fusionRecipe(factions: readonly [Faction, Faction]): FusionRecipe {
  return { modality: 'Fusão', factions, essence: CONVERGENCE_MATERIAL_REQUIREMENTS.essence,
    resonance: CONVERGENCE_MATERIAL_REQUIREMENTS.resonance, minOriginalCost: CONVERGENCE_MATERIAL_REQUIREMENTS.minOriginalCost }
}
