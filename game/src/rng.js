// A tiny seeded random source kept as a plain number inside the game
// state, so a whole match can be cloned, replayed and screenshot-staged
// deterministically from one seed.

/** Advance the state's seed (xorshift32) and return a float in [0, 1). */
export function nextRandom(state) {
  let s = state.seed >>> 0;
  s ^= s << 13;
  s ^= s >>> 17;
  s ^= s << 5;
  state.seed = s >>> 0;
  return (state.seed >>> 8) / 16777216;
}

/** Integer in [0, n). */
export function randomInt(state, n) {
  return Math.floor(nextRandom(state) * n);
}

/** Fisher-Yates shuffle driven by the state's seed. */
export function shuffle(state, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = randomInt(state, i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}
