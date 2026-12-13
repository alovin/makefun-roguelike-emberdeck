// Emberdeck Descent — game state machine and input.
// Screens: title -> map -> (combat -> reward | shop | rest | event) -> map ... -> boss -> end.
// URL params: ?seed=N for a reproducible run; ?shot=combat|map|reward|boss
// jumps into a rich mid-run state (used for the entry screenshots).
import { CARDS, STARTER_DECK, REWARD_POOL, RELIC_POOL, defOf } from './cards.js';
import { encounterFor } from './enemies.js';
import { generateMap } from './map.js';
import { newCombat, playCard, endPlayerTurn, enemyAct, startPlayerTurn, combatWon, aliveEnemies } from './combat.js';
import * as R from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const fxLayer = document.getElementById('fx');
const params = new URLSearchParams(location.search);

// Seeded RNG (mulberry32) so a run is reproducible from its seed.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uid = 1;
const inst = (id, up = false) => ({ uid: uid++, id, up });
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

let run = null;      // persistent run state (hp, gold, deck, relics, map)
let screen = 'title';
let combat = null;   // active combat state from combat.js
let nodeKind = null; // kind of room being resolved
let reward = null;
let shop = null;
let event = null;
let pickMode = null; // 'upgrade' | 'remove'
const ui = { selected: null, busy: false, muted: false };

function newRun(seed) {
  const rng = mulberry32(seed);
  return {
    seed, rng,
    hp: 72, maxHp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => inst(id)),
    relics: [], featherUsed: false, kills: 0,
    map: generateMap(rng), nodeId: -1, floor: 0,
  };
}

function render() {
  ui.muted = isMuted();
  if (screen === 'title') {
    app.innerHTML = R.titleHTML([inst('cinderfall'), inst('detonation'), inst('stonehearth')]);
  } else if (screen === 'map') app.innerHTML = R.mapHTML(run, ui);
  else if (screen === 'combat') app.innerHTML = R.combatHTML(run, combat, ui);
  else if (screen === 'reward') app.innerHTML = R.rewardHTML(run, reward, ui);
  else if (screen === 'shop') app.innerHTML = R.shopHTML(run, shop, ui);
  else if (screen === 'rest') app.innerHTML = R.restHTML(run, ui);
  else if (screen === 'event') app.innerHTML = R.eventHTML(run, event, ui);
  else if (screen === 'pick') {
    app.innerHTML = R.deckPickHTML(run,
      pickMode === 'upgrade' ? 'Forge a Card' : 'Leave a Card in the Ash',
      pickMode === 'upgrade' ? 'Choose a card to upgrade permanently.' : 'Choose a card to remove from your deck.', ui);
  } else if (screen === 'end') app.innerHTML = R.endHTML(run, run.hp > 0);
}

// ---------- fx: floating numbers, flashes, sounds ----------
function floatNum(anchorId, text, cls) {
  const el = document.getElementById(anchorId);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const div = document.createElement('div');
  div.className = `floatnum ${cls || ''}`;
  div.textContent = text;
  div.style.left = `${rect.left + rect.width / 2 + (Math.random() * 40 - 20)}px`;
  div.style.top = `${rect.top + rect.height * 0.32}px`;
  fxLayer.appendChild(div);
  setTimeout(() => div.remove(), 1100);
}

function applyFx(events) {
  for (const ev of events) {
    const anchor = ev.side === 'p' ? 'player-fighter' : `enemy-${ev.i}`;
    if (ev.t === 'hit') {
      if (ev.amt > 0) floatNum(anchor, `-${ev.amt}`, ev.side === 'p' ? 'hurt' : '');
      if (ev.blocked > 0) floatNum(anchor, `🛡 ${ev.blocked}`, 'blocked');
      const el = document.getElementById(anchor);
      if (el) { el.classList.remove('hitflash'); void el.offsetWidth; el.classList.add('hitflash'); }
      if (ev.amt >= 12) sfx.bigHit(); else if (ev.amt > 0) sfx.hit(); else sfx.block();
    } else if (ev.t === 'burntick') {
      floatNum(anchor, `🔥 -${ev.amt}`, 'burnnum');
      sfx.burn();
    } else if (ev.t === 'burn') {
      floatNum(anchor, `🔥 +${ev.amt}`, 'burnnum');
      sfx.burn();
    } else if (ev.t === 'block' && ev.amt > 0) {
      floatNum(anchor, `🛡 +${ev.amt}`, 'blocked');
      sfx.block();
    } else if (ev.t === 'heal' && ev.amt > 0) {
      floatNum(anchor, `+${ev.amt} ❤`, 'heal');
      sfx.heal();
    } else if (ev.t === 'die') {
      run.kills++;
      sfx.die();
    }
  }
}

