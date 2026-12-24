# Card Design & Information System — 0.3.1

## Apresentação

O sistema usa o catálogo original para obter informações de todas as 25 cartas. O motor da versão 0.3.0 e seus valores não foram alterados.

- src/cards/artwork.ts — mapa opcional de ilustrações por ID e fallback de cada facção.
- src/components/cards/cardInformation.ts — modelo visual derivado de definições e estado da partida. Custos, atributos e estados são calculados por funções existentes do motor.
- src/components/cards/Card.tsx — CardFace, CardControl, Artwork e CardBack. Carta visual e ação de jogo são elementos irmãos. A inspeção possui um botão separado e trata o menu de contexto sem enviar comandos.
- src/components/cards/CardInspector.tsx — diálogo ampliado com informações completas, foco, inspeção por teclado e fechamento por Escape, controle dedicado ou clique externo.
- src/components/cards/cards.css — molduras ornamentais, ícones, verso, identidade das facções e variantes de mão, campo, zona, suporte, prévia e detalhe.
- src/App.tsx — integração com mão, campo, suportes, dimensão, Ruínas, Vazio e escolhas pendentes.
- tests/cards.test.tsx — renderização de todas as cartas, dados oficiais, atributos dinâmicos, separação de tipos, fallback, controles e privacidade.
- scripts/verify-cards.mjs — verificação de interface em Chrome isolado, capturas nas resoluções solicitadas e galeria de exemplos. O script utiliza o build local e um servidor temporário somente na interface de loopback.

## Assets

```
public/assets/cards/
├── artwork/
│   ├── primordial.jpg
│   ├── abissal.jpg
│   ├── tecnologica.jpg
│   ├── celestial.jpg
│   └── arcana.jpg
├── frames/
├── icons/
└── backs/
```

As imagens JPEG são ilustrações provisórias originais de ambientes de facção. Elas foram geradas com a ferramenta integrada de geração de imagens e otimizadas para 960×640. Os originais são mantidos no diretório de geração da ferramenta.

Molduras, ícones e verso são camadas CSS e elementos gráficos independentes. As pastas adicionais ficam disponíveis para futuras versões em que houver arquivos de arte próprios. Os textos e valores são renderizados em HTML, com o catálogo como fonte de verdade.

## Adicionar a ilustração individual de uma carta

1. Salve a imagem original em public/assets/cards/artwork/alpha-001.jpg, substituindo o ID e extensão conforme necessário.
2. Registre somente o caminho da arte em src/cards/artwork.ts:

```ts
export const artworkByCard: Readonly<Partial<Record<string, string>>> = {
  'alpha-001': '/assets/cards/artwork/alpha-001.jpg',
}
```

3. Execute npm run dev e confira a carta. Se o caminho não existir, a camada de arte tenta a imagem de facção. Caso também falhe, um placeholder gráfico preserva o espaço e a identificação da facção.

Use ilustrações em formato paisagem, preferencialmente 3:2, com o elemento principal centralizado. O recorte visual decorre da região de arte e object-fit: cover, sem deformação. Cartas compactas mantêm acesso à inspeção completa.

## Inspeção e informações ocultas

Clique com o botão direito ou use a lupa de uma carta visível. A prévia continua disponível mesmo quando a ativação não é permitida ou existe uma escolha obrigatória pendente. Feche com Escape, clique externo ou botão Fechar. A inspeção não executa comandos, não altera seleção do motor nem consome recursos.

O adversário recebe somente o CardBack, sem definição, tipo, ID, facção ou botão de inspeção. O proprietário pode inspecionar sua armadilha face para baixo. O baralho é representado pelo mesmo verso neutro.

## Validação e exemplos

- npm test — testes do motor e das cartas.
- npm run typecheck, npm run lint, npm run build — validações existentes.
- npm run test:visual — verifica no Chrome em 1920×1080 e 1366×768 e atualiza docs/screenshots. Use a variável CHROME_PATH se o executável estiver em outro local.

Capturas: campo-1920x1080.png, campo-1366x768.png, inspecao-1920x1080.png e faccoes-1920x1080.png.

A imagem de referência mencionada na especificação não acompanhou o anexo textual recebido. A identidade visual foi desenvolvida conforme as descrições de facção.

## Prompts usados nas ilustrações provisórias

Gerados separadamente com a ferramenta integrada ImageGen. Diretriz comum usada em inglês:

