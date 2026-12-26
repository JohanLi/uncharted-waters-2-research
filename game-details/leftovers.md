# Leftovers

Features, art, text, and data that are in the game's files but that the
game never uses or that cannot be reached: cut or scrapped content, unused
duplicates, placeholders, and text that may have been written for another
version. Every entry is settled from the executable,
the data files, or the story script bytecode; entries marked "already
documented" link to the page that covers them in full.

## At a glance

| What                                                                                      | Where                                                 | Status                                                                  |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------- |
| Three vendor-sized pictures: a woman in a pink gown, a craftsman, a nobleman before armor | `GRAPH.DAT` records 18, 19, 21                        | No code can draw them                                                   |
| Japanese at-sea and in-port screen frames                                                 | `GRAPH.DAT` records 4, 5                              | Only the English records 2 and 3 are drawn                              |
| Nine pictures of peoples and a plant                                                      | `KAO.LZW` records 140–144, 186, 204, 205, 207         | No discovery uses them; most belonged to discoveries that were replaced |
| **Duel** in the Pub and Lodge sailor menus                                                | `MENU.DAT` entries 12, 3                              | Cut off by the menus' item counts; no handler                           |
| **Secret Call** in the Palace menu                                                        | `MENU.DAT` entry 16                                   | Cut off; the Duke ending runs another way                               |
| Nine menus, including two settings screens and older Guild menus                          | `MENU.DAT` entries 18, 19, 21, 30, 37, 38, 49, 59, 60 | Never loaded                                                            |
| Placeholder lines "this is number N (line N+1)"                                           | `MESSAGE2.DAT` 22, 33, 46, 66                         | No code refers to them                                                  |
| An empty Item Shop line, and an older two-line version of the Transfer Cargo warning      | `MESSAGE.DAT` 241; `MESSAGE2.DAT` 28–29               | No code shows them                                                      |
| Advice to recover your nationality and raise one kind of Fame                             | `MESSAGE2.DAT` 133–135                                | No code shows it                                                        |
| A warning that defecting may put the protagonist's goal out of reach                      | `MESSAGE2.DAT` 332–333                                | No code shows it                                                        |
| Comments on the seven gun types                                                           | `MESSAGE2.DAT` 126–132                                | No code shows them                                                      |
| A choice of check-out time                                                                | `MESSAGE2.DAT` 137–140                                | No code shows it; Check In has no prompt                                |
| An offer to sell a port's location                                                        | `MESSAGE2.DAT` 141–145                                | No code shows it                                                        |
| Journal entries for Guild jobs and royal missions                                         | `MESSAGE2.DAT` 106–125                                | The journal can print them, but nothing adds such an entry              |
| 325 unused general messages in all, including a tutorial and a hosted title screen        | `MESSAGE.DAT`, `MESSAGE2.DAT`                         | No code shows them; each is listed with its probable place              |
| Fragments, greetings, and tips that the Chinese version still shows                       | `MESSAGE.DAT`, 39 lines                               | No code shows them in English                                           |
| Three hair tonics for Count Morie                                                         | Items 70–72                                           | No source gives them; likely a cut collector errand                     |
| Expiation, Pardon, a second Balm, and `null`/`Reserve` records                            | Items 28, 45–49, 79                                   | Never obtainable; no handler                                            |
| Shield and Protector item types                                                           | Item types 4, 5                                       | Equipment and shops handle them; duels ignore them; no item has them    |
| Second Telescope, Old Map, Treasure Chest                                                 | Items 27, 89, 99                                      | No effect or no source (already documented)                             |
| A second title table, a discovery type, two blank discoveries, and the waitresses' ages   | `DATA1.LZW` parts 15 and 17                           | Traces of content the English version replaced                          |
| Two alternate frames of opening scenes, a twinkling star, and a spare © line              | `OPGRAPH.LZW` parts 0, 1, 3, 13                       | The opening never draws them                                            |
| Unreachable greeting and story lines, unused routines and data                            | Various                                               | Already documented                                                      |

## Graphics and menus nothing uses

### Summary

- **Three vendor-sized pictures are never shown**: `GRAPH.DAT` records 18, 19,
  and 21 (136 × 112, the size of the building vendors): a well-dressed woman
  in a pink gown, a craftsman at a workbench, and a nobleman before a rack of
  armor. No code path can draw them.
- **The Japanese sea and port screens are still in the data**: `GRAPH.DAT`
  records 4 and 5 are the 640 × 400 at-sea and in-port frames with Japanese
  labels (旋回力, 推進力, 商業価値, 名声, 所持金 …). The game draws only
  records 2 and 3, the English versions of the same frames.
