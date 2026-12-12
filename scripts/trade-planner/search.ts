// The search: a beam over port calls. Every state is the fleet arriving at a
// port; expanding it plays that port call (sales first, then the Shipyard,
// purchases, the Pub and the Harbor) for a handful of next destinations.
//
// The trading rules are the page's "no steering" rules: all sales before any
// purchase, a ship sells a whole cargo in one transaction or keeps it, each
// ship makes one purchase per call, as large as fits, and nothing is sold
// where it was bought.
import {
  fleetSpeeds,
  nominalDays,
  sailingTimesFrom,
  type ShipAtSea,
} from "./sailing.js";
import {
  END,
  MONTH_STARTS,
  type PortState,
  type Ship,
  type State,
  applyBuy,
  applySell,
  arrive,
  buyPrice,
  clone,
  dateOf,
  editPort,
  foodPrice,
  hasPermit,
  hire,
  hirePorts,
  hires,
  initialState,
  monthOf,
  offers,
  portState,
  remodelPrice,
  sellPrice,
  tradeIn,
  usedList,
  usedPrice,
} from "./sim.js";
import {
  GOODS,
  PORTS,
  SHIPS,
  SHIP_BY_NAME,
  TICKS_PER_DAY,
  port,
} from "./world.js";

export interface Scenario {
  seed: number;
  maxShips: number;
  madeira: "none" | "jun" | "jul"; // Market investment in Madeira before 1 June, or during June
  permitP: boolean; // Portugal's Tax Free Permit from Salonika, by 1 July
  permitO: boolean; // Turkey's, from Tripoli, by 1 July
  athens: boolean; // make Athens Portuguese with a Market investment (needs Portugal's permit to pay)
  antwerp: boolean; // two Shipyard investments in Antwerp for used Full-rigged Ships
  east: boolean; // trade in the eastern Mediterranean and the Black Sea too
  enrico: boolean; // let Enrico captain a ship
  beam: number; // states kept per group every half day
  most: number; // and in all
  delta: number; // what a day's wait costs a cargo, as a share of its price
  spend: number; // largest share of the gold a hull may cost
  hulls?: string[];
}

const N = PORTS.length;
const MADEIRA = port("Madeira"),
  ATHENS = port("Athens"),
  ANTWERP = port("Antwerp");
const SALONIKA = port("Salonika"),
  TRIPOLI = port("Tripoli");
// East of Italy: Ragusa and Tripoli are the last western ports.
const EASTERN = PORTS.map((p) => p.x > 1010 && p.y > 300);
const PORTUGAL = 1,
  TURKEY = 4; // permit bits
/** The permit a scenario wants from this port's Item Shop, as its bit, or 0. */
const permitWanted = (s: State, sc: Scenario, p: number) => {
  const bit =
    (p === SALONIKA && sc.permitP ? PORTUGAL : 0) |
    (p === TRIPOLI && sc.permitO ? TURKEY : 0);
  return bit & ~s.permits;
};
const DEFAULT_HULLS = [
  "Balsa",
  "Light Galley",
  "Caravela Latina",
  "Caravela Redonda",
  "Brigantine",
  "Tallette",
  "Pinnace",
  "Sloop",
  "Nao",
  "Carrack",
  "Flemish Galleon",
  "Xebec",
  "La Reale",
  "Galleon",
  "Venetian Galeass",
];
const FULL_RIGGED = SHIP_BY_NAME.get("Full-rigged Ship")!;

const MARKET = (tick: number) => tick >= 12 && tick < 60;
const PUB = (tick: number) => tick < 12 || tick >= 24;
const SECRET = (tick: number) => tick >= 6 && tick < 9;
function waitFor(t: number, open: (tick: number) => boolean): number {
  while (!open(t % TICKS_PER_DAY)) t++;
  return t;
}
const VISIT = 3; // a building visit takes 2–4 ticks

// Barrels of food and of water a ship uses per day: floor(crew × ration / 100) + 1 tenths.
const rations = (crew: number) => (crew + 1) / 10;

function atSea(s: State, loads: number[]): ShipAtSea[] {
  return s.ships.map((ship, i) => ({
    model: ship.model,
    crew: ship.crew,
    load: Math.round(loads[i]!),
    navLevel: s.captains[ship.captain]!.nav,
    seamanship: s.captains[ship.captain]!.seamanship,
  }));
}

