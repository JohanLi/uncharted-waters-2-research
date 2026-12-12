// Sailing times. A route between two ports is found once on the world map
// (a shortest-time search for a few reference fleets) and stored as a
// profile: how many tile steps it takes on each heading in each wind and
// current. Any fleet's time is then the profile weighed with that fleet's
// own speeds, from the game's speed formula (game-details/at-sea.md).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { PORTS, ROOT, SHIPS, SHIP_BY_NAME, WIND_TABLE } from "./world.js";

const WIDTH = 2160;
const map = readFileSync(
  join(ROOT, "scripts/draw-world-map/output/world-map.bin"),
);
const windcur = readFileSync(join(ROOT, "raw/WINDCUR.DAT"));
const DX = [0, 1, 1, 1, 0, -1, -1, -1];
const DY = [-1, -1, 0, 1, 1, 1, 0, -1];

// The area the 51 ports lie in.
const X0 = 730,
  X1 = 1190,
  Y0 = 160,
  Y1 = 740;
const W = X1 - X0,
  H = Y1 - Y0;

export interface ShipAtSea {
  model: number;
  crew: number;
  load: number; // provisions and goods
  navLevel: number;
  seamanship: number;
}

// The load factor as the game computes it: -100 × load in 16 bits.
function loadFactor(load: number, capacity: number): number {
  let x = (-100 * load) & 0xffff;
  if (x >= 0x8000) x -= 0x10000;
  const factor = (Math.trunc(x / capacity) + 180) & 0xffff;
  return Math.min(150, factor);
}

/** One ship's speed for wind row 0–4 (0 = downwind) and wind speed 0–7. */
export function shipSpeed(ship: ShipAtSea, row: number, wind: number): number {
  const m = SHIPS[ship.model]!;
  const w = m.oared ? Math.max(3, wind) : wind;
  let f =
    Math.trunc((WIND_TABLE[row]![m.sailType]! * m.power * w) / 150) & 0xff;
  const crew = Math.min(100, Math.trunc((100 * ship.crew) / m.minCrew));
  f = Math.trunc((crew * f) / 100);
  f = Math.trunc((loadFactor(ship.load, m.capacity) * f) / 100) & 0xff;
  f = Math.min(30, f + Math.trunc((f * ship.navLevel) / 10));
  f = Math.min(40, Math.trunc((f * ship.seamanship) / 75));
  if (row >= 3) f = Math.trunc((m.tacking * f) / 100);
  return f;
}

/** The fleet's speed for each wind row and wind speed: 40 numbers. */
export function fleetSpeeds(ships: ShipAtSea[]): Uint8Array {
  const table = new Uint8Array(40);
  const oared = ships.some((s) => SHIPS[s.model]!.oared);
  for (let row = 0; row < 5; row++)
    for (let wind = 0; wind < 8; wind++) {
      let slowest = 255;
      for (const s of ships)
        slowest = Math.min(slowest, shipSpeed(s, row, wind));
      table[row * 8 + wind] = wind === 0 && !oared ? 0 : Math.max(2, slowest);
    }
  return table;
}

// Expected speed on heading h in a region whose wind byte is wb, over the
// four-hourly re-roll: speed base or base + 1, direction ±45° one time in 15
// each way.
function expectedSpeeds(table: Uint8Array): Float32Array {
  const out = new Float32Array(64 * 8);
  for (let wb = 0; wb < 64; wb++) {
    const base = wb & 7,
      dir = wb >> 3;
    const speeds = [base, Math.min(7, base + 1)];
    for (let h = 0; h < 8; h++) {
      let sum = 0;
      for (const [turn, weight] of [
        [0, 13 / 15],
        [1, 1 / 15],
        [7, 1 / 15],
      ]) {
        const diff = (dir + turn! - h + 16) & 7;
        const row = diff > 4 ? 8 - diff : diff;
        for (const s of speeds) sum += (weight! * table[row * 8 + s]!) / 2;
      }
      out[wb * 8 + h] = sum;
    }
  }
  return out;
}

