"""END.EXE in a CPU emulator (unicorn), with as much of a PC as the endings
need: DOS's memory and file calls (files come from raw/), a VGA card in its
16-color planar mode, the sound driver's INT 66h timer, the keyboard, and
MAIN.EXE's INT 65h, through which END.EXE asks which ending to play. The
timer's ticks pass only while the game waits on it (its polls of F100h), so
the work between waits takes no time. Addresses in comments are END.EXE file
offsets; the image starts at 0x200. Adapted from scripts/intro/emulator.py,
which runs OPEN.EXE the same way. Used by trace.py.

The ending comes from the environment: ENDING (0-5, the protagonist, for a
story ending; 0x100 + the protagonist for the Duke ending), NATION (0-5,
used by the Duke ending) and NAME ("First Last")."""
import os
import struct
import sys

import numpy as np
from unicorn import *
from unicorn.x86_const import *

# The game's files: raw/, or the directory in GAME_FILES (the Chinese version's).
RAW = os.environ.get("GAME_FILES") or os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "../../raw")
LOAD = 0x1000
PSP = LOAD - 0x10
ENV = 0x0F00
CODE = LOAD * 16

exe = open(f"{RAW}/END.EXE", "rb").read()
(_, lastpage, pages, nreloc, hdrpara, minalloc, maxalloc, ss, sp, _, ip, cs,
 relocoff, _) = struct.unpack("<2s13H", exe[:28])
image = exe[hdrpara * 16:]

mu = Uc(UC_ARCH_X86, UC_MODE_16)
mu.mem_map(0, 0x110000)
mu.mem_write(LOAD * 16, image)
for i in range(nreloc):
    off, seg = struct.unpack_from("<HH", exe, relocoff + 4 * i)
    a = (LOAD + seg) * 16 + off
    v = struct.unpack("<H", mu.mem_read(a, 2))[0]
    mu.mem_write(a, struct.pack("<H", (v + LOAD) & 0xFFFF))

# PSP and environment
psp = bytearray(256)
psp[0:2] = b"\xcd\x20"
struct.pack_into("<H", psp, 2, 0x9FFF)
struct.pack_into("<H", psp, 0x2C, ENV)
psp[0x80] = 0
psp[0x81] = 0x0D
mu.mem_write(PSP * 16, bytes(psp))
mu.mem_write(ENV * 16, b"COMSPEC=C:\\COMMAND.COM\x00\x00\x01\x00C:\\END.EXE\x00")

# Interrupt vectors: point every vector at an IRET in a fake BIOS segment.
mu.mem_write(0xF0000, b"\xcf" * 256)
for n in range(256):
    mu.mem_write(n * 4, struct.pack("<HH", n, 0xF000))
# BIOS data: keyboard buffer empty, etc.

mu.reg_write(UC_X86_REG_CS, LOAD + cs)
mu.reg_write(UC_X86_REG_IP, ip)
mu.reg_write(UC_X86_REG_SS, LOAD + ss)
mu.reg_write(UC_X86_REG_SP, sp)
mu.reg_write(UC_X86_REG_DS, PSP)
mu.reg_write(UC_X86_REG_ES, PSP)

log = sys.stderr


def L(*a):
    print(*a, file=log, flush=True)


# ---------------------------------------------------------------- VGA
planes = np.zeros((4, 0x10000), np.uint8)
latch = [0, 0, 0, 0]
seq = [0] * 8
seq[2] = 0xF
seq_i = 0
gc = [0] * 9
gc[8] = 0xFF
gc[7] = 0xF
gc_i = 0
dac = np.zeros((256, 3), np.uint8)
dac_w = 0
dac_c = 0
attr = list(range(16))
crtc = [0] * 32
crtc_i = 0
retrace = 0
vram_dirty = False
pal_dirty = False


def vga_write(off, v):
    global vram_dirty
    mode = gc[5] & 3
    rot = gc[3] & 7
    func = (gc[3] >> 3) & 3
    mask = gc[8]
    mm = seq[2]
    if mode == 1:
        for p in range(4):
            if mm >> p & 1:
                planes[p, off] = latch[p]
        vram_dirty = True
        return
    if rot:
        v = ((v >> rot) | (v << (8 - rot))) & 0xFF
    if mode == 3:
        mask &= v
    for p in range(4):
        if not (mm >> p & 1):
            continue
        if mode == 0:
            val = (0xFF if gc[0] >> p & 1 else 0) if gc[1] >> p & 1 else v
        elif mode == 2:
            val = 0xFF if v >> p & 1 else 0
        else:
            val = 0xFF if gc[0] >> p & 1 else 0
        if func == 1:
            val &= latch[p]
        elif func == 2:
            val |= latch[p]
        elif func == 3:
            val ^= latch[p]
        planes[p, off] = (val & mask) | (latch[p] & ~mask & 0xFF)
    vram_dirty = True


def vga_read(off):
    for p in range(4):
        latch[p] = int(planes[p, off])
    if gc[5] & 8:
        res = 0
        for bit in range(8):
            ok = True
            for p in range(4):
                if gc[7] >> p & 1 and ((latch[p] >> bit) & 1) != (gc[2] >> p & 1):
                    ok = False
            if ok:
                res |= 1 << bit
        return res
    return latch[gc[4] & 3]


def hook_mem_read(uc, access, address, size, value, user):
    for k in range(size):
        a = address + k
        uc.mem_write(a, bytes([vga_read(a - 0xA0000)]))


def hook_mem_write(uc, access, address, size, value, user):
    for k in range(size):
        vga_write(address + k - 0xA0000, (value >> (8 * k)) & 0xFF)


def hook_out(uc, port, size, value, user):
    global seq_i, gc_i, dac_w, dac_c, crtc_i, pal_dirty
    vals = [(port, value & 0xFF)]
    if size == 2:
        vals = [(port, value & 0xFF), (port + 1, value >> 8)]
    for p, v in vals:
        if p == 0x3C4:
            seq_i = v & 7
        elif p == 0x3C5:
            seq[seq_i] = v
        elif p == 0x3CE:
            gc_i = v & 15
        elif p == 0x3CF:
            if gc_i < 9:
                gc[gc_i] = v
        elif p == 0x3C8:
            dac_w, dac_c = v, 0
        elif p == 0x3C9:
            dac[dac_w, dac_c] = v & 63
            dac_c += 1
            if dac_c == 3:
                dac_c = 0
                dac_w = (dac_w + 1) & 255
            pal_dirty = True
        elif p == 0x3D4:
            crtc_i = v & 31
        elif p == 0x3D5:
            crtc[crtc_i] = v
        elif p == 0x3C0 or p == 0x3C2:
            pass
        elif p == 0x388:
            opl_state["index"] = v
        elif p == 0x389:
            opl_write(opl_state["index"], v)
        elif p == 0x43:
            pit["mode"] = v
            pit["low"] = None
        elif p == 0x40:
            if pit["low"] is None:
                pit["low"] = v
            else:
                pit["divisor"] = pit["low"] | (v << 8)
                L(f"PIT divisor {pit['divisor']:#x}")
        elif p == 0x20:
            pass
        else:
            L(f"OUT {p:#x} {v:#x}")


def hook_in(uc, port, size, user):
    global retrace
    if port == 0x3DA:
        retrace ^= 9
        return retrace
    if port == 0x3C9:
        return 0
    if port == 0x388:
        return opl_state["status"]
    L(f"IN {port:#x}")
    return 0


# ---------------------------------------------------------------- sound
# The FM chip (an OPL2 at ports 0x388/0x389): every register write, with the
# number of timer interrupts before it, for the synthesizer. Its status port
# reports a timer's overflow once the timer is started, which is how drivers
# find the chip.
opl_state = {"index": 0, "status": 0}
opl_log = []          # (interrupts so far, register, value)
pit = {"mode": None, "low": None, "divisor": 0}
interrupts = 0


def opl_write(register, value):
    if register == 4:
        if value & 0x80:
            opl_state["status"] = 0
        elif value & 1:
            opl_state["status"] = 0xC0
        elif value & 2:
            opl_state["status"] = 0xA0
    opl_log.append((interrupts, register, value))


