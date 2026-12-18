'use strict';
/* FUSE OR DIE — merge pairs, evolve monsters, slay the Hollow King.
   One hook, executed deep: two identical monsters fuse into the next tier.
   Bosses telegraph every move. No assets, no network: SVG art + WebAudio. */

// ---------- seeded rng (screenshot states are reproducible) ----------
const params = new URLSearchParams(location.search);
let rngState = (parseInt(params.get('seed') || '0', 10) || (Date.now() % 2147483647)) >>> 0;
function rnd() { // mulberry32
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (n) => Math.floor(rnd() * n);
const pick = (a) => a[ri(a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- species ----------
const SPECIES = {
  ember: { names: ['Ember Imp', 'Ember Brute', 'Ember Tyrant'], atk: [3, 7, 15], hp: [2, 5, 10],
    c1: '#e0522d', c2: '#7c1d0e', edge: '#ffb59d', body: '#ff7a45', dark: '#8a2408',
    kw: (t) => `BURN ${[1, 2, 4][t - 1]}: boss smoulders` },
  frost: { names: ['Frost Sprite', 'Frost Warden', 'Frost Monarch'], atk: [2, 5, 11], hp: [3, 6, 12],
    c1: '#2d7fe0', c2: '#123a7c', edge: '#a8d8ff', body: '#7cc4ff', dark: '#164a8a',
    kw: (t) => `CHILL ${[1, 2, 4][t - 1]}: boss hits land softer` },
  thorn: { names: ['Thorn Pup', 'Thorn Hound', 'Thorn Elder'], atk: [2, 4, 9], hp: [4, 9, 16],
    c1: '#35a852', c2: '#14532d', edge: '#a7e8b8', body: '#5fce7e', dark: '#14532d',
    kw: (t) => `MEND ${[1, 3, 6][t - 1]}: heals you every turn` },
  volt: { names: ['Volt Eel', 'Volt Serpent', 'Volt Leviathan'], atk: [3, 6, 13], hp: [2, 4, 9],
    c1: '#c9a227', c2: '#6e5200', edge: '#ffe27a', body: '#ffd75e', dark: '#7a5c00',
    kw: (t) => ['SPARK: +1 energy on summon', 'SPARK: +1 energy, draw 1', 'SPARK: +2 energy, draw 1'][t - 1] },
  stone: { names: ['Stone Pup', 'Stone Golem', 'Stone Titan'], atk: [1, 3, 7], hp: [7, 15, 28],
    c1: '#7d7468', c2: '#3d372f', edge: '#d6cbb8', body: '#a89a86', dark: '#4a4238',
    kw: (t) => `GUARD ${[1, 2, 4][t - 1]}: shields you, soaks hits` },
};
const SP_KEYS = Object.keys(SPECIES);
const BURN = [1, 2, 4], CHILL = [1, 2, 4], MEND = [1, 3, 6], GUARD = [1, 2, 4];

// ---------- bosses: five floors, intent cycles telegraphed, never hidden ----------
// HP tuned so an evolving board needs roughly three turns per floor.
const ENEMIES = [
  { name: 'Gloom Rat', kind: 'rat', hp: 22, body: '#8d7fb8', dark: '#4a3d75',
    intents: [{ k: 'you', n: 4 }, { k: 'beast', n: 5 }, { k: 'you', n: 5 }] },
  { name: 'Hex Toad', kind: 'toad', hp: 38, body: '#5fae6e', dark: '#245c33',
    intents: [{ k: 'beast', n: 6 }, { k: 'shield', n: 7 }, { k: 'you', n: 7 }, { k: 'you', n: 9 }] },
  { name: 'Iron Boar', kind: 'boar', hp: 54, body: '#b07a5a', dark: '#5e3a24',
    intents: [{ k: 'you', n: 8 }, { k: 'charge', n: 5 }, { k: 'beast', n: 10 }, { k: 'you', n: 10 }] },
  { name: 'Mirror Witch', kind: 'witch', hp: 70, body: '#c06bb8', dark: '#5e2a63',
    intents: [{ k: 'shield', n: 9 }, { k: 'you', n: 9 }, { k: 'beast', n: 11 }, { k: 'heal', n: 7 }, { k: 'you', n: 12 }] },
  { name: 'THE HOLLOW KING', kind: 'king', hp: 94, body: '#5a6bb0', dark: '#232c52',
    intents: [{ k: 'you', n: 11 }, { k: 'charge', n: 6 }, { k: 'beast', n: 13 }, { k: 'shield', n: 11 }, { k: 'you', n: 15 }] },
];

// ---------- state ----------
let uid = 1;
const mkCard = (sp, tier) => ({ id: uid++, sp, tier, hp: SPECIES[sp].hp[tier - 1], maxHp: SPECIES[sp].hp[tier - 1] });
const S = {};
function resetRun() {
  S.runId = (S.runId || 0) + 1;
  S.screen = 'title'; S.floor = 1; S.hp = 30; S.maxHp = 30;
  S.energy = 3; S.maxEnergy = 3; S.score = 0; S.turn = 1;
  S.deck = shuffle(['ember', 'ember', 'ember', 'frost', 'frost', 'frost',
    'thorn', 'thorn', 'volt', 'volt', 'stone', 'stone'].map((sp) => mkCard(sp, 1)));
  S.hand = []; S.discard = []; S.board = [null, null, null];
  S.burn = 0; S.charge = 0; S.busy = false; S.draft = null;
  S.lastSummon = 0; S.fusedId = 0;
  startFloor(1);
  draw(5);
}
function startFloor(f) {
  const e = ENEMIES[f - 1];
  S.floor = f;
  S.enemy = { ...e, hp: e.hp, maxHp: e.hp, shield: 0, intentIdx: 0 };
  S.burn = 0; S.charge = 0; S.energy = S.maxEnergy; S.turn = 1;
  S.board.forEach((c) => { if (c) c.hp = c.maxHp; }); // survivors heal on the stairs
}
function draw(n) {
  for (let i = 0; i < n; i++) {
    if (S.hand.length >= 7) return;
    if (!S.deck.length) { S.deck = shuffle(S.discard); S.discard = []; }
    if (!S.deck.length) return;
    S.hand.push(S.deck.pop());
  }
}

// ---------- derived numbers ----------
const boardBeasts = () => S.board.filter(Boolean);
const chillTotal = () => boardBeasts().filter((c) => c.sp === 'frost').reduce((s, c) => s + CHILL[c.tier - 1], 0);
const guardTotal = () => boardBeasts().filter((c) => c.sp === 'stone').reduce((s, c) => s + GUARD[c.tier - 1], 0);
function intentNow() {
  const base = S.enemy.intents[S.enemy.intentIdx % S.enemy.intents.length];
  const n = base.n + ((base.k === 'you' || base.k === 'beast') ? S.charge : 0);
  return { k: base.k, n };
}
function softened(n, target) {
  let d = n - chillTotal() - (target === 'you' ? guardTotal() : 0);
  return Math.max(1, d);
}

// ---------- art (inline SVG, no assets) ----------
function eyes(x1, x2, y, r, angry) {
  const brow = angry ? `<path d="M${x1 - r - 2} ${y - r - 5} L${x1 + r + 2} ${y - r - 1} M${x2 + r + 2} ${y - r - 5} L${x2 - r - 2} ${y - r - 1}" stroke="#1a1030" stroke-width="3" stroke-linecap="round"/>` : '';
  return `${brow}<circle cx="${x1}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#fff"/>
    <circle cx="${x1}" cy="${y + 1}" r="${r * 0.52}" fill="#1a1030"/><circle cx="${x2}" cy="${y + 1}" r="${r * 0.52}" fill="#1a1030"/>`;
}
function crown(x, y, s) {
  return `<path d="M${x - 16 * s} ${y} L${x - 16 * s} ${y - 13 * s} L${x - 6 * s} ${y - 5 * s} L${x} ${y - 17 * s} L${x + 6 * s} ${y - 5 * s} L${x + 16 * s} ${y - 13 * s} L${x + 16 * s} ${y} Z"
    fill="#ffd75e" stroke="#8a5f00" stroke-width="2" stroke-linejoin="round"/>`;
}
function beastArt(sp, tier) {
  const d = SPECIES[sp], b = d.body, dk = d.dark, s = 0.82 + tier * 0.14;
  let inner = '';
  if (sp === 'ember') inner = `
    <path d="M18 26 Q6 8 20 2 Q22 16 30 20 Z" fill="${dk}"/><path d="M82 26 Q94 8 80 2 Q78 16 70 20 Z" fill="${dk}"/>
    <ellipse cx="50" cy="46" rx="30" ry="27" fill="${b}"/>
    <path d="M50 14 Q58 26 50 34 Q42 26 50 14Z" fill="#ffe27a"/>
    ${eyes(39, 61, 44, 6, tier > 1)}
    <path d="M40 60 Q50 67 60 60" stroke="#1a1030" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M44 62 L47 69 L50 62 M52 62 L55 69 L58 62" fill="#fff"/>`;
  else if (sp === 'frost') inner = `
    <path d="M24 40 Q2 26 8 8 Q26 16 32 32Z" fill="#cfeaff" opacity=".9"/>
    <path d="M76 40 Q98 26 92 8 Q74 16 68 32Z" fill="#cfeaff" opacity=".9"/>
    <path d="M50 6 L74 40 L50 76 L26 40Z" fill="${b}" stroke="${dk}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M50 6 L50 76 M26 40 L74 40" stroke="#eaf6ff" stroke-width="2" opacity=".65"/>
    ${eyes(42, 58, 40, 5, false)}
    <circle cx="50" cy="54" r="3.4" fill="#164a8a"/>`;
  else if (sp === 'thorn') inner = `
    <path d="M24 30 L16 6 L38 18Z" fill="${dk}"/><path d="M76 30 L84 6 L62 18Z" fill="${dk}"/>
    <ellipse cx="50" cy="47" rx="31" ry="27" fill="${b}"/>
    <path d="M50 20 Q50 6 64 4 Q64 18 50 20Z" fill="#2f9e57" stroke="${dk}" stroke-width="2"/>
    ${eyes(39, 61, 44, 6, false)}
    <ellipse cx="50" cy="58" rx="7" ry="5" fill="${dk}"/>
    <path d="M50 63 Q50 68 44 68 M50 63 Q50 68 56 68" stroke="#1a1030" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  else if (sp === 'volt') inner = `
    <path d="M20 66 Q34 30 52 44 Q70 58 82 26" stroke="${b}" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M20 66 Q34 30 52 44 Q70 58 82 26" stroke="${dk}" stroke-width="17" fill="none" stroke-linecap="round" stroke-dasharray="3 15" opacity=".55"/>
    <path d="M84 12 L74 30 L84 28 L76 44 L94 24 L84 26Z" fill="#fff3cf" stroke="#c9a227" stroke-width="2" stroke-linejoin="round"/>
    ${eyes(76, 90, 34, 4.6, tier > 1)}`;
  else inner = `
    <rect x="22" y="18" width="56" height="54" rx="13" fill="${b}" stroke="${dk}" stroke-width="3"/>
    <path d="M22 38 L78 38 M40 18 L40 38 M62 38 L62 72 M30 56 L62 56" stroke="${dk}" stroke-width="2.4" opacity=".6"/>
    <path d="M30 22 Q40 12 52 18 Q44 26 30 22Z" fill="#5fce7e"/>
    ${eyes(40, 60, 47, 5.4, tier > 1)}
    <rect x="42" y="60" width="16" height="4.6" rx="2" fill="#1a1030"/>`;
  return `<svg viewBox="0 0 100 82" aria-hidden="true"><g transform="translate(50 42) scale(${s}) translate(-50 -42)">${inner}</g>${tier === 3 ? crown(50, 12, 0.95) : ''}</svg>`;
}
function bossArt(kind, body, dark) {
  let inner = `<ellipse cx="60" cy="66" rx="40" ry="36" fill="${body}"/>`;
  if (kind === 'rat') inner += `
    <circle cx="32" cy="34" r="14" fill="${body}"/><circle cx="88" cy="34" r="14" fill="${body}"/>
    <circle cx="32" cy="34" r="7" fill="#ffb3c8"/><circle cx="88" cy="34" r="7" fill="#ffb3c8"/>
    <path d="M96 92 Q118 96 114 78" stroke="#ffb3c8" stroke-width="6" fill="none" stroke-linecap="round"/>
    ${eyes(46, 74, 60, 7, true)}<ellipse cx="60" cy="80" rx="8" ry="6" fill="#ff8fab"/>
    <rect x="55" y="88" width="10" height="11" rx="2" fill="#fff"/>`;
  else if (kind === 'toad') inner += `
    <circle cx="38" cy="38" r="13" fill="${body}"/><circle cx="82" cy="38" r="13" fill="${body}"/>
    ${eyes(38, 82, 38, 7, false)}
    <path d="M34 82 Q60 96 86 82" stroke="#1a1030" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="30" cy="66" r="5" fill="${dark}" opacity=".6"/><circle cx="92" cy="60" r="6" fill="${dark}" opacity=".6"/>
    <path d="M60 14 L66 28 L60 24 L54 28Z" fill="#ffd75e"/>`;
  else if (kind === 'boar') inner += `
    <path d="M28 36 L20 14 L42 26Z" fill="${dark}"/><path d="M92 36 L100 14 L78 26Z" fill="${dark}"/>
    ${eyes(45, 75, 56, 6.4, true)}
    <ellipse cx="60" cy="80" rx="17" ry="12" fill="#e8a2a2"/>
    <circle cx="53" cy="80" r="3.4" fill="#7c2d2d"/><circle cx="67" cy="80" r="3.4" fill="#7c2d2d"/>
    <path d="M38 88 Q30 74 40 68 Q40 82 46 88Z" fill="#fff"/><path d="M82 88 Q90 74 80 68 Q80 82 74 88Z" fill="#fff"/>`;
  else if (kind === 'witch') inner += `
    <path d="M60 2 L86 52 L34 52Z" fill="${dark}"/><ellipse cx="60" cy="54" rx="42" ry="9" fill="${dark}"/>
    <circle cx="60" cy="30" r="6" fill="#ffd75e"/>
    ${eyes(47, 73, 70, 6, true)}
    <path d="M48 90 Q60 84 72 90" stroke="#1a1030" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <circle cx="26" cy="84" r="9" fill="#9be1ff" opacity=".85"/><circle cx="94" cy="84" r="9" fill="#ffb3e2" opacity=".85"/>`;
  else inner += `
    ${crown(60, 34, 1.7)}
    <ellipse cx="60" cy="70" rx="34" ry="32" fill="${body}"/>
    <circle cx="47" cy="64" r="7" fill="#0b0f26"/><circle cx="73" cy="64" r="7" fill="#0b0f26"/>
    <circle cx="47" cy="64" r="2.6" fill="#7cc4ff"/><circle cx="73" cy="64" r="2.6" fill="#7cc4ff"/>
    <path d="M44 90 L52 82 L60 90 L68 82 L76 90" stroke="#0b0f26" stroke-width="4" fill="none" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 120 112" aria-hidden="true">${inner}</svg>`;
}

// ---------- sound (synthesized, no files) ----------
let actx = null, muted = false;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* silent */ } }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(f, dur, type, vol, slideTo, delay) {
  if (muted || !audio()) return;
  const t = actx.currentTime + (delay || 0);
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol || 0.14, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
}
const sfx = {
  click: () => tone(620, 0.07, 'triangle', 0.1),
  summon: () => { tone(300, 0.16, 'triangle', 0.16, 620); tone(900, 0.1, 'sine', 0.08, 1200, 0.05); },
  fuse: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, null, i * 0.07)),
  hit: () => { tone(160, 0.16, 'square', 0.13, 60); tone(90, 0.2, 'sine', 0.2, 45); },
  hurt: () => tone(220, 0.28, 'sawtooth', 0.13, 90),
  shield: () => tone(440, 0.2, 'sine', 0.12, 660),
  heal: () => [392, 523, 659].forEach((f, i) => tone(f, 0.2, 'sine', 0.11, null, i * 0.08)),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.15, null, i * 0.17)),
};

