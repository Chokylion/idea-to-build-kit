import * as THREE from 'three';
import { PALETTE_RGB } from './palette.js';

const VERT = /* glsl */ `
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D tScene;
uniform vec2 uResolution;
uniform sampler2D tLut;
uniform float uDither;
uniform float uSnap;

float bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x * 0.5 + a.y * a.y * 0.75);
}
float bayer4(vec2 a) {
  return bayer2(0.5 * a) * 0.25 + bayer2(a);
}
float bayer8(vec2 a) {
  return bayer4(0.5 * a) * 0.25 + bayer4(a);
}
float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}
vec3 fetch(vec2 uv) {
  return texture(tScene, uv).rgb;
}
float fetchA(vec2 uv) {
  return texture(tScene, uv).a;
}

void main() {
  vec2 px = 1.0 / uResolution;
  vec4 centre = texture(tScene, vUv);

  // Gather a small disc of coverage for the cut-out rim. The alpha buffer is
  // opaque everywhere inside the diorama, so this only bites at the silhouette.
  float weights = 0.0;
  float cov = 0.0;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float ang = float(i) * 2.399963 + 0.4;
    float rad = 1.0 + float(i % 3) * 1.15;
    vec2 off = vec2(cos(ang), sin(ang)) * rad * px;
    vec2 uv = vUv + off;
    float a = fetchA(uv);
    float w = 1.0 - rad / 5.4;
    cov += a * w;
    acc += fetch(uv) * a * w;
    weights += w;
  }
  cov /= weights;
  vec3 gathered = acc / max(cov * weights, 0.00001);

  float centreCov = centre.a;
  cov = max(cov, centreCov);
  vec3 c = mix(gathered, centre.rgb, smoothstep(0.62, 0.92, centreCov));

  // Composite the model onto paper white before grading.
  c = mix(vec3(1.0), c, smoothstep(0.26, 0.72, cov));

  // Linear render target -> display sRGB.
  c = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));

  // Gentle grade, then the crisp ink contour.
  float l = luma(c);
  c = mix(vec3(l), c, 1.07);
  c = clamp((c - 0.5) * 1.028 + 0.5, 0.0, 1.0);

  float l0 = luma(texture(tScene, vUv).rgb);
  float l1 = luma(texture(tScene, vUv + vec2(px.x, 0.0)).rgb);
  float l2 = luma(texture(tScene, vUv - vec2(px.x, 0.0)).rgb);
  float l3 = luma(texture(tScene, vUv + vec2(0.0, px.y)).rgb);
  float l4 = luma(texture(tScene, vUv - vec2(0.0, px.y)).rgb);
  float edge = max(max(abs(l0 - l1), abs(l0 - l2)), max(abs(l0 - l3), abs(l0 - l4)));
  // Neighbour luminance is linear; bring it into the same scale.
  edge = pow(edge, 0.4545);
  float ink = smoothstep(0.13, 0.34, edge) * smoothstep(0.20, 0.55, cov) * (1.0 - smoothstep(0.86, 0.985, cov));
  c = mix(c, vec3(0.085, 0.082, 0.076), ink * mix(0.34, 0.62, uSnap));
  if (uSnap < 0.5) {                      // film mode: keep the smooth shading
    fragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    return;
  }

  // 8x8 ordered dither, then nearest palette snap.
  float d = bayer8(gl_FragCoord.xy) - 0.5;
  float sparkle = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  // Dither hardest where tones are actually transitioning; flat areas stay calm.
  float gate = smoothstep(0.004, 0.055, edge);
  c += (d * (0.0012 + 0.019 * gate) + sparkle * 0.0012) * uDither;

  // Nearest palette colour via the precomputed 64^3 lookup (8x8 tiles of
  // 64x64 in a 512 texture): one fetch instead of a loop over the palette.
  c = clamp(c, 0.0, 1.0);
  vec3 q = floor(c * 63.0 + 0.5);
  vec2 luv = (vec2(mod(q.b, 8.0), floor(q.b / 8.0)) * 64.0 + q.rg + 0.5) / 512.0;
  c = texture(tLut, luv).rgb;

  // Fragment the outer silhouette with the same ordered matrix.
  float rim = 1.0 - smoothstep(0.78, 0.995, cov);
  float threshold = bayer4(gl_FragCoord.xy * 1.0) * 0.92 + 0.018;
  if (rim > 0.002 && cov < threshold) {
    c = vec3(1.0);
  }
  if (cov < 0.02) c = vec3(1.0);

  fragColor = vec4(c, 1.0);
}
`;

