// AETHER VALKYRIE — Hyper Bullet-Hell Shooter Engine
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  const audio = window.AetherAudio;

  // HUD Elements
  const hudScore = document.getElementById('hudScore');
  const hudHiScore = document.getElementById('hudHiScore');
  const hudMult = document.getElementById('hudMult');
  const hudGraze = document.getElementById('hudGraze');
  const hudChainBar = document.getElementById('hudChainBar');
  const hudPower = document.getElementById('hudPower');
  const hudPowerBar = document.getElementById('hudPowerBar');
  const hudStage = document.getElementById('hudStage');
  const hudStageName = document.getElementById('hudStageName');
  const hudLives = document.getElementById('hudLives');
  const hudBombs = document.getElementById('hudBombs');
  const hudOverdriveBar = document.getElementById('hudOverdriveBar');
  const hudOverdriveText = document.getElementById('hudOverdriveText');

  const muteBtn = document.getElementById('muteBtn');
  const volSlider = document.getElementById('volSlider');
  const pauseBtn = document.getElementById('pauseBtn');
  const btnMobileFocus = document.getElementById('btnMobileFocus');
  const btnMobileBurst = document.getElementById('btnMobileBurst');

  const STORAGE_KEY = 'aether_valkyrie_hiscore_v1';
  let hiScore = Number(localStorage.getItem(STORAGE_KEY) || 0);

  const DIFFICULTIES = {
    NORMAL: { label: 'NORMAL', bulletSpeed: 0.88, fireRate: 0.85, hpScale: 0.9, scoreMult: 1.0, color: '#38bdf8' },
    HARD: { label: 'HARD', bulletSpeed: 1.08, fireRate: 1.12, hpScale: 1.15, scoreMult: 1.5, color: '#fbbf24' },
    NIGHTMARE: { label: 'NIGHTMARE', bulletSpeed: 1.32, fireRate: 1.45, hpScale: 1.4, scoreMult: 2.2, color: '#f43f5e' },
  };
  const DIFF_KEYS = ['NORMAL', 'HARD', 'NIGHTMARE'];
  let selectedDiffIdx = 0;

  const STAGES = [
    { id: 1, name: 'NEON ORBIT', bgTop: '#040a1c', bgBot: '#091938', accent: '#38bdf8', bgm: 'stage1', bossName: 'AEGIS SENTINEL', bossSub: 'VALKYRIE-01' },
    { id: 2, name: 'CRIMSON NEBULA', bgTop: '#160512', bgBot: '#2e0a1a', accent: '#fb7185', bgm: 'stage2', bossName: 'SOLAR FLARE', bossSub: 'SERAPHIM-02' },
    { id: 3, name: 'VOID CITADEL', bgTop: '#090318', bgBot: '#1d0b3b', accent: '#c084fc', bgm: 'stage3', bossName: 'ARCHON-OMEGA', bossSub: 'ECLIPSE CORE' },
  ];

  // Input State
  const keys = new Set();
  let mobileFocusHeld = false;

  // Game State
  let state = 'TITLE'; // TITLE | PLAYING | PAUSED | STAGE_CLEAR | VICTORY | GAME_OVER
  let score = 0;
  let stageIdx = 0;
  let stageTimer = 0;
  let waveCursor = 0;
  let grazeCount = 0;
  let multiplier = 1.0;
  let chainTimer = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let flashAlpha = 0;
  let flashColor = '#ffffff';
  let slowMoTimer = 0;
  let warningTimer = 0;
  let bannerText = '';
  let bannerSub = '';
  let bannerTimer = 0;
  let clearBonusData = null;

  // Entities
  let player = null;
  let pBullets = [];
  let eBullets = [];
  let enemies = [];
  let boss = null;
  let particles = [];
  let shockwaves = [];
  let items = [];
  let popups = [];
  let stars = [];
  let nebulae = [];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function dist2(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
  }

  function initBackground() {
    stars = [];
    for (let i = 0; i < 110; i++) {
      const layer = i < 55 ? 1 : i < 90 ? 2 : 3;
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        layer,
        size: layer === 1 ? 1.1 : layer === 2 ? 1.8 : 2.6,
        speed: layer === 1 ? 35 : layer === 2 ? 85 : 170,
        alpha: layer === 1 ? 0.35 : layer === 2 ? 0.65 : 0.95,
      });
    }
    nebulae = [];
    for (let i = 0; i < 6; i++) {
      nebulae.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(120, 230),
        speed: rand(18, 36),
        hueOffset: rand(-20, 20),
      });
    }
  }

  function createPlayer() {
    return {
      x: W / 2,
      y: H - 100,
      vx: 0,
      vy: 0,
      radius: 4,
      grazeRadius: 26,
      lives: 3,
      bombs: 3,
      power: 1, // 1..5
      powerProgress: 0, // 0..100
      overdrive: 0, // 0..100
      burstTimer: 0,
      invulnTimer: 2.0,
      fireCd: 0,
      missileCd: 0,
      focus: false,
      droneAngle: 0,
      tilt: 0,
    };
  }

  function addShake(mag, dur = 0.25) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  function addFlash(color, alpha = 0.5) {
    flashColor = color;
    flashAlpha = Math.max(flashAlpha, alpha);
  }

  function spawnPopup(x, y, text, color = '#fff', size = 13) {
    popups.push({ x, y, text, color, size, life: 0.85, maxLife: 0.85, vy: -38 });
  }

  function spawnShockwave(x, y, maxR, color, width = 4, dur = 0.45) {
    shockwaves.push({ x, y, r: 8, maxR, color, width, life: dur, maxLife: dur });
  }

  function spawnParticles(x, y, count, color, speedMin = 40, speedMax = 240, sizeMin = 1.5, sizeMax = 4.5, lifeMin = 0.2, lifeMax = 0.65) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(speedMin, speedMax);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: rand(sizeMin, sizeMax),
        color,
        life: rand(lifeMin, lifeMax),
        maxLife: lifeMax,
        drag: 0.96,
      });
    }
  }

  function spawnItem(x, y, type) {
    items.push({
      x: clamp(x, 20, W - 20),
      y,
      vx: rand(-35, 35),
      vy: -95,
      type, // 'gem' | 'power' | 'bomb' | 'life'
      magnet: false,
      life: 14,
      pulse: Math.random() * Math.PI * 2,
    });
  }

  function addScore(base) {
    const diff = DIFFICULTIES[DIFF_KEYS[selectedDiffIdx]];
    const gained = Math.round(base * multiplier * diff.scoreMult);
    score += gained;
    if (score > hiScore) {
      hiScore = score;
      localStorage.setItem(STORAGE_KEY, String(hiScore));
    }
    return gained;
  }

  function boostMultiplier(amount) {
    multiplier = clamp(multiplier + amount, 1.0, 8.0);
    chainTimer = 3.2;
  }

  // --- Stage Wave Script Generator ---
  function buildStageWaves(sIdx) {
    const d = DIFFICULTIES[DIFF_KEYS[selectedDiffIdx]];
    const hp = d.hpScale;
    const waves = [];

    if (sIdx === 0) {
      waves.push({ t: 1.0, fn: () => spawnLineFormation('scout', 6, 70, -30, 75, 0, 18 * hp) });
      waves.push({ t: 4.0, fn: () => spawnVFormation('striker', 5, W / 2, -40, 24 * hp) });
      waves.push({ t: 7.5, fn: () => { spawnEnemy('turret', 120, -40, 110 * hp); spawnEnemy('turret', W - 120, -40, 110 * hp); } });
      waves.push({ t: 11.5, fn: () => spawnLineFormation('scout', 8, 50, -30, 65, 0, 20 * hp) });
      waves.push({ t: 15.0, fn: () => spawnEnemy('cruiser', W / 2, -60, 320 * hp) });
      waves.push({ t: 21.0, fn: () => { spawnLineFormation('striker', 4, 80, -30, 50, 0, 26 * hp); spawnLineFormation('striker', 4, W - 80, -30, -50, 0, 26 * hp); } });
      waves.push({ t: 26.0, fn: () => { spawnEnemy('turret', W * 0.25, -40, 130 * hp); spawnEnemy('turret', W * 0.75, -40, 130 * hp); } });
      waves.push({ t: 31.0, fn: () => spawnEnemy('cruiser', W * 0.35, -60, 340 * hp) });
      waves.push({ t: 32.0, fn: () => spawnEnemy('cruiser', W * 0.65, -60, 340 * hp) });
      waves.push({ t: 40.0, fn: () => triggerBoss(0) });
    } else if (sIdx === 1) {
      waves.push({ t: 1.0, fn: () => spawnVFormation('striker', 7, W / 2, -40, 28 * hp) });
      waves.push({ t: 4.5, fn: () => { spawnEnemy('ringShip', 130, -40, 150 * hp); spawnEnemy('ringShip', W - 130, -40, 150 * hp); } });
      waves.push({ t: 9.0, fn: () => spawnLineFormation('interceptor', 7, 60, -30, 72, 0, 24 * hp) });
      waves.push({ t: 13.5, fn: () => spawnEnemy('cruiser', W / 2, -60, 420 * hp) });
      waves.push({ t: 19.0, fn: () => { spawnEnemy('turret', 100, -40, 160 * hp); spawnEnemy('turret', W / 2, -60, 180 * hp); spawnEnemy('turret', W - 100, -40, 160 * hp); } });
      waves.push({ t: 25.0, fn: () => spawnLineFormation('interceptor', 8, 55, -30, 64, 0, 28 * hp) });
      waves.push({ t: 29.0, fn: () => { spawnEnemy('ringShip', 150, -40, 180 * hp); spawnEnemy('ringShip', W - 150, -40, 180 * hp); } });
      waves.push({ t: 34.0, fn: () => spawnEnemy('cruiser', W * 0.3, -60, 440 * hp) });
      waves.push({ t: 35.0, fn: () => spawnEnemy('cruiser', W * 0.7, -60, 440 * hp) });
      waves.push({ t: 43.0, fn: () => triggerBoss(1) });
    } else {
      waves.push({ t: 1.0, fn: () => spawnLineFormation('interceptor', 9, 50, -30, 56, 0, 32 * hp) });
      waves.push({ t: 4.5, fn: () => { spawnEnemy('ringShip', 110, -40, 190 * hp); spawnEnemy('ringShip', W - 110, -40, 190 * hp); } });
      waves.push({ t: 9.0, fn: () => spawnEnemy('cruiser', W / 2, -60, 520 * hp) });
      waves.push({ t: 14.5, fn: () => { spawnVFormation('striker', 6, W * 0.3, -40, 34 * hp); spawnVFormation('striker', 6, W * 0.7, -40, 34 * hp); } });
      waves.push({ t: 20.0, fn: () => { spawnEnemy('turret', 90, -40, 200 * hp); spawnEnemy('ringShip', W / 2, -50, 240 * hp); spawnEnemy('turret', W - 90, -40, 200 * hp); } });
      waves.push({ t: 26.5, fn: () => spawnLineFormation('interceptor', 10, 42, -30, 52, 0, 34 * hp) });
      waves.push({ t: 31.5, fn: () => { spawnEnemy('cruiser', W * 0.28, -60, 520 * hp); spawnEnemy('cruiser', W * 0.72, -60, 520 * hp); } });
      waves.push({ t: 39.0, fn: () => { spawnEnemy('ringShip', 140, -40, 220 * hp); spawnEnemy('ringShip', W - 140, -40, 220 * hp); } });
      waves.push({ t: 45.0, fn: () => triggerBoss(2) });
    }
    return waves;
  }

  let currentWaves = [];

  function spawnLineFormation(type, count, startX, startY, stepX, stepY, hp) {
    for (let i = 0; i < count; i++) {
      spawnEnemy(type, startX + i * stepX, startY + i * stepY - Math.abs(i - count / 2) * 14, hp, i * 0.2);
    }
  }

  function spawnVFormation(type, count, cx, cy, hp) {
    const mid = Math.floor(count / 2);
    for (let i = 0; i < count; i++) {
      const offset = i - mid;
      spawnEnemy(type, cx + offset * 44, cy - Math.abs(offset) * 28, hp, Math.abs(offset) * 0.15);
    }
  }

  function spawnEnemy(type, x, y, hp, delay = 0) {
    const configs = {
      scout: { r: 15, score: 250, speed: 155, color: '#38bdf8', shootCd: 1.4, drop: 'gem' },
      striker: { r: 17, score: 380, speed: 125, color: '#22d3ee', shootCd: 1.2, drop: 'gem' },
      interceptor: { r: 16, score: 450, speed: 195, color: '#fb7185', shootCd: 1.0, drop: 'gem' },
      turret: { r: 24, score: 900, speed: 68, color: '#fbbf24', shootCd: 1.35, drop: 'power' },
      ringShip: { r: 26, score: 1200, speed: 75, color: '#c084fc', shootCd: 1.8, drop: 'power' },
      cruiser: { r: 38, score: 2800, speed: 48, color: '#f43f5e', shootCd: 1.45, drop: 'bomb' },
    };
    const cfg = configs[type] || configs.scout;
    enemies.push({
      type,
      x: clamp(x, 30, W - 30),
      y,
      r: cfg.r,
      hp,
      maxHp: hp,
      score: cfg.score,
      speed: cfg.speed,
      color: cfg.color,
      shootCd: cfg.shootCd + delay,
      age: -delay,
      hitFlash: 0,
      drop: cfg.drop,
      phaseSeed: Math.random() * Math.PI * 2,
    });
  }

  function fireEnemyBullet(x, y, vx, vy, r = 5, color = '#fb7185', shape = 'orb') {
    const diff = DIFFICULTIES[DIFF_KEYS[selectedDiffIdx]];
    eBullets.push({
      x,
      y,
      vx: vx * diff.bulletSpeed,
      vy: vy * diff.bulletSpeed,
      r,
      color,
      shape,
      grazed: false,
      age: 0,
    });
  }

  function fireAimed(x, y, speed, spreadCount = 1, spreadAngle = 0.2, color = '#fb7185', r = 5) {
    const baseAng = Math.atan2(player.y - y, player.x - x);
    const half = (spreadCount - 1) / 2;
    for (let i = 0; i < spreadCount; i++) {
      const a = baseAng + (i - half) * spreadAngle;
      fireEnemyBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, r, color, 'orb');
    }
  }

  function fireRing(x, y, count, speed, angleOffset = 0, color = '#c084fc', r = 5, shape = 'orb') {
    for (let i = 0; i < count; i++) {
      const a = angleOffset + (i / count) * Math.PI * 2;
      fireEnemyBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, r, color, shape);
    }
  }

  // --- Boss System ---
  function triggerBoss(sIdx) {
    const stg = STAGES[sIdx];
    warningTimer = 2.6;
    audio.playWarning();
    audio.startBgm('boss');

    const diff = DIFFICULTIES[DIFF_KEYS[selectedDiffIdx]];
    const phases = sIdx === 0 ? 2 : sIdx === 1 ? 2 : 3;
    const baseHp = (sIdx === 0 ? 1800 : sIdx === 1 ? 2500 : 3200) * diff.hpScale;

    boss = {
      stageIdx: sIdx,
      name: stg.bossName,
      sub: stg.bossSub,
      x: W / 2,
      y: -90,
      targetY: 135,
      r: 48,
      phase: 0,
      totalPhases: phases,
      hp: baseHp,
      maxHp: baseHp,
      phaseHp: baseHp,
      age: 0,
      patternTimer: 0,
      angleAcc: 0,
      hitFlash: 0,
      entering: true,
      dying: false,
      deathTimer: 0,
    };
  }

  function updateBoss(dt) {
    if (!boss) return;
    boss.age += dt;
    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt * 6);

    if (boss.dying) {
      boss.deathTimer -= dt;
      if (Math.random() < 0.45) {
        const ox = rand(-55, 55);
        const oy = rand(-45, 45);
        spawnParticles(boss.x + ox, boss.y + oy, 18, '#fbbf24', 60, 260, 2, 5, 0.25, 0.7);
        spawnShockwave(boss.x + ox, boss.y + oy, rand(50, 110), '#f43f5e', 3, 0.35);
        audio.playExplosion('medium');
        addShake(7, 0.15);
      }
      if (boss.deathTimer <= 0) {
        const bx = boss.x;
        const by = boss.y;
        spawnParticles(bx, by, 90, '#38bdf8', 80, 420, 2, 7, 0.4, 1.2);
        spawnParticles(bx, by, 70, '#fde047', 60, 340, 2, 6, 0.4, 1.1);
        spawnShockwave(bx, by, 320, '#ffffff', 8, 0.7);
        spawnShockwave(bx, by, 240, '#38bdf8', 5, 0.6);
        audio.playExplosion('boss');
        addShake(16, 0.55);
        addFlash('#ffffff', 0.75);
        slowMoTimer = 0.55;

        const pts = addScore(15000 * (boss.stageIdx + 1));
        spawnPopup(bx, by, `BOSS DESTROYED +${pts}`, '#fde047', 16);

        // Convert remaining bullets to gems
        for (const eb of eBullets) {
          spawnItem(eb.x, eb.y, 'gem');
        }
        eBullets = [];

        for (let i = 0; i < 18; i++) {
          spawnItem(bx + rand(-60, 60), by + rand(-40, 40), 'gem');
        }

        boss = null;
        completeStage();
      }
      return;
    }

    if (boss.entering) {
      boss.y += (boss.targetY - boss.y) * Math.min(1, dt * 2.5);
      if (Math.abs(boss.y - boss.targetY) < 2) {
        boss.entering = false;
      }
      return;
    }

    // Horizontal figure-8 patrol
    boss.x = W / 2 + Math.sin(boss.age * 0.9) * 145;
    boss.y = boss.targetY + Math.sin(boss.age * 1.8) * 18;

    const diff = DIFFICULTIES[DIFF_KEYS[selectedDiffIdx]];
    boss.patternTimer += dt * diff.fireRate;
    boss.angleAcc += dt * (1.6 + boss.phase * 0.7);

    // Boss bullet patterns per stage & phase
    if (boss.stageIdx === 0) {
      if (boss.phase === 0) {
        if (boss.patternTimer > 0.55) {
          boss.patternTimer = 0;
          fireRing(boss.x, boss.y, 14, 165, boss.angleAcc, '#38bdf8', 5.5);
          fireAimed(boss.x, boss.y + 20, 230, 3, 0.22, '#fb7185', 6);
        }
      } else {
        if (boss.patternTimer > 0.22) {
          boss.patternTimer = 0;
          fireRing(boss.x, boss.y, 6, 190, boss.angleAcc * 2.2, '#f43f5e', 5.5, 'diamond');
          if (Math.random() < 0.35) {
            fireAimed(boss.x, boss.y + 15, 250, 5, 0.16, '#fde047', 5);
          }
        }
      }
    } else if (boss.stageIdx === 1) {
      if (boss.phase === 0) {
        if (boss.patternTimer > 0.38) {
          boss.patternTimer = 0;
          fireRing(boss.x, boss.y, 16, 175, Math.sin(boss.age * 2) * 1.2, '#fb923c', 5.5);
          fireAimed(boss.x - 36, boss.y + 10, 235, 2, 0.14, '#fde047', 5);
          fireAimed(boss.x + 36, boss.y + 10, 235, 2, 0.14, '#fde047', 5);
        }
      } else {
        if (boss.patternTimer > 0.16) {
          boss.patternTimer = 0;
          fireRing(boss.x, boss.y, 5, 210, boss.angleAcc * 3.1, '#f43f5e', 5.5, 'diamond');
          fireRing(boss.x, boss.y, 5, 160, -boss.angleAcc * 2.4, '#fbbf24', 5);
        }
      }
    } else {
      // Final Boss: 3 phases
      if (boss.phase === 0) {
        if (boss.patternTimer > 0.34) {
          boss.patternTimer = 0;
          fireRing(boss.x, boss.y, 18, 185, boss.angleAcc, '#c084fc', 5.5);
          fireAimed(boss.x, boss.y + 20, 260, 5, 0.18, '#38bdf8', 5.5, 'diamond');
        }
      } else if (boss.phase === 1) {
        if (boss.patternTimer > 0.2) {
          boss.patternTimer = 0;
          fireRing(boss.x, boss.y, 8, 200, boss.angleAcc * 2.5, '#f43f5e', 5.5, 'diamond');
          fireRing(boss.x, boss.y, 8, 145, -boss.angleAcc * 1.9, '#38bdf8', 5);
        }
      } else {
        // Desperation rainbow storm
        if (boss.patternTimer > 0.13) {
          boss.patternTimer = 0;
          const colors = ['#f43f5e', '#fb923c', '#fde047', '#34d399', '#38bdf8', '#c084fc'];
          const c = colors[Math.floor(boss.age * 10) % colors.length];
          fireRing(boss.x, boss.y, 7, 215, boss.angleAcc * 3.6, c, 5.5, 'diamond');
          if (Math.random() < 0.3) {
            fireAimed(boss.x, boss.y, 275, 3, 0.24, '#ffffff', 6);
          }
        }
      }
    }
  }

  function damageBoss(dmg) {
    if (!boss || boss.dying || boss.entering) return;
    boss.hp -= dmg;
    boss.hitFlash = 1;
    audio.playHit();

    if (boss.hp <= 0) {
      if (boss.phase + 1 < boss.totalPhases) {
        boss.phase++;
        boss.hp = boss.phaseHp;
        audio.playPhaseBreak();
        addShake(10, 0.3);
        addFlash('#38bdf8', 0.45);
        spawnShockwave(boss.x, boss.y, 260, '#38bdf8', 6, 0.5);
        spawnPopup(boss.x, boss.y - 30, 'PHASE BREAK!', '#38bdf8', 15);
        // Cancel bullets into gems
        for (const eb of eBullets) {
          spawnItem(eb.x, eb.y, 'gem');
        }
        eBullets = [];
      } else {
        boss.hp = 0;
        boss.dying = true;
        boss.deathTimer = 1.6;
        eBullets = [];
        audio.stopBgm();
      }
    }
  }

  // --- Player Actions ---
  function triggerBurst() {
    if (state !== 'PLAYING' || !player) return;
    if (player.burstTimer > 0) return;

    const useOverdrive = player.overdrive >= 100;
    if (!useOverdrive && player.bombs <= 0) return;

    if (useOverdrive) {
      player.overdrive = 0;
      spawnPopup(player.x, player.y - 30, 'OVERDRIVE BURST!!', '#f43f5e', 16);
    } else {
      player.bombs--;
      spawnPopup(player.x, player.y - 30, 'AETHER BURST!!', '#38bdf8', 16);
    }

    player.burstTimer = 2.6;
    player.invulnTimer = Math.max(player.invulnTimer, 2.8);
    audio.playBurst();
    addShake(14, 0.45);
    addFlash('#e0f2fe', 0.65);
    spawnShockwave(player.x, player.y, 520, '#38bdf8', 10, 0.6);
    spawnShockwave(player.x, player.y, 380, '#f43f5e', 6, 0.5);
    spawnParticles(player.x, player.y, 60, '#38bdf8', 120, 440, 2, 5.5, 0.3, 0.9);

    // Convert all enemy bullets to magnet gems
    for (const eb of eBullets) {
      spawnParticles(eb.x, eb.y, 3, '#fde047', 20, 90, 1.5, 3, 0.15, 0.35);
      const item = {
        x: eb.x,
        y: eb.y,
        vx: 0,
        vy: -40,
        type: 'gem',
        magnet: true,
        life: 10,
        pulse: 0,
      };
      items.push(item);
    }
    eBullets = [];

    // Damage all enemies & boss
    for (let i = enemies.length - 1; i >= 0; i--) {
      damageEnemy(enemies[i], 180, i);
    }
    if (boss) damageBoss(260);
  }

  function hitPlayer() {
    if (!player || player.invulnTimer > 0) return;

    audio.playPlayerHit();
    addShake(16, 0.5);
    addFlash('#f43f5e', 0.7);
    spawnShockwave(player.x, player.y, 220, '#f43f5e', 7, 0.45);
    spawnParticles(player.x, player.y, 50, '#f43f5e', 80, 340, 2, 5.5, 0.3, 0.85);

    player.lives--;
    multiplier = Math.max(1.0, +(multiplier * 0.5).toFixed(1));
    if (player.power > 1) player.power--;
    player.powerProgress = 0;

    // Clear nearby bullets around hit position and respawn position
    const hitX = player.x;
    const hitY = player.y;

    if (player.lives <= 0) {
      eBullets = eBullets.filter((b) => dist2(b.x, b.y, hitX, hitY) > 160 * 160);
      state = 'GAME_OVER';
      audio.stopBgm();
      return;
    }

    player.invulnTimer = 2.6;
    player.x = W / 2;
    player.y = H - 90;
    eBullets = eBullets.filter(
      (b) => dist2(b.x, b.y, hitX, hitY) > 160 * 160 && dist2(b.x, b.y, player.x, player.y) > 160 * 160
    );
    spawnPopup(player.x, player.y - 25, 'SHIELD LOST!', '#f43f5e', 14);
  }

  function firePlayerWeapons() {
    const burstMul = player.burstTimer > 0 ? 1.8 : 1.0;
    const pwr = player.power;

    if (player.focus) {
      // Focused Plasma Laser + Homing Missiles
      const dmg = (14 + pwr * 3.5) * burstMul;
      pBullets.push({ x: player.x - 6, y: player.y - 18, vx: 0, vy: -980, r: 4, dmg, color: '#38bdf8', kind: 'laser' });
      pBullets.push({ x: player.x + 6, y: player.y - 18, vx: 0, vy: -980, r: 4, dmg, color: '#38bdf8', kind: 'laser' });

      // Drones fire forward lasers
      const droneCount = Math.min(4, pwr - 1);
      for (let i = 0; i < droneCount; i++) {
        const dx = getDronePos(i, droneCount).x;
        const dy = getDronePos(i, droneCount).y;
        pBullets.push({ x: dx, y: dy - 10, vx: 0, vy: -940, r: 3, dmg: dmg * 0.55, color: '#a5f3fc', kind: 'laser' });
      }

      if (player.missileCd <= 0) {
        player.missileCd = 0.28;
        pBullets.push({ x: player.x - 16, y: player.y, vx: -90, vy: -420, r: 4.5, dmg: 18 * burstMul, color: '#fbbf24', kind: 'missile' });
        pBullets.push({ x: player.x + 16, y: player.y, vx: 90, vy: -420, r: 4.5, dmg: 18 * burstMul, color: '#fbbf24', kind: 'missile' });
      }
    } else {
      // Wide Spread Shot
      const dmg = (11 + pwr * 2.5) * burstMul;
      const spread = pwr >= 4 ? [-0.22, -0.1, 0, 0.1, 0.22] : pwr >= 2 ? [-0.14, 0, 0.14] : [-0.05, 0.05];
      for (const ang of spread) {
        const vx = Math.sin(ang) * 860;
        const vy = -Math.cos(ang) * 860;
        pBullets.push({ x: player.x, y: player.y - 16, vx, vy, r: 4, dmg, color: '#38bdf8', kind: 'bolt' });
      }

      const droneCount = Math.min(4, pwr - 1);
      for (let i = 0; i < droneCount; i++) {
        const pos = getDronePos(i, droneCount);
        const ang = (i % 2 === 0 ? -1 : 1) * 0.12;
        pBullets.push({
          x: pos.x,
          y: pos.y - 8,
          vx: Math.sin(ang) * 820,
          vy: -Math.cos(ang) * 820,
          r: 3.5,
          dmg: dmg * 0.55,
          color: '#22d3ee',
          kind: 'bolt',
        });
      }
    }

    audio.playShot(player.focus);
  }

  function getDronePos(index, total) {
    if (player.focus) {
      const offsets = [
        [-22, -14],
        [22, -14],
        [-38, 4],
        [38, 4],
      ];
      const o = offsets[index] || [0, 0];
      return { x: player.x + o[0], y: player.y + o[1] };
    }
    const a = player.droneAngle + (index / total) * Math.PI * 2;
    return {
      x: player.x + Math.cos(a) * 34,
      y: player.y + Math.sin(a) * 20,
    };
  }

  function damageEnemy(e, dmg, indexInArray) {
    e.hp -= dmg;
    e.hitFlash = 1;
    audio.playHit();

    if (e.hp <= 0) {
      enemies.splice(indexInArray, 1);
      const isBig = e.type === 'cruiser' || e.type === 'ringShip' || e.type === 'turret';
      audio.playExplosion(isBig ? 'medium' : 'small');
      spawnParticles(e.x, e.y, isBig ? 34 : 16, e.color, 50, isBig ? 280 : 190, 2, isBig ? 5 : 3.5, 0.2, 0.65);
      spawnParticles(e.x, e.y, isBig ? 16 : 8, '#fde047', 40, 180, 1.5, 3, 0.15, 0.45);
      if (isBig) {
        spawnShockwave(e.x, e.y, 75, e.color, 3.5, 0.35);
        addShake(5, 0.15);
      }

      const pts = addScore(e.score);
      boostMultiplier(isBig ? 0.2 : 0.05);
      spawnPopup(e.x, e.y, `+${pts}`, '#e0f2fe', isBig ? 13 : 11);

      // Drops
      if (e.drop === 'power') {
        spawnItem(e.x, e.y, 'power');
        spawnItem(e.x - 16, e.y, 'gem');
        spawnItem(e.x + 16, e.y, 'gem');
      } else if (e.drop === 'bomb') {
        spawnItem(e.x, e.y, Math.random() < 0.35 ? 'life' : 'bomb');
        for (let k = 0; k < 5; k++) spawnItem(e.x + rand(-24, 24), e.y + rand(-12, 12), 'gem');
      } else {
        spawnItem(e.x, e.y, Math.random() < 0.12 ? 'power' : 'gem');
      }
    }
  }

  // --- Stage Progression ---
  function startNewGame() {
    audio.init();
    score = 0;
    stageIdx = 0;
    grazeCount = 0;
    multiplier = 1.0;
    chainTimer = 0;
    player = createPlayer();
    startStage(0);
  }

  function startStage(idx) {
    stageIdx = idx;
    stageTimer = 0;
    waveCursor = 0;
    currentWaves = buildStageWaves(idx);
    pBullets = [];
    eBullets = [];
    enemies = [];
    boss = null;
    items = [];
    warningTimer = 0;
    state = 'PLAYING';

    const stg = STAGES[idx];
    bannerText = `STAGE ${stg.id}`;
    bannerSub = stg.name;
    bannerTimer = 2.4;
    audio.startBgm(stg.bgm);
  }

  function completeStage() {
    const lifeBonus = player.lives * 5000;
    const bombBonus = player.bombs * 2500;
    const grazeBonus = grazeCount * 50;
    const total = addScore(lifeBonus + bombBonus + grazeBonus);
    clearBonusData = { lifeBonus, bombBonus, grazeBonus, total };

    audio.playStageClear();
    if (stageIdx + 1 < STAGES.length) {
      state = 'STAGE_CLEAR';
    } else {
      state = 'VICTORY';
    }
  }

  // --- Main Update Loop ---
  function update(rawDt) {
    const dt = slowMoTimer > 0 ? rawDt * 0.35 : rawDt;
    if (slowMoTimer > 0) slowMoTimer = Math.max(0, slowMoTimer - rawDt);

    // Background scroll always runs
    const warpMul = boss ? 1.85 : 1.0;
    for (const s of stars) {
      s.y += s.speed * warpMul * dt;
      if (s.y > H + 4) {
        s.y = -4;
        s.x = Math.random() * W;
      }
    }
    for (const n of nebulae) {
      n.y += n.speed * dt;
      if (n.y - n.r > H) {
        n.y = -n.r;
        n.x = Math.random() * W;
      }
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - rawDt);
      if (shakeTime <= 0) shakeMag = 0;
    }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - rawDt * 1.8);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - rawDt);
    if (warningTimer > 0) warningTimer = Math.max(0, warningTimer - rawDt);

    if (state !== 'PLAYING') return;

    stageTimer += dt;
    while (waveCursor < currentWaves.length && stageTimer >= currentWaves[waveCursor].t) {
      currentWaves[waveCursor].fn();
      waveCursor++;
    }

    // Multiplier decay
    if (chainTimer > 0) {
      chainTimer -= dt;
      if (chainTimer <= 0 && multiplier > 1.0) {
        multiplier = Math.max(1.0, +(multiplier - 0.1).toFixed(1));
        chainTimer = 0.25;
      }
    }

    // Player Update
    player.focus = keys.has('ShiftLeft') || keys.has('ShiftRight') || mobileFocusHeld;
    player.droneAngle += dt * 3.2;
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.burstTimer > 0) player.burstTimer = Math.max(0, player.burstTimer - dt);
    if (player.fireCd > 0) player.fireCd -= dt;
    if (player.missileCd > 0) player.missileCd -= dt;

    let mx = 0;
    let my = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      const spd = player.focus ? 165 : 350;
      player.x += (mx / len) * spd * dt;
      player.y += (my / len) * spd * dt;
      player.tilt += ((mx / len) - player.tilt) * Math.min(1, dt * 14);
    } else {
      player.tilt *= 0.85;
    }

    player.x = clamp(player.x, 18, W - 18);
    player.y = clamp(player.y, 24, H - 22);

    // Auto-fire (or Z key)
    if (player.fireCd <= 0) {
      player.fireCd = player.focus ? 0.065 : 0.085;
      firePlayerWeapons();
    }

    // Engine trail particles
    if (Math.random() < 0.85) {
      particles.push({
        x: player.x + rand(-4, 4),
        y: player.y + 16,
        vx: rand(-15, 15),
        vy: rand(120, 200),
        size: rand(1.8, 3.6),
        color: player.burstTimer > 0 ? '#f43f5e' : '#38bdf8',
        life: 0.18,
        maxLife: 0.18,
        drag: 0.95,
      });
    }

    // Update Player Bullets
    for (let i = pBullets.length - 1; i >= 0; i--) {
      const b = pBullets[i];
      if (b.kind === 'missile') {
        // Gentle homing toward nearest enemy or boss
        let target = boss && !boss.dying ? boss : null;
        let bestD = Infinity;
        for (const e of enemies) {
          const d = dist2(b.x, b.y, e.x, e.y);
          if (d < bestD) {
            bestD = d;
            target = e;
          }
        }
        if (target) {
          const ang = Math.atan2(target.y - b.y, target.x - b.x);
          b.vx += Math.cos(ang) * 1400 * dt;
          b.vy += Math.sin(ang) * 1400 * dt;
          const spd = Math.hypot(b.vx, b.vy);
          if (spd > 560) {
            b.vx = (b.vx / spd) * 560;
            b.vy = (b.vy / spd) * 560;
          }
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -30 || b.y > H + 30 || b.x < -30 || b.x > W + 30) {
        pBullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (dist2(b.x, b.y, e.x, e.y) <= (e.r + b.r) * (e.r + b.r)) {
          damageEnemy(e, b.dmg, j);
          spawnParticles(b.x, b.y, 4, b.color, 30, 120, 1.2, 2.5, 0.1, 0.25);
          hit = true;
          break;
        }
      }
      if (!hit && boss && !boss.dying && !boss.entering) {
        if (dist2(b.x, b.y, boss.x, boss.y) <= (boss.r + b.r) * (boss.r + boss.r)) {
          damageBoss(b.dmg);
          spawnParticles(b.x, b.y, 4, b.color, 30, 130, 1.2, 2.5, 0.1, 0.25);
          hit = true;
        }
      }
      if (hit) pBullets.splice(i, 1);
    }

    // Update Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.age += dt;
      if (e.age < 0) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6);

      if (e.type === 'scout' || e.type === 'interceptor') {
        e.y += e.speed * dt;
        e.x += Math.sin(e.age * 3.2 + e.phaseSeed) * 65 * dt;
      } else if (e.type === 'striker') {
        e.y += e.speed * dt;
      } else {
        // Heavy units hover near upper half
        if (e.y < 140 + (e.phaseSeed % 60)) {
          e.y += e.speed * dt;
        } else {
          e.x += Math.sin(e.age * 1.1 + e.phaseSeed) * 40 * dt;
          e.y += 12 * dt;
        }
      }

      e.shootCd -= dt * DIFFICULTIES[DIFF_KEYS[selectedDiffIdx]].fireRate;
      if (e.shootCd <= 0 && e.y > 20 && e.y < H * 0.68) {
        if (e.type === 'scout') {
          e.shootCd = 1.7;
          fireAimed(e.x, e.y, 195, 1, 0, '#38bdf8', 5);
        } else if (e.type === 'striker') {
          e.shootCd = 1.5;
          fireAimed(e.x, e.y, 210, 3, 0.22, '#22d3ee', 5);
        } else if (e.type === 'interceptor') {
          e.shootCd = 1.2;
          fireAimed(e.x, e.y, 245, 2, 0.16, '#fb7185', 5);
        } else if (e.type === 'turret') {
          e.shootCd = 1.45;
          fireAimed(e.x, e.y, 210, 5, 0.19, '#fbbf24', 5.5);
        } else if (e.type === 'ringShip') {
          e.shootCd = 1.85;
          fireRing(e.x, e.y, 12, 165, e.age, '#c084fc', 5.5, 'diamond');
        } else if (e.type === 'cruiser') {
          e.shootCd = 1.35;
          fireRing(e.x, e.y, 10, 155, e.age * 1.4, '#f43f5e', 5.5);
          fireAimed(e.x, e.y + 15, 225, 3, 0.2, '#fde047', 6);
        }
      }

      // Collision with player
      if (dist2(e.x, e.y, player.x, player.y) < (e.r + player.radius) * (e.r + player.radius)) {
        hitPlayer();
      }

      if (e.y > H + 70) {
        enemies.splice(i, 1);
      }
    }

    updateBoss(dt);

    // Update Enemy Bullets & Graze
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      b.age += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
        eBullets.splice(i, 1);
        continue;
      }

      const d2 = dist2(b.x, b.y, player.x, player.y);
      const hitR = player.radius + b.r * 0.72;
      if (d2 <= hitR * hitR) {
        eBullets.splice(i, 1);
        hitPlayer();
        break;
      }

      const grR = player.grazeRadius + b.r;
      if (!b.grazed && d2 <= grR * grR) {
        b.grazed = true;
        grazeCount++;
        player.overdrive = Math.min(100, player.overdrive + 4.5);
        boostMultiplier(0.08);
        addScore(120);
        audio.playGraze();
        spawnParticles((b.x + player.x) * 0.5, (b.y + player.y) * 0.5, 5, '#fde047', 60, 160, 1.5, 3, 0.12, 0.28);
      }
    }

    // Update Items (top-of-screen magnet)
    const autoMagnet = player.y < H * 0.26 || player.burstTimer > 0;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.life -= dt;
      it.pulse += dt * 6;
      if (it.life <= 0) {
        items.splice(i, 1);
        continue;
      }

      if (autoMagnet || dist2(it.x, it.y, player.x, player.y) < 105 * 105) {
        it.magnet = true;
      }

      if (it.magnet) {
        const ang = Math.atan2(player.y - it.y, player.x - it.x);
        it.vx = Math.cos(ang) * 540;
        it.vy = Math.sin(ang) * 540;
      } else {
        it.vx *= 0.96;
        it.vy = Math.min(145, it.vy + 260 * dt);
      }

      it.x += it.vx * dt;
      it.y += it.vy * dt;

      if (dist2(it.x, it.y, player.x, player.y) < 26 * 26) {
        audio.playPickup(it.type);
        if (it.type === 'gem') {
          addScore(150);
          player.overdrive = Math.min(100, player.overdrive + 1.2);
        } else if (it.type === 'power') {
          if (player.power < 5) {
            player.powerProgress += 50;
            if (player.powerProgress >= 100) {
              player.power++;
              player.powerProgress = 0;
              spawnPopup(player.x, player.y - 24, `POWER UP! LV.${player.power}`, '#fbbf24', 14);
              spawnShockwave(player.x, player.y, 90, '#fbbf24', 3, 0.35);
            } else {
              spawnPopup(player.x, player.y - 20, 'POWER +50%', '#fbbf24', 11);
            }
          } else {
            const pts = addScore(1000);
            spawnPopup(player.x, player.y - 20, `MAX POWER +${pts}`, '#fde047', 12);
          }
        } else if (it.type === 'bomb') {
          player.bombs = Math.min(5, player.bombs + 1);
          spawnPopup(player.x, player.y - 24, 'AETHER BURST +1', '#f43f5e', 13);
        } else if (it.type === 'life') {
          player.lives = Math.min(5, player.lives + 1);
          spawnPopup(player.x, player.y - 24, 'SHIELD EXTEND!', '#38bdf8', 14);
        }
        items.splice(i, 1);
      }
    }

    // Update Particles, Shockwaves, Popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = 8 + (sw.maxR - 8) * (1 - Math.pow(1 - prog, 3));
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.life -= dt;
      pp.y += pp.vy * dt;
      if (pp.life <= 0) popups.splice(i, 1);
    }
  }

  // --- Rendering ---
  function render() {
    ctx.save();
    if (shakeTime > 0 && shakeMag > 0) {
      const sx = (Math.random() * 2 - 1) * shakeMag;
      const sy = (Math.random() * 2 - 1) * shakeMag;
      ctx.translate(sx, sy);
    }

    const stg = STAGES[stageIdx] || STAGES[0];
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, stg.bgTop);
    bgGrad.addColorStop(1, stg.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Nebulae
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const n of nebulae) {
      const g = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
      g.addColorStop(0, stg.accent + '22');
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Starfield
    for (const s of stars) {
      ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
      if (boss && s.layer === 3) {
        ctx.fillRect(s.x, s.y, 1.8, 12);
      } else {
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
    }

    if (state === 'TITLE') {
      renderTitle();
      ctx.restore();
      return;
    }

    // Additive VFX Layer
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Shockwaves
    for (const sw of shockwaves) {
      const a = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = a * 0.85;
      ctx.lineWidth = sw.width * a;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Particles
    for (const p of particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Bullets
    for (const b of pBullets) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = b.color;
      if (b.kind === 'laser') {
        ctx.fillRect(b.x - 2.5, b.y - 16, 5, 26);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - 1, b.y - 14, 2, 22);
      } else if (b.kind === 'missile') {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, 3.2, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, 1.4, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Items
    for (const it of items) {
      const s = 1 + Math.sin(it.pulse) * 0.15;
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.scale(s, s);
      if (it.type === 'gem') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(6, 0);
        ctx.lineTo(0, 7);
        ctx.lineTo(-6, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        const bg = it.type === 'power' ? '#f59e0b' : it.type === 'bomb' ? '#f43f5e' : '#38bdf8';
        const ch = it.type === 'power' ? 'P' : it.type === 'bomb' ? 'B' : 'S';
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, 0, 0.5);
      }
      ctx.restore();
    }

    // Enemies
    for (const e of enemies) {
      if (e.age < 0) continue;
      drawEnemy(e);
    }

    // Boss
    if (boss) drawBoss(boss);

    // Player & Drones
    if (player && state !== 'GAME_OVER') {
      drawPlayer();
    }

    // Enemy Bullets
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of eBullets) {
      ctx.fillStyle = b.color;
      if (b.shape === 'diamond') {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.age * 5);
        ctx.beginPath();
        ctx.moveTo(0, -b.r * 1.45);
        ctx.lineTo(b.r * 1.15, 0);
        ctx.lineTo(0, b.r * 1.45);
        ctx.lineTo(-b.r * 1.15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Popups
    for (const pp of popups) {
      ctx.save();
      ctx.globalAlpha = clamp(pp.life / pp.maxLife, 0, 1);
      ctx.fillStyle = pp.color;
      ctx.font = `bold ${pp.size}px Consolas, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    }

    // Boss HP Bar
    if (boss && !boss.dying) {
      drawBossHud();
    }

    // Warning Overlay
    if (warningTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(warningTimer * 18);
      ctx.fillStyle = `rgba(244, 63, 94, ${0.18 * pulse})`;
      ctx.fillRect(0, H * 0.36, W, 110);
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.9 * pulse})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(0, H * 0.36, W, 110);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px Consolas, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ WARNING ⚠', W / 2, H * 0.36 + 48);
      ctx.fillStyle = '#fda4af';
      ctx.font = 'bold 14px Consolas, sans-serif';
      ctx.fillText(`HOSTILE DREADNOUGHT: ${boss ? boss.name : ''}`, W / 2, H * 0.36 + 80);
    }

    // Stage Intro Banner
    if (bannerTimer > 0) {
      const a = Math.min(1, bannerTimer);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
      ctx.fillRect(0, H * 0.4, W, 92);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 28px Consolas, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(bannerText, W / 2, H * 0.4 + 40);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px Consolas, sans-serif';
      ctx.fillText(bannerSub, W / 2, H * 0.4 + 68);
      ctx.restore();
    }

    // Screen Flash
    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    // Overlays
    if (state === 'PAUSED') renderPauseOverlay();
    if (state === 'STAGE_CLEAR') renderClearOverlay(false);
    if (state === 'VICTORY') renderClearOverlay(true);
    if (state === 'GAME_OVER') renderGameOverOverlay();

    ctx.restore();
  }

  function drawPlayer() {
    const blink = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.55;

    // Drones
    const droneCount = Math.min(4, player.power - 1);
    for (let i = 0; i < droneCount; i++) {
      const pos = getDronePos(i, droneCount);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Burst Aura
    if (player.burstTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 30 + Math.sin(player.burstTimer * 20) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ship Body
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(1 - Math.abs(player.tilt) * 0.18, 1);

    // Wings
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(20, 14);
    ctx.lineTo(7, 10);
    ctx.lineTo(0, 18);
    ctx.lineTo(-7, 10);
    ctx.lineTo(-20, 14);
    ctx.closePath();
    ctx.fill();

    // Fuselage
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 14);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(0, -4, 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Hitbox Core & Graze Ring when focused
    if (player.focus) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.grazeRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const fill = e.hitFlash > 0.2 ? '#ffffff' : e.color;
    ctx.fillStyle = fill;

    if (e.type === 'cruiser' || e.type === 'ringShip') {
      ctx.beginPath();
      ctx.moveTo(0, e.r);
      ctx.lineTo(e.r * 0.9, 0);
      ctx.lineTo(e.r * 0.55, -e.r * 0.85);
      ctx.lineTo(-e.r * 0.55, -e.r * 0.85);
      ctx.lineTo(-e.r * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, e.r);
      ctx.lineTo(e.r, -e.r * 0.65);
      ctx.lineTo(0, -e.r * 0.25);
      ctx.lineTo(-e.r, -e.r * 0.65);
      ctx.closePath();
      ctx.fill();
    }

    // Core
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBoss(b) {
    ctx.save();
    ctx.translate(b.x, b.y);

    // Rotating outer ring
    ctx.save();
    ctx.rotate(b.age * 1.1);
    ctx.strokeStyle = b.hitFlash > 0.2 ? '#ffffff' : STAGES[b.stageIdx].accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rx = Math.cos(a) * 56;
      const ry = Math.sin(a) * 56;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Main Dreadnought Hull
    ctx.fillStyle = b.hitFlash > 0.2 ? '#ffffff' : '#1e293b';
    ctx.strokeStyle = STAGES[b.stageIdx].accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.lineTo(48, 8);
    ctx.lineTo(36, -34);
    ctx.lineTo(0, -24);
    ctx.lineTo(-36, -34);
    ctx.lineTo(-48, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Core
    ctx.fillStyle = b.phase >= 1 ? '#f43f5e' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 4, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBossHud() {
    const ratio = clamp(boss.hp / boss.maxHp, 0, 1);
    const barW = W - 48;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(24, 14, barW, 10);
    ctx.fillStyle = boss.phase >= 1 ? '#f43f5e' : '#38bdf8';
    ctx.fillRect(24, 14, barW * ratio, 10);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.strokeRect(24, 14, barW, 10);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px Consolas, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${boss.sub} // ${boss.name}`, 24, 38);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`PHASE ${boss.phase + 1}/${boss.totalPhases}`, W - 24, 38);
  }

  function renderTitle() {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px Consolas, sans-serif';
    ctx.fillText('HYPER BULLET-HELL SHOOTER', W / 2, 165);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px Consolas, sans-serif';
    ctx.fillText('AETHER VALKYRIE', W / 2, 212);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px sans-serif';
    ctx.fillText('蒼穹の弾幕シューター', W / 2, 242);

    // Difficulty Selector
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px Consolas, sans-serif';
    ctx.fillText('SELECT DIFFICULTY (← / →)', W / 2, 330);

    DIFF_KEYS.forEach((k, idx) => {
      const d = DIFFICULTIES[k];
      const bx = W / 2 + (idx - 1) * 140;
      const by = 372;
      const active = idx === selectedDiffIdx;
      ctx.fillStyle = active ? 'rgba(15, 23, 42, 0.95)' : 'rgba(15, 23, 42, 0.5)';
      ctx.strokeStyle = active ? d.color : 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = active ? 2.5 : 1;
      ctx.beginPath();
      ctx.roundRect(bx - 58, by - 20, 116, 40, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = active ? d.color : '#94a3b8';
      ctx.font = 'bold 14px Consolas, sans-serif';
      ctx.fillText(d.label, bx, by + 5);
    });

    const pulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.005);
    ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
    ctx.font = 'bold 18px Consolas, sans-serif';
    ctx.fillText('PRESS ENTER / SPACE OR CLICK TO LAUNCH', W / 2, 485);

    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText('3 STAGES • MULTI-PHASE BOSSES • GRAZE & OVERDRIVE', W / 2, 540);
  }

  function renderPauseOverlay() {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 36px Consolas, sans-serif';
    ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px sans-serif';
    ctx.fillText('PRESS P OR PAUSE BUTTON TO RESUME', W / 2, H / 2 + 28);
  }

  function renderClearOverlay(isVictory) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = isVictory ? '#fde047' : '#38bdf8';
    ctx.font = '900 34px Consolas, sans-serif';
    ctx.fillText(isVictory ? 'MISSION COMPLETE!' : `STAGE ${stageIdx + 1} CLEAR!`, W / 2, 230);

    if (clearBonusData) {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '15px Consolas, sans-serif';
      ctx.fillText(`SHIELD BONUS: +${clearBonusData.lifeBonus.toLocaleString()}`, W / 2, 295);
      ctx.fillText(`BURST BONUS:  +${clearBonusData.bombBonus.toLocaleString()}`, W / 2, 325);
      ctx.fillText(`GRAZE BONUS:  +${clearBonusData.grazeBonus.toLocaleString()}`, W / 2, 355);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px Consolas, sans-serif';
      ctx.fillText(`TOTAL SCORE:  ${score.toLocaleString()}`, W / 2, 405);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Consolas, sans-serif';
    ctx.fillText(isVictory ? 'PRESS ENTER / CLICK TO PLAY AGAIN' : 'PRESS ENTER / CLICK FOR NEXT STAGE', W / 2, 485);
  }

  function renderGameOverOverlay() {
    ctx.fillStyle = 'rgba(15, 3, 10, 0.82)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f43f5e';
    ctx.font = '900 40px Consolas, sans-serif';
    ctx.fillText('GAME OVER', W / 2, 270);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px Consolas, sans-serif';
    ctx.fillText(`FINAL SCORE: ${score.toLocaleString()}`, W / 2, 330);
    ctx.fillStyle = '#fde047';
    ctx.font = '14px Consolas, sans-serif';
    ctx.fillText(`HI-SCORE: ${hiScore.toLocaleString()}`, W / 2, 362);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Consolas, sans-serif';
    ctx.fillText('PRESS ENTER / CLICK TO RETRY', W / 2, 445);
  }

  function updateHudDom() {
    hudScore.textContent = String(score).padStart(9, '0');
    hudHiScore.textContent = String(hiScore).padStart(9, '0');
    hudMult.textContent = `×${multiplier.toFixed(1)}`;
    hudGraze.textContent = `GRAZE ${grazeCount}`;
    hudChainBar.style.width = `${clamp((chainTimer / 3.2) * 100, 0, 100)}%`;

    const stg = STAGES[stageIdx] || STAGES[0];
    hudStage.textContent = `STAGE ${stg.id}`;
    hudStageName.textContent = stg.name;

    if (player) {
      hudPower.textContent = player.power >= 5 ? 'LV.MAX' : `LV.${player.power}`;
      hudPowerBar.style.width = player.power >= 5 ? '100%' : `${player.powerProgress}%`;
      hudLives.textContent = '✦ '.repeat(Math.max(0, player.lives)).trim() || '—';
      hudBombs.textContent = '◈ '.repeat(Math.max(0, player.bombs)).trim() || '—';
      hudOverdriveBar.style.width = `${Math.round(player.overdrive)}%`;
      hudOverdriveText.textContent = player.overdrive >= 100 ? 'READY! (PRESS SPACE)' : `${Math.round(player.overdrive)}%`;
    }
  }

  // --- Event Listeners ---
  function handleConfirmOrAdvance() {
    audio.init();
    if (state === 'TITLE') {
      startNewGame();
    } else if (state === 'STAGE_CLEAR') {
      startStage(stageIdx + 1);
    } else if (state === 'VICTORY' || state === 'GAME_OVER') {
      state = 'TITLE';
      audio.startBgm('title');
    }
  }

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (state === 'TITLE') {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        selectedDiffIdx = (selectedDiffIdx + DIFF_KEYS.length - 1) % DIFF_KEYS.length;
        audio.init();
        audio.playPickup('gem');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        selectedDiffIdx = (selectedDiffIdx + 1) % DIFF_KEYS.length;
        audio.init();
        audio.playPickup('gem');
      } else if (e.code === 'Enter' || e.code === 'Space') {
        handleConfirmOrAdvance();
      }
      return;
    }

    if (state === 'STAGE_CLEAR' || state === 'VICTORY' || state === 'GAME_OVER') {
      if (e.code === 'Enter' || e.code === 'Space') {
        handleConfirmOrAdvance();
      }
      return;
    }

    if (e.code === 'Space' || e.code === 'KeyX') {
      triggerBurst();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      togglePause();
    } else if (e.code === 'KeyM') {
      toggleMute();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  function canvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    audio.init();
    if (state === 'TITLE') {
      const pos = canvasCoords(e.clientX, e.clientY);
      // Check difficulty buttons
      if (pos.y >= 348 && pos.y <= 398) {
        for (let idx = 0; idx < DIFF_KEYS.length; idx++) {
          const bx = W / 2 + (idx - 1) * 140;
          if (Math.abs(pos.x - bx) <= 60) {
            selectedDiffIdx = idx;
            audio.playPickup('gem');
            return;
          }
        }
      }
      handleConfirmOrAdvance();
      return;
    }

    if (state !== 'PLAYING') {
      handleConfirmOrAdvance();
    }
  });

  function togglePause() {
    if (state === 'PLAYING') {
      state = 'PAUSED';
      pauseBtn.textContent = '▶ RESUME';
    } else if (state === 'PAUSED') {
      state = 'PLAYING';
      pauseBtn.textContent = '⏸ PAUSE';
    }
  }

  function toggleMute() {
    audio.init();
    audio.setMuted(!audio.muted);
    muteBtn.textContent = audio.muted ? '🔇 MUTED' : '🔊 SOUND ON';
    muteBtn.classList.toggle('muted', audio.muted);
  }

  muteBtn.addEventListener('click', toggleMute);
  pauseBtn.addEventListener('click', togglePause);
  volSlider.addEventListener('input', (e) => {
    audio.init();
    audio.setVolume(Number(e.target.value) / 100);
  });

  btnMobileFocus.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    mobileFocusHeld = true;
  });
  window.addEventListener('pointerup', () => {
    mobileFocusHeld = false;
  });
  btnMobileBurst.addEventListener('click', () => {
    audio.init();
    triggerBurst();
  });

  // Boot
  initBackground();
  updateHudDom();

  let lastTime = performance.now();
  function frame(now) {
    const rawDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(rawDt);
    render();
    updateHudDom();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
