// Rendering: HTML string builders for every screen plus inline SVG creature
// art (original shapes, hue-tinted per enemy). No images, no network.
import { defOf, cardText, RELICS } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_INFO, availableNodes } from './map.js';

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

export function cardHTML(inst, opts = {}) {
  const d = defOf(inst);
  const cls = ['card', `rarity-${d.rarity}`];
  if (opts.unaffordable) cls.push('unaffordable');
  if (opts.selected) cls.push('selected');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const action = opts.action ? ` data-action="${opts.action}" data-arg="${opts.arg ?? ''}"` : '';
  return `<div class="${cls.join(' ')}"${style}${action} title="${esc(d.name)}">
    <div class="cost">${d.cost}</div>
    <div class="cname">${esc(d.name)}${inst.up ? '+' : ''}</div>
    <div class="cart" style="background:radial-gradient(circle at 50% 38%, hsl(${d.hue} 85% 52%), hsl(${d.hue} 70% 22%) 78%)">${d.icon}</div>
    <div class="ctype">${d.type}</div>
    <div class="ctext">${cardText(d)}</div>
    ${opts.key ? `<div class="keys">${opts.key}</div>` : ''}
  </div>`;
}

export function topBar(run, muted) {
  const relics = run.relics.map((id) =>
    `<div class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</div>`).join('');
  const pct = Math.max(0, Math.min(100, (run.hp / run.maxHp) * 100));
  return `<div id="topbar">
    <div class="brand">🔥 Emberdeck Descent</div>
    <div class="stat">❤ <b>${Math.max(0, run.hp)}/${run.maxHp}</b>
      <div class="hpbar"><div style="width:${pct}%"></div></div></div>
    <div class="stat">🪙 <b>${run.gold}</b></div>
    <div class="stat">🗺 Floor <b>${run.floor + 1}</b>/9</div>
    <div class="stat">🂠 Deck <b>${run.deck.length}</b></div>
    <div class="relics">${relics}</div>
    <button class="iconbtn" data-action="mute" title="Mute (M)">${muted ? '🔇' : '🔊'}</button>
  </div>`;
}

function statusChips(f, isPlayer) {
  const chips = [];
  if (f.block > 0) chips.push(`<span class="chip block">🛡 Block ${f.block}</span>`);
  if (f.burn > 0) chips.push(`<span class="chip burn">🔥 Burn ${f.burn}</span>`);
  if (f.vuln > 0) chips.push(`<span class="chip vuln">◎ Vulnerable ${f.vuln}</span>`);
  if (f.weak > 0) chips.push(`<span class="chip weak">💧 Weak ${f.weak}</span>`);
  if (f.might > 0) chips.push(`<span class="chip might">⬆ Might ${f.might}</span>`);
  if (isPlayer && f.powers) {
    if (f.powers.stoke || f.powers.stoke2) chips.push('<span class="chip power">♨ Stoke</span>');
    if (f.powers.burnAmp) chips.push('<span class="chip power">◐ Slow Burn</span>');
    if (f.powers.keepBlock) chips.push('<span class="chip power">⌂ Stone Hearth</span>');
  }
  return `<div class="statusrow">${chips.join('')}</div>`;
}

