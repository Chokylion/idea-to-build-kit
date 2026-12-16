// Builds report-online.html from the test results in shots/.
//   node tools/rules-test.mjs                                     -> rules.json        (mystery-box rules, one by one)
//   node tools/items-look.mjs                                     -> items.json + pictures (mystery boxes with real pages)
//   node tools/predict-test.mjs                                   -> predict.json      (how the game feels at different delays, no network)
//   BASE=… N=60 OUT=lite-60.json node tools/lite-test.mjs         -> lite-60 / lite-100 / lite-150 / lite-burst / lite-soak
//   BASE=… node tools/online-test.mjs                             -> online.json + screenshots (real pages in a browser)
//   node tools/report-online.mjs
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(root, 'shots', f), 'utf8')); } catch { return null; } };
const on = read('online.json'), pred = read('predict.json'), burst = read('lite-burst.json'), soak = read('lite-soak.json'), rules = read('rules.json'), items = read('items.json');
const sizes = ['lite-60.json', 'lite-100.json', 'lite-150.json'].map(read).filter(Boolean);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const when = d => d ? new Date(d).toLocaleString('th-TH') : '-';
const list = cs => `<ul>${cs.map(c => `<li>${c.pass ? '✅' : '❌'} ${esc(c.name)}${c.info ? `<small>${esc(c.info)}</small>` : ''}</li>`).join('')}</ul>`;
const passed = cs => `ผ่าน <b>${cs.filter(c => c.pass).length} / ${cs.length}</b> ข้อ`;
const sec = ms => (ms / 1000).toFixed(1) + ' วิ';
const figs = shots => `<div class="row">${shots.map(([cap, f]) => `<figure class="${/phone/.test(f) ? 'p' : 'w'}"><a href="${f}"><img src="${f}"></a><figcaption>${esc(cap)}</figcaption></figure>`).join('')}</div>`;
// the tools print their checks in English; this page is in Thai
const TH_PRED = ['เลี้ยว 90° แล้วมือถือเห็นผลเร็วเท่าที่ความเร็วหมุนของเกมให้ได้ ทุกระดับ ping', 'หัวลูกศรไม่กระตุกกลับระหว่างเลี้ยว (ไม่เกิน 3°)', 'มือถือวาดตัวเองตรงกับที่จอใหญ่จะให้อยู่ (ไม่เกิน 0.35 ช่องเมื่อ ping ไม่เกิน 300 ms)', 'วนเป็นวงกลมกี่รอบก็ไม่หมุนกลับทางยาว', 'ผู้เล่นคนอื่นเคลื่อนสม่ำเสมอบนจอมือถือ (ไม่หยุดนิ่ง ไม่สม่ำเสมอไม่เกิน 10%)', 'เน็ตสะดุด 0.37 วิ: คนอื่นยังเคลื่อนต่อ และไม่กระโดดเกิน 1 ช่อง'];
const TH_LITE = ['ทุกเครื่องเข้าห้องได้', 'รอใน Lobby จนครบเวลา ทุกเครื่องยังอยู่ในห้อง', 'ทุกเครื่องได้ข้อมูลครบตามจำนวนครั้งต่อวินาที', 'ทุกเครื่องได้แผนที่ครบและเห็นหน้าจบรอบ', 'ไม่มีสะดุดทั้งห้องที่ไม่ได้มาจากตัวทดสอบเอง', 'ไม่มีเครื่องไหนหลุดระหว่างรอบ', 'มือถือวาดตัวเองตรงกับตำแหน่งที่เกมจะให้อยู่ (ไม่เกิน 0.35 ช่อง และดีกว่าวิธีเดิม)', 'คนที่บังคับเองยึดพื้นที่ได้', 'กล่องสุ่มโผล่ มีคนเก็บได้ และไอเทมออกครบทุกชนิด', 'เลเซอร์ถูกยิง และมือถือทุกเครื่องได้รับแจ้ง'];
const thai = (cs, names) => cs.map((c, i) => ({ ...c, name: names[i] || c.name }));

