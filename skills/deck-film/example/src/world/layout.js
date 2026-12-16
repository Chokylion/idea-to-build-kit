/**
 * Wafer Sort floor, placed from the owner's plan (video-brief/assets F09, F10, F11 and
 * layout-marks.json). The plan has no scale bar: positions are percent of the drawn floor
 * (x from the left edge, y from the top edge) turned into model units. The units only keep
 * things in proportion to a person; nothing here is a measured distance.
 *
 * Camera sits at +x/+z, so plan-top (-z) and plan-left (-x) are the two back walls.
 */
export const W = 40;
export const D = 51;
export const HX = W / 2;
export const HZ = D / 2;
export const px = (p) => -HX + (p / 100) * W;
export const pz = (p) => -HZ + (p / 100) * D;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
/** 0→1 between a and b (seconds), smooth. */
export const seg = (t, a, b) => ss((t - a) / (b - a));
export const lin = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

export const AISLE_Z = -12.35;           // aisle between the MH CSP desks and the Ricmar row (red line, horizontal leg)
export const ROUTE_X = px(8.5);          // red line, vertical leg along the left wall
export const DESK_Z = -10.5;             // desk centre line; people sit on the -z side, facing +z
export const SEAT_Z = -11.42;

export const L = {
  passBox: { x: -HX, z: pz(95.1), stand: [-18.7, pz(95.1)] },
  mhStd: { x: -18.6, z: pz(88) },
  // MH CSP: three tables (blue box). C receives lots at T1, A decides at T2, B checks maps at T3.
  desks: [
    { id: 'T1', x: 8.3, w: 1.5 },
    { id: 'T2', x: 9.9, w: 1.5 },
    { id: 'T3', x: 11.85, w: 1.6 },
  ],
  sCabinet: { x: 6.75, w: 1.3 },
  printer: { x: 10.87 },
  n2: [13.4, 14.9, 16.4],
  inkMap: { x: 18.3, z: -10.4 },
  ricmar: [
    { id: '#2', x: 14.05, z: -15.2 },
    { id: '#3', x: 18.2, z: -15.2 },
  ],
  bin: { x: 16.12, z: -15.9 },
  wireShelf: [{ x: 8.4, z: -14.9 }, { x: 10.65, z: -14.9 }],
  wipCarts: [{ x: 6.62, z: -15.0 }, { x: 6.62, z: -13.9 }],
  foupTable: { x: 5.2, z: -14.35, w: 1.1, d: 2.3 },
  inspection: [{ x: 1.4, z: -14.4 }, { x: 3.2, z: -14.4 }],
  // same row as the desks, to the left
  rowLeft: [
    { kind: 'cabinet', x: 5.0, w: 0.9 },
    { kind: 'wip', x: 4.05 }, { kind: 'wip', x: 3.15 },
    { kind: 'shelf', x: 1.6, w: 1.7 },
    { kind: 'table', x: -3.0, w: 3.2 },    // Engineer Table
    { kind: 'cabinet', x: -6.2, w: 1.4 },
    { kind: 'cabinet', x: -8.8, w: 1.5 },
  ],
  pillars: [[-10.8, -16.06], [2.6, -16.9], [16.0, -16.9], [-10.8, -2.65], [2.6, -2.65], [16.0, -2.65],
    [-10.8, 10.7], [2.6, 10.7], [16.0, 10.7], [-10.8, 24.1], [2.6, 24.1], [16.0, 24.1]],
  // tester + prober field (generic units; the plan does not say which are the CSP testers)
  cols: [-14.16, -10.13, -6.1, -2.07, 1.96, 5.99, 10.02, 14.05, 18.08],
  rows: [-5.6, -2.9, -0.2, 2.5, 5.2, 7.9, 10.6, 13.3, 16.0, 18.7],
  rowUnder: { z: -8.75, xs: [-12.3, -8.4, -4.6, 6.4, 8.0, 9.6, 11.2, 12.8, 14.4, 16.0, 17.6, 19.0] },
  topA: { z: -23.2, xs: [-7.5, -3.4, 0.4, 4.2, 8.0, 11.6, 15.0, 18.3] },
  topB: { z: -19.6, xs: [-11.5, -7.2, -2.4, 3.6, 7.2, 10.8, 17.6] },
  bottom: { z: 22.4, xs: [-0.5, 3.6, 7.4, 11.2, 15.0, 18.4] },
  smock: { x0: -HX, x1: -12.8, z0: -HZ, z1: -21.5 },
  office: { x0: -19.0, x1: -13.6, z0: -20.4, z1: -13.4 },
  wallTables: [-10.5, -7.6, -4.7, -1.8, 1.1, 4.0, 6.9, 9.8, 12.7, 15.6],
};

/** The tester the Operator serves in S02 and the one that waits in S07. */
export const TESTER_A = { x: L.cols[5], z: L.rows[0] };
export const TESTER_W = { x: L.cols[6], z: L.rows[0] };

/** Red line of the plan: pass box → up the left wall → along the top aisle → MH CSP. */
export const ROUTE = [
  [-18.7, pz(95.1)], [ROUTE_X, pz(95.1)], [ROUTE_X, AISLE_Z], [7.2, AISLE_Z],
];

export function pathLength(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return s;
}

/** Point and heading at distance s along a polyline; corners are rounded a little. */
export function along(pts, s) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
    const len = Math.hypot(dx, dz);
    if (s <= acc + len || i === pts.length - 1) {
      const k = len > 0 ? clamp((s - acc) / len, 0, 1) : 0;
      let h = Math.atan2(dx, dz);
      // ease the heading through the corner
      const R = 0.7;
      if (i < pts.length - 1 && acc + len - s < R) {
        const nx = pts[i + 1][0] - pts[i][0], nz = pts[i + 1][1] - pts[i][1];
        h = mixAngle(h, Math.atan2(nx, nz), 0.5 * (1 - (acc + len - s) / R));
      } else if (i > 1 && s - acc < R) {
        const qx = pts[i - 1][0] - pts[i - 2][0], qz = pts[i - 1][1] - pts[i - 2][1];
        h = mixAngle(Math.atan2(qx, qz), h, 0.5 + 0.5 * ((s - acc) / R));
      }
      return { x: pts[i - 1][0] + dx * k, z: pts[i - 1][1] + dz * k, h };
    }
    acc += len;
  }
  return { x: pts[0][0], z: pts[0][1], h: 0 };
}

export function mixAngle(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
