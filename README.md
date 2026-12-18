# FUSE OR DIE — Merge pairs. Evolve monsters. Slay the Hollow King.

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Auuuaa/best-card-game-20261218-0000-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Auuuaa/best-card-game-20261218-0000-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**The whole game in one breath:** summon little monsters from your hand, and whenever
you hold **two of the same monster, smash them together** — they fuse into a bigger,
meaner evolution with a real ability. Your beasts attack every turn; the dungeon boss
shows you exactly what it will do next, so every turn is one question: *fuse now, or
hit harder later?* Clear five floors and kill the Hollow King before he kills you.

## Why it's fun

- **Fusion is the whole toy.** Pairs in your hand glow gold with a FUSE button. Two
  Ember Imps become a Tier-II imp that hits for 7; fuse again and a crowned Tier-III
  monster hits for 15 and shrugs off the boss. Fusing is free and draws you a card, so
  the greedy line is always tempting — but a fused monster is one body, and the boss
  telegraphs exactly when it will smash your front beast.
- **Five species, five jobs.** Ember burns for raw damage, Frost *chills* the boss so
  its telegraphed hits land softer, Thorn mends you every turn, Volt refunds energy and
  draws cards, and Stone is a wall that guards you and soaks beast-targeted hits.
  Evolving any of them makes its job dramatically better, so drafts matter.
- **The boss plays fair — and you can see it.** Every enemy intent is printed in a big
  banner: "WILL HIT YOU FOR 9", "WILL SHIELD +8", "CHARGING…". No hidden dice. You lose
  because you got greedy, not because the game cheated.
- **A five-floor ladder in under three minutes.** Gloom Rat, Hex Toad, Iron Boar,
  Mirror Witch, then the Hollow King. After each floor you draft one of three rewards —
  a Tier-II monster, a matching pair, or a heal — and your surviving beasts march up
  with you, healed.
- **Juice everywhere.** Fusions erupt in a gold burst with a rising arpeggio, beasts
  lunge, damage numbers fly, the screen kicks when you bleed, and every sound is
  synthesized WebAudio. No audio files, no images, no network — every monster is
  hand-drawn inline SVG, and Tier-III beasts wear a crown.

## How to play

1. You have **3 energy** a turn. Click a card in your hand to summon it (Tier I costs 1,
   II costs 2, III costs 3) into one of three board slots.
2. Holding a **pair**? Hit its glowing **FUSE** button — free, draws a card, and the
   evolution is far stronger than both halves. Board full? Click a hand card that
   matches a beast to evolve it in place instead.
3. Press **END TURN**. Your beasts attack left to right, then the boss does exactly
   what its intent banner promised. You draw 2 and refill energy.
4. Kill the boss to climb a floor and draft a reward. Beat floor 5 to win; hit 0 HP
   and the tower keeps you.

Keys: `1`–`7` summon · `F` fuse first pair · `Space` end turn · `H` help · `M` mute ·
`R` restart.

## Run it

Open `game/index.html` in a desktop browser — fully offline, zero external assets.
Screenshot states are built in: `game/index.html?shot=title|table|win|loss&seed=1`.

To package the entry (copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library):

```sh
MAKEFUN_OUTPUT_DIR=/tmp/fuse-out node main.ts
```

## Layout

- `game/index.html` — page shell · `game/style.css` — the tower · `game/game.js` — rules, fusion, boss brains, art, sound
- `main.ts` — entry packager (Node 22+, standard library only)
- `vendor/makefun-game.ts` — vendored make.fun dossier library, unchanged
- `screenshots/` — title, mid-fight table, victory, defeat (real renders, `?shot=…&seed=1`)
