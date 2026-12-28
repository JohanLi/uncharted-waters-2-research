// Packs the opening's trace for the remake: what trace.py records by running
// OPEN.EXE (every call to its drawing routines, every picture it decodes, its
// palette, each at its timer tick), with the capture's timing from
// timing.json. Run trace.py first (see its docstring). Writes opening.json
// and opening-pictures.bin.gz to ../../opening, which is kept in the
// repository with the music (sound.py and render-music.sh).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

import { join } from "node:path";

import { repoRoot } from "../shared.js";

interface TraceEvent {
  readonly t: number;
  readonly call?: number;
  readonly stack?: readonly number[];
  readonly decode?: readonly [number, number];
  readonly dest?: number;
  readonly size?: number;
  readonly blob?: number;
  readonly pal?: readonly number[];
  readonly scene?: number;
  readonly end?: boolean;
}

/**
 * The scenes in the order the main routine plays them (DS:0x0774), each a
 * chapter. The three women and the two men share one: their text panels are
 * one sentence, "Some provided help and support, while others were
 * determined to stand in their way."
 */
const CHAPTERS: (string | null)[] = [
  "KOEI",
  "Uncharted Waters",
  "At sea",
  "João",
  "Catalina",
  "Otto",
  "Ernst",
  "Pietro",
  "Ali",
  "Friends and foes",
  null,
  "Boarding",
  "Title",
];

const DIGITS =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/";

export async function run(): Promise<void> {
  const directory = join(repoRoot, "scripts/intro");
  const output = join(directory, "output");
  const trace = JSON.parse(
    await readFile(join(output, "trace.json"), "utf8"),
  ) as { events: TraceEvent[] };
  const decoded = await readFile(join(output, "decodes.bin"));
  const { timing, musicStart } = JSON.parse(
    await readFile(join(directory, "timing.json"), "utf8"),
  ) as { timing: [number, number][]; musicStart: number };

  const events: (number | string)[][] = [];
  const chapters: { title: string; tick: number }[] = [];
  const pictures: Buffer[] = [];
  let picturesLength = 0;
  let ticks = 0;
  // A chapter starts where its scene clears the screen (0x0A08), if it
  // does before drawing: scenes start by holding the last one's picture.
  let pendingChapter: { title: string; tick: number } | undefined;
  for (const event of trace.events) {
    if (pendingChapter && event.call !== undefined) {
      if (event.call === 0x0a08) pendingChapter.tick = event.t;
      pendingChapter = undefined;
    }
    const title = event.scene === undefined ? null : CHAPTERS[event.scene];
    if (title) {
      pendingChapter = { title, tick: event.t };
      chapters.push(pendingChapter);
    }
    if (event.end) ticks = event.t;
    else if (event.call !== undefined)
      events.push([event.t, 0, event.call, ...event.stack!.slice(0, 7)]);
    else if (event.decode) {
      pictures.push(decoded.subarray(event.blob!, event.blob! + event.size!));
      events.push([event.t, 1, event.dest!, picturesLength, event.size!]);
      picturesLength += event.size!;
    } else if (event.pal)
      // Logged when the tick it shows on begins; the player applies events
      // before the tick after theirs.
      events.push([
        event.t - 1,
        2,
        event.pal.map((value) => DIGITS[value]).join(""),
      ]);
  }
  // Stable, so calls stay in order within a tick.
  events.sort((a, b) => (a[0] as number) - (b[0] as number));

  const picturesBin = Buffer.concat(pictures);

  const packed = join(repoRoot, "opening");
  await mkdir(packed, { recursive: true });
  await writeFile(
    join(packed, "opening.json"),
    JSON.stringify({ ticks, timing, musicStart, chapters, events }),
  );
  await writeFile(
    join(packed, "opening-pictures.bin.gz"),
    gzipSync(picturesBin, { level: 9 }),
  );

  console.log(
    `Wrote ${events.length} events over ${ticks} ticks and ${picturesLength} bytes of pictures to ${packed}`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href
)
  await run();
