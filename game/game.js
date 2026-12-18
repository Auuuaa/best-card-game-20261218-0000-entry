'use strict';
/* ============================================================================
   THE GILDED MENAGERIE — an art-deco clockwork zoo card duel.
   You are the new Keeper. Six rival curators hold the menagerie's wings; win
   them back one open-handed duel at a time. Play brass beasts into three
   enclosures, then Ring the Bell: every beast strikes across its enclosure.
   The rival's hand is face-up and their intent is telegraphed — the whole
   game is reading the table and answering it. Fully offline, no assets:
   every beast is drawn as inline SVG, every sound is synthesized.
   ============================================================================ */

/* ---------- seeded RNG (deterministic decks & screenshot states) ---------- */
const params = new URLSearchParams(location.search);
let rngState = (parseInt(params.get('seed') || '7', 10) >>> 0) || 7;
function rnd() { // mulberry32
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOT = params.get('shot');

/* ---------- suits, enclosures, beasts ---------- */
const SUITS = {
  brass: { label: 'Brass', icon: '⚙', color: '#9a7a16' },
  plume: { label: 'Plume', icon: '🪶', color: '#6b4a8e' },
  tide:  { label: 'Tide',  icon: '≈',  color: '#1f6f8b' },
  bloom: { label: 'Bloom', icon: '❀',  color: '#a03a54' },
};
const LANES = [
  { name: 'Gilded Aviary', suit: 'plume', glyph: '🪶' },
  { name: 'Glass Aquarium', suit: 'tide', glyph: '≈' },
  { name: 'Velvet Conservatory', suit: 'bloom', glyph: '❀' },
];

/* effect codes: shield N · draw · stun (opposite) · burn N (rival keeper) ·
   heal N · buff (+1 power to your other beasts) · splash (1 to all rival beasts) */
const CARDS = [
  { id:'peacock',  name:'Clockwork Peacock',  cost:3, pow:3, hp:4, suit:'brass', art:'peacock',  fx:'shield', n:2, text:'Plated fan. Gains Shield 2.', pal:['#1e6f5c','#e8c766','#0d3b33'] },
  { id:'fox',      name:'Velvet Fox',         cost:2, pow:3, hp:2, suit:'bloom', art:'fox',      fx:'draw',   n:1, text:'Sly. Draw a card.', pal:['#b85c38','#f2d5a0','#5c2b16'] },
  { id:'owl',      name:'Ivory Owl',          cost:2, pow:2, hp:3, suit:'plume', art:'owl',      fx:'stun',   n:1, text:'Hush. Stuns the beast opposite.', pal:['#e8dcc0','#8a6d3b','#4a3a1c'] },
  { id:'tortoise', name:'Glass Tortoise',     cost:2, pow:1, hp:6, suit:'tide',  art:'tortoise', fx:'shield', n:3, text:'A walking greenhouse. Shield 3.', pal:['#3f8f7a','#bfe3d4','#17453a'] },
  { id:'stag',     name:'Brass Stag',         cost:4, pow:5, hp:4, suit:'brass', art:'stag',     fx:'burn',   n:2, text:'Charge! 2 damage to the rival keeper.', pal:['#b08a2e','#f0d488','#5c4a12'] },
  { id:'moth',     name:'Moon Moth',          cost:1, pow:2, hp:1, suit:'plume', art:'moth',     fx:'draw',   n:1, text:'Drawn to lamplight. Draw a card.', pal:['#cbb8e8','#f6ead2','#4a3670'] },
  { id:'octopus',  name:'Coral Octopus',      cost:4, pow:4, hp:5, suit:'tide',  art:'octopus',  fx:'heal',   n:3, text:'Eight gentle arms. Heal your keeper 3.', pal:['#d96f5a','#f6c39a','#6e2f22'] },
  { id:'crane',    name:'Scarlet Crane',      cost:3, pow:4, hp:3, suit:'plume', art:'crane',    fx:'stun',   n:1, text:'A dancer’s freeze. Stuns opposite.', pal:['#c73e54','#f6ead2','#5c1626'] },
  { id:'lion',     name:'Gilded Lion',        cost:6, pow:7, hp:6, suit:'brass', art:'lion',     fx:'buff',   n:1, text:'Roar! Your other beasts gain +1 power.', pal:['#c9972e','#f3d67c','#6d4d0e'] },
  { id:'koi',      name:'Paper Koi',          cost:1, pow:1, hp:2, suit:'tide',  art:'koi',      fx:'heal',   n:2, text:'A wish, folded. Heal your keeper 2.', pal:['#e8845a','#fbf3df','#7a3a1c'] },
  { id:'beetle',   name:'Emerald Beetle',     cost:2, pow:2, hp:4, suit:'bloom', art:'beetle',   fx:'shield', n:2, text:'Jewelled shell. Gains Shield 2.', pal:['#1e8a5c','#a8e6c3','#0c4630'] },
  { id:'serpent',  name:'Velvet Serpent',     cost:4, pow:5, hp:3, suit:'bloom', art:'serpent',  fx:'burn',   n:2, text:'Venom in a whisper. 2 to the rival keeper.', pal:['#7a2436','#e8a0ae','#3d0f1b'] },
  { id:'hare',     name:'Brass Hare',         cost:1, pow:2, hp:1, suit:'brass', art:'hare',     fx:'draw',   n:1, text:'Wound too tight. Draw a card.', pal:['#c9a227','#f6ead2','#5c4a12'] },
  { id:'bear',     name:'Porcelain Bear',     cost:5, pow:5, hp:7, suit:'bloom', art:'bear',     fx:'heal',   n:4, text:'Hibernate. Heal your keeper 4.', pal:['#e6ddcf','#a03a54','#4a4038'] },
  { id:'nightingale', name:'Sapphire Nightingale', cost:3, pow:3, hp:3, suit:'plume', art:'crane', fx:'draw', n:1, text:'Sings the future. Draw a card.', pal:['#2e5f9e','#a8c8ec','#16304f'] },
  { id:'dreadnought', name:'Dreadnought Tortoise', cost:6, pow:4, hp:9, suit:'tide', art:'tortoise', fx:'shield', n:3, text:'A harbour with legs. Shield 3.', pal:['#2e6f8e','#bfe0ec','#123a4a'] },
  { id:'amethyst', name:'Amethyst Moth',      cost:3, pow:4, hp:2, suit:'plume', art:'moth',     fx:'splash', n:1, text:'Powdered wings. 1 damage to all rival beasts.', pal:['#8e5cc7','#e2ccf6','#3d2160'] },
  { id:'copperfox', name:'Copper Fox',        cost:5, pow:6, hp:4, suit:'brass', art:'fox',      fx:'burn',   n:3, text:'Outfoxed! 3 damage to the rival keeper.', pal:['#c97a3a','#f6d9ae','#63381a'] },
  { id:'pearl',    name:'Pearl Octopus',      cost:5, pow:5, hp:6, suit:'tide',  art:'octopus',  fx:'heal',   n:3, text:'Mother-of-pearl. Heal your keeper 3.', pal:['#d9c8e8','#fbf3df','#5a4a70'] },
  { id:'phoenix',  name:'The Gilded Phoenix', cost:7, pow:8, hp:6, suit:'brass', art:'peacock',  fx:'buff',   n:1, text:'Rekindle! Other beasts +1 power. The finale.', pal:['#d95a2e','#f3d67c','#6e2410'] },
];
const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));

