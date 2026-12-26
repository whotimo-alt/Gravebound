// Every weapon lives here. To add one, copy an entry:
//   levels: one row per level. A row only lists what changes; the rest carries over.
//   evo:    the final form, offered once the weapon is at max level.
//   update: runs every frame. `s` is the current stats with all bonuses applied.
//   onKill: optional, runs whenever any enemy dies.
// The helpers it can use (nearest, damage, area, shoot, ...) are defined in game.js.

// Counts the weapon's cooldown down and returns true on the frames it fires.
function ready(w, s, dt) {
  w.t -= dt;
  if (w.t > 0) return false;
  w.t = s.cd;
  return true;
}

// For long-range builds: an enemy away from the hero if there is one, otherwise any in range.
function farTarget(range) {
  const all = nearest(S.hero.x, S.hero.y, range, 80), far = all.filter(e => dist2(e, S.hero) > 170 ** 2);
  return pick(far.length ? far : all);
}

const WEAPONS = {
  blades: {
    name: 'Hungry Blades', color: '#cfd8dc', text: 'Each kill makes the circling blades wider and stronger, until you get hurt.',
    icon: '<path d="M4 20 18 6l2-3-3 2L3 19zM4 14l6 6"/>',
    levels: [
      { n: 2, dmg: 14, radius: 66, size: 15, spin: 2.8, feast: 0.02, note: 'Two hungry blades' },
      { n: 3, note: '+1 blade' },
      { dmg: 19, spin: 3.1, note: 'Harder, faster cuts' },
      { n: 4, feast: 0.03, note: '+1 blade, grows faster' },
      { dmg: 27, n: 5, note: '+1 blade, heavier cuts' },
    ],
    evo: { name: "Reaper's Feast", text: 'A second ring joins, and pain only halves the hunger.', n: 6, dmg: 40, radius: 74, size: 18, spin: 3.4, rings: 2, keep: 0.5 },
    update(S, w, s, dt) {
      w.keep = s.keep || 0;
      const fed = w.fed || 0;
      w.angle = (w.angle || 0) + s.spin * dt;
      w.parts = [];
      for (let ring = 0; ring < (s.rings || 1); ring++) {
        const dir = ring ? -1 : 1, dist = (s.radius + ring * 52) * s.reach * (1 + fed * 0.4), size = s.size * s.reach * (1 + fed * 0.35);
        for (let i = 0; i < s.n; i++) {
          const a = dir * w.angle + (i / s.n) * TAU;
          const x = S.hero.x + Math.cos(a) * dist, y = S.hero.y + Math.sin(a) * dist;
          w.parts.push({ x, y, a: a + dir * Math.PI / 2, size, fed });
          area(x, y, size, e => {
            if ((e.bladeUntil || 0) > S.time) return;
            e.bladeUntil = S.time + 0.35;
            damage(e, s.dmg * (1 + fed * 0.7), e.x - S.hero.x, e.y - S.hero.y, 90, 'blades');
          });
        }
      }
    },
    onKill(S, w, s) { w.fed = Math.min(1, (w.fed || 0) + s.feast); },
  },

  crossbow: {
    name: 'Widow Crossbow', color: '#d9c27a', text: 'Heavy bolts that punch straight through a line of enemies.',
    icon: '<path d="M4 8c5-6 11-6 16 0M12 3v18M9 18l3 3 3-3"/>',
    levels: [
      { n: 1, dmg: 15, cd: 1.05, pierce: 2, note: 'One piercing bolt' },
      { dmg: 22, note: 'Heavier bolts' }, { n: 2, note: '+1 bolt' },
      { cd: 1, pierce: 4, note: 'Faster, pierces further' }, { n: 3, dmg: 32, note: '+1 bolt' },
    ],
    evo: { name: 'Black Volley', text: 'Five bolts that pierce everything.', n: 5, dmg: 34, pierce: 99, cd: 0.85 },
    update(S, w, s, dt) {
      if (!ready(w, s, dt)) return;
      const t = nearest(S.hero.x, S.hero.y, 520, 1)[0];
      if (!t) { w.t = 0.1; return; }
      const face = Math.atan2(t.y - S.hero.y, t.x - S.hero.x);
      if (S.build === 'trapper') S.zones.push({ x: S.hero.x, y: S.hero.y, r: 40 * s.reach, maxR: 40 * s.reach, grow: 0, dps: s.dmg * 1.5, life: 5, pull: 0, source: 'crossbow', t: 0, tick: 0, seed: 1 });
      for (let i = 0; i < s.n; i++) shoot({ kind: 'bloom', source: 'crossbow', a: face + (i - (s.n - 1) / 2) * 0.12, speed: 620, r: 8 * s.reach, dmg: s.dmg, life: 1, pierce: s.pierce });
      sound('throw');
    },
  },

  bolt: {
    name: 'Restless Souls', color: '#7fe0d0', text: 'When a spirit kills, a new spirit rises from the corpse and hunts again.',
    icon: '<path d="M12 3a6 6 0 0 0-6 6v11l3-2 3 2 3-2 3 2V9a6 6 0 0 0-6-6z"/><path d="M10 9v1M14 9v1"/>',
    levels: [
      { n: 1, dmg: 13, cd: 0.9, rebirth: 1, note: 'One spirit, rises once' },
      { n: 2, note: '+1 spirit' },
      { dmg: 19, rebirth: 2, note: 'Stronger, rises twice' },
      { n: 3, cd: 0.8, note: '+1 spirit, faster casting' },
      { dmg: 26, rebirth: 3, note: 'Stronger, rises three times' },
    ],
    evo: { name: 'The Unburied', text: 'More spirits, and two rise from every corpse.', n: 4, dmg: 30, cd: 0.65, rebirth: 3, twins: 2 },
    update(S, w, s, dt) {
      if (!ready(w, s, dt)) return;
      const targets = nearest(S.hero.x, S.hero.y, 460, s.n);
      if (!targets.length) { w.t = 0.1; return; }
      for (let i = 0; i < s.n; i++) {
        const target = targets[i % targets.length];
        const a = Math.atan2(target.y - S.hero.y, target.x - S.hero.x) + (i - (s.n - 1) / 2) * 0.35;
        shoot({ kind: 'bolt', a, speed: 390, r: 8 * s.reach, dmg: s.dmg, life: 1.8, pierce: 0, target, rebirth: s.rebirth, twins: s.twins || 1 });
      }
      sound('cast');
    },
  },

  spear: {
    name: 'Homesick Spears', color: '#e8dcc0', text: 'Spears stick in the ground, then fly back to wherever you are.',
    icon: '<path d="M4 20 16 8M14 4l6-1-1 6-4 1-2-2z"/>',
    levels: [
      { n: 1, dmg: 20, cd: 1.1, note: 'One returning spear' },
      { dmg: 31, note: 'Sharper bone' },
      { n: 2, note: '+1 spear' },
      { cd: 0.95, dmg: 40, note: 'Faster throws' },
      { n: 3, dmg: 50, note: '+1 spear' },
    ],
    evo: { name: 'Ivory Exodus', text: 'Spears leave in every direction, and all come home.', n: 9, dmg: 54, cd: 1.1, circle: true },
    update(S, w, s, dt) {
      if (!ready(w, s, dt)) return;
      const target = nearest(S.hero.x, S.hero.y, 480, 1)[0];
      if (!target) { w.t = 0.1; return; }
      const face = Math.atan2(target.y - S.hero.y, target.x - S.hero.x);
      for (let i = 0; i < s.n; i++) {
        const a = s.circle ? face + (i / s.n) * TAU : face + (i - (s.n - 1) / 2) * 0.22;
        shoot({ kind: 'spear', a, speed: s.speed || 560, r: 12 * s.reach * (s.big || 1), dmg: s.dmg, life: 6, pierce: 999, out: s.out || 0.5 });
      }
      sound('throw');
    },
  },

  flask: {
    name: 'Wildfire Flask', color: '#f08a3c', text: 'Flames feed on the dead. Every kill makes the fire spread and last longer.',
    icon: '<path d="M10 3h4M11 3v6l-5 9a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',
    levels: [
      { n: 1, dmg: 28, cd: 1.6, radius: 54, life: 2.6, grow: 4, note: 'One hungry fire' },
      { radius: 64, note: 'Wider flames' },
      { n: 2, note: '+1 flask' },
      { dmg: 38, grow: 6, note: 'Hotter flames that spread faster' },
      { n: 3, cd: 1.4, note: '+1 flask, faster throws' },
    ],
    evo: { name: 'Hellmouth', text: 'Fires become pits that drag enemies in.', n: 3, dmg: 56, cd: 1.35, radius: 80, life: 3.4, grow: 7, pull: 75 },
    update(S, w, s, dt) {
      if (!ready(w, s, dt)) return;
      const targets = nearest(S.hero.x, S.hero.y, s.range || 340, 8);
      if (!targets.length) { w.t = 0.1; return; }
      for (let i = 0; i < s.n; i++) {
        const r = s.radius * s.reach, side = i / s.n * TAU, out = s.n > 1 ? r * 0.7 : 0;
        const target = s.own ? { x: S.hero.x + Math.cos(side) * out, y: S.hero.y + Math.sin(side) * out } : s.range ? farTarget(s.range) : pick(targets);
        S.lobs.push({ boom: s.boom ? s.dmg * s.boom : 0, x0: S.hero.x, y0: S.hero.y, x1: target.x, y1: target.y, t: 0, dur: 0.45 + i * 0.08,
          zone: { r, maxR: r * 1.8, grow: s.grow, dps: s.dmg, life: s.life, pull: s.pull || 0 } });
      }
      sound('throw');
    },
  },

  storm: {
    name: 'Live Wire', color: '#a9b8ff', text: 'Lightning hangs between the enemies it strikes and burns all who cross it.',
    icon: '<path d="M13 2 5 13h6l-1 9 9-12h-6z"/>',
    levels: [
      { n: 1, dmg: 15, cd: 1.3, jumps: 2, wire: 0.9, note: 'Strings 3 enemies together' },
      { jumps: 4, note: 'Reaches 2 more enemies' },
      { dmg: 23, wire: 1.3, note: 'Stronger wires that last longer' },
      { n: 2, note: '+1 strike' },
      { jumps: 5, dmg: 28, note: 'Reaches 1 more enemy' },
    ],
    evo: { name: 'Web of Heaven', text: 'Three strikes, and the wires hang twice as long.', n: 3, dmg: 28, cd: 1.15, jumps: 6, wire: 2.4 },
    update(S, w, s, dt) {
      if (!ready(w, s, dt)) return;
      const targets = nearest(S.hero.x, S.hero.y, 360, 14);
      if (!targets.length) { w.t = 0.1; return; }
      if (playing() === 'storm' && S.charge >= 4) { S.charge = 0; s.dmg *= 2.5 + bonus('over'); }
      if (S.build === 'static') S.blasts.push({ x: S.hero.x, y: S.hero.y, r: 120 * s.reach, t: 0, delay: 0.05, dmg: s.dmg, source: 'storm', color: '#a9b8ff' });
      for (let i = 0; i < s.n; i++) {
        let at = pick(targets), prev = null;
        const struck = new Set(), points = [{ x: S.hero.x, y: S.hero.y - 14 }];
        for (let j = 0; at && j <= s.jumps; j++) {
          struck.add(at);
          const spot = { x: at.x, y: at.y };
          points.push(spot);
          damage(at, s.dmg, 0, 0, 0, 'storm');
          if (prev) S.wires.push({ a: prev, b: spot, t: 0, tick: 0.2, life: s.wire, dmg: s.dmg * 0.35 });
          prev = spot;
          at = nearest(spot.x, spot.y, 150 * s.reach, 1, struck)[0];
        }
        S.fx.push({ kind: 'arc', points, t: 0, life: 0.2 });
      }
      sound('zap');
    },
  },

  frost: {
    name: 'Shatterfrost', color: '#9fd8f0', text: 'Chilled enemies shatter when they die, and the shards can shatter others.',
    icon: '<path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 4l3 3 3-3M9 20l3-3 3 3"/>',
    levels: [
      { dmg: 13, cd: 1.6, radius: 105, slow: 0.45, shard: 48, note: 'Slows by 45%' },
      { radius: 125, note: 'Wider chill' },
      { dmg: 22, shard: 58, note: 'Colder, bigger shards' },
      { cd: 1.3, slow: 0.6, note: 'Faster, slows by 60%' },
      { radius: 150, dmg: 33, note: 'Wider, colder chill' },
    ],
    evo: { name: 'Glass Cathedral', text: 'Enemies freeze solid and shatter twice as wide.', dmg: 54, cd: 1.25, radius: 175, slow: 1, shard: 100 },
    update(S, w, s, dt) {
      if (!ready(w, s, dt)) return;
      const r = s.radius * s.reach, at = s.range ? farTarget(s.range) : S.hero;
      if (!at) { w.t = 0.1; return; }
      const { x, y } = at;
      area(x, y, r, e => {
        // Bosses resist the cold, so a freeze can never lock them in place.
        e.slow = e.boss ? 0.25 : s.slow;
        e.slowUntil = S.time + (s.slow === 1 ? 0.9 : 1.6);
        e.shard = { r: s.shard * s.reach, dmg: s.dmg * 0.8 };
        damage(e, s.dmg, e.x - x, e.y - y, 80, 'frost');
      });
      S.fx.push({ kind: 'ring', x, y, r, t: 0, life: 0.4, color: '#9fd8f0', fill: true });
      sound('frost');
    },
    onKill(S, w, s, e) {
      if (e.shard && S.time < e.slowUntil) S.blasts.push({ x: e.x, y: e.y, r: e.shard.r, t: 0, delay: 0.09, dmg: e.shard.dmg, source: 'frost', color: '#c9ecfa' });
    },
  },

  thread: {
    name: 'Crimson Thread', color: '#ff5c6c', text: 'You trail a cutting thread. Walk a full loop to reap everything inside it.',
    icon: '<path d="M5 19c-4-8 3-15 9-13s6 11 0 11-7-7-2-9"/><path d="m18 18 3 3"/>',
    levels: [
      { dmg: 16, loop: 90, len: 2.6, cd: 0.25, note: 'Thread lasts 2.6 seconds' },
      { len: 3.2, note: 'Longer thread, bigger loops' },
      { dmg: 24, loop: 170, note: 'Loops cut far deeper' },
      { len: 3.9, dmg: 32, note: 'Longer, sharper thread' },
      { loop: 280, dmg: 42, note: 'Loops cut far deeper' },
    ],
    evo: { name: 'The Red Knot', text: 'Closing a loop strikes twice as hard.', dmg: 64, loop: 560, len: 4.8 },
    update(S, w, s, dt) {
      const from = Math.max(S.time - s.len, w.cutFrom || 0);
      const pts = w.thread = S.trail.filter(p => p.t > from);
      if (ready(w, s, dt)) {
        const cut = new Set();
        for (let i = 0; i < pts.length - 2; i += 2) area(pts[i].x, pts[i].y, 10 * s.reach, e => {
          if (cut.has(e)) return;
          cut.add(e);
          damage(e, s.dmg, 0, 0, 0, 'thread');
        });
      }
      // Coming back close to an older point of the thread closes the loop.
      const h = S.hero;
      for (let i = 0; i < pts.length - 14; i++) {
        if (dist2(pts[i], h) > 20 * 20) continue;
        const loop = pts.slice(i);
        if (loopArea(loop) < (s.minLoop || 2500)) continue;
        const c = { x: 0, y: 0 };
        for (const p of loop) { c.x += p.x / loop.length; c.y += p.y / loop.length; }
        const r = Math.sqrt(Math.max(...loop.map(p => dist2(p, c))));
        area(c.x, c.y, r, e => { if (insideLoop(e, loop)) damage(e, s.loop, 0, 0, 0, 'thread'); });
        S.fx.push({ kind: 'loop', points: loop, t: 0, life: 0.45 });
        if (s.heal) heal(s.heal);
        w.cutFrom = S.time;
        sound('snip');
        break;
      }
    },
  },

  shadow: {
    name: 'Late Shadow', color: '#b79bff', text: 'Your shadow walks a second behind you and slashes whatever is chasing you.',
    icon: '<circle cx="9" cy="6" r="3"/><path d="M4 21c0-7 2-10 5-10s5 3 5 10M15 4a3 3 0 0 1 0 5M17 12c2 1 3 4 3 9"/>',
    levels: [
      { lags: [0.9], dmg: 26, cd: 0.6, radius: 56, note: 'One shadow' },
      { radius: 68, note: 'Wider slashes' },
      { dmg: 42, note: 'Deeper slashes' },
      { lags: [0.7, 1.4], note: '+1 shadow' },
      { cd: 0.45, dmg: 54, note: 'Faster slashes' },
    ],
    evo: { name: 'Funeral Procession', text: 'Four shadows follow you, one behind another.', lags: [0.6, 1.2, 1.8, 2.4], dmg: 72, cd: 0.42, radius: 78 },
    update(S, w, s, dt) {
      const heel = lag => S.trail.find(p => p.t >= S.time - lag * (s.lagBy || 1)) || S.hero;
      if (!s.range) w.shades = s.lags.map(heel);
      const strike = ready(w, s, dt);
      // The Prowler jumps to a new victim for each slash.
      if (s.range && (strike || !w.shades)) w.shades = s.lags.map(lag => { const e = farTarget(s.range); return e ? { x: e.x + 18, y: e.y, flip: -1 } : heel(lag); });
      if (!strike) return;
      const r = s.radius * s.reach;
      for (const p of w.shades) {
        area(p.x, p.y, r, e => damage(e, s.dmg, e.x - p.x, e.y - p.y, 50, 'shadow'));
        S.fx.push({ kind: 'slash', x: p.x, y: p.y, r, a: rand(0, TAU), t: 0, life: 0.22 });
      }
    },
  },

  bell: {
    name: 'Funeral Bell', color: '#e0b65c', text: 'Every kill winds the bell. When it tolls, the shockwave throws enemies back.',
    icon: '<path d="M12 3a6 6 0 0 1 6 6c0 5 2 6 2 8H4c0-2 2-3 2-8a6 6 0 0 1 6-6zM10 20a2 2 0 0 0 4 0"/>',
    levels: [
      { dmg: 24, need: 9, radius: 165, note: 'Tolls every 9 kills' },
      { dmg: 34, note: 'Louder toll' },
      { need: 7, radius: 195, note: 'Tolls every 7 kills, wider' },
      { dmg: 44, note: 'Louder toll' },
      { need: 6, radius: 225, note: 'Tolls every 6 kills, wider' },
    ],
    evo: { name: 'The Last Hour', text: 'Every toll echoes two more times.', dmg: 46, need: 7, radius: 250, echoes: 2 },
    update(S, w, s, dt) {
      // It also winds itself slowly, so it still helps when nothing is dying.
      w.wound = (w.wound || 0) + dt * s.need / 3.5;
      w.echo = (w.echo || []).filter(t => { if (S.time < t) return true; this.toll(S, s, 0.6); return false; });
      if (w.wound < s.need || w.echo.length || S.time < (w.quiet || 0)) return;
      w.wound = 0;
      w.quiet = S.time + 0.5;
      this.toll(S, s, 1);
      for (let i = 1; i <= (s.echoes || 0); i++) w.echo.push(S.time + i * 0.35);
    },
    toll(S, s, force) {
      const r = s.radius * s.reach, { x, y } = S.hero;
      area(x, y, r, e => damage(e, s.dmg * force, e.x - x, e.y - y, 210 * force, 'bell'));
      S.fx.push({ kind: 'ring', x, y, r, t: 0, life: 0.5, color: '#e0b65c', fill: true });
      sound('toll');
    },
    onKill(S, w) { w.wound = (w.wound || 0) + 1; },
  },

  bloom: {
    name: 'Corpse Bloom', color: '#c3d86a', text: 'Thorn flowers take root in the slain and shoot at the living.',
    icon: '<circle cx="12" cy="8" r="2.500"/><path d="M12 5.500c-2-5 2-5 0 0M14.500 8c5-2 5 2 0 0M9.500 8c-5-2-5 2 0 0M12 10.500V21M12 17c-4 0-5-2-5-4 4 0 5 2 5 4z"/>',
    levels: [
      { max: 3, dmg: 12, cd: 2.4, rate: 0.7, life: 5, note: 'Up to 3 flowers' },
      { max: 4, note: '+1 flower' },
      { dmg: 19, note: 'Sharper thorns' },
      { rate: 0.5, life: 6, note: 'Flowers shoot faster, live longer' },
      { max: 5, dmg: 23, note: '+1 flower, sharper thorns' },
    ],
    evo: { name: 'Garden of Rest', text: 'Flowers shoot three thorns, then burst as they wilt.', max: 7, dmg: 22, rate: 0.55, life: 6, spray: 3, burst: 85 },
    update(S, w, s, dt) {
      w.flowers = w.flowers || [];
      if (ready(w, s, dt)) this.plant(w, s, S.hero.x, S.hero.y);
      w.angle = (w.angle || 0) + 1.6 * dt;
      w.flowers.forEach((f, i) => {
        if (!s.walk) return;
        const a = w.angle + i / w.flowers.length * TAU;
        f.x = S.hero.x + Math.cos(a) * s.walk; f.y = S.hero.y + Math.sin(a) * s.walk + 14;
      });
      for (const f of w.flowers) {
        f.life -= dt; f.t -= dt;
        if (f.life <= 0 && s.burst) S.blasts.push({ x: f.x, y: f.y, r: s.burst * s.reach, t: 0, delay: 0.05, dmg: s.dmg * 2, source: 'bloom', color: '#c3d86a' });
        if (f.t > 0) continue;
        const target = nearest(f.x, f.y, (s.sight || 260) * s.reach, 1)[0];
        f.t = target ? s.rate : 0.15;
        if (!target) continue;
        const face = Math.atan2(target.y - f.y, target.x - f.x), n = s.spray || 1;
        for (let i = 0; i < n; i++) shoot({ kind: 'bloom', x: f.x, y: f.y - 14, a: face + (i - (n - 1) / 2) * 0.25, speed: 430, r: 7, dmg: s.dmg, life: s.flight || 0.8, pierce: s.pierce || 1 });
      }
      w.flowers = w.flowers.filter(f => f.life > 0);
    },
    plant(w, s, x, y) { if (w.flowers.length < s.max) w.flowers.push({ x, y, life: s.life, t: 0.3 }); },
    onKill(S, w, s, e) { if (w.flowers && Math.random() < 0.3) this.plant(w, s, e.x, e.y); },
  },
};

