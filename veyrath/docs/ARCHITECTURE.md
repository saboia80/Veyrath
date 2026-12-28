# Arquitetura — Core Engine 0.9.0d.1

- src/types/game.ts — definições, instâncias, estado, alvos, efeitos, modificadores, gatilhos, limites e comandos.
- src/cards/alpha.ts e src/cards/abilities.ts — catálogo declarativo, atributos originais das criaturas, habilidades e baralhos mistos.
- src/engine/index.ts — comandos públicos, cópia das estruturas mutáveis, bloqueios durante escolhas e verificação final de vitória.
- src/engine/rules e validation — limites, fases, resultado de partida e validação de baralhos.
- src/engine/turns — Renovação, Compra, descarte e transições.
- src/engine/combat — validação, invocação e ataque.
- src/cards/alpha002.ts — dez híbridos e habilidades declarativas; catalog combina Alpha 001 e Alpha 002.
- src/engine/convergence — receitas, validação de deck, materiais, recursos, destino e resolução atômica.
- src/cards/factions.ts — consulta de uma ou duas facções e rótulos usados pela engine e UI.
- src/engine/resources/resonance.ts — geração, limites por jogador e categoria, consumo e consulta de saldo.
- src/engine/effects/tribute.ts — validação e movimentação de criaturas para ações autorizadas.
- src/engine/rules/affinity.ts — ciclo tipado de vantagens e cálculo puro configurável de dano.
- src/engine/combat/damage.ts — compara os ATQs atuais, determina ambas as parcelas e estima a perda imediata com os escudos públicos. A execução aplica os danos no estado e a IA observa apenas seus dados filtrados.
- src/engine/combat/preview.ts — cálculo de ataque compartilhado e estimativa baseada em atributos públicos.
- src/engine/effects/creatures.ts — localização, invocação/retorno, ATQ, resistência, escudos, bloqueio, cura, remoção e Núcleo.
- src/engine/effects/resolution.ts — interpretação dos efeitos tipados e fila retomável de magias.
- src/engine/effects/abilities.ts — resolvedor de eventos, candidatos por prioridade e entrada, limites, seleção, habilidades manuais e passivas.
- src/engine/effects/spells.ts — ativação, desconto dimensional e gatilho de anulação.
- src/engine/effects/traps.ts — posicionamento, candidatos, revalidação e consumo.
- src/App.tsx — interface React e coordenação do duelo; mantém comandos, zonas, escolha de alvos, inspeção e estado da partida.
- src/components/battlefield/Battlefield.tsx e battlefield.css — componentes e estilos da arena, indicadores, zonas, fases, histórico e fundo restrito ao campo; recebem estado e preferências sem acoplar apresentação à engine.
- src/visual/artwork.ts e src/components/visual/OfficialArt.tsx — registro tipado de background, marca e ícones de interface; seus fallbacks não dependem do catálogo de cartas.
- tests/engine.test.ts, tests/effects.test.ts e tests/abilities.test.ts — regressões e cenários do motor.

O motor independe de React, DOM e APIs do navegador. createGame aceita aleatoriedade injetável. execute copia estruturas mutáveis antes de executar e retorna a referência original quando a ação é inválida.

## Eventos e efeitos

As definições de habilidades declaram um identificador estável, gatilho, efeitos, alvos e limites. A resolução consulta a definição e interpreta primitivas reutilizáveis.

Invocação, sacrifício, morte em combate, Renovação, Encerramento e primeira magia resolvida emitem eventos distintos. A remoção para o Vazio não emite sacrifício nem destruição. O contexto de morte preserva a criatura removida e seus modificadores para avaliar Legado Sombrio, enquanto a identidade do atacante permite Predador Ancestral e Último Suspiro.

Os candidatos são ordenados pela prioridade do jogador ativo e pela ordem de entrada na tabela. O contador de ordem anteriormente usado para armadilhas agora é compartilhado com as criaturas. Os alvos e o estado de bloqueio são reavaliados na execução. O resolvedor limita a profundidade efetiva da fila a 100 eventos por drenagem. Um excesso retorna erro preservando o estado anterior.

As magias mantêm proprietário, origem, alvo e efeitos restantes durante compras consecutivas. Uma invocação que oferece alvo registra pendingAbility e pausa ações incompatíveis. O comando chooseAbilityTarget valida a escolha ou permite dispensá-la e retoma a fila. Condições de vitória são avaliadas depois das filas e escolhas.

Modificadores distinguem ataque, escudo e bloqueio. Uma duração nula representa efeito persistente. Escudo Neural substitui seu próprio escudo a cada Renovação e bloqueio expirável pode ser purificado. Contadores de ativação são vinculados ao jogador ou à identidade da instância e ao turno global, inclusive após ressurreição.

Seraphys utiliza o resolvedor de redução de dano direto. A regra de seleção de alvo do combate continua exigindo adversário sem criaturas para atacar o Núcleo.


## Card Design & Information System

A camada de apresentação fica em src/components/cards. O modelo cardInformation deriva atributos, descrições e indicadores das definições e consultas existentes do motor. CardFace renderiza as camadas, CardControl separa comandos de inspeção, CardBack oculta a definição da carta e CardInspector exibe os detalhes completos. O mapa opcional de imagens por ID e o fallback de facção residem em src/cards/artwork.ts. Consulte CARD_DESIGN.md.

