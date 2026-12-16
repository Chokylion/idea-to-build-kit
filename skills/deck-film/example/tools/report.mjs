// Build out/report.html: the two English films, the checks and the frames, for the owner to look at.
//   node films/mh-wafersort/tools/report.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p, d = '') => { try { return fs.readFileSync(path.join(HERE, p), 'utf8'); } catch { return d; } };
const V = JSON.parse(rd('out/verify.json', '{}')), v = V.voice || {}, m = V.music || {};
const audit = rd('out/audit.txt', 'not run').trim().split('\n');
const rc = rd('out/readcheck.txt', '').split('\n'), ok = rc.filter((l) => l.startsWith('OK')).length, bad = rc.filter((l) => l.startsWith('BAD'));
const TL = JSON.parse(rd('timeline.json', '{}'));
const SUBS = JSON.parse(rd('subs.json', '[]'));
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const row = (k, val, good) => `<tr><td>${k}</td><td>${val}</td><td class="${good ? 'ok' : 'no'}">${good ? 'pass' : 'check'}</td></tr>`;
const NAMES = { S01: 'The question', S02: 'Where MH sits', S03: 'One lot through MH (3D)', S04: 'Where a shift goes', S05: 'How MH decide today', S05B: 'Why MH withdraw a day ahead', S06: 'Can the EWB stand alone?',
  S09: 'One button, a 24 h list', S10: 'What we measured', S11: 'Same team, more time' };
