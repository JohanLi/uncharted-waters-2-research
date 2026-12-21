// The duel screen at the start of a duel, composed from the game's own files
// the way MAIN.EXE draws it (game-details/dueling.md#the-duel-screen): GRAPH.DAT
// records 23 and 24, the backdrop strips in DATA1.000–003, the fencers in
// IAP<n>.LZW and IAE1.LZW, the portraits, and MAIN.EXE's font and window tiles.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

import { readPaletteAt, type Rgb } from "../draw-world-map/tilesets.js";
import { decodeGraphRecord, readGraphRecords } from "../art/graph-format.js";
import { prepareOutput, repoRoot, writePng } from "../shared.js";

const WIDTH = 640;
const HEIGHT = 400;
const BATTLE_PALETTE = 0xa0f0;
const FONT = 0x443ca; // file offset of the glyphs for codes 0x20–0x7F
const STRIP = { x: 128, y: 176, cells: 48, rows: 120 };
const FAMILIES = { straight: 0, fencing: 1, curved: 2, heavy: 3 } as const;

interface Fighter {
  first: string;
  last: string;
  portrait: string;
  weapon: string;
  armor: string;
  family: number;
}
/** Mid-exchange: each side's move and how far into its animation it is. */
interface Exchange {
  attack: 0 | 1 | 2;
  defense: 0 | 1 | 2;
  step: number;
  turn: number;
  opponentPoints: number;
}
// dueling.md, Exchange animation: (x code << 4) | frame; frames 6 and up are
// frame n − 6 of the move's pose, x is code − 1 for the protagonist and
// −(code − 1) for the opponent.
const ATTACKS = [
  [0x06, 0x01, 0x07, 0x08, 0x00, 0x01],
  [0x06, 0x07, 0x08, 0x09, 0x00, 0x01],
  [0x06, 0x07, 0x08, 0x08, 0x00, 0x01],
];
const DEFENSES = [
  [0x01, 0x16, 0x17, 0x17, 0x18, 0x11],
  [0x01, 0x16, 0x17, 0x17, 0x18, 0x11],
  [0x06, 0x17, 0x27, 0x28, 0x28, 0x21],
];
interface Duel {
  file: string;
  atSea: boolean;
  exchange?: Exchange;
  protagonist: Fighter & { fencer: number };
  opponent: Fighter;
}

class Screen {
  readonly pixels = new Uint8Array(WIDTH * HEIGHT);
  set(x: number, y: number, color: number) {
    if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT)
      this.pixels[y * WIDTH + x] = color;
  }
  or(x: number, y: number, color: number) {
    if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT)
      this.pixels[y * WIDTH + x]! |= color;
  }
  fill(x: number, y: number, width: number, height: number, color: number) {
    for (let row = 0; row < height; row++)
      for (let column = 0; column < width; column++)
        this.set(x + column, y + row, color);
  }
}

/** Cells of 8 pixels in 4 bytes: color bits 0, 1, 2, then a mask. Where the
 * mask is set the color is ORed onto what's below; elsewhere it replaces it. */
function blit(
  screen: Screen,
  data: Uint8Array,
  x: number,
  y: number,
  cells: number,
  rows: number,
  { masked = true, clip }: { masked?: boolean; clip?: [number, number] } = {},
) {
  let at = 0;
  for (let row = 0; row < rows; row++)
    for (let cell = 0; cell < cells; cell++, at += 4)
      for (let pixel = 0; pixel < 8; pixel++) {
        const bit = 0x80 >> pixel;
        const px = x + cell * 8 + pixel;
        if (clip && (px < clip[0] || px >= clip[1])) continue;
        const color =
          (data[at]! & bit ? 1 : 0) |
          (data[at + 1]! & bit ? 2 : 0) |
          (data[at + 2]! & bit ? 4 : 0);
        if (masked && data[at + 3]! & bit) screen.or(px, y + row, color);
        else screen.set(px, y + row, color);
      }
}

/** A frame of a fencer's member: 8-byte entries of x and width in cells, y and
 * height in rows, and a big-endian data offset. */
function frameOf(member: Buffer, frame: number) {
  const entry = frame * 8;
  const start = member.readUInt32BE(entry + 4);
  const cells = member[entry + 2]!;
  const rows = member[entry + 3]!;
  return {
    x: member.readInt8(entry),
    y: member.readInt8(entry + 1),
    cells,
    rows,
    data: member.subarray(start, start + cells * rows * 4),
  };
}

