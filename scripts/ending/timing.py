"""How much longer a story ending takes in a video of the game than in its
recording (trace.py). The emulator gives the work between two waits no time,
so the recording keeps the program's own waits exactly; a real machine also
takes time to decode and draw, most at a change of picture. This measures
that from a video: for moments of the recording when the screen is changing,
it finds the video frame that looks the same, and prints how far the video
has fallen behind by then. A good match throughout also shows that the
video and the recording have the same pictures in the same order.

Only the part after the first scene's last key prompt is measured: before
it, the video's pace is its player's.

Needs ffmpeg, and Python with numpy:
    .venv/bin/python scripts/ending/timing.py joao path/to/video.mkv
"""
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
name, video = sys.argv[1], sys.argv[2]
RATE = 1193182 / 4096
FPS = 30
W, H = 160, 100
STEP = 0.25


def video_frames():
    """The video as W x H gray frames, FPS a second. A 4:3 video shows the
    640 x 480 screen, whose middle 400 lines hold the picture."""
    size = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                           "stream=width,height", "-of", "csv=p=0", video],
                          capture_output=True, text=True).stdout.strip().split(",")
    width, height = int(size[0]), int(size[1])
    crop = f"crop={width}:{height * 400 // 480}:0:{height * 40 // 480}," if width * 3 < height * 4.5 else ""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf",
                          f"fps={FPS},{crop}scale={W}:{H}:flags=area",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


class Recording:
    def __init__(self):
        root = os.path.join(HERE, "output", name)
        self.events = json.load(open(os.path.join(root, "trace.json")))["events"]
        self.blob = open(os.path.join(root, "frames.bin"), "rb").read()
        self.index = 0
        self.image = np.zeros((480, 640), np.uint8)
        self.palette = np.zeros((16, 3), np.float32)

    def at(self, t):
        """The screen at interrupt t as W x H gray; t must not go back."""
        while self.index < len(self.events) and self.events[self.index]["t"] <= t:
            e = self.events[self.index]
            self.index += 1
            if "pal" in e:
                self.palette = np.array(e["pal"], np.float32).reshape(16, 3) * 255 / 63
            if "rect" in e:
                x, y, w, h = e["rect"]
                packed = np.frombuffer(self.blob, np.uint8, w * h // 2, e["blob"]).reshape(h, w // 2)
                self.image[y:y + h, x:x + w][:, 0::2] = packed >> 4
                self.image[y:y + h, x:x + w][:, 1::2] = packed & 15
        gray = self.palette @ np.array([0.299, 0.587, 0.114], np.float32)
        return gray[self.image[40:440]].reshape(H, 4, W, 4).mean(axis=(1, 3))


frames = video_frames()
recording = Recording()
events = recording.events
start = max(e["t"] for e in events if "prompted" in e if e["t"] < next(
    x["t"] for x in events if x.get("sound") == 0x102)) / RATE
end = next(e["t"] for e in events if "pause" in e) / RATE
times = np.arange(start, end, STEP)
screens = np.stack([recording.at(t * RATE) for t in times])


def error(screen, lo, hi):
    return ((frames[lo:hi] - screen) ** 2).mean(axis=(1, 2))


# Where the video is at the start: the best match anywhere for a screen a
# few seconds in that is not black.
anchor = next(i for i in range(len(times)) if times[i] > start + 6 and screens[i].std() > 20)
offset = int(error(screens[anchor], 0, len(frames)).argmin()) / FPS - times[anchor]
first = offset
points = []
quiet = 0.0
for i in range(2, len(times)):
    screen = screens[i]
    quiet += STEP
    if np.abs(screen - screens[i - 2]).mean() < 0.15 or screen.std() < 6:
        continue
    # The video only falls further behind; the longer since the last match,
    # the further it may have.
    center = (times[i] + offset) * FPS
    lo = int(max(0, center - 1.5 * FPS))
    hi = int(min(len(frames), center + (4 + min(quiet, 8)) * FPS))
    if hi <= lo:
        break
    err = error(screen, lo, hi)
    k = int(err.argmin())
    side = min(err[max(0, k - FPS)], err[min(len(err) - 1, k + FPS)])
    if err[k] < 300 and side > err[k] * 1.15 + 1.5:
        offset = (lo + k) / FPS - times[i]
        points.append((times[i], offset - first))
        quiet = 0.0

# Rising delays: a running maximum of a median of five.
delays = np.array([p[1] for p in points])
median = np.array([np.median(delays[max(0, i - 2):i + 3]) for i in range(len(delays))])
rising = np.maximum.accumulate(np.maximum(median, 0))
print(f"{name}: the video is {first:.1f} s ahead at {start:.1f} s; {len(points)} matches;"
      f" delay {rising[len(rising) // 2]:.1f} s halfway, {rising[-1]:.1f} s at the end ({points[-1][0]:.0f} s of {end:.0f})")
for (t, _), delay in list(zip(points, rising))[:: max(1, len(points) // 20)]:
    print(f"  {t:6.1f} s into the recording: {delay:5.2f} s behind")
