/**
 * 2D design kit for the English version: the look of the owner's v3 deck (Barlow, ADI blue and navy,
 * pale panels, big numbers), drawn on one canvas each frame. One spacing unit (8 px), one corner
 * radius family, soft shadows, no outlines unless they carry meaning.
 * Every text is logged with its box for the reading check and the numbers audit (window.TEXTS).
 */
export const C = {
  blue: '#0067B9', navy: '#00325C', cyan: '#1B9CD0', green: '#179963', red: '#C81A28', amber: '#E09A00',
  ink: '#14212E', text: '#33414F', mute: '#66727E', faint: '#9EA1AE', line: '#DCE1E7', panel: '#F5F6F7',
  tint: '#E6F0F8', tint2: '#F1F6FB', paper: '#FFFFFF', greenTint: '#E4F4EC', redTint: '#FBE9EA', amberTint: '#FCF2DA', navyTint: '#DDE6EE',
};
export const FONT = 'Barlow, "Segoe UI", Arial, sans-serif';
const MONO = 'Consolas, "Cascadia Mono", "Courier New", monospace';
export const M = 120;                    // side margin
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
export const eo = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const seg = (t, a, b) => ss((t - a) / (b - a));
export const lin = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
/** In over [a, a+din], out over [b-dout, b]. */
export const fade = (t, a, b, din = 0.4, dout = 0.35) => ss((t - a) / din) * (1 - ss((t - (b - dout)) / dout));
/** Entrance: 0→1 with a small rise in px (returns [alpha, dy]). */
export const rise = (t, a, d = 0.5, px = 26) => { const k = eo(lin(t, a, a + d)); return [k, (1 - k) * px]; };

