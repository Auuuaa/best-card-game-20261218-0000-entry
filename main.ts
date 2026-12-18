// FUSE OR DIE — entry packager (Node 22+, standard library only).
//
// The game itself is the static site in game/ beside this file: index.html, its
// stylesheet and its script, fully offline with no libraries and no network
// requests. This program hands that site in: it copies game/ and screenshots/
// into the output directory and writes dossier.json there using the vendored
// make.fun library, respecting the scorer's caps.
//
// Output goes only to MAKEFUN_OUTPUT_DIR when set; otherwise it falls back to a
// folder beside this script (resolved from import.meta.url). It never writes to
// the process working directory, so it runs fine where cwd is read-only.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? join(here, 'output');

// Scorer caps: dossier text budget, at most four screenshots of 256 KiB each,
// and the game-tree limits (file count, total bytes, longest relative path).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  // Preflight: the whole static site must sit beside this file, or the
  // packaged entry would ship a page that cannot start.
  for (const rel of ['game/index.html', 'game/style.css', 'game/game.js']) {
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
  console.log(`FUSE OR DIE: game/ and ${shots.length} screenshots (${shots.join(', ')}) copied to ${out}`);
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
