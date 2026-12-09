// Our additions to the opening, not the game's. They work on the picture
// the replay draws, which stays exactly the game's underneath:
// - between two steps of a fade, the colors blend from one step's palette
//   to the next;
// - between two steps of a panorama's pan, the picture slides a pixel at a
//   time instead of 8 at once, with the ship's next column coming in from
//   the right;
// - a character's text panel fades in, over the same ticks as the game's
//   dither dissolve (0x293D), instead of dissolving in dots.

import type { IntroData } from "./player.js";
import type { Machine } from "./routines.js";

const DIGITS =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/";

/** Palettes this close in time and color are steps of one fade. */
const FADE_TICKS = 6;
const FADE_LEVELS = 2;
/** Pan steps this close in time belong to one pan. */
const PAN_TICKS = 24;
/** Dissolve calls this close in time belong to one text panel. */
const TEXT_TICKS = 4;

/**
 * Whether the player smooths the opening. Always on; off, it shows exactly
 * what the game draws, as the replay's checks against the emulator do.
 */
export const SMOOTH = true;

/** A text panel's dissolve: its calls to 0x293D, the rectangle and
 * picture they draw, and the screen under it before the first. */
interface Text {
  readonly first: number;
  readonly last: number;
  readonly args: readonly number[];
  under?: Uint8Array[];
}

interface Palette {
  readonly tick: number;
  readonly values: Uint8Array;
}

interface Pan {
  readonly tick: number;
  readonly args: readonly number[];
}