function text(
  screen: Screen,
  exe: Buffer,
  value: string,
  column: number,
  y: number,
  foreground = 0,
  background = 7,
) {
  [...value].forEach((character, index) => {
    const glyph = FONT + (character.charCodeAt(0) - 0x20) * 16;
    const x = (column + index) * 8;
    for (let row = 0; row < 16; row++) {
      const raw = exe[glyph + row]!;
      const bold = raw | ((raw << 1) & 0xff); // style 1: bold
      for (let pixel = 0; pixel < 8; pixel++)
        screen.set(
          x + pixel,
          y + row,
          bold & (0x80 >> pixel) ? foreground : background,
        );
    }
  });
}

/** An ordinary window (ports.md, 0xC67B), from 8 × 8 tiles in DATA1.014. */
function drawWindow(
  screen: Screen,
  tiles: Buffer,
  column: number,
  top: number,
  columns: number,
  height: number,
  style: number,
) {
  const tile = (offset: number, x: number, y: number) =>
    blit(screen, tiles.subarray(offset, offset + 32), x, y, 1, 8, {
      masked: false,
    });
  const left = column * 8;
  const right = (column + columns - 1) * 8;
  const bottom = top + height - 8;
  const edge = 0x2ca0 + 0x80 * style;
  for (let x = left + 8; x < right; x += 8) {
    tile(edge, x, top);
    tile(edge + 0x60, x, bottom);
  }
  for (let y = top + 8; y < bottom; y += 8) {
    tile(edge + 0x20, left, y);
    tile(edge + 0x40, right, y);
  }
  tile(0x2c20, left, top);
  tile(0x2c40, right, top);
  tile(0x2c60, left, bottom);
  tile(0x2c80, right, bottom);
  screen.fill(left + 8, top + 8, right - left - 8, bottom - top - 8, 7);
}

const name = (fighter: Fighter) =>
  `${fighter.first.padStart(12)} ${fighter.last}`;

