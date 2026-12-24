# Redesign da arena — Santuário da Grande Fratura

## Objetivo e escopo

Na versão 0.8.1, o duelo recebe uma apresentação de fantasia dimensional baseada no Santuário da Grande Fratura. O redesign muda a camada visual, não as regras da partida, o catálogo, os atributos, as ações disponíveis nem o formato do estado da engine. `App` continua responsável por coordenar ações; os componentes de `src/components/battlefield` apenas apresentam o estado e encaminham interações existentes.

## Direção visual

- Geometria de arena, portal, fraturas e cristais em SVG inline e estilos locais, sem dependência de imagens remotas.
- Paleta de obsidiana, metal dimensional, violeta, energia e ouro alinhada aos tokens compartilhados.
- A hierarquia visual separa campo adversário, dimensão compartilhada, campo ativo, fases e histórico.
- Artes e componentes de cartas existentes são reutilizados; não se alteram assets nem associações do catálogo.

## Interação e acessibilidade

As zonas continuam selecionáveis pelos controles de carta existentes. Estados de seleção, alvo, bloqueio, ataque utilizado e ocupação são apresentados sem mudar suas condições no motor. Indicadores de Núcleo, Essência e Ressonância incluem rótulos acessíveis; controles e grupos de zonas recebem nomes semânticos. O histórico começa recolhido e pode ser expandido.

As armadilhas adversárias são representadas somente pelo verso neutro, sem identidade, facção, atributos, lupa ou prévia. O Deck de Convergência adversário é rotulado como oculto e não revela quantidade.

## Movimento e preferências

As preferências visuais persistidas afetam menu e arena. Intensidade ajusta a presença do ambiente; animações podem ser desativadas e movimento reduzido respeita a opção do usuário, `prefers-reduced-motion` e visibilidade da página. A geometria ambiental não intercepta comandos nem interações.

## Validação

`tests/battlefield.test.tsx` cobre renderização, estados, recursos, imutabilidade e privacidade. `npm run test:visual` verifica duelo, cartas, dimensões e interações em quatro resoluções; `npm run typecheck`, `npm test` e `npm run build` validam os contratos de código e integração.

Capturas verificadas: [1920×1080](screenshots/campo-1920x1080.png), [1600×900](screenshots/campo-1600x900.png), [1366×768](screenshots/campo-1366x768.png) e [1280×720](screenshots/campo-1280x720.png).

Veja também [layout da arena](ARENA_LAYOUT.md), [componentes de interface](BATTLEFIELD_UI.md) e [regras](RULES.md).

## Arte oficial — 0.8.1a

O background Sanctuary of the Great Fracture ocupa apenas o wrapper dos dois campos e da dimensão compartilhada; mão, histórico e controles ficam fora da imagem. Painéis translúcidos mantêm a leitura dos textos e cartas. A estrutura SVG existente é restaurada se o WebP falhar. Ícones de recursos e zonas usam imagens locais com fallback tipográfico, sem alterar rótulos acessíveis ou comandos. Consulte [integração de arte](OFFICIAL_ART_INTEGRATION.md), [auditoria](OFFICIAL_ART_AUDIT.md) e [sistema de ícones](ICON_SYSTEM.md).