# ---------------------------------------------------------------- time
now = 0          # virtual timer units
remaining = 0

# ---------------------------------------------------------------- DOS
files = {}
next_handle = 5
# A simple allocator for 48h, above the program: its image, the memory its
# header asks for past it, and its stack.
heap = LOAD + (len(image) + 15) // 16 + minalloc + 0x10


def setcf(uc, c):
    f = uc.reg_read(UC_X86_REG_EFLAGS)
    uc.reg_write(UC_X86_REG_EFLAGS, (f | 1) if c else (f & ~1))


def rd_str(uc, seg, off):
    s = b""
    a = seg * 16 + off
    while True:
        c = uc.mem_read(a, 1)[0]
        if c == 0:
            return s.decode("latin1")
        s += bytes([c])
        a += 1


stop_reason = None


def int21(uc):
    global next_handle, heap
    ax = uc.reg_read(UC_X86_REG_AX)
    ah = ax >> 8
    bx = uc.reg_read(UC_X86_REG_BX)
    cx = uc.reg_read(UC_X86_REG_CX)
    dx = uc.reg_read(UC_X86_REG_DX)
    ds = uc.reg_read(UC_X86_REG_DS)
    if ah == 0x30:
        uc.reg_write(UC_X86_REG_AX, 0x0005)
        uc.reg_write(UC_X86_REG_BX, 0)
        uc.reg_write(UC_X86_REG_CX, 0)
    elif ah == 0x4A:
        setcf(uc, 0)
    elif ah == 0x48:
        uc.reg_write(UC_X86_REG_AX, heap)
        heap += bx
        setcf(uc, 0)
        L(f"alloc {bx:#x} paras -> {heap - bx:#x}")
    elif ah == 0x49:
        setcf(uc, 0)
    elif ah == 0x35:
        n = ax & 0xFF
        o, s = struct.unpack("<HH", uc.mem_read(n * 4, 4))
        uc.reg_write(UC_X86_REG_ES, s)
        uc.reg_write(UC_X86_REG_BX, o)
    elif ah == 0x25:
        n = ax & 0xFF
        uc.mem_write(n * 4, struct.pack("<HH", dx, ds))
    elif ah == 0x44:
        if (ax & 0xFF) == 0:
            uc.reg_write(UC_X86_REG_DX, 0x80 if bx < 5 else 0)
        setcf(uc, 0)
    elif ah == 0x3D:
        name = rd_str(uc, ds, dx)
        base = name.split(":")[-1].split("\\")[-1].upper()
        path = f"{RAW}/{base}"
        L(f"open {name!r}")
        if os.path.exists(path):
            files[next_handle] = [open(path, "rb").read(), 0]
            uc.reg_write(UC_X86_REG_AX, next_handle)
            next_handle += 1
            setcf(uc, 0)
        else:
            uc.reg_write(UC_X86_REG_AX, 2)
            setcf(uc, 1)
    elif ah == 0x3F:
        if bx in files:
            data, pos = files[bx]
            chunk = data[pos:pos + cx]
            uc.mem_write(ds * 16 + dx, chunk)
            files[bx][1] = pos + len(chunk)
            uc.reg_write(UC_X86_REG_AX, len(chunk))
        else:
            uc.reg_write(UC_X86_REG_AX, 0)
        setcf(uc, 0)
    elif ah == 0x40:
        if bx in (1, 2):
            L("write:", bytes(uc.mem_read(ds * 16 + dx, cx)))
        uc.reg_write(UC_X86_REG_AX, cx)
        setcf(uc, 0)
    elif ah == 0x42:
        data, pos = files[bx]
        o = (cx << 16) | dx
        whence = ax & 0xFF
        pos = o if whence == 0 else pos + o if whence == 1 else len(data) + o
        files[bx][1] = pos
        uc.reg_write(UC_X86_REG_AX, pos & 0xFFFF)
        uc.reg_write(UC_X86_REG_DX, pos >> 16)
        setcf(uc, 0)
    elif ah == 0x3E:
        files.pop(bx, None)
        setcf(uc, 0)
    elif ah == 0x31:
        driver["resident"] = dx
        uc.emu_stop()
    elif ah == 0x4C:
        L("exit", ax & 0xFF)
        uc.emu_stop()
    elif ah == 0x0D:
        pass
    elif ah == 0x19:
        uc.reg_write(UC_X86_REG_AX, 0x1902)
    elif ah == 0x0B:
        uc.reg_write(UC_X86_REG_AX, ax & 0xFF00)
    elif ah == 0x2A or ah == 0x2C:
        uc.reg_write(UC_X86_REG_CX, 0)
        uc.reg_write(UC_X86_REG_DX, 0)
    else:
        sp_ = uc.reg_read(UC_X86_REG_SP); ss_ = uc.reg_read(UC_X86_REG_SS)
        L(f"int21 unhandled ax={ax:#x} bx={bx:#x} cx={cx:#x} dx={dx:#x} t={now} stack={bytes(uc.mem_read(ss_*16+sp_, 16)).hex()} ip={uc.reg_read(UC_X86_REG_IP)+0x200:#x}")
        setcf(uc, 1)


