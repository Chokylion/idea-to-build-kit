import { L, AISLE_Z, SEAT_Z, DESK_Z, ROUTE, TESTER_A, clamp, lin, seg } from './layout.js';

/**
 * English version, 3D part: one lot through MH, step by step (deck slide 5):
 * Decide → Withdraw → Prepare → Ricmar → Test → Check Map → QA, return.
 * MH A decides at T2, MH B checks maps at T3, MH C handles the lots; the Operator takes a lot to the tester.
 * Withdraw (owner, 26 Nov): MH C takes the cart from the MH station, pushes it to the pass box, loads a mix
 * of FOUPs and canisters and brings it back. The trip out is shown; the way back is quick.
 * Every actor is a pure function of film time. The walk is sped up; the times shown on screen
 * come from the time study, not from this animation.
 */
const SEAT = (i) => [L.desks[i].x - 0.12, SEAT_Z];
const PI = Math.PI;
/** What is on the cart, slot by slot: a mix of black FOUPs and canisters. */
const MIX = ['foup', 'can', 'can', 'foup', 'can', 'foup', 'can'];

export function buildChoreo(TL, room, cast) {
  const S = (id) => TL.scenes[id], Ln = (id) => TL.lines[id];
  const { A, B, C: Cc, OP } = cast.actors;
  const step = [1, 2, 3, 4, 5, 6, 7].map((i) => Ln('s03_' + i).t0 - 0.4);     // when each step takes over
  const end3 = S('S03').t1;
  const passStand = [-18.55, L.passBox.z], cartPass = [-18.1, L.passBox.z + 1.25], cartPark = [7.15, -11.8];
  const cStand = [8.2, -11.32], ricStand = [L.ricmar[0].x - 0.68, -13.1], inkStand = [L.inkMap.x - 0.4, -11.5];
  const ft = L.foupTable, tableStand = [ft.x, ft.z + ft.d / 2 + 0.45];
  const handle = [cartPark[0], cartPark[1] - 0.78];                            // where C stands to push the parked cart

  // ---- MH C: desk → cart → pass box → load → back to the desk, then the Ricmar and the ink map generator
  const tTake = step[1] + 0.15;                                                // leaves the desk for the cart
  const tOut = tTake + 0.7;                                                    // starts pushing
  const tArr = step[2] + 0.35;                                                 // back at the MH station
  const tBack = tArr - 2.3;                                                    // leaves the pass box, loaded
  const tLoad = tBack - 1.9;                                                   // reaches the pass box
  const OUT = [handle, [7.2, AISLE_Z], ROUTE[2], ROUTE[1], [cartPass[0], cartPass[1] - 0.78]];   // the red line, from the desks to the pass box
  const tInk = Ln('s03_3').t0 + 3.2;
  const tRic = step[3] + 0.5;
  const tRet = step[6] + 0.7;
  const toRic = [cStand, [8.2, AISLE_Z], [ricStand[0], AISLE_Z], ricStand];
  const ricToTable = [ricStand, [ricStand[0], AISLE_Z], [tableStand[0], AISLE_Z], tableStand];
  const tableToDesk = [tableStand, [tableStand[0], AISLE_Z], [8.2, AISLE_Z], cStand];
  const toInk = [cStand, [8.2, -12.0], [inkStand[0], -12.0], inkStand];
  Cc.segs = [
    { t0: -9, t1: tTake, k: 'stand', at: cStand, h: 0, act: 'desk' },
    { t0: tTake, t1: tOut, k: 'walk', path: [cStand, [7.9, -11.9], handle] },
    { t0: tOut, t1: tLoad, k: 'walk', path: OUT, push: true, stride: 0.8 },
    { t0: tLoad, t1: tLoad + 0.35, k: 'walk', path: [OUT[4], passStand] },
    { t0: tLoad + 0.35, t1: tLoad + 0.9, k: 'stand', at: passStand, h: -PI / 2, act: 'pick' },
    { t0: tLoad + 0.9, t1: tLoad + 1.45, k: 'stand', at: passStand, h: -PI / 2, act: 'pick' },
    { t0: tLoad + 1.45, t1: tBack, k: 'walk', path: [passStand, OUT[4]] },
    { t0: tBack, t1: tArr, k: 'walk', path: [...OUT].reverse(), push: true, stride: 0.8 },
    { t0: tArr, t1: tArr + 0.8, k: 'walk', path: [handle, [7.9, -11.9], cStand] },
    { t0: tArr + 0.8, t1: tInk, k: 'stand', at: cStand, h: 0, act: 'desk' },
    { t0: tInk, t1: tInk + 1.2, k: 'walk', path: toInk, stride: 1.7 },
    { t0: tInk + 1.2, t1: tInk + 2.6, k: 'stand', at: inkStand, h: 0, act: 'desk' },
    { t0: tInk + 2.6, t1: tInk + 3.8, k: 'walk', path: [...toInk].reverse(), stride: 1.7 },
    { t0: tInk + 3.8, t1: tRic, k: 'stand', at: cStand, h: 0, act: 'desk' },
    { t0: tRic, t1: tRic + 1.3, k: 'walk', path: toRic, carry: 'can', stride: 1.7 },
    { t0: tRic + 1.3, t1: tRic + 2.1, k: 'stand', at: ricStand, h: PI, act: 'pick', carry: 'can' },
    { t0: tRic + 2.1, t1: tRic + 3.5, k: 'stand', at: ricStand, h: PI, act: 'look' },
    { t0: tRic + 3.5, t1: tRic + 4.2, k: 'stand', at: ricStand, h: PI, act: 'pick' },
    { t0: tRic + 4.2, t1: tRic + 5.7, k: 'walk', path: ricToTable, carry: 'foup', stride: 1.7 },
    { t0: tRic + 5.7, t1: tRic + 6.3, k: 'stand', at: tableStand, h: PI, act: 'pick', carry: 'foup' },
    { t0: tRic + 6.3, t1: tRic + 7.5, k: 'walk', path: tableToDesk, stride: 1.7 },
    { t0: tRic + 7.5, t1: tRet, k: 'stand', at: cStand, h: 0, act: 'desk' },
    { t0: tRet, t1: tRet + 0.8, k: 'walk', path: [cStand, handle] },
    { t0: tRet + 0.8, t1: end3 + 4, k: 'walk', path: OUT, push: true, stride: 0.85 },
    { t0: end3 + 4, t1: 9999, k: 'stand', at: passStand, h: -PI / 2, act: 'idle' },
  ];
  const tRicIn = tRic + 1.7, tRicOut = tRic + 3.85, tOnTable = tRic + 6.0;

  // ---- MH A decides, MH B checks maps (both at their desks)
  A.segs = [{ t0: -9, t1: 9999, k: 'sit', at: SEAT(1), h: 0, act: 'read' }];
  B.segs = [{ t0: -9, t1: 9999, k: 'sit', at: SEAT(2), h: 0, act: 'type', rate: 8 }];

  // ---- Operator: from the FOUP table to the tester
  const tOp = step[4] + 0.6, shelf = room.shelfServe, opEnd = [shelf.x, TESTER_A.z + 1.15];
  const opHome = [ft.x - 1.0, ft.z + ft.d / 2 + 0.5];
  const opPath = [tableStand, [ft.x, AISLE_Z], [-0.3, AISLE_Z], [-0.3, -7.3], [3.95, -7.3], [3.95, opEnd[1] + 0.1], opEnd];
  OP.segs = [
    { t0: -9, t1: tOp - 0.8, k: 'stand', at: opHome, h: PI / 2, act: 'idle' },
    { t0: tOp - 0.8, t1: tOp, k: 'walk', path: [opHome, tableStand] },
    { t0: tOp, t1: tOp + 0.7, k: 'stand', at: tableStand, h: PI, act: 'pick' },
    { t0: tOp + 0.7, t1: tOp + 3.9, k: 'walk', path: opPath, carry: 'foup', stride: 1.5 },
    { t0: tOp + 3.9, t1: tOp + 4.6, k: 'stand', at: opEnd, h: PI, act: 'pick', carry: 'foup' },
    { t0: tOp + 4.6, t1: 9999, k: 'stand', at: opEnd, h: PI, act: 'look' },
  ];
  for (const id of ['OP2', 'OP3', 'STD']) cast.actors[id].segs = [];
  const deskY = 0.785;

  function apply(t) {
    const st = cast.pose(t);
    cast.hideLots();
    const { cans, foups } = cast;
    // one mesh per slot of the cart, FOUP or canister
    const lot = (i) => (MIX[i] === 'foup' ? foups[7 + [0, 3, 5].indexOf(i)] : cans[[1, 2, 4, 6].indexOf(i)]);

    // the pass box: the door opens as the cart arrives; three lots wait inside, then go onto the cart
    const open = seg(t, tLoad - 1.4, tLoad - 0.7) * (1 - seg(t, tBack + 0.2, tBack + 0.9));
    room.setDoor(open);
    const loaded = t < tLoad + 0.5 ? 0 : Math.min(7, 1 + Math.floor((t - tLoad - 0.5) / 0.14));   // lots on the cart at the pass box
    if (t > tLoad - 1.6 && t < tBack + 0.9) {
      [['can', 4], ['foup', 4], ['can', 5]].forEach(([kind, idx], i) => {
        if (loaded >= 2 + i * 2) return;
        cast.put(kind === 'foup' ? foups[idx] : cans[idx], -19.45, 0.79, L.passBox.z - 0.42 + i * 0.42, kind === 'foup' ? PI / 2 : 0);
      });
    }

    // the cart: parked at the MH station, pushed out, loaded, pushed back, parked
    const returning = t >= tRet + 0.8;
    if (t < tOut) cast.cartAt(cartPark[0], cartPark[1], 0);
    else if (t < tLoad) cast.cartAhead(st.C);
    else if (t < tBack) cast.cartAt(cartPass[0], cartPass[1], 0);
    else if (t < tArr) cast.cartAhead(st.C);
    else if (!returning) cast.cartAt(cartPark[0], cartPark[1], 0);
    else cast.cartAhead(st.C);
    const unload = t < tArr + 1.0 ? 0 : Math.min(3, Math.floor((t - tArr - 1.0) / 0.7) + 1);        // lots moved from the cart to the desk
    if (t >= tLoad && t < step[5]) for (let i = 0; i < Math.min(loaded, 7 - unload); i++) cast.onCart(lot(i), i);
    if (t >= step[5]) for (let i = 0; i < 4; i++) cast.onCart(foups[7 + i], i);                      // finished lots go back as FOUPs
    // on the desk: a canister (goes to the Ricmar), a FOUP, a canister
    if (t < step[5]) for (let i = 0; i < unload; i++) {
      if (i === 0 && t >= tRic) continue;
      const kind = ['can', 'foup', 'can'][i];
      cast.put(kind === 'foup' ? foups[11] : cans[6 + i], L.desks[0].x + [-0.56, -0.26, 0.32][i], deskY, DESK_Z - 0.2);
    }
    // the lot: canister → Ricmar → black FOUP → table → tester
    if (t >= tRic && t < tRicIn) cast.hold(cans[9], st.C);
    if (t >= tRicOut && t < tOnTable) cast.hold(foups[2], st.C);
    cast.put(foups[0], ft.x, 0.74, ft.z - 0.6); cast.put(foups[1], ft.x, 0.74, ft.z);
    if (t >= tOnTable && t < tOp + 0.35) cast.put(foups[2], ft.x, 0.74, ft.z + 0.6);
    else if (t >= tOp + 0.35 && t < tOp + 4.25) cast.hold(foups[2], st.OP);
    else if (t >= tOp + 4.25) cast.put(foups[2], shelf.x, shelf.y, shelf.z);
    if (t >= step[5] - 1) cast.put(foups[6], L.desks[2].x + 0.45, deskY, DESK_Z - 0.18);             // a lot back for Check Map
    room.setRoute(clamp(lin(t, tOut - 0.2, tOut + 0.5), 0, 1));                                       // the route from the pass box to the MH desks
    return st;
  }

  return { apply, step, t: { tTake, tOut, tLoad, tBack, tArr, tGo: tOut, tInk, tRic, tRicIn, tRicOut, tOp, tRet }, cStand, ricStand, inkStand, opEnd, tableStand };
}
