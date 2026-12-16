# Handover: "One Day of MH in Wafer Sort"

The Senior Project 5-minute video for *Process Improvement of the Wafersort Material-Handling Operation* (DMAIC, Chula IE co-op at Analog Devices Thailand). Owner: Chokun. This file is what a new person, or a new agent session, needs before touching the film.

## Where it stands (1 Dec 2026)
- **Cut 6 is finished and live**: 298.4 s, English narration and English subtitles in the picture, two files (`-voice.mp4` with the placeholder voice, `-music.mp4` without narration).
- Watch: https://chokylion.github.io/mh-wafersort-video/ · full quality: release `v6` of `Chokylion/mh-wafersort-video`.
- Source: [../example/](../example/) is cut 6. On the owner's PC it is `~/lemo-opuscar/films/mh-wafersort` (with backups `_v1` Thai first cut, `_cut4`, `_cut5b`).
- Scene starts: S01 0:00 · S02 0:18 · S03 0:36 · S04 1:22 · S05 1:46 · S05B 2:30 · S06 2:52 · S09 3:17 · S10 3:55 · S11 4:32. Scenes S07 and S08 were cut in cut 5 (their code is still in `rest.js` and `trust.js`, unused).
- Only 1.6 s under the 5:00 limit: any new line needs a cut somewhere else.
- Not in the kit: the deck, the floor plan, reference photos, the data, the unmasked input of `tools/mask_ewb.py` (it shows real tester names; the masked result `assets/ewb-masked.png` is here, so the build never needs it) and three screenshots of the earlier product (`07`, `08`, `12`) that no scene uses any more; the page reports them as "optional file missing", like the IGS and Camstar pictures.
- In the kit copies of `ewb-masked.png` and `15-board-24h.png` the left menu is covered ("MENU HIDDEN"). The film never shows it (its crops start right of the menu), so the picture is the same.

## The story in one paragraph
Every morning MH must decide which tester gets its next lot. Today they read the EWB board tester by tester, cross-check other systems and add by hand: more than 90 minutes a round. The project trusts the EWB hours (checked 1,567 times against the real end of each lot: 97% the same answer) and gives MH one button that makes a 24-hour list from 07:00 in four bands: 07–13 is a must, 13–19, 19–01 and 01–07 are optional. The round we timed took 20 minutes (best case). MH still decide.

## Rules of this project (the owner's, do not bend them)
- **Tell him the change list before rendering**, wait for "เอาเลย". Reply to him in Thai; the film stays English.
- **Never invent a number.** Unmeasured = "estimate". Every number is in `FACTS.md` with its deck slide. Re-run his own scripts on his data before a new number goes on screen; stop and ask if a count differs.
- **No real tester, lot, product or staff names, no student ID.** On screen: `TESTER-026`, `LOT-0131`, `DEVICE-006`.
- **Wording.** "MH", not "operator", for the people who decide. Soft wording about people: never "wrong" or "missed" about MH. The saving is MH capacity: "cost avoided, not a job cut".
- **The Die Bank is not a bottleneck in this film.** It is one reason MH withdraw early (a lot needs about 1.3–2 h to leave it, an estimate). The must band adds 2 h for it.
- **Look**: 2D graphics in the style of his deck; 3D only for the plant and the lot walk-through. He likes the fast scroll through the testers in S05.
- **Length**: not over 5:00. It does not have to be exactly 5:00.
- **Publishing**: the film is public by his decision of 27 Nov 2026. The deck, raw screenshots, the floor plan and the data stay out of public places.

## Numbers that matter (all in FACTS.md)
| On screen | Meaning |
|---|---|
| 90+ min → 20 min | the decision round, before and the best case timed after |
| 84 testers, 3 MH a shift | the CSP station |
| 1,567 checks · 88 lots · 19 testers · 16 days | EWB hours against the real end of each lot (5–12 Oct, 27 Oct–3 Nov) |
| 97% (1,524 of 1,567), 43 different, median 1.03 | "same answer" = the EWB and the real time agree on "will this lot end within 24 h?" |
| 07–13 MUST 100% (795 of 795) | every tester that ran out in the band had its lot listed in time |
| 13–19 95% (386 of 407) · 19–01 70% (81 of 116) · 01–07 64% (62 of 97) | the optional bands: further away, less sure |
| MUST = hours left < 8 | the 6 h band + 2 h for the Die Bank |
| 140 min a day, about 13 more testers | by the model; "estimate" and "assumed" are on screen |

## Open items
1. **The owner's own voice.** The voice is a placeholder (Kokoro `af_heart`). He dubs over `-music.mp4` with `DUBBING-SCRIPT.md`; each line should stay inside its window because the subtitles are burned in. Then: mux his recording, verify, re-encode the web copies, new release.
2. **He should listen once.** No agent can hear the mix; loudness and words are measured only.
3. **A second, short video is proposed and waits for his yes**: a backtest explainer for the deck slide "How Accurate Is the List?" (about 55 s, English, same voice and subtitle style, colours from the slide). The method to show: at 07:00 the list is made; then the tester log tells which testers really finished in each band; the list is right when those testers were in the band or an earlier one. It compares the list with the tester log, not with the lots MH withdrew. Proposed narration:
   1. How accurate is the list? We tested it on 16 days of real data.
   2. At 7 a.m. we press the button and get a 24-hour list, in four bands.
   3. Then we open the tester log. On 30 October, five testers really finished testing between 7 a.m. and 1 p.m. The list had all five as a must.
   4. Fourteen days like this: 25 of 25.
   5. Counting every wafer finish, 1,567 checks on 88 lots: 795 of 795. 100 percent.
   6. The must band adds two hours, because a lot needs 1.3 to 2 hours to leave the Die Bank. Without it: 761 of 795.
   7. Every tester that finished before 1 a.m. was on the list: 1,318 of 1,318. And must is not too early: 99 percent.

   His brief and the data stay with him (the data has real lot and tester names, so it is not in this kit). Rules of that brief: 16 days, never "30 days"; no per-band percentages for the optional bands; show "07:00 + hours", not real check times; "Tester A", "Lot A" on screen; re-run the counts before rendering.
4. **Optional**: make "97 percent gave the same answer" clearer in the narration (it needs a cut elsewhere).
5. **Never arrived**: IGS and Camstar screenshots (the film shows them by name only); a real screen recording of the script.
6. **Closing card** shows his name and the advisor, as on the deck's first slide. Ask before adding other names.

## History in one line each
- v1: Thai, 3D data graphics ("hard to understand"). → v2/v3: all English, 2D in the deck's look, 3D only for the place.
- Cut 4: subtitles burned in; "can the EWB stand alone?"; shorter ending.
- Cut 5 / 5b: the product became one button and a 24 h list in four bands; "why MH withdraw a day ahead" added; the threshold story (S07, S08) removed.
- Cut 6: results panel = "was the lot listed in time", band by band; the must rule explained.
