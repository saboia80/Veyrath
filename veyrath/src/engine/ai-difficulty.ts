import type { AiHeuristicWeights } from './ai-decision'

export type AiDifficulty = 'aprendiz' | 'guardiao' | 'arconte' | 'soberano'

export interface AiDifficultyProfile {
  readonly label: string
  readonly description: string
  readonly weights: Partial<AiHeuristicWeights>
  readonly threatMultiplier: number
  readonly survivalMultiplier: number
  readonly abilityValueMultiplier: number
  readonly opportunityCostMultiplier: number
  readonly apprenticeChoiceWindow: number
}

export const AI_DIFFICULTY_PROFILES: Readonly<Record<AiDifficulty, AiDifficultyProfile>> = Object.freeze({
  aprendiz: {
    label: 'Aprendiz — Fácil',
    description: 'Avalia com menos precisão e pode preferir outra opção legal entre jogadas próximas.',
    weights: {
      attackDamagePer100: 7,
      creatureDestroyed: 65,
      creatureLossMultiplier: 0.75,
      mutualDestruction: 30,
      essenceCost: 3.5,
      resonanceCost: 5,
      occupiedFieldNeed: 20,
      uncertaintyPenalty: 12,
    },
    threatMultiplier: 0.85,
    survivalMultiplier: 0.85,
    abilityValueMultiplier: 0.8,
    opportunityCostMultiplier: 0.7,
    apprenticeChoiceWindow: 24,
  },
  guardiao: {
    label: 'Guardião — Normal',
    description: 'Estratégia equilibrada, preservando o comportamento aprovado no Playtest 024.',
    weights: {},
    threatMultiplier: 1,
    survivalMultiplier: 1,
    abilityValueMultiplier: 1,
    opportunityCostMultiplier: 1,
    apprenticeChoiceWindow: 0,
  },
  arconte: {
    label: 'Arconte — Difícil',
    description: 'Pondera melhor ameaças, trocas, recursos e habilidades úteis no campo.',
    weights: {
      creatureDestroyed: 105,
      creatureLossMultiplier: 1.25,
      mutualDestruction: 60,
      essenceCost: 8,
      resonanceCost: 10,
      occupiedFieldNeed: 27,
      uncertaintyPenalty: 21,
      immediateWin: 14000,
    },
    threatMultiplier: 1.25,
    survivalMultiplier: 1.2,
    abilityValueMultiplier: 1.25,
    opportunityCostMultiplier: 1.3,
    apprenticeChoiceWindow: 0,
  },
  soberano: {
    label: 'Soberano — Especialista',
    description: 'Prioriza vitória, sobrevivência, pressão ofensiva e custo de oportunidade.',
    weights: {
      attackDamagePer100: 10,
      creatureDamagePer100: 3.5,
      creatureDestroyed: 130,
      immediateWin: 20000,
      uncertainLethal: 400,
      creatureLossMultiplier: 1.6,
      mutualDestruction: 80,
      essenceCost: 10,
      resonanceCost: 12,
      occupiedFieldNeed: 30,
      uncertaintyPenalty: 24,
    },
    threatMultiplier: 1.5,
    survivalMultiplier: 1.45,
    abilityValueMultiplier: 1.5,
    opportunityCostMultiplier: 1.65,
    apprenticeChoiceWindow: 0,
  },
})

export const AI_DIFFICULTY_OPTIONS = Object.freeze(
  (Object.keys(AI_DIFFICULTY_PROFILES) as AiDifficulty[]).map(value => ({
    value,
    label: AI_DIFFICULTY_PROFILES[value].label,
    description: AI_DIFFICULTY_PROFILES[value].description,
  })),
)

export function createAiRandom(seed: number): () => number {
  let state = seed >>> 0 || 0x9e3779b9
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 0x100000000
  }
}
