// art.js — every picture is drawn here: devil faces as inline SVG and the
// big readable playing cards as HTML. No image files, no network.
'use strict';
window.BB = window.BB || {};

// One devil face, recolored and re-horned per dealer on the ladder.
BB.devilFace = function devilFace(devil) {
  const horns = {
    small: '<path d="M38 44 Q26 12 52 20 Q44 34 50 46 Z" fill="#fde68a"/><path d="M122 44 Q134 12 108 20 Q116 34 110 46 Z" fill="#fde68a"/>',
    curved: '<path d="M36 50 Q6 30 18 2 Q44 22 52 44 Z" fill="#fde68a"/><path d="M124 50 Q154 30 142 2 Q116 22 108 44 Z" fill="#fde68a"/>',
    tall: '<path d="M42 46 L30 0 L58 34 Z" fill="#fde68a"/><path d="M118 46 L130 0 L102 34 Z" fill="#fde68a"/>',
    crown: '<path d="M34 40 L44 8 L64 30 L80 4 L96 30 L116 8 L126 40 Z" fill="#ffd76a" stroke="#92600a" stroke-width="3"/>',
  }[devil.horn] || '';
  const mouth = {
    nervous: '<path d="M58 118 Q80 108 102 118" stroke="#2b0510" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M66 116 l5 10 5-10 M86 116 l5 10 5-10" fill="#fff"/>',
    smug: '<path d="M54 112 Q84 132 108 106" stroke="#2b0510" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M64 118 l6 13 6-11 M90 116 l6 11 5-13" fill="#fff"/>',
    wild: '<path d="M50 108 Q80 142 110 108 Q80 122 50 108 Z" fill="#2b0510"/><path d="M58 112 l6 14 6-12 M78 116 l6 14 6-14 M94 112 l6 12 5-14" fill="#fff"/>',
  }[devil.grin] || '';
  return `<svg viewBox="0 0 160 160" width="168" height="168" role="img" aria-label="${devil.name}">
    ${horns}
    <ellipse cx="80" cy="88" rx="56" ry="58" fill="${devil.hue}"/>
    <ellipse cx="80" cy="98" rx="42" ry="44" fill="#ffffff22"/>
    <path d="M34 66 L66 78 M126 66 L94 78" stroke="#2b0510" stroke-width="8" stroke-linecap="round"/>
    <circle cx="56" cy="88" r="10" fill="#fff"/><circle cx="104" cy="88" r="10" fill="#fff"/>
    <circle cx="58" cy="90" r="5" fill="#2b0510"/><circle cx="102" cy="90" r="5" fill="#2b0510"/>
    <path d="M80 92 L74 106 Q80 110 86 106" stroke="#2b0510" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${mouth}
    <path d="M28 96 q-14 4 -8 18 q10 6 16-4 Z" fill="${devil.hue}"/>
    <path d="M132 96 q14 4 8 18 q-10 6 -16-4 Z" fill="${devil.hue}"/>
  </svg>`;
};

// One giant card: rank + suit in both corners, a huge pip in the middle,
// and a value chip so the number reads even at thumbnail size.
BB.cardHtml = function cardHtml(card, index, hand) {
  const delay = ` style="animation-delay:${index * 0.09}s"`;
  if (card.wild) {
    return `<div class="card wild"${delay}>
      <div class="corner"><span class="rank">★</span><span class="suit">W</span></div>
      <div class="pip">★</div>
      <div class="corner br"><span class="rank">★</span><span class="suit">W</span></div>
      <div class="value-chip">WILD 1–11</div></div>`;
  }
  const suit = BB.suitOf(card);
  const face = ['J', 'Q', 'K', 'A'].includes(card.rank);
  const t = BB.handTotal(hand || [card]);
  const cls = ['card', suit.red ? 'red' : 'black', face ? 'face' : '',
    t.bust ? 'bust-card' : '', t.total === 21 ? 'glow21' : ''].join(' ');
  const center = face ? card.rank : suit.glyph;
  const value = card.rank === 'A' ? '1/11' : String(BB.cardValue(card));
  return `<div class="${cls}"${delay}>
    <div class="corner"><span class="rank">${card.rank}</span><span class="suit">${suit.glyph}</span></div>
    <div class="pip">${center}</div>
    <div class="corner br"><span class="rank">${card.rank}</span><span class="suit">${suit.glyph}</span></div>
    <div class="value-chip">= ${value}</div></div>`;
};

// A whole hand of cards.
BB.handHtml = function handHtml(hand) {
  return hand.map((card, i) => BB.cardHtml(card, i, hand)).join('');
};
