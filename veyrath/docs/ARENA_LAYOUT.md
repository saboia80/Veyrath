# Layout da arena

## Composição

A arena é composta por três regiões de jogo na ordem visual do duelo:

1. Campo do adversário, com status do jogador, zonas de criatura, suportes e zonas auxiliares.
2. Zona Dimensional compartilhada, centralizada entre os campos.
3. Campo do jogador ativo, com os mesmos tipos de zona e recursos próprios.

O cabeçalho apresenta a identidade do Santuário e os atalhos de afinidade, Ressonância e reinício. A barra de fases exibe turno, jogador, fase ativa, as seis etapas e os comandos de avanço. O histórico fica separado da área de jogo, inicia recolhido e pode ser consultado durante a partida.

Cada campo mantém cinco zonas de criatura e três zonas de suporte. As zonas auxiliares mostram Baralho, Ruínas, Vazio e Convergência. Somente o jogador ativo recebe o controle da Convergência; a zona adversária permanece sem contagem.

## Adaptação à tela

O layout usa a altura e a largura disponíveis para manter campos, cartas e mão dentro da janela, sem rolagem global no cenário de duelo validado. Grades, limites de tamanho e espaçamento se ajustam progressivamente; a tela estreita prioriza os controles e as cartas sem remover zonas do estado visual.

O roteiro visual valida 1920×1080, 1600×900, 1366×768 e 1280×720, além de mãos com uma a oito cartas. As artes oficiais mantêm a proporção; o conteúdo não é recortado para caber nas cartas.

## Estados

As zonas de criatura recebem estados `empty`, `ready`, `new`, `used`, `selected`, `target`, `blocked` ou `occupied`. Zonas de suporte indicam ocupação. O estado visual é derivado do mesmo estado e das mesmas validações usados pelo duelo; não cria caminhos alternativos para a engine.

Consulte [redesign](BATTLEFIELD_REDESIGN.md) e [interface](BATTLEFIELD_UI.md).
