---
name: deck-film
description: Use when someone wants a narrated explainer film about a project, a process or an improvement, built from its slide deck or report, with 2D infographics in the deck's own look, an optional 3D walk-through of the real floor, an offline voice and subtitles burned into the picture. Also use when changing, shortening, re-voicing or continuing the film One Day of MH in Wafer Sort, or when a film must prove that every number on screen comes from a source.
---

# Project film from a slide deck

## Overview
Proven on *One Day of MH in Wafer Sort* (cut 6: 298.4 s, 1080p, 24 fps, 10 scenes, built on a 16 GB laptop with Intel graphics). Four ideas make it work:
- **Copy the worked example instead of starting blank.** [example/](example/) is the complete source of that film, without the voice files and the outputs.
- **The script drives everything.** `voice/lines_en.json` → voice → `timeline.json` → picture, subtitles and sound cues. A scene never uses fixed seconds: it reads the time of a narration line (`Ln('s09_3b').t0`).
- **Every number on screen has a source.** `FACTS.md` lists each number with its slide; `tools/audit.mjs` stops the build on any number that is not listed.
- **Check before you render.** The picture takes 12–15 minutes. Voice fit, numbers, wording, subtitles and reading time are all checked without rendering.

Paths that start with `scripts/`, `example/` or `references/` are inside this skill's folder. Every command runs from the library root, `~/lemo-opuscar`.

## Before you start
Run `sh "<this skill's folder>/scripts/setup.sh" --check` (Git Bash on Windows).
- **Anything `!` or `✗`:** run it without `--check`. It downloads lemo-opuscar (render, voice and sound tools), OpenMontage (directing guides) and the diorama playbook (the 3D look) at the versions that made the film, about 2 GB, 10–20 minutes, once. Run it in the background.
- **The font needs no install.** Barlow travels with the film in `example/fonts/` and the page loads it itself. A new film copied from the example keeps it.
- **To work on the MH film itself:** `sh scripts/setup.sh --film` copies the example to `~/lemo-opuscar/films/mh-wafersort`. Then read [references/mh-film-handover.md](references/mh-film-handover.md) first.

OpenMontage needs no install: read `~/OpenMontage/skills/meta/voice-performance-director.md` and `reviewer.md` and apply them. Windows problems: [references/gotchas.md](references/gotchas.md).

## The pipeline
`sh films/<name>/build.sh` runs all of it. While working, run the steps one at a time ([references/pipeline.md](references/pipeline.md) has every command, what it reads and what it writes).

| Step | Tool | Stops the build when |
|---|---|---|
| Voice and fit | `tools/voice_en.py` | a subtitle piece is too long, too short or too fast; the film is over 300 s |
| Sound cues | lemo `events.mjs` | |
| Numbers, wording, subtitles | `tools/audit.mjs` | a number is not in FACTS.md; a forbidden word or a real ID; a subtitle differs from the script or covers something |
| Reading time | lemo `readcheck.mjs --step 0.1` | a text is on screen too briefly (lines starting `BAD`) |
| Picture | `tools/render.mjs --segs 8` | |
| Sound | `mix.py`, `tools/mux.py` | |
| Finished files | `tools/verify.py` | over 300 s, wrong size, loudness off −14 LUFS, narration missing in A or present in B |
| Review material | `tools/subsheet.mjs`, `tools/script.mjs`, `tools/report.mjs` | |

