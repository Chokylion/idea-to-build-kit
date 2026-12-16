# Writing scenes

## The page
`index.html` loads `src/main.js`, which builds the 3D world, the 2D overlay canvas (1920×1080) and the scenes, then exposes what lemo-opuscar's tools call:

| On `window` | Used by |
|---|---|
| `READY`, `DUR`, `render(t)` | every lemo tool (`still.mjs`, the renderer) |
| `EV` | `events.mjs` → `events.json` → `mix.py` |
| `TEXTS(t)` | `readcheck.mjs`: every logged text with its box |
| `SUBS(t)`, `AUDIT(t)` | `tools/audit.mjs`: the texts plus the subtitle and how flat the picture is under it |
| `__no3d = true` | set by the audit, so it reads the overlay without drawing 3D |

Query strings for looking at one thing: `?t=95.5` (start time), `?scene=S09` (one scene only), `?subs=0` (no subtitle, for the poster), `?dbg=1` (scene id and time in the corner).

## Where scenes live
`src/scenes/en/index.js` maps scene ids to functions (`fns`) and draws every scene from 1.2 s before to 1.2 s after its slot, so hand-overs cross-fade. The files of the example:

| File | Scenes |
|---|---|
| `three.js` | S01 (the plant, then the room) and S03 (one lot through MH): 2D overlays on the 3D floor |
| `two.js` | S02, S04 |
| `decide.js` | S05 (how MH decide today: real screens, a clock, the fast scroll through the testers) |
| `trust.js` | S05B, S06 |
| `rest.js` | S09, S10, S11 and the closing card |
| `common.js` | shared pieces: page head `k.head`, stat card `k.stat`, the seven-step bar, `S(id)` and `Ln(id)` |

A scene is one function of `t`. The pattern:

```js
function s05b(t) {
  const s = S('S05B'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);   // scene alpha: fade in and out around its slot
  if (a <= 0.003) return;
  ui.bg(a);
  k.head(t, s.t0 + 0.2, a, 'The problem', 'Why MH withdraw a day ahead', 'Two efforts push MH to withdraw early.');
  const t2 = Ln('s05b_2').t0;                                             // a narration line's start
  const [kf, dy] = rise(t, t2 - 0.2, 0.5);                                // alpha 0→1 and a small upward move
  ui.text('s05b.big', '90+ min', M, 400 + dy, { size: 96, weight: 600, color: C.red, alpha: a * kf });
}
```

Time helpers (`src/ui/kit.js`): `fade(t, t0, t1, in, out)`, `rise(t, t0, dur, px)` → `[alpha, offset]`, `seg(t, a, b)` → 0..1, `lerp`, `clamp`, `ss` (smoothstep), `eo` (ease out), `lin`.

## The 2D kit (`src/ui/kit.js`)
Colours `C` (`blue #0067B9`, `navy #00325C`, `red #C81A28`, `amber`, `green`, `panel #F5F6F7`, tints), page margin `M = 120`, font Barlow (loaded by `index.html` from `fonts/`, weights 400, 500, 600, 700 only).

| Call | Draws |
|---|---|
| `ui.text(id, str, x, y, {size, weight, color, align, alpha, lh, track, mono, base, log})` | text; `\n` breaks lines |
| `ui.label(id, str, x, y, o)` | small tracked capitals (section names, column heads) |
| `ui.chip`, `ui.badge` | pills and numbered badges |
| `ui.rect`, `ui.card`, `ui.circle`, `ui.ring`, `ui.line`, `ui.arrow`, `ui.chev` | shapes |
| `ui.img(key, …)`, `ui.window(…)`, `ui.clip(…)` | a loaded image, a window frame around a screenshot, a clip region |
| `ui.icon(name, …)` | the small line icons |
| `ui.subtitle(str, alpha, check)` | the subtitle pill; drawn last by `index.js`, never by a scene |

## Rules the checks depend on
- **Give every readable text an id.** A text with an id is logged once it is more than 60% visible. `readcheck` then requires it to stay long enough to read, and `audit` checks its numbers and wording. Pass `null` as id, or `log: false`, only for decoration and for credit lines that are not meant to be read in time.
- **Numbers with their captions.** A number that needs a qualifier ("best case", "estimate") is paired with its caption in `PAIRS` and `MUST_SAY` in `tools/audit.mjs`.
- **Keep below y = 972 empty.** The subtitle pill sits at y ≈ 992–1054. The audit measures the overlay under the pill every 0.1 s and fails when it is not one flat colour.
- **Images** are listed in `main.js` (`loadImages`). A missing file is skipped without an error, so check stills after adding one.
- **Short labels need time.** Reading time is about 1.5 s + letters ÷ 15. When `readcheck` says `BAD`, show the text earlier or hold it longer; do not shorten the rule.

## The 3D floor
`src/world/` builds the room (`room.js`, from `layout.js`), the props, the people (`cast.js`) and their moves (`choreo_en.js`); `factory.js` is the plant exterior of the opening. `src/engine/` is the pixel-diorama engine (palette, ordered dither, ink outline) taken from the owner's mh-diorama, which follows the diorama playbook. Only the MH zone is in colour; the rest of the room is pale. `scenes.needs3d(t)` tells the page when to draw 3D at all.
