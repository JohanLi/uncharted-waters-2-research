// The game rules the planner simulates: the Market, the Shipyard's used
// ships, crews, captains, experience and the calendar. Each rule is
// documented in game-details (buildings.md, ships.md, levels.md, at-sea.md).
import {
  GOODS,
  HIREABLE,
  JOAO,
  PORTS,
  SAILORS,
  SAILOR_BY_NAME,
  SHARED_USED,
  SHIPS,
  SHIPYARD_ROWS,
  SHIP_BY_NAME,
  TICKS_PER_DAY,
  port,
} from "./world.js";

// Tick 0 is midnight starting 17 May 1522; a tick is 20 minutes.
export const START = TICKS_PER_DAY + 12; // 04:00 on 18 May, after the opening
export const END = 101 * TICKS_PER_DAY; // the end of 25 August
export const MONTH_STARTS = [15, 45, 76].map((d) => d * TICKS_PER_DAY); // 1 June, 1 July, 1 August
export const monthOf = (t: number) =>
  t >= MONTH_STARTS[2]!
    ? 3
    : t >= MONTH_STARTS[1]!
      ? 2
      : t >= MONTH_STARTS[0]!
        ? 1
        : 0;
export function dateOf(t: number): string {
  let day = Math.floor(t / TICKS_PER_DAY) + 17;
  const months: [string, number][] = [
    ["May", 31],
    ["Jun", 30],
    ["Jul", 31],
    ["Aug", 31],
    ["Sep", 30],
  ];
  let m = 0;
  while (day > months[m]![1]) day -= months[m++]![1];
  const tick = t % TICKS_PER_DAY;
  const hh = String(Math.floor(tick / 3)).padStart(2, "0");
  return `${String(day).padStart(2)} ${months[m]![0]} ${hh}:${["00", "20", "40"][tick % 3]}`;
}

export interface PortState {
  rates: number[];
  economy: number;
  industry: number;
  marketInvest: number;
  shipyardInvest: number;
  nation: number;
  month: number; // the month these values are current for
}
export interface Ship {
  model: number;
  captain: number; // index into State.captains
  crew: number;
  good: number; // -1 when empty
  qty: number;
  from: number; // port the cargo was bought in
  cost: number; // price paid per lot
}
export interface Captain {
  id: number;
  nav: number;
  xp: number;
  seamanship: number;
}
export interface State {
  t: number;
  port: number;
  gold: number;
  ships: Ship[];
  captains: Captain[]; // captains[0] is João
  abilities: number[]; // João's Leadership … Charm
  ports: (PortState | undefined)[];
  permits: number; // bit per nation
  used: { port: number; slots: number[] }[]; // the three cached Used Ship lists, newest first
  usedCount: number[]; // lists generated so far per port
  hired: number; // bit per HIREABLE entry
  domingo: boolean;
  madeira: number; // month of the Madeira investment, or -1
  athens: boolean;
  antwerp: number; // Shipyard investments made in Antwerp
  antwerpMonth: number;
  longVoyage: boolean; // made a voyage of 7 midnights or more before 16 June
  errand: boolean; // arrived on a direct leg for a set-up move
  parent: State | null;
  log: string[];
  score: number;
}

const startPort = (p: number): PortState => ({
  rates: PORTS[p]!.rates,
  economy: PORTS[p]!.economy,
  industry: PORTS[p]!.industry,
  marketInvest: 0,
  shipyardInvest: 0,
  nation: PORTS[p]!.nation,
  month: 0,
});

/** The port's state at the state's own date. */
export function portState(s: State, p: number): PortState {
  let ps = s.ports[p] ?? startPort(p);
  const month = monthOf(s.t);
  while (ps.month < month) {
    // Month change: investments become Economy and Industry, and every rate
    // moves toward 50 by random(5) + 1, taken as its average of 3.
    ps = {
      rates: ps.rates.map((r) => (r > 50 ? r - 3 : r + 3)),
      economy: Math.min(1000, ps.economy + Math.floor(ps.marketInvest / 300)),
      industry: Math.min(
        1000,
        ps.industry + Math.floor(ps.shipyardInvest / 300),
      ),
      marketInvest: 0,
      shipyardInvest: 0,
      nation: ps.nation,
      month: ps.month + 1,
    };
  }
  s.ports[p] = ps;
  return ps;
}
export const editPort = (s: State, p: number): PortState => {
  const ps = portState(s, p);
  const copy = { ...ps, rates: ps.rates.slice() };
  s.ports[p] = copy;
  return copy;
};

// ---- Market ----