// The current's push along heading h, in the same half-knot units.
const CURRENT = new Float32Array(64 * 8);
for (let cb = 0; cb < 64; cb++) {
  const speed = cb & 7,
    dir = cb >> 3;
  for (let h = 0; h < 8; h++) {
    const dot = DX[dir]! * DX[h]! + DY[dir]! * DY[h]!;
    CURRENT[cb * 8 + h] = (speed * dot) / (DX[h] !== 0 && DY[h] !== 0 ? 2 : 1);
  }
}

const region = (x: number, y: number) =>
  Math.floor(y / 72) * 30 + Math.floor(x / 72);
const windAt = (x: number, y: number) => windcur[region(x, y)]! & 63;
const currentAt = (x: number, y: number) => windcur[900 + region(x, y)]! & 63;
const water = (x: number, y: number) =>
  map[y * WIDTH + x]! < 0x34 &&
  map[y * WIDTH + x + 1]! < 0x34 &&
  map[(y + 1) * WIDTH + x]! < 0x34 &&
  map[(y + 1) * WIDTH + x + 1]! < 0x34;

// Where a fleet's 2 × 2 block can lie to call at each port.
const berths: number[][] = PORTS.map((p) => {
  const cells: number[] = [];
  for (let reach = 2; reach <= 4 && cells.length === 0; reach++)
    for (let y = p.y - reach; y <= p.y + reach; y++)
      for (let x = p.x - reach; x <= p.x + reach; x++)
        if (water(x, y)) cells.push((y - Y0) * W + (x - X0));
  if (cells.length === 0) throw new Error(`no berth at ${p.name}`);
  return cells;
});

const ticksPerStep = (
  expected: Float32Array,
  wb: number,
  cb: number,
  h: number,
) => 60 / Math.max(1, expected[wb * 8 + h]! + CURRENT[cb * 8 + h]!);

// Shortest-time search from one port for one reference fleet; returns the
// profile of the route to every other port.
function search(from: number, expected: Float32Array): Map<number, number>[] {
  const dist = new Float32Array(W * H).fill(Infinity);
  const prev = new Int8Array(W * H).fill(-1);
  const heap: number[] = [];
  const push = (cell: number) => {
    let i = heap.length;
    heap.push(cell);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (dist[heap[parent]!]! <= dist[heap[i]!]!) break;
      [heap[parent], heap[i]] = [heap[i]!, heap[parent]!];
      i = parent;
    }
  };
  const pop = () => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        let best = i;
        const l = 2 * i + 1,
          r = l + 1;
        if (l < heap.length && dist[heap[l]!]! < dist[heap[best]!]!) best = l;
        if (r < heap.length && dist[heap[r]!]! < dist[heap[best]!]!) best = r;
        if (best === i) break;
        [heap[best], heap[i]] = [heap[i]!, heap[best]!];
        i = best;
      }
    }
    return top;
  };
  for (const cell of berths[from]!) {
    dist[cell] = 0;
    push(cell);
  }
  const done = new Uint8Array(W * H);
  while (heap.length > 0) {
    const cell = pop();
    if (done[cell]) continue;
    done[cell] = 1;
    const x = (cell % W) + X0,
      y = Math.floor(cell / W) + Y0;
    const wb = windAt(x, y),
      cb = currentAt(x, y);
    for (let h = 0; h < 8; h++) {
      const nx = x + DX[h]!,
        ny = y + DY[h]!;
      if (nx < X0 || nx >= X1 - 1 || ny < Y0 || ny >= Y1 - 1 || !water(nx, ny))
        continue;
      const next = (ny - Y0) * W + (nx - X0);
      const d = dist[cell]! + ticksPerStep(expected, wb, cb, h);
      if (d < dist[next]!) {
        dist[next] = d;
        prev[next] = h;
        push(next);
      }
    }
  }
  return PORTS.map((_, to) => {
    const profile = new Map<number, number>();
    if (to === from) return profile;
    let cell = berths[to]!.reduce((a, b) => (dist[b]! < dist[a]! ? b : a));
    if (!isFinite(dist[cell]!))
      throw new Error(`no route ${PORTS[from]!.name} → ${PORTS[to]!.name}`);
    while (prev[cell]! >= 0) {
      const h = prev[cell]!;
      const x = (cell % W) + X0 - DX[h]!,
        y = Math.floor(cell / W) + Y0 - DY[h]!;
      const key = (windAt(x, y) << 9) | (currentAt(x, y) << 3) | h;
      profile.set(key, (profile.get(key) ?? 0) + 1);
      cell = (y - Y0) * W + (x - X0);
    }
    return profile;
  });
}

