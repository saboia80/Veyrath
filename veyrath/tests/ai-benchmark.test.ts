import { describe, expect, it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { BENCHMARK_LIMITS, BENCHMARK_PAIRS, BENCHMARK_SEED, runAiBenchmark } from '../scripts/ai-benchmark'

describe.skipIf(process.env.VEYRATH_AI_BENCHMARK !== '1')('benchmark IA x IA (execução explícita)', () => {
  it('executa 60 duelos com decks equivalentes e registra resultados reproduzíveis', () => {
    const games = runAiBenchmark()
    expect(games).toHaveLength(60)
    expect(BENCHMARK_PAIRS).toHaveLength(6)
    expect(games.every(game => game.illegalDecisions === 0 && game.executionFailures === 0)).toBe(true)
    const report = { seed: BENCHMARK_SEED, limits: BENCHMARK_LIMITS, games }
    writeFileSync(new URL('../docs/AI_BENCHMARK_RESULTS.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
    console.log(JSON.stringify({ games: games.length, interrupted: games.filter(game => game.outcome === 'interrupted').length,
      illegalDecisions: games.reduce((sum, game) => sum + game.illegalDecisions, 0),
      executionFailures: games.reduce((sum, game) => sum + game.executionFailures, 0) }))
  }, 600_000)
})
