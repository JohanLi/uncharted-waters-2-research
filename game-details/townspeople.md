# Townspeople

Every port shows up to eight townspeople. Four of them wander,
and four stand in fixed places beside building entrances. In a port whose
nation is blockading the player's nation, three halberd guards can replace
some of the fixed townspeople around the Harbor.

Walking into a townsperson shows a short line of ordinary dialogue from
`MESSAGE.DAT` or `MESSAGE2.DAT`; each townsperson has its own kind of line (see
[Talking to townspeople](#talking-to-townspeople)). Townspeople also matter for
game mechanics: their movement draws from the general gameplay random number
generator every frame, which is why executable-side random results cannot be
predicted from a save (see [General RNG consumption](#general-rng-consumption)).

## Sprites

All townspeople use the 24 frames of `CHAR.006`, extracted as
[`char6.png`](../scripts/portraits-items-discoveries/output/char6.png). Each
character has two animation frames per pose.

| `char6` frames | Character          | Role                              |
| -------------: | ------------------ | --------------------------------- |
|            0–7 | Woman in blue hood | Walker (even slots 0 and 2)       |
|           8–15 | Man in orange      | Walker (odd slots 1 and 3)        |
|          16–17 | Man in hat, waving | Fixed, type 0, beside the Market  |
|          18–19 | Dog                | Fixed, type 1, beside the Pub     |
|          20–21 | Guard with halberd | Fixed, type 2, hostile-port guard |
|          22–23 | Old man            | Fixed, type 3, beside the Lodge   |

A walker's eight frames are four facing directions in the order up, right,
down, left, two frames each:

```text
walker frame     = 2 × ((slot & 1) × 4 + direction) + ((x + y) is even ? 1 : 0)
fixed-actor frame = 16 + 2 × type + random(2)
```

The walking animation therefore alternates with the parity of the tile being
stood on, while a fixed actor's animation frame is chosen at random each frame.
In the game's sprite buffer these frames follow the player's own eight frames,
so the executable's frame numbers are 8 higher than the `char6` numbers above.

## Save layout

The actor table is part of each save slot, at slot-relative `0x18`
(`DS:0x0E40`): eight records of three bytes.

|  Offset | Meaning                                                                      |
| ------: | ---------------------------------------------------------------------------- |
| `+0x00` | Tile x, or `0xFF` when the slot is inactive                                  |
| `+0x01` | Tile y, or `0xFF` when the slot is inactive                                  |
| `+0x02` | Walkers: direction (0 up, 1 right, 2 down, 3 left). Fixed actors: type (0–3) |

Slots 0–3 are walkers and slots 4–7 are fixed actors. Walkers keep the position
and direction they had wandered to when the game was saved.

## Spawn layout

Townspeople are placed relative to the building entrances of the current port
(the `ZA_DAT.DAT` coordinates copied to `DS:0x0A60`). The routine at
`MAIN.EXE 0x0DFE2` places one walker and one fixed actor at each of the Market,
Pub, Shipyard, and Lodge; the Harbor has none by default.

| Building | Walker slot and start     | Fixed slot and position        |
| -------- | ------------------------- | ------------------------------ |
| Market   | 0: woman, entrance −2, +1 | 4: waving man, entrance +2, +1 |
| Pub      | 1: man, entrance −2, +1   | 5: dog, entrance +2, +1        |
| Shipyard | 2: woman, on the entrance | 6: inactive (guard slot)       |
| Lodge    | 3: man, entrance −2, +1   | 7: old man, entrance +2, +1    |

Offsets are in tiles, x first; +1 in y is one tile below the entrance. Every
walker starts facing down. The save editor's port-change function uses the
same layout when it moves a save to a different port.

A supply port's `ZA_DAT.DAT` record (100) has only a Harbor, so every other
entrance is (0, 0). Its townspeople therefore spawn in the forest at the
map's top-left corner, where the player can never see or reach them
([Ports](ports.md#supply-port-town)).

## Movement

The walker routine at `MAIN.EXE 0x0B5A6` runs once per town frame, whether or
not the player is moving. For each of the four walkers in turn:

1. Draw `random(10)`. On 0 (10%), choose a new direction with `random(4)`;
   otherwise keep the current direction.
2. Draw `random(3)`. On 0 (one frame in three), try to step one tile in the
   current direction.
3. If the step succeeds, or the walker did not try to move this frame, keep the
   direction.
4. If the step is blocked, stay in place and change direction by
   `random(3) − 1`: turn left, carry on, or turn right, one chance in three each.

A step is blocked by a non-walkable map tile, by the edge of the 94 × 94 tile
area, or by any other townsperson or the player within one tile of the
destination. A walker is never blocked by itself.

Per frame, therefore, a walker keeps its direction with probability
90% + 10% × ¼ = **92.5%** and switches to each other direction with probability
**2.5%**, apart from the turns caused by obstacles, so walkers tend to travel
in long straight lines.

The fixed actors never move. The same routine draws a `random(2)` animation
frame for each of them while it is inside the 23 × 23 tile view
(`0x0B5DF–0x0B647`: frame `(random(2) + (type + 12) × 2) × 0x280`, the view
test at `0x0B57E`), so the frame is picked again on every town pass and the
animation flickers irregularly. Slots 4–7 are drawn before the walker loop
begins (`0x0B64D`), so their `random(2)` draws come before the walkers'.

### Night

The routine first tests the clock (`0x0B49A`). From 20:00 until 04:00 it does
not move or draw anyone and makes no random draws. Instead it calls the spawn
routine every frame, which puts every townsperson back at its spawn position
facing down. The proximity check also reports no townsperson at night, so
townspeople cannot be bumped into.

Townspeople are therefore absent from 20:00 until 04:00 and reappear at their
spawn positions. Because their positions are part of the save (slot-relative
`0x18`) and the reset happens only when a night frame is drawn, time that
passes without town frames does not reset them. Lodge **Check In** advances
the clock directly to 08:00 the next day, so checking in before 20:00 leaves
the townspeople where they were. Checking in after 20:00 follows town frames
already drawn at night, so they have been reset.

## Hostile-port guards

After the normal spawn, the same routine adds guards when all of the following
hold:

- it is daytime (04:00–19:40);
- the port belongs to one of the six nations rather than to pirates;
- that nation's status toward the player's nation has the blockade flag
  (`0x10`) set (see [Friendship](friendship.md#confirmed-status-flag-effects));
  and
- the player is standing on the tile just below the Harbor entrance, which is
  where a player arriving by sea appears.

Three guards (type 2) then replace fixed slots 4–6, in a V shape below the
Harbor:

| Slot | Position (Harbor entrance + x, + y) |
| ---: | ----------------------------------- |
|    4 | −2, +2                              |
|    5 | 0, +3                               |
|    6 | +2, +2                              |

This removes the waving man and the dog for as long as the guards stay. Like
the other fixed actors, the guards never move.

The Harbor's entry routine (`0x2E55F–0x2E643`) can undo this. Entering the
Harbor of a blockading port at 06:00 or earlier, or at 18:00 or later, has a
one-in-three chance (`random(3)`) of restoring slots 4–6 to their ordinary
occupants. This check identifies the player's nation from the player fleet's ID
(fleet ID ÷ 10) rather than from the protagonist's affiliation.

## Talking to townspeople

When the player tries to step next to a townsperson, the game shows that
townsperson's line (`MAIN.EXE 0x0B800`), but only if the talk counter
`DS:0x8EE8` has reached 10. Showing a line resets the counter to 0. Each
other move attempt adds one, up to 10, whether or not the player can move.
Entering a town whose port differs from the previous-port byte `DS:0x0E33`
sets it to 10 (`0x0E118–0x0E198`); the counter is not saved and starts at 10,
so returning from a building or loading a save in the same port keeps it. While the counter is below 10, the
townsperson is an obstacle that the player walks around; see
[Walking in port](port-walking.md#the-move-routine). The line depends on who
was bumped, not on where they are standing. The line is shown in a window of
fixed size, whatever its length: `0xCB6C` (called at `0xB834`) saves the
background and opens a window at column 16, y 160, 36 columns by 128 pixels
(x 128–416, y 160–288). Its text runs from column 18 to column 49
(`0xCAB2–0xCAC3`: the window's column + 2 and column + width − 3), so lines
wrap at 32 characters, starting 16 pixels below the window's top
(`0xCAC6`). Message numbers below are combined zero-based
indices: 0–999 are `MESSAGE.DAT` and 1000–1422 are `MESSAGE2.DAT` minus 1,000.

| Townsperson             | Message               | Content                                                            |
| ----------------------- | --------------------- | ------------------------------------------------------------------ |
| Market woman (0)        | 642 + port ID         | One fixed line per regular port, such as local history             |
| Pub man (1)             | 1274 + day % 10 (+30) | Gameplay tips                                                      |
| Shipyard woman (2)      | 640 or 641            | The first ship in the local Used Ship stock, or that there is none |
| Lodge man (3)           | 1264 + day % 10 (+30) | Gameplay tips                                                      |
| Waving man (4)          | 1284 + day % 10 (+30) | Gameplay tips; 578 at a supply port, but unreachable there         |
| Dog (5)                 | 619 + port ID % 3     | “Bowwow!”, “Yap-yap!”, or “Sniff-sniff!”                           |
| Guard (6, or any guard) | 622                   | “No visitors are allowed entrance to this port…”                   |
| Old man (7)             | 616, then 617 or 618  | The port's specialty good, or that it has none                     |

The day is the saved zero-based day of the month, so the tip changes daily and
repeats every ten days. The three tip families add 30 to the index, selecting
a second set of ten lines each (1294–1323), except in the first game year,
1522, and at ports with ID 42 or higher. Those later lines name collectors,
cartographers, teachers, and profitable trade routes.

The Shipyard woman names the model of the first occupied entry in the saved
Used Ship stock (`DS:0x7C84`, slot-relative `0x6E5C`). The old man's line 617,
“%s %s the specialty of this port.”, names the specialty good from port
metadata `+0x1C` and uses “are” for Glass Beads and Arms and “is” otherwise;
line 618 is used when the port has no specialty (`0xFF`).

## Tips that don't match the game

The 60 rotating tips (1,264–1,323) were checked against the decoded rules; no
conflict was found in those not listed here. The Market woman's 100 lines were
only checked in part, so the three listed (647, 681, 685) may not be the only
ones. Prices and Economy values are those of a new game, from
`scripts/goods/output`.

### Wrong

| Message | Tip                                                                                                                               | What the game does                                                                                                                                                                                                                                 |
| ------: | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   1,283 | “The basic defensive tactics in a duel are 'Parry' against 'Thrust', 'Block' against 'Slash',and 'Dodge' against 'Strike'.”       | The damage routine never compares the attack with the defense. The defense enters the negation score on its own, and with ordinary armor Dodge negates most often and Parry least, whatever the attack ([Dueling](dueling.md#executable-formula)). |
|   1,284 | “The basic offensive tactics in a duel are 'Strike' against 'Parry', 'Slash' against 'Dodge', and 'Thrust' against 'Block'.”      | Not compared either. The attack scale rises by 25 from Thrust to Slash to Strike, and a weapon of the matching family adds its rating to its own move ([Dueling](dueling.md#executable-formula)).                                                  |
|   1,299 | “Give an inexperienced navigator on the job training, and assign him to be the chief navigator. His skills will improve quickly!” | The Chief Navigator gets the ordinary navigation experience. The Commodore, Captains, and First Mate get double ([Navigation experience](levels.md#navigation-experience), [Chief Navigator](sailors.md#chief-navigator)).                         |
|   1,300 | “The 'Rearrange' command will determine the initial location of ships in a battle.”                                               | The order does not place the ships. Each one takes the flagship's hex plus `random(8) − 4` on each axis (`0x14A97–0x14AED`; [Starting positions](naval-battle.md#starting-positions)).                                                             |
|   1,277 | “A figurehead is not just for decoration. It will protect you from accidents and monsters out on the high seas.”                  | True of weather anomalies and Missing Ship, not of monsters. The only sea check that reads the figurehead byte is the anomaly roll (`0x1ED64`); the [sea events](at-sea.md#sea-events) do not.                                                     |
|   1,311 | “Diogo Ribeiro in Barcelona will pay an arm and a leg for new geographical information.”                                          | All five cartographers pay the same: 80 gold and 5 Adventure Fame for each new cell ([Cartography](fame/adventure-fame.md#cartography)).                                                                                                           |
|   1,321 | “Iron Ore from Cairo and Amber from Aden are a good trade.”                                                                       | Cairo never sells Iron Ore at any Economy: it is neither its specialty, which is Art, nor in its market list. Aden's Amber needs Economy 250 and starts at 210.                                                                                    |
|   1,316 | “If you don't know what to do next, visit a fortune teller and ask her about your life.”                                          | **Life** reads only Luck. The unused messages 1,133–1,135 may be the missing answer ([Leftovers](leftovers.md#messages-11331135)).                                                                                                                 |
|     647 | “Pirates known as Corsairs call this port home. Be careful!”                                                                      | The game's Corsairs, fleets 65–66, are based at Algiers. The fleets based at Tunis, 67–69, are of the class it calls Privateer ([Capital sorties](npc/fleet-objectives.md#only-fleets-based-at-the-capital-sortie)).                               |
|     681 | “In our marketplace you will find our specialty - salt-cured anchovies.”                                                          | Danzig has no specialty (`0xFF`). It sells ordinary Fish.                                                                                                                                                                                          |

Message 1266, about the red crew number, is also wrong
([below](#the-red-crew-number)).

### True with a catch

| Message | Tip                                                                                                                                     | What the game does                                                                                                                                                                                                                                                                                              |
| ------: | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   1,282 | “If you have a letter of marque, your piracy will be considered a patriotic act for your country.”                                      | With the player's own Marque, beating a fleet of a nation that is allied, or whose stored Relation is at least 60, changes home Friendship by −1 × 5–9. Without the Marque the same win gives +5–9 ([Personal Friendship](friendship.md#personal-friendship-parameters)).                                       |
|   1,296 | “To prepare for a battle, increase the ratio of your crew for 'Combat' by using the 'Assign Crew' command.”                             | The battle setup misreads the lookout share, so moving crew from Lookout to Combat usually changes nothing. Moving them from Navigation can lower the combat share: 85% Navigation gives 239%, while 30% usually gives 50% ([Combat share](naval-battle.md#combat-share)).                                      |
|   1,297 | “If you increase the ratio of crew assigned to 'Lookout', it will be easier to find ports and villages.”                                | Only up to 12 lookouts on the best single ship, where the range reaches its cap ([Lookout range](at-sea.md#lookout-range)).                                                                                                                                                                                     |
|   1,318 | “Make sure your mates know how much you appreciate them - don't scrimp on their 'Wages'! Underpaid mates can't help but feel disloyal.” | Loyalty changes by 2 × wage byte − best attribute + Leadership, but a negative total wraps to 100. With Leadership 20, a mate with Loyalty 50 and a best attribute of 85 falls to 5 on 100 gold a month and goes to 100 on 50 gold ([Mate loyalty](sailors.md#mate-loyalty)).                                   |
|   1,290 | “If you've just started sailing, you can gain experience and fame quickly by signing up for easy missions at a guild.”                  | Guild jobs give Trade or Piracy Fame, never Adventure Fame, which João's, Ernst's, and Pietro's stories test. Failing one costs Fame ([Trade Fame](fame/trade-fame.md#guild-assignments)).                                                                                                                      |
|   1,269 | “When you need to recall something important, open your journal.”                                                                       | The journal records arrivals, restocking, battles, port sightings, and Market purchases, but no Guild job or royal mission ([Leftovers](leftovers.md#messages-11061125-journal-entries-for-missions)).                                                                                                          |
|   1,280 | “If you want to get detailed information about the port you are in, go to a lodge and ask.”                                             | Port Info is disabled at the six national capitals ([Lodge](buildings.md#lodge-command-dialogue)).                                                                                                                                                                                                              |
|   1,320 | “It's a good idea to trade Iron Ore from Kaffa with Art from Athens.”                                                                   | Kaffa's Iron Ore needs Economy 400 and starts at 340.                                                                                                                                                                                                                                                           |
|   1,323 | “A really simple yet profitable trade route exchanges Dye from Ragusa with Glassware from Venice.”                                      | Ragusa's Dye needs Economy 200 and starts at 150.                                                                                                                                                                                                                                                               |
|     685 | “Some ports in the New World will give you a good price for gold.”                                                                      | True of buying, after investment. Rio de Janeiro and Veracruz have Gold as their specialty at the lowest base prices in the game, 380 and 400, but need Economy 450 and 400 and start at 45 and 80. Selling Gold in the New World pays only about 190–280 at the start, against about 1,100 in northern Europe. |

### The red crew number

The Lodge man's message 1266 belongs to the first set of tips, so it is shown
only in 1522 or at ports with ID 42 or higher, on the 3rd, 13th, and 23rd:

> When you don't have enough crew assigned for navigation, its number will be
> shown in red.

No screen does this. Four print the number of crew on navigation, each with one
fixed format and no comparison with the ship's minimum crew:

| Screen                                                            | Printed at | Format                                              | Shows the minimum |
| ----------------------------------------------------------------- | ---------- | --------------------------------------------------- | ----------------- |
| Pub crew card ([Crew assignment](buildings.md#crew-assignment))   | `0x2B4AC`  | message 1397, no color code                         | Yes               |
| Ship Info card ([Ship Info](fleet-info.md#ship-info))             | `0x217E4`  | `DS:0xABBB`, label in color 1 and number in color 0 | Yes               |
| Assign Crew, ship list ([Assign Crew](fleet-info.md#assign-crew)) | `0x23D3D`  | `DS:0xAD5B`, no color code                          | No                |
| Assign Crew, crew panel                                           | `0x246BC`  | `DS:0xAE0C`, no color code                          | No                |

The only red text in the ship list is “Scrapped” (`DS:0xAD75`), which replaces a
ship's numbers. Too few navigation crew do slow the fleet
([Fleet speed](at-sea.md#fleet-speed)), but the player has to compare the two
numbers on the Ship Info card to notice.

The US Super Nintendo manual (page 18) describes the same red number, so the tip
may come from, or be shared with, a console version. The console game's own code
has not been checked.

## General RNG consumption

The walker routine and every other executable-side random choice share one
generator (see
[Visit duration](buildings.md#visit-duration)).
Its state starts at zero when the program is launched, is never reseeded, and
is not stored in the save. In daytime, each town frame consumes between 8 and
12 draws for the walkers, plus one per visible fixed actor. These draws are
one of the reasons the generator's state when the player enters a building
depends on the program's history since launch rather than on the save.

The larger reason is the shared choice prompt. While it waits for the player
to pick an option, its loop at `MAIN.EXE 0x1921F` draws `random(100)` and
discards it on every pass, then polls the mouse and keyboard without waiting
for a timer (`0x1863E`). The generator therefore advances as fast as the
machine runs, for as long as the player hesitates. The title screen's Load
Game / New Game / Quit Game menu (`0x1C1AF`), every yes/no confirmation
(`0FC4:4529`), story script forced menus (`0FC4:41F1`), list and quantity pickers
(`0FC4:43B1`), and battle menus (`0FC4:4419`) all use it. Message boxes that
only wait for a click (`0:7690`), the sea menu, and the building menus do not.
Random results such as the
40-, 60-, or 80-minute building visit, hostile-building encounters, or Used
Ship stock cannot be predicted from a save.

## Evidence

- `MAIN.EXE 0x0DFE2–0x0E100`: spawn layout and hostile-port guards.
- `MAIN.EXE 0x0B5A6–0x0B7FF`: per-frame walker movement and fixed-actor
  animation.
- `MAIN.EXE 0x0B4AF`: townsperson proximity check (returns 7 for a guard,
  otherwise slot + 1); `0x0B57E`: on-screen test; `0x0B49A`: 04:00–19:40
  daytime test.
- `MAIN.EXE 0x0B800–0x0B9E7`: townsperson lines; base indices at
  `DS:0x8EF8–0x8F09`.
- `MAIN.EXE 0x2E55F–0x2E643`: guard removal on a night-time Harbor entry.
- `MAIN.EXE 0x0A166–0x0A1B1`: the general generator and `random(n)`.

## Open questions

None remain.
