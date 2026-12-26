// Game rules: state, movement, combat, spawning, chests and level-ups. No drawing here.

const TAU = Math.PI * 2;
const pick = list => list[Math.floor(Math.random() * list.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

let S = null;                                  // the current run
const view = { w: 1100, h: 720 };              // visible world size, set by render.js
const input = { x: 0, y: 0 };                  // movement direction, set by ui.js

function newRun(weaponId, stage = 0, blessings = {}) {
  S = {
    stage, blessings: { ...blessings },
    area: 0, dark: -650,
    gate: false, orbs: [], guardAt: 0, charge: 0, shrineAt: 60, shrine: null,
    build: null, act: 0, asc: 0, startLevel: 1, actDone: false,
    time: 0, level: 1, xp: 0, kills: 0, bosses: 0, over: null,
    pending: [], choices: null, choiceFrom: null,      // why cards are shown: 'level', 'build', 'chest' or 'boss'
    hero: { x: 0, y: 0, hp: HERO.hp, fx: 1, fy: 0, flip: 1, safeUntil: 0, moving: false },
    weapons: [{ id: weaponId, level: 1, evolved: false, t: 0.3 }],
    relics: {}, dealt: {}, trail: [], trailAt: 0,
    enemies: [], shots: [], enemyShots: [], lobs: [], zones: [], wires: [], blasts: [], gems: [], chests: [], fx: [], texts: [],
    spawnDebt: 0, nextBoss: 0, nextSwarm: 50, nextChest: CHEST.first, nextErupt: 8, boss: null, shake: 0,
  };
  S.hero.hp = maxHp();
  S.rerolls = bonus('reroll');
  S.revives = bonus('dawn');
  for (let i = 0; i < bonus('head'); i++) { const id = pick(POWER_UPS); S.relics[id] = (S.relics[id] || 0) + 1; }
  grid.clear();
  return S;
}

const stage = () => STAGES[S.stage];

// Total bonus to a stat from this run's relics and permanent blessings.
const bonus = id => (S.relics[id] ? S.relics[id] * RELICS[id].per : 0) + (S.blessings[id] ? S.blessings[id] * BLESSINGS[id].per : 0);
const maxHp = () => HERO.hp + bonus('heart') + 40 * bonus('vigor');
const playing = () => S.weapons[0].id;
const moveSpeed = () => HERO.speed * (1 + bonus('boots'));

function heal(amount) {
  const h = S.hero, gained = Math.min(maxHp() - h.hp, amount * (S.asc >= 3 ? 0.5 : 1));
  h.hp += gained;
  if (gained >= 1) S.texts.push({ x: h.x, y: h.y - 34, v: `+${Math.round(gained)}`, t: 0, color: '#8fe08a' });
}

// ---------- Finding enemies quickly ----------
const CELL = 64;
const grid = new Map();
const cellKey = (cx, cy) => cx * 100003 + cy;

function buildGrid() {
  grid.clear();
  for (const e of S.enemies) {
    const k = cellKey(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    const list = grid.get(k);
    if (list) list.push(e); else grid.set(k, [e]);
  }
}

// Calls fn for each living, solid enemy touching the circle.
function area(x, y, r, fn) {
  const reach = r + 50;                        // 50 covers the largest boss radius
  const x1 = Math.floor((x + reach) / CELL), y1 = Math.floor((y + reach) / CELL);
  for (let cx = Math.floor((x - reach) / CELL); cx <= x1; cx++)
    for (let cy = Math.floor((y - reach) / CELL); cy <= y1; cy++) {
      const list = grid.get(cellKey(cx, cy));
      if (!list) continue;
      for (const e of list)
        if (!e.dead && !e.faded && (e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) fn(e);
    }
}

function nearest(x, y, range, count, skip) {
  const found = [];
  area(x, y, range, e => { if (!skip || !skip.has(e)) found.push(e); });
  const at = { x, y };
  return found.sort((a, b) => dist2(a, at) - dist2(b, at)).slice(0, count);
}

// ---------- Combat ----------
function shoot(o) {
  S.shots.push({ x: S.hero.x, y: S.hero.y - 8, vx: Math.cos(o.a) * o.speed, vy: Math.sin(o.a) * o.speed, hit: new Set(), ...o });
}

function damage(e, amount, kx, ky, knock, source) {
  if (e.dead) return;
  if (playing() === 'crossbow' && source !== 'world' && dist2(e, S.hero) > 180 ** 2) amount *= 1.15 + 0.15 * bonus('long');
  if (source === 'bolt') e.cursed = true;
  if (source === 'storm' && bonus('stun') && !e.boss) { e.slow = 1; e.slowUntil = S.time + 0.3 + 0.3 * bonus('stun'); }
  const crit = source !== 'world' && Math.random() < bonus('crit') + 0.2 * bonus('eye');
  if (crit) amount *= 2.5;
  S.dealt[source] = (S.dealt[source] || 0) + Math.min(amount, e.hp);
  e.hp -= amount;
  if (!e.boss || e.flash < -0.25) e.flash = 0.09;   // bosses are hit so often they would stay white
  if (knock && !e.boss) {
    const len = Math.hypot(kx, ky) || 1, k = e.heavy ? knock * 0.25 : knock;
    e.kx += (kx / len) * k; e.ky += (ky / len) * k;
  }
  if (S.texts.length < 60) S.texts.push({ x: e.x + rand(-8, 8), y: e.y - e.r, v: Math.max(1, Math.round(amount)), t: 0, color: crit ? '#ffd36a' : null, big: crit });
  if (e.hp <= 0) kill(e);
}

function kill(e) {
  e.dead = true;
  S.kills++;
  burst(e.x, e.y, e.boss ? 60 : 6, e.boss ? '#d9b36a' : '#8fa39a');
  if (playing() === 'bolt' && e.cursed) {
    S.blasts.push({ x: e.x, y: e.y, r: 45 * (1 + 0.6 * bonus('wide')), t: 0, delay: 0.1, dmg: (10 + S.time / 20) * (1 + S.act) * (1 + bonus('hex')) * (S.build === 'blast' ? 3 : 1), source: S.build === 'plague' ? 'bolt' : 'world', color: '#7fe0d0' });
  }
  // Hearts: always from heavy enemies, rarely from the rest.
  if (!e.boss && Math.random() < (e.heavy ? 1 : 0.015)) S.orbs.push({ x: e.x, y: e.y });
  if (e.boss) {
    S.bosses++;
    if (e.elite) S.gate = true;
    S.boss = null;
    S.shake = 0.6;
    sound('boss');
    if (e.final) { if (S.act >= ACTS.length - 1) return finish('won'); S.actDone = true; S.pending.push('boss'); S.hero.safeUntil = S.time + 1; return; }
    // Boss reward: a free pick, a heal, and every soul on the ground flies to you.
    S.pending.push('boss');
    heal((maxHp() - S.hero.hp) / 2);
    for (const g of S.gems) g.pulled = true;
  }
  const d = ENEMIES[e.type];
  if (d && d.split) for (let i = 0; i < 3; i++) spawn(d.split, { x: e.x + rand(-14, 14), y: e.y + rand(-14, 14) });
  if (d && d.explode) S.blasts.push({ x: e.x, y: e.y, r: d.explode, t: 0, delay: 0.75, dmg: e.maxHp * 1.2, source: 'world', hurts: e.dmg * 1.5, color: '#ff9a4a' });
  for (const w of S.weapons) if (WEAPONS[w.id].onKill) WEAPONS[w.id].onKill(S, w, weaponStats(S, w), e);
  gainXp((S.level >= S.startLevel + LEVEL_PACE.start[S.act] + LEVEL_PACE.perArea * (e.area ?? 5) ? e.xp * LEVEL_PACE.after : e.xp) * (1 + bonus('skull')));
}

function dropSoul(x, y, value) {
  if (S.gems.length > 260) { pick(S.gems).value += value; return; }
  S.gems.push({ x, y, value, pulled: false, speed: 0 });
}

function burst(x, y, n, color) {
  for (let i = 0; i < n && S.fx.length < 400; i++) {
    const a = rand(0, TAU), v = rand(30, n > 20 ? 320 : 120);
    S.fx.push({ kind: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rand(0.25, 0.6), size: rand(1.5, 4), color });
  }
}

function hurtHero(amount) {
  const h = S.hero;
  if (S.time < h.safeUntil || S.over) return;
  h.safeUntil = S.time + HERO.hurtCooldown;
  if (playing() === 'blades' && S.time >= S.guardAt) {
    S.guardAt = S.time + 12 - 2.5 * bonus('guard');
    S.fx.push({ kind: 'ring', x: h.x, y: h.y, r: 40, t: 0, life: 0.4, color: '#cfd8dc', fill: true });
    if (bonus('retort') || S.build === 'guardian') S.blasts.push({ x: h.x, y: h.y, r: 120, t: 0, delay: 0.05, dmg: (50 + S.time / 6) * (1 + S.act) * (1 + bonus('retort')), source: 'world', color: '#cfd8dc' });
    return;
  }
  h.hp -= Math.min(amount, maxHp() * 0.3) * (1 - Math.min(0.65, bonus('ward')));
  for (const w of S.weapons) if (w.fed) w.fed *= w.keep || 0;
  S.shake = Math.max(S.shake, 0.18);
  sound('hurt');
  if (h.hp > 0) return;
  if (S.revives > 0) {
    S.revives--;
    h.hp = maxHp() / 2;
    h.safeUntil = S.time + 2.5;
    area(h.x, h.y, 300, e => damage(e, 60, e.x - h.x, e.y - h.y, 600, 'world'));
    S.fx.push({ kind: 'ring', x: h.x, y: h.y, r: 300, t: 0, life: 0.7, color: '#ffd36a', fill: true });
    sound('evolve');
  } else { h.hp = 0; finish('lost'); }
}

function finish(result) {
  if (S.over) return;
  S.over = result;
  S.pending = [];
}

// ---------- Spawning ----------
function edgePoint() {
  const r = Math.hypot(view.w, view.h) / 2 + 40;
  let p;
  for (let i = 0; i < 12; i++) {
    const a = Math.random() < 0.65 ? rand(-1, 1) : rand(0, TAU);
    p = { x: S.hero.x + Math.cos(a) * r, y: S.hero.y + Math.sin(a) * r };
    if (inside(p)) return p;
  }
  return fence(p);
}
const fence = p => Object.assign(p, { x: Math.max(PATH.start, Math.min(PATH.end, p.x)), y: Math.max(-PATH.half, Math.min(PATH.half, p.y)) });

// The path: new areas bring a warning and sometimes a chest, and the dark follows behind.
function updatePath(dt) {
  const h = S.hero, here = areaAt(h.x);
  if (here > S.area) {
    S.area = here;
    S.texts.push({ x: h.x, y: h.y - 70, v: `Area ${here + 1} of ${PATH.areas}: the dead grow stronger`, t: 0, color: '#ffd36a' });
    if (CHEST_AREAS.includes(here)) S.chests.push(fence({ x: h.x + rand(350, 600), y: rand(-600, 600), born: S.time }));
  }
}

function spawn(type, at = edgePoint()) {
  if (S.enemies.length >= MAX_ENEMIES) return;
  const d = ENEMIES[type], m = S.time / 60, hp = d.hp * ACT_FOES.hp[S.act] * (S.asc >= 4 ? 1.25 : 1) * enemyHpScale(m) * stage().power * ACT_FOES.hpPerArea[S.act] ** areaAt(at.x);
  S.enemies.push({ type, x: at.x, y: at.y, r: d.r, hp, maxHp: hp, speed: d.speed * (S.asc >= 4 ? 1.1 : 1) * rand(0.88, 1.12) * (1 + 0.07 * areaAt(at.x)),
    dmg: d.dmg * ACT_FOES.dmg[S.act] * (S.asc >= 4 ? 1.15 : 1) * enemyDmgScale(m) * (1 + S.stage * 0.22) * ACT_FOES.dmgPerArea[S.act] ** areaAt(at.x), xp: d.xp * 0.7 * (1 + 0.8 * areaAt(at.x)), area: areaAt(at.x), heavy: d.heavy, kx: 0, ky: 0, flash: 0, slow: 0, slowUntil: 0,
    wobble: rand(0, TAU), actAt: S.time + rand(1.5, 3.5) });
}

function spawnBoss(def) {
  const e = { type: 'boss', boss: true, ...def, ...edgePoint(), hp: def.hp * ACT_FOES.bossHp[S.act], maxHp: def.hp * ACT_FOES.bossHp[S.act], final: !!def.final, xp: 25, heavy: true,
    kx: 0, ky: 0, flash: 0, slow: 0, slowUntil: 0, wobble: 0, state: 'chase', stateUntil: S.time + 3.5, turn: 0 };
  S.enemies.push(e);
  S.boss = e;
  sound('boss');
}

function updateSpawns(dt) {
  const st = stage();
  const first = st.bosses[0];
  if (S.asc >= 1 && !S.hunted && S.area >= 4 && !S.boss) {
    S.hunted = true;
    spawnBoss({ name: 'Grave Hunter', look: first.look, hp: first.hp, speed: first.speed * 1.3, r: 26, dmg: first.dmg, moves: ['charge', 'fan'], summon: first.summon });
  }
  if (S.nextBoss === 0 && S.area >= 2 && !S.boss) {
    S.nextBoss = 1;
    spawnBoss({ name: 'Gate Warden', look: first.look, hp: first.hp * 0.8, speed: first.speed * 1.15, r: 26, dmg: first.dmg, moves: ['charge', 'ring'], elite: true, summon: first.summon });
  }
  if (S.nextBoss === 1 && S.gate && S.area >= PATH.areas - 1 && !S.boss) {
    S.nextBoss = 2;
    const last = st.bosses.at(-1);
    spawnBoss({ ...last, final: true, moves: ['rain', ...last.moves.filter(m => m !== 'rain'), 'rain', ...(S.asc >= 2 ? ['charge', 'charge'] : [])] });
  }

  // Spawns ease off during boss fights so the boss stays readable.
  S.spawnDebt += spawnPerSecond(S.time / 60) * (1 + S.stage * 0.1) * (S.boss ? 0.55 : 1 + S.area * 0.15) * dt;
  const foes = st.foes.filter(f => S.time >= f[1]);
  const total = foes.reduce((sum, f) => sum + f[2], 0);
  while (S.spawnDebt >= 1) {
    S.spawnDebt--;
    let roll = Math.random() * total, type = foes[0][0];
    for (const f of foes) { roll -= f[2]; if (roll <= 0) { type = f[0]; break; } }
    spawn(type);
  }

  if (S.time >= S.nextSwarm) {
    S.nextSwarm += 45;
    const from = edgePoint(), n = 10 + Math.floor(S.time / 20);
    for (let i = 0; i < n; i++) spawn(st.swarm, { x: from.x + rand(-90, 90), y: from.y + rand(-90, 90) });
  }

  if (st.erupts && S.time >= S.nextErupt) {
    S.nextErupt = S.time + rand(1.6, 3);
    S.blasts.push({ x: S.hero.x + rand(-230, 230), y: S.hero.y + rand(-180, 180), r: 66, t: 0, delay: 1.2, dmg: 60 * st.power, source: 'world', hurts: 14, color: '#ff9a4a' });
  }
}

// ---------- Chests ----------
function updateChests() {
  const h = S.hero;
  for (const c of S.chests) {
    if (dist2(c, h) > 32 ** 2) continue;
    c.gone = true;
    burst(c.x, c.y, 26, '#ffd36a');
    sound('chest');
    S.pending.push('chest');
  }
  S.chests = S.chests.filter(c => !c.gone);
}

// ---------- Healing ----------
function updateHealing(dt) {
  const h = S.hero, pulse = Math.floor(S.time * 4) !== Math.floor((S.time - dt) * 4);
  const ring = (at, r, fill) => S.fx.push({ kind: 'ring', x: at.x, y: at.y, r, t: 0, life: 0.3, color: '#ff5c6c', fill });
  for (const o of S.orbs) {
    if (dist2(o, h) < 30 ** 2 && h.hp < maxHp()) { o.gone = true; heal(12); }
  }
  S.orbs = S.orbs.filter(o => !o.gone).slice(-20);
  if (!S.shrine && S.time >= S.shrineAt) {
    const a = rand(0, TAU);
    S.shrine = fence({ x: h.x + Math.cos(a) * 260, y: h.y + Math.sin(a) * 260, held: 0, until: S.time + 40 });
    S.texts.push({ x: h.x, y: h.y - 60, v: 'A blood shrine appears', t: 0, color: '#ff8a94' });
  }
  const s = S.shrine;
  if (!s) return;
  const inside = dist2(s, h) < 70 ** 2;
  s.held = inside ? s.held + dt : 0;
  if (pulse) { ring(s, 70); if (s.held) ring(s, 70 * s.held / 3, true); }
  if (s.held >= 3) heal(maxHp() * 0.35);
  if (s.held >= 3 || S.time > s.until) { S.shrine = null; S.shrineAt = S.time + 100; }
}

// The next act keeps the character's build and starts with full health.
function nextAct() {
  const o = S, act = o.act + 1;
  newRun(o.weapons[0].id, ACTS[act], o.blessings);
  Object.assign(S, { act, asc: o.asc, build: o.build, level: o.level, startLevel: o.level, xp: o.xp, kills: o.kills, bosses: o.bosses,
    relics: o.relics, dealt: o.dealt, rerolls: o.rerolls, revives: o.revives, pending: [],
    weapons: o.weapons.map(w => ({ id: w.id, level: w.level, evolved: w.evolved, build: w.build, t: 0.3 })) });
  S.hero.hp = maxHp();
  S.texts.push({ x: 0, y: -70, v: `Act ${act + 1}: ${stage().name}`, t: 0, color: '#ffd36a' }, { x: 0, y: -40, v: 'Level up to learn a new ability', t: 0, color: '#8cc4f5' });
}

// ---------- One frame ----------
function step(dt) {
  if (!S || S.over || S.choices) return;
  S.time += dt;
  S.shake = Math.max(0, S.shake - dt);
  updateHero(dt);
  updateSpawns(dt);
  updateChests();
  updatePath(dt);
  updateHealing(dt);
  buildGrid();
  for (const w of S.weapons) WEAPONS[w.id].update(S, w, weaponStats(S, w), dt);
  updateShots(dt);
  updateGroundEffects(dt);
  updateEnemies(dt);
  updateEffects(dt);
  S.enemies = S.enemies.filter(e => !e.dead);
  if (S.pending.length && !S.over) { S.choiceFrom = S.pending.shift(); S.choices = rollChoices(); }
  else if (S.actDone && !S.over) nextAct();
}

function updateHero(dt) {
  const h = S.hero, len = Math.hypot(input.x, input.y);
  h.moving = len > 0.1;
  if (h.moving) {
    const k = Math.min(1, len) / len, speed = moveSpeed();
    h.x += input.x * k * speed * dt;
    h.y += input.y * k * speed * dt;
    fence(h);
    if (!S.gate) h.x = Math.min(h.x, PATH.area * 3 - 20);
    h.fx = input.x / len; h.fy = input.y / len;
    S.charge += dt;
    if (Math.abs(input.x) > 0.1) h.flip = Math.sign(input.x);
  }
  // Where the hero has been lately, for the thread and shadow weapons.
  if (S.time >= S.trailAt) {
    S.trailAt = S.time + 0.05;
    S.trail.push({ x: h.x, y: h.y, t: S.time, flip: h.flip });
    if (S.trail.length > 190) S.trail.shift();
  }
}

function updateShots(dt) {
  const h = S.hero;
  for (const p of S.shots) {
    if (p.kind === 'bolt') {
      if (!p.target || p.target.dead) p.target = nearest(p.x, p.y, 260, 1, p.hit)[0];
      if (p.target) {
        const want = Math.atan2(p.target.y - p.y, p.target.x - p.x);
        const diff = Math.atan2(Math.sin(want - p.a), Math.cos(want - p.a));
        p.a += Math.max(-9 * dt, Math.min(9 * dt, diff));
        p.vx = Math.cos(p.a) * p.speed; p.vy = Math.sin(p.a) * p.speed;
      }
    }
    if (p.kind === 'spear') {
      p.out -= dt;
      if (p.out <= 0 && !p.stuck) { p.stuck = true; p.vx = p.vy = 0; }
      if (p.out <= -0.45) {                      // time to come home
        if (!p.home) { p.home = true; p.hit.clear(); sound('throw'); }
        p.a = Math.atan2(h.y - p.y, h.x - p.x);
        p.vx = Math.cos(p.a) * 640; p.vy = Math.sin(p.a) * 640;
        if (dist2(p, h) < 26 * 26) p.life = 0;
      }
    }
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.stuck && !p.home) continue;
    area(p.x, p.y, p.r, e => {
      if (p.life <= 0 || p.hit.has(e)) return;
      p.hit.add(e);
      damage(e, p.dmg, p.vx, p.vy, 70, p.source || p.kind);
      if (e.dead && p.rebirth > 0 && S.shots.length < 140)
        for (let i = 0; i < p.twins; i++) shoot({ ...p, x: e.x, y: e.y, a: rand(0, TAU), hit: new Set(), life: 1.4, target: null, rebirth: p.rebirth - 1 });
      if (p.pierce-- <= 0) p.life = 0;
    });
  }
  S.shots = S.shots.filter(p => p.life > 0);

  for (const l of S.lobs) {
    l.t += dt;
    if (l.t >= l.dur) { S.zones.push({ x: l.x1, y: l.y1, t: 0, tick: 0, seed: rand(0, 99), ...l.zone }); if (l.boom) S.blasts.push({ x: l.x1, y: l.y1, r: l.zone.r * 1.25, t: 0, delay: 0.02, dmg: l.boom, source: l.zone.source || 'flask', color: '#f08a3c' }); burst(l.x1, l.y1, 8, '#f08a3c'); }
  }
  S.lobs = S.lobs.filter(l => l.t < l.dur);

  for (const p of S.enemyShots) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (Math.hypot(p.x - h.x, p.y - h.y) < HERO.radius + 5) { hurtHero(p.dmg); p.life = 0; }
  }
  S.enemyShots = S.enemyShots.filter(p => p.life > 0);
}

function updateGroundEffects(dt) {
  for (const z of S.zones) {
    z.t += dt; z.tick -= dt;
    if (z.cling) { z.x = S.hero.x; z.y = S.hero.y; }
    const bite = z.tick <= 0;
    if (bite) z.tick += 0.3;
    if (!bite && !z.pull) continue;
    area(z.x, z.y, z.r, e => {
      if (z.pull && !e.boss) {
        const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy);
        if (d > 12) { e.x += (dx / d) * z.pull * dt; e.y += (dy / d) * z.pull * dt; }
      }
      if (!bite) return;
      damage(e, z.dps * 0.3, 0, 0, 0, z.source || 'flask');
      if (e.dead) { z.r = Math.min(z.maxR, z.r + z.grow); z.life = Math.min(8, z.life + 0.12); }
    });
  }
  S.zones = S.zones.filter(z => z.t < z.life);

  for (const w of S.wires) {
    w.t += dt; w.tick -= dt;
    if (w.tick > 0) continue;
    w.tick += 0.25;
    const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y), n = Math.max(1, Math.round(len / 26)), hit = new Set();
    for (let i = 0; i <= n; i++) area(w.a.x + (w.b.x - w.a.x) * i / n, w.a.y + (w.b.y - w.a.y) * i / n, 8, e => {
      if (!hit.has(e)) { hit.add(e); damage(e, w.dmg, 0, 0, 0, 'storm'); }
    });
  }
  S.wires = S.wires.filter(w => w.t < w.life);

  // Delayed explosions. Ones with `hurts` show a warning circle and can also hit the hero.
  const due = [];
  for (const b of S.blasts) { b.t += dt; if (b.t >= b.delay) due.push(b); }
  S.blasts = S.blasts.filter(b => b.t < b.delay);
  for (const b of due) {
    if (b.dmg) area(b.x, b.y, b.r, e => {
      if (b.stun && !e.boss) { e.slow = 1; e.slowUntil = S.time + b.stun; }
      damage(e, b.dmg, e.x - b.x, e.y - b.y, 60, b.source);
    });
    if (b.hurts && dist2(b, S.hero) < (b.r + 6) ** 2) hurtHero(b.hurts);
    S.fx.push({ kind: 'ring', x: b.x, y: b.y, r: b.r, t: 0, life: 0.28, color: b.color, fill: true });
    if (b.hurts) { burst(b.x, b.y, 8, b.color); sound('boom'); }
  }
}

