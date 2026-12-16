# The pipeline, step by step

Run everything from the library root (`cd ~/lemo-opuscar`). `PY` is the library's Python: `.venv/Scripts/python.exe` on Windows, `.venv/bin/python` elsewhere, always with `PYTHONUTF8=1`. `F` is the film folder, `films/<name>`.

| # | Command | Reads | Writes |
|---|---|---|---|
| 1 | `PY F/tools/voice_en.py` (add `--check` to read every line back with Whisper) | `voice/lines_en.json` | `voice/<id>.wav`, `voice/dur.json`, `timeline.json`, `subs.json`, `cues.json` |
| 2 | `node core/render/events.mjs F` | the page | `events.json` (sound cues) |
| 3 | `node F/tools/audit.mjs` | the page, `subs.json`, `lines_en.json` | `out/audit.txt`, `out/texts.txt` |
| 4 | `node core/render/readcheck.mjs F --step 0.1 > F/out/readcheck.txt` | the page | lines starting `OK` or `BAD` |
| 5 | `node core/render/still.mjs F 12 95.5 240 --out F/out/look` | the page | review stills (`--q "subs=0"` hides the subtitle) |
| 6 | `node F/tools/render.mjs --segs 8` | the page | `out/segs/seg_N.mp4`, then `out/video.mp4` |
| 7 | `PY F/mix.py` | `timeline.json`, `events.json`, `voice/*.wav` | `out/mix_voice.wav`, `out/mix_music.wav`, `out/stems/` |
| 8 | `PY F/tools/mux.py out/video.mp4 out/mix_voice.wav <N>-voice.mp4` (and the same with `mix_music.wav` → `<N>-music.mp4`) | picture + mix | the two finished films, −14 LUFS |
| 9 | `PY core/render/srt.py F/cues.json F/<N>.srt` | `cues.json` | the subtitle file |
| 10 | `PY F/tools/verify.py` | the two films | `out/verify.json`, `out/review/min_N.jpg` (a frame every 2 s) |
| 11 | `node F/tools/subsheet.mjs` | the voice film, `subs.json` | `out/review/subs_N.jpg` (one frame per subtitle piece) |
| 12 | `node F/tools/script.mjs` | `timeline.json` | `script-EN.json`, `DUBBING-SCRIPT.md` |
| 13 | `node F/tools/report.mjs` | all of the above | `out/report.html` (the page the owner looks at) |

Create `F/out` once before the first run (`mkdir -p F/out`).

## The script file: `voice/lines_en.json`
One object per narration line:

| Field | Meaning |
|---|---|
| `id`, `scene` | `s09_3b`, `S09`. Scenes ask for a line's time by this id. |
| `text` | What the subtitle shows. Digits and short forms: "90 minutes", "MH", "EWB". |
| `say` | What the voice speaks. Spell letters and numbers: "M H", "E W B", "ninety", "foop" for FOUP, "Status-sphere". |
| `\|` | Where a line is cut into one-line subtitle pieces. The same number of marks in `text` and `say`. Never spoken, never shown. |
| `slow` | Speak this line slower by this much (0.03–0.05) for numbers and takeaways. |
| `after` | Extra pause after the line, in seconds, so the picture can be read. |

## Fitting the voice: `tools/voice_en.py`
- `BUDGET`: seconds per scene. The order of this dict is the order of the scenes. The sum is the film's length.
- `LEAD`, `TAIL`: silence before the first and after the last line of a scene (defaults 0.7 and 0.6 s). `GAP_CAP`: the longest pause between lines in a scene.
- The base speed is 0.97. When a scene's lines do not fit its budget the voice is sped up, to 1.10 at most. Treat any speed above 0.97 in the printout as "too many words": trim the lines instead.
- Subtitle rules: 62 letters at most, 1.3 s on screen at least, 20 letters a second at most. A failing piece is printed with the reason; move its `|` marks or add `slow`.
- The run fails when a subtitle rule breaks or the total is over 300 s.

## Rendering: `tools/render.mjs`
- Eight segments, one browser at a time, about 65–120 s each on Intel graphics. A stopped run resumes: finished segments are skipped.
- To split the work: `--only 0,1,2,3`, then `--only 4,5,6,7`, then once more without `--only` to join.
- **Delete `out/segs` after any picture change.** A segment that exists is never rendered again.
- One render at a time. A browser needs about 1.5 GB.

## Sound: `mix.py` and `tools/mux.py`
- `mix.py` writes its own backing track (72 BPM, VCSL samples, synthesised bass and foley) and places foley on the cues in `events.json`. Its sections are tied to scene ids (`SC['S06']` and the like): rename or remove them together with the scenes, or it fails with a KeyError.
- A is narration + backing track (ducked under the voice); B is the same without narration, the base for the owner's own dub.
- `mux.py` copies the picture untouched and normalises the sound to −14 LUFS, true peak target −2.5 dB (AAC adds about 0.6 dB).
