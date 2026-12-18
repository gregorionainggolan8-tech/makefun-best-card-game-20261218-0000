// Building each duelist's deck: four suits of values 2..9 plus two Wild
// Lanterns. Cost rises with value, so a hand always mixes cheap pokes
// with expensive finishers.

import { CARD_NAMES, RULES, SUITS, SUIT_ORDER } from './config.js';
import { shuffle } from './rng.js';

/** Energy cost of a card value: 2-3 cost 1, 4-6 cost 2, 7-9 cost 3. */
export function costOf(value) {
  if (value <= 3) return 1;
  if (value <= 6) return 2;
  return 3;
}

let nextCardId = 1;

export function makeCard(suit, value) {
  const ladder = CARD_NAMES[suit];
  const tier = suit === 'wild' ? ladder[0] : ladder[value - 2];
  return {
    id: nextCardId++,
    suit,
    value,
    cost: costOf(value),
    name: suit === 'wild' ? tier : `${SUITS[suit].name} ${tier}`,
    hp: value,
  };
}

/** A fresh shuffled 34-card deck (4 suits x 8 values + 2 Wild Lanterns). */
export function buildDeck(state) {
  const deck = [];
  for (const suit of SUIT_ORDER) {
    for (let value = 2; value <= 9; value += 1) deck.push(makeCard(suit, value));
  }
  for (let i = 0; i < RULES.wildsPerDeck; i += 1) deck.push(makeCard('wild', RULES.wildValue));
  return shuffle(state, deck);
}

/** Draw up to `count` cards into a side's hand, reshuffling discard if needed. */
export function drawCards(state, side, count) {
  let drawn = 0;
  while (drawn < count && side.hand.length < RULES.handLimit) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) break;
      side.deck = shuffle(state, side.discard.splice(0));
    }
    side.hand.push(side.deck.pop());
    drawn += 1;
  }
  return drawn;
}
