#!/bin/sh
# One Day of MH in Wafer Sort (English version): one command from voice to the two finished films.
#   sh films/mh-wafersort/build.sh            (Git Bash, from anywhere; everything runs offline)
# The picture is rendered in 8 segments, one browser at a time, so a PC that is short of memory can finish;
# a stopped run resumes where it stopped. Each step stops the build if it fails.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB PYTHONUTF8=1 HF_HUB_DISABLE_SYMLINKS_WARNING=1
PY="$LIB/.venv/bin/python"; [ -x "$PY" ] || PY="$LIB/.venv/Scripts/python.exe"
N=MH-WaferSort-5min-EN
cd "$LIB"
mkdir -p "$HERE/out"                                  # a fresh copy has no out folder yet
"$PY" "$HERE/tools/voice_en.py"                       # narration (Kokoro, offline) + timeline.json + subs.json + cues.json
[ -f "$HERE/assets/ewb-masked.png" ] || "$PY" "$HERE/tools/mask_ewb.py"
node core/render/events.mjs "$HERE"                   # sound cues
node "$HERE/tools/audit.mjs"                          # numbers and wording against FACTS.md; subtitles match the script and cover nothing
node core/render/readcheck.mjs "$HERE" --step 0.1 > "$HERE/out/readcheck.txt"
node "$HERE/tools/render.mjs" --segs 8                # picture → out/video.mp4
"$PY" "$HERE/mix.py"                                  # backing track, foley, two mixes
"$PY" "$HERE/tools/mux.py" out/video.mp4 out/mix_voice.wav "$N-voice.mp4"
"$PY" "$HERE/tools/mux.py" out/video.mp4 out/mix_music.wav "$N-music.mp4"
"$PY" core/render/srt.py "$HERE/cues.json" "$HERE/$N.srt"
"$PY" "$HERE/tools/verify.py"                         # length, size, loudness, narration in A and not in B
node core/render/still.mjs "$HERE" 17.6 --q "subs=0" --out "$HERE/out/poster" && cp "$HERE/out/poster/t_17.6.jpg" "$HERE/poster.jpg"   # poster without a subtitle
node "$HERE/tools/subsheet.mjs"                       # one frame per subtitle piece
node "$HERE/tools/script.mjs"                         # the dubbing script
node "$HERE/tools/report.mjs"
echo "done: $HERE/$N-voice.mp4 and $N-music.mp4"
