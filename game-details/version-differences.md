# The Chinese and English versions

How the Traditional Chinese DOS version differs from the English DOS version
that the rest of this repository describes. Names, story, rules, bugs, art, and
data are covered; a full list of names is in the [appendix](#appendix-names).

Everything here is read from the files of both versions: the programs, the data,
and the story scripts. **The Chinese game was not run**, so what appears on the
screen is inferred from the code. “EN” and “CN” before an address mean a file
offset in the English or the Chinese `MAIN.EXE`, unless another file is named.

| File    | SHA-256                                                            |
| ------- | ------------------------------------------------------------------ |
| English | `6a02745af59b9a95918b42c2e5f8fe249a05f2d48bb33a6d54599536cb1a3eeb` |
| Chinese | `5854c3fc79c53e7cdb7c6ed70ed5eb01d251786a886060c6846d468453a499bc` |

## In short

- **The rules are nearly the same.** Prices, ship and gun figures, winds, port
  data, fleets, item ratings, and every number table in the program are
  identical. About a dozen rules differ ([Gameplay](#gameplay)).
- **The story is not the same.** In Chinese, João looks for the Christian kingdom
  of Prester John, which turns out to be Aksum, split by a civil war. In English
  he looks for Atlantis, sunk by an earthquake ([Story](#story)).
- **English replaced 14 discoveries**, 13 of them peoples, with animals, plants,
  and places ([Discoveries](#discoveries)).
- **The Chinese version has several bugs** that the English one doesn't, among
  them a Fame test in Catalina's story that never applies
  ([Bugs](#bugs-only-the-chinese-version-has)).
- **English has more text**: 401 more general messages, extra warnings, and
  tutorial dialogue ([Text](#text-only-one-version-has)).

**Which one was changed?** Where it can be told, the English one. The Chinese
files still contain Japanese title names (`DATA1.LZW` parts 16 and 17), the
Japanese ending text (`ENDGRP.DAT` 54–55), and English opening captions with the
Chinese version's facts: “Otto Spinola, Age: 25”, “João Ferrero”, “the legendary
kingdom of Prester John” (`OPGRAPH.LZW` part 13). For the rest of the story this
is likely, but the Japanese game has not been compared.

## The release

- The Chinese version was made in September 1994 and distributed by 第三波文化事業.
  The game says so itself, in a discovery nobody can find (`COLONY.DAT` record 99).
- `MAIN.EXE` asks for a password from a printed table when it starts (CN
  `0x3AF7C`, up to three tries). In the copy examined, an unconditional jump skips
  the result (CN `0x1B3FF`), and the file is two months newer than the others. It
  is probably a cracked copy; nothing else in it looks altered.
- The English version has an installer and a separate screen driver
  (`GRPDRV.EXE`). The Chinese copy has neither, and has two font files instead.

## Gameplay

| Subject                             | Chinese                                                                                             | English                                              |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Waitress, **Ask Info**              | Job Info, **her tastes**, **her age**                                                               | Job Info, **Port Info**                              |
| Finding a people                    | Some attack, and part of the crew is lost                                                           | There are no peoples to find                         |
| Crew staying in a village           | Never                                                                                               | After most discoveries, 1 chance in 16               |
| Telling a waitress a story          | Discoveries 0–89 only                                                                               | All discoveries                                      |
| Hull materials                      | All six for the **Kansen**; the ironclad Tekkousen gets three to five by Industry                   | All six, Steel included, for the **Tekkousen**       |
| Allied Ports royal mission          | Done at the target number only                                                                      | Also done at exactly 95 allied ports                 |
| Royal search, the distant informant | Can be in Changan, Sakai, or Nagasaki                                                               | Never in those three                                 |
| Titles                              | Ali has his own Ottoman titles                                                                      | One set of titles for everyone                       |
| Combat share                        | [Different values](#the-combat-share), and ship names can change it                                 | As in [Naval battle](naval-battle.md#combat-share)   |
| Catalina, 30,000 Fame               | Not needed                                                                                          | Needed ([below](#bugs-only-the-chinese-version-has)) |
| Ship lists                          | 號 after each name                                                                                  | The name alone                                       |
| Guns on a ship's card               | Guns / spaces, and the guns times a figure for their type (CN `DS:0x07DC`)                          | Guns / spaces                                        |
| Order List in battle                | All five orders of each ship                                                                        | Tactic, Method, Target                               |
| Equipping an item                   | Done at once                                                                                        | Asks “Will you put it on?”                           |
| No gold                             | Invest (Market and Shipyard), Treat, and Donate carry on                                            | “Commodore, we have no gold!”                        |
| Food or water runs out              | No warning                                                                                          | A mate says so on the day                            |
| Title menu                          | Load, New, **Settings**, Quit                                                                       | Load, New, Quit                                      |
| Names                               | Up to 7 characters for a ship, 6 for a first or last name, 8 for a port, by stroke count or letters | Up to 8 letters each                                 |

### Her tastes and her age

- **Her tastes** (CN `0x2C424`): she answers when `random(50)` is below her favor,
  otherwise “that's a secret” (403). The answer, 405–408, is her
  [preference](waitresses.md). Her favor then rises by 2, or by 4 if she prefers
  Stories or Everything. Nothing limits it to once a day, so once she has a little
  favor it can be raised to 100 by asking again and again.
- **Her age** (CN `0x2C499`): above 80 favor she tells it (404). The ages are in the
  English data too, unused
  ([Leftovers](leftovers.md#data-behind-replaced-content)).

### Peoples who attack

In Chinese, discovery types 1 and 7 are both 土人 (natives).

- **Type 1** is treated like a monster: “遭到土人襲擊” (attacked by natives, 430),
  and part of every ship's crew dies, by the same formula as for monsters (CN
  `0x39C1C–0x39C8D`). These are the Nuer, Dogon, Maasai, Pygmies, Hottentots, a
  people of Southeast Asia, the North American Indians, the Amazons, the
  Aborigines, the Igorot, and the Ladrones islanders.
- **Type 7** is found peacefully: the Bushmen, Namahage, and the Inuit.

In English, only type 5 (monsters) attacks (EN `0x3A639–0x3A68C`), and Namahage is
now a monster. English added the roll for crew who stay behind (EN
`0x3A741–0x3A77D`, message 1,136;
[At sea](at-sea.md)).

### Ottoman titles

Ali's rank is shown from a second list at the Palace, in the character card, and
when recruiting crew (CN `0x2FD3F`, `0x21C99`, `0x2A7B4`). The Fame needed is the same.

| Rank | Others | Ali                          | English  |
| ---: | ------ | ---------------------------- | -------- |
|    0 | 平民   | 平民 (commoner)              | No rank  |
|    1 | 士爵   | 士族 (gentry)                | Page     |
|    2 | 准爵士 | 監督官 (superintendent)      | Squire   |
|    3 | 爵士   | 郡長官 (district governor)   | Knight   |
|    4 | 准男爵 | 知事 (provincial governor)   | Baronet  |
|    5 | 男爵   | 藩王 (vassal prince)         | Baron    |
|    6 | 子爵   | 大藩王 (great vassal prince) | Viscount |
|    7 | 伯爵   | 君侯 (lord)                  | Earl     |
|    8 | 侯爵   | 首相 (vizier)                | Marquis  |
|    9 | 公爵   | 大首相 (grand vizier)        | Duke     |

### Menus

The commands are the same, but they are grouped differently:

| Tab        | Chinese                                                                                                    | English                                                                    |
| ---------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1          | 情報: fleet, ship, mates, protagonist, cargo, goods list, discoveries, chart, journal, port map (10 items) | **Info**: mates, protagonist, items, discoveries, journal, chart, port map |
| 2          | 經營: captain, duties, crew transfer, crew shares, scrapping, cargo transfer                               | **Crew**: captain, duties, crew transfer, crew shares, wages, rations      |
| 3          | 命令: view, gossip, battle, rearrange, rations, wages                                                      | **Fleet**: fleet, ship, rearrange, scrap, cargo, goods log, cargo transfer |
| 4 (at sea) | 航海術: Auto Sail, anchor, port call, go ashore, items, options                                            | Auto Sail, anchor, port call, go ashore, view, gossip, battle, options     |

- The Lodge's menu is Gossip, Port Info, Check In; in English, Check In is first.
- **Duel** (決鬥) and **Secret Call** (密會, “secret meeting”) are cut off the same
  menus in both.

## Bugs

### Bugs only the Chinese version has

| Bug                                             | Where                                      | What happens                                                                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalina's Fame gate                            | `SNR2.DAT` CN `0x24AE`, EN `0x2504`        | The voyage-day-5 route of section 7 starts with `F0`, which advances the story, before testing 30,000 Fame and piracy. It always advances.                                        |
| Steel for the wrong ship                        | CN `0x30CE4`, EN `0x31A81`                 | The test is for ship type 24 (Kansen), not 22 (Tekkousen).                                                                                                                        |
| Discoveries 90–97 missing from **Tell Stories** | CN `0x2BBAB`, EN `0x2C78E`                 | The list stops after 90 records, not 100.                                                                                                                                         |
| Allied Ports mission without an upper limit     | `SNR0.DAT` CN `0x220A`, EN `0x23E9–0x241B` | English also accepts 95 allied ports, for a target that is out of reach.                                                                                                          |
| Broken picture for the Siamese Buddha           | `COLONY.DAT` record 26                     | The record lacks two bytes, so its picture number reads 132 instead of 29, past the end of `KAO.LZW`, and its description loses a character ([below](#the-siamese-buddhas-card)). |
| João's finale                                   | `SNR1.DAT` CN `0x3C0B`, EN `0x3C80`        | Catalina's fleet 10 is left active. English makes it inactive and clears Catalina's byte `+0x29`.                                                                                 |
| Pietro names the wrong port                     | `SNR5.DAT` CN `0x0B0D`, EN `0x0BAC`        | He says the fortune teller is in the port of the first Pub (variable 17), not hers (variable 16).                                                                                 |
| The Sultan's count never changes                | `SNR6.MES` CN 297, EN 306                  | “We have alliances with 16 ports”: the variable number was printed as a number.                                                                                                   |

Smaller slips in the Chinese text: João calls Rocco by the butler's name (`SNR1`
CN 220), Catalina takes João for a Spaniard (`SNR2` CN 278), the fire at Santo
Domingo is dated April 1 in one place and April 10 in others (`SNR2` CN 709), and
Aksum is said to have fallen in the 19th century (`SNR5` CN 148).

#### The Siamese Buddha's card

The card has no picture of its own: it shows the picture drawn before it. The
routine for discovery pictures (CN `0xCF4C`) adds 128 to the number and unpacks
that `KAO.LZW` record into a buffer shared by many pictures (handle `DS:0x0C8A`),
without checking that the record exists. The file has 256. For record 260, the
unpacker (CN `0x3A7BB`) takes the entry from inside the first pictures' data,
which gives an offset far past the end of the file. The read returns nothing
(CN `0x3A349–0x3A353`), one byte is written, and the loop ends because the
unpacked size is negative (CN `0x3A91F–0x3A925`). The rest of the buffer is drawn
as it was, and the game goes on.

- When the Buddha is found, the buffer holds the portrait of the mate who
  announces it (CN `0x39C17`, `0xCEDD`). A portrait is 64 pixels wide and the
  card draws 48, so it comes out as colored stripes.
- When its card is opened from a list right after another discovery's, that
  discovery's picture shows again, with its first eight pixels changed.

### The combat share

Both versions read the Lookout share from the wrong record, with the same code (EN
`0x1484D`, CN `0x146AE`; [Naval battle](naval-battle.md#combat-share)). Up to 48%
Navigation the result is the same. Above that the read lands in the ship
records, which are 22 bytes long in Chinese and 24 in English, and past 96% in the
ship model figures.

Fixed values, in percent of the crew:

| Navigation | English | Chinese | Navigation | English | Chinese |
| ---------: | ------: | ------: | ---------: | ------: | ------: |
|         81 |      19 |     129 |         91 |     225 |       9 |
|         82 |      18 |     126 |         92 |     159 |     116 |
|         83 |       2 |     191 |         93 |       7 |      90 |
|         84 |     164 |     120 |         94 |     157 |     196 |
|         85 |     239 |      15 |         95 |     186 |     113 |
|         86 |     170 |      90 |         96 |     159 |       4 |
|         87 |     224 |     121 |         97 |     227 |     199 |
|         88 |     154 |      12 |         98 |       2 |     238 |
|         89 |      11 |     118 |         99 |     153 |     137 |
|         90 |      10 |     108 |        100 |     146 |     196 |

**Ship names count in Chinese.** The bytes read are at even positions in a name,
where each character's first byte is, 147–174 for ordinary characters. A typed
English name has at most 8 letters and never reaches a byte that is read; a typed
Chinese name fills up to 14 bytes. At 51% Navigation, for example, the second
character of ship record 3's name makes 131–158% of the crew fight instead of 49%.

### Same bug, other numbers

| Bug                                                    | English           | Chinese           |
| ------------------------------------------------------ | ----------------- | ----------------- |
| House of Fortune tells a Duke he needs more Fame       | 63,332 − his Fame | 54,400 − his Fame |
| The wind table read past its end, bytes 82, 84, 86, 88 | 72, 81, 88, 95    | 71, 76, 81, 88    |

### The same in both

These were compared instruction by instruction: treasuries past 32,767 Profit,
Loyalty jumping to 100, lesson prices, loaded big ships, spoils from negative
space, heavy armor, huge purchases, computer ships' aim, the skipped hunt
strategy, overfull ships, the Bank's two refusals, tied Dice, boarding kills,
royal aid, rumors for half the discoveries, one attribute rise for several
levels, the voyage's 256th day, Locate with the Old Map, the hiring bar, New Ship
with full slots, meeting fleets across the east–west seam, the wrong Relations,
fleets of one ship, off-screen placement, and supply port prices after a load (31,
147, 186).

Not compared one by one: Auto Sail getting stuck, the battle map's coast near the
seams, Used Ship trade-ins, and gold past 600,000,000. Nothing in those routines
stood out.

## Discoveries

Fourteen have another subject. Place, difficulty, and reward are unchanged.

|  ID | Chinese                                | English      |  ID | Chinese                            | English       |
| --: | -------------------------------------- | ------------ | --: | ---------------------------------- | ------------- |
|   6 | 努瓦人, the Nuer                       | Baobab       |  38 | 印第安人, North American Indians   | Totem Pole    |
|  10 | 都根人, the Dogon                      | Ant Hill     |  50 | 顛茄, a plant that causes visions  | Piranha       |
|  11 | 馬察意人, the Maasai                   | Clay Mosque  |  52 | 亞馬遜女族人, the Amazons          | Archaeopteryx |
|  14 | 矮黑人, Pygmies                        | Moonbow      |  75 | 阿波吉尼人, Aborigines             | Kangaroo      |
|  15 | 叢林人, Bushmen                        | Quagga       |  85 | 伊洛哥特人, Igorot headhunters     | Durian        |
|  17 | 霍屯督人, Hottentots                   | Big Zimbabwe |  90 | 愛斯基摩人, the Inuit              | Blue Whale    |
|  25 | 矮人, a small people of Southeast Asia | Inle Lake    |  93 | 拉德羅納人, the Ladrones islanders | Fruit Bat     |

- **Pictures:** English has 14 new ones (`KAO.LZW` 213–226). Nine old ones are left
  over ([Leftovers](leftovers.md#nine-pictures-in-kaolzw)).
- **32, Namahage** (剝鬼) counts as natives in Chinese and as a monster in English.
- **8** is Lake Victoria in Chinese and Victoria Falls in English.
- **98 and 99** are 大航海時代 and 大航海時代Ⅱ, the games themselves, and blank in
  English. Neither version ever places them.
- **Type names:** 財寶 (treasure), 土人 (natives), 珍獸, 植物, 遺跡, 怪物, 自然; in English
  Cultural Artifact, Monument, Exotic Animal, Plant, Ruins, Monster, Natural Wonder.
- English plays the discovery fanfare for nearly every peaceful discovery, Chinese only
  for treasures (type 0; CN `0x39BEE`, EN `0x3A6EE`).

## Story

The scripts have the same sections, the same routes, and the same Fame gates. The
differences are in what is said, apart from the script bugs above. Numbers are
message IDs in the matching `SNR*.MES`, English (EN) or Chinese (CN).

### Prester John and Aksum instead of Atlantis

| Point                            | Chinese                                                                                                           | English                                          |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| João's task                      | Find the country of Prester John, and **don't come home until you do**. An order of the Prime Minister (EN 46–48) | Find the secret of Atlantis                      |
| What it is                       | A powerful Christian kingdom (EN 665)                                                                             | A land of advanced culture and technology        |
| Massawa                          | What is left of **Aksum** (艾克斯), Christian for a thousand years and split by a civil war (EN 697–704)          | Refugees from Atlantis, which an earthquake sank |
| The mosque there                 | Built as **camouflage**, to keep Islam from turning hostile (EN 705–706)                                          | A place to ask a scholar                         |
| Why it is threatened             | Islam wants to destroy a Christian country; its neighbors have already fallen (EN 707)                            | The Turks want its secret knowledge              |
| The way out                      | Unite the small kingdoms into a new Aksum (EN 710)                                                                | Unite the descendants of Atlantis                |
| The Staff                        | 聖人寶杖, a holy man's scepter, the sign of the right to rule, lost in the civil war (EN 713)                     | Poseidon's Staff, the key to lost knowledge      |
| What João learns about the Staff | It **burned with the palace** in the 10th century (EN 861)                                                        | The Sultan already has it                        |
| The Royal Crown                  | An heirloom of the royal house (EN 891)                                                                           | Made in ancient Atlantis                         |
| The enemy's state                | 神聖王國, a “**Holy Kingdom**” of the secret society 普萊斯特亞                                                   | **Neo-Atlantis**                                 |
| Its plan                         | Draw Christians in with a false holy land and launch a **second Crusade** (EN 1088–1089, 1137)                    | Gather the worst pirates and attack the world    |
| The natives in the Amazon        | Slaves who have built a city (EN 1087)                                                                            | Forced to dig for ruins                          |

- **Religion is stronger throughout.** The Turks are usually called “Islam”, helping
  the “heathens” of Massawa breaks the Sultan's law (`SNR1` EN 644), and people act for
  God, Christians, or Islam where the English ones act for knowledge or trade.
- **In Pietro's story**, the Staff's buyer is the **King of Massawa**, heir of Aksum;
  in English it is João, for the people of Massawa (`SNR5` EN 204). The man who has
  the map comes from a family of **priests who guarded** the Staff; in English, his
  ancestor was a castaway the Atlanteans saved (EN 206).
- **In Ali's story**, the Sultan goes to war **to spread Islam**; in English, because
  Europe thinks itself superior (`SNR6` EN 302–303).

### João (`SNR1`)

- Enrico's tip about rock salt names “other Mediterranean ports”; in English, Seville
  (EN 163).
- Enrico used to be the **church's accountant**; in English, trade is his hobby (EN 162).
- He travels to bring God's word. Marco Polo and the wish to trade knowledge are
  English only (EN 122–124).
- Alberto's disguise fooled “even **my sister and nephew**”, which makes him João's
  uncle; in English he only asks whether João took him for a boy or a girl (EN 338).
- After Rocco's victim falls, Chinese says outright that he is dead and prays for him;
  in English the wicked get what they deserve (EN 348–351).
- The King calls Leon his **adopted son**; in English, his son-in-law (EN 376).
- Asked about Sapha, João says he has **not** found her yet; in English he has (EN 601–603).
- The scholar is in the **northwest** of Massawa, in English in the north (EN 659), and
  Enrico in Sakai lives in the **southeast corner**, in English to the south (EN 1041).
- The monk of Massawa is a **Portuguese who came 30 years ago**; English doesn't say (EN 698).
- Lucia threatens to **bite off her tongue**, and Rudolph has orders to kill her;
  in English she only warns him (EN 1054–1056).
- Lucia is a **singer** (歌女), and Carlotta's Pub is called the **Red Whale** (紅鯨亭)
  (EN 62–63). In English Lucia is a waitress, and the Pub has no name.
- Most of the Duchess's farewells are one line, “God keep you”; in English each differs.
- English only: the slap (EN 878), “My baby!” (EN 408–411), and “Cap'n, this is a game, ye
  can speak normally” (EN 1040).

### Catalina (`SNR2`)

- Andreas comes from the **slums of Genoa**; in English he only grew up poor (EN 218).
- People say the Duke **murdered** the Prince; in English he plotted to remove him (EN 265).
- She swears to **wipe out the whole Ferrero family**; in English, revenge (EN 295).
- Perot was overheard in **Genoa**, in English in Algiers (EN 571).
- Perot says that Lucia is **in heaven**, and Andreas concludes that he killed her; in
  English she is on the far side of the world (EN 593–594). His threat about the Atlantean
  armies is English only (EN 595).
- Ali won't meet in a Pub because **Muslims don't drink**; in English he doesn't like
  Pubs (EN 758).
- “Everyone who plays this game is an expert” replaces “one of those rare hidden
  events” (EN 353).
- English only: the hint to **sell the gold bars** left on the stolen ship (EN 154–157),
  and Bret Perot waiting at the Pub (EN 330).
- “Monster Rocco” is **大俠**, a great hero (EN 401), and Pirate Rudolph is **死神**, Death.

### Otto (`SNR3`)

- Henry VIII makes Otto a **士爵**, the lowest title; in English a page (EN 22).
- Gilbert's joke name for the ship, “Idiot”, is **二百五**, with the same meaning, but the
  shipwright proposes it; in English Gilbert ordered it (EN 83–84).
- A female officer **really stole a ship**, which would be Catalina; in English, it is a
  story made up to distract the guards (EN 161–162).
- Catalina avenges her brother and a **friend**; in English her fiancé (EN 256, 409). In the
  other stories Chinese has 戀人, her lover.
- The gold ship is a **cargo ship** from Veracruz; in English a frigate (EN 319–324).
- Reports on the Armada are **three days old** (EN 369); English doesn't say.
- Matthew's last word, “Winner”, is **西方不敗大俠**, a play on a famous invincible
  swordsman of Chinese novels (EN 549).
- English only: the talk with the Pub's owner about whiskey (EN 40–45), and Ezequiel's
  question about the first battle (EN 545–546).

### Ernst (`SNR4`)

- Mercator earns over **200,000** gold a month from his maps; in English 20,000 (EN 136).
- Hans calls Ernst **少爺**, young master; in English Professor. Hans's first name is
  never used in Chinese, only 斯塔特.
- Paula is **勞拉**, Laura.
- Hans finds that the Japanese and Paula have the **same skin color**; in English, only a
  likeness (EN 207).
- Chinese only: “our world map is nearly complete” late in the story (CN 223).
- English only: Hans's lesson on supplies, contracts, villages, and befriending villagers,
  and Ernst's wish to surpass his father (EN 61–75).

### Pietro (`SNR5`)

- Japan is at **36°N** 135°E, in English 35°N (EN 252). Ali's story has 35 in both.
- The hint for El Dorado gives only 50–70° west; English adds **around the equator** (EN 270).
- The prisoner is **法布利斯**, Fabrice, held for 10 years; in English Raul, 10 or 15 years
  (EN 283–288).
- Leon got the Princess as **the King's reward**; in English she fell in love (EN 324).
- The map was taken from a sailor **for his bar bill**; in English, from his pocket (EN 117).
- The Church asks whether he came to give or to **borrow**; in English, to return what he
  owes (EN 38).
- English only: the way to Lisbon with **Auto Sail** (EN 18–20), and the lesson on searching
  villages (EN 49–52).

### Ali (`SNR6`)

- The banker Howell is **夏洛克**, Shylock.
- His first ship is **友誼號**, “Friendship”; in English the Savahni, “Friends” (EN 150).
- Salim is **薩達姆**, Saddam, and Sapha **薩莎**, Sasha.
- The orphan's parents were **executed** for opposing the war; English breaks off (EN 830).
- Ali **complains** about the war tax; in English he says he levies it himself, for the
  cause (EN 327).
- Sakai is cheap for **textiles**, in English for silk goods (EN 713).
- Chinese adds that a **士族** is a noble in other countries (CN 282).
- English only: the first trade route, carpets from Istanbul to Athens and art back
  (EN 100–104), the hot tub (EN 445), and the Ottoman Lottery (EN 473).

### Guild jobs and royal missions (`SNR0`)

- The Market is closed because the owner is **ill**; in English he has the plague (EN 153).
- Speakers have no labels such as “Old Guild Worker”.
- English only: the ruler asks that discoveries be kept secret (EN 230).

## Names

A few names point to another person, thing, or place. All of them are in the
[appendix](#appendix-names).

| English                     | Chinese                   | Meaning                     |
| --------------------------- | ------------------------- | --------------------------- |
| João **Franco**             | 約翰‧法雷爾               | Ferrero                     |
| Otto **Baynes**, age **39** | 奧托‧斯賓諾拉, age **25** | Spinola                     |
| Ernst **von Bohr**          | 恩斯特‧洛佩斯             | Lopez                       |
| Ali Vezas                   | 阿蘭‧維斯特               | “Alan”                      |
| Khayr ad-Din                | 希爾頓‧雷斯               | Reis, his family name       |
| Raul Franco                 | 法布利斯                  | Fabrice                     |
| Paula                       | 勞拉                      | Laura                       |
| Marco Polo Bank             | 夏洛克銀行                | Shylock Bank                |
| Turkey                      | 奧斯曼帝國                | Ottoman Empire              |
| Governor-General (two)      | 佩特斯總督, 耐普爾總督    | They have names             |
| Father Felippe              | 菲利普主教                | A bishop                    |
| Commodore                   | 船長                      | Captain, for the player too |
| Bookkeeper, Chief Navigator | 會計, 水手長              | Accountant, boatswain       |
| Demicannon, Demiculverin    | 輕加農炮, 輕曲射炮        | “Light” cannon and culverin |
| Saker, Carronade            | 散彈炮, 臼炮              | Grapeshot gun, mortar       |
| Steel, Copper (hulls)       | 鐵皮, 銅皮                | Iron plate, copper plate    |
| Hero, Dragon (figureheads)  | 偉人, 海龍                | Great man, sea dragon       |

**Many minor sailors and waitresses have unrelated names**, for example sailors 16–18,
28–32, and 114, though their figures are the same.

**Ports named after another place**, at the same position: Hormuz is 根布龍 (Gombroon),
Azov 特納 (Tana), Shiraz 設拉福 (Siraf), Bankao 邦加 (Bangka), Cape Cod 聖約翰
(St. John's), Wanganui 惠靈頓 (Wellington), Naalehu 歐胡 (Oahu), and Ezo 北海道
(Hokkaido). Sakai is 界, a slip for 堺.

**Pub drinks:** five of the fourteen differ. Mango juice is 椰子酒 (coconut wine), palm
wine 奶酒 (milk wine), fenny 燒酒 (spirits), plum wine 黃酒 (yellow wine), and sake 濁酒
(cloudy rice wine). The prices are the same.

**Goods:** Cheese is 乳製品 (dairy products) and Flax 黃麻 (jute). The class “Special” is
煙酒 (tobacco and alcohol).

**Items:** the ratings and prices are the same, but some are other things: Aqua Tiara is
純銀頭飾 (a silver hair ornament), Platinum Comb 銀梳 (silver comb), Garnet Brooch 白銀胸花
(silver brooch), Ruby Scepter 紅寶石髮簪 (ruby hairpin), Mermaid Bangle 珍珠手鐲 (pearl
bracelet), China Dress 華服, Poseidon's Staff 聖人寶杖 (the holy man's staff), Rune Blade
神劍 (divine sword), and Saber 佩劍. The Jade Table was made to hold **the heart of a
sacrifice**; in English a mad king owned it. The Treasure Chest is “the last treasure”,
with the note “Hey! Please don't…”.

## Text only one version has

### General messages

Chinese has 1,022 messages, 0–1,021. English has 1,423: the same numbers, and 401 more
in `MESSAGE2.DAT`.

**English only**, besides everything in `MESSAGE2.DAT`:

- 29 messages below 1,022 that are empty in Chinese (“------沒有------”): 83, 99, 148,
  335, 339, 368–380, 382–383, 447, 498, 567, 582–584, 777, 881, and 930. English uses
  them for new lines; in Chinese some of these texts are in the program instead.
- The journal's entries for Guild jobs and royal missions. Neither version ever adds
  one, but only the English program has the code to print them
  ([Leftovers](leftovers.md#messages-11061125-journal-entries-for-missions)): its
  entry types go up to 18, the Chinese ones to 12 (EN `0x2377B`, CN `0x23610`).
- The lookout says whose port is in sight and whether it is a capital or a supply port
  (EN `0x2550B–0x2558F`). Chinese gives only its name (CN `0x25040`).
- “Did you know that all the pirates are out to get you?” (EN `0x2BC37`).

**Chinese only:** the townspeople's older greetings and tips, and the pieces of split
sentences ([Leftovers](leftovers.md#lines-the-chinese-version-still-shows)); messages
941–957 about preparing a player disk for one or two floppy drives, which the program
never shows; and the request to look up the password.

### Townspeople

The port lines (642–741) mostly match. These say something else:

| Port       | Message | Chinese                                                  | English                                         |
| ---------- | ------: | -------------------------------------------------------- | ----------------------------------------------- |
| Syracuse   |     653 | “This isn't Majorca. Mind your manners!”                 | Better than those grain traders in Majorca      |
| Candia     |     657 | “Too bad! There is nothing in this port.”                | Its Greek name is Iraklion                      |
| Jaffa      |     661 | Jerusalem is near, but “has nothing to do with the game” | Jerusalem is near, but a sailor can't get there |
| Bristol    |     672 | Not much of a port, though its shipbuilding is passable  | Its shipbuilding is superb                      |
| Bergen     |     683 | The coast winds in and out                               | Explains the word “fjord”                       |
| Mogadishu  |     710 | The coast south of here is famous                        | It is always hot here                           |
| Mozambique |     712 | Walking about in the wilds is a waste of time            | The area is rich in minerals                    |
| Aden       |     714 | A great fleet from China came here long ago              | “I'm so thirsty!”                               |
| Massawa    |     716 | People here once didn't follow Islam                     | Aksum, the capital of a great kingdom, was near |
| Muscat     |     722 | “What a funny place name”                                | There are more ports in the Persian Gulf        |
| Calicut    |     734 | Its **cloves** come from Banda                           | Its **nutmeg** comes from Banda                 |
| Bankao     |     735 | “How are things?”                                        | Asks about St. Elmo's Fire                      |
| Nagasaki   |     741 | The Pub's 阿夏 (Onatsu) is the daughter of 阿春          | Marco Polo wrote about “Zipangu”                |

### Tone

Chinese is often harsher, and English softer:

- A captured enemy of the state should be **hanged** (450), in English locked in a
  dungeon.
- A waitress may ask “**Are you free tonight?**” (311); in English “I knew you were
  coming here”. The line is unused in both.
- Seamen attacked at sea **curse** in fear (525); in English they fall ill.
- Retired at the age limit, the protagonist lives out quiet years ashore after **30
  years** at sea (1,016); English only mentions the many years.

## Pictures and sound

- **Music and sound are the same** (`D2.MML`, `FMDRV.COM`), and so are the world map, port
  maps, characters, duels, story pictures, and most portraits.
- **The mermaids** in the frame around the ending (`ENDGRP.DAT` 56) are bare-breasted in
  Chinese and wear tops in English.
- **Shop signs:** up to six tiles in each of the seven port tilesets (`PORTCHIP.LZW`)
  were redrawn in English: a pair of dividers became scales, scales became a pot, a bee
  became another sign, and the goblet, anchor, and moon got other colors.
- **Titles:** the opening shows 大航海時代Ⅱ (536 × 128 and others) instead of the English
  logo, and the six people are introduced with text drawn by the program (CN `OPEN.EXE`
  `0xA719–0xAAFB`), not with pictures.
- **Opening:** the music starts with the KOEI screen, not with the title lettering (CN
  `OPEN.EXE`, `INT 66h` with `AX` = `0x101`); the six people come in another order, Otto
  first and João last; and no title screen follows the last caption: the program ends.
  The golden 大航海時代Ⅱ and the two lines “from its RÉKOEITION SERIES” are not in the
  archive but after it, as raw pictures (`OPGRAPH.LZW` `0x6F7FD`, `0x72D91`, `0x730C9`;
  read at CN `0x56C5`, `0x573E`, and `0x5C2E`).
- **Ending:** “Fin” instead of “The End” (53). Both end with “© 1994 KOEI Corporation”:
  English has it as record 58, while the Chinese `END.EXE` reads it from after the
  archive (`ENDGRP.DAT` `0x61232`, CN `0x2CB5`) and shows it in place of its own record
  58, “© 1993 KOEI CO., LTD. … MADE IN JAPAN”.
- **Screens:** the sea and port frames (`GRAPH.DAT` 2 and 3) have Chinese labels, the
  battle panel (26) older English ones: Hull, Crew, Rudder, Sails, Cannon Ball, where
  English has Crew, Durability, Tacking, Power, Shot. The Yes and No buttons say 是 and 否.
- **Side tabs:** Chinese has its own at the end of `TRANSIT.DAT` (from `0x4B00`), and at
  the front an unused English set, “Information, Management, Instruction”, where the
  English file has “Info, Crew, Fleet”.

## Files and formats

- **Text:** two bytes per character. The first byte is `0x81` or more; the second is one
  of 188 values (`30`–`39`, `41`–`5A`, `61`–`7A`, `80`–`FD`). Common characters start at
  first byte `0x92`, second-byte index 94, in the order of CNS 11643 plane 1.
- **Fonts:** `1.PAT` (6,086 symbols and common characters) and `2.PAT` (7,650 rare
  ones), 16 × 14 pixels, 28 bytes each, 18 to a sector of 512 bytes with 8 bytes left
  over (CN `0x9900–0x99D9`). Letters and digits are not in them: they come from the
  PC's own 8 × 8 font, each row drawn twice (CN `0x99EF`, `0x5D8C`). Neither is made
  bold, as the English version's font is.
- **Lines** are 24 pixels apart in the dialogs, 18 in English. A line breaks after any
  character once the cursor has passed the right margin (CN `0x9BBD`).
- **Pictures:** `GRAPH.DAT` 0, 2, 3, and 62 and `GRAPH2.DAT` 0 have a 4-byte header and no
  color table. A fill is one byte `0nnn vvvv` and one more byte: `nnn` + 1 units of the
  12-bit value. They go through the second decoder entry, EN `0x659C`
  ([Pictures](pictures.md#file-layout)), from CN `0xAC91`.
- **Startup:** the Chinese program refuses to start without its two fonts (CN
  `0x1B3AD–0x1B3F3`).

Records with another size; the fields after the name keep their order:

| Record                    |  English |  Chinese | Difference                         |
| ------------------------- | -------: | -------: | ---------------------------------- |
| Sailor                    |       42 |       50 | Two names of 13 bytes instead of 9 |
| Collector or cartographer |       24 |       22 | Name                               |
| Waitress                  |       16 |       19 | Name of 13 bytes instead of 10     |
| Ship, and ship model name |       24 |       22 | Name of 15 bytes instead of 17     |
| Port                      |       20 |       22 | Name of 17 bytes instead of 15     |
| Item                      |       22 |       20 | Name of 15 bytes instead of 17     |
| `COLONY.DAT` (discovery)  |      293 |      177 | Name of 15 bytes, shorter text     |
| `ITEM.MES`                |      172 |      145 | Shorter text                       |
| `NAME.TBL`                |        9 |       13 | Name                               |
| Save slot                 | `0x7CC8` | `0x8074` | Saves can't be exchanged           |

Slot offsets of the groups that moved: collectors `0x1D82`, waitresses `0x1F3A`,
voyage day, mates, and inventory `0x2174`, fleets `0x21D2`, supplies `0x4630`, reserve ships
`0x4AE0`, ships `0x4BEE`, models `0x5184`, ports `0x52B0`, port figures `0x5DDC`,
markets `0x6C50`, discoveries `0x72E8`, items `0x75A4`. Sailors stay at `0x612`.

## How they were compared

- **Program:** both `MAIN.EXE` files were disassembled and their functions paired. 1,263
  of 1,306 English functions have a Chinese partner; 647 are identical apart from
  addresses. The checks, constants, random rolls, and messages in the others were
  compared, and every difference that affects play is listed above.
- **Data:** every record of the new-game data was compared field by field.
- **Scripts:** the same disassembler reads both. 4,279 lines of dialogue were paired and
  read side by side.

## Open questions

- `END.EXE` and `OPEN.EXE` were run in an emulator and compared for text, art, and
  structure, but their code was not read in full.
- The Japanese version has not been compared, so it is not known which story details the
  Chinese translation itself changed.

## Appendix: names

### Sailors

|  ID | English          | Chinese             |  ID | English          | Chinese           |  ID | English          | Chinese               |
| --: | ---------------- | ------------------- | --: | ---------------- | ----------------- | --: | ---------------- | --------------------- |
|   0 | Joao Franco      | 約翰‧法雷爾         |  40 | Walter Laurence  | 沃爾塔‧勞倫斯     |  80 | Afmet Glanie     | 阿弗梅特‧古拉尼       |
|   1 | Catalina Erantzo | 卡特琳娜‧艾蘭茨     |  41 | Charles Grafton  | 查理‧格拉夫登     |  81 | Al Fasi          | 阿蘭‧法西             |
|   2 | Otto Baynes      | 奧托‧斯賓諾拉       |  42 | Guido Benzo      | 格廷‧本森         |  82 | Zaganos Bei      | 薩加諾斯‧白           |
|   3 | Ernst Von Bohr   | 恩斯特‧洛佩斯       |  43 | Jossepi Arleo    | 約瑟夫‧羅德維     |  83 | Fernan Pinto     | 法魯南‧品特           |
|   4 | Pietro Conti     | 皮耶德‧康迪         |  44 | Santino Amadio   | 卡米勒‧薩伯羅拉   |  84 | Roberto Almanzan | 約翰‧卡斯特羅         |
|   5 | Ali Vezas        | 阿蘭‧維斯特         |  45 | Giovanni Aldente | 約翰尼‧維薩里     |  85 | Miguel Solis     | 米開羅‧萊爾           |
|   6 | Simon Sekeira    | 西蒙‧斯卡隆         |  46 | Andrea Glimani   | 安德魯‧紀堯姆     |  86 | Diego Fagundes   | 迪戈‧法格迪斯         |
|   7 | Louis Costa      | 路易‧科斯塔         |  47 | Gabriel Canolli  | 卡比爾‧卡魯其     |  87 | Dante Peleira    | 格爾蒂‧佩雷拉         |
|   8 | Lorenzo Peron    | 勞倫索‧皮特         |  48 | Luigi Mangia     | 奧克斯‧巴里巴格   |  88 | Manuel Melgoza   | 馬諾爾‧佩斯特羅       |
|   9 | Ropao Feleira    | 洛波‧菲雷拉         |  49 | Vittorio Doria   | 安德魯‧多利亞     |  89 | Cisco Alvarez    | 弗朗西斯科‧阿爾瓦萊斯 |
|  10 | Raphael Selran   | 萊佛爾‧塞爾朗       |  50 | Columbo Vacca    | 胡安‧巴斯克塞     |  90 | Louis Fareiro    | 路易‧法雷             |
|  11 | Diego Souson     | 迪艾哥‧索薩         |  51 | Hugo Oljack      | 雨果‧奧爾扎克     |  91 | Luka Ullman      | 凡‧克薩               |
|  12 | Alfonse Andlade  | 阿方索‧安德拉德     |  52 | Marion Glotis    | 克里斯蒂‧格羅提茲 |  92 | Sabino Balboa    | 馬陸汀‧帕爾博         |
|  13 | Garcia Alvarao   | 卡洛西亞‧阿爾瓦雷斯 |  53 | Jules Huigen     | 烏澤‧休根         |  93 | Benito Gomez     | 貝爾南特‧戈麥斯       |
|  14 | Duarte Silveira  | 岡薩羅‧西爾維拉     |  54 | Maurice Laiden   | 莫里斯‧里迪爾     |  94 | Bernardo Sanchez | 迪艾哥‧百蘭斯         |
|  15 | Esteban Ortega   | 艾斯圖帕‧阿爾特加   |  55 | Leonie Van Fuyk  | 皮耶德‧威爾斯     |  95 | Omar Kashani     | 潘佛‧奧力德           |
|  16 | Carlos Aragon    | 斯蒂凡‧佩龍         |  56 | Vilem Hein       | 威廉姆‧海因       |  96 | Alonzo Oreida    | 阿倫索‧門特薩         |
|  17 | Ricardo Zapata   | 佩拉羅松‧阿基雷     |  57 | Julian Felmer    | 朱里安‧費盧米     |  97 | Gus Johnson      | 安冬尼‧金索           |
|  18 | Juan Santana     | 巴爾伯‧奧利德       |  58 | Gordon Hendrick  | 康耐爾斯‧亨德里克 |  98 | Lawrence Edwards | 勞倫斯‧艾德瓦斯       |
|  19 | Tonio Burciaga   | 雅各布‧波通溫       |  59 | Jacques Broom    | 杰克遜‧勃盧姆     |  99 | Antoine Fitch    | 勞爾‧費奇             |
|  20 | Hugo Montoya     | 烏果‧蒙塔古         |  60 | Antonio Khan     | 安東尼奧‧卡恩     | 100 | Anthony Morgan   | 安冬尼‧夏利           |
|  21 | Xavier Navarro   | 皮耶德‧耐普爾       |  61 | Pierre Lugulan   | 皮埃爾‧盧格蘭     | 101 | Aloiji Jovanni   | 阿洛基‧約翰尼         |
|  22 | Bernal Loyola    | 布律內爾‧羅耀拉     |  62 | Louis Scott      | 路易斯‧斯科特     | 102 | Fritz Ramsey     | 張‧郎姆               |
|  23 | Hernan Chavez    | 埃魯南‧貝利歐       |  63 | John Davis       | 約翰‧戴維斯       | 103 | Nicolo Montagna  | 尼克‧斯蒂芬           |
|  24 | Yazid Shabbaz    | 烏宗‧卡夫           |  64 | Khayr ad-Din     | 希爾頓‧雷斯       | 104 | Amerigo Bassio   | 阿爾桑德‧班卓         |
|  25 | Malik Yasale     | 伊薩克爾‧雅薩爾     |  65 | Idin Leis        | 艾登‧雷斯         | 105 | Carmine Ragussa  | 阿爾白‧斯基拉奇       |
|  26 | Palah Abdul      | 卡拉‧羅姆           |  66 | Mohommed Syarook | 穆罕默德‧夏洛克   | 106 | Klaus Shouten    | 克耐斯‧肖特           |
|  27 | Marwan Hazan     | 杜雷‧希恩           |  67 | Ulgu Ali         | 沃爾格‧阿里       | 107 | Ambroise Einger  | 安普洛斯‧艾因卡       |
|  28 | Rashid Jabbar    | 塞南‧帕夏           |  68 | Jack Raccam      | 杰克‧拉康姆       | 108 | Georg Scholl     | 蓋勒克‧修帕           |
|  29 | Walid Kemal      | 蓋茨‧凱莫爾         |  69 | Rocco Alemkel    | 洛克‧阿爾姆克     | 109 | Patrick Toman    | 漢斯‧休塔特           |
|  30 | Afmed Muhiddin   | 阿弗梅特‧穆西丁     |  70 | Enrico Malione   | 恩里克‧馬洛尼     | 110 | Jacob Walweik    | 雅各布‧威爾維克       |
|  31 | Sallah Iskal     | 薩利姆‧哥賓德       |  71 | Domingo Manana   | 多明戈‧馬耐斯     | 111 | Ivan Soledad     | 張‧阿爾馮斯           |
|  32 | Siddarth Kebin   | 丹尼爾‧米羅莎       |  72 | Emilio Sanude    | 弗蘭克‧桑多       | 112 | Antonio Pintado  | 安冬尼奧‧品塔特       |
|  33 | Joseph Eastman   | 約瑟夫‧伊斯特曼     |  73 | Andreas Paella   | 安德魯‧紀德       | 113 | Cizzaro Fedeliti | 卡扎萊‧費德理         |
|  34 | Thomas Grisham   | 托馬斯‧格拉姆       |  74 | Edmund Gilbert   | 艾德蒙‧吉爾巴特   | 114 | Hamid Lal        | 弗蘭克‧羅羅諾阿       |
|  35 | Colin Lowe       | 阿爾弗來德‧羅       |  75 | Matthew Loy      | 馬休‧路易         | 115 | Henry Mancine    | 亨利‧蒙斯法爾         |
|  36 | Edmund Harvey    | 埃德蒙‧哈維         |  76 | Camillo Stefano  | 凱麥隆‧斯蒂芬     | 116 | George Eggel     | 加里‧費夏             |
|  37 | Robert Wilde     | 羅伯特‧怀爾德       |  77 | Hans Starten     | 路德‧斯塔特       | 117 | Jack Diffson     | 艾德瓦‧但比           |
|  38 | Victor Russell   | 文克特‧拉塞爾       |  78 | Salim Jahan      | 加漢‧薩達姆       | 118 | Robert Donahue   | 洛帕特‧羅             |
|  39 | William Clive    | 威廉‧克來伯         |  79 | Pilly Reis       | 彼利‧雷斯         | 119 | Richard Huxley   | 理查德‧哈克斯         |

### Ports

|  ID | English    | Chinese    |  ID | English        | Chinese    |  ID | English       | Chinese      |
| --: | ---------- | ---------- | --: | -------------- | ---------- | --: | ------------- | ------------ |
|   0 | Lisbon     | 里斯本     |  44 | Havana         | 哈瓦那     |  88 | Banda         | 班達         |
|   1 | Seville    | 塞維爾     |  45 | Margarita      | 馬加里塔   |  89 | Dili          | 德利         |
|   2 | Istanbul   | 伊斯坦堡   |  46 | Panama         | 巴拿馬城   |  90 | Pasei         | 帕塞         |
|   3 | Barcelona  | 巴塞隆納   |  47 | Porto Velho    | 波魯特內羅 |  91 | Sunda         | 巽他         |
|   4 | Algiers    | 阿爾及耳   |  48 | Santo Domingo  | 聖多明尼各 |  92 | Calicut       | 科澤科德     |
|   5 | Tunis      | 突尼斯     |  49 | Veracruz       | 委拉克路斯 |  93 | Bankao        | 邦加         |
|   6 | Valencia   | 瓦倫西亞   |  50 | Jamaica        | 牙買加     |  94 | Zeiton        | 泉州         |
|   7 | Marseille  | 馬賽       |  51 | Guatemala      | 瓜地馬拉   |  95 | Macao         | 澳門         |
|   8 | Genoa      | 熱那亞     |  52 | Pernambuco     | 伯南布哥   |  96 | Hanoi         | 河內         |
|   9 | Pisa       | 比薩       |  53 | Rio de Janeiro | 里約熱內盧 |  97 | Changan       | 長安         |
|  10 | Naples     | 那不勒斯   |  54 | Maracaibo      | 馬拉開波   |  98 | Sakai         | 界           |
|  11 | Syracuse   | 錫腊庫扎   |  55 | Santiago       | 聖地亞哥   |  99 | Nagasaki      | 長崎         |
|  12 | Palma      | 帕爾巴     |  56 | Cayenne        | 開雲       | 100 | Hekla         | 赫努克       |
|  13 | Venice     | 威尼斯     |  57 | Madeira        | 馬德拉韋   | 101 | Narvik        | 納爾維       |
|  14 | Ragusa     | 拉古扎     |  58 | Santa Cruz     | 聖克魯斯   | 102 | Cape Town     | 開普敦       |
|  15 | Candia     | 干地亞     |  59 | San Jorge      | 聖約魯吉   | 103 | Belgrade      | 貝爾格勒     |
|  16 | Athens     | 雅典       |  60 | Bissau         | 畢紹       | 104 | Tamatave      | 塔馬達夫     |
|  17 | Salonika   | 薩羅尼加   |  61 | Luanda         | 羅安達     | 105 | Dikson        | 狄克孫       |
|  18 | Alexandria | 亞力山卓   |  62 | Argin          | 阿爾金島   | 106 | Lushun        | 旅順         |
|  19 | Jaffa      | 雅法       |  63 | Bathurst       | 巴得斯特   | 107 | Leveque       | 來巴求       |
|  20 | Beirut     | 貝魯特     |  64 | Timbuktu       | 廷巴克圖   | 108 | Mindanao      | 棉蘭老       |
|  21 | Nicosia    | 尼古西亞   |  65 | Abidjan        | 阿必尚     | 109 | Tiksi         | 提克西       |
|  22 | Tripoli    | 的黎波里   |  66 | Sofala         | 索法拉     | 110 | Ezo           | 北海道       |
|  23 | Kaffa      | 卡法       |  67 | Malindi        | 馬林迪     | 111 | Geelong       | 季窿         |
|  24 | Azov       | 特納       |  68 | Mogadishu      | 摩加迪休   | 112 | Guam          | 關島         |
|  25 | Trebizond  | 特拉比松   |  69 | Mombasa        | 蒙巴薩     | 113 | Moresby       | 莫爾茲比     |
|  26 | Ceuta      | 休達       |  70 | Mozambique     | 莫三比克   | 114 | Korf          | 科爾夫       |
|  27 | Bordeaux   | 波爾多     |  71 | Quelimane      | 刻里馬納   | 115 | Wanganui      | 惠靈頓       |
|  28 | Nantes     | 南特       |  72 | Aden           | 亞丁       | 116 | Suva          | 蘇瓦         |
|  29 | London     | 倫敦       |  73 | Hormuz         | 根布龍     | 117 | Nome          | 諾母         |
|  30 | Bristol    | 布里斯托爾 |  74 | Massawa        | 馬沙華     | 118 | Naalehu       | 歐胡         |
|  31 | Dublin     | 都柏林     |  75 | Cairo          | 開羅       | 119 | Tahiti        | 塔希提       |
|  32 | Antwerp    | 安特衛普   |  76 | Basra          | 巴斯拉     | 120 | Juneau        | 朱諾         |
|  33 | Amsterdam  | 阿母斯特丹 |  77 | Mecca          | 麥加       | 121 | Coppermine    | 巴伊阿       |
|  34 | Copenhagen | 哥本哈根   |  78 | Quatar         | 卡塔爾     | 122 | Santa Barbara | 聖大巴爾巴拉 |
|  35 | Hamburg    | 漢堡       |  79 | Shiraz         | 設拉福     | 123 | Churchill     | 邱吉爾       |
|  36 | Oslo       | 奧斯陸     |  80 | Muscat         | 馬斯開特   | 124 | Callao        | 卡亞俄       |
|  37 | Stockholm  | 斯德哥爾摩 |  81 | Diu            | 迪普       | 125 | Valparaiso    | 法耳巴拉索   |
|  38 | Lubeck     | 盧卑克     |  82 | Cochin         | 柯欽       | 126 | Mollendo      | 摩倫多       |
|  39 | Danzig     | 格但斯克   |  83 | Ceylon         | 錫蘭       | 127 | Cape Cod      | 聖約翰       |
|  40 | Riga       | 里加       |  84 | Amboa          | 安波那     | 128 | Montevideo    | 蒙特維的亞   |
|  41 | Bergen     | 卑爾根     |  85 | Goa            | 果阿       | 129 | Forel         | 法維爾       |
|  42 | Caracas    | 加拉卡斯   |  86 | Malacca        | 麻六甲     |     |               |              |
|  43 | Cartegena  | 喀他基那   |  87 | Ternate        | 德那第     |     |               |              |

### Items

|  ID | English        | Chinese       |  ID | English        | Chinese       |  ID | English          | Chinese      |
| --: | -------------- | ------------- | --: | -------------- | ------------- | --: | ---------------- | ------------ |
|   0 | Dagger         | 匕首          |  34 | Marque (H)     | 私掠許可書(H) |  68 | Garnet Brooch    | 白銀胸花     |
|   1 | Short Sword    | 短劍          |  35 | Tax Permit (P) | 免稅証(P)     |  69 | Ruby Ring        | 紅寶石戒指   |
|   2 | Long Sword     | 長劍          |  36 | Tax Permit (S) | 免稅証(S)     |  70 | 106              | １０６       |
|   3 | Rapier         | 刺劍          |  37 | Tax Permit (O) | 免稅証(O)     |  71 | bendadecan       | 班達第       |
|   4 | Epee           | 重劍          |  38 | Tax Permit (E) | 免稅証(E)     |  72 | chakuses         | 查克斯       |
|   5 | Estock         | 長刺劍        |  39 | Tax Permit (I) | 免稅証(I)     |  73 | Magic Muramasa   | 村正妖刀     |
|   6 | Short Saber    | 短佩劍        |  40 | Tax Permit (H) | 免稅証(H)     |  74 | Rune Blade       | 神劍         |
|   7 | Scimitar       | 土耳其彎刀    |  41 | Rat Poison     | 老鼠藥        |  75 | Crusader Armor   | 聖騎士甲     |
|   8 | Japanese Sword | 日本刀        |  42 | Balm           | 聖香油        |  76 | Crusader Sword   | 聖騎士劍     |
|   9 | Cutlass        | 短彎刀        |  43 | Lime Juice     | 強血澲        |  77 | Siva's Sword     | 魔刀         |
|  10 | Broad Sword    | 闊劍          |  44 | Royal Crown    | 王冠          |  78 | Errol's Plate    | 艾羅爾寶甲   |
|  11 | Blue Crescent  | 青龍偃月刀    |  45 | Balm           | 聖香油        |  79 | Reserve          | 預備         |
|  12 | Flamberge      | 蛇形劍        |  46 | Expiation      | 贖罪狀        |  80 | Map of Mask      | 假面地圖     |
|  13 | Basterd Sword  | 長柄劍        |  47 | Pardon         | 免罪符        |  81 | Map of Table     | 祭壇地圖     |
|  14 | Claymore       | 雙刃寬刀      |  48 | null           | 空白          |  82 | Map of Statue    | 雕像地圖     |
|  15 | Saber          | 佩劍          |  49 | null           | 空白          |  83 | Map of Plate     | 石板地圖     |
|  16 | Leather Armor  | 硬鎧          |  50 | Silk Shawl     | 真絲披肩      |  84 | Map of Crystal   | 水晶玉地圖   |
|  17 | Chain Mail     | 鎖子甲        |  51 | China Dress    | 華服          |  85 | Map of Pot       | 火燄之壺地圖 |
|  18 | Half Plate     | 短甲          |  52 | Aqua Tiara     | 純銀頭飾      |  86 | Map of Sword     | 魔劍地圖     |
|  19 | Plate Mail     | 連環甲        |  53 | Platinum Comb  | 銀梳          |  87 | Medallion Map    | 藏金圖       |
|  20 | Quadrant       | 四分儀        |  54 | Ermine Coat    | 貂皮大氅      |  88 | Map of Staff     | 聖人寶杖地圖 |
|  21 | Sextant        | 六分儀        |  55 | Circlet        | 珠冠          |  89 | Old Map          | 古地圖       |
|  22 | Theodolite     | 經緯儀        |  56 | Peacock Fan    | 鳳羽團扇      |  90 | Gold Mask        | 純金假面     |
|  23 | Pocket Watch   | 懷錶          |  57 | Silk Scarf     | 絲帶          |  91 | Jade Table       | 翡翠祭壇     |
|  24 | Telescope      | 望遠鏡        |  58 | Velvet Coat    | 天鵝絨大氅    |  92 | Statue of Eyes   | 古神雕像     |
|  25 | Cat            | 貓            |  59 | Diamond Crown  | 鑽石王冠      |  93 | Obsidian Plate   | 黑曜石石板   |
|  26 | Golden Dragon  | 白虎半月刀    |  60 | Mermaid Bangle | 珍珠手鐲      |  94 | Dark Crystal     | 暗黑神水晶玉 |
|  27 | Telescope      | 望遠鏡        |  61 | Ruby Scepter   | 紅寶石髮簪    |  95 | Pot of Fire      | 火燄之壺     |
|  28 | null           | 空白          |  62 | Candleholder   | 銀燭臺        |  96 | Sword of Fate    | 破壞神寶劍   |
|  29 | Marque (P)     | 私掠許可書(P) |  63 | Jade Jewelbox  | 翡翠百寶箱    |  97 | Gold Medallion   | 黃金藏寶圖   |
|  30 | Marque (S)     | 私掠許可書(S) |  64 | Crown of Glory | 寶冠          |  98 | Poseidon's Staff | 聖人寶杖     |
|  31 | Marque (O)     | 私掠許可書(O) |  65 | Gold Bracelet  | 金手鐲        |  99 | Treasure Chest   | 最後的財寶   |
|  32 | Marque (E)     | 私掠許可書(E) |  66 | Sapphire Ring  | 藍寶石戒指    |     |                  |              |
|  33 | Marque (I)     | 私掠許可書(I) |  67 | Malachite Box  | 孔雀石小箱    |     |                  |              |

### Discoveries

|  ID | English            | Chinese      |  ID | English            | Chinese        |  ID | English                  | Chinese        |
| --: | ------------------ | ------------ | --: | ------------------ | -------------- | --: | ------------------------ | -------------- |
|   0 | Stonehenge         | 斯通亨奇列石 |  34 | Great Wall         | 萬里長城       |  68 | Monument of the Sun      | 太陽石         |
|   1 | Rosetta Stone      | 羅塞塔石     |  35 | Hedgehog           | 刺蝟           |  69 | Mexican Beaded Lizard    | 毒蜥           |
|   2 | Khufu Pyramid      | 金字塔       |  36 | Panda              | 熊貓           |  70 | Bison                    | 北美野牛       |
|   3 | Crocodile          | 大鱷魚       |  37 | Passenger Pigeon   | 候鴿           |  71 | Prairie Dog              | 土撥鼠         |
|   4 | Nubia Pyramid      | 努比亞金字塔 |  38 | Totem Pole         | 印第安人       |  72 | Borobudur                | 波拉布德佛殿   |
|   5 | Tessisat Falls     | 德西塞大瀑布 |  39 | Jade Mask          | 翡翠面具       |  73 | Python                   | 網紋蟒蛇       |
|   6 | Baobab             | 努瓦人       |  40 | Guatavita Lake     | 瓜達維達湖     |  74 | Komodo Dragon            | 科摩多島巨蜥   |
|   7 | Pteranodon         | 禽龍         |  41 | Cactus             | 仙人掌         |  75 | Kangaroo                 | 阿波吉尼人     |
|   8 | Victoria Falls     | 維多利亞湖   |  42 | Iguana             | 鬣蜥           |  76 | Frilled Lizard           | 摺鰓蜥         |
|   9 | Diogo's Monument   | 迪歐哥石碑   |  43 | Venus' Flytrap     | 捕蠅草         |  77 | Ayers Rock               | 變色岩         |
|  10 | Ant Hill           | 都根人       |  44 | Niagara Falls      | 尼亞加拉大瀑布 |  78 | Tasmanian Devil          | 塔斯馬尼魔鬼   |
|  11 | Clay Mosque        | 馬察意人     |  45 | Amazon Water Lily  | 王蓮           |  79 | Koala                    | 考拉           |
|  12 | Armadillo          | 犰狳         |  46 | Anaconda           | 森蚺           |  80 | Kiwi                     | 無翼鳥         |
|  13 | Moquele Mubembe    | 蛇頸龍       |  47 | Pororoca           | 亞馬遜河大潮   |  81 | Greater Bird of Paradise | 極樂鳥         |
|  14 | Moonbow            | 矮黑人       |  48 | Matamata           | 髭龜           |  82 | Stone Buddha             | 火山岩大佛     |
|  15 | Quagga             | 叢林人       |  49 | Balsa              | 葦草筏         |  83 | Pitcher Plant            | 豬籠草         |
|  16 | Diaz's Monument    | 迪亞士石碑   |  50 | Piranha            | 顛茄           |  84 | Tree Snake               | 樹蛇           |
|  17 | Big Zimbabwe       | 霍屯督人     |  51 | Tarantula          | 狼蛛           |  85 | Durian                   | 伊洛哥特人     |
|  18 | Mandrill           | 人面獸       |  52 | Archaeopteryx      | 亞馬遜女族人   |  86 | Moa                      | 恐鳥           |
|  19 | Dodo               | 渡渡鳥       |  53 | Gold Frog          | 金蛙           |  87 | Great Auk                | 格陵蘭海鳥     |
|  20 | Chameleon          | 變色龍       |  54 | Toucan             | 巨嘴鳥         |  88 | Aurora                   | 極光           |
|  21 | Papyrus            | 紙莎草紙     |  55 | Clay Monster       | 怪獸泥像       |  89 | Stellar's Sea Cow        | 海牛           |
|  22 | Burning Water      | 燃水         |  56 | Giant Ground Sloth | 大樹懶         |  90 | Blue Whale               | 愛斯基摩人     |
|  23 | Mohenjo-Daro       | 摩亨約達羅   |  57 | Anteater           | 食蟻獸         |  91 | Mammoth                  | 猛瑪象         |
|  24 | King Cobra         | 眼鏡王蛇     |  58 | Leon Penguin       | 萊昂企鵝       |  92 | Saber-toothed Tiger      | 劍齒虎         |
|  25 | Inle Lake          | 矮人         |  59 | Vampire Bat        | 吸血蝙蝠       |  93 | Fruit Bat                | 拉德羅納人     |
|  26 | Ayutthaya's Buddha | 釋加牟尼佛像 |  60 | Lake Titicaca      | 的的喀喀湖     |  94 | Indo-Pacific Cowrie      | 虎斑寶貝       |
|  27 | Hornbill           | 犀鳥         |  61 | Temple of the Sun  | 瓦田索神壇遺跡 |  95 | Nasiped                  | 鼻行獸         |
|  28 | Angkor Wat         | 吳哥窟       |  62 | Terracotta Figure  | 梯拉可拓神像   |  96 | Giant Tortoise           | 加拉帕戈斯象龜 |
|  29 | Kalavinka          | 迦陵頻伽     |  63 | Stone Ball         | 巨型石球       |  97 | Moai                     | 巨石雕         |
|  30 | Plant Worm         | 冬蟲夏草     |  64 | Mural of Marnalico | 馬爾尼克壁畫   |  98 | (blank)                  | 大航海時代     |
|  31 | Toro Ruins         | 登呂遺跡     |  65 | Popol Vuh          | 波波儒手抄本   |  99 | (blank)                  | 大航海時代Ⅱ    |
|  32 | Namahage           | 剝鬼         |  66 | Crystal Skull      | 水晶人頭       |     |                          |                |
|  33 | Qian Ling          | 乾陵         |  67 | Stone Face         | 石頭像         |     |                          |                |

### Ship models

|  ID | English          | Chinese      |  ID | English          | Chinese      |  ID | English          | Chinese      |
| --: | ---------------- | ------------ | --: | ---------------- | ------------ | --: | ---------------- | ------------ |
|   0 | Balsa            | 輕木帆船     |   9 | Carrack          | 武裝帆船     |  18 | Light Galley     | 輕型三角帆船 |
|   1 | Hansa Cog        | 單桅帆船     |  10 | Galleon          | 西班牙大帆船 |  19 | Flemish Galleon  | 佛蘭德帆船   |
|   2 | Dhow             | 單桅三角帆船 |  11 | Xebec            | 三桅帆船     |  20 | Venetian Galeass | 威尼斯炮艦   |
|   3 | Buss             | 多桅帆船     |  12 | Pinnace          | 輕型帆船     |  21 | La Reale         | 混合式快船   |
|   4 | Tallette         | 三角帆船     |  13 | Sloop            | 單桅快船     |  22 | Tekkousen        | 鐵甲船       |
|   5 | Caravela Latina  | 多桅三角帆船 |  14 | Frigate          | 武裝快船     |  23 | Atakabune        | 安宅船       |
|   6 | Caravela Redonda | 多桅橫帆船   |  15 | Barge            | 三桅大型帆船 |  24 | Kansen           | 關船         |
|   7 | Brigantine       | 多桅小型帆船 |  16 | Full-rigged Ship | 大型輪船     |     |                  |              |
|   8 | Nao              | 中型帆船     |  17 | Junk             | 中國式帆船   |     |                  |              |
