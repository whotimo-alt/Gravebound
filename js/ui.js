// Menus, saved progress, HUD, input and the main loop.
const $ = id => document.getElementById(id);
const icon = (def, size = 28) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="color:${def.color}" aria-hidden="true">${def.icon}</svg>`;
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let paused = false, panelOpen = false, panelAt = 0, stageChosen = 0;

// ---------- Fullscreen ----------
// iPhone Safari has no fullscreen button for web pages, so there the way in is the Home Screen.
const touch = matchMedia('(pointer: coarse)').matches;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const root = document.documentElement, goFull = root.requestFullscreen || root.webkitRequestFullscreen;
const isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
function toggleFull() {
  const result = isFull() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : goFull.call(root);
  if (result && result.catch) result.catch(() => {});
}
const fullButton = () => goFull && !installed ? '<button data-act="full">Full screen</button>' : '';
const homeHint = () => isApple && !installed ? '<p class="hint">To play in full screen, tap Share in Safari, then Add to Home Screen, and open Gravebound from there.</p>' : '';

// ---------- Saved progress ----------
const SAVE_KEY = 'gravebound-save';
let save = { cleared: 0, coins: 0, blessings: {} };   // cleared: how many stages have been beaten
try {
  const old = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (old && typeof old === 'object') save = { ...save, ...old };
} catch {}
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} }

// ---------- Panels ----------
function showPanel(html, kind) {
  $('panel').className = kind;
  $('panel').innerHTML = html;
  $('overlay').hidden = false;
  $('overlay').scrollTop = 0;
  panelOpen = true;
  panelAt = performance.now();
  releaseStick();
}
function hidePanel() { $('overlay').hidden = true; panelOpen = false; }
const coins = n => `<b class="coins">${n.toLocaleString()} grave coin${n === 1 ? '' : 's'}</b>`;

function showMenu() {
  S = null; paused = false;
  $('hud').hidden = true;
  backdrop = Math.min(save.cleared, STAGES.length - 1);
  showPanel(`
    <h1>Gravebound</h1>
    <div class="menu">
      <button class="main" data-act="map">Play</button>
      <button data-act="original">Original mode</button>
      <button data-act="shop">Blessings</button>
      ${fullButton()}
      <button class="quiet" data-act="reset">Reset progress</button>
    </div>
    <p class="hint">${coins(save.coins)}</p>${homeHint()}`, 'title');
}

let ascChosen = 0;
const unlocked = id => (save.asc || {})[id] || 0;
function showMap() {
  S = null; paused = false; backdrop = 0;
  $('hud').hidden = true;
  showPanel(`
    <h1 class="small">Choose your character</h1>
    <div class="starters">${Object.entries(HEROES).map(([id, [name, passive]]) => `
      <button data-hero="${id}"><img src="${SPRITES[id].base.toDataURL()}" width="76" height="76" alt=""><strong>${name}</strong><span>${passive}${unlocked(id) ? ` Ascension ${unlocked(id)} unlocked.` : ''}</span></button>`).join('')}</div>
    <div class="actions"><button data-act="menu">Back</button></div>`, 'title');
}

function showAscensions(id) {
  showPanel(`
    <h1 class="small">${HEROES[id][0]}</h1>
    <div class="menu">${ASCENSIONS.slice(0, unlocked(id) + 1).map((text, i) => `
      <button data-start="${id}" data-asc="${i}">${i ? `Ascension ${i}` : 'Normal'}<br><span>${text}</span></button>`).join('')}</div>
    <div class="actions"><button data-act="map">Back</button></div>`, 'title');
}

function showWeapons(i) {
  stageChosen = backdrop = i;
  showPanel(`
    <h1 class="small">${STAGES[i].name}</h1>
    <h2>Choose your character</h2>
    <div class="starters">${Object.entries(HEROES).map(([id, [name, passive]]) => `
      <button data-start="${id}">${icon(WEAPONS[id], 34)}<strong>${name}</strong><span>${WEAPONS[id].name}. ${passive}</span></button>`).join('')}</div>
    <p class="hint">${touch ? 'Drag anywhere to move.' : 'Move with WASD, arrow keys, or by dragging. Esc pauses, M mutes.'}</p>
    <div class="actions"><button data-act="map">Back</button></div>`, 'title');
}

function showShop() {
  const top = $('overlay').scrollTop;
  showPanel(`
    <h1 class="small">Blessings</h1>
    <p class="lead">Kept forever, in every run. You have ${coins(save.coins)}. Every run earns more, win or lose.</p>
    <div class="shop">${Object.entries(BLESSINGS).map(([id, b]) => {
      const owned = save.blessings[id] || 0, full = owned >= b.max, price = full ? 0 : blessingPrice(id, owned);
      return `<button data-buy="${id}" ${full || price > save.coins ? 'disabled' : ''} class="${full ? 'full' : ''}">${icon(b.icon ? b : RELICS[id], 30)}
        <strong>${b.name}</strong><em>${full ? 'Complete' : price}</em><span>${b.text}</span>${pips(owned, b.max)}</button>`;
    }).join('')}</div>
    <div class="actions"><button data-act="menu">Back to the map</button></div>`, 'title');
  $('overlay').scrollTop = top;
}

function buy(id) {
  const owned = save.blessings[id] || 0;
  if (owned >= BLESSINGS[id].max || save.coins < blessingPrice(id, owned)) return;
  save.coins -= blessingPrice(id, owned);
  save.blessings[id] = owned + 1;
  store();
  sound('level');
  showShop();
  const again = document.querySelector(`[data-buy="${id}"]`);
  if (!again.disabled) again.focus();
}

function start(weapon) {
  newRun(weapon, ACTS[0], save.blessings);
  S.asc = ascChosen;
  paused = false;
  hidePanel();
  $('hud').hidden = false;
  shown = '';
}

function pips(level, max) { return `<span class="pips" aria-label="Level ${level} of ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('')}</span>`; }