export function combatHTML(run, C, ui) {
  const enemies = C.enemies.map((e, i) => {
    const intent = intentLabel(e.intent, e.might);
    const pct = Math.max(0, (e.hp / e.maxHp) * 100);
    const targetable = ui.selected !== null && !e.dead;
    return `<div class="fighter ${e.dead ? 'dead' : ''} ${targetable ? 'targetable' : ''}" id="enemy-${i}"
        ${targetable ? `data-action="target" data-arg="${i}"` : ''}>
      ${e.dead ? '' : `<div class="intent ${intent.cls}"><span class="ic">${intent.icon}</span>${intent.text}</div>`}
      <div class="art">${enemyArt(e.art, e.hue, e.scale)}</div>
      <div class="name">${esc(e.name)}${e.elite ? ' ☠' : ''}${e.boss ? ' 👑' : ''}</div>
      <div class="ehp"><div style="width:${pct}%"></div><span>${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
      ${statusChips(e, false)}
    </div>`;
  }).join('');

  const n = C.hand.length;
  const hand = C.hand.map((inst, i) => {
    const d = defOf(inst);
    const rot = n > 1 ? (i - (n - 1) / 2) * 3.6 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 3 : 0;
    return cardHTML(inst, {
      action: 'card', arg: i, key: i + 1,
      unaffordable: d.cost > C.energy || ui.busy,
      selected: ui.selected === i,
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
    });
  }).join('');

  return `${topBar(run, ui.muted)}
  <div id="arena">
    <div id="log">${C.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    <div id="prompt" style="display:${ui.selected !== null ? 'block' : 'none'}">Choose a target — Esc to cancel</div>
    <div id="player-side">
      <div class="fighter" id="player-fighter">
        <div class="art">${playerArt()}</div>
        <div class="name">Ember-Keeper</div>
        <div class="ehp"><div style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div><span>${Math.max(0, run.hp)} / ${run.maxHp}</span></div>
        ${statusChips(C.player, true)}
      </div>
    </div>
    <div id="enemy-side">${enemies}</div>
  </div>
  <div id="handbar">
    <div id="energy"><div class="num">${C.energy}/${C.maxEnergy}</div><div class="lbl">Energy</div></div>
    <div class="pile" id="drawpile"><div class="pic">🂠</div><div class="cnt">${C.drawPile.length}</div><div class="plbl">Draw pile</div></div>
    <div id="hand">${hand}</div>
    <div class="pile" id="discardpile"><div class="pic">🗑</div><div class="cnt">${C.discard.length}</div><div class="plbl">Discard</div></div>
    <div class="pile" id="exhaustpile"><div class="pic">✦</div><div class="cnt">${C.exhaustPile.length}</div><div class="plbl">Exhausted</div></div>
    <button id="endturn" data-action="endturn" ${ui.busy ? 'disabled' : ''}>End Turn ⏎</button>
  </div>`;
}

export function mapHTML(run, ui) {
  const avail = new Set(availableNodes(run.map, run.nodeId));
  const W = 100, H = 100;
  const px = (node) => 4 + node.x * 92;
  const py = (node) => 6 + node.y * 88;
  let lines = '';
  for (const node of run.map.nodes) {
    for (const childId of node.children) {
      const child = run.map.nodes[childId];
      const onPath = node.visited && child.visited;
      const isNext = node.id === run.nodeId && avail.has(childId);
      lines += `<line x1="${px(node)}" y1="${py(node)}" x2="${px(child)}" y2="${py(child)}"
        stroke="${onPath ? '#ffb35c' : isNext ? '#ffcf8a' : 'rgba(200,150,100,.35)'}"
        stroke-width="${onPath || isNext ? 0.55 : 0.3}" stroke-dasharray="${onPath ? '' : '1.2 1'}"/>`;
    }
  }
  const nodes = run.map.nodes.map((node) => {
    const info = NODE_INFO[node.type];
    const cls = ['mapnode', node.type];
    if (node.visited && node.id !== run.nodeId) cls.push('done');
    if (node.id === run.nodeId) cls.push('current');
    if (avail.has(node.id)) cls.push('avail');
    return `<div class="${cls.join(' ')}" style="left:${px(node)}%;top:${py(node)}%"
      ${avail.has(node.id) ? `data-action="travel" data-arg="${node.id}"` : ''} title="${info.label}">
      <div class="nic">${node.id === run.nodeId ? '🧭' : info.icon}</div>
      <div class="nlbl">${info.label}</div>
    </div>`;
  }).join('');
  const legend = Object.values(NODE_INFO).map((i) => `<span>${i.icon} ${i.label}</span>`).join('');
  return `${topBar(run, ui.muted)}
  <div class="screen">
    <h2>The Descent</h2>
    <div class="hint">Choose your road down — every path ends at the Hollow Furnace.</div>
    <div id="mapwrap">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
    </div>
    <div class="maplegend">${legend}</div>
  </div>`;
}