## Changing a film that exists (the usual job)
1. **Read the request against the film.** Open `voice/lines_en.json`, `timeline.json` and the scene file, and find exactly which lines, texts and numbers change.
2. **Tell the owner the change list and wait for a yes.** One short list: what is added, what is removed, what moves, and the new length. Never render first. This is the owner's standing rule.
3. **Check every new number yourself** against the owner's data or deck before it goes on screen. Add it to `FACTS.md` with its source and to `ALLOWED` in `tools/audit.mjs`. A number you cannot reproduce is not shown.
4. **Back up the source** to `_cutN/` (the `src`, `tools`, `voice/lines_en.json`, `mix.py`, docs). Check file dates first: another session may have edited the folder.
5. **Change only the named points.** Edit the lines, run `voice_en.py`, then fix the scene. When a new line does not fit, cut words elsewhere; do not let the voice speed up (the printout shows the speed per scene, 0.97 is normal).
6. **Checks without rendering**, then stills of every changed moment, then render. Delete `out/segs` first: the segment cache does not notice picture changes.
7. **Finish**: mix, mux, verify, subtitle sheet, report page. Look at real frames from the finished file before saying it is done.

## A new film
1. **Facts.** Read the deck (text and pictures). Write `FACTS.md`: one row per number with value, slide and the quoted words. Unmeasured values are labelled "estimate"; nothing is invented.
2. **Ask one question at a time**: language, voice (default Kokoro `af_heart`, speed 0.97, offline), length limit, what must not be shown.
3. **Copy [example/](example/)** to `~/lemo-opuscar/films/<name>/`. Rename what is film-specific: `N` in `build.sh`, `NAME` in `tools/verify.py`, the file name in `tools/subsheet.mjs`, `NAMES` and the texts in `tools/report.mjs` and `tools/script.mjs`.
4. **Treatment and script.** `TREATMENT.md` (story, scene list, sound plan), then `voice/lines_en.json`. Show the script before building scenes.
5. **Voice.** Set `BUDGET` in `tools/voice_en.py` (seconds per scene, in scene order). Generous budgets first, read the measured speech, then tighten.
6. **Scenes** in `src/scenes/en/`, with the 2D kit `src/ui/kit.js`: [references/scenes.md](references/scenes.md). Keep 3D for a physical place only.
7. **Sound.** `events()` in `src/scenes/en/index.js` gives the cues; `mix.py` has the backing track and its sections per scene.
8. Then steps 6–7 of the list above, and [references/checks.md](references/checks.md).
9. **Review and report.** Re-read the original request, score the result against it, fix what is clearly improvable (3 rounds at most), then report with the honest gaps. Publishing: [references/publish.md](references/publish.md).

## Rules
- **Privacy.** No real tester, lot, product or staff names and no student ID in the picture or in any public file. Use `TESTER-026`, `LOT-0131`, "Tester A". Screenshots are masked before use.
- **Honest numbers.** An estimate says "estimate", a model says "by our model", a best case says "best case" (`MUST_SAY` in `audit.mjs` checks these captions).
- **Look.** 2D graphics in the deck's style: Barlow, blue `#0067B9`, navy `#00325C`, panels `#F5F6F7`, generous spacing. The bottom strip below y = 972 belongs to the subtitle.
- **Nothing leaves the PC.** Voice, speech check, render and mix all run offline.

## Common mistakes
| Mistake | Fix |
|---|---|
| Rendering before the owner saw the change list | List the changes, wait for the yes. |
| Adding a line to a film that is 1.6 s under its limit | Cut words elsewhere first; `voice_en.py` fails over 300 s. |
| Different numbers of `\|` marks in `text` and `say` | Both carry the same cut marks; the mark is never spoken or shown. |
| Re-rendering after a picture change with `out/segs` still there | Delete `out/segs`, or the old segments are joined in. |
| Two browsers rendering at once | One at a time: about 1.5 GB each, and the build gets killed for low memory. |
| Removing a scene but leaving its name in `mix.py`, `BUDGET` or the `fns` map | Search the scene id in `mix.py`, `tools/` and `src/scenes/en/index.js`. |
| Trusting a number because it is in the brief | Re-run the owner's own script on the data; stop and ask if it differs. |
| Bare `python3` on Windows | Use `~/lemo-opuscar/.venv/Scripts/python.exe` with `PYTHONUTF8=1`. |
