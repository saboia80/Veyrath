# Sistema de ícones oficiais

O mapa tipado e único dos ícones de interface fica em `src/visual/artwork.ts`; `src/components/visual/OfficialArt.tsx` fornece `OfficialIcon`.

| Nome tipado | Asset original | Uso |
|---|---|---|
| `convergence` | `src/art/Icons/Convergence..webp` | Zona de Convergência |
| `essence` | `src/art/Icons/Essence..webp` | Recurso Essência |
| `resonance` | `src/art/Icons/Resonance..webp` | Recurso Ressonância |
| `ruins` | `src/art/Icons/Ruins..webp` | Zona Ruínas |
| `vitalCore` | `src/art/Icons/Vital Core..webp` | Núcleo Vital |
| `void` | `src/art/Icons/Void..webp` | Zona Vazio |

Os arquivos originais são RGBA WebP de 1024×1024 e permanecem inalterados. Seus seis derivados ficam separados em `src/assets/official-icons`, com 256×256 pixels, alpha preservado e WebP lossless. Reduzir a resolução foi suficiente: não há recorte, alteração de proporção, fundo opaco ou conversão com perda.

## Tamanho e avaliação

| Ícone | Original | Derivado |
|---|---:|---:|
| Convergence | 1.031.078 B | 54.964 B |
| Essence | 1.061.106 B | 44.712 B |
| Resonance | 1.012.850 B | 59.324 B |
| Ruins | 882.166 B | 51.648 B |
| Vital Core | 780.620 B | 49.072 B |
| Void | 1.607.858 B | 78.668 B |
| **Total** | **6.375.678 B** | **338.388 B** |

Os derivados reduzem em 94,69% os bytes desses ícones. Foram conferidos em 24, 32 e 48 px, além dos tamanhos reais de 12–16 px na arena. O componente mantém glyphs de fallback e não remove os nomes, números, medidores nem ações associados.

`tests/official-art.test.ts` verifica hashes, dimensões e transparência registrados. O teste visual de navegador confirma que as seis imagens decodificam e exercita o fallback quando falham. Não há dependência de fonte ou serviço remoto.
