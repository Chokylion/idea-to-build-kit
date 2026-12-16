// Numbers, wording and subtitle audit of everything drawn as text on the overlay (screenshots are images and are checked by eye).
//   node films/mh-wafersort/tools/audit.mjs        (run from the library root)
// Fails (exit 1) if a number appears that is not in FACTS.md, if a forbidden word or a real ID appears,
// if any Thai text is drawn (English version), or if a number that needs its caption is on screen without it.
// Subtitles: every piece must be on screen with the script's own words, inside the frame, and the overlay under
// its pill must be one flat colour before the pill is drawn (so it never covers a text, card, image or line).
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = process.env.LIB || path.resolve(HERE, '../..');
const { openDemo, closeServer } = await import('file://' + path.join(LIB, 'core/render/page.mjs').replace(/\\/g, '/'));

// every number token that may appear in overlay text or in a subtitle (FACTS.md, English version)
const ALLOWED = new Set(('1 2 3 4 5 6 7 8 10 11 12 13 14 15 17 18 19 20 21 23 24 25 27 28 29 30 33 34 40 41 43 45 46 48 49 50 54 56 61 62 64 68 69 70 72 73 75 80 82 83 84 85 88 90 92 97 140 157 192 224 ' +
  '00 01 04 06 07 08 2026 1,800 7,200 1,500 1,567 1,524 2,055 4.7 14.2 14.7 5.9 7.9 13.8 24.5 62.9 2.2 5.8 1.72 0.93 43.0 1.03 1.00 1.3 87 ' +
  // cut 5: the 24 h list of 16 Nov (names replaced) and the list scored band by band over 26 days
  '16 26 57 66 76 78 86 103 116 1,318 795 386 407 81 95 100 0.0 8.6 10.1 10.5 14.1 19.0 20.3 22.0 004 026 028 031 045 046 079 089 0015 0131 0154 0164 0202 0212 0282 0321').split(' '));
const FORBIDDEN = ['MOVE', 'CHANGE LOG', 'n8n', 'accuracy', 'automatic', 'autopilot', 'job cuts', 'DOT4', 'JCIO', 'EAGLE', 'TERUFLEX', 'MICROFLEX', 'LTXMX'];
// [number text id, caption id]: the caption must be on screen with the number
const PAIRS = [['s01.20', 's01.20c'], ['s10.v1', 's10.c1'], ['s10.w1', 's10.c2'], ['s11.v4', 's11.m4'], ['s11.v0', 's11.m0']];
const MUST_SAY = [['s11.m4', 'estimate'], ['s11.usd', 'estimate'], ['s11.m0', 'assumed'], ['s10.c1', 'best case'], ['s01.20c', 'best case']];
const THAI = /[฀-๿]/;
const STEP = 0.1, DEV_MAX = 7, EDGE = 60;           // subtitle: sample step (s), flat-colour tolerance (0-255), side margin (px)

const SUBS = JSON.parse(fs.readFileSync(path.join(HERE, 'subs.json'), 'utf8'));
const LINES = JSON.parse(fs.readFileSync(path.join(HERE, 'voice', 'lines_en.json'), 'utf8'));
const TLJ = JSON.parse(fs.readFileSync(path.join(HERE, 'timeline.json'), 'utf8'));
const clean = (x) => x.replace(/\s*\|\s*/g, ' ').trim();
const bad = [], seen = new Map(), missCap = new Map();

// the subtitle pieces are the script, word for word
for (const l of LINES) {
  const joined = SUBS.filter((s) => s.line === l.id).map((s) => s.text).join(' ');
  if (joined !== clean(l.text)) bad.push(`subtitle pieces of ${l.id} differ from the script: "${joined}"`);
  if (!TLJ.lines[l.id] || TLJ.lines[l.id].text !== clean(l.text)) bad.push(`timeline text of ${l.id} differs from the script`);
}
for (const s of SUBS) {
  for (const n of s.text.match(/\d+(?:[.,]\d+)?/g) || []) if (!ALLOWED.has(n)) bad.push(`number "${n}" not in FACTS.md: subtitle ${s.id} "${s.text}"`);
  for (const w of FORBIDDEN) if (s.text.includes(w)) bad.push(`forbidden "${w}": subtitle ${s.id} "${s.text}"`);
  if (THAI.test(s.text) || s.text.includes('|')) bad.push(`subtitle ${s.id} has Thai text or a split mark: "${s.text}"`);
}

