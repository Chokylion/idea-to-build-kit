// One frame per subtitle piece, cut from the finished film into contact sheets (out/review/subs_N.jpg, 30 frames each).
//   node films/mh-wafersort/tools/subsheet.mjs
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = JSON.parse(fs.readFileSync(path.join(HERE, 'subs.json'), 'utf8'));
const frames = S.map((s) => Math.round(((s.t0 + s.t1) / 2) * 24));
const rev = path.join(HERE, 'out', 'review'); fs.mkdirSync(rev, { recursive: true });
for (const f of fs.readdirSync(rev)) if (/^subs_[0-9]+[.]jpg$/.test(f)) fs.rmSync(path.join(rev, f));
const filt = path.join(HERE, 'out', 'subs_select.txt');
fs.writeFileSync(filt, "select='" + frames.map((n) => 'eq(n,' + n + ')').join('+') + "',scale=640:-1,tile=5x6:padding=6:color=white");
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(HERE, 'MH-WaferSort-5min-EN-voice.mp4'), '-/filter:v', filt, '-fps_mode', 'passthrough', '-q:v', '3', path.join(rev, 'subs_%d.jpg')], { stdio: 'inherit' });
console.log('subtitle sheets:', frames.length, 'frames');
