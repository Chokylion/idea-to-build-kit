// FIRECRACKER YIELD — the game itself: rules, clock and networking of one room.
// It runs in a Worker of the big-screen page (yield-online.html), on its own thread. Whatever the page is busy drawing,
// the round still steps 60 times a second and the phones still get their frames on time; the page only draws what this
// worker tells it. Phones send a steering angle; this sends everybody one compact frame (see proto.js).
importScripts('proto.js', 'net.js');

const Q = new URLSearchParams(location.search);
const CX = 700, CY = 520, R0 = 470, R1 = 230, CELL = 12, GN = P.GN, GX = CX - GN * CELL / 2, GY = CY - GN * CELL / 2;
const TEAMS = P.TEAMS, SPEED = P.SPEED * CELL, TURN = P.TURN, MAXP = 200, GOLD2 = '#FFD86B', TAU = Math.PI * 2;
const NAMES = ('ต้น ปุ้ม แบงค์ เจ ฟ้า มิ้นท์ บอส กอล์ฟ ปอนด์ ฝน นัท เบียร์ ตาล โอ๊ต เมย์ แพร ปาล์ม ไอซ์ ' +
  'บีม ภูมิ เฟิร์น อาร์ม แนน ตูน กิ๊ฟ จูน ป๊อป เก่ง หนิง โบ๊ท ออม พลอย ต่าย บุ๋ม เอิร์ธ ไผ่ ฟลุ๊ค นุ่น ' +
  'กาย เติ้ล อั้ม เอ็ม โม่ง น้ำ แจ๊ค ปิง หมิว โจ้ ส้ม ติ๊ก กบ ปู แป้ง ดิว ฮง เล็ก จ๊ะ ชมพู่ ก้อง ซัน').split(' ');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + (b - a) * Math.random();
const idx = (i, j) => j * GN + i;
const cellOf = (x, y) => [Math.floor((x - GX) / CELL), Math.floor((y - GY) / CELL)];
const cellC = (i, j) => [GX + i * CELL + CELL / 2, GY + j * CELL + CELL / 2];

let saved = null, net = null, code = '', DUR = 150, locked = false, FW = 1456, FH = 808;
let phase = 'lobby', clock = 0, winner = null, R = R0, own = null, trail = null, sc = null;
const pl = [], byToken = new Map(), byPeer = new Map(), admins = new Set();
let order = [], rosterV = 0, sentRoster = new Map(), rosterDirty = true, rosterAt = 0;      // order: the players as the phones know them
let needKey = true, keyAt = 0, sendAt = 0, scoreAt = 0, saveAt = 0, adsAt = 0, netAt = 0, mapTick = 0, lastHi = 0, lastMove = 0, crowdUntil = 0;
let simHz = 0, simN = 0, simT = performance.now(), lastBusy = performance.now(), asleep = false, starting = false;
const IDLE_MS = (+Q.get('idle') || 30) * 60000;
const encode = P.Encoder();
let fx = [];                                             // things for the page to show: feed lines, bursts, fireworks
// Mystery boxes on the wafer (numbers in P.ITEM): drive over one and get a boost, a wide trail or a laser.
const IT = P.ITEM; let itemsOn = Q.get('items') !== '0', boxes = [], boxAt = 0, boxDirty = true, frenzy = false;
const itemStats = { boxes: 0, b: 0, w: 0, l: 0, shots: 0, laserKills: 0, mults: 0 };      // counted for the tests
const active = () => pl.filter(p => p && !p.left);
const humans = () => pl.filter(p => p && !p.left && !p.bot);
const online = () => pl.filter(p => p && !p.left && !p.bot && p.on);
const log = parts => fx.push(['log', parts]);
const burst = (x, y, color, n, sp, life) => fx.push(['burst', x, y, color, n, sp, life]);
const post = (m, tr) => self.postMessage(m, tr || []);

onmessage = e => {
  const m = e.data;
  if (m.t === 'init') init(m);
  else if (m.t === 'act') act(m.c, m.m || {});
  else if (m.t === 'size') { FW = m.FW; FH = m.FH; rosterDirty = true; }
};

function init(m) {
  saved = m.saved; code = saved.code; FW = m.FW || FW; FH = m.FH || FH;
  DUR = clamp(+(Q.get('dur') || saved.dur || 150), 20, 180);
  resetBoard();
  for (const r of saved.roster || []) {                  // the people who were here before the big screen was refreshed
    if (pl.some(o => o && P.norm(o.name) === P.norm(r[0]))) continue;
    const p = mkPlayer(r[0], r[1], r[2] & 3, false); p.token = r[3]; p.av = r[4] | 0; p.awaySince = performance.now(); byToken.set(p.token, p);
  }
  if (+Q.get('bots')) addBots(+Q.get('bots'));
  net = Net.host(code, saved.key, {
    onReady() { code = net.code; rosterDirty = true; needKey = true; netAt = 0; persist(); },
    onTaken(c) { code = c; netAt = 0; persist(); },
    // a connection to a server instance came up: phones already waiting there that we do not know must introduce themselves
    onConn(iid, peers) { for (const n of peers) if (!byPeer.has(iid + ':' + n)) net.to(iid + ':' + n, { t: 'who' }); needKey = true; },
    onLeave(n) {
      admins.delete(n);
      const p = byPeer.get(n); byPeer.delete(n);
      if (p && p.peer === n) { p.peer = null; p.on = false; p.lmove = false; p.awaySince = performance.now(); }
    },
    onMsg,
  });
  setPhase('lobby');
  setInterval(tick, 16);
}

