# Performance medida — 0.8.4b

Use Chrome local. A automação configura um perfil temporário, usa headless com GPU desativada e observa eventos de Web Audio pelo protocolo DevTools. As sondas são exclusivas da página de teste. O script de produção usa preview do build. O ensaio de duelo usa Vite local, React StrictMode, estado preparado, cálculo real e comandos da interface. A resolução do ensaio prolongado é 1366 × 768.

## Amostras curtas

Na verificação de áudio com efeitos em 1366 × 768 a 1× e intensidade média, foram 706 intervalos em 11,80 s, p50 de 16,7 ms e p95 de 16,8 ms. O pico foi de três vozes, com 23 inícios e 23 términos. A sonda após o compressor mediu amplitude máxima de 0,1192. A leitura de heap ao fim foi 27.444.469 bytes. A amostra silenciada teve 581 intervalos em 9,68 s, p50 de 16,7 ms, p95 de 16,8 ms e 29.844.951 bytes de heap. O silêncio integral começou com zero contextos. Essas amostras medem cenários diferentes de duração e coleta de lixo.

No menu de produção a instrumentação observou zero WAV antes do gesto e quatro cargas iniciais, somando 975.776 bytes de buffers decodificados no contexto de teste. O exercício explícito de diagnóstico decodificou 60 de 60 no build e outros 60 em desenvolvimento. A leitura sequencial no cache real chegou a 24 entradas e encerrou com zero. A maior diferença de duração no primeiro lote foi de 0,019 ms. O p95 de decodificação nesse lote foi 4,2 ms. O total de bytes decodificados é cumulativo. O tempo de decodificação exclui rede, espera de marcador e saída do dispositivo.

## Conferência de reprodução

O Chrome headless abriu o menu de produção após o build. Na matriz em desenvolvimento, os 60 arquivos foram lidos pelo cache real e as mesmas URLs passaram por uma varredura de agendamento no AudioController. Os 60 IDs emitiram vozes com buffers oficiais e terminaram com zero conexões de efeitos. A diferença máxima em desenvolvimento foi de 0,019 ms na duração decodificada. A gravação do último lote de 60 WAV distintos apresentou p95 de 4 ms. O cache encerrou com zero entradas depois do descarte. O cache cheio foi exercitado em um ensaio separado da navegação normal.

A preparação dos quatro efeitos compartilhados foi antecipada para abertura do painel de Convergência e a assinatura entrou na seleção da receita. A matriz final confirmou os cinco marcadores de áudio com WAV oficiais em cada resolução. Na repetição de 1600 × 900 houve um substituto em uma interação fora da apresentação dos marcadores principais. A redução de ganho retornou ao valor inicial nos quatro casos medidos. A avaliação de timbre e impacto fica para a escuta em dispositivo.

## Sessão prolongada

O ensaio de `npm run bench:sfx` alterna apresentação completa e botão de pular. Após a Fusão, o jogador ataca com outra criatura, ajusta o volume por evento de preferência e reinicia. Ao final, o script executa três retornos ao menu. Um ensaio anterior foi interrompido depois de 45 ciclos porque o contador da sonda só observava o evento de término. A segunda captura prolongada gerou amostras parciais. A tabela abaixo usa a execução final com log persistido. A repetição contabiliza as fontes ligadas ao grafo e retira cada nó em ended ou disconnect, conforme o que ocorrer primeiro.

A execução de 608,018 segundos completou 59 rodadas de cenário com Fusão e combate no mesmo documento. A medição do navegador cobriu 608,019 s e 36.479 intervalos entre quadros. O valor médio foi 60,00 quadros por segundo, com mediana de 16,70 ms e p95 de 16,70 ms.

| Indicador | Leitura |
|---|---|
| AudioContext no duelo | 1 |
| Fluxos musicais simultâneos, máximo e final | 2 e 1 |
| Vozes de efeitos, máximo e final | 6 e 0 |
| Disparos observados | 1117 |
| Erros de decodificação de WAV | 0 |
| WAV distintos / pedidos / decodificações | 21 / 21 / 21 |
| Amostras decodificadas em float, bytes acumulados | 9.674.152 |
| Decodificação p95 | 11,40 ms |
| Sinais procedurais de reserva | 4 de 1117 (0,36%) |
| Heap JS inicial e final | 10.249.185 → 39.938.879 bytes |
| Ocorrências da OST | 0 erros |

| Ciclos | Segundos | Ativas no intervalo | Decodificadas | Requisições | Reserva acumulada |
|---:|---:|---:|---:|---:|---:|
| 5 | 53,8 | 0 | 21 | 21 | 4 |
| 10 | 103,6 | 0 | 21 | 21 | 4 |
| 15 | 156,1 | 0 | 21 | 21 | 4 |
| 20 | 205,8 | 0 | 21 | 21 | 4 |
| 25 | 258,2 | 0 | 21 | 21 | 4 |
| 30 | 307,9 | 0 | 21 | 21 | 4 |
| 35 | 360,2 | 0 | 21 | 21 | 4 |
| 40 | 409,9 | 0 | 21 | 21 | 4 |
| 45 | 462,2 | 0 | 21 | 21 | 4 |
| 50 | 511,9 | 0 | 21 | 21 | 4 |
| 55 | 564,1 | 0 | 21 | 21 | 4 |

O medidor inicia junto com a sessão e encerra antes dos três retornos ao menu. As trocas de configuração usam o armazenamento do perfil de teste, simulando outra aba. O pico de fontes sonoras é independente do pico de streams musicais. As leituras de heap incluem a lista de vozes registrada para diagnóstico. O número de requisições estabilizado é consistente com o reaproveitamento de buffers no cenário. A primeira abertura da máquina sob carga ultrapassou a janela curta de algumas vozes. O substituto procedimental foi acionado antes da conclusão das leituras.


Os indicadores de memória de JavaScript incluem a instrumentação. O contador de buffers usa os endereços requisitados e a quantidade de decodificações. A sonda confirma limpeza das fontes conectadas. Um ensaio headless permite observar regressões na máquina medida. A avaliação de latência física, conforto e mixagem final depende da saída real durante o Playtest 017.
