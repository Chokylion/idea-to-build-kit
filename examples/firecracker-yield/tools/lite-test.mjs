// Whole-room test without a browser: the real game worker and the real phone network code, both run in Node
// (tools/node-host.mjs). Light enough to run when the machine has no memory to spare for headless browsers.
//   node tools/lite-test.mjs                                          local server, 60 phones
//   BASE=https://kaizen-cny-games.vercel.app N=100 node tools/lite-test.mjs
//   RAMP=0   everyone scans at the same moment        HEDGE=0  phones do not open a second try beside a slow one
//   WAIT=340 sit in the lobby past the 5-minute cut, then play          PLAY=30  seconds of play measured
//   OUT=lite-burst.json   where the result goes in shots/ (default lite.json, "none" = do not save)
import fs from 'node:fs'; import path from 'node:path';
import { boot } from './node-host.mjs';
const root = path.resolve(import.meta.dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let BASE = process.env.BASE, dev = null;
if (!BASE) { dev = await (await import('./dev-server.mjs')).start(0); BASE = dev.url; }
if (!BASE.endsWith('/')) BASE += '/';
const N = +(process.env.N || 60), RAMP = +(process.env.RAMP ?? 15), WAIT = +(process.env.WAIT || 8), PLAY = +(process.env.PLAY || 30);
const HEDGE = process.env.HEDGE === undefined ? undefined : +process.env.HEDGE, WATCH = Math.min(N, 8), TAU = Math.PI * 2;
const q = (a, f) => a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))] : -1;

const h = boot(BASE, `?dur=${PLAY + 30}`), { P, Net } = h, GN = P.GN;
const hostMax = { late: 0, tick: 0, buf: 0 }; let hostSec = { late: 0, tick: 0 };
h.on(m => { if (m.t === 'net') { for (const k of ['late', 'tick', 'buf']) hostMax[k] = Math.max(hostMax[k], m[k] || 0); hostSec.late = Math.max(hostSec.late, m.late || 0); hostSec.tick = Math.max(hostSec.tick, m.tick || 0); } });
h.start();
if (!await h.ready()) { console.log('the big screen could not open the room on', BASE); process.exit(1); }
const code = h.code();
console.log(`room ${code} on ${BASE} · ${N} phones arriving over ${RAMP} s · second try after ${HEDGE === undefined ? 1200 : HEDGE} ms${HEDGE === 0 ? ' (off)' : ''}`);

