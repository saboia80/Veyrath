# Mixer — 0.8.4b

## Ganhos da 0.8.4b

A tabela de [ganhos dos 60 efeitos](SOUND_EFFECTS_MIXING.md) precede os volumes dos canais. O arquivo de resultado é roteado para Combate.

| Canal | Inicial | Conteúdo |
|---|---:|---|
| Geral | 80% | Ganho de toda a saída |
| Música | 45% | Streams e transições |
| Interface | 65% | Navegação e seleção |
| Combate | 75% | Facções, cartas, fases, recursos e desfecho |
| Convergência | 85% | Materiais, marcadores, híbridos e materialização |

Cada fonte passa pelo envelope local, ganho do canal e ganho geral. Música passa por uma etapa adicional de atenuação antes da soma. O ganho efetivo é o produto dos ganhos normalizados. A atenuação a −6 dB é absoluta, com entrada em 120 ms e restauração em 360 ms. O mute e os volumes são independentes da atenuação. Os demais ajustes usam rampas de 25 ms e a saída passa pelo compressor.

O limite inicial é de dez vozes simultâneas de efeitos, incluindo as agendadas. Esse teto acomoda os dois materiais e os indicadores de um combate sem multiplicar fontes por carta. A prioridade protege cancelamentos, retorno, destruição simultânea e Convergência. Em saturação, uma voz prioritária pode substituir a menos importante. O intervalo para navegação é 135 ms, outras ações de interface 65 ms e combate 32 ms por identificador e grupo. Movimento do mouse não dispara sons.

Os cinco deslizadores aceitam 0–100%. Silenciar conserva os valores. Música e efeitos têm chaves independentes. Restaurar áudio restaura apenas essa seção. O armazenamento usa `veyrath.audio.v1`, com validação de campos e padrões para dados parciais. Falhas de gravação preservam os valores da sessão. As preferências visuais usam a chave anterior e permanecem independentes.
