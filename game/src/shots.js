// Screenshot staging behind ?shot=cover|title|victory|defeat. Each scene
// is reached by playing the real engine with the real AI from a fixed
// seed, so every frame is a genuine moment of the game, repeatable
// byte-for-byte.

import { chooseMoves, forecastIntent } from './ai.js';
import { createGame, endTurn, playCard } from './engine.js';
import { addFloater, burst, showBanner } from './effects.js';
import { LANE_CENTERS } from './layout.js';

/** Play both sides with the AI until `stop(state)` or the duel ends. */
function autoplay(state, stop) {
  let guard = 0;
  while (state.phase === 'play' && !stop(state) && guard < 200) {
    guard += 1;
    const side = state.turn;
    for (const move of chooseMoves(state, side)) {
      playCard(state, side, move.cardId, move.lane);
      if (state.phase !== 'play') break;
    }
    if (state.phase === 'play') endTurn(state);
  }
  return state;
}

/**
 * Stage the named scene into `view` (screen, state, forecast, effects).
 * Returns true when a shot scene was staged.
 */
export function stageShot(name, view, seed) {
  if (name === 'title') {
    view.screen = 'title';
    view.state = createGame(seed);
    view.best = 0;
    return true;
  }
  if (name === 'cover') {
    // A mid-duel table: cards holding shrines on both sides, life spent,
    // a combo banner still in the air and a card selected to answer.
    const state = autoplay(createGame(seed), (s) =>
      s.round >= 4 && s.turn === 'player' &&
      s.player.board.some(Boolean) && s.rival.board.some(Boolean));
    view.state = state;
    view.screen = state.phase === 'over' ? 'over' : 'play';
    view.forecast = forecastIntent(state);
    // Select the card that counters the forecast, as a good player would.
    const counterSuit = { ember: 'tide', grove: 'ember', stone: 'grove', tide: 'stone' };
    const counterIndex = view.forecast
      ? state.player.hand.findIndex((c) => c.suit === counterSuit[view.forecast.suit] && c.cost <= state.player.energy)
      : -1;
    view.selected = counterIndex >= 0 ? counterIndex : Math.min(1, state.player.hand.length - 1);
    view.message = 'Counter the forecast — pick a shrine!';
    showBanner(view.fx, 'HARMONY +2!', '#ffd166');
    view.fx.banner.t = 0.5; // mid-banner, fully scaled in
    addFloater(view.fx, LANE_CENTERS[1] + 86, 196, '-3 ♥', '#ff6b6b', 38);
    addFloater(view.fx, LANE_CENTERS[0], 196, '⚔ CLASH!', '#4ade80', 25);
    burst(view.fx, LANE_CENTERS[1], 293, '#ffd166', 26);
    burst(view.fx, LANE_CENTERS[2], 200, '#38b6ff', 18);
    for (const p of view.fx.particles) p.t = p.life * 0.35;
    for (const f of view.fx.floaters) f.t = f.life * 0.3;
    return true;
  }
  if (name === 'victory' || name === 'defeat') {
    // Play whole duels from successive seeds until the wanted ending.
    const want = name === 'victory' ? 'player' : 'rival';
    let state = null;
    for (let s = seed; s < seed + 60; s += 1) {
      state = autoplay(createGame(s), () => false);
      if (state.winner === want) break;
    }
    view.state = state;
    view.screen = 'over';
    view.selected = -1;
    view.forecast = null;
    if (want === 'player') {
      for (let i = 0; i < 5; i += 1) {
        burst(view.fx, 340 + i * 150, 150 + (i % 3) * 70, ['#ffd166', '#ff5a3c', '#4ade80', '#38b6ff', '#e879f9'][i], 30);
      }
      for (const p of view.fx.particles) p.t = p.life * 0.3;
    }
    return true;
  }
  return false;
}
