"""A contact sheet of an ending's shots (see trace.py), for looking through:
    .venv/bin/python scripts/ending/sheet.py joao [first [count [step]]]"""
import glob
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
name = sys.argv[1]
first = int(sys.argv[2]) if len(sys.argv) > 2 else 0
count = int(sys.argv[3]) if len(sys.argv) > 3 else 20
step = int(sys.argv[4]) if len(sys.argv) > 4 else 1
files = sorted(glob.glob(os.path.join(HERE, "output", name, "shots", "*.png")))[first::step][:count]
columns = 4
rows = (len(files) + columns - 1) // columns
sheet = Image.new("RGB", (columns * 320, rows * 212))
draw = ImageDraw.Draw(sheet)
for i, path in enumerate(files):
    image = Image.open(path).convert("RGB").crop((0, 40, 640, 440)).resize((320, 200))
    x, y = (i % columns) * 320, (i // columns) * 212
    sheet.paste(image, (x, y + 12))
    draw.text((x + 2, y), os.path.basename(path)[:-4], fill=(255, 255, 0))
out = os.path.join(HERE, "output", name, f"sheet-{first}.png")
sheet.save(out)
print(out, len(files), "of", len(glob.glob(os.path.join(HERE, "output", name, "shots", "*.png"))))
