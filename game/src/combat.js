// Turn-based card combat engine. Pure state transitions: every function
// mutates the combat state and returns a list of fx events for the renderer
// ({t:'hit'|'block'|'burn'|'heal'|'die'|'status', side:'e'|'p', i, amt}).
import { defOf } from './cards.js';
import { ENEMIES } from './enemies.js';

export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function spawnEnemy(rng, id) {
  const d = ENEMIES[id];
  const hp = d.hp[0] + Math.floor(rng() * (d.hp[1] - d.hp[0] + 1));
  return {
    id, name: d.name, art: d.art, hue: d.hue, scale: d.scale,
    hp, maxHp: hp, block: 0, burn: 0, weak: 0, vuln: 0, might: 0,
    intent: null, lastMove: null, dead: false, boss: !!d.boss, elite: !!d.elite,
  };
}

export function chooseIntent(rng, e) {
  const moves = ENEMIES[e.id].moves;
  let pool = moves.filter((m) => !(m.kind === 'summon' && e.summoned));
  // Avoid repeating a pure debuff/buff three turns running.
  if (e.lastMove && e.lastMove.kind !== 'attack') {
    const alt = pool.filter((m) => m.kind === 'attack');
    if (alt.length && rng() < 0.7) pool = alt;
  }
  const total = pool.reduce((s, m) => s + m.w, 0);
  let r = rng() * total;
  for (const m of pool) { r -= m.w; if (r <= 0) { e.intent = m; return; } }
  e.intent = pool[pool.length - 1];
}

export function newCombat(run, enemyIds, rng) {
  const C = {
    player: { block: 0, burn: 0, weak: 0, vuln: 0, might: 0, powers: {} },
    enemies: enemyIds.map((id) => spawnEnemy(rng, id)),
    hand: [], drawPile: shuffle(rng, [...run.deck]), discard: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, turn: 1, firstAttackUsed: false, over: false, log: [],
  };
  if (run.relics.includes('boots')) C.player.block += 7;
  if (run.relics.includes('salt')) C.enemies.forEach((e) => { e.burn += 2; });
  if (run.relics.includes('coalcharm')) C.energy += 1;
  C.enemies.forEach((e) => chooseIntent(rng, e));
  drawCards(C, run.relics.includes('ashenbell') ? 6 : 5, rng, []);
  log(C, `Turn 1 — ${C.enemies.map((e) => e.name).join(' and ')} block${C.enemies.length > 1 ? '' : 's'} the way.`);
  return C;
}

export function log(C, msg) {
  C.log.unshift(msg);
  if (C.log.length > 5) C.log.pop();
}

export function drawCards(C, n, rng, events) {
  for (let k = 0; k < n; k++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = shuffle(rng, C.discard);
      C.discard = [];
      log(C, 'Discard pile reshuffled into the deck.');
    }
    C.hand.push(C.drawPile.pop());
  }
  if (events) events.push({ t: 'draw' });
}

