// The pure clash arithmetic of Lantern Duel, shared by the engine and
// the AI so both sides judge a lane by exactly the same numbers.

import { RULES, SUITS } from './config.js';

/** True when suit `a` beats suit `b` in the Ember/Grove/Stone/Tide cycle. */
export function suitBeats(a, b) {
  return SUITS[a] && SUITS[a].beats === b;
}

/** Bonus power a card gains from the suit cycle against an opposing card. */
export function suitBonus(attackerSuit, defenderSuit) {
  return suitBeats(attackerSuit, defenderSuit) ? RULES.suitBonus : 0;
}

/** Damage an unopposed card deals straight to the opposing duelist (1-3). */
export function strikeDamage(card) {
  return Math.ceil(card.value / 3);
}

/**
 * Resolve an attacker card played into a lane held by `defender`
 * (a board card whose hp is its remaining strength).
 * Returns who survives, with what hp, and the life damage each side takes.
 */
export function resolveClash(attacker, defender, harmony) {
  const atkPower = attacker.value + suitBonus(attacker.suit, defender.suit) + (harmony ? RULES.harmonyBonus : 0);
  const defPower = defender.hp + suitBonus(defender.suit, attacker.suit);
  const margin = atkPower - defPower;
  if (margin > 0) {
    return {
      atkPower, defPower, winner: 'attacker',
      attackerHp: Math.max(1, Math.min(attacker.value, margin)),
      defenderHp: 0,
      damageToDefenderOwner: Math.ceil(margin / 2),
      damageToAttackerOwner: 0,
    };
  }
  if (margin < 0) {
    const defenderHp = defender.hp - atkPower;
    return {
      atkPower, defPower, winner: defenderHp > 0 ? 'defender' : 'both',
      attackerHp: 0,
      defenderHp: Math.max(0, defenderHp),
      damageToDefenderOwner: 0,
      damageToAttackerOwner: Math.ceil(-margin / 3),
    };
  }
  return {
    atkPower, defPower, winner: 'both',
    attackerHp: 0, defenderHp: 0,
    damageToDefenderOwner: 1, damageToAttackerOwner: 1,
  };
}

/** Combo check between the first card played this turn and the next one. */
export function comboKind(first, next) {
  if (!first || !next) return null;
  if (first.suit === next.suit || first.suit === 'wild' || next.suit === 'wild') return 'harmony';
  if (Math.abs(first.value - next.value) === 1) return 'flow';
  return null;
}
