# Guia de arquivos sonoros — 0.8.4b

## Entrega oficial

Os 60 mestres ficam em `src/audio/sfx/`. Preserve a árvore, incluindo maiúsculas e acentos. Execute `npm run audit:sfx` após o build. Arquivos de trabalho e versões derivadas devem ficar fora da árvore glob. Confira o [inventário](SOUND_EFFECTS_REGISTRY.md) antes de revisar as URLs.

1. Confirme a autorização para distribuir cada arquivo pelo navegador. Registre título, autor, titular, contrato ou licença, data de autorização, versão e SHA-256 no inventário da entrega. Guarde masters, sessões, stems e documentos de produção fora da pasta distribuída.
2. Aponte o registro para o master entregue. O cache aceita até 3 MB e quatro segundos.
3. Use o manifesto oficial para verificar os hashes.
4. Teste o caminho de produção e a decodificação no Chrome.
5. Como ponto de partida, entregue picos verdadeiros abaixo de −1 dBTP e compare o loudness das trilhas em volume igualado. Confira o equilíbrio de ataques, escudos e avisos em conjunto. Ajuste os ganhos relativos em `src/audio/registry.ts` após avaliação. Os arquivos devem vir de fonte previamente aprovada pelo proprietário.
6. Recompile, confira o registro no navegador e teste o loop, a atenuação, o silêncio e a troca de cena. A ausência de uma URL mantém a música em silêncio e permite o transiente provisório nos efeitos. Remova a cópia de teste para reproduzir esse cenário. Arquivos que falhem devem ser corrigidos e revalidados.

Os seis MP3 da [OST](OST_VOL_1.md) ficam em `src/audio/music/`. Preserve os originais e os nomes. O registro controla ganhos e sobreposições. Execute `npm run build` e `npm run audit:ost` para comparar cada cópia com o manifesto. Os WAV oficiais estão em src/audio/sfx/. Consulte a [auditoria](SOUNDTRACK_AUDIO_AUDIT.md).

## Identificadores dos efeitos

| Pasta | IDs exatos |
| --- | --- |
| ui/ | `navigate`, `click`, `confirm`, `cancel`, `card`, `target`, `material`, `invalid`, `open`, `close`, `test` |
| combat/ | `phase`, `turn`, `draw`, `windup`, `impact`, `direct`, `return`, `shield`, `destruction`, `mutual`, `sacrifice`, `void`, `heal`, `revive`, `spell`, `dimension`, `trap`, `cancelSpell`, `cancelAttack`, `ability`, `blocked`, `attackUp`, `attackDown`, `resistance`, `essenceIn`, `essenceOut`, `resonanceIn`, `resonanceOut` |
| factions/ | `Primordial`, `Abissal`, `Tecnológica`, `Celestial`, `Arcana` |
| results/ | `ending` |
| convergence/ | `hybrid`, `fracture`, `materialize`, `alpha-026` até `alpha-035` |

O registro substitui primeiro o efeito pelo arquivo local aplicável. Uma falha de decodificação permite o transiente de reserva dentro da janela de reprodução. A etapa de materiais usa as duas assinaturas de facção no canal de Convergência. Os volumes relativos padrão são 18% para a interface e 25% para os efeitos restantes, antes dos ganhos do mixer. Confira atualizações com `npm run test:audio` e o checklist do Playtest 015.