export interface Offer {
  good: number;
  base: number;
}
/** What the Market sells now: listed goods the Economy allows, and the specialty below rate 90. */
export function offers(p: number, ps: PortState): Offer[] {
  const out: Offer[] = [];
  for (const l of PORTS[p]!.listed) if (l.minEconomy <= ps.economy) out.push(l);
  const sp = PORTS[p]!.specialty;
  if (
    sp &&
    sp.minEconomy <= ps.economy &&
    ps.rates[GOODS[sp.good]!.category]! < 90
  )
    out.push(sp);
  return out;
}
/** João's price per lot: the markup unless a permit covers the port, then haggled down. */
export function buyPrice(base: number, rate: number, permit: boolean): number {
  const ordinary = Math.floor(((rate + 50) * base) / 100);
  const asked = permit ? ordinary : Math.floor((ordinary * 120) / 100);
  const lowest = Math.floor((asked * 19) / 20);
  const accepted = asked - Math.floor((asked - lowest) / 2);
  return accepted - lowest <= 1 ? accepted : lowest;
}
export function sellPrice(p: number, rates: number[], good: number): number {
  const rate = rates[GOODS[good]!.category]!;
  const sp = PORTS[p]!.specialty;
  if (sp && sp.good === good)
    return Math.floor(Math.floor(((rate + 50) * sp.base) / 100) / 2);
  return Math.floor(((rate + 50) * PORTS[p]!.sale[good]!) / 100);
}
export function applyBuy(
  rates: number[],
  economy: number,
  good: number,
  value: number,
): void {
  const v = value % 65536;
  const c = GOODS[good]!.category;
  rates[c] = Math.min(
    100,
    rates[c]! + Math.min(10, Math.floor(v / (economy + 500))),
  );
  const all = Math.min(3, Math.floor(v / 1000));
  for (let i = 0; i < 10; i++) rates[i] = Math.min(100, rates[i]! + all);
}
export function applySell(
  rates: number[],
  economy: number,
  good: number,
  value: number,
): void {
  const c = GOODS[good]!.category;
  rates[c] = Math.max(
    0,
    rates[c]! - Math.min(10, Math.floor(value / (economy + 500))),
  );
  const all = Math.min(3, Math.floor((value % 65536) / 1000));
  for (let i = 0; i < 10; i++) rates[i] = Math.max(0, rates[i]! - all);
}
export const hasPermit = (s: State, ps: PortState) =>
  ps.nation < 6 && (s.permits & (1 << ps.nation)) !== 0;
export const foodPrice = (ps: PortState) =>
  Math.floor((20 * (ps.rates[2]! + 50)) / 100);

// ---- Shipyard ----

const CHARM = JOAO.attributes.charm as number;
const shipyardIndex = (ps: PortState) =>
  50 + Math.floor(ps.rates.reduce((a, b) => a + b, 0) / 10);
/** Lowest accepted offer for a used ship. */
export function usedPrice(model: number, ps: PortState): number {
  const quote =
    10 * Math.floor(((SHIPS[model]!.basePrice / 10) * shipyardIndex(ps)) / 100);
  return Math.floor((quote * (500 - CHARM)) / 500);
}
/** Trade-in or sale value: half the New Ship quote for a Beech hull. */
export function tradeIn(model: number, ps: PortState): number {
  const b = SHIPS[model]!.basePrice / 10;
  const tens = Math.floor((4 * b) / 5) + Math.floor((2 * b) / 10);
  return Math.floor((10 * Math.floor((tens * shipyardIndex(ps)) / 100)) / 2);
}
export const remodelPrice = (model: number) => SHIPS[model]!.basePrice / 10;

