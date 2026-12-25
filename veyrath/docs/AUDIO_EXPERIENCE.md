# Experiência sonora — Veyrath 0.8.4b

## Efeitos oficiais

A versão 0.8.4b integra [60 WAV oficiais](OFFICIAL_SOUND_EFFECTS.md). O [Playtest 017](PLAYTEST_017.md) é o próximo marco de áudio. A referência inclui 315 testes e Playtest 016 com 54 de 54 verificações informadas pelo proprietário. O desbloqueio precede a carga sob demanda. Siga o [mapa de eventos](SOUND_EFFECTS_EVENT_MAPPING.md) para repetir os cenários.

Hybrid Cinematic Fantasy. As seis músicas oficiais usam o mixer existente. A seleção de decks recebe o tema de preparação. Cada duelo mantém o tema escolhido entre turnos. O próximo passo do roadmap é o Playtest 016 para avaliar as emendas, a mixagem e os créditos. Consulte a [integração da trilha](OFFICIAL_SOUNDTRACK_INTEGRATION.md).

## Uso no jogo

Abra Configurações → Áudio. Ajuste os volumes e use Testar interface para ouvir um efeito curto. Se a reprodução for bloqueada, use Ativar áudio após interagir com a página. O navegador armazena as escolhas separadamente dos decks e das preferências visuais. Todos os comandos, indicadores, Crônicas e resultados continuam disponíveis no modo silencioso.

Há feedback para seleção, navegação, materiais, alvos, confirmações, cancelamento, falhas, turnos e fases. O duelo anuncia compras, invocações, ataque, impacto, ataque direto, absorção, retorno, destruição simples ou dupla, sacrifício, Vazio, cura, renascimento, magias, armadilhas, anulações, habilidades, atributos e recursos. A compra usa um som único, sem facção, raridade ou identidade. Posicionar uma armadilha produz uma confirmação genérica. A ativação de armadilha exige evento público confirmado.

Em tela compartilhada o efeito final é neutro. Os temas individuais exigem perspectiva explícita. A opção automática alterna os temas entre partidas da sessão. A preferência manual persiste no navegador.

[Arquitetura](AUDIO_ARCHITECTURE.md) · [Mixer](AUDIO_MIXER.md) · [Guia de arquivos](AUDIO_ASSET_GUIDE.md) · [Perfis](SOUND_PROFILES.md) · [OST Vol. 1](OST_VOL_1.md)

## Histórico da 0.8.4

### Auditoria e rastreabilidade

A instalação local 0.8.3 passou em 260 testes distribuídos por 16 arquivos. O Playtest 014 foi informado pelo proprietário como aprovado em 51/51 verificações. A pasta segue sem Git. A auditoria usou o manifesto SHA-256 dos 50 originais antes e depois da implementação. O projeto começou sem áudio oficial disponível.

A documentação da 0.8.2 registra 247 e a da 0.8.3 cita 248 como referência. Retirar da contagem os 12 casos de cinematográficas dos 260 testes locais reproduz 248. Os arquivos de retorno e animação atuais incluem casos parametrizados e duas verificações separadas para ATQ igual, uma com a defensora sobrevivendo e outra com ela destruída. A divisão é uma explicação possível. Não há um snapshot versionado ou relatório individual contemporâneo da 0.8.2 que comprove qual caso mudou. A origem exata permanece indeterminada.

## Arquivos da versão

| Área | Arquivos |
| --- | --- |
| Áudio novo | `src/audio/{settings,registry,events,controller,mixer,music,session}.ts`, `src/audio/AudioRoot.tsx`, `src/assets/audio/` |
| Controles novos | `src/components/visual/AudioOptions.tsx` e `audioOptions.css` |
| Integração | `src/main.tsx`, `src/App.tsx`, `src/visual/arenaGeometry.ts`, `src/components/visual/VisualSettings.tsx`, `src/components/battlefield/{DuelAnimations,ConvergenceCinematic}.tsx` |
| Verificação | `tests/audio.test.ts`, `scripts/audio-browser.mjs`, cenários `animation-fixture.tsx` e `convergence-fixture.tsx`, `scripts/verify-cards.mjs`, expectativa de versão em `tests/visual-identity.test.tsx` |
| Versão e documentação | `src/version.ts`, package.json, package-lock.json, README, GDD, arquitetura, contexto, configurações visuais, animações, cinematográficas e seis documentos de áudio |

## Resultados da versão

260 testes anteriores mais 32 testes de áudio passaram em 17 arquivos. Typecheck, lint e build de produção passaram. O manifesto dos 50 originais foi conferido tanto no início quanto no build. O navegador ainda verificou os 50 arquivos de produção com os seis derivados de ícones preexistentes. O motor de regras não recebeu alterações. A lista de ações, o log de estado, os decks, as cartas e as artes continuam sob as verificações anteriores.

