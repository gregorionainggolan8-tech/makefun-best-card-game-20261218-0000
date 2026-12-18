// Match state and turn flow. The engine owns the truth; the renderer and
// the AI only read it. Every action returns events so the presentation
// layer can animate exactly what the rules decided.

import { LANE_NAMES, RULES, SUITS } from './config.js';
import { buildDeck, drawCards } from './deck.js';
import { comboKind, resolveClash, strikeDamage } from './rules.js';

function makeSide() {
  return {
    life: RULES.maxLife,
    energy: RULES.baseEnergy,
    hand: [],
    deck: [],
    discard: [],
    board: [null, null, null],
    playsThisTurn: 0,
    firstCardThisTurn: null,
    stats: { damage: 0, destructions: 0, combos: 0, cardsPlayed: 0, score: 0 },
  };
}

export function otherSide(sideName) {
  return sideName === 'player' ? 'rival' : 'player';
}

export function createGame(seed) {
  const state = {
    seed: (seed >>> 0) || 1,
    round: 1,
    turn: 'player',
    phase: 'play',
    winner: null,
    winReason: '',
    player: makeSide(),
    rival: makeSide(),
    log: [],
    turnsTaken: 0,
  };
  state.player.deck = buildDeck(state);
  state.rival.deck = buildDeck(state);
  drawCards(state, state.player, RULES.openingHand);
  drawCards(state, state.rival, RULES.openingHand);
  pushLog(state, 'The lanterns are lit. Your move first.');
  return state;
}

export function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40); // keep the tail
}

function energyForRound(round) {
  const grown = RULES.baseEnergy + Math.floor((round - 1) / RULES.energyGrowthEveryRounds);
  return Math.min(RULES.maxEnergy, grown);
}

/** Why a card cannot be played into a lane right now, or null when it can. */
export function playBlocker(state, sideName, card, lane) {
  const side = state[sideName];
  if (state.phase !== 'play') return 'The duel is over.';
  if (state.turn !== sideName) return 'Not your turn.';
  if (side.playsThisTurn >= RULES.playsPerTurn) return 'Two cards per turn is the limit.';
  if (card.cost > side.energy) return 'Not enough energy.';
  if (side.board[lane]) return 'Your card already holds that shrine.';
  return null;
}

/**
 * Play a hand card into a lane. An empty opposing slot means a direct
 * strike; an occupied one means a clash. Returns the events that happened.
 */
