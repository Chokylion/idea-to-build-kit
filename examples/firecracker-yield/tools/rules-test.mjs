// The rules of the mystery boxes, checked one by one on the real game worker (in Node, local server, bots only).
// Each case is set up and run inside one turn of the event loop, so the game's own clock cannot move things in between.
//   node tools/rules-test.mjs
import { boot } from './node-host.mjs';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dev = await (await import('./dev-server.mjs')).start(0);
const h = boot(dev.url, '?bots=12&dur=120'); h.start();
if (!await h.ready()) { console.log('the room did not open'); process.exit(1); }
h.act('start'); for (const t0 = Date.now(); Date.now() - t0 < 20000 && h.phase() !== 'play';) await sleep(100);
await sleep(300);
const G = h.peek('({ pl, P, shoot, widen, capture, pick, kill, step, respawn, itemStats, CX, CY, CELL, GX, GY, GN, idx, cellOf, cellC, SPEED })'), IT = G.P.ITEM;
const { pl, CX, CY, CELL } = G, own = () => h.peek('own'), trail = () => h.peek('trail'), boxes = () => h.peek('boxes');
const checks = [], ok = (name, pass, info = '') => { checks.push({ name, pass: !!pass, info: String(info) }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info ? ' · ' + info : '')); };
const team = k => pl.filter(p => p && !p.left && p.team === k);
const put = (p, i, j, a = 0) => { for (const q of p.tr) trail()[q] = 0; p.tr = []; [p.x, p.y] = G.cellC(i, j); p.a = a; p.dead = 0; p.boost = p.wide = p.laser = 0; p.mult = 1; p.multT = 0; };
const far = (p, n) => put(p, 6 + n * 3, 40);                    // out of the way (still on the wafer's row 40)
const clear = () => { let n = 0; for (const p of pl) if (p && !p.left) far(p, n++ % 20); };

// ---- 1. laser: kills an enemy in the line, an enemy whose trail is in the line; spares a team mate; gives x2 then x3
{
  clear(); const A = team(0)[0], mate = team(0)[1], B = team(1)[0], C = team(2)[0];
  put(A, 40, 40, 0); put(mate, 43, 40); put(B, 45, 40); put(C, 40, 60);
  const q = G.idx(47, 40); trail()[q] = C.id + 1; C.tr = [q];          // C is elsewhere, but its trail crosses the line of fire
  const cuts0 = A.cuts; A.laser = 1; G.shoot(A);
  ok('เลเซอร์ฆ่าศัตรูที่อยู่ในแนวยิง', B.dead > 0, 'ห่าง 5 ช่อง');
  ok('เลเซอร์ที่ตัดผ่านหางศัตรู = ตัดหางคนนั้น', C.dead > 0 && trail()[q] === 0);
  ok('เลเซอร์ไม่โดนเพื่อนร่วมทีม', !(mate.dead > 0));
  ok('ฆ่า 2 คนติด ได้ตัวคูณ ×2 แล้ว ×3', A.mult === 3 && A.multT > 0 && A.cuts === cuts0 + 2, '×' + A.mult);
  ok('ยิงแล้วเลเซอร์หมด', A.laser === 0);
  // out of range: 11 dies away is safe (the beam is 9 long)
  clear(); const D = team(3)[0]; put(A, 30, 40, 0); put(D, 41, 40); A.laser = 1; G.shoot(A);
  ok('ศัตรูที่อยู่ไกลเกินระยะเลเซอร์ (' + IT.laserLen + ' ช่อง) ไม่โดน', !(D.dead > 0), 'ห่าง 11 ช่อง');
}
// ---- 2. multiplier: captures count times the multiplier for the player's own score; it is lost with the life
{
  clear(); const A = team(0)[0]; put(A, 40, 40, 0); A.caps = 0; A.mult = 3; A.multT = 10;
  const cells = [G.idx(50, 30), G.idx(51, 30), G.idx(52, 30), G.idx(53, 30)]; for (const q of cells) { trail()[q] = A.id + 1; } A.tr = cells.slice();
  let before = 0; for (let q = 0; q < own().length; q++) if (own()[q] === A.team + 1) before++;
  G.capture(A);
  let after = 0; for (let q = 0; q < own().length; q++) if (own()[q] === A.team + 1) after++;
  ok('ตัวคูณ ×3: แต้มส่วนตัว = พื้นที่ที่ยึด × 3', A.caps === (after - before) * 3 && after - before >= 4, `ยึด ${after - before} ช่อง ได้ ${A.caps} แต้ม`);
  A.boost = 2; A.wide = 2; A.laser = 2; G.kill(A, null);
  ok('ตายแล้วไอเทมและตัวคูณหาย', A.boost === 0 && A.wide === 0 && A.laser === 0 && A.mult === 1 && A.multT === 0);
}
// ---- 3. boost: 1.6 times the speed
{
  clear(); const A = team(0)[0], B = team(1)[0]; put(A, 30, 30, 0); put(B, 30, 50, 0); A.boost = 2;
  const ax = A.x, ay = A.y, bx = B.x, by = B.y; G.step(1 / 60);
  const da = Math.hypot(A.x - ax, A.y - ay), db = Math.hypot(B.x - bx, B.y - by);
  ok('บูสต์เร็วขึ้น ' + IT.boostX + ' เท่า', Math.abs(da / db - IT.boostX) < 0.02, (da / db).toFixed(2) + ' เท่า');
}
// ---- 4. wide trail: the dies around the player become trail too
{
  clear(); const A = team(0)[0]; let spot = null;
  for (let j = 20; j < 60 && !spot; j++) for (let i = 20; i < 60 && !spot; i++) { let free = true; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const q = G.idx(i + di, j + dj); if (own()[q] !== 0 || trail()[q]) free = false; } if (free) spot = [i, j]; }
  put(A, spot[0], spot[1], 0); const q = G.idx(spot[0], spot[1]); trail()[q] = A.id + 1; A.tr = [q]; G.widen(A, spot[0], spot[1]);
  ok('เส้นใหญ่: หางกว้าง 3 ช่อง', A.tr.length === 9, A.tr.length + ' ช่องรอบตัว');
  for (const c of A.tr) trail()[c] = 0; A.tr = [];
}
// ---- 5. a box: driving over it gives exactly one item and the box is gone
{
  clear(); const A = team(0)[0]; put(A, 40, 40, 0); const [x, y] = G.cellC(41, 40), n0 = boxes().length;
  boxes().push({ q: G.idx(41, 40), i: 41, j: 40, x, y }); G.pick(A);
  const kinds = (A.boost > 0 ? 1 : 0) + (A.wide > 0 ? 1 : 0) + (A.laser > 0 ? 1 : 0);
  ok('ขับผ่านกล่องสุ่ม ได้ไอเทม 1 อย่าง และกล่องหายไป', kinds === 1 && boxes().length === n0, A.boost > 0 ? 'บูสต์' : A.wide > 0 ? 'เส้นใหญ่' : 'เลเซอร์');
}
console.log(`${checks.filter(c => c.pass).length}/${checks.length} passed`);
const fs = await import('node:fs'), path = await import('node:path');
fs.writeFileSync(path.resolve(import.meta.dirname, '..', 'shots', 'rules.json'), JSON.stringify({ when: new Date().toISOString(), checks }, null, 1));
h.close(); dev.close(); setTimeout(() => process.exit(checks.every(c => c.pass) ? 0 : 1), 200);