// ---------- run flow ----------
function startRun(seed) {
  run = newRun(seed);
  screen = 'map';
  sfx.click();
  render();
}

function travel(nodeId) {
  const node = run.map.nodes[nodeId];
  node.visited = true;
  run.nodeId = nodeId;
  run.floor = node.floor;
  nodeKind = node.type;
  sfx.click();
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    const ids = encounterFor(run.rng, node.floor, node.type);
    combat = newCombat(run, ids, run.rng);
    ui.selected = null;
    screen = 'combat';
  } else if (node.type === 'shop') {
    shop = makeShop();
    screen = 'shop';
  } else if (node.type === 'rest') {
    screen = 'rest';
  } else if (node.type === 'event') {
    event = makeEvent();
    screen = 'event';
  }
  render();
}

function rollRewardCard(elite) {
  const r = run.rng();
  const rarity = elite
    ? (r < 0.35 ? 'common' : r < 0.75 ? 'uncommon' : 'rare')
    : (r < 0.6 ? 'common' : r < 0.9 ? 'uncommon' : 'rare');
  const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity);
  return inst(pool[Math.floor(run.rng() * pool.length)]);
}

function rollRelic() {
  const pool = RELIC_POOL.filter((id) => !run.relics.includes(id));
  if (!pool.length) return null;
  return pool[Math.floor(run.rng() * pool.length)];
}

async function afterCombat() {
  if (run.hp <= 0) { screen = 'end'; sfx.lose(); render(); return; }
  if (nodeKind === 'boss') { screen = 'end'; sfx.win(); render(); return; }
  run.hp = Math.min(run.maxHp, run.hp + 2); // catch your breath
  if (run.relics.includes('kettle')) run.hp = Math.min(run.maxHp, run.hp + 3);
  const elite = nodeKind === 'elite';
  reward = {
    gold: elite ? 35 + Math.floor(run.rng() * 16) : 16 + Math.floor(run.rng() * 15),
    cards: [rollRewardCard(elite), rollRewardCard(elite), rollRewardCard(elite)],
    relic: elite ? rollRelic() : null,
  };
  run.gold += reward.gold;
  if (reward.relic) run.relics.push(reward.relic);
  sfx.gold();
  screen = 'reward';
  render();
}

function makeShop() {
  const discount = run.relics.includes('brasskey') ? 0.75 : 1;
  const priceOf = (cardInst) => {
    const base = { common: 45, uncommon: 70, rare: 110 }[CARDS[cardInst.id].rarity] || 50;
    return Math.round((base + Math.floor(run.rng() * 16)) * discount);
  };
  const cards = [0, 1, 2].map(() => {
    const c = rollRewardCard(false);
    return { inst: c, price: priceOf(c), sold: false };
  });
  const relicId = rollRelic();
  return { cards, relic: relicId ? { id: relicId, price: Math.round(140 * discount), sold: false } : null };
}

const EVENTS = [
  {
    title: 'The Coal Shrine',
    text: 'A shrine of fused coal hums with stored heat. An inscription reads: "Give warmth, take warmth." The coals pulse like a slow heart.',
    choices: [
      { icon: '🔥', title: 'Feed it your heat', text: 'Lose 8 HP. Gain a random rare card.', apply: () => { run.hp -= 8; const rare = REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare'); const c = inst(rare[Math.floor(run.rng() * rare.length)]); run.deck.push(c); return `The shrine exhales ${CARDS[c.id].name} into your deck.`; } },
      { icon: '🙏', title: 'Warm your hands', text: 'Heal 14 HP.', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 14); return 'Warmth seeps back into your bones.'; } },
    ],
  },
  {
    title: 'The Ash Gambler',
    text: 'A figure made of grey ash shuffles a deck of its own. "One hand, keeper. My gold against your luck — the house only cheats a little."',
    choices: [
      { icon: '🎲', title: 'Play the hand', text: '50%: gain 70 gold. Else lose 35 gold.', apply: () => { if (run.rng() < 0.5) { run.gold += 70; return 'You win! The gambler bows and pays 70 gold.'; } run.gold = Math.max(0, run.gold - 35); return 'The ash figure grins with too many teeth. You lose 35 gold.'; } },
      { icon: '🚶', title: 'Walk away', text: 'Nothing happens. Probably.', apply: () => 'You keep your gold and your luck.' },
    ],
  },
  {
    title: 'The Forge Spirit',
    text: 'A small spirit of blue flame circles your deck, tasting each card. "This one is heavy," it says. "Let me lighten your load — or sharpen it."',
    choices: [
      { icon: '⚒', title: 'Sharpen', text: 'Upgrade a random card.', apply: () => { const pool = run.deck.filter((c) => !c.up); if (pool.length) { const c = pool[Math.floor(run.rng() * pool.length)]; c.up = true; return `${CARDS[c.id].name} is reforged, brighter than before.`; } return 'Every card already gleams.'; } },
      { icon: '✂', title: 'Lighten', text: 'Remove a card from your deck.', apply: () => 'pick-remove' },
    ],
  },
];