/** The last index in `items` whose tick is below `tick`, or -1. */
function lastBefore<T extends { tick: number }>(
  items: readonly T[],
  tick: number,
): number {
  let low = 0;
  let high = items.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (items[middle]!.tick < tick) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

const widen = (value: number) => (value << 2) | (value >> 4);

export class Smoothing {
  private readonly palettes: Palette[] = [];
  private readonly pans: Pan[] = [];
  private readonly texts: Text[] = [];

  constructor(data: IntroData) {
    let text: { first: number; last: number; args: number[] } | undefined;
    for (const event of data.events) {
      const tick = event[0] as number;
      if (event[1] === 2)
        this.palettes.push({
          tick,
          values: Uint8Array.from(event[2] as string, (digit) =>
            DIGITS.indexOf(digit),
          ),
        });
      else if (event[1] === 0 && event[2] === 0x2d26)
        this.pans.push({ tick, args: event.slice(3) as number[] });
      else if (event[1] === 0 && event[2] === 0x293d) {
        // A panel's calls draw the same picture at the same place, a few
        // ticks apart. (Only the main characters' panels set the mask
        // first; the women's and the men's lines go on with it.)
        const args = event.slice(3) as number[];
        if (args[6]) continue;
        if (
          text &&
          tick - text.last <= TEXT_TICKS &&
          args.every((value, index) => value === text!.args[index])
        )
          text.last = tick;
        else {
          text = { first: tick, last: tick, args };
          this.texts.push(text);
        }
      }
    }
  }

  /** Called by the player before it applies each event: keeps the screen
   * under a text panel before its dissolve starts. */
  before(event: readonly (number | string)[], machine: Machine): void {
    if (event[1] !== 0 || event[2] !== 0x293d) return;
    const text = this.texts.find((text) => text.first === event[0]);
    if (!text || text.args[6]) return;
    const [column, line, width, height] = text.args as number[];
    text.under = machine.vga.planes.map((plane) => {
      const copy = new Uint8Array(width! * height!);
      for (let row = 0; row < height!; row++)
        copy.set(
          plane.subarray(
            (line! + row + 40) * 80 + column!,
            (line! + row + 40) * 80 + column! + width!,
          ),
          row * width!,
        );
      return copy;
    });
  }

  /**
   * During a text panel's dissolve, draws the panel as a fade instead: each
   * of its pixels blends from the screen under it to the text's color.
   */
  text(
    pixels: Uint32Array,
    tick: number,
    machine: Machine,
    colors: Uint32Array,
  ): void {
    const text = this.texts.find(
      (text) => tick >= text.first && tick < text.last + 1,
    );
    if (!text?.under) return;
    const share = (tick - text.first) / (text.last + 1 - text.first);
    const [column, line, width, height, offset, segment] =
      text.args as number[];
    const rgba = new Uint8Array(colors.buffer);
    const out = new Uint8Array(pixels.buffer);
    for (let row = 0; row < height!; row++)
      for (let byte = 0; byte < width!; byte++) {
        const source =
          segment! * 16 + ((offset! + (row * width! + byte) * 4) & 0xffff);
        const p = [0, 1, 2, 3].map((plane) => machine.memory[source + plane]!);
        const u = text.under.map((plane) => plane[row * width! + byte]!);
        for (let bit = 7; bit >= 0; bit--) {
          const ink =
            ((p[0]! >> bit) & 1) |
            (((p[1]! >> bit) & 1) << 1) |
            (((p[2]! >> bit) & 1) << 2) |
            (((p[3]! >> bit) & 1) << 3);
          const behind =
            ((u[0]! >> bit) & 1) |
            (((u[1]! >> bit) & 1) << 1) |
            (((u[2]! >> bit) & 1) << 2) |
            (((u[3]! >> bit) & 1) << 3);
          // Where the text is blank, the dissolve leaves the screen alone.
          if (!ink) continue;
          const at = ((line! + row) * 640 + (column! + byte) * 8 + 7 - bit) * 4;
          const from = behind * 4;
          const to = ink * 4;
          for (let channel = 0; channel < 3; channel++)
            out[at + channel] = Math.round(
              rgba[from + channel]! +
                (rgba[to + channel]! - rgba[from + channel]!) * share,
            );
        }
      }
  }

  /**
   * The colors at `tick` (fractional): the palette on screen, blended
   * toward the next one if both are steps of a fade. Undefined if there's
   * nothing to blend. An event at tick t shows from t + 1.
   */
  colors(tick: number): Uint32Array | undefined {
    const index = lastBefore(this.palettes, Math.floor(tick));
    const current = this.palettes[index];
    const next = this.palettes[index + 1];
    if (!current || !next || next.tick - current.tick > FADE_TICKS)
      return undefined;
    let largest = 0;
    for (let i = 0; i < 48; i++)
      largest = Math.max(
        largest,
        Math.abs(next.values[i]! - current.values[i]!),
      );
    if (largest > FADE_LEVELS) return undefined;
    const share = Math.min(
      1,
      Math.max(0, (tick - (current.tick + 1)) / (next.tick - current.tick)),
    );
    const colors = new Uint32Array(16);
    const rgba = new Uint8Array(colors.buffer);
    for (let color = 0; color < 16; color++) {
      for (let channel = 0; channel < 3; channel++) {
        const from = widen(current.values[color * 3 + channel]!);
        const to = widen(next.values[color * 3 + channel]!);
        rgba[color * 4 + channel] = Math.round(from + (to - from) * share);
      }
      rgba[color * 4 + 3] = 255;
    }
    return colors;
  }

  /**
   * Slides the pan window of the rendered picture `pixels` (RGBA words,
   * 640 × 400) part of the way to the next pan step, taking the pixels that
   * come in from the next step's column of the ship picture in memory.
   */
  pan(
    pixels: Uint32Array,
    tick: number,
    machine: Machine,
    colors: Uint32Array,
  ): void {
    const index = lastBefore(this.pans, Math.floor(tick));
    const previous = this.pans[index];
    const next = this.pans[index + 1];
    if (!next) return;
    let start: number;
    let length: number;
    if (previous && next.tick - previous.tick <= PAN_TICKS) {
      start = previous.tick + 1;
      length = next.tick - previous.tick;
    } else {
      // The pan's first step: glide in over as long as its steps take.
      const after = this.pans[index + 2];
      length =
        after && after.tick - next.tick <= PAN_TICKS
          ? after.tick - next.tick
          : 16;
      start = next.tick + 1 - length;
    }
    const shift = Math.floor(((tick - start) / length) * 8);
    if (shift <= 0 || shift >= 8) return;
    const [column, line, width, height, offset, segment, stride] =
      next.args as number[];
    const left = column! * 8;
    const right = left + width! * 8;
    const planes = machine.vga.planes;
    for (let row = 0; row < height!; row++) {
      const y = line! + row;
      const base = y * 640;
      pixels.copyWithin(base + left, base + left + shift, base + right);
      // The next column: planes 0–2 from the ship picture, four bytes a
      // column; plane 3 as it is on screen, which the pan leaves alone.
      const source = segment! * 16 + offset! + row * stride!;
      const b0 = machine.memory[source]!;
      const b1 = machine.memory[source + 1]!;
      const b2 = machine.memory[source + 2]!;
      const b3 = planes[3]![(y + 40) * 80 + column! + width! - 1]!;
      for (let x = 0; x < shift; x++) {
        const bit = 7 - x;
        pixels[base + right - shift + x] =
          colors[
            ((b0 >> bit) & 1) |
              (((b1 >> bit) & 1) << 1) |
              (((b2 >> bit) & 1) << 2) |
              (((b3 >> bit) & 1) << 3)
          ]!;
      }
    }
  }
}
