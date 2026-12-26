"""Packs the endings that trace.py recorded into the files a player reads,
in ../../endings: one gzip file an ending part, and endings.json, which says
how the parts follow one another.

A part is a list of events, each a number of timer interrupts after the one
before it: a changed rectangle of the 640 x 400 screen (as the difference
from what was there, which compresses far better than the pixels), a
palette, a mark of a key prompt, or a call to the sound driver.

The emulator gives the program's work no time, and a real machine does. The
parts carry the two pauses that a capture of the game shows (START_PAUSE,
SLIDE_PAUSE below).

The six story endings are a part each. A Duke ending shares almost all of
its screens with others: after the ruler's scene the screen is cleared, the
protagonist's picture slides in, and from there on it is that protagonist's
story ending, from its closing pages to "The End". So a Duke ending is three
parts: the ruler's scene (one for each protagonist and nation), the slide
(one for each protagonist), and the tail of the story ending. The packer
finds where they meet and checks that the screens are the same there.

    .venv/bin/python scripts/ending/pack.py
"""
import gzip
import hashlib
import json
import os
import struct

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
# EDITION=zh packs the Chinese endings, into endings/zh.
EDITION = os.environ.get("EDITION", "")
TRACES = os.path.join(HERE, "output", EDITION)
OUT = os.path.join(HERE, "..", "..", "endings", EDITION)
STORIES = ["joao", "catalina", "otto", "ernst", "pietro", "ali"]
TOP = 40  # the 400 lines sit in the middle of the 480 (END.EXE 0x3E24)

FRAME, PALETTE, PROMPT, KEY, PROMPTED, PAUSE, END, SOUND = range(8)


