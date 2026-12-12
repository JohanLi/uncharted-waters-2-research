// pnpm trade-loops: which pairs of nearby ports pay best for a fleet that
// shuttles between them, anywhere in the world, once the start is behind it.
// Each pair is played by the page's four rules until its prices settle, and
// the settled profit per day is reported.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { fleetSpeeds } from "./sailing.js";
import { applyBuy, applySell, buyPrice } from "./sim.js";
import { GOODS, ROOT, SHIP_BY_NAME, WIND_TABLE } from "./world.js";

const json = (path: string) =>
  JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const rawPorts = json("scripts/ports/output/ports.json").slice(0, 100);
const rawPortMarkets = json("scripts/goods/output/port-markets.json");
const rawMarkets = json("scripts/goods/output/markets.json");
const map = readFileSync(
  join(ROOT, "scripts/draw-world-map/output/world-map.bin"),
);
const windcur = readFileSync(join(ROOT, "raw/WINDCUR.DAT"));
void WIND_TABLE;

const CAPITALS = new Set([
  "Lisbon",
  "Seville",
  "Istanbul",
  "London",
  "Genoa",
  "Amsterdam",
]);
interface Offer {
  good: number;
  base: number;
  minEconomy: number;
  specialty: boolean;
}
interface PortInfo {
  name: string;
  x: number;
  y: number;
  economy: number;
  rates: number[];
  sale: number[];
  offers: Offer[];
  nation: number;
  capital: boolean;
}
const PORTS: PortInfo[] = rawPorts.map((p: any, id: number) => {
  const pm = rawPortMarkets[id];
  const market = rawMarkets[pm.market];
  const offers: Offer[] = market.listed.map((l: any) => ({
    good: l.good,
    base: l.purchasePrice,
    minEconomy: l.minimumEconomy,
    specialty: false,
  }));
  if (pm.specialty)
    offers.push({
      good: pm.specialty.good,
      base: pm.specialty.basePrice,
      minEconomy: pm.specialty.minimumEconomy,
      specialty: true,
    });
  const top = Math.max(...p.allegiances);
  return {
    name: p.name,
    x: p.position.x,
    y: p.position.y,
    economy: p.economy,
    rates: pm.categoryRates,
    sale: market.salePrices,
    offers,
    nation: top >= 75 ? p.allegiances.indexOf(top) : 6,
    capital: CAPITALS.has(p.name),
  };
});

// ---- Sailing time between nearby ports, for a mature fleet of Venetian Galeasses ----
const GALEASS = SHIP_BY_NAME.get("Venetian Galeass")!;
const SPEEDS = fleetSpeeds([
  { model: GALEASS, crew: 60, load: 880, navLevel: 8, seamanship: 75 },
]);
const DX = [0, 1, 1, 1, 0, -1, -1, -1],
  DY = [-1, -1, 0, 1, 1, 1, 0, -1];
const W = 2160,
  H = 1080,
  REACH = 170;
const water = (x: number, y: number) =>
  x >= 0 &&
  y >= 0 &&
  x < W - 1 &&
  y < H - 1 &&
  map[y * W + x]! < 0x34 &&
  map[y * W + x + 1]! < 0x34 &&
  map[(y + 1) * W + x]! < 0x34 &&
  map[(y + 1) * W + x + 1]! < 0x34;
