// SOLARIS OVERDRIVE — Procedural Web Audio Synthesizer (BGM & SE Engine)
(() => {
  class SolarisAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.seGain = null;
      this.compressor = null;
      this.noiseBuffer = null;

      this.muted = false;
      this.bgmVolume = 0.65;
      this.seVolume = 0.8;

      this.currentTrack = null;
      this.bgmTimer = null;
      this.stepIndex = 0;
      this.nextNoteTime = 0;

      this.seCooldowns = new Map();
      this.pickupCombo = 0;
      this.pickupComboResetAt = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.seGain = this.ctx.createGain();

      this.bgmGain.connect(this.compressor);
      this.seGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this._applyVolumes();
      this._createNoiseBuffer();
      return true;
    }

    _createNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const len = sr * 1.5;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    _applyVolumes() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1.0, now, 0.02);
      this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.42, now, 0.02);
      this.seGain.gain.setTargetAtTime(this.seVolume * 0.72, now, 0.02);
    }

    setMuted(flag) {
      this.muted = !!flag;
      this._applyVolumes();
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    setBgmVolume(val01) {
      this.bgmVolume = Math.max(0, Math.min(1, val01));
      this._applyVolumes();
    }

    setSeVolume(val01) {
      this.seVolume = Math.max(0, Math.min(1, val01));
      this._applyVolumes();
    }

    _canPlaySe(key, minGapMs) {
      const now = performance.now();
      const last = this.seCooldowns.get(key) || 0;
      if (now - last < minGapMs) return false;
      this.seCooldowns.set(key, now);
      return true;
    }

    _midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    // ==================== BGM SEQUENCER ====================
    _getTracks() {
      // Notes as MIDI numbers, null = rest
      return {
        title: {
          bpm: 118,
          steps: 32,
          bass: [
            45, null, 45, null, 45, null, 52, null,
            41, null, 41, null, 41, null, 48, null,
            43, null, 43, null, 43, null, 50, null,
            40, null, 40, null, 47, null, 44, null,
          ],
          arp: [
            57, 60, 64, 69, 64, 60, 57, 64,
            53, 57, 60, 65, 60, 57, 53, 60,
            55, 59, 62, 67, 62, 59, 55, 62,
            52, 56, 59, 64, 59, 56, 52, 59,
          ],
          lead: [
            76, null, null, 72, 74, null, 76, null,
            81, null, null, 79, 76, null, null, null,
            79, null, 76, null, 74, null, 71, null,
            76, null, null, null, 72, null, 71, null,
          ],
          chords: {
            0: [57, 60, 64],
            8: [53, 57, 60],
            16: [55, 59, 62],
            24: [52, 56, 59],
          },
          drums: {
            kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
            snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
            hat:   [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1],
          },
          leadWave: 'triangle',
          bassWave: 'sawtooth',
          arpWave: 'sine',
        },

        stage1: {
          // ORBITAL SKYWAY: High-energy heroic arcade synth-rock (E minor / G major)
          bpm: 144,
          steps: 32,
          bass: [
            40, 40, 52, 40, 40, 52, 43, 45,
            48, 48, 60, 48, 48, 60, 47, 45,
            43, 43, 55, 43, 43, 55, 45, 47,
            47, 47, 59, 47, 45, 43, 42, 47,
          ],
          arp: [
            64, 67, 71, 76, 71, 67, 64, 71,
            60, 64, 67, 72, 67, 64, 60, 67,
            62, 67, 71, 74, 71, 67, 62, 71,
            59, 63, 66, 71, 66, 63, 71, 75,
          ],
          lead: [
            76, null, 79, 81, 83, null, 79, null,
            84, null, 83, 81, 79, null, 76, null,
            74, null, 79, 83, 86, null, 83, null,
            83, 81, 79, 78, 79, null, 83, null,
          ],
          chords: {
            0: [52, 55, 59],
            8: [48, 52, 55],
            16: [50, 55, 59],
            24: [47, 51, 54],
          },
          drums: {
            kick:  [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0, 1,0,1,0, 1,0,1,0],
            snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,1],
            hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
          },
          leadWave: 'sawtooth',
          bassWave: 'sawtooth',
          arpWave: 'square',
        },

        stage2: {
          // SOLAR FORGE: Driving 152 BPM D-minor industrial FM synth
          bpm: 152,
          steps: 32,
          bass: [
            38, 38, 50, 38, 38, 50, 41, 40,
            34, 34, 46, 34, 34, 46, 36, 38,
            36, 36, 48, 36, 36, 48, 40, 41,
            45, 45, 57, 45, 43, 41, 40, 37,
          ],
          arp: [
            62, 65, 69, 74, 69, 65, 62, 69,
            58, 62, 65, 70, 65, 62, 58, 65,
            60, 64, 67, 72, 67, 64, 60, 67,
            57, 61, 64, 69, 64, 61, 69, 73,
          ],
          lead: [
            74, null, 74, 77, 81, null, 79, 77,
            74, null, 70, null, 74, null, 77, null,
            79, null, 79, 81, 84, null, 81, 79,
            81, null, 76, 79, 77, 76, 73, null,
          ],
          chords: {
            0: [50, 53, 57],
            8: [46, 50, 53],
            16: [48, 52, 55],
            24: [45, 49, 52],
          },
          drums: {
            kick:  [1,0,1,0, 0,0,1,0, 1,0,1,0, 0,1,1,0, 1,0,1,0, 0,0,1,0, 1,1,0,1, 0,1,1,0],
            snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,1],
            hat:   [1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1, 1,1,1,1, 1,1,1,1],
          },
          leadWave: 'square',
          bassWave: 'sawtooth',
          arpWave: 'triangle',
        },

        stage3: {
          // SINGULARITY CITADEL: Climactic 160 BPM F# minor / cosmic anthem
          bpm: 160,
          steps: 32,
          bass: [
            42, 42, 54, 42, 42, 54, 45, 47,
            49, 49, 61, 49, 47, 45, 44, 42,
            38, 38, 50, 38, 40, 40, 52, 40,
            42, 42, 54, 45, 49, 49, 47, 44,
          ],
          arp: [
            66, 69, 73, 78, 73, 69, 66, 73,
            61, 65, 68, 73, 68, 65, 61, 68,
            62, 66, 69, 74, 64, 68, 71, 76,
            66, 69, 73, 78, 81, 78, 73, 69,
          ],
          lead: [
            78, null, 81, 83, 85, null, 81, 78,
            80, null, 83, 85, 88, null, 85, null,
            86, null, 85, 83, 81, null, 83, 85,
            85, 83, 81, 78, 80, null, 85, null,
          ],
          chords: {
            0: [54, 57, 61],
            8: [49, 53, 56],
            16: [50, 54, 57],
            20: [52, 56, 59],
            24: [54, 57, 61],
          },
          drums: {
            kick:  [1,0,1,0, 1,0,1,0, 1,0,0,1, 1,0,1,0, 1,0,1,0, 1,0,1,0, 1,1,1,0, 1,1,1,0],
            snare: [0,0,0,0, 1,0,0,0, 0,0,1,0, 1,0,0,1, 0,0,0,0, 1,0,0,0, 0,0,0,1, 1,0,1,1],
            hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
          },
          leadWave: 'sawtooth',
          bassWave: 'sawtooth',
          arpWave: 'square',
        },

        boss: {
          // BOSS BATTLE: Ferocious 170 BPM chromatic/Phrygian shredder!
          bpm: 170,
          steps: 32,
          bass: [
            40, 40, 41, 40, 40, 43, 40, 41,
            40, 40, 41, 40, 47, 46, 45, 43,
            41, 41, 43, 41, 41, 45, 41, 43,
            47, 47, 48, 47, 45, 43, 41, 39,
          ],
          arp: [
            64, 65, 68, 71, 76, 71, 68, 65,
            64, 67, 71, 76, 79, 76, 71, 67,
            65, 69, 72, 77, 81, 77, 72, 69,
            71, 75, 78, 83, 78, 75, 71, 68,
          ],
          lead: [
            76, 77, 76, null, 79, 76, 83, null,
            84, 83, 81, 79, 77, 76, 74, null,
            77, 81, 84, null, 83, 81, 79, 77,
            83, null, 87, null, 88, 87, 83, 79,
          ],
          chords: {
            0: [52, 53, 59],
            8: [52, 55, 59],
            16: [53, 57, 60],
            24: [59, 63, 66],
          },
          drums: {
            kick:  [1,1,0,1, 0,1,1,0, 1,1,0,1, 0,1,1,0, 1,1,0,1, 0,1,1,0, 1,1,1,1, 0,1,1,1],
            snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,0, 0,0,0,0, 1,0,0,1, 0,0,1,0, 1,1,1,1],
            hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
          },
          leadWave: 'sawtooth',
          bassWave: 'sawtooth',
          arpWave: 'square',
        },
      };
    }

    playBgm(trackName) {
      if (!this.init()) return;
      if (this.currentTrack === trackName && this.bgmTimer) return;
      this.stopBgm();
      const tracks = this._getTracks();
      if (!tracks[trackName]) return;

      this.currentTrack = trackName;
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.06;

      const scheduleAhead = 0.14;
      const tick = () => {
        if (!this.ctx || !this.currentTrack) return;
        const tr = tracks[this.currentTrack];
        const stepDur = 60 / tr.bpm / 4; // 16th note
        while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
          this._scheduleStep(tr, this.stepIndex, this.nextNoteTime, stepDur);
          this.nextNoteTime += stepDur;
          this.stepIndex = (this.stepIndex + 1) % tr.steps;
        }
      };

      this.bgmTimer = setInterval(tick, 32);
    }

    stopBgm() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      this.currentTrack = null;
    }

    _scheduleStep(tr, idx, time, dur) {
      // Bass
      const bNote = tr.bass[idx];
      if (bNote != null) {
        this._bgmNote(this._midiToFreq(bNote), time, dur * 0.9, tr.bassWave, 0.24, 900);
      }
      // Arp
      const aNote = tr.arp[idx];
      if (aNote != null) {
        this._bgmNote(this._midiToFreq(aNote), time, dur * 0.65, tr.arpWave, 0.085, 2200);
      }
      // Lead
      const lNote = tr.lead[idx];
      if (lNote != null) {
        this._bgmLead(this._midiToFreq(lNote), time, dur * 1.75, tr.leadWave, 0.14);
      }
      // Pad Chords
      const chord = tr.chords && tr.chords[idx];
      if (chord) {
        chord.forEach((m) => {
          this._bgmPad(this._midiToFreq(m), time, dur * 7.6, 0.048);
        });
      }
      // Drums
      if (tr.drums.kick[idx]) this._bgmKick(time);
      if (tr.drums.snare[idx]) this._bgmSnare(time);
      if (tr.drums.hat[idx]) this._bgmHat(time, idx % 2 === 0 ? 0.05 : 0.03);
    }

    _bgmNote(freq, time, dur, wave, gainVal, filterFreq) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(180, filterFreq * 0.35), time + dur);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(gainVal, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    _bgmLead(freq, time, dur, wave, gainVal) {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc1.type = wave;
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.005, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, time);
      filter.Q.value = 3;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(gainVal, time + 0.015);
      g.gain.setValueAtTime(gainVal * 0.72, time + dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.02);
      osc2.stop(time + dur + 0.02);
    }

    _bgmPad(freq, time, dur, gainVal) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(gainVal, time + 0.09);
      g.gain.setValueAtTime(gainVal * 0.8, time + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }

    _bgmKick(time) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.11);
      g.gain.setValueAtTime(0.42, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + 0.15);
    }

    _bgmSnare(time) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, time);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.bgmGain);
      src.start(time);
      src.stop(time + 0.13);

      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, time);
      osc.frequency.exponentialRampToValueAtTime(110, time + 0.06);
      og.gain.setValueAtTime(0.16, time);
      og.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
      osc.connect(og);
      og.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + 0.08);
    }

    _bgmHat(time, vol) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(7500, time);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.bgmGain);
      src.start(time);
      src.stop(time + 0.05);
    }

    // ==================== SOUND EFFECTS ====================
    playShot(weaponType) {
      if (!this.init()) return;
      const gap = weaponType === 'laser' ? 75 : weaponType === 'drone' ? 80 : 52;
      if (!this._canPlaySe('shot_' + weaponType, gap)) return;
      const t = this.ctx.currentTime;

      if (weaponType === 'vulcan') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const base = 760 + Math.random() * 140;
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(210, t + 0.055);
        g.gain.setValueAtTime(0.13, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.065);
      } else if (weaponType === 'laser') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1150 + Math.random() * 120, t);
        osc.frequency.exponentialRampToValueAtTime(340, t + 0.09);
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(1600, t);
        g.gain.setValueAtTime(0.15, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
        osc.connect(f);
        f.connect(g);
        g.connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.1);
      } else {
        // drone pulse
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(980 + Math.random() * 160, t);
        osc.frequency.exponentialRampToValueAtTime(420, t + 0.07);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.08);
      }
    }

    playMissile() {
      if (!this.init() || !this._canPlaySe('missile', 110)) return;
      const t = this.ctx.currentTime;
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1200, t);
        bp.frequency.exponentialRampToValueAtTime(3200, t + 0.11);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.seGain);
        src.start(t);
        src.stop(t + 0.13);
      }
    }

    playHit(critical = false) {
      if (!this.init() || !this._canPlaySe('hit', 36)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = critical ? 'square' : 'triangle';
      const f0 = critical ? 1320 : 520;
      osc.frequency.setValueAtTime(f0 + Math.random() * 140, t);
      osc.frequency.exponentialRampToValueAtTime(critical ? 680 : 190, t + 0.045);
      g.gain.setValueAtTime(critical ? 0.13 : 0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(t);
      osc.stop(t + 0.055);
    }

    playExplosion(size = 'small') {
      if (!this.init()) return;
      const gap = size === 'small' ? 45 : size === 'medium' ? 70 : 120;
      if (!this._canPlaySe('exp_' + size, gap)) return;
      const t = this.ctx.currentTime;
      const dur = size === 'huge' ? 0.95 : size === 'large' ? 0.55 : size === 'medium' ? 0.32 : 0.18;
      const vol = size === 'huge' ? 0.55 : size === 'large' ? 0.42 : size === 'medium' ? 0.28 : 0.19;

      // Noise burst
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(size === 'huge' ? 1400 : 2200, t);
        lp.frequency.exponentialRampToValueAtTime(110, t + dur);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(lp);
        lp.connect(g);
        g.connect(this.seGain);
        src.start(t);
        src.stop(t + dur + 0.02);
      }

      // Sub punch
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(size === 'huge' ? 120 : 150, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + dur * 0.85);
      og.gain.setValueAtTime(vol * 0.95, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.9);
      osc.connect(og);
      og.connect(this.seGain);
      osc.start(t);
      osc.stop(t + dur);
    }

    playPhaseDash() {
      if (!this.init() || !this._canPlaySe('dash', 100)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(1280, t + 0.13);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(t);
      osc.stop(t + 0.17);
    }

    playPhaseParry() {
      if (!this.init() || !this._canPlaySe('parry', 80)) return;
      const t = this.ctx.currentTime;
      // Shimmering crystalline triad
      [880, 1108.73, 1318.5, 1760].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + i * 0.022;
        osc.frequency.setValueAtTime(freq, st);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.08, st + 0.22);
        g.gain.setValueAtTime(0.18, st);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.26);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(st);
        osc.stop(st + 0.28);
      });
    }

    playGraze() {
      if (!this.init() || !this._canPlaySe('graze', 42)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1850 + Math.random() * 450, t);
      osc.frequency.exponentialRampToValueAtTime(2800, t + 0.045);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(t);
      osc.stop(t + 0.055);
    }

    playWaveCannon() {
      if (!this.init()) return;
      const t = this.ctx.currentTime;
      // Massive beam roar + harmonic sweep
      [110, 220, 440, 880].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx < 2 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f * 0.8, t);
        osc.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.14);
        osc.frequency.exponentialRampToValueAtTime(f * 0.9, t + 1.15);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.18 / (idx * 0.4 + 1), t + 0.06);
        g.gain.setValueAtTime(0.14 / (idx * 0.4 + 1), t + 0.85);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(t);
        osc.stop(t + 1.28);
      });
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(900, t);
        bp.frequency.exponentialRampToValueAtTime(2400, t + 0.3);
        bp.frequency.exponentialRampToValueAtTime(450, t + 1.2);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.22);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.seGain);
        src.start(t);
        src.stop(t + 1.25);
      }
    }

    playPickup(kind = 'gem') {
      if (!this.init()) return;
      const t = this.ctx.currentTime;
      if (kind === 'gem') {
        if (!this._canPlaySe('gem', 35)) return;
        const now = performance.now();
        if (now > this.pickupComboResetAt) this.pickupCombo = 0;
        this.pickupComboResetAt = now + 450;
        const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
        const freq = scale[Math.min(scale.length - 1, this.pickupCombo)];
        this.pickupCombo = Math.min(scale.length - 1, this.pickupCombo + 1);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.08);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.1);
      } else if (kind === 'power') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'square';
          const st = t + i * 0.045;
          osc.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.14, st);
          g.gain.exponentialRampToValueAtTime(0.0001, st + 0.14);
          osc.connect(g);
          g.connect(this.seGain);
          osc.start(st);
          osc.stop(st + 0.15);
        });
      } else {
        // shield / repair
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          const st = t + i * 0.055;
          osc.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.18, st);
          g.gain.exponentialRampToValueAtTime(0.0001, st + 0.2);
          osc.connect(g);
          g.connect(this.seGain);
          osc.start(st);
          osc.stop(st + 0.22);
        });
      }
    }

    playWeaponSwitch() {
      if (!this.init()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.setValueAtTime(960, t + 0.04);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(t);
      osc.stop(t + 0.11);
    }

    playPlayerDamage() {
      if (!this.init()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.32);
      g.gain.setValueAtTime(0.38, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(t);
      osc.stop(t + 0.36);
      this.playExplosion('medium');
    }

    playBossWarning() {
      if (!this.init()) return;
      const t = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const st = t + i * 0.52;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, st);
        osc.frequency.linearRampToValueAtTime(680, st + 0.22);
        osc.frequency.linearRampToValueAtTime(360, st + 0.42);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1600, st);
        g.gain.setValueAtTime(0.001, st);
        g.gain.linearRampToValueAtTime(0.24, st + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.44);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.seGain);
        osc.start(st);
        osc.stop(st + 0.46);
      }
    }

    playBossLaser() {
      if (!this.init() || !this._canPlaySe('boss_laser', 350)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.12);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.55);
      g.gain.setValueAtTime(0.26, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(t);
      osc.stop(t + 0.6);
    }

    playStageClear() {
      if (!this.init()) return;
      this.stopBgm();
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
      const times = [0, 0.11, 0.22, 0.34, 0.52, 0.64, 0.78];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        const st = t + times[i];
        const dur = i === notes.length - 1 ? 0.65 : 0.16;
        osc.frequency.setValueAtTime(f, st);
        g.gain.setValueAtTime(0.22, st);
        g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(st);
        osc.stop(st + dur + 0.02);
      });
    }

    playGameOver() {
      if (!this.init()) return;
      this.stopBgm();
      const t = this.ctx.currentTime;
      const notes = [440, 415.3, 392, 349.23, 329.63];
      notes.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        const st = t + i * 0.17;
        const dur = i === notes.length - 1 ? 0.65 : 0.18;
        osc.frequency.setValueAtTime(f, st);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1100, st);
        g.gain.setValueAtTime(0.18, st);
        g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.seGain);
        osc.start(st);
        osc.stop(st + dur + 0.02);
      });
    }

    playUiSelect() {
      if (!this.init()) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(840, t);
      osc.frequency.exponentialRampToValueAtTime(1260, t + 0.06);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  window.SolarisAudio = new SolarisAudioEngine();
})();
