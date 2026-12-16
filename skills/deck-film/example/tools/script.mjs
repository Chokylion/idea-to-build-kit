// Write the dubbing script: every narration line with the time it starts and ends in the film.
//   node films/mh-wafersort/tools/script.mjs   → script-EN.json and DUBBING-SCRIPT.md
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TL = JSON.parse(fs.readFileSync(path.join(HERE, 'timeline.json'), 'utf8'));
const lines = JSON.parse(fs.readFileSync(path.join(HERE, 'voice', 'lines_en.json'), 'utf8'));
const NAMES = { S01: 'The question', S02: 'Where MH sits', S03: 'One lot through MH', S04: 'Where a shift goes', S05: 'How MH decide today', S05B: 'Why MH withdraw a day ahead', S06: 'Can the EWB stand alone?',
  S09: 'One button, a 24 h list', S10: 'What we measured', S11: 'Same team, more time' };
const mm = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const out = lines.map((l) => ({ id: l.id, scene: l.scene, start: +TL.lines[l.id].t0.toFixed(2), end: +TL.lines[l.id].t1.toFixed(2), seconds: +(TL.lines[l.id].t1 - TL.lines[l.id].t0).toFixed(2), text: TL.lines[l.id].text }));   // the timeline's text has no split marks
fs.writeFileSync(path.join(HERE, 'script-EN.json'), JSON.stringify(out, null, 1));
let md = `# Dubbing script (English)\n\nFilm length ${TL.dur.toFixed(2)} s. Record over \`MH-WaferSort-5min-EN-music.mp4\` (music and sound effects only).\nEach line should start at "Start" and be finished by "End"; the picture is timed to these moments.\nThe "seconds" column is how long the placeholder voice takes, so you know how fast to read.\n`;
let sc = '';
for (const l of out) {
  if (l.scene !== sc) { sc = l.scene; const s = TL.scenes[sc]; md += `\n## ${sc} · ${NAMES[sc] || ''} (${mm(s.t0)} – ${mm(s.t0 + s.dur)})\n\n| Start | End | Seconds | Line |\n|---|---|---|---|\n`; }
  md += `| ${mm(l.start)} | ${mm(l.end)} | ${l.seconds.toFixed(1)} | ${l.text} |\n`;
}
fs.writeFileSync(path.join(HERE, 'DUBBING-SCRIPT.md'), md);
console.log('script written:', out.length, 'lines,', out.reduce((a, l) => a + l.text.split(/\s+/).length, 0), 'words');
