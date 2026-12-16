import { makeCommon } from './common.js';
import { sceneThree } from './three.js';
import { sceneTwo } from './two.js';
import { sceneRest } from './rest.js';
import { sceneDecide } from './decide.js';
import { sceneTrust } from './trust.js';
import { fade } from '../../ui/kit.js';

/**
 * English version. S01 and S03 are the 3D diorama with 2D overlays; every other scene is 2D
 * in the look of the owner's deck. A scene draws from 1.2 s before to 1.2 s after its slot so
 * hand-overs can cross-fade.
 */
export function buildScenes(ctx) {
  const k = makeCommon(ctx);
  const A = sceneThree(ctx, k), B = sceneTwo(ctx, k), R = sceneRest(ctx, k), D = sceneDecide(ctx, k), T2 = sceneTrust(ctx, k);
  const { TL, ui } = ctx, S = TL.scenes;
  const fns = { S01: A.s01, S02: B.s02, S03: A.s03, S04: B.s04, S05: D.s05, S05B: T2.s05b, S06: T2.s06, S07: R.s07, S08: T2.s08, S09: R.s09, S10: R.s10, S11: R.s11 };
  /** Does this frame need the 3D picture underneath? */
  const needs3d = (t) => t < S.S02.t0 + 0.7 || (t > S.S03.t0 - 0.5 && t < S.S04.t0 + 0.7);
  return {
    needs3d,
    /** S03: how far the 3D picture moves up (px), because its step bar sits higher than the frame's bottom edge. */
    viewShift: (t) => 20 * fade(t, S.S03.t0 + 0.25, S.S03.t1 + 0.6, 0.5, 0.5),
    draw(t, st) {
      if (!needs3d(t)) ui.bg(1);
      for (const id of TL.order) {
        const s = S[id];
        if (fns[id] && t >= s.t0 - 1.2 && t <= s.t1 + 1.2) fns[id](t, st);
      }
      if (ctx.q.get('dbg')) ui.text(null, `${TL.sceneAt(t)} ${t.toFixed(2)}`, 20, 14, { size: 18, color: '#999', log: false });
      // the subtitle goes on last, in its own strip at the bottom
      const sb = ctx.SUBS.find((x) => t >= x.t0 && t < x.t1);
      if (sb) ui.subtitle(sb.text, fade(t, sb.t0, sb.t1, 0.12, 0.12), ctx.subCheck.on); else ui.sub = null;
    },
    /** Sound cues for the mix (exported to events.json). */
    events() {
      const Ln = TL.lines, ch = ctx.choreo, T = ch.t, st = ch.step, ev = [];
      const add = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
      for (const id of TL.order) if (id !== 'S01') add(S[id].t0 + 0.1, 'whoosh');
      add(0.4, 'whoosh'); add(6.9, 'whoosh'); add(Ln.s01_2.t0 - 0.1, 'pop'); add(Ln.s01_3.t0 + 0.4, 'pop'); add(Ln.s01_4.t0 + 0.9, 'ding');
      add(Ln.s02_1.t0 - 0.2, 'pop'); for (let i = 0; i < 6; i++) add(Ln.s02_3.t0 - 0.05 + i * 0.22, 'tick');
      for (let i = 0; i < 3; i++) add(Ln.s02_4.t0 - 0.1 + i * 0.5 + (i ? 0.6 : 0), 'pop');
      for (let i = 0; i < 7; i++) add(st[i] + 0.15, 'pop');
      add(T.tOut, 'cart', { dur: +(T.tLoad - T.tOut).toFixed(2) });
      add(T.tLoad - 1.3, 'door'); for (let i = 0; i < 4; i++) add(T.tLoad + 0.5 + i * 0.28, 'thump');
      add(T.tBack, 'cart', { dur: +(T.tArr - T.tBack).toFixed(2) });
      add(T.tRicIn, 'thump'); add(T.tRicOut, 'thump'); add(T.tOp + 0.35, 'thump'); add(T.tOp + 4.25, 'thump');
      add(T.tRet + 0.8, 'cart', { dur: 3.2 }); add(Ln.s03_7.t0 + 2.7, 'ding');
      for (let i = 0; i < 8; i++) add(Ln.s04_1.t0 + 1.2 + i * 0.16, 'tick');
      add(Ln.s04_2.t0 + 0.2, 'pop'); add(Ln.s04_3.t0 + 0.2, 'pop'); add(Ln.s04_4.t0 - 0.1, 'ding');
      add(Ln.s05_2.t0 + 1.9, 'click'); add(Ln.s05_3.t0 + 0.9, 'click'); add(Ln.s05_3.t0 + 1.9, 'click'); add(Ln.s05_3.t0 + 2.6, 'click');
      add(Ln.s05_4.t0 - 0.1, 'paper'); add(Ln.s05_4.t0 + 1.6, 'click'); add(Ln.s05_4.t0 + 2.6, 'pop');
      add(Ln.s05_5.t0 - 0.1, 'paper'); add(Ln.s05_5.t0 + 2.0, 'tick'); add(Ln.s05_5.t0 + 4.8, 'tick'); add(Ln.s05_5.t0 + 6.4, 'pop');
      add(Ln.s05_6.t0 + 0.2, 'pop'); add(Ln.s05_6.t0 + 2.4, 'click');
      add(Ln.s05_7.t0 - 0.5, 'whir', { dur: 2.6 }); add(Ln.s05_7.t0 + 2.1, 'ding');
      add(Ln.s05b_1.t0 + 1.7, 'pop'); add(Ln.s05b_1.t0 + 1.95, 'pop'); add(Ln.s05b_2.t0 - 0.2, 'paper'); add(Ln.s05b_2.t0 + 2.6, 'pop'); add(Ln.s05b_3.t0 - 0.2, 'paper'); add(Ln.s05b_3.t0 + 3.6, 'pop'); add(Ln.s05b_4.t0 - 0.1, 'ding');
      for (let i = 0; i < 4; i++) add(Ln.s06_1.t0 + 0.25 + i * 0.2, 'tick'); add(Ln.s06_1.t0 + 2.5, 'pop'); add(Ln.s06_1.t0 + 3.2, 'paper'); add(Ln.s06_1.t0 + 4.5, 'click'); add(Ln.s06_1.t0 + 5.0, 'click'); add(Ln.s06_2.t0 - 0.1, 'paper');
      add(Ln.s06_3.t0 - 0.2, 'pop'); add(Ln.s06_3.t0 + 0.5, 'whir', { dur: 3.0 }); add(Ln.s06_4.t0 + 0.4, 'ding'); add(Ln.s06_4.t0 + 0.9, 'pop'); add(Ln.s06_4.t0 + 1.4, 'pop'); add(Ln.s06_4.t0 + 2.0, 'ding');
      add(Ln.s09_1.t0 + 0.4, 'pop'); add(Ln.s09_1.t0 + 2.6, 'pop'); add(Ln.s09_1.t0 + 4.4, 'pop');
      add(Ln.s09_2.t0 + 1.0, 'click'); add(Ln.s09_2.t0 + 1.5, 'whir', { dur: 1.2 }); for (let j = 0; j < 4; j++) add(Ln.s09_2.t0 + 2.9 + j * 0.35, 'pop');
      add(Ln.s09_3.t0 + 0.3, 'ding'); add(Ln.s09_3.t0 + 3.4, 'pop'); add(Ln.s09_3b.t0 + 0.3, 'pop'); add(Ln.s09_4.t0 - 0.2, 'whoosh'); for (let j = 0; j < 3; j++) add(Ln.s09_4.t0 + 2.2 + j * 1.0, 'tick');
      add(Ln.s10_1.t0 + 3.4, 'ding'); add(Ln.s10_2.t0 - 0.2, 'paper'); add(Ln.s10_3.t0 + 0.4, 'tick'); add(Ln.s10_3.t0 + 2.9, 'ding'); add(Ln.s10_4.t0 + 0.2, 'tick'); add(Ln.s10_4.t0 + 2.3, 'tick'); add(Ln.s10_4.t0 + 3.2, 'tick'); add(Ln.s10_5.t0 + 0.2, 'pop');
      add(Ln.s11_1.t0 + 0.2, 'pop'); for (let i = 0; i < 4; i++) add(Ln.s11_2.t0 + 0.2 + i * 0.8, 'tick'); add(Ln.s11_2.t0 + 4.2, 'pop');
      add(Ln.s11_3.t0 + 0.2, 'pop'); add(Ln.s11_3.t0 + 1.4, 'pop'); add(Ln.s11_4.t0 + 0.2, 'pop'); add(Ln.s11_4.t0 + 2.0, 'pop'); add(Ln.s11_4.t1 + 0.7, 'whoosh');
      return ev.sort((a, b) => a.t - b.t);
    },
  };
}
