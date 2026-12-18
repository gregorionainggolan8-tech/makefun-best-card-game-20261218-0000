// Lantern Duel tuning and the four suits. One place for every number the
// rules, the renderer and the AI agree on, so a balance tweak is one edit.

export const VIEW = { width: 1280, height: 720 };
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// The suit cycle: Ember burns Grove, Grove roots through Stone,
// Stone dams Tide, Tide douses Ember. Opposite suits are neutral.
export const SUITS = {
  ember: { name: 'Ember', color: '#ff5a3c', dark: '#7c2413', beats: 'grove', icon: 'flame' },
  grove: { name: 'Grove', color: '#4ade80', dark: '#14532d', beats: 'stone', icon: 'leaf' },
  stone: { name: 'Stone', color: '#fbbf24', dark: '#713f12', beats: 'tide', icon: 'diamond' },
  tide: { name: 'Tide', color: '#38b6ff', dark: '#0c3a5c', beats: 'ember', icon: 'droplet' },
  wild: { name: 'Wild', color: '#e879f9', dark: '#581c5e', beats: null, icon: 'lantern' },
};
export const SUIT_ORDER = ['ember', 'grove', 'stone', 'tide'];

// Card names by value (2..9), one ladder per suit.
export const CARD_NAMES = {
  ember: ['Spark', 'Cinder', 'Kindling', 'Flame', 'Blaze', 'Pyre', 'Inferno', 'Sunheart'],
  grove: ['Seed', 'Sprout', 'Fern', 'Branch', 'Canopy', 'Bloom', 'Elderwood', 'Worldroot'],
  stone: ['Pebble', 'Flint', 'Boulder', 'Crag', 'Bastion', 'Monolith', 'Mountain', 'Earthheart'],
  tide: ['Ripple', 'Droplet', 'Current', 'Wave', 'Surge', 'Deep', 'Moonsea', 'Tideheart'],
  wild: ['Wild Lantern'],
};

export const RULES = {
  maxLife: 28,
  lanes: 3,
  openingHand: 5,
  handLimit: 7,
  drawPerTurn: 2,
  baseEnergy: 5,
  maxEnergy: 7,
  energyGrowthEveryRounds: 3,
  playsPerTurn: 2,
  suitBonus: 3,
  harmonyBonus: 2,
  maxRounds: 12,
  wildValue: 5,
  wildsPerDeck: 2,
};

export const LANE_NAMES = ['West Shrine', 'Moon Shrine', 'East Shrine'];

export const PALETTE = {
  night: '#141126',
  nightDeep: '#0b0918',
  table: '#1e2a4a',
  tableEdge: '#2c3d68',
  panel: 'rgba(16,14,38,0.82)',
  panelEdge: 'rgba(148,163,255,0.35)',
  parchment: '#fdf6e3',
  ink: '#23203a',
  text: '#f3f0ff',
  muted: '#b8b3d9',
  gold: '#ffd166',
  heart: '#ff4d6d',
  energy: '#7dd3fc',
  good: '#4ade80',
  bad: '#ff6b6b',
};

export const RIVAL_NAME = 'Kairo, Lantern Keeper';
export const BEST_KEY = 'lantern-duel.best';
