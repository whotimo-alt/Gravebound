// A bot for balance testing. It is not part of the game. To use it, open the game, paste this file
// into the browser console, then run:   bot.campaigns(1).then(console.log)
// It never touches saved progress. Reload the page afterwards to play normally.
window.requestAnimationFrame = () => 0;
S = null;

window.bot = {
  move() {
    const h = S.hero, near = S.enemies.filter(e => dist2(e, h) < 170 * 170 && !e.faded), souls = S.gems.filter(g => dist2(g, h) < 400 * 400).slice(0, 40);
    const shots = S.enemyShots.filter(p => dist2(p, h) < 150 * 150), blasts = S.blasts.filter(b => b.hurts), chest = S.chests[0];
    let best = -1e9;
    for (let i = 0; i <= 12; i++) {
      const a = i / 12 * TAU, len = i === 12 ? 0 : 55, x = h.x + Math.cos(a) * len, y = h.y + Math.sin(a) * len;
      let v = 0;
      for (const e of near) v -= (e.boss ? 6 : 1) * 60 / (Math.max(4, Math.hypot(e.x - x, e.y - y) - e.r - 13) + 6);
      for (const p of shots) v -= 90 / (Math.hypot(p.x + p.vx * 0.25 - x, p.y + p.vy * 0.25 - y) + 8);
      for (const b of blasts) if (Math.hypot(b.x - x, b.y - y) < b.r + 14) v -= 12;
      for (const g of souls) v += Math.min(4, g.value) * 34 / (Math.hypot(g.x - x, g.y - y) + 30);
      if (chest) v -= Math.hypot(chest.x - x, chest.y - y) * 0.03;
      if (v > best) { best = v; input.x = len ? Math.cos(a) : 0; input.y = len ? Math.sin(a) : 0; }
    }
  },
  pick(cards) {
    if (Math.random() < 0.3) return pick(cards);
    return cards.find(c => c.kind === 'evolve') || cards.find(c => c.kind === 'weapon' && c.level > 1) || cards.find(c => c.kind === 'weapon') || pick(cards);
  },
  async run(weapon, stage, blessings) {
    newRun(weapon, stage, blessings);
    let frames = 0, evolved = 0, chests = 0, rest = performance.now(), busy = 0;
    while (!S.over && S.time < 600) {
      if (S.choices) {
        const c = this.pick(S.choices);
        if (S.choiceFrom === 'chest') chests++;
        if (c.kind === 'evolve') evolved++;
        choose(c);
        continue;
      }
      if (frames++ % 6 === 0) this.move();
      const t = performance.now();
      step(1 / 60);
      busy += performance.now() - t;
      if (performance.now() - rest > 200) { await new Promise(r => setTimeout(r)); rest = performance.now(); }
    }
    return { weapon, over: S.over, time: Math.round(S.time), level: S.level, evolved, chests, coins: coinsFor(S), ms: busy / frames, dealt: { ...S.dealt } };
  },
  // Plays the campaign once per starting weapon, spending coins on the cheapest blessing between runs.
  async campaigns(times, log = []) {
    for (let k = 0; k < times; k++) for (const weapon in WEAPONS) {
      const blessings = {}, line = [];
      let coins = 0;
      for (let s = 0; s < STAGES.length; s++) for (let tries = 1; ; tries++) {
        const r = await this.run(weapon, s, blessings);
        (this.runs = this.runs || []).push({ stage: s, ...r });
        coins += r.coins;
        for (;;) {
          const id = Object.keys(BLESSINGS).filter(b => (blessings[b] || 0) < BLESSINGS[b].max).sort((a, b) => blessingPrice(a, blessings[a] || 0) - blessingPrice(b, blessings[b] || 0))[0];
          if (!id || blessingPrice(id, blessings[id] || 0) > coins) break;
          coins -= blessingPrice(id, blessings[id] || 0);
          blessings[id] = (blessings[id] || 0) + 1;
        }
        if (r.over === 'won' || tries === 6) { line.push(`${r.over === 'won' ? tries : 'x'}(${r.time}s L${r.level} ev${r.evolved} ch${r.chests})`); break; }
      }
      log.push(`${weapon}: ${line.join(' ')}`);
    }
    return log.join('\n');
  },
};