function stepCost(season: number): Float32Array {
  // ticks per tile for each region and heading
  const out = new Float32Array(450 * 8);
  for (let region = 0; region < 450; region++) {
    const wb = windcur[season * 450 + region]! & 63,
      cb = windcur[900 + region]! & 63;
    for (let h = 0; h < 8; h++) {
      let speed = 0;
      for (const [turn, weight] of [
        [0, 13 / 15],
        [1, 1 / 15],
        [7, 1 / 15],
      ] as const) {
        const diff = ((wb >> 3) + turn - h + 16) & 7;
        const row = diff > 4 ? 8 - diff : diff;
        for (const s of [wb & 7, Math.min(7, (wb & 7) + 1)])
          speed += (weight * SPEEDS[row * 8 + s]!) / 2;
      }
      const dot = DX[cb >> 3]! * DX[h]! + DY[cb >> 3]! * DY[h]!;
      const current = ((cb & 7) * dot) / (DX[h] !== 0 && DY[h] !== 0 ? 2 : 1);
      out[region * 8 + h] = 60 / Math.max(1, speed + current);
    }
  }
  return out;
}
const COSTS = [stepCost(0), stepCost(1)];
/** Days from one port to every port within reach, in one season. */
function daysFrom(from: number, season: number): Map<number, number> {
  const p = PORTS[from]!;
  const x0 = Math.max(0, p.x - REACH),
    y0 = Math.max(0, p.y - REACH);
  const w = Math.min(W, p.x + REACH) - x0,
    h = Math.min(H, p.y + REACH) - y0;
  const dist = new Float32Array(w * h).fill(Infinity);
  const done = new Uint8Array(w * h);
  const heap: [number, number][] = [];
  const push = (d: number, cell: number) => {
    heap.push([d, cell]);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent]![0] <= heap[i]![0]) break;
      [heap[parent], heap[i]] = [heap[i]!, heap[parent]!];
      i = parent;
    }
  };
  const pop = () => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        let best = i;
        const l = 2 * i + 1,
          r = l + 1;
        if (l < heap.length && heap[l]![0] < heap[best]![0]) best = l;
        if (r < heap.length && heap[r]![0] < heap[best]![0]) best = r;
        if (best === i) break;
        [heap[best], heap[i]] = [heap[i]!, heap[best]!];
        i = best;
      }
    }
    return top;
  };
  const berths = (q: PortInfo) => {
    const cells: number[] = [];
    for (let reach = 2; reach <= 4 && cells.length === 0; reach++)
      for (let y = q.y - reach; y <= q.y + reach; y++)
        for (let x = q.x - reach; x <= q.x + reach; x++)
          if (
            x >= x0 &&
            y >= y0 &&
            x < x0 + w - 1 &&
            y < y0 + h - 1 &&
            water(x, y)
          )
            cells.push((y - y0) * w + (x - x0));
    return cells;
  };
  for (const cell of berths(p)) {
    dist[cell] = 0;
    push(0, cell);
  }
  const cost = COSTS[season]!;
  while (heap.length) {
    const [d, cell] = pop();
    if (done[cell]) continue;
    done[cell] = 1;
    const x = (cell % w) + x0,
      y = Math.floor(cell / w) + y0;
    const region = Math.floor(y / 72) * 30 + Math.floor(x / 72);
    for (let k = 0; k < 8; k++) {
      const nx = x + DX[k]!,
        ny = y + DY[k]!;
      if (
        nx < x0 ||
        ny < y0 ||
        nx >= x0 + w - 1 ||
        ny >= y0 + h - 1 ||
        !water(nx, ny)
      )
        continue;
      const next = (ny - y0) * w + (nx - x0);
      const nd = d + cost[region * 8 + k]!;
      if (nd < dist[next]!) {
        dist[next] = nd;
        push(nd, next);
      }
    }
  }
  const out = new Map<number, number>();
  PORTS.forEach((q, to) => {
    if (
      to === from ||
      Math.abs(q.x - p.x) > REACH - 5 ||
      Math.abs(q.y - p.y) > REACH - 5
    )
      return;
    const best = Math.min(...berths(q).map((c) => dist[c]!));
    if (isFinite(best)) out.set(to, best / 72);
  });
  return out;
}

