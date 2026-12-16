// Load test: a real big-screen page (headless Edge) + N fake phones (plain sockets speaking the phone protocol).
// Shows whether the room holds 60+ people: everyone joins, everyone gets 10 frames a second, the game keeps 60 steps a second.
//   node tools/loadtest.mjs                                  -> local server, 100 phones
//   BASE=https://kaizen-cny-games.vercel.app N=100 node tools/loadtest.mjs
//   RAMP=20  seconds over which the phones arrive (0 = all at once)   PLAY=30  seconds of play measured
//   IN=70    force a steering message every 70 ms from every phone (worst case); default: send like the real page
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const root = path.resolve(import.meta.dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let BASE = process.env.BASE, dev = null;
if (!BASE) { dev = await (await import('./dev-server.mjs')).start(0); BASE = dev.url; }
if (!BASE.endsWith('/')) BASE += '/';
const N = +(process.env.N || 100), RAMP = +(process.env.RAMP ?? 20), PLAY = +(process.env.PLAY || 30), IN = +(process.env.IN || 0);   // IN: force a steering message every IN ms; 0 = send like the real page does
const WS = BASE.replace(/^http/, 'ws') + 'api/room';

// ---- big screen in a real browser
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9300 + Math.floor(Math.random() * 600), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'edgeload-'));
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--mute-audio', '--window-size=1920,1080',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
let ver; for (let i = 0; i < 60 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
const cdp = new WebSocket(ver.webSocketDebuggerUrl); await new Promise(r => cdp.onopen = r);
let id = 0; const pend = new Map(), errs = [];
cdp.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pend.set(i, r); cdp.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: S } } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Runtime.enable', {}, S); await send('Page.enable', {}, S);
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);      // VIEW=640x360 HOSTQ='&q=2' = a big screen that costs this machine little
await send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: 1, mobile: false }, S);
await send('Page.navigate', { url: `${BASE}yield-online.html?fresh=1&dur=${PLAY + 30}${process.env.HOSTQ || ""}` }, S);
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true }, S)).result?.result?.value;
const until = async (expr, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(expr)) return true; } catch { } await sleep(250); } return false; };
if (!await until("window.__stat && __stat().includes('net=ready')", 40000)) { console.log('big screen could not open the room:', await ev('window.__stat&&__stat()')); process.exit(1); }
const code = await ev("__stat().split('room=')[1].split(' ')[0]");
console.log(`room ${code} on ${BASE} · ${N} fake phones arriving over ${RAMP} s`);