const OPPONENTS = [
  { name:'Mabel Finch',        title:'Keeper of the Aviary',    life:16, art:'crane',   pal:['#2e8a6e','#f6ead2','#12453a'], energy:0,
    line:'“Mind the plumage, dear. Everything here bites politely.”',
    pool:['moth','owl','koi','hare','fox','crane','tortoise','beetle','nightingale'] },
  { name:'Professor Brine',    title:'Curator of Tides',        life:18, art:'octopus', pal:['#2e6f8e','#bfe0ec','#123a4a'], energy:0,
    line:'“The aquarium always wins on points, young keeper.”',
    pool:['koi','tortoise','owl','fox','octopus','beetle','crane','hare','dreadnought'] },
  { name:'Madame Vellum',      title:'The Velvet Registrar',    life:20, art:'fox',     pal:['#a03a54','#f2d5a0','#4a1626'], energy:1,
    line:'“Your name is already in my ledger. Under ‘former’.”',
    pool:['fox','serpent','beetle','owl','crane','bear','moth','amethyst','peacock'] },
  { name:'Captain Sprocket',   title:'Master of the Brassworks', life:22, art:'beetle', pal:['#b08a2e','#f0d488','#4a380c'], energy:1,
    line:'“Wind ’em up, let ’em go. That’s the whole art of war.”',
    pool:['hare','peacock','stag','beetle','copperfox','lion','tortoise','fox','serpent'] },
  { name:'The Widow Lumen',    title:'Collector of Moths',      life:24, art:'moth',    pal:['#6b4a8e','#e2ccf6','#2c1c42'], energy:1,
    line:'“Every light in this house is mine, including yours.”',
    pool:['moth','amethyst','owl','crane','nightingale','serpent','pearl','bear','stag'] },
  { name:'Director Aurelia Vane', title:'Grand Curator',        life:27, art:'peacock', pal:['#c73e54','#f3d67c','#4a0f1e'], energy:2,
    line:'“The Menagerie has one keeper, darling. It isn’t you. Yet.”',
    pool:['peacock','stag','lion','copperfox','phoenix','pearl','dreadnought','amethyst','serpent','bear'] },
];
const PLAYER_DECK = ['hare','moth','koi','fox','owl','tortoise','beetle','peacock','crane','nightingale',
  'amethyst','stag','octopus','serpent','bear','copperfox','pearl','lion','dreadnought','phoenix',
  'fox','peacock','octopus','crane'];