function random(seed: number, a: number, b: number, c: number): () => number {
  let x =
    (seed * 0x9e3779b1 + a * 0x85ebca6b + b * 0xc2b2ae35 + c * 0x27d4eb2f) >>>
    0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let z = x;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
/** The Used Ship list a port generates on arrival. */
export function usedList(
  seed: number,
  p: number,
  ps: PortState,
  count: number,
): number[] {
  const next = random(seed, p, count, 7);
  const row = SHIPYARD_ROWS[PORTS[p]!.shipyard]!;
  const built = row.filter((r) => r.industry <= ps.industry).length;
  const shared = Math.floor(Math.min(ps.economy, 680) / 40) + 1;
  const slots: number[] = [];
  for (let i = 0; i < 3; i++)
    slots.push(built > 0 ? row[Math.floor(next() * built)]!.ship : -1);
  for (let i = 0; i < 2; i++)
    slots.push(SHARED_USED[Math.floor(next() * shared)]!);
  return slots;
}

// ---- Captains ----

const ROCCO = SAILOR_BY_NAME.get("Rocco Alemkel")!;
const ENRICO = SAILOR_BY_NAME.get("Enrico Malione")!;
const DOMINGO = SAILOR_BY_NAME.get("Domingo Manana")!;
const captain = (id: number): Captain => ({
  id,
  nav: SAILORS[id]!.nav,
  xp: 0,
  seamanship: SAILORS[id]!.seamanship,
});
export const domingo = () => captain(DOMINGO);

/** Sailors João is certain to hire here now. */
export function hires(s: State): number[] {
  const out: number[] = [];
  HIREABLE.forEach((id: number, bit: number) => {
    const c = SAILORS[id]!;
    if (c.port !== s.port || s.hired & (1 << bit)) return;
    const mine = (s.captains[0]!.nav + 1) * s.abilities[c.bestIndex]!;
    if (mine - (c.nav + c.battle) * c.best >= 20) out.push(bit);
  });
  return out;
}
/** Ports where a sailor João is certain to hire is waiting. */
export function hirePorts(s: State): number[] {
  const out: number[] = [];
  HIREABLE.forEach((id: number, bit: number) => {
    const c = SAILORS[id]!;
    if (s.hired & (1 << bit)) return;
    const mine = (s.captains[0]!.nav + 1) * s.abilities[c.bestIndex]!;
    if (mine - (c.nav + c.battle) * c.best >= 20) out.push(c.port);
  });
  return out;
}
export const hire = (s: State, bit: number) => {
  s.hired |= 1 << bit;
  s.captains.push(captain(HIREABLE[bit]));
};
const wage = (id: number) =>
  10 *
  Math.min(
    20,
    Math.floor(
      ((SAILORS[id]!.nav + SAILORS[id]!.battle) * SAILORS[id]!.best) / 400,
    ) + 2,
  );

/** Port Call: experience for a voyage of `days` midnights, Domingo, wages. */
export function arrive(s: State, days: number, months: number): void {
  const assigned = new Set(s.ships.map((ship) => ship.captain));
  s.captains = s.captains.map((c, i) => {
    const d = Math.min(days, i === 0 || assigned.has(i) ? 70 : 100);
    let xp = c.xp + (i === 0 || assigned.has(i) ? 2 : 1) * d * d;
    let nav = c.nav;
    for (;;) {
      const need = 30 * Math.min(nav, 18) ** 2;
      if (xp < need || nav >= 100) break;
      xp -= need;
      nav++;
    }
    if (nav === c.nav) return { ...c, xp };
    // One award that gains a level adds random(3) twice to Seamanship: 2 on average.
    if (i === 0)
      s.abilities = s.abilities.map((a, k) =>
        Math.min(100, a + (k < 3 ? 2 : k === 3 ? 1 : 0)),
      );
    return { ...c, xp, nav, seamanship: Math.min(100, c.seamanship + 2) };
  });
  if (!s.domingo && days >= 3) {
    s.domingo = true;
    s.captains.push(captain(DOMINGO));
  }
  // Wages, at each month change; an unpaid month has no effect.
  let wages = 0;
  for (const c of s.captains)
    if (c.id !== 0 && c.id !== ROCCO && c.id !== ENRICO && c.id !== DOMINGO)
      wages += wage(c.id);
  for (let i = 0; i < months; i++) if (s.gold >= wages) s.gold -= wages;
}

export function initialState(enrico: boolean): State {
  const captains = [captain(0), captain(ROCCO)];
  if (enrico) captains.push(captain(ENRICO));
  const a = JOAO.attributes;
  return {
    t: START,
    port: port("Lisbon"),
    gold: 8099, // 8,779 less ten sailors and the Hermes II's remodeling
    ships: [
      {
        model: SHIP_BY_NAME.get("Caravela Latina")!,
        captain: 0,
        crew: 10,
        good: -1,
        qty: 0,
        from: -1,
        cost: 0,
      },
    ],
    captains,
    abilities: [
      a.leadership,
      a.seamanship,
      a.knowledge,
      a.intuition,
      a.courage,
      a.swordplay,
      a.charm,
    ],
    ports: new Array(PORTS.length).fill(undefined),
    permits: 0,
    used: [
      {
        port: -1,
        slots: ["Balsa", "Xebec", "Galleon"]
          .map((n) => SHIP_BY_NAME.get(n)!)
          .concat([-1, -1]),
      },
    ],
    usedCount: new Array(PORTS.length).fill(0),
    hired: 0,
    domingo: false,
    madeira: -1,
    athens: false,
    antwerp: 0,
    antwerpMonth: -1,
    longVoyage: false,
    errand: false,
    parent: null,
    log: [],
    score: 0,
  };
}
export const clone = (s: State): State => ({
  ...s,
  ships: s.ships.map((ship) => ({ ...ship })),
  captains: s.captains.slice(),
  ports: s.ports.slice(),
  used: s.used.map((u) => ({ port: u.port, slots: u.slots.slice() })),
  usedCount: s.usedCount.slice(),
  parent: s,
  log: [],
});