export function titleHTML(sampleCards) {
  return `<div class="title-screen">
    <h1>Emberdeck<br>Descent</h1>
    <div class="sub">The furnace-city drowned in its own ash. You are its last ember-keeper,
      descending room by room with a deck of living coals. Read each enemy's intent,
      stack Burn, turn Block into a weapon — and relight the Hollow Furnace, or go out trying.</div>
    <div class="title-cards">${sampleCards.map((inst) => cardHTML(inst)).join('')}</div>
    <button class="bigbtn" data-action="start">Begin the Descent</button>
    <div class="howto">
      <b>Click</b> a card to play it · <b>1–9</b> select · <b>E</b> end turn · <b>M</b> mute<br>
      🔥 Burn ticks through Block · ◎ Vulnerable takes +50% · 💧 Weak deals −25% · 🛡 Block fades each turn
    </div>
  </div>`;
}

export function rewardHTML(run, reward, ui) {
  const cards = reward.cards.map((inst, i) =>
    cardHTML(inst, { action: 'reward-card', arg: i })).join('');
  return `${topBar(run, ui.muted)}
  <div class="screen">
    <h2>Victory!</h2>
    <div class="center-panel">
      <div class="lootline">Spoils: <b>+${reward.gold} gold</b>${reward.relic ? ` and the <b>${esc(RELICS[reward.relic].name)}</b> ${RELICS[reward.relic].icon}` : ''}</div>
      <div class="hint" style="font-size:19px;color:#d9b98f">Draft a card into your deck — or skip to keep it lean.</div>
      <div class="reward-row">${cards}</div>
      <button class="ghostbtn" data-action="reward-skip">Skip — take no card</button>
    </div>
  </div>`;
}

export function shopHTML(run, shop, ui) {
  const items = shop.cards.map((item, i) => `
    <div class="shop-item ${item.sold ? 'sold' : ''}">
      ${cardHTML(item.inst, item.sold ? {} : { action: 'shop-card', arg: i })}
      <div class="price ${run.gold < item.price ? 'cant' : ''}">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</div>
    </div>`).join('');
  const relic = shop.relic ? `
    <div class="shop-item ${shop.relic.sold ? 'sold' : ''}">
      <div class="choice" style="width:190px" ${shop.relic.sold ? '' : 'data-action="shop-relic"'}>
        <div class="cic">${RELICS[shop.relic.id].icon}</div>
        <h3 style="font-size:20px">${esc(RELICS[shop.relic.id].name)}</h3>
        <p>${esc(RELICS[shop.relic.id].text)}</p>
      </div>
      <div class="price ${run.gold < shop.relic.price ? 'cant' : ''}">${shop.relic.sold ? 'SOLD' : `🪙 ${shop.relic.price}`}</div>
    </div>` : '';
  return `${topBar(run, ui.muted)}
  <div class="screen">
    <h2>The Peddler's Stall</h2>
    <div class="hint">"Coals for coin, keeper. No refunds past the ash-line."</div>
    <div class="center-panel">
      <div class="shop-grid">${items}${relic}</div>
      <button class="ghostbtn" data-action="leave">Leave the stall →</button>
    </div>
  </div>`;
}

export function restHTML(run, ui) {
  const healAmt = Math.floor(run.maxHp * 0.3);
  return `${topBar(run, ui.muted)}
  <div class="screen">
    <h2>A Quiet Hearth</h2>
    <div class="hint">For once, nothing here wants to eat you.</div>
    <div class="center-panel">
      <div class="choice-row">
        <div class="choice" data-action="rest-heal">
          <div class="cic">🛌</div><h3>Rest</h3>
          <p>Sleep by the coals and heal <b>${healAmt} HP</b> (30% of max).</p>
        </div>
        <div class="choice" data-action="rest-upgrade">
          <div class="cic">⚒</div><h3>Forge</h3>
          <p>Upgrade one card in your deck — bigger numbers, same ember.</p>
        </div>
      </div>
    </div>
  </div>`;
}

