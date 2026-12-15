// Main Game Engine: Physics, Collision, AI, Bosses, Particles, HUD, and Screens

import {
  SCREEN_W,
  SCREEN_H,
  TILE,
  LEVEL_ROWS,
  TILE_EMPTY,
  TILE_BRICK,
  TILE_Q_COIN,
  TILE_Q_POWER,
  TILE_Q_STAR,
  TILE_Q_1UP,
  TILE_Q_MULTI,
  TILE_USED,
  TILE_LAVA,
  TILE_LAVA_TOP,
  TILE_ICE,
  TILE_HIDDEN_1UP,
  TILE_HIDDEN_COIN,
  TILE_SPRING,
  TILE_COIN,
  TILE_AXE,
  TILE_FLAG_POLE,
  TILE_FLAG_TOP,
  SOLID_TILES,
  ONE_WAY_TILES,
  PHYSICS,
  THEMES,
  WORLD_NAMES,
} from './constants.js';
import { SoundEngine } from './audio.js';
import {
  drawBackground,
  drawTile,
  drawPlayer,
  drawEnemy,
  drawItem,
  drawPrincess,
} from './sprites.js';
import { createLevel, getAllStageList } from './levels.js';

const STORAGE_CLEARED = 'spk_cleared_v1';
const STORAGE_HISCORE = 'spk_hiscore_v1';

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class SuperPixelKingdomGame {
  constructor(canvas, uiHooks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.ui = uiHooks;
    this.sound = new SoundEngine();

    this.state = 'title'; // title | stage_intro | playing | paused | dying | flag_slide | castle_clear | gameover | ending
    this.time = 0;
    this.stateTimer = 0;

    this.world = 1;
    this.stage = 1;
    this.score = 0;
    this.hiScore = this._loadHiScore();
    this.coins = 0;
    this.lives = 5;
    this.levelTime = 400;
    this.clearedStages = this._loadCleared();

    this.level = null;
    this.camX = 0;
    this.player = null;
    this.enemies = [];
    this.items = [];
    this.fireballs = [];
    this.enemyProjectiles = [];
    this.particles = [];
    this.popups = [];
    this.bumpedTiles = new Map(); // "c,r" -> { t, max }
    this.multiCoinHits = new Map(); // "c,r" -> remaining hits
    this.cheepTimer = 1.6;
    this.lakituSpawned = false;
    this.flagY = 0;
    this.bridgeCollapseTimer = 0;
    this.bridgeCollapseCol = 0;
    this.castleWalkDone = false;
    this.fireworksLeft = 0;
    this.fireworkTimer = 0;

    this.keys = {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      run: false,
    };
    this.jumpJustPressed = false;
    this.fireJustPressed = false;

    this.allStages = getAllStageList();
    this._raf = null;
    this._lastTs = 0;
  }

  _loadCleared() {
    try {
      const raw = localStorage.getItem(STORAGE_CLEARED);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  _saveCleared(code) {
    this.clearedStages.add(code);
    try {
      localStorage.setItem(STORAGE_CLEARED, JSON.stringify([...this.clearedStages]));
    } catch {}
  }

  _loadHiScore() {
    try {
      return parseInt(localStorage.getItem(STORAGE_HISCORE) || '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  _saveHiScore() {
    if (this.score > this.hiScore) {
      this.hiScore = this.score;
      try {
        localStorage.setItem(STORAGE_HISCORE, String(this.hiScore));
      } catch {}
    }
  }

  startLoop() {
    this._lastTs = performance.now();
    const step = (ts) => {
      const dt = Math.min(0.033, Math.max(0.001, (ts - this._lastTs) / 1000));
      this._lastTs = ts;
      this.update(dt);
      this.render();
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  setInput(action, pressed) {
    if (pressed) this.sound.unlock();
    if (action === 'jump' && pressed && !this.keys.jump) {
      this.jumpJustPressed = true;
    }
    if (action === 'run' && pressed && !this.keys.run) {
      this.fireJustPressed = true;
    }
    this.keys[action] = pressed;
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.sound.stopBgm();
      this.ui.syncOverlay(this);
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this._playStageBgm();
      this.ui.syncOverlay(this);
    }
  }

  startNewGame(world = 1, stage = 1) {
    this.sound.unlock();
    this.world = world;
    this.stage = stage;
    this.score = 0;
    this.coins = 0;
    this.lives = 5;
    this.loadStage(world, stage, 0);
  }

  selectStage(world, stage) {
    this.sound.unlock();
    this.world = world;
    this.stage = stage;
    if (this.lives <= 0) this.lives = 5;
    this.loadStage(world, stage, this.player ? this.player.power : 0);
  }

  returnToTitle() {
    this.sound.stopBgm();
    this.state = 'title';
    this.ui.syncOverlay(this);
  }

  continueWorld() {
    this.sound.unlock();
    this.lives = 5;
    this.score = Math.floor(this.score / 2);
    this.loadStage(this.world, 1, 0);
  }

  loadStage(world, stage, keepPower = 0) {
    this.world = world;
    this.stage = stage;
    this.level = createLevel(world, stage);
    this.levelTime = this.level.timeLimit;
    this.camX = 0;

    const power = keepPower;
    const h = power >= 1 ? 28 : 15;
    this.player = {
      x: this.level.spawnX,
      y: this.level.spawnY + (16 - h),
      w: 12,
      h,
      vx: 0,
      vy: 0,
      facing: 1,
      power, // 0=small, 1=big, 2=fire
      onGround: false,
      crouching: false,
      coyote: 0,
      jumpBuf: 0,
      invuln: 0,
      starTimer: 0,
      stompCombo: 0,
      dead: false,
      fireCooldown: 0,
    };

    // Instantiate enemies
    this.enemies = this.level.enemies.map((def) => this._makeEnemy(def));
    this.items = [];
    this.fireballs = [];
    this.enemyProjectiles = [];
    this.particles = [];
    this.popups = [];
    this.bumpedTiles.clear();
    this.multiCoinHits.clear();
    this.cheepTimer = 1.6;
    this.lakituSpawned = false;
    this.flagY = 5 * TILE;
    this.castleWalkDone = false;

    this.state = 'stage_intro';
    this.stateTimer = 1.5;
    this.sound.stopBgm();
    this.ui.syncOverlay(this);
  }

  _makeEnemy(def) {
    const base = {
      type: def.type,
      x: def.x,
      y: def.y,
      w: 16,
      h: 16,
      vx: -38,
      vy: 0,
      active: false,
      dead: false,
      squished: false,
      squishTimer: 0,
      shell: false,
      shellSpeed: 0,
      color: def.color || 'green',
      facing: -1,
      timer: 0,
    };
    if (def.type === 'koopa' || def.type === 'parakoopa') {
      base.h = 22;
      base.y -= 6;
      if (def.type === 'parakoopa') {
        base.vy = -120;
        base.baseY = base.y;
      }
    } else if (def.type === 'piranha') {
      base.w = 14;
      base.h = 20;
      base.vx = 0;
      base.baseY = def.baseY;
      base.phase = 0;
      base.y = def.baseY + 4;
    } else if (def.type === 'hammerbro') {
      base.w = 14;
      base.h = 24;
      base.y -= 8;
      base.originX = def.x;
      base.vx = 24;
      base.throwTimer = 1.4;
      base.jumpTimer = 2.2;
    } else if (def.type === 'cheep') {
      base.vx = -42;
      base.baseY = def.y;
      base.phase = Math.random() * 6;
    } else if (def.type === 'blooper') {
      base.vx = 0;
      base.vy = 0;
      base.timer = 0.8;
    } else if (def.type === 'boss') {
      base.w = 34;
      base.h = 38;
      base.vx = -34;
      base.minX = def.minX;
      base.maxX = def.maxX;
      base.hp = def.hp || 5;
      base.throwsHammers = Boolean(def.throwsHammers);
      base.fireRate = def.fireRate || 2.0;
      base.fireTimer = 1.2;
      base.jumpTimer = 2.0;
    }
    return base;
  }

  _playStageBgm() {
    if (!this.level) return;
    if (this.player && this.player.starTimer > 0) {
      this.sound.playBgm('star', false);
    } else {
      this.sound.playBgm(this.level.theme.bgm, this.levelTime <= 100);
    }
  }

  addScore(pts, x, y, label = null) {
    this.score += pts;
    this._saveHiScore();
    if (x !== undefined && y !== undefined) {
      this.popups.push({
        x,
        y,
        text: label || String(pts),
        life: 0.75,
        vy: -38,
      });
    }
  }

  addCoin(x, y) {
    this.coins++;
    this.sound.sfxCoin();
    this.addScore(200, x, y, '200');
    if (this.coins >= 100) {
      this.coins -= 100;
      this.lives++;
      this.sound.sfx1Up();
      this.popups.push({ x, y: y - 10, text: '1UP!', life: 1.0, vy: -42, color: '#68ff68' });
    }
  }

  update(dt) {
    this.time += dt;

    if (this.state === 'title' || this.state === 'paused' || this.state === 'gameover' || this.state === 'ending') {
      this.jumpJustPressed = false;
      this.fireJustPressed = false;
      return;
    }

    if (this.state === 'stage_intro') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'playing';
        this._playStageBgm();
        this.ui.syncOverlay(this);
      }
      this.jumpJustPressed = false;
      this.fireJustPressed = false;
      return;
    }

    if (this.state === 'dying') {
      this.stateTimer -= dt;
      this.player.vy += PHYSICS.GRAVITY * dt;
      this.player.y += this.player.vy * dt;
      if (this.stateTimer <= 0) {
        this.lives--;
        if (this.lives <= 0) {
          this.state = 'gameover';
          this.sound.sfxGameOver();
          this.ui.syncOverlay(this);
        } else {
          this.loadStage(this.world, this.stage, 0);
        }
      }
      return;
    }

    if (this.state === 'flag_slide') {
      this._updateFlagSlide(dt);
      this._updateParticlesAndPopups(dt);
      return;
    }

    if (this.state === 'castle_clear') {
      this._updateCastleClear(dt);
      this._updateParticlesAndPopups(dt);
      return;
    }

    // Main PLAYING state
    this._updateTimers(dt);
    this._updatePlatforms(dt);
    this._updateFirebars(dt);
    this._updateCannons(dt);
    this._updateSpecialSpawners(dt);
    this._updatePlayer(dt);
    this._updateItems(dt);
    this._updateFireballs(dt);
    this._updateEnemies(dt);
    this._updateEnemyProjectiles(dt);
    this._updateParticlesAndPopups(dt);
    this._updateCamera();

    this.jumpJustPressed = false;
    this.fireJustPressed = false;
  }

  _updateTimers(dt) {
    const prevInt = Math.ceil(this.levelTime);
    this.levelTime = Math.max(0, this.levelTime - dt * 1.6);
    const curInt = Math.ceil(this.levelTime);
    if (prevInt > 100 && curInt <= 100 && this.player.starTimer <= 0) {
      this._playStageBgm();
    }
    if (this.levelTime <= 0) {
      this._killPlayer();
    }

    // Bumped tiles animation
    for (const [key, b] of this.bumpedTiles.entries()) {
      b.t += dt;
      if (b.t >= 0.16) this.bumpedTiles.delete(key);
    }
  }

  _updatePlatforms(dt) {
    for (const pl of this.level.platforms) {
      pl.prevX = pl.x;
      pl.prevY = pl.y;
      if (pl.mode === 'vertical') {
        pl.phase += dt * pl.speed;
        pl.y = pl.oy + Math.sin(pl.phase) * pl.range;
      } else if (pl.mode === 'horizontal') {
        pl.phase += dt * pl.speed;
        pl.x = pl.ox + Math.sin(pl.phase) * pl.range;
      } else if (pl.mode === 'falling' && pl.triggered) {
        pl.vy += 260 * dt;
        pl.y += pl.vy * dt;
      }
      pl.dx = pl.x - pl.prevX;
      pl.dy = pl.y - pl.prevY;
    }
  }

  _updateFirebars(dt) {
    for (const fb of this.level.firebars) {
      fb.angle += fb.speed * dt;
    }
  }

  _updateCannons(dt) {
    const p = this.player;
    for (const cn of this.level.cannons) {
      const cx = cn.col * TILE;
      const dist = Math.abs(cx - p.x);
      if (dist > 36 && dist < SCREEN_W * 0.8) {
        cn.timer -= dt;
        if (cn.timer <= 0) {
          cn.timer = Math.max(2.1, 3.4 - this.world * 0.14);
          const dir = p.x < cx ? -1 : 1;
          this.enemies.push({
            type: 'bullet',
            x: cx + (dir > 0 ? 12 : -12),
            y: cn.row * TILE + 2,
            w: 16,
            h: 12,
            vx: dir * (105 + this.world * 6),
            vy: 0,
            active: true,
            dead: false,
          });
          this.sound.sfxBump();
        }
      }
    }
  }

  _updateSpecialSpawners(dt) {
    const p = this.player;
    if (this.level.cheepSpawner && p.x > 16 * TILE && p.x < this.level.goalX - 18 * TILE) {
      this.cheepTimer -= dt;
      if (this.cheepTimer <= 0) {
        this.cheepTimer = Math.max(0.85, 1.8 - this.world * 0.12);
        this.enemies.push({
          type: 'cheep',
          leaper: true,
          x: p.x + (Math.random() * 140 - 30),
          y: SCREEN_H + 10,
          w: 14,
          h: 12,
          vx: (Math.random() < 0.7 ? 1 : -1) * (45 + Math.random() * 45),
          vy: -(330 + Math.random() * 65),
          active: true,
          dead: false,
        });
      }
    }

    if (this.level.lakituEnabled && !this.lakituSpawned && p.x > 18 * TILE) {
      this.lakituSpawned = true;
      this.enemies.push({
        type: 'lakitu',
        x: p.x + 140,
        y: 34,
        w: 16,
        h: 18,
        vx: -40,
        vy: 0,
        active: true,
        dead: false,
        throwTimer: 2.2,
      });
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if (p.starTimer > 0) {
      p.starTimer -= dt;
      if (p.starTimer <= 0) {
        p.starTimer = 0;
        this._playStageBgm();
      }
    }

    // Crouch handling (big/fire only)
    const wantCrouch = this.keys.down && p.power >= 1 && p.onGround && !this.level.isWater;
    if (wantCrouch !== p.crouching) {
      p.crouching = wantCrouch;
      const newH = p.crouching ? 18 : 28;
      p.y += p.h - newH;
      p.h = newH;
    }

    // Horizontal movement
    const onIce = this._isStandingOnIce(p);
    const maxSpd = this.level.isWater
      ? PHYSICS.SWIM_MAX_X
      : this.keys.run
      ? PHYSICS.MAX_RUN
      : PHYSICS.MAX_WALK;
    const accel = p.onGround
      ? this.keys.run
        ? PHYSICS.RUN_ACCEL
        : PHYSICS.WALK_ACCEL
      : PHYSICS.AIR_ACCEL;

    const moveDir = p.crouching ? 0 : (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);

    if (moveDir !== 0) {
      p.facing = moveDir;
      if (p.vx * moveDir < 0 && p.onGround) {
        // Skid turnaround
        p.vx += moveDir * (onIce ? PHYSICS.ICE_FRICTION * 2.5 : PHYSICS.SKID_DECEL) * dt;
      } else {
        p.vx += moveDir * (onIce ? accel * 0.55 : accel) * dt;
      }
      if (Math.abs(p.vx) > maxSpd) {
        p.vx = Math.sign(p.vx) * Math.max(maxSpd, Math.abs(p.vx) - 420 * dt);
      }
    } else if (p.onGround || this.level.isWater) {
      const fric = onIce ? PHYSICS.ICE_FRICTION : PHYSICS.FRICTION;
      if (Math.abs(p.vx) <= fric * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * fric * dt;
    }

    // Coyote & Jump buffer
    if (p.onGround) {
      p.coyote = PHYSICS.COYOTE_TIME;
      p.stompCombo = 0;
    } else {
      p.coyote = Math.max(0, p.coyote - dt);
    }

    if (this.jumpJustPressed) {
      p.jumpBuf = PHYSICS.JUMP_BUFFER;
    } else {
      p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    }

    // Jump or Swim
    if (this.level.isWater) {
      if (this.jumpJustPressed) {
        p.vy = PHYSICS.SWIM_JUMP;
        this.sound.sfxSwim();
      }
      p.vy = Math.min(PHYSICS.SWIM_MAX_FALL, p.vy + PHYSICS.SWIM_GRAVITY * dt);
    } else {
      if (p.jumpBuf > 0 && p.coyote > 0) {
        const speedBonus = (Math.abs(p.vx) / PHYSICS.MAX_RUN) * PHYSICS.JUMP_RUN_BONUS;
        p.vy = PHYSICS.JUMP_VEL + speedBonus;
        p.onGround = false;
        p.coyote = 0;
        p.jumpBuf = 0;
        this.sound.sfxJump(p.power >= 1);
      }
      const grav = p.vy < 0 && this.keys.jump ? PHYSICS.GRAVITY_HOLD : PHYSICS.GRAVITY;
      p.vy = Math.min(PHYSICS.MAX_FALL, p.vy + grav * dt);
    }

    // Fireball shooting
    if (this.fireJustPressed && p.power === 2 && p.fireCooldown <= 0 && this.fireballs.length < 2) {
      p.fireCooldown = 0.22;
      this.fireballs.push({
        x: p.x + (p.facing > 0 ? p.w : -6),
        y: p.y + 8,
        w: 6,
        h: 6,
        vx: p.facing * 230,
        vy: 50,
        life: 2.2,
      });
      this.sound.sfxFireball();
    }

    // Move & Collide X
    p.x += p.vx * dt;
    if (p.x < this.camX) {
      p.x = this.camX;
      p.vx = Math.max(0, p.vx);
    }
    this._resolvePlayerX(p);

    // Move & Collide Y
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.onGround = false;
    this._resolvePlayerY(p, prevBottom);

    // Moving platforms collision
    for (const pl of this.level.platforms) {
      const withinX = p.x + p.w > pl.x + 1 && p.x < pl.x + pl.w - 1;
      if (withinX && p.vy >= 0 && prevBottom <= pl.y + 5 && p.y + p.h >= pl.y) {
        p.y = pl.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.x += pl.dx;
        if (pl.mode === 'falling') pl.triggered = true;
      }
    }

    // Tile pickups / hazards / goals
    this._checkPlayerSpecialTiles(p);

    // Firebar hazard check
    for (const fb of this.level.firebars) {
      for (let i = 1; i <= fb.length; i++) {
        const fx = fb.cx + Math.cos(fb.angle) * (i * 8);
        const fy = fb.cy + Math.sin(fb.angle) * (i * 8);
        if (fx + 3 > p.x && fx - 3 < p.x + p.w && fy + 3 > p.y && fy - 3 < p.y + p.h) {
          this._hurtPlayer();
          break;
        }
      }
    }

    // Pit fall
    if (p.y > SCREEN_H + 18) {
      this._killPlayer();
    }
  }

  _isStandingOnIce(p) {
    if (!p.onGround) return false;
    const c = Math.floor((p.x + p.w / 2) / TILE);
    const r = Math.floor((p.y + p.h + 2) / TILE);
    return this._getTile(c, r) === TILE_ICE;
  }

  _getTile(c, r) {
    if (c < 0 || c >= this.level.width || r < 0 || r >= this.level.height) return TILE_EMPTY;
    return this.level.grid[r][c];
  }

  _setTile(c, r, id) {
    if (c < 0 || c >= this.level.width || r < 0 || r >= this.level.height) return;
    this.level.grid[r][c] = id;
  }

  _resolvePlayerX(p) {
    const top = Math.floor((p.y + 1) / TILE);
    const bot = Math.floor((p.y + p.h - 1) / TILE);
    if (p.vx > 0) {
      const right = Math.floor((p.x + p.w) / TILE);
      for (let r = top; r <= bot; r++) {
        if (SOLID_TILES.has(this._getTile(right, r))) {
          p.x = right * TILE - p.w;
          p.vx = 0;
          break;
        }
      }
    } else if (p.vx < 0) {
      const left = Math.floor(p.x / TILE);
      for (let r = top; r <= bot; r++) {
        if (SOLID_TILES.has(this._getTile(left, r))) {
          p.x = (left + 1) * TILE;
          p.vx = 0;
          break;
        }
      }
    }
  }

  _resolvePlayerY(p, prevBottom) {
    const left = Math.floor((p.x + 1) / TILE);
    const right = Math.floor((p.x + p.w - 1) / TILE);

    if (p.vy >= 0) {
      const bot = Math.floor((p.y + p.h) / TILE);
      for (let c = left; c <= right; c++) {
        const t = this._getTile(c, bot);
        if (SOLID_TILES.has(t)) {
          p.y = bot * TILE - p.h;
          p.vy = 0;
          p.onGround = true;
          return;
        }
        if (ONE_WAY_TILES.has(t) && prevBottom <= bot * TILE + 4) {
          p.y = bot * TILE - p.h;
          p.vy = 0;
          p.onGround = true;
          return;
        }
        if (t === TILE_SPRING && prevBottom <= bot * TILE + 6) {
          p.y = bot * TILE - p.h;
          p.vy = this.keys.jump ? -460 : -340;
          p.onGround = false;
          this.sound.sfxSpring();
          return;
        }
      }
    } else {
      const top = Math.floor(p.y / TILE);
      // Corner correction for smooth jumping past brick edges
      const hitCols = [];
      for (let c = left; c <= right; c++) {
        const t = this._getTile(c, top);
        if (SOLID_TILES.has(t) || t === TILE_HIDDEN_1UP || t === TILE_HIDDEN_COIN) {
          hitCols.push(c);
        }
      }
      if (hitCols.length === 1) {
        const c = hitCols[0];
        const t = this._getTile(c, top);
        if (SOLID_TILES.has(t)) {
          const tileLeft = c * TILE;
          const tileRight = tileLeft + TILE;
          if (p.x + p.w - tileLeft <= 4) {
            p.x = tileLeft - p.w;
            return;
          }
          if (tileRight - p.x <= 4) {
            p.x = tileRight;
            return;
          }
        }
      }
      if (hitCols.length > 0) {
        // Pick tile closest to player's horizontal center
        const pCenter = p.x + p.w / 2;
        let bestC = hitCols[0];
        let bestDist = Infinity;
        for (const c of hitCols) {
          const d = Math.abs(c * TILE + 8 - pCenter);
          if (d < bestDist) {
            bestDist = d;
            bestC = c;
          }
        }
        p.y = (top + 1) * TILE;
        p.vy = 18;
        this._hitBlockFromBelow(bestC, top);
      }
    }
  }

  _hitBlockFromBelow(c, r) {
    const t = this._getTile(c, r);
    const key = `${c},${r}`;
    const bx = c * TILE;
    const by = r * TILE;

    // Knock enemies standing directly on top of bumped block
    for (const e of this.enemies) {
      if (!e.dead && e.x + e.w > bx && e.x < bx + TILE && Math.abs(e.y + e.h - by) < 6) {
        e.dead = true;
        e.vy = -180;
        this.addScore(100, e.x, e.y);
        this.sound.sfxKick();
      }
    }

    if (t === TILE_Q_COIN || t === TILE_HIDDEN_COIN) {
      this._setTile(c, r, TILE_USED);
      this.bumpedTiles.set(key, { t: 0 });
      this.addCoin(bx + 4, by - 12);
      this._spawnCoinPop(bx + 8, by - 4);
    } else if (t === TILE_Q_MULTI) {
      let rem = this.multiCoinHits.has(key) ? this.multiCoinHits.get(key) : 6;
      rem--;
      this.multiCoinHits.set(key, rem);
      this.bumpedTiles.set(key, { t: 0 });
      this.addCoin(bx + 4, by - 12);
      this._spawnCoinPop(bx + 8, by - 4);
      if (rem <= 0) this._setTile(c, r, TILE_USED);
    } else if (t === TILE_Q_POWER) {
      this._setTile(c, r, TILE_USED);
      this.bumpedTiles.set(key, { t: 0 });
      const itemType = this.player.power === 0 ? 'mushroom' : 'flower';
      this._spawnItem(itemType, bx, by - TILE);
      this.sound.sfxPowerAppear();
    } else if (t === TILE_Q_STAR) {
      this._setTile(c, r, TILE_USED);
      this.bumpedTiles.set(key, { t: 0 });
      this._spawnItem('star', bx, by - TILE);
      this.sound.sfxPowerAppear();
    } else if (t === TILE_Q_1UP || t === TILE_HIDDEN_1UP) {
      this._setTile(c, r, TILE_USED);
      this.bumpedTiles.set(key, { t: 0 });
      this._spawnItem('1up', bx, by - TILE);
      this.sound.sfxPowerAppear();
    } else if (t === TILE_BRICK) {
      if (this.player.power >= 1) {
        this._setTile(c, r, TILE_EMPTY);
        this.sound.sfxBreak();
        this.addScore(50);
        for (let i = 0; i < 4; i++) {
          this.particles.push({
            x: bx + (i % 2) * 8,
            y: by + Math.floor(i / 2) * 8,
            vx: (i % 2 === 0 ? -1 : 1) * (50 + Math.random() * 40),
            vy: -170 - Math.floor(i / 2) * 40,
            size: 6,
            color: this.level.theme.brickMain,
            life: 0.75,
            grav: 780,
          });
        }
      } else {
        this.bumpedTiles.set(key, { t: 0 });
        this.sound.sfxBump();
      }
    } else {
      this.sound.sfxBump();
    }
  }

  _checkPlayerSpecialTiles(p) {
    const c1 = Math.floor(p.x / TILE);
    const c2 = Math.floor((p.x + p.w) / TILE);
    const r1 = Math.floor(p.y / TILE);
    const r2 = Math.floor((p.y + p.h) / TILE);

    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        const t = this._getTile(c, r);
        if (t === TILE_COIN) {
          this._setTile(c, r, TILE_EMPTY);
          this.addCoin(c * TILE, r * TILE);
        } else if (t === TILE_LAVA || t === TILE_LAVA_TOP) {
          this._killPlayer();
          return;
        } else if (t === TILE_FLAG_POLE || t === TILE_FLAG_TOP) {
          this._triggerFlagGoal();
          return;
        } else if (t === TILE_AXE) {
          this._setTile(c, r, TILE_EMPTY);
          this._triggerCastleClear();
          return;
        }
      }
    }
  }

  _spawnCoinPop(x, y) {
    this.particles.push({
      x: x - 3,
      y,
      vx: 0,
      vy: -190,
      size: 6,
      color: '#ffd820',
      life: 0.42,
      grav: 620,
    });
  }

  _spawnItem(type, x, y) {
    this.items.push({
      type,
      x,
      y: y + 10,
      targetY: y,
      emerging: true,
      w: 16,
      h: 16,
      vx: type === 'flower' ? 0 : 54,
      vy: 0,
    });
  }

  _updateItems(dt) {
    const p = this.player;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (it.emerging) {
        it.y -= 36 * dt;
        if (it.y <= it.targetY) {
          it.y = it.targetY;
          it.emerging = false;
        }
        continue;
      }

      if (it.type !== 'flower') {
        it.vy = Math.min(PHYSICS.MAX_FALL, it.vy + PHYSICS.GRAVITY * 0.85 * dt);
        it.x += it.vx * dt;
        // X wall bounce
        const c = Math.floor((it.vx > 0 ? it.x + it.w : it.x) / TILE);
        const r = Math.floor((it.y + 8) / TILE);
        if (SOLID_TILES.has(this._getTile(c, r))) {
          it.vx = -it.vx;
        }
        // Y ground
        it.y += it.vy * dt;
        const bc1 = Math.floor((it.x + 2) / TILE);
        const bc2 = Math.floor((it.x + it.w - 2) / TILE);
        const br = Math.floor((it.y + it.h) / TILE);
        if (it.vy >= 0 && (SOLID_TILES.has(this._getTile(bc1, br)) || SOLID_TILES.has(this._getTile(bc2, br)))) {
          it.y = br * TILE - it.h;
          it.vy = it.type === 'star' ? -240 : 0;
        }
      }

      if (rectsOverlap(p, it)) {
        if (it.type === 'mushroom') {
          if (p.power === 0) {
            p.power = 1;
            p.y -= 13;
            p.h = 28;
          }
          this.sound.sfxPowerUp();
          this.addScore(1000, it.x, it.y);
        } else if (it.type === 'flower') {
          if (p.power === 0) {
            p.y -= 13;
            p.h = 28;
          }
          p.power = 2;
          this.sound.sfxPowerUp();
          this.addScore(1000, it.x, it.y);
        } else if (it.type === 'star') {
          p.starTimer = 11.0;
          this.sound.sfxPowerUp();
          this._playStageBgm();
          this.addScore(1000, it.x, it.y, 'STAR!');
        } else if (it.type === '1up') {
          this.lives++;
          this.sound.sfx1Up();
          this.popups.push({ x: it.x, y: it.y, text: '1UP!', life: 1.0, vy: -40, color: '#68ff68' });
        }
        this.items.splice(i, 1);
      } else if (it.y > SCREEN_H + 30) {
        this.items.splice(i, 1);
      }
    }
  }

  _updateFireballs(dt) {
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const f = this.fireballs[i];
      f.life -= dt;
      f.vy += 840 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;

      // Ground bounce
      const bc = Math.floor((f.x + 3) / TILE);
      const br = Math.floor((f.y + f.h) / TILE);
      if (SOLID_TILES.has(this._getTile(bc, br))) {
        f.y = br * TILE - f.h;
        f.vy = -210;
      }

      // Wall hit
      const wc = Math.floor((f.vx > 0 ? f.x + f.w : f.x) / TILE);
      const wr = Math.floor((f.y + 3) / TILE);
      let dead = f.life <= 0 || SOLID_TILES.has(this._getTile(wc, wr)) || f.y > SCREEN_H + 20;

      // Enemy hit
      if (!dead) {
        for (const e of this.enemies) {
          if (e.dead || e.squished) continue;
          if (rectsOverlap(f, e)) {
            dead = true;
            if (e.type === 'boss') {
              e.hp--;
              this.sound.sfxKick();
              if (e.hp <= 0) {
                e.dead = true;
                e.vy = -140;
                this.addScore(5000, e.x, e.y, '5000');
              }
            } else if (e.type !== 'bullet') {
              e.dead = true;
              e.vy = -160;
              this.sound.sfxKick();
              this.addScore(200, e.x, e.y);
            }
            break;
          }
        }
      }

      if (dead) {
        for (let k = 0; k < 5; k++) {
          this.particles.push({
            x: f.x,
            y: f.y,
            vx: (Math.random() - 0.5) * 120,
            vy: (Math.random() - 0.5) * 120,
            size: 3,
            color: k % 2 ? '#ff8820' : '#fff060',
            life: 0.22,
            grav: 0,
          });
        }
        this.fireballs.splice(i, 1);
      }
    }
  }

  _updateEnemies(dt) {
    const p = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.active) {
        if (e.x < this.camX + SCREEN_W + 48) e.active = true;
        else continue;
      }

      if (e.dead) {
        e.vy += 680 * dt;
        e.y += e.vy * dt;
        if (e.y > SCREEN_H + 60) this.enemies.splice(i, 1);
        continue;
      }

      if (e.squished) {
        e.squishTimer -= dt;
        if (e.squishTimer <= 0) this.enemies.splice(i, 1);
        continue;
      }

      // Per-type movement
      if (e.type === 'piranha') {
        const playerNear = Math.abs(p.x + p.w / 2 - (e.x + e.w / 2)) < 28;
        const hiddenInPipe = Math.sin(e.phase) <= 0;
        if (!(hiddenInPipe && playerNear)) {
          e.phase += dt * 1.4;
        }
        const cycle = Math.sin(e.phase);
        const offset = Math.max(0, cycle) * 20;
        e.y = e.baseY + 2 - offset;
      } else if (e.type === 'bullet') {
        e.x += e.vx * dt;
      } else if (e.type === 'cheep') {
        if (e.leaper) {
          e.vy += 420 * dt;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        } else {
          e.phase += dt * 3;
          e.x += e.vx * dt;
          e.y = e.baseY + Math.sin(e.phase) * 16;
        }
      } else if (e.type === 'blooper') {
        e.timer -= dt;
        if (e.timer <= 0) {
          e.timer = 1.1;
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          e.vx = Math.sign(dx || -1) * 52;
          e.vy = dy < 10 ? -68 : 28;
        }
        e.vy = Math.min(44, e.vy + 75 * dt);
        e.x += e.vx * dt;
        e.y = Math.max(24, Math.min(SCREEN_H - 40, e.y + e.vy * dt));
      } else if (e.type === 'lakitu') {
        const targetX = p.x + 56;
        e.vx += Math.sign(targetX - e.x) * 180 * dt;
        e.vx = Math.max(-110, Math.min(110, e.vx));
        e.x += e.vx * dt;
        e.y = 32 + Math.sin(this.time * 2.5) * 6;
        e.throwTimer -= dt;
        if (e.throwTimer <= 0 && p.x < this.level.goalX - 18 * TILE) {
          e.throwTimer = Math.max(2.2, 3.6 - this.world * 0.15);
          this.enemies.push({
            type: 'spiny',
            x: e.x,
            y: e.y + 10,
            w: 16,
            h: 16,
            vx: p.x < e.x ? -46 : 46,
            vy: -90,
            active: true,
            dead: false,
          });
        }
      } else if (e.type === 'boss') {
        e.facing = p.x < e.x ? -1 : 1;
        e.x += e.vx * dt;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.vx = Math.abs(e.vx);
        } else if (e.x > e.maxX) {
          e.x = e.maxX;
          e.vx = -Math.abs(e.vx);
        }
        e.vy += PHYSICS.GRAVITY * 0.65 * dt;
        e.y += e.vy * dt;
        const br = Math.floor((e.y + e.h) / TILE);
        const bc = Math.floor((e.x + e.w / 2) / TILE);
        if (e.vy >= 0 && SOLID_TILES.has(this._getTile(bc, br))) {
          e.y = br * TILE - e.h;
          e.vy = 0;
        }
        e.jumpTimer -= dt;
        if (e.jumpTimer <= 0 && e.vy === 0) {
          e.jumpTimer = 1.6 + Math.random() * 1.4;
          e.vy = -215;
        }
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireRate;
          this.enemyProjectiles.push({
            kind: 'fire',
            x: e.x + (e.facing < 0 ? -8 : e.w),
            y: e.y + 12,
            w: 12,
            h: 7,
            vx: e.facing * (95 + this.world * 7),
            vy: 0,
            life: 4.5,
          });
          if (e.throwsHammers) {
            this.enemyProjectiles.push({
              kind: 'hammer',
              x: e.x + 12,
              y: e.y - 4,
              w: 8,
              h: 8,
              vx: e.facing * (65 + Math.random() * 45),
              vy: -220,
              life: 3.0,
            });
          }
        }
      } else {
        // Walking / Hopping enemies (goomba, koopa, parakoopa, spiny, hammerbro)
        if (e.type === 'hammerbro') {
          e.facing = p.x < e.x ? -1 : 1;
          if (e.x < e.originX - 24) e.vx = 26;
          if (e.x > e.originX + 24) e.vx = -26;
          e.throwTimer -= dt;
          if (e.throwTimer <= 0) {
            e.throwTimer = 1.3 + Math.random() * 0.8;
            this.enemyProjectiles.push({
              kind: 'hammer',
              x: e.x + 4,
              y: e.y,
              w: 8,
              h: 8,
              vx: e.facing * (72 + Math.random() * 35),
              vy: -230,
              life: 3.0,
            });
          }
          e.jumpTimer -= dt;
          if (e.jumpTimer <= 0 && e.vy === 0) {
            e.jumpTimer = 2.0 + Math.random() * 1.2;
            e.vy = -230;
          }
        }

        e.vy = Math.min(PHYSICS.MAX_FALL, e.vy + PHYSICS.GRAVITY * 0.85 * dt);
        e.x += e.vx * dt;

        // Wall reverse
        const wc = Math.floor((e.vx > 0 ? e.x + e.w : e.x) / TILE);
        const wr = Math.floor((e.y + e.h / 2) / TILE);
        if (SOLID_TILES.has(this._getTile(wc, wr))) {
          e.vx = -e.vx;
          if (e.shell && Math.abs(e.vx) > 100) this.sound.sfxBump();
        }

        e.y += e.vy * dt;
        const bc1 = Math.floor((e.x + 2) / TILE);
        const bc2 = Math.floor((e.x + e.w - 2) / TILE);
        const br = Math.floor((e.y + e.h) / TILE);
        const landed =
          e.vy >= 0 &&
          (SOLID_TILES.has(this._getTile(bc1, br)) ||
            SOLID_TILES.has(this._getTile(bc2, br)) ||
            ONE_WAY_TILES.has(this._getTile(bc1, br)) ||
            ONE_WAY_TILES.has(this._getTile(bc2, br)));

        if (landed) {
          e.y = br * TILE - e.h;
          e.vy = e.type === 'parakoopa' ? -225 : 0;
          // Red koopa turns at ledges
          if (e.type === 'koopa' && e.color === 'red' && !e.shell) {
            const aheadC = Math.floor((e.vx > 0 ? e.x + e.w + 2 : e.x - 2) / TILE);
            const aheadTile = this._getTile(aheadC, br);
            if (!SOLID_TILES.has(aheadTile) && !ONE_WAY_TILES.has(aheadTile)) {
              e.vx = -e.vx;
            }
          }
        }
      }

      // Sliding shell kills other enemies
      if (e.shell && Math.abs(e.vx) > 80) {
        for (const other of this.enemies) {
          if (other === e || other.dead || other.squished || other.type === 'boss') continue;
          if (rectsOverlap(e, other)) {
            other.dead = true;
            other.vy = -170;
            this.sound.sfxKick();
            this.addScore(200, other.x, other.y);
          }
        }
      }

      // Player collision with enemy
      const piranhaHidden = e.type === 'piranha' && e.y >= e.baseY - 2;
      if (!piranhaHidden && rectsOverlap(p, e)) {
        if (p.starTimer > 0 && e.type !== 'boss') {
          e.dead = true;
          e.vy = -190;
          this.sound.sfxKick();
          this.addScore(200, e.x, e.y);
        } else {
          const canStomp =
            !this.level.isWater &&
            e.type !== 'piranha' &&
            e.type !== 'spiny' &&
            e.type !== 'boss' &&
            p.vy > 0 &&
            p.y + p.h - p.vy * dt <= e.y + 10;

          if (e.shell && e.vx === 0) {
            // Kick stationary shell
            e.vx = p.x + p.w / 2 < e.x + e.w / 2 ? 225 : -225;
            e.x += Math.sign(e.vx) * 6;
            this.sound.sfxKick();
            this.addScore(400, e.x, e.y);
          } else if (canStomp) {
            p.vy = this.keys.jump ? -285 : -205;
            p.stompCombo++;
            const pts = Math.min(8000, 100 * Math.pow(2, p.stompCombo - 1));
            this.sound.sfxStomp();
            this.addScore(pts, e.x, e.y);

            if (e.type === 'goomba') {
              e.squished = true;
              e.squishTimer = 0.4;
              e.vx = 0;
            } else if (e.type === 'parakoopa') {
              e.type = 'koopa';
              e.vy = 0;
            } else if (e.type === 'koopa') {
              if (!e.shell) {
                e.shell = true;
                e.h = 14;
                e.y += 8;
                e.vx = 0;
              } else {
                e.vx = 0;
              }
            } else {
              e.dead = true;
              e.vy = 40;
            }
          } else {
            this._hurtPlayer();
          }
        }
      }

      if (e.y > SCREEN_H + 60 || e.x < this.camX - 160) {
        this.enemies.splice(i, 1);
      }
    }
  }

  _updateEnemyProjectiles(dt) {
    const p = this.player;
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const pr = this.enemyProjectiles[i];
      pr.life -= dt;
      if (pr.kind === 'hammer') pr.vy += 640 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (rectsOverlap(p, pr)) {
        this._hurtPlayer();
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      if (pr.life <= 0 || pr.y > SCREEN_H + 30) {
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  _hurtPlayer() {
    const p = this.player;
    if (p.invuln > 0 || p.starTimer > 0 || p.dead) return;
    if (p.power >= 1) {
      p.power = 0;
      p.crouching = false;
      p.y += p.h - 15;
      p.h = 15;
      p.invuln = 2.0;
      this.sound.sfxHurt();
    } else {
      this._killPlayer();
    }
  }

  _killPlayer() {
    const p = this.player;
    if (p.dead) return;
    p.dead = true;
    p.vx = 0;
    p.vy = -270;
    this.state = 'dying';
    this.stateTimer = 1.9;
    this.sound.sfxDie();
  }

  _triggerFlagGoal() {
    const p = this.player;
    const poleX = this.level.flagCol * TILE;
    const heightRatio = Math.max(0, Math.min(1, (14 * TILE - p.y) / (9 * TILE)));
    const bonus = heightRatio > 0.85 ? 5000 : heightRatio > 0.55 ? 2000 : heightRatio > 0.25 ? 800 : 400;
    this.addScore(bonus, poleX + 8, p.y, String(bonus));

    this.state = 'flag_slide';
    this.stateTimer = 0;
    p.x = poleX - 4;
    p.vx = 0;
    p.vy = 0;
    p.facing = 1;
    this.flagY = 5 * TILE;
    this.flagPhase = 'slide';
    this.fireworksLeft = Math.min(6, Math.floor(this.levelTime) % 7);
    this.fireworkTimer = 0.25;
    this.sound.sfxFlag();
    this._saveCleared(this.level.code);
  }

  _updateFlagSlide(dt) {
    const p = this.player;
    const floorY = 14 * TILE;
    if (this.flagPhase === 'slide') {
      p.y = Math.min(floorY - p.h, p.y + 110 * dt);
      this.flagY = Math.min(floorY - 12, this.flagY + 110 * dt);
      if (p.y >= floorY - p.h && this.flagY >= floorY - 12) {
        this.flagPhase = 'walk';
        this.sound.sfxStageClear();
      }
    } else if (this.flagPhase === 'walk') {
      p.x += 58 * dt;
      p.vx = 58;
      p.onGround = true;
      p.y = 15 * TILE - p.h;
      this._updateCamera();
      const castleDoorX = (this.level.flagCol + 7) * TILE;
      if (p.x >= castleDoorX) {
        this.flagPhase = 'tally';
        p.vx = 0;
      }
    } else if (this.flagPhase === 'tally') {
      if (this.levelTime > 0) {
        const dec = Math.min(this.levelTime, dt * 160);
        this.levelTime -= dec;
        this.score += Math.round(dec * 50);
        this._saveHiScore();
      } else if (this.fireworksLeft > 0) {
        this.fireworkTimer -= dt;
        if (this.fireworkTimer <= 0) {
          this.fireworkTimer = 0.32;
          this.fireworksLeft--;
          this.sound.sfxFirework();
          this.addScore(500);
          const fx = this.camX + 120 + Math.random() * 240;
          const fy = 40 + Math.random() * 70;
          const colors = ['#ff4848', '#ffe838', '#48e8ff', '#ff78ff', '#68ff68'];
          const col = colors[this.fireworksLeft % colors.length];
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2;
            this.particles.push({
              x: fx,
              y: fy,
              vx: Math.cos(a) * 85,
              vy: Math.sin(a) * 85,
              size: 3,
              color: col,
              life: 0.45,
              grav: 40,
            });
          }
        }
      } else {
        this.stateTimer += dt;
        if (this.stateTimer > 0.7) {
          this._advanceNextStage();
        }
      }
    }
  }

  _triggerCastleClear() {
    this.state = 'castle_clear';
    this.stateTimer = 0;
    this.bridgeCollapseCol = this.level.bossBridge.endCol;
    this.bridgeCollapseTimer = 0.06;
    this.castleWalkDone = false;
    this.enemyProjectiles = [];
    this.player.vx = 0;
    this.player.vy = 0;
    this.sound.sfxCastleClear();
    this._saveCleared(this.level.code);
  }

  _updateCastleClear(dt) {
    const p = this.player;
    const br = this.level.bossBridge;
    if (this.bridgeCollapseCol >= br.startCol) {
      this.bridgeCollapseTimer -= dt;
      if (this.bridgeCollapseTimer <= 0) {
        this.bridgeCollapseTimer = 0.055;
        this._setTile(this.bridgeCollapseCol, br.row, TILE_EMPTY);
        this.particles.push({
          x: this.bridgeCollapseCol * TILE + 8,
          y: br.row * TILE,
          vx: (Math.random() - 0.5) * 40,
          vy: -60,
          size: 6,
          color: '#d88830',
          life: 0.5,
          grav: 500,
        });
        this.bridgeCollapseCol--;
      }
      // Drop boss into lava once bridge collapses
      for (const e of this.enemies) {
        if (e.type === 'boss' && !e.dead && this.bridgeCollapseCol < Math.floor(e.x / TILE)) {
          e.dead = true;
          e.vy = 30;
          this.addScore(5000, e.x, e.y, '5000');
        }
      }
    }

    // Update falling boss
    for (const e of this.enemies) {
      if (e.type === 'boss' && e.dead) {
        e.vy += 450 * dt;
        e.y += e.vy * dt;
      }
    }

    // Walk toward Princess / Retainer
    if (this.bridgeCollapseCol < br.startCol) {
      const targetX = this.level.princessPos.x - 24;
      if (p.x < targetX) {
        p.x += 65 * dt;
        p.vx = 65;
        p.onGround = true;
        p.y = (15 - 2) * TILE - p.h;
        this._updateCamera();
      } else {
        p.vx = 0;
        this.castleWalkDone = true;
        this.stateTimer += dt;
        if (this.stateTimer > 2.8) {
          this._advanceNextStage();
        }
      }
    }
  }

  _advanceNextStage() {
    const keepPower = this.player ? this.player.power : 0;
    if (this.stage < 4) {
      this.loadStage(this.world, this.stage + 1, keepPower);
    } else if (this.world < 8) {
      this.loadStage(this.world + 1, 1, keepPower);
    } else {
      // Beat 8-4!
      this.state = 'ending';
      this.sound.playBgm('victory', false);
      this.ui.syncOverlay(this);
    }
  }

  _updateParticlesAndPopups(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy += (pt.grav || 0) * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const po = this.popups[i];
      po.life -= dt;
      po.y += po.vy * dt;
      if (po.life <= 0) this.popups.splice(i, 1);
    }
  }

  _updateCamera() {
    const target = this.player.x - SCREEN_W * 0.36;
    const maxCam = Math.max(0, this.level.width * TILE - SCREEN_W);
    // Allow slight backtrack but classic forward bias
    if (target > this.camX) {
      this.camX = Math.min(maxCam, target);
    } else if (target < this.camX - 40) {
      this.camX = Math.max(0, target + 40);
    }
  }

  // ============================================================
  // RENDERING
  // ============================================================
  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (this.state === 'title') {
      // Live animated title backdrop
      drawBackground(ctx, THEMES.overworld, (this.time * 24) % 800, this.time);
      this._drawTitleFloor(ctx);
      return;
    }

    if (this.state === 'stage_intro') {
      ctx.fillStyle = '#080c14';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      this._drawHud(ctx);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`WORLD ${this.world}-${this.stage}`, SCREEN_W / 2, 114);
      ctx.fillStyle = '#f8d840';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(WORLD_NAMES[this.world] || '', SCREEN_W / 2, 134);
      ctx.fillStyle = '#d0e0ff';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`LIVES  x  ${this.lives}`, SCREEN_W / 2, 166);
      ctx.textAlign = 'left';
      return;
    }

    if (!this.level) return;

    // 1. Parallax background
    drawBackground(ctx, this.level.theme, this.camX, this.time);

    ctx.save();
    ctx.translate(-Math.floor(this.camX), 0);

    // 1.5 Piranha plants behind pipes/tiles
    for (const e of this.enemies) {
      if (e.active && e.type === 'piranha') drawEnemy(ctx, e, this.time);
    }

    // 2. Visible tiles
    const startC = Math.max(0, Math.floor(this.camX / TILE) - 1);
    const endC = Math.min(this.level.width - 1, Math.ceil((this.camX + SCREEN_W) / TILE) + 1);
    for (let r = 0; r < LEVEL_ROWS; r++) {
      for (let c = startC; c <= endC; c++) {
        const id = this.level.grid[r][c];
        if (id === TILE_EMPTY || id === TILE_HIDDEN_1UP || id === TILE_HIDDEN_COIN) continue;
        let bumpY = 0;
        const b = this.bumpedTiles.get(`${c},${r}`);
        if (b) bumpY = -Math.sin((b.t / 0.16) * Math.PI) * 5;
        drawTile(ctx, id, c * TILE, r * TILE, this.level.theme, this.time, bumpY);
      }
    }

    // Flag pennant on pole
    if (this.level.flagCol != null) {
      const fx = this.level.flagCol * TILE;
      ctx.fillStyle = '#20d030';
      ctx.beginPath();
      ctx.moveTo(fx + 7, this.flagY);
      ctx.lineTo(fx - 8, this.flagY + 6);
      ctx.lineTo(fx + 7, this.flagY + 12);
      ctx.closePath();
      ctx.fill();
    }

    // Princess / Toad in Castle
    if (this.level.princessPos) {
      drawPrincess(ctx, this.level.princessPos.x, this.level.princessPos.y, this.time);
      if (this.castleWalkDone) {
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.fillRect(this.level.princessPos.x - 120, 62, 210, 44);
        ctx.strokeStyle = '#f8d840';
        ctx.strokeRect(this.level.princessPos.x - 120, 62, 210, 44);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        if (this.world === 8) {
          ctx.fillText('THANK YOU HERO!', this.level.princessPos.x - 15, 80);
          ctx.fillText('THE KINGDOM IS SAVED!', this.level.princessPos.x - 15, 96);
        } else {
          ctx.fillText('THANK YOU HERO!', this.level.princessPos.x - 15, 80);
          ctx.fillText(`NEXT WORLD: ${this.world + 1}-1!`, this.level.princessPos.x - 15, 96);
        }
        ctx.textAlign = 'left';
      }
    }

    // 3. Moving platforms
    for (const pl of this.level.platforms) {
      ctx.fillStyle = '#f8b838';
      ctx.fillRect(Math.floor(pl.x), Math.floor(pl.y), pl.w, pl.h);
      ctx.fillStyle = '#fff0a0';
      ctx.fillRect(Math.floor(pl.x) + 1, Math.floor(pl.y) + 1, pl.w - 2, 2);
      ctx.fillStyle = '#904810';
      ctx.fillRect(Math.floor(pl.x), Math.floor(pl.y) + pl.h - 2, pl.w, 2);
    }

    // 4. Firebars
    for (const fb of this.level.firebars) {
      for (let i = 1; i <= fb.length; i++) {
        const fx = fb.cx + Math.cos(fb.angle) * (i * 8);
        const fy = fb.cy + Math.sin(fb.angle) * (i * 8);
        ctx.fillStyle = '#ff3810';
        ctx.beginPath();
        ctx.arc(fx, fy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff050';
        ctx.beginPath();
        ctx.arc(fx, fy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Items
    for (const it of this.items) drawItem(ctx, it, this.time);

    // 6. Enemies (excluding piranha, which renders behind pipes)
    for (const e of this.enemies) {
      if (e.active && e.type !== 'piranha') drawEnemy(ctx, e, this.time);
    }

    // 7. Player
    if (this.player) drawPlayer(ctx, this.player, this.time);

    // 8. Player fireballs
    for (const f of this.fireballs) {
      ctx.fillStyle = '#ff4810';
      ctx.beginPath();
      ctx.arc(f.x + 3, f.y + 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff860';
      ctx.fillRect(f.x + 2, f.y + 2, 2, 2);
    }

    // 9. Enemy projectiles
    for (const pr of this.enemyProjectiles) {
      if (pr.kind === 'fire') {
        ctx.fillStyle = '#ff3810';
        ctx.fillRect(Math.floor(pr.x), Math.floor(pr.y), pr.w, pr.h);
        ctx.fillStyle = '#ffe840';
        ctx.fillRect(Math.floor(pr.x) + 2, Math.floor(pr.y) + 2, pr.w - 4, pr.h - 4);
      } else {
        ctx.fillStyle = '#282838';
        ctx.fillRect(Math.floor(pr.x), Math.floor(pr.y), 8, 5);
        ctx.fillStyle = '#c88030';
        ctx.fillRect(Math.floor(pr.x) + 3, Math.floor(pr.y) + 4, 2, 5);
      }
    }

    // 10. Particles & Popups
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.floor(pt.x), Math.floor(pt.y), pt.size, pt.size);
    }
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    for (const po of this.popups) {
      ctx.fillStyle = '#000000';
      ctx.fillText(po.text, Math.floor(po.x) + 1, Math.floor(po.y) + 1);
      ctx.fillStyle = po.color || '#ffffff';
      ctx.fillText(po.text, Math.floor(po.x), Math.floor(po.y));
    }
    ctx.textAlign = 'left';

    ctx.restore();

    // 11. Top HUD
    this._drawHud(ctx);
  }

  _drawTitleFloor(ctx) {
    for (let c = 0; c < 31; c++) {
      drawTile(ctx, 1, c * TILE, 15 * TILE, THEMES.overworld, this.time);
      drawTile(ctx, 1, c * TILE, 16 * TILE, THEMES.overworld, this.time);
    }
  }

  _drawHud(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(0, 0, SCREEN_W, 24);
    ctx.font = 'bold 10px monospace';
    const pad = (n, d) => String(Math.floor(n)).padStart(d, '0');

    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SCORE ${pad(this.score, 6)}`, 10, 15);

    ctx.fillStyle = '#ffd820';
    ctx.fillText(`COIN x${pad(this.coins, 2)}`, 124, 15);

    ctx.fillStyle = '#88e0ff';
    ctx.fillText(`WORLD ${this.world}-${this.stage}`, 214, 15);

    ctx.fillStyle = this.levelTime <= 100 ? '#ff6060' : '#ffffff';
    ctx.fillText(`TIME ${pad(Math.ceil(this.levelTime), 3)}`, 314, 15);

    ctx.fillStyle = '#78ff88';
    ctx.fillText(`LIFE x${this.lives}`, 408, 15);
  }
}