// ---------- messages from phones ----------
function onMsg(n, s) {
  const c = s.charCodeAt(0), p = byPeer.get(n);
  if (c === 105) { if (p) { p.want = (+s.slice(1) & 255) / 40.5845; p.lmove = true; p.lastIn = lastMove = performance.now(); } }            // i<angle>: steer
  else if (c === 115) { if (p) p.lmove = false; }                                                                                         // s: stop (lobby)
  else if (c === 102) { if (p && p.laser > 0) p.fire = true; }                                                                            // f: fire the laser I am holding
  else if (c === 112) {                                                                                                                  // p<time>,<last ping>: ping
    const k = s.indexOf(','); net.to(n, { t: 'pg', p: +(k < 0 ? s.slice(1) : s.slice(1, k)) });
    if (p && k > 0) p.rtt = clamp(+s.slice(k + 1) || 0, 0, 5000);
  }
  else if (c === 101) { if (p && phase === 'lobby' && p.emote <= 0) { p.emote = 1; lastMove = performance.now(); fx.push(['lfx', p.lx, p.ly, TEAMS[p.team].color, 16]); net.all({ t: 'em', id: p.id }); } }   // e: say hello
  else if (c === 114) { net.to(n, rosterMsg()); }                                                                                        // r: send me the whole roster
  else if (c === 120) {                                                                                                                  // x: leave / change name
    if (p && !p.bot) { byPeer.delete(n); p.peer = null; p.on = false; if (phase === 'lobby' || phase === 'end') { p.left = true; if (p.token) { byToken.delete(p.token); p.token = null; } rosterDirty = true; } }
  }
  else if (c === 104) { try { hi(n, JSON.parse(s.slice(2))); } catch { } }
  else if (c === 97) { try { admin(n, JSON.parse(s.slice(2))); } catch { } }
}
const youMsg = p => ({ t: 'you', id: p.id, team: p.team, name: p.name, dept: p.dept, av: p.av, caps: p.caps, cuts: p.cuts });

// A phone introduces itself: {v: protocol, k: its saved key, name, dept}. Names are unique in the room.
function hi(n, m) {
  const token = String(m.k || '').slice(0, 40), name = P.clean(m.name, 14), dept = P.clean(m.dept, 16) || 'อื่นๆ';
  if (performance.now() - lastHi < 400) {                                           // two people within half a second: a crowd is scanning
    if (performance.now() > crowdUntil && phase === 'lobby') { net.pace = 250; net.look(); }      // start looking for more server instances this instant
    crowdUntil = performance.now() + 4000;
  }
  lastHi = performance.now();
  if (m.v !== P.VERSION) return net.to(n, { t: 'no', why: 'old' });       // a page from before an update: it has to reload
  if (!token || !name) return net.to(n, { t: 'no', why: 'name' });
  let p = byToken.get(token);
  const key = P.norm(name), other = pl.find(o => o && !o.left && o !== p && P.norm(o.name) === key);
  if (other) {
    // same name + same department and that phone is gone: this is the same person coming back without their saved key
    if (!p && !other.bot && !other.on && other.dept === dept) { byToken.delete(other.token); other.token = token; byToken.set(token, other); p = other; }
    else return net.to(n, { t: 'no', why: 'taken', name });
  }
  if (!p || p.left) {
    if (locked && !p) return net.to(n, { t: 'no', why: 'locked' });
    if (active().length >= MAXP) return net.to(n, { t: 'no', why: 'full' });
    if (p) { p.left = false; p.name = name; p.dept = dept; }
    else { p = mkPlayer(name, dept, pickTeam(), false); p.token = token; byToken.set(token, p); }
    log([[name, TEAMS[p.team].color], [' เข้าห้อง → ', 'rgba(255,230,190,0.7)', 400], [TEAMS[p.team].name, TEAMS[p.team].color]]);
    fx.push(['lfx', p.lx, p.ly, TEAMS[p.team].color, 26]); if (phase === 'lobby') fx.push(['shell', TEAMS[p.team].rgb]);
    if (phase === 'play' || phase === 'count') respawn(p);
    rosterDirty = true;
  } else if (p.name !== name || p.dept !== dept) { p.name = name; p.dept = dept; rosterDirty = true; }
  if (p.peer !== null && p.peer !== n) byPeer.delete(p.peer);
  p.peer = n; p.on = true; p.awaySince = 0; byPeer.set(n, p);
  if (rosterDirty) flushRoster();                         // the others hear about the newcomer as a small change…
  net.to(n, youMsg(p)); net.to(n, rosterMsg());            // …and the newcomer gets the whole list
  if (boxes.length) net.to(n, boxMsg());
  needKey = true;
}