// ---- A shuttle between two ports, by the four rules ----
interface Setup {
  ships: number;
  developed: boolean; // Economy raised to unlock every good, every permit held, free ports made Portuguese
}
const sellPrice = (p: PortInfo, rates: number[], good: number) => {
  const rate = rates[GOODS[good]!.category]!;
  const sp = p.offers.find((o) => o.specialty && o.good === good);
  return sp
    ? Math.floor(Math.floor(((rate + 50) * sp.base) / 100) / 2)
    : Math.floor(((rate + 50) * p.sale[good]!) / 100);
};
function shuttle(
  a: number,
  b: number,
  daysAB: number,
  daysBA: number,
  setup: Setup,
) {
  const ends = [a, b].map((i) => {
    const p = PORTS[i]!;
    const unlock = Math.max(...p.offers.map((o) => o.minEconomy));
    const economy =
      setup.developed && !p.capital
        ? Math.max(p.economy, Math.min(1000, unlock))
        : p.economy;
    return { p, economy, rates: p.rates.slice(), permit: setup.developed };
  });
  const legs = [daysAB, daysBA];
  const cargo = 890 - Math.ceil(12.2 * (Math.max(daysAB, daysBA) * 1.25 + 1));
  const ships = Array.from({ length: setup.ships }, () => ({
    good: -1,
    qty: 0,
  }));
  let gold = 0,
    t = 0,
    month = 0;
  const goodsTraded = [new Map<string, number>(), new Map<string, number>()];
  let markGold = 0,
    markT = 0;
  const TRIPS = 50,
    WARM = 25;
  for (let call = 0; call < 2 * TRIPS; call++) {
    const side = call % 2;
    const here = ends[side]!,
      there = ends[1 - side]!;
    if (call === 2 * WARM) [markGold, markT] = [gold, t];
    // Month change: every rate moves 3 toward 50.
    while (Math.floor(t / 30) > month) {
      month++;
      for (const e of ends)
        e.rates = e.rates.map((r) => (r > 50 ? r - 3 : r + 3));
    }
    const loaded = ships.filter((s) => s.qty > 0);
    loaded.sort(
      (x, y) =>
        y.qty * sellPrice(here.p, here.rates, y.good) -
        x.qty * sellPrice(here.p, here.rates, x.good),
    );
    for (const s of loaded) {
      const price = sellPrice(here.p, here.rates, s.good);
      gold += s.qty * price;
      applySell(here.rates, here.economy, s.good, s.qty * price);
      s.qty = 0;
    }
    const planned = there.rates.slice();
    for (const s of ships) {
      let best: { good: number; price: number; value: number } | null = null;
      for (const o of here.p.offers) {
        const rate = here.rates[GOODS[o.good]!.category]!;
        if (o.minEconomy > here.economy || (o.specialty && rate >= 90))
          continue;
        const price = buyPrice(o.base, rate, here.permit);
        const value = sellPrice(there.p, planned, o.good);
        if (
          value > price * 1.03 &&
          (!best || value - price > best.value - best.price)
        )
          best = { good: o.good, price, value };
      }
      if (!best) continue;
      gold -= cargo * best.price;
      applyBuy(here.rates, here.economy, best.good, cargo * best.price);
      applySell(planned, there.economy, best.good, cargo * best.value);
      s.good = best.good;
      s.qty = cargo;
      if (call >= 2 * WARM) {
        const name = GOODS[best.good]!.name;
        goodsTraded[side]!.set(name, (goodsTraded[side]!.get(name) ?? 0) + 1);
      }
    }
    t += legs[side]! + 0.15;
  }
  // Cargo still aboard is worth what it cost; close enough over 25 round trips.
  const perDay = (gold - markGold) / (t - markT);
  const top = (m: Map<string, number>) =>
    [...m]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 3)
      .map(([n, c]) => `${n}×${(c / (TRIPS - WARM)).toFixed(1)}`)
      .join(", ");
  return {
    perDay,
    perTrip: (gold - markGold) / (TRIPS - WARM),
    tripDays: (t - markT) / (TRIPS - WARM),
    goods: [top(goodsTraded[0]!), top(goodsTraded[1]!)],
  };
}

const maxDays = Number(process.argv[2] ?? 6);
const category = process.argv[3] !== undefined ? Number(process.argv[3]) : -1;
const times = PORTS.map((_, i) => [daysFrom(i, 0), daysFrom(i, 1)]);
const rows: any[] = [];
for (let a = 0; a < PORTS.length; a++)
  for (let b = a + 1; b < PORTS.length; b++) {
    const ab = [times[a]![0]!.get(b), times[a]![1]!.get(b)],
      ba = [times[b]![0]!.get(a), times[b]![1]!.get(a)];
    if (
      ab[0] === undefined ||
      ab[1] === undefined ||
      ba[0] === undefined ||
      ba[1] === undefined
    )
      continue;
    const daysAB = (ab[0] + ab[1]) / 2,
      daysBA = (ba[0] + ba[1]) / 2;
    if (daysAB + daysBA > 2 * maxDays) continue;
    for (const developed of [false, true]) {
      let best: any = null;
      for (const n of [2, 3, 4, 5, 6, 8, 10]) {
        const r = shuttle(a, b, daysAB, daysBA, { ships: n, developed });
        if (!best || r.perDay > best.perDay * 1.05) best = { ...r, ships: n };
      }
      rows.push({ a: PORTS[a]!.name, b: PORTS[b]!.name, developed, ...best });
    }
  }
const wanted = (r: any) => {
  if (category < 0) return true;
  const names = new Set(
    GOODS.filter((g) => g.category === category).map((g) => g.name),
  );
  return r.goods.some((g: string) =>
    g.split(", ").some((x) => names.has(x.split("×")[0]!)),
  );
};
for (const developed of [false, true]) {
  console.log(
    developed
      ? "== developed: goods unlocked by investment, every permit, free ports allied"
      : "== as the game starts: no investment, no permit",
  );
  rows
    .filter((r) => r.developed === developed && wanted(r))
    .sort((x, y) => y.perDay - x.perDay)
    .slice(0, 22)
    .forEach((r) =>
      console.log(
        `${Math.round(r.perDay).toLocaleString("en-US").padStart(8)}/day  ${r.ships} ships  ${r.tripDays.toFixed(1)}d  ${r.a} [${r.goods[0]}] ⇄ ${r.b} [${r.goods[1]}]`,
      ),
    );
}