# ---------------------------------------------------------------- the driver
# With load_driver(), FMDRV.COM (KOEI's OPL-II sound driver) is resident as
# KOEI.COM runs it, and the game's INT 66h calls reach it. Each poll of its
# timer from a wait delivers one timer interrupt (INT 8) first, so the music
# moves on only while the game waits, as the ticks did without the driver.
DRIVER = 0x0400  # its PSP segment; it stays below the game's at 0x0FF0
driver = {"loaded": False, "pending": False, "resident": 0}
SENTINEL = 0xF0200  # returning here ends an interrupt run on its own


def dispatch(uc, number, return_ip):
    """Enters the handler in the vector table, as the CPU would."""
    offset, segment = struct.unpack("<HH", uc.mem_read(number * 4, 4))
    ss_ = uc.reg_read(UC_X86_REG_SS)
    sp_ = (uc.reg_read(UC_X86_REG_SP) - 6) & 0xFFFF
    flags = uc.reg_read(UC_X86_REG_EFLAGS)
    uc.mem_write(ss_ * 16 + sp_, struct.pack(
        "<HHH", return_ip & 0xFFFF, uc.reg_read(UC_X86_REG_CS), flags & 0xFFFF))
    uc.reg_write(UC_X86_REG_SP, sp_)
    uc.reg_write(UC_X86_REG_EFLAGS, flags & ~0x300)
    uc.reg_write(UC_X86_REG_CS, segment)
    uc.reg_write(UC_X86_REG_IP, offset)


def hooked(number):
    return struct.unpack("<HH", mu.mem_read(number * 4, 4))[1] != 0xF000


def load_driver():
    saved = {r: mu.reg_read(r) for r in (UC_X86_REG_CS, UC_X86_REG_IP, UC_X86_REG_SS,
                                          UC_X86_REG_SP, UC_X86_REG_DS, UC_X86_REG_ES)}
    com = open(f"{RAW}/FMDRV.COM", "rb").read()
    mu.mem_write(DRIVER * 16, bytes(psp))
    mu.mem_write(DRIVER * 16 + 0x100, com)
    for r in (UC_X86_REG_CS, UC_X86_REG_DS, UC_X86_REG_ES, UC_X86_REG_SS):
        mu.reg_write(r, DRIVER)
    mu.reg_write(UC_X86_REG_SP, 0x7FFC)
    mu.mem_write(DRIVER * 16 + 0x7FFC, b"\x00\x00")
    mu.reg_write(UC_X86_REG_IP, 0x100)
    mu.emu_start(DRIVER * 16 + 0x100, 0xFFFFFFFF)
    for r, v in saved.items():
        mu.reg_write(r, v)
    driver["loaded"] = True
    L(f"FMDRV.COM resident, {driver['resident']:#x} paragraphs")


def interrupt_once():
    """One timer interrupt with the game stopped (for music past the end)."""
    global interrupts
    interrupts += 1
    mu.reg_write(UC_X86_REG_CS, 0xF000)
    mu.reg_write(UC_X86_REG_IP, SENTINEL - 0xF0000)
    dispatch(mu, 8, SENTINEL - 0xF0000)
    mu.emu_start((mu.reg_read(UC_X86_REG_CS) << 4) + mu.reg_read(UC_X86_REG_IP), SENTINEL)


def int66(uc):
    global now, remaining, interrupts
    if driver["loaded"]:
        ip_ = uc.reg_read(UC_X86_REG_IP)
        ax = uc.reg_read(UC_X86_REG_AX)
        # The timer's count, or the driver's status (AH 3), which END.EXE
        # polls without a timer wait until a fade-out is over (0x35F4-0x35FA,
        # 0x362F-0x3635): both are waits.
        if (ax == 0xF100 or ax >> 8 == 3) and not driver["pending"]:
            # A timer interrupt, then the same INT 66h again.
            driver["pending"] = True
            interrupts += 1
            now = interrupts
            tick()
            dispatch(uc, 8, ip_ - 2)
            return
        driver["pending"] = False
        dispatch(uc, 0x66, ip_)
        return
    ax = uc.reg_read(UC_X86_REG_AX)
    if ax == 0xF100:
        if remaining > 0:
            remaining -= 1
            now += 1
            tick()
        uc.reg_write(UC_X86_REG_BX, remaining)
    elif ax == 0xF101:
        remaining = uc.reg_read(UC_X86_REG_BX)
    else:
        L(f"int66 ax={ax:#x} bx={uc.reg_read(UC_X86_REG_BX):#x} t={now}")
        uc.reg_write(UC_X86_REG_AX, 0)


# ---------------------------------------------------------------- MAIN.EXE
# Before it exits, MAIN.EXE leaves the ending's values with INT 65h, which
# belongs to the loader, KOEI.COM (MAIN.EXE 0x1C872-0x1C899). END.EXE's main
# routine (0x3B7-0x3D6) asks for the
# ending number (AX 0x301), the nation (0x401), a check word (0x501: the
# ending number shifted left 7, or'ed with the nation, xor 0x1565; 0x3D9-0x3EA)
# and, with AH 2, a far pointer in CX:BX to the protagonist's name, the first
# and last name separated by a space.
ENDING = int(os.environ.get("ENDING", "0"), 0)
NATION = int(os.environ.get("NATION", "0"), 0)
NAME = os.environ.get("NAME", "Joao Franco")
NAME_AT = (0x0E00, 0)
# NAME_HEX gives the name as bytes instead, for the Chinese version's code.
mu.mem_write(NAME_AT[0] * 16 + NAME_AT[1],
             (bytes.fromhex(os.environ["NAME_HEX"]) if "NAME_HEX" in os.environ
              else NAME.encode("latin1")) + b"\x00")
# The keyboard: peek() returns a waiting key's word or None, read() the word
# of the key a blocking read gets. trace.py sets them.
keyboard = {"peek": None, "read": None}


def int65(uc):
    ax = uc.reg_read(UC_X86_REG_AX)
    if ax == 0x301:
        uc.reg_write(UC_X86_REG_AX, ENDING)
    elif ax == 0x401:
        uc.reg_write(UC_X86_REG_AX, NATION)
    elif ax == 0x501:
        uc.reg_write(UC_X86_REG_AX, (((ENDING << 7) | NATION) ^ 0x1565) & 0xFFFF)
    elif ax >> 8 == 2:
        uc.reg_write(UC_X86_REG_BX, NAME_AT[1])
        uc.reg_write(UC_X86_REG_CX, NAME_AT[0])
    else:
        L(f"int65 ax={ax:#x} t={now}")


