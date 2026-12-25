# Veyrath 0.8.4b — Efeitos sonoros oficiais

**Situação** · Integração entregue para escuta do proprietário no [Playtest 017](PLAYTEST_017.md).

## 1. Base e implementação

A versão anterior 0.8.4a executou 315 testes em 18 arquivos. A referência do Playtest 016 veio do proprietário com 54 de 54 aprovações. Typecheck, lint, build e auditoria da OST passaram antes das edições. A raiz Git está na pasta acima do projeto. A verificação de referência local usou o commit 0b41fea. Revisei o registro, controles, efeitos sintetizados, armazenamento, mixer, animações e plano de Convergência.

A entrega conecta os WAV ao mesmo controlador e ao AudioContext da OST. As regras de jogo conservam suas fórmulas. Os eventos públicos ganharam campos opcionais que distinguem três causas antes ambíguas. O feedback sonoro usa a mesma fila visual do duelo.

## 2. Arquivos criados e alterados

**Criados** · scripts/official-sfx-manifest.json, scripts/audit-sfx.mjs, scripts/test-sfx.mjs e os documentos de integração, auditoria, registro, mapa de eventos, mixagem, desempenho, propriedade intelectual, inventário, licença dos efeitos, avisos, pesquisa de marca e Playtest 017.

**Alterados** · src/audio/{registry,controller,events,mixer}.ts, src/audio/AudioRoot.tsx, src/App.tsx, src/components/ConvergenceDialog.tsx, src/components/battlefield/ConvergenceCinematic.tsx, src/engine/events.ts, src/engine/combat/combat.ts, src/engine/effects/{abilities,creatures}.ts, src/version.ts, package.json, package-lock.json, tests/{audio.test.ts,visual-identity.test.tsx}, scripts/{verify-cards.mjs,audio-browser.mjs,measure-soundtrack.mjs}, README, GDD, arquitetura, contexto, experiência, arquitetura de áudio, mixer, perfis e guia de arquivos sonoros. As regressões renovam capturas em docs/screenshots.

## 3–5. Inventário e desvios

O [registro](SOUND_EFFECTS_REGISTRY.md) cobre oito arquivos de interface, 14 de combate, oito de habilidades, quatro de recursos, dez de facções, 14 de Convergência e dois de resultado. Os arquivos das cinco facções ficam em subpastas com a grafia do catálogo. Os nomes e caminhos oficiais constam no inventário. Todos os 60 caminhos foram resolvidos, inclusive nomes acentuados. A auditoria encontrou 60 conteúdos distintos. O maior arquivo de destruição tem 3,704 s e excedia o limite anterior de 3 s. O leitor agora admite até 4 s.

## 6–7. Auditoria e integridade

Os arquivos são WAV PCM estéreo a 44.100 Hz e 24 bits, com duração entre 0,230 e 3,704 segundos. A [auditoria individual](SOUND_EFFECTS_AUDIO_AUDIT.md) informa duração, canais, tamanho, amplitude, RMS, bordas, saturação e hash por arquivo. A comparação dos 116 originais abrange 35 cartas, seis molduras, dois cenários, um logotipo, seis ícones, seis MP3 e 60 WAV. O build preservou os bytes dos WAV e da OST. O manifesto imutável foi coletado antes da primeira alteração na apresentação.

## 8. Gatilhos

O [mapa de eventos](SOUND_EFFECTS_EVENT_MAPPING.md) descreve as ações, cinco facções, dez criaturas e os marcadores visuais. As etapas usam quatro arquivos compartilhados e uma assinatura na revelação. O modo reduzido omite duas camadas. Escape, botão de pulo e saída encerram as leituras e restauram o ganho. A mesa compartilhada recebe dois sinais neutros e conserva a política de encerramento da OST.

## 9. Recursos e ciclo de vida

O registro local resolve URLs de build na compilação. Após um gesto confiável, quatro efeitos comuns entram no cache. Abrir o seletor de Convergência antecipa as quatro etapas e escolher a receita antecipa a respectiva assinatura. Outras leituras seguem a ação. Uma promessa por URL compartilha o download e a decodificação. Há até 24 entradas oficiais, seis requisições em andamento e 24 alternativas locais. O cache descarta um item antigo ao atingir a capacidade. A saída cancela a agenda obsoleta. O descarte do contexto também aborta a rede.

## 10. Ganhos e prioridades

A [tabela de mixagem](SOUND_EFFECTS_MIXING.md) mostra os critérios de ganho. O compressor e a atenuação já existentes continuam ativos. O motor limita a dez vozes os efeitos e reserva as maiores prioridades a resultados, golpes relevantes e cinematográficas. As escolhas persistidas mantêm o esquema anterior. Os controles conservam os valores salvos.

## 11. Recuperação

Em cache frio há uma janela de até 85 ms para o arquivo por disparo. Atraso, URL ausente, lotação das leituras, resposta de erro ou decodificação inválida podem selecionar o transiente de reserva. A resolução tardia só aquece o cache. Uma geração, um escopo e o token da etapa impedem reproduções atrasadas. O controlador descarta eventos que passam 150 ms do instante. O usuário pode reativar o áudio para tentar novamente.

### Materiais técnicos e auditoria jurídica

O catálogo e a versão são rastreáveis pelos manifestos, pelo inventário de mídia e pela documentação técnica. O hash identifica o arquivo entregue. As referências de marca e as condições dos provedores constam na seção 16. A equipe pode conferir as alterações de apresentação por `git diff -- src/engine`.