export function makeUI(canvas) {
  const c = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const texts = [], images = {};
  const ui = { c, W, H, texts, images };

  ui.begin = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); texts.length = 0; };
  ui.font = (size, weight = 400, mono = false) => `${weight} ${size}px ${mono ? MONO : FONT}`;
  ui.w = (str, size, weight = 400, track = 0) => { c.font = ui.font(size, weight); c.letterSpacing = track + 'px'; const w = c.measureText(str).width; c.letterSpacing = '0px'; return w; };

  const rr = (x, y, w, h, r) => {
    const q = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + q, y); c.lineTo(x + w - q, y); c.arcTo(x + w, y, x + w, y + q, q);
    c.lineTo(x + w, y + h - q); c.arcTo(x + w, y + h, x + w - q, y + h, q); c.lineTo(x + q, y + h);
    c.arcTo(x, y + h, x, y + h - q, q); c.lineTo(x, y + q); c.arcTo(x, y, x + q, y, q); c.closePath();
  };
  ui.rr = rr;
  const SH = { s: [0.07, 12, 3], m: [0.10, 28, 10], l: [0.16, 48, 18] };

  /** Rectangle / card. o: fill, r, stroke, lw, shadow ('s'|'m'|'l'), alpha. */
  ui.rect = (x, y, w, h, o = {}) => {
    const a = o.alpha ?? 1; if (a <= 0.003 || w <= 0 || h <= 0) return;
    c.save(); c.globalAlpha = a;
    if (o.shadow) { const s = SH[o.shadow]; c.shadowColor = `rgba(0,40,80,${s[0]})`; c.shadowBlur = s[1]; c.shadowOffsetY = s[2]; }
    rr(x, y, w, h, o.r ?? 0);
    if (o.fill !== null) { c.fillStyle = o.fill ?? C.paper; c.fill(); }
    c.shadowColor = 'transparent';
    if (o.stroke) { c.lineWidth = o.lw ?? 2; c.strokeStyle = o.stroke; c.stroke(); }
    c.restore();
  };
  ui.card = (x, y, w, h, o = {}) => ui.rect(x, y, w, h, { fill: C.paper, r: 20, shadow: 'm', ...o });
  ui.bg = (alpha = 1, color = C.paper) => { if (alpha <= 0.003) return; c.save(); c.globalAlpha = Math.min(1, alpha); c.fillStyle = color; c.fillRect(0, 0, W, H); c.restore(); };
  ui.circle = (x, y, r, o = {}) => {
    const a = o.alpha ?? 1; if (a <= 0.003) return;
    c.save(); c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    if (o.fill !== null) { c.fillStyle = o.fill ?? C.blue; c.fill(); }
    if (o.stroke) { c.lineWidth = o.lw ?? 2; c.strokeStyle = o.stroke; c.stroke(); }
    c.restore();
  };

  /**
   * Text; "\n" breaks lines. o: size, weight, color, align, alpha, lh, track (px), mono, base ('top' | 'middle'), log.
   * x, y = left/centre/right of the first line's top.
   */
  ui.text = (id, str, x, y, o = {}) => {
    const a = o.alpha ?? 1; if (a <= 0.003 || str === '' || str == null) return { w: 0, h: 0 };
    const size = o.size ?? 28, lines = String(str).split('\n'), lh = (o.lh ?? 1.28) * size;
    c.save(); c.globalAlpha = a; c.font = ui.font(size, o.weight ?? 400, o.mono); c.letterSpacing = (o.track ?? 0) + 'px';
    c.fillStyle = o.color ?? C.ink; c.textAlign = o.align ?? 'left'; c.textBaseline = 'middle';
    const top = o.base === 'middle' ? y - (lines.length * lh) / 2 : y;
    let wmax = 0;
    lines.forEach((ln, i) => { wmax = Math.max(wmax, c.measureText(ln).width); c.fillText(ln, x, top + lh * (i + 0.5) + size * 0.04); });
    c.restore();
    const x0 = o.align === 'center' ? x - wmax / 2 : o.align === 'right' ? x - wmax : x;
    if (id && a > 0.6 && o.log !== false) texts.push({ id, text: lines.join(' '), x0, y0: top, x1: x0 + wmax, y1: top + lines.length * lh });
    return { w: wmax, h: lines.length * lh, x0, y0: top };
  };
  /** Small caps label with tracking (section names, column heads). */
  ui.label = (id, str, x, y, o = {}) => ui.text(id, String(str).toUpperCase(), x, y, { size: 20, weight: 600, color: C.mute, track: 1.6, ...o });

  /** Pill. Anchor: left-middle (default), 'center' or 'right'. o: size, weight, fg, bg, padX, padY, r, alpha, shadow, dot. */
  ui.chip = (id, str, x, y, o = {}) => {
    const a = o.alpha ?? 1; if (a <= 0.003) return { w: 0, h: 0 };
    const size = o.size ?? 24, padX = o.padX ?? size * 0.7, padY = o.padY ?? size * 0.36, track = o.track ?? 0;
    const tw = ui.w(str, size, o.weight ?? 600, track), dot = o.dot ? size * 0.9 : 0;
    const w = tw + padX * 2 + dot, h = size * 1.28 + padY * 2;
    const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x, y0 = y - h / 2;
    ui.rect(x0, y0, w, h, { fill: o.bg ?? C.tint, r: o.r ?? h / 2, alpha: a, shadow: o.shadow, stroke: o.stroke, lw: o.lw });
    if (o.dot) ui.circle(x0 + padX + size * 0.25, y, size * 0.25, { fill: o.dot, alpha: a });
    ui.text(id, str, x0 + padX + dot, y0 + padY, { size, weight: o.weight ?? 600, color: o.fg ?? C.navy, alpha: a, track });
    return { w, h, x0, y0 };
  };

  /** Numbered circle. */
  ui.badge = (n, x, y, o = {}) => {
    const a = o.alpha ?? 1, r = o.r ?? 22; if (a <= 0.003) return;
    ui.circle(x, y, r, { fill: o.fill ?? C.blue, alpha: a });
    ui.text(null, String(n), x, y - r * 0.62, { size: r * 1.05, weight: 700, color: o.fg ?? C.paper, align: 'center', alpha: a });
  };

  /** Chevron step (deck slide 5). notch = left notch depth (0 for the first). */
  ui.chev = (x, y, w, h, o = {}) => {
    const a = o.alpha ?? 1; if (a <= 0.003) return;
    const p = o.point ?? h * 0.42, n = o.notch ?? p;
    c.save(); c.globalAlpha = a; c.beginPath();
    c.moveTo(x, y); c.lineTo(x + w - p, y); c.lineTo(x + w, y + h / 2); c.lineTo(x + w - p, y + h); c.lineTo(x, y + h);
    if (n > 0) c.lineTo(x + n, y + h / 2);
    c.closePath(); c.fillStyle = o.fill ?? C.blue; c.fill(); c.restore();
  };

  ui.line = (pts, o = {}) => {
    const a = o.alpha ?? 1; if (a <= 0.003 || pts.length < 2) return;
    c.save(); c.globalAlpha = a; c.strokeStyle = o.color ?? C.navy; c.lineWidth = o.lw ?? 3; c.lineCap = o.cap ?? 'round'; c.lineJoin = 'round';
    if (o.dash) c.setLineDash(o.dash);
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.restore();
  };
  /** Arrow drawn on with k = 0..1. */
  ui.arrow = (x0, y0, x1, y1, o = {}) => {
    const a = o.alpha ?? 1, k = o.k ?? 1; if (a <= 0.003 || k <= 0.01) return;
    const ex = lerp(x0, x1, k), ey = lerp(y0, y1, k), ang = Math.atan2(y1 - y0, x1 - x0), s = o.head ?? 14;
    ui.line([[x0, y0], [ex - Math.cos(ang) * s * 0.7, ey - Math.sin(ang) * s * 0.7]], o);
    c.save(); c.globalAlpha = a; c.fillStyle = o.color ?? C.navy; c.beginPath();
    c.moveTo(ex, ey); c.lineTo(ex - Math.cos(ang - 0.45) * s, ey - Math.sin(ang - 0.45) * s); c.lineTo(ex - Math.cos(ang + 0.45) * s, ey - Math.sin(ang + 0.45) * s);
    c.closePath(); c.fill(); c.restore();
  };
  /** Highlight ring around a field; k draws it on. */
  ui.ring = (x, y, w, h, o = {}) => {
    const a = o.alpha ?? 1, k = o.k ?? 1; if (a <= 0.003 || k <= 0.003) return;
    c.save(); c.globalAlpha = a; c.strokeStyle = o.color ?? C.red; c.lineWidth = o.lw ?? 4; c.lineJoin = 'round';
    const pad = o.pad ?? 6; rr(x - pad, y - pad, w + pad * 2, h + pad * 2, o.r ?? 8);
    const per = 2 * (w + h + pad * 4); c.setLineDash([per * k, per]); c.stroke(); c.restore();
  };

  /** Image (or a crop of it). o: sx, sy, sw, sh, alpha, r. Returns a source-pixel → canvas mapper. */
  ui.img = (key, dx, dy, dw, dh, o = {}) => {
    const im = images[key], a = o.alpha ?? 1;
    const sx = o.sx ?? 0, sy = o.sy ?? 0, sw = o.sw ?? (im ? im.naturalWidth : 1), sh = o.sh ?? (im ? im.naturalHeight : 1);
    const map = (ix, iy) => [dx + ((ix - sx) / sw) * dw, dy + ((iy - sy) / sh) * dh];
    map.s = dw / sw;
    if (!im || a <= 0.003) return map;
    c.save(); c.globalAlpha = a;
    if (o.r) { rr(dx, dy, dw, dh, o.r); c.clip(); }
    c.imageSmoothingQuality = 'high'; c.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh); c.restore();
    return map;
  };
  ui.clip = (x, y, w, h, r, fn) => { c.save(); rr(x, y, w, h, r); c.clip(); fn(); c.restore(); };

  /** App window: pale title bar with three dots and a name; returns the content rectangle. */
  ui.window = (x, y, w, h, o = {}) => {
    const a = o.alpha ?? 1, bar = 52; if (a <= 0.003) return { x, y: y + bar, w, h: h - bar };
    ui.rect(x, y, w, h, { fill: C.paper, r: 18, shadow: 'l', alpha: a });
    ui.clip(x, y, w, h, 18, () => ui.rect(x, y, w, bar, { fill: o.dark ? '#1C2733' : '#EEF2F6', alpha: a }));
    for (let i = 0; i < 3; i++) ui.circle(x + 28 + i * 24, y + bar / 2, 7, { fill: o.dark ? '#42505E' : '#CBD3DB', alpha: a });
    if (o.title) ui.text(o.id ?? null, o.title, x + 112, y + 11, { size: 24, weight: 600, color: o.dark ? '#D5DEE7' : C.text, alpha: a });
    return { x, y: y + bar, w, h: h - bar };
  };

  /** Simple line icons, drawn in a box of side s centred at x, y. */
  ui.icon = (name, x, y, s, o = {}) => {
    const a = o.alpha ?? 1; if (a <= 0.003) return;
    const col = o.color ?? C.navy, u = s / 24;
    c.save(); c.globalAlpha = a; c.translate(x - s / 2, y - s / 2); c.scale(u, u);
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = o.lw ?? 2; c.lineCap = 'round'; c.lineJoin = 'round';
    const P = (d) => c.stroke(new Path2D(d)), F = (d) => c.fill(new Path2D(d));
    if (name === 'user') { P('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'); P('M4 21c0-4 3.6-6 8-6s8 2 8 6'); }
    else if (name === 'monitor') { P('M3 4h18v12H3z'); P('M8 20h8M12 16v4'); }
    else if (name === 'clock') { P('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'); P('M12 7v5l3.5 2'); }
    else if (name === 'cart') { P('M3 5h3l2 10h10'); P('M8 9h12v4H8z'); F('M10 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'); }
    else if (name === 'doc') { P('M6 3h9l4 4v14H6z'); P('M15 3v4h4M9 12h7M9 16h7'); }
    else if (name === 'check') { P('M4 12.5l5 5L20 6.5'); }
    else if (name === 'x') { P('M6 6l12 12M18 6L6 18'); }
    else if (name === 'chip') { P('M7 7h10v10H7z'); P('M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4'); }
    else if (name === 'box') { P('M4 8l8-4 8 4v9l-8 4-8-4z'); P('M4 8l8 4 8-4M12 12v9'); }
    else if (name === 'search') { P('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z'); P('M15.5 15.5L21 21'); }
    else if (name === 'layers') { P('M12 3l9 5-9 5-9-5z'); P('M3 13l9 5 9-5M3 17l9 5 9-5'); }
    else if (name === 'brain') { P('M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 0V7a3 3 0 0 0-3-3z'); P('M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 0'); }
    else if (name === 'pause') { P('M9 5v14M15 5v14'); }
    c.restore();
  };

  /**
   * Subtitle: one line, bottom centre, white on a navy pill, the same place in every scene.
   * It is kept out of ui.texts (the reading check is for on-screen text; subtitles follow the voice);
   * the piece on screen is in ui.sub for the audit. With check = true the overlay under the pill is
   * measured before the pill is drawn: ui.sub.dev = how far those pixels are from one flat colour.
   */
  const SUB = { cy: 1023, size: 36, padX: 30, h: 62, margin: 8 };
  ui.sub = null;
  ui.subtitle = (str, alpha, check) => {
    ui.sub = null;
    if (!str || alpha <= 0.003) return;
    const w = Math.ceil(ui.w(str, SUB.size, 500)) + SUB.padX * 2, x0 = Math.round(W / 2 - w / 2), y0 = SUB.cy - SUB.h / 2;
    let dev = null;
    if (check) {
      const m = SUB.margin, X = Math.max(0, x0 - m), Y = y0 - m, d = c.getImageData(X, Y, Math.min(W - X, w + 2 * m), SUB.h + 2 * m).data;
      const lo = [255, 255, 255, 255], hi = [0, 0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 4; j++) {      // colour weighted by its opacity: what the eye would see
        const v = j < 3 ? (d[i + j] * d[i + 3]) / 255 : d[i + 3]; if (v < lo[j]) lo[j] = v; if (v > hi[j]) hi[j] = v;
      }
      dev = Math.round(Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], hi[3] - lo[3]));
    }
    ui.rect(x0, y0, w, SUB.h, { fill: C.navy, r: 16, alpha: alpha * 0.94 });
    ui.text(null, str, W / 2, y0 + (SUB.h - SUB.size * 1.28) / 2, { size: SUB.size, weight: 500, color: C.paper, align: 'center', alpha, log: false });
    ui.sub = { text: str, x0, y0, x1: x0 + w, y1: y0 + SUB.h, alpha: +alpha.toFixed(3), dev };
  };

  return ui;
}

export function loadImages(ui, map) {
  return Promise.all(Object.entries(map).map(([k, src]) => new Promise((res) => {
    const im = new Image(); im.onload = () => { ui.images[k] = im; res(); }; im.onerror = () => res(); im.src = src;
  })));
}
