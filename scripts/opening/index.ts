// The opening (OPEN.EXE, OPGRAPH.LZW): its character scenes put together as
// the game draws them: each scene's main picture, the patch drawn over it
// once the character turns to face you, and the eye frames animated on top.
// Writes each scene's still, its animation frames, an animated WebP preview,
// and scenes.json, then the opening's other screens (logos, titles, the
// panoramas) as 640 × 400 pictures. See game-details/opening.md for where
// every number comes from.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import sharp from "sharp";

import { prepareOutput, repoRoot, writePng } from "../shared.js";
import {
  decodeGraphRecord,
  readGraphRecords,
  type Rgb,
} from "../art/graph-format.js";

/** A picture drawn at a screen position, in pixels. */
interface Layer {
  readonly record: number;
  readonly x: number;
  readonly y: number;
}

/** Overlay frames, consecutive records drawn at one position. */
interface Overlay {
  readonly first: number;
  readonly count: number;
  readonly x: number;
  readonly y: number;
}

/**
 * Blinking: on step `s`, an overlay whose `(s + offset) % period` is below 5
 * shows frame 0, 1, 2, 1, 0 for the five steps; otherwise the picture
 * underneath shows (frame 0 matches it).
 */
interface Blink {
  readonly kind: "blink";
  readonly steps: number;
  readonly units: number;
  readonly overlays: readonly {
    readonly offset: number;
    readonly period: number;
  }[];
}

/**
 * A fixed table of steps: each entry is a frame per overlay, or none. The
 * frames play on a black screen, before the picture is drawn.
 */
interface Table {
  readonly kind: "table";
  readonly units: number;
  readonly steps: readonly (readonly (number | null)[])[];
}

interface Scene {
  readonly id: string;
  readonly name: string;
  /** The OPGRAPH part the scene's pictures come from. */
  readonly part: number;
  /** The scene routine in OPEN.EXE. */
  readonly routine: number;
  /** The palette the scene fades in to, as an offset in the data segment. */
  readonly palette: number;
  readonly main: Layer;
  readonly patch?: Layer;
  readonly overlays: readonly Overlay[];
  readonly animation: Blink | Table;
  /** Picture edges the black background reaches; the others belong to the
   * figures, which are cut off there. Scenes with this get a cutout. */
  readonly cutout?: readonly ("top" | "left" | "right" | "bottom")[];
}

// Every scene draws its main picture at byte column 0x0B, line 0x30: (88, 48)
// on the 640 × 400 screen. Columns are bytes of eight pixels.
const MAIN = { x: 0x0b * 8, y: 0x30 } as const;
// The usual blink: 90 steps of 2 units, blinking when (step + 40) % 50 < 5.
const BLINK: Blink = {
  kind: "blink",
  steps: 0x5a,
  units: 2,
  overlays: [{ offset: 0x28, period: 0x32 }],
};

// The rivals' eyes glow: 16 steps of 4 units from the table at DS:0x0754,
// the low nibble for the first man's frame and the high one for the
// second's; 0xF draws nothing.
const RIVALS_TABLE = [
  0xf0, 0xf1, 0xf2, 0xf2, 0x02, 0x13, 0x24, 0x23, 0x22, 0x32, 0x41, 0x30, 0x20,
  0x20, 0x10, 0x00,
];

