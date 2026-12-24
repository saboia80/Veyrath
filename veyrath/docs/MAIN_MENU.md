# Menu principal — 0.8.1a

O menu usa Portal of the Great Fracture e a marca VEYRATH oficiais, locais e sem imagens remotas. O logo é renderizado uma vez; Brand e a cena SVG anteriores são fallbacks de carregamento. Cinco ações reais são definidas em visual/navigation.ts: Iniciar Duelo, Meus Decks, Catálogo de Cartas, Configurações e Créditos. GameShell permanece como controlador único da navegação.

O catálogo sem deck utiliza DeckCatalog com os mesmos filtros, consultas e ordenação do editor. Adiciona filtro Alpha 001 / Alpha 002 e remove controles de quantidade na consulta. Card Inspector e Hover tratam a carta visualizada sem gravar decks.

A tela de créditos apresenta nome, versão Alpha e universo conforme docs/LORE.md, sem atribuições não confirmadas. O retorno ao menu e a navegação entre telas mantêm as confirmações do editor e da partida. Dirty guard e beforeunload protegem as alterações não salvas; o campo de batalha preserva o fluxo existente.

As imagens do menu não contêm controles. As preferências existentes continuam afetando partículas, intensidade e movimento; falhas de background restauram o SVG e falhas da marca restauram o texto. Consulte [integração de arte oficial](OFFICIAL_ART_INTEGRATION.md) e [auditoria](OFFICIAL_ART_AUDIT.md).

## Playtest 010

1. Conferir marca, portal e as cinco opções do menu.
2. Consultar as 35 cartas, filtrar coleções e conferir Inspector/Hover.
3. Conferir Meus Decks e editor, incluindo saída com rascunho alterado.
4. Ativar/desativar animações, selecionar intensidades e redução de movimento.
5. Recarregar a página e restaurar padrões.
6. Verificar preferências de movimento do sistema e troca de aba.
7. Abrir créditos, preparar e iniciar duelo; cancelar saída quando necessário.
8. Avaliar as quatro resoluções e confirmar a arena preservada.
