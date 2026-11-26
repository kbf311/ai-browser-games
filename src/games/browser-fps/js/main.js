import * as THREE from 'three';
import { SoundManager } from './audio.js';
import { ArenaMap, ARENA_HALF } from './map.js';
import { WeaponManager, WEAPON_CONFIGS } from './weapons.js';
import { EnemyManager } from './enemies.js';

const STORAGE_KEY_BEST = 'neon_breach_best_score_v1';

class FPSGame {
  constructor() {
    this.container = document.getElementById('game-container');
    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'

    // Renderer & Scene
    this.scene = new THREE.Scene();
    this.baseFov = 75;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, window.innerWidth / window.innerHeight, 0.08, 200);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Core systems
    this.sound = new SoundManager();
    this.map = new ArenaMap(this.scene);
    this.weapons = new WeaponManager(this.camera, this.scene, this.sound);
    this.enemies = new EnemyManager(this.scene, this.map, this.sound);
    this.raycaster = new THREE.Raycaster();

    // Player state
    this.playerPos = new THREE.Vector3(0, 0, 18);
    this.playerVel = new THREE.Vector3();
    this.playerRadius = 0.55;
    this.playerHeight = 1.75;
    this.eyeHeight = 1.62;
    this.yaw = 0;
    this.pitch = 0;
    this.grounded = true;
    this.footstepTimer = 0;

    this.hp = 100;
    this.maxHp = 100;
    this.shield = 50;
    this.maxShield = 50;
    this.lastDamageTime = 0;

    // Input state
    this.keys = {};
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.sensitivity = 1.0;

    // Game progression & stats
    this.wave = 1;
    this.enemiesToSpawn = [];
    this.spawnTimer = 0;
    this.waveClearDelay = 0;
    this.score = 0;
    this.bestScore = Number(localStorage.getItem(STORAGE_KEY_BEST) || 0);
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.headshots = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;

    // UI Feedback timers
    this.hitmarkerTimer = 0;
    this.headshotTimer = 0;
    this.damageFlash = 0;
    this.healFlash = 0;
    this.bannerTimer = 0;

    this._cacheDom();
    this._bindEvents();
    this._updateBestScoreUI();

