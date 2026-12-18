// All drawing for Lantern Duel: the night table, readable cards with
// shape-and-colour suits, both hands, life and score, and the title,
// victory and defeat screens. Pure canvas, no images, no network.

import { FONT, LANE_NAMES, PALETTE, RIVAL_NAME, RULES, SUITS, SUIT_ORDER } from './config.js';
import { easeOut } from './effects.js';
import {
  endTurnRect, handCardRect, helpRect, lanePanelRect, playerSlotRect,
  rematchRect, restartRect, rivalHandRect, rivalSlotRect, startRect,
} from './layout.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** Suit glyphs told apart by shape as well as colour. */
export function drawSuitIcon(ctx, suit, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = size;
  if (suit === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.62, s * 0.55, 0, s * 0.92);
    ctx.bezierCurveTo(-s * 0.62, s * 0.55, -s * 0.75, -s * 0.25, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.25);
    ctx.bezierCurveTo(s * 0.34, s * 0.15, s * 0.28, s * 0.6, 0, s * 0.78);
    ctx.bezierCurveTo(-s * 0.28, s * 0.6, -s * 0.34, s * 0.15, 0, -s * 0.25);
    ctx.fill();
  } else if (suit === 'tide') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.7, -s * 0.1, s * 0.78, s * 0.35, s * 0.55, s * 0.68);
    ctx.bezierCurveTo(s * 0.3, s * 1.0, -s * 0.3, s * 1.0, -s * 0.55, s * 0.68);
    ctx.bezierCurveTo(-s * 0.78, s * 0.35, -s * 0.7, -s * 0.1, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.22, s * 0.35, s * 0.16, s * 0.3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'grove') {
    ctx.beginPath();
    ctx.moveTo(s * 0.8, -s * 0.85);
    ctx.bezierCurveTo(-s * 0.7, -s * 0.7, -s * 0.85, s * 0.55, -s * 0.55, s * 0.9);
    ctx.bezierCurveTo(s * 0.55, s * 0.85, s * 0.9, s * 0.1, s * 0.8, -s * 0.85);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = Math.max(2, s * 0.1);
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.85);
    ctx.quadraticCurveTo(0, 0, s * 0.68, -s * 0.72);
    ctx.stroke();
  } else if (suit === 'stone') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.72, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1.6, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, 0);
    ctx.lineTo(s * 0.72, 0);
    ctx.stroke();
  } else {
    rr(ctx, -s * 0.55, -s * 0.8, s * 1.1, s * 1.6, s * 0.4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillRect(-s * 0.3, -s * 1.05, s * 0.6, s * 0.22);
    ctx.fillRect(-s * 0.3, s * 0.83, s * 0.6, s * 0.22);
  }
  ctx.restore();
}