// ---- fake phones
const DEPTS = ['IE', 'QA', 'PCB', 'IT', 'HR', 'TPE', 'TSDA', 'FAC', 'EHS', 'GTC'];
const phones = [];
function phone(i) {
  const p = { i, name: 'L' + String(i + 1).padStart(3, '0'), k: 'load-' + i + '-' + Math.random().toString(36).slice(2), tries: 0, t0: Date.now(), joinedAt: 0, frames: 0, bytes: 0, last: 0, gaps: [], iid: null, ws: null, drops: 0, you: null };
  phones.push(p);
  const connect = () => {
    p.tries++;
    const w = new WebSocket(`${WS}?room=${code}`); w.binaryType = 'arraybuffer'; let mine = false, gone = false;      // gone: no room on that instance, already trying again (as the page does)
    w.onmessage = e => {
      const d = e.data;
      if (typeof d !== 'string') { const now = Date.now(); if (p.measure) { if (p.last) { p.gaps.push(now - p.last); p.onGap && p.onGap(now - p.last, now); } p.frames++; p.bytes += d.byteLength; } p.last = now; return; }
      if (d[0] === 'H') { const h = JSON.parse(d.slice(1)); if (!h.room) { gone = true; try { w.close(); } catch { } if (!p.stop) setTimeout(connect, Math.min(120 + p.tries * 40, 700) + Math.random() * 250); return; } mine = true; p.ws = w; p.iid = h.iid; if (h.host) hi(); }
      else if (d === 'h1') hi();
      else if (d[0] === '{') { if (p.measure) p.bytes += d.length; const m = JSON.parse(d); if (m.t === 'you') { p.you = m; if (!p.joinedAt) { p.joinedAt = Date.now(); p.answerMs = p.joinedAt - p.hiAt; } } else if (m.t === 'who') hi(); else if (m.t === 'pg') { p.rtt = Date.now() - m.p; if (p.measure) p.rtts.push(p.rtt); } }
    };
    w.onclose = () => { if (gone) return; if (mine) { p.drops++; p.ws = null; } if (!p.stop) setTimeout(connect, mine ? 100 : Math.min(120 + p.tries * 40, 900) + Math.random() * 250); };
    w.onerror = () => { };
    const hi = () => { p.his = (p.his || 0) + 1; if (!p.hiAt) p.hiAt = Date.now(); w.send('hi' + JSON.stringify({ v: 3, k: p.k, name: p.name, dept: DEPTS[i % DEPTS.length] })); setTimeout(() => { if (!p.you && w.readyState === 1) hi(); }, 1500); };
  };
  connect();
  p.rtts = []; p.pingT = setInterval(() => { if (p.ws && p.ws.readyState === 1 && p.you) p.ws.send('p' + Date.now() + ',' + (p.rtt || 0)); }, 2000);
  // steer like a person drawing loops: a slowly turning direction, sent about 4 times a second
  p.sent = -1; p.lastSend = 0; p.msgs = 0;
  p.timer = setInterval(() => {
    if (!(p.ws && p.ws.readyState === 1 && p.you)) return;
    const now = Date.now(), b = Math.round((now / 1000 * (0.7 + (i % 7) * 0.12) + i) * 40.58) & 255, diff = Math.min((b - p.sent) & 255, (p.sent - b) & 255), since = now - p.lastSend;
    if (IN ? since >= IN : (p.sent < 0 || (diff >= 12 && since >= 45) || (diff >= 3 && since >= 120) || since > 700)) { p.ws.send('i' + b); p.sent = b; p.lastSend = now; if (p.measure) p.msgs++; }
  }, IN || 45);
}
const tJoin = Date.now();
for (let i = 0; i < N; i++) { phone(i); if (RAMP) await sleep(RAMP * 1000 / N); }
const allIn = await until(`__stat().includes('online=${N}')`, 60000);
const joinS = (Date.now() - tJoin) / 1000;
const jt = phones.filter(p => p.joinedAt).map(p => p.joinedAt - p.t0).sort((a, b) => a - b), q = (a, f) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * f))] : -1;
const inst = {}; for (const p of phones) if (p.iid) inst[p.iid] = (inst[p.iid] || 0) + 1;
console.log(`joined: ${phones.filter(p => p.you).length}/${N} in ${joinS.toFixed(1)} s · time to get in: median ${q(jt, 0.5)} ms, slowest ${jt[jt.length - 1]} ms · tries per phone: max ${Math.max(...phones.map(p => p.tries))}, total ${phones.reduce((a, p) => a + p.tries, 0)} · server instances used: ${Object.keys(inst).length} (${Object.values(inst).join('/')})`);
{ const an = phones.filter(p => p.answerMs != null).map(p => p.answerMs).sort((a, b) => a - b); console.log(`hello → answer from the big screen: median ${q(an, 0.5)} ms, p95 ${q(an, 0.95)} ms, slowest ${an[an.length - 1]} ms · phones that had to say hello more than once: ${phones.filter(p => p.his > 1).length} (most ${Math.max(...phones.map(p => p.his || 0))} times) · slowest to open the socket: ${Math.max(...phones.map(p => (p.hiAt || 0) - p.t0))} ms`); }
console.log('big screen:', await ev('__stat()'));
const teams = JSON.parse(await ev('JSON.stringify([0,1,2,3].map(k=>__pl().filter(p=>p.team===k).length))'));
const dupNames = await ev('(()=>{const n=__pl().map(p=>p.name);return n.length-new Set(n).size})()');