// Rates of other ports with the sales this port call already plans there.
class Planned {
  private rates = new Map<number, number[]>();
  constructor(
    private s: State,
    private days: (p: number) => number,
    private delta: number,
    private east: boolean,
  ) {}
  at(p: number): number[] {
    let r = this.rates.get(p);
    if (!r) this.rates.set(p, (r = portState(this.s, p).rates.slice()));
    return r;
  }
  /** Best place to sell a load later: [port, price there, price less the wait]. */
  best(
    good: number,
    here: number,
    tourFrom: number | null,
    only: number | null,
  ): [number, number, number] {
    let bestPort = -1,
      bestRaw = 0,
      bestValue = 0;
    for (let p = 0; p < N; p++) {
      if (p === here || (only !== null && p !== only)) continue;
      if (!this.east && EASTERN[p]) continue;
      const raw = sellPrice(p, this.at(p), good);
      const value =
        tourFrom === null || p === tourFrom
          ? raw
          : raw * Math.max(0, 1 - this.delta * (this.days(p) + 0.5));
      if (value > bestValue) [bestPort, bestRaw, bestValue] = [p, raw, value];
    }
    return [bestPort, bestRaw, bestValue];
  }
  sell(p: number, good: number, qty: number, raw: number) {
    applySell(this.at(p), portState(this.s, p).economy, good, qty * raw);
  }
}

interface Options {
  dest: number;
  errand: number; // gold to arrive with for a set-up move at the destination, or 0
  tour: boolean; // hold cargo for better ports beyond the next one
  yard: boolean;
  invest: boolean;
}