export function drawCardFace(ctx, card, rect, opts = {}) {
  const suit = SUITS[card.suit];
  const { x, y, w, h } = rect;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.55;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.selected ? 26 : 12;
  ctx.shadowOffsetY = opts.selected ? 14 : 6;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#fffaf0');
  grad.addColorStop(0.55, PALETTE.parchment);
  grad.addColorStop(1, '#f3e3bd');
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 5 : 3.5;
  ctx.strokeStyle = opts.selected ? PALETTE.gold : suit.color;
  ctx.stroke();
  // Suit band across the top.
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = suit.dark;
  ctx.fillRect(x, y, w, h * 0.2);
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y + h * 0.2, w, 4);
  // Faint pattern of suit pips behind the big glyph.
  ctx.globalAlpha = 0.14;
  for (let i = 0; i < 6; i += 1) {
    drawSuitIcon(ctx, card.suit, x + w * (0.2 + (i % 3) * 0.3), y + h * (0.38 + Math.floor(i / 3) * 0.26), w * 0.11, suit.color);
  }
  ctx.globalAlpha = opts.dim ? 0.55 : 1;
  ctx.restore();
  // Cost gem, top-left.
  ctx.beginPath();
  ctx.arc(x + w * 0.17, y + h * 0.1, w * 0.145, 0, Math.PI * 2);
  ctx.fillStyle = opts.unaffordable ? '#8a2f3a' : '#0e7490';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#a5f3fc';
  ctx.stroke();
  text(ctx, String(card.cost), x + w * 0.17, y + h * 0.105, w * 0.19, '#ffffff', 'center', 800);
  // Value, top-right, big enough to read at thumbnail size.
  text(ctx, String(card.value), x + w * 0.83, y + h * 0.105, w * 0.3, '#ffffff', 'center', 800);
  // Big suit glyph in a ring.
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.47, w * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = suit.color + '2e';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = suit.color;
  ctx.stroke();
  drawSuitIcon(ctx, card.suit, x + w / 2, y + h * 0.47, w * 0.21, suit.color);
  // Name and suit at the foot.
  const nameSize = Math.min(16, w * 0.128, (w * 0.94) / (card.name.length * 0.56));
  text(ctx, card.name, x + w / 2, y + h * 0.8, nameSize, PALETTE.ink, 'center', 800);
  text(ctx, suit.name.toUpperCase(), x + w / 2, y + h * 0.905, 11, suit.dark, 'center', 800);
  // Remaining strength on a wounded board card.
  if (opts.onBoard && card.hp < card.value) {
    rr(ctx, x + w * 0.06, y + h * 0.62, w * 0.4, h * 0.13, 8);
    ctx.fillStyle = '#7f1d2d';
    ctx.fill();
    text(ctx, `♥ ${card.hp}`, x + w * 0.26, y + h * 0.69, 15, '#ffffff', 'center', 800);
  }
  ctx.restore();
}

export function drawCardBack(ctx, rect) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 10);
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#312e81');
  grad.addColorStop(1, '#171233');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.gold;
  ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 7);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.stroke();
  drawSuitIcon(ctx, 'wild', x + w / 2, y + h / 2, Math.min(w, h) * 0.26, PALETTE.gold);
  ctx.restore();
}

function drawBackdrop(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, PALETTE.nightDeep);
  grad.addColorStop(0.5, PALETTE.night);
  grad.addColorStop(1, '#1d1440');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Deterministic stars.
  for (let i = 0; i < 110; i += 1) {
    const sx = (i * 173 + 41) % 1280;
    const sy = (i * 97 + 23) % 700;
    const tw = 0.35 + 0.3 * Math.sin(time * 1.6 + i * 1.7);
    ctx.fillStyle = `rgba(226,232,255,${tw.toFixed(3)})`;
    ctx.fillRect(sx, sy, i % 9 === 0 ? 2.6 : 1.6, i % 9 === 0 ? 2.6 : 1.6);
  }
  // Moon.
  ctx.beginPath();
  ctx.arc(1196, 62, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#fef9c3';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1184, 52, 26, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.nightDeep;
  ctx.fill();
  // Hanging lanterns along the top edge.
  const colors = ['#ff5a3c', '#4ade80', '#fbbf24', '#38b6ff', '#e879f9'];
  for (let i = 0; i < 13; i += 1) {
    const lx = 52 + i * 98;
    const sway = Math.sin(time * 1.1 + i * 0.9) * 5;
    const ly = 26 + (i % 3) * 12;
    ctx.strokeStyle = 'rgba(200,190,255,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + sway, ly);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx + sway, ly + 14, 2, lx + sway, ly + 14, 34);
    glow.addColorStop(0, colors[i % colors.length] + '66');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx + sway, ly + 14, 34, 0, Math.PI * 2);
    ctx.fill();
    drawSuitIcon(ctx, 'wild', lx + sway, ly + 14, 13, colors[i % colors.length]);
  }
}

