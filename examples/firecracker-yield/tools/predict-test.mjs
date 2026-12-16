// How does the game feel on a phone at different connection delays? No network and no browser: the big screen's
// movement rule, messages delayed by half the round trip each way (in order, as a real connection delivers them),
// 15 frames a second back, optional jitter and one 0.37 s stall followed by a burst.
// Compares the phone as it was with the phone as it is now (shared/proto.js):
//   your own player   before: newest frame run on by its age        now: P.Predictor (replays what the phone sent)
//   everybody else    before: between the last two frames, by the time they arrived
//                     now: P.FrameClock (each frame's place in the rhythm) + P.where (three frames, straight on when one is late)
//   node tools/predict-test.mjs            -> prints tables, writes shots/predict.json, exit code 1 if a check fails
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const root = path.resolve(import.meta.dirname, '..');
globalThis.self = globalThis; vm.runInThisContext(fs.readFileSync(path.join(root, 'shared/proto.js'), 'utf8'), { filename: 'proto.js' });
const P = globalThis.P, TAU = Math.PI * 2, DT = 1000 / 60, HZ = 15, PER = 1000 / HZ, deg = r => r * 180 / Math.PI, IDEAL = P.SPEED / 60;
const q = (a, f) => a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))] : 0;

// the phone as it was: no memory of what it sent, only the newest frame run on by its age with the finger's direction
function oldDraw(base, want, now) {
  let { x, y, a } = base; const T = Math.min(0.35, (now - base.t) / 1000), h = 1 / 120;
  for (let t = 0; t < T; t += h) {
    if (want !== null) { const d = ((want - a + Math.PI * 3) % TAU) - Math.PI; a += Math.max(-P.TURN * h, Math.min(P.TURN * h, d)); }
    x += Math.cos(a) * P.SPEED * h; y += Math.sin(a) * P.SPEED * h;
  }
  return { x, y, a };
}
const stepRule = o => { if (o.want !== null) { const d = P.adiff(o.want, o.a), tr = P.TURN / 60; o.a += d < -tr ? -tr : d > tr ? tr : d; } o.x += Math.cos(o.a) * P.SPEED / 60; o.y += Math.sin(o.a) * P.SPEED / 60; };

