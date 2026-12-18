// Tiny synthesized sounds: paper flips, lantern chimes, soft thuds.
// No audio files, no network — just WebAudio oscillators.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the duel */ }
}

export const sfx = {
  draw: () => tone(660, 0.12, "triangle", 0.05, 880),
  play: () => { tone(523, 0.14, "triangle", 0.07); tone(784, 0.18, "triangle", 0.06, null, 0.07); },
  attack: () => tone(180, 0.16, "sawtooth", 0.05, 90),
  hurt: () => tone(140, 0.2, "square", 0.045, 80),
  heal: () => { tone(587, 0.16, "sine", 0.06); tone(880, 0.22, "sine", 0.05, null, 0.09); },
  turn: () => tone(440, 0.14, "triangle", 0.05, 554),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, "triangle", 0.08, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "sine", 0.07, null, i * 0.15)),
};