// ---------- fx ----------
function centre(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function floatNum(el, text, cls) {
  if (!el) return;
  const c = centre(el), d = document.createElement('div');
  d.className = 'float-num ' + (cls || 'dmg'); d.textContent = text;
  d.style.left = c.x + 'px'; d.style.top = c.y + 'px';
  $('fx-layer').appendChild(d); setTimeout(() => d.remove(), 1050);
}
function burst(el, color, n) {
  if (!el) return;
  const c = centre(el);
  for (let i = 0; i < (n || 16); i++) {
    const s = document.createElement('div'), a = (i / (n || 16)) * Math.PI * 2 + rnd() * 0.4;
    const dist = 46 + rnd() * 60;
    s.className = 'spark'; s.style.background = color;
    s.style.left = c.x + 'px'; s.style.top = c.y + 'px';
    s.style.setProperty('--dx', Math.cos(a) * dist + 'px');
    s.style.setProperty('--dy', Math.sin(a) * dist + 'px');
    $('fx-layer').appendChild(s); setTimeout(() => s.remove(), 700);
  }
}
function banner(text) {
  const d = document.createElement('div');
  d.className = 'banner-pop'; d.textContent = text;
  $('fx-layer').appendChild(d); setTimeout(() => d.remove(), 1200);
}

// ---------- rendering ----------
function cardHTML(c, opts) {
  const d = SPECIES[c.sp], o = opts || {};
  const stars = '★'.repeat(c.tier) + '☆'.repeat(3 - c.tier);
  return `<div class="card tier${c.tier}${o.cls ? ' ' + o.cls : ''}" data-id="${c.id}"
      style="--c1:${d.c1};--c2:${d.c2};--edge:${d.edge}" ${o.i !== undefined ? `data-i="${o.i}"` : ''}>
    ${o.cost ? `<div class="cost" title="Energy cost">${c.tier}</div>` : ''}
    ${o.key ? `<div class="key-hint">${o.key}</div>` : ''}
    <div class="cname">${d.names[c.tier - 1]}</div>
    <div class="stars">${stars}</div>
    <div class="art">${beastArt(c.sp, c.tier)}</div>
    <div class="kw">${d.kw(c.tier)}</div>
    <div class="stats"><span class="stat atk" title="Attack">⚔ ${d.atk[c.tier - 1]}</span>
      <span class="stat hp${c.hp < c.maxHp ? ' hurt' : ''}" title="Health">♥ ${c.hp}</span></div>
    ${o.fuse ? `<button class="fuse-btn" type="button" data-fuse="${o.i}">FUSE ▲ FREE</button>` : ''}
  </div>`;
}
function pairIndices() {
  const seen = {}, paired = new Set();
  S.hand.forEach((c, i) => {
    if (c.tier >= 3) return;
    const k = c.sp + ':' + c.tier;
    if (seen[k] !== undefined) { paired.add(seen[k]); paired.add(i); }
    else seen[k] = i;
  });
  return paired;
}
function intentText() {
  const it = intentNow();
  if (it.k === 'you') {
    const soft = softened(it.n, 'you');
    return { cls: '', html: `⚠ WILL HIT YOU FOR ${it.n}` + (soft < it.n ? ` <span class="chill-note">(softened to ${soft})</span>` : '') };
  }
  if (it.k === 'beast') {
    const soft = softened(it.n, 'beast');
    return { cls: '', html: `⚠ WILL SMASH A BEAST FOR ${it.n}` + (soft < it.n ? ` <span class="chill-note">(softened to ${soft})</span>` : '') };
  }
  if (it.k === 'shield') return { cls: 'calm', html: `🛡 WILL SHIELD +${it.n}` };
  if (it.k === 'heal') return { cls: 'calm', html: `✚ WILL HEAL ${it.n}` };
  return { cls: '', html: `🔥 CHARGING… next hit +${it.n}` };
}
function render() {
  // ladder
  $('ladder').innerHTML = ENEMIES.map((e, i) =>
    `<div class="rung ${i + 1 < S.floor ? 'done' : i + 1 === S.floor ? 'now' : ''}" title="${e.name}">${i + 1 < S.floor ? '✓' : i + 1}</div>`).join('');
  // boss
  $('boss-art').innerHTML = bossArt(S.enemy.kind, S.enemy.body, S.enemy.dark);
  $('boss-name').textContent = S.enemy.name;
  $('boss-sub').textContent = `Floor ${S.floor} of 5 · Turn ${S.turn}` + (S.burn ? ` · 🔥 burning ${S.burn}/turn` : '');
  $('boss-hp-fill').style.width = Math.max(0, S.enemy.hp / S.enemy.maxHp * 100) + '%';
  $('boss-hp-num').textContent = `${Math.max(0, S.enemy.hp)} / ${S.enemy.maxHp} HP`;
  const sh = $('boss-shield');
  sh.classList.toggle('hidden', !S.enemy.shield);
  sh.textContent = `🛡 ${S.enemy.shield}`;
  const it = intentText();
  $('intent').className = it.cls; $('intent').innerHTML = it.html;
  // board
  $('board').innerHTML = S.board.map((c, i) => c
    ? `<div class="slot" data-slot="${i}">${cardHTML(c, { cls: c.id === S.lastSummon ? 'summoned' : '' })}</div>`
    : `<div class="slot" data-slot="${i}"><div class="slot-hint">EMPTY<br>SLOT</div></div>`).join('');
  S.lastSummon = 0;
  // player bar
  $('you-hp-fill').style.width = Math.max(0, S.hp / S.maxHp * 100) + '%';
  $('you-hp-num').textContent = `${Math.max(0, S.hp)} / ${S.maxHp} HP`;
  $('energy').innerHTML = '<span id="energy-label">ENERGY</span>' +
    Array.from({ length: Math.max(S.maxEnergy, S.energy) }, (_, i) =>
      `<div class="orb${i < S.energy ? '' : ' spent'}"></div>`).join('');
  $('deck-count').textContent = `Deck ${S.deck.length} · Discard ${S.discard.length}`;
  $('score').textContent = S.score;
  // hand
  const paired = pairIndices();
  const slotFree = S.board.some((c) => !c);
  $('hand').innerHTML = S.hand.map((c, i) => cardHTML(c, {
    i, cost: true, key: i + 1, fuse: paired.has(i),
    cls: [paired.has(i) ? 'paired' : '', (c.tier > S.energy && !paired.has(i)) ? 'unaffordable' : '',
      c.id === S.fusedId ? 'fused-in' : ''].join(' '),
  })).join('') || '<div class="dim" style="font-weight:800;padding-bottom:70px">Hand empty — end the turn to draw.</div>';
  S.fusedId = 0;
  // prompt + end button
  const p = $('prompt');
  if (S.screen !== 'play') p.textContent = 'Merge pairs. Evolve monsters. Slay the Hollow King.';
  else if (!slotFree && S.hand.some((c) => c.tier < 3 && S.board.some((b) => b && b.sp === c.sp && b.tier === c.tier)))
    p.textContent = 'Board full — click a hand card that matches a beast to evolve it in place, free!';
  else if (paired.size) p.textContent = '✨ A pair is glowing! Hit FUSE — free, draws a card, and the evolution is far stronger.';
  else if (!boardBeasts().length) p.textContent = '① Click a card to summon a beast (cost = its tier). Then END TURN and it attacks.';
  else if (slotFree && S.hand.some((c) => c.tier <= S.energy)) p.textContent = 'Summon more beasts, fuse a pair, or END TURN and watch them bite.';
  else p.textContent = 'END TURN — your beasts attack, then the boss does exactly what the banner says.';
  $('btn-end').disabled = S.busy || S.screen !== 'play';
}

// ---------- overlays ----------
function showOverlay(html) { $('overlay-card').innerHTML = html; $('overlay').classList.remove('hidden'); }
function hideOverlay() { $('overlay').classList.add('hidden'); }
function showTitle() {
  S.screen = 'title'; render();
  showOverlay(`
    <h1>FUSE <span class="or">or</span> DIE</h1>
    <p>Summon little monsters. When you hold <b>two of the same</b>, smash them together —
       they <b>fuse</b> into a bigger evolution with a real ability. The boss shows you
       exactly what it will do next. Five floors. One Hollow King.</p>
    <div class="rules-row">
      <div class="rule-chip"><span class="big">① SUMMON</span>Click a card. Cost = tier. 3 energy a turn.</div>
      <div class="rule-chip"><span class="big">② FUSE PAIRS</span>Glowing pair? Hit FUSE. Free, draws a card.</div>
      <div class="rule-chip"><span class="big">③ END TURN</span>Beasts attack. Boss does what the banner says.</div>
    </div>
    <button class="big-btn" id="ov-play" type="button">▶ PLAY</button>
    <div class="keys-line">Keys: 1–7 summon · F fuse · Space end turn · H help · M mute · R restart</div>`);
  $('ov-play').onclick = () => { audio(); sfx.summon(); S.screen = 'play'; hideOverlay(); banner('FLOOR 1'); render(); };
}
function showHelp() {
  const back = S.screen;
  showOverlay(`
    <h2>How to play</h2>
    <div class="help-list">
      <p>• <b>Summon:</b> click a hand card (or press 1–7). Tier I costs 1 energy, II costs 2, III costs 3. Three board slots.</p>
      <p>• <b>Fuse:</b> two identical monsters in hand glow gold. Hit <b>FUSE</b> (or F) — free, draws a card, and the next tier is far stronger than both halves. Fuse again for a crowned Tier III.</p>
      <p>• <b>Species:</b> Ember <b>burns</b>, Frost <b>chills</b> boss hits softer, Thorn <b>mends</b> you, Volt <b>sparks</b> energy and draws, Stone <b>guards</b> you and soaks beast hits.</p>
      <p>• <b>Boss:</b> the banner is a promise — it will do exactly that after your beasts attack. Plan around it.</p>
      <p>• <b>Climb:</b> kill the boss, draft 1 of 3 rewards, beasts heal on the stairs. Beat floor 5 to win.</p>
    </div>
    <button class="big-btn" id="ov-close" type="button">GOT IT</button>`);
  $('ov-close').onclick = () => { sfx.click(); if (back === 'title') showTitle(); else { hideOverlay(); render(); } };
}
function showDraft() {
  S.screen = 'draft';
  const sp2 = pick(SP_KEYS), spPair = pick(SP_KEYS);
  S.draft = [
    { kind: 'card', card: mkCard(sp2, 2), note: `A ready-made Tier II joins your hand` },
    { kind: 'pair', sp: spPair, note: `A matching pair — fuse them at once!` },
    { kind: 'heal', note: `Heal 10 and gain +2 max HP` },
  ];
  const optHTML = S.draft.map((d, i) => {
    if (d.kind === 'card') return `<div class="draft-opt" data-choice="${i}">${cardHTML(d.card, {})}<div class="draft-note">${d.note}</div></div>`;
    if (d.kind === 'pair') return `<div class="draft-opt" data-choice="${i}">${cardHTML(mkCard(d.sp, 1), {})}<div class="draft-note">×2 ${SPECIES[d.sp].names[0]} — ${d.note}</div></div>`;
    return `<div class="draft-opt" data-choice="${i}"><div class="heal-opt"><div class="plus">+10</div><div class="hname">SECOND WIND</div><div>♥ heal · +2 max HP</div></div><div class="draft-note">${d.note}</div></div>`;
  }).join('');
  showOverlay(`
    <h2>Floor ${S.floor} cleared!</h2>
    <p>Your beasts heal on the stairs. <b>Draft one reward</b> before floor ${S.floor + 1} — ${ENEMIES[S.floor].name} is waiting.</p>
    <div class="draft-row">${optHTML}</div>`);
  render();
  document.querySelectorAll('.draft-opt').forEach((el) => {
    el.onclick = () => chooseDraft(parseInt(el.dataset.choice, 10));
  });
}
function chooseDraft(i) {
  if (S.screen !== 'draft' || !S.draft || !S.draft[i]) return; // double-click guard
  const d = S.draft[i]; audio();
  if (d.kind === 'card') { (S.hand.length < 7 ? S.hand : S.deck).push(d.card); sfx.summon(); }
  if (d.kind === 'pair') { [mkCard(d.sp, 1), mkCard(d.sp, 1)].forEach((c) => (S.hand.length < 7 ? S.hand : S.deck).push(c)); sfx.fuse(); }
  if (d.kind === 'heal') { S.maxHp += 2; S.hp = Math.min(S.maxHp, S.hp + 10); sfx.heal(); }
  startFloor(S.floor + 1);
  draw(Math.max(0, 5 - S.hand.length));
  S.screen = 'play'; hideOverlay(); banner('FLOOR ' + S.floor); render();
}
function showEnd(won) {
  S.screen = won ? 'win' : 'loss';
  if (won) sfx.win(); else sfx.lose();
  showOverlay(won ? `
    <h1>👑 KING SLAIN!</h1>
    <p>The Hollow King crumbles, and your crowned monsters roar at the empty tower.
       Final score <b>${S.score}</b> · HP left <b>${Math.max(0, S.hp)}/${S.maxHp}</b>.</p>
    <button class="big-btn" id="ov-again" type="button">▶ PLAY AGAIN</button>`
  : `
    <h1>💀 THE TOWER KEEPS YOU</h1>
    <p>${S.enemy.name} got you on floor ${S.floor}. Score <b>${S.score}</b>.
       Next time: fuse earlier, chill the big hits, and never trust a charging boar.</p>
    <button class="big-btn" id="ov-again" type="button">▶ TRY AGAIN</button>`);
  render();
  $('ov-again').onclick = () => { audio(); resetRun(); S.screen = 'play'; hideOverlay(); banner('FLOOR 1'); render(); };
}

// ---------- actions ----------
function summon(i) {
  if (S.busy || S.screen !== 'play') return;
  const c = S.hand[i]; if (!c) return;
  const slot = S.board.indexOf(null);
  if (slot < 0) {
    // Board full: a matching hand card evolves that beast in place instead.
    const bs = S.board.findIndex((b) => b && b.sp === c.sp && b.tier === c.tier && c.tier < 3);
    if (bs < 0) { floatNum($('board'), 'BOARD FULL — fuse a pair!', 'info'); return; }
    audio();
    const old = S.board[bs];
    const evolved = mkCard(c.sp, c.tier + 1);
    evolved.hp = Math.min(evolved.maxHp, old.hp + (evolved.maxHp - old.maxHp));
    S.board[bs] = evolved; S.lastSummon = evolved.id; S.score += 15;
    S.hand.splice(i, 1);
    draw(1);
    sfx.fuse(); render();
    burst(document.querySelector(`#board [data-id="${evolved.id}"]`), '#ffd75e', 26);
    banner(evolved.tier === 3 ? '👑 TIER III!' : 'EVOLVED! TIER ' + ['I', 'II', 'III'][evolved.tier - 1]);
    return;
  }
  if (c.tier > S.energy) { floatNum($('hand').children[i], 'NEED ENERGY', 'info'); sfx.hurt(); return; }
  audio();
  S.energy -= c.tier;
  S.hand.splice(i, 1);
  S.board[slot] = c; S.lastSummon = c.id;
  sfx.summon(); render();
  burst(document.querySelector(`#board [data-id="${c.id}"]`), SPECIES[c.sp].body, 10);
  if (c.sp === 'volt') {
    const gain = c.tier === 3 ? 2 : 1;
    S.energy += gain;
    if (c.tier >= 2) draw(1);
    floatNum(document.querySelector(`#board [data-id="${c.id}"]`), `+${gain} ENERGY`, 'info');
    render();
  }
}
function fuse(i) {
  if (S.busy || S.screen !== 'play') return;
  const c = S.hand[i]; if (!c || c.tier >= 3) return;
  const j = S.hand.findIndex((x, k) => k !== i && x.sp === c.sp && x.tier === c.tier);
  if (j < 0) return;
  audio();
  const el = $('hand').children[i];
  const evolved = mkCard(c.sp, c.tier + 1);
  S.hand = S.hand.filter((_, k) => k !== i && k !== j);
  S.hand.splice(Math.min(i, j), 0, evolved);
  S.fusedId = evolved.id; S.score += 15;
  draw(1);
  sfx.fuse(); render();
  burst(document.querySelector(`#hand [data-id="${evolved.id}"]`), '#ffd75e', 26);
  banner(evolved.tier === 3 ? '👑 TIER III!' : 'FUSED! TIER ' + ['I', 'II', 'III'][evolved.tier - 1]);
  if (el) { /* position already used via evolved card */ }
}
function damageBoss(n, fromEl) {
  const absorbed = Math.min(S.enemy.shield, n);
  S.enemy.shield -= absorbed;
  const dealt = n - absorbed;
  S.enemy.hp -= dealt;
  S.score += n;
  const bc = $('boss-card');
  bc.classList.remove('hit'); void bc.offsetWidth; bc.classList.add('hit');
  floatNum(bc, absorbed && !dealt ? `🛡 -${absorbed}` : `-${n}`, 'dmg');
  burst(bc, '#ffdf6b', 8);
  render();
}
async function endTurn() {
  if (S.busy || S.screen !== 'play') return;
  audio();
  S.busy = true; render();
  const run = S.runId;
  const alive = () => run === S.runId;
  // your beasts attack, left to right
  for (let slot = 0; slot < 3; slot++) {
    const c = S.board[slot];
    if (!c || S.enemy.hp <= 0) continue;
    const el = document.querySelector(`#board [data-slot="${slot}"] .card`);
    if (el) el.classList.add('lunge');
    await sleep(300); if (!alive()) return;
    sfx.hit();
    damageBoss(SPECIES[c.sp].atk[c.tier - 1], el);
    if (c.sp === 'ember') S.burn += BURN[c.tier - 1];
    await sleep(330); if (!alive()) return;
    render();
  }
  if (S.enemy.hp <= 0) { S.busy = false; return floorCleared(); }
  // thorn mend
  const mend = boardBeasts().filter((c) => c.sp === 'thorn').reduce((s, c) => s + MEND[c.tier - 1], 0);
  if (mend && S.hp < S.maxHp) {
    S.hp = Math.min(S.maxHp, S.hp + mend); sfx.heal();
    floatNum($('you-bar'), `+${mend} ♥`, 'heal'); render();
    await sleep(380); if (!alive()) return;
  }
  // burn ticks before the boss acts
  if (S.burn > 0) {
    floatNum($('boss-card'), `🔥 -${S.burn}`, 'dmg');
    S.enemy.hp -= S.burn; S.score += S.burn; sfx.hit(); render();
    await sleep(420); if (!alive()) return;
    if (S.enemy.hp <= 0) { S.busy = false; return floorCleared(); }
  }
  // boss executes its telegraphed intent
  const it = intentNow();
  S.enemy.intentIdx++;
  if (it.k === 'charge') {
    S.charge += it.n; sfx.shield();
    floatNum($('boss-card'), `🔥 CHARGED +${it.n}`, 'info'); render();
    await sleep(520);
  } else if (it.k === 'shield') {
    S.enemy.shield += it.n; sfx.shield();
    floatNum($('boss-card'), `🛡 +${it.n}`, 'info'); render();
    await sleep(520);
  } else if (it.k === 'heal') {
    S.enemy.hp = Math.min(S.enemy.maxHp, S.enemy.hp + it.n); sfx.heal();
    floatNum($('boss-card'), `+${it.n} ♥`, 'heal'); render();
    await sleep(520);
  } else if (it.k === 'beast' && boardBeasts().length) {
    S.charge = 0;
    // stone soaks it; otherwise the front (leftmost) beast
    let slot = S.board.findIndex((c) => c && c.sp === 'stone');
    if (slot < 0) slot = S.board.findIndex(Boolean);
    const target = S.board[slot];
    const dmg = softened(it.n, 'beast');
    const el = document.querySelector(`#board [data-slot="${slot}"] .card`);
    sfx.hit();
    if (el) { el.classList.add('hit'); floatNum(el, `-${dmg}`, 'hurt'); }
    target.hp -= dmg;
    await sleep(480); if (!alive()) return;
    if (target.hp <= 0) {
      if (el) el.classList.add('dying');
      floatNum(el, '💀', 'hurt');
      await sleep(420); if (!alive()) return;
      S.discard.push(mkCard(target.sp, 1)); // its essence returns to the deck cycle
      S.board[slot] = null;
    }
    render();
  } else { // hits you (also when beast intent finds no beast)
    S.charge = 0;
    const dmg = softened(it.n, 'you');
    S.hp -= dmg; sfx.hurt();
    $('stage').classList.remove('shake'); void $('stage').offsetWidth; $('stage').classList.add('shake');
    floatNum($('you-bar'), `-${dmg} HP`, 'hurt');
    render();
    await sleep(560);
  }
  if (!alive()) return;
  if (S.hp <= 0) { S.busy = false; render(); return showEnd(false); }
  S.turn++;
  S.energy = S.maxEnergy;
  draw(2);
  S.busy = false;
  render();
}
function floorCleared() {
  S.score += 100 + S.floor * 50;
  burst($('boss-card'), '#ffd75e', 34);
  banner(S.floor === 5 ? '👑 KING SLAIN!' : 'FLOOR CLEARED!');
  render();
  setTimeout(() => { if (S.floor === 5) showEnd(true); else showDraft(); }, 950);
}

// ---------- input ----------
$('hand').addEventListener('click', (e) => {
  const fb = e.target.closest('.fuse-btn');
  if (fb) { fuse(parseInt(fb.dataset.fuse, 10)); return; }
  const card = e.target.closest('.card');
  if (card && card.dataset.i !== undefined) summon(parseInt(card.dataset.i, 10));
});
$('btn-end').onclick = endTurn;
$('btn-help').onclick = () => { audio(); sfx.click(); showHelp(); };
$('btn-restart').onclick = () => { audio(); sfx.click(); resetRun(); S.screen = 'play'; hideOverlay(); banner('FLOOR 1'); render(); };
$('btn-mute').onclick = () => {
  muted = !muted;
  $('btn-mute').textContent = muted ? 'Sound: off' : 'Sound: on';
  if (!muted) sfx.click();
};
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') summon(parseInt(e.key, 10) - 1);
  else if (e.key === 'f' || e.key === 'F') { const p = [...pairIndices()]; if (p.length) fuse(Math.min(...p)); }
  else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (S.screen === 'title') $('ov-play') && $('ov-play').click();
    else endTurn();
  }
  else if (e.key === 'h' || e.key === 'H') showHelp();
  else if (e.key === 'm' || e.key === 'M') $('btn-mute').click();
  else if (e.key === 'r' || e.key === 'R') $('btn-restart').click();
});