function lifeBar(ctx, x, y, w, life, label) {
  text(ctx, label, x, y - 14, 15, PALETTE.muted, 'left', 700);
  rr(ctx, x, y, w, 18, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const frac = Math.max(0, Math.min(1, life / RULES.maxLife));
  if (frac > 0) {
    rr(ctx, x, y, Math.max(18, w * frac), 18, 9);
    ctx.fillStyle = frac > 0.35 ? PALETTE.heart : '#ff2e4d';
    ctx.fill();
  }
  text(ctx, `♥ ${Math.max(0, life)} / ${RULES.maxLife}`, x + w / 2, y + 9.5, 14, '#ffffff', 'center', 800);
}

function button(ctx, rect, label, fill, ink = '#1b1638', size = 22) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, size, ink, 'center', 800);
}

function drawTable(ctx, view) {
  const { state, selected, hoverLane, forecast, message } = view;
  // Table surface.
  rr(ctx, 308, 96, 664, 394, 26);
  const tg = ctx.createLinearGradient(0, 96, 0, 490);
  tg.addColorStop(0, PALETTE.tableEdge);
  tg.addColorStop(0.5, PALETTE.table);
  tg.addColorStop(1, '#182242');
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,209,102,0.5)';
  ctx.stroke();

  // Rival identity, life and hand across the top.
  panel(ctx, 16, 8, 292, 88);
  drawSuitIcon(ctx, 'wild', 52, 44, 24, PALETTE.gold);
  text(ctx, RIVAL_NAME, 88, 30, 19, PALETTE.text, 'left', 800);
  lifeBar(ctx, 88, 52, 196, state.rival.life, '');
  text(ctx, `Score ${state.rival.stats.score}`, 32, 82, 14, PALETTE.muted, 'left', 700);
  state.rival.hand.forEach((card, i) => {
    drawCardBack(ctx, rivalHandRect(i, state.rival.hand.length));
  });
  panel(ctx, 972, 8, 292, 88);
  text(ctx, `ROUND ${state.round} / ${RULES.maxRounds}`, 1118, 30, 20, PALETTE.gold, 'center', 800);
  text(ctx, state.turn === 'player' ? '★ YOUR TURN' : 'KAIRO PLAYS…', 1118, 60, 19,
    state.turn === 'player' ? PALETTE.good : PALETTE.bad, 'center', 800);
  text(ctx, `Deck ${state.rival.deck.length} · Discard ${state.rival.discard.length}`, 1118, 82, 13, PALETTE.muted, 'center', 600);

  // Lanes and the cards holding them.
  for (let lane = 0; lane < 3; lane += 1) {
    const lp = lanePanelRect(lane);
    const highlighted = hoverLane === lane && selected >= 0;
    rr(ctx, lp.x, lp.y, lp.w, lp.h, 18);
    ctx.fillStyle = highlighted ? 'rgba(255,209,102,0.16)' : 'rgba(10,10,32,0.35)';
    ctx.fill();
    ctx.lineWidth = highlighted ? 3 : 1.5;
    ctx.strokeStyle = highlighted ? PALETTE.gold : 'rgba(148,163,255,0.3)';
    ctx.stroke();
    text(ctx, LANE_NAMES[lane].toUpperCase(), lp.x + lp.w / 2, lp.y + 13, 13, PALETTE.muted, 'center', 800);
    const rivalCard = state.rival.board[lane];
    const playerCard = state.player.board[lane];
    const rs = rivalSlotRect(lane);
    const ps = playerSlotRect(lane);
    if (rivalCard) drawCardFace(ctx, rivalCard, rs, { onBoard: true });
    else emptySlot(ctx, rs, 'Kairo');
    // Clash marker between the slots.
    ctx.beginPath();
    ctx.arc(lp.x + lp.w / 2, 293, 17, 0, Math.PI * 2);
    ctx.fillStyle = rivalCard && playerCard ? '#7f1d2d' : 'rgba(20,18,48,0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();
    text(ctx, '⚔', lp.x + lp.w / 2, 294, 17, PALETTE.gold, 'center', 800);
    if (playerCard) drawCardFace(ctx, playerCard, ps, { onBoard: true });
    else emptySlot(ctx, ps, 'You');
  }

  drawLeftPanel(ctx, view);
  drawRightPanel(ctx, view);

  // Player identity, life, energy.
  panel(ctx, 16, 522, 272, 176);
  text(ctx, 'YOU', 36, 548, 22, PALETTE.text, 'left', 800);
  lifeBar(ctx, 36, 578, 232, state.player.life, 'Your lanterns');
  text(ctx, 'Energy', 36, 628, 15, PALETTE.muted, 'left', 700);
  for (let i = 0; i < RULES.maxEnergy; i += 1) {
    ctx.beginPath();
    ctx.arc(116 + i * 24, 628, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < state.player.energy ? PALETTE.energy : 'rgba(255,255,255,0.14)';
    ctx.fill();
    if (i < state.player.energy) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e0f2fe';
      ctx.stroke();
    }
  }
  text(ctx, `Score ${state.player.stats.score} · Deck ${state.player.deck.length}`, 36, 662, 15, PALETTE.muted, 'left', 700);
  text(ctx, message || 'Click a card, then a shrine.', 36, 686, 13.5, PALETTE.gold, 'left', 700);

  // Player hand.
  state.player.hand.forEach((card, i) => {
    const rect = handCardRect(i, state.player.hand.length, selected);
    const unaffordable = card.cost > state.player.energy || state.turn !== 'player';
    drawCardFace(ctx, card, rect, { selected: i === selected, dim: unaffordable, unaffordable });
    text(ctx, String(i + 1), rect.x + rect.w / 2, rect.y + rect.h + 12, 13, PALETTE.muted, 'center', 700);
  });
  if (state.player.hand.length === 0) {
    text(ctx, 'No cards in hand — end your turn to draw.', 700, 610, 20, PALETTE.muted, 'center', 700);
  }

  // Action buttons.
  const canEnd = state.turn === 'player' && state.phase === 'play';
  button(ctx, endTurnRect(), canEnd ? 'END TURN  ⏎' : 'KAIRO PLAYS…', canEnd ? PALETTE.gold : '#4b4570',
    canEnd ? '#1b1638' : '#cfc9ee', 24);
  button(ctx, helpRect(), 'HELP  H', '#2c2757', PALETTE.text, 17);
  button(ctx, restartRect(), 'RESTART  R', '#2c2757', PALETTE.text, 17);
  void forecast;
}

