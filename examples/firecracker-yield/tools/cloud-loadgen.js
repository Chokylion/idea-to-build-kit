// Test tool: N pretend phones that join a room FROM VERCEL'S SIDE, play for a while and report what they saw.
// A load test run from the big-screen laptop makes that laptop do the work of 100 phones, which hides how it behaves on
// the day. With this, the laptop only runs the big screen (as at the event) and the crowd comes from the cloud.
// NOT DEPLOYED: it sits in tools/, which .vercelignore leaves out. To use it, copy it to api/loadgen.js, give it
// { "maxDuration": 120 } in vercel.json, set a LOADGEN_KEY environment variable on the project and deploy. Then:
//   GET /api/loadgen?k=<LOADGEN_KEY>&room=ABCD&n=100&secs=60&ramp=15&skip=25
// Off unless the project has a LOADGEN_KEY environment variable, and it only answers to that key.
const TAU = Math.PI * 2;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pct = (a, f) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * f))] : -1;

export default async function handler(req, res) {
  const u = new URL(req.url, 'http://x'), q = u.searchParams, key = process.env.LOADGEN_KEY;
  res.setHeader('cache-control', 'no-store'); res.setHeader('content-type', 'application/json');
  if (!key || q.get('k') !== key) { res.statusCode = 404; return res.end('{"error":"not found"}'); }
  const room = String(q.get('room') || '').toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(room)) { res.statusCode = 400; return res.end('{"error":"room"}'); }
  const N = Math.min(150, Math.max(1, +q.get('n') || 60)), SECS = Math.min(110, Math.max(5, +q.get('secs') || 60)), RAMP = Math.min(60, Math.max(0, +q.get('ramp') || 10)), SKIP = Math.max(0, +q.get('skip') || RAMP + 8);
  const WS = 'wss://' + req.headers.host + '/api/room?room=' + room, T0 = Date.now(), tag = Math.random().toString(36).slice(2, 6);
  const DEPTS = ['IE', 'QA', 'PCB', 'IT', 'HR', 'TPE', 'TSDA', 'FAC', 'EHS', 'GTC'];
  const phones = []; let done = false, stall = 0, beat = Date.now();
  const beatT = setInterval(() => { const n = Date.now(); if (n - T0 > SKIP * 1000) stall = Math.max(stall, n - beat - 20); beat = n; }, 20);
  const measuring = () => Date.now() - T0 > SKIP * 1000;

  function phone(i) {
    const p = { i, name: 'C' + tag + String(i + 1).padStart(3, '0'), k: 'cloud-' + tag + '-' + i, tries: 0, t0: Date.now(), joinedAt: 0, you: false, ws: null, drops: 0, iid: null,
      frames: 0, bytes: 0, last: 0, gaps: [], big: [], rtts: [], rtt: 0, sent: -1, lastSend: 0, msgs: 0 };
    phones.push(p);
    const connect = () => {
      if (done) return; p.tries++;
      const w = new WebSocket(WS); w.binaryType = 'arraybuffer'; let mine = false, gone = false;
      const hi = () => { if (w.readyState !== 1) return; w.send('hi' + JSON.stringify({ v: 3, k: p.k, name: p.name, dept: DEPTS[i % DEPTS.length] })); setTimeout(() => { if (!p.you && !done) hi(); }, 1500); };
      w.onmessage = e => {
        const d = e.data;
        if (typeof d !== 'string') {
          const now = Date.now();
          if (measuring()) { if (p.last) { const g = now - p.last; p.gaps.push(g); if (g > 350) p.big.push([now - T0, g]); } p.frames++; p.bytes += d.byteLength; }
          p.last = now; return;
        }
        if (d[0] === 'H') { const h = JSON.parse(d.slice(1)); if (!h.room) { gone = true; try { w.close(); } catch { } if (!done) setTimeout(connect, Math.min(120 + p.tries * 40, 700) + Math.random() * 250); return; } mine = true; p.ws = w; p.iid = h.iid; if (h.host) hi(); }
        else if (d === 'h1') hi();
        else if (d[0] === '{') {
          if (measuring()) p.bytes += d.length;
          const m = JSON.parse(d);
          if (m.t === 'you') { p.you = true; if (!p.joinedAt) p.joinedAt = Date.now(); }
          else if (m.t === 'who') hi();
          else if (m.t === 'pg') { p.rtt = Date.now() - m.p; if (measuring()) p.rtts.push(p.rtt); }
        }
      };
      w.onclose = () => { if (gone) return; if (mine) { p.drops++; p.ws = null; } if (!done) setTimeout(connect, mine ? 100 : Math.min(120 + p.tries * 40, 900) + Math.random() * 250); };
      w.onerror = () => { };
    };
    connect();
    // steer and send exactly like play.html: a finger drawing loops, a real turn at once, small corrections a few times a second
    p.steer = setInterval(() => {
      if (!(p.ws && p.ws.readyState === 1 && p.you)) return;
      const now = Date.now(), b = Math.round(((now / 1000 * (0.7 + (i % 7) * 0.12) + i) % TAU) * 40.5845) & 255, diff = Math.min((b - p.sent) & 255, (p.sent - b) & 255), since = now - p.lastSend;
      if (p.sent < 0 || (diff >= 12 && since >= 45) || (diff >= 3 && since >= 120) || since > 700) { p.ws.send('i' + b); p.sent = b; p.lastSend = now; if (measuring()) p.msgs++; }
    }, 45);
    p.ping = setInterval(() => { if (p.ws && p.ws.readyState === 1 && p.you) p.ws.send('p' + Date.now() + ',' + p.rtt); }, 2000);
  }
  for (let i = 0; i < N; i++) { phone(i); if (RAMP) await sleep(RAMP * 1000 / N); }
  await sleep(Math.max(0, SECS * 1000 - (Date.now() - T0)));
  done = true; clearInterval(beatT);
  const secs = Math.max(1, (Date.now() - T0) / 1000 - SKIP), got = phones.filter(p => p.frames > 0);
  const gaps = got.flatMap(p => p.gaps).sort((a, b) => a - b), rt = phones.flatMap(p => p.rtts).sort((a, b) => a - b), jt = phones.filter(p => p.joinedAt).map(p => p.joinedAt - p.t0).sort((a, b) => a - b);
  const groups = {}; for (const p of phones) for (const [at, g] of p.big) { const k = Math.round(at / 500) / 2; (groups[k] ||= []).push(g); }
  const inst = {}; for (const p of phones) if (p.iid) inst[p.iid] = (inst[p.iid] || 0) + 1;
  const out = {
    region: process.env.VERCEL_REGION || '', n: N, secs: Math.round(secs), joined: phones.filter(p => p.you).length, joinMedianMs: pct(jt, 0.5), joinSlowestMs: jt.length ? jt[jt.length - 1] : -1,
    triesMax: Math.max(...phones.map(p => p.tries)), instances: Object.values(inst), drops: phones.reduce((a, p) => a + p.drops, 0),
    fps: +(got.reduce((a, p) => a + p.frames, 0) / Math.max(1, got.length) / secs).toFixed(1), fpsMin: got.length ? +(Math.min(...got.map(p => p.frames)) / secs).toFixed(1) : 0,
    gapAvg: Math.round(gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length)), gapP99: pct(gaps, 0.99), gapP999: pct(gaps, 0.999), gapMax: gaps.length ? gaps[gaps.length - 1] : -1,
    kbps: +(got.reduce((a, p) => a + p.bytes, 0) / Math.max(1, got.length) / secs / 1024).toFixed(1), steerPerSec: +(phones.reduce((a, p) => a + p.msgs, 0) / N / secs).toFixed(1),
    pingMed: pct(rt, 0.5), pingP95: pct(rt, 0.95), pingMax: rt.length ? rt[rt.length - 1] : -1, generatorStallMs: stall,
    stalls: Object.entries(groups).sort((a, b) => a[0] - b[0]).map(([k, a]) => k + 's: ' + a.length + ' phones ~' + Math.round(a.reduce((x, y) => x + y, 0) / a.length) + ' ms'),
  };
  for (const p of phones) { clearInterval(p.steer); clearInterval(p.ping); try { p.ws && p.ws.close(); } catch { } }
  res.statusCode = 200; res.end(JSON.stringify(out));
}