Original stylized-concept illustration, in the visual universe of Veyrath, a dimensional fantasy science-fiction collectible card game. [Scene] Painterly high-end fantasy concept art, cinematic lighting, rich atmospheric detail and strong centered silhouette readable when displayed as a tiny horizontal card artwork window. Landscape composition, roughly 3:2. This is faction environment art reused as an interim placeholder, standalone illustration only, edge-to-edge. No card frame, no border, no letters, no text, no icons, no numbers, no existing game franchise or logos.

| Facção | Scene |
|---|---|
| Primordial | An enormous ancient green forest shrine formed from intertwined roots, moss-covered megaliths and aged golden runes, shafts of amber light. |
| Abissal | A jagged obsidian abyssal temple suspended over a crimson-violet rift, thorny rock spires, dim dark runes and mysterious corrupted energy. |
| Tecnológica | A futuristic silver alloy reactor chamber with bright cyan circuitry, blue electric energy and a dramatic central crystalline energy core. |
| Celestial | A monumental white marble celestial sanctuary suspended in radiant clouds, luminous gold ornament, pale blue light and sacred geometry. |
| Arcana | A violet and magenta dimensional sanctuary with floating amethyst crystals, deep blue cosmic rifts, intricate runic circles and magic energy. |

As 25 ilustrações individuais oficiais ainda precisam ser produzidas. A versão 0.3.1 fornece a estrutura para substituição progressiva.


## Atualização 0.3.2 — Card Art Integration

As 25 cartas oficiais em src/art/creatures e src/art/Spells são imagens completas, referenciadas por ID estável em src/cards/artwork.ts. As cinco molduras em src/art/molduras também possuem registro por facção. O Vite importa os arquivos por URL e os emite sem alteração dos bytes. As artes originais permanecem nos caminhos fornecidos pelo proprietário.

CardFace alterna entre a arte completa e o template anterior em caso de arquivo ausente ou falha de carregamento. O fallback utiliza a ilustração provisória de facção e tem acesso à moldura independente. O campo mantém ATQ, RES, escudo e estado em painel lateral; o desconto de Essência aparece separadamente quando aplicável. A imagem usa object-fit: contain para evitar distorção ou corte. O inspetor exibe a carta ampliada e as regras atuais do catálogo ao lado, com custo e atributos originais e atuais.

Para associar nova arte completa ou substituição aprovada, adicione o arquivo em src/art/creatures ou src/art/Spells e ajuste o caminho do ID existente em officialCardFiles. As associações usam nomes exatos, não o nome de exibição calculado. Execute npm test, npm run build e npm run test:visual.

Consulte CARD_ART_AUDIT.md para a tabela completa e diferenças identificadas entre as artes e a engine.

## Card Layout & Rendering Optimization 0.3.3

Os assets oficiais permanecem originais. A mão distribui de uma a oito cartas proporcionalmente, usando toda a largura disponível e limite relacionado à altura do viewport. Cabeçalhos e suportes foram compactados para dar mais espaço às cartas. A prévia aparece após uma pausa curta do mouse e se posiciona ao lado da carta, dentro do viewport. O botão direito e a lupa mantêm o inspetor.

### Diagnóstico e medidas do Playtest 003

As capturas da versão 0.3.2 mostram que a largura máxima da aplicação (1.680 px), o limite de 1.040 px da grade de criaturas e a altura de mão limitada a 200 px deixavam espaço horizontal ocioso. A lupa consumia 20 px dessa altura e, em telas até 800 px, a altura da mão era fixada em 154 px. Isso diminuía as artes efetivamente renderizadas. A fonte não tem baixa resolução: 20 cartas WebP medem 831×1.248, cinco medem 832×1.248 e as cinco molduras PNG medem 1.024×1.536. A proporção individual é mantida por object-fit: contain.

| Resolução | Arte anterior aprox. | Arte atual com cinco | Arte atual com oito |
|---|---:|---:|---:|
| 1920×1080 | 120×180 | 196×294 | 196×294 |
| 1600×900 | 104×156 | 164×246 | 160×240 |
| 1366×768 | 89×134 | 140×210 | 135×202 |
| 1280×720 | 89×134 | 131×197 | 124×186 |

Medidas da versão 0.3.3 obtidas no Chrome considerando a área efetiva da imagem e ambas as filas de criaturas preenchidas, seis suportes e Fluxo Dimensional presente. A matriz verifica contagens de uma a oito cartas em cada resolução. A prévia é posicionada fora da carta sob o cursor e usa pointer-events: none. Em 1280×720 o campo é necessariamente mais compacto, com leitura ampliada disponível por prévia e inspetor.