function emptySlot(ctx, rect, who) {
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fill();
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(200,195,255,0.4)';
  ctx.stroke();
  ctx.setLineDash([]);
  drawSuitIcon(ctx, 'wild', rect.x + rect.w / 2, rect.y + rect.h / 2 - 14, 20, 'rgba(200,195,255,0.35)');
  text(ctx, who, rect.x + rect.w / 2, rect.y + rect.h / 2 + 26, 14, 'rgba(200,195,255,0.55)', 'center', 700);
}

function drawLeftPanel(ctx, view) {
  const { state, forecast } = view;
  panel(ctx, 16, 104, 288, 378);
  text(ctx, 'SUIT CYCLE  +3 POWER', 160, 128, 16, PALETTE.gold, 'center', 800);
  SUIT_ORDER.forEach((suit, i) => {
    const cx = 58 + i * 68;
    drawSuitIcon(ctx, suit, cx, 162, 19, SUITS[suit].color);
    text(ctx, SUITS[suit].name, cx, 192, 12.5, PALETTE.text, 'center', 700);
    if (i < 3) text(ctx, '›', cx + 34, 162, 24, PALETTE.muted, 'center', 800);
  });
  text(ctx, 'Tide douses Ember to close the ring.', 160, 214, 12.5, PALETTE.muted, 'center', 600);

  // Forecast: Kairo's readable intent.
  rr(ctx, 32, 232, 256, 74, 12);
  ctx.fillStyle = 'rgba(255,90,60,0.14)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,138,101,0.6)';
  ctx.stroke();
  text(ctx, '🔮 KAIRO FORECAST', 160, 250, 15, '#ffb59d', 'center', 800);
  if (forecast && state.phase === 'play') {
    drawSuitIcon(ctx, forecast.suit, 62, 282, 15, SUITS[forecast.suit].color);
    text(ctx, `${SUITS[forecast.suit].name} → ${forecast.laneName}`, 86, 282, 16.5, PALETTE.text, 'left', 800);
  } else {
    text(ctx, 'The lanterns are silent…', 160, 282, 15, PALETTE.muted, 'center', 700);
  }

  text(ctx, 'HOW A TURN WORKS', 160, 330, 15, PALETTE.gold, 'center', 800);
  const lines = [
    'Play up to 2 cards, pay their cost.',
    'Empty shrine: strike Kairo directly.',
    'Held shrine: clash, higher power wins.',
    'Same suit twice: Harmony +2 power.',
    'Values in sequence: Flow, draw 1.',
  ];
  lines.forEach((line, i) => text(ctx, line, 34, 356 + i * 24, 13.5, PALETTE.text, 'left', 600));

}

