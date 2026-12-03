# python3 compose.py <out-dir> <label1,label2,...> -> <out-dir>/side_<shot>.png : the same moment in each version, side by side
import sys, os, glob, json
from PIL import Image, ImageDraw
d, labels = sys.argv[1], sys.argv[2].split(',')
shots = sorted({os.path.basename(f).split('_', 1)[1][:-4] for f in glob.glob(f'{d}/*.png') if '_' in os.path.basename(f) and not os.path.basename(f).startswith('side_')})
for s in shots:
    ims = []
    for l in labels:
        f = f'{d}/{l}_{s}.png'
        im = Image.open(f).convert('RGB').resize((480, 360)) if os.path.exists(f) else Image.new('RGB', (480, 360), (40, 0, 0))
        st = json.load(open(f'{d}/{l}_{s}.json')) if os.path.exists(f'{d}/{l}_{s}.json') else {}
        bar = Image.new('RGB', (480, 22), (20, 20, 20)); ImageDraw.Draw(bar).text((4, 5), f"{l}  tps {st.get('tps','?')}  sprites {sum(st.get('n',{}).values()) if st else '?'}", fill=(255, 255, 0))
        col = Image.new('RGB', (480, 382)); col.paste(bar, (0, 0)); col.paste(im, (0, 22)); ims.append(col)
    out = Image.new('RGB', (480 * len(ims) + 4 * (len(ims) - 1), 382), (255, 255, 255))
    for i, im in enumerate(ims): out.paste(im, (i * 484, 0))
    out.save(f'{d}/side_{s}.png')
print('composed', shots)
