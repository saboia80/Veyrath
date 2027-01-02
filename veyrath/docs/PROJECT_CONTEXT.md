# Contexto do projeto — Core Engine 0.10.0b

## Avaliação inicial do formato de 35 cartas

O benchmark existente usa o motor atual e os presets de 35 cartas, mas fixa listas espelhadas; um teste opt-in temporário ampliou a observação para cinco decks temáticos válidos e cartas recentes. Em 20 duelos reproduzíveis entre IAs Guardião, todos terminaram por Dominação, com 22 Convergências, média de 21,75 turnos e nenhuma decisão ilegal, falha de execução ou interrupção. Os decks Abissal e Arcano obtiveram respectivamente 7/8 e 0/8 vitórias nesta amostra; o resultado não comprova balanceamento entre facções. Composição completa, seeds, métricas, limitações e playtest proposto constam em [BALANCE_INITIAL.md](BALANCE_INITIAL.md). Nenhuma carta, regra, peso de IA ou dado salvo foi alterado.

## Coleção e formato de 35 cartas

O catálogo tem 200 definições únicas: 100 criaturas convencionais, 45 magias, 25 armadilhas e 30 Convergências. Cada uma das cinco facções tem 20 criaturas convencionais, nove magias e cinco armadilhas; cada um dos dez pares de facções possui três Convergências. As híbridas são contadas separadamente para evitar duplicidade. Todas as definições possuem arte oficial associada e não foram encontrados arquivos sem associação nas pastas auditadas. Colheita de Almas está integrada com arte: recupera uma criatura Abissal de custo até 4 das Ruínas e restaura 400 pontos do Núcleo. Esta auditoria não revalidou todos os efeitos em duelo.

O deck principal exige exatamente 35 cartas, com mão inicial de cinco por jogador; limites de cópias e Convergência permanecem os mesmos. Os dois decks padrão antigos de 20 cartas são substituídos na leitura pelos predefinidos de 35, e duplicatas dos predefinidos anteriores são ocultadas. Decks personalizados antigos permanecem intactos e editáveis como rascunhos, com indicação de quantas cartas faltam. A leitura não grava os dados; a lista atualizada é persistida quando o jogador salva uma alteração.

Testes focados cobriram tamanhos 34/35/36, limites de cópias, armazenamento, perfis, IA, tutorial, motor, descarte e esgotamento. No navegador, uma cópia de deck antigo foi completada manualmente até 35, salva e conferida após recarga; a cópia temporária foi removida.

## Últimas cinco Convergências

Aurenor, Sylmora, Varkron, Morzyra e Caeltron foram integrados com suas artes, receitas de duas criaturas convencionais aliadas das facções indicadas e custo original mínimo 3, pagando 3 Essências e 2 Ressonâncias. Aurenor cura outra aliada escolhida e o Núcleo; por decisão do criador, sem outra aliada a habilidade inteira não ocorre. Sylmora concede escudo a outra aliada mediante Ressonância; Varkron oferece dano opcional a inimiga; Morzyra concede ATQ temporário mediante Ressonância; Caeltron recebe escudo e depois cura o Núcleo. As artes coincidem com as definições solicitadas.

Testes automatizados cobriram receitas, pagamento, Ruínas, restrição de ataque, efeitos, alvos, limite e bloqueio das habilidades manuais, expiração, Deck Builder e privacidade contra IA. As cinco entradas e artes foram conferidas no catálogo do navegador; invocações desta leva no navegador permanecem pendentes de playtest.

## Convergências da Fratura

Thornyx, Arvex, Noctyra, Zyphron e Elythra foram integrados com as artes correspondentes, cujos textos conferem com as regras solicitadas. Usam a receita existente de duas criaturas convencionais aliadas das facções indicadas, cada uma com custo original mínimo 3, 3 Essências e 2 Ressonâncias; os materiais seguem às Ruínas. Thornyx sacrifica outra aliada para receber ATQ temporário; Arvex protege outras aliadas Primordiais ou Tecnológicas, concedendo escudo uma única vez a cada híbrida elegível; Noctyra cura o Núcleo mediante Ressonância; Zyphron pode pagar Ressonância após a invocação para causar dano a uma inimiga; Elythra concede ATQ temporário a outra aliada mediante Ressonância. A IA avalia as duas facções de Arvex. A escolha opcional de Zyphron só aparece com alvo e Ressonância disponíveis.

Testes focados cobrem as receitas, recursos, materiais, efeitos, limites e privacidade da Convergência adversária. No navegador, as cinco invocações e seus efeitos principais foram verificados; Arvex concedeu 300 de escudo uma só vez a uma aliada híbrida e Zyphron pôde dispensar o efeito sem custo ou dano.

## Convergências do jardim e firmamento

