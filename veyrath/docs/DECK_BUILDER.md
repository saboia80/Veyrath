# Deck Builder — Core Engine 0.7.0

## Fluxo

Menu → Meus Decks → Criar deck (nome obrigatório) → editor → Salvar. O editor aceita rascunhos e permite renomear, descrever, escolher destaque entre cartas do deck, adicionar/remover, pesquisar e filtrar. A biblioteca permite inspecionar presets, duplicar, editar personalizados, ordenar, excluir mediante confirmação, exportar e importar. Sair com alterações pendentes apresenta Salvar e sair, Descartar alterações e sair ou Continuar editando. O navegador também solicita confirmação ao abandonar uma edição pendente ou partida.

O catálogo exibe as 35 artes, quantidade usada e controles de cópias. Pesquisa ignora acentos e maiúsculas; combina filtros de qualquer facção selecionada, tipo, custo, raridade e presença, com ordenação determinística. Custos de Fusão são identificados separadamente. Inspector e hover existentes são reutilizados. A lateral possui listas independentes, compatibilidade de receitas, distribuição por tipo/custo/facção e médias de ATQ/RES de criaturas convencionais. Híbridos são agrupados por par de facções; seus custos não entram na curva principal.

A preparação do duelo exibe os dois decks, valida cada seleção e permite o mesmo deck aos dois jogadores. A engine createGame recebe listas independentes de main/convergence, embaralha e cria instâncias distintas. Reiniciar utiliza os decks selecionados. Navegação do duelo para o menu pede confirmação.

## Arquitetura

- engine/validation/deck.ts: formato e validação estruturada central.
- decks/types.ts: modelo e cópias.
- decks/validation.ts: alterações e validação de duelo.
- decks/catalog.ts: busca, filtros, ordenação.
- decks/statistics.ts: curva, facções, atributos, compatibilidade.
- decks/storage.ts e serialization.ts: persistência e JSON.
- decks/presets.ts: duas listas experimentais originais.
- components/decks: biblioteca, editor e preparação.
- GameShell.tsx: navegação, estado de edição, gravação e integração. App.tsx permanece responsável pelo duelo.

## Playtest 009

1. Criar deck vazio, salvar rascunho, recarregar e editar.
2. Testar pesquisa, filtros combinados, raridades e limites de cópias.
3. Montar 35 cartas e até dez Convergências, conferir estatísticas e receita incompleta.
4. Renomear, destacar carta, duplicar, exportar, importar e excluir.
5. Cancelar alterações e confirmar o último estado salvo.
6. Bloquear duelo inválido, iniciar dois decks personalizados e mesmo deck para ambos.
7. Conferir compra inicial, Convergência e reinício sem alterar deck salvo.
8. Verificar as quatro resoluções, Inspector, Hover e artes oficiais.

Limitações: persistência local por origem, sem contas ou sincronização; presets somente leitura, com cópia personalizável. A análise de compatibilidade é informativa.

## Resultados de validação

209 testes aprovados, dos quais 193 preservados e 16 novos. Typecheck, lint e build de produção aprovados. Os 41 assets oficiais têm SHA-256 idêntico ao registro pré-integração de 0.6.1, às origens atuais e ao build.

No Chrome, o fluxo real do editor foi validado em 1920×1080, 1600×900, 1366×768 e 1280×720: criação, salvamento de rascunho, bloqueio de duelo incompleto, construção 20/20 e 10/10, cancelamento com recarga do último salvo, pesquisa sem acento, filtro de Convergência, hover, Inspector, estatísticas e biblioteca após recarga. Um deck com 20 cartas principais e nove híbridos foi selecionado para os dois jogadores e iniciou um duelo real. A regressão de Fusão confirmou campo cheio, cancelamento, privacidade, fallback e combate híbrido. O comando npm run test:visual foi aprovado integralmente nas três sessões Chrome independentes de duelo, Fusão e Deck Builder.

Capturas: [biblioteca](screenshots/deck-library-1366x768.png), [editor vazio](screenshots/deck-editor-vazio-1920x1080.png), [editor completo 1920×1080](screenshots/deck-editor-completo-1920x1080.png), [1600×900](screenshots/deck-editor-completo-1600x900.png), [1366×768](screenshots/deck-editor-completo-1366x768.png), [1280×720](screenshots/deck-editor-completo-1280x720.png), [estatísticas](screenshots/deck-estatisticas-1366x768.png), [pesquisa](screenshots/deck-pesquisa-1920x1080.png), [filtros](screenshots/deck-filtros-1920x1080.png), [hover](screenshots/deck-hover-1920x1080.png), [Inspector](screenshots/deck-inspector-1920x1080.png), [alterações pendentes](screenshots/deck-alteracoes-pendentes-1920x1080.png), [preparação](screenshots/deck-preparacao-1280x720.png), [duelo](screenshots/deck-duelo-personalizado-1280x720.png).