O teste dedicado no Chrome verificou ativação por teclado, ganho medido na saída, silêncio, persistência, restauração, controles de apresentação nas quatro resoluções, entrada no duelo, reinícios consecutivos, pulo, saída durante uma Fusão, falha de criação, nova tentativa e suspensão por visibilidade simulada. Antes do primeiro gesto, a sonda registrou zero contextos. A navegação continuou com o construtor indisponível. Uma falha de inicialização do servidor isolado de teste foi tratada com preparação explícita das dependências de React. Depois um ensaio em StrictMode identificou materialização sonora duplicada na primeira etapa. A correção adia o disparo para a montagem efetiva. A regressão exige uma ativação por facção e os três marcadores restantes por sequência.

### Benchmark da rodada corrigida

Windows, Chrome 159 headless com GPU desativada, 1366×768, 1× e intensidade média. Duas Fusões sucessivas no mesmo duelo por sessão. Os intervalos foram medidos com requestAnimationFrame. Heap é a leitura pontual de JS utilizada pelo navegador.

| Cenário | Janela | Intervalos | p50 / p95 | Heap JS | Contextos | Pico de fontes | Iniciadas / encerradas |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Silêncio persistido | 9.633 ms | 578 | 16,7 / 16,7 ms | 59,1 MB | 0 | 0 | 0 / 0 |
| Efeitos habilitados | 9.582,9 ms | 575 | 16,7 / 16,7 ms | 33,4 MB | 1 | 3 | 26 / 26 |

As amostras correspondem a cerca de 60 quadros por segundo em ambos os modos. Pico absoluto observado pelo analisador após o compressor de 0,234 em escala digital. A última leitura encontrou zero fontes de efeitos ativas e zero camadas pendentes nos dois cenários. A diferença de heap entre recargas não permite inferir economia ou vazamento. O Web Audio foi exercitado no Chrome real. As transições entre temas e loops foram verificadas por dublês de mídia. O equilíbrio percebido, a reprodução sustentada das faixas finais, dispositivos físicos e avaliação de conforto aguardam validação do proprietário.

Na repetição com o CSS final, cada janela durou 9.616,3 ms. Foram 576 intervalos em silêncio e 577 com som, com p50 e p95 de 16,7 ms em ambas. O heap registrado foi 34,7 MB em silêncio e 33,2 MB com efeitos. Pico de três fontes, 26 inícios e 26 términos, zero fontes ou camadas restantes. Os dois lotes produziram a ordem esperada de cinco fontes de etapa cada, incluindo uma por facção na ativação.

A suíte visual e de integração passou para duelo, dez perfis de Fusão, Deck Builder, menu, configurações, animações, privacidade, Dano de Retorno, queda de arte, reinício e navegação. A verificação final usou as quatro resoluções 1920×1080, 1600×900, 1366×768 e 1280×720. O CSS final reserva o botão de pular quando aparece o aviso de bloqueio. O build e o teste de áudio foram repetidos após esse ajuste.

## Capturas

[1920×1080](screenshots/audio-configuracoes-1920x1080.png) · [1600×900](screenshots/audio-configuracoes-1600x900.png) · [1366×768](screenshots/audio-configuracoes-1366x768.png) · [1280×720](screenshots/audio-configuracoes-1280x720.png)

## Playtest 015 do proprietário

1. Abra o menu em uma janela nova. Confirme o silêncio antes do primeiro gesto e avalie o primeiro clique com volume confortável.
2. Acesse Áudio por teclado, experimente o botão de teste e compare Geral, Interface, Combate e Convergência isoladamente. Zere cada canal e confira o silêncio correspondente.
3. Silencie, recarregue, restaure os padrões e confira as configurações anteriores e os decks.
4. Alterne menu, catálogo, Deck Builder, duelo, inspeção e configurações. Avalie repetição de cliques e discrição dos avisos inválidos.
5. Prepare uma armadilha oculta, compre com a mão cheia e anule uma magia e um ataque. Compare os resultados e a privacidade com áudio desligado.
6. Compare impacto direto, retorno com e sem escudo, destruição mútua, cura, sacrifício e ressurgimento. Confira os valores reais nas Crônicas.
7. Invoque as cinco facções e os dez híbridos. Avalie se os perfis são reconhecíveis e se os quatro marcadores acompanham a imagem.
8. Teste as quatro velocidades, movimento reduzido e animações desativadas. Pule por botão e Escape em cada etapa, inclusive em duas Fusões seguidas.
9. Troque de aba, redimensione, reinicie e volte ao menu durante uma sequência. Procure repetições e efeitos tardios.
10. Complete dois duelos, confirme o encerramento neutro e registre conforto, equilíbrio de canais, fadiga, ruídos e preferência de timbres. Repita com fones e alto-falantes.
11. Quando as faixas chegarem, compare os dois temas de combate, loops, mudanças de cena, redução musical e recuperação após pular. Aprove os arquivos e respectivos créditos antes da distribuição.

## Integração da 0.8.4a

O proprietário informou aprovação do Playtest 015 em 81 de 81 verificações. A calibração auditiva da OST aguarda o [Playtest 016](OFFICIAL_SOUNDTRACK_INTEGRATION.md).