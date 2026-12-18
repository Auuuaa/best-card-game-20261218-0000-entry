// devils.js — the five dealers of the hell casino, weakest first.
// Every devil's brain is printed on the table (its tell), so each hand is a
// read you can counter: a coward stands early, a gambler chases your total.
'use strict';
window.BB = window.BB || {};

BB.DEVILS = [
  {
    name: 'IMP', title: 'the Coward', hp: 40, hitBelow: 15,
    tell: 'STANDS ON 15 — outdraw him!',
    hue: '#f97316', horn: 'small', grin: 'nervous',
  },
  {
    name: 'MEPHISTO', title: 'the Dealer', hp: 55, hitBelow: 17,
    tell: 'HITS 16 · STANDS 17',
    hue: '#e11d48', horn: 'curved', grin: 'smug',
  },
  {
    name: 'LILITH', title: 'the Mirror', hp: 70, hitBelow: 17, mirror: true,
    tell: 'MIRROR: chases your total',
    hue: '#a855f7', horn: 'tall', grin: 'smug',
  },
  {
    name: 'AZAZEL', title: 'the Gambler', hp: 90, hitBelow: 19,
    tell: 'GAMBLER: hits on 18!',
    hue: '#0ea5e9', horn: 'curved', grin: 'wild',
  },
  {
    name: 'LUCIFER', title: 'the House', hp: 120, hitBelow: 18, mirror: true,
    tell: 'MIRROR + hits on 17',
    hue: '#f5b921', horn: 'crown', grin: 'wild',
  },
];

// Does this devil take another card? playerTotal is what a mirror chases.
BB.devilHits = function devilHits(devil, devilHand, playerTotal) {
  const t = BB.handTotal(devilHand);
  if (t.bust || t.total === 21) return false;
  if (devil.mirror && t.total < playerTotal && t.total < 21) return true;
  return t.total < devil.hitBelow;
};

// Short spoken line when a devil sits down / wins a hand / loses one.
BB.devilLine = function devilLine(devil, moment) {
  const lines = {
    sit: `${devil.name}, ${devil.title}, takes the chair.`,
    win: `${devil.name} collects. "The house thanks you."`,
    lose: `${devil.name} snarls. "Lucky. Again."`,
    bust: `${devil.name} BUSTS — the table roars!`,
  };
  return lines[moment] || lines.sit;
};