export function eventHTML(run, ev, ui) {
  const choices = ev.choices.map((c, i) => `
    <div class="choice" data-action="event-choice" data-arg="${i}">
      <div class="cic">${c.icon}</div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>
    </div>`).join('');
  return `${topBar(run, ui.muted)}
  <div class="screen">
    <h2>${esc(ev.title)}</h2>
    <div class="center-panel">
      <div class="event-text">${esc(ev.text)}</div>
      <div class="choice-row">${choices}</div>
    </div>
  </div>`;
}

export function deckPickHTML(run, title, hint, ui) {
  const cards = run.deck.map((inst, i) =>
    cardHTML(inst, { action: 'deck-pick', arg: i })).join('');
  return `${topBar(run, ui.muted)}
  <div class="screen">
    <h2>${esc(title)}</h2>
    <div class="hint">${esc(hint)}</div>
    <div class="center-panel"><div class="deckgrid">${cards}</div></div>
  </div>`;
}

export function endHTML(run, won) {
  return `<div class="end-screen ${won ? 'win' : 'lose'}">
    <div style="font-size:84px">${won ? '🌅' : '🌑'}</div>
    <h1>${won ? 'The Furnace Relights' : 'Your Ember Goes Out'}</h1>
    <div class="story">${won
      ? 'The Hollow Furnace takes your coal and breathes again. Above the ash, somewhere, a kettle starts to sing. The city will warm — one keeper, one deck, one descent at a time.'
      : 'Ash settles over the road you walked. Somewhere below, the furnace waits for the next keeper with a deck of living coals.'}</div>
    <div class="end-stats">
      <div><b>${run.floor + 1}/9</b>floors descended</div>
      <div><b>${run.kills}</b>enemies felled</div>
      <div><b>${run.deck.length}</b>cards in deck</div>
      <div><b>${run.relics.length}</b>relics carried</div>
      <div><b>${run.gold}</b>gold left</div>
    </div>
    <button class="bigbtn" data-action="restart">Descend Again</button>
  </div>`;
}

// ---------------- SVG creature art ----------------
function svg(inner, scale) {
  const size = Math.round(202 * (scale || 1));
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200">${inner}</svg>`;
}
const eyes = (x1, x2, y, r = 6, color = '#ffd76b') =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${color}"/>`;

export function playerArt() {
  return svg(`
    <ellipse cx="100" cy="186" rx="52" ry="9" fill="rgba(0,0,0,.45)"/>
    <path d="M100 26 C64 40 52 96 46 182 L154 182 C148 96 136 40 100 26Z" fill="#4a2c3a"/>
    <path d="M100 26 C74 38 64 84 60 182 L84 182 C84 110 88 58 100 26Z" fill="#5d3849"/>
    <circle cx="100" cy="66" r="27" fill="#2a1a20"/>
    <path d="M73 66 a27 27 0 0 1 54 0 l0 -14 a27 20 0 0 0 -54 0Z" fill="#6b4257"/>
    ${eyes(90, 110, 68, 4.5, '#ffc46b')}
    <path d="M128 108 l26 14" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/>
    <g>
      <rect x="146" y="118" width="30" height="38" rx="5" fill="#2a1a10" stroke="#c98a4a" stroke-width="3"/>
      <circle cx="161" cy="137" r="11" fill="#ffb35c"/>
      <circle cx="161" cy="137" r="19" fill="rgba(255,150,60,.28)"/>
    </g>
    <path d="M62 128 q38 16 76 0 l-4 16 q-34 12 -68 0Z" fill="#c95a2e"/>`, 1.02);
}