Verdiel, Myrath, Kharvox, Nyzareth e Solvex foram integrados com as artes correspondentes, sem divergências mecânicas identificadas. Usam receitas de duas criaturas convencionais aliadas das facções indicadas, cada uma com custo original mínimo 3, pagando 3 Essências e 2 Ressonâncias e enviando os materiais às Ruínas. Verdiel cura outras aliadas ao entrar; Myrath cura uma aliada mediante Ressonância; Kharvox ganha ATQ permanente ao destruir e sobreviver; Nyzareth causa dano mediante Ressonância; Solvex concede escudo a outra aliada escolhida, se houver alvo. A seleção obrigatória de Solvex segue o texto da arte; as habilidades manuais opcionais mantêm seus limites por turno.

Testes focados verificaram receitas, recursos, materiais, efeitos, bloqueio das habilidades manuais e de Kharvox, destruição mútua de Kharvox, Deck Builder e sigilo da Convergência adversária. No navegador, cenários controlados confirmaram a cura coletiva de Verdiel, a cura e limite de Myrath, o ATQ permanente de Kharvox, o dano e limite de Nyzareth e o escudo escolhido de Solvex. A exclusão de Verdiel da própria cura não foi distinguível visualmente por entrar com RES máxima.

## Cinco novas Convergências

Thalvyr, Kryvora, Lumivor, Velystron e Aelyra estão no catálogo e Deck Builder com suas artes originais e efeitos. Utilizam a receita vigente: duas criaturas convencionais das facções exigidas, custo original mínimo 3, pagamento de 3 Essências e 2 Ressonâncias e envio dos materiais às Ruínas. Kryvora recebe escudo na Convergência e cura na Renovação própria; Aelyra oferece escolha opcional e seu bônus de ATQ expira no Encerramento. O Deck de Convergência continua limitado a dez cartas e os decks padrão anteriores não foram alterados. As cinematográficas reutilizam os perfis correspondentes às facções, e o áudio usa o recurso genérico existente.

Em duelos locais no navegador, as cinco invocações foram realizadas pela interface e seus efeitos principais foram observados: Thalvyr sacrificou uma aliada e recuperou RES; Kryvora recebeu 500 de escudo e recuperou 300 RES na Renovação após sofrer dano; Velystron gastou 1 Ressonância para conceder 500 de escudo e ficou marcado como usado no turno; Aelyra concedeu 400 ATQ e 400 de escudo, com o ATQ expirando no Encerramento e o escudo permanecendo. Lumivor destruiu uma criatura inimiga e sobreviveu: com o Núcleo danificado, sua habilidade aumentou a vida de 4.100 para 4.600, confirmando a recuperação de 500 pontos. Os baralhos temporários usados nesses testes foram removidos. Essas verificações cobrem os cenários descritos, não todas as interações possíveis.

## Cartas Celestiais produzidas

As 17 criaturas, oito magias e quatro armadilhas Celestiais produzidas foram integradas com as respectivas artes. Julgamento Radiante, Retorno à Alvorada, Luz Protetora, Asas da Salvação, Resposta do Firmamento e Muralha do Alvorecer usam os fluxos existentes de dano, invocação, escudo, cura e armadilhas. Resposta reage à destruição Celestial em combate mesmo em destruição mútua, inclusive por Dano de Retorno, conforme a preservação documentada das reações externas; a cura respeita o limite do Núcleo. Armadilhas anteriores que exigem inimiga sobrevivente mantêm essa condição. Por confirmação do criador, Grifo da Luz Dourada cura o próprio Grifo sobrevivente após eliminar uma criatura em combate. Falcão aplica seu bônus somente ao atacar criaturas; Cavaleira acompanha a comparação dos Núcleos, inclusive na observação da IA. As proteções reutilizam a ordem, os limites e o acúmulo existentes. As artes das magias chamam de “Cemitério” a zona que o jogo denomina Ruínas; mantém-se o destino vigente das magias. Custos 7 a 9 são alcançáveis, com limite de 10 Essências. Playtest manual pendente.

## Cartas Tecnológicas

As 17 criaturas Tecnológicas e as magias Reparo Rápido, Barreira Portátil, Impulso de Sistema, Reciclagem de Componentes, Descarga Eletromagnética, Protocolo de Reparo, Bloqueio de Frequência e Reativação de Emergência foram integradas com as artes fornecidas, assim como as armadilhas Campo de Contenção, Blindagem Reativa, Sobrecarga de Defesa e Protocolo Antirrastreio. Impulso recebeu a arte antes ausente. Antirrastreio só anula magia adversária que escolhe criatura Tecnológica aliada em campo, preservando o custo pago; Sobrecarga exige escudo na defensora; Descarga remove escudo sem causar dano. Por decisão do criador, Drone Sentinela, Operador de Campo V-2, Guardião de Circuitos, Titã de Aço K-12 e Hyperion seguem os limites por jogador impressos nas artes. Escudos condicionais, proteção limitada à facção e escolhas da Renovação utilizam o motor; bônus de escudo ativo são considerados na prévia e na observação da IA. Custos de 7 a 9 são alcançáveis sob o limite existente de 10 Essências. As artes originais e os dados salvos foram preservados; playtest manual pendente.

