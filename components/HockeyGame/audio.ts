let ac: AudioContext | null = null;
let masterGain: GainNode, musicGain: GainNode, sfxGain: GainNode;
let musicPlaying = false;
let musicTimerId: ReturnType<typeof setTimeout> | null = null;
let scheduledUntil = 0;

const BPM = 132;
const STEP = 60 / BPM / 2;
const LOOKAHEAD = 0.4;
const SCHEDULE_INTERVAL = 150;

const BASS = [55, 55, 73.4, 65.4,  55, 55, 73.4, 82.4,
              55, 55, 61.7, 65.4,  55, 55, 82.4, 73.4];
const ARP  = [220, 0, 261.6, 0, 329.6, 0, 392, 329.6,
              220, 0, 293.7, 0, 349.2, 293.7, 440, 0];
const HAT  = [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1];

function init() {
  ac = new (window.AudioContext || (window as any).webkitAudioContext)();
  masterGain = ac.createGain(); masterGain.gain.value = 0.85; masterGain.connect(ac.destination);
  musicGain  = ac.createGain(); musicGain.gain.value  = 0.28; musicGain.connect(masterGain);
  sfxGain    = ac.createGain(); sfxGain.gain.value    = 0.80; sfxGain.connect(masterGain);
}

function resume() { if (ac && ac.state === 'suspended') ac.resume(); }

function makeOsc(type: OscillatorType, freq: number, gain: number, start: number, dur: number, dest: AudioNode) {
  const o = ac!.createOscillator();
  const g = ac!.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, start);
  g.gain.exponentialRampToValueAtTime(0.001, start + dur);
  o.connect(g); g.connect(dest);
  o.start(start); o.stop(start + dur + 0.01);
}

function playHit() {
  if (!ac) return; resume();
  const t = ac.currentTime;
  makeOsc('square',  880, 0.45, t,        0.06, sfxGain);
  makeOsc('square',  440, 0.25, t + 0.02, 0.06, sfxGain);
}

function playWall() {
  if (!ac) return; resume();
  const t = ac.currentTime;
  makeOsc('sawtooth', 300, 0.35, t, 0.04, sfxGain);
  makeOsc('sawtooth', 150, 0.20, t, 0.04, sfxGain);
}

function playGoal() {
  if (!ac) return; resume();
  const t = ac.currentTime;
  [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
    makeOsc('square', f, 0.55, t + i * 0.13, 0.35, sfxGain);
  });
  makeOsc('sine', 80, 0.7, t, 0.5, sfxGain);
}

function playFoul() {
  if (!ac) return; resume();
  const t = ac.currentTime;
  makeOsc('sawtooth', 220, 0.5, t,        0.15, sfxGain);
  makeOsc('sawtooth', 180, 0.4, t + 0.18, 0.15, sfxGain);
}

function scheduleMeasure(t0: number) {
  for (let i = 0; i < 16; i++) {
    const t = t0 + i * STEP;

    if (BASS[i]) {
      const o = ac!.createOscillator();
      const g = ac!.createGain();
      const f = ac!.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 400;
      o.type = 'sawtooth';
      o.frequency.value = BASS[i];
      g.gain.setValueAtTime(0.6, t);
      g.gain.setValueAtTime(0.6, t + STEP * 0.8);
      g.gain.linearRampToValueAtTime(0, t + STEP);
      o.connect(f); f.connect(g); g.connect(musicGain);
      o.start(t); o.stop(t + STEP + 0.01);
    }

    if (ARP[i]) {
      const o = ac!.createOscillator();
      const g = ac!.createGain();
      o.type = 'square';
      o.frequency.value = ARP[i];
      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + STEP * 0.7);
      o.connect(g); g.connect(musicGain);
      o.start(t); o.stop(t + STEP * 0.7 + 0.01);
    }

    if (HAT[i]) {
      const buf = ac!.createBuffer(1, ac!.sampleRate * 0.04, ac!.sampleRate);
      const data = buf.getChannelData(0);
      for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
      const src = ac!.createBufferSource();
      const g   = ac!.createGain();
      const f   = ac!.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 8000;
      src.buffer = buf;
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      src.connect(f); f.connect(g); g.connect(musicGain);
      src.start(t); src.stop(t + 0.05);
    }
  }
}

function scheduleAhead() {
  if (!musicPlaying) return;
  const now = ac!.currentTime;
  while (scheduledUntil < now + LOOKAHEAD) {
    scheduleMeasure(scheduledUntil);
    scheduledUntil += STEP * 16;
  }
  musicTimerId = setTimeout(scheduleAhead, SCHEDULE_INTERVAL);
}

function startMusic() {
  if (musicPlaying || !ac) return;
  resume();
  musicPlaying = true;
  scheduledUntil = ac.currentTime + 0.1;
  scheduleAhead();
}

function stopMusic() {
  musicPlaying = false;
  if (musicTimerId) clearTimeout(musicTimerId);
}

function setMusicVolume(v: number) { if (musicGain) musicGain.gain.value = v; }
function setSfxVolume(v: number)   { if (sfxGain)   sfxGain.gain.value   = v; }

const Audio = { init, resume, startMusic, stopMusic, playHit, playWall, playGoal, playFoul, setMusicVolume, setSfxVolume };
export default Audio;
