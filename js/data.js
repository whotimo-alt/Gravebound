// Tuning numbers for everything except weapons. Change these to rebalance the game.

// What the player sees: the weapon (chosen with the character, upgraded in chests), abilities and power ups (from
// level-ups) and relics (from bosses). In the code, abilities are the entries of S.weapons after the first.
// Slots in each act, counting the weapon. Every act opens room for one more ability.
const ACT_WEAPONS = [2, 3, 4];
// A full run is three acts, using these stages in order.
const ACTS = [0, 2, 4];
const ASCENSIONS = ['No extra challenge', 'A second elite hunts you', 'Bosses charge more often', 'Healing is halved', 'Enemies are faster and tougher', 'Bosses gain an attack below half health'];
// A stage is a walled path of areas, walked from left to right.
const PATH = { area: 900, areas: 6, half: 750, start: -220, dark: 20 };
PATH.end = PATH.area * PATH.areas;
const areaAt = x => Math.max(0, Math.min(PATH.areas - 1, Math.floor(x / PATH.area)));
const inside = p => p.x > PATH.start && p.x < PATH.end && Math.abs(p.y) < PATH.half;
// How tough enemies are in each act. The area numbers multiply once for every area you walk.
const ACT_FOES = { hp: [1.05, 3.2, 6.5], hpPerArea: [1.34, 1.58, 1.67], dmg: [1, 1.55, 1.95], dmgPerArea: [1.2, 1.3, 1.34], bossHp: [0.95, 4.4, 10] };
// The abilities that suit each character. If fewer than three are left to choose from, others fill the gap.
const HERO_WEAPONS = {
  bolt: ['flask', 'bloom', 'venom', 'hexnova'],
  crossbow: ['spear', 'thread', 'traps', 'rain'],
  blades: ['bell', 'shadow', 'cleave', 'quake'],
  storm: ['frost', 'orb', 'sky', 'field'],
};
// Reaching this level offers the three builds of the weapon.
const WEAPON_BUILD_LEVEL = 3;
// A chest waits near the start of each of these areas, counting from 0.
const CHEST_AREAS = [1, 2, 4, 5];
const POWER_UPS = ['lpow', 'lspd', 'lsize'];
const MAX_RELICS = 6;
const RELIC_MAX_LEVEL = 5;

const HERO = { hp: 100, speed: 190, radius: 13, magnet: 110, hurtCooldown: 0.5 };

// Relics are found during a run and lost after it. `per` is the gain per level.
// Each character is named by their starting weapon.
const HEROES = {
  bolt: ['Witch', 'Cursed enemies burst when they die.'],
  crossbow: ['Hunter', 'Deals more damage to distant enemies.'],
  blades: ['Fallen Knight', 'Blocks a hit every 12 seconds.'],
  storm: ['Stormcaller', 'Moving charges your next lightning strike.'],
};

