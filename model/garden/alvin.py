"""艾文行走帧高清版：沿用 model/walk.py 的动作，放大一倍渲染。"""
import bpy, sys
from pathlib import Path
here = Path(__file__).resolve().parent; src = (here.parent / 'walk.py').read_text('utf8')
src = src.replace("here=Path(__file__).resolve().parent", "here=Path(r'%s')" % here.parent).replace("folder=here.parent/'assets'/'walk'", "folder=here/'garden'/'out'/'alvin'")
src = src.replace('resolution_x=200', 'resolution_x=400').replace('resolution_y=224', 'resolution_y=448').replace('cycles.samples=6', 'cycles.samples=24').replace("'//frames/'", "str(folder)+'/'")
print(src[-900:]); exec(compile(src, 'walk', 'exec'))