## Integração das cartas Abissais

Foram integradas as 15 cartas Abissais com artes identificadas, incluindo Zarveth, Tributo Sombrio, Fome do Crepúsculo, Colheita de Almas e as quatro armadilhas. Conforme decisão do criador, Colheita segue a nova arte: custa 3, recupera uma criatura Abissal de custo até 4 das Ruínas e restaura até 400 do Núcleo; seu efeito difere do Pacto da Escuridão. As escolhas de sacrifício e alvo inimigo são validadas pelo motor e enumeradas para a IA; Tributo só sacrifica se a magia resolver, por decisão do criador. Abraço Sombrio reduz o ATQ antes da comparação de combate. Vingança das Cinzas não dispara em destruição mútua, conforme decisão do criador. Os custos 7–9 são alcançáveis pelo limite atual de 10 Essências. Broto Vigia, Besta da Fenda Sombria e Acólita do Eclipse já estavam cadastrados; Broto é Primordial. As artes originais foram preservadas e o playtest manual permanece pendente.

## Novas cartas Primordiais e Abissais

As 43 cartas solicitadas com artes estão no catálogo e no motor, incluindo as três já cadastradas anteriormente. O arquivo `Javali Rochadura.webp` contém a carta Javali Rochabruta. As artes originais foram preservadas e, naquela etapa, o baralho principal tinha 20 cartas. O motor suporta bônus contínuos consultados pela prévia e pela IA, bônus condicionais de ataque, proteção própria, efeitos de combate, alvos nas Ruínas, sacrifício com escolha e escolhas de cura de armadilha. Seiva Renovadora, Garras da Floresta, Casca Ancestral e Névoa Vital podem ser ativadas na Preparação ou no Combate, por confirmação do criador; Pacto da Mata Viva só sacrifica após possível anulação. O limite de Essência permanece 10. O catálogo e o inspetor foram verificados no navegador; a coleção ainda necessita de playtest manual.

## Duelo guiado 0.1

O menu oferece um duelo guiado com cenário reproduzível, adversário Aprendiz e instruções para Essência, fases, invocação e primeiro ataque. As ações continuam passando pelo motor existente; o tutorial não grava decks nem progresso.

## Preparação do duelo local

A preparação local usa o salão fornecido pelo criador como fundo, painéis escuros com detalhes dourados e os resumos reais dos decks do perfil ativo. Os dois seletores continuam independentes, aceitam o mesmo deck válido e mantêm o bloqueio para rascunhos inválidos. Iniciar leva ao Sorteio Dimensional existente. O modo contra IA conserva sua preparação e seleção de dificuldade.

## Menu e perfis locais

O menu mantém o vídeo e a navegação existentes e apresenta a barra de perfil local, saldos independentes de Essence e Resonance e acesso às configurações. `src/profiles/storage.ts` mantém o registro versionado e identificadores estáveis. Na primeira abertura, a migração grava e verifica uma cópia das três chaves antigas antes de copiá-las ao perfil inicial; as chaves originais não são removidas. Decks, áudio, opções visuais e seleção de decks usam chaves separadas por perfil no `localStorage`. A troca está disponível no menu, preservando as proteções existentes durante edição e duelo. Os saldos iniciam em zero, sem economia implementada.

## Prévia de combate explicativa — 0.10.0b

A prévia apresenta como estimativas os valores já fornecidos pelo motor, explica ATQ maior, menor ou igual, identifica proteção e escudos de cada lado e alerta que efeitos ocultos podem alterar o resultado. O painel lateral ganha altura quando contém a prévia; no hover, a explicação aparece antes do perfil de afinidade. A RES prevista cobre as perdas imediatas antes das reações de destruição e outros efeitos posteriores; não é um resultado garantido. Nenhuma regra ou cálculo de combate foi alterado.

## Orientação do campo — 0.10.0a

O Playtest 028 aprovou a 0.9.0f. A barra de fases e o painel de Crônicas compartilham uma orientação que considera escolhas obrigatórias, resultado, turno da IA, ações em animação, seleção e ações legais do motor. Criaturas prontas, selecionadas e alvos elegíveis recebem rótulos visíveis e acessíveis; controles de criaturas que não podem atacar ficam indisponíveis. As escolhas ocultas da IA não expõem a identidade das cartas. A arena, o inspetor e a prévia de cartas permanecem em uso.

## Benchmark e estabilização — 0.9.0f