function mkPlayer(name, dept, team, bot) {
  let id = pl.findIndex(p => p && p.left && !p.tr.length && !order.includes(p)); if (id < 0) id = pl.length;       // reuse a free slot: ids stay below 255
  const old = pl[id]; if (old && old.token) byToken.delete(old.token);
  const p = { id, name, dept, team, bot, token: null, peer: null, on: bot, left: false, av: P.hash(name) % P.AVATARS.length,
    x: CX, y: CY, a: 0, want: null, dead: 0, tr: [], wps: [], caps: 0, cuts: 0, think: 0, hunt: null, lastIn: 0, awaySince: 0, rtt: 0,
    lx: rnd(90, FW - 90), ly: rnd(90, FH - 130), lvx: 0, lvy: 0, lmove: false, emote: 0, bt: 0,
    boost: 0, wide: 0, laser: 0, fire: false, mult: 1, multT: 0 };      // seconds left of a boost / wide trail / before a held laser fires by itself; score multiplier and its seconds left
  pl[id] = p; rosterDirty = true; return p;
}
function teamCounts() { const c = [0, 0, 0, 0]; for (const p of active()) c[p.team]++; return c; }
function pickTeam() { const c = teamCounts(), m = Math.min(...c), ks = [0, 1, 2, 3].filter(k => c[k] === m); return ks[Math.floor(Math.random() * ks.length)]; }
function shuffleTeams() {
  const a = active(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const o = Math.floor(Math.random() * 4);
  a.forEach((p, i) => { p.team = (i + o) % 4; if (p.peer !== null) net.to(p.peer, youMsg(p)); fx.push(['lfx', p.lx, p.ly, TEAMS[p.team].color, 8]); });
  log([['🎲 สุ่มทีมใหม่ ', GOLD2], `${a.length} คน หาร 4`]); rosterDirty = true; rosterAt = 0;
}
function addBots(n) {
  for (let i = 0; i < n && active().length < MAXP; i++) {
    let nm, k = 0; do { nm = NAMES[Math.floor(Math.random() * NAMES.length)] + (k++ > 3 ? k : '') + ' 🤖'; } while (pl.some(o => o && !o.left && o.name === nm));
    mkPlayer(nm, 'BOT', pickTeam(), true);
  }
}
function removePlayer(p, why) {
  for (const q of p.tr) trail[q] = 0; p.tr = []; p.left = true; p.on = false;
  if (p.peer !== null) { net.to(p.peer, { t: 'no', why }); const n = p.peer; setTimeout(() => net.kick(n), 150); byPeer.delete(p.peer); p.peer = null; }
  if (p.token) { byToken.delete(p.token); p.token = null; }
  rosterDirty = true;
}

// ---------- who is in the room, as the phones know it ----------
const rosterEntry = p => [p.id, p.name, p.dept, p.team, p.bot ? 1 : 0, p.av];
const rosterMeta = () => ({ code, dur: DUR, lock: locked, fa: +(FW / FH).toFixed(3) });
const rosterMsg = () => ({ t: 'ro', v: rosterV, pl: order.map(rosterEntry), ...rosterMeta() });
// Tell everyone what changed (a few dozen bytes) instead of the whole list (kilobytes) every time someone joins.
function flushRoster() {
  rosterDirty = false; rosterAt = performance.now();
  const next = active().sort((a, b) => a.id - b.id), now = new Map(), add = [], del = [];
  for (const p of next) { const e = rosterEntry(p), s = JSON.stringify(e); now.set(p.id, s); if (sentRoster.get(p.id) !== s) add.push(e); }
  for (const id of sentRoster.keys()) if (!now.has(id)) del.push(id);
  const from = rosterV; rosterV = (rosterV + 1) & 255; order = next; sentRoster = now;
  if (net) net.all({ t: 'rd', v: rosterV, from, add, del, ...rosterMeta() });
  post({ t: 'ro', list: order.map(p => [p.id, p.name, p.dept, p.team, p.bot ? 1 : 0, p.av, p.caps, p.cuts]), ...rosterMeta() });
  if (rosterAt - saveAt > 800) persist();
}
function persist() { saveAt = performance.now(); post({ t: 'save', code, dur: DUR, roster: humans().map(p => [p.name, p.dept, p.team, p.token, p.av]) }); }

// ---------- board ----------
function resetBoard() {
  own = new Int8Array(GN * GN); trail = new Int16Array(GN * GN); R = R0;
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const [x, y] = cellC(i, j); own[idx(i, j)] = Math.hypot(x - CX, y - CY) < R0 ? 0 : -1; }
  sc = null;
}
function setPhase(ph) {
  phase = ph; needKey = true; sendAt = 0;      // the phones hear about a new phase at once, not at the next slow lobby / results frame
  if (ph !== 'play' && ph !== 'count' && boxes.length) { boxes = []; boxDirty = true; }
  // In the lobby: look for server instances often and keep our connections young. During a round: still look (so a phone
  // that reconnects finds us) but leave working connections alone; they were renewed just before the round started.
  const idle = ph === 'lobby' || ph === 'end';
  if (net) { net.pace = idle ? 2000 : 7000; net.minSwap = idle ? 45 : 250; }
  const m = { t: 'phase', ph, dur: DUR };
  if (ph === 'end') { m.sc = sc.map(s => [s.k, +s.pct.toFixed(2)]); m.top = active().sort((a, b) => b.caps - a.caps).slice(0, 5).map(p => [p.id, p.caps]); }
  post(m); postMap();
}
// Every player gets their own small patch of team colour at a random place, spread out over the wafer.
function startRound() {
  resetBoard(); winner = null; fx.push(['clear']);
  if (rosterDirty) flushRoster();
  const act = active(); for (let i = act.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [act[i], act[j]] = [act[j], act[i]]; }
  let live = 0; for (let q = 0; q < GN * GN; q++) if (own[q] === 0) live++;
  const pr = clamp(Math.sqrt(0.14 * live / (Math.max(1, act.length) * Math.PI)), 1.6, 5), pts = [];
  for (const p of act) {
    let best = null, bd = -1;
    for (let k = 0; k < 16; k++) {
      const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * (R0 - 96 - pr * CELL), x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d;
      let md = 1e9; for (const s of pts) md = Math.min(md, Math.hypot(x - s[0], y - s[1]));
      if (md > bd) { bd = md; best = [x, y]; }
    }
    pts.push(best);
    const [ci, cj] = cellOf(best[0], best[1]); [p.x, p.y] = cellC(ci, cj);
    const rr = Math.ceil(pr);
    for (let j = cj - rr; j <= cj + rr; j++) for (let i = ci - rr; i <= ci + rr; i++) {
      if (i < 0 || j < 0 || i >= GN || j >= GN) continue;
      const q = idx(i, j), d = Math.hypot(i - ci, j - cj);
      if (own[q] >= 0 && d <= pr && (own[q] === 0 || d < 1.5)) own[q] = p.team + 1;
    }
    p.a = Math.atan2(CY - p.y, CX - p.x) + rnd(-0.9, 0.9); p.want = null; p.dead = 0; p.tr = []; p.wps = []; p.caps = 0; p.cuts = 0; p.hunt = null; p.lastIn = 0;
    p.boost = p.wide = p.laser = 0; p.fire = false; p.mult = 1; p.multT = 0;
    if (p.peer !== null) net.to(p.peer, youMsg(p));        // scores back to zero on the phone too
  }
  boxes = []; boxAt = 0; boxDirty = true; frenzy = false;
  clock = 0; setPhase('count');
  log([['🧨 เริ่มรอบใหม่ ', GOLD2], `${act.length} คน · คนจริง ${humans().length}`]);
}
function toLobby() { winner = null; resetBoard(); for (const p of active()) { p.dead = 0; p.tr = []; p.lmove = false; } setPhase('lobby'); }
function endRound() {
  clock = 0; sc = scores(); winner = sc[0];
  log([['🏆 ', GOLD2], [winner.name, winner.color], [` ชนะ! Yield ${winner.pct.toFixed(1)}%`, GOLD2]]);
  for (let n = 0; n < 6; n++) burst(CX + rnd(-300, 300), CY + rnd(-250, 250), n % 2 ? GOLD2 : winner.color, 60, 320, 1.6);
  fx.push(['win', winner.k]);
  setPhase('end'); scoreAt = 0;
}

