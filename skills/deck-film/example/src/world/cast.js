import * as THREE from 'three';
import { buildPerson, setPose } from '../engine/peopleModel-street.js';
import { STAND, SEATED, REACH_FWD, mixPose, walkPose } from '../engine/poses.js';
import { mat, createMaterials } from '../engine/materials.js';
import { C } from '../engine/palette.js';
import { contactShadow } from '../engine/detail.js';
import { mergeSiblings } from '../engine/merge.js';
import { along, pathLength, clamp, lerp, ss, mixAngle } from './layout.js';
import * as P from './props.js';

/**
 * People and the things they carry. Every actor is a pure function of film time: a list
 * of timed segments (sit / stand / walk), so any frame can be drawn on its own.
 * Roles follow the brief: MH A decides the withdrawal, B does Check Map, C receives lots;
 * the Operator takes lots from the MH area to the tester and brings work back.
 */
const LOOKS = {
  A: { cap: C.blue, skin: C.skin, h: 1.0 },
  B: { cap: C.green, skin: C.skinDeep, h: 1.04 },
  C: { cap: C.amber, skin: C.skin, h: 0.96, hairStyle: 'long' },
  OP: { cap: C.n7, skin: C.skinDeep, smock: C.n0, pants: C.n7, h: 1.02 },
  OP2: { cap: C.n7, skin: C.skin, smock: C.n0, pants: C.n7, h: 0.98, hairStyle: 'long' },
  OP3: { cap: C.n7, skin: C.skinDeep, smock: C.n0, pants: C.n6, h: 1.0 },
  STD: { cap: C.violet, skin: C.skin, h: 1.0 },
};

function person(scene, mats, look) {
  const p = buildPerson(mats, {
    skin: mat(look.skin), hair: mat(C.hair), hairStyle: look.hairStyle ?? 'short',
    top: mat(look.smock ?? C.sky), bottom: mat(look.pants ?? C.n6), shoe: mat(C.shoe),
    sleeve: 'long', topStyle: 'jacket', hatType: 'cap', hatMat: mat(look.cap), hatBand: mat(C.n0),
    scale: [look.h, look.h, look.h],
  });
  p.h = look.h;
  scene.add(p.group);
  mergeSiblings(p.group);
  p.shadow = contactShadow(scene, 0, 0, 0, 0.85, 0.42);
  return p;
}

// ---- poses
const SIT = { ...SEATED, torso: [0.1, 0, 0], hipL: [-1.5, 0, 0.06], hipR: [-1.5, 0, -0.06], kneeL: [1.45, 0, 0], kneeR: [1.45, 0, 0], ankleL: [0.05, 0, 0], ankleR: [0.05, 0, 0] };
const SIT_TYPE_A = { ...SIT, head: [0.1, 0, 0], shoulderL: [-0.78, 0, -0.1], shoulderR: [-0.78, 0, 0.1], elbowL: [-0.82, 0, 0], elbowR: [-0.82, 0, 0] };
const SIT_TYPE_B = { ...SIT_TYPE_A, elbowL: [-0.95, 0, 0], elbowR: [-0.7, 0, 0] };
const SIT_READ = { ...SIT, torso: [0.2, 0, 0], head: [0.02, 0, 0], shoulderL: [-0.5, 0, -0.16], shoulderR: [-0.9, 0, 0.14], elbowL: [-1.1, 0, 0], elbowR: [-0.55, 0, 0] };
const SIT_PEN = { ...SIT, torso: [0.28, 0.1, 0], head: [0.34, 0.12, 0], shoulderL: [-0.6, 0, -0.2], shoulderR: [-0.85, 0, 0.3], elbowL: [-0.9, 0, 0], elbowR: [-0.95, 0, 0] };
const DESK = { ...STAND, torso: [0.16, 0, 0], head: [0.18, 0, 0], shoulderL: [-0.62, 0, -0.08], shoulderR: [-0.62, 0, 0.08], elbowL: [-0.95, 0, 0], elbowR: [-0.95, 0, 0] };
const PICK = { ...REACH_FWD, torso: [0.3, 0, 0], head: [0.2, 0, 0], shoulderL: [-1.0, 0, -0.1], shoulderR: [-1.0, 0, 0.1], elbowL: [-0.4, 0, 0], elbowR: [-0.4, 0, 0] };
const HOLD = { shoulderL: [-0.55, 0, -0.1], shoulderR: [-0.55, 0, 0.1], elbowL: [-1.05, 0, 0], elbowR: [-1.05, 0, 0] };
const PUSH = { shoulderL: [-0.85, 0, -0.06], shoulderR: [-0.85, 0, 0.06], elbowL: [-0.55, 0, 0], elbowR: [-0.55, 0, 0] };
const LOOK = { ...STAND, head: [0.28, 0, 0], torso: [0.1, 0, 0], shoulderL: [-0.3, 0, -0.1], shoulderR: [-0.75, 0, 0.12], elbowL: [-0.5, 0, 0], elbowR: [-1.2, 0, 0] };
const SEAT_DROP = -0.36;

