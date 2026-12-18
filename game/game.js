'use strict';
/* BEATS! — Fire beats Leaf. Leaf beats Tide. Tide beats Fire.
   A rock-paper-scissors card duel: both hands face-up, five rivals with
   readable brains and printed tells, standoff pots, win streaks, and a
   draft pick after every duel. Zero external assets; sound is WebAudio. */

// ---------- tiny seeded RNG (deterministic for ?seed= screenshot states) ----------
const params = new URLSearchParams(location.search);
let rngState = (parseInt(params.get('seed') || '0', 10) >>> 0) || (Math.random() * 2 ** 31) >>> 0;
function rnd() { // mulberry32
  rngState = (rngState + 0x6d2b79f5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (n) => Math.floor(rnd() * n);
const pick = (arr) => arr[ri(arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = ri(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------- the triangle ----------
const BEATS = { fire: 'leaf', leaf: 'tide', tide: 'fire' };
const BEATEN_BY = { fire: 'tide', leaf: 'fire', tide: 'leaf' };
const ELEM = {
  fire: { label: 'FIRE', color: '#ff5a2a' },
  leaf: { label: 'LEAF', color: '#2fd66f' },
  tide: { label: 'TIDE', color: '#25b6ff' },
};
// returns 1 if a beats b, -1 if b beats a, 0 on a tie
const clashResult = (a, b) => (a === b ? 0 : BEATS[a] === b ? 1 : -1);

// ---------- card pool ----------
// effect: null | 'shield' | 'heal' | 'draw' | 'double'  (all trigger on a clash win)
const EFFECT_TEXT = {
  shield: 'Win: Shield +4',
  heal: 'Win: Heal 3 HP',
  draw: 'Win: Draw 2 cards',
  double: 'Win: DOUBLE damage',
};
const NAMES = {
  fire: ['Ember Imp', 'Cinder Fox', 'Magma Pup', 'Solar Phoenix', 'Ash Dragon', 'Kindle Cat', 'Blaze Boar', 'Inferno Rex'],
  leaf: ['Sprout Sprite', 'Thorn Badger', 'Moss Turtle', 'Venus Snapper', 'Elder Treant', 'Petal Pixie', 'Bramble Bear', 'Jungle Queen'],
  tide: ['Puddle Newt', 'Bubble Crab', 'Reef Shark', 'Storm Serpent', 'Abyss Kraken', 'Mist Otter', 'Wave Walrus', 'Tsunami Whale'],
};
let cardSeq = 0;
function makeCard(elem, power, effect) {
  const tier = Math.min(NAMES[elem].length - 1, Math.max(0, power - 2));
  return { id: ++cardSeq, elem, power, effect: effect || null, name: NAMES[elem][tier] };
}
function starterDeck() {
  const deck = [];
  for (const elem of ['fire', 'leaf', 'tide']) {
    deck.push(makeCard(elem, 3), makeCard(elem, 3), makeCard(elem, 4),
      makeCard(elem, 4), makeCard(elem, 5), makeCard(elem, 5, 'shield'));
  }
  return shuffle(deck); // 18 cards, dead even triangle
}
function rivalDeck(strength) {
  const deck = [];
  for (const elem of ['fire', 'leaf', 'tide']) {
    for (let i = 0; i < 6; i++) {
      const power = 2 + ri(3 + strength); // stronger rivals field bigger numbers
      const effect = rnd() < 0.14 ? pick(['shield', 'heal', 'double']) : null;
      deck.push(makeCard(elem, Math.min(8, power), effect));
    }
  }
  return shuffle(deck);
}
function draftChoices() {
  const out = [];
  const elems = shuffle(['fire', 'leaf', 'tide'].slice());
  for (const elem of elems) {
    out.push(makeCard(elem, 5 + ri(3), pick(['shield', 'heal', 'draw', 'double', null])));
  }
  return out;
}

// ---------- the five rivals: a brain + a printed tell ----------
const RIVALS = [
  { name: 'Pip the Sprout', hp: 16, strength: 0, face: 'sprout',
    tell: 'Tell: Pip loves LEAF — expect it often. Bring FIRE.',
    brain: 'favourite', fav: 'leaf' },
  { name: 'Bram the Brute', hp: 20, strength: 1, face: 'brute',
    tell: 'Tell: Bram repeats himself after a win, switches after a loss.',
    brain: 'stubborn' },
  { name: 'Yuki the Mirror', hp: 22, strength: 1, face: 'mirror',
    tell: 'Tell: Yuki counters the card you played last. Bait her.',
    brain: 'mirror' },
  { name: 'Madame Vex', hp: 24, strength: 2, face: 'vex',
    tell: 'Tell: Vex hunts your favourite element all duel long.',
    brain: 'hunter' },
  { name: 'THE TRIAD KING', hp: 27, strength: 2, face: 'king',
    tell: 'Tell: The King mixes every trick — and hits like a truck.',
    brain: 'king' },
];

// ---------- hand-drawn SVG art (no image files) ----------
function elemIcon(elem) {
  if (elem === 'fire') return `<svg viewBox="0 0 100 100"><path d="M50 4 C58 26 82 36 82 62 a32 32 0 1 1 -64 0 C18 44 30 34 38 22 C40 34 46 40 50 42 C46 28 46 14 50 4Z" fill="#fff3d6" stroke="rgba(0,0,0,.25)" stroke-width="3"/><path d="M50 44 C56 56 66 60 66 72 a16 16 0 1 1 -32 0 C34 62 42 54 50 44Z" fill="#ff8a3c"/></svg>`;
  if (elem === 'leaf') return `<svg viewBox="0 0 100 100"><path d="M86 12 C50 14 20 34 16 72 C14 84 18 90 26 88 C62 82 86 52 86 12Z" fill="#eaffd9" stroke="rgba(0,0,0,.25)" stroke-width="3"/><path d="M24 84 C38 56 58 34 82 18" fill="none" stroke="#0f7a3c" stroke-width="5" stroke-linecap="round"/><path d="M40 62 L58 60 M52 46 L70 44" stroke="#0f7a3c" stroke-width="4" stroke-linecap="round"/></svg>`;
  return `<svg viewBox="0 0 100 100"><path d="M8 38 C22 22 38 22 50 38 C62 54 78 54 92 38 L92 58 C78 74 62 74 50 58 C38 42 22 42 8 58Z" fill="#e3f6ff" stroke="rgba(0,0,0,.25)" stroke-width="3"/><path d="M8 68 C22 54 38 54 50 68 C62 82 78 82 92 68 L92 84 C78 96 62 96 50 84 C38 72 22 72 8 84Z" fill="#bdeaff"/></svg>`;
}
function portrait(face) {
  const skin = { sprout: '#b8e986', brute: '#e8a37c', mirror: '#cfe8ff', vex: '#e6c8ff', king: '#ffd76e' }[face];
  const extra = {
    sprout: '<path d="M50 6 C44 20 30 22 22 14 C30 4 44 2 50 6Z" fill="#2fd66f"/><path d="M50 6 C56 20 70 22 78 14 C70 4 56 2 50 6Z" fill="#57e58c"/>',
    brute: '<path d="M18 34 L34 26 L32 42Z" fill="#5b3a24"/><path d="M82 34 L66 26 L68 42Z" fill="#5b3a24"/><rect x="34" y="74" width="32" height="8" rx="4" fill="#5b3a24"/>',
    mirror: '<path d="M20 30 C30 8 70 8 80 30 L74 34 C66 18 34 18 26 34Z" fill="#25b6ff"/><circle cx="50" cy="14" r="6" fill="#ffc93c"/>',
    vex: '<path d="M14 44 C10 16 34 6 50 6 C66 6 90 16 86 44 L74 40 C76 22 64 14 50 14 C36 14 24 22 26 40Z" fill="#3a205c"/><circle cx="50" cy="10" r="5" fill="#ff5b8f"/>',
    king: '<path d="M22 34 L28 10 L42 26 L50 6 L58 26 L72 10 L78 34Z" fill="#ffc93c" stroke="#d99400" stroke-width="2"/><circle cx="50" cy="24" r="4" fill="#ff3b57"/>',
  }[face];
  return `<svg viewBox="0 0 100 100"><circle cx="50" cy="54" r="36" fill="${skin}"/>${extra}` +
    '<circle cx="37" cy="52" r="5" fill="#1c1830"/><circle cx="63" cy="52" r="5" fill="#1c1830"/>' +
    '<path d="M38 70 C44 76 56 76 62 70" fill="none" stroke="#1c1830" stroke-width="4" stroke-linecap="round"/></svg>';
}

// ---------- synthesized sound ----------
let audioCtx = null, muted = false;
function beep(freq, dur, type, gain, slideTo) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch (e) { /* sound is optional */ }
}
const sfx = {
  play: () => beep(320, 0.12, 'triangle', 0.10, 640),
  win: () => { beep(523, 0.14, 'triangle', 0.14); setTimeout(() => beep(784, 0.2, 'triangle', 0.14), 90); },
  lose: () => beep(220, 0.3, 'sawtooth', 0.08, 110),
  tie: () => beep(440, 0.16, 'square', 0.06),
  boom: () => beep(90, 0.35, 'sine', 0.22, 40),
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.28, 'triangle', 0.15), i * 140)),
  doom: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.34, 'triangle', 0.13), i * 180)),
};