// ---------- one simulation step, 60 a second ----------
function step(dt) {
  const now = performance.now();
  // people who closed the page: drop them from the lobby after a minute (their slot is kept during a round)
  if (phase === 'lobby' || phase === 'end') for (const p of pl) if (p && !p.bot && !p.left && !p.on && p.awaySince && now - p.awaySince > 60000) {
    p.left = true; if (p.token) { byToken.delete(p.token); p.token = null; } rosterDirty = true;
    log([[p.name, TEAMS[p.team].color], [' ออกจากห้อง', 'rgba(255,230,190,0.6)', 400]]);
  }
  if (phase !== 'lobby' || byPeer.size) lastBusy = now;
  else if (now - lastBusy > IDLE_MS && !asleep) { asleep = true; net.close(); persist(); post({ t: 'nap' }); }   // nobody for half an hour: stop using the server
  if (phase === 'lobby') return lobbyStep(dt);
  if (phase === 'count') { clock += dt; if (clock >= 4) { clock = 0; setPhase('play'); } return; }
  if (phase === 'end') { clock += dt; return; }
  clock += dt; const t = clock;
  if (t > DUR) return endRound();
  const nr = t < 30 ? R0 : lerp(R0, R1, clamp((t - 30) / Math.max(20, DUR - 35), 0, 1));
  if (nr < R - 1) {
    R = nr;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const q = idx(i, j); if (own[q] >= 0) { const [x, y] = cellC(i, j); if (Math.hypot(x - CX, y - CY) > R) { own[q] = -1; trail[q] = 0; } } }
    if (boxes.some(b => own[b.q] < 0)) { boxes = boxes.filter(b => own[b.q] >= 0); boxDirty = true; }      // a box on a die that fell off the wafer goes with it
  }
  boxStep(dt, t);
  if (Math.abs(t - 30) < dt / 2) log([['⚠ ', '#ff6b6b'], ['Edge exclusion ขยาย! ', '#ff6b6b'], 'die ขอบ wafer เริ่มหาย']);
  for (const p of pl) {
    if (!p || p.left) continue;
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) respawn(p); continue; }
    // a bot, someone whose phone dropped, or someone who never touched the screen: steer for them
    const auto = p.bot || (!p.on && now - p.awaySince > 3000) || (p.want === null && t > 5);
    if (auto) brain(p, dt);
    else if (p.want !== null) { const d = P.adiff(p.want, p.a), tr = TURN * dt; p.a += clamp(d, -tr, tr); }      // the same rule the phone predicts with (proto.js)
    // what came out of a mystery box runs down
    if (p.boost > 0) p.boost -= dt; if (p.wide > 0) p.wide -= dt;
    if (p.multT > 0) { p.multT -= dt; if (p.multT <= 0) p.mult = 1; }
    const sp = p.boost > 0 ? SPEED * IT.boostX : SPEED;      // (the phone predicts a boost with the same factor, proto.js)
    p.x += Math.cos(p.a) * sp * dt; p.y += Math.sin(p.a) * sp * dt;
    const i = Math.floor((p.x - GX) / CELL), j = Math.floor((p.y - GY) / CELL);
    if (i < 0 || j < 0 || i >= GN || j >= GN || own[idx(i, j)] < 0) { kill(p, null); continue; }
    const q = idx(i, j), mine = own[q] === p.team + 1;
    if (trail[q] && trail[q] - 1 !== p.id) {
      const v = pl[trail[q] - 1];
      if (v && v.team !== p.team && !v.dead) kill(v, p);
    }
    if (mine) { if (p.tr.length) capture(p); }
    else {
      if (!trail[q]) { trail[q] = p.id + 1; p.tr.push(q); }
      if (p.wide > 0) widen(p, i, j);
    }
    if (boxes.length) pick(p);
    if (p.laser > 0) { p.laser -= dt; if (p.fire || p.laser <= 0 || (auto && beam(p).hit.size)) shoot(p); }
  }
}

