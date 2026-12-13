// Ten tools that change the route, eight hazards that punish a wrong
// turn, and twelve quests counted across the whole 48-level run.
export const TOOLS = [
  { id: 'key', label: 'Gate Key', glyph: 'K', colour: '#ffd23e', effect: 'Opens the locked Glow Gate' },
  { id: 'shield', label: 'Bark Shield', glyph: 'S', colour: '#7fd4ff', effect: 'Blocks one hazard hit' },
  { id: 'boots', label: 'Swift Boots', glyph: 'B', colour: '#ff9d5c', effect: 'Bram runs 60% faster' },
  { id: 'compass', label: 'Gate Compass', glyph: 'C', colour: '#c792ff', effect: 'Arrow points along the true route' },
  { id: 'map', label: 'Trail Map', glyph: 'M', colour: '#8fe388', effect: 'Fills the minimap to 100%' },
  { id: 'clock', label: 'Sun Clock', glyph: '+', colour: '#ffe873', effect: 'Adds 10 seconds at once' },
  { id: 'magnet', label: 'Berry Magnet', glyph: 'U', colour: '#ff7fa5', effect: 'Pulls nearby berries in' },
  { id: 'torch', label: 'Ember Torch', glyph: 'T', colour: '#ffb02e', effect: 'Burns the fog away' },
  { id: 'spring', label: 'Bounce Spring', glyph: '^', colour: '#6ee7c8', effect: 'Leap over one wall' },
  { id: 'bell', label: 'Checkpoint Bell', glyph: '!', colour: '#f7f0d0', effect: 'Respawn here after a hit' },
];

export const HAZARDS = [
  { id: 'fox', label: 'Sneak Fox', behaviour: 'chases Bram cell by cell', colour: '#e8641e' },
  { id: 'owl', label: 'Watch Owl', behaviour: 'patrols, then dives', colour: '#7b4a9e' },
  { id: 'boar', label: 'Bramble Boar', behaviour: 'charges in straight lines', colour: '#8c5a3d' },
  { id: 'thorn', label: 'Thorn Patch', behaviour: 'static trap, costs 5 seconds', colour: '#2c7438' },
  { id: 'gate', label: 'Swing Gate', behaviour: 'a wall that opens and shuts', colour: '#5c6b7a' },
  { id: 'fog', label: 'Fog Bank', behaviour: 'hides corridors until lit', colour: '#9fb6c9' },
  { id: 'wasp', label: 'Berry Wasp', behaviour: 'guards the richest berry patch', colour: '#e8b81e' },
  { id: 'mole', label: 'Tunnel Mole', behaviour: 'pops up beside Bram', colour: '#6b4a3a' },
];

export const QUESTS = [
  { id: 'first-gate', label: 'Reach your first Glow Gate', target: 1, unit: 'gates' },
  { id: 'berry-50', label: 'Gather 50 berries', target: 50, unit: 'berries' },
  { id: 'berry-200', label: 'Gather 200 berries', target: 200, unit: 'berries' },
  { id: 'no-hit', label: 'Finish a maze untouched', target: 1, unit: 'clean runs' },
  { id: 'swift', label: 'Finish with 60s to spare', target: 1, unit: 'swift runs' },
  { id: 'worlds-3', label: 'Clear 3 worlds', target: 3, unit: 'worlds' },
  { id: 'worlds-6', label: 'Clear all 6 worlds', target: 6, unit: 'worlds' },
  { id: 'tools-10', label: 'Use every one of the 10 tools', target: 10, unit: 'tools' },
  { id: 'stars-30', label: 'Earn 30 stars', target: 30, unit: 'stars' },
  { id: 'stars-100', label: 'Earn 100 stars', target: 100, unit: 'stars' },
  { id: 'steps-5000', label: 'Walk 5,000 steps', target: 5000, unit: 'steps' },
  { id: 'wild-win', label: 'Win a maze on WILD', target: 1, unit: 'wild wins' },
];

export function starsForRun(timeLeft, berriesGot, berriesTotal, hits) {
  let stars = 1;
  if (timeLeft >= 25) stars += 1;
  if (berriesTotal > 0 && berriesGot >= Math.ceil(berriesTotal * 0.7) && hits === 0) stars += 1;
  return Math.min(3, stars);
}

export function scoreForRun(timeLeft, berriesGot, steps, hits) {
  return Math.max(0, Math.round(4000 + timeLeft * 55 + berriesGot * 180 - steps * 4 - hits * 350));
}
