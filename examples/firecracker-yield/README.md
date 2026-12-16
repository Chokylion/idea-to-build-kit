# Firecracker Yield 🧨

A big-screen territory game for a Kaizen kick-off event of 60+ people, themed **Chinese New Year × silicon wafer**.
Everyone plays from their own phone: scan a QR code, type a name and department, play. No app, no login, free to host.

**▶ [Open the lobby (big screen)](https://kaizen-cny-games.vercel.app/yield-online.html)** · **[Start page](https://kaizen-cny-games.vercel.app)** · phones join by scanning the QR on that screen

<p align="center">
  <img src="shots/online_host_lobby.png" width="49%" alt="Big screen lobby: QR code, room code, and every player as a glass bubble with name, department and team colour"/>
  <img src="shots/online_host_spawn.png" width="49%" alt="Round start: every player gets a small patch of team colour at a random place on the wafer"/>
</p>
<p align="center">
  <img src="shots/online_phone_join.png" width="16%" alt="Phone: name, department, room code"/>
  <img src="shots/online_phone_lobby.png" width="16%" alt="Phone lobby: your team, a mini view of the room, drag to walk"/>
  <img src="shots/online_phone_play.png" width="16%" alt="Phone in a round: the map around you, a small map of the whole wafer, drag to steer"/>
  <img src="shots/online_admin.png" width="24%" alt="Admin page: start, end, shuffle teams, bots, player list"/>
</p>

## The game

A paper.io-style territory game for four teams. Leave your team's colour, draw a loop and come back home: every die inside the loop becomes your team's. Cross an enemy's trail and you cut them off. The wafer edge slowly disappears ("edge exclusion"). The team score is its **% yield** of the wafer that is left.

**Mystery boxes** (on by default; switch on the admin page, or key `I` on the big screen). Gold `?` boxes appear on the wafer, about one for every five players and twice as many in the last 25 seconds. Drive over one and get one of:

| | What it does | For |
|---|---|---|
| 🚀 Boost | 1.6 times the speed | 4 s |
| 🖌 Wide trail | the trail is three dies wide, so a closed loop is thicker and takes more (and is easier to cut) | 7 s |
| ⚡ Laser | held until you tap FIRE on the phone: a beam 9 dies straight ahead cuts every enemy it touches and every enemy whose trail it crosses; team mates are safe | fires by itself after 6 s |

**Kills multiply your score.** Cutting someone (by trail or by laser) makes what you capture count ×2 for your own score, the next kill ×3, up to ×5, for 15 seconds after the last kill. The team's yield is still the real area. Dying loses the items and the multiplier.

**How an event runs**

1. Open `yield-online.html` on the laptop that drives the projector. It shows the **lobby**: a QR code, the room code, and everyone who has joined.
2. People scan the QR, type a **name and department**, and appear in the lobby as a glass bubble in their team's colour. They can walk their bubble around from the phone. Teams are random, split evenly into 4.
3. Press **Space** (or START on the admin page). Every player starts on their own small patch of team colour at a **random place** on the wafer.
4. After the round, the results show on the big screen and on every phone. Press Space to go back to the lobby; nobody has to scan again.

**Names and seats**

- A name can be used once per room. If someone else is online with that name, you are asked to change it.
- The phone remembers you (storage and a cookie), so a refresh, a closed tab or a re-scan puts you straight back in your seat.
- If the phone forgot you, type the same name and department again and you get your old seat back, with your team and score.

**Admin page** (`yield-admin.html`, press **A** on the big screen for its QR code and PIN): start, end the round, back to lobby, shuffle teams, add or remove bots, round length, lock the room, move a player to another team, remove a player.

Big-screen keys: `Space` start / back to lobby · `R` shuffle teams · `B` +4 bots · `X` remove bots · `E` end the round · `I` mystery boxes on / off · `A` admin QR · `F` full screen.

## How it works

- The big-screen tab **is the game**. The rules and the network run in a **worker** (`shared/game.js`), 60 steps a second; the page itself only draws. So a heavy frame on the projector never delays what the phones get, and the game keeps going if the tab is not in front.
- Phones and the big screen talk through one small **WebSocket relay** (`api/room.js`, a Vercel Function; logic in `lib/room-core.js`). It is ordinary `wss` on port 443, so it works on company Wi-Fi and on 4G. The relay keeps no game state.
- The big screen sends **one compact binary frame to everybody**: 15 times a second up to 100 players, 12 up to 160, 10 above that. A frame holds every player in 4 bytes plus only the map cells that changed; the whole map goes out every 2 seconds (`shared/proto.js`). The list of who is in the room is sent as changes, not as a whole list. A phone receives about 6 KB/s in a round with 60 players.
- Phones send a steering message only when the direction really changes (about 7 a second while drawing loops). The relay bundles what arrives within 12 ms into one message for the big screen.
- The phone opens its connection while the person is still typing their name, measures its own delay (ping) every 2 seconds, and lowers its drawing quality by itself on a slow phone. The admin page shows each player's ping.
- Each phone keeps the whole 80×80 map and draws the part around you at full frame rate.
- **Other players move evenly, also on an uneven line.** Frames leave the big screen in an even rhythm but a phone network delivers them unevenly. The phone gives each frame its place in that rhythm (`P.FrameClock`) instead of the moment it happened to arrive, keeps three frames, and when the next one is late lets everybody run straight on for up to 0.35 s (`P.where`). Placed by arrival time between two frames, as before, they stood still for a moment and jumped 15 times a second, and froze during a network stall.
- **Steering does not wait for the network.** What a phone gets from the big screen is already old: it shows you before your last messages arrived. So the phone remembers what it sent and when, and replays that on top of every frame (`P.Predictor` in `shared/proto.js`, the same movement rule the big screen uses). A quarter turn shows in about 180 ms at any ping; drawn from the frames alone it took 300 ms at 120 ms ping and 570 ms at 400 ms (`node tools/predict-test.mjs`).
- Two facts about the hosting shape the networking (`shared/net.js`), both measured on the live site:
  - A new connection can land on **any server instance**, and a whole room scanning the QR together makes the host start several. So the big screen keeps probing (faster the moment a crowd appears) and holds one connection on every instance it reaches, and a phone that lands where the big screen is not yet present connects again **at once**. It does not wait for the server to close the socket: on Vercel that close takes 5 seconds to arrive, which used to cost 5 s per miss. 100 phones joining in the same second are all in after about 2.6 s (was 18 to 23 s).
  - Every connection is **cut about 5 minutes after it opens**. So both sides swap to a fresh connection while waiting in the lobby (new one first, old one closed after), and the big screen renews its own before each round. A round of up to 3 minutes never runs into the cut.
- A phone that drops mid-round is steered by a bot until it is back, usually a second or two.

## Run it

```sh
npm install
npm run dev          # http://127.0.0.1:8787/yield-online.html  (static files + the same relay)
```

Tests use headless Edge driven over raw CDP (Node 22+, no puppeteer). Each one runs against a local server by default, or the live site with `BASE=`:

```sh
node tools/online-test.mjs      # big screen + 6 phones + admin page: 29 checks, screenshots
node tools/lite-test.mjs        # no browser: the real game worker + the real phone network code in Node. N=60/100/150 phones,
                                #   RAMP=0 everyone at once, WAIT=345 sit in the lobby past the 5-minute cut, then a round
node tools/predict-test.mjs     # no network: how fast steering answers and how evenly the others move, at 60 to 400 ms ping
node tools/rules-test.mjs       # the mystery-box rules one by one, on the real game worker
node tools/items-look.mjs       # mystery boxes with real pages (big screen + one phone + admin page), takes the pictures
node tools/loadtest.mjs         # big screen in a browser + N fake phones: the same numbers with a real page as the host
node tools/soak-test.mjs        # the long test with real pages: 6+ minutes in the lobby, then a full round
node tools/report-online.mjs    # builds report-online.html from the results
BASE=https://kaizen-cny-games.vercel.app/ node tools/online-test.mjs
```

Deploy: `vercel deploy --prod`, from a copy of this folder that is outside any git repository (inside one, the deploy hung on the owner's account). `vercel.json` puts the relay in Singapore (`sin1`).

`4-firecracker-yield.html` is a stand-alone demo of the same game with 60 bots and no network (add `?clean=1` for the arena only).

## Limits

- Tested with real pages in a browser (6 phones) and with 60, 100 and 150 simulated phones against the live site (numbers in `report-online.html`): about 14 frames a second each, ping about 105 ms, nobody dropped. It has not been tried with 60 real phones in one room yet.
- The simulated phones run on the same laptop as the big screen. When that laptop freezes for a moment, every phone seems to wait; the load test marks those moments, and they were the only whole-room stalls it saw. `tools/cloud-loadgen.js` is a Vercel function that could run the phones from the cloud instead; it is not deployed.
- When 100 phones connect in the same second, the host starts several server instances; the slowest phone gets in after about 2.5 seconds. People arriving over 5 seconds or more get in within half a second.
- The mystery boxes are balanced by reasoning and by watching bots; no group of people has played with them yet.
- The big-screen laptop's own connection matters most: every frame goes through it, so a hiccup there is a hiccup for the whole room (the phones now ride through about a third of a second of it).
- The big-screen tab has to stay open: it is the game. If it is refreshed, the room code and the players come back by themselves.
- Do not deploy during an event: new connections go to the new version while the old ones stay on the old one.
- The relay runs on Vercel's free plan: connections are cut every 5 minutes (handled as described above) and the plan has monthly usage limits.

Third-party code and fonts: see [THIRD_PARTY.md](THIRD_PARTY.md).