O Playtest 027 terminou em 44/44. O simulador interno em `scripts/ai-benchmark.ts` executou uma única rodada reproduzível de 60 duelos, dez por confronto entre os quatro perfis. Usa decks iguais, alterna posições e iniciativa, separa RNG da partida e das IAs e entrega apenas `AiInput` filtrado a `chooseAiAction`. A rodada teve 38 Dominações, 22 Esgotamentos, 64 Convergências, zero ações ilegais, zero falhas de execução e zero interrupções. Guardião venceu 23/30, Arconte e Soberano 14/30 cada; a amostra não autoriza afirmar superioridade competitiva. Consulte [AI_BENCHMARK.md](AI_BENCHMARK.md) para a matriz, seeds, comando e métricas e [AI_BALANCING.md](AI_BALANCING.md) para limites de interpretação e próximos pontos de análise.

A checagem curta no Brave confirmou menu, Soberano, sorteio, duelo, reinício, retorno, modo local, configurações preservadas e ausência de erros no console observado. A IA normal continua em 650 ms. Nenhuma regra, carta, asset ou peso estratégico foi alterado. A suíte completa passou 430/430, com o benchmark explícito ignorado nessa execução; typecheck e build passaram, lint terminou com sete avisos já presentes em `src/App.tsx` sobre acesso a refs durante renderização, e `git diff --check` passou. Não houve correção de código após a suíte completa. O Playtest 028 aguarda o proprietário.

## Estratégia avançada — 0.9.0e

Após o Playtest 026 (56/56), Arconte e Soberano usam um planejador puro sobre `AiInput`. O planejador parte das ações legais reais, projeta somente informação pública e cartas próprias conhecidas, e escolhe apenas a primeira ação legal. O controlador existente cria uma nova observação e reavalia a cada ação aplicada ou resposta inesperada. Aprendiz e Guardião preservam a escolha imediata anterior. Arconte limita a projeção a duas ações significativas; Soberano, a três. A busca considera no máximo 12 raízes, seis continuidades por camada e dois avanços de fase sem ação significativa. O desempate base continua determinístico.

A projeção cobre buffs de ATQ, cura e escudos próprios, invocação, materiais compatíveis de Convergência e ataques com `calculateCreatureCombatDamage` e `estimateCombatLosses`. Ela pontua custo de oportunidade dos materiais, melhora da RES após Convergência, essência e Ressonância, trocas e abertura do Núcleo. Magias consideram o desconto dimensional público e o número público de magias já ativadas. Compras, reações ocultas, habilidades de invocação e gatilhos posteriores não são simulados; os fatores de combate continuam tratando suporte inimigo ocupado como risco incerto. Projeções não são comandos enviados ao motor e não alteram o estado real.

Validação focada: 110 testes aprovados em oito arquivos de IA, controle de turno, combate e identidade da versão, incluindo os 13 cenários novos do planejador. Typecheck e `git diff --check` passaram. Não foi feita suíte completa, auditoria extensa ou teste visual. Playtest 027 aguarda o proprietário; a qualidade competitiva relativa dos níveis permanece uma hipótese para avaliação manual.

## Combat System 2.0 — 0.9.0d.1

Compare os ATQs atuais com os modificadores antes da afinidade. ATQ superior causa o ataque inteiro sem retorno. ATQ inferior causa o ataque inteiro e recebe todo o ATQ da defensora. Em Choque de Forças, cada lado causa metade do próprio ATQ. A vantagem multiplica somente a base ofensiva por 1,15. Arredonde cada dano ao final e aplique proteções elegíveis e escudos. A morte da defensora não cancela o retorno. O [guia de combate](RETURN_DAMAGE.md) documenta os três exemplos obrigatórios, reações e ordem.

A UI, a previsão e o histórico distinguem Superioridade ofensiva, Contra-ataque integral e Choque de Forças. Os quatro perfis de IA usam as mesmas perdas imediatas a partir de `AiInput`. A pontuação limita a perda de RES ao que o alvo possui, penaliza ferimentos da sobrevivente e considera o valor da carta nas eliminações. A IA exclui Ruptura e gatilhos de eliminação na troca mútua. As informações privadas permanecem filtradas. A cadência continua em 650 ms.

A resolução conserva o histórico da versão anterior. O evento de ataque expõe apenas a comparação opcional. Os marcadores de ataque, impacto, escudo, retorno e destruição reutilizam a apresentação existente. O cálculo público projeta a RES após os dois golpes e antes de curas e outras reações de eliminação. A IA usa a proteção pública potencial, com confiança menor caso o limite por turno seja desconhecido. O teste de privacidade compara as mesmas decisões para dois campos que diferem apenas na armadilha oculta.

