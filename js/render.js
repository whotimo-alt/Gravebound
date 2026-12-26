// Drawing only. All art is drawn in code, so there are no image files to manage.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let scale = 1;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  // Always show a similar amount of the world, whatever the screen shape.
  const zoom = Math.sqrt((innerWidth * innerHeight) / (1050 * 680));
  view.w = innerWidth / zoom; view.h = innerHeight / zoom;
  scale = canvas.width / view.w;
}
addEventListener('resize', resize);
resize();

// ---------- Sprites: drawn once, then reused, with a pale copy for hit flashes ----------
const SPRITE_RES = 3;
function sprite(size, draw) {
  const make = flash => {
    const c = document.createElement('canvas');
    c.width = c.height = size * SPRITE_RES;
    const g = c.getContext('2d');
    g.scale(SPRITE_RES, SPRITE_RES);
    g.translate(size / 2, size / 2);
    g.lineJoin = g.lineCap = 'round';
    draw(g);
    if (flash) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#f6ecd6'; g.fillRect(-size, -size, size * 2, size * 2); }
    return c;
  };
  return { size, base: make(false), flash: make(true) };
}
function shape(g, fill, points, stroke = '#0b0f12') {
  g.beginPath();
  points.forEach((p, i) => p.length === 2 ? (i ? g.lineTo(...p) : g.moveTo(...p)) : g.quadraticCurveTo(...p));
  g.closePath();
  g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
}
function dot(g, x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }

const HEADGEAR = {
  crown: g => shape(g, '#d9b36a', [[-19, -50], [-23, -70], [-11, -60], [0, -74], [11, -60], [23, -70], [19, -50], [0, -57, -19, -50]]),
  horns(g) {
    shape(g, '#8b7f68', [[-15, -50], [-34, -52, -36, -72], [-22, -66, -8, -57]]);
    shape(g, '#8b7f68', [[15, -50], [34, -52, 36, -72], [22, -66, 8, -57]]);
  },
  bell(g) { shape(g, '#c48a3a', [[-24, -44], [-16, -52, -15, -62], [-12, -73, 0, -73], [12, -73, 15, -62], [16, -52, 24, -44], [0, -50, -24, -44]]); dot(g, 0, -45, 3.5, '#5a3a18'); },
  flame(g) {
    shape(g, '#e2622c', [[-17, -48], [-26, -60, -15, -72], [-13, -62, -7, -62], [-8, -72, 2, -74], [2, -64, 8, -62], [12, -66, 14, -72], [26, -60, 17, -48], [0, -56, -17, -48]]);
    shape(g, '#ffc765', [[-8, -52], [-8, -62, 0, -66], [8, -62, 8, -52]], null);
  },
  mitre(g) { shape(g, '#dfe8ee', [[-17, -49], [-20, -62, 0, -74], [20, -62, 17, -49], [0, -55, -17, -49]]); g.fillStyle = '#7fa6bd'; g.fillRect(-2, -69, 4, 14); g.fillRect(-7, -64, 14, 4); },
};

function bossSprite(robe, trim, eye, headgear) {
  return sprite(150, g => {
    shape(g, robe, [[-20, -22], [-52, 10, -46, 56], [-30, 48], [-16, 60], [0, 50], [16, 60], [30, 48], [46, 56], [52, 10, 20, -22]]);
    shape(g, trim, [[-9, -14], [-14, 20, -8, 50], [0, 45], [8, 50], [14, 20, 9, -14]]);
    shape(g, '#d9d0b8', [[-17, -40], [-20, -60, 0, -60], [20, -60, 17, -40], [15, -28, 8, -26], [7, -18], [-7, -18], [-8, -26], [-15, -28, -17, -40]]);
    dot(g, -7, -39, 5, '#120d10'); dot(g, 7, -39, 5, '#120d10');
    dot(g, -7, -39, 2.2, eye); dot(g, 7, -39, 2.2, eye);
    HEADGEAR[headgear](g);
    shape(g, trim, [[-46, -2], [-40, -22, -18, -22], [-22, -4, -46, -2]]);
    shape(g, trim, [[46, -2], [40, -22, 18, -22], [22, -4, 46, -2]]);
  });
}

