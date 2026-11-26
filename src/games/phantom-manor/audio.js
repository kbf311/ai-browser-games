/* =========================================================
   霧鐘館の怪異 — Procedural Web Audio API Engine
   All BGM & SFX synthesized purely in JavaScript
   ========================================================= */

class ManorAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.volume = 0.65;
    this.currentTrack = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.rainNode = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.42;
    this.bgmGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.72;
    this.sfxGain.connect(this.masterGain);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.16;
    this.ambientGain.connect(this.masterGain);

    this._createNoiseBuffer();
    this._startRainAmbient();
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish filtered noise
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.5;
    }
    this.noiseBuffer = buffer;
  }

  _startRainAmbient() {
    if (!this.ctx || !this.noiseBuffer || this.rainNode) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 0.65;

    src.connect(filter);
    filter.connect(this.ambientGain);
    src.start();
    this.rainNode = src;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  /* ---------- BGM Sequencer ---------- */
  playBGM(track) {
    this.init();
    if (this.currentTrack === track) return;
    this.stopBGM();
    this.currentTrack = track;
    this.bgmStep = 0;

    if (track === 'manor') {
      // Eerie gothic music-box + low cello drone in D minor
      const melody = [
        293.66, 349.23, 440.0, 466.16, 440.0, 349.23, 329.63, 277.18,
        293.66, 349.23, 523.25, 466.16, 440.0, 0, 329.63, 293.66,
      ];
      const bass = [73.42, 0, 0, 0, 69.3, 0, 0, 0, 65.41, 0, 0, 0, 55.0, 0, 73.42, 0];
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const i = this.bgmStep % melody.length;
        const t = this.ctx.currentTime;
        if (melody[i] > 0) {
          this._playMusicBoxNote(melody[i], t, 0.9, 0.14);
        }
        if (bass[i] > 0) {
          this._playPadNote(bass[i], t, 2.3, 0.22);
        }
        this.bgmStep++;
      }, 620);
    } else if (track === 'cellar') {
      // Deep oppressive subterranean drone & irregular metallic drips
      const drones = [55.0, 58.27, 51.91, 49.0];
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const freq = drones[this.bgmStep % drones.length];
        this._playPadNote(freq, t, 2.8, 0.28);
        if (this.bgmStep % 2 === 1) {
          this._playMusicBoxNote(freq * 6.02, t + 0.35, 0.55, 0.08);
        }
        if (this.bgmStep % 3 === 0) {
          this._playHeartbeat(t, 0.25);
        }
        this.bgmStep++;
      }, 900);
    } else if (track === 'danger') {
      // Tense dissonant heartbeat + screeching minor seconds
      const pulse = [110, 116.54, 110, 123.47, 110, 116.54, 146.83, 138.59];
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const f = pulse[this.bgmStep % pulse.length];
        this._playTensionStab(f, t, 0.24, 0.22);
        if (this.bgmStep % 2 === 0) {
          this._playHeartbeat(t, 0.45);
        }
        if (this.bgmStep % 4 === 2) {
          this._playTensionStab(f * 4.05, t + 0.08, 0.18, 0.11);
        }
        this.bgmStep++;
      }, 280);
    } else if (track === 'safe') {
      // Warm melancholic fireplace waltz in F major / D minor
      const notes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 392.0, 329.63, 293.66, 0, 261.63, 293.66];
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const n = notes[this.bgmStep % notes.length];
        if (n > 0) this._playMusicBoxNote(n, t, 1.2, 0.13);
        if (this.bgmStep % 3 === 0) {
          this._playPadNote(146.83, t, 1.9, 0.12);
        }
        this.bgmStep++;
      }, 540);
    } else if (track === 'dawn') {
      // Hopeful sunrise arpeggio (True End)
      const arp = [261.63, 329.63, 392.0, 523.25, 493.88, 392.0, 329.63, 293.66, 349.23, 440.0, 523.25, 659.25];
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const n = arp[this.bgmStep % arp.length];
        this._playMusicBoxNote(n, t, 1.4, 0.18);
        if (this.bgmStep % 4 === 0) {
          this._playPadNote(n / 2, t, 2.2, 0.16);
        }
        this.bgmStep++;
      }, 450);
    }
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.currentTrack = null;
  }

  _playMusicBoxNote(freq, time, dur, gainVal) {
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, time);

    const og = this.ctx.createGain();
    og.gain.setValueAtTime(gainVal * 0.25, time);
    og.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.6);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(g);
    overtone.connect(og);
    og.connect(g);
    g.connect(this.bgmGain);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + dur + 0.05);
    overtone.stop(time + dur + 0.05);
  }

  _playPadNote(freq, time, dur, gainVal) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, time);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);

    osc.start(time);
    osc.stop(time + dur + 0.08);
  }

  _playTensionStab(freq, time, dur, gainVal) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.linearRampToValueAtTime(freq * 0.96, time + dur);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 3, time);
    filter.Q.value = 3;

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  _playHeartbeat(time, vol = 0.4) {
    const beat = (offset, peak) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(68, time + offset);
      osc.frequency.exponentialRampToValueAtTime(34, time + offset + 0.14);
      g.gain.setValueAtTime(0.001, time + offset);
      g.gain.linearRampToValueAtTime(peak, time + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, time + offset + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(time + offset);
      osc.stop(time + offset + 0.2);
    };
    beat(0, vol);
    beat(0.19, vol * 0.65);
  }

  /* ---------- Sound Effects ---------- */
  playSFX(type) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    switch (type) {
      case 'click': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(660, t);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.045);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.06);
        break;
      }
      case 'step': {
        // Two wooden footsteps
        [0, 0.22].forEach((delay, idx) => {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(idx === 0 ? 340 : 290, t + delay);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.32, t + delay);
          g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.12);
          src.connect(filter);
          filter.connect(g);
          g.connect(this.sfxGain);
          src.start(t + delay);
          src.stop(t + delay + 0.14);
        });
        break;
      }
      case 'door': {
        // Creaking heavy manor door
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, t);
        osc.frequency.linearRampToValueAtTime(215, t + 0.22);
        osc.frequency.linearRampToValueAtTime(110, t + 0.48);
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 420;
        f.Q.value = 5;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
        osc.connect(f);
        f.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.55);
        break;
      }
      case 'locked': {
        [0, 0.09].forEach((d) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(135, t + d);
          osc.frequency.exponentialRampToValueAtTime(75, t + d + 0.06);
          g.gain.setValueAtTime(0.18, t + d);
          g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.07);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(t + d);
          osc.stop(t + d + 0.08);
        });
        break;
      }
      case 'unlock': {
        // Metallic tumbler click + chime
        [520, 780, 1046].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t + idx * 0.08);
          g.gain.setValueAtTime(0.24, t + idx * 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.22);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(t + idx * 0.08);
          osc.stop(t + idx * 0.08 + 0.24);
        });
        break;
      }
      case 'item': {
        [440, 554.37, 659.25, 880].forEach((freq, i) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t + i * 0.065);
          g.gain.setValueAtTime(0.2, t + i * 0.065);
          g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.065 + 0.32);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(t + i * 0.065);
          osc.stop(t + i * 0.065 + 0.35);
        });
        break;
      }
      case 'musicbox': {
        const notes = [587.33, 698.46, 880, 783.99, 698.46, 659.25, 587.33, 880];
        notes.forEach((f, i) => {
          this._playMusicBoxNote(f, t + i * 0.24, 0.9, 0.26);
        });
        break;
      }
      case 'fire': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(420, t);
        f.frequency.exponentialRampToValueAtTime(1400, t + 0.35);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.42, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        src.connect(f);
        f.connect(g);
        g.connect(this.sfxGain);
        src.start(t);
        src.stop(t + 0.58);
        break;
      }
      case 'thunder': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(240, t);
        f.frequency.exponentialRampToValueAtTime(65, t + 1.8);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.65, t + 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
        src.connect(f);
        f.connect(g);
        g.connect(this.sfxGain);
        src.start(t);
        src.stop(t + 2.0);
        break;
      }
      case 'scare': {
        // Dissonant phantom shriek
        [233, 246.9, 493.8, 523.2].forEach((f) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, t);
          osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.75);
          g.gain.setValueAtTime(0.18, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(t);
          osc.stop(t + 0.82);
        });
        this._playHeartbeat(t, 0.55);
        break;
      }
      case 'damage': {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.28);
        g.gain.setValueAtTime(0.45, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.32);
        break;
      }
      case 'purify': {
        // Crystalline bell resonance
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t + i * 0.09);
          g.gain.setValueAtTime(0.22, t + i * 0.09);
          g.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.09 + 1.1);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(t + i * 0.09);
          osc.stop(t + i * 0.09 + 1.15);
        });
        break;
      }
      case 'bell': {
        // Ominous tolling manor bell
        [146.83, 293.66, 415.3, 587.33].forEach((f, i) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = i === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.28 / (i + 1), t);
          g.gain.exponentialRampToValueAtTime(0.0005, t + 2.4);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(t);
          osc.stop(t + 2.5);
        });
        break;
      }
      case 'heartbeat': {
        this._playHeartbeat(t, 0.5);
        break;
      }
      case 'whisper': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(1800, t);
        f.frequency.linearRampToValueAtTime(900, t + 0.6);
        f.Q.value = 8;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.32, t + 0.15);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
        src.connect(f);
        f.connect(g);
        g.connect(this.sfxGain);
        src.start(t);
        src.stop(t + 0.72);
        break;
      }
    }
  }
}

window.ManorAudio = ManorAudio;