/* ---------- beast portraits: hand-drawn inline SVG, deco-flat ---------- */
function beastArt(kind, pal) {
  const [a, b, d] = pal;
  const eye = `<circle cx="0" cy="0" r="3.2" fill="${d}"/>`;
  const art = {
    peacock: `<g><path d="M14 82 Q10 22 60 12 Q110 22 106 82 Q60 62 14 82Z" fill="${a}" opacity=".38"/>
      ${[-46,-31,-16,0,16,31,46].map((x,i)=>`<line x1="60" y1="82" x2="${60+x}" y2="${20+Math.abs(x)*0.5}" stroke="${a}" stroke-width="3.4"/><ellipse cx="${60+x}" cy="${18+Math.abs(x)*0.5}" rx="8" ry="10.5" fill="${i%2?b:a}"/><circle cx="${60+x}" cy="${18+Math.abs(x)*0.5}" r="3.8" fill="${d}"/>`).join('')}
      ${[-24,0,24].map((x)=>`<circle cx="${60+x}" cy="${46+Math.abs(x)*0.4}" r="5" fill="${b}"/><circle cx="${60+x}" cy="${46+Math.abs(x)*0.4}" r="2.2" fill="${d}"/>`).join('')}
      <ellipse cx="60" cy="70" rx="14" ry="17" fill="${a}"/><path d="M60 56 q2 -12 8 -16" stroke="${a}" stroke-width="8" fill="none" stroke-linecap="round"/>
      <circle cx="70" cy="38" r="8.5" fill="${a}"/><path d="M77 38 L89 42 L77 46 Z" fill="${b}"/>
      <g transform="translate(72,36)">${eye}</g>
      <path d="M65 31 l-3 -9 M70 30 l1 -10 M75 31 l5 -8" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/></g>`,
    owl: `<ellipse cx="60" cy="52" rx="27" ry="36" fill="${a}"/><ellipse cx="60" cy="62" rx="17" ry="24" fill="${b}" opacity=".75"/>
      <path d="M38 26 L46 12 L54 24 M82 26 L74 12 L66 24" fill="${a}"/>
      <circle cx="49" cy="40" r="10" fill="#fff"/><circle cx="71" cy="40" r="10" fill="#fff"/>
      <g transform="translate(49,40)">${eye}</g><g transform="translate(71,40)">${eye}</g>
      <path d="M55 50 L65 50 L60 58 Z" fill="${d}"/><path d="M34 52 q-8 18 4 30 M86 52 q8 18 -4 30" stroke="${d}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    fox: `<path d="M34 14 L50 34 L26 40 Z" fill="${a}"/><path d="M86 14 L70 34 L94 40 Z" fill="${a}"/>
      <path d="M38 20 L48 33 L33 36 Z" fill="${d}"/><path d="M82 20 L72 33 L87 36 Z" fill="${d}"/>
      <path d="M28 38 Q60 22 92 38 Q90 66 60 88 Q30 66 28 38Z" fill="${a}"/>
      <path d="M42 62 Q60 54 78 62 Q72 80 60 88 Q48 80 42 62Z" fill="${b}"/>
      <g transform="translate(46,48)">${eye}</g><g transform="translate(74,48)">${eye}</g>
      <ellipse cx="60" cy="76" rx="6" ry="4.4" fill="${d}"/>`,
    tortoise: `<path d="M18 72 Q22 34 60 32 Q98 34 102 72 Z" fill="${a}"/>
      <path d="M34 72 Q38 46 60 44 Q82 46 86 72 M18 58 Q60 48 102 58" stroke="${d}" stroke-width="3" fill="none"/>
      <circle cx="60" cy="56" r="9" fill="${b}"/><circle cx="38" cy="62" r="6" fill="${b}"/><circle cx="82" cy="62" r="6" fill="${b}"/>
      <circle cx="108" cy="64" r="9" fill="${b}"/><g transform="translate(111,61)">${eye}</g>
      <rect x="26" y="72" width="12" height="10" rx="4" fill="${d}"/><rect x="82" y="72" width="12" height="10" rx="4" fill="${d}"/>`,
    stag: `<path d="M44 30 Q30 8 16 6 M44 30 Q36 14 26 12 M76 30 Q90 8 104 6 M76 30 Q84 14 94 12" stroke="${d}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="60" cy="56" rx="19" ry="27" fill="${a}"/><ellipse cx="60" cy="74" rx="11" ry="13" fill="${b}"/>
      <path d="M42 42 L26 34 L36 54 Z M78 42 L94 34 L84 54 Z" fill="${a}"/>
      <g transform="translate(51,50)">${eye}</g><g transform="translate(69,50)">${eye}</g>
      <ellipse cx="60" cy="80" rx="5.4" ry="4" fill="${d}"/><circle cx="60" cy="34" r="5" fill="${b}"/>`,
    moth: `<ellipse cx="34" cy="40" rx="26" ry="17" fill="${a}" transform="rotate(-28 34 40)"/>
      <ellipse cx="86" cy="40" rx="26" ry="17" fill="${a}" transform="rotate(28 86 40)"/>
      <ellipse cx="40" cy="68" rx="19" ry="13" fill="${b}" transform="rotate(24 40 68)"/>
      <ellipse cx="80" cy="68" rx="19" ry="13" fill="${b}" transform="rotate(-24 80 68)"/>
      <circle cx="32" cy="38" r="6" fill="${d}"/><circle cx="88" cy="38" r="6" fill="${d}"/>
      <ellipse cx="60" cy="56" rx="8" ry="26" fill="${d}"/><circle cx="60" cy="28" r="8" fill="${d}"/>
      <path d="M55 22 Q44 8 34 8 M65 22 Q76 8 86 8" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    octopus: `<path d="M32 58 Q30 20 60 18 Q90 20 88 58 Q74 48 60 58 Q46 48 32 58Z" fill="${a}"/>
      ${[36,48,60,72,84].map((x,i)=>`<path d="M${x} 56 q${i%2?7:-7} 14 0 26" stroke="${a}" stroke-width="8" fill="none" stroke-linecap="round"/>`).join('')}
      <circle cx="48" cy="42" r="7.5" fill="#fff"/><circle cx="72" cy="42" r="7.5" fill="#fff"/>
      <g transform="translate(48,42)">${eye}</g><g transform="translate(72,42)">${eye}</g>
      <circle cx="44" cy="30" r="4" fill="${b}"/><circle cx="66" cy="26" r="5" fill="${b}"/><circle cx="78" cy="36" r="3.4" fill="${b}"/>`,
    crane: `<path d="M40 84 Q34 44 58 30 Q76 20 88 26" stroke="${a}" stroke-width="11" fill="none" stroke-linecap="round"/>
      <ellipse cx="44" cy="76" rx="24" ry="15" fill="${a}" transform="rotate(-14 44 76)"/>
      <path d="M26 68 Q8 58 4 44 Q22 50 34 62Z" fill="${d}"/>
      <circle cx="90" cy="26" r="9" fill="${b}"/><path d="M97 24 L116 30 L97 34Z" fill="${d}"/>
      <circle cx="90" cy="16" r="4.6" fill="${a}"/><g transform="translate(92,25)">${eye}</g>
      <path d="M48 88 l-2 8 M58 88 l3 8" stroke="${d}" stroke-width="3" stroke-linecap="round"/>`,
    lion: `<g>${Array.from({length:12},(_,i)=>{const t=i*Math.PI/6;return `<line x1="${60+Math.cos(t)*24}" y1="${50+Math.sin(t)*24}" x2="${60+Math.cos(t)*40}" y2="${50+Math.sin(t)*40}" stroke="${a}" stroke-width="9" stroke-linecap="round"/>`;}).join('')}</g>
      <circle cx="60" cy="50" r="27" fill="${b}"/><circle cx="42" cy="30" r="7" fill="${b}"/><circle cx="78" cy="30" r="7" fill="${b}"/>
      <g transform="translate(50,46)">${eye}</g><g transform="translate(70,46)">${eye}</g>
      <path d="M54 58 L66 58 L60 65Z" fill="${d}"/><path d="M60 65 q0 7 -8 7 M60 65 q0 7 8 7" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    koi: `<path d="M14 52 Q44 26 78 40 Q96 48 104 52 Q96 56 78 64 Q44 78 14 52Z" fill="${a}"/>
      <path d="M16 52 L2 34 Q14 50 14 52 Q14 54 2 70Z" fill="${d}"/>
      <path d="M44 38 Q54 24 68 30 Q58 38 52 44Z M46 66 Q56 80 70 74 Q60 66 54 60Z" fill="${b}"/>
      <circle cx="88" cy="47" r="4.6" fill="${d}"/><path d="M60 40 q6 12 0 24 M74 42 q5 10 0 20" stroke="${b}" stroke-width="3.4" fill="none"/>
      <circle cx="30" cy="30" r="3.4" fill="${b}" opacity=".8"/><circle cx="22" cy="20" r="2.4" fill="${b}" opacity=".7"/>`,
    beetle: `<ellipse cx="60" cy="56" rx="27" ry="32" fill="${a}"/><path d="M60 26 L60 88" stroke="${d}" stroke-width="3.4"/>
      <path d="M36 44 Q60 34 84 44 M34 64 Q60 54 86 64" stroke="${b}" stroke-width="3" fill="none"/>
      <circle cx="60" cy="24" r="11" fill="${d}"/><g transform="translate(55,22)"><circle r="2.6" fill="${b}"/></g><g transform="translate(65,22)"><circle r="2.6" fill="${b}"/></g>
      <path d="M52 15 Q42 4 32 5 M68 15 Q78 4 88 5" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${[40,58,76].map((y)=>`<path d="M34 ${y} L16 ${y+8} M86 ${y} L104 ${y+8}" stroke="${d}" stroke-width="4" stroke-linecap="round"/>`).join('')}`,
    serpent: `<path d="M30 84 Q86 84 82 62 Q78 42 44 46 Q18 49 26 32 Q32 18 56 20" stroke="${a}" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M30 84 Q86 84 82 62 Q78 42 44 46 Q18 49 26 32 Q32 18 56 20" stroke="${b}" stroke-width="4" fill="none" stroke-dasharray="3 12" stroke-linecap="round"/>
      <ellipse cx="66" cy="20" rx="14" ry="10" fill="${a}" transform="rotate(-8 66 20)"/>
      <g transform="translate(70,17)">${eye}</g><path d="M79 22 l12 2 M91 24 l5 -4 M91 24 l6 3" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    hare: `<ellipse cx="48" cy="26" rx="8" ry="24" fill="${a}" transform="rotate(-9 48 26)"/>
      <ellipse cx="72" cy="26" rx="8" ry="24" fill="${a}" transform="rotate(9 72 26)"/>
      <ellipse cx="48" cy="28" rx="3.6" ry="16" fill="${b}" transform="rotate(-9 48 28)"/>
      <ellipse cx="72" cy="28" rx="3.6" ry="16" fill="${b}" transform="rotate(9 72 28)"/>
      <circle cx="60" cy="62" r="24" fill="${a}"/><ellipse cx="60" cy="72" rx="13" ry="10" fill="${b}"/>
      <g transform="translate(50,58)">${eye}</g><g transform="translate(70,58)">${eye}</g>
      <path d="M56 68 L64 68 L60 73Z" fill="${d}"/><rect x="56" y="76" width="8" height="8" rx="2" fill="#fff" stroke="${d}"/>`,
    bear: `<circle cx="38" cy="30" r="11" fill="${a}"/><circle cx="82" cy="30" r="11" fill="${a}"/>
      <circle cx="38" cy="30" r="5" fill="${b}"/><circle cx="82" cy="30" r="5" fill="${b}"/>
      <circle cx="60" cy="56" r="30" fill="${a}"/><ellipse cx="60" cy="68" rx="15" ry="12" fill="${b}"/>
      <g transform="translate(48,50)">${eye}</g><g transform="translate(72,50)">${eye}</g>
      <ellipse cx="60" cy="63" rx="6" ry="4.6" fill="${d}"/><path d="M60 68 q0 6 -7 6 M60 68 q0 6 7 6" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 120 96" role="img" aria-label="${kind}">${art[kind] || art.owl}</svg>`;
}
const artBg = (pal) => `background:radial-gradient(circle at 50% 34%, ${pal[1]}55, transparent 62%), linear-gradient(165deg, ${pal[0]}33, ${pal[2]}55);`;

/* ---------- sound: tiny WebAudio synth, no files ---------- */
let audioCtx = null, muted = false;
function tone(freq, dur = 0.14, type = 'sine', gain = 0.06, when = 0) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audioCtx.destination); osc.start(t); osc.stop(t + dur + 0.02);
  } catch (e) { /* sound is decoration */ }
}
const sfx = {
  pick: () => tone(660, 0.07, 'triangle', 0.035),
  play: () => { tone(392, 0.12, 'triangle', 0.06); tone(587, 0.16, 'triangle', 0.06, 0.07); },
  bell: () => { tone(1180, 0.7, 'sine', 0.09); tone(1770, 0.5, 'sine', 0.045); tone(590, 0.8, 'sine', 0.05); },
  hit:  () => tone(140, 0.16, 'square', 0.05),
  hurt: () => { tone(220, 0.2, 'sawtooth', 0.05); tone(165, 0.26, 'sawtooth', 0.045, 0.08); },
  heal: () => { tone(523, 0.14, 'sine', 0.05); tone(784, 0.2, 'sine', 0.05, 0.09); },
  win:  () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.07, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.06, i * 0.16)),
};

