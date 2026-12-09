// OPEN.EXE's drawing routines, one function each, written to do what the
// game's code does step by step: the same port writes, the same reads and
// writes of video memory, in the same order. The opening's trace (see
// player.ts) calls them with the arguments the game passed. Addresses are
// OPEN.EXE file offsets; arguments are the words the game pushed, first
// argument first.

import { Vga } from "./vga.js";

const VIDEO = 0xa000;

export class Machine {
  readonly vga = new Vga();
  /** The PC's first megabyte, where the game decodes its pictures. */
  readonly memory = new Uint8Array(0x100000);
  // Variables the routines keep in their own code segment.
  private textMask = 0; // cs:0x273C
  private copyMask = 0; // cs:0x280A
  private copyTarget = 0; // cs:0x2808
  private panRow = 0; // cs:0x2B22
  private panByte = 0; // cs:0x2B24

  private byte(segment: number, offset: number): number {
    return this.memory[(segment * 16 + (offset & 0xffff)) & 0xfffff]!;
  }

  private setByte(segment: number, offset: number, value: number): void {
    this.memory[(segment * 16 + (offset & 0xffff)) & 0xfffff] = value & 0xff;
  }

  /** A byte in `es`: video memory through the card, or ordinary memory. */
  private read(segment: number, offset: number): number {
    return segment === VIDEO
      ? this.vga.read(offset)
      : this.byte(segment, offset);
  }

  private write(segment: number, offset: number, value: number): void {
    if (segment === VIDEO) this.vga.write(offset, value & 0xff);
    else this.setByte(segment, offset, value);
  }

  /** `and/or byte ptr es:[di], reg`: read, combine, write back. */
  private modify(
    segment: number,
    offset: number,
    combine: (value: number) => number,
  ): void {
    this.write(segment, offset, combine(this.read(segment, offset)));
  }

  /** 0x0A2F: read from and write to plane `plane` only. */
  private selectPlane(plane: number): void {
    plane &= 0xff;
    if (plane >= 4) return;
    this.vga.out(0x3ce, 4);
    this.vga.out(0x3cf, plane);
    this.vga.out(0x3c4, 2);
    this.vga.out(0x3c5, 1 << plane);
  }

  /** 0x0318: the graphics controller back to plain writes. */
  private resetGraphics(): void {
    this.vga.outWord(0x3ce, 0x0001);
    this.vga.outWord(0x3ce, 0x0003);
    this.vga.outWord(0x3ce, 0x0005);
    this.vga.outWord(0x3ce, 0xff08);
  }

  /**
   * 0x032E: checks a rectangle (byte column, line, width in bytes, height)
   * against the 80 × 400 screen and returns its first byte in video memory,
   * the game's line 0 being line 40 of the card's 480. Null if it doesn't
   * fit.
   */
  private place(args: readonly number[]): number | null {
    const [column, line, width, height] = args as [
      number,
      number,
      number,
      number,
    ];
    if (column > 0x4f || width === 0 || column + width > 0x50) return null;
    if (line > 0x18f || height === 0 || line + height > 0x190) return null;
    this.resetGraphics();
    return (column + (line + 0x28) * 80) & 0xffff;
  }

  private static ror(value: number, count: number): number {
    count &= 7;
    return ((value >> count) | (value << (8 - count))) & 0xff;
  }

  /** Runs the routine at `address` with the words the game pushed. */
  call(address: number, args: readonly number[]): void {
    switch (address) {
      case 0x05ce:
        return this.blit(args);
      case 0x0a08:
        return this.clear();
      case 0x293d:
        return this.dissolveText(args);
      case 0x2a0b:
        return this.dissolvePlane(args);
      case 0x2abb:
        return this.copyPlane(args);
      case 0x2b1c:
        return this.sprite(args);
      case 0x2bc6:
        return this.save(args);
      case 0x2c26:
        return this.clearPlanes012(args);
      case 0x2c77:
        return this.clearPlane3(args);
      case 0x2cb4:
        return this.scrollTexture(args);
      case 0x2d26:
        return this.pan(args);
      case 0x2ddd:
        return this.fill(args);
      case 0x2ed6:
        return; // The border color, outside the picture.
      default:
        throw new Error(`No routine at ${address.toString(16)}`);
    }
  }