// ---- 1. mystery boxes
const box = !rules && !items ? '' : `<h2>1 · กล่องสุ่ม (ใหม่)</h2>
<table class="grid"><tr><th>ได้อะไร</th><th>ผล</th><th>นาน</th></tr>
<tr><td>🚀 บูสต์</td><td>วิ่งเร็วขึ้น 1.6 เท่า</td><td>4 วิ</td></tr>
<tr><td>🖌 เส้นใหญ่</td><td>หางกว้าง 3 ช่อง วงที่ปิดได้จึงหนาขึ้นและยึดได้มากขึ้น (แต่โดนตัดง่ายขึ้นด้วย)</td><td>7 วิ</td></tr>
<tr><td>⚡ เลเซอร์</td><td>ถือไว้แล้วกดปุ่ม "ยิง" บนมือถือ: ลำแสงตรงไปข้างหน้า 9 ช่อง โดนศัตรูหรือหางศัตรู = ตัดทิ้ง ไม่โดนเพื่อนร่วมทีม</td><td>ถือได้ 6 วิ แล้วยิงเอง</td></tr>
<tr><td>×2 … ×5 แต้มคูณ</td><td>ฆ่าได้ 1 คน = แต้มส่วนตัวที่ยึดได้หลังจากนั้นคูณ 2 ฆ่าต่ออีกเป็น ×3 … สูงสุด ×5 (พื้นที่ของทีมนับตามจริง)</td><td>15 วิ หลังฆ่าครั้งล่าสุด</td></tr></table>
<p class="note">กล่อง ? สีทองโผล่บน wafer ราว 1 กล่องต่อผู้เล่น 5 คน (3–16 กล่อง) · 25 วินาทีสุดท้ายออกสองเท่า · ขับผ่านเพื่อเก็บ สุ่มได้หนึ่งอย่าง · ตายแล้วไอเทมและตัวคูณหาย · ปิด/เปิดได้ที่หน้า Admin หรือกด I บนจอใหญ่ (เปิดเป็นค่าเริ่มต้น)</p>
${rules ? `<h3>ตรวจกติกาทีละข้อ บนตัวเกมจริง · ${when(rules.when)}</h3><p class="sum">${passed(rules.checks)}</p>${list(rules.checks)}` : ''}
${items ? `<h3>หน้าเว็บจริง: จอใหญ่ + มือถือ 1 เครื่อง + หน้า Admin · มือถือถูกขับไปหากล่องที่ใกล้ที่สุด · ${when(items.when)}</h3><p class="sum">${passed(items.checks)}</p>${list(items.checks)}${figs(items.shots)}` : ''}`;

