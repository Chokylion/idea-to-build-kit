"""One Day of MH in Wafer Sort: backing track, light foley, voice and the two mixes.

  out/mix_voice.wav   A: Thai narration + backing track (ducked under the voice) + foley
  out/mix_music.wav   B: backing track + foley, no narration
  out/stems/{voice,music,foley}.wav

The backing track is written here, 72 BPM in C, slow and easy: soft vibraphone chords, a harp figure,
a round bass, a shaker, bowed-vibraphone pads; a thinner mbira figure while the screens are read.
Samples are VCSL (CC0) through core/audio/sampler.py; bass, kick and every effect are synthesised.
No alarm sounds anywhere (brief §16). Foley follows events.json (window.EV).
"""
import os, sys, json
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import lfilter
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, lp, hp, bp, env_exp, t_, norm, compress, limit, whoosh, thump, ding, pop, click

S.seed(11)
rng = np.random.default_rng(5)
TL = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
EVJ = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = TL['dur']; EV = EVJ['ev']; SC = TL['scenes']
BPM = 72; BEAT = 60 / BPM; BAR = 4 * BEAT
N = int((DUR + 0.5) * SR)
def buf(): return np.zeros((N, 2), np.float32)
def peak(x, f0, gain_db, q=1.0):                # peaking EQ (RBJ)
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A])
    return lfilter(b / a[0], a / a[0], x, axis=0)

# ---------------- score ----------------
PA = [(['A3', 'C4', 'E4'], 41), (['G3', 'B3', 'D4'], 40), (['F3', 'A3', 'C4'], 38), (['G3', 'B3', 'D4', 'E4'], 36)]      # Fmaj7 Em7 Dm7 Cmaj9
PB = [(['G3', 'C4', 'E4'], 45), (['F3', 'A3', 'E4'], 38), (['F3', 'A3', 'C4', 'D4'], 43), (['G3', 'B3', 'E4'], 36)]      # Am7 Dm9 G7sus Cmaj7
LAST = list(SC)[-1]
T_END = SC[LAST]['t0'] + SC[LAST]['dur'] - 5.0
def section(t):
    # English cut 5: S01 opening, S02-S03 the floor, S04-S05 the problem on screens, S06 the test of the EWB,
    # S09 the product (one button, a 24 h list), S10-S11 results and closing (S07-S08 cut)
    if t < SC['S02']['t0'] - 1: return 'intro'
    if t < SC['S04']['t0'] - 1: return 'main'
    if t < SC['S06']['t0'] - 1: return 'think'
    if t < SC['S09']['t0'] - 1: return 'why'
    if t < SC['S10']['t0'] - 1: return 'demo'
    return 'result'
