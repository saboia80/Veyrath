# Design System — Core Engine 0.8.1a

Tokens CSS centrais em src/styles/tokens.css.

| Token | Hex |
|---|---|
| Obsidiana | #0B0D14 |
| Metal dimensional | #1B2030 |
| Violeta profundo | #542C91 |
| Energia dimensional | #A66CFF |
| Ouro ancestral | #C6A56B |
| Prata astral | #DCE2F0 |
| Primordial | #4D9A57 |
| Abissal | #962B50 |
| Tecnológica | #29B9E5 |
| Celestial | #E6CE89 |
| Arcana | #AE54DB |

As cinco cores complementares são referências de design; o registro de cores das cartas permanece intacto. Tokens incluem fundos, superfícies, bordas, texto, textos secundários, estados de sucesso/alerta/erro, tipografia, espaçamento 4/8/12/16/24 px, raios de 7/10 px, sombra, brilho, durações 140/220 ms e camadas.

Fonte de interface Barlow quando instalada, com fallback system-ui; títulos ornamentais Georgia/Times. Nenhuma fonte remota obrigatória. A hierarquia diferencia títulos, botões, rótulos, estados e descrição. O foco visível utiliza contorno violeta; hover, ativo e disabled têm estados visuais e os controles usam elementos semânticos HTML.

Brand, Panel e Confirmation são componentes compartilhados; DeckCatalog reutiliza filtros, cartas e controles do Deck Builder na consulta independente. O menu usa a marca oficial, mantendo Brand como fallback; os ícones oficiais são decorativos e tipados. A arena mantém seus componentes e tokens, aplicando as preferências de intensidade, animação e movimento reduzido. Consulte [integração de arte oficial](OFFICIAL_ART_INTEGRATION.md), [sistema de ícones](ICON_SYSTEM.md), [redesign da arena](BATTLEFIELD_REDESIGN.md) e [interface](BATTLEFIELD_UI.md).
