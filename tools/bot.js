// A bot for balance testing. It is not part of the game. To use it, open the game, paste this file
// into the browser console, then run:   bot.all(2).then(console.log)
// It never touches saved progress. Reload the page afterwards to play normally.
window.requestAnimationFrame = () => 0;
S = null;

window.bot = {
  // Dodges, collects, and walks along the path once the area feels under control.
  move() {
    const h = S.hero, near = S.enemies.filter(e => dist2(e, h) < 190 * 190 && !e.faded), chest = S.chests[0];
    const shots = S.enemyShots.filter(p => dist2(p, h) < 150 * 150), blasts = S.blasts.filter(b => b.hurts);
    // Stay in each area for a while, so there is time to level up.
    const goal = Math.min(PATH.end - 300, S.time * 24), hurt = S.hero.hp < maxHp() * 0.6;
    const care = S.shrine && hurt ? S.shrine : hurt && S.orbs[0] ? S.orbs[0] : chest;
    let best = -1e9;
    for (let i = 0; i <= 16; i++) {
      const a = i / 16 * TAU, len = i === 16 ? 0 : 55, x = h.x + Math.cos(a) * len, y = h.y + Math.sin(a) * len;
      let v = 0;
      for (const e of near) v -= (e.boss ? 6 : 1) * 60 / (Math.max(4, Math.hypot(e.x - x, e.y - y) - e.r - 13) + 6);
      for (const p of shots) v -= 90 / (Math.hypot(p.x + p.vx * 0.25 - x, p.y + p.vy * 0.25 - y) + 8);
      for (const b of blasts) if (Math.hypot(b.x - x, b.y - y) < b.r + 14) v -= 12;
      if (care) v -= Math.hypot(care.x - x, care.y - y) * 0.04;
      v -= Math.abs(goal - x) * 0.012 + Math.abs(y) * 0.004;
      if (!inside({ x, y })) v -= 20;
      if (v > best) { best = v; input.x = len ? Math.cos(a) : 0; input.y = len ? Math.sin(a) : 0; }
    }
  },
  pick(cards) {
    if (Math.random() < 0.3) return pick(cards);
    return cards.find(c => c.kind === 'evolve') || cards.find(c => c.id === 'bfinal') || cards.find(c => c.kind === 'weapon') || pick(cards);
  },
  // Plays one whole run. `want` can force builds, such as { venom: 'cloud' }.
  async run(hero, { blessings = {}, want = {} } = {}) {
    newRun(hero, ACTS[0], blessings);
    let frames = 0, rest = performance.now(), act = 0, total = 0, before = 0;
    const acts = [], levels = [], log = () => acts.push(`act${act + 1} ${Math.round(before)}s L${S.level}`);
    while (!S.over && S.time < 700) {
      if (S.choices) {
        const c = S.choices.find(c => c.kind === 'extraBuild' && want[c.weapon] === c.id) || S.choices.find(c => c.kind === 'weapon' && c.level === 1 && want[c.id]) || this.pick(S.choices);
        choose(c);
        continue;
      }
      if (frames++ % 6 === 0) this.move();
      const lv = S.level;
      step(1 / 60);
      if (S.level > lv) levels.push(Math.round(total + S.time));
      if (S.act !== act) { log(); total += before; act = S.act; }
      before = S.time;
      if (performance.now() - rest > 200) { await new Promise(r => setTimeout(r)); rest = performance.now(); }
    }
    log();
    return { hero, over: S.over || 'time', acts, levels, kills: S.kills, weapons: S.weapons.map(w => `${w.id}${w.build ? ':' + w.build : ''} ${w.evolved ? 'evo' : w.level} ${Math.round(S.dealt[w.id] || 0)}`) };
  },
  async all(times = 1, options) {
    const out = [];
    for (let k = 0; k < times; k++) for (const hero in HEROES) {
      const r = await this.run(hero, options);
      out.push(`${hero} ${r.over} | ${r.acts.join(', ')} | ${r.kills} kills | first levels at ${r.levels.slice(0, 6).join(' ')} | ${r.weapons.join(', ')}`);
    }
    return out.join('\n');
  },
};
