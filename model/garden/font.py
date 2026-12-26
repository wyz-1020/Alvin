"""从资源圆体（SIL OFL 1.1）取界面用到的字。font.py <ResourceHanRoundedCN-VF.otf>"""
import re, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
root = Path(__file__).resolve().parents[2]; text = set(''.join((root / f).read_text('utf8') for f in ('garden.html', 'garden-tasks.js', 'garden.js', 'garden-plan.js', 'garden-scene.js', 'garden-town.js', 'garden-puzzle.js', 'garden-lite-data.js', 'garden-lite-art.js', 'garden-lite.js') if (root / f).exists()))
text |= set(chr(c) for c in range(32, 127)) | set('，。、；：？！“”‘’（）《》…—·×÷−＋＝①②③④⑤⑥⑦⑧⑨⑩⌫')
o = subset.Options(); o.layout_features = ['kern', 'palt', 'tnum']; o.name_IDs = [0, 1, 2, 13, 14]; o.notdef_outline = True
f = TTFont(sys.argv[1]); print([(a.axisTag, a.minValue, a.maxValue) for a in f['fvar'].axes])
s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in text]); s.subset(f); [f.__delitem__(t) for t in ('GPOS','GSUB','GDEF','BASE','VORG','vhea','vmtx','VVAR') if t in f]; tmp = Path(sys.argv[1]).with_name('sub.otf'); f.save(tmp)
for w, v in ((500, 500), (900, 800)):
    i = instancer.instantiateVariableFont(TTFont(tmp), {'wght': v, 'ROND': 100}); i.flavor = 'woff2'; p = root / 'assets' / 'garden' / f'round-{w}.woff2'; i.save(p); print(p.name, p.stat().st_size // 1024, 'KB', len(text))
