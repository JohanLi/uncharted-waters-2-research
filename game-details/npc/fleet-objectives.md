# NPC fleet objectives

NPC fleets retain an objective and an objective argument in the save. The
objective controls both their movement and the description given by a captain
or waitress. A fleet generally keeps its assignment until it reaches its
destination or another game event retargets it; changing a nation's strategic
state does not immediately rewrite every fleet already at sea.

## Fleet groups

The six national rosters use blocks of ten fleet IDs. Position zero belongs to
that nation's protagonist, while positions 1–9 are the autonomous fleets:

| Positions | National category | Pirate category |
| --------: | ----------------- | --------------- |
|       1–4 | Merchant fleet    | Buccaneers      |
|       5–6 | Convoy            | Corsairs        |
|       7–9 | Voyaging fleet    | Privateer       |

The national blocks begin at fleet IDs 0, 10, 20, 30, 40, and 50. The pirate
block begins at 60, so its nine autonomous fleets are IDs 61–69.

## Saved state

The complete 0x85-byte fleet record begins at slot-relative offset `0x1DE0`:

```text
fleet = slot base + 0x1DE0 + fleet ID × 0x85

fleet[0x00]  current world X                         u16 little-endian
fleet[0x02]  current world Y                         u16 little-endian
fleet[0x04]  current navigation-target X             u16 little-endian
fleet[0x06]  current navigation-target Y             u16 little-endian
fleet[0x1B]  objective                               u8
fleet[0x1C]  objective argument                      u8
fleet[0x1D]  item carried, taken by a victor; 0xFF none  u8
fleet[0x1E]  three more item bytes, written but unused 3 × u8
fleet[0x21]  carried-good ID; 0xFF means no cargo    u8
fleet[0x26]  home-port ID                            u8
fleet[0x27]  arrival-action delay                    u8
fleet[0x29]  fleet flags; bit 0 marks an active fleet
```

Because the file header is `0x97` bytes, slot 1's fleet table begins at
absolute file offset `0x1E77`. That absolute address must not be added to the
slot base again.

The captain's fleet ID is stored at captain-record byte `+0x24`. Consequently,
an NPC's assignment must be found through the same captain-to-fleet link used
for its ships; fleet IDs should not be inferred from a captain's name.

The objective argument is interpreted according to the objective. It can be a
port ID or sailor ID. The two navigation-target words are derived
movement state rather than the authoritative assignment: objectives aimed at a
port copy that port's coordinates, while objectives aimed at a fleet follow
the target fleet's changing coordinates.

See [NPC fleet navigation](fleet-navigation.md) for how a fleet plans and
follows its route to the target.

## Objective values

The ordinary autonomous objective enum contains values 0–9. Value 10 is used
by scripted pursuit, and value 11 is a dialogue-only substitution rather than
a distinct autonomous assignment.

| Value | Meaning                | Argument            | Captain's statement              | Waitress's report                          |
| ----: | ---------------------- | ------------------- | -------------------------------- | ------------------------------------------ |
|     0 | Return home            | home-port ID        | “We're on our way home.”         | heading toward the port                    |
|     1 | Invest                 | destination port ID | heading there to invest          | heading toward the port                    |
|     2 | Trade                  | destination port ID | off to trade goods there         | heading toward the port                    |
|     3 | Waylay fleets          | port ID             | a hostile encounter statement    | waylaying fleets in the region             |
|     4 | Attack merchant fleets | target sailor ID    | a hostile encounter statement    | attacking merchant fleets indiscriminately |
|     5 | Pursue a fleet         | target sailor ID    | looking for that captain         | targeting that captain's fleet             |
|     6 | Pursue a fleet         | target sailor ID    | looking for that captain         | targeting that captain's fleet             |
|     7 | Pursue a fleet         | target sailor ID    | looking for that captain         | targeting that captain's fleet             |
|     8 | Guard a fleet          | target sailor ID    | sailing in a convoy              | guarding that captain's fleet              |
|     9 | Guard a port           | port ID             | on the lookout for pirates       | guarding the port                          |
|    10 | Scripted pursuit       | target sailor ID    | “I have some business with you.” | not handled by the ordinary report table   |

