# Cinematográficas de Convergência — 0.8.3

## Áudio — 0.8.4

A versão 0.8.4 liga as quatro etapas aos [perfis sonoros](SOUND_PROFILES.md). Pular interrompe as fontes da sequência e restaura o ganho musical.

A direção B combina a arena do duelo com uma sequência temporária de revelação nas artes oficiais. Na velocidade 1×, os perfis variam de 3,56 a 3,66 segundos.

| Etapa | Intervalo de referência | Apresentação |
| --- | --- | --- |
| Ativação | 0,00–0,72 s | Duas cópias públicas e as cores de facção avançam para o centro |
| Fratura | 0,72–1,62 s | Dissolução, círculos, fratura e partículas de perfil |
| Revelação | 1,62–2,88 s | Arte inteira, moldura, nome, facções, ATQ e RES confirmados |
| Materialização | 2,88–3,60 s | Cópia alinhada à zona real e pulso final |

A confirmação, o custo, a movimentação a Ruínas, as habilidades e a resolução continuam no motor. Pular remove apenas a apresentação. A direção é exclusivamente visual.

## Arquivos da entrega

- Criados `src/visual/cinematics.ts`, `src/components/battlefield/ConvergenceCinematic.tsx`, `src/components/battlefield/convergenceCinematic.css`, `tests/cinematics.test.ts` e os quatro documentos cinematográficos.
- Atualizados o diário em `src/engine/events.ts`, o emissor em `src/engine/convergence/convergence.ts`, `DuelAnimations.tsx`, `duelAnimation.ts`, `App.tsx`, as configurações de apresentação e os arquivos de versão.
- Validação em `scripts/convergence-fixture.tsx`, `scripts/verify-cards.mjs` e `tests/visual-identity.test.tsx`. Documentação anterior revisada no README, GDD, arquitetura, contexto, Convergência, animações e configurações visuais.

## Capturas no Chrome

- Etapas em 1920×1080: [ativação](screenshots/cinematografica-materiais-1920x1080.png), [fratura](screenshots/cinematografica-fratura-1920x1080.png), [revelação](screenshots/cinematografica-alpha-026-1920x1080.png) e [materialização](screenshots/cinematografica-materializacao-1920x1080.png).
- Perfis: [Morvath](screenshots/cinematografica-alpha-026-1920x1080.png), [Vaeltron](screenshots/cinematografica-alpha-027-1600x900.png), [Aelgor](screenshots/cinematografica-alpha-028-1366x768.png), [Sylzhar](screenshots/cinematografica-alpha-029-1280x720.png), [Nhartron](screenshots/cinematografica-alpha-030-1920x1080.png), [Azrael](screenshots/cinematografica-alpha-031-1600x900.png), [Vhorzeth](screenshots/cinematografica-alpha-032-1366x768.png), [Elytron](screenshots/cinematografica-alpha-033-1280x720.png), [Nexzhar](screenshots/cinematografica-alpha-034-1920x1080.png) e [Aethyra](screenshots/cinematografica-alpha-035-1600x900.png).
- Alternativas: [modo reduzido](screenshots/cinematografica-reduzida-1366x768.png) e [fallback de imagem](screenshots/cinematografica-fallback-1366x768.png).

## Verificações do projeto

A inspeção local registrou 248 testes na versão 0.8.2, um a mais que os 247 de referência da especificação. A 0.8.3 preservou os 248 e acrescentou 12 casos, totalizando 260. Typecheck, lint e build passaram. O SHA-256 dos 50 originais coincidiu com o manifesto antes e depois das alterações. A pasta continua sem repositório Git. A execução integral de npm run test:visual passou no Chrome, cobrindo duelo, Fusão e cinematográficas, Deck Builder, identidade e animações convencionais. A matriz inclui campo cheio, oito cartas, destinos diferentes, modos, botão e Escape, duas Fusões na mesma fase, fallback de arte, reinício, saída, redimensionamento e perda de visibilidade simulada.

## Medição no Chrome

Windows NT 10.0.26300, Chrome 159 headless com GPU desativada, 1366×768, 1×, intensidade média, Morvath. A amostra de quadros durou 5,216 s. Foram 313 intervalos, cerca de 60 FPS equivalentes. O p50 foi 16,7 ms e o p95, 16,8 ms. Entre a primeira observação da sequência já visível e sua remoção transcorreram 3,584 s. O pico observado foi de 15 elementos de efeito e o heap JavaScript reportado, 60,8 MB. Duas Fusões sucessivas na mesma fase concluíram com a camada removida. Heap instantâneo e FPS da sessão headless não medem consumo prolongado em outros ambientes.

## Limites de validação

A matriz automatizada distribui os dez perfis entre quatro resoluções. Foco e Escape foram exercitados no Chrome. A avaliação de conforto visual e ritmo durante partidas longas pertence ao Playtest 014. O benchmark de navegador headless descreve o cenário observado e não representa desempenho sustentado com GPU.

## Playtest 014

1. Faça as dez Fusões. Confira nome, proporção, cores de facção, atributos e identidade de cada perfil.
2. Confira os quatro estágios e a zona final em cada lado do campo. Inclua campo cheio e mão de oito.
3. Pule em cada etapa com botão e Escape. Compare custos, Ruínas, histórico e invocação com a sequência completa.
4. Faça duas Fusões válidas na mesma fase. Confira a ordem da fila e os indicadores de recursos.
5. Alterne completo, reduzido e desativado. Recarregue e valide velocidade, intensidade, partículas e movimento reduzido do sistema.
6. Durante uma sequência, redimensione, mude de aba, reinicie e saia da partida. Confira foco, controles e ausência de elementos temporários.
7. Repita em 1920×1080, 1600×900, 1366×768 e 1280×720. Registre efeito no ritmo, conforto visual e legibilidade.
