// The festival atlas: 6 bright themed worlds, 8 named levels each —
// 48 mazes total. Every level carries its own fixed seed, grid size, par
// time and the hazard/tool mix that makes it harder than the one before.

export const WORLDS = [
  {
    id: 'meadow', name: 'SUNNY MEADOW', tagline: 'Picnic grass and party bunting',
    skyTop: '#7dd3fc', skyBottom: '#fef9c3', floorA: '#bbf7d0', floorB: '#86efac',
    wallTop: '#16a34a', wallSide: '#166534', wallEdge: '#dcfce7',
    accent: '#f59e0b', glow: '#14532d', panel: '#fffbeb', decor: '#f472b6',
  },
  {
    id: 'berry', name: 'BERRY SORBET', tagline: 'Raspberry hedges, cream paths',
    skyTop: '#fbcfe8', skyBottom: '#fff7ed', floorA: '#ffe4e6', floorB: '#fecdd3',
    wallTop: '#db2777', wallSide: '#9d174d', wallEdge: '#fff1f2',
    accent: '#7c3aed', glow: '#831843', panel: '#fff7ed', decor: '#facc15',
  },
  {
    id: 'glacier', name: 'SKY SODA GLACIER', tagline: 'Fizzy ice and snowball pines',
    skyTop: '#38bdf8', skyBottom: '#e0f2fe', floorA: '#f0f9ff', floorB: '#bae6fd',
    wallTop: '#0284c7', wallSide: '#075985', wallEdge: '#ffffff',
    accent: '#f97316', glow: '#0c4a6e', panel: '#f0f9ff', decor: '#22d3ee',
  },
  {
    id: 'mango', name: 'MANGO SUNSET', tagline: 'Amber dunes under a tangerine sun',
    skyTop: '#fdba74', skyBottom: '#fef3c7', floorA: '#fef3c7', floorB: '#fde68a',
    wallTop: '#ea580c', wallSide: '#9a3412', wallEdge: '#fff7ed',
    accent: '#0d9488', glow: '#7c2d12', panel: '#fffbeb', decor: '#dc2626',
  },
  {
    id: 'grape', name: 'GRAPE CARNIVAL', tagline: 'Violet stalls and candy lanterns',
    skyTop: '#c4b5fd', skyBottom: '#fae8ff', floorA: '#ede9fe', floorB: '#ddd6fe',
    wallTop: '#7c3aed', wallSide: '#5b21b6', wallEdge: '#f5f3ff',
    accent: '#ec4899', glow: '#4c1d95', panel: '#faf5ff', decor: '#fbbf24',
  },
  {
    id: 'lagoon', name: 'MINT LAGOON', tagline: 'Teal shallows and coral gates',
    skyTop: '#5eead4', skyBottom: '#ecfeff', floorA: '#ccfbf1', floorB: '#99f6e4',
    wallTop: '#0d9488', wallSide: '#115e59', wallEdge: '#f0fdfa',
    accent: '#f43f5e', glow: '#134e4a', panel: '#f0fdfa', decor: '#fb923c',
  },
];

