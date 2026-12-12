// Static new-game data for the trade planner: the 51 ports of Europe, the
// Mediterranean, the Black Sea and West Africa, their Markets, the ship
// models, the shipyard rows and the sailors.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, "../..");
const json = (path: string) =>
  JSON.parse(readFileSync(join(ROOT, path), "utf8"));

export const TICKS_PER_DAY = 72;

export interface Listed {
  good: number;
  base: number;
  minEconomy: number;
}
export interface Port {
  index: number; // dense index used by the planner
  id: number; // the game's port ID
  name: string;
  x: number;
  y: number;
  economy: number;
  industry: number;
  rates: number[];
  market: number;
  listed: Listed[];
  specialty: Listed | null;
  sale: number[]; // sale base price by goods ID
  shipyard: number;
  nation: number; // controlling nation, 6 = none
  capital: boolean;
  permitSold: number; // nation of the Tax Free Permit sold as the secret item, or -1
}
export interface ShipModel {
  id: number;
  name: string;
  capacity: number;
  minCrew: number;
  power: number;
  tacking: number;
  sailType: number;
  basePrice: number;
  durability: number;
  industry: number;
  oared: boolean;
  cargo: number; // cargo space after remodeling to minimum crew and no guns
}
export interface Sailor {
  id: number;
  name: string;
  nav: number;
  battle: number;
  seamanship: number;
  best: number; // highest ability, Leadership through Charm
  bestIndex: number;
  port: number; // dense port index, or -1
  lodge: boolean;
}

const PORT_IDS = [
  ...Array.from({ length: 42 }, (_, i) => i),
  57,
  58,
  59,
  60,
  61,
  62,
  63,
  64,
  65,
];
const CAPITALS = new Set([
  "Lisbon",
  "Seville",
  "Istanbul",
  "London",
  "Genoa",
  "Amsterdam",
]);
export const NATIONS = [
  "Portugal",
  "Spain",
  "Turkey",
  "England",
  "Italy",
  "Holland",
];

const rawPorts = json("scripts/ports/output/ports.json");
const rawPortMarkets = json("scripts/goods/output/port-markets.json");
const rawMarkets = json("scripts/goods/output/markets.json");
const rawGoods = json("scripts/goods/output/goods.json");
const rawShips = json("scripts/ships/output/ships.json");
const rawPortToShipyard = json("scripts/ships/output/portToShipyard.json");
const rawShipyardToShips = json("scripts/ships/output/shipyardToShips.json");
const rawSailors = json("scripts/sailors/output/sailors.json");
export const WIND_TABLE: number[][] = json(
  "scripts/ships/output/sail-wind.json",
);

export const GOODS: { id: number; name: string; category: number }[] = rawGoods;
export const GOOD_BY_NAME = new Map(GOODS.map((g) => [g.name, g.id]));

export const PORTS: Port[] = PORT_IDS.map((id, index) => {
  const p = rawPorts[id]!;
  const pm = rawPortMarkets[id]!;
  const market = rawMarkets[pm.market]!;
  const top = Math.max(...p.allegiances);
  const secret = p.itemShop?.secret ? Number(p.itemShop.secret) : -1;
  return {
    index,
    id,
    name: p.name,
    x: p.position.x,
    y: p.position.y,
    economy: p.economy,
    industry: p.industry,
    rates: pm.categoryRates.slice(),
    market: pm.market,
    listed: market.listed.map((l: any) => ({
      good: l.good,
      base: l.purchasePrice,
      minEconomy: l.minimumEconomy,
    })),
    specialty: pm.specialty
      ? {
          good: pm.specialty.good,
          base: pm.specialty.basePrice,
          minEconomy: pm.specialty.minimumEconomy,
        }
      : null,
    sale: market.salePrices,
    shipyard: Number(rawPortToShipyard[String(id)]),
    nation: top >= 75 ? p.allegiances.indexOf(top) : 6,
    capital: CAPITALS.has(p.name),
    permitSold: secret >= 0x23 && secret <= 0x28 ? secret - 0x23 : -1,
  };
});
export const PORT_BY_NAME = new Map(PORTS.map((p) => [p.name, p.index]));
export const port = (name: string): number => {
  const i = PORT_BY_NAME.get(name);
  if (i === undefined) throw new Error(`unknown port ${name}`);
  return i;
};

const OARED = new Set([
  "Light Galley",
  "Flemish Galleon",
  "Venetian Galeass",
  "La Reale",
  "Tekkousen",
  "Atakabune",
  "Kansen",
]);
export const SHIPS: ShipModel[] = [];
for (const [key, s] of Object.entries<any>(rawShips))
  SHIPS[Number(key)] = toModel(s, Number(key));
function toModel(s: any, id: number): ShipModel {
  return {
    id,
    name: s.name,
    capacity: s.capacity,
    minCrew: s.minimumCrew,
    power: s.power,
    tacking: s.tacking,
    sailType: s.sailType,
    basePrice: s.basePrice,
    durability: s.durability,
    industry: s.industryRequirement,
    oared: OARED.has(s.name),
    cargo: s.capacity - s.minimumCrew,
  };
}
export const SHIP_BY_NAME = new Map(SHIPS.map((s) => [s.name, s.id]));

// Shipyard rows, in the stored order: the Used Ship list draws from a prefix.
export const SHIPYARD_ROWS: { ship: number; industry: number }[][] = [];
for (const [key, row] of Object.entries<any[]>(rawShipyardToShips))
  SHIPYARD_ROWS[Number(key)] = row.map((r) => ({
    ship: Number(r.shipId),
    industry: r.industryRequirement,
  }));
export const SHARED_USED = [
  "Balsa",
  "Hansa Cog",
  "Light Galley",
  "Tallette",
  "Caravela Latina",
  "Caravela Redonda",
  "Dhow",
  "Buss",
  "Flemish Galleon",
  "Brigantine",
  "Nao",
  "Venetian Galeass",
  "Pinnace",
  "Carrack",
  "La Reale",
  "Xebec",
  "Galleon",
  "Sloop",
].map((name) => {
  const id = SHIP_BY_NAME.get(name);
  if (id === undefined) throw new Error(`unknown ship ${name}`);
  return id;
});

const ABILITIES = [
  "leadership",
  "seamanship",
  "knowledge",
  "intuition",
  "courage",
  "swordplay",
  "charm",
];
const idToIndex = new Map(PORTS.map((p) => [p.id, p.index]));
export const SAILORS: Sailor[] = rawSailors.map((s: any) => {
  const values = ABILITIES.map((a) => s.attributes[a] as number);
  const best = Math.max(...values);
  return {
    id: s.id,
    name: s.name,
    nav: s.navigationLevel,
    battle: s.battleLevel,
    seamanship: s.attributes.seamanship,
    best,
    bestIndex: values.indexOf(best),
    port: s.port === null ? -1 : (idToIndex.get(s.port) ?? -1),
    lodge: s.foundIn === "Lodge",
  };
});
export const JOAO = rawSailors[0];
export const SAILOR_BY_NAME = new Map(SAILORS.map((s) => [s.name, s.id]));
// Vagabonds waiting in the planner's ports, the candidates for extra captains.
// The fleet sails at its slowest ship, so those with Seamanship below 62 are left out.
export const HIREABLE = rawSailors
  .filter(
    (s: any) =>
      s.role === "vagabond" &&
      idToIndex.has(s.port) &&
      s.attributes.seamanship >= 62,
  )
  .map((s: any) => s.id as number);