// ---------- mystery boxes ----------
const boxMsg = () => ({ t: 'bx', b: boxes.map(b => b.q) });
// About one box for every five players, more in the last 25 seconds; a new one every second or two until there are enough.
function boxStep(dt, t) {
  if (!itemsOn || t < 2) return;
  if (!frenzy && DUR - t < 25) { frenzy = true; log([['🎁 ช่วงท้าย! ', GOLD2], 'กล่องสุ่มออกสองเท่า']); }
  const want = clamp(Math.round(active().length / 5), 3, 16) * (frenzy ? 2 : 1);
  boxAt -= dt; if (boxes.length >= want || boxAt > 0) return;
  boxAt = boxes.length < want / 2 ? 0.4 : frenzy ? 0.8 : 1.6;
  for (let k = 0; k < 12; k++) {
    const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * Math.max(20, R - 30), [i, j] = cellOf(CX + Math.cos(a) * d, CY + Math.sin(a) * d);
    if (i < 1 || j < 1 || i >= GN - 1 || j >= GN - 1) continue;
    const q = idx(i, j); if (own[q] < 0 || boxes.some(b => Math.abs(b.i - i) < 3 && Math.abs(b.j - j) < 3)) continue;
    const [x, y] = cellC(i, j); boxes.push({ q, i, j, x, y }); boxDirty = true; itemStats.boxes++; return;
  }
}
// Driving within a die and a bit of a box opens it.
function pick(p) {
  for (let k = 0; k < boxes.length; k++) {
    const b = boxes[k]; if (Math.abs(b.x - p.x) > CELL * 1.3 || Math.abs(b.y - p.y) > CELL * 1.3) continue;
    boxes.splice(k, 1); boxDirty = true;
    const r = Math.random(), kind = r < 0.36 ? 'b' : r < 0.7 ? 'w' : 'l'; let s;
    if (kind === 'b') s = p.boost = IT.boostS;
    else if (kind === 'w') s = p.wide = IT.wideS;
    else { s = p.laser = !p.bot && p.on ? IT.laserHoldS : rnd(2, 4); p.fire = false; }      // a person fires it with a tap; a bot fires when somebody is in its line; either way it goes off by itself in the end
    itemStats[kind]++;
    net.all({ t: 'pw', id: p.id, k: kind, ms: Math.round(s * 1000) });
    burst(p.x, p.y, GOLD2, 14, 170, 0.5);
    fx.push(['pop', p.x, p.y - 26, kind === 'b' ? '🚀 เร่ง!' : kind === 'w' ? '🖌 เส้นใหญ่!' : '⚡ เลเซอร์!', TEAMS[p.team].color, 20]);
    return;
  }
}
// A wide trail: the eight dies around the player are trail too, so the loop that gets closed is three dies thick.
function widen(p, i, j) {
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const ii = i + di, jj = j + dj; if ((!di && !dj) || ii < 0 || jj < 0 || ii >= GN || jj >= GN) continue;
    const n = idx(ii, jj); if (own[n] >= 0 && own[n] !== p.team + 1 && !trail[n]) { trail[n] = p.id + 1; p.tr.push(n); }
  }
}
// A short beam straight ahead. It cuts every enemy it touches, and every enemy whose trail it crosses.
function beam(p) {                              // who it would hit right now, and how far it reaches
  const L = IT.laserLen * CELL, dx = Math.cos(p.a), dy = Math.sin(p.a), hit = new Set(); let len = L;
  for (let s = CELL * 0.7; s <= L; s += CELL * 0.4) {
    const x = p.x + dx * s, y = p.y + dy * s, i = Math.floor((x - GX) / CELL), j = Math.floor((y - GY) / CELL);
    if (i < 0 || j < 0 || i >= GN || j >= GN || own[idx(i, j)] < 0) { len = s; break; }      // it stops at the edge of the wafer
    const t = trail[idx(i, j)];
    if (t && t - 1 !== p.id) { const v = pl[t - 1]; if (v && v.team !== p.team && !v.dead && !v.left) hit.add(v); }
    for (const o of order) if (!o.left && !o.dead && o.team !== p.team && Math.abs(o.x - x) < CELL && Math.abs(o.y - y) < CELL) hit.add(o);
  }
  return { hit, len, dx, dy };
}
function shoot(p) {
  p.laser = 0; p.fire = false; itemStats.shots++;
  const { hit, len, dx, dy } = beam(p);
  fx.push(['laser', p.x, p.y, p.x + dx * len, p.y + dy * len, TEAMS[p.team].rgb]);
  net.all({ t: 'lz', id: p.id, x: +((p.x - GX) / CELL).toFixed(2), y: +((p.y - GY) / CELL).toFixed(2), a: +p.a.toFixed(3), l: +(len / CELL).toFixed(1) });
  for (const v of hit) if (!v.dead) { itemStats.laserKills++; kill(v, p, true); }
}

// ---------- lobby: everyone walks their glass ball around the room from their phone ----------
const avR = () => Math.round(clamp(Math.sqrt(FW * FH * 0.2 / Math.max(1, order.length) / Math.PI), 30, 76) / 2) * 2;
function lobbyStep(dt) {
  const act = order, r = avR(), lab = r * 0.9; let moving = false;
  for (const p of act) {
    if (p.left) continue;
    if (p.bot) { p.bt -= dt; if (p.bt <= 0) { p.bt = rnd(1, 4); p.lmove = Math.random() < 0.5; p.want = Math.random() < 0.5 ? Math.atan2(FH * 0.45 - p.ly, FW / 2 - p.lx) + rnd(-1, 1) : Math.random() * TAU; if (Math.random() < 0.08) { p.emote = 1; net.all({ t: 'em', id: p.id }); } } }
    const k = Math.min(1, dt * 7);
    if (p.lmove && p.want !== null) { p.lvx += (Math.cos(p.want) * 320 - p.lvx) * k; p.lvy += (Math.sin(p.want) * 320 - p.lvy) * k; moving = true; }
    else { p.lvx -= p.lvx * Math.min(1, dt * 4); p.lvy -= p.lvy * Math.min(1, dt * 4); }
    p.lx += p.lvx * dt; p.ly += p.lvy * dt;
    if (p.lx < r + 8) { p.lx = r + 8; p.lvx = Math.abs(p.lvx) * 0.4; } if (p.lx > FW - r - 8) { p.lx = FW - r - 8; p.lvx = -Math.abs(p.lvx) * 0.4; }
    if (p.ly < r + 8) { p.ly = r + 8; p.lvy = Math.abs(p.lvy) * 0.4; } if (p.ly > FH - r - lab - 8) { p.ly = FH - r - lab - 8; p.lvy = -Math.abs(p.lvy) * 0.4; }
    if (p.emote > 0) p.emote -= dt * 1.3;
  }
  if (moving) lastMove = performance.now();
  // keep the balls apart; the name tag hangs below each one, so they need more room up-down than left-right
  const min = r * 2.25, ky = 0.72, n = act.length;
  for (let i = 0; i < n; i++) {
    const a = act[i]; if (a.left) continue;
    for (let j = i + 1; j < n; j++) {
      const b = act[j], dx = b.lx - a.lx; if (dx > min || dx < -min || b.left) continue;
      const dy = (b.ly - a.ly) * ky, d = Math.hypot(dx, dy);
      if (d < min) { const push = (min - d) * 0.5 * Math.min(1, dt * 30), ux = d > 0.01 ? dx / d : Math.cos(i * 2.4), uy = d > 0.01 ? dy / d : Math.sin(i * 2.4); a.lx -= ux * push; a.ly -= uy * push / ky; b.lx += ux * push; b.ly += uy * push / ky; }
    }
  }
}

