// Mouse and keyboard mapping. Input only translates gestures into game
// intents (select, play to lane, end turn); main.js decides what they do.

import {
  endTurnRect, handCardRect, helpRect, lanePanelRect, pointInRect,
  rematchRect, restartRect, startRect,
} from './layout.js';

/** Convert a pointer event to logical 1280x720 table coordinates. */
export function toTableCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

/**
 * What a click at (x, y) means on the current screen, or null.
 * Intents: start, rematch, select {index}, lane {lane}, endTurn, help, restart.
 */
export function clickIntent(view, x, y) {
  if (view.help) return { type: 'help' };
  if (view.screen === 'title') {
    return pointInRect(x, y, startRect()) ? { type: 'start' } : null;
  }
  if (view.screen === 'over') {
    return pointInRect(x, y, rematchRect()) ? { type: 'rematch' } : null;
  }
  const hand = view.state.player.hand;
  for (let i = hand.length - 1; i >= 0; i -= 1) {
    if (pointInRect(x, y, handCardRect(i, hand.length, view.selected))) {
      return { type: 'select', index: i };
    }
  }
  for (let lane = 0; lane < 3; lane += 1) {
    if (pointInRect(x, y, lanePanelRect(lane))) return { type: 'lane', lane };
  }
  if (pointInRect(x, y, endTurnRect())) return { type: 'endTurn' };
  if (pointInRect(x, y, helpRect())) return { type: 'help' };
  if (pointInRect(x, y, restartRect())) return { type: 'restart' };
  return null;
}

/** Which shrine lane the pointer is hovering, for the highlight. */
export function hoverLaneAt(x, y) {
  for (let lane = 0; lane < 3; lane += 1) {
    if (pointInRect(x, y, lanePanelRect(lane))) return lane;
  }
  return -1;
}

/** Keyboard intents: digits select, Q/W/E play, Enter ends, H/R misc. */
export function keyIntent(view, key) {
  const k = key.toLowerCase();
  if (k === 'h') return { type: 'help' };
  if (k === 'r') return { type: view.screen === 'title' ? 'start' : 'restart' };
  if (view.screen === 'title' && (k === 'enter' || k === ' ')) return { type: 'start' };
  if (view.screen === 'over' && (k === 'enter' || k === ' ')) return { type: 'rematch' };
  if (view.screen !== 'play') return null;
  if (/^[1-7]$/.test(k)) return { type: 'select', index: Number(k) - 1 };
  const laneKeys = { q: 0, w: 1, e: 2 };
  if (k in laneKeys) return { type: 'lane', lane: laneKeys[k] };
  if (k === 'enter' || k === ' ') return { type: 'endTurn' };
  if (k === 'arrowleft') return { type: 'moveSelection', delta: -1 };
  if (k === 'arrowright') return { type: 'moveSelection', delta: 1 };
  return null;
}
