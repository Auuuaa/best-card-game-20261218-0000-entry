// The Gilded Menagerie — entry packager (Node 22, standard library only).
//
// The playable game is the static site in game/ beside this file: index.html plus its
// stylesheet and script, fully offline, no libraries and no network requests. This
// program hands that site in. It copies game/ and screenshots/ into the output
// directory (MAKEFUN_OUTPUT_DIR when set, otherwise /output) and writes dossier.json
// there with the vendored make.fun library, under the scorer's caps.
//
// The packager never writes anywhere except the output directory, so it runs happily
// with a read-only working directory. Play locally by opening game/index.html in a
// desktop browser, or serve the game/ folder with any static file server.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text budget, at most four screenshots of 256 KiB each,
// and the game tree limits (entry count, total bytes, longest relative path).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  console.log(`The Gilded Menagerie: game/ and ${shots.length} screenshots (${shots.join(', ')}) copied to ${out}`);
  console.log(`dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: dossier refused: ${err.message}`);
  if (err.limit) console.error(`main.ts: cap exceeded: ${err.limit}`);
  process.exitCode = 1;
}
