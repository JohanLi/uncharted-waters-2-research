"""Packs a recording of an OPEN.EXE whose text is drawn by the program (the
Chinese one) for the remake: every change of the screen and palette at its
tick, in the endings' format (../ending/pack.py), a tick for a unit of time.
Written to ../../opening/<edition>: opening.json (length, timing, music and
chapters, without the drawing calls that the English one has) and
opening-pictures.bin.gz.

There is no capture of the Chinese opening. A tick is a display frame, as in
the English one, and the time the game spends loading, which the ticks do not
count, is taken from the English capture: each scene's total, spread over it.

    python scripts/intro/reel.py <recording's directory> zh
"""
import gzip
import json
import os
import struct
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FRAME = 250000 / 14985119  # seconds of a display frame (timing.py)
FIRST_TICK = 94
# The Chinese scenes in their order: first tick's mark in the recording, the
# chapter, and the seconds of loading in the English scene that matches.
SCENES = [(0, "KOEI", 5.27), (1, "大航海时代", 1.02), (3, "出航", 2.46),
          (4, "奥托", 4.39), (5, "卡特琳娜", 2.52), (6, "恩斯特", 3.3),
          (7, "皮耶德", 3.98), (8, "阿兰", 2.38), (9, "少女们", 2.64),
          (10, "敌手", 2.64), (11, "约翰", 5.43), (12, "启航", 1.68)]
MUSIC_TICK = 125  # INT 66h, AX 0x101

source, edition = sys.argv[1:3]
events = json.load(open(os.path.join(source, "trace.json")))
blob = open(os.path.join(source, "frames.bin"), "rb").read()
marks = {e["mark"]: e["t"] for e in reversed(events) if "mark" in e}
pictures = [e for e in events if "mark" not in e]
ticks = pictures[-1]["t"]


def varint(value):
    out = bytearray()
    while value > 0x7F:
        out.append(value & 0x7F | 0x80)
        value >>= 7
    out.append(value)
    return bytes(out)


image = np.zeros((400, 640), np.uint8)
out = bytearray()
count = 0
previous = 0
for e in pictures:
    if "pal" in e:
        out += varint(e["t"] - previous) + b"\x01" + bytes(e["pal"])
        previous = e["t"]
        count += 1
    if "rect" in e:
        x, y, w, h = e["rect"]
        packed = np.frombuffer(blob, np.uint8, w * h // 2, e["blob"]).reshape(h, w // 2)
        pixels = np.empty((h, w), np.uint8)
        pixels[:, 0::2] = packed >> 4
        pixels[:, 1::2] = packed & 15
        delta = pixels ^ image[y:y + h, x:x + w]
        image[y:y + h, x:x + w] = pixels
        out += varint(e["t"] - previous) + b"\x00" + struct.pack("<BHBH", x // 8, y, w // 8, h)
        out += ((delta[:, 0::2] << 4) | delta[:, 1::2]).tobytes()
        previous = e["t"]
        count += 1

starts = [marks[mark] for mark, *_ in SCENES] + [ticks]
timing = [[FIRST_TICK, 0]]
for (_, _, loading), start, end in zip(SCENES, starts, starts[1:]):
    timing.append([end, round(timing[-1][1] + (end - start) * FRAME + loading, 4)])
music = (MUSIC_TICK - FIRST_TICK) / (timing[1][0] - FIRST_TICK) * timing[1][1]

target = os.path.join(HERE, "..", "..", "opening", edition)
os.makedirs(target, exist_ok=True)
json.dump({"ticks": ticks, "timing": timing, "musicStart": round(music, 3), "titled": False,
           "chapters": [{"title": title, "tick": start}
                        for (_, title, _), start in zip(SCENES, starts)]},
          open(os.path.join(target, "opening.json"), "w"), ensure_ascii=False)
data = b"UWE1" + struct.pack("<I", count) + bytes(out)
with open(os.path.join(target, "opening-pictures.bin.gz"), "wb") as f:
    with gzip.GzipFile(fileobj=f, mode="wb", compresslevel=9, mtime=0) as z:
        z.write(data)
print(count, "events,", len(data), "bytes,", os.path.getsize(f.name), "packed,", timing[-1], "music", music)
