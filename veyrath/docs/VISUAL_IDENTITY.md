# Identidade visual — Dimensional Fantasy 0.8.1a

A identidade usa o background oficial Portal of the Great Fracture no menu e Sanctuary of the Great Fracture atrás do campo de jogo. A cena CSS/SVG anterior é fallback, continua oculta para tecnologias assistivas e não contém controles. O cenário não utiliza imagens de cartas. Os nove arquivos oficiais originais não foram alterados.

A marca oficial VEYRATH aparece somente no menu. O componente textual `Brand` continua nos demais contextos e como fallback de carregamento, sem duplicar o título ou o subtítulo da arte. O catálogo preserva artes, iconografia e cinco perfis de cor das cartas.

## Arena — Santuário da Grande Fratura 0.8.1a

A composição responsiva mantém campos, dimensão compartilhada, recursos, fases e histórico. A imagem cobre apenas os dois campos e a dimensão, sem encobrir a mão, o histórico, cartas ou controles. Painéis translúcidos preservam a leitura; a geometria SVG fica disponível como fallback. Zonas ocultas preservam a privacidade do adversário. Consulte [redesign](BATTLEFIELD_REDESIGN.md), [layout](ARENA_LAYOUT.md), [interface](BATTLEFIELD_UI.md) e [integração](OFFICIAL_ART_INTEGRATION.md).

## Backgrounds, fallbacks e preferências

Os dois backgrounds são WebP locais e usam `object-fit:cover`, sem alterar as imagens originais. Uma falha de carregamento restaura a composição SVG; uma falha na marca restaura `Brand`. As preferências de intensidade, animações, visibilidade da aba e movimento reduzido continuam válidas. Consulte [configurações](VISUAL_SETTINGS.md).

## Validação da identidade visual 0.8.1 (registro anterior)

- 218/218 testes automatizados em 11 arquivos, incluindo os 209 anteriores e 9 novos.
- Typecheck, lint e build de produção concluídos com sucesso.
- Testes integrados de duelo, Fusão Dimensional, Deck Builder e identidade visual aprovados em 1920×1080, 1600×900, 1366×768 e 1280×720.
- Catálogo, filtros, Inspector, Hover, navegação, persistência, restauração de preferências e redução de movimento do sistema operacional verificados no navegador.
- 41/41 SHA-256 dos recursos oficiais conferidos com o manifesto anterior, incluindo os arquivos de produção.
- Problema identificado: os estilos globais da barra de fases aplicavam tamanho e fundo aos rótulos do menu. A especificidade local foi corrigida e a nova matriz visual passou.
- As animações são locais, respeitam visibilidade e redução de movimento. Ainda não há benchmark quantitativo de FPS ou memória.

Capturas do menu: [1920×1080](screenshots/identidade-menu-1920x1080.png), [1600×900](screenshots/identidade-menu-1600x900.png), [1366×768](screenshots/identidade-menu-1366x768.png), [1280×720](screenshots/identidade-menu-1280x720.png).

Fluxos: [catálogo](screenshots/identidade-catalogo-1366x768.png), [Inspector](screenshots/identidade-inspector-1366x768.png), [Hover](screenshots/identidade-hover-1366x768.png), [configurações](screenshots/identidade-configuracoes-1366x768.png), [créditos](screenshots/identidade-creditos-1366x768.png), [Meus Decks](screenshots/identidade-meus-decks-1366x768.png), [preparação](screenshots/identidade-preparacao-1366x768.png) e [campo](screenshots/identidade-campo-1366x768.png).

Capturas da arena 0.8.1a: [1920×1080](screenshots/campo-1920x1080.png), [1600×900](screenshots/campo-1600x900.png), [1366×768](screenshots/campo-1366x768.png) e [1280×720](screenshots/campo-1280x720.png).

## Validação da arena 0.8.1 (registro anterior)

- 223 testes automatizados em 12 arquivos; typecheck, lint e build aprovados.
- Verificação visual de duelo, Fusão Dimensional, Deck Builder e identidade concluída nas quatro resoluções.
- A matriz de mão com uma a oito cartas, as interações de combate e a separação entre criaturas e suportes foram verificadas.
- 41 assets oficiais presentes no build com hashes idênticos aos arquivos de origem.

## Auditoria e validação — 0.8.1a

- 226 testes em 13 arquivos; typecheck, lint, build e o roteiro visual nas quatro resoluções passaram.
- O manifesto registra dimensões, formato, transparência, bytes e SHA-256 dos 50 arquivos originais; os seis ícones derivados são auditados separadamente.
- O build preserva 44 originais e usa seis derivados lossless de 256×256, reduzindo o payload dos ícones em 94,69%.
- O navegador verifica fallback de menu, arena e ícones, decodificação e dimensões de todos os assets, privacidade, arena vazia/ocupada e quatro resoluções.
- A camada de fundo foi medida contra os limites do campo para confirmar que não invade mão ou histórico. Playtest manual não foi realizado nesta etapa.

Capturas adicionais: [arena vazia 1920×1080](screenshots/arena-vazia-1920x1080.png), [arena vazia 1600×900](screenshots/arena-vazia-1600x900.png), [arena vazia 1366×768](screenshots/arena-vazia-1366x768.png), [arena vazia 1280×720](screenshots/arena-vazia-1280x720.png), [histórico aberto](screenshots/arena-historico-aberto-1366x768.png), [descarte pendente](screenshots/arena-descarte-obrigatorio-1366x768.png), [fallback da arena](screenshots/arena-fallback-1366x768.png), [fallback do menu](screenshots/identidade-fallback-1366x768.png) e [preferências reduzidas](screenshots/arena-configuracao-reduzida-1366x768.png).

Veja [auditoria completa de hashes](OFFICIAL_ART_AUDIT.md), [sistema de ícones](ICON_SYSTEM.md) e [integração](OFFICIAL_ART_INTEGRATION.md).
