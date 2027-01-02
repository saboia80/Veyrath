export type PlayerId = 0 | 1
export type ResonanceCategory = 'combatKill' | 'voluntarySacrifice' | 'spellResolved' | 'trapResolved'
export type TributePurpose = 'voluntarySacrifice' | 'forcedSacrifice' | 'convergenceMaterial'
export type CreatureRemoval = TributePurpose | 'combatDestruction' | 'effectDestruction' | 'void'
export type CardMovement = CreatureRemoval | 'discard'
export type Faction = 'Primordial' | 'Abissal' | 'Tecnológica' | 'Celestial' | 'Arcana'
export type Phase = 'Renovação' | 'Compra' | 'Preparação' | 'Convergência' | 'Combate' | 'Encerramento'
export type CreatureTarget = 'chosen' | 'secondary' | 'attacker' | 'defender' | 'self'
export type CoreTarget = 'owner' | 'opponent'
export type Trigger = 'spellActivated' | 'creatureAttacked' | 'coreAttacked' | 'creatureDestroyed' | 'creatureSacrificed'
export type AbilityTrigger = 'continuous' | 'allyCombatDeath' | 'combatSurvived' | 'summoned' | 'renewal' | 'turnEnd' | 'sacrifice' | 'combatDestroyed' | 'combatKill' | 'firstSpellResolved' | 'spellResolved' | 'directAttack' | 'creatureAttacked' | 'activated'
export type AbilityTarget = { kind: 'enemy'; maxResistance?: number } | { kind: 'ruins'; maxCost: number } | { kind: 'allyOther' } | { kind: 'ally' } | { kind: 'allyFaction'; faction: Faction } | { kind: 'allyFactionOther'; faction: Faction } | { kind: 'instantSpellRuins' } | { kind: 'spellRuinsToHand'; faction: Faction } | { kind: 'creatureRuinsToHand'; faction: Faction; maxCost?: number; exactCost?: number }
export interface AbilityDefinition {
  id: string
  name: string
  description: string
  trigger: AbilityTrigger
  effects: readonly Effect[]
  additionalTriggers?: readonly { trigger: 'renewal'; effects: readonly Effect[] }[]
  target?: AbilityTarget
  limit?: { count: number; scope: 'player' | 'instance' }
  resonanceCost?: number
  requiredTarget?: true
  secondEnemyTarget?: true
  protectSelf?: true
  protectFaction?: Faction
  combatBonus?: { condition: 'shielded' | 'damaged' | 'creature'; amount: number }
  continuous?: { kind: 'allyFaction'; faction: Faction; amount: number } | { kind: 'ruinsCreatures' | 'resonance'; minimum: number; amount: number } | { kind: 'allyAura'; faction: Faction; amount: number } | { kind: 'selfShield'; amount: number } | { kind: 'coreLead'; amount: number }
  requiresDamagedCore?: true
}
interface ModifierBase { expiresTurn: number | null; negative: boolean; removable: boolean; sourceId?: string }
export type Modifier =
  | (ModifierBase & { kind: 'attack' | 'shield'; amount: number; healOnCombatKill?: number })
  | (ModifierBase & { kind: 'abilityBlock' })
export type Effect =
  | { kind: 'damageCreature' | 'healCreature'; target: CreatureTarget; amount: number; resonanceBonus?: { minimum: number; amount: number } }
  | { kind: 'damageCore' | 'healCore'; target: CoreTarget; amount: number }
  | { kind: 'modifyAttack' | 'shield'; target: CreatureTarget; amount: number; duration: number | null; negative: boolean; removable: boolean; replace?: boolean; onlyFaction?: Faction; healOnCombatKill?: number; shieldedAmount?: number; perOtherAllies?: { faction: Faction; amount: number; max: number }; perRuinsCreatures?: { amount: number; max: number }; perResonance?: { amount: number; max: number } }
  | { kind: 'sacrifice' | 'cleanse' | 'banish' | 'blockAbilities'; target: CreatureTarget; duration?: 0 }
  | { kind: 'healAllies'; faction?: Faction; amount: number; excludeSource: boolean }
  | { kind: 'shieldAllies'; faction: Faction; additionalFaction?: Faction; amount: number; excludeSource: boolean }
  | { kind: 'gainEssence' | 'gainResonance'; amount: number }
  | { kind: 'resurrect' }
  | { kind: 'recoverInstantSpell' | 'recoverSpell' | 'recoverCreature' }
  | { kind: 'draw'; count: number }
  | { kind: 'cancel' }
  | { kind: 'reduceDamage'; amount: number }
  | { kind: 'reduceCombatAttack'; amount: number }
  | { kind: 'removeShield'; target: CreatureTarget; amount: number }
  | { kind: 'dimension' }
