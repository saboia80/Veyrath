# Tributos — Core Engine 0.5.0

Tributo é o uso voluntário de uma criatura em ação autorizada. A única ação atual que utiliza essa infraestrutura é o Pacto da Escuridão, cujo alvo aliado é validado na ativação e cujo sacrifício ocorre após a janela de anulação da magia.

## Contrato interno

O módulo tribute.ts recebe ator, controlador autorizado, finalidade, identificadores únicos, quantidade exigida e eventual predicado de elegibilidade. A validação antecede qualquer movimentação e rejeita escolhas incompatíveis, alvos ausentes, duplicados, criaturas do controlador errado ou quantidade inválida. As criaturas são retiradas do campo e enviadas às Ruínas uma única vez.

| Finalidade | Destino | Gatilho de sacrifício | Recompensa universal |
|---|---|---|---|
| Sacrifício voluntário | Ruínas | Sim | +1 por turno |
| Sacrifício forçado | Ruínas | Sim | Nenhuma |
| Destruição em combate | Ruínas | Não | +1 ao atacante por turno |
| Destruição por efeito | Ruínas | Não | Nenhuma de combate |
| Descarte | Ruínas | Não | Nenhuma |
| Vazio | Vazio | Não | Nenhuma |
| Material de Convergência | Ruínas | Não | Nenhuma |

As reações existentes de morte em combate continuam respeitando seus gatilhos, inclusive a compatibilidade histórica de dano de armadilhas. O bônus universal de combate é concedido exclusivamente pelo resolvedor do ataque.

## Preparação futura

O contrato de 0.5.0 reservou dois materiais de custo original mínimo 3, pagamento de 3 Essências e 2 Ressonâncias. A versão 0.6.0 integra esses requisitos ao comando de Fusão. O consumo de materiais permanece distinto do sacrifício e não há comando público de sacrifício livre.

## Verificações

Validar tributo de aliada, alvo inválido, duplicidade, quantidade, ausência de escolhas incompatíveis, destino, sacrifício forçado, materiais e interação de Vornek. Pacto anulado não sacrifica e não gera Ressonância para o dono da magia.

## Materiais de Fusão — 0.6.0

O comando de Fusão valida fase própria, disponibilidade, pagamento, duas facções complementares, custo original ≥ 3, instâncias distintas convencionais e destino projetado. A infraestrutura payTribute recebe propósito convergenceMaterial; envia ambas às Ruínas, sem gatilho de sacrifício ou destruição e sem recompensa universal. Híbridos podem ser sacrificados por ações autorizadas comuns, porém são inelegíveis como materiais nesta versão. Despertar e Transcendência seguem reservados.
