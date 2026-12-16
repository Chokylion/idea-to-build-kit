// Mystery boxes with real pages, kept small (one big screen + one phone) so it fits a machine that is short of memory.
// The phone page is steered toward the nearest box, opens it, and when it holds a laser the FIRE button is pressed.
// Checks that it all works in the real pages and takes the pictures for the report.
//   node tools/items-look.mjs            -> shots/items_host.png, items_host_laser.png, items_phone.png, items_phone_fire.png, items.json
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { start } from './dev-server.mjs';
const root = path.resolve(import.meta.dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
const SECS = +(process.env.SECS || 60), dev = await start(0);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 9300 + Math.floor(Math.random() * 600), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'edgeitems-'));
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--mute-audio',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
let ver; for (let i = 0; i < 60 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(), errs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
async function page(url, w, h, mobile) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId: S } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, S); await send('Page.enable', {}, S);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile: !!mobile }, S);
  await send('Page.navigate', { url }, S); return S;
}
const ev = async (S, expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true }, S)).result?.result?.value;
const until = async (S, expr, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(S, expr)) return true; } catch { } await sleep(200); } return false; };
const pic = async (S, name) => { const r = await send('Page.captureScreenshot', { format: 'png' }, S); fs.writeFileSync(path.join(root, 'shots', name), Buffer.from(r.result.data, 'base64')); };
const checks = [], ok = (name, pass, info = '') => { checks.push({ name, pass: !!pass, info: String(info) }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (info ? ' · ' + info : '')); };

// big screen with bots, then one phone
const host = await page(`${dev.url}yield-online.html?fresh=1&bots=27&dur=${SECS + 20}&q=1`, 1600, 900);
if (!await until(host, "window.__stat && __stat().includes('net=ready')", 30000)) { console.log('big screen did not open the room'); process.exit(1); }
const code = await ev(host, "__stat().split('room=')[1].split(' ')[0]");
const phone = await page(`${dev.url}play.html?r=${code}`, 390, 844, true);
await until(phone, "!!window.__stat && !!document.getElementById('go')", 15000);
await ev(phone, "document.getElementById('name').value='ช้อป';document.getElementById('dept').value='IE';document.getElementById('go').click()");
ok('มือถือเข้าห้องได้', await until(phone, "__stat().includes('joined=true')", 15000), await ev(phone, '__stat()'));
await ev(host, "__act('start')");
ok('เริ่มรอบได้ มือถือเข้าจอเกม', await until(phone, "__stat().startsWith('game') && __stat().includes('ph=play')", 20000));

