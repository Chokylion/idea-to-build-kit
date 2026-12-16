// Shared by the game worker, the phones and the admin page: constants, the roster and the compact state frames.
// The big screen sends ONE frame to everybody (not one per phone); each phone keeps the whole map and draws its own view.
// Traffic grows with players x phones, so everything here is small: 4 bytes per player per frame, only the map cells
// that changed, and the list of who is in the room is sent as changes, not as a whole list every time.
(function () {
  const G = typeof window !== 'undefined' ? window : self;      // also runs inside the game worker
  const VERSION = 3;                                            // phones and big screen must speak the same version
  const GN = 80, CELLS = GN * GN, TAU = Math.PI * 2;
  const TEAMS = [
    { name: 'ทีมมังกร', en: 'DRAGON', zh: '龙', color: '#FF4D5E', rgb: [255, 77, 94] },
    { name: 'ทีมทอง', en: 'GOLD', zh: '金', color: '#F7C431', rgb: [247, 196, 49] },
    { name: 'ทีมหยก', en: 'JADE', zh: '玉', color: '#25D199', rgb: [37, 209, 153] },
    { name: 'ทีมคราม', en: 'INDIGO', zh: '蓝', color: '#55A8FF', rgb: [85, 168, 255] },
  ];
  const DEPTS = ['TSDA', 'TPE', 'Operation', 'PCB', 'QA', 'IE', 'GR', 'PLANNING', 'SUPPLY CHAIN', 'PMO', 'CSR', 'SHIPPING', 'GTC',
    'ACCOUNT', 'PROCUREMENT', 'FINANCE', 'SEC', 'EHS', 'FAC', 'IT', 'FA LAB', 'Rel Lab', 'FRITZ', 'Secretary', 'HR', 'อื่นๆ'];
  const AVATARS = ['🏮', '🧨', '🧧', '🍊', '🐉', '🦁', '🥟', '🎋', '🥮', '🍡', '🐲', '🎆'];
  const PH = { lobby: 0, count: 1, play: 2, end: 3 }, PHN = ['lobby', 'count', 'play', 'end'];
  const SPEED = 6.5, TURN = 7.5;            // cells per second, radians per second (the phone predicts with the same numbers)
  // Mystery boxes. b = boost (faster), w = wide (a trail three dies wide), l = laser (held, then fired), x = score multiplier after a kill
  const ITEM = { boostX: 1.6, boostS: 4, wideS: 7, laserHoldS: 6, laserLen: 9, multS: 15, multMax: 5 };
  // names are compared without case, extra spaces or look-alike width forms
  const norm = s => String(s || '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
  const clean = (s, n) => String(s || '').normalize('NFKC').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // ------------------------------------------------------------------ frames
  // header  u8 kind (1 = changes only, 2 = whole map)  u8 phase  u16 seq  u16 time (1/10 s)  u16 zone radius (cells*256)
  //         u8 roster version  u8 players  u8 frames a second (the rhythm these frames are sent in)
  // player  u32 = x (12 bits) | y (12 bits) | angle (7 bits) | flag (1 bit), in roster order (ascending id), so no id is sent.
  //         x, y: 0..4095 across the wafer grid (play) or the lobby room. flag: dead (play) / phone offline (lobby).
  // own     kind 2: u16 runs, (u8 value, u8 length)…  covering all cells      kind 1: u16 runs, (u16 start, u8 length, u8 value)…
  // trail   u16 n, (u16 cell, u8 owner id + 1, 0 = cleared)…                 kind 2 lists every trail cell
  // values on the wire: own 0 = off the wafer, 1 = empty, 2..5 = team 1..4
  function Encoder() {
    const sOwn = new Uint8Array(CELLS), sTrail = new Uint8Array(CELLS);
    let seq = 0, buf = new Uint8Array(48000), dv = new DataView(buf.buffer);
    // st: { phase, time, zone, rv, n, x, y (0..1), a (radians), f (0/1) as typed arrays, own:Int8Array(-1..4)|null, trail:Int16Array|null }
    return function encode(st, full) {
      let o = 0; const n = st.n;
      buf[o++] = full ? 2 : 1; buf[o++] = st.phase;
      seq = (seq + 1) & 65535; dv.setUint16(o, seq, true); o += 2;
      dv.setUint16(o, Math.max(0, Math.min(65535, Math.round(st.time * 10))), true); o += 2;
      dv.setUint16(o, Math.max(0, Math.min(65535, Math.round(st.zone * 256))), true); o += 2;
      buf[o++] = st.rv & 255; buf[o++] = n; buf[o++] = st.hz | 0;
      for (let i = 0; i < n; i++) {
        const x = Math.max(0, Math.min(4095, Math.round(st.x[i] * 4095))), y = Math.max(0, Math.min(4095, Math.round(st.y[i] * 4095)));
        const a = Math.round(((st.a[i] % TAU + TAU) % TAU) / TAU * 128) & 127;
        dv.setUint32(o, (x | (y << 12) | (a << 24) | ((st.f[i] & 1) << 31)) >>> 0, true); o += 4;
      }
      const own = st.own, trail = st.trail;
      if (!own) { dv.setUint16(o, 0, true); o += 2; dv.setUint16(o, 0, true); o += 2; return buf.slice(0, o); }
      const cnt = o; o += 2; let runs = 0;
      if (full) {
        for (let i = 0; i < CELLS;) { const v = own[i] + 1; let j = i + 1; while (j < CELLS && j - i < 255 && own[j] + 1 === v) j++; buf[o++] = v; buf[o++] = j - i; runs++; for (let k = i; k < j; k++) sOwn[k] = v; i = j; }
      } else {
        for (let i = 0; i < CELLS;) {
          const v = own[i] + 1; if (v === sOwn[i]) { i++; continue; }
          let j = i + 1; while (j < CELLS && j - i < 255 && own[j] + 1 === v && sOwn[j] !== v) j++;
          dv.setUint16(o, i, true); o += 2; buf[o++] = j - i; buf[o++] = v; runs++; for (let k = i; k < j; k++) sOwn[k] = v; i = j;
        }
      }
      dv.setUint16(cnt, runs, true);
      const tc = o; o += 2; let m = 0;
      for (let i = 0; i < CELLS; i++) {
        const v = trail[i] & 255;
        if (full ? v !== 0 : v !== sTrail[i]) { dv.setUint16(o, i, true); o += 2; buf[o++] = v; m++; }
        sTrail[i] = v;
      }
      dv.setUint16(tc, m, true);
      return buf.slice(0, o);
    };
  }

  // world: what a phone knows. ros: id -> {name, dept, team, bot, av}; ids: the roster order; players: id -> position
  function newWorld() { return { own: new Uint8Array(CELLS), trail: new Uint8Array(CELLS), players: new Map(), ros: new Map(), ids: [], rv: -1, synced: false, seq: -1, phase: 0, time: 0, zone: 0, mapV: 0, frames: 0, stale: 0, dt: 100, lastT: 0, clk: FrameClock() }; }
  // Frames leave the big screen in an even rhythm but do not arrive evenly: a phone network holds some back and then
  // hands over several at once. Taking "when it arrived" as "when it happened" makes everybody on the screen stop and
  // jump. So each frame gets the time it WOULD have arrived on an even line: its place in the rhythm, tied to this
  // phone's clock by the quickest arrivals. Returns that time (never later than now).
  function FrameClock() {
    let T = 0, off = 0, last = -1, lastHz = 0, m = Infinity, c = 0;
    return function (seq, hz, now) {
      const gap = (seq - last) & 65535;
      if (last < 0 || hz !== lastHz || gap === 0 || gap > 40) { T = now; off = 0; m = Infinity; c = 0; }      // the first frame, a new rhythm, or a long break: start from this arrival
      else {
        T += 1000 / hz * gap;
        let lateBy = now - (T + off);
        if (lateBy < 0) { off += lateBy; lateBy = 0; }                         // quicker than any before: this is the true rhythm
        m = Math.min(m, lateBy); if (++c >= 8) { off += m; m = Infinity; c = 0; }      // every one of the last 8 was late by at least m: the rhythm itself has moved
      }
      last = seq; lastHz = hz; return Math.min(now, T + off);
    };
  }
  // Where a player is at time rt on the phone's clock: between the frames it has, or, when rt is past the newest one
  // (the next frame is late), straight on from the newest at 'speed' dies a second for at most 0.35 s. Three frames are
  // kept because rt lies a little more than one frame back. Returns [x, y, heading], x and y in 0..1 of the grid.
  function where(p, rt, speed) {
    if (rt >= p.t) { const e = speed ? Math.min(350, rt - p.t) / 1000 * speed / GN : 0; return [p.x + Math.cos(p.a) * e, p.y + Math.sin(p.a) * e, p.a]; }
    let x0 = p.px, y0 = p.py, t0 = p.pt, a0 = p.pa, x1 = p.x, y1 = p.y, t1 = p.t, a1 = p.a;
    if (rt < p.pt) { x1 = x0; y1 = y0; t1 = t0; a1 = a0; x0 = p.ppx; y0 = p.ppy; t0 = p.ppt; }
    if (Math.abs(x1 - x0) + Math.abs(y1 - y0) > 4 / GN) return [x1, y1, a1];      // born again somewhere else: do not slide across the map
    const k = Math.max(0, (rt - t0) / Math.max(1, t1 - t0)); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, a0 + adiff(a1, a0) * k];
  }
  function setIds(w) { w.ids = [...w.ros.keys()].sort((a, b) => a - b); for (const id of [...w.players.keys()]) if (!w.ros.has(id)) w.players.delete(id); }
  const entry = r => ({ name: r[1], dept: r[2], team: r[3], bot: r[4], av: r[5] });
  // whole roster: { v, pl: [[id, name, dept, team, bot, av], …] }
  function applyRoster(w, m) { w.ros.clear(); for (const r of m.pl) w.ros.set(r[0], entry(r)); w.rv = m.v; w.stale = 0; setIds(w); }
  // changes: { v, from, add: [[…]], del: [id] }. Returns false when this phone missed an earlier change and needs the whole list.
  function applyDelta(w, m) {
    if (m.v === w.rv) return true;
    if (m.from !== w.rv) return false;
    for (const id of m.del || []) w.ros.delete(id);
    for (const r of m.add || []) w.ros.set(r[0], entry(r));
    w.rv = m.v; setIds(w); return true;
  }
  function decode(ab, w, now) {
    const b = new Uint8Array(ab), dv = new DataView(ab); let o = 0;
    const kind = b[o++]; const phase = b[o++]; const seq = dv.getUint16(o, true); o += 2;
    w.time = dv.getUint16(o, true) / 10; o += 2; w.zone = dv.getUint16(o, true) / 256; o += 2;
    const rv = b[o++], n = b[o++], hz = b[o++] || 10;
    if (phase !== w.phase) { w.players.clear(); w.phase = phase; }           // coordinates mean something else in another phase
    const tf = w.clk(seq, hz, now); w.dt = 1000 / hz; w.lastT = now;         // tf: this frame's place in the rhythm (see FrameClock), not the moment it happened to arrive
    if (rv === w.rv && n === w.ids.length) {
      w.stale = 0;
      for (let i = 0; i < n; i++) {
        const v = dv.getUint32(o, true); o += 4;
        const id = w.ids[i], x = (v & 4095) / 4095, y = ((v >>> 12) & 4095) / 4095, a = ((v >>> 24) & 127) / 128 * TAU, f = v >>> 31;
        let p = w.players.get(id);
        if (!p) { p = { id, x, y, a, f, px: x, py: y, pa: a, ppx: x, ppy: y, t: tf, pt: tf - w.dt, ppt: tf - 2 * w.dt }; w.players.set(id, p); }
        else { p.ppx = p.px; p.ppy = p.py; p.ppt = p.pt; p.px = p.x; p.py = p.y; p.pa = p.a; p.pt = p.t; p.x = x; p.y = y; p.a = a; p.f = f; p.t = tf; }
      }
    } else { o += n * 4; w.stale++; }                                         // roster not caught up yet: positions cannot be matched to people
    const gap = kind === 1 && seq !== ((w.seq + 1) & 65535);
    w.seq = seq; w.frames++;
    if (kind === 2) w.synced = true; else if (gap) w.synced = false;         // missed something: wait for the next whole map
    const runs = dv.getUint16(o, true); o += 2;
    if (kind === 2) {
      let c = 0; for (let r = 0; r < runs; r++) { const v = b[o++], len = b[o++]; w.own.fill(v, c, c + len); c += len; }
      w.trail.fill(0);
    } else if (w.synced) { for (let r = 0; r < runs; r++) { const s = dv.getUint16(o, true), len = b[o + 2], v = b[o + 3]; o += 4; w.own.fill(v, s, s + len); } }
    else o += runs * 4;
    const tn = dv.getUint16(o, true); o += 2;
    if (kind === 2 || w.synced) for (let i = 0; i < tn; i++) { w.trail[dv.getUint16(o, true)] = b[o + 2]; o += 3; }
    if ((runs || tn || kind === 2) && w.synced) w.mapV++;
    return kind;
  }

  // ------------------------------------------------------------------ steering, the same rule on both sides
  // The shortest way round from heading a to heading b, in -PI..PI, whatever size a has grown to. (A heading keeps
  // growing while someone draws circles; a plain % goes negative there and the player would turn the long way round.)
  function adiff(b, a) { let d = (b - a + Math.PI) % TAU; if (d < 0) d += TAU; return d - Math.PI; }
  // s: {x, y (cells), a}. hist: [[time sent (ms), heading], …] oldest first = the steering this phone SENT and when.
  // Moves s through the stretch t0..t1 of that history, in the big screen's own steps. fast: [from, to] = the stretch
  // (on the same clock) during which a boost is running.
  function replay(s, t0, t1, hist, fast) {
    let x = s.x, y = s.y, a = s.a, i = 0, want = null, t = t0;
    while (i < hist.length && hist[i][0] <= t) want = hist[i++][1];
    while (t < t1) {
      const end = i < hist.length && hist[i][0] < t1 ? hist[i][0] : t1;
      for (let left = end - t; left > 0.01; left -= 1000 / 60) {
        const h = Math.min(left, 1000 / 60) / 1000;
        if (want !== null) { const d = adiff(want, a), tr = TURN * h; a += d < -tr ? -tr : d > tr ? tr : d; }
        const at = end - left, v = fast && at >= fast[0] && at < fast[1] ? SPEED * ITEM.boostX : SPEED;
        x += Math.cos(a) * v * h; y += Math.sin(a) * v * h;
      }
      t = end; while (i < hist.length && hist[i][0] <= t) want = hist[i++][1];
    }
    return { x, y, a };
  }
  // A phone's own movement, predicted. What arrives from the big screen is already old: it shows the player before this
  // phone's last messages got there, so drawing it as it comes makes steering feel late by the whole round trip (0.1 s
  // on a good line, 0.4 s on a poor one). Instead the phone replays what it has sent on top of every state it gets: that
  // is where the big screen will put the player once those messages arrive. Steering answers at once on any connection.
  // The drawn position moves by the phone's own steering every frame and only leans toward each new answer, so a frame
  // that arrives early or late does not make the player twitch.
  function Predictor() {
    const hist = []; let d = null, fast = null;
    return {
      // A boost began: the big screen moves the player faster from 'from' to 'to'. Both are on the clock of "when this
      // phone sent things": the news of the boost arrives one trip late, and it started one trip after what the phone
      // had sent by then, so from = the moment the news arrived minus the round trip.
      boost(from, to) { fast = [from, to]; },
      sent(t, heading) { hist.push([t, heading]); while (hist.length > 2 && hist[1][0] < t - 1500) hist.shift(); },
      reset() { hist.length = 0; d = null; fast = null; },
      // base: the newest state from the big screen {x, y, a}, received at tBase. lag: the round trip in ms.
      at(base, tBase, lag, now) {
        const tg = replay(base, Math.max(tBase - lag, now - 700), now, hist, fast);
        if (!d || now - d.t > 400 || Math.hypot(tg.x - d.x, tg.y - d.y) > 2.5) d = { x: tg.x, y: tg.y, a: tg.a, t: now };
        else {
          const m = replay(d, d.t, now, hist, fast), k = 1 - Math.exp(-(now - d.t) * 0.006);
          d = { x: m.x + (tg.x - m.x) * k, y: m.y + (tg.y - m.y) * k, a: m.a + adiff(tg.a, m.a) * k, t: now };
        }
        return d;
      },
    };
  }

  G.P = { VERSION, GN, CELLS, TEAMS, DEPTS, AVATARS, PH, PHN, SPEED, TURN, ITEM, norm, clean, hash, Encoder, newWorld, decode, applyRoster, applyDelta, adiff, replay, Predictor, FrameClock, where };
})();