// ---------- match rules: loop out, come home, cut enemy trails ----------
function scores() {
  const c = [0, 0, 0, 0]; let live = 0;
  for (let q = 0; q < GN * GN; q++) { if (own[q] >= 0) live++; if (own[q] > 0) c[own[q] - 1]++; }
  return TEAMS.map((tm, k) => ({ k, name: tm.name, zh: tm.zh, color: tm.color, pct: c[k] / Math.max(1, live) * 100 })).sort((a, b) => b.pct - a.pct);
}
const seen = new Uint8Array(GN * GN), stack = new Int32Array(GN * GN);
function capture(p) {
  const team = p.team + 1;
  for (const q of p.tr) { if (own[q] >= 0) own[q] = team; trail[q] = 0; }
  // flood from the border through everything that is not this team's; what the flood cannot reach is enclosed
  seen.fill(0); let sp = 0;
  for (let i = 0; i < GN; i++) for (const q of [idx(i, 0), idx(i, GN - 1), idx(0, i), idx(GN - 1, i)]) if (!seen[q] && own[q] !== team) { seen[q] = 1; stack[sp++] = q; }
  while (sp) {
    const q = stack[--sp], i = q % GN, j = (q / GN) | 0;
    if (i + 1 < GN) { const n = q + 1; if (!seen[n] && own[n] !== team) { seen[n] = 1; stack[sp++] = n; } }
    if (i > 0) { const n = q - 1; if (!seen[n] && own[n] !== team) { seen[n] = 1; stack[sp++] = n; } }
    if (j + 1 < GN) { const n = q + GN; if (!seen[n] && own[n] !== team) { seen[n] = 1; stack[sp++] = n; } }
    if (j > 0) { const n = q - GN; if (!seen[n] && own[n] !== team) { seen[n] = 1; stack[sp++] = n; } }
  }
  let gained = 0;
  for (let q = 0; q < GN * GN; q++) if (!seen[q] && own[q] >= 0 && own[q] !== team) { own[q] = team; gained++; if (trail[q]) { const v = pl[trail[q] - 1]; if (v && v.team !== p.team && !v.dead) kill(v, p); } }
  gained += p.tr.length; p.tr = []; p.wps = [];
  // The land goes to the team as it is; the player's own score counts it times their multiplier (see kill).
  const m = p.multT > 0 ? p.mult : 1, pts = gained * m; p.caps += pts;
  if (gained > 0 && p.peer !== null) net.to(p.peer, { t: 'ev', e: [['c', p.id, pts, m]] });      // only the person who did it needs to hear
  if (gained > 12) {
    burst(p.x, p.y, TEAMS[p.team].color, 34, 260, 1.1); burst(p.x, p.y, GOLD2, 20, 200, 0.9); burst(p.x, p.y, '#fff', 8, 120, 0.5);
    fx.push(['pop', p.x, p.y - 26, `+${pts} die` + (m > 1 ? ` ×${m}` : ''), TEAMS[p.team].color, 24]);
    if (gained > 40) fx.push(['shellAt', p.x, p.y, TEAMS[p.team].rgb]);
    log([[p.name, TEAMS[p.team].color], [' ยึด ', 'rgba(255,230,190,0.8)', 400], [`+${pts} die` + (m > 1 ? ` (×${m})` : ''), GOLD2], [`  ให้${TEAMS[p.team].name}`, 'rgba(255,230,190,0.6)', 400]]);
  }
}
function kill(v, by, laser) {
  for (const q of v.tr) trail[q] = 0; v.tr = []; v.wps = [];
  v.dead = 3; burst(v.x, v.y, TEAMS[v.team].color, 18, 180, 0.8); burst(v.x, v.y, '#fff', 8, 120, 0.8);
  v.boost = v.wide = v.laser = 0; v.fire = false; v.mult = 1; v.multT = 0;      // what came out of a box, and the multiplier, are lost with the life
  const ev = { t: 'ev', e: [['k', v.id, by ? by.id : -1, laser ? 1 : 0]] };
  if (v.peer !== null) net.to(v.peer, ev); if (by && by.peer !== null) net.to(by.peer, ev);
  if (by) {
    // Every kill multiplies what the killer captures for their own score: x2, then x3 … up to x5, for 15 s after the last kill.
    by.cuts++; by.mult = Math.min(IT.multMax, (by.multT > 0 ? by.mult : 1) + 1); by.multT = IT.multS; itemStats.mults++;
    net.all({ t: 'pw', id: by.id, k: 'x', n: by.mult, ms: IT.multS * 1000 });
    log([[by.name, TEAMS[by.team].color], [laser ? ' ⚡ยิง ' : ' ตัดหาง ', '#ff9aa5', 500], [v.name, TEAMS[v.team].color], [`  ปัง! ×${by.mult}`, 'rgba(255,230,190,0.6)', 400]]);
    fx.push(['pop', v.x, v.y - 22, 'ปัง!', '#fff', 28]); fx.push(['pop', by.x, by.y - 46, '×' + by.mult, GOLD2, by.bot ? 18 : 30]);
  }
  else log([[v.name, TEAMS[v.team].color], [' หลุดขอบ wafer', 'rgba(255,230,190,0.75)', 400]]);
}
function respawn(p) {
  const cells = [];
  for (let q = (Math.random() * 5) | 0; q < GN * GN; q += 5) if (own[q] === p.team + 1) { const [x, y] = cellC(q % GN, (q / GN) | 0); if (Math.hypot(x - CX, y - CY) < R - 36) cells.push(q); }
  if (cells.length) { const q = cells[(Math.random() * cells.length) | 0]; [p.x, p.y] = cellC(q % GN, (q / GN) | 0); }
  else {
    // the team has no land left inside the wafer: give this player a fresh small patch at a random spot
    const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * Math.max(30, R - 70); p.x = CX + Math.cos(a) * d; p.y = CY + Math.sin(a) * d;
    const [ci, cj] = cellOf(p.x, p.y);
    for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) if (i >= 0 && j >= 0 && i < GN && j < GN && own[idx(i, j)] >= 0 && Math.hypot(i - ci, j - cj) < 2.4) own[idx(i, j)] = p.team + 1;
  }
  p.a = Math.atan2(CY - p.y, CX - p.x) + rnd(-1, 1); p.dead = 0; p.tr = []; p.wps = []; p.hunt = null;
  if (p.want !== null) p.want = p.a;
}
// the bots, and the stand-in for a person whose phone dropped
function brain(p, dt) {
  const [i, j] = cellOf(p.x, p.y), inside = own[idx(i, j)] === p.team + 1;
  p.think -= dt;
  if (p.think <= 0) {
    p.think = 0.25; let best = null, bd = 55;
    for (const o of order) if (!o.left && !o.dead && o.team !== p.team && o.tr.length > 6 && Math.abs(o.x - p.x) < 400 && Math.random() < 0.5) {
      for (let k = 0; k < o.tr.length; k += 3) { const [x, y] = cellC(o.tr[k] % GN, (o.tr[k] / GN) | 0), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = [x, y]; } }
    }
    if (!best && boxes.length && Math.random() < 0.5) { let d0 = 110; for (const b of boxes) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < d0) { d0 = d; best = [b.x, b.y]; } } }      // a mystery box close by is worth a detour
    p.hunt = best;
    if (p.tr.length > 4) for (const o of order) if (!o.left && !o.dead && o.team !== p.team && Math.hypot(o.x - p.x, o.y - p.y) < 55 && Math.random() < 0.3) { p.wps = []; break; }
  }
  let tx, ty;
  if (p.hunt && p.tr.length < 30) [tx, ty] = p.hunt;
  else {
    if (!p.wps.length) {
      if (inside) {
        const a = Math.random() * TAU, L = rnd(50, 150), W = rnd(40, 120) * (Math.random() < 0.5 ? 1 : -1);
        const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
        const toC = Math.hypot(p.x - CX, p.y - CY) > R * 0.6 ? Math.atan2(CY - p.y, CX - p.x) : a;
        const ax = Math.cos(toC) * 0.7 + dx * 0.3, ay = Math.sin(toC) * 0.7 + dy * 0.3;
        p.wps = [[p.x + ax * L, p.y + ay * L], [p.x + ax * L + nx * W, p.y + ay * L + ny * W], [p.x + nx * W, p.y + ny * W], [p.x - ax * 15, p.y - ay * 15]];
      } else {
        let best = null, bd = 1e9;
        for (let q = 0; q < GN * GN; q += 3) if (own[q] === p.team + 1) { const [x, y] = cellC(q % GN, (q / GN) | 0), d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = [x, y]; } }
        p.wps = [best || [CX, CY]];
      }
    }
    [tx, ty] = p.wps[0];
    if (Math.hypot(tx - p.x, ty - p.y) < 10) p.wps.shift();
  }
  if (Math.hypot(p.x - CX, p.y - CY) > R - 30) { tx = CX; ty = CY; p.wps = []; }
  const want = Math.atan2(ty - p.y, tx - p.x), d = P.adiff(want, p.a), tr = 5 * dt;
  p.a += clamp(d, -tr, tr);
}

