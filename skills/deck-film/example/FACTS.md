# FACTS (English version): every number and claim on screen, and where it comes from

Sources, in order: the owner's final deck `MH-Wafersort-Final-DMAIC-v3.pptx` (26 Nov 2026; slide numbers below),
the owner's notes of 26 Nov 2026, and the video brief `video-brief\MH-Wafer-Sort-5min-PRD-TH.md`.
Rule of the film: nothing is drawn that is not in this table. `tools/audit.mjs` fails the build if a number appears
on screen that is not listed here, if a real tester or lot ID appears, or if any Thai text is drawn.

## Owner's notes of 26 Nov 2026

| Note | Used as |
|---|---|
| MH table = a normal table with a computer and a barcode scanner | the three MH CSP desks in the 3D floor |
| Wafer Sort is on Floor 1 | S01 tag `Wafer Sort · Floor 1` |
| Ricmar photo, black FOUP photo | outline of the Ricmar and the FOUP models; "black FOUP" in S03 |
| MH use a cart, 6–8 lots a trip (aluminium, two tiers) | the cart in S03; `6–8 lots on a cart` |
| MH push the cart themselves from the MH station; the time is one leg; the lots are a mix of FOUPs and canisters (revision note) | S03: MH C takes the cart parked at the desks, pushes it to the pass box, loads FOUPs and canisters, pushes it back |
| Opening: a better, more detailed factory (revision note) | S01, 0–7 s: campus model built from public press photos of the plant; no claim about where Wafer Sort is inside it |
| First tester slowly with real time, compare with Statusphere, decide, then the fast scroll (revision note) | S05 |
| No terminal: "the hours on the EWB + our rule = the list", then tick / write why / extra lot (revision note) | S09 (cut 4; S08 and this S09 were cut in cut 5) |
| QA time is irrelevant | the QA step shows no time |
| Ricmar and ink map: use the time-study minutes | S03 uses the deck's per-lot times (slide 5) |
| "make it all English", "use my slide elements", "2D infographics" | English narration and text; 2D scenes follow the deck's layouts |

## Numbers

