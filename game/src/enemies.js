// Enemy roster: original furnace-city creatures with weighted intent moves.
// A move is what the intent icon promises next enemy turn:
//   attack {dmg, hits} | block {amt} | buff {might} | debuff {weak|vuln|burn} | summon
export const ENEMIES = {
  imp: {
    name: 'Cinder Imp', art: 'imp', hp: [26, 32], hue: 16, scale: 0.92,
    moves: [
      { kind: 'attack', dmg: 6, w: 3 },
      { kind: 'attack', dmg: 3, hits: 2, w: 2 },
      { kind: 'debuff', burn: 2, w: 1 },
    ],
  },
  bat: {
    name: 'Ember Bat', art: 'bat', hp: [18, 23], hue: 280, scale: 0.8,
    moves: [
      { kind: 'attack', dmg: 5, w: 3 },
      { kind: 'debuff', weak: 1, w: 2 },
    ],
  },
  hound: {
    name: 'Smoke Hound', art: 'hound', hp: [34, 40], hue: 220, scale: 0.98,
    moves: [
      { kind: 'attack', dmg: 8, w: 3 },
      { kind: 'attack', dmg: 5, hits: 2, w: 2 },
      { kind: 'buff', might: 2, w: 1 },
    ],
  },
  wraith: {
    name: 'Ash Wraith', art: 'wraith', hp: [38, 45], hue: 265, scale: 1.0,
    moves: [
      { kind: 'attack', dmg: 9, w: 3 },
      { kind: 'debuff', vuln: 2, w: 2 },
      { kind: 'block', amt: 9, w: 1 },
    ],
  },
  knight: {
    name: 'Rust Knight', art: 'knight', hp: [52, 60], hue: 24, scale: 1.05,
    moves: [
      { kind: 'attack', dmg: 11, w: 3 },
      { kind: 'block', amt: 12, w: 2 },
      { kind: 'attack', dmg: 7, w: 2, alsoBlock: 6 },
    ],
  },
  witch: {
    name: 'Kiln Witch', art: 'witch', hp: [44, 50], hue: 320, scale: 1.0,
    moves: [
      { kind: 'attack', dmg: 8, w: 2 },
      { kind: 'debuff', burn: 3, w: 2 },
      { kind: 'debuff', weak: 2, w: 1 },
      { kind: 'buff', might: 2, w: 1 },
    ],
  },
  golem: {
    name: 'Coal Golem', art: 'golem', hp: [64, 74], hue: 30, scale: 1.12,
    moves: [
      { kind: 'attack', dmg: 12, w: 3 },
      { kind: 'block', amt: 14, w: 2 },
      { kind: 'buff', might: 3, w: 1 },
    ],
  },
  brute: {
    name: 'Furnace Brute', art: 'brute', hp: [92, 104], hue: 8, scale: 1.28, elite: true,
    moves: [
      { kind: 'attack', dmg: 14, w: 3 },
      { kind: 'attack', dmg: 6, hits: 3, w: 2 },
      { kind: 'buff', might: 3, w: 1 },
    ],
  },
  matriarch: {
    name: 'Ashen Matriarch', art: 'matriarch', hp: [84, 94], hue: 275, scale: 1.22, elite: true,
    moves: [
      { kind: 'attack', dmg: 12, w: 2 },
      { kind: 'debuff', vuln: 2, w: 2 },
      { kind: 'debuff', burn: 3, w: 1 },
      { kind: 'summon', summon: 'bat', w: 1 },
    ],
  },
  furnace: {
    name: 'The Hollow Furnace', art: 'furnace', hp: [105, 105], hue: 14, scale: 1.55, boss: true,
    moves: [
      { kind: 'attack', dmg: 12, w: 3 },
      { kind: 'attack', dmg: 6, hits: 3, w: 2 },
      { kind: 'debuff', burn: 3, w: 1 },
      { kind: 'buff', might: 2, w: 1 },
      { kind: 'summon', summon: 'imp', w: 1 },
    ],
  },
};

// Encounter tables by depth (floor index). Returns a list of enemy ids.
export function encounterFor(rng, floor, kind) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (kind === 'boss') return ['furnace', 'imp'];
  if (kind === 'elite') return [pick(['brute', 'matriarch'])];
  if (floor <= 1) return [pick([['imp'], ['imp', 'bat'], ['hound'], ['bat', 'bat']])].flat();
  if (floor <= 4) return pick([['wraith'], ['imp', 'imp'], ['knight'], ['hound', 'bat'], ['witch']]);
  return pick([['golem'], ['witch', 'imp'], ['knight', 'bat'], ['wraith', 'hound'], ['golem', 'bat']]);
}

export function intentLabel(move, might) {
  if (!move) return { icon: '…', text: 'thinking', cls: '' };
  switch (move.kind) {
    case 'attack': {
      const dmg = move.dmg + (might || 0);
      return { icon: '⚔', text: `Attack ${dmg}${move.hits ? `×${move.hits}` : ''}`, cls: 'atk' };
    }
    case 'block': return { icon: '🛡', text: `Block ${move.amt}`, cls: 'def' };
    case 'buff': return { icon: '⬆', text: `+${move.might} Might`, cls: 'buff' };
    case 'summon': return { icon: '✚', text: 'Summon', cls: 'buff' };
    case 'debuff': {
      if (move.burn) return { icon: '🔥', text: `Burn ${move.burn}`, cls: 'buff' };
      if (move.weak) return { icon: '💧', text: `Weak ${move.weak}`, cls: 'buff' };
      return { icon: '◎', text: `Vulnerable ${move.vuln}`, cls: 'buff' };
    }
    default: return { icon: '?', text: move.kind, cls: '' };
  }
}