Validação focada da 0.9.0d.1: 283 testes aprovados em 13 arquivos. Os três exemplos oficiais foram conferidos contra a prévia e a resolução real. Os quatro perfis foram exercitados com alternativas legais, escudos, proteção visível, troca mútua, Ruptura e armadilhas ocultas de identidades diferentes. Typecheck e a verificação de espaços do Git passaram. A seleção focada não constitui uma contagem da suíte completa. A avaliação da interface usou marcação React e eventos, sem sessão visual no navegador.

O Combat System 2.0 foi aprovado no Playtest 026 (56/56). A implementação não altera atributos, custos ou habilidades das 35 cartas.

## Fundação e decisão de IA local — 0.9.0a / 0.9.0b

O motor exporta `observeGame`, `enumerateLegalActions` e `createAiInput`. A observação copia os dados visíveis, inclui a mão e informações próprias privadas, representa o baralho próprio por contagens sem ordem, e limita a mão adversária a sua quantidade e suportes ocultos à ocupação. Históricos, eventos, RNG e identidades privadas adversárias não são incluídos. As ações reutilizam validadores puros do motor; compras continuam automáticas ao avançar da fase, escolhas pendentes restringem a saída e armadilhas desconhecidas não removem ações iniciáveis.

Em 0.9.0b, `chooseAiAction` recebe somente `AiInput`, pontua apenas as ações fornecidas, desempata por chave estável e retorna fatores e alternativas tipados. As heurísticas cobrem fluxo de turno, invocação, combate com afinidade/Dano de Retorno/escudos/proteções/Ruptura, magias, habilidades, armadilhas, Convergência e escolhas pendentes. Resultados sujeitos a respostas ocultas são estimados com confiança reduzida; usos já consumidos por turno das proteções não estão na observação e são uma limitação explicitada no relatório de decisão. A estratégia não consulta estado completo, executa comandos nem consome RNG. Os testes focados de IA passaram 23/23; typecheck e `git diff --check` passaram.

## Modo single-player — 0.9.0c

O menu oferece duelo local e duelo contra IA, reutilizando a seleção de decks. No modo IA, o Jogador 1 é humano e o Jogador 2 usa a estratégia padrão; o sorteio do primeiro turno continua no motor. `AiTurnController` solicita entrada filtrada e estratégia atualizadas a cada ação e envia o comando pelo dispatcher comum, que continua validando com `execute`. O intervalo interno é 650 ms, limitado a 500–900 ms; processamento aguarda batches de animação, escolhas obrigatórias humanas suspendem a IA e limites/rejeições encerram ciclos sem progresso. Reset, retorno ao menu e desmontagem cancelam timers. Interface e zonas ocultas mantêm a privacidade; eventos de engine seguem pelos mesmos sistemas de animação e áudio.

Os testes focados do modo single-player cobrem modos e setup, turno completo, primeiro jogador IA, escolhas de descarte/habilidade, bloqueio de escolhas humanas, animações, ações rejeitadas, limites, estado obsoleto, privacidade e resultado. Uma sessão curta em navegador sob React StrictMode confirmou a IA iniciando primeiro, invocando e atacando; também foi testado retorno ao menu, novo duelo e reinício durante o pensamento da IA. Nenhum erro de console foi observado nas janelas monitoradas. Ao fechar a etapa, os testes focados passaram 44/44, typecheck e `git diff --check` passaram.

## Inteligência de combate e iniciativa — 0.9.0c.1

O caso reproduzível de Combate tinha um atacante de 500 ATQ e uma zona inimiga ocupada: o ataque direto valia 10,8, mas o avanço de fase valia 18, então a IA passava a vez. Agora o avanço compara a melhor ação de ataque legal e só fica abaixo dela quando seu valor estimado líquido é positivo. O risco de armadilhas ocultas continua como estimativa: com duas zonas ocupadas, o ataque do cenário vale -7,2 e a IA preserva o avanço. Vitória letal, legais do motor e primeiro turno permanecem respeitados; nenhuma regra de combate foi alterada.

`drawInitiative(random)` sorteia um valor de 1 a 100 para cada jogador por chamada; empate retorna sem vencedor e a interface oferece “Desempatar”. A confirmação cria o estado com o vencedor explicitamente informado, sem segundo sorteio oculto. O duelo só monta após “Iniciar duelo”; reiniciar ou jogar novamente retorna a um novo sorteio. O fluxo vale para duelo local e contra IA, reutiliza cenário dimensional/sons e respeita movimento reduzido. O intervalo da IA permanece 650 ms.

Nesta etapa, 68/68 testes focados passaram, assim como typecheck e `git diff --check`. No navegador, o modo local sorteou 58/52 e iniciou o Jogador 1; no modo IA, empate 26/26 exigiu desempate 13/89, e o Jogador 2 só começou a agir após “Iniciar duelo”. Reinício e retorno ao menu voltaram à cerimônia. A janela monitorada após o início da partida não registrou erros de console.