const SPRITES = {
  hero: sprite(60, g => {
    shape(g, '#8c2f2b', [[-5, -12], [-18, 4, -15, 20], [-7, 17], [0, 21], [7, 17], [15, 20], [18, 4, 5, -12]]);
    shape(g, '#5f1f22', [[-3, -4], [-5, 10, -3, 18], [3, 18], [5, 10, 3, -4]], null);
    shape(g, '#a83d34', [[-10, -9], [-12, -25, 1, -27], [13, -24, 10, -9], [0, -4, -10, -9]]);
    shape(g, '#140d10', [[-3, -10], [-5, -21, 4, -21], [10, -19, 8, -10], [3, -7, -3, -10]], null);
    dot(g, 2, -14, 1.5, '#ffe2a0'); dot(g, 7, -14, 1.5, '#ffe2a0');
    g.strokeStyle = '#3a2b22'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(10, 0); g.lineTo(19, -3); g.stroke();
    shape(g, '#ffcf70', [[16, -2], [22, -2], [23, 8], [15, 8]], '#3a2b22');
  }),
  ghoul: sprite(48, g => {
    shape(g, '#4d6350', [[-8, -4], [-14, 8, -9, 17], [-3, 17], [-1, 11], [3, 17], [9, 17], [13, 4, 6, -6]]);
    shape(g, '#5f7a60', [[2, -4], [16, 0], [17, 5], [3, 3]]);
    shape(g, '#718c6c', [[-6, -7], [-8, -19, 3, -19], [14, -18, 11, -8], [6, -2, -6, -7]]);
    dot(g, 3, -11, 2, '#f3d36b'); dot(g, 9, -11, 2, '#f3d36b');
  }),
  bat: sprite(44, g => {
    shape(g, '#4a3a57', [[-3, 0], [-10, -13, -19, -8], [-17, -3], [-13, -2], [-12, 4], [-7, 2], [-3, 6]]);
    shape(g, '#4a3a57', [[3, 0], [10, -13, 19, -8], [17, -3], [13, -2], [12, 4], [7, 2], [3, 6]]);
    shape(g, '#6b5480', [[-5, -4], [-5, -11], [-1, -7], [1, -7], [5, -11], [5, -4], [6, 7, 0, 8], [-6, 7, -5, -4]]);
    dot(g, -2, -2, 1.4, '#ff8f7a'); dot(g, 2, -2, 1.4, '#ff8f7a');
  }),
  cultist: sprite(56, g => {
    shape(g, '#3f3766', [[-5, -9], [-15, 6, -12, 20], [12, 20], [15, 6, 5, -9]]);
    shape(g, '#574b8a', [[-9, -6], [-8, -22, 1, -30], [10, -22, 9, -6], [0, -1, -9, -6]]);
    dot(g, 1, -12, 5.5, '#0f0c18');
    dot(g, -1, -12, 1.4, '#e58cff'); dot(g, 4, -12, 1.4, '#e58cff');
    g.strokeStyle = '#7d6a4d'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 20); g.lineTo(14, -16); g.stroke();
    dot(g, 14, -18, 4.5, '#e58cff');
  }),
  golem: sprite(86, g => {
    shape(g, '#5b6166', [[-22, -12], [-33, 8, -27, 22], [-18, 22], [-16, 32], [-4, 32], [0, 22], [5, 32], [17, 32], [19, 22], [28, 22], [33, 8, 22, -12]]);
    shape(g, '#747b80', [[-22, -12], [-20, -27, 0, -27], [20, -27, 22, -12], [12, 2, 0, 2], [-12, 2, -22, -12]]);
    shape(g, '#4f6b4c', [[-20, -17], [-12, -28, 4, -27], [0, -20, -8, -20], [-12, -14, -20, -17]], null);
    dot(g, -4, -11, 3, '#f08a3c'); dot(g, 8, -11, 3, '#f08a3c');
    g.strokeStyle = '#33383c'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 6); g.lineTo(-4, 14); g.lineTo(-9, 22); g.moveTo(14, 4); g.lineTo(10, 12); g.stroke();
  }),
  bogsack: sprite(64, g => {
    shape(g, '#6b7a3c', [[-17, 18], [-26, 4, -16, -8], [-10, -20, 2, -17], [18, -18, 19, 0], [25, 12, 16, 20], [0, 24, -17, 18]]);
    dot(g, -9, 8, 5, '#9aa85a'); dot(g, 9, 11, 6, '#9aa85a'); dot(g, 13, -4, 4, '#9aa85a');
    dot(g, 0, -7, 2.6, '#ffe9a0'); dot(g, 8, -8, 2.6, '#ffe9a0');
    g.strokeStyle = '#0b0f12'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, 1); g.quadraticCurveTo(4, 5, 11, 0); g.stroke();
  }),
  leech: sprite(36, g => { shape(g, '#8a4a5a', [[-13, 6], [-12, -5, -2, -3], [3, -9, 11, -6], [16, -2, 11, 3], [6, 7, -2, 6], [-8, 11, -13, 6]]); dot(g, 9, -2, 1.6, '#ffe9a0'); }),
  wisp: sprite(48, g => {
    dot(g, 0, 0, 18, 'rgba(150,240,190,.18)');
    shape(g, '#7fd6a6', [[-8, 4], [-10, -6, -2, -9], [-3, -16, 4, -18], [2, -10, 7, -7], [12, 2, 5, 9], [-3, 13, -8, 4]], '#1d4a3c');
    dot(g, -1, 0, 2, '#12302a'); dot(g, 5, 0, 2, '#12302a');
  }),
  cinder: sprite(50, g => {
    shape(g, '#3a2a28', [[-8, -4], [-14, 8, -9, 17], [-3, 17], [-1, 11], [3, 17], [9, 17], [13, 4, 6, -6]]);
    shape(g, '#4d3632', [[-7, -6], [-9, -20, 3, -20], [15, -19, 12, -7], [6, -1, -7, -6]]);
    g.strokeStyle = '#ff8a3c'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, 2); g.lineTo(-1, 6); g.lineTo(-4, 11); g.moveTo(5, 0); g.lineTo(7, 7); g.moveTo(-3, -16); g.lineTo(1, -12); g.stroke();
    dot(g, 4, -11, 2.4, '#ffd27a'); dot(g, 10, -11, 2.4, '#ffd27a');
  }),
  wraith: sprite(58, g => {
    shape(g, '#b9cbd6', [[-8, -10], [-10, -25, 2, -25], [14, -24, 11, -8], [15, 6, 11, 20], [6, 14], [2, 22], [-3, 14], [-9, 20], [-14, 5, -8, -10]], '#3c5564');
    shape(g, '#203441', [[-2, -10], [-3, -19, 4, -19], [10, -18, 8, -10], [3, -6, -2, -10]], null);
    dot(g, 1, -13, 1.6, '#bff2ff'); dot(g, 6, -13, 1.6, '#bff2ff');
  }),
  warden: bossSprite('#33423c', '#5d7a62', '#f3d36b', 'horns'),
  ringer: bossSprite('#47311f', '#99683a', '#ffb050', 'bell'),
  smith: bossSprite('#35211f', '#8a3b22', '#ffb050', 'flame'),
  abbot: bossSprite('#5f7685', '#a9c3d0', '#6fe0ff', 'mitre'),
  queen: bossSprite('#3b1830', '#8c2f55', '#ff6d8a', 'crown'),
  chest: sprite(52, g => {
    shape(g, '#7a4a26', [[-17, -2], [17, -2], [16, 14], [-16, 14]]);
    shape(g, '#99612f', [[-18, -2], [-18, -15, 0, -15], [18, -15, 18, -2]]);
    g.fillStyle = '#d9b36a'; g.fillRect(-12, -12, 4, 25); g.fillRect(8, -12, 4, 25);
    shape(g, '#ffd98a', [[-4, -5], [4, -5], [4, 4], [-4, 4]]);
  }),
  flower: sprite(44, g => {
    g.strokeStyle = '#5f7a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 18); g.quadraticCurveTo(-4, 6, 0, -5); g.stroke();
    shape(g, '#6f8c42', [[0, 11], [-10, 10, -12, 3], [-3, 3, 0, 11]]);
    for (let i = 0; i < 6; i++) { g.save(); g.translate(0, -8); g.rotate(i / 6 * TAU); shape(g, '#c3d86a', [[-3, -3], [-5, -9, 0, -12], [5, -9, 3, -3]], '#3d4a20'); g.restore(); }
    dot(g, 0, -8, 4, '#8c2f55');
  }),
  reeds: sprite(60, g => { g.strokeStyle = '#46603f'; g.lineWidth = 2.5; for (const [x, t] of [[-12, -8], [-5, -20], [3, -12], [10, -22]]) { g.beginPath(); g.moveTo(x * 0.6, 20); g.quadraticCurveTo(x * 0.7, 4, x, t); g.stroke(); shape(g, '#5e4630', [[x - 2.5, t - 7], [x + 2.5, t - 7], [x + 2.5, t + 4], [x - 2.5, t + 4]], null); } }),
  emberrock: sprite(80, g => {
    shape(g, '#4a3f3e', [[-26, 26], [-29, 6], [-14, -14], [4, -20], [22, -4], [29, 26]], '#1c1514');
    g.strokeStyle = '#d9602c'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 24); g.lineTo(-7, 9); g.lineTo(-13, -2); g.moveTo(-7, 9); g.lineTo(8, 4); g.lineTo(14, 15); g.stroke();
  }),
  pine: sprite(150, g => {
    g.fillStyle = '#28343a'; g.fillRect(-4, 38, 8, 24);
    for (const [y, w] of [[44, 34], [18, 27], [-8, 20]]) { shape(g, '#3d545c', [[-w, y], [0, y - 40], [w, y], [0, y - 7, -w, y]], '#1c282d'); shape(g, '#c6d8df', [[-w * 0.38, y - 24], [0, y - 40], [w * 0.38, y - 24], [0, y - 28, -w * 0.38, y - 24]], null); }
  }),
  pillar: sprite(90, g => { shape(g, '#56525e', [[-10, 32], [-10, -18], [-4, -28], [2, -20], [10, -26], [10, 32]], '#1b1820'); shape(g, '#6a6573', [[-15, 40], [-14, 30], [14, 30], [15, 40]], '#1b1820'); g.fillStyle = '#464250'; g.fillRect(-5, -14, 3, 42); g.fillRect(3, -14, 3, 42); }),
  tomb: sprite(60, g => { shape(g, '#3d4a50', [[-13, 20], [-13, -8], [-13, -22, 0, -22], [13, -22, 13, -8], [13, 20]], '#141b1f'); g.fillStyle = '#2a353a'; g.fillRect(-1.5, -14, 3, 16); g.fillRect(-6, -9, 12, 3); }),
  tree: sprite(150, g => {
    g.strokeStyle = '#1b2224';
    [[9, [0, 62, -5, 30, 2, 4]], [6, [2, 6, -10, -18, -32, -32]], [6, [2, 8, 10, -20, 30, -44]], [4, [-14, -18, -18, -38, -12, -56]], [4, [16, -24, 34, -22, 48, -30]], [3, [-24, -28, -44, -26, -54, -40]]]
      .forEach(([w, p]) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); });
  }),
};