    this.lastTime = performance.now();
    this._animate();
  }

  _cacheDom() {
    this.el = {
      hud: document.getElementById('hud'),
      startScreen: document.getElementById('start-screen'),
      pauseScreen: document.getElementById('pause-screen'),
      gameoverScreen: document.getElementById('gameover-screen'),
      startBtn: document.getElementById('start-btn'),
      resumeBtn: document.getElementById('resume-btn'),
      restartBtn: document.getElementById('restart-btn'),
      retryBtn: document.getElementById('retry-btn'),

      sensSlider: document.getElementById('sens-slider'),
      sensVal: document.getElementById('sens-val'),
      soundToggle: document.getElementById('sound-toggle'),
      pauseSensSlider: document.getElementById('pause-sens-slider'),
      pauseSensVal: document.getElementById('pause-sens-val'),
      pauseSoundToggle: document.getElementById('pause-sound-toggle'),

      bestScore: document.getElementById('best-score'),
      waveNum: document.getElementById('wave-num'),
      enemyLeft: document.getElementById('enemy-left'),
      waveBanner: document.getElementById('wave-banner'),
      scoreVal: document.getElementById('score-val'),
      comboBadge: document.getElementById('combo-badge'),
      killFeed: document.getElementById('kill-feed'),

      hpBar: document.getElementById('hp-bar'),
      hpVal: document.getElementById('hp-val'),
      shieldBar: document.getElementById('shield-bar'),
      shieldVal: document.getElementById('shield-val'),

      weaponName: document.getElementById('weapon-name'),
      ammoCur: document.getElementById('ammo-cur'),
      ammoMax: document.getElementById('ammo-max'),
      slots: Array.from(document.querySelectorAll('.weapon-slots .slot')),
      reloadPrompt: document.getElementById('reload-prompt'),

      crosshair: document.getElementById('crosshair'),
      hitmarker: document.getElementById('hitmarker'),
      headshotText: document.getElementById('headshot-text'),
      scopeOverlay: document.getElementById('scope-overlay'),
      damageOverlay: document.getElementById('damage-overlay'),
      healOverlay: document.getElementById('heal-overlay'),

      minimap: document.getElementById('minimap'),
      minimapCtx: document.getElementById('minimap').getContext('2d'),

      finalScore: document.getElementById('final-score'),
      finalWave: document.getElementById('final-wave'),
      finalKills: document.getElementById('final-kills'),
      finalHs: document.getElementById('final-hs'),
      finalAcc: document.getElementById('final-acc'),
      finalBest: document.getElementById('final-best'),
      newRecordBadge: document.getElementById('new-record-badge'),
    };
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Buttons
    this.el.startBtn.addEventListener('click', () => this.startNewGame());
    this.el.resumeBtn.addEventListener('click', () => this.resumeGame());
    this.el.restartBtn.addEventListener('click', () => this.startNewGame());
    this.el.retryBtn.addEventListener('click', () => this.startNewGame());

    // Sensitivity sync
    const syncSens = (val) => {
      this.sensitivity = parseFloat(val);
      this.el.sensSlider.value = val;
      this.el.pauseSensSlider.value = val;
      this.el.sensVal.textContent = this.sensitivity.toFixed(1);
      this.el.pauseSensVal.textContent = this.sensitivity.toFixed(1);
    };
    this.el.sensSlider.addEventListener('input', (e) => syncSens(e.target.value));
    this.el.pauseSensSlider.addEventListener('input', (e) => syncSens(e.target.value));

    // Sound toggle sync
    const syncSound = (checked) => {
      this.sound.setEnabled(checked);
      this.el.soundToggle.checked = checked;
      this.el.pauseSoundToggle.checked = checked;
    };
    this.el.soundToggle.addEventListener('change', (e) => syncSound(e.target.checked));
    this.el.pauseSoundToggle.addEventListener('change', (e) => syncSound(e.target.checked));

    // Pointer lock state
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.renderer.domElement;
      if (!locked && this.state === 'playing') {
        this.pauseGame();
      }
    });

    // Mouse look
    document.addEventListener('mousemove', (e) => {
      if (this.state !== 'playing') return;
      if (document.pointerLockElement !== this.renderer.domElement) return;

      const adsMult = this.weapons.isAds ? (this.weapons.current.isScope ? 0.35 : 0.65) : 1.0;
      const factor = 0.0021 * this.sensitivity * adsMult;
      this.yaw -= e.movementX * factor;
      this.pitch -= e.movementY * factor;
      this.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch));
    });

    // Mouse buttons
    window.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing') return;
      if (document.pointerLockElement !== this.renderer.domElement) {
        this.renderer.domElement.requestPointerLock();
        return;
      }
      if (e.button === 0) {
        this.mouseDownLeft = true;
        this._tryShoot();
      } else if (e.button === 2) {
        this.mouseDownRight = true;
        this.weapons.isAds = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDownLeft = false;
      if (e.button === 2) {
        this.mouseDownRight = false;
        this.weapons.isAds = false;
      }
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    // Wheel weapon switch
    window.addEventListener('wheel', (e) => {
      if (this.state !== 'playing') return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const next = (this.weapons.currentIndex + dir + WEAPON_CONFIGS.length) % WEAPON_CONFIGS.length;
      this.weapons.switchWeapon(next);
      this._updateWeaponUI();
    });

    // Keyboard
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (this.state !== 'playing') return;

      if (e.code === 'Digit1') { this.weapons.switchWeapon(0); this._updateWeaponUI(); }
      else if (e.code === 'Digit2') { this.weapons.switchWeapon(1); this._updateWeaponUI(); }
      else if (e.code === 'Digit3') { this.weapons.switchWeapon(2); this._updateWeaponUI(); }
      else if (e.code === 'KeyR') { this.weapons.startReload(); }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  startNewGame() {
    this.sound.init();

    // Reset player
    this.playerPos.set(0, 0, 18);
    this.playerVel.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.grounded = true;
    this.hp = this.maxHp;
    this.shield = this.maxShield;
    this.lastDamageTime = 0;
    this.keys = {};
    this.mouseDownLeft = false;
    this.mouseDownRight = false;

    // Reset progression
    this.wave = 1;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.headshots = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.waveClearDelay = 0;

    this.weapons.reset();
    this.enemies.reset();
    this.el.killFeed.innerHTML = '';

    this.state = 'playing';
    this.el.startScreen.classList.add('hidden');
    this.el.pauseScreen.classList.add('hidden');
    this.el.gameoverScreen.classList.add('hidden');
    this.el.hud.classList.remove('hidden');

    this._startWave(1);
    this._updateAllHUD();

    this.renderer.domElement.requestPointerLock();
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.weapons.isAds = false;
    this.el.scopeOverlay.classList.add('hidden');
    this.el.pauseScreen.classList.remove('hidden');
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.el.pauseScreen.classList.add('hidden');
    this.renderer.domElement.requestPointerLock();
  }

  _gameOver() {
    this.state = 'gameover';
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.weapons.isAds = false;
    this.el.scopeOverlay.classList.add('hidden');
    this.el.hud.classList.add('hidden');

    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }

    let isNewRecord = false;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem(STORAGE_KEY_BEST, String(this.bestScore));
      isNewRecord = true;
    }

    const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
    this.el.finalScore.textContent = this.score.toLocaleString();
    this.el.finalWave.textContent = String(this.wave);
    this.el.finalKills.textContent = String(this.kills);
    this.el.finalHs.textContent = String(this.headshots);
    this.el.finalAcc.textContent = `${acc}%`;
    this.el.finalBest.textContent = this.bestScore.toLocaleString();
    this.el.newRecordBadge.classList.toggle('hidden', !isNewRecord);
    this._updateBestScoreUI();

    this.el.gameoverScreen.classList.remove('hidden');
  }

  _startWave(waveNum) {
    this.wave = waveNum;
    this.enemiesToSpawn = [];

    const total = 4 + waveNum * 2;
    for (let i = 0; i < total; i++) {
      const r = Math.random();
      if (waveNum >= 3 && r < 0.22) {
        this.enemiesToSpawn.push('heavy');
      } else if (waveNum >= 2 && r < 0.52) {
        this.enemiesToSpawn.push('drone');
      } else {
        this.enemiesToSpawn.push('scout');
      }
    }

    this.spawnTimer = 0.6;
    this.sound.playWaveStart();
    this._showBanner(`WAVE ${waveNum}`);
    this._updateWaveUI();
  }

  _showBanner(text) {
    this.el.waveBanner.textContent = text;
    this.el.waveBanner.classList.remove('hidden');
    this.bannerTimer = 2.4;
  }

  _tryShoot() {
    if (this.weapons.reloading) return;
    if (this.weapons.currentAmmo <= 0) {
      this.sound.playEmpty();
      this.weapons.startReload();
      return;
    }
    if (!this.weapons.canShoot()) return;

    const w = this.weapons.current;
    this.weapons.consumeShot();
    this.shotsFired++;

    const spread = this.weapons.isAds ? w.adsSpread : w.spread;
    const muzzleStart = this.weapons.getMuzzleWorldPosition();
    let anyHit = false;
    let anyCrit = false;

    for (let p = 0; p < w.pellets; p++) {
      const ndcX = (Math.random() - 0.5) * 2 * spread;
      const ndcY = (Math.random() - 0.5) * 2 * spread;
      this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

      // Check walls first for occlusion distance
      const wallHits = this.raycaster.intersectObjects(this.map.wallMeshes, false);
      const wallDist = wallHits.length > 0 ? wallHits[0].distance : 160;

      // Check enemy hitboxes
      const enemyHits = this.raycaster.intersectObjects(this.enemies.hitMeshes, false);
      const validEnemyHit = enemyHits.length > 0 && enemyHits[0].distance < wallDist ? enemyHits[0] : null;

      if (validEnemyHit) {
        anyHit = true;
        const hitObj = validEnemyHit.object;
        const enemy = hitObj.userData.enemy;
        const isHead = Boolean(hitObj.userData.isHead);
        if (isHead) anyCrit = true;

        const dmg = Math.round(w.damage * (isHead ? w.headshotMult : 1));
        this.weapons.spawnTracer(muzzleStart, validEnemyHit.point);
        this.weapons.spawnImpactSpark(validEnemyHit.point, isHead ? 0xff2a5f : 0xffd000);

        if (enemy && enemy.hp > 0) {
          const killed = this.enemies.damageEnemy(enemy, dmg, isHead, validEnemyHit.point);
          if (killed) {
            this._onEnemyKilled(enemy, isHead);
          }
        }
      } else if (wallHits.length > 0) {
        this.weapons.spawnTracer(muzzleStart, wallHits[0].point);
        this.weapons.spawnImpactSpark(wallHits[0].point, w.tracerColor);
      } else {
        const farPoint = new THREE.Vector3();
        this.raycaster.ray.at(120, farPoint);
        this.weapons.spawnTracer(muzzleStart, farPoint);
      }
    }

    // Visual camera recoil kick
    this.pitch = Math.min(Math.PI / 2 - 0.05, this.pitch + w.recoil * 0.28);

    if (anyHit) {
      this.shotsHit++;
      this.sound.playHit(anyCrit);
      this._triggerHitmarker(anyCrit);
    }

    this._updateWeaponUI();
  }

  _onEnemyKilled(enemy, isHeadshot) {
    this.kills++;
    if (isHeadshot) this.headshots++;

    this.combo++;
    this.comboTimer = 4.5;

    const hsBonus = isHeadshot ? 1.5 : 1.0;
    const comboMult = 1 + Math.min(this.combo - 1, 8) * 0.25;
    const gained = Math.round(enemy.cfg.score * hsBonus * comboMult);
    this.score += gained;

    this._pushKillFeed(enemy.cfg.label, gained, isHeadshot);
    this._updateScoreUI();
    this._updateWaveUI();
  }

  _pushKillFeed(label, points, isHeadshot) {
    const div = document.createElement('div');
    div.className = 'kill-entry' + (isHeadshot ? ' headshot' : '');
    div.textContent = `${isHeadshot ? '☠ HEADSHOT ' : ''}${label} +${points}`;
    this.el.killFeed.prepend(div);

    while (this.el.killFeed.children.length > 4) {
      this.el.killFeed.lastChild.remove();
    }
    setTimeout(() => div.remove(), 3500);
  }

  _triggerHitmarker(isCrit) {
    this.hitmarkerTimer = 0.14;
    this.el.hitmarker.classList.remove('hidden');
    this.el.hitmarker.classList.toggle('crit', isCrit);

    if (isCrit) {
      this.headshotTimer = 0.45;
      this.el.headshotText.classList.remove('hidden');
    }
  }

  _onPlayerHit(damage) {
    if (this.state !== 'playing') return;
    this.lastDamageTime = performance.now();
    this.damageFlash = 0.75;
    this.sound.playPlayerDamage();

    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, damage);
      this.shield -= absorbed;
      damage -= absorbed;
    }
    if (damage > 0) {
      this.hp = Math.max(0, this.hp - damage);
    }

    this._updateVitalsUI();
    if (this.hp <= 0) {
      this._gameOver();
    }
  }

  _onPickup(kind) {
    this.sound.playPickup();
    this.healFlash = 0.6;
    if (kind === 'hp') {
      this.hp = Math.min(this.maxHp, this.hp + 30);
    } else {
      this.shield = Math.min(this.maxShield, this.shield + 25);
    }
    this._updateVitalsUI();
  }

  _updatePlayer(dt) {
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const moveDir = new THREE.Vector3();
    if (this.keys['KeyW']) moveDir.add(forward);
    if (this.keys['KeyS']) moveDir.sub(forward);
    if (this.keys['KeyD']) moveDir.add(right);
    if (this.keys['KeyA']) moveDir.sub(right);
    if (moveDir.lengthSq() > 0) moveDir.normalize();

    const sprinting = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) && !this.weapons.isAds;
    const targetSpeed = this.weapons.isAds ? 5.0 : sprinting ? 12.2 : 8.2;

    const accel = this.grounded ? 14 : 5;
    this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, moveDir.x * targetSpeed, Math.min(1, dt * accel));
    this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, moveDir.z * targetSpeed, Math.min(1, dt * accel));

    // Jump & gravity
    if (this.keys['Space'] && this.grounded) {
      this.playerVel.y = 8.4;
      this.grounded = false;
    }
    this.playerVel.y -= 22.0 * dt;

    this.playerPos.addScaledVector(this.playerVel, dt);
    this.grounded = this.map.resolveCollision(this.playerPos, this.playerRadius, this.playerHeight, this.playerVel.y);
    if (this.grounded && this.playerVel.y < 0) {
      this.playerVel.y = 0;
    }

    // Footstep sound
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.grounded && horizSpeed > 2.2) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.sound.playFootstep();
        this.footstepTimer = sprinting ? 0.3 : 0.42;
      }
    }

    // Update camera transform
    this.camera.position.set(this.playerPos.x, this.playerPos.y + this.eyeHeight, this.playerPos.z);
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    // Smooth FOV zoom for ADS
    const targetFov = this.weapons.isAds ? this.weapons.current.adsFov : sprinting && horizSpeed > 8 ? 80 : this.baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 14));
      this.camera.updateProjectionMatrix();
    }

    // Scope & crosshair visibility
    const showScope = this.weapons.isAds && this.weapons.current.isScope;
    this.el.scopeOverlay.classList.toggle('hidden', !showScope);
    this.el.crosshair.classList.toggle('hidden', showScope);

    // Dynamic crosshair spread
    const spreadPx = Math.round(6 + (this.weapons.isAds ? 0 : horizSpeed * 0.85) + this.weapons.recoilOffset * 120);
    this.el.crosshair.style.setProperty('--spread', `${spreadPx}px`);

    // Shield regen after 4.5s out of combat
    if (this.shield < this.maxShield && performance.now() - this.lastDamageTime > 4500) {
      this.shield = Math.min(this.maxShield, this.shield + 8 * dt);
      this._updateVitalsUI();
    }

    return horizSpeed;
  }

  _updateWaveSystem(dt) {
    if (this.enemiesToSpawn.length > 0) {
      this.spawnTimer -= dt;
      const maxConcurrent = Math.min(10, 4 + this.wave);
      if (this.spawnTimer <= 0 && this.enemies.enemies.length < maxConcurrent) {
        const nextType = this.enemiesToSpawn.shift();
        this.enemies.spawnEnemy(nextType, this.wave, this.playerPos);
        this.spawnTimer = Math.max(0.45, 1.35 - this.wave * 0.08);
        this._updateWaveUI();
      }
    } else if (this.enemies.enemies.length === 0) {
      if (this.waveClearDelay <= 0) {
        this.waveClearDelay = 2.6;
        const clearBonus = this.wave * 250;
        this.score += clearBonus;
        this.shield = this.maxShield;
        this.hp = Math.min(this.maxHp, this.hp + 20);
        this._showBanner(`WAVE ${this.wave} CLEARED! +${clearBonus}`);
        this._updateAllHUD();
      } else {
        this.waveClearDelay -= dt;
        if (this.waveClearDelay <= 0) {
          this._startWave(this.wave + 1);
        }
      }
    }
  }

  _drawMinimap() {
    const ctx = this.el.minimapCtx;
    const size = this.el.minimap.width;
    const half = size / 2;
    const scale = size / (ARENA_HALF * 2.2);

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(4, 10, 20, 0.9)';
    ctx.fillRect(0, 0, size, size);

    // Radar range rings
    ctx.strokeStyle = 'rgba(0, 238, 255, 0.14)';
    ctx.lineWidth = 1;
    [25, 50].forEach((r) => {
      ctx.beginPath();
      ctx.arc(half, half, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.save();
    ctx.translate(half, half);
    // Rotate map so player's forward is always UP
    ctx.rotate(this.yaw);

    // Draw arena walls & blocks relative to player
    ctx.fillStyle = 'rgba(90, 140, 185, 0.45)';
    for (const b of this.map.minimapBlocks) {
      const rx = (b.x - this.playerPos.x) * scale;
      const rz = (b.z - this.playerPos.z) * scale;
      const rw = b.w * scale;
      const rd = b.d * scale;
      ctx.fillRect(rx - rw / 2, rz - rd / 2, rw, rd);
    }

    // Draw pickups
    for (const pk of this.enemies.pickups) {
      const rx = (pk.mesh.position.x - this.playerPos.x) * scale;
      const rz = (pk.mesh.position.z - this.playerPos.z) * scale;
      ctx.fillStyle = pk.kind === 'hp' ? '#00ff9d' : '#38c9ff';
      ctx.beginPath();
      ctx.arc(rx, rz, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw enemies
    for (const e of this.enemies.enemies) {
      const rx = (e.position.x - this.playerPos.x) * scale;
      const rz = (e.position.z - this.playerPos.z) * scale;
      ctx.fillStyle = e.type === 'heavy' ? '#ffd000' : '#ff3864';
      ctx.beginPath();
      ctx.arc(rx, rz, e.type === 'heavy' ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Player FOV cone
    ctx.fillStyle = 'rgba(0, 238, 255, 0.15)';
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.arc(half, half, 40, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
    ctx.closePath();
    ctx.fill();

    // Player arrow at center
    ctx.fillStyle = '#00eeff';
    ctx.beginPath();
    ctx.moveTo(half, half - 6);
    ctx.lineTo(half - 4.5, half + 5);
    ctx.lineTo(half + 4.5, half + 5);
    ctx.closePath();
    ctx.fill();
  }

  _updateBestScoreUI() {
    this.el.bestScore.textContent = this.bestScore.toLocaleString();
  }

  _updateWaveUI() {
    this.el.waveNum.textContent = String(this.wave);
    this.el.enemyLeft.textContent = String(this.enemies.enemies.length + this.enemiesToSpawn.length);
  }

  _updateScoreUI() {
    this.el.scoreVal.textContent = this.score.toLocaleString();
    if (this.combo >= 2) {
      this.el.comboBadge.textContent = `x${this.combo} COMBO`;
      this.el.comboBadge.classList.remove('hidden');
    } else {
      this.el.comboBadge.classList.add('hidden');
    }
  }

  _updateVitalsUI() {
    const hpPct = (this.hp / this.maxHp) * 100;
    const shdPct = (this.shield / this.maxShield) * 100;
    this.el.hpBar.style.width = `${hpPct}%`;
    this.el.hpBar.classList.toggle('low', hpPct <= 30);
    this.el.hpVal.textContent = String(Math.ceil(this.hp));

    this.el.shieldBar.style.width = `${shdPct}%`;
    this.el.shieldVal.textContent = String(Math.ceil(this.shield));
  }

  _updateWeaponUI() {
    const w = this.weapons.current;
    const cur = this.weapons.currentAmmo;
    this.el.weaponName.textContent = w.name;
    this.el.ammoCur.textContent = String(cur);
    this.el.ammoCur.classList.toggle('low', cur <= Math.ceil(w.magSize * 0.25));
    this.el.ammoMax.textContent = String(w.magSize);
    this.el.reloadPrompt.classList.toggle('hidden', !this.weapons.reloading);

    this.el.slots.forEach((slotEl, i) => {
      slotEl.classList.toggle('active', i === this.weapons.currentIndex);
    });
  }

  _updateAllHUD() {
    this._updateWaveUI();
    this._updateScoreUI();
    this._updateVitalsUI();
    this._updateWeaponUI();
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.state === 'playing') {
      const horizSpeed = this._updatePlayer(dt);

      // Continuous auto-fire
      if (this.mouseDownLeft && this.weapons.current.auto) {
        this._tryShoot();
      }

      const wasReloading = this.weapons.reloading;
      this.weapons.update(dt, horizSpeed, this.grounded);
      if (wasReloading !== this.weapons.reloading) {
        this._updateWeaponUI();
      }

      this._updateWaveSystem(dt);

      const playerEyePos = this.camera.position;
      this.enemies.update(
        dt,
        this.playerPos,
        playerEyePos,
        this.camera,
        (dmg) => this._onPlayerHit(dmg),
        (kind) => this._onPickup(kind)
      );

      // Combo timeout
      if (this.combo > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
          this._updateScoreUI();
        }
      }

      // HUD feedback timers
      if (this.hitmarkerTimer > 0) {
        this.hitmarkerTimer -= dt;
        if (this.hitmarkerTimer <= 0) this.el.hitmarker.classList.add('hidden');
      }
      if (this.headshotTimer > 0) {
        this.headshotTimer -= dt;
        if (this.headshotTimer <= 0) this.el.headshotText.classList.add('hidden');
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.el.waveBanner.classList.add('hidden');
      }

      if (this.damageFlash > 0) {
        this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
      }
      const lowHpPulse = this.hp <= 25 ? 0.22 + Math.sin(now * 0.008) * 0.1 : 0;
      this.el.damageOverlay.style.opacity = String(Math.max(this.damageFlash, lowHpPulse));

      if (this.healFlash > 0) {
        this.healFlash = Math.max(0, this.healFlash - dt * 2.0);
        this.el.healOverlay.style.opacity = String(this.healFlash);
      }

      this._drawMinimap();
    } else if (this.state === 'menu') {
      // Slow cinematic camera orbit in background of start screen
      const t = now * 0.00022;
      this.camera.position.set(Math.sin(t) * 28, 12, Math.cos(t) * 28);
      this.camera.lookAt(0, 2, 0);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

new FPSGame();
