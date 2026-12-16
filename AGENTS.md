# Instructions for agents

- **Asked to install or set up this kit** (or given only its link): follow "For the AI agent: install steps" in [README.md](README.md). In short: `sh setup.sh`, then `sh setup.sh --check`.
- **Given an idea or a wish for something to be made** (a video, a game, a small tool), however short: use [skills/idea-to-build/SKILL.md](skills/idea-to-build/SKILL.md) before anything else. The first reply says what you understood, names the worked example, states your defaults and asks one question. It does not build.
- **Asked to run or change the game Firecracker Yield**: [docs/RUNBOOK-GAME-EVENT-TH.md](docs/RUNBOOK-GAME-EVENT-TH.md), then [skills/party-game/SKILL.md](skills/party-game/SKILL.md). The game is in [examples/firecracker-yield/](examples/firecracker-yield/). Never deploy during an event.
- **Asked to change or continue the MH film, or to make a new project film**: [docs/RUNBOOK-MH-FILM-TH.md](docs/RUNBOOK-MH-FILM-TH.md), then [skills/deck-film/SKILL.md](skills/deck-film/SKILL.md). The film tools are installed by `sh setup.sh --video`; film commands run from `~/lemo-opuscar`, not from this folder.
- **Before a slow or outward step** (rendering a film, deploying a game): give the person the list of changes and wait for a yes.
- **Talk to the person in their language.** The guides in `docs/` are in Thai for the people; the skills are in English for you.
- **This repository is public.** Never add a slide deck, raw screenshots, a floor plan, data files, or real tester, lot, product or staff names. The film source here is a cleaned copy; do not replace it with a bulk copy of a working folder.