  /**
   * 0x05CE (0x04A7): a picture from memory, four planes a byte column.
   * Mode 0 writes it; 1–3 combine it with the screen (XOR, AND, OR); 4
   * writes only its non-black pixels. Bit 0x8000 doubles every line.
   */
  private blit(args: readonly number[]): void {
    const start = this.place(args);
    if (start === null) return;
    let di = start;
    const width = args[2]!;
    let height = args[3]!;
    const flags = args[4]!;
    let si = args[5]!;
    const ds = args[6]!;
    const mode = flags & 0x7fff;
    const doubled = (flags & 0x8000) !== 0;
    const vga = this.vga;
    const fourPlanes = () => {
      vga.out(0x3c4, 2);
      for (let plane = 0; plane < 4; plane++) {
        vga.out(0x3c5, 1 << plane);
        vga.write(di, this.byte(ds, si));
        si = (si + 1) & 0xffff;
      }
      di = (di + 1) & 0xffff;
    };
    if (mode === 0) {
      while (height > 0) {
        const rowStart = di;
        const rowSource = si;
        for (let x = 0; x < width; x++) fourPlanes();
        if (doubled) {
          si = rowSource;
          di = (rowStart + 0x50) & 0xffff;
          for (let x = 0; x < width; x++) fourPlanes();
        }
        di = (rowStart + 0x50 + (doubled ? 0x50 : 0)) & 0xffff;
        height--;
      }
    } else if (mode <= 3) {
      const operation = [0x18, 0x08, 0x10][mode - 1]!;
      vga.outWord(0x3ce, (operation << 8) | 3);
      while (height > 0) {
        const rowStart = di;
        for (let x = 0; x < width; x++) {
          vga.read(di);
          vga.outWord(0x3c4, (operation << 8) | 2);
          for (let plane = 0; plane < 4; plane++) {
            vga.out(0x3c5, 1 << plane);
            vga.write(di, this.byte(ds, si));
            si = (si + 1) & 0xffff;
          }
          di = (di + 1) & 0xffff;
        }
        di = (rowStart + 0x50) & 0xffff;
        height--;
      }
    } else if (mode === 4) {
      while (height > 0) {
        for (let x = 0; x < width; x++) {
          const pixels =
            this.byte(ds, si) |
            this.byte(ds, si + 1) |
            this.byte(ds, si + 2) |
            this.byte(ds, si + 3);
          vga.outWord(0x3ce, (pixels << 8) | 8);
          vga.read(di);
          vga.out(0x3c4, 2);
          for (let plane = 0; plane < 4; plane++) {
            vga.out(0x3c5, 1 << plane);
            vga.write(di, this.byte(ds, si));
            si = (si + 1) & 0xffff;
          }
          di = (di + 1) & 0xffff;
        }
        di = (di - width + 0x50) & 0xffff;
        height--;
      }
    }
  }

  /** 0x0A08: the whole screen to color 0, leaving write mode 2 set. */
  private clear(): void {
    this.resetGraphics();
    this.vga.outWord(0x3c4, 0x0f02);
    this.vga.outWord(0x3ce, 0x0205);
    for (let offset = 0; offset < 0x9600; offset++) this.vga.write(offset, 0);
  }

  /**
   * 0x293D: a text picture through a dither mask (cs:0x273C) that turns
   * each line and grows each call, so the text appears over several calls.
   * A call with a seventh argument only sets the mask.
   */
  private dissolveText(args: readonly number[]): void {
    if (args[6] !== 0) {
      this.textMask = args[6]! & 0xff;
      return;
    }
    let di = this.place(args);
    if (di === null) return;
    const width = args[2]!;
    let height = args[3]!;
    let si = args[4]!;
    const ds = args[5]!;
    for (;;) {
      for (let plane = 0; plane < 4; plane++) {
        this.selectPlane(plane);
        const mask = this.textMask;
        let s = si;
        let d = di;
        for (let x = 0; x < width; x++) {
          const pixels =
            this.byte(ds, s) |
            this.byte(ds, s + 1) |
            this.byte(ds, s + 2) |
            this.byte(ds, s + 3);
          const keep = ~(mask & pixels) & 0xff;
          s = (s + plane) & 0xffff;
          const value = this.byte(ds, s) & mask;
          s = (s + 1) & 0xffff;
          this.modify(VIDEO, d, (old) => old & keep);
          this.modify(VIDEO, d, (old) => old | value);
          s = (s + 3 - plane) & 0xffff;
          d = (d + 1) & 0xffff;
        }
      }
      si = (si + width * 4) & 0xffff;
      this.textMask = Machine.ror(this.textMask, (height & 3) + 1);
      di = (di + 0x50) & 0xffff;
      height--;
      if (height === 0) break;
    }
    this.textMask |= Machine.ror(this.textMask, 5);
  }

