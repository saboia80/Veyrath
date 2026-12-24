# Dano de Retorno — 0.8.2

Se o ATQ atual da defensora superar o da atacante, o retorno é a diferença entre eles, mesmo se a defensora for destruída pelo ataque. Se os ATQs forem iguais, a defensora causa retorno igual ao próprio ATQ somente se sobreviver ao dano do ataque. O bônus de afinidade de 15%, as reduções do ataque principal e os escudos não alteram o valor do retorno; escudos absorvem o retorno antes da RES. Ataques diretos ao Núcleo e ataques cancelados não geram retorno.

O ataque original passa pelas reações elegíveis. Depois o motor calcula e aplica os dois danos, com absorção primeiro e perda de RES depois. Mesmo uma defensora destruída devolve a diferença. O retorno integra a mesma ação, sem declaração, afinidade adicional ou recursão. Ele pode destruir a atacante.

| Caso | Entrada | Resultado |
| --- | --- | --- |
| A | ATQ 800/1200, RES 1400/2000 | 800 na defesa e 400 de retorno. RES final 1000/1200 |
| B | Caso A com vantagem da atacante | 920 na defesa e 400 de retorno |
| C | ATQ 800/1200, RES 300/700 | Ambas nas Ruínas, gatilhos das duas suprimidos |
| D | Caso C com escudo atacante de 500 | Defesa destruída, atacante com 300 RES e 100 de escudo |
| E | Tharok/Zyren, ATQ 400/400, RES 600/500 | Zyren sobrevive com 100 RES; recebe 400 de retorno e Tharok fica com 200 RES |
| F | ATQ 400/400, RES atacante/defensora 600/300 | Defensora destruída; sem retorno ao atacante |

A destruição mútua suprime as habilidades desencadeadas pelas duas criaturas, incluindo Legado Sombrio, Predador Ancestral, Predação Corrompida, Predação Etérea, Redenção Sombria e Ruptura quando aplicáveis. Preserva efeitos previamente executados, o fluxo de reações externas, a recompensa universal de Ressonância por eliminação e a verificação de vitória ao final da ação. Último Suspiro exige um atacante sobrevivente e uma aliada destruída pelo ataque adversário. Um Protocolo de Emergência elegível reduz o golpe original. No Alpha atual, nenhuma armadilha tem condição explícita de redução ou cancelamento de retorno. Proteger a RES da atacante contra o retorno é função dos escudos neste catálogo. Armadilhas de declaração, ataque direto e magia preservam seus gatilhos.

**Decisão do proprietário** — se apenas a atacante morre pelo retorno, a defensora mantém a ativação preexistente de habilidades de eliminação, como Predação Etérea. Vale mesmo com o texto impresso que descreve eliminação pelo próprio ataque. A exceção não transforma o retorno em declaração de ataque para armadilhas.

## Auditoria

A baseline já calculava a diferença de ATQ e absorvia o retorno com escudos. As mortes eram enfileiradas sem uma marca de supressão, o que permitia Legado Sombrio e Ruptura na destruição mútua. O mesmo caminho também podia verificar Último Suspiro contra uma defensora sobrevivente. A 0.8.2 determina ambas as mortes antes de enfileirar reações, separa a procedência da morte e preserva a ordem determinística dos efeitos elegíveis. Os testes anteriores de combate mantiveram todas as expectativas.