// The four kinds of upgrade, each with its own label and colour everywhere: weapon, ability, power up, relic.
const kindOf = id => POWER_UPS.includes(id) ? 'power' : RELICS[id].hero ? 'weapon' : 'relic';
function card(c, i) {
  const show = (kind, def, label, name, text, extra = '') => `<button data-pick="${i}" class="c-${kind}">${def ? icon(def, 42) : ''}<em>${label}</em><strong>${name}</strong><span>${text}</span>${extra}</button>`;
  if (c.kind === 'heal') return show('rest', null, 'Rest', 'Mend wounds', 'Recover 30 health');
  if (c.kind === 'build') return show('weapon', WEAPONS[playing()], 'Weapon build', ...BUILDS[playing()][c.id].slice(0, 2));
  if (c.kind === 'extraBuild') {
    const [name, range, text] = EXTRA_BUILDS[c.weapon][c.id];
    return show('ability', WEAPONS[c.weapon], `Ability build: ${range.toLowerCase()} range`, name, text);
  }
  if (c.kind === 'relic') {
    const r = RELICS[c.id];
    return show(kindOf(c.id), r, r.hero ? r.label : 'Relic', r.name, r.text, pips(c.level, r.hero ? r.max : RELIC_MAX_LEVEL));
  }
  const w = WEAPONS[c.id], kind = c.id === playing() ? 'weapon' : 'ability', label = kind === 'weapon' ? 'Weapon' : 'Ability';
  if (c.kind === 'evolve') return show(`${kind} evolve`, w, `${label} evolves: ${w.name}`, w.evo.name, w.evo.text);
  return show(kind, w, c.level === 1 ? 'New ability' : `${label} upgrade`, w.name, c.level === 1 ? w.text : w.levels[c.level - 1].note, pips(c.level, w.levels.length));
}

function choiceTitle() {
  const ability = S.choices.find(c => c.kind === 'extraBuild');
  if (S.choiceFrom === 'level') return `Level ${S.level}${ability ? `: choose a build for ${WEAPONS[ability.weapon].name}` : ''}`;
  return { build: `Level ${WEAPON_BUILD_LEVEL}: choose your weapon's build`, chest: 'Chest: upgrade your weapon', boss: 'Boss slain: take a relic' }[S.choiceFrom];
}