// ---------- game state ----------
const $ = (id) => document.getElementById(id);
const G = {
  screen: 'title', // title | duel | draft | win | loss | help
  rivalIdx: 0, score: 0, busy: false,
  you: null, rival: null, // {hp,maxHp,shield,deck,hand,discard}
  pot: 0, streak: 0, streakSide: null, // consecutive clash wins, +1 dmg each
  lastYouElem: null, lastRivalElem: null, lastRivalWon: false,
  youPlayed: { fire: 0, leaf: 0, tide: 0 },
  clash: null, // {you: card, rival: card, result} for the centre slots
  banner: null, // {text, cls}
  draft: [],
};
function fighter(hp, deck) {
  return { hp, maxHp: hp, shield: 0, deck, hand: [], discard: [] };
}
function drawTo(f, n) {
  while (f.hand.length < n) {
    if (!f.deck.length) { f.deck = shuffle(f.discard); f.discard = []; }
    if (!f.deck.length) break;
    f.hand.push(f.deck.pop());
  }
}
function startRun() {
  G.rivalIdx = 0; G.score = 0;
  G.you = fighter(28, starterDeck());
  startDuel();
}
function startDuel() {
  const r = RIVALS[G.rivalIdx];
  G.rival = fighter(r.hp, rivalDeck(r.strength));
  if (!G.you.hand.length && !G.you.deck.length) G.you.deck = starterDeck();
  G.you.hand = []; G.you.discard = [];
  G.you.deck = shuffle(G.you.deck.concat(G.you.discard));
  G.you.shield = 0;
  drawTo(G.you, 5); drawTo(G.rival, 5);
  G.pot = 0; G.streak = 0; G.streakSide = null;
  G.lastYouElem = null; G.lastRivalElem = null; G.lastRivalWon = false;
  G.youPlayed = { fire: 0, leaf: 0, tide: 0 };
  G.clash = null; G.banner = null; G.busy = false;
  G.screen = 'duel';
  render();
}