def hook_intr(uc, intno, user):
    if intno not in (0x21, 0x65, 0x66) and hooked(intno):
        dispatch(uc, intno, uc.reg_read(UC_X86_REG_IP))
    elif intno == 0x21:
        int21(uc)
    elif intno == 0x66:
        int66(uc)
    elif intno == 0x65:
        int65(uc)
    elif intno == 0x16:
        ah = uc.reg_read(UC_X86_REG_AX) >> 8
        f = uc.reg_read(UC_X86_REG_EFLAGS)
        if ah in (1, 0x11):
            # ZF set: no key waiting.
            key = keyboard["peek"]() if keyboard["peek"] else None
            if key is None:
                uc.reg_write(UC_X86_REG_EFLAGS, f | 0x40)
            else:
                uc.reg_write(UC_X86_REG_EFLAGS, f & ~0x40)
                uc.reg_write(UC_X86_REG_AX, key)
        elif ah in (0, 0x10):
            key = keyboard["read"]() if keyboard["read"] else 0x1C0D
            uc.reg_write(UC_X86_REG_AX, key)
        else:
            L(f"int16 ah={ah:#x}")
            uc.reg_write(UC_X86_REG_AX, 0)
    elif intno == 0x10:
        ax = uc.reg_read(UC_X86_REG_AX)
        if ax != 0x1000:
            L(f"int10 ax={ax:#x} bx={uc.reg_read(UC_X86_REG_BX):#x}")
        if ax == 0x1000:
            bx = uc.reg_read(UC_X86_REG_BX)
            attr[bx & 15] = bx >> 8
    elif intno == 0x67:
        ax = uc.reg_read(UC_X86_REG_AX)
        L(f"int67 ax={ax:#x}")
        uc.reg_write(UC_X86_REG_AX, 0x8400 | (ax & 0xFF))  # EMS: function failure
    else:
        L(f"int {intno:#x} ax={uc.reg_read(UC_X86_REG_AX):#x}")


# ---------------------------------------------------------------- ticks / output
tick_handlers = []


def tick():
    for h in tick_handlers:
        h()


def display():
    """The 640x480 screen as palette indices, then RGB."""
    start = (crtc[0x0C] << 8) | crtc[0x0D]
    n = 80 * 480
    idx = start + np.arange(n)
    idx &= 0xFFFF
    bits = np.zeros((480, 640), np.uint8)
    for p in range(4):
        b = np.unpackbits(planes[p, idx]).reshape(480, 640)
        bits |= b << p
    a = np.array(attr, np.uint8)[bits]
    rgb = dac[a].astype(np.uint16)
    rgb = (rgb << 2) | (rgb >> 4)
    return rgb.astype(np.uint8)


mu.hook_add(UC_HOOK_INTR, hook_intr)
mu.hook_add(UC_HOOK_INSN, hook_in, None, 1, 0, UC_X86_INS_IN)
mu.hook_add(UC_HOOK_INSN, hook_out, None, 1, 0, UC_X86_INS_OUT)


def hook_code_write(uc, access, address, size, value, user):
    """END.EXE's glyph routine (0x4326) patches its own instructions for the
    colors before it draws (0x4340-0x439C write into 0x43C3-0x43F3). The
    emulator keeps running the old translation unless it is dropped."""
    uc.ctl_remove_cache(CODE, CODE + len(image))


def attach_vga():
    """Video memory through the VGA model: needed for the screen, slow."""
    mu.hook_add(UC_HOOK_MEM_READ, hook_mem_read, None, 0xA0000, 0xAFFFF)
    mu.hook_add(UC_HOOK_MEM_WRITE, hook_mem_write, None, 0xA0000, 0xAFFFF)
    # Writes into the code, up to the data segment (file offset 0x9880), which
    # the program's start-up loads into DI.
    start = cs * 16 + ip
    data = struct.unpack_from("<H", image, image.index(b"\xbf", start) + 1)[0]
    mu.hook_add(UC_HOOK_MEM_WRITE, hook_code_write, None, CODE, CODE + data * 16 - 1)


def run(until_units=None, count=0):
    if until_units is not None:
        def stopper():
            if now >= until_units:
                mu.emu_stop()
        tick_handlers.append(stopper)
    try:
        mu.emu_start((mu.reg_read(UC_X86_REG_CS) << 4) + mu.reg_read(UC_X86_REG_IP), 0xFFFFFFFF, count=count)
    except UcError as e:
        csv = mu.reg_read(UC_X86_REG_CS)
        ipv = mu.reg_read(UC_X86_REG_IP)
        L(f"UcError {e} at {csv:#x}:{ipv:#x} (image off {(csv - LOAD) * 16 + ipv:#x})")
        raise