// ---- 2. how it feels on the phone
const feel = !pred ? '' : `<h2>2 · ความลื่นบนมือถือ (จำลองการหน่วงของเน็ต)</h2>
<p class="note">ผู้เล่นหนึ่งคนเลี้ยว 90° ซ้ำๆ และผู้เล่นอีกคนวิ่งอยู่บนจอ · ข้อความถูกหน่วงตามค่า ping · ใช้กติกาเคลื่อนที่เดียวกับจอใหญ่และโค้ดตัวจริงของหน้ามือถือ · การเลี้ยวเองใช้เวลา ${pred.idealMs} ms · ${when(pred.when)}</p>
<h3>ตัวคุณเอง</h3>
<table class="grid"><tr><th>ping (ไป-กลับ)</th><th>เดิม: เห็นผลใน</th><th>ตอนนี้</th><th>เดิม: หัวลูกศรกระตุกกลับ</th><th>ตอนนี้</th><th>เดิม: วาดตัวเองห่างจากจริง</th><th>ตอนนี้</th></tr>
${pred.rows.map(r => `<tr><td>${r.rtt} ms${r.jitter ? `<small>แกว่ง ${r.jitter} ms</small>` : ''}</td><td>${r.old.respMs} ms</td><td><b>${r.now.respMs} ms</b></td><td>${r.old.twitchWorstDeg}°</td><td><b>${r.now.twitchWorstDeg}°</b></td><td>${r.old.errCells} ช่อง</td><td><b>${r.now.errCells} ช่อง</b></td></tr>`).join('')}</table>
<h3>ผู้เล่นคนอื่นบนจอของคุณ</h3>
<table class="grid"><tr><th>ping</th><th>เดิม: หยุดนิ่ง</th><th>ตอนนี้</th><th>เดิม: กระโดดมากสุด</th><th>ตอนนี้</th><th>เดิม: เคลื่อนไม่สม่ำเสมอ</th><th>ตอนนี้</th></tr>
${[...pred.rows, pred.hiccup].filter(Boolean).map(r => `<tr><td>${r.rtt} ms${r.jitter ? `<small>แกว่ง ${r.jitter} ms</small>` : ''}${r.stall ? `<small>เน็ตสะดุด ${r.stall} ms หนึ่งครั้ง</small>` : ''}</td><td>${r.othersOld.stillPerS} เฟรม/วิ</td><td><b>${r.othersNow.stillPerS}</b></td><td>${r.othersOld.jumpCells} ช่อง</td><td><b>${r.othersNow.jumpCells} ช่อง</b></td><td>${r.othersOld.unevenPct}%</td><td><b>${r.othersNow.unevenPct}%</b></td></tr>`).join('')}</table>
<p class="note">ตัวคุณเอง: เดิมมือถือวาดจากข้อมูลล่าสุดของจอใหญ่ ซึ่งยังไม่รวมคำสั่งที่เพิ่งส่งไป ยิ่ง ping สูงยิ่งเห็นผลช้า · ตอนนี้มือถือจำสิ่งที่ตัวเองส่งแล้วเล่นซ้ำทับข้อมูลที่ได้ (มองล่วงหน้าไม่เกิน 300 ms)<br>
คนอื่น: เดิมมือถือวางคนอื่นระหว่างข้อมูลสองชุดล่าสุดตามเวลาที่ข้อมูล "มาถึง" ทำให้หยุดชั่วขณะแล้วกระโดดทุกครั้งที่ข้อมูลใหม่มา (15 ครั้ง/วิ) และค้างเมื่อเน็ตสะดุด · ตอนนี้ใช้จังหวะการส่งจริงของจอใหญ่ เก็บข้อมูลสามชุด และถ้าข้อมูลมาช้าก็ให้วิ่งต่อไปตามทิศเดิม (ไม่เกิน 0.35 วิ)<br>
แก้บั๊กด้วย: วนตามเข็มสะสมเกินราวสองรอบ ผู้เล่นจะหมุนกลับทางยาว · จำลองวน 20 วินาที เดิมหมุนผิดทาง ${pred.circles.before} ก้าว ตอนนี้ ${pred.circles.now}</p>
<p class="sum">${passed(pred.checks)}</p>${list(thai(pred.checks, TH_PRED))}`;

