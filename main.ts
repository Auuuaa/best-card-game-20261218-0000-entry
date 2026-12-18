// BUST OR BURN — hand-in packager (Node 22+, standard library only).
//
// The playable game is the offline static site in game/ next to this file:
// index.html plus its stylesheet and scripts, no libraries, no network.
// This program copies game/ and screenshots/ into the output directory and
// writes dossier.json there with the vendored make.fun library, inside the
// scorer's caps.
//
// Output goes to MAKEFUN_OUTPUT_DIR when that is set, otherwise to a folder
// beside this script (resolved from import.meta.url). It never writes into
// the process working directory, so a read-only cwd is fine. Both grader
// runs write identical bytes: the copy is verbatim and the dossier library
// is deterministic.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? join(here, 'output');

// Scorer caps: dossier text budget, at most four screenshots of 256 KiB
// each, and the game-tree limits (file count, total bytes, path length).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  // Preflight: every file the page loads must sit beside this packager,
  // or the handed-in entry would ship a table that cannot deal a card.
  const needed = [
    'game/index.html',
    'game/style.css',
    'game/cards.js',
    'game/devils.js',
    'game/art.js',
    'game/sound.js',
    'game/game.js',
  ];
  for (const rel of needed) {
    if (!existsSync(join(here, rel))) {
      throw new Error(`${rel} is missing beside main.ts — nothing to package`);
    }
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots'))
    .filter((name) => !name.startsWith('.'))
    .sort();
  console.log(`BUST OR BURN: game/ and ${shots.length} screenshots (${shots.join(', ')}) copied to ${out}`);
  console.log(`dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    if (err.limit) console.error(`main.ts: cap exceeded: ${err.limit}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
