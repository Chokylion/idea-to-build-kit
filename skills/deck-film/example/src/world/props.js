import * as THREE from 'three';
import { mat } from '../engine/materials.js';
import { C } from '../engine/palette.js';
import { addBox, addCylinder } from '../engine/geometry.js';

/**
 * Props of the Wafer Sort floor. Shapes are stand-ins placed where the plan puts them:
 * no brand marks, no model-specific buttons. The Ricmar and the black FOUP follow the
 * owner's two reference photos (assets/ref-ricmar.jpg, ref-foup-black.jpg) in outline only.
 * Every builder returns a Group whose origin is on the floor at the prop's centre.
 */
const M = (hex, o) => (typeof hex === 'string' ? mat(hex, o) : hex);

/** Box with its bottom at y0. */
export function bx(g, w, h, d, hex, x, y0, z, o = {}) {
  return addBox(g, w, h, d, M(hex, o.m), x, y0 + h / 2, z, { chamfer: o.chamfer ?? Math.min(w, h, d) * 0.1, ...o });
}
/** Upright cylinder with its bottom at y0. */
export function cy(g, r, h, hex, x, y0, z, o = {}) {
  return addCylinder(g, o.rTop ?? r, r, h, M(hex, o.m), x, y0 + h / 2, z, { segments: o.segments ?? 12, ...o });
}
const grp = () => new THREE.Group();
export const SCREEN_ON = () => mat(C.screen, { emissive: C.screen, emissiveIntensity: 0.85 });

