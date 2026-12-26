// Small synthesised sound effects. M turns them on and off.
let audio = null, muted = false;
const lastPlayed = {};
// name: [start Hz, end Hz, seconds, volume, wave, shortest gap between plays]
const SOUNDS = {
  chest: [520, 1300, 0.45, 0.08, 'triangle', 0.1], toll: [330, 300, 0.9, 0.05, 'sine', 0.3],
  boom: [140, 40, 0.3, 0.06, 'square', 0.12], snip: [1500, 500, 0.16, 0.05, 'triangle', 0.1],
  cast: [620, 880, 0.09, 0.03, 'sine', 0.12], throw: [240, 130, 0.1, 0.04, 'triangle', 0.15],
  zap: [900, 120, 0.13, 0.035, 'sawtooth', 0.15], frost: [1300, 420, 0.28, 0.035, 'sine', 0.2],
  soul: [780, 1180, 0.06, 0.025, 'sine', 0.05], hurt: [170, 70, 0.2, 0.1, 'square', 0.2],
  level: [440, 990, 0.35, 0.07, 'triangle', 0.1], evolve: [200, 1400, 0.8, 0.09, 'triangle', 0.1],
  boss: [95, 45, 1, 0.14, 'sawtooth', 0.5],
};
function sound(name) {
  if (!audio || muted) return;
  const [f0, f1, len, vol, wave, gap] = SOUNDS[name], t = audio.currentTime;
  if (t - (lastPlayed[name] || -9) < gap) return;
  lastPlayed[name] = t;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + len);
}
// Browsers only allow sound after a click or key press.
function wakeAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!audio && Ctx) audio = new Ctx();
  if (audio && audio.state !== 'running') audio.resume();
}