function enemyShot(e, a, speed, dmg) {
  S.enemyShots.push({ x: e.x, y: e.y - 6, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, dmg, life: 5 });
}

function updateEnemies(dt) {
  const h = S.hero, tooFar = Math.hypot(view.w, view.h) * 0.85;
  for (const e of S.enemies) {
    if (e.dead) continue;
    e.flash -= dt;
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1, def = ENEMIES[e.type];
    // Enemies left far behind return at the screen edge, so running away never empties the field.
    if (d > tooFar) { Object.assign(e, edgePoint()); continue; }

    const chill = S.time < e.slowUntil ? 1 - e.slow : 1;
    let vx = dx / d, vy = dy / d, speed = e.speed * chill;
    if (e.boss) {
      [vx, vy, speed] = bossMove(e, vx, vy, speed);
    } else if (def.shootEvery) {
      if (d < def.range * 0.7) speed *= 0.15;
      if (d < def.range && S.time > e.actAt && chill > 0) {
        e.actAt = S.time + def.shootEvery;
        enemyShot(e, Math.atan2(dy, dx), 150, e.dmg);
      }
    } else if (def.dash) {
      // Glows for a moment, then dashes in the direction it locked on to.
      const wait = e.actAt - S.time;
      e.glow = wait < 0.55 && wait > 0 && d < 320;
      if (e.glow) { speed = 0; e.dx = vx; e.dy = vy; }
      else if (wait <= 0 && e.dx !== undefined && wait > -0.5) { vx = e.dx; vy = e.dy; speed = 340 * chill; }
      else if (wait <= -0.5 || (wait <= 0 && e.dx === undefined)) { e.actAt = S.time + rand(2, 3.4); e.dx = undefined; }
    } else if (def.phase) {
      e.faded = Math.sin(S.time * 1.9 + e.wobble) > 0.45;
    } else if (e.type === 'bat') {
      const sway = Math.sin(S.time * 5 + e.wobble) * 0.7;
      [vx, vy] = [vx - vy * sway, vy + vx * sway];
    }
    e.x += (vx * speed + e.kx) * dt;
    e.y += (vy * speed + e.ky) * dt;
    e.kx *= Math.exp(-7 * dt); e.ky *= Math.exp(-7 * dt);

    // Push neighbours apart so crowds spread out around the hero.
    if (!e.boss) {
      const list = grid.get(cellKey(Math.floor(e.x / CELL), Math.floor(e.y / CELL)));
      if (list) for (let i = 0; i < list.length && i < 14; i++) {
        const o = list[i];
        if (o === e || o.dead) continue;
        const ox = e.x - o.x, oy = e.y - o.y, gap = (e.r + o.r) * 0.85, od = Math.hypot(ox, oy);
        if (od < gap && od > 0.01) { const push = (gap - od) * 6 * dt; e.x += (ox / od) * push; e.y += (oy / od) * push; }
      }
    }
    if (!e.faded) {
      const ax = e.x - h.x, ay = e.y - h.y, gap = Math.hypot(ax, ay), min = e.r + HERO.radius;
      if (gap <= min + 1) {
        hurtHero(e.dmg);
        const k = min / (gap || 1);
        if (e.boss) { h.x = e.x - ax * k; h.y = e.y - ay * k; fence(h); }
        else { e.x = h.x + (gap ? ax * k : min); e.y = h.y + ay * k; }
      }
    }
  }
}