/* ---------- game state ---------- */
let uid = 1;
const inst = (def) => ({ uid: uid++, def, hp: def.hp, armor: 0, stunned: false, powBonus: 0, justPlayed: false });
const S = {
  screen: 'title', oppIndex: 0, applause: 0, beaten: [],
  round: 1, energy: 3, maxEnergy: 3, rivalEnergy: 3,
  playerLife: 20, rivalLife: 16, playerMaxLife: 20, rivalMaxLife: 16,
  playerHand: [], rivalHand: [], playerDeck: [], rivalDeck: [], discard: [],
  board: [null, null, null], rivalBoard: [null, null, null],
  selected: -1, laneCursor: 1, busy: false, over: false,
  stats: { played: 0, damage: 0, felled: 0, lost: 0 },
  ticker: '', dealtUids: new Set(),
};

function buildDeck(ids) { return shuffle(ids.map((id) => inst(byId[id]))); }
function drawCards(side, n) {
  const hand = side === 'player' ? S.playerHand : S.rivalHand;
  let deck = side === 'player' ? S.playerDeck : S.rivalDeck;
  for (let i = 0; i < n; i++) {
    if (!deck.length) { // reshuffle the discard so a match never stalls
      const back = S.discard.filter((c) => c.owner === side);
      S.discard = S.discard.filter((c) => c.owner !== side);
      deck = shuffle(back.map((c) => inst(c.def)));
      if (side === 'player') S.playerDeck = deck; else S.rivalDeck = deck;
      if (!deck.length) return;
    }
    if (hand.length >= 6) return;
    const card = deck.pop(); card.owner = side; hand.push(card);
    if (side === 'player') S.dealtUids.add(card.uid);
  }
}

function startMatch(oppIndex) {
  const opp = OPPONENTS[oppIndex];
  S.oppIndex = oppIndex; S.screen = 'table'; S.over = false; S.busy = false;
  S.round = 1; S.maxEnergy = 3; S.energy = 3;
  S.rivalEnergy = 3 + opp.energy;
  S.playerLife = S.playerMaxLife = 20;
  S.rivalLife = S.rivalMaxLife = opp.life;
  S.board = [null, null, null]; S.rivalBoard = [null, null, null];
  S.playerHand = []; S.rivalHand = []; S.discard = []; S.selected = -1;
  S.stats = { played: 0, damage: 0, felled: 0, lost: 0 };
  S.playerDeck = buildDeck(PLAYER_DECK);
  const rivalIds = [];
  for (let i = 0; i < 24; i++) rivalIds.push(opp.pool[i % opp.pool.length]);
  S.rivalDeck = buildDeck(rivalIds);
  drawCards('player', 5); drawCards('rival', 5);
  S.ticker = `${opp.name}: ${opp.line}`;
  hideOverlay(); render();
}

/* ---------- power: base + enclosure favour + suit resonance + roars ---------- */
function effPow(beast, lane, side) {
  if (!beast) return 0;
  const board = side === 'player' ? S.board : S.rivalBoard;
  let p = beast.def.pow + beast.powBonus;
  if (LANES[lane].suit === beast.def.suit) p += 1;
  if (board.some((b, i) => b && i !== lane && b.def.suit === beast.def.suit)) p += 1;
  return p;
}
function powNotes(beast, lane, side) {
  const board = side === 'player' ? S.board : S.rivalBoard;
  const notes = [];
  if (LANES[lane].suit === beast.def.suit) notes.push('+1 enclosure');
  if (board.some((b, i) => b && i !== lane && b.def.suit === beast.def.suit)) notes.push('+1 resonance');
  if (beast.powBonus) notes.push(`+${beast.powBonus} roar`);
  return notes.join(' · ');
}

/* ---------- rival intent: greedy plan, telegraphed face-up ---------- */
const rivalEnergyFor = (round) => Math.min(10, round + 2 + OPPONENTS[S.oppIndex].energy);
function rivalPlan() {
  let energy = rivalEnergyFor(S.round);
  const hand = [...S.rivalHand].sort((x, y) => (y.def.pow + y.def.hp) / (y.def.cost + 1) - (x.def.pow + x.def.hp) / (x.def.cost + 1));
  const empty = [0, 1, 2].filter((l) => !S.rivalBoard[l]);
  // Prefer answering the player's strongest beast, else take the favoured enclosure.
  empty.sort((x, y) => effPow(S.board[y], y, 'player') - effPow(S.board[x], x, 'player'));
  const plan = [];
  for (const card of hand) {
    if (!empty.length) break;
    if (card.def.cost > energy) continue;
    let lane = empty.find((l) => LANES[l].suit === card.def.suit);
    if (lane === undefined) lane = empty[0];
    empty.splice(empty.indexOf(lane), 1);
    energy -= card.def.cost;
    plan.push({ card, lane });
  }
  return plan;
}

