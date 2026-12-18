// game.js — BUST OR BURN: get closer to 21 than the Devil, don't bust.
// You and the dealer both play open hands. Win a hand and the devil takes
// your wager in damage; bust and you take it. Exact 21 BURNS for double.
// Beat all five devils of the hell casino before your soul runs out.
'use strict';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = BB.makeRng(seed * 2654435761);

const S = {
  phase: 'title', // title | player | devil | resolved | draft | over
  devilIdx: 0, devilHp: 40, playerHp: 60, playerMax: 60,
  chips: 0, hands: 0, wins: 0,
  deck: [], player: [], devil: [],
  wager: 10, doubled: false, acted: false, shield: false,
  powers: { wild: 1, swap: 1, burn: 0 },
  banner: '', bannerCls: '',
};

const devil = () => BB.DEVILS[S.devilIdx];
const pTotal = () => BB.handTotal(S.player);
const dTotal = () => BB.handTotal(S.devil);

// Exact chance the next card busts the player, from the cards left in shoe.
function bustOdds() {
  if (!S.deck.length) return 0;
  let busts = 0;
  for (const card of S.deck) {
    if (BB.handTotal([...S.player, card]).bust) busts++;
  }
  return Math.round((busts / S.deck.length) * 100);
}

function say(text, cls) { S.banner = text; S.bannerCls = cls || ''; }

