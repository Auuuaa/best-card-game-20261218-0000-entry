// cards.js — the deck: four suits with jobs, ranks, values, hand totals.
// Suits are told apart by colour AND shape, and each one pays a bonus when
// your winning hand holds it: hearts mend, diamonds pay chips, spades
// shield, clubs hit harder.
'use strict';
window.BB = window.BB || {};

BB.SUITS = [
  { id: 'hearts', glyph: '♥', red: true, bonus: 'heal 3 HP' },
  { id: 'diamonds', glyph: '♦', red: true, bonus: '+10 chips' },
  { id: 'spades', glyph: '♠', red: false, bonus: 'shield' },
  { id: 'clubs', glyph: '♣', red: false, bonus: '+4 damage' },
];
BB.RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

// Deterministic shuffle source so ?seed= deals the same table every time.
BB.makeRng = function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// A fresh 52-card deck, shuffled with the given rng.
BB.buildDeck = function buildDeck(rng) {
  const deck = [];
  for (const suit of BB.SUITS) {
    for (const rank of BB.RANKS) deck.push({ rank, suit: suit.id });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

// Printed value of one card: faces 10, ace 11 (softens later), wild flexible.
BB.cardValue = function cardValue(card) {
  if (card.wild) return 11;
  if (card.rank === 'A') return 11;
  if (card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return 10;
  return Number(card.rank);
};

// Best total at or under 21 if one exists: aces (and a wild) drop 11 -> 1.
BB.handTotal = function handTotal(hand) {
  let total = 0;
  let soft = 0;
  for (const card of hand) {
    total += BB.cardValue(card);
    if (card.rank === 'A' || card.wild) soft++;
  }
  while (total > 21 && soft > 0) { total -= 10; soft--; }
  return { total, soft: soft > 0, bust: total > 21 };
};

// Human label for a total badge, e.g. "18", "SOFT 17", "BUST 24", "21!".
BB.totalLabel = function totalLabel(hand) {
  const t = BB.handTotal(hand);
  if (t.bust) return 'BUST ' + t.total;
  if (t.total === 21) return '21!';
  return (t.soft ? 'SOFT ' : '') + t.total;
};

// Suit bonuses a winning player hand earns, counted per suit present.
BB.suitBonuses = function suitBonuses(hand) {
  const count = { hearts: 0, diamonds: 0, spades: 0, clubs: 0 };
  for (const card of hand) if (count[card.suit] !== undefined) count[card.suit]++;
  return count;
};

BB.suitOf = function suitOf(card) {
  return BB.SUITS.find((s) => s.id === card.suit) || BB.SUITS[0];
};
