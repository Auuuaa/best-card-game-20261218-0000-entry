# BEATS! — Fire beats Leaf. Leaf beats Tide. Tide beats Fire.

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Auuuaa/best-card-game-20261218-0000-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Auuuaa/best-card-game-20261218-0000-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**The whole game in one breath:** you and your rival each hold five cards — Fire, Leaf,
or Tide. Pick one. Reveal together. **Fire beats Leaf, Leaf beats Tide, Tide beats
Fire.** The winner's card number is the damage. First to zero HP falls. That's it —
you already know how to play.

## Why it's fun

- **Every turn is a mind game.** Both hands are face-up, so you can see exactly what
  the rival *could* throw — but not what they *will*. Each of the five rivals has a
  brain and a tell, printed on screen: Pip over-plays Leaf, Bram repeats himself after
  a win, Yuki counters your last card, Madame Vex hunts your favourite element, and
  the Triad King mixes all three tricks. Read the tell, bait the counter, punish it.
- **Standoffs raise the stakes.** Tie a clash and nobody bleeds — instead the pot grows
  by +2 damage and rides on the next clash. Three ties in a row turns a 3 into a 9.
- **Streaks snowball.** Win clashes back-to-back and each consecutive win adds +1 damage.
  One good read becomes a rout; one bad read hands the streak to them.
- **Cards with teeth.** Beyond raw numbers, some cards carry one plain-English trick:
  *Shield +4*, *Heal 3 on win*, *Draw 2 on win*, *Double damage*. Win a duel and you
  draft one of three stronger cards into your deck and recover to full HP before the next
  rival — a five-duel ladder from Pip the Sprout to the Triad King.
- **Juice.** Cards slam into the arena, the loser shatters in its element's colour,
  damage numbers erupt, the screen kicks, and every clash has a synthesized WebAudio
  whoosh, crack, splash or rustle. No audio files, no images, no network — every icon
  is hand-drawn inline SVG.

## How to play

1. Look at the rival's face-up hand and their tell.
2. Click one of your five cards (or press `1`–`5`). Both cards reveal at once.
3. Winner deals their card's number (+ standoff pot, + streak bonus). Shields absorb
   damage first. Both cards are discarded and hands refill to five.
4. Reduce the rival to 0 HP to climb the ladder. Beat all five to take the crown.
   Fall to 0 and the run ends — press `R` and read them better next time.

Keys: `1`–`5` play a card · `Enter` continue · `H` help · `M` mute · `R` restart.

## Run it

Open `game/index.html` in a desktop browser — fully offline, zero external assets.
Screenshot states are built in: `game/index.html?shot=title|table|win|loss&seed=1`.

To package the entry (copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library):

```sh
MAKEFUN_OUTPUT_DIR=/tmp/beats-out node main.ts
```

## Layout

- `game/index.html` — page shell · `game/style.css` — the arena · `game/game.js` — rules, rival brains, art, sound
- `main.ts` — entry packager (Node 22+, standard library only)
- `vendor/makefun-game.ts` — vendored make.fun dossier library, unchanged
- `screenshots/` — title, mid-duel table, victory, defeat (real renders, `?shot=…&seed=1`)
