import { C, M, clamp, lerp, ss, eo, seg, lin, fade, rise } from '../../ui/kit.js';
export { C, M, clamp, lerp, ss, eo, seg, lin, fade, rise };

/**
 * Shared pieces of the English version: the page head (chapter, title, lead), stat cards, and
 * the seven-step lot flow from the owner's deck (slide 5).
 */
export const STEPS = [
  { id: 'decide', name: 'Decide', time: '90+ min', sub: 'a round, all lots', col: C.red },
  { id: 'withdraw', name: 'Withdraw', time: '4.7 min', sub: 'EDS + pick up', col: C.blue },
  { id: 'prepare', name: 'Prepare', time: '14.2 min', sub: 'check, setup sheet, ink map', col: C.blue },
  { id: 'ricmar', name: 'Ricmar', time: '6 min', sub: 'load in + take out', col: C.blue },
  { id: 'test', name: 'Test', time: 'Varies', sub: 'minutes to days, no MH work', col: '#8A929B' },
  { id: 'checkmap', name: 'Check Map', time: '2 × 14 min', sub: 'after each test step', col: C.navy },
  { id: 'return', name: 'QA, return', time: '', sub: 'back to the Die Bank', col: C.blue },
];

export function makeCommon(ctx) {
  const { ui, TL } = ctx;
  const S = (id) => TL.scenes[id], Ln = (id) => TL.lines[id];
  const k = { S, Ln };

  /** Page head. a = overall alpha of the scene; t0 = when it enters. Returns the y where content can start. */
  k.head = (t, t0, a, chapter, title, lead) => {
    const [k1, d1] = rise(t, t0, 0.5), [k2, d2] = rise(t, t0 + 0.12, 0.55), [k3, d3] = rise(t, t0 + 0.3, 0.55);
    ui.rect(M, 78 + d1, 12, 12, { fill: C.blue, r: 2, alpha: a * k1 });
    ui.label('head.ch', chapter, M + 24, 70 + d1, { alpha: a * k1, color: C.blue, size: 22 });
    ui.text('head.t', title, M, 112 + d2, { size: 62, weight: 600, color: C.navy, alpha: a * k2 });
    if (lead) {
      ui.rect(M, 206 + d3, 5, 40, { fill: C.blue, r: 2, alpha: a * k3 });
      ui.text('head.l', lead, M + 24, 207 + d3, { size: 30, color: C.text, alpha: a * k3 });
    }
    return 290;
  };

  /** Big number with a caption on a pale panel. */
  k.stat = (id, x, y, w, h, value, caption, a, o = {}) => {
    if (a <= 0.003) return;
    ui.rect(x, y, w, h, { fill: o.bg ?? C.panel, r: 18, alpha: a });
    ui.text(id + '.v', value, x + 32, y + 24, { size: o.size ?? 68, weight: 600, color: o.color ?? C.blue, alpha: a });
    ui.text(id + '.c', caption, x + 32, y + 24 + (o.size ?? 68) * 1.18, { size: o.csize ?? 24, color: C.text, alpha: a, lh: 1.3 });
  };

  /**
   * The lot flow as a row of chevrons. active = index now (-1 none), done = steps before it.
   * o: x, y, w, h, alpha, times (show the time under a step once it is reached), compact.
   */
  k.steps = (t, a, active, o = {}) => {
    if (a <= 0.003) return;
    const x = o.x ?? M, y = o.y ?? 872, w = o.w ?? ui.W - 2 * M, h = o.h ?? 64, n = STEPS.length, gap = 6;
    const cw = (w - gap * (n - 1)) / n;
    STEPS.forEach((s, i) => {
      const on = i === active, was = i < active;
      const fill = on ? s.col : was ? '#AFC6DC' : '#E3E8EE';
      const cx = x + i * (cw + gap), lift = on ? -6 : 0;
      ui.chev(cx, y + lift, cw, h, { fill, alpha: a, notch: i === 0 ? 0 : undefined });
      ui.text('step.' + s.id, s.name, cx + cw / 2 + (i === 0 ? -6 : 6), y + lift + 14, { size: 28, weight: 600, color: on ? C.paper : was ? C.navy : C.mute, align: 'center', alpha: a });
      if (o.times !== false) {
        const show = (o.reveal ?? active) >= i ? 1 : 0;
        const ta = a * show * (on ? 1 : 0.75);
        ui.text('step.' + s.id + '.t', s.time, cx + cw / 2, y + h + 14, { size: 30, weight: 600, color: on ? s.col : C.text, align: 'center', alpha: ta });
        ui.text('step.' + s.id + '.s', s.sub, cx + cw / 2, y + h + (s.time ? 54 : 16), { size: 20, color: C.mute, align: 'center', alpha: ta });
      }
    });
  };

  /** Label on a world point in the 3D scenes: white card, soft shadow, blue dot and a thin leader. */
  k.wtag = (id, str, p, a, o = {}) => {
    if (a <= 0.003) return;
    const [x, y] = ctx.proj(p[0], p[1], p[2]);
    const dx = o.dx ?? 0, dy = o.dy ?? -80, size = o.size ?? 26;
    ui.line([[x, y], [x + dx, y + dy]], { color: o.color ?? C.navy, lw: 2, alpha: a * 0.8 });
    ui.circle(x, y, 6, { fill: o.color ?? C.blue, alpha: a }); ui.circle(x, y, 11, { fill: null, stroke: o.color ?? C.blue, lw: 2, alpha: a * 0.5 });
    const w = Math.max(ui.w(str, size, 600), o.sub ? ui.w(o.sub, 21, 400) : 0) + 40, h = o.sub ? size * 1.3 + 21 * 1.35 + 22 : size * 1.3 + 22;
    const bx = x + dx - (o.anchor === 'left' ? 0 : o.anchor === 'right' ? w : w / 2), by = y + dy - h / 2;
    ui.rect(bx, by, w, h, { fill: C.paper, r: 12, shadow: 'm', alpha: a });
    ui.text(id, str, bx + 20, by + 11, { size, weight: 600, color: C.navy, alpha: a });
    if (o.sub) ui.text(id + '.sub', o.sub, bx + 20, by + 11 + size * 1.3, { size: 21, color: C.mute, alpha: a });
  };

  return k;
}