export const SCENES: readonly Scene[] = [
  {
    id: "joao",
    name: "João Franco",
    part: 12,
    routine: 0x5a90,
    palette: 0xf8,
    main: { record: 0, ...MAIN },
    overlays: [{ first: 1, count: 3, x: 0x2e * 8, y: 0x78 }],
    animation: BLINK,
  },
  {
    id: "catalina",
    name: "Catalina Erantzo",
    part: 6,
    routine: 0x5f32,
    palette: 0xf8,
    main: { record: 3, ...MAIN },
    patch: { record: 4, x: 0x18 * 8, y: 0x30 },
    overlays: [{ first: 5, count: 3, x: 0x36 * 8, y: 0x78 }],
    animation: BLINK,
  },
  {
    id: "otto",
    name: "Otto Baynes",
    part: 5,
    routine: 0x6409,
    palette: 0xf8,
    main: { record: 6, ...MAIN },
    patch: { record: 7, x: 0x13 * 8, y: 0x40 },
    overlays: [{ first: 8, count: 3, x: 0x17 * 8, y: 0x68 }],
    animation: BLINK,
  },
  {
    id: "ernst",
    name: "Ernst von Bohr",
    part: 7,
    routine: 0x68b3,
    palette: 0xf8,
    main: { record: 3, ...MAIN },
    patch: { record: 4, x: 0x17 * 8, y: 0x40 },
    overlays: [{ first: 5, count: 3, x: 0x1a * 8, y: 0x70 }],
    animation: BLINK,
  },
  {
    id: "pietro",
    name: "Pietro Conti",
    part: 8,
    routine: 0x6c90,
    palette: 0xf8,
    main: { record: 3, ...MAIN },
    patch: { record: 4, x: 0x2d * 8, y: 0x50 },
    overlays: [{ first: 5, count: 3, x: 0x2f * 8, y: 0x80 }],
    animation: BLINK,
  },
  {
    id: "ali",
    name: "Ali Vezas",
    part: 9,
    routine: 0x70f8,
    palette: 0xf8,
    main: { record: 3, ...MAIN },
    patch: { record: 4, x: 0x14 * 8, y: 0x30 },
    overlays: [{ first: 5, count: 3, x: 0x19 * 8, y: 0x58 }],
    animation: BLINK,
  },
  {
    id: "heroines",
    name: "Three women",
    part: 10,
    routine: 0x7567,
    palette: 0xf8,
    main: { record: 5, ...MAIN },
    overlays: [
      { first: 6, count: 3, x: 0x2b * 8, y: 0x78 },
      { first: 9, count: 3, x: 0x2e * 8, y: 0xc0 },
      { first: 12, count: 3, x: 0x37 * 8, y: 0x70 },
    ],
    // 65 steps; each woman blinks on her own cycle.
    animation: {
      kind: "blink",
      steps: 0x41,
      units: 2,
      overlays: [
        { offset: 0, period: 0x32 },
        { offset: 0x28, period: 0x3c },
        { offset: 0x34, period: 0x37 },
      ],
    },
    cutout: ["top", "left", "right"],
  },
  {
    id: "rivals",
    name: "Two men",
    part: 11,
    routine: 0x7980,
    palette: 0x188,
    main: { record: 10, ...MAIN },
    overlays: [
      { first: 0, count: 5, x: 0x1b * 8, y: 0x48 },
      { first: 5, count: 5, x: 0x11 * 8, y: 0xc8 },
    ],
    animation: {
      kind: "table",
      units: 4,
      steps: RIVALS_TABLE.map((value) =>
        [value & 0x0f, value >> 4].map((frame) =>
          frame === 0xf ? null : frame,
        ),
      ),
    },
    cutout: ["top", "right"],
  },
];

/** A whole screen of the opening, as it stands once it has faded in. */
interface Screen {
  readonly id: string;
  /** The OPEN.EXE scene routine that draws it. */
  readonly routine: number;
  readonly palette: number;
  /** [part, record, x, y], drawn in order on a black 640 × 400 screen. */
  readonly layers: readonly (readonly [number, number, number, number])[];
}

// The opening's other screens, from the scene routines and checked against
// a capture of the running game (game-details/opening.md). The two
// panoramas are shown before they start to pan.
export const SCREENS: readonly Screen[] = [
  {
    id: "koei",
    routine: 0x5402,
    palette: 0x2d8,
    layers: [
      [0, 0, 216, 96],
      [0, 1, 216, 224],
    ],
  },
  {
    id: "production",
    routine: 0x5402,
    palette: 0x2d8,
    layers: [[0, 2, 120, 188]],
  },
  {
    id: "series",
    routine: 0x5402,
    palette: 0x2d8,
    layers: [
      [0, 3, 248, 120],
      [0, 4, 128, 192],
    ],
  },
  {
    id: "uncharted-waters",
    routine: 0x5619,
    palette: 0x1e8,
    layers: [[1, 2, 120, 88]],
  },
  {
    id: "new-horizons",
    routine: 0x5619,
    palette: 0x248,
    layers: [[1, 3, 104, 80]],
  },
  {
    id: "sea",
    routine: 0x584a,
    palette: 0x128,
    layers: [
      [3, 0, 0, 100],
      [15, 0, 96, 330],
    ],
  },
  {
    id: "boarding",
    routine: 0x7bc2,
    palette: 0x128,
    layers: [
      [13, 0, 0, 100],
      [15, 9, 72, 330],
    ],
  },
  {
    id: "title",
    routine: 0x7def,
    palette: 0x368,
    layers: [
      [2, 0, 64, 54],
      [2, 2, 168, 310],
      [2, 1, 160, 350],
    ],
  },
];

/** OPEN.EXE's data segment, in the file. */
const DATA_SEGMENT = 0xa5e0;

/**
 * A palette from OPEN.EXE: 16 entries of blue, red, green, 0–15 each, as the
 * game's palettes are stored. 0–15 maps to 0–255 as in the main game's.
 */