// ---------- what goes out to the phones ----------
let late = 0, bufMax = 0, tickMax = 0;      // health: worst lateness of a frame (ms), most bytes waiting, longest gap between two ticks
let fpX = new Float32Array(256), fpY = new Float32Array(256), fpA = new Float32Array(256), fpF = new Uint8Array(256);
function netTick(now) {
  if (!net || net.status !== 'ready') return;
  // How often: fewer players can afford more frames; a quiet lobby needs very few.
  const n = order.length;
  // (A player is 4 bytes, so 100 players 15 times a second is still only about 9 KB a second for each phone.)
  const hz = phase === 'lobby' ? (now - lastMove < 1200 ? 10 : 2) : phase === 'end' ? 1 : n <= 100 ? 15 : n <= 160 ? 12 : 10;
  // The step that comes closest to the moment a frame is due sends it, and the next one is due a fixed time after that
  // moment, not after this step: frames keep an even rhythm whatever the timer does (the phones glide between frames).
  const per = 1000 / hz;
  if (now - sendAt >= per - 8 && net.buffered() < 300000) {
    if (sendAt) late = Math.max(late, now - sendAt - per); bufMax = Math.max(bufMax, net.buffered());
    sendAt = now - sendAt > per * 1.5 ? now : sendAt + per;
    const lobby = phase === 'lobby', play = phase === 'play' || phase === 'count';
    const st = { phase: P.PH[phase], time: phase === 'play' ? DUR - clock : phase === 'count' ? Math.max(0, 3 - clock) : 0, zone: R / CELL, rv: rosterV, hz, n: phase === 'end' ? 0 : n, x: fpX, y: fpY, a: fpA, f: fpF, own: play ? own : null, trail: play ? trail : null };
    if (phase !== 'end') for (let i = 0; i < n; i++) {
      const p = order[i];
      if (lobby) { fpX[i] = p.lx / FW; fpY[i] = p.ly / FH; fpA[i] = 0; fpF[i] = p.left || !(p.on || p.bot) ? 1 : 0; }
      else { fpX[i] = (p.x - GX) / (GN * CELL); fpY[i] = (p.y - GY) / (GN * CELL); fpA[i] = p.a; fpF[i] = p.left || p.dead > 0 ? 1 : 0; }
    }
    const full = play && (needKey && now - keyAt > 350 || now - keyAt > 2000);
    if (full) { needKey = false; keyAt = now; }
    net.bcast(encode(st, full));
  }
  if (now - scoreAt > 1000 && phase !== 'lobby') {
    scoreAt = now; if (phase !== 'end') sc = scores();
    const pct = [0, 0, 0, 0]; sc.forEach(s => pct[s.k] = +s.pct.toFixed(1));
    net.all({ t: 'sc', pct, win: phase === 'end' && winner ? winner.k : -1 });
    post({ t: 'sc', pct, caps: order.filter(p => p.caps || p.cuts).map(p => [p.id, p.caps, p.cuts]) });
  }
  if (admins.size && now - adsAt > 1000) {
    adsAt = now; const m = adminState(), s = { t: 'as', s: order.map(p => [p.id, p.caps, p.cuts, p.on || p.bot ? 1 : 0, p.rtt | 0]) };
    for (const a of admins) { net.to(a, m); net.to(a, s); }
  }
}
function pingStats() {
  const a = []; for (const p of order) if (!p.bot && p.on && p.rtt) a.push(p.rtt);
  a.sort((x, y) => x - y); const q = f => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * f))] : 0;
  return { n: a.length, med: q(0.5), p95: q(0.95), max: a.length ? a[a.length - 1] : 0, slow: a.filter(v => v > 250).length };
}
const adminState = () => ({ t: 'ads', ph: phase, tl: phase === 'play' ? Math.ceil(DUR - clock) : 0, n: active().length, hu: humans().length, on: online().length, bots: active().length - humans().length,
  dur: DUR, lock: locked, items: itemsOn, code, tc: teamCounts(), relay: { inst: net.info(), swaps: net.swaps, drops: net.drops }, hz: simHz, ping: pingStats() });

