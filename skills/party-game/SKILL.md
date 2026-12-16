---
name: party-game
description: Use when making, changing, re-theming, testing, deploying or running a big-screen group game that many people play from their own phones by scanning a QR code (party, kick-off, team event, 20 to 150 players), or when working on Firecracker Yield, the paper.io-style territory game of the idea-to-build kit, for example its teams, rules, mystery boxes, lobby, admin page, lag, or phones that cannot join.
---

# Big-screen game played from phones

## Overview
Proven on **Firecracker Yield** (`examples/firecracker-yield/` in the kit, normally `~/idea-to-build-kit`): four teams, score = % of the wafer, phones join by QR. Measured on the live site with 60, 100 and 150 simulated phones; **not yet played by 60 real phones in one room**. Its `README.md` explains the rules and the network in full. Four ideas make it work:

- **The big-screen tab is the game.** Rules and clock run in a worker (`shared/game.js`), 60 steps a second; the page only draws.
- **The server is a dumb relay.** `api/room.js` + `lib/room-core.js` pass messages and keep no game state.
- **One small frame for everybody.** The big screen sends the same binary frame to all phones 10 to 15 times a second (`shared/proto.js`); each phone keeps the whole map and draws its own view.
- **It runs over the internet** (`wss`, port 443), so company Wi-Fi, guest Wi-Fi and 4G all work. Nothing needs the phones and the laptop on one network.

## Three ways to use it

| The person wants | Do |
|---|---|
| The game **as it is** | Open the live site named in `docs/RUNBOOK-GAME-EVENT-TH.md`. Nothing is installed or deployed. That site carries the Kaizen 2027 theme and its department list: right for that event and for trying the game. |
| The game with **their own theme** | "Changing the game" below, then "Hosting". |
| **New rules** | "A new game" below. |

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
| The event's name and its Chinese New Year words | search `index.html`, `play.html`, `yield-online.html` and `shared/theme.js` for `KAIZEN 2027`, `Kaizen 2027` and for Chinese characters (they sit beside the English labels, as in `SCAN TO JOIN · 扫码`); put every hit in the change list |
| Team names and colours | `TEAMS` in `shared/proto.js`: `name`, `color`, `rgb`, and `zh`, one character printed beside the name on the big screen and the phone (make it `''` unless the person gives new characters); `en` is not used. The bot demo `4-firecracker-yield.html` has its own copy of `TEAMS` and is not part of an event. |
| The department list of the join form | `DEPTS` in `shared/proto.js` |
| Player emoji | `AVATARS` in `shared/proto.js` |
| Speed and turning | `SPEED`, `TURN` in `shared/proto.js` (the phone predicts with the same numbers) |
| Mystery-box strength and duration | `ITEM` in `shared/proto.js`; on or off: admin page, key `I`, or `?items=0` |
| Round length | admin page (20 to 180 seconds), or `?dur=` on the big-screen address |
| Colours | palette `C` in `shared/theme.js`, then `theme.css` and `glass.css` |
| Words on the phone or the big screen | `play.html`, `yield-online.html`, `index.html` |
| A rule | `shared/game.js`, and a matching check in `tools/rules-test.mjs` |

A full re-theme needs the event's name, four team names and the department list from the person: ask for them in one list and invent none. The emoji set stays unless they want another; say so. A change of one item needs only that item.

Steps:
1. **Work on a copy outside the kit and outside any git repository**: `cp -r <kit>/examples/firecracker-yield ~/my-party-game`, then `npm install` there (`<kit>` is the kit folder you were opened in, normally `~/idea-to-build-kit`). The kit is public and stays as the reference.
2. List the changes for the person and wait for a yes. A request that already names the exact change ("call the teams Line A to Line D") is the yes for that change in the working copy; putting it online is a separate yes, asked after they have seen the result.
3. Edit. **If the frame or a message changes shape, raise `VERSION`** in `shared/proto.js`, so a phone holding an old page is told apart from a new one. A change of names, colours or words does not need it.
4. Run the tests below, lightest first.
5. Take screenshots of the big screen and a phone and show them: `node tools/look.mjs "yield-online.html?fresh=1&bots=28" 1920x1080 6 lobby` writes `shots/_look_lobby.png` (it needs Edge); the usage lines are at the top of `tools/look.mjs`. A phone inside a team is pictured only by `node tools/online-test.mjs` (Edge, about 2.5 GB of free memory); when memory is short, show the big screen and say that the phone was not pictured.
6. Put it online only after the person says so, and never during an event.

