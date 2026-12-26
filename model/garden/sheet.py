"""把渲染件拼成一张检查图：python3 sheet.py <theme> <输出.png> [名称…]"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw
d = Path(__file__).parent / 'out' / sys.argv[1]; meta = json.loads((d / 'meta.json').read_text())
names = sys.argv[3:] or list(meta); W = 1800; x = y = h = 0; pos = []
for n in names:
    m = meta[n]
    if x + m['w'] + 8 > W: x = 0; y += h + 22; h = 0
    pos.append((n, x, y)); x += m['w'] + 8; h = max(h, m['h'])
im = Image.new('RGB', (W, y + h + 22), (196, 170, 128)); dr = ImageDraw.Draw(im)
for n, x, y in pos:
    s = Image.open(d / f'{n}.png').convert('RGBA'); im.paste(s, (x, y + 16), s); dr.text((x, y), n, fill=(60, 30, 0))
im.save(sys.argv[2]); print(im.size)