  /** Where 0x2A0B and 0x2ABB write: one plane of the screen, or memory. */
  private target(selector: number): number {
    const plane = [0xa800, 0xb000, 0xb800, 0xe000].indexOf(selector);
    if (plane < 0) return selector;
    this.selectPlane(plane);
    return VIDEO;
  }

  /**
   * 0x2A0B: one plane of a picture (every fourth byte from the given one)
   * into one plane of the screen through a dither mask (cs:0x280A) that
   * turns each line and grows each call. A call with a seventh argument
   * sets the mask and, from the sixth, the target plane.
   */
  private dissolvePlane(args: readonly number[]): void {
    if (args[6] !== 0) {
      this.copyMask = args[6]! & 0xff;
      this.copyTarget = args[5]!;
      return;
    }
    let di = this.place(args);
    if (di === null) return;
    const width = args[2]!;
    let height = args[3]!;
    let si = args[4]!;
    const ds = args[5]!;
    const es = this.target(this.copyTarget);
    while (height > 0) {
      const mask = this.copyMask;
      const keep = ~mask & 0xff;
      let d = di;
      for (let x = 0; x < width; x++) {
        const value = this.byte(ds, si) & mask;
        si = (si + 4) & 0xffff;
        this.modify(es, d, (old) => old & keep);
        this.modify(es, d, (old) => old | value);
        d = (d + 1) & 0xffff;
      }
      this.copyMask = Machine.ror(this.copyMask, (height & 3) + 1);
      di = (di + 0x50) & 0xffff;
      height--;
    }
    this.copyMask |= Machine.ror(this.copyMask, 5);
  }

  /** 0x2ABB: one plane of a picture into one plane of the screen. */
  private copyPlane(args: readonly number[]): void {
    let di = this.place(args);
    if (di === null) return;
    const width = args[2]!;
    let height = args[3]!;
    let si = args[4]!;
    const ds = args[5]!;
    const es = this.target(args[6]!);
    while (height > 0) {
      let d = di;
      for (let x = 0; x < width; x++) {
        this.write(es, d, this.byte(ds, si));
        d = (d + 1) & 0xffff;
        si = (si + 4) & 0xffff;
      }
      di = (di + 0x50) & 0xffff;
      height--;
    }
  }

  /**
   * 0x2B1C: a sprite whose fourth plane is its mask: planes 0–2 are
   * combined with the screen where the mask is clear, and plane 3 is set
   * where the mask is set and the result is black. The seventh argument is
   * the sprite's full width in bytes.
   */
  private sprite(args: readonly number[]): void {
    let di = (args[0]! + (args[1]! + 0x28) * 80) & 0xffff;
    const width = args[2]!;
    let height = args[3]!;
    let si = args[4]!;
    const ds = args[5]!;
    const skip = ((args[6]! - width) * 4) & 0xffff;
    while (height > 0) {
      let d = di;
      for (let x = 0; x < width; x++) {
        const mask = this.byte(ds, si + 3);
        let seen = ~mask & 0xff;
        for (let plane = 0; plane < 3; plane++) {
          this.selectPlane(plane);
          const value = this.byte(ds, si);
          si = (si + 1) & 0xffff;
          this.modify(VIDEO, d, (old) => old & mask);
          this.modify(VIDEO, d, (old) => old | value);
          seen |= this.vga.read(d);
        }
        this.selectPlane(3);
        this.vga.write(d, ~seen & 0xff);
        d = (d + 1) & 0xffff;
        si = (si + 1) & 0xffff;
      }
      di = (di + 0x50) & 0xffff;
      si = (si + skip) & 0xffff;
      height--;
    }
  }

