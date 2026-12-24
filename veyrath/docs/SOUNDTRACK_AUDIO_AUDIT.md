# Auditoria sonora 0.8.4a

O FFprobe e o FFmpeg locais leram os seis MP3 estéreo, MPEG-1 Layer III a 128 kb/s. Duração do contêiner e duração do PCM decodificado podem divergir pelo preenchimento do codificador. A análise usou PCM float32 em memória na taxa original, astats para pico e RMS globais e ebur128 com peak=true para loudness integrado e pico verdadeiro. A última coluna mede o tempo até a primeira e após a última amostra acima de −50 dBFS em qualquer canal. Um trecho abaixo do limiar pode conter música.

| ID | Bytes | Hz | MP3 (s) | PCM (s) | Pico dBFS | RMS dBFS | LUFS-I | dBTP | Início / fim (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| music-main-menu | 959051 | 44100 | 59.924898 | 59.882653 | -7.604 | -22.899 | -20.4 | -7.6 | 372.018 / 168.367 |
| music-preparation | 1109721 | 48000 | 69.336 | 69.307896 | -7.502 | -22.598 | -20.5 | -7.5 | 490.042 / 1.000 |
| music-battle-01 | 1109721 | 48000 | 69.336 | 69.290667 | -13.514 | -28.098 | -25.0 | -13.5 | 334.167 / 0 |
| music-battle-02 | 872951 | 44100 | 54.543673 | 54.504966 | -10.254 | -24.678 | -22.5 | -10.2 | 945.986 / 114.014 |
| music-victory | 213741 | 48000 | 13.344 | 13.30 | -14.335 | -28.483 | -25.1 | -14.3 | 481.917 / 133.792 |
| music-defeat | 252700 | 44100 | 15.777959 | 15.726780 | -9.787 | -23.117 | -21.3 | -9.8 | 469.206 / 68.594 |

A segunda faixa de batalha tem a entrada mais longa abaixo do limiar. As caudas de preparação e do primeiro combate chegam ao fim com pouca margem. Os parâmetros de [sobreposição](MUSIC_LOOP_SYSTEM.md) acomodam essas diferenças. A continuidade harmônica e rítmica depende de escuta.

## SHA-256 dos originais antes e depois

Os valores abaixo constam no manifesto inicial. Execute `npm run audit:ost` após o build para verificar os 56 originais e as seis cópias de produção. Os 50 hashes visuais estão em `scripts/official-art-manifest.json`.

- `music-battle-01.mp3` — `79c96d0a0b1de6d5b34a185e8963f8fd33221c26c57db4cc82b811679295470b`
- `music-battle-02.mp3` — `fbb5be3706426b810eb0aa0bceb853f7dd4284512efa477acd42bc23540c02ec`
- `music-defeat.mp3` — `54b5ada4de7c9fb106889d21f6ffee6d4a4f915c07df5584d8655fb1b069940a`
- `music-main-menu.mp3` — `5d4cc3ca92e518122aaceaafb806e8993535fa24b73e9486f7edac4034bb29dc`
- `music-preparation.mp3` — `46645ae8037361758956a4fce35ba23dadecf990bb0aed54fb5d1487efd23c16`
- `music-victory.mp3` — `c537e31da5acfa614dbba1bd8a8b38a4fa03d8ad92cf35869d3f087c12677f77`
