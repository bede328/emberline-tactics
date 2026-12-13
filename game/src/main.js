// EMBERLINE — game state, input, turn flow and the raider AI driver.
import { LEVELS, CLASSES, TERRAIN } from './maps.js';
import { moveRange, pathTo, attackTiles, canHit, preview, planEnemy, terrainAt, unitAt, key, dist } from './rules.js';
import { draw, W, H, TILE, BX, BY, tileXY } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game'), g = canvas.getContext('2d');
let seed = 20261213;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const S = {
  levelIndex: 0, level: LEVELS[0], units: [], round: 1, phase: 'player',
  selectedId: null, activeId: null, moveSet: new Map(), movePrev: new Map(), attackSet: [],
  hover: null, cursor: { x: 4, y: 3 }, cursorOn: false, preview: null, aoePreview: null,
  log: [], floaters: [], particles: [], projectiles: [], banner: null, over: null,
  help: false, muted: false, kills: 0, busy: false, buttons: {},
};
const heroes = () => S.units.filter(u => u.team === 'player' && u.hp > 0);
const raiders = () => S.units.filter(u => u.team === 'enemy' && u.hp > 0);
const sel = () => S.units.find(u => u.id === S.selectedId);
const wait = ms => new Promise(r => setTimeout(r, ms));
function log(s) { S.log.push(s); if (S.log.length > 30) S.log.shift(); }
function floater(x, y, s, color, size = 26, ttl = 1300) {
  const [px, py] = tileXY(x, y);
  S.floaters.push({ x: px + TILE / 2, y: py + 14, s, color, size, until: performance.now() + ttl });
}
function burst(x, y, color, n = 16, speed = 150) {
  const [px, py] = tileXY(x, y), cx = px + TILE / 2, cy = py + TILE / 2;
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, v = speed * (0.35 + rnd() * 0.85);
    S.particles.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 2.4 + rnd() * 3.6, color, life: 620 + rnd() * 420 });
  }
}
function loadLevel(idx, keepHp) {
  S.levelIndex = idx; S.level = LEVELS[idx]; S.round = 1; S.phase = 'player'; S.over = null;
  const hpBefore = keepHp ? Object.fromEntries(heroes().map(u => [u.name, u.hp])) : {};
  S.units = S.level.units.map((d, i) => ({
    ...d, id: i + 1, hp: hpBefore[d.name] ? Math.min(CLASSES[d.cls].hp, hpBefore[d.name] + 6) : CLASSES[d.cls].hp,
    ap: d.team === 'player' ? 2 : 0, burn: 0, ox: 0, oy: 0,
  }));
  S.log = [`— Map ${idx + 1}: ${S.level.title} —`, S.level.objective + '.'];
  select(heroes()[1] || heroes()[0]);
}
function refreshRanges() {
  const u = sel();
  if (!u || S.phase !== 'player' || u.ap <= 0) { S.moveSet = new Map(); S.attackSet = []; return; }
  const r = moveRange(S.level, S.units, u);
  S.moveSet = r.tiles; S.movePrev = r.prev; S.attackSet = attackTiles(u);
}
function select(u) {
  if (!u) return;
  S.selectedId = u.id; S.cursor = { x: u.x, y: u.y };
  refreshRanges(); updatePreview();
}
function updatePreview() {
  const u = sel(); S.preview = null; S.aoePreview = null;
  if (!u || S.phase !== 'player' || u.ap <= 0 || !S.hover) return;
  const target = unitAt(S.units, S.hover.x, S.hover.y);
  if (!target) return;
  const c = CLASSES[u.cls];
  if (target.team === 'player' && c.heal && target !== u && dist(u, target) <= 3) {
    S.preview = { line1: `${u.name} → ${target.name}: heal +${c.heal}`, line2: `HP ${target.hp} → ${Math.min(CLASSES[target.cls].hp, target.hp + c.heal)}` };
    return;
  }
  if (target.team !== 'enemy' || !canHit(S.level, u, target)) return;
  const p = preview(S.level, u, target);
  S.preview = {
    line1: `${c.role} → ${CLASSES[target.cls].role}: ${p.dmg} dmg`,
    line2: `${p.hit}% hit${p.cover ? ` · cover −${p.cover}` : ' · no cover'}${p.aoe ? ' · 3×3 + burn' : ''}`,
  };
  if (c.aoe) {
    S.aoePreview = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
      S.aoePreview.push({ x: target.x + dx, y: target.y + dy });
  }
}
async function animateMove(u, path) {
  for (const step of path) {
    const dx = step.x - u.x, dy = step.y - u.y, t0 = performance.now();
    while (performance.now() - t0 < 150) {
      const k = (performance.now() - t0) / 150;
      u.ox = dx * TILE * k; u.oy = dy * TILE * k; await wait(16);
    }
    u.x = step.x; u.y = step.y; u.ox = 0; u.oy = 0;
  }
}
async function shootFx(u, target, color) {
  const [ax, ay] = tileXY(u.x, u.y), [bx, by] = tileXY(target.x, target.y);
  const p = { x: ax + TILE / 2 + 14, y: ay + TILE / 2 - 16, vx: 0, vy: 0, color };
  const tx = bx + TILE / 2, ty = by + TILE / 2 - 12, t0 = performance.now();
  S.projectiles.push(p);
  while (performance.now() - t0 < 240) {
    const k = (performance.now() - t0) / 240;
    p.vx = (tx - (ax + TILE / 2)) * 4; p.vy = (ty - (ay + TILE / 2)) * 4;
    p.x = ax + TILE / 2 + 14 + (tx - ax - TILE / 2 - 14) * k;
    p.y = ay + TILE / 2 - 16 + (ty - ay - TILE / 2 + 16) * k - Math.sin(k * Math.PI) * 26;
    await wait(16);
  }
  S.projectiles = S.projectiles.filter(q => q !== p);
}
function hurt(target, dmg, label) {
  target.hp = Math.max(0, target.hp - dmg);
  floater(target.x, target.y, `−${dmg}`, '#ff5964', 30);
  burst(target.x, target.y, '#ff5964', 12, 130);
  if (target.hp <= 0) {
    floater(target.x, target.y, '☠ DOWN', '#ffd166', 24, 1700);
    burst(target.x, target.y, CLASSES[target.cls].color, 26, 190);
    log(`${target.name} the ${CLASSES[target.cls].role} falls!`);
    if (target.team === 'enemy') S.kills++;
    sfx.die();
  } else if (label) log(label);
}
async function attack(u, target) {
  const c = CLASSES[u.cls], p = preview(S.level, u, target);
  u.ap--; S.busy = true; S.activeId = u.id; refreshRanges(); S.preview = null; S.aoePreview = null;
  if (c.aoe) sfx.fire(); else if (c.maxR > 1) sfx.shoot(); else sfx.sword();
  if (dist(u, target) > 1) await shootFx(u, target, c.aoe ? '#ff8500' : '#ffe8a3');
  else await wait(180);
  const targets = c.aoe
    ? S.units.filter(v => v.hp > 0 && v.team !== u.team && Math.abs(v.x - target.x) <= 1 && Math.abs(v.y - target.y) <= 1)
    : [target];
  if (c.aoe) { burst(target.x, target.y, '#ff8500', 34, 230); burst(target.x, target.y, '#ffd166', 18, 150); }
  for (const v of targets) {
    if (rnd() * 100 < p.hit) {
      hurt(v, p.dmg, `${u.name} hits ${v.name} for ${p.dmg}${p.cover ? ' (cover −' + p.cover + ')' : ''}.`);
      if (c.burn && v.hp > 0) { v.burn = 2; floater(v.x, v.y, '🔥 BURNING', '#ffb703', 19, 1200); }
      sfx.hit();
    } else {
      floater(v.x, v.y, 'MISS', '#cbd5e1', 24);
      log(`${u.name} misses ${v.name} (${p.hit}% — forest cover helped).`);
      sfx.miss();
    }
  }
  S.activeId = null; S.busy = false;
  afterAction(u);
}
async function heal(u, target) {
  const c = CLASSES[u.cls]; u.ap--; S.busy = true;
  sfx.heal(); burst(target.x, target.y, '#4ade80', 20, 110);
  const got = Math.min(c.heal, CLASSES[target.cls].hp - target.hp);
  target.hp += got;
  floater(target.x, target.y, `+${got} HP`, '#4ade80', 28);
  log(`${u.name} heals ${target.name} for ${got}.`);
  await wait(320); S.busy = false; afterAction(u);
}
function afterAction(u) {
  if (checkEnd()) return;
  refreshRanges(); updatePreview();
  if (u && u.team === 'player' && u.ap <= 0) {
    const next = heroes().find(h => h.ap > 0);
    if (next) select(next); else log('All heroes spent — press E to end turn.');
  }
}
function checkEnd() {
  if (raiders().length === 0) {
    if (S.levelIndex === 0) {
      S.banner = { title: '🌉 THE FORD IS CLEAR!', sub: 'The raiders regroup at the Cinder Steps…' };
      sfx.win();
      setTimeout(() => { S.banner = null; loadLevel(1, true); log('Map 2 — Cinder Steps. Hold it!'); }, 2100);
      S.phase = 'banner';
    } else {
      S.over = { win: true, msg: 'Both crossings held. The ember river runs quiet tonight.' };
      S.phase = 'over'; sfx.win();
    }
    return true;
  }
  if (heroes().length === 0) {
    S.over = { win: false, msg: 'The raiders take the ford. Re-form and try again, commander.' };
    S.phase = 'over'; sfx.lose(); return true;
  }
  return false;
}

