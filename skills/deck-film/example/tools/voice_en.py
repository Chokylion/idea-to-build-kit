"""English narration, offline: Kokoro (af_heart), one WAV per line, fitted to the scene budgets.

  .venv/Scripts/python.exe films/mh-wafersort/tools/voice_en.py            # voice + fit + timeline.json + subs.json + cues.json
  .venv/Scripts/python.exe films/mh-wafersort/tools/voice_en.py --check    # also read every line back with Whisper (base.en)

Nothing leaves this PC. "say" is what is spoken (letters and names spelled for the voice), "text" is the subtitle.
A "|" in "text" and "say" marks where a line is cut into one-line subtitle pieces; it is never spoken or shown.
Delivery plan (OpenMontage voice-performance-director): a calm, clear presenter; measured hook, steady middle,
a little slower on the numbers and the takeaways ("slow" per line), a deliberate close. Pauses between sentences
are spread by the fit so the picture has time.
"""
import hashlib, json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf, soxr
sys.stdout.reconfigure(encoding='utf-8')
HERE = Path(__file__).resolve().parent.parent
LIB = HERE.parent.parent
VO = HERE / 'voice'; CACHE = VO / '.cache_en'; CACHE.mkdir(parents=True, exist_ok=True)
SR = 48000
VOICE = sys.argv[sys.argv.index('--voice') + 1] if '--voice' in sys.argv else 'af_heart'
BASE, MAX_SPEED = 0.97, 1.10

# scene budgets, seconds: the film may be shorter than 5:00, never longer. S01-S05 are as in cut 3.
BUDGET = dict(S01=18.6, S02=18, S03=46, S04=24, S05=43.4, S05B=22.0, S06=25.6, S09=38.0, S10=36.6, S11=26.2)   # cut 5: S07/S08 (finding the number) removed
LEAD = dict(S01=1.2); TAIL = dict(S05=1.5, S05B=1.5, S06=1.1, S09=1.2, S11=5.2)           # S11 ends on the closing card
GAP_MIN, GAP_MAX = 0.32, 1.5
GAP_CAP = dict(S03=1.9, S05=1.9, S09=2.2)

# subtitles: one line, at most SUB_MAX letters, at least SUB_MIN_S on screen, at most SUB_CPS letters a second
SUB_MAX, SUB_MIN_S, SUB_CPS, SUB_HOLD = 62, 1.3, 20.0, 0.35
clean = lambda x: re.sub(r'\s*\|\s*', ' ', x).strip()
pieces = lambda x: [p.strip() for p in x.split('|')]

from kokoro_onnx import Kokoro
k = Kokoro(str(LIB / 'core/tts/kokoro-v1.0.onnx'), str(LIB / 'core/tts/voices-v1.0.bin'))


def tts(text, speed, out):
    key = hashlib.sha1(f'{VOICE}|{speed:.3f}|{text}'.encode()).hexdigest()[:16]
    c = CACHE / f'{key}.wav'
    if not c.exists():
        a, sr = k.create(text, voice=VOICE, speed=speed, lang='en-us')
        nz = np.where(np.abs(a) > np.abs(a).max() * .02)[0]
        a = a[max(0, nz[0] - int(.03 * sr)): nz[-1] + int(.10 * sr)]
        a = soxr.resample(a.astype(np.float32), sr, SR)
        sf.write(c, a, SR)
    a, _ = sf.read(c, dtype='float32')
    sf.write(out, a, SR)
    return len(a) / SR