function readPalette(exe: Buffer, offset: number): Rgb[] {
  const level = (value: number) => Math.floor((value * 65) / 4);
  return Array.from({ length: 16 }, (_, index) => {
    const at = DATA_SEGMENT + offset + index * 3;
    return [level(exe[at + 1]!), level(exe[at + 2]!), level(exe[at]!)] as const;
  });
}

interface Image {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
}

function blit(target: Image, source: Image, x: number, y: number): void {
  for (let row = 0; row < source.height; row++)
    target.pixels.set(
      source.pixels.subarray(
        row * source.width * 3,
        (row + 1) * source.width * 3,
      ),
      ((y + row) * target.width + x) * 3,
    );
}

function crop(
  image: Image,
  layer: Layer,
  width: number,
  height: number,
): Image {
  const pixels = new Uint8Array(width * height * 3);
  for (let row = 0; row < height; row++)
    pixels.set(
      image.pixels.subarray(
        ((layer.y + row) * image.width + layer.x) * 3,
        ((layer.y + row) * image.width + layer.x + width) * 3,
      ),
      row * width * 3,
    );
  return { width, height, pixels };
}

/**
 * The picture with its black background made transparent, cut to the
 * figures. The figures use the same black for hair and shadows, so the
 * background is the black reachable from the given edges around a smoothed
 * outline of everything colored: a disc of radius 12 closes the gaps in
 * hair and coats, and holes it encloses stay. Cut to the colored pixels.
 */
function cutout(
  image: Image,
  edges: readonly ("top" | "left" | "right" | "bottom")[],
): { image: Image; x: number; y: number } {
  const { width: W, height: H, pixels } = image;
  const RADIUS = 12;
  const disc: [number, number][] = [];
  for (let dy = -RADIUS; dy <= RADIUS; dy++)
    for (let dx = -RADIUS; dx <= RADIUS; dx++)
      if (dx * dx + dy * dy <= RADIUS * RADIUS) disc.push([dx, dy]);
  const dilate = (mask: Uint8Array): Uint8Array => {
    const result = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!mask[y * W + x]) continue;
        for (const [dx, dy] of disc) {
          const X = x + dx;
          const Y = y + dy;
          if (X >= 0 && Y >= 0 && X < W && Y < H) result[Y * W + X] = 1;
        }
      }
    return result;
  };
  const colored = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++)
    colored[i] =
      pixels[i * 3]! | pixels[i * 3 + 1]! | pixels[i * 3 + 2]! ? 1 : 0;
  // Closing: grow the colored pixels, then shrink them back.
  const grown = dilate(colored);
  const closed = dilate(grown.map((value) => 1 - value)).map(
    (value) => 1 - value,
  );
  const background = new Uint8Array(W * H);
  const queue: number[] = [];
  if (edges.includes("top")) for (let x = 0; x < W; x++) queue.push(x);
  if (edges.includes("bottom"))
    for (let x = 0; x < W; x++) queue.push((H - 1) * W + x);
  if (edges.includes("left")) for (let y = 0; y < H; y++) queue.push(y * W);
  if (edges.includes("right"))
    for (let y = 0; y < H; y++) queue.push(y * W + W - 1);
  while (queue.length) {
    const i = queue.pop()!;
    if (background[i] || closed[i]) continue;
    background[i] = 1;
    const x = i % W;
    if (x > 0) queue.push(i - 1);
    if (x < W - 1) queue.push(i + 1);
    if (i >= W) queue.push(i - W);
    if (i < W * (H - 1)) queue.push(i + W);
  }
  let left = W,
    top = H,
    right = -1,
    bottom = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (colored[y * W + x]) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
  const width = right - left + 1;
  const height = bottom - top + 1;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const from = (y + top) * W + x + left;
      const to = y * width + x;
      rgba.set(pixels.subarray(from * 3, from * 3 + 3), to * 4);
      rgba[to * 4 + 3] = background[from] ? 0 : 255;
    }
  return { image: { width, height, pixels: rgba }, x: left, y: top };
}

/** Each step's frame per overlay (null: the picture underneath). */
function timeline(animation: Blink | Table): (number | null)[][] {
  if (animation.kind === "table")
    return animation.steps.map((step) => [...step]);
  return Array.from({ length: animation.steps }, (_, step) =>
    animation.overlays.map(({ offset, period }) => {
      const phase = (step + offset) % period;
      return phase < 5 ? 2 - Math.abs(phase - 2) : null;
    }),
  );
}

