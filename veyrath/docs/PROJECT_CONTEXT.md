# Contexto do projeto — Core Engine 0.8.5e

## Trilha, efeitos e roadmap

A versão 0.8.5a aquece seis efeitos frequentes sem bloquear a interface nem carregar toda a biblioteca. Os loops de menu, preparação e batalha usam sobreposição com fallback nativo; vitória e derrota continuam sem loop. Os 60 WAV, seis MP3 e 116 assets originais permanecem preservados.

A versão 0.8.5b compartilha os listeners globais da prévia de cartas e os ativa somente enquanto há interação. A fila visual permanece limitada; timers, frames, animações Web e listeners de batalha/cinemática são limpos no encerramento. Baseline informada: Playtest 018 com 20/20 e 67/67 testes focados de áudio. Não houve benchmark de navegador nesta etapa.

A versão 0.8.5c melhora a legibilidade dos controles de zona no campo de batalha. Menu, catálogo, configurações, Deck Builder, batalha e Card Inspector foram verificados nos tamanhos 1920×1080, 1600×900, 1366×768 e 1280×720, sem sobreposições ou overflow horizontal.

A versão 0.8.5d implementa Proteção Celestial (Seraphys, 200) e Barreira Celestial (Elytron, 300) contra dano de ataques inimigos a outras criaturas aliadas, com limites por instância/turno global e aplicação após armadilhas/afinidade e antes dos escudos. Morvath, Sylzhar e Azrael mantêm o comportamento e agora documentam eliminações por Dano de Retorno; habilidades de combate permanecem suprimidas em destruição mútua. As cinco artes atualizadas pelo usuário estão registradas no manifesto de integridade. Nharvok, Nyxara, Sobrecarga Neural, Sylzhar e Nhartron seguem em monitoramento de balanceamento, sem ajuste de cartas nesta etapa.

## Estabilização para 0.8.5e — encerramento

A suíte completa inicial registrou 339/342. As correções atualizaram as expectativas de versão e somente os hashes das cinco artes autorizadas, mantendo a verificação dos demais assets. Os testes focados passaram 12/12; após as correções, a suíte completa passou 342/342 em 18 arquivos. Typecheck, lint, build de produção e `git diff --check` também passaram. Os metadados estão alinhados em 0.8.5e.

Na validação integrada em navegador (1260×588, DPR 1), foram verificados seleção de decks, combate, magia, armadilhas, Ressonância, descarte obrigatório, catálogo, Card Inspector e persistência de decks/configurações. Nesta etapa, Aelgor foi fundido com Seraphys e Sylvara; a cinematográfica completa terminou e uma vitória real exibiu a tela de resultado. O retorno ao menu após o resultado não pôde ser validado: o diálogo oferece apenas “Jogar novamente” e bloqueia o botão “Menu” ao fundo; Escape também não o fecha. Não houve alteração de produção fora do escopo. O monitoramento de console não foi repetido nesta etapa.

O hotfix 0.8.5e acrescenta “Voltar ao menu” à tela de resultado, reutilizando a saída do duelo para cancelar animações pendentes, limpar seleções e desmontar a sessão sem afetar decks ou configurações; comandos também são ignorados após o resultado. “Jogar novamente” permanece disponível. A navegação real foi verificada no navegador: resultado de vitória → menu → novo duelo, com decks e intensidade visual persistidos e sem erros de console. A suíte atual passou 345/345; typecheck, lint, build e `git diff --check` passaram. Versão e assets não foram alterados.

Medições de 2 s via `requestAnimationFrame`: combate, 288 quadros, média 6,94 ms e p95 7 ms; modal de Convergência, 289 quadros, média 6,94 ms e p95 7 ms. Heap observado: 19,75 MB no início, 20,41 MB após o primeiro retorno ao menu, 20,91 MB no segundo duelo e 19,51 MB após o segundo retorno e recarga. São amostras curtas, sem controle de GC, não evidência de ausência de vazamento.

Para a futura IA, `execute(GameState, Command): Result` é a entrada do motor, com comandos discriminados e validações nos handlers. Não há enumerador de ações legais; `GameState` contém também mãos, decks e suportes ocultos, sem projeção pública própria. `GameShell`/`App` chama o motor, que não depende de React e publica eventos tipados. Uma IA deve receber uma observação filtrada e obedecer às mesmas validações.

Veyrath é o TCG digital em React, TypeScript e Vite descrito em GDD.md. A versão 0.8.5e mantém duelos locais com 25 cartas Alpha 001 e dez híbridos Alpha 002 na arena Santuário da Grande Fratura, com animações opcionais e Dano de Retorno formalizado.

Core 0.1 e 0.2 continuam funcionando: descarte obrigatório, compras retomáveis, efeitos das magias, armadilhas ocultas, ordem determinística e dimensão compartilhada. O catálogo de habilidades contém gatilhos, passivas, efeitos manuais, alvos, limites de ativação, modificadores e as primitivas de Ressonância específica. Não há alteração nos atributos das criaturas.

Consulte RULES.md para decisões experimentais, CARDS.md para catálogo e roteiro manual, ARCHITECTURE.md para pontos de extensão.

Comandos: npm install, npm run dev, npm test, npm run typecheck, npm run lint e npm run build.

A afinidade entre facções, a geração universal de Ressonância e a infraestrutura de Tributos estão implementadas. Continuam pendentes Despertar, Transcendência, IA, identidade audiovisual definitiva, multiplayer, monetização e banco de dados externo. A Fusão está implementada na fase de Convergência; Despertar e Transcendência permanecem reservados.