def pauses(wav):
    """(centre seconds, length seconds) of every quiet run inside one line's recording."""
    a, _ = sf.read(wav, dtype='float32')
    hop = int(SR * 0.01); n = len(a) // hop
    env = np.sqrt(np.mean(a[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    quiet = env < max(env.max() * 0.05, 1e-4)
    out, i = [], 0
    while i < n:
        if not quiet[i]: i += 1; continue
        j = i
        while j < n and quiet[j]: j += 1
        if j - i >= 5 and i > 25 and j < n - 25: out.append(((i + j) / 2 * hop / SR, (j - i) * hop / SR))
        i = j
    return out


def cut_points(line, d):
    """Where a line's subtitle pieces change, in seconds from the line start: the pause nearest to each piece's share."""
    say = pieces(line.get('say', line['text']))
    if len(say) == 1: return [], []
    wts = [len(re.sub(r'[^a-z0-9]', '', p.lower())) + 2 for p in say]
    est = np.cumsum(wts)[:-1] / sum(wts) * d
    ps = pauses(VO / f"{line['id']}.wav")
    cuts, how, last = [], [], 0.0
    for e in est:
        cand = [(abs(c - e) - 1.2 * min(L, 0.3), c) for c, L in ps if c > last + 0.5 and c < d - 0.5 and abs(c - e) < 0.9]
        if cand: c = min(cand)[1]; how.append('pause')
        else: c = float(max(e, last + 0.5)); how.append('share')
        cuts.append(c); last = c
    return cuts, how


def main():
    lines = json.loads((VO / 'lines_en.json').read_text(encoding='utf-8'))
    scenes = list(BUDGET)
    by = {s: [l for l in lines if l['scene'] == s] for s in scenes}
    speed = {s: BASE for s in scenes}; dur = {}

    def voice_scene(s):
        for l in by[s]: dur[l['id']] = tts(clean(l.get('say', l['text'])), round(speed[s] - l.get('slow', 0), 3), VO / f"{l['id']}.wav")

    def need(s):
        n = len(by[s]); sp = sum(dur[l['id']] for l in by[s])
        return LEAD.get(s, 0.7) + sp + (n - 1) * GAP_MIN + sum(l.get('after', 0) for l in by[s]) + TAIL.get(s, 0.6), sp

    for s in scenes:
        voice_scene(s)
        for _ in range(4):
            nd, sp = need(s)
            if nd <= BUDGET[s] or speed[s] >= MAX_SPEED: break
            speed[s] = min(MAX_SPEED, round(speed[s] * sp / (BUDGET[s] - (nd - sp)) + 0.005, 2)); voice_scene(s)
        nd, sp = need(s)
        print(f'{s}  speed {speed[s]:.2f}  speech {sp:5.1f}s  need {nd:5.1f}s  budget {BUDGET[s]}s' + ('   OVER' if nd > BUDGET[s] else ''))

    t = 0.0; tl = dict(scenes={}, lines={}, speed=speed, voice=VOICE, lang='en'); gaps = {}
    for s in scenes:
        nd, sp = need(s); n = len(by[s]); D = max(BUDGET[s], round(nd + 0.05, 2)); spare = D - nd
        gap = min(GAP_CAP.get(s, GAP_MAX), GAP_MIN + spare * 0.9 / max(1, n - 1)); gaps[s] = round(gap, 2)
        lead = LEAD.get(s, 0.7) + min(0.5, max(0.0, spare - (gap - GAP_MIN) * (n - 1)) * 0.2)
        tl['scenes'][s] = dict(t0=round(t, 3), dur=round(D, 3))
        x = t + lead
        for l in by[s]:
            d = dur[l['id']]
            tl['lines'][l['id']] = dict(scene=s, t0=round(x, 3), t1=round(x + d, 3), text=clean(l['text']))
            x += d + gap + l.get('after', 0)          # "after": an extra pause so the picture can be read
        t += D
    tl['dur'] = round(t, 3)
    (VO / 'dur.json').write_text(json.dumps(dur, indent=1), encoding='utf-8')
    (HERE / 'timeline.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding='utf-8')

    # subtitle pieces: each line's text cut at its "|" marks, timed to the pauses in its own recording
    subs, cut_how = [], {}
    for l in lines:
        L = tl['lines'][l['id']]; txt = pieces(l['text']); d = dur[l['id']]
        assert len(txt) == len(pieces(l.get('say', l['text']))), f"{l['id']}: text and say have different numbers of | marks"
        cuts, how = cut_points(l, d)
        for h in how: cut_how[h] = cut_how.get(h, 0) + 1
        edges = [0.0] + cuts + [d]
        for i, p in enumerate(txt):
            t0 = L['t0'] + edges[i] - (0.06 if i == 0 else 0.0)
            t1 = L['t0'] + edges[i + 1] + (SUB_HOLD if i == len(txt) - 1 else -0.04)
            subs.append(dict(id=f"{l['id']}.{i}", line=l['id'], t0=round(t0, 3), t1=round(t1, 3), text=p))
    for a, b in zip(subs, subs[1:]): a['t1'] = round(min(a['t1'], b['t0'] - 0.08), 3)
    bad = 0
    for s in subs:
        n, dd = len(s['text']), s['t1'] - s['t0']
        why = [w for w, f in (('too long', n > SUB_MAX), ('too short on screen', dd < SUB_MIN_S), ('too fast to read', n / dd > SUB_CPS)) if f]
        if why: bad += 1; print(f"SUBTITLE {s['id']}  {', '.join(why)}  {n} letters  {dd:.2f}s  {n / dd:.1f}/s  {s['text']}")
    (HERE / 'subs.json').write_text(json.dumps(subs, ensure_ascii=False, indent=1), encoding='utf-8')
    (HERE / 'cues.json').write_text(json.dumps([dict(t0=s['t0'], t1=s['t1'], text=s['text']) for s in subs], ensure_ascii=False, indent=1), encoding='utf-8')
    words = sum(len(clean(l['text']).split()) for l in lines)
    print('gaps between lines:', gaps)
    print(f"subtitles: {len(subs)} pieces, cut at {cut_how}, {bad} failing")
    print(f"total {tl['dur']:.2f}s  ({len(lines)} lines, {words} words, voice {VOICE})")

    if '--check' in sys.argv:
        from faster_whisper import WhisperModel
        model = WhisperModel('base.en', device='cpu', compute_type='int8')
        rep = []
        for l in lines:
            heard = ' '.join(x.text.strip() for x in model.transcribe(str(VO / f"{l['id']}.wav"), language='en', beam_size=5)[0])
            rep.append(dict(id=l['id'], say=clean(l.get('say', l['text'])), heard=heard))
            print(f"{l['id']}  {heard}")
        (VO / 'check_en.json').write_text(json.dumps(rep, ensure_ascii=False, indent=1), encoding='utf-8')
    if bad or tl['dur'] > 300.0:
        print('FAIL: subtitle rules or length'); sys.exit(1)


if __name__ == '__main__':
    main()
