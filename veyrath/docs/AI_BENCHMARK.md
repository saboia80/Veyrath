# Benchmark IA × IA — Veyrath 0.9.0f

## Reprodução

Na raiz do projeto, no PowerShell:

```powershell
$env:VEYRATH_AI_BENCHMARK='1'; npm test -- tests/ai-benchmark.test.ts --reporter=dot
```

O teste explícito grava [AI_BENCHMARK_RESULTS.json](AI_BENCHMARK_RESULTS.json). Sem a variável, ele fica ignorado pela suíte normal. Seed base: `0x3509000f` (889782287). Os 60 duelos usam os mesmos decks Alpha 001 e Convergência nos dois assentos. Cada confronto tem dez partidas, com posições alternadas e iniciativa alternada em pares. O embaralhamento usa um RNG próprio; cada jogador tem outro RNG, separado do motor. O simulador chama `createAiInput`, `chooseAiAction` e `execute` para cada decisão. A IA nunca recebe `GameState`, apenas a entrada filtrada e as ações legais. Não há React, DOM, áudio, animação ou espera de 650 ms.

Limites: 60 turnos, 80 ações por turno e 2.400 ações por partida. Uma partida que alcança limite é interrompida e não vira empate. As métricas de tempo contam só a chamada de decisão da IA (`performance.now`), sem criação da observação, execução do motor e inicialização do teste.

## Resultados da única rodada

| Confronto | Vitórias da primeira IA | Vitórias da segunda IA | Empates | Interrompidas | Convergências |
| --- | ---: | ---: | ---: | ---: | ---: |
| Aprendiz × Guardião | 2 | 8 | 0 | 0 | 18 |
| Aprendiz × Arconte | 4 | 6 | 0 | 0 | 20 |
| Aprendiz × Soberano | 3 | 7 | 0 | 0 | 15 |
| Guardião × Arconte | 8 | 2 | 0 | 0 | 5 |
| Guardião × Soberano | 7 | 3 | 0 | 0 | 6 |
| Arconte × Soberano | 6 | 4 | 0 | 0 | 0 |

| Perfil | Vitórias / partidas | Taxa de vitórias | Processamento total da IA | Média por partida |
| --- | ---: | ---: | ---: | ---: |
| Aprendiz | 9 / 30 | 30,0% | 35,77 ms | 1,19 ms |
| Guardião | 23 / 30 | 76,7% | 28,37 ms | 0,95 ms |
| Arconte | 14 / 30 | 46,7% | 267,26 ms | 8,91 ms |
| Soberano | 14 / 30 | 46,7% | 306,20 ms | 10,21 ms |

Houve 38 vitórias por Dominação e 22 por Esgotamento, todos resultados oficiais. Média de 26,47 turnos e 207,3 ações por duelo (mínimo de 18 e máximo de 32 turnos). Ocorreram 64 Convergências. O registro contabilizou **zero decisões ilegais, zero falhas de execução e zero interrupções**.

O resultado depende dessa seed, desses decks e de apenas dez partidas por confronto. Não demonstra uma ordem competitiva geral entre dificuldades. Tempos de processamento variam com máquina, carga e execução; as seeds reproduzem as partidas, não os milissegundos exatos.