/** Canvas-texture sign, unlit so the lettering survives the palette snap. */
export function sign(g, text, w, h, x, y, z, rotY = 0, o = {}) {
  const pxW = Math.round(w * 240), pxH = Math.round(h * 240);
  const c = document.createElement('canvas');
  c.width = pxW; c.height = pxH;
  const ctx = c.getContext('2d');
  ctx.fillStyle = o.bg ?? C.blue;
  ctx.fillRect(0, 0, pxW, pxH);
  ctx.fillStyle = o.fg ?? C.white;
  ctx.font = `700 ${Math.round(pxH * (o.size ?? 0.56))}px "Leelawadee UI","Segoe UI",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, pxW / 2, pxH * 0.54);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.set(x, y, z); m.rotation.y = rotY; m.castShadow = false; m.receiveShadow = false;
  g.add(m);
  return m;
}

// ---------------------------------------------------------------- furniture
export function table(w = 1.5, d = 0.8, o = {}) {
  const g = grp(), h = o.h ?? 0.74, top = o.top ?? C.desk;
  bx(g, w, 0.045, d, top, 0, h - 0.045, 0, { chamfer: 0.012 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.05, h - 0.045, 0.05, C.n4, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), { chamfer: 0 });
  bx(g, w - 0.14, 0.05, 0.03, C.n4, 0, h - 0.11, d / 2 - 0.07, { chamfer: 0 });
  return g;
}

/** Monitor whose screen faces -z (toward the person seated on the -z side). */
export function monitor(g, x, y0, z, o = {}) {
  const w = o.w ?? 0.52, h = o.h ?? 0.32;
  bx(g, 0.22, 0.015, 0.16, C.n7, x, y0, z, { chamfer: 0 });
  bx(g, 0.04, 0.14, 0.03, C.n7, x, y0, z + 0.02, { chamfer: 0 });
  bx(g, w, h, 0.028, C.n8, x, y0 + 0.13, z, { chamfer: 0.006 });
  const s = bx(g, w - 0.04, h - 0.04, 0.008, o.screen ?? SCREEN_ON(), x, y0 + 0.15, z - 0.017, { chamfer: 0, castShadow: false });
  return s;
}

/** MH table: a normal table with a computer and a barcode scanner (owner, 26 Nov). */
export function mhDesk(w = 1.5) {
  const g = table(w, 0.8);
  const y = 0.74;
  g.userData.screen = monitor(g, -0.12, y, 0.2);
  bx(g, 0.4, 0.02, 0.14, C.n7, -0.12, y, -0.12, { chamfer: 0.004 });          // keyboard
  bx(g, 0.06, 0.025, 0.1, C.n7, 0.2, y, -0.12, { chamfer: 0.008 });           // mouse
  // barcode scanner in its stand
  cy(g, 0.05, 0.012, C.n7, 0.5, y, 0.02);
  bx(g, 0.03, 0.14, 0.03, C.n7, 0.5, y + 0.01, 0.02, { chamfer: 0.004 });
  bx(g, 0.075, 0.055, 0.11, C.n8, 0.5, y + 0.14, 0.0, { chamfer: 0.012, rotation: [0.5, 0, 0] });
  bx(g, 0.05, 0.02, 0.012, C.red, 0.5, y + 0.185, -0.062, { chamfer: 0, castShadow: false });
  // lot papers
  bx(g, 0.24, 0.012, 0.32, C.n0, -0.52, y, -0.05, { chamfer: 0, rotation: [0, 0.12, 0] });
  bx(g, 0.24, 0.012, 0.32, C.n0, -0.5, y + 0.012, -0.03, { chamfer: 0, rotation: [0, -0.06, 0] });
  return g;
}

export function chair(o = {}) {
  const g = grp(), col = o.col ?? C.n7;
  cy(g, 0.26, 0.03, C.n6, 0, 0.02, 0, { segments: 10 });
  cy(g, 0.03, 0.4, C.n4, 0, 0.05, 0, { segments: 8 });
  bx(g, 0.44, 0.07, 0.44, col, 0, 0.42, 0, { chamfer: 0.02 });
  bx(g, 0.42, 0.42, 0.05, col, 0, 0.56, -0.22, { chamfer: 0.02 });
  return g;
}

export function cabinet(w = 0.9, h = 1.9, d = 0.5, o = {}) {
  const g = grp();
  bx(g, w, h, d, o.col ?? C.n1, 0, 0, 0, { chamfer: 0.02 });
  bx(g, 0.012, h - 0.12, 0.01, C.n3, 0, 0.06, -d / 2 - 0.004, { chamfer: 0, castShadow: false });
  for (const s of [-1, 1]) bx(g, 0.02, 0.14, 0.02, C.n5, s * 0.06, h * 0.52, -d / 2 - 0.012, { chamfer: 0, castShadow: false });
  return g;
}

/** N2 cabinet: steel body, dark glass door on the -z side, shelves with lots behind it. */
export function n2Cabinet() {
  const g = grp(), w = 1.17, h = 1.95, d = 0.6;
  bx(g, w, h, d, C.steel, 0, 0, 0, { chamfer: 0.02 });
  bx(g, w - 0.14, h - 0.3, 0.02, mat(C.n7, { rough: 0.3 }), 0, 0.18, -d / 2 - 0.006, { chamfer: 0, castShadow: false });
  for (let i = 0; i < 4; i++) {
    bx(g, w - 0.2, 0.02, 0.012, C.n3, 0, 0.42 + i * 0.36, -d / 2 - 0.02, { chamfer: 0, castShadow: false });
    for (const sx of [-0.3, 0.02, 0.32]) if ((i * 3 + sx * 10) % 4 !== 1) bx(g, 0.2, 0.2, 0.012, C.n9, sx, 0.44 + i * 0.36, -d / 2 - 0.022, { chamfer: 0, castShadow: false });
  }
  bx(g, 0.03, 0.3, 0.03, C.n5, w / 2 - 0.1, 0.9, -d / 2 - 0.03, { chamfer: 0 });
  sign(g, 'N2', 0.34, 0.16, 0, h - 0.11, -d / 2 - 0.012, Math.PI, { size: 0.7 });
  return g;
}

export function printer() {
  const g = grp();
  bx(g, 0.62, 0.6, 0.55, C.n2, 0, 0, 0, { chamfer: 0.02 });
  bx(g, 0.52, 0.3, 0.48, C.n1, 0, 0.6, 0, { chamfer: 0.03 });
  bx(g, 0.4, 0.012, 0.2, C.n0, 0, 0.74, -0.2, { chamfer: 0, castShadow: false });
  bx(g, 0.5, 0.05, 0.02, C.n7, 0, 0.78, -0.245, { chamfer: 0, castShadow: false });
  return g;
}

/**
 * Ricmar (wafer transfer between containers), outline after the owner's photo: a tall grey
 * cabinet, two load stations under dark glass on one long side, a third module on the other,
 * a transfer deck between them. Long axis along z. No controls are drawn.
 */
export function ricmar(label) {
  const g = grp();
  bx(g, 0.95, 0.5, 2.7, C.n3, 0, 0, 0, { chamfer: 0.02 });                    // plinth
  bx(g, 0.95, 0.85, 2.7, C.n1, 0, 0.5, 0, { chamfer: 0.02 });                 // lower body
  bx(g, 1.02, 0.34, 2.76, mat(C.n7, { rough: 0.3 }), 0, 1.35, 0, { chamfer: 0.01 });   // glass band
  bx(g, 1.08, 0.62, 2.8, C.n2, 0, 1.69, 0, { chamfer: 0.03 });                // top housing
  bx(g, 0.5, 0.03, 0.03, C.red, -0.2, 2.02, -1.404, { chamfer: 0, castShadow: false });
  for (const z of [-0.72, 0.42]) {                                           // load stations, -x side
    bx(g, 0.5, 0.82, 0.74, C.n0, -0.72, 0, z, { chamfer: 0.03 });
    bx(g, 0.52, 0.5, 0.78, mat(C.n7, { rough: 0.3 }), -0.72, 0.84, z, { chamfer: 0.06 });
    bx(g, 0.56, 0.05, 0.82, C.n1, -0.72, 1.34, z, { chamfer: 0.01 });
  }
  bx(g, 0.5, 0.74, 0.7, C.n0, 0.72, 0.36, -0.55, { chamfer: 0.03 });           // third module, +x side
  bx(g, 0.52, 0.42, 0.74, mat(C.n7, { rough: 0.3 }), 0.72, 1.1, -0.55, { chamfer: 0.05 });
  bx(g, 0.4, 0.05, 0.42, C.n1, -0.68, 0.84, 1.24, { chamfer: 0.01 });          // open load shelf at the aisle end
  for (const z of [-1.2, 1.2]) cy(g, 0.035, 0.02, C.tape, 0.3, 2.31, z, { segments: 8, castShadow: false });
  // operator screen on a stand at the aisle end
  bx(g, 0.06, 1.25, 0.06, C.n5, 0.3, 0, 1.62, { chamfer: 0 });
  bx(g, 0.44, 0.3, 0.03, C.n8, 0.3, 1.2, 1.62, { chamfer: 0.006 });
  bx(g, 0.4, 0.26, 0.008, SCREEN_ON(), 0.3, 1.22, 1.638, { chamfer: 0, castShadow: false });
  sign(g, 'Ricmar ' + label, 0.7, 0.2, 0, 2.0, 1.404, 0, { bg: C.n1, fg: C.red, size: 0.6 });
  return g;
}

export function bin() {
  const g = grp();
  for (const s of [-0.24, 0.24]) { bx(g, 0.42, 0.62, 0.5, C.n4, s, 0, 0, { chamfer: 0.03 }); bx(g, 0.44, 0.04, 0.52, C.n6, s, 0.62, 0, { chamfer: 0.01 }); }
  return g;
}

export function wireShelf(w = 2.1, d = 0.6, h = 1.8) {
  const g = grp();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.022, h, C.n3, sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03), { segments: 6 });
  for (let i = 0; i < 4; i++) bx(g, w, 0.025, d, C.n3, 0, 0.18 + i * 0.5, 0, { chamfer: 0 });
  return g;
}

/** WIP cart: two-layer cage cart on casters. */
export function wipCart() {
  const g = grp(), w = 0.62, d = 0.86, h = 1.05;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cy(g, 0.016, h, C.n3, sx * (w / 2), 0.12, sz * (d / 2), { segments: 6 });
    cy(g, 0.05, 0.05, C.n8, sx * (w / 2 - 0.02), 0, sz * (d / 2 - 0.02), { segments: 8 });
  }
  for (const y of [0.16, 0.66]) bx(g, w, 0.025, d, C.n3, 0, y, 0, { chamfer: 0 });
  for (const y of [0.4, 0.9, 1.15]) {
    for (const sz of [-1, 1]) bx(g, w, 0.016, 0.016, C.n3, 0, y, sz * (d / 2), { chamfer: 0, castShadow: false });
    for (const sx of [-1, 1]) bx(g, 0.016, 0.016, d, C.n3, sx * (w / 2), y, 0, { chamfer: 0, castShadow: false });
  }
  return g;
}

/** The MH's cart: aluminium, two tiers, 6 to 8 lots a trip. Push handle on the -z end, travels toward +z. */
export function mhCart() {
  const g = grp(), w = 0.62, d = 1.0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cy(g, 0.02, 0.86, C.steel, sx * (w / 2 - 0.03), 0.1, sz * (d / 2 - 0.03), { segments: 6 });
    cy(g, 0.055, 0.06, C.n8, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05), { segments: 8 });
  }
  for (const y of [0.2, 0.74]) {
    bx(g, w, 0.03, d, C.steel, 0, y, 0, { chamfer: 0.005 });
    for (const sx of [-1, 1]) bx(g, 0.016, 0.07, d, C.n3, sx * (w / 2), y + 0.02, 0, { chamfer: 0, castShadow: false });
  }
  for (const sx of [-1, 1]) cy(g, 0.016, 0.24, C.steel, sx * (w / 2 - 0.03), 0.9, -d / 2 + 0.03, { segments: 6 });
  bx(g, w - 0.04, 0.03, 0.03, C.n3, 0, 1.1, -d / 2 + 0.03, { chamfer: 0.01 });
  g.userData.slots = [];
  for (const y of [0.77, 0.23]) for (const sz of [0.27, -0.12]) for (const sx of [-0.15, 0.15]) g.userData.slots.push(new THREE.Vector3(sx, y, sz));
  return g;
}

/** Black FOUP after the owner's photo: black shell, side handles, top flange; a coloured lot tag. */
export function foup(tagHex) {
  const g = grp();
  bx(g, 0.27, 0.27, 0.3, C.n9, 0, 0, 0, { chamfer: 0.03 });
  bx(g, 0.24, 0.23, 0.02, C.n8, 0, 0.02, 0.152, { chamfer: 0.01, castShadow: false });
  for (const s of [-1, 1]) bx(g, 0.022, 0.1, 0.16, C.n8, s * 0.146, 0.09, 0, { chamfer: 0.008, castShadow: false });
  bx(g, 0.07, 0.03, 0.07, C.n8, 0, 0.27, 0, { chamfer: 0 });
  bx(g, 0.16, 0.014, 0.16, C.n8, 0, 0.3, 0, { chamfer: 0.004 });
  if (tagHex) bx(g, 0.1, 0.06, 0.008, tagHex, 0.05, 0.16, 0.164, { chamfer: 0, castShadow: false });
  return g;
}

/** Canister: the container a lot arrives in from Die Bank (generic shape). */
export function canister(tagHex) {
  const g = grp();
  cy(g, 0.125, 0.25, C.amber, 0, 0, 0, { segments: 14, m: { rough: 0.5 } });
  cy(g, 0.132, 0.04, C.n0, 0, 0.25, 0, { segments: 14 });
  cy(g, 0.04, 0.03, C.n4, 0, 0.29, 0, { segments: 8 });
  if (tagHex) cy(g, 0.128, 0.05, tagHex, 0, 0.1, 0, { segments: 14, castShadow: false });
  return g;
}

/**
 * Tester + prober cell (generic). Front faces +z. A side shelf holds the next lot;
 * `light` in userData is the stack-light lamp list for cells that change state.
 */
export function testerCell(o = {}) {
  const g = grp();
  bx(g, 1.15, 0.12, 1.05, C.n4, 0, 0, 0, { chamfer: 0.01 });
  bx(g, 1.12, 0.92, 1.02, C.n1, 0, 0.12, 0, { chamfer: 0.03 });               // prober body
  bx(g, 0.5, 0.36, 0.02, C.n3, -0.2, 0.5, 0.52, { chamfer: 0.01, castShadow: false });   // load door
  bx(g, 0.46, 0.04, 0.36, C.n3, -0.2, 0.38, 0.68, { chamfer: 0.005 });                    // load port ledge
  bx(g, 0.34, 0.2, 0.06, C.n6, 0.3, 0.6, 0.52, { chamfer: 0.01, castShadow: false });    // panel
  bx(g, 0.78, 0.3, 0.74, C.n3, 0, 1.04, -0.06, { chamfer: 0.04 });            // test head
  bx(g, 0.8, 0.05, 0.76, o.stripe ?? C.blue, 0, 1.2, -0.06, { chamfer: 0.005, castShadow: false });
  bx(g, 0.5, 1.35, 0.42, C.n2, 0.86, 0, -0.26, { chamfer: 0.03 });            // tester mainframe
  bx(g, 0.5, 0.06, 0.42, C.n5, 0.86, 1.35, -0.26, { chamfer: 0.01 });
  bx(g, 0.05, 0.36, 0.05, C.n5, -0.5, 1.04, 0.42, { chamfer: 0 });            // monitor arm
  bx(g, 0.36, 0.26, 0.03, C.n8, -0.5, 1.36, 0.44, { chamfer: 0.006 });
  bx(g, 0.32, 0.22, 0.008, SCREEN_ON(), -0.5, 1.38, 0.458, { chamfer: 0, castShadow: false });
  bx(g, 0.42, 0.03, 0.4, C.n3, -0.82, 0.74, 0.3, { chamfer: 0.005 });         // next-lot shelf
  bx(g, 0.04, 0.74, 0.04, C.n4, -0.98, 0, 0.3, { chamfer: 0 });
  cy(g, 0.02, 0.24, C.n6, 0.46, 1.34, 0.36, { segments: 6 });
  const lamps = [];
  const cols = o.lamp === false ? [] : [C.green, C.amber, C.red];
  cols.forEach((c, i) => {
    const on = i === 0;
    const m = cy(g, 0.05, 0.085, on ? mat(C.green, { emissive: C.green, emissiveIntensity: 1.2 }) : mat(c, { rough: 0.6 }), 0.46, 1.58 + i * 0.09, 0.36, { segments: 10, castShadow: false });
    lamps.push(m);
  });
  g.userData.lamps = lamps;
  g.userData.shelf = new THREE.Vector3(-0.82, 0.77, 0.3);
  return g;
}

/** Other equipment in the top band and the bottom band: plain stand-ins. */
export function genericMachine(w = 1.6, d = 1.3, h = 1.25, o = {}) {
  const g = grp();
  bx(g, w, 0.12, d, C.n4, 0, 0, 0, { chamfer: 0.01 });
  bx(g, w - 0.04, h, d - 0.04, C.n1, 0, 0.12, 0, { chamfer: 0.04 });
  bx(g, w * 0.5, h * 0.36, 0.02, mat(C.n7, { rough: 0.3 }), -w * 0.15, 0.12 + h * 0.5, d / 2 - 0.012, { chamfer: 0.01, castShadow: false });
  bx(g, w * 0.6, 0.22, d * 0.6, C.n3, 0, 0.12 + h, 0, { chamfer: 0.04 });
  if (o.tower !== false) bx(g, 0.45, h + 0.5, 0.45, C.n2, w / 2 + 0.26, 0, -d * 0.15, { chamfer: 0.03 });
  cy(g, 0.045, 0.1, mat(C.green, { emissive: C.green, emissiveIntensity: 1.0 }), w / 2 - 0.15, 0.36 + h, d / 2 - 0.2, { segments: 8, castShadow: false });
  return g;
}

export function pillar(h = 3.2) {
  const g = grp();
  bx(g, 0.62, h, 0.62, C.n2, 0, 0, 0, { chamfer: 0.02 });
  bx(g, 0.66, 0.5, 0.66, C.tape, 0, 0, 0, { chamfer: 0.01 });
  return g;
}

/** Ink map generator: a table, a PC and the generator box (stand-in; no screen content). */
export function inkMapStation() {
  const g = table(1.6, 0.85);
  monitor(g, -0.4, 0.74, 0.22);
  bx(g, 0.38, 0.02, 0.13, C.n7, -0.4, 0.74, -0.12, { chamfer: 0.004 });
  bx(g, 0.52, 0.34, 0.5, C.n2, 0.4, 0.74, 0.1, { chamfer: 0.03 });
  bx(g, 0.3, 0.012, 0.3, C.n0, 0.4, 1.08, 0.0, { chamfer: 0, castShadow: false });
  bx(g, 0.34, 0.1, 0.02, C.n7, 0.4, 0.86, -0.155, { chamfer: 0, castShadow: false });
  return g;
}

/** Terminal on a stand (the plan marks these "CAMSTAR"). */
export function terminal() {
  const g = grp();
  bx(g, 0.4, 0.04, 0.4, C.n5, 0, 0, 0, { chamfer: 0.01 });
  bx(g, 0.06, 1.05, 0.06, C.n5, 0, 0.04, 0, { chamfer: 0 });
  bx(g, 0.42, 0.3, 0.03, C.n8, 0, 1.05, 0, { chamfer: 0.006 });
  bx(g, 0.38, 0.26, 0.008, SCREEN_ON(), 0, 1.07, -0.018, { chamfer: 0, castShadow: false });
  return g;
}

export function inspection() {
  const g = table(1.4, 0.8);
  cy(g, 0.12, 0.03, C.n7, 0, 0.74, 0.05);
  bx(g, 0.07, 0.36, 0.07, C.n2, 0, 0.77, 0.16, { chamfer: 0.01 });
  bx(g, 0.1, 0.1, 0.26, C.n2, 0, 1.1, 0.05, { chamfer: 0.02 });
  cy(g, 0.03, 0.14, C.n7, 0, 0.96, -0.04, { segments: 8 });
  return g;
}

/** Pass box set in the left wall (x = wall face). Die Bank is on the other side. */
export function passBox() {
  const g = grp();
  bx(g, 0.5, 1.0, 1.5, C.steel, 0.25, 0.62, 0, { chamfer: 0.02 });
  bx(g, 0.03, 0.74, 1.24, C.n8, 0.505, 0.75, 0, { chamfer: 0, castShadow: false });          // opening
  bx(g, 0.34, 0.03, 1.2, C.n3, 0.36, 0.76, 0, { chamfer: 0, castShadow: false });           // shelf inside
  bx(g, 0.34, 0.04, 1.5, C.steel, 0.66, 0.74, 0, { chamfer: 0.008 });                        // outer shelf
  for (const s of [-1, 1]) bx(g, 0.04, 0.72, 0.04, C.n4, 0.78, 0.02, s * 0.66, { chamfer: 0 });
  const door = bx(g, 0.02, 0.72, 1.22, mat(C.n3, { rough: 0.4 }), 0.52, 0.76, 0, { chamfer: 0 });
  door.userData.dynamic = true;
  g.userData.door = door;
  sign(g, 'PASS BOX', 1.3, 0.24, 0.012, 1.86, 0, Math.PI / 2, { size: 0.6 });
  return g;
}
