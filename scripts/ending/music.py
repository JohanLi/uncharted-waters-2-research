"""The endings' two pieces of music as the game plays them. END.EXE carries
its own music (its segment 0x7FC, file offset 0x81C0: two tracks of four
channels each) and plays it through KOEI's sound driver: track 0 from the
start of every ending, repeating (driver function 1 with AL 1, then function
4 with AL 1; END.EXE 0x35CA, 0x366E), and track 1 once from the end of the
first scene (AL 2, then function 4 with AL 0).

Runs END.EXE in the emulator (emulator.py) until it starts a track, stops
the game there, and lets the driver's timer run on, recording every write to
the FM chip. Track 0 is recorded for three minutes and track 1 to its end,
four minutes.
Then plays the writes through Nuked-OPL3 with the opening's renderer
(../intro/render-music.c; run ../intro/render-music.sh once to build it)
and encodes ../../endings/music/ending-0.ogg and ending-1.ogg with ffmpeg.

    .venv/bin/python scripts/ending/music.py 0
    .venv/bin/python scripts/ending/music.py 1
"""
import os
import struct
import subprocess
import sys

from unicorn import UC_HOOK_CODE
from unicorn.x86_const import *

os.environ["ENDING"] = "1"  # Catalina's: one prompt before track 1 starts
os.environ["NAME"] = "Catalina Erantzo"
import emulator as emu  # noqa: E402

mu = emu.mu
HERE = os.path.dirname(os.path.abspath(__file__))
OUTPUT = os.path.join(HERE, "output", "music")
OUT = os.path.join(HERE, "..", "..", "endings", "music")
os.makedirs(OUTPUT, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
track = int(sys.argv[1])
SECONDS = [180, 300][track]

# Answer every prompt at once.
keys = []
emu.keyboard["peek"] = lambda: keys[0] if keys else None
emu.keyboard["read"] = lambda: keys.pop(0) if keys else 0x1C0D
a = emu.CODE + 0xFFF - 0x200
mu.hook_add(UC_HOOK_CODE, lambda uc, addr, size, user: keys.append(0x1C0D), None, a, a)

started = {}
orig66 = emu.int66


def int66(uc):
    ax = uc.reg_read(UC_X86_REG_AX)
    if not emu.driver["pending"]:
        if ax >> 8 == 1 and (ax & 0xFF) - 1 == track:
            started["play"] = emu.interrupts
        elif ax >> 8 == 4 and "play" in started and "at" not in started:
            started["at"] = emu.interrupts
    orig66(uc)


def stop_after_start():
    if "at" in started and emu.interrupts > started["at"]:
        mu.emu_stop()


emu.int66 = int66
emu.tick_handlers.append(stop_after_start)
emu.load_driver()
emu.run()
rate = 1193182 / emu.pit["divisor"]
start = started["play"]
end = start + round(SECONDS * rate)
while emu.interrupts < end:
    emu.interrupt_once()

log = [(t, register, value) for t, register, value in emu.opl_log]
notes = [(t - start, register, value) for t, register, value in log
         if t >= start and (0xA0 <= register <= 0xA8 or 0xB0 <= register <= 0xB8)]
last = max(t for t, register, value in notes if 0xB0 <= register <= 0xB8 and value & 0x20)
print(f"track {track}: starts at interrupt {start}; {len(notes)} note writes;"
      f" the last key-on {last / rate:.1f} s in")

if track == 0:
    # The four channels repeat on their own, after spans of different
    # lengths (about 30 seconds), so the whole never comes round exactly:
    # the recording is three minutes of it, longer than a first scene lasts.
    length = round(SECONDS * rate)
else:
    length = last + round(3 * rate)

path = os.path.join(OUTPUT, f"opl-{track}.bin")
with open(path, "wb") as f:
    for t, register, value in log:
        f.write(struct.pack("<IBB", t, register, value))
render = os.path.join(HERE, "..", "intro", "output", "render-music")
wav = os.path.join(OUTPUT, f"ending-{track}.wav")
subprocess.run([render, path, str(start), str(start + length), str(emu.pit["divisor"]), wav], check=True)
ogg = os.path.join(OUT, f"ending-{track}.ogg")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav,
                "-af", "pan=mono|c0=0.5*c0+0.5*c1,volume=12dB",
                "-c:a", "libopus", "-b:a", "64k", "-f", "ogg", ogg], check=True)
print(f"  wrote {ogg}: {length / rate:.2f} s")
