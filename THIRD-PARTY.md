# Third-party tools

The skills `idea-to-build`, `deck-film` and `party-game`, the router in `extras/`, the film source and the game are the owner's. They stand on other people's work, listed here.

## In the game (`examples/firecracker-yield/`)

| File | Project | Licence |
|---|---|---|
| `node_modules/ws` (installed by `npm install`, used by the relay) | [ws](https://github.com/websockets/ws) | MIT |
| `shared/qrcode.js` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 by Kazuhiko Arase | MIT |
| `shared/Mitr-*.ttf` | [Mitr](https://fonts.google.com/specimen/Mitr) by Cadson Demak | SIL Open Font License 1.1 |

## Downloaded by `sh setup.sh --video`

Nothing below is copied into this kit; the script fetches each library from its own repository at the version that made the film.

| What | Made by | Licence | Version used |
|---|---|---|---|
| **lemo-opuscar**: film library (frame renderer, stills, reading-time check, Kokoro voice, sampler, mixer tools) | Lemo Lab | MIT | commit [`bebbbe1`](https://github.com/lemomo-ai/lemo-opuscar/commit/bebbbe1aa92a3cb4bb6f83500e61b23a17d1aa00) |
| **OpenMontage**: directing guides for voice, sound and review | calesthio | AGPL-3.0 | commit [`195eab2`](https://github.com/calesthio/OpenMontage/commit/195eab24478dc9363326aec437aefc3701635ddf) |
| **diorama**: playbook and code kit for pixel-art dioramas in three.js | Nehal Kanak (sloemo01) | MIT | commit [`37739e8`](https://github.com/sloemo01/diorama/commit/37739e804f67f4bcb445da635e6bedb060c704c6) |

An existing clone is never changed. Engines that lemo-opuscar installs: three.js (MIT), Kokoro TTS (Apache-2.0), faster-whisper (MIT), VCSL samples (CC0), Playwright (Apache-2.0). You install ffmpeg (LGPL/GPL) yourself.

## Code in this kit that derives from them

| Where | From | Licence note |
|---|---|---|
| `skills/deck-film/example/src/engine/` | the diorama kit's templates, adapted | MIT; the notice is kept next to the code as `LICENSE-diorama-kit` |
| `skills/deck-film/example/fonts/` | Barlow (Regular, Medium, SemiBold, Bold) by The Barlow Project Authors | SIL OFL 1.1; `OFL-barlow.txt` next to them |

## Used, not included

| What | Why it is not here | How to get it |
|---|---|---|
| **superpowers** (brainstorming, plans, verification) by Jesse Vincent, MIT | a Claude Code plugin with its own updates; optional | in Claude Code: `/plugin install superpowers@claude-plugins-official` |
| **pptx skill** by Anthropic | "All rights reserved" | it comes with Claude; without it, read a .pptx as a zip or with python-pptx |

## Inside the film
Credits of the film itself (voice, samples, engine) are in [`skills/deck-film/example/CREDITS`](skills/deck-film/example/CREDITS).