// name, cols, rows, par seconds, braid (extra loops), mist radius in cells
// (0 = fully clear). Grids stay chunky: big cells, big characters.
const LEVEL_ROWS = [
  ['Picnic Gate', 15, 11, 32, 2, 0], ['Daisy Detour', 15, 11, 36, 3, 0],
  ['Butterfly Bend', 17, 12, 42, 3, 0], ['Clover Crossroads', 17, 12, 46, 4, 0],
  ['Hedgehog Hollow', 19, 13, 52, 4, 0], ['Kite Hill Maze', 19, 13, 56, 5, 0],
  ['Sunflower Spiral', 21, 14, 62, 5, 0], ['Meadow Crown', 21, 14, 68, 6, 0],
  ['Sorbet Steps', 17, 12, 46, 4, 0], ['Raspberry Rows', 19, 13, 54, 4, 0],
  ['Cream Corner', 19, 13, 58, 5, 0], ['Jam Jar Junction', 21, 14, 64, 5, 7],
  ['Berry Bramble', 21, 14, 70, 6, 7], ['Popsicle Path', 23, 15, 76, 6, 7],
  ['Sundae Spiral', 23, 15, 82, 7, 6], ['Sorbet Summit', 25, 16, 90, 7, 6],
  ['Snowcone Shore', 19, 13, 58, 5, 7], ['Fizzy Falls', 21, 14, 66, 5, 7],
  ['Icicle Arcade', 21, 14, 70, 6, 6], ['Penguin Parade', 23, 15, 78, 6, 6],
  ['Crystal Channels', 23, 15, 84, 7, 6], ['Aurora Alley', 25, 16, 92, 7, 6],
  ['Blizzard Bazaar', 25, 16, 98, 8, 5], ['Glacier Crown', 27, 17, 108, 8, 5],
  ['Mango Market', 21, 14, 70, 6, 6], ['Tangerine Turn', 23, 15, 78, 6, 6],
  ['Amber Arcade', 23, 15, 84, 7, 6], ['Sunset Souk', 25, 16, 92, 7, 5],
  ['Dune Festival', 25, 16, 98, 8, 5], ['Ember Oasis', 27, 17, 106, 8, 5],
  ['Copper Carnival', 27, 17, 114, 9, 5], ['Mango Throne', 29, 18, 124, 9, 5],
  ['Grape Gate', 23, 15, 84, 7, 6], ['Violet Vendor Row', 25, 16, 92, 7, 5],
  ['Candy Lantern Lane', 25, 16, 98, 8, 5], ['Plum Pinwheel', 27, 17, 106, 8, 5],
  ['Amethyst Arcade', 27, 17, 114, 9, 5], ['Confetti Cross', 29, 18, 122, 9, 5],
  ['Midnight Matinee', 29, 18, 130, 10, 4], ['Carnival Crown', 29, 19, 140, 10, 4],
  ['Lagoon Landing', 25, 16, 98, 8, 5], ['Coral Corner', 27, 17, 106, 8, 5],
  ['Mint Market', 27, 17, 114, 9, 5], ['Tidepool Turns', 29, 18, 122, 9, 5],
  ['Seashell Spiral', 29, 18, 130, 10, 4], ['Pearl Parade', 29, 19, 138, 10, 4],
  ['Tempest Terrace', 29, 19, 148, 11, 4], ['Festival Finale', 29, 19, 160, 12, 4],
];

export const LEVELS = LEVEL_ROWS.map((row, i) => {
  const world = Math.floor(i / 8);
  const step = i % 8;
  return {
    index: i,
    world,
    name: row[0],
    cols: row[1],
    rows: row[2],
    par: row[3],
    braid: row[4],
    fog: row[5],
    seed: 'berry-bear-level-' + (i + 1),
    gems: 8 + step + world * 2,
    patrollers: step >= 1 ? 1 + Math.floor((step + world) / 3) : 1,
    chasers: world >= 1 && step >= 2 ? 1 + Math.floor((world + step) / 4) : (step >= 5 ? 1 : 0),
    sentries: step >= 3 ? 1 + Math.floor(world / 2) : 0,
    traps: step >= 2 ? 3 + step + world : 2,
    gates: step >= 4 ? 1 + Math.floor(world / 2) : 0,
    wisps: row[5] > 0 ? 1 + Math.floor(world / 2) : 0,
    boulders: step >= 4 ? 1 + Math.floor((world + step) / 5) : 0,
    bees: world >= 1 && step >= 3 ? 1 + Math.floor((world + step) / 5) : 0,
    doors: step >= 3 ? 1 : 0,
    torches: row[5] > 0 ? 2 : 1,
    clocks: 2,
  };
});

export const MODES = [
  { id: 'campaign', name: 'CAMPAIGN', blurb: '48 mazes, 6 worlds, stars and best times' },
  { id: 'sprint', name: 'TIMED SPRINT', blurb: '90 seconds on the clock, chain mazes for +time' },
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
  return 'LEVEL ' + (level.index + 1) + ' / 48';
}
