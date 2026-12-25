# VEYRATH — Core Engine 0.8.4b

Duelo local experimental de TCG digital com 35 cartas únicas: 25 Alpha 001 e dez híbridos Alpha 002, invocados por Fusão Dimensional.

## Executar

```sh
npm install
npm run dev
```

Abra o endereço informado pelo Vite. No menu inicial, escolha Meus Decks para construir ou Duelo local para selecionar os decks. Na Preparação, clique em criaturas para invocá-las, em magias para ativá-las ou em armadilhas para posicioná-las. Alvos válidos são destacados. Habilidades opcionais de invocação oferecem seleção ou dispensa do efeito.

Nharvok e Zhaevor podem ativar habilidades na Preparação. Selecione a criatura ativa e escolha o alvo. Clique em Ruínas ou Vazio para inspecionar as cartas dessas zonas.

No Combate, selecione uma criatura própria e um alvo adversário. Use Avançar fase ou Encerrar turno. Quando a mão estiver cheia, escolha uma carta anterior para concluir a compra. O histórico exibe habilidades, ativações, anulações e o resultado.

## Verificar

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

Consulte [regras](docs/RULES.md), [cartas e roteiros manuais](docs/CARDS.md), [arquitetura](docs/ARCHITECTURE.md) e [contexto do projeto](docs/PROJECT_CONTEXT.md).


## Cartas colecionáveis e inspeção

Clique com o botão direito ou na lupa em qualquer carta visível para ampliar a ilustração, ler regras e conferir atributos. Escape, clique externo ou o botão Fechar encerram a inspeção. A interface continua jogável durante todo o duelo.

Execute npm run test:visual após npm run build para verificar a interface e gerar capturas. Consulte [design das cartas e assets](docs/CARD_DESIGN.md).

## Artes oficiais

As artes oficiais das cartas e da interface estão integradas. Abra o inspetor para consultar os valores e regras atuais da engine. Consulte [auditoria das cartas](docs/CARD_ART_AUDIT.md), [integração visual](docs/OFFICIAL_ART_INTEGRATION.md) e [auditoria de integridade e hashes](docs/OFFICIAL_ART_AUDIT.md).


## Prévia de cartas

Passe o mouse sobre uma carta visível para ampliar a arte e consultar o efeito atual. O botão direito e a lupa continuam abrindo o inspetor completo. As cartas da mão adaptam o tamanho à quantidade disponível e à resolução.

## Afinidades naturais — 0.4.0

Primordial → Tecnológica → Arcana → Abissal → Celestial → Primordial. Ataques entre criaturas com vantagem recebem +15% sobre o ATQ atual, arredondado ao inteiro mais próximo, antes das reduções e escudos. Sem penalidade na vulnerabilidade; ataques diretos e efeitos independentes não recebem bônus. Consulte [Faction Affinity](docs/FACTION_AFFINITY.md) para regras, arquitetura, exemplos e Playtest 005.

## Tributos e Ressonância — 0.5.0

Ressonância individual de 0 a 10, acumulada entre turnos. Cada jogador recebe +1 por destruição inimiga pelo ataque, sacrifício voluntário autorizado, magia resolvida e armadilha resolvida, uma vez por categoria por turno global. Habilidades específicas mantêm seus próprios limites. Tributos utilizam criaturas elegíveis em ações autorizadas e enviam-nas às Ruínas. Consulte [Ressonância](docs/RESONANCE_SYSTEM.md) e [Tributos](docs/TRIBUTE_SYSTEM.md).

## Fusão Dimensional — 0.6.0

O catálogo possui 35 cartas únicas, com 25 Alpha 001 e dez híbridos Alpha 002. O Deck de Convergência local começa com os dez híbridos; pode ter de zero a dez, uma cópia por definição. Na fase de Convergência própria, pague 3 Essências e 2 Ressonâncias e utilize duas criaturas convencionais aliadas de facções exigidas e custo original ≥ 3. Os materiais vão às Ruínas como materiais, liberando posições. O híbrido entra com RES completa e sem modificadores herdados. Consulte [Convergência](docs/CONVERGENCE_SYSTEM.md) e [Alpha 002](docs/ALPHA_002.md).

## Artes Alpha 002 — 0.6.1

As dez artes oficiais completas da Convergência estão registradas por ID em src/art/Convergence. A coleção de cartas possui 35 artes completas e seis molduras. O inventário geral atual possui 50 assets originais, incluindo nove itens visuais de menu e arena. Consulte [integração de artes híbridas](docs/HYBRID_CARD_ART_INTEGRATION.md) e [auditoria oficial](docs/OFFICIAL_ART_AUDIT.md).

## Deck Builder — 0.7.0

Menu, Meus Decks, editor de catálogo, filtros, estatísticas, persistência local, JSON e seleção dos dois jogadores. Deck principal de exatamente 20 cartas para duelo (até três cópias), Convergência de zero a dez (uma cópia). Rascunhos podem ser salvos. Consulte [Deck Builder](docs/DECK_BUILDER.md), [formato Alpha](docs/DECK_FORMAT_ALPHA.md) e [persistência](docs/DECK_STORAGE.md).

## Trilha oficial e roadmap — 0.8.4a

As seis músicas oficiais usam o mixer existente. A seleção de decks recebe o tema de preparação. Cada duelo mantém o tema escolhido entre turnos. O próximo passo do roadmap é o Playtest 016 para avaliar as emendas, a mixagem e os créditos. Consulte a [integração da trilha](docs/OFFICIAL_SOUNDTRACK_INTEGRATION.md).

## Cinematográficas de Convergência — 0.8.3

A Fusão confirmada ganha uma apresentação opcional nas quatro etapas da direção híbrida, com perfis das dez criaturas. O [relatório da versão e Playtest 014](docs/CONVERGENCE_CINEMATICS.md) documenta os modos e a validação.

## Animações de duelo — 0.8.2

O motor publica eventos tipados para a apresentação e resolve o Dano de Retorno no mesmo combate. A fila visual, os controles de movimento e o roteiro do Playtest 013 estão em [Animações de cartas](docs/CARD_ANIMATION_SYSTEM.md) e [Arquitetura das animações](docs/ANIMATION_ARCHITECTURE.md). A cinematográfica de Convergência integra o roadmap a partir da 0.8.3.

## Santuário da Grande Fratura — 0.8.1a

Menu e arena responsivos usam artes oficiais locais e fallbacks; o campo artístico não cobre mão, histórico nem controles. Ícones preservam rótulos e acessibilidade. Regras, cartas e privacidade das zonas não mudam. Consulte [integração](docs/OFFICIAL_ART_INTEGRATION.md), [auditoria e hashes](docs/OFFICIAL_ART_AUDIT.md), [sistema de ícones](docs/ICON_SYSTEM.md), [redesign da arena](docs/BATTLEFIELD_REDESIGN.md), [layout](docs/ARENA_LAYOUT.md), [interface](docs/BATTLEFIELD_UI.md), [identidade visual](docs/VISUAL_IDENTITY.md) e [configurações](docs/VISUAL_SETTINGS.md).

## Efeitos de apresentação — 0.8.4b

A versão 0.8.4b integra [60 WAV oficiais](docs/OFFICIAL_SOUND_EFFECTS.md). O [Playtest 017](docs/PLAYTEST_017.md) é o próximo marco de áudio. A referência inclui 315 testes e Playtest 016 com 54 de 54 verificações informadas pelo proprietário.
