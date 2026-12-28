# Hybrid Card Art Integration — Core Engine 0.6.1

## Registro e auditoria visual

Os dez arquivos da pasta src/art/Convergence, cuja capitalização é preservada, foram conferidos visualmente. Nome, duas facções, ATQ, RES e nome de habilidade coincidem em todos os casos. Cada imagem é WebP com transparência. A moldura independente src/art/molduras/Moldura Convergente.webp é WebP transparente de 832×1248, 883032 bytes; está registrada separadamente, usada somente como fallback de composição.

| ID | Arquivo | Dimensões | ATQ/RES | Habilidade | Observação textual |
|---|---|---|---|---|---|
| alpha-026 | Morvath, Dragão Corrompido.webp | 831×1248 | 2400/2200 | Predação Corrompida | Registro histórico: gatilho por ataque; regra oficial 0.8.5d também inclui Dano de Retorno; limite de RES omitido na arte |
| alpha-027 | Vaeltron, Titã Biomecânico.webp | 831×1248 | 2200/2800 | Carapaça Biomecânica | Renovação; escudo 500 substitui o anterior da mesma origem; coincide |
| alpha-028 | Aelgor, Guardião da Criação.webp | 831×1248 | 1900/3000 | Essência da Criação | Encerramento; cura 300 de todos os aliados incluindo a si; limites individuais omitidos |
| alpha-029 | Sylzhar, Dragão do Éter.webp | 831×1248 | 2300/2400 | Predação Etérea | Ruptura; regra oficial 0.8.5d também concede 1 Ressonância por eliminação em Dano de Retorno; máximo 10 omitido |
| alpha-030 | Nhartron, Máquina Profana.webp | 831×1248 | 2600/2000 | Conversão Profana | Preparação, 1x/turno, sacrifica outra aliada por 2 E; capacidade omitida |
| alpha-031 | Azrael, Divindade Caída.webp | 831×1248 | 2500/2300 | Redenção Sombria | Regra oficial 0.8.5d também cura 400 do Núcleo por eliminação em Dano de Retorno; teto 5000 omitido |
| alpha-032 | Vhorzeth, Feiticeiro Proibido.webp | 831×1248 | 2400/2100 | Conhecimento Proibido | Preparação, 2 R, 1x/turno, magia instantânea e espaço na mão; coincide |
| alpha-033 | Elytron, Serafim Mecânico.webp | 831×1248 | 2000/2800 | Barreira Celestial | Texto impresso histórico: redução 300 de ataque direto; regra oficial 0.8.5d protege outra criatura aliada contra ataque inimigo |
| alpha-034 | Nexzhar, Inteligência Arcana.webp | 832×1248 | 2200/2300 | Processamento Arcano | primeira magia própria bem-sucedida +1 E +1 R; capacidade e teto omitidos; arte 1x por turno, motor primeira resolução |
| alpha-035 | Aethyra, Deusa da Ressonância.webp | 831×1248 | 2100/2600 | Harmonia Dimensional | Preparação, 2 R, 1x/turno, cura 600; motor exige Núcleo ferido e respeita máximo |

Este parágrafo registra o estado da integração 0.6.1. Naquela versão, Morvath, Sylzhar e Azrael exigiam destruição pelo próprio ataque; desde 0.8.5d, suas regras e descrições oficiais também incluem eliminações por Dano de Retorno. Todas as imagens omitem custo de Fusão, custo mínimo dos materiais, identificadores Alpha e raridade explícita; exibem as duas facções e o tipo genérico Criatura. O Deck, Inspector e Hover apresentam as informações da engine. A expressão “Limite: Permanente” aparece em Morvath, Sylzhar, Aelgor e Azrael; Vaeltron qualifica a substituição e Elytron indica efeito ativo permanente. Esses textos significam gatilhos recorrentes condicionados e bloqueáveis. A tipografia varia entre serifada e sans-serif e a posição do título e painel de efeitos varia; os ornamentos superiores e inferiores permanecem visíveis. A arte de Nexzhar é um pixel mais larga. Nenhuma regra foi alterada durante a integração 0.6.1.

## Renderização e performance