| On screen | Scene | Kind | Source |
|---|---|---|---|
| `90+ min` a round | S01 S03 S05 S10 | timed, before | deck 2, 5, 25 |
| `20 min`, with `day round we timed · best case` | S01 S10 | timed, best case, day round (5 Nov) | deck 25 |
| `3 MH on each shift`, `84 CSP testers in the system`, `14.7 lots withdrawn a day`, `07:00–19:00` | S01 S02 | station facts | deck 4 |
| Lot flow: Die Bank → Withdraw lot → Tester → Check Map → QA check → Return lot | S02 | process | deck 4 |
| Steps and times: Decide `90+ min` · Withdraw `4.7 min` · Prepare `14.2 min` · Ricmar `6 min` · Test `Varies` · Check Map `2 × 14 min` · QA, return | S03 | per-lot model from the time study | deck 5 |
| `6–8 lots on a cart` | S03 | owner, 26 Nov | note above |
| `≈ 6–7 min one way`, incl. waiting at the pass box | S03 | owner's account, 21 Oct | brief §7.5 |
| `About an hour of MH work for every lot` | S03 | 62.9 min a lot | deck 5 |
| Pareto `49% 13% 11% 10% 7% 2% 2% 5%`, cumulative `73%`, `1,800 work minutes`, `3 CSP MH`, windows on `19, 20 and 27 Oct` | S04 | observed shift built from three windows | deck 17 |
| `80+ testers`, four systems (EWB, Statusphere, Camstar, IGS) | S05 | today's round | deck 6, 10, 54 |
| `“+6” = 18 hours`, `12 h day shift + 6 h`, `07:00 19:00 01:00 07:00` | S05 | the rule MH tell | deck 6 |
| One tester, slowly: `25 wafers left` (of 25) · `1.72 h a wafer` (planned) · `43.0 h of work` | S05 | the EWB block of the deck's worked example, tester and lot names replaced | deck 12 |
| Statusphere: `wafer 24 done at 07:04` · `Real: 0.93 h` · `56 min, 06:08 to 07:04` · `Not close` (plan 1.72 h) | S05 | the tester's own log for the same lot, equipment ID replaced | deck 11, 12 |
| `This tester: 43 h of work left` · `more than 18 h, so it runs past 01:00` · `WAIT` | S05 | the “+6” rule applied to that tester | deck 6 |
| Clock `00:00 …` beside the first tester = real film seconds; then `fast-forward` to `90+ min` · `timed: one round, by hand`; counter `Tester 1…84 of 84` | S05 | the clock shows film time, not a per-tester measurement; 90+ min is the timed round | deck 2, 5, 25 |
| `25 / 5`, `6.7` inside the EWB shot; `LOT-R`, `LOT-N`, `TESTER-A…F` | S05 S09 | real reference shot, names replaced | brief §8.1 |
| `90+ min a round`: MH check `80+ testers in 4 systems`, with a rule in memory, so MH do it once and take a day ahead | S05B | reason 1 for withdrawing a day ahead; own timing, day round, Oct 2026 | deck 6 |
| `1.3–2 h` (`estimate`) from the request until the lot is released from the Die Bank; `one release wait of 87+ min seen on 6 Aug`, so MH ask early | S05B | reason 2; an estimate, not a timed figure; spoken "about 1.3 to 2 hours" | deck 6, 26 |
| The cross-check: `EWB` against `Statusphere`, `Camstar`, `IGS`, by eye, for `80+ testers, every round` | S06 | what MH do today; the waste the project leans | deck 6, 10, 20 |
| `1,567 checks` · `88 lots · 2,055 wafers` · EWB hours left vs the real lot end (Statusphere) | S06 | the test of the hypothesis "the EWB can be trusted on its own"; spoken as "more than 1,500 times" | deck 13 |
| `97% same answer · 1,524 of 1,567` · `43 different answer` · `1.03 median EWB ÷ real` (`1.00 = exact`) · the answer = does the lot end within 24 h | S06 | result of the test; 1,567 − 1,524 = 43 (35 listed late, 8 early) | deck 13, 59 |
| `One button: a 24-hour list, in four bands` · `running lot + lots already waiting = hours left` · `GENERATE 24 h LIST` | S09 | cut 5 product: the web board's one button; the hours come from the EWB | owner, 30 Nov; deck 19, 20 |
| Bands `07:00–13:00 Must: withdraw now` · `13:00–19:00`, `19:00–01:00`, `01:00–07:00 Optional: early is fine` | S09 | the 24 h list from 07:00, in four clock bands; 07–13 is a must, the rest optional | owner, 30 Nov; deck 19 |
| The list of `16 Nov, 08:21`: `TESTER-026 LOT-0131 0.0 h` · `TESTER-028 LOT-0154 8.6 h` · `TESTER-046 LOT-0212 10.1 h` · `TESTER-004 LOT-0015 10.5 h` · `TESTER-045 LOT-0202 14.1 h` · `TESTER-079 LOT-0282 19.0 h` · `TESTER-031 LOT-0164 20.3 h` · `TESTER-089 LOT-0321 22.0 h` (8 lots) | S09 | real output of the web for that EWB copy; tester and lot names replaced as on the deck | `web30/band/list24.png`, deck 19 |
| Board legend `green = running` · `red = withdraw (07–13)` · `grey = no number: MH check` · `13–07 early: GENERATE`; red row `withdraw: runs out in 0.0 h` | S09 | the board before GENERATE (Thai legend shown in English); screenshot `assets/15-board-24h.png` | deck 20 |
| `Tester ran out in this band: was its lot listed in time?` `07–13 MUST 100% · 795 of 795` · `13–19 OPTIONAL 95% · 386 of 407` · `19–01 OPTIONAL 70% · 81 of 116` · `01–07 OPTIONAL 64% · 62 of 97` | S10 | cut 6: each of the 1,567 EWB checks is treated as a 07:00 moment; the real run-out gives the band, and the lot counts as listed in time if the EWB hours put it in that band or an earlier one (MUST = EWB hours left < 8). Re-run on 30 Nov 2026 with the owner's `video-cut6/pwc5.js` on `ewb-history/realtime/per-wafer-checks.csv`: all four rows reproduce | owner's cut-6 brief; deck 21 |
| `In time = listed in that band or an earlier one.` · `Further away = less sure, so only 07–13 is a must.` · `1,567 EWB checks · 88 lots · 19 testers · Oct–Nov` | S10 | how the panel is read; the data behind it | owner's cut-6 brief |
| `MUST = hours left < 8` · `6 h band + 2 h for the Die Bank` | S09 | cut 6: the must band is the 6-hour band plus 2 hours for the Die Bank, so the lot arrives before the tester runs out (the Die Bank time is the 1.3–2 h estimate of S05B) | owner's cut-6 brief; deck 6 |
| `target ≤ 72 min`, `−70 min a round back` | S10 | KPI of objective 3; 90 − 20 | deck 15, 25 |
| `140 min a day back`, `70 a round × 2 · night assumed` | S11 | estimate: night round taken as the day round | deck 25, 26 |
| `÷ 62.9` · `= 2.2` · `× 5.8` · `≈ +13 more testers (estimate, from our model)` | S11 | model, whole Wafer Sort | deck 26 |
| `≈ $7,200 a year, if the plant adds those testers (estimate)`, `Cost avoided, not a job cut` | S11 | cost avoided | deck 26, 27 |
| `Kittayod Watamathurot`, `Advisor: Poom Luangjarmekorn`, `IE Co-op Final Project 2026`; the project title and the two organisations as small credit lines | closing card | deck cover | deck 1 |

