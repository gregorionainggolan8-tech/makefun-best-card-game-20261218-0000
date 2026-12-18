// Where everything sits on the 1280x720 table. The renderer draws from
// these rectangles and the input layer hit-tests the same ones, so what
// you see is always exactly what you can click.

export const CARD_W = 124;
export const CARD_H = 176;
export const BOARD_W = 112;
export const BOARD_H = 158;
export const LANE_CENTERS = [430, 640, 850];

export function lanePanelRect(lane) {
  return { x: LANE_CENTERS[lane] - 104, y: 104, w: 208, h: 378 };
}

export function rivalSlotRect(lane) {
  return { x: LANE_CENTERS[lane] - BOARD_W / 2, y: 122, w: BOARD_W, h: BOARD_H };
}

export function playerSlotRect(lane) {
  return { x: LANE_CENTERS[lane] - BOARD_W / 2, y: 306, w: BOARD_W, h: BOARD_H };
}

/** Player hand cards fan along the bottom; the selected one lifts clear. */
export function handCardRect(index, count, selectedIndex) {
  const spacing = count > 5 ? 108 : 126;
  const total = spacing * (count - 1) + CARD_W;
  const startX = 645 - total / 2;
  const lift = index === selectedIndex ? -26 : 0;
  return { x: startX + index * spacing, y: 522 + lift, w: CARD_W, h: CARD_H };
}

/** Kairo's hand: face-down backs across the top. */
export function rivalHandRect(index, count) {
  const w = 56;
  const spacing = 62;
  const total = spacing * (count - 1) + w;
  return { x: 640 - total / 2 + index * spacing, y: 8, w, h: 80 };
}

export function endTurnRect() {
  return { x: 988, y: 540, w: 252, h: 64 };
}

export function helpRect() {
  return { x: 988, y: 616, w: 120, h: 44 };
}

export function restartRect() {
  return { x: 1120, y: 616, w: 120, h: 44 };
}

export function startRect() {
  return { x: 455, y: 560, w: 370, h: 68 };
}

export function rematchRect() {
  return { x: 490, y: 548, w: 300, h: 68 };
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