// ---------- rival brains: pick an index into the rival's face-up hand ----------
function rivalPick() {
  const hand = G.rival.hand;
  const byElem = (elem) => hand.map((c, i) => [c, i]).filter(([c]) => c.elem === elem);
  const strongest = (list) => list.sort((a, b) => b[0].power - a[0].power)[0];
  const want = (elem, chance) => {
    const options = byElem(elem);
    if (options.length && rnd() < chance) return strongest(options)[1];
    return null;
  };
  const brain = RIVALS[G.rivalIdx].brain;
  let idx = null;
  if (brain === 'favourite') {
    idx = want(RIVALS[G.rivalIdx].fav, 0.55);
  } else if (brain === 'stubborn') {
    if (G.lastRivalElem) {
      idx = G.lastRivalWon
        ? want(G.lastRivalElem, 0.65)
        : want(BEATEN_BY[G.lastRivalElem], 0.55); // switches to what would have won
    }
  } else if (brain === 'mirror') {
    if (G.lastYouElem) idx = want(BEATEN_BY[G.lastYouElem], 0.58);
  } else if (brain === 'hunter') {
    const fav = Object.entries(G.youPlayed).sort((a, b) => b[1] - a[1])[0];
    if (fav[1] > 0) idx = want(BEATEN_BY[fav[0]], 0.62);
  } else if (brain === 'king') {
    const tricks = [];
    if (G.lastYouElem) tricks.push(BEATEN_BY[G.lastYouElem]);
    const fav = Object.entries(G.youPlayed).sort((a, b) => b[1] - a[1])[0];
    if (fav[1] > 0) tricks.push(BEATEN_BY[fav[0]]);
    if (G.lastRivalElem && G.lastRivalWon) tricks.push(G.lastRivalElem);
    if (tricks.length) idx = want(pick(tricks), 0.68);
  }
  if (idx === null || idx === undefined) {
    // fallback: usually throw a big number, sometimes a small one to bluff
    const sorted = hand.map((c, i) => [c, i]).sort((a, b) => b[0].power - a[0].power);
    idx = rnd() < 0.55 ? sorted[ri(Math.min(3, sorted.length))][1] : ri(hand.length);
  }
  return idx;
}

