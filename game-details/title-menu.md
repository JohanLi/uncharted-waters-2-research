# The title menu, saves, and character selection

What `MAIN.EXE` does between the end of [the opening](opening.md) and the
first moment of a game: the title menu, the save slots of `KOUKAI2.DAT` and
their picker, and the character selection with its name entry. All addresses
are `MAIN.EXE` file offsets; `DS:` offsets are in its data segment, which
starts at file offset `0x3BB70`, and `0:0x…` is segment 0 (file offset +
`0x5600`). Positions are given as the code passes them: columns of eight
pixels and lines.

## Start-up

`OPEN.EXE` ends on its title, waiting for a key, and the loader then runs
`MAIN.EXE`. Its first start (`0x1C638`) fades the palette in (`0:0x98A7`),
allocates its buffers (`0x1C616`) and calls the start routine `0x1C2A8` with 1. A game over, or
End Game, comes back to the same routine with 0 (`0x1C66F`).

The start routine plays track 3 (`0x1C2B6`, `0:0x952E`) and, when called with
0, reads the new-game data again: `DATA1` member 15 into the slot area at
`DS:0xE28` (`0x1C2CA–0x1C2EF`). The first start needs no read, because the
executable's own image holds those bytes there: `DS:0xE28` onwards is
`DATA1.015` byte for byte. It then opens `GRAPH2.DAT` as the picture file
(`0x1C2FB`, handle `DS:0x5D8`), runs the menu, and closes it (`0x1C316`).
Nothing is drawn first: the menu is a window on a black screen.

Before the menu, the first start creates `KOUKAI2.DAT` if it can't be opened
(`0x1C1F2–0x1C26B`): one byte (the protagonist byte `DS:0x1439`), ten empty
15-byte entries, and ten copies of the slot area, `0x7CC8` bytes each. A new
file's slots therefore all hold the new-game data.

Once a game is loaded or begun, the routine's caller opens `GRAPH.DAT`
again and enters the town, or the sea when the port byte `DS:0xE32` is `0xFF`
(`0x1C325`), and fades the music out at speed `0x14` when bit 2 of the
slot's first byte is clear (`0x1C656`).

## The title menu

The menu (`0x1C170`) loads `MENU.DAT` entry 56 (`0x1C177`), whose four items
are Load Game, New Game, Quit Game and Save Game, and shows the first three:

- A style-0 window at column 33, line 48, 13 columns by 112 lines, opened by
  `0:0x721A` (`0x1C186–0x1C196`).
- The picker `0x19586` with `bl` = 3 items and a row spacing of 32
  (`0x1C19B–0x1C1AF`; the spacing goes to `DS:0xA566`). The items are on
  lines 64, 96 and 128, centered by whole columns (`0x18D63–0x18D85`), each
  a hit box 16 lines tall (`0x18DDC–0x18DEA`).
- The picker's cancel flag is 0 (`DS:0xA55A`), so Esc does nothing
  (`0x195CE–0x195D7`).

The window is closed (`0:0x7690`) and the item's handler called through the
table of three far pointers at `DS:0xA792`: `0x1C06E` Load Game, `0x1C09C`
New Game, `0x1C10A` Quit Game. A handler that returns 0 brings the menu
back (`0x1C1DA`).

