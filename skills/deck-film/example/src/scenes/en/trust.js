import { C, M, clamp, lerp, ss, eo, seg, lin, fade, rise } from './common.js';

/**
 * Cut 4 (owner, 30 Nov 2026).
 * S06: the waste is the cross-check, so can the EWB be trusted on its own? 1,567 checks (deck slides 13, 59).
 * S08: MH's own 18 h rule fails on EWB hours; five windows scored in lots; then the blind tests (deck 20, 22, 42).
 * Every number is in FACTS.md. The six table rows were re-scored with the owner's own rule.js on 30 Nov 2026.
 */
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function sceneTrust(ctx, k) {
  const { ui } = ctx, { S, Ln } = k, c = ui.c;

  // ------------------------------------------------------------------ S05B
  // Why MH withdraw a day ahead (deck slide 6): making the list takes effort, and the Die Bank takes time.
  const LF = String.fromCharCode(10);
  function s05b(t) {
    const s = S('S05B'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'The problem', 'Why MH withdraw a day ahead', 'Two efforts push MH to withdraw early.');
    const t1 = Ln('s05b_1').t0, t2 = Ln('s05b_2').t0, t3 = Ln('s05b_3').t0, t4 = Ln('s05b_4').t0;
    const Y = 296, gap = 40, cw = (ui.W - 2 * M - gap) / 2, ch = 506;
    const fix = seg(t, t4 - 0.1, t4 + 0.4);                      // "this project takes on the first one"
    [
      { t0: t2 - 0.2, label: 'Making the list takes effort', big: '90+ min', unit: 'a round', col: C.red, body: ['MH check 80+ testers in 4 systems,', 'with a rule in memory.'], so: 'So MH do it once, and take a day ahead.', tSo: t2 + 2.6, src: 'own timing, day round, Oct 2026' },
      { t0: t3 - 0.2, label: 'The Die Bank takes time', big: '1.3–2 h', unit: null, col: C.navy, body: ['from the request until the lot', 'is released from the Die Bank.'], so: 'So MH ask early, so the lot is ready in time.', tSo: t3 + 3.6, src: 'estimate; one release wait of 87+ min seen on 6 Aug' },
    ].forEach((d, i) => {
      // the two numbered cards come in on "Two reasons"; each fills in when it is explained
      const [kf, df] = rise(t, t1 + 1.7 + i * 0.25, 0.5), kc = seg(t, d.t0, d.t0 + 0.45), x = M + i * (cw + gap), y = Y + df, af = a * kf, al = af * kc, me = i === 0 ? fix : 0;
      ui.rect(x, y, cw, ch, { fill: C.panel, r: 24, alpha: af });
      if (me > 0) ui.rect(x, y, cw, ch, { fill: C.tint, r: 24, alpha: al * me, stroke: C.blue, lw: 4 });
      ui.badge(i + 1, x + 62, y + 60, { r: 24, fill: C.navy, alpha: af });
      ui.label('s05b.l' + i, d.label, x + 104, y + 47, { size: 22, alpha: al, color: C.navy });
      ui.text('s05b.v' + i, d.big, x + 44, y + 100, { size: 118, weight: 600, color: d.col, alpha: al });
      const bw = ui.w(d.big, 118, 600);
      if (d.unit) ui.text('s05b.u' + i, d.unit, x + 44 + bw + 20, y + 178, { size: 34, weight: 500, color: C.mute, alpha: al });
      else ui.chip('s05b.u' + i, 'estimate', x + 44 + bw + 24, y + 196, { size: 23, bg: C.amberTint, fg: '#8A5D00', alpha: al, weight: 500 });
      ui.text('s05b.b' + i, d.body.join(LF), x + 44, y + 262, { size: 28, color: C.text, alpha: al, lh: 1.36 });
      ui.rect(x + 44, y + 356, cw - 88, 2, { fill: C.line, alpha: al });
      const [ks, ds] = rise(t, d.tSo, 0.45, 16);
      ui.arrow(x + 44, y + 402 + ds, x + 84, y + 402 + ds, { color: C.blue, lw: 5, head: 16, alpha: al * ks });
      ui.text('s05b.s' + i, d.so, x + 104, y + 382 + ds, { size: 30, weight: 600, color: C.navy, alpha: al * ks });
      ui.text('s05b.r' + i, d.src, x + 44, y + ch - 48, { size: 20, color: C.mute, alpha: al });
      if (me > 0) ui.chip('s05b.fx', 'this project', x + cw - 36, y + 60, { align: 'right', size: 22, bg: C.blue, fg: C.paper, alpha: al * me, padX: 16, padY: 7 });
    });
    const [kb, db] = rise(t, t4 - 0.1, 0.5);
    ui.rect(M, 834 + db, ui.W - 2 * M, 104, { fill: C.navy, r: 20, alpha: a * kb });
    ui.text('s05b.take', 'This project fixes the first: the list.', ui.W / 2, 834 + 27 + db, { size: 40, weight: 500, color: C.paper, align: 'center', alpha: a * kb });
  }

  // ------------------------------------------------------------------ S06
  const N = 1567, SAME = 1524, COLS = 73, PITCH = 11, DOT = 3.4;
  const DIFF = new Set();                                       // the 43 checks with a different answer: fixed places in the grid
  { let x = 20261130; while (DIFF.size < N - SAME) { x = (x * 48271) % 2147483647; DIFF.add(x % N); } }

  function s06(t) {
    const s = S('S06'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'The waste: cross-checking', 'Can the EWB stand alone?', 'Lean: cut the step that adds no value. First, prove the EWB can be trusted without it.');
    const t1 = Ln('s06_1').t0, t2 = Ln('s06_2').t0, t3 = Ln('s06_3').t0, t4 = Ln('s06_4').t0;
    const Y = 296, LW = 760, RX = M + LW + 40, RW = ui.W - M - RX;

    // left: what MH do for every tester today, and the part that is waste
    const [kp, dp] = rise(t, t1 - 0.2, 0.55), PH = 300, py = Y + dp, ap = a * kp;
    ui.rect(M, py, LW, PH, { fill: C.panel, r: 24, alpha: ap });
    ui.label('s06.l1', 'Today, for every tester', M + 36, py + 30, { alpha: ap });
    const tWaste = t1 + 2.5, kw = seg(t, tWaste, tWaste + 0.5);  // "MH compare the EWB with Statusphere, Camstar and IGS"
    const x0 = M + 36, wE = 156, wS = 156, gS = 16, xs = x0 + wE + 28, ty = py + 76, th = 104;
    [['EWB', 'planning board'], ['Statusphere', 'tester log'], ['Camstar', ''], ['IGS', '']].forEach(([name, sub], i) => {
      const [kt, dt] = rise(t, t1 + 0.2 + i * 0.2, 0.45, 16), main = i === 0;
      const x = main ? x0 : xs + (i - 1) * (wS + gS), w = main ? wE : wS, y = ty + dt, al = ap * kt;
      ui.rect(x, y, w, th, { fill: main ? C.blue : C.paper, r: 16, alpha: al, shadow: main ? null : 's', stroke: main || kw <= 0 ? null : C.red, lw: 2.5 * kw });
      ui.text('s06.s' + i, name, x + w / 2, y + (sub ? 22 : 36), { size: 24, weight: 600, color: main ? C.paper : C.navy, align: 'center', alpha: al });
      if (sub) ui.text('s06.s' + i + 's', sub, x + w / 2, y + 60, { size: 19, color: main ? '#CFE3F5' : C.mute, align: 'center', alpha: al });
    });
    const bx0 = xs, bx1 = xs + 3 * wS + 2 * gS, by = ty + th + 22, bk = seg(t, tWaste, tWaste + 0.6);
    if (bk > 0) {
      ui.line([[bx0, by - 8], [bx0, by], [lerp(bx0, bx1, bk), by]], { color: C.red, lw: 3, alpha: ap });
      if (bk > 0.98) ui.line([[bx1, by], [bx1, by - 8]], { color: C.red, lw: 3, alpha: ap });
    }
    ui.chip('s06.w', 'The waste: cross-check by eye', (bx0 + bx1) / 2, by + 44, { align: 'center', size: 25, bg: C.redTint, fg: C.red, alpha: ap * kw });

    // left: the hypothesis, and what the test says about it
    const [kh, dh] = rise(t, t2 - 0.2, 0.55), hy = Y + PH + 24 + dh, HH = 320, ah = a * kh;
    ui.rect(M, hy, LW, HH, { fill: C.navy, r: 24, alpha: ah });
    ui.label('s06.hl', 'Our hypothesis', M + 36, hy + 32, { color: '#9FC3E4', alpha: ah });
    ui.text('s06.h', 'The hours on the EWB\ncan be trusted on their own.', M + 36, hy + 70, { size: 46, weight: 600, color: C.paper, alpha: ah, lh: 1.24 });
    ui.rect(M + 36, hy + 208, LW - 72, 2, { fill: '#1D4C78', alpha: ah });
    const tV = t4 + 2.0, kv = seg(t, tV, tV + 0.45);
    ui.text('s06.how', 'The test: compare it with the real time in Statusphere.', M + 36, hy + 240, { size: 25, color: '#BCD4EA', alpha: ah * seg(t, t3 - 0.1, t3 + 0.4) * (1 - seg(t, tV - 0.3, tV)) });
    if (kv > 0) {
      const cy = hy + 256, sc = 1 + 0.12 * (1 - seg(t, tV, tV + 0.5));
      ui.circle(M + 36 + 26, cy, 26 * sc, { fill: C.green, alpha: ah * kv });
      ui.icon('check', M + 36 + 26, cy, 30, { color: C.paper, alpha: ah * kv, lw: 2.6 });
      ui.text('s06.v', 'We trust the EWB', M + 36 + 70, cy - 25, { size: 40, weight: 600, color: C.paper, alpha: ah * kv });
    }

    // right, first: what the cross-check looks like (the same real screens as in S05; names replaced, no ID field shown)
    const aS = a * fade(t, t1 + 0.2, t3 - 0.05, 0.4, 0.4);
    if (aS > 0.003) {
      const [k1, d1] = rise(t, t1 + 0.3, 0.5), R1 = ui.window(RX, Y + d1, 540, 318, { title: 'EWB · planning board', id: 's06.w1', alpha: aS * k1 });
      ui.clip(R1.x, R1.y, R1.w, R1.h, 0, () => { const sc = (R1.w - 16) / 600; ui.img('ewb', R1.x + 8, R1.y + 6, 600 * sc, 273 * sc, { sx: 222, sy: 222, sw: 600, sh: 273, alpha: aS * k1 }); });
      const [k2, d2] = rise(t, t1 + 3.2, 0.5), R2 = ui.window(RX + 330, Y + 168 + d2, RW - 330, 338, { title: 'Statusphere · tester log', id: 's06.w2', alpha: aS * k2 });
      ui.clip(R2.x, R2.y, R2.w, R2.h, 0, () => {
        const sc = R2.w / 520;
        ui.img('sts', R2.x, R2.y + 4, R2.w, 46 * sc, { sx: 0, sy: 142, sw: 520, sh: 46, alpha: aS * k2 });
        ui.img('sts', R2.x, R2.y + 4 + 46 * sc, R2.w, 240 * sc, { sx: 0, sy: 498, sw: 520, sh: 240, alpha: aS * k2 });
      });
      [['Camstar', 4.5, 0], ['IGS', 5.0, 1]].forEach(([name, dt, i]) => {
        const [k3, d3] = rise(t, t1 + dt, 0.45, 16);
        ui.window(RX + 30 + i * 60, Y + 520 + i * 64 + d3, 300, 52, { title: name, id: 's06.w' + (3 + i), alpha: aS * k3 });
      });
      ui.chip('s06.x', 'open, read, compare: 80+ testers, every round', RX + RW, Y + 612, { align: 'right', size: 23, bg: C.redTint, fg: C.red, alpha: aS * seg(t, t1 + 5.5, t1 + 6.0), weight: 500 });
    }

    // right, then: the test itself, one dot for every check
    const [kc, dc] = rise(t, t3 - 0.15, 0.55), cy0 = Y + dc, CH = 644, ac = a * kc, ix = RX + 36, iw = RW - 72;
    ui.rect(RX, cy0, RW, CH, { fill: C.paper, r: 24, shadow: 'm', alpha: ac });
    ui.label('s06.tl', 'The test', ix, cy0 + 30, { alpha: ac });
    const fill = eo(lin(t, t3 + 0.5, t3 + 3.5)), n = Math.round(N * fill), done = n >= N;
    ui.text(done ? 's06.n' : null, fmt(n), ix, cy0 + 56, { size: 84, weight: 600, color: C.navy, alpha: ac });
    ui.text('s06.nu', 'checks', ix + ui.w('1,567', 84, 600) + 18, cy0 + 106, { size: 32, weight: 500, color: C.text, alpha: ac });
    ui.text('s06.n2', '88 lots · 2,055 wafers', ix + iw, cy0 + 70, { size: 26, weight: 600, color: C.navy, align: 'right', alpha: ac });
    ui.text('s06.n3', 'EWB hours left vs the real lot end (Statusphere)', ix + iw, cy0 + 110, { size: 21, color: C.mute, align: 'right', alpha: ac });
    const gx = ix + (iw - (COLS - 1) * PITCH) / 2, gy = cy0 + 186, judged = seg(t, t4 + 0.2, t4 + 0.9);
    if (ac > 0.003) {
      const draw = (col, pick, k2) => {
        c.save(); c.globalAlpha = ac * k2; c.fillStyle = col; c.beginPath();
        for (let i = 0; i < n; i++) { if (!pick(i)) continue; const x = gx + (i % COLS) * PITCH, y = gy + Math.floor(i / COLS) * PITCH; c.moveTo(x + DOT, y); c.arc(x, y, DOT, 0, Math.PI * 2); }
        c.fill(); c.restore();
      };
      if (judged < 1) draw('#9FB6CC', () => true, 1);
      if (judged > 0) { draw(C.blue, (i) => !DIFF.has(i), judged); draw(C.amber, (i) => DIFF.has(i), judged); }
    }
    const ly = gy + 21 * PITCH + 30, al = ac * judged;
    ui.circle(ix + 8, ly, 7, { fill: C.blue, alpha: al }); ui.text('s06.lg1', 'same answer', ix + 26, ly - 14, { size: 22, color: C.text, alpha: al });
    ui.circle(ix + 190, ly, 7, { fill: C.amber, alpha: al }); ui.text('s06.lg2', 'different', ix + 208, ly - 14, { size: 22, color: C.text, alpha: al });
    ui.text('s06.lg3', 'the answer: does the lot end within 24 h?', ix + iw, ly - 14, { size: 21, color: C.mute, align: 'right', alpha: al });
    const sy = cy0 + CH - 24 - 146, sw = (iw - 2 * 16) / 3;
    [['97%', 'same answer', '1,524 of 1,567', C.green, C.greenTint, 0.4], ['43', 'different answer', 'of 1,567', '#8A5D00', C.amberTint, 0.9], ['1.03', 'median EWB ÷ real', '1.00 = exact', C.navy, C.panel, 1.4]].forEach(([v, l1, l2, col, bg, dt], i) => {
      const [ks, ds] = rise(t, t4 + dt, 0.45, 18), x = ix + i * (sw + 16), y = sy + ds, as = ac * ks;
      ui.rect(x, y, sw, 146, { fill: bg, r: 18, alpha: as });
      ui.text('s06.k' + i, v, x + 24, y + 14, { size: 58, weight: 600, color: col, alpha: as });
      ui.text('s06.k' + i + 'a', l1, x + 24, y + 86, { size: 22, weight: 600, color: C.navy, alpha: as });
      ui.text('s06.k' + i + 'b', l2, x + 24, y + 114, { size: 19, color: C.mute, alpha: as });
    });
  }

  // ------------------------------------------------------------------ S08
  const ROWS = [
    { name: 'MH really took', on: 75, ref: true },
    { name: '18 h (+6)', tag: 'MH’s own rule', on: 46, pct: '61%', miss: 29, extra: 25, old: true },
    { name: '19 h', on: 48, pct: '64%', miss: 27, extra: 21 },
    { name: '21 h', on: 54, pct: '72%', miss: 21, extra: 28 },
    { name: '23 h', on: 62, pct: '83%', miss: 13, extra: 33 },
    { name: '24 h', tag: 'best balance', on: 64, pct: '85%', miss: 11, extra: 34, pick: true },
    { name: '27 h', on: 69, pct: '92%', miss: 6, extra: 41 },
  ];
  const CARDS = [
    { tag: 'Data', date: '13 Oct', title: 'Start collecting', body: 'Each morning: save the EWB\nand the lots MH really took', big: '75 lots', foot: '6 days to 21 Oct', col: C.navy },
    { tag: 'Find', date: '15 Oct', title: 'Try 5 windows', body: 'From 19 to 27 hours.\n24 h is the best balance', big: '24 h', foot: '64 of 75 on the list', col: C.blue },
    { tag: 'Test', date: '19 Oct – 10 Nov', title: 'Blind test', body: 'List saved each morning,\nnever shown to MH', big: '82%', foot: '157 of 192 · old rule 54%', col: C.green },
    { tag: 'Find', date: '11 Nov', title: 'Backtest again', body: 'On all the data up to that\nday: 17 days, 224 lots', big: '24.5 h', foot: '', col: C.blue },
    { tag: 'Test', date: '11 – 19 Nov', title: 'Blind test, new days', body: '7 new days the backtest\nnever saw', big: '85%', foot: '68 of 80 · old rule 56%', col: C.green },
  ];

  function s08(t) {
    const s = S('S08'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'What happened', 'How we found and tested the number', 'Pick on past days, then test blind on new days.');
    const t1 = Ln('s08_1').t0, t2 = Ln('s08_2').t0, t3 = Ln('s08_3').t0, t4 = Ln('s08_4').t0, t5 = Ln('s08_5').t0, t6 = Ln('s08_6').t0, t7 = Ln('s08_7').t0;
    const tB = t5 - 0.5;                                          // the table hands over to the test cards

    // stage A: the old rule and the five windows, scored in lots on the same six days
    const aA = a * fade(t, t1 + 0.2, tB + 0.25, 0.5, 0.4);
    if (aA > 0.003) {
      const [kc, dc] = rise(t, t1 + 0.2, 0.55), Y0 = 290 + dc, X = M, W = ui.W - 2 * M, Hc = 612, al = aA * kc;
      ui.rect(X, Y0, W, Hc, { fill: C.paper, r: 24, shadow: 'm', alpha: al });
      const cN = X + 40, cB = X + 360, BW = 580, cOn = cB + BW + 56, cMiss = cOn + 230, cEx = cMiss + 190, u = BW / 75;
      ui.label('s08.h0', 'Rule', cN, Y0 + 26, { alpha: al });
      ui.label('s08.h1', 'Of the 75 lots MH took · 6 days, 13–21 Oct', cB, Y0 + 26, { alpha: al });
      ui.label('s08.h2', 'On the list', cOn, Y0 + 26, { alpha: al, color: C.blue });
      ui.label('s08.h3', 'Missed', cMiss, Y0 + 26, { alpha: al, color: C.red });
      ui.label('s08.h4', 'Extra on the list', cEx, Y0 + 26, { alpha: al, color: '#8A5D00' });
      ui.rect(X + 24, Y0 + 62, W - 48, 2, { fill: C.line, alpha: al });
      const tPick = t4 + 0.1;
      ROWS.forEach((r, i) => {
        const tr = r.ref ? t1 + 2.4 : r.old ? t2 - 0.15 : t3 + 0.25 + (i - 2) * 0.3;
        const [kr, dr] = rise(t, tr, 0.4, 14), y = Y0 + 72 + i * 68 + dr, ar = al * kr, cy = y + 34;
        if (ar <= 0.003) return;
        const pk = r.pick ? seg(t, tPick, tPick + 0.5) : 0;
        if (r.old) ui.rect(X + 16, y + 3, W - 32, 62, { fill: C.redTint, r: 14, alpha: ar * 0.75 });
        if (pk > 0) ui.rect(X + 16, y + 3, W - 32, 62, { fill: C.tint, r: 14, alpha: ar * pk, stroke: C.blue, lw: 3 });
        ui.text('s08.r' + i, r.name, cN, cy - 20, { size: 31, weight: 600, color: r.old ? C.red : C.navy, alpha: ar });
        if (r.tag) ui.chip('s08.r' + i + 't', r.tag, cN + ui.w(r.name, 31, 600) + 16, cy, { size: 19, bg: r.old ? C.paper : C.blue, fg: r.old ? C.red : C.paper, alpha: ar * (r.pick ? pk : 1), padX: 12, padY: 5 });
        // the bar: 75 lots; blue = on the list, pale red = missed
        const tb = r.ref ? tr + 0.2 : r.old ? t2 + 2.1 : tr + 0.15, g = eo(lin(t, tb, tb + (r.old ? 0.9 : 0.6)));
        ui.rect(cB, cy - 15, BW, 30, { fill: '#E9EDF1', r: 8, alpha: ar });
        if (r.ref) ui.rect(cB, cy - 15, BW * g, 30, { fill: C.navy, r: 8, alpha: ar });
        else {
          ui.rect(cB, cy - 15, r.on * u * g, 30, { fill: C.blue, r: 8, alpha: ar });
          const gm = r.old ? eo(lin(t, t2 + 3.7, t2 + 4.4)) : g;
          if (gm > 0) ui.rect(cB + r.on * u + 3, cy - 15, (r.miss * u - 3) * gm, 30, { fill: '#F2A7AE', r: 8, alpha: ar });
        }
        // the numbers, in lots
        const kOn = r.ref ? seg(t, tb + 0.3, tb + 0.7) : seg(t, tb + 0.35, tb + 0.75);
        const kMi = r.old ? seg(t, t2 + 3.9, t2 + 4.3) : kOn, kEx = r.old ? seg(t, t2 + 4.6, t2 + 5.0) : seg(t, tb + 0.55, tb + 0.95);
        const big = r.pick ? 1 + 0.1 * pk : 1;
        if (r.ref) ui.text('s08.r0n', '75 lots', cOn, cy - 23, { size: 36, weight: 600, color: C.navy, alpha: ar * kOn });
        else {
          ui.text('s08.r' + i + 'a', String(r.on), cOn, cy - 23 * big, { size: 36 * big, weight: 600, color: C.blue, alpha: ar * kOn });
          ui.text('s08.r' + i + 'p', r.pct, cOn + 62 * big, cy - 12, { size: 22, color: C.mute, alpha: ar * kOn });
          ui.text('s08.r' + i + 'm', String(r.miss), cMiss, cy - 23 * big, { size: 36 * big, weight: 600, color: C.red, alpha: ar * kMi });
          ui.text('s08.r' + i + 'e', String(r.extra), cEx, cy - 23 * big, { size: 36 * big, weight: 600, color: '#8A5D00', alpha: ar * kEx });
        }
      });
      ui.text('s08.ft', 'Extra = on the list, but not taken that day (6-day total). Every row is scored on the same six days.', cN, Y0 + Hc - 50, { size: 21, color: C.mute, alpha: al * seg(t, t2 + 4.6, t2 + 5.1) });
    }

    // stage B: the tests, step by step (deck slide 22)
    const aB = a * seg(t, tB + 0.1, tB + 0.6);
    if (aB > 0.003) {
      const starts = [tB + 0.1, tB + 0.25, t5 - 0.1, t6 - 0.2, t7 - 0.2];
      const numAt = [tB + 0.4, tB + 0.55, t5 + 3.5, t6 + 4.5, t7 + 1.8];
      const tDone = numAt[3];
      const cw = 316, gap = 25, y = 384, h = 404, ty = 330;
      const active = starts.reduce((nn, st, i) => (t >= st ? i : nn), -1);
      const cxs = CARDS.map((_, i) => M + i * (cw + gap) + cw / 2);
      ui.line([[cxs[0], ty], [cxs[4], ty]], { color: C.line, lw: 4, alpha: aB });
      const prog = active < 0 ? 0 : cxs[active] - cxs[0];
      if (prog > 0) ui.line([[cxs[0], ty], [cxs[0] + prog, ty]], { color: C.blue, lw: 4, alpha: aB });
      CARDS.forEach((d, i) => {
        const x = M + i * (cw + gap), on = i === active, shown = t >= starts[i];
        const [kc, dc] = rise(t, starts[i], 0.5);
        ui.circle(cxs[i], ty, 20, { fill: shown ? C.blue : C.paper, stroke: shown ? null : C.line, lw: 3, alpha: aB });
        ui.text(null, String(i + 1), cxs[i], ty - 14, { size: 22, weight: 700, color: shown ? C.paper : C.faint, align: 'center', alpha: aB });
        if (!shown) { ui.rect(x, y, cw, h, { fill: C.panel, r: 20, alpha: aB * 0.55 }); return; }
        ui.rect(x, y + dc, cw, h, { fill: on ? C.paper : C.panel, r: 20, shadow: on ? 'l' : null, alpha: aB * kc });
        ui.chip(null, d.tag.toUpperCase(), x + 26, y + 44 + dc, { size: 19, bg: d.tag === 'Test' ? C.greenTint : d.tag === 'Find' ? C.tint : C.navyTint, fg: d.tag === 'Test' ? C.green : d.tag === 'Find' ? C.blue : C.navy, alpha: aB * kc, track: 1.4, padX: 13, padY: 5 });
        ui.text(`s08.c${i}.d`, d.date, x + cw - 26, y + 31 + dc, { size: 22, color: C.mute, align: 'right', alpha: aB * kc });
        ui.text(`s08.c${i}.t`, d.title, x + 26, y + 84 + dc, { size: 31, weight: 600, color: C.navy, alpha: aB * kc });
        ui.text(`s08.c${i}.b`, d.body, x + 26, y + 134 + dc, { size: 22, color: C.text, alpha: aB * kc, lh: 1.36 });
        const kn = eo(lin(t, numAt[i], numAt[i] + 0.5));
        ui.text(`s08.c${i}.n`, d.big, x + 26, y + 224 + dc + (1 - kn) * 14, { size: 78, weight: 600, color: d.col, alpha: aB * kc * kn });
        if (d.foot) ui.text(`s08.c${i}.f`, d.foot, x + 26, y + 336 + dc, { size: 21, color: C.mute, alpha: aB * kc * kn });
      });
      // the rule: "?" until the second backtest gives the number
      const done = t >= tDone, y0 = 820, hh = 104;
      ui.rect(M, y0, ui.W - 2 * M, hh, { fill: C.navy, r: 20, alpha: aB });
      const L1 = 'IF  hours left  ≤ ', L3 = '  →  withdraw the next lot', mid = done ? '24.5 h' : '?';
      const w1 = ui.w(L1, 42, 500), wm = ui.w(mid, 48, 700) + 44, w3 = ui.w(L3, 42, 500), xx = (ui.W - (w1 + wm + w3)) / 2;
      ui.text('s08.r1', L1, xx, y0 + 25, { size: 42, weight: 500, color: C.paper, alpha: aB });
      const pk = done ? 1 + 0.14 * (1 - seg(t, tDone, tDone + 0.5)) : 1;
      ui.rect(xx + w1, y0 + hh / 2 - 34 * pk, wm, 68 * pk, { fill: done ? C.paper : '#1D4C78', r: 12, alpha: aB });
      ui.text('s08.r2', mid, xx + w1 + wm / 2, y0 + 21, { size: 48, weight: 700, color: done ? C.blue : '#9FC3E4', align: 'center', alpha: aB });
      ui.text('s08.r3', L3, xx + w1 + wm, y0 + 25, { size: 42, weight: 500, color: C.paper, alpha: aB });
      ui.text('s08.src', 'Every test list was saved each morning before the withdrawals. Old rule = “+6” (18 h) on the same days.', M, 940, { size: 21, color: C.mute, alpha: aB });
    }
  }

  return { s05b, s06, s08 };
}
