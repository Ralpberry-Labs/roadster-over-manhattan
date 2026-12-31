# joins pictures into one sheet: python3 tools/sheet.py OUT COLS WIDTH IN...
import sys
from PIL import Image, ImageDraw
out, cols, width, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]
ims = [i.resize((width, round(i.height * width / i.width)), Image.LANCZOS) for i in ims]
h = max(i.height for i in ims); rows = -(-len(ims) // cols)
sheet = Image.new('RGB', (cols * width, rows * h))
for k, (i, f) in enumerate(zip(ims, files)):
    at = (k % cols * width, k // cols * h); sheet.paste(i, at)
    ImageDraw.Draw(sheet).text((at[0] + 8, at[1] + 6), f.split('/')[-1], fill=(255, 60, 60))
sheet.save(out, quality=93)