// ---------- rendering ----------
function cardHTML(card, keyNum) {
  return `<div class="card ${card.elem}" ${keyNum ? `tabindex="0" role="button" aria-label="Play ${card.name}"` : ''}>
    <div class="power">${card.power}</div>
    <div class="elem-label">${ELEM[card.elem].label}</div>
    <div class="icon">${elemIcon(card.elem)}</div>
    <div class="cname">${card.name}</div>
    ${card.effect ? `<div class="effect">${EFFECT_TEXT[card.effect]}</div>` : '<div class="effect" style="visibility:hidden">.</div>'}
    ${keyNum ? `<div class="key">${keyNum}</div>` : ''}
  </div>`;
}
function hpRender(prefix, f) {
  $(prefix + '-hp-fill').style.width = Math.max(0, (f.hp / f.maxHp) * 100) + '%';
  $(prefix + '-hp-num').textContent = `${Math.max(0, f.hp)} HP`;
  const sh = $(prefix + '-shield');
  sh.classList.toggle('hidden', f.shield <= 0);
  sh.textContent = `Shield ${f.shield}`;
}
function render() {
  const r = RIVALS[G.rivalIdx];
  $('rival-name').textContent = `${r.name}  ·  Duel ${G.rivalIdx + 1} of 5`;
  $('rival-tell').textContent = r.tell;
  $('rival-portrait').innerHTML = portrait(r.face);
  $('ladder').innerHTML = RIVALS.map((_, i) =>
    `<div class="pip ${i < G.rivalIdx ? 'beaten' : i === G.rivalIdx ? 'current' : ''}">${i < G.rivalIdx ? '✓' : i + 1}</div>`).join('');
  hpRender('rival', G.rival);
  hpRender('you', G.you);
  $('score').textContent = G.score;
  $('deck-count').textContent = `Deck ${G.you.deck.length} · Discard ${G.you.discard.length}`;
  $('rival-hand').innerHTML = G.rival.hand.map((c) => cardHTML(c)).join('');
  const yh = $('you-hand');
  yh.innerHTML = G.you.hand.map((c, i) => cardHTML(c, i + 1)).join('');
  yh.classList.toggle('locked', G.busy || G.screen !== 'duel');
  [...yh.children].forEach((el, i) => {
    el.addEventListener('click', () => playCard(i));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') playCard(i); });
  });
  // centre clash slots
  const cr = $('clash-rival'), cy = $('clash-you');
  if (G.clash) {
    cr.innerHTML = cardHTML(G.clash.rival);
    cy.innerHTML = cardHTML(G.clash.you);
    cr.className = 'clash-slot' + (G.clash.result < 0 ? ' winner' : G.clash.result > 0 ? ' loser' : '');
    cy.className = 'clash-slot' + (G.clash.result > 0 ? ' winner' : G.clash.result < 0 ? ' loser' : '');
  } else {
    cr.innerHTML = 'Rival<br>throws here'; cy.innerHTML = 'You<br>throw here';
    cr.className = 'clash-slot'; cy.className = 'clash-slot';
  }
  const banner = $('banner');
  if (G.banner) {
    banner.textContent = G.banner.text;
    banner.className = G.banner.cls + ' pop';
  } else banner.className = 'hidden';
  const pot = $('pot');
  pot.classList.toggle('hidden', G.pot <= 0);
  pot.textContent = `STANDOFF POT +${G.pot} — next winner takes it all`;
  const streak = $('streak');
  streak.classList.toggle('hidden', G.streak < 2);
  streak.textContent = G.streakSide === 'you'
    ? `YOUR STREAK x${G.streak} (+${G.streak - 1} dmg)`
    : `RIVAL STREAK x${G.streak} (+${G.streak - 1} dmg)`;
  $('prompt').textContent = G.screen === 'duel' && !G.busy
    ? 'Pick a card — read the tell, throw the counter.' : '';
  renderOverlay();
}

