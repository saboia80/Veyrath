# Interface do campo de batalha

Os componentes em `src/components/battlefield/Battlefield.tsx` são componentes de apresentação usados por `src/App.tsx`. O CSS específico está em `battlefield.css`; os controles de cartas permanecem na camada `src/components/cards`.

| Elemento | Responsabilidade |
|---|---|
| `ArenaEnvironment` | Fundo SVG decorativo; respeita intensidade, animação, preferência de movimento e visibilidade da página. |
| `PlayerStatus` | Identidade do jogador, Núcleo Vital, Essência, Ressonância e comando autorizado de ataque ao Núcleo. |
| `CreatureZone` | Marca posição e estado de cada zona, mantendo seus controles de carta filhos. |
| `SupportZone` | Indica suporte disponível ou ocupado; cartas adversárias usam o verso existente. |
| `AuxiliaryZones` | Acesso a Ruínas, Vazio e Convergência, preservando o sigilo do adversário. |
| `DimensionalZone` | Apresenta o portal e a carta dimensional compartilhada, quando ativa. |
| `PhaseBar` | Mostra fase e turno, informa instruções e invoca os comandos existentes de avanço e encerramento. |
| `BattleHistory` | Alterna a visibilidade do registro cronológico sem remover eventos do estado. |

Os componentes usam rótulos e grupos acessíveis e não copiam ou alteram o estado da partida. A apresentação de recursos mantém os valores reais, inclusive Essência acima da capacidade, e oferece uma barra de progresso acessível para Ressonância.

## Verificações

Execute `npm test` e `npm run typecheck` para validar componentes e tipos. Depois de `npm run build`, `npm run test:visual` exercita o duelo, os campos cheios, a dimensão compartilhada, a privacidade de suportes, a navegação de fases, cartas e tamanhos de tela.
