// Render the film in segments, one browser at a time, so a low-memory PC can finish it and a stopped run can resume.
//   node films/mh-wafersort/tools/render.mjs [--segs 8] [--only 0,1,2] [--fps 24]      (run from the library root)
// Each segment is frames [a, b) at t = f / fps, written to out/segs/seg_N.mp4 (skipped if it already exists and is
// complete); when all are there they are joined losslessly into out/video.mp4.
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = process.env.LIB || path.resolve(HERE, '../..');
const { openDemo, closeServer } = await import('file://' + path.join(LIB, 'core/render/page.mjs').replace(/\\/g, '/'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const FPS = +opt('--fps', 24), NS = +opt('--segs', 8), only = opt('--only', '') ? opt('--only', '').split(',').map(Number) : null;
const dir = path.join(HERE, 'out', 'segs'); fs.mkdirSync(dir, { recursive: true });

const probe = await openDemo(HERE, {}); const DUR = await probe.page.evaluate(() => window.DUR); await probe.browser.close();
const TOTAL = Math.round(DUR * FPS), per = Math.ceil(TOTAL / NS);
const stamp = path.join(dir, 'stamp.json'), key = JSON.stringify({ TOTAL, NS, FPS });
if (!fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== key) { for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f)); fs.writeFileSync(stamp, key); }

for (let s = 0; s < NS; s++) {
  if (only && !only.includes(s)) continue;
  const a = s * per, b = Math.min(TOTAL, a + per), out = path.join(dir, `seg_${s}.mp4`), done = path.join(dir, `seg_${s}.ok`);
  if (fs.existsSync(done) && fs.existsSync(out)) { console.log(`seg ${s}: already rendered`); continue; }
  const t0 = Date.now();
  const { browser, page } = await openDemo(HERE, {});
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-pix_fmt', 'yuv420p', `seg_${s}.mp4`], { cwd: dir, stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((r) => ff.on('close', r));
  for (let f = a; f < b; f++) {
    await page.evaluate((t) => window.render(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 98 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); const code = await closed; await browser.close();
  if (code !== 0) { console.error(`seg ${s}: ffmpeg exit ${code}`); process.exit(1); }
  fs.writeFileSync(done, String(b - a));
  console.log(`seg ${s}: frames ${a}–${b - 1} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
closeServer();
const have = [...Array(NS)].every((_, s) => fs.existsSync(path.join(dir, `seg_${s}.ok`)));
if (have) {
  fs.writeFileSync(path.join(dir, 'segs.txt'), [...Array(NS)].map((_, s) => `file 'seg_${s}.mp4'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'segs.txt', '-c', 'copy', path.join(HERE, 'out', 'video.mp4')], { cwd: dir, stdio: ['ignore', 'inherit', 'inherit'] });
  console.log('joined → out/video.mp4', TOTAL, 'frames');
} else console.log('not all segments are rendered yet');
