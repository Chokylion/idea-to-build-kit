"""Replace tester / prober names on the EWB reference screenshot (F05) with TESTER-A.. labels.
The brief asks that machine names are hidden or replaced before the film leaves the company.
Input already has lot / product / user fields greyed out. Output: assets/ewb-masked.png"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
HERE = Path(__file__).resolve().parent.parent
im = Image.open(HERE / 'assets/05-ewb-reference-redacted.png').convert('RGB')
W, H = im.size
px = im.load()
def is_lav(c): return abs(c[0] - 204) < 12 and abs(c[1] - 204) < 12 and c[2] > 240
def is_cyan(c): return abs(c[0] - 204) < 14 and c[1] > 240 and c[2] > 240
rows = []   # (kind, y0, y1)
y = 0
X = 1000
while y < H:
    c = px[X, y]
    kind = 'lav' if is_lav(c) else 'cyan' if is_cyan(c) else None
    if kind:
        y0 = y
        while y < H and ((kind == 'lav' and is_lav(px[X, y])) or (kind == 'cyan' and is_cyan(px[X, y]))): y += 1
        if y - y0 >= 10: rows.append((kind, y0, y - 1, px[X, y0 + 3]))
    else:
        y += 1
print(rows)
bold = ImageFont.truetype('arialbd.ttf', 15)
d = ImageDraw.Draw(im)
names = ['TESTER-F', 'TESTER-E', 'TESTER-D', 'TESTER-C', 'TESTER-B', 'TESTER-A']
eng = [False, True, True, False, False, False]
i = -1
for kind, y0, y1, col in rows:
    if kind == 'lav':
        i += 1
        d.rectangle([226, y0, W, y1], fill=col)
        x = 229; ty = y0 + (y1 - y0 - 15) // 2 - 1
        d.text((x, ty), names[i], font=bold, fill=(0, 0, 0)); x += d.textlength(names[i] + ' ', font=bold)
        if eng[i]:
            d.text((x, ty), 'Engineering', font=bold, fill=(255, 0, 0)); x += d.textlength('Engineering ', font=bold)
        d.text((x, ty), '(aka ), Expedite Cap :', font=bold, fill=(0, 0, 0))
    else:
        d.rectangle([228, y0, W, y1], fill=col)
        st = 'Engineering' if eng[i] else 'Active'
        d.text((229, y0 + (y1 - y0 - 15) // 2 - 1), f'{names[i]} (PROBER: NONE , PROD LINE: NONE , TESTER STATUS: {st} @ 78%', font=bold, fill=(0, 0, 255))
im.save(HERE / 'assets/ewb-masked.png')
print('saved', im.size)
