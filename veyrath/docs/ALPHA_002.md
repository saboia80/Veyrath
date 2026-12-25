# Alpha 002 — Ecos da Convergência

Dez criaturas híbridas Épicas, todas invocadas via Fusão Dimensional. Identificadores estáveis alpha-026 a alpha-035.

| ID | Criatura | Facções / receita | ATQ | RES | Habilidade |
|---|---|---|---:|---:|---|
| alpha-026 | Morvath, Dragão Corrompido | Primordial + Abissal | 2400 | 2200 | Predação Corrompida: restaura 600 RES ao destruir inimiga em combate, inclusive por Dano de Retorno. |
| alpha-027 | Vaeltron, Titã Biomecânico | Primordial + Tecnológica | 2200 | 2800 | Carapaça Biomecânica: escudo 500 na Renovação própria, substitui escudo da mesma origem. |
| alpha-028 | Aelgor, Guardião da Criação | Primordial + Celestial | 1900 | 3000 | Essência da Criação: cura 300 de todos aliados, incluindo Aelgor, no Encerramento próprio. |
| alpha-029 | Sylzhar, Dragão do Éter | Primordial + Arcana | 2300 | 2400 | Predação Etérea: Ruptura; ganha 1 Ressonância ao destruir inimiga em combate, inclusive por Dano de Retorno. |
| alpha-030 | Nhartron, Máquina Profana | Abissal + Tecnológica | 2600 | 2000 | Conversão Profana: sacrifica outra aliada por até 2 Essências, uma ativação na Preparação por turno. |
| alpha-031 | Azrael, Divindade Caída | Abissal + Celestial | 2500 | 2300 | Redenção Sombria: restaura 400 do Núcleo ao destruir inimiga em combate, inclusive por Dano de Retorno. |
| alpha-032 | Vhorzeth, Feiticeiro Proibido | Abissal + Arcana | 2400 | 2100 | Conhecimento Proibido: consome 2 Ressonâncias para recuperar magia instantânea própria das Ruínas, uma vez por turno na Preparação se houver espaço na mão. |
| alpha-033 | Elytron, Serafim Mecânico | Tecnológica + Celestial | 2000 | 2800 | Barreira Celestial: uma vez por turno, reduz até 300 do dano de um ataque inimigo contra outra criatura aliada. |
| alpha-034 | Nexzhar, Inteligência Arcana | Tecnológica + Arcana | 2200 | 2300 | Processamento Arcano: primeira magia bem-sucedida do turno próprio gera +1 Essência e +1 Ressonância. |
| alpha-035 | Aethyra, Deusa da Ressonância | Celestial + Arcana | 2100 | 2600 | Harmonia Dimensional: consome 2 Ressonâncias para curar até 600 do Núcleo ferido, uma vez por turno na Preparação. |

Todas as receitas têm uma criatura convencional de cada facção indicada com custo original ≥ 3, mais 3 Essências e 2 Ressonâncias. O atributo de custo convencional é ausente nas definições híbridas. Cada híbrido possui modalidade, receita, raridade e referência de artwork. A interface utiliza as dez artes completas oficiais desde a versão 0.6.1; a composição gráfica das duas facções permanece como fallback.

As habilidades respeitam limites de RES, Núcleo, Essência e Ressonância. Bloqueio de habilidades impede execução. Afinidades reconhecem ambas as facções e aplicam 15% uma única vez.

As habilidades de combate de Morvath, Sylzhar e Azrael também reagem a eliminações por Dano de Retorno. Habilidades de combate continuam suprimidas em destruição mútua. As cinco artes impressas afetadas permanecem inalteradas e divergem dos textos oficiais atualizados; veja as auditorias de arte.

### Monitoramento de balanceamento

Sem estatísticas de partidas, estes são riscos para playtests futuros, não problemas comprovados: Nharvok pode repetir ressurreições em turnos diferentes; Nyxara pode ampliar a geração universal de Ressonância junto à habilidade própria; Sobrecarga Neural pode elevar fortemente o ATQ antes de afinidade e Ruptura; Sylzhar acumula Ruptura com Ressonância por eliminações; Nhartron converte sacrifícios em Essência. Manter custos, atributos e habilidades inalterados até avaliação em partidas.

## Artes Alpha 002 — 0.6.1

As dez artes oficiais completas da Convergência estão registradas por ID em src/art/Convergence. A coleção de cartas possui 35 artes completas e seis molduras; nove assets visuais oficiais foram adicionados em 0.8.1a, totalizando 50 arquivos originais. Consulte [integração de artes híbridas](HYBRID_CARD_ART_INTEGRATION.md) e [auditoria de arte oficial](OFFICIAL_ART_AUDIT.md). As regras da Fusão, habilidades e afinidades permanecem inalteradas.
