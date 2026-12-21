"""How long the opening's title waits when no key is pressed. Runs KOEI's
sound driver and OPEN.EXE in the emulator, as sound.py does, but past the
point where trace.py and sound.py stop (0x7F82, the title up for 240
ticks), to the end of the title's wait loop (0x7FAA): with no key the loop
runs until the music, which 0x7F82 stops repeating, has ended (0x7F8B–0x7FA8,
0x4AF2). Prints the timer interrupts from the music's start to its end.

Needs what trace.py needs; it takes a few seconds:
    .venv/bin/python scripts/intro/title-wait.py"""
from unicorn import UC_HOOK_CODE

import emulator as emu

marks = {}


def mark(name, stop=False):
    def hook(uc, address, size, user):
        marks.setdefault(name, emu.interrupts)
        if stop:
            uc.emu_stop()
    return hook


for name, address, stop in (("music", 0x5619, False), ("title", 0x7F82, False), ("end", 0x7FAA, True)):
    emu.mu.hook_add(UC_HOOK_CODE, mark(name, stop), None,
                    emu.CODE + address - 0x200, emu.CODE + address - 0x200)
emu.load_driver()
emu.run()
rate = 1193182 / emu.pit["divisor"]
length = marks["end"] - marks["music"]
print("the music starts at interrupt", marks["music"], "and ends", length,
      "interrupts later, %.2f seconds at %.3f a second;" % (length / rate, rate),
      "the title's wait loop begins %.2f seconds before that" % ((marks["end"] - marks["title"]) / rate))
