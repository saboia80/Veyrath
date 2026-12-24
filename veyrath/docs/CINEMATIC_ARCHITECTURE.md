# Arquitetura cinematográfica — 0.8.3

A transação de Fusão emite um evento de Convergência com snapshots públicos de carta e posição dos dois materiais, carta resultante, destino, ATQ e RES. O resultado e o histórico são publicados pelo motor. O diário transitório entrega eventos apenas para ações bem-sucedidas. Identidades de mão, baralhos e suportes ocultos não fazem parte do evento.

A fila existente conserva a ordem dos lotes e usa o identificador monotônico para prevenir duplicação. O controlador escolhe um plano de acordo com preferências e tamanho do lote. Mede as coordenadas antes e depois da ação e monta a camada fixa durante aquele lote. Ao terminar ou pular, o controlador consome apenas os eventos de material e invocação representados, e devolve à fila os demais efeitos do lote. No modo desativado o planejador anterior ignora o metadado de Convergência e renderiza a invocação curta.

O componente usa CSS, SVG e imagens do registro oficial. Apenas materiais usados e resultado são solicitados, com fallback de imagem e sem pré-carregamento geral. Cada perfil tem até 18 partículas, limitadas pela preferência. A limpeza cancela os timers e remove o marcador temporário na carta real, restaura foco quando aplicável e não retransmite comandos ao motor.

Redimensionamento, mudança de política de movimento, perda de visibilidade, reinício e saída encerram as sequências obsoletas. Resultados de partida têm precedência sobre a apresentação. A camada fixa não altera a geometria da arena e só o botão de pular captura cliques. Escape respeita os diálogos do duelo.
