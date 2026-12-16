// Runs the game worker (shared/game.js) and the phone-side network code (shared/net.js, shared/proto.js) inside Node.
// A headless browser for the big screen plus the test phones does not always fit in this machine's memory; the rules and
// the networking do not need a browser at all, so the tests that are about those run here. (What the pages look like
// and whether a real page works is still tools/online-test.mjs.)
//   const h = boot('https://kaizen-cny-games.vercel.app/', '?dur=40');  h.start();  h.act('start');  h.last('net')
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const root = path.resolve(import.meta.dirname, '..');

// One game per process: the scripts are loaded into this realm as the browser would load them into a worker.
export function boot(base, search = '', { game = true } = {}) {
  const u = new URL(base);
  globalThis.self = globalThis;
  globalThis.location = { protocol: u.protocol, host: u.host, search };
  const load = f => vm.runInThisContext(fs.readFileSync(path.join(root, 'shared', f), 'utf8'), { filename: f });
  const out = new Map(), subs = [];
  globalThis.importScripts = (...files) => files.forEach(load);
  globalThis.postMessage = m => { out.set(m.t, m); for (const f of subs) f(m); };
  if (game) load('game.js'); else { load('proto.js'); load('net.js'); }
  const post = m => globalThis.onmessage({ data: m });
  const peek = expr => vm.runInThisContext(expr);            // the worker's own variables, for example peek('pl')
  return {
    P: globalThis.P, Net: globalThis.Net, peek,
    on: f => subs.push(f), last: t => out.get(t),
    start(saved = {}) { post({ t: 'init', saved: { code: globalThis.Net.newCode(), key: globalThis.Net.newKey(), pin: '000000', roster: [], dur: 150, ...saved }, FW: 1456, FH: 808 }); },
    act: (c, m) => post({ t: 'act', c, m }),
    code: () => peek('code'), phase: () => peek('phase'),
    ready: async (ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const n = out.get('net'); if (n && n.status === 'ready') return true; await new Promise(r => setTimeout(r, 100)); } return false; },
    close: () => { try { peek('net && net.close()'); } catch { } },
  };
}
