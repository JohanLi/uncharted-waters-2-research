// Checks the player's replay of the opening against the emulator: replays
// output/trace.json through the TypeScript routines (player/routines.ts)
// and compares the screen at every tick with the hash trace.py recorded, in
// the DAC's 6-bit values.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { repoRoot } from "../shared.js";
import { Machine } from "./player/routines.js";

interface TraceEvent {
  readonly t: number;
  readonly call?: number;
  readonly stack?: readonly number[];
  readonly decode?: readonly [number, number];
  readonly dest?: number;
  readonly size?: number;
  readonly blob?: number;
  readonly pal?: readonly number[];
}

export async function run(): Promise<void> {
  const output = join(repoRoot, "scripts/intro/output");
  const trace = JSON.parse(
    await readFile(join(output, "trace.json"), "utf8"),
  ) as { events: TraceEvent[]; hashes: string[] };
  const pictures = await readFile(join(output, "decodes.bin"));
  const machine = new Machine();

  const screenHash = (): string => {
    const values = Buffer.alloc(400 * 640 * 3);
    const [p0, p1, p2, p3] = machine.vga.planes;
    let index = 0;
    for (let offset = 40 * 80; offset < 440 * 80; offset++)
      for (let bit = 7; bit >= 0; bit--) {
        const color =
          ((p0![offset]! >> bit) & 1) |
          (((p1![offset]! >> bit) & 1) << 1) |
          (((p2![offset]! >> bit) & 1) << 2) |
          (((p3![offset]! >> bit) & 1) << 3);
        for (let channel = 0; channel < 3; channel++)
          values[index++] = machine.vga.dac[color * 3 + channel]!;
      }
    return createHash("md5").update(values).digest("hex").slice(0, 12);
  };

  // The screen at tick n shows the calls made before n and the palette
  // recorded at n.
  let next = 0;
  const wrong: number[] = [];
  for (let tick = 1; tick <= trace.hashes.length; tick++) {
    for (; next < trace.events.length; next++) {
      const event = trace.events[next]!;
      if (event.pal ? event.t > tick : event.t >= tick) break;
      if (event.call !== undefined) machine.call(event.call, event.stack!);
      else if (event.decode)
        machine.memory.set(
          pictures.subarray(event.blob!, event.blob! + event.size!),
          event.dest!,
        );
      else if (event.pal)
        event.pal.forEach((value, index) => (machine.vga.dac[index] = value));
    }
    if (screenHash() !== trace.hashes[tick - 1]) wrong.push(tick);
  }
  console.log(
    wrong.length
      ? `${wrong.length} of ${trace.hashes.length} ticks differ, first ${wrong.slice(0, 10).join(", ")}`
      : `All ${trace.hashes.length} ticks match the emulator`,
  );
  if (wrong.length) process.exitCode = 1;
}

if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href
)
  await run();