## Dificuldades da IA — 0.9.0d

`AiDifficultyProfile` separa pesos heurísticos de critérios de ameaça, sobrevivência, avaliação de habilidades e custo de oportunidade. Guardião é o padrão e usa exatamente os pesos e desempate da estratégia anterior. Arconte e Soberano valorizam progressivamente eliminação de ameaças, defesa, efeitos úteis e materiais da Convergência; Soberano também prioriza letalidade. Aprendiz aplica pesos menos eficientes e, com RNG próprio, pode escolher outra ação legal do mesmo tipo se estiver até 24 pontos abaixo da melhor. Não randomiza combate, progresso de fase nem escolhas pendentes.

A seleção aparece apenas na preparação contra IA e fica registrada no objeto da sessão de duelo, que permanece ao reiniciar/jogar novamente. `AiTurnController` transmite perfil e RNG à estratégia; o gerador da IA é separado do RNG de compras/embaralhamento. Todos os níveis recebem `AiInput` e escolhem de suas ações legais, sem alterar recursos, atributos ou regras.

Exemplo comparativo testado: com 3 Essências e o Núcleo próprio atrás, Guardião escolhe Malzeth (custo 3), enquanto Arconte e Soberano preferem Tharok (custo 1); ambas as invocações são legais. Os testes focados passaram 38/38 em quatro arquivos; typecheck e `git diff --check` passaram. No navegador, selecionei Soberano, sorteei a iniciativa e iniciei o duelo contra IA; o setup local não exibe dificuldade. Após recarga, não foram observados erros de console. A qualidade competitiva comparativa ainda depende de playtest.

## Trilha, efeitos e roadmap

A versão 0.8.5a aquece seis efeitos frequentes sem bloquear a interface nem carregar toda a biblioteca. Os loops de menu, preparação e batalha usam sobreposição com fallback nativo; vitória e derrota continuam sem loop. Os 60 WAV, seis MP3 e 116 assets originais permanecem preservados.

A versão 0.8.5b compartilha os listeners globais da prévia de cartas e os ativa somente enquanto há interação. A fila visual permanece limitada; timers, frames, animações Web e listeners de batalha/cinemática são limpos no encerramento. Baseline informada: Playtest 018 com 20/20 e 67/67 testes focados de áudio. Não houve benchmark de navegador nesta etapa.

A versão 0.8.5c melhora a legibilidade dos controles de zona no campo de batalha. Menu, catálogo, configurações, Deck Builder, batalha e Card Inspector foram verificados nos tamanhos 1920×1080, 1600×900, 1366×768 e 1280×720, sem sobreposições ou overflow horizontal.

A versão 0.8.5d implementa Proteção Celestial (Seraphys, 200) e Barreira Celestial (Elytron, 300) contra dano de ataques inimigos a outras criaturas aliadas, com limites por instância/turno global e aplicação após armadilhas/afinidade e antes dos escudos. Morvath, Sylzhar e Azrael mantêm o comportamento e agora documentam eliminações por Dano de Retorno; habilidades de combate permanecem suprimidas em destruição mútua. As cinco artes atualizadas pelo usuário estão registradas no manifesto de integridade. Nharvok, Nyxara, Sobrecarga Neural, Sylzhar e Nhartron seguem em monitoramento de balanceamento, sem ajuste de cartas nesta etapa.

## Estabilização para 0.8.5e — encerramento

A suíte completa inicial registrou 339/342. As correções atualizaram as expectativas de versão e somente os hashes das cinco artes autorizadas, mantendo a verificação dos demais assets. Os testes focados passaram 12/12; após as correções, a suíte completa passou 342/342 em 18 arquivos. Typecheck, lint, build de produção e `git diff --check` também passaram. Os metadados estão alinhados em 0.8.5e.

Na validação integrada em navegador (1260×588, DPR 1), foram verificados seleção de decks, combate, magia, armadilhas, Ressonância, descarte obrigatório, catálogo, Card Inspector e persistência de decks/configurações. Nesta etapa, Aelgor foi fundido com Seraphys e Sylvara; a cinematográfica completa terminou e uma vitória real exibiu a tela de resultado. O retorno ao menu após o resultado não pôde ser validado: o diálogo oferece apenas “Jogar novamente” e bloqueia o botão “Menu” ao fundo; Escape também não o fecha. Não houve alteração de produção fora do escopo. O monitoramento de console não foi repetido nesta etapa.

O hotfix 0.8.5e acrescenta “Voltar ao menu” à tela de resultado, reutilizando a saída do duelo para cancelar animações pendentes, limpar seleções e desmontar a sessão sem afetar decks ou configurações; comandos também são ignorados após o resultado. “Jogar novamente” permanece disponível. A navegação real foi verificada no navegador: resultado de vitória → menu → novo duelo, com decks e intensidade visual persistidos e sem erros de console. A suíte atual passou 345/345; typecheck, lint, build e `git diff --check` passaram. Versão e assets não foram alterados.

