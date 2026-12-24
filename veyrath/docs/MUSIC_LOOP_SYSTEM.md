# Reprodução e transições — 0.8.4a

O registro Vite resolve as URLs locais. O primeiro gesto válido libera um AudioContext compartilhado. O controlador abre mídia sob demanda e deixa o cache HTTP a cargo do navegador. Cada HTMLAudioElement passa por uma fonte Web Audio e um ganho próprio. A aplicação persiste somente preferências de áudio.

## Janelas de sobreposição

| Tema | Segundos antes do fim |
|---|---:|
| music-main-menu | 1.65 |
| music-preparation | 1.65 |
| music-battle-01 | 1.45 |
| music-battle-02 | 2.1 |

A notificação timeupdate abre uma segunda leitura desde o início dentro da janela, com mais de 280 ms de cauda disponível. A rampa linear usa o tempo restante menos 45 ms, limitado pela janela, com mínimo de 80 ms. O loop nativo cobre atrasos e falha ao abrir a segunda leitura. As duas faixas de resultado usam ended e ficam marcadas como concluídas até a mudança de contexto. A avaliação de pulso musical, cliques e emendas pertence ao Playtest 016.

## Mudanças de contexto

A entrada leva 1 s, a saída 800 ms e a troca normal 1,2 s. O evento de reprodução ou a resolução de play inicia o cruzamento. Após 1,6 s de espera pela próxima cena, a origem começa a sair gradualmente. Uma leitura bloqueada por 12 s é descartada. Uma falha pode deixar uma pausa até a recuperação. A navegação segue independente da mídia.

Uma reversão rápida recupera a origem ainda em reprodução. Os fluxos obsoletos perdem callbacks, temporizadores, URL e conexões. O encerramento da rampa libera a mídia com margem de 30 ms. O controlador invalida promessas atrasadas, preserva o cursor em pausa e libera o parceiro de transição ao ocultar a aba. Bloqueio de autoplay permite novo gesto em Ativar áudio. Um erro de mídia mantém o jogo funcional em silêncio.

Verifique com `npm run test:ost` para as emendas por busca e `npm run bench:ost` para repetição natural.
