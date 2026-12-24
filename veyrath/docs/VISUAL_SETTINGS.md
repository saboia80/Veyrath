# Configurações de apresentação — 0.8.1a

## Áudio — 0.8.4

O [mixer de cinco canais](AUDIO_MIXER.md) persiste o áudio em uma chave própria.

## Preferências da 0.8.3

A versão 0.8.3 integra o [sistema cinematográfico](CINEMATIC_SETTINGS.md) à apresentação de Fusões confirmadas.

localStorage usa veyrath.visual.v1, separado do armazenamento de decks. Schema 1: ambient boolean, reducedMotion boolean, intensity low/medium/high. Padrões: animações ligadas, redução manual desligada e intensidade média.

A intensidade altera opacidade da nebulosidade, aura e partículas no menu e do ambiente da arena; baixa reduz a quantidade visível de partículas. A preferência reduzida manual ou prefers-reduced-motion do sistema suspende movimentos. A aba oculta pausa animações por visibilitychange. Listeners de visibilitychange e matchMedia são removidos no desmontar. A configuração de redução também desativa transições nas telas de navegação e na arena através de CSS. Alterações são gravadas imediatamente e Restaurar padrões grava os valores iniciais. Dados inválidos são preservados até uma escolha explícita e exibem mensagem de falha, com padrões em memória.

Os controles afetam apenas apresentação e não modificam decks, regras ou estado de partida. Preferências persistem após recarga no mesmo perfil e origem. Não se estima FPS sem benchmark; o cenário usa transform/opacity, apenas 24 partículas CSS, SVG estático e sem dependências adicionais.