// Bosses chase, then use the next move in their list, then chase again.
const BOSS_MOVES = {
  ring(e) {
    const n = 12 + S.stage * 2, offset = rand(0, TAU);
    for (let i = 0; i < n; i++) enemyShot(e, offset + (i / n) * TAU, 135, e.dmg * 0.6);
  },
  fan(e, vx, vy) {
    const face = Math.atan2(vy, vx);
    for (let i = -3; i <= 3; i++) enemyShot(e, face + i * 0.17, 190, e.dmg * 0.6);
  },
  spiral(e) { e.state = 'spiral'; e.stateUntil = S.time + 2; e.spin = rand(0, TAU); e.emitAt = 0; },
  charge(e, vx, vy) { e.state = 'aim'; e.stateUntil = S.time + 0.8; e.cx = vx; e.cy = vy; },
  rain(e) {
    for (let i = 0; i < 5 + S.stage; i++) {
      const spread = i ? 190 : 0;                 // the first always lands on the hero
      S.blasts.push({ x: S.hero.x + rand(-spread, spread), y: S.hero.y + rand(-spread, spread), r: 62, t: 0, delay: 1 + i * 0.12, hurts: e.dmg * 0.8, color: '#ff6474' });
    }
  },
  summon(e) { for (let i = 0; i < 7; i++) spawn(e.summon, { x: e.x + Math.cos(i / 7 * TAU) * 70, y: e.y + Math.sin(i / 7 * TAU) * 70 }); },
};