As referências são estáveis por ID via registro Vite. A imagem completa é uma única superfície object-fit: contain, com canal alfa preservado, sem filtros ou duplicação de moldura. O campo exibe valores dinâmicos no painel adjacente; o Deck usa custo e disponibilidade abaixo da imagem. Lupa, Inspector e Hover reutilizam os componentes existentes. Se um WebP falhar, o CardFace registra ID e URL no console e utiliza a composição provisória daquele híbrido, com moldura convergente; as informações permanecem disponíveis.

O navegador decodifica os WebP diretamente, sem redimensionamento intermediário ou dependências adicionais. A navegação e abertura/fechamento repetidos são cobertos pelo teste visual. Não foi realizado benchmark de heap de longa duração nem medição de memória em dispositivos físicos.

## Integridade

A tabela registra as 41 imagens antes da integração. Os hashes SHA-256 foram comparados com os arquivos atuais e os assets emitidos no build, com igualdade integral.

| Arquivo | Dimensões | Formato | Bytes | SHA-256 |
|---|---|---|---:|---|
| Convergence/Aelgor, Guardião da Criação.webp | 831×1248 | WEBP | 1733500 | bcdf4479eec36c35cf33c463239595d1662a318aa8838843b9674b140366f474 |
| Convergence/Aethyra, Deusa da Ressonância.webp | 831×1248 | WEBP | 1722984 | 7388b9861f8a8bf865037516f5900dd90287adb1f6f47c304250e2db4869e8ed |
| Convergence/Azrael, Divindade Caída.webp | 831×1248 | WEBP | 1698792 | 43c50b67fde415b396ca5b44bacac2ca89424abd92b4b299feb1b1e2ee714541 |
| Convergence/Elytron, Serafim Mecânico.webp | 831×1248 | WEBP | 1685184 | a73a1f4e920ae8f0b23217a511eacae7daac7e044be945c20d1af036ad6006a7 |
| Convergence/Morvath, Dragão Corrompido.webp | 831×1248 | WEBP | 1753942 | 8e1e6a57c5c918a384819419c004101dd9c304db7ac2792adcb6d355185f6801 |
| Convergence/Nexzhar, Inteligência Arcana.webp | 832×1248 | WEBP | 1749398 | 07311bf61067bc2e63b251bbffcf93cd155769928f57300e938e9b455be18568 |
| Convergence/Nhartron, Máquina Profana.webp | 831×1248 | WEBP | 1696696 | 028cea54709c09d24f0f7849f3b6c6770efd015fe399f001afd0e3288da911c8 |
| Convergence/Sylzhar, Dragão do Éter.webp | 831×1248 | WEBP | 1726330 | 0e85587b72caaf1f83f9d6ce7a3199a6ecb46d2e45b58462cf65b5961b8cc390 |
| Convergence/Vaeltron, Titã Biomecânico.webp | 831×1248 | WEBP | 1702468 | 8d50542f949544b11f4d0bd354b413b601303f44dcf152635970a8d7ff0710ad |
| Convergence/Vhorzeth, Feiticeiro Proibido.webp | 831×1248 | WEBP | 1676382 | 600453f04bc6e25f8e828df35eac23a15756ce66b72cfe17ff658a04a441b32b |
| creatures/Aelion, Mensageiro Astral.webp | 831×1248 | WEBP | 1700340 | 3057d3ce0bff534489dc8e0f3beaecff4b36e328312bdae997fa728171b66a1e |
| creatures/Elyzhar, Juiz Celestial.webp | 831×1248 | WEBP | 1734684 | 6c3f621665b5c7105152b3e62b3b6f9a765079beb0c6d9e9b497b85dda8a27e6 |
| creatures/KRX-01, Unidade Exploradora.webp | 831×1248 | WEBP | 1662078 | 8bfe4ca876bf60d538b0de1f9582c8f46539bc187683f660a5b9ef34eef299fd |
| creatures/Malzeth, Ceifador do Vazio.webp | 831×1248 | WEBP | 1751698 | d64da39db2be9002f3e2b3a8934dfe682c5d12841ee3447ef52c198ea0b83a24 |
| creatures/Nharvok, Soberano da Ruína.webp | 831×1248 | WEBP | 1810464 | 662def686448d7873c43fee80279312902d9047b07558cf39469b0cb5770a85f |
| creatures/Nyxara, Tecelã Dimensional.webp | 831×1248 | WEBP | 1836588 | 3e20242927374c041e2d6db922febebc4b190a4345ceb99440d007b66390ea33 |
| creatures/Omega Kryon, Titã Mecânico.webp | 831×1248 | WEBP | 1699254 | b2994fe2b4925a93b62d44dec54fbfb0b251c69572f906de3c14f44c6fd2a87a |
| creatures/Seraphys, Guardião da Luz.webp | 831×1248 | WEBP | 1744936 | 271873909d7596569bebaebbf20a0ee4fea87c93a3a8bcebf501f49de0877c49 |
| creatures/Sylvara, Guardiã Ancestral.webp | 832×1248 | WEBP | 1870442 | ccf2e93371006a59d9d03fb12f3ca70a7f5cfbe9f9cba2bfeebcec1f9bfb359b |
| creatures/Tharok, Presa Selvagem.webp | 832×1248 | WEBP | 1877528 | a7ea437ea14b8eb83f3f94917efd17bd6fa3b66b6da6d0b9821337bb613d3372 |
| creatures/Vaelthar, Dragão das Origens.webp | 832×1248 | WEBP | 1862762 | 65ea835b440a7173e3b4c936ba306e50789146e5ddecd1efa9c1637e4e64431e |
| creatures/Vektor-7, Sentinela Neural.webp | 831×1248 | WEBP | 1689054 | dd91d3bf09e8229d49e4d471c92fd2ce84349e22f2f83eed6704508458df4e97 |
| creatures/Vornek, Devorador de Almas.webp | 831×1248 | WEBP | 1776118 | e5bd8eff7bb6a17bbd9875975593b45181697b887a321ed9d842905843cdb2be |
| creatures/Zhaevor, Arquimago do Caos.webp | 831×1248 | WEBP | 1831546 | 7a5c8a9c235aace87b6551a239b5f02b7d501f16b5ab34c5ebf62258fce93c4c |
| creatures/Zyren, Aprendiz do Éter.webp | 831×1248 | WEBP | 1826188 | c3b82097b6dc2ea6abe22024be0c1c47200012fb11781e256a94b4d2d0c9cb96 |
| molduras/Moldura Arcana Roxa com Cristais.png | 1024×1536 | PNG | 2168844 | b26d8ac0302bf0af5360f58004b8c6694cc8557ee9017e3f10e4a37dc92fd089 |
| molduras/Moldura Celestial Dourada com Asas.png | 1024×1536 | PNG | 2016297 | 45774005210f5e012e82a7c4831f9bde1f14807c6d9aa5c6ed4da40e538dfc4d |
| molduras/Moldura Convergente.webp | 832×1248 | WEBP | 883032 | 5a54e26e832c1c4b9b063edbb8da4b162b87cd373fb94ebd4a752f8dec5ff9e8 |
| molduras/Moldura Fantástica de Floresta Encantada.png | 1024×1536 | PNG | 2135083 | 6a44714408539911d9295c76edd8ca473baa401845b41976b286435f584d340d |
| molduras/Moldura Gótica com Energia Magenta.png | 1024×1536 | PNG | 2321939 | c6afc98b6f91038ab27f2c209f5e561477eda046ca6eb981d33202612b549df5 |
| molduras/Moldura Mecânica Sci-Fi Azul Neon.png | 1024×1536 | PNG | 1870232 | 740f1b6688d4a796326f4f9f58540a065b84ae2027e24e1eb8dd4dd164285b36 |
| Spells/Fluxo Dimensional.webp | 831×1248 | WEBP | 1814526 | ee61971f4aaf663ad6ed530ace52136a1b3164895cb22d0e9c4bfb6a6b00896f |
| Spells/Fúria da Floresta.webp | 832×1248 | WEBP | 1846772 | 95222ef52c8c1382371370611a0622c670da37b67a1e0bf163de198a6dd79a57 |
| Spells/Intervenção Astral.webp | 831×1248 | WEBP | 1727776 | c9346aecbcee101862a65d5460bd1ec0453c3a6f6606358e056f7cdafc5e3cbf |
| Spells/Pacto da Escuridão.webp | 831×1248 | WEBP | 1784368 | 2f79b3ef62089e5ea1c5b435f87a3a3f09551a2491b049b84f7eeab34714f651 |
| Spells/Protocolo de Emergência.webp | 831×1248 | WEBP | 1657794 | 101a7ba22ad6004c084a8b40f07278a3701366b92ecb1b7152c8d26a9675220c |
| Spells/Purificação Divina.webp | 831×1248 | WEBP | 1716502 | 83bc0f53419e5dfad0364a1fc7df4a0f344a190ac05d65b0d406efdbc34a6675 |
| Spells/Renascimento Selvagem.webp | 832×1248 | WEBP | 1904988 | 2daf396e864ee5c01d6e2ab463e8e849a818176347b26f1ae54f5aee06d83fab |
| Spells/Selo da Anulação.webp | 831×1248 | WEBP | 1771006 | ca9ddd7e8779d467ee615b1f242a877a4f96b0885cb6525a316d55b31694203d |
| Spells/Sobrecarga Neural.webp | 831×1248 | WEBP | 1703586 | 35e2c8e5f80f236f4b2f695c4f32e7f994e4b93166dca9f5e35daf6f9c682b70 |
| Spells/Último Suspiro.webp | 831×1248 | WEBP | 1768422 | 1aed698482b3b348f75634b24c40582c255ae97b1b4012ea3d123713b89203ca |