function drawRightPanel(ctx, view) {
  const { state, selected } = view;
  panel(ctx, 976, 104, 288, 378);
  text(ctx, 'DUEL LEDGER', 1120, 128, 16, PALETTE.gold, 'center', 800);
  const rows = [
    ['Damage dealt', state.player.stats.damage, state.rival.stats.damage],
    ['Cards destroyed', state.player.stats.destructions, state.rival.stats.destructions],
    ['Combos', state.player.stats.combos, state.rival.stats.combos],
    ['Cards played', state.player.stats.cardsPlayed, state.rival.stats.cardsPlayed],
  ];
  text(ctx, 'YOU', 1150, 154, 13, PALETTE.good, 'center', 800);
  text(ctx, 'KAIRO', 1216, 154, 13, PALETTE.bad, 'center', 800);
  rows.forEach((row, i) => {
    const y = 182 + i * 30;
    text(ctx, row[0], 996, y, 15, PALETTE.text, 'left', 600);
    text(ctx, String(row[1]), 1150, y, 17, PALETTE.text, 'center', 800);
    text(ctx, String(row[2]), 1216, y, 17, PALETTE.text, 'center', 800);
  });
  rr(ctx, 992, 306, 256, 92, 12);
  ctx.fillStyle = 'rgba(255,209,102,0.1)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,209,102,0.45)';
  ctx.stroke();
  const card = state.player.hand[selected];
  if (card) {
    drawSuitIcon(ctx, card.suit, 1024, 340, 17, SUITS[card.suit].color);
    text(ctx, card.name, 1050, 332, 17, PALETTE.text, 'left', 800);
    text(ctx, `Value ${card.value} · Cost ${card.cost} · ${SUITS[card.suit].name}`, 1050, 358, 14, PALETTE.muted, 'left', 700);
    const beats = SUITS[card.suit].beats;
    text(ctx, beats ? `Beats ${SUITS[beats].name} (+3). Pick a shrine!` : 'Wild: harmony with any suit.', 1120, 382, 13.5, PALETTE.gold, 'center', 700);
  } else {
    text(ctx, 'Select a card from your hand,', 1120, 340, 15, PALETTE.muted, 'center', 700);
    text(ctx, 'then click a shrine to play it.', 1120, 364, 15, PALETTE.muted, 'center', 700);
  }
  const recent = state.log.slice(-2);
  recent.forEach((line, i) => {
    const short = line.length > 36 ? line.slice(0, 35) + '…' : line;
    text(ctx, short, 1120, 428 + i * 24, 13, PALETTE.muted, 'center', 600);
  });
}

