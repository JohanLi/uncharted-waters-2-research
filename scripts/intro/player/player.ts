// Plays the opening from its trace: the calls OPEN.EXE makes to its drawing
// routines, the pictures it decodes, and its palette, each at the tick of
// the game's timer it happens on, recorded by running the game's code (see
// trace.py). Seeking replays from the start, as the screen at any tick
// depends on everything drawn before it.

import { Machine } from "./routines.js";
import { SMOOTH, Smoothing } from "./smooth.js";

/** The trace as index.ts packs it (output/intro.json). */
export interface IntroData {
  /** Ticks in all; the title screen shows from the last. */
  readonly ticks: number;
  /** [tick, seconds] pairs: the capture's timing, between which ticks run
   * evenly. A tick held across two pairs is the game loading. */
  readonly timing: readonly (readonly [number, number])[];
  /** Seconds at which the music starts; it runs to the end from there. */
  readonly musicStart: number;
  readonly chapters: readonly {
    readonly title: string;
    readonly tick: number;
  }[];
  /**
   * In order: [tick, 0, routine, ...arguments], a call; [tick, 1, address,
   * offset, size], a decoded picture copied from intro-pictures.bin into memory;
   * [tick, 2, palette], the first 16 DAC entries as 48 characters, one per
   * value. An event at tick t shows from tick t + 1.
   */
  readonly events: readonly (readonly (number | string)[])[];
}

const DIGITS =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/";

export class IntroPlayer {
  private machine = new Machine();
  private next = 0;
  private readonly smoothing: Smoothing;
  /** The tick on screen. */
  tick = 0;

  constructor(
    private readonly data: IntroData,
    private readonly pictures: Uint8Array,
  ) {
    this.smoothing = new Smoothing(data);
  }

  /** Plays forward or back to `tick`. Returns whether the screen changed. */
  seek(tick: number): boolean {
    tick = Math.max(0, Math.min(this.data.ticks, Math.floor(tick)));
    if (tick === this.tick) return false;
    if (tick < this.tick) {
      this.machine = new Machine();
      this.next = 0;
    }
    const events = this.data.events;
    while (
      this.next < events.length &&
      (events[this.next]![0] as number) < tick
    ) {
      this.smoothing.before(events[this.next]!, this.machine);
      this.apply(events[this.next++]!);
    }
    this.tick = tick;
    return true;
  }

  private apply(event: readonly (number | string)[]): void {
    const kind = event[1];
    if (kind === 0)
      this.machine.call(event[2] as number, event.slice(3) as number[]);
    else if (kind === 1) {
      const [, , address, offset, size] = event as number[];
      this.machine.memory.set(
        this.pictures.subarray(offset!, offset! + size!),
        address,
      );
    } else {
      const palette = event[2] as string;
      for (let index = 0; index < 48; index++)
        this.machine.vga.dac[index] = DIGITS.indexOf(palette[index]!);
    }
  }

  /**
   * Draws the screen into `image`: with our smoothing (smooth.ts) at
   * `tick`, which may fall between ticks, unless `smooth` is false, which
   * draws exactly what the game shows.
   */
  render(image: ImageData, tick = this.tick, smooth = SMOOTH): void {
    const vga = this.machine.vga;
    if (!smooth) return vga.render(image.data);
    const colors = this.smoothing.colors(tick) ?? vga.colors();
    vga.render(image.data, colors);
    const pixels = new Uint32Array(image.data.buffer);
    this.smoothing.pan(pixels, tick, this.machine, colors);
    this.smoothing.text(pixels, tick, this.machine, colors);
  }

  /** The tick shown at `seconds` into the opening. */
  tickAt(seconds: number): number {
    const timing = this.data.timing;
    if (seconds <= timing[0]![1]) return timing[0]![0];
    for (let index = 1; index < timing.length; index++) {
      const [tick, at] = timing[index]!;
      const [previousTick, previousAt] = timing[index - 1]!;
      if (seconds < at)
        return (
          previousTick +
          ((tick - previousTick) * (seconds - previousAt)) / (at - previousAt)
        );
    }
    return this.data.ticks;
  }

  /** The seconds at which `tick` first shows. */
  secondsAt(tick: number): number {
    const timing = this.data.timing;
    for (let index = 1; index < timing.length; index++) {
      const [end, at] = timing[index]!;
      const [start, previousAt] = timing[index - 1]!;
      if (tick <= end && end > start)
        return (
          previousAt + ((tick - start) * (at - previousAt)) / (end - start)
        );
    }
    return timing[timing.length - 1]![1];
  }
}