// ---- phones: the page's own network code (Net.join), the same hello / roster / refresh / steering rules as play.html
const DEPTS = ['IE', 'QA', 'PCB', 'IT', 'HR', 'TPE', 'TSDA', 'FAC', 'EHS', 'GTC'], phones = [], big = [];
const seen = { boxMsgs: 0, boxesMax: 0, lasers: 0, b: 0, w: 0, l: 0, x: 0 };      // what the phones were told about mystery boxes (the first phone's own pickups, everyone's laser shots)
function moveNow(p) { if (p.swapping) return; p.swapping = true; (async () => { try { for (let i = 0; i < 5; i++) { if (await p.link.refresh()) break; await sleep(300 + Math.random() * 400); } } catch { } p.swapping = false; })(); }
function phone(i) {
  const p = { i, name: 'N' + String(i + 1).padStart(3, '0'), k: 'lite-' + i + '-' + Math.random().toString(36).slice(2), t0: performance.now(), joinedAt: 0, you: null, gotYou: false, world: P.newWorld(),
    frames: 0, bytes: 0, last: 0, gaps: [], quiet: 0, rtts: [], rtt5: [], rtt: 0, rttS: 0, sent: -1, lastSend: 0, msgs: 0, want: null, pred: P.Predictor(), swapping: false, jitter: Math.random() * 20, measure: false, rosAsk: 0, sendQ: [], seenIn: 0 };
  phones.push(p);
  const hello = () => { clearTimeout(p.helloT); p.link.send('hi' + JSON.stringify({ v: P.VERSION, k: p.k, name: p.name, dept: DEPTS[i % DEPTS.length] })); p.helloT = setTimeout(() => { if (p.link.isOpen() && !p.gotYou && !p.stop) hello(); }, 1500); };
  const askRoster = () => { const now = performance.now(); if (now - p.rosAsk > 1000) { p.rosAsk = now; p.link.send('r'); } };
  p.link = Net.join(code, {
    onOpen() { p.gotYou = false; if (!p.openAt) p.openAt = performance.now(); hello(); },
    onDown() { p.gotYou = false; },
    onMsg(m) {
      if (m.t === 'you') { p.gotYou = true; p.you = m; if (!p.joinedAt) p.joinedAt = performance.now(); }
      else if (m.t === 'who') { p.gotYou = false; hello(); }
      else if (m.t === 'mv') moveNow(p);
      else if (m.t === 'ro') P.applyRoster(p.world, m);
      else if (m.t === 'rd') { if (!P.applyDelta(p.world, m)) askRoster(); }
      else if (m.t === 'bx') { seen.boxMsgs++; seen.boxesMax = Math.max(seen.boxesMax, m.b.length); }
      else if (m.t === 'lz') seen.lasers++;
      else if (m.t === 'pw' && p.you && m.id === p.you.id) {
        seen[m.k] = (seen[m.k] || 0) + 1; const now = performance.now();
        if (m.k === 'b') p.pred.boost(now - p.rttS, now - p.rttS + m.ms);                 // as play.html does: the boost began one round trip before the news of it
        else if (m.k === 'l') setTimeout(() => { if (p.link.isOpen()) p.link.send('f'); }, 300 + Math.random() * 900);      // a person taps FIRE a moment later
      }
      else if (m.t === 'pg') { p.rtt = Math.max(1, Math.round(performance.now() - m.p)); p.rtt5.push(p.rtt); if (p.rtt5.length > 5) p.rtt5.shift(); p.rttS = q(p.rtt5, 0.5); p.rttLo = Math.min(...p.rtt5); if (p.measure) p.rtts.push(p.rtt); }
    },
    onFrame(ab) {
      const now = performance.now();
      if (p.last) { const g = now - p.last; p.quiet = Math.max(p.quiet, g); if (p.measure) { p.gaps.push(g); if (g > 350) big.push([now, g]); } }
      if (p.measure) { p.frames++; p.bytes += ab.byteLength; } p.last = now;
      const before = p.world.phase; P.decode(ab, p.world, now);
      if (p.world.phase !== before) { p.pred.reset(); p.sent = -1; }
      if (p.world.stale > 5) askRoster();
    },
  }, { hedge: HEDGE });
}
// fingers: the first few phones draw squares (sharp quarter turns, the hard case for drawing yourself ahead of the
// network), the rest go round in circles of different sizes
setInterval(() => {
  const now = performance.now();
  for (const p of phones) {
    if (!p.gotYou || !p.link.isOpen()) continue;
    p.want = p.i < WATCH ? ((Math.floor(now / 1200) + p.i) % 4) * Math.PI / 2 : (now / 1000 * (0.7 + (p.i % 7) * 0.12) + p.i) % TAU;
    const b = Math.round(p.want * 40.5845) & 255, diff = Math.min((b - p.sent) & 255, (p.sent - b) & 255), since = now - p.lastSend;
    if (p.sent < 0 || (diff >= 12 && since >= 45) || (diff >= 3 && since >= 120) || since > 700) { p.link.send('i' + b); p.sent = b; p.lastSend = now; p.pred.sent(now, b / 40.5845); if (p.i < WATCH) p.sendQ.push(now); if (p.measure) p.msgs++; }
  }
}, 45);
let pingN = 0; setInterval(() => { const play = h.phase() === 'play' || h.phase() === 'count'; if (play || pingN++ % 2 === 0) for (const p of phones) if (p.gotYou && p.link.isOpen()) p.link.send('p' + Math.round(performance.now()) + ',' + p.rtt); }, 1000);
setInterval(() => { for (const p of phones) if (p.gotYou && !p.swapping && (p.world.phase === 0 || p.world.phase === 3) && (p.link.age() > 70 + p.jitter || p.link.hostAge() > 105)) moveNow(p); }, 4000);
// this script's own stalls would look like network gaps (and the game runs in this process too), so watch the loop
let loopLag = 0, lagSec = 0, lastBeat = performance.now(); setInterval(() => { const n = performance.now(), l = n - lastBeat - 20; loopLag = Math.max(loopLag, l); lagSec = Math.max(lagSec, l); lastBeat = n; }, 20);

