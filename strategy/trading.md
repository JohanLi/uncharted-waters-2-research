# Optimal trading start (João)

This page plans João Franco's first 100 days of trading, from the new game in
Lisbon on 17 May 1522 to 25 August. Unlike the pages in
[game-details](../game-details/), its conclusions come from a model: the
mechanics it uses are documented and cited there, but the plans below also
rest on the assumptions listed at the end. Treat the numbers as estimates.

The model is `scripts/trade-planner` (`pnpm trade-planner`). It trades by the
four rules under [The rules of the plan](#the-rules-of-the-plan), which leave
price steering out.

## Summary

1. **Sail east.** The best trade is Athens's specialty, Art, against
   Istanbul's, Carpet. The ports are 1.2–1.3 days apart, both goods are in
   the same category, and each trade restores the other's price. Every plan
   that was free to sail east ended up on this route, whatever else it was
   told to do first.
2. **Permits.** Buy Turkey's Tax Free Permit in Tripoli on the way (late May)
   and Portugal's in Salonika (mid-June), then invest 48,000 in Athens's
   Market to make it Portuguese. Both purchases then lose their 20% markup.
3. **Result.** 14.0–15.8 million gold after 100 days with both permits and
   Athens allied, 10.0–13.3 million with the Turkish permit alone, and
   8.0–11.7 million with no set-up at all.
4. **Fleet.** Four or five ships are enough, and two already earn about 80%
   of the result. Each further ship pays more and is paid less than the one
   before it.
5. **Madeira Gold does not pay under these rules.** Each load bought raises
   Madeira's price, each load sold lowers the buyer's, and neither recovers
   within the 100 days. Gold also costs 725–805 a lot, more than a young
   fleet can afford. Plans kept to the west earned 1.4–2.4 million with or
   without the Madeira investment, and bought almost no Gold.

## Starting position

| Item       | Value                                                                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Date       | 17 May 1522, from the new-game data (`DATA1.015`); the model starts trading at 04:00 on 18 May, after the opening in Lisbon, and ends with 25 August, 100 days later                 |
| Gold       | 8,779, or 8,099 after 10 crew (44 each) and remodeling the _Hermes II_ (240) ([below](#starting-gold))                                                                               |
| Ship       | _Hermes II_, Caravela Latina: capacity 120, minimum crew 10                                                                                                                          |
| João       | Navigation and Battle Level 1, Seamanship 75, Knowledge 73, Charm 89, Negotiation, No Rank                                                                                           |
| Mates      | Rocco (Navigation Level 30, Seamanship 82) and Enrico (Seamanship 48); Domingo (Seamanship 68) joins on voyage day 3 ([João's storyline](../game-details/storylines/joao-franco.md)) |
| Used ships | Lisbon always offers Balsa, Xebec, and Galleon at the start ([Ships](../game-details/ships.md#used-ship-purchase-state))                                                             |

### Starting gold

João starts with no gold. Collecting the 1,000 each offered by the Pub, the
Church (**Accept**), and the Bank, and then selling the Rapier and the Aqua
Tiara at the Item Shop's better counteroffer price, gives 8,779 gold.

## The rules of the plan

1. **Sales first.** In each port call, every sale happens before any
   purchase.
2. **Whole cargoes.** A ship sells all of a good in one transaction, or keeps
   it for a later port.
3. **One purchase per ship.** Each ship loads one good per port call, in one
   transaction, as much as fits and the gold allows.
4. **No reselling in place.** Nothing is sold in the port where it was
   bought.

The plan may choose which ship sells first. Every transaction still moves the
port's rates, and the model accounts for each movement.

### Why price steering is left out

Markets keep no stock, extra transactions in a visit take no game time, and
rates recover by only 1–5 points a month
([Market](../game-details/buildings.md#market-command-dialogue)). A player
can therefore push a rate wherever it pays: sell a cargo in many small sales
until a category reaches 0, or buy in many small purchases until it reaches 100.

Taken to its end this needs no voyage at all. In Lisbon or Seville, Arms cost
68 at rate 0 and sell for 150 at rate 100. Small purchases of another good of
the category raise the rate, small sales lower it again, and each pass buys
low and sells high in the same Market, in no game time.

This is not special to Arms. Rates run from 50% to 150% of the base price
while the markup is 20%, so every specialty and most listed goods cost less
at the bottom than the same port pays for them at the top: Wool in Istanbul
and Alexandria (35 → 90), Art in Athens (176 → 232), Silver in Genoa
(108 → 142), and Gold in Timbuktu (399 → 450) among them. With
steering, gold is limited only by the player's patience, and the question of
the best plan stops meaning anything.

Milder forms are the same trick. Selling one ship's cargo, buying, and then
selling the next ship's cargo at the raised price is steering with two
transactions, which is why all sales come first. A purchase worth slightly
more than a multiple of 65,536 moves no rate at all, because the game drops
the high word of its value; picking such a quantity is left out too, and
ships buy full loads.

## Mechanics that decide the plan

- **Prices.** A purchase costs `floor((rate + 50) × B / 100)` plus a 20%
  markup, where `B` is the listed good's purchase base price or the port's
  specialty base price. A sale pays `floor((rate + 50) × B / 100)` with the
  region's sale base price
  ([Market](../game-details/buildings.md#market-command-dialogue)). Each port
  keeps its own rate for each of ten categories.
- **Haggling.** João has Negotiation. Offering less than the asking price
  makes the seller drop to `floor(price × 19 / 20)`, 5% off, for any good
  costing more than 40; cheaper goods save 1 gold at most. The prices on this
  page include it. Sell Goods does not haggle.
- **Every transaction moves rates.** A sale worth `V` lowers its category by
  `min(10, floor(V / (Economy + 500)))` and all ten categories by
  `min(3, floor((V mod 65536) / 1000))`; a purchase raises them by the same
  amounts, both computed from `V mod 65536`. A full hold is nearly always
  worth enough for the whole 13 points, so the second ship to buy a good pays
  about 13% of the base price more, and the second to sell it gets as much
  less.
- **Specialties.** A port's specialty is on sale only while its category
  rate is below 90. Selling a port its own specialty pays half.
- **Recovery.** Rates move back toward 50 by only 1–5 points per month, so a
  price that trading has moved stays moved.
- **Investment.** Economy rises by `floor(investment / 300)` at each month
  change, up to 50,000 of investment per month and not in a capital. Market
  investment also adds `floor(amount / Economy)` Support for Portugal at
  once.
- **Ship prices.** A used ship's lowest accepted offer is 411/500 of the
  asking price at João's Charm of 89, and a ship is traded in for half of
  that asking price
  ([Shipyard prices](../game-details/ships.md#shipyard-prices-and-negotiation)).
  Every exchange therefore loses about a third of the old hull's price.
  Remodeling to minimum crew and no guns costs a tenth of the base price.
- **Used-ship lists.** A port's list is drawn when the fleet arrives and is
  kept while the port is among the last three called at
  ([Ships](../game-details/ships.md#used-ship-purchase-state)). A fleet that
  shuttles between two ports sees no new ships until it calls at two others.
- **Fleet speed.** The fleet moves at its slowest ship. A ship's speed grows
  with its captain's Navigation Level (10% per level, capped) and Seamanship
  ([Fleet speed](../game-details/at-sea.md#fleet-speed)). A captain gains
  `2 × D²` experience for a voyage of `D` midnights
  ([Navigation experience](../game-details/levels.md#navigation-experience)),
  so only long voyages raise levels.
- **Crew.** Treat raises the Pub's enthusiasm to 100, so a port supplies
  `min(100, floor(Economy / 5))` sailors a day
  ([Pub](../game-details/buildings.md#pub-command-dialogue)).

## The plan

### Opening (18 May to early June)

The opening exists to reach Athens with the Turkish permit. The model's best
runs used one of two routes:

- **By Madeira.** Olive Oil from Lisbon to Madeira (32 → 57, 2.6 days), a
  used Light Galley for Rocco there, Sugar back to Lisbon (12 → 45–48), then
  Rock Salt by Ceuta to Tripoli.
- **By Spain.** Rock Salt from Lisbon to Seville (42 → 64), then short trades
  by Palma and Barcelona to Tripoli.

Either way the fleet is in Tripoli between 25 and 28 May with a little over
10,000 gold, buys Tax Permit (O) at 2:00 AM, and reaches Athens on about
31 May, 1.9 days later. Domingo joins on the way. Afmet Glanie can be hired in
Alexandria's Lodge once João is at Navigation Level 2.

### The Athens ⇄ Istanbul loop

Athens sells Art (specialty, base price 310) and Istanbul sells Carpet
(specialty, base price 210). Both are in the same category. Selling Carpet in
Athens lowers that category there, which makes Art cheaper for the purchase
that follows; buying Art raises it again, so the next Carpet sells high. The
same happens in Istanbul the other way round. The prices settle into a cycle
instead of wearing out.

Prices from one run in mid-August, with both permits and Athens allied, for
four ships in order:

| Port     | Sells                 | Buys                  |
| -------- | --------------------- | --------------------- |
| Athens   | Carpet: 405, 366, 327 | Art: 273, 311, 349    |
| Istanbul | Art: 536, 484, 432    | Carpet: 183, 209, 234 |

In a run without permits Art cost 260, 305, and 353 and Carpet 197, 228, and 259. The fourth ship carries a filler instead (Olive Oil from
Athens, Rock Salt or Cheese from Istanbul), which earns little itself but
moves every category of the port by another 3 points in the fleet's favor.

A round trip takes about 3 days. With a Venetian Galeass, a Carrack, and two
Flemish Galleons it earned about 690,000 gold.

### Set-up in June

- **Tax Permit (P)** from Salonika, 0.9–1.3 days from Athens. The best runs
  bought it between 9 and 22 June.
- **Athens.** Athens starts with no Support for any nation, and a port allies
  with a nation at 75% Support
  ([Sphere of influence](../game-details/sphere-of-influence.md)). Investing
  48,000 in its Market adds `floor(48,000 / 640) = 75` Support at once, so
  Athens becomes Portuguese and Tax Permit (P) covers it. The best runs
  invested between 12 June and 6 July.
- **Hulls.** Trade up whenever Athens or Istanbul lists a larger hull: both
  can list the Venetian Galeass (890 cargo after remodeling), Carrack,
  Xebec, Nao, and Flemish Galleon. Because a two-port shuttle sees no new
  lists, the model's plans call at Candia, Salonika, or Alexandria now and
  then.

### Timeline of one run

The run with the middle result of six (15.0 million):

| Date       | Event                                                              |       Gold |
| ---------- | ------------------------------------------------------------------ | ---------: |
| 18 May     | Lisbon: Olive Oil to Madeira                                       |      8,099 |
| 20 May     | Madeira: Light Galley, Sugar to Lisbon                             |      4,815 |
| 23–24 May  | Lisbon, then Ceuta with Rock Salt                                  |     11,725 |
| 28–29 May  | Tripoli: Tax Permit (O)                                            |     11,466 |
| 31 May     | Athens; small trades by Candia and Alexandria (Afmet Glanie hired) |          — |
| 9 June     | Salonika: Tax Permit (P), two more Light Galleys                   |     20,400 |
| 12 June    | Athens: 48,000 invested                                            |     32,266 |
| 24–25 June | Carrack, two Flemish Galleons, and a Venetian Galeass by trade-in  |    287,799 |
| 1 July     |                                                                    |  1,259,599 |
| 1 August   |                                                                    |  8,623,196 |
| 25 August  |                                                                    | 15,023,505 |

## Results

Gold on hand at the end of 25 August: the middle result and the range over
six random seeds (the seed decides the used-ship lists). The fleet's trade-in
value, 90,000–140,000 at the end, is not counted.

| Plan                                                        | Million gold after 100 days |
| ----------------------------------------------------------- | --------------------------: |
| Both permits, Athens allied                                 |            15.0 (14.0–15.8) |
| Portuguese permit, Athens allied                            |            12.2 (10.4–13.1) |
| Turkish permit                                              |            11.8 (10.0–13.3) |
| No set-up moves                                             |              9.7 (8.0–11.7) |
| Madeira investment in June, free afterwards                 |               6.5 (5.1–7.5) |
| Madeira investment in June and Portuguese permit            |               6.0 (5.1–6.8) |
| Turkish permit and two Shipyard investments in Antwerp      |               5.6 (4.9–6.6) |
| West only, no set-up moves                                  |               1.7 (1.5–2.4) |
| West only, Madeira investment in June                       |               2.0 (1.4–2.3) |
| West only, Madeira investment in June and Portuguese permit |               1.3 (1.1–1.8) |
| West only, Madeira and Antwerp investments                  |               0.9 (0.8–1.4) |

“West only” keeps the fleet out of the eastern Mediterranean and the Black
Sea (east of Ragusa and Tripoli). In two of the six seeds no western plan
made both Antwerp investments.

### Set-up moves

- **Permits.** The Turkish permit adds about 2 million and the Portuguese one
  with Athens about 2.5 million; together they add about 5 million. Each
  costs 10,000, and Athens 48,000.
- **Madeira before 1 June** is out of reach: no run had 48,000 gold in
  Madeira by then. The best had about 35,000 anywhere.
- **Madeira in June** costs more than it returns. The plans that were made to
  invest sailed to Madeira and back to Athens, and lost about a third of the
  result to the detour.
- **Antwerp.** Two Shipyard investments of 50,000 in different months raise
  Antwerp's Industry from 670 to 1,000, which adds the Full-rigged Ship
  (1,155 cargo) to its used-ship list. No run that made both went on to buy
  one: the list offers it about one time in three, it costs about 263,000,
  and Antwerp is 18 days from Athens and 14 back.

### Fleet size

The same search with the fleet limited to a number of ships, middle result of
six seeds in million gold:

| Ships allowed        |    2 |    3 |    4 |    5 |    6 |   10 |
| -------------------- | ---: | ---: | ---: | ---: | ---: | ---: |
| Both permits, Athens | 11.9 | 13.4 | 13.9 | 14.6 | 14.1 | 14.3 |
| Turkish permit       |  9.6 |  9.9 | 10.4 | 10.1 | 10.8 | 10.4 |

With ten allowed, the best plans still ended with four or five ships. The
differences between four and ten are within the search's own spread. Two
ships take the two best prices in each port; the third and fourth trade at
margins a quarter to a half as large.

### Madeira Gold and the west

Madeira's Gold needs Economy 400, which a Market investment of 48,000 before
a month change provides. It then costs 725–805 a lot and sells for
1,020–1,133 in western Europe. Three things hold it back:

- **Prices that stay moved.** Each full load raises Madeira's price by about
  13% of the base and lowers the buying port's as much, and rates recover by
  1–5 points a month. A port pays well for one load; the next sells for about
  130 less a lot. The two ends do not restore each other the way Art and
  Carpet do.
- **Capital.** A Venetian Galeass holds about 850 lots, worth over 600,000
  gold. One western plan reached Madeira on 11 July with 87,000 and bought
  245 lots. Art costs a third as much per lot and turns over every three
  days.
- **Distance.** A loaded Venetian Galeass takes 1.5–3 days between Madeira
  and Lisbon or Seville, and 5–11 between Madeira and Genoa, Bordeaux, or
  London.

Kept to the west, the model made about as much without the investment. Its
best plans carried Rock Salt from Barcelona to Marseille or Palma (52 → 74)
and Grain back (20 → 37), a day or less each way, and the best plan that had
invested in Madeira went back to that trade without buying any Gold.

### Levels and long voyages

João ends the eastern plans at Navigation Level 3, because legs of one or two
midnights give 2–8 experience each. Plans that made a voyage of seven
midnights or more before 16 June did no better: their middle result was lower
in four of the seven scenarios above, the best one among them (12.8 against
15.0 million). On a 1.2-day leg a faster fleet saves hours, and the long
voyage costs days.

## Ships and captains

**Hulls.** The fleets in the best plans were Venetian Galeasses, Carracks,
Xebecs, and Flemish Galleons, bought used in Athens, Istanbul, and the ports
around them. The Venetian Galeass is the best of these: it carries 890 after
remodeling, needs 60 crew, and is oared (it always counts at least wind
speed 3). It appears in the shipyard rows of the Italian ports with Industry
600 or more and the Ottoman ports with Industry 500 or more, and in the two
shared slots of any port with Economy 440 or more. Remodel every ship to
minimum crew and no guns, and put the whole crew on navigation.

**Captains.** Each ship needs a captain. João, Rocco, and Domingo give three
ships, and the best plans hired one or two more:

| Sailor           | Where            | João needs          | Seamanship | Navigation Level |
| ---------------- | ---------------- | ------------------- | ---------: | ---------------: |
| Rocco            | mate             | —                   |         82 |               30 |
| Domingo          | mate             | a 3-midnight voyage |         68 |                1 |
| Afmet Glanie     | Alexandria Lodge | Navigation Level 2  |         79 |                1 |
| Dante Peleira    | Naples Pub       | Navigation Level 2  |         79 |                1 |
| George Eggel     | Hamburg Pub      | Navigation Level 2  |         87 |                1 |
| Alonzo Oreida    | Lisbon Lodge     | Navigation Level 2  |         65 |                1 |
| Luka Ullman      | Barcelona Lodge  | Navigation Level 3  |         87 |                1 |
| Anthony Morgan   | Bristol Pub      | Navigation Level 3  |         87 |                2 |
| Antoine Fitch    | London Pub       | Navigation Level 3  |         76 |                2 |
| Cizzaro Fedeliti | Marseille Pub    | Navigation Level 3  |         62 |                1 |
| Fritz Ramsey     | Pisa Pub         | Navigation Level 4  |         71 |                2 |
| Gus Johnson      | Athens Pub       | Navigation Level 5  |         66 |                2 |
| Al Fasi          | Tripoli Lodge    | Navigation Level 6  |         67 |                2 |

“João needs” is the level at which the hire always succeeds
([hiring](../game-details/buildings.md#pub-command-dialogue)). Pub sailors
start with Loyalty 0 and need Treats before they accept; Lodge sailors do not.
Enrico (Seamanship 48) and the recruitable sailors with Seamanship below 62
are left without ships, because the fleet sails at its slowest captain's
speed. Afmet Glanie was hired in most eastern runs and Dante Peleira in about
a fifth.

## Tax Free Permits

A permit removes the 20% markup in the ports of the nation that issues it, a
saving of a sixth of the price. Every permit is removed at the end of March
and of September, when the wind tables are swapped
([Palace](../game-details/buildings.md#palace-command-dialogue)), so one
bought in May or June lasts until 30 September. A character can carry one
permit per nation.

- **Item Shops.** Salonika's secret item is Tax Permit (P), sold for 10,000
  between 2:00 and 3:00 AM
  ([Item Shop](../game-details/buildings.md#item-shop-command-dialogue),
  [Ports](../game-details/ports.md)); no title is needed. Tripoli sells Tax
  Permit (O), Syracuse (I), Azov (S), Antwerp (H), and Danzig (E) the same
  way.
- **Palaces.** The permit costs `10,000 × (7 − rank)` in the protagonist's
  capital, but an untitled character is not admitted to the ruler's menu
  ([Palace](../game-details/buildings.md#palace-command-dialogue)). João
  would need at least the title of Page. The model leaves titles out: which
  royal mission comes up is random, and a title's 5% discount does not repay
  the days it takes.

Portugal's permit covers Lisbon, Ceuta, Madeira, San Jorge, Luanda, and
Argin, and Athens once it is Portuguese. Turkey's covers Istanbul and the
other Turkish ports.

## The model

- **Prices and rates** follow the Market formulas above from the new-game
  data (`scripts/goods/output/port-markets.json`), including haggling, the
  permits, and the rate changes of every transaction, by the four rules.
- **Sailing times.** Routes are found on the world map
  (`scripts/draw-world-map/output/world-map.bin`) for 2 × 2 fleet blocks,
  with the summer winds and the currents from `raw/WINDCUR.DAT` averaged over
  the four-hour re-roll. A fleet's time over a route comes from the game's
  speed formula for each ship's sail type, load, crew, and captain. A loaded
  Caravela Latina takes 2.5 days from Lisbon to Madeira and 11 to London.
- **The clock** starts at 04:00 on 18 May and adds 1 hour per building
  visit. The fleet waits for the Market and Shipyard (04:00–20:00), the Pub
  (not 04:00–08:00), and the Item Shop's secret hour. Month changes apply
  wages, investments, and a 3-point rate recovery.
- **Experience** follows the Port Call award for every captain; an award
  that gains a level adds 2 Seamanship, the average of its two rolls.
- **Used ships** are drawn with the game's list rules and three-port cache.
- **Provisions.** Food and water for the leg plus a quarter are loaded at
  each port, take cargo space, and count toward the load.
- **Search.** A beam search over the 51 ports of Europe, the Mediterranean,
  the Black Sea, and West Africa. Each port call tries about a dozen next
  destinations, with and without holding cargo for a port beyond the next,
  with and without the Shipyard. States are kept in groups by the set-up
  moves made, cargo capacity, captains, and João's level, so a plan that
  invests in something slow is compared only with plans that did the same.
  Each set-up move is a yes-or-no choice per run, made on a direct leg with
  its gold kept back. The best of two to six fleet limits is reported for
  each seed.

### Assumptions

- The opening in Lisbon takes until 04:00 on 18 May.
- Every used ship and the _Hermes II_ have a Beech hull, as the ship templates
  do.
- Building visits take 1 hour, crew can always be hired with Treat, and
  captains are hired as soon as the hire is certain.
- Domingo joins after any voyage crossing three midnights.
- Sailors stay in their starting ports.
- João's Friendship with Turkey stays high enough to trade in its ports.
- The planner buys or trades for a ship only when the cost (the ship, its
  remodeling and crew, less the trade-in) is at most 70% of the gold on hand,
  so that some is left for cargo.

### Not modelled

- Pirates, storms, battles, repairs, and the Balm.
- Titles, Fame, and royal missions.
- Other nations' fleets investing in the ports used. One that invests in
  Athens can take it back from Portugal.
- Selling part of a cargo, and more than one good in a hold.
- The Bank: 3% a month on savings up to 1,000,000 would add at most 30,000 a
  month.
- Guild jobs and story events.
- Randomness in visit length, wind, and monthly recovery (averages are used).