function poseOf(s, t, u) {
  const act = s.act ?? 'idle';
  if (s.k === 'sit') {
    if (act === 'type') return mixPose(SIT_TYPE_A, SIT_TYPE_B, 0.5 + 0.5 * Math.sin(t * (s.rate ?? 9)));
    if (act === 'read') { const p = { ...SIT_READ }; p.head = [0.02 + 0.07 * Math.sin(t * 0.9), 0.22 * Math.sin(t * 0.55 + (s.ph ?? 0)), 0]; return p; }
    if (act === 'pen') { const p = { ...SIT_PEN }; p.elbowR = [-0.95 + 0.06 * Math.sin(t * 7), 0, 0]; return p; }
    const p = { ...SIT }; p.head = [0.04 * Math.sin(t * 0.7), 0.2 * Math.sin(t * 0.3 + (s.ph ?? 0)), 0]; return p;
  }
  if (s.k === 'walk') {
    const p = walkPose(u.phase, { amp: 0.34, armAmp: 0.4 });
    if (s.push) Object.assign(p, PUSH, { torso: [0.14, 0, 0] });
    else if (s.carry) Object.assign(p, HOLD);
    return p;
  }
  if (act === 'desk') { const p = mixPose(DESK, { ...DESK, elbowL: [-1.08, 0, 0], elbowR: [-0.85, 0, 0] }, 0.5 + 0.5 * Math.sin(t * 8)); if (s.carry) Object.assign(p, HOLD); return p; }
  if (act === 'pick') { const k = 0.5 - 0.5 * Math.cos(clamp(u.k, 0, 1) * Math.PI * 2); return mixPose(s.carry ? { ...STAND, ...HOLD } : STAND, PICK, k); }
  if (act === 'look') return { ...LOOK, head: [0.28 + 0.06 * Math.sin(t * 1.7), 0.12 * Math.sin(t * 0.8), 0] };
  if (act === 'push') return { ...STAND, ...PUSH };
  const p = { ...STAND }; if (s.carry) Object.assign(p, HOLD);
  p.torso = [p.torso[0] + 0.015 * Math.sin(t * 1.6), 0, 0]; p.head = [0.03 * Math.sin(t * 0.7 + 1), 0.25 * Math.sin(t * 0.25 + (s.ph ?? 0)), 0];
  return p;
}

function stateOf(s, t) {
  if (s.k === 'walk') {
    const len = s.len ?? (s.len = pathLength(s.path));
    const raw = clamp((t - s.t0) / Math.max(0.001, s.t1 - s.t0), 0, 1);
    const k = lerp(raw, ss(raw), 0.45);
    const a = along(s.path, k * len);
    const u = { phase: k * len * (s.stride ?? 2.55), k };
    return { x: a.x, z: a.z, h: a.h, y: 0, pose: poseOf(s, t, u), carry: !!s.carry, push: !!s.push };
  }
  const k = clamp((t - s.t0) / Math.max(0.001, s.t1 - s.t0), 0, 1);
  return { x: s.at[0], z: s.at[1], h: s.h ?? 0, y: s.k === 'sit' ? SEAT_DROP : 0, pose: poseOf(s, t, { k }), carry: !!s.carry, push: false };
}

