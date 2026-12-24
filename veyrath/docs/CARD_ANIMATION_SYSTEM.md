# Animações de cartas — 0.8.2

## Áudio — 0.8.4

O áudio segue os tempos das animações e os eventos confirmados. A [arquitetura de áudio](AUDIO_ARCHITECTURE.md) cobre o modo sem animar.

## Integração cinematográfica

A versão 0.8.3 integra o [sistema cinematográfico](CINEMATIC_ARCHITECTURE.md) à apresentação de Fusões confirmadas.

| Efeito | Duração a 1× |
| --- | --- |
| Compra pelo verso | 320 ms por carta |
| Invocação ou ressurreição | 560 ms |
| Ataque | 520 ms |
| Impacto, escudo e retorno | 470 ms |
| Destruição e demais movimentos ao sair do campo | 440 ms |
| Magias, armadilhas e habilidades | 480 ms |
| Indicadores de recursos e atributos | 560 ms |
| Fase e turno | 420 ms |
| Modo reduzido | 260 ms por efeito |

Cada facção recebe cor, geometria e partículas próprias. A Fusão usa um pulso cristalino reutilizável. Choques simultâneos usam o mesmo atraso para as duas remoções. Sacrifício, Vazio e material de Fusão têm destinos e rótulos próprios. Os indicadores refletem perdas efetivas de RES, Núcleo e escudo, ganhos e gastos de ATQ, RES, Essência e Ressonância. Em dano letal, o número de RES representa o quanto saiu do atributo. Ruptura considera o excedente.

## Arquivos da entrega

| Área | Criados | Atualizados |
| --- | --- | --- |
| Motor | `src/engine/events.ts` | `src/types/game.ts`, `src/engine/index.ts`, `combat/combat.ts`, `effects/abilities.ts`, `effects/creatures.ts`, `effects/resolution.ts`, `effects/spells.ts`, `effects/traps.ts`, `turns/draw.ts`, `turns/turns.ts`, `resources/resonance.ts`, `convergence/convergence.ts` |
| Interface | `src/visual/duelAnimation.ts`, `src/visual/arenaGeometry.ts`, `src/components/battlefield/DuelAnimations.tsx`, `src/components/battlefield/duelAnimations.css` | `src/App.tsx`, `src/components/battlefield/Battlefield.tsx`, `src/visual/settings.ts`, `src/components/visual/VisualSettings.tsx` |
| Validação | `tests/return-damage.test.ts`, `tests/duel-animation.test.ts`, `scripts/animation-fixture.tsx`, capturas `docs/screenshots/animacao-*.png` | `tests/visual-identity.test.tsx`, `scripts/verify-cards.mjs` e capturas de regressão |
| Documentação | `CARD_ANIMATION_SYSTEM.md`, `ANIMATION_ARCHITECTURE.md`, `ANIMATION_SETTINGS.md`, `RETURN_DAMAGE.md` | `README.md`, `docs/GDD.md`, `docs/RULES.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT_CONTEXT.md` |
| Versão | — | `package.json`, `package-lock.json`, `src/version.ts` |

## Validação automatizada

- Baseline 0.8.1a com 226 testes aprovados e 50 originais conferidos por SHA-256. O diretório entregue não contém um repositório Git.
- 247 testes na 0.8.2, incluindo 21 novos. A regressão preservou as expectativas dos testes de combate. Dois testes de interface passaram a esperar a versão 0.8.2.
- Typecheck, lint e build de produção aprovados. O Chrome decodificou 50 imagens do build nas dimensões registradas, incluindo os seis derivados de ícones já utilizados pela versão anterior. Os 50 originais continuam com SHA-256 idêntico ao manifesto.
- Suíte visual com duelo, Fusão, Deck Builder, identidade e animações, em 1920×1080, 1600×900, 1366×768 e 1280×720. Verificou campo com dez criaturas e mão com oito cartas, reinício, saída, ajuste de resolução, recuperação de falha de geometria, movimento reduzido, cancelamento de magia e ausência de efeitos duplicados sob StrictMode.
- Ajustes encontrados na revisão visual: o aviso acessível precisava ficar fora do fluxo do layout, e as cópias decorativas exibiam ATQ/RES junto dos valores reais. O aviso agora é visualmente oculto e os indicadores das cópias são ocultados.
- Amostra em Windows, Chrome headless 159 com GPU desativada, 1366×768, velocidade 0,5×. Um ataque com retorno produziu 61 intervalos em um segundo com p50 e p95 de 16,7 ms, três efeitos no lote e heap JavaScript aproximado de 58,1 MB. Dois reinícios consecutivos confirmaram a limpeza da camada no DOM. A amostra não mede desempenho com GPU nem uso sustentado de memória.
- O catálogo atual não contém armadilha de retorno, e os efeitos de RES disponíveis usam dano e cura. A Fusão usa a animação curta de invocação híbrida. O Playtest 013 do proprietário segue pendente.

