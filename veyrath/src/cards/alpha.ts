import type { AbilityDefinition, CardDefinition, CreatureDefinition, Faction } from '../types/game'
import { alpha002 } from './alpha002'
import { newCreatures } from './newCreatures'
import { creatureAbilities as a } from './abilities'
const card = (id: string, name: string, faction: Faction, cost: number, attack: number, resistance: number, ability: AbilityDefinition, rupture?: true): CreatureDefinition =>
  ({ kind: 'creature', id, name, faction, cost, attack, resistance, ability, rupture })
export const alpha: CardDefinition[] = [
  card('alpha-001', 'Tharok, Presa Selvagem', 'Primordial', 1, 400, 600, a.regeneration),
  card('alpha-002', 'Sylvara, Guardiã Ancestral', 'Primordial', 3, 800, 1400, a.protection),
  card('alpha-003', 'Vaelthar, Dragão das Origens', 'Primordial', 7, 2400, 2600, a.predator, true),
  card('alpha-004', 'Vornek, Devorador de Almas', 'Abissal', 1, 500, 400, a.hunger),
  card('alpha-005', 'Malzeth, Ceifador do Vazio', 'Abissal', 3, 1200, 800, a.legacy),
  card('alpha-006', 'Nharvok, Soberano da Ruína', 'Abissal', 7, 2600, 2000, a.ruins),
  card('alpha-007', 'KRX-01, Unidade Exploradora', 'Tecnológica', 1, 300, 600, a.energy),
  card('alpha-008', 'Vektor-7, Sentinela Neural', 'Tecnológica', 3, 900, 1300, a.shield),
  card('alpha-009', 'Omega Kryon, Titã Mecânico', 'Tecnológica', 7, 2500, 2300, a.interference),
  card('alpha-010', 'Aelion, Mensageiro Astral', 'Celestial', 1, 300, 700, a.light),
  card('alpha-011', 'Seraphys, Guardião da Luz', 'Celestial', 3, 800, 1500, a.celestial),
  card('alpha-012', 'Elyzhar, Juiz Celestial', 'Celestial', 7, 2200, 2800, a.judgment),
  card('alpha-013', 'Zyren, Aprendiz do Éter', 'Arcana', 1, 400, 500, a.channel),
  card('alpha-014', 'Nyxara, Tecelã Dimensional', 'Arcana', 3, 1000, 1000, a.harmony),
  card('alpha-015', 'Zhaevor, Arquimago do Caos', 'Arcana', 7, 2300, 2200, a.discharge),
  { kind: 'spell', id: 'alpha-016', name: 'Renascimento Selvagem', faction: 'Primordial', cost: 2, target: 'ally', description: 'Recupera até 800 de resistência de uma criatura aliada.', effects: [{ kind: 'healCreature', target: 'chosen', amount: 800 }] },
  { kind: 'spell', id: 'alpha-017', name: 'Pacto da Escuridão', faction: 'Abissal', cost: 2, target: 'ally', description: 'Sacrifique uma criatura aliada e compre duas cartas.', effects: [{ kind: 'sacrifice', target: 'chosen' }, { kind: 'draw', count: 2 }] },
  { kind: 'spell', id: 'alpha-018', name: 'Sobrecarga Neural', faction: 'Tecnológica', cost: 2, target: 'ally', description: '+600 ATQ a uma criatura aliada até o Encerramento.', effects: [{ kind: 'modifyAttack', target: 'chosen', amount: 600, duration: 0, negative: false, removable: true }] },
  { kind: 'spell', id: 'alpha-019', name: 'Purificação Divina', faction: 'Celestial', cost: 2, target: 'ally', description: 'Remove efeitos negativos removíveis de uma criatura aliada.', effects: [{ kind: 'cleanse', target: 'chosen' }] },
  { kind: 'spell', id: 'alpha-020', name: 'Fluxo Dimensional', faction: 'Arcana', cost: 2, target: 'none', dimensional: true, spellDiscount: 1, description: 'A primeira magia de cada turno próprio custa 1 Essência a menos, exceto a própria Fluxo.', effects: [{ kind: 'dimension' }] },
  { kind: 'trap', id: 'alpha-021', name: 'Fúria da Floresta', faction: 'Primordial', cost: 2, trigger: 'creatureAttacked', description: 'Ao declarar ataque contra sua criatura, causa 600 de dano ao atacante.', effects: [{ kind: 'damageCreature', target: 'attacker', amount: 600 }] },
  { kind: 'trap', id: 'alpha-022', name: 'Último Suspiro', faction: 'Abissal', cost: 1, trigger: 'creatureDestroyed', description: 'Quando uma criatura aliada é destruída pelo ataque adversário, causa 500 de dano à RES atual do atacante sobrevivente. Escudos absorvem o dano antes da perda de RES.', effects: [{ kind: 'damageCreature', target: 'attacker', amount: 500 }] },
  { kind: 'trap', id: 'alpha-023', name: 'Protocolo de Emergência', faction: 'Tecnológica', cost: 1, trigger: 'creatureAttacked', description: 'Reduz em até 800 o dano do próximo ataque contra sua criatura.', effects: [{ kind: 'reduceDamage', amount: 800 }] },
  { kind: 'trap', id: 'alpha-024', name: 'Intervenção Astral', faction: 'Celestial', cost: 2, trigger: 'coreAttacked', description: 'Cancela o próximo ataque direto contra seu Núcleo Vital.', effects: [{ kind: 'cancel' }] },
  { kind: 'trap', id: 'alpha-025', name: 'Selo da Anulação', faction: 'Arcana', cost: 2, trigger: 'spellActivated', description: 'Anula a próxima magia do adversário; a Essência paga não é devolvida.', effects: [{ kind: 'cancel' }] },
]
export const catalog: Readonly<Record<string, CardDefinition>> = Object.freeze(Object.fromEntries([...alpha, ...alpha002, ...newCreatures].map(c => [c.id, Object.freeze(c)])))
export function definition(id: string): CardDefinition {
  const result = catalog[id]
  if (!result) throw new Error('Carta desconhecida: ' + id)
  return result
}
export function creatureDefinition(id: string): CreatureDefinition {
  const result = definition(id)
  if (result.kind !== 'creature') throw new Error('Definição não é criatura: ' + id)
  return result
}
const deck = (entries: [number, number][]) => entries.flatMap(([n, count]) => Array<string>(count).fill(alpha[n - 1].id))
export const experimentalDecks: [string[], string[]] = [
  deck([[1,3],[2,2],[3,1],[7,1],[8,1],[9,1],[10,1],[11,1],[12,1],[16,2],[18,1],[19,1],[20,1],[21,1],[23,1],[24,1],[2,1],[3,1],[4,2],[5,2],[6,1],[7,2],[8,2],[9,1],[10,1],[11,1],[12,1]]),
  deck([[4,3],[5,2],[6,1],[13,2],[14,2],[15,1],[10,1],[17,2],[19,1],[20,1],[22,2],[24,1],[25,1],[1,2],[2,2],[3,1],[5,1],[6,1],[7,2],[8,2],[9,1],[10,1],[11,1],[12,1]]),
]


