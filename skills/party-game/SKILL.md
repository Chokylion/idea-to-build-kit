---
name: party-game
description: Use when making, changing, re-theming, testing, deploying or running a big-screen group game that many people play from their own phones by scanning a QR code (party, kick-off, team event, 20 to 150 players), or when working on Firecracker Yield, the paper.io-style territory game of the idea-to-build kit, for example its teams, rules, mystery boxes, lobby, admin page, lag, or phones that cannot join.
---

# Big-screen game played from phones

## Overview
Proven on **Firecracker Yield** (`examples/firecracker-yield/` in the kit, normally `~/idea-to-build-kit`): four teams, score = % of the wafer, phones join by QR. Measured on the live site with 60, 100 and 150 simulated phones; **not yet played by 60 real phones in one room**. Its `README.md` explains the rules and the network in full. Four ideas make it work:

- **The big-screen tab is the game.** Rules and clock run in a worker (`shared/game.js`), 60 steps a second; the page only draws.
- **The server is a dumb relay.** `api/room.js` + `lib/room-core.js` pass messages and keep no game state, so any free host with WebSockets will do.
- **One small frame for everybody.** The big screen sends the same binary frame to all phones 10 to 15 times a second (`shared/proto.js`); each phone keeps the whole map and draws its own view.
- **It runs over the internet** (`wss`, port 443), so company Wi-Fi, guest Wi-Fi and 4G all work. Nothing needs the phones and the laptop on one network.

## Where things are

| File | What it is |
|---|---|
| `yield-online.html` | big screen: lobby with QR and room code, the round, the results; keys Space, R, B, X, E, I, A, F |
| `play.html` | phone: join form (name, department, room code), lobby, steering, results |
| `yield-admin.html` | admin page with a PIN: start, end, shuffle teams, bots, round length, lock, move or remove a player |
| `shared/game.js` | the rules, in a worker: capture, cuts, shrinking edge, mystery boxes, bots, scores |
| `shared/proto.js` | shared constants and the frame format: `TEAMS`, `DEPTS`, `AVATARS`, `SPEED`, `TURN`, `ITEM`, `VERSION` |
| `shared/net.js` | connections: the big screen holds one per server instance, phones retry and swap before the 5-minute cut |
| `shared/theme.js`, `theme.css`, `glass.css` | the look: colours, fonts, drawing of the round |
| `api/room.js`, `lib/room-core.js`, `vercel.json` | the relay (Vercel Function, region `sin1`) |
| `tools/` | local server and tests |

## Changing the game (the usual job)

| To change | Edit |
|---|---|
| Team names and colours | `TEAMS` in `shared/proto.js` |
| The department list of the join form | `DEPTS` in `shared/proto.js` |
| Player emoji | `AVATARS` in `shared/proto.js` |
| Speed and turning | `SPEED`, `TURN` in `shared/proto.js` (the phone predicts with the same numbers) |
| Mystery-box strength and duration | `ITEM` in `shared/proto.js`; on or off: admin page, key `I`, or `?items=0` |
| Round length | admin page |
| Colours and the event's theme | palette `C` in `shared/theme.js`, then `theme.css` and `glass.css` |
| Words on the phone or the big screen | `play.html`, `yield-online.html`, `index.html` |
| A rule | `shared/game.js`, and a matching check in `tools/rules-test.mjs` |

Steps:
1. List the changes for the person and wait for a yes.
2. Edit. **If the frame or a message changes shape, raise `VERSION`** in `shared/proto.js`, so a phone holding an old page reloads instead of misreading.
3. Run the tests below in order.
4. Take screenshots of the big screen and a phone and show them.
5. Deploy only after the person says so, and never during an event.

## Tests, lightest first

Run from `examples/firecracker-yield/`. `npm install` once (`sh setup.sh --game` does it).

| Command | Checks | Needs |
|---|---|---|
| `node tools/rules-test.mjs` | the mystery-box rules one by one (ends `11/11 passed`) | Node only |
| `node tools/predict-test.mjs` | steering delay and smooth movement at 60 to 400 ms ping | Node only |
| `N=60 node tools/lite-test.mjs` | a whole room: the real worker and the real phone network code, 60 phones, local server | Node only |
| `node tools/online-test.mjs` | real pages: big screen + 6 phones + admin, 29 checks, screenshots | Edge, about 2.5 GB of free memory |
| `BASE=https://<site>/ N=100 node tools/lite-test.mjs` | the same room test against a deployed site | internet |

`npm run dev` serves the game at `http://127.0.0.1:8787/yield-online.html` with the same relay. Run one browser test at a time: two at once make the tester itself stall, and the stall looks like lag.

## A new game
1. Copy `examples/firecracker-yield/` to a new folder outside the kit.
2. **Keep** the relay, `shared/net.js`, the lobby, the join form, the admin page and the tests' host (`tools/node-host.mjs`, `tools/dev-server.mjs`). They are the hard part and they are measured.
3. **Replace** the rules in `shared/game.js`, the drawing in `shared/theme.js` and the phone's game view in `play.html`.
4. Keep the frame layout of `shared/proto.js` when the new game is positions on a grid; otherwise change it and raise `VERSION`.
5. Write a rules test first, in the style of `tools/rules-test.mjs`, then the game.
6. Give the person an admin view of the whole arena and who does what. The owner's rule: every game has one.

## Hosting

- **To use the game as it is**, open the live site named in `docs/RUNBOOK-GAME-EVENT-TH.md`. Nothing has to be deployed.
- **To put a changed game online**, the person needs their own free Vercel account: `npm i -g vercel`, `vercel login`, then `vercel deploy --prod` from a copy of the game folder that is **outside any git repository**. On the owner's account a deploy from inside a git folder hung; another account has not been tried.
- Two facts of this host, both handled in `shared/net.js`: a connection is cut about 5 minutes after it opens, and a new connection can land on any server instance. Do not remove the probing and the swapping.
- The free plan has monthly limits. A deploy during an event splits the room between the old and the new version.

## Common mistakes

| Mistake | Fix |
|---|---|
| A Node server on the laptop, phones on the same Wi-Fi | Company networks often block it. Keep the relay over `wss` 443. |
| Game rules inside the server function | Instances share nothing. The big-screen tab owns the game. |
| One frame per phone, or the whole map every frame | One frame for all, only changed cells, whole map every 2 s. |
| Angle difference with `%` | Use `P.adiff`; the `%` form turns the long way after a few loops. |
| Changing a message without raising `VERSION` | Old phone pages misread the frames. |
| Calling 150 simulated phones "tested with 150 people" | Say simulated. Ask for a try with 5 real phones on the venue's network before the event. |
| Closing the big-screen tab during an event | It is the game: it has to stay open. After a refresh the room code and the players come back by themselves. |
