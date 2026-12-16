# TREATMENT (English version): One Day of MH in Wafer Sort

Senior Project 5-minute video, Chula IE × Analog Devices (Thailand). 300 s, 1920×1080, 24 fps, English narration.
Facts: the owner's deck `MH-Wafersort-Final-DMAIC-v3.pptx` and the video brief. The Thai first cut is kept in `_v1/`.

## What changed from the first cut, and why

The owner asked for English, better picture quality, 2D infographics built from the deck's elements, and a revised script.
- **Look**: the deck's own design (Barlow, ADI blue and navy, pale panels, big numbers, chevrons). One 8 px spacing grid,
  120 px side margins, one page head (chapter, title, lead) on every 2D scene.
- **3D only where it helps**: the opening (plant → floor) and the walk-through of one lot (S03). Only the MH zone is in
  colour; the rest of the floor is pale, with smooth anti-aliased shading. The deck's seven-step lot flow sits under
  the picture and lights up step by step, with the time of each step.
- **Script** rewritten from the deck's speaker notes: the “+6” = 18 h rule is explained before it is scored; the trials
  are the deck's five steps; the result and its limits are stated the same way as in the deck.

## Scenes (times from `timeline.json`)

| # | Time | Picture | Deck slides |
|---|---|---|---|
| S01 | 0:00 | Plant, roof lifts, the Wafer Sort floor; the question; `90+ → 20 min` | 1, 2 |
| S02 | 0:18 | 2D: wafer and lot, lot flow, 84 testers · 3 MH · 14.7 lots a day | 4 |
| S03 | 0:36 | 3D walk-through with the step bar: Decide → Withdraw → Prepare → Ricmar → Test → Check Map → QA, return | 5 |
| S04 | 1:22 | 2D: Pareto of a shift; Check Map 49%, withdrawal 7%, "we fixed this first" | 17, 18 |
| S05 | 1:47 | 2D: today's round on the EWB, three other systems, the “+6” timeline, 80+ testers = 90+ min | 6, 10, 54 |
| S05B | 2:30 | 2D (cut 5b): why MH withdraw a day ahead: 1 making the list takes 90+ min a round · 2 the Die Bank takes 1.3–2 h (estimate) · this project fixes the first | 6 |
| S06 | 2:52 | 2D (cut 4): the cross-check is the waste (real EWB and Statusphere screens) · the hypothesis · 1,567 checks as dots · 97% the same answer · "We trust the EWB" | 13, 20, 59 |
| S09 | 3:17 | 2D (cut 5/6): hours left = running lot + lots already waiting → GENERATE 24 h LIST → four bands (07–13 must, the rest optional) · MUST = hours left < 8 (6 h + 2 h Die Bank) · the board (green, red, grey) | 18–20 |
| S10 | 3:55 | 2D: 90+ → 20 min; the list checked against when each tester really ran out, band by band: 100% · 95% · 70% · 64% (1,567 checks) | 21, 25 |
| S11 | 4:32 | 2D: 140 ÷ 62.9 = 2.2 × 5.8 ≈ +13 (estimate); one button, MH still decide; next: check the WIP, shorten the window (plan); closing card | 22, 25, 26 |

## Sound

Narration: Kokoro `af_heart`, offline, speed 0.97, a little slower on numbers and takeaways. Backing track as in the
first cut (72 BPM, vibraphone, harp, soft bass), about 17 dB under the voice while it speaks. Two mixes: voice + music,
and music only. Light foley on step changes and reveals.

Cut 4 (30 Nov 2026): English subtitles are burned into the picture, one line at the bottom centre, in a strip that every scene keeps clear (content ends by y = 972). Length 298.9 s.

Cut 5 (30 Nov 2026): S07 and S08 are cut (the 24.5 h number and the window trials). S09 is the one-button 24 h list in four bands; S10 scores it band by band; S11 ends on "One button, a 24 h list. MH still decide." Length 266.5 s.

Cut 6 (30 Nov 2026): S10 scores the list against when each tester really ran out (07–13 MUST 100%); S09 gains the must rule (under 8 hours left). Length 298.4 s.
