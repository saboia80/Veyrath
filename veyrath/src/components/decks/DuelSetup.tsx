import { useState } from 'react'
import { DeckSummary } from './DeckLibrary'
import { deckValidation } from '../../decks/validation'
import { AI_DIFFICULTY_OPTIONS } from '../../engine/ai-difficulty'
import type { AiDifficulty } from '../../engine/ai-difficulty'
import type { SavedDeck } from '../../decks/types'
import type { DuelMode } from '../../types/duel'

interface DuelSetupProps {
  readonly decks: SavedDeck[]
  readonly preferred?: string
  readonly mode?: DuelMode
  readonly difficulty?: AiDifficulty
  readonly onDifficultyChange?: (difficulty: AiDifficulty) => void
  readonly onStart: (playerOne: SavedDeck, playerTwo: SavedDeck) => void
  readonly storage?: { getItem(key: string): string | null; setItem(key: string, value: string): void }
  readonly selectionKey?: string
}

export function DuelSetup({
  decks,
  preferred,
  mode = 'local',
  difficulty = 'guardiao',
  onDifficultyChange,
  onStart,
  storage,
  selectionKey,
}: DuelSetupProps) {
  const valid = decks.filter(deck => deckValidation(deck).valid)
  const [loaded] = useState(() => {
    try {
      const raw = storage && selectionKey ? storage.getItem(selectionKey) : null
      if (raw === null) return { choices: {} as Partial<Record<DuelMode, [string, string]>>, error: '' }
      const data: unknown = JSON.parse(raw)
      if (!data || typeof data !== 'object' || Array.isArray(data) || (data as { schema?: unknown }).schema !== 1) throw new Error('Schema inválido')
      const choices = (data as { choices?: unknown }).choices
      if (!choices || typeof choices !== 'object' || Array.isArray(choices) || Object.entries(choices).some(([key,value]) =>
        !['local','ai'].includes(key) || !Array.isArray(value) || value.length !== 2 || value.some(id => typeof id !== 'string'))) throw new Error('Seleção inválida')
      return { choices: choices as Partial<Record<DuelMode, [string, string]>>, error: '' }
    } catch { return { choices: {} as Partial<Record<DuelMode, [string, string]>>, error: 'Seleção de decks inválida ou indisponível; os dados foram preservados.' } }
  })
  const [selectionError,setSelectionError] = useState(loaded.error)
  const [choices,setChoices] = useState(loaded.choices)
  const saved = choices[mode]
  const [first, setFirst] = useState(preferred ?? (decks.some(deck => deck.id === saved?.[0]) ? saved?.[0] : undefined) ?? valid[0]?.id ?? '')
  const [second, setSecond] = useState((decks.some(deck => deck.id === saved?.[1]) ? saved?.[1] : undefined) ?? valid[1]?.id ?? valid[0]?.id ?? '')
  function selectDeck(index: number, id: string) {
    const next: [string,string] = index === 0 ? [id,second] : [first,id]
    if (index === 0) setFirst(id); else setSecond(id)
    if (!storage || !selectionKey || selectionError) return
    try {
      const updated = { ...choices, [mode]: next }
      storage.setItem(selectionKey, JSON.stringify({ schema: 1, choices: updated }))
      setChoices(updated)
    } catch { setSelectionError('Não foi possível salvar a seleção de decks.') }
  }
  const playerOne = decks.find(deck => deck.id === first)
  const playerTwo = decks.find(deck => deck.id === second)
  const ready = !!playerOne && !!playerTwo &&
    deckValidation(playerOne).valid && deckValidation(playerTwo).valid

  return (
    <section className={'db-setup' + (mode === 'local' ? ' db-setup--local' : '')}>
      <h2>{mode === 'ai' ? 'Preparação do duelo contra IA' : 'Preparação do Duelo Local'}</h2>
      <div className="db-setup-grid">
        {([first, second] as const).map((id, index) => {
          const selected = decks.find(deck => deck.id === id)
          const label = mode === 'ai'
            ? index === 0 ? 'Seu deck · Jogador 1' : 'Deck adversário · IA (Jogador 2)'
            : 'Jogador ' + (index + 1)
          const selectLabel = mode === 'ai'
            ? index === 0 ? 'Deck do jogador humano' : 'Deck do adversário IA'
            : 'Deck do Jogador ' + (index + 1)

          return (
            <section className="db-panel db-setup-player" key={index}>
              <h3>{label}</h3>
              <label>
                {selectLabel}
                <select
                  aria-label={selectLabel}
                  value={id}
                  onChange={event => selectDeck(index, event.target.value)}
                >
                  <option value="">Selecione</option>
                  {decks.map(deck => (
                    <option key={deck.id} value={deck.id}>
                      {deck.name}{deckValidation(deck).valid ? '' : ' (inválido)'}
                    </option>
                  ))}
                </select>
              </label>
              {selected && <DeckSummary deck={selected} />}
            </section>
          )
        })}
      </div>
      {mode === 'ai' && (
        <fieldset className="db-difficulty">
          <legend>Dificuldade do adversário</legend>
          {AI_DIFFICULTY_OPTIONS.map(option => (
            <label
              className={'db-difficulty-option' + (difficulty === option.value ? ' selected' : '')}
              key={option.value}
            >
              <input
                type="radio"
                name="ai-difficulty"
                value={option.value}
                checked={difficulty === option.value}
                onChange={() => onDifficultyChange?.(option.value)}
              />
              <span>
                <strong>{option.label}</strong>
                <small>{option.description}</small>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <button
        className="primary db-start"
        disabled={!ready}
        onClick={() => { if (ready) onStart(playerOne, playerTwo) }}
      >
        {mode === 'ai' ? 'Iniciar duelo contra IA' : 'Iniciar duelo local'}
      </button>
      {!ready && <p className="db-warn">Selecione dois decks válidos.</p>}
      {selectionError && <p className="db-warn" role="alert">{selectionError}</p>}
    </section>
  )
}