A versão 0.3.1 é visual e informativa. As 25 cartas utilizam componentes reutilizáveis, ilustrações originais provisórias de cinco facções, molduras, verso neutro, indicadores de estado e inspeção ampliada por botão direito ou lupa. O motor continua com as regras da versão 0.3.0. Consulte CARD_DESIGN.md para arquitetura visual, inclusão de ilustrações originais individuais e capturas.

A versão 0.3.2 integra as 25 artes oficiais e registra as cinco molduras em src/art, preservando o motor. Consulte CARD_ART_AUDIT.md para o mapeamento e divergências. O inspetor mostra regras e atributos reais da engine.


A versão 0.3.3 redistribui a altura do duelo para a mão e dimensiona as cartas pelo número visível e pela largura disponível. A prévia ampliada por mouse é independente do inspetor e não envia comandos. Motor, catálogo e artes oficiais permanecem preservados.

## Arena Santuário — 0.8.1

A nova apresentação responsiva mantém o estado e as regras da engine: campos, dimensão compartilhada, indicadores de Núcleo/Essência/Ressonância, fases e histórico. Zonas ocultas preservam privacidade; configurações de intensidade, animação e movimento reduzido também se aplicam ao duelo. Consulte [redesign](BATTLEFIELD_REDESIGN.md), [layout](ARENA_LAYOUT.md) e [interface](BATTLEFIELD_UI.md).

## Afinidades naturais — 0.4.0

Primordial → Tecnológica → Arcana → Abissal → Celestial → Primordial. Ataques entre criaturas com vantagem recebem +15% sobre o ATQ atual, arredondado ao inteiro mais próximo, antes das reduções e escudos. Sem penalidade na vulnerabilidade; ataques diretos e efeitos independentes não recebem bônus. Consulte [Faction Affinity](FACTION_AFFINITY.md) para regras, arquitetura, exemplos e Playtest 005.

## Tributos e Ressonância — 0.5.0

Ressonância individual de 0 a 10, acumulada entre turnos. Cada jogador recebe +1 por destruição inimiga pelo ataque, sacrifício voluntário autorizado, magia resolvida e armadilha resolvida, uma vez por categoria por turno global. Habilidades específicas mantêm seus próprios limites. Tributos utilizam criaturas elegíveis em ações autorizadas e enviam-nas às Ruínas. Consulte [Ressonância](RESONANCE_SYSTEM.md) e [Tributos](TRIBUTE_SYSTEM.md).

## Fusão Dimensional — 0.6.0

O catálogo possui 35 cartas únicas, com 25 Alpha 001 e dez híbridos Alpha 002. O Deck de Convergência local começa com os dez híbridos; pode ter de zero a dez, uma cópia por definição. Na fase de Convergência própria, pague 3 Essências e 2 Ressonâncias e utilize duas criaturas convencionais aliadas de facções exigidas e custo original ≥ 3. Os materiais vão às Ruínas como materiais, liberando posições. O híbrido entra com RES completa e sem modificadores herdados. Consulte [Convergência](CONVERGENCE_SYSTEM.md) e [Alpha 002](ALPHA_002.md).

## Artes Alpha 002 — 0.6.1

As dez artes oficiais completas da Convergência estão registradas por ID em src/art/Convergence. A coleção de cartas possui 35 artes completas e seis molduras. O total original atual é 50 assets, com nove assets de menu e arena. Consulte [integração de artes híbridas](HYBRID_CARD_ART_INTEGRATION.md) e [auditoria visual](OFFICIAL_ART_AUDIT.md).

## Deck Builder — 0.7.0

Menu, Meus Decks, editor de catálogo, filtros, estatísticas, persistência local, JSON e seleção dos dois jogadores. Deck principal de exatamente 20 cartas para duelo (até três cópias), Convergência de zero a dez (uma cópia). Rascunhos podem ser salvos. Consulte [Deck Builder](DECK_BUILDER.md), [formato Alpha](DECK_FORMAT_ALPHA.md) e [persistência](DECK_STORAGE.md).

## Trilha oficial e roadmap — 0.8.4a

As seis músicas oficiais usam o mixer existente. A seleção de decks recebe o tema de preparação. Cada duelo mantém o tema escolhido entre turnos. O próximo passo do roadmap é o Playtest 016 para avaliar as emendas, a mixagem e os créditos. Consulte a [integração da trilha](OFFICIAL_SOUNDTRACK_INTEGRATION.md).

## Cinematográficas de Convergência — 0.8.3

A Fusão confirmada ganha uma apresentação opcional nas quatro etapas da direção híbrida, com perfis das dez criaturas. O [relatório da versão e Playtest 014](CONVERGENCE_CINEMATICS.md) documenta os modos e a validação.

## Animações de duelo — 0.8.2

O motor publica eventos tipados para a apresentação e resolve o Dano de Retorno no mesmo combate. A fila visual, os controles de movimento e o roteiro do Playtest 013 estão em [Animações de cartas](CARD_ANIMATION_SYSTEM.md) e [Arquitetura das animações](ANIMATION_ARCHITECTURE.md). A cinematográfica de Convergência integra o roadmap a partir da 0.8.3.

## Santuário da Grande Fratura — 0.8.1a

Menu e arena com backgrounds oficiais, logotipo, ícones de interface, fallbacks e preferências visuais compartilhadas. A arte da arena fica restrita ao campo e não encobre mão, histórico ou controles. Consulte [integração](OFFICIAL_ART_INTEGRATION.md), [auditoria](OFFICIAL_ART_AUDIT.md), [ícones](ICON_SYSTEM.md), [redesign](BATTLEFIELD_REDESIGN.md), [layout](ARENA_LAYOUT.md), [interface](BATTLEFIELD_UI.md), [identidade visual](VISUAL_IDENTITY.md) e [configurações](VISUAL_SETTINGS.md).
