import { C, M, clamp, lerp, ss, eo, seg, lin, fade, rise, STEPS } from './common.js';
import { L, TESTER_A } from '../../world/layout.js';

/**
 * Overlays for the two 3D parts: S01 (the plant, the floor, the question) and S03 (one lot through MH,
 * with the deck's lot flow as a step bar). Only the MH zone is in colour; labels are few and all one style.
 */
const CAPTION = [
  ['Which lots to withdraw? MH read the board.', 'a round'],
  ['Push the cart to the pass box: 6–8 lots, FOUPs and canisters.', 'a lot'],
  ['Check the lot, print the setup sheet, make the ink map.', 'a lot'],
  ['Wafers move into a black FOUP. MH load and take out.', 'a lot'],
  ['The Operator takes the lot to the tester.', 'minutes to days, no MH work'],
  ['After each test step, usually twice.', 'a lot'],
  ['Prepare for QA, then back to the Die Bank.', ''],
];

export function sceneThree(ctx, k) {
  const { ui, cast, choreo } = ctx, { S, Ln } = k;

  // ------------------------------------------------------------------ S01
  function s01(t) {
    const s = S('S01');
    if (t > s.t1 + 1.2) return;
    ui.bg(seg(t, 6.3, 6.98) * (1 - seg(t, 7.02, 7.9)));
    const aP = fade(t, 0.7, s.t1 + 0.2, 0.5, 0.4);
    const floorK = seg(t, 7.6, 8.1);
    const placeW = ui.w('Analog Devices (Thailand)', 30, 600) + 56;
    const PY = ui.H - 186;                // the place tag sits above the subtitle strip
    ui.rect(M, PY, placeW + floorK * 262, 64, { fill: C.paper, r: 14, shadow: 'm', alpha: aP });
    ui.text('s01.place', 'Analog Devices (Thailand)', M + 28, PY + 14, { size: 30, weight: 600, color: C.navy, alpha: aP });
    ui.rect(M + placeW - 6, PY + 18, 2, 28, { fill: C.line, alpha: aP * floorK });
    ui.text('s01.floor', 'Wafer Sort · Floor 1', M + placeW + 18, PY + 14, { size: 30, weight: 500, color: C.blue, alpha: aP * floorK });
    // the question
    const tq = Ln('s01_2').t0 - 0.15, [kq, dq] = rise(t, tq, 0.55);
    const aq = fade(t, tq, s.t1 + 0.2, 0.5, 0.4);
    const qw = ui.w('Which tester should get its next lot?', 54, 600) + 96;
    ui.rect(ui.W / 2 - qw / 2, 64 + dq, qw, 112, { fill: C.paper, r: 22, shadow: 'l', alpha: aq });
    ui.text('s01.q', 'Which tester should get its next lot?', ui.W / 2, 85 + dq, { size: 54, weight: 600, color: C.navy, align: 'center', alpha: aq });
    // 90+ → 20
    const t3 = Ln('s01_3').t0 + 0.4, t4 = Ln('s01_4').t0 + 0.8, a = fade(t, t3, s.t1 + 0.2, 0.5, 0.4);
    if (a > 0) {
      const [k3, d3] = rise(t, t3, 0.55), k4 = seg(t, t4, t4 + 0.6);
      const X = M, Y = 560 + d3, Wd = lerp(430, 760, k4), Hd = 300;
      ui.rect(X, Y, Wd, Hd, { fill: C.paper, r: 24, shadow: 'l', alpha: a * k3 });
      ui.label('s01.lab', 'Decision time, one round', X + 40, Y + 34, { alpha: a * k3 });
      ui.text('s01.90', '90+', X + 40, Y + 78, { size: 124, weight: 600, color: k4 > 0.5 ? C.faint : C.red, alpha: a * k3 });
      ui.text('s01.90u', 'min', X + 40 + ui.w('90+', 124, 600) + 14, Y + 150, { size: 40, weight: 500, color: k4 > 0.5 ? C.faint : C.red, alpha: a * k3 });
      if (k4 > 0) {
        ui.arrow(X + 376, Y + 150, X + 444, Y + 150, { color: C.blue, lw: 6, head: 20, alpha: a * k4, k: k4 });
        ui.text('s01.20', '20', X + 476, Y + 78, { size: 124, weight: 600, color: C.blue, alpha: a * k4 });
        ui.text('s01.20u', 'min', X + 476 + ui.w('20', 124, 600) + 14, Y + 150, { size: 40, weight: 500, color: C.blue, alpha: a * k4 });
        ui.chip('s01.20c', 'day round, best case', X + 40, Y + 250, { size: 23, bg: C.tint, fg: C.navy, alpha: a * k4, weight: 500 });
      } else ui.text('s01.90c', 'every round, by memory', X + 40, Y + 236, { size: 24, color: C.mute, alpha: a * k3 });
      k.wtag('s01.mh', 'MH CSP desks', [9.9, 1.2, -10.7], a * fade(t, t3 + 0.6, s.t1 + 0.2), { dx: 170, dy: -150, sub: '3 MH on each shift' });
    }
  }

  // ------------------------------------------------------------------ S03
  function s03(t, st) {
    const s = S('S03'), a = fade(t, s.t0 + 0.2, s.t1 + 0.1, 0.6, 0.35);
    if (a <= 0.003) return;
    const step = choreo.step, T = choreo.t;
    const active = step.reduce((n, x, i) => (t >= x ? i : n), -1);
    // the picture's own labels: few, and only for the step being told
    const win = (i, d0 = 0.5, d1 = 0.2) => fade(t, step[i] + d0, (step[i + 1] ?? s.t1) - d1, 0.4, 0.3) * a;
    if (st.A) k.wtag('s03.a', 'MH A', [st.A.x, 2.0 + st.A.y, st.A.z], win(0, 1.0), { dx: 60, dy: -30, anchor: 'left', sub: 'decides what to withdraw' });
    k.wtag('s03.pass', 'Pass box', [-19.7, 2.0, L.passBox.z], a * fade(t, T.tLoad - 0.8, T.tBack + 0.7), { dx: 170, dy: 30, anchor: 'left', sub: 'from the Die Bank' });
    const cp = cast.cart.position;
    k.wtag('s03.route', '≈ 6–7 min one way', [cp.x, 1.3, cp.z], a * fade(t, T.tOut + 0.4, T.tLoad + 0.2, 0.3, 0.3), { dx: -80, dy: -120, anchor: 'right', sub: 'incl. waiting', color: C.red });
    if (st.C) k.wtag('s03.c', 'MH C', [st.C.x, 2.0, st.C.z], a * fade(t, T.tArr + 0.3, T.tInk + 0.2), { dx: -70, dy: -40, anchor: 'right', sub: 'prepares the lots' });
    k.wtag('s03.ink', 'Ink map generator', [L.inkMap.x, 1.2, L.inkMap.z], a * fade(t, T.tInk + 0.7, T.tInk + 3.9), { dx: 90, dy: 70, anchor: 'left' });
    k.wtag('s03.ric', 'Ricmar', [L.ricmar[0].x, 2.3, L.ricmar[0].z + 0.4], a * fade(t, T.tRic + 1.2, T.tRic + 4.6), { dx: -140, dy: -60, anchor: 'right', sub: 'canister → black FOUP' });
    if (st.OP) k.wtag('s03.op', 'Operator', [st.OP.x, 2.0, st.OP.z], a * fade(t, T.tOp + 0.2, T.tOp + 4.4), { dx: 70, dy: -40, anchor: 'left' });
    k.wtag('s03.tp', 'Tester + prober', [TESTER_A.x + 0.2, 1.7, TESTER_A.z], a * fade(t, T.tOp + 3.5, step[5] - 0.1), { dx: 110, dy: -50, anchor: 'left' });
    if (st.B) k.wtag('s03.b', 'MH B', [st.B.x, 2.0 + st.B.y, st.B.z], win(5, 1.3), { dx: 70, dy: -30, anchor: 'left', sub: 'Check Map' });
    // head
    const [kh, dh] = rise(t, s.t0 + 0.4, 0.5);
    const hw = ui.w('One lot through MH', 46, 600) + 72;
    ui.rect(M, 56 + dh, hw, 122, { fill: C.paper, r: 20, shadow: 'm', alpha: a * kh });
    ui.rect(M + 36, 82 + dh, 12, 12, { fill: C.blue, r: 2, alpha: a * kh });
    ui.label('s03.ch', 'How MH work', M + 60, 74 + dh, { alpha: a * kh, color: C.blue });
    ui.text('s03.t', 'One lot through MH', M + 36, 104 + dh, { size: 46, weight: 600, color: C.navy, alpha: a * kh });
    ui.chip('s03.fast', 'animation sped up · times from the time study', M + hw + 20, 117 + dh, { size: 21, weight: 500, bg: C.paper, fg: C.mute, alpha: a * kh * 0.95, shadow: 's' });
    // caption of the step, top right
    if (active >= 0 && t < Ln('s03_7').t0 + 4.6) {
      const d = STEPS[active], [cap, unit] = CAPTION[active];
      const ac = a * fade(t, step[active] + 0.15, (step[active + 1] ?? Ln('s03_7').t0 + 4.6) - 0.05, 0.35, 0.25);
      const Wd = 720, X = ui.W - M - Wd, Y = 56, Hd = d.time ? 196 : 122;
      ui.rect(X, Y, Wd, Hd, { fill: C.paper, r: 20, shadow: 'm', alpha: ac });
      ui.badge(active + 1, X + 50, Y + 52, { r: 24, fill: d.col, alpha: ac });
      ui.text('s03.cap.n', d.name, X + 90, Y + 26, { size: 38, weight: 600, color: C.navy, alpha: ac });
      ui.text('s03.cap.d', cap, X + 36, Y + 84, { size: 24, color: C.text, alpha: ac });
      if (d.time) {
        ui.text('s03.cap.v', d.time, X + 36, Y + 124, { size: 50, weight: 600, color: d.col, alpha: ac });
        ui.text('s03.cap.u', unit, X + 36 + ui.w(d.time, 50, 600) + 16, Y + 142, { size: 24, color: C.mute, alpha: ac });
      }
    }
    // total, on the last sentence
    const tt = Ln('s03_7').t0 + 2.7, at = a * fade(t, tt, s.t1 + 0.1, 0.5, 0.35);
    if (at > 0) {
      const [kt, dt] = rise(t, tt, 0.55), Wd = 900, X = (ui.W - Wd) / 2, Y = 300 + dt;
      ui.rect(X, Y, Wd, 230, { fill: C.navy, r: 26, shadow: 'l', alpha: at * kt });
      ui.text('s03.tot', 'About an hour', ui.W / 2, Y + 36, { size: 84, weight: 600, color: C.paper, align: 'center', alpha: at * kt });
      ui.text('s03.tot2', 'of MH work for every lot', ui.W / 2, Y + 148, { size: 36, weight: 500, color: '#BCD4EA', align: 'center', alpha: at * kt });
    }
    // step bar
    const [kb, db] = rise(t, s.t0 + 0.25, 0.5, 30);
    const BY = 796;                       // 40 px higher than in cut 3: the strip under the bar is for the subtitles
    ui.rect(0, BY + db, ui.W, ui.H - BY, { fill: C.paper, alpha: a * kb * 0.96 });
    ui.rect(0, BY + db, ui.W, 2, { fill: C.line, alpha: a * kb });
    k.steps(t, a * kb, active, { y: BY + 32 + db, reveal: active });
  }

  return { s01, s03 };
}