// ---- how well does a phone draw itself? compare what it would draw with where the game really has the player
// "Really has" = where the game puts the player once everything the phone has sent by then has taken effect. That is
// later than now by the trip up to the big screen (measured here: the game notes when each steering message arrives)
// plus the wait for its next step.
const G = h.peek('({ pl, GX, GY, CELL })'), truth = new Map(), samples = [], ups = [];
const oldDraw = (base, want, now) => { let { x, y, a } = base; const T = Math.min(0.35, (now - base.t) / 1000), s = 1 / 120; for (let t = 0; t < T; t += s) { if (want !== null) { const d = ((want - a + Math.PI * 3) % TAU) - Math.PI; a += Math.max(-P.TURN * s, Math.min(P.TURN * s, d)); } x += Math.cos(a) * P.SPEED * s; y += Math.sin(a) * P.SPEED * s; } return { x, y }; };
// the game's own positions, taken at every step it makes (the worker tells the page, here: us)
h.on(m => {
  if (m.t !== 'st' || h.phase() !== 'play') return; const now = performance.now(), b = m.b;
  for (let i = 0; i < WATCH; i++) { const p = phones[i]; if (!p || !p.you) continue; for (let o = 0, W = m.w || 9; o < b.length; o += W) if (b[o] === p.you.id) { let r = truth.get(i); if (!r) truth.set(i, r = []); r.push([now, (b[o + 1] - G.GX) / G.CELL, (b[o + 2] - G.GY) / G.CELL, b[o + 4]]); break; } }
});
setInterval(() => {
  if (h.phase() !== 'play') return; const now = performance.now();
  for (let i = 0; i < WATCH; i++) {
    const p = phones[i]; if (!p || !p.you) continue;
    const hp = G.pl[p.you.id];
    if (hp && hp.lastIn && hp.lastIn !== p.seenIn) { p.seenIn = hp.lastIn; while (p.sendQ.length && hp.lastIn - p.sendQ[0] > 1500) p.sendQ.shift(); const at = p.sendQ.shift(); if (at !== undefined && hp.lastIn >= at) ups.push(hp.lastIn - at); }
    const me = p.world.players.get(p.you.id); if (!me || (me.f & 1) || p.world.phase !== 2 || !p.rttS) continue;
    const base = { x: me.x * GN, y: me.y * GN, a: me.a, t: me.t }, d = p.pred.at(base, me.t, Math.min(300, (p.rttS + p.rttLo) / 2 + 10), now), o = oldDraw({ ...base, t: p.last }, p.want, now);      // the old way went by the moment the frame arrived
    samples.push([i, now, p.rttS, d.x, d.y, o.x, o.y]);
  }
}, 16);
function drawnVsReal(shift) {
  const eNow = [], eOld = [], up = Math.round(q(ups, 0.5)), ahead = shift === undefined ? up + 8 : shift;
  for (const [i, t, rtt, nx, ny, ox, oy] of samples) {
    const r = truth.get(i), at = t + ahead; if (!r) continue;
    let k = r.findIndex(e => e[0] >= at); if (k < 1) continue;
    const a = r[k - 1], b = r[k]; if (a[3] || b[3] || Math.hypot(b[1] - a[1], b[2] - a[2]) > 1) continue;      // dead or just respawned
    const f = (at - a[0]) / Math.max(1, b[0] - a[0]), x = a[1] + (b[1] - a[1]) * f, y = a[2] + (b[2] - a[2]) * f;
    const dn = Math.hypot(nx - x, ny - y), dold = Math.hypot(ox - x, oy - y); if (dn > 6 && dold > 6) continue;   // a respawn in between
    eNow.push(dn); eOld.push(dold);
  }
  return { samples: eNow.length, upMs: up, nowMed: +q(eNow, 0.5).toFixed(2), nowP95: +q(eNow, 0.95).toFixed(2), beforeMed: +q(eOld, 0.5).toFixed(2), beforeP95: +q(eOld, 0.95).toFixed(2) };
}