## 12–15. Resultados

A suíte passou com 324 verificações em 18 arquivos. Os 315 casos existentes foram mantidos, inclusive os cenários parametrizados de fase e velocidade. As expectativas de versão e de camadas por etapa acompanham as mudanças da 0.8.4b. Os nove casos adicionais cobrem inventário, resolução, identidade, sinais, cancelamento, falhas, capacidade, privacidade e resultado. A versão pública usa Core Engine 0.8.4b e a versão interna é 0.8.4-beta.1.

Reprodução local pelo proprietário, com o Chrome já instalado, a partir da raiz do projeto.

```text
npm run typecheck
npm run lint
npm test
npm run build
npm run audit:sfx
npm run audit:ost
npm run test:audio
npm run test:sfx
npm run test:ost
npm run test:visual
npm run bench:sfx
```

**Regressões.** As quatro resoluções passaram em npm run test:audio, npm run test:visual, npm run test:ost e npm run test:sfx. Foram executadas todas as etapas visuais, incluindo arena, coleção, identidades, editor, animações de ataque e Convergência. O roteiro de renderização agora espera a montagem em uma máquina ocupada e aciona Pular antes da captura do campo. Isso resolve uma corrida observada quando a captura terminava depois da cinematográfica. A verificação da OST registrou um timeout de sobreposição na primeira passagem sob carga. A repetição integral confirmou o mesmo fluxo no menu, passagem contínua entre fases, seis MP3, quatro loops, recuperação e restauração do ducking.

**SFX.** A sessão inicial mostrou efeitos locais de reserva na primeira Convergência com cache frio. O diálogo agora antecipa as etapas comuns e a escolha da carta prioriza a assinatura. A matriz com os arquivos preparados verificou as fontes oficiais junto aos marcadores reais, inclusive a camada dupla da revelação. O deck de teste e a telemetria ficam nos scripts locais. A checagem exaustiva também exercita as URLs de produção, a decodificação a partir do diretório com acentos e o encerramento neutro. Um ensaio de transporte simulou 404, corpo WAV malformado e restauração da entrega. Confirmou um acionamento provisório por disparo malsucedido e a retomada do original após nova tentativa.

O Chrome real exercitou 1920×1080, 1600×900, 1366×768 e 1280×720. A sonda diferenciou buffer oficial de fallback e conferiu as cinco fontes nas quatro etapas. O teste usa estado de campo preparado, cenários reais de interface, HTTP 404 e bytes inválidos injetados. Os dublês do Vitest cobrem também erro de rede, limite de vozes e descarte. O [relatório de desempenho](SOUND_EFFECTS_PERFORMANCE.md) distingue as amostras.

### Confirmação dos 60 eventos de reprodução

Uma leitura com cache HTTP preparado passou pelos 60 IDs, um por vez, em um controlador real. A sonda comparou a identidade de cada AudioBuffer no instante de início com a URL correspondente. Os 60 caminhos conferiram. A limpeza final deixou zero vozes no controlador. Esse ensaio isola o registro e a cadeia de reprodução. Ele complementa os ensaios feitos por cliques, eventos de duelo e estados construídos.

### Pontos para reproduzir a versão

| Evidência | Caminho |
|---|---|
| Antes e depois, SHA-256 e PCM | [Manifesto](../scripts/official-sfx-manifest.json) |
| Marcadores, facções e cartas | [Gatilhos](SOUND_EFFECTS_EVENT_MAPPING.md) |
| Ganho, metadados e caminho de reserva | [Registro](SOUND_EFFECTS_REGISTRY.md) |
| Duração, picos, RMS e bordas | [Tabela de medições](SOUND_EFFECTS_AUDIO_AUDIT.md) |
| Ganhos e vozes | [Mixagem](SOUND_EFFECTS_MIXING.md) |
| Bench e critérios de leitura | [Métricas](SOUND_EFFECTS_PERFORMANCE.md) |
| Verificações manuais | [Playtest 017](PLAYTEST_017.md) |

### Sessão de dez minutos

A rodada final de 608,018 s executou 59 sequências de Fusão e ataque, com alterações de configuração e três voltas ao menu em seguida. Foram 1.117 disparos, pico de seis vozes de efeitos, um AudioContext e zero vozes de efeitos ao final. Quatro sinais usaram a reserva durante a carga inicial. Os 21 arquivos distintos requisitados foram decodificados apenas uma vez cada durante o duelo. O p95 entre quadros foi 16,7 ms. O canal musical voltou à unidade após as cinematográficas. No Chrome automatizado, a troca para a página vazia abortou leituras em andamento durante a saída. A checagem de retorno ao menu terminou com as fontes de efeitos liberadas.

## 16. Procedência

[Propriedade intelectual](INTELLECTUAL_PROPERTY.md) · [Ativos](ASSET_LICENSES.md) · [Licenças dos 60 efeitos](SOUND_EFFECTS_LICENSE.md) · [Avisos externos](THIRD_PARTY_NOTICES.md) · [Pesquisa de marca](TRADEMARK_RESEARCH.md).

## 17–18. Pendências e Playtest

O proprietário precisa confirmar documentalmente as condições dos modelos usados e avaliar o equilíbrio musical, a identidade das facções, a fadiga e as transições no [Playtest 017](PLAYTEST_017.md). A prioridade de carregamento é local e uma leitura fria pode acionar o transiente procedural. O teste automático confirma a escolha, o sinal e a coincidência de marcadores. A decisão auditiva e a homologação manual pertencem ao proprietário.
