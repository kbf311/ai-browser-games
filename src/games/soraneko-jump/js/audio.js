// A small original score for the eight islands. No samples or network access.
(() => {
  "use strict";

  const major = [0, 2, 4, 5, 7, 9, 11];
  const dorian = [0, 2, 3, 5, 7, 9, 10];
  const minor = [0, 2, 3, 5, 7, 8, 10];
  const harmonic = [0, 2, 3, 5, 7, 8, 11];

  // Each bar starts with its chord root, followed by eight scale degrees.
  // 1 = tonic, 8 = upper tonic, a = upper third, . = rest, - = tie.
  function tune(key, scale, bpm, swing, voice, bass, measures) {
    const bars = measures.trim().split(/\s+/);
    return { key, scale, bpm, swing, voice, bass, bars };
  }
  const worlds = [
    // Windmills
    tune(60, major, 134, .08, "chip", "1..5.1.5", `
      13.5-6.53 44.68-6.4 22.4-6-4. 55-2.3.45
      13.568-53 66-8.a-98 59-7.56-7 18---5...
      46-4.6898 3a--.8.75 26.42-4.6 55-7.9-75`),
    // Ferns
    tune(62, dorian, 115, .17, "flute", "1..51.5.", `
      11.35-.31 74.2-4.67 46--.4654 15--.3.2.
      11.35-.58 49.8-6.45 72.47-6.4 13-1--...
      35-7.5.37 48-6.54.6 79-7.6797 15---3.2.`),
    // Sunstone
    tune(62, harmonic, 122, 0, "reed", "1.8..55.", `
      15-65.3.1 64.68-.65 57-87.5.4 13--.23.5
      68.6-5.34 49-86.4.2 55.7-9875 18--.1...
      6a--9.8.6 59.7-5.67 48-6.4564 55-..7.65`),
    // Tides
    tune(65, major, 111, .19, "pluck", "1..5..51", `
      1.35.6-53 45.4.68-6 2.24.6-42 53.2.5-..
      1.35.8-53 6.6-8.6-3 54.2.5797 18--.3.5.
      4.68.9-86 3.57.8-75 2.46.8-64 55.2.5-..`),
    // Starlight
    tune(62, major, 96, 0, "bell", "1...5...", `
      18--.5.3. 59---7.5. 6a--.8.6. 46---.45.
      35--.7.8. 29---8.6. 57-5.2.7. 18----...
      46.8.b-98 3a-.7.5.. 26.8.9-86 57---5...`),
    // Dusk
    tune(64, minor, 126, .04, "flute", "1.5.8.5.", `
      68-6.3568 79--.7.54 15-3.1235 35--.3.57
      68-6.5689 7b--.a.97 18-5.3.25 11----...
      35-7.9.75 46-4.8.64 75.47-9.7 58.75-2..`),
    // Thunderheads
    tune(61, dorian, 148, 0, "chip", "1.581.58", `
      11.135-.8 77.74-2.4 46.648-64 15..53135
      18.85-.3. 79.97-5.4 46.648-9. 18---5.3.
      35.579-75 48.864-6. 79.749-7. 55-2.5-7.`),
    // Moonrise
    tune(60, harmonic, 127, 0, "reed", "1.5.1.58", `
      18-3.5-78 69.86-3.6 49-4.6-89 57--.5.47
      1a-5.8-9a 6b.a8-6.3 54-7.9-75 18----.5.
      48-6.4.68 57-5.2.57 68.65.368 59-7.5-7.`),
  ];
  const guard = tune(60, harmonic, 156, 0, "reed", "1158185.", `
    11.15-3.5 66.68-653 44.46-2.4 55-72.5.7
    18.85-3.5 68.86-3.6 57.59-75. 18--.5.31
    46.48-64. 57.59-75. 68.6a-86. 59.795.75`);
  const form = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 4, 5, 6, 7];
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);

  let context, output, noise, waves;
  let enabled = true, paused = false, unlocked = false, celebrating = false;
  let song = worlds[0], boss = false, step = 0, next = 0, timer = null;
  const voices = new Map();

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      context = new Audio();
    } catch {
      return;
    }
    output = context.createGain();
    output.gain.value = .82;
    output.connect(context.destination);
    // Limit the number of harmonics so that even the highest notes stay soft.
    const wave = partials => context.createPeriodicWave(
      new Float32Array(partials.length), new Float32Array(partials)
    );
    waves = {
      chip: wave([0, 1, 0, .3, 0, .15, 0, .07, 0, .03]),
      flute: wave([0, 1, .12, .07, .01]),
      reed: wave([0, 1, .48, .21, 0, -.12, -.1, -.04]),
      pluck: wave([0, 1, .24, 0, .18, .07]),
      bell: wave([0, 1, 0, .24, 0, 0, 0, .11]),
    };
    noise = context.createBuffer(1, Math.floor(context.sampleRate * .25), context.sampleRate);
    const data = noise.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < data.length; ++i) {
      const sample = Math.random() - .5;
      data[i] = sample - previous;
      previous = sample;
    }
  }

  // Each source has a short attack and a click-free release. Retain only live
  // voices so we can also cancel notes scheduled ahead of a pause or stage cut.
  function tone(time, wave, frequency, length, volume, glide, sustain = false) {
    const hiss = wave === "noise";
    const source = hiss ? context.createBufferSource() : context.createOscillator();
    if (hiss) {
      source.buffer = noise;
    } else {
      if (waves[wave]) source.setPeriodicWave(waves[wave]);
      else source.type = wave;
      source.frequency.setValueAtTime(frequency, time);
      if (glide) source.frequency.exponentialRampToValueAtTime(glide, time + length);
    }
    const envelope = context.createGain();
    const gain = envelope.gain;
    gain.setValueAtTime(0, time);
    gain.linearRampToValueAtTime(volume, time + (hiss ? .001 : .005));
    if (sustain) gain.linearRampToValueAtTime(volume * .64, time + length * .73);
    gain.exponentialRampToValueAtTime(.0001, time + length);
    source.connect(envelope);
    envelope.connect(output);
    voices.set(source, gain);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
      voices.delete(source);
    };
    source.start(time);
    source.stop(time + length + .002);
  }

  function hush() {
    if (!context) return;
    const now = context.currentTime;
    for (const [source, gain] of voices) {
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
      else {
        const value = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(value, now);
      }
      gain.linearRampToValueAtTime(0, now + .015);
      source.stop(now + .016);
    }
    voices.clear();
  }

  function pitch(degree) {
    const i = degree - 1;
    return hz(song.key + 12 * Math.floor(i / 7) + song.scale[((i % 7) + 7) % 7]);
  }

  function beat(time) {
    const eighth = 30 / song.bpm;
    const part = Math.floor(step / 8) % form.length;
    const bar = song.bars[form[part]];
    const i = step % 8;
    const swing = i % 2 ? -song.swing : song.swing;
    const root = Number(bar[0]);
    const note = parseInt(bar[i + 1], 16);
    if (Number.isFinite(note)) {
      let span = 1;
      while (bar[i + 1 + span] === "-") ++span;
      const length = eighth * (span + (span % 2 ? swing : 0));
      const soft = song.voice === "bell" || song.voice === "pluck";
      tone(time, song.voice, pitch(note), length * (soft ? 1.26 : .89),
        soft ? .102 : .067, null, !soft);
      if (part >= 8 && span > 1) {
        tone(time + eighth * 1.5, "sine", pitch(note), eighth * 1.3, .032);
      }
    }
    const bass = Number(song.bass[i]);
    if (bass) tone(time, "triangle", pitch(root + bass - 15), eighth * 1.3, .086, null, true);
    if (boss || i % 2 || song.voice === "bell") {
      const interval = [0, 2, 4, 7, 4, 2, 7, 4][i];
      tone(time, "pluck", pitch(root + interval - 7), eighth * 1.5, .044);
    }
    if (song.voice !== "bell") {
      if (!i || i === 4 || (boss && i === 3)) tone(time, "sine", 155, .115, .095, 46);
      if (i === 2 || i === 6) {
        tone(time, "noise", 0, .095, .039);
        tone(time, "sine", 225, .075, .034, 144);
      } else if (i % 2) tone(time, "noise", 0, .042, .018);
    }
    step++;
    next += eighth * (1 + swing);
  }

  function schedule() {
    const now = context.currentTime;
    // Never catch up with a burst of old notes after a slow frame.
    if (next < now) next = now + .01;
    while (next < now + .12) beat(next);
  }

  function audible() {
    return context && enabled && !document.hidden;
  }

  function sync() {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
    hush();
    if (!audible() || paused || celebrating) return;
    next = context.currentTime + .025;
    schedule();
    timer = window.setInterval(schedule, 45);
  }

  function unlock() {
    unlocked = true;
    if (!enabled) return;
    if (!context) init();
    if (!context) return;
    if (context.state === "suspended" || context.state === "interrupted") {
      context.resume().catch(() => {});
    }
    if (timer === null && !paused && !celebrating) sync();
  }

  function setStage(index) {
    index = Math.max(0, Math.min(31, index | 0));
    const world = worlds[Math.floor(index / 4)];
    boss = index % 4 === 3;
    song = boss ? { ...guard, key: world.key, bpm: 144 + Math.floor(index / 4) * 4,
      voice: index === 31 ? "reed" : world.voice === "bell" ? "flute" : "chip" } : world;
    step = 0;
    celebrating = false;
    sync();
  }

  function play(key) {
    const win = key === "clear" || key === "finish";
    if (win) {
      celebrating = true;
      sync();
    }
    if (!audible() || (paused && !win && key !== "select")) return;
    const now = context.currentTime + .004;
    const fx = (wave, freq, duration, gain, to, offset = 0) =>
      tone(now + offset, wave, freq, duration, gain, to, true);
    function chime(notes, spacing, length, gain = .15) {
      notes.forEach((note, i) => tone(now + spacing * i, "bell", hz(note), length, gain));
    }
    switch (key) {
      case "jump":
        fx("chip", 305, .119, .095, 790);
        fx("sine", 590, .081, .065, 1050, .055);
        break;
      case "coin": chime([83, 88], .045, .24); break;
      case "stomp":
        fx("triangle", 395, .093, .17, 74);
        tone(now, "noise", 0, .07, .06);
        break;
      case "hit":
        fx("reed", 245, .176, .128, 67);
        fx("chip", 370, .132, .085, 133, .045);
        tone(now, "noise", 0, .125, .096);
        break;
      case "fall":
        fx("flute", 620, .38, .117, 83);
        fx("chip", 467, .32, .048, 64, .065);
        break;
      case "block":
        fx("pluck", 240, .08, .12, 134);
        tone(now, "noise", 0, .036, .082);
        break;
      case "heart": chime([72, 76, 79, 84], .066, .29); break;
      case "checkpoint": chime([67, 74, 79, 83, 86], .079, .32); break;
      case "select": chime([76, 81], .034, .121, .12); break;
      case "bossHit":
        fx("reed", 185, .226, .155, 49);
        fx("chip", 261, .154, .107, 73, .065);
        tone(now, "noise", 0, .192, .106);
        break;
      case "dash":
        tone(now, "noise", 0, .129, .116);
        fx("sine", 875, .104, .094, 221);
        break;
      case "spring":
        fx("chip", 201, .084, .125, 545);
        fx("flute", 417, .169, .127, 1340, .065);
        break;
      case "clear":
      case "finish": {
        const final = key === "finish";
        const notes = final ? [67, 72, 76, 79, 84, 83, 79, 76, 77, 81, 84, 86, 88]
          : [72, 76, 79, 81, 79, 84];
        chime(notes, .111, .48, .18);
        const end = now + .111 * (notes.length - 1);
        [48, 55, 64, 72].forEach(note => tone(end, "flute", hz(note), final ? 1.6 : .85, .085));
        break;
      }
    }
  }

  document.addEventListener("visibilitychange", sync);
  window.GameAudio = {
    unlock, play, setStage,
    setEnabled(on) {
      if (enabled === !!on) return;
      enabled = !!on;
      if (enabled && unlocked) unlock();
      else sync();
    },
    setPaused(on) {
      if (paused === !!on) return;
      paused = !!on;
      if (!celebrating) sync();
    },
  };
})();