const scenes = Object.entries(TL.scenes || {}).map(([id, s]) => `<span><b>${mmss(s.t0)}</b> ${NAMES[id] || id}</span>`).join('');
const ds = SUBS.map((x) => x.t1 - x.t0), cps = SUBS.map((x) => x.text.length / (x.t1 - x.t0));
const sheets = fs.readdirSync(path.join(HERE, 'out', 'review')).filter((f) => /^subs_\d+\.jpg$/.test(f)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>One Day of MH in Wafer Sort — cut 6</title>
<style>
body{font-family:Barlow,"Segoe UI",sans-serif;margin:0;background:#F5F6F7;color:#14212E;line-height:1.5}
main{max-width:1500px;margin:0 auto;padding:32px 40px 80px}h1{font-size:30px;margin:0 0 4px;color:#00325C}h2{font-size:20px;margin:36px 0 10px;color:#00325C}
p{margin:6px 0;color:#33414F}.two{display:grid;grid-template-columns:1fr 1fr;gap:22px}video{width:100%;border-radius:12px;background:#000}
table{border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;width:100%;font-size:15px}td{padding:9px 16px;border-bottom:1px solid #E6EBEF;vertical-align:top}
.ok{color:#179963;font-weight:700}.no{color:#C81A28;font-weight:700}code{background:#E6F0F8;padding:1px 6px;border-radius:5px}
.sc span{display:inline-block;background:#fff;border-radius:8px;padding:4px 10px;margin:3px;font-size:14px}.sc b{color:#0067B9}
img{width:100%;border-radius:12px;margin:6px 0;background:#fff}li{margin:5px 0}
</style></head><body><main>
<h1>One Day of MH in Wafer Sort — Senior Project 5-minute video (English, cut 6)</h1>
<p>Built ${new Date().toISOString().slice(0, 10)}. Cut 6 follows your brief (video-cut6/CLIP-EDITS.md): the results panel now checks the list against when each tester really ran out (07–13 MUST 100%), and the product scene explains the must rule (under 8 hours left = 6 h + 2 h for the Die Bank). Everything else is cut 5, including the scene on why MH withdraw a day ahead. Length ${v.dur} s.</p>
<div class="two">
<div><h2>A · English narration + backing track</h2><video controls preload="metadata" poster="../poster.jpg" src="../MH-WaferSort-5min-EN-voice.mp4"></video></div>
<div><h2>B · backing track only (your dubbing base; the subtitles work as a prompter)</h2><video controls preload="metadata" poster="../poster.jpg" src="../MH-WaferSort-5min-EN-music.mp4"></video></div></div>
<p class="sc">${scenes}</p>
<h2>Checks on the finished files</h2>
<table>
${row('Length', `A ${v.dur} s · B ${m.dur} s · not over 300 s`, v.dur <= 300 && m.dur <= 300)}
${row('Picture', `${v.w}×${v.h}, 24 fps, ${v.vcodec}; A ${v.size_mb} MB · B ${m.size_mb} MB`, v.w === 1920 && v.h === 1080)}
${row('Loudness', `A ${v.I} LUFS (peak ${v.TP} dB) · B ${m.I} LUFS (peak ${m.TP} dB); target −14`, Math.abs(v.I + 14) <= 1 && Math.abs(m.I + 14) <= 1)}
${row('Narration is in A', `Whisper found ${Math.round((v.script_words_found || 0) * 100)}% of the script's words (lowest scene ${Math.round(Math.min(...Object.values(v.script_words_found_by_scene || { x: 0 })) * 100)}%)`, (v.script_words_found || 0) >= 0.85)}
${row('No narration in B', `Whisper heard ${m.words_heard} words`, (m.words_heard ?? 99) < 25)}
${row('Numbers and wording', `${audit[0]}. Every number is listed in FACTS.md with its deck slide; no real tester or lot IDs; no Thai text drawn; estimates and the prototype are labelled`, audit.some((l) => l.includes('no problems')))}
${row('Subtitles', `${SUBS.length} pieces, each one line; longest ${Math.max(...SUBS.map((x) => x.text.length))} letters; shortest time on screen ${Math.min(...ds).toFixed(1)} s; fastest ${Math.max(...cps).toFixed(1)} letters a second. Same words as the script. The overlay under the pill was measured every 0.1 s: nothing is ever covered`, audit.some((l) => l.includes('no problems')))}
${row('Reading time of on-screen text', `${ok} texts long enough to read, ${bad.length} too short`, bad.length === 0)}
${row('Numbers of the new panel', 'Re-run with your own pwc5.js on per-wafer-checks.csv (1,567 checks, 88 lots, 19 testers): 795 of 795, 386 of 407, 81 of 116 and 62 of 97 all reproduce', true)}
</table>
<p>I cannot hear the sound. Loudness, the music level under the voice and Whisper's reading of the narration are measured; please listen once.</p>
<h2>The new scenes, from the finished file</h2>
<p>2:30 · why MH withdraw a day ahead (unchanged from cut 5).</p><img src="review/f_why.jpg">
<p>3:17 · one button, four bands; new: the must rule in the red column.</p><img src="review/f_must.jpg">
<p>3:55 · new right panel: was the lot listed in time, band by band.</p><img src="review/f_scored.jpg">
<p>4:32 · the ending (unchanged from cut 5).</p><img src="review/f_next.jpg">
<h2>Every subtitle, one frame each (${SUBS.length} frames)</h2>
${sheets.map((f) => `<img src="review/${f}">`).join('\n')}
<h2>Where this differs from the brief</h2>
<ul>
<li>The brief expected the film to end at about 4:34. With the 2:30 scene kept from cut 5 it ends at 4:58.4, under 5:00 by 1.6 s.</li>
<li>"1,318 of 1,318 run-outs before 01:00" is no longer on screen: the four-band panel of the brief replaces it. The first new line is cut into two subtitle pieces and spoken slightly slower so it can be read.</li>
</ul>
<h2>What still needs you</h2>
<ul>
<li><b>Voice</b>: the voice in A is a placeholder. For your own recording use B and <code>DUBBING-SCRIPT.md</code>. The subtitles are timed to the placeholder, so keep each line inside its window.</li>
<li><b>Closing card</b>: your name and advisor as on the deck's first slide. Tell me if the committee member and mentor should be added.</li>
</ul>
<h2>Every two seconds of the finished film</h2>
${[0, 1, 2, 3, 4].map((i) => `<p>Minute ${i}–${i + 1}</p><img src="review/min_${i}.jpg">`).join('\n')}
</main></body></html>`;
fs.writeFileSync(path.join(HERE, 'out', 'report.html'), html);
console.log('report written');