const BLEND = 0.42;
/** State of an actor at time t. Segments are sorted and contiguous enough; gaps hold the last pose. */
export function actorAt(segs, t) {
  let i = 0;
  for (let j = 0; j < segs.length; j++) if (t >= segs[j].t0) i = j;
  const s = segs[i];
  const cur = stateOf(s, t);
  cur.hidden = !!s.hidden;
  if (i > 0 && t - s.t0 < BLEND && !(s.k === 'walk' && segs[i - 1].k === 'walk') && !s.hidden && !segs[i - 1].hidden) {
    const prev = stateOf(segs[i - 1], segs[i - 1].t1 ?? s.t0);
    const k = ss((t - s.t0) / BLEND);
    cur.pose = mixPose(prev.pose, cur.pose, k);
    cur.y = lerp(prev.y, cur.y, k);
    cur.x = lerp(prev.x, cur.x, k); cur.z = lerp(prev.z, cur.z, k);
    cur.h = mixAngle(prev.h, cur.h, k);
  }
  return cur;
}

export function buildCast(scene) {
  const mats = createMaterials();
  const actors = {};
  for (const id of Object.keys(LOOKS)) actors[id] = Object.assign(person(scene, mats, LOOKS[id]), { id, segs: [] });

  // the MH cart and the lots
  const cart = P.mhCart(); cart.traverse((o) => (o.userData.dynamic = true)); scene.add(cart);
  const hues = [C.coral, C.violet, C.teal, C.pink, C.lime, C.orange, C.coral, C.violet, C.teal, C.pink, C.lime, C.orange];
  const cans = hues.slice(0, 10).map((h) => { const g = P.canister(h); scene.add(g); return g; });
  const foups = hues.map((h) => { const g = P.foup(h); scene.add(g); return g; });

  const tmp = new THREE.Vector3();
  const api = {
    actors, cart, cans, foups,
    /** Draw every actor for film time t; returns their states (for labels and held lots). */
    pose(t) {
      const st = {};
      for (const a of Object.values(actors)) {
        if (!a.segs.length) { a.group.visible = false; a.shadow.visible = false; continue; }
        const s = actorAt(a.segs, t);
        a.group.visible = a.shadow.visible = !s.hidden;
        a.group.position.set(s.x, s.y * a.h, s.z);
        a.group.rotation.y = s.h;
        a.shadow.position.set(s.x, 0.02, s.z);
        setPose(a, s.pose);
        st[a.id] = s;
      }
      return st;
    },
    hideLots() { for (const g of [...cans, ...foups]) g.visible = false; },
    /** Put a lot at a world point. */
    put(g, x, y, z, ry = 0) { g.visible = true; g.position.set(x, y, z); g.rotation.y = ry; },
    /** Put a lot in an actor's hands. */
    hold(g, s) { g.visible = true; g.position.set(s.x + Math.sin(s.h) * 0.3, 0.98 + s.y, s.z + Math.cos(s.h) * 0.3); g.rotation.y = s.h; },
    /** Place the cart 0.78 ahead of a pushing actor, or at a fixed pose. */
    cartAt(x, z, h) { cart.visible = true; cart.position.set(x, 0, z); cart.rotation.y = h; },
    cartAhead(s) { api.cartAt(s.x + Math.sin(s.h) * 0.78, s.z + Math.cos(s.h) * 0.78, s.h); },
    /** World position of cart slot i. */
    slot(i, out = new THREE.Vector3()) { return out.copy(cart.userData.slots[i]).applyMatrix4(cart.matrixWorld); },
    onCart(g, i) { cart.updateMatrixWorld(true); api.slot(i, tmp); api.put(g, tmp.x, tmp.y, tmp.z, cart.rotation.y); },
  };
  return api;
}

/** Head height for labels. */
export const HEAD_Y = 1.95;