## Not shown, on purpose

- Any count of stopped testers or lost output (no data). The old "Why it matters" scene (tester waits, ≈ 97% busy) was cut in cut 4.
- The screens of Camstar and IGS (only their names appear). The Statusphere equipment ID field.
- QA time (owner: irrelevant). The n8n headcount side project. Check Map automation.
- MOVE, yellow status, CHANGE LOG, automatic withdrawal in EDS, live links to EWB / Statusphere / Camstar / IGS.
- Real lot IDs, tester names, product names, staff names, the student ID.
- 27 h shadow rule, the 17-day backtest score (191 of 224), exact-lot 79%. A terminal or any code on screen.
- Cut 5: the 24.5 h number, the window trials (18 h “+6”, 19–27 h), the blind tests (82%, 85% vs 56%) and the 90% target: the story is now one button and a 24 h list, scored band by band.

## Changes from the first (Thai) version

- English narration and text; 11 scenes instead of 12. "How MH work" is now one walk-through of the seven steps (S03).
- Script revised from the deck: the “+6” = 18 h rule is explained; the trial story uses the deck's five steps
  (collect, try 5 windows, blind test 82%, revise to 24.5 h, blind test on new days 85%).
- The result claims are unchanged: 90+ → 20 min (best case, day round), 85% vs 56% on 7 new days, target 90% not yet met.

## Revision of 26 Nov 2026 (owner's five points; the rest untouched)

1. 0–7 s: new campus model (ribbon façade, glass corner towers, lobby with logo, forecourt, fence and gate, solar car park, older plant beside it), built from public press photos.
2. From 0:42: MH C takes the cart at the MH station, pushes it to the pass box, loads a mix of FOUPs and canisters and brings it back. `≈ 6–7 min one way`.
3. S05: the first tester is done slowly with a real-time clock, the Statusphere log is opened to compare (plan 1.72 h a wafer, real 0.93 h), the “+6” rule gives WAIT, then the fast scroll through 84 testers to `90+ min`.
4. S08: card 4 says "Backtest again", not "revise".
5. S09: no terminal. Hours on the EWB + our rule = the list; then tick, write why, or note an extra lot.
6. Length 299.75 s (not over 5 minutes). The owner will record his own voice over the music version.

