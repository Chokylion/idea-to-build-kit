"""Join the picture with a mix: two-pass loudness to -14 LUFS, peaks under -1.5 dBTP after the AAC encode, AAC 256k, video copied untouched.
  .venv/Scripts/python.exe films/mh-wafersort/tools/mux.py out/video.mp4 out/mix_voice.wav MH-WaferSort-5min-EN-voice.mp4
(paths are relative to the film folder)
"""
import json, re, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent
v, a, o = (HERE / p for p in sys.argv[1:4])
TARGET = 'I=-14:TP=-2.5:LRA=11'     # 1 dB under the -1.5 dB ceiling: the AAC encode adds up to about 0.6 dB of overshoot
e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(a), '-af', f'loudnorm={TARGET}:print_format=json', '-f', 'null', '-'],
                   capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', e, re.S).group(0))
af = (f"loudnorm={TARGET}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
      f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
tmp = o.with_suffix('.part.mp4')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(v), '-i', str(a), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-ar', '48000',
                '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', str(tmp)], check=True)
tmp.replace(o)
print(f"{o.name}: input {m['input_i']} LUFS, peak {m['input_tp']} dB → normalised")