// Reference fleets the routes are searched for: a Venetian Galeass, a Light
// Galley and a Nao, each loaded, under a middling captain.
const REFERENCES: ShipAtSea[] = [
  {
    model: SHIP_BY_NAME.get("Venetian Galeass")!,
    crew: 60,
    load: 900,
    navLevel: 3,
    seamanship: 72,
  },
  {
    model: SHIP_BY_NAME.get("Light Galley")!,
    crew: 5,
    load: 100,
    navLevel: 1,
    seamanship: 70,
  },
  {
    model: SHIP_BY_NAME.get("Nao")!,
    crew: 25,
    load: 420,
    navLevel: 2,
    seamanship: 70,
  },
];

type Profile = { keys: Uint16Array; counts: Uint16Array };
let routes: Profile[][][] | null = null; // [reference][from][to]

function loadRoutes(): Profile[][][] {
  const directory = join(ROOT, "scripts/trade-planner/output");
  const file = join(directory, "routes.json");
  if (existsSync(file)) {
    const stored: number[][][][] = JSON.parse(readFileSync(file, "utf8"));
    return stored.map((byFrom) =>
      byFrom.map((byTo) =>
        byTo.map((flat) => ({
          keys: Uint16Array.from(flat.filter((_, i) => i % 2 === 0)),
          counts: Uint16Array.from(flat.filter((_, i) => i % 2 === 1)),
        })),
      ),
    );
  }
  const stored = REFERENCES.map((reference) => {
    const expected = expectedSpeeds(fleetSpeeds([reference]));
    return PORTS.map((_, from) =>
      search(from, expected).map((profile) => [...profile.entries()].flat()),
    );
  });
  mkdirSync(directory, { recursive: true });
  writeFileSync(file, JSON.stringify(stored));
  return loadRoutes();
}

function profileTicks(
  expected: Float32Array,
  from: number,
  to: number,
): number {
  let best = Infinity;
  for (const byFrom of routes!) {
    const { keys, counts } = byFrom[from]![to]!;
    let ticks = 0;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i]!;
      ticks +=
        counts[i]! * ticksPerStep(expected, k >> 9, (k >> 3) & 63, k & 7);
    }
    if (ticks < best) best = ticks;
  }
  return best;
}

const cache = new Map<
  string,
  { expected: Float32Array; rows: (Float32Array | undefined)[] }
>();

/** Ticks to sail from one port to every other at these fleet speeds. */
export function sailingTimesFrom(
  table: Uint8Array,
  from: number,
): Float32Array {
  routes ??= loadRoutes();
  const key = String.fromCharCode(...table);
  let entry = cache.get(key);
  if (!entry) {
    if (cache.size > 20000) cache.clear();
    cache.set(key, (entry = { expected: expectedSpeeds(table), rows: [] }));
  }
  let row = entry.rows[from]!;
  if (!row) {
    row = entry.rows[from] = new Float32Array(PORTS.length);
    for (let to = 0; to < PORTS.length; to++)
      if (to !== from) row[to] = profileTicks(entry.expected, from, to);
  }
  return row;
}

let nominal: Float32Array | null = null;
/** Days between every pair of ports for a loaded Venetian Galeass: a yardstick for distances. */
export function nominalDays(): Float32Array {
  if (nominal) return nominal;
  const n = PORTS.length;
  const table = fleetSpeeds([REFERENCES[0]!]);
  nominal = new Float32Array(n * n);
  for (let from = 0; from < n; from++) {
    const row = sailingTimesFrom(table, from);
    for (let to = 0; to < n; to++) nominal[from * n + to] = row[to]! / 72;
  }
  return nominal;
}
