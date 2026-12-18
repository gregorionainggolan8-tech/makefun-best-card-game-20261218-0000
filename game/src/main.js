// Boot and game loop for Lantern Duel. Main owns the view (screen,
// selection, effects), turns input intents into engine calls, animates
// the events the engine returns, and sequences Kairo's turn move by move.

import { chooseMoves, forecastIntent } from './ai.js';
import { initAudio, playSound } from './audio.js';
import { BEST_KEY, SUITS } from './config.js';
import { addFloater, addGhost, addShake, burst, makeEffects, showBanner, stepEffects } from './effects.js';
import { createGame, endTurn, playCard } from './engine.js';
import { clickIntent, hoverLaneAt, keyIntent, toTableCoords } from './input.js';
import { handCardRect, LANE_CENTERS, playerSlotRect, rivalHandRect, rivalSlotRect } from './layout.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = 1280;
canvas.height = 720;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 7) || 7;

const view = {
  screen: 'title',
  state: createGame(shotSeed),
  fx: makeEffects(),
  selected: -1,
  hoverLane: -1,
  help: false,
  time: 0,
  best: Number(localStorage.getItem(BEST_KEY) || 0),
  forecast: null,
  message: '',
};
let aiBusy = false;
let duelSeed = shotSeed;

function announce(text) {
  statusLine.textContent = text;
}

function refreshForecast() {
  view.forecast = view.state.phase === 'play' && view.state.turn === 'player'
    ? forecastIntent(view.state)
    : null;
}

function startDuel(seed) {
  duelSeed = seed;
  view.state = createGame(seed);
  view.fx = makeEffects();
  view.screen = 'play';
  view.selected = -1;
  view.message = 'Click a card, then a shrine.';
  aiBusy = false;
  refreshForecast();
  announce('Lantern Duel started. Your turn.');
}

/** Turn engine events into floaters, particles, banners and sound. */
function presentEvents(events, fromRect) {
  const state = view.state;
  for (const event of events) {
    if (event.type === 'play') {
      const to = event.side === 'player' ? playerSlotRect(event.lane) : rivalSlotRect(event.lane);
      if (fromRect) addGhost(view.fx, event.card, fromRect, to);
      playSound('play');
    } else if (event.type === 'combo') {
      showBanner(view.fx, event.kind === 'harmony' ? 'HARMONY +2!' : 'FLOW — DRAW!', '#ffd166');
      playSound('combo');
    } else if (event.type === 'strike') {
      const x = LANE_CENTERS[event.lane];
      const y = event.side === 'player' ? 70 : 560;
      addFloater(view.fx, x, y, `-${event.damage} ♥`, '#ff6b6b', 40);
      burst(view.fx, x, event.side === 'player' ? 150 : 390, SUITS[event.card.suit].color, 20);
      addShake(view.fx, 3);
      playSound('strike');
    } else if (event.type === 'clash') {
      const x = LANE_CENTERS[event.lane];
      addFloater(view.fx, x, 262, `${event.atkPower} ⚔ ${event.defPower}`, '#ffffff', 30);
      burst(view.fx, x, 293, '#ffd166', 30);
      addShake(view.fx, 5);
      playSound('clash');
      if (event.damageToDefenderOwner > 0) {
        addFloater(view.fx, x, event.side === 'player' ? 70 : 560, `-${event.damageToDefenderOwner} ♥`, '#ff6b6b', 36);
      }
      if (event.damageToAttackerOwner > 0) {
        addFloater(view.fx, x, event.side === 'player' ? 560 : 70, `-${event.damageToAttackerOwner} ♥`, '#ff6b6b', 32);
        if (event.side === 'player') playSound('hurt');
      }
    } else if (event.type === 'destroy') {
      const rect = event.side === 'player' ? playerSlotRect(event.lane) : rivalSlotRect(event.lane);
      burst(view.fx, rect.x + rect.w / 2, rect.y + rect.h / 2, SUITS[event.card.suit].color, 26);
      addFloater(view.fx, rect.x + rect.w / 2, rect.y + 30, 'SHATTERED', '#ffb59d', 24);
    } else if (event.type === 'over') {
      view.screen = 'over';
      const won = event.winner === 'player';
      playSound(won ? 'win' : 'lose');
      if (won) {
        for (let i = 0; i < 5; i += 1) {
          burst(view.fx, 300 + i * 170, 160 + (i % 3) * 80,
            ['#ffd166', '#ff5a3c', '#4ade80', '#38b6ff', '#e879f9'][i], 34);
        }
        if (state.player.stats.score > view.best) {
          view.best = state.player.stats.score;
          localStorage.setItem(BEST_KEY, String(view.best));
        }
      }
      announce(won ? 'Victory! Kairo\'s lanterns are out.' : 'Defeat. Kairo keeps the flame.');
    }
  }
}

