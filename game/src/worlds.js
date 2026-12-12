// The campaign atlas: 4 themed vault worlds, 6 named levels each.
// Every level carries its own fixed seed, grid size, par time and the
// hazard/tool mix that makes it harder than the one before it.

export const WORLDS = [
  {
    id: 'ember', name: 'EMBER VAULT', tagline: 'Warm stone, first sparks',
    floorA: '#2b1408', floorB: '#331a0b', wallTop: '#b45309', wallSide: '#7c2d12',
    wallEdge: '#fbbf24', accent: '#fb923c', glow: '#fde68a', panel: '#1d0f06',
  },
  {
    id: 'verdant', name: 'VERDANT HOLLOW', tagline: 'Roots grow through the walls',
    floorA: '#0a2013', floorB: '#0e2a18', wallTop: '#15803d', wallSide: '#14532d',
    wallEdge: '#4ade80', accent: '#22c55e', glow: '#bbf7d0', panel: '#07170d',
  },
  {
    id: 'abyssal', name: 'ABYSSAL GLASS', tagline: 'Cold light under deep water',
    floorA: '#06182b', floorB: '#092036', wallTop: '#0369a1', wallSide: '#0c2d4d',
    wallEdge: '#38bdf8', accent: '#0ea5e9', glow: '#bae6fd', panel: '#04101e',
  },
  {
    id: 'violet', name: 'VIOLET CROWN', tagline: 'The last vault keeps its crown',
    floorA: '#1c0b2e', floorB: '#230f38', wallTop: '#7e22ce', wallSide: '#3b0764',
    wallEdge: '#e879f9', accent: '#c026d3', glow: '#f5d0fe', panel: '#130722',
  },
];

// name, cols, rows, par seconds, braid (extra loops), fog radius in cells
// (0 = fully lit), and counts for each hazard/tool family.
const LEVEL_ROWS = [
  ['First Spark', 15, 11, 35, 2, 0], ['Cinder Steps', 17, 12, 42, 3, 0],
  ['Ashen Cross', 19, 13, 50, 3, 0], ['Ember Spiral', 21, 14, 58, 4, 0],
  ['Coalheart Gate', 23, 15, 68, 4, 0], ['Forge of Echoes', 25, 16, 78, 5, 0],
  ['Mossy Threshold', 19, 13, 52, 4, 0], ['Fern Labyrinth', 21, 14, 60, 4, 0],
  ['Rootbound Halls', 23, 15, 70, 5, 0], ['Canopy Dark', 25, 16, 80, 5, 7],
  ['Thornwarden Path', 27, 17, 92, 6, 7], ['Heartwood Vault', 29, 18, 104, 6, 6],
  ['Glass Shore', 23, 15, 74, 5, 7], ['Tide Channels', 25, 16, 84, 6, 6],
  ['Sunken Archive', 27, 17, 96, 6, 6], ['Pressure Deep', 29, 18, 108, 7, 5],
  ['Leviathan Loop', 31, 19, 122, 7, 5], ['The Drowned Crown', 33, 20, 138, 8, 5],
  ['Amethyst Entry', 27, 17, 100, 6, 6], ['Mirror Galleries', 29, 18, 112, 7, 5],
  ['Gloom Conservatory', 31, 19, 126, 7, 5], ['Crownshard Maze', 33, 20, 142, 8, 4],
  ['The Violet Gauntlet', 35, 21, 158, 8, 4], ['Throne of Prisms', 37, 22, 180, 9, 4],
];

export const LEVELS = LEVEL_ROWS.map((row, i) => {
  const world = Math.floor(i / 6);
  const step = i % 6;
  return {
    index: i,
    world,
    name: row[0],
    cols: row[1],
    rows: row[2],
    par: row[3],
    braid: row[4],
    fog: row[5],
    seed: 'prism-level-' + (i + 1),
    gems: 6 + step + world * 2,
    patrollers: step >= 1 ? 1 + Math.floor((step + world) / 3) : 0,
    chasers: world >= 1 && step >= 2 ? 1 + Math.floor((world + step) / 4) : 0,
    sentries: step >= 3 ? 1 + world : 0,
    traps: step >= 2 ? 2 + step + world : 0,
    gates: step >= 4 ? 1 + Math.floor(world / 2) : 0,
    wisps: row[5] > 0 ? 1 + Math.floor(world / 2) : 0,
    doors: step >= 3 ? 1 : 0,
    torches: row[5] > 0 ? 2 : 1,
    clocks: 1 + (step >= 4 ? 1 : 0),
  };
});

export const MODES = [
  { id: 'campaign', name: 'CAMPAIGN', blurb: '24 vaults, 4 worlds, stars and best times' },
  { id: 'sprint', name: 'TIMED SPRINT', blurb: '90 seconds on the clock, chain vaults for +time' },
  { id: 'daily', name: 'DAILY ENDLESS', blurb: 'One date seed for everyone, deeper every exit' },
];

export const DIFFICULTIES = [
  { id: 'calm', name: 'CALM', enemySpeed: 0.7, fogBonus: 2, timeBonus: 15, scoreMul: 1 },
  { id: 'keen', name: 'KEEN', enemySpeed: 1.0, fogBonus: 0, timeBonus: 0, scoreMul: 2 },
  { id: 'fierce', name: 'FIERCE', enemySpeed: 1.45, fogBonus: -1, timeBonus: -10, scoreMul: 3 },
];

export function difficultyById(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1];
}

export function levelLabel(level) {
  return 'LEVEL ' + (level.index + 1) + ' / 24';
}
