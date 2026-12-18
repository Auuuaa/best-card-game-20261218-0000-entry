# BUST OR BURN — Get closer to 21 than the Devil. Don't bust.

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Auuuaa/best-card-game-20261218-0000-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Auuuaa/best-card-game-20261218-0000-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**The whole game in one breath:** you sit across a hell-casino table from a devil,
both hands face-up, and every hand is one delicious question — *hit, stand, or
double?* Land closer to **21** and the devil takes your wager in damage; go over
and you **BUST** and take it yourself; land **exactly 21** and it **BURNS** for
double. Beat all five devils before your soul (HP) runs out.

## Why it's fun

- **Readable in three seconds.** Giant cards with rank, suit and value printed
  big, both totals in huge badges, a "YOU 18 vs DEVIL 16 · TARGET 21" banner,
  HP bars for both sides. No tutorial needed to understand the stakes — and
  the HIT button even prints your exact bust odds from the cards left in the shoe.
- **The devil plays fair — and you can read him.** Every dealer's brain is on
  a gold plate: IMP stands on 15 (outdraw him cheap), MEPHISTO hits on 16,
  LILITH *mirrors* your total and chases it, AZAZEL the gambler hits on 18,
  LUCIFER mirrors you and hits on 17. Standing on 18 against a devil who must
  hit is a real, counterable decision every single hand.
- **Wagers make totals hurt.** Bet 5, 10 or 20 HP a hand before you act;
  DOUBLE draws one card for double damage either way. A 21 BURNS for double,
  five cards without busting pays +10, and busting costs extra per point over.
- **Suits have jobs, powers cheat fate.** Winning hands pay suit bonuses —
  ♥ heal, ♦ chips, ♠ a shield that halves your next loss, ♣ extra damage —
  and three power cards bend luck: ★ WILD counts as the best value, ⇄ SWAP
  trades last cards with the devil, 🔥 BURN redraws your last card. Beat a
  devil and draft one of three prizes before the next one sits down.
- **Juice everywhere.** Cards deal in with a snap, damage numbers fly, the
  devil recoils when burned, embers rise off the felt, the screen kicks when
  you bust, and every flip, chip and burn is synthesized WebAudio. Zero
  external assets: devil faces are inline SVG, cards are styled HTML.

## How to play

1. Pick a **wager** (5 / 10 / 20), then **HIT** for another card, **STAND** to
   keep your total, or **DOUBLE** (first move only) for one card at double stakes.
2. The devil then plays by its printed tell, one card at a time. Closer to 21
   wins the hand; the loser takes the wager (plus margin) in HP damage.
3. Spend **power cards** (WILD / SWAP / BURN) when the odds turn ugly.
4. Empty a devil's HP to draft a prize and climb the ladder:
   IMP → MEPHISTO → LILITH → AZAZEL → LUCIFER. Empty yours and he keeps your soul.

Keys: `H` hit · `S` stand · `D` double · `1`–`3` powers · `Enter` deal ·
`?` help · `M` mute · `R` restart. Mouse works for everything.

## Run it

Open `game/index.html` in a desktop browser — fully offline, zero external assets.
Screenshot states are built in: `game/index.html?shot=title|table|win|loss&seed=1`.

To package the entry (copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library):

```sh
MAKEFUN_OUTPUT_DIR=/tmp/bust-out node main.ts
```

## Layout

- `game/index.html` — the table shell · `game/style.css` — hell-casino felt, giant cards
- `game/cards.js` — deck, suits with jobs, hand totals, bust maths
- `game/devils.js` — the five dealers and their readable tells
- `game/art.js` — inline-SVG devil faces and the big playing cards
- `game/sound.js` — synthesized WebAudio flips, chips, burns and busts
- `game/game.js` — turns, wagers, powers, draft, endings, screenshot states
- `main.ts` — entry packager (Node 22+, standard library only)
- `vendor/makefun-game.ts` — vendored make.fun dossier library, unchanged
- `screenshots/` — title, mid-hand table, victory, defeat (real renders, `?shot=…&seed=1`)
