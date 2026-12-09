// The parts of a VGA card the opening uses, in its 16-color planar mode:
// four planes of 64 KB, the latches, the registers that pick planes and how
// a write combines with them, and the DAC. The drawing routines in
// routines.ts talk to it through ports and byte reads and writes, as the
// game's code does.

export class Vga {
  readonly planes = [0, 1, 2, 3].map(() => new Uint8Array(0x10000));
  private readonly latch = new Uint8Array(4);
  private readonly sequencer = new Uint8Array(8);
  private readonly graphics = new Uint8Array(9);
  private sequencerIndex = 0;
  private graphicsIndex = 0;
  /** The DAC's first 16 entries, 0–63 each, red, green, blue. */
  readonly dac = new Uint8Array(48);
  private dacWrite = 0;

  constructor() {
    this.sequencer[2] = 0x0f;
    this.graphics[7] = 0x0f;
    this.graphics[8] = 0xff;
  }

  out(port: number, value: number): void {
    value &= 0xff;
    switch (port) {
      case 0x3c4:
        this.sequencerIndex = value & 7;
        break;
      case 0x3c5:
        this.sequencer[this.sequencerIndex] = value;
        break;
      case 0x3ce:
        this.graphicsIndex = value & 15;
        break;
      case 0x3cf:
        if (this.graphicsIndex < 9) this.graphics[this.graphicsIndex] = value;
        break;
      case 0x3c8:
        this.dacWrite = value * 3;
        break;
      case 0x3c9:
        if (this.dacWrite < 48) this.dac[this.dacWrite] = value & 63;
        this.dacWrite++;
        break;
    }
  }

  /** `out dx, ax`: the low byte to the port, the high byte to the next. */
  outWord(port: number, value: number): void {
    this.out(port, value & 0xff);
    this.out(port + 1, value >> 8);
  }

  read(offset: number): number {
    offset &= 0xffff;
    for (let plane = 0; plane < 4; plane++)
      this.latch[plane] = this.planes[plane]![offset]!;
    return this.latch[this.graphics[4]! & 3]!;
  }

  write(offset: number, value: number): void {
    offset &= 0xffff;
    const mode = this.graphics[5]! & 3;
    const mapMask = this.sequencer[2]!;
    if (mode === 1) {
      for (let plane = 0; plane < 4; plane++)
        if (mapMask & (1 << plane))
          this.planes[plane]![offset] = this.latch[plane]!;
      return;
    }
    const rotate = this.graphics[3]! & 7;
    const operation = (this.graphics[3]! >> 3) & 3;
    let bitMask = this.graphics[8]!;
    if (rotate) value = ((value >> rotate) | (value << (8 - rotate))) & 0xff;
    if (mode === 3) bitMask &= value;
    const setReset = this.graphics[0]!;
    const enable = this.graphics[1]!;
    for (let plane = 0; plane < 4; plane++) {
      if (!(mapMask & (1 << plane))) continue;
      let data: number;
      if (mode === 0)
        data =
          enable & (1 << plane) ? (setReset & (1 << plane) ? 0xff : 0) : value;
      else if (mode === 2) data = value & (1 << plane) ? 0xff : 0;
      else data = setReset & (1 << plane) ? 0xff : 0;
      const latch = this.latch[plane]!;
      if (operation === 1) data &= latch;
      else if (operation === 2) data |= latch;
      else if (operation === 3) data ^= latch;
      this.planes[plane]![offset] =
        (data & bitMask) | (latch & ~bitMask & 0xff);
    }
  }

  /** The DAC's first 16 colors as RGBA words, each 6-bit value widened to
   * 8 bits as the card's converter does. */
  colors(): Uint32Array {
    const colors = new Uint32Array(16);
    const rgba = new Uint8Array(colors.buffer);
    for (let index = 0; index < 16; index++) {
      for (let channel = 0; channel < 3; channel++) {
        const value = this.dac[index * 3 + channel]!;
        rgba[index * 4 + channel] = (value << 2) | (value >> 4);
      }
      rgba[index * 4 + 3] = 255;
    }
    return colors;
  }

  /**
   * The game's 640 × 400 picture, which starts 40 lines down the 480-line
   * screen, into RGBA pixels, in the DAC's colors or the ones given.
   */
  render(target: Uint8ClampedArray, colors = this.colors()): void {
    const out = new Uint32Array(
      target.buffer,
      target.byteOffset,
      target.length / 4,
    );
    const [p0, p1, p2, p3] = this.planes as [
      Uint8Array,
      Uint8Array,
      Uint8Array,
      Uint8Array,
    ];
    let pixel = 0;
    for (let offset = 40 * 80; offset < 440 * 80; offset++) {
      const b0 = p0[offset]!;
      const b1 = p1[offset]!;
      const b2 = p2[offset]!;
      const b3 = p3[offset]!;
      for (let bit = 7; bit >= 0; bit--)
        out[pixel++] =
          colors[
            ((b0 >> bit) & 1) |
              (((b1 >> bit) & 1) << 1) |
              (((b2 >> bit) & 1) << 2) |
              (((b3 >> bit) & 1) << 3)
          ]!;
    }
  }
}
