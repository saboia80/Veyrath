import type { AbilityDefinition, Faction, HybridCreatureDefinition } from '../types/game'
import { fusionRecipe } from '../engine/convergence/recipes'

const manual = { trigger: 'activated', limit: { count: 1, scope: 'instance' } } as const
export function hybrid(id: string, name: string, factions: readonly [Faction, Faction], attack: number, resistance: number,
  ability: AbilityDefinition, rupture?: true): HybridCreatureDefinition {
  return { id, name, kind: 'creature', faction: factions[0], factions, rarity: 'Épica', attack, resistance, ability, rupture,
    convergence: fusionRecipe(factions), provisionalArtwork: 'dimensional:' + id }
}

export const alpha002: readonly HybridCreatureDefinition[] = [
  hybrid('alpha-026', 'Morvath, Dragão Corrompido', ['Primordial', 'Abissal'], 2400, 2200,
    { id: 'predacao-corrompida', name: 'Predação Corrompida', trigger: 'combatKill', description: 'Quando esta criatura destruir uma criatura inimiga em combate, inclusive por Dano de Retorno, restaure 600 de sua RES.', effects: [{ kind: 'healCreature', target: 'self', amount: 600 }] }),
  hybrid('alpha-027', 'Vaeltron, Titã Biomecânico', ['Primordial', 'Tecnológica'], 2200, 2800,
    { id: 'carapaca-biomecanica', name: 'Carapaça Biomecânica', trigger: 'renewal', description: 'Na Renovação própria, recebe escudo de 500, substituindo o anterior desta habilidade.', effects: [{ kind: 'shield', target: 'self', amount: 500, duration: null, negative: false, removable: true, replace: true }] }),
  hybrid('alpha-028', 'Aelgor, Guardião da Criação', ['Primordial', 'Celestial'], 1900, 3000,
    { id: 'essencia-da-criacao', name: 'Essência da Criação', trigger: 'turnEnd', description: 'No Encerramento próprio, recupera até 300 RES de todas as criaturas aliadas, incluindo Aelgor.', effects: [{ kind: 'healAllies', amount: 300, excludeSource: false }] }),
  hybrid('alpha-029', 'Sylzhar, Dragão do Éter', ['Primordial', 'Arcana'], 2300, 2400,
    { id: 'predacao-eterea', name: 'Predação Etérea', trigger: 'combatKill', description: 'Possui Ruptura. Quando esta criatura destruir uma criatura inimiga em combate, inclusive por Dano de Retorno, ganhe 1 Ressonância.', effects: [{ kind: 'gainResonance', amount: 1 }] }, true),
  hybrid('alpha-030', 'Nhartron, Máquina Profana', ['Abissal', 'Tecnológica'], 2600, 2000,
    { id: 'conversao-profana', name: 'Conversão Profana', ...manual, target: { kind: 'allyOther' }, description: 'Uma vez por turno na Preparação, sacrifica outra criatura aliada para receber até 2 Essências.', effects: [{ kind: 'sacrifice', target: 'chosen' }, { kind: 'gainEssence', amount: 2 }] }),
  hybrid('alpha-031', 'Azrael, Divindade Caída', ['Abissal', 'Celestial'], 2500, 2300,
    { id: 'redencao-sombria', name: 'Redenção Sombria', trigger: 'combatKill', description: 'Quando esta criatura destruir uma criatura inimiga em combate, inclusive por Dano de Retorno, restaure 400 pontos do seu Núcleo Vital.', effects: [{ kind: 'healCore', target: 'owner', amount: 400 }] }),
  hybrid('alpha-032', 'Vhorzeth, Feiticeiro Proibido', ['Abissal', 'Arcana'], 2400, 2100,
    { id: 'conhecimento-proibido', name: 'Conhecimento Proibido', ...manual, resonanceCost: 2, target: { kind: 'instantSpellRuins' }, description: 'Uma vez por turno na Preparação, consome 2 Ressonâncias para recuperar uma magia instantânea das próprias Ruínas, se houver espaço na mão.', effects: [{ kind: 'recoverInstantSpell' }] }),
  hybrid('alpha-033', 'Elytron, Serafim Mecânico', ['Tecnológica', 'Celestial'], 2000, 2800,
    { id: 'barreira-celestial', name: 'Barreira Celestial', trigger: 'creatureAttacked', limit: { count: 1, scope: 'instance' }, description: 'Uma vez por turno, quando outra criatura aliada receber dano de um ataque inimigo, reduza esse dano em até 300 pontos.', effects: [{ kind: 'reduceDamage', amount: 300 }] }),
  hybrid('alpha-034', 'Nexzhar, Inteligência Arcana', ['Tecnológica', 'Arcana'], 2200, 2300,
    { id: 'processamento-arcano', name: 'Processamento Arcano', trigger: 'firstSpellResolved', description: 'Na primeira magia própria resolvida com sucesso, gera até 1 Essência e 1 Ressonância adicional.', effects: [{ kind: 'gainEssence', amount: 1 }, { kind: 'gainResonance', amount: 1 }] }),
  hybrid('alpha-035', 'Aethyra, Deusa da Ressonância', ['Celestial', 'Arcana'], 2100, 2600,
    { id: 'harmonia-dimensional', name: 'Harmonia Dimensional', ...manual, resonanceCost: 2, requiresDamagedCore: true, description: 'Uma vez por turno na Preparação, consome 2 Ressonâncias para recuperar até 600 do próprio Núcleo Vital.', effects: [{ kind: 'healCore', target: 'owner', amount: 600 }] }),
]
export const experimentalConvergenceDecks: readonly [readonly string[], readonly string[]] =
  [alpha002.map(card => card.id), alpha002.map(card => card.id)]