def up(p, n): return S.name(S.midi(p) + 12 * n)
ev, bass_n, kick_t = [], [], []
ARP = [0, 1, 2, 1, 2, 1, 0, 1]
nb = int(T_END // BAR)
for bar in range(nb):
    t0 = bar * BAR; s = section(t0)
    ch, root = (PB if s == 'why' else PA)[bar % 4]
    last = bar >= nb - 1
    if s == 'intro':
        for j, p in enumerate(ch[:3]): ev.append((t0 + j * .04, 'vibraphone_bowed', up(p, 0) if S.midi(p) >= 57 else up(p, 1), BAR * 1.02, .3, -.3 + .3 * j, .55))
        for k, i in [(0, 2), (2, 1), (3, 0)]: ev.append((t0 + k * BEAT, 'harp', up(ch[i], 1), 2.0, .34, .25 - .2 * k / 3, .7))
        continue
    # soft keys: vibraphone chord on 1, an answer on the "and" of 2
    for j, p in enumerate(ch): ev.append((t0 + j * .018, 'vibraphone', p, BEAT * 2.2, .34, -.25 + .16 * j, .62))
    if s in ('main', 'idea', 'result'):
        for j, p in enumerate(ch[-2:]): ev.append((t0 + 2.5 * BEAT + j * .02, 'vibraphone', up(p, 0), BEAT * 1.3, .26, .1 + .15 * j, .5))
        for i in range(8):                                                       # harp figure, eighths
            if i in (3, 7) and bar % 2: continue
            ev.append((t0 + i * BEAT / 2, 'harp', up(ch[ARP[i]], 1), .9, .28 + .06 * (i % 4 == 0), [.3, -.3][i % 2], .5))
        bass_n += [(t0, root, BEAT * 1.8), (t0 + 2 * BEAT, root + (7 if bar % 2 else 0), BEAT * .9)]
        kick_t += [(t0, .5)] + ([(t0 + 2.5 * BEAT, .32)] if s != 'main' or bar % 2 else [])
        for i in range(8): ev.append((t0 + i * BEAT / 2, 'shaker', 'down' if i % 2 == 0 else 'up', None, .16 + .05 * (i % 2 == 0), -.35, .22))
        if bar % 4 == 0: ev.append((t0, 'vibraphone_bowed', up(ch[1], 0) if S.midi(ch[1]) >= 57 else up(ch[1], 1), BAR * 2.02, .3, .2, .4))
        if s in ('idea', 'result') and bar % 4 == 3:
            for k, p in [(0, 'E6'), (1, 'G6'), (2.5, 'D6')]: ev.append((t0 + k * BEAT, 'glockenspiel', p, 1.8, .28, .3, .2))
    elif s in ('think', 'demo'):
        for i in range(8):                                                       # thin mbira figure while the screens are read
            if i in (1, 5): continue
            ev.append((t0 + i * BEAT / 2, 'mbira', up(ch[ARP[i]], 1), .5, .26 + .05 * (i % 4 == 0), [.35, -.35][i % 2], .42))
        bass_n += [(t0, root, BEAT * 2.6)]
        if s == 'demo': kick_t += [(t0, .4)]
        for i in (2, 6): ev.append((t0 + i * BEAT / 2, 'shaker', 'down', None, .14, -.3, .16))
    elif s == 'why':
        for j, p in enumerate(ch[:3]): ev.append((t0 + j * .05, 'vibraphone_bowed', up(p, 0) if S.midi(p) >= 57 else up(p, 1), BAR * 1.02, .3, -.3 + .3 * j, .5))
        bass_n += [(t0, root, BEAT * 3.2)]
        for k, i in [(1, 2), (3, 1)]: ev.append((t0 + k * BEAT, 'harp', up(ch[i], 1), 1.6, .26, .2, .5))
# closing card: one rolled Cmaj9, left to ring
tc = nb * BAR
for j, p in enumerate(['C3', 'G3', 'B3', 'D4', 'E4', 'G4']): ev.append((tc + j * .07, 'harp', p, 4.5, .5, -.5 + .2 * j, .75))
for p in ['G4', 'B4', 'E5']: ev.append((tc, 'vibraphone_bowed', p, 4.5, .34, 0, .5))
for k, p in [(1.0, 'E6'), (1.6, 'G6'), (2.4, 'B6')]: ev.append((tc + k * BEAT, 'glockenspiel', p, 2.4, .3, .25, .22))
bass_n.append((tc, 36, 3.6))

print(f'score: {len(ev)} notes, {nb} bars'); sys.stdout.flush()
import hashlib
CACHE = os.path.join(HERE, 'out', '.music_' + hashlib.sha1(repr((ev, N)).encode()).hexdigest()[:12] + '.npy')   # the sampled part is slow to render: keep it
if os.path.exists(CACHE):
    music = np.load(CACHE)
else:
    music = np.asarray(S.render([e for e in ev if e[0] < DUR], dur=N / SR, master=False), np.float32)
    music = np.pad(music, ((0, max(0, N - len(music))), (0, 0)))[:N]
    music = np.asarray(S.room(music, size=.5, mix=.16), np.float32)[:N]
    os.makedirs(os.path.dirname(CACHE), exist_ok=True); np.save(CACHE, music)

def hz(m): return 440 * 2 ** ((m - 69) / 12)
def bassnote(m, d):
    tt = t_(d + .2); f = hz(m)
    x = np.sin(2 * np.pi * f * tt) + .3 * np.sin(4 * np.pi * f * tt) + .1 * np.sin(6 * np.pi * f * tt)
    e = (1 - np.exp(-tt / .012)) * np.exp(-tt / 1.3) * np.clip((d + .2 - tt) / .2, 0, 1)
    return lp(x * e, 900) * .6
def kick(v=1.0):
    d = .4; tt = t_(d); f = 48 + 60 * np.exp(-tt / .04)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return norm(lp(np.sin(ph) * env_exp(d, .14), 500)) * v
pulse = buf()
for t, m, d in bass_n: add(pulse, bassnote(m, d), t, .42)
for t, v in kick_t: add(pulse, kick(v), t, .34)
music = (peak(music, 3000, -3.0, .8) + pulse).astype(np.float32)     # make room for the voice around 3 kHz (OpenMontage sound-design)
# gentle fade in and out
fi = int(1.5 * SR); music[:fi] *= np.linspace(0, 1, fi)[:, None]
fo = int(1.2 * SR); music[-fo:] *= np.linspace(1, 0, fo)[:, None]

# ---------------- foley ----------------
fol = buf()
def paper(v=1.0, d=.28):
    tt = t_(d); return norm(bp(noise(d), 1800, 7000) * np.sin(np.pi * tt / d) ** 1.5) * v
def roll(d, v=1.0):                              # cart wheels on a raised floor: a soft rumble with tile seams
    tt = t_(d); x = lp(noise(d), 260) * 1.2 + bp(noise(d), 700, 1800) * .25
    seams = np.zeros_like(tt); step = int(.19 * SR)
    for i in range(0, len(tt) - 2000, step): seams[i:i + 1500] += lp(noise(1500 / SR), 500)[:1500] * env_exp(1500 / SR, .008)[:1500] * 1.5
    return norm((x + seams) * np.clip(tt / .5, 0, 1) * np.clip((d - tt) / .6, 0, 1)) * v
def door(v=1.0):
    d = .5; tt = t_(d); return norm(bp(noise(d), 300, 1400) * np.sin(np.pi * tt / d) ** 2 * .7 + np.sin(2 * np.pi * 95 * tt) * env_exp(d, .06)) * v
G = dict(whoosh=.09, pop=.15, ding=.11, door=.18, thump=.2, tick=.08, click=.15, key=.06, paper=.12)    # quieter than the first cut: the 2D scenes have more cues
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'whoosh': add(fol, whoosh(.7, 1.0), t - .2, G[ty], 0)
    elif ty == 'pop': add(fol, pop(1.0), t, G[ty], .1)
    elif ty == 'ding': add(fol, ding(1.0), t, G[ty], .15)
    elif ty == 'door': add(fol, door(), t, G[ty], -.5)
    elif ty == 'thump': add(fol, thump(1.0, 95), t, G[ty], -.2)
    elif ty == 'tick': add(fol, click(1.7, 1.0), t, G[ty], .2)
    elif ty == 'click': add(fol, click(1.15, 1.0), t, G[ty], 0)
    elif ty == 'key': add(fol, click(1.9 + rng.random() * .5, .6 + rng.random() * .4), t, G[ty], -.1)
    elif ty == 'paper': add(fol, paper(), t, G[ty], .1)
    elif ty == 'cart': add(fol, roll(e['dur']), t, .16, -.2)
    elif ty == 'whir':                             # the board scrolling by: ticks that speed up
        tt, gap = 0.0, .22
        while tt < e['dur']:
            add(fol, click(2.2, .7), t + tt, .06, .25); gap = max(.035, gap * .93); tt += gap
# room tone, very low
tone = lp(noise(N / SR), 220)[:N] * .010 + hp(noise(N / SR), 6000)[:N] * .0025
fol[:, 0] += tone.astype(np.float32); fol[:, 1] += np.roll(tone, 4800).astype(np.float32)

# ---------------- voice ----------------
voice = buf()
for lid, ln in TL['lines'].items():
    x, sr = sf.read(os.path.join(HERE, 'voice', lid + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(axis=1)
    assert sr == SR, f'{lid}: {sr} Hz'
    add(voice, x, ln['t0'], 1.0, 0)
vm = voice.mean(axis=1)
vm = compress(vm, thr=.18, ratio=2.5, att=.006, rel=.12)
vm = hp(vm, 80)
vm = peak(peak(vm, 450, -1.5, 1.0), 3200, 2.5, .9)                  # less box, more presence
rms = np.sqrt(np.mean(vm[np.abs(vm) > .01] ** 2)) if np.any(np.abs(vm) > .01) else 1
vm = vm * (.16 / rms)
voice = np.stack([vm, vm], axis=1).astype(np.float32)

# ---------------- mixes ----------------
env = np.sqrt(np.maximum(0, uniform_filter1d(vm.astype(np.float64) ** 2, int(.05 * SR))))
env = np.clip(env / .05, 0, 1)
env = np.maximum(env, uniform_filter1d(env, int(.9 * SR)))        # hold the dip between words
env = uniform_filter1d(env, int(.25 * SR))
duck = (1 - .72 * env)[:, None].astype(np.float32)                    # about 11 dB down while the voice speaks

M_A, M_B, F_ALL = .75, .9, .8      # A: music sits about 18 dB under the voice while it speaks, and comes up in the pauses
mixA = voice + music * M_A * duck + fol * F_ALL
mixB = music * M_B + fol * F_ALL
def out(x): return np.stack([limit(x[:, 0], .92), limit(x[:, 1], .92)], axis=1).astype(np.float32)[: int(DUR * SR)]
os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix_voice.wav'), out(mixA), SR, subtype='PCM_24')
sf.write(os.path.join(HERE, 'out', 'mix_music.wav'), out(mixB), SR, subtype='PCM_24')
for nm, x in [('voice', voice), ('music', music * M_A), ('foley', fol * F_ALL)]:
    sf.write(os.path.join(HERE, 'out', 'stems', nm + '.wav'), out(x), SR, subtype='PCM_24')

def db(x): return 20 * np.log10(max(1e-9, np.sqrt(np.mean(x ** 2))))
sp = np.abs(vm) > .01
print(f'voice rms (speech only) {db(vm[sp]):.1f} dB   music under voice {db((music * M_A * duck).mean(axis=1)[sp]):.1f} dB   music alone (B) {db((music * M_B).mean(axis=1)):.1f} dB   foley {db((fol * F_ALL).mean(axis=1)):.1f} dB')
CR = S.credits(['vibraphone', 'vibraphone_bowed', 'harp', 'mbira', 'glockenspiel', 'shaker'])
CR = CR if isinstance(CR, str) else '\n'.join(CR)
open(os.path.join(HERE, 'CREDITS'), 'w', encoding='utf-8').write(
    'One Day of MH in Wafer Sort (English version)\n\nVoice: Kokoro v1.0 (' + TL.get('voice', 'af_heart') + '), offline, Apache-2.0\n'
    'Backing track: written for this film (mix.py), played on sampled instruments:\n' + CR +
    '\nBass, kick, foley: synthesised (mix.py)\nPicture: three.js; diorama engine from the owner\'s mh-diorama; tools: lemo-opuscar core\n'
    'Direction notes: OpenMontage voice-performance-director, sound-design, reviewer\n')
print('mixes written')