async function endTurn() {
  if (S.phase !== 'player' || S.busy || S.over) return;
  S.phase = 'enemy'; S.preview = null; S.aoePreview = null; S.busy = true;
  log(`— Raiders move (round ${S.round}) —`); sfx.turn();
  await wait(420);
  for (const foe of [...raiders()].sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed)) {
    if (foe.hp <= 0 || heroes().length === 0) continue;
    S.activeId = foe.id;
    if (foe.burn > 0) { foe.burn--; hurt(foe, 2, `${foe.name} burns for 2.`); await wait(380); if (foe.hp <= 0) continue; }
    const plan = planEnemy(S.level, S.units, foe);
    if (plan.type === 'heal') { await heal(foe, plan.target); }
    else {
      if (plan.type === 'move-attack' && plan.path.length) {
        await animateMove(foe, plan.path); sfx.move();
        const lava = TERRAIN[terrainAt(S.level, foe.x, foe.y)].lava;
        if (lava) hurt(foe, lava, `${foe.name} crosses lava (−${lava}).`);
      }
      const target = heroes().filter(h => canHit(S.level, foe, h))
        .sort((a, b) => a.hp - b.hp)[0];
      if (target && foe.hp > 0) { foe.ap = 1; await attack(foe, target); }
      else log(`${foe.name} advances toward the ford.`);
    }
    S.activeId = null;
    await wait(300);
    if (checkEnd()) { S.busy = false; return; }
  }
  S.round++; S.phase = 'player'; S.busy = false;
  for (const h of heroes()) {
    h.ap = 2;
    if (h.burn > 0) { h.burn--; hurt(h, 2, `${h.name} burns for 2.`); }
    const lava = TERRAIN[terrainAt(S.level, h.x, h.y)].lava;
    if (lava && h.hp > 0) hurt(h, lava, `${h.name} stands in lava (−${lava}).`);
  }
  log(`— Round ${S.round}: your move —`); sfx.turn();
  if (!checkEnd()) select(heroes().find(h => h.ap > 0) || heroes()[0]);
}
async function clickTile(x, y) {
  if (S.help) { S.help = false; return; }
  if (S.over) return;
  if (S.phase !== 'player' || S.busy) return;
  const u = sel(), target = unitAt(S.units, x, y);
  if (u && u.ap > 0 && target && target.team === 'player' && target !== u && CLASSES[u.cls].heal
      && target.hp < CLASSES[target.cls].hp && dist(u, target) <= 3) { await heal(u, target); return; }
  if (target && target.team === 'player') { select(target); sfx.select(); return; }
  if (!u || u.ap <= 0) return;
  if (target && target.team === 'enemy' && canHit(S.level, u, target)) { await attack(u, target); return; }
  if (S.moveSet.has(key(x, y))) {
    const path = pathTo(S.movePrev, u, x, y);
    u.ap--; S.busy = true; sfx.move();
    await animateMove(u, path);
    const terr = TERRAIN[terrainAt(S.level, x, y)];
    log(`${u.name} moves to ${terr.name.toLowerCase()}${terr.cover ? ' (cover −2)' : ''}.`);
    if (terr.lava) hurt(u, terr.lava, `${u.name} crosses lava (−${terr.lava}).`);
    S.busy = false; afterAction(u);
  }
}
function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * W / r.width, my = (e.clientY - r.top) * H / r.height;
  return { mx, my, x: Math.floor((mx - BX) / TILE), y: Math.floor((my - BY) / TILE) };
}
const inBtn = (b, mx, my) => b && mx >= b[0] && mx <= b[0] + b[2] && my >= b[1] && my <= b[1] + b[3];
canvas.addEventListener('mousemove', e => {
  const { x, y } = tileFromEvent(e);
  S.hover = (x >= 0 && y >= 0 && x < 12 && y < 8) ? { x, y } : null;
  if (S.hover) S.cursor = { ...S.hover };
  updatePreview();
});
canvas.addEventListener('click', e => {
  const { mx, my, x, y } = tileFromEvent(e);
  if (S.over) { restart(); return; }
  if (inBtn(S.buttons.end, mx, my)) { endTurn(); return; }
  if (inBtn(S.buttons.mute, mx, my)) { toggleMute(); return; }
  if (inBtn(S.buttons.help, mx, my)) { S.help = !S.help; return; }
  if (x >= 0 && y >= 0 && x < 12 && y < 8) clickTile(x, y);
  else if (S.help) S.help = false;
});
function toggleMute() { S.muted = !isMuted(); setMuted(S.muted); }
function restart() { S.kills = 0; seed = 20261213; loadLevel(0, false); log('New battle — hold the ford!'); }
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'h') { S.help = !S.help; return; }
  if (k === 'm') { toggleMute(); return; }
  if (k === 'r') { restart(); return; }
  if (S.help || S.over) return;
  if (k === 'e') { endTurn(); return; }
  if (['1', '2', '3', '4'].includes(k)) { const h = heroes()[Number(k) - 1]; if (h) { select(h); sfx.select(); } return; }
  if (k === 'tab') {
    e.preventDefault();
    const hs = heroes(), i = hs.findIndex(h => h.id === S.selectedId);
    select(hs[(i + 1) % hs.length]); sfx.select(); return;
  }
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[k]) {
    e.preventDefault(); S.cursorOn = true;
    S.cursor.x = Math.max(0, Math.min(11, S.cursor.x + dirs[k][0]));
    S.cursor.y = Math.max(0, Math.min(7, S.cursor.y + dirs[k][1]));
    S.hover = { ...S.cursor }; updatePreview(); return;
  }
  if (k === ' ' || k === 'enter') { e.preventDefault(); S.cursorOn = true; clickTile(S.cursor.x, S.cursor.y); }
});
// Screenshot staging: real, reachable battle states (used for the dossier shots).
function stage(name) {
  if (name === 'cover') {
    S.round = 3;
    const hp = { Kael: 21, Sera: 18, Ivo: 14, Mina: 18, Ghor: 22, Vask: 16, Sleet: 16, Vex: 18, Pip: 11, Odo: 17 };
    for (const u of S.units) u.hp = hp[u.name] ?? u.hp;
    S.units.find(u => u.name === 'Vask').burn = 1;
    log('Sera hits Ghor for 5 (cover −2).'); log('Vask is burning 🔥'); log('— Round 3: your move —');
    select(S.units.find(u => u.name === 'Sera'));
    S.hover = { x: 7, y: 4 }; updatePreview();
  } else if (name === 'aoe') {
    S.round = 4;
    for (const u of S.units) if (u.name === 'Ghor') u.hp = 13;
    select(S.units.find(u => u.name === 'Ivo'));
    // Ivo steps up to the ford so the blast preview covers the bridge fight.
    const ivo = sel(); ivo.x = 5; ivo.y = 5; refreshRanges();
    S.hover = { x: 7, y: 4 }; updatePreview();
    floater(7, 4, '🔥', '#ffb703', 34, 60000);
    log('Ivo readies a cinder blast…');
  } else if (name === 'level2') {
    loadLevel(1, false); S.round = 2; S.kills = 6;
    S.units.find(u => u.name === 'Kael').hp = 19;
    select(S.units.find(u => u.name === 'Kael'));
    log('Map 2 — Cinder Steps. Hold it!'); log('— Round 2: your move —');
  } else if (name === 'win') {
    loadLevel(1, false); S.round = 6; S.kills = 13;
    for (const u of S.units) if (u.team === 'enemy') u.hp = 0;
    S.units.find(u => u.name === 'Kael').hp = 15;
    S.over = { win: true, msg: 'Both crossings held. The ember river runs quiet tonight.' };
    S.phase = 'over';
  }
}
loadLevel(0, false);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stage(shot);
window.__emberline = S; // state handle for automated play-testing
let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  S.floaters = S.floaters.filter(f => f.until > now);
  for (const f of S.floaters) f.y -= dt * 0.028;
  S.particles = S.particles.filter(p => (p.life -= dt) > 0);
  for (const p of S.particles) { p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 260 * dt / 1000; }
  draw(g, S, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
