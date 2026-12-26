"""Runs one ending in the emulator (emulator.py) from start to exit and
records what a player needs to show it again: the screen whenever it changed
(the changed rectangle, as palette indices), the palette, each key prompt,
and every call to the sound driver, each at its timer interrupt. Also the
sound chip's register writes, for rendering the music.

END.EXE waits for a key in two routines. 0xFB2 blinks a caret, 24 timer
units on and 24 off, until a key or the mouse button (0xFFF-0x1059): the run
lets the caret blink once and then presses Enter, and marks the blink in the
recording so that a player can repeat it until its own key. 0xF7D waits on a
still screen, which the run marks and answers at once.

Writes output/<name>/trace.json, frames.bin and opl.bin, and a PNG of the
screen every few seconds under output/<name>/shots for looking through.

Needs Python 3 with unicorn, numpy and pillow (see ../intro/trace.py):
    ENDING=0 NAME="Joao Franco" .venv/bin/python scripts/ending/trace.py joao
"""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image

import emulator as emu
from unicorn import UC_HOOK_CODE
from unicorn.x86_const import *

mu = emu.mu
HERE = os.path.dirname(os.path.abspath(__file__))
name = sys.argv[1]
OUTPUT = os.path.join(HERE, "output", os.environ.get("EDITION", ""), name)
SHOTS = os.path.join(OUTPUT, "shots")
os.makedirs(SHOTS, exist_ok=True)
SHOT_EVERY = int(os.environ.get("SHOT_EVERY", "600"))
LIMIT = int(os.environ.get("LIMIT", "0"))

emu.attach_vga()
emu.load_driver()

events = []
frames = bytearray()

# ---------------------------------------------------------------- keyboard
keys = []
emu.keyboard["peek"] = lambda: keys[0] if keys else None
emu.keyboard["read"] = lambda: keys.pop(0) if keys else 0x1C0D
ENTER = 0x1C0D

prompt = {"count": 0, "blinks": 0}


def at(offset, handler):
    a = emu.CODE + offset - 0x200
    mu.hook_add(UC_HOOK_CODE, handler, None, a, a)


def on_prompt(uc, addr, size, user):
    prompt["count"] += 1
    prompt["blinks"] = 0


def on_blink(uc, addr, size, user):
    """The top of the blink loop: the caret is off and about to be drawn."""
    if prompt["blinks"] == 0:
        mark({"t": emu.now, "prompt": prompt["count"]})
    elif prompt["blinks"] == 1:
        mark({"t": emu.now, "key": prompt["count"]})
        keys.append(ENTER)
    prompt["blinks"] += 1


def on_prompt_done(uc, addr, size, user):
    mark({"t": emu.now, "prompted": prompt["count"]})


pause = {"armed": False}


def on_pause(uc, addr, size, user):
    pause["armed"] = True


def on_pause_poll(uc, addr, size, user):
    """0xF7D waits for a key or the mouse button on a still screen, without
    the timer (0xF87-0xF8D): the screen after "The End"."""
    if pause["armed"] and not keys:
        pause["armed"] = False
        mark({"t": emu.now, "pause": True})
        keys.append(ENTER)


# The same places in the English END.EXE and in the Chinese one (EDITION=zh).
PLACES = ([0x10FF, 0x1109, 0x1134, 0x1181, 0x1205] if os.environ.get("EDITION") == "zh"
          else [0xF7D, 0xF87, 0xFB2, 0xFFF, 0x1083])
for place, handler in zip(PLACES, [on_pause, on_pause_poll, on_prompt, on_blink, on_prompt_done]):
    at(place, handler)

# ---------------------------------------------------------------- sound
orig66 = emu.int66


def int66(uc):
    ax = uc.reg_read(UC_X86_REG_AX)
    if ax not in (0xF100, 0xF101) and ax >> 8 != 3 and not emu.driver["pending"]:
        event = {"t": emu.now, "sound": ax, "bx": uc.reg_read(UC_X86_REG_BX),
                 "cx": uc.reg_read(UC_X86_REG_CX), "dx": uc.reg_read(UC_X86_REG_DX),
                 "ds": uc.reg_read(UC_X86_REG_DS)}
        mark(event)
        emu.L(f"t={emu.now} int66 {event}")
    orig66(uc)


emu.int66 = int66

# ---------------------------------------------------------------- screen
previous = {"image": np.zeros((480, 640), np.uint8), "palette": None, "shot": -SHOT_EVERY}


def screen():
    """The 640x480 screen as indices into the 16 colors the attribute
    controller selects, and those colors' 6-bit components."""
    start = (emu.crtc[0x0C] << 8) | emu.crtc[0x0D]
    index = (start + np.arange(80 * 480)) & 0xFFFF
    image = np.zeros((480, 640), np.uint8)
    for plane in range(4):
        image |= np.unpackbits(emu.planes[plane, index]).reshape(480, 640) << plane
    palette = emu.dac[np.array(emu.attr)].flatten().tolist()
    return image, palette


def shot(image, palette):
    rgb = np.array(palette, np.uint8).reshape(16, 3)
    rgb = (rgb << 2) | (rgb >> 4)
    Image.fromarray(rgb[image]).save(os.path.join(SHOTS, f"{emu.now:07d}.png"))


state = {"start": None}


def capture():
    """Records the screen if it changed since it was last recorded."""
    start = (emu.crtc[0x0C] << 8) | emu.crtc[0x0D]
    if not (emu.vram_dirty or emu.pal_dirty or start != state["start"]):
        return
    emu.vram_dirty = False
    emu.pal_dirty = False
    state["start"] = start
    image, palette = screen()
    event = {"t": emu.now}
    if palette != previous["palette"]:
        event["pal"] = palette
        previous["palette"] = palette
    changed = image != previous["image"]
    if changed.any():
        rows = np.flatnonzero(changed.any(axis=1))
        columns = np.flatnonzero(changed.any(axis=0))
        y0, y1 = int(rows[0]), int(rows[-1]) + 1
        x0, x1 = int(columns[0]) & ~7, (int(columns[-1]) | 7) + 1
        part = image[y0:y1, x0:x1]
        packed = (part[:, 0::2] << 4) | part[:, 1::2]
        event["rect"] = [x0, y0, x1 - x0, y1 - y0]
        event["blob"] = len(frames)
        frames.extend(packed.tobytes())
        previous["image"] = image
    if len(event) > 1:
        events.append(event)
    if emu.now - previous["shot"] >= SHOT_EVERY and len(event) > 1:
        previous["shot"] = emu.now
        shot(image, previous["palette"])


def mark(event):
    """A mark in the recording, after whatever was drawn before it."""
    capture()
    events.append(event)


def tick():
    capture()
    if LIMIT and emu.now >= LIMIT:
        mu.emu_stop()


emu.tick_handlers.append(tick)
try:
    emu.run()
finally:
    mark({"t": emu.now, "end": True})
    image, palette = screen()
    shot(image, palette)
    json.dump({"ending": emu.ENDING, "nation": emu.NATION, "name": emu.NAME,
               "events": events}, open(os.path.join(OUTPUT, "trace.json"), "w"))
    open(os.path.join(OUTPUT, "frames.bin"), "wb").write(frames)
    with open(os.path.join(OUTPUT, "opl.bin"), "wb") as f:
        for interrupts, register, value in emu.opl_log:
            f.write(struct.pack("<IBB", interrupts, register, value))
    print(f"{name}: {emu.now} interrupts, {len(events)} events, {len(frames)} bytes of frames,"
          f" {prompt['count']} prompts, {len(emu.opl_log)} sound chip writes")
