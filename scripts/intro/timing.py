"""The player's timing, from a capture of the opening running in DOSBox
(exports/open_000.avi, 640 × 480 at 59.94 frames a second, the game's 400
lines from line 40; not in the repository). For each tick of the trace
(output/trace.json, from trace.py) whose screen differs from the tick
before, finds the first capture frame showing exactly that screen, in the
6-bit values the VGA's DAC holds. Ticks run a display frame each; where the
game stops to load, the screen holds. Writes timing.json: [tick, seconds]
pairs from the first scene's start, simplified to within half a frame of
every match, and the second the music starts.

    python3 scripts/intro/timing.py

Needs ffmpeg and numpy."""
import hashlib
import json
import os
import subprocess

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CAPTURE = os.path.join(HERE, "../../exports/open_000.avi")
RATE = 14985119 / 250000  # the capture's frame rate
FIRST_TICK = 94  # the first scene (0x5402) starts
# The music (sound.py's recording, from the start of the "Uncharted Waters"
# scene) starts 16.653 seconds into the capture, by cross-correlating the
# rendered audio with the capture's.
MUSIC_IN_CAPTURE = 16.653


def capture_hashes():
    process = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", CAPTURE, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE)
    size = 640 * 480 * 3
    hashes = []
    while True:
        frame = process.stdout.read(size)
        if len(frame) < size:
            return hashes
        rows = np.frombuffer(frame, np.uint8).reshape(480, 640, 3)[40:440]
        hashes.append(hashlib.md5((rows >> 2).tobytes()).hexdigest()[:12])


def matches(ticks, frames):
    """[tick, seconds] for each change of screen found in the capture, in
    order. ticks[i] is the screen at tick i + 1."""
    where = {}
    for frame, h in enumerate(frames):
        where.setdefault(h, []).append(frame)
    pairs = []
    frame = 0
    for i, h in enumerate(ticks):
        if i and ticks[i - 1] == h:
            continue
        later = [f for f in where.get(h, []) if f >= frame]
        # A screen far ahead is one that recurs, like black.
        if not later or (pairs and later[0] - frame > 600):
            continue
        pairs.append((i + 1, later[0] / RATE))
        frame = later[0]
    return pairs


def simplify(points, tolerance):
    if len(points) < 3:
        return points
    (t0, s0), (t1, s1) = points[0], points[-1]
    worst, at = 0, 0
    for i in range(1, len(points) - 1):
        t, s = points[i]
        d = abs(s - (s0 + (s1 - s0) * (t - t0) / (t1 - t0)))
        if d > worst:
            worst, at = d, i
    if worst <= tolerance:
        return [points[0], points[-1]]
    return simplify(points[:at + 1], tolerance)[:-1] + simplify(points[at:], tolerance)


trace = json.load(open(os.path.join(HERE, "output/trace.json")))
pairs = matches(trace["hashes"], capture_hashes())
# The capture starts during the KOEI logo; its first change is the logo
# gone, at tick 468. Before that, ticks run at the frame rate.
pairs = [p for p in pairs if p[0] >= 468]
zero = pairs[0][1] - (pairs[0][0] - FIRST_TICK) / RATE
points = [(FIRST_TICK, 0.0)] + [(t, s - zero) for t, s in pairs]
# A match is the first frame its tick shows on, so the tick before holds
# until then: where seconds pass faster than ticks, hold, then run.
steps = []
for (t0, s0), (t1, s1) in zip(points, points[1:]):
    steps.append((t0, s0))
    if s1 - s0 - (t1 - t0) / RATE > 0.1:
        steps.append((t0 + 0.999, s1 - (t1 - t0) / RATE))
steps.append(points[-1])
end = max(event["t"] for event in trace["events"])
steps.append((end, points[-1][1] + (end - points[-1][0]) / RATE))
timing = [[round(t, 3), round(s, 4)] for t, s in simplify(steps, 0.5 / RATE)]
json.dump({"musicStart": round(MUSIC_IN_CAPTURE - zero, 3), "timing": timing},
          open(os.path.join(HERE, "timing.json"), "w"))
print(len(pairs), "matches,", len(timing), "pairs; the music starts at %.3f s" % (MUSIC_IN_CAPTURE - zero))
