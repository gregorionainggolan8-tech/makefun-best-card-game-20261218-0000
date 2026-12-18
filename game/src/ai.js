// Kairo's brain: a readable one-ply evaluator. Every legal play is tried
// on a cloned state and scored for damage, destruction, survival and
// lethal; the best plays are taken in order. The same evaluator powers
// the forecast banner, so what the player is told is what Kairo prefers.

import { LANE_NAMES, RULES } from './config.js';
import { otherSide, playBlocker, playCard } from './engine.js';
import { nextRandom } from './rng.js';

function cloneState(state) {
  return structuredClone(state);
}

/** Score one hypothetical play from `sideName`'s point of view. */
export function scorePlay(state, sideName, cardId, lane) {
  const card = state[sideName].hand.find((c) => c.id === cardId);
  if (!card) return -Infinity;
  const foeName = otherSide(sideName);
  const before = {
    myLife: state[sideName].life,
    foeLife: state[foeName].life,
    foeBoard: state[foeName].board.filter(Boolean).length,
  };
  const sim = cloneState(state);
  // Judging a future turn (the forecast) means judging it as that side's
  // turn will actually start: fresh plays and refilled energy.
  if (sim.turn !== sideName) {
    sim.turn = sideName;
    sim[sideName].playsThisTurn = 0;
    sim[sideName].firstCardThisTurn = null;
    sim[sideName].energy = Math.min(
      RULES.maxEnergy,
      RULES.baseEnergy + Math.floor((sim.round - 1) / RULES.energyGrowthEveryRounds),
    );
  }
  const simCard = sim[sideName].hand.find((c) => c.id === cardId);
  if (!simCard || playBlocker(sim, sideName, simCard, lane)) return -Infinity;
  const events = playCard(sim, sideName, cardId, lane);
  if (events[0] && events[0].type === 'blocked') return -Infinity;
  const foeDamage = before.foeLife - sim[foeName].life;
  const myDamage = before.myLife - sim[sideName].life;
  const destroyed = before.foeBoard - sim[foeName].board.filter(Boolean).length;
  const survives = sim[sideName].board[lane] !== null;
  let score = foeDamage * 3.2 + destroyed * 4.5 - myDamage * 2.6 - card.cost * 0.35;
  score += survives ? sim[sideName].board[lane].hp * 0.45 : -card.value * 0.55;
  if (sim.phase === 'over' && sim.winner === sideName) score += 100;
  if (sim.phase === 'over' && sim.winner !== sideName) score -= 100;
  // Holding a shrine the foe already threatens is worth a little extra.
  if (state[foeName].board[lane] && survives) score += 0.8;
  return score;
}

/** All legal plays for a side, best first. */
export function rankedPlays(state, sideName) {
  const plays = [];
  for (const card of state[sideName].hand) {
    for (let lane = 0; lane < RULES.lanes; lane += 1) {
      const score = scorePlay(state, sideName, card.id, lane);
      if (score > -Infinity) plays.push({ cardId: card.id, lane, score, card });
    }
  }
  return plays.sort((a, b) => b.score - a.score);
}

/**
 * Choose up to `playsPerTurn` moves for a side, applying each choice to a
 * clone before judging the next, with a whisper of seeded variety so
 * Kairo is readable but never a metronome.
 */
export function chooseMoves(state, sideName) {
  const sim = cloneState(state);
  const moves = [];
  for (let i = 0; i < RULES.playsPerTurn; i += 1) {
    const ranked = rankedPlays(sim, sideName);
    if (ranked.length === 0) break;
    const jittered = ranked
      .map((p) => ({ ...p, total: p.score + nextRandom(sim) * 0.7 }))
      .sort((a, b) => b.total - a.total);
    const best = jittered[0];
    // Save the hand when nothing on the table is worth a card (unless full).
    if (best.score < 0.4 && sim[sideName].hand.length < RULES.handLimit) break;
    moves.push({ cardId: best.cardId, lane: best.lane });
    playCard(sim, sideName, best.cardId, best.lane);
    if (sim.phase === 'over') break;
  }
  return moves;
}

/**
 * The forecast shown during the player's turn: Kairo's currently favoured
 * suit and shrine, so the player can counter it before it happens.
 */
export function forecastIntent(state) {
  const ranked = rankedPlays(state, 'rival');
  if (ranked.length === 0) return null;
  const best = ranked[0];
  return {
    suit: best.card.suit,
    lane: best.lane,
    laneName: LANE_NAMES[best.lane],
    text: `Kairo favours ${best.card.suit} at the ${LANE_NAMES[best.lane]}`,
  };
}
