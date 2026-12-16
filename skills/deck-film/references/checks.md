# Checks before saying "done"

Run them on the finished files, not on the page. Report every failure as it is.

| Check | How | Pass |
|---|---|---|
| Length | `out/verify.json` → `dur` of both files | not over the limit (300 s for the MH film) |
| Picture | `verify.json` → `w`, `h`, `vcodec` | 1920×1080, 24 fps |
| Loudness | `verify.json` → `I`, `TP` | −14 LUFS ± 1; peak under −1.5 dB |
| Narration is in A | `verify.json` → `script_words_found` (Whisper reads the film back) | 85% or more, no scene far below |
| No narration in B | `verify.json` → `words_heard` | under 25 words (noise) |
| Numbers and wording | `out/audit.txt` | "no problems": every number in FACTS.md, no forbidden word, no real ID, captions present |
| Subtitles | `out/audit.txt` | every piece seen, same words as the script, nothing under the pill (worst value ≤ 7 of 255) |
| Reading time | `out/readcheck.txt` | no line starts with `BAD` |
| Frames | `out/review/min_N.jpg`, `subs_N.jpg` | you looked at them: nothing cut off, no overlap, no empty frame |
| The request | the owner's own words | each asked point is in the film; anything left out is named in the report |

Then build `out/report.html` (`tools/report.mjs`) and open it for the owner: the two films, the table of checks, the changed scenes as frames, one frame per subtitle piece. The owner decides by looking.

What the checks cannot do:
- **Hear.** Loudness and the words are measured, the feel is not. Ask the owner to listen once.
- **Read screenshots.** Text inside an image is not audited. Look at every image yourself for names and IDs before it goes in.
- **Judge the story.** Read the script aloud against the deck's own order of ideas.
