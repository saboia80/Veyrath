# Regras experimentais 0.9.0d.1

## Regras gerais

- Dois jogadores, Núcleo de 5.000, 20 cartas por baralho, máximo de três cópias por definição.
- Mão inicial de cinco cartas, limite de oito. Quando uma compra exceder o limite, a carta comprada fica pendente. Uma carta anterior é escolhida para as Ruínas e a nova ocupa seu lugar. Cada compra é tratada individualmente.
- Essência inicial 1, máximo 10. A capacidade equivale ao número de turnos próprios, limitada a 10. A Renovação restaura a Essência e libera ataques usados.
- Ressonância começa em zero, máximo de dez. A geração universal tem quatro categorias independentes por jogador e turno global. A categoria de destruição em combate também recompensa o jogador cuja criatura elimina a atacante por Dano de Retorno; em destruição mútua, ambos podem receber a recompensa universal, mas as habilidades de combate das criaturas são suprimidas. Habilidades específicas concedem pontos adicionais.
- Cinco espaços de criaturas, três de suporte, Ruínas, Vazio e Deck de Convergência independente (até dez criaturas híbridas). Uma zona dimensional compartilhada.
- Fases: Renovação, Compra, Preparação, Convergência, Combate e Encerramento.
- O iniciador é sorteado e não compra nem ataca no primeiro turno global. Compras causadas por efeitos são independentes da compra de fase.
- A invocação ocorre na Preparação, consome Essência e ocupa um espaço livre.
- Durante Combate, cada criatura pode atacar uma vez por turno, após o turno em que foi invocada.
- Dano permanece acumulado. Compare os ATQs atuais com os modificadores antes da afinidade. ATQ superior causa o ataque inteiro sem retorno. ATQ inferior causa o ataque inteiro e recebe todo o ATQ da defensora. Em Choque de Forças, cada lado causa metade do próprio ATQ. A vantagem multiplica somente a base ofensiva por 1,15. Arredonde cada dano ao final e aplique proteções elegíveis e escudos. A morte da defensora não cancela o retorno. Ataques diretos e cancelados ficam fora da troca. Quando ambas morrem no mesmo combate, seguem às Ruínas com os gatilhos de combate das duas suprimidos. Quando só a atacante morre, a defensora mantém os gatilhos de eliminação existentes, conforme decisão do proprietário. Veja [Dano de Retorno](RETURN_DAMAGE.md).
- Criaturas destruídas ou sacrificadas seguem às Ruínas. Remoção para o Vazio é distinta. Ataques diretos exigem campo inimigo sem criaturas.
- Ruptura de Vaelthar, enquanto desbloqueada, transmite o dano excedente da destruição ao Núcleo, inclusive quando outras criaturas permanecem no campo. Reduções e escudos diminuem o excedente. Ruptura é suprimida na destruição mútua.
- Dominação: Núcleo inimigo chega a zero. Empate: ambos chegam a zero na mesma resolução. Esgotamento: tentativa de compra com baralho vazio.
- Encerrar turno percorre as fases restantes, executando efeitos obrigatórios. Ações ficam bloqueadas após o resultado ou enquanto uma escolha de descarte estiver pendente.

## Magias

- Ativação na Preparação própria, pagamento de Essência e validação prévia do alvo, quando necessário.
- Magia comum vai às Ruínas após resolução integral ou anulação. Alvos inválidos e ações fora de fase não consomem recursos.
- Renascimento cura resistência até o máximo. Purificação remove somente modificadores negativos removíveis. Dano acumulado continua na criatura.
- Pacto sacrifica uma aliada durante o efeito e compra duas cartas em sequência. A anulação impede tanto o sacrifício quanto as compras.
- Sobrecarga acumula +600 ATQ por ativação. O bônus expira ao entrar no Encerramento do turno atual.
- Fluxo Dimensional fica na zona compartilhada; uma nova dimensão resolvida envia a anterior às Ruínas de seu proprietário. A primeira magia ativada no turno próprio recebe desconto de 1 se houver Fluxo ativo, salvo a própria Fluxo. O custo mínimo é zero.
- Decisão experimental: qualquer magia ativada, inclusive Fluxo ou magia anulada, conta para o limite de primeira magia. Em cada Renovação, apenas o contador do jogador ativo é reiniciado.
- Uma magia anulada paga o custo completo aplicável e não recebe restituição.