SPRITES.shade = sprite(60, g => {
  g.drawImage(SPRITES.hero.base, -30, -30, 60, 60);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(48,30,92,.88)'; g.fillRect(-30, -30, 60, 60);
});

function put(s, x, y, flip = 1, sx = 1, sy = 1, flash = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * sx, sy);
  ctx.drawImage(flash ? s.flash : s.base, -s.size / 2, -s.size / 2, s.size, s.size);
  ctx.restore();
}

// ---------- Ground ----------
const makeGround = ([base, dark, light, grass]) => {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) {
    // Drawn at every wrap-around position so the tile has no visible seams.
    const x = rand(0, 512), y = rand(0, 512), r = rand(40, 100), tone = pick([dark, light]);
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
      const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      grad.addColorStop(0, `rgba(${tone},.7)`); grad.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = grad; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  g.strokeStyle = grass; g.lineWidth = 1.5;
  for (let i = 0; i < 70; i++) { const x = rand(8, 504), y = rand(12, 504); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y - 6); g.moveTo(x, y); g.lineTo(x + 1, y - 8); g.moveTo(x, y); g.lineTo(x + 5, y - 5); g.stroke(); }
  for (let i = 0; i < 22; i++) { g.fillStyle = pick(['rgba(255,255,255,.08)', 'rgba(0,0,0,.2)']); g.beginPath(); g.ellipse(rand(10, 500), rand(10, 500), rand(2, 6), rand(2, 4), 0, 0, TAU); g.fill(); }
  return ctx.createPattern(c, 'repeat');
};
const grounds = STAGES.map(s => makeGround(s.ground));
let backdrop = 0;                              // the stage shown behind the menus, set by ui.js