function showChoices() {
  const evolving = S.choices.some(c => c.kind === 'evolve');
  sound(evolving ? 'evolve' : 'level');
  showPanel(`<h2>${choiceTitle()}</h2>
    <div class="cards">${S.choices.map(card).join('')}</div>
    ${canReroll() ? `<div class="actions"><button data-act="reroll">Swap cards (${S.rerolls} left)</button></div>` : ''}
    ${touch ? '' : `<p class="hint">Click a card, or press ${S.choices.length > 1 ? `1 to ${S.choices.length}` : '1'}.</p>`}`, 'choices');
}
function showPause() {
  paused = true;
  const pct = x => `${Math.round(x * 100)}%`;
  const stats = [['Health', `${Math.ceil(S.hero.hp)} of ${maxHp()}`], ['Move speed', pct(1 + bonus('boots'))], ['Damage', pct(1 + bonus('might'))],
    ['Weapon speed', pct(1 + bonus('haste'))], ['Weapon size', pct(1 + bonus('reach'))], ['Damage taken', pct(1 - Math.min(0.65, bonus('ward')))],
    ['Critical chance', pct(bonus('crit'))]];
  const line = (def, text) => `<li>${icon(def, 22)} ${text}</li>`, group = (name, lines) => lines.length ? `<li class="group">${name}</li>${lines.join('')}` : '';
  const fighter = (w, build) => line(WEAPONS[w.id], (w.evolved ? WEAPONS[w.id].evo.name : `${WEAPONS[w.id].name}, level ${w.level}`) + (build ? `: ${build[0]}` : ''));
  const owned = kind => Object.keys(S.relics).filter(id => kindOf(id) === kind).map(id => line(RELICS[id], `${RELICS[id].name}, level ${S.relics[id]}`));
  const carried = group('Weapon', [fighter(S.weapons[0], S.build && BUILDS[playing()][S.build]), ...owned('weapon')])
    + group('Abilities', S.weapons.slice(1).map(w => fighter(w, w.build && EXTRA_BUILDS[w.id][w.build])))
    + group('Power ups', owned('power')) + group('Relics', owned('relic'));
  showPanel(`<h2>Paused</h2><ul class="carried">${carried}</ul><dl class="stats">${stats.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    <div class="actions"><button data-act="resume" class="main">Resume</button><button data-act="sound">Sound: ${muted ? 'off' : 'on'}</button>${fullButton()}<button data-act="quit">End run</button></div>`, 'pause');
}

function showEnd() {
  const won = S.over === 'won', id = S.weapons[0].id, earned = coinsFor(S);
  save.coins += earned;
  if (won) save.asc = { ...save.asc, [id]: Math.max(unlocked(id), Math.min(5, S.asc + 1)) };
  store();
  showPanel(`
    <h1>${won ? 'Run complete' : 'You have fallen'}</h1>
    <p class="lead">Act ${S.act + 1}, level ${S.level}, ${S.kills.toLocaleString()} slain. You earned ${coins(earned)}.${won && S.asc < 5 ? ` Ascension ${S.asc + 1} is open for the ${HEROES[id][0]}.` : ''}</p>
    <div class="actions"><button class="main" data-act="again">Run again</button><button data-act="shop">Blessings</button><button data-act="menu">Main menu</button></div>`, 'end');
}

function pickChoice(i) {
  // Short guard, so a tap meant for steering doesn't pick a card.
  if (!S || !S.choices || !S.choices[i] || performance.now() - panelAt < 250) return;
  choose(S.choices[i]);
  hidePanel();
}

const ACTIONS = {
  resume() { paused = false; hidePanel(); },
  quit() { paused = false; hidePanel(); finish('left'); },
  sound() { muted = !muted; showPause(); },
  full: toggleFull,
  map: showMap,
  menu: showMenu,
  original() { location.href = 'original/index.html'; },
  reset() {
    if (!confirm('Erase all cleared stages, coins and blessings on this device?')) return;
    try { localStorage.removeItem(SAVE_KEY); } catch {}
    location.reload();
  },
  shop() { S = null; $('hud').hidden = true; showShop(); },
  next() { showWeapons(S.stage + 1); S = null; $('hud').hidden = true; },
  again() { ascChosen = S.asc; start(S.weapons[0].id); },
  reroll() { if (reroll()) showChoices(); },
};
$('panel').addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b || b.disabled) return;
  wakeAudio();
  const { stage: st, start: weapon, pick: choice, buy: blessing, act } = b.dataset;
  if (b.dataset.hero) unlocked(b.dataset.hero) ? showAscensions(b.dataset.hero) : (ascChosen = 0, start(b.dataset.hero));
  else if (weapon) { ascChosen = +b.dataset.asc || 0; start(weapon); }
  else if (choice) pickChoice(+choice);
  else if (blessing) buy(blessing);
  else if (act) ACTIONS[act]();
});