function makeEvent() {
  return EVENTS[Math.floor(run.rng() * EVENTS.length)];
}

// ---------- combat interaction ----------
async function tryPlayCard(idx) {
  if (ui.busy || screen !== 'combat') return;
  const cardInst = combat.hand[idx];
  if (!cardInst) return;
  const d = defOf(cardInst);
  if (d.cost > combat.energy) { ui.selected = null; render(); return; }
  if (d.target === 'enemy') {
    if (aliveEnemies(combat).length === 1) {
      await playAt(idx, combat.enemies.findIndex((e) => !e.dead));
    } else {
      ui.selected = ui.selected === idx ? null : idx;
      sfx.click();
      render();
    }
  } else {
    await playAt(idx, -1);
  }
}

async function playAt(idx, target) {
  ui.busy = true;
  ui.selected = null;
  sfx.card();
  const events = playCard(run, combat, idx, target, run.rng);
  render();
  if (events) applyFx(events);
  await sleep(340);
  ui.busy = false;
  if (combatWon(combat)) { await sleep(450); await afterCombat(); return; }
  render();
}

async function endTurn() {
  if (ui.busy || screen !== 'combat') return;
  ui.busy = true;
  ui.selected = null;
  sfx.turn();
  let events = endPlayerTurn(run, combat, run.rng);
  render();
  applyFx(events);
  await sleep(520);
  if (combatWon(combat)) { ui.busy = false; await afterCombat(); return; }
  for (let i = 0; i < combat.enemies.length; i++) {
    if (combat.enemies[i].dead || run.hp <= 0) continue;
    events = enemyAct(run, combat, i, run.rng);
    render();
    applyFx(events);
    await sleep(560);
    if (run.hp <= 0) break;
  }
  if (run.hp <= 0) { ui.busy = false; screen = 'end'; sfx.lose(); render(); return; }
  events = startPlayerTurn(run, combat, run.rng);
  render();
  applyFx(events);
  ui.busy = false;
  if (run.hp <= 0) { screen = 'end'; sfx.lose(); render(); }
}

// ---------- input ----------
app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const arg = el.dataset.arg;
  if (action === 'mute') { setMuted(!isMuted()); render(); return; }
  if (ui.busy) return;
  switch (action) {
    case 'start': startRun(params.has('seed') ? Number(params.get('seed')) : Math.floor(Math.random() * 1e9)); break;
    case 'restart': startRun(Math.floor(Math.random() * 1e9)); break;
    case 'travel': travel(Number(arg)); break;
    case 'card': await tryPlayCard(Number(arg)); break;
    case 'target': if (ui.selected !== null) await playAt(ui.selected, Number(arg)); break;
    case 'endturn': await endTurn(); break;
    case 'reward-card':
      run.deck.push(reward.cards[Number(arg)]);
      sfx.click(); screen = 'map'; render(); break;
    case 'reward-skip': screen = 'map'; render(); break;
    case 'shop-card': {
      const item = shop.cards[Number(arg)];
      if (!item.sold && run.gold >= item.price) {
        run.gold -= item.price; item.sold = true; run.deck.push(item.inst); sfx.gold();
      }
      render(); break;
    }
    case 'shop-relic':
      if (shop.relic && !shop.relic.sold && run.gold >= shop.relic.price) {
        run.gold -= shop.relic.price; shop.relic.sold = true; run.relics.push(shop.relic.id); sfx.gold();
      }
      render(); break;
    case 'leave': screen = 'map'; render(); break;
    case 'rest-heal':
      run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
      sfx.heal(); screen = 'map'; render(); break;
    case 'rest-upgrade': pickMode = 'upgrade'; screen = 'pick'; render(); break;
    case 'deck-pick': {
      const cardInst = run.deck[Number(arg)];
      if (pickMode === 'upgrade') cardInst.up = true;
      else run.deck.splice(Number(arg), 1);
      sfx.click(); screen = 'map'; render(); break;
    }
    case 'event-choice': {
      const outcome = event.choices[Number(arg)].apply();
      if (outcome === 'pick-remove') { pickMode = 'remove'; screen = 'pick'; render(); break; }
      if (run.hp <= 0) { screen = 'end'; sfx.lose(); render(); break; }
      event = { title: event.title, text: outcome, choices: [{ icon: '➡', title: 'Continue', text: 'Back to the road down.', apply: () => 'done' }] };
      render(); break;
    }
  }
  // Event "Continue" lands here: outcome 'done' means return to map.
  if (action === 'event-choice' && event && event.choices.length === 1 && event.text === 'done') {
    screen = 'map'; render();
  }
});