### Capturas

| Resolução | Retorno | Destruição mútua | Campo cheio |
| --- | --- | --- | --- |
| 1920×1080 | [Retorno](screenshots/animacao-retorno-1920x1080.png) | [Mútua](screenshots/animacao-mutua-1920x1080.png) | [Campo](screenshots/animacao-campo-cheio-1920x1080.png) |
| 1600×900 | [Retorno](screenshots/animacao-retorno-1600x900.png) | [Mútua](screenshots/animacao-mutua-1600x900.png) | [Campo](screenshots/animacao-campo-cheio-1600x900.png) |
| 1366×768 | [Retorno](screenshots/animacao-retorno-1366x768.png) | [Mútua](screenshots/animacao-mutua-1366x768.png) | [Campo](screenshots/animacao-campo-cheio-1366x768.png) |
| 1280×720 | [Retorno](screenshots/animacao-retorno-1280x720.png) | [Mútua](screenshots/animacao-mutua-1280x720.png) | [Campo](screenshots/animacao-campo-cheio-1280x720.png) |

- [Compra](screenshots/animacao-compra-1366x768.png), [ataque](screenshots/animacao-ataque-1366x768.png), [ataque direto](screenshots/animacao-ataque-direto-1366x768.png), [escudo](screenshots/animacao-escudo-1366x768.png) e [destruição](screenshots/animacao-destruicao-1366x768.png).
- Invocações [Primordial](screenshots/animacao-invocacao-Primordial-1366x768.png), [Abissal](screenshots/animacao-invocacao-Abissal-1366x768.png), [Tecnológica](screenshots/animacao-invocacao-Tecnológica-1366x768.png), [Celestial](screenshots/animacao-invocacao-Celestial-1366x768.png), [Arcana](screenshots/animacao-invocacao-Arcana-1366x768.png) e [híbrida](screenshots/animacao-invocacao-hibrida-1366x768.png).
- [Magia dimensional](screenshots/animacao-magia-dimensional-1366x768.png), [armadilha](screenshots/animacao-armadilha-1366x768.png), [cura](screenshots/animacao-cura-1366x768.png), [ressurreição](screenshots/animacao-ressurreicao-1366x768.png), [fase](screenshots/animacao-fase-1366x768.png) e [movimento reduzido](screenshots/animacao-movimento-reduzido-1366x768.png).

## Playtest 013

1. Execute os casos A a D de [Dano de Retorno](RETURN_DAMAGE.md). Inclua Protocolo de Emergência no golpe e Último Suspiro contra um atacante sobrevivente.
2. Compare retorno letal unilateral com destruição mútua e confira Ruínas, Ressonância, gatilhos e Crônicas.
3. Compre com a mão vazia e com oito cartas. Confirme que a compra com mão cheia conclui após o descarte.
4. Invoque pelas cinco facções e faça Fusão com campo ocupado. Confirme poses finais, seleção de materiais e privacidade.
5. Confira ataque ao Núcleo, escudo, cura, ressurreição, magia, armadilha, anulação e troca de turno.
6. Alterne velocidade, intensidade, indicadores e partículas. Recarregue e confira persistência e restauração.
7. Teste movimento reduzido, teclado, inspeção, troca de aba, redimensionamento e reinício no meio da sequência, nas quatro resoluções.
8. Complete dois duelos consecutivos, confira o resultado final e retorne ao menu. Registre percepção de legibilidade e fluidez.