A partir de 0.3.2, artwork.ts registra URLs Vite por ID e molduras por facção, detecta associações ausentes e duplicadas. CardFace exibe arte completa sem moldura adicional, com fallback para a renderização em camadas e painel de atributos da engine no campo. O registro de arte visual é separado e excluído do glob de cartas.


## Layout 0.3.3

A mão usa a largura do contêiner, a quantidade real de cartas e um limite responsivo por altura de tela. CardHoverPreview é renderizado em portal com posição calculada por hoverPlacement. O componente é informativo, sem interceptação de eventos do mouse. A matriz visual usa estados de apresentação injetados em App somente pelo roteiro de teste.

## Afinidades naturais — 0.4.0

Primordial → Tecnológica → Arcana → Abissal → Celestial → Primordial. A vantagem acrescenta 15% apenas à base ofensiva, que cai para metade no empate. Aplique o bônus uma vez antes do arredondamento, das reduções e dos escudos. [Combate e retorno](RETURN_DAMAGE.md) detalha as três condições. Consulte [Faction Affinity](FACTION_AFFINITY.md) para regras, arquitetura, exemplos e Playtest 005.

## Tributos e Ressonância — 0.5.0

Ressonância individual de 0 a 10, acumulada entre turnos. Cada jogador recebe +1 por destruição inimiga pelo ataque, sacrifício voluntário autorizado, magia resolvida e armadilha resolvida, uma vez por categoria por turno global. Habilidades específicas mantêm seus próprios limites. Tributos utilizam criaturas elegíveis em ações autorizadas e enviam-nas às Ruínas. Consulte [Ressonância](RESONANCE_SYSTEM.md) e [Tributos](TRIBUTE_SYSTEM.md).

## Fusão Dimensional — 0.6.0

O catálogo possui 35 cartas únicas, com 25 Alpha 001 e dez híbridos Alpha 002. O Deck de Convergência local começa com os dez híbridos; pode ter de zero a dez, uma cópia por definição. Na fase de Convergência própria, pague 3 Essências e 2 Ressonâncias e utilize duas criaturas convencionais aliadas de facções exigidas e custo original ≥ 3. Os materiais vão às Ruínas como materiais, liberando posições. O híbrido entra com RES completa e sem modificadores herdados. Consulte [Convergência](CONVERGENCE_SYSTEM.md) e [Alpha 002](ALPHA_002.md).

## Deck Builder — 0.7.0

Menu, Meus Decks, editor de catálogo, filtros, estatísticas, persistência local, JSON e seleção dos dois jogadores. Deck principal de exatamente 20 cartas para duelo (até três cópias), Convergência de zero a dez (uma cópia). Rascunhos podem ser salvos. Consulte [Deck Builder](DECK_BUILDER.md), [formato Alpha](DECK_FORMAT_ALPHA.md) e [persistência](DECK_STORAGE.md).

## Trilha oficial e roadmap — 0.8.4a

As seis músicas oficiais usam o mixer existente. A seleção de decks recebe o tema de preparação. Cada duelo mantém o tema escolhido entre turnos. O próximo passo do roadmap é o Playtest 016 para avaliar as emendas, a mixagem e os créditos. Consulte a [integração da trilha](OFFICIAL_SOUNDTRACK_INTEGRATION.md).

## Cinematográficas de Convergência — 0.8.3

A Fusão confirmada ganha uma apresentação opcional nas quatro etapas da direção híbrida, com perfis das dez criaturas. O [relatório da versão e Playtest 014](CONVERGENCE_CINEMATICS.md) documenta os modos e a validação.

## Animações de duelo — 0.8.2

O motor publica eventos tipados para a apresentação e resolve o Dano de Retorno no mesmo combate. A fila visual, os controles de movimento e o roteiro do Playtest 013 estão em [Animações de cartas](CARD_ANIMATION_SYSTEM.md) e [Arquitetura das animações](ANIMATION_ARCHITECTURE.md). A cinematográfica de Convergência integra o roadmap a partir da 0.8.3.

## Santuário da Grande Fratura — 0.8.1a

Menu e arena usam imagens locais oficiais, com fallback SVG e marca textual. O fundo da arena fica apenas atrás dos campos e da dimensão; mão e histórico permanecem fora dessa camada. Ícones decorativos mantêm texto e acessibilidade. A interface lê o estado existente e encaminha as mesmas ações para a engine. Preferências continuam controlando intensidade, animações e movimento reduzido; a privacidade das zonas permanece inalterada. Consulte [integração de arte](OFFICIAL_ART_INTEGRATION.md), [redesign da arena](BATTLEFIELD_REDESIGN.md), [layout](ARENA_LAYOUT.md), [interface](BATTLEFIELD_UI.md) e [configurações](VISUAL_SETTINGS.md).

## Efeitos de apresentação — 0.8.4b

A versão 0.8.4b integra [60 WAV oficiais](OFFICIAL_SOUND_EFFECTS.md). O [Playtest 017](PLAYTEST_017.md) é o próximo marco de áudio. A referência inclui 315 testes e Playtest 016 com 54 de 54 verificações informadas pelo proprietário.