function damageEnemy(run, C, e, i, raw, events, isAttack) {
  let dmg = raw;
  if (isAttack && e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt;
  events.push({ t: 'hit', side: 'e', i, amt: dealt, blocked });
  if (e.hp <= 0 && !e.dead) {
    e.dead = true;
    e.hp = 0;
    events.push({ t: 'die', side: 'e', i });
    log(C, `${e.name} crumbles to ash.`);
  }
  return dealt;
}

function damagePlayer(run, C, raw, events, isAttack) {
  let dmg = raw;
  if (isAttack && C.player.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(C.player.block, dmg);
  C.player.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  events.push({ t: 'hit', side: 'p', amt: dealt, blocked });
  if (run.hp <= 0 && run.relics.includes('feather') && !run.featherUsed) {
    run.featherUsed = true;
    run.hp = Math.ceil(run.maxHp * 0.3);
    events.push({ t: 'heal', side: 'p', amt: run.hp });
    log(C, 'The Phoenix Feather burns — you rise again!');
  }
  return dealt;
}

export function aliveEnemies(C) { return C.enemies.filter((e) => !e.dead); }
export function combatWon(C) { return aliveEnemies(C).length === 0; }

// Play hand[idx] at enemies[target] (target ignored for self/all cards).
// Returns fx events, or null if the card cannot be played.
export function playCard(run, C, idx, target, rng) {
  const inst = C.hand[idx];
  if (!inst) return null;
  const d = defOf(inst);
  if (d.cost > C.energy || C.over) return null;
  if (d.target === 'enemy' && (!C.enemies[target] || C.enemies[target].dead)) return null;
  const events = [];
  C.energy -= d.cost;
  C.hand.splice(idx, 1);

  const targets = d.target === 'all' ? C.enemies.map((e, i) => [e, i]).filter(([e]) => !e.dead)
    : d.target === 'enemy' ? [[C.enemies[target], target]] : [];

  if (d.type === 'attack') {
    let base = d.dmg || 0;
    if (d.special === 'blockDmg') base = C.player.block;
    if (d.special === 'blockDmgPlus') base = C.player.block + 4;
    if (d.special === 'detonate') base = 0; // handled below, ignores might
    const hits = d.hits || 1;
    for (const [e, i] of targets) {
      for (let h = 0; h < hits && !e.dead; h++) {
        let raw = base + C.player.might;
        if (d.special === 'chainBurn' && e.burn > 0) raw += 6;
        if (d.special === 'detonate') raw = e.burn * 3;
        if (!C.firstAttackUsed && run.relics.includes('lens') && h === 0 && i === targets[0][1]) raw += 5;
        if (C.player.weak > 0) raw = Math.floor(raw * 0.75);
        damageEnemy(run, C, e, i, Math.max(0, raw), events, true);
      }
      if (d.special === 'detonate') e.burn = 0;
    }
    C.firstAttackUsed = true;
  }
  for (const [e, i] of targets) {
    if (e.dead) continue;
    if (d.burn) { e.burn += d.burn; events.push({ t: 'burn', side: 'e', i, amt: d.burn }); }
    if (d.weak) { e.weak += d.weak; events.push({ t: 'status', side: 'e', i }); }
    if (d.vuln) { e.vuln += d.vuln; events.push({ t: 'status', side: 'e', i }); }
    if (d.special === 'doubleBurn') { e.burn *= 2; events.push({ t: 'burn', side: 'e', i, amt: e.burn }); }
  }
  if (d.burnAll) {
    C.enemies.forEach((e, i) => { if (!e.dead) { e.burn += d.burnAll; events.push({ t: 'burn', side: 'e', i, amt: d.burnAll }); } });
  }
  if (d.block) { C.player.block += d.block; events.push({ t: 'block', side: 'p', amt: d.block }); }
  if (d.special === 'discardBlock') {
    const amt = Math.min(12, C.discard.length);
    C.player.block += amt;
    events.push({ t: 'block', side: 'p', amt });
  }
  if (d.energy) C.energy += d.energy;
  if (d.heal) {
    const healed = Math.min(run.maxHp - run.hp, d.heal);
    run.hp += healed;
    events.push({ t: 'heal', side: 'p', amt: healed });
  }
  if (d.selfBurn) { C.player.burn += d.selfBurn; events.push({ t: 'burn', side: 'p', amt: d.selfBurn }); }
  if (d.power) {
    if (d.power === 'might2') C.player.might += 2;
    else if (d.power === 'might3') C.player.might += 3;
    else C.player.powers[d.power] = (C.player.powers[d.power] || 0) + 1;
    events.push({ t: 'status', side: 'p' });
  }
  if (d.draw) drawCards(C, d.draw, rng, events);

  if (d.type === 'power') { /* powers leave the deck for this fight */ }
  else if (d.exhaust) C.exhaustPile.push(inst);
  else C.discard.push(inst);
  log(C, `You play ${d.name}${inst.up ? '+' : ''}.`);
  return events;
}

// End of player turn: enemy Burn ticks (ignoring Block), hand is discarded
// except Retain cards, player debuffs tick down.
export function endPlayerTurn(run, C, rng) {
  const events = [];
  C.enemies.forEach((e, i) => {
    if (e.dead || e.burn <= 0) return;
    const tick = e.burn + (C.player.powers.burnAmp || 0);
    e.hp -= tick;
    events.push({ t: 'burntick', side: 'e', i, amt: tick });
    e.burn = Math.max(0, e.burn - 1);
    if (e.hp <= 0) { e.dead = true; e.hp = 0; events.push({ t: 'die', side: 'e', i }); log(C, `${e.name} burns away.`); }
  });
  const kept = [];
  for (const inst of C.hand) {
    if (defOf(inst).retain) kept.push(inst);
    else C.discard.push(inst);
  }
  C.hand = kept;
  if (C.player.weak > 0) C.player.weak--;
  if (C.player.vuln > 0) C.player.vuln--;
  return events;
}

// One enemy performs its telegraphed intent.
export function enemyAct(run, C, i, rng) {
  const e = C.enemies[i];
  const events = [];
  if (!e || e.dead || run.hp <= 0) return events;
  e.block = 0; // enemy block fades as its turn begins
  const move = e.intent;
  e.lastMove = move;
  if (move) {
    if (move.kind === 'attack') {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        let raw = move.dmg + e.might;
        if (e.weak > 0) raw = Math.floor(raw * 0.75);
        damagePlayer(run, C, raw, events, true);
        if (run.hp <= 0) break;
      }
      if (move.alsoBlock) { e.block += move.alsoBlock; events.push({ t: 'block', side: 'e', i, amt: move.alsoBlock }); }
      log(C, `${e.name} attacks for ${move.dmg + e.might}${move.hits ? `×${move.hits}` : ''}.`);
    } else if (move.kind === 'block') {
      e.block += move.amt;
      events.push({ t: 'block', side: 'e', i, amt: move.amt });
      log(C, `${e.name} braces behind ${move.amt} Block.`);
    } else if (move.kind === 'buff') {
      e.might += move.might;
      events.push({ t: 'status', side: 'e', i });
      log(C, `${e.name} grows stronger (+${move.might} Might).`);
    } else if (move.kind === 'debuff') {
      if (move.burn) { C.player.burn += move.burn; events.push({ t: 'burn', side: 'p', amt: move.burn }); }
      if (move.weak) C.player.weak += move.weak;
      if (move.vuln) C.player.vuln += move.vuln;
      events.push({ t: 'status', side: 'p' });
      log(C, `${e.name} curses you.`);
    } else if (move.kind === 'summon') {
      if (aliveEnemies(C).length < 4) {
        const minion = spawnEnemy(rng, move.summon);
        chooseIntent(rng, minion);
        C.enemies.push(minion);
        e.summoned = true;
        events.push({ t: 'summon', side: 'e', i: C.enemies.length - 1 });
        log(C, `${e.name} calls a ${minion.name}!`);
      }
    }
  }
  if (e.weak > 0) e.weak--;
  if (e.vuln > 0) e.vuln--;
  chooseIntent(rng, e);
  return events;
}

export function startPlayerTurn(run, C, rng) {
  const events = [];
  C.turn++;
  C.energy = C.maxEnergy;
  if (!C.player.powers.keepBlock) C.player.block = 0;
  if (C.player.burn > 0) {
    run.hp -= C.player.burn;
    events.push({ t: 'burntick', side: 'p', amt: C.player.burn });
    log(C, `Your Burn sears you for ${C.player.burn}.`);
    C.player.burn = Math.max(0, C.player.burn - 1);
    if (run.hp <= 0 && run.relics.includes('feather') && !run.featherUsed) {
      run.featherUsed = true;
      run.hp = Math.ceil(run.maxHp * 0.3);
      log(C, 'The Phoenix Feather burns — you rise again!');
    }
  }
  const stoke = (C.player.powers.stoke || 0) + 2 * (C.player.powers.stoke2 || 0);
  if (stoke > 0) {
    const alive = C.enemies.map((e, i) => [e, i]).filter(([e]) => !e.dead);
    if (alive.length) {
      const [e, i] = alive[Math.floor(rng() * alive.length)];
      e.burn += stoke;
      events.push({ t: 'burn', side: 'e', i, amt: stoke });
    }
  }
  drawCards(C, 5, rng, events);
  log(C, `Turn ${C.turn}.`);
  return events;
}
