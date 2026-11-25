// SOLARIS OVERDRIVE — Widescreen Hyper Arcade Horizontal SHMUP Engine
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;   // 960
  const H = canvas.height;  // 540
  const audio = window.SolarisAudio;

  // HUD DOM refs
  const hudScore = document.getElementById('hudScore');
  const hudHiScore = document.getElementById('hudHiScore');
  const hudMult = document.getElementById('hudMult');
  const hudGraze = document.getElementById('hudGraze');
  const hudChainBar = document.getElementById('hudChainBar');
  const hudOverdriveBar = document.getElementById('hudOverdriveBar');
  const hudOverdrivePct = document.getElementById('hudOverdrivePct');
  const hudStage = document.getElementById('hudStage');
  const hudStageName = document.getElementById('hudStageName');
  const hudPowerLv = document.getElementById('hudPowerLv');
  const hudShieldPips = document.getElementById('hudShieldPips');
  const wpillVulcan = document.getElementById('wpillVulcan');
  const wpillLaser = document.getElementById('wpillLaser');
  const wpillDrone = document.getElementById('wpillDrone');

  const muteBtn = document.getElementById('muteBtn');
  const bgmSlider = document.getElementById('bgmSlider');
  const seSlider = document.getElementById('seSlider');
  const pauseBtn = document.getElementById('pauseBtn');
  const btnMobileDash = document.getElementById('btnMobileDash');
  const btnMobileWeapon = document.getElementById('btnMobileWeapon');
  const btnMobileCannon = document.getElementById('btnMobileCannon');

  const STORAGE_KEY = 'solaris_overdrive_hiscore_v1';
  let hiScore = Number(localStorage.getItem(STORAGE_KEY) || 0);

  // Difficulties
  const DIFFS = [
    { key: 'CADET', label: 'CADET', desc: 'シールド6・敵弾ゆるやか', shield: 6, bSpd: 0.82, fire: 0.82, hp: 0.85, mult: 1.0, color: '#34d399' },
    { key: 'ACE', label: 'ACE', desc: '標準アーケード・やりごたえ重視', shield: 5, bSpd: 1.0, fire: 1.0, hp: 1.0, mult: 1.4, color: '#38bdf8' },
    { key: 'NIGHTMARE', label: 'NIGHTMARE', desc: '超高密度弾幕・スコア×2.2', shield: 4, bSpd: 1.22, fire: 1.28, hp: 1.22, mult: 2.2, color: '#f43f5e' },
  ];
  let diffIdx = 1; // default ACE

  // Weapon defs
  const WEAPONS = [
    { id: 'vulcan', name: 'VULCAN', jp: '拡散バルカン', color: '#38bdf8' },
    { id: 'laser',  name: 'RAIL-LASER', jp: '貫通レーザー', color: '#fbbf24' },
    { id: 'drone',  name: 'ORBITAL', jp: '追尾ドローン', color: '#c084fc' },
  ];

  // Stages
  const STAGES = [
    {
      id: 1,
      name: 'ORBITAL SKYWAY',
      jp: '軌道都市スカイウェイ',
      bgm: 'stage1',
      bgTop: '#03081a',
      bgMid: '#071738',
      bgBot: '#091f48',
      accent: '#38bdf8',
      accent2: '#f43f5e',
      bossName: 'HYPERION-01',
      bossTitle: 'AEGIS DREADNOUGHT',
      midBossName: 'VALKYRIE WING',
    },
    {
      id: 2,
      name: 'SOLAR FORGE',
      jp: '太陽炉ダイソン・リング',
      bgm: 'stage2',
      bgTop: '#160509',
      bgMid: '#2a0b10',
      bgBot: '#3f120b',
      accent: '#fb923c',
      accent2: '#fbbf24',
      bossName: 'HELIOS-02',
      bossTitle: 'SOLAR LEVIATHAN',
      midBossName: 'IGNIS CRUISER',
    },
    {
      id: 3,
      name: 'SINGULARITY CITADEL',
      jp: '星界要塞シンギュラリティ',
      bgm: 'stage3',
      bgTop: '#070316',
      bgMid: '#150830',
      bgBot: '#210c46',
      accent: '#c084fc',
      accent2: '#22d3ee',
      bossName: 'OMEGA-SOLARIS',
      bossTitle: 'ASTRAL EMPEROR',
      midBossName: 'CHRONO WARDEN',
    },
  ];

  // Intermission Upgrades
  const UPGRADES = [
    {
      id: 'shield',
      key: '1',
      title: 'SHIELD OVERCHARGE',
      jp: 'シールド修復＆拡張',
      desc: 'シールドを2回復 (最大時は上限+1)',
      color: '#34d399',
    },
    {
      id: 'damage',
      key: '2',
      title: 'REACTOR AMPLIFIER',
      jp: '武装出力ブースト',
      desc: '全武装の威力+22% & 武器LV+1',
      color: '#fbbf24',
    },
    {
      id: 'chrono',
      key: '3',
      title: 'CHRONO CAPACITOR',
      jp: '位相エンジン強化',
      desc: 'ダッシュ短縮 & オーバードライブ蓄積+35%',
      color: '#c084fc',
    },
  ];

  // Utility
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Input
  const keys = new Set();
  let pointerActive = false;
  let pointerX = 160;
  let pointerY = H / 2;
  let autoFire = true;

  // Global Game State
  // TITLE | PLAYING | PAUSED | UPGRADE | VICTORY | GAME_OVER
  let state = 'TITLE';
  let timeNow = 0;
  let score = 0;
  let stageIdx = 0;
  let stageTime = 0;
  let waveIndex = 0;
  let multiplier = 1.0;
  let chainTimer = 0;
  let grazeCount = 0;
  let parryCount = 0;
  let killsCount = 0;
  let maxMultReached = 1.0;
  let noMissStage = true;

  // Screen FX
  let shakeTime = 0;
  let shakeMag = 0;
  let flashAlpha = 0;
  let flashColor = '#ffffff';
  let rgbSplitTimer = 0;
  let hitstopTimer = 0;
  let slowMoTimer = 0;
  let warningTimer = 0;
  let bannerText = '';
  let bannerSub = '';
  let bannerTimer = 0;
  let bossDefeatSeq = 0;
  let stageClearStats = null;
  let upgradeHoverIdx = -1;

  // Entities
  let player = null;
  let pBullets = [];
  let eBullets = [];
  let enemies = [];
  let boss = null;
  let beams = [];        // Enemy telegraph & active lasers
  let particles = [];
  let shockwaves = [];
  let afterimages = [];
  let items = [];
  let popups = [];

  // Background layers
  let stars = [];
  let skyline = [];
  let embers = [];
  let monoliths = [];
  let bgScroll = 0;

  // Clickable UI regions on canvas
  let uiRects = [];

  function initBg() {
    stars = [];
    for (let i = 0; i < 120; i++) {
      const layer = i < 65 ? 1 : i < 100 ? 2 : 3;
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        layer,
        speed: layer === 1 ? 45 : layer === 2 ? 120 : 260,
        size: layer === 1 ? 1.1 : layer === 2 ? 1.8 : 2.5,
        alpha: layer === 1 ? 0.35 : layer === 2 ? 0.65 : 0.95,
      });
    }
    skyline = [];
    let sx = 0;
    while (sx < W + 240) {
      const bw = rand(36, 92);
      const bh = rand(65, 195);
      skyline.push({ x: sx, w: bw, h: bh, lit: Math.random() < 0.7 });
      sx += bw + rand(4, 18);
    }
    embers = [];
    for (let i = 0; i < 45; i++) {
      embers.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: rand(-140, -60),
        vy: rand(-55, -15),
        r: rand(1.2, 3.4),
        alpha: rand(0.35, 0.9),
      });
    }
    monoliths = [];
    for (let i = 0; i < 14; i++) {
      monoliths.push({
        x: i * 95 + rand(0, 30),
        y: rand(40, H - 40),
        w: rand(22, 48),
        h: rand(80, 210),
        speed: rand(55, 95),
        phase: rand(0, Math.PI * 2),
      });
    }
  }

  function createPlayer() {
    const diff = DIFFS[diffIdx];
    return {
      x: 140,
      y: H / 2,
      vx: 0,
      vy: 0,
      bank: 0,           // visual tilt (-1..1)
      hitboxR: 4.5,
      grazeR: 28,
      weaponIdx: 0,      // 0: vulcan, 1: laser, 2: drone
      powerLv: 1,        // 1..5
      powerExp: 0,
      damageMult: 1.0,
      dashCdMult: 1.0,
      odChargeMult: 1.0,
      shield: diff.shield,
      maxShield: diff.shield,
      invuln: 1.5,
      fireCd: 0,
      missileCd: 0,
      dashTimer: 0,      // >0 while phase dashing
      dashCd: 0,
      dashDirX: 1,
      dashDirY: 0,
      overdrive: 40,     // 0..100
      waveCannonTimer: 0,
      waveCannonPower: 1,
      trailHistory: [],
      drones: [
        { x: 110, y: H / 2 - 36, angle: 0 },
        { x: 110, y: H / 2 + 36, angle: 0 },
        { x: 85,  y: H / 2 - 60, angle: 0 },
        { x: 85,  y: H / 2 + 60, angle: 0 },
      ],
    };
  }

  // ==================== EFFECTS HELPERS ====================
  function addShake(mag, dur) {
    if (mag >= shakeMag || dur > shakeTime) {
      shakeMag = Math.max(shakeMag, mag);
      shakeTime = Math.max(shakeTime, dur);
    }
  }

  function addFlash(color, alpha = 0.4) {
    flashColor = color;
    flashAlpha = Math.max(flashAlpha, alpha);
  }

  function addShockwave(x, y, maxR, color, width = 4, dur = 0.38) {
    if (shockwaves.length > 35) shockwaves.shift();
    shockwaves.push({ x, y, r: 6, maxR, color, width, life: dur, maxLife: dur });
  }

  function addPopup(x, y, text, color = '#ffffff', size = 14) {
    if (popups.length > 36) popups.shift();
    popups.push({ x, y, vy: -48, text, color, size, life: 0.9, maxLife: 0.9 });
  }

  function spawnParticles(x, y, count, color, opts = {}) {
    const budget = 320;
    const actual = Math.min(count, Math.max(4, budget - particles.length));
    for (let i = 0; i < actual; i++) {
      const ang = opts.angle != null
        ? opts.angle + rand(-(opts.spread || 0.5), opts.spread || 0.5)
        : Math.random() * Math.PI * 2;
      const spd = rand(opts.minSpd || 40, opts.maxSpd || 240);
      particles.push({
        x: x + rand(-4, 4),
        y: y + rand(-4, 4),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: rand(opts.minR || 1.5, opts.maxR || 4.2),
        color: Array.isArray(color) ? color[i % color.length] : color,
        life: rand(opts.minLife || 0.22, opts.maxLife || 0.58),
        maxLife: 0.58,
        drag: opts.drag || 0.94,
        shape: opts.shape || 'circle',
      });
      particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
  }

  function spawnExplosion(x, y, size = 'small', accentColor = '#fb923c') {
    const palette = ['#ffffff', '#fef08a', accentColor, '#f43f5e'];
    if (size === 'small') {
      spawnParticles(x, y, 16, palette, { minSpd: 50, maxSpd: 210, maxR: 3.6, maxLife: 0.42 });
      addShockwave(x, y, 38, accentColor, 2.5, 0.24);
      audio.playExplosion('small');
    } else if (size === 'medium') {
      spawnParticles(x, y, 30, palette, { minSpd: 60, maxSpd: 290, maxR: 5.2, maxLife: 0.58 });
      spawnParticles(x, y, 10, '#ffffff', { minSpd: 140, maxSpd: 360, maxR: 2.2, shape: 'spark', maxLife: 0.45 });
      addShockwave(x, y, 74, accentColor, 4, 0.34);
      addShake(6, 0.2);
      audio.playExplosion('medium');
    } else if (size === 'large') {
      spawnParticles(x, y, 52, palette, { minSpd: 80, maxSpd: 390, maxR: 6.5, maxLife: 0.78 });
      spawnParticles(x, y, 18, '#fef08a', { minSpd: 180, maxSpd: 460, maxR: 2.5, shape: 'spark', maxLife: 0.6 });
      addShockwave(x, y, 130, '#fef08a', 6, 0.46);
      addShockwave(x, y, 90, accentColor, 3.5, 0.35);
      addShake(12, 0.35);
      addFlash(accentColor, 0.25);
      rgbSplitTimer = 0.22;
      hitstopTimer = Math.max(hitstopTimer, 0.045);
      audio.playExplosion('large');
    } else {
      // huge
      spawnParticles(x, y, 80, palette, { minSpd: 90, maxSpd: 490, maxR: 8, maxLife: 1.05 });
      spawnParticles(x, y, 26, '#ffffff', { minSpd: 220, maxSpd: 560, maxR: 3, shape: 'spark', maxLife: 0.85 });
      addShockwave(x, y, 240, '#ffffff', 8, 0.65);
      addShockwave(x, y, 175, accentColor, 5, 0.52);
      addShake(18, 0.55);
      addFlash('#ffffff', 0.55);
      rgbSplitTimer = 0.35;
      audio.playExplosion('huge');
    }
  }

  function addScore(basePts, popupX, popupY, label) {
    const diff = DIFFS[diffIdx];
    const gained = Math.round(basePts * multiplier * diff.mult);
    score += gained;
    if (score > hiScore) {
      hiScore = score;
      localStorage.setItem(STORAGE_KEY, String(hiScore));
    }
    if (popupX != null && label) {
      addPopup(popupX, popupY, `${label} +${gained.toLocaleString()}`, '#fef08a', 13);
    }
    return gained;
  }

  function boostChain(amount = 0.12) {
    multiplier = clamp(multiplier + amount, 1.0, 16.0);
    if (multiplier > maxMultReached) maxMultReached = multiplier;
    chainTimer = 4.2;
  }

  function cancelBulletsInRadius(cx, cy, radius, convertToGems = true) {
    let count = 0;
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      if (radius === Infinity || dist2(cx, cy, b.x, b.y) <= radius * radius) {
        if (convertToGems) {
          spawnItem(b.x, b.y, 'gem', true);
          spawnParticles(b.x, b.y, 5, ['#fef08a', '#38bdf8'], { minSpd: 40, maxSpd: 140, maxR: 2.6, maxLife: 0.3 });
        }
        eBullets.splice(i, 1);
        count++;
      }
    }
    return count;
  }

  // ==================== ITEMS ====================
  function spawnItem(x, y, type = 'gem', autoMagnet = false) {
    if (items.length > 120) return;
    items.push({
      x,
      y,
      vx: rand(-50, 45),
      vy: rand(-75, 75),
      type, // 'gem' | 'power' | 'shield' | 'od'
      autoMagnet,
      age: 0,
    });
  }

  // ==================== STAGE WAVE SCRIPTS ====================
  function buildStageWaves(sIdx) {
    // Returns array of { t, spawn: () => void }
    const w = [];
    const add = (t, fn) => w.push({ t, fn });

    if (sIdx === 0) {
      // STAGE 1: ORBITAL SKYWAY
      add(1.5, () => spawnFormation('scout_sine', 5, 140));
      add(4.5, () => spawnFormation('scout_sine', 5, 390));
      add(7.8, () => { spawnEnemy('striker', W + 30, 150); spawnEnemy('striker', W + 65, 390); });
      add(11.0, () => { spawnEnemy('carrier', W + 40, H / 2); spawnFormation('scout_line', 4, 120); });
      add(15.2, () => { spawnEnemy('turret', W + 40, 145); spawnEnemy('turret', W + 40, 395); });
      add(18.5, () => { spawnEnemy('laser_sniper', W + 35, 130); spawnEnemy('laser_sniper', W + 35, 410); spawnFormation('kamikaze_pack', 4, H / 2); });
      add(23.5, () => spawnMidBoss(0));
      add(34.5, () => { spawnFormation('scout_sine', 6, 170); spawnFormation('scout_sine', 6, 370); });
      add(38.0, () => { spawnEnemy('carrier', W + 40, 180); spawnEnemy('carrier', W + 40, 360); });
      add(42.0, () => { spawnEnemy('turret', W + 40, H / 2); spawnEnemy('laser_sniper', W + 30, 110); spawnEnemy('laser_sniper', W + 30, 430); });
      add(45.5, () => { spawnFormation('kamikaze_pack', 5, 220); spawnEnemy('striker', W + 40, 160); spawnEnemy('striker', W + 40, 380); });
      add(50.0, () => triggerBossWarning(0));
    } else if (sIdx === 1) {
      // STAGE 2: SOLAR FORGE
      add(1.4, () => { spawnFormation('scout_sine', 6, 130); spawnFormation('scout_sine', 6, 410); });
      add(4.8, () => { spawnEnemy('laser_sniper', W + 35, 140); spawnEnemy('laser_sniper', W + 35, 270); spawnEnemy('laser_sniper', W + 35, 400); });
      add(8.2, () => { spawnEnemy('turret', W + 40, 140); spawnEnemy('turret', W + 40, 400); spawnEnemy('carrier', W + 60, 270); });
      add(12.5, () => { spawnFormation('kamikaze_pack', 6, 160); spawnEnemy('striker', W + 30, 110); spawnEnemy('striker', W + 30, 430); });
      add(16.8, () => { spawnEnemy('striker', W + 30, 190); spawnEnemy('striker', W + 30, 350); spawnEnemy('turret', W + 50, 270); });
      add(21.5, () => spawnMidBoss(1));
      add(33.5, () => { spawnEnemy('carrier', W + 40, 150); spawnEnemy('carrier', W + 40, 390); spawnFormation('kamikaze_pack', 5, 270); });
      add(38.0, () => { spawnEnemy('laser_sniper', W + 35, 100); spawnEnemy('laser_sniper', W + 35, 210); spawnEnemy('laser_sniper', W + 35, 330); spawnEnemy('laser_sniper', W + 35, 440); });
      add(43.0, () => { spawnEnemy('turret', W + 40, 150); spawnEnemy('turret', W + 40, 390); spawnFormation('scout_sine', 7, 270); });
      add(49.5, () => triggerBossWarning(1));
    } else {
      // STAGE 3: SINGULARITY CITADEL
      add(1.2, () => { spawnFormation('kamikaze_pack', 5, 140); spawnFormation('kamikaze_pack', 5, 400); });
      add(4.8, () => { spawnEnemy('turret', W + 40, 130); spawnEnemy('turret', W + 40, 270); spawnEnemy('turret', W + 40, 410); });
      add(9.0, () => { spawnEnemy('laser_sniper', W + 35, 110); spawnEnemy('laser_sniper', W + 35, 430); spawnEnemy('carrier', W + 55, 270); });
      add(13.5, () => { spawnEnemy('striker', W + 30, 140); spawnEnemy('striker', W + 30, 270); spawnEnemy('striker', W + 30, 400); spawnFormation('scout_sine', 6, 200); });
      add(18.5, () => { spawnEnemy('carrier', W + 40, 170); spawnEnemy('carrier', W + 40, 370); spawnEnemy('laser_sniper', W + 40, 270); });
      add(23.0, () => spawnMidBoss(2));
      add(35.5, () => { spawnFormation('scout_sine', 7, 135); spawnFormation('scout_sine', 7, 405); spawnEnemy('turret', W + 50, 270); });
      add(40.0, () => { spawnEnemy('laser_sniper', W + 35, 120); spawnEnemy('laser_sniper', W + 35, 270); spawnEnemy('laser_sniper', W + 35, 420); spawnFormation('kamikaze_pack', 6, 270); });
      add(45.0, () => { spawnEnemy('striker', W + 35, 140); spawnEnemy('striker', W + 35, 400); spawnEnemy('carrier', W + 45, 270); });
      add(51.0, () => triggerBossWarning(2));
    }
    return w;
  }
  let currentWaves = [];

  function spawnFormation(kind, count, baseY) {
    if (kind === 'scout_sine') {
      for (let i = 0; i < count; i++) {
        spawnEnemy('scout', W + 30 + i * 52, baseY, { phase: i * 0.55, amp: 58 });
      }
    } else if (kind === 'scout_line') {
      for (let i = 0; i < count; i++) {
        spawnEnemy('scout', W + 30 + i * 48, baseY + i * 55, { phase: 0, amp: 18 });
      }
    } else if (kind === 'kamikaze_pack') {
      for (let i = 0; i < count; i++) {
        spawnEnemy('kamikaze', W + 30 + i * 44, clamp(baseY + (i - count / 2) * 56, 65, H - 65));
      }
    }
  }

  function spawnEnemy(type, x, y, extra = {}) {
    const diff = DIFFS[diffIdx];
    const stageScale = 1 + stageIdx * 0.28;
    const base = {
      type,
      x,
      y,
      baseY: y,
      vx: -160,
      vy: 0,
      r: 18,
      hp: 30,
      maxHp: 30,
      score: 600,
      age: 0,
      fireCd: rand(0.7, 1.4),
      hitFlash: 0,
      color: '#38bdf8',
      ...extra,
    };

    if (type === 'scout') {
      base.hp = Math.round(26 * diff.hp * stageScale);
      base.vx = -215;
      base.r = 16;
      base.score = 450;
      base.color = '#38bdf8';
    } else if (type === 'striker') {
      base.hp = Math.round(85 * diff.hp * stageScale);
      base.vx = -125;
      base.r = 22;
      base.score = 1200;
      base.color = '#fb7185';
      base.fireCd = 0.9;
    } else if (type === 'turret') {
      base.hp = Math.round(150 * diff.hp * stageScale);
      base.vx = -95;
      base.r = 26;
      base.score = 2200;
      base.color = '#fbbf24';
      base.stopX = rand(650, 810);
      base.fireCd = 1.1;
    } else if (type === 'kamikaze') {
      base.hp = Math.round(34 * diff.hp * stageScale);
      base.vx = -130;
      base.r = 15;
      base.score = 700;
      base.color = '#f43f5e';
      base.locked = false;
    } else if (type === 'carrier') {
      base.hp = Math.round(210 * diff.hp * stageScale);
      base.vx = -72;
      base.r = 32;
      base.score = 3200;
      base.color = '#34d399';
      base.guaranteedDrop = 'power';
      base.fireCd = 1.4;
    } else if (type === 'laser_sniper') {
      base.hp = Math.round(90 * diff.hp * stageScale);
      base.vx = -140;
      base.r = 20;
      base.score = 1650;
      base.color = '#c084fc';
      base.stopX = rand(760, 860);
      base.fireCd = 1.1;
    }

    base.maxHp = base.hp;
    enemies.push(base);
  }

  function spawnMidBoss(sIdx) {
    const diff = DIFFS[diffIdx];
    const hp = Math.round((680 + sIdx * 260) * diff.hp);
    const st = STAGES[sIdx];
    bannerText = 'ALERT: MID-BOSS';
    bannerSub = st.midBossName;
    bannerTimer = 2.1;
    audio.playUiSelect();
    enemies.push({
      type: 'midboss',
      sIdx,
      name: st.midBossName,
      x: W + 80,
      y: H / 2,
      baseY: H / 2,
      vx: -110,
      vy: 0,
      stopX: 740,
      r: 44,
      hp,
      maxHp: hp,
      score: 12000,
      age: 0,
      fireCd: 1.0,
      patternIdx: 0,
      hitFlash: 0,
      color: st.accent,
      guaranteedDrop: 'power',
    });
  }

  function triggerBossWarning(sIdx) {
    warningTimer = 2.6;
    audio.playBossWarning();
    audio.stopBgm();
    bannerText = 'WARNING!!';
    bannerSub = `${STAGES[sIdx].bossName} — ${STAGES[sIdx].bossTitle}`;
    bannerTimer = 2.6;
  }

  function spawnBoss(sIdx) {
    const diff = DIFFS[diffIdx];
    const st = STAGES[sIdx];
    const coreHp = Math.round((1850 + sIdx * 650) * diff.hp);
    const partHp = Math.round((520 + sIdx * 210) * diff.hp);

    boss = {
      sIdx,
      name: st.bossName,
      title: st.bossTitle,
      x: W + 160,
      y: H / 2,
      targetX: 745,
      targetY: H / 2,
      r: 56,
      hp: coreHp,
      maxHp: coreHp,
      phase: 1,
      entering: true,
      age: 0,
      attackTimer: 1.4,
      subTimer: 0.8,
      attackIdx: 0,
      hitFlash: 0,
      color: st.accent,
      accent2: st.accent2,
      parts: [
        { id: 'top', ox: -18, oy: -82, r: 28, hp: partHp, maxHp: partHp, alive: true, hitFlash: 0, fireCd: 1.2 },
        { id: 'bot', ox: -18, oy: 82,  r: 28, hp: partHp, maxHp: partHp, alive: true, hitFlash: 0, fireCd: 1.6 },
      ],
    };
    audio.playBgm('boss');
  }

  // ==================== BULLET SPAWNERS ====================
  function fireEnemyBullet(x, y, vx, vy, opts = {}) {
    const diff = DIFFS[diffIdx];
    eBullets.push({
      x,
      y,
      vx: vx * diff.bSpd,
      vy: vy * diff.bSpd,
      r: opts.r || 5.5,
      color: opts.color || '#f43f5e',
      coreColor: opts.coreColor || '#ffffff',
      shape: opts.shape || 'orb', // 'orb' | 'needle' | 'diamond'
      grazed: false,
      age: 0,
      splitAt: opts.splitAt || 0,
    });
  }

  function fireAimedSpread(x, y, count, spreadRad, speed, opts = {}) {
    const baseAng = Math.atan2(player.y - y, player.x - x);
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i / (count - 1) - 0.5) * spreadRad;
      const a = baseAng + offset;
      fireEnemyBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, opts);
    }
  }

  function fireRing(x, y, count, speed, startAngle = 0, opts = {}) {
    for (let i = 0; i < count; i++) {
      const a = startAngle + (i / count) * Math.PI * 2;
      fireEnemyBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, opts);
    }
  }

  function spawnTelegraphBeam(x, y, angle, width, chargeDur, activeDur, color, owner = null, ownerOy = 0) {
    beams.push({
      x,
      y,
      angle,
      width,
      timer: 0,
      chargeDur,
      activeDur,
      color,
      owner,
      ownerOy,
      firedSound: false,
    });
  }

  // ==================== PLAYER WEAPONS & SKILLS ====================
  function switchWeapon(idx) {
    if (!player) return;
    const next = ((idx % 3) + 3) % 3;
    if (player.weaponIdx !== next) {
      player.weaponIdx = next;
      audio.playWeaponSwitch();
      addPopup(player.x, player.y - 26, WEAPONS[next].name, WEAPONS[next].color, 13);
      updateHudDOM();
    }
  }

  function firePlayerWeapons(dt) {
    if (player.waveCannonTimer > 0) return; // Wave cannon overrides primary fire
    player.fireCd -= dt;
    player.missileCd -= dt;
    const lv = player.powerLv;
    const dmgScale = player.damageMult * (1 + (lv - 1) * 0.14);

    if (player.fireCd <= 0) {
      const wType = WEAPONS[player.weaponIdx].id;
      if (wType === 'vulcan') {
        player.fireCd = 0.088;
        audio.playShot('vulcan');
        const streams = lv >= 4 ? 5 : lv >= 2 ? 3 : 2;
        const spread = lv >= 4 ? 0.34 : lv >= 2 ? 0.22 : 0.06;
        for (let i = 0; i < streams; i++) {
          const ang = streams === 1 ? 0 : (i / (streams - 1) - 0.5) * spread;
          const oy = streams === 2 ? (i === 0 ? -7 : 7) : 0;
          pBullets.push({
            x: player.x + 22,
            y: player.y + oy,
            vx: Math.cos(ang) * 920,
            vy: Math.sin(ang) * 920,
            r: 5,
            dmg: 11.5 * dmgScale,
            color: '#38bdf8',
            kind: 'vulcan',
            pierce: 0,
          });
        }
        // Muzzle flash sparks
        spawnParticles(player.x + 24, player.y, 2, ['#e0f2fe', '#38bdf8'], { angle: 0, spread: 0.5, minSpd: 60, maxSpd: 140, maxR: 2.2, maxLife: 0.12 });

        // Homing micro-missiles at Lv.3+
        if (lv >= 3 && player.missileCd <= 0) {
          player.missileCd = lv >= 5 ? 0.34 : 0.48;
          audio.playMissile();
          [-1, 1].forEach((dir) => {
            pBullets.push({
              x: player.x + 6,
              y: player.y + dir * 16,
              vx: 260,
              vy: dir * 170,
              r: 6,
              dmg: 24 * dmgScale,
              color: '#fbbf24',
              kind: 'missile',
              pierce: 0,
              age: 0,
            });
          });
        }
      } else if (wType === 'laser') {
        player.fireCd = 0.125;
        audio.playShot('laser');
        const beamCount = lv >= 4 ? 3 : lv >= 2 ? 2 : 1;
        for (let i = 0; i < beamCount; i++) {
          const oy = beamCount === 1 ? 0 : beamCount === 2 ? (i === 0 ? -9 : 9) : (i - 1) * 13;
          pBullets.push({
            x: player.x + 28,
            y: player.y + oy,
            vx: 1320,
            vy: 0,
            r: lv >= 5 ? 9 : 7,
            len: 46 + lv * 6,
            dmg: (beamCount === 1 ? 26 : 16.5) * dmgScale,
            color: '#fbbf24',
            kind: 'laser',
            pierce: 3 + lv,
            hitIds: new Set(),
          });
        }
      } else {
        // ORBITAL DRONES
        player.fireCd = 0.115;
        audio.playShot('drone');
        // Core twin pulse
        [-6, 6].forEach((oy) => {
          pBullets.push({
            x: player.x + 20,
            y: player.y + oy,
            vx: 880,
            vy: 0,
            r: 5,
            dmg: 10.5 * dmgScale,
            color: '#e879f9',
            kind: 'vulcan',
            pierce: 0,
          });
        });
        // Active drones (2 at lv1, 3 at lv3, 4 at lv5)
        const activeDrones = lv >= 5 ? 4 : lv >= 3 ? 3 : 2;
        for (let i = 0; i < activeDrones; i++) {
          const d = player.drones[i];
          const target = findNearestTarget(d.x, d.y);
          let ang = 0;
          if (target) {
            const desired = Math.atan2(target.y - d.y, target.x - d.x);
            // Clamp lock-on angle slightly so it looks crisp
            ang = clamp(desired, -0.95, 0.95);
          }
          d.angle = ang;
          pBullets.push({
            x: d.x + Math.cos(ang) * 12,
            y: d.y + Math.sin(ang) * 12,
            vx: Math.cos(ang) * 960,
            vy: Math.sin(ang) * 960,
            r: 5.5,
            dmg: 12.5 * dmgScale,
            color: '#c084fc',
            kind: 'drone_bolt',
            pierce: 0,
          });
        }
      }
    }
  }

  function triggerPhaseDash() {
    if (!player || state !== 'PLAYING' || player.dashCd > 0) return;
    let dx = 0;
    let dy = 0;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (dx === 0 && dy === 0) dx = 1;
    const len = Math.hypot(dx, dy) || 1;
    player.dashDirX = dx / len;
    player.dashDirY = dy / len;
    player.dashTimer = 0.23;
    player.dashCd = 1.15 * player.dashCdMult;
    player.invuln = Math.max(player.invuln, 0.28);

    audio.playPhaseDash();
    addShockwave(player.x, player.y, 64, '#38bdf8', 3, 0.26);
    spawnParticles(player.x, player.y, 16, ['#38bdf8', '#c084fc', '#ffffff'], { minSpd: 70, maxSpd: 260, maxR: 3.2 });

    // Magnetize nearby items on dash
    items.forEach((it) => {
      if (dist2(player.x, player.y, it.x, it.y) < 260 * 260) {
        it.autoMagnet = true;
      }
    });
  }

  function triggerWaveCannon() {
    if (!player || state !== 'PLAYING') return;
    if (player.overdrive < 50 || player.waveCannonTimer > 0) return;
    const full = player.overdrive >= 99;
    player.waveCannonPower = full ? 1.55 : 1.0;
    player.waveCannonTimer = full ? 1.5 : 1.05;
    player.overdrive = 0;
    player.invuln = Math.max(player.invuln, player.waveCannonTimer + 0.35);

    audio.playWaveCannon();
    addShake(full ? 14 : 9, player.waveCannonTimer);
    addFlash(full ? '#fef08a' : '#38bdf8', full ? 0.5 : 0.32);
    rgbSplitTimer = 0.3;
    addShockwave(player.x + 25, player.y, 180, full ? '#fbbf24' : '#38bdf8', 7, 0.5);
    addPopup(player.x + 20, player.y - 36, full ? 'MAX SOLARIS WAVE!!' : 'OVERDRIVE WAVE!', full ? '#fef08a' : '#38bdf8', 17);
  }

  function findNearestTarget(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const e of enemies) {
      if (e.x > x - 40 && e.x < W + 20) {
        const d = dist2(x, y, e.x, e.y);
        if (d < bestD) { bestD = d; best = e; }
      }
    }
    if (boss) {
      for (const p of boss.parts) {
        if (!p.alive) continue;
        const px = boss.x + p.ox;
        const py = boss.y + p.oy;
        const d = dist2(x, y, px, py);
        if (d < bestD) { bestD = d; best = { x: px, y: py }; }
      }
      const bd = dist2(x, y, boss.x, boss.y);
      if (bd < bestD) { best = boss; }
    }
    return best;
  }

  // ==================== FLOW CONTROL ====================
  function startNewGame() {
    audio.init();
    score = 0;
    stageIdx = 0;
    multiplier = 1.0;
    chainTimer = 0;
    grazeCount = 0;
    parryCount = 0;
    killsCount = 0;
    maxMultReached = 1.0;
    player = createPlayer();
    startStage(0);
    state = 'PLAYING';
    updateHudDOM();
  }

  function startStage(idx) {
    stageIdx = idx;
    stageTime = 0;
    waveIndex = 0;
    noMissStage = true;
    pBullets = [];
    eBullets = [];
    enemies = [];
    boss = null;
    beams = [];
    items = [];
    bossDefeatSeq = 0;
    warningTimer = 0;
    currentWaves = buildStageWaves(idx);

    const st = STAGES[idx];
    bannerText = `STAGE ${st.id} — ${st.name}`;
    bannerSub = st.jp;
    bannerTimer = 2.6;
    audio.playBgm(st.bgm);
    updateHudDOM();
  }

  function applyUpgrade(upgId) {
    audio.playPickup('power');
    if (upgId === 'shield') {
      if (player.shield >= player.maxShield) {
        player.maxShield = Math.min(8, player.maxShield + 1);
        player.shield = player.maxShield;
      } else {
        player.shield = Math.min(player.maxShield, player.shield + 2);
      }
    } else if (upgId === 'damage') {
      player.damageMult += 0.22;
      player.powerLv = Math.min(5, player.powerLv + 1);
    } else if (upgId === 'chrono') {
      player.dashCdMult *= 0.75;
      player.odChargeMult += 0.35;
      player.overdrive = Math.min(100, player.overdrive + 40);
    }
    startStage(stageIdx + 1);
    state = 'PLAYING';
  }

  function computeRank() {
    const perf = score + parryCount * 1200 + grazeCount * 180 + (player ? player.shield * 8000 : 0);
    if (perf >= 420000) return { grade: 'S+', color: '#fef08a', title: 'SOLARIS LEGEND' };
    if (perf >= 260000) return { grade: 'S',  color: '#38bdf8', title: 'GALACTIC ACE' };
    if (perf >= 150000) return { grade: 'A',  color: '#34d399', title: 'ELITE VANGUARD' };
    if (perf >= 75000)  return { grade: 'B',  color: '#c084fc', title: 'STAR PILOT' };
    return { grade: 'C', color: '#94a3b8', title: 'SURVIVOR' };
  }

  // ==================== UPDATE LOOP ====================
  function update(rawDt) {
    timeNow += rawDt;

    // Background always scrolls smoothly even on title
    const bgSpd = state === 'PLAYING' ? (player && player.dashTimer > 0 ? 2.1 : 1.0) : 0.45;
    updateBackground(rawDt * bgSpd);

    if (state !== 'PLAYING') {
      updateParticles(rawDt);
      return;
    }

    if (hitstopTimer > 0) {
      hitstopTimer -= rawDt;
      shakeTime = Math.max(0, shakeTime - rawDt);
      return;
    }

    let dt = rawDt;
    if (slowMoTimer > 0) {
      slowMoTimer -= rawDt;
      dt = rawDt * 0.38;
    }

    // Timers
    if (shakeTime > 0) {
      shakeTime -= rawDt;
      if (shakeTime <= 0) shakeMag = 0;
    }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - rawDt * 1.6);
    if (rgbSplitTimer > 0) rgbSplitTimer = Math.max(0, rgbSplitTimer - rawDt);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - rawDt);

    if (chainTimer > 0) {
      chainTimer -= dt;
      if (chainTimer <= 0) {
        multiplier = Math.max(1.0, multiplier - 0.5);
        chainTimer = multiplier > 1.0 ? 1.2 : 0;
      }
    }

    // Stage wave progression (paused during midboss or boss)
    const hasMidBoss = enemies.some((e) => e.type === 'midboss');
    if (!boss && !hasMidBoss && warningTimer <= 0 && bossDefeatSeq <= 0) {
      stageTime += dt;
      while (waveIndex < currentWaves.length && stageTime >= currentWaves[waveIndex].t) {
        currentWaves[waveIndex].fn();
        waveIndex++;
      }
    }

    // Boss warning countdown
    if (warningTimer > 0) {
      warningTimer -= dt;
      if (warningTimer <= 0 && !boss) {
        spawnBoss(stageIdx);
      }
    }

    // Boss chain explosion victory sequence
    if (bossDefeatSeq > 0) {
      bossDefeatSeq -= rawDt;
      if (Math.random() < 0.38 && boss) {
        spawnExplosion(
          boss.x + rand(-85, 85),
          boss.y + rand(-85, 85),
          Math.random() < 0.35 ? 'large' : 'medium',
          boss.color
        );
      }
      if (bossDefeatSeq <= 0) {
        const bx = boss ? boss.x : 740;
        const by = boss ? boss.y : H / 2;
        spawnExplosion(bx, by, 'huge', '#fef08a');
        boss = null;
        const stageBonus = (stageIdx + 1) * 20000 + (noMissStage ? 25000 : 0);
        score += stageBonus;
        if (score > hiScore) {
          hiScore = score;
          localStorage.setItem(STORAGE_KEY, String(hiScore));
        }
        stageClearStats = { stageBonus, noMiss: noMissStage };
        audio.playStageClear();

        if (stageIdx < STAGES.length - 1) {
          state = 'UPGRADE';
        } else {
          state = 'VICTORY';
        }
        updateHudDOM();
        return;
      }
    }

    updatePlayer(dt);
    updateWaveCannon(dt);
    updatePlayerBullets(dt);
    updateEnemies(dt);
    updateBoss(dt);
    updateBeams(dt);
    updateEnemyBullets(dt);
    updateItems(dt);
    updateParticles(dt);
    updateHudDOM();
  }

  function updateBackground(dt) {
    bgScroll += dt * 110;
    for (const s of stars) {
      s.x -= s.speed * dt;
      if (s.x < -6) {
        s.x = W + 6;
        s.y = Math.random() * H;
      }
    }
    for (const b of skyline) {
      b.x -= 62 * dt;
      if (b.x + b.w < -10) {
        b.x = W + rand(20, 120);
        b.h = rand(65, 195);
      }
    }
    for (const em of embers) {
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      if (em.x < -10 || em.y < -10) {
        em.x = W + rand(0, 120);
        em.y = rand(H * 0.3, H + 40);
      }
    }
    for (const m of monoliths) {
      m.x -= m.speed * dt;
      if (m.x + m.w < -20) {
        m.x = W + rand(40, 140);
        m.y = rand(40, H - 40);
      }
    }
  }

  function updatePlayer(dt) {
    const p = player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);

    const baseSpeed = 355;
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dashSpd = 840;
      p.vx = p.dashDirX * dashSpd;
      p.vy = p.dashDirY * dashSpd;
      p.x = clamp(p.x + p.vx * dt, 26, W - 36);
      p.y = clamp(p.y + p.vy * dt, 26, H - 26);

      // Leave neon afterimage
      afterimages.push({ x: p.x, y: p.y, bank: p.bank, life: 0.24, maxLife: 0.24, color: '#38bdf8' });

      // PHASE PARRY: Convert nearby enemy bullets into homing counter-bolts!
      let parriedNow = 0;
      for (let i = eBullets.length - 1; i >= 0; i--) {
        const b = eBullets[i];
        if (dist2(p.x, p.y, b.x, b.y) <= 78 * 78) {
          eBullets.splice(i, 1);
          parriedNow++;
          // Spawn counter-bolt
          const tgt = findNearestTarget(b.x, b.y);
          const ang = tgt ? Math.atan2(tgt.y - b.y, tgt.x - b.x) : 0;
          pBullets.push({
            x: b.x,
            y: b.y,
            vx: Math.cos(ang) * 760,
            vy: Math.sin(ang) * 760,
            r: 7,
            dmg: 42 * p.damageMult,
            color: '#34d399',
            kind: 'counter',
            pierce: 0,
            age: 0,
          });
          spawnParticles(b.x, b.y, 7, ['#34d399', '#ffffff', '#38bdf8'], { minSpd: 60, maxSpd: 210, maxR: 3 });
        }
      }
      if (parriedNow > 0) {
        parryCount += parriedNow;
        p.overdrive = clamp(p.overdrive + parriedNow * 6.5 * p.odChargeMult, 0, 100);
        p.dashCd = Math.min(p.dashCd, 0.42 * p.dashCdMult); // Refund dash cooldown!
        boostChain(0.45 + parriedNow * 0.12);
        addScore(600 * parriedNow, p.x + 12, p.y - 26, `PHASE PARRY ×${parriedNow}!`);
        addShockwave(p.x, p.y, 115, '#34d399', 5, 0.34);
        addFlash('#34d399', 0.16);
        hitstopTimer = Math.max(hitstopTimer, 0.04);
        slowMoTimer = Math.max(slowMoTimer, 0.18);
        audio.playPhaseParry();
      }
    } else {
      let mx = 0;
      let my = 0;
      if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;

      if (mx !== 0 || my !== 0) {
        pointerActive = false;
        const len = Math.hypot(mx, my);
        p.vx = (mx / len) * baseSpeed;
        p.vy = (my / len) * baseSpeed;
        p.x = clamp(p.x + p.vx * dt, 26, W - 36);
        p.y = clamp(p.y + p.vy * dt, 26, H - 26);
      } else if (pointerActive) {
        const dx = pointerX - p.x;
        const dy = pointerY - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 3) {
          const step = Math.min(d, baseSpeed * 1.25 * dt);
          p.vx = (dx / d) * (step / Math.max(dt, 0.001));
          p.vy = (dy / d) * (step / Math.max(dt, 0.001));
          p.x = clamp(p.x + (dx / d) * step, 26, W - 36);
          p.y = clamp(p.y + (dy / d) * step, 26, H - 26);
        } else {
          p.vx = 0;
          p.vy = 0;
        }
      } else {
        p.vx *= 0.8;
        p.vy *= 0.8;
      }
    }

    // Banking animation
    const targetBank = clamp(p.vy / 260, -1, 1);
    p.bank = lerp(p.bank, targetBank, Math.min(1, dt * 12));

    // Thruster exhaust particles
    if (Math.random() < 0.85) {
      particles.push({
        x: p.x - 22,
        y: p.y + rand(-5, 5),
        vx: rand(-260, -140),
        vy: rand(-22, 22),
        r: rand(1.6, 3.6),
        color: p.dashTimer > 0 ? '#34d399' : Math.random() < 0.5 ? '#38bdf8' : '#fef08a',
        life: 0.16,
        maxLife: 0.16,
        drag: 0.92,
        shape: 'circle',
      });
    }

    // Update orbital drone positions smoothly trailing player
    const orbitR = 46;
    for (let i = 0; i < 4; i++) {
      const a = timeNow * 2.6 + (i * Math.PI) / 2;
      const tx = p.x - 16 + Math.cos(a) * 18;
      const ty = p.y + Math.sin(a) * orbitR;
      p.drones[i].x = lerp(p.drones[i].x, tx, Math.min(1, dt * 10));
      p.drones[i].y = lerp(p.drones[i].y, ty, Math.min(1, dt * 10));
    }

    // Firing
    if (autoFire || keys.has('KeyZ')) {
      firePlayerWeapons(dt);
    }
  }

  function updateWaveCannon(dt) {
    const p = player;
    if (p.waveCannonTimer <= 0) return;
    p.waveCannonTimer -= dt;
    const halfH = 44 * p.waveCannonPower;
    const beamY = p.y;
    const beamX = p.x + 26;

    // Cancel enemy bullets inside beam into golden gems!
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      if (b.x >= beamX - 10 && Math.abs(b.y - beamY) <= halfH + b.r + 12) {
        spawnItem(b.x, b.y, 'gem', true);
        spawnParticles(b.x, b.y, 4, ['#fef08a', '#ffffff'], { minSpd: 50, maxSpd: 180, maxR: 2.5, maxLife: 0.25 });
        eBullets.splice(i, 1);
      }
    }

    // Continuous heavy DPS to enemies & boss inside beam
    const dps = 460 * p.damageMult * p.waveCannonPower * dt;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.x + e.r >= beamX && Math.abs(e.y - beamY) <= halfH + e.r) {
        damageEnemy(e, dps, i, true);
        if (Math.random() < 0.45) {
          spawnParticles(e.x, e.y, 3, ['#fef08a', '#38bdf8', '#ffffff'], { minSpd: 80, maxSpd: 260, maxR: 3.2, maxLife: 0.25 });
        }
      }
    }
    if (boss && bossDefeatSeq <= 0) {
      for (const part of boss.parts) {
        if (!part.alive) continue;
        const px = boss.x + part.ox;
        const py = boss.y + part.oy;
        if (px + part.r >= beamX && Math.abs(py - beamY) <= halfH + part.r) {
          damageBossPart(part, dps * 0.85, px, py);
        }
      }
      if (boss.x + boss.r >= beamX && Math.abs(boss.y - beamY) <= halfH + boss.r) {
        damageBossCore(dps * 0.9);
      }
    }

    // Ambient beam sparks
    if (Math.random() < 0.8) {
      spawnParticles(rand(beamX, W), beamY + rand(-halfH, halfH), 2, ['#ffffff', '#fef08a', '#38bdf8'], { angle: 0, spread: 0.4, minSpd: 180, maxSpd: 420, maxR: 2.6, maxLife: 0.22 });
    }
  }

  function updatePlayerBullets(dt) {
    for (let i = pBullets.length - 1; i >= 0; i--) {
      const b = pBullets[i];

      // Homing behavior for missiles & counter-bolts
      if (b.kind === 'missile' || b.kind === 'counter') {
        b.age = (b.age || 0) + dt;
        const tgt = findNearestTarget(b.x, b.y);
        if (tgt) {
          const desired = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          const cur = Math.atan2(b.vy, b.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turnRate = b.kind === 'counter' ? 11 : 7.5;
          const nextAng = cur + clamp(diff, -turnRate * dt, turnRate * dt);
          const spd = b.kind === 'counter' ? 780 : Math.min(720, 360 + b.age * 700);
          b.vx = Math.cos(nextAng) * spd;
          b.vy = Math.sin(nextAng) * spd;
        }
        if (Math.random() < 0.65) {
          particles.push({
            x: b.x, y: b.y, vx: -b.vx * 0.12, vy: -b.vy * 0.12,
            r: 2.2, color: b.color, life: 0.15, maxLife: 0.15, drag: 0.9, shape: 'circle',
          });
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x > W + 70 || b.x < -70 || b.y < -70 || b.y > H + 70) {
        pBullets.splice(i, 1);
        continue;
      }

      // Check collision vs enemies
      let consumed = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (b.hitIds && b.hitIds.has(e)) continue;
        const rr = e.r + b.r;
        if (dist2(b.x, b.y, e.x, e.y) <= rr * rr) {
          damageEnemy(e, b.dmg, j, false);
          spawnParticles(b.x, b.y, 4, ['#ffffff', b.color], { minSpd: 60, maxSpd: 190, maxR: 2.4, maxLife: 0.18 });
          if (b.pierce > 0) {
            b.pierce--;
            if (b.hitIds) b.hitIds.add(e);
          } else {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) {
        pBullets.splice(i, 1);
        continue;
      }

      // Check collision vs Boss parts & core
      if (boss && bossDefeatSeq <= 0) {
        for (const part of boss.parts) {
          if (!part.alive) continue;
          const px = boss.x + part.ox;
          const py = boss.y + part.oy;
          if (b.hitIds && b.hitIds.has(part)) continue;
          const rr = part.r + b.r;
          if (dist2(b.x, b.y, px, py) <= rr * rr) {
            damageBossPart(part, b.dmg, px, py);
            spawnParticles(b.x, b.y, 4, ['#ffffff', b.color], { minSpd: 60, maxSpd: 180, maxR: 2.4, maxLife: 0.18 });
            if (b.pierce > 0) {
              b.pierce--;
              if (b.hitIds) b.hitIds.add(part);
            } else {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          pBullets.splice(i, 1);
          continue;
        }
        if (!(b.hitIds && b.hitIds.has(boss))) {
          const rr = boss.r + b.r;
          if (dist2(b.x, b.y, boss.x, boss.y) <= rr * rr) {
            // Core takes full damage (bonus critical if both parts destroyed!)
            const exposed = boss.parts.every((pt) => !pt.alive);
            damageBossCore(b.dmg * (exposed ? 1.25 : 0.92), exposed);
            spawnParticles(b.x, b.y, 4, [exposed ? '#fef08a' : '#ffffff', b.color], { minSpd: 60, maxSpd: 180, maxR: 2.4, maxLife: 0.18 });
            if (b.pierce > 0) {
              b.pierce--;
              if (b.hitIds) b.hitIds.add(boss);
            } else {
              pBullets.splice(i, 1);
            }
          }
        }
      }
    }
  }

  function damageEnemy(e, dmg, index, silent = false) {
    e.hp -= dmg;
    e.hitFlash = 0.08;
    if (!silent) audio.playHit(false);

    if (e.hp <= 0) {
      enemies.splice(index, 1);
      killsCount++;
      boostChain(e.type === 'midboss' ? 1.5 : 0.14);
      player.overdrive = clamp(player.overdrive + (e.type === 'midboss' ? 25 : 2.8) * player.odChargeMult, 0, 100);
      addScore(e.score, e.x, e.y - 10, e.type === 'midboss' ? 'MID-BOSS DOWN!' : null);

      const expSize = e.type === 'midboss' ? 'large' : (e.type === 'carrier' || e.type === 'turret') ? 'medium' : 'small';
      spawnExplosion(e.x, e.y, expSize, e.color);

      if (e.type === 'midboss') {
        cancelBulletsInRadius(e.x, e.y, 380, true);
        spawnItem(e.x, e.y - 14, 'power', false);
        spawnItem(e.x, e.y + 14, 'shield', false);
        for (let k = 0; k < 10; k++) spawnItem(e.x + rand(-25, 25), e.y + rand(-25, 25), 'gem', true);
      } else {
        // Drops
        const gemCount = e.type === 'carrier' ? 5 : e.type === 'turret' ? 3 : 1;
        for (let k = 0; k < gemCount; k++) spawnItem(e.x + rand(-10, 10), e.y + rand(-10, 10), 'gem', false);
        if (e.guaranteedDrop === 'power' || Math.random() < 0.09) {
          spawnItem(e.x, e.y, 'power', false);
        } else if (Math.random() < 0.045) {
          spawnItem(e.x, e.y, 'od', false);
        }
      }
    }
  }

  function damageBossPart(part, dmg, px, py) {
    part.hp -= dmg;
    part.hitFlash = 0.08;
    audio.playHit(false);
    if (part.hp <= 0 && part.alive) {
      part.alive = false;
      boostChain(1.5);
      player.overdrive = clamp(player.overdrive + 22 * player.odChargeMult, 0, 100);
      addScore(15000, px, py - 14, 'PART DESTROYED!');
      spawnExplosion(px, py, 'large', '#fbbf24');
      cancelBulletsInRadius(px, py, 280, true);
      spawnItem(px, py, 'power', false);
      spawnItem(px, py + 16, 'shield', false);
    }
  }

  function damageBossCore(dmg, critical = false) {
    if (!boss || bossDefeatSeq > 0) return;
    boss.hp -= dmg;
    boss.hitFlash = 0.07;
    audio.playHit(critical);
    player.overdrive = clamp(player.overdrive + dmg * 0.015 * player.odChargeMult, 0, 100);

    // Phase transitions
    const ratio = boss.hp / boss.maxHp;
    if (boss.sIdx === 2) {
      if (boss.phase === 1 && ratio <= 0.66) {
        boss.phase = 2;
        onBossPhaseShift('PHASE 2 — OVERCLOCK!');
      } else if (boss.phase === 2 && ratio <= 0.33) {
        boss.phase = 3;
        onBossPhaseShift('FINAL PHASE — SINGULARITY!');
      }
    } else if (boss.phase === 1 && ratio <= 0.5) {
      boss.phase = 2;
      onBossPhaseShift('PHASE 2 — OVERDRIVE!');
    }

    if (boss.hp <= 0) {
      boss.hp = 0;
      bossDefeatSeq = 2.4;
      beams = [];
      cancelBulletsInRadius(boss.x, boss.y, Infinity, true);
      addScore(50000 + boss.sIdx * 25000, boss.x, boss.y - 30, 'BOSS ANNIHILATED!!');
      spawnExplosion(boss.x, boss.y, 'large', '#fef08a');
      hitstopTimer = 0.08;
    }
  }

  function onBossPhaseShift(label) {
    cancelBulletsInRadius(boss.x, boss.y, Infinity, true);
    beams = [];
    addShockwave(boss.x, boss.y, 260, boss.color, 7, 0.55);
    addFlash(boss.color, 0.35);
    addShake(12, 0.4);
    addPopup(boss.x - 40, boss.y - 60, label, '#fef08a', 17);
    audio.playExplosion('large');
  }

  // ==================== ENEMIES UPDATE ====================
  function updateEnemies(dt) {
    const diff = DIFFS[diffIdx];
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.age += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      if (e.type === 'scout') {
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(e.age * 3.6 + (e.phase || 0)) * (e.amp || 52);
        e.fireCd -= dt * diff.fire;
        if (e.fireCd <= 0 && e.x > 260 && e.x < W - 30) {
          e.fireCd = 1.65;
          fireAimedSpread(e.x - 10, e.y, 1, 0, 290, { color: '#fb7185' });
        }
      } else if (e.type === 'striker') {
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(e.age * 2.1) * 45;
        e.fireCd -= dt * diff.fire;
        if (e.fireCd <= 0 && e.x > 220 && e.x < W - 20) {
          e.fireCd = 1.45;
          fireAimedSpread(e.x - 14, e.y, 3, 0.42, 310, { color: '#f43f5e', shape: 'needle' });
        }
      } else if (e.type === 'turret') {
        if (e.x > e.stopX) {
          e.x += e.vx * dt;
        } else if (e.age > 9.5) {
          e.x -= 130 * dt;
        }
        e.fireCd -= dt * diff.fire;
        if (e.fireCd <= 0 && e.x < W - 15) {
          e.fireCd = 1.65;
          fireRing(e.x, e.y, 8 + stageIdx * 2, 230, e.age * 1.4, { color: '#fbbf24', shape: 'diamond' });
        }
      } else if (e.type === 'kamikaze') {
        if (!e.locked && e.x < W - 90) {
          e.locked = true;
          const a = Math.atan2(player.y - e.y, player.x - e.x);
          e.vx = Math.cos(a) * 430;
          e.vy = Math.sin(a) * 430;
          addShockwave(e.x, e.y, 34, '#f43f5e', 2, 0.22);
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      } else if (e.type === 'carrier') {
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(e.age * 1.4) * 26;
        e.fireCd -= dt * diff.fire;
        if (e.fireCd <= 0 && e.x > 250 && e.x < W - 20) {
          e.fireCd = 1.85;
          fireAimedSpread(e.x - 20, e.y, 5, 0.72, 255, { color: '#34d399', shape: 'orb' });
        }
      } else if (e.type === 'laser_sniper') {
        if (e.x > e.stopX) {
          e.x += e.vx * dt;
        } else if (e.age > 7.5) {
          e.x -= 150 * dt;
        }
        e.fireCd -= dt * diff.fire;
        if (e.fireCd <= 0 && e.x <= e.stopX + 20) {
          e.fireCd = 2.6;
          const ang = Math.atan2(player.y - e.y, player.x - e.x);
          spawnTelegraphBeam(e.x - 16, e.y, ang, 16, 0.78, 0.42, '#c084fc');
        }
      } else if (e.type === 'midboss') {
        if (e.x > e.stopX) {
          e.x += e.vx * dt;
        } else {
          e.y = H / 2 + Math.sin(e.age * 1.35) * 145;
          e.x = e.stopX + Math.cos(e.age * 0.9) * 35;
        }
        e.fireCd -= dt * diff.fire;
        if (e.fireCd <= 0) {
          e.patternIdx = (e.patternIdx + 1) % 3;
          if (e.patternIdx === 0) {
            fireAimedSpread(e.x - 28, e.y, 7, 0.95, 290, { color: e.color, shape: 'needle' });
            e.fireCd = 1.15;
          } else if (e.patternIdx === 1) {
            fireRing(e.x, e.y, 14, 240, e.age * 2, { color: '#fbbf24', shape: 'diamond' });
            e.fireCd = 1.05;
          } else {
            spawnTelegraphBeam(e.x - 32, e.y, Math.PI, 26, 0.72, 0.55, '#f43f5e', e, 0);
            e.fireCd = 1.75;
          }
        }
      }

      // Collision with player body
      const rr = e.r * 0.78 + player.hitboxR;
      if (player.invuln <= 0 && dist2(e.x, e.y, player.x, player.y) <= rr * rr) {
        damagePlayer();
      }

      // Offscreen cleanup
      if (e.x < -90 || e.y < -90 || e.y > H + 90) {
        enemies.splice(i, 1);
      }
    }
  }

  // ==================== BOSS AI ====================
  function updateBoss(dt) {
    if (!boss || bossDefeatSeq > 0) return;
    const diff = DIFFS[diffIdx];
    boss.age += dt;
    if (boss.hitFlash > 0) boss.hitFlash -= dt;

    if (boss.entering) {
      boss.x = lerp(boss.x, boss.targetX, Math.min(1, dt * 2.6));
      if (Math.abs(boss.x - boss.targetX) < 8) {
        boss.entering = false;
      }
      return;
    }

    // Dynamic boss movement
    const yAmp = boss.phase >= 2 ? 145 : 105;
    const yFreq = boss.phase >= 2 ? 1.25 : 0.85;
    boss.y = H / 2 + Math.sin(boss.age * yFreq) * yAmp;
    boss.x = boss.targetX + Math.cos(boss.age * 0.65) * 42;

    // Wing parts independent firing
    for (const part of boss.parts) {
      if (part.hitFlash > 0) part.hitFlash -= dt;
      if (!part.alive) continue;
      part.fireCd -= dt * diff.fire;
      if (part.fireCd <= 0) {
        part.fireCd = boss.phase >= 2 ? 1.25 : 1.7;
        const px = boss.x + part.ox;
        const py = boss.y + part.oy;
        fireAimedSpread(px - 14, py, boss.phase >= 2 ? 4 : 3, 0.48, 285, { color: boss.accent2, shape: 'needle' });
      }
    }

    // Core patterns per stage & phase
    boss.attackTimer -= dt * diff.fire;
    if (boss.attackTimer <= 0) {
      boss.attackIdx = (boss.attackIdx + 1) % 4;
      const p = boss.phase;
      const bx = boss.x - 28;
      const by = boss.y;

      if (boss.sIdx === 0) {
        // STAGE 1 BOSS: HYPERION-01
        if (boss.attackIdx === 0) {
          fireRing(bx, by, p === 1 ? 14 : 20, 240, boss.age * 1.6, { color: '#38bdf8', shape: 'orb' });
          boss.attackTimer = p === 1 ? 1.1 : 0.8;
        } else if (boss.attackIdx === 1) {
          fireAimedSpread(bx, by, p === 1 ? 5 : 7, 0.8, 325, { color: '#f43f5e', shape: 'needle' });
          boss.attackTimer = 0.95;
        } else if (boss.attackIdx === 2) {
          // Hyper Beam!
          spawnTelegraphBeam(bx - 12, by, Math.PI, p === 1 ? 34 : 46, 0.85, 0.72, '#38bdf8', boss, 0);
          boss.attackTimer = 1.95;
        } else {
          // Double offset rings
          fireRing(bx, by, 12, 210, boss.age, { color: '#fbbf24', shape: 'diamond' });
          fireRing(bx, by, 12, 270, boss.age + 0.26, { color: '#f43f5e', shape: 'orb' });
          boss.attackTimer = 1.2;
        }
      } else if (boss.sIdx === 1) {
        // STAGE 2 BOSS: HELIOS-02 SOLAR LEVIATHAN
        if (boss.attackIdx === 0) {
          // Supernova splitting orbs
          for (let k = -2; k <= 2; k++) {
            const ang = Math.PI + k * 0.25;
            fireEnemyBullet(bx, by, Math.cos(ang) * 230, Math.sin(ang) * 230, {
              r: 9, color: '#fb923c', shape: 'orb', splitAt: 0.95,
            });
          }
          boss.attackTimer = 1.45;
        } else if (boss.attackIdx === 1) {
          // Twin sandwich beams!
          spawnTelegraphBeam(bx, by - 72, Math.PI, 28, 0.82, 0.68, '#fb923c', boss, -72);
          spawnTelegraphBeam(bx, by + 72, Math.PI, 28, 0.82, 0.68, '#fb923c', boss, 72);
          fireAimedSpread(bx, by, 5, 0.55, 290, { color: '#fef08a', shape: 'needle' });
          boss.attackTimer = 1.85;
        } else if (boss.attackIdx === 2) {
          fireRing(bx, by, p === 1 ? 18 : 24, 255, boss.age * 2.4, { color: '#fbbf24', shape: 'diamond' });
          boss.attackTimer = 0.72;
        } else {
          fireAimedSpread(bx, by, 7, 1.05, 340, { color: '#f43f5e', shape: 'needle' });
          boss.attackTimer = 0.95;
        }
      } else {
        // STAGE 3 FINAL BOSS: OMEGA-SOLARIS
        if (boss.attackIdx === 0) {
          // Prismatic double spiral
          const cnt = 14 + p * 4;
          fireRing(bx, by, cnt, 235, boss.age * 2.5, { color: '#c084fc', shape: 'diamond' });
          fireRing(bx, by, cnt, 295, -boss.age * 2.5, { color: '#22d3ee', shape: 'needle' });
          boss.attackTimer = p === 3 ? 0.65 : 0.9;
        } else if (boss.attackIdx === 1) {
          // Triple fan beams in Phase 2/3
          spawnTelegraphBeam(bx, by, Math.PI, 36, 0.82, 0.65, '#c084fc', boss, 0);
          if (p >= 2) {
            spawnTelegraphBeam(bx, by, Math.PI - 0.24, 22, 0.82, 0.65, '#22d3ee', boss, 0);
            spawnTelegraphBeam(bx, by, Math.PI + 0.24, 22, 0.82, 0.65, '#22d3ee', boss, 0);
          }
          boss.attackTimer = 1.8;
        } else if (boss.attackIdx === 2) {
          // Splitting star orbs + aimed needles
          for (let k = -1; k <= 1; k++) {
            const a = Math.PI + k * 0.42;
            fireEnemyBullet(bx, by, Math.cos(a) * 240, Math.sin(a) * 240, {
              r: 9.5, color: '#f43f5e', shape: 'orb', splitAt: 0.85,
            });
          }
          fireAimedSpread(bx, by, 5 + p, 0.85, 330, { color: '#fef08a', shape: 'needle' });
          boss.attackTimer = 1.15;
        } else {
          // Converging curtain
          fireRing(bx, by, 22 + p * 3, 215, boss.age * 1.9, { color: '#f43f5e', shape: 'orb' });
          boss.attackTimer = 0.85;
        }
      }
    }

    // Player body collision with boss
    if (player.invuln <= 0 && dist2(boss.x, boss.y, player.x, player.y) <= (boss.r * 0.82 + player.hitboxR) ** 2) {
      damagePlayer();
    }
  }

  function updateBeams(dt) {
    for (let i = beams.length - 1; i >= 0; i--) {
      const bm = beams[i];
      bm.timer += dt;
      if (bm.owner) {
        bm.x = bm.owner.x - 24;
        bm.y = bm.owner.y + (bm.ownerOy || 0);
      }
      if (bm.timer >= bm.chargeDur && !bm.firedSound) {
        bm.firedSound = true;
        audio.playBossLaser();
        addShake(5, 0.25);
      }
      // Hit detection while active
      if (bm.timer >= bm.chargeDur && bm.timer < bm.chargeDur + bm.activeDur) {
        const dx = Math.cos(bm.angle);
        const dy = Math.sin(bm.angle);
        const relX = player.x - bm.x;
        const relY = player.y - bm.y;
        const proj = relX * dx + relY * dy;
        if (proj > 0) {
          const perp = Math.abs(relX * -dy + relY * dx);
          if (perp <= bm.width * 0.42 + player.hitboxR && player.invuln <= 0) {
            damagePlayer();
          }
        }
      }
      if (bm.timer >= bm.chargeDur + bm.activeDur) {
        beams.splice(i, 1);
      }
    }
  }

  function updateEnemyBullets(dt) {
    const p = player;
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Splitting cluster orb
      if (b.splitAt > 0 && b.age >= b.splitAt) {
        fireRing(b.x, b.y, 8, 225, b.age, { color: '#fef08a', r: 4.5, shape: 'diamond' });
        spawnParticles(b.x, b.y, 10, ['#fef08a', b.color], { minSpd: 60, maxSpd: 180, maxR: 3 });
        eBullets.splice(i, 1);
        continue;
      }

      if (b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
        eBullets.splice(i, 1);
        continue;
      }

      const d2 = dist2(b.x, b.y, p.x, p.y);
      // Graze check
      const gr = p.grazeR + b.r;
      if (!b.grazed && d2 <= gr * gr && d2 > (p.hitboxR + b.r) ** 2) {
        b.grazed = true;
        grazeCount++;
        p.overdrive = clamp(p.overdrive + 2.4 * p.odChargeMult, 0, 100);
        boostChain(0.08);
        addScore(180);
        audio.playGraze();
        spawnParticles((p.x + b.x) / 2, (p.y + b.y) / 2, 4, ['#ffffff', '#38bdf8'], { minSpd: 40, maxSpd: 150, maxR: 2, maxLife: 0.22 });
      }

      // Hit check
      const hr = p.hitboxR + b.r * 0.78;
      if (p.invuln <= 0 && d2 <= hr * hr) {
        eBullets.splice(i, 1);
        damagePlayer();
      }
    }
  }

  function damagePlayer() {
    const p = player;
    p.shield--;
    noMissStage = false;
    p.invuln = 1.9;
    multiplier = Math.max(1.0, Number((multiplier * 0.65).toFixed(1)));
    audio.playPlayerDamage();
    addShake(15, 0.42);
    addFlash('#f43f5e', 0.48);
    rgbSplitTimer = 0.34;
    hitstopTimer = 0.06;
    addShockwave(p.x, p.y, 145, '#f43f5e', 5, 0.42);
    spawnParticles(p.x, p.y, 32, ['#f43f5e', '#fef08a', '#ffffff'], { minSpd: 70, maxSpd: 320, maxR: 4.5 });
    // Clear immediate nearby bullets so player isn't trapped
    cancelBulletsInRadius(p.x, p.y, 175, false);

    if (p.shield <= 0) {
      spawnExplosion(p.x, p.y, 'huge', '#f43f5e');
      state = 'GAME_OVER';
      audio.playGameOver();
    }
  }

  function updateItems(dt) {
    const p = player;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.age += dt;
      const d2 = dist2(it.x, it.y, p.x, p.y);
      const magnetR = it.autoMagnet ? 9999 : 145;
      if (d2 < magnetR * magnetR) {
        const ang = Math.atan2(p.y - it.y, p.x - it.x);
        const pull = it.autoMagnet ? 660 : 460;
        it.vx = lerp(it.vx, Math.cos(ang) * pull, Math.min(1, dt * 10));
        it.vy = lerp(it.vy, Math.sin(ang) * pull, Math.min(1, dt * 10));
      } else {
        it.vx = lerp(it.vx, -85, Math.min(1, dt * 3));
        it.vy *= 0.96;
      }

      it.x += it.vx * dt;
      it.y += it.vy * dt;

      // Pickup!
      if (d2 <= 28 * 28) {
        if (it.type === 'gem') {
          addScore(150);
          p.overdrive = clamp(p.overdrive + 1.1 * p.odChargeMult, 0, 100);
          boostChain(0.03);
          audio.playPickup('gem');
        } else if (it.type === 'power') {
          if (p.powerLv < 5) {
            p.powerLv++;
            addPopup(p.x, p.y - 28, `WEAPON LV.${p.powerLv}!`, '#fbbf24', 15);
            addShockwave(p.x, p.y, 75, '#fbbf24', 3.5, 0.32);
          } else {
            addScore(5000, p.x, p.y - 28, 'MAX POWER BONUS');
            p.overdrive = clamp(p.overdrive + 18, 0, 100);
          }
          audio.playPickup('power');
        } else if (it.type === 'shield') {
          if (p.shield < p.maxShield) {
            p.shield++;
            addPopup(p.x, p.y - 28, 'SHIELD +1!', '#34d399', 15);
          } else {
            addScore(4000, p.x, p.y - 28, 'SHIELD FULL BONUS');
          }
          audio.playPickup('shield');
        } else if (it.type === 'od') {
          p.overdrive = clamp(p.overdrive + 25, 0, 100);
          addPopup(p.x, p.y - 28, 'OVERDRIVE +25%', '#c084fc', 14);
          audio.playPickup('shield');
        }
        items.splice(i, 1);
        continue;
      }

      if (it.x < -40 || it.age > 14) {
        items.splice(i, 1);
      }
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(pt.drag, dt * 60);
      pt.vy *= Math.pow(pt.drag, dt * 60);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - sw.life / sw.maxLife;
      sw.r = lerp(6, sw.maxR, 1 - Math.pow(1 - p, 3));
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dt;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  // ==================== RENDERING ====================
  function render() {
    ctx.save();

    // Screen Shake
    if (shakeTime > 0 && shakeMag > 0) {
      const sx = (Math.random() * 2 - 1) * shakeMag;
      const sy = (Math.random() * 2 - 1) * shakeMag;
      ctx.translate(sx, sy);
    }

    drawBackground();

    if (state === 'TITLE') {
      drawTitleScreen();
      ctx.restore();
      return;
    }

    // Entities
    drawItems();
    drawAfterimages();
    drawBeams();
    drawPlayerBullets();
    drawEnemies();
    drawBoss();
    if (player && state !== 'GAME_OVER') {
      drawWaveCannon();
      drawPlayer();
    }
    drawEnemyBullets();
    drawShockwaves();
    drawParticles();
    drawPopups();

    // Boss HP Bar at top of screen
    if (boss && bossDefeatSeq <= 0) {
      drawBossHpBar();
    }

    // Stage/Warning Banner
    if (bannerTimer > 0) {
      drawBanner();
    }

    // RGB split edge accent on heavy impacts
    if (rgbSplitTimer > 0) {
      const a = Math.min(0.35, rgbSplitTimer);
      ctx.strokeStyle = `rgba(56,189,248,${a})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, W - 8, H - 8);
      ctx.strokeStyle = `rgba(244,63,94,${a})`;
      ctx.strokeRect(9, 4, W - 18, H - 8);
    }

    // Screen Flash
    if (flashAlpha > 0.01) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.globalAlpha = 1;
    }

    // Overlays
    if (state === 'PAUSED') drawPauseOverlay();
    else if (state === 'UPGRADE') drawUpgradeOverlay();
    else if (state === 'VICTORY') drawEndOverlay(true);
    else if (state === 'GAME_OVER') drawEndOverlay(false);

    ctx.restore();
  }

  function drawBackground() {
    const st = STAGES[stageIdx];
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, st.bgTop);
    grad.addColorStop(0.55, st.bgMid);
    grad.addColorStop(1, st.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    // Stage-unique atmospheric centerpiece
    if (stageIdx === 0) {
      // Orbital Planet & Rings + Volumetric Searchlights + Cyber Skyline
      const pg = ctx.createRadialGradient(W * 0.78, H * 0.25, 20, W * 0.78, H * 0.25, 230);
      pg.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      pg.addColorStop(0.55, 'rgba(14, 165, 233, 0.08)');
      pg.addColorStop(1, 'transparent');
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, W, H);

      // Orbital ring arc
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(W * 0.78, H * 0.28, 290, 58, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Volumetric searchlights
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const lx = ((W + 300) - ((bgScroll * 0.4 + i * 380) % (W + 350)));
        const lg = ctx.createLinearGradient(lx, H, lx - 140, 80);
        lg.addColorStop(0, 'rgba(56, 189, 248, 0.09)');
        lg.addColorStop(1, 'transparent');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(lx - 18, H);
        ctx.lineTo(lx + 18, H);
        ctx.lineTo(lx - 110, 60);
        ctx.lineTo(lx - 190, 60);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Skyline silhouettes
      ctx.fillStyle = 'rgba(6, 15, 36, 0.85)';
      for (const b of skyline) {
        ctx.fillRect(b.x, H - b.h, b.w, b.h);
        if (b.lit) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.fillRect(b.x + 5, H - b.h + 8, b.w - 10, 2);
          ctx.fillRect(b.x + 8, H - b.h + 18, 6, 3);
          ctx.fillRect(b.x + b.w - 16, H - b.h + 28, 6, 3);
          ctx.fillStyle = 'rgba(6, 15, 36, 0.85)';
        }
      }
    } else if (stageIdx === 1) {
      // Blazing Solar Corona + Dyson Girders + Embers
      const sg = ctx.createRadialGradient(W * 0.82, H * 0.5, 30, W * 0.82, H * 0.5, 380);
      sg.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
      sg.addColorStop(0.35, 'rgba(249, 115, 22, 0.2)');
      sg.addColorStop(1, 'transparent');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H);

      // Scrolling Dyson trusses top & bottom
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.16)';
      ctx.lineWidth = 3;
      const offset = bgScroll % 120;
      for (let x = -offset; x < W + 120; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 60, 48);
        ctx.lineTo(x + 120, 0);
        ctx.moveTo(x, H);
        ctx.lineTo(x + 60, H - 48);
        ctx.lineTo(x + 120, H);
        ctx.stroke();
      }
      // Rising embers
      for (const em of embers) {
        ctx.fillStyle = `rgba(251, 191, 36, ${em.alpha})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Singularity Citadel: Aurora waves + Floating Monoliths
      ctx.save();
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 1 ? 'rgba(34, 211, 238, 0.12)' : 'rgba(192, 132, 252, 0.13)';
        ctx.lineWidth = 28;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 40) {
          const y = H * (0.28 + i * 0.22) + Math.sin(x * 0.008 + timeNow * 1.4 + i) * 38;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      for (const m of monoliths) {
        const glow = 0.14 + Math.sin(timeNow * 2 + m.phase) * 0.06;
        ctx.fillStyle = 'rgba(12, 6, 30, 0.72)';
        ctx.strokeStyle = `rgba(192, 132, 252, ${glow})`;
        ctx.lineWidth = 1.5;
        ctx.fillRect(m.x, m.y - m.h / 2, m.w, m.h);
        ctx.strokeRect(m.x, m.y - m.h / 2, m.w, m.h);
      }
    }

    // Starfield (all stages)
    for (const s of stars) {
      ctx.fillStyle = `rgba(226, 242, 255, ${s.alpha})`;
      if (s.layer === 3) {
        ctx.fillRect(s.x, s.y, s.size * 5, 1.4);
      } else {
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
    }
  }

  function drawShipGeometry(x, y, bank, alpha = 1, tint = null) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 1 - Math.abs(bank) * 0.16);
    ctx.rotate(bank * 0.14);
    ctx.globalAlpha = alpha;

    const mainCol = tint || '#e2e8f0';
    const wingCol = tint || '#38bdf8';

    // Thruster glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flameLen = 18 + Math.sin(timeNow * 45) * 6;
    const fg = ctx.createLinearGradient(-16, 0, -16 - flameLen, 0);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.4, '#38bdf8');
    fg.addColorStop(1, 'transparent');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-15, -5);
    ctx.lineTo(-15 - flameLen, 0);
    ctx.lineTo(-15, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Wings
    ctx.fillStyle = wingCol;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-14, -20);
    ctx.lineTo(-20, -16);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-20, 16);
    ctx.lineTo(-14, 20);
    ctx.closePath();
    ctx.fill();

    // Fuselage
    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-18, -5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-18, 5);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();

    // Cockpit visor
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(4, 0, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(6, -0.8, 3, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawAfterimages() {
    for (const a of afterimages) {
      const ratio = a.life / a.maxLife;
      drawShipGeometry(a.x, a.y, a.bank, ratio * 0.55, a.color);
    }
  }

  function drawPlayer() {
    const p = player;
    const blink = p.invuln > 0 && p.dashTimer <= 0 && Math.floor(timeNow * 24) % 2 === 0;
    if (!blink) {
      drawShipGeometry(p.x, p.y, p.bank, 1, p.dashTimer > 0 ? '#34d399' : null);
    }

    // Orbital drones (always visible softly, bright when Orbital weapon selected)
    const activeDrones = p.powerLv >= 5 ? 4 : p.powerLv >= 3 ? 3 : 2;
    const isOrbital = p.weaponIdx === 2;
    for (let i = 0; i < activeDrones; i++) {
      const d = p.drones[i];
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(timeNow * 4 + i);
      ctx.globalAlpha = isOrbital ? 0.95 : 0.35;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Pinpoint Hitbox Core Indicator + Dash Ready Ring
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.hitboxR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle dash cooldown arc
    if (p.dashCd > 0) {
      const frac = 1 - clamp(p.dashCd / (1.15 * p.dashCdMult), 0, 1);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWaveCannon() {
    const p = player;
    if (p.waveCannonTimer <= 0) return;
    const halfH = 44 * p.waveCannonPower * (0.9 + Math.sin(timeNow * 60) * 0.1);
    const bx = p.x + 22;
    const by = p.y;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Outer aura
    const outerG = ctx.createLinearGradient(0, by - halfH * 1.4, 0, by + halfH * 1.4);
    outerG.addColorStop(0, 'transparent');
    outerG.addColorStop(0.25, p.waveCannonPower > 1.2 ? 'rgba(251, 191, 36, 0.7)' : 'rgba(56, 189, 248, 0.7)');
    outerG.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
    outerG.addColorStop(0.75, p.waveCannonPower > 1.2 ? 'rgba(251, 191, 36, 0.7)' : 'rgba(56, 189, 248, 0.7)');
    outerG.addColorStop(1, 'transparent');
    ctx.fillStyle = outerG;
    ctx.fillRect(bx, by - halfH * 1.4, W - bx + 30, halfH * 2.8);

    // Core beam
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx, by - halfH * 0.42, W - bx + 30, halfH * 0.84);

    // Muzzle sphere
    const mg = ctx.createRadialGradient(bx, by, 4, bx, by, halfH * 1.3);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.5, '#fef08a');
    mg.addColorStop(1, 'transparent');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(bx, by, halfH * 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Helix energy waves along beam
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = bx; x < W + 20; x += 18) {
      const hy = by + Math.sin(x * 0.045 - timeNow * 38) * halfH * 0.78;
      if (x === bx) ctx.moveTo(x, hy); else ctx.lineTo(x, hy);
    }
    ctx.stroke();

    ctx.restore();
  }

  function drawPlayerBullets() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of pBullets) {
      if (b.kind === 'laser') {
        const len = b.len || 48;
        const g = ctx.createLinearGradient(b.x - len, b.y, b.x + 8, b.y);
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.4, b.color);
        g.addColorStop(1, '#ffffff');
        ctx.fillStyle = g;
        ctx.fillRect(b.x - len, b.y - b.r * 0.65, len + 8, b.r * 1.3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - len * 0.65, b.y - b.r * 0.25, len * 0.7, b.r * 0.5);
      } else if (b.kind === 'missile' || b.kind === 'counter') {
        const ang = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-7, -5);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(3, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        const ang = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(2, 0, 7, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawEnemies() {
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      const flash = e.hitFlash > 0;
      const col = flash ? '#ffffff' : e.color;

      if (e.type === 'scout') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(12, -13);
        ctx.lineTo(6, 0);
        ctx.lineTo(12, 13);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-2, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'striker') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(8, -20);
        ctx.lineTo(20, -10);
        ctx.lineTo(10, 0);
        ctx.lineTo(20, 10);
        ctx.lineTo(8, 20);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-6, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'turret') {
        ctx.rotate(e.age * 1.4);
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const px = Math.cos(a) * e.r;
          const py = Math.sin(a) * e.r;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'kamikaze') {
        const ang = Math.atan2(e.vy, e.vx);
        ctx.rotate(ang);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-12, -10);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-12, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'carrier') {
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-30, -22, 60, 44, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.fillRect(-18, -8, 36, 16);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-10, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'laser_sniper') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(10, -16);
        ctx.lineTo(18, 0);
        ctx.lineTo(10, 16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(6, 0);
        ctx.stroke();
      } else if (e.type === 'midboss') {
        // Sleek Mid-Boss
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-48, 0);
        ctx.lineTo(-12, -40);
        ctx.lineTo(38, -28);
        ctx.lineTo(24, 0);
        ctx.lineTo(38, 28);
        ctx.lineTo(-12, 40);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = flash ? '#ffffff' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(-8, 0, 14, 0, Math.PI * 2);
        ctx.fill();

        // Mid-boss HP mini bar
        const pct = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(-38, -54, 76, 6);
        ctx.fillStyle = col;
        ctx.fillRect(-38, -54, 76 * pct, 6);
      }

      ctx.restore();
    }
  }

  function drawBoss() {
    if (!boss) return;
    ctx.save();
    ctx.translate(boss.x, boss.y);

    const flash = boss.hitFlash > 0;
    const c1 = flash ? '#ffffff' : boss.color;
    const c2 = boss.accent2;

    // Aura glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ag = ctx.createRadialGradient(0, 0, 15, 0, 0, 125);
    ag.addColorStop(0, boss.phase >= 2 ? 'rgba(244, 63, 94, 0.32)' : 'rgba(56, 189, 248, 0.24)');
    ag.addColorStop(1, 'transparent');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(0, 0, 125, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Main Dreadnought Hull
    ctx.fillStyle = '#0b1224';
    ctx.strokeStyle = c1;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-72, 0);
    ctx.lineTo(-34, -56);
    ctx.lineTo(44, -76);
    ctx.lineTo(78, -32);
    ctx.lineTo(60, 0);
    ctx.lineTo(78, 32);
    ctx.lineTo(44, 76);
    ctx.lineTo(-34, 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rotating energy rings around reactor
    ctx.save();
    ctx.rotate(timeNow * (boss.phase >= 2 ? 3.2 : 1.5));
    ctx.strokeStyle = c2;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Central Reactor Core
    const pulse = 1 + Math.sin(timeNow * 14) * 0.1;
    const exposed = boss.parts.every((pt) => !pt.alive);
    ctx.fillStyle = flash ? '#ffffff' : exposed ? '#fef08a' : '#f43f5e';
    ctx.shadowColor = exposed ? '#fef08a' : '#f43f5e';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(-8, 0, 20 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Destructible Wing Parts
    for (const part of boss.parts) {
      if (!part.alive) {
        // Scorched socket
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(part.ox, part.oy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        continue;
      }
      ctx.save();
      ctx.translate(part.ox, part.oy);
      ctx.fillStyle = '#141e38';
      ctx.strokeStyle = part.hitFlash > 0 ? '#ffffff' : c2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(0, -24);
      ctx.lineTo(30, -14);
      ctx.lineTo(30, 14);
      ctx.lineTo(0, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = part.hitFlash > 0 ? '#ffffff' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(-8, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      // Part HP mini bar
      const pct = clamp(part.hp / part.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(-24, -34, 48, 5);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-24, -34, 48 * pct, 5);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawBeams() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const bm of beams) {
      ctx.save();
      ctx.translate(bm.x, bm.y);
      ctx.rotate(bm.angle);
      const len = W * 1.3;

      if (bm.timer < bm.chargeDur) {
        // Telegraph warning laser sightline!
        const frac = bm.timer / bm.chargeDur;
        const blink = 0.4 + Math.sin(timeNow * 40) * 0.35;
        ctx.strokeStyle = bm.color;
        ctx.globalAlpha = blink;
        ctx.lineWidth = 2 + frac * 3;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
        ctx.setLineDash([]);

        // Charging orb at emitter
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 4 + frac * 14, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Active blazing beam!
        const activeProg = (bm.timer - bm.chargeDur) / bm.activeDur;
        const fade = activeProg > 0.78 ? (1 - activeProg) / 0.22 : 1;
        const w = bm.width * fade * (0.92 + Math.sin(timeNow * 55) * 0.08);
        ctx.fillStyle = bm.color;
        ctx.globalAlpha = 0.75 * fade;
        ctx.fillRect(0, -w * 0.65, len, w * 1.3);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.95 * fade;
        ctx.fillRect(0, -w * 0.25, len, w * 0.5);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawEnemyBullets() {
    ctx.save();
    for (const b of eBullets) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;

      if (b.shape === 'needle') {
        const ang = Math.atan2(b.vy, b.vx);
        ctx.rotate(ang);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(b.r * 2.1, 0);
        ctx.lineTo(-b.r * 1.4, -b.r * 0.9);
        ctx.lineTo(-b.r * 1.4, b.r * 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(2, 0, b.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.shape === 'diamond') {
        ctx.rotate(timeNow * 6);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(0, -b.r * 1.35);
        ctx.lineTo(b.r * 1.35, 0);
        ctx.lineTo(0, b.r * 1.35);
        ctx.lineTo(-b.r * 1.35, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b.coreColor;
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawItems() {
    ctx.save();
    for (const it of items) {
      ctx.save();
      ctx.translate(it.x, it.y);
      if (it.type === 'gem') {
        ctx.rotate(timeNow * 5);
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(6, 0);
        ctx.lineTo(0, 7);
        ctx.lineTo(-6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1.5, -1.5, 3, 3);
      } else {
        const col = it.type === 'power' ? '#fbbf24' : it.type === 'shield' ? '#34d399' : '#c084fc';
        const lbl = it.type === 'power' ? 'P' : it.type === 'shield' ? 'S' : 'O';
        ctx.shadowColor = col;
        ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, 0, 1);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawShockwaves() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sw of shockwaves) {
      const a = sw.life / sw.maxLife;
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = sw.width * a;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const pt of particles) {
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'spark') {
        const ang = Math.atan2(pt.vy, pt.vx);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(ang);
        ctx.fillRect(-pt.r * 3, -pt.r * 0.45, pt.r * 6, pt.r * 0.9);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * a + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPopups() {
    ctx.save();
    ctx.textAlign = 'center';
    for (const pop of popups) {
      const a = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = `900 ${pop.size}px 'Segoe UI', sans-serif`;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 3;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }

  function drawBossHpBar() {
    const bx = 180;
    const bw = W - 360;
    const by = 16;
    const pct = clamp(boss.hp / boss.maxHp, 0, 1);

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx - 12, by - 4, bw + 24, 34, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 11px monospace';
    ctx.fillStyle = '#fda4af';
    ctx.textAlign = 'left';
    ctx.fillText(`${boss.name} — ${boss.title}`, bx, by + 9);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`PHASE ${boss.phase}`, bx + bw, by + 9);

    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(bx, by + 15, bw, 9);

    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#e11d48');
    g.addColorStop(0.5, '#f97316');
    g.addColorStop(1, '#fef08a');
    ctx.fillStyle = g;
    ctx.fillRect(bx, by + 15, bw * pct, 9);
    ctx.restore();
  }

  function drawBanner() {
    const a = bannerTimer > 0.4 ? 1 : bannerTimer / 0.4;
    const isWarn = bannerText.includes('WARNING');
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = isWarn ? 'rgba(136, 19, 55, 0.65)' : 'rgba(15, 23, 42, 0.68)';
    ctx.fillRect(0, H / 2 - 44, W, 88);
    ctx.fillStyle = isWarn ? '#f43f5e' : STAGES[stageIdx].accent;
    ctx.fillRect(0, H / 2 - 44, W, 3);
    ctx.fillRect(0, H / 2 + 41, W, 3);

    ctx.textAlign = 'center';
    ctx.font = '900 32px "Segoe UI", sans-serif';
    ctx.fillStyle = isWarn ? '#fda4af' : '#ffffff';
    ctx.fillText(bannerText, W / 2, H / 2 - 4);
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillStyle = isWarn ? '#fef08a' : '#cbd5e1';
    ctx.fillText(bannerSub, W / 2, H / 2 + 24);
    ctx.restore();
  }

  // ==================== OVERLAY SCREENS ====================
  function drawTitleScreen() {
    uiRects = [];

    // Preview ship cruising on left
    const demoY = H * 0.5 + Math.sin(timeNow * 2.2) * 18;
    drawShipGeometry(135, demoY, Math.cos(timeNow * 2.2) * 0.25, 0.95);

    ctx.save();
    ctx.textAlign = 'center';

    // Glow title
    ctx.font = '900 13px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('HYPER WIDESCREEN ARCADE SHOOTER', W / 2, 108);

    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 24;
    ctx.font = '900 56px "Segoe UI", sans-serif';
    const tg = ctx.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0);
    tg.addColorStop(0, '#f8fafc');
    tg.addColorStop(0.45, '#38bdf8');
    tg.addColorStop(1, '#fbbf24');
    ctx.fillStyle = tg;
    ctx.fillText('SOLARIS OVERDRIVE', W / 2, 166);
    ctx.shadowBlur = 0;

    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('3武装切替 × 位相パリィ × 波動キャノン — 3つの巨大要塞を突破せよ', W / 2, 200);

    // Difficulty cards
    const cardW = 210;
    const cardH = 84;
    const gap = 18;
    const startX = W / 2 - (cardW * 3 + gap * 2) / 2;
    const cardY = 236;

    DIFFS.forEach((d, idx) => {
      const cx = startX + idx * (cardW + gap);
      const selected = idx === diffIdx;
      ctx.fillStyle = selected ? 'rgba(15, 23, 42, 0.95)' : 'rgba(15, 23, 42, 0.62)';
      ctx.strokeStyle = selected ? d.color : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(cx, cardY, cardW, cardH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = d.color;
      ctx.font = '900 18px monospace';
      ctx.fillText(d.label, cx + cardW / 2, cardY + 32);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.fillText(d.desc, cx + cardW / 2, cardY + 58);

      uiRects.push({
        x: cx, y: cardY, w: cardW, h: cardH,
        onClick: () => { diffIdx = idx; audio.playUiSelect(); },
      });
    });

    // Launch Button
    const btnW = 290;
    const btnH = 54;
    const btnX = W / 2 - btnW / 2;
    const btnY = 352;
    const pulse = 0.85 + Math.sin(timeNow * 6) * 0.15;
    const bg = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY + btnH);
    bg.addColorStop(0, '#0284c7');
    bg.addColorStop(0.5, '#38bdf8');
    bg.addColorStop(1, '#f43f5e');
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = bg;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 12);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px "Segoe UI", sans-serif';
    ctx.fillText('▶  LAUNCH MISSION', W / 2, btnY + 34);

    uiRects.push({
      x: btnX, y: btnY, w: btnW, h: btnH,
      onClick: () => startNewGame(),
    });

    // Feature badges at bottom
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('操作: [WASD / 矢印 / マウスドラッグ] 移動   [1/2/3 / Q] 武装切替   [SHIFT / 右クリック] 位相ダッシュ＆弾パリィ   [SPACE] 波動キャノン', W / 2, 452);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 13px monospace';
    ctx.fillText(`HIGH SCORE: ${hiScore.toLocaleString()}   |   [ENTER] / CLICK TO START`, W / 2, 488);

    ctx.restore();
  }

  function drawPauseOverlay() {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px monospace';
    ctx.fillText('PAUSED', W / 2, H / 2 - 12);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 15px "Segoe UI", sans-serif';
    ctx.fillText('[P] キーまたはポーズボタンで再開', W / 2, H / 2 + 26);
    ctx.restore();
  }

  function drawUpgradeOverlay() {
    uiRects = [];
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.font = '900 34px "Segoe UI", sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`STAGE ${stageIdx + 1} CLEAR!!`, W / 2, 92);

    if (stageClearStats) {
      ctx.font = '700 15px monospace';
      ctx.fillStyle = '#38bdf8';
      const nm = stageClearStats.noMiss ? '  ★ NO-DAMAGE BONUS INCLUDED!' : '';
      ctx.fillText(`CLEAR BONUS +${stageClearStats.stageBonus.toLocaleString()}${nm}`, W / 2, 126);
    }

    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('次ステージへ向けた機体強化を選択してください（クリック または [1][2][3]）', W / 2, 168);

    const cw = 262;
    const ch = 190;
    const gap = 22;
    const sx = W / 2 - (cw * 3 + gap * 2) / 2;
    const cy = 204;

    UPGRADES.forEach((u, idx) => {
      const x = sx + idx * (cw + gap);
      const hovered = upgradeHoverIdx === idx;
      ctx.fillStyle = hovered ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = hovered ? '#ffffff' : u.color;
      ctx.lineWidth = hovered ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(x, cy, cw, ch, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = u.color;
      ctx.font = '900 13px monospace';
      ctx.fillText(`[${u.key}]  UPGRADE`, x + cw / 2, cy + 34);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 17px "Segoe UI", sans-serif';
      ctx.fillText(u.title, x + cw / 2, cy + 72);

      ctx.fillStyle = u.color;
      ctx.font = '700 14px "Segoe UI", sans-serif';
      ctx.fillText(u.jp, x + cw / 2, cy + 104);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.fillText(u.desc, x + cw / 2, cy + 144);

      uiRects.push({
        x, y: cy, w: cw, h: ch,
        onClick: () => applyUpgrade(u.id),
      });
    });

    ctx.restore();
  }

  function drawEndOverlay(victory) {
    uiRects = [];
    const rank = computeRank();
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';

    ctx.font = '900 44px "Segoe UI", sans-serif';
    ctx.fillStyle = victory ? '#fef08a' : '#f43f5e';
    ctx.fillText(victory ? 'MISSION ACCOMPLISHED!' : 'GAME OVER', W / 2, 110);

    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      victory ? '全3ステージ・星界要塞シンギュラリティを完全制圧！' : `STAGE ${stageIdx + 1} (${STAGES[stageIdx].name}) で撃墜`,
      W / 2,
      146
    );

    // Stats box
    const bw = 540;
    const bh = 188;
    const bx = W / 2 - bw / 2;
    const by = 172;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = victory ? 'rgba(254, 240, 138, 0.45)' : 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    // Left stats
    ctx.textAlign = 'left';
    ctx.font = '700 14px monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('FINAL SCORE', bx + 28, by + 40);
    ctx.fillText('HIGH SCORE', bx + 28, by + 72);
    ctx.fillText('MAX MULTIPLIER', bx + 28, by + 104);
    ctx.fillText('GRAZE / PARRY', bx + 28, by + 136);
    ctx.fillText('ENEMIES DESTROYED', bx + 28, by + 168);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(score.toLocaleString(), bx + 335, by + 40);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(hiScore.toLocaleString(), bx + 335, by + 72);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`×${maxMultReached.toFixed(1)}`, bx + 335, by + 104);
    ctx.fillStyle = '#34d399';
    ctx.fillText(`${grazeCount} / ${parryCount}`, bx + 335, by + 136);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(String(killsCount), bx + 335, by + 168);

    // Rank badge on right of stats box
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 12px monospace';
    ctx.fillText('PILOT RANK', bx + 442, by + 48);
    ctx.fillStyle = rank.color;
    ctx.font = '900 68px "Segoe UI", sans-serif';
    ctx.fillText(rank.grade, bx + 442, by + 124);
    ctx.font = '700 11px monospace';
    ctx.fillText(rank.title, bx + 442, by + 158);

    // Buttons
    const b1 = { x: W / 2 - 220, y: 392, w: 205, h: 48 };
    const b2 = { x: W / 2 + 15,  y: 392, w: 205, h: 48 };

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(b1.x, b1.y, b1.w, b1.h, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px "Segoe UI", sans-serif';
    ctx.fillText('↻ RETRY MISSION', b1.x + b1.w / 2, b1.y + 30);

    ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(b2.x, b2.y, b2.w, b2.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('TITLE SCREEN', b2.x + b2.w / 2, b2.y + 30);

    uiRects.push({ ...b1, onClick: () => startNewGame() });
    uiRects.push({
      ...b2,
      onClick: () => {
        state = 'TITLE';
        stageIdx = 0;
        audio.playBgm('title');
      },
    });

    ctx.restore();
  }

  // ==================== HUD DOM SYNC ====================
  let lastHudSync = 0;
  function updateHudDOM() {
    const now = performance.now();
    if (now - lastHudSync < 55 && state === 'PLAYING') return;
    lastHudSync = now;

    hudScore.textContent = score.toLocaleString().padStart(9, '0');
    hudHiScore.textContent = hiScore.toLocaleString().padStart(9, '0');
    hudMult.textContent = `×${multiplier.toFixed(1)}`;
    hudGraze.textContent = `GRAZE ${grazeCount} · PARRY ${parryCount}`;
    hudChainBar.style.width = `${clamp((chainTimer / 4.2) * 100, 0, 100)}%`;

    const st = STAGES[stageIdx];
    hudStage.textContent = `STAGE ${st.id}`;
    hudStageName.textContent = st.name;

    if (player) {
      const od = Math.round(player.overdrive);
      hudOverdriveBar.style.width = `${od}%`;
      hudOverdrivePct.textContent = od >= 100 ? 'MAX READY!' : od >= 50 ? `${od}% READY` : `${od}%`;
      hudOverdrivePct.style.color = od >= 100 ? '#fef08a' : od >= 50 ? '#38bdf8' : '#94a3b8';

      hudPowerLv.textContent = `LV.${player.powerLv}`;

      wpillVulcan.className = 'wpill' + (player.weaponIdx === 0 ? ' active-vulcan' : '');
      wpillLaser.className  = 'wpill' + (player.weaponIdx === 1 ? ' active-laser' : '');
      wpillDrone.className  = 'wpill' + (player.weaponIdx === 2 ? ' active-drone' : '');

      // Shield pips
      let html = '';
      for (let i = 0; i < player.maxShield; i++) {
        html += `<span class="shield-pip${i >= player.shield ? ' empty' : ''}"></span>`;
      }
      hudShieldPips.innerHTML = html;
    }
  }

  // ==================== INPUT EVENTS ====================
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    keys.add(code);

    if (code === 'KeyM') {
      const m = audio.toggleMute();
      muteBtn.textContent = m ? '🔇 MUTED' : '🔊 SOUND ON';
      return;
    }

    if (state === 'TITLE') {
      if (code === 'ArrowLeft' || code === 'KeyA') {
        diffIdx = (diffIdx + DIFFS.length - 1) % DIFFS.length;
        audio.playUiSelect();
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        diffIdx = (diffIdx + 1) % DIFFS.length;
        audio.playUiSelect();
      } else if (code === 'Enter' || code === 'Space') {
        startNewGame();
      }
      return;
    }

    if (state === 'UPGRADE') {
      if (code === 'Digit1') applyUpgrade('shield');
      else if (code === 'Digit2') applyUpgrade('damage');
      else if (code === 'Digit3') applyUpgrade('chrono');
      return;
    }

    if (state === 'GAME_OVER' || state === 'VICTORY') {
      if (code === 'Enter' || code === 'Space') startNewGame();
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      togglePause();
      return;
    }

    if (state !== 'PLAYING') return;

    if (code === 'Digit1') switchWeapon(0);
    else if (code === 'Digit2') switchWeapon(1);
    else if (code === 'Digit3') switchWeapon(2);
    else if (code === 'KeyQ' || code === 'KeyC') switchWeapon(player.weaponIdx + 1);
    else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') triggerPhaseDash();
    else if (code === 'Space' || code === 'KeyX') triggerWaveCannon();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener('pointerdown', (e) => {
    audio.init();
    const pos = getCanvasCoords(e);
    if (e.button === 2) {
      triggerPhaseDash();
      return;
    }

    // Check clickable overlay buttons
    for (const r of uiRects) {
      if (pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h) {
        r.onClick();
        return;
      }
    }

    if (state === 'PLAYING') {
      pointerActive = true;
      pointerX = pos.x;
      pointerY = pos.y;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const pos = getCanvasCoords(e);
    if (state === 'UPGRADE') {
      upgradeHoverIdx = -1;
      uiRects.forEach((r, idx) => {
        if (pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h) {
          upgradeHoverIdx = idx;
        }
      });
    }
    if (state === 'PLAYING' && (e.buttons & 1 || e.pointerType === 'touch')) {
      pointerActive = true;
      pointerX = pos.x;
      pointerY = pos.y;
    }
  });

  canvas.addEventListener('pointerup', () => {
    pointerActive = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // HUD Button bindings
  function togglePause() {
    if (state === 'PLAYING') {
      state = 'PAUSED';
      pauseBtn.textContent = '▶ RESUME';
    } else if (state === 'PAUSED') {
      state = 'PLAYING';
      pauseBtn.textContent = '⏸ PAUSE';
    }
  }

  muteBtn.addEventListener('click', () => {
    audio.init();
    const m = audio.toggleMute();
    muteBtn.textContent = m ? '🔇 MUTED' : '🔊 SOUND ON';
  });

  bgmSlider.addEventListener('input', () => {
    audio.init();
    audio.setBgmVolume(Number(bgmSlider.value) / 100);
  });

  seSlider.addEventListener('input', () => {
    audio.init();
    audio.setSeVolume(Number(seSlider.value) / 100);
  });

  pauseBtn.addEventListener('click', togglePause);
  wpillVulcan.addEventListener('click', () => switchWeapon(0));
  wpillLaser.addEventListener('click', () => switchWeapon(1));
  wpillDrone.addEventListener('click', () => switchWeapon(2));

  btnMobileDash.addEventListener('click', triggerPhaseDash);
  btnMobileWeapon.addEventListener('click', () => player && switchWeapon(player.weaponIdx + 1));
  btnMobileCannon.addEventListener('click', triggerWaveCannon);

  // ==================== MAIN LOOP ====================
  let lastTs = performance.now();
  function loop(ts) {
    const rawDt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(rawDt);
    render();
    requestAnimationFrame(loop);
  }

  initBg();
  hudHiScore.textContent = hiScore.toLocaleString().padStart(9, '0');
  requestAnimationFrame(loop);
})();