  /** 0x2BC6: a rectangle of the screen into memory, four planes a byte. */
  private save(args: readonly number[]): void {
    let si = this.place(args);
    if (si === null) return;
    const width = args[2]!;
    let height = args[3]!;
    let di = args[4]!;
    const es = args[5]!;
    while (height > 0) {
      let s = si;
      for (let x = 0; x < width; x++) {
        for (let plane = 0; plane < 4; plane++) {
          this.selectPlane(plane);
          this.setByte(es, di, this.vga.read(s));
          di = (di + 1) & 0xffff;
        }
        s = (s + 1) & 0xffff;
      }
      si = (si + 0x50) & 0xffff;
      height--;
    }
  }

  /** 0x2C26: planes 0–2 of a rectangle to 0. */
  private clearPlanes012(args: readonly number[]): void {
    let di = this.place(args);
    if (di === null) return;
    const width = args[2]!;
    let height = args[3]!;
    while (height > 0) {
      let d = di;
      for (let x = 0; x < width; x++) {
        for (let plane = 0; plane < 3; plane++) {
          this.selectPlane(plane);
          this.vga.write(d, 0);
        }
        d = (d + 1) & 0xffff;
      }
      di = (di + 0x50) & 0xffff;
      height--;
    }
  }

  /** 0x2C77: plane 3 of a rectangle to 0. */
  private clearPlane3(args: readonly number[]): void {
    let di = this.place(args);
    if (di === null) return;
    const width = args[2]!;
    let height = args[3]!;
    this.selectPlane(3);
    while (height > 0) {
      for (let x = 0; x < width; x++) this.vga.write(di + x, 0);
      di = (di + 0x50) & 0xffff;
      height--;
    }
  }

  /**
   * 0x2CB4: planes 0–2 of a picture into planes 0–2 of the screen, starting
   * at the given offset in the picture and wrapping to its top at the sixth
   * argument ("Uncharted Waters", the water).
   */
  private scrollTexture(args: readonly number[]): void {
    let di = (args[0]! + (args[1]! + 0x28) * 80) & 0xffff;
    const width = args[2]!;
    let height = args[3]!;
    let si = args[4]!;
    const end = args[5]!;
    const ds = args[6]!;
    while (height > 0) {
      for (let plane = 0; plane < 3; plane++) {
        this.selectPlane(plane);
        let s = (si + plane) & 0xffff;
        let d = di;
        for (let x = 0; x < width; x++) {
          this.vga.write(d, this.byte(ds, s));
          d = (d + 1) & 0xffff;
          s = (s + 4) & 0xffff;
        }
      }
      si = (si + width * 4) & 0xffff;
      di = (di + 0x50) & 0xffff;
      if (!(end > si)) si = 0;
      height--;
    }
  }

  /**
   * 0x2D26: planes 0–2 of a rectangle move left a byte, and, if a picture
   * is given, its next column comes in on the right (the panoramas).
   */
  private pan(args: readonly number[]): void {
    let di = (args[0]! + (args[1]! + 0x28) * 80) & 0xffff;
    let si = (di + 1) & 0xffff;
    const width = args[2]!;
    let height = args[3]!;
    const feedSegment = args[5]!;
    const stride = args[6]!;
    if (feedSegment !== 0) {
      this.panRow = args[4]!;
      this.panByte = args[4]!;
    }
    while (height > 0) {
      for (let plane = 0; plane < 3; plane++) {
        this.selectPlane(plane);
        let s = si;
        let d = di;
        for (let x = 0; x < width - 1; x++) {
          this.vga.write(d, this.vga.read(s));
          s = (s + 1) & 0xffff;
          d = (d + 1) & 0xffff;
        }
        if (feedSegment !== 0) {
          this.vga.write(d, this.byte(feedSegment, this.panByte));
          this.panByte = (this.panByte + 1) & 0xffff;
        }
      }
      if (feedSegment !== 0) {
        this.panRow = (this.panRow + stride) & 0xffff;
        this.panByte = this.panRow;
      }
      di = (di + 0x50) & 0xffff;
      si = (si + 0x50) & 0xffff;
      height--;
    }
  }

  /** 0x2DDD: a run of bytes in one plane set to a value. */
  private fill(args: readonly number[]): void {
    this.selectPlane(args[0]!);
    let di = args[1]!;
    for (let count = args[2]!; count > 0; count--) {
      this.vga.write(di, args[3]! & 0xff);
      di = (di + 1) & 0xffff;
    }
  }
}
