"""Runs the opening in the emulator (emulator.py) from start-up to the title
screen and records, each at its tick: every call to a routine that uses
video memory, with the words pushed for it; every picture 0x48C7 decodes,
with its bytes; the palette; and the start of each scene. Also a hash of
the screen at every tick, for checking the player's replay and matching the
capture (timing.py). Writes output/trace.json and output/decodes.bin; then
`pnpm build-intro`.

Needs Python 3 with unicorn and numpy, for example in a virtual environment:
    python3 -m venv .venv && .venv/bin/pip install unicorn numpy
    .venv/bin/python scripts/intro/trace.py
It takes about half an hour."""
import collections
import sys
import hashlib
import json
import os
import struct

import emulator as emu
from unicorn import UC_HOOK_CODE, UC_HOOK_MEM_WRITE
from unicorn.x86_const import *

mu = emu.mu
emu.attach_vga()


def record_size(part, record):
    """Bytes 0x48C7 decodes a record to: four planes a byte column."""
    data = open(os.path.join(emu.RAW, "OPGRAPH", f"OPGRAPH.{part:03d}"), "rb").read()
    offset = struct.unpack_from(">I", data, 4 * record)[0]
    width, height = struct.unpack_from("<HH", data, offset)
    return width // 8 * 4 * height

HERE = os.path.dirname(os.path.abspath(__file__))
OUTPUT = os.path.join(HERE, "output")

ROUTINES = [0x5CE, 0xA08, 0xA5C, 0x2A0B, 0x2ABB, 0x2B1C, 0x2BC6, 0x2C26,
            0x2C77, 0x2CB4, 0x2D26, 0x2DDD, 0x293D, 0x2ED6]
events = []
decodes = bytearray()
writers = collections.Counter()
hashes = []
buffers = {}      # segment -> part
pending = {}


REGS = {"ax": UC_X86_REG_AX, "bx": UC_X86_REG_BX, "cx": UC_X86_REG_CX, "dx": UC_X86_REG_DX,
        "si": UC_X86_REG_SI, "di": UC_X86_REG_DI, "ds": UC_X86_REG_DS, "es": UC_X86_REG_ES}


def regs():
    return {k: mu.reg_read(v) for k, v in REGS.items()}


def stack(n):
    ss = mu.reg_read(UC_X86_REG_SS)
    sp = mu.reg_read(UC_X86_REG_SP)
    return list(struct.unpack(f"<{n}H", mu.mem_read(ss * 16 + sp, 2 * n)))


def on_routine(off):
    def h(uc, addr, size, user):
        events.append({"t": emu.now, "call": off, "regs": regs(), "stack": stack(12)[2:]})
    return h


for off in ROUTINES:
    a = emu.CODE + off - 0x200
    mu.hook_add(UC_HOOK_CODE, on_routine(off), None, a, a)


SCENES = [0x5402, 0x5619, 0x584A, 0x5A90, 0x5F32, 0x6409, 0x68B3, 0x6C90,
          0x70F8, 0x7567, 0x7980, 0x7BC2, 0x7DEF]


def on_scene(index):
    def h(uc, addr, size, user):
        events.append({"t": emu.now, "scene": index})
    return h


for i, off in enumerate(SCENES):
    a = emu.CODE + off - 0x200
    mu.hook_add(UC_HOOK_CODE, on_scene(i), None, a, a)


def on_title_shown(uc, addr, size, user):
    events.append({"t": emu.now, "end": True})
    uc.emu_stop()


mu.hook_add(UC_HOOK_CODE, on_title_shown, None, emu.CODE + 0x7F82 - 0x200, emu.CODE + 0x7F82 - 0x200)


def on_load(uc, addr, size, user):
    st = stack(6)
    part = st[3]
    seg = mu.reg_read(UC_X86_REG_DX)
    buffers[seg] = part
    events.append({"t": emu.now, "load": part, "seg": seg})


mu.hook_add(UC_HOOK_CODE, on_load, None, emu.CODE + 0x872B - 0x200, emu.CODE + 0x872B - 0x200)

last_lookup = {}


def on_lookup(uc, addr, size, user):
    last_lookup["rec"] = mu.reg_read(UC_X86_REG_AX)
    last_lookup["seg"] = mu.reg_read(UC_X86_REG_DX)


mu.hook_add(UC_HOOK_CODE, on_lookup, None, emu.CODE + 0x5108 - 0x200, emu.CODE + 0x5108 - 0x200)

snap = {}


def on_decode(uc, addr, size, user):
    snap["regs"] = regs()
    snap["stack"] = stack(6)


def on_decoded(uc, addr, size, user):
    part = buffers.get(last_lookup.get("seg"), None)
    rec = last_lookup.get("rec")
    dest = snap["regs"]["dx"] * 16
    size = record_size(part, rec)
    events.append({"t": emu.now, "decode": [part, rec], "dest": dest, "size": size,
                   "blob": len(decodes)})
    decodes.extend(bytes(mu.mem_read(dest, size)))


mu.hook_add(UC_HOOK_CODE, on_decode, None, emu.CODE + 0x48C7 - 0x200, emu.CODE + 0x48C7 - 0x200)
mu.hook_add(UC_HOOK_CODE, on_decoded, None, emu.CODE + 0x48EC - 0x200, emu.CODE + 0x48EC - 0x200)


def on_write(uc, access, address, size, value, user):
    writers[uc.reg_read(UC_X86_REG_IP) + 0x200] += 1


mu.hook_add(UC_HOOK_MEM_WRITE, on_write, None, 0xA0000, 0xAFFFF)

last_pal = [None]
last_start = [None]
music = []
orig66 = emu.int66


def tick():
    pal = emu.dac[:16].flatten().tolist()
    attr = list(emu.attr)
    if pal != last_pal[0]:
        events.append({"t": emu.now, "pal": pal})
        last_pal[0] = pal
    start = (emu.crtc[0x0C] << 8) | emu.crtc[0x0D]
    if start != last_start[0]:
        events.append({"t": emu.now, "start": start})
        last_start[0] = start
    d = emu.display()[40:440]
    hashes.append(hashlib.md5((d >> 2).tobytes()).hexdigest()[:12])


emu.tick_handlers.append(tick)
emu.run()
json.dump({"events": events, "attr": list(emu.attr), "hashes": hashes,
           "writers": {hex(k): v for k, v in sorted(writers.items())}},
          open(os.path.join(OUTPUT, "trace.json"), "w"))
open(os.path.join(OUTPUT, "decodes.bin"), "wb").write(decodes)
print("Traced", emu.now, "ticks,", len(events), "events,", len(decodes), "bytes of pictures")