// ---- 1. everybody joins
const tJoin = performance.now();
for (let i = 0; i < N; i++) { phone(i); if (RAMP) await sleep(RAMP * 1000 / N); }
const jl = []; let jlag = 0; loopLag = 0;
for (const t0 = Date.now(); Date.now() - t0 < 90000 && phones.some(p => !p.joinedAt);) { await sleep(100); jlag = Math.max(jlag, loopLag); if ((Date.now() - t0) % 1000 < 100) { const n = h.last('net') || { inst: [] }; jl.push(Math.round((Date.now() - t0) / 1000) + 's ' + phones.filter(p => p.joinedAt).length + ' in, big screen on ' + n.inst.map(e => e.iid + ':' + e.peers).join(' ')); } }
if (process.env.TRACE) {
  const op = phones.filter(p => p.openAt).map(p => Math.round(p.openAt - p.t0)), ans = phones.filter(p => p.joinedAt && p.openAt).map(p => Math.round(p.joinedAt - p.openAt));
  console.log('  join trace · tester frozen at most ' + Math.round(jlag) + ' ms · room found (socket + hello): median ' + q(op, 0.5) + ' ms, 95% ' + q(op, 0.95) + ', slowest ' + Math.max(...op) + ' · then the answer to "hi": median ' + q(ans, 0.5) + ' ms, 95% ' + q(ans, 0.95) + ', slowest ' + Math.max(...ans) + ' · tries per phone: median ' + q(phones.map(p => p.link.tries), 0.5) + ', most ' + Math.max(...phones.map(p => p.link.tries)));
  console.log('  ' + jl.join(String.fromCharCode(10) + '  '));
  const slow = [...phones].sort((a, b) => b.joinedAt - b.t0 - (a.joinedAt - a.t0))[0]; console.log('  slowest phone log: ' + slow.link.log.slice(0, 14).map(l => { const i = l.indexOf(' '); return Math.round(+l.slice(0, i) - slow.t0) + 'ms ' + l.slice(i + 1, i + 60); }).join(' | '));
}
const jt = phones.filter(p => p.joinedAt).map(p => Math.round(p.joinedAt - p.t0));
const join = { joined: jt.length, allInS: +((Math.max(...phones.map(p => p.joinedAt || 0)) - tJoin) / 1000).toFixed(1), medianMs: q(jt, 0.5), p95Ms: q(jt, 0.95), slowestMs: Math.max(...jt), over3s: jt.filter(v => v > 3000).length,
  triesMax: Math.max(...phones.map(p => p.link.tries)), secondTries: phones.reduce((a, p) => a + p.link.hedges, 0), instances: (h.last('net') || { inst: [] }).inst.map(e => e.peers) };
console.log(`joined ${join.joined}/${N} · everyone in after ${join.allInS} s · time to get in: median ${join.medianMs} ms, 95% within ${join.p95Ms} ms, slowest ${join.slowestMs} ms, over 3 s: ${join.over3s} phones · second tries used ${join.secondTries} · server instances ${join.instances.length} (${join.instances.join('/')})`);