/** Plays the port call at s.port and sails to dest. Returns the arrival, or null. */
function portCall(
  parent: State,
  sc: Scenario,
  o: Options,
  did: { yard: boolean; invest: boolean },
): State | null {
  const s = clone(parent);
  const p = s.port,
    dest = o.dest;
  const here = editPort(s, p);
  const info = PORTS[p]!;
  const log = s.log;
  let t = waitFor(s.t, MARKET) + VISIT;

  // Days from the destination to anywhere else, for weighing later sales.
  const loaded = fleetSpeeds(
    atSea(
      s,
      s.ships.map((ship) => SHIPS[ship.model]!.cargo),
    ),
  );
  const nominal = nominalDays();
  const plan = new Planned(s, (q) => nominal[dest * N + q]!, sc.delta, sc.east);

  // 1. Sales, the most valuable cargo first.
  const cargo = s.ships.filter((ship) => ship.qty > 0);
  cargo.sort(
    (a, b) =>
      b.qty * sellPrice(p, here.rates, b.good) -
      a.qty * sellPrice(p, here.rates, a.good),
  );
  for (const ship of cargo) {
    const price = sellPrice(p, here.rates, ship.good);
    const [elsewhere, raw, value] = plan.best(ship.good, p, dest, null);
    const sellHere =
      ship.from !== p && (o.tour ? price >= value : price >= 0.85 * value);
    if (sellHere) {
      s.gold += ship.qty * price;
      applySell(here.rates, here.economy, ship.good, ship.qty * price);
      log.push(`sell ${ship.qty} ${GOODS[ship.good]!.name} at ${price}`);
      ship.qty = 0;
      ship.good = -1;
    } else if (elsewhere >= 0) plan.sell(elsewhere, ship.good, ship.qty, raw);
  }

  // 2. Investments.
  if (o.invest) {
    if (
      p === MADEIRA &&
      s.madeira < 0 &&
      s.gold >= 48000 &&
      (sc.madeira === "jun"
        ? monthOf(t) === 0
        : sc.madeira === "jul" && monthOf(t) === 1)
    ) {
      s.gold -= 48000;
      here.marketInvest += 48000;
      s.madeira = monthOf(t);
      did.invest = true;
      log.push("invest 48,000 in the Market");
    }
    if (
      p === ATHENS &&
      sc.athens &&
      !s.athens &&
      s.permits & PORTUGAL &&
      s.gold >= 48000
    ) {
      s.gold -= 48000;
      here.marketInvest += 48000;
      here.nation = 0;
      s.athens = true;
      did.invest = true;
      log.push("invest 48,000 in the Market: Athens allies with Portugal");
    }
    if (
      p === ANTWERP &&
      sc.antwerp &&
      s.antwerp < 2 &&
      s.antwerpMonth !== monthOf(t) &&
      s.gold >= 50000
    ) {
      s.gold -= 50000;
      here.shipyardInvest += 50000;
      s.antwerp++;
      s.antwerpMonth = monthOf(t);
      did.invest = true;
      log.push("invest 50,000 in the Shipyard");
    }
  }

  // 3. Shipyard: add a ship while a captain is free, otherwise trade the
  // smallest empty hull for a clearly larger one.
  const crewPrice = Math.floor(here.economy / 20) + 5;
  if (o.yard) {
    const allowed = new Set(
      (sc.hulls ?? DEFAULT_HULLS).map((n) => SHIP_BY_NAME.get(n)!),
    );
    if (sc.antwerp) allowed.add(FULL_RIGGED);
    const list = s.used[0]!.slots;
    for (;;) {
      let best: {
        slot: number;
        replace: number;
        cost: number;
        gain: number;
      } | null = null;
      const free = s.ships.length < Math.min(sc.maxShips, s.captains.length);
      let smallest = -1;
      s.ships.forEach((ship, i) => {
        if (
          ship.qty === 0 &&
          (smallest < 0 ||
            SHIPS[ship.model]!.cargo < SHIPS[s.ships[smallest]!.model]!.cargo)
        )
          smallest = i;
      });
      list.forEach((model, slot) => {
        if (model < 0 || !allowed.has(model)) return;
        const m = SHIPS[model]!;
        const price = usedPrice(model, here) + remodelPrice(model);
        let cost: number,
          gain: number,
          replace = -1;
        if (free) {
          cost = price + m.minCrew * crewPrice;
          gain = m.cargo;
        } else {
          if (smallest < 0) return;
          const old = s.ships[smallest]!;
          if (m.cargo < 1.4 * SHIPS[old.model]!.cargo) return;
          cost =
            price -
            tradeIn(old.model, here) +
            Math.max(0, m.minCrew - old.crew) * crewPrice;
          gain = m.cargo - SHIPS[old.model]!.cargo;
          replace = smallest;
        }
        if (cost <= s.gold * sc.spend && (!best || gain > best.gain))
          best = { slot, replace, cost, gain };
      });
      if (!best) break;
      const b = best as {
        slot: number;
        replace: number;
        cost: number;
        gain: number;
      };
      const model = list[b.slot]!;
      const price = usedPrice(model, here) + remodelPrice(model);
      if (b.replace >= 0) {
        const old = s.ships[b.replace]!;
        s.gold -= price - tradeIn(old.model, here);
        log.push(
          `trade ${SHIPS[old.model]!.name} for ${SHIPS[model]!.name} (${price - tradeIn(old.model, here)})`,
        );
        old.crew = Math.min(old.crew, SHIPS[model]!.minCrew);
        old.model = model;
      } else {
        const used = new Set(s.ships.map((ship) => ship.captain));
        const captain = s.captains.findIndex((_, i) => !used.has(i));
        s.gold -= price;
        s.ships.push({
          model,
          captain,
          crew: 0,
          good: -1,
          qty: 0,
          from: -1,
          cost: 0,
        });
        log.push(`buy ${SHIPS[model]!.name} (${price})`);
      }
      list[b.slot] = -1;
      did.yard = true;
    }
    if (did.yard) t += 2 * VISIT; // the Shipyard, and the Market again
  }

  // Gold kept back for the crew and the food.
  const legDays = sailingTimesFrom(loaded, p)[dest]! / TICKS_PER_DAY;
  const storeDays = Math.ceil(legDays * 1.25) + 1;
  const need = s.ships.map((ship) => SHIPS[ship.model]!.minCrew - ship.crew);
  const recruits = Math.min(
    need.reduce((a, b) => a + Math.max(0, b), 0),
    Math.min(100, Math.floor(here.economy / 5)),
  );
  let reserve = recruits * crewPrice + (recruits > 0 ? 150 : 0);
  for (const ship of s.ships)
    reserve +=
      rations(SHIPS[ship.model]!.minCrew) * storeDays * foodPrice(here);
  const permitHere = permitWanted(s, sc, p);
  if (permitHere) reserve += 10000;
  reserve += o.errand;
  if (s.gold < reserve) return null;

  // 4. Purchases, the largest hold first: the good that earns most at the
  // destination, or on the tour beyond it.
  const empty = s.ships.filter((ship) => ship.qty === 0);
  empty.sort((a, b) => SHIPS[b.model]!.cargo - SHIPS[a.model]!.cargo);
  const permit = hasPermit(s, here);
  for (const ship of empty) {
    const space = Math.floor(
      SHIPS[ship.model]!.cargo -
        2 * rations(SHIPS[ship.model]!.minCrew) * storeDays,
    );
    let best: {
      good: number;
      qty: number;
      price: number;
      to: number;
      raw: number;
      profit: number;
    } | null = null;
    for (const offer of offers(p, here)) {
      const price = buyPrice(
        offer.base,
        here.rates[GOODS[offer.good]!.category]!,
        permit,
      );
      const qty = Math.min(space, Math.floor((s.gold - reserve) / price));
      if (qty <= 0) continue;
      const [to, raw, value] = plan.best(
        offer.good,
        p,
        dest,
        o.tour ? null : dest,
      );
      const profit = qty * (value - price);
      if (to >= 0 && value >= price * 1.03 && (!best || profit > best.profit))
        best = { good: offer.good, qty, price, to, raw, profit };
    }
    if (!best) continue;
    const b = best as {
      good: number;
      qty: number;
      price: number;
      to: number;
      raw: number;
      profit: number;
    };
    s.gold -= b.qty * b.price;
    applyBuy(here.rates, here.economy, b.good, b.qty * b.price);
    plan.sell(b.to, b.good, b.qty, b.raw);
    Object.assign(ship, { good: b.good, qty: b.qty, from: p, cost: b.price });
    log.push(`buy ${b.qty} ${GOODS[b.good]!.name} at ${b.price}`);
  }

  // 5. Pub or Lodge: crew, once a day, and any captain certain to join.
  const joining = s.captains.length < sc.maxShips ? hires(s) : [];
  if (recruits > 0 || joining.length > 0) {
    t = waitFor(t, PUB) + VISIT;
    let left = recruits;
    s.gold -= recruits * crewPrice + (recruits > 0 ? 150 : 0);
    for (const ship of s.ships) {
      const add = Math.min(
        left,
        Math.max(0, SHIPS[ship.model]!.minCrew - ship.crew),
      );
      ship.crew += add;
      left -= add;
    }
    for (const bit of joining) {
      if (s.captains.length >= sc.maxShips) break;
      hire(s, bit);
      log.push(`hire ${PORTS[p]!.name}'s captain`);
    }
  }
  // 6. Item Shop: the permit, between 02:00 and 03:00.
  if (permitHere) {
    t = waitFor(t, SECRET) + VISIT;
    s.gold -= 10000;
    s.permits |= permitHere;
    log.push(
      `buy Tax Permit (${permitHere === PORTUGAL ? "P" : "O"}) (10,000)`,
    );
  }

  // 7. Harbor: food, then Sail.
  const food = s.ships.map((ship) => rations(ship.crew) * storeDays);
  s.gold -= Math.ceil(food.reduce((a, b) => a + b, 0) * foodPrice(here));
  if (s.gold < 0) return null;
  t += VISIT;
  const speeds = fleetSpeeds(
    atSea(
      s,
      s.ships.map((ship, i) => ship.qty + 2 * food[i]!),
    ),
  );
  const arrival = t + Math.ceil(sailingTimesFrom(speeds, p)[dest]!);
  if (arrival > END) return null;
  const days =
    Math.floor(arrival / TICKS_PER_DAY) - Math.floor(t / TICKS_PER_DAY);
  log.unshift(
    `${dateOf(parent.t)} ${info.name} (${Math.round(parent.gold).toLocaleString("en-US")} gold)`,
  );
  log.push(
    `sail ${dateOf(t)} for ${PORTS[dest]!.name}, ${(Math.ceil(arrival - t) / TICKS_PER_DAY).toFixed(1)} days`,
  );
  const months = monthOf(arrival) - monthOf(t);
  s.t = arrival;
  s.port = dest;
  s.errand = o.errand > 0;
  arrive(s, days, months);
  if (days >= 7 && arrival < 30 * TICKS_PER_DAY) s.longVoyage = true;
  // The Used Ship list: cached for the last three ports called at.
  const cached = s.used.findIndex((u) => u.port === dest);
  if (cached >= 0) s.used.unshift(...s.used.splice(cached, 1));
  else {
    s.used.unshift({
      port: dest,
      slots: usedList(sc.seed, dest, portState(s, dest), s.usedCount[dest]!++),
    });
    s.used.length = Math.min(3, s.used.length);
  }
  s.score = worth(s);
  return s;
}