// ---- 3. a whole room scanning at once
const BEFORE = [[18.5, 12425, 81], [23.3, 11620, 89], [17.7, 6281, 82]];      // measured on the live site, 11 Dec 2026, before the fix: [everyone in after s, median ms, phones over 3 s]
const crowd = !burst ? '' : `<h2>3 · ถ้าทุกคนสแกน QR พร้อมกัน (${burst.n} เครื่อง ในวินาทีเดียวกัน บนเว็บจริง)</h2>
<table class="grid"><tr><th></th><th>เดิม (วัด 3 รอบ)</th><th>ตอนนี้</th></tr>
<tr><td>เข้าครบทุกเครื่องภายใน</td><td>${BEFORE.map(b => b[0]).join(' / ')} วิ</td><td><b>${burst.join.allInS} วิ</b></td></tr>
<tr><td>ครึ่งห้องเข้าได้ภายใน</td><td>${BEFORE.map(b => sec(b[1])).join(' / ')}</td><td><b>${sec(burst.join.medianMs)}</b></td></tr>
<tr><td>เครื่องที่รอเกิน 3 วิ</td><td>${BEFORE.map(b => b[2]).join(' / ')} จาก 100</td><td><b>${burst.join.over3s} จาก ${burst.n}</b></td></tr>
<tr><td>เซิร์ฟเวอร์ที่ Vercel เปิดให้</td><td>3 ตัวขึ้นไป</td><td>${burst.join.instances.length} ตัว (${burst.join.instances.join(' / ')} เครื่อง)</td></tr></table>
<p class="note">สาเหตุ: เมื่อคนเข้าพร้อมกัน Vercel เปิดเซิร์ฟเวอร์เพิ่มหลายตัว มือถือที่ไปตกตัวที่จอใหญ่ยังไปไม่ถึงต้องลองใหม่ · มือถือรู้ผลใน 0.5 วิ แต่โค้ดเดิมรอให้เซิร์ฟเวอร์ปิดสายก่อน ซึ่งบน Vercel ใช้เวลา 5 วิ ทุกครั้ง (วัดได้) · ตอนนี้ลองใหม่ทันที และจอใหญ่เร่งหาเซิร์ฟเวอร์ใหม่ทันทีที่เห็นคนเข้าติดกัน · ${when(burst.when)}<br>
ถ้าทยอยเข้า (100 เครื่องใน 5 วิ): ครึ่งห้องเข้าได้ใน 0.3 วิ ช้าสุด 0.5 วิ</p>`;

// ---- 4. room sizes, one column each
const stallText = l => { const c = l.play.stallCause, n = c.tester + c.neither; return n ? `${n} ครั้ง<small>ตัวทดสอบค้างเอง ${c.tester} · ไม่พบสาเหตุในเครื่อง ${c.neither}</small>` : '<b>ไม่มี</b>'; };
const row = (name, f) => `<tr><td>${name}</td>${sizes.map(l => `<td>${f(l)}</td>`).join('')}</tr>`;
const scale = !sizes.length ? '' : `<h2>4 · รับคนได้กี่คน: มือถือจำลอง ${sizes.map(l => l.n).join(' / ')} เครื่อง บนเว็บจริง (เปิดกล่องสุ่ม)</h2>
<table class="grid"><tr><th></th>${sizes.map(l => `<th>${l.n} เครื่อง</th>`).join('')}</tr>
${row('ผลตรวจ', l => passed(l.checks))}
${row('เข้าห้องได้', l => `<b>${l.join.joined} / ${l.n}</b><small>กลาง ${l.join.medianMs} ms · ช้าสุด ${l.join.slowestMs} ms</small>`)}
${row('ได้ข้อมูลระหว่างเล่น', l => `<b>${l.play.fps} ครั้ง/วิ</b><small>เครื่องที่ได้น้อยสุด ${l.play.fpsMin}</small>`)}
${row('ช่วงห่างระหว่างข้อมูล', l => `เฉลี่ย ${l.play.gapAvg} ms<small>99% ไม่เกิน ${l.play.gapP99} ms · นานสุด ${l.play.gapMax} ms</small>`)}
${row('ดีเลย์ไป-กลับ (ping)', l => `กลาง <b>${l.play.pingMed} ms</b><small>95% ไม่เกิน ${l.play.pingP95} ms</small>`)}
${row('วาดตัวเองห่างจากตำแหน่งจริง', l => `<b>${l.drawn.nowMed} ช่อง</b><small>วิธีเดิม ${l.drawn.beforeMed} ช่อง</small>`)}
${row('ข้อมูลที่มือถือรับ', l => `${l.play.kbps} KB/วิ`)}
${row('กล่องสุ่มในรอบ', l => l.items ? `${l.items.boxes} กล่อง<small>บูสต์ ${l.items.b} · เส้นใหญ่ ${l.items.w} · เลเซอร์ ${l.items.l} (ยิงโดน ${l.items.laserKills})</small>` : '-')}
${row('เกมเดินช้าสุดต่อก้าว', l => `${l.play.hostTickMaxMs} ms`)}
${row('สะดุดทั้งห้อง (เกิน 0.35 วิ)', stallText)}
${row('การเชื่อมต่อหลุด', l => `${l.play.phoneDrops} ครั้ง`)}
${row('ทดสอบเมื่อ', l => `<small>${when(l.when)}<br>เล่น ${l.playS} วิ</small>`)}</table>
<p class="note">ทดสอบด้วย tools/lite-test.mjs: ตัวเกมจริง (shared/game.js) และโค้ดเครือข่ายจริงของหน้ามือถือ (shared/net.js) รันใน Node ต่อเข้าเว็บจริง ไม่ใช้เบราว์เซอร์ เพราะเครื่องทดสอบ RAM เหลือน้อย · มือถือจำลองส่งทิศทางแบบเดียวกับหน้าจริง และกดยิงเมื่อได้เลเซอร์ · ทั้งหมดรันบนโน้ตบุ๊กเครื่องเดียว ใช้เน็ตเส้นเดียว<br>
"สะดุดทั้งห้อง" = มือถือเกินครึ่งห้องไม่ได้ข้อมูลเกิน 0.35 วิ พร้อมกัน · ในการวัด 100 เครื่องก่อนหน้านี้ 2 จาก 4 รอบมีสะดุดแบบนี้รอบละ 1 ครั้ง (0.37 วิ) โดยตัวทดสอบและตัวเกมไม่ได้ค้าง จึงเป็นที่เครือข่าย (เน็ตของเครื่องทดสอบหรือฝั่ง Vercel แยกไม่ได้จากเครื่องเดียว) · ตอนนี้ถ้าเกิดขึ้น มือถือจะให้ทุกคนวิ่งต่อแทนที่จะค้าง (ดูข้อ 2)</p>`;