// ---- 2. wait in the lobby (long enough to pass the 5-minute cut when WAIT says so), 3. play
async function measure(secs, label) {
  for (const p of phones) { p.measure = true; p.frames = 0; p.bytes = 0; p.gaps = []; p.last = 0; p.quiet = 0; p.rtts = []; p.msgs = 0; }
  big.length = 0; loopLag = 0; hostMax.late = hostMax.tick = hostMax.buf = 0; const tl = [], t0 = performance.now(); let said = 0;
  while (performance.now() - t0 < secs * 1000) {
    await sleep(1000); tl.push({ at: (performance.now() - t0) / 1000, lag: lagSec, tick: hostSec.tick }); lagSec = 0; hostSec = { late: 0, tick: 0 };
    if (secs > 60 && performance.now() - said > 60000) { said = performance.now(); const n = h.last('net'); console.log(`  ${label} ${Math.round((performance.now() - t0) / 1000)} s · phones in ${phones.filter(p => p.gotYou && p.link.isOpen()).length}/${N} · big screen swaps ${n.swaps} drops ${n.drops} · phone swaps ${phones.reduce((a, p) => a + p.link.swaps, 0)} drops ${phones.reduce((a, p) => a + p.link.drops, 0)}`); }
  }
  for (const p of phones) p.measure = false;
  const groups = {}; for (const [at, g] of big) { const k = Math.round((at - t0) / 500) / 2; (groups[k] ||= []).push(g); }
  const cause = { tester: 0, neither: 0 };
  const stalls = Object.entries(groups).sort((a, b) => a[0] - b[0]).map(([k, a]) => { const near = tl.filter(s => s.at > +k - 0.3 && s.at <= +k + 2.2), lag = Math.round(Math.max(0, ...near.map(s => s.lag))); if (a.length >= N * 0.5) cause[lag >= 150 ? 'tester' : 'neither']++; return `${k}s: ${a.length} phones ~${Math.round(a.reduce((x, y) => x + y, 0) / a.length)} ms (tester frozen ${lag} ms)`; });
  const got = phones.filter(p => p.frames > 0), g = got.flatMap(p => p.gaps), pg = phones.flatMap(p => p.rtts), n = h.last('net');
  return { phones: got.length, fps: +(got.reduce((a, p) => a + p.frames, 0) / Math.max(1, got.length) / secs).toFixed(1), fpsMin: got.length ? +(Math.min(...got.map(p => p.frames)) / secs).toFixed(1) : 0,
    gapAvg: Math.round(g.reduce((a, b) => a + b, 0) / Math.max(1, g.length)), gapP99: Math.round(q(g, 0.99)), gapMax: Math.round(Math.max(0, ...g)), kbps: +(got.reduce((a, p) => a + p.bytes, 0) / Math.max(1, got.length) / secs / 1024).toFixed(1),
    steerPerSec: +(phones.reduce((a, p) => a + p.msgs, 0) / N / secs).toFixed(1), pingMed: q(pg, 0.5), pingP95: q(pg, 0.95), pingMax: Math.max(-1, ...pg), stalls: stalls.slice(0, 12), stallCause: cause,
    hostLateMs: hostMax.late, hostTickMaxMs: hostMax.tick, testerStallMs: Math.round(loopLag), bigScreen: { swaps: n.swaps, drops: n.drops, instances: n.inst.length }, phoneSwaps: phones.reduce((a, p) => a + p.link.swaps, 0), phoneDrops: phones.reduce((a, p) => a + p.link.drops, 0),
    stillIn: phones.filter(p => p.gotYou && p.link.isOpen()).length, quietMaxMs: Math.round(Math.max(0, ...phones.map(p => p.quiet))) };
}
const lobby = await measure(WAIT, 'lobby');
console.log('lobby:', JSON.stringify(lobby));
h.act('start');
for (const t0 = Date.now(); Date.now() - t0 < 30000 && h.phase() !== 'play';) await sleep(100);
samples.length = 0; truth.clear(); ups.length = 0; for (const p of phones) p.sendQ.length = 0;
const play = await measure(PLAY, 'play');
const synced = phones.filter(p => p.world.synced && p.world.phase === 2).length, drawn = drawnVsReal();
console.log('play :', JSON.stringify(play));
// SCAN=1: against the game's position how many ms from now does each way of drawing fit best? (shows how far ahead of or behind the game clock the phone draws you)
if (process.env.SCAN) console.log('fit by time shift (ms: now / old way):', [-40, -20, 0, 20, 40, 60, 80, 100, 120, 140].map(d => { const r = drawnVsReal(d); return d + ': ' + r.nowMed + ' / ' + r.beforeMed; }).join('  '));
console.log(`drawn vs real position of your own player, ${drawn.samples} samples from ${WATCH} phones (a message takes ${drawn.upMs} ms up to the big screen): now ${drawn.nowMed} dies typical (95%: ${drawn.nowP95}) · the old way ${drawn.beforeMed} (95%: ${drawn.beforeP95})`);
h.act('stop'); const tEnd = performance.now(); let endMs = -1;
for (const t0 = Date.now(); Date.now() - t0 < 5000;) { await sleep(50); if (phones.every(p => p.world.phase === 3)) { endMs = Math.round(performance.now() - tEnd); break; } }
const ended = phones.filter(p => p.world.phase === 3).length, caps = h.peek('pl').filter(p => p && !p.bot && p.caps > 0).length, items = { ...h.peek('itemStats') };
console.log('mystery boxes: ' + JSON.stringify(items) + ' · told to the phones: ' + JSON.stringify(seen));

