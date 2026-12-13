// EMBERLINE — terrain legend, unit classes and the two battle maps.
// Terrain chars: . ash plain   F pine forest (cover, cost 2)   ~ river (blocked)
//                B stone bridge  ^ cliff (blocked, blocks shots)  L lava fissure (burns)
export const COLS = 12, ROWS = 8;
export const TERRAIN = {
  '.': { name: 'Ash plain', cost: 1, cover: 0 },
  'F': { name: 'Pine forest', cost: 2, cover: 2 },
  '~': { name: 'Ember river', cost: 99, cover: 0 },
  'B': { name: 'Stone bridge', cost: 1, cover: 0 },
  '^': { name: 'Cliff', cost: 99, cover: 0 },
  'L': { name: 'Lava fissure', cost: 1, cover: 0, lava: 3 },
};
export const CLASSES = {
  vanguard: { role: 'Vanguard', hp: 26, move: 4, minR: 1, maxR: 1, dmg: 9, hit: 90, speed: 6, color: '#ffd166', glyph: 'V' },
  ranger:   { role: 'Ranger',   hp: 18, move: 4, minR: 2, maxR: 4, dmg: 7, hit: 85, speed: 9, color: '#4be1c3', glyph: 'R' },
  pyro:     { role: 'Pyro',     hp: 17, move: 3, minR: 2, maxR: 3, dmg: 6, hit: 80, speed: 5, color: '#ff9f43', glyph: 'P', aoe: 1, burn: 2 },
  medic:    { role: 'Medic',    hp: 18, move: 4, minR: 1, maxR: 3, dmg: 3, hit: 85, speed: 7, color: '#a7f3d0', glyph: 'M', heal: 8 },
  brute:    { role: 'Brute',    hp: 30, move: 3, minR: 1, maxR: 1, dmg: 8, hit: 80, speed: 3, color: '#ff4d6d', glyph: 'B' },
  lancer:   { role: 'Lancer',   hp: 22, move: 5, minR: 1, maxR: 2, dmg: 6, hit: 85, speed: 8, color: '#f72585', glyph: 'L' },
  archer:   { role: 'Archer',   hp: 16, move: 4, minR: 2, maxR: 4, dmg: 6, hit: 82, speed: 8, color: '#ff70a6', glyph: 'A' },
  shaman:   { role: 'Shaman',   hp: 18, move: 3, minR: 2, maxR: 3, dmg: 5, hit: 80, speed: 4, color: '#c77dff', glyph: 'S', heal: 7 },
  runner:   { role: 'Runner',   hp: 15, move: 6, minR: 1, maxR: 1, dmg: 5, hit: 88, speed: 10, color: '#ff9770', glyph: 'r' },
  hexer:    { role: 'Hexer',    hp: 17, move: 3, minR: 2, maxR: 3, dmg: 7, hit: 78, speed: 5, color: '#e040fb', glyph: 'H', burn: 2 },
};
const P = (name, cls, x, y) => ({ name, cls, x, y, team: 'player' });
const E = (name, cls, x, y) => ({ name, cls, x, y, team: 'enemy' });
export const LEVELS = [
  {
    title: 'The Ashen Ford', objective: 'Defeat all 6 raiders',
    rows: [
      '..FF...~~.^^',
      '.FF....~~F..',
      '..F...~~..F.',
      '....FBBB.F..',
      '...~~..F....',
      '..F~~...LL..',
      '.F.~~..F.LL.',
      '....~~...F..',
    ],
    units: [
      P('Kael', 'vanguard', 3, 4), P('Sera', 'ranger', 4, 3),
      P('Ivo', 'pyro', 2, 6), P('Mina', 'medic', 1, 5),
      E('Ghor', 'brute', 7, 4), E('Vask', 'lancer', 8, 3),
      E('Sleet', 'archer', 10, 1), E('Vex', 'shaman', 10, 5),
      E('Pip', 'runner', 8, 6), E('Odo', 'hexer', 11, 3),
    ],
  },
  {
    title: 'Cinder Steps', objective: 'Defeat all 7 raiders',
    rows: [
      '.FF..^^..FF.',
      '..F..^^.F...',
      '....LLL..F..',
      '.F..L.B..~~.',
      '....L.B.~~..',
      '..F...B~~.F.',
      '.FF..LL...F.',
      '....F...LL..',
    ],
    units: [
      P('Kael', 'vanguard', 2, 4), P('Sera', 'ranger', 1, 2),
      P('Ivo', 'pyro', 2, 6), P('Mina', 'medic', 0, 5),
      E('Rokk', 'brute', 8, 4), E('Tarn', 'lancer', 9, 2),
      E('Ysra', 'archer', 11, 1), E('Vex', 'shaman', 10, 6),
      E('Pip', 'runner', 8, 6), E('Odo', 'hexer', 11, 4),
      E('Mara', 'lancer', 9, 7),
    ],
  },
];