- **Nine pictures of peoples and a plant are never shown**: `KAO.LZW` records
  140–144, 186, 204, 205, and 207
  ([below](#nine-pictures-in-kaolzw)).
- **Menu items that are cut off**: the Pub patron menu's **Duel**, the Lodge
  sailor menu's **Duel**, and the Palace's **Secret Call** are stored in
  `MENU.DAT` but the menus are shown with one item fewer, so they never
  appear.
- **Menus never loaded**: nine `MENU.DAT` entries are read by no code: an
  extra copy of the fleet-kind menu, a Trade/Piracy/Adventure list, a
  Water/Food/Lumber/Shot menu, two settings menus (one with color sliders,
  one with event-graphics, layout, mouse, and scroll options), two older
  Guild menus (`Transfer Goods / Buy Goods`, `Job Info / Country Info`), a
  one-item `Environment`, and a Japanese display choice, “Analog Display”
  or “8-Level LCD Display” (アナログディスプレイ, ８階調液晶ディスプレイ).

### Evidence: `GRAPH.DAT`

The game opens `GRAPH.DAT` (the `C:GRAPH.DAT` string at `DS:0x0C10`) into
the handle at `DS:0x05D8` (`0x1B1A0`, `0x1C693`, `0x1C6E2`, `0x379DA`). Only
two routines read that handle: a byte-stream reader (`0xAE69`) and the record
drawer `0xAEB7` (`0000:58B7`), which takes `ax` = x, `dx` = y, and `bx` =
record. How a record is stored and drawn is in [Pictures](pictures.md). All
32 calls to `0xAEB7` were traced:

| Record(s) | How the record is chosen                                                                                                                                        |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0–3       | Constants (`0x18F5A`; `0xA5AB`, `0x1B6B9`; `0xD97D`, `0xD988`, `0x22F25`, `0x23041`; `0xE1F7`, `0xE202`, `0x22F13`, `0x23002`, `0x2D31A`, `0x37EAE`, `0x37EBE`) |
| 6–17, 20  | The vendor routine `0xE34E`: `bx = building + 6`, or 20 for building 10 when the Mosque test passes (`0xE362–0xE37B`)                                           |
| 22–27     | Constants (`0x207DB`, `0x17A84`, `0x17A99`, `0x22D1C`, `0x11974`, `0x2D2C7`)                                                                                    |
| 28–52     | The ship routine `0xD3E5`: `bx = ship model + 28`; its five callers pass a ship record's model byte `+0x11` (0–24)                                              |
| 53–56     | `0x15A56`, called with 53–56 only (`0x15B56`, `0x15BBD`, `0x15C76`, `0x15CCD`, `0x15D73`)                                                                       |
| 57–64     | Constants (`0x1E55F`, `0x1F1E6`, `0x1E625`, `0x1C6FC`, `0x1C936`, `0x1C70A`, `0x33C50`, `0x3A6C3`)                                                              |

The vendor routine's building index comes from the building-entry routine
(`0x209F5`, the building under the player, 0–11; the dispatcher rejects
anything above 11 at `0x20965`), from fixed values in building handlers
(`0x2D322` and others), and from `DS:0xBC7A`, which the story script route
matchers set to the current building (`0x39096`, `0x3912F`, `0x391D7`,
`0x39282`). It can therefore produce only 6–17 and 20. The remaining draw at
`0x379C6` reads the `EVENTn.DAT` files (`C:EVENT*.DAT` at `DS:0x0C02`), not
`GRAPH.DAT`.

No routine produces records **4, 5, 18, 19, or 21**.

### Evidence: `GRAPH2.DAT`

`GRAPH2.DAT` (`DS:0x0B14`) is opened into the same handle only in the
start-menu routine (`0x1C2FB`) and closed again at `0x1C316`. Its two records
(the YES/NO box and the 640 × 400 character-selection screen) are drawn by the
ordinary record-0 and record-1 calls while it is the open file, during the
title menu (`MENU.DAT` 56, loaded at `0x1C181`;
[The title menu](title-menu.md)).

`ENDGRP.DAT` and `OPGRAPH.LZW` belong to `END.EXE` and `OPEN.EXE`; see
[The opening and the endings](#the-opening-and-the-endings).

### Nine pictures in `KAO.LZW`

`KAO.LZW` records 128–226 are the 48 × 48 discovery pictures. Nine of them are
never shown. All but record 140 belonged to discoveries that the
[Chinese version](#lines-the-chinese-version-still-shows) still has and the
English version replaced:

| Record | Picture                     | Discovery in the Chinese version                                                                                               | English discovery in its place                                         |
| -----: | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
|    140 | A small person in a forest  | None                                                                                                                           | —                                                                      |
|    141 | A woman with a spear        | 17, Hottentots                                                                                                                 | Big Zimbabwe                                                           |
|    142 | A seated man with feathers  | 38, North American Indians                                                                                                     | Totem Pole                                                             |
|    143 | A man with a spear          | 6, Nuer; 10, Dogon; 11, Maasai; 14, Pygmies; 25, a people of Southeast Asia; 75, Aborigines; 93, the islanders of the Ladrones | Baobab; Ant Hill; Clay Mosque; Moonbow; Inle Lake; Kangaroo; Fruit Bat |
|    144 | A woman with a bow          | 52, Amazons                                                                                                                    | Archaeopteryx                                                          |
|    186 | A man in a jungle           | 85, Igorot                                                                                                                     | Durian                                                                 |
|    204 | A person in furs on the ice | 90, Inuit                                                                                                                      | Blue Whale                                                             |
|    205 | A tall man with a staff     | 15, Bushmen                                                                                                                    | Quagga                                                                 |
|    207 | A round, fleshy plant       | 50, belladonna                                                                                                                 | Piranha                                                                |

The fourteen replacements have their own pictures, records 213–226. The Chinese
`KAO.LZW` doesn't have those: it holds 256 records instead of 270, and its
remaining records are the same.

**Why nothing draws them.** The routine that draws a 48 × 48 picture, `0xD06D`
(`0000:7A6D`), adds `0x80` to its argument to get the record, and it has two
callers:

- The discovery card (`0x3A3D4`) passes byte `+0x19` of the discovery's
  `COLONY.DAT` record. None of the 100 records holds 12–16, 58, 76, 77, or 79.
- The item card (`0x2F272`) passes the item's picture slice plus `0x63`
  (`0x2F264–0x2F269`). The slices run from 0 to 42, so it reaches only records
  227–269.

### Evidence: `MENU.DAT`

Every read of `MENU.DAT` (handle `DS:0x05E0`) goes through `0x39360`, called
by the loader `0x3940A` (`2DFF:5E1A`) and once directly (`2DFF:5D70`, entry
47 at `0x1A437`). Each call site passes a constant entry, except `0x266CC`
(29 or 46, the sea menu with **Anchor** or **Sail**, chosen by bit `0x2000`
of `DS:0x1188`) and `0x2CA20`/`0x2CACA` (44 or 45, nation or pirate fleet
kinds). Menus are shown by `FC4:B4A4` with `bl` = number of items.

**Items cut off by the item count:**

| Entry | Stored items                                    | Shown with | At        | Hidden item |
| ----: | ----------------------------------------------- | ---------: | --------- | ----------- |
|     3 | Meet / Hire / Duel                              |          2 | `0x2EA14` | Duel        |
|    12 | Treat / Gossip / Hire / Duel                    |          3 | `0x2C637` | Duel        |
|    16 | Meet Ruler / Defect / Gold / Ship / Secret Call |          4 | `0x30B2A` | Secret Call |

The dispatch tables behind these menus (`DS:0xB62C`, `DS:0xB54C`, and the
Palace's at `DS:0xB6F0`) hold only the shown items' handlers. The Palace's
Duke event is not reached through the menu either; it is
[the Duke ending](#the-duke-ending).

### The Duke ending

After every Palace command that is not canceled, at any Palace, the loop
checks the protagonist (`0x30B54–0x30B6E`): if the rank byte `+0x0D` is 9
(Duke) and bit 1 of `DS:0xE28` is set, it calls the ending routine
`FC4:0x7501` (file `0x1C741`) with end state `0x0F`. This is the same routine
the story scripts' `F4 <ending>` reaches with the protagonist's ending number
(`0x38EDC`), and that the game-over states `0x10`–`0x1F` use
([At sea](at-sea.md#game-over-at-sea)).

Bit 1 is armed from the start and stays armed until this ending runs.
`DS:0xE28` is byte 0 of a save slot. A new game sets it to `0xFF` (`0x1B1DF`)
and loads `DATA1.015` over the slot area (`0x1C2CA–0x1C2EF`), whose byte 0 is
also `0xFF`. The Options screen toggles only bits 0 and 2 (`0x26B69`,
`0x26B7E`), and loading a slot reads the saved byte (`0x1BD5F`) and keeps bit 1
when it is set (`0x1BD93`, `0x1BDAE`). No other instruction writes the byte
except the ending routine, which clears bit 1 (`0x1C7E1`). So the first Palace
command a protagonist completes as a Duke ends the game. Normally this is the **Meet Ruler** that awards the title, because
promotions are given there on the return from a royal mission
([Royal missions](storylines/royal-missions.md#shared-lifecycle)). Unless a
story ending has run first, every protagonist who reaches Duke sees it.

End state `0x0F` takes the routine's ordinary branch (high nibble 0) with three
extra steps:

1. On a black screen, it opens a style-1 window (column 23, y 120, 34 columns
   by 120; `0x1C7AC–0x1C7BC`) with message 746, “Select a slot to save this
   game. Choose this slot to continue your quest as a Duke.” (`0x1C7C1`),
   and waits (`0x19878`).
2. It clears bit 1 of `DS:0xE28` (`0x1C7E1`) and, unlike the story endings,
   keeps bit 6 (`0x1C7E6–0x1C7EC`). When the fleet is in port it sets the
   previous-port byte `DS:0xE33` to `0x82`, a value that no port has
   (`0x1C7D5–0x1C7DC`). It then opens `C:KOUKAI2.DAT` and runs the slot picker
   and save (`0x1C7F7`, `0x1BFE8` mode 3, `0x1BE12`).
3. It passes `0x100` + the protagonist (`DS:0x1439`) as the ending number,
   with the protagonist's nation (`+0x29` & `0x0F`) as the second value, where
   story endings pass 0 (`0x1C847–0x1C85F`). Then, like every ending, it hands
   both values to `END.EXE` through `int 65h` (`0x1C862–0x1C892`) and exits
   (`0x1C899`).

`END.EXE` reads the two values with functions `0x301` and `0x401` (its
`0x3B7–0x3C4`, into `DS:0x37D0` and `DS:0x37DE`). A nonzero high byte skips
`ENDGRP.DAT` record 7, the 640 × 300 panorama (`0x472–0x47F`;
[below](#evidence-endexe)). The nation plus 6 is the first argument of the
ruler's congratulation and new-rank lines at `0x15F3–0x1636` (“Oh, %s %s.
You've accomplished your mission…”, “%s, I've decided to give you a new
rank…”).

The saved slot is the way to keep playing. Loading a slot with bit 6 set and
bit 1 clear zeroes the shared story script's section and subsection
(`DS:0xEE2`/`0xEE3`, `0x1BD9A–0x1BDA9`), so any shared mission in progress is
dropped. Because bit 1 stays clear in that slot, the Duke ending never runs
again.

**Entries never loaded:**

| Entry | Items                                                                                              |
| ----: | -------------------------------------------------------------------------------------------------- |
|    18 | Fleet / Merchant Fleet / Battle Fleet (entries 2, 11, 39 are used)                                 |
|    19 | Trade / Piracy / Adventure (entry 42 is used)                                                      |
|    21 | Water / Food / Lumber / Shot                                                                       |
|    30 | BGM / Message Speed / Movement Speed / Blue / Red / Green                                          |
|    37 | Transfer Goods / Buy Goods                                                                         |
|    38 | Job Info / Country Info (entry 1, Job Assignment / Country Info, is used)                          |
|    49 | Environment                                                                                        |
|    59 | アナログディスプレイ / ８階調液晶ディスプレイ (Analog Display / 8-Level LCD Display), in Shift-JIS |
|    60 | Event Graphics / BGM / Layout / Mouse Speed / Scroll Range / Sail Speed                            |

Entry 59 starts at file offset `0xA11` (width 22, two items). Its items are
double-byte Shift-JIS, `83 41 83 69 83 8D …` and `82 57 8A 4B 92 B2 89 74 8F BB …`:
full-width katakana and kanji, a choice between an analog monitor and an
eight-level grayscale LCD.

## Text, items, and data

In short:

- **Four placeholder lines** in `MESSAGE2.DAT` read "this is number N (line
  N+1)." They sit between tables of real lines, and no code refers to them.
- **Three lines of advice** in `MESSAGE2.DAT` tell the player to recover their
  original nationality and to increase their fame of a named kind. No code
  shows them.
- **A warning about defecting**, that the protagonist may not be able to
  achieve their goal, is in `MESSAGE2.DAT` but never shown. The Palace's
  **Defect** command asks only for a pledge of loyalty.
- **Three smaller sets of lines** in `MESSAGE2.DAT` are never shown: comments on
  the seven gun types, a choice of check-out time, and an offer to sell a
  port's location.
- **The journal's mission entries** can't appear. It has the text and the code
  to record Guild jobs and royal missions, but nothing ever adds one.
- **325 of the 1,423 general messages** are never shown, the sets above
  included. The rest contain a tutorial spoken by vendors, a title screen on
  which the chosen protagonist speaks, a night visit to a waitress, and a
  debtor who is caught
  ([Every unused general message](#every-unused-general-message)).
- **Many of the unused general messages are older lines** that the Chinese
  version still shows: halves of split sentences, and the townspeople's
  greetings and tips
  ([Lines the Chinese version still shows](#lines-the-chinese-version-still-shows)).
- **Traces of replaced content** remain in the data: a second title table, a
  discovery type with one discovery left, two blank discoveries, and the
  waitresses' ages ([Data behind replaced content](#data-behind-replaced-content)).
- **Three hair tonics** for Count Morie, the Copenhagen collector, are item
  records 70–72 with descriptions but no shop, reward, story, or code that
  ever hands them out or tests them: a cut collector errand.
- **Expiation and Pardon** (items 46–47), a duplicate **Balm** (45), and
  several `null`/`Reserve` records are never obtainable, and the emergency
  item handler has no case for them.
- **Two item types, Shield and Protector,** are named in the type table, but
  no item has either type.
- The second **Telescope**, the **Old Map**, and the **Treasure Chest** are
  in the item table but do nothing or can't be obtained (already documented).
- Several code paths and data records are present but unreachable: officer
  lookup routines nobody calls, three fleet item bytes nobody reads, two
  anomaly regions that never fire, an unlinked navigation node, residences
  with no occupant, and a handful of story script lines and routes.

### Placeholder messages

| Combined index | Bank and raw index | Text                               |
| -------------: | ------------------ | ---------------------------------- |
|          1,022 | `MESSAGE2.DAT` 22  | “this is number 1022 (line 1023).” |
|          1,033 | `MESSAGE2.DAT` 33  | “this is number 1033 (line 1034).” |
|          1,046 | `MESSAGE2.DAT` 46  | “this is number 1046 (line 1047).” |
|          1,066 | `MESSAGE2.DAT` 66  | “this is number 1066 (line 1067).” |

The numbers are the lines' own combined indices, and "line N+1" their
one-based line in the source text the banks were built from. Each sits at
the edge of a block of related lines: after the gun-loading refusals
(1,020–1,021) and before the name prompts (1,023–1,026); before the six
per-protagonist mottos (1,034–1,039); after the six per-protagonist naming
requests (1,040–1,045); and before the Harbor's water and food quotes
(1,067–1,069).

A scan of every 16-bit immediate in `MAIN.EXE`'s code (operands of `mov`,
`push`, `add`, `sub`, `cmp`, `imul`, and `lea` from file offset `0x5600` to
the data segment at `0x3BB70`) finds 1,022, 1,033, and 1,046 nowhere. The
only 1,066 is the frame size of `sub sp, 0x42A` at `0x3B122`, not a message
argument. The direct call sites recorded in
`dialog-system/scripts/output/general-message-call-sites.json` don't include
them either, and the trace of every message call site below, computed ones
included, can produce none of the four
([Every message call site](#every-message-call-site)).

### Messages 241, 1,028, and 1,029

- **Message 241 is never shown.** It is an empty entry in the middle of the
  Item Shop's block (236–248). The Buy command shows 238 or 242, 240, 239,
  and 332, and nothing for a completed purchase; no code produces 241.
- **Messages 1,028 and 1,029 are an older version of a line the game does
  use.** They read “There are items left in the unloading area!” and “Is it
  okay to leave items unloaded?”. The Fleet menu's **Transfer Cargo** screen
  asks the same thing on exit with the single line 1,373, “There are items
  left in the unloading area! Is it still okay to end the transfer
  process?”, or 219, “Is this OK?”, when nothing is left. No code refers to
  1,028 or 1,029.

#### Every message call site

`MAIN.EXE` is the only program that opens `MESSAGE.DAT` and `MESSAGE2.DAT`
(`OPEN.EXE`, `END.EXE`, and the installer contain neither file name). All
general text goes through the combined lookup `0x39336` (`2DFF:5D46`), which
is also called by three wrappers that take the message as their first stack
argument: `0xD2C9` (`0000:7CC9`), `0xD357` (`0000:7D57`), and `0xE395`
(`0000:8D95`). The bank readers `0x3929E` and `0x392EA` are called only from
these four routines.

There are 729 calls to the four entry points (439, 192, 78, and 20). In 667
the message is a constant, and none of those constants is 241, 1,028, or
1,029. The other 62 compute it, and every one is bounded:

| Kind of computation                | Sites                                                                                                                                                                                                                                                                                                                                                                           | Messages reached                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| One of two constants by a flag     | `0x2B023` (0/1), `0x2AC0A`/`0x328E7` (7/8), `0x318A9` (194/256), `0x25414` (211/219), `0x25354`/`0x25414` (219/1,373), `0x2F9F0` (238/242), `0x2FB30` (244/248), `0x2C8A4` (330/331), `0x1EA71` (336/337), `0x1F0CB` (360/361), `0x1F14A` (362/363), `0x1E73F` (442/577), `0x33F7A` (493/494), `0x2A6F3` (762/763), `0x14D63` (810/811), `0x1623A` (831/835)                    | as listed                                                                       |
| Church message + 712 for a Mosque  | `0x32AB3`–`0x32CBB`                                                                                                                                                                                                                                                                                                                                                             | 91–96, 803–808                                                                  |
| Base + a byte or a small value     | `0x14CAD` (787 + 0–3), `0x23AA8` (410 + nation), `0x2E7B2` (410 + 0–15), `0x2B902`/`0x2CEDC`/`0x2D000`/`0xDC77` (385 + a byte), `0x2BAEB` (410 + a byte), `0x2FE92`/`0x2FECB`/`0x300CF` (465 + a byte), `0x33367`/`0x334F3`/`0x3350D`/`0x337AB`/`0x337CD` (302, 78, 793, 486, 1,081 + a byte ÷ 25), `0x2BE35`/`0x2E93A` (859 + `random(2)`), `0x2C1D2`/`0x2C1E8` (44/45 or 861) | 44–45, 78–88, 302–312, 385–720, 486–496, 787–790, 793–803, 859–861, 1,081–1,091 |
| Local tables filled with constants | `0x2C80F` (314–319), `0x2D8B3`/`0x2D95F` (62–65), `0x2E90E` (69–71), `0x1F020`/`0x1EFB0` (358)                                                                                                                                                                                                                                                                                  | as listed                                                                       |
| Data-segment tables                | `0x1B5E1` (`DS:0xA75C`, by protagonist: 50–55), `0x31BB9`/`0x31E83` (`DS:0xB758`: 168–192, one per ship model 0–24), townspeople `0xB946`–`0xB9BF` (bases `DS:0x8EF8–0x8F09`: 578, 616–624, 640–643, 1,264–1,294)                                                                                                                                                               | as listed                                                                       |
| Values set by the caller           | `0x1C992`/`0x1C9E7` (1,013–1,016), `0x1E139` (572/574), `0x1EC3D` (340–351, from callers passing 340, 344, 348), `0x1F21F` (350–381), `0x2B0F5`/`0x2F89D`/`0x33EF8` (128/129), `0x33EE8` (126/127)                                                                                                                                                                              | as listed                                                                       |
| Generated lists                    | `0x36A51` (`(selector + 255) × 2 + 0 or 1`, selector a byte: 510–1,021); list renderer 20 of the chooser table at `DS:0xA5E0` (`0x19DF7`: 465 + region)                                                                                                                                                                                                                         | 465–472, 510–1,021                                                              |

None of these can produce 241, 1,028, or 1,029. Story scripts show general
messages only through `D9`, whose nine formatters use 941–957
([`D9`](../dialog-system/scripts/REVERSE_ENGINEERING.md)).

#### Message 241

The Buy command (`0x2F9CC`) shows `238 + 4 × (not the first selection)`
(`0x2F9E3–0x2F9EC`), 332 for a duplicate weapon or armor (`0x2FA54`), 240
for the price (`0x2FA83`), and 239 for too little gold (`0x2FAAC`). A
completed purchase shows no message: it stores the item and refreshes the
screen (`0x2FAB1–0x2FAE8`). Entry 241 is an empty string. In the Chinese
version it is the end of the price, “枚金幣．” (“gold pieces.”), printed after
the amount
([below](#lines-the-chinese-version-still-shows)).

#### Messages 1,028 and 1,029

The Fleet menu (`MENU.DAT` entry 26, loaded at `0x26377`) is shown with all
seven items (`0x2639B–0x263A5`), and its seventh, **Transfer Cargo**, runs
`0x23BF6` and `0x252FE` (jump table at `0x263B5`). On exit, `0x252FE` adds up
the nine slots of the transfer screen's holding area (`0x2532F–0x25342`,
`0x253DF–0x253EF`) and asks 1,373 if any goods are left in it, or 219 if not
(`0x25348–0x25354`, `0x253FB–0x25414`). 1,373 is 1,028 and 1,029 joined into
one question. `MENU.DAT` entry 37, `Transfer Goods / Buy Goods`, which is
never loaded ([Graphics and menus nothing uses](#evidence-menudat)), may
belong to the same earlier design.

### Messages 1,133–1,135

| Combined index | Bank and raw index | Text                                                                                      |
| -------------: | ------------------ | ----------------------------------------------------------------------------------------- |
|          1,133 | `MESSAGE2.DAT` 133 | “Hmmmm, I think that you should recover your original nationality.”                       |
|          1,134 | `MESSAGE2.DAT` 134 | “With your current nationality, you won't have good prospects for the future.”            |
|          1,135 | `MESSAGE2.DAT` 135 | “Furthermore, a whole new horizon will be opened to you if you increase your fame of %s.” |

No code shows these lines:

- **No constant.** The 16-bit values 1,133 and 1,134 occur nowhere in
  `MAIN.EXE`. The only 1,135 is at `0x486A`, inside the `0x5600`-byte EXE
  header, so it is not code or data.
- **No computed message.** None of the ranges under
  [Every message call site](#every-message-call-site) includes them.
- **Not the journal.** The journal display computes two more messages, which
  that table leaves out, but neither call runs
  ([Journal entries for missions](#messages-11061125-journal-entries-for-missions)).
- **Not the story scripts.** Their `D9` lines use only 941–957.

**Where they belonged is unknown.** The lines suit a protagonist whose story has
stalled: João's Fame gates, for one, also require that he still belongs to
Portugal ([João](storylines/joao-franco.md)). The `%s` was presumably Trade,
Piracy, or Adventure. They may be the counterpart of the unused [warning about
defecting](#messages-1332-and-1333-a-warning-about-defecting), which covers the
same subject before the fact, but nothing in the files ties the two together.
The surrounding lines come from several different places, so they don't show who
would have spoken these. The House of Fortune is a plausible speaker. Its
**Career** reading already covers Fame and the next title, and the Super
Nintendo manual says of **Life**, “Find out what to pursue in your life” (p.
46), which fits these lines better than the DOS version's reading of Luck.

A tip the DOS game does show points the same way. The waving man beside the
Market says (message 1316), “If you don't know what to do next, visit a fortune
teller and ask her about your life.” In DOS, **Life** (`0x33354`) reads only the
protagonist's Luck
([House of Fortune](buildings.md#house-of-fortune-command-dialogue)), so it
never answers that question, while these lines would. This is the strongest
evidence for the House of Fortune, but it is still a guess: neither **Life** nor
**Career** (`0x33373`) shows them. The tip belongs to the second set, shown in
ports with ID below 42 from 1523 on
([Talking to townspeople](townspeople.md#talking-to-townspeople)).

### Messages 1,332 and 1,333: a warning about defecting

| Combined index | Text                                                                            |
| -------------: | ------------------------------------------------------------------------------- |
|          1,332 | “If you defect to serve our country, you may not be able to achieve your goal.” |
|          1,333 | “Would that be OK?”                                                             |

No instruction in `MAIN.EXE` uses either value as a constant, and no computed
message reaches them. The words fit only a ruler answering **Defect**. That
command (`0x3051D`) shows raw 458, “Is it really true that you would like to
pledge loyalty to our country?”, then 459 or 460, and never mentions the
protagonist's story ([Palace](buildings.md#palace-command-dialogue)).

The warning is accurate for João, whose story stops while he belongs to a nation
other than Portugal. The Super Nintendo manual gives the same one under
**Defect**, “This may prevent you from achieving your goal” (p. 47), without
saying whether the game shows it.

### Messages 1,126–1,132: comments on guns

| Combined index | Text                                                                                                       |
| -------------: | ---------------------------------------------------------------------------------------------------------- |
|          1,126 | “With the power of the Cannon, you'll be invincible in battles.”                                           |
|          1,127 | “The Demicannon is a powerful short-ranged gun effective in close battles.”                                |
|          1,128 | “For the price, The Canon Pedrero has decent power; however, its range is rather limited.”                 |
|          1,129 | “You can count on the Culverin for long-distance attacks.”                                                 |
|          1,130 | “The Demiculverin isn't very powerful, but it's useful for defense with its long range.”                   |
|          1,131 | “The best thing about the Saker is its price.”                                                             |
|          1,132 | “You won't find another gun like the Carronade, It has the power of a Cannon and the range of a Culverin.” |

No code passes any of these numbers as a message. The one matching constant,
1,128 at `0xCF05`, is an argument to the graphics routine at `0xCE9A`.

The seven lines follow the order of the Shipyard's **Guns** menu, Cannon to
Carronade ([Ships](ships.md)), so they were probably the shipwright's comments
on the chosen type.

### Messages 1,137–1,140: a check-out time

| Combined index | Text                                                                       |
| -------------: | -------------------------------------------------------------------------- |
|          1,137 | “Is 8:00 AM a good time for you to check out?”                             |
|          1,138 | “It's all set then. Good night, sleep tight, don't let the bed bugs bite!” |
|          1,139 | “Then what time would you like to check out?”                              |
|          1,140 | “OK, I'll arrange your check out at %ld:00 %s. Sweet dreams!”              |

No code shows them. The Lodge's **Check In** (`0x2EA8B`) has no prompt and
always wakes the player at 8:00 AM
([Lodge](buildings.md#lodge-command-dialogue)), so the player can't choose the
hour.

The Super Nintendo manual describes exactly this exchange: “You may specify the
check out time by selecting NO to the standard check out time of 8:00am the next
morning” (p. 43, and p. 12).

### Messages 1,141–1,145: a port's location for sale

| Combined index | Text                                                          |
| -------------: | ------------------------------------------------------------- |
|          1,141 | “Which port are you interested in?”                           |
|          1,142 | “%s is around %d%s, %d%s.”                                    |
|          1,143 | “It's around here on this map.”                               |
|          1,144 | “Are you willing to pay %d gold pieces for this information?” |
|          1,145 | “If you don't want to know, it's no skin off my back.”        |

No code shows them. They describe a complete exchange: choose a port, pay, and
be told its coordinates or shown it on a map.

The Super Nintendo manual points to the Guild. It lists a third Guild command
there, **Port Location**: “Pay gold and learn the longitude and latitude of a
specific port as well as its approximate location on your chart” (p. 39). It
adds that **Auto Sail** can then reach the port (p. 51). The DOS Guild has only
**Job Assignment** and **Country Info**.

### Messages 1,106–1,125: journal entries for missions

| Combined index | Text                                                        |
| -------------: | ----------------------------------------------------------- |
|          1,106 | “Agreed to transport %d %s to %s within %d %s.”             |
|          1,107 | “Agreed to bring %d %s within %d %s.”                       |
|          1,108 | “Agreed to take a letter to the guild in %s within %d %s.”  |
|          1,109 | “Agreed to defeat %d %s within %d %s.”                      |
|          1,110 | “Agreed to collect a debt from %s %s within %d %s.”         |
|          1,111 | “Turned down a mission to %s.”                              |
|          1,112 | “Completed a mission to %s.”                                |
|          1,113 | “Completed a mission to %s, though it was late.”            |
|          1,114 | “Couldn't complete the mission to %s in time.”              |
|          1,115 | “Did %s, but spent the money collected.”                    |
|          1,116 | “Ordered to purchase %d %s.”                                |
|          1,117 | “Ordered to deliver a letter to”                            |
|          1,118 | “Ordered to act as an envoy and conclude a treaty with %s.” |
|          1,119 | “Ordered to acquire %d allied ports.”                       |
|          1,120 | “Ordered to discover novel things.”                         |
|          1,121 | “Ordered to find %s.”                                       |
|          1,122 | “Ordered to subdue %s.”                                     |
|          1,123 | “Ordered to vanquish %s's fleet.”                           |
|          1,124 | “Declined an imperial order.”                               |
|          1,125 | “Carried out an imperial order.”                            |

The journal's display routine can print all of these, from entry types 13–18:

| Entry type | Messages                                                          | Code      |
| ---------: | ----------------------------------------------------------------- | --------- |
|         13 | 1,108                                                             | `0x238FA` |
|         14 | 1,109                                                             | `0x2392B` |
|         15 | 1,110                                                             | `0x2396B` |
|         16 | 1,106 or 1,107                                                    | `0x239A8` |
|         17 | 1,092 plus a parameter, for 1,111–1,115                           | `0x23A21` |
|         18 | 1,105 plus a parameter for 1,124 and 1,125; otherwise 1,116–1,123 | `0x23A37` |

No entry of these types is ever added. The routine that adds one (`0x235E1`) has
seven callers, and they pass only types 0, 1, 2, 9, and 12: arrivals,
restocking, battles, port sightings, and Market purchases ([Journal
entry](naval-battle.md#journal-entry)). The journal therefore never says that a
Guild job or royal mission was taken, finished, or failed.

### Every unused general message

`MESSAGE.DAT` and `MESSAGE2.DAT` hold 1,423 messages. 325 of them can't be shown
by any code, and another 13 are printed only by journal code that never runs
([above](#messages-11061125-journal-entries-for-missions)). The sets with their
own sections above are included in the count.

**How the sweep was done.** All 729 calls listed under [Every message call
site](#every-message-call-site) were traced backwards to every value that can
reach the message argument. Where the value is computed, the ranges there were
used, narrowed to what the callers pass. A message counts as unused when no call
can receive its number. The seven `SNR*.MES` files were checked too: a script
instruction selects every one of their messages, although a few of those routes
can't be reached ([below](#unreachable-message-branches-already-documented)).

**The places are inferred.** No code says where an unused line belonged. The
suggestions below rest on what the line says, how its speaker talks, which lines
surround it, and which working line resembles it.

**Some may belong to a console version.** The instruction booklet of the US
Super Nintendo version describes features that match unused DOS lines. All page
numbers are the printed ones:

| Messages                                                         | What the booklet describes                             | Page |
| ---------------------------------------------------------------- | ------------------------------------------------------ | ---: |
| [1,137–1,140](#messages-11371140-a-check-out-time), 1,365        | Choosing a check-out time at the Lodge                 |   43 |
| [1,141–1,145](#messages-11411145-a-ports-location-for-sale)      | Buying a port's location at the Guild                  |   39 |
| [1,332–1,333](#messages-1332-and-1333-a-warning-about-defecting) | That defecting may keep you from your goal             |   47 |
| [1,133–1,135](#messages-11331135)                                | A fortune about what to pursue in life; a weaker match |   46 |

These lines may therefore have been written for a console version, or shared
with it, and not cut from the DOS one. That is an inference: the console game's
own code and text have not been checked. The wording is not simply the
console's, since the unused lines say “pub” where the booklet says “cafe”.

The booklet doesn't mention the vendors' lessons, a protagonist speaking on the
title screen, a night visit, or a debtor who is caught. It covers the lessons'
subjects itself, as printed tips (pp. 40, 52, 62–66).

#### Lines the Chinese version still shows

The Traditional Chinese DOS version has one message file, whose 1,022 messages
carry the same numbers as English messages 0–1,021. Its `MAIN.EXE` shows many of
the lines that the English one never does. All addresses in this section are file
offsets in the Chinese `MAIN.EXE`, SHA-256
`5854c3fc79c53e7cdb7c6ed70ed5eb01d251786a886060c6846d468453a499bc`.

**The townspeople's lines.** The routine at `0xB6C6` picks what a townsperson
says. Three sets have no use in English:

| Messages | Shown as                                                                                                  | Code            |
| -------- | --------------------------------------------------------------------------------------------------------- | --------------- |
| 623–629  | A greeting: 623 + the port's nation, 0–5 in the order of nations, and 6 for a port without one            | `0xB7B5–0xB7BE` |
| 630–639  | A tip: 630 + the last digit of the day byte (the day of the month − 1), so it changes every day           | `0xB753–0xB763` |
| 579–581  | The name of the port: 579 in a capital, 580 in a colony or an allied port, 581 in a port without a nation | `0xB7D2–0xB83D` |

The English townspeople use 1,264–1,323 instead
([Townspeople](townspeople.md#talking-to-townspeople)).

**Pieces of sentences.** The Chinese version often builds one sentence from two
or three messages, with a name or number printed between them. The English
version puts the whole sentence in one message and leaves the other pieces
unused:

|  Message | Chinese text                                                      | Place                                                                            | Shown at                                   |
| -------: | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------ |
|       34 | “每個水手” (each sailor)                                          | Pub, Recruit Crew: the price                                                     | `0x2A88E`                                  |
| 124, 125 | “需要%d枚金幣．” “要帶幾個人去（0-%d）？”                         | Pub, Recruit Crew: the price and the number of men                               | `0x2A89B`, `0x2A8A7`                       |
|      241 | “枚金幣．” (gold pieces)                                          | Item Shop, Buy: after the price                                                  | `0x2EDCB`                                  |
|      247 | “枚吧．” (pieces, then)                                           | Item Shop, Sell: after the offer                                                 | `0x2EEF7`, `0x2EF65`                       |
|      278 | “總共可以保管%d條船．” (We can keep %d ships in all)              | Harbor, Moor: after 276 or 277                                                   | `0x2D71A`                                  |
| 409, 416 | “聽說……” (I hear…) “好像正在找你．” (seems to be looking for you) | News that a ruler is looking for the player: before and after his name (410–415) | `0x2AF71`, `0x2AF8A`; `0x2DB64`, `0x2DB82` |
|      554 | “的附近．” (near)                                                 | A waitress's report: after the fleet's position                                  | `0x2C092`                                  |
|      601 | “的附近．” (near)                                                 | Guild, clue in a royal mission: after a port's position                          | `0x31FE8`                                  |
|      784 | “附近．” (near)                                                   | Cartographer, Locate: after the position                                         | `0x32E9D`                                  |
|      847 | “到別的地方去會賣不好嗎？” (Wouldn't it sell well elsewhere?)     | After 846                                                                        | `0x2AD93`                                  |

**Other lines.** 35 (`0x2AA1A`) and 480 (`0x326CA`) are whole messages that the
Chinese version shows and the English one doesn't. 889, 890, and 939 are labels
on its ship and character cards (`0x216D0`, `0x2171D`, `0x1B62D`). 404 and 405,
which are unused labels in English, are answers from a waitress there
([The waitresses' ages](#data-behind-replaced-content)).

The [night visit](#a-night-visit-to-a-waitress) and the
[caught debtor](#a-debtor-who-doesnt-get-away) are in the Chinese file too, and
no code shows them there either.

#### Lessons for beginners

The largest set, 80 messages, is a tutorial. Five vendors each offer a lesson,
give it, or react to being turned down, and collectors explain how to search a
village:

| Probable speaker | Offer                    | Lesson                   | Refused | Subject                                                |
| ---------------- | ------------------------ | ------------------------ | ------- | ------------------------------------------------------ |
| Market trader    | 1,201–1,202, 1,324–1,325 | 1,203–1,213              | 1,214   | Specialties, haggling, leaving room for food and water |
| Harbor master    | 1,215–1,216, 1,326       | 1,217–1,226              | 1,227   | Crew, supplies, and a captain for each ship            |
| Shipwright       | 1,228–1,229, 1,327–1,328 | 1,230–1,238              | 1,239   | New or used ships, cargo space against crew and guns   |
| Guild master     | 1,240–1,241              | 1,242–1,246              | 1,247   | Missions, their Fame, and the cost of failing          |
| Pub owner        | 1,248–1,249, 1,329–1,331 | 1,250–1,254              | 1,255   | The **Assign Crew** command                            |
| Collector        | 1,256, 1,338–1,339       | 1,257–1,263, 1,340–1,346 | —       | **Search** and **Entertain** in villages               |

The opening lines show the pattern:

| Message | Text                                                                                                                 |
| ------: | -------------------------------------------------------------------------------------------------------------------- |
|   1,201 | “I get the feeling that you're a newcomer to the trade business.”                                                    |
|   1,215 | “Ahoy there, swabbie! Maybe I'm wrong, but ye has the look of an unseasoned sailor.”                                 |
|   1,228 | “Ye don't know much about ships, eh?”                                                                                |
|   1,240 | “Are you the new kid in town? I've been wanting to meet you! Ahh, I remember when I was your age.”                   |
|   1,248 | “Well, you must be new here. It's a pleasure to make your acquaintance.”                                             |
|   1,256 | “Before we talk about a contract, let me make sure you understand all there is to know about searching for an item.” |

The trader (“us merchants”, 1,207), the shipwright, the Guild master, and the
collector are clear from their words. The other two are guesses: 1,215–1,227 are
spoken by an old sailor, and 1,331 thanks the player “for your patronage”. The
second openings, 1,324–1,331, greet the player before making the same offer, and
the collector's 1,338–1,346 are a second version of 1,256–1,263.

Lines such as “Come to think of it, you're still kind of a beginner in trade.”
(1,325) suggest that the offer depended on the protagonist's experience. In the
DOS game this advice appears only in part, as one-line tips from townspeople
([Townspeople](townspeople.md#talking-to-townspeople)) and in the openings of
the stories.

#### A title screen hosted by the protagonist

Five sets of six lines run in protagonist order (João, Catalina, Otto, Ernst,
Pietro, Ali). Together they describe a start screen on which the chosen
protagonist speaks:

| Purpose              | Messages    | Example                                                                                                                                              |
| -------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Motto                | 1,034–1,039 | Ali: “Sapha... my only sister. Where are you?”                                                                                                       |
| Asking for a name    | 1,040–1,045 | Otto: “Be a kind old chap, and give me a good name.”                                                                                                 |
| Reacting to the name | 1,049–1,054 | Ali: “From now on, I shall be known as %s %s.”                                                                                                       |
| No saved game        | 1,055–1,060 | Pietro: “There is no saved game. All there is is my debt...”                                                                                         |
| Description          | 1,359–1,364 | Catalina: “This red-haired pirate hails from Spain. She seeks revenge on Portugal for the mysterious loss of two men - her brother and her beloved.” |

Around them are “It seems a data error has occurred. I'm sorry, but you must
restart the game.” (1,061), “But next time, I'll entertain you more!” (1,062),
two lines naming the date and place where the game will resume (1,063–1,064),
and “Bon Voyage!” (1,065). The DOS screens are plainer: the descriptions are
50–55, nobody reacts to the name, and a missing save gets the neutral 953
([Title menu](title-menu.md)). The prompts 1,023–1,026 (`First name?`, `Last
name?`, `Ship name?`, `Port name?`) have copies in `MAIN.EXE`, which are the
ones used.

#### A night visit to a waitress

| Message | Text                                        |
| ------: | ------------------------------------------- |
|     289 | “It's time to go to bed.”                   |
|     290 | “Uh? Who is it?”                            |
|     291 | “It's me. Open the door.”                   |
|     292 | “Oh, %s!”                                   |
|     293 | “I would like to talk to you.”              |
|     294 | “I was just thinking about you. Come in.”   |
|     295 | “Did you want to see me again?”             |
|     296 | “I just couldn't stop thinking about you.”  |
|     297 | “I wanted to have someone to talk to, too.” |

The nine lines form one scene: a knock on a door at night, and the player let in
by someone who had been thinking of them. The answers fit a waitress whose favor
is high. In the DOS game a waitress can only be met in the Pub
([Waitresses](waitresses.md)). It might instead have been meant for the Lodge,
because of 289.

Four more lines probably belong to the Pub's waitresses: three warm greetings,
“I'm glad to see you again.” (309), “I was looking forward to seeing you.”
(310), and “I knew you were coming here.” (311), and “You're the best friend a
girl ever had!” (1,030), which reads like a reaction to a gift. “I wish I could
go there, and see that.” (320) follows the working reactions to a discovery
(314–319) and was probably a seventh.

#### A debtor who doesn't get away

| Message | Used | Text                                                                           |
| ------: | ---- | ------------------------------------------------------------------------------ |
|     610 | Yes  | “Ugh, a debt collector... I hate to borrow and run, but I must be going, NOW!” |
|     611 | No   | “Wait! I won't let you go!”                                                    |
|     612 | No   | “Gasp, OK, I'll pay. Here are %d gold ingots.”                                 |
|     613 | Yes  | “Curses! Foiled again!”                                                        |

In the Guild's debt-collection job a debtor may run (610), and the player can
only say 613 ([Pub](buildings.md#pub-command-dialogue)). The two lines between
them describe another outcome, in which the player stops the debtor and is paid.
615, “Very well. You must feel great, now that your debt is paid off!”, is a
spare version of the closing line 614.

#### João's homecoming and ending

- **1,150–1,152** greet João at the Franco home: Marco says “Oh, Sir %s, welcome
  back!”, and adds “Just fine, sir. But please go ahead inside. Your father
  can't wait to see you.”
- **1,153–1,167** are the conversation in which Duke Franco makes João his
  successor.
- **1,168–1,200** are João's account of his voyage, mixed with lines quoted from
  his story.

They are a second copy. `END.EXE` holds the conversation and the account in its
own text, and `SNR1.MES` holds the quoted scenes, so `MAIN.EXE` doesn't need
them ([Endings](ending.md)). Only João has such a copy.

#### Epilogues

1,349–1,351 are closing sentences that were merged into the endings at sea:
1,349 now ends message 1,014, 1,350 ends 1,015, and 1,351 ends 1,016 ([Game over
at sea](at-sea.md#game-over-at-sea)). The fourth, “This triumph occurred on %s
%d, %d.” (1,352), belongs to a success and has no working counterpart in these
files.

#### Alarms at sea

| Message | Text                                                |
| ------: | --------------------------------------------------- |
|   1,086 | “Commodore, quick! Look at that!!”                  |
|   1,087 | “Commodore, do you hear that?”                      |
|   1,088 | “.......Commodore, something is wrong here.”        |
|   1,089 | “Wow, Commodore, look at the sky!!”                 |
|   1,090 | “Fortunately, %s was saved by the %s.”              |
|   1,091 | “If I had only kept my eye on... Sorry, Commodore.” |

The first four are calls of alarm, probably for the sea events, which open with
a description instead (510–528, [Sea events](at-sea.md#sea-events)). In 1,090
the second name could be a figurehead, which protects a fleet from such events,
or a ship. 1,091 is the apology of a mate who was on watch.

#### Street greetings and tips

Greetings 623–629 give a hello in seven languages: “Bon dia.”, “Buenos dias.”,
“Al-salom, Aleikom.”, “Hello!”, “Buon giorno.”, “Guten Tag.”, and “Konnichiwa.”
The first six follow the game's order of nations (with German for Holland), and
the last suits Japan. Tips 630–639 follow them. All seventeen are the
townspeople's: the Chinese version still uses them, choosing the greeting by the
port's nation and the tip by the year
([above](#lines-the-chinese-version-still-shows)). The seventh greeting is for
ports without a nation. The English townspeople use the longer tips 1,264–1,323
and the port lines 642–741.

#### Services in port

| Messages    | Text                                                                                                                           | Probable place                                                        | Now                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- | -------------------------------- |
| 1,072       | “Then this way, please.”                                                                                                       | Palace guard                                                          | 1,073 follows admission directly |
| 1,075       | “You can't invest in %s as it's the capital of %s.”                                                                            | Market or Shipyard, Invest                                            | Same as 2                        |
| 862         | “Hey, you can't trick me. You'll make a fine profit even at %u gold pieces.”                                                   | Market, haggling                                                      | Same as 851                      |
| 1,074, 165  | “We have %d used %s ready to sail.” “We don't have any used ships in stock.”                                                   | Shipyard, used ships                                                  | —                                |
| 1,076–1,077 | “%d %s of lumber will be used for repairs.” “With only %d %s of lumber we can't repair any more ships after we repair the %s.” | Repairs with lumber                                                   | 421                              |
| 1,103       | “You already have 10 ships in your fleet.”                                                                                     | Shipyard or Harbor                                                    | —                                |
| 264         | “I'll keep the ship in the dock. Go there when you need it.”                                                                   | Shipyard, after a purchase                                            | —                                |
| 1,067–1,069 | “%d %s of water will be loaded. Is this OK?” “%d %s of water and” “%d %s of food will cost you %ld gold pieces. Is this OK?”   | Harbor, Supply                                                        | 62–65                            |
| 1,334–1,335 | “We should hire crew in the pub.” “By the way, don't forget to hire crew in a pub.”                                            | Harbor, a mate's reminder before sailing                              | —                                |
| 34, 124–125 | “per sailor.” “It costs %d gold pieces” “How many men shall we recruit? (0-%d)”                                                | Pub, Recruit Crew                                                     | 1,374                            |
| 35          | “We've left a few of our sailors unassigned. Is this OK?”                                                                      | Crew assignment                                                       | —                                |
| 247         | “I'll take it for %ld gold pieces.”                                                                                            | Item Shop, Sell                                                       | 246                              |
| 1,347       | “Remember that you must equip yourself with them, or else they will be useless!”                                               | Item Shop, after a purchase                                           | —                                |
| 1,365       | “Is %ld:00 %s OK?”                                                                                                             | Lodge, with the [check-out time](#messages-11371140-a-check-out-time) | —                                |
| 480, 882    | “I heard you want to sign a contract with us.” “You haven't discovered anything.”                                              | Collector                                                             | 481, 484                         |
| 479         | “Good luck.”                                                                                                                   | Collector or cartographer, farewell                                   | —                                |

#### People in the Pub

| Messages    | Text                                                                                                                                                                      | Probable place                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 1,092–1,093 | “I gave up searching for it long ago.” “Will you buy the map?”                                                                                                            | The patron who sells a treasure map (now 604–607)                                                                     |
| 1,094–1,095 | “Hey, are you interested in sailing with us?” “Maybe next time?”                                                                                                          | Hiring a sailor                                                                                                       |
| 1,096       | “Alright, then. I'll postpone all pay raises till later.”                                                                                                                 | A mate's request for a raise                                                                                          |
| 1,100–1,102 | “Thanks! I thought you would understand!” “Fine then, you skinflint. I'll find another job. See you around, maybe.” “Well, good luck. Perhaps we'll meet again some day.” | A sailor's answers to being hired, refused, or let go                                                                 |
| 1,336–1,337 | “To tell you the truth, I don't know much about %s.” “But, I assume it's somewhere around there on your map.”                                                             | Someone asked about a port, perhaps with the [port's location for sale](#messages-11411145-a-ports-location-for-sale) |
| 1,105       | “%s %s is in this port.”                                                                                                                                                  | A captain's whereabouts (now 599)                                                                                     |

#### At sea and in the menus

| Messages           | Text                                                                                                                                    | Probable place                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 579–581            | “This is %s, the capital of %s.” “This is %s, %s's %s.” “This is %s.”                                                                   | A townsperson naming the port ([above](#lines-the-chinese-version-still-shows)) |
| 1,070–1,071        | “How many %s will you dump (0-%ld)?” “Changed yer mind, eh?”                                                                            | Dumping cargo (1,070 is the same as 1,392)                                      |
| 1,348              | “Entertain people in the village if you don't find anything.”                                                                           | A mate's advice in a village                                                    |
| 1,366              | “You can't 'Auto Sail' to an area you haven't visited yet.”                                                                             | Auto Sail                                                                       |
| 823, 844           | “The enemy has fled.” “Whew! We escaped!”                                                                                               | Battle, and escaping a hostile building (now 843)                               |
| 232                | “Is it OK to end the transfer process?”                                                                                                 | Transfer Cargo (now 219 and 1,373)                                              |
| 1,011–1,012        | “Saving data.” “Transferring data.”                                                                                                     | Saving                                                                          |
| 1,097–1,099, 1,104 | “Do you want to save your game before quitting?” “Is it really OK to quit the game now?” “Are you sure you want to quit?” “Is this OK?” | Ending the game (now 881 and 958)                                               |
| 1,375              | “There is not enough memory to play the game. (Err=%d)”                                                                                 | Starting the program                                                            |
| 1,377              | “Delegate”                                                                                                                              | The battle order; `MAIN.EXE` uses its own copy                                  |

#### Fragments and duplicates

These carry no idea of their own:

- **Pieces of longer sentences:** 416, 601, 784, 847, and 854. All but 854 are
  shown in the Chinese version
  ([above](#lines-the-chinese-version-still-shows)).
- **Empty-list markers:** 278, 409, 554, 1,149, and 1,356–1,358. The first three
  were pieces of sentences too, emptied in English to “--- none ---”.
- **Repeated lines:** 573 and 575 are the same as 572 and 574. They fill the
  second place of each pair, where other lines have a rough-spoken version.
- **Labels for screens that are laid out differently:** 404–405, 889–890, 939,
  1,353–1,355, and 1,408.
- **Described above:** the placeholders 1,022, 1,033, 1,046, and 1,066, the
  empty 241, and the transfer warning 1,028–1,029.

### Unreachable message branches (already documented)

- **Pub attendant lines 307 and 308** and the non-Carlotta Lisbon greeting
  depend on protagonist byte `+0x29` bit `0x10`, which nothing sets
  (`0x2D3A6–0x2D3B8`; [Waitresses](waitresses.md)).
- **Ladia's lines 425–428** in Ali's story need story script flag 1, which no
  route sets in that subsection and no executable routine writes
  ([Ali](storylines/ali-vezas.md)).
- **The supply-port welcome, message 578** ("Welcome to %s! It's nice to
  have visitors from abroad."), is the waving man's line when the port ID is
  100 or higher (`0xB8F7–0xB906`). At a supply port the waving man stands on
  forest tile (2, 1), and the player can never come within bumping range or
  get it into view
  ([Ports](ports.md#supply-port-town)). No other code shows 578: the
  sea-event lines it falls among are reached only for event types 0–9
  (510–529).

### Items never obtained

Item records are 22 bytes from file offset `277192` (`0x43AC8`): a 17-byte
name, picture slice, price ÷ 100, rating, and type. Descriptions are the
172-byte records of `ITEM.MES`. Shops stock items through each regular
port's three regular and one secret item bytes
([Port metadata](ports.md)); fleets carry items 50–69 as spoils
([Gold and items](naval-battle.md#gold-and-items)); the royal special search
uses maps 80–86 and treasures 90–96
([Royal missions](storylines/common-quests-and-royal-missions.md)); the stories hand
out the Saber, the Royal Crown, the Medallion Map, the Map of Staff, the Gold
Medallion, and Poseidon's Staff.

The shop records contain items 0–26, 35–43, 50–58, 60–69, and 73–78, nothing
else. The records outside every source are:

| ID    | Name           | Type            | Description (`ITEM.MES`)                                        |
| ----- | -------------- | --------------- | --------------------------------------------------------------- |
| 27    | Telescope      | Voyager's Aid   | “Reserve”                                                       |
| 28    | `null`         | Voyager's Aid   | “Reserve”                                                       |
| 45    | Balm           | Emergency Item  | “Expiation”                                                     |
| 46    | Expiation      | Emergency Item  | “Pardon”                                                        |
| 47    | Pardon         | Emergency Item  | “Reserve”                                                       |
| 48–49 | `null`         | Emergency Item  | “Reserve”                                                       |
| 70    | `106`          | Hidden Treasure | “Hair tonic that Count Morie in Copenhagen desperately needs.”  |
| 71    | `bendadecan`   | Hidden Treasure | “Hair tonic that Count Morie in Copenhagen is rumored to need.” |
| 72    | `chakuses`     | Hidden Treasure | “Hair tonic that may help Count Morie in Copenhagen.”           |
| 79    | `Reserve`      | Straight Sword  | “Reserved”                                                      |
| 89    | Old Map        | Map             | “Reserve”                                                       |
| 99    | Treasure Chest | Hidden Treasure | (empty)                                                         |

- **Hair tonics (70–72).** Price 0, type 13 like the royal treasures, and
  the Balm's picture slice (22). No code compares an inventory slot with
  `0x46`–`0x48`, no story document grants them, and no general or story script
  message mentions a hair tonic. Count Morie's only collector behavior is
  the ordinary Contract, Discovery, and Rumor menu
  ([Collector and cartographer dialogue](buildings.md#collector-and-cartographer-dialogue)).
  The three graded descriptions (needs, rumored to need, may help) suggest a
  cut errand in which the player found the right tonic for him.
- **Expiation, Pardon, and the second Balm (45–49).** The names and
  descriptions are offset by one record (45 is named Balm but described
  “Expiation”, 46 is named Expiation but described “Pardon”), as if a record
  was inserted or removed while the table was edited. The emergency-item
  handler (`0x2F6C2`) has cases only for items `0x29`–`0x2B` (Rat Poison,
  Balm, Lime Juice, `0x2F6C9–0x2F6D2`); any other type-9 item gets the
  "cannot be used here" answer (`0x2F4E4`) and is then removed from the
  inventory anyway (`0x2F6EF–0x2F702`).
- **Second Telescope (27), Old Map (89), Treasure Chest (99):** documented in
  [Voyager's aids](at-sea.md#voyagers-aids) and
  [Collector and cartographer dialogue](buildings.md#collector-and-cartographer-dialogue).
  The only code that names item 89 is Locate's `0x50–0x59` range test
  (`0x33F31`). In the Chinese `ITEM.MES`, the Treasure Chest is “最後的財寶”
  (“the last treasure”) and its description is “喂! 請您別再……” (“Hey! Please
  don't…”), where the English one is empty.

### Shield and Protector

No item record has type 4 (**Shield**) or 5 (**Protector**), but the code
still carries a small amount of support for them:

- **Equipping.** Equip treats the equipment types as three slots: a sword
  (types 0–3), a shield or protector (4–5, one shared slot), and armor (6).
  Equipping an item takes off whatever else is in its slot and keeps the
  other two. A shield could therefore have been worn alongside a sword and
  armor.
- **Using.** Trying to use a shield in the field has its own refusal, “Shield
  cannot be used here.”, next to the ones for arms and armor. Protector
  shares the arms line.
- **Shops and item info.** The Item Shop's “You already have one.” check and
  the item-information screen handle types 4 and 5 like any other
  equipment: the information screen shows their type name but no Attack or
  Defense grade, which it gives only to swords and armor.
- **Duels.** The duel setup reads only equipped swords and armor. An
  equipped shield or protector would contribute nothing: there is no shield
  field in a combatant's duel record and no defense term for it in the
  damage formula ([Dueling](dueling.md#executable-formula)).

So shields and protectors were wired into equipping and item handling but
never into combat, and no item of either type exists.

#### Evidence

- **Type names.** The fourteen names are stored in order from `DS:0x051E`
  (`Straight Sword`, `Fencing Sword`, `Curved Sword`, `Heavy Sword`,
  `Shield`, `Protector`, `Armor`, …), with a pointer table at `DS:0x0AD2`
  that the item-information screen indexes by the low type nibble of item
  byte `+0x15` (`0x2F24B–0x2F25C`).
- **Equip** (`0x2F385`). Types 7 and above are refused with message 148,
  “You cannot equip yourself with this item.” (`0x2F395–0x2F3A6`); an
  equipped item is taken off with message 339 (`0x2F3B9–0x2F3D7`); otherwise
  message 378, “Will you put it on?”, asks for confirmation. The routine then
  clears the equipped flag (`0x10` of byte `+0x15`) on every carried item,
  remembering one item per slot in a three-byte array: types 0–3 go to the
  first slot, 4–5 to the second, and 6 to the third (the case ladder at
  `0x2F441–0x2F473`). The chosen item replaces its slot's entry by the same
  ladder (`0x2F47F–0x2F4B1`), and the three remembered items get the flag
  back (`0x2F4B4–0x2F4D9`).
- **Use refusals** (`0x2F4E4`). For types 0–6 a jump table at `0x2F4FE`
  selects message 1385 “Arms cannot be used here.” for types 0–3 and 5,
  1386 “Shield cannot be used here.” for type 4, and 1387 “Armor cannot be
  used here.” for type 6; anything else gets 1388, “This item cannot be used
  here.” It is called for equipment from the item menu (`0x2F8E6`) and the
  emergency-item handler (`0x2F6D4`).
- **Item Shop.** Buying an item already carried is refused with message 332,
  “You already have one.”, when its type nibble is below 7, which includes 4
  and 5 (`0x2FA28–0x2FA58`).
- **Item information** (`0x2F2A7–0x2F308`). Types 0–3 get an Attack grade
  (message 1371, the rating banded into `MENU.DAT` entry 34's `D / C / B / A
/ ^`); type 6 gets a Defense grade (message 1372). Types 4 and 5 get
  neither.
- **Duel setup** (`0x178CC`). For each of the 20 carried items with the
  equipped flag, a type below 4 fills the combatant's weapon ID, family, and
  rating, and type 6 fills the armor ID and adds the rating
  (`0x17936–0x17981`). Types 4 and 5 fall through both tests. The combatant
  record is seven bytes from `DS:0xA482` (weapon ID, armor ID, weapon
  family, weapon rating word, armor rating word) and has no other equipment
  field. NPC captains' equipment, generated in the same routine
  (`0x1798F–0x17A44`), is likewise only a sword and armor.
- **No items.** Every item record's type is 0–3, 6, or 7–13; none is 4 or 5
  (records from file offset `0x43AC8`, 22 bytes each, type in the last byte).

### Data behind replaced content

Four pieces of English data make sense only next to the
[Chinese version](#lines-the-chinese-version-still-shows):

- **A second title table.** `DATA1.LZW` parts 16 and 17 hold the same nine
  titles, Page to Duke. When a game starts, the code loads part 17 for Ali
  (protagonist 5) and part 16 for everyone else (`0x1B83F–0x1B85D`), so the
  choice makes no difference. In the Chinese file the two parts differ, and are
  still in Japanese: part 16 has European titles (士爵 … 公爵) and part 17 a
  ladder for the Ottoman Empire (士族, 監督官, 郡長官, 知事, 藩王, 大藩王, 君候, 宰相,
  大宰相, up to grand vizier).
- **The discovery type “Monument”.** Type 1 (`DS:0xAC2`, record byte `+6`) has a
  single discovery, 38, the Totem Pole. In the Chinese version types 1 and 7
  are both named 土人 (natives) and cover the peoples whose
  [pictures are left over](#nine-pictures-in-kaolzw).
- **Two blank discoveries.** Records 98 and 99 have no name and no real
  position, and a new game never draws them (`random(98)`, `0x1B9CB`). In the Chinese `COLONY.DAT`
  they are 大航海時代 and 大航海時代Ⅱ, the two games themselves, the second
  described as “this very game”. It can't draw them either.
- **The waitresses' ages.** Byte `+0x0A` of each
  [waitress](waitresses.md) record is her age: 16 for Lucia, 19 for Ladia, 24 for
  Isabella. Every year end adds 1 (`0x1B249–0x1B25C`), but no code shows it. In the
  Chinese version, **Ask Info** has three items, Job Info, 她的喜好 (her tastes),
  and 她的芳齡 (her age), where the English one has Job Info and Port Info. Above 80
  favor she tells her age with message 404, “只告訴你一個人，我今年%d歲．” (“I'll tell
  only you: I'm %d years old”; Chinese `MAIN.EXE` `0x2C499–0x2C4C4`). 405–408 are
  her tastes (`0x2C424`).

### Code and data with no effect (already documented)

- **Officer lookups** `0x23DE2`, `0x23E12`, `0x23E42` are never called
  ([Sailors](sailors.md)).
- **Fleet item bytes `+0x1E`–`+0x20`** are filled on returning home but never
  read (`0x3990B–0x39933`; [Gold and items](naval-battle.md#gold-and-items)).
- **Anomaly regions 90 and 449** have wind bit 6 without bit 7, and the
  anomaly check tests bit 7 first (`0x1ECEF`), so nothing happens there
  ([At sea](at-sea.md)).
- **Navigation node 622** duplicates node 621's position and no node links to
  it ([Fleet navigation](npc/fleet-navigation.md)).
- **Residences without occupants.** Cairo, Mecca, Goa, Calicut, and Nagasaki
  have a residence slot but no occupant record and no residence route, so
  they only say “Commodore, this building is locked” unless a wider story
  route plays; Timbuktu's is never reached by any route
  ([Story residences](buildings.md#story-residences)).
- **Story script leftovers.** Section 0's Palace route repeats the Transport
  Goods offer's port computation and its results are never read
  ([Design notes](storylines/common-quests-and-royal-missions.md#design-notes));
  Ernst's section-0 wildcard reminder sets flag 0, which nothing tests
  ([Ernst](storylines/ernst-von-bohr.md)); the section advances
  after `F4` (program exit) in Pietro's and Ernst's endings are never reached
  ([Pietro](storylines/pietro-conti.md),
  [Ernst](storylines/ernst-von-bohr.md)).

## The opening and the endings

The opening (`OPEN.EXE`) and the endings (`END.EXE`) are separate programs
with their own art files. How the opening's screens are put together is in
[The opening](opening.md), and how the endings run is in
[The endings](ending.md).

- **Every ending picture is used.** `ENDGRP.DAT` holds 59 records and
  `END.EXE` draws all of them: seven shared pictures, the ending pictures
  of each main character, and the closing screens. Only one, record 7 (a
  640 × 300 panorama), depends on the state passed in from `MAIN.EXE`.
- **The opening leaves six pieces of art unused**, all in
  `OPGRAPH.LZW`:
  - a second frame of the opening's first sea panorama (part 3, record 1)
    and of the boarding scene (part 13, record 1): near-copies of the
    frames that are drawn, with the sails, flags, and distant ships moved
    slightly, as if each scene was meant to alternate two frames;
  - a second frame of each panorama's ship (part 4, record 1, and part 14,
    record 1). The pan loops decode it and pick it on even steps, but only
    pan on odd ones, so it is never drawn
    ([The opening](opening.md#the-other-screens));
  - a five-frame twinkling star, 32 × 32 (part 1, records 4–8);
  - a cream-colored "© 1994 KOEI Corporation" line (part 0, record 5);
    the title screen draws the blue copy in part 2 instead.

### Evidence: `END.EXE`

`END.EXE` has a 0x200-byte header and its data segment at paragraph
`0x968` (file offset `0x9880`). It opens `A:ENDGRP.DAT` (`DS:0x02E2`),
`B:EVENT*.DAT` (`DS:0x02FE`, the digit patched at `DS:0x0305`), and
`A:END_PUT.DAT` (`DS:0x02F0`) through `0xEAA`. The first two share the
handle `DS:0x007E`; `END_PUT.DAT` is read whole into a buffer
(`0xE37–0xE5E`) and has no record table.

Two routines read records through `DS:0x007E`: `0x29A7` draws record `bx`
at (`ax`, `dx`), and `0x2A57` decodes record `dx` into a buffer for later
blitting. The main routine `0x3A8` takes the protagonist from `MAIN.EXE`
(`int 65h`, function `0x301`, stored at `DS:0x37D0`), loads that story's
sprites from its `EVENTn.DAT` (`0x200`), then opens `ENDGRP.DAT`
(`0x49E`) for the whole ending sequence `0x996` and closes it (`0x4AF`).
Inside `0x996`, only `0xF93` switches the handle to an `EVENT` file to
draw one picture (`0x1442–0x146C`) and switches back.

Every `ENDGRP.DAT` record is reached:

| Records | Size                | Drawn or loaded by                                                     |
| ------- | ------------------- | ---------------------------------------------------------------------- |
| 0–6     | 224 × 160           | `0x872`, a loop over records 0–6 at (`0x1A0`, 0) (`0x87D–0x8B0`)       |
| 7       | 640 × 300           | `0x72E` (`0x733`), called at `0xA34` only while `DS:0x0044` is nonzero |
| 8, 9    | 160 × 104           | `0x6E4`, loaded into buffers (`0x6EC`, `0x6FC`)                        |
| 10–52   | by character        | per-character tables below                                             |
| 53      | 192 × 80            | `0x955` (`0x959`)                                                      |
| 54, 55  | 240 × 328           | `0x8CF` (`0x8D3`, `0x914`)                                             |
| 56      | 640 × 400           | `0x16BC` (`0x16CF`), called at `0x9DD`                                 |
| 57, 58  | 208 × 112, 320 × 40 | `0x996` (`0xD3A`, `0xD48`)                                             |

The per-character records come from four selections on `DS:0x37D0`
(0 João, 1 Catalina, 2 Otto, 3 Ernst, 4 Pietro, 5 Ali):

| Character | Main picture (`0x5D0`, table `CS:0x3E0`) | Second picture (`0x7D4`) | Sprites (`0x66F`, table `CS:0x47F`) | More sprites (`0x704`) |
| --------- | ---------------------------------------: | -----------------------: | ----------------------------------: | ---------------------: |
| João      |                                       10 |                       11 |                               12–14 |                      — |
| Catalina  |                                       15 |                       16 |                               17–19 |                  20–22 |
| Otto      |                                       23 |                        — |                               24–26 |                  27–29 |
| Ernst     |                           37 (304 × 384) |                       38 |                               39–41 |                  42–44 |
| Pietro    |                                       30 |                        — |                               31–33 |                  34–36 |
| Ali       |                                       45 |                       46 |                               47–49 |                  50–52 |

The sprite routines `0x631` and `0x6A6` load three consecutive records
from the given first record into buffers `DS:0x37FA` and `DS:0x37F4`.
`DS:0x0044` starts at 1 and is cleared at `0x479` when the high byte of the
value `MAIN.EXE` passes (`DS:0x37D1`) is nonzero, so record 7 is skipped
only in that case. `0x996` also contains the story texts for each ending;
their references were not traced.

### Evidence: `OPEN.EXE`

`OPEN.EXE` has a 0x200-byte header and its data segment at paragraph
`0xA3E` (file offset `0xA5E0`). It opens `C:OPGRAPH.LZW` (`DS:0x0060`) into
the handle `DS:0x0048` (`0x80E3`). The file is an `LS11` archive of 16
parts, `OPGRAPH.000`–`015` (the names in `OPGRAPH.ls11`), each a GRAPH-style
record table. `0x872B` decompresses part _n_, its stack argument (the
12-byte directory entry at `0x110 + 12n`, `0x874F`), into one of three
buffers (`DS:0x004E`, `0x0050`, `0x0052`). `0x5108` returns the offset of
record `ax` in the buffer `dx`, and `0x48C7` decodes it; all 61 calls to
`0x5108` are paired with `0x48C7`, so these calls are the only way a record
is shown.

The main routine `0x7FC9` loads part 15 into `DS:0x0052` once
(`0x7FF3–0x800C`), then plays the thirteen scenes in the far-pointer table
at `DS:0x0774` in order (`0x8015–0x8040`), repeating until a key is
pressed. Each scene loads its parts and draws:

| Scene (`DS:0x0774` + 4n) | Parts loaded | Records drawn                                                      |
| ------------------------ | ------------ | ------------------------------------------------------------------ |
| 0 `0x5402`               | 0            | 0–4 (`0x5436`–`0x55B7`)                                            |
| 1 `0x5619`               | 1            | 0–3 (`0x565A`–`0x57DC`)                                            |
| 2 `0x584A`               | 3, 4         | 3: 0 (`0x58F8`); 4: 0, 1 (`0x598F`, `0x59BD`); 15: 0               |
| 3 `0x5A90`               | 5, 12        | 5: 0–4 (loop at `0x5AF4`); 12: 1–3 (loop at `0x5B5B`), 0, 4; 15: 8 |
| 4 `0x5F32`               | 6            | 0–7; 15: 2                                                         |
| 5 `0x6409`               | 5            | 0–10; 15: 1                                                        |
| 6 `0x68B3`               | 7            | 0–7; 15: 3                                                         |
| 7 `0x6C90`               | 8            | 0–7; 15: 4                                                         |
| 8 `0x70F8`               | 9            | 0–7; 15: 5                                                         |
| 9 `0x7567`               | 10           | 0–14; 15: 6                                                        |
| 10 `0x7980`              | 11           | 0–10; 15: 7                                                        |
| 11 `0x7BC2`              | 13, 14       | 13: 0 (`0x7C17`); 14: 0, 1; 15: 9                                  |
| 12 `0x7DEF`              | 2            | 0–2 (the title, its copyright line, and "Hit Any Button")          |

Part 15's ten records (0–9) are all drawn from `DS:0x0052`. No call
requests part 0 record 5, part 1 records 4–8, part 3 record 1, or part 13
record 1, and each of those parts is loaded only once, so those four
pieces of art are never shown. Part 1's records 4–8 are under the
100 × 40 size the art exporter keeps, so they are not among the exported
pictures. Part 4 record 1 and part 14 record 1 are decoded, but the pan
loops select them only on even steps (`test si, 1` at `0x5A1F` and
`0x7D91`) and pan only on odd ones (`0x5A34`, `0x7DA6`), passing record 0;
in a run of the opening in an emulator, every pan reads record 0
([The opening](opening.md#running-the-opening)).
