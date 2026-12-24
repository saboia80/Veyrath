# Integração de arte oficial — Core Engine 0.8.1a

Esta atualização integra as nove artes oficiais fornecidas ao menu e à arena, sem alterar regras, cartas, decks, atributos ou arquivos artísticos originais. A versão npm correspondente é `0.8.1-alpha.1`.

## Menu

O background Portal of the Great Fracture e a marca VEYRATH são importados localmente e aparecem somente no menu. A marca substitui, não duplica, o título e o subtítulo tipográficos. Se o background falhar, retorna a cena procedural SVG; se a marca falhar, retorna o componente `Brand`. A composição, os controles e as preferências continuam separados da imagem.

## Arena

Sanctuary of the Great Fracture é uma camada decorativa atrás dos dois campos e da dimensão compartilhada. A imagem não cobre mão, histórico, botões, cartas ou zonas interativas. Painéis semitransparentes preservam a leitura; a estrutura SVG anterior é usada se o asset não carregar. Movimento reduzido, visibilidade da aba e intensidade continuam controlando o ambiente.

## Ícones

Essence, Resonance, Vital Core, Ruins, Void e Convergence usam o componente tipado `OfficialIcon`. Cada imagem é decorativa para tecnologias assistivas: rótulos, valores, barras, texto de zonas e ações permanecem no DOM. Glyphs anteriores aparecem se uma imagem falhar.

As seis fontes quadradas de 1024×1024 são mantidas intactas em `src/art/Icons`. Para evitar enviar 6,38 MB por ícones usados entre 12 e 16 px, o cliente usa derivados WebP lossless de 256×256 em `src/assets/official-icons`. Os detalhes de produção estão em [sistema de ícones](ICON_SYSTEM.md).

## Integridade e escopo

O registro visual central está em `src/visual/artwork.ts`; o registro de cartas exclui as pastas de arte visual e mantém as 41 artes/molduras de cartas. `scripts/official-art-manifest.json` registra metadados e SHA-256 dos 50 originais. `scripts/verify-cards.mjs` valida os 50 originais, os 44 arquivos originais enviados ao build e os seis derivados. Consulte [auditoria](OFFICIAL_ART_AUDIT.md).

`npm run test:visual` verifica menu e arena em 1920×1080, 1600×900, 1366×768 e 1280×720, incluindo falhas de carregamento, dimensões, campos vazios e ocupados, suportes, dimensão, mão, histórico e preferências. A suíte não substitui o Playtest manual do proprietário; nenhum Playtest 012 é declarado como realizado.