function bossMove(e, vx, vy, speed) {
  if (S.asc >= 5 && e.final && !e.enraged && e.hp < e.maxHp / 2) { e.enraged = true; e.moves = [...e.moves, 'spiral', 'spiral']; }
  if (S.time >= e.stateUntil) {
    if (e.state === 'chase') {
      e.stateUntil = S.time + (e.final ? 2.3 : 3);
      BOSS_MOVES[e.moves[e.turn++ % e.moves.length]](e, vx, vy);
    } else if (e.state === 'aim') { e.state = 'charge'; e.stateUntil = S.time + 0.75; }
    else { e.state = 'chase'; e.stateUntil = S.time + (e.final ? 1.7 : 2.4); }
  }
  if (e.state === 'spiral' && S.time >= e.emitAt) {
    e.emitAt = S.time + 0.13;
    e.spin += 0.32;
    enemyShot(e, e.spin, 145, e.dmg * 0.55);
    enemyShot(e, e.spin + Math.PI, 145, e.dmg * 0.55);
  }
  if (e.state === 'aim' || e.state === 'spiral') return [0, 0, 0];
  if (e.state === 'charge') return [e.cx, e.cy, 430];
  return [vx, vy, speed];
}

function updateSouls(dt) {
  const h = S.hero, magnet = HERO.magnet * (1 + bonus('lode'));
  for (const g of S.gems) {
    const dx = h.x - g.x, dy = h.y - g.y, d = Math.hypot(dx, dy);
    if (d < magnet) g.pulled = true;
    if (!g.pulled) continue;
    g.speed = Math.min(900, g.speed + 1100 * dt);
    if (d < 16 || d < g.speed * dt) { g.taken = true; gainXp(g.value * (1 + bonus('skull'))); }
    else { g.x += (dx / d) * g.speed * dt; g.y += (dy / d) * g.speed * dt; }
  }
  S.gems = S.gems.filter(g => !g.taken);
}

