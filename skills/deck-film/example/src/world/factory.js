import * as THREE from 'three';
import { mergeStatic } from '../engine/merge.js';

/**
 * The Analog Devices (Thailand) campus as a table-top model, for the opening seconds.
 * Built from public photos: ADI's press image of the new facility (opened 19 March 2026): a large
 * flat-roofed box whose long front is wrapped in sweeping white bands over dark glass, with a glass
 * tower at each front corner, a landscaped forecourt, a looping drive and a white fence on the
 * street; and the older plant beside it (white box, low hipped metal roof, cooling towers in front).
 * Proportions are by eye from those photos. Nothing here says where Wafer Sort is in the building.
 * Camera looks from +x / +z, so the +z and +x faces are the ones in view.
 */
const C = {
  white: '#F6F8FA', white2: '#E8ECF0', panel: '#DCE2E8', roof: '#C3CAD1', roofD: '#A9B3BC', steel: '#B5BFC9', dark: '#2C3640',
  glass: '#213A52', glassL: '#35597A', frame: '#9AADBF', asph: '#5E6872', asphL: '#6F7983', walk: '#D8DDE2', curb: '#C2C9D0', plot: '#ECEFF2',
  lawn: '#A9D08E', lawn2: '#95C57C', shrub: '#6FAE6B', tree: '#5C9C60', tree2: '#7AB67A', trunk: '#8B7156', blue: '#0067B9', navy: '#00325C',
  solar: '#1D3E6A', tank: '#EFF3F6', yellow: '#F1C232', red: '#D4483B', soil: '#C9B79C',
};
const cache = new Map();
function M(hex, o = {}) {
  const key = `${hex}|${o.rough ?? 0.9}|${o.metal ?? 0}|${o.emis ?? ''}`;
  if (!cache.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: o.rough ?? 0.9, metalness: o.metal ?? 0 });
    if (o.emis) { m.emissive = new THREE.Color(o.emis); m.emissiveIntensity = o.ei ?? 0.35; }   // an emissive material keeps its own gloss through the merge
    cache.set(key, m);
  }
  return cache.get(key);
}
const GLASS = () => M(C.glass, { rough: 0.16, metal: 0.45, emis: '#0A1826', ei: 0.9 });
const GLASS_L = () => M(C.glassL, { rough: 0.2, metal: 0.4, emis: '#102B45', ei: 0.9 });

function box(g, w, h, d, m, x, y0, z, o = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? M(m) : m);
  mesh.position.set(x, y0 + h / 2, z); if (o.ry) mesh.rotation.y = o.ry; if (o.rx) mesh.rotation.x = o.rx; if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function cyl(g, r, h, m, x, y0, z, o = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(o.rTop ?? r, r, h, o.seg ?? 18), typeof m === 'string' ? M(m) : m);
  mesh.position.set(x, y0 + h / 2, z); if (o.rx) mesh.rotation.x = o.rx; if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function ball(g, r, m, x, y, z, sy = 1) {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), typeof m === 'string' ? M(m) : m);
  mesh.position.set(x, y, z); mesh.scale.y = sy; mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
/** A band on a facade whose top and bottom edges are curves: pts = [[x, yTop, yBottom], …]; it stands `depth` proud of z. */
function ribbon(g, pts, depth, z, m, o = {}) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  s.splineThru(pts.slice(1).map((p) => new THREE.Vector2(p[0], p[1])));
  const back = [...pts].reverse();
  s.lineTo(back[0][0], back[0][2]);
  s.splineThru(back.slice(1).map((p) => new THREE.Vector2(p[0], p[2])));
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 });
  const mesh = new THREE.Mesh(geo, typeof m === 'string' ? M(m) : m);
  mesh.position.z = z; if (o.ry) { mesh.rotation.y = o.ry; mesh.position.set(o.px ?? 0, 0, o.pz ?? z); }
  mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
/** Low hipped roof over a rectangle. */
function hipRoof(g, x0, x1, z0, z1, y, rise, m) {
  const zc = (z0 + z1) / 2, r = (z1 - z0) / 2, a = x0 + r * 0.9, b = x1 - r * 0.9, Y = y + rise;
  const P = [[x0, y, z1], [x1, y, z1], [b, Y, zc], [a, Y, zc], [x1, y, z0], [x0, y, z0]];
  const tri = (i, j, k) => [...P[i], ...P[j], ...P[k]];
  const pos = [...tri(0, 1, 2), ...tri(0, 2, 3), ...tri(4, 5, 3), ...tri(4, 3, 2), ...tri(1, 4, 2), ...tri(5, 0, 3)];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, typeof m === 'string' ? M(m) : m); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