// ---------- boot + screenshot states ----------
resetRun();
const shot = params.get('shot');
if (shot === 'table') {
  // a rich mid-fight: floor 3, evolved board, glowing pair in hand
  startFloor(3);
  S.enemy.hp = 27; S.enemy.intentIdx = 2; S.turn = 4; S.hp = 24; S.energy = 2; S.score = 340; S.burn = 2;
  S.board = [mkCard('ember', 3), mkCard('frost', 2), mkCard('stone', 1)];
  S.board[0].hp = 8; S.board[2].hp = 5;
  S.hand = [mkCard('volt', 1), mkCard('volt', 1), mkCard('thorn', 1), mkCard('ember', 2), mkCard('frost', 1)];
  S.screen = 'play'; render();
} else if (shot === 'win') {
  startFloor(5); S.enemy.hp = 0; S.hp = 17; S.score = 1240;
  S.board = [mkCard('ember', 3), mkCard('thorn', 2), mkCard('volt', 2)];
  S.screen = 'play'; render(); showEnd(true);
} else if (shot === 'loss') {
  startFloor(4); S.enemy.hp = 31; S.hp = 0; S.score = 560;
  S.board = [null, mkCard('frost', 1), null];
  S.screen = 'play'; render(); showEnd(false);
} else {
  showTitle();
}
