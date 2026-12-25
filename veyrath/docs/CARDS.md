# Coleção Alpha 001 — versão 0.6.1

O catálogo em src/cards/alpha.ts possui 25 definições com IDs estáveis. alpha-001 a alpha-015 identificam as 15 criaturas originais; seus atributos permanecem os mesmos e as quinze possuem habilidades individuais e Vaelthar mantém Ruptura.

## Magias

| ID | Nome | Facção | Essência | Efeito |
|---|---|---|---:|---|
| alpha-016 | Renascimento Selvagem | Primordial | 2 | Recupera até 800 de resistência de uma aliada. |
| alpha-017 | Pacto da Escuridão | Abissal | 2 | Sacrifica uma aliada e compra duas cartas sequencialmente. |
| alpha-018 | Sobrecarga Neural | Tecnológica | 2 | +600 ATQ à aliada até o Encerramento. |
| alpha-019 | Purificação Divina | Celestial | 2 | Remove efeitos negativos removíveis da aliada. |
| alpha-020 | Fluxo Dimensional | Arcana | 2 | Dimensão permanente; −1 Essência na primeira magia elegível do turno próprio. |

## Armadilhas

| ID | Nome | Facção | Essência | Efeito |
|---|---|---|---:|---|
| alpha-021 | Fúria da Floresta | Primordial | 2 | 600 de dano ao atacante que declara ataque contra aliada. |
| alpha-022 | Último Suspiro | Abissal | 1 | 500 de dano à RES atual do atacante sobrevivente após destruição de aliada por ataque; escudos absorvem primeiro. |
| alpha-023 | Protocolo de Emergência | Tecnológica | 1 | Reduz até 800 de dano do próximo ataque contra aliada. |
| alpha-024 | Intervenção Astral | Celestial | 2 | Cancela o próximo ataque direto contra o Núcleo. |
| alpha-025 | Selo da Anulação | Arcana | 2 | Cancela a próxima magia adversária sem restituir Essência. |

## Baralhos de teste

Ambos possuem 20 cartas e respeitam o máximo de três por definição. O baralho 1 contém Renascimento, Sobrecarga, Purificação, Fluxo, Fúria, Protocolo e Intervenção. O baralho 2 contém Pacto, Purificação, Fluxo, Último Suspiro, Intervenção e Selo. Ambos têm criaturas de diferentes custos. Todos os dez IDs estão presentes entre os dois baralhos.

## Roteiro manual

Inicie npm run dev, avance à Preparação, acumule Essência e use as cartas quando aparecerem na mão. A ordem inicial é aleatória. Hover ou foco exibe a descrição; magias com alvo solicitam uma criatura própria. Armadilhas são posicionadas clicando na carta na mão e ficam ocultas para o adversário.

| Carta | Passos para verificar |
|---|---|
| Renascimento | Deixe uma criatura aliada sobreviver a um ataque. Na próxima Preparação, ative e selecione-a. A resistência sobe até 800 sem passar do máximo. |
| Pacto | Invoque uma criatura e ative Pacto nela. Confira a criatura e a magia nas Ruínas, bem como duas compras. Para testar descarte, encha a mão antes da ativação (1 espaço fica livre ao pagar a magia; a segunda compra exige descarte). |
| Sobrecarga | Ative em uma criatura apta a atacar. ATQ aumenta 600; combata e confira o valor original no Encerramento. |
| Purificação | Ative em criatura aliada ferida. A resistência fica igual. Para testar a remoção seletiva, Purificação pode desbloquear uma criatura afetada por Omega Kryon. |
| Fluxo | Ative a dimensão. No turno seguinte, confira desconto na primeira magia do jogador ativo e custo normal da segunda. Ative outro Fluxo; a anterior vai às Ruínas do proprietário. |
| Fúria | Posicione a armadilha e uma criatura; encerre o turno. O adversário ataca essa criatura: perde 600 de resistência antes do ataque; se morrer, o alvo não sofre dano. |
| Último Suspiro | Posicione a armadilha e uma criatura de resistência inferior ao ATQ adversário. Após destruição por ataque, confira a perda de até 500 RES do atacante sobrevivente, com absorção pelos escudos quando presentes. |
| Protocolo | Posicione a armadilha; o adversário ataca criatura sua. Confira dano reduzido em até 800 e consumo da armadilha. |
| Intervenção | Posicione com seu campo de criaturas vazio. Após encerrar turno, o adversário declara ataque direto. O Núcleo fica intacto e aquele ataque é usado. |
| Selo | Posicione e encerre turno. O adversário ativa uma magia: Essência paga, magia e Selo nas Ruínas, efeito da magia ausente. |

Para verificar uma resolução que já inicia com a mão cheia e duas compras, execute npm test; o cenário utiliza a fila de efeitos diretamente. Com Pacto jogado da mão normal, a ativação libera um espaço antes da primeira compra.



## Criaturas — habilidades e roteiro manual 0.3

Todas as criaturas mantêm Essência, ATQ e RES originais. Omega Kryon e Elyzhar foram incluídos no primeiro baralho, substituindo uma cópia de KRX-01 e uma de Aelion. Assim, as 15 criaturas e as dez magias/armadilhas estão disponíveis entre os dois baralhos de 20 cartas.

