// Card and relic definitions for Emberdeck Descent.
// A card instance in a deck is { uid, id, up }; defOf() merges the upgrade
// overrides so combat and rendering always read one flat definition.

export const CARDS = {
  // ---- starter deck ----
  strike: { name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: '🗡', hue: 18, dmg: 6, up: { dmg: 9 } },
  guard: { name: 'Ash Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: '🛡', hue: 210, block: 5, up: { block: 8 } },
  kindle: { name: 'Kindle', cost: 1, type: 'skill', rarity: 'starter', target: 'enemy', icon: '🔥', hue: 28, burn: 3, up: { burn: 5 } },
  // ---- common ----
  skewer: { name: 'Glass Skewer', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', icon: '✦', hue: 45, dmg: 4, up: { dmg: 6 } },
  riposte: { name: 'Riposte', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: '⚔', hue: 200, dmg: 4, block: 4, up: { dmg: 6, block: 6 } },
  flurry: { name: 'Spark Flurry', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: '✷', hue: 38, dmg: 3, hits: 3, up: { dmg: 4 } },
  dampen: { name: 'Dampen', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: '💧', hue: 190, weak: 2, up: { weak: 3 } },
  expose: { name: 'Expose', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: '◎', hue: 330, vuln: 2, up: { vuln: 3 } },
  breath: { name: 'Deep Breath', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: '≋', hue: 160, draw: 2, up: { draw: 3 } },
  smolder: { name: 'Smolder', cost: 0, type: 'skill', rarity: 'common', target: 'enemy', icon: '♨', hue: 24, burn: 2, exhaust: true, up: { burn: 3, exhaust: false } },
  banked: { name: 'Banked Coals', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: '⬢', hue: 210, block: 6, retain: true, up: { block: 9 } },
  ashveil: { name: 'Ash Veil', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: '☁', hue: 260, block: 6, draw: 1, up: { block: 9 } },
  warmth: { name: 'Warmth', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: '♥', hue: 350, heal: 5, exhaust: true, up: { heal: 8 } },
  // ---- uncommon ----
  cinderfall: { name: 'Cinderfall', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', icon: '☄', hue: 16, dmg: 9, burnAll: 1, up: { dmg: 12, burnAll: 2 } },
  bulwark: { name: 'Bulwark Slam', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '▣', hue: 205, special: 'blockDmg', up: { special: 'blockDmgPlus' } },
  ironbark: { name: 'Ironbark', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', icon: '♜', hue: 215, block: 11, up: { block: 15 } },
  fanflames: { name: 'Fan the Flames', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', icon: '≫', hue: 30, special: 'doubleBurn', up: { cost: 0 } },
  surge: { name: 'Ember Surge', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', icon: '⚡', hue: 48, energy: 1, exhaust: true, up: { energy: 2 } },
  pyre: { name: 'Pyre Offering', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '♆', hue: 8, dmg: 11, selfBurn: 2, up: { dmg: 15 } },
  chain: { name: 'Chain Sparks', cost: 1, type: 'attack', rarity: 'uncommon', target: 'all', icon: '⌁', hue: 42, dmg: 4, special: 'chainBurn', up: { dmg: 6 } },
  secondwind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: '↻', hue: 175, special: 'discardBlock', exhaust: true, up: { exhaust: false } },
  stoke: { name: 'Stoke', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: '♨', hue: 26, power: 'stoke', up: { power: 'stoke2' } },
  anvil: { name: 'Anvil Drop', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: '⚒', hue: 220, dmg: 16, up: { dmg: 22 } },
  // ---- rare ----
  detonation: { name: 'Detonation', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', icon: '✸', hue: 12, special: 'detonate', exhaust: true, up: { cost: 1 } },
  kilnheart: { name: 'Kiln Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: '❤', hue: 355, power: 'might2', up: { power: 'might3' } },
  slowburn: { name: 'Slow Burn', cost: 1, type: 'power', rarity: 'rare', target: 'self', icon: '◐', hue: 32, power: 'burnAmp', up: { cost: 0 } },
  stonehearth: { name: 'Stone Hearth', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: '⌂', hue: 200, power: 'keepBlock', up: { cost: 1 } },
  phoenix: { name: 'Phoenix Dive', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: '🕊', hue: 20, dmg: 12, heal: 4, up: { dmg: 16, heal: 6 } },
  emberstorm: { name: 'Emberstorm', cost: 3, type: 'attack', rarity: 'rare', target: 'all', icon: '🌋', hue: 14, dmg: 7, hits: 2, burnAll: 2, up: { dmg: 9 } },
};

export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'kindle', 'skewer'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

export function defOf(inst) {
  const base = CARDS[inst.id];
  if (!inst.up) return { id: inst.id, up: false, ...base };
  const { up, ...rest } = base;
  return { id: inst.id, up: true, ...rest, ...up };
}

export function cardText(d) {
  const parts = [];
  if (d.special === 'blockDmg') parts.push('Deal damage equal to your <b>Block</b>.');
  if (d.special === 'blockDmgPlus') parts.push('Deal damage equal to your <b>Block</b> + 4.');
  if (d.special === 'doubleBurn') parts.push('<b>Double</b> the target\'s Burn.');
  if (d.special === 'chainBurn') parts.push('Burning enemies take <b>6</b> more.');
  if (d.special === 'discardBlock') parts.push('Gain <b>1 Block</b> per card in your discard pile (max 12).');
  if (d.special === 'detonate') parts.push('Deal <b>3×</b> the target\'s Burn, then remove it.');
  if (d.dmg) parts.push(`Deal <b>${d.dmg}</b> damage${d.hits ? ` <b>${d.hits}</b> times` : ''}${d.target === 'all' ? ' to <b>ALL</b> enemies' : ''}.`);
  if (d.block) parts.push(`Gain <b>${d.block} Block</b>.`);
  if (d.burn) parts.push(`Apply <b>${d.burn} Burn</b>.`);
  if (d.burnAll) parts.push(`Apply <b>${d.burnAll} Burn</b> to ALL enemies.`);
  if (d.weak) parts.push(`Apply <b>${d.weak} Weak</b>.`);
  if (d.vuln) parts.push(`Apply <b>${d.vuln} Vulnerable</b>.`);
  if (d.draw) parts.push(`Draw <b>${d.draw}</b> card${d.draw > 1 ? 's' : ''}.`);
  if (d.energy) parts.push(`Gain <b>${d.energy} Energy</b>.`);
  if (d.heal) parts.push(`Heal <b>${d.heal}</b> HP.`);
  if (d.selfBurn) parts.push(`Gain <b>${d.selfBurn} Burn</b> yourself.`);
  if (d.power === 'stoke') parts.push('At the start of your turn, apply <b>1 Burn</b> to a random enemy.');
  if (d.power === 'stoke2') parts.push('At the start of your turn, apply <b>2 Burn</b> to a random enemy.');
  if (d.power === 'might2') parts.push('Gain <b>2 Might</b>: your attacks deal +2 damage.');
  if (d.power === 'might3') parts.push('Gain <b>3 Might</b>: your attacks deal +3 damage.');
  if (d.power === 'burnAmp') parts.push('Your enemies\' Burn ticks deal <b>+1</b> damage each.');
  if (d.power === 'keepBlock') parts.push('Your <b>Block</b> no longer fades at the start of your turn.');
  if (d.retain) parts.push('<b>Retain</b>: stays in hand at end of turn.');
  if (d.exhaust) parts.push('<b>Exhaust</b>: removed for this fight.');
  return parts.join(' ');
}

export const RELICS = {
  coalcharm: { name: 'Coal Charm', icon: '◆', text: 'Start each fight with +1 Energy on turn 1.' },
  ashenbell: { name: 'Ashen Bell', icon: '🔔', text: 'Draw 1 extra card on turn 1 of each fight.' },
  kettle: { name: 'Iron Kettle', icon: '🫖', text: 'Heal 3 HP after every fight.' },
  lens: { name: 'Glass Lens', icon: '🔍', text: 'Your first attack each fight deals +5 damage.' },
  boots: { name: 'Ember Boots', icon: '🥾', text: 'Start each fight with 7 Block.' },
  salt: { name: 'Smoked Salt', icon: '🧂', text: 'Enemies start each fight with 2 Burn.' },
  brasskey: { name: 'Brass Key', icon: '🗝', text: 'Shop prices are 25% lower.' },
  feather: { name: 'Phoenix Feather', icon: '🪶', text: 'Once per run, revive at 30% HP instead of dying.' },
};
export const RELIC_POOL = Object.keys(RELICS);