## Histórico de testes

A suíte 0.6.0 foi executada antes das mudanças: 190/190. O relatório de 0.5.0 registrava 154. Entre as versões, a correção de Último Suspiro acrescentou cinco casos verificáveis em tests/effects.test.ts: atacante sobrevivente, três valores de escudo (400/500/600) e defensor sobrevivente. O total passou a 159, conforme o relatório daquela correção e o documento CONVERGENCE_SYSTEM. Os 31 novos da 0.6.0 totalizam 190. Não há repositório Git local para comparar commits; os registros de execução e os cinco casos presentes corroboram a diferença.

Após a integração: 193 testes passaram; três novos verificam registro e fallback híbrido e painel dinâmico. Typecheck, lint e build aprovados.

## Playtest 008

1. Conferir as dez artes no Deck e no Inspector.
2. Consultar custo, receita e facções sem sobreposição de texto na imagem.
3. Confirmar e cancelar Fusão com campo cheio.
4. Verificar arte imediatamente após Fusão, valores de ATQ/RES, escudos e bloqueio.
5. Consultar a prévia de combate híbrido e a vulnerabilidade simultânea.
6. Testar hover e inspeção com as quatro resoluções e mão cheia.
7. Verificar ocultação do Deck adversário e funcionamento do fallback.