/* ---------- playing cards & effects ---------- */
function applyEffect(beast, lane, side) {
  const foe = side === 'player' ? 'rival' : 'player';
  const foeBoard = side === 'player' ? S.rivalBoard : S.board;
  const ownBoard = side === 'player' ? S.board : S.rivalBoard;
  const { fx, n } = beast.def;
  if (fx === 'shield') beast.armor += n;
  else if (fx === 'draw') drawCards(side, n);
  else if (fx === 'heal') {
    if (side === 'player') S.playerLife = Math.min(S.playerMaxLife, S.playerLife + n);
    else S.rivalLife = Math.min(S.rivalMaxLife, S.rivalLife + n);
    sfx.heal();
  } else if (fx === 'burn') damageKeeper(foe, n);
  else if (fx === 'stun') { if (foeBoard[lane]) foeBoard[lane].stunned = true; }
  else if (fx === 'buff') ownBoard.forEach((b) => { if (b && b !== beast) b.powBonus += n; });
  else if (fx === 'splash') foeBoard.forEach((b) => { if (b) hurtBeast(b, n); });
  sweepDead();
}
function hurtBeast(beast, dmg) {
  const absorbed = Math.min(beast.armor, dmg);
  beast.armor -= absorbed; beast.hp -= (dmg - absorbed);
  return dmg - absorbed;
}
function sweepDead() {
  for (const [board, side] of [[S.board, 'player'], [S.rivalBoard, 'rival']]) {
    board.forEach((b, lane) => {
      if (b && b.hp <= 0) {
        board[lane] = null; b.owner = side; S.discard.push(b);
        if (side === 'rival') { S.stats.felled++; S.applause += 15; }
        else S.stats.lost++;
      }
    });
  }
}
function damageKeeper(side, dmg) {
  if (side === 'player') { S.playerLife -= dmg; if (dmg > 0) { sfx.hurt(); shakeStage(); } }
  else { S.rivalLife -= dmg; S.stats.damage += dmg; S.applause += dmg * 10; }
}
function playCard(handIndex, lane) {
  const card = S.playerHand[handIndex];
  if (!card || S.board[lane] || card.def.cost > S.energy || S.busy || S.over) return false;
  S.energy -= card.def.cost;
  S.playerHand.splice(handIndex, 1);
  card.justPlayed = true;
  S.board[lane] = card; S.selected = -1; S.stats.played++;
  sfx.play();
  S.ticker = `You present the ${card.def.name} in the ${LANES[lane].name}.`;
  applyEffect(card, lane, 'player');
  render(); burstAt(`#lane-${lane} .slot.player-slot`);
  checkEnd();
  return true;
}

/* ---------- the bell: every beast strikes across its enclosure ---------- */
async function ringBell() {
  if (S.busy || S.over || S.screen !== 'table') return;
  S.busy = true; S.selected = -1; sfx.bell();
  S.ticker = '🔔 The bell rings — every beast strikes!';
  render(); await wait(420);
  for (let lane = 0; lane < 3; lane++) {
    const mine = S.board[lane], theirs = S.rivalBoard[lane];
    if (!mine && !theirs) continue;
    const myPow = mine && !mine.stunned ? effPow(mine, lane, 'player') : 0;
    const theirPow = theirs && !theirs.stunned ? effPow(theirs, lane, 'rival') : 0;
    lunge(lane, mine, theirs);
    await wait(300);
    if (mine && myPow > 0) {
      if (theirs) {
        floatAt(`#lane-${lane} .slot.rival-slot`, `-${myPow}`);
        const overkill = Math.min(3, myPow - theirs.hp - theirs.armor); // excess tramples through (max 3)
        hurtBeast(theirs, myPow);
        if (overkill > 0) { floatAt('#rival-plate', `-${overkill} trample`, 'gold'); damageKeeper('rival', overkill); }
      } else { floatAt('#rival-plate', `-${myPow}`); damageKeeper('rival', myPow); }
      sfx.hit();
    }
    if (theirs && theirPow > 0) {
      if (mine) {
        floatAt(`#lane-${lane} .slot.player-slot`, `-${theirPow}`);
        const overkill = Math.min(3, theirPow - mine.hp - mine.armor);
        hurtBeast(mine, theirPow);
        if (overkill > 0) { floatAt('#player-plate', `-${overkill} trample`, 'gold'); damageKeeper('player', overkill); }
      } else { floatAt('#player-plate', `-${theirPow}`); damageKeeper('player', theirPow); }
      sfx.hit();
    }
    if (mine) mine.stunned = false;
    if (theirs) theirs.stunned = false;
    sweepDead(); render(); await wait(330);
    if (checkEnd()) { S.busy = false; return; }
  }
  await rivalTurn();
  if (S.over) { S.busy = false; return; }
  S.round++;
  S.maxEnergy = Math.min(10, S.round + 2); S.energy = S.maxEnergy;
  drawCards('player', S.playerHand.length <= 2 ? 2 : 1);
  S.ticker = `Round ${S.round}. The house applauds — your move, Keeper.`;
  S.busy = false; render();
}

async function rivalTurn() {
  const opp = OPPONENTS[S.oppIndex];
  drawCards('rival', 1);
  const plan = rivalPlan();
  if (!plan.length) { S.ticker = `${opp.name} bows and holds their hand.`; render(); await wait(500); return; }
  for (const { card, lane } of plan) {
    const i = S.rivalHand.indexOf(card);
    if (i < 0 || S.rivalBoard[lane]) continue;
    S.rivalHand.splice(i, 1);
    card.justPlayed = true; S.rivalBoard[lane] = card;
    S.ticker = `${opp.name} presents the ${card.def.name} in the ${LANES[lane].name}.`;
    sfx.play(); applyEffect(card, lane, 'rival');
    render(); burstAt(`#lane-${lane} .slot.rival-slot`);
    await wait(620);
    if (checkEnd()) return;
  }
}

function checkEnd() {
  if (S.over) return true;
  if (S.rivalLife <= 0) { endMatch(true); return true; }
  if (S.playerLife <= 0) { endMatch(false); return true; }
  return false;
}
function endMatch(won) {
  S.over = true;
  const opp = OPPONENTS[S.oppIndex];
  if (won) {
    S.applause += 100 + S.playerLife * 5;
    if (!S.beaten.includes(S.oppIndex)) S.beaten.push(S.oppIndex);
    sfx.win();
  } else sfx.lose();
  render(); showEnd(won, opp);
}