// this script's own stalls would look like network gaps, so watch its event loop too
let loopLag = 0, lastBeat = Date.now(); setInterval(() => { const n = Date.now(); loopLag = Math.max(loopLag, n - lastBeat - 20); lastBeat = n; }, 20);
// lobby: measure, then play: measure
const measure = async secs => {
  for (const p of phones) { p.measure = true; p.frames = 0; p.bytes = 0; p.gaps = []; p.last = 0; p.rtts = []; p.msgs = 0; }
  loopLag = 0;
  await ev('__health()'); const big = [];
  for (const p of phones) p.onGap = (g, at) => { if (g > 350) big.push([at, g]); };
  // second by second: the big screen's own health and this script's own stalls, so each long wait can be given a cause
  const hz = [], tl = [], health = { late: 0, tick: 0, buf: 0 }; let lagMax = 0; const t0 = Date.now();
  while (Date.now() - t0 < secs * 1000) {
    await sleep(1000);
    const lag = loopLag; loopLag = 0; lagMax = Math.max(lagMax, lag);
    const h = JSON.parse(await ev("JSON.stringify({hz:+__stat().split('hz=')[1].split(' ')[0],...__health()})"));
    hz.push(h.hz); tl.push({ at: (Date.now() - t0) / 1000, tick: h.tick, late: h.late, lag });
    health.late = Math.max(health.late, h.late); health.tick = Math.max(health.tick, h.tick); health.buf = Math.max(health.buf, h.buf);
  }
  loopLag = lagMax;
  // when did the long waits happen, did every phone see them (a stall upstream) or only some (their own connection),
  // and was this script or the big screen frozen at that moment (then it is this computer, not the game or the network)?
  const groups = {}; for (const [at, g] of big) { const k = Math.round((at - t0) / 500) / 2; (groups[k] ||= []).push(g); }
  const cause = { tester: 0, bigScreen: 0, neither: 0 };
  const stalls = Object.entries(groups).sort((a, b) => a[0] - b[0]).map(([k, a]) => {
    const near = tl.filter(s => s.at > +k - 0.3 && s.at <= +k + 2.2), lag = Math.max(0, ...near.map(s => s.lag)), tick = Math.max(0, ...near.map(s => s.tick)), avg = Math.round(a.reduce((x, y) => x + y, 0) / a.length);
    const why = lag >= 150 ? 'tester' : tick >= 150 ? 'bigScreen' : 'neither'; if (a.length >= phones.length * 0.5) cause[why]++;
    return `${k}s: ${a.length} phones, ~${avg} ms (tester frozen ${lag} ms, big screen step ${tick} ms)`;
  });
  for (const p of phones) p.measure = false;
  const got = phones.filter(p => p.frames > 0), g = got.flatMap(p => p.gaps).sort((a, b) => a - b), fr = got.map(p => p.frames / secs), pg = phones.flatMap(p => p.rtts).sort((a, b) => a - b);
  return { phones: got.length, fps: +(fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length)).toFixed(1), fpsMin: +Math.min(...fr).toFixed(1), gapAvg: Math.round(g.reduce((a, b) => a + b, 0) / Math.max(1, g.length)), gapP99: q(g, 0.99), gapMax: g[g.length - 1],
    kbps: +(got.reduce((a, p) => a + p.bytes, 0) / Math.max(1, got.length) / secs / 1024).toFixed(1), steerPerSec: +(phones.reduce((a, p) => a + (p.msgs || 0), 0) / Math.max(1, phones.length) / secs).toFixed(1), hostLateMs: health.late, hostTickMaxMs: health.tick, hostBufMax: health.buf, stalls, stallCause: cause, pingMed: q(pg, 0.5), pingP95: q(pg, 0.95), pingMax: pg.length ? pg[pg.length - 1] : -1, testerStallMs: loopLag, hostHz: Math.min(...hz) + '–' + Math.max(...hz) };
};
const lobby = await measure(8);
console.log('lobby:', JSON.stringify(lobby));
await ev("__act('start')");
await until("__stat().startsWith('play')", 15000);
const play = await measure(PLAY);
console.log('play :', JSON.stringify(play));
const end = JSON.parse(await ev("JSON.stringify({stat:__stat(),caps:__pl().filter(p=>p.caps>0).length,inst:__net.info()})"));
console.log('after:', JSON.stringify(end));
const drops = phones.reduce((a, p) => a + p.drops, 0);
const out = { base: BASE, n: N, ramp: RAMP, joined: phones.filter(p => p.you).length, allIn, joinS: +joinS.toFixed(1), joinMedianMs: q(jt, 0.5), joinSlowestMs: jt[jt.length - 1], triesMax: Math.max(...phones.map(p => p.tries)), instances: Object.keys(inst).length, teams, dupNames, lobby, play, capturing: end.caps, drops, hostErrors: errs.slice(0, 3), when: new Date().toISOString() };
const OUT = process.env.OUT || (RAMP > 5 ? 'load.json' : 'load-burst.json');      // OUT=none: a side experiment, keep the saved results
if (OUT !== 'none') fs.writeFileSync(path.join(root, 'shots', OUT), JSON.stringify(out, null, 1));
const shotR = await send('Page.captureScreenshot', { format: 'png' }, S); if (RAMP > 5 && !process.env.OUT) fs.writeFileSync(path.join(root, 'shots', 'online_host_100.png'), Buffer.from(shotR.result.data, 'base64'));
console.log(`teams ${teams.join('/')} · duplicate names ${dupNames} · phones that captured land ${end.caps} · connections dropped ${drops} · big-screen errors ${errs.length}`);
for (const p of phones) { p.stop = true; clearInterval(p.timer); clearInterval(p.pingT); try { p.ws && p.ws.close(); } catch { } }
cdp.close(); edge.kill(); dev && dev.close();
setTimeout(() => process.exit(0), 500);