function run(rtt, jitter = 0, stall = null) {
  const up = rtt / 2, down = rtt / 2, host = { x: 40, y: 40, a: 0, want: null }, other = { x: 20, y: 20, a: 0.4, want: 0.4 }, inputs = [], frames = [], track = [];
  const pred = P.Predictor(), clk = P.FrameClock(); let base = null, want = null, sent = -1, lastSend = 0, frameAt = -1e9, seq = 0, lastAt = 0, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const turns = [], oldLog = [], newLog = [], oOld = { n: 0 }, oNew = { n: 0 }, othersOld = [], othersNew = [];
  for (let n = 0, t = 0; t < 14000; n++, t = n * DT) {
    // the finger: a quarter turn every 1.4 s; the other player turns every 1.1 s
    const k = Math.floor((t - 1000) / 1400);
    if (t >= 1000) { const target = [1, 2, 1, 0][k % 4] * Math.PI / 2; if (want !== target) { want = target; turns.push({ t, target }); } }
    other.want = 0.4 + [0, 1, 2, 1][Math.floor(t / 1100) % 4] * Math.PI / 2;
    if (want !== null) {      // the phone sends as play.html does
      const b = Math.round(((want % TAU + TAU) % TAU) * 40.5845) & 255, diff = Math.min((b - sent) & 255, (sent - b) & 255), since = t - lastSend;
      if (sent < 0 || (diff >= 12 && since >= 45) || (diff >= 3 && since >= 120) || since > 700) { inputs.push({ at: t + up + rnd() * jitter, a: b / 40.5845 }); sent = b; lastSend = t; pred.sent(t, b / 40.5845); }
    }
    // the big screen: take what has arrived, step, send a frame 15 times a second in an even rhythm
    for (let i = 0; i < inputs.length; i++) if (inputs[i].at <= t) { host.want = inputs[i].a; inputs.splice(i--, 1); }
    stepRule(host); stepRule(other); track.push({ t, x: host.x, y: host.y, a: host.a });
    if (t - frameAt >= PER - 8) {
      frameAt = t - frameAt > PER * 1.5 ? t : frameAt + PER;
      let at = Math.max(lastAt, t + down + rnd() * jitter); if (stall && at >= stall[0] && at < stall[1]) at = stall[1];      // a connection delivers in order; a stall holds everything back
      lastAt = at; const q12 = v => Math.round(v / 80 * 4095) / 4095 * 80, q7 = a => Math.round(((a % TAU + TAU) % TAU) / TAU * 128) / 128 * TAU;
      frames.push({ at, seq: seq++, x: q12(host.x), y: q12(host.y), a: q7(host.a), ox: q12(other.x) / 80, oy: q12(other.y) / 80, oa: q7(other.a) });
    }
    // the phone: frames that have arrived
    while (frames.length && frames[0].at <= t) {
      const f = frames.shift(), tf = clk(f.seq, HZ, t);
      base = { x: f.x, y: f.y, a: f.a, t, tf };
      if (!oOld.n++) Object.assign(oOld, { px: f.ox, py: f.oy, pt: t - PER, x: f.ox, y: f.oy, t }); else Object.assign(oOld, { px: oOld.x, py: oOld.y, pt: oOld.t, x: f.ox, y: f.oy, t });
      if (!oNew.n++) Object.assign(oNew, { ppx: f.ox, ppy: f.oy, ppt: tf - 2 * PER, px: f.ox, py: f.oy, pa: f.oa, pt: tf - PER, x: f.ox, y: f.oy, a: f.oa, t: tf });
      else Object.assign(oNew, { ppx: oNew.px, ppy: oNew.py, ppt: oNew.pt, px: oNew.x, py: oNew.y, pa: oNew.a, pt: oNew.t, x: f.ox, y: f.oy, a: f.oa, t: tf });
    }
    if (!base || t < 900) continue;
    oldLog.push({ t, ...oldDraw(base, want, t) }); const d = pred.at(base, base.tf, Math.min(300, rtt + 10), t); newLog.push({ t, x: d.x, y: d.y, a: d.a });
    const ko = Math.max(0, Math.min(1.25, (t - (PER * 1.1 + 14) - oOld.pt) / Math.max(1, oOld.t - oOld.pt))); othersOld.push([(oOld.px + (oOld.x - oOld.px) * ko) * 80, (oOld.py + (oOld.y - oOld.py) * ko) * 80]);
    const w = P.where(oNew, t - (PER + 20), P.SPEED); othersNew.push([w[0] * 80, w[1] * 80]);
  }
  // where the big screen really has the player once everything sent by time t has arrived = its state at t + up
  const truth = t => track[Math.min(track.length - 1, Math.round((t + up) / DT))];
  const measure = log => {
    const resp = [], back = [], err = [];
    for (const e of log) { const h = truth(e.t); err.push(Math.hypot(e.x - h.x, e.y - h.y)); }
    for (const tu of turns) {
      const seg = log.filter(e => e.t >= tu.t && e.t < tu.t + 1300); if (seg.length < 10) continue;
      const hit = seg.find(e => Math.abs(P.adiff(tu.target, e.a)) < 15 * Math.PI / 180); resp.push(hit ? hit.t - tu.t : 1300);
      let worst = 0; for (let i = 1; i < seg.length; i++) { const was = Math.abs(P.adiff(tu.target, seg[i - 1].a)), is = Math.abs(P.adiff(tu.target, seg[i].a)); if (is > was) worst = Math.max(worst, deg(is - was)); }
      back.push(worst);
    }
    return { respMs: Math.round(q(resp, 0.5)), respWorstMs: Math.round(Math.max(...resp)), twitchDeg: +q(back, 0.5).toFixed(1), twitchWorstDeg: +Math.max(...back).toFixed(1), errCells: +q(err, 0.5).toFixed(2), errP95Cells: +q(err, 0.95).toFixed(2) };
  };
  // somebody else on the screen should move the same distance every drawn frame; count frames where they stand still, and the biggest jump
  const smooth = a => { let still = 0, jump = 0, off = 0; for (let i = 1; i < a.length; i++) { const s = Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); if (s < IDEAL * 0.2) still++; jump = Math.max(jump, s); off += Math.abs(s - IDEAL); } return { stillPerS: +(still / (a.length / 60)).toFixed(1), jumpCells: +jump.toFixed(2), unevenPct: Math.round(off / (a.length - 1) / IDEAL * 100) }; };
  return { rtt, jitter, stall: stall ? stall[1] - stall[0] : 0, turns: turns.length, old: measure(oldLog), now: measure(newLog), othersOld: smooth(othersOld), othersNow: smooth(othersNew) };
}

// drawing circles the same way round: the heading grows past 3 PI; the old formula then turned the long way round
function circles(formula) {
  let a = 0, wrong = 0; const want0 = t => (t / 1000 * 2.4) % TAU;
  for (let n = 0; n < 60 * 20; n++) { const want = want0(n * DT), d = formula(want, a), tr = P.TURN / 60, st = d < -tr ? -tr : d > tr ? tr : d; if (st < -0.001) wrong++; a += st; }
  return wrong;
}
const oldFormula = (want, a) => ((want - a + Math.PI * 3) % TAU) - Math.PI;

