// Canvas renderer: dusk ford board, distinct unit silhouettes, range overlays, HUD.
import { COLS, ROWS, TERRAIN, CLASSES } from './maps.js';
import { key, terrainAt } from './rules.js';
export const W = 1280, H = 720, TILE = 76, BX = 14, BY = 96;
export const tileXY = (x, y) => [BX + x * TILE, BY + y * TILE];
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function text(g, s, x, y, size, color, align = 'left', weight = 700) {
  g.font = `${weight} ${size}px system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(s, x, y);
}
function drawTile(g, level, x, y, t) {
  const [px, py] = tileXY(x, y), ch = terrainAt(level, x, y), v = hash(x, y, 1);
  const base = { '.': ['#4a5d3a', '#54683f'], 'F': ['#2e4a2c', '#355434'], '~': ['#0e6e7e', '#12879a'], 'B': ['#8a7a5c', '#97855f'], '^': ['#5b4a52', '#66525c'], 'L': ['#3a2320', '#462a24'] }[ch];
  g.fillStyle = v > 0.5 ? base[0] : base[1]; g.fillRect(px, py, TILE, TILE);
  if (ch === '.' || ch === 'F') { // grass flecks + embers drifting in the dusk
    g.strokeStyle = 'rgba(190,220,140,.35)'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const gx = px + 8 + hash(x, y, i + 2) * 60, gy = py + 12 + hash(x, y, i + 9) * 56; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + 3, gy - 7); g.stroke(); }
    if (v > 0.72) { g.fillStyle = 'rgba(255,150,60,.8)'; g.beginPath(); g.arc(px + 14 + v * 44, py + 16 + hash(x, y, 7) * 44, 2.2, 0, 7); g.fill(); }
  }
  if (ch === '~') { // animated river with foam streaks
    const grad = g.createLinearGradient(px, py, px + TILE, py + TILE);
    grad.addColorStop(0, '#0b5f73'); grad.addColorStop(0.55, '#1293a8'); grad.addColorStop(1, '#0d7488');
    g.fillStyle = grad; g.fillRect(px, py, TILE, TILE);
    g.strokeStyle = 'rgba(190,245,255,.55)'; g.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 22 + Math.sin(t / 480 + x + i * 2) * 3;
      g.beginPath(); g.moveTo(px + 6, wy);
      g.bezierCurveTo(px + 24, wy - 6, px + 48, wy + 6, px + TILE - 6, wy - 2); g.stroke();
    }
  }
  if (ch === 'B') { // stone bridge: planks, rails, worn centre line
    g.fillStyle = '#9c8a66'; g.fillRect(px, py + 8, TILE, TILE - 16);
    g.strokeStyle = 'rgba(70,55,35,.55)'; g.lineWidth = 2;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(px + i * TILE / 4, py + 8); g.lineTo(px + i * TILE / 4, py + TILE - 8); g.stroke(); }
    g.fillStyle = '#6e5c3e'; g.fillRect(px, py + 4, TILE, 7); g.fillRect(px, py + TILE - 11, TILE, 7);
    g.fillStyle = '#7d6a48'; for (const dx of [4, TILE - 12]) { g.fillRect(px + dx, py + 2, 8, 12); g.fillRect(px + dx, py + TILE - 14, 8, 12); }
  }
  if (ch === 'F') { // three pines per forest tile, cover shield badge
    for (const [dx, dy, s] of [[22, 30, 1], [52, 24, 0.82], [38, 54, 0.92]]) {
      g.fillStyle = '#4a3421'; g.fillRect(px + dx - 3, py + dy + 12 * s, 6, 12 * s);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = ['#1d3d24', '#26512e', '#2f6538'][i];
        const w = (30 - i * 7) * s, ty = py + dy + 14 * s - i * 13 * s;
        g.beginPath(); g.moveTo(px + dx - w / 2, ty); g.lineTo(px + dx + w / 2, ty); g.lineTo(px + dx, ty - 20 * s); g.closePath(); g.fill();
      }
    }
    g.fillStyle = 'rgba(10,30,16,.85)'; rr(g, px + TILE - 24, py + 4, 20, 20, 6); g.fill();
    text(g, '🛡', px + TILE - 14, py + 15, 13, '#b7f0c0', 'center');
  }
  if (ch === '^') { // cliff crag
    g.fillStyle = '#6d5964'; g.beginPath();
    g.moveTo(px + 6, py + TILE - 8); g.lineTo(px + 26, py + 14); g.lineTo(px + 44, py + 34); g.lineTo(px + 56, py + 10); g.lineTo(px + TILE - 6, py + TILE - 8); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,230,220,.35)'; g.beginPath();
    g.moveTo(px + 26, py + 14); g.lineTo(px + 36, py + 30); g.lineTo(px + 20, py + 34); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,170,90,.5)'; g.fillRect(px + 8, py + TILE - 12, TILE - 16, 3);
  }
  if (ch === 'L') { // glowing lava fissure
    const pulse = 0.75 + Math.sin(t / 300 + x * 2 + y) * 0.25;
    g.strokeStyle = `rgba(255,${Math.round(110 * pulse)},20,.95)`; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(px + 8, py + 58); g.lineTo(px + 30, py + 38); g.lineTo(px + 46, py + 48); g.lineTo(px + 68, py + 18); g.stroke();
    g.strokeStyle = 'rgba(255,220,120,.9)'; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(px + 8, py + 58); g.lineTo(px + 30, py + 38); g.lineTo(px + 46, py + 48); g.lineTo(px + 68, py + 18); g.stroke();
    g.fillStyle = 'rgba(255,120,30,.75)';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(px + 14 + hash(x, y, i + 20) * 48, py + 14 + hash(x, y, i + 30) * 48, 2.6, 0, 7); g.fill(); }
  }
  g.strokeStyle = 'rgba(12,18,14,.5)'; g.lineWidth = 1.4; g.strokeRect(px + 0.7, py + 0.7, TILE - 1.4, TILE - 1.4);
}
function drawUnit(g, u, t, active, selected) {
  const [px, py] = tileXY(u.x, u.y), cx = px + TILE / 2 + (u.ox || 0), cy = py + TILE / 2 + (u.oy || 0);
  const c = CLASSES[u.cls], bob = Math.sin(t / 420 + u.x * 2 + u.y) * 1.6;
  const big = u.cls === 'brute' ? 1.22 : u.cls === 'runner' ? 0.9 : 1;
  g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(cx, cy + 27 * big, 24 * big, 8, 0, 0, 7); g.fill();
  // team ring: cyan-gold heroes, magenta raiders; spent heroes dim
  g.lineWidth = selected ? 4.5 : 3.4;
  g.strokeStyle = u.team === 'player' ? (u.ap > 0 ? '#37e6d4' : 'rgba(120,140,140,.6)') : '#ff3d7e';
  g.beginPath(); g.ellipse(cx, cy + 26 * big, 26 * big, 10, 0, 0, 7); g.stroke();
  if (selected) { g.strokeStyle = `rgba(255,209,102,${0.65 + Math.sin(t / 180) * 0.3})`; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy + 26 * big, 31, 12, 0, 0, 7); g.stroke(); }
  const by = cy + bob, s = big;
  g.save(); g.translate(cx, by); g.scale(s, s);
  // cloak / body in class colour with dark outline
  g.fillStyle = c.color; g.strokeStyle = 'rgba(20,12,20,.85)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(-15, 24); g.quadraticCurveTo(-17, -6, -8, -14); g.lineTo(8, -14); g.quadraticCurveTo(17, -6, 15, 24); g.quadraticCurveTo(0, 29, -15, 24); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(0, -14); g.lineTo(8, -14); g.quadraticCurveTo(17, -6, 15, 24); g.quadraticCurveTo(6, 27, 0, 26); g.closePath(); g.fill();
  // head + class headgear: every silhouette reads at a glance
  g.fillStyle = '#f2c79b'; g.beginPath(); g.arc(0, -21, 9.5, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#241a20'; g.beginPath(); g.arc(-3.4, -21, 1.5, 0, 7); g.arc(3.4, -21, 1.5, 0, 7); g.fill();
  if (u.cls === 'vanguard') { g.fillStyle = '#c8d2dc'; g.beginPath(); g.arc(0, -23, 10.5, Math.PI, 0); g.fill(); g.fillRect(-2, -40, 4, 10); g.fillStyle = '#ffd166'; g.fillRect(-2, -40, 4, 4); }
  if (u.cls === 'ranger' || u.cls === 'archer') { g.fillStyle = u.cls === 'ranger' ? '#14532d' : '#5b1030'; g.beginPath(); g.moveTo(-11, -18); g.quadraticCurveTo(0, -40, 11, -18); g.quadraticCurveTo(0, -26, -11, -18); g.fill(); }
  if (u.cls === 'pyro' || u.cls === 'hexer') { g.fillStyle = '#3b1454'; g.beginPath(); g.moveTo(-13, -27); g.lineTo(13, -27); g.lineTo(2, -46); g.closePath(); g.fill(); g.fillStyle = '#ffb703'; g.beginPath(); g.arc(2, -46, 3.4, 0, 7); g.fill(); }
  if (u.cls === 'medic' || u.cls === 'shaman') { g.fillStyle = u.cls === 'medic' ? '#f8fafc' : '#e9d5ff'; g.beginPath(); g.arc(0, -21, 10.5, Math.PI * 1.05, Math.PI * 1.95); g.fill(); }
  if (u.cls === 'brute') { g.strokeStyle = '#f5e6c8'; g.lineWidth = 4.4; g.beginPath(); g.moveTo(-9, -27); g.quadraticCurveTo(-20, -36, -17, -46); g.moveTo(9, -27); g.quadraticCurveTo(20, -36, 17, -46); g.stroke(); }
  if (u.cls === 'lancer' || u.cls === 'runner') { g.fillStyle = u.cls === 'lancer' ? '#7f1d3f' : '#7c2d12'; g.beginPath(); g.moveTo(-10, -26); g.quadraticCurveTo(0, -38, 10, -26); g.lineTo(10, -20); g.lineTo(-10, -20); g.closePath(); g.fill(); }
  // weapon per class
  g.lineCap = 'round';
  if (u.cls === 'vanguard') { g.strokeStyle = '#e8eef4'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 8); g.lineTo(30, -20); g.stroke(); g.fillStyle = '#8a6d3b'; g.fillRect(11, 6, 10, 4); g.fillStyle = '#37e6d4'; rr(g, -27, -8, 15, 24, 5); g.fill(); g.strokeStyle = '#0f3d3a'; g.lineWidth = 2; g.stroke(); }
  if (u.cls === 'ranger' || u.cls === 'archer') { g.strokeStyle = '#6b4423'; g.lineWidth = 3.6; g.beginPath(); g.arc(19, -4, 17, -1.25, 1.25); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4; const bx = 19 + Math.cos(1.25) * 17; g.beginPath(); g.moveTo(bx, -4 - Math.sin(1.25) * 17); g.lineTo(bx, -4 + Math.sin(1.25) * 17); g.stroke(); }
  if (u.cls === 'pyro' || u.cls === 'hexer' || u.cls === 'shaman') { g.strokeStyle = '#5b3a1e'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(17, 22); g.lineTo(22, -26); g.stroke(); const fl = 1 + Math.sin(t / 130 + u.x) * 0.18; g.fillStyle = u.cls === 'shaman' ? '#c77dff' : '#ff8500'; g.beginPath(); g.ellipse(22, -33, 6 * fl, 10 * fl, 0.3, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(22, -31, 3 * fl, 5.6 * fl, 0.3, 0, 7); g.fill(); }
  if (u.cls === 'medic') { g.fillStyle = '#ffffff'; rr(g, -8, -6, 16, 18, 3); g.fill(); g.fillStyle = '#e11d48'; g.fillRect(-2, -3, 4, 12); g.fillRect(-6, 1, 12, 4); }
  if (u.cls === 'brute') { g.strokeStyle = '#5b3a1e'; g.lineWidth = 5; g.beginPath(); g.moveTo(17, 14); g.lineTo(27, -16); g.stroke(); g.fillStyle = '#9aa7b4'; g.beginPath(); g.moveTo(27, -16); g.lineTo(38, -8); g.lineTo(30, 4); g.lineTo(22, -4); g.closePath(); g.fill(); }
  if (u.cls === 'lancer') { g.strokeStyle = '#d6c9a8'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(14, 20); g.lineTo(34, -30); g.stroke(); g.fillStyle = '#e8eef4'; g.beginPath(); g.moveTo(34, -30); g.lineTo(28, -18); g.lineTo(38, -20); g.closePath(); g.fill(); }
  if (u.cls === 'runner') { g.strokeStyle = '#e8eef4'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(15, 10); g.lineTo(28, -6); g.stroke(); }
  g.restore();
  if (u.burn > 0) text(g, '🔥', cx + 24, cy - 34, 17, '#ffb703', 'center');
  if (active) { g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(cx - 8, py + 2); g.lineTo(cx + 8, py + 2); g.lineTo(cx, py + 13); g.closePath(); g.fill(); }
  // name plate + HP bar + AP pips
  const label = `${u.name} · ${c.role}`;
  g.font = '700 12.5px system-ui, sans-serif';
  const lw = g.measureText(label).width + 12;
  g.fillStyle = u.team === 'player' ? 'rgba(6,40,44,.88)' : 'rgba(52,8,28,.88)';
  rr(g, cx - lw / 2, py + TILE - 19, lw, 17, 6); g.fill();
  text(g, label, cx, py + TILE - 10, 12.5, '#ffffff', 'center');
  const bw = 52, frac = Math.max(0, u.hp / c.hp);
  g.fillStyle = 'rgba(0,0,0,.65)'; rr(g, cx - bw / 2, py + 3, bw, 9, 4); g.fill();
  g.fillStyle = frac > 0.5 ? '#4ade80' : frac > 0.25 ? '#fbbf24' : '#f87171';
  if (frac > 0) { rr(g, cx - bw / 2 + 1.5, py + 4.5, (bw - 3) * frac, 6, 3); g.fill(); }
  text(g, `${u.hp}`, cx, py + 8, 9.5, '#ffffff', 'center', 800);
  if (u.team === 'player') for (let i = 0; i < 2; i++) {
    g.fillStyle = i < u.ap ? '#ffd166' : 'rgba(255,255,255,.28)';
    g.beginPath(); g.arc(cx - 20 + i * 13, py + 20, 4.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.2; g.stroke();
  }
}

export function draw(g, S, t) {
  // dusk sky backdrop with ember glow on the horizon
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1b1030'); sky.addColorStop(0.45, '#3a1c3f'); sky.addColorStop(1, '#141d1c');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(1080, 60, 10, 1080, 60, 420);
  glow.addColorStop(0, 'rgba(255,140,50,.4)'); glow.addColorStop(1, 'rgba(255,140,50,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  // header: title, objective, round
  text(g, '🔥 EMBERLINE', 16, 24, 27, '#ffd166', 'left', 900);
  text(g, 'Hold the Ashen Ford', 222, 25, 16, '#cbb8e8', 'left', 600);
  const alive = S.units.filter(u => u.team === 'enemy' && u.hp > 0).length;
  g.fillStyle = 'rgba(20,10,28,.82)'; rr(g, 430, 6, 520, 38, 10); g.fill();
  g.strokeStyle = '#ff9f43'; g.lineWidth = 1.6; g.stroke();
  text(g, `⚔ ${S.level.objective} — Round ${S.round}`, 690, 25, 21, '#ffffff', 'center', 800);
  text(g, S.phase === 'player' ? 'YOUR TURN' : S.phase === 'enemy' ? 'RAIDERS MOVE…' : '', 1258, 24, 19, S.phase === 'player' ? '#4be1c3' : '#ff70a6', 'right', 900);
  // turn-order strip: initiative chips, acting side lit
  text(g, 'TURN ORDER', 16, 66, 12.5, '#a89cc4', 'left', 800);
  const order = [...S.units].filter(u => u.hp > 0).sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed);
  let cxp = 104;
  for (const u of order) {
    const c = CLASSES[u.cls], w = 104;
    const lit = (S.phase === 'player' && u.team === 'player' && u.ap > 0) || S.activeId === u.id;
    g.fillStyle = lit ? (u.team === 'player' ? 'rgba(14,90,86,.95)' : 'rgba(110,16,52,.95)') : 'rgba(28,22,44,.9)';
    rr(g, cxp, 50, w, 34, 9); g.fill();
    g.strokeStyle = lit ? '#ffd166' : 'rgba(255,255,255,.18)'; g.lineWidth = lit ? 2.4 : 1.2; g.stroke();
    g.fillStyle = c.color; g.beginPath(); g.arc(cxp + 16, 67, 11, 0, 7); g.fill();
    text(g, c.glyph, cxp + 16, 68, 13, '#1c1024', 'center', 900);
    text(g, u.name, cxp + 31, 61, 13.5, '#ffffff', 'left', 800);
    text(g, `${c.role} ${u.hp}♥`, cxp + 31, 76, 11, '#cbb8e8', 'left', 600);
    cxp += w + 7;
    if (cxp > W - 110) break;
  }
  // board frame + tiles
  g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, BX - 6, BY - 6, COLS * TILE + 12, ROWS * TILE + 12, 14); g.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(g, S.level, x, y, t);
  const sel = S.units.find(u => u.id === S.selectedId);
  if (sel && S.phase === 'player' && sel.ap > 0) {
    // attack range first (red), move range over it (cyan) — both visible at once
    for (const a of S.attackSet) {
      const [px, py] = tileXY(a.x, a.y);
      g.fillStyle = 'rgba(255,45,85,.34)'; g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      g.strokeStyle = 'rgba(255,90,120,.8)'; g.lineWidth = 2; g.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
    for (const k of S.moveSet.keys()) {
      const [x, y] = k.split(',').map(Number), [px, py] = tileXY(x, y);
      g.fillStyle = 'rgba(40,200,255,.30)'; rr(g, px + 5, py + 5, TILE - 10, TILE - 10, 10); g.fill();
      g.strokeStyle = 'rgba(140,240,255,.95)'; g.lineWidth = 2.2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(px + TILE / 2, py + TILE / 2, 4, 0, 7); g.fill();
    }
    if (S.hover && S.moveSet.has(key(S.hover.x, S.hover.y))) {
      const [px, py] = tileXY(S.hover.x, S.hover.y);
      g.strokeStyle = '#ffffff'; g.lineWidth = 3.4; rr(g, px + 3, py + 3, TILE - 6, TILE - 6, 10); g.stroke();
    }
    if (S.aoePreview) for (const a of S.aoePreview) {
      const [px, py] = tileXY(a.x, a.y);
      g.fillStyle = 'rgba(255,140,0,.5)'; g.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
    }
  }
  // keyboard cursor
  if (S.cursorOn) {
    const [px, py] = tileXY(S.cursor.x, S.cursor.y);
    g.strokeStyle = '#ffe45e'; g.lineWidth = 3.6; g.setLineDash([9, 6]);
    g.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4); g.setLineDash([]);
  }
  for (const u of [...S.units].filter(u => u.hp > 0).sort((a, b) => a.y - b.y))
    drawUnit(g, u, t, S.activeId === u.id, S.selectedId === u.id);
  // projectiles, particles, floating combat text
  for (const p of S.projectiles) {
    g.strokeStyle = p.color; g.lineWidth = 3.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); g.lineTo(p.x, p.y); g.stroke();
    g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, 4.6, 0, 7); g.fill();
  }
  for (const p of S.particles) {
    g.globalAlpha = Math.max(0, Math.min(1, p.life / 500));
    g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  for (const f of S.floaters) {
    g.font = `900 ${f.size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 5; g.strokeStyle = 'rgba(10,6,16,.9)'; g.strokeText(f.s, f.x, f.y);
    g.fillStyle = f.color; g.fillText(f.s, f.x, f.y);
  }
  drawPanel(g, S, sel, alive);
  if (S.banner) {
    g.fillStyle = 'rgba(16,8,26,.78)'; rr(g, 300, 300, 560, 92, 16); g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 2.4; g.stroke();
    text(g, S.banner.title, 580, 332, 34, '#ffd166', 'center', 900);
    text(g, S.banner.sub, 580, 366, 18, '#ffffff', 'center', 700);
  }
  if (S.over) {
    g.fillStyle = 'rgba(12,6,22,.55)'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(24,12,38,.92)'; rr(g, 340, 218, 600, 272, 20); g.fill();
    g.strokeStyle = S.over.win ? '#ffd166' : '#ff4d6d'; g.lineWidth = 3; g.stroke();
    text(g, S.over.win ? '🏆 THE FORD HOLDS!' : '💀 THE FORD FALLS', 640, 282, 42, S.over.win ? '#ffd166' : '#ff8fab', 'center', 900);
    text(g, S.over.msg, 640, 332, 20, '#ffffff', 'center', 700);
    text(g, `Rounds ${S.round} · Raiders down ${S.kills} · Heroes standing ${S.units.filter(u => u.team === 'player' && u.hp > 0).length}/4`, 640, 372, 18, '#cbb8e8', 'center', 700);
    g.fillStyle = '#ff9f43'; rr(g, 520, 404, 240, 54, 14); g.fill();
    text(g, '↻  PLAY AGAIN  (R)', 640, 432, 21, '#2a1408', 'center', 900);
  }
  if (S.help) {
    g.fillStyle = 'rgba(10,6,20,.72)'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(26,16,44,.97)'; rr(g, 290, 96, 700, 528, 20); g.fill();
    g.strokeStyle = '#4be1c3'; g.lineWidth = 2.4; g.stroke();
    text(g, 'HOW TO PLAY — EMBERLINE', 640, 138, 30, '#ffd166', 'center', 900);
    const lines = [
      'Click a hero (or press 1–4 / Tab), then click a CYAN tile to move.',
      'RED tiles are attack range — hover a raider for the damage preview, click to strike.',
      'Each hero has 2 AP: move + attack, attack + move, or two moves.  E = end turn.',
      '🌲 Forest = cover −2 damage & −8% to be hit, costs 2 to enter.  🌉 Bridge = +1 damage.',
      '🌊 River & cliffs block movement; cliffs block straight shots.  🔥 Lava burns for 3.',
      'Sera shoots 2–4 · Ivo blasts a 3×3 and sets foes burning · Mina heals allies.',
      'Clear the ford, then hold the Cinder Steps. If all 4 heroes fall, the ford falls.',
      'Keys: WASD/arrows cursor · Space confirm · E end turn · R restart · M mute · H help',
    ];
    lines.forEach((s, i) => text(g, s, 640, 196 + i * 46, 19, '#f3efff', 'center', 650));
    text(g, 'Press H or click to close', 640, 586, 17, '#a89cc4', 'center', 700);
  }
}
function drawPanel(g, S, sel, alive) {
  const x = 938, w = 328;
  g.fillStyle = 'rgba(18,12,34,.92)'; rr(g, x, BY - 6, w, ROWS * TILE + 12, 14); g.fill();
  g.strokeStyle = 'rgba(255,159,67,.5)'; g.lineWidth = 1.6; g.stroke();
  text(g, `MAP ${S.levelIndex + 1}/2 · ${S.level.title.replace('The ','')}`, x + 16, BY + 18, 16.5, '#ffd166', 'left', 900);
  text(g, `${alive} raiders`, x + w - 16, BY + 18, 15.5, '#ff8fab', 'right', 800);
  let y = BY + 52;
  if (sel) {
    const c = CLASSES[sel.cls];
    g.fillStyle = c.color; g.beginPath(); g.arc(x + 30, y + 16, 19, 0, 7); g.fill();
    text(g, c.glyph, x + 30, y + 17, 21, '#1c1024', 'center', 900);
    text(g, `${sel.name} — ${c.role}`, x + 58, y + 8, 22, '#ffffff', 'left', 900);
    text(g, `HP ${sel.hp}/${c.hp} · Move ${c.move} · Rng ${c.minR}–${c.maxR} · DMG ${c.dmg}`, x + 58, y + 32, 15, '#cbb8e8', 'left', 700);
    text(g, 'AP', x + 16, y + 62, 16, '#ffd166', 'left', 900);
    for (let i = 0; i < 2; i++) {
      g.fillStyle = i < sel.ap ? '#ffd166' : 'rgba(255,255,255,.22)';
      g.beginPath(); g.arc(x + 52 + i * 26, y + 62, 10, 0, 7); g.fill();
    }
    text(g, sel.ap > 0 ? 'cyan = move · red = attack' : 'spent — pick another hero', x + 112, y + 62, 15.5, '#9fe8ff', 'left', 700);
    y += 92;
  }
  // damage preview box — the decision, in big type
  g.fillStyle = S.preview ? 'rgba(90,20,20,.92)' : 'rgba(40,32,64,.85)';
  rr(g, x + 12, y, w - 24, 96, 12); g.fill();
  g.strokeStyle = S.preview ? '#ff5964' : 'rgba(255,255,255,.2)'; g.lineWidth = 2; g.stroke();
  if (S.preview) {
    const p = S.preview;
    text(g, '⚔ DAMAGE PREVIEW', x + w / 2, y + 20, 15, '#ffb3ba', 'center', 900);
    text(g, p.line1, x + w / 2, y + 48, 21, '#ffffff', 'center', 900);
    text(g, p.line2, x + w / 2, y + 76, 17, '#ffd166', 'center', 800);
  } else {
    text(g, 'Hover a raider in red range', x + w / 2, y + 36, 18, '#e8e2ff', 'center', 800);
    text(g, 'to preview damage & hit chance', x + w / 2, y + 64, 16, '#a89cc4', 'center', 700);
  }
  y += 110;
  // terrain legend
  const legend = [['#2e4a2c', '🌲 forest −2'], ['#1293a8', '🌊 river ✕'], ['#9c8a66', '🌉 bridge +1'], ['#ff6b1a', '🔥 lava −3']];
  legend.forEach(([col, s], i) => {
    const lx = x + 16 + (i % 2) * 158, ly = y + Math.floor(i / 2) * 30;
    g.fillStyle = col; rr(g, lx, ly - 11, 22, 22, 5); g.fill();
    text(g, s, lx + 28, ly, 14.5, '#e8e2ff', 'left', 700);
  });
  y += 72;
  text(g, 'BATTLE LOG', x + 16, y, 14, '#a89cc4', 'left', 900); y += 22;
  for (const line of S.log.slice(-5)) { text(g, line, x + 16, y, 15, '#f3efff', 'left', 650); y += 24; }
  // buttons
  const by = BY + ROWS * TILE - 58;
  g.fillStyle = S.phase === 'player' ? '#ff9f43' : 'rgba(255,255,255,.18)';
  rr(g, x + 12, by, 196, 52, 13); g.fill();
  text(g, 'END TURN  (E) ⏭', x + 110, by + 27, 20, S.phase === 'player' ? '#2a1408' : '#8b84a8', 'center', 900);
  g.fillStyle = 'rgba(255,255,255,.14)'; rr(g, x + 218, by, 46, 52, 13); g.fill();
  text(g, S.muted ? '🔇' : '🔊', x + 241, by + 27, 21, '#ffffff', 'center');
  g.fillStyle = 'rgba(255,255,255,.14)'; rr(g, x + 270, by, 46, 52, 13); g.fill();
  text(g, '?', x + 293, by + 27, 24, '#ffffff', 'center', 900);
  S.buttons = { end: [x + 12, by, 196, 52], mute: [x + 218, by, 46, 52], help: [x + 270, by, 46, 52] };
}
