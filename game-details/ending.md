# The endings

The six story endings and the Duke ending are played by `END.EXE`, a program
of its own. `MAIN.EXE` hands it the ending's number and exits
([The Duke ending](leftovers.md#the-duke-ending)); which pictures it draws for
each protagonist is in
[The opening and the endings](leftovers.md#the-opening-and-the-endings). This
page covers how it runs: what it is told, its scenes, its key prompts, its
text and its music. Addresses are `END.EXE` file offsets unless marked; its
image starts at `0x200` and its data segment at `0x9880`.

## What END.EXE is told

`MAIN.EXE`'s ending routine leaves four values with interrupt `0x65`, which
belongs to the loader, `KOEI.COM`, and exits (`MAIN.EXE 0x1C872–0x1C899`). `END.EXE`'s main routine reads them back (`0x3B7–0x3D6`):

| Function | Value                                                                                           |
| -------- | ----------------------------------------------------------------------------------------------- |
| `0x301`  | the ending: the protagonist, 0–5, for a story ending; `0x100` + the protagonist for the Duke    |
| `0x401`  | the nation, 0–5, for the Duke ending; 0 for a story ending                                      |
| `0x501`  | a check word: the ending shifted left 7, ORed with the nation, XOR `0x1565`                     |
| `AH` = 2 | a far pointer (`CX:BX`) to the protagonist's name, the first and last name separated by a space |

When the check word does not match, the program ends without playing an
ending (`0x3D9–0x404`). The name is copied to `DS:0x37D4` (first, up to 8
characters) and `DS:0x3811` (last) and fills the `%s` of the texts
(`0x407–0x46D`). `MAIN.EXE` builds it at `DS:0xBF54` from the sailor record
(`MAIN.EXE 0x1C80A–0x1C82D`).

## The scenes

Every ending is drawn in the 400 lines in the middle of a 640 × 480 screen:
the drawing routines add 40 to each line (`0x3E24–0x3E3B`).

A story ending has four scenes.

1. **A conversation**, in portrait windows inside a border of leaves, a
   treasure chest and mermaids, each window waiting for a key, and then a
   closing paragraph under a picture from the story, with a key prompt of its
   own. João's scene has 15 key prompts, Otto's 16, Pietro's 15 and Ernst's 11. Catalina's and Ali's have one: they have no conversation, only the
   paragraph.
2. **The journal.** An open book, with pictures from the story in gray and
   the protagonist's account typed out beside them, page after page.
3. **The closing pages.** The protagonist reads in bed while a text about the
   Age of Exploration scrolls under a series of pictures.
4. **“The End”**, which fades into the KOEI logo. The logo waits for a key
   before the program ends (`0x4C2`).

The Duke ending replaces scenes 1 and 2 with the ruler's scene: the ruler of
the protagonist's nation congratulates the protagonist in three lines and two
answers, five key prompts in all. The screen is then cleared, and from the
moment the protagonist's picture has slid in the program draws exactly what
the story ending draws from there, to the end.

By its own waits alone, with every prompt answered at once, a story ending
takes 62,041 to 70,401 timer interrupts, 213 to 242 seconds; the Duke ending
takes 36,294, 125 seconds. The program's work between the waits, most of it
decoding pictures at a change of scene, adds time that depends on the
machine.

## Waiting for a key

`END.EXE` waits for the player in two routines.

- **The prompt** (`0xFB2`). After waiting until no key or button is down
  (`0xF93`), it draws a caret (`0x42F8`), waits 24 timer units, restores what
  was under it (`0x40ED`), waits 24 more, and repeats (`0xFFF–0x1059`). Each
  wait (`0x2943` → `0x28FF`) ends early on Enter, Esc, the `0` key
  (`0x2923–0x292D`) or the mouse button (`0x2931` → `0x27AB`). Ten places
  call it.
- **The still screen** (`0xFA9` → `0xF7D`), called once, from the main
  routine after the last scene (`0x4C2`): it loops on the keyboard and mouse
  without the timer.

No other wait can be cut short: the plain wait `0x28D6` (14 callers) and the
animation loops (`0x54C`, `0x3102`, `0x325D`, `0x32C7`) only count the timer
down. Keys pressed outside a prompt are thrown away when the next one starts.

The timer is the sound driver's (`INT 66h`, `AX` = `0xF101` to set and
`0xF100` to read; `0x4BA0`, `0x4BAD`), about 60.3 units a second
([Sound effects](sound-effects.md)).

## Text

The texts are in `END.EXE`'s data segment and are printed by a `printf`-like
routine (`0x19A6`) through the character routine `0x1F22`, which handles the
escape codes and the margins (`DS:0x194E`, `0x1950`). A glyph is 8 × 16
pixels from the program's own font, `DS:0x113C + 16 × code` (`0x1C70`; file
offset `0xABBC` for code `0x20`), made bold by ORing each row with itself
shifted left when the style byte `DS:0x1957` is 1 (`0x1C97`).

The glyph is drawn through a far pointer chosen by `DS:0x1956`
(`0x1D7F–0x1D8B`): the routine at `0x4326` when it is nonzero, as in the
conversations, where it is 7. That routine patches its own code before it
draws. Its color word has `DS:0x1956` in the high byte and the text color
`DS:0x1955` in the low byte (`0x1FE1–0x1FF8`). For each of the four bit
planes it writes an immediate (`0xFF` when the high byte's bit is set, else 0) and one of two instructions (`or al, dh` when the low byte's bit is set,
else `and al, dl`, where `dh` holds the glyph's row and `dl` its complement)
into that plane's lines of its loop (`0x4335–0x439C` write into
`0x43C3–0x43F3`).

## Music

`END.EXE` does not use `D2.MML`. It carries its own music in a segment of its
image (segment `0x7FC`, file offset `0x81C0`), which the start-up routine
gives to the driver's function 0 as `0x7FC:2` (`0xF49` → `0x5B6C`): a table
of two tracks, four channel pointers and a zero word each, at offset 2, then
the voices and the channels' data.

The music routine (`0x35CA`) takes a track number. If music is playing and
it is another track, it first fades it out (driver function 2 with `AL` =
`0x14`, `0x36A8`) and polls the driver's status (function 3, `0x36EB`) until
it is silent (`0x362F–0x3635`). It then starts the track (function 1 with
`AL` = track + 1) and sets whether it repeats (function 4, `0x366E`: `AL` = 1
for track 0, else 0).

Every ending makes the same calls:

| When                                  | Call                          |
| ------------------------------------- | ----------------------------- |
| The first scene appears               | track 0, repeating            |
| The first scene's last prompt is over | fade out at `0x14` (`0x35C3`) |
| The second scene begins               | track 1, once                 |
| “The End” is on the screen            | fade out at `0x78`            |

Track 1 is four minutes long, longer than the rest of any ending. Track 0's
four channels repeat after spans of slightly different lengths, about 30.8
seconds, so the whole does not come round to the same place.

## Recording the endings

`scripts/ending` runs `END.EXE` in a CPU emulator with a model of the VGA
card, DOS's file calls, the loader's `INT 65h` and the sound driver
(`emulator.py`, adapted from the opening's in `scripts/intro`). `trace.py`
records every change of the screen and palette, each key prompt and each
call to the driver at its timer interrupt, `pack.py` writes the recordings
to `endings/` as parts that a player can chain, and `music.py` renders the
two tracks. The emulator gives the work between two waits no time;
`timing.py` compares a recording with a video of the game and reports how
far the video falls behind. The emulator drops its translated code whenever the program
writes into its own code, which the glyph routine above needs.
