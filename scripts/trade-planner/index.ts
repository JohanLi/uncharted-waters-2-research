// pnpm trade-planner [key=value …]: plans João's first 100 days of trading.
import { type Scenario, run, trace } from "./search.js";
import { SHIPS } from "./world.js";
import { tradeIn, portState } from "./sim.js";

const sc: Scenario = {
  seed: 1,
  maxShips: 10,
  madeira: "none",
  permitP: false,
  permitO: false,
  athens: false,
  antwerp: false,
  east: true,
  enrico: false,
  beam: 5,
  most: 400,
  delta: 0.03,
  spend: 0.7,
};
let showPlan = false;
for (const arg of process.argv.slice(2)) {
  if (arg === "plan") {
    showPlan = true;
    continue;
  }
  const [key, value] = arg.split("=");
  const old = (sc as any)[key!]!;
  if (old === undefined) throw new Error(`unknown option ${key}`);
  (sc as any)[key!] =
    typeof old === "number"
      ? Number(value)
      : typeof old === "boolean"
        ? value === "true"
        : value;
}
const started = Date.now();
let most = 0;
const results = run(sc, (day, states) => {
  most = Math.max(most, states);
  if (process.stderr.isTTY)
    process.stderr.write(`\rday ${day}: ${states} states   `);
});
const rows = [...results.entries()].sort((a, b) => b[1].gold - a[1].gold);
const output = {
  scenario: sc,
  seconds: Math.round((Date.now() - started) / 1000),
  mostStates: most,
  results: rows.map(([key, r]) => ({
    moves: key,
    gold: Math.round(r.gold),
    fleetValue: r.state.ships.reduce(
      (a, ship) => a + tradeIn(ship.model, portState(r.state, r.state.port)),
      0,
    ),
    ships: r.state.ships.length,
    fleet: r.fleet,
    level: r.state.captains[0]!.nav,
  })),
};
console.log(JSON.stringify(output));
if (showPlan && rows.length) console.log(trace(rows[0]![1].state));
void SHIPS;