const rows = [[60, 0], [120, 0], [120, 40], [250, 0], [250, 80], [400, 0]].map(([r, j]) => run(r, j)), hiccup = run(120, 0, [6000, 6370]);
console.log('YOUR OWN PLAYER');
console.log('ping   jitter | before: answers in / twitch / off by      | now: answers in / twitch / off by');
for (const r of rows) console.log(`${String(r.rtt).padStart(4)} ms ${String(r.jitter).padStart(3)} ms | ${String(r.old.respMs).padStart(4)} ms (worst ${String(r.old.respWorstMs).padStart(4)}) ${String(r.old.twitchWorstDeg).padStart(5)}°  ${r.old.errCells.toFixed(2)} dies | ${String(r.now.respMs).padStart(4)} ms (worst ${String(r.now.respWorstMs).padStart(4)}) ${String(r.now.twitchWorstDeg).padStart(5)}°  ${r.now.errCells.toFixed(2)} dies`);
console.log('EVERYBODY ELSE on the phone (frames a second they stand still / biggest jump / uneven movement)');
for (const r of [...rows, hiccup]) console.log(`${String(r.rtt).padStart(4)} ms ${String(r.jitter).padStart(3)} ms ${r.stall ? 'stall ' + r.stall + ' ms' : '            '} | before ${String(r.othersOld.stillPerS).padStart(4)} /s  ${r.othersOld.jumpCells.toFixed(2)} dies  ${String(r.othersOld.unevenPct).padStart(3)}% | now ${String(r.othersNow.stillPerS).padStart(4)} /s  ${r.othersNow.jumpCells.toFixed(2)} dies  ${String(r.othersNow.unevenPct).padStart(3)}%`);
const wrongOld = circles(oldFormula), wrongNow = circles(P.adiff);
console.log(`20 s of circles the same way round: steps turned the wrong way  before ${wrongOld}  now ${wrongNow}`);
const ideal = Math.round((Math.PI / 2 - 15 * Math.PI / 180) / P.TURN * 1000), calm = rows.filter(r => !r.jitter);
const checks = [
  { name: 'a quarter turn shows on the phone as fast as the turning speed allows, at any ping', pass: rows.every(r => r.now.respMs <= ideal + 70), info: `turning itself takes ${ideal} ms · now ${rows.map(r => r.now.respMs).join(' / ')} ms at ping ${rows.map(r => r.rtt).join(' / ')}` },
  { name: 'the arrow never twitches back during a turn (under 3°)', pass: rows.every(r => r.now.twitchWorstDeg < 3), info: `worst now ${Math.max(...rows.map(r => r.now.twitchWorstDeg))}° · before ${Math.max(...rows.map(r => r.old.twitchWorstDeg))}°` },
  // the phone looks ahead by at most 300 ms (further would put you too far from where the others see you); past that it is "much closer than before"
  { name: 'the phone draws you where the big screen will have you (within 0.35 die up to 300 ms ping, under a third of before above)', pass: rows.every(r => r.rtt <= 300 ? r.now.errCells <= 0.35 : r.now.errCells < r.old.errCells / 3), info: `now ${rows.map(r => r.now.errCells).join(' / ')} · before ${rows.map(r => r.old.errCells).join(' / ')} dies` },
  { name: 'drawing circles never makes the player turn the long way round', pass: wrongNow === 0, info: `before the fix: ${wrongOld} wrong steps in 20 s` },
  { name: 'other players move evenly on a steady line (never standing still, under 10% uneven)', pass: calm.every(r => r.othersNow.stillPerS === 0 && r.othersNow.unevenPct <= 10), info: `now ${calm.map(r => r.othersNow.unevenPct + '%').join(' / ')} · before ${calm.map(r => r.othersOld.unevenPct + '%').join(' / ')} (they stood still ${calm.map(r => r.othersOld.stillPerS).join(' / ')} frames a second)` },
  { name: 'a 0.37 s stall of the network: other players keep moving and do not jump more than one die', pass: hiccup.othersNow.jumpCells <= 1 && hiccup.othersNow.stillPerS <= hiccup.othersOld.stillPerS / 2, info: `biggest jump now ${hiccup.othersNow.jumpCells} dies · before ${hiccup.othersOld.jumpCells}` },
];
for (const c of checks) console.log((c.pass ? 'PASS ' : 'FAIL ') + c.name + ' · ' + c.info);
fs.writeFileSync(path.join(root, 'shots', 'predict.json'), JSON.stringify({ when: new Date().toISOString(), idealMs: ideal, rows, hiccup, circles: { before: wrongOld, now: wrongNow }, checks }, null, 1));
process.exit(checks.every(c => c.pass) ? 0 : 1);