| Criatura | Habilidade | Passos para verificar |
|---|---|---|
| Tharok | Regeneração Selvagem | Deixe Tharok ferido e encerre seu turno. Recupere 200 RES, sem extrapolar o máximo. |
| Sylvara | Proteção Ancestral | Controle Sylvara e outra Primordial ferida e encerre o turno. A outra recupera 300, Sylvara e facções diferentes não recebem essa cura. |
| Vaelthar | Predador Ancestral + Ruptura | Com Vaelthar ferido, destrua inimiga em Combate. Recupere 500 RES, e confira o excedente no Núcleo após reduções e escudos. |
| Vornek | Fome de Almas | Controle Vornek, sacrifique outra aliada com Pacto e confira +200 ATQ permanente. Destruição e descarte não acionam, máximo duas vezes por turno. |
| Malzeth | Legado Sombrio | Deixe o adversário destruí-lo em combate. O Núcleo adversário perde 400. |
| Nharvok | Domínio das Ruínas | Com espaço livre, criatura de custo até 3 nas Ruínas e Nharvok em campo, clique na habilidade e escolha a criatura. Ela retorna com RES completa, sem modificadores e sem poder atacar no retorno. Confira o limite de uma vez. |
| KRX-01 | Núcleo Energético | Invoque KRX-01 e observe +1 Essência disponível até a capacidade. Outra cópia no mesmo turno não gera novamente. |
| Vektor-7 | Escudo Neural | Invoque e aguarde sua próxima Renovação. Escudo 400 absorve dano. Na Renovação seguinte, remanescente é substituído por 400. |
| Omega Kryon | Interferência Neural | Invoque com inimiga em campo e selecione alvo. Confira o indicador de bloqueio e tente ativar sua habilidade no turno adversário. Expiração no Encerramento ou remoção imediata por Purificação. |
| Aelion | Luz Restauradora | Invoque com seu Núcleo ferido. Recupera 300, limitado a 5.000. |
| Seraphys | Proteção Celestial | Uma vez por turno, reduz até 200 do dano de um ataque inimigo contra outra criatura aliada. Verifique acumulação, bloqueio e limite por instância; a arte impressa ainda contém o texto anterior. |
| Elyzhar | Julgamento Divino | Invoque com inimiga de RES restante até 1.000 e escolha-a. Abra Vazio e confirme sua presença. A criatura não aparece nas Ruínas. |
| Zyren | Canalização Arcana | Invoque Zyren e confira +1 Ressonância, limitada a 10. |
| Nyxara | Sintonia Dimensional | Controle Nyxara e resolva uma magia. Confira +1 Ressonância apenas na primeira resolução bem-sucedida do turno. Selo não ativa Sintonia. |
| Zhaevor | Descarga do Caos | Tenha 2 Ressonâncias e inimiga em campo. Na Preparação, ative e escolha a inimiga. Consome 2, causa 800 e bloqueia nova ativação nessa instância no mesmo turno. |

As escolhas opcionais podem ser dispensadas pelo botão correspondente. Sem alvo válido a partida continua automaticamente. Abra Ruínas ou Vazio para inspecionar as cartas e verifique as ativações no histórico.


## Apresentação visual 0.3.1

Cada carta apresenta nome e informações do catálogo. Clique com o botão direito ou na lupa para consultar a descrição completa, condições, custos, limites e atributos originais e atuais. As artes provisórias de facção e a inclusão de ilustrações individuais estão documentadas em CARD_DESIGN.md.

## Artes oficiais 0.3.2

As 25 imagens completas foram associadas aos IDs existentes. Consulte CARD_ART_AUDIT.md para a lista e comparação das informações impressas com o catálogo.

## Interações de Ressonância na Alpha 001

- Zyren e Nyxara mantêm geração específica independente das quatro categorias universais.
- Zhaevor mantém custo 2, dano 800 e limite por instância.
- Vornek ganha +200 ATQ permanente por sacrifício de outra aliada, com o limite existente de duas ativações por turno.
- Pacto da Escuridão pode conceder +1 por Tributo voluntário e +1 por magia resolvida; com Nyxara elegível, pode conceder +3.
- Fluxo Dimensional concede a recompensa de magia somente na resolução inicial. Selo da Anulação concede a recompensa ao controlador da armadilha e impede a recompensa da magia anulada.

## Fusão Dimensional — 0.6.0

O catálogo possui 35 cartas únicas, com 25 Alpha 001 e dez híbridos Alpha 002. O Deck de Convergência local começa com os dez híbridos; pode ter de zero a dez, uma cópia por definição. Na fase de Convergência própria, pague 3 Essências e 2 Ressonâncias e utilize duas criaturas convencionais aliadas de facções exigidas e custo original ≥ 3. Os materiais vão às Ruínas como materiais, liberando posições. O híbrido entra com RES completa e sem modificadores herdados. Consulte [Convergência](CONVERGENCE_SYSTEM.md) e [Alpha 002](ALPHA_002.md).

## Artes Alpha 002 — 0.6.1

As dez artes oficiais completas da Convergência estão registradas por ID em src/art/Convergence. A coleção de cartas possui 35 artes completas e seis molduras; nove assets visuais oficiais foram adicionados em 0.8.1a, totalizando 50 arquivos originais. Consulte [integração de artes híbridas](HYBRID_CARD_ART_INTEGRATION.md) e [auditoria de arte oficial](OFFICIAL_ART_AUDIT.md). As regras da Fusão, habilidades e afinidades permanecem inalteradas.
