# VEYRATH — GDD 0.8.4b

TCG digital 2D de fantasia dimensional e ficção científica. Objetivo futuro: duelos estratégicos de 5 a 15 minutos, construção flexível de baralhos e várias condições de vitória.

O duelo local utiliza 35 cartas: 25 Alpha 001 (15 criaturas com habilidades próprias, cinco magias e cinco armadilhas) e dez híbridos Alpha 002. As criaturas possuem gatilhos, efeitos ativos, passivos, escudos, bloqueios, ressurreição e remoção para o Vazio. Ressonância é gerada pelas quatro categorias universais e por habilidades específicas; permite Fusão e ativação de habilidades.

Os baralhos experimentais possuem 20 cartas. Os atributos originais das criaturas foram preservados. A duração e o balanceamento ainda precisam ser medidos em sessões reais.


A versão 0.3.1 estabelece o sistema de apresentação de cartas colecionáveis com cinco identidades visuais, arte provisória de facção, inspeção e verso neutro. As mecânicas e atributos permanecem os da versão 0.3.0.

A versão 0.3.2 integra as artes oficiais Alpha 0.0.1 sem alterar regras ou atributos da Core Engine.

## Afinidades naturais — 0.4.0

Primordial → Tecnológica → Arcana → Abissal → Celestial → Primordial. Ataques entre criaturas com vantagem recebem +15% sobre o ATQ atual, arredondado ao inteiro mais próximo, antes das reduções e escudos. Sem penalidade na vulnerabilidade; ataques diretos e efeitos independentes não recebem bônus. Consulte [Faction Affinity](FACTION_AFFINITY.md) para regras, arquitetura, exemplos e Playtest 005.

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

Menu e arena responsivos usam imagens oficiais locais, com fallbacks visuais. A imagem da arena fica apenas atrás dos dois campos e da dimensão; mão, histórico e comandos permanecem separados. Regras, cartas, atributos e privacidade não mudam. Consulte [integração](OFFICIAL_ART_INTEGRATION.md), [auditoria](OFFICIAL_ART_AUDIT.md), [redesign da arena](BATTLEFIELD_REDESIGN.md), [layout](ARENA_LAYOUT.md), [interface](BATTLEFIELD_UI.md), [identidade visual](VISUAL_IDENTITY.md), [Design System](DESIGN_SYSTEM.md) e [configurações](VISUAL_SETTINGS.md).

## Efeitos de apresentação — 0.8.4b

A versão 0.8.4b integra [60 WAV oficiais](OFFICIAL_SOUND_EFFECTS.md). O [Playtest 017](PLAYTEST_017.md) é o próximo marco de áudio. A referência inclui 315 testes e Playtest 016 com 54 de 54 verificações informadas pelo proprietário.
