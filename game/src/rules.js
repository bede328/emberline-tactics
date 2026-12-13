// Pure tactics rules: movement flood-fill, attack ranges, combat maths, AI planning.
import { COLS, ROWS, TERRAIN, CLASSES } from './maps.js';
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export function terrainAt(level, x, y) { return level.rows[y][x]; }
export function unitAt(units, x, y) { return units.find(u => u.hp > 0 && u.x === x && u.y === y); }

// Dijkstra flood fill honouring terrain cost; occupied tiles block, allies may be passed.
export function moveRange(level, units, unit) {
  const budget = CLASSES[unit.cls].move, best = new Map(), prev = new Map();
  const open = [{ x: unit.x, y: unit.y, c: 0 }];
  best.set(key(unit.x, unit.y), 0);
  while (open.length) {
    open.sort((a, b) => a.c - b.c);
    const cur = open.shift();
    if (cur.c > best.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = TERRAIN[terrainAt(level, x, y)];
      if (t.cost >= 99) continue;
      const occ = unitAt(units, x, y);
      if (occ && occ.team !== unit.team) continue;
      const c = cur.c + t.cost;
      if (c > budget || (best.has(key(x, y)) && best.get(key(x, y)) <= c)) continue;
      best.set(key(x, y), c); prev.set(key(x, y), key(cur.x, cur.y));
      open.push({ x, y, c });
    }
  }
  for (const k of [...best.keys()]) {
    const [x, y] = k.split(',').map(Number);
    if (unitAt(units, x, y) && !(x === unit.x && y === unit.y)) best.delete(k);
  }
  best.delete(key(unit.x, unit.y));
  return { tiles: best, prev };
}
export function pathTo(prev, unit, tx, ty) {
  const path = []; let k = key(tx, ty);
  while (k && k !== key(unit.x, unit.y)) {
    const [x, y] = k.split(',').map(Number); path.unshift({ x, y }); k = prev.get(k);
  }
  return path;
}
// Tiles a unit could strike from where it stands (red overlay).
export function attackTiles(unit) {
  const c = CLASSES[unit.cls], out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= c.minR && d <= c.maxR) out.push({ x, y });
  }
  return out;
}
export function canHit(level, attacker, target) {
  const c = CLASSES[attacker.cls], d = dist(attacker, target);
  if (d < c.minR || d > c.maxR) return false;
  // Cliffs block a straight shot along a row or column.
  if (attacker.x === target.x || attacker.y === target.y) {
    const sx = Math.sign(target.x - attacker.x), sy = Math.sign(target.y - attacker.y);
    let x = attacker.x + sx, y = attacker.y + sy;
    while (x !== target.x || y !== target.y) {
      if (terrainAt(level, x, y) === '^') return false;
      x += sx; y += sy;
    }
  }
  return true;
}
// The honest preview the HUD shows before you commit: damage, hit %, cover.
export function preview(level, attacker, target) {
  const c = CLASSES[attacker.cls];
  const cover = TERRAIN[terrainAt(level, target.x, target.y)].cover || 0;
  const high = terrainAt(level, attacker.x, attacker.y) === 'B' ? 1 : 0;
  return {
    dmg: Math.max(1, c.dmg + high - cover),
    hit: Math.max(35, Math.min(97, c.hit - cover * 8)),
    cover, aoe: !!c.aoe, burn: c.burn || 0,
  };
}
// Enemy brain: heal a wounded ally if able, else close on the nearest hero and strike.
export function planEnemy(level, units, foe) {
  const c = CLASSES[foe.cls];
  const heroes = units.filter(u => u.team === 'player' && u.hp > 0);
  const allies = units.filter(u => u.team === 'enemy' && u.hp > 0);
  if (c.heal) {
    const hurt = allies.filter(u => u.hp <= CLASSES[u.cls].hp - c.heal && dist(foe, u) <= 3 && u !== foe)
      .sort((a, b) => a.hp - b.hp)[0];
    if (hurt) return { type: 'heal', target: hurt };
  }
  const target = heroes.sort((a, b) => dist(foe, a) - dist(foe, b))[0];
  if (!target) return { type: 'wait' };
  if (canHit(level, foe, target)) return { type: 'attack', target };
  const { tiles, prev } = moveRange(level, units, foe);
  let bestTile = null, bestScore = 1e9;
  for (const k of tiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    const probe = { ...foe, x, y };
    const d = dist(probe, target);
    const lava = TERRAIN[terrainAt(level, x, y)].lava ? 6 : 0;
    const score = (canHit(level, probe, target) ? -50 : 0) + d * 4 + lava - (TERRAIN[terrainAt(level, x, y)].cover || 0);
    if (score < bestScore) { bestScore = score; bestTile = { x, y }; }
  }
  if (!bestTile) return { type: 'wait' };
  return { type: 'move-attack', path: pathTo(prev, foe, bestTile.x, bestTile.y), target };
}