function tryPlaySelected(lane) {
  const state = view.state;
  if (state.turn !== 'player' || aiBusy || view.selected < 0) return;
  const card = state.player.hand[view.selected];
  if (!card) return;
  const from = handCardRect(view.selected, state.player.hand.length, view.selected);
  const events = playCard(state, 'player', card.id, lane);
  if (events[0] && events[0].type === 'blocked') {
    view.message = events[0].reason;
    announce(events[0].reason);
    return;
  }
  view.selected = -1;
  view.message = state.player.playsThisTurn >= 2 ? 'Two cards played — end your turn.' : 'Play another card or end your turn.';
  presentEvents(events, from);
  refreshForecast();
}

function runRivalTurn() {
  const state = view.state;
  if (state.phase !== 'play' || state.turn !== 'rival') return;
  aiBusy = true;
  const moves = chooseMoves(state, 'rival');
  let step = 0;
  const playNext = () => {
    if (view.state !== state) return; // restarted mid-turn
    if (step < moves.length && state.phase === 'play') {
      const move = moves[step];
      step += 1;
      const handIndex = Math.max(0, state.rival.hand.findIndex((c) => c.id === move.cardId));
      const from = rivalHandRect(handIndex, Math.max(1, state.rival.hand.length));
      const events = playCard(state, 'rival', move.cardId, move.lane);
      presentEvents(events, { ...from, w: 112, h: 158 });
      setTimeout(playNext, 950);
      return;
    }
    aiBusy = false;
    if (state.phase === 'play') {
      presentEvents(endTurn(state));
      view.message = 'Your move — counter the forecast!';
      playSound('turn');
      refreshForecast();
      announce(`Round ${state.round}. Your turn.`);
    }
  };
  setTimeout(playNext, 750);
}

function handleIntent(intent) {
  if (!intent) return;
  initAudio();
  if (intent.type === 'help') {
    view.help = !view.help;
    return;
  }
  if (view.help) return;
  if (intent.type === 'start' || intent.type === 'rematch' || intent.type === 'restart') {
    startDuel(((Date.now() % 100000) ^ (duelSeed * 31)) + 1);
    playSound('turn');
    return;
  }
  if (view.screen !== 'play' || aiBusy) return;
  if (intent.type === 'select') {
    if (intent.index < view.state.player.hand.length) {
      view.selected = view.selected === intent.index ? -1 : intent.index;
      playSound('select');
      const card = view.state.player.hand[intent.index];
      if (card) announce(`${card.name}, value ${card.value}, cost ${card.cost}. Choose a shrine.`);
    }
  } else if (intent.type === 'moveSelection') {
    const count = view.state.player.hand.length;
    if (count > 0) {
      view.selected = ((view.selected + intent.delta) % count + count) % count;
      playSound('select');
    }
  } else if (intent.type === 'lane') {
    if (view.selected < 0) {
      view.message = 'Select a card first, then a shrine.';
    } else {
      tryPlaySelected(intent.lane);
    }
  } else if (intent.type === 'endTurn') {
    if (view.state.turn !== 'player') return;
    view.selected = -1;
    view.forecast = null;
    view.message = 'Kairo studies the lanterns…';
    presentEvents(endTurn(view.state));
    runRivalTurn();
  }
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toTableCoords(canvas, event);
  handleIntent(clickIntent(view, x, y));
});
canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toTableCoords(canvas, event);
  view.hoverLane = view.screen === 'play' ? hoverLaneAt(x, y) : -1;
});
window.addEventListener('keydown', (event) => {
  const intent = keyIntent(view, event.key);
  if (intent) {
    event.preventDefault();
    handleIntent(intent);
  }
});

if (shotName) {
  stageShot(shotName, view, shotSeed);
  view.time = 2.4; // a fixed, flattering moment for the lantern sway
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) {
    view.time += dt;
    stepEffects(view.fx, dt);
  }
  drawScene(ctx, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void duelSeed;
