import { L, TESTER_A, ss } from './world/layout.js';

/**
 * Camera for the 3D parts of the English version (S01 and S03). One low-angle lens that pans and
 * zooms; a key is { c: target, d: distance }; `c` may follow an actor. Targets sit below the
 * subject so the picture stays clear of the step bar at the bottom of the frame.
 */
export const AZ = 45, EL = 38, FOV = 20.5;

export function buildCam(TL, ch) {
  const S = (id) => TL.scenes[id], Ln = (id) => TL.lines[id];
  const K = [];
  const key = (t, k, hold = 0) => { K.push({ t, ...k }); if (hold > 0) K.push({ t: t + hold, ...k }); };
  const follow = (id, dy = -0.9, dx = 0.3) => (st) => (st && st[id] ? [st[id].x + dx, dy, st[id].z + 0.2] : [9.9, dy, -11]);
  const FULL = { c: [1.2, 0, 2.2], d: 141 };

  // S01: the floor from far → the whole floor → the MH zone, in colour against the pale floor
  const s1 = S('S01');
  key(s1.t0 + 6.4, { c: [1.2, 0, 2.2], d: 215 });
  key(Ln('s01_2').t0 + 0.6, FULL, 1.0);
  key(Ln('s01_3').t0 + 0.2, { c: [10.6, -1.6, -11.6], d: 46 }, 99);

  // S03: one lot through MH
  const s3 = S('S03'), st = ch.step, T = ch.t;
  K.length -= 1;
  key(s3.t0 - 0.2, { c: [10.6, -1.2, -11.6], d: 40 });
  key(s3.t0 + 1.0, { c: [9.9, 0.7, -11.2], d: 14.5 }, st[1] - s3.t0 - 1.3);                 // Decide: MH A at the desk
  key(T.tOut + 0.5, { c: follow('C', -0.3), d: 30 }, T.tLoad - T.tOut - 1.1);                  // Withdraw: MH C pushes the cart out along the route
  key(T.tLoad + 0.3, { c: [-17.2, 0.5, 22.9], d: 20 }, T.tBack - T.tLoad - 0.5);               // … loads at the pass box
  key(T.tBack + 0.7, { c: follow('C', -0.3), d: 34 }, T.tArr - T.tBack - 1.3);                 // … and comes back
  key(T.tArr + 0.7, { c: [8.9, 0.7, -11.3], d: 15 }, T.tInk - T.tArr - 1.0);                  // Prepare: at the desk
  key(T.tInk + 0.9, { c: [L.inkMap.x - 0.4, 0.5, -11.3], d: 17 }, 2.5);                       // … the ink map generator
  key(T.tInk + 4.1, { c: [8.9, 0.7, -11.3], d: 15 });
  key(T.tRic + 1.0, { c: [L.ricmar[0].x - 0.1, 0.9, -14.2], d: 18 }, 2.9);                    // Ricmar
  key(T.tRic + 5.0, { c: follow('C', 0.4), d: 18 }, 1.2);
  key(T.tOp + 0.5, { c: follow('OP', 0.3), d: 21 }, 3.2);                                     // Test: operator to the tester
  key(T.tOp + 4.6, { c: [TESTER_A.x - 0.4, 0.8, TESTER_A.z + 0.4], d: 15 }, st[5] - T.tOp - 4.9);
  key(st[5] + 0.7, { c: [L.desks[2].x - 0.2, 0.7, -11.1], d: 13.5 }, st[6] - st[5] - 1.2);    // Check Map: MH B
  key(st[6] + 0.9, { c: follow('C', -0.2), d: 26 }, 1.6);                                      // QA, return
  key(Ln('s03_7').t0 + 4.0, { c: [1.2, -4, 2.2], d: 150 }, 99);

  return function camAt(t, state) {
    let i = 0;
    for (let j = 0; j < K.length; j++) if (t >= K[j].t) i = j;
    const a = K[i], b = K[Math.min(K.length - 1, i + 1)];
    const k = b.t > a.t ? ss((t - a.t) / (b.t - a.t)) : 0;
    const ca = typeof a.c === 'function' ? a.c(state) : a.c, cb = typeof b.c === 'function' ? b.c(state) : b.c;
    const m = (x, y) => x + (y - x) * k;
    return { c: [m(ca[0], cb[0]), m(ca[1], cb[1]), m(ca[2], cb[2])], d: Math.exp(m(Math.log(a.d), Math.log(b.d))), el: EL, az: AZ };
  };
}

/** Outside view of the plant for the first seconds of S01. */
export function extCam(u) {
  // a slow aerial approach to the new facility's front, with a slight swing round toward the entrance
  const k = ss(u / 7.4);
  return { c: [-5 + 3 * k, 3 + 1.2 * k, 3 + 5 * k], d: 235 * Math.pow(96 / 235, k), el: 25 - 8 * k, az: 70 - 12 * k };   // low, from the front-left, like ADI's own press picture
}
