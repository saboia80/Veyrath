# Mixagem musical — 0.8.4a

O perfil de cada faixa aplica uma atenuação inicial calculada a partir de −28 LUFS e do loudness integrado medido. O ganho linear aproximado é 10 elevado à diferença em dB dividida por 20. A tabela arredonda os fatores usados pelo registro. Os valores finais dependem da escuta no Playtest 016.

| Faixa | Ganho | Ajuste dB |
|---|---:|---:|
| music-main-menu | 0.42 | -7.54 |
| music-preparation | 0.42 | -7.54 |
| music-battle-01 | 0.71 | -2.97 |
| music-battle-02 | 0.53 | -5.51 |
| music-victory | 0.72 | -2.85 |
| music-defeat | 0.46 | -6.74 |

A saída passa pelo envelope da faixa, volume de Música (45% inicial), atenuação temporária, Geral (80% inicial) e compressor. As rampas lineares complementares limitam a soma dos ganhos na troca. A soma de música e efeitos precisa de avaliação em dispositivos físicos. [Medições dos originais](SOUNDTRACK_AUDIO_AUDIT.md).

Durante a Convergência o mixer aplica −6 dB em 120 ms e recupera a unidade em 360 ms. Cancelar, pular ou concluir restaura o mesmo estágio independente do volume salvo. O modo desligado mantém a unidade. Os atalhos de silêncio e a opção de música pausam a reprodução, preservando a posição. O [mixer](AUDIO_MIXER.md) conserva os controles independentes da interface, combate e Convergência.
