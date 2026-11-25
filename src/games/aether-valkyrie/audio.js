// Web Audio API Synthesizer & Sequencer for AETHER VALKYRIE
(() => {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.seGain = null;
      this.compressor = null;
      this.noiseBuffer = null;

      this.muted = false;
      this.volume = 0.7;

      this.currentTrack = null;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.schedulerTimer = null;

      this.lastShotAt = 0;
      this.lastHitAt = 0;
      this.lastGrazeAt = 0;
      this.lastPickupAt = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.15;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.44;

      this.seGain = this.ctx.createGain();
      this.seGain.gain.value = 0.72;

      this.bgmGain.connect(this.compressor);
      this.seGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(1.5);
    }

    createNoiseBuffer(seconds) {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * seconds);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, val));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.02
        );
      }
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.02
        );
      }
    }

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    // --- BGM Sequencer ---
    startBgm(trackName) {
      this.init();
      if (!this.ctx) return;
      if (this.currentTrack === trackName && this.schedulerTimer) return;

      this.currentTrack = trackName;
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.05;

      if (!this.schedulerTimer) {
        this.schedulerTimer = setInterval(() => this.scheduleLoop(), 25);
      }
    }

    stopBgm() {
      this.currentTrack = null;
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
    }

    getTrackData(name) {
      // 16th-note patterns (32 steps = 2 bars)
      const tracks = {
        title: {
          bpm: 114,
          bass: [
            40, 0, 40, 0, 47, 0, 40, 0, 43, 0, 43, 0, 47, 0, 43, 0,
            45, 0, 45, 0, 52, 0, 45, 0, 43, 0, 47, 0, 50, 0, 47, 0,
          ],
          lead: [
            64, 0, 71, 0, 76, 0, 71, 0, 67, 0, 74, 0, 79, 0, 74, 0,
            69, 0, 76, 0, 81, 0, 76, 0, 67, 0, 71, 0, 74, 0, 79, 0,
          ],
          pad: [52, 55, 59, 64],
          kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
          snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
          hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        },
        stage1: {
          bpm: 146,
          // E minor energetic synthwave/shmup
          bass: [
            40, 40, 52, 40, 40, 52, 40, 40, 43, 43, 55, 43, 43, 55, 43, 43,
            45, 45, 57, 45, 45, 57, 45, 45, 47, 47, 59, 47, 50, 50, 47, 45,
          ],
          lead: [
            76, 0, 79, 0, 83, 0, 79, 76, 74, 0, 76, 79, 83, 0, 79, 0,
            81, 0, 79, 76, 74, 0, 71, 0, 74, 76, 79, 0, 83, 0, 86, 0,
          ],
          arp: [
            64, 67, 71, 76, 64, 67, 71, 76, 67, 71, 74, 79, 67, 71, 74, 79,
            69, 72, 76, 81, 69, 72, 76, 81, 71, 74, 78, 83, 74, 78, 81, 86,
          ],
          kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
          snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
          hat: [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
        },
        stage2: {
          bpm: 152,
          // F# minor driving cyber trance
          bass: [
            42, 42, 54, 42, 42, 54, 42, 42, 45, 45, 57, 45, 45, 57, 45, 45,
            47, 47, 59, 47, 47, 59, 47, 47, 49, 49, 61, 49, 47, 45, 44, 42,
          ],
          lead: [
            78, 0, 81, 0, 85, 0, 81, 78, 76, 0, 78, 81, 85, 0, 88, 0,
            83, 0, 81, 78, 76, 0, 73, 0, 76, 78, 81, 83, 85, 0, 88, 0,
          ],
          arp: [
            66, 69, 73, 78, 66, 69, 73, 78, 69, 73, 76, 81, 69, 73, 76, 81,
            71, 74, 78, 83, 71, 74, 78, 83, 73, 77, 80, 85, 73, 77, 80, 85,
          ],
          kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1],
          snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
          hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        },
        stage3: {
          bpm: 158,
          // D minor climax
          bass: [
            38, 38, 50, 38, 38, 50, 38, 38, 41, 41, 53, 41, 41, 53, 41, 41,
            43, 43, 55, 43, 43, 55, 43, 43, 45, 45, 57, 45, 48, 48, 46, 45,
          ],
          lead: [
            74, 0, 77, 81, 86, 0, 84, 81, 79, 0, 77, 74, 72, 0, 74, 0,
            77, 0, 81, 84, 86, 0, 89, 86, 84, 81, 79, 77, 81, 0, 86, 0,
          ],
          arp: [
            62, 65, 69, 74, 62, 65, 69, 74, 65, 69, 72, 77, 65, 69, 72, 77,
            67, 70, 74, 79, 67, 70, 74, 79, 69, 73, 76, 81, 69, 73, 76, 81,
          ],
          kick: [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0],
          snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0],
          hat: [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
        },
        boss: {
          bpm: 166,
          // High-speed frantic boss battle
          bass: [
            37, 37, 49, 37, 37, 49, 37, 49, 40, 40, 52, 40, 40, 52, 40, 52,
            42, 42, 54, 42, 42, 54, 42, 54, 44, 44, 56, 44, 47, 44, 42, 40,
          ],
          lead: [
            73, 76, 80, 73, 85, 0, 84, 80, 76, 80, 83, 76, 88, 0, 85, 83,
            78, 81, 85, 78, 90, 0, 88, 85, 80, 83, 87, 80, 92, 0, 88, 87,
          ],
          arp: [
            61, 64, 68, 73, 61, 64, 68, 73, 64, 68, 71, 76, 64, 68, 71, 76,
            66, 69, 73, 78, 66, 69, 73, 78, 68, 72, 75, 80, 68, 72, 75, 80,
          ],
          kick: [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1],
          snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
          hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        },
      };
      return tracks[name] || tracks.stage1;
    }

    scheduleLoop() {
      if (!this.ctx || !this.currentTrack) return;
      const track = this.getTrackData(this.currentTrack);
      const stepDur = 60 / track.bpm / 4; // 16th note

      while (this.nextNoteTime < this.ctx.currentTime + 0.12) {
        this.playStep(track, this.stepIndex, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 32;
      }
    }

    playStep(track, step, t, stepDur) {
      const drumStep = step % 16;

      if (track.kick && track.kick[drumStep]) {
        this.trigKick(t);
      }
      if (track.snare && track.snare[drumStep]) {
        this.trigSnare(t);
      }
      if (track.hat && track.hat[drumStep]) {
        this.trigHat(t, drumStep % 4 === 2 ? 0.08 : 0.04);
      }

      const bassNote = track.bass && track.bass[step];
      if (bassNote) {
        this.trigBass(t, this.midiToFreq(bassNote), stepDur * 0.9);
      }

      const arpNote = track.arp && track.arp[step];
      if (arpNote) {
        this.trigArp(t, this.midiToFreq(arpNote), stepDur * 0.75);
      }

      const leadNote = track.lead && track.lead[step];
      if (leadNote) {
        this.trigLead(t, this.midiToFreq(leadNote), stepDur * 1.4);
      }

      if (track.pad && step % 16 === 0) {
        for (const n of track.pad) {
          this.trigPad(t, this.midiToFreq(n), stepDur * 15);
        }
      }
    }

    trigKick(t) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.11);
      g.gain.setValueAtTime(0.55, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + 0.14);
    }

    trigSnare(t) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1100;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      src.start(t);
      src.stop(t + 0.13);
    }

    trigHat(t, amp) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 6500;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      src.start(t);
      src.stop(t + 0.045);
    }

    trigBass(t, freq, dur) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, t);
      filter.frequency.exponentialRampToValueAtTime(220, t + dur);
      g.gain.setValueAtTime(0.26, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }

    trigArp(t, freq, dur) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }

    trigLead(t, freq, dur) {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.005, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, t);
      filter.frequency.exponentialRampToValueAtTime(950, t + dur);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(g);
      g.connect(this.bgmGain);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + dur + 0.02);
      osc2.stop(t + dur + 0.02);
    }

    trigPad(t, freq, dur) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.4);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }

    // --- Sound Effects (SE) ---
    playShot(focused) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastShotAt < 0.055) return;
      this.lastShotAt = now;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = focused ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(focused ? 980 : 760, now);
      osc.frequency.exponentialRampToValueAtTime(focused ? 310 : 210, now + 0.055);
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    playHit() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastHitAt < 0.035) return;
      this.lastHitAt = now;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(420 + Math.random() * 120, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.03);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.04);
    }

    playExplosion(size = 'small') {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      const dur = size === 'boss' ? 1.15 : size === 'medium' ? 0.42 : 0.18;
      const amp = size === 'boss' ? 0.55 : size === 'medium' ? 0.32 : 0.18;
      const cutoff = size === 'boss' ? 1200 : size === 'medium' ? 1600 : 2200;

      // Noise burst
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.seGain);
      src.start(now);
      src.stop(now + dur + 0.02);

      // Sub drop
      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(size === 'boss' ? 130 : 170, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + dur * 0.85);
      sg.gain.setValueAtTime(amp * 0.9, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
      sub.connect(sg);
      sg.connect(this.seGain);
      sub.start(now);
      sub.stop(now + dur);
    }

    playGraze() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastGrazeAt < 0.04) return;
      this.lastGrazeAt = now;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1600 + Math.random() * 600, now);
      osc.frequency.exponentialRampToValueAtTime(2800, now + 0.04);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    playPickup(type = 'gem') {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (type === 'gem' && now - this.lastPickupAt < 0.03) return;
      if (type === 'gem') this.lastPickupAt = now;

      const notes =
        type === 'power'
          ? [523.25, 659.25, 783.99, 1046.5]
          : type === 'bomb'
          ? [440, 554.37, 659.25, 880]
          : type === 'life'
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
          : [987.77, 1318.5];

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = type === 'gem' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(type === 'gem' ? 0.08 : 0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    }

    playBurst() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      // Sweeping hyper chord + noise
      [220, 330, 440, 660].forEach((f) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 0.5, now);
        osc.frequency.exponentialRampToValueAtTime(f * 2.2, now + 0.55);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(now);
        osc.stop(now + 0.68);
      });

      this.playExplosion('boss');
    }

    playWarning() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.36;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(660, t);
        osc.frequency.linearRampToValueAtTime(420, t + 0.28);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.32);
      }
    }

    playPlayerHit() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.45);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.5);
      this.playExplosion('medium');
    }

    playStageClear() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.51, 987.77, 1046.51];
      notes.forEach((f, i) => {
        const t = now + i * 0.09;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(g);
        g.connect(this.seGain);
        osc.start(t);
        osc.stop(t + 0.35);
      });
    }

    playPhaseBreak() {
      if (!this.ctx || this.muted) return;
      this.playExplosion('medium');
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.25);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(this.seGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  window.AetherAudio = new SoundEngine();
})();
