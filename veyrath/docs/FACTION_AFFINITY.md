# VEYRATH — Afinidade de facções 0.4.0

| Atacante | Vantagem sobre | Vulnerável a |
|---|---|---|
| Primordial | Tecnológica | Celestial |
| Tecnológica | Arcana | Primordial |
| Arcana | Abissal | Tecnológica |
| Abissal | Celestial | Arcana |
| Celestial | Primordial | Abissal |

## Regras e fórmula

Dano proposto = arredondar(ATQ atual × 115/100) quando há vantagem natural. Nas demais relações o dano é o ATQ atual. Desvantagem, mesma facção e relações neutras não recebem penalidade. O bônus é aplicado somente ao ataque entre criaturas e não altera atributos nem custos. Se a criatura atacada tiver ATQ atual maior, a atacante recebe dano igual à diferença entre os ATQs; se os ATQs forem iguais, a defensora sobrevivente causa dano de retorno igual ao próprio ATQ. Escudos absorvem o retorno antes da resistência. Ataques diretos, dano de efeitos independentes, magias, armadilhas, habilidades, sacrifício, destruição direta e Vazio seguem as regras existentes.

## Resolução

1. Validação de fase, atacante e alvo.
2. Determinação do ataque atual e dano proposto por afinidade. A proposta é necessária para avaliar corretamente reduções das armadilhas na ordem preexistente.
3. Gatilhos prévios e revalidação de cada reação. Se o atacante for destruído ou o ataque cancelado, a resolução termina.
4. Registro da afinidade sobrevivente e das reduções; absorção por escudos, aplicação do dano e destruição. ATQ superior do defensor causa retorno pela diferença, mesmo se ele for destruído; ATQ igual causa retorno igual ao ATQ do defensor apenas se ele sobreviver ao dano aplicado.
5. Ruptura transfere apenas o excedente da resistência após escudos e reduções. Habilidades e gatilhos posteriores, condições de vitória e prioridades permanecem conforme as regras do motor.

As armadilhas atuais de ataque não alteram o ATQ do atacante durante os gatilhos prévios. Uma futura reação com essa capacidade exigirá recalcular a proposta no momento apropriado sem duplicar o bônus ou alterar a prioridade das reduções.

## Exemplos

- Malzeth (1200 ATQ, Abissal) ataca Seraphys (1500 RES, Celestial): 1380 de dano, 120 RES restante.
- Vaelthar (2400 ATQ, Primordial) contra Omega Kryon (Tecnológica): 2760 de dano. Sobrecarga Neural eleva ATQ atual a 3000 e dano a 3450.
- Vaelthar contra Omega com 1000 RES e escudo de 400, após Protocolo de Emergência: 2760 − 800 − 400 = 1560; destruição e 560 de Ruptura no Núcleo.
- Fúria da Floresta pode destruir Tharok antes de atingir KRX-01. Nenhum dano de ataque é aplicado.
- Descarga do Caos mantém 800 de dano mesmo contra uma criatura Abissal.

## Arquitetura e interface

`src/engine/rules/affinity.ts` contém a configuração tipada e funções puras de relação, perfil e dano. `src/engine/combat/preview.ts` compartilha a lógica entre combate e estimativas usando somente criaturas visíveis. O React exibe relação e dano nos alvos, estimativas detalhadas na prévia e histórico lateral, perfis na inspeção e na prévia. O guia é aberto pelo cabeçalho e não altera a partida. O resultado estimado pode mudar devido a reações ocultas; a prévia não acessa essas reações.

O módulo aceita uma facção ou uma lista. Se duas vantagens coincidirem, o bônus ocorre uma vez. Em uma hipotética relação mista, vantagem ofensiva prevalece para o cálculo; vulnerabilidades múltiplas de híbridos serão formalizadas em versão posterior. Na versão 0.4.0, o catálogo ainda tinha uma facção por carta; o suporte a híbridos foi acrescentado em 0.6.0.

## Playtest 005

1. Exercitar as cinco vantagens com criaturas de cada facção.
2. Comparar ataque neutro, vulnerável e mesma facção.
3. Aplicar Sobrecarga Neural e observar estimativa e histórico.
4. Conferir Protocolo, Fúria da Floresta, escudo e Ruptura.
5. Comparar prévia com dano real sem efeitos ocultos e com armadilhas ocultas.
6. Conferir guia, lupa, botão direito, prévia e mão cheia em 1920 × 1080 e 1366 × 768.
7. Avaliar se +15% proporciona decisões táticas adequadas; registrar frequência de vantagens, dano excedente e percepção de cada facção antes de qualquer ajuste de balanceamento.

## Validação da versão

- 136 testes Vitest aprovados, incluindo os 89 cenários existentes e 47 novos testes. Dois resultados numéricos anteriores foram ajustados pelo novo bônus (Malzeth contra Seraphys e Ruptura de Vaelthar).
- Typecheck, lint e build de produção aprovados.
- Integração Chrome: vantagem real de Aelion (300 ATQ, Celestial) contra Tharok (Primordial, 600 RES), estimativa de 345 de dano e 255 RES restante; seleção de alvo, consulta de perfil e interação sem mutações, guia e descarte obrigatório.
- 1920×1080, 1600×900, 1366×768 e 1280×720; 32 combinações de mão com 1–8 cartas, 10 criaturas e 6 suportes no campo preenchido.
- 25 artes e 5 molduras decodificadas, SHA-256 idêntico entre os originais e o build.

Capturas: [vantagem 1920×1080](screenshots/afinidade-1920x1080.png), [1600×900](screenshots/afinidade-1600x900.png), [1366×768](screenshots/afinidade-1366x768.png), [1280×720](screenshots/afinidade-1280x720.png), [guia](screenshots/guia-afinidades-1920x1080.png).

## Afinidades híbridas — 0.6.0

Cada híbrido tem duas facções. Existe vantagem quando qualquer facção atacante tem vantagem sobre qualquer facção defensora; o multiplicador ocorre apenas uma vez, inclusive quando duas relações são favoráveis. A vulnerabilidade simultânea é exibida na estimativa sem penalidade. Morvath (Primordial/Abissal) tem vantagem contra Tecnológica/Celestial e vulnerabilidade a Celestial/Arcana. 2400 ATQ × 1,15 = 2760; nenhum bônus de ataque direto.

## Proteções de criaturas — 0.8.5d

Seraphys reduz até 200 e Elytron até 300 do dano de um ataque inimigo contra outra criatura aliada. Cada instância pode proteger uma vez por turno global; fontes distintas podem proteger umas às outras e suas reduções se acumulam. Habilidades bloqueadas não protegem. A ordem estável do campo decide a sequência; fontes desnecessárias não consomem o limite.

Na resolução real, as proteções são aplicadas depois das armadilhas e do cálculo de afinidade, antes dos escudos. A Ruptura considera o dano efetivo depois de proteções, reduções e escudos. Não se aplicam a ataques diretos, Dano de Retorno nem dano independente. A prévia usa apenas criaturas visíveis e não altera o estado; armadilhas ocultas ainda podem mudar o resultado.