// ---------- admin page commands (checked against this screen's PIN) ----------
let pinBad = 0, pinLock = 0;
function admin(n, m) {
  const now = performance.now();
  if (now < pinLock) return net.to(n, { t: 'adm', ok: 0, why: 'pin' });
  if (String(m.k) !== saved.pin) { if (++pinBad >= 8) { pinBad = 0; pinLock = now + 60000; } return net.to(n, { t: 'adm', ok: 0, why: 'pin' }); }
  if (!admins.has(n)) { admins.add(n); net.to(n, rosterMsg()); }
  const r = act(m.c, m); net.to(n, { t: 'adm', ok: 1, c: m.c, r }); net.to(n, adminState());
}
function act(c, m = {}) {
  if (c === 'hello') return 1;
  if (c === 'start' && phase === 'lobby') { if (!active().length) addBots(8); go(); }
  else if (c === 'stop' && (phase === 'play' || phase === 'count')) { if (phase === 'count') setPhase('play'); clock = DUR + 1; }
  else if (c === 'lobby' && phase === 'end') toLobby();
  else if (c === 'shuffle' && phase === 'lobby') shuffleTeams();
  else if (c === 'bots' && phase === 'lobby') addBots(clamp(+m.n || 4, 1, 100));
  else if (c === 'nobots' && phase === 'lobby') { for (const p of pl) if (p && p.bot && !p.left) { p.left = true; p.tr = []; } rosterDirty = true; }
  else if (c === 'kick') { const p = pl[+m.id]; if (p && !p.left) removePlayer(p, 'kicked'); }
  else if (c === 'move' && phase === 'lobby') { const p = pl[+m.id]; if (p && !p.left && m.team >= 0 && m.team < 4) { p.team = +m.team; if (p.peer !== null) net.to(p.peer, youMsg(p)); rosterDirty = true; rosterAt = 0; } }
  else if (c === 'dur') { DUR = clamp(+m.v || 150, 20, 180); rosterDirty = true; persist(); }
  else if (c === 'lock') { locked = !!m.v; rosterDirty = true; }
  else if (c === 'items') {                              // mystery boxes on / off (also mid-round)
    itemsOn = m.v === undefined ? !itemsOn : !!m.v; netAt = 0; if (!itemsOn && boxes.length) { boxes = []; boxDirty = true; }
    log([['🎁 กล่องสุ่ม: ', GOLD2], itemsOn ? 'เปิด' : 'ปิด']);
  }
  else if (c === 'reset' && phase === 'lobby') { for (const p of pl) if (p && !p.left) removePlayer(p, 'reset'); }
  else return 0;
  return 1;
}
// Before a round, make sure every connection it depends on is young enough to outlive it (they are cut at ~5 minutes):
// renew ours, and ask the phones on an instance we could not renew to move to a fresh one.
async function go() {
  if (starting) return; starting = true;
  try { const old = await net.freshen(90, 8); for (const iid of old) net.toInstance(iid, { t: 'mv' }); if (old.length) await new Promise(r => setTimeout(r, 1500)); } catch { }
  starting = false; if (phase === 'lobby') startRound();
}

// ---------- what the page needs to draw ----------
function postMap() { const o = own.slice(), t = trail.slice(); post({ t: 'map', own: o, trail: t }, [o.buffer, t.buffer]); }
let lastT = performance.now(), acc = 0;
function tick() {
  const now = performance.now(); tickMax = Math.max(tickMax, now - lastT); acc += Math.min(0.25, (now - lastT) / 1000); lastT = now;
  let n = 0; while (acc >= 1 / 60 && n < 10) { step(1 / 60); acc -= 1 / 60; n++; simN++; } if (n === 10) acc = 0;
  if (now - simT > 1000) { simHz = Math.round(simN * 1000 / (now - simT)); simN = 0; simT = now; }
  // While people arrive, look for new server instances more often; while a crowd arrives, much more often: the
  // platform starts several instances for a burst, and a phone that lands where we are not yet has to try again.
  if (net && phase === 'lobby') net.pace = now < crowdUntil ? 250 : now - lastHi < 20000 ? 700 : 2000;
  if (rosterDirty && now - rosterAt > 300) flushRoster();      // also when the server is not reached yet, so the page can show the room
  if (boxDirty) { boxDirty = false; const m = boxMsg(); if (net && net.status === 'ready') net.all(m); post(m); }      // the whole (short) list every time it changes
  netTick(now);
  if (now - netAt > 500 && net) { netAt = now; post({ t: 'net', status: net.status, code, inst: net.info(), swaps: net.swaps, drops: net.drops, ping: pingStats(), locked, dur: DUR, late: Math.round(late), buf: bufMax, tick: Math.round(tickMax), items: itemsOn }); late = 0; bufMax = 0; tickMax = 0; }
  if (!n) return;
  // positions for the page, every step; the map 30 times a second while it can change
  const act = order, W = 13, b = new Float32Array(act.length * W);
  for (let i = 0, o = 0; i < act.length; i++) {
    const p = act[i]; b[o++] = p.id; b[o++] = p.x; b[o++] = p.y; b[o++] = p.a; b[o++] = p.dead > 0 ? 1 : 0; b[o++] = p.lx; b[o++] = p.ly; b[o++] = p.emote; b[o++] = p.left ? 2 : p.on || p.bot ? 1 : 0;
    b[o++] = p.boost > 0 ? p.boost : 0; b[o++] = p.wide > 0 ? p.wide : 0; b[o++] = p.laser > 0 ? p.laser : 0; b[o++] = p.multT > 0 ? p.mult : 1;
  }
  post({ t: 'st', clock, R, hz: simHz, w: W, b }, [b.buffer]);
  if ((phase === 'play' || phase === 'count') && (mapTick++ & 1)) postMap();
  if (fx.length) { post({ t: 'fx', e: fx }); fx = []; }
}
