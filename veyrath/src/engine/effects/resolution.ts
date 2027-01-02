import { delta, emit, fieldAnchor, playerAnchor } from '../events'
import { hasFaction } from '../../cards/factions'
import { RULES } from '../rules/config'
import { definition, creatureDefinition } from '../../cards/alpha'
import type { CardInstance, CreatureTarget, Effect, GameState, PlayerId, Trigger } from '../../types/game'
import { other } from '../rules/outcome'
import { gainResonance, rewardResonance } from '../resources/resonance'
import { payTribute } from './tribute'
import { drawOne } from '../turns/draw'
import { currentAttack, currentShield, changeCore, damageCreature, healCreature, locateCreature, placeCreature, removeCreature } from './creatures'
import { processAbilityEvents } from './abilities'
export interface TriggerEvent {
  type: Trigger
  actor: PlayerId
  attackerId?: string
  defenderId?: string
  spellTargetIds?: readonly string[]
  destroyedDefinitionId?: string
  returnedDamage?: boolean
  damage: number
  cancelled: boolean
  attackPenalty?: number
}
interface Context {
  owner: PlayerId
  source: CardInstance
  targetId?: string
  secondaryTargetId?: string
  event?: TriggerEvent
  abilityId?: string
}
function creatureId(context: Context, target: CreatureTarget): string | undefined {
  switch (target) {
    case 'chosen': return context.targetId
    case 'secondary': return context.secondaryTargetId
    case 'attacker': return context.event?.attackerId
    case 'defender': return context.event?.defenderId
    case 'self': return context.source.id
  }
}
export function applyEffect(state: GameState, effect: Effect, context: Context): void {
  const owner = state.players[context.owner]
  switch (effect.kind) {
    case 'draw':
      if (effect.count > 0 && state.exhausted !== context.owner) drawOne(state, context.owner)
      return
    case 'gainEssence': {
      const before = owner.essence
      owner.essence = Math.min(owner.capacity, owner.essence + effect.amount)
      delta(state, playerAnchor('essence', owner.id), owner.essence - before, 'ESSÊNCIA')
      state.history.push('Essência do Jogador ' + (owner.id + 1) + ': ' + before + ' → ' + owner.essence + '.')
      return
    }
    case 'gainResonance': {
      gainResonance(state, owner.id, effect.amount, 'habilidade de ' + definition(context.source.definitionId).name)
      return
    }
    case 'healAllies':
      for (const c of owner.creatures) {
        if (c && (!effect.excludeSource || c.id !== context.source.id) && (effect.faction === undefined || hasFaction(creatureDefinition(c.definitionId), effect.faction))) healCreature(state, c, effect.amount)
      }
      return
    case 'shieldAllies':
      for (const c of owner.creatures) if (c && (!effect.excludeSource || c.id !== context.source.id) && (hasFaction(creatureDefinition(c.definitionId), effect.faction) || (effect.additionalFaction && hasFaction(creatureDefinition(c.definitionId), effect.additionalFaction)))) applyEffect(state, {kind:'shield',target:'chosen',amount:effect.amount,duration:null,negative:false,removable:true}, {...context,targetId:c.id})
      return
    case 'resurrect': {
      const slot = owner.creatures.indexOf(null)
      const index = owner.ruins.findIndex(c => {
        const card = definition(c.definitionId)
        return c.id === context.targetId && card.kind === 'creature' && !card.convergence
      })
      if (slot >= 0 && index >= 0) {
        const [instance] = owner.ruins.splice(index, 1)
        placeCreature(state, context.owner, instance, slot, true)
      }
      return
    }
    case 'recoverCreature': {
      if (owner.hand.length >= RULES.handLimit) return
      const index = owner.ruins.findIndex(c => c.id === context.targetId && definition(c.definitionId).kind === 'creature')
      if (index >= 0) { const [instance] = owner.ruins.splice(index,1); owner.hand.push(instance); state.history.push(definition(instance.definitionId).name + ' retornou das Ruínas à mão.') }
      return
    }
    case 'recoverSpell':
    case 'recoverInstantSpell': {
      if (owner.hand.length >= RULES.handLimit) return
      const index = owner.ruins.findIndex(c => {
        const card = definition(c.definitionId)
        return c.id === context.targetId && card.kind === 'spell' && (effect.kind === 'recoverSpell' || !card.dimensional)
      })
      if (index >= 0) {
        const [instance] = owner.ruins.splice(index, 1)
        owner.hand.push(instance)
        state.history.push(definition(instance.definitionId).name + ' retornou das Ruínas à mão do Jogador ' + (owner.id + 1) + '.')
      }
      return
    }
    case 'cancel':
      if (context.event) context.event.cancelled = true
      return
    case 'reduceDamage':
      if (context.event) context.event.damage = Math.max(0, context.event.damage - effect.amount)
      return
    case 'reduceCombatAttack':
      if (context.event?.type === 'creatureAttacked') context.event.attackPenalty = (context.event.attackPenalty ?? 0) + effect.amount
      return
    case 'dimension':
      if (state.dimension) {
        const { owner, id, definitionId } = state.dimension
        state.players[owner].ruins.push({ id, definitionId })
        state.history.push(definition(definitionId).name + ' foi substituída e enviada às Ruínas.')
      }
      state.dimension = { ...context.source, owner: context.owner }
      state.history.push(definition(context.source.definitionId).name + ' ocupa a zona dimensional.')
      return
    case 'damageCore':
    case 'healCore':
      changeCore(state, effect.target === 'owner' ? context.owner : other(context.owner), effect.kind === 'damageCore' ? -effect.amount : effect.amount)
      return
    default: {
      const id = creatureId(context, effect.target)
      const located = locateCreature(state, id)
      if (!located) return
      const c = located.creature
      const at = fieldAnchor({ owner: located.player.id, slot: located.slot })
      switch (effect.kind) {
        case 'removeShield': {
          let remaining = effect.amount
          const before = currentShield(c)
          for (const modifier of c.modifiers ?? []) {
            if (modifier.kind !== 'shield' || remaining <= 0) continue
            const removed = Math.min(remaining, modifier.amount)
            modifier.amount -= removed
            remaining -= removed
          }
          if (c.modifiers) c.modifiers = c.modifiers.filter(modifier => modifier.kind !== 'shield' || modifier.amount > 0)
          delta(state, at, currentShield(c) - before, 'ESCUDO')
          state.history.push('Escudo de ' + definition(c.definitionId).name + ' reduzido em ' + (before - currentShield(c)) + '.')
          break
        }
        case 'damageCreature': {
          const before = c.resistance
          const amount = effect.resonanceBonus && owner.resonance >= effect.resonanceBonus.minimum ? effect.resonanceBonus.amount : effect.amount
          damageCreature(state, c.id, amount, context.event && context.event.type !== 'spellActivated' ? {} : undefined)
          if (context.event?.type === 'creatureDestroyed') {
            state.history.push(definition(c.definitionId).name + ' · RES ' + before + ' → ' + c.resistance + '.')
          }
          break
        }
        case 'healCreature': healCreature(state, c, effect.amount); break
        case 'sacrifice': payTribute(state, { actor: context.owner, owner: context.owner, purpose: 'voluntarySacrifice', ids: [c.id], count: 1, sourceId: context.source.id }); break
        case 'banish': removeCreature(state, c.id, 'void'); break
        case 'cleanse': {
          const attack = currentAttack(c)
          c.modifiers = (c.modifiers ?? []).filter(mod => !mod.negative || !mod.removable)
          delta(state, at, currentAttack(c) - attack, 'ATQ')
          state.history.push('Efeitos negativos removíveis purificados de ' + definition(c.definitionId).name + '.')
          break
        }
        case 'blockAbilities':
          c.modifiers ??= []
          c.modifiers.push({ kind: 'abilityBlock', expiresTurn: state.turn + (effect.duration ?? 1), negative: true, removable: true, sourceId: context.abilityId })
          emit(state, { kind: 'effect', at, category: 'blocked', label: 'Habilidades bloqueadas' })
          state.history.push(definition(c.definitionId).name + ' teve habilidades bloqueadas.')
          break
        case 'modifyAttack':
        case 'shield': {
          if (effect.onlyFaction && !hasFaction(creatureDefinition(c.definitionId), effect.onlyFaction)) break
          const amount = effect.perResonance ? Math.min(effect.perResonance.max, owner.resonance * effect.perResonance.amount) : effect.perRuinsCreatures ? Math.min(effect.perRuinsCreatures.max, owner.ruins.filter(card => definition(card.definitionId).kind === 'creature').length * effect.perRuinsCreatures.amount) : effect.perOtherAllies ? Math.min(effect.perOtherAllies.max, owner.creatures.filter(ally => ally && ally.id !== context.source.id && hasFaction(creatureDefinition(ally.definitionId),effect.perOtherAllies!.faction)).length * effect.perOtherAllies.amount) : effect.shieldedAmount !== undefined && currentShield(c) > 0 ? effect.shieldedAmount : effect.amount
          if (amount === 0) break
          const kind = effect.kind === 'modifyAttack' ? 'attack' : 'shield'
          const measure = kind === 'attack' ? currentAttack : currentShield
          const before = measure(c)
          c.modifiers ??= []
          if (effect.replace) c.modifiers = c.modifiers.filter(mod => mod.kind !== kind || mod.sourceId !== context.abilityId)
          c.modifiers.push({ kind, amount, expiresTurn: effect.duration === null ? null : state.turn + effect.duration,
            negative: effect.negative, removable: effect.removable, sourceId: context.abilityId, ...(effect.healOnCombatKill ? { healOnCombatKill: effect.healOnCombatKill } : {}) })
          delta(state, at, measure(c) - before, kind === 'attack' ? 'ATQ' : 'ESCUDO')
          state.history.push(definition(c.definitionId).name + ' recebeu um modificador de ' + amount + '.')
          break
        }
      }
    }
  }
}
export function resumeResolution(state: GameState): void {
  const resolution = state.pendingResolution
  if (!resolution) return
  while (resolution.effects.length && !state.pendingDraw && !state.pendingAbility) {
    const effect = resolution.effects.shift()!
    if (effect.kind === 'draw' && effect.count > 1) resolution.effects.unshift({ ...effect, count: effect.count - 1 })
    applyEffect(state, effect, resolution)
    processAbilityEvents(state)
  }
  if (state.pendingDraw || state.pendingAbility) return
  const dimensional = state.dimension?.id === resolution.source.id
  emit(state, { kind: 'effect', at: dimensional ? 'dimension' : playerAnchor('core', resolution.owner),
    category: dimensional ? 'dimension' : 'spell', label: definition(resolution.source.definitionId).name })
  if (!dimensional) state.players[resolution.owner].ruins.push(resolution.source)
  state.history.push(definition(resolution.source.definitionId).name + ' resolvida.')
  state.pendingResolution = null
  if (state.exhausted === null) rewardResonance(state, resolution.owner, 'spellResolved')
  if (state.exhausted === null && ++state.players[resolution.owner].spellsResolved === 1) {
    state.abilityEvents.push({ kind: 'firstSpellResolved', owner: resolution.owner })
  }
  if (state.exhausted === null) {
    state.abilityEvents.push({ kind: 'spellResolved', owner: resolution.owner })
    processAbilityEvents(state)
  }
}