const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

function scenery(list, cam, props) {
  const size = 230;
  for (let cx = Math.floor((cam.x - view.w / 2) / size) - 1; cx <= (cam.x + view.w / 2) / size + 1; cx++)
    for (let cy = Math.floor((cam.y - view.h / 2) / size) - 1; cy <= (cam.y + view.h / 2) / size + 1; cy++) {
      const h = hash(cx, cy);
      if (h > 0.42 || (!cx && !cy)) continue;
      const prop = SPRITES[props[h < 0.12 ? 0 : 1]], x = (cx + hash(cy, cx + 9)) * size, y = (cy + hash(cx + 5, cy)) * size;
      list.push({ y: y + prop.size * 0.38, draw: () => put(prop, x, y, h * 50 % 2 < 1 ? 1 : -1) });
    }
}

function shadow(x, y, r) { ctx.fillStyle = 'rgba(8,12,14,.45)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, TAU); ctx.fill(); }

// ---------- Frame ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function render(now) {
  const cam = S ? { x: S.hero.x, y: S.hero.y } : { x: now * 0.012, y: 400 };
  if (S && S.shake > 0 && !calm.matches) { cam.x += rand(-1, 1) * S.shake * 22; cam.y += rand(-1, 1) * S.shake * 22; }
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2 - cam.x * scale, canvas.height / 2 - cam.y * scale);
  const st = STAGES[S ? S.stage : backdrop];
  ctx.fillStyle = grounds[S ? S.stage : backdrop];
  ctx.fillRect(cam.x - view.w / 2 - 2, cam.y - view.h / 2 - 2, view.w + 4, view.h + 4);

  const standing = [];
  scenery(standing, cam, st.props);
  if (S) {
    drawGround();
    for (const c of S.chests) standing.push({ y: c.y + 14, draw: () => drawChest(c) });
    for (const o of S.orbs) standing.push({ y: o.y + 6, draw: () => drawHeart(o) });
    for (const w of S.weapons) for (const f of w.flowers || []) standing.push({ y: f.y, draw: () => { const k = Math.min(1, f.life * 2); put(SPRITES.flower, f.x, f.y - 18 * k, 1, k, k); } });
    for (const e of S.enemies) if (Math.abs(e.x - cam.x) < view.w / 2 + 90 && Math.abs(e.y - cam.y) < view.h / 2 + 90) standing.push({ y: e.y + e.r, draw: () => drawEnemy(e) });
    standing.push({ y: S.hero.y + 18, draw: drawHero });
  }
  standing.sort((a, b) => a.y - b.y).forEach(o => o.draw());
  if (S) drawAir();

  // The hero's lantern: warm in the middle, night at the edges.
  const reach = Math.hypot(view.w, view.h) / 2;
  const glow = ctx.createRadialGradient(cam.x, cam.y, 20, cam.x, cam.y, reach);
  glow.addColorStop(0, 'rgba(255,196,110,.13)'); glow.addColorStop(0.3, 'rgba(60,50,60,.05)'); glow.addColorStop(1, `rgba(8,12,20,${st.dark})`);
  if (st.dark > 0.8) glow.addColorStop(0.55, 'rgba(20,34,36,.62)');   // fog closes in
  ctx.fillStyle = glow;
  ctx.fillRect(cam.x - view.w / 2 - 2, cam.y - view.h / 2 - 2, view.w + 4, view.h + 4);
  if (S) drawOverlay();
}