const RELICS = {
  hex: { label: 'Weapon upgrade', max: 3, hero: 'bolt', name: 'Deep Hex', per: 1, text: 'Curse bursts deal double damage', color: '#7fe0d0', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  wide: { label: 'Weapon upgrade', max: 3, hero: 'bolt', name: 'Spreading Hex', per: 1, text: 'Curse bursts are 60% wider', color: '#7fe0d0', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  tithe: { label: 'Weapon upgrade', max: 3, hero: 'bolt', name: 'Twin Curse', per: 1, text: '+1 homing spirit', color: '#7fe0d0', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  eye: { label: 'Weapon upgrade', max: 3, hero: 'crossbow', name: 'Deadeye', per: 1, text: '+20% chance of a 2.5x strike', color: '#d9c27a', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  long: { label: 'Weapon upgrade', max: 3, hero: 'crossbow', name: 'Longshot', per: 1, text: 'Double your distance bonus', color: '#d9c27a', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  split: { label: 'Weapon upgrade', max: 3, hero: 'crossbow', name: 'Split Bolts', per: 1, text: '+2 crossbow bolts', color: '#d9c27a', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  guard: { label: 'Weapon upgrade', max: 3, hero: 'blades', name: 'Quick Guard', per: 1, text: 'Your block returns much faster', color: '#cfd8dc', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  retort: { label: 'Weapon upgrade', max: 3, hero: 'blades', name: 'Retort', per: 1, text: 'A block blasts nearby enemies', color: '#cfd8dc', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  vigor: { label: 'Weapon upgrade', max: 3, hero: 'blades', name: 'Oathbound', per: 1, text: '+40 max health', color: '#cfd8dc', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  over: { label: 'Weapon upgrade', max: 3, hero: 'storm', name: 'Overcharge', per: 1, text: 'Charged strikes hit far harder', color: '#a9b8ff', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  arc: { label: 'Weapon upgrade', max: 3, hero: 'storm', name: 'Long Arc', per: 1, text: 'Lightning jumps 3 more times', color: '#a9b8ff', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  stun: { label: 'Weapon upgrade', max: 3, hero: 'storm', name: 'Thunderclap', per: 1, text: 'Lightning briefly stuns', color: '#a9b8ff', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' },
  heart: { name: "Saint's Heart", per: 25, text: '+25 max health, and heal that much now', color: '#e08a9a',
    icon: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>' },
  boots: { name: "Pilgrim's Boots", per: 0.1, text: '+10% move speed', color: '#7fae8b',
    icon: '<path d="M8 3v11l-3 4v3h14v-2c0-3-6-3-6-6V3z"/>' },
  might: { name: 'Blood Sigil', per: 0.12, text: '+12% damage', color: '#d8574a',
    icon: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>' },
  haste: { name: 'Cracked Hourglass', per: 0.1, text: 'Weapons work 10% faster', color: '#d9b36a',
    icon: '<path d="M6 3h12M6 21h12M7 3c0 5 10 13 10 18M17 3c0 5-10 13-10 18"/>' },
  reach: { name: 'Hollow Lens', per: 0.1, text: '+10% weapon size and range', color: '#9f8fd6',
    icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>' },
  ward: { name: 'Iron Shroud', per: 0.08, text: 'Take 8% less damage', color: '#9fb0b8',
    icon: '<path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z"/>' },
  crit: { name: "Crow's Eye", per: 0.06, text: '+6% chance to strike for 2.5 times the damage', color: '#ffd36a',
    icon: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' },
  martyr: { name: "Martyr's Nail", per: 0.16, text: 'The more hurt you are, the harder you hit: up to +16%', color: '#d08f5a',
    icon: '<path d="M7 4h10M12 4v13M10 14l2 7 2-7"/>' },
  skull: { name: "Scholar's Skull", per: 0.1, text: 'Souls are worth 10% more', color: '#e8dcc0',
    icon: '<path d="M5 11a7 7 0 0 1 14 0c0 3-2 4-2 6H7c0-2-2-3-2-6zM9 20h6M9 11h1M14 11h1"/>' },
};

// Blessings are bought with grave coins between runs and kept forever.
// Ids shared with a relic add to the same stat.
const BLESSINGS = {
  heart:  { name: 'Vitality', per: 10, max: 5, text: '+10 max health' },
  boots:  { name: 'Swiftness', per: 0.04, max: 5, text: '+4% move speed' },
  might:  { name: 'Strength', per: 0.06, max: 5, text: '+6% damage' },
  haste:  { name: 'Fervour', per: 0.04, max: 5, text: 'Weapons work 4% faster' },
  reach:  { name: 'Long Arm', per: 0.04, max: 5, text: '+4% weapon size and range' },
  ward:   { name: 'Thick Skin', per: 0.04, max: 5, text: 'Take 4% less damage' },
  head:   { name: 'Early Rites', per: 1, max: 3, price: 2, text: 'Start each run with 1 random power up', color: '#7fe0d0', icon: '<path d="M12 20V5M6 11l6-6 6 6"/>' },
  reroll: { name: 'Second Thoughts', per: 1, max: 3, price: 2, text: 'Swap the cards you are offered, once per run', color: '#a9b8ff', icon: '<path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5"/>' },
  dawn:   { name: 'Second Dawn', per: 1, max: 1, price: 8, text: 'Rise once per run with half your health', color: '#ffd36a', icon: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 3v5M4 9l2 2M20 9l-2 2"/>' },
};
const blessingPrice = (id, owned) => [20, 40, 70, 110, 160][owned] * (BLESSINGS[id].price || 1);

const ENEMIES = {
  ghoul:   { r: 13, hp: 12, speed: 62,  dmg: 8,  xp: 1 },
  bat:     { r: 9,  hp: 7,  speed: 112, dmg: 5,  xp: 1 },
  cultist: { r: 13, hp: 20, speed: 50,  dmg: 8,  xp: 2, shootEvery: 3.4, range: 330 },
  golem:   { r: 24, hp: 95, speed: 40,  dmg: 16, xp: 6, heavy: true },
  bogsack: { r: 19, hp: 34, speed: 44,  dmg: 10, xp: 2, split: 'leech' },          // bursts into leeches
  leech:   { r: 8,  hp: 6,  speed: 98,  dmg: 4,  xp: 1 },
  wisp:    { r: 10, hp: 14, speed: 55,  dmg: 9,  xp: 2, dash: true },              // glows, then dashes
  cinder:  { r: 13, hp: 18, speed: 70,  dmg: 8,  xp: 2, explode: 62 },             // corpse explodes, hurting everyone
  wraith:  { r: 14, hp: 24, speed: 72,  dmg: 10, xp: 3, phase: true },             // untouchable while faded
};

// The campaign, in order. `foes` is [type, seconds until it appears, how common it is].
// Boss `moves` are used in turn: ring, fan, spiral, charge, rain, summon.
const STAGES = [
  { name: 'Hollow Churchyard', text: 'The dead have left their graves. Put them back.',
    ground: ['#2c3a38', '38,50,48', '52,68,62', '#4a6156'], props: ['tree', 'tomb'], dark: 0.72,
    power: 1, foes: [['ghoul', 0, 10], ['bat', 30, 5], ['cultist', 75, 2]], swarm: 'bat',
    bosses: [{ at: 110, name: 'Old Hobb', look: 'ghoul', hp: 900, speed: 62, dmg: 14, r: 34, moves: ['charge'] },
      { at: 220, name: 'The Gravewarden', look: 'warden', hp: 6500, speed: 68, dmg: 18, r: 38, moves: ['ring', 'charge', 'summon'], summon: 'ghoul' }] },

  { name: 'The Drowned Fen', text: 'Fog swallows your lantern. Things burst here, and what comes out is hungry.',
    ground: ['#24393a', '28,56,58', '46,66,48', '#5b7a52'], props: ['tree', 'reeds'], dark: 0.88,
    power: 1.35, foes: [['ghoul', 0, 7], ['bogsack', 15, 4], ['wisp', 50, 4], ['cultist', 120, 2]], swarm: 'leech',
    bosses: [{ at: 110, name: 'Mother Sack', look: 'bogsack', hp: 2200, speed: 50, dmg: 16, r: 42, moves: ['summon', 'ring'], summon: 'leech' },
      { at: 220, name: 'The Bell-Ringer', look: 'ringer', hp: 11000, speed: 74, dmg: 20, r: 42, moves: ['spiral', 'charge', 'fan'], summon: 'wisp' }] },

  { name: 'Cinder Quarry', text: 'The ground erupts and the dead explode. Let them stand close together.',
    ground: ['#38302e', '56,42,38', '44,38,40', '#6a4a3a'], props: ['emberrock', 'emberrock'], dark: 0.72, erupts: true,
    power: 1.75, foes: [['ghoul', 0, 5], ['cinder', 0, 5], ['bat', 40, 3], ['golem', 70, 1.5]], swarm: 'cinder',
    bosses: [{ at: 110, name: 'The Foreman', look: 'golem', hp: 3400, speed: 46, dmg: 20, r: 44, moves: ['rain', 'charge'] },
      { at: 220, name: 'The Ashsmith', look: 'smith', hp: 16000, speed: 72, dmg: 22, r: 42, moves: ['rain', 'fan', 'charge', 'summon'], summon: 'cinder' }] },

  { name: 'The Pale Abbey', text: 'Its monks fade in and out of the world. Strike while they are solid.',
    ground: ['#46555f', '62,78,88', '80,96,104', '#8fa5ae'], props: ['pine', 'pillar'], dark: 0.74,
    power: 2.2, foes: [['wraith', 0, 5], ['ghoul', 0, 4], ['cultist', 30, 3], ['wisp', 70, 3], ['golem', 120, 1]], swarm: 'wraith',
    bosses: [{ at: 110, name: 'Sister Hollow', look: 'wraith', hp: 4800, speed: 84, dmg: 20, r: 36, moves: ['fan', 'summon'], summon: 'wraith' },
      { at: 220, name: 'The Pale Abbot', look: 'abbot', hp: 23000, speed: 72, dmg: 24, r: 42, moves: ['spiral', 'rain', 'ring', 'summon'], summon: 'cultist' }] },

  { name: "Morwen's Court", text: 'Every horror you have met serves the Last Queen. End it.',
    ground: ['#33263a', '50,34,56', '40,32,50', '#6a4a70'], props: ['pillar', 'tomb'], dark: 0.76,
    power: 2.7, foes: [['ghoul', 0, 4], ['wraith', 0, 2], ['bogsack', 20, 2], ['cinder', 40, 3], ['cultist', 60, 2], ['wisp', 90, 2], ['golem', 120, 1.5]], swarm: 'bat',
    bosses: [{ at: 110, name: 'The Royal Hangman', look: 'warden', hp: 7500, speed: 78, dmg: 24, r: 38, moves: ['charge', 'ring', 'charge'] },
      { at: 230, name: 'Morwen, Last Queen', look: 'queen', hp: 40000, speed: 82, dmg: 26, r: 48, moves: ['spiral', 'charge', 'rain', 'summon', 'fan', 'ring'], summon: 'wraith' }] },
];

// Curves, by minutes survived in the current stage.
// Health stops growing after five minutes, so a slow act can still be won.
const enemyHpScale = m => { m = Math.min(m, 5); return 1 + m * 0.5 + m * m * 0.24; };
const enemyDmgScale = m => 1 + m * 0.15;
// The first minute has extra enemies, so an act never opens on an empty field.
const spawnPerSecond = m => 2.1 + Math.max(0, 1 - m) * 0.9 + m * 1.7 + m * m * 0.15;
const MAX_ENEMIES = 320;


// Chests: how often they appear, and how many of them mend you instead of offering upgrades.
const CHEST = { first: 20, every: [28, 42], most: 3, healChance: 0.4, heals: 0.4 };

// Grave coins earned by a run.
const coinsFor = run => Math.round(run.kills / 14 + run.bosses * 12 + (run.over === 'won' ? 35 + run.stage * 20 : 0));

// Souls needed for the next level.
// The first six levels are cheaper, so a run gets going quickly.
function xpNeeded(level) { return level < 7 ? 6 + level * 9 : 16 + level * 12; }
// Past this many levels in an area, its enemies give less, so standing still never beats moving on.
// start is per act: act 1 has more room, because every level there is still a big step.
const LEVEL_PACE = { start: [6, 4, 4], perArea: 1, after: 0.12 };

// Three builds for each character's weapon: name, description, its three chest upgrades.
const BUILDS = {
  bolt: { plague: ['Plague', 'Curse bursts pass the curse on.', ['wide', 'hex', 'bspd']], blast: ['Explosion', 'Death bursts are far stronger.', ['hex', 'wide', 'bpow']], swarm: ['Swarm', 'Many small spirits.', ['bnum', 'bspd', 'bpow']] },
  crossbow: { volley: ['Volley', 'A wide spread of lighter bolts.', ['split', 'bspd', 'bpow']], sniper: ['Sniper', 'Slow, huge shots that pierce.', ['long', 'eye', 'bpow']], trapper: ['Trapper', 'Each shot also drops a trap.', ['bsize', 'bpow', 'bspd']] },
  blades: { whirl: ['Whirlwind', 'More and faster blades.', ['bnum', 'bspd', 'bpow']], great: ['Greatsword', 'One giant, heavy blade.', ['bsize', 'bpow', 'bspd']], guardian: ['Guardian', 'Your block strikes back.', ['guard', 'retort', 'vigor']] },
  storm: { chain: ['Chain', 'Lightning jumps much further.', ['arc', 'bnum', 'bspd']], thunder: ['Thunder', 'One enormous strike.', ['over', 'bpow', 'bnum']], static: ['Static', 'A shocking aura around you.', ['stun', 'bsize', 'bpow']] },
};
for (const [id, name, text, max, label] of [
  ['lpow', 'Honed Edge', 'Weapon and abilities deal 12% more damage', 5, 'Power up'], ['lspd', 'Quick Hands', 'Weapon and abilities work 8% faster', 5, 'Power up'], ['lsize', 'Long Reach', 'Weapon and abilities reach 10% further', 5, 'Power up'],
  ['bpow', 'Brutal Craft', '+30% weapon damage', 3, 'Weapon upgrade'], ['bspd', 'Frenzy', 'Weapon works 20% faster', 3, 'Weapon upgrade'], ['bsize', 'Grand Design', '+25% weapon size', 3, 'Weapon upgrade'],
  ['bnum', 'Multiply', '+1 projectile, blade or strike', 3, 'Weapon upgrade'], ['bfinal', 'Final Form', 'Your weapon transforms: much stronger, bigger and more of it', 1, 'Weapon final form'],
]) RELICS[id] = { label: 'Weapon upgrade', max: 3, hero: 'any', name, text, max, label, per: 1, color: '#c9a7ff', icon: '<path d="M12 3l8 9-8 9-8-9z"/>' };

// Every ability has two builds, offered at the level-up after you take it: one fights up close, the other from afar.
// Each row: name, close or long range, description, numbers to multiply, and settings its update() reads.
const EXTRA_BUILDS = {
  flask: { hearth: ['Hearthfire', 'Close', 'Fire pours out at your own feet, wide and very hot.', { dmg: 2, radius: 1.3, life: 0.45 }, { own: true }],
    comet: ['Comet Flask', 'Long', 'Thrown across the field, and bursts where it lands.', { cd: 1.1 }, { range: 580, boom: 1.6 }] },
  bloom: { wreath: ['Walking Wreath', 'Close', 'Flowers circle you as you walk, and shoot twice as fast.', { rate: 0.5, dmg: 1.15 }, { walk: 70, sight: 190 }],
    longstem: ['Longstem', 'Long', 'Flowers stay where the dead fell, and their thorns fly far through whole lines.', { dmg: 1.5 }, { sight: 460, pierce: 5, flight: 1.3 }] },
  venom: { miasma: ['Miasma', 'Close', 'A poison cloud clings to you and moves with you.', { dmg: 1.2, r: 1.45 }, { cling: true }],
    vials: ['Plague Vials', 'Long', 'Two more vials, lobbed deep into the crowd.', { dmg: 0.85 }, { range: 580, more: 2 }] },
  hexnova: { inner: ['Inner Circle', 'Close', 'A tight ring of curses, cast nearly twice as often.', { r: 0.85, cd: 0.55, dmg: 1.2 }, {}],
    distant: ['Distant Rite', 'Long', 'The ring opens beneath enemies far away.', { dmg: 1.35 }, { range: 520 }] },
  spear: { leash: ['Short Leash', 'Close', 'Spears snap out and back in a blink.', { cd: 0.55, dmg: 0.95 }, { out: 0.2 }],
    exile: ['Exile', 'Long', 'Big spears fly far, and cut again all the way home.', { dmg: 1.6 }, { out: 0.85, speed: 680, big: 1.5 }] },
  thread: { noose: ['Noose', 'Close', 'A short thread that cuts deep. Even tiny loops close.', { len: 0.7, dmg: 2.4, loop: 1.7 }, { minLoop: 700 }],
    seam: ['Long Seam', 'Long', 'A thread nearly twice as long, for great sweeping loops.', { len: 1.8, dmg: 1.2, loop: 1.3 }, {}] },
  traps: { jaws: ['Ring of Jaws', 'Close', 'Two more traps, set in a ring around you.', { dmg: 1.6 }, { ring: 58, more: 2, lasts: 2 }],
    snares: ['Thrown Snares', 'Long', 'Bigger traps, hurled under distant enemies.', { dmg: 1.4, r: 1.35 }, { range: 560 }] },
  rain: { canopy: ['Canopy', 'Close', 'Four more arrows, falling in a circle around you.', { dmg: 1.2 }, { ring: 90, more: 4 }],
    siege: ['Siege Volley', 'Long', 'Great arrows crash down far away.', { dmg: 1.5, r: 1.45 }, { range: 600 }] },
  bell: { knell: ['Death Knell', 'Close', 'A small toll with crushing force.', { radius: 0.7, dmg: 1.9 }, {}],
    cathedral: ['Cathedral Bell', 'Long', 'A toll that rolls across the whole field.', { radius: 1.7, dmg: 0.7 }, {}] },
  shadow: { clinging: ['Clinging Shadow', 'Close', 'It stays at your heels and slashes much faster.', { cd: 0.6, radius: 1.2 }, { lagBy: 0.35 }],
    prowler: ['Prowler', 'Long', 'It leaves your side to hunt enemies far away.', { dmg: 1.3, radius: 1.15 }, { range: 480 }] },
  cleave: { execution: ['Executioner', 'Close', 'A shorter sweep that hits more than twice as hard.', { r: 0.9, dmg: 2.2 }, {}],
    thrown: ['Thrown Oath', 'Long', 'The sweep flies outward, cutting through everything.', { dmg: 1.5 }, { wave: true }] },
  quake: { bulwark: ['Bulwark', 'Close', 'A heavier slam that stuns whatever it hits.', { dmg: 1.6 }, { stun: 0.9 }],
    fault: ['Fault Line', 'Long', 'The ground splits in a long line toward your enemies.', { r: 0.6, dmg: 1.4, cd: 0.75 }, { line: 5 }] },
  frost: { cold: ['Cold Heart', 'Close', 'A smaller, bitter chill that comes faster.', { radius: 0.8, dmg: 1.6, cd: 0.8 }, {}],
    avalanche: ['Avalanche', 'Long', 'The chill breaks over enemies far away.', { dmg: 1.4 }, { range: 520 }] },
  orb: { halo: ['Halo', 'Close', 'One more ball, on a tight and rapid orbit.', { dmg: 1.6 }, { orbit: 78, turn: 4, more: 1 }],
    moon: ['Far Moon', 'Long', 'A huge ball on a wide, sweeping orbit.', { dmg: 2.2, r: 1.7 }, { orbit: 215, turn: 1.7 }] },
  sky: { roar: ['Thunder Roar', 'Close', 'A broad, brutal blast at short range.', { dmg: 2.1 }, { flight: 0.3, more: 4, spread: 0.24, pierce: 4 }],
    lance: ['Gale Lance', 'Long', 'A narrow gust that flies far and pierces.', { dmg: 2.1 }, { flight: 1.3, spread: 0.06, pierce: 6, speed: 640 }] },
  field: { skin: ['Skin of Sparks', 'Close', 'The air against your skin burns twice as hot.', { dmg: 2, r: 0.95 }, {}],
    drift: ['Drifting Field', 'Long', 'The field leaves you and settles on far enemies.', { dmg: 1.5, r: 1.15 }, { range: 480 }] },
};
