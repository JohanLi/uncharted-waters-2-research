# Uncharted Waters: New Horizons Research

<p align="center"><img src="assets/readme/title.png" width="640" alt="The title screen of Uncharted Waters: New Horizons"></p>

How a 1994 DOS game works, read from its own files. This repository takes apart KOEI's _Uncharted Waters: New Horizons_ (大航海時代II): the rules inside its program, the scripts behind its six stories, and its art, maps, and music.

It began as a few scripts that extracted graphics. Most of it is now written research, with addresses in the game's code to back it up. It feeds two projects: a [player's guide](https://johan.li/uncharted-waters-2) ([source](https://github.com/JohanLi/uncharted-waters-2)) and a browser remake, which is private.

## What's here

|                                                                                  |                                                                                                     |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **[The rules](game-details)**                                                    | Trade, ships, sailors, weather, Fame, naval battles, and duels, down to the formulas                |
| **[The stories](game-details/storylines)**                                       | All six storylines, Guild jobs, and royal missions, and what triggers each scene                    |
| **[The computer's fleets](game-details/npc)**                                    | How they choose a goal and find their way around the world                                          |
| **[The dialog system](dialog-system)**                                           | How the game picks what each character says                                                         |
| **[Leftovers](game-details/leftovers.md)**                                       | Art, text, and features that are in the files but never appear                                      |
| **[The Chinese version](game-details/version-differences.md)**                   | A different story, other discoveries, and its own bugs                                              |
| **[The opening](game-details/opening.md) and [endings](game-details/ending.md)** | Recorded by running the original programs in an emulator                                            |
| **Tools**                                                                        | The [extractors](scripts), a [save editor](save-editor), and a [trade planner](strategy/trading.md) |

## The art

All of it comes from the game's own files.

### The six main characters

<img src="assets/readme/main-characters.png" width="768" alt="João, Catalina, Otto, Ernst, Pietro, and Ali in the opening">

<details>
<summary><b>Scenes from the stories</b> (spoilers)</summary>
<br>
<img src="assets/readme/story-art.png" width="768" alt="24 of the 27 story pictures">
</details>

### Portraits

<img src="assets/readme/portraits.png" width="768" alt="120 of the 128 character portraits">

The game puts together the faces of its other sailors from separate parts:

<img src="assets/readme/generated.png" width="768" alt="Generated sailor portraits">

### Shopkeepers

<img src="assets/readme/vendors.png" width="768" alt="The people behind the counter in each building, then three the game never shows">

### Ships

<img src="assets/readme/ships.png" width="640" alt="All 25 ship models">

### Items and discoveries

<img src="assets/readme/items.png" width="768" alt="32 of the 43 item pictures">

<img src="assets/readme/discoveries.png" width="768" alt="96 of the 99 discovery pictures">

### Trouble at sea

<img src="assets/readme/sea-events.png" width="768" alt="Pictures of events at sea">

### Duels

<img src="assets/readme/duels.png" width="768" alt="A duel at sea and one in port">

### The world and its ports

<img src="assets/readme/world-map-tiles.png" width="768" alt="Iberia and the western Mediterranean on the world map">

<img src="assets/readme/towns.png" width="768" alt="Lisbon and Istanbul">

<img src="assets/readme/sprites.png" width="768" alt="Characters and townspeople as they walk in port">

### Maps of what the game hides

The summer winds, and the network of sea lanes that computer fleets follow:

<img src="assets/readme/winds.png" width="768" alt="Summer winds">

<img src="assets/readme/navigation.png" width="768" alt="The computer fleets' navigation graph">

<details>
<summary><b>The endings</b> (spoilers)</summary>
<br>
<img src="assets/readme/endings.png" width="768" alt="Pictures from the endings">
</details>

---

The game and its art, text, and music belong to Koei Tecmo. The [MIT license](LICENSE) covers this repository's own code and notes.
