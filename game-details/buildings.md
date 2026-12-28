# Buildings

Every regular port stores twelve building-coordinate slots in
`raw/ZA_DAT.DAT`. A missing building is encoded as either `(0, 0)` or
`(255, 255)`. The names and order below come from the twelve-entry building
list in `raw/MENU.DAT`; this is the meaning of the numeric keys emitted in each
port's `buildings` object by `scripts/ports/index.ts`.

The game clock advances in 20-minute ticks. Closing times in this table are
exclusive endpoints: a building that closes at 8:00 PM can still be entered at
7:40 PM, and one that closes at 4:00 AM can still be entered at 3:40 AM.

|  ID | Building              | Opening hours                       |
| --: | --------------------- | ----------------------------------- |
|   0 | Market                | 4:00 AM-8:00 PM                     |
|   1 | Pub                   | 8:00 AM-4:00 AM                     |
|   2 | Shipyard              | 4:00 AM-8:00 PM                     |
|   3 | Harbor                | 24 hours                            |
|   4 | Lodge                 | 24 hours                            |
|   5 | Palace                | 4:00 AM-8:00 PM                     |
|   6 | Guild                 | 4:00 AM-8:00 PM                     |
|   7 | Special NPC residence | 24 hours                            |
|   8 | Bank                  | 4:00 AM-8:00 PM                     |
|   9 | Item Shop             | 2:00 AM-3:00 AM and 8:00 AM-8:00 PM |
|  10 | Church or Mosque      | 4:00 AM-midnight                    |
|  11 | House of Fortune      | 4:00 PM-midnight                    |

IDs 0–4 and 6 occur in all 100 regular ports. Supply ports use their own
shared map and have only a Harbor as an interactive facility.

## Greetings and menus

The following are the ordinary greetings in the English DOS data. A story
event, hostile-port state, prior relationship, or access check can replace
one of them. Menu spelling and capitalization are copied from `raw/MENU.DAT`.

|  ID | Building                         | Ordinary opening dialogue                                                                                                             | Main menu                                                                    |
| --: | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
|   0 | Market                           | "How may I help you?"                                                                                                                 | Buy Goods; Sell Goods; Invest; Market Rate                                   |
|   1 | Pub                              | "Hey sailor, you'll like our [specialty]!"                                                                                            | Recruit Crew; Dismiss Crew; Treat; Meet; Waitress; Gamble                    |
|   2 | Shipyard                         | "What brings you to this shipyard?"                                                                                                   | New Ship; Used Ship; Repair; Sell; Remodel; Invest                           |
|   3 | Harbor                           | "Ahoy there, matey, will ye be shoving off?"                                                                                          | Sail; Supply; Moor (enabled at national capitals)                            |
|   4 | Lodge                            | "Welcome. You must be tired. Please make yourself at home."                                                                           | Check In; Gossip; Port Info                                                  |
|   5 | Palace                           | Access-dependent; a commoner is told, "Commoners are not permitted to enter the palace. Remove yourself from the premises."           | Meet Ruler; Defect; Gold; Ship (a stored fifth, Secret Call, is never shown) |
|   6 | Guild                            | "What do you want?"                                                                                                                   | Job Assignment; Country Info                                                 |
|   7 | Collector                        | "May I help you?"                                                                                                                     | Contract; Discovery; Rumor                                                   |
|   7 | Cartographer                     | "May I help you?"                                                                                                                     | Contract; Learn Skills; Report; Locate                                       |
|   7 | Skill teacher or story residence | Person- and event-dependent                                                                                                           | Usually a dialogue or Yes/No prompt rather than a standing menu              |
|   8 | Bank                             | "Welcome to the central office of the Marco Polo Bank." in Venice; "Welcome to our regional branch of the Marco Polo Bank." elsewhere | Deposit; Withdraw; Borrow; Repay                                             |
|   9 | Item Shop                        | "May I help you?"                                                                                                                     | Buy; Sell                                                                    |
|  10 | Church                           | "Welcome to our church."                                                                                                              | Pray; Donate                                                                 |
|  10 | Mosque                           | "Welcome to our mosque."                                                                                                              | Pray; Donate                                                                 |
|  11 | House of Fortune                 | "Welcome to the House of Fortune. What do you want to know?"                                                                          | Life; Career; Love; Mates                                                    |

### Executable entry-message mapping

Market, Pub, Shipyard, Harbor, Lodge, Guild, Bank, Item Shop, Church, and House
of Fortune all enter with the vendor image and message in the upper panel while
the main menu is already selectable. Their handlers call the message helper
and then proceed directly to the menu loop; they do not call the acknowledge
helper between those operations.

The Palace is different. Its greeting is displayed alone and passed through
the acknowledge helper at `MAIN.EXE 0x30AB0`; only afterward does the handler
construct and show the Palace menu. The greeting remains visible behind the
menu.

The entry messages map to `MESSAGE.DAT` raw indices as follows:

| Building or branch            | Message raw index | Message-call offset | Selection and substitutions                                                                                                                                                                                                                                     |
| ----------------------------- | ----------------: | ------------------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Market                        |            0 or 1 |           `0x2B023` | Below 1,000 Trade Fame it uses “How may I help you?”; otherwise “Hello, %s %s!” with the protagonist's first and last names.                                                                                                                                    |
| Pub, Carlotta                 |                17 |           `0x2D472` | “Hello %s, would you like some %s?” with the protagonist's first name and the Pub specialty. Carlotta speaks it when protagonist byte `+0x29` bit `0x10` is clear and a waitress record at this port has flags `0x08` and `0x40` (only Carlotta, Lisbon).       |
| Pub                           |                18 |           `0x2D499` | `%s` is the port's Pub specialty. With protagonist byte `+0x29` bit `0x10` set, the attendant would add raw 308 “Welcome!” or, after a finished investigation, raw 307, but no sailor ever has that bit ([Sailor flags](fleets.md#sailor-flags-0x10-and-0x40)). |
| Shipyard                      |                77 |           `0x329EE` | Fixed.                                                                                                                                                                                                                                                          |
| Harbor                        |                56 |           `0x2DD5E` | Fixed; other Harbor modes contain equivalent call sites.                                                                                                                                                                                                        |
| Lodge                         |                66 |           `0x2EB5D` | Fixed.                                                                                                                                                                                                                                                          |
| Palace, titled admission      |               444 |           `0x30A9C` | `%s %s` is the protagonist's title and last name.                                                                                                                                                                                                               |
| Palace, untitled admission    |               576 |           `0x30AAA` | Fixed Palace Guard line, for any admitted protagonist without a title, an untitled pirate included; the greeting goes by rank alone (`0x30A6E–0x30AB0`).                                                                                                        |
| Palace, rejected commoner     |                84 |           `0x30A60` | Acknowledged, then returns outside without a menu.                                                                                                                                                                                                              |
| Palace, hostile reception     |               443 |           `0x30A08` | Uses the protagonist's names and diverts into the hostile Palace path.                                                                                                                                                                                          |
| Guild                         |                85 |           `0x332FC` | Fixed.                                                                                                                                                                                                                                                          |
| Bank, Venice                  |                97 |           `0x2F166` | Selected when current port ID is 13, Venice (`0x2F15B`).                                                                                                                                                                                                        |
| Bank, regional branch         |                98 |           `0x2F17D` | Selected at every other Bank.                                                                                                                                                                                                                                   |
| Item Shop, daytime            |               235 |           `0x2FCC6` | Used during the 8:00 AM–8:00 PM opening.                                                                                                                                                                                                                        |
| Item Shop, secret hour        |               764 |           `0x2FCB9` | Tested for 4:00–6:00 AM, when the shop is closed, so never shown: “For a limited time only...”                                                                                                                                                                  |
| Church                        |                91 |           `0x32C67` | Computed as `91 + 712 × mosque`; Church uses zero.                                                                                                                                                                                                              |
| Mosque                        |               803 |           `0x32C67` | The same computation uses one for a Mosque.                                                                                                                                                                                                                     |
| House of Fortune              |               298 |           `0x33534` | Fixed.                                                                                                                                                                                                                                                          |
| Collector, no contract        |               477 |           `0x339F2` | “May I help you?”                                                                                                                                                                                                                                               |
| Collector, active contract    |               478 |           `0x339E4` | “Oh, %s %s. I was waiting for you!” with “Ms.” for Catalina (protagonist 1), otherwise “Sir”, and the last name.                                                                                                                                                |
| Cartographer, no contract     |               493 |           `0x33F7A` | “May I help you?”                                                                                                                                                                                                                                               |
| Cartographer, active contract |               494 |           `0x33F7A` | “Oh, %s %s. I was waiting for you.” with the same honorific and last name.                                                                                                                                                                                      |

Religious rejection uses the same upper-panel helper but does not enter the
menu. A Muslim entering a Church receives raw index 90, while a
Christian entering a Mosque receives raw index 802. The executable
computes the normal Church/Mosque greeting dynamically, which is why neither
greeting appears as a literal direct-reference row in the generated call-site
inventory.

### House of Fortune command dialogue

The House of Fortune handler begins at `MAIN.EXE 0x3351B`. **Life**,
**Career**, **Love**, and **Mates** all use the same payment sequence. The
fortune teller asks for 50 gold pieces with raw index 299. Refusing
returns to the main menu. If the player cannot pay, raw index 300 says, “You
don't seem to have enough,” and the visit ends. Otherwise the game deducts 50
gold, displays raw index 301, “Very well. Take a seat,” and performs the
selected reading before returning to the main menu. The payment comes
straight after the menu, before any command's own dialogue (`0x3357B–0x335C7`).
The menu grays out **Mates** when there is no mate (`FC4:0x2FC1` returns 0,
mask bit 8) and **Love** when the second protagonist (`DS:0x1439` = 1) is
playing (mask bit 4, `0x33549–0x33561`).