const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>รายงานตรวจงาน · Firecracker Yield Online</title>
<style>@font-face{font-family:Mitr;src:url(shared/Mitr-Regular.ttf)}@font-face{font-family:Mitr;src:url(shared/Mitr-SemiBold.ttf);font-weight:600}
body{font-family:Mitr,sans-serif;background:#1a0509;color:#FFF4D6;margin:0;padding:28px 40px 60px;line-height:1.5}
h1{color:#FFD86B;margin:0 0 4px}h2{color:#FFD86B;margin:34px 0 8px;border-bottom:1px solid #F2B70544;padding-bottom:6px}h3{color:#ffe9cf;margin:18px 0 6px;font-size:17px}
ul{padding-left:4px;list-style:none;margin:6px 0}li{margin:5px 0;font-size:16px}li small{display:block;opacity:.6;font-size:13px;margin-left:26px}
table{border-collapse:collapse;font-size:15px}td{padding:5px 14px 5px 0;vertical-align:top;border-bottom:1px solid #ffffff14}td:first-child{opacity:.7;white-space:nowrap}
table.grid td,table.grid th{padding:7px 26px 7px 0;text-align:left}table.grid th{color:#FFD86B;font-weight:600;font-size:16px;border-bottom:1px solid #F2B70566;vertical-align:bottom}
table.grid small{display:block;opacity:.6;font-size:13px}table.grid b{color:#3DDC97}
.row{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}figure{margin:0}figure.w{width:46%;min-width:420px}figure.p{width:17%;min-width:170px}
img{width:100%;border:2px solid #F2B70566;border-radius:10px;display:block}figcaption{font-size:14px;opacity:.85;margin-top:4px}
.sum{font-size:20px;margin:8px 0 0}.sum b{color:#3DDC97}a{color:#9CF0FF}.note{opacity:.7;font-size:14px}.warn{color:#FFB86B;font-size:15px;margin:6px 0}</style></head><body>
<h1>รายงานตรวจงาน · Firecracker Yield (เกมยึดพื้นที่) ออนไลน์</h1>
<p class="note">เล่นจริง: <a href="https://kaizen-cny-games.vercel.app/yield-online.html">kaizen-cny-games.vercel.app/yield-online.html</a> (จอใหญ่) · มือถือสแกน QR บนจอ · Admin: กด A บนจอใหญ่ · ปิด/เปิดกล่องสุ่ม: กด I</p>
${box}${feel}${crowd}${scale}
${soak ? `<h2>5 · เปิดห้องค้างเกิน 5 นาที แล้วเล่นต่อ</h2><p class="note">Vercel ตัดทุกการเชื่อมต่อที่อายุราว 5 นาที (วัดได้ 308 วิ) จอใหญ่และมือถือจึงสลับไปใช้การเชื่อมต่อใหม่เองระหว่างรอ · ทดสอบบน ${esc(soak.base)} ${soak.n} เครื่อง รอ ${soak.wait} วิ แล้วเล่น ${soak.playS} วิ · ${when(soak.when)} (ก่อนเพิ่มกล่องสุ่ม โค้ดเชื่อมต่อไม่ได้เปลี่ยนหลังจากนั้น)</p>
<p class="sum">${passed(soak.checks)} · มือถือสลับการเชื่อมต่อ ${soak.lobby.phoneSwaps} ครั้ง · จอใหญ่ ${soak.lobby.bigScreen.swaps} ครั้ง · หลุด ${soak.play.phoneDrops} ครั้ง</p>${list(thai(soak.checks, TH_LITE))}` : ''}
${on ? `<h2>6 · ทดสอบทั้งระบบด้วยหน้าเว็บจริง (จอใหญ่ + มือถือ 6 เครื่อง + หน้า Admin ใน Edge)</h2>
<p class="sum">${passed(on.checks)} · ${on.live ? 'บนเว็บจริง ' : 'ในเครื่อง '}${esc(on.base)} · ${when(on.when)}</p>${list(on.checks)}
<h2>ภาพหน้าจอ</h2>${figs(on.shots)}` : ''}
<h2>สิ่งที่ยังไม่ได้พิสูจน์</h2><ul>
<li>⚠ ยังไม่ได้ลองกับมือถือจริง 60 เครื่องบน Wi-Fi/4G ของงานจริง (ทดสอบด้วยมือถือจำลองจากเครื่องเดียว และหน้าเว็บจริงไม่เกิน 6 หน้า)</li>
<li>⚠ ความสมดุลของกล่องสุ่ม (ถี่แค่ไหน เลเซอร์แรงไปไหม ตัวคูณมากไปไหม) ตั้งจากการคาดคะเนและการเล่นของบอท ยังไม่มีคนจริงลองเล่น</li>
<li>⚠ ความลื่นบนมือถือ (ข้อ 2) วัดจากการจำลองและจากตำแหน่งที่คำนวณบนเว็บจริง ยังไม่ได้ให้คนจริงลองจับความรู้สึก</li>
<li>⚠ มือถือจำลองทั้งหมดใช้อินเทอร์เน็ตเส้นเดียวกับจอใหญ่ จึงยังไม่ได้วัดกรณีที่ Wi-Fi ของห้องจัดงานแน่นหรือสัญญาณมือถืออ่อน · เน็ตของเครื่องจอใหญ่สำคัญที่สุด: ถ้าสะดุด ทั้งห้องสะดุดพร้อมกัน</li>
<li>⚠ ห้ามอัปเดตเว็บ (deploy) ระหว่างงาน: คนที่ต่อใหม่จะไปเวอร์ชันใหม่ คนเดิมค้างเวอร์ชันเก่า</li></ul>
</body></html>`;
fs.writeFileSync(path.join(root, 'report-online.html'), html);
console.log('report-online.html written');
