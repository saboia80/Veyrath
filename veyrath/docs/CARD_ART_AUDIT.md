# Auditoria das artes oficiais — Card Art Integration 0.3.2

Foram inspecionadas visualmente as 25 cartas originais e as cinco molduras em src/art. A comparação utiliza o catálogo src/cards/alpha.ts, as habilidades src/cards/abilities.ts e as regras atuais em RULES.md. Os nomes, facções, tipos, custos originais e atributos de todas as criaturas estão legíveis e coincidem com o catálogo. As dez cartas em Spells são cinco magias e cinco armadilhas. Os momentos e limites impressos foram comparados semanticamente com as regras e não por igualdade literal.

Os arquivos não foram editados. O inspetor apresenta a descrição e os atributos da engine, inclusive quando a formulação impressa é resumida. Os textos impressos da arte são da Alpha 0.0.1.

## Mapeamento e comparação

Os nomes abaixo são também os nomes dos arquivos com extensão .webp, exatamente como estão no repositório.

| ID | Arquivo (subpasta de src/art) | Facção | Tipo | Essência | ATQ / RES | Auditoria de efeito |
|---|---|---|---|---:|---|---|
| alpha-001 | creatures/Tharok, Presa Selvagem.webp | Primordial | Criatura | 1 | 400 / 600 | Regeneração 200 no fim do próprio turno. A regra geral limita cura ao máximo. |
| alpha-002 | creatures/Sylvara, Guardiã Ancestral.webp | Primordial | Criatura | 3 | 800 / 1400 | Cura 300 nas demais aliadas Primordiais no fim do turno. |
| alpha-003 | creatures/Vaelthar, Dragão das Origens.webp | Primordial | Criatura | 7 | 2400 / 2600 | Ruptura e cura 500 na destruição inimiga em combate. A arte menciona Ruptura sem explicá-la. |
| alpha-004 | creatures/Vornek, Devorador de Almas.webp | Abissal | Criatura | 1 | 500 / 400 | +200 ATQ permanente por outra aliada sacrificada, duas ativações por turno. A engine especifica por instância. |
| alpha-005 | creatures/Malzeth, Ceifador do Vazio.webp | Abissal | Criatura | 3 | 1200 / 800 | Dano 400 ao Núcleo adversário quando destruído em combate. |
| alpha-006 | creatures/Nharvok, Soberano da Ruína.webp | Abissal | Criatura | 7 | 2600 / 2000 | Ressurreição até custo 3, sem custo adicional, 1x por turno. Fase Principal é Preparação na engine, que também exige espaço livre. |
| alpha-007 | creatures/KRX-01, Unidade Exploradora.webp | Tecnológica | Criatura | 1 | 300 / 600 | +1 Essência disponível ao invocar, 1x por jogador/turno. Arte não explicita limite à capacidade. |
| alpha-008 | creatures/Vektor-7, Sentinela Neural.webp | Tecnológica | Criatura | 3 | 900 / 1300 | Escudo 400 na Renovação própria, substitui anterior. |
| alpha-009 | creatures/Omega Kryon, Titã Mecânico.webp | Tecnológica | Criatura | 7 | 2500 / 2300 | Bloqueio opcional até encerramento do próximo turno inimigo. |
| alpha-010 | creatures/Aelion, Mensageiro Astral.webp | Celestial | Criatura | 1 | 300 / 700 | Cura 300 do Núcleo ao invocar. Arte não explicita teto 5.000. |
| alpha-011 | creatures/Seraphys, Guardião da Luz.webp | Celestial | Criatura | 3 | 800 / 1500 | Texto impresso histórico: redução 200 de ataque direto. A regra oficial 0.8.5d protege outra criatura aliada contra ataque inimigo. |
| alpha-012 | creatures/Elyzhar, Juiz Celestial.webp | Celestial | Criatura | 7 | 2200 / 2800 | Remoção opcional ao Vazio de inimiga com até 1.000 RES restante. |
| alpha-013 | creatures/Zyren, Aprendiz do Éter.webp | Arcana | Criatura | 1 | 400 / 500 | +1 Ressonância ao invocar. Limite geral de 10 permanece. |
| alpha-014 | creatures/Nyxara, Tecelã Dimensional.webp | Arcana | Criatura | 3 | 1000 / 1000 | +1 Ressonância na primeira magia resolvida com sucesso do turno. |
| alpha-015 | creatures/Zhaevor, Arquimago do Caos.webp | Arcana | Criatura | 7 | 2300 / 2200 | Consome 2 Ressonâncias, dano 800 a inimiga, 1x/turno. Fase Principal é Preparação. |
| alpha-016 | Spells/Renascimento Selvagem.webp | Primordial | Magia | 2 | — | Cura até 800 RES. Fase Principal é Preparação. |
| alpha-017 | Spells/Pacto da Escuridão.webp | Abissal | Magia | 2 | — | Sacrifício de aliada e compra 2. Arte chama o sacrifício de custo adicional. Engine o executa como parte da resolução do efeito após possível anulação; Fase Principal é Preparação. |
| alpha-018 | Spells/Sobrecarga Neural.webp | Tecnológica | Magia | 2 | — | +600 ATQ até Encerramento. Fase Principal é Preparação. |
| alpha-019 | Spells/Purificação Divina.webp | Celestial | Magia | 2 | — | Remove efeitos negativos removíveis. Fase Principal é Preparação. |
| alpha-020 | Spells/Fluxo Dimensional.webp | Arcana | Magia dimensional | 2 | — | Desconto na primeira magia elegível de ambos. Arte não explicita exceção da própria Fluxo, limite de zero ou permanência na zona. Fase Principal é Preparação. |
| alpha-021 | Spells/Fúria da Floresta.webp | Primordial | Armadilha | 2 | — | Dano 600 à atacante quando declara ataque contra aliada. |
| alpha-022 | Spells/Último Suspiro.webp | Abissal | Armadilha | 1 | — | Dano 500 à RES atual após destruição de aliada pelo ataque; escudos absorvem primeiro. Arte omite que o atacante precisa continuar em campo. |
| alpha-023 | Spells/Protocolo de Emergência.webp | Tecnológica | Armadilha | 1 | — | Reduz até 800 do próximo ataque contra aliada. |
| alpha-024 | Spells/Intervenção Astral.webp | Celestial | Armadilha | 2 | — | Cancela próximo ataque direto ao Núcleo próprio. |
| alpha-025 | Spells/Selo da Anulação.webp | Arcana | Armadilha | 2 | — | Anula a próxima magia adversária. Arte omite que a Essência paga não é devolvida. |