// ---------- overlays: title / draft / win / loss / help ----------
function triangleHTML() {
  return `<div class="big-triangle">
    <span class="chip fire">FIRE</span><span>beats</span>
    <span class="chip leaf">LEAF</span><span>beats</span>
    <span class="chip tide">TIDE</span><span>beats</span>
    <span class="chip fire">FIRE</span></div>`;
}
function renderOverlay() {
  const ov = $('overlay'), card = $('overlay-card');
  if (G.screen === 'duel') { ov.classList.add('hidden'); return; }
  ov.classList.remove('hidden');
  if (G.screen === 'title') {
    card.innerHTML = `<h1>BEATS<span class="bang">!</span></h1>
      ${triangleHTML()}
      <div class="tagline">Pick a card. Reveal together. Winner's number is the damage.</div>
      <div class="sub">Both hands are face-up and every rival has a tell — read it, bait it, punish it.<br>
      Ties build a standoff pot. Win streaks hit harder. Beat all five rivals to take the crown.</div>
      <button class="cta" id="ov-cta" type="button">START DUEL 1 — Pip the Sprout</button>
      <div class="sub" style="margin-top:12px">Mouse or keys 1–5 · H help · M mute · R restart</div>`;
    $('ov-cta').addEventListener('click', () => { sfx.play(); startRun(); });
  } else if (G.screen === 'draft') {
    card.innerHTML = `<h2>${RIVALS[G.rivalIdx].name} falls!</h2>
      <div class="tagline">You recover to full HP. Draft one card into your deck:</div>
      <div class="draft-row">${G.draft.map((c) => cardHTML(c)).join('')}</div>
      <div class="sub">Next: <b>${RIVALS[G.rivalIdx + 1].name}</b> — ${RIVALS[G.rivalIdx + 1].tell.replace('Tell: ', '')}</div>`;
    [...card.querySelectorAll('.draft-row .card')].forEach((el, i) => {
      el.addEventListener('click', () => {
        G.you.deck.push(G.draft[i]);
        G.rivalIdx++;
        sfx.fanfare();
        startDuel();
      });
    });
  } else if (G.screen === 'win') {
    card.innerHTML = `<h2 style="color:var(--gold)">YOU TAKE THE CROWN!</h2>
      ${triangleHTML()}
      <div class="tagline">All five rivals read, baited and beaten.</div>
      <div class="sub">Final score <b style="color:var(--gold)">${G.score}</b> · HP remaining ${Math.max(0, G.you.hp)}</div>
      <button class="cta" id="ov-cta" type="button">PLAY AGAIN (R)</button>`;
    $('ov-cta').addEventListener('click', () => startRun());
  } else if (G.screen === 'loss') {
    card.innerHTML = `<h2 style="color:#ff5b74">YOU FALL TO ${RIVALS[G.rivalIdx].name.toUpperCase()}</h2>
      ${triangleHTML()}
      <div class="tagline">The triangle is simple. The mind reading is the game.</div>
      <div class="sub">Score <b style="color:var(--gold)">${G.score}</b> · reached duel ${G.rivalIdx + 1} of 5.<br>
      ${RIVALS[G.rivalIdx].tell}</div>
      <button class="cta" id="ov-cta" type="button">REMATCH (R)</button>`;
    $('ov-cta').addEventListener('click', () => startRun());
  } else if (G.screen === 'help') {
    card.innerHTML = `<h2>How to play</h2>${triangleHTML()}
      <ul class="help-list">
        <li><b>One rule:</b> Fire beats Leaf, Leaf beats Tide, Tide beats Fire. Same element ties.</li>
        <li>Both hands are face-up. Click a card (or press 1–5); both reveal at once and the winner deals their card's number as damage. Shields soak damage first.</li>
        <li><b>Standoff:</b> a tie deals no damage and adds +2 to the pot riding on the next clash.</li>
        <li><b>Streak:</b> consecutive clash wins add +1 damage each. Losing hands the streak over.</li>
        <li>Some cards carry a trick that fires when they win: Shield +4, Heal 3, Draw 2, or Double damage.</li>
        <li>Every rival has a brain and a printed tell. Beat one to recover fully and draft a stronger card. Beat all five to take the crown; hit 0 HP and the run ends.</li>
      </ul>
      <button class="cta" id="ov-cta" type="button">BACK TO THE DUEL</button>`;
    $('ov-cta').addEventListener('click', () => { G.screen = G.returnTo || 'duel'; render(); });
  }
}

