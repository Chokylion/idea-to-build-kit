/**
 * Wafersort palette. A cleanroom reads as cool whites and greys, so the
 * neutrals get a long hand-tuned ramp; every accent is a named base expanded
 * into a short light → dark ramp so lit and shaded faces both have a tone to
 * snap to. The post shader sizes its uniform array from PALETTE_RGB.length.
 */
export const C = {
  white: '#ffffff',
  ink: '#151410',
  // neutrals (floor, walls, machine skins)
  n0: '#f5f7f9', n1: '#e6ebef', n2: '#d3dbe1', n3: '#b8c3cc', n4: '#97a4af',
  n5: '#75828e', n6: '#56616c', n7: '#3c444d', n8: '#282e35', n9: '#1b1f24',
  // ADI blue + pale smock blue
  blue: '#1f62b0', sky: '#a9cdea',
  // floor tape + status
  tape: '#f2c230', green: '#3fb36b', amber: '#f0a030', red: '#e0503c',
  screen: '#5fd3e8',
  // lot colours (one per lot, cycles)
  coral: '#ef6f5c', violet: '#8b6fd6', teal: '#2fb3a3', pink: '#e86fa6', lime: '#9bc53d', orange: '#f08c3a',
  // people
  skin: '#e2b590', skinDeep: '#c48e62', hair: '#1c1612', shoe: '#2d3238',
  // laminate desk + N2 steel tint
  desk: '#dcd6cb', steel: '#c3ced6',
};

const hexToRgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbToHex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

/** Lighter (mix to white) and darker (scale) steps around a base. */
function ramp(hex) {
  const c = hexToRgb(hex);
  const out = [];
  for (const k of [0.55, 0.3]) out.push(rgbToHex(c.map((v) => v + (255 - v) * k)));
  out.push(hex);
  for (const k of [0.84, 0.68, 0.53, 0.4]) out.push(rgbToHex(c.map((v) => v * k)));
  return out;
}

const NEUTRAL = new Set(['white', 'ink', 'n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9']);
const list = [];
for (const [k, v] of Object.entries(C)) {
  if (NEUTRAL.has(k)) list.push(v);
  else list.push(...ramp(v));
}
export const PALETTE_HEX = [...new Set(list)];

export const PALETTE_RGB = PALETTE_HEX.map((hex) => hexToRgb(hex).map((v) => v / 255));

export const P = new Set(PALETTE_HEX);

/** Lot colour keys, cycled by lot number. */
export const LOT_HUES = ['coral', 'violet', 'teal', 'pink', 'lime', 'orange'];