export function enemyArt(art, hue, scale) {
  const body = `hsl(${hue} 55% 34%)`;
  const dark = `hsl(${hue} 60% 20%)`;
  const light = `hsl(${hue} 80% 58%)`;
  const shadow = '<ellipse cx="100" cy="186" rx="54" ry="9" fill="rgba(0,0,0,.45)"/>';
  switch (art) {
    case 'imp': return svg(`${shadow}
      <path d="M138 150 q44 6 40 -34 q22 30 -6 48 q-18 12 -34 -14Z" fill="${dark}"/>
      <circle cx="161" cy="108" r="13" fill="#ff9a3c"/><circle cx="161" cy="108" r="7" fill="#ffd76b"/>
      <ellipse cx="100" cy="128" rx="52" ry="56" fill="${body}"/>
      <ellipse cx="100" cy="146" rx="32" ry="34" fill="${light}" opacity=".55"/>
      <path d="M58 66 q-20 -30 -4 -48 q16 14 22 40Z" fill="${dark}"/>
      <path d="M142 66 q20 -30 4 -48 q-16 14 -22 40Z" fill="${dark}"/>
      <path d="M46 108 q-26 4 -30 -16 q20 -8 34 4Z" fill="${dark}"/>
      <path d="M154 108 q26 4 30 -16 q-20 -8 -34 4Z" fill="${dark}"/>
      ${eyes(82, 118, 104, 8)}
      <path d="M76 134 q24 18 48 0 l-8 14 l-8 -9 l-8 11 l-8 -11 l-8 9Z" fill="#fff2df"/>`, scale);
    case 'bat': return svg(`${shadow}
      <path d="M92 96 q-58 -44 -84 -10 q20 4 18 20 q16 -4 20 12 q14 -8 24 6 q10 -14 22 -10Z" fill="${dark}"/>
      <path d="M108 96 q58 -44 84 -10 q-20 4 -18 20 q-16 -4 -20 12 q-14 -8 -24 6 q-10 -14 -22 -10Z" fill="${dark}"/>
      <ellipse cx="100" cy="122" rx="34" ry="44" fill="${body}"/>
      <path d="M78 84 l-8 -30 l24 16Z" fill="${dark}"/><path d="M122 84 l8 -30 l-24 16Z" fill="${dark}"/>
      ${eyes(88, 112, 112, 6, '#ff8ab0')}
      <path d="M90 134 l5 12 l5 -10 l5 10 l5 -12 q-10 6 -20 0Z" fill="#fff2df"/>
      <circle cx="100" cy="152" r="9" fill="#ff9a3c" opacity=".85"/>`, scale);
    case 'hound': return svg(`${shadow}
      <path d="M158 104 q40 -18 34 -52 q20 34 -8 58 q-14 12 -26 -6Z" fill="rgba(160,170,200,.5)"/>
      <ellipse cx="104" cy="128" rx="62" ry="38" fill="${body}"/>
      <rect x="58" y="150" width="15" height="34" rx="6" fill="${dark}"/>
      <rect x="128" y="150" width="15" height="34" rx="6" fill="${dark}"/>
      <circle cx="48" cy="102" r="30" fill="${body}"/>
      <path d="M30 118 q-22 8 -16 22 q16 8 34 -4Z" fill="${dark}"/>
      <path d="M52 76 q4 -26 22 -30 q2 20 -8 34Z" fill="${dark}"/>
      ${eyes(42, 42, 98, 6, '#a8d4f0')}
      <path d="M20 136 l6 10 l6 -8 l6 8 l4 -12 q-12 6 -22 2Z" fill="#fff2df"/>
      <path d="M84 96 q30 -12 58 2 l-4 14 q-26 -10 -50 -2Z" fill="${light}" opacity=".6"/>`, scale);
    case 'wraith': return svg(`${shadow}
      <path d="M100 22 C58 22 44 66 46 118 l-4 62 l20 -18 l16 18 l16 -18 l16 18 l16 -18 l20 18 l-4 -62 C156 66 142 22 100 22Z" fill="${body}" opacity=".92"/>
      <path d="M100 22 C72 22 58 60 58 118 l-2 44 l18 -14 l14 14 l12 -16 l12 16 l14 -14 l18 14 l-2 -44 C142 60 128 22 100 22Z" fill="${light}" opacity=".35"/>
      <ellipse cx="80" cy="82" rx="10" ry="16" fill="#140a18"/>
      <ellipse cx="120" cy="82" rx="10" ry="16" fill="#140a18"/>
      <circle cx="80" cy="86" r="4" fill="#c8a8ff"/><circle cx="120" cy="86" r="4" fill="#c8a8ff"/>
      <ellipse cx="100" cy="118" rx="9" ry="15" fill="#140a18"/>
      <circle cx="100" cy="152" r="10" fill="#8a5ac0" opacity=".8"/>`, scale);
    case 'knight': return svg(`${shadow}
      <path d="M100 8 q34 10 30 44 l-30 -12 l-30 12 q-4 -34 30 -44Z" fill="#c94a2e"/>
      <path d="M62 52 h76 v58 q0 30 -38 40 q-38 -10 -38 -40Z" fill="${body}"/>
      <path d="M62 52 h76 v16 h-76Z" fill="${light}"/>
      <rect x="72" y="82" width="56" height="10" rx="5" fill="#1a0f0a"/>
      ${eyes(86, 114, 87, 4, '#ffb35c')}
      <path d="M92 104 h16 v34 h-16Z" fill="${dark}"/>
      <path d="M34 108 l34 -8 v52 q-18 16 -34 20 q-6 -34 0 -64Z" fill="${dark}" stroke="${light}" stroke-width="3"/>
      <circle cx="50" cy="134" r="10" fill="#ff9a3c"/>
      <path d="M150 178 l14 -84 l10 2 l-8 84Z" fill="#c8ccd4"/>
      <rect x="138" y="168" width="34" height="8" rx="4" fill="#8a5a34"/>
      <path d="M74 152 h52 l6 32 h-64Z" fill="${dark}"/>`, scale);
    case 'witch': return svg(`${shadow}
      <path d="M100 118 C70 130 58 160 54 184 h92 C142 160 130 130 100 118Z" fill="${dark}"/>
      <circle cx="100" cy="96" r="30" fill="#e8c39a"/>
      <path d="M40 84 q60 -26 120 0 q-8 14 -30 12 q-30 -8 -60 0 q-22 2 -30 -12Z" fill="${body}"/>
      <path d="M72 72 C78 34 96 14 128 6 C112 30 118 52 128 72 q-28 -10 -56 0Z" fill="${body}"/>
      ${eyes(89, 111, 96, 5, '#7a2a4a')}
      <path d="M88 114 q12 8 24 0" stroke="#7a2a4a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M146 184 l8 -96" stroke="#6b4a2a" stroke-width="7" stroke-linecap="round"/>
      <circle cx="156" cy="76" r="16" fill="#ff9a3c"/><circle cx="156" cy="76" r="8" fill="#ffd76b"/>
      <path d="M74 140 q26 12 52 0 l-4 14 q-22 10 -44 0Z" fill="${light}"/>`, scale);
    case 'golem': return svg(`${shadow}
      <rect x="18" y="92" width="34" height="76" rx="14" fill="${dark}"/>
      <rect x="148" y="92" width="34" height="76" rx="14" fill="${dark}"/>
      <path d="M52 78 q48 -22 96 0 l8 106 h-112Z" fill="${body}"/>
      <path d="M66 40 h68 l10 44 h-88Z" fill="${dark}"/>
      ${eyes(84, 116, 62, 6, '#ff9a3c')}
      <path d="M70 108 l22 16 l-14 20 l26 14" stroke="#ff9a3c" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M132 100 l-16 22 l18 16" stroke="#ffb35c" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="128" r="15" fill="#ff7a26"/><circle cx="100" cy="128" r="8" fill="#ffd76b"/>
      <path d="M60 184 h34 v-22 h-34Z M106 184 h34 v-22 h-34Z" fill="${dark}"/>`, scale);
    case 'brute': return svg(`${shadow}
      <path d="M26 84 q-18 58 8 92 l26 -8 q-14 -44 -8 -80Z" fill="${dark}"/>
      <path d="M174 84 q18 58 -8 92 l-26 -8 q14 -44 8 -80Z" fill="${dark}"/>
      <ellipse cx="100" cy="122" rx="64" ry="64" fill="${body}"/>
      <circle cx="100" cy="54" r="30" fill="${body}"/>
      <path d="M72 38 q-14 -22 -2 -34 q12 10 16 28Z" fill="#e8dcc8"/>
      <path d="M128 38 q14 -22 2 -34 q-12 10 -16 28Z" fill="#e8dcc8"/>
      ${eyes(88, 112, 52, 6, '#ffcf7a')}
      <path d="M82 74 q18 10 36 0 l-6 12 l-6 -7 l-6 9 l-6 -9 l-6 7Z" fill="#fff2df"/>
      <rect x="70" y="112" width="60" height="52" rx="10" fill="#2a1208" stroke="#8a5a34" stroke-width="4"/>
      <path d="M82 152 q6 -26 18 -34 q4 16 10 20 q8 -12 8 -22 q14 16 6 36Z" fill="#ff7a26"/>
      <path d="M92 152 q4 -16 10 -20 q6 10 10 20Z" fill="#ffd76b"/>`, scale);
    case 'matriarch': return svg(`${shadow}
      <path d="M100 30 C58 44 48 110 42 184 h116 C152 110 142 44 100 30Z" fill="${dark}"/>
      <path d="M100 30 C74 42 66 104 62 184 h76 C134 104 126 42 100 30Z" fill="${body}" opacity=".8"/>
      <ellipse cx="100" cy="72" rx="24" ry="30" fill="#e8d8e8"/>
      <path d="M72 44 l8 -24 l12 16 l8 -26 l8 26 l12 -16 l8 24 q-28 -10 -56 0Z" fill="#c9a84a"/>
      ${eyes(91, 109, 70, 4.5, '#5a2a6b')}
      <path d="M90 90 q10 6 20 0" stroke="#5a2a6b" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M52 128 q-26 10 -30 34 q22 4 36 -12Z" fill="${body}"/>
      <path d="M148 128 q26 10 30 34 q-22 4 -36 -12Z" fill="${body}"/>
      <circle cx="100" cy="136" r="13" fill="#b48ae0"/><circle cx="100" cy="136" r="7" fill="#e2c8ff"/>`, scale);
    case 'furnace': return svg(`${shadow}
      <rect x="76" y="6" width="48" height="44" rx="6" fill="${dark}"/>
      <path d="M84 6 q-6 -6 2 -6 M104 4 q-4 -6 4 -6 M118 8 q-4 -6 4 -6" stroke="rgba(200,190,200,.55)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M38 184 V84 q0 -38 62 -38 q62 0 62 38 v100Z" fill="${body}"/>
      <path d="M38 110 h124 M38 142 h124 M70 66 v44 M130 66 v44 M100 46 v30" stroke="${dark}" stroke-width="5"/>
      ${eyes(72, 128, 84, 8, '#ffd76b')}
      <path d="M58 128 a42 40 0 0 1 84 0 v40 h-84Z" fill="#1d0a05" stroke="#8a5a34" stroke-width="5"/>
      <path d="M72 162 q4 -34 16 -46 q4 20 12 26 q8 -16 10 -30 q16 20 12 50Z" fill="#ff7a26"/>
      <path d="M86 162 q4 -20 12 -26 q8 12 12 26Z" fill="#ffd76b"/>
      <path d="M38 120 q-24 8 -22 40 l22 4Z" fill="${dark}"/>
      <path d="M162 120 q24 8 22 40 l-22 4Z" fill="${dark}"/>
      <circle cx="100" cy="58" r="9" fill="#ff9a3c"/>`, scale);
    default: return svg(`${shadow}<circle cx="100" cy="110" r="60" fill="${body}"/>${eyes(82, 118, 104, 8)}`, scale);
  }
}