As artes de armadilhas não incluem a regra geral de posicionamento na Preparação, disponibilidade somente a partir do turno global seguinte e consumo ao ativar. O texto do inspetor esclarece a condição, sem alterar o original. A expressão “Fase Principal” é terminologia da arte e corresponde à fase Preparação existente. Não foram constatadas diferenças numéricas nos valores impressos de Essência, ATQ, RES e magnitude dos efeitos. Não houve texto relevante ilegível na inspeção realizada.

## Molduras independentes

| Facção | Arquivo em src/art/molduras |
|---|---|
| Primordial | Moldura Fantástica de Floresta Encantada.png |
| Abissal | Moldura Gótica com Energia Magenta.png |
| Tecnológica | Moldura Mecânica Sci-Fi Azul Neon.png |
| Celestial | Moldura Celestial Dourada com Asas.png |
| Arcana | Moldura Arcana Roxa com Cristais.png |

O registro usa os nomes exatos e IDs estáveis. A verificação compara os SHA-256 dos arquivos originais com o manifesto e com os assets correspondentes emitidos pelo Vite. Consulte [auditoria completa de arte oficial](OFFICIAL_ART_AUDIT.md) para os 50 arquivos, metadados e limites de build.

## Divergências de texto — 0.8.5d

A arte original de Seraphys ainda descreve redução de ataque direto ao Núcleo. A habilidade oficial agora reduz até 200 do dano de um ataque inimigo contra outra criatura aliada. A imagem não foi editada; atualizar a arte é uma pendência editorial.


## Artes Alpha 002 — 0.6.1

As dez artes oficiais completas da Convergência estão registradas por ID em src/art/Convergence. A coleção de cartas possui 35 artes completas e seis molduras; nove assets visuais oficiais foram adicionados em 0.8.1a, totalizando 50 arquivos originais. Consulte [integração de artes híbridas](HYBRID_CARD_ART_INTEGRATION.md), [integração visual](OFFICIAL_ART_INTEGRATION.md) e [manifesto de hashes](OFFICIAL_ART_AUDIT.md). Nenhuma regra de jogo foi alterada.
