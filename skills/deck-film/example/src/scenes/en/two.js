import { C, M, clamp, lerp, ss, eo, seg, lin, fade, rise } from './common.js';

/**
 * 2D scenes S02 (where MH sits), S04 (where a shift goes), S08 (how the number was found).
 * Layouts and wording follow the owner's v3 deck (slides 4, 17, 22); numbers are listed in FACTS.md.
 */
export const PARETO = [
  { name: 'Check Map', v: 48.7, show: '49%' },
  { name: 'QA prep,\nclear lot, HOLD', v: 12.5, show: '13%' },
  { name: 'Return +\nmove lot', v: 11.4, show: '11%' },
  { name: 'Ricmar', v: 10.3, show: '10%' },
  { name: 'Lot\nwithdrawal', v: 7.2, show: '7%' },
  { name: 'Morning\nmeeting', v: 2.3, show: '2%' },
  { name: 'EWB board\nupdate', v: 2.2, show: '2%' },
  { name: 'Other', v: 5.3, show: '5%' },
];

export function sceneTwo(ctx, k) {
  const { ui } = ctx, { S, Ln } = k, c = ui.c;

  // ------------------------------------------------------------------ S02
  function wafer(cx, cy, r, a) {
    if (a <= 0.003) return;
    c.save(); c.globalAlpha = a; c.translate(cx, cy);
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = '#E9EEF2'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#B9C2CB'; c.stroke();
    const g = r / 6.6;
    for (let i = -7; i <= 6; i++) for (let j = -7; j <= 6; j++) {
      const x = i * g + g / 2, y = j * g + g / 2;
      if (Math.hypot(x, y) > r - g * 0.62) continue;
      c.fillStyle = (i * 5 + j * 3 + 40) % 9 === 0 || (i === 2 && j === -3) ? C.red : C.green;
      ui.rr(i * g + 2.5, j * g + 2.5, g - 5, g - 5, 3); c.fill();
    }
    c.restore();
  }
  function carrier(x, y, s, a) {                       // a black FOUP, as an icon
    ui.rect(x - 34 * s, y - 36 * s, 68 * s, 72 * s, { fill: '#1C2733', r: 10 * s, alpha: a });
    ui.rect(x - 14 * s, y - 46 * s, 28 * s, 12 * s, { fill: '#1C2733', r: 3 * s, alpha: a });
    for (let i = 0; i < 5; i++) ui.rect(x - 22 * s, y - 24 * s + i * 11 * s, 44 * s, 4 * s, { fill: '#8FA0B0', r: 2, alpha: a });
  }
  function s02(t) {
    const s = S('S02'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'Wafer Sort · CSP station', 'Where MH sits in Wafer Sort', 'MH bring every lot out of the Die Bank and back, and own all of its paperwork.');
    const t1 = Ln('s02_1').t0 - 0.2, t2 = Ln('s02_2').t0 - 0.1, t3 = Ln('s02_3').t0 - 0.2, t4 = Ln('s02_4').t0 - 0.1;
    // wafer and lot
    const [kw, dw] = rise(t, t1, 0.6);
    ui.rect(M, 304 + dw, 440, 636, { fill: C.panel, r: 24, alpha: a * kw });
    wafer(M + 220, 510 + dw, 150 * (0.94 + 0.06 * kw), a * kw);
    ui.text('s02.w', 'Every die is probed', M + 220, 684 + dw, { size: 30, weight: 600, color: C.navy, align: 'center', alpha: a * kw });
    ui.rect(M + 92, 742 + dw, 18, 18, { fill: C.green, r: 4, alpha: a * kw }); ui.text('s02.p', 'Pass', M + 120, 736 + dw, { size: 22, color: C.text, alpha: a * kw });
    ui.rect(M + 212, 742 + dw, 18, 18, { fill: C.red, r: 4, alpha: a * kw }); ui.text('s02.f', 'Fail: inked out', M + 240, 736 + dw, { size: 22, color: C.text, alpha: a * kw });
    const [kl, dl] = rise(t, t2, 0.5);
    ui.rect(M + 28, 800 + dl, 384, 112, { fill: C.paper, r: 16, shadow: 's', alpha: a * kl });
    carrier(M + 84, 860 + dl, 0.9, a * kl);
    ui.text('s02.lot', 'A lot', M + 140, 822 + dl, { size: 30, weight: 600, color: C.navy, alpha: a * kl });
    ui.text('s02.lot2', 'a set of wafers in one carrier', M + 140, 862 + dl, { size: 21, color: C.text, alpha: a * kl });
    // lot flow
    const X = 620, Wd = ui.W - M - X;
    ui.label('s02.fl', 'Lot flow', X, 312, { alpha: a * seg(t, t3, t3 + 0.4) });
    const nodes = [['Die Bank', 'lots wait\nin racks', 0], ['Withdraw lot', 'decide, EDS,\nsetup sheet,\nink map', 1], ['Tester', 'probes\nevery die', 0],
      ['Check Map', 'after every\ntest step', 1], ['QA check', 'MH prep,\nQA checks', 0], ['Return lot', 'back to\nthe Die Bank', 1]];
    const gap = 30, nw = (Wd - gap * 5) / 6, ny = 372, nh = 190;
    nodes.forEach(([name, sub, mh], i) => {
      const [kn, dn] = rise(t, t3 + 0.15 + i * 0.22, 0.45, 18), x = X + i * (nw + gap);
      ui.rect(x, ny + dn, nw, nh, { fill: mh ? C.tint : C.panel, r: 16, alpha: a * kn, stroke: mh ? C.blue : null, lw: 2.5 });
      if (mh) ui.chip(null, 'MH', x + nw / 2, ny + dn, { align: 'center', size: 20, bg: C.blue, fg: C.paper, alpha: a * kn, padX: 14, padY: 4 });
      ui.text('s02.n' + i, name, x + nw / 2, ny + 30 + dn, { size: 25, weight: 600, color: C.navy, align: 'center', alpha: a * kn });
      ui.text('s02.n' + i + 's', sub, x + nw / 2, ny + 76 + dn, { size: 19, color: C.mute, align: 'center', alpha: a * kn, lh: 1.3 });
      if (i < 5) ui.arrow(x + nw + 5, ny + nh / 2, x + nw + gap - 5, ny + nh / 2, { color: C.faint, lw: 3, head: 11, alpha: a * kn });
    });
    // the station in three numbers
    const stats = [['84', 'CSP testers in the system'], ['3', 'MH per shift, 07:00–19:00'], ['14.7', 'lots withdrawn a day']];
    const sw = (Wd - 2 * 28) / 3;
    stats.forEach(([v, cap], i) => {
      const [ks, ds] = rise(t, t4 + i * 0.5 + (i ? 0.6 : 0), 0.5);
      k.stat('s02.s' + i, X + i * (sw + 28), 628 + ds, sw, 214, v, cap, a * ks, { size: 92, csize: 25 });
    });
    ui.text('s02.src', 'This study covers the CSP station.', X, 884, { size: 22, color: C.mute, alpha: a * seg(t, t4 + 0.8, t4 + 1.3) });
  }

  // ------------------------------------------------------------------ S04
  const CH = { x: 196, base: 836, pitch: 124, bw: 80, sy: 9.2 };
  const bar = (i) => { const h = PARETO[i].v * CH.sy; return [CH.x + i * CH.pitch, CH.base - h, CH.bw, h]; };
  function s04(t) {
    const s = S('S04'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'The problem', 'Where does an MH shift go?', 'Time study of the 3 CSP MH: one observed shift is about 1,800 work minutes.');
    const tb = Ln('s04_1').t0 + 1.2, t2 = Ln('s04_2').t0, t3 = Ln('s04_3').t0, t4 = Ln('s04_4').t0;
    const axisR = CH.x + 7 * CH.pitch + CH.bw + 24;
    for (const g of [10, 20, 30, 40, 50]) {
      ui.line([[CH.x - 24, CH.base - g * CH.sy], [axisR, CH.base - g * CH.sy]], { color: C.line, lw: 1.5, alpha: a });
      ui.text(null, g + '%', CH.x - 36, CH.base - g * CH.sy - 13, { size: 20, color: C.faint, align: 'right', alpha: a });
    }
    ui.line([[CH.x - 24, CH.base], [axisR, CH.base]], { color: C.faint, lw: 2, alpha: a });
    const pick = seg(t, t3, t3 + 0.6);
    let cum = 0; const pts = [];
    PARETO.forEach((d, i) => {
      const g = eo(lin(t, tb + i * 0.16, tb + 0.7 + i * 0.16)), [x, , w, hf] = bar(i), h = hf * g;
      const col = i === 0 ? C.navy : i === 4 ? (pick > 0 ? C.blue : '#8FA5BA') : '#8FA5BA';
      ui.rect(x, CH.base - h, w, h, { fill: col, r: 6, alpha: a });
      if (h > 8) ui.rect(x, CH.base - 8, w, 8, { fill: col, alpha: a });
      ui.text('s04.v' + i, d.show, x + w / 2, CH.base - h - 46, { size: i === 0 || (i === 4 && pick > 0.5) ? 38 : 28, weight: 600, color: i === 4 && pick > 0.5 ? C.blue : C.navy, align: 'center', alpha: a * g });
      ui.text('s04.l' + i, d.name, x + w / 2, CH.base + 16, { size: 20, weight: i === 4 && pick > 0.5 ? 600 : 400, color: i === 4 && pick > 0.5 ? C.blue : C.text, align: 'center', alpha: a * g, lh: 1.25 });
      cum += d.v; pts.push([x + w / 2, CH.base - cum * CH.sy * 0.5]);
    });
    // cumulative line (right axis: 100% at the height of 50%)
    const gl = lin(t, tb + 1.7, tb + 2.9);
    if (gl > 0) {
      const n = pts.length - 1, upto = gl * n, seen = [];
      for (let i = 0; i <= n; i++) { if (i <= upto) seen.push(pts[i]); else { const f = upto - (i - 1); if (f > 0) seen.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); break; } }
      ui.line(seen, { color: C.cyan, lw: 3.5, alpha: a });
      seen.slice(0, Math.floor(upto) + 1).forEach((p) => ui.circle(p[0], p[1], 6, { fill: C.paper, stroke: C.cyan, lw: 3, alpha: a }));
      ui.chip('s04.73', '73%', pts[2][0] + 18, pts[2][1] - 34, { size: 24, bg: C.cyan, fg: C.paper, alpha: a * seg(t, tb + 2.3, tb + 2.7), padX: 12, padY: 4 });
      ui.text('s04.cum', 'cumulative', axisR - 8, pts[7][1] - 44, { size: 20, color: C.cyan, align: 'right', alpha: a * seg(t, tb + 2.8, tb + 3.2) });
    }
    // what it means
    const RX = 1250, RW = ui.W - M - RX;
    const [k2, d2] = rise(t, t2 + 0.2, 0.5);
    ui.rect(RX, 300 + d2, RW, 214, { fill: C.panel, r: 20, alpha: a * k2 });
    ui.text('s04.a', '49%', RX + 32, 318 + d2, { size: 76, weight: 600, color: C.navy, alpha: a * k2 });
    ui.text('s04.a1', 'Check Map', RX + 200, 336 + d2, { size: 30, weight: 600, color: C.navy, alpha: a * k2 });
    ui.text('s04.a2', 'About half of MH work, but fixing it\nmeans changing several systems.', RX + 32, 424 + d2, { size: 24, color: C.text, alpha: a * seg(t, t2 + 2.6, t2 + 3.1), lh: 1.35 });
    const [k3, d3] = rise(t, t3 + 0.2, 0.5);
    ui.rect(RX, 540 + d3, RW, 262, { fill: C.tint, r: 20, alpha: a * k3 });
    ui.text('s04.b', '7%', RX + 32, 558 + d3, { size: 76, weight: 600, color: C.blue, alpha: a * k3 });
    ui.text('s04.b1', 'Lot withdrawal', RX + 164, 576 + d3, { size: 30, weight: 600, color: C.navy, alpha: a * k3 });
    ui.text('s04.b2', 'Reading and adding by hand.', RX + 32, 664 + d3, { size: 24, color: C.text, alpha: a * seg(t, t3 + 2.4, t3 + 2.9) });
    ui.text('s04.b3', 'It decides whether a tester gets\nits next lot on time.', RX + 32, 704 + d3, { size: 24, color: C.text, alpha: a * seg(t, t3 + 4.6, t3 + 5.1), lh: 1.35 });
    const [k4, d4] = rise(t, t4 - 0.7, 0.45);
    ui.chip('s04.fix', 'We fixed this first', RX, 852 + d4, { size: 32, bg: C.blue, fg: C.paper, alpha: a * k4, padX: 28, padY: 12, r: 14 });
    const [bx, by, bw] = bar(4);
    ui.ring(bx, by - 52, bw, CH.base - by + 52, { color: C.blue, lw: 4, alpha: a * pick, k: pick, pad: 10, r: 12 });
    ui.text('s04.src', 'One observed shift built from three windows on 19, 20 and 27 Oct. Not a single fully timed day.', M, 940, { size: 21, color: C.mute, alpha: a * seg(t, tb + 1.0, tb + 1.5) });
  }

  // ------------------------------------------------------------------ S08
  const STEPS8 = [
    { tag: 'Data', date: '13 Oct', title: 'Start collecting', body: 'Each morning: save the EWB\nand the lots MH really took', big: '75 lots', foot: '6 days to 21 Oct', col: C.navy },
    { tag: 'Find', date: '15 Oct', title: 'Try 5 windows', body: 'From 19 to 27 hours.\n24 h is the best balance', big: '24 h', foot: '', col: C.blue },
    { tag: 'Test', date: '19 Oct – 10 Nov', title: 'Blind test', body: 'List saved each morning,\nnever shown to MH', big: '82%', foot: '157 of 192 · old rule 54%', col: C.green },
    { tag: 'Find', date: '11 Nov', title: 'Backtest again', body: 'On all the data up to that\nday: 17 days, 224 lots', big: '24.5 h', foot: '', col: C.blue },
    { tag: 'Test', date: '11 – 19 Nov', title: 'Blind test, new days', body: '7 new days the backtest\nnever saw', big: '85%', foot: '68 of 80 · old rule 56%', col: C.green },
  ];
  function s08(t) {
    const s = S('S08'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'What happened', 'How we found and tested the number', 'Pick on past days, then test blind on new days.');
    const starts = [Ln('s08_1').t0 + 0.9, Ln('s08_2').t0 - 0.2, Ln('s08_3').t0 - 0.2, Ln('s08_4').t0 - 0.2, Ln('s08_5').t0 - 0.2];
    const numAt = [starts[0] + 1.6, starts[1] + 1.4, Ln('s08_3').t0 + 5.6, Ln('s08_4').t0 + 3.6, Ln('s08_5').t0 + 0.9];
    const tDone = numAt[3];
    const cw = 316, gap = 25, y = 384, h = 404, ty = 330;
    const active = starts.reduce((n, st, i) => (t >= st ? i : n), -1);
    const cxs = STEPS8.map((_, i) => M + i * (cw + gap) + cw / 2);
    ui.line([[cxs[0], ty], [cxs[4], ty]], { color: C.line, lw: 4, alpha: a });
    const prog = active < 0 ? 0 : cxs[active] - cxs[0];
    ui.line([[cxs[0], ty], [cxs[0] + prog, ty]], { color: C.blue, lw: 4, alpha: a });
    STEPS8.forEach((d, i) => {
      const x = M + i * (cw + gap), on = i === active, shown = t >= starts[i];
      const [kc, dc] = rise(t, starts[i], 0.5);
      ui.circle(cxs[i], ty, 20, { fill: shown ? C.blue : C.paper, stroke: shown ? null : C.line, lw: 3, alpha: a });
      ui.text(null, String(i + 1), cxs[i], ty - 14, { size: 22, weight: 700, color: shown ? C.paper : C.faint, align: 'center', alpha: a });
      if (!shown) { ui.rect(x, y, cw, h, { fill: C.panel, r: 20, alpha: a * 0.55 }); return; }
      ui.rect(x, y + dc, cw, h, { fill: on ? C.paper : C.panel, r: 20, shadow: on ? 'l' : null, alpha: a * kc });
      ui.chip(null, d.tag.toUpperCase(), x + 26, y + 44 + dc, { size: 19, bg: d.tag === 'Test' ? C.greenTint : d.tag === 'Find' ? C.tint : C.navyTint, fg: d.tag === 'Test' ? C.green : d.tag === 'Find' ? C.blue : C.navy, alpha: a * kc, track: 1.4, padX: 13, padY: 5 });
      ui.text(`s08.c${i}.d`, d.date, x + cw - 26, y + 31 + dc, { size: 22, color: C.mute, align: 'right', alpha: a * kc });
      ui.text(`s08.c${i}.t`, d.title, x + 26, y + 84 + dc, { size: 31, weight: 600, color: C.navy, alpha: a * kc });
      ui.text(`s08.c${i}.b`, d.body, x + 26, y + 134 + dc, { size: 22, color: C.text, alpha: a * kc, lh: 1.36 });
      const kn = eo(lin(t, numAt[i], numAt[i] + 0.5));
      ui.text(`s08.c${i}.n`, d.big, x + 26, y + 224 + dc + (1 - kn) * 14, { size: 78, weight: 600, color: d.col, alpha: a * kc * kn });
      if (d.foot) ui.text(`s08.c${i}.f`, d.foot, x + 26, y + 336 + dc, { size: 21, color: C.mute, alpha: a * kc * kn });
    });
    // the rule: "?" until the revision gives the number
    const done = t >= tDone, ar = a * seg(t, s.t0 + 1.0, s.t0 + 1.6);
    const y0 = 838, hh = 104;
    ui.rect(M, y0, ui.W - 2 * M, hh, { fill: C.navy, r: 20, alpha: ar });
    const L1 = 'IF  hours left  ≤ ', L3 = '  →  withdraw the next lot', mid = done ? '24.5 h' : '?';
    const w1 = ui.w(L1, 42, 500), wm = ui.w(mid, 48, 700) + 44, w3 = ui.w(L3, 42, 500), x0 = (ui.W - (w1 + wm + w3)) / 2;
    ui.text('s08.r1', L1, x0, y0 + 25, { size: 42, weight: 500, color: C.paper, alpha: ar });
    const pk = done ? 1 + 0.14 * (1 - seg(t, tDone, tDone + 0.5)) : 1;
    ui.rect(x0 + w1, y0 + hh / 2 - 34 * pk, wm, 68 * pk, { fill: done ? C.paper : '#1D4C78', r: 12, alpha: ar });
    ui.text('s08.r2', mid, x0 + w1 + wm / 2, y0 + 21, { size: 48, weight: 700, color: done ? C.blue : '#9FC3E4', align: 'center', alpha: ar });
    ui.text('s08.r3', L3, x0 + w1 + wm, y0 + 25, { size: 42, weight: 500, color: C.paper, alpha: ar });
    ui.text('s08.src', 'Every test list was saved each morning before the withdrawals. Old rule = “+6” (18 h) on the same days.', M, 968, { size: 21, color: C.mute, alpha: a * seg(t, starts[2], starts[2] + 0.5) });
  }

  return { s02, s04, s08 };
}
