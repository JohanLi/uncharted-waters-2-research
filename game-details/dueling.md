# Dueling

A duel is a turn-based fight between two captains. The duel begins with its
balance meter at 100. Damage dealt by one side moves the meter toward 200,
while damage dealt by the other moves it toward 0; reaching either endpoint
ends the fight.

The combatants alternate attacking for up to 20 exchanges (10 turns). On each
exchange, the attacker chooses **Thrust**, **Slash**, or **Strike**, and the
defender chooses **Parry**, **Block**, or **Dodge**. The game's tips suggest
counters for each attack and defense, but the damage routine never compares
the two moves.
Swordplay, Battle Level, the equipped weapon and armor, random rolls, and
the combatants' preceding moves all affect the damage actually applied.

Duels can begin in two ways:

- during a naval battle, when the flagships are adjacent; and
- at five fixed points in the protagonist story scripts.

There is no duel in an ordinary Pub or Lodge visit. The menus for a sailor
met there carry a **Duel** label in `MENU.DAT` (entries 3 and 12), but the
game shows those menus without their last item and has no routine for it
([Pub command dialogue](buildings.md#pub-command-dialogue)).

## Starting a duel during a naval battle

When the player's flagship is next to the enemy flagship, the game offers
"Will you challenge the enemy commodore to a duel?" Accepting does not always
start the duel. The executable evaluates:

```text
player flagship's current crew + random(player Luck) >= enemy flagship's current crew
```

`random(Luck)` is uniformly distributed from 0 through `Luck - 1`. If Luck is
zero, it returns zero. Failure displays "The enemy's crew has blocked your
attempt."

An enemy flagship can also challenge the player's flagship when it boards
(`0x13D0E`); the game then shows message 99, "The enemy's commodore proposed a
duel.", and waits for a key before the duel (`0x18006–0x18017`).

Let `P` be the player's current flagship crew, `E` the enemy's current
flagship crew, and `L` the protagonist's Luck. The exact success chance is:

```text
100%                    if P >= E
0%                      if P + L <= E
(L - (E - P)) / L       otherwise
```

Thus the check uses total current crew aboard the two flagships, not crew
assigned to Combat, and Luck supplies a bonus of at most `Luck - 1`.

The check is at `MAIN.EXE` `0x10098–0x100C9`. The current-crew words are read
through the two flagship records, and the protagonist's Luck is sailor-record
byte `+0x1B`.

## Scripted duels

The protagonist story script bytecode contains exactly five `E8 <sailor ID>` duel
instructions. No scripted duel occurs in Ernst's, Pietro's, or Ali's story, or
in the shared quest script.

| Protagonist | Trigger                                                                | Opponent used by the duel engine                             | Story script instruction |
| ----------- | ---------------------------------------------------------------------- | ------------------------------------------------------------ | -----------------------: |
| João        | The Shipyard confrontation while looking for Domingo                   | Antonio Khan, sailor 60                                      |        `SNR1.DAT 0x0CA6` |
| João        | The confrontation at the Franco home before Duke Franco's trial        | sailor 60, although the scene presents Khan's pirate men     |        `SNR1.DAT 0x0FFF` |
| João        | The South American Pub rescue of Lucia                                 | sailor 60, temporarily renamed and redrawn as Pirate Rudolph |        `SNR1.DAT 0x32F4` |
| Catalina    | Returning to the successful South American Pub while looking for Lucia | sailor 60, temporarily renamed and redrawn as Pirate Rudolph |        `SNR2.DAT 0x2965` |
| Otto        | Meeting Matthew in the London Pub near the beginning of the story      | Matthew Loy, sailor 75                                       |        `SNR3.DAT 0x0284` |

João's and Catalina's Rudolph encounters change sailor 60's displayed name
and portrait (`SNR2.DAT 0x2947–0x2962` for Catalina) but do not replace his
attributes or levels. Rudolph therefore inherits the
current saved stats of sailor 60. In João's story those are Antonio Khan's
(Swordplay 80, Navigation Level 7, Battle Level 16). In Catalina's they are Bret
Perot's, which section 5 wrote over Khan's (`SNR2.DAT 0x1CCA–0x1D09`: Swordplay
73, Navigation Level 14, Battle Level 18). The monthly routine raises only
sailor 60's attributes, never his levels
([Rival protagonists](stats.md#rival-protagonists)). The Franco-home duel similarly calls the
engine with sailor 60 even though the dialogue shows generic pirate attackers.

The operand is the sailor ID: the four Khan/Rudolph-family calls are `E8 3C`,
whereas Matthew's is `E8 4B`. Looking only for `E8 3C` therefore misses Otto's
duel.

## How damage is calculated

### Attack effectiveness

The table below summarizes the game's recommended counters and uses `½` for
the remaining pairings:

| Attack \ Defense | Parry | Block | Dodge |
| ---------------- | ----: | ----: | ----: |
| **Thrust**       |     0 |     1 |     ½ |
| **Slash**        |     ½ |     0 |     1 |
| **Strike**       |     1 |     ½ |     0 |

Here `1`, `½`, and `0` are a concise description of favored, partial, and
countered matchups. They are **not literal multipliers in the DOS executable's
damage routine**. In particular, the routine does not contain a lookup table
that multiplies damage by 1, ½, or 0 according to the current attack/defense
pair. Attack and defense choices instead enter separate terms in the formula
below, and the preceding choices affect both attack strength and the chance to
negate a hit.

This distinction also appears in the game's own text. `MESSAGE2.DAT` says to
use Parry against Thrust, Block against Slash, and Dodge against Strike, and
to use Strike against Parry, Slash against Dodge, and Thrust against Block; it
does not state numeric damage multipliers.

### Equipment ratings

The executable uses each item's stored rating. Weapon family determines which
attack receives the weapon's additional specialization bonus.

Straight swords (no favored attack; comparatively balanced):

| Rating | Weapon        |
| -----: | ------------- |
|      5 | Dagger        |
|     10 | Short Sword   |
|     20 | Long Sword    |
|     25 | Basterd Sword |
|     40 | Rune Blade    |

Fencing swords (favor Thrust):

| Rating | Weapon         |
| -----: | -------------- |
|     10 | Epee           |
|     15 | Rapier         |
|     20 | Estock         |
|     25 | Flamberge      |
|     40 | Crusader Sword |

Curved swords (favor Slash):

| Rating | Weapon         |
| -----: | -------------- |
|     10 | Short Saber    |
|     15 | Saber          |
|     20 | Scimitar       |
|     25 | Japanese Sword |
|     30 | Siva's Sword   |
|     40 | Magic Muramasa |

Heavy swords (favor Strike):

| Rating | Weapon        |
| -----: | ------------- |
|     10 | Cutlass       |
|     20 | Broad Sword   |
|     25 | Claymore      |
|     25 | Golden Dragon |
|     30 | Blue Crescent |

Armor:

| Rating | Armor          |
| -----: | -------------- |
|      0 | None           |
|     10 | Leather Armor  |
|     20 | Chain Mail     |
|     30 | Half Plate     |
|     40 | Plate Mail     |
|     55 | Errol's Plate  |
|     70 | Crusader Armor |

Only items whose equipped flag is set are considered. The setup routine scans
all twenty inventory slots. A selected weapon supplies its family and rating;
equipped armor contributes its rating.

### Executable formula

The following reproduces the operations at `MAIN.EXE` `0x168C4` and
`0x17769–0x178CB`. All divisions round down. `random(n)` returns an integer
from 0 through `n - 1`, or zero when `n` is zero.

For the attacker, let:

- `S` = Swordplay;
- `BL` = Battle Level;
- `W` = equipped weapon rating, or 0 (a weapon counts as equipped when `W`
  is at least 1, `0x177DE`);
- `a` = current attack (`0` Thrust, `1` Slash, `2` Strike);
- `pa` = the attacker's preceding move (`0`–`2`, initially `1`); and
- `favored` = whether the weapon family equals `a + 1`: a fencing sword
  (family 1) using Thrust, a curved sword (2) using Slash, or a heavy sword
  (3) using Strike (`0x177F6`). Straight swords and no weapon are family 0.

```text
base power = floor(S / 2) + floor(S × BL / 50)

attack scale = 25 × a
             + (50 if a weapon is equipped, otherwise 0)
             + (W if favored, otherwise 0)

attack power = floor(
                 floor((base power + W) × (4 - pa) / 4)
                 × attack scale / 100
               )
```

For the defender, let:

- `DBL` = defender's Battle Level;
- `R` = equipped armor rating, or 0;
- `d` = current defense (`0` Parry, `1` Block, `2` Dodge); and
- `pd` = the defender's preceding move (`0`–`2`, initially `1`).

```text
defense score = R + min(DBL, 20) + 5 × (2 - d)

ordinary damage = min(
                    50,
                    trunc((100 - defense score) × attack power / 100)
                  )

damage = ordinary damage + random(floor(BL / 2))

negation score = 2 × (2 × d + 5) × (4 - pd) - floor(R / 2)
```

The negation score is computed at `0x178A1–0x178BC`. Dodge (`d = 2`)
therefore negates most often and Parry least: without armor and with a
preceding move of 1, the scores are 30, 42 and 54.

The hit is reduced to zero when `negation score >= random(100)`; otherwise the
calculated damage is applied to the duel balance meter. The comparison is an
unsigned 16-bit comparison, so a negative negation score wraps around. This
can produce counterintuitive guaranteed negation with sufficiently strong
armor in some move combinations.

The executable stores up to four two-bit move values in a byte. Before adding
a new choice, it shifts the history left by two bits. On the first exchange,
both previous-move values are initialized to `1`; no earlier moves exist.
After that, because attack and defense roles alternate, `pa` is the attacker's
defense from the preceding exchange and `pd` is the defender's preceding
attack. The histories are `DS:0xA1AE` (the challenger's) and `DS:0xA1AF`
(`0x1687B`, `0x16709`).

## AI / NPC Captains

### Equipment

NPC duel equipment is generated from the captain's levels rather than read
from an inventory.

Armor depends on Navigation Level:

The setup routine (`0x178CC`) fills a 7-byte record for each side
(`DS:0xA482` for the challenger, `DS:0xA489` for the other): weapon ID, armor
ID, weapon family, weapon rating (word), armor rating (word). A side without
a weapon has family 0.

| Navigation Level | Armor      | Rating |
| ---------------: | ---------- | -----: |
|              0–7 | Chain Mail |     20 |
|             8–15 | Half Plate |     30 |
|     16 or higher | Plate Mail |     40 |

Weapon depends primarily on Battle Level:

| Battle Level | Weapon        | Family   | Rating |
| -----------: | ------------- | -------- | -----: |
|          0–7 | Saber         | Curved   |     15 |
|         8–15 | Scimitar      | Curved   |     20 |
|        16–23 | Basterd Sword | Straight |     25 |
| 24 or higher | see below     | —        |      — |

At Battle Level 24 or higher, Navigation Level modulo 3 selects the weapon:

| `Navigation Level mod 3` | Weapon        | Family  | Rating |
| -----------------------: | ------------- | ------- | -----: |
|                        0 | Flamberge     | Fencing |     25 |
|                        1 | Claymore      | Heavy   |     25 |
|                        2 | Blue Crescent | Heavy   |     30 |

The level comparisons first cap the relevant level at 24. This does not alter
the modulo result for the high-level weapon selection: that branch uses the
captain's actual Navigation Level for the modulo operation.

### Move tendencies

NPCs use all three attacks and all three defenses. Every selection makes a
fresh roll `r = random(10)`; moves are not drawn from a finite hand and do not
run out. The move is 0 (Thrust or Parry) when `r < low`, 2 (Strike or Dodge)
when `r > high`, and 1 otherwise:

| Choice                    | `low` | `high` |
| ------------------------- | ----: | -----: |
| Attack, fencing sword     |     6 |      7 |
| Attack, curved sword      |     2 |      7 |
| Attack, heavy sword       |     2 |      3 |
| Attack, straight or none  |     3 |      6 |
| Defense, armor 60 or more |     6 |      7 |
| Defense, armor 20–59      |     2 |      7 |
| Defense, armor below 20   |     2 |      3 |

Attack probabilities depend on weapon family:

| Weapon family               | Thrust | Slash | Strike |
| --------------------------- | -----: | ----: | -----: |
| Straight sword or no weapon |    30% |   40% |    30% |
| Fencing sword               |    60% |   20% |    20% |
| Curved sword                |    20% |   60% |    20% |
| Heavy sword                 |    20% |   20% |    60% |

Defense probabilities depend on armor rating:

| Armor rating | Parry | Block | Dodge |
| -----------: | ----: | ----: | ----: |
|         0–19 |   20% |   20% |   60% |
|        20–59 |   20% |   60% |   20% |
| 60 or higher |   60% |   20% |   20% |

Ordinary NPC equipment is always Chain Mail, Half Plate, or Plate Mail, with
ratings from 20 through 40. Ordinary NPC captains therefore choose **Block
60%** of the time and Parry and Dodge 20% each. Their attack bias follows the
weapon table above.

The AI selection routine is at `MAIN.EXE` `0x16709–0x167EA`, and NPC equipment
selection is at `0x178CC–0x17A4D`.

## The duel screen

The duel runs at `0x17DD4`. The screen (`0x17A4E`) is `GRAPH.DAT` record 23
at (0, 0), with record 24 at (80, 168) when the duel is in port (`DS:0x0E32`
is not `0xFF`). Its colors are the battle palette's entries 0–7.

| Element                                | Position                                                                      | Code                             |
| -------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------- |
| Names, `%12s %s`                       | opponent (96, 24), protagonist (336, 24)                                      | `0x17A4E`                        |
| Portraits                              | opponent (96, 56), protagonist (480, 56)                                      | `0:7A5A`                         |
| Opponent's weapon and armor, `%s`      | (200, 56), (200, 80)                                                          | `0x17A4E`                        |
| Protagonist's weapon and armor, `%14s` | (328, 56), (328, 80)                                                          | `0x17A4E`                        |
| Turn box                               | cleared at (208, 112), 224 × 48, color 7; text from (224, 128), columns 28–53 | `0x166CC`                        |
| Balance numbers, `%3d   `              | opponent's points (184, 360), protagonist's (408, 360)                        | `0x168DF`                        |
| Damage, `-%d` in color 2               | (208, 360) on the opponent's side, (432, 360) on the protagonist's            | `0x1721A`                        |
| Move picker                            | window (560, 240), 80 × 96, rows 24 pixels apart                              | `0x167EB`, `0x16833` → `0x194DE` |

The turn box shows `DS:0xA4B4`, `Turn  %2d  ` + `81 46` + ` ` + "Attack" in
color 1, or message 1376 with "Defense". `81 46` is the Shift-JIS full-width
colon, but no colon is drawn: the text routine's conversion `0x9A4C` returns
0x2228 for any two-byte character, which has no glyph (`0x9AFB` loads only
codes 0x20–0x7F), so the glyph buffer keeps the space drawn before it, and
the cursor moves two columns (`0x9E6E`). The line reads "Turn" and the number,
a gap, then "Attack" or "Defense" from column 41 (x 328). The picker cannot be
canceled.

### The fight

The fight is drawn in a window 24 cells (192 pixels) wide and 120 rows high
over a strip of 48 cells: `DATA1.000` at sea, `DATA1.001` in port, shown from
(128, 176). The window sits at strip cell `pos + 7`, on screen at
(184 + 8 × pos, 176), where `pos` is the opponent's points divided by 20
(`0x16948`). Each frame (`0x16E9A`) copies the strip under the window, draws
the protagonist's fencer, then the opponent's, then at sea the foreground
pictures `DATA1.002` and `DATA1.003` at strip cells 0–8 and 39–47 (`0x16C99`).

All these pictures are cells of 8 pixels in 4 bytes: color bits 0, 1 and 2,
then a mask. Where the mask bit is set, the color is ORed onto the picture
below; elsewhere it replaces it (`0:22C9`).

The protagonist's fencer is `IAP<n>.LZW`, where n is the protagonist ID plus 1;
the opponent's is always `IAE1.LZW`. Each has 35 members: pose p uses member
5p for the body and member 5p + 1 + family for the weapon, drawn over it.
Pose 0 is the idle set (frames 0 and 1 walking, 2 hit, 3 down, 4 and 5
victory); poses 1–3 are Thrust, Slash and Strike; poses 4–6 are Parry, Block
and Dodge. A member starts with 8-byte frame entries (x in cells, y in rows,
width in cells, height in rows, big-endian data offset); the count is the
first offset divided by 8. Frame numbers 6 and above in the animations mean
frame n − 6 of the loaded move pose. A fencer is drawn at its frame's x and y
plus its offsets (`DS:0xA1B4`/`0xA1B6` for the protagonist, `0xA1B8`/`0xA1BA`
for the opponent). The rest stance is x −1 for the protagonist and +1 for the
opponent.

Timings are in timer units of `0:57BE`.

1. **Walk-in (`0x1710B`).** The opponent's half window (12 cells) starts at
   pos −7 and the protagonist's at 17. After each draw, the fencer farther
   from the final pos steps one cell (both when level), wait 4. During the
   walk the protagonist's x offset is +1 and the opponent's −1. Then both
   offsets are 0 for one frame (wait 4) and the rest stance shows frames
   0, 1, 0 (wait 4 each).
2. **Exchanges.** Exchange i (0–19) is attacked by the challenger when i is
   even. The computer chooses first (`0x16709`), then the turn box and the
   picker (`0x1687B`), then the damage (`0x17769`).
3. **Exchange animation (`0x175C0`).** Each side loads the pose for its move
   (attack + 1, defense + 4) and plays six frames, four on a hit, 2 units each.
   Each byte is (x code << 4) | frame, with x = code − 1 for the protagonist
   and −(code − 1) for the opponent:

   | Move   | Bytes             |
   | ------ | ----------------- |
   | Thrust | 06 01 07 08 00 01 |
   | Slash  | 06 07 08 09 00 01 |
   | Strike | 06 07 08 08 00 01 |
   | Parry  | 01 16 17 17 18 11 |
   | Block  | 01 16 17 17 18 11 |
   | Dodge  | 06 17 27 28 28 21 |

   On a hit, from the fourth frame the defender shows idle frame 2, 8 rows up.

4. **A hit (`0x173F9`).** The challenger's hits add `min(damage, 200 − balance)`
   to the balance `DS:0xA0A4` (the challenger's points); the other side's
   subtract `min(damage, balance)`. The window then steps a cell at a time to
   its new pos, the attacker walking (frames 0, 1) and the defender on frame 2,
   8 rows up on odd steps, wait 4 each. Then the defender shows frame 3 and the
   attacker frame 0 for four more steps of 4. The damage blinks: "-n" on even
   steps, blank on odd ones, for steps 0–7. Then both stand again in the rest
   stance on frame 0 (`0x175A3`), as after a negated strike.
5. **Knock-out (`0x172B9`).** At 0 or 200 the window steps 7 cells past its end
   with the winner walking and the loser on frame 2, lifted by 0, 8, 8, 8 rows
   and lowered by 8, 8, 8 (wait 4 each). Then the loser shows frame 3, and the
   winner alternates frames 4 and 5 for 16 frames of 4 units.
6. **Time-out.** After 20 exchanges: frames 0, 1, 0 in the rest stance,
   waiting 4, 4 and 20 units. No message is shown.

### After the duel

In a naval battle (`0x17FFB`) the opponent is remembered in `DS:0xA0A6`, and
the balance is reset to 100 only for a new opponent, so a timed-out duel
resumes. Each battle's setup (`0x15099`) sets the balance back to 100 and the
remembered opponent to 0 at its end (`0x15142`), so this lasts one battle
only. During a duel the mouse pointer is the plain one (`0x17DFE`;
[The pointer](at-sea.md#the-pointer)). The challenger is the attacking ship's captain. Between duels the stored
balance is the protagonist's points: the protagonist's own challenge runs on
it as it is (`0x100B9`), and an enemy's challenge turns it into
`200 − balance` before the duel, so that it holds the enemy's points as the
challenger, and back again after it (`0x13D81`, `0x13D93`). A timed-out duel
therefore resumes from the same standing whichever side challenges next.
After the duel
(`0x17ECF`), a win clears the turn box and shows message 83, "We defeated the
opponent.", with the caret; it gives the protagonist 10 × the opponent's
Battle Level in battle experience, and a loss or time-out 3 ×, through the
shared level routine (`0x20E14`). If a level is gained, or the opponent's
Swordplay is at least the protagonist's, the protagonist's Swordplay
and Courage each gain `random(3)`, capped at 100. A decided duel ends the
battle, unless the player challenged an assisting commodore. That duel only
sets the commodore's ship's crew to 0, whichever side won
(`0x18069–0x180A4`).

A scripted duel (`E8`, `0x37E8E` → `0x17F8A`) makes the protagonist the
challenger and starts the balance at 100, so the value the scripts read back
through system selector 6 is the protagonist's points.