## Armadilhas

- Posicionadas na Preparação mediante pagamento, com identidade ocultada para o adversário. Cada uma ocupa um dos três suportes.
- Podem ativar automaticamente a partir do turno global seguinte ao posicionamento. Depois de ativadas, são consumidas e vão às Ruínas.
- Prioridade determinística: jogador ativo primeiro, adversário depois; dentro de cada jogador, ordem cronológica de posicionamento, independentemente do espaço.
- O gatilho é revalidado antes de cada armadilha. Armadilhas de redução continuam posicionadas se o dano pendente já chegou a zero. Armadilhas seguintes permanecem posicionadas se o ataque foi cancelado ou se o atacante foi destruído.
- Fúria e Protocolo verificam a declaração de ataque a uma criatura; Intervenção verifica a declaração de ataque direto. O ataque é considerado usado assim que declarado, inclusive se cancelado.
- Último Suspiro reage à destruição do defensor pelo ataque, se o atacante ainda estiver em campo. Causa 500 de dano à RES atual do atacante, com absorção pelos escudos. Pode destruí-lo. Sacrifícios de outros efeitos não são destruições em combate.
- Selo reage à ativação de magia adversária antes da resolução. Magia dimensional também pode ser anulada.
- Decisão experimental: se duas armadilhas reduzirem dano, cada uma só é consumida se ainda houver dano positivo; efeitos sequenciais respeitam a ordem de entrada.

## Resolução

Validação → pagamento/declaração → gatilhos prévios → resolução → destruições → gatilhos posteriores → resultado. Ao comprar com mão cheia, a fila de efeitos da magia suspende e continua após o descarte. Nenhuma ação incompatível é aceita durante essa pausa.

Se um Núcleo chegar a zero durante um ataque com Ruptura, os gatilhos posteriores ainda são executados. O resultado só é registrado após a conclusão da resolução. Caso uma tentativa de compra falhe, a derrota por esgotamento é registrada ao concluir a ação. Se efeitos futuros puderem provocar simultaneamente esgotamento e Núcleos zerados, a Dominação/Empate tem precedência.



## Habilidades de criaturas — 0.3

