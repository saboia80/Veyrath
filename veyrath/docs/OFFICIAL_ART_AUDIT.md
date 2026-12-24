# Auditoria de arte oficial — Core Engine 0.8.1a

## Resultado

Foram encontrados e conferidos 50 arquivos originais: 35 artes de cartas, seis molduras e nove assets visuais. As 41 artes/molduras anteriores e os nove arquivos novos continuam com os bytes de origem; nomes e arquivos originais não foram alterados.

O inventário completo de caminhos, dimensões, formato, canal alpha/transparência, tamanho em bytes e SHA-256 está em [scripts/official-art-manifest.json](../scripts/official-art-manifest.json). O manifesto foi criado antes das edições de integração. Testes e roteiro de build comparam os 50 arquivos atuais com esse baseline.

## Nove arquivos novos

| Pasta e arquivo exato | Dimensões | Formato | Alpha/transparência | Bytes | SHA-256 |
|---|---:|---|---|---:|---|
| `src/art/Arenas/Sanctuary of the Great Fracture..webp` | 1344×756 | WebP | Não | 163.430 | `c2f87952e9fc4aeaa264ec00ee05a906261b68059a9714c6df1b2c31a6eb060e` |
| `src/art/Backgrounds/Portal of the Great Fracture..webp` | 1344×756 | WebP | Não | 133.256 | `54bdac5c51813f86c3535b65cff8ccd0303cb95e55a4f1a4a3a0c767c2e6c59b` |
| `src/art/Branding/VEYRATH.webp` | 1600×400 | WebP | Sim | 319.724 | `2eb796a545c779331cc1ec1d859650723ae3a802ae99a98a38c6ec3008cc0513` |
| `src/art/Icons/Convergence..webp` | 1024×1024 | WebP | Sim | 1.031.078 | `1ec4c11364194ea86eaa6cd58923775b1108a336cde71ed09bf42f6ccfadb614` |
| `src/art/Icons/Essence..webp` | 1024×1024 | WebP | Sim | 1.061.106 | `1379e2607877ba8cea887c14a55a82053005229f3c8235a5e7465e255f336c1f` |
| `src/art/Icons/Resonance..webp` | 1024×1024 | WebP | Sim | 1.012.850 | `74bd1a42154b3745b6e72767e1be86d8a9e0dfdc9b391ccf3736c142eb171319` |
| `src/art/Icons/Ruins..webp` | 1024×1024 | WebP | Sim | 882.166 | `4e5d419d3e7177636f94f1ed0368e8bf5cf45147a171c0e2cabb3d19faf11227` |
| `src/art/Icons/Vital Core..webp` | 1024×1024 | WebP | Sim | 780.620 | `edf27cfac659f54452b243ca0bd904359ef71eb4a33f3862d0a1c3fcf02969a9` |
| `src/art/Icons/Void..webp` | 1024×1024 | WebP | Sim | 1.607.858 | `946cf6f209274475c3524b0c197581f157a134939626f9ef6821a69591d41dac` |

Os nomes, inclusive o ponto duplo antes de `.webp`, são intencionais e preservados. Os seis ícones originais permanecem somente como fontes; o build inclui seis derivados lossless de 256×256, preservando alpha e reduzindo seus bytes totais de 6.375.678 para 338.388. O método e os tamanhos por ícone estão em [sistema de ícones](ICON_SYSTEM.md).

## Integridade no build

O build entrega sem alteração as 35 artes de cartas, seis molduras, background do menu, logotipo e background da arena (44 originais), além dos seis derivados de interface. As fontes originais dos ícones não são incluídas no bundle. O script verifica hashes e dimensões de todas as imagens emitidas; `tests/official-art.test.ts` fixa os hashes dos 50 originais e seis derivados. O teste visual valida carregamento, fallback e limites da camada da arena nas quatro resoluções documentadas em [integração](OFFICIAL_ART_INTEGRATION.md).

## Auditoria de regras e limites

Esta integração não alterou regras ou código de combate. A regra atualizada de dano de retorno está descrita em [afinidades](FACTION_AFFINITY.md): ATQ maior do defensor causa retorno pela diferença; ATQ igual causa retorno igual ao ATQ do defensor se ele sobreviver. Escudos absorvem antes da resistência. A resolução e a prévia são cobertas por `tests/affinity.test.ts`.

O diretório de trabalho não é um repositório Git, portanto não foi possível verificar o commit ou a versão de lançamento que introduziu o dano de retorno. Nenhuma versão exata é inferida nesta auditoria. Capturas automatizadas não equivalem a playtest manual; Playtest 012 não foi declarado como realizado.

## Medição de desempenho

A comparação é reproduzível pelos bytes dos arquivos: seis originais somam 6.375.678 B e seis derivados 338.388 B (94,69% menor). Todos os originais são conferidos por tamanho e SHA-256; o build é conferido por hashes, dimensões e decodificação no Chrome. O roteiro também verifica layout e limites da área de fundo em quatro viewports.

Não foram medidos FPS, memória, latência em rede móvel ou desempenho em hardware de referência. A redução de transferência de ícones é uma comparação de payload, não um benchmark completo de runtime. O menu e os dois backgrounds adicionam 616.410 B de originais locais ao bundle; nenhum serviço remoto é usado.