const want = N <= 100 ? 15 : N <= 160 ? 12 : 10;
const checks = [
  { name: `all ${N} phones got in`, pass: join.joined === N, info: `median ${join.medianMs} ms · slowest ${join.slowestMs} ms` },
  { name: `after ${WAIT} s in the lobby everyone is still in the room`, pass: lobby.stillIn === N, info: `${lobby.stillIn}/${N} · phone swaps ${lobby.phoneSwaps} · phone drops ${lobby.phoneDrops} · big screen swaps ${lobby.bigScreen.swaps} drops ${lobby.bigScreen.drops} · longest silence ${lobby.quietMaxMs} ms` },
  { name: `every phone gets its ${want} frames a second in the round`, pass: play.phones === N && play.fpsMin >= want * 0.85, info: `${play.fps} average · ${play.fpsMin} for the slowest phone` },
  { name: 'every phone has the whole map and sees the round end', pass: synced === N && ended === N, info: `map ${synced}/${N} · end screen ${ended}/${N}${endMs >= 0 ? ' within ' + endMs + ' ms' : ''}` },
  { name: 'no stall of the whole room that this script did not cause itself', pass: play.stallCause.neither === 0, info: `tester's own ${play.stallCause.tester} · unexplained ${play.stallCause.neither}` },
  { name: 'nobody dropped during the round', pass: play.phoneDrops === lobby.phoneDrops && play.stillIn === N, info: `drops in the round ${play.phoneDrops - lobby.phoneDrops}` },
  // On a line with almost no delay both ways are within a few hundredths of a die (the measuring itself is that coarse);
  // the difference shows from about 60 ms ping up, which is every real phone.
  { name: 'the phone draws its own player where the game will have it (within 0.35 die; closer than the old way from 60 ms ping up)', pass: drawn.samples > 50 && drawn.nowMed <= 0.35 && (play.pingMed < 60 || drawn.nowMed < drawn.beforeMed), info: `${drawn.nowMed} vs ${drawn.beforeMed} dies at ping ${play.pingMed} ms` },
  { name: 'people steering themselves capture land', pass: caps >= N * 0.5, info: `${caps}/${N}` },
  // (a short round with few pickups can miss a kind by chance, so all three kinds are only required from 15 pickups up)
  { name: 'mystery boxes appear, get picked up, and every kind of item comes out', pass: items.boxes > 0 && seen.boxesMax > 0 && items.b + items.w + items.l > 0 && (items.b + items.w + items.l < 15 || (items.b > 0 && items.w > 0 && items.l > 0)), info: `${items.boxes} boxes · boost ${items.b} · wide trail ${items.w} · laser ${items.l}` },
  { name: 'lasers are fired and the phones are told', pass: items.shots > 0 && seen.lasers >= items.shots * N * 0.9, info: `${items.shots} shots · ${items.laserKills} hits · ${items.mults} kills gave a multiplier` },
];
for (const c of checks) console.log((c.pass ? 'PASS ' : 'FAIL ') + c.name + ' · ' + c.info);
console.log(`${checks.filter(c => c.pass).length}/${checks.length} passed`);
const OUT = process.env.OUT || 'lite.json';
if (OUT !== 'none') fs.writeFileSync(path.join(root, 'shots', OUT), JSON.stringify({ base: BASE, n: N, ramp: RAMP, wait: WAIT, playS: PLAY, hedge: HEDGE === undefined ? 1200 : HEDGE, join, lobby, play, drawn, items, checks, when: new Date().toISOString() }, null, 1));
for (const p of phones) { p.stop = true; clearTimeout(p.helloT); p.link.close(); }
h.close(); dev && dev.close();
setTimeout(() => process.exit(checks.every(c => c.pass) ? 0 : 1), 300);
