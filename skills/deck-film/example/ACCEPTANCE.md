# ACCEPTANCE (English version, cut 6, 30 Nov 2026)

Checked on the finished files `MH-WaferSort-5min-EN-voice.mp4` and `-music.mp4` (frames in `out/review/`).

| Check | Result |
|---|---|
| Length, picture | 298.4 s (not over 5 minutes), 1920×1080, 24 fps, both files |
| Loudness | −14.1 LUFS both files; peaks −2.0 / −2.4 dB |
| Narration | In A: Whisper found 97% of the script's words (lowest scene 92%). In B: 2 words heard (noise) |
| Numbers and wording (`tools/audit.mjs`) | 362 texts and 87 subtitle pieces: every number is in FACTS.md, no real IDs, no Thai text, estimates and the prototype labelled |
| Subtitles (`tools/audit.mjs`) | 87 of 87 pieces on screen with the script's own words; longest 62 letters; shortest time on screen 1.6 s; fastest 19.8 letters a second; the overlay under the pill is flat at every 0.1 s (worst 5 of 255, limit 7), so no subtitle covers a text, card, image or line |
| Reading time (`readcheck.mjs`) | 362 of 362 on-screen texts stay long enough to read (subtitles follow the voice and are not in this check) |
| Scenes 1–5 | Same script and the same line timings as cut 3 (largest difference 0.000 s); only the subtitle strip was cleared (place tag, step bar and one note moved up) |
| Department's six questions | Problem S04–S05, the waste and the test S06, idea and product S09, result S10, why care S11; S01–S03 set the scene |
| Not a recorded slide deck | Layouts follow the deck, but every frame is drawn and animated for the film; S01 and S03 are the 3D floor |

## Known gaps

1. I cannot hear the sound. Levels and the narration's wording are measured; the owner should listen once.
2. The voice is a placeholder: an offline English voice (Kokoro `af_heart`). The owner will record his own; `-music.mp4` is the base to dub over and `DUBBING-SCRIPT.md` has every line with its start and end time.
3. The subtitles are burned in and timed to the placeholder voice. A dub that keeps each line inside its window stays in step with them.
4. Camstar and IGS appear by name only; their screens are not shown (the screenshots never arrived as files).
5. No real screen recording of the script and no hand-on-paper shot: the ticks on the list are drawn.
6. Inside the prototype screenshot, a few small Thai notes in the tester rows remain; the legend and the list head are covered with English.
7. The closing card shows the name and advisor from the deck's first slide; committee member and mentor are not on it. The long project title is a small credit line that is not timed for reading.
8. The film is public on GitHub by the owner's decision of 27 Nov 2026.