function floater(text, x, y, color) {
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  el.style.color = color;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

function shake() {
  document.body.classList.remove('shake');
  void document.body.offsetWidth;
  document.body.classList.add('shake');
}

/* ---------------- dealing & turns ---------------- */

function newShoeIfThin() {
  if (S.deck.length < 16) S.deck = BB.buildDeck(rng);
}

function dealHand() {
  newShoeIfThin();
  S.player = [];
  S.devil = [];
  S.doubled = false;
  S.acted = false;
  S.player.push(S.deck.pop());
  S.devil.push(S.deck.pop());
  S.player.push(S.deck.pop());
  S.devil.push(S.deck.pop());
  S.hands++;
  S.phase = 'player';
  hideOverlay();
  BB.sound.flip();
  if (pTotal().total === 21) {
    say('21 off the deal — BURNING!', 'good');
    render();
    setTimeout(() => devilTurn(), 900);
    return;
  }
  say(`You ${pTotal().total} vs ${devil().name} ${dTotal().total} — hit, stand, or double?`);
  render();
}

function afterPlayerCard() {
  const t = pTotal();
  if (t.bust) { resolveHand(); return; }
  if (t.total === 21) {
    say('21 — BURN! The devil must answer.', 'good');
    render();
    setTimeout(() => devilTurn(), 800);
    return;
  }
  say(`${t.total} — next card busts you ${bustOdds()}% of the time.`);
  render();
}

function playerHit() {
  if (S.phase !== 'player') return;
  S.acted = true;
  S.player.push(S.deck.pop());
  BB.sound.hit();
  afterPlayerCard();
}

function playerDouble() {
  if (S.phase !== 'player' || S.acted) return;
  S.acted = true;
  S.doubled = true;
  S.player.push(S.deck.pop());
  BB.sound.chip();
  say(`DOUBLE — wager ${S.wager * 2}, one card only: ${pTotal().total}!`);
  render();
  setTimeout(() => (pTotal().bust ? resolveHand() : devilTurn()), 850);
}

function playerStand() {
  if (S.phase !== 'player') return;
  BB.sound.stand();
  devilTurn();
}

// The devil plays by its printed tell, one card at a time so you can sweat.
function devilTurn() {
  if (S.phase === 'resolved' || S.phase === 'over') return;
  S.phase = 'devil';
  say(`${devil().name} plays — ${devil().tell.toLowerCase()}…`);
  render();
  const step = () => {
    if (BB.devilHits(devil(), S.devil, pTotal().total)) {
      S.devil.push(S.deck.pop());
      BB.sound.flip();
      say(`${devil().name} hits: ${dTotal().total}.`);
      render();
      setTimeout(step, 700);
    } else {
      resolveHand();
    }
  };
  setTimeout(step, 650);
}

/* ---------------- powers ---------------- */

function usePower(kind) {
  if (S.phase !== 'player' || S.powers[kind] <= 0) return;
  if ((kind === 'swap' || kind === 'burn') && S.player.length < 2) return;
  S.powers[kind]--;
  S.acted = true;
  BB.sound.power();
  if (kind === 'wild') {
    S.player.push({ rank: '★', suit: 'wild', wild: true });
    say('WILD — it counts as whatever saves you.');
  } else if (kind === 'swap') {
    const mine = S.player.pop();
    const theirs = S.devil.pop();
    S.player.push(theirs);
    S.devil.push(mine);
    say(`SWAP — you ${pTotal().total}, ${devil().name} ${dTotal().total}.`);
  } else {
    const burned = S.player.pop();
    S.player.push(S.deck.pop());
    say(`BURNED the ${burned.rank} — new total ${pTotal().total}.`);
  }
  render();
  setTimeout(afterPlayerCard, 450);
}

/* ---------------- resolving a hand ---------------- */

function hurtPlayer(amount, why) {
  let dmg = amount;
  if (S.shield) { dmg = Math.ceil(dmg / 2); S.shield = false; why += ' (shield halved it)'; }
  S.playerHp = Math.max(0, S.playerHp - dmg);
  floater('-' + dmg + ' HP', 300, 430, '#ff8a7a');
  BB.sound.hurt();
  shake();
  return why;
}

function hurtDevil(amount) {
  S.devilHp = Math.max(0, S.devilHp - amount);
  floater('-' + amount + ' HP', 760, 120, '#ffd76a');
  const face = $('devil-face');
  face.classList.remove('hurt');
  void face.offsetWidth;
  face.classList.add('hurt');
}

function resolveHand() {
  if (S.phase === 'resolved') return;
  S.phase = 'resolved';
  const p = pTotal();
  const d = dTotal();
  const stake = S.wager * (S.doubled ? 2 : 1);
  const suits = BB.suitBonuses(S.player);
  let next = null;

  if (p.bust) {
    BB.sound.bust();
    const why = hurtPlayer(stake + (p.total - 21) * 2, '');
    say(`BUST ${p.total}! ${devil().name} collects your wager${why}.`, 'bad');
  } else if (d.bust || p.total > d.total) {
    S.wins++;
    let dmg = stake + (d.bust ? 6 : p.total - d.total) + suits.clubs * 4;
    let note = d.bust ? BB.devilLine(devil(), 'bust') : `You ${p.total} beats ${d.total}!`;
    if (p.total === 21) { dmg *= 2; note = '21 — BURN! Double damage!'; BB.sound.burn21(); }
    if (S.player.length >= 5) { dmg += 10; note += ' Five cards, no bust: +10!'; }
    hurtDevil(dmg);
    S.chips += stake + suits.diamonds * 10;
    if (suits.hearts) S.playerHp = Math.min(S.playerMax, S.playerHp + suits.hearts * 3);
    if (suits.spades) S.shield = true;
    BB.sound.chip();
    const extras = [
      suits.hearts ? `♥ +${suits.hearts * 3} HP` : '',
      suits.diamonds ? `♦ +${suits.diamonds * 10} chips` : '',
      suits.spades ? '♠ shield up' : '',
      suits.clubs ? `♣ +${suits.clubs * 4} damage` : '',
    ].filter(Boolean).join(' · ');
    say(`${note} ${devil().name} takes ${dmg}.${extras ? ' ' + extras : ''}`, 'good');
  } else if (p.total < d.total) {
    const why = hurtPlayer(stake + (d.total - p.total), '');
    say(`${devil().name} ${d.total} beats your ${p.total}${why}.`, 'bad');
  } else {
    S.chips += 5;
    say(`Push at ${p.total} — nobody bleeds. +5 chips.`);
  }
  render();

  if (S.playerHp <= 0) next = () => gameOver(false);
  else if (S.devilHp <= 0) next = () => (S.devilIdx >= BB.DEVILS.length - 1 ? gameOver(true) : draftReward());
  else next = () => dealHand();
  setTimeout(next, 2300);
}

/* ---------------- ladder, draft, endings ---------------- */

const DRAFTS = [
  { icon: '♥', name: 'Second Wind', text: 'Heal 25 HP right now.', take: () => { S.playerHp = Math.min(S.playerMax, S.playerHp + 25); } },
  { icon: '★', name: 'Wild Card', text: '+1 WILD power: counts as the best value.', take: () => { S.powers.wild++; } },
  { icon: '⇄', name: 'Sleight', text: '+1 SWAP power: trade last cards with the devil.', take: () => { S.powers.swap++; } },
  { icon: '🔥', name: 'Hellfire', text: '+1 BURN power: discard your last card, draw new.', take: () => { S.powers.burn++; } },
  { icon: '🫀', name: 'Bigger Soul', text: '+15 max HP and heal 15.', take: () => { S.playerMax += 15; S.playerHp += 15; } },
  { icon: '🪙', name: 'Soul Chips', text: '+60 chips and +1 of every power.', take: () => { S.chips += 60; S.powers.wild++; S.powers.swap++; S.powers.burn++; } },
];

function draftReward() {
  S.phase = 'draft';
  BB.sound.win();
  const picks = [...DRAFTS].sort(() => rng() - 0.5).slice(0, 3);
  showOverlay(`
    <div class="big-title win" style="font-size:74px">${devil().name} BURNED!</div>
    <div class="tagline">Pick a prize before the next devil sits down</div>
    <div class="draft-row">${picks.map((d, i) => `
      <button class="draft" data-draft="${i}"><span class="icon">${d.icon}</span>
      <b>${d.name}</b><span>${d.text}</span></button>`).join('')}
    </div>`);
  document.querySelectorAll('[data-draft]').forEach((btn) => {
    btn.addEventListener('click', () => {
      picks[Number(btn.dataset.draft)].take();
      BB.sound.power();
      S.devilIdx++;
      S.devilHp = devil().hp;
      say(BB.devilLine(devil(), 'sit'));
      dealHand();
    });
  });
  render();
}

function gameOver(won) {
  S.phase = 'over';
  if (won) BB.sound.win(); else BB.sound.lose();
  showOverlay(won ? `
    <div class="big-title win">YOU BURNED<br>THE HOUSE!</div>
    <div class="tagline">All five devils beaten · 🪙 ${S.chips} chips · ${S.wins}/${S.hands} hands won</div>
    <div class="rules-line">Lucifer pays out and shows you the door. Your soul is yours again — run it back?</div>
    <button class="big-btn" id="btn-again">PLAY AGAIN</button>` : `
    <div class="big-title loss">BUSTED OUT</div>
    <div class="tagline">${devil().name} collects your soul at ${pTotal().total} vs ${dTotal().total}</div>
    <div class="rules-line">You reached devil ${S.devilIdx + 1} of 5 · 🪙 ${S.chips} chips · ${S.wins}/${S.hands} hands won.
    Stand earlier, wager smaller, save a WILD for the end.</div>
    <button class="big-btn" id="btn-again">DEAL ME BACK IN</button>`);
  $('btn-again').addEventListener('click', startRun);
  render();
}

function startRun() {
  S.devilIdx = 0;
  S.devilHp = BB.DEVILS[0].hp;
  S.playerHp = 60;
  S.playerMax = 60;
  S.chips = 0;
  S.hands = 0;
  S.wins = 0;
  S.wager = 10;
  S.shield = false;
  S.powers = { wild: 1, swap: 1, burn: 0 };
  S.deck = BB.buildDeck(rng);
  dealHand();
}

/* ---------------- overlays ---------------- */

function showOverlay(html) {
  $('overlay-card').innerHTML = html;
  $('overlay').hidden = false;
}
function hideOverlay() { $('overlay').hidden = true; }

function showTitle() {
  S.phase = 'title';
  showOverlay(`
    <div class="big-title">BUST <span class="or">OR</span> BURN</div>
    <div class="tagline">Get closer to <b>21</b> than the Devil. <b>Don't bust.</b></div>
    <div class="showcase">
      ${BB.cardHtml({ rank: 'A', suit: 'hearts' }, 0)}
      <div class="plus">+</div>
      ${BB.cardHtml({ rank: 'K', suit: 'spades' }, 1)}
      <div class="plus">= 21 🔥</div>
    </div>
    <div class="rules-line">Open hands, printed tells, real wagers: win a hand and the devil takes
    your wager in damage — bust and you take it. Exact 21 <b>BURNS for double</b>.
    Suits pay bonuses, power cards cheat fate, five devils guard the door.</div>
    <button class="big-btn" id="btn-play">▶ SIT DOWN &amp; PLAY</button>`);
  $('btn-play').addEventListener('click', () => { BB.sound.ensure(); startRun(); });
}

function showHelp() {
  const was = S.phase;
  showOverlay(`
    <div class="big-title" style="font-size:72px">HOW IT BURNS</div>
    <div class="rules-line" style="text-align:left">
      <b>HIT (H)</b> draw a card — the banner shows your exact bust odds.<br>
      <b>STAND (S)</b> keep your total; the devil plays by its printed tell.<br>
      <b>DOUBLE (D)</b> first move only: one card, double damage either way.<br>
      <b>Wager 5/10/20</b> before you act: the loser of the hand takes it in HP.<br>
      <b>21 exactly BURNS</b> for double damage. Five cards without busting: +10.<br>
      <b>Suit bonuses</b> on a win: ♥ heal 3 each · ♦ +10 chips · ♠ shield (halve next loss) · ♣ +4 damage.<br>
      <b>Powers (1–3)</b>: ★ WILD best value · ⇄ SWAP last cards · 🔥 BURN redraw your last card.<br>
      Beat a devil, draft a prize, climb: IMP → MEPHISTO → LILITH → AZAZEL → LUCIFER.
    </div>
    <button class="big-btn" id="btn-close-help">BACK TO THE TABLE</button>`);
  $('btn-close-help').addEventListener('click', () => {
    if (was === 'title') showTitle(); else hideOverlay();
  });
}

/* ---------------- rendering ---------------- */

function render() {
  const d = devil();
  const p = pTotal();
  const dv = dTotal();
  $('devil-face').innerHTML = BB.devilFace(d);
  $('devil-name').textContent = `${d.name} ${d.title}`;
  $('devil-tell').textContent = d.tell;
  $('devil-hp-fill').style.width = Math.max(0, (S.devilHp / d.hp) * 100) + '%';
  $('devil-hp-text').textContent = `${S.devilHp} / ${d.hp}`;
  $('player-hp-fill').style.width = Math.max(0, (S.playerHp / S.playerMax) * 100) + '%';
  $('player-hp-text').textContent = `${S.playerHp} / ${S.playerMax}`;
  $('shield-badge').hidden = !S.shield;
  $('chip-count').textContent = S.chips;
  $('ladder').innerHTML = BB.DEVILS.map((x, i) =>
    `<span class="rung ${i === S.devilIdx ? 'now' : i < S.devilIdx ? 'done' : ''}">${i + 1} ${x.name}</span>`).join('');
  $('devil-hand').innerHTML = BB.handHtml(S.devil);
  $('player-hand').innerHTML = BB.handHtml(S.player);
  for (const [id, t] of [['devil-total', dv], ['player-total', p]]) {
    const el = $(id);
    el.innerHTML = `${t.total}<small>${t.bust ? 'BUST' : t.total === 21 ? 'BURN!' : t.soft ? 'SOFT' : 'TOTAL'}</small>`;
    el.className = 'total ' + (id === 'devil-total' ? 'devil' : 'player') +
      (t.bust ? ' bust' : t.total === 21 ? ' perfect' : '');
  }
  $('vs-you').textContent = p.total;
  $('vs-devil').textContent = dv.total;
  const banner = $('banner');
  banner.textContent = S.banner;
  banner.className = S.bannerCls;
  const myTurn = S.phase === 'player';
  $('btn-hit').disabled = !myTurn;
  $('btn-stand').disabled = !myTurn;
  $('btn-double').disabled = !myTurn || S.acted;
  $('btn-hit').querySelector('small').textContent =
    myTurn ? `draw · ${bustOdds()}% bust` : 'draw a card';
  for (const kind of ['wild', 'swap', 'burn']) {
    $('pow-' + kind).disabled = !myTurn || S.powers[kind] <= 0;
    $('pow-' + kind + '-n').textContent = '×' + S.powers[kind];
  }
  document.querySelectorAll('.wager').forEach((btn) => {
    btn.classList.toggle('on', Number(btn.dataset.wager) === S.wager);
    btn.disabled = S.acted || !myTurn;
    btn.style.opacity = btn.disabled && Number(btn.dataset.wager) !== S.wager ? .45 : 1;
  });
}

/* ---------------- seeded screenshot states ---------------- */

function shotState(kind) {
  const card = (rank, suit) => ({ rank, suit });
  S.deck = BB.buildDeck(BB.makeRng(99));
  if (kind === 'title') {
    S.devilIdx = 1; S.devilHp = 55; S.playerHp = 60; S.chips = 0;
    S.player = [card('A', 'hearts'), card('K', 'spades')];
    S.devil = [card('9', 'clubs'), card('7', 'diamonds')];
    say('You 21 vs MEPHISTO 16 — BURN!');
    render();
    showTitle();
  } else if (kind === 'table') {
    S.devilIdx = 1; S.devilHp = 34; S.playerHp = 47; S.chips = 130;
    S.wager = 10; S.powers = { wild: 1, swap: 1, burn: 1 };
    S.player = [card('10', 'hearts'), card('8', 'clubs')];
    S.devil = [card('6', 'spades'), card('5', 'diamonds'), card('5', 'hearts')];
    S.phase = 'player';
    say('18 vs 16 — stand and he must hit. Greedy?');
    render();
  } else if (kind === 'win') {
    S.devilIdx = 4; S.devilHp = 0; S.playerHp = 38; S.chips = 420;
    S.hands = 23; S.wins = 15;
    S.player = [card('A', 'hearts'), card('K', 'diamonds')];
    S.devil = [card('10', 'spades'), card('9', 'clubs')];
    say('21 — BURN! LUCIFER takes 52!', 'good');
    render();
    gameOver(true);
  } else if (kind === 'loss') {
    S.devilIdx = 2; S.devilHp = 41; S.playerHp = 0; S.chips = 85;
    S.hands = 14; S.wins = 7;
    S.player = [card('10', 'clubs'), card('9', 'hearts'), card('5', 'spades')];
    S.devil = [card('10', 'diamonds'), card('Q', 'hearts')];
    say('BUST 24! LILITH collects your wager.', 'bad');
    render();
    gameOver(false);
  }
}

/* ---------------- wiring ---------------- */

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  $('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

for (let i = 0; i < 26; i++) {
  const ember = document.createElement('span');
  ember.className = 'ember';
  const size = 3 + rng() * 7;
  ember.style.width = ember.style.height = size + 'px';
  ember.style.left = rng() * 1280 + 'px';
  ember.style.animationDuration = 5 + rng() * 7 + 's';
  ember.style.animationDelay = -rng() * 9 + 's';
  $('embers').appendChild(ember);
}

$('btn-hit').addEventListener('click', playerHit);
$('btn-stand').addEventListener('click', playerStand);
$('btn-double').addEventListener('click', playerDouble);
$('pow-wild').addEventListener('click', () => usePower('wild'));
$('pow-swap').addEventListener('click', () => usePower('swap'));
$('pow-burn').addEventListener('click', () => usePower('burn'));
document.querySelectorAll('.wager').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (S.phase === 'player' && !S.acted) {
      S.wager = Number(btn.dataset.wager);
      BB.sound.chip();
      render();
    }
  });
});

addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'h') playerHit();
  else if (key === 's') playerStand();
  else if (key === 'd') playerDouble();
  else if (key === '1') usePower('wild');
  else if (key === '2') usePower('swap');
  else if (key === '3') usePower('burn');
  else if (key === '5' || key === '6' || key === '7') {
    // Wager hotkeys: 5/6/7 pick the 5/10/20 chip before you act.
    if (S.phase === 'player' && !S.acted) {
      S.wager = { 5: 5, 6: 10, 7: 20 }[key];
      BB.sound.chip();
      say(`Wager ${S.wager} — you ${pTotal().total} vs ${devil().name} ${dTotal().total}. Hit, stand, or double?`);
      render();
    }
  }
  else if (key === 'm') { BB.sound.muted = !BB.sound.muted; say(BB.sound.muted ? 'Muted.' : 'Sound on.'); render(); }
  else if (key === 'r') startRun();
  else if (key === '?') showHelp();
  else if (key === 'enter') {
    if (S.phase === 'title' || S.phase === 'over') startRun();
  }
});

const shot = params.get('shot');
if (shot) {
  shotState(shot);
} else {
  S.deck = BB.buildDeck(rng);
  S.player = [{ rank: 'A', suit: 'hearts' }, { rank: 'K', suit: 'spades' }];
  S.devil = [{ rank: '9', suit: 'clubs' }, { rank: '7', suit: 'diamonds' }];
  say('You 21 vs IMP 16 — BURN!');
  render();
  showTitle();
}
