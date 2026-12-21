# Music

The music is played by the resident sound driver `FMDRV.COM`, which
`MAIN.EXE` calls through interrupt `0x66` ([Sound effects](sound-effects.md)
covers the driver's interface and its effect channels). This page covers how
`MAIN.EXE` changes the track: the fade-out of the track that is playing, and
the wait that holds the whole game until that fade has ended. `MAIN.EXE`
addresses are file offsets; `FMDRV.COM` addresses are its offsets in memory
(the file is loaded at `0x100`).

## The routines

Four far routines in `MAIN.EXE` make the driver's music calls, each through
the interrupt caller `0x8BC4`. Each returns at once when the driver is absent
(word `DS:0x05E6` is 0).

| Routine               | Driver call                                                            |
| --------------------- | ---------------------------------------------------------------------- |
| `0xEB2E` (`0:0x952E`) | plays the track in `AL`, as described below                            |
| `0xEBA9` (`0:0x95A9`) | function 4 with `AL`: 1 repeats the track, 0 plays it once             |
| `0xEBD0` (`0:0x95D0`) | function 2 with `AL`: fades the music out at that speed                |
| `0xEBF7` (`0:0x95F7`) | function 3: returns 1 while a track is playing, otherwise 0 (`0xEC1A`) |

In the driver:

- **Function 1** (`0x35D`) stops the music (`0x373` with `AL` = 0, `0x833`)
  and starts the track in `AL` (`0x2A2`): the track's number goes to byte
  `0x5D7`, the fade's bytes `0x5D2`–`0x5D5` are cleared, and the four
  music channels and the rhythm channel are set to the track's data. Track 0
  only stops the music (`0x2A2–0x2A9`).
- **Function 2** (`0x373`) with `AL` = 0 stops the music at once (`0x833`:
  `0x5D7` is cleared and the channels are keyed off). With any other value
  it stores `AL` as the fade speed in `0x5D2` and returns.
- **Function 3** (`0x386`) returns the playing track's number, `0x5D7`, in
  `AL`, and the repeat flag `0x5D6` in `AH`. Functions 1, 2 and 4 return the
  same two bytes.
- **Function 4** (`0x393`) stores `AL` in the repeat flag `0x5D6`. A channel
  that reaches its end starts again while the flag is set (`0xB17`, `0xE62`).
  With the flag clear the channels end, and once all have, the track's
  number `0x5D7` is cleared (`0xC79–0xCAC`, `0x858`): function 3 then
  returns 0.

## Playing a track

The game's track numbers are 0 to `0x17`. The 24 bytes at `DS:0x903C` give
the driver's track for each: `15 13 16 12 02 03 04 07 06 05 0B 09 08 0A 01 0D
0E 0F 10 14 11 0C 00 00`. Tracks `0x16` and `0x17` map to 0, which only stops
the music.

`0xEB2E` takes the track in `AL`:

1. With the Options screen's music switch off (bit `0x04` of `DS:0x0E28`), it
   stores `0xFF` in `DS:0x903B` and the track in `DS:0x903A` and returns
   (`0xEB3C–0xEB41`, `0xEB9A–0xEBA2`). The driver is not called.
2. A track above `0x17` returns (`0xEB43`).
3. It asks whether a track is playing (`0xEB47`). If one is, and it is the
   track asked for (`DS:0x903A`) with `DS:0x903B` at 0, the routine returns:
   the track goes on from where it is (`0xEB4F–0xEB5C`).
4. If another track is playing, it starts a fade at speed `0x14`
   (`0xEB5E–0xEB61`) and then calls function 3 in a loop until it returns 0
   (`0xEB64–0xEB6A`).
5. It starts the new track with function 1 (`0xEB6C–0xEB87`), sets it to
   repeat with function 4 (`0xEB8D`), clears `DS:0x903B` and stores the track
   in `DS:0x903A`.

The loop in step 4 contains nothing but the driver call. No key or mouse
button is read, nothing is drawn, and no timer wait runs, so every caller is
held until the fade has ended, with the screen as it was when the routine was
called. A pointer that is on the screen still follows the mouse, since its
driver's movement handler redraws it
([The pointer](at-sea.md#the-pointer)). When nothing is playing, as after a
track played once has ended, there is no fade and no wait.

## The fade

The driver sets timer channel 0 to a divisor of `0x1000` (`0x12B4–0x12C2`),
1,193,182 / 4,096 = 291.3 interrupts a second. Its handler (`0x1D0`) passes
every sixteenth interrupt on to the handler it replaced (`0x212–0x21F`). On
each interrupt it adds `0x36` to byte `0x120` and counts a carry in word
`0x11E` (`0x1E3–0x1EE`), 54 of every 256 interrupts, and the routine `0x11A6`
runs once for each count (`0x8CE`, `0x901–0x90B`): 61.45 times a second.

`0x11A6` handles the fade while the speed `0x5D2` is not 0. Byte `0x5D3`
counts its calls, and only every fourth is a step (`0x11AD–0x11B4`, reset at
`0x1207`). `0x5D4` counts the steps:

- While the count is below the speed, it goes up by one, to n, and the fade
  value `0x5D5` becomes n² × 255 / speed², at most 255 (`0x11CA–0x11E8`).
  The volume of the four music channels and the rhythm channel is then set
  again (`0x11EB–0x1204`).
- On the step after that, the music is stopped (`0x11B6–0x11C4` → `0x833`),
  which clears the track's number `0x5D7`.

A channel's volume is its own volume plus half the fade value, or the fade
value less `0x40` once it is `0x80` or more (`0x818`), at most `0x7F`
(`0x96A–0x97E`). Half of that sum is added to the total level of each of the
voice's carriers, at most `0x3F` (`0x981–0x9B6`), which the chip turns down
by 0.75 dB a unit.

A fade at speed S therefore takes S + 1 steps of four calls. At speed `0x14`,
the play routine's, that is 84 calls: 1.37 seconds, between 398 and 399 timer
interrupts. A channel at full volume reaches the highest total level at step
18, after 72 calls, 0.2 seconds before the wait ends.

| Step | Calls | Fade value | Added to the total level |
| ---: | ----: | ---------: | -----------------------: |
|    5 |    20 |         15 |                        3 |
|   10 |    40 |         63 |                       15 |
|   15 |    60 |        143 |                       39 |
|   17 |    68 |        184 |                       60 |
|   18 |    72 |        206 |                       63 |
|   20 |    80 |        255 |                       63 |
|   21 |    84 |    stopped |                          |

## Where the wait falls

Every call of `0xEB2E`, and what is on the screen when it is made:

| Call                  | Track                     | The screen during the wait                                                                                                                             |
| --------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `0x1C2B8`             | 3, the title menu         | The start routine `0x1C2A8` asks for it before its menu ([The title menu](title-menu.md#start-up))                                                     |
| `0xD963`              | protagonist + 4, at sea   | Black: the sea setup has faded out (`0xD959`) and draws the sea afterwards                                                                             |
| `0xE226` → `0x2062A`  | the port's track          | Black: entering a town fades out (`0xE112`) and draws the town first; the pointer comes back (`0xE22C`) and the palette fades in (`0xE232`) afterwards |
| `0x20A0E`             | `0x13` Pub, `0x12` Palace | The building's screen, drawn and faded in by `0:0x8D4E` (`0x209F7`), with no window yet and the pointer on                                             |
| `0x20B22` → `0x2062A` | the port's track          | The building's screen as the visit left it, with the pointer off                                                                                       |
| `0x38D25` → `0x37980` | a story script's `CA`     | Whatever the script has up: the panels and their text are not touched                                                                                  |
| `0x150AA`             | `0x10`, a battle          | Black: the battle setup has faded out (`0x150A3`)                                                                                                      |
| `0x15B4A`             | `0x15`, a victory         | Before the victory's picture (`0x15B56`) and message are drawn                                                                                         |
| `0x15BB3`             | `0x11`, after the victory | The victory's picture, once its message has been read and its window closed (`0x15BA9`, `0x15BAC`)                                                     |
| `0x15D6E`             | `0x14`, a defeat          | Before the defeat's picture (`0x15D73`) and message are drawn                                                                                          |
| `0x1C8C9`             | `0x14`, the game over     | Before the game over's picture (`0x1C936`) and text                                                                                                    |
| `0x26BA6`             | the track in `DS:0x903A`  | The Options screen, on switching the music on; nothing is playing, so there is no wait                                                                 |

**Entering a building.** `0x20930` draws the building behind a fade
(`0x209F7`) and then asks for track `0x13` in a Pub or `0x12` in a Palace
(`0x209FC–0x20A0E`). The wait comes before the pointer is taken off
(`0x20A17`), the story routes (`0x20A21`, `0x20A3E`) and the building's own
handler (`0x20B17`), so nothing is said or shown in the building until the
port's track has faded out. Other buildings ask for no track.

**Leaving a building.** After the handler returns, the port's track is asked
for again (`0x20B21` → `0x2062A`) and only then is the town drawn
(`0x20B26` → `0x20418`). The wait therefore shows the building, not the town.
It is there after a Pub or a Palace, and after any visit in which a story
script changed the track; in the other buildings the port's track is still
playing and the routine returns at once. The pointer was taken off before
the handler ran (`0x20A6D`), or in its place when a story route took the
visit over (`0x20A65`), and is put back after the town is drawn (`0x20B2A`).
What else shows is what the visit left: a menu is closed by then, the story
script panels are closed if the script closed them, and the vendor's window
stays with whatever text it holds, since it is drawn directly (`0xE3AF`,
[Window frames](ports.md#window-frames)) and nothing takes it off before the
screen is redrawn. Both steps are skipped when the visit ended at sea
(`DS:0x0E32` is `0xFF`, `0x20B1A`).

**A story script.** `CA` (`0x38D25`) passes its operand to `0x37980`, which
calls the play routine and, for track `0x15`, sets it to play once
(`0x37989–0x37991`). The opcode does nothing else, so the wait falls between
the opcode before it and the one after: when `CA` follows a line that waited
for a key, that line stays in its panel through the fade, and the next line
is drawn only after it.

## Other fades

`0xEBD0` is also called on its own:

| Call      | Speed  | Waits                   | When                                                                                                   |
| --------- | ------ | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `0x26BB4` | 5      | yes (`0x26BB9–0x26BC0`) | Switching the music off in Options, after the effects are silenced (`0x26BAD`): 24 calls, 0.39 seconds |
| `0x1BDE7` | `0x14` | yes (`0x1BDEC–0x1BDF3`) | Loading a game whose music switch is off (`0x1BDDE`)                                                   |
| `0x1C65F` | `0x14` | no                      | The first start, once a game is loaded or begun with the music switch off (`0x1C656`)                  |
| `0x1C6AC` | `0x14` | no                      | The same after a game over or End Game (`0x1C6A3`)                                                     |
| `0x1C6C2` | `0x14` | no                      | The start of `0x1C6BC`, before it clears the screen (`0:0x7F7`)                                        |