async function draw(duel: Duel, output: string) {
  const exe = await readFile(join(repoRoot, "raw/MAIN.EXE"));
  const graph = readGraphRecords(
    await readFile(join(repoRoot, "raw/GRAPH.DAT")),
  );
  const palette: Rgb[] = readPaletteAt(exe, BATTLE_PALETTE);
  const indexOf = new Map(palette.map((rgb, index) => [rgb.join(), index]));
  const data1 = (n: number) =>
    readFile(join(repoRoot, `raw/DATA1/DATA1.${String(n).padStart(3, "0")}`));
  const screen = new Screen();

  const stamp = (record: number, x: number, y: number) => {
    const image = decodeGraphRecord(graph[record]!, palette);
    for (let row = 0; row < image.height; row++)
      for (let column = 0; column < image.width; column++) {
        const at = (row * image.width + column) * 3;
        const color = indexOf.get(
          `${image.pixels[at]},${image.pixels[at + 1]},${image.pixels[at + 2]}`,
        );
        screen.set(x + column, y + row, color ?? 0);
      }
  };
  stamp(23, 0, 0);
  if (!duel.atSea) stamp(24, 80, 168);

  // The backdrop, the fencers, then the foreground at sea.
  blit(
    screen,
    await data1(duel.atSea ? 0 : 1),
    STRIP.x,
    STRIP.y,
    STRIP.cells,
    STRIP.rows,
    { masked: false },
  );
  const opponentPoints = duel.exchange?.opponentPoints ?? 100;
  const pos = Math.floor(opponentPoints / 20);
  const windowX = 184 + 8 * pos;
  const clip: [number, number] = [windowX, windowX + 24 * 8];
  const fencer = async (
    file: string,
    family: number,
    sign: 1 | -1,
    pose: number,
    code: number,
  ) => {
    const moving = code & 0xf;
    const frameIndex = moving >= 6 ? moving - 6 : moving;
    const memberPose = moving >= 6 ? pose : 0;
    const x = sign * ((code >> 4) - 1);
    for (const member of [5 * memberPose, 5 * memberPose + 1 + family]) {
      const bytes = await readFile(
        join(
          repoRoot,
          "raw",
          file,
          `${file}.${String(member).padStart(3, "0")}`,
        ),
      );
      const frame = frameOf(bytes, frameIndex);
      blit(
        screen,
        frame.data,
        windowX + (frame.x + x) * 8,
        STRIP.y + frame.y,
        frame.cells,
        frame.rows,
        { clip },
      );
    }
  };
  const exchange = duel.exchange;
  await fencer(
    `IAP${duel.protagonist.fencer}`,
    duel.protagonist.family,
    1,
    exchange ? exchange.attack + 1 : 0,
    exchange ? ATTACKS[exchange.attack]![exchange.step]! : 0x00,
  );
  await fencer(
    "IAE1",
    duel.opponent.family,
    -1,
    exchange ? exchange.defense + 4 : 0,
    exchange ? DEFENSES[exchange.defense]![exchange.step]! : 0x00,
  );
  if (duel.atSea) {
    blit(screen, await data1(2), STRIP.x, STRIP.y, 9, STRIP.rows);
    blit(screen, await data1(3), STRIP.x + 39 * 8, STRIP.y, 9, STRIP.rows);
  }

  // Names, equipment, the turn box, and the balance.
  text(screen, exe, name(duel.opponent), 12, 24);
  text(screen, exe, name(duel.protagonist), 42, 24);
  text(screen, exe, duel.opponent.weapon, 25, 56);
  text(screen, exe, duel.opponent.armor, 25, 80);
  text(screen, exe, duel.protagonist.weapon.padStart(14), 41, 56);
  text(screen, exe, duel.protagonist.armor.padStart(14), 41, 80);
  screen.fill(208, 112, 224, 48, 7);
  // "Turn  %2d  ", then a two-byte colon that draws as a blank two columns
  // wide (the stub 0x9A4C, 0x9E6E), a space, and "Attack" from column 41.
  text(screen, exe, `Turn  ${String(exchange?.turn ?? 1).padStart(2)}`, 28, 128);
  text(screen, exe, "Attack", 41, 128, 1);
  text(screen, exe, `${String(opponentPoints).padStart(3)}   `, 23, 360);
  text(screen, exe, `${String(200 - opponentPoints).padStart(3)}   `, 51, 360);

  // The picker for the first attack.
  if (!exchange) {
    const tiles = await data1(14);
    drawWindow(screen, tiles, 70, 240, 10, 96, 0);
    ["Thrust", "Slash", "Strike"].forEach((item, index) =>
      text(screen, exe, item, 72, 256 + 24 * index),
    );
  }

  const rgb = new Uint8Array(WIDTH * HEIGHT * 3);
  screen.pixels.forEach((color, index) =>
    rgb.set(palette[color]!, index * 3),
  );
  const base = sharp(Buffer.from(rgb), {
    raw: { width: WIDTH, height: HEIGHT, channels: 3 },
  });
  const portrait = (fighter: Fighter) =>
    join(
      repoRoot,
      "uncharted-waters-2/public/images/characters",
      `${fighter.portrait}.png`,
    );
  await base
    .composite([
      { input: portrait(duel.opponent), left: 96, top: 56 },
      { input: portrait(duel.protagonist), left: 480, top: 56 },
    ])
    .png()
    .toFile(join(output, duel.file));
}

export async function run(): Promise<void> {
  const output = await prepareOutput("duel-screen");
  await draw(
    {
      file: "duel-at-sea.png",
      atSea: true,
      protagonist: {
        first: "Joao",
        last: "Franco",
        portrait: "joao-franco",
        weapon: "Blue Crescent",
        armor: "Errol's Plate",
        family: FAMILIES.heavy,
        fencer: 1,
      },
      // Navigation Level 18, Battle Level 32: Plate Mail and a Flamberge.
      opponent: {
        first: "Khayr",
        last: "ad-Din",
        portrait: "khayr-ad-din",
        weapon: "Flamberge",
        armor: "Plate Mail",
        family: FAMILIES.fencing,
      },
    },
    output,
  );
  const otto: Duel = {
    file: "duel-in-port.png",
    atSea: false,
    protagonist: {
      first: "Otto",
      last: "Baynes",
      portrait: "otto-baynes",
      weapon: "Short Sword",
      armor: "Leather Armor",
      family: FAMILIES.straight,
      fencer: 3,
    },
    // Navigation Level 7, Battle Level 10: Chain Mail and a Scimitar.
    opponent: {
      first: "Matthew",
      last: "Loy",
      portrait: "matthew-loy",
      weapon: "Scimitar",
      armor: "Chain Mail",
      family: FAMILIES.curved,
    },
  };
  // Mid-duel: Otto's Slash meeting Matthew's Block, on turn 4, ahead 130 to 70.
  await draw(
    {
      ...otto,
      exchange: { attack: 1, defense: 1, step: 3, turn: 4, opponentPoints: 70 },
    },
    output,
  );
}

if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href
)
  await run();