Objective 3's argument is a port whose coordinates become the destination,
as for objectives 0–2 and 9; Otto's storyline, for example, assigns it with
port IDs 28 (Nantes) and 48 (Santo Domingo)
([Otto's storyline](../storylines/otto-baynes.md)).

Objectives 5–7 deliberately share the same public wording and all follow the
target's fleet. Values 5 and 6 use the same pursuit branches in the movement,
target-validation, and encounter code. Their different values identify the
strategy/class route that selected them, rather than two distinct pursuit
algorithms: ordinary offensive modes normally assign 5 to convoys and 6 to
voyaging fleets. Fleet category can still affect the common pursuit code, so a
convoy and a voyaging fleet need not behave identically merely because their
objective handling is shared.

Value 7 is the exception. It follows the same target but suppresses three
ordinary return-home exits during an encounter: the one-in-three post-combat
withdrawal, the strength-based withdrawal, and the pre-engagement withdrawal.
The ordinary strategic selector never emits 7, so it is a persistent special or
scripted pursuit state rather than a normal national sortie.

When an objective from 5 through 7 names the current player, the gossip routine
temporarily dispatches dialogue value 11 and says “And you know what? You are
my next prey.” It does not write 11 back to the fleet record.

Cargo is reported independently of the objective. If fleet byte `+0x21` is not
`0xFF`, the waitress's report follows the objective sentence with a separate
message, raw 544 “carrying %s.”, naming the goods
([Waitresses](../waitresses.md#investigation)).

## How a new autonomous objective is selected

Each nation record has a strategic-mode byte at `+0x03`. The monthly national
update chooses that mode. An NPC fleet consults it later, when the fleet has
returned home and begins a new sortie. The selector at `MAIN.EXE`
`0x397FF–0x3986E` uses the following packed table at file offset `0x47818`:

| Strategic mode | Merchant/Buccaneer |       Convoy/Corsair | Voyaging/Privateer |
| -------------: | -----------------: | -------------------: | -----------------: |
|              0 |         1 — invest |       9 — guard port |    8 — guard fleet |
|              1 |         1 — invest |       9 — guard port |    8 — guard fleet |
|              2 |          2 — trade |       9 — guard port |    8 — guard fleet |
|              3 |         1 — invest |     6 — pursue fleet |   6 — pursue fleet |
|              4 |         1 — invest |     5 — pursue fleet |   6 — pursue fleet |
|              5 |         1 — invest |     5 — pursue fleet |   6 — pursue fleet |
|              6 |         1 — invest |     5 — pursue fleet |   6 — pursue fleet |
|              7 |   6 — pursue fleet |       9 — guard port |   6 — pursue fleet |
|              8 |   6 — pursue fleet | 4 — attack merchants |   6 — pursue fleet |

Modes 0–2 are the normal non-offensive modes. The monthly routine randomly
chooses among them when a nation does not begin an attack; only mode 2 changes
the class pattern, by sending merchant fleets to trade instead of invest.

When a normal nation begins an offensive action, mode 4 is selected if the
target nation's Profit exceeds its own, and mode 5 otherwise. The probability
of beginning that action also uses the nation's aggression byte at nation
record `+0x09`: it is tested against `random(120)` when the target has at least
as much Profit and against `random(90)` when the target has less. The target
nation itself is the cached nation-record byte `+0x02` used by Guild
intelligence.

The pirate record uses mode 7 when its target byte `+0x02` is 7, the player's
nation, and mode 8 otherwise (`0x1CF6A–0x1CF76`), with no roll.

The monthly routine (`0x1CEFB`) works nation by nation: the target T is
`+0x02`, or the protagonist's affiliation when that byte is 7; the roll is
`random(120)` when T's Guild Profit is at least the nation's own, else
`random(90)`; aggression above the roll is offensive (`0x1CEB3`), otherwise
the mode is `random(3)`. The offensive routine first writes 3 (target 7) or 6
(target 6) but then falls through and overwrites `+0x03` with 4 or 5
(`0x1CEB8–0x1CEDD`), so no nation keeps modes 3 or 6; they appear only in the
objective and argument tables. The selector (`0x397FF`) reads the table's
word for the mode and shifts it by 8 for positions 1–4, by 4 for positions 0,
5 and 6, and by 0 for 7–9.

A month is non-offensive when the roll is at least the aggression, so its
chance is `1 − aggression / 120` against a target with at least as much
Guild Profit and `1 − aggression / 90` against a poorer one. With the
new-game aggression values ([Friendship](../friendship.md)):

| Nation   | Aggression | Target at least as rich | Target poorer |
| -------- | ---------: | ----------------------: | ------------: |
| Portugal |         60 |                     50% |           33% |
| Spain    |         70 |                     42% |           22% |
| Turkey   |         80 |                     33% |           11% |
| England  |         90 |                     25% |            0% |
| Italy    |         50 |                     58% |           44% |
| Holland  |         85 |                     29% |            6% |

A convoy whose home turnaround falls in such a month is given objective 9 and
parks ([Guarding a port](#guarding-a-port)); a voyaging fleet is given
objective 8 ([Guarding a fleet](#guarding-a-fleet)).

### The poorest nation is the common target

A nation's target is the other side with the lowest Guild Profit multiplied
by the nation's Relation toward it
([Friendship](../friendship.md), target selection at `0x1CD7F`). In an offensive month its merchant fleets are sent
to a port the target controls, other than its capital, and its convoys and
voyaging fleets pursue the target's fleets: its merchant fleets in mode 4,
when the target is richer, and its convoys in mode 5
([How the argument is selected](#how-the-argument-is-selected)).

With the new-game ports and Relations, the first monthly refresh gives:

| Nation   | Guild Profit | Target  |
| -------- | -----------: | ------- |
| Portugal |        1,880 | Turkey  |
| Turkey   |        1,340 | Italy   |
| Holland  |          868 | Italy   |
| England  |          810 | Spain   |
| Spain    |          788 | Pirates |
| Italy    |          782 | Pirates |

Italy starts as the poorest nation, with the fewest ports besides its capital,
five, and is the target of Turkey and Holland, which are offensive against a
poorer target in 89% and 94% of months. Each port it loses lowers its Guild Profit, which keeps
it the lowest product. A nation whose target is the pirates, who control no
port, has no port that passes the merchant test of modes 4 and 5, so its
merchant destination falls back to a port with no controller. Its warships
are sent after pirate fleets.

A friendly Relation does not protect a poor nation. The Relation enters the
product as its stored value, the displayed one plus 30, over 100, so the
starting Relations toward Italy, displayed −5 to +40, are factors of 0.25 to
0.70, while Guild Profit differs between nations by far more than that. A
capital's Support cannot be changed and its Economy cannot be raised
([Sphere of influence](../sphere-of-influence.md#capital-limitation)), so a
nation reduced to its capital keeps the Guild Profit that port alone gives:
for Italy `floor(750 / 4)` = 187 from Genoa. Its product is then at most
187 × 0.70 = 131 for any nation, below every alternative the starting figures
offer (for Portugal the next lowest is Turkey, 1,340 × 0.30 = 402). So in the
first month only Turkey and Holland choose Italy, and once Italy has lost its
five other ports it is the lowest product for the rest as well.

Being the target then costs it nothing further, since the merchant test of
modes 4 and 5 excludes a capital. The nations targeting it find no port that
passes, and their merchant destination falls back to a port with no
controller, as for a nation targeting the pirates.

A pursuit of a docked fleet is recalled at the pursuer's next refresh
([Pursuit and return transitions](#pursuit-and-return-transitions)), and a
mode 5 pursuit is aimed at a convoy. Once the target's convoys are parked,
every mode 5 sortie against it therefore ends after one daily update: the
pursuer leaves its capital, is sent home, waits out its delay, and is sent
again.

### How ports change hands

A computer fleet moves Support only by investing, and its destination comes
from the nation's mode ([Friendship](../friendship.md), merchant destination
at `0x1D051`), so a port changes its controller in three ways only:

- **A port with no controller is claimed.** Mode 0 picks such a port, and so
  does the fallback of modes 4 and 5 when the target controls no port besides
  its capital. The port becomes an ally once the investing nation's Support
  reaches 75%.
- **A target's port is taken away.** Modes 4 and 5 pick a port the target
  controls. A visit moves Support from the controller to the visitor; when
  the controller falls below 75% the port has no controller, and only a
  further visit that brings a nation to 75% gives it a new one.

- **A nation with no port to invest in invests in ports 75–92.** Modes 0 and
  1 give the objective Invest; when no port passes either test the
  destination falls back to mode 2's range, Cairo to Calicut, whoever controls
  the port. This is the case of a nation that holds only its capital once no
  port is without a controller.

Mode 1 sends merchant fleets to the nation's own ports, which only raises
Support it already holds, and mode 2 trades without investing. A port lost
this way is not sought out again by its former controller: its test for mode
0 is the same as every other nation's, and the scan favors low port IDs.

Ports with no controller are therefore the main source of new allies. Once
none remains, mode 0 finds no port and falls back to mode 1, and a nation
gains a port only at the cost of a nation that someone targets.

### Which port the scan picks

Every mode's destination comes from the same scan (`0x1D0A9–0x1D0D0`). It
walks ports 0–99 in ID order; each port that passes the mode's test draws
`random(5)`, and the first to draw 0 is the destination. If some port passed
but none drew 0, the scan starts again from port 0. With n ports passing, the
k-th of them in ID order is therefore chosen with probability

```text
(1/5) × (4/5)^(k − 1) / (1 − (4/5)^n)
```

For a long list that is 20%, 16%, 13%, 10% and 8% for the first five, 67%
together, and 89% for the first ten; the twentieth is chosen about one time
in 350.

Port IDs 0–41 are the European and Mediterranean ports
([Ports](../ports.md)), so whatever the test, the ports that pass it there
come first: a nation's own European ports in mode 1, the European ports with
no controller in mode 0, and a target's European ports, lowest ID first, in
modes 4 and 5.

### Where Economy and Industry grow

A port's Economy and Industry rise only through investment, and a computer
nation invests only where the scan sends its merchant fleets. Each Invest
visit adds `floor(treasury / 2) × 100` gold to the Market account when the
port's Industry exceeds its Economy and to the Shipyard account otherwise
([Investing and trading](#investing-and-trading)), so it feeds the lower of
the two ratings, Industry on a tie. At month end each account becomes rating
points at 300 gold a point, to at most 1,000
([Market command dialogue](../buildings.md#market-command-dialogue)).

With a treasury of about a tenth of Guild Profit, one visit adds about
`Guild Profit / 60` points: 31 for a Guild Profit of 1,880, 3 for 187. An
account holds at most 50,000 gold, so a rating gains at most 166 points in a
month. Trade (mode 2) adds nothing, and a capital's ratings cannot be raised.

Growth therefore follows the scan's preference. The ports that rise are the
low-ID ports each test admits, most of all a rich nation's own European
ports once no port is left without a controller and its non-offensive months
fall back from mode 0 to mode 1. Ports far down the list are seldom chosen
and keep their starting ratings.

### Only fleets based at the capital sortie

Before the table is consulted, the selector compares the fleet's argument,
which after a return home is its home port, with its nation's capital, nation
byte `+0x0A` (`0x39810–0x3981A`). If they differ, it returns objective 0 and
the fleet is sent “home” again. Every national fleet in the new-game data is
based at its capital, but seven of the nine pirate fleets are not: the pirate
capital is Algiers (port 4), while buccaneers 61–64 are based at Caracas,
Cartagena, Havana, and Margarita (ports 42–45) and privateers 67–69 at Tunis
(port 5). Only corsairs 65–66 therefore ever hunt; the other seven never
receive an objective other than 0, and pirates never invest or trade in any
case.

A fleet told to return to the port it is already in still leaves it. The
route builder (`0x28A18`) steers first to the world-graph node nearest the
target and only then to the exact port, and the direct shortcut applies only
when the fleet stands exactly on a node (`0x28A49–0x28A54`). For Tunis
(242, 372) that node is 136 at (242, 365), 7 tiles due north, so a Tunis
privateer sails 7 tiles north, turns back, docks, waits its arrival delay,
and repeats. The Caribbean buccaneers loop the same way at their own ports.

Relaunching a destroyed fleet sets its home port to the capital
([Fleet regeneration](../fleets.md#new-commanders)), so a replacement pirate
fleet is based at Algiers and sorties normally. The relaunch (`0x1D8E8`, called
only from `0x1DAEB`) takes the nation as the fleet ID divided by 10 and writes
that nation's capital to `+0x26` (`0x1D971–0x1D974`), with no test of the
fleet's ID or of its former home port. No other routine writes a computer
fleet's home port; the only other write to fleet `+0x26` is Defect's, for the
player's fleet (`0x305C3`). A stranded pirate fleet thus keeps its home port
until it is defeated and relaunched.

The table gives buccaneers and privateers objective 6 in both pirate modes,
7 and 8, so a pirate fleet of either class that is based at the capital
pursues fleets: the player's in mode 7, and one of the target nation's in
mode 8 ([How the argument is selected](#how-the-argument-is-selected)).

The new-game file also leaves the pirates' targets `+0x04/+0x06` at other
ports (for example Azov for fleet 67 and Alexandria for fleet 61), with
objective 0 and their home port as argument. They first sail the long graph
route to that stale target, 41–72 nodes around Africa or across the top of
the map, and only on arrival are snapped home and begin the loop above.

The same holds for every computer fleet. In the new-game data each one is at
sea with objective 0 and its home port as argument, while its target is the
position of an unrelated port: port `ID mod 42` for fleets 1–59 (fleet 23's
point, (384, 316), is a land tile two west of port 23, Kaffa, at (386, 316)) and port `ID − 43` for fleets 61–69. The
targets thus run down the list of the 42 European and Mediterranean ports in
fleet order, whatever the fleet's nation. Arrival for objective 0 places a
fleet on the port named by its argument (`0x1F412`), so each fleet sails to
that port and is then at its home port. No national fleet heads for its own
capital first.

The coordinates are stored in each fleet record; nothing looks the port up
when a game starts, which is how fleet 23's point can differ from Kaffa's.

## How the argument is selected

After selecting an objective, `MAIN.EXE` `0x396DB–0x397FE` chooses its argument
and initializes the navigation target:

T is the nation's target `+0x02`, or the protagonist's affiliation when it
is 7. The jump table is at `0x3971C`:

|          Objective | Argument rule                                                                                                                                              |
| -----------------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
|               0, 9 | The fleet's own home port (`0x394F1`).                                                                                                                     |
|                1–2 | The nation's cached merchant-fleet destination at nation byte `+0x04`.                                                                                     |
|               3, 7 | Nothing: the existing argument and course are kept.                                                                                                        |
|                  4 | The current player's fleet (`0x395B9`).                                                                                                                    |
|                  8 | One of the nation's own merchant fleets, `n × 10 + 1 + random(4)`.                                                                                         |
| 5–6, modes 3 and 7 | The current player's fleet.                                                                                                                                |
| 5–6, modes 4 and 8 | `T × 10 + random(5)` when the protagonist's rank is above 2, which includes T's protagonist fleet; otherwise `T × 10 + 1 + random(4)` (`0x39777–0x397AF`). |
|        5–6, mode 5 | `T × 10 + 5 + random(2)`, a convoy.                                                                                                                        |
|        5–6, mode 6 | `61 + random(9)`, a pirate fleet.                                                                                                                          |
|     5–6, modes 0–2 | Nothing.                                                                                                                                                   |

The two assignment helpers do the writing. `0x394F1` (to a port) sets the
port's position as target for objective 0 at once; unless the fleet has
story flag `0x40`, a tripped class guard with an objective other than 0
writes objective 0, the home port and a 5-day delay instead. A docked fleet
inside the loaded area first moves to the first of 12 tiles around it that is
water for its 2 × 2 block (`0x294E0`; with none, the same home-and-wait).
Then the objective (`0xFF` keeps it), the port as argument, its position as
target, route word `0x4000`, and `+0x29 &= 0xCF`. `0x395B9` (after a fleet)
does the same with the target's commodore as argument, but its guard has no
exemption for objective 0, and an inactive target sends the fleet home.

For fleet-targeted objectives the stored argument is the target captain's
sailor ID, not the target fleet ID. The game resolves the sailor's current
fleet through sailor byte `+0x24`, allowing the reference to remain valid if a
story script changes that captain's fleet.

## Assignment lifecycle

The normal lifecycle is:

```text
return home (0)
    → repair/replenish and wait for the arrival-action delay
    → choose an objective from fleet class + national strategic mode
    → choose its port or fleet argument
    → copy or continually follow the destination coordinates
    → perform the assignment
    → return home
```

Investment and trade handlers explicitly reset the objective to 0 after doing
their port work. Combat, destruction, story events, and target validity can
also retarget a fleet or send it home.

### Where the objective and the target disagree

A fleet record holds its home port (`+0x26`), its objective and argument
(`+0x1B`, `+0x1C`), and separately the position it steers at
(`+0x04/+0x06`). The two assignment helpers write the objective, the argument
and the position together, so in ordinary play they agree. Arrival trusts the
argument, not the position: a fleet on objective 0, 1, 2 or 9 that stands on
its target is placed on the port its argument names (`0x1F412`). Where
something else has written one without the other, the fleet moves or acts in
a place its objective does not describe:

- **The new-game data.** Every fleet has objective 0 and its home port as
  argument, with the position of an unrelated port as target
  ([Only fleets based at the capital sortie](#only-fleets-based-at-the-capital-sortie)).
  It sails there and is placed at home.
- **A tripped class guard at sea.** The objective becomes 0 and the argument
  the home port, but the target is left alone (`0x395DE–0x395EF`). The fleet
  reaches its old target and is placed at home
  ([Arrival-action delay](#arrival-action-delay)).
- **A tripped class guard in a foreign port.** The fleet stays docked there
  with objective 0 and its home port as argument, and the Return Home handler,
  which makes no test of position, runs the home turnaround in that port.
- **The capital test.** The selector compares the argument with the nation's
  capital (`0x39810–0x3981A`) and never reads `+0x26`, so a fleet whose home
  port is not the capital is sent home again without end.

For objectives that follow a fleet, the separate position is what makes a
pursuer lag: it is refreshed from the target fleet only on some updates
([Pursuit and return transitions](#pursuit-and-return-transitions)). For
objectives aimed at a port it carries nothing the argument does not.

### Investing and trading

Only merchant fleets (positions 1–4) invest or trade, and each sortie does one
of the two: strategic mode 2 gives Trade, modes 0, 1, and 3–6 give Invest
([selection](#how-a-new-autonomous-objective-is-selected)). Both handlers run
once the arrival delay has expired, do nothing at the nation's own capital,
and then send the fleet home.

**Invest** (`0x39991–0x39B0C`), skipped when the treasury `+0x24` is below 2:

1. Half the treasury, times 100 gold, is added to the port's Market investment
   when its Industry exceeds its Economy, and to its Shipyard investment
   otherwise; if that account already holds 50,000, the other one is used.
   Each account is capped at 50,000 and converted into Economy and Industry
   at month end ([Market command dialogue](../buildings.md#market-command-dialogue)).
2. The treasury is halved.
3. The nation's support in the port (executable `+0x08 + nation`, `+0x0A + nation` in [ports.md](../ports.md))
   rises by `min(100 − support, floor(6 × treasury / 10))`, using the halved
   treasury. The same number of points, up to the other nations' total, is
   removed from the other nations' support there one point at a time,
   cycling through them in nation order.

A visit therefore moves about 3% of the nation's Guild Profit in Support
points. A port held at 100% falls below the 75% an ally needs
([Sphere of influence](../sphere-of-influence.md)) in one visit when the gain
is 26 or more, which takes a treasury of 87 and so a Guild Profit of about 850.

**Trade** (`0x39B0D–0x39C39`): the fleet buys a random goods type (IDs 10–25)
at the port's current price, as much as the treasury allows up to 1,000
units, pays for it from the treasury, and raises that goods category's price
rate there by 3–5 (to at most 100).

**Back home** (`0x39886–0x39990`): if the fleet carries cargo, every price
rate at its home port falls by `random(3)`, and the cargo's category by 2
more (never below 0). Each ship slot's durability is then set to its maximum
(`0x398F3–0x39909`), the fleet's treasury is reset to
`floor(Guild Profit / 10) + 1 + random(3)`, its cargo is cleared, and a new
objective is chosen. Nothing else is restored: the crew word of a slot is not
written and an emptied slot stays empty, so crew losses and sunk ships last
until the fleet is defeated and refilled
([Fleet regeneration](../fleets.md#refilling-ships)).

### Arrival-action delay

`fleet[0x27]` is the timer behind the apparent turnaround wait. It is set
to `8 + random(8)` on arrival (`0x1F440–0x1F44A`), to `5 + random(10)` when a
fleet is relaunched (`0x1D977–0x1D981`), and to 5 by the class guard; nothing
else writes it. The handlers for Return
Home, Invest, and Trade decrement it and take no action until it reaches zero.
Thus it delays the action on arrival at a port, not just a fleet's departure
from home. The timer remains present but is not consumed while a fleet is
following another fleet or waylaying near a port.

Two assignment helpers can instead keep a fleet at home with a fixed delay of
5 (`0x394F1`, `0x395B9`, guard `0x3941E`). The guard counts the fleets of the
caller's class in its block of ten that are not docked (fleet `+0x29` bit
`0x10` clear), the caller included: at least two merchant/buccaneer fleets
(positions 1–4), or at least one convoy/corsair (5–6) or voyaging/privateer
(7–9) fleet, trips it. A fleet with bit `0x40` is exempt. So a nation has at
most two merchant fleets and one fleet of each other class at sea at once,
and the others wait in port, retrying every 5. A docked fleet does not count
itself, but one at sea does: if `0x395B9` runs on a convoy or voyaging fleet
already at sea, the guard always trips and its objective becomes 0, although
its current course is kept until it arrives. The trip writes only the
objective, the home port as argument, and the delay (`0x395DE–0x395EF`), so
the fleet still steers at its old target. When it stands on that point,
arrival treats it as a fleet that has returned home and places it on its home
port (`0x1F412`), wherever the point was. This happens to a voyaging fleet on
objective 8 whose guard reaction fires
([Guarding a port](#guarding-a-port)) and to a corsair in the second branch
of [Corsairs and the player's rank](#corsairs-and-the-players-rank).

The guard also applies when the argument selector sends a fleet home,
because it calls `0x394F1` with `0xFF`, keep the objective, and not with 0
(`0x397EA–0x397F7`). A merchant fleet that has invested or traded is thus
held in the foreign port, docked with objective 0 and a delay of 5, while two
other merchant fleets of its nation are at sea. The Return Home handler
(`0x39886`) makes no test of where the fleet is, so when that delay runs out
the fleet is repaired, its treasury is reset, and it chooses its next
objective there. The
stranded pirate fleets are limited the same way: at most two buccaneers and
one privateer make their loop at a time.

A defeated fleet counts as at sea. Only arrival (`0x1F3E6`) and relaunch
(`0x1D984`) set bit `0x10`; defeat clears only the active bit (`0x1531F`,
`0x1F9D5`), and the guard never tests the active bit. Until the fleet is
relaunched ([New commanders](../fleets.md#new-commanders)) it therefore takes
one of its class's places: a defeated convoy or voyaging fleet keeps its
siblings in port, and a defeated merchant fleet leaves room for only one more.

The delay counts days. The day loop (`0x2052F`) runs once per 20-minute tick,
72 per day, and on tick _t_ updates fleet _t_ only (`0x20595–0x205B5`), so
every fleet is updated once a day; a docked fleet's update calls the
port-action handler (`0x1FF0A` → `0x39C43`), which decrements `+0x27`. Fleets
inside the loaded sea area are moved every tick by `0x2025D`, but its port
handler runs only at tick 0 (`0x202CF`), also once a day. The arrival wait is
therefore 8–15 days, and a fleet held back by the class guard retries after
5 days.

At sea, the per-tick loop (`0x2025D`) runs the port handler at tick 0 for
every docked fleet before testing whether it is inside the loaded area
(`0x202C2–0x202D1`). A docked fleet outside the area is also handled by its
daily update, so at sea its delay counts down twice a day; in port, and
inside the area, once.

### Guarding a port

The port handler (`0x39C43`) runs its jump table only for objectives 0–2 and
9 (`0x39C4D–0x39C57`), through the far pointers at `DS:0xBCBA` (file offset
`0x4782A`). The entries for 0, 1 and 2 are Return Home, Invest and Trade; the
entry for 9, like those for 3–8 and 10, is a bare `retf`
(`0x39C3A–0x39C41`). Nothing therefore decrements the delay of a fleet
guarding a port.

Arrival (`0x1F3E3`) sets `+0x29 |= 0x30`, places the fleet on its port
(objectives 0, 1, 2 and 9), clears the docked bit again for objective 3, sets
the delay to `8 + random(8)` and runs the handler at once. It has two
callers, the off-screen step (`0x1F6C0`) and the in-area step (`0x20343`),
and both call it only for objectives 0–3 and 9, or a value above 10
(`0x1F6AD–0x1F6BD`, `0x2032E–0x2033E`), for which arrival skips its jump
table and places nothing (`0x1F3EF`). Its jump table also has an entry that would place a fleet
on its target's fleet for objectives 5–8 and 10 (`0x1F422`), but no caller
reaches it ([Guarding a fleet](#guarding-a-fleet)).

A fleet given objective 9 at its home turnaround is undocked and routed to
its own home port (`0x397EA` → `0x394F1`). Like any fleet sent to the port it
is already in, it sails to the nearest graph node and back
([Only fleets based at the capital sortie](#only-fleets-based-at-the-capital-sortie)).
On arrival it docks and stays docked: its delay never counts down and it
never chooses another objective.

While docked, the fleet is out of play:

- the list behind Battle and Gossip skips docked fleets (`0x18459`), and the
  sea view does not draw them ([At sea](../at-sea.md));
- another computer fleet cannot fight it (`0x1FB29–0x1FB39`); and
- its own encounter check acts only for objectives 4–7
  (`0x1FD13–0x1FD1F`, `0x1FE07–0x1FE13`).

It therefore cannot be defeated, so relaunch never applies to it. The docked
bit is set only by arrival (`0x1F3E6`) and relaunch (`0x1D984`), and cleared
only at `0x1F41C` (objective 3's arrival), `0x1F6FD` and `0x2037C` (a
following fleet re-aimed), `0x395B0` (`0x394F1`) and `0x39676` (`0x395B9`).
Of the callers of those two helpers, the others act on a fleet with objective
4–7, on the home turnaround of objective 0, or on an inactive fleet, so only
two can reach a docked fleet on objective 9:

- the guard reaction below (`0x1F8CA`); and
- a story script, either through the script action that re-aims a fleet by
  its objective (`0x37BDC` → `0x3967F`, called from the script interpreter at
  `0x38DCF`) or by writing the fleet record directly
  ([Story flag `0x40`](#story-flag-0x40)).

Convoy, voyaging and pirate fleets guarding (objectives 8 and 9) react to
attacks on their nation only when the clock is a multiple of 12 during their
daily update (`0x1F841`); at sea, where fleet t is updated when the clock
reaches t + 1, that means fleets 35, 47 and 59. Each active fleet on
objective 5–7 whose target belongs to the guard's nation is answered with
objective 5 (position 6 or below) or 6 against it, on
`random(2)` = 0 when the commander's personality has bit `0x80`, always
otherwise; the last call wins, subject to the class guard. The hunting fleet
can be any computer fleet, and the hunted one any fleet of the guard's
nation, the protagonist's included (`0x1F873–0x1F897`). Either result of
`0x395B9` ends the guarding: when the class guard passes, the fleet is
undocked and pursues; when it trips, the fleet stays docked with objective 0
and a delay of 5, which the port handler now counts down before choosing a
new objective.

In port the clock moves in jumps, so more fleets pass the clock test. The
tick routine adds the whole duration the town loop returns
(`0x204A2–0x204A5`), 2–4 ticks for a building visit, and the day loop then
updates every fleet numbered from the old tick up to the new one with the
clock already at its new value (`0x205AF–0x205B5`). A fleet passes when a
visit ends on tick 12, 24, 36, 48, 60 or 72 and passed the tick of its own
number, so only the four numbers below each multiple of 12 can: among the
guarding classes, fleets 8, 9, 35, 45–47, 56–59, 68 and 69.

Check In at the Lodge sets the clock to 72 (`0x2EA8B`, `0x204BD–0x204C4`).
Every fleet numbered from the tick of Check In upward is then updated with a
clock of 72 and passes. The midnight routine starts the next day at tick 24
(`0x1E963–0x1E96A`), and the day loop updates fleets 0–23, which that day
would otherwise skip, with the clock still at 72 (`0x205DE–0x20608`), so they
pass as well. A night at the Lodge thus runs the reaction for every guarding
fleet except those numbered from 24 up to the tick before Check In.

A parked fleet also ends any pursuit of itself. Its delay stays at the 8–15
set on arrival, and a pursuer whose target's fleet has a nonzero delay goes
home at its next pursuit refresh
([Pursuit and return transitions](#pursuit-and-return-transitions)). Mode 5
aims convoys and voyaging fleets at the target nation's convoys
([How the argument is selected](#how-the-argument-is-selected)), so such a
sortie against a parked convoy is recalled at the pursuer's next refresh.

### Guarding a fleet

Objective 8's argument is the commodore of one of the nation's own merchant
fleets. The target validation (`0x1F94E`) covers objectives 5–8 and 10: each
daily update it copies the target fleet's position into `+0x04/+0x06`, always
inside the loaded area and on `random(4)` = 0 outside it
(`0x1F97B–0x1F9B9`), and sends the fleet home when the target captain is
unusable (`0x1F9BF`).

A fleet on objective 8 never docks. When a fleet on objective 5–8 or 10
stands on its target, both step routines re-aim it at the target fleet's
current position and clear the docked bits instead of calling arrival
(`0x1F6AD–0x1F6FD`, `0x2032E–0x2037C`). The re-aim also writes route word
`0x4000` or `0x6000`, a rebuild, and the route builder steers to the nearest
graph node before the exact target
([Only fleets based at the capital sortie](#only-fleets-based-at-the-capital-sortie)).
While its merchant fleet is docked, a guarding fleet therefore moves back and
forth between the port and that node.

The merchant fleet is chosen without regard to where it is: at sea, docked
abroad, or docked at the capital. The guarding fleet sails to wherever it is
and follows it from there.

Nor does it give up. The pursuit refresh (`0x1F71B`) branches on the
objective (`0x1F760–0x1F775`): 4–6 go to the give-up logic, 7 does nothing,
and 8 and 9 go only to the guard reaction. Objective 8 therefore has no daily
give-up roll and no exit when its target is docked, and the encounter check
ignores it. It ends only when:

- the target captain loses his fleet or his in-use flag (`0x1F9BF`);
- the guard reaction gives the fleet a pursuit;
- the steering check sends home a fleet that stands on its target with route
  bit `0x40` set, but only when the route state, run a second time that day
  after the daily update's own call (`0x1FF17`), returns 0
  (`0x1F34C–0x1F36B`). Off screen the route state always returns 1
  (`0x299A6–0x299C4`; the route builder's only exit is `0x28A58`), so this
  needs the fleet inside the loaded area while the player is in port; or
- a story script retargets the fleet.

For as long as it lasts, the fleet is undocked and counts for the
[class guard](#arrival-action-delay). A nation's other two voyaging fleets are
therefore held in port, retrying every 5 days, while the third guards a
merchant fleet.

### Invest and Trade in detail

Invest (`0x39991`) adds `floor(treasury / 2) × 100` to the Market
investment when the port's Industry exceeds its Economy, else to the
Shipyard's, using the other account when the first holds 50,000 and nothing
when both do; the treasury becomes `treasury − floor(treasury / 2)`. The
Support gain uses that halved treasury, and the points are taken from the
other nations one at a time in nation order, pass after pass, up to their
total. Trade (`0x39B0D`) picks goods `10 + random(16)`, prices them as
`floor((rate + 50) × sale base / 100)` from the port's Market table, needs
`100 × treasury` to cover one unit, buys
`min(1000, floor(100 × treasury / price))`, raises the category's rate by
`min(100 − rate, 3 + random(3))`, and takes `trunc(amount × price / 100)`
from the treasury. Both then set objective 0 and run the argument selector,
which sends the fleet home.

### Pursuit and return transitions

Pursuit objectives validate their target captain before refreshing a course. A
target is usable only if sailor flag `0x20` is set and the sailor has a fleet
ID other than `0xFF`; an unusable target is redirected to the pursuer's home
port. The redirect (`0x1F9BF`) calls the assignment helper `0x394F1` with
objective 0 and the home port, which writes objective 0, the home port as
argument, the port's coordinates as target, and route word `0x4000`
(`0x39585–0x395AB`); the class guard is skipped for objective 0. This validation is later than objective selection. At selection
time the game has already stored objective 6 and a target captain; it only
checks that captain's referenced fleet has its active bit. The stricter captain-status
check occurs during a subsequent pursuit refresh. A fleet can therefore leave
port with an explicit pursuit assignment, make a little progress toward the
selected target, and then be redirected home when that later check fails.

A pursuer steers straight at its target only inside the loaded sea area.
Every refresh of the target writes route word `0x6000`, steer at the exact
target, when the pursuer itself is inside the area, and `0x4000`, rebuild the
graph route, when it is outside (`0x1F9A7–0x1F9B9`, `0x1F6E7–0x1F6FA`,
`0x20379`). This holds for objectives 5–8 and 10 whatever the target, the
player or a computer fleet. Outside the area a pursuer follows the graph like
any other fleet ([NPC fleet navigation](fleet-navigation.md)); a fleet bound
for a port follows it inside the area too, until its last leg.

Inside the area each leg of the chase comes from the local search
([The local search](fleet-navigation.md#the-local-search)): a flood of the
72 × 72 area outward from the target, admitting a cell only when the fleet's
2 × 2 block is water there, then a descent from the fleet's cell that yields
the next waypoint. The search runs again when the fleet stands on that
waypoint or is blocked. A pursuer therefore follows its target along any
water route the area contains, a river included. It fails when the target
cell is land or when no route lies inside the area
([Temporary-waypoint deadlock](fleet-navigation.md#temporary-waypoint-deadlock)).

While the player is at sea, the daily update returns early for a fleet inside
the area (`0x1FEA8–0x1FEBC`), so the target validation does not run for it.
Its target is read again only when it stands on the old one
(`0x2031A–0x2037C`). A pursuer near the player thus sails to where its target
was, then to where the target has gone since. While the player is in port the
daily update runs for these fleets and refreshes the target every day.

Pursuers also give up on their own (`0x1F71B`, which acts only for pirate
fleets 61–69 and for fleets in positions 5–9, `0x1F749–0x1F753`). If the
target's fleet
has a nonzero arrival delay `+0x27`, meaning it is docked and waiting, the
pursuer goes home (`0x1F7E0`, `0x1F828`). Otherwise it goes home on a roll
each daily update: 1 in 15 for positions up to 6, or 1 in 30 if the
commander's `+0x27` bit `0x20` is set; 1 in 30 or 1 in 60 for positions 7–9.
The player's fleet never sets `+0x27`, so pursuing the player never triggers
the first exit. A target in an unused protagonist slot fails the active-fleet
test at `0x395F2`, and the pursuer is sent straight home.

Objective 4, Attack Merchant Fleets, is also fleet-targeted: its ordinary
argument selector records the current player's captain and aims the fleet at
the player's position at that moment. Nothing refreshes that target while the
objective is 4: the target validation covers objectives 5–8 and 10 only, and
the seven tests for objective 4 in the executable are the off-screen arrival
(`0x1F61A`), the second corsair branch (`0x1F77F`), the two encounter checks
(`0x1FD13`, `0x1FD22`, `0x1FE07`, `0x1FE15`) and the in-area arrival
(`0x20328`). The encounter checks change objective 4 to objective 5 without
writing the argument: the daily one when a weaker fleet 0–59 is in the
corsair's block (`0x1FD97`), the in-area one on exact overlap with the
player. The argument is still the player's captain, so from then on the fleet
is an ordinary pursuer of the player, with its target refreshed. Objectives
5–7 whose target fleet becomes
inactive receive a homeward course. Objective 7 then differs as described above
by resisting the normal encounter withdrawals.

### Battles between computer fleets

A fleet with objective 4–7 meets its target when both are in the same
24 × 24-tile block of the world (`0x1FCEF`). If the target is another
computer fleet, the encounter (`0x1FA1E`, called once a day off screen at
`0x1FEFD` and each tick in the loaded sea area at `0x20314`) is resolved
without a battle screen:

1. Nothing happens outside daytime, ticks 18–53 (06:00 to 18:00; `0x1FA60`).
2. Outside the loaded sea area, the target escapes when `random(150)` is below
   its captain's Seamanship (`0x1FAF4`); the pursuer then heads home unless
   its objective is 7. Inside the loaded area there is no escape roll.
3. Unless its objective is 7, the pursuer is sent home even when the fight goes
   ahead (`0x1FB0F`), so each sortie produces at most one exchange.
4. There is no fight if the target has flag `0x40`, is inactive, or is docked
   (`0x1FB29–0x1FB39`).
5. Each side deals `floor(strength / 10)` points of durability, using both
   fleets' strength ratings from before the exchange. Damage is taken from the
   last ship slot backwards: a ship whose durability is no more than what
   remains sinks and the rest carries over; otherwise the ship loses the
   remainder (`0x1FB3E–0x1FBCD`, `0x1FBF2–0x1FC29`). A sunk ship only loses
   status bit `0x10` (`0x1FB70`, `0x1FC1F`); its durability byte and the rest
   of its slot stay as they were.
6. For each target ship sunk, a fifth of the target's cargo (`+0x22`, divided
   as a signed word) and a fifth of its treasury (`+0x24`, unsigned) are
   subtracted from the target in full, so a second ship sunk in the same
   exchange takes a fifth of what is left. The attacker gains
   `min(1,000 − own cargo, share)` and `min(60,000 − own treasury, share)`, so
   whatever its caps leave out is lost, and it adopts the target's cargo type
   (`0x1FB74–0x1FBC1`).
7. The target is handled first: its damage is applied, its strength is
   recalculated (`0x1D40F`), and if it is left with no durability it loses
   its commander and is marked inactive
   ([Fleet regeneration](../fleets.md#fleet-regeneration); `0x1F9D0`) and the
   attacker is sent home (`0x1FBDD–0x1FBED`). Only then does the attacker
   take its own damage, have its strength recalculated, and, with no
   durability left, lose its commander (`0x1FBF2–0x1FC3E`).
8. Relations then fall by 2 or 3 (to no less than 0), between two nations
   that the routine does not take from the attacker (`0x1FC41–0x1FCE6`). The
   first is the byte `DS:0xC1F8`. Its only writer is the port handler, which
   stores the number of the fleet it is running for divided by 10, for
   objectives 0–2 and 9 (`0x39C59–0x39C62`), so it names the nation of
   whichever fleet last ran its port handler, often a docked fleet updated
   earlier and not necessarily of the attacker's nation. It starts at 0,
   Portugal, when the program clears its uninitialized data
   (`0x89C7–0x89D1`), and nothing resets it. The second is the target
   captain's fleet byte divided by 10, read after the losses of step 7. When
   the first nation is a national one (below 6), its Relation toward the
   second falls by 2 or 3 and a national second nation copies that value
   back; when it is the pirates, the second nation's Relation with the
   pirates falls by 2 or 3 instead.

   When the target fleet has been destroyed, its captain's fleet byte is
   already `0xFF` (`0x1F9D0`), so the second nation reads as 25. No value is
   copied back, and when the first nation is a national one the subtraction
   lands on byte `+0x0B + 25` of its 32-byte record, which is byte `+0x04` of
   the next record: the next nation's merchant-fleet destination
   ([Monthly Guild refresh](../sphere-of-influence.md#monthly-guild-refresh)),
   or for Holland the pirates' one, loses 2 or 3 (to no less than 0;
   `0xFF`, none, becomes `0xFD` or `0xFC`). This is a bug in the original: a
   destroyed fleet moves another nation's merchant destination instead of
   lowering a Relation.

Strength is `floor((total durability + 4) / 5)`, so one exchange removes about
a fiftieth of the other fleet's total durability. With the escape roll, the
daylight window, and one exchange per sortie, computer fleets rarely sink one
another's ships and almost never destroy a whole fleet.

These fights never involve the player. The only battle-screen call in the
encounter (`0x163E8`, `FC4:11A8`, a near call at `0x1FABE` that wraps
within segment `0xFC4`) is reached when the target is the
protagonist (`0x1FA7E–0x1FA87`): a fleet without flag `0x40` is sent home
instead when the protagonist's rank is 0 (`0x1FA87–0x1FAAA`), and after the
battle a surviving attacker without `0x40` and not on objective 7 goes home
on `random(3) = 0` (`0x1FAC6–0x1FAE7`). No message is shown for a fight between
two computer fleets, even on screen. Fleets join a battle as assisting fleets
only when a battle involving the player starts: `0x1843A` lists the active,
undocked fleets within 2 tiles of the player's fleet on both axes (`0x183EC`)
([Fleets that join a battle](../naval-battle.md#fleets-that-join-a-battle)).

### Story flag `0x40`

No executable routine sets fleet flag `0x40`, and no fleet has it in the
new-game data. Story scripts give it to the fleets they direct, writing
flags `0x41` (active plus `0x40`) to Catalina's pursuers, Ezequiel's fleets,
Otto's armada, Rudolph's fleet, and similar story fleets. The flag survives
defeat (`0x1531F` and `0x1F9D5` clear only the active bit) and is removed
when a relaunch writes flags `0x31` (`0x1D984`). A fleet with it:

- ignores the class limit on departures (`0x3951E`, `0x395D0`);
- skips the pursuit refresh entirely, so it never gives up, retargets, or
  answers attacks on its nation (`0x1F740`);
- keeps its course where an ordinary fleet would be sent home by the
  steering check at `0x1F36B`;
- ignores the rank gate below and the one-in-three withdrawal after an
  encounter (`0x1FA87`, `0x1FACF`);
- is not sent home after the player surrenders to it (`0x15CA2`); and
- cannot be attacked by other computer fleets (`0x1FB29`).

### Corsairs and the player's rank

Corsairs explain a distinct pirate encounter path. In pirate strategic mode 8,
their ordinary assignment is objective 4, Attack Merchant Fleets, whose
argument is the current player's captain. Objective 4 sails to where the
player was when it was assigned; it becomes objective 5 against the player,
which follows the player's fleet, at the corsair's first encounter check that
finds a weaker fleet in its block or the player on its tile
([Pursuit and return transitions](#pursuit-and-return-transitions)).

Before starting that battle, the encounter routine makes a rank/status gate for
the player. For a fleet without flag `0x40`, the check at `MAIN.EXE`
`0x1FA87–0x1FA9A` reads the byte at runtime address
`0x13EB + protagonist ID × 14`. That is `+0x0D` of the current protagonist's
14-byte Fame/Friendship record (runtime `0x13DE`, save-slot offset `0x05B6`):
the stored rank, from No Rank 0 through Duke 9. A zero rank sends the fleet
home; any nonzero rank permits the encounter to continue. Corsairs therefore
break off from a commoner but attack a protagonist holding any title, from
Page upward.

The daily encounter check (`0x1FCEF`) for objective 4 is written
`position ≥ 1 || position ≤ 4`, so every active, undocked fleet 0–59 in the
corsair's 24 × 24 block qualifies whose strength byte `+0x28` is below the
corsair's.

The pursuit refresh has a second corsair branch (`0x1F778–0x1F943`). When a
pirate fleet on objective 4 is inside the loaded sea area, it rolls
`random(3)`, or `random(2)` if its commander's personality bit `0x80` is
clear, and on 0 lists every active fleet 0–59 that is a national merchant
fleet (positions 1–4) or the player's fleet, the latter only if the
protagonist holds a title. It picks one at random and asks `0x395B9` for
objective 5 against it. Only corsairs ever hold objective 4, and a corsair
already at sea counts itself for the [class guard](#arrival-action-delay), so
the guard always trips: instead of chasing the chosen fleet, the corsair gets
objective 0, its home port, and a 5-day delay, and keeps its current course
until it arrives. The branch can run only while the player is in port,
because the daily update skips fleets in the loaded area while the player is
at sea (`0x1FEAF–0x1FEBC`). A corsair with story flag `0x40` never reaches it
(`0x1F740`).

### Corsairs guarding Algiers

Objective 4 has no parked state: it ends in a return home, where the Return
Home handler counts the delay down and the selector gives objective 4 again.
The [class guard](#arrival-action-delay) lets one corsair sail at a time. A
corsair parks only in pirate mode 7, where the table gives its class
objective 9 ([Guarding a port](#guarding-a-port)).

Mode 7 needs the pirate record's target byte to be 7, the player. The monthly
target routine sets that when
`100 + random(50) < |200 − stored Friendship with Piracy|`, reading the
seventh Friendship byte of the protagonist's own record
(`0x1CE7A–0x1CEA2`; [Friendship](../friendship.md#player-friendship)). The
nation-to-nation Relations play no part. The stored value must be below 100,
a displayed Friendship below 0: the chance is `(100 − stored) / 50`, 2% at
−1 and certain from −50.

Only one routine lowers that byte:

- **Defect** takes 30 from the Friendship with the former affiliation when it
  is at least 30 (`0x305F1–0x30600`). The former affiliation is the sailor's
  nation nibble, so for a protagonist affiliated with Piracy it is the Piracy
  byte (`0x3056B–0x30579`).
- The naval-victory routine skips the target-Friendship loss when the
  defeated fleet is a pirate one (`0x15ED2–0x15ED6`), and returns before the
  same-nation loss when the protagonist is a pirate (`0x15F03–0x15F09`).
- The investment side effects lower Friendship only with a nation and raise
  the Piracy byte for a pirate protagonist
  ([Investment and port control](../friendship.md#investment-and-port-control)).
- The story scripts address the Friendship bytes twice, both times Spain's
  (`SNR2.DAT 0x07CB`, `SNR3.DAT 0x096F`).

For a protagonist who never defects from Piracy the pirate mode is therefore
always 8, and the corsairs alternate between objective 4 and home.

Defect is offered to a Piracy-affiliated protagonist at every Palace: its
first test only compares the port's nation with the affiliation
(`0x30AD3–0x30ADF`; [Defection](../friendship.md#defection)). One defection
leaves the stored Friendship at 70, so the pirates target the player in 60% of
months, and nothing raises it again for a protagonist of a nation. A corsair
whose home turnaround falls in such a month parks at Algiers. In the same
months a buccaneer or privateer that has been relaunched at Algiers is given
objective 6 against the player
([Only fleets based at the capital sortie](#only-fleets-based-at-the-capital-sortie)).

### Profit and fleet activity

Guild Profit is read when an autonomous fleet completes its home turnaround.
The game sets fleet word `+0x24` to:

```text
floor(Guild Profit / 10) + 1 + random(3)
```

That value is subsequently used to scale investments and trade cargo, so a
wealthier nation sends better-funded investment and trading sorties. Guild
Profit also affects the monthly choice to begin an offensive national
strategy.

It does not change how many fleets sail at once: the class guard above is a
fixed count. Nor does a nation's own Guild Profit set how fast its defeated
fleets return: the monthly refill allowance and the ship types it offers are
computed from Portugal's Guild Profit for every nation
([Fleet regeneration](../fleets.md#refilling-ships)).

## Relevant code

- `MAIN.EXE` `0x2589B–0x25A11`: captain-gossip objective dispatcher.
- `MAIN.EXE` `0x2CAA5–0x2CCD6`: waitress fleet report, objective dispatcher,
  cargo report, and position report.
- `MAIN.EXE` `0x1CD7F–0x1CF7E`: monthly target and strategic-mode update.
- `MAIN.EXE` `0x397FF–0x3986E`: class-and-strategy objective selector.
- `MAIN.EXE` file offset `0x47818`: packed objective table.
- `MAIN.EXE` `0x396DB–0x397FE`: objective-argument selector.
- `MAIN.EXE` `0x39886–0x39990`: home turnaround and new-sortie setup.
- `MAIN.EXE` `0x3986F–0x39885`: decrement arrival-action delay.
- `MAIN.EXE` `0x39991–0x39C39`: investment and trade arrival handlers.
- `MAIN.EXE` `0x3941E–0x3967E`: category guard and five-day home redirect;
  `0x394F1` also sends a fleet home with objective 0.
- `MAIN.EXE` `0x1F3E3–0x1F456`: arrival at a port: snap to the port, set flags `0x30` (docked), and set the arrival delay.
- `MAIN.EXE` `0x397FF–0x3981A`: home port must equal the capital, else objective 0.
- `MAIN.EXE` `0x1F71B–0x1F94D`, `0x1F94E–0x1F9CF`, and
  `0x1FA1E–0x1FCEE`: pursuit, target validation, and encounter transitions.
- `MAIN.EXE` `0x39C43–0x39C82` and file offset `0x4782A`: port handler and
  its per-objective table; `0x39C3A–0x39C42`: the `retf` stubs.
- `MAIN.EXE` `0x1F6AD–0x1F6FD` and `0x2032E–0x2037C`: on reaching the target,
  arrival for objectives 0–3 and 9, re-aiming for 5–8 and 10.
- `MAIN.EXE` `0x1F760–0x1F775`: pursuit-refresh branch by objective;
  `0x1F841–0x1F8D6`: guard reaction.
- `MAIN.EXE` `0x1843A–0x18499`: active, undocked fleets near the player.
- `MAIN.EXE` `0x37BDC` and `0x3967F–0x396DA`: script action re-aiming a fleet
  by its objective.
- `MAIN.EXE` `0x1D8E8–0x1D999`: relaunch, home port set to the capital.
- `MAIN.EXE` `0x1CE7A–0x1CEA2`: pirate target from the protagonist's
  Friendship with Piracy; `0x15ED2–0x15F09` and `0x3056B–0x30600`: the
  Friendship writes after a naval victory and on Defect.

## Open questions

None remain.
