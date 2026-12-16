import { C, M, clamp, lerp, ss, eo, seg, lin, fade, rise } from './common.js';

/**
 * S05: how MH decide today. One tester, slowly, with a running clock beside it: find it on the EWB,
 * read its lot, open Statusphere to see if the real time is close, judge with “+6”, decide.
 * Then the same for 80+ testers, fast, until the clock reads the timed total: 90+ minutes a round.
 * The tester and the lot are the deck's own worked example (slides 10–12), with names replaced:
 * EWB plans 1.72 h a wafer and 43.0 h of work; the tester's log shows wafer 24 took 56 min (0.93 h).
 * The clock runs in real time for the first tester and is fast-forwarded after: it is not a per-tester measurement.
 */
const mix4 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const two = (n) => String(Math.floor(n)).padStart(2, '0');

export function sceneDecide(ctx, k) {
  const { ui } = ctx, { S, Ln } = k, c = ui.c;
  const shot = (key, crop, R, a) => {
    const s = Math.min(R.w / crop[2], R.h / crop[3]), w = crop[2] * s, h = crop[3] * s;
    return ui.img(key, R.x + (R.w - w) / 2, R.y + (R.h - h) / 2, w, h, { sx: crop[0], sy: crop[1], sw: crop[2], sh: crop[3], alpha: a });
  };
  const mark = (map, r, n, a, kk, o = {}) => {
    const [x, y] = map(r[0], r[1]), w = r[2] * map.s, h = r[3] * map.s;
    ui.ring(x, y, w, h, { alpha: a, k: kk, color: o.color ?? C.red, lw: 4, pad: 5 });
    if (n) ui.badge(n, x + (o.bx ?? -24), y + (o.by ?? h / 2), { r: 19, fill: o.color ?? C.red, alpha: a * kk });
  };
  const EWB_FULL = [222, 0, 1188, 541], EWB_Z = [222, 222, 600, 273];

  function s05(t) {
    const s = S('S05'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'The problem', 'How MH decide today', 'One tester at a time, by eye, across four systems. Nothing is written down.');
    const t1 = Ln('s05_1').t0, t2 = Ln('s05_2').t0, t3 = Ln('s05_3').t0, t4 = Ln('s05_4').t0, t5 = Ln('s05_5').t0, t6 = Ln('s05_6').t0, t7 = Ln('s05_7').t0;
    const LX = M, LY = 300, LW = 1080, LH = 640, WH = 540;
    const tFast = t7 - 0.5, tDone = t7 + 2.1;

    // ---------------- left: the EWB, one tester
    const aE = a * fade(t, s.t0 + 0.7, t5 - 0.15, 0.5, 0.4);
    if (aE > 0) {
      const [kw, dw] = rise(t, s.t0 + 0.7, 0.6);
      const R = ui.window(LX, LY + dw, LW, WH, { title: 'EWB · planning board', id: 's05.win', alpha: aE * kw });
      const z = seg(t, t2 + 0.9, t2 + 1.9), crop = mix4(EWB_FULL, EWB_Z, z);
      let map;
      ui.clip(R.x, R.y, R.w, R.h, 0, () => { map = shot('ewb', crop, { x: R.x + 10, y: R.y + 6, w: R.w - 20, h: R.h - 12 }, aE * kw); });
      if (z > 0.98) {
        const fs = 15 * map.s, [lx, ly] = map(262, 299), rh = 20 * map.s;
        ui.text('s05.lr', 'LOT-R · on the tester', lx, ly + 1, { size: fs, weight: 700, color: C.blue, alpha: aE });
        ui.text('s05.ln', 'LOT-N · next, in the Die Bank', lx, ly + rh + 1, { size: fs, weight: 700, color: C.blue, alpha: aE });
        mark(map, [228, 237, 250, 19], 1, aE, seg(t, t2 + 1.9, t2 + 2.4));
        mark(map, [526, 298, 84, 19], 2, aE, seg(t, t3 + 0.9, t3 + 1.4));
        mark(map, [612, 298, 88, 19], 0, aE, seg(t, t3 + 1.9, t3 + 2.4), { color: C.blue });
        mark(map, [704, 298, 96, 19], 3, aE, seg(t, t3 + 2.6, t3 + 3.1), { bx: 96 * map.s + 26 });
      }
      // what was read, in words
      const notes = [[t3 + 0.9, '25 wafers left', 'of 25', C.red], [t3 + 1.9, '1.72 h a wafer', 'planned speed', C.blue], [t3 + 2.6, '43.0 h of work', 'left on this lot', C.red]];
      const nw = (LW - 2 * 20) / 3;
      notes.forEach(([t0, big, sub, col], i) => {
        const [kn, dn] = rise(t, t0, 0.45, 16), x = LX + i * (nw + 20), y = LY + WH + 16 + dn, an = aE * kn * (1 - seg(t, t4 + 0.2, t4 + 0.7));
        ui.rect(x, y, nw, LH - WH - 16, { fill: C.panel, r: 14, alpha: an });
        ui.text('s05.nt' + i, big, x + 22, y + 10, { size: 30, weight: 600, color: col === C.blue ? C.blue : C.navy, alpha: an });
        ui.text('s05.nt' + i + 's', sub, x + 22, y + 48, { size: 20, color: C.mute, alpha: an });
      });

      // ---------------- Statusphere, over the board: is the real time close?
      const aS = aE * fade(t, t4 - 0.1, t5 - 0.15, 0.5, 0.4);
      if (aS > 0) {
        const [ks, ds] = rise(t, t4 - 0.1, 0.55, 40), SX = LX + LW - 660 - 16, SY = LY + 22 + ds, SW = 660, SH = 506;
        const R2 = ui.window(SX, SY, SW, SH, { title: 'Statusphere · the tester’s own log', id: 's05.swin', alpha: aS * ks });
        const sc = SW / 520;
        let m3;
        ui.clip(R2.x, R2.y, R2.w, R2.h, 0, () => {
          const m1 = ui.img('sts', R2.x, R2.y + 4, SW, 50 * sc, { sx: 0, sy: 28, sw: 520, sh: 50, alpha: aS * ks });
          const [ex, ey] = m1(128, 44);
          ui.rect(ex, ey, 250 * sc, 28 * sc, { fill: '#E3E6E9', alpha: aS * ks });
          ui.text(null, 'TESTER-C', ex + 6, ey + 3, { size: 15 * sc, weight: 700, color: C.blue, alpha: aS * ks });
          ui.img('sts', R2.x, R2.y + 4 + 50 * sc, SW, 46 * sc, { sx: 0, sy: 142, sw: 520, sh: 46, alpha: aS * ks });
          m3 = ui.img('sts', R2.x, R2.y + 4 + 96 * sc, SW, 240 * sc, { sx: 0, sy: 498, sw: 520, sh: 240, alpha: aS * ks });
        });
        mark(m3, [2, 580, 486, 74], 0, aS, seg(t, t4 + 1.6, t4 + 2.2));
        ui.chip('s05.w24', 'wafer 24 done at 07:04', SX + SW - 24, m3(0, 617)[1], { align: 'right', size: 22, bg: C.red, fg: C.paper, alpha: aS * seg(t, t4 + 1.9, t4 + 2.4), r: 8 });
        // plan against real
        const [kc, dc] = rise(t, t4 + 2.2, 0.5, 16), cy = LY + WH + 16 + dc, ac = aS * kc;
        ui.rect(LX, cy, LW, LH - WH - 16, { fill: C.tint, r: 14, alpha: ac });
        ui.text('s05.cp', 'Plan: 1.72 h a wafer', LX + 24, cy + 10, { size: 30, weight: 600, color: C.navy, alpha: ac });
        ui.text('s05.cps', 'on the EWB', LX + 24, cy + 48, { size: 20, color: C.mute, alpha: ac });
        ui.text('s05.cr', 'Real: 0.93 h', LX + 330, cy + 10, { size: 30, weight: 600, color: C.red, alpha: ac });
        ui.text('s05.crs', '56 min, 06:08 to 07:04', LX + 330, cy + 48, { size: 20, color: C.mute, alpha: ac });
        ui.chip('s05.cv', 'Not close', LX + LW - 24, cy + 42, { align: 'right', size: 26, bg: C.red, fg: C.paper, alpha: ac * seg(t, t4 + 3.0, t4 + 3.5), r: 10 });
      }
    }

    // ---------------- the rule in memory, then the decision for this tester
    const aR = a * fade(t, t5 - 0.1, t7 - 0.6, 0.5, 0.35);
    if (aR > 0) {
      const [kr, dr] = rise(t, t5 - 0.1, 0.55);
      ui.rect(LX, LY + dr, LW, LH, { fill: C.panel, r: 24, alpha: aR * kr });
      ui.label('s05.rl', 'The rule in memory', LX + 44, LY + 40 + dr, { alpha: aR * kr });
      ui.text('s05.rt', '“+6”  =  18 hours', LX + 44, LY + 76 + dr, { size: 58, weight: 600, color: C.navy, alpha: aR * kr });
      const bx0 = LX + 44, bw = LW - 88, by = LY + 250 + dr, bh = 64, hpx = bw / 24;
      const g1 = eo(lin(t, t5 + 2.0, t5 + 2.8)), g2 = eo(lin(t, t5 + 4.8, t5 + 5.6)), g3 = seg(t, t5 + 6.0, t5 + 6.6);
      ui.rect(bx0, by, bw, bh, { fill: '#E3E8EE', r: 12, alpha: aR * kr });
      ui.rect(bx0, by, 12 * hpx * g1, bh, { fill: C.blue, r: 12, alpha: aR * kr });
      ui.rect(bx0 + 12 * hpx, by, 6 * hpx * g2, bh, { fill: '#8FC0E6', alpha: aR * kr * (g2 > 0 ? 1 : 0) });
      ui.text('s05.d1', 'DAY SHIFT · 12 h', bx0 + 6 * hpx, by + 18, { size: 24, weight: 600, color: C.paper, align: 'center', alpha: aR * kr * g1, track: 1 });
      ui.text('s05.d2', '+6 h', bx0 + 15 * hpx, by + 18, { size: 24, weight: 600, color: C.navy, align: 'center', alpha: aR * kr * g2 });
      [[0, '07:00', 'shift start', 1], [12, '19:00', 'shift end', g1], [18, '01:00', '“+6” cut-off', g2], [24, '07:00', 'next round', g3]].forEach(([h, lab, sub, g], i) => {
        const x = bx0 + h * hpx;
        ui.line([[x, by - 10], [x, by + bh + 10]], { color: i === 2 ? C.red : C.faint, lw: i === 2 ? 4 : 2, alpha: aR * kr * g });
        ui.text('s05.k' + i, lab, x, by + bh + 20, { size: 26, weight: 600, color: i === 2 ? C.red : C.navy, align: i === 0 ? 'left' : i === 3 ? 'right' : 'center', alpha: aR * kr * g });
        ui.text('s05.k' + i + 's', sub, x, by + bh + 54, { size: 20, color: C.mute, align: i === 0 ? 'left' : i === 3 ? 'right' : 'center', alpha: aR * kr * g });
      });
      ui.line([[bx0, by - 34], [bx0 + 18 * hpx * g2, by - 34]], { color: C.navy, lw: 2.5, alpha: aR * kr * g2 });
      ui.text('s05.br', '18 h = 12 h day shift + 6 h', bx0 + 9 * hpx, by - 76, { size: 24, weight: 500, color: C.navy, align: 'center', alpha: aR * kr * g2 });
      // the rule in one line, then this tester
      const hw = (LW - 88 - 28) / 2;
      const [k1, d1] = rise(t, t5 + 6.4, 0.5);
      ui.rect(bx0, LY + 436 + d1, hw, 160, { fill: C.paper, r: 16, alpha: aR * k1 });
      ui.text('s05.ru', 'Runs out before 01:00?', bx0 + 26, LY + 456 + d1, { size: 30, weight: 600, color: C.navy, alpha: aR * k1 });
      ui.text('s05.ru1', 'Yes: bring its next lot now', bx0 + 26, LY + 506 + d1, { size: 23, color: C.green, weight: 600, alpha: aR * k1 });
      ui.text('s05.ru2', 'No: wait', bx0 + 26, LY + 542 + d1, { size: 23, color: C.mute, weight: 600, alpha: aR * k1 });
      const [k2, d2] = rise(t, t6 + 0.2, 0.5), x2 = bx0 + hw + 28;
      ui.rect(x2, LY + 436 + d2, hw, 160, { fill: C.navyTint, r: 16, alpha: aR * k2 });
      ui.text('s05.ts', 'This tester: 43 h of work left', x2 + 26, LY + 456 + d2, { size: 28, weight: 600, color: C.navy, alpha: aR * k2 });
      ui.text('s05.ts1', 'more than 18 h, so it runs past 01:00', x2 + 26, LY + 504 + d2, { size: 22, color: C.text, alpha: aR * k2 });
      ui.chip('s05.dec', 'WAIT', x2 + 26, LY + 560 + d2, { size: 24, bg: C.navy, fg: C.paper, alpha: aR * k2 * seg(t, t6 + 1.5, t6 + 2.0), r: 8, track: 1.5, padX: 18 });
      ui.text('s05.dec2', 'its next lot waits', x2 + 132, LY + 544 + d2, { size: 22, color: C.text, alpha: aR * k2 * seg(t, t6 + 1.5, t6 + 2.0) });
      const mx = bx0 + bw - 6, ma = aR * k2;
      ui.arrow(mx - 70, by + bh / 2, mx, by + bh / 2, { color: C.red, lw: 5, head: 16, alpha: ma });
      ui.chip('s05.m43', '43 h', mx - 84, by + bh / 2, { align: 'right', size: 22, bg: C.red, fg: C.paper, alpha: ma, r: 8 });
    }

    // ---------------- and again, for every tester: the board flies by
    const aN = a * fade(t, t7 - 0.7, s.t1 + 0.1, 0.4, 0.4);
    const run = lin(t, tFast, tDone), eased = run * run * (3 - 2 * run), n = t < tFast ? 1 : Math.max(1, Math.round(1 + 83 * eased));
    if (aN > 0) {
      const [kn, dn] = rise(t, t7 - 0.7, 0.45);
      const R = ui.window(LX, LY + dn, LW, LH, { title: 'EWB · planning board', id: 's05.win2', alpha: aN * kn });
      const sc = (R.w - 20) / 760, span = 541;                                  // source px per screen, the image wraps
      const off = (eased * span * 14) % span;
      ui.clip(R.x, R.y, R.w, R.h, 0, () => {
        for (const o of [0, span]) ui.img('ewb', R.x + 10, R.y + (o - off) * sc, 760 * sc, span * sc, { sx: 222, sy: 0, sw: 760, sh: span, alpha: aN * kn });
        const blur = Math.sin(Math.PI * run);                                   // streaks while it moves fastest
        if (blur > 0.02) for (const dy of [22, 48]) for (const o of [0, span]) ui.img('ewb', R.x + 10, R.y + (o - off) * sc - dy * blur, 760 * sc, span * sc, { sx: 222, sy: 0, sw: 760, sh: span, alpha: aN * 0.13 * blur });
      });
      const verdict = n % 3 === 1 ? ['WAIT', C.navy] : n % 3 === 2 ? ['WITHDRAW', C.green] : ['WAIT', C.navy];
      ui.rect(LX + 28, LY + LH - 132 + dn, 420, 104, { fill: C.paper, r: 16, shadow: 'l', alpha: aN * kn });
      ui.text('s05.cnt', 'Tester', LX + 52, LY + LH - 118 + dn, { size: 24, color: C.mute, alpha: aN * kn });
      ui.text(null, String(n), LX + 52, LY + LH - 94 + dn, { size: 60, weight: 600, color: C.blue, alpha: aN * kn, log: false });
      ui.text('s05.of', 'of 84', LX + 52 + ui.w('84', 60, 600) + 14, LY + LH - 70 + dn, { size: 30, weight: 500, color: C.navy, alpha: aN * kn });
      if (run > 0.02 && run < 0.98) ui.chip(null, verdict[0], LX + 280, LY + LH - 80 + dn, { size: 22, bg: verdict[1], fg: C.paper, alpha: aN * kn, r: 8, track: 1.2 });
      const [kd, dd] = rise(t, tDone - 0.1, 0.5);
      if (kd > 0) {
        ui.rect(LX + LW - 28 - 520, LY + LH - 232 + dd, 520, 204, { fill: C.paper, r: 20, shadow: 'l', alpha: aN * kd });
        ui.text('s05.n90', '90+ min', LX + LW - 28 - 520 + 36, LY + LH - 218 + dd, { size: 92, weight: 600, color: C.red, alpha: aN * kd });
        ui.text('s05.n90s', 'every round, by memory', LX + LW - 28 - 520 + 38, LY + LH - 96 + dd, { size: 23, color: C.text, alpha: aN * kd });
      }
    }

    // ---------------- right: the clock and today's round
    const RX = LX + LW + 40, RW = ui.W - M - RX;
    const [kt, dt] = rise(t, s.t0 + 0.9, 0.5);
    const tStart = t2 - 0.3, real = clamp(t - tStart, 0, tFast - tStart);
    const secs = t < tFast ? real : lerp(tFast - tStart, 90 * 60, eased);
    const done = t >= tDone;
    ui.rect(RX, LY + dt, RW, 150, { fill: done ? C.redTint : C.navy, r: 20, alpha: a * kt });
    ui.icon('clock', RX + 54, LY + 75 + dt, 50, { color: done ? C.red : '#9FC3E4', alpha: a * kt, lw: 1.8 });
    ui.text(null, done ? '90+ min' : `${two(secs / 60)}:${two(secs % 60)}`, RX + 100, LY + 22 + dt, { size: 74, weight: 600, color: done ? C.red : C.paper, alpha: a * kt, log: false });
    ui.text('s05.tl', done ? 'timed: one round, by hand' : t < tFast ? 'this tester, in real time' : 'fast-forward', RX + 104, LY + 106 + dt, { size: 21, color: done ? C.red : '#BCD4EA', alpha: a * kt });
    const rows = [[t2, 'Find the tester on the EWB', 'one block per tester'], [t3, 'Read its lot', 'wafers left, hours of work left'], [t4, 'Compare with Statusphere', 'is the real time close to the plan?'],
      [t5, 'Judge by memory: “+6”', 'does it run out before 01:00?'], [t6, 'Decide', 'withdraw the next lot, or wait']];
    let now = rows.reduce((m, r, i) => (t >= r[0] - 0.2 ? i : m), -1);
    if (t >= tFast && !done) now = Math.floor((t - tFast) * 11) % 5;                 // the same five steps, again and again
    rows.forEach(([t0, title, sub], i) => {
      const [kr, dr] = rise(t, s.t0 + 1.0 + i * 0.12, 0.45), y = LY + 170 + i * 94 + dr, on = i === now && !done, was = t >= tFast || i < now;
      ui.rect(RX, y, RW, 84, { fill: on ? C.tint : C.panel, r: 14, alpha: a * kr, stroke: on ? C.blue : null, lw: 2.5 });
      ui.badge(i + 1, RX + 40, y + 42, { r: 20, fill: on ? C.blue : was ? '#8FA5BA' : '#C9D1D9', alpha: a * kr });
      ui.text('s05.r' + i, title, RX + 76, y + 11, { size: 25, weight: 600, color: on || was ? C.navy : C.mute, alpha: a * kr });
      ui.text('s05.r' + i + 's', sub, RX + 76, y + 45, { size: 19, color: C.mute, alpha: a * kr });
    });
  }

  return { s05 };
}
