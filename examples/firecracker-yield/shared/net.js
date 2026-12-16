// Room transport over WebSocket to /api/room (a Vercel Function; the wire format is in lib/room-core.js).
// It is ordinary wss on port 443, so it works wherever a web page works: company Wi-Fi, guest Wi-Fi, 4G.
//
// Two facts about the platform shape this file (both measured on the live site, see tools/spike*.mjs):
//  1. A new connection can land on any server instance. With few people there is one instance; a burst of people
//     scanning the QR at once makes the platform start more. So the big screen keeps probing with new connections
//     and holds ONE connection on EVERY instance it reaches; it sends each frame down all of them. A phone that
//     lands on an instance the big screen has not reached yet is told "no room here" and connects again.
//  2. Every connection is cut about 5 minutes after it opened (308 s measured). A probe that lands on an instance
//     the big screen already holds replaces the older connection there (new first, old closed after), and phones
//     swap to a fresh connection while they wait in the lobby, so a round never runs into the cut.
(function () {
  const G = typeof window !== 'undefined' ? window : self;      // the big screen's side runs inside the game worker
  const q = new URLSearchParams(location.search);
  const WS = (q.get('ws') || (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host) + '/api/room';
  const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const newCode = () => Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  const newKey = (n = 20) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ALPHA[b % ALPHA.length]).join('');
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ------------------------------------------------------------------ big screen
  // A peer is named "instance:number". h: onReady(), onConn(iid, peerNumbers, isNewInstance), onDown(iid),
  // onLeave(peer), onMsg(peer, text), onTaken(newCode)
  function host(code, key, h) {
    const api = { code, status: 'connecting', pace: 2000, minSwap: 45, swaps: 0, drops: 0, probes: 0 };   // minSwap: only replace a connection older than this (seconds)
    const pool = new Map();                       // iid -> { ws, since, peers:Set<number> }
    let stop = false, started = false, loopT = 0;
    const url = () => `${WS}?room=${api.code}&role=host&key=${key}`;
    const ageOf = e => (performance.now() - e.since) / 1000;
    const setStatus = () => { api.status = pool.size ? 'ready' : started ? 'offline' : 'connecting'; };

    // Open one more connection and see where it lands: 'new' instance, 'swap' (replaced an older connection there),
    // 'dup' (already have a young one there) or 'fail'.
    function probe(minSwap = api.minSwap) {
      return new Promise(res => {
        if (stop) return res('fail');
        api.probes++;
        const s = new WebSocket(url()); s.binaryType = 'arraybuffer';
        let done = false, iid = null; const fin = v => { if (!done) { done = true; res(v); } };
        const to = setTimeout(() => { try { s.close(); } catch { } fin('fail'); }, 6000);
        s.onmessage = e => {
          const d = e.data; if (typeof d !== 'string') return;
          const c = d[0];
          if (c === 'H') {
            clearTimeout(to);
            const hello = JSON.parse(d.slice(1)), cur = pool.get(hello.iid); iid = hello.iid;
            if (cur && ageOf(cur) < minSwap) { try { s.close(); } catch { } return fin('dup'); }
            pool.set(iid, { ws: s, since: performance.now(), peers: cur ? cur.peers : new Set(hello.peers || []) });
            s.send('^');                                             // phone messages on that instance now come to this connection
            if (cur) { api.swaps++; const old = cur.ws; setTimeout(() => { try { old.close(); } catch { } }, 400); }
            const first = !started; started = true; setStatus();
            if (first) h.onReady && h.onReady();
            h.onConn && h.onConn(iid, hello.peers || [], !cur);
            return fin(cur ? 'swap' : 'new');
          }
          if (c === 'E') { clearTimeout(to); s.taken = true; try { s.close(); } catch { } if (!pool.size) { api.code = newCode(); h.onTaken && h.onTaken(api.code); } return fin('fail'); }
          if (!iid) return;
          const ent = pool.get(iid);
          if (c === '+') { ent && ent.peers.add(+d.slice(1)); }
          else if (c === '-') { ent && ent.peers.delete(+d.slice(1)); h.onLeave(iid + ':' + d.slice(1)); }
          else {                                                    // a batch of phone messages, one "number|text" per line
            let a = 0; const L = d.length;
            while (a < L) { let e2 = d.indexOf('\n', a); if (e2 < 0) e2 = L; const i = d.indexOf('|', a); if (i > a && i < e2) h.onMsg(iid + ':' + d.slice(a, i), d.slice(i + 1, e2)); a = e2 + 1; }
          }
        };
        s.onerror = () => { };
        s.onclose = () => {
          clearTimeout(to);
          const cur = iid && pool.get(iid);
          if (cur && cur.ws === s) {                                  // the live connection to that instance is gone
            pool.delete(iid); api.drops++; setStatus();
            for (const n of cur.peers) h.onLeave(iid + ':' + n);
            h.onDown && h.onDown(iid);
            if (!stop) { clearTimeout(loopT); loopT = setTimeout(loop, 150); }
          }
          fin('fail');
        };
      });
    }
    // let go of instances nobody is on any more (always keep the youngest connection)
    function prune() {
      if (pool.size < 2) return;
      let young = null; for (const [iid, e] of pool) if (!young || e.since > pool.get(young).since) young = iid;
      for (const [iid, e] of pool) if (iid !== young && !e.peers.size && ageOf(e) > 90) { pool.delete(iid); try { e.ws.close(); } catch { } }
    }
    // A probe that lands on an instance which is still starting can take seconds to answer. It must not hold up the
    // next one (people are scanning the QR right then), so up to three look around at the same time.
    let flying = 0;
    function loop() {
      if (stop) return;
      if (flying < 3) { flying++; probe().then(() => { flying--; prune(); }); }
      clearTimeout(loopT); loopT = setTimeout(loop, pool.size ? api.pace : 500);
    }
    loop();
    api.look = () => { if (!stop) loop(); };       // look around right now (a crowd has started to arrive), not at the next turn
    // tell the phones on each instance how old our connection there is, so they can move away before it is cut
    setInterval(() => { for (const e of pool.values()) if (e.ws.readyState === 1 && e.peers.size) e.ws.send('*{"t":"ha","a":' + Math.round(ageOf(e)) + '}'); }, 5000);

    api.bcast = bin => { for (const e of pool.values()) if (e.ws.readyState === 1) e.ws.send(bin); };
    api.all = obj => { const m = '*' + JSON.stringify(obj); for (const e of pool.values()) if (e.ws.readyState === 1) e.ws.send(m); };
    const split = peer => { const i = peer.indexOf(':'); return [pool.get(peer.slice(0, i)), peer.slice(i + 1)]; };
    api.to = (peer, obj) => { const [e, n] = split(peer); if (e && e.ws.readyState === 1) e.ws.send('@' + n + '|' + JSON.stringify(obj)); };
    api.kick = peer => { const [e, n] = split(peer); if (e && e.ws.readyState === 1) e.ws.send('!' + n); };
    api.toInstance = (iid, obj) => { const e = pool.get(iid); if (e && e.ws.readyState === 1) e.ws.send('*' + JSON.stringify(obj)); };
    api.buffered = () => { let m = 0; for (const e of pool.values()) m = Math.max(m, e.ws.bufferedAmount); return m; };
    api.info = () => [...pool].map(([iid, e]) => ({ iid, age: Math.round(ageOf(e)), peers: e.peers.size }));
    api.age = () => { let m = 0; for (const e of pool.values()) if (e.peers.size) m = Math.max(m, ageOf(e)); return m; };
    // Before a round: probe until every instance that has phones on it holds a connection younger than maxAge.
    // Returns the instances that are still old (the caller asks the phones there to move).
    api.freshen = async (maxAge = 100, tries = 8) => {
      const old = () => [...pool].filter(([, e]) => e.peers.size && ageOf(e) > maxAge).map(([iid]) => iid);
      for (let i = 0; i < tries && old().length; i++) { await probe(Math.min(45, maxAge)); await sleep(120); }
      return old();
    };
    api.close = () => { stop = true; api.status = 'closed'; clearTimeout(loopT); for (const e of pool.values()) try { e.ws.close(); } catch { } pool.clear(); };
    return api;
  }

  // ------------------------------------------------------------------ phone / admin page
  // h: onOpen() (say hello to the big screen now), onDown(), onMsg(obj), onFrame(arraybuffer), onSearch(tries), onKicked(), onGone()
  // opts.hedge: after this many ms without an answer, try a second connection beside the first (0 = never)
  function join(code, h, opts = {}) {
    const HEDGE = opts.hedge === undefined ? 1200 : opts.hedge;
    const api = { status: 'connecting', iid: null, since: 0, tries: 0, swaps: 0, drops: 0, hedges: 0, log: [] };
    const note = t => { api.log.push(Math.round(performance.now()) + ' ' + t); if (api.log.length > 40) api.log.shift(); };   // for ?debug and the tests
    let ws = null, stop = false, waitT = 0, retryT = 0, hostAge = 0, hostAgeAt = 0;
    const url = `${WS}?room=${code}`;
    // A forgotten tab must not knock on the server for ever (every knock counts against the free plan): wait longer and
    // longer, do nothing while the page is hidden, and stop after about half an hour of not finding the room.
    const wait = () => { const t = api.tries; return t < 4 ? 50 + Math.random() * 100 : t < 15 ? Math.min(120 + t * 40, 700) + Math.random() * 250 : t < 40 ? 2000 + Math.random() * 1000 : t < 90 ? 6000 + Math.random() * 2000 : 20000 + Math.random() * 5000; };
    const retry = ms => {
      clearTimeout(retryT); if (stop) return;
      if (api.tries > 150) { stop = true; api.status = 'gone'; h.onGone && h.onGone(); return; }
      if (typeof document !== 'undefined' && document.hidden) { parked = true; return; }
      retryT = setTimeout(connect, ms);
    };
    let parked = false;
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && !stop && !ws && (parked || api.status === 'connecting')) { parked = false; clearTimeout(retryT); retryT = setTimeout(connect, 50); } });
    // Let go of the current socket and look again at once. The close itself is not waited for: on the live site it can
    // take 5 seconds to come back.
    const leave = s => { if (s !== ws) return; s.gone = true; try { s.close(); } catch { } ws = null; api.status = 'connecting'; api.drops++; h.onDown && h.onDown(); api.tries++; h.onSearch && h.onSearch(api.tries); retry(80); };
    const armWait = s => { clearTimeout(waitT); waitT = setTimeout(() => { if (s === ws && api.status === 'waiting') leave(s); }, 2500); };
    function wire(s, onHello) {
      s.binaryType = 'arraybuffer';
      s.onmessage = e => {
        const d = e.data;
        if (typeof d !== 'string') { if (s === ws) h.onFrame && h.onFrame(d); return; }
        const c = d[0];
        if (c === 'H') { s.hello = JSON.parse(d.slice(1)); onHello(s.hello); }
        else if (s !== ws) return;
        else if (c === 'h') {
          if (d === 'h1') { clearTimeout(waitT); api.status = 'open'; hostAge = 0; hostAgeAt = performance.now(); h.onOpen(); }
          else { api.status = 'waiting'; h.onDown && h.onDown(); armWait(s); }      // the big screen's connection here ended: give it a moment
        }
        else if (c === '{') { const m = JSON.parse(d); if (m.t === 'ha') { hostAge = m.a; hostAgeAt = performance.now(); } else h.onMsg(m); }
      };
      s.onerror = () => { };
    }
    // A try that gets no answer for over a second has usually landed on a server instance that is still starting
    // (it happens when a whole room scans the QR together). Rather than wait for it, open a second try beside it and
    // use whichever answers first; never more than two at a time.
    let open = 0;
    function connect(second) {
      if (stop || ws || open >= 2) return;
      const s = new WebSocket(url); open++;
      let counted = true; const settled = () => { clearTimeout(ht); if (counted) { counted = false; open--; } };
      const ht = HEDGE ? setTimeout(() => { if (!stop && !ws && !s.hello) { api.hedges++; connect(true); } }, HEDGE) : 0;
      note(second ? 'connect (second try)' : 'connect');
      wire(s, hello => {
        settled();
        note('hello ' + JSON.stringify(hello));
        if (!hello.room) {
          // The big screen is not on this instance. The server closes this socket (4404), but on the live site that
          // close takes 5 seconds to arrive (measured); waiting for it made a whole room scanning together wait 5 s for
          // every miss. The hello already says it all, so go again now.
          s.gone = true; try { s.close(); } catch { }
          if (!stop && !ws) { api.tries++; h.onSearch && h.onSearch(api.tries); retry(wait()); }
          return;
        }
        if (ws) { try { s.close(); } catch { } return; }          // the other try got there first
        ws = s; api.iid = hello.iid; api.since = performance.now(); api.tries = 0; hostAge = 0; hostAgeAt = performance.now();
        if (hello.host) { api.status = 'open'; h.onOpen(); } else { api.status = 'waiting'; armWait(s); }
      });
      s.onclose = e => {
        settled();
        const mine = s === ws; note('close ' + e.code + (mine ? ' (current)' : ''));
        if (stop || s.gone) return;                               // we closed it ourselves
        if (mine) { ws = null; api.status = 'connecting'; api.drops++; h.onDown && h.onDown(); }
        else if (ws) return;                                      // an old socket closing after a swap
        if (e.code === 4403) { stop = true; h.onKicked && h.onKicked(); return; }
        api.tries++; h.onSearch && h.onSearch(api.tries);
        retry(mine ? 80 : wait());
      };
    }
    connect();
    api.age = () => ws ? (performance.now() - api.since) / 1000 : 0;
    api.hostAge = () => ws ? hostAge + (performance.now() - hostAgeAt) / 1000 : 0;
    api.send = text => { if (ws && ws.readyState === 1 && api.status === 'open') ws.send(text); };
    api.isOpen = () => !!ws && api.status === 'open';
    // Swap to a fresh connection (on whichever instance it lands, as long as the big screen is there).
    // The app calls this only while nothing is at stake: in the lobby or on the results screen.
    api.refresh = () => new Promise(res => {
      if (!ws || api.status !== 'open') return res(false);
      const s = new WebSocket(url); let done = false;
      const fin = v => { if (!done) { done = true; res(v); } };
      wire(s, hello => {
        if (!hello.room || !hello.host || !ws) { try { s.close(); } catch { } return fin(false); }
        const old = ws; ws = s; api.iid = hello.iid; api.since = performance.now(); api.swaps++; hostAge = 0; hostAgeAt = performance.now();
        h.onOpen();                                              // introduce ourselves on the new socket before the old one goes
        setTimeout(() => { try { old.close(); } catch { } }, 400);
        fin(true);
      });
      s.onclose = e => {
        if (s === ws) { ws = null; api.status = 'connecting'; api.drops++; h.onDown && h.onDown(); if (e.code === 4403) { stop = true; h.onKicked && h.onKicked(); } else retry(80); }
        fin(false);
      };
      setTimeout(() => { if (!done) { try { s.close(); } catch { } fin(false); } }, 6000);
    });
    api.close = () => { stop = true; clearTimeout(retryT); clearTimeout(waitT); try { ws && ws.close(); } catch { } ws = null; };
    return api;
  }

  G.Net = { host, join, newCode, newKey, WS };
})();
