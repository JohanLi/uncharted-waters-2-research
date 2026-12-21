"""The opening's music as the game plays it. Runs KOEI's sound driver
(FMDRV.COM) and then OPEN.EXE in the emulator, as KOEI.COM does, and
records every write to the FM chip with the timer interrupt it follows. The
driver sets the timer to 1193182 / 4096 = 291.3 interrupts a second and
plays the music from them. The run stops when the title screen is up; the
timer then keeps going on its own until the music has covered the
player's timeline. Writes output/opl.bin (records of interrupt, uint32;
register; value) and output/opl.json; render-music.sh turns them into
audio.

Needs what trace.py needs; it takes a few seconds:
    .venv/bin/python scripts/intro/sound.py"""
import json
import os
import struct

from unicorn import UC_HOOK_CODE

import emulator as emu

HERE = os.path.dirname(os.path.abspath(__file__))
OUTPUT = os.path.join(HERE, "output")
# The music starts with the "Uncharted Waters" scene (0x5619, 0x49CE). The
# title stops it repeating (0x7F82) and, with no key, waits for it to end,
# 226.5 seconds after it started (title-wait.py); a little more is kept.
SCENE = 0x5619
SECONDS_AFTER_START = 228

start = {}


def on_scene(uc, address, size, user):
    start.setdefault("interrupt", emu.interrupts)


def on_title(uc, address, size, user):
    uc.emu_stop()


emu.mu.hook_add(UC_HOOK_CODE, on_scene, None, emu.CODE + SCENE - 0x200, emu.CODE + SCENE - 0x200)
emu.mu.hook_add(UC_HOOK_CODE, on_title, None, emu.CODE + 0x7F82 - 0x200, emu.CODE + 0x7F82 - 0x200)
emu.load_driver()
emu.run()
rate = 1193182 / emu.pit["divisor"]
end = start["interrupt"] + round(SECONDS_AFTER_START * rate)
while emu.interrupts < end:
    emu.interrupt_once()

with open(os.path.join(OUTPUT, "opl.bin"), "wb") as f:
    for interrupt, register, value in emu.opl_log:
        f.write(struct.pack("<IBB", interrupt, register, value))
json.dump({"divisor": emu.pit["divisor"], "start": start["interrupt"], "end": end},
          open(os.path.join(OUTPUT, "opl.json"), "w"))
print(len(emu.opl_log), "writes; the music starts at interrupt", start["interrupt"],
      "and runs to", end, "at %.3f a second" % rate)