function gainXp(value) {
  S.xp += value;
  sound('soul');
  while (S.xp >= xpNeeded(S.level)) { S.xp -= xpNeeded(S.level); S.level++; S.pending.push(S.level === WEAPON_BUILD_LEVEL ? 'build' : 'level'); }
}

function updateEffects(dt) {
  for (const f of S.fx) {
    f.t += dt;
    if (f.kind === 'dot') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.94; f.vy *= 0.94; }
  }
  S.fx = S.fx.filter(f => f.t < f.life);
  for (const t of S.texts) { t.t += dt; t.y -= 34 * dt; }
  S.texts = S.texts.filter(t => t.t < (t.color ? 0.9 : 0.55));
}

// ---------- Upgrade cards ----------
// Each source has its own kind of card: level-ups give abilities and power ups, chests upgrade the weapon,
// bosses give relics, and reaching WEAPON_BUILD_LEVEL offers the weapon's builds.
function rollChoices() {
  const from = S.choiceFrom, abilities = S.weapons.slice(1);
  const mix = list => { const left = [...list], out = []; while (left.length) out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]); return out; };
  const track = ids => mix(ids.filter(id => (S.relics[id] || 0) < RELICS[id].max).map(id => ({ kind: 'relic', id, level: (S.relics[id] || 0) + 1 })));
  const grow = w => w.evolved ? [] : [isMaxed(w) ? { kind: 'evolve', id: w.id } : { kind: 'weapon', id: w.id, level: w.level + 1 }];
  const relics = () => {
    const room = Object.keys(S.relics).filter(id => !RELICS[id].hero).length < MAX_RELICS;
    return mix(Object.keys(RELICS).filter(id => !RELICS[id].hero && (S.relics[id] || 0) < RELIC_MAX_LEVEL && (S.relics[id] || room))
      .map(id => ({ kind: 'relic', id, level: (S.relics[id] || 0) + 1 })));
  };
  let out = [];
  if (from === 'build') return Object.keys(BUILDS[playing()]).map(id => ({ kind: 'build', id }));
  if (from === 'chest') {
    const tracks = S.build ? BUILDS[playing()][S.build][2] : ['bpow', 'bspd', 'bsize'];
    const ready = S.build && !S.relics.bfinal && tracks.reduce((n, id) => n + (S.relics[id] || 0), 0) >= 5;
    out = [...(ready ? [{ kind: 'relic', id: 'bfinal', level: 1 }] : []), ...grow(S.weapons[0]), ...track(tracks)];
  } else if (from === 'level') {
    const power = track(POWER_UPS), plain = abilities.find(w => !w.build);
    if (plain) out = [...Object.keys(EXTRA_BUILDS[plain.id]).map(id => ({ kind: 'extraBuild', id, weapon: plain.id })), ...power];
    else {
      const ups = mix(abilities.flatMap(grow)).sort((a, b) => (b.kind === 'evolve') - (a.kind === 'evolve'));
      const fresh = S.weapons.length < ACT_WEAPONS[S.act] ? newAbilities(mix).map(id => ({ kind: 'weapon', id, level: 1 })) : [];
      // One power up, one ability, and one more of either. A new ability is always on offer while there is room.
      const main = fresh.length ? fresh.shift() : ups.shift();
      const evolve = ups[0] && ups[0].kind === 'evolve' ? [ups.shift()] : [];
      out = [main, power.shift(), ...evolve, ...mix(abilities.length ? [...ups, ...fresh, ...power] : fresh)].filter(Boolean);
    }
  }
  if (!out.length) out = relics();
  if (!out.length) out = [{ kind: 'heal' }];
  return out.slice(0, 3);
}