The fourth item, Save Game, is never an item here. It is the heading of the
save picker ([below](#the-picker)).

**Load Game** (`0x1C06E`) opens `KOUKAI2.DAT` and runs the
[load](#loading).

**New Game** (`0x1C09C`) runs the
[character selection](#the-character-selection) and, unless it is left with
Esc, [the new game's setup](#the-new-games-setup).

**Quit Game** (`0x1C10A`) opens a style-1 window at column 22, line 48, 36
columns by 80, prints the item's own name at column 35, line 64, and message
958, “Is it OK to exit NEW HORIZONS?”, in color 2 at column 24, line 96,
and asks YES or NO (`0x19769`). YES calls the ending routine `0x1C741` with
`0x80`, which takes its exit branch (`0x1C914`, `0x1C6BC`): the music fades
out, the screen is cleared, `GRAPH.DAT` records 60 and 62 (the KOEI logo and
“© 1994 KOEI Corporation”) are drawn at (216, 80) and (160, 230)
(`0x1C6F3–0x1C70A`), the palette fades in, a key is awaited (`0x18685`),
the screen fades out, and the program exits (`0x1C91B–0x1C922`).

### A leftover switch

`DS:0x5D6` is set to 1 at the start (`0x1B143`) and never cleared. With it at
0, the start routine would skip the menu (`0x1C307`), New Game would skip the
character selection and read the protagonist's two names, 13 bytes each, from
`C:USERNAME.DAT` (`0x1C0B5–0x1C0F2`, `DS:0xCB8`), and Quit Game's last
screen would hang instead of waiting for a key (`0x1C72C`). No file of that
name ships with the game.

## Save slots

`KOUKAI2.DAT` is `0x97` + 10 × `0x7CC8` bytes: a header and ten slots.

| Offset               | Size     | Contents                                                           |
| -------------------- | -------- | ------------------------------------------------------------------ |
| `0x00`               | 1        | The protagonist byte when the file was created; not read again     |
| `0x01` + 15 × slot   | 15       | The slot's header entry                                            |
| `0x97` + slot × size | `0x79C8` | The slot area `DS:0xE28–0x87EF`                                    |
| … + `0x79C8`         | `0x300`  | The journal, from the buffer whose segment handle is at `DS:0xE12` |

The slot's place is computed at `0x1BD24–0x1BD4F` (load) and
`0x1BF67–0x1BF96` (save): slot × (`0x87F0` − `0xE28` + `0x300`) + `0x97`.

A header entry is written by the save (`0x1BE91–0x1BF21`):

| Byte | Contents                                                               |
| ---- | ---------------------------------------------------------------------- |
| 0–2  | The month's three letters (pointers at `DS:0x8ED0`)                    |
| 3    | `/`                                                                    |
| 4–5  | The day, two characters, a space for a missing ten (`0x1BEBF–0x1BEEA`) |
| 6–8  | `/15` (`DS:0xA78D`)                                                    |
| 9–10 | The year byte `DS:0x734` + 1, two digits; the byte counts from 1501    |
| 11   | 0                                                                      |
| 12   | The port byte `DS:0xE32`, `0xFF` at sea                                |
| 13   | The protagonist byte `DS:0x1439`                                       |
| 14   | 0                                                                      |

So a save made on the first day reads `May/17/1522`. An entry whose first
byte is 0 is an empty slot.

### The picker

Both directions use one picker (`0x1BB53`), which reads the 150 header bytes
(`0x1BB6E–0x1BB8F`) and draws:

- a style-1 window at column 19, line 48, 42 columns by 288, opened by
  `0:0x721A` (`0x1BB97–0x1BBA7`);
- its heading at column 35, line 64: an item of `MENU.DAT` 56, item 0, Load
  Game, for a load (`0x1BC85`) and item 3, Save Game, for a save
  (`0x1BE37`);
- the ten slots from column 21, line 96, 16 lines apart
  (`0x1BBC5–0x1BC44`): the entry's text, then the protagonist's first name
  through `" %-8s "` (`DS:0xA768`), then the port's name, or `at sea`
  (`DS:0xA76F`) for `0xFF`. An empty slot reads `"        KOEI Game %02d"`
  (`DS:0xA776`) with the slot's number from 1;
- message 951, “Select a game slot.”, at column 28, line 272 (`0x1BC46`).

The name and the port are not kept in the header. The picker takes the
entry's protagonist and port numbers and prints the names from the sailor
and port records **in memory** (`0x1BBF9–0x1BC2F`, `0:0x5952`, `0:0x59EE`):
those of the new-game data at the title menu, and of the game being played
from Options. A save whose protagonist was renamed is listed under the
default name at the title menu, and every save with the same protagonist
shows the current game's name during a game. A renamed supply port is
listed the same way.

The rows are the picker's ten hit boxes, x 168 to 472 (`0x1BB08–0x1BB33`),
in one column, with Esc allowed (`0x1BC93`: `0x195F1` with 10 boxes, 1
column, flags 1). The cursor is color 7 XORed over the row (`0x18704`).

### Loading

Load (`0x1BC61`) runs the picker; Esc closes it and returns 0.

- An empty slot opens a style-1 window at column 25, line 256, 30 columns by
  48, with message 953, “There are no saved games.”, in color 2 at column
  27, line 272, waits 60 timer units (`0:0x57D5` with 10), closes it and
  returns to the picker (`0x1BCF0–0x1BD22`).
- Otherwise a style-1 window at column 24, line 256, 32 columns by 48 asks
  message 952, “Is it OK to load this game?”, at column 26, line 272, with
  YES or NO (`0x1BCB6–0x1BCE5`); NO returns to the picker.
- YES reads the slot and the journal (`0x1BD50–0x1BD7D`), applies the story
  bits of the slot's first byte
  ([The Duke ending](leftovers.md#the-duke-ending)), sets the protagonist's
  pointers (`0x1B34E`), copies the calendar and clock out of the slot and
  loads the data that goes with them (`0x1B968`), and, when bit 2 of the
  slot's first byte is clear, fades the music out and waits for it
  (`0x1BDDE–0x1BDF3`).

### Saving

Save (`0x1BE12`) runs the picker with the Save Game heading, then asks
message 954, “Is it OK to save this game?”, in the same window as the
load's question (`0x1BE57–0x1BE86`); NO returns to the picker. YES writes
the header entry, copies the clock into the slot (`0x1BF4F–0x1BF64`), and
writes the slot and the journal (`0x1BF9F–0x1BFC9`). Any slot can be saved
over without another question.

### Who calls them

`0x1BFE8` opens `KOUKAI2.DAT` and runs one or the other by its argument:

| Argument | Caller                                          | Does                                              |
| -------: | ----------------------------------------------- | ------------------------------------------------- |
|        0 | Options' Save (`0x26DCF`)                       | Save                                              |
|        1 | Options' Load (`0x26DD8`)                       | Load; then enters the town or the sea (`0x1C05D`) |
|        3 | [The Duke ending](leftovers.md#the-duke-ending) | Save                                              |

The title menu's Load Game calls the load directly (`0x1C08A`). Options'
Save first sets the previous-port byte `DS:0xE33` to `0x82` when the fleet
is in port (`0x26DC3–0x26DCA`), as the Duke ending does.

## The character selection

New Game calls `0x1B6A5` with 0.

### The screen

The screen fades to black (`0:0x98B1`); record 1 of the open picture file,
`GRAPH2.DAT`, the 640 × 400 map of Europe, is drawn at (0, 0) (`0x1B6B3`);
the six portraits are drawn over it (`0x1B673`, `0:0x79FE` with the
protagonist's number as the `KAO` record); and the palette at `DS:0xA680` is
set at once (`0x1B6C2`). The portraits' places are the table at
`DS:0xA710`:

| Protagonist | x   | y   |
| ----------- | --- | --- |
| João        | 56  | 184 |
| Catalina    | 104 | 280 |
| Otto        | 184 | 56  |
| Ernst       | 280 | 80  |
| Pietro      | 328 | 256 |
| Ali         | 512 | 168 |

The water shimmers. `0x1B6D2` calls `0:0x16BE` with the table at
`DS:0xA700`, 8 and 8: it hooks the BIOS timer tick (INT 1Ch), and the
handler (`0x9584`) counts 8 down and on the ninth tick writes palette
entries 8–15 from the next of the table's eight sets, starting with the
second. The table's eight pointers run through five sets of eight 12-bit
words at `DS:0xA6B0` and back: `0xA6B0`, `C0`, `D0`, `E0`, `F0`, `E0`, `D0`,
`C0`. A word is green in bits 8–11, red in 4–7 and blue in 0–3. The hook is
taken off when the selection ends (`0:0x1713`).

### Picking

Each portrait is a hit box of 64 × 80 (`0x1B6E6–0x1B720`), and the picker
runs over the six as one row (`0x1B722–0x1B733`: `0x195F1` with 6 boxes, 6
columns, flags `0x81`). Flag `0x80` (`DS:0xA56A`) makes the cursor a frame
around the box instead of the usual XOR: four rectangles in color 4, a pixel
apart, the innermost from (x1 − 2, y1 − 2) to (x2 + 2, y2 + 2), drawn over a
saved piece of the screen that is put back when the cursor moves
(`0x1877D–0x187EF`). The cursor starts on João each time.

Esc leaves the selection (`0x1B77F`): the shimmer is unhooked, the screen
fades to black and is cleared, and the title menu returns.

### The card

A pick stores the protagonist (`DS:0x1439`) and shows a card (`0x1B3D0`): a
style-1 window at column 21, line 32, 54 columns by 240, with 16-line rows.

| At (column, line)               | Text                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------- |
| 23, 48                          | The portrait                                                                  |
| 50 − half the name's length, 48 | Message 934, the first and last names, in color 4 (`0x1B408–0x1B447`)         |
| 32, 64                          | Message 935, “Age Leadership Seamanship”, in color 1                          |
| 42, 80                          | Message 936, “Knowledge Intuition”                                            |
| 42, 96                          | Message 937, “Courage Charm”                                                  |
| 32, 112                         | Message 938, “Skill Swordplay”                                                |
| 36, 64                          | Age (sailor byte `+0x22`), `%3d`, in color 0                                  |
| 53 and 69, 64                   | Leadership (`+0x14`), Seamanship (`+0x15`)                                    |
| 53 and 69, 80                   | Knowledge (`+0x16`), Intuition (`+0x17`)                                      |
| 53 and 69, 96                   | Courage (`+0x18`), Charm (`+0x1A`)                                            |
| 69, 112                         | Swordplay (`+0x19`)                                                           |
| 33, 128                         | The skill's name: `DS:0xA762` by protagonist, into the names at `DS:0x0A48`   |
| 25, 160                         | The description: `DS:0xA75C` by protagonist, messages 50–55, columns 25 to 70 |

The skills are Negotiation, Gunnery, Gunnery, Cartography, Celestial
Navigation and Accounting, in the protagonists' order.

Then `0x1B379` asks message 947, “Is this OK?”, in a style-1 window 24
columns by 48. The card ends by setting the text margins back to the whole
screen (`0x1B5E7`), so the window's column is the middle of 80 columns less
12, column 27, and its top is 24 lines below the description's last line
(`0x1B37B–0x1B3B0`).

- **NO** closes the card and returns to the map.
- **YES** closes the card, keeps a copy of the names (`0x1B61D`), and opens
  the [name entry](#names). The card and the question are then shown again
  with the names as entered. A second YES ends the selection; NO puts the
  names back (`0x1B647`) and returns to the map.

### Names

`0x1B5F4` opens a style-1 window at column 40, line 48, 40 columns by 96,
with message 940, “Enter a new name. Select ESC to use the default name.”,
and calls `0x365CE`, which runs the name entry twice, eight characters
each, straight into the sailor record: `First name?` (`DS:0xBAFA`) for the
name at `+0x00`, then `Last name?` (`DS:0xBB06`) for the one at `+0x09`.
It is the entry that names ships and ports (`0x363DA`), and it starts
empty.

The entry returns 1 for a name, 2 for Esc and 3 for Enter with nothing
typed (`0x364D0–0x3652C`), and only a 1 writes the name (`0x36506`):

- Esc at the first name ends both entries, and both names stay
  (`0x365ED–0x365F8`).
- Enter with nothing typed keeps that name and goes on to the next.
- Esc at the last name keeps it, with the first name as entered.

Nothing else is asked. Whatever the names are, the new game's setup then
runs on the same slot area, so the other five protagonists keep their
names.

## The new game's setup

`0x1BA96` works on the slot area as the character selection left it:

- The protagonist's fleet is marked active (`0x1BAA5`, fleet byte `+0x29`
  bit 0), and the game starts in that fleet's home port (`+0x26`, copied to
  the port byte `DS:0xE32`), whose port record gets bits `0x50` of byte
  `+0x13` (`0x1BAB8–0x1BAC9`).
- Luck (sailor byte `+0x1B`) is rolled as `random(101)` (`0x1BAA9–0x1BAB5`).
- 50 of the 98 villages are chosen and the ten treasures hidden among the
  rest (`0x1B9A2`).
- The sea view is centered on the fleet (`0x1BA38`).
- The calendar and clock are copied out of the slot and the data that goes
  with them is loaded, as after a load (`0x1B968`).
- The chart is cleared and columns 4–16 of rows 8–17 are charted
  (`0x1B90A`).
- The journal's `0x300` bytes are filled with `0xFF` (`0x1BADD–0x1BB01`).