/* ---------- rendering ---------- */
function keeperPlate(el, name, title, life, maxLife, art, pal, extra) {
  el.innerHTML = `
    <div class="portrait" style="${artBg(pal)}">${beastArt(art, pal)}</div>
    <div>
      <div class="keeper-name">${name}</div>
      <div class="keeper-title">${title}</div>
      <div class="life-row"><span class="life-heart">♥</span><span class="life-num">${Math.max(0, life)}</span><span class="life-label">life</span></div>
      <div class="life-bar"><div class="life-fill" style="width:${Math.max(0, Math.min(100, life / maxLife * 100))}%"></div></div>
      ${extra || ''}
    </div>`;
}
function cardHTML(card, i) {
  const d = card.def, suit = SUITS[d.suit];
  const afford = d.cost <= S.energy && !S.busy && !S.over;
  return `<div class="card ${S.selected === i ? 'selected' : ''} ${afford ? '' : 'unaffordable'} ${S.dealtUids.has(card.uid) ? 'dealt' : ''}"
      data-hand="${i}" role="button" tabindex="0" aria-label="${d.name}, cost ${d.cost}, power ${d.pow}, health ${d.hp}. ${d.text}">
    <span class="key-hint">${i + 1}</span>
    <div class="card-top"><span class="cost-gear" title="Energy cost">${d.cost}</span>
      <span class="suit-chip" style="background:${suit.color}">${suit.icon} ${suit.label}</span></div>
    <div class="card-art" style="${artBg(d.pal)}">${beastArt(d.art, d.pal)}</div>
    <div class="card-name">${d.name}</div>
    <div class="card-effect">${d.text}</div>
    <div class="card-stats">
      <span class="stat pow"><small>POWER</small>${d.pow}</span>
      <span class="stat hp"><small>HEALTH</small>${d.hp}</span>
    </div></div>`;
}
function beastHTML(beast, lane, side) {
  const d = beast.def, suit = SUITS[d.suit];
  const notes = powNotes(beast, lane, side);
  return `<div class="beast ${side === 'rival' ? 'rival-beast' : ''} ${beast.justPlayed ? 'pop' : ''}" data-beast="${side}-${lane}">
    ${beast.armor > 0 ? `<span class="armor-badge" title="Shield absorbs damage first">Shield ${beast.armor}</span>` : ''}
    ${beast.stunned ? `<span class="stun-badge">STUNNED</span>` : ''}
    <div class="beast-art" style="${artBg(d.pal)}">${beastArt(d.art, d.pal)}</div>
    <div class="beast-main">
      <div class="beast-name">${d.name}</div>
      <div class="beast-sub">${suit.icon} ${suit.label}${notes ? ' · ' + notes : ''}</div>
      <div class="beast-effect">${d.text}</div>
    </div>
    <div class="beast-stats">
      <span class="stat pow"><small>POWER</small>${effPow(beast, lane, side)}</span>
      <span class="stat hp"><small>HEALTH</small>${beast.hp}</span>
    </div></div>`;
}

function render() {
  const opp = OPPONENTS[S.oppIndex];
  $('#match-meta').innerHTML =
    `Duel <b>${S.oppIndex + 1} of 6</b> · Round <b>${S.round}</b> · Applause <b>✦ ${S.applause}</b>`;
  keeperPlate($('#rival-plate'), opp.name, opp.title, S.rivalLife, S.rivalMaxLife, opp.art, opp.pal,
    `<div class="deck-note">deck ${S.rivalDeck.length} · energy ${rivalEnergyFor(S.round)}</div>`);
  keeperPlate($('#player-plate'), 'You, the Keeper', 'Challenger of the house', S.playerLife, S.playerMaxLife,
    'hare', ['#c9a227', '#f6ead2', '#5c4a12'],
    `<div class="energy-row"><span class="energy-pips">${'⚙'.repeat(Math.min(10, S.energy))}${'·'.repeat(Math.max(0, S.maxEnergy - S.energy))}</span>
     <span class="energy-num">${S.energy}/${S.maxEnergy}</span></div>
     <div class="deck-note">energy · deck ${S.playerDeck.length}</div>`);

  $('#rival-hand').innerHTML = `<span class="rival-hand-label">rival hand · face-up</span>` + S.rivalHand.map((card) => {
    const d = card.def, suit = SUITS[d.suit];
    return `<div class="mini-card" title="${d.name} — ${d.text}">
      <div class="mc-top"><span class="mc-cost">${d.cost}</span><span class="mc-suit" style="color:${suit.color}">${suit.icon}</span></div>
      <div class="mc-art" style="${artBg(d.pal)}">${beastArt(d.art, d.pal)}</div>
      <div class="mc-name">${d.name}</div>
      <div class="mc-stats"><span class="mc-pow">⚔ ${d.pow}</span><span class="mc-hp">♥ ${d.hp}</span></div></div>`;
  }).join('');

  const plan = S.over ? [] : rivalPlan();
  const rivalStrike = [0, 1, 2].reduce((sum, l) => sum + (S.rivalBoard[l] && !S.rivalBoard[l].stunned ? effPow(S.rivalBoard[l], l, 'rival') : 0), 0);
  $('#intent').innerHTML = `<div class="intent-head">⚠ ${opp.name.split(' ')[0]}’s intent</div>` + (S.over
    ? 'The duel is decided.'
    : plan.length
      ? `After the bell: play <b>${plan.map((p) => p.card.def.name).join('</b> + <b>')}</b> → ${plan.map((p) => LANES[p.lane].name.replace('Gilded ', '').replace('Glass ', '').replace('Velvet ', '')).join(', ')}.`
      : S.rivalBoard.every(Boolean)
        ? `Every enclosure is full — no new beasts. Their side strikes for <b>${rivalStrike}</b> at the bell. Stun or shield!`
        : 'Holds their hand after the bell. Strike freely!');

  $('#board').innerHTML = LANES.map((lane, i) => {
    const targetable = S.selected >= 0 && !S.board[i] && !S.busy && !S.over &&
      S.playerHand[S.selected] && S.playerHand[S.selected].def.cost <= S.energy;
    return `<div class="enclosure ${targetable ? 'targetable' : ''} ${S.laneCursor === i && S.selected >= 0 ? 'cursor' : ''}" id="lane-${i}" data-lane="${i}">
      <div class="lane-name">${lane.name}</div>
      <div class="lane-bonus">${SUITS[lane.suit].icon} ${SUITS[lane.suit].label} beasts +1 power here</div>
      <div class="slot rival-slot">${S.rivalBoard[i] ? beastHTML(S.rivalBoard[i], i, 'rival')
        : `<div class="empty-inner"><span class="slot-glyph">${lane.glyph}</span>rival side empty — strike the keeper!</div>`}</div>
      <div class="clash-line"><span>✦ VS ✦</span></div>
      <div class="slot player-slot">${S.board[i] ? beastHTML(S.board[i], i, 'player')
        : `<div class="empty-inner"><span class="slot-glyph">${lane.glyph}</span>${targetable ? 'click to present your beast here' : 'your side — empty enclosure'}</div>`}</div>
    </div>`;
  }).join('');
  // empty slots need the dashed frame class on the slot itself
  document.querySelectorAll('.slot').forEach((el) => {
    if (el.querySelector('.empty-inner')) el.classList.add('empty');
  });

  $('#ticker').textContent = S.ticker;
  $('#player-hand').innerHTML = S.playerHand.map(cardHTML).join('') ||
    '<div class="hint">Your hand is empty — ring the bell and draw.</div>';
  S.dealtUids.clear();
  S.board.concat(S.rivalBoard).forEach((b) => { if (b) b.justPlayed = false; });

  const bell = $('#btn-bell');
  bell.disabled = S.busy || S.over || S.screen !== 'table';
  $('#hint').innerHTML = S.over ? 'The house lights dim…'
    : S.busy ? 'The beasts are striking…'
    : S.selected >= 0 ? `Present <b>${S.playerHand[S.selected].def.name}</b> — click a glowing enclosure, or arrow keys + Enter.`
    : 'Pick a card (<b>1–6</b> or click), choose an enclosure, then <b>Ring the Bell</b>.';

  document.querySelectorAll('[data-hand]').forEach((el) => {
    el.addEventListener('click', () => selectCard(+el.dataset.hand));
  });
  document.querySelectorAll('.enclosure').forEach((el) => {
    el.addEventListener('click', () => {
      S.laneCursor = +el.dataset.lane;
      if (S.selected >= 0) playCard(S.selected, S.laneCursor); else render();
    });
  });
}
function selectCard(i) {
  if (S.busy || S.over) return;
  const card = S.playerHand[i];
  if (!card) return;
  if (card.def.cost > S.energy) { S.ticker = `Not enough energy for the ${card.def.name} — it costs ${card.def.cost}⚙.`; render(); return; }
  S.selected = S.selected === i ? -1 : i;
  sfx.pick(); render();
}