// ---------- fx ----------
function floatText(text, cls, nearId) {
  const el = document.createElement('div');
  el.className = 'dmg-float ' + (cls || '');
  el.textContent = text;
  const r = $(nearId).getBoundingClientRect();
  el.style.left = (r.left + r.width / 2) + 'px';
  el.style.top = (r.top - 6) + 'px';
  $('fx-layer').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function burst(elem, nearId) {
  const r = $(nearId).getBoundingClientRect();
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = 5 + rnd() * 9;
    p.style.width = p.style.height = size + 'px';
    p.style.background = ELEM[elem].color;
    p.style.left = (r.left + r.width / 2) + 'px';
    p.style.top = (r.top + r.height / 2) + 'px';
    const ang = rnd() * Math.PI * 2, dist = 60 + rnd() * 130;
    p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    p.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
    $('fx-layer').appendChild(p);
    setTimeout(() => p.remove(), 850);
  }
}

// ---------- the clash ----------
function applyDamage(target, amount) {
  const soaked = Math.min(target.shield, amount);
  target.shield -= soaked;
  target.hp -= (amount - soaked);
  return amount - soaked;
}
function playCard(youIdx) {
  if (G.screen !== 'duel' || G.busy) return;
  const yourCard = G.you.hand[youIdx];
  if (!yourCard) return;
  G.busy = true;
  const rivalIdx = rivalPick();
  const rivalCard = G.rival.hand[rivalIdx];
  G.you.hand.splice(youIdx, 1);
  G.rival.hand.splice(rivalIdx, 1);
  G.youPlayed[yourCard.elem]++;
  const result = clashResult(yourCard.elem, rivalCard.elem);
  G.clash = { you: yourCard, rival: rivalCard, result: 0 };
  G.banner = null;
  sfx.play();
  render();
  $('clash-you').firstElementChild?.classList.add('slam-r');
  $('clash-rival').firstElementChild?.classList.add('slam-l');

  setTimeout(() => {
    G.clash.result = result;
    const winner = result > 0 ? 'you' : result < 0 ? 'rival' : null;
    if (!winner) {
      G.pot += 2;
      G.banner = { text: `STANDOFF! Pot +${G.pot}`, cls: '' };
      sfx.tie();
    } else {
      if (G.streakSide === winner) G.streak++; else { G.streakSide = winner; G.streak = 1; }
      const winCard = winner === 'you' ? yourCard : rivalCard;
      const atk = winner === 'you' ? G.you : G.rival;
      const def = winner === 'you' ? G.rival : G.you;
      let dmg = winCard.power + G.pot + Math.max(0, G.streak - 1);
      if (winCard.effect === 'double') dmg *= 2;
      const dealt = applyDamage(def, dmg);
      if (winCard.effect === 'shield') atk.shield += 4;
      if (winCard.effect === 'heal') atk.hp = Math.min(atk.maxHp, atk.hp + 3);
      G.pot = 0;
      const verb = `${ELEM[winCard.elem].label} beats ${ELEM[(winner === 'you' ? rivalCard : yourCard).elem].label}!`;
      G.banner = { text: `${verb}  -${dmg}`, cls: winner === 'you' ? 'good' : 'bad' };
      if (winner === 'you') { G.score += dmg * 10 + (G.streak - 1) * 25; sfx.win(); }
      else sfx.lose();
      if (dmg >= 8) { sfx.boom(); $('stage').classList.add('shake'); setTimeout(() => $('stage').classList.remove('shake'), 420); }
      burst(winCard.elem, winner === 'you' ? 'clash-rival' : 'clash-you');
      floatText('-' + dmg, winner === 'you' ? '' : 'hurt', winner === 'you' ? 'rival-name' : 'you-name');
      if (winCard.effect === 'heal') floatText('+3', 'heal', winner === 'you' ? 'you-name' : 'rival-name');
      if (winCard.effect === 'draw') drawTo(atk, Math.min(7, atk.hand.length + 2));
      void dealt;
    }
    G.lastYouElem = yourCard.elem;
    G.lastRivalElem = rivalCard.elem;
    G.lastRivalWon = result < 0;
    G.you.discard.push(yourCard);
    G.rival.discard.push(rivalCard);
    drawTo(G.you, 5); drawTo(G.rival, 5);
    render();

    setTimeout(() => {
      G.busy = false;
      if (G.rival.hp <= 0) {
        G.score += 250 + G.rivalIdx * 150;
        if (G.rivalIdx >= RIVALS.length - 1) { G.screen = 'win'; sfx.fanfare(); }
        else {
          G.you.hp = G.you.maxHp; // recover fully between duels — each duel stands alone
          G.draft = draftChoices();
          G.screen = 'draft';
          sfx.fanfare();
        }
      } else if (G.you.hp <= 0) {
        G.screen = 'loss'; sfx.doom();
      }
      render();
    }, 1250);
  }, 480);
}