// Abilities not carried yet: the character's own first, then those of other characters.
function newAbilities(mix) {
  const free = ids => mix(ids.filter(id => !S.weapons.some(w => w.id === id)));
  const own = free(HERO_WEAPONS[playing()]);
  return [...own, ...free(Object.values(HERO_WEAPONS).flat()).filter(id => !own.includes(id))].slice(0, 3);
}

const canReroll = () => S.rerolls > 0 && !S.choices.some(c => c.kind === 'build' || c.kind === 'extraBuild');
function reroll() {
  if (!S.choices || !canReroll()) return false;
  S.rerolls--;
  S.choices = rollChoices();
  return true;
}
function choose(c) {
  S.choices = null;
  if (c.kind === 'heal') heal(30);
  else if (c.kind === 'build') S.build = c.id;
  else if (c.kind === 'extraBuild') S.weapons.find(w => w.id === c.weapon).build = c.id;
  else if (c.kind === 'relic') {
    S.relics[c.id] = c.level;
    if (c.id === 'heart') heal(RELICS.heart.per);
  } else {
    const owned = S.weapons.find(w => w.id === c.id);
    if (c.kind === 'evolve') { owned.evolved = true; burst(S.hero.x, S.hero.y, 50, WEAPONS[c.id].color); }
    else if (owned) owned.level = c.level;
    else if (S.weapons.length < ACT_WEAPONS[S.act]) S.weapons.push({ id: c.id, level: 1, evolved: false, build: null, t: 0.2 });
  }
  S.hero.safeUntil = Math.max(S.hero.safeUntil, S.time + 0.6);
}
