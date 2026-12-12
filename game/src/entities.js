// The cast: 6 hazard kinds with distinct silhouettes and behaviour, and
// 8 pickup/tool kinds. Names, colours and one-line rules live here so the
// bestiary screen, the HUD legend and the logic all read the same table.

export const ENEMY_KINDS = [
  { id: 'patroller', name: 'PATROLLER', colour: '#fb923c', dark: '#9a3412',
    rule: 'Walks a fixed beat. Touch costs 5s and a knockback.', danger: 2 },
  { id: 'chaser', name: 'CHASER', colour: '#ef4444', dark: '#7f1d1d',
    rule: 'Hunts you through corridors once it smells light.', danger: 4 },
  { id: 'sentry', name: 'SENTRY EYE', colour: '#c084fc', dark: '#581c87',
    rule: 'Never moves. Zaps in a straight line of sight.', danger: 3 },
  { id: 'trap', name: 'SPIKE TRAP', colour: '#facc15', dark: '#713f12',
    rule: 'Spikes rise and fall. Cross on the fall, or pay 4s.', danger: 2 },
  { id: 'gate', name: 'SHIFT GATE', colour: '#94a3b8', dark: '#334155',
    rule: 'A living wall that opens and slams shut on a timer.', danger: 1 },
  { id: 'wisp', name: 'GLOOM WISP', colour: '#67e8f9', dark: '#164e63',
    rule: 'Drifts toward you and dims your light radius.', danger: 3 },
];

export const PICKUP_KINDS = [
  { id: 'key', name: 'BRASS KEY', colour: '#fbbf24', rule: 'Opens one locked prism door.' },
  { id: 'torch', name: 'FLARE TORCH', colour: '#fb7185', rule: '+3 light radius for 20 seconds.' },
  { id: 'boots', name: 'SWIFT BOOTS', colour: '#4ade80', rule: 'Move 60% faster for 12 seconds.' },
  { id: 'shield', name: 'AEGIS SHIELD', colour: '#60a5fa', rule: 'Blocks the next hazard hit.' },
  { id: 'map', name: 'CARTOGRAPH', colour: '#fde68a', rule: 'Fills the whole minimap at once.' },
  { id: 'clock', name: 'TIME SHARD', colour: '#f0abfc', rule: '+10s in Sprint, -5s off Campaign.' },
  { id: 'gem', name: 'PRISM GEM', colour: '#22d3ee', rule: 'Score and stars. Dead ends hide them.' },
  { id: 'checkpoint', name: 'WAYSTONE', colour: '#a3e635', rule: 'Sets your respawn point here.' },
];

export function enemyKind(id) {
  return ENEMY_KINDS.find((k) => k.id === id);
}

export function pickupKind(id) {
  return PICKUP_KINDS.find((k) => k.id === id);
}