Medições de 2 s via `requestAnimationFrame`: combate, 288 quadros, média 6,94 ms e p95 7 ms; modal de Convergência, 289 quadros, média 6,94 ms e p95 7 ms. Heap observado: 19,75 MB no início, 20,41 MB após o primeiro retorno ao menu, 20,91 MB no segundo duelo e 19,51 MB após o segundo retorno e recarga. São amostras curtas, sem controle de GC, não evidência de ausência de vazamento.

Na análise registrada em 0.8.5e, `execute(GameState, Command): Result` era o ponto de integração futuro e ainda não havia observação filtrada nem enumerador de ações. A fundação 0.9.0a, a estratégia 0.9.0b e o controlador single-player 0.9.0c agora compõem essa integração; 0.9.0c.1 acrescenta escolha explícita de iniciativa sem retirar de `execute` a autoridade final sobre comandos. O motor não depende de React e publica eventos tipados.

Veyrath é o TCG digital em React, TypeScript e Vite descrito em GDD.md. A versão 0.9.0e mantém duelos locais e o modo contra Utility AI com quatro perfis de dificuldade, sorteio dimensional de iniciativa, 25 cartas Alpha 001 e dez híbridos Alpha 002 na arena Santuário da Grande Fratura, animações opcionais e Dano de Retorno formalizado. Arconte e Soberano usam projeções estratégicas limitadas.

Core 0.1 e 0.2 continuam funcionando: descarte obrigatório, compras retomáveis, efeitos das magias, armadilhas ocultas, ordem determinística e dimensão compartilhada. O catálogo de habilidades contém gatilhos, passivas, efeitos manuais, alvos, limites de ativação, modificadores e as primitivas de Ressonância específica. Não há alteração nos atributos das criaturas.

Consulte RULES.md para decisões experimentais, CARDS.md para catálogo e roteiro manual, ARCHITECTURE.md para pontos de extensão.

Comandos: npm install, npm run dev, npm test, npm run typecheck, npm run lint e npm run build.

A afinidade entre facções, a geração universal de Ressonância, a infraestrutura de Tributos e a Utility AI em modo single-player estão implementadas. Continuam pendentes Despertar, Transcendência, identidade audiovisual definitiva, multiplayer, monetização e banco de dados externo. A Fusão está implementada na fase de Convergência; Despertar e Transcendência permanecem reservados.

A versão 0.3.1 é visual e informativa. As 25 cartas utilizam componentes reutilizáveis, ilustrações originais provisórias de cinco facções, molduras, verso neutro, indicadores de estado e inspeção ampliada por botão direito ou lupa. O motor continua com as regras da versão 0.3.0. Consulte CARD_DESIGN.md para arquitetura visual, inclusão de ilustrações originais individuais e capturas.

A versão 0.3.2 integra as 25 artes oficiais e registra as cinco molduras em src/art, preservando o motor. Consulte CARD_ART_AUDIT.md para o mapeamento e divergências. O inspetor mostra regras e atributos reais da engine.


A versão 0.3.3 redistribui a altura do duelo para a mão e dimensiona as cartas pelo número visível e pela largura disponível. A prévia ampliada por mouse é independente do inspetor e não envia comandos. Motor, catálogo e artes oficiais permanecem preservados.

## Arena Santuário — 0.8.1

A nova apresentação responsiva mantém o estado e as regras da engine: campos, dimensão compartilhada, indicadores de Núcleo/Essência/Ressonância, fases e histórico. Zonas ocultas preservam privacidade; configurações de intensidade, animação e movimento reduzido também se aplicam ao duelo. Consulte [redesign](BATTLEFIELD_REDESIGN.md), [layout](ARENA_LAYOUT.md) e [interface](BATTLEFIELD_UI.md).

## Afinidades naturais — 0.4.0

Primordial → Tecnológica → Arcana → Abissal → Celestial → Primordial. A vantagem acrescenta 15% apenas à base ofensiva, que cai para metade no empate. Aplique o bônus uma vez antes do arredondamento, das reduções e dos escudos. [Combate e retorno](RETURN_DAMAGE.md) detalha as três condições. Consulte [Faction Affinity](FACTION_AFFINITY.md) para regras, arquitetura, exemplos e Playtest 005.

## Tributos e Ressonância — 0.5.0

Ressonância individual de 0 a 10, acumulada entre turnos. Cada jogador recebe +1 por destruição inimiga pelo ataque, sacrifício voluntário autorizado, magia resolvida e armadilha resolvida, uma vez por categoria por turno global. Habilidades específicas mantêm seus próprios limites. Tributos utilizam criaturas elegíveis em ações autorizadas e enviam-nas às Ruínas. Consulte [Ressonância](RESONANCE_SYSTEM.md) e [Tributos](TRIBUTE_SYSTEM.md).

