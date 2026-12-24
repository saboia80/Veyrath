# Core Engine 0.6.0 — Fusão Dimensional

## Apresentação da Fusão

A versão 0.8.3 integra o [sistema cinematográfico](CONVERGENCE_CINEMATICS.md) à apresentação de Fusões confirmadas.

## Deck e regras

O Deck de Convergência é independente do principal, não é comprado, não usa a mão, não afeta esgotamento e tem 0–10 cartas, uma cópia por híbrido. No duelo local experimental ambos os jogadores recebem os dez híbridos; createGame aceita decks de Convergência personalizados, inclusive vazios, como terceiro argumento. O catálogo mantém a Alpha 001 com 25 cartas e acrescenta as dez Alpha 002.

A Fusão exige fase própria de Convergência, 3 Essências, 2 Ressonâncias, carta disponível, duas criaturas convencionais aliadas distintas em campo das facções da receita e custo original mínimo 3, mesmo se feridas. O destino pode ser espaço livre ou um dos espaços liberados pelos materiais. Não existe um limite adicional de Fusões por turno.

## Ordem e atomicidade

1. A interface consulta a disponibilidade, seleciona receita, materiais e posição. Cancelamento descarta somente a seleção local.
2. O comando converge valida fase, resolução pendente, recursos, carta, controle, facções, custo, unicidade e destino projetado.
3. A execução usa a cópia de estado já existente e consome Essência e Ressonância uma única vez.
4. Os materiais são enviados às Ruínas via infraestrutura de Tributos com propósito exclusivo convergenceMaterial. Não geram recompensa universal, Fome de Almas nem gatilhos de destruição.
5. A instância é retirada do Deck de Convergência e invocada no espaço escolhido com RES completa, sem herdar dano, escudo, modificadores ou habilidades.
6. O resolvedor processa os gatilhos elegíveis, registra histórico e verifica vitória.

A criatura não pode atacar no turno de invocação. Quando destruída, segue às Ruínas; efeitos convencionais de retorno não podem trazê-la ao campo. Híbridos também não podem ser invocados pagando Essência ou usados como materiais desta versão.

## Exemplos

- Morvath: Sylvara (Primordial, custo 3) e Malzeth (Abissal, custo 3) + 3 Essências + 2 Ressonâncias. Se o saldo for 10/7, resulta em 7/5. Morvath entra com 2400 ATQ e 2200 RES.
- Vaeltron: Sylvara + Vektor-7; ambas podem estar feridas. A Fusão não transfere o escudo antigo de Vektor.
- Sylzhar: Sylvara + Nyxara. Destruição posterior via ataque pode gerar 2 Ressonâncias (1 universal e 1 habilidade específica), respeitando máximo 10. Ruptura aplica o excedente sem multiplicação adicional.

## Arquitetura

- cards/alpha002.ts: catálogo tipado e habilidades declarativas.
- engine/convergence/recipes.ts: contrato de receita Fusão e requisitos compartilhados.
- engine/convergence/validation.ts: deck, disponibilidade, materiais, slots e validação de pagamento.
- engine/convergence/convergence.ts: comando confirmado, movimentação e invocação.
- components/ConvergenceDialog.tsx: seleção e confirmação; usa consultas do motor.
- cards/factions.ts e rules/affinity.ts: duas facções e relações compartilhadas.

O contrato FusionRecipe explicita a modalidade. Futuras modalidades terão validação específica; Despertar e Transcendência permanecem fora da versão. As dez artes oficiais foram integradas na atualização visual 0.6.1.

## Limitações e proteção

A interface expõe apenas o próprio Deck de Convergência. Do oponente mostra apenas quantidade restante. Não existe Deck Builder nem comando público de sacrifício livre. A engine rejeita ações repetidas, materiais indisponíveis, pagamento insuficiente e invocações fora da fase. As habilidades manuais usam o resolvedor existente, com alvo, limites, recursos e bloqueios. Vhorzeth exige espaço na mão, Aethyra exige Núcleo ferido, Elytron possui utilidade limitada conforme regra de ataques diretos.

## Playtest 007

1. Conferir as dez receitas e o catálogo separado.
2. Testar cancelamento, recursos insuficientes, fase errada e campo cheio.
3. Confirmar duas Fusões no mesmo turno se houver recursos e quatro materiais.
4. Conferir RES e estado inicial do híbrido, histórico e ausência de gatilhos de sacrifício.
5. Testar cada habilidade e suas interações com escudo, bloqueio, magia e Ressonância.
6. Testar vantagem convencional/híbrida, híbrida/híbrida e Ruptura sem multiplicador acumulado.
7. Destruir híbridos e verificar Ruínas, impossibilidade de recuperação convencional e materiais inválidos.
8. Verificar privacidade, inspeção, prévia, mãos de até oito e quatro resoluções.
9. Avaliar velocidade de Fusão e balanceamento das dez criaturas para ajustes futuros.

## Validação da versão

- 190 testes Vitest aprovados em oito arquivos. Os 159 cenários existentes (incluindo a correção de Último Suspiro) foram preservados; 31 novos testes verificam as receitas, habilidades, validação de recursos, restrições e apresentação.
- Typecheck, lint e build de produção aprovados.
- Chrome: regressão completa do duelo, inspeção, armadilhas ocultas, Ressonância, descarte obrigatório e afinidades. A matriz de 32 cenários de mãos 1–8 com campos completos foi aprovada.
- Cenário controlado de campo preenchido usando a interface real: seleção de Morvath, dois materiais, posição, cancelamento sem mutação, inspeção, confirmação, consumo 3E/2R, redução do deck de 10 para 9 e registro no histórico, em 1920×1080, 1600×900, 1366×768 e 1280×720.
- Combate Morvath versus Elytron em 1366×768 e 1280×720: dano 2760 com vantagem e vulnerabilidade simultâneas, destruição e Ressonância universal.
- 25 artes e cinco molduras originais decodificadas; 30 hashes SHA-256 idênticos entre origem e build. Os híbridos têm identidade gráfica provisória e o registro aceita futuras associações oficiais por ID.

Capturas: [seleção 1920×1080](screenshots/convergencia-selecao-1920x1080.png), [1600×900](screenshots/convergencia-selecao-1600x900.png), [1366×768](screenshots/convergencia-selecao-1366x768.png), [1280×720](screenshots/convergencia-selecao-1280x720.png), [campo após Fusão](screenshots/convergencia-campo-1366x768.png), [inspetor](screenshots/convergencia-inspetor-1920x1080.png), [prévia](screenshots/convergencia-hover-1366x768.png) e [combate híbrido](screenshots/convergencia-afinidade-1366x768.png).

## Artes Alpha 002 — 0.6.1

As dez artes oficiais completas da Convergência estão registradas por ID em src/art/Convergence. A coleção de cartas possui 35 artes completas e seis molduras; nove assets visuais oficiais foram adicionados em 0.8.1a, totalizando 50 arquivos originais. Consulte [integração de artes híbridas](HYBRID_CARD_ART_INTEGRATION.md) e [auditoria de arte oficial](OFFICIAL_ART_AUDIT.md). As regras da Fusão, habilidades e afinidades permanecem inalteradas.