// ---------- input ----------
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '7') playCard(parseInt(k, 10) - 1);
  else if (k === 'r') startRun();
  else if (k === 'm') toggleMute();
  else if (k === 'h') toggleHelp();
  else if (k === 'enter' && G.screen === 'title') startRun();
  else if (k === 'escape' && G.screen === 'help') { G.screen = G.returnTo || 'duel'; render(); }
});
function toggleMute() {
  muted = !muted;
  $('btn-mute').textContent = muted ? 'Sound: off' : 'Sound: on';
}
function toggleHelp() {
  if (G.screen === 'help') { G.screen = G.returnTo || 'duel'; }
  else { G.returnTo = G.screen; G.screen = 'help'; }
  render();
}
$('btn-mute').addEventListener('click', toggleMute);
$('btn-help').addEventListener('click', toggleHelp);
$('btn-restart').addEventListener('click', () => startRun());

// ---------- screenshot states (?shot=title|table|win|loss&seed=1) ----------
function shotState(name) {
  if (name === 'title') {
    G.you = fighter(28, starterDeck());
    G.rivalIdx = 0;
    G.rival = fighter(RIVALS[0].hp, rivalDeck(0));
    drawTo(G.you, 5); drawTo(G.rival, 5);
    G.screen = 'title';
    render();
  } else if (name === 'table') {
    // mid-duel vs Yuki: standoff pot live, your streak running, a clash just won
    G.rivalIdx = 2; G.score = 640;
    G.you = fighter(28, starterDeck()); G.you.hp = 19; G.you.shield = 4;
    G.rival = fighter(RIVALS[2].hp, rivalDeck(1)); G.rival.hp = 11;
    G.you.hand = [makeCard('fire', 5, 'double'), makeCard('leaf', 4), makeCard('tide', 6, 'shield'),
      makeCard('fire', 3), makeCard('tide', 4, 'heal')];
    G.rival.hand = [makeCard('leaf', 5), makeCard('tide', 3), makeCard('fire', 6),
      makeCard('leaf', 4, 'heal'), makeCard('tide', 5)];
    G.clash = { you: makeCard('fire', 6), rival: makeCard('leaf', 5, 'shield'), result: 1 };
    G.banner = { text: 'FIRE beats LEAF!  -9', cls: 'good' };
    G.pot = 2; G.streak = 3; G.streakSide = 'you';
    G.screen = 'duel';
    render();
  } else if (name === 'win') {
    G.rivalIdx = 4; G.score = 2840;
    G.you = fighter(28, starterDeck()); G.you.hp = 13;
    G.rival = fighter(RIVALS[4].hp, rivalDeck(2)); G.rival.hp = 0;
    drawTo(G.you, 5); drawTo(G.rival, 5);
    G.screen = 'win';
    render();
  } else if (name === 'loss') {
    G.rivalIdx = 3; G.score = 1170;
    G.you = fighter(28, starterDeck()); G.you.hp = 0;
    G.rival = fighter(RIVALS[3].hp, rivalDeck(2)); G.rival.hp = 9;
    drawTo(G.you, 5); drawTo(G.rival, 5);
    G.screen = 'loss';
    render();
  }
}
const shot = params.get('shot');
if (shot) shotState(shot);
else {
  G.you = fighter(28, starterDeck());
  G.rival = fighter(RIVALS[0].hp, rivalDeck(0));
  drawTo(G.you, 5); drawTo(G.rival, 5);
  G.screen = 'title';
  render();
}
