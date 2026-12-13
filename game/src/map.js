// Branching room map: 9 floors left-to-right, the last floor is the boss.
// Every node links to 1-2 nodes on the next floor; every node has a parent,
// so any road you pick can always reach the Hollow Furnace.

export const NODE_INFO = {
  combat: { icon: '⚔', label: 'Fight' },
  elite: { icon: '☠', label: 'Elite' },
  rest: { icon: '🛌', label: 'Rest' },
  shop: { icon: '🪙', label: 'Shop' },
  event: { icon: '?', label: 'Event' },
  boss: { icon: '🔥', label: 'BOSS' },
};

export function generateMap(rng) {
  const floors = 9;
  const rows = [];
  for (let f = 0; f < floors; f++) {
    if (f === floors - 1) { rows.push([{ type: 'boss' }]); continue; }
    if (f === floors - 2) { rows.push([{ type: 'rest' }, { type: 'rest' }]); continue; }
    const count = f === 0 ? 2 : 2 + Math.floor(rng() * 3); // 2..4
    const row = [];
    for (let i = 0; i < count; i++) row.push({ type: rollType(rng, f) });
    rows.push(row);
  }
  // Guarantee one shop and one elite on the road.
  ensureType(rows, rng, 'shop', 2, 6);
  ensureType(rows, rng, 'elite', 2, 6);

  const nodes = [];
  rows.forEach((row, f) => {
    row.forEach((n, i) => {
      const node = {
        id: nodes.length, floor: f, slot: i,
        x: f / (floors - 1),
        y: row.length === 1 ? 0.5 : 0.12 + (0.76 * i) / (row.length - 1) + (rng() - 0.5) * 0.05,
        type: n.type, children: [], visited: false,
      };
      nodes.push(node);
    });
  });
  const byFloor = (f) => nodes.filter((n) => n.floor === f);
  for (let f = 0; f < floors - 1; f++) {
    const cur = byFloor(f);
    const next = byFloor(f + 1);
    for (const node of cur) {
      const sorted = [...next].sort((a, b) => Math.abs(a.y - node.y) - Math.abs(b.y - node.y));
      node.children.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.children.push(sorted[1].id);
    }
    for (const target of next) {
      if (!cur.some((n) => n.children.includes(target.id))) {
        const nearest = [...cur].sort((a, b) => Math.abs(a.y - target.y) - Math.abs(b.y - target.y))[0];
        nearest.children.push(target.id);
      }
    }
  }
  return { nodes, floors };
}

function rollType(rng, floor) {
  if (floor === 0) return 'combat';
  const r = rng();
  if (r < 0.5) return 'combat';
  if (r < 0.62 && floor >= 2) return 'elite';
  if (r < 0.74) return 'event';
  if (r < 0.86) return 'rest';
  return 'shop';
}

function ensureType(rows, rng, type, loFloor, hiFloor) {
  const has = rows.some((row, f) => f >= loFloor && f <= hiFloor && row.some((n) => n.type === type));
  if (has) return;
  const f = loFloor + Math.floor(rng() * (hiFloor - loFloor + 1));
  const row = rows[f];
  row[Math.floor(rng() * row.length)].type = type;
}

// Nodes the player may travel to from `currentId` (-1 = before floor 0).
export function availableNodes(map, currentId) {
  if (currentId < 0) return map.nodes.filter((n) => n.floor === 0).map((n) => n.id);
  return map.nodes[currentId].children;
}