// ---------- HUD ----------
let shown = '';
function updateHud() {
  $('xp').style.transform = `scaleX(${Math.min(1, S.xp / xpNeeded(S.level))})`;
  $('time').textContent = clock(S.time);
  $('level').textContent = `Level ${S.level}`;
  $('kills').textContent = `${S.kills.toLocaleString()} slain`;
  $('boss').hidden = !S.boss;
  if (S.boss) { $('bossName').textContent = S.boss.name; $('bossHp').style.transform = `scaleX(${Math.max(0, S.boss.hp / S.boss.maxHp)})`; }
  const key = JSON.stringify([S.weapons.map(w => [w.id, w.level, w.evolved]), S.relics]);
  if (key === shown) return;
  shown = key;
  $('build').innerHTML = `<div>${S.weapons.map(w => {
    const d = WEAPONS[w.id];
    return `<div class="slot s-${w === S.weapons[0] ? 'weapon' : 'ability'} ${w.evolved ? 'evolved' : ''}" title="${w.evolved ? d.evo.name : d.name}">${icon(d)}<small>${w.evolved ? '★' : w.level}</small></div>`;
  }).join('')}</div><div>${Object.entries(S.relics).map(([id, level]) => `<div class="slot relic s-${kindOf(id)}" title="${RELICS[id].name}">${icon(RELICS[id], 20)}<small>${level}</small></div>`).join('')}</div>`;
}

// ---------- Input ----------
const keys = new Set();
const MOVES = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
let stick = null;

function readInput() {
  let x = 0, y = 0;
  for (const k of keys) { x += MOVES[k][0]; y += MOVES[k][1]; }
  if (stick) { x = stick.dx / 50; y = stick.dy / 50; }
  input.x = x; input.y = y;
}
function releaseStick() { stick = null; $('stick').hidden = true; }

addEventListener('keydown', ev => {
  wakeAudio();
  if (MOVES[ev.code]) { keys.add(ev.code); if (S && !panelOpen) ev.preventDefault(); }
  else if (ev.code === 'KeyM' && !ev.repeat) { muted = !muted; }
  else if ((ev.code === 'Escape' || ev.code === 'KeyP') && !ev.repeat && S && !S.over && !S.choices) {
    if (paused) ACTIONS.resume(); else showPause();
  } else if (/^(Digit|Numpad)[1-3]$/.test(ev.code)) pickChoice(+ev.code.slice(-1) - 1);
});
addEventListener('keyup', ev => keys.delete(ev.code));
function autoPause() { keys.clear(); releaseStick(); if (S && !S.over && !panelOpen && !S.choices) showPause(); }
addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
$('pause').addEventListener('click', autoPause);
// Stops iOS from pinch-zooming the page.
document.addEventListener('gesturestart', ev => ev.preventDefault());

canvas.addEventListener('pointerdown', ev => {
  if (!S || panelOpen || stick) return;
  wakeAudio();
  canvas.setPointerCapture(ev.pointerId);
  stick = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 };
  $('stick').hidden = false;
  $('stick').style.translate = `${ev.clientX}px ${ev.clientY}px`;
  $('knob').style.translate = '0 0';
});
canvas.addEventListener('pointermove', ev => {
  if (!stick || ev.pointerId !== stick.id) return;
  const dx = ev.clientX - stick.x, dy = ev.clientY - stick.y, k = Math.min(1, 50 / (Math.hypot(dx, dy) || 1));
  stick.dx = dx * k; stick.dy = dy * k;
  $('knob').style.translate = `${stick.dx}px ${stick.dy}px`;
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, ev => { if (stick && ev.pointerId === stick.id) releaseStick(); });

// ---------- Main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.04, (now - last) / 1000);
  last = now;
  if (S && !paused) {
    readInput();
    step(dt);
    updateHud();
    if (!panelOpen) { if (S.over) showEnd(); else if (S.choices) showChoices(); }
  }
  render(now);
  requestAnimationFrame(frame);
}
showMenu();
requestAnimationFrame(frame);