/** Gold plus the cargo at what it fetches here (or what it cost) plus half the hulls' prices. */
function worth(s: State): number {
  const rates = portState(s, s.port).rates.slice();
  const economy = portState(s, s.port).economy;
  let total = s.gold;
  const cargo = s.ships
    .filter((ship) => ship.qty > 0)
    .sort((a, b) => b.qty - a.qty);
  for (const ship of cargo) {
    const price =
      ship.from === s.port ? 0 : sellPrice(s.port, rates, ship.good);
    total += ship.qty * Math.max(price, ship.cost);
    if (price > ship.cost)
      applySell(rates, economy, ship.good, ship.qty * price);
  }
  for (const ship of s.ships) total += SHIPS[ship.model]!.basePrice / 2;
  return total;
}

/** Gold if every cargo is sold at this port and the plan stops. */
function cashOut(s: State): number {
  const ps = portState(s, s.port);
  const rates = ps.rates.slice();
  let gold = s.gold;
  const cargo = s.ships.filter((ship) => ship.qty > 0 && ship.from !== s.port);
  cargo.sort(
    (a, b) =>
      b.qty * sellPrice(s.port, rates, b.good) -
      a.qty * sellPrice(s.port, rates, a.good),
  );
  for (const ship of cargo) {
    const price = sellPrice(s.port, rates, ship.good);
    gold += ship.qty * price;
    applySell(rates, ps.economy, ship.good, ship.qty * price);
  }
  return gold;
}