## Validação visual e desempenho observado

A suíte Chrome passou nas quatro resoluções solicitadas (1920×1080, 1600×900, 1366×768 e 1280×720), incluindo as 32 combinações de mão com 1–8 cartas e campo preenchido, Fusão real em cenário controlado, seleção e cancelamento sem mutação, privacidade, inspeção, hover e combate híbrido. Todos os 41 assets foram decodificados. O bloqueio de imagens WebP no build confirmou que os dez híbridos mantêm a composição e informações de fallback sem interromper o duelo.

Em uma execução local do Chrome, a abertura inicial do Deck oficial até a confirmação das dez imagens decodificadas levou 89 ms; a reabertura levou 79 ms, com URLs idênticas e zero bytes transferidos novamente para essas artes. São medições do cenário local já aquecido, não uma estimativa para dispositivos ou conexões diferentes. A revisão de ciclo de vida confirmou a limpeza de timers e listeners existentes de hover ao desmontar cartas; não houve perfil de heap prolongado.

Capturas: [Deck 1920×1080](screenshots/convergencia-selecao-1920x1080.png), [1600×900](screenshots/convergencia-selecao-1600x900.png), [1366×768](screenshots/convergencia-selecao-1366x768.png), [1280×720](screenshots/convergencia-selecao-1280x720.png), [campo após Fusão](screenshots/convergencia-campo-1366x768.png), [Inspector](screenshots/convergencia-inspetor-1920x1080.png), [Hover](screenshots/convergencia-hover-1366x768.png), [combate híbrido](screenshots/convergencia-afinidade-1366x768.png).

## Divergências de texto — 0.8.5d

As descrições oficiais de Morvath, Sylzhar e Azrael passaram a incluir eliminações por Dano de Retorno. A habilidade de Elytron passou a proteger outra criatura aliada contra ataques inimigos. As quatro artes Alpha 002 (Morvath, Sylzhar, Azrael e Elytron) não foram editadas e precisam de atualização. Somada à arte de Seraphys registrada em [auditoria de Alpha 001](CARD_ART_AUDIT.md), são cinco artes pendentes.
