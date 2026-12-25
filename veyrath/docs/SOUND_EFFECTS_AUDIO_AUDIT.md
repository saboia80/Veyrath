# Auditoria dos efeitos — 0.8.4b

A análise do RIFF percorre os blocos fmt e data e lê os dois canais como PCM linear de 24 bits com sinal little-endian, 44.100 Hz, em todos os 60 arquivos. A duração vem do número de quadros. O pico absoluto considera os dois canais. O RMS é a raiz da média dos quadrados de todas as amostras. A contagem de saturação soma ocorrências de −8.388.608 ou +8.388.607. As bordas medem até a primeira e depois da última amostra que excede −50 dBFS em qualquer canal.

O script leu todos os quadros. A distância ao fundo de escala é uma medição digital, distinta do pico entre amostras e da avaliação auditiva. O manifesto conserva os valores lineares, tamanho, hash do áudio PCM e SHA-256 do arquivo inteiro. Confira a [execução no navegador](SOUND_EFFECTS_PERFORMANCE.md) para o teste de decodeAudioData.

| Caminho a partir de src/audio/sfx/ | Bytes | s | Hz / bits / canais | Pico dBFS | RMS dBFS | Saturação | Entrada / final ms | SHA-256 |
|---|---:|---:|---|---:|---:|---:|---|---|
| Abilities/sfx-ability-activate.wav | 402050 | 1.519297 | 44100 / 24 / 2 | -1.69 | -20.47 | 0 | 1.474 / 34.354 | `1ed975b997023754b2ba9ac7ab64f4806353a5f5c196b4799120857a5f825c27` |
| Abilities/sfx-ability-buff.wav | 347462 | 1.312993 | 44100 / 24 / 2 | -2.63 | -22.13 | 0 | 2.336 / 27.891 | `b21f18466e4f1ffd0dbfb946c0391e91ab1e21621918bb047cdc09e50c0a6af0` |
| Abilities/sfx-ability-debuff.wav | 512288 | 1.935918 | 44100 / 24 / 2 | -1.55 | -17.95 | 0 | 2.517 / 48.39 | `f081dffeaec3a11263e7bbb1d584268a26ce45273aa887cb4db96eec869fd32b` |
| Abilities/sfx-ability-heal.wav | 510440 | 1.928934 | 44100 / 24 / 2 | -2.75 | -18.58 | 0 | 0.884 / 45.578 | `3930a4a111451d82fb76dded0cbe60ef505376bf7be24b263b0f00280d90dc26` |
| Abilities/sfx-ability-negate.wav | 528710 | 1.997982 | 44100 / 24 / 2 | -1.77 | -20.28 | 0 | 1.429 / 33.22 | `8c89020683a5b60d2ff971e63ead76efca10ca6ee759fdac0e5b444d792a8b08` |
| Abilities/sfx-ability-resurrect.wav | 529244 | 2.000000 | 44100 / 24 / 2 | -1.51 | -15.44 | 0 | 0.385 / 68.299 | `a5575df867627ebb63c079e3239060778701ea4c8566635bca40a93624c8fdc7` |
| Abilities/sfx-ability-spell.wav | 342440 | 1.294014 | 44100 / 24 / 2 | -1.51 | -20.41 | 0 | 1.179 / 29.932 | `b033ee30f7bc9ec9910ac879b95ee9eb097473300535c94bf34b4fb93808aaa1` |
| Abilities/sfx-ability-trap.wav | 370328 | 1.399410 | 44100 / 24 / 2 | -1.51 | -19.90 | 0 | 4.989 / 27.029 | `b24adb8f60e14f29555d09986da3cd0e427e3865d29cc4b97220287fd8484779` |
| Combat/sfx-combat-attack.wav | 109010 | 0.411814 | 44100 / 24 / 2 | -1.51 | -20.05 | 0 | 0.544 / 61.179 | `f270bdbc51a2f63dad89db731c0913f273f2504cd685b0258c18b1521124ff57` |
| Combat/sfx-combat-destroy.wav | 980024 | 3.703628 | 44100 / 24 / 2 | -2.43 | -19.29 | 0 | 0.045 / 35.125 | `5da08422b35fba9d3aa7d7d76702f450c12ceb9f3f55446ef0601b80e61dcfcd` |
| Combat/sfx-combat-direct-attack.wav | 221366 | 0.836440 | 44100 / 24 / 2 | -1.51 | -15.09 | 0 | 0.068 / 21.111 | `41cf3491a34d9d3935e137e9d646d22f40b262956aba70741f7523913c25133e` |
| Combat/sfx-combat-discard.wav | 212510 | 0.802971 | 44100 / 24 / 2 | -1.75 | -29.94 | 0 | 0.771 / 50.227 | `41e7bee445272ef3d74cbeb29f07c5ff1b1b4e2d98f7c4cd868b08a87f335f3f` |
| Combat/sfx-combat-draw.wav | 117992 | 0.445760 | 44100 / 24 / 2 | -1.51 | -21.22 | 0 | 1.134 / 79.615 | `a0b9da15215889a38ce23958ce8f3114041e5221fc9869b245b7f0cf5239abfb` |
| Combat/sfx-combat-impact.wav | 295466 | 1.116485 | 44100 / 24 / 2 | -1.51 | -13.76 | 0 | 2.744 / 31.701 | `605c0830ff5dc7a9f516bc4c6044a8a4fe11a4a7867eaefe9f6d29e1e6341d60` |
| Combat/sfx-combat-mutual-destroy.wav | 433952 | 1.639864 | 44100 / 24 / 2 | -2.48 | -17.47 | 0 | 2.766 / 25.147 | `9325980fd2209fde8c10157dc81155eaa71ae0e69def05215e5436fd75e7eefb` |
| Combat/sfx-combat-return-damage.wav | 192674 | 0.728005 | 44100 / 24 / 2 | -1.51 | -19.41 | 0 | 3.379 / 22.834 | `ad9d0a101c731f17b386a5e0e950082e2b8509c4aaaf985567b8617b607dd8c6` |
| Combat/sfx-combat-rupture.wav | 340244 | 1.285714 | 44100 / 24 / 2 | -1.81 | -17.43 | 0 | 1.202 / 22.358 | `8879191f70de10814fa8262fe3adb8b87b16178ba2e40882ef4d34b7790cce8f` |
| Combat/sfx-combat-sacrifice.wav | 413354 | 1.562018 | 44100 / 24 / 2 | -1.51 | -16.52 | 0 | 2.018 / 67.324 | `dca887baffc12855aee906858d5cfae53493d2cb00c39c6a42297f370b7352c5` |
| Combat/sfx-combat-shield-absorb.wav | 224780 | 0.849342 | 44100 / 24 / 2 | -1.51 | -19.51 | 0 | 2.63 / 45.76 | `e30e7b587851a0d1240e0fcb589d7b767d50ad1fe6dc7e90a6eac85996c7c390` |
| Combat/sfx-combat-shield-break.wav | 367472 | 1.388617 | 44100 / 24 / 2 | -1.58 | -21.61 | 0 | 0.317 / 40.181 | `04de7d757389dba6178598a77f4530b6878c4dc48a2a4f96283a20f6af7b9e2c` |
| Combat/sfx-combat-summon.wav | 277514 | 1.048639 | 44100 / 24 / 2 | -1.51 | -13.02 | 0 | 2.041 / 26.077 | `72c3adc9e78e2a1212b4620bbbbe3ad38074ffd3aad852951a244810b9583e24` |
| Combat/sfx-combat-void.wav | 496352 | 1.875692 | 44100 / 24 / 2 | -1.51 | -18.98 | 0 | 0.317 / 20.317 | `c448065529155e642d8d07490b93010d4d9fdfa443077dbf1b7588b074019356` |
| Convergence/sfx-convergence-activation.wav | 258998 | 0.978662 | 44100 / 24 / 2 | -1.51 | -20.14 | 0 | 1.95 / 54.875 | `dce295d7c2041940cde8fdf36c123d51003ff2f9d4d40273d1c217c4c324ce2f` |
| Convergence/sfx-convergence-aelgor.wav | 521192 | 1.969569 | 44100 / 24 / 2 | -5.06 | -19.85 | 0 | 3.311 / 45.397 | `c387f7840ca051311d15b91438e4938c3d3e01222393de0849dfb235a3184be5` |
| Convergence/sfx-convergence-aethyra.wav | 497918 | 1.881610 | 44100 / 24 / 2 | -1.56 | -19.51 | 0 | 0.068 / 69.297 | `7fa1c8facf70606f4de9be548204a22e91fe8f40d0efdee3df33e93bc8cf80b5` |
| Convergence/sfx-convergence-azrael.wav | 493172 | 1.863673 | 44100 / 24 / 2 | -4.31 | -21.04 | 0 | 2.585 / 35.986 | `391df934a21256d5ff47661243c34dce4de9be7449b6aea5932d5e6b5cf9e997` |
| Convergence/sfx-convergence-elytron.wav | 497048 | 1.878322 | 44100 / 24 / 2 | -4.02 | -21.43 | 0 | 2.381 / 37.868 | `11d21a01f47d53987e8de1ab2f1af75835eb3c9e57f92072facced4cb884e6e2` |
| Convergence/sfx-convergence-fracture.wav | 490040 | 1.851837 | 44100 / 24 / 2 | -1.51 | -14.59 | 0 | 2.517 / 37.8 | `b58a289af37eca109d1d11a7715ae31f270989828002d5e5b24890ac2d6ac7c9` |
| Convergence/sfx-convergence-materialize.wav | 264644 | 1.000000 | 44100 / 24 / 2 | -1.51 | -13.21 | 0 | 0.045 / 8.005 | `514ba423d7af74043328cd34cd53632718275de5080b7b50978aa16f9ca70f56` |
| Convergence/sfx-convergence-morvath.wav | 467288 | 1.765850 | 44100 / 24 / 2 | -2.40 | -16.82 | 0 | 2.789 / 47.143 | `a24ed8be0d30f95591f7ea65e3d6e30e545b456e1cb435279070d12ea3aafb42` |
| Convergence/sfx-convergence-nexzhar.wav | 296960 | 1.122132 | 44100 / 24 / 2 | -1.89 | -21.78 | 0 | 3.991 / 45.51 | `cd249f392dc0fbc397f760632e42c25e321186b44fa0d0c2bbaea293240999bb` |
| Convergence/sfx-convergence-nhartron.wav | 521540 | 1.970884 | 44100 / 24 / 2 | -1.55 | -16.88 | 0 | 1.406 / 41.678 | `5f5b499c8bcb2cf685aa973a5db62e3732041a28df7bcbdfa57f9c037bfbd24d` |
| Convergence/sfx-convergence-reveal.wav | 262826 | 0.993129 | 44100 / 24 / 2 | -1.51 | -12.10 | 0 | 2.245 / 30.567 | `09f6018dcb9bb1091790f9ae99d3af1ac1401cd157da3fdebd7bfb7aa36269f1` |
| Convergence/sfx-convergence-sylzhar.wav | 480134 | 1.814399 | 44100 / 24 / 2 | -1.51 | -19.22 | 0 | 1.769 / 27.143 | `1f9f0681c6400d1d3e2ed9726e262aecf0d1e4e9872b7283a2aee3d4a035c774` |
| Convergence/sfx-convergence-vaeltron.wav | 252716 | 0.954921 | 44100 / 24 / 2 | -3.58 | -16.71 | 0 | 1.179 / 67.8 | `c799991ce6ce6dff90fc6467ab111bbdb6466e45f5427cd9c4ffbb907396da21` |
| Convergence/sfx-convergence-vhorzeth.wav | 521312 | 1.970023 | 44100 / 24 / 2 | -1.51 | -15.00 | 0 | 2.086 / 28.05 | `081b35b633795a90f8fa62fb92bfef96b162b5482e9be350880fa4779f9ac627` |
| Factions/Abissal/sfx-faction-abyssal-ability.wav | 205946 | 0.778163 | 44100 / 24 / 2 | -3.08 | -17.16 | 0 | 2.834 / 75.986 | `8899230e7208805054073477ddfd8785ff40397abd6387d72a4572ae567b6532` |
| Factions/Abissal/sfx-faction-abyssal-summon.wav | 247160 | 0.933923 | 44100 / 24 / 2 | -2.30 | -14.99 | 0 | 1.519 / 63.492 | `64fda2ba2a4c0abe6a3d1f25b0bbe7ae2a443ff0a6f942cfe7c9416ff50edd74` |
| Factions/Arcana/sfx-faction-arcane-ability.wav | 224510 | 0.848322 | 44100 / 24 / 2 | -1.79 | -23.11 | 0 | 2.154 / 73.243 | `c84196e273d2ba344e8d6a7368be089cb535652a289233ce0c5c4ad5ebd58c98` |
| Factions/Arcana/sfx-faction-arcane-summon.wav | 209786 | 0.792676 | 44100 / 24 / 2 | -1.52 | -18.18 | 0 | 0.975 / 35.986 | `cd3ea9ac2472e2e8240ac5ad1cadbd55d0faabcea02101f3387a6f334bdd63b8` |
| Factions/Celestial/sfx-faction-celestial-ability.wav | 244232 | 0.922857 | 44100 / 24 / 2 | -4.24 | -21.32 | 0 | 4.49 / 53.492 | `d91ff57a9994dfe75b0fd5b40c1d382503b139c19dfd7494cfd1ec1d73d3530d` |
| Factions/Celestial/sfx-faction-celestial-summon.wav | 246326 | 0.930771 | 44100 / 24 / 2 | -3.77 | -21.70 | 0 | 4.989 / 70.884 | `4ae2f489327d53d02fdcb2d5c26b8f4c7a017aac7d002f6eea906bfc7133f937` |
| Factions/Primordial/sfx-faction-primordial-ability.wav | 214022 | 0.808685 | 44100 / 24 / 2 | -1.54 | -21.74 | 0 | 1.406 / 27.211 | `3fc150b163ef56eb8e2370b4f2fa37200b7642f83a5a1411ba92e0e99de2ff8f` |
| Factions/Primordial/sfx-faction-primordial-summon.wav | 292022 | 1.103469 | 44100 / 24 / 2 | -1.51 | -20.82 | 0 | 2.063 / 70 | `2898051979a7b81697711fa854f45d7879ecd27de5bc620b37196a297e530d82` |
| Factions/Tecnológica/sfx-faction-technological-ability.wav | 242348 | 0.915737 | 44100 / 24 / 2 | -1.51 | -23.69 | 0 | 1.361 / 79.206 | `d38900f1fbca811fda728f5d8ef822fe31344f45b0c9d8c5cf42a794185fced6` |
| Factions/Tecnológica/sfx-faction-technological-summon.wav | 231776 | 0.875782 | 44100 / 24 / 2 | -2.84 | -18.46 | 0 | 1.973 / 78.571 | `ce929da06b75e05f52f07702771daa99c1a238e0e6a08d8a049052e359b6c144` |
| Outcome/sfx-outcome-neutral.wav | 514700 | 1.945034 | 44100 / 24 / 2 | -3.20 | -18.09 | 0 | 0.136 / 34.467 | `d769ff2a0fdbbd108bd30986a0bb3d83c72c3a1b35ca2a3e049a9cff4a792763` |
| Outcome/sfx-outcome-reveal.wav | 375080 | 1.417370 | 44100 / 24 / 2 | -1.51 | -20.33 | 0 | 0.952 / 25.737 | `085ec13401d9bbdc91c45e49af51d3535b344ef7212dc70cc9ee7afd92311437` |
| Resources/sfx-essence-gain.wav | 173510 | 0.655578 | 44100 / 24 / 2 | -1.51 | -19.92 | 0 | 0.295 / 35.215 | `03d61ed795d23eb3d685e4f34d2e55daa822b73c9f4a34f3a85342cb3f7685e7` |
| Resources/sfx-essence-spend.wav | 468674 | 1.771088 | 44100 / 24 / 2 | -3.63 | -21.34 | 0 | 1.633 / 37.642 | `dc38ee5f6f364b53016e88a0add4eb3e998639a1333b821f1ed001539122e8f2` |
| Resources/sfx-resonance-gain.wav | 464024 | 1.753515 | 44100 / 24 / 2 | -3.63 | -19.82 | 0 | 3.22 / 32.517 | `2de2e03d4ad3332721e0c0bc5f1863c557fc3b4171fea1510d334b20a2561b7d` |
| Resources/sfx-resonance-spend.wav | 432926 | 1.635986 | 44100 / 24 / 2 | -1.92 | -17.46 | 0 | 0.522 / 31.338 | `cb66ef2fcbe295da197511569fbad80a0c65edf26c49c9c0a6c6b3e8341a82cd` |
| UI/sfx-ui-cancel.wav | 179384 | 0.677778 | 44100 / 24 / 2 | -3.92 | -18.79 | 0 | 2.653 / 62.812 | `66d62d5abe71d3c7d8831a7a032de160009ec05eb86339507d976a034067afb0` |
| UI/sfx-ui-card-select.wav | 126578 | 0.478209 | 44100 / 24 / 2 | -1.51 | -19.85 | 0 | 0.385 / 34.376 | `1fd773f15b2e18cbb548b5789f6fdbe90bbde15e26222a37091611ffe186a52d` |
| UI/sfx-ui-click.wav | 60926 | 0.230091 | 44100 / 24 / 2 | -1.51 | -23.79 | 0 | 0.045 / 63.56 | `84714881a852849e35c504758b6ac1ef125a3a3fb29f4628fea205ac02e05acd` |
| UI/sfx-ui-confirm.wav | 236978 | 0.895442 | 44100 / 24 / 2 | -3.04 | -19.52 | 0 | 1.837 / 34.853 | `bc8820cebaa9273b9f680243a8252dc63fd269b0b41eb63c33ad6db4b51f2be5` |
| UI/sfx-ui-invalid.wav | 126872 | 0.479320 | 44100 / 24 / 2 | -2.32 | -16.40 | 0 | 3.515 / 71.293 | `ba0e8a1660de3d87a86e70fde6e1e1bdeb552619e6514ba38379ed036d54620c` |
| UI/sfx-ui-panel.wav | 189584 | 0.716327 | 44100 / 24 / 2 | -1.51 | -21.68 | 0 | 1.202 / 29.615 | `5c54b5bcbb3298c31d19872a4ea18c7240a14023b7e1bfcb985f3e35af8f96e7` |
| UI/sfx-ui-phase.wav | 88070 | 0.332676 | 44100 / 24 / 2 | -5.48 | -20.44 | 0 | 0.385 / 78.027 | `d5fc44affa4369193ae91b85688a5c683f48d5bbbb36be8b4604036dc174d39c` |
| UI/sfx-ui-turn.wav | 363188 | 1.372426 | 44100 / 24 / 2 | -1.57 | -20.93 | 0 | 4.58 / 29.841 | `7081935daa9c3238be35e6b5c7202028566f06863d4b04c84099c58f62dfd1f5` |

## Referência e consolidação

Os sete grupos foram encontrados com o número previsto e 60 nomes oficiais. A pasta Factions contém cinco diretórios de facção. No primeiro passe, os SHA-256 dos 50 arquivos de arte e seis MP3 conferiram com os dois manifestos existentes. O registro oficial de WAV foi criado com escrita exclusiva. A etapa final compara os 116 registros e as cópias empacotadas. O algoritmo mede amostras PCM em escala linear, com a leitura de dBFS feita por 20 × log10. Cada amostra de saturação representa um extremo digital exato. O SHA-256 adicional do PCM detecta igualdade de conteúdo mesmo que os cabeçalhos sejam diferentes.

## Reprodução da verificação

Execute `npm run build` e `npm run audit:sfx`. O modo normal compara os 116 hashes com o instantâneo anterior e as cópias de produção com os respectivos originais. O modo inicial é exclusivo da primeira coleta e recusa sobrescrever o manifesto. O inventário de 50 imagens e seis MP3 está nos manifestos oficiais de arte e música. Não houve recorte, normalização ou conversão dos arquivos fornecidos.
