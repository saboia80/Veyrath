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
}

export function DuelSetup({
  decks,
  preferred,
  mode = 'local',
  difficulty = 'guardiao',
  onDifficultyChange,
  onStart,
}: DuelSetupProps) {
  const valid = decks.filter(deck => deckValidation(deck).valid)
  const [first, setFirst] = useState(preferred ?? valid[0]?.id ?? '')
  const [second, setSecond] = useState(valid[1]?.id ?? valid[0]?.id ?? '')
  const playerOne = decks.find(deck => deck.id === first)
  const playerTwo = decks.find(deck => deck.id === second)
  const ready = !!playerOne && !!playerTwo &&
    deckValidation(playerOne).valid && deckValidation(playerTwo).valid

  return (
    <section className="db-setup">
      <h2>{mode === 'ai' ? 'Preparação do duelo contra IA' : 'Preparação do duelo local'}</h2>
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
            <section className="db-panel" key={index}>
              <h3>{label}</h3>
              <label>
                {selectLabel}
                <select
                  aria-label={selectLabel}
                  value={id}
                  onChange={event => (index === 0 ? setFirst : setSecond)(event.target.value)}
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
    </section>
  )
}