interface CardIdentity { id: string; name: string; faction: Faction }
interface BaseDefinition extends CardIdentity { cost: number; convergence?: never; factions?: never }
interface CreatureAttributes { kind: 'creature'; attack: number; resistance: number; rupture?: true; ability: AbilityDefinition }
export interface ConventionalCreatureDefinition extends BaseDefinition, CreatureAttributes {}
export interface FusionRecipe {
  modality: 'Fusão'
  factions: readonly [Faction, Faction]
  essence: number
  resonance: number
  minOriginalCost: number
}
export interface HybridCreatureDefinition extends CardIdentity, CreatureAttributes {
  cost?: never
  factions: readonly [Faction, Faction]
  rarity: 'Épica'
  convergence: FusionRecipe
  provisionalArtwork: string
}
export type CreatureDefinition = ConventionalCreatureDefinition | HybridCreatureDefinition
export interface SpellDefinition extends BaseDefinition {
  kind: 'spell'; target: 'ally' | 'enemy' | 'none' | 'ruinsCreature'; ruinsFaction?: Faction; ruinsMaxCost?: number; requiresFreeCreatureSlot?: true; dimensional?: true; spellDiscount?: number; combatPlayable?: true; targetFaction?: Faction; secondAllyTarget?: true; secondEnemyTarget?: true
  description: string; effects: readonly Effect[]
}
export interface TrapDefinition extends BaseDefinition {
  kind: 'trap'; trigger: Trigger; description: string; effects: readonly Effect[]; victimFaction?: Faction; triggerOnReturn?: true; independentOfKiller?: true; choiceAbility?: AbilityDefinition; defenderHasShield?: true; defenderFaction?: Faction; spellTargetFaction?: Faction
}
export type CardDefinition = CreatureDefinition | SpellDefinition | TrapDefinition
export interface CardInstance { id: string; definitionId: string }
export interface Creature extends CardInstance {
  resistance: number
  maxResistance: number
  summonedTurn: number
  attacked: boolean
  modifiers?: Modifier[]
  order?: number
}
export interface SetTrap extends CardInstance { placedTurn: number; order: number }
export interface Dimension extends CardInstance { owner: PlayerId }
export interface Player {
  id: PlayerId
  core: number
  essence: number
  capacity: number
  resonance: number
  resonanceUses?: Partial<Record<ResonanceCategory, number>>
  turns: number
  spellsActivated: number
  spellsResolved: number
  abilityUses: Record<string, { turn: number; count: number }>
  deck: CardInstance[]
  hand: CardInstance[]
  creatures: (Creature | null)[]
  support: (SetTrap | null)[]
  ruins: CardInstance[]
  void: CardInstance[]
  convergence: CardInstance[]
}
export type Outcome = { kind: 'Dominação' | 'Esgotamento'; winner: PlayerId } | { kind: 'Empate' }
export interface PendingResolution {
  owner: PlayerId
  source: CardInstance
  targetId?: string
  secondaryTargetId?: string
  effects: Effect[]
}
export interface PendingAbilityChoice { owner: PlayerId; sourceId: string; abilityId: string; sourceSnapshot?: Creature; reactionAbility?: AbilityDefinition }
export type AbilityEvent =
  | { kind: 'summoned' | 'combatSurvived'; owner: PlayerId; sourceId: string }
  | { kind: 'renewalSource'; owner: PlayerId; sourceId: string }
  | { kind: 'sacrifice'; owner: PlayerId; sourceId: string; sourceCreature?: Creature }
  | { kind: 'combatDeath'; owner: PlayerId; creature: Creature; killerId?: string; suppressCreature?: boolean; returnedDamage?: boolean }
  | { kind: 'trapChoice'; owner: PlayerId; source: Creature; ability: AbilityDefinition }
  | { kind: 'renewal' | 'turnEnd' | 'firstSpellResolved' | 'spellResolved'; owner: PlayerId }
export interface GameState {
  players: [Player, Player]
  active: PlayerId
  first: PlayerId
  turn: number
  phase: Phase
  pendingDraw: CardInstance | null
  pendingResolution: PendingResolution | null
  pendingAbility: PendingAbilityChoice | null
  abilityEvents: AbilityEvent[]
  dimension: Dimension | null
  nextTrapOrder: number
  exhausted: PlayerId | null
  outcome: Outcome | null
  history: string[]
}
export type Command =
  | { type: 'discard'; cardId: string }
  | { type: 'advance' }
  | { type: 'endTurn' }
  | { type: 'summon'; cardId: string; slot?: number }
  | { type: 'cast'; cardId: string; targetId?: string; secondaryTargetId?: string }
  | { type: 'setTrap'; cardId: string; slot?: number }
  | { type: 'activateAbility'; sourceId: string; targetId?: string; secondaryTargetId?: string }
  | { type: 'converge'; cardId: string; materials: readonly [string, string]; slot: number }
  | { type: 'chooseAbilityTarget'; targetId?: string }
  | { type: 'attack'; attackerId: string; target: { type: 'core' } | { type: 'creature'; id: string } }
export type Result = { ok: true; state: GameState; events: readonly import('../engine/events').DuelEvent[] } | { ok: false; state: GameState; error: string }


