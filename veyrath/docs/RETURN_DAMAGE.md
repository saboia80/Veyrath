# Combat System 2.0 — Dano de Retorno · 0.9.0d.1

Use o ATQ atual de cada criatura com os modificadores ativos. Compare os dois valores antes da afinidade. A comparação fixa o par de danos do confronto.

| Condição da atacante | Dano ofensivo base | Dano de Retorno |
|---|---:|---:|
| ATQ maior · Superioridade ofensiva | 100% do ATQ da atacante | 0 |
| ATQ menor · Contra-ataque integral | 100% do ATQ da atacante | 100% do ATQ da defensora |
| ATQ igual · Choque de Forças | 50% do ATQ da atacante | 50% do ATQ da defensora |

A vantagem de afinidade acrescenta 15% uma única vez sobre a base ofensiva. A vulnerabilidade não impõe penalidade. O retorno usa exclusivamente a coluna da direita, inclusive se o dano ofensivo destruir a defensora. Para cada direção, arredonde o resultado ao inteiro mais próximo, com 0,5 para cima. Num empate de 7 ATQ com vantagem, 3,5 × 1,15 = 4,025 resulta em 4 de ataque e 3,5 resulta em 4 de retorno. Escudos e reduções vêm depois.

## Resolução efetiva

1. Verificar fase, turno, elegibilidade, alvo e restrições. Um ataque direto ao Núcleo usa o ATQ atual, sem afinidade nem retorno.
2. Reservar o ataque e propor o dano ofensivo para as armadilhas. Resolver as reações elegíveis e revalidar a presença das criaturas. Um ataque cancelado ou sem participante termina antes dos danos do confronto.
3. Aplicar ao dano ofensivo as reduções elegíveis e as proteções públicas de criaturas, depois o escudo da defensora. Conservar a RES perdida e o excesso real.
4. Aplicar uma única vez o retorno já calculado ao escudo e à RES da atacante. A defensora ainda ocupa seu espaço durante essa operação. O retorno não abre uma segunda declaração.
5. Fixar as duas destruições antes das remoções, retirar as criaturas e conceder a Ressonância universal pelas eliminações elegíveis. Suprimir os gatilhos de combate de ambas em destruição mútua.
6. Resolver Ruptura apenas com defensora destruída, atacante viva, habilidade disponível e excedente positivo. Depois, processar as reações e verificar o resultado da ação. Uma redução de dano preserva a comparação de ATQ. Um modificador de ATQ ativo entra na comparação.

## Ruptura e vitória

Exemplo com a atacante sobrevivente e Ruptura ativa: 2.400 ATQ com vantagem resulta em 2.760 de dano. Uma redução de 800 e um escudo de 400 deixam 1.560 contra 1.000 de RES. Os 560 excedentes atingem o Núcleo uma vez. Se a atacante também morrer na troca, o excedente é suprimido. O motor verifica vitória no fechamento da ação, depois das reações elegíveis.

## Exemplos para o Playtest 026

Todos os valores de RES são os imediatamente posteriores à troca, antes das habilidades posteriores.

| Caso | ATQ atacante / defensora | RES inicial | Condição | Ofensivo / retorno | RES final |
|---|---|---|---|---|---|
| A | 2200 / 2400 | 2600 / 2200 | Neutra | 2200 / 2400 | 200 / destruída |
| B | 2400 / 2400 | 2600 / 2200 | Choque de Forças | 1200 / 1200 | 1400 / 1000 |
| C | 2400 / 2400 | 2600 / 2200 | Choque de Forças com vantagem | 1380 / 1200 | 1400 / 820 |
| D | 2401 / 2400 | 2600 / 2200 | Neutra | 2401 / 0 | 2600 / destruída |
| E | 800 / 1200 | 300 / 700 | Ambos os golpes letais | 800 / 1200 | Ambas destruídas |
| F | 800 / 1200 | 300 / 700 | Escudo atacante 1300 | 800 / 1200 | 300 e 100 de escudo / destruída |

## Reações preservadas

A destruição mútua suprime as habilidades desencadeadas pelas duas criaturas, incluindo Legado Sombrio, Predador Ancestral, Predação Corrompida, Predação Etérea, Redenção Sombria e Ruptura quando aplicáveis. Preserva efeitos previamente executados, o fluxo de reações externas, a recompensa universal de Ressonância por eliminação e a verificação de vitória ao final da ação. Último Suspiro exige um atacante sobrevivente e uma aliada destruída pelo ataque adversário. Um Protocolo de Emergência elegível reduz o golpe original. No Alpha atual, nenhuma armadilha tem condição explícita de redução ou cancelamento de retorno. Proteger a RES da atacante contra o retorno é função dos escudos neste catálogo. Armadilhas de declaração, ataque direto e magia preservam seus gatilhos.

**Decisão do proprietário** — se apenas a atacante morre pelo retorno, a defensora mantém a ativação preexistente de habilidades de eliminação, como Predação Etérea. Vale mesmo com o texto impresso que descreve eliminação pelo próprio ataque. A exceção não transforma o retorno em declaração de ataque para armadilhas.

## Previsão e comparação

A prévia indica as RES logo após o impacto, antes dos efeitos desencadeados. Ela considera o escudo de cada criatura e os protetores públicos. Armadilhas ocultas podem alterar o desfecho confirmado. As Crônicas mostram a condição, os valores propostos, as reduções e a perda real. Uma reação posterior pode recuperar RES ou eliminar outra criatura.

Na avaliação local, os quatro perfis calculam a mesma troca usando os atributos observados. As penalidades já existentes de perda da própria criatura, o custo de perder RES quando sobrevive e a vantagem de eliminar uma ameaça variam conforme o perfil. A IA continua estimando limites de uso desconhecidos das proteções e risco de respostas ocultas.

### Limites e impacto no balanceamento

O ATQ inferior expõe a atacante ao retorno integral. Observe se a pressão por remoção, escudos e modificadores que ultrapassam o ATQ adversário aumenta. Em empates, a meia troca favorece o acúmulo de dano e pode prolongar os duelos. A habilidade que altera a RES depois da troca pode mudar a RES final vista em campo. O catálogo atual mantém os ATQs estáveis durante as reações prévias. Uma futura reação que os altere durante a declaração precisará definir quando refazer a comparação.

## Playtest 026 · aguardando validação manual

- [ ] Repetir A–D, conferir prévia, indicador de ataque e Crônicas.
- [ ] Repetir E–F com e sem escudo e observar as duas zonas de destino, Ressonância e gatilhos.
- [ ] Combinar vantagem com um modificador que muda a comparação e repetir com ATQ ímpar.
- [ ] Testar cancelamento, Último Suspiro, Ruptura, dano direto e vitória por excedente.
- [ ] Usar os quatro níveis para comparar a seleção de alvos. Anotar se a IA evita trocas lucrativas ou insiste em perder criaturas.
- [ ] Registrar duração dos duelos, persistência de criaturas de ATQ igual, frequência de destruição mútua e letalidade de Ruptura.
