"""Checks on the two finished English files. Run from the library root:
  .venv/Scripts/python.exe films/mh-wafersort/tools/verify.py
Writes out/verify.json and contact sheets out/review/min_N.jpg (a frame every 2 s).
"""
import json, re, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
HERE = Path(__file__).resolve().parent.parent
NAME = 'MH-WaferSort-5min-EN'
A, B = HERE / f'{NAME}-voice.mp4', HERE / f'{NAME}-music.mp4'
res = {}


def probe(p):
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(p)], capture_output=True, text=True).stdout)
    v = next(s for s in j['streams'] if s['codec_type'] == 'video'); a = next(s for s in j['streams'] if s['codec_type'] == 'audio')
    return dict(dur=round(float(j['format']['duration']), 2), size_mb=round(int(j['format']['size']) / 1e6, 1), w=v['width'], h=v['height'], fps=v['r_frame_rate'],
                frames=int(v.get('nb_frames', 0)), vcodec=v['codec_name'], acodec=a['codec_name'], asr=a['sample_rate'], ach=a['channels'])


def loud(p):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(p), '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
    tail = e[e.rfind('Summary:'):]
    return dict(I=float(re.search(r'I:\s+(-?[\d.]+) LUFS', tail).group(1)), LRA=float(re.search(r'LRA:\s+(-?[\d.]+) LU', tail).group(1)), TP=float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', tail).group(1)))


for k, p in [('voice', A), ('music', B)]:
    res[k] = dict(file=p.name, **probe(p), **loud(p))
    print(k, res[k])

# Is the narration in A and absent from B? Scene by scene, words compared after normalising numbers and letter names.
from faster_whisper import WhisperModel
model = WhisperModel('base.en', device='cpu', compute_type='int8')
NUM = {'ninety': '90', 'twenty': '20', 'eighty-four': '84', 'eighty four': '84', 'fourteen': '14', 'six': '6', 'eight': '8', 'seven': '7', 'ninety-seven': '97', 'ninety seven': '97',
       'sixty-one': '61', 'sixty one': '61', 'eighty': '80', 'eighteen': '18', 'twenty-four': '24', 'twenty four': '24', 'eighty-two': '82', 'eighty two': '82', 'fifty-four': '54', 'fifty four': '54',
       'eighty-five': '85', 'eighty five': '85', 'fifty-six': '56', 'fifty six': '56', 'one hundred and forty': '140', 'thirteen': '13', 'three': '3', 'five': '5', 'one': '1', 'percent': '%', 'forty-three': '43', 'forty three': '43', 'twenty-five': '25', 'twenty five': '25', 'twenty-four and a half': '24.5',
       'fifteen hundred': '1500', 'one thousand five hundred sixty-seven': '1567', 'eighty-eight': '88', 'ninety-five': '95', 'one hundred': '100', 'seventy': '70', 'one point three': '1.3', 'seventy-five': '75', 'seventy five': '75', 'forty-six': '46', 'forty six': '46', 'twenty-nine': '29', 'twenty nine': '29',
       'nineteen': '19', 'twenty-seven': '27', 'twenty seven': '27', 'sixty-four': '64', 'sixty four': '64', 'eleven': '11', 'thirty-four': '34', 'thirty four': '34',
       'sixty-eight': '68', 'sixty eight': '68', 'twenty-six': '26', 'twenty six': '26', 'eighty-six': '86', 'eighty six': '86'}


def words(x):
    x = re.sub(r'(?<=[0-9]),(?=[0-9])', '', x.replace('|', ' '))
    x = x.lower().replace('m h', 'mh').replace('e w b', 'ewb').replace('c s p', 'csp').replace('i g s', 'igs').replace('q a', 'qa').replace('a m', 'am')
    for a, b in sorted(NUM.items(), key=lambda kv: -len(kv[0])): x = re.sub(r'\b' + a + r'\b', b, x)
    return set(re.findall(r'[a-z0-9%]+', x.replace('%', ' % ')))


lines = json.loads((HERE / 'voice' / 'lines_en.json').read_text(encoding='utf-8'))
TL = json.loads((HERE / 'timeline.json').read_text(encoding='utf-8'))
for k, p in [('voice', A), ('music', B)]:
    per, heard_n = {}, 0
    for sid, sc in TL['scenes'].items():
        wav = HERE / 'out' / f'_chk_{k}_{sid}.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(sc['t0']), '-t', str(sc['dur']), '-i', str(p), '-vn', '-ac', '1', '-ar', '16000', str(wav)], check=True)
        heard = ' '.join(s.text for s in model.transcribe(str(wav), language='en', beam_size=3, vad_filter=True)[0])
        want = words(' '.join(l.get('say', l['text']) for l in lines if l['scene'] == sid)); got = words(heard)
        per[sid] = round(len(want & got) / max(1, len(want)), 2); heard_n += len(heard.split()); wav.unlink()
    res[k]['words_heard'] = heard_n
    res[k]['script_words_found_by_scene'] = per
    res[k]['script_words_found'] = round(sum(per.values()) / len(per), 2)
    print(k, 'words heard:', heard_n, ' script words found by scene:', per)

rev = HERE / 'out' / 'review'; rev.mkdir(parents=True, exist_ok=True)
for m in range(5):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(m * 60), '-t', '60', '-i', str(A), '-vf', 'fps=1/2,scale=640:-1,tile=5x6:padding=4:color=white', '-frames:v', '1', '-q:v', '3', str(rev / f'min_{m}.jpg')], check=True)

v, m = res['voice'], res['music']
ok = (240 <= v['dur'] <= 300.0 and 240 <= m['dur'] <= 300.0 and v['w'] == 1920 and v['h'] == 1080 and abs(v['I'] + 14) <= 1 and abs(m['I'] + 14) <= 1
      and v['TP'] <= -1.0 and m['TP'] <= -1.0 and v['script_words_found'] >= 0.85 and min(v['script_words_found_by_scene'].values()) >= 0.75 and m['words_heard'] < 25)
res['pass'] = bool(ok)
(HERE / 'out' / 'verify.json').write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding='utf-8')
print('PASS' if ok else 'FAIL')
sys.exit(0 if ok else 1)