function drawEffects(ctx, fx) {
  for (const ghost of fx.ghosts) {
    const t = easeOut(Math.min(1, ghost.t / ghost.life));
    const rect = {
      x: ghost.from.x + (ghost.to.x - ghost.from.x) * t,
      y: ghost.from.y + (ghost.to.y - ghost.from.y) * t - Math.sin(t * Math.PI) * 46,
      w: ghost.from.w + (ghost.to.w - ghost.from.w) * t,
      h: ghost.from.h + (ghost.to.h - ghost.from.h) * t,
    };
    ctx.save();
    ctx.globalAlpha = 0.92;
    drawCardFace(ctx, ghost.card, rect, { selected: true });
    ctx.restore();
  }
  for (const p of fx.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.restore();
  }
  for (const f of fx.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - Math.pow(f.t / f.life, 2));
    ctx.font = `800 ${f.size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,8,30,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  if (fx.banner) {
    const t = fx.banner.t / fx.banner.life;
    const scale = t < 0.18 ? 0.7 + (t / 0.18) * 0.3 : 1;
    ctx.save();
    ctx.globalAlpha = t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1;
    ctx.translate(640, 293);
    ctx.scale(scale, scale);
    ctx.font = `800 38px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(10,8,30,0.9)';
    ctx.strokeText(fx.banner.text, 0, 0);
    ctx.fillStyle = fx.banner.color;
    ctx.fillText(fx.banner.text, 0, 0);
    ctx.restore();
  }
}

const SAMPLE_CARDS = [
  { id: -1, suit: 'ember', value: 8, cost: 3, name: 'Ember Inferno', hp: 8 },
  { id: -2, suit: 'grove', value: 6, cost: 2, name: 'Grove Bloom', hp: 6 },
  { id: -3, suit: 'stone', value: 7, cost: 3, name: 'Stone Monolith', hp: 7 },
  { id: -4, suit: 'tide', value: 9, cost: 3, name: 'Tide Tideheart', hp: 9 },
];

function drawTitle(ctx, view) {
  text(ctx, '✦  A DUEL OF FOUR ELEMENTS  ✦', 640, 84, 19, PALETTE.gold, 'center', 800);
  ctx.save();
  ctx.shadowColor = 'rgba(255,150,60,0.65)';
  ctx.shadowBlur = 34;
  text(ctx, 'LANTERN DUEL', 640, 150, 92, '#fff7e0', 'center', 800);
  ctx.restore();
  text(ctx, 'Outplay Kairo, the Lantern Keeper, across three moonlit shrines.', 640, 208, 21, PALETTE.muted, 'center', 600);
  SAMPLE_CARDS.forEach((card, i) => {
    ctx.save();
    ctx.translate(430 + i * 140, 348);
    ctx.rotate((i - 1.5) * 0.07);
    drawCardFace(ctx, card, { x: -62, y: -88, w: 124, h: 176 }, {});
    ctx.restore();
  });
  panel(ctx, 290, 462, 700, 76);
  text(ctx, 'Ember › Grove › Stone › Tide › Ember   ·   winning suit +3 power', 640, 486, 18, PALETTE.text, 'center', 800);
  text(ctx, `Strike empty shrines, clash for held ones, chain Harmony & Flow combos. First to snuff ${RULES.maxLife} ♥ wins.`, 640, 514, 15.5, PALETTE.muted, 'center', 600);
  button(ctx, startRect(), '▶  LIGHT THE LANTERNS', PALETTE.gold, '#1b1638', 25);
  text(ctx, 'Mouse: click card → click shrine    ·    Keys: 1–7 select · Q W E play · Enter end turn · H help', 640, 664, 15, PALETTE.muted, 'center', 600);
  if (view.best > 0) text(ctx, `Best score: ${view.best}`, 640, 692, 14, PALETTE.gold, 'center', 700);
}

