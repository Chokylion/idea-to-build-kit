import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Draw-call budget. Plain (untextured, opaque, non-emissive) standard
 * materials are baked into vertex colours and merged into one mesh per
 * {side, flat, shadow} bucket with a shared vertex-colour material; anything
 * else is merged per material. Anything under userData.dynamic stays separate.
 * The palette snap happens after lighting, so baking colours changes nothing
 * visible. Run once, before the stage binds to the scene.
 */
const shared = new Map();
function sharedMat(side, flat) {
  const key = `${side}|${flat}`;
  if (!shared.has(key)) {
    shared.set(key, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side, flatShading: flat }));
  }
  return shared.get(key);
}

function isPlain(m) {
  return (
    m && m.isMeshStandardMaterial && !m.map && !m.transparent && m.opacity === 1 && (!m.emissive || m.emissive.getHex() === 0) && !m.alphaMap
  );
}

function prep(mesh, matrix, bakeColor) {
  const src = mesh.geometry;
  const g = src.index ? src.toNonIndexed() : src.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k);
  g.morphAttributes = {};
  if (!g.attributes.normal) g.computeVertexNormals();
  g.applyMatrix4(matrix);
  if (bakeColor) {
    const c = mesh.material.color;
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const src2 = mesh.material.vertexColors && g.attributes.color ? g.attributes.color : null;
    for (let i = 0; i < n; i++) {
      col[i * 3] = c.r * (src2 ? src2.getX(i) : 1);
      col[i * 3 + 1] = c.g * (src2 ? src2.getY(i) : 1);
      col[i * 3 + 2] = c.b * (src2 ? src2.getZ(i) : 1);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
  }
  return g;
}

function mergeList(root, list) {
  const buckets = new Map();
  for (const it of list) {
    const m = it.mesh.material;
    const plain = isPlain(m);
    const sig = Object.keys(it.mesh.geometry.attributes).filter((k) => ['position', 'normal', 'color', 'uv'].includes(k)).sort().join(',');
    const key = plain
      ? `plain|${m.side}|${!!m.flatShading}|${it.mesh.castShadow}|${it.mesh.renderOrder}`
      : `${m.uuid}|${it.mesh.castShadow}|${it.mesh.renderOrder}|${sig}`;
    if (!buckets.has(key)) buckets.set(key, { plain, items: [] });
    buckets.get(key).items.push(it);
  }
  let removed = 0;
  for (const { plain, items } of buckets.values()) {
    if (items.length < 2) continue;
    const geos = items.map(({ mesh, matrix }) => prep(mesh, matrix, plain));
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const first = items[0].mesh;
    const m = new THREE.Mesh(merged, plain ? sharedMat(first.material.side, !!first.material.flatShading) : first.material);
    m.castShadow = first.castShadow;
    m.receiveShadow = true;
    m.renderOrder = first.renderOrder;
    root.add(m);
    for (const { mesh } of items) {
      mesh.parent.remove(mesh);
      removed++;
    }
  }
  return removed;
}

/** Merge every static mesh under root (into root's local space). */
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const list = [];
  const walk = (o) => {
    if (o !== root && (o.userData.dynamic || o.isInstancedMesh || o.isLight)) return;
    if (o.isMesh && o !== root && o.visible) list.push({ mesh: o, matrix: inv.clone().multiply(o.matrixWorld) });
    for (const c of [...o.children]) walk(c);
  };
  walk(root);
  return mergeList(root, list);
}

/** Merge the direct mesh children of every node (keeps joints animatable). */
export function mergeSiblings(root) {
  root.updateMatrixWorld(true);
  let removed = 0;
  const nodes = [];
  root.traverse((o) => nodes.push(o));
  for (const n of nodes) {
    const kids = n.children.filter((c) => c.isMesh && !c.userData.dynamic && c.children.length === 0);
    if (kids.length < 2) continue;
    removed += mergeList(n, kids.map((mesh) => ({ mesh, matrix: mesh.matrix.clone() })));
  }
  return removed;
}
