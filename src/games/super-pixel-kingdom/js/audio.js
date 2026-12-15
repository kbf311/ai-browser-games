// 8-bit Web Audio API Chiptune Synthesizer (BGM + SFX)

const NOTE_FREQ = {};
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
for (let oct = 1; oct <= 7; oct++) {
  for (let i = 0; i < 12; i++) {
    const midi = (oct + 1) * 12 + i;
    NOTE_FREQ[`${NAMES[i]}${oct}`] = 440 * Math.pow(2, (midi - 69) / 12);
  }
}

const BGM_TRACKS = {
  overworld: {
    tempo: 158,
    lead: [
      'E5', 'E5', null, 'E5', null, 'C5', 'E5', null,
      'G5', null, null, null, 'G4', null, null, null,
      'C5', null, null, 'G4', null, null, 'E4', null,
      null, 'A4', null, 'B4', null, 'A#4', 'A4', null,
      'G4', 'E5', 'G5', 'A5', null, 'F5', 'G5', null,
      'E5', null, 'C5', 'D5', 'B4', null, null, null,
      'C5', null, null, 'G4', null, null, 'E4', null,
      null, 'A4', null, 'B4', null, 'A#4', 'A4', null,
      'G4', 'E5', 'G5', 'A5', null, 'F5', 'G5', null,
      'E5', null, 'C5', 'D5', 'B4', null, null, null,
    ],
    bass: [
      'D3', 'D3', null, 'D3', null, 'D3', 'D3', null,
      'G3', null, null, null, 'G2', null, null, null,
      'G3', null, null, 'E3', null, null, 'C3', null,
      null, 'F3', null, 'G3', null, 'F#3', 'F3', null,
      'E3', 'C4', 'E4', 'F4', null, 'D4', 'E4', null,
      'C4', null, 'A3', 'B3', 'G3', null, null, null,
      'G3', null, null, 'E3', null, null, 'C3', null,
      null, 'F3', null, 'G3', null, 'F#3', 'F3', null,
      'E3', 'C4', 'E4', 'F4', null, 'D4', 'E4', null,
      'C4', null, 'A3', 'B3', 'G3', null, null, null,
    ],
  },
  underground: {
    tempo: 138,
    lead: [
      'C4', 'C5', 'A3', 'A4', 'A#3', 'A#4', null, null,
      null, null, null, null, null, null, null, null,
      'C4', 'C5', 'A3', 'A4', 'A#3', 'A#4', null, null,
      null, null, null, null, null, null, null, null,
      'F3', 'F4', 'D3', 'D4', 'D#3', 'D#4', null, null,
      null, null, null, null, null, null, null, null,
      'F3', 'F4', 'D3', 'D4', 'D#3', 'D#4', null, null,
      'D#4', 'D4', 'C#4', 'C4', 'D#4', 'D4', 'G#3', 'G3',
    ],
    bass: [
      'C2', null, 'A1', null, 'A#1', null, null, null,
      'G1', null, null, null, 'C2', null, null, null,
      'C2', null, 'A1', null, 'A#1', null, null, null,
      'G1', null, null, null, 'C2', null, null, null,
      'F1', null, 'D1', null, 'D#1', null, null, null,
      'C2', null, null, null, 'F1', null, null, null,
      'F1', null, 'D1', null, 'D#1', null, null, null,
      'G1', null, 'G1', null, 'G1', null, 'G1', null,
    ],
  },
  underwater: {
    tempo: 112,
    lead: [
      'E4', null, 'G4', 'C5', null, 'E5', 'D5', null, 'C5', 'B4', null, 'A4',
      'G4', null, 'E4', 'F4', null, 'A4', 'G4', null, null, null, null, null,
      'D4', null, 'F4', 'B4', null, 'D5', 'C5', null, 'B4', 'A4', null, 'G4',
      'E5', null, 'D5', 'C5', null, 'B4', 'C5', null, null, null, null, null,
    ],
    bass: [
      'C3', 'G3', 'E3', 'C3', 'G3', 'E3', 'F3', 'C4', 'A3', 'F3', 'C4', 'A3',
      'C3', 'G3', 'E3', 'F3', 'C4', 'A3', 'C3', 'G3', 'E3', 'C3', 'G3', 'E3',
      'G2', 'D3', 'B2', 'G2', 'D3', 'B2', 'G2', 'D3', 'B2', 'G2', 'D3', 'B2',
      'C3', 'G3', 'E3', 'G2', 'D3', 'B2', 'C3', 'G3', 'E3', 'C3', 'G3', 'E3',
    ],
  },
  castle: {
    tempo: 168,
    lead: [
      'D4', 'C#4', 'D4', 'E4', 'D4', 'C#4', 'D4', 'F4',
      'D4', 'C#4', 'D4', 'E4', 'D4', 'C#4', 'A#3', 'A3',
      'D#4', 'D4', 'D#4', 'F4', 'D#4', 'D4', 'D#4', 'G4',
      'D#4', 'D4', 'D#4', 'F4', 'E4', 'D#4', 'D4', 'C#4',
    ],
    bass: [
      'D2', null, 'A2', null, 'D2', null, 'A2', null,
      'D2', null, 'A2', null, 'A#1', null, 'A1', null,
      'D#2', null, 'A#2', null, 'D#2', null, 'A#2', null,
      'G2', null, 'F2', null, 'E2', null, 'A2', null,
    ],
  },
  star: {
    tempo: 210,
    lead: [
      'C5', 'C5', 'C5', null, 'C5', null, 'C5', 'C5',
      'B4', 'B4', 'B4', null, 'B4', null, 'B4', 'B4',
      'A4', 'A4', 'A4', null, 'A4', null, 'A4', 'A4',
      'G4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'G5',
    ],
    bass: [
      'F3', 'C4', 'F3', 'C4', 'F3', 'C4', 'F3', 'C4',
      'E3', 'B3', 'E3', 'B3', 'E3', 'B3', 'E3', 'B3',
      'D3', 'A3', 'D3', 'A3', 'D3', 'A3', 'D3', 'A3',
      'C3', 'G3', 'C3', 'G3', 'G3', 'D4', 'G3', 'D4',
    ],
  },
  victory: {
    tempo: 132,
    lead: [
      'C5', null, 'E5', null, 'G5', null, 'C6', null,
      'B5', 'A5', 'G5', null, 'A5', null, 'G5', null,
      'F5', null, 'A5', null, 'G5', null, 'E5', null,
      'D5', 'E5', 'F5', 'G5', 'E5', null, 'C5', null,
    ],
    bass: [
      'C3', 'G3', 'E3', 'G3', 'C3', 'G3', 'E3', 'G3',
      'F3', 'C4', 'A3', 'C4', 'C3', 'G3', 'E3', 'G3',
      'D3', 'A3', 'F3', 'A3', 'C3', 'G3', 'E3', 'G3',
      'G2', 'D3', 'B2', 'D3', 'C3', 'G3', 'C3', null,
    ],
  },
};

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmName = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.hurry = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type = 'square', vol = 0.08, delay = 0, slideTo = null) {
    if (this.muted || !this.ctx || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  _noise(dur, vol = 0.09, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playBgm(name, hurry = false) {
    if (this.bgmName === name && this.hurry === hurry && this.bgmTimer) return;
    this.stopBgm();
    const track = BGM_TRACKS[name];
    if (!track) return;
    this.bgmName = name;
    this.hurry = hurry;
    this.bgmStep = 0;
    const tempo = hurry ? track.tempo * 1.28 : track.tempo;
    const stepMs = (60 / tempo / 2) * 1000;
    const tick = () => {
      if (!this.bgmName) return;
      const t = BGM_TRACKS[this.bgmName];
      if (!t) return;
      const idx = this.bgmStep % t.lead.length;
      const lNote = t.lead[idx];
      const bNote = t.bass[idx % t.bass.length];
      if (!this.muted && this.ctx && this.ctx.state === 'running') {
        if (lNote && NOTE_FREQ[lNote]) {
          this._tone(NOTE_FREQ[lNote], (stepMs / 1000) * 0.85, 'square', 0.045);
        }
        if (bNote && NOTE_FREQ[bNote]) {
          this._tone(NOTE_FREQ[bNote], (stepMs / 1000) * 0.9, 'triangle', 0.075);
        }
        if (idx % 4 === 2 && this.bgmName !== 'underwater') {
          this._noise(0.03, 0.02);
        }
      }
      this.bgmStep++;
    };
    tick();
    this.bgmTimer = setInterval(tick, stepMs);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.bgmName = null;
  }

  sfxJump(isBig = false) {
    this._tone(isBig ? 180 : 260, 0.16, 'square', 0.09, 0, isBig ? 520 : 660);
  }

  sfxSwim() {
    this._tone(220, 0.11, 'triangle', 0.1, 0, 440);
  }

  sfxCoin() {
    this._tone(987.77, 0.07, 'square', 0.08, 0);
    this._tone(1318.51, 0.22, 'square', 0.08, 0.065);
  }

  sfxBump() {
    this._tone(130, 0.09, 'triangle', 0.12, 0, 65);
  }

  sfxBreak() {
    this._noise(0.14, 0.12);
    this._tone(200, 0.1, 'square', 0.07, 0, 80);
  }

  sfxPowerAppear() {
    const notes = [330, 392, 494, 587, 659, 784];
    notes.forEach((f, i) => this._tone(f, 0.06, 'square', 0.07, i * 0.045));
  }

  sfxPowerUp() {
    const notes = [392, 494, 587, 659, 784, 988, 1175];
    notes.forEach((f, i) => this._tone(f, 0.07, 'square', 0.08, i * 0.05));
  }

  sfx1Up() {
    const notes = [330, 392, 659, 523, 587, 784];
    notes.forEach((f, i) => this._tone(f, 0.08, 'square', 0.085, i * 0.065));
  }

  sfxStomp() {
    this._tone(420, 0.08, 'square', 0.09, 0, 140);
    this._tone(580, 0.07, 'square', 0.07, 0.04, 760);
  }

  sfxKick() {
    this._tone(240, 0.09, 'sawtooth', 0.09, 0, 520);
  }

  sfxFireball() {
    this._tone(780, 0.07, 'square', 0.07, 0, 260);
  }

  sfxSpring() {
    this._tone(180, 0.24, 'square', 0.09, 0, 880);
  }

  sfxHurt() {
    this._tone(420, 0.08, 'sawtooth', 0.1, 0, 260);
    this._tone(260, 0.12, 'sawtooth', 0.1, 0.08, 130);
  }

  sfxDie() {
    this.stopBgm();
    this._tone(494, 0.12, 'square', 0.09, 0.05);
    this._tone(698, 0.12, 'square', 0.09, 0.18);
    this._tone(698, 0.12, 'square', 0.09, 0.34);
    this._tone(659, 0.12, 'square', 0.09, 0.48);
    this._tone(587, 0.12, 'square', 0.09, 0.62);
    this._tone(523, 0.25, 'square', 0.09, 0.76);
  }

  sfxFlag() {
    this.stopBgm();
    this._tone(660, 0.45, 'square', 0.07, 0, 220);
  }

  sfxStageClear() {
    this.stopBgm();
    const seq = [
      [392, 0.09], [523, 0.09], [659, 0.09], [784, 0.09],
      [1046, 0.12], [1318, 0.18], [1568, 0.24], [1318, 0.26],
    ];
    let t = 0;
    for (const [f, d] of seq) {
      this._tone(f, d, 'square', 0.08, t);
      t += d * 0.9;
    }
  }

  sfxCastleClear() {
    this.stopBgm();
    this._noise(0.35, 0.12);
    const seq = [
      [523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.18],
      [784, 0.1], [1046, 0.35],
    ];
    let t = 0.35;
    for (const [f, d] of seq) {
      this._tone(f, d, 'square', 0.085, t);
      t += d;
    }
  }

  sfxFirework() {
    this._noise(0.18, 0.1);
    this._tone(520, 0.12, 'square', 0.06, 0, 140);
  }

  sfxGameOver() {
    this.stopBgm();
    const seq = [
      [523, 0.16], [392, 0.16], [330, 0.2],
      [440, 0.14], [494, 0.14], [440, 0.16],
      [415, 0.16], [466, 0.16], [392, 0.4],
    ];
    let t = 0.05;
    for (const [f, d] of seq) {
      this._tone(f, d, 'square', 0.085, t);
      t += d * 1.05;
    }
  }
}