// drive the phone to the nearest box; note what it gets; press FIRE when it holds a laser
const got = { b: 0, w: 0, l: 0, fired: 0, beamsSeen: 0, boxesMax: 0, mult: 1 }; let was = {}, shotFire = false, shotLaser = false, shotPhone = false, shotHost = false, fireShown = false;
const t0 = Date.now();
while (Date.now() - t0 < SECS * 1000) {
  const it = await ev(phone, 'JSON.stringify(__items())').then(JSON.parse).catch(() => null);
  if (it && it.me && !it.dead) {
    got.boxesMax = Math.max(got.boxesMax, it.boxes.length); got.beamsSeen = Math.max(got.beamsSeen, it.beams); got.mult = Math.max(got.mult, it.x);
    for (const k of ['b', 'w', 'l']) if (it[k] && !was[k]) got[k]++;
    was = it;
    if (it.boxes.length) {
      let best = null, bd = 1e9; for (const q of it.boxes) { const x = q % 80 + 0.5, y = Math.floor(q / 80) + 0.5, d = Math.hypot(x - it.me[0], y - it.me[1]); if (d < bd) { bd = d; best = [x, y]; } }
      await ev(phone, `__steer(${Math.atan2(best[1] - it.me[1], best[0] - it.me[0])})`);
    }
    if (it.l && it.fire === 'block') {
      fireShown = true;
      if (!shotFire) { shotFire = true; await pic(phone, 'items_phone_fire.png'); }
      await ev(phone, "document.getElementById('fire').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))"); got.fired++;
    }
    if ((it.b || it.w) && !shotPhone) { shotPhone = true; await pic(phone, 'items_phone.png'); }
  }
  // the big screen: one picture with boxes on the wafer, one at the moment a laser is on show (held on screen for the photo)
  if (!shotHost && Date.now() - t0 > 12000 && await ev(host, 'boxes.length >= 3')) { shotHost = true; await pic(host, 'items_host.png'); }
  if (!shotLaser && await ev(host, 'lasers.length > 0')) { shotLaser = true; await ev(host, 'lasers.forEach(z => z.t = K.t + 0.6)'); await sleep(120); await pic(host, 'items_host_laser.png'); }
  await sleep(140);
}
if (!shotPhone) await pic(phone, 'items_phone.png');
// the admin page's switch: boxes off, then on again, while the round is still running
const admin = await page(dev.url + 'yield-admin.html?r=' + code + '&k=' + await ev(host, '__pin()'), 420, 800, true);
const authed = await until(admin, "window.__stat && __stat().includes('authed=true')", 15000);
const wasOn = await ev(admin, "document.getElementById('items').checked");
await ev(admin, "document.getElementById('items').click()");
const off = await until(host, 'itemsOn === false && boxes.length === 0', 5000);
await ev(admin, "document.getElementById('items').click()");
const on = await until(host, 'itemsOn === true && boxes.length > 0', 8000);
ok('หน้า Admin ปิด/เปิดกล่องสุ่มได้ระหว่างรอบ', authed && wasOn && off && on, 'เข้า Admin ' + authed + ' · ปิดแล้วกล่องหาย ' + off + ' · เปิดแล้วกล่องกลับมา ' + on);
const hostBoxes = await ev(host, 'boxes.length'), stat = await ev(host, '__stat()');
ok('กล่องสุ่มโผล่บนจอใหญ่และบนมือถือ', got.boxesMax > 0 && shotHost, `มือถือเห็นพร้อมกันมากสุด ${got.boxesMax} กล่อง · จอใหญ่ตอนจบ ${hostBoxes}`);
ok('มือถือขับไปเก็บกล่องแล้วได้ไอเทม', got.b + got.w + got.l > 0, `บูสต์ ${got.b} · เส้นใหญ่ ${got.w} · เลเซอร์ ${got.l}`);
ok('ถือเลเซอร์แล้วปุ่มยิงขึ้น กดแล้วยิงออก', got.l === 0 ? shotLaser : fireShown && got.fired > 0 && got.beamsSeen > 0, got.l === 0 ? 'รอบนี้มือถือสุ่มไม่ได้เลเซอร์ (บอทยิงให้เห็นบนจอใหญ่แทน)' : `ปุ่มขึ้น ${fireShown} · กดยิง ${got.fired} ครั้ง · มือถือเห็นลำแสง ${got.beamsSeen > 0}`);
ok('เห็นลำแสงเลเซอร์บนจอใหญ่', shotLaser);
ok('ไม่มี error ในหน้าเว็บ (จอใหญ่ + มือถือ)', errs.length === 0, errs.slice(0, 2).join(' | '));
console.log(`${checks.filter(c => c.pass).length}/${checks.length} passed · ${stat}`);
fs.writeFileSync(path.join(root, 'shots', 'items.json'), JSON.stringify({ when: new Date().toISOString(), secs: SECS, got, checks, shots: [['จอใหญ่ · กล่องสุ่มบน wafer', 'shots/items_host.png'], ['จอใหญ่ · จังหวะยิงเลเซอร์ (ค้างลำแสงไว้ถ่ายภาพ)', 'shots/items_host_laser.png'], ['มือถือ · ได้ไอเทม', 'shots/items_phone.png'], ['มือถือ · ถือเลเซอร์ ปุ่มยิงขึ้น', 'shots/items_phone_fire.png']].filter(([, f]) => fs.existsSync(path.join(root, f))) }, null, 1));
ws.close(); edge.kill(); dev.close(); setTimeout(() => process.exit(checks.every(c => c.pass) ? 0 : 1), 300);