/** One unit of the game's timer, in milliseconds (about 60.3 a second). */
const UNIT_MS = 1000 / 60.3;

/** A record as palette indices, one byte per pixel. */
function decodeIndices(record: Buffer): Image {
  const indices = Array.from(
    { length: 16 },
    (_, index) => [index, 0, 0] as const,
  );
  const image = decodeGraphRecord(record, indices);
  const pixels = new Uint8Array(image.width * image.height);
  for (let index = 0; index < pixels.length; index++)
    pixels[index] = image.pixels[index * 3]!;
  return { width: image.width, height: image.height, pixels };
}

/**
 * "Uncharted Waters" as `0x5619` plays it. Record 0, the lettering, is drawn
 * under a black palette; only its fourth plane matters afterwards. Record 1,
 * a water texture, is then copied into the other three planes 106 times
 * (`0x2CB4`), one line further down the texture each time and wrapping at
 * its 224 lines, so the water flows up through the letters. Steps last 5
 * units. For the first 90 the palette fades from black to `0x1B8` four
 * bytes at a time (`0x4CAE`, twice a step): bytes c, c + 12, c + 24, and
 * c + 36, c counting 0 to 11 over and over, each one unit toward the
 * target. Every byte moves once in six steps, and 15 units take 90. The
 * last 16 fade every byte at once to `0x1E8` (`0x4DE8`, which waits a unit
 * more, so these steps last 6), turning the water white. Record 2, drawn
 * next, matches that last frame pixel for pixel; the WebP holds it for a
 * second.
 */
async function writeWaterTitle(
  exe: Buffer,
  records: readonly Buffer[],
  output: string,
): Promise<void> {
  const letters = decodeIndices(records[0]!);
  const water = decodeIndices(records[1]!);
  const { width, height } = letters;
  const level = (value: number) => Math.floor((value * 65) / 4);
  const target = (offset: number) =>
    exe.subarray(DATA_SEGMENT + offset, DATA_SEGMENT + offset + 48);
  const toward = (palette: number[], index: number, goal: number) => {
    if (palette[index]! < goal) palette[index]!++;
    else if (palette[index]! > goal) palette[index]!--;
  };
  const palette = new Array<number>(48).fill(0);
  let counter = 0;
  const frames: Buffer[] = [];
  for (let step = 0; step < 106; step++) {
    if (step < 90)
      for (let call = 0; call < 2; call++, counter++)
        for (let quarter = 0; quarter < 4; quarter++) {
          const index = (counter % 12) + quarter * 12;
          toward(palette, index, target(0x1b8)[index]!);
        }
    else
      for (let index = 0; index < 48; index++)
        toward(palette, index, target(0x1e8)[index]!);
    const frame = Buffer.alloc(width * height * 3);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const color =
          (letters.pixels[y * width + x]! & 8) |
          (water.pixels[((y + step) % height) * width + x]! & 7);
        frame[(y * width + x) * 3] = level(palette[color * 3 + 1]!);
        frame[(y * width + x) * 3 + 1] = level(palette[color * 3 + 2]!);
        frame[(y * width + x) * 3 + 2] = level(palette[color * 3]!);
      }
    frames.push(frame);
  }
  const delays = frames.map((_, step) =>
    Math.round((step < 90 ? 5 : 6) * UNIT_MS),
  );
  delays[delays.length - 1] = 1000;
  await sharp(Buffer.concat(frames), {
    raw: {
      width,
      height: height * frames.length,
      channels: 3,
      pageHeight: height,
    },
  })
    .webp({ lossless: true, loop: 0, delay: delays })
    .toFile(join(output, "uncharted-waters.webp"));
}