function drawGround() {
  for (const z of S.zones) {
    const fade = Math.min(1, z.t * 6, (z.life - z.t) * 2.5);
    ctx.globalAlpha = fade;
    const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r);
    if (z.pull) { g.addColorStop(0, '#12060a'); g.addColorStop(0.4, '#5a1710'); g.addColorStop(0.8, 'rgba(240,110,40,.75)'); }
    else if (z.color) { g.addColorStop(0, z.color + (z.cling ? '55' : 'aa')); g.addColorStop(0.7, z.color + (z.cling ? '44' : '66')); }
    else { g.addColorStop(0, 'rgba(255,190,90,.8)'); g.addColorStop(0.6, 'rgba(230,100,40,.55)'); }
    g.addColorStop(1, z.color ? z.color + '00' : 'rgba(120,30,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const p = (S.time * 1.3 + i * 0.37 + z.seed) % 1, a = i * 2.4 + z.seed, d = z.r * 0.75 * hash(i, 3);
      dot(ctx, z.x + Math.cos(a) * d, z.y + Math.sin(a) * d - p * 26, 4 * (1 - p), z.color || '#ffd27a');
    }
    ctx.globalAlpha = 1;
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const w of S.wires) {
    ctx.globalAlpha = Math.min(1, (w.life - w.t) * 3);
    for (const [width, color] of [[7, 'rgba(130,150,255,.25)'], [1.6, '#cdd6ff']]) {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(w.a.x, w.a.y);
      for (let j = 1; j < 4; j++) ctx.lineTo(w.a.x + (w.b.x - w.a.x) * j / 4 + rand(-4, 4), w.a.y + (w.b.y - w.a.y) * j / 4 + rand(-4, 4));
      ctx.lineTo(w.b.x, w.b.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  for (const w of S.weapons) {
    if (w.thread && w.thread.length > 1) {
      ctx.beginPath(); w.thread.forEach(p => ctx.lineTo(p.x, p.y + 12)); ctx.lineTo(S.hero.x, S.hero.y + 12);
      ctx.strokeStyle = 'rgba(255,92,108,.25)'; ctx.lineWidth = 9; ctx.stroke();
      ctx.strokeStyle = '#ff5c6c'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    if (w.shades) for (const p of w.shades) {
      ctx.globalAlpha = 0.6; shadow(p.x, p.y + 19, 14);
      put(SPRITES.shade, p.x, p.y, p.flip || 1);
      ctx.globalAlpha = 1;
    }
  }
  for (const b of S.blasts) if (b.hurts) {
    // The circle fills up, and bursts when full.
    ctx.globalAlpha = 0.22; dot(ctx, b.x, b.y, b.r, b.color);
    ctx.globalAlpha = 0.35; dot(ctx, b.x, b.y, b.r * Math.min(1, b.t / b.delay), b.color);
    ctx.globalAlpha = 0.9; ctx.strokeStyle = b.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (S.boss && S.boss.state === 'aim') {
    const b = S.boss;
    ctx.strokeStyle = 'rgba(216,70,60,.4)'; ctx.lineWidth = b.r * 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + b.cx * 330, b.y + b.cy * 330); ctx.stroke();
  }
  for (const g of S.gems) {
    const big = g.value >= 20 ? 8 : g.value >= 5 ? 6 : 4, y = g.y + Math.sin(S.time * 4 + g.x) * 2;
    dot(ctx, g.x, y, big + 4, 'rgba(110,220,200,.18)');
    ctx.fillStyle = g.value >= 20 ? '#ffd98a' : '#8ff0dc';
    ctx.beginPath(); ctx.moveTo(g.x, y - big * 1.4); ctx.lineTo(g.x + big, y); ctx.lineTo(g.x, y + big * 1.4); ctx.lineTo(g.x - big, y); ctx.fill();
  }
}

function drawEnemy(e) {
  const flip = S.hero.x < e.x ? -1 : 1, t = S.time * 7 + e.wobble;
  if (e.boss) {
    // Some bosses are oversized versions of a common enemy.
    const giant = ENEMIES[e.look], k = e.r / (giant ? giant.r : 38);
    shadow(e.x, e.y + (giant ? e.r * 1.25 : 54 * k), e.r);
    put(SPRITES[e.look], e.x, e.y + Math.sin(S.time * 3) * 3, flip, k, k, e.flash > 0);
    return;
  }
  if (e.faded) ctx.globalAlpha = 0.22;
  if (e.glow) dot(ctx, e.x, e.y, 20 + Math.sin(S.time * 30) * 4, 'rgba(190,255,215,.45)');
  const fly = e.type === 'bat', hop = fly ? Math.sin(t * 2) * 4 - 8 : -Math.abs(Math.sin(t)) * 3;
  shadow(e.x, e.y + e.r * 1.25, e.r);
  put(SPRITES[e.type], e.x, e.y + hop, flip, 1, fly ? 1 + Math.sin(t * 3) * 0.25 : 1, e.flash > 0);
  ctx.globalAlpha = 1;
  if (S.time < e.slowUntil) { ctx.globalAlpha = 0.4; dot(ctx, e.x, e.y, e.r * 1.1, '#9fd8f0'); ctx.globalAlpha = 1; }
}

function drawHeart(o) {
  const y = o.y - 8 + Math.sin(S.time * 4 + o.x) * 3;
  shadow(o.x, o.y + 6, 9);
  ctx.save(); ctx.translate(o.x, y);
  ctx.fillStyle = '#ff4d63'; ctx.strokeStyle = '#2a0b10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-16, -1, -9, -14, 0, -5); ctx.bezierCurveTo(9, -14, 16, -1, 0, 10);
  ctx.fill(); ctx.stroke(); ctx.restore();
}

function drawChest(c) {
  const age = S.time - c.born, drop = Math.max(0, 1 - age * 3) * 60;
  dot(ctx, c.x, c.y, 34 + Math.sin(S.time * 3) * 4, 'rgba(255,211,106,.16)');
  shadow(c.x, c.y + 14, 18);
  put(SPRITES.chest, c.x, c.y - drop);
}

// One figure for each character.
const robe = (g, c) => shape(g, c, [[-6, -10], [-15, 6, -13, 20], [0, 22], [13, 20], [15, 6, 6, -10]]);
const face = (g, skin, eye) => { dot(g, 0, -14, 8, skin); dot(g, -3, -14, 1.6, eye); dot(g, 3, -14, 1.6, eye); };
SPRITES.bolt = sprite(60, g => {      // Witch: tall hat and green-lit eyes
  robe(g, '#5b3a86'); face(g, '#cfe3c0', '#1d6b4f');
  shape(g, '#35205a', [[-16, -17], [-6, -20], [4, -30], [12, -27], [7, -20], [16, -17], [0, -15]]);
  dot(g, 14, 2, 4, '#7fe0d0');
});
SPRITES.crossbow = sprite(60, g => {  // Hunter: green hood and crossbow
  robe(g, '#3f5a32'); shape(g, '#2c4023', [[-11, -8], [-13, -26, 0, -27], [13, -26, 11, -8], [0, -3]]); face(g, '#d9b08c', '#1b1410');
  shape(g, '#8a6438', [[6, 1], [21, 1], [21, 5], [6, 5]]); shape(g, '#d9c27a', [[16, -7], [23, 3], [16, 13], [19, 3]]);
});
SPRITES.blades = sprite(60, g => {    // Fallen Knight: steel helm, red plume, shield
  robe(g, '#59636e');
  shape(g, '#a83d34', [[-2, -24], [-10, -30, -16, -18], [-8, -22, -2, -19]]);
  shape(g, '#aab4bd', [[-9, -6], [-9, -24, 0, -24], [9, -24, 9, -6], [0, -3]]);
  shape(g, '#14181c', [[-7, -16], [7, -16], [7, -13], [-7, -13]], null);
  shape(g, '#7a2f2b', [[-20, -2], [-7, -2], [-8, 10, -13, 15], [-19, 10, -20, -2]]);
});
SPRITES.storm = sprite(60, g => {     // Stormcaller: white hair and a charged staff
  robe(g, '#2f4f8f'); dot(g, 0, -16, 10, '#eef4ff'); face(g, '#c79a7a', '#2a6cff');
  shape(g, '#eef4ff', [[-8, -19], [-2, -28], [0, -22], [6, -29], [8, -18]]);
  shape(g, '#6b4a2f', [[13, -16], [16, -16], [16, 20], [13, 20]]); dot(g, 14.5, -20, 5.5, '#8fd8ff');
});

function drawHero() {
  const h = S.hero, hurt = S.time < h.safeUntil && Math.sin(S.time * 45) > 0;
  shadow(h.x, h.y + 19, 14);
  put(SPRITES[playing()] || SPRITES.hero, h.x, h.y - (h.moving ? Math.abs(Math.sin(S.time * 11)) * 3 : 0), h.flip, 1, 1, hurt);
}

function drawPath() {
  const far = 2000, top = -PATH.half - 16, bottom = PATH.half + 16;
  ctx.fillStyle = '#06080a';
  ctx.fillRect(PATH.start - far, top - far, PATH.end - PATH.start + far * 2, far);
  ctx.fillRect(PATH.start - far, bottom, PATH.end - PATH.start + far * 2, far);
  ctx.fillRect(PATH.start - far, top, far - 16, bottom - top);
  ctx.fillRect(PATH.end + 16, top, far, bottom - top);
  ctx.strokeStyle = '#6b5a45'; ctx.lineWidth = 8;
  ctx.strokeRect(PATH.start - 16, top, PATH.end - PATH.start + 32, bottom - top);
  ctx.strokeStyle = 'rgba(217,179,106,.4)'; ctx.lineWidth = 4; ctx.setLineDash([18, 22]);
  ctx.beginPath();
  for (let i = 1; i < PATH.areas; i++) { ctx.moveTo(i * PATH.area, top); ctx.lineTo(i * PATH.area, bottom); }
  ctx.stroke(); ctx.setLineDash([]);
  if (!S.gate) { ctx.fillStyle = '#e0606c'; ctx.fillRect(PATH.area * 3 - 6, top, 12, bottom - top); }
  if (S.dark > PATH.start) {
    ctx.fillStyle = 'rgba(70,10,60,.75)'; ctx.fillRect(PATH.start, top, S.dark - PATH.start, bottom - top);
    ctx.fillStyle = '#d0508c'; ctx.fillRect(S.dark - 4, top, 8, bottom - top);
  }
}

function drawLight() {
  const h = S.hero, far = Math.hypot(view.w, view.h) * 0.62;
  const glow = ctx.createRadialGradient(h.x, h.y, 30, h.x, h.y, far);
  glow.addColorStop(0, 'rgba(255,214,150,.10)'); glow.addColorStop(0.45, 'rgba(0,0,0,0)'); glow.addColorStop(1, 'rgba(2,4,10,.55)');
  ctx.fillStyle = glow; ctx.fillRect(h.x - far * 1.5, h.y - far * 1.5, far * 3, far * 3);
}

function drawAir() {
  drawLight();
  drawPath();
  for (const w of S.weapons) for (const p of w.parts || []) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(p.size / 15, p.size / 15);
    shape(ctx, w.evolved ? '#d9b9ff' : '#d5dfe3', [[-15, -3], [6, -6, 19, 3], [4, 6, -15, 4]], '#26313a');
    ctx.restore();
  }
  for (const p of S.shots) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    if (p.kind === 'spear') { const k = p.r / 12; ctx.scale(k, k); shape(ctx, '#efe5cb', [[-22, -2], [8, -3], [8, -7], [26, 0], [8, 7], [8, 3], [-22, 2]], '#3c352a'); }
    else if (p.kind === 'bloom') shape(ctx, p.color || '#dcea96', [[-9, -2.5], [10, 0], [-9, 2.5]], '#3d4a20');
    else if (p.kind === 'wave') { ctx.globalAlpha = Math.min(0.85, p.life * 4); ctx.strokeStyle = p.color; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(-p.r * 0.6, 0, p.r, -1.1, 1.1); ctx.stroke(); ctx.globalAlpha = 1; }
    else { shape(ctx, 'rgba(127,224,208,.35)', [[4, -7], [-12, -5, -26, 0], [-12, 5, 4, 7]], null); dot(ctx, 0, 0, 7, '#7fe0d0'); dot(ctx, 1, 0, 4, '#eafffa'); }
    ctx.restore();
  }
  for (const l of S.lobs) {
    const p = l.t / l.dur, x = l.x0 + (l.x1 - l.x0) * p, y = l.y0 + (l.y1 - l.y0) * p - Math.sin(p * Math.PI) * 70;
    dot(ctx, x, y, 7, '#5a2a18'); dot(ctx, x, y, 4.5, l.zone.color || '#ffb357');
  }
  for (const f of S.fx) {
    const k = f.t / f.life;
    ctx.globalAlpha = 1 - k;
    if (f.kind === 'dot') dot(ctx, f.x, f.y, f.size, f.color);
    else if (f.kind === 'loop') {
      ctx.beginPath(); f.points.forEach(p => ctx.lineTo(p.x, p.y)); ctx.closePath();
      ctx.strokeStyle = '#ffb3ba'; ctx.lineWidth = 4; ctx.stroke();
      ctx.globalAlpha = (1 - k) * 0.5; ctx.fillStyle = '#ff3c50'; ctx.fill();
    } else if (f.kind === 'slash') {
      ctx.strokeStyle = '#c9b3ff'; ctx.lineWidth = 9 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.8, f.a, f.a + 1 + k * 3.2); ctx.stroke();
    }
    else if (f.kind === 'ring') {
      const r = f.r * (1 - (1 - k) ** 3);
      ctx.strokeStyle = f.color; ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke();
      if (f.fill) { ctx.globalAlpha = (1 - k) * 0.2; ctx.fillStyle = f.color; ctx.fill(); }
    } else {
      for (const [width, color] of [[7, 'rgba(130,150,255,.4)'], [2.5, '#eef1ff']]) {
        ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
        f.points.forEach((p, i) => {
          if (!i) return ctx.moveTo(p.x, p.y);
          const o = f.points[i - 1];
          for (let j = 1; j < 4; j++) ctx.lineTo(o.x + (p.x - o.x) * j / 4 + rand(-9, 9), o.y + (p.y - o.y) * j / 4 + rand(-9, 9));
          ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}

// Drawn above the darkness so danger and health stay readable at the screen edge.
function drawOverlay() {
  for (const p of S.enemyShots) { dot(ctx, p.x, p.y, 11, 'rgba(255,90,110,.28)'); dot(ctx, p.x, p.y, 6.5, '#ff6474'); dot(ctx, p.x, p.y, 3, '#fff0e6'); }
  ctx.textAlign = 'center';
  for (const t of S.texts) {
    ctx.font = `700 ${t.big ? 19 : t.color ? 17 : 13}px Georgia, serif`;
    ctx.globalAlpha = Math.max(0, 1 - t.t / (t.color ? 0.9 : 0.55)); ctx.fillStyle = t.color || '#f4ead2'; ctx.fillText(t.v, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  // Arrows at the screen edge point to chests out of view.
  for (const c of S.chests) {
    const dx = c.x - S.hero.x, dy = c.y - S.hero.y, k = Math.min((view.w / 2 - 34) / Math.abs(dx), (view.h / 2 - 74) / Math.abs(dy));
    if (k >= 1) continue;
    ctx.save(); ctx.translate(S.hero.x + dx * k, S.hero.y + dy * k); ctx.rotate(Math.atan2(dy, dx));
    shape(ctx, '#ffd36a', [[-9, -10], [13, 0], [-9, 10], [-4, 0]], '#2a1c0c');
    ctx.restore();
  }
  const h = S.hero, k = h.hp / maxHp();
  ctx.fillStyle = 'rgba(8,11,13,.8)'; ctx.fillRect(h.x - 22, h.y + 27, 44, 6);
  ctx.fillStyle = k < 0.3 ? '#ff5b4a' : '#d8574a'; ctx.fillRect(h.x - 21, h.y + 28, 42 * k, 4);
}