/** Canvas-texture panel (signs, the lobby glass). */
function panel(g, w, h, draw, x, y, z, ry = 0, o = {}) {
  const S = o.px ?? 256, c = document.createElement('canvas'); c.width = Math.round(S * w / h); c.height = S;
  draw(c.getContext('2d'), c.width, c.height);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = o.lit ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.3 }) : new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.dynamic = true; g.add(mesh); return mesh;
}
/** ADI mark (triangle in a square) and wordmark, drawn simply for the building's own signs. */
function drawLogo(c, w, h, o = {}) {
  if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, w, h); }
  const s = h * 0.72, x = h * 0.14, y = h * 0.14, fg = o.fg ?? '#1B2733', hole = o.hole ?? '#FFFFFF';
  c.fillStyle = fg; c.fillRect(x, y, s, s);
  c.fillStyle = hole; c.beginPath(); c.moveTo(x + s * 0.2, y + s * 0.16); c.lineTo(x + s * 0.84, y + s * 0.5); c.lineTo(x + s * 0.2, y + s * 0.84); c.closePath(); c.fill();
  if (o.mark) return;
  c.fillStyle = fg; c.font = `800 ${h * 0.4}px Barlow, Arial, sans-serif`; c.textBaseline = 'middle';
  c.fillText('ANALOG', x + s + h * 0.14, h * 0.31); c.fillText('DEVICES', x + s + h * 0.14, h * 0.71);
}
function tree(g, x, z, s = 1, k = 0) {
  cyl(g, 0.12 * s, 1.5 * s, C.trunk, x, 0, z, { seg: 6, rTop: 0.08 * s });
  const m1 = k % 2 ? C.tree2 : C.tree, m2 = k % 2 ? C.tree : C.tree2;
  ball(g, 0.95 * s, m1, x, 2.0 * s, z, 0.85); ball(g, 0.7 * s, m2, x + 0.45 * s, 2.5 * s, z - 0.2 * s, 0.85); ball(g, 0.62 * s, m1, x - 0.4 * s, 2.55 * s, z + 0.3 * s, 0.9);
}
function palm(g, x, z, h = 3.6) {
  cyl(g, 0.13, h, C.trunk, x, 0, z, { seg: 6, rTop: 0.09 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 1.9), M(i % 2 ? C.tree : C.tree2));
    f.position.set(x + Math.sin(a) * 0.82, h - 0.12, z + Math.cos(a) * 0.82); f.rotation.set(0.42, a, 0, 'YXZ'); f.castShadow = true; g.add(f);
  }
}
function car(g, x, z, ry, col, o = {}) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  const L = o.len ?? 1.9, Wd = o.wid ?? 0.9, Hh = o.h ?? 0.42;
  box(c, Wd, Hh, L, col, 0, 0.16, 0); box(c, Wd * 0.86, Hh * 0.75, L * (o.cab ?? 0.5), C.dark, 0, 0.16 + Hh, o.cz ?? -L * 0.06);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(c, 0.17, 0.12, C.dark, sx * Wd * 0.47, 0.17 - 0.06, sz * L * 0.3, { rz: Math.PI / 2, seg: 10, cast: false });
  return c;
}
function lamp(g, x, z, ry = 0) {
  cyl(g, 0.05, 2.6, C.steel, x, 0, z, { seg: 6 });
  box(g, 0.06, 0.06, 0.7, C.steel, x + Math.sin(ry) * 0.3, 2.56, z + Math.cos(ry) * 0.3, { ry, cast: false });
  box(g, 0.2, 0.06, 0.36, C.white, x + Math.sin(ry) * 0.6, 2.5, z + Math.cos(ry) * 0.6, { ry, cast: false });
}
function person(g, x, z, col) { cyl(g, 0.11, 0.5, col, x, 0, z, { seg: 8, rTop: 0.09 }); ball(g, 0.1, '#E2B590', x, 0.62, z); }