class Trace:
    """A recording as a list of events with the screen's contents decoded."""

    def __init__(self, name):
        directory = os.path.join(TRACES, name)
        data = json.load(open(os.path.join(directory, "trace.json")))
        blob = open(os.path.join(directory, "frames.bin"), "rb").read()
        self.name = name
        self.events = []  # (t, kind, payload, key)
        for e in data["events"]:
            t = e["t"]
            if "pal" in e:
                palette = bytes(e["pal"])
                self.events.append((t, PALETTE, palette, ("pal", palette)))
            if "rect" in e:
                x, y, w, h = e["rect"]
                packed = np.frombuffer(blob, np.uint8, w * h // 2, e["blob"]).reshape(h, w // 2)
                pixels = np.empty((h, w), np.uint8)
                pixels[:, 0::2] = packed >> 4
                pixels[:, 1::2] = packed & 15
                # Keep the 400 visible lines.
                top, bottom = max(y, TOP), min(y + h, TOP + 400)
                if bottom > top:
                    pixels = pixels[top - y:bottom - y]
                    digest = hashlib.md5(pixels.tobytes()).digest()
                    self.events.append((t, FRAME, (x, top - TOP, pixels), ("frame", x, top - TOP, digest)))
            for mark, kind in (("prompt", PROMPT), ("key", KEY), ("prompted", PROMPTED),
                               ("pause", PAUSE), ("end", END)):
                if mark in e:
                    self.events.append((t, kind, None, (mark,)))
            if "sound" in e and e["sound"] >> 8 in (1, 2, 4):
                # Play (AH 1), fade out (2) and repeat (4); AH 0 is the
                # check for the driver at start-up (END.EXE 0xF49).
                self.events.append((t, SOUND, e["sound"], ("sound", e["sound"])))

    def screens(self):
        """After each event, the screen and palette: (image, palette) pairs,
        the image shared until it next changes."""
        image = np.zeros((400, 640), np.uint8)
        palette = bytes(48)
        out = []
        for t, kind, payload, key in self.events:
            if kind == FRAME:
                x, y, pixels = payload
                image = image.copy()
                image[y:y + pixels.shape[0], x:x + pixels.shape[1]] = pixels
            elif kind == PALETTE:
                palette = payload
            out.append((image, palette))
        return out


def varint(value):
    out = bytearray()
    while True:
        byte = value & 0x7F
        value >>= 7
        if value:
            out.append(byte | 0x80)
        else:
            out.append(byte)
            return bytes(out)


# What a lossless capture of João's Duke ending under DOSBox-X shows beyond
# the program's own waits (the recordings agree with it to 0.2 seconds over
# its two minutes otherwise): the first screen comes 0.70 seconds after track
# 0 starts, and the protagonist's picture starts to slide in 1.21 seconds
# after track 1 starts. Both are the program at work, decoding pictures.
START_PAUSE = 204
SLIDE_PAUSE = 352


def delays(trace, slide=False):
    """How much later than in the recording an event comes, for the pauses
    above: a function from a recording time to the delay by then, both in
    interrupts. `slide` is for the part of a Duke ending in which the
    picture slides in."""
    sounds = {e[2]: e[0] for e in trace.events if e[1] == SOUND}

    def delay(t):
        pause = START_PAUSE if t > sounds[0x101] else 0
        if slide and t > sounds[0x102]:
            pause += SLIDE_PAUSE
        return pause

    return delay


def encode(trace, first, last, screen, start_time, delay=lambda t: 0):
    """Events first..last-1 as bytes, starting from `screen`; the time of the
    event before the first is start_time."""
    out = bytearray()
    count = 0
    image = screen.copy()
    previous = start_time + delay(start_time)
    for t, kind, payload, key in trace.events[first:last]:
        t += delay(t)
        out += varint(t - previous)
        previous = t
        out.append(kind)
        count += 1
        if kind == FRAME:
            x, y, pixels = payload
            h, w = pixels.shape
            delta = pixels ^ image[y:y + h, x:x + w]
            image[y:y + h, x:x + w] = pixels
            out += struct.pack("<BHBH", x // 8, y, w // 8, h)
            out += ((delta[:, 0::2] << 4) | delta[:, 1::2]).tobytes()
        elif kind == PALETTE:
            out += payload
        elif kind == SOUND:
            out += struct.pack("<H", payload)
    return b"UWE1" + struct.pack("<I", count) + bytes(out)


def write(name, data):
    path = os.path.join(OUT, name + ".bin.gz")
    with open(path, "wb") as f:
        # mtime 0: the same bytes every run.
        with gzip.GzipFile(fileobj=f, mode="wb", compresslevel=9, mtime=0) as z:
            z.write(data)
    return os.path.getsize(path)


def check_prompts(trace, screens):
    """The screen when the key comes is the one the caret's blink began on,
    so a player can repeat the blink."""
    start = None
    for i, (t, kind, payload, key) in enumerate(trace.events):
        if kind == PROMPT:
            start = i
        elif kind == KEY:
            assert np.array_equal(screens[i][0], screens[start][0]), (trace.name, t)
            assert screens[i][1] == screens[start][1], (trace.name, t)


def checks(trace, screens):
    """MD5s of the screen (its pixels, then its palette) at the wait after
    "The End" and at the end of a whole recording, for testing a player."""
    pause = next(i for i, e in enumerate(trace.events) if e[1] == PAUSE)
    digest = lambda i: hashlib.md5(screens[i][0].tobytes() + screens[i][1]).hexdigest()
    return {"pause": digest(pause), "end": digest(len(trace.events) - 1)}


def main():
    os.makedirs(OUT, exist_ok=True)
    blank = np.zeros((400, 640), np.uint8)
    manifest = {"rate": 1193182 / 4096, "parts": {}, "checks": {}}
    total = 0
    stories = []
    for p, name in enumerate(STORIES):
        trace = Trace(name)
        screens = trace.screens()
        check_prompts(trace, screens)
        delay = delays(trace)
        size = write(f"story-{p}", encode(trace, 0, len(trace.events), blank, 0, delay))
        total += size
        manifest["parts"][f"story-{p}"] = {"events": len(trace.events)}
        manifest["checks"][f"story-{p}"] = checks(trace, screens)
        stories.append((trace, screens))
        print(f"story-{p} ({name}): {len(trace.events)} events, {trace.events[-1][0]} interrupts"
              f" and {delay(trace.events[-1][0])} of delay, {size} bytes")

    for p in range(6):
        story, story_screens = stories[p]
        base = Trace(f"duke-{p}-0")
        base_screens = base.screens()
        check_prompts(base, base_screens)
        manifest["checks"][f"duke-{p}-0"] = checks(base, base_screens)
        # Where the Duke ending becomes the story ending: the longest run of
        # events, counted back from the end, that the two share.
        j, k = len(base.events) - 1, len(story.events) - 1
        while (base.events[j][3] == story.events[k][3]
               and base.events[-1][0] - base.events[j][0] == story.events[-1][0] - story.events[k][0]):
            j -= 1
            k -= 1
        j, k = j + 1, k + 1
        assert len(base.events) - j > 1000, (p, j)
        assert np.array_equal(base_screens[j - 1][0], story_screens[k - 1][0]), p
        assert base_screens[j - 1][1] == story_screens[k - 1][1], p

        def clear(trace):
            """The event that clears the whole screen after the ruler's scene."""
            last_prompt = max(i for i, e in enumerate(trace.events) if e[1] == PROMPTED)
            for i in range(last_prompt, len(trace.events)):
                e = trace.events[i]
                if e[1] == FRAME and e[2][2].shape == (399, 640):
                    return i
            raise ValueError(trace.name)

        c = clear(base)
        size = write(f"duke-{p}", encode(base, c + 1, j, base_screens[c][0], base.events[c][0],
                                         delays(base, slide=True)))
        total += size
        manifest["parts"][f"duke-{p}"] = {
            "events": j - c - 1,
            "next": {"part": f"story-{p}", "event": k,
                     "after": base.events[j][0] - base.events[j - 1][0]},
        }
        print(f"duke-{p}: events {c + 1}..{j} of the Duke ending, then story-{p} from event {k}"
              f" (interrupt {story.events[k][0]}), {size} bytes")
        for n in range(6):
            trace = base if n == 0 else Trace(f"duke-{p}-{n}")
            screens = base_screens if n == 0 else trace.screens()
            check_prompts(trace, screens)
            cn = clear(trace)
            # After the clear the nations do not differ, as far as the
            # shorter recordings go.
            assert np.array_equal(screens[cn][0], base_screens[c][0]), (p, n)
            assert screens[cn][1] == base_screens[c][1], (p, n)
            shared = min(len(trace.events) - cn, len(base.events) - c) - 1
            assert shared > 5, (p, n, shared)
            for i in range(1, shared):
                a, b = trace.events[cn + i], base.events[c + i]
                assert a[3] == b[3] and a[0] - trace.events[cn][0] == b[0] - base.events[c][0], (p, n, i)
            size = write(f"duke-{p}-{n}", encode(trace, 0, cn + 1, blank, 0, delays(trace)))
            total += size
            manifest["parts"][f"duke-{p}-{n}"] = {
                "events": cn + 1,
                "next": {"part": f"duke-{p}", "event": 0,
                         "after": trace.events[cn + 1][0] - trace.events[cn][0]},
            }
        print(f"duke-{p}-0..5: the ruler's scene, {c + 1} events each in the first")
    json.dump(manifest, open(os.path.join(OUT, "endings.json"), "w"), indent=1)
    print(f"{len(manifest['parts'])} parts, {total} bytes")


main()
