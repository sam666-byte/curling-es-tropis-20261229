// sound.js — every sound synthesized with WebAudio: stone rumble, the
// granite clack, brush swishes on ice, and a little gamelan-ish chime.
let ctx = null;
let master = null;
let rumble = null;
export let muted = false;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// Looping low rumble while a stone slides; level follows its speed.
export function setRumble(level) {
  if (!ctx || muted) return;
  if (level <= 0.01) {
    if (rumble) { try { rumble.src.stop(); } catch { /* already stopped */ } rumble = null; }
    return;
  }
  if (!rumble) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(1.2);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 240;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    rumble = { src, gain };
  }
  rumble.gain.gain.setTargetAtTime(Math.min(0.22, level), ctx.currentTime, 0.08);
}

export function clack(force) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + Math.min(900, force * 3), t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.min(0.5, 0.12 + force / 500), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.12);
}

export function swish() {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.16);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.1, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

function note(freq, at, dur, gainPeak) {
  const osc = ctx.createOscillator();
  osc.type = 'sine'; osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(gainPeak, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(master);
  osc.start(at); osc.stop(at + dur + 0.05);
}

// Pelog-flavoured chime for scoring, a soft thud for a blank end.
export function scoreChime(points) {
  if (!ctx || muted) return;
  const scale = [523.25, 587.33, 698.46, 783.99, 1046.5];
  const t = ctx.currentTime;
  for (let i = 0; i < Math.max(1, points); i++) note(scale[i % scale.length], t + i * 0.13, 0.7, 0.16);
}
export function blankThud() {
  if (!ctx || muted) return;
  note(196, ctx.currentTime, 0.4, 0.14);
}
export function throwWhoosh() {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.35);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(500, t);
  filter.frequency.exponentialRampToValueAtTime(1500, t + 0.3);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}
