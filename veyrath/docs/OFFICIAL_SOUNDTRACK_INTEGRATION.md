# Core Engine 0.8.4a — Integração oficial da trilha

**Playtest 016 pendente de avaliação pelo proprietário.** A versão incorpora as seis músicas da [OST](OST_VOL_1.md) no mixer compartilhado.

## 1. Referência inicial

A versão 0.8.4 passou nos 292 testes de 17 arquivos. O proprietário informou 81 de 81 no Playtest 015. A pasta estava sem Git. A inspeção cobriu a raiz React, controlador, eventos, mixer, player, registro, sessão, configurações, animações, cinematográficas, testes e guias. O registro anterior buscava mídia em outra pasta. A seleção do tema de batalha ocorria somente na primeira fase de combate. Antes das edições, os 50 hashes visuais conferiram e os seis MP3 receberam um manifesto SHA-256.

## 2. Arquivos musicais

A [auditoria](SOUNDTRACK_AUDIO_AUDIT.md) contém durações, tamanhos, taxa, canais, picos, RMS, LUFS, silêncio de borda e hashes. O [álbum](OST_VOL_1.md) associa títulos aos arquivos.

## 3. Integração

O Vite publica URLs locais. O primeiro gesto válido libera o áudio. Durante a navegação pelo menu, o Chrome requisitou apenas o respectivo tema. A mídia usa o cache do navegador e as preferências ficam separadas dos decks. Toda a integração ocorre na apresentação.

## 4. Controlador

Um contexto recebe música e efeitos. O player pausa, restaura a posição e libera nós, temporizadores e leituras obsoletas. O jogador pode reativar áudio bloqueado. Erro de rede, arquivo ausente ou falha de decodificação permitem continuar em silêncio.

## 5. Contextos

O menu conserva o cursor nas configurações, créditos, catálogo, inspeção e edição de decks. A preparação acompanha a seleção de decks. O combate começa ao entrar na arena. Fases, turnos e painéis preservam a posição musical. A preferência manual persiste. O modo automático alterna os dois temas entre partidas da sessão.

## 6. Repetição

As quatro faixas contínuas usam sobreposição de duas leituras na cauda e loop nativo de reserva. As janelas seguem a [análise das entradas e finais](MUSIC_LOOP_SYSTEM.md).

## 7. Transições

A entrada leva 1 s, a saída 800 ms e a troca normal 1,2 s. Uma rodada sob carga excedeu o prazo de 1,6 s da mídia de destino. A correção aplica a saída gradual ao tema anterior também nesse caso. Uma demora maior que a saída pode produzir intervalo silencioso.

## 8. Mixagem

A [mixagem](MUSIC_MIXING.md) usa ganhos provisórios por faixa baseados no loudness integrado. O perfil individual, Música, Geral e atenuação cinematográfica operam independentemente. Os efeitos continuam nos seus canais originais.

## 9. Convergência

A sonda mediu redução de 6 dB e recuperação da unidade com o cursor em avanço. A matriz cobriu modos completo, reduzido e desligado, 0,5×, 1×, 1,5× e 2×, Escape, botão de pulo, reinício e duas Fusões seguidas. A página de ensaio usa a apresentação real com posições de teste.

## 10. Resultado

O empate e o duelo em tela compartilhada têm efeito neutro. Vitória e derrota dependem de perspectiva individual explícita. No controlador isolado cada MP3 de resultado produziu sinal, terminou uma vez e liberou o fluxo. A interface compartilhada mantém a política neutra inclusive com vencedor.

## 11. Créditos

O painel mostra os seis títulos e a direção musical informada pelo proprietário. Autoria, ferramenta e direitos comerciais aguardam confirmação documental.

## 12. Arquivos da entrega

- Alterados — `src/audio/music.ts`, `src/audio/controller.ts`, `src/audio/registry.ts`, `src/audio/settings.ts`, `src/audio/AudioRoot.tsx`, `src/App.tsx`, `src/GameShell.tsx`, `src/version.ts`, `src/components/visual/AudioOptions.tsx`, `src/components/visual/VisualSettings.tsx`, `src/components/visual/audioOptions.css`, `package.json`, `package-lock.json`, `scripts/verify-cards.mjs`, `scripts/convergence-fixture.tsx`, `tests/visual-identity.test.tsx`.
- Criados — `scripts/official-music-manifest.json`, `scripts/audit-soundtrack.mjs`, `scripts/measure-soundtrack.mjs`, `scripts/test-soundtrack.mjs`, `tests/soundtrack.test.ts`.
- Documentação — relatório, auditoria, mixagem, loops, volume I, experiência, arquitetura e guia de áudio, README, GDD, arquitetura e contexto com roadmap. As regressões renovaram capturas em `docs/screenshots/`.
- A versão interna do pacote é `0.8.4-alpha.1`. O jogo exibe 0.8.4a.

## 13. Testes automatizados

Os 292 anteriores e os 23 casos novos passaram nos 18 arquivos. Duas expectativas de identidade acompanham a versão. Os testes com mídia simulada verificam escolhas, pausa, falhas, carregamento lento, promessas atrasadas, atenuação, resultados e descarte. Também comparam o estado do duelo em diferentes condições de áudio.

