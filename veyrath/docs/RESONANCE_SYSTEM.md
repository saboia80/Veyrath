# Ressonância — Core Engine 0.5.0

Recurso individual, inicial e mínimo 0, máximo 10. A Renovação preserva o saldo. Não há transferência ou geração automática por turno.

| Categoria universal | Condição | Recompensa |
|---|---|---|
| Destruição em combate | Uma criatura elimina uma inimiga por ataque, inclusive por Dano de Retorno, após reduções e escudos | +1 para o jogador da criatura que eliminou |
| Sacrifício voluntário | Tributo de aliada autorizado concluído | +1 |
| Magia resolvida | Fila concluída, sem anulação, escolhas pendentes ou esgotamento | +1 |
| Armadilha resolvida | Reação elegível consumida e seus efeitos resolvidos | +1 |

Cada categoria pode ser utilizada uma vez por jogador por turno global, inclusive no turno adversário. Em destruição mútua, cada jogador pode receber a categoria universal de combate; habilidades de combate das criaturas destruídas são suprimidas. A primeira ocorrência elegível utiliza a categoria mesmo com saldo máximo; o histórico registra o ganho efetivo de zero nesse caso. Os controles são reiniciados para os dois jogadores na passagem do turno. Categorias e habilidades específicas são independentes.

## Interações e ordem de resolução

- Zyren gera +1 específico na invocação.
- Nyxara gera +1 específico na primeira magia bem-sucedida do turno próprio, além de +1 universal da magia.
- Zhaevor consome 2 antes da Descarga do Caos e causa 800 de dano, respeitando seu limite existente. Dano independente da habilidade não concede a categoria de combate.
- Pacto da Escuridão sacrifica a aliada durante a resolução e gera +1 pelo sacrifício. A habilidade de Vornek pode ser ativada nesse momento. A categoria de magia e Nyxara aguardam todas as compras e escolhas obrigatórias. Com ambas as habilidades em campo, Pacto pode totalizar +3 de Ressonância.
- Selo da Anulação gera +1 para quem controla a armadilha e impede a resolução da magia, inclusive o sacrifício do Pacto. Fluxo Dimensional gera apenas na ativação inicial resolvida.
- Afinidade, reduções, escudos e Ruptura mantêm sua resolução; a recompensa de combate decorre da destruição confirmada por dano de ataque. A Fúria da Floresta pode cancelar o ataque por destruição do atacante e gerar apenas a categoria de armadilha.
- Uma eliminação por Dano de Retorno recompensa o jogador da criatura sobrevivente que causou o retorno. O Dano de Retorno não recebe proteções de Seraphys/Elytron.
- Posicionamento de armadilha, ataque direto, descarte, Vazio e dano independente não concedem recompensa de combate ou sacrifício.

## Integridade

O módulo de recursos centraliza limites, consultas, pagamentos e histórico. As marcas de categoria usam o turno global e a identidade do jogador. O resolvedor clona o estado, valida comandos e retoma filas pendentes sem repetir efeitos já consumidos. A interface consulta o saldo e as marcas; não emite recompensas durante renderizações. Reiniciar cria uma partida limpa. As escolhas de ativação e os limites de habilidades permanecem sob controle do motor.

## Playtest 006

1. Conferir quatro categorias em um turno, repetir ações de cada categoria e observar o limite.
2. Resolver Pacto com Vornek e Nyxara, inclusive com oito cartas na mão.
3. Verificar Selo, armadilhas no turno adversário e ataque cancelado.
4. Destruir uma criatura por combate com escudo e Ruptura; comparar com dano independente.
5. Gerar saldo 10, gastar dois pontos com Zhaevor, verificar consumo e reset das categorias.
6. Inspecionar guia, histórico, privacidade das cartas e as quatro resoluções.
7. Medir velocidade de geração e consumo antes da futura Convergência.

A economia universal é experimental. A versão 0.5.0 não adiciona ações públicas de Tributo nem Convergências.

## Validação 0.5.0

- 154 testes Vitest aprovados; 136 cenários anteriores preservados e 18 novos. As expectativas dos dois cenários de Nyxara foram atualizadas para incluir a geração universal.
- Typecheck, lint e build aprovados.
- Chrome: guia, indicadores, privacidade, combate com afinidade, descarte e Selo da Anulação contra Fluxo Dimensional verificados em 1920×1080, 1600×900, 1366×768 e 1280×720.
- 32 combinações de mão com 1–8 cartas e campo completo; as 25 artes e 5 molduras foram decodificadas e os hashes dos 30 assets originais conferidos com o build.

Capturas do guia após uso de categoria: [1920×1080](screenshots/ressonancia-categorias-1920x1080.png), [1600×900](screenshots/ressonancia-categorias-1600x900.png), [1366×768](screenshots/ressonancia-categorias-1366x768.png) e [1280×720](screenshots/ressonancia-categorias-1280x720.png). [Indicadores durante o duelo](screenshots/ressonancia-campo-1366x768.png).

## Convergência — 0.6.0

A Fusão consome 2 Ressonâncias e 3 Essências na confirmação. Materiais não geram recompensa por sacrifício. Sylzhar gera 1 Ressonância específica ao destruir via ataque, Nexzhar gera 1 adicional na primeira magia bem-sucedida, Nhartron pode gerar recompensa pelo sacrifício voluntário e Vhorzeth/Aethyra consomem 2 por ativação elegível. Os limites universais continuam independentes.