const { browser, page } = await openDemo(HERE, {});
const DUR = await page.evaluate(() => { window.__no3d = true; return window.DUR; });     // the checks read the overlay only
let protoOK = 0, protoN = 0, worst = { dev: 0 };
const subSeen = new Map();
for (let i = 0; i * STEP < DUR; i++) {
  const t = +(i * STEP).toFixed(3);
  const { texts, sub } = await page.evaluate((x) => window.AUDIT(x), t);
  const ids = new Map(texts.map((x) => [x.id, x.text]));
  for (const x of texts) {
    if (!seen.has(x.id + '|' + x.text)) seen.set(x.id + '|' + x.text, t);
    for (const n of x.text.match(/\d+(?:[.,]\d+)?/g) || []) if (!ALLOWED.has(n)) bad.push(`number "${n}" not in FACTS.md: ${x.id} "${x.text}"`);
    for (const w of FORBIDDEN) if (x.text.includes(w)) bad.push(`forbidden "${w}": ${x.id} "${x.text}"`);
    if (THAI.test(x.text)) bad.push(`Thai text in the English version: ${x.id} "${x.text}"`);
  }
  for (const [id, word] of MUST_SAY) if (ids.has(id) && !ids.get(id).toLowerCase().includes(word)) bad.push(`"${id}" must say "${word}": "${ids.get(id)}"`);
  for (const [num, cap] of PAIRS) if (ids.has(num) && !ids.has(cap)) missCap.set(num, (missCap.get(num) || 0) + 1);
  if (ids.has('s09.w4')) { protoN++; if (ids.has('s09.proto')) protoOK++; }
  // the subtitle at this moment
  const want = SUBS.find((s) => t >= s.t0 + 0.13 && t < s.t1 - 0.13);          // fully faded in
  if (want && (!sub || sub.text !== want.text)) bad.push(`subtitle ${want.id} is not on screen at ${t.toFixed(1)} s`);
  if (sub) {
    const piece = SUBS.find((s) => s.text === sub.text && t >= s.t0 && t < s.t1);
    if (!piece) bad.push(`a subtitle that is not in the script is on screen at ${t.toFixed(1)} s: "${sub.text}"`);
    else subSeen.set(piece.id, (subSeen.get(piece.id) || 0) + 1);
    if (sub.x0 < EDGE || sub.x1 > 1920 - EDGE) bad.push(`subtitle too wide at ${t.toFixed(1)} s (${sub.x0}-${sub.x1}): "${sub.text}"`);
    if (sub.dev > worst.dev) worst = { dev: sub.dev, t, text: sub.text };
    if (sub.dev > DEV_MAX) bad.push(`subtitle covers something at ${t.toFixed(1)} s (overlay under the pill is not flat: ${sub.dev}): "${sub.text}" [${piece ? piece.id : '?'}]`);
  }
}
for (const s of SUBS) if (!subSeen.has(s.id)) bad.push(`subtitle ${s.id} was never on screen: "${s.text}"`);
for (const [num, n] of missCap) if (n > 8) bad.push(`"${num}" is on screen for ${(n * STEP).toFixed(2)} s without its caption`);
if (protoOK < protoN) bad.push(`prototype on screen without its "Prototype" tag in ${protoN - protoOK} of ${protoN} samples`);
await browser.close(); closeServer();
const uniq = [...new Set(bad)];
const head = `texts seen: ${seen.size} · subtitles seen: ${subSeen.size} of ${SUBS.length} · least flat overlay under a subtitle: ${worst.dev} of 255 (limit ${DEV_MAX})`;
fs.writeFileSync(path.join(HERE, 'out', 'audit.txt'), head + '\n' + (uniq.length ? uniq.join('\n') : 'no problems') + '\n');
fs.writeFileSync(path.join(HERE, 'out', 'texts.txt'), [...seen.entries()].map(([k, t]) => `${t.toFixed(2)}\t${k.replace('|', '\t')}`).join('\n') + '\n');
console.log(head);
console.log(uniq.length ? uniq.slice(0, 40).join('\n') + (uniq.length > 40 ? `\n… ${uniq.length - 40} more` : '') : 'audit ok: every number is in FACTS.md, no forbidden wording, no Thai text, captions present, subtitles match the script and cover nothing');
process.exit(uniq.length ? 1 : 0);