function loopArea(p) {
  let sum = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) sum += p[j].x * p[i].y - p[i].x * p[j].y;
  return Math.abs(sum / 2);
}
function insideLoop(e, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i].y > e.y) !== (p[j].y > e.y) && e.x < (p[j].x - p[i].x) * (e.y - p[i].y) / (p[j].y - p[i].y) + p[i].x) inside = !inside;
  return inside;
}

const isMaxed = w => w.level >= WEAPONS[w.id].levels.length;

// Merges level rows up to the weapon's level, then applies bonuses.
function weaponStats(S, w) {
  const def = WEAPONS[w.id], s = {};
  for (let i = 0; i < w.level; i++) Object.assign(s, def.levels[i]);
  if (w.evolved) Object.assign(s, def.evo);
  const rage = 1 + bonus('martyr') * (1 - S.hero.hp / maxHp()), haste = 1 + bonus('haste');
  const power = (1 + bonus('might')) * rage * (1 + S.level * 0.1);
  s.dmg *= power;
  if (s.loop) s.loop *= power;
  if (s.cd) s.cd /= haste;
  if (s.spin) s.spin *= haste;
  if (s.rate) s.rate /= haste;
  if (s.need) s.need /= haste;
  // Chest upgrades and the character's build belong to the starting weapon. The rest helps every weapon.
  const own = w === S.weapons[0], craft = id => own ? bonus(id) : 0;
  s.reach = 1 + bonus('reach') + 0.1 * bonus('lsize') + 0.25 * craft('bsize') + 0.3 * craft('bfinal');
  s.dmg *= (1 + 0.12 * bonus('lpow') + 0.3 * craft('bpow')) * (1 + 0.6 * craft('bfinal'));
  if (s.loop) s.loop *= 1 + 0.12 * bonus('lpow');
  const fast = 1 + 0.08 * bonus('lspd') + 0.2 * craft('bspd');
  if (s.cd) s.cd /= fast;
  if (s.spin) s.spin *= fast;
  if (!own) {
    const build = w.build && EXTRA_BUILDS[w.id][w.build];
    if (build) {
      for (const k in build[3]) s[k] *= build[3][k];
      Object.assign(s, build[4]);
      if (s.more) s.n += s.more;
    }
    return s;
  }
  if (s.n) s.n += bonus('bnum') + 2 * bonus('bfinal');
  const b = S.build;
  if (b === 'swarm') { s.n += 2; s.dmg *= 0.7; }
  if (b === 'volley') { s.n += 2; s.dmg *= 0.75; }
  if (b === 'sniper') { s.dmg *= 3; s.cd *= 1.8; s.pierce += 20; s.reach *= 1.6; }
  if (b === 'whirl') { s.n += 2; s.spin *= 1.4; }
  if (b === 'great') { s.n = 1 + bonus('bnum') + bonus('bfinal'); s.size *= 2.4; s.dmg *= 3; }
  if (b === 'chain') s.jumps += 3;
  if (b === 'thunder') { s.jumps = 0; s.dmg *= 3.2; }
  if (w.id === 'bolt') s.n += bonus('tithe');
  if (w.id === 'crossbow') s.n += 2 * bonus('split');
  if (w.id === 'storm') s.jumps += 3 * bonus('arc');
  return s;
}

