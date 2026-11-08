// The Fleet Info formation, drawn as MAIN.EXE draws it
// (game-details/fleet-info.md#fleet-info): the sea tile at DATA1.014 0x2BA0
// over the screen, then each ship's GRAPH.DAT picture (record 28 + type) at the
// ten formation places, in the Info palette. The panel below is left out.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { readPaletteAt } from "../draw-world-map/tilesets.js";
import { decodeGraphRecord, readGraphRecords } from "../art/graph-format.js";
import { prepareOutput, repoRoot, writePng } from "../shared.js";

const WIDTH = 640;
const HEIGHT = 304;
const INFO_PALETTE = 0xab6e;
const SEA_TILE = 0x2ba0;
const FIRST_SHIP_RECORD = 28;
const FULL_RIGGED_SHIP = 16;
const VENETIAN_GALEASS = 20;
// In fleet order, so the first is the flagship.
const FLEET = [FULL_RIGGED_SHIP, ...Array<number>(6).fill(VENETIAN_GALEASS)];
const PLACES = [
  [256, 160],
  [384, 64],
  [128, 64],
  [256, 16],
  [128, 208],
  [384, 208],
  [0, 16],
  [0, 160],
  [512, 16],
  [512, 160],
] as const;

export async function run(): Promise<void> {
  const output = await prepareOutput("fleet-screen");
  const exe = await readFile(join(repoRoot, "raw/MAIN.EXE"));
  const tiles = await readFile(join(repoRoot, "raw/DATA1/DATA1.014"));
  const records = readGraphRecords(
    await readFile(join(repoRoot, "raw/GRAPH.DAT")),
  );
  const palette = readPaletteAt(exe, INFO_PALETTE);
  const pixels = new Uint8Array(WIDTH * HEIGHT * 3);

  // Two 8-pixel cells across, 16 rows, 4 bytes a cell: one for each colour bit.
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const cell = (x % 16) >> 3;
      const bit = 0x80 >> (x % 8);
      const at = SEA_TILE + ((y % 16) * 2 + cell) * 4;
      const colour =
        (tiles[at]! & bit ? 1 : 0) |
        (tiles[at + 1]! & bit ? 2 : 0) |
        (tiles[at + 2]! & bit ? 4 : 0) |
        (tiles[at + 3]! & bit ? 8 : 0);
      pixels.set(palette[colour]!, (y * WIDTH + x) * 3);
    }

  FLEET.forEach((type, place) => {
    const [left, top] = PLACES[place]!;
    const ship = decodeGraphRecord(records[FIRST_SHIP_RECORD + type]!, palette);
    for (let y = 0; y < ship.height; y++)
      pixels.set(
        ship.pixels.subarray(y * ship.width * 3, (y + 1) * ship.width * 3),
        ((top + y) * WIDTH + left) * 3,
      );
  });

  await writePng(join(output, "fleet.png"), pixels, WIDTH, HEIGHT, 3);
}

if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href
)
  await run();
