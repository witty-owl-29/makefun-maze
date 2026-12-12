// The cast: 8 hazard kinds with distinct silhouettes and behaviour, and
// 10 pickup/tool kinds. Names, colours and one-line rules live here so the
// bestiary screen, the HUD legend and the logic all read the same table.

export const ENEMY_KINDS = [
  { id: 'patroller', name: 'GRUMPY MOLE', colour: '#b45309', dark: '#78350f',
    rule: 'Walks a fixed beat. Touch costs 5s and a knockback.', danger: 2 },
  { id: 'chaser', name: 'SNEAKY FOX', colour: '#f97316', dark: '#9a3412',
    rule: 'Hunts you through corridors once it catches your scent.', danger: 4 },
  { id: 'sentry', name: 'OWL LOOKOUT', colour: '#8b5cf6', dark: '#5b21b6',
    rule: 'Never moves. Zaps in a straight line of sight.', danger: 3 },
  { id: 'trap', name: 'THORN PATCH', colour: '#65a30d', dark: '#365314',
    rule: 'Thorns rise and fall. Cross on the fall, or pay 4s.', danger: 2 },
  { id: 'gate', name: 'VINE GATE', colour: '#16a34a', dark: '#14532d',
    rule: 'A living vine wall that opens and slams shut on a timer.', danger: 1 },
  { id: 'wisp', name: 'MIST MOTH', colour: '#06b6d4', dark: '#155e75',
    rule: 'Drifts toward you and thickens the festival mist.', danger: 3 },
  { id: 'boulder', name: 'ROLLING BOULDER', colour: '#78716c', dark: '#44403c',
    rule: 'Rolls in a straight line, bouncing off walls. Dodge it!', danger: 3 },
  { id: 'bee', name: 'ANGRY BEE', colour: '#eab308', dark: '#713f12',
    rule: 'Zigzags toward you, swapping axis every step.', danger: 3 },
];

export const PICKUP_KINDS = [
  { id: 'key', name: 'BRASS KEY', colour: '#f59e0b', rule: 'Opens one locked festival door.' },
  { id: 'torch', name: 'PAPER LANTERN', colour: '#f43f5e', rule: '+3 mist-clearing radius for 20 seconds.' },
  { id: 'boots', name: 'SWIFT BOOTS', colour: '#22c55e', rule: 'Move 60% faster for 12 seconds.' },
  { id: 'shield', name: 'AEGIS SHIELD', colour: '#3b82f6', rule: 'Blocks the next hazard hit.' },
  { id: 'map', name: 'FESTIVAL MAP', colour: '#d97706', rule: 'Fills the whole minimap at once.' },
  { id: 'clock', name: 'TIME BALLOON', colour: '#d946ef', rule: '+10s in Sprint, -5s off Campaign.' },
  { id: 'gem', name: 'FESTIVAL BERRY', colour: '#e11d48', rule: 'Score and stars. Dead ends hide them.' },
  { id: 'checkpoint', name: 'PICNIC FLAG', colour: '#65a30d', rule: 'Sets your respawn point here.' },
  { id: 'magnet', name: 'BERRY MAGNET', colour: '#dc2626', rule: 'Pulls in every berry within 3 steps.' },
  { id: 'hammer', name: 'THORN HAMMER', colour: '#92400e', rule: 'Smashes every thorn patch in the maze.' },
];

export function enemyKind(id) {
  return ENEMY_KINDS.find((k) => k.id === id);
}

export function pickupKind(id) {
  return PICKUP_KINDS.find((k) => k.id === id);
}

// 12 festival quests, checked against lifetime progress stats. The HUD
// shows the first unfinished quest; the bestiary lists them all.
export const QUESTS = [
  { id: 'first-exit', name: 'First Exit', goal: 1, stat: 'wins', blurb: 'Reach the exit gate once' },
  { id: 'berry-25', name: 'Berry Picker', goal: 25, stat: 'totalGems', blurb: 'Bank 25 festival berries' },
  { id: 'clear-6', name: 'Meadow Graduate', goal: 6, stat: 'cleared', blurb: 'Clear 6 campaign mazes' },
  { id: 'stars-18', name: 'Star Collector', goal: 18, stat: 'stars', blurb: 'Earn 18 stars' },
  { id: 'clean-3', name: 'Untouchable', goal: 3, stat: 'noDeathWins', blurb: 'Win 3 mazes with zero deaths' },
  { id: 'berry-100', name: 'Berry Baron', goal: 100, stat: 'totalGems', blurb: 'Bank 100 festival berries' },
  { id: 'clear-18', name: 'World Hopper', goal: 18, stat: 'cleared', blurb: 'Clear 18 campaign mazes' },
  { id: 'sprint-3', name: 'Sprint Chain', goal: 3, stat: 'sprintChain', blurb: 'Chain 3 sprint mazes in one run' },
  { id: 'daily-3', name: 'Daily Diver', goal: 3, stat: 'dailyDepth', blurb: 'Reach daily depth 3' },
  { id: 'stars-72', name: 'Constellation', goal: 72, stat: 'stars', blurb: 'Earn 72 stars' },
  { id: 'clear-36', name: 'Festival Veteran', goal: 36, stat: 'cleared', blurb: 'Clear 36 campaign mazes' },
  { id: 'clear-48', name: 'Festival Finale', goal: 48, stat: 'cleared', blurb: 'Clear all 48 campaign mazes' },
];

export function questStatus(progress) {
  const levels = Object.values(progress.levels || {});
  const stats = {
    wins: progress.wins || 0,
    totalGems: progress.totalGems || 0,
    cleared: levels.filter((e) => e.best).length,
    stars: levels.reduce((sum, e) => sum + (e.stars || 0), 0),
    noDeathWins: progress.noDeathWins || 0,
    sprintChain: progress.sprintChain || 0,
    dailyDepth: progress.dailyDepth || 0,
  };
  return QUESTS.map((q) => {
    const have = Math.min(stats[q.stat] || 0, q.goal);
    return { ...q, have, done: have >= q.goal };
  });
}

export function currentQuest(progress) {
  return questStatus(progress).find((q) => !q.done) || null;
}
