# Mapeamento de eventos — 0.8.4b

A aplicação despacha sinais só para comandos aceitos. Quando o jogo rejeita um comando, o controlador recebe a indicação de erro. A lista abaixo descreve a apresentação, sem ler textos do histórico.

| Evento confirmado | Reprodução |
|---|---|
| Interface | Selecionar carta, clicar, confirmar, cancelar, erro e painel. O ouvinte de captura resolve o controle mais próximo e ignora controles desativados, hover e opções de áudio. Ações de jogo usam a resposta do comando. |
| Último marcador de fase do lote | Um sinal de turno se o número mudou, caso contrário um sinal de fase. |
| Compra e descarte | Compra segue o verso com o tempo do cue. A troca obrigatória válida recebe descarte e compra, preservando a identidade oculta. |
| Invocação | Invocação comum mais assinatura da facção 35 ms depois. Retorno confirmado usa ressurreição. Materiais de fusão ficam fora das destruições. |
| Ataque | Preparação no marcador de ataque e impacto ou direto no primeiro acerto correspondente após o ataque. Um cancelamento suprime a ação de sucesso. O indicador de retorno usa a própria janela e requer perda efetiva. |
| Escudo | A absorção parcial aciona absorver. A última camada consumida seleciona quebra. As duas situações admitem proteção parcial do restante do golpe. |
| Ruptura | O marcador opcional acompanha somente a perda efetiva de Núcleo produzida pelo ramo de excesso. Um ataque direto ou um dano comum ao Núcleo não recebe esse marcador. |
| Saída do campo | Destruição comum, destruição mútua uma vez, sacrifício voluntário ou forçado, e Vazio, conforme o motivo. |
| Efeito público | Magia, dimensão, armadilha revelada, habilidade confirmada, bloqueio e anulação. O ID da fonte da habilidade identifica a facção elegível, inclusive depois de a criatura deixar o campo. Criaturas híbridas não acionam duas facções. |
| Alteração efetiva | Cura, aumento e redução de atributo, ganho e consumo de Essência e de Ressonância. O filtro agrupa mudanças de mesmo tipo e sentido em 175 ms. |
| Resultado | A confirmação do resultado encerra o tema da batalha e ativa a revelação curta. O sinal neutro começa em 1 s. Menu e reinício cancelam a continuação pendente. Empates e ambos os vencedores locais têm a mesma política. |

O motor já registrava compra, posição, destruição, ataque, absorção, retorno, efeitos e variações. Foram acrescentados somente campos opcionais de apresentação em eventos públicos para a última camada de escudo, causa Ruptura e fonte de habilidade. A escolha de alvo, o descarte, as regras de recursos, os valores de dano e as condições de vitória permanecem no motor.

## Assinaturas e janelas

O plano visual determina quatro janelas em 0%, 20%, 45% e 80% da duração real. A referência de 3,6 s corresponde a 0, 720, 1620 e 2880 ms. As durações do catálogo variam. A revelação compartilha a janela com uma assinatura. A ativação usa um único WAV comum. O modo reduzido e a preferência de movimento reduzido omitem a fratura e a camada comum de revelação. Cada voz respeita a duração do marcador, a velocidade e a intensidade do plano. A apresentação desativada usa apenas a ativação breve da Fusão e os eventos públicos remanescentes. A limpeza de etapa invalida tanto a reprodução quanto a resolução assíncrona.

| ID | Definição do catálogo | Arquivo entregue |
|---|---|---|
| alpha-026 | Morvath, Dragão Corrompido | sfx-convergence-morvath.wav |
| alpha-027 | Vaeltron, Titã Biomecânico | sfx-convergence-vaeltron.wav |
| alpha-028 | Aelgor, Guardião da Criação | sfx-convergence-aelgor.wav |
| alpha-029 | Sylzhar, Dragão do Éter | sfx-convergence-sylzhar.wav |
| alpha-030 | Nhartron, Máquina Profana | sfx-convergence-nhartron.wav |
| alpha-031 | Azrael, Divindade Caída | sfx-convergence-azrael.wav |
| alpha-032 | Vhorzeth, Feiticeiro Proibido | sfx-convergence-vhorzeth.wav |
| alpha-033 | Elytron, Serafim Mecânico | sfx-convergence-elytron.wav |
| alpha-034 | Nexzhar, Inteligência Arcana | sfx-convergence-nexzhar.wav |
| alpha-035 | Aethyra, Deusa da Ressonância | sfx-convergence-aethyra.wav |

Os nomes do catálogo continuam oficiais. As variantes de grafia seguem o identificador e o nome de arquivo fornecidos pelo proprietário.

| Gatilho | Arquivo relativo a src/audio/sfx |
|---|---|
| hybrid | Convergence/sfx-convergence-activation.wav |
| alpha-028 | Convergence/sfx-convergence-aelgor.wav |
| alpha-035 | Convergence/sfx-convergence-aethyra.wav |
| alpha-031 | Convergence/sfx-convergence-azrael.wav |
| alpha-033 | Convergence/sfx-convergence-elytron.wav |
| fracture | Convergence/sfx-convergence-fracture.wav |
| materialize | Convergence/sfx-convergence-materialize.wav |
| alpha-026 | Convergence/sfx-convergence-morvath.wav |
| alpha-034 | Convergence/sfx-convergence-nexzhar.wav |
| alpha-030 | Convergence/sfx-convergence-nhartron.wav |
| reveal | Convergence/sfx-convergence-reveal.wav |
| alpha-029 | Convergence/sfx-convergence-sylzhar.wav |
| alpha-027 | Convergence/sfx-convergence-vaeltron.wav |
| alpha-032 | Convergence/sfx-convergence-vhorzeth.wav |
| skill-Abissal | Factions/Abissal/sfx-faction-abyssal-ability.wav |
| Abissal | Factions/Abissal/sfx-faction-abyssal-summon.wav |
| skill-Arcana | Factions/Arcana/sfx-faction-arcane-ability.wav |
| Arcana | Factions/Arcana/sfx-faction-arcane-summon.wav |
| skill-Celestial | Factions/Celestial/sfx-faction-celestial-ability.wav |
| Celestial | Factions/Celestial/sfx-faction-celestial-summon.wav |
| skill-Primordial | Factions/Primordial/sfx-faction-primordial-ability.wav |
| Primordial | Factions/Primordial/sfx-faction-primordial-summon.wav |
| skill-Tecnológica | Factions/Tecnológica/sfx-faction-technological-ability.wav |
| Tecnológica | Factions/Tecnológica/sfx-faction-technological-summon.wav |