/* ---------- fx helpers ---------- */
function stagePoint(sel) {
  const el = document.querySelector(sel), stage = $('#stage');
  if (!el) return { x: 640, y: 400 };
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const scale = s.width / 1280;
  return { x: (r.left + r.width / 2 - s.left) / scale, y: (r.top + r.height / 2 - s.top) / scale };
}
function floatAt(sel, text, cls = '') {
  const p = stagePoint(sel), el = document.createElement('div');
  el.className = 'float-num ' + cls; el.textContent = text;
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  $('#fx').appendChild(el); setTimeout(() => el.remove(), 1100);
}
function burstAt(sel) {
  const p = stagePoint(sel);
  for (let i = 0; i < 14; i++) {
    const el = document.createElement('div');
    el.className = 'spark';
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    const ang = rnd() * Math.PI * 2, dist = 46 + rnd() * 80;
    el.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    el.style.setProperty('--dy', Math.sin(ang) * dist - 26 + 'px');
    $('#fx').appendChild(el); setTimeout(() => el.remove(), 850);
  }
}
function lunge(lane, mine, theirs) {
  const a = document.querySelector(`[data-beast="player-${lane}"]`);
  const b = document.querySelector(`[data-beast="rival-${lane}"]`);
  if (a && mine && !mine.stunned) a.classList.add('lunge-up');
  if (b && theirs && !theirs.stunned) b.classList.add('lunge-down');
  if (a && theirs && !theirs.stunned) setTimeout(() => a.classList.add('hit'), 260);
  if (b && mine && !mine.stunned) setTimeout(() => b.classList.add('hit'), 260);
}
function shakeStage() {
  const st = $('#stage');
  st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake');
}

/* ---------- overlays: title, rules, victory, defeat ---------- */
function showOverlay(html) { const o = $('#overlay'); o.innerHTML = html; o.classList.add('show'); }
function hideOverlay() { const o = $('#overlay'); o.innerHTML = ''; o.classList.remove('show'); }
function ladderHTML() {
  return `<div class="ladder"><h3>✦ The Six Curators ✦</h3><ol>${OPPONENTS.map((o, i) =>
    `<li class="${S.beaten.includes(i) ? 'done' : i === S.oppIndex ? 'next' : ''}">
       <span>${S.beaten.includes(i) ? '✓' : i + 1 + '.'} ${o.name}</span><span>♥ ${o.life}</span></li>`).join('')}</ol></div>`;
}
function showTitle() {
  S.screen = 'title';
  const fan = ['phoenix', 'peacock', 'octopus'].map((id) => {
    const keep = S.energy; S.energy = 99;
    const html = cardHTML(inst(byId[id]), 0).replace('data-hand="0"', '').replace('<span class="key-hint">1</span>', '');
    S.energy = keep; return html;
  }).join('');
  showOverlay(`<div class="scrim"></div><div class="title-wrap">
    <div class="title-left">
      <div class="eyebrow">✦ A clockwork card duel · est. 1927 ✦</div>
      <h1 class="game-title">The <span class="gilded">Gilded</span><br>Menagerie</h1>
      <p class="tagline">Six rival curators hold the wings of the great clockwork zoo.
        Win them back, one open-handed duel at a time.</p>
      <div class="howto">
        <div><b>1 · Present your beasts</b>Spend ⚙ energy (it grows each round) to play cards into the three enclosures.</div>
        <div><b>2 · Ring the bell</b>Every beast strikes across its enclosure. Empty side? The keeper takes it — and excess damage tramples through.</div>
        <div><b>3 · Read their hand</b>Duels are open-handed: the rival’s cards and intent are face-up. Answer what’s coming.</div>
        <div><b>4 · Suit &amp; resonance</b>Matching an enclosure’s suit, or a suit-mate on the board, grants +1 power each.</div>
      </div>
      <div class="title-actions">
        <button class="btn-grand" id="btn-start">${S.beaten.length ? 'Continue the Tour →' : 'Begin the Duel →'}</button>
        <button class="btn-ghost" id="btn-rules">Full Rules</button>
      </div>
      <div class="controls-line"><b>1–6</b> pick card · <b>Arrow keys</b> enclosure · <b>Enter</b> present · <b>Space</b> ring bell · <b>H</b> rules · <b>M</b> mute · <b>R</b> restart — or just click.</div>
    </div>
    <div class="title-right"><div class="fan">${fan}</div>${ladderHTML()}</div>
  </div>`);
  $('#btn-start').addEventListener('click', () => { sfx.play(); startMatch(Math.min(S.beaten.length, 5)); });
  $('#btn-rules').addEventListener('click', showRules);
}
function showRules() {
  const back = S.screen === 'title';
  showOverlay(`<div class="scrim"></div><div class="panel-wrap"><div class="panel rules-panel">
    <h2>House <span class="gilded">Rules</span></h2>
    <div class="rules-cols">
      <div>
        <p><b>The goal.</b> Reduce the rival curator’s ♥ life to zero before yours falls. Win all six duels to become Grand Curator.</p>
        <p><b>Energy.</b> You begin with 3⚙; your allowance grows by 1 each round (max 10) and refills after every bell.</p>
        <p><b>Enclosures.</b> Three lanes — Aviary, Aquarium, Conservatory — each holding one beast per side. A beast whose suit matches its enclosure strikes for <b>+1 power</b>; a second beast of the same suit anywhere on your side adds <b>+1 resonance</b>.</p>
        <p><b>The bell.</b> Ending your turn rings it: every beast deals its power across its enclosure simultaneously. An empty opposite side means the keeper takes the hit, and any damage beyond a felled beast’s health <b>tramples</b> through to its keeper.</p>
      </div>
      <div>
        <p><b>Open-handed.</b> The rival’s hand is face-up and their planned plays are announced as <b>intent</b>. Stun, block or race them accordingly.</p>
        <p><b>Effects.</b> Shield absorbs damage first. Stun silences a beast for one bell. Roars, venom, healing, card-draw and wing-powder resolve the moment a beast is presented.</p>
        <p><b>Applause.</b> ✦ points for damage, felled beasts and victories — your score across the whole tour.</p>
        <p><b>Controls.</b> Click a card, then a glowing enclosure. Keys 1–6, ←/→, Enter, Space (bell), H (rules), M (mute), R (restart).</p>
      </div>
    </div>
    <div class="title-actions"><button class="btn-grand" id="btn-close-rules">${back ? 'Back to the Foyer' : 'Back to the Duel'}</button></div>
  </div></div>`);
  $('#btn-close-rules').addEventListener('click', () => { if (back) showTitle(); else { hideOverlay(); render(); } });
}
function showEnd(won, opp) {
  const last = S.oppIndex >= OPPONENTS.length - 1;
  const next = OPPONENTS[S.oppIndex + 1];
  const stats = `
    <div class="stats-grid">
      <div class="stat-box"><div class="v">${S.round}</div><div class="k">Rounds</div></div>
      <div class="stat-box"><div class="v">${S.stats.damage}</div><div class="k">Damage dealt</div></div>
      <div class="stat-box"><div class="v">${S.stats.felled}</div><div class="k">Beasts felled</div></div>
      <div class="stat-box"><div class="v">✦ ${S.applause}</div><div class="k">Applause</div></div>
    </div>`;
  if (won) {
    showOverlay(`<div class="scrim"></div><div class="panel-wrap"><div class="panel">
      <h2>${last ? 'Grand <span class="gilded">Curator!</span>' : 'Wing <span class="gilded">Reclaimed!</span>'}</h2>
      <p class="verdict">${opp.name} bows out with ${Math.max(0, S.playerLife)}♥ of yours to spare.
        ${last ? 'Every wing of the Menagerie answers to you now. The house rises as one.' :
          `The ${['Aviary','Aquarium','Conservatory','Brassworks','Moth Hall','Grand Hall'][S.oppIndex]} is yours — but the tour goes on.`}</p>
      ${stats}
      <div class="reward-line">${last ? '🏆 The Gilded Menagerie is yours. Tour complete!' :
        `Reward: the house’s favour · Next curator: <b>${next.name}</b>, ${next.title} (♥ ${next.life})`}</div>
      <div class="title-actions">
        ${last ? '<button class="btn-grand" id="btn-again">Tour Again →</button>'
               : `<button class="btn-grand" id="btn-next">Face ${next.name.split(' ').slice(-1)[0]} →</button>`}
        <button class="btn-ghost" id="btn-foyer">Foyer</button>
      </div></div></div>`);
    const go = $('#btn-next') || $('#btn-again');
    go.addEventListener('click', () => { sfx.play(); if (last) { S.beaten = []; S.applause = 0; startMatch(0); } else startMatch(S.oppIndex + 1); });
  } else {
    showOverlay(`<div class="scrim"></div><div class="panel-wrap"><div class="panel">
      <h2>The House <span class="gilded">Prevails…</span></h2>
      <p class="verdict">${opp.name} keeps the wing — this time. “${opp.line.replace(/[“”]/g, '')}”
        Your beasts wind down in the dark, but the tour needn’t end here.</p>
      ${stats}
      <div class="reward-line">Tip: their hand is face-up. Stun the big striker, shield the lane they mean to fill, and strike empty enclosures.</div>
      <div class="title-actions">
        <button class="btn-grand" id="btn-retry">Duel ${opp.name.split(' ').slice(-1)[0]} Again →</button>
        <button class="btn-ghost" id="btn-foyer">Foyer</button>
      </div></div></div>`);
    $('#btn-retry').addEventListener('click', () => { sfx.play(); startMatch(S.oppIndex); });
  }
  $('#btn-foyer').addEventListener('click', showTitle);
}