**Life** reads the protagonist's Luck and selects `raw index = 302 +
floor(Luck / 25)`:

|  Luck | Reading                                                                                      |
| ----: | -------------------------------------------------------------------------------------------- |
|  0–24 | “Ohh, I see an ominous shadow across your face. You may be doomed to have a difficult life.” |
| 25–49 | “Your future doesn't look very bright. Be careful, and watch out for accidents.”             |
| 50–74 | “You have an average fortune. But remember, you are the one who carves out your destiny.”    |
| 75–99 | “You have a good fortune. Have more self-confidence.”                                        |
|   100 | “What a strong fortune! You have nothing to fear in this life.”                              |

**Career** reports how much Navigation and Battle experience the current
protagonist still needs for the next level. The exact formula is documented in
[levels.md](levels.md). It then takes the greatest of the protagonist's three
Fame values and compares it with the next title's requirement. If more Fame is
needed, raw index 547 reports the difference. If the requirement is already
met, raw index 754 says that a noble person is searching for the protagonist.
The title portion is omitted for a Pirate. This reading uses the executable's
ten-value title table, whose Marquis-to-Duke entry is 40,000; it does not use
the royal-mission eligibility formula's 40,500 boundary. For a Duke it reads the
word past the table, 63,332 (`0x333FB`).

**Love** reads the local waitress's favor, when an eligible one exists. Its
exact eligibility test and favor ranges are documented in
[waitresses.md](waitresses.md#house-of-fortune-love-reading).

**Mates** (`0x334A8`), already paid for, first asks “Whose fortune shall I
tell?” (raw 792) and waits, then lets the player select an employed mate in
list type 9 (`FC4:0x5904` with `0x89`: column 45, y 176, 31 columns, titled
`MENU.DAT` 47 “Mate”). Canceling the list ends the command with the fee
spent. It gives two readings. The first uses the mate's Luck:

|  Luck | Reading                                                                |
| ----: | ---------------------------------------------------------------------- |
|  0–24 | “It seems that your mate is destined to have a series of misfortunes.” |
| 25–49 | “Your mate doesn't have very good luck.”                               |
| 50–74 | “Let's just say that your mate's luck is pretty mediocre.”             |
| 75–99 | “Your mate is one lucky sea dog!”                                      |
|   100 | “What good fortune... His luck will help you as well.”                 |

The second uses the mate's Loyalty:

| Loyalty | Reading                                          |
| ------: | ------------------------------------------------ |
|    0–24 | “He'll leave you soon if you're not careful.”    |
|   25–49 | “He doesn't have very good feelings toward you.” |
|   50–74 | “He is beginning to trust you.”                  |
|   75–99 | “He is beginning to feel loyal to you.”          |
|     100 | “He's very loyal to you.”                        |

Both tables use unsigned division by 25, with a distinct fifth entry for the
maximum value 100. Loyalty itself and the consequences of low Loyalty are
documented in [sailors.md](sailors.md#mate-loyalty). The four reading routines
occupy `MAIN.EXE 0x33354–0x3351A`.

### Lodge command dialogue

The Lodge handler begins at `MAIN.EXE 0x2EB43`. It shows the greeting (raw 66) unless a story route took over the building (`DS:0xF6A` or `DS:0xEE0`
nonzero), picks the face of the townsperson who may answer **Gossip**
(`DS:0xC206 = random(0x3FFF) | 0xC000`, `0x2EB63–0x2EB6E`), and then loops on
`MENU.DAT` entry 4, **Check In**, **Gossip**, and **Port Info**, at column 60,
y 104 (`FC4:0xB4A4`, `0x2EBA7–0x2EBB3`). The dispatch table is at
`DS:0xB65A`; **Check In** leaves the loop, the other two return to the menu
(`0x2EBDB–0x2EBEA`).

**Port Info is disabled at every nation's capital.** Before each showing of the
menu (`0x2EB80–0x2EBA5`), the handler compares the current port (`DS:0xE32`)
with the capital byte `+0x0A` of the six nation records Portugal to Holland
([accessor `0:0x5938`](friendship.md#nation-to-nation-relations)) and, on a match,
writes 4 to the menu's disabled-item mask `DS:0xA554` (bit 2, the third item).
Lisbon, Seville, Istanbul, London, Genoa, and Amsterdam therefore show it in
the disabled stencil. The Pirates' record (index 6, Algiers) is not tested, so
Algiers keeps the command. **Check In** and **Gossip** are never masked.

**Check In** (`0x2EA8B`) is free and has no confirmation prompt. It sets bit
`0x80` of `DS:0xE34` and calls `0:0x98B1`, which fades the 48 palette entries
to black a level per step (`0xEEB1` → `0xEE8D` → `0xEDD7`) while the vendor
window is still on screen. The town loop fades back toward its palette every
time it starts (`lcall 0:0x98A7` at `0x2049B`), so the town returns from black
at 8:00 AM the next day. Internally, the command marks an overnight rest,
moves the clock to the end of the current day, and schedules another 24
20-minute ticks, or eight hours.

**Gossip** (`0x2EA46`) is the Lodge's sailor-interaction command. It collects
the Lodge's sailors (`0x2E846` → `FC4:0x314C`), and while there are any, shows
them in list type 6 (`FC4:0x5904` with `0x86`): the list window at column 58,
y 32, 18 text columns and 10 rows (`DS:0x122C`), titled “Mate” (`MENU.DAT`
47, item 6). Bit `0x80` of the argument closes the list as soon as a row is
chosen (`0x1AC0B–0x1AC1B`); the same type and flag serve the Pub's **Meet**
(`0x2C6C1`). The chosen sailor's window opens (`0:0x7C27`), the exchange below
runs once (`0x2E8AB`), the window closes (`0:0x7690`), and the list is
collected and shown again until it is canceled (`0x2EA4D–0x2EA83`).

When the Lodge has nobody, the collector returns either 0 or, when the Pub
has sailors, the Pub's count with the list's first entry set to `0xFF`
(`0x183D5–0x183E1`). With 0, the First-Mate-first spokesman (`0:0x8F64`) says
raw 67, “I don't see anyone who would be much help”; otherwise a townsperson
says raw 68, “I heard that a good navigator was at the pub,” in the lower
window (`0:0x7B56`: column 20, y 192), with the face built from the port's
cached allegiance (display-record byte `+0x13`, low three bits) and the
selector picked on entry (`0x2E852–0x2E895`).

Both lists come from the collector at `0FC4:3061` (`MAIN.EXE 0x182A1`). It
scans the 120 sailor records and keeps those with status bit `0x20`
(sailor byte `+0x29`) that are one of the protagonist's employed mates,
unemployed sailors whose saved port (`+0x25`) is the current port, or
captains of a fleet docked at that port (fleet ID below 70, fleet byte
`+0x29` bit `0x10`, fleet position equal to the port's), such as a computer
fleet waiting out its
[arrival delay](npc/fleet-objectives.md#arrival-action-delay). The sailor at
`DS:0x1439` (the protagonist) is excluded. Personality bit `0x10` (sailor byte
`+0x27`) then divides the result between the two buildings, so each sailor
always appears in the same one:

- set: the Pub's **Meet** list (`0FC4:30EC`, test at `0x18353`, called from
  `0x2C674`);
- clear: the Lodge's **Gossip** list (`0FC4:314C`, test at `0x183B3`, called
  from `0x2E847`).

For example, sailor 96, Alonzo Oreida, starts in Lisbon with personality
`0xE1`, so he is found only at the Lodge. Because the Lodge makes no Loyalty
check (below), his starting Loyalty of 0 does not prevent hiring him.

The exchange (`0x2E8AB`) tests the sailor's fleet byte `+0x24`:

- the protagonist's fleet: one of raws 69–71, about returning to dry land,
  going to bed, or leaving port, then back to the list (`0x2E8F1–0x2E91B`);
- a fleet from 60 to 69, a pirate captain: one of the threats raw 859–860,
  then back to the list with no menu (`0x2E91E–0x2E945`);
- anyone else: raw 72, “What do you want with me?”, waits for a key; then
  `0:0x7C8F` clears only the window's text, and the introduction is shown
  without waiting (raw 75 for a vagabond, fleet `0xFF`; raw 73 for a
  Commodore, duty 1; raw 74 for another officer) while the menu
  `Meet / Hire` opens at the Lodge menu's place, column 60, y 104
  (`0x2E948–0x2EA16`).

`MENU.DAT` entry 3 reads `Meet / Hire / Duel`, but the menu is shown with an
item count of 2 (`0x2EA0E–0x2EA16`), and its dispatch table at `DS:0xB62C`
holds only two routines, so **Duel** never appears. **Meet** runs the Pub
patron's **Gossip** (`0x2D52D` → `0x2C283`) and **Hire** the shared hiring
core with the Lodge's flag (`0x2D53D` → `0x2C4EE`). Either command, or
canceling the menu, ends the exchange and returns to the list
(`0x2EA1F–0x2EA3D`). In the hiring core the protagonist asks raw 48 in his
own window at the top (`0:0x7BF9`: column 13, y 16, his face at column 15,
y 32), drawn over the vendor's while the sailor's window stays below, and it
closes before the sailor answers (`0x2C541–0x2C558`). Canceling the list
returns to the Lodge menu.

**Port Info** (`0x2EA96`) draws the card used by the ship card, `GRAPH.DAT`
record 22 at (104, 136) (`FC4:0xB592` = `0x207D2`), and on it “Support” in
color 1 at column 35, y 152 (`DS:0xB634`). For each nation from Portugal to
Holland it prints the name and the Support byte from the port's metadata
record, as `%-14s %3d%%` in color 0 at column 21, y `(11 + nation) × 16`
(`DS:0xB642`, `0x2EAD1–0x2EB06`). It writes “Ally” in color 2 at column 46
of the row whose nation index equals the low three bits of the port's
display-record byte `+0x13` (`DS:0xB64E`, `0x2EB09–0x2EB2A`), and waits for a
key (`FC4:0x4638`), the cached allegiance described in
[Cached allegiance](sphere-of-influence.md#cached-allegiance), not a live
75% Support test. Until the first midnight of a new game, Port Info therefore
marks Portugal as Algiers' and Tunis' ally at 0% Support and marks no ally in
Bordeaux, Nantes, Oslo, and Stockholm. These are the same Support fields used
to determine [sphere of influence](sphere-of-influence.md); it is a generated
status display rather than a fixed `MESSAGE.DAT` transcript.

The command routines occupy `MAIN.EXE 0x2E846–0x2EB42`.

### Mate departure on Harbor entry

The conversation in which an unhappy mate asks to remain in town belongs to
ordinary **Harbor entry**, not to the Lodge. It is checked before the Harbor's
normal greeting and menu, on every entry to a regular port's Harbor, for each
mate returned by the list at `0x18229`, which holds mates with a duty above 2
and so no ship's captains (`0x2E643–0x2E763`). A mate asks when all of these
hold:

- Loyalty is below 30 (`0x2E66E`);
- `random(4 − P) = 0`, with `P` the mate's low two personality bits, giving
  probabilities of 1/4, 1/3, 1/2, or 1 (`0x2E677–0x2E689`); and
- the stored wage is below 19, a monthly wage below 190 gold (`0x2E6A9`).

The tests before it at `0x2E58F–0x2E5DD` (the hour, `random(3)`, the port's
controlling nation blockading the protagonist's) don't gate this check. Every
one of them jumps to `0x2E643` on failure, and they only guard the block at
`0x2E5DF–0x2E641`, which rewrites the town's actor slots at `DS:0x0E4C` from the
building positions, the way port entry does (`0xDFEA–0xE06D`). The hostile-port
guards themselves are placed at `0xE070–0xE0FC`, only from 4:00 AM to 8:00 PM
(`0xB49A`).

The mate says, “Commodore, I'm not very happy working for you. I think I'll
stay in this town.” Declining to intervene, or refusing the requested raise,
removes that mate from the fleet and leaves them in the current port. If the
player agrees to intervene and accepts the raise, the monthly wage rises by
10 gold and Loyalty is set to exactly 30.

The regular Harbor handler begins at `MAIN.EXE 0x2E55F`; its entry
preprocessing occupies `0x2E55F–0x2E766`, before the menu loop at
`0x2E767–0x2E844`. The blockade bit is documented with the nation-to-nation
status matrix in [friendship.md](friendship.md#nation-to-nation-relations).

### Harbor command dialogue

At a regular port, the Harbor constructs **Sail**, **Supply**, and **Moor** in
that order. The three command handlers begin at `MAIN.EXE 0x2D7FD`, `0x2DC3F`,
and `0x2E2E6`. **Moor is enabled only at one of the six national capitals**;
at every other regular port its label remains in the menu but is grayed out.
The entry preprocessing at `0x2E7E2–0x2E7EF` calls the shared capital helper
(`0x0FC4:B44C`, file offset `0x2068C–0x206BF`), which compares the current port
with all six nation-record capital IDs, and sets the third-entry disabled bit
when there is no match. This is an any-capital check, not a check for the
protagonist's own nation. Canceling Supply or Moor returns to the Harbor menu
and restores its ordinary greeting. Sail returns there only when departure is
declined or refused; a confirmed departure changes the player to the at-sea
state.

#### Sail

Sail first rebuilds the active-fleet list and displays every ship's crew
assignments and provisions. For each ship, the number of sailors assigned to
navigation is:

```text
navigation crew = floor(current crew × navigation allocation / 100)
```

If this is zero on any ship, raw index 57 refuses departure:
“Some ships have no crew assigned for navigation. We won't get anywhere.”
Otherwise the projected endurance is calculated across the fleet:

```text
voyage days = floor(min(total stored water, total stored food) / total crew)
```

Water and food are stored in tenths of a barrel, so this division directly
produces days at the game's crew-consumption rate. The result selects one of
four messages:

| Condition                 | Raw index | Result                                                                 |
| ------------------------- | --------: | ---------------------------------------------------------------------- |
| Projected days are zero   |        59 | Refuses departure with the “no provisions” response.                   |
| Projected days are 1–9    |        60 | Warns that the fleet cannot sail for long and asks for confirmation.   |
| Projected days are 10–180 |        61 | Displays the exact number of days and asks for confirmation.           |
| Projected days exceed 180 |        58 | Says the fleet can sail for more than six months and asks to cast off. |

Accepting a permitted departure resets the current-voyage midnight counter
to zero, changes the protagonist's fleet state to at sea, stops the fleet
(heading 8) without moving it, uses one day's food and water, and returns
success to the town loop (see
[Leaving port](at-sea.md#leaving-port-and-port-call)). As described under
[Visit duration](#visit-duration), Sail itself adds no clock tick; the pending
40-, 60-, or 80-minute Harbor-visit duration is still applied afterward.

#### Supply

Supply (`0x2DC3F`) opens nothing without a ship. Otherwise it draws a
window at column 13, y 32, 46 columns wide and `(ships + 2) × 24` tall, style
0 with no shadow (`0:0x707B`, `0x2DC5E–0x2DC73`). The toggle `"Load  "`
(`DS:0xB5D0`) is printed in color 4 at column 16, y 48, and raw index 1394,
`Water Food Lumber Shot`, at column 32, y 48. Each ship's row (`0x2DB08`) is
raw index 1393, `"%-16s %4d %4d %4d %4d"` with the name, water / 10, food / 10,
lumber and shot, at column 16, y `72 + 24i`, redrawn black on cream after
every operation. Every ship row has four hit cells, x `264 + 40j` to
`296 + 40j`, y `72 + 24i` to `88 + 24i`, one per resource, and four more
cells, all x 128–192, y 48–64, cover the toggle (`0x2DBD5–0x2DC07`). The grid
picker (`FC4:0x43B1`, four columns, cancelable) starts on the first cell
each time. A ship cell `n` loads or unloads resource `n & 3` of ship `n / 4`
directly (`0x2D81D` to load, `0x2DA06` to unload, then `0:0x8745`), with no
resource menu. Any of the last four cells (`n ≥ count − 4`, `0x2DCBF–0x2DCC7`)
flips the toggle, reprinted in color 4 at column 16, y 48 as `"Load  "` or
`"Unload"` (`DS:0xB5D7`). Canceling calls `0:0x8D4E(3)`, shows raw index 56
from the vendor and returns to the Harbor menu (`0x2DD52–0x2DD5E`).

For one ship, occupied cargo space is:

```text
water / 10 + food / 10 + lumber + shot + all five carried-goods quantities
```

The maximum load offered is the lesser of the ship's remaining cargo capacity
and, for a priced resource, the quantity affordable with the protagonist's
on-hand gold. Water is free. At a regular port, the other per-unit prices are
integer formulas using two bytes in the port's saved 37-byte metadata record:

```text
food price   = floor( 20 × (port byte +0x12 + 50) / 100)
lumber price = floor( 90 × (port byte +0x19 + 50) / 100)
shot price   = floor(120 × (port byte +0x12 + 50) / 100)
```

Loading (`0x2D81D`) opens its own window: the area at column 17, y 292,
39 columns by 100 is saved (`0:0x4E98`), and `0x2D550` draws a style-0 frame
without a shadow there, 92 tall (`0:0x707B`), with the text margins at
columns 18–54 and the cursor at column 18, y 300 (`0x2D878–0x2D898`). The
corresponding prompts, raw indices 62–65, are printed in it. For a priced
resource, if not even one unit is affordable, raw index 28, “Commodore, we
have no gold!”, is printed there instead, followed by the caret wait
(`0x2D914`, `0x2D9F6`). Otherwise the number pad opens with the prompt still
up. `0:0x7690` then restores the area (`0x2D9FB`). A positive purchase
immediately adds the selected resource and deducts its price; water and food
quantities are multiplied by ten when stored. Dumping (`0x2DA06`) uses its
own window in the same way, at column 21, y 328, 30 columns by 56 (64 saved),
with margins at columns 22–49 (`0x2DA33–0x2DA53`). It prints `MESSAGE2.DAT`
raw index 392 (combined index 1,392), with `"planks"` for lumber and
`"barrels"` otherwise (`DS:0xB5BA`, `0xB5C1`), and asks for a quantity from
zero through the amount aboard. The amount is removed without payment. Neither
window touches the vendor's text.

Supply ports have no 37-byte regular-port metadata record. Town setup refreshes
the executable's metadata pointer only when the current port ID is below 100,
so priced supplies at a supply port use the pointer retained from the last
regular port processed by that running game. This history is not stored in the
save. Water loading and every Dump operation remain independent of that
pointer.

The pointer (`DS:0xC776`, written only at `0xDCA2`) lies in the data the
program clears at launch. Until the town of a regular port has been set up in
the current run, which includes loading a save made inside a supply port or
at sea and sailing straight to one, it is 0. The price code then reads offsets
`+0x10` and `+0x17` of the data segment itself, the letters “i” (105) and “r”
(114) of the C library's “MS Run-Time Library” copyright string. Every supply
port then charges Food 31, Lumber 147, and Shot 186.

#### Moor and docked ships

The Moor submenu is reachable through the ordinary Harbor menu only at a
national capital. The location restriction is separate from the docked-ship
capacity and active-crew checks below; those checks run after the player has
entered Moor.

Moor opens **Store**, **Commission**, and **Exchange**. It first reports the
number of ships currently kept at this port and the capacity available there.
The displayed maximum is:

```text
min(5, ships already docked here + unused reserve ship records)
```

The game allows up to 30 reserve ships in total, separate from the ships
sailing in the active fleet. These non-fleet records are shared across ports,
so a port normally holds up to five ships, but its displayed capacity can be
lower when ships stored elsewhere consume those records. Only ships whose
stored location matches the current port appear in this Moor screen.

On entry, Moor counts the fleet's active ships (`FC4:0x2E8A`, kept at
`DS:0xB5F8`). With none, as before João's first ship, Store and Exchange
return at once without a message (`0x2DF11`, `0x2E192`), and the Moor
screen is drawn again.

**Store** (`0x2DF09`) excludes the protagonist's flagship. If no secondary
ship can be selected, raw index 279 says that only the flagship remains. A
full local dock uses raw index 288. Otherwise the player selects a ship and,
if it has crew, confirms that all of them will be dismissed. The ship is moved
to a reserve record at the current port, its captain becomes an unassigned
mate, and raw index 282 confirms that the dock will watch it. Provisions and
cargo remain attached to the stored ship; its crew does not, and the crew
health byte (supply `+0x1C`) of both records in the move is set to 0
(`0x2E005–0x2E00A`).

**Commission** (`0x2E048`) refuses with raw index 283 when no ship is stored at
this port. It also refuses with raw index 285 when every employed sailor who
can command a ship is already doing so, up to the ten-ship active-fleet limit.
After the player selects and confirms a stored ship, the game moves it into
the first free active-fleet slot and assigns the first available mate in
roster order as captain. The ship returns with its stored provisions and
cargo but no crew, and again both records' crew health (supply `+0x1C`) is
set to 0 (`0x2E140–0x2E145`). Raw index 286 confirms completion.

The search for the free slot skips only ships that are sailing
(`0x2E10D–0x2E117`), so it also takes the slot of a gift ship not collected yet.
The gift moves to the reserve, marked as waiting at this port (`0x2E16D`). New
Ship at its own port then finds no ship and hands over slot 0 instead
(`0x3167A`).

**Exchange** (`0x2E18A`) replaces a selected active ship with a selected
ship stored at this port. With no active ship it ends silently (`0x2E192`),
and with no ship stored here it refuses with raw index 283 (`0x2E19C`). The
outgoing ship is picked after raw 280 from every active ship, the flagship
included (`0x2E1AE` → `FC4:0x2E8A`, `0x180CA`); only Store leaves the
flagship out and says raw 279. The active captain and crew transfer to the
commissioned ship, the protagonist too when the flagship is exchanged
(`0x2E2C3`). If that crew exceeds the commissioned ship's configured
maximum, raw index 281 asks permission to dismiss the excess; otherwise the
generic ship confirmation at raw index 201 is used, and a NO goes back to
raw 280 and the outgoing pick (`0x2E27C`). The crew's health (supply
`+0x1C`) goes with the crew, and the stored ship's is set to 0
(`0x2E2A0–0x2E2A6`). The outgoing hull becomes the locally stored ship, and
each physical ship retains its own provisions and cargo. Raw index 287
confirms the exchange.

All three commands return to the Moor submenu. Leaving that submenu returns to
the Harbor menu. Its list construction and dispatch loop occupy
`MAIN.EXE 0x2DE10–0x2E3C2`.

#### Supply-port Harbor

Supply ports use the separate handler at `MAIN.EXE 0x2E4E8`. Their three
commands are **Sail**, **Supply**, and **Rename Port**: they reuse the ordinary
Sail and Supply handlers but do not offer Moor.

Rename Port begins at `0x2E411` with raw 926, “Ye want to rename this port?
Give it a nice name, please.” (`0x2E42D`), and accepts at most eight
characters. Canceling restores the previous name. A proposed name is compared
with all other 129 port names; raw index 927 rejects a duplicate, restores
the previous name and ends the command without asking again
(`0x2E4A7–0x2E4C5`), while raw index 928 confirms a unique name and includes
it in the response. Selecting the existing
name is allowed because the current port is excluded from the duplicate scan.
The routine returns no set value, but the menu reads one as “has sailed”
(`0x2E54E`), so it can close after a rename or a cancel.

### Item Shop command dialogue

The Item Shop handler begins at `MAIN.EXE 0x2FC9A`. **Buy** dispatches to
`0x2F9CC`, and **Sell** dispatches to `0x2FB03`. Both commands contain an
internal item-selection loop. Canceling that loop returns to the Item Shop's
two-command menu; leaving the main menu returns outside without an additional
farewell.

The Buy list is built at `MAIN.EXE 0x1854B` (`0xFC4:0x330B`). During the
daytime opening it comes from the three regular item IDs at saved
port-metadata offsets `+0x1F..+0x21`. During the 2:00–3:00 AM opening (time
ticks 6–8, `0x1855E–0x18571`) the loop reads four slots instead of three, so
the list holds the three regular items followed by the secret item at
`+0x22`. A slot holding `0xFF` is skipped. Item IDs are zero-based.

**Buy** uses these `MESSAGE.DAT` raw indices:

| Condition or stage               | Raw index | Result                                                                                                                                     |
| -------------------------------- | --------: | ------------------------------------------------------------------------------------------------------------------------------------------ |
| No gold                          |       236 | “It seems you have no gold.” The command ends.                                                                                             |
| All 20 inventory slots occupied  |       237 | The command ends.                                                                                                                          |
| Item selection before a purchase |       238 | “I'm sure you'll find something you like.” Shown again after a refusal or a refused purchase.                                              |
| Item selection after a purchase  |       242 | “Are you interested in anything else?” The flag at `[bp − 0xC]` is cleared only by a completed purchase (`0x2F9D4`, `0x2FAE3`).            |
| Duplicate restricted item        |       332 | “You already have one.” The executable applies this only to item types whose low type nibble is below 7.                                   |
| Selected item                    |       240 | Supplies the item name and its price in gold, then asks for confirmation.                                                                  |
| Insufficient gold                |       239 | The purchase is not performed.                                                                                                             |
| Confirmed purchase               |         — | Deducts the price, puts the item in the first empty inventory slot, then repeats with the “interested in anything else?” selection prompt. |

**Sell** uses this sequence:

| Condition or stage            | Raw index | Result                                                                                                                                                                          |
| ----------------------------- | --------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No carried items              |       243 | “You don't have any items.” The command ends.                                                                                                                                   |
| Item selection before a sale  |       244 | “What would you like to sell?” Shown again after a refusal, an equipped item or an unaccepted item.                                                                             |
| Item selection after a sale   |       248 | “What else can you sell me?” The flag at `[bp − 8]` is cleared only by a completed sale (`0x2FB23`, `0x2FC72`).                                                                 |
| Item is currently equipped    |       333 | It cannot be sold.                                                                                                                                                              |
| Item is not accepted by shops |       929 | “Sorry, but I can't buy this item.” Its stored byte `+0x14` is zero, or its initial offer (below) is zero.                                                                      |
| Initial offer                 |       245 | Supplies the item name and the base sale price. Accepting sells immediately.                                                                                                    |
| Successful counteroffer       |       246 | Rejecting the initial offer performs a Luck-based roll. Success produces a higher offer; failure returns to the item list. Rejecting the higher offer also returns to the list. |

Both commands check their exits at the start of every round, not only once:
Buy tests for no gold (236) and a full inventory (237) through `0x2F99E`
before each selection (`0x2FAF3`), so a purchase that spends the last gold or
fills the last slot ends the command there; Sell counts the carried items
(`FC4:0x335C`) before each selection.

#### Item Shop presentation

Every round of Buy and Sell starts by drawing the empty scroll, `GRAPH.DAT`
record 22 at (104, 136), 368 × 152 (`FC4:0xB592`, called at `0x2FAED` and
`0x2FB10`), so the previous item's information is wiped each time the list
returns; the handler restores the screen after the command (`FC4:0xB5B6`,
`0x2FD0F`). The item list is `FC4:0x5904` list type 13 (argument `0x8D`:
flag `0x80` restores the screen after it, `0x40` returns the item ID through
the table at `DS:0x073A`), titled with `MENU.DAT` 47 item 13, “Item”: the
window at column 53, y 112, 19 columns by 10 rows (the list window is
described under [List windows](ports.md#list-windows)). Each row is a
red `*` (`DS:0xA5D2`) for an item whose equipped flag is set, otherwise a
space (`DS:0xA5DA`), then the item's name (`0x19D37`). The Info menu's Item
command uses the same list (`0x2F987`).

The item's information (`0x2F1E4`) is written straight onto the scroll, with
no window of its own: Buy draws it after the duplicate check and before
message 240 (`0x2FA71`); Sell draws it as soon as the item is chosen, before
the equipped (333) and accepted (929) checks (`0x2FB57`). The Info menu draws
it in a window at column 12, y 128, 48 columns by 176 pixels
(`0x2F347` → `0:0x721A`) with the in-use flag set (`0x2F92E`).

| Element            | Place                                      | Source                                                                                     |
| ------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Name and type      | column 16, y 144                           | `DS:0xB676`, `ESC C1 %s ESC C0 (%s)`: the name in color 1, the type name from `DS:0x0AD2` |
| In use             | after the type                             | `DS:0xB684`, `ESC C5 In Use ESC C0`, only when the caller asks and flag `0x10` is set      |
| Picture            | (128, 192)                                 | `0:0x7A6D` with picture byte `+0x11` + 0x63                                                |
| Attack (types 0–3) | column 16, y 168                           | message 1371, “Attack”, two spaces, and the grade in color 2                              |
| Defense (type 6)   | column 16, y 168                           | message 1372, “Defense”, a space, and the grade in color 2                                |
| Description        | columns 26–56 from y 176, 16 pixels a line | the item's 172-byte text record (`0xB9A`, `FC4:0x5E4E`), line height `DS:0x87F6` = 16      |

The text margins are columns 14–58 while the name is written (`0x2F234`) and
26–56 for the description (`0x2F318–0x2F327`); the line height returns to 18
afterwards (`0x2F33B`). The grade indexes `MENU.DAT` 34 (D, C, B, A, star):
for swords, rating byte `+0x14` − 5 divided by 6, or the star from 35
(`0x2F2B0–0x2F2C9`); for armor, rating − 10 divided by 10, or the star above
40 (`0x2F2E4–0x2F2FD`). The division is signed and rounds toward zero, so
ratings below 11 (swords) or 20 (armor) give D. Types 4 and 5 get no grade.

Raw index 247 (“I'll take it for %ld gold pieces.”) is adjacent to the sale
messages but is not referenced by this Item Shop sell routine. A confirmed
sale adds the agreed price, subject to the on-hand-gold cap of 600,000,000
(`0x2FC1A–0x2FC40`), empties the first inventory slot that holds that item ID
(`0x2FC46–0x2FC6D`), and repeats the selection loop.

The 22-byte saved item definition supplies all of these values: its name is at
`+0x00..+0x10`, the listed-price unit is a little-endian `u16` at `+0x12`,
the appeal rating is at `+0x14`, and the type/equipped flags are at `+0x15`.
The listed price is `100 × price unit`. The initial sale offer is
`100 × floor(price unit / 2)`, so odd hundreds are rounded down rather than
divided exactly in half.

Rejecting that offer draws `random(100)` (`0x2FBC0`, values 0–99). The
counteroffer succeeds when the protagonist's Luck, sailor byte `+0x1B` through
the record pointer at `DS:0xC70E`, is greater than or equal to the result
(`0x2FBC8–0x2FBD3`), giving a success probability of
`(min(Luck, 99) + 1) / 100`. A new game rolls Luck from 0 to 100 (`0x1BA96`), so a
high-Luck protagonist sees the counteroffer almost every time. Its price,
with Charm at byte `+0x1A` (`0x2FBD5–0x2FBF9`), is:

```text
initial offer + floor(initial offer × Charm / 200)
```

The counteroffer is asked once. Accepting it sells at that price; rejecting it
returns to the item list (`0x2FC0E–0x2FC17`) without a further offer.

The general gameplay RNG state is not stored in the save, so the exact result
of that roll cannot be predicted from a save alone.

### Bank command dialogue

The four Bank commands are separate routines: **Deposit** at `0x2EBF2`,
**Withdraw** at `0x2ED63`, **Borrow** at `0x2EE8F`, and **Repay** at
`0x2EFF9`. The main handler begins at `0x2F146`. Each command returns to the
Bank menu. Leaving that menu displays raw index 164, “Thank you for
choosing Marco Polo Bank,” and waits for acknowledgement before returning
outside.

The account is treated as one signed balance: positive values are savings,
zero is an empty account, and negative values are debt.

The save stores that balance at slot-relative `0x060E` as a signed 16-bit
count of hundreds, followed by an unsigned remainder byte at `0x0610`:

```text
account balance = signed_word(0x060E) × 100 + byte(0x0610)
```

The maximum savings balance is 1,000,000 gold. A loan's available credit is:

```text
credit line = 10,000 × rank² + signed account balance + 1,000
```

The loan is recorded by subtracting the borrowed amount from the signed
balance. Borrow and Repay store a debt `B` as `trunc(B / 100) − 1` in the
hundreds word and the rest in the remainder byte (`0x2EFC7–0x2EFE2`,
`0x2F10F–0x2F12F`): that is the floor for a debt that is not a round
hundred, but a debt of exactly 900 is stored as −10 hundreds and remainder
100. The month-end interest stores
`floor(B / 100)`, −9 and 0 for the same debt (`0x1CB20–0x1CB45`).

Rank is the protagonist's Fame-record byte `+0x0D`, the number of titles
(`0x2EE97–0x2EEA4`). Borrow refuses while the balance is positive, so the
balance in the formula is zero or a debt, and the most a protagonist can owe
after borrowing is `10,000 × rank² + 1,000`: 1,000 gold with no title, 11,000
as a Page, up to 811,000 as a Duke. The credit test reads only the balance's
hundreds word and passes when it is above `−100 × rank² − 10`
(`0x2EEDB–0x2EEF0`), otherwise raw 113. A loan is therefore refused unless
the credit line is above 100 gold, or exactly 100 when the debt was last
stored by the month-end interest: a debt of exactly `10,000 × rank² + 900`
written by Borrow or Repay is refused, though its credit line is 100.
Carrying 1,000,000 gold or more shows
raw 112, but the branch at `0x2EEF7–0x2EF12` has no exit: the routine then
falls through to the credit-line message and amount prompt, so the loan is
still offered.

#### Interest

Interest is applied once a month, by `0x1CA8F`, which the month-end routine
`0x1E16D` calls (from the day loop at `0x1B306`) just before the world update
at `0x1CB4E`. The calendar loop (`0x1B2BC–0x1B332`) runs the days of
each month through `0x2052F`, then calls `0x1E16D` unless one of two things
has interrupted it. One is a game over: `DS:0x05EC` holds the end state
([Game over at sea](at-sea.md#game-over-at-sea)), and once it is nonzero the
loop stops without month-end processing. The other is loading a saved game
from the in-game menu: a successful load sets the month, day, and time
(`DS:0x0735–0x0737`) to `0xF0` (`0x26DE3–0x26DEB`), the check at `0x2060E`
returns 1 for any of them at `0xF0` or above, and the loop skips month-end
processing and restarts from the loaded date (`0x1B2A4–0x1B2D2`). What is
skipped is the month end of the game being left; the loaded game runs on from
its own day to its month's end and is charged as usual. Interest is therefore
charged at every month change of a game, up to its end. `0x1CA8F` is the only
routine besides the four Bank commands and the Palace arrest (below) that
writes the balance. It reads the whole signed balance `B` and sets:

```text
rate = 3 if B >= 0, else 10
B    = B + trunc(B × rate / 100)        # signed long division, toward zero
B    = clamp(B, −1,000,000, 1,000,000)
```

(`0x1CA97–0x1CB04`; the runtime division at `0000:36F2` negates negative
operands and divides unsigned, so the quotient truncates toward zero.)
Savings therefore earn 3% a month, rounded down, and never exceed 1,000,000;
a debt grows by 10% a month, rounded toward zero, and never passes
−1,000,000. Only the balance at the moment the month ends counts: a loan
borrowed and repaid within the same month pays no interest, as in-game tip
`MESSAGE2.DAT` 279 says, and a deposit made just before the month ends earns
the full 3%.

No routine reacts to a debt in any other way. The balance is read only by the
Bank commands, the monthly interest, and the Palace arrest, so an unpaid loan
is never collected: it simply compounds at 10% a month up to 1,000,000 gold
owed, and blocks deposits and further borrowing beyond the credit line. The
Pub's debt collector belongs to the Guild's Collect Debt assignment, not to
the player's own loans.

#### The Palace arrest

A failed escape from a hostile Palace reception
([Friendship](friendship.md#palace)) cuts the bank balance as well as the
carried gold. The handler at `0x3080F` adds `trunc(gold × 4 / −5)` to the
carried gold (`0x308E9–0x30908`) and `trunc(B × 4 / −5)` to the balance
(`0x3090C–0x30949`). This normally leaves a fifth of each, with two
exceptions. `gold × 4` overflows from 536,870,912 gold on (`0x308F8`), and that
amount becomes 966,367,641. The balance's remainder is stored as an unsigned
byte (`0x30949`), so a reduced debt that isn't a round hundred comes out 256 too
high: a debt of 950 becomes savings of 66.

| Command  | Branch or stage                         |     Raw index | Substitution or continuation                                             |
| -------- | --------------------------------------- | ------------: | ------------------------------------------------------------------------ |
| Deposit  | On-hand gold is at most 1,000           |           100 | The Bookkeeper-first spokesman refuses (`0x2EC12–0x2EC37`).              |
| Deposit  | Savings have reached 1,000,000          |           101 | Refuses the deposit.                                                     |
| Deposit  | Account is in debt                      |           102 | Requires repayment first.                                                |
| Deposit  | Existing positive savings               |           103 | Supplies the current balance.                                            |
| Deposit  | Empty account                           |           104 | “You don't have any gold in your account.”                               |
| Deposit  | Amount prompt                           |           105 | Maximum is limited by on-hand gold and remaining account capacity.       |
| Deposit  | Positive amount entered                 |           106 | Supplies the deposited amount, then raw index 103 shows the new balance. |
| Withdraw | Account is empty or in debt             |           104 | The command ends.                                                        |
| Withdraw | Less than 100 gold of carrying room     |           107 | Refuses because the protagonist already has enough gold.                 |
| Withdraw | Before the prompt                       |           103 | Supplies the balance and waits (`0x2EDB6–0x2EDC4`).                      |
| Withdraw | Amount prompt                           |           108 | Maximum is the positive savings balance.                                 |
| Withdraw | Result would exceed 600,000,000 on hand |           109 | Refuses the withdrawal.                                                  |
| Withdraw | Valid amount                            |           110 | Supplies the amount, then raw index 103 shows the remaining savings.     |
| Borrow   | Account contains savings                |           111 | Refuses a loan while savings remain.                                     |
| Borrow   | Rank/debt credit test fails             |           113 | “With your poor credit history...”                                       |
| Borrow   | At least 1,000,000 gold already on hand |           112 | Says the loan is unnecessary, then continues to the credit line anyway.  |
| Borrow   | Eligible                                |           114 | Shows the calculated credit line.                                        |
| Borrow   | Amount prompt                           |           115 | Maximum is the calculated credit line.                                   |
| Borrow   | Positive amount entered                 | 116, then 117 | Shows the loan amount and the 10% monthly-interest warning.              |
| Repay    | Account is not in debt                  |           118 | “You don't owe us any money.”                                            |
| Repay    | Existing debt                           |           149 | Supplies the current debt as a positive amount.                          |
| Repay    | Amount prompt                           |           119 | Maximum is limited by the debt and on-hand gold.                         |
| Repay    | Positive amount entered                 |           120 | Confirms payment.                                                        |
| Repay    | Debt remains                            | 149, then 117 | Shows the remainder and repeats the interest warning.                    |
| Repay    | Debt cleared                            |           382 | Confirms that the debt is fully paid.                                    |

A Deposit that passes the three refusals always shows raw 103 or 104 before
the raw 105 amount prompt, including when the entered amount is zero.

### Church and Mosque command dialogue

The shared religious-building menu begins at `MAIN.EXE 0x32C3C`. Its message
indices are computed as `church index + 712 × mosque`, allowing the same code
to select the paired Christian and Muslim text. **Pray** begins at `0x32AA8`;
**Donate** begins at `0x32AF0`. Both return to the Pray/Donate menu.

| Stage                  | Church raw index | Mosque raw index | Continuation or effect                                                                                       |
| ---------------------- | ---------------: | ---------------: | ------------------------------------------------------------------------------------------------------------ |
| Pray                   |               92 |              804 | Displays the prayer. The first Pray command during a visit also adds a random 0 or 1 to Luck, capped at 100. |
| Donation amount prompt |               93 |              805 | Accepts an amount up to all on-hand gold.                                                                    |
| Smaller donation       |               94 |              806 | Selected when `floor(gold before donation / donation) > 10`.                                                 |
| Large donation         |               95 |              807 | Selected when `floor(gold before donation / donation) <= 10`.                                                |
| Leave the building     |               96 |              808 | Displays a farewell, waits for acknowledgement, then returns outside.                                        |

Attempting **Donate** with no gold instead clears to a system-message layout and
displays raw index 28, “Commodore, we have no gold!” A zero donation
simply returns to the menu. A positive donation is deducted immediately. Luck
can change only in the large-donation branch, when
`floor(gold before donation / donation) <= 10` selects raw index 95 (mosque
807); the smaller-donation branch shows raw index 94 (mosque 806) and skips the
Luck calculation (`0x32B7A–0x32BDF`). In the large-donation branch, if the
donation is also at least `(random(5) + 1) × 100` gold, the routine sets Luck to
`Luck − floor(gold before donation / donation) + 11`, capped at 100. Unlike
Pray's one-roll-per-visit guard, this calculation is performed for each
qualifying donation.

### Market command dialogue

The Market main handler begins at `MAIN.EXE 0x2AFD1`. **Buy Goods** begins at
`0x2A6DB`, **Sell Goods** at `0x2A8C4`, **Invest** at `0x2ABC7`, and
**Market Rate** at `0x2AFA5`. Buy Goods delegates its selection and transaction
work to the larger routine at `0x2A336`. Canceling a command returns to the
four-command Market menu; leaving that menu returns outside without a farewell.

**Buy Goods** (`0x2A6DB`) runs the pre-check below, then the vendor says
raw index 762 with a Tax Free Permit for the port's nation (`0x29EB7`) or 763
without, and waits (`0x2A6E3–0x2A6F9`). The routine at `0x2A336` builds the
list once per command: the listed slots whose Economy requirement is met, up
to the first empty slot (`0x2A38A–0x2A3BF`), then the specialty as slot 9
while its rate is below 90 (`0x2A3C1`). Each round then opens with a vendor
line, without a wait (`0x2A3D2–0x2A44D`):

| Specialty                                | Raw index | Line                                                                                        |
| ---------------------------------------- | --------: | ------------------------------------------------------------------------------------------- |
| None, or its Economy requirement not met |         3 | “What are you looking for today?”                                                           |
| On sale (rate below 90)                  |         5 | “%s %s the local specialty.”, with “are” for Glass Beads and Arms (`DS:0xB478`), else “is”. |
| Sold out (rate 90 or more)               |         4 | “Sorry, we don't have any %s in stock.” with its name.                                      |

The goods go on the parchment (`GRAPH.DAT` record 22 at (104, 136),
`FC4:0xB592`, `0x2A44E`), two to a row: entry `i` as `"%-14s %5d"` (name and
asking price, `DS:0xB463`, `0xB46D` for the specialty) at column
`16 + 22 × (i & 1)`, y `12 × ((i & ~1) + 14)`, so y 168, 192, … Raw index 406,
`Goods / Rate`, is printed at y 144 over each of the first two listed goods,
at columns 16 and 37 (`0x2A45A–0x2A479`); the specialty's row adds none.
Each entry's hit box is x `128 + 176 × (i & 1)` to 160 pixels further,
16 tall, and the grid picker (`FC4:0x43B1`, two columns, cancelable,
`0x2A5C5`) chooses one. The whole parchment, x 104–472, y 136–296, is the
box after them. The parchment and list are drawn again at the start of
every round. Choosing one follows this dialogue:

| Stage or condition           | Raw index | Continuation                                                                              |
| ---------------------------- | --------: | ----------------------------------------------------------------------------------------- |
| Gold below half the price    |        22 | Spoken by the crew spokesman; the purchase is not performed.                              |
| Mate's price assessment      |     23–25 | Classifies the price as a bargain, expensive, or acceptable.                              |
| Ordinary price confirmation  |       150 | Supplies the goods name and per-lot price, as a yes/no.                                   |
| Counteroffer prompt          |         6 | Supplies the asked price `P`; the offer may be 0–`P`.                                     |
| Offer below `T`, `T − F` ≤ 1 |        11 | Rejects the offer; the prompt repeats.                                                    |
| Offer below `T` otherwise    |        12 | Names a higher price `C`; the prompt repeats unless 851 follows.                          |
| Negotiation or Accounting    |       851 | Spoken for the buyer with `F`.                                                            |
| Seller yields                |       852 | Sells at `F`.                                                                             |
| Offer of at least `T`        |        10 | Sells at the offered price.                                                               |
| Quantity prompt              |         9 | Supplies the goods name; the input is limited by cargo room and gold at the agreed price. |

Before the list opens, and again after every round that reaches the price
question (`0x2A6CA`), a pre-check at `0x29E0F` can end the command. With no
ship it ends silently. Otherwise it sets flag 1 when some ship has free cargo
space and flag 2 when some ship has an empty goods slot (`0x29DB8`); unless
both are set, the First-Mate-first spokesman says raw index 27 (flag 1 alone)
or 26. Then raw index 28 (“Commodore, we have no gold!”) from the
Bookkeeper-first spokesman when no gold is carried. Raw index 22 appears only
when the carried gold is below half the per-lot price (`0x2A5E9`). With at
least half the price but less than the full price, the quantity input opens
with a maximum of 0; entering 0 returns to the goods list, which repeats the
specialty line.

The price is settled before the ship and quantity are chosen. After the gold
check, the Bookkeeper-first spokesman assesses the price by the goods'
category rate (23 at 40 or less, 25 from 41 to 60, 24 above 60;
`0x2A63D–0x2A681`), and raw index 150 asks whether the price is acceptable
(`0x2A686–0x2A6AC`). Yes buys at the asked price; No opens the negotiation at
`0x2A152`. Either way, the ship choice, cargo checks and quantity prompt
(`0x29F71`) follow with the agreed price.

The negotiation draws no random numbers. For asked price `P` and rank `N`
(the protagonist's Fame-record byte `+0x0D` in a port whose cached allegiance
is the protagonist's nation, otherwise 0; `0x2A161–0x2A192`):

```text
F = floor(P × (19 − N) / 20)        lowest price the seller can be talked to
T = P − floor((P − F) / 2)          lowest offer accepted
C = P − floor((T − F) / 2)          price named in raw index 12
```

Each round asks for an offer from 0 to `P` (`0x2A1CA–0x2A1F3`). Canceling,
or offering 0, returns to the goods list. An offer of at least `T` is accepted
at the offered price (raw index 10, `0x2A2D9`). A lower offer never ends the
negotiation. When `T − F` is 0 or 1 the seller answers with raw index 11;
otherwise the seller names `C` (raw index 12), which is not offered for
acceptance; in both cases the prompt repeats (`0x2A212–0x2A24F`).

After raw index 12, a negotiator with Negotiation (`0x01`) says raw index 851
with `F`. The negotiator starts as the protagonist. Failing that, a Bookkeeper
becomes the negotiator for the rest of the negotiation and says 851 only with
Accounting (`0x02`); a Bookkeeper with Negotiation but without Accounting
therefore succeeds on the next low offer. After 851 the seller yields with raw
index 852 and sells at `F` (`0x2A254–0x2A2D7`). With either skill, an offer of
1 buys at `F`; without them, the lowest price is `T`. The product
`P × (19 − N)` keeps only its low 16 bits (`0x2A1A2–0x2A1A9`), but purchase
prices stay below 3,450, so it never overflows. Messages 6, 10–12, 851 and
852 are used only by this routine; Sell Goods does not haggle.

A completed purchase deducts the total price, adds the lots to the selected
fleet's cargo, raises the selected category rate and the smaller market-wide
rate adjustment, and returns to the goods list.

The 13 regional Market definitions begin at `DATA1.015 0x67DC`, in `0x80`-byte
records:

| Record offset  |     Size | Contents                                                           |
| -------------- | -------: | ------------------------------------------------------------------ |
| `+0x00..+0x5B` | 46 words | little-endian sale base prices, indexed by goods ID                |
| `+0x5C..+0x6D` |  9 words | little-endian purchase base prices, one per listed-goods slot      |
| `+0x6E..+0x76` |  9 bytes | listed goods IDs; `0xFF` marks an unused slot                      |
| `+0x77..+0x7F` |  9 bytes | minimum Economy for each listed-goods slot, in units of 10 Economy |

A listed good becomes available when `minimum Economy × 10 <= port Economy`.
The port's separately stored specialty at metadata `+0x1C` uses the
little-endian base-price word at `+0x1A` and the minimum-Economy byte at
`+0x1D`; it appears in the Buy list only while its saved rate is below 90. The
46 goods are divided among ten saved price-index categories at metadata
`+0x10..+0x19`. For base price `B` and the saved category byte `R`, the
ordinary per-lot value is:

```text
ordinary price = floor((R + 50) × B / 100)
```

For a purchase, `B` is the listed slot's purchase base price, or the
specialty base price. For a sale, `B` is the goods-indexed sale base price, and
the Market pays that ordinary value. Selling a port its own specialty instead
uses the specialty base price and yields half the ordinary value, rounded down.
The purchase price is 120% of the ordinary value, rounded down, unless the
inventory contains the Tax Free Permit for the nation controlling the port; the
permit removes that markup. The test (`0x29EB7`) takes the nation from the
port's cached allegiance, the low three bits of display-record byte `+0x13`
([Cached allegiance](sphere-of-influence.md#cached-allegiance)), not from
its Support values, and scans the twenty inventory slots at `DS:0x2BE9` for
item `0x23 + nation`, Tax Permit (P) through Tax Permit (H). A port with no
controller (nation 6) returns before the scan (`0x29EC3–0x29EC6`), so the
markup always applies there; item `0x23 + 6`, Rat Poison, is never matched. Salonika's Item Shop sells Tax Permit (P) as its secret item, so
a permit is available there without the Palace's title requirement.

Markets keep no stock counts. The Buy list is rebuilt on each entry from the
Economy tests and the specialty's rate test above (`0x2A346–0x2A3D2`), so
the only good that can disappear through trading is the specialty, when
purchases raise its category to 90 or more. It returns once the rate falls
below 90 again. The quantity prompt's maximum is
`min(floor(gold / price), ship's free cargo space)`, passed to the number
input as a 32-bit value (`0x29FCA–0x2A022`); there is no other per-transaction
cap. A ship has five goods slots (cargo bytes `+0x16..+0x1A`). The ship
choice is the Remaining Space list (type 4), which opens even with one ship
(`0x29F7B–0x29F92`). The chosen ship must have both free cargo space and an
empty goods slot (`0x29DB8` returns 3, `0x29F95–0x29FA8`), so a ship with all
five slots loaded cannot take more of a good it already carries; any other
choice reopens the ship list without a message. The goods go to the first
slot that is empty or already holds them (`0x2A051–0x2A070`), so an empty
slot before the one holding them starts a second slot of the same goods.

For transaction value `V` (quantity × per-lot price) and port Economy `E`,
the rate adjustments are:

| Transaction | Selected category                            | All ten categories                     |
| ----------- | -------------------------------------------- | -------------------------------------- |
| Buy         | `+min(10, floor((V mod 65536) / (E + 500)))` | `+min(3, floor((V mod 65536) / 1000))` |
| Sell        | `−min(10, floor(V / (E + 500)))`             | `−min(3, floor((V mod 65536) / 1000))` |

Purchases apply the selected-category change first and then the market-wide
one, each capped at 100 (`0x2A0B7–0x2A13D`). Sales do the same as decreases,
each limited to the current rate so that no byte falls below 0
(`0x2A97C–0x2AA30`). The selected category therefore receives both
adjustments. The `V mod 65536` terms come from 16-bit multiplications whose
high word is discarded (`0x2A0C3–0x2A0D2` and `0x2A9F0–0x2A9F6`); the sale's
selected-category term uses a 32-bit product and quotient (`0x2A9A6–0x2A9AD`).

Two consequences follow. A transaction worth less than both 1,000 and
`E + 500` gold changes no rate, so a load sold or bought in such pieces
leaves the prices unchanged; extra transactions within one Market visit take
no additional game time ([Visit duration](#visit-duration)). A purchase whose
value lies just above a multiple of 65,536 is treated as small as well: 723
lots at 363 gold cost 262,449, which is 305 more than 4 × 65,536, so neither
of the purchase adjustments applies. A sale always lowers its own category
by the full amount unless `V < E + 500`. Because the price of a transaction is
fixed before its adjustment, one large sale can deliberately lower the
market's rates, and with them the purchase prices that follow, at no cost to
the proceeds of that sale.

**Sell Goods** (`0x2A8C4`) ends at once without a ship. It lists the ships
carrying goods, those with any goods byte set (`0x2A703`, `0x2A770`), in the
“Ship” list window (`FC4:0x5904` type 2, `0x2A8DB`). The chosen ship's cargo
is a table on the parchment (`0x2A7EC`): raw index 407, `Goods / Load /
Rate`, at column 20, y 144, and each goods slot below `0x2E` as raw index 408
(name, quantity and what the Market pays) at column 20, y `160 + 24k`, its
hit box x 160–408, 16 tall, picked with the grid picker (one column,
cancelable). The number input (`0:0x5742`, 0 to the quantity carried) opens
with no message (`0x2A90F–0x2A92F`). The quantity is removed, its proceeds
are added to on-hand gold, the selected category rate and the smaller
market-wide adjustment are lowered, an emptied slot is cleared, and the
ship's table is shown again while it carries goods. Once it carries none, the
Bookkeeper-first spokesman (`0:0x8F3F`) says raw index 21 and waits
(`0x2AA5C`), and the ship list returns, or the command ends when no ship
carries goods any more, without saying it twice (`SI` = 0). Canceling the
table returns to the ship list. When no ship carries goods on entering, the
same spokesman says raw index 21 (`0x2AA86`) and the command ends.
Canceling the ship list returns to the Market menu.

**Invest** adds to an accumulated-investment word in the port's saved 37-byte
metadata record: metadata `+0x04` for the Market and `+0x08` for the Shipyard.
It does not raise Economy or Industry directly. Both commands share the same
dialogue and reward thresholds:

| Condition or amount                | Raw index | Result                                                         |
| ---------------------------------- | --------: | -------------------------------------------------------------- |
| Current port is a national capital |         2 | Supplies the port and nation names; investment is unavailable. |
| Accumulated investment is 50,000   |         7 | Refuses further investment.                                    |
| Investment is available            |         8 | Opens the amount input.                                        |
| No gold is available, after raw 8  |        28 | The Bookkeeper-first spokesman; ends the command.              |
| Zero entered                       |        13 | “Come back again.”                                             |
| 1–499 gold                         |        14 | “What? Is this all?! Thanks for nothing!”                      |
| 500–9,999 gold                     |        15 | “Thank you very much.”                                         |
| At least 10,000 gold               |        16 | “I won't forget your generosity.”                              |

The entered amount is capped by the remaining room below 50,000 in the
accumulated-investment word. A positive investment deducts the gold, adds the
amount to that word, and changes the port's Support distribution. Let `E` be
Economy for Market Invest (helper `0x2AAA5`) or Industry for Shipyard Invest
(helper `0x3269F`). The protagonist's nation gains
`min(100 − its current Support, floor(amount / E))` Support; a Pirate instead
computes `min(100, floor(amount / E))` without adding it anywhere. That amount
is then removed as evenly as possible from the other nations with nonzero
Support. The helper at `0x327C3` then refreshes the port's cached controller.

The accumulated words are converted later by the world-update routine at
`0x1CB4E`, which visits the 100 regular ports and sets:

```text
Economy  = min(1000, Economy  + floor(Market investment   / 300))
Industry = min(1000, Industry + floor(Shipyard investment / 300))
```

It then clears both accumulated words. The routine (`0x1CB4E`) runs for every
port at the end of each month (`0x1B306` → `0x1E16D`), just before the monthly
Guild Profit refresh. It is the only executable writer of Economy and
Industry, and the only story script reference to this record group (`SNR0 0x09D2`)
reads a shop-item byte, so a port's Economy and Industry never fall; they only
rise, to at most 1,000.

The same monthly pass also moves each of the port's ten price-index
categories toward 50 (`0x1CBA2–0x1CBD2`). For every category it draws
`r = random(5) + 1`; a rate above 50 falls by `r`, and a rate of 50 or below
rises by `r`. A rate moved by trading therefore recovers by only 1–5 points
(3 on average) per month change unless further trading moves it back.

**Market Rate** (`0x2AFA5`) fills the working list with the ten categories and
opens the “Type of Goods” list window (`FC4:0x5904` type 8, `0x2AFBD`), again
after each table until it is canceled. A category (`0x2AD01`) brings raw index
151 from the vendor with the category name (`DS:0x990`) and its rate + 50,
without a wait, and draws the parchment. Every goods of the category is listed,
sold here or not: raw index 379, `Goods / Sells at / Buys at`, at column 20, y
144, and each row at column 20, y `168 + 24i`. A row is the name as `"%-14s"`,
then two columns on what this Market asks, then seven columns on `" %5d"` with
what it pays (`0x2A78A`). The asking price is that of the first listed slot
holding the goods, whatever its Economy requirement (`0x2ACD7`); failing that,
for the port's specialty, `0x29EE3` called with the goods number as its slot;
otherwise `"---- "` (`DS:0xB485`). The routine takes numbers 0–8 for listed
goods (`0x29EE9`), so a spice gets another good's price. It's wrong at nine
ports: Amboa's Nutmeg shows 61 and costs 4. A category of six goods or more
takes two pages: the first five rows, a wait (`0x2AED4`), the parchment drawn
again, and the rest from y 168, whose dash is `" ----"` (`DS:0xB4B7`), one
column further right. A shorter category, or the second page, gets no wait: the
list returns with the table still on the parchment.

### Pub command dialogue

The Pub main handler begins at `MAIN.EXE 0x2D410`. Its six commands are
**Recruit Crew**, **Dismiss Crew**, **Treat**, **Meet**, **Waitress**, and
**Gamble**. The executable initializes the available patrons and waitress
before displaying the menu, so several commands operate on a port-dependent
character list rather than on fixed text alone.

When a hostess works there, she greets instead of the bartender: a named
panel (`0:0x7BCD`) with portrait `0x61` and the name of attendant record 0,
raw 17 (`0:0x7D57`), the message wait with its caret (`FC4:0x4638`), and the
panel taken off again (`0:0x7690`), all before the menu (`0x2D44A–0x2D47F`).
Otherwise raw 18 stays up in the vendor's window. A protagonist whose
sailor status (`+0x29`) has bit `0x10` never meets the hostess (`0x2D332`
returns 0) and is served by a waitress only when the waitress's flag byte
`+0x0F` has bit 0 (`0x2D3A6–0x2D3B8`); with one, after the greeting the
waitress herself speaks from a named panel (portrait `0x61` + her record
index, her name): raw 307 when her Investigation is waiting (`+0x0D` not
`0xFF` and `+0x0E` 0), else raw 308, with the message wait, and the panel
is taken off (`0x2D3BF`). Both greetings are skipped when a story route
suppressed the greeting (`DS:0xF6A`, `DS:0xEE0`). The menu, `MENU.DAT` 15 at
column 60, y 104, has a disabled-item mask (`DS:0xA554`, `0x2D4BA–0x2D4DB`):
**Recruit Crew** (bit 1) once `DAY_FLAGS` (`DS:0xE34`, save `+0x0C`) bit 0 is
set, **Waitress** (bit `0x10`) with no waitress, and both **Recruit Crew** and
**Dismiss Crew** (bits 3) when the fleet has no ship (`FC4:0x2E8A` returns
0). A completed recruitment sets `DAY_FLAGS` bit 0 (`0x2B72E`, skipped when
nobody is hired), and the day change clears the whole byte (`0x1E974`), so
Recruit Crew can be used once a day. Every Pub submenu — Meet's
Treat/Gossip/Hire, Waitress, Ask, and Investigation's nation and class —
opens at the same place, column 60, y 104 (`FC4:0xB4A4` with `ax = 0x3C`,
`dx = 0x68`: `0x2C631`, `0x2C9EB`, `0x2CA31`, `0x2D0C8`, `0x2D1CC`).

**Recruit Crew** begins at `0x2B68A` and delegates its checks and prompts to
`0x2B16D–0x2B3C5`. It refuses when the fleet already has enough
sailors (raw index 29) or when fewer than 10 gold pieces are available
(raw index 30). Otherwise it may warn that drinks are needed to
attract recruits (raw 31), ask whether to recruit (raw 32), and call for sailors
(raw 33). The result is one of:

- raw index 121, with the full number rounded up;
- raw index 122, with only part of the requested number; or
- raw index 123, when nobody comes forward.

Raw 33 is spoken by the protagonist; raws 29–32 and 121–123 by the First Mate
(see [Crew spokesmen](#crew-spokesmen)). The amount and cost prompt is
`MESSAGE2.DAT` raw 374 (combined 1374), “It'll cost you %d gold per sailor. How
many will you hire (0-%d)?”, written in the First Mate's window after raw
121/122's wait: `0:0x7C8F` clears that window's text (columns 31–56 from
y 208) and the prompt is printed there beside the number pad; the pad's end
takes the window off (`0:0x7690`, `0x2B308–0x2B38F`). Raw indices 124 and 125
have no direct caller. Let
`E` be the visit's current Pub enthusiasm, initialized on entry to
`floor(protagonist Charm / 3)` (`0x2D417–0x2D424`); `P` the port's Economy
(metadata `+0x02`); and `R` the protagonist's rank number. The available pool
is:

```text
available = min(floor(E × P / 500), (R + 1) × E)
price per sailor = floor(P / 20) + 5
maximum purchase = min(available, fleet free-crew capacity,
                       floor(on-hand gold / price per sailor))
```

Only the low 16 bits of the gold division are kept (`0x2B330`), so gold for
65,546 sailors counts as gold for 10.

Buying Treat during the same visit can raise `E` before Recruit Crew is
selected. The three response strings distinguish a pool of at least 20,
1–19, or zero; they are not a random success/failure roll. The hired sailors
are paid for at once (`0x2B39B`, `0x2B1FD`) and placed on the ships with the
crew assignment screen below (`0x2B50E` with their number). Before the
question `0x2B10D` notes each active ship's free bunks (bunks − crew); after
the screen, every active ship that ends with more men than it had averages
its health (supply record `+0x1C`) with the newcomers' 60, weighted by crew
(`0x2B6B1–0x2B71B`):

```text
health = floor((old crew × health + (new crew − old crew) × 60) / new crew)
```

A ship that ends with fewer or the same number keeps its health. Then
`DAY_FLAGS` bit 0 is set (`0x2B72E`).

**Dismiss Crew** begins at `0x2B739` and calls the same screen with 0.

#### Crew assignment

`0x2B50E` takes the number of sailors to place (0 for Dismiss Crew) and
lists the active ships (`FC4:0x2E8A`) in list type 7, “Ship”, with flag
`0x80` (`0x2B575–0x2B57B`). Each row is the ship's name padded with spaces to
17 columns and its crew and bunks as `"%4d/%4d"` (`DS:0xA5C0`, the type's row
routine `FC4:0x49F1`), for example `Hermes II          22/  30`. The list
repeats until it is left; rows always show the crews as they are now.

With Dismiss Crew, picking a ship has the First Mate (`0:0x8F64`) ask raw 857,
“How many men will you assign for %s (0-%d)?”, with the ship's name and crew,
and the number pad (`0:0x5742`, cancelable through `DS:0x8E9C` = 1) goes from
0 to the crew, or the bunks if fewer (`0:0x4B54`, `0x2B5BB–0x2B5EC`).
Canceling, or entering the current crew, takes the window off (`0:0x7690`)
and goes back to the list. A smaller number clears the window's text
(`0:0x7C8F`) and asks raw 858, “%d %s will be discharged. Is this OK?”, with
the difference and “man” or “men” (`DS:0xB4FC`, `DS:0xB500`), with YES/NO
(`FC4:0x4529`). No goes back to the list with the crew unchanged; Yes sets the
crew (`0x2B612–0x2B64F`). Leaving the list ends the command at once
(`0x2B537–0x2B541`).

With Recruit Crew, picking a ship asks nothing: the ship's crew card
(`0x2B3C6`, below) is drawn and the pad goes from 0 to the sailors still to
place plus the ship's crew, or the bunks if fewer. Canceling restores the
count and goes back to the list. An amount becomes the ship's crew at once;
the ship's previous crew minus that amount joins the sailors still to place,
so a crew can also be lowered here. The card is drawn again with the new crew
and the message wait follows (`FC4:0x4638`, `0x2B64F–0x2B66C`). Leaving the
list with nobody left to place ends it; otherwise the First Mate asks raw 231,
“We will dismiss %d %s. Is this OK?”, with the count and “man” or “men”
(`DS:0xB4F4`, `DS:0xB4F8`), with YES/NO. No takes the window off and goes back
to the list. Yes takes it off and refunds min(hired, left) × the price per
sailor, floor(Economy / 20) + 5 (`0x2B66E–0x2B681`), through `0x2B223`, which
adds to the gold, caps it at 600,000,000 and redraws it (`0:0x8745`). Sailors
taken off a ship's old crew and then dismissed are not refunded beyond the
number hired.

The crew card (`0x2B3C6`) sets the Info palette (`0:0x97BC` with
`DS:0xAB6E`) and fades to it (`0:0x98A7`); the Pub stays in it until it is
left (`0x2D51F–0x2D524` go back to the town's). It draws the parchment,
`GRAPH.DAT` record 22 at (104, 136) (`FC4:0xB592`), without saving the screen
under it, so the windows that follow open over it and it stays behind the list
until the Pub redraws its backdrop after the command (`FC4:0xB5B6`). On it:

| Item                         | Place            | Source                                                    |
| ---------------------------- | ---------------- | --------------------------------------------------------- |
| The ship's picture           | column 16, y 160 | `0:0x7DE5` with the ship type                             |
| The ship's name, in color 1 | column 42, y 144 | `DS:0xB4EA`, `ESC C1 %s ESC C0`                           |
| “Captain %s” (raw 1396)      | column 34, y 162 | the captain's record (`0:0x5952`), so the first name only |
| “Navigation %3d” (raw 1397)  | column 34, y 178 | floor(supply `+0x09` × crew / 100)                        |
| “Lookout %3d” (raw 1398)     | column 34, y 194 | floor(supply `+0x08` × crew / 100)                        |
| “Combat %3d” (raw 1399)      | column 34, y 210 | crew − Navigation − Lookout                               |
| “Min Crew %3d” (raw 1400)    | column 34, y 226 | the model's minimum crew (model `+0x05`)                  |

The text margins are columns 34 and 53 (`DS:0x87F8` = 0x22, `DS:0x87FA` =
0x35), so the message wait's caret after the card is at column 43, y 250.

**Treat** begins at `0x2BC8D`; its Fame and invitation logic occupies
`0x2BAFA–0x2BC8C`. The patrons' reply depends on the highest of the three
Fame values, found by a loop that keeps the first strictly highest in the
order Trade, Piracy, Adventure (`0x2BB1B–0x2BB50`):

|  Highest Fame | Raw index | Reply                                                                                  |
| ------------: | --------: | -------------------------------------------------------------------------------------- |
|   below 1,000 |        36 | “Thanks for treating me.” (`0x2BB57–0x2BB67`)                                          |
|   1,000–4,999 |       132 | “What? You are the famous %s %s %s?” (`0x2BB69–0x2BB8B`)                               |
| 5,000 or more |       133 | “Wow, you, %s %s, will buy me the pub's specialty? I'm delighted!” (`0x2BB8D–0x2BBA1`) |

In raw 132 the first `%s` is `Merchant`, `Pirate`, or `Adventurer`
(`MENU.DAT` entry 10) for that highest Fame, followed by the first and last
names; raw 133 takes the names only.

After the reply, all three branches converge at `0x2BBA4`. Every later line
is spoken by the same patron: `0:0x7C8F` clears the window's text, and each
line waits with the caret (`FC4:0x4638`). The window is taken off at the end
(`0:0x7690`, `0x2BC82`). At most one of the following is said, tested in this
order:

1. **The sought sailor** (`0x2B979`), only while the shared section
   (`DS:0xEE2`) is not 0. It runs during Collect Debt (shared variable 6 = 5)
   or the royal special search (variable 6 = 11) once its informant is chosen
   (variable 17 not 255); in the search it says nothing while the inventory
   (`DS:0x2BE9`, twenty slots) holds the sought item (variable 18) or its map
   (item − 10). The patron speaks only when `variable 17 mod 3` equals the
   current port's ID mod 3 (`0x2B9CF–0x2B9E9`). If the sailor (variable 17)
   is in a port (`+0x25`), raw 599, “%s %s is in %s.”, names it, then raw 600,
   “You'll find %s around”, gives its position through `0x2B08C`. If he is at
   sea, raw 602, “%s %s... He's leading %s's %s.”, names the nation of his
   fleet ID (`+0x24`) ÷ 10 (`DS:0xA2C`; “Piracy” for the pirates) and
   `MENU.DAT` entry 11 by the ID mod 10 (0 `Fleet`, 1–4 `Merchant Fleet`,
   5–9 `Battle Fleet`), then raw 603, “His whereabouts? I have no idea. Maybe
   the waitress in the pub would know.” When it says nothing, the talk goes on
   at step 3; the invitation is never tested with a section active.
2. **The royal invitation** (`0x2BACB`), with shared section 0 idle, prints raw
   `410 + nation` (the protagonist's status low nibble, `+0x29 & 0x0F`: “Did you
   know that King Manuel of Portugal is looking for you?”, raw 414–415 for the
   Governors-General of Italy and Holland) and sets shared flag 17 when flag 16
   (royal-mission eligibility) or flag 17 is set and flag 18 is clear
   (`0x2BBBB–0x2BBCD`). There is no random roll and, unlike the Harbor's
   version of the test, no check of the port's nation: any regular port's Pub
   can arm the invitation. Eligibility is refreshed on entering the Pub, so a
   character becomes eligible and is invited on the same visit; it requires
   the highest single Fame to reach the next title's requirement,
   `500 × (rank + 1)²`, a rank of at most 8, and an affiliation other than the
   Pirates. Once armed, every later Treat repeats the announcement until the
   audience begins. See
   [the shared-story-script overview](storylines/common-quests-and-royal-missions.md#the-invitation)
   for the full rule.
3. **A nation after the player** (`0x2BBD5–0x2BC5D`): when `random(200)` is
   below the protagonist's Luck (sailor byte `+0x1B`), the seven nation
   records (`0:0x5938`) are walked in order; each is passed over when
   `random(3)` is 0 (`0x2BBFD–0x2BC07`), so it is considered two times in
   three, and when considered it is taken when its strategic mode (`+0x03`)
   is 3 or 7. The first taken prints raw 37, “By the way,”, a space
   (`0:0x4991`), and raw 40, “did you know that %s is after you?”, with the
   nation's name (`DS:0xA2C`), or for the pirates the string at `DS:0xB508`,
   “did you know that all the pirates are out to get you?”. With none taken,
   the talk goes on to step 4.
4. **A tip** (`0x2BC5F–0x2BC7F`). Treat passes the bottles' strength
   `S = 200 × bottles ÷ economy` (`0x2BD78–0x2BD87`, the same value that raises
   enthusiasm) as its argument. When `random(1300 − 12 × S)` (the bound taken
   as an unsigned 16-bit number) is at most the port's economy (metadata word
   `+0x02`, read through the pointer `DS:0xC776`), the patron gives a goods tip,
   otherwise a port tip:
   - **Goods tip** (`0x2B91C`): up to 50 draws of a fleet supply record
     (`random(10)`, `0:0x598C`) and one of its five goods slots
     (`+0x16 + random(5)`); the first loaded slot is used, and with none the
     port tip is given instead. Across the eight market regions
     (`0:0x5A0E`, `0x80` bytes each), a price word for those goods above the
     best so far is taken unless `random(8)` is 0, starting from region 0
     with a best of 0 (`0x2B887–0x2B8D3`). Raw 846, “If you have %s, you can
     sell it for a good price in ports around”, a line break, the region name
     (raw `385 + region`, Iberia through South America) and “.” follow.
   - **Port tip** (`0x2B809`): up to ten tries of a port `random(5)` IDs away,
     below or above by `random(2)`, staying within 0–99, rejected when its
     known bit (display record `+0x13` bit `0x10`) is set (distance 0 is the
     current port, which is normally known). The first unknown port is named
     (`0x2B785`): raw 37, a space, raw 130, “have you been to %s? It's
     around”, and its position from `0x2B08C` (raw 126/127 with a line break
     and the latitude, a space, raw 128/129, “.”), for example “By the way,
     have you been to Algiers? It's around 37°N 3°E.” from Lisbon. A second
     line follows: raw 131, “It's known for its %s.”, with the port's
     specialty goods (metadata `+0x1C`, names at `DS:0x92A`), or raw 742,
     “You might want to visit there someday.” for a port without one. The
     port is not marked known. If all ten tries fail, nothing is said. The hidden
     bit `0x20` isn't tested, so João can hear about Sakai and Nagasaki early.

This command has no story-script-dispatch call, and it returns to the Pub menu
afterward.

The port's Pub drink byte selects one of 14 specialties and its price. It is
metadata `+0x26`, the last byte of the executable's natural `0x25`-byte port
record; in this page's `0x5966` framing it is stored as the next record's
`+0x01`. For example, Athens serves beer and Sakai serves sake:

| Specialty | Price | Specialty   | Price |
| --------- | ----: | ----------- | ----: |
| Rum       |     3 | Tequila     |     2 |
| Wine      |     4 | Mango juice |     1 |
| Whiskey   |     5 | Palm wine   |     1 |
| Brandy    |     6 | Mint tea    |     3 |
| Gin       |     3 | Fenny       |     2 |
| Beer      |     3 | Plum wine   |     3 |
| Vodka     |     2 | Sake        |     2 |

The player may buy up to 50 bottles, further limited by available gold. The
cost is simply bottle count times the listed price. If `B` bottles are bought,
the visit's enthusiasm changes by:

```text
treat strength = floor(B × 200 / P)
enthusiasm gain = floor(treat strength × protagonist Charm / 10)
new enthusiasm = min(100, old enthusiasm + enthusiasm gain)
```

Here `P` is the same port Economy used by Recruit Crew. The new
enthusiasm feeds Recruit Crew if it is selected later during the same visit.

**Meet** uses the patron-selection loop rooted at `0x2C6E2`. Selecting a
patron opens the character menu `Treat / Gossip / Hire`. `MENU.DAT` entry 12
reads `Treat / Gossip / Hire / Duel`, but the menu is shown with an item
count of 3 (`0x2C631–0x2C639`; the Pub's own six-command menu passes 6 at
`0x2D4EA`), and its dispatch table at `DS:0xB54C` holds only three routines:
the fourth slot is unrelated data, so the label **Duel** is never shown and
has no handler. Its dialogue
depends on whether the patron is a mate, an employed captain, a wandering
navigator, or an ordinary sailor.

| Interaction or condition                  |      Raw indices | Meaning                                                                               |
| ----------------------------------------- | ---------------: | ------------------------------------------------------------------------------------- |
| Ordinary introduction                     |            41–43 | Sailor, named captain, or vagabond introduction.                                      |
| Personal specialty                        |          46, 139 | Introduces a skill possessed by the navigator.                                        |
| Navigator rumor                           |          570–571 | Names a navigator and port, or reports that the port has no capable sailors.          |
| Recruitment invitation and wage           |          48, 142 | Offers a place, then supplies the requested monthly wage.                             |
| Role-, ship-, or experience-based refusal | 49, 140–141, 145 | Rejects employment.                                                                   |
| Accepted or declined offer                |          143–144 | Ends the hire attempt and returns to the selected patron's menu.                      |
| No useful recruit                         |               39 | Ends the selection when no eligible navigator is present.                             |
| Map owner or Bank debt collector          |          604–614 | Runs the map sale or debt-collection interaction instead of the ordinary patron menu. |

The same patron can therefore expose different dialogue and submenu commands;
`Meet` is not merely a random-greeting command. A patron in the protagonist's
own fleet (fleet byte `+0x24` equal to the protagonist's) gets no menu at all:
the introduction routine `0x2BDC7` shows one of raw indices 134–136 at random
and returns 0, so `0x2C60F` skips the `Treat / Gossip / Hire` menu
(`0x2BDD6–0x2BE16`, `0x2C616–0x2C61C`). A mate's Loyalty can therefore be
raised by Treat only before hiring.

The Pub and Lodge share the same hiring core. Let `A` be the candidate's
highest ability from Leadership through Charm, excluding Luck, and let `i` be
that ability's index:

```text
candidate score = (candidate Navigation Level + candidate Battle Level) × A
player score    = (player Navigation Level + player Battle Level)
                  × player ability i
threshold       = player score + trunc(player score × rank / 10)
```

The offer is reached when `random(20) + candidate score < threshold`
(`0x2C58B–0x2C5E0`), where rank is the protagonist's Fame-record byte `+0x0D`.
Everything is computed in 16-bit words: the two scores keep the low word of
their products, `player score × rank` keeps its low word and is divided as a
signed number (`imul cx; cdq; idiv`, `0x2C5C6–0x2C5CC`), and the comparison is
unsigned (`jae`, `0x2C5E0`). Once `player score × rank` reaches 32,768 the
rank term turns negative: a Duke whose levels add up to 45 with ability 90
(player score 4,050, product 36,450) gets a threshold of
4,050 − 2,908 = 1,142 instead of 7,695.
The probability is therefore `clamp(threshold − candidate score, 0, 20) / 20`.
Rank adds a 10% bonus per title to the player score; it is not a multiplier,
so a protagonist with No Rank can still hire. Ties in the candidate's
abilities select the first, in the order Leadership through Charm. Failure
uses raw index 145.

For example, João starts with Navigation and Battle Level 1 and Knowledge 73.
Alonzo Oreida's highest ability is Knowledge 80, so his score is
`2 × 80 = 160` against João's `2 × 73 = 146` and the hire always fails. After
João's first Navigation level, his score is `3 × 73 = 219`, and it always
succeeds.

The candidate score also determines the requested wage:

```text
monthly wage = 10 × min(20, floor(candidate score / 400) + random(3) + 1)
```

Thus the wage is selected from up to three adjacent multiples of 10 and is
capped at 200 gold per month. Before either random draw, hiring refuses a
sailor with a nonzero duty field and refuses when all 30 mate slots are full.
The Pub has one additional restriction: an unemployed sailor with Loyalty 30
or below says, “Your ship? No thanks.” The Lodge does not make that Loyalty
check.

Accepting the quoted wage puts the sailor in the first empty mate slot, stores
the wage in tens of gold, clears the sailor's port, assigns the protagonist's
fleet and duty 6, and adds 10 Loyalty capped at 100. Refusing returns to the
selected sailor's submenu. **Gossip** (`0x2C283`, also the Lodge's) picks a port near
the current one: `p = min(99, port + random(8))`, then `p` minus
`min(random(4), p)` (`0x2C2D4–0x2C304`). If `p` is the current port, the
patron asks raw 47, “Do you like this port's %s?”, with the port's Pub drink
(metadata byte `+0x26`, names at `DS:0x9A4`). Otherwise it takes the first of
the 120 sailor records whose port byte `+0x25` is `p` and whose `+0x29` has
the in-use bit `0x20` (`0x2C307–0x2C32D`), and answers raw 570 with that
sailor's last name and the port, or raw 571 when there is none. Before any of
this, while a Guild job is active (`DS:0xEE2`) and the patron is its sailor
(`DS:0xF0E`), job state 11 runs `0x2BF2A` and job state 5 runs the debtor
scene `0x2C021` instead.

The selected patron's **Treat** command buys one bottle of the same local
specialty. Loyalty rises by `6 × P × M`, capped at 100, where `P` is 2 when
bit `0x40` of the patron's personality byte (`+0x27`) is set and 1 otherwise,
and `M` is 3 when the patron's and protagonist's low two personality bits match
and 1 otherwise (`0x2C1F1–0x2C221`); see
[sailors.md](sailors.md#mate-loyalty). The matching branch uses raw index 44
and the other branch raw 45. When
the patron is the captain of a hostile fleet (fleet IDs 60–69), the
meeting code at `0x2BE43` sets a flag that replaces either line with raw index
861, “You can't buy me with drinks.” (`0x2C1C7–0x2C1E8`); the Loyalty
calculation that follows is not skipped. If the resulting Loyalty is above 30
and the patron's greatest ability from Leadership through Courage is above 75,
raw indices 46 and 139 also name that specialty. This “specialty” means the
patron's strongest ability and is unrelated to the Pub's drink specialty.

During two shared missions the patron named by shared variable 17 does not
answer **Treat**, **Gossip**, or **Hire** normally (`0x2C116`, `0x2C283`,
`0x2C4EE`); Treat still charges for the drink first.

- In the royal special search (shared variable 6 = 11), the patron sells the
  treasure's map (`0x2BF2A`). Raw index 604 names the treasure (shared variable 18) and raw index 605 asks 1,000 gold. Accepting with less than 1,000 gold
  gives raw index 607; otherwise raw index 606 hands over the map, item ID
  treasure − 10, into the first empty inventory slot, sets flag `0x20` on the
  discovery linked from the map's byte `+0x14`, and deducts 1,000 gold. With a
  full inventory raw index 880 follows 606 and nothing changes. Once the map is
  carried, every command gives raw index 879, “Aren't you done with your
  business? Good luck.” Only the map is looked for (`0x2BF30–0x2BF4E`), so he
  sells it again once the treasure is dug up. Treat makes the offer only while shared variable 18 is
  nonzero.
- In Collect Debt (shared variable 6 = 5, shared variable 18 nonzero), the
  patron is the debtor (`0x2C021`). The protagonist opens with raw index 608.
  The debtor escapes when `random(100)` exceeds the protagonist's Luck and
  `random(3)` is 0: raw indices 610 and 613, and the debtor moves to a random
  port in the same half of the world (IDs 0–41 or 42–99). Otherwise the debtor
  pays with raw indices 609 and 614, which add shared variable 19 × 50,000 gold
  (announced as five Gold Ingots per unit) and clear shared variable 18.

**Waitress** begins at `0x2D102`. On Pub entry `0x2D372` picks the first
waitress record at this port with flag `0x08` set and `0x40` clear; without one
the Waitress command is grayed out (`0x2D4C6`), so Cairo's Hadi and Lisbon's
Carlotta never serve it. Raw index 146 names the port's
waitress and requests a 10-gold tip, in the vendor's window with the message
wait (`0x2D17E–0x2D18D`) before the gold check and the menu; raw index 147, spoken by the Bookkeeper,
refuses the interaction if the protagonist cannot pay. Once paid, it opens `Tell Stories / Give Gift /
Investigation / Ask Info` at column 60, y 104 (`0x2D1C8–0x2D1D5`). For a
protagonist with status bit `0x10` the menu holds only Investigation and Ask
Info (`0x2D11D–0x2D17B`). Before each command but Give Gift her named panel
is opened (`0:0x7BCD`, portrait `0x61` + record index) and afterwards it is
taken off (`0:0x7690`, `0x2D1E5–0x2D239`). **Ask Info** (`0x2D090`) prints
raw 398 in that panel and then loops on `MENU.DAT` 13 at column 60, y 104
until it is canceled; its first item is masked (`DS:0xA554 = 1`) unless the
shared story script's section and subsection (`DS:0xEE2`, `DS:0xEE3`) are both
set (`0x2D0B0–0x2D0BE`). Its handlers are `0x2CD38` (story script hints) and
`0x2D06C` (Port Info: raw 642 + port with more than 80 favor, else 403):

- **Tell Stories** selects a discovery and uses raw indices 312–320 for the
  waitress's subject-dependent reaction.
- **Give Gift** selects an eligible item and uses raw indices 321–325 for her
  reaction or reward. Raw indices 330–331 cover having no acceptable gift.
- **Investigation** and **Ask Info** assemble answers from the requested
  captain, fleet objective, port, commodity, discovery, or mission state.
  Their sentences are composed from reusable fragments such as raw indices
  398–403 and 540–553 rather than from one fixed transcript.

The tip is charged before the four-command waitress menu. Leaving a nested
selection returns through that menu and then to the main Pub menu.

#### Gamble

**Gamble** begins at `0x2D249` and is always available: the Pub menu's
gray-out mask (`0x2D4BA–0x2D4DB`) never disables it, and it does not depend
on time, port, Fame, rank, or nation. With no gold it displays
`MESSAGE2.DAT` raw index 10 (combined index 1010), “I don't deal with
paupers.” Otherwise it offers **Black Jack** and **Dice** (labels at
`DS:0xB58A` and `0xB595`, not in `MENU.DAT`) and dispatches through
`DS:0xB59A` to Black Jack at `0x34BC0` or Dice at `0x35FF9`. Each game
refuses silently with less than 10 gold.

The opponents are not Pub patrons. Each is a generated portrait with selector
`random(0x3FFF) | 0xC000` and a random face bank `random(7)`, drawn by
`0xCFDA` ([Generated portraits and names](sailors.md#generated-portraits-and-names)):
one dealer for Black Jack, two players for Dice.

Bets are in gold pieces, from 10 to `min(500, gold)`; the prompt, raw 962
“Place yer bet (10-500).”, is fixed. The entry cannot be canceled and repeats
until the amount is in range (`0x3450C`, `0x5742`). Carried gold is one 32-bit
counter; the “Gold Ingots” line (raw 960) shows it divided by 10,000 beside
“Gold Pieces” (raw 959), so a bet draws on the same total. Gambling changes
nothing but gold: no Fame, Luck, time, or Loyalty, no limit per visit, and
Luck does not affect cards or dice.

##### Black Jack

Every round shuffles a fresh 52-card deck (`0x34348`: 208 swaps with
`random(52)`). The player's first card is dealt face up **before** the bet;
the dealer's first card stays face down. After the second card the player
chooses HIT or STAND (`DS:0xBA01`, `0xBA07`; Esc counts as HIT) until
standing or busting. A hand of 7 cards still gets the choice once, and either
answer ends it (`0x34A6C–0x34A93`). An Ace counts 11 unless
that would bust, and J, Q, and K count 10 (`0x346B4`, `0x344D0`). The dealer
then draws to 17 or more, standing on soft 17, up to 6 cards (`0x34AEF`,
`0x34AF4`), even after the player has busted. The dealer reacts to the bet
with raw 963 for a bet under 20, 964 for a bet over 200, and 965 otherwise
(`0x34616–0x3463D`).

Settlement (`0x346C7`) pays only when the player's total is higher than the
dealer's; a tie goes to the dealer. A winning hand returns (stake included):

| Winning hand                                       | Returned | Message                  |
| -------------------------------------------------- | -------: | ------------------------ |
| Ace and the Jack of suit 0 (card IDs 0 and 10)     |       6× | 966, “… Jack of Spades!” |
| Ace and J, Q, or K                                 |       3× | 967                      |
| Three 7s                                           |       4× | 969                      |
| Three cards totaling 21 with consecutive card IDs |       4× | 970, “Sequence …”        |
| Five or more cards without busting                 |       4× | 971                      |
| Any other win, including Ace and a 10              |       2× | 968                      |

The same hands cost the player extra when the dealer wins with them: 5× the
bet in all for the Jack of suit 0, 2× for Ace and a face card, and 3× for the
other three (messages 972–977); if the gold cannot cover it, it drops to 0
(`0x34974–0x349B4`). The consecutive-ID test does not check suits, so a Queen
and King of one suit with the next suit's Ace (IDs 11, 12, 13) also counts.
Suit 0 is assumed to be Spades from message 966.

##### Dice

Dice is poker dice against two opponents: each of the three rolls five dice
(the columns 1–5) up to three times (`0x3576D`, `random(6)` at `0x357E0`).
The player can stop early (raw 984, “Is this throw final?”) or hold dice,
which stay held for the rest of the turn. An opponent holds every die that
matches another and always takes all three throws (`0x34FE9`). The stored
values 0–5 are the faces with one to six pips: `0x34F4A` draws picture `value`
of `DATA1.009`'s six faces, which run from one pip to six. Before scoring, a
stored 0 becomes 6 (`0x35D2E`), above the 5 of a six, so ones are the highest
face, and a one and a six do not match.

After every throw, `0x356EE` sorts the five dice in ascending order of stored
face, and their hold flags move with them, so the ones (stored 0) sit at the
left; they become sixes only when the hand is scored (`0x35D2E`). The throw
order is kept for the whole Dice session and starts with the first opponent,
then the second, then the player (`0x36023`, `0x35CC6–0x35CFC`); order 1
starts with the second opponent and order 2 with the player. The round's
winner throws first in the next round. When two tie for the win and the
current first thrower lost, the next of the two in turn order throws first; a
three-way tie keeps the order (`0x35E4C–0x35F57`).

Hands rank five of a kind, four of a kind, full house, three of a kind, two
pair, one pair, and nothing; there are no straights (`0x35067`). Within a
category the set's value decides; a full house compares the triple, then the
pair. Two pair compares first the pair found first in the sorted dice
(`0x35093`), which is the lower pair, or the ones if there is a pair of ones,
then the other pair (`0x350C0`). Kickers are never compared (`0x3522B`, `0x350F3`).

Before the bet, `random(2)` picks the opponent who shows the bet prompt (raw 962) and answers in the haggle (`0x35C02`); the other one proposes. For bets
under 200, with probability 3/4 (`0x3598B`), the proposer offers
`bet + floor(bet × k / 10)` (985), with `k` = `random(10) + 1` for bets under
100 and `random(5) + 1` for 100–199. Accepting makes the proposal the bet
(986, then 987 from the proposer). On a refusal, `random(3)` = 0 keeps the bet
(991 with the original bet, then 992 “All right, coward!”); otherwise
`random(2)` ≠ 0 takes the proposal (988, then 987) and 0 takes
`floor((bet + proposal) / 2)` (989, then 990). Without a haggle the two say
993 and 994. Only after this is the bet cut to `min(gold, 500)`
(`0x35B07–0x35B21`), so 985, 988 and 989 can name more than the player can
stake.

`0x3522B` returns a result code; the settlement (`0x35DFA–0x35F93`) pays and
picks the speaker by it:

| Code | Result                                                  | Returned | Message | Speaker         |
| ---: | ------------------------------------------------------- | -------: | ------: | --------------- |
|    0 | The player beats both opponents                         |       3× |     997 | Second opponent |
|    1 | The first opponent beats both                           |        0 |     998 | First opponent  |
|    2 | The second opponent beats both                          |        0 |     998 | Second opponent |
|    3 | The opponents tie each other above the player           |        0 |     998 | Second opponent |
|    4 | All three tie                                           |       1× |     999 | Second opponent |
|    5 | The player ties the first opponent and beats the second |     1.5× |    1000 | Second opponent |
|    6 | The player ties the second opponent and beats the first |     1.5× |    1000 | First opponent  |

When all three have one pair of the same value, `0x3522B` returns code 2
(`0x35684`). When all three have nothing, no branch writes the result, and it
returns a stale stack word: the hand-label pointer `0xBA54` pushed at
`0x35B62`. As a signed value this is negative, so it settles like code 3.
Either way the player loses instead of getting the stake back. The same
stale word is returned when all three have three of a kind, or all three four
of a kind, and the player ties the second opponent and beats the first: the
branch for code 6 sits behind a `je` taken only on flags just found unequal
(`0x353B1–0x353BF`), so that hand settles as a loss instead of 1.5×; the
mirror case, a tie with the first opponent, gets code 5.

Two pair has two more slips, which change only whose panel shows 998 and who
throws first next round. When both opponents beat the player on the first
pair compared and tie each other on it, the result is code 3 without their
second pairs being compared (`0x35570–0x3558A` → `0x3545D`). When the player
ties the second opponent's first pair, the first opponent's is lower, and the
second opponent's second pair is higher, the result is code 1, the first
opponent, instead of 2 (`0x3561F–0x35624`).

##### Screens

Gambling draws `GRAPH.DAT` record 27 full-screen (`0:0x58B7` with 27,
`0x2D2C4`) between a fade out and in (`0:0x98B1`, `0:0x98A7`). The fade-in
targets the palette already set (`DS:0x9052`), the town's time-of-day
palette, so the picture's colors 3 and 6 are `D361A2` and `F3A261`. The
picture uses only entries 0–7, which are the same in every time slot. The
whole of `DATA1.009` (0x15C0 bytes) is read into a buffer kept at
`DS:0xC786` (`0x2D281–0x2D2B9`): five 32 × 48 cards of 0x300 bytes, then six
24 × 24 dice faces of 0x120 bytes from 0xF00. All are four planes
interleaved per 8 pixels and drawn without a mask (`0:0x3CA`). The menu
(**Black Jack**, **Dice**) opens at column 60, y 104 (`0x2D2D9`).

**Black Jack** (`0x34BC0`): two style-2 windows at column 21, 38 columns by
168, at y 8 and 224 (`0:0x707B`, `0x34C08`, `0x34C2D`). The dealer's
generated face is at (184, 20) and the protagonist's portrait at (184, 236).
The dealer's lines start at (256, 16) between columns 32 and 56
(`0x34C41`–`0x34C57`). Each round clears the tables to color 4: column 22,
36 columns by 64, at y 104 and 320 (`0x343CD`). A card (`0x34426`) is the
picture for card / 13, picture 4 being the back (card ID 52 for the dealer's
hidden card). Its rank (`DS:0xB9C4`) is printed black on cream from the
card's corner (`DS:0xB9DF`). Cards go at column 23 + 5n, at y 112 for the
dealer and 328 for the player (`0x34513`–`0x3452C`, `0x34A0C`, `0x34AC3`).
“Gold Pieces” and “Gold Ingots” (959, 960) are printed at (256, 256) and
(256, 276), and 995 at (256, 300) (`0x3452F`–`0x345A8`). The total (978,
the number in color 2) is printed at column 49, y 300 for the player and
y 80 for the dealer (`0x34A3B`, `0x34B13`). HIT and STAND open at column 65,
y 48 and cannot be canceled (`0x34A79`).

**Dice** (`0x35FF9`, windows `0x34EC5`): three style-2 windows: (16, 0) and
(320, 128), 38 columns by 128, and (16, 256), 58 columns by 144. The faces
are at (32, 16), (544, 144) and (32, 288), and the windows open with nothing
else in them, so 1001 and 1002 are shown without dice strips, numbers or
gold. Each round, before Stakes, the gold lines and 962 “Place yer bet”
(`0x35B76`), clears the text areas
and draws a black strip 25 columns by 36 behind each hand, at (104, 60),
(336, 188) and (104, 332), then prints 1–5 at x 120 + 40n, y 312
(`0x34D81`). The opponents' panels use margins 14–39 and 43–68. The opening
and closing lines start at column 14, y 16 and column 43, y 144 (`0x34E0C`,
`0x34E21`). During the rounds, `0x34E43` first fills a strip 25 columns by
47 with color 7 at y 12 or y 140, then starts the line there. The
hand names print in color 1 at those places, and the player's at
column 14, y 268 (`0x35B3A`, `0x35DCC`). A throw (`0x3576D`) gives each
unheld die `random(6)` and draws it (`0x34F4A`), waiting 20 units after each
die (`0:0x57BE`). From the second throw on, every unheld die is first blacked
out (color 0, 3 columns by 32) and the game waits 20 units before the first
die (`0x35793–0x357CF`). It then sorts the hand, waits 10 units, and draws all five
with “hold” 32 pixels under each held die (`DS:0xBA35`). The dice are at
column 14 or 43 + 5n, at y 64, 192 and 336. Stakes (995) is printed at
(320, 304) and the gold lines at (320, 336) and (320, 356)
(`0x35B83`–`0x35BFC`). After each of the player's throws but the last, 984
“Is this throw final?” is printed at column 16, y 288, then YES/NO
(`0x358A6`). No blanks it (`DS:0xBA3F`) and runs the grid picker
(`FC4:0x43B1`, flags 0x81) over the dice, with hit boxes 112 + 40n to
136 + 40n, y 336–360. Flag 1 lets Esc, 0 or the right button end it, and
flag 0x80 (`DS:0xA56A`) gives it a box cursor instead of the XOR one: four
rectangles in color 4, 2 to 5 pixels outside the chosen box
(`0x1877D–0x187EF`). With flag 2 clear the cursor starts on the first die
(`0x19606`). The picker is called again after every choice
(`0x35913–0x35932`), so the cursor goes back to die 1 each time. Each choice
toggles that die between free and held (`0x34F78`) until Esc. Held dice then become fixed for the rest of the turn (state 2,
`0x35934`).

The lines stay on screen until something clears them. 1001 stays up while
1002 waits with the ▽ (`0x36042–0x36050`); the round's start clears both
(`0x34D81`). The betting talk (`0x3598B`) is said in pairs. 985 goes in the
proposer's panel, then `0x34E43` selects and clears the answerer's (which
held 962) before YES/NO. 986/987, 991/992, 988/987, 989/990 or, with no
proposal, 993/994 then go in the answerer's and the proposer's panels one
after the other. A single wait follows without the ▽ (`FC4:0x3445`,
`0x35B30`). Each opponent's line stays until his throw begins with
`0x34E43` (`0x35D14`, `0x35D57`). The round's result (`0x35DEE–0x35F6B`) is
printed under the winner's hand name, which stays. It starts at column 14,
y 28 with margins 14–59, or column 43, y 156 with margins 43–68, with 16
pixels a line (`DS:0x87F6`). 998 carries its own line break. The gold lines
are then printed again with margins 14–59 (`0x35F98–0x35FEB`), so the
following wait (`0x36060`) puts its ▽ at (288, 380). 1005 is then asked by a
random opponent (`random(2)`, `0x36065`) through `0x34E43`, which erases
his hand name and result line. The other panel keeps its own.

When the game ends, both opponents' panels are filled with color 7 beside
the portraits: column 12, y 8 and column 41, y 136, 27 columns by 112
(`0x34D2A`, `0x34D47`). This removes their dice, holds and hand names.
Below 10 gold (`0x360A6`), this happens before 1003 and 1004, and again on
the way to `0x360CF`. After No to 1005 (`0x360CF`), it happens before
1006–1009, and also when neither line follows; with 1–9 gold left, 1006–1009
can follow 1003 and 1004. The two lines go in the two panels one after the
other, and a single message wait follows (`FC4:0x4638`). The wait's ▽ is
centered between the margins of the second panel, a line below its text.

##### Odds

Monte Carlo runs of the routines above give Dice, played like the opponents,
an expected return of about −0.3% of the bet. Black Jack with a flat bet and
the best simple strategy (stand on hard 14 or more and soft 19 or more)
returns about −16%, but it depends on the first card, which is seen before
betting: about +41% of the bet with an Ace, −1% with a ten-value card, and
−19% to −38% with 2–9. Betting 500 on a first Ace and 10 otherwise wins about
14 gold a round.

##### Messages

Black Jack uses `MESSAGE.DAT` raw 959–983: 963–965 react to the bet (see Black Jack), 966–971
announce the player's wins, 972–977 the dealer's, 978 is the total, and
979–983 open and close the game (980 when the gold falls below 10, 982 and
983 on leaving more than 500 up or down, after 980 too unless the gold is 0;
`0x34C89–0x34D26`). Dice uses raw 984–999 and `MESSAGE2.DAT` raw 0–9
(combined 1000–1009): 1001–1002 open the game, 1003–1004 when the gold falls
below 10, 1005 replays, and 1006–1009 on leaving more than 500 up or down,
after 1003–1004 too unless the gold is 0 (`0x360A6–0x360DE`). These are
called through `push cs; call 0x39336`,
a near call, so `general-message-call-sites.json` (which scans far calls)
does not list them.

### Shipyard command dialogue

The Shipyard main handler begins at `MAIN.EXE 0x329B0`. Before its greeting
and menu, it checks the saved same-day ejection flag and can instead display raw
index 249 and eject the protagonist. The six ordinary commands are
**New Ship**, **Used Ship**, **Repair**, **Sell**, **Remodel**, and **Invest**.
Used Ship is grayed out when all five bytes of the current-port used-ship cache
at slot `0x6E5C` are `0xFF` (`0x32A03–0x32A2E`).

**New Ship** begins at `0x31D16`; model selection begins at `0x31B2E` and hull
selection at `0x31A70`. The preliminary path may refuse because this port
builds no new ships (raw index 251) or reserve storage is full
(raw 377, “Other than the ships sailing with you now, you can only have 30
ships.”); see the ship-exchange rules below. Raw index 252 opens the
eligible ordering path. New and Used Ship share the purchase routine
`0x317FD` (called at `0x31C33` and `0x31EB2`): price and negotiation, payment,
then `0x30C2A`, which writes the bought ship's record and names it. Raw 199
is shown and the name entry (`2DFF:0x2DEA`) repeats until a name is given
(`0x30D9F–0x30DC8`). Only when a ship was traded in (`DS:0xB78C` not
`0xFF`, `0x31A2B`) is the crew shared out again (`0x253B2`) and the Shipyard
redrawn behind a fade (`0x31A49–0x31A64` → `0:0x8D4E`). New Ship then goes
on with raw 257 (`0x31C3D`); a refused offer, or raw 239 when the gold does
not cover the price, ends New Ship instead (`0x31C36–0x31C3A`). Canceling
the offer pad (raw 195) buys at the asked price (`0x31987–0x3199A` →
`0x319EF`). After the model card, the vendor's line for the model (raw
168–192, one per model in the table at `DS:0xB758`) is shown with a wait
before raw 253 (`0x31BAE–0x31BC4`). Its construction sequence is:

| Stage                          | Raw index | Continuation                                                    |
| ------------------------------ | --------: | --------------------------------------------------------------- |
| Model description              |   168–192 | The vendor's line for the model (`DS:0xB758`), with a wait.     |
| Select model                   |       253 | Confirms the chosen model.                                      |
| Select hull material           |       254 | Opens the material list.                                        |
| Confirm current design         |       255 | Follows the displayed ship statistics.                          |
| Confirm calculated price       |       256 | Supplies the quoted ship price; declining can open negotiation. |
| Place order                    |       257 | Payment and the construction order precede capacity allocation. |
| Configure crew bunks           |       258 | Numerical capacity input.                                       |
| Configure gun space            |       259 | Numerical capacity input.                                       |
| Confirm capacity configuration |       260 | Accepts or returns to configuration.                            |
| Construction time              |       262 | Supplies the required number of days.                           |

The normal hull menu starts with Teak, Cedar, and Beech. Oak appears when the
port's Industry reaches 700, and Copper at 900. A Tekkousen gets six rows,
Teak to Steel, whatever the Industry (`0x31A81–0x31A87`); other models get
(Industry − min(500, Industry)) / 200 + 3 rows with no cap (`0x31A8C–0x31AAC`).
Each row is the name at its index in the table at `DS:0xAA0` (Teak, Cedar,
Beech, Oak, Copper, Steel; `FC4:0x19D65`), which runs straight into the
figurehead table at `DS:0xAAC` (an empty name, then Sea Horse onwards), and
the chosen row's index is stored as the material (`0x31AEA`).
The hull is chosen after raw 254 in list type 15 (`FC4:0x5904` with `0x8F`:
column 69, y 128, 7 columns by 6 rows, titled `MENU.DAT` 47 “Material”),
which cannot be canceled: a cancel reopens it at once (`0x31AD6–0x31AE6`).
A NO to raw 255's design returns to raw 254 and the material list, not to
the model list (`0x31B1C–0x31B23`).
The material choice changes durability. The quoted price is handled before the
crew-bunk and gun-space inputs, so those inputs do not determine that quote.
Confirming the quote or an accepted negotiated offer pays for and creates the
order before those capacity inputs, which the shared capacity control
`0x310FF` takes. New Ship clears `DS:0x8E9C` before calling it (`0x31CC5`),
so the bunks input cannot be canceled. The gun-space input goes up to the
model's maximum guns and opens even when that is 0 (`0x311C8–0x311D7`); a
cancel there returns to the bunks input (`0x311DF–0x311E6`), as does a NO to
raw 260. A layout whose cargo space does not hold the ship's load shows raw
20 and ends the control (`0x3121A–0x3122B`), which an order with nothing
aboard never reaches, so a New Ship order always ends with a confirmed
allocation, stored as the ship's limits.
The executable calculates the New Ship quote from the catalog base price, hull
material, and the port's Shipyard Price Index. Its shared negotiation routine
also determines the minimum acceptable offer from the protagonist's Charm.
An assigned Bookkeeper with Accounting reports that minimum exactly; without
Accounting, the recommendation is randomized. See
[Ships](./ships.md#shipyard-prices-and-negotiation) for the integer formulas.

Construction days are calculated from the model's base durability and the
port's Industry, independently of the selected hull and capacity allocation;
see [Ships](./ships.md#construction-time).
Only one construction order can be pending at a port. New Ship normally uses
a free reserve-ship slot, regardless of how many ships are active in the
fleet. If reserve storage is full but an active slot is free, raw message 377
refuses another order; if all ten active-fleet slots and all thirty reserve
slots are occupied, the game is meant to open a ship-exchange route before
model selection. The test reads the first entry of the free-slot list built
by `FC4:0x2F14` (`0x18154`), which puts the reserve's free slots first and the
fleet's after them, and says 377 when that entry is below 10
(`0x31D66–0x31D70`). With no slot free the list gets no entry, and the test
reads whatever an earlier list left in its first word (`DS:0x073A`): the ship
lists (`FC4:0x2E8A`, `0x180CA`) leave a fleet slot there, so 377 is the usual
answer, and the exchange opens only when the last list written was a free
reserve slot. Raw 167 is followed directly by the shared ship-sale sequence,
starting with ship selection at raw 200; there is no separate Yes/No choice
after raw 167, and the model-selection sequence resumes with the picked ship
in `DS:0xB78C` and `DS:0xB78E` (`0x31DC5`). Nothing is sold yet: the ship's
sale value counts toward the price (`0x3186C`), and once the order is paid
the purchase writer replaces it in its slot (`0x30C2A`), keeping its crew and
guns up to the new limits, and New Ship makes that slot the pending order
(status `0x20`, `0x31C71`). Forty is the combined
storage-slot count, not the active-fleet limit: at most ten ships can be active
in the fleet at once.

When **New Ship** is selected at a port with an order pending, raw index 261
reports the days remaining until the vessel is ready. At zero days, raw index
250 announces the ship and raw index 263 asks whether to add it to the fleet.
Declining leaves it docked (raw index 265). Accepting activates it if an active
slot and eligible captain are available. Otherwise raw index 166 identifies a
missing eligible mate when applicable, raw index 167 begins the swap path, and
the shared sale sequence frees a slot before the finished ship is activated.
The count of ships leaves out one still waiting to be collected (`0x180CA`),
although royal aid's ship waits in one of the ten active-fleet slots. With nine
more ships sailing, the search for a free slot then finds none and still goes
on: a used ship is written to slot `0xFF`, over the data of ports 3, 4, 46, and
47 (`0x31642–0x31668`, `0x30C48`), and a captured one past the tenth slot
(`0x15386–0x153AA`).

By the time crew, guns, and cargo are handed over, the two ships have changed
slots, and the old ship is passed as both (`0x31756`, `0x31769–0x31776`). It is
sold with everything aboard. The slots are also closed up first (`0x3175B`), so
with an earlier reserve slot free, another ship can be sold instead.

**Used Ship** begins at `0x31DE9`; its price-negotiation helper begins at
`0x317FD`. Before the stock list, the game checks whether another mate can
captain a ship and whether the fleet has fewer than ten active ships. A full
active fleet requires an exchange even if an extra eligible captain is
available; raw 166 indicates that no eligible mate can captain another ship,
and raw 167 is followed directly by raw 200's ship selector without an extra
Yes/No prompt. Its credit uses the selected ship's
catalog price, hull material, and current Shipyard Price Index, and raises
available gold for the purchase checks. After an exchange, or immediately
when no exchange is needed, the player selects a stock slot, hears the
vendor's line for the model (raw 168–192, with a wait, `0x31E78–0x31E8E`),
confirms the ship at raw 193, and sees its price at raw 194. Declining the
selected ship returns to the stock list. Rejecting the listed price opens raw
195's offer prompt; canceling it buys at the listed price (`0x31987–0x3199A`
→ `0x319EF`), and a Bookkeeper may supply raw 196's estimated minimum. An offer
below the minimum draws `random(5)` at `0x319AE`: a zero (probability 1/5)
shows raw 197, sets save byte `0x0C` bit `0x02` (the same-day Shipyard ejection
flag), and ends the visit; any other result (4/5) shows raw 198 and ends Used
Ship, back at the Shipyard menu (`0x31EB5`). Raw 863 accepts a negotiated
price. Insufficient gold produces raw 239 without buying the ship, which also
ends Used Ship.

Once a price is accepted and affordable, the game deducts gold and creates
the active-fleet ship, then displays raw 199 and asks for a name of at most
eight characters. It marks the purchased stock slot empty when that naming
step completes. Canceling the name input repeats the prompt rather than
undoing the purchase. The selected stock slot matters when the list contains
duplicates.

In a trade-in the new ship takes the old one's slot. The transfer clears the gun
type before copying it from that same slot (`0x31301–0x31310`), so the guns stay
aboard with type 0, which has no [range](naval-battle.md#guns). The old ship's
record is never freed, and once all 40 are in use, the next ship overwrites
record 0 (`0x30C5E–0x30C8D`).

Used Ship feeds the selected model's unmodified catalog base price into the
same index and negotiation routine; its stored hull material does not change
the quote. The five offered slots are generated when the port enters the
three-port stock cache and are stored with that cache in the save. The first
three draw from the port's shipyard model group, and the last two from a
shared Economy-gated model pool. Thus the list need not match the models the
port can currently build. Revisiting a cached port retains its stock; entering
a fourth distinct regular port evicts the least recently visited record, so a later
return regenerates it. A month change alone does not reroll stock. Without
exchanging a ship, the purchased vessel enters the fleet with zero assigned
crew and loaded guns while receiving crew bunks from the ship template and
the model's maximum gun-space allocation. See
[Ships](./ships.md#used-ship-purchase-state).

The same negotiation helper serves New Ship and Used Ship. After the severe
low-offer response, returning to any Shipyard before the next day immediately
shows raw index 249 and ejects the protagonist before the greeting or menu.
The flag persists across saving and loading, but the day-change routine clears
it; see
[Ships](./ships.md#shipyard-prices-and-negotiation).

**Repair** begins at `0x31EE4`. Raw index 204 reports that the selected ship
already needs no work. Otherwise raw index 205 supplies the repair cost and
asks for confirmation; raw 206 follows a refusal, and raw 207 reports
insufficient gold. Completion uses `MESSAGE2.DAT` raw index 47 (combined index
1047), “This ship is in tiptop shape.” After each of these the ship list opens
again (`0x31FDE`); only canceling it ends Repair.

Let `Dmax` and `Dcur` be the ship's maximum and current durability, `Tcur` and
`Pcur` its current tacking and power, and `Tbase` and `Pbase` the model-table
values. The exact quote is:

```text
repair units = Dmax - Dcur - Tcur - Pcur + Tbase + Pbase
repair cost  = 20 × repair units
```

Completion restores durability to `Dmax` and tacking and power to their model
values.

**Sell** begins at `0x31FF1` and uses this guarded sequence:

| Condition or stage            | Raw index | Continuation                                                   |
| ----------------------------- | --------: | -------------------------------------------------------------- |
| No ship                       |         — | Ends the command without a message (`0x31FFC–0x32000`).        |
| Only the flagship exists      |       208 | Refuses the command.                                           |
| Ship selection                |   200–201 | Selects and confirms the ship.                                 |
| Selected ship is the flagship |   209–210 | Requires confirmation and selection of a replacement flagship. |
| Load remains aboard           |       211 | Requires confirmation before discarding it.                    |
| Crew remains aboard           |       212 | Requires confirmation before dismissing them.                  |
| Sale offer                    |       213 | Supplies the price and asks for final confirmation.            |
| Sale declined                 |       214 | Starts Sell again (`0x320AD`).                                 |

Raw 211 is asked whenever the ship's whole load (`0xB08A`: water and food in
tens, lumber, shot and goods) is nonzero (`0x32017–0x32021`), so a ship
carrying only water or food is asked too. Raw 209, 211 and 212 are said
through the First-Mate-first spokesman (`0:0x8F64`, `0x3156E`, `0x32023`,
`0x32056`), and raw 210 in the same window after `0:0x7C8F` clears its text
(`0x31594`).

The prompts come in this order: confirm the chosen ship, confirm any flagship
replacement and select the new flagship, confirm discarding cargo and dismissing
crew when present, then accept or decline raw 213's deterministic sale offer. A
`No` at any guard returns to ship selection without selling. Accepting the final
offer removes the selected ship, adds the quoted gold, and applies the
replacement flagship choice when one was required. Sell then starts again
(`0x320B0–0x320B4` → `0x31FF5`): it counts the ships anew and shows raw 208 once
only the flagship is left, otherwise the ship list. The quoted value uses the
ship's stored hull material and the current Shipyard Price Index; it does not
depend on current durability or crew.

**Remodel** begins at `0x3263D` and opens `Figurehead / Guns / Load Capacity /
Rename`. The menu (`MENU.DAT` 23) is at column 60, y 104 (`0x32657–0x32668`). Figurehead and Guns begin at `0x32344` and `0x32410`; Load Capacity
and Rename begin at `0x324C9` and `0x3259B`.

| Subcommand       | Principal messages | Behavior                                                                                                          |
| ---------------- | -----------------: | ----------------------------------------------------------------------------------------------------------------- |
| Figurehead       |            266–269 | Raw 266 announces a rare selection; raw 267 normally chooses the ship, then the figurehead and price follow.      |
| Guns             |  266, 270–272, 334 | Raw 266 announces a rare selection; raw 270 normally chooses the ship, then gun type, quantity, and price follow. |
| Guns unavailable |   `MESSAGE2` 20–21 | Distinguishes a full gun allocation from a ship model that cannot carry guns.                                     |
| Load Capacity    |            273–274 | Chooses a ship and quotes a fixed capacity-remodel price before opening the capacity controls.                    |
| Rename           |           273, 275 | Chooses a ship and opens the name-entry control.                                                                  |

Paid remodels use raw index 207 when on-hand gold is insufficient. Each
subcommand owns its ship-selection loop: Figurehead, Guns and Load Capacity
open their ship list again after each remodel or refusal (`0x323EA`,
`0x324A3`, `0x32573`), and only canceling it returns to the Remodel menu;
canceling Remodel returns to the main Shipyard menu.
Load Capacity quotes one tenth of the selected model's listed base price. It
checks available gold before the capacity controls, but deducts the price only
after a completed configuration; canceling the controls leaves the gold and
ship allocation unchanged. See [Ships](./ships.md#load-capacity-remodeling).
The controls accept crew bunks from the model's minimum through maximum crew
and gun spaces from zero through the model's maximum guns. The remaining model
capacity becomes cargo space. If carried provisions and goods exceed that
space, raw message 20 rejects the configuration and ends the controls without
a change or a charge (`0x3121A–0x3122B`), back at the ship list.
The normal Figurehead list has up to eight choices based on port Economy, and
the normal Guns list has up to six based on both Economy and Industry. The
“great selection” line is shown only when a qualifying rare roll expands one
of these lists; it is not the ordinary Figurehead greeting. A figurehead's
price is 500 times the square of its one-based menu position;
see [Ships](./ships.md#figureheads-and-guns).

**Invest** begins at `0x328A4`. It applies the same 50,000 cap and message
thresholds as Market Invest, but tests and changes the Shipyard
accumulated-investment word at metadata `+0x08`.
Its internal recalculation helpers begin at `0x3269F` and `0x327C3`; those are
not separately selectable commands.

### Guild command dialogue

The Guild main handler begins at `MAIN.EXE 0x332E3`. It displays raw index 85,
“What do you want?”, and opens **Job Assignment** and **Country
Info**. Both commands return to this menu; leaving the menu returns outside
without a farewell.

**Job Assignment** begins at `0x32E70`. When the shared story script is idle, its
ordinary Guild-entry route prepares three selectable rows. Each row contains
one of the five common assignment families:

| Stored selector | Menu label      | Section 0 subsection |
| --------------: | --------------- | -------------------: |
|               0 | Transport Goods |                    1 |
|               1 | Buy Goods       |                    2 |
|               2 | Deliver Letter  |                    3 |
|               3 | Defeat Pirates  |                    4 |
|               4 | Collect Debt    |                    5 |

At ports 0–41, the idle shared route independently applies `random(5)` to
each row. Duplicate labels are therefore valid. At ports 42 and above, all
three rows are **Deliver Letter**. The route also prepares the corresponding
destination and offer state before the executable displays the list.

Selecting a row stores `selector + 1` as the subsection of shared section 0,
copies the row's RNG checkpoint into shared variable 8, and dispatches SNR0
with the current port and Guild qualifier `0x06`. The Old
Guild Worker then makes the mission-specific offer. Rejecting it leaves the
shared story script idle and returns to the same three-row list. Accepting changes
the shared section and returns to the Guild's main menu. Canceling the list
also returns to the main menu.

If a common assignment is already active (shared variable 6 below 6), **Job
Assignment** does not open a new list. At the assignment's port, stored in
shared variable 16, raw index 931 says, “Did you forget that you're on a
mission for someone in this port?” Elsewhere, raw index 338 names that port:
“Aren't you supposed to be on a mission for someone in %s?”

During a royal mission the Guild-clue handler at `0x32D25–0x32E68` answers
instead. Outside the special treasure search (shared variable 6 = 11), or when
the treasure or its map (item ID − 10) is already carried, raw index 595 asks,
“Aren't you on a royal mission?” Otherwise the handler uses a hint port in
shared variable 16, drawn once with `random(42)`:

- Away from the hint port, raw index 598 says which port's Guild may help, and
  raw index 600 adds “You'll find %s around” with the port's coordinates in
  whole degrees. The formatter at `0x2B08C` converts map coordinates like the
  cartographer's Locate but truncates instead of rounding: Venice, at map
  coordinates (258, 318), gives “You'll find Venice around 45°N 13°E.”
- At the hint port, raw indices 596 and 597 name a sailor who knows about the
  treasure. The sailor is drawn once from sailors 79–119 and stored in shared
  variable 17.

When no shared mission is active but a royal invitation is armed (shared flags
16 and 17), the Guild mentions it instead of listing jobs: raw indices 410–413
name the ruler of Portugal, Spain, the Ottoman Empire, or England, and raw
index 932 names the Governor-General of Italy or Holland. A pirate (nation
6) gets the job list instead (`0x32EF9–0x32F00`).

The assignment families, deadlines, rewards, progress interactions, and
failure effects are documented in
[the shared-story-script overview](storylines/common-quests-and-royal-missions.md).

**Country Info** begins at `0x331DE`. It asks which country to inspect with
raw index 162 and offers Portugal, Spain, Turkey, England, Italy, and Holland
(the names at `DS:0xA2C`) in a menu at column 60, y 104 (`0x331EE–0x331FA`);
Piracy is not selectable. After a country is selected, raw index 86 asks for
100 gold. Refusing produces raw index 87, “Huh, you'll regret it later.” If
the player has fewer than 100 gold, raw index 163 says, “Sorry, no gold, no
information!” Otherwise exactly 100 gold is deducted.

The status screen rendered by `0x32F9D–0x331DB` contains:

- the selected nation's cached **Profit**, from nation-record word `+0x00`;
- the protagonist's displayed Friendship with that nation, stored value minus
  100;
- that nation's directed Relations with the other five selectable nations,
  each stored value minus 30; and
- alliance and blockade markers from the corresponding status bytes.

It is written on the parchment (`FC4:0xB592`: `GRAPH.DAT` record 22 at
(104, 136), drawn without saving what is under it), all of it in color 0
on an opaque background of color 7: `0x32FAE` prints `ESC C0 ESC B7`
(`DS:0xB8C0`) first, and nothing later changes the background. At column 18, y 144,
combined raw 1368 puts “Profit” and “Friendship” in color 1 on one line,
Profit as `%5d` between them, and the Friendship follows seven columns wide:
a negative value is printed in color 2 with its minus sign (`DS:0xB8C7`–
`0xB8F6`). Raw 1369, “Relations”, is at column 27 and raw 1370,
“Alliance/Blockade”, at column 38, both y 176 in color 1. The other five
nations follow from column 18, y 192, 16 pixels a row: `%-8s  ` (`DS:0xB8FD`)
with the name, the Relation five columns wide, negative ones in color 2
(`DS:0xB904`–`0xB92F`), then a plain “A” at column 42 for status bit `0x20`
(alliance) and a “B” at column 51 for bit `0x10` (blockade); both can
appear. There is no wait of its own: the vendor's two comments follow at
once, each with the message wait, while the parchment stays up
(`0x33260–0x332DA`), and the Guild's loop restores the screen afterwards
(`FC4:0xB5B6`, `0x33345`).

After the screen, the Guild describes the nation's cached target:

| Target field | Raw index     | Message                                                     |
| -----------: | ------------- | ----------------------------------------------------------- |
|          0–5 | 88            | “It seems [selected nation] is out to get [target nation].” |
|            6 | combined 1367 | “It seems [selected nation] is cracking down on pirates.”   |
|         7–FF | 853           | “Watch out for [selected nation]. They're out to get you.”  |

It then always resolves nation-record byte `+0x04` as a port and says (raw 89),
“A merchant
fleet is going to [port].” Profit, the target, and the merchant-fleet
destination are cached national state. Their monthly refresh is documented in
[sphere-of-influence.md](sphere-of-influence.md#monthly-guild-refresh) and
[friendship.md](friendship.md#guild-intelligence); buying the report does not
recalculate them.

### Palace command dialogue

The Palace handler begins at `MAIN.EXE 0x309A4`. After the admission greeting
has been acknowledged, it opens **Meet Ruler**, **Defect**, **Gold**, and
**Ship**. A fifth stored label, **Secret Call**, is never shown
([Leftovers](leftovers.md#evidence-menudat)). The ruler is selected from the nation controlling
the capital being visited; this ordinary location-based selection is separate
from the ruler variables used by diplomatic-mission dialogue. Its portrait and
name come from 24-byte named-character record `10 + controller` at slot
`0x19C2` (`0x309B0`): Manuel I, Carlos I, Suleiman II, Henry VIII, and the
Italian and Dutch Governor-Generals in the initial save. The Gold and Ship aid
lines keep the Palace image rather than the ruler portrait.

**Meet Ruler** begins at `0x3044A`. It first gives shared and protagonist story
routes an opportunity to handle the audience. When the protagonist's or the
shared context `0x15` route returns `F8`, Meet Ruler ends there (`0x30491`,
`0x304A2`); otherwise a second menu opens, `MENU.DAT` 55 at column 30, y 104
(`0x304DE–0x304E6`, the only building menu at that column), with no ruler on
screen yet. **Letter of Marque** is grayed out at a foreign Palace (mask
`DS:0xA554` = 2 when the capital's cached nation differs from the
protagonist's, `0x304BA–0x304D4`). The screen is restored before the menu and
after each command (`FC4:0xB5B6`, `0x304A6`, `0x3050E`).

The ruler speaks from a wide panel at the bottom (`0:0x7B81` → `0xD181`): a
frame at column 12, y 288, 47 columns by 104 (`0xC67B`, drawn without saving
what is under it), the portrait from the named record's word `+0x14` at
column 14, y 300 (`0xCFFE`), and `|%s|` with the ruler's name at column 23,
y 296. Every ruler line between `0x2FD00` and `0x30900` goes through
`0:0x7CC9` (`0xD2C9`), which clears columns 22–57 from y 320 for 64 rows and
prints between columns 23 and 56, y 320 to 384; the text stays after its
wait. Vendor lines (`0:0x8D95`) and crew lines (`0:0x8F3F`) keep their own
windows.

- **Sphere of Influence** (`0x3013C`) opens with combined raw 1073, “Welcome,
  %s %s.” (title and last name). If exactly one port shares the current
  port's controller it ends with combined raw 1048 (“We're not allied with any
  ports in the world, just our capital city.”); otherwise raw 453 is followed
  by raw 883 with the allied-port count and a region chooser that repeats
  until canceled, and raw 454 closes the report. The chooser is list type 20
  (`FC4:0x5904` with `0x94`, eight rows: column 61, y 112, 15 columns by 8,
  titled `MENU.DAT` 47 “Region”, `0x2FD5E–0x2FD75`). The port table is
  written on the parchment (`FC4:0xB592`, `GRAPH.DAT` record 22 at (104,
  136)): raw 475 at column 32, y 144, and rows `%-16s   %3d%%     %4d    %4d`
  (`DS:0xB6B2`) at column 15 from y 160, 16 pixels apart. After seven rows,
  unless the seventh is port 99, the message wait runs and the next row
  starts a fresh parchment; the last page stays up through the verdict. For the chosen region it
  lists every regular port whose cached controlling nation matches the
  Palace's own, seven per page under the header raw 475, “Support Industry
  Economy”: the port's name, its Support for that cached nation, its
  Industry, and its Economy (`0x2FD8D`). With no such port it names the
  region in raw 455 instead, over an empty parchment. It then shows the
  region's economic-power rating, raw 457, the region and ` is %u.`
  (`DS:0xB6D3`), or, when the region's supply line is inactive, raw 1416
  (“No one has sailed to the”, for the New World, the Middle East and the Far
  East) or raw 456, the region and raw 1415, “recently.” (`0x2FEE8`,
  `0x300B6–0x300E4`). Because the list follows the cached index rather
  than Support, a port can appear with less than 75% Support until the next
  midnight refreshes it ([Cached allegiance](sphere-of-influence.md#cached-allegiance)). A capital
  is included in the nation's worldwide count even when no overseas allied
  port exists. The underlying economic-power calculation is documented in
  [sphere-of-influence.md](sphere-of-influence.md).
- **Letter of Marque** (`0x301A7`) is refused if the protagonist already
  carries that nation's letter. Otherwise it requires at least 1,000 Piracy
  Fame and Piracy Fame no lower than either Trade or Adventure Fame. Raw 866,
  “Would you like a letter of marque?”, is only acknowledged: there is no
  YES/NO (`0x3022C–0x30236`). Raw 867 or 868 then refuses, each its own
  line; otherwise raw 869 and the ruler's raw 870 and 871 grant the
  nation-specific letter-of-marque item.
- **Tax Free Permit** (`0x302B3`) is for the nation of the capital's cached
  allegiance: the permit item is `0x23` plus the low three bits of the
  capital's display-record byte `+0x13` (`0x302C7–0x302D8`). It is refused
  with raw 872 if the protagonist already carries that permit, and with raw
  865 when no inventory slot is free. Otherwise raw 873 explains that permits
  renew in April and October, raw 874 warns when the zero-based month modulo
  6 is below 3 (the last three months of a period, `0x3034A–0x30362`), and
  raw 875 asks for confirmation. Its price is `10,000 × permit units`
  (`0x303AF–0x303E3`):

  ```text
  own nation (capital's cached nation = protagonist's affiliation nibble):
      units = 7 − rank   if rank < 6
      units = 0          if rank >= 6
  foreign capital:
      units = 11 − rank
  ```

  So at home a Viscount, Earl, Marquis, or Duke (ranks 6–9) pays nothing,
  and the lowest foreign price is a Duke's 20,000 (a Marquis pays 30,000).
  With 0 units the price prompt (raw 877, “It will cost you %d0000 gold
  pieces.”) and the payment are skipped (`0x303E5–0x303E7`). Otherwise
  declining ends the request, and gold below the price gives raw 878,
  “Commodore, we don't have enough money” (`0x303FE–0x30413`); the price is
  deducted at `0x3041E–0x30429`. A successful purchase grants the
  nation-specific permit item for the current half-year period. The
  period ends with the month-end routine for March and September
  (`0x1CA0E`, called from `0x1E175`, which tests that the zero-based month
  modulo 6 is 2). After swapping the wind table it empties every inventory
  slot holding items `0x23`–`0x28` (`0x1CA6C–0x1CA87`), so every permit,
  including one bought at an Item Shop, disappears then.

The two document requests scan the twenty item slots first (`0x301D5`,
`0x302E1`). Finding the nation's item ends the request at once with raw 864
or 872; with no empty slot the Bookkeeper-first spokesman refuses with raw
865. Every empty slot met in the scan replaces the one noted before it, so a
granted letter or permit goes into the last empty slot of the twenty.

**Defect** begins at `0x3051D`. In the ruler's panel raw 458 waits for a
key before the YES/NO (`0x30543–0x30548`); NO gives raw 459, YES raw 460
before the changes. It changes the affiliation nibble of sailor `+0x29`,
writes the current port into the player fleet's home-port byte `+0x26`
(`0x305BC–0x305C3`), turns the new nation's target `+0x02` from 7 (the
player) to 6 (`0x305DC–0x305E2`), and updates personal Friendship: the old
nation loses 30 when it has at least 30, and the new nation's becomes
`max(100, min(200, f + 10))` (`0x30609–0x30621`). Its menu predicate and
the Friendship changes are covered under
[Defection](friendship.md#defection).

Royal aid builds up each month (`0x1DB6C`, part of the monthly national
update). For each nation, let `X = rank × that nation's Guild Profit`, using
the protagonist's rank and the nation record's word `+0x00`:

- with the protagonist's stored Friendship toward the nation at 130 or more
  (displayed +30), gold aid `+0x05` rises by `trunc(X / 3000)`, capped at 100
  (thousands of gold); `+0x06` rises by `trunc(X / 1000)`, capped at 100,
  though nothing reads it; the ship type `+0x07` is set to
  `min(trunc(X / 4000), 7)`; and the ship count `+0x08` rises by
  `min(trunc(X / 4000), 10)`;
- with Friendship below 70 (displayed −30), all four are reset: 0, 0, `0xFF`,
  and 0;
- in between they are left unchanged.

`X` is a signed product (`imul`, `0x1DB9B`), and each byte is updated as a
byte: `+0x05` and `+0x06` add the quotient's low byte, wrapping past 255,
before the cap of 100 is applied (`0x1DBB1–0x1DBC1`, `0x1DBD5–0x1DBE5`), so a
large monthly gain can leave less aid than before. The ship count `+0x08` has
no cap and wraps past 255 (`0x1DC12`). A protagonist with No Rank therefore
accrues nothing. Defect clears the new
nation's `+0x05` to `+0x07` to 0 but leaves its ship count (`0x305E8–0x305EE`).

**Gold** begins at `0x3063A`. It is royal aid, not a contribution. The current
nation record holds an aid amount in thousands of gold pieces. A zero amount
produces, “His Majesty thinks you can make it on your own this time.” Otherwise
the ruler awards `1,000 × aid amount` and clears the stored amount so it cannot
be collected twice. If that award would take on-hand gold above 600,000,000,
the command refuses it instead.

**Ship** begins at `0x306C2` and likewise consumes a ship type cached in the
current nation record. The ship is the ship-instance template `0x28 + type`
(`0x3074D`), so the type byte `+0x07` picks one of the eight smallest models:

| Type | Needed `X = rank × Guild Profit` (monthly accrual above) | Ship             |
| ---: | -------------------------------------------------------- | ---------------- |
|    0 | below 4,000                                              | Balsa            |
|    1 | 4,000–7,999                                              | Hansa Cog        |
|    2 | 8,000–11,999                                             | Dhow             |
|    3 | 12,000–15,999                                            | Buss             |
|    4 | 16,000–19,999                                            | Tallette         |
|    5 | 20,000–23,999                                            | Caravela Latina  |
|    6 | 24,000–27,999                                            | Caravela Redonda |
|    7 | 28,000 or more                                           | Brigantine       |

The type is rewritten each month from that month's `X`, so the ship given is
the one for the latest month, while the count adds up. Since the count only
grows by `floor(X / 4000)`, a month with `X` below 4,000 adds no ships; a
Balsa is given only when such a month (after a loss of rank, say) or Defect,
which sets the type to 0 without clearing the count, leaves ships still
pending. It refuses when no ship aid is pending or when the fleet
and ship-instance lists cannot accept another vessel, and also requires an
eligible mate to captain it. A ship of the aid already waiting at this port
gets the same raw 461 as no aid (`0x30720–0x3073F`). Otherwise raw 464 names
the model, and the pending-ship routine `0x3804B`, which no other command
calls, creates it as a finished construction order at this port: the first
free active-fleet slot gets status `0x20` (pending), durability
`floor(9 × base durability / 10)` and the model's tacking and power, the
supply record's captain byte is the port with bit `0x80`, and the port's
construction days are set to 0 (`0x380DC–0x3818A`). The command then
decrements the cached aid count, lets the player name the ship, and directs
the player to the Shipyard (raw 463), where New Ship hands it over (raw 250
and 263, above). The naming (file `0x307BF`) prints message
555, “Name your ship.”, in the vendor's window (`0:0x8D95`), then opens the
name entry with its fixed “Ship name?” prompt (`2DFF:0x2F40` with dx 8,
`DS:0xBB12`) and keyboard (`2DFF:0x2DEA`), and afterwards prints message 552
in the vendor's window and waits. Repeating the command can therefore collect
only as many ships as the nation record contains.

Gold and Ship are disabled at a foreign Palace. They are benefits of the
protagonist's current nation, whereas Defect is available only at a qualifying
foreign Palace. Royal-invitation and active-royal-mission state can further
disable Defect. Although **Secret Call** is the fifth label stored in the menu
record, the ordinary Palace loop supplies only four selectable entries and its
dispatch table contains only the first four command handlers. The apparent
fifth command is therefore not an ordinary repeatable service. A separate
post-command hook (`0x30B54–0x30B6E`) ends the game the first time a Palace
command finishes with the protagonist a Duke: it offers a save to continue as
a Duke, then plays the protagonist's ending
([The Duke ending](leftovers.md#the-duke-ending)).

### Collector and cartographer dialogue

The special-residence dispatcher at `0x342C7` resolves the current port's
ordinary occupant before calling a collector, cartographer, or skill-teacher
handler. Story occupants are supplied by earlier story script routes. All of them
share the same residence portrait, but their commands and state are separate.

A collector opens **Contract**, **Discovery**, and **Rumor** through the main
handler at `0x339AA`:

- **Contract** (`0x335FC`) asks the player to sell discoveries exclusively to
  that collector. Accepting clears the active bit on every other collector
  contract and activates the current one.
- **Discovery** (`0x3365A`) lists discoveries that have been found but not
  previously reported or given to a ruler. Selecting one pays gold, awards
  Adventure Fame, and marks it consumed. The exact difficulty formula and the
  five collectors' payment percentages are documented in
  [adventure-fame.md](fame/adventure-fame.md#collectors-and-gold-percentages).
  If no eligible discovery exists, the collector answers with raw 484 and
  combined raw 1078 and returns to the residence menu.
- **Rumor** (`0x3384A`) either reports that there is nothing new or gives an
  approximate latitude and longitude for an undiscovered village. The result
  is generated from the discovery state, protagonist Luck, and the general
  gameplay RNG; it does not reveal or consume the discovery.

The mutable discovery table begins at save-slot-relative `0x6E74` and contains
100 seven-byte records. The ordinary Discovery list accepts a record only when
flag bit `0x80` is clear, `0x20` is set, and consumed bit `0x10` is clear.
Completing the sale sets `0x10`. With `q = floor(difficulty / 25)`, the
collector's reaction is raw `486 + q` (`0x3374E`), whose two `%s` are an
article and the discovery name, followed by combined raw `1081 + q` with the
gold paid. The article is empty for the 19 discovery IDs listed at
`DS:0xB3B2` (0, 5, 8, 9, 16, 17, 21, 22, 23, 25, 26, 28, 33, 40, 44, 60, 72, 77,
89); otherwise it is “The ” when `q = 0` and “the ” above that. Difficulty 100
also uses its separate 1,500-Fame and 100,000-base-gold reward.

Rumor (`0x3384A–0x339A9`) instead takes the first of discovery records 0–49
with both `0x80` and `0x40` clear; with none it answers raw 491. It then
draws `random(80)`. If the draw is at most the protagonist's Luck, the
coordinates are the record's own, computed as for Locate but rounded down to
a multiple of 5 with no random step:

```text
shown lon = trunc(trunc(lon / 6) / 5) × 5
shown lat = trunc(trunc(|d| × 8 / 57) / 5) × 5
```

Otherwise they are invented (`0x338B1–0x33902`): `a = random(72)` gives
longitude `|a − 36| × 5`, west when `a` is 36 or more, and `b = random(27)`
gives latitude `|b − 10| × 5`. The hemisphere test compares `b` with 50, so
an invented rumor is always south. The answer is raw 383, “Come to think of
it...”, then raw 492 with the hemisphere letters from `MENU.DAT` entry 48. A
rumor is therefore true with probability `min(Luck + 1, 80) / 80`.

A cartographer opens **Contract**, **Learn Skills**, **Report**, and **Locate**
through the main handler at `0x33F17`:

- **Contract** (`0x33A70`) says raw 495, then requires Cartography (raw 496
  without it). Raw 497 is shown with a wait and raw 447, “But you can't sell
  the information elsewhere, OK?”, asks YES/NO (`0x33A9D–0x33ABD`); a NO gets
  raw 499. Accepting clears the active bit on the other cartographer records,
  activates the current cartographer, says raw 500, and resets the
  unreported-chart-cell counter.
- **Learn Skills** (`0x33B02`) teaches Cartography only when all three required
  abilities—Seamanship, Knowledge, and Intuition—are at least 75. The lesson
  price is meant to be
  `min(60,000, 100 × (floor(5,000 / (floor(Charm / 5) + 1)) + 200))` gold, but
  the multiplication by 100 is a 16-bit `imul` whose low word alone goes to
  the unsigned min (`0x33B99–0x33B9E`), so the product is cut to 16 bits
  first. With Charm 5–49 the price comes out lower and uneven: 7,856 at
  Charm 5–9, 55,528 at 10–14, 13,928 at 15–19, 54,464 at 20–24, 37,764 at
  25–29, 25,864 at 30–34, 16,964 at 35–39, 9,964 at 40–44 and 4,464 at 45–49.
  Payment sets Cartography skill bit `0x08`.
- **Report** (`0x33BFA`) refuses when there are no newly charted cells, with
  raw 506 and then raw 583. Otherwise it pays for every unreported cell,
  awards Adventure Fame, and resets that counter. Once the charted-cell count
  (`DS:0x1192`) is 3,300 or more, it first opens a window with `GRAPH.DAT`
  record 63, says raw 507, and then charts the whole map: every row of the
  bitmap at `DS:0x0F6C` is set to all 90 columns (`0x33C2A–0x33C98`). Raw 508
  and raw 582 with the payment follow either way, and raw 509 only below
  3,300 cells (`0x33C9A–0x33CFF`). All five cartographers pay 80 gold and 5
  Fame per cell.
- **Locate** (`0x33D59`) shows raw 785 and asks raw combined 1419, “Is it
  okay?” Declining ends silently. It then requires more than 20,000 gold
  (otherwise raw 239) and scans the inventory for items 80–88. One map is used
  without a prompt; several show raw 335 and a chooser in inventory order,
  whose cancel shows combined raw 1421 without charge. The fee of 20,000 is
  then deducted, raw 786 and raw 783 are shown, and the location is appended.
  Analysis does not consume the map.

Locate's location comes from the map item's byte `+0x14`, a discovery index,
and that discovery record's signed X and Y words:

```text
lon = (X + 1981) mod 2160; east unless lon > 1080, then lon = 2160 - lon (west)
d = 640 - Y; north when d >= 0, otherwise south
lat degrees = trunc(|d| * 8 / 57); lon degrees = trunc(lon / 6)
shown lon = (trunc(lon degrees / 5) + random(2)) * 5   (first draw)
shown lat = (trunc(lat degrees / 5) + random(2)) * 5   (second draw)
```

The text is raw 126/127 (`\n%d@N`/`\n%d@S`) with the latitude, a space, raw
128/129 (`%d@E`/`%d@W`) with the longitude, another space, and `.`; for Lisbon's
area (120, 358) the unrounded values are 39°N 9°W, displayed as 35 or 40 and 5
or 10. The map's discovery link belongs to the current game state: a treasure
map sold during the royal special search points at the treasure's discovery
record. For example, a Map of Pot linked to discovery 0 at (168, 270) gives
51°N 1°W unrounded and is displayed as 50 or 55 and 0 or 5. The menu enables
Locate for items 80–89, but the handler counts only 80–88: with only the Old
Map (89) it still charges 20,000 and analyzes item `0xFF`. That item's link
byte lies at `DS:0x9556`, beyond the item table; nothing writes it and it is 0
in the executable image, so the result is always discovery 0.

The Old Map is not otherwise usable. No story script or executable path
places item 89 or its treasure, the Treasure Chest (99), in the inventory; the
only reference to item 89 is the menu test above. The royal special search
chooses its treasure from items 90–96 only. A new game hides the Treasure
Chest in a random unselected record, like the other nine treasures
(`0x1B9ED–0x1BA30`; [Discovery flags](at-sea.md#discovery-flags)), but it
can't be dug up because its map is never sold. Its `ITEM.MES` description is
the placeholder “Reserve”, shared with the Telescope, the
Pardon, and several unnamed item slots.

Contract state controls the personalized greeting and command mask. An active
contract changes “May I help you?” to the honorific greeting. At a collector
(`0x33A07`) an active contract grays out Contract, and an inactive one grays
out Discovery and Rumor. At a cartographer (`0x33F98`) an active contract
grays out Contract and an inactive one Report; Learn Skills is grayed out once
Cartography is known, Locate without any item 80–89, and Report after one use
during the visit.

Professor Juliano's Naples residence (`0x34030`) offers Celestial Navigation,
and Dr. Wolf's Hamburg residence (`0x3418C`) offers Gunnery. Both test the
skill, then three abilities in turn, then quote the Cartography lesson price,
16-bit cut included (`0x340EB–0x3410A`, `0x3422C–0x3424B`), but their lines
differ:

- **Juliano** says raw 750 with a wait and asks raw 1420, “So you want to
  learn celestial navigation.” With the skill (bit `0x10`) he says raw 751; an
  ability below its level gets raw 752 with the ability's name from the table
  at `DS:0x0A52`, then raw 1079 with the level. Otherwise raw 503 states the
  price; too little gold gets raw 504, and raw 505 asks before the payment.
  Every way out, the lesson included, ends with raw 753 (`0x3414B`).
- **Wolf** asks raw 743. With the skill (bit `0x04`) he says raw 744; an
  ability below its level gets raw 745 with its name, then raw 1080 with the
  level. Otherwise raw 567 asks with the price, and too little gold gets raw
  747. Every way out ends with raw 749 (`0x34286`); after a lesson raw 749
  comes before the payment (`0x34297–0x342B4`).

The abilities and levels come from the tables at `DS:0xB9AA` and `DS:0xB9AE`
and the levels each handler stores on its stack (`0x34037–0x34040`,
`0x34193–0x3419B`), tested in this order:

| Teacher           | Skill taught         | Required abilities                        |
| ----------------- | -------------------- | ----------------------------------------- |
| Professor Juliano | Celestial Navigation | Seamanship 70, Knowledge 80, Intuition 70 |
| Dr. Wolf          | Gunnery              | Leadership 75, Knowledge 65, Courage 80   |

The other ID 7 locations are story residences. They do not expose a standing
business menu: an applicable story script route supplies the named occupant's
conversation, while the ordinary fallback says, “Commodore, this building is
locked.”

Some commands lead to another menu. `Moor`, for example, opens `Store`,
`Commission`, and `Exchange`; `Remodel` opens `Figurehead`, `Guns`,
`Load Capacity`, and `Rename`. The Pub's `Meet` and `Waitress` commands likewise
open character-specific submenus.

Building entry and menu commands are separate dispatch points:

- Transport Goods delivery runs as the destination Market is entered, before
  the ordinary menu. Complete delivery then exposes the menu; partial delivery
  suppresses it and returns the player outside.
- A Guild first shows its ordinary greeting and main menu. Assignment dialogue
  begins only after `Job Assignment` and a listed job are selected. Accepting
  returns to the main menu, whereas rejecting returns to the job list.
- Royal-mission progress at a Palace is evaluated through `Meet Ruler`, not by
  entry alone. A hostile Palace reception is an earlier entry check and can
  eject the player before the menu or audience action becomes available.

The command-to-story-script mapping is narrower than the visible menus suggest.
After a job is chosen, `Job Assignment` invokes shared story script context
`current port + 0x06`, reusing the Guild qualifier. `Treat` invokes no story script
route; its invitation behavior is implemented directly in the executable.
`Meet Ruler` dispatches shared Palace context `0x05`, followed by protagonist
and shared audience context `0x15`. No other menu command has a story script
matcher or dispatcher call site.

For the ordinary buildings eligible for hostile-country encounters, story script
entry hooks run first. The dispatcher calls shared and protagonist story script
matching at `MAIN.EXE 0x20A1C–0x20A4C`, evaluates their returned menu-control
values, and reaches the hostile path at `0x20A70` only if interaction may
continue. An `F8` result therefore normally prevents the later hostile check.
A non-ejecting story route does not: it can be followed by either a hostile
confrontation or the ordinary greeting and menu, depending on the random
gates. The Lodge is an explicit exception: its branch at `0x20A61` continues
into hostile processing even after `F8`.

In an eligible building where the stored Friendship with the port's nation
is below 80, the confrontation follows only when `random(3)` is 0 and
`random(100)` is above that Friendship plus 20 (`0x20AB0–0x20ADB`). When
either roll fails, the First-Mate-first spokesman (`0:0x8F64`) says raw 838,
“Commodore, be careful. This is a %s port.”, with the nation's name, and the
building then opens normally (`0x20AE0–0x20B00`). The confrontation
(`0x20837–0x20925`) runs in this order: raw 839 from the same spokesman,
raw 840 in the building's window (`0:0x8D95`) with the protagonist's last
name (sailor `+0x09`), then the protagonist's window opens (`0:0x7C27`) and
the escape is rolled. When caught, the protagonist says raw 841 and the building's window
raw 845 (`0x208A7–0x208C2`); on an escape, the protagonist says raw 842 and
the First-Mate-first spokesman raw 843 (`0x208FD–0x20925`).

The Palace's **Defect** entry is enabled only at a foreign capital and only
when no royal invitation, offer, or accepted royal mission is active. Its
complete predicate is documented under
[Defection](friendship.md#when-the-command-is-available).

The Palace's initial admission check is separate from its menu mask. After the
Palace-specific hostile-reception check, a character with a title, or one
affiliated with the Pirates, is always admitted. An untitled character of any
other nation is admitted only at a Palace of their own nation while shared
flag 17 (an armed royal invitation) or 18 (an offer in progress) is set; a
foreign capital always refuses them, and so does their own capital without
one of those flags. The
check occupies `MAIN.EXE 0x30A1B–0x30A68`; rejection begins at `0x30A5C`.

### Crew spokesmen

Some building lines are spoken by a mate chosen at `MAIN.EXE 0:8ED9`. It
walks a duty preference list; for each duty it scans the 30-entry mate roster
at slot `0x1D85` and takes the first mate whose sailor duty byte `+0x26`
matches. Without a match the last nonempty roster entry speaks, and an empty
roster selects no mate portrait.

| Helper   | Duty order    | Raw lines                                             |
| -------- | ------------- | ----------------------------------------------------- |
| `0:8F3F` | 4, 3, 5, 2, 6 | 21–25, 28, 100, 147, 207, 864, 865, 872, 878          |
| `0:8F64` | 3, 4, 5, 2, 6 | 26, 29–32, 39, 57–61, 121–123, 209–212, 279, 285, 933 |

Duty 3 is the First Mate, 4 the Bookkeeper, and 5 the Chief Navigator. Raw 33 and 48 are spoken by
the protagonist.

### Fades

`0:0x8D4E` (file `0xE34E`) draws a building's screen behind a fade: it fades
the palette to black (`0xEEB1`, the near entry of `0:0x98B1`), draws the
background (`0xE28F`) and the vendor picture at (104, 16) (`0:0xAEB7`,
`GRAPH.DAT` record building + 6, 20 for a Mosque), and fades back in
(`0xEEA7`). Entering a building calls it before the building's music and the
story routes (`0x209F7`, `0x20A08`, `0x20A21`). A Pub's or a Palace's track
is asked for right after it (`0x20A0E`), and the game stays on the
building's screen, with no window yet, until the port's track has faded out
([Music](music.md#where-the-wait-falls)). It is called again on the way
back from screens that replace the view: leaving Supply (`0x2DD55`) and Moor
(`0x2E3AE`), a declined or failed departure (`0x2D814`), and naming a
purchased ship (`0x31798`, `0x31A64`, after the naming screen `0x253B2`); and
after a story script duel (`0x37ED2`). Leaving a building has no fade: the town is
drawn again (`0x20418`) and the town loop's fade-in (`0x2049B`) goes to the
palette already showing. The port's track is asked for before the town is
drawn (`0x20B22`, `0x20B27`), so when another track is playing, the
building's screen stays, with the pointer off, until that track has faded
out. Gambling fades out and in around its own picture
(`0x2D2BC`, `0x2D2CC`) and around the return to the Pub (`0x2D30F`–`0x2D327`).
Story script opcodes do not fade: `C4` only closes the panels (`0x378AD`), and
the interpreter's only palette call besides `E8`'s redraw is `F4`'s ending
(`0x38ED2`).

The Harbor's, Market's and other handlers' calls to `0:0x98A7` right after
`0:0x97BC` (`0x2B403`, `0x2D524`, `0x2E2F6`, `0x329C1`, `0x32A9E`) are
palette changes, not fades from black: `0:0x97BC` sets a new target palette
and `0:0x98A7` steps toward it.

### Vendor portraits and dialogue panels

Ordinary building greetings use a fixed 136×112 vendor image from
`GRAPH.DAT`. It is shown in the town's time-of-day palette
([Time-of-day palettes](ports.md#time-of-day-palettes)): entries 0–7 are the
same in every slot, and the few pixels in entries 8–15 (records 6, 8, 9 and
15 use them) change with the clock. Zero-based records 6–17 correspond directly to building IDs
0–11: the portrait record is normally `building ID + 6`. The
religious-building routine substitutes record 20 for a Mosque.

|  ID | Building              | `GRAPH.DAT` record | Extracted filename      |
| --: | --------------------- | -----------------: | ----------------------- |
|   0 | Market                |                  6 | `graph-006-136x112.png` |
|   1 | Pub                   |                  7 | `graph-007-136x112.png` |
|   2 | Shipyard              |                  8 | `graph-008-136x112.png` |
|   3 | Harbor                |                  9 | `graph-009-136x112.png` |
|   4 | Lodge                 |                 10 | `graph-010-136x112.png` |
|   5 | Palace                |                 11 | `graph-011-136x112.png` |
|   6 | Guild                 |                 12 | `graph-012-136x112.png` |
|   7 | Special NPC residence |                 13 | `graph-013-136x112.png` |
|   8 | Bank                  |                 14 | `graph-014-136x112.png` |
|   9 | Item Shop             |                 15 | `graph-015-136x112.png` |
|  10 | Church                |                 16 | `graph-016-136x112.png` |
|  10 | Mosque                |                 20 | `graph-020-136x112.png` |
|  11 | House of Fortune      |                 17 | `graph-017-136x112.png` |

Entering a building (`0x209F7` → `0:0x8D4E`) clears the screen, draws the
backdrop, and draws only the vendor image at (104, 16), record building ID + 6
or 20 for a Mosque (`0xE37B`, `0xE370`). The text window beside it is not
part of that picture: each building's handler opens it when it greets, after
the story script routes have run (`0x20A1C–0x20A4C`). A story scene played on
entry, such as João's first visit to the Lisbon residence, therefore shows
the vendor image alone until the vendor speaks.

The vendor image occupies the upper dialogue panel. A story character can
visually cover that presentation with an upper story script panel, but the vendor
and story portrait are not displayed there simultaneously. The lower dialogue
panel is used by story characters, not by an ordinary vendor. Dialogue does
not need to alternate between the panels; several consecutive lines can remain
in the lower panel.

Story script position 0 reuses the building-supplied speaker rather than selecting
a portrait through the story script's `CC` instruction. In a Pub search scene, for
example, the bartender's replies appear in the existing upper vendor panel
while Andreas remains visible in a lower story script panel. Advancing a line
clears its text but leaves its panel and portrait in place. The `C4` story script
action is stronger: it closes both story script panels and exposes the ordinary
vendor presentation underneath.

Named ordinary speakers use a third panel. A ruler during Meet Ruler and its
submenus (Sphere of Influence, Letter of Marque, Tax Free Permit, Defect), a
Pub attendant such as Carlotta, and the crew spokesman appear in a lower,
centered panel with their own face, while the vendor image stays in the upper
panel. Rulers and attendants carry a `|name|` plate; the crew spokesman's line
has none. This panel is drawn by the executable's named-face routine
(`0:7BCD`), not by the story script's position 1 or 2 panels.

Portrait artwork and speaker identity are separate for ID 7. Collectors,
cartographers, teachers, and named story occupants all retain residence image 13. The current occupant—Mercator, Gerard de Jode, Olives, Dr. Wolf, or another
character—determines who is speaking and which text or menu is used; it does
not select a different ordinary vendor image.

Poor personal Friendship with the nation controlling a port can replace normal entry with a hostile encounter. The
Palace and ordinary buildings use different encounter probabilities and confiscation rules, documented under
[Hostile-country building encounters](friendship.md#hostile-country-building-encounters). The escape score uses
Swordplay and Battle Level.

### Opening-hours implementation

The dispatcher at `MAIN.EXE` file offsets `0x20930-0x209D5` selects one time
predicate from a twelve-entry jump table using the zero-based building index.
With `time` measured in 20-minute ticks since midnight, its complete schedule
is:

|           IDs | Buildings                             | Open predicate                                 |
| ------------: | ------------------------------------- | ---------------------------------------------- |
| 1, 3, 6, 7, 9 | Market, Shipyard, Palace, Guild, Bank | `time >= 0x0C && time < 0x3C`                  |
|             2 | Pub                                   | `time < 0x0C` or `time >= 0x18`                |
|       4, 5, 8 | Harbor, Lodge, Special NPC residence  | Always                                         |
|            10 | Item Shop                             | `0x06 <= time < 0x09` or `0x18 <= time < 0x3C` |
|            11 | Church or Mosque                      | `time >= 0x0C`                                 |
|            12 | House of Fortune                      | `time >= 0x30`                                 |

The schedule dispatch reads only the building index and time. There are no
per-port, inventory, protagonist, or story-state opening-hour overrides in
this routine. Palace rank restrictions, Church/Mosque religious restrictions,
hostile-port behavior, and story events are separate access or dialogue checks;
they do not alter these hours.

### Visit duration

A successful building visit consumes 40, 60, or 80 minutes. After confirming
that the building is open, the entry routine calculates:

```text
duration = 2 + random(3)    # 20-minute ticks
```

The result is therefore 2, 3, or 4 ticks. The routine returns that value to
the surrounding town loop, which applies it after the interaction. Thus the
clock shown during a greeting is the entry time; the randomly selected cost
affects the time shown on the following visit.

The Harbor follows the same rule. If the player chooses Sail, the town loop
still applies the Harbor visit's returned duration after the interaction; the
Sail action does not add another tick. Going ashore takes no time
([Going ashore](at-sea.md#going-ashore)).

This uses the executable's general gameplay RNG at `MAIN.EXE 0x0A198`, not the
story script RNG used by `EB`. The general generator advances a persistent
in-memory state whenever gameplay calls it:

```text
state = state * 0x41C64E6D + 0x3039    # modulo 2^32
value = (state >> 16) & 0x7FFF
result = value % bound
```

The `random(3) + 2` call is at `MAIN.EXE 0x209E8-0x209F5`; the entry routine
returns the resulting tick count at `0x20B35`.

### The pointer during a visit

The dispatcher sets the plain pointer as soon as the player is on an entrance
(`0x2094D`), before the hours test. A closed building's message is shown with
the pointer off (`0x20803`, back at `0x20831`). For an open building the
dispatcher takes the pointer off the screen in two stretches
([the pointer's count](at-sea.md#the-pointer)):

1. After the building's screen has faded in and the Pub's or Palace's track
   has been asked for, the pointer is taken off (`0x20A17`) for the two story
   routes (`0x20A21–0x20A2A`, `0x20A3E–0x20A47`) and put back when they
   return (`0x20A4F`). A story script that runs on entering a building, with
   its two panels, is therefore shown with no pointer.
2. It is taken off again at once, at `0x20A65` when the story routes end the
   visit and at `0x20A6D` otherwise, for the hostile check and the building's
   own routine (`0x20B17`). It comes back only after the port's track has
   been asked for and the town drawn again (`0x20B22`, `0x20B27`, `0x20B2A`).

Between the two the count is above zero for no longer than the tests at
`0x20A54–0x20A63`. During a visit the pointer is on the screen only while a
menu, YES/NO or another picker waits for a choice (`0x193A1`); the vendor's
lines and every other message wait with it off, both because the visit has
it off and because the message wait takes it off itself (`0x198B7`).

### Item Shop late opening

Every Item Shop opens for an additional hour from 2:00 AM through 3:00 AM,
whether or not its port has a Secret Shop Item. Because time advances in
20-minute ticks, the shop accepts visits at 2:00, 2:20, and 2:40 AM and is
closed again at 3:00 AM.

The building-entry dispatcher begins at `MAIN.EXE` file offset `0x20930`. Its
jump-table entry for building ID `9` leads
to the Item Shop time test at `0x209A8-0x209C3`. The byte at `DS:0x0737` is the
time of day in 20-minute ticks. In pseudocode, the check is:

```text
open = (time >= 0x06 && time < 0x09) ||
       (time >= 0x18 && time < 0x3C)
```

The constants convert as follows:

|   Tick | Time    |
| -----: | ------- |
| `0x06` | 2:00 AM |
| `0x09` | 3:00 AM |
| `0x18` | 8:00 AM |
| `0x3C` | 8:00 PM |

This branch reads only the building index and time. It does not inspect the
port's item records, so the extra opening is not conditional on a Secret Shop
Item. Secret inventory is stored separately in the regular-port metadata in
`DATA1.015`: the byte at record offset `+0x22` is the zero-based secret item
ID, with `0xFF` meaning that the port has none. At those hours Buy offers
that secret item after the three regular items.

The handler at `0x2FCAF–0x2FCC5` chooses raw message 764, “For a limited time
only...”, over the usual raw 235 when the time is at least tick `0x0C` and
below `0x12`, that is from 4:00 AM to before 6:00 AM. The shop is closed then,
and the visit's own duration is applied only after the interaction, so the
greeting is shown at no hour the shop is open: the 2:00–3:00 AM visits get raw 235. The constants match 2:00 and 3:00 AM in 10-minute units.

### Churches and mosques

Religious buildings share ID 10, but they do not all use the Church interior.
The game uses the port's visual tileset to choose the variant: if an ID 10
building's port has tileset `2`, it is a Mosque; in every other tileset it is a
Church. The tileset byte comes from `raw/CHIP_NO.DAT` and is exposed as
`tileset` by `scripts/ports/index.ts`.

A character who fails the Mosque access check is told, "I respect your
interest, but Christians are not allowed in the house of Allah." Conversely, a
Muslim character trying to enter a Church is told, "I respect you for your
beliefs, but Muslims just aren't welcome here."

This check is not hard-coded to the Ali protagonist. The routine at
`MAIN.EXE` file offsets `0x32CCF-0x32D14` masks the low nibble of the current
player's country/status byte (`+0x29` of the protagonist's sailor record) and
compares it with `2`, the Turkish value. In a Church it refuses (raw 90) only
when the value is 2; in a Mosque it refuses (raw 802) unless it is 2
(`0x32CE9–0x32D11`). Every other value, Piracy included, can therefore use
Churches and not Mosques. Ali starts with value 2, so he can use Mosques and
is rejected by Churches.

The check reads the current affiliation, so it follows a change of nation.
**Defect** writes the capital's cached nation into that same low nibble
(`0x305A8–0x305B9`, through the record pointer at `DS:0xC70E`, which
`0x1B34D–0x1B356` sets to the protagonist's sailor record, the record the
religion check reads). Defecting to Turkey switches a character to Mosques,
and defecting from Turkey switches them to Churches.

## Special NPC residences (ID 7)

ID 7 is not one uniform business. The same coordinate slot represents a
collector, a cartographer, a skill teacher, or a story residence according to
the port.

| Kind                  | Port and occupant                                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Cartographer          | Amsterdam - Mercator; Antwerp - Gerard de Jode; Barcelona - Diogo Ribeiro; Palma - Olives; Venice - Giovanni Verrazano     |
| Collector             | Alexandria - Ranajame; Bordeaux - Professor Mordes; Copenhagen - Count Morie; Lisbon - Butler Marco; Pisa - Duke of Modena |
| Skill teacher         | Hamburg - Dr. Wolf teaches Gunnery; Naples - Professor Juliano teaches Celestial Navigation                                |
| Other story residence | Cairo; Calicut; Changan; Goa; Istanbul; Massawa; Mecca; Nagasaki; Sakai; Seville; Timbuktu                                 |

Thus Amsterdam has a cartographer, while Naples has the astronomer Professor
Juliano rather than a cartographer. All of these occupants use the shared
special-residence interior and vendor portrait.

### Story residences

A story script route whose key is the port ID followed by qualifier `07` targets
that port's residence. Only five of the eleven story residences have such
routes, and `SNR0.DAT` (guild jobs and royal missions) has none:

| Port (ID)    | Occupant                               | Stories                                                                                                                                                                                                                    | Routes                                         |
| ------------ | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Seville (1)  | Naval headquarters, Commander Ezequiel | [Catalina, section 0](storylines/catalina-erantzo.md#section-0-michaels-death-and-the-mutiny); [Otto, section 5](storylines/otto-baynes.md#section-5-ezequiel-and-the-bordeaux-appointment-30000-fame)                     | `0x0107` in `SNR2.DAT` and `SNR3.DAT`          |
| Istanbul (2) | An empty house, owned by Howell        | [Ali, every section](storylines/ali-vezas.md#section-5-sapha-rustem-and-the-house): the house is for sale, Howell owns it, and after the purchase it is Ali's home                                                         | 18 × `0x0207` in `SNR6.DAT`                    |
| Massawa (74) | Lord Taphali and Meconbe               | [João, section 3](storylines/joao-franco.md#section-3-massawa-and-poseidons-staff-16000-fame); [Catalina, section 6](storylines/catalina-erantzo.md#section-6-massawa-and-the-turkish-fleet-15000-fame); Pietro, section 2 | `0x4A07` in `SNR1.DAT`, `SNR2.DAT`, `SNR5.DAT` |
| Changan (97) | Paula's family home                    | [Ernst, section 4](storylines/ernst-von-bohr.md#section-4-zipangu-and-paulas-home-40000-fame) (his ending)                                                                                                                 | `0x6107` in `SNR4.DAT`                         |
| Sakai (98)   | Brother Enrico                         | [João, section 5](storylines/joao-franco.md#section-5-neo-atlantis-40000-fame)                                                                                                                                             | `0x6207` in `SNR1.DAT`                         |

Entering a residence runs the same route matchers as any other building
(`0x20A1C`, `0x20A39`), with the residence as building 7. They scan the table
in order and take the first route whose port byte equals the port (or is
`A3`, any regular port) and whose building byte equals 7 or is `FF`
(`0x390D9–0x39113`, `0x3922E–0x39266`). A whole-port or any-port route
therefore also plays in a residence, unless an earlier `07` route catches it:
Otto's `SNR3.DAT` has a bare `F2` route `0xA307` placed before his `0xA3FF`
route, which keeps that any-port line out of residences.

Cairo (75), Mecca (77), Goa (85), Calicut (92), and Nagasaki (99) have no
residence route of their own and no occupant record, so after any matching
route the residence handler (`0x342C7`) says, “Commodore, this building is
locked,” unless the route ejects the player first. What they can show comes
from wider routes:

- **All five**: any-port lines in João's, Catalina's, and Otto's stories,
  such as Catalina's “Let's go back to Massawa” (`SNR2.DAT 0x24C8`).
- **Cairo and Mecca**: João's reminder that the Turks have attacked Massawa
  (ports 72–80, `SNR1.DAT 0x25E2`).
- **Nagasaki**: João's arrival with Enrico (`0x63FF`, `SNR1.DAT 0x2EAF`),
  Ali asking about Pietro (`0x63FF`, `SNR6.DAT 0x2346`), and two of Ernst's
  scenes for the ports near Changan (`SNR4.DAT 0xCA8`, `0xF11`).

Ernst's and Pietro's other region-wide checks (`SNR4.DAT 0xB09`,
`SNR5.DAT 0xB23`) sit inside Harbor-only and Pub-only routes and never reach
a residence. Timbuktu (64) has no route of its own either. It shows only the
any-port lines above, and otherwise answers, “Commodore, this building is
locked.”

## Port availability

The lists below are derived from `scripts/ports/output/ports.json`, which in
turn is extracted from `raw/ZA_DAT.DAT`. They describe the English DOS data in
this repository.

|     ID | Building                                    | Ports                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -----: | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0–4, 6 | Market, Pub, Shipyard, Harbor, Lodge, Guild | Every regular port                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
|      5 | Palace                                      | Amsterdam, Genoa, Istanbul, Lisbon, London, Seville                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
|      7 | Special NPC residence                       | Alexandria, Amsterdam, Antwerp, Barcelona, Bordeaux, Cairo, Calicut, Changan, Copenhagen, Goa, Hamburg, Istanbul, Lisbon, Massawa, Mecca, Nagasaki, Naples, Palma, Pisa, Sakai, Seville, Timbuktu, Venice                                                                                                                                                                                                                                                                                                                                                                                    |
|      8 | Bank                                        | Aden, Alexandria, Amsterdam, Antwerp, Argin, Athens, Azov, Barcelona, Beirut, Bordeaux, Cairo, Calicut, Caracas, Ceylon, Changan, Cochin, Copenhagen, Danzig, Genoa, Goa, Hamburg, Havana, Istanbul, Jamaica, Lisbon, London, Lubeck, Macao, Marseille, Mecca, Mombasa, Mozambique, Naples, Panama, Pernambuco, Pisa, Sakai, San Jorge, Santo Domingo, Seville, Shiraz, Stockholm, Valencia, Venice, Zeiton                                                                                                                                                                                  |
|      9 | Item Shop                                   | Alexandria, Algiers, Amsterdam, Antwerp, Argin, Athens, Azov, Barcelona, Beirut, Bordeaux, Bristol, Cairo, Calicut, Caracas, Cartegena, Ceylon, Changan, Copenhagen, Danzig, Dublin, Genoa, Goa, Hamburg, Hanoi, Istanbul, Jamaica, Lisbon, London, Lubeck, Macao, Margarita, Marseille, Massawa, Mecca, Mombasa, Mozambique, Nagasaki, Nantes, Naples, Panama, Pernambuco, Pisa, Ragusa, Rio de Janeiro, Sakai, Salonika, San Jorge, Santiago, Santo Domingo, Seville, Stockholm, Syracuse, Timbuktu, Trebizond, Tripoli, Valencia, Venice, Zeiton                                          |
|     10 | Church or Mosque                            | Alexandria, Amsterdam, Antwerp, Argin, Athens, Barcelona, Basra, Beirut, Bordeaux, Bristol, Cairo, Calicut, Candia, Cartegena, Ceylon, Cochin, Copenhagen, Danzig, Dublin, Genoa, Goa, Guatemala, Hamburg, Hormuz, Istanbul, Jamaica, Kaffa, Lisbon, London, Luanda, Lubeck, Macao, Madeira, Margarita, Marseille, Massawa, Mecca, Mombasa, Mozambique, Muscat, Nantes, Naples, Pernambuco, Pisa, Quatar, Ragusa, Riga, Rio de Janeiro, San Jorge, Santa Cruz, Santiago, Santo Domingo, Seville, Shiraz, Sofala, Stockholm, Syracuse, Trebizond, Tripoli, Valencia, Venice, Veracruz, Zeiton |
|     11 | House of Fortune                            | Abidjan, Alexandria, Algiers, Amboa, Antwerp, Athens, Azov, Banda, Bankao, Basra, Bathurst, Beirut, Bergen, Bissau, Cairo, Cartegena, Ceylon, Changan, Cochin, Copenhagen, Danzig, Dublin, Genoa, Guatemala, Havana, Hormuz, Istanbul, Jaffa, Jamaica, Kaffa, London, Luanda, Macao, Madeira, Malacca, Malindi, Maracaibo, Marseille, Massawa, Mecca, Mombasa, Muscat, Nantes, Palma, Pisa, Porto Velho, Quelimane, Riga, Rio de Janeiro, Santa Cruz, Santiago, Santo Domingo, Seville, Shiraz, Sofala, Stockholm, Sunda, Syracuse, Ternate, Timbuktu, Trebizond, Valencia, Venice, Zeiton   |

Of the ID 10 ports, the following thirteen contain a Mosque rather than a
Church: Alexandria, Basra, Beirut, Cairo, Hormuz, Istanbul, Massawa, Mecca,
Muscat, Quatar, Shiraz, Trebizond, and Tripoli.

## Data evidence

- `raw/MENU.DAT` entries are zero-based positions in the file's big-endian
  offset table.
- `raw/MENU.DAT` entry 58 contains the twelve building names in ID order.
- `raw/MENU.DAT` entries 0, 1, 4–9, 15–17, 22, 24, and 25 contain the menus
  transcribed above.
- `raw/MESSAGE.DAT` contains the greetings, including raw index 803, "Welcome to
  our mosque."
- `raw/GRAPH.DAT` records 6–17 contain the twelve ordinary building-vendor
  images in building-ID order; record 20 contains the Mosque vendor.
- `MAIN.EXE` file offsets `0x32BF9-0x32C39` load the current port's
  `CHIP_NO.DAT` byte and classify tileset `2` as the Mosque variant.
- `MAIN.EXE` file offsets `0x209A8-0x209C3` hard-code the Item Shop's two
  opening ranges without consulting its inventory.
- `raw/ZA_DAT.DAT` contains 101 maps of twelve coordinate pairs: 100 regular
  ports followed by the shared supply-port map.
