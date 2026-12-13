// Six hand-tuned worlds, eight mazes each: 48 levels in all.
// Palettes are chosen so the gold Glow Gate stays the brightest
// object on screen in every world, day or night.
export const WORLDS = [
  { id: 'berrywood', name: 'Berrywood', tagline: 'Sunny hedges, hungry foxes',
    sky: '#bfe8a8', floor: '#f9ecc0', floorAlt: '#f2dc9e', floorDeep: '#e3c47e',
    wallTop: '#3f9e4d', wallGlow: '#79c96f',
    wallSide: '#2c7438', wallShade: '#1e5227', accent: '#e8452c', ink: '#17351f' },
  { id: 'sunset-dunes', name: 'Sunset Dunes', tagline: 'Hot sand, long shadows',
    sky: '#ffd9a0', floor: '#ffedca', floorAlt: '#ffdca6', floorDeep: '#f0b978',
    wallTop: '#e07b39', wallGlow: '#f5a65c',
    wallSide: '#b85a26', wallShade: '#8a3f18', accent: '#7b2d8b', ink: '#3d1c08' },
  { id: 'glacier-pines', name: 'Glacier Pines', tagline: 'Ice corridors, owl patrols',
    sky: '#cfe9f7', floor: '#f2f9fd', floorAlt: '#d9edf7', floorDeep: '#a8cfe4',
    wallTop: '#3d8fb8', wallGlow: '#79bcd9',
    wallSide: '#2a6b8c', wallShade: '#1b4a63', accent: '#e8452c', ink: '#10303f' },
  { id: 'ember-caves', name: 'Ember Caves', tagline: 'Dark stone, glowing cracks',
    sky: '#3a2a3f', floor: '#6b4a63', floorAlt: '#503a50', floorDeep: '#38263d',
    wallTop: '#a06a42', wallGlow: '#d99a5c',
    wallSide: '#6b4028', wallShade: '#472812', accent: '#ffb02e', ink: '#fff3d6' },
  { id: 'moonlit-reef', name: 'Moonlit Reef', tagline: 'Tide pools under a big moon',
    sky: '#274b73', floor: '#c4ece2', floorAlt: '#8accc9', floorDeep: '#5fa8b4',
    wallTop: '#2e7d8c', wallGlow: '#5cb3bd',
    wallSide: '#1f5c69', wallShade: '#0f3644', accent: '#ffd23e', ink: '#0d2b33' },
  { id: 'golden-summit', name: 'Golden Summit', tagline: 'The last gate, above the clouds',
    sky: '#ffe9a8', floor: '#fff8e0', floorAlt: '#ffedb8', floorDeep: '#eec27a',
    wallTop: '#c98a2d', wallGlow: '#e8b45c',
    wallSide: '#9c6a1e', wallShade: '#6e4a12', accent: '#c22e4a', ink: '#3d2806' },
];

export const LEVELS_PER_WORLD = 8;
export const TOTAL_LEVELS = WORLDS.length * LEVELS_PER_WORLD;

export function worldOfLevel(levelNumber) {
  const index = Math.min(WORLDS.length - 1, Math.floor((levelNumber - 1) / LEVELS_PER_WORLD));
  return WORLDS[index];
}

export function levelShape(levelNumber) {
  const step = (levelNumber - 1) % LEVELS_PER_WORLD;
  const worldStep = Math.floor((levelNumber - 1) / LEVELS_PER_WORLD);
  return {
    cols: 11 + Math.floor(step / 2) + (worldStep > 2 ? 2 : 0),
    rows: 8 + Math.floor(step / 3) + (worldStep > 3 ? 1 : 0),
    braid: 0.10 + step * 0.02,
    berries: 14 + step * 2,
    hazards: 2 + Math.floor((levelNumber - 1) / 9),
    timeLimit: 150 - step * 6 - worldStep * 4,
  };
}

export const DIFFICULTIES = [
  { id: 'cozy', label: 'COZY', hazardSpeed: 0.55, timeScale: 1.35, fog: 0, hitCost: 3 },
  { id: 'brave', label: 'BRAVE', hazardSpeed: 0.85, timeScale: 1.0, fog: 0.25, hitCost: 5 },
  { id: 'wild', label: 'WILD', hazardSpeed: 1.2, timeScale: 0.8, fog: 0.55, hitCost: 8 },
];