// Which destinations a port call tries: the best few by a quick estimate of
// profit per day, the best in each region, the best distant one, and the
// ports a pending set-up move needs.
const GROUP = PORTS.map((p) => p.market);
function destinations(s: State, sc: Scenario): [number, number][] {
  const p = s.port;
  const here = portState(s, p);
  const row = sailingTimesFrom(
    fleetSpeeds(
      atSea(
        s,
        s.ships.map((ship) => SHIPS[ship.model]!.cargo),
      ),
    ),
    p,
  );
  const nominal = nominalDays();
  const capacity = s.ships.reduce((a, ship) => a + SHIPS[ship.model]!.cargo, 0);
  const permit = hasPermit(s, here);
  const buys = offers(p, here).map((o) => [
    o.good,
    buyPrice(o.base, here.rates[GOODS[o.good]!.category]!, permit),
  ]);
  const scores: [number, number, number][] = [];
  for (let d = 0; d < N; d++) {
    if (d === p || (!sc.east && EASTERN[d])) continue;
    const days = row[d]! / TICKS_PER_DAY;
    if (s.t + row[d]! > END) continue;
    const there = portState(s, d);
    let margin = 0;
    for (const [good, price] of buys)
      margin = Math.max(margin, sellPrice(d, there.rates, good!) - price!);
    let gain = margin * capacity;
    for (const ship of s.ships)
      if (ship.qty > 0)
        gain +=
          ship.qty *
          Math.max(
            0,
            sellPrice(d, there.rates, ship.good) -
              (ship.from === p
                ? ship.cost
                : sellPrice(p, here.rates, ship.good)),
          );
    // What the destination offers for the leg after.
    const [onward, onwardDays] = onwardMargin(s, d, nominal);
    scores.push([
      d,
      (gain + onward * capacity) / (days + onwardDays + 1),
      days,
    ]);
  }
  scores.sort((a, b) => b[1] - a[1]);
  const chosen = new Set<number>(scores.slice(0, 5).map((x) => x[0]));
  const groups = new Set<number>();
  for (const [d] of scores)
    if (!groups.has(GROUP[d]!)) (groups.add(GROUP[d]!), chosen.add(d));
  const far = scores.find((x) => x[2] >= 6);
  if (far) chosen.add(far[0]);
  // A port whose Used Ship list would be new: lists are kept for the last three ports.
  const fresh = scores.find((x) => !s.used.some((u) => u.port === x[0]));
  if (fresh) chosen.add(fresh[0]);
  const reachable = (d: number) => d !== p && s.t + row[d]! <= END;
  // The two nearest ports with a captain to hire, while the fleet has room.
  if (s.captains.length < sc.maxShips)
    for (const d of hirePorts(s)
      .filter(reachable)
      .sort((a, b) => row[a]! - row[b]!)
      .slice(0, 2))
      chosen.add(d);
  const out: [number, number][] = [...chosen].map((d) => [d, 0]);
  // Set-up moves: a direct leg, keeping back the gold the move costs.
  const funds = cashOut(s);
  const arrives = (d: number) => monthOf(s.t + VISIT * 4 + row[d]!);
  const errand = (d: number, gold: number) => {
    if (reachable(d) && funds >= gold * 1.1) out.push([d, gold]);
  };
  if (sc.permitP && !(s.permits & PORTUGAL)) errand(SALONIKA, 10000);
  if (sc.permitO && !(s.permits & TURKEY)) errand(TRIPOLI, 10000);
  if (
    s.madeira < 0 &&
    ((sc.madeira === "jun" && arrives(MADEIRA) === 0) ||
      (sc.madeira === "jul" && arrives(MADEIRA) === 1))
  )
    errand(MADEIRA, 48000);
  if (sc.athens && !s.athens && s.permits & PORTUGAL) errand(ATHENS, 48000);
  if (sc.antwerp && s.antwerp < 2 && s.antwerpMonth !== arrives(ANTWERP))
    errand(ANTWERP, 50000);
  return out;
}