/**
 * 64^3 colour → nearest-palette lookup, same weighted distance the shader
 * loop used. Built once at start-up (~0.1 s).
 */
function buildLut() {
  const N = 64;
  const data = new Uint8Array(512 * 512 * 4);
  const pal = PALETTE_RGB;
  for (let b = 0; b < N; b++) {
    const ox = (b % 8) * 64;
    const oy = Math.floor(b / 8) * 64;
    const cb = b / 63;
    for (let g = 0; g < N; g++) {
      const cg = g / 63;
      for (let r = 0; r < N; r++) {
        const cr = r / 63;
        let best = 0;
        let bestD = 1e9;
        for (let i = 0; i < pal.length; i++) {
          const dr = cr - pal[i][0];
          const dg = (cg - pal[i][1]) * 1.12;
          const db = (cb - pal[i][2]) * 0.93;
          const d = dr * dr + dg * dg + db * db;
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        const k = ((oy + g) * 512 + ox + r) * 4;
        data[k] = Math.round(pal[best][0] * 255);
        data[k + 1] = Math.round(pal[best][1] * 255);
        data[k + 2] = Math.round(pal[best][2] * 255);
        data[k + 3] = 255;
      }
    }
  }
  const tex = new THREE.DataTexture(data, 512, 512, THREE.RGBAFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

export class PixelPost {
  constructor(renderer, maxDim = 1600, renderScale = 1, opts = {}) {
    this.renderer = renderer;
    this.maxDim = maxDim;
    this.renderScale = renderScale;

    this.rt = new THREE.WebGLRenderTarget(2, 2, {
      minFilter: opts.samples ? THREE.LinearFilter : THREE.NearestFilter,
      magFilter: opts.samples ? THREE.LinearFilter : THREE.NearestFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: opts.samples ?? 0,
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      colorSpace: THREE.LinearSRGBColorSpace,
    });
    this.rt.texture.generateMipmaps = false;

    this.uniforms = {
      tScene: { value: this.rt.texture },
      uResolution: { value: new THREE.Vector2(2, 2) },
      tLut: { value: buildLut() },
      uDither: { value: 1.0 },
      uSnap: { value: 1.0 },
    };

    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);

    this.size = new THREE.Vector2(2, 2);
  }

  setSize(w, h) {
    // Default one target pixel per CSS pixel. `renderScale` 1.2–1.5 supersamples
    // a subject that is small on the page so the palette and dither keep detail
    // after the CSS downscale; `maxDim` is a hard ceiling for 4K displays.
    const scale = Math.min(this.renderScale, this.maxDim / Math.max(w, h));
    const iw = Math.max(2, Math.round(w * scale));
    const ih = Math.max(2, Math.round(h * scale));
    if (iw === this.size.x && ih === this.size.y) return;
    this.size.set(iw, ih);
    this.rt.setSize(iw, ih);
    this.uniforms.uResolution.value.set(iw, ih);
    this.renderer.setSize(iw, ih, false);
  }

  render(scene, camera) {
    const r = this.renderer;
    r.setRenderTarget(this.rt);
    r.setClearColor(0x000000, 0);
    r.clear(true, true, true);
    r.render(scene, camera);
    r.setRenderTarget(null);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, true);
    r.render(this.scene, this.camera);
  }
}
