"""把渲染好的 PNG 压成 WebP 并写 garden-sprites.js。python3 model/garden/pack.py [theme…]"""
import json, re, sys
from pathlib import Path
from PIL import Image, ImageEnhance
root = Path(__file__).resolve().parents[2]; out = root / 'assets' / 'garden'
themes = sys.argv[1:] or ['farm', 'shop']
SKIP = re.compile(r'(fence|path|lawn|pond|pav|sign)[12][xy]?$|plant[12]\d$')  # 第一版每处只有一种样式
js = root / 'garden-sprites.js'
data = {}
for t in themes:
    src = Path(__file__).parent / 'out' / t; meta = json.loads((src / 'meta.json').read_text()); (out / t).mkdir(parents=True, exist_ok=True); d = {}
    for f in (out / t).iterdir():
        if SKIP.match(f.stem): f.unlink()
    for n, m in meta.items():
        if SKIP.match(n): continue
        im = Image.open(src / f'{n}.png'); k = 1
        if n.startswith('bg_'):
            im = im.convert('RGB').resize((2400, 1600), Image.LANCZOS); k = 2400 / m['w']
            if n == 'bg_ruin': im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.72)).enhance(.95)
            im.save(out / t / f'{n}.webp', quality=80, method=5); x0 = y0 = 0
        elif n == 'table':
            im = im.convert('RGB').resize((1920, 1200), Image.LANCZOS); im.save(out / t / f'{n}.webp', quality=80, method=5); x0 = y0 = 0
        elif n.startswith('town_'):
            im = im.convert('RGBA').resize((1600, 1240), Image.LANCZOS); im.save(out / t / f'{n}.webp', quality=82, method=5); x0 = y0 = 0
        else:
            im = im.convert('RGBA'); a = im.getchannel('A').point(lambda v: max(0, round((v - 7) * 255 / 248))); im.putalpha(a)
            bb = a.getbbox() or (0, 0, 1, 1); im = im.crop(bb); x0, y0 = bb[:2]; im.save(out / t / f'{n}.webp', quality=84, method=5)
        d[n] = [im.width, im.height, round(m['ax'] * k - x0, 1), round(m['ay'] * k - y0, 1), round(m['ppu'] * k, 2)]
    data[t] = d; print(t, len(d), sum(f.stat().st_size for f in (out / t).iterdir()) // 1024, 'KB')
js.write_text('window.GARDEN_SPRITES=' + json.dumps(data, separators=(',', ':')) + ';\n', 'utf8')
# 艾文：行走帧与三种表情
src = Path(__file__).parent / 'out' / 'alvin'
if src.exists():
    (out / 'alvin').mkdir(exist_ok=True); fr = [Image.open(src / f'{i:02d}.png').convert('RGBA') for i in range(1, 26)]
    bb = [f(v) for f, v in zip((min, min, max, max), zip(*[f.getbbox() for f in fr]))]; d = {}
    for i, f in enumerate(fr, 1):
        f = f.crop(bb); f.save(out / 'alvin' / f'w{i}.webp', quality=86, method=5); d[f'w{i}'] = [f.width, f.height, round(200 - bb[0], 1), f.height - 14, 200]
    for n in ('alvin', 'happy', 'puzzle'):
        f = Image.open(root / 'assets' / f'{n}.png').convert('RGBA'); b2 = f.getbbox(); f = f.crop(b2); f.thumbnail((420, 420), Image.LANCZOS); f.save(out / 'alvin' / f'{n}.webp', quality=88, method=5); d[n] = [f.width, f.height, f.width / 2, f.height - 8, 200]
    data['alvin'] = d; js.write_text('window.GARDEN_SPRITES=' + json.dumps(data, separators=(',', ':')) + ';\n', 'utf8'); print('alvin', len(d))