document.addEventListener('keydown', async (e) => {
  if (e.key === 'm' || e.key === 'M') { setMuted(!isMuted()); render(); return; }
  if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { startRun(params.has('seed') ? Number(params.get('seed')) : Math.floor(Math.random() * 1e9)); return; }
  if (screen === 'end' && e.key === 'Enter') { startRun(Math.floor(Math.random() * 1e9)); return; }
  if (screen !== 'combat' || ui.busy) return;
  if (e.key === 'Escape') { ui.selected = null; render(); }
  else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') await endTurn();
  else if (/^[1-9]$/.test(e.key)) await tryPlayCard(Number(e.key) - 1);
});

// ---------- screenshot states (?shot=...) ----------
function shotRun(seed) {
  run = newRun(seed);
  run.hp = 54; run.gold = 132; run.floor = 4; run.kills = 7;
  run.deck = [
    inst('strike', true), inst('strike'), inst('guard', true), inst('guard'), inst('kindle'),
    inst('cinderfall'), inst('fanflames'), inst('banked'), inst('bulwark'), inst('dampen'),
    inst('breath'), inst('flurry'), inst('ironbark'), inst('detonation'),
  ];
  run.relics = ['coalcharm', 'salt', 'boots', 'kettle'];
  // Mark a plausible road taken through the first four floors.
  let cur = run.map.nodes.find((n) => n.floor === 0);
  for (let f = 0; f < 4 && cur; f++) {
    cur.visited = true;
    run.nodeId = cur.id;
    run.floor = cur.floor;
    cur = run.map.nodes[cur.children[0]];
  }
  return run;
}

function setupShot(kind, seed) {
  shotRun(seed);
  if (kind === 'map') { screen = 'map'; render(); return; }
  if (kind === 'reward') {
    reward = { gold: 42, cards: [inst('emberstorm'), inst('fanflames'), inst('stonehearth')], relic: 'lens' };
    run.relics.push('lens');
    screen = 'reward'; render(); return;
  }
  if (kind === 'boss') {
    run.floor = 8; run.hp = 41;
    combat = newCombat(run, ['furnace', 'imp'], run.rng);
    combat.turn = 3;
    combat.enemies[0].hp = 82; combat.enemies[0].burn = 6; combat.enemies[0].vuln = 2;
    combat.enemies[0].intent = { kind: 'attack', dmg: 12, w: 1 };
    combat.enemies[1].burn = 3;
    combat.enemies[1].intent = { kind: 'attack', dmg: 3, hits: 2, w: 1 };
    combat.player.block = 11; combat.player.might = 2;
    combat.player.powers = { stoke: 1 };
    combat.hand = [inst('detonation'), inst('cinderfall'), inst('banked', true), inst('strike', true), inst('fanflames'), inst('guard')];
    combat.drawPile = run.deck.slice(0, 7);
    combat.discard = run.deck.slice(7, 12);
    combat.energy = 3;
    combat.log = ['Turn 3.', 'The Hollow Furnace stokes its heart.', 'You play Kindle.'];
    screen = 'combat'; render(); return;
  }
  // default: mid-fight combat shot
  combat = newCombat(run, ['witch', 'hound'], run.rng);
  combat.turn = 2;
  combat.enemies[0].hp = 31; combat.enemies[0].burn = 5; combat.enemies[0].vuln = 2;
  combat.enemies[0].intent = { kind: 'debuff', burn: 3, w: 1 };
  combat.enemies[1].hp = 26; combat.enemies[1].burn = 2; combat.enemies[1].block = 6;
  combat.enemies[1].intent = { kind: 'attack', dmg: 8, w: 1 };
  combat.player.block = 9;
  combat.hand = [inst('cinderfall'), inst('fanflames'), inst('banked'), inst('strike', true), inst('bulwark'), inst('dampen')];
  combat.drawPile = run.deck.slice(0, 8);
  combat.discard = run.deck.slice(8, 13);
  combat.energy = 2;
  combat.log = ['Turn 2.', 'Kiln Witch curses you.', 'You play Kindle.'];
  screen = 'combat';
  render();
}

const shot = params.get('shot');
if (shot) setupShot(shot, Number(params.get('seed') || 7));
else render();