export function playCard(state, sideName, cardId, lane) {
  const side = state[sideName];
  const foeName = otherSide(sideName);
  const foe = state[foeName];
  const index = side.hand.findIndex((c) => c.id === cardId);
  if (index < 0) return [{ type: 'blocked', reason: 'Card not in hand.' }];
  const card = side.hand[index];
  const blocker = playBlocker(state, sideName, card, lane);
  if (blocker) return [{ type: 'blocked', reason: blocker }];

  side.hand.splice(index, 1);
  side.energy -= card.cost;
  side.playsThisTurn += 1;
  side.stats.cardsPlayed += 1;
  const events = [{ type: 'play', side: sideName, card, lane }];

  const combo = comboKind(side.firstCardThisTurn, card);
  if (side.playsThisTurn === 1) side.firstCardThisTurn = card;
  if (combo) {
    side.stats.combos += 1;
    side.stats.score += 15;
    events.push({ type: 'combo', side: sideName, kind: combo, card, lane });
    pushLog(state, combo === 'harmony'
      ? `Harmony! ${card.name} burns brighter (+${RULES.harmonyBonus} power).`
      : `Flow! ${card.name} follows the rhythm — draw a card.`);
    if (combo === 'flow') drawCards(state, side, 1);
  }

  const defender = foe.board[lane];
  if (!defender) {
    card.hp = card.value;
    side.board[lane] = card;
    const damage = strikeDamage(card);
    foe.life -= damage;
    side.stats.damage += damage;
    side.stats.score += damage * 10;
    events.push({ type: 'strike', side: sideName, card, lane, damage });
    pushLog(state, `${card.name} strikes the ${LANE_NAMES[lane]} for ${damage}.`);
  } else {
    const result = resolveClash(card, defender, combo === 'harmony');
    events.push({ type: 'clash', side: sideName, card, defender, lane, ...result });
    if (result.defenderHp <= 0) {
      foe.board[lane] = null;
      foe.discard.push(defender);
      side.stats.destructions += 1;
      side.stats.score += 25;
      events.push({ type: 'destroy', side: foeName, card: defender, lane });
    } else {
      defender.hp = result.defenderHp;
    }
    if (result.attackerHp > 0) {
      card.hp = result.attackerHp;
      side.board[lane] = card;
    } else {
      side.discard.push(card);
      foe.stats.destructions += 1;
      foe.stats.score += 25;
      events.push({ type: 'destroy', side: sideName, card, lane });
    }
    if (result.damageToDefenderOwner > 0) {
      foe.life -= result.damageToDefenderOwner;
      side.stats.damage += result.damageToDefenderOwner;
      side.stats.score += result.damageToDefenderOwner * 10;
    }
    if (result.damageToAttackerOwner > 0) {
      side.life -= result.damageToAttackerOwner;
      foe.stats.damage += result.damageToAttackerOwner;
      foe.stats.score += result.damageToAttackerOwner * 10;
    }
    pushLog(state, `Clash at ${LANE_NAMES[lane]}: ${card.name} ${result.atkPower} vs ${defender.name} ${result.defPower}.`);
  }
  checkGameOver(state, events);
  return events;
}

/** End the current side's turn; the other side draws and refills energy. */
export function endTurn(state) {
  if (state.phase !== 'play') return [];
  const events = [{ type: 'turn', side: otherSide(state.turn) }];
  state.turnsTaken += 1;
  state.turn = otherSide(state.turn);
  if (state.turn === 'player') state.round += 1;
  const side = state[state.turn];
  side.playsThisTurn = 0;
  side.firstCardThisTurn = null;
  side.energy = energyForRound(state.round);
  const drawn = drawCards(state, side, RULES.drawPerTurn);
  if (drawn > 0) events.push({ type: 'draw', side: state.turn, count: drawn });
  pushLog(state, state.turn === 'player' ? `Round ${state.round} — your move.` : 'Kairo studies the lanterns…');
  if (state.round > RULES.maxRounds) finishByLife(state, events);
  checkGameOver(state, events);
  return events;
}

function finishByLife(state, events) {
  if (state.phase !== 'play') return;
  const p = state.player;
  const r = state.rival;
  let winner;
  if (p.life !== r.life) winner = p.life > r.life ? 'player' : 'rival';
  else {
    const boardPower = (s) => s.board.reduce((sum, c) => sum + (c ? c.hp : 0), 0);
    winner = boardPower(p) > boardPower(r) ? 'player' : 'rival';
  }
  state.phase = 'over';
  state.winner = winner;
  state.winReason = `After ${RULES.maxRounds} rounds, the brighter lantern wins.`;
  events.push({ type: 'over', winner });
}

export function checkGameOver(state, events = []) {
  if (state.phase !== 'play') return events;
  const p = state.player.life;
  const r = state.rival.life;
  if (p > 0 && r > 0) return events;
  state.phase = 'over';
  state.winner = r <= 0 && p > 0 ? 'player' : 'rival';
  state.winReason = state.winner === 'player'
    ? 'Kairo\'s last lantern gutters out.'
    : 'Your lanterns fade into the night.';
  pushLog(state, state.winner === 'player' ? 'Victory! The shrine is yours.' : 'Defeat. Kairo keeps the flame.');
  events.push({ type: 'over', winner: state.winner });
  return events;
}

/** Short label for a suit, used in logs and the forecast banner. */
export function suitLabel(suit) {
  return SUITS[suit].name;
}
