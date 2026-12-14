"""A fast run of an ending without the VGA model: logs file opens, sound
driver calls and key reads with their ticks, to see how END.EXE is built."""
import struct
import sys

import emulator as emu
from unicorn.x86_const import *

mu = emu.mu
events = []
polls = [0]


last = {"t": -1, "n": 0, "sites": {}}


def peek():
    """No key, unless the program polls on without time passing: it is then
    waiting for a key, and gets Enter."""
    polls[0] += 1
    if emu.now != last["t"]:
        last["t"] = emu.now
        last["n"] = 0
    last["n"] += 1
    if last["n"] > 2000:
        ss = mu.reg_read(UC_X86_REG_SS)
        sp = mu.reg_read(UC_X86_REG_SP)
        stack = struct.unpack("<10H", mu.mem_read(ss * 16 + sp, 20))
        emu.L(f"t={emu.now} key wait by polling, stack {[hex(s + 0x200) for s in stack]}")
        last["n"] = 0
        return 0x1C0D
    return None


def read():
    ip = mu.reg_read(UC_X86_REG_IP)
    ss = mu.reg_read(UC_X86_REG_SS)
    sp = mu.reg_read(UC_X86_REG_SP)
    stack = struct.unpack("<8H", mu.mem_read(ss * 16 + sp, 16))
    emu.L(f"t={emu.now} blocking key read, stack {[hex(s + 0x200) for s in stack]}")
    return 0x1C0D


emu.keyboard["peek"] = peek
emu.keyboard["read"] = read
if "--driver" in sys.argv:
    emu.load_driver()
emu.run()
emu.L(f"ended at t={emu.now}, {polls[0]} key polls, {len(emu.opl_log)} OPL writes")
