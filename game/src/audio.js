// Synthetische Sounds (WebAudio) + Hintergrund-Drone pro Ebene
let ac = null, master = null, droneNodes = null, muted = false;

export function initAudio() {
  if (ac) { if (ac.state === "suspended") ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
  } catch { ac = null; }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.55; return muted; }

function noiseBuffer() {
  const b = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let nb = null;
function tone(freq, dur, type = "sine", vol = 0.2, slide = 0, delay = 0) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, freq = 1000, q = 1, type = "bandpass", delay = 0) {
  if (!nb) nb = noiseBuffer();
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nb; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02);
}

const SFX = {
  swipe: () => { noise(0.09, 0.12, 2400, 2); tone(520, 0.06, "triangle", 0.04, 0.6); },
  hit: () => { noise(0.08, 0.18, 700, 1.5); tone(160, 0.08, "square", 0.05, 0.5); },
  kill: () => { noise(0.25, 0.22, 300, 0.8, "lowpass"); tone(120, 0.2, "sawtooth", 0.06, 0.4); },
  hurt: () => { tone(110, 0.3, "sawtooth", 0.16, 0.5); noise(0.2, 0.2, 400, 1); },
  coin: () => { tone(1320, 0.08, "triangle", 0.12); tone(1760, 0.12, "triangle", 0.1, 1, 0.06); },
  heal: () => { tone(520, 0.1, "sine", 0.12); tone(780, 0.16, "sine", 0.1, 1, 0.08); },
  key: () => { tone(900, 0.06, "square", 0.06); tone(1200, 0.1, "square", 0.05, 1, 0.05); },
  item: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, "triangle", 0.1, 1, i * 0.09)); },
  dark: () => { [220, 207, 196, 147].forEach((f, i) => tone(f, 0.6, "sawtooth", 0.06, 1, i * 0.12)); noise(0.8, 0.08, 200, 1, "lowpass"); },
  door: () => { noise(0.25, 0.2, 180, 1, "lowpass"); tone(70, 0.25, "sine", 0.2, 0.7); },
  open: () => { tone(330, 0.15, "triangle", 0.08); tone(440, 0.2, "triangle", 0.08, 1, 0.1); },
  shoot: () => { noise(0.06, 0.08, 1800, 3); },
  boom: () => { noise(0.5, 0.3, 140, 0.7, "lowpass"); tone(55, 0.5, "sine", 0.25, 0.5); },
  roar: () => { tone(90, 0.7, "sawtooth", 0.18, 0.6); noise(0.7, 0.18, 300, 0.6, "lowpass"); },
  bossRoar: () => { tone(60, 1.2, "sawtooth", 0.2, 0.5); tone(64, 1.2, "square", 0.08, 0.45); noise(1.1, 0.2, 220, 0.5, "lowpass"); },
  synergy: () => { [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 0.4, "sine", 0.09, 1, i * 0.06)); },
  buy: () => { tone(700, 0.08, "square", 0.06); tone(1050, 0.18, "triangle", 0.1, 1, 0.07); },
  zap: () => { noise(0.12, 0.12, 3200, 4); },
  splash: () => { noise(0.3, 0.15, 900, 0.7); },
  descend: () => { tone(200, 1.6, "sine", 0.2, 0.25); noise(1.5, 0.12, 300, 0.5, "lowpass"); },
};
export function sfx(name) {
  if (!ac || muted) return;
  try { SFX[name]?.(); } catch { /* egal */ }
}

export function setDrone(cfg) {
  if (!ac) return;
  stopDrone();
  const t = ac.currentTime, g = ac.createGain(), f = ac.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = cfg.cutoff; f.Q.value = 2;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cfg.gain, t + 3);
  const oscs = [];
  for (const [mult, det, type] of [[1, 0, "sawtooth"], [1, cfg.detune, "sawtooth"], [1.5, -cfg.detune / 2, "triangle"], [0.5, 0, "sine"]]) {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = cfg.freq * mult; o.detune.value = det * 4;
    o.connect(f); o.start(); oscs.push(o);
  }
  const lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = 0.07; lg.gain.value = cfg.cutoff * 0.4; lfo.connect(lg).connect(f.frequency); lfo.start(); oscs.push(lfo);
  f.connect(g).connect(master);
  droneNodes = { g, oscs };
}
export function stopDrone() {
  if (!droneNodes || !ac) return;
  const { g, oscs } = droneNodes, t = ac.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 1);
  oscs.forEach((o) => o.stop(t + 1.1));
  droneNodes = null;
}
