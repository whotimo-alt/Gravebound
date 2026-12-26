// A bot for balance testing. It is not part of the game. To use it, open the game, paste this file
// into the browser console, then run:   bot.run('bolt').then(console.log)
// It never touches saved progress. Reload the page afterwards to play normally.
window.requestAnimationFrame = () => 0;
S = null;

window.bot = {
  // Dodges, collects, and walks along the path once the area feels under control. Like a person, it
  // sometimes reacts late, and now and then wanders the wrong way for a moment.
  move() {
    if (S.time < (this.lapse || 0)) return;
    if (Math.random() < 0.15) return;
    if (Math.random() < 0.012) { const a = rand(0, TAU); input.x = Math.cos(a); input.y = Math.sin(a); this.lapse = S.time + 0.45; return; }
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
  // Plays all three acts once. Every death is counted, then it rises with half health, so one run covers everything.
  async run(hero, blessings = {}) {
    newRun(hero, ACTS[0], blessings);
    S.revives = 99;
    this.lapse = 0;
    let frames = 0, rest = performance.now(), act = 0, lives = 99, low = 1;
    const acts = [], cards = [], falls = [];
    const log = time => acts.push({ act: act + 1, time: Math.round(time), level: S.level, falls: falls.splice(0), lowest: Math.round(low * 100) + '%', cards: cards.splice(0), weapons: S.weapons.map(w => `${w.id}${w.build ? ':' + w.build : ''} ${w.evolved ? 'evo' : w.level}`), relics: { ...S.relics } });
    let before = 0;
    while (!S.over && S.time < 700) {
      if (S.choices) {
        cards.push(`${Math.round(S.time)}s ${choiceTitle()} [${S.choices.map((c, i) => card(c, i).match(/<em>(.*?)<\/em><strong>(.*?)<\/strong>/).slice(1).join(' = ')).join(' | ')}]`);
        choose(this.pick(S.choices));
        continue;
      }
      if (frames++ % 6 === 0) this.move();
      const from = S.act;
      step(1 / 60);
      if (S.act !== from) { log(before); act = S.act; low = 1; this.lapse = 0; }
      before = S.time;
      low = Math.min(low, S.hero.hp / maxHp());
      if (S.revives < lives) { lives = S.revives; falls.push(`${Math.round(S.time)}s area ${S.area + 1}`); }
      if (performance.now() - rest > 200) { await new Promise(r => setTimeout(r)); rest = performance.now(); }
    }
    log(S.time);
    return { hero, over: S.over || 'time', kills: S.kills, dealt: Object.fromEntries(Object.entries(S.dealt).map(([k, v]) => [k, Math.round(v)])), acts };
  },
};