export async function run(): Promise<void> {
  const output = await prepareOutput("opening");
  const exe = await readFile(join(repoRoot, "raw/OPEN.EXE"));
  const manifest = [];

  for (const scene of SCENES) {
    const palette = readPalette(exe, scene.palette);
    const records = readGraphRecords(
      await readFile(
        join(
          repoRoot,
          "raw/OPGRAPH",
          `OPGRAPH.${String(scene.part).padStart(3, "0")}`,
        ),
      ),
    );
    const decode = (record: number): Image =>
      decodeGraphRecord(records[record]!, palette);
    const main = decode(scene.main.record);
    const screen: Image = {
      width: 640,
      height: 400,
      pixels: new Uint8Array(640 * 400 * 3),
    };
    blit(screen, main, scene.main.x, scene.main.y);
    if (scene.patch)
      blit(screen, decode(scene.patch.record), scene.patch.x, scene.patch.y);
    const still = crop(screen, scene.main, main.width, main.height);
    let cut:
      { x: number; y: number; width: number; height: number } | undefined;
    if (scene.cutout) {
      const result = cutout(still, scene.cutout);
      await writePng(
        join(output, `${scene.id}-cutout.png`),
        result.image.pixels,
        result.image.width,
        result.image.height,
        4,
      );
      cut = {
        x: result.x,
        y: result.y,
        width: result.image.width,
        height: result.image.height,
      };
    }
    await writePng(
      join(output, `${scene.id}.png`),
      still.pixels,
      still.width,
      still.height,
      3,
    );

    // Each overlay frame on its own, positioned on the picture.
    const overlays = [];
    for (const [index, overlay] of scene.overlays.entries()) {
      const files = [];
      for (let frame = 0; frame < overlay.count; frame++) {
        const image = decode(overlay.first + frame);
        const file = `${scene.id}-${index}-${frame}.png`;
        await writePng(
          join(output, file),
          image.pixels,
          image.width,
          image.height,
          3,
        );
        files.push(file);
      }
      overlays.push({
        x: overlay.x - scene.main.x,
        y: overlay.y - scene.main.y,
        frames: files,
      });
    }

    // An animated preview of one pass. Blinks are drawn over the still; a
    // table plays on black, and the still follows it, held for a second.
    const steps = timeline(scene.animation);
    const onBlack = scene.animation.kind === "table";
    const frames: Buffer[] = [];
    for (const step of steps) {
      const frame: Image = onBlack
        ? { ...still, pixels: new Uint8Array(still.pixels.length) }
        : { ...still, pixels: Uint8Array.from(still.pixels) };
      step.forEach((index, overlay) => {
        if (index === null) return;
        const { x, y, first } = scene.overlays[overlay]!;
        blit(frame, decode(first + index), x - scene.main.x, y - scene.main.y);
      });
      frames.push(Buffer.from(frame.pixels));
    }
    const delay = Math.round(scene.animation.units * UNIT_MS);
    const delays = frames.map(() => delay);
    if (onBlack) {
      frames.push(Buffer.from(still.pixels));
      delays.push(1000);
    }
    await sharp(Buffer.concat(frames), {
      raw: {
        width: still.width,
        height: still.height * frames.length,
        channels: 3,
        pageHeight: still.height,
      },
    })
      .webp({ lossless: true, loop: 0, delay: delays })
      .toFile(join(output, `${scene.id}.webp`));

    manifest.push({
      id: scene.id,
      name: scene.name,
      width: still.width,
      height: still.height,
      still: `${scene.id}.png`,
      ...(cut && { cutout: { file: `${scene.id}-cutout.png`, ...cut } }),
      overlays,
      stepMs: delay,
      // Whether the steps play on black before the picture, not over it.
      onBlack,
      steps,
    });
  }
  await writeFile(
    join(output, "scenes.json"),
    JSON.stringify(manifest, null, 2),
  );

  // The other screens, each a 640 × 400 picture. A text layer's black is
  // left out, as the game draws text over what's there.
  const parts = new Map<number, Buffer[]>();
  const partRecords = async (part: number): Promise<Buffer[]> => {
    if (!parts.has(part))
      parts.set(
        part,
        readGraphRecords(
          await readFile(
            join(
              repoRoot,
              "raw/OPGRAPH",
              `OPGRAPH.${String(part).padStart(3, "0")}`,
            ),
          ),
        ),
      );
    return parts.get(part)!;
  };
  for (const screen of SCREENS) {
    const palette = readPalette(exe, screen.palette);
    const pixels = new Uint8Array(640 * 400 * 3);
    for (const [part, record, x, y] of screen.layers) {
      const image = decodeGraphRecord(
        (await partRecords(part))[record]!,
        palette,
      );
      const text = part === 15;
      for (let row = 0; row < image.height; row++)
        for (let column = 0; column < image.width; column++) {
          const from = (row * image.width + column) * 3;
          if (
            text &&
            !(
              image.pixels[from]! |
              image.pixels[from + 1]! |
              image.pixels[from + 2]!
            )
          )
            continue;
          if (x + column >= 640 || y + row >= 400) continue;
          pixels.set(
            image.pixels.subarray(from, from + 3),
            ((y + row) * 640 + x + column) * 3,
          );
        }
    }
    await writePng(
      join(output, `screen-${screen.id}.png`),
      pixels,
      640,
      400,
      3,
    );
  }
  await writeWaterTitle(exe, await partRecords(1), output);
  console.log(
    `Wrote ${manifest.length} opening scenes, ${SCREENS.length} screens, and the "Uncharted Waters" animation to ${output}`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href
)
  await run();
