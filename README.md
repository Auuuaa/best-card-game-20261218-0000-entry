# The Gilded Menagerie — a clockwork card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Auuuaa/best-card-game-20261218-0000-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Auuuaa/best-card-game-20261218-0000-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

*Est. 1927. Six rival curators hold the wings of the great clockwork zoo. Win them back, one open-handed duel at a time.*

**The Gilded Menagerie** is an art-deco card battler about brass beasts and good manners.
You are the new Keeper, touring the menagerie wing by wing: Mabel Finch's Aviary, Professor
Brine's Aquarium, Madame Vellum's Velvet Conservatory, and onward to Director Aurelia Vane,
the Grand Curator herself. Every duel is **open-handed** — the rival's cards lie face-up on
the table and their next plays are announced as intent — so the whole game is reading the
table and answering it beautifully.

## How to play

1. **Present your beasts.** Spend ⚙ energy (3 to start, +1 every round, up to 10) to play
   cards from your hand into the three enclosures: the Gilded Aviary, the Glass Aquarium,
   and the Velvet Conservatory. Each enclosure holds one beast per side.
2. **Ring the bell.** Ending your turn rings the house bell: every beast strikes across its
   enclosure simultaneously for its power. If the opposite side stands empty, the rival
   keeper takes the hit directly — and damage beyond a felled beast's health tramples
   through to its keeper. Reduce their ♥ life to zero to reclaim the wing.
3. **Suit & resonance.** Beasts belong to four suits — ⚙ Brass, 🪶 Plume, ≈ Tide, ❀ Bloom.
   A beast in its favoured enclosure strikes for +1 power, and a second beast of the same
   suit anywhere on your side adds +1 resonance.
4. **Effects resolve on presentation:** shield plating, stuns, venom, healing, card-draw,
   roars that rally your other beasts, and wing-powder that splashes the whole rival side.
5. **Applause.** ✦ points for damage, felled beasts, and victories carry across the whole
   six-curator tour as your score.

The rival then presents their own beasts according to the telegraphed intent, you draw,
energy refills and grows, and the next round begins.

## The six curators

| # | Curator | Wing | ♥ Life |
|---|---------|------|--------|
| 1 | Mabel Finch | Keeper of the Aviary | 16 |
| 2 | Professor Brine | Curator of Tides | 18 |
| 3 | Madame Vellum | The Velvet Registrar | 20 |
| 4 | Captain Sprocket | Master of the Brassworks | 22 |
| 5 | The Widow Lumen | Collector of Moths | 24 |
| 6 | Director Aurelia Vane | Grand Curator | 27 |

Later curators start with more energy and field grander beasts — up to the Gilded Phoenix.

## Controls

- **Mouse:** click a card, then click a glowing enclosure; click **Ring the Bell** to strike.
- **Keyboard:** `1`–`6` pick a card, `←`/`→` choose an enclosure, `Enter` present,
  `Space` ring the bell, `H` rules, `M` mute, `R` restart, `Esc` deselect.

Sound is synthesized live with WebAudio (bell, chimes, thuds, fanfares) — no audio files.
Every beast portrait is hand-drawn inline SVG; the game has zero external assets and makes
no network requests.

## Run it

Open `game/index.html` in a desktop browser — that's it, it works fully offline.
Screenshot states are built in: `game/index.html?shot=title|table|win|loss&seed=1`.

To package the entry (copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library):

```sh
MAKEFUN_OUTPUT_DIR=/tmp/cardgame-out node main.ts
```

## Layout

- `game/index.html` — page shell · `game/style.css` — the deco stage · `game/game.js` — rules, AI, art, sound
- `main.ts` — entry packager (Node 22, standard library only)
- `vendor/makefun-game.ts` — vendored make.fun dossier library, unchanged
- `screenshots/` — title, mid-duel table, victory, defeat (real renders, `?shot=…&seed=1`)