- A vitória continua sendo verificada após a resolução integral da ação. Gatilhos são ordenados primeiro pelo jogador ativo e depois pela ordem de entrada, inclusive entre criaturas e armadilhas no mesmo evento de destruição.
- Uma criatura com habilidades bloqueadas conserva atributos básicos e modificadores já aplicados. O bloqueio impede novas habilidades manuais, passivas, gatilhos e Ruptura até o Encerramento do próximo turno adversário. A restauração acontece após os gatilhos de Encerramento. Purificação remove o bloqueio como efeito negativo removível.
- Cura é limitada à resistência máxima. Escudos absorvem dano antes da resistência e do cálculo de excedente de Ruptura.
- Escudo Neural de Vektor persiste até ser consumido ou substituído pelo próximo Escudo Neural. O bloqueio de habilidade não desfaz o escudo previamente recebido.
- Tharok e Sylvara curam no Encerramento próprio, antes da expiração dos modificadores. Vaelthar recupera 500 após destruir uma inimiga com seu ataque.
- Fome de Almas reage a sacrifícios de outras aliadas e concede bônus permanente até duas vezes por instância no turno global. Descartes, destruição e Vazio não acionam essa habilidade.
- Legado Sombrio considera destruição causada por ataque ou por armadilha resolvida durante o combate. Dano de Descarga do Caos na Preparação não aciona Legado.
- Domínio das Ruínas ressuscita uma criatura própria de custo original até 3, sem pagamento adicional, uma vez por instância no turno próprio. O retorno ocupa espaço livre, reinicia atributos e modificadores, emite invocação e impede ataque no mesmo turno. Limites por instância daquele turno permanecem registrados. Nenhuma carta do Vazio pode retornar.
- Núcleo Energético é limitado a uma ativação por jogador por turno, inclusive se o ganho alcançar o limite de capacidade. Luz Restauradora cura até o teto do Núcleo.
- Interferência e Julgamento são escolhas opcionais do gatilho de invocação. Com alvos válidos, a resolução aguarda escolha ou dispensa. Sem alvos válidos, prossegue automaticamente.
- Julgamento considera resistência restante sem contar o escudo. O alvo vai diretamente ao Vazio, sem gatilhos de destruição ou sacrifício.
- Proteção Celestial de Seraphys reduz até 200, uma vez por turno global por instância, do dano de ataque inimigo recebido por outra criatura aliada. Barreira Celestial de Elytron aplica a mesma regra até 300. As proteções não são autoproteção, acumulam entre fontes elegíveis, respeitam bloqueios e não são consumidas quando não há dano positivo restante.
- Proteções são aplicadas após armadilhas e afinidade e antes de escudos. A sequência segue a ordem estável das fontes no campo; o dano de Ruptura usa o dano efetivo após reduções e escudos. Ataques diretos, Dano de Retorno e dano independente de magia, armadilha ou habilidade não são protegidos. A prévia considera apenas fontes visíveis e não modifica o estado.
- Canalização e Sintonia geram 1 Ressonância até o limite 10. Cada Nyxara presente e desbloqueada reage à primeira magia que conclui resolução com sucesso do proprietário no turno próprio. Magia anulada não consome esse primeiro sucesso.
- Descarga do Caos exige Preparação própria, 2 Ressonâncias e uma criatura inimiga válida. Limite de uma vez por instância no turno global. Ações inválidas não consomem Ressonância nem registram uso.
- O sistema geral de geração de Ressonância permanece pendente.


## Apresentação 0.3.1

O sistema visual mantém integralmente estas regras da versão 0.3.0. A inspeção é informativa e não participa da resolução de comandos.

## Afinidades naturais — 0.4.0

Primordial → Tecnológica → Arcana → Abissal → Celestial → Primordial. A vantagem acrescenta 15% apenas à base ofensiva, que cai para metade no empate. Aplique o bônus uma vez antes do arredondamento, das reduções e dos escudos. [Combate e retorno](RETURN_DAMAGE.md) detalha as três condições. Consulte [Faction Affinity](FACTION_AFFINITY.md) para regras, arquitetura, exemplos e Playtest 005.

## Tributos e Ressonância — 0.5.0

Ressonância individual de 0 a 10, acumulada entre turnos. Cada jogador recebe +1 por destruição inimiga pelo ataque, sacrifício voluntário autorizado, magia resolvida e armadilha resolvida, uma vez por categoria por turno global. Habilidades específicas mantêm seus próprios limites. Tributos utilizam criaturas elegíveis em ações autorizadas e enviam-nas às Ruínas. Consulte [Ressonância](RESONANCE_SYSTEM.md) e [Tributos](TRIBUTE_SYSTEM.md).

## Fusão Dimensional — 0.6.0

O catálogo possui 35 cartas únicas, com 25 Alpha 001 e dez híbridos Alpha 002. O Deck de Convergência local começa com os dez híbridos; pode ter de zero a dez, uma cópia por definição. Na fase de Convergência própria, pague 3 Essências e 2 Ressonâncias e utilize duas criaturas convencionais aliadas de facções exigidas e custo original ≥ 3. Os materiais vão às Ruínas como materiais, liberando posições. O híbrido entra com RES completa e sem modificadores herdados. Consulte [Convergência](CONVERGENCE_SYSTEM.md) e [Alpha 002](ALPHA_002.md).

## Deck Builder — 0.7.0

Menu, Meus Decks, editor de catálogo, filtros, estatísticas, persistência local, JSON e seleção dos dois jogadores. Deck principal de exatamente 20 cartas para duelo (até três cópias), Convergência de zero a dez (uma cópia). Rascunhos podem ser salvos. Consulte [Deck Builder](DECK_BUILDER.md), [formato Alpha](DECK_FORMAT_ALPHA.md) e [persistência](DECK_STORAGE.md).
