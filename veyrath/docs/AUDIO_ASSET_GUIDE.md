# Guia de arquivos sonoros — 0.8.4a

1. Confirme a autorização para distribuir cada arquivo pelo navegador. Registre título, autor, titular, contrato ou licença, data de autorização, versão e SHA-256 no inventário da entrega. Guarde masters, sessões, stems e documentos de produção fora da pasta distribuída.
2. Para efeitos, coloque o arquivo de entrega em `src/assets/audio/<pasta>/<id>.<extensão>`. Use o identificador exato do registro, preservando capitalização e acentos. Mantenha uma extensão por ID, com a ordem de preferência OGG, MP3, M4A, WAV e WebM. Escolha codecs aceitos no dispositivo de destino. O Vite inclui URLs locais e o controlador carrega dados sob demanda.
3. Use `ui/` para efeitos de interface, `combat/` para efeitos comuns, `results/ending` para o encerramento neutro, `factions/` para os cinco nomes de facção e `convergence/` para `hybrid`, `fracture`, `materialize` e `alpha-026` até `alpha-035`. Os sons de ativação reutilizam os arquivos de facção e passam pelo canal de Convergência durante a sequência.
4. Prefira Ogg Vorbis ou MP3 para entrega compacta. Prepare loops sem pausas ou cauda cortada no arquivo musical. Reserve WAV curto para um efeito que justifique seu custo. Interface de 60–320 ms, ações de 100–480 ms, revelação de até 570 ms. Efeitos decodificados devem ter até 3 MB comprimidos e 3 s de duração. A camada corta a reprodução ao limite temporal do marcador.
5. Como ponto de partida, entregue picos verdadeiros abaixo de −1 dBTP e compare o loudness das trilhas em volume igualado. Confira o equilíbrio de ataques, escudos e avisos em conjunto. Ajuste os ganhos relativos em `src/audio/registry.ts` após avaliação. Os arquivos devem vir de fonte previamente aprovada pelo proprietário.
6. Recompile, confira o registro no navegador e teste o loop, a atenuação, o silêncio e a troca de cena. A ausência de uma URL mantém a música em silêncio e permite o transiente provisório nos efeitos. Remova a cópia de teste para reproduzir esse cenário. Arquivos que falhem devem ser corrigidos e revalidados.

Os seis MP3 da [OST](OST_VOL_1.md) ficam em `src/audio/music/`. Preserve os originais e os nomes. O registro controla ganhos e sobreposições. Execute `npm run build` e `npm run audit:ost` para comparar cada cópia com o manifesto. Os efeitos continuam provisórios. Consulte a [auditoria](SOUNDTRACK_AUDIO_AUDIT.md).

## Identificadores dos efeitos

| Pasta | IDs exatos |
| --- | --- |
| ui/ | `navigate`, `click`, `confirm`, `cancel`, `card`, `target`, `material`, `invalid`, `open`, `close`, `test` |
| combat/ | `phase`, `turn`, `draw`, `windup`, `impact`, `direct`, `return`, `shield`, `destruction`, `mutual`, `sacrifice`, `void`, `heal`, `revive`, `spell`, `dimension`, `trap`, `cancelSpell`, `cancelAttack`, `ability`, `blocked`, `attackUp`, `attackDown`, `resistance`, `essenceIn`, `essenceOut`, `resonanceIn`, `resonanceOut` |
| factions/ | `Primordial`, `Abissal`, `Tecnológica`, `Celestial`, `Arcana` |
| results/ | `ending` |
| convergence/ | `hybrid`, `fracture`, `materialize`, `alpha-026` até `alpha-035` |

O registro substitui primeiro o efeito pelo arquivo local aplicável. Uma falha de decodificação permite o transiente de reserva dentro da janela de reprodução. A etapa de materiais usa as duas assinaturas de facção no canal de Convergência. Os volumes relativos padrão são 18% para a interface e 25% para os efeitos restantes, antes dos ganhos do mixer. Confira atualizações com `npm run test:audio` e o checklist do Playtest 015.
