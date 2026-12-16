# Problems already met, and their fixes

## Windows and the library
- **`setup.sh` of lemo-opuscar breaks on `C:/` paths.** Set `LEMO_OPUSCAR_HOME=/c/Users/<you>/lemo-opuscar`. This kit's `scripts/setup.sh` does it.
- **The venv has `Scripts\`, the library calls `.venv/bin/python`.** Make a junction `.venv/bin → .venv/Scripts` (the setup script does), or call `.venv/Scripts/python.exe` yourself.
- **Never call bare `python3`.** The Windows Store stub hangs. Use the venv Python with `PYTHONUTF8=1`.
- **`curl` and Python `requests` can fail TLS on a company laptop.** Node's `fetch` and `uv` work. Use Node for downloads.
- **`C:` nearly full.** A render writes about 1 GB into `out/`. Clear old `out/segs` and old cuts' outputs first.

## Rendering
- **One browser at a time.** Two got the build killed for low memory (about 1.5 GB each). Keep to one when free RAM is under 4 GB.
- **The segment cache is blind to picture changes.** Delete `out/segs` before rendering a changed film.
- **A killed build can leave a render process behind.** Close only the process tree you started (`taskkill /T /PID <pid>`); never other people's processes.
- **This ffmpeg has no `-filter_script`.** Use `-/filter:v <file>` with `-fps_mode passthrough` (see `tools/subsheet.mjs`).
- **AAC adds about 0.6 dB of peak.** `tools/mux.py` aims at −2.5 dB so the file stays under −1.5.

## Editing source from an agent
- **Long shell commands fail** (over about 8 kB), and a heredoc turns `\\` into `\` and breaks `\n` and backticks. Write the file with the editor tool, or write a small `.mjs` patch file that does exact-string replacements, run it once and delete it.
- **Give each patch file its own name.** A blocked command once left an old patch behind; running it again duplicated imports.
- **Never patch by line number.** An earlier edit shifts the lines and `sed -i "130s/…"` hits the wrong one. Replace exact strings.
- **`rm` with a relative glob after `cd` is blocked** by the safety check. Delete named files by their full path.
- **Another session may be editing the same folder.** Check file dates, the `_cutN/` backups and `git status` before you start.

## Voice and subtitles
- **Words the voice gets wrong.** Spell them in `say`: "M H", "E W B", "foop" (FOUP), "Rickmar" (Ricmar), "Status-sphere", "one A M". Run `voice_en.py --check` and read what Whisper heard.
- **A piece that fails "too fast".** Move the `|` mark so the pieces are more even, or add `slow` to the line. Narration itself runs at about 17 letters a second; the limit is 20.
- **New lines that overrun.** Do not accept a faster voice. Give generous budgets, read the measured speech per scene, cut words, then set the budgets.
- **Flat-colour measure under the subtitle.** It weights colour by alpha (premultiplied). Without that a 2% shadow reads as a large difference.

## The deck
- **A deck on OneDrive can be mid-sync** ("not a zip"). Copy it to a local folder first.
- **Deck text:** read it with python-pptx (`uv run --with python-pptx …`); **pages as pictures:** PyMuPDF on the exported PDF.

## GitHub
- **A video in a README does not play.** GitHub removes `<video>`; the file page offers a download only. Use a Pages player page: [publish.md](publish.md).
