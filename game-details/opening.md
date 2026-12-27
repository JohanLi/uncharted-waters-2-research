# The opening

How `OPEN.EXE` draws the opening: which `OPGRAPH.LZW` records make up each
screen, where they go, which palette they use, and how the eyes animate and
the panoramas pan. Everything here was checked against a capture of the
running opening ([Evidence](#evidence)). The scene order and the records each
scene loads are in [Leftovers](leftovers.md#evidence-openexe). All addresses
are `OPEN.EXE` file offsets; `DS:` offsets are in its data segment, which
starts at file offset `0xA5E0`. The extractor is
[`scripts/opening`](../scripts/opening/index.ts) (`pnpm draw-opening`).

## Drawing calls

Every picture is decoded from its record into a buffer by `0x48C7` (the
record found by `0x5108`), then copied to the screen. Two copy routines
take the same position and size, in byte columns of eight pixels and lines,
on the 640 × 400 screen:

- `0x5263`: `ax` column, `dx` line, `bx` width in bytes, height on the stack;
  used for whole pictures and the patches drawn over them. It draws them a
  plane at a time, some planes through a dither that thickens over four
  calls a tick apart (`0x2A0B`), others copied whole (`0x2ABB`), so a
  picture builds up over several ticks.
- `0x5CE`: column, line, width, height, a mode, then the offset in the
  buffer and the buffer; used for frames stored one after another, such as
  the eyes. Mode 0 writes the picture; 1–3 combine it with the screen (XOR,
  AND, OR); 4 writes only its non-black pixels.

In every call the width and height match the record drawn (a 464 × 280
picture is drawn 0x3A bytes by 0x118 lines), which is how the arguments are
read.

## Palettes

Character pictures use only colors 0–7. Seven scenes fade in to the palette
at `DS:0x00F8` (`0x4DE8`, which steps the current palette `DS:0x0B30` one
unit toward the target until they match): the first eight entries of the
main game's palette, with 8–15 black. The two men's scene fades in to
`DS:0x0188` instead, a darker set (`0x7A79`). Entries are stored blue, red,
green, 0–15 each, as in `MAIN.EXE`, and shifted left by two into the VGA DAC
(`0x1949`, `0x19B8`).

## The scenes

Every scene draws its main picture at column 0x0B, line 0x30, which is
(88, 48). Five scenes then draw a patch over it, the character turned to face
you. João's draws its patch last instead: he faces you from the start, and
after the blinking and a wait of 540 units (`0x5EA5`) his text panel is erased
(`0x5F03`) and he turns away and closes his hand (`0x5F1D`). It holds for 60
units. Seven scenes animate eye frames over the faces; the two men's glow on
a black screen before their picture appears. Positions below are on
the screen; the extractor gives them relative to the picture too, but leaves
out João's patch.

| Scene       | Routine  | Part | Main          | Patch, at                           | Eye frames, at                                                       |
| ----------- | -------- | ---: | ------------- | ----------------------------------- | -------------------------------------------------------------------- |
| João        | `0x5A90` |   12 | 0             | 4, 160 × 144, (304, 72), at the end | 1–3, 48 × 16, (368, 120)                                             |
| Catalina    | `0x5F32` |    6 | 3             | 4, 336 × 232, (192, 48)             | 5–7, 48 × 24, (432, 120)                                             |
| Otto        | `0x6409` |    5 | 6             | 7, 96 × 120, (152, 64)              | 8–10, 56 × 24, (184, 104)                                            |
| Ernst       | `0x68B3` |    7 | 3             | 4, 120 × 120, (184, 64)             | 5–7, 48 × 16, (208, 112)                                             |
| Pietro      | `0x6C90` |    8 | 3             | 4, 96 × 120, (360, 80)              | 5–7, 48 × 16, (376, 128)                                             |
| Ali         | `0x70F8` |    9 | 3 (464 × 296) | 4, 104 × 128, (160, 48)             | 5–7, 48 × 16, (200, 88)                                              |
| Three women | `0x7567` |   10 | 5             | —                                   | 6–8 at (344, 120), 9–11 (48 × 24) at (368, 192), 12–14 at (440, 112) |
| Two men     | `0x7980` |   11 | 10            | —                                   | 0–4, 72 × 40, (216, 72); 5–9, 80 × 48, (136, 200)                    |

Main pictures are 464 × 280 unless noted. Eye frame 0 is identical to the
picture underneath; frames 1 and 2 close the eyes halfway and fully.

## Blinking

With the face drawn, each scene runs a loop of steps, each waiting 2 units of
the game's timer (`0x4808`, INT 66h F101h; about 60.3 units a second, see
[Tick pacing](at-sea.md#tick-pacing)), so about 33 ms a step:

- **Six main characters**: 90 steps (`cmp si, 0x5A`). On step _s_, when
  (_s_ + 40) mod 50 is below 5, the eyes show frame 2 − |phase − 2|: 0, 1,
  2, 1, 0. That blinks twice, at steps 10 and 60 (`0x6854–0x689B` for Otto;
  the other scenes have the same code).
- **The three women**: 65 steps (`cmp si, 0x41`), each woman on her own
  cycle: _s_ mod 50, (_s_ + 40) mod 60, and (_s_ + 52) mod 55, the same five
  frames each time (`0x78A9–0x7965`).
- **The two men**: their glowing eyes come first, alone on a black screen.
  Sixteen steps of 4 units (about 66 ms) read the table at `DS:0x0754`, one
  byte a step: the low nibble is the first man's frame, the high nibble the
  second's, 0xF for none (`0x7AD0–0x7B45`). The frames grow from a slit to a
  burst of light and back, the second man's starting four steps later. Only
  then is the picture drawn (`0x7B70`), the men's eyes dark, with no glow
  over them.

During the first eight steps the main characters' scenes also draw their
text panel from part 15, the name, age, and a few lines about them
(`0x293D`).

## The other screens

The rest of the opening, in the order it plays. Text records (part 15) are
drawn over the picture with their black left out.

| Screen                                      | Routine                       | Palette               | Records, at                                                             |
| ------------------------------------------- | ----------------------------- | --------------------- | ----------------------------------------------------------------------- |
| KOEI logo, "KOEI presents"                  | `0x5402`                      | `0x2D8`               | 0:0 at (216, 96); 0:1 at (216, 224)                                     |
| "An Eiji Fukuzawa production"               | `0x5402`                      | `0x2D8`               | 0:2 at (120, 188)                                                       |
| "From its Rékoeition series"                | `0x5402`                      | `0x2D8`               | 0:3 at (248, 120); 0:4 at (128, 192)                                    |
| "Uncharted Waters"                          | `0x5619`                      | `0x1B8`, then `0x1E8` | 1:0, 1:1, then 1:2, at (120, 88)                                        |
| "New Horizons"                              | `0x5619`                      | `0x248`               | 1:3 at (104, 80)                                                        |
| Sea panorama                                | `0x584A`                      | `0x128`               | 3:0 at (0, 100); 4:0 and 4:1 to its right; caption 15:0 at (96, 330)    |
| The six main characters, the women, the men | see [The scenes](#the-scenes) |                       | text panels below                                                       |
| Boarding panorama                           | `0x7BC2`                      | `0x128`               | 13:0 at (0, 100); 14:0 and 14:1 to its right; caption 15:9 at (72, 330) |
| Title                                       | `0x7DEF`                      | `0x368`               | 2:0 at (64, 54); 2:2 at (168, 310); 2:1 at (160, 350)                   |

Each character scene's text panel, its name, age, and a few lines about
them, comes from part 15: João 15:8 at (48, 64), Catalina 15:2 at (48, 64),
Otto 15:1 at (288, 64), Ernst 15:3 at (336, 80), Pietro 15:4 at (48, 64),
Ali 15:5 at (368, 64), the women's line 15:6 at (80, 176), and the men's
15:7 at (352, 144). Palette entries are listed by their `DS:` offset.

What moves:

- **Fades.** Screens fade in and out by stepping the palette one unit at a
  time toward its target (`0x5027`, `0x515C`, `0x5187`), usually 4 units
  between steps. The KOEI screens fade to `0x2A8`, where only the logo's red
  shows, then to `0x2D8`, which adds the white text.
- **"Uncharted Waters"** is water flowing up through the letters. Record 0,
  the lettering, is drawn first under a black palette, and only its fourth
  plane matters from then on: set for the background, clear for the
  letters. Record 1, a water texture, is then copied into the other three
  planes 106 times (`0x2CB4`), one line further down the texture each time,
  wrapping at its 224 lines, so the water rises a line per step. `0x1B8`
  makes colors 8–15 black and 0–7 a blue ramp, so the water only shows in
  the letters. For the first 90 steps the palette fades in from black, but
  not evenly: `0x4CAE`, called twice a step, moves four of the palette's 48
  bytes one unit toward `0x1B8` (bytes c, c + 12, c + 24, and c + 36, with
  c counting 0 to 11 and starting over). Each byte moves once every six
  steps, so the colors brighten out of step with one another, and 15 units
  take all 90. The last 16 steps fade every byte at once to `0x1E8`
  (`0x4DE8`), turning colors 1–7 white; the texture only uses colors 2–7,
  so the letters end solid white. Record 2, the finished title, is drawn
  next and matches that frame pixel for pixel. Steps last 5 units, the last
  16 one more (`0x4DE8` waits a unit itself): about 86 and 110 ms in the
  capture, 9.3 seconds in all. The white title then holds about 1.2
  seconds, of which the code waits only 5 units; the rest is unpacking
  records 2 and 3. The letters fade to black (`0x308`), a step every 3
  units, and "New Horizons" is drawn. The extractor writes the animation
  as `uncharted-waters.webp`.
- **"New Horizons"** fades in to `0x248`, a fiery gradient. The routine
  fades to `0x218` first, but it's the same white as `0x1E8`, so that
  changes nothing.
- **The panoramas pan.** Each pan step moves planes 0–2 of the 640 × 200
  window one byte (8 pixels) left, copying the screen's memory onto itself
  (`0x2D26`), and writes the next byte column of the ship picture at the
  right edge (record 0 of part 4 or 14, four bytes a column). The panoramas
  only use colors 0–7, so plane 3 is left alone. The loop runs 80 steps on
  the sea and 64 boarding and pans on every other one, so 40 and 32 columns
  come in: a pan every 16 ticks on the sea and every 10 boarding, and 18 and
  12 over the last eight, as each fades out (to black, `0x308`, and to white,
  `0x338`) a unit a step. The caption is drawn on step 8 at sea and step 12
  boarding. The loop picks the ship's second frame (record 1, decoded into
  the buffer at `DS:0x0056`) on even steps, but only pans on odd ones, so
  that frame is never drawn. A pan step rewrites the whole window, which in
  the capture takes about 3.5 display frames, drawn top to bottom while the
  screen shows it; the picture then holds until the next step. At about 60
  ticks a second, the pans move 30 and 48 pixels a second, in jumps of 8:
  the smallest move a byte copy can make.
- **João's scene** opens with a star twinkling in the dark (part 5,
  records 0–4).

### Timeline

From the capture, in seconds from the start (about 3 minutes 56 in all,
then the title waits for a key, or for its music to end;
[below](#skipping-the-titles-key-and-the-replay)):

| Screen             |  From |    To |
| ------------------ | ----: | ----: |
| KOEI               |     0 |     4 |
| Fukuzawa           |     7 |   9.5 |
| Recoeition series  |    12 |  14.5 |
| "Uncharted Waters" |    20 |  30.5 |
| "New Horizons"     |  30.5 |    40 |
| Sea panorama       |  41.5 |  53.5 |
| João               |  58.5 |    78 |
| Catalina           |    83 | 100.5 |
| Otto               | 102.5 | 122.5 |
| Ernst              |   127 |   145 |
| Pietro             |   151 |   169 |
| Ali                |   174 |   192 |
| The three women    | 195.5 | 201.5 |
| The two men        |   204 | 211.5 |
| Boarding panorama  | 213.5 | 222.5 |
| Title              | 224.5 |     — |

## Skipping, the title's key, and the replay

The main routine (`0x7FC9`) clears a flag, `DS:0x049C` (`0x800F`), runs the
KOEI screens (`0x8015`, the first entry of the scene table at `DS:0x0774`),
then entries 1–11 in turn, stopping after the first that returns with the
flag set (`0x8019–0x803E`), and then the title, entry 12 (`0x8040`).

- **Skipping.** The scenes wait through two routines that read the keyboard
  and the mouse on every pass: `0x4FC7`, which waits out the running timer,
  and `0x4FEB`, which waits a number of units. Enter or Space, or a mouse
  button, which the reader `0x4F5E` reports as Enter (`0x4F72–0x4F80`), sets
  the flag (`0x4FC0`). Every scene tests it after its waits and returns, in
  about eighty places (`0x5A61` in the sea panorama's pan loop, for one).
  Other keys do nothing. The scenes left are passed over and the title is
  next.
- **The music always starts.** The loop calls entry 1, “Uncharted Waters”,
  before it first tests the flag, so that scene is entered, and starts the
  music, even when the KOEI screens were skipped.
- **The title** (`0x7DEF`) fades whatever is on screen to black (`0x7E00`),
  draws its pictures, and fades in to `0x368` (`0x7F0F`). It then waits up
  to 120 units for any key or button (`0x7F1C–0x7F37`), draws “Hit Any
  Button” (`0x7F39–0x7F58`), and, with no key yet, waits up to 120 more
  (`0x7F61–0x7F7C`). After that it tells the sound driver not to repeat the
  music (`0x7F7E–0x7F82`) and goes round a unit at a time until a key
  comes or the music has ended (`0x7F8B–0x7FA8`, `0x4AF2`). It leaves the
  flag saying whether a key came (`0x7FAA–0x7FB1`), fades the music and the
  screen out, and clears the screen (`0x7FB4–0x7FC1`).
- **The replay.** With no key the main routine starts over from the KOEI
  screens (`0x8044–0x8049`). With one it waits 60 units and returns to the
  loader, which runs `MAIN.EXE`
  ([The title menu](title-menu.md)).

[`scripts/intro/title-wait.py`](../scripts/intro/title-wait.py) runs the
game's code past the title with no key: the music ends 65,992 of the sound
driver's timer interrupts after it starts, 226.54 seconds. In the capture's
timing that is about 14.6 seconds after the last tick of the record below,
where the title has been up for its two waits of 120.

## Cutouts

The pictures are drawn straight onto black, and the figures use the same
black for hair, coats, and shadows, with no outline between them and the
background. The extractor's cutouts of the women and the men (for a light
page) therefore don't remove every black pixel touching the edge. They take
a smoothed outline of the colored pixels (a closing with a disc of radius
12, which bridges the gaps in hair and coats), treat black reachable from
the picture's open edges around it as background, and keep everything else.
The bottom edge, and for the men the left one, count as part of the figures,
which the picture cuts off there.

## Running the opening

[`scripts/intro`](../scripts/intro) runs `OPEN.EXE` itself in a CPU
emulator, with a model of the VGA card, DOS's file calls, and the INT 66h
timer, whose ticks pass only while the game waits for them. It records
every call to a routine that uses video memory (`0x5CE`, `0xA08`, `0x293D`,
`0x2A0B`, `0x2ABB`, `0x2BC6`, `0x2C26`, `0x2C77`, `0x2CB4`, `0x2D26`), with
its arguments; every picture `0x48C7` decodes, and where to; and the
palette; each at its tick. No other code writes video memory. The opening runs
11,684 ticks, from start-up to the title screen waiting for a key.

A player in [`scripts/intro/player`](../scripts/intro/player) replays that
record with TypeScript versions of the same routines (`routines.ts`), which
do the same port writes and memory reads and writes in the same order.
`pnpm build-intro` writes the player, the record, and the music into one
page that opens straight from disk, `scripts/intro/output/intro.html`. It
also writes the record and the pictures to [`opening/`](../opening), which
is kept in the repository with the music (`render-music.sh`), for the
remake to play. The replay matches the emulator's
screen at every one of the 11,684 ticks, pixel for pixel. Its timing comes
from the capture: the first capture frame showing each tick's screen gives
1,065 tick-and-time pairs (`timing.json`). The ticks run at about 60.3 a
second, except where the game stops to load and decode a part
(about 2–3 seconds between the KOEI screens and "Uncharted Waters", about a
second before most scenes). At 319 moments 0.7 seconds apart, 296 replayed
screens match the capture's in 99% of their values or more; the rest catch
a screen being drawn. On top of that exact picture, the player smooths three
things the game does in steps (`smooth.ts`): the panoramas
glide a pixel at a time between their 8-pixel steps, fades blend between
palette steps, and the characters' text panels fade in over the ticks of
their dither dissolve.

The ticks come from KOEI's sound driver, `FMDRV.COM` ("OPL-II Sound
Driver Version 3.11", which `KOEI.COM` runs before the game). It sets the
PC's timer to 1193182 / 4096, 291.3 interrupts a second, and its handler
(`0x01D0` in the file loaded at 0x100) adds 0x35 to a byte each interrupt
and counts the game's timer down each time the byte overflows: 291.3 × 53
/ 256 = 60.3 ticks a second. `scripts/intro/sound.py` runs the driver and
then `OPEN.EXE` in the emulator, as `KOEI.COM` does, and records every
write the driver makes to the FM chip (ports 0x388 and 0x389), with the
interrupt it follows; `render-music.sh` plays them through Nuked-OPL3, an
emulator of the chip. That is the player's music. It matches the
capture's sound throughout, loops included (pitch-class profiles in
1.5-second windows 0.98–1.00 alike), from 16.653 seconds into the capture,
when the "Uncharted Waters" scene starts it.

## Evidence

- Otto's scene, as an example: picture 6 at (0x0B, 0x30) by `0x5263` at
  `0x673B`, the patch at (0x13, 0x40), 0x0C × 0x78, at `0x6813`, the eye
  frames decoded 0x2A paragraphs apart at `0x6792–0x67DB`, and drawn by
  `0x5CE` at (0x17, 0x68), 7 × 0x18, offset 0x2A0 × frame, at `0x6898`.
- A capture of the running opening (DOSBox, 640 × 480 at about 60 frames a
  second, the game's 400 lines starting at line 40) matches the extractor:
  - every character scene's still, pixel for pixel wherever the text panel
    doesn't cover it, with the picture at (88, 48), and every text panel's
    lettering at the position above;
  - the other screens, pixel for pixel, the panoramas before they pan (the
    caption only appears once they do);
  - every blink: each main character twice, frames 1, 2, 1 for two to three
    captured frames each, about 1.7 seconds apart; the women at the steps
    their cycles give (the second woman once, 0.67 seconds after the first);
  - the two men's glow, on black, in the table's order, before their
    picture;
  - the panoramas' pan, measured frame by frame;
  - "Uncharted Waters", frame by frame: every captured frame between two
    steps matches the extractor's animation pixel for pixel, at the step
    the code gives for it; the others catch a step being drawn.