## 14. Build e regressões

Typecheck, lint, Vitest (315/315), build e auditoria aprovados. Execute `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` e `npm run audit:ost`. O build contém seis URLs, com um MP3 por música e bytes idênticos. A regressão visual passou por etapas. Após um timeout de leitura das imagens do menu, identidade e animações passaram na reexecução. A regressão de áudio passou nas quatro resoluções.

## 15. Chrome com MP3 reais

Execute `npm run test:visual`, `npm run test:audio` e `npm run test:ost` após o build. O teste local usa Vite em desenvolvimento e prévia de produção. Mede o sinal pelo Web Audio e observa os eventos da mídia. Cobriu as seis faixas, os quatro loops com busca próxima à cauda, resultados isolados até o fim, navegação, decks, fases, reinícios, retorno ao menu, configurações, mute, troca de preferência em outra aba simulada, cancelamentos, encerramento compartilhado e empate. A página de teste injeta as falhas esperadas. O ensaio sustentado acompanhou as repetições naturais.

| Resolução | Configurações | Créditos |
|---|---|---|
| 1920x1080 | [Mixer](screenshots/ost-mixer-1920x1080.png) | [OST](screenshots/ost-creditos-1920x1080.png) |
| 1600x900 | [Mixer](screenshots/ost-mixer-1600x900.png) | [OST](screenshots/ost-creditos-1600x900.png) |
| 1366x768 | [Mixer](screenshots/ost-mixer-1366x768.png) | [OST](screenshots/ost-creditos-1366x768.png) |
| 1280x720 | [Mixer](screenshots/ost-mixer-1280x720.png) | [OST](screenshots/ost-creditos-1280x720.png) |

## 16. Medições

Chrome headless local com GPU desativada. A latência mede a criação do elemento até o primeiro evento playing. Na matriz do build as faixas iniciaram entre 2 e 4.433 ms. A maior demora ocorreu na primeira entrada de duelo a 1920 × 1080. Nas demais resoluções o máximo foi 258 ms. A carga da máquina e o cache variaram.

| Cenário | Tempo | FPS | p50 / p95 em ms | Heap JS antes → depois, bytes |
|---|---:|---:|---:|---:|
| Menu com música 1280 × 720 | 10,61 s | 59,92 | 16,7 / 16,8 | 8.714.600 → 7.040.985 |
| Menu silenciado 1280 × 720 | 10,60 s | 59,90 | 16,7 / 16,8 | 7.127.393 → 7.269.313 |
| Sessão contínua 1366 × 768 | 608,33 s | 60,00 | 16,7 / 16,7 | 2.458.939 → 4.394.072 |

A sessão de `npm run bench:ost` cobriu menu, preparação, três inícios de partida e os dois temas de batalha. Foram 36.499 quadros, um contexto, 14 entradas em reprodução, pico de dois fluxos musicais e um ao terminar, com zero erros registrados. A leitura mais lenta dessa sessão levou 798 ms. A execução prolongada e a matriz precederam o ajuste da saída lenta. A verificação curta repetiu os loops, a recuperação de falhas e as cinematográficas depois do ajuste.

As amostras curtas usaram as configurações abertas no menu. Silenciar preserva um fluxo pausado. O reinício e o retorno ao menu estabilizaram com um tema. O ensaio de efeitos a 1366 × 768 mediu pico de três vozes, 26 inícios, 26 términos e zero pendências ao final. O heap varia com a coleta de lixo e exclui parte dos recursos nativos. O desempenho em GPU física requer medição no dispositivo.

## 17. Integridade

Os 56 originais conferem com os manifestos SHA-256. São 35 artes de cartas, seis molduras, nove arquivos de identidade visual e seis músicas. Os ícones reduzidos do build seguem o processo de produção existente.

## 18. Pendências

A continuidade musical, a mixagem percebida e a aprovação de eventuais edições artísticas dependem do proprietário. A distribuição comercial aguarda documentação de direitos. A retomada do navegador pode exigir novo gesto.

## 19. Playtest 016

- [ ] Conferir os seis títulos e a direção nos créditos em quatro resoluções.
- [ ] Ativar por clique e teclado, navegar pelo menu e abrir o inspetor e o editor.
- [ ] Ouvir duas voltas naturais de cada tema contínuo. Registrar pausas, estalos ou desencontros rítmicos.
- [ ] Passar pela seleção e iniciar duelos consecutivos nos modos manual e automático.
- [ ] Conferir compras, descarte obrigatório, alvos, histórico, fases e troca de turno.
- [ ] Comparar as seis faixas com fones e caixas, ouvindo também interface, ataques e Dano de Retorno.
- [ ] Testar os cinco volumes, silêncio, restauração, recarga e retomada da aba.
- [ ] Realizar Fusões seguidas nas quatro velocidades e três modos. Pular pelo botão e por Escape. Conferir a recuperação do volume.
- [ ] Verificar vitória local e empate neutros. Avaliar os temas individuais em ensaio com perspectiva definida.
- [ ] Reiniciar durante transição e voltar ao menu. Conferir ausência de música residual.
- [ ] Jogar uma sessão longa e registrar conforto, fadiga, desempenho, navegador, dispositivo e decisão do proprietário.
