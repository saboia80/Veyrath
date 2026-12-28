# Arquitetura do áudio — 0.8.4b

## Caminho ativo dos efeitos

A raiz abre o contexto compartilhado, o controlador agenda as vozes e o cache decodifica o catálogo WAV sob demanda. Consulte o [registro oficial](SOUND_EFFECTS_REGISTRY.md) e a [medição](SOUND_EFFECTS_PERFORMANCE.md). A referência antiga a dois materiais sonoros foi substituída por um acionamento único e uma assinatura individual na revelação.

O motor continua independente da plataforma. O resultado tipado de uma transação bem-sucedida é entregue à fila visual. A apresentação mapeia eventos e tempos das animações para sinais curtos de identificador, atraso e limite. As entradas canceladas usam a categoria pública e o tipo de comando para distinguir magia e ataque. Compra e seleção de suporte oculto não consultam a identidade privada. O histórico continua exclusivamente informativo.

O componente raiz mantém um controlador por aplicação. O controlador só cria o AudioContext ao receber uma interação confiável com áudio habilitado. O estado suspenso pede ativação ao usuário e uma tentativa em andamento é compartilhada. O contexto fechado é descartado antes de recriar. Listeners e fontes são limpos ao desmontar. O efeito que programa a etapa da cinematográfica aguarda a confirmação da montagem em uma microtarefa cancelável para evitar a duplicação do StrictMode.

## Relógios de apresentação

As animações convencionais usam os tempos da fila na mesma solicitação de quadro que inicia os efeitos visuais. O Web Audio agenda os inícios em segundos relativos ao relógio do contexto. O ataque usa a preparação e a primeira colisão confirmada, e o retorno segue sua própria indicação. Os comandos válidos ainda produzem eventos sonoros se a apresentação visual estiver desligada. As ações rejeitadas produzem somente feedback de erro.

A Convergência usa ativação, fratura, revelação com assinatura e materialização no plano completo. O modo reduzido encurta a sequência e o modo desligado preserva a ativação convencional.

Cada grupo recebe um token. A limpeza invalida decodificações tardias e interrompe fontes pendentes. Pular encerra o grupo de etapa e desfaz o ganho temporário, sem reenviar o comando. Reinício, menu, aba oculta ou descarte invalidam a geração, encerram efeitos e removem referências. A perda de visibilidade suspende o contexto e pausa o fluxo musical. Ao voltar, o navegador pode exigir novo gesto.

## Recursos

Efeitos curtos usam AudioBufferSourceNode, buffer local ou arquivo decodificado. O cache de arquivos mantém até 24 resultados, no máximo seis carregamentos pendentes. O cache procedural mantém até 24 transientes. O controlador descarta um arquivo que chegue mais de 150 ms após o instante planejado. Erros de rede e decodificação permitem o provisório, com nova tentativa explícita. Ao encerrar, os nós são desconectados e requisições são abortadas.

O MusicPlayer usa HTMLAudioElement sob demanda e liga até dois fluxos ao mixer compartilhado por MediaElementAudioSourceNode. O controlador decide o tema ao entrar na arena. A transição de 1,2 s começa com a reprodução da faixa de destino. Consulte [ciclo de vida](MUSIC_LOOP_SYSTEM.md) e [ganhos](MUSIC_MIXING.md).

## Verificação reproduzível

Execute `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:audio` e `npm run test:visual`. A sonda da integração vive exclusivamente no Chrome de teste, mede nós que iniciam e terminam e observa a saída do compressor por AnalyserNode. O jogo não cria microfone, gravação ou telemetria.
