import * as THREE from 'three';
import { mat } from '../engine/materials.js';
import { C } from '../engine/palette.js';
import { mergeStatic } from '../engine/merge.js';
import { W, D, HX, HZ, L, AISLE_Z, ROUTE_X, DESK_Z, SEAT_Z, TESTER_W, TESTER_A, ROUTE, pz } from './layout.js';
import * as P from './props.js';
import { bx, sign } from './props.js';

/**
 * The Wafer Sort room on one slab, laid out from the plan. Static props are merged;
 * things that change (route ribbon, pass-box door, two stack lights, desk screens) are
 * returned in `dyn`.
 */
const WALL_H = 3.0;
const PALE = 0.6;                      // how far the background props are pushed toward white

function floorTexture() {
  const S = 36;
  const c = document.createElement('canvas');
  c.width = Math.round(W * S); c.height = Math.round(D * S);
  const g = c.getContext('2d');
  const X = (x) => (x + HX) * S, Z = (z) => (z + HZ) * S;
  g.fillStyle = '#F7F9FA'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#EDF1F4'; g.lineWidth = 1.2;
  for (let x = -HX; x <= HX; x += 0.6) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), c.height); g.stroke(); }
  for (let z = -HZ; z <= HZ; z += 0.6) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(c.width, Z(z)); g.stroke(); }
  // aisle tape: the pick-up route's two aisles, and the cross aisles of the tester field
  g.strokeStyle = '#F3DDA0'; g.lineWidth = 0.07 * S;
  const line = (x0, z0, x1, z1) => { g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke(); };
  line(ROUTE_X - 0.9, AISLE_Z - 0.75, ROUTE_X - 0.9, 24.6); line(ROUTE_X + 0.9, AISLE_Z + 0.75, ROUTE_X + 0.9, 21.2);
  line(ROUTE_X - 0.9, AISLE_Z - 0.75, 12.6, AISLE_Z - 0.75); line(ROUTE_X + 0.9, AISLE_Z + 0.75, 5.4, AISLE_Z + 0.75);
  line(-15.6, -7.3, 19.6, -7.3);
  // MH CSP zone
  g.strokeRect(X(5.5), Z(-11.95), (12.9 - 5.5) * S, (-9.85 + 11.95) * S);
  // keep-clear hatch at the pass box
  g.save(); g.beginPath(); g.rect(X(-HX + 0.05), Z(L.passBox.z - 1.0), 1.7 * S, 2.0 * S); g.clip();
  g.lineWidth = 0.07 * S;
  for (let k = -20; k < 30; k++) line(-HX + k * 0.3, L.passBox.z - 1.0, -HX + k * 0.3 + 2.0, L.passBox.z + 1.0);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function buildRoom(scene) {
  const group = new THREE.Group();
  const add = (o, x, z, ry = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; group.add(o); return o; };

  // ---- slab, floor, the two back walls
  bx(group, W + 0.6, 0.7, D + 0.6, C.n5, 0, -0.72, 0, { chamfer: 0.06, castShadow: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.95, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.0; floor.receiveShadow = true; floor.userData.dynamic = true;
  group.add(floor);
  bx(group, 0.3, WALL_H, D + 0.6, C.n0, -HX - 0.15, 0, 0, { chamfer: 0.02 });
  bx(group, W + 0.3, WALL_H, 0.3, C.n0, 0.15, 0, -HZ - 0.15, { chamfer: 0.02 });
  bx(group, 0.02, 0.22, D, C.blue, -HX + 0.012, 2.1, 0, { chamfer: 0, castShadow: false });
  bx(group, W, 0.22, 0.02, C.blue, 0, 2.1, -HZ + 0.012, { chamfer: 0, castShadow: false });
  bx(group, 0.3, 0.12, D + 0.6, C.n4, -HX - 0.15, WALL_H, 0, { chamfer: 0.02 });
  bx(group, W + 0.3, 0.12, 0.3, C.n4, 0.15, WALL_H, -HZ - 0.15, { chamfer: 0.02 });
  sign(group, 'WAFER SORT', 5.2, 0.7, 4, 2.55, -HZ + 0.03, 0, { size: 0.62 });

  // ---- smock room + air shower, top-left corner
  const s = L.smock;
  bx(group, 0.14, WALL_H - 0.4, s.z1 - s.z0, C.n1, s.x1, 0, (s.z0 + s.z1) / 2, { chamfer: 0.02 });
  bx(group, (s.x1 - s.x0) * 0.62, WALL_H - 0.4, 0.14, C.n1, s.x0 + (s.x1 - s.x0) * 0.31, 0, s.z1, { chamfer: 0.02 });
  bx(group, 1.5, 2.3, 1.3, C.steel, s.x1 - 1.05, 0, s.z1 - 0.9, { chamfer: 0.04 });
  sign(group, 'SMOCK RM', 2.2, 0.36, s.x0 + 2.2, 2.3, s.z1 + 0.08, 0, { size: 0.6 });

  // ---- pillars
  for (const [x, z] of L.pillars) add(P.pillar(WALL_H), x, z);

  // ---- left wall: work tables, MH STD, pass box
  for (let i = 0; i < L.wallTables.length; i++) {
    const t = add(P.table(0.8, 1.9), -HX + 0.62, L.wallTables[i]);
    if (i % 2 === 0) { const m = P.monitor(t, 0.05, 0.74, 0.0); }
  }
  add(P.table(0.85, 1.7), -HX + 0.62, L.mhStd.z - 0.2);
  sign(group, 'MH STD', 1.3, 0.26, -HX + 0.03, 1.7, L.mhStd.z - 0.2, Math.PI / 2, { size: 0.6 });
  const pass = add(P.passBox(), -HX, L.passBox.z);

  // ---- office tables behind the smock room (names on the plan are not used)
  const o = L.office;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) add(P.table(1.9, 0.8), o.x0 + 1.4 + j * 2.6, o.z0 + 0.9 + i * 2.3);
  add(P.table(3.6, 1.0), -11.2, -14.4);

  // ---- top band: other equipment (stand-ins)
  for (const x of L.topA.xs) add(P.genericMachine(1.9, 1.5, 1.3), x, L.topA.z);
  for (const x of L.topB.xs) add(P.genericMachine(2.0, 1.5, 1.25), x, L.topB.z);

  // ---- row above the aisle: inspection, FOUP table, WIP carts, wire shelves, Ricmar #2, bin, Ricmar #3
  for (const p of L.inspection) { add(P.inspection(), p.x, p.z, Math.PI); add(P.chair(), p.x, p.z + 0.75, Math.PI); }
  const ft = L.foupTable;
  add(P.table(ft.w, ft.d, { top: C.n2 }), ft.x, ft.z);
  for (const p of L.wipCarts) add(P.wipCart(), p.x, p.z);
  for (const p of L.wireShelf) {
    const sh = add(P.wireShelf(), p.x, p.z);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) if ((i * 5 + k * 3 + Math.round(p.x)) % 3 !== 0) {
      const f = P.foup(); f.position.set(-0.75 + k * 0.5, 0.205 + i * 0.5, 0); sh.add(f);
    }
  }
  const ric = L.ricmar.map((r) => add(P.ricmar(r.id), r.x, r.z));
  add(P.bin(), L.bin.x, L.bin.z);

  // ---- the desk row: cabinets and carts on the left, S.Cabinet, MH CSP x3, printer, N2 x3, ink map generator
  for (const r of L.rowLeft) {
    if (r.kind === 'cabinet') add(P.cabinet(r.w, 1.9, 0.55), r.x, DESK_Z, 0);
    if (r.kind === 'wip') add(P.wipCart(), r.x, DESK_Z);
    if (r.kind === 'shelf') add(P.wireShelf(r.w, 0.6, 1.6), r.x, DESK_Z);
    if (r.kind === 'table') { add(P.table(r.w, 0.9), r.x, DESK_Z); add(P.chair(), r.x - 0.7, SEAT_Z + 0.05); add(P.chair(), r.x + 0.7, SEAT_Z + 0.05); }
  }
  add(P.cabinet(L.sCabinet.w, 1.2, 0.5, { col: C.n2 }), L.sCabinet.x, DESK_Z + 0.1);
  const desks = L.desks.map((d) => add(P.mhDesk(d.w), d.x, DESK_Z));
  const chairs = L.desks.slice(1).map((d) => add(P.chair({ col: C.blue }), d.x - 0.12, SEAT_Z));   // the plan draws two chairs; C works standing at T1
  add(P.printer(), L.printer.x, DESK_Z + 0.05);
  for (const x of L.n2) add(P.n2Cabinet(), x, DESK_Z + 0.1);
  add(P.inkMapStation(), L.inkMap.x, L.inkMap.z);
  add(P.terminal(), L.inkMap.x + 1.15, L.inkMap.z - 0.75);
  add(P.chair(), L.inkMap.x - 0.4, SEAT_Z);

  // ---- testers: the row under the desks, the field, the bottom band
  const cells = [];
  let nCell = 0;
  const cell = (x, z, opts = {}) => {
    const c = add(P.testerCell(opts), x, z); cells.push(c); nCell++;
    const run = P.foup(); run.position.set(-0.2, 0.42, 0.68); c.add(run);                      // the lot being tested, on the load port
    if (!opts.noNext && nCell % 5 !== 2) { const nx = P.foup(); nx.position.copy(c.userData.shelf); c.add(nx); }   // a next lot already waiting
    return c;
  };
  for (const x of L.rowUnder.xs) cell(x, L.rowUnder.z);
  let special = {};
  L.rows.forEach((z, r) => L.cols.forEach((x, cidx) => {
    const isW = x === TESTER_W.x && z === TESTER_W.z, isA = x === TESTER_A.x && z === TESTER_A.z;
    if ((r * 9 + cidx) % 17 === 13 && !isW && !isA) return;                     // a few empty bays, as on the plan
    const c = cell(x, z, { stripe: (r + cidx) % 4 === 0 ? C.teal : C.blue, noNext: isW || isA });
    if (isW) special.wait = c;
    if (isA) special.serve = c;
    if ((r + cidx * 2) % 5 === 1) add(P.terminal(), x - 1.75, z - 0.5, Math.PI);
  }));
  for (const x of L.bottom.xs) add(P.genericMachine(1.7, 1.4, 1.2, { tower: false }), x, L.bottom.z);
  add(P.table(1.6, 0.8), -17.2, 24.4, 0); add(P.table(1.6, 0.8), -14.6, 24.4, 0);
  add(P.genericMachine(1.5, 1.2, 1.5, { tower: false }), -10.2, 24.3); add(P.genericMachine(1.5, 1.2, 1.5, { tower: false }), -6.4, 24.3);

  // lamps of the two special testers stay live
  for (const c of [special.wait]) if (c) c.userData.lamps.forEach((l) => (l.userData.dynamic = true));
  desks.forEach((d) => (d.userData.screen.userData.dynamic = true));
  pass.userData.door.userData.dynamic = true;

  // Only the MH zone, the pass box and the tester being served stay in colour; the rest of the floor is pale background.
  const ctxG = new THREE.Group();
  const inZone = (p) => (p.x > 4.3 && p.z > -17.2 && p.z < -9.6) || (p.x < -19 && p.z > 21) || (Math.abs(p.x - TESTER_A.x) < 0.1 && Math.abs(p.z - TESTER_A.z) < 0.1);
  for (const o of [...group.children]) if (o.isGroup && !inZone(o.position)) ctxG.add(o);
  group.add(ctxG);
  ctxG.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.userData.dynamic = false; if (m.material.emissive && m.material.emissive.getHex() !== 0) m.material = mat(C.n2); } });
  scene.add(group);
  mergeStatic(ctxG);
  ctxG.traverse((m) => {
    if (!m.isMesh) return;
    const col = m.geometry.attributes.color;
    if (col) { for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) + (1 - col.getX(i)) * PALE, col.getY(i) + (1 - col.getY(i)) * PALE, col.getZ(i) + (1 - col.getZ(i)) * PALE); col.needsUpdate = true; }
    m.castShadow = false; m.userData.dynamic = true;
  });
  const merged = mergeStatic(group);

  // ---- the red route, drawn on as the cart travels
  const routeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.red) });
  const ribbons = [];
  for (let i = 1; i < ROUTE.length; i++) {
    const [x0, z0] = ROUTE[i - 1], [x1, z1] = ROUTE[i];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 1), routeMat);
    m.userData = { x0, z0, x1, z1, len };
    m.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    m.castShadow = false; m.receiveShadow = false; m.visible = false;
    scene.add(m); ribbons.push(m);
  }
  const total = ribbons.reduce((a, m) => a + m.userData.len, 0);
  /** k = 0..1 of the route drawn from the pass box. */
  function setRoute(k) {
    let left = k * total;
    for (const m of ribbons) {
      const u = m.userData, part = Math.max(0, Math.min(u.len, left));
      left -= u.len;
      m.visible = part > 0.02;
      if (!m.visible) continue;
      const f = part / u.len;
      m.scale.z = part;
      m.position.set(u.x0 + (u.x1 - u.x0) * f * 0.5, 0.03, u.z0 + (u.z1 - u.z0) * f * 0.5);
    }
  }

  const lampMats = {
    green: [mat(C.green, { emissive: C.green, emissiveIntensity: 1.2 }), mat(C.amber, { rough: 0.6 }), mat(C.red, { rough: 0.6 })],
    amber: [mat(C.green, { rough: 0.6 }), mat(C.amber, { emissive: C.amber, emissiveIntensity: 1.3 }), mat(C.red, { rough: 0.6 })],
  };
  function setLamp(which, state) {
    const c = special[which];
    if (c) c.userData.lamps.forEach((l, i) => (l.material = lampMats[state][i]));
  }
  function setDoor(open) { pass.userData.door.position.y = 0.76 + 0.36 + open * 0.7; }
  setDoor(0); setRoute(0);

  const shelfOf = (c) => c.userData.shelf.clone().add(c.position);
  return {
    group, merged, desks, chairs, ric, pass, cells,
    setRoute, setLamp, setDoor,
    shelfWait: special.wait ? shelfOf(special.wait) : new THREE.Vector3(),
    shelfServe: special.serve ? shelfOf(special.serve) : new THREE.Vector3(),
  };
}