// Best margin per lot from a port to anywhere, and the days that leg takes.
const onwardCache = new WeakMap<PortState, [number, number]>();
function onwardMargin(
  s: State,
  d: number,
  nominal: Float32Array,
): [number, number] {
  const there = portState(s, d);
  let found = onwardCache.get(there);
  if (found) return found;
  const permit = hasPermit(s, there);
  let best = 0,
    bestDays = 0,
    bestRate = 0;
  for (const o of offers(d, there)) {
    const price = buyPrice(
      o.base,
      there.rates[GOODS[o.good]!.category]!,
      permit,
    );
    for (let q = 0; q < N; q++) {
      if (q === d) continue;
      const margin = sellPrice(q, PORTS[q]!.rates, o.good) - price;
      const days = nominal[d * N + q]!;
      if (margin / (days + 1) > bestRate)
        [best, bestDays, bestRate] = [margin, days, margin / (days + 1)];
    }
  }
  found = [best, bestDays];
  onwardCache.set(there, found);
  return found;
}

export interface Result {
  gold: number;
  state: State;
  fleet: string;
}

const capacityClass = (s: State) => {
  const c = s.ships.reduce((a, ship) => a + SHIPS[ship.model]!.cargo, 0);
  return c < 250
    ? 0
    : c < 600
      ? 1
      : c < 1500
        ? 2
        : c < 3000
          ? 3
          : c < 5000
            ? 4
            : c < 7000
              ? 5
              : 6;
};
const levelClass = (s: State) =>
  Math.min(2, Math.floor((s.captains[0]!.nav - 1) / 2));
export const signature = (s: State) =>
  `${s.madeira < 0 ? "-" : s.madeira === 0 ? "M" : "m"}${s.permits & PORTUGAL ? "P" : "-"}${s.permits & TURKEY ? "O" : "-"}${s.athens ? "A" : "-"}${s.antwerp}${s.longVoyage ? "L" : "-"}`;

