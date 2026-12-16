import * as THREE from 'three';
import { P, C } from './palette.js';

/**
 * Every material samples a palette hex. `mat()` throws on an off-palette
 * colour so a typo can't sneak a gradient past the snap.
 */
const cache = new Map();

export function mat(hex, opts = {}) {
  if (!P.has(hex)) throw new Error(`off-palette colour ${hex}`);
  const key = `${hex}|${opts.rough ?? 0.92}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? ''}|${opts.side ?? ''}|${opts.flat ?? ''}`;
  if (!opts.unique && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: opts.rough ?? 0.92,
    metalness: 0,
    flatShading: opts.flat ?? false,
    side: opts.side ?? THREE.FrontSide,
  });
  if (opts.emissive) {
    if (!P.has(opts.emissive)) throw new Error(`off-palette emissive ${opts.emissive}`);
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 1;
  }
  if (!opts.unique) cache.set(key, m);
  return m;
}

/** Named materials the rig and props share. */
export function createMaterials() {
  return {
    ink: mat(C.ink),
    eye: mat(C.hair),
    mouth: mat(C.skinDeep),
    bone: mat(C.n0),
    paper: mat(C.n0),
    glass: mat(C.n7, { rough: 0.3 }),
    steelDark: mat(C.n7),
    chrome: mat(C.n3, { rough: 0.4 }),
    leather: mat(C.n8),
    rust: mat(C.orange),
    rustLight: mat(C.orange),
    roseDeep: mat(C.pink),
    cloth: {
      navy: mat(C.blue),
      charcoal: mat(C.n8),
      coral: mat(C.coral),
      tealDeep: mat(C.blue),
      rust: mat(C.orange),
      rose: mat(C.pink),
    },
  };
}