export function buildFactory(scene) {
  const g = new THREE.Group();
  const rnd = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const carCols = ['#F2F4F6', '#3A434C', '#C9483C', '#2F6FB5', '#AEB7C0', '#22292F', '#D9DEE3', '#8696A6'];

  // ------------------------------------------------------------------ ground: plot, streets, walks
  box(g, 124, 0.8, 66, C.curb, -3, -0.82, -1, { cast: false });
  box(g, 123.4, 0.04, 65.4, C.plot, -3, -0.02, -1, { cast: false });
  box(g, 123.4, 0.05, 8.4, C.asph, -3, 0.0, 26.6, { cast: false });                        // the street in front
  box(g, 8.4, 0.05, 57, C.asph, 54.5, 0.0, -5.3, { cast: false });                          // side street
  for (let i = -15; i <= 14; i++) box(g, 1.7, 0.012, 0.14, C.white, i * 4 - 3, 0.052, 26.6, { cast: false });
  for (let i = -7; i <= 4; i++) box(g, 0.14, 0.012, 1.7, C.white, 54.5, 0.052, i * 4.2, { cast: false });
  box(g, 123.4, 0.1, 1.5, C.walk, -3, 0.0, 21.5, { cast: false });                          // pavement along the fence
  for (let i = 0; i < 7; i++) box(g, 0.5, 0.014, 3.6, i % 2 ? C.white : C.red, 26.2 + i * 0.52, 0.054, 26.6, { cast: false });   // red-and-white crossing at the gate

  // ------------------------------------------------------------------ the new facility
  const NB = new THREE.Group(); g.add(NB);
  const X0 = -22, X1 = 22, Z0 = -15, Z1 = 10, H = 8.2, FZ = Z1;
  box(NB, X1 - X0, H, Z1 - Z0, C.white, 0, 0, (Z0 + Z1) / 2);
  // roof: parapet, grey field with seams, plant
  box(NB, X1 - X0 + 0.5, 0.55, 0.45, C.white2, 0, H, Z1 - 0.1); box(NB, X1 - X0 + 0.5, 0.55, 0.45, C.white2, 0, H, Z0 + 0.1);
  box(NB, 0.45, 0.55, Z1 - Z0, C.white2, X0 + 0.1, H, (Z0 + Z1) / 2); box(NB, 0.45, 0.55, Z1 - Z0, C.white2, X1 - 0.1, H, (Z0 + Z1) / 2);
  box(NB, X1 - X0 - 0.6, 0.06, Z1 - Z0 - 0.6, C.roof, 0, H, (Z0 + Z1) / 2, { cast: false });
  for (let x = X0 + 4; x < X1; x += 4) box(NB, 0.05, 0.02, Z1 - Z0 - 1, C.roofD, x, H + 0.06, (Z0 + Z1) / 2, { cast: false });
  for (let i = 0; i < 9; i++) {                                                               // air handlers in two rows
    const x = X0 + 5 + i * 4.3, z = i % 2 ? -3.5 : -7.5;
    box(NB, 2.3, 0.95, 1.5, C.steel, x, H + 0.06, z); cyl(NB, 0.42, 0.14, C.dark, x - 0.5, H + 1.01, z, { seg: 14, cast: false }); cyl(NB, 0.42, 0.14, C.dark, x + 0.5, H + 1.01, z, { seg: 14, cast: false });
    box(NB, 0.4, 0.3, 3.0, C.roofD, x, H + 0.06, z + 2.2, { cast: false });
  }
  box(NB, 18, 1.5, 0.12, C.steel, -9, H + 0.06, Z0 + 3.6); box(NB, 0.12, 1.5, 4.6, C.steel, -18, H + 0.06, Z0 + 1.3); box(NB, 0.12, 1.5, 4.6, C.steel, 0, H + 0.06, Z0 + 1.3);   // plant screen
  for (let i = 0; i < 4; i++) { box(NB, 2.6, 1.2, 2.2, C.white2, -15.5 + i * 4.3, H + 0.06, Z0 + 1.9); cyl(NB, 0.85, 0.2, C.dark, -15.5 + i * 4.3, H + 1.26, Z0 + 1.9, { seg: 16, cast: false }); }
  for (let i = 0; i < 5; i++) cyl(NB, 0.22, 2.2, C.steel, 8 + i * 1.3, H + 0.06, Z0 + 2.2, { seg: 10 });
  box(NB, 3, 1.5, 2.4, C.white, 14, H + 0.06, 4.5); box(NB, 3, 1.5, 2.4, C.white, -14.5, H + 0.06, 3.5);     // stair heads
  for (let i = 0; i < 6; i++) box(NB, 1.3, 0.16, 1.3, GLASS_L(), -4 + i * 3.2, H + 0.06, 4.6, { cast: false });   // roof lights

  // front: glass strips, then the white bands that sweep over them
  box(NB, 40.5, 1.5, 0.12, GLASS(), 0.6, 4.95, FZ + 0.04, { cast: false });
  box(NB, 40.5, 1.45, 0.12, GLASS(), 0.6, 2.35, FZ + 0.04, { cast: false });
  box(NB, 26, 1.5, 0.12, GLASS(), 6.5, 0.55, FZ + 0.04, { cast: false });
  for (let x = -19.4; x <= 20.6; x += 1.0) { box(NB, 0.05, 1.5, 0.05, C.frame, x, 4.95, FZ + 0.11, { cast: false }); box(NB, 0.05, 1.45, 0.05, C.frame, x, 2.35, FZ + 0.11, { cast: false }); }
  for (let x = -6; x <= 19.4; x += 1.3) box(NB, 0.05, 1.5, 0.05, C.frame, x, 0.55, FZ + 0.11, { cast: false });
  const W = M(C.white), W2 = M('#FBFCFD');
  ribbon(NB, [[-22, 7.2, 6.55], [-15, 7.7, 6.75], [-7, 8.1, 6.7], [4, 8.2, 6.52], [22, 8.2, 6.5]], 0.9, FZ, W2);
  ribbon(NB, [[-22, 6.2, 5.0], [-16, 6.55, 5.05], [-10, 6.0, 4.4], [-3, 5.0, 3.95], [8, 4.74, 3.86], [22, 4.72, 3.84]], 1.25, FZ, W);
  ribbon(NB, [[-22, 3.9, 2.9], [-16, 3.4, 2.3], [-9, 2.62, 1.7], [0, 2.3, 1.46], [22, 2.26, 1.42]], 1.05, FZ, W2);
  ribbon(NB, [[-22, 4.5, 4.05], [-15, 5.0, 4.5], [-8, 6.3, 5.75], [-1.5, 6.75, 6.4]], 0.7, FZ, W);
  panel(NB, 1.7, 1.7, (c, w, h) => drawLogo(c, w, h, { mark: true, bg: '#FFFFFF', fg: C.blue }), -9.6, 5.3, FZ + 1.3);

  // the two glass towers at the front corners
  const tower = (cx, cz, w, d, h) => {
    box(NB, w, h, d, GLASS(), cx, 0, cz);
    box(NB, w + 0.3, 0.3, d + 0.3, C.white, cx, h, cz); box(NB, w + 0.2, 0.25, d + 0.2, C.white2, cx, 0, cz);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(NB, 0.22, h, 0.22, C.white, cx + sx * w / 2, 0, cz + sz * d / 2);
    for (let y = 2.05; y < h; y += 2.05) { box(NB, w + 0.06, 0.1, d + 0.06, C.frame, cx, y, cz, { cast: false }); box(NB, w + 0.04, 0.03, d + 0.04, C.frame, cx, y - 1.0, cz, { cast: false }); }
    for (let x = -w / 2 + 0.7; x < w / 2; x += 0.7) box(NB, 0.04, h, 0.04, C.frame, cx + x, 0, cz + d / 2 + 0.02, { cast: false });
    for (let z = -d / 2 + 0.7; z < d / 2; z += 0.7) box(NB, 0.04, h, 0.04, C.frame, cx + w / 2 + 0.02, 0, cz + z, { cast: false });
  };
  tower(-23.3, 8.4, 4.4, 5.8, 9.5); tower(23.2, 8.3, 5.0, 6.6, 9.9);
  // lobby: a glass bay with the wordmark over a white door frame, and a thin canopy
  box(NB, 7.4, 4.3, 1.7, GLASS_L(), -9, 0, FZ + 0.85);
  for (let x = -12.7; x <= -5.3; x += 0.925) box(NB, 0.05, 4.3, 0.05, C.frame, x, 0, FZ + 1.72, { cast: false });
  for (const y of [1.45, 2.9]) box(NB, 7.4, 0.05, 0.05, C.frame, -9, y, FZ + 1.72, { cast: false });
  box(NB, 7.9, 0.2, 2.2, C.white, -9, 4.3, FZ + 1.0); box(NB, 3.0, 0.14, 1.7, C.white, -9, 1.62, FZ + 2.5); box(NB, 2.6, 1.6, 0.12, C.white, -9, 0, FZ + 1.78);
  box(NB, 2.0, 1.35, 0.14, GLASS(), -9, 0.05, FZ + 1.8, { cast: false });
  panel(NB, 5.4, 1.35, (c, w, h) => drawLogo(c, w, h, { fg: '#FFFFFF', hole: '#35597A' }), -9, 3.35, FZ + 1.76, 0, { alpha: true, px: 384 });
  // right side: bands wrap round, an open stair behind slats, service doors
  box(NB, 0.12, 1.15, 14, GLASS(), X1 + 0.04, 5.05, -4.5, { cast: false }); box(NB, 0.12, 1.1, 14, GLASS(), X1 + 0.04, 2.5, -4.5, { cast: false });
  for (const [y, hh] of [[6.35, 1.85], [3.74, 1.04], [1.36, 1.0]]) box(NB, 0.6, hh, 17.5, W, X1 + 0.3, y, -4.9);
  for (let y = 0.3; y < 8.0; y += 0.26) box(NB, 0.08, 0.1, 3.6, C.steel, X1 + 0.75, y, 3.0, { cast: false });
  box(NB, 0.5, 8.0, 0.14, C.white2, X1 + 0.55, 0, 1.15); box(NB, 0.5, 8.0, 0.14, C.white2, X1 + 0.55, 0, 4.85);
  for (let i = 0; i < 3; i++) box(NB, 0.14, 1.25, 2.3, C.steel, X1 + 0.06, 0.02, -12.4 + i * 3.1, { cast: false });
  box(NB, 2.6, 0.16, 10, C.white2, X1 + 1.3, 1.5, -9.3);

  // ------------------------------------------------------------------ forecourt: lawn, looping drive, island, trees, lights
  box(g, 49, 0.08, 2.0, C.lawn, 0, 0.0, 11.5, { cast: false });
  box(g, 54, 0.05, 5.6, C.asphL, 2, 0.0, 15.4, { cast: false });
  cyl(g, 2.8, 0.05, C.asphL, -25, 0.0, 15.4, { seg: 28, cast: false });
  box(g, 30, 0.14, 1.3, C.lawn2, -2, 0.0, 15.4, { cast: false }); cyl(g, 0.65, 0.14, C.lawn2, -17, 0.0, 15.4, { seg: 16, cast: false }); cyl(g, 0.65, 0.14, C.lawn2, 13, 0.0, 15.4, { seg: 16, cast: false });
  for (let i = 0; i < 14; i++) ball(g, 0.42 + (i % 3) * 0.06, i % 2 ? C.shrub : C.tree2, -15.5 + i * 2.1, 0.36, 15.4, 0.7);
  for (let i = 0; i < 9; i++) tree(g, -19.5 + i * 4.9 + (i > 2 ? 2.5 : 0), 11.6, 0.82 + (i % 3) * 0.08, i);
  for (let i = 0; i < 22; i++) ball(g, 0.34, i % 3 ? C.shrub : C.tree, -20.6 + i * 1.95, 0.3, 10.75, 0.65);
  for (let i = 0; i < 10; i++) lamp(g, -22 + i * 5.2, 18.35, Math.PI);
  box(g, 7.4, 0.06, 2.6, C.walk, -9, 0.0, 12.0, { cast: false });                              // paved apron at the door
  for (let i = 0; i < 6; i++) person(g, -10.6 + i * 0.62 + (i % 2) * 0.2, 12.5 + (i % 3) * 0.35, [C.blue, C.white2, C.dark, '#A9CDEA'][i % 4]);
  box(g, 54, 0.1, 1.6, C.walk, 2, 0.0, 19.3, { cast: false });
  // fence, gate, guard house, sign, flags
  for (let x = -62; x <= 23; x += 1.55) box(g, 0.1, 0.95, 0.1, C.white, x, 0.05, 20.5);
  box(g, 85, 0.1, 0.08, C.white, -19.5, 0.86, 20.5, { cast: false }); box(g, 85, 0.1, 0.08, C.white, -19.5, 0.45, 20.5, { cast: false });
  for (let x = 32; x <= 49; x += 1.55) box(g, 0.1, 0.95, 0.1, C.white, x, 0.05, 20.5);
  box(g, 17, 0.1, 0.08, C.white, 40.5, 0.86, 20.5, { cast: false });
  box(g, 7.6, 0.05, 6.6, C.asphL, 27.6, 0.0, 19.6, { cast: false });
  box(g, 2.4, 1.9, 2.0, C.white, 31.2, 0, 18.6); box(g, 3.0, 0.16, 2.6, C.navy, 31.2, 1.9, 18.6); box(g, 0.1, 0.9, 1.3, GLASS(), 29.98, 0.75, 18.6, { cast: false });
  box(g, 0.12, 0.12, 3.6, C.red, 28.2, 0.9, 20.5, { cast: false }); box(g, 0.16, 1.0, 0.16, C.white, 29.9, 0, 20.5);
  box(g, 5.4, 1.25, 0.5, C.white, 20.6, 0, 20.3); box(g, 5.8, 0.14, 0.7, C.white2, 20.6, 0, 20.3);
  panel(g, 4.4, 0.95, (c, w, h) => drawLogo(c, w, h, { fg: '#1B2733', bg: '#F6F8FA' }), 20.6, 0.66, 20.57);
  [[C.red, C.white, C.navy], [C.blue, C.blue, C.blue], [C.white, C.blue, C.white]].forEach((cols, i) => {
    const x = 15.2 - i * 1.25; cyl(g, 0.045, 5.0, C.steel, x, 0, 19.2, { seg: 6 });
    cols.forEach((col, j) => box(g, 1.0, 0.2, 0.03, col, x + 0.55, 4.25 + j * 0.2, 19.2, { cast: false }));
  });

  // ------------------------------------------------------------------ right: service drive and solar car park
  box(g, 5.2, 0.05, 37, C.asphL, 27.4, 0.0, -2.6, { cast: false });
  box(g, 17, 0.05, 34, C.asph, 39.5, 0.0, -3.5, { cast: false });
  for (let r = 0; r < 3; r++) {
    const x = 34.6 + r * 5.0;
    for (let i = 0; i < 12; i++) { const z = -18.5 + i * 2.6; if (rnd() < 0.82) car(g, x, z, Math.PI / 2 + (r % 2) * Math.PI, carCols[Math.floor(rnd() * carCols.length)]); }
    for (let i = 0; i < 6; i++) for (const sx of [-1.6, 1.6]) cyl(g, 0.07, 1.75, C.steel, x + sx, 0, -18 + i * 5.9, { seg: 6 });
    const p = box(g, 4.3, 0.1, 32.4, M(C.solar, { rough: 0.3, metal: 0.4, emis: '#06162C', ei: 0.9 }), x, 1.86, -3.5, { rz: r % 2 ? 0.1 : -0.1 });
    p.castShadow = true;
    for (let i = 0; i < 12; i++) box(g, 4.34, 0.02, 0.05, C.frame, x, 1.93, -18.4 + i * 2.72, { rz: r % 2 ? 0.1 : -0.1, cast: false });
  }
  for (let i = 0; i < 6; i++) tree(g, 49.2, -17 + i * 6.4, 0.8, i + 1);

  // ------------------------------------------------------------------ the older plant, to the left
  const OB = new THREE.Group(); g.add(OB);
  const ox0 = -60, ox1 = -30.5, oz0 = -17, oz1 = 9.5, oh = 5.6;
  box(OB, ox1 - ox0, oh, oz1 - oz0, C.white, (ox0 + ox1) / 2, 0, (oz0 + oz1) / 2);
  hipRoof(OB, ox0 - 0.5, ox1 + 0.5, oz0 - 0.5, oz1 + 0.5, oh, 1.5, M('#D3D9DF'));
  for (let x = ox0 + 2; x < ox1; x += 2.2) box(OB, 0.05, 0.03, 13.6, C.roofD, x, oh + 0.75, oz1 - 6.3, { rx: -0.112, cast: false });
  for (const y of [1.1, 3.4]) { box(OB, ox1 - ox0 - 4, 0.95, 0.1, GLASS(), (ox0 + ox1) / 2, y, oz1 + 0.03, { cast: false }); box(OB, 0.1, 0.95, oz1 - oz0 - 5, GLASS(), ox1 + 0.03, y, (oz0 + oz1) / 2, { cast: false }); }
  for (let x = ox0 + 3; x < ox1 - 2; x += 1.1) for (const y of [1.1, 3.4]) box(OB, 0.045, 0.95, 0.05, C.frame, x, y, oz1 + 0.09, { cast: false });
  box(OB, 6, 0.2, 2.6, C.white2, -44, 2.6, oz1 + 1.3); for (const x of [-46.6, -41.4]) cyl(OB, 0.12, 2.6, C.steel, x, 0, oz1 + 2.4, { seg: 8 });
  box(OB, 3.4, 0.8, 0.1, C.blue, -44, 4.5, oz1 + 0.05, { cast: false });
  box(OB, ox1 - ox0 + 0.2, 0.3, oz1 - oz0 + 0.2, C.white2, (ox0 + ox1) / 2, oh - 0.3, (oz0 + oz1) / 2, { cast: false });
  // cooling towers and a motorcycle shelter in front of it, as in the aerial photo
  box(g, 11, 2.5, 4.6, C.white2, -53, 0, 14.6);
  for (let i = 0; i < 5; i++) { cyl(g, 0.9, 1.0, C.white, -57 + i * 2.05, 2.5, 14.6, { seg: 18 }); cyl(g, 0.66, 0.1, C.dark, -57 + i * 2.05, 3.5, 14.6, { seg: 18, cast: false }); }
  box(g, 12, 0.14, 4.2, C.steel, -39.4, 1.7, 14.4, { rx: 0.06 }); for (let i = 0; i < 5; i++) for (const sz of [-1.8, 1.8]) cyl(g, 0.06, 1.7, C.steel, -44.8 + i * 2.7, 0, 14.4 + sz, { seg: 6 });
  for (let i = 0; i < 26; i++) box(g, 0.16, 0.34, 0.7, carCols[i % carCols.length], -45 + i * 0.44, 0.1, 14.4 + (i % 2 ? 0.7 : -0.7), { cast: false });
  for (let i = 0; i < 7; i++) palm(g, -58 + i * 4.3, 18.4, 3.2 + (i % 3) * 0.4);
  box(g, 28, 0.06, 2.4, C.lawn, -45.5, 0.0, 18.4, { cast: false });

  // ------------------------------------------------------------------ behind: gas yard, cooling plant, pipe bridge, dock
  box(g, 50, 0.05, 9.5, C.asphL, -3, 0.0, -21.4, { cast: false });
  box(g, 9.4, 0.2, 6.2, C.walk, -17, 0.0, -22);
  for (let i = 0; i < 3; i++) {                                                               // liquid nitrogen tanks
    const x = -19.6 + i * 2.6; cyl(g, 1.0, 5.6, C.tank, x, 0.6, -22.4, { seg: 20 }); ball(g, 1.0, C.tank, x, 6.2, -22.4, 0.45);
    for (const a of [0, 2.1, 4.2]) cyl(g, 0.07, 0.6, C.steel, x + Math.cos(a) * 0.8, 0.2, -22.4 + Math.sin(a) * 0.8, { seg: 6 });
    box(g, 0.5, 0.5, 0.03, C.blue, x, 4.2, -21.39, { cast: false });
  }
  for (let i = 0; i < 7; i++) box(g, 0.05, 2.2, 1.6, C.steel, -13.4 + i * 0.22, 0.2, -20.4);     // vaporiser fins
  for (let i = 0; i < 4; i++) { box(g, 2.6, 2.6, 2.6, C.white2, -6 + i * 3.1, 0, -23.2); cyl(g, 0.95, 0.5, C.steel, -6 + i * 3.1, 2.6, -23.2, { seg: 18 }); box(g, 2.64, 0.5, 2.64, C.steel, -6 + i * 3.1, 0.6, -23.2, { cast: false }); }
  for (let i = 0; i < 2; i++) { cyl(g, 2.0, 2.8, C.tank, 9.5 + i * 4.6, 0, -23); cyl(g, 2.04, 0.1, C.steel, 9.5 + i * 4.6, 2.8, -23, { cast: false }); }
  for (let i = 0; i < 5; i++) { const z = -15.6 - i * 1.6; for (const sx of [-0.7, 0.7]) cyl(g, 0.07, 3.4, C.steel, -1 + sx, 0, z, { seg: 6 }); box(g, 1.6, 0.08, 0.08, C.steel, -1, 3.4, z, { cast: false }); }
  for (const [dx, col] of [[-0.45, C.steel], [0, C.yellow], [0.45, '#7FB2DB']]) cyl(g, 0.12, 7.6, col, -1 + dx, 3.44, -18.8, { rx: Math.PI / 2, seg: 8 });
  box(g, 12, 0.2, 3.0, C.white2, 15, 2.9, -16.6); for (let i = 0; i < 3; i++) box(g, 0.14, 2.9, 0.14, C.steel, 10 + i * 5, 0, -18);
  for (let i = 0; i < 2; i++) { const t = car(g, 12.4 + i * 4.6, -19.2, 0, C.white, { len: 4.4, wid: 1.3, h: 1.35, cab: 0.2, cz: 1.7 }); box(t, 1.3, 0.5, 1.0, C.blue, 0, 0.16, 1.75); }
  box(g, 7, 2.3, 4.5, C.panel, 22.5, 0, -22.4); for (let i = 0; i < 3; i++) { box(g, 1.3, 1.5, 1.1, C.steel, 20.4 + i * 2.1, 0, -19.2); for (let k = 0; k < 4; k++) box(g, 1.34, 0.04, 1.14, C.dark, 20.4 + i * 2.1, 0.3 + k * 0.3, -19.2, { cast: false }); }

  // ------------------------------------------------------------------ far left: staff car park
  box(g, 24, 0.05, 11, C.asph, -47, 0.0, -24.6, { cast: false });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) if (rnd() < 0.86) car(g, -57.8 + i * 1.62, -28.4 + r * 2.5, r % 2 ? Math.PI : 0, carCols[Math.floor(rnd() * carCols.length)]);
  for (let i = 0; i < 9; i++) tree(g, -60.5 + i * 3.3, -19.6, 0.7 + (i % 2) * 0.1, i);
  // street trees and power poles along the front street, as in the photos
  for (let i = 0; i < 8; i++) { const x = -56 + i * 14.5; cyl(g, 0.08, 4.4, '#9A8F84', x, 0, 22.0, { seg: 6 }); box(g, 1.3, 0.08, 0.08, '#9A8F84', x, 4.0, 22.0, { cast: false }); }

  scene.add(g);
  mergeStatic(g);

  // ------------------------------------------------------------------ what moves: cars on the street, a shuttle on the drive
  const movers = [];
  const mv = (make, path) => { const c = make(); c.traverse((o) => (o.userData.dynamic = true)); movers.push({ c, path }); };
  mv(() => car(g, 0, 0, 0, '#C9483C'), (t) => [-62 + t * 9.5, 24.9, Math.PI / 2]);
  mv(() => car(g, 0, 0, 0, '#F2F4F6'), (t) => [20 + t * 8.2, 24.9, Math.PI / 2]);
  mv(() => car(g, 0, 0, 0, '#2F6FB5'), (t) => [44 - t * 10.4, 28.3, -Math.PI / 2]);
  mv(() => car(g, 0, 0, 0, '#3A434C'), (t) => [-18 - t * 8.8, 28.3, -Math.PI / 2]);
  mv(() => { const b = car(g, 0, 0, 0, C.white, { len: 3.6, wid: 1.15, h: 0.95, cab: 0.86, cz: 0 }); box(b, 1.17, 0.16, 3.62, C.blue, 0, 0.5, 0, { cast: false }); return b; }, (t) => [24 - t * 3.6, 13.9, -Math.PI / 2]);
  mv(() => car(g, 0, 0, 0, '#AEB7C0'), (t) => [54.5 + 1.6, 18 - t * 7.5, Math.PI]);
  function update(t) { for (const m of movers) { const [x, z, ry] = m.path(t); m.c.position.set(x, 0, z); m.c.rotation.y = ry; } }
  update(0);
  return { group: g, update };
}
