import { C, M, clamp, lerp, ss, eo, seg, lin, fade, rise } from './common.js';

/**
 * 2D scenes S05 (how MH decide today), S06 (why it matters), S07 (the idea, cut 4 only), S09 (the product: one button, a 24 h list),
 * S10 (results), S11 (benefit and closing). Layouts follow the owner's v3 deck
 * (slides 6, 10, 23, 24, 25, 26, 37, 54). Real screens: EWB reference shot with names replaced,
 * the script's own summary line, the real A4 list, the real prototype shots.
 */
const mix4 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

export function sceneRest(ctx, k) {
  const { ui } = ctx, { S, Ln } = k, c = ui.c;
  const shot = (key, crop, R, a) => {
    const s = Math.min(R.w / crop[2], R.h / crop[3]), w = crop[2] * s, h = crop[3] * s;
    return ui.img(key, R.x + (R.w - w) / 2, R.y + (R.h - h) / 2, w, h, { sx: crop[0], sy: crop[1], sw: crop[2], sh: crop[3], alpha: a });
  };
  const mark = (map, r, n, a, kk, o = {}) => {                    // red ring + numbered badge, as on deck slide 10
    const [x, y] = map(r[0], r[1]), w = r[2] * map.s, h = r[3] * map.s;
    ui.ring(x, y, w, h, { alpha: a, k: kk, color: C.red, lw: 4, pad: 5 });
    ui.badge(n, x + (o.bx ?? -20), y + (o.by ?? -20), { r: 20, fill: C.red, alpha: a * kk });
  };

  // ------------------------------------------------------------------ S05
  const EWB_FULL = [222, 0, 1188, 613], EWB_Z = [222, 302, 566, 311];
  function s05(t) {
    const s = S('S05'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'The problem', 'How MH decide today', 'Nothing is written down: every round, MH check 80+ testers by eye.');
    const t2 = Ln('s05_2').t0, t3 = Ln('s05_3').t0, t4 = Ln('s05_4').t0, t5 = Ln('s05_5').t0, t6 = Ln('s05_6').t0;
    const LX = M, LY = 300, LW = 1080, LH = 640;
    // left: the EWB board
    const aE = a * fade(t, s.t0 + 0.7, t5 - 0.2, 0.5, 0.4);
    if (aE > 0) {
      const [kw, dw] = rise(t, s.t0 + 0.7, 0.6);
      const R = ui.window(LX, LY + dw, LW, LH, { title: 'EWB · planning board', id: 's05.win', alpha: aE * kw });
      const crop = mix4(EWB_FULL, EWB_Z, seg(t, t2 + 1.0, t2 + 2.0));
      let map;
      ui.clip(R.x, R.y, R.w, R.h, 0, () => { map = shot('ewb', crop, { x: R.x + 12, y: R.y + 8, w: R.w - 24, h: R.h - 16 }, aE * kw); });
      const zoomed = t > t2 + 2.0;
      if (zoomed) {
        const [lx, ly] = map(262, 547), fs = 15 * map.s;
        ui.rect(lx - 8 * map.s, ly, 262 * map.s, 40 * map.s, { fill: '#E3E6E9', alpha: aE });
        ui.text('s05.lr', 'LOT-R', lx, ly + 1, { size: fs, weight: 700, color: C.blue, alpha: aE });
        ui.text('s05.ln', 'LOT-N', lx, ly + 20 * map.s + 1, { size: fs, weight: 700, color: C.blue, alpha: aE });
        mark(map, [228, 507, 250, 18], 1, aE, seg(t, t2 + 2.0, t2 + 2.5));
        mark(map, [524, 548, 88, 18], 2, aE, seg(t, t3 + 1.0, t3 + 1.5), { bx: -26, by: 9 * map.s });
        mark(map, [735, 548, 32, 18], 3, aE, seg(t, t3 + 2.6, t3 + 3.1), { bx: 32 * map.s + 26, by: 9 * map.s });
      }
      // the other three systems, as tiles over the board
      [['Statusphere', 'tester log', 'layers'], ['Camstar', 'lot and step data', 'box'], ['IGS', 'wafer map data', 'chip']].forEach(([name, sub, ic], i) => {
        const [kt, dt] = rise(t, t4 + 0.2 + i * 0.45, 0.45), x = LX + 96 + i * 312, y = LY + 84 + dt;
        ui.rect(x, y, 280, 104, { fill: C.paper, r: 16, shadow: 'l', alpha: aE * kt });
        ui.rect(x + 20, y + 22, 60, 60, { fill: C.tint, r: 14, alpha: aE * kt });
        ui.icon(ic, x + 50, y + 52, 34, { color: C.blue, alpha: aE * kt, lw: 1.8 });
        ui.text('s05.sys' + i, name, x + 98, y + 22, { size: 27, weight: 600, color: C.navy, alpha: aE * kt });
        ui.text('s05.sys' + i + 's', sub, x + 98, y + 58, { size: 20, color: C.mute, alpha: aE * kt });
      });
    }
    // left: the "+6" rule on a timeline (deck slide 6)
    const aR = a * fade(t, t5 - 0.1, t6 - 0.2, 0.5, 0.4);
    if (aR > 0) {
      const [kr, dr] = rise(t, t5 - 0.1, 0.55);
      ui.rect(LX, LY + dr, LW, LH, { fill: C.panel, r: 24, alpha: aR * kr });
      ui.label('s05.rl', 'The rule in memory', LX + 44, LY + 40 + dr, { alpha: aR * kr });
      ui.text('s05.rt', '“+6”  =  18 hours', LX + 44, LY + 76 + dr, { size: 58, weight: 600, color: C.navy, alpha: aR * kr });
      const bx0 = LX + 44, bw = LW - 88, by = LY + 250 + dr, bh = 64, hpx = bw / 24;           // 07:00 → 07:00 next day
      const g1 = eo(lin(t, t5 + 1.8, t5 + 2.6)), g2 = eo(lin(t, t5 + 5.2, t5 + 6.0)), g3 = seg(t, t5 + 6.4, t5 + 7.0);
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
      // two testers on 13 Oct (names replaced)
      [['Tester A', '16.0 h left at 07:08', 'runs out 23:08', 'before 01:00: bring its next lot now', C.green, C.greenTint, 16.13], ['Tester B', '20.5 h left at 07:08', 'runs out 03:38', 'after 01:00: wait', C.mute, '#ECEFF2', 20.63]].forEach(([n, l1, l2, l3, col, bg, hrs], i) => {
        const [ke, de] = rise(t, t5 + 6.4 + i * 0.8, 0.5), x = LX + 44 + i * ((LW - 88 + 28) / 2), w = (LW - 88 - 28) / 2, y = LY + 430 + de;
        ui.rect(x, y, w, 160, { fill: bg, r: 16, alpha: aR * ke });
        ui.text('s05.e' + i, n, x + 26, y + 20, { size: 27, weight: 600, color: C.navy, alpha: aR * ke });
        ui.text('s05.e' + i + 'a', l1 + '  →  ' + l2, x + 26, y + 62, { size: 22, color: C.text, alpha: aR * ke });
        ui.text('s05.e' + i + 'b', l3, x + 26, y + 100, { size: 24, weight: 600, color: col, alpha: aR * ke });
        const mx = bx0 + hrs * hpx;
        ui.circle(mx, by + bh / 2, 13, { fill: C.paper, stroke: col === C.mute ? C.red : col, lw: 5, alpha: aR * ke });
        ui.text(null, i ? 'B' : 'A', mx, by - 2 - 30, { size: 22, weight: 700, color: C.navy, align: 'center', alpha: aR * ke });
      });
    }
    // left: and again, for every tester
    const aN = a * fade(t, t6 - 0.1, s.t1 + 0.1, 0.5, 0.4);
    if (aN > 0) {
      const [kn, dn] = rise(t, t6 - 0.1, 0.55);
      ui.rect(LX, LY + dn, LW, LH, { fill: C.panel, r: 24, alpha: aN * kn });
      ui.label('s05.nl', 'Repeat for every tester', LX + 44, LY + 40 + dn, { alpha: aN * kn });
      const run = lin(t, t6 + 0.2, t6 + 2.6), n = Math.round(84 * run * run * (3 - 2 * run));
      for (let i = 0; i < 84; i++) {
        const cx = LX + 44 + (i % 14) * 50, cy = LY + 96 + Math.floor(i / 14) * 50 + dn;
        ui.rect(cx, cy, 40, 40, { fill: i < n ? C.blue : '#DDE3EA', r: 9, alpha: aN * kn });
      }
      const [k9, d9] = rise(t, t6 + 2.4, 0.5), nx = LX + 44 + 14 * 50 + 30;
      ui.text('s05.n90', '90+', nx, LY + 84 + dn + d9, { size: 132, weight: 600, color: C.red, alpha: aN * k9 });
      ui.text('s05.n90s', 'minutes,\nevery round', nx + 4, LY + 250 + dn + d9, { size: 34, weight: 500, color: C.red, alpha: aN * k9, lh: 1.25 });
      ui.rect(LX + 44, LY + 440 + dn, LW - 88, 156, { fill: C.paper, r: 18, alpha: aN * kn });
      ui.text('s05.n80', '80+ testers', LX + 76, LY + 466 + dn, { size: 42, weight: 600, color: C.navy, alpha: aN * kn });
      ui.text('s05.n80s', 'one by one, in four systems', LX + 76, LY + 524 + dn, { size: 24, color: C.text, alpha: aN * kn });
      ui.rect(LX + 44 + (LW - 88) / 2, LY + 466 + dn, 2, 104, { fill: C.line, alpha: aN * k9 });
      ui.text('s05.n90t', 'The rule is only in memory:', LX + 76 + (LW - 88) / 2, LY + 476 + dn, { size: 26, weight: 600, color: C.navy, alpha: aN * k9 });
      ui.text('s05.n90u', 'not written, never scored.', LX + 76 + (LW - 88) / 2, LY + 518 + dn, { size: 26, color: C.text, alpha: aN * k9 });
    }
    // right: today's round as a checklist
    const RX = LX + LW + 40, RW = ui.W - M - RX;
    ui.label('s05.cl', 'Today’s round', RX, LY + 6, { alpha: a * seg(t, s.t0 + 0.9, s.t0 + 1.3) });
    const rows = [[t2, 'Open the EWB board', 'find one tester block'], [t3, 'Read the running lot', 'wafers total / left, hours left'], [t4, 'Cross-check 3 systems', 'Statusphere, Camstar, IGS'],
      [t5, 'Judge by memory: “+6”', 'next lot if it runs out before 01:00'], [t6, 'Repeat for 80+ testers', 'more than 90 minutes a round']];
    const now = rows.reduce((n, r, i) => (t >= r[0] - 0.2 ? i : n), -1);
    rows.forEach(([t0, title, sub], i) => {
      const [kr, dr] = rise(t, s.t0 + 1.0 + i * 0.12, 0.45), y = LY + 50 + i * 118 + dr, on = i === now, done = i < now;
      ui.rect(RX, y, RW, 102, { fill: on ? C.tint : C.panel, r: 16, alpha: a * kr, stroke: on ? C.blue : null, lw: 2.5 });
      ui.badge(i + 1, RX + 44, y + 51, { r: 22, fill: on ? (i === 4 ? C.red : C.blue) : done ? '#8FA5BA' : '#C9D1D9', alpha: a * kr });
      ui.text('s05.r' + i, title, RX + 84, y + 18, { size: 26, weight: 600, color: on || done ? C.navy : C.mute, alpha: a * kr });
      ui.text('s05.r' + i + 's', sub, RX + 84, y + 54, { size: 20, color: C.mute, alpha: a * kr });
    });
  }

  // ------------------------------------------------------------------ S06
  function s06(t) {
    const s = S('S06'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'Why it matters', 'Why this decision matters', 'It decides whether testers keep running, and today it lives in memory.');
    const ts = [Ln('s06_1').t0 + 0.6, Ln('s06_2').t0 - 0.1, Ln('s06_3').t0 - 0.1];
    const cw = (ui.W - 2 * M - 2 * 36) / 3, y0 = 304, ch = 486;
    const cards = [
      { title: 'No lot waiting, the tester waits', sub: 'A tester can only run if its next lot\nis already there.' },
      { title: 'MH are already busy', sub: 'of the shift, in the day we observed.\nThe 90+ minute round squeezes the rest.' },
      { title: '“+6” is only in memory', sub: 'Scored on the EWB, it listed 46 of the\n75 lots MH really took.' },
    ];
    cards.forEach((d, i) => {
      const [kc, dc] = rise(t, ts[i], 0.55), x = M + i * (cw + 36), y = y0 + dc, al = a * kc;
      ui.rect(x, y, cw, ch, { fill: C.panel, r: 24, alpha: al });
      if (i === 0) {                                              // a tester and an empty place for its next lot
        const bx = x + 44, by = y + 44;
        ui.rect(bx, by + 36, 216, 196, { fill: C.paper, r: 16, shadow: 's', alpha: al });
        ui.rect(bx + 28, by + 8, 160, 56, { fill: '#B9C6D2', r: 12, alpha: al });
        ui.rect(bx + 28, by + 98, 84, 66, { fill: C.tint, r: 10, alpha: al });
        const idle = t > Ln('s06_1').t0 + 3.5;
        ui.circle(bx + 162, by + 130, 17, { fill: idle ? C.amber : C.green, alpha: al });
        ui.text('s06.t', idle ? 'Tester · waiting' : 'Tester · running', bx + 108, by + 186, { size: 20, weight: 600, color: idle ? '#8A5D00' : C.green, align: 'center', alpha: al });
        c.save(); c.globalAlpha = al; c.setLineDash([10, 9]); c.strokeStyle = C.red; c.lineWidth = 3; ui.rr(bx + 256, by + 98, 176, 134, 16); c.stroke(); c.restore();
        ui.text('s06.e', 'next lot:\nnot here', bx + 344, by + 132, { size: 25, weight: 600, color: C.red, align: 'center', alpha: al, lh: 1.3 });
        ui.chip('s06.il', 'illustration', x + cw - 32, y + 40, { align: 'right', size: 19, bg: C.paper, fg: C.mute, alpha: al, weight: 500 });
      } else if (i === 1) {
        ui.text('s06.97', '≈ 97%', x + 44, y + 56, { size: 124, weight: 600, color: C.navy, alpha: al });
        const g = eo(lin(t, ts[1] + 0.4, ts[1] + 1.5));
        ui.rect(x + 44, y + 232, cw - 88, 26, { fill: '#DDE3EA', r: 13, alpha: al });
        ui.rect(x + 44, y + 232, (cw - 88) * 0.97 * g, 26, { fill: C.navy, r: 13, alpha: al });
      } else {
        ui.text('s06.61', '61%', x + 44, y + 56, { size: 124, weight: 600, color: C.red, alpha: al });
        const g = eo(lin(t, Ln('s06_3').t0 + 4.4, Ln('s06_3').t0 + 5.4));
        ui.rect(x + 44, y + 232, cw - 88, 26, { fill: '#DDE3EA', r: 13, alpha: al });
        ui.rect(x + 44, y + 232, (cw - 88) * 0.61 * g, 26, { fill: C.red, r: 13, alpha: al });
      }
      ui.text('s06.c' + i, d.title, x + 44, y + 322, { size: 33, weight: 600, color: C.navy, alpha: al });
      ui.text('s06.c' + i + 's', d.sub, x + 44, y + 378, { size: 24, color: C.text, alpha: al, lh: 1.4 });
    });
    // the takeaway
    const tk = Ln('s06_3').t0 + 2.6, [kk, dk] = rise(t, tk, 0.5);
    ui.rect(M, y0 + ch + 36 + dk, ui.W - 2 * M, 104, { fill: C.navy, r: 20, alpha: a * kk });
    ui.text('s06.take', 'A slow decision, kept in memory, that nobody can check.', ui.W / 2, y0 + ch + 36 + 28 + dk, { size: 38, weight: 500, color: C.paper, align: 'center', alpha: a * kk });
  }

  // ------------------------------------------------------------------ S07
  function s07(t) {
    const s = S('S07'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'Our idea', 'One number, one IF', 'A short script reads the EWB copy and adds the hours. MH still decide.');
    const tA = Ln('s07_1').t0, tB = Ln('s07_2').t0;            // cut 4: two lines (a script adds the hours; if under a threshold, withdraw)
    const t1 = tA - 0.3, t2 = tA + 0.5, t3 = tB, t4 = tB + 2.1;
    // the equation, with one tester as the example (hours from the prototype shot)
    const [ke, de] = rise(t, t2 - 0.2, 0.55), EY = 300 + de, EW = ui.W - 2 * M;
    ui.rect(M, EY, EW, 250, { fill: C.panel, r: 24, alpha: a * ke });
    ui.label('s07.el', 'The equation', M + 44, EY + 34, { alpha: a * ke });
    ui.text('s07.eq', 'Hours left  =  running lot  +  lots already at the tester', M + 44, EY + 70, { size: 38, weight: 600, color: C.navy, alpha: a * ke });
    const bx0 = M + 44, by = EY + 150, full = EW - 88 - 330, sc = full / 30;
    const g1 = eo(lin(t, t2 + 0.9, t2 + 1.6)), g2 = eo(lin(t, t2 + 2.4, t2 + 3.1));
    ui.rect(bx0, by, full, 56, { fill: '#E3E8EE', r: 12, alpha: a * ke });
    ui.rect(bx0, by, 5.9 * sc * g1, 56, { fill: C.blue, r: 12, alpha: a * ke });
    ui.rect(bx0 + 5.9 * sc, by, 7.9 * sc * g2, 56, { fill: '#8FC0E6', alpha: a * ke * (g2 > 0 ? 1 : 0) });
    ui.text('s07.b1', '5.9 h', bx0 + 5.9 * sc / 2, by + 13, { size: 24, weight: 600, color: C.paper, align: 'center', alpha: a * ke * g1 });
    ui.text('s07.b2', '7.9 h', bx0 + (5.9 + 3.95) * sc, by + 13, { size: 24, weight: 600, color: C.navy, align: 'center', alpha: a * ke * g2 });
    ui.text('s07.b3', '= 13.8 h', bx0 + 13.8 * sc + 18, by + 5, { size: 38, weight: 600, color: C.navy, alpha: a * ke * seg(t, t2 + 3.0, t2 + 3.5) });
    const gt = seg(t, t3 + 0.2, t3 + 0.9), tx = bx0 + 24.5 * sc;
    ui.line([[tx, by - 18], [tx, by - 18 + 92 * gt]], { color: C.red, lw: 4, dash: [10, 8], alpha: a * ke });
    ui.chip('s07.th', 'threshold = ?', tx + 14, by + 28, { size: 24, bg: C.redTint, fg: C.red, alpha: a * ke * gt });
    // the flow (deck slide 23)
    const FY = 620, nh = 132;
    const node = (id, x, w, title, sub, n, t0, o = {}) => {
      const [kn, dn] = rise(t, t0, 0.5, 20), al = a * kn;
      ui.rect(x, FY + dn + (o.dy ?? 0), w, nh, { fill: o.fill ?? C.panel, r: 18, alpha: al });
      if (n) ui.badge(n, x + 46, FY + dn + nh / 2 + (o.dy ?? 0), { r: 24, fill: C.navy, alpha: al });
      ui.text(id, title, x + (n ? 86 : 30), FY + dn + 30 + (o.dy ?? 0), { size: 28, weight: 600, color: o.fg ?? C.navy, alpha: al });
      ui.text(id + 's', sub, x + (n ? 86 : 30), FY + dn + 72 + (o.dy ?? 0), { size: 21, color: o.sub ?? C.mute, alpha: al });
      return kn;
    };
    const x1 = M, w1 = 330, x2 = x1 + w1 + 56, w2 = 300, xd = x2 + w2 + 56, wd = 236, x4 = xd + wd + 64, w4 = 320, x5 = x4 + w4 + 56, w5 = ui.W - M - x5;
    node('s07.n1', x1, w1, 'Paste the EWB', 'the copy MH already make', 1, t1 + 0.5);
    const k2 = node('s07.n2', x2, w2, 'Add hours left', 'per tester, by the script', 2, t1 + 1.6);
    ui.arrow(x1 + w1 + 8, FY + nh / 2, x2 - 8, FY + nh / 2, { color: C.faint, lw: 3, alpha: a * k2 });
    const [kd] = rise(t, t3 - 0.1, 0.5, 0), cxd = xd + wd / 2, cyd = FY + nh / 2;
    c.save(); c.globalAlpha = a * kd; c.beginPath(); c.moveTo(cxd, cyd - 92); c.lineTo(cxd + 125, cyd); c.lineTo(cxd, cyd + 92); c.lineTo(cxd - 125, cyd); c.closePath(); c.fillStyle = C.blue; c.fill(); c.restore();
    ui.text('s07.d', '≤ threshold?', cxd, cyd - 17, { size: 27, weight: 600, color: C.paper, align: 'center', alpha: a * kd });
    ui.arrow(x2 + w2 + 8, cyd, cxd - 128, cyd, { color: C.faint, lw: 3, alpha: a * kd });
    const ky = seg(t, t3 + 1.0, t3 + 1.5);
    ui.arrow(cxd + 128, cyd, x4 - 8, cyd, { color: C.green, lw: 4, alpha: a * ky });
    ui.text('s07.y', 'YES', cxd + 136, cyd - 44, { size: 22, weight: 700, color: C.green, alpha: a * ky });
    node('s07.n4', x4, w4, 'Withdraw the next lot', 'goes on the list', 0, t3 + 1.0, { fill: C.navy, fg: C.paper, sub: '#BCD4EA' });
    ui.arrow(cxd, cyd + 96, cxd, cyd + 170, { color: C.faint, lw: 3, alpha: a * ky });
    ui.text('s07.no', 'NO', cxd + 14, cyd + 106, { size: 22, weight: 700, color: C.mute, alpha: a * ky });
    ui.chip('s07.w', 'Wait: next list', cxd, cyd + 200, { align: 'center', size: 24, bg: '#ECEFF2', fg: C.text, alpha: a * ky, weight: 500 });
    const [k5, d5] = rise(t, t4 - 0.2, 0.5, 20);
    ui.arrow(x4 + w4 + 8, cyd, x5 - 8, cyd, { color: C.faint, lw: 3, alpha: a * k5 });
    ui.rect(x5, FY + d5 - 30, w5, nh + 60, { fill: C.paper, r: 18, shadow: 'l', alpha: a * k5 });
    ui.icon('doc', x5 + 56, FY + d5 + nh / 2, 56, { color: C.blue, alpha: a * k5, lw: 1.6 });
    ui.text('s07.n5', 'One list', x5 + 104, FY + d5 + 8, { size: 30, weight: 600, color: C.navy, alpha: a * k5 });
    ui.text('s07.n5s', 'MH tick each lot', x5 + 104, FY + d5 + 52, { size: 21, color: C.text, alpha: a * k5 });
    ui.text('s07.n5t', 'and still decide', x5 + 104, FY + d5 + 82, { size: 21, weight: 600, color: C.blue, alpha: a * k5 });
  }

  // ------------------------------------------------------------------ S09
  // the 24 h list of 16 Nov 08:21, as the web shows it after GENERATE (names replaced, as on the deck)
  const BANDS = [
    ['07:00–13:00', 'Must: withdraw now', [['TESTER-026', 'LOT-0131', '0.0 h']]],
    ['13:00–19:00', 'Optional: early is fine', [['TESTER-028', 'LOT-0154', '8.6 h'], ['TESTER-046', 'LOT-0212', '10.1 h'], ['TESTER-004', 'LOT-0015', '10.5 h']]],
    ['19:00–01:00', 'Optional: early is fine', [['TESTER-045', 'LOT-0202', '14.1 h']]],
    ['01:00–07:00', 'Optional: early is fine', [['TESTER-079', 'LOT-0282', '19.0 h'], ['TESTER-031', 'LOT-0164', '20.3 h'], ['TESTER-089', 'LOT-0321', '22.0 h']]],
  ];
  const BD0 = [215, 0, 1275, 640], BD1 = [215, 560, 1275, 565];      // board screenshot: the top, then TESTER-024 to 026
  function pointer(cx, cy, a) {
    c.save(); c.globalAlpha = a; c.translate(cx, cy); c.fillStyle = C.ink; c.strokeStyle = C.paper; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); c.lineTo(8, 23); c.lineTo(14, 37); c.lineTo(20, 34); c.lineTo(14, 21); c.lineTo(24, 21); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function s09(t) {
    const s = S('S09'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'The product', 'One button: a 24-hour list, in four bands', 'Real lots from the EWB of 16 Nov, 08:21. Tester and lot names are replaced.');
    const t1 = Ln('s09_1').t0, t2 = Ln('s09_2').t0, t3 = Ln('s09_3').t0, t4 = Ln('s09_4').t0, tM = Ln('s09_3b').t0;
    const Y = 296;
    // part 1: the hours, the button, the four bands
    const a1 = a * fade(t, s.t0 + 0.6, t4 - 0.4, 0.5, 0.4);
    if (a1 > 0) {
      const FW = 1060, FH = 150;
      const [k1, d1] = rise(t, t1 + 0.2, 0.55);
      ui.rect(M, Y + d1, FW, FH, { fill: C.navy, r: 20, shadow: 'm', alpha: a1 * k1 });
      ui.label('s09.fl', 'Hours left on each tester, from the EWB', M + 34, Y + 26 + d1, { color: '#9FC3E4', alpha: a1 * k1 });
      let fx = M + 34;
      [['running lot', t1 + 0.4, C.paper], ['+ lots already waiting', t1 + 2.6, C.paper], ['= hours left', t1 + 4.4, '#9FC3E4']].forEach(([str, t0, col], i) => {
        const kf = seg(t, t0, t0 + 0.4);
        ui.text('s09.f' + i, str, fx, Y + 70 + d1 + 10 * (1 - kf), { size: 40, weight: 600, color: col, alpha: a1 * k1 * kf });
        fx += ui.w(str, 40, 600) + 22;
      });
      // the button
      const BX = M + FW + 48, BW = ui.W - M - BX, BH = 96, BYc = Y + FH / 2;
      const tB = Math.min(t2 - 0.3, t1 + 4.9), [kb, db] = rise(t, tB, 0.5), tClick = t2 + 1.0, press = seg(t, tClick, tClick + 0.12) * (1 - seg(t, tClick + 0.18, tClick + 0.4));
      const bw = BW * (1 - 0.03 * press), bh = BH * (1 - 0.03 * press);
      ui.rect(BX + (BW - bw) / 2, BYc - bh / 2 + db, bw, bh, { fill: press > 0 ? '#9E1420' : C.red, r: 14, shadow: 'm', alpha: a * kb * fade(t, tB, t4 - 0.4, 0.5, 0.4) });
      ui.text('s09.btn', 'GENERATE 24 h LIST', BX + BW / 2, BYc - 22 + db, { size: 34, weight: 700, color: C.paper, align: 'center', alpha: a * kb * fade(t, tB, t4 - 0.4, 0.5, 0.4) });
      const u = ss(lin(t, t2 + 0.2, tClick - 0.05)), px = lerp(BX + BW + 40, BX + BW * 0.62, u), py = lerp(BYc + 220, BYc + 6, u);
      const ap = a1 * fade(t, t2 + 0.1, tClick + 1.2, 0.3, 0.4);
      if (ap > 0) {
        const p = seg(t, tClick, tClick + 0.4);
        if (p > 0 && p < 1) ui.circle(px, py, 16 + p * 40, { fill: null, stroke: C.paper, lw: 4, alpha: ap * (1 - p) });
        pointer(px, py, ap);
      }
      // the four bands
      const BY = Y + FH + 40, BHh = 450, gap = 20, cw = (ui.W - 2 * M - gap * 3) / 4;
      BANDS.forEach(([time, sub, rows], j) => {
        const must = j === 0, [kc, dc] = rise(t, tClick + 1.9 + j * 0.35, 0.5), x = M + j * (cw + gap), y = BY + dc, ac = a1 * kc;
        if (ac <= 0) return;
        const dim = must ? 1 : 1 - 0.35 * Math.max(fade(t, t3 + 0.3, t3 + 3.2, 0.3, 0.3), fade(t, tM + 0.1, t4 - 0.6, 0.3, 0.3));
        ui.rect(x, y, cw, BHh, { fill: C.paper, r: 16, shadow: 'l', alpha: ac * dim, stroke: must ? C.red : '#E7C27A', lw: 2 });
        ui.rect(x, y, cw, 96, { fill: must ? C.red : C.amber, r: 16, alpha: ac * dim });
        ui.rect(x, y + 70, cw, 26, { fill: must ? C.red : C.amber, alpha: ac * dim });
        ui.text('s09.b' + j, time, x + 22, y + 14, { size: 32, weight: 700, color: C.paper, alpha: ac * dim });
        ui.text('s09.b' + j + 's', sub, x + 22, y + 56, { size: 21, weight: 600, color: C.paper, alpha: ac * dim });
        rows.forEach(([tester, lot, h], r) => {
          const ry = y + 110 + r * 60;
          ui.rect(x + 12, ry, cw - 24, 50, { fill: must ? '#FFC7CE' : C.amberTint, r: 8, alpha: ac * dim });
          ui.text('s09.b' + j + 't' + r, tester, x + 26, ry + 11, { size: 22, weight: 600, color: C.navy, alpha: ac * dim });
          ui.text('s09.b' + j + 'l' + r, lot, x + 26 + ui.w('TESTER-000', 22, 600) + 18, ry + 11, { size: 22, weight: 500, color: C.text, alpha: ac * dim });
          ui.text('s09.b' + j + 'h' + r, h, x + cw - 26, ry + 9, { size: 25, weight: 700, color: must ? C.red : C.navy, align: 'right', alpha: ac * dim });
        });
        if (must) {                                               // cut 6: MUST = under 8 hours left (6 h band + 2 h for the Die Bank)
          const kq = seg(t, tM + 0.3, tM + 0.8);
          ui.rect(x + 12, y + 196, cw - 24, 104, { fill: C.redTint, r: 10, alpha: ac * kq });
          ui.text('s09.mu', 'MUST = hours left < 8', x + 26, y + 208, { size: 25, weight: 700, color: C.red, alpha: ac * kq });
          ui.text('s09.mus', '6 h band + 2 h for the Die Bank', x + 26, y + 250, { size: 21, color: C.text, alpha: ac * kq });
        }
        const kn = seg(t, must ? t3 + 0.3 : t3 + 3.2, (must ? t3 + 0.3 : t3 + 3.2) + 0.45);
        ui.text('s09.b' + j + 'n', must ? 'MH withdraw these now' : 'take early when MH have time', x + 22, y + BHh - 52, { size: 21, weight: 600, color: must ? C.red : '#8A5D00', alpha: ac * kn * dim });
        if (must) ui.ring(x, y, cw, BHh, { color: C.red, lw: 4, pad: 6, alpha: ac * fade(t, t3 + 0.2, t4 - 0.4, 0.3, 0.3), k: seg(t, t3 + 0.2, t3 + 0.8) });
      });
    }
    // part 2: the board before anyone presses: green, red, grey
    const a4 = a * fade(t, t4 - 0.3, s.t1 + 0.1, 0.5, 0.4);
    if (a4 > 0) {
      const [k4, d4] = rise(t, t4 - 0.3, 0.6), Hh = 640;
      const PW = 1210, R = ui.window(M, Y + d4, PW, Hh, { title: 'EWB prototype · the board, before GENERATE', id: 's09.w4', alpha: a4 * k4 });
      ui.clip(R.x, R.y, R.w, R.h, 0, () => {
        const box = { x: R.x + 14, y: R.y + 8, w: R.w - 28, h: R.h - 16 };
        const map = shot('board', mix4(BD0, BD1, seg(t, t4 + 1.0, t4 + 2.0)), box, a4 * k4);
        const over = (sx0, sy0, sw0, sh0, str, bg, o = {}) => {
          const [ox, oy] = map(sx0, sy0), fs = (o.size ?? 15) * map.s;
          ui.rect(ox, oy, sw0 * map.s, sh0 * map.s, { fill: bg, alpha: a4 * k4 });
          ui.text(null, str, ox + 2, oy + (sh0 * map.s - fs * 1.28) / 2, { size: fs, weight: o.weight ?? 600, color: o.color ?? '#111111', alpha: a4 * k4, log: false });
        };
        // the prototype's own legend and comment are in Thai: shown in English
        over(566, 105, 104, 22, 'Colours:', '#FAFAFA');
        over(704, 105, 112, 22, 'running', '#FAFAFA');
        over(855, 105, 160, 22, 'withdraw (07–13)', '#FAFAFA');
        over(1052, 105, 176, 22, 'no number: MH check', '#FAFAFA');
        over(1236, 105, 232, 22, '13–07 early: GENERATE', '#FAFAFA');
        over(1268, 1043, 300, 20, 'withdraw: runs out in 0.0 h', '#FFC7CE', { color: '#D52425', weight: 700 });
      });
      const GX = M + PW + 40, GW = ui.W - M - GX;
      ui.label('s09.lg', 'How to read it', GX, Y + 10 + d4, { alpha: a4 * k4 });
      [['#C6EFCE', 'Running', 'the lot on the tester now'], ['#FFC7CE', 'Withdraw now', 'runs out between 07:00 and 13:00'], ['#D9D9D9', 'No number', 'the EWB has no hours: MH check it']].forEach(([col, name, sub], i) => {
        const [kg, dg] = rise(t, t4 + 2.0 + i * 1.0, 0.45), y = Y + 56 + i * 118 + dg;
        ui.rect(GX, y, GW, 102, { fill: C.panel, r: 16, alpha: a4 * kg });
        ui.rect(GX + 24, y + 27, 48, 48, { fill: col, r: 10, alpha: a4 * kg, stroke: '#C9D1D9', lw: 1.5 });
        ui.text('s09.g' + i, name, GX + 94, y + 18, { size: 27, weight: 600, color: C.navy, alpha: a4 * kg });
        ui.text('s09.g' + i + 's', sub, GX + 94, y + 56, { size: 20, color: C.mute, alpha: a4 * kg });
      });
      const [kb, db] = rise(t, t4 + 5.0, 0.45);
      ui.rect(GX, Y + 430 + db, GW, 150, { fill: C.tint, r: 16, alpha: a4 * kb });
      ui.chip(null, 'GENERATE 24 h LIST', GX + 24, Y + 474 + db, { size: 22, bg: C.red, fg: C.paper, alpha: a4 * kb, r: 6, padX: 14, padY: 6 });
      ui.text('s09.gb', 'opens the four bands', GX + 24, Y + 512 + db, { size: 24, weight: 600, color: C.navy, alpha: a4 * kb });
      ui.text('s09.gc', 'press it when MH have time', GX + 24, Y + 546 + db, { size: 20, color: C.mute, alpha: a4 * kb });
    }
    ui.chip('s09.proto', 'Prototype · on a copy of the data', ui.W - M, 92, { align: 'right', size: 24, bg: C.amberTint, fg: '#8A5D00', alpha: a * fade(t, s.t0 + 0.9, s.t1 + 0.1), dot: C.amber });
  }

  // ------------------------------------------------------------------ S10
  function s10(t) {
    const s = S('S10'), a = fade(t, s.t0 + 0.05, s.t1 + 0.1, 0.5, 0.4);
    if (a <= 0.003) return;
    ui.bg(a);
    k.head(t, s.t0 + 0.2, a, 'The result', 'What we measured', 'Decision time on the day round we timed. The list, checked against when each tester really ran out.');
    const t1 = Ln('s10_1').t0, t2 = Ln('s10_2').t0, t3 = Ln('s10_3').t0;
    const pw = (ui.W - 2 * M - 48) / 2, Y = 300, Hh = 640;
    // decision time
    const [kl, dl] = rise(t, t1 - 0.2, 0.55), X = M, al = a * kl;
    ui.rect(X, Y + dl, pw, Hh, { fill: C.panel, r: 24, alpha: al });
    ui.label('s10.l1', 'Decision time, one round', X + 44, Y + 40 + dl, { alpha: al });
    const bx = X + 44, full = pw - 88, sc = full / 100;
    const g0 = eo(lin(t, t1 + 1.6, t1 + 2.6)), g1 = eo(lin(t, t1 + 3.4, t1 + 4.2));
    ui.text('s10.a0', 'Today', bx, Y + 92 + dl, { size: 26, weight: 600, color: C.text, alpha: al });
    ui.rect(bx, Y + 134 + dl, 90 * sc * g0, 76, { fill: '#8A96A3', r: 14, alpha: al });
    for (let i = 0; i < 3; i++) ui.rect(bx + 90 * sc * g0 + 8 + i * 22, Y + 134 + dl, 15, 76, { fill: '#8A96A3', r: 6, alpha: al * g0 * (0.6 - i * 0.18) });
    ui.text('s10.v0', '90+ min', bx + 28, Y + 144 + dl, { size: 46, weight: 600, color: C.paper, alpha: al * g0 });
    ui.text('s10.a1', 'With the list', bx, Y + 250 + dl, { size: 26, weight: 600, color: C.blue, alpha: al });
    ui.rect(bx, Y + 292 + dl, 20 * sc * g1, 76, { fill: C.blue, r: 14, alpha: al });
    ui.text('s10.v1', '20 min', bx + 20 * sc + 26, Y + 298 + dl, { size: 54, weight: 600, color: C.blue, alpha: al * g1 });
    const gt = seg(t, t1 + 4.4, t1 + 5.0), tx = bx + 72 * sc;
    ui.line([[tx, Y + 112 + dl], [tx, Y + 112 + dl + 276 * gt]], { color: C.red, lw: 3.5, dash: [10, 8], alpha: al });
    ui.text('s10.tg1', 'target ≤ 72 min', tx + 12, Y + 386 + dl, { size: 22, weight: 600, color: C.red, alpha: al * gt });
    ui.text('s10.m70', '−70 min', bx, Y + 446 + dl, { size: 84, weight: 600, color: C.navy, alpha: al * seg(t, t1 + 4.8, t1 + 5.3) });
    ui.text('s10.m70s', 'a round back', bx + ui.w('−70 min', 84, 600) + 24, Y + 490 + dl, { size: 28, color: C.text, alpha: al * seg(t, t1 + 4.8, t1 + 5.3) });
    ui.chip('s10.c1', '20 min = the day round we timed, best case', bx, Y + Hh - 54 + dl, { size: 22, bg: C.tint, fg: C.navy, alpha: al * g1, weight: 500 });
    // the list against when each tester really ran out, band by band (1,567 EWB checks; cut 6, owner's pwc5.js)
    const [kr, dr] = rise(t, t2 - 0.2, 0.55), X2 = M + pw + 48, ar = a * kr, t4 = Ln('s10_4').t0, t5 = Ln('s10_5').t0;
    ui.rect(X2, Y + dr, pw, Hh, { fill: C.panel, r: 24, alpha: ar });
    ui.label('s10.l2', 'Tester ran out in this band: was its lot listed in time?', X2 + 44, Y + 40 + dr, { alpha: ar });
    const b2 = X2 + 44, x0 = b2 + 150, bw = full - 150, OPT = '#B86E00';
    [['07–13', 'MUST', 1, '100%', '795 of 795', t3 + 0.4], ['13–19', 'OPTIONAL', 386 / 407, '95%', '386 of 407', t4 + 0.2], ['19–01', 'OPTIONAL', 81 / 116, '70%', '81 of 116', t4 + 2.3], ['01–07', 'OPTIONAL', 62 / 97, '64%', '62 of 97', t4 + 3.2]].forEach(([band, tag, f, pc, n, tb], i) => {
      const y = Y + 88 + i * 92 + dr, h = eo(lin(t, tb, tb + 0.8)), col = i === 0 ? C.red : OPT;
      ui.text('s10.n' + i, band, b2, y + 8, { size: 30, weight: 600, color: col, alpha: ar });
      ui.text('s10.n' + i + 'm', tag, b2, y + 46, { size: 15, weight: 700, color: col, alpha: ar, track: 1.4 });
      ui.rect(x0, y, bw, 72, { fill: '#E3E8EE', r: 12, alpha: ar });
      ui.rect(x0, y, bw * f * h, 72, { fill: col, r: 12, alpha: ar });
      ui.text('s10.w' + i, pc, x0 + 22, y + 11, { size: 42, weight: 600, color: C.paper, alpha: ar * h });
      ui.text('s10.w' + i + 's', n, x0 + 22 + ui.w('100%', 42, 600) + 14, y + 23, { size: 23, weight: 500, color: C.paper, alpha: ar * h });
    });
    const km = seg(t, t3 + 2.9, t3 + 3.4);
    ui.ring(x0, Y + 88 + dr, bw, 72, { color: C.red, lw: 4, pad: 6, alpha: ar * km * (1 - seg(t, t4 - 0.2, t4 + 0.2)), k: km });
    ui.text('s10.nt1', 'In time = listed in that band or an earlier one.', b2, Y + 470 + dr, { size: 23, color: C.text, alpha: ar * seg(t, t3 + 0.6, t3 + 1.1) });
    ui.text('s10.nt2', 'Further away = less sure, so only 07–13 is a must.', b2, Y + 504 + dr, { size: 23, weight: 600, color: C.navy, alpha: ar * seg(t, t5 + 0.2, t5 + 0.7) });
    ui.chip('s10.c2', '1,567 EWB checks · 88 lots · 19 testers · Oct–Nov', b2, Y + Hh - 54 + dr, { size: 22, bg: C.tint, fg: C.navy, alpha: ar * seg(t, t2 + 0.4, t2 + 0.9), weight: 500 });
  }

  // ------------------------------------------------------------------ S11
  function s11(t) {
    const s = S('S11');
    const tEnd = Ln('s11_4').t1 + 0.8, a = fade(t, s.t0 + 0.05, tEnd + 0.5, 0.5, 0.5);
    if (a > 0.003) {
      ui.bg(a);
      k.head(t, s.t0 + 0.2, a, 'Why it matters', 'Same team, more time', 'Time back, turned into testers the same MH team could serve (estimate).');
      const t1 = Ln('s11_1').t0, t2 = Ln('s11_2').t0, t3 = Ln('s11_3').t0, t4 = Ln('s11_4').t0;
      const tiles = [['140', 'min a day back', '70 a round × 2 · night assumed', C.blue, t1 + 0.2], ['÷ 62.9', 'min of MH work a lot', '', C.navy, t2 + 0.2], ['= 2.2', 'more lots a day', 'same MH team', C.navy, t2 + 1.0],
        ['× 5.8', 'days between lots', 'on one tester', C.navy, t2 + 1.8], ['≈ +13', 'more testers', 'estimate, from our model', C.green, t2 + 2.6]];
      const gap = 22, tw = (ui.W - 2 * M - gap * 4) / 5, Y = 304, th = 300;
      tiles.forEach(([v, l1, l2, col, t0], i) => {
        const [kt, dt] = rise(t, t0, 0.5), x = M + i * (tw + gap), big = i === 0 || i === 4;
        ui.rect(x, Y + dt, tw, th, { fill: big ? (i === 4 ? C.greenTint : C.tint) : C.panel, r: 22, alpha: a * kt });
        ui.text('s11.v' + i, v, x + 30, Y + 40 + dt, { size: big ? 92 : 72, weight: 600, color: col, alpha: a * kt });
        ui.text('s11.l' + i, l1, x + 30, Y + 164 + dt, { size: 26, weight: 600, color: C.navy, alpha: a * kt });
        if (l2) ui.text('s11.m' + i, l2, x + 30, Y + 202 + dt, { size: 21, color: C.mute, alpha: a * kt });
      });
      const [kc, dc] = rise(t, t2 + 4.2, 0.5);
      ui.chip('s11.cost', 'Cost avoided, not a job cut', M, 670 + dc, { size: 28, bg: C.navy, fg: C.paper, alpha: a * kc, padX: 26, padY: 12, r: 14 });
      ui.text('s11.usd', '≈ $7,200 a year, if the plant adds those testers (estimate)', M + ui.w('Cost avoided, not a job cut', 28, 600) + 84, 652 + dc, { size: 25, color: C.text, alpha: a * kc });
      const pts = [['check', 'One button', 'the same 24 h list for anyone'], ['user', 'MH still decide', '07–13 is a must, the rest optional'], ['layers', 'Next', 'check the WIP each round, then shorten\nthe 24 h window, step by step (plan)']];
      const pw = (ui.W - 2 * M - 2 * 28) / 3;
      pts.forEach(([ic, title, sub], i) => {
        const [kp, dp] = rise(t, [t3 + 0.2, t3 + 1.4, t4 + 0.2][i], 0.5), x = M + i * (pw + 28), y = 766 + dp;
        ui.rect(x, y, pw, 160, { fill: C.panel, r: 20, alpha: a * kp });
        ui.rect(x + 28, y + 44, 72, 72, { fill: C.paper, r: 18, alpha: a * kp });
        ui.icon(ic, x + 64, y + 80, 38, { color: C.blue, alpha: a * kp, lw: 1.9 });
        ui.text('s11.p' + i, title, x + 124, y + 30, { size: 30, weight: 600, color: C.navy, alpha: a * kp });
        ui.text('s11.p' + i + 's', sub, x + 124, y + 74, { size: 21, color: C.mute, alpha: a * kp, lh: 1.3 });
      });
    }
    // closing card (deck slides 1 and 37)
    const ac = fade(t, tEnd, 9999, 0.5);
    if (ac > 0) {
      ui.bg(ac, C.blue);
      c.save(); c.globalAlpha = ac * 0.5; c.fillStyle = '#005BA6'; c.beginPath(); c.moveTo(ui.W * 0.52, 0); c.lineTo(ui.W, 0); c.lineTo(ui.W, ui.H); c.lineTo(ui.W * 0.78, ui.H); c.closePath(); c.fill(); c.restore();
      const [k1, d1] = rise(t, tEnd + 0.15, 0.55);
      ui.text('end.h', 'One button, a 24 h list.', M, 250 + d1, { size: 104, weight: 600, color: C.paper, alpha: ac * k1 });
      ui.text('end.h2', 'MH still decide.', M, 376 + d1, { size: 104, weight: 600, color: '#BFDDF5', alpha: ac * k1 });
      const [k2, d2] = rise(t, tEnd + 0.2, 0.5);
      ui.rect(M, 548 + d2, 96, 5, { fill: C.paper, alpha: ac * k2 * 0.8 });
      ui.text('end.n', 'Kittayod Watamathurot', M, 584 + d2, { size: 42, weight: 600, color: C.paper, alpha: ac * k2 });
      ui.text('end.a', 'Advisor: Poom Luangjarmekorn', M, 646 + d2, { size: 28, color: '#D6E9F8', alpha: ac * k2 });
      ui.text('end.d', 'IE Co-op Final Project 2026', M, 690 + d2, { size: 28, color: '#D6E9F8', alpha: ac * k2 });
      // credit lines: there to pause on, not timed for reading
      ui.text(null, 'Process Improvement of the Wafersort Material-Handling Operation\nthrough Time Study to Reduce Non-Value-Added Work (DMAIC)', M, 772 + d2, { size: 23, color: '#A9CDEB', alpha: ac * k2, lh: 1.4, log: false });
      ui.text(null, 'Chulalongkorn University · Analog Devices (Thailand)', M, 850 + d2, { size: 23, color: '#A9CDEB', alpha: ac * k2, log: false });
    }
  }

  return { s05, s06, s07, s09, s10, s11 };
}