// The best states of each group: the set-up moves made, an errand under way,
// the fleet's size, its captains and João's level. Groups keep plans that
// invest in something slow from being crowded out by plans that don't.
function select(
  states: State[],
  sc: Scenario,
  per: number,
  most: number,
): State[] {
  const groups = new Map<string, State[]>();
  for (const s of states) {
    const key = `${signature(s)}${s.errand ? "e" + s.port : ""}|${capacityClass(s)}|${Math.min(s.captains.length, sc.maxShips)}|${levelClass(s)}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = []));
    g.push(s);
  }
  // Each group's best first, then every group's second best, and so on.
  const ranked: State[][] = [];
  for (const g of groups.values()) {
    g.sort((x, y) => y.score - x.score);
    const seen = new Map<string, number>();
    let n = 0;
    for (const s of g) {
      if (n >= per) break;
      const shape = `${s.port}|${s.ships.map((ship) => `${ship.model}:${ship.good}`).join(",")}`;
      const count = seen.get(shape) ?? 0;
      if (count >= 2) continue;
      seen.set(shape, count + 1);
      (ranked[n++] ??= []).push(s);
    }
  }
  const out: State[] = [];
  for (const tier of ranked) {
    tier.sort((x, y) => y.score - x.score);
    for (const s of tier) if (out.length < most) out.push(s);
  }
  return out;
}

/** Runs the scenario; returns the best final gold for each set of set-up moves made. */
export function run(
  sc: Scenario,
  progress?: (day: number, states: number) => void,
): Map<string, Result> {
  const results = new Map<string, Result>();
  const buckets = new Map<number, State[]>();
  const first = initialState(sc.enrico);
  first.score = worth(first);
  buckets.set(Math.floor(first.t / 36), [first]);
  const record = (s: State) => {
    const gold = cashOut(s);
    const key = signature(s);
    const old = results.get(key);
    if (!old || gold > old.gold)
      results.set(key, {
        gold,
        state: s,
        fleet: s.ships.map((ship) => SHIPS[ship.model]!.name).join(", "),
      });
  };
  for (let b = Math.floor(first.t / 36); b <= END / 36; b++) {
    const states = buckets.get(b);
    if (!states) continue;
    buckets.delete(b);
    // Set-up moves a scenario asks for have deadlines.
    const t = b * 36;
    const alive = states.filter(
      (s) =>
        !(sc.madeira === "jun" && s.madeira < 0 && t >= MONTH_STARTS[0]!) &&
        !(sc.madeira === "jul" && s.madeira < 0 && t >= MONTH_STARTS[1]!) &&
        !(sc.permitP && !(s.permits & PORTUGAL) && t >= MONTH_STARTS[1]!) &&
        !(sc.permitO && !(s.permits & TURKEY) && t >= MONTH_STARTS[1]!) &&
        !(sc.antwerp && s.antwerp < 1 && t >= MONTH_STARTS[1]!) &&
        !(sc.antwerp && s.antwerp < 2 && t >= MONTH_STARTS[2]!) &&
        !(sc.athens && !s.athens && t >= MONTH_STARTS[2]!),
    );
    const chosen = select(alive, sc, sc.beam, sc.most);
    for (const s of chosen) {
      record(s);
      for (const [dest, errand] of destinations(s, sc)) {
        for (const tour of [false, true]) {
          const did = { yard: false, invest: false };
          const options = { dest, errand, tour, yard: true, invest: true };
          const variants = [portCall(s, sc, options, did)];
          if (did.yard)
            variants.push(
              portCall(
                s,
                sc,
                { ...options, yard: false },
                { yard: false, invest: false },
              ),
            );
          if (did.invest && !s.errand)
            variants.push(
              portCall(
                s,
                sc,
                { ...options, invest: false },
                { yard: false, invest: false },
              ),
            );
          for (const c of variants) {
            if (!c) continue;
            const slot = Math.max(b + 1, Math.floor(c.t / 36));
            let list = buckets.get(slot);
            if (!list) buckets.set(slot, (list = []));
            list.push(c);
            // Keep the waiting lists small: thin one out when it grows long.
            if (list.length > 4000)
              buckets.set(slot, select(list, sc, sc.beam * 2, 2000));
          }
        }
      }
    }
    const kept = chosen.length;
    progress?.(Math.floor(b / 2), kept);
  }
  return results;
}

export function trace(s: State): string {
  const lines: string[] = [];
  for (let x: State | null = s; x; x = x.parent)
    if (x.log.length)
      lines.unshift(x.log[0] + ": " + x.log.slice(1).join("; "));
  return lines.join("\n");
}