function drawEnd(ctx, view) {
  const { state } = view;
  const won = state.winner === 'player';
  ctx.fillStyle = won ? 'rgba(20,32,18,0.55)' : 'rgba(24,10,22,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 92, 600, 428);
  drawSuitIcon(ctx, 'wild', 640, 168, 42, won ? PALETTE.gold : '#8b87b8');
  ctx.save();
  ctx.shadowColor = won ? 'rgba(255,209,102,0.8)' : 'rgba(120,110,200,0.5)';
  ctx.shadowBlur = 30;
  text(ctx, won ? 'VICTORY!' : 'DEFEAT', 640, 248, 72, won ? '#fff3c4' : '#c9c4ee', 'center', 800);
  ctx.restore();
  text(ctx, state.winReason, 640, 300, 19, PALETTE.muted, 'center', 600);
  text(ctx, `♥ You ${Math.max(0, state.player.life)}  —  Kairo ${Math.max(0, state.rival.life)} ♥`, 640, 342, 24, PALETTE.text, 'center', 800);
  const stats = [
    ['Score', state.player.stats.score],
    ['Damage dealt', state.player.stats.damage],
    ['Cards destroyed', state.player.stats.destructions],
    ['Combos chained', state.player.stats.combos],
    ['Rounds', Math.min(state.round, RULES.maxRounds)],
    ['Cards played', state.player.stats.cardsPlayed],
  ];
  stats.forEach((row, i) => {
    const x = 470 + (i % 3) * 170;
    const y = 392 + Math.floor(i / 3) * 58;
    text(ctx, String(row[1]), x, y, 30, PALETTE.gold, 'center', 800);
    text(ctx, row[0], x, y + 26, 13, PALETTE.muted, 'center', 700);
  });
  button(ctx, rematchRect(), won ? '↻  DUEL AGAIN' : '↻  TRY AGAIN', PALETTE.gold, '#1b1638', 26);
  text(ctx, 'Press Enter or R for a rematch', 640, 644, 15, PALETTE.muted, 'center', 600);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(6,5,20,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 96, 700, 528);
  text(ctx, 'HOW TO PLAY', 640, 140, 36, PALETTE.gold, 'center', 800);
  const lines = [
    `Goal: reduce Kairo from ${RULES.maxLife} ♥ to 0 before round ${RULES.maxRounds} ends.`,
    'Each turn: energy refills, you draw 2, play up to 2 cards.',
    'Card cost is the blue gem; card value is the big number.',
    'Play into an empty shrine to strike Kairo directly.',
    'Play into Kairo\'s shrine to clash: higher power wins,',
    'the winner stays wounded, the margin wounds the loser.',
    'Suit cycle Ember › Grove › Stone › Tide › Ember grants +3.',
    'Second card same suit = Harmony (+2 power).',
    'Second card one value apart = Flow (draw a card).',
    'Wild Lanterns harmonise with every suit.',
    'Watch the forecast: it shows Kairo\'s favoured play — counter it!',
    'Keys: 1–7 select · Q/W/E shrine · Enter end turn · R restart.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 196 + i * 32, 19, PALETTE.text, 'center', 600));
  text(ctx, 'Click anywhere or press H to close', 640, 592, 15, PALETTE.muted, 'center', 700);
}

/** Draw one frame of whichever screen the view is on. */
export function drawScene(ctx, view) {
  ctx.save();
  if (view.fx.shake > 0) {
    const s = view.fx.shake;
    ctx.translate(Math.sin(view.time * 71) * s, Math.cos(view.time * 83) * s * 0.7);
  }
  drawBackdrop(ctx, view.time);
  if (view.screen === 'title') {
    drawTitle(ctx, view);
  } else {
    drawTable(ctx, view);
    if (view.screen === 'over') drawEnd(ctx, view);
  }
  drawEffects(ctx, view.fx);
  if (view.help) drawHelp(ctx);
  ctx.restore();
}