## Cut 4, 30 Nov 2026 (owner's four points)

1. **English subtitles burned into the picture**, both versions: one line, bottom centre, white on a navy pill, 85 pieces.
   They are the narration word for word, cut at hand-placed marks and timed to the pauses in each line's recording.
   The build fails if a piece is over 62 letters, on screen under 1.3 s, faster than 20 letters a second, differs from
   the script, or sits over anything (the overlay under the pill is measured every 0.1 s).
2. **New S06 "Can the EWB stand alone?"** replaces "Why it matters": the cross-check is the waste, the hypothesis,
   1,567 checks against the real lot end, 97% the same answer, so the project trusts the EWB.
3. **S08** now shows that MH's own 18 h rule fails on EWB hours and scores the five windows **in lots**
   (on the list / missed / extra), then the tests as before.
4. **Shorter**: S07 is two lines, the closing card holds about 4.5 s. Length 298.9 s.

Words changed from the approved plan, to stay under 5:00 at the normal voice speed: "157 of 192" is on the card and
not spoken; the sentence "A longer window lists more lots, but adds extra ones" was dropped (the table shows it);
S07's line "MH get one list, and still decide" was dropped (it is said in S11 and on the closing card); the subtitle
speed limit is 20 letters a second (the narration itself runs at about 17).

## Cut 5 (30 Nov 2026)

- S07 (one number, one IF) and S08 (finding the number) are cut: 2:56–3:53 of cut 4.
- S09 is the web's one button: a 24 h list from 07:00 in four bands (07–13 must, the rest optional); the board shows green, red and grey.
- S10 right panel: the list scored band by band against MH's real withdrawals (26 days), plus 1,318 of 1,318 run-outs before 01:00.
- S11: points are now `One button`, `MH still decide`, `Next: check the WIP each round, then shorten the 24 h window, step by step (plan)`; closing card `One button, a 24 h list.`

## Cut 5b (30 Nov 2026, owner's note on the cut-5 brief)

- New scene S05B "Why MH withdraw a day ahead", after "How MH decide today" (deck slide 6): making the list takes
  90+ min a round, so MH do it once and take a day's lots; a lot takes about 1.3–2 h (estimate) to leave the Die Bank,
  so MH ask early. The project takes on the first.
- The Die Bank is not presented as a bottleneck: it left the ending. S11's third point and last line are now
  "check the WIP every round, and shorten the 24-hour window, step by step" (a plan, deck slides 25–26).
- Length 289.5 s. Scenes S01–S05 keep their script and timing.

## Cut 6 (30 Nov 2026, owner's brief video-cut6/CLIP-EDITS.md)

- S10 right panel: no longer "lots on the list that MH really withdrew" (57 / 86 / 78 / 66%). It now asks, for every tester
  that ran out in a band, whether its lot was on the list in time: 07–13 MUST 100% (795 of 795), 13–19 95% (386 of 407),
  19–01 70% (81 of 116), 01–07 64% (62 of 97). The further away, the less sure, which is why only 07–13 is a must.
- "1,318 of 1,318 run-outs before 01:00" is no longer on screen (it is still true: 1,318 of the 1,567 checks ran out
  within 18 h and all had EWB hours under 24).
- S10 narration: the three cut-5 lines are replaced by the four lines of the brief.
- S09: one more line, "The must band adds two hours for the Die Bank, so the lot arrives before the tester runs out",
  with a note in the must column: MUST = hours left < 8 (6 h band + 2 h for the Die Bank).
- Kept from cut 5b: scene S05B (why MH withdraw a day ahead) and the ending without the Die Bank. Length 298.4 s.