## Fusão Dimensional — 0.6.0

O catálogo possui 35 cartas únicas, com 25 Alpha 001 e dez híbridos Alpha 002. O Deck de Convergência local começa com os dez híbridos; pode ter de zero a dez, uma cópia por definição. Na fase de Convergência própria, pague 3 Essências e 2 Ressonâncias e utilize duas criaturas convencionais aliadas de facções exigidas e custo original ≥ 3. Os materiais vão às Ruínas como materiais, liberando posições. O híbrido entra com RES completa e sem modificadores herdados. Consulte [Convergência](CONVERGENCE_SYSTEM.md) e [Alpha 002](ALPHA_002.md).

## Artes Alpha 002 — 0.6.1

As dez artes oficiais completas da Convergência estão registradas por ID em src/art/Convergence. A coleção de cartas possui 35 artes completas e seis molduras. O total original atual é 50 assets, com nove assets de menu e arena. Consulte [integração de artes híbridas](HYBRID_CARD_ART_INTEGRATION.md) e [auditoria visual](OFFICIAL_ART_AUDIT.md).

## Deck Builder — 0.7.0

Menu, Meus Decks, editor de catálogo, filtros, estatísticas, persistência local, JSON e seleção dos dois jogadores. Deck principal de exatamente 35 cartas para duelo (até três cópias), Convergência de zero a dez (uma cópia). Rascunhos podem ser salvos. Consulte [Deck Builder](DECK_BUILDER.md), [formato Alpha](DECK_FORMAT_ALPHA.md) e [persistência](DECK_STORAGE.md).

## Trilha oficial e roadmap — 0.8.4a

As seis músicas oficiais usam o mixer existente. A seleção de decks recebe o tema de preparação. Cada duelo mantém o tema escolhido entre turnos. O próximo passo do roadmap é o Playtest 016 para avaliar as emendas, a mixagem e os créditos. Consulte a [integração da trilha](OFFICIAL_SOUNDTRACK_INTEGRATION.md).

## Cinematográficas de Convergência — 0.8.3

A Fusão confirmada ganha uma apresentação opcional nas quatro etapas da direção híbrida, com perfis das dez criaturas. O [relatório da versão e Playtest 014](CONVERGENCE_CINEMATICS.md) documenta os modos e a validação.

## Animações de duelo — 0.8.2

O motor publica eventos tipados para a apresentação e resolve o Dano de Retorno no mesmo combate. A fila visual, os controles de movimento e o roteiro do Playtest 013 estão em [Animações de cartas](CARD_ANIMATION_SYSTEM.md) e [Arquitetura das animações](ANIMATION_ARCHITECTURE.md). A cinematográfica de Convergência integra o roadmap a partir da 0.8.3.

## Santuário da Grande Fratura — 0.8.1a

Menu e arena com backgrounds oficiais, logotipo, ícones de interface, fallbacks e preferências visuais compartilhadas. A arte da arena fica restrita ao campo e não encobre mão, histórico ou controles. Consulte [integração](OFFICIAL_ART_INTEGRATION.md), [auditoria](OFFICIAL_ART_AUDIT.md), [ícones](ICON_SYSTEM.md), [redesign](BATTLEFIELD_REDESIGN.md), [layout](ARENA_LAYOUT.md), [interface](BATTLEFIELD_UI.md), [identidade visual](VISUAL_IDENTITY.md) e [configurações](VISUAL_SETTINGS.md).
# Preparação contra IA

A preparação contra IA compartilha o salão e os painéis do duelo local, com seleção própria dos dois decks e quatro dificuldades. Guardião continua como padrão; o duelo passa pelo sorteio de iniciativa.


Recompensas locais de Essence: perfil ativo (Jogador 1) recebe 100/50 contra IA e 125/62 no duelo local por vitória/derrota; empates e tutorial não pagam. Identificador de partida evita crédito duplicado. O criador testou e aprovou os créditos de vitória e derrota nos dois modos.

## Cartas Arcanas

As 29 novas cartas Arcanas (art-111 a art-139) usam as artes originais e os fluxos existentes de efeitos, escolhas e armadilhas. Os bônus contínuos acompanham a Ressonância e o bloqueio de habilidades; Quimera do Éter ativa uma vez por instância por turno global após magia própria resolvida. Oráculo da Fratura pode recuperar qualquer magia Arcana própria das Ruínas, inclusive uma dimensional existente. Embora as oito artes novas de magia indiquem “Magia Dimensional”, por decisão do criador elas funcionam como magias comuns: resolvem e vão às Ruínas, podendo receber o desconto aplicável.