// Extra weapons built from a few patterns. Each row: id, name, color, pattern, numbers, text.
for (const [id, name, color, kind, b, text] of [
  ['venom', 'Grave Venom', '#9ccf5a', 'zone', { n: 1, dmg: 16, cd: 2.2, r: 60 }, 'Throws pools of poison.'],
  ['hexnova', 'Black Sabbath', '#b58cff', 'nova', { n: 1, dmg: 24, cd: 2.4, r: 105 }, 'A ring of curses bursts around you.'],
  ['traps', 'Bear Traps', '#b08d6a', 'trap', { n: 1, dmg: 30, cd: 1.6, r: 34 }, 'Leaves biting traps where you walk.'],
  ['rain', 'Arrow Rain', '#e3b85a', 'strike', { n: 3, dmg: 22, cd: 1.8, r: 42 }, 'Arrows fall on enemies nearby.'],
  ['cleave', 'Oath Cleaver', '#f0f0f0', 'nova', { n: 1, dmg: 17, cd: 0.9, r: 78 }, 'A fast, short sweep.'],
  ['quake', 'Shield Quake', '#c9a27a', 'nova', { n: 1, dmg: 34, cd: 3.2, r: 135 }, 'A slow slam that throws enemies back.'],
  ['orb', 'Ball Lightning', '#8fd8ff', 'orbit', { n: 1, dmg: 16, cd: 1, r: 22 }, 'A slow, wide-circling ball of lightning.'],
  ['sky', 'Storm Breath', '#fff08a', 'fan', { n: 5, dmg: 14, cd: 1.7, r: 12 }, 'A short gust that sprays the enemies in front.'],
  ['field', 'Static Field', '#a9b8ff', 'nova', { n: 1, dmg: 8, cd: 0.5, r: 72 }, 'Crackling air burns what comes close.'],
]) {
  const up = (k, extra, note) => ({ dmg: Math.round(b.dmg * k), ...extra, note });
  WEAPONS[id] = {
    name, color, text, icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    levels: [{ ...b, note: text }, up(1.3, {}, 'More damage'), up(1.3, { r: b.r * 1.2 }, 'Bigger'),
      up(1.7, { cd: b.cd * 0.85 }, 'Stronger and faster'), up(2.1, { n: b.n + 1 }, '+1 and more damage')],
    evo: { name: name + ' Ascended', text: 'Far stronger, bigger and faster.', dmg: b.dmg * 3, n: b.n + 2, r: b.r * 1.35, cd: b.cd * 0.75 },
    update(S, w, s, dt) {
      if (kind === 'orbit') {
        w.angle = (w.angle || 0) + (s.turn || 2) * dt;
        const orbit = (s.orbit || 130) * s.reach;
        for (let i = 0; i < s.n; i++) {
          const a = w.angle + i * TAU / s.n, x = S.hero.x + Math.cos(a) * orbit, y = S.hero.y + Math.sin(a) * orbit;
          area(x, y, s.r * s.reach, e => { if ((e.orbUntil || 0) <= S.time) { e.orbUntil = S.time + 0.4; damage(e, s.dmg, 0, 0, 0, id); } });
          S.fx.push({ kind: 'ring', x, y, r: s.r * s.reach, t: 0, life: 0.05, color, fill: true });
        }
        return;
      }
      if (!ready(w, s, dt)) return;
      const h = S.hero, r = s.r * s.reach, near = nearest(h.x, h.y, s.range || 380, 12);
      const target = () => s.range ? farTarget(s.range) : pick(near);
      const around = i => { const a = w.turn + i / s.n * TAU; return { x: h.x + Math.cos(a) * s.ring, y: h.y + Math.sin(a) * s.ring }; };
      const lob = (t, i, zone) => S.lobs.push({ x0: h.x, y0: h.y, x1: t.x, y1: t.y, t: 0, dur: 0.4 + i * 0.1, zone: { r, maxR: r, grow: 0, dps: s.dmg, pull: 0, source: id, color, ...zone } });
      w.turn = (w.turn || 0) + 0.7;
      if (kind === 'trap' && !s.range) {
        for (let i = 0; i < s.n; i++) {
          const at = s.ring ? around(i) : { x: h.x + rand(-30, 30) * i, y: h.y + rand(-30, 30) * i };
          S.zones.push({ ...at, r, maxR: r, grow: 0, dps: s.dmg, life: s.lasts || 5, pull: 0, source: id, color, t: 0, tick: 0, seed: i });
        }
        return;
      }
      if (!near.length) { w.t = 0.1; return; }
      if (kind === 'trap') for (let i = 0; i < s.n; i++) lob(target(), i, { life: 5 });
      else if (s.wave) {
        const face = Math.atan2(near[0].y - h.y, near[0].x - h.x);
        for (let i = 0; i < s.n; i++) shoot({ kind: 'wave', source: id, color, a: face + (i - (s.n - 1) / 2) * 0.4, speed: 470, r: r * 0.45, dmg: s.dmg, life: 1, pierce: 99 });
      } else if (s.line) {
        const face = Math.atan2(near[0].y - h.y, near[0].x - h.x);
        for (let i = 0; i < s.n; i++) for (let j = 1; j <= s.line; j++) {
          const a = face + i * TAU / s.n, d = j * r * 1.15;
          S.blasts.push({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, r, t: 0, delay: j * 0.08, dmg: s.dmg, source: id, color });
        }
      } else if (kind === 'nova') {
        const at = s.range ? target() : h;
        for (let i = 0; i < s.n; i++) S.blasts.push({ x: at.x, y: at.y, r: r * (1 + i * 0.3), t: 0, delay: 0.05 + i * 0.18, dmg: s.dmg, stun: s.stun, source: id, color });
      } else if (kind === 'fan') {
        const face = Math.atan2(near[0].y - h.y, near[0].x - h.x);
        for (let i = 0; i < s.n; i++) shoot({ kind: 'bloom', source: id, color, a: face + (i - (s.n - 1) / 2) * (s.spread || 0.18), speed: s.speed || 520, r: r, dmg: s.dmg, life: s.flight || 0.7, pierce: s.pierce || 1 });
      } else if (s.cling) {
        // One cloud that lasts until the next, bigger for every extra pool.
        const size = r * (1 + 0.2 * (s.n - 1));
        S.zones.push({ x: h.x, y: h.y, cling: true, r: size, maxR: size, grow: 0, dps: s.dmg, life: s.cd + 0.1, pull: 0, source: id, color, t: 0, tick: 0, seed: 1 });
      } else for (let i = 0; i < s.n; i++) {
        const t = s.ring ? around(i) : target();
        if (kind === 'zone') lob(t, i, { life: 3 });
        else S.blasts.push({ x: t.x, y: t.y, r, t: 0, delay: 0.15 + i * 0.07, dmg: s.dmg, source: id, color });
      }
    },
  };
}
