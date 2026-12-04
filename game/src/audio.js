// audio.js — tiny WebAudio synth, no audio files.

let actx = null;
let muted = false;
let thrustOsc = null;
let thrustGain = null;

export function setMuted(m) { muted = m; if (m) stopThrust(); }
export function isMuted() { return muted; }

function ctx() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === "suspended") actx.resume();
  return actx;
}

function tone(freq, dur, type, vol, when = 0) {
  if (muted) return;
  try {
    const c = ctx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + when + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + when);
    o.stop(c.currentTime + when + dur);
  } catch (e) { /* audio unavailable in headless capture */ }
}

export function sfxScan() { tone(880, 0.25, "sine", 0.18); tone(1320, 0.35, "sine", 0.14, 0.12); }
export function sfxPickup() { tone(660, 0.12, "square", 0.1); tone(990, 0.18, "square", 0.08, 0.08); }
export function sfxDock() { tone(520, 0.2, "triangle", 0.16); tone(780, 0.3, "triangle", 0.14, 0.1); }
export function sfxAlarm() { tone(220, 0.4, "sawtooth", 0.12); tone(180, 0.4, "sawtooth", 0.12, 0.2); }
export function sfxWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, "triangle", 0.16, i * 0.16));
}
export function sfxClick() { tone(440, 0.06, "sine", 0.08); }

export function startThrust() {
  if (muted || thrustOsc) return;
  try {
    const c = ctx();
    thrustOsc = c.createOscillator();
    thrustGain = c.createGain();
    thrustOsc.type = "sawtooth";
    thrustOsc.frequency.value = 70;
    thrustGain.gain.value = 0.04;
    thrustOsc.connect(thrustGain); thrustGain.connect(c.destination);
    thrustOsc.start();
  } catch (e) { /* ignore */ }
}

export function stopThrust() {
  if (!thrustOsc) return;
  try { thrustOsc.stop(); } catch (e) { /* ignore */ }
  thrustOsc = null; thrustGain = null;
}