/* ---------- input ---------- */
$('#btn-bell').addEventListener('click', ringBell);
$('#btn-help').addEventListener('click', showRules);
$('#btn-restart').addEventListener('click', () => { if (S.screen === 'table') startMatch(S.oppIndex); });
$('#btn-sound').addEventListener('click', toggleMute);
function toggleMute() {
  muted = !muted;
  $('#btn-sound').textContent = muted ? '♪ Sound off' : '♪ Sound on';
  if (!muted) sfx.pick();
}
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { toggleMute(); return; }
  if (k === 'h') { showRules(); return; }
  if (S.screen !== 'table') {
    if (k === 'enter' || k === ' ') { e.preventDefault(); const b = document.querySelector('.btn-grand'); if (b) b.click(); }
    return;
  }
  if (S.over) {
    if (k === 'enter' || k === ' ') { e.preventDefault(); const b = document.querySelector('.btn-grand'); if (b) b.click(); }
    return;
  }
  if (k >= '1' && k <= '6') selectCard(+k - 1);
  else if (k === 'arrowleft') { S.laneCursor = (S.laneCursor + 2) % 3; render(); }
  else if (k === 'arrowright') { S.laneCursor = (S.laneCursor + 1) % 3; render(); }
  else if (k === 'enter' && S.selected >= 0) playCard(S.selected, S.laneCursor);
  else if (k === ' ') { e.preventDefault(); ringBell(); }
  else if (k === 'r') startMatch(S.oppIndex);
  else if (k === 'escape') { S.selected = -1; render(); }
});

/* ---------- fit the 1280×800 stage to any window ---------- */
function fit() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  $('#stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fit); fit();

/* ---------- curated deterministic states for screenshots (?shot=…) ---------- */
function shotState(kind) {
  document.body.classList.add('shot');
  startMatch(2); // Madame Vellum, the Velvet Registrar
  S.round = 4; S.maxEnergy = 6; S.energy = 6;
  S.playerLife = 14; S.rivalLife = 11; S.applause = 340;
  S.stats = { played: 6, damage: 9, felled: 3, lost: 2 };
  const put = (board, lane, id, hp, armor = 0) => {
    const b = inst(byId[id]); b.hp = hp; b.armor = armor; board[lane] = b; return b;
  };
  put(S.board, 0, 'peacock', 4, 2);            // brass, shielded, facing the crane
  put(S.rivalBoard, 0, 'crane', 3);
  put(S.board, 1, 'fox', 2);                   // velvet fox vs glass tortoise
  put(S.rivalBoard, 1, 'tortoise', 5, 3);
  put(S.rivalBoard, 2, 'amethyst', 2);         // moth alone in the conservatory…
  S.playerHand = ['crane', 'octopus', 'hare', 'stag', 'phoenix'].map((id) => { const c = inst(byId[id]); c.owner = 'player'; return c; });
  S.rivalHand = ['serpent', 'owl', 'bear', 'moth'].map((id) => { const c = inst(byId[id]); c.owner = 'rival'; return c; });
  S.playerDeck = buildDeck(PLAYER_DECK.slice(0, 13));
  S.rivalDeck = buildDeck(OPPONENTS[2].pool.concat(OPPONENTS[2].pool).slice(0, 15));
  S.ticker = 'Round 4 — Madame Vellum’s moth stands alone in the Conservatory. Answer it!';
  S.selected = 0; S.laneCursor = 2;            // Scarlet Crane picked, Conservatory glowing
  render();
  if (kind === 'win') {
    S.rivalLife = 0; S.playerLife = 9; S.round = 7; S.applause = 685;
    S.stats = { played: 11, damage: 20, felled: 6, lost: 3 };
    S.selected = -1; S.over = true; S.beaten = [0, 1, 2];
    render(); showEnd(true, OPPONENTS[2]);
  } else if (kind === 'loss') {
    S.playerLife = 0; S.rivalLife = 6; S.round = 8; S.applause = 410;
    S.stats = { played: 12, damage: 14, felled: 4, lost: 7 };
    S.selected = -1; S.over = true; S.beaten = [0, 1];
    render(); showEnd(false, OPPONENTS[2]);
  }
}

if (SHOT === 'title') { document.body.classList.add('shot'); startMatch(0); S.screen = 'title'; render(); showTitle(); }
else if (SHOT === 'table' || SHOT === 'win' || SHOT === 'loss') shotState(SHOT);
else { startMatch(0); S.screen = 'title'; render(); showTitle(); }
