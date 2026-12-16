import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PixelPost } from './engine/post.js';
import { buildRoom } from './world/room.js';
import { buildCast } from './world/cast.js';
import { buildChoreo } from './world/choreo_en.js';
import { buildFactory } from './world/factory.js';
import { makeUI, loadImages } from './ui/kit.js';
import { loadTimeline } from './timeline.js';
import { buildCam, extCam, FOV } from './cam_en.js';
import { buildScenes } from './scenes/en/index.js';

/**
 * "หนึ่งวันของ MH ใน Wafer Sort": the 5-minute senior-project film.
 * Page contract (lemo core/README.md): window.READY, window.DUR, window.render(t), window.EV, window.TEXTS(t).
 *   ?scene=S05   render one scene on its own (t runs from 0 to that scene's length)
 *   English version: S01 and S03 are the 3D diorama, the other scenes are 2D (src/scenes/en).
 */
const Wpx = 1920, Hpx = 1080;
const q = new URLSearchParams(location.search);
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
const post = new PixelPost(renderer, 1920, 1.0, { samples: 4 });
post.uniforms.uSnap.value = 0;          // film mode: smooth shading, anti-aliased, no palette snap
post.setSize(Wpx, Hpx);

const scene = new THREE.Scene();
scene.background = null;

// cleanroom light: cool high key from the front-left, soft sky fill; shadows cover the whole floor
const hemi = new THREE.HemisphereLight(0xe8f0f8, 0x7a8696, 0.6);
const sun = new THREE.DirectionalLight(0xfffaf2, 3.0);
sun.position.set(-22, 60, 38);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 5, far: 160 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
sun.shadow.camera.updateProjectionMatrix();
const fill = new THREE.DirectionalLight(0xcfe2f4, 0.6);
fill.position.set(40, 22, -14);
scene.add(hemi, sun, sun.target, fill, fill.target);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
scene.environmentIntensity = 0.2;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(FOV, Wpx / Hpx, 1, 900);
const dirV = new THREE.Vector3(), tgt = new THREE.Vector3(), pv = new THREE.Vector3();
function setCam(k) {
  const az = (k.az * Math.PI) / 180, el = (k.el * Math.PI) / 180, ce = Math.cos(el);
  dirV.set(ce * Math.cos(az), Math.sin(el), ce * Math.sin(az));
  tgt.set(k.c[0], k.c[1], k.c[2]);
  camera.position.copy(tgt).addScaledVector(dirV, k.d);
  camera.lookAt(tgt);
  camera.near = Math.max(1, k.d * 0.2); camera.far = k.d * 3 + 200;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
}
/** World point → overlay pixels. */
function proj(x, y, z) {
  pv.set(x, y, z).project(camera);
  return [(pv.x * 0.5 + 0.5) * Wpx, (-pv.y * 0.5 + 0.5) * Hpx];
}

const worldG = new THREE.Group(); scene.add(worldG);
const extG = new THREE.Group(); scene.add(extG);
const room = buildRoom(worldG);
const cast = buildCast(worldG);
const factory = buildFactory(extG);

const ui = makeUI(document.getElementById('ov'));
const TL = await loadTimeline();
const SUBS = q.get('subs') === '0' ? [] : await (await fetch('subs.json')).json();   // subtitle pieces (tools/voice_en.py); ?subs=0 for a clean poster
const subCheck = { on: false };
const choreo = buildChoreo(TL, room, cast);
const camAt = buildCam(TL, choreo);
await loadImages(ui, {
  ewb: 'assets/ewb-masked.png', sts: 'assets/06-statusphere-reference-redacted.png',
  proto: 'assets/07-product-green-red-prototype.png', protoList: 'assets/08-product-withdraw-prototype.png',
  a4: 'assets/12-product-a4-list.png', board: 'assets/15-board-24h.png', igs: 'assets/13-igs.png', camstar: 'assets/14-camstar.png',
});
await document.fonts.ready;
const scenes = buildScenes({ ui, TL, SUBS, subCheck, room, cast, choreo, proj, q, camera });

const only = q.get('scene');
const base = only && TL.scenes[only] ? TL.scenes[only].t0 : 0;
const T_CUT = 7.0;                      // S01: the cut from the plant to the room, under the white dip

function render(tLocal) {
  const t = base + tLocal;
  const ext = t < T_CUT;
  extG.visible = ext; worldG.visible = !ext;
  let st = {};
  if (scenes.needs3d(t)) {                // 2D scenes do not draw the diorama at all
    const sb = ext ? 80 : 46;             // the campus is wider than the room: widen the shadow box for it
    if (sun.shadow.camera.right !== sb) { Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb }); sun.shadow.camera.updateProjectionMatrix(); }
    if (ext) { if (camera.view) camera.clearViewOffset(); factory.update(t); setCam(extCam(t)); }
    else {
      const vs = scenes.viewShift(t);     // S03: the step bar sits 40 px higher (room for subtitles), so the picture moves up with it
      if (vs > 0.01) camera.setViewOffset(Wpx, Hpx, 0, vs, Wpx, Hpx); else if (camera.view) camera.clearViewOffset();
      st = choreo.apply(t); setCam(camAt(t, st));
    }
    worldG.updateMatrixWorld(true);
    if (!window.__no3d) { renderer.shadowMap.needsUpdate = true; post.render(scene, camera); }   // the audit reads the overlay only
  }
  ui.begin();
  scenes.draw(t, st);
}

window.DUR = only && TL.scenes[only] ? TL.scenes[only].dur : TL.dur;
window.render = render;
window.TEXTS = (t) => { render(t); return ui.texts.map((x) => ({ ...x })); };
/** The subtitle on screen at t, with the flat-colour measure of the overlay under it (tools/audit.mjs). */
window.SUBS = (t) => { subCheck.on = true; render(t); subCheck.on = false; return ui.sub ? { ...ui.sub } : null; };
window.AUDIT = (t) => { subCheck.on = true; render(t); subCheck.on = false; return { texts: ui.texts.map((x) => ({ ...x })), sub: ui.sub ? { ...ui.sub } : null }; };
window.EV = scenes.events().map((e) => ({ ...e, t: +(e.t - base).toFixed(3) })).filter((e) => e.t >= 0 && e.t <= window.DUR);
window.__film = { THREE, scene, camera, renderer, room, cast, choreo, TL, ui, setCam, proj };
render(+(q.get('t') ?? 0));
window.READY = true;
