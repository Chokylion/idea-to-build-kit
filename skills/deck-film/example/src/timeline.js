/** Scene starts and narration line times, written by tools/voice.py from the real voice files. */
export async function loadTimeline() {
  const TL = await (await fetch('timeline.json')).json();
  TL.order = Object.keys(TL.scenes);
  for (const id of TL.order) TL.scenes[id].t1 = TL.scenes[id].t0 + TL.scenes[id].dur;
  TL.sceneAt = (t) => TL.order.findLast((id) => t >= TL.scenes[id].t0) ?? TL.order[0];
  return TL;
}