## Tests, lightest first

Run from the game folder you work in, after `npm install`. The commands are written for a POSIX shell: Git Bash on Windows. In PowerShell set the variables first: `$env:N=60; node tools/lite-test.mjs`.

| Command | Checks | Needs |
|---|---|---|
| `node tools/rules-test.mjs` | the mystery-box rules one by one (ends `11/11 passed`) | Node only |
| `node tools/predict-test.mjs` | steering delay and smooth movement at 60 to 400 ms ping | Node only |
| `node tools/lite-test.mjs` | a whole room: the real worker and the real phone network code, 60 phones, local server; `N=100` sets the number of phones: use the expected number of players or more. It measures timing, so run it on a quiet machine; a busy laptop or a shortened round fails the timing and item checks. | Node only |
| `node tools/online-test.mjs` | real pages: big screen + 6 phones + admin, 29 checks, screenshots | Edge, about 2.5 GB of free memory |
| `BASE=https://<site>/ N=100 node tools/lite-test.mjs` | the same room test against a site that is online | internet |

`npm run dev` serves the game at `http://127.0.0.1:8787/yield-online.html` with the same relay. Run one browser test at a time: two at once make the tester itself stall, and the stall looks like lag.

## A new game
1. Copy `examples/firecracker-yield/` to a new folder outside the kit.
2. **Keep** the relay, `shared/net.js`, the lobby, the join form, the admin page and the tests' host (`tools/node-host.mjs`, `tools/dev-server.mjs`). They are the hard part and they are measured.
3. **Replace** the rules in `shared/game.js`, the drawing in `shared/theme.js` and the phone's game view in `play.html`.
4. Keep the frame layout of `shared/proto.js` when the new game is positions on a grid; otherwise change it and raise `VERSION`.
5. Write a rules test first, in the style of `tools/rules-test.mjs`, then the game.
6. Give the person an admin view of the whole arena and who does what. The owner's rule: every game has one.

## Hosting

- A changed game needs the person's own free Vercel account: `npm i -g vercel` (skip it when `vercel --version` answers), `vercel login` (the person confirms in the browser), then `vercel deploy --prod --yes` from the working copy; `--yes` accepts the set-up questions of a first deploy. The copy must be outside any git repository: on the owner's account a deploy from inside a git folder hung. **No other account has been tried**: say so, and go through it with the person step by step.
- **A changed game gets a new address.** The live site is on the owner's account and cannot be updated from another one. The QR code on the big screen is made from the page's own address, so it follows by itself. The old site keeps running with the old theme: say that it is the fallback.
- After the deploy, run the room test against the new address (`BASE=…` above), then ask for a try with 5 real phones.
- **Time before the event.** Put a changed game online by the day before the event. On the day itself, say so and let the person choose; if they go ahead, the room test and the 5 real phones on the new address must pass before the event, or the old site is used.
- Two facts of this host, both handled in `shared/net.js`: a connection is cut about 5 minutes after it opens, and a new connection can land on any server instance. Do not remove the probing and the swapping.
- The free plan has monthly limits. A deploy during an event splits the room between the old and the new version.

## Common mistakes

| Mistake | Fix |
|---|---|
| A Node server on the laptop, phones on the same Wi-Fi | Company networks often block it. Keep the relay over `wss` 443. |
| Game rules inside the server function | Instances share nothing. The big-screen tab owns the game. |
| One frame per phone, or the whole map every frame | One frame for all, only changed cells, whole map every 2 s. |
| Angle difference with `%` | Use `P.adiff`; the `%` form turns the long way after a few loops. |
| Changing a message's shape without raising `VERSION` | Old phone pages misread the frames. |
| Editing the game inside the kit folder | Copy it out first: the kit is public, and a deploy from a git folder hung. |
| Calling 150 simulated phones "tested with 150 people" | Say simulated. Ask for a try with 5 real phones on the venue's network before the event. |
| Closing the big-screen tab during an event | It is the game: it has to stay open. After a refresh the room code and the players come back by themselves. |
