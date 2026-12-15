// All 32 Stages (World 1-1 through World 8-4)
// Structured level builder with themed gimmicks, bosses, and guaranteed clearability.

import {
  TILE,
  LEVEL_ROWS,
  TILE_EMPTY,
  TILE_GROUND,
  TILE_BRICK,
  TILE_Q_COIN,
  TILE_Q_POWER,
  TILE_Q_STAR,
  TILE_Q_1UP,
  TILE_Q_MULTI,
  TILE_HARD,
  TILE_PIPE_TL,
  TILE_PIPE_TR,
  TILE_PIPE_BL,
  TILE_PIPE_BR,
  TILE_BRIDGE,
  TILE_LAVA,
  TILE_LAVA_TOP,
  TILE_ICE,
  TILE_CLOUD_PLAT,
  TILE_MUSH_L,
  TILE_MUSH_M,
  TILE_MUSH_R,
  TILE_MUSH_STEM,
  TILE_HIDDEN_1UP,
  TILE_HIDDEN_COIN,
  TILE_CANNON_TOP,
  TILE_CANNON_BODY,
  TILE_CASTLE_BRICK,
  TILE_SPRING,
  TILE_COIN,
  TILE_AXE,
  TILE_FLAG_POLE,
  TILE_FLAG_TOP,
  TILE_CORAL,
  THEMES,
} from './constants.js';

const FLOOR_Y = 15; // rows 15 and 16 are ground

// Deterministic PRNG for controlled variation inside authored sections
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class StageBuilder {
  constructor(world, stage, width, themeKey) {
    this.world = world;
    this.stage = stage;
    this.width = width;
    this.height = LEVEL_ROWS;
    this.themeKey = themeKey;
    this.theme = THEMES[themeKey];
    this.grid = Array.from({ length: LEVEL_ROWS }, () => new Uint8Array(width));
    this.enemies = [];
    this.platforms = [];
    this.firebars = [];
    this.cannons = [];
    this.cheepSpawner = false;
    this.lakituEnabled = false;
    this.isCastle = stage === 4;
    this.isWater = Boolean(this.theme.isWater);
    this.timeLimit = stage === 4 ? 300 : 400;
    this.spawnX = 3 * TILE;
    this.spawnY = (FLOOR_Y - 2) * TILE;
    this.goalX = (width - 12) * TILE;
    this.bossBridge = null; // { startCol, endCol, row }
    this.flagCol = null;
    this.axeCol = null;
    this.princessPos = null;
  }

  set(c, r, id) {
    if (c < 0 || c >= this.width || r < 0 || r >= this.height) return;
    this.grid[r][c] = id;
  }

  get(c, r) {
    if (c < 0 || c >= this.width || r < 0 || r >= this.height) return TILE_EMPTY;
    return this.grid[r][c];
  }

  fillRect(c1, r1, w, h, id) {
    for (let r = r1; r < r1 + h; r++) {
      for (let c = c1; c < c1 + w; c++) {
        this.set(c, r, id);
      }
    }
  }

  fillGround(c1, c2, tileId = TILE_GROUND) {
    for (let c = c1; c <= c2; c++) {
      this.set(c, FLOOR_Y, tileId);
      this.set(c, FLOOR_Y + 1, tileId);
    }
  }

  carvePit(c1, w) {
    for (let c = c1; c < c1 + w; c++) {
      this.set(c, FLOOR_Y, TILE_EMPTY);
      this.set(c, FLOOR_Y + 1, TILE_EMPTY);
    }
  }

  fillLavaPit(c1, w) {
    for (let c = c1; c < c1 + w; c++) {
      this.set(c, FLOOR_Y, TILE_LAVA_TOP);
      this.set(c, FLOOR_Y + 1, TILE_LAVA);
    }
  }

  addCeiling(c1, c2, rows = 2, tileId = TILE_BRICK) {
    this.fillRect(c1, 0, c2 - c1 + 1, rows, tileId);
  }

  addPipe(col, height = 2, hasPiranha = false) {
    const topR = FLOOR_Y - height;
    this.set(col, topR, TILE_PIPE_TL);
    this.set(col + 1, topR, TILE_PIPE_TR);
    for (let r = topR + 1; r < FLOOR_Y; r++) {
      this.set(col, r, TILE_PIPE_BL);
      this.set(col + 1, r, TILE_PIPE_BR);
    }
    if (hasPiranha) {
      this.enemies.push({
        type: 'piranha',
        x: col * TILE + 8,
        y: topR * TILE + 2,
        baseY: topR * TILE,
      });
    }
  }

  addStairs(col, height, ascending = true, tileId = TILE_HARD) {
    for (let i = 0; i < height; i++) {
      const h = ascending ? i + 1 : height - i;
      for (let j = 0; j < h; j++) {
        this.set(col + i, FLOOR_Y - 1 - j, tileId);
      }
    }
  }

  addMushroomIsland(col, width, topRow) {
    if (width < 3) width = 3;
    this.set(col, topRow, TILE_MUSH_L);
    for (let c = col + 1; c < col + width - 1; c++) {
      this.set(c, topRow, TILE_MUSH_M);
    }
    this.set(col + width - 1, topRow, TILE_MUSH_R);
    const mid = col + Math.floor(width / 2);
    for (let r = topRow + 1; r < LEVEL_ROWS; r++) {
      this.set(mid, r, TILE_MUSH_STEM);
    }
  }

  addCloudPlat(col, width, row) {
    for (let c = col; c < col + width; c++) {
      this.set(c, row, TILE_CLOUD_PLAT);
    }
  }

  addCannon(col, height = 2) {
    const topR = FLOOR_Y - height;
    this.set(col, topR, TILE_CANNON_TOP);
    for (let r = topR + 1; r < FLOOR_Y; r++) {
      this.set(col, r, TILE_CANNON_BODY);
    }
    this.cannons.push({ col, row: topR, timer: 1.5 });
  }

  addFirebar(col, row, length = 5, speed = 1.8, dir = 1) {
    this.set(col, row, TILE_HARD);
    this.firebars.push({
      cx: col * TILE + 8,
      cy: row * TILE + 8,
      length,
      speed: speed * dir,
      angle: 0,
    });
  }

  addPlatform(col, row, wTiles, mode = 'vertical', range = 48, speed = 1.5) {
    this.platforms.push({
      x: col * TILE,
      y: row * TILE,
      ox: col * TILE,
      oy: row * TILE,
      w: wTiles * TILE,
      h: 8,
      mode, // 'vertical' | 'horizontal' | 'falling'
      range,
      speed,
      phase: 0,
      vy: 0,
      triggered: false,
    });
  }

  addCoinsArc(startCol, topRow, count = 5) {
    for (let i = 0; i < count; i++) {
      const arc = Math.round(Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 2);
      this.set(startCol + i, topRow - arc, TILE_COIN);
    }
  }

  addCoinsLine(startCol, row, count = 4) {
    for (let i = 0; i < count; i++) {
      this.set(startCol + i, row, TILE_COIN);
    }
  }

  addEnemy(type, col, row = FLOOR_Y - 1, extra = {}) {
    this.enemies.push({
      type,
      x: col * TILE,
      y: row * TILE,
      ...extra,
    });
  }

  addGoalFlag(col) {
    // Classic approach staircase + flag pole + fortress
    const stairBase = col - 10;
    this.fillGround(stairBase - 2, this.width - 1, this.themeKey === 'snow' ? TILE_ICE : TILE_GROUND);
    this.addStairs(stairBase, 8, true, TILE_HARD);
    this.set(stairBase + 8, FLOOR_Y - 1, TILE_HARD);
    for (let r = FLOOR_Y - 8; r < FLOOR_Y; r++) {
      this.set(stairBase + 8, r, TILE_HARD);
    }
    // Pole base
    this.set(col, FLOOR_Y - 1, TILE_HARD);
    for (let r = 5; r <= FLOOR_Y - 2; r++) {
      this.set(col, r, TILE_FLAG_POLE);
    }
    this.set(col, 4, TILE_FLAG_TOP);
    this.flagCol = col;
    this.goalX = col * TILE;

    // Small castle behind flag
    const cc = col + 5;
    this.fillRect(cc, FLOOR_Y - 4, 5, 4, TILE_CASTLE_BRICK);
    this.fillRect(cc + 1, FLOOR_Y - 6, 3, 2, TILE_CASTLE_BRICK);
    this.set(cc + 2, FLOOR_Y - 1, TILE_EMPTY);
    this.set(cc + 2, FLOOR_Y - 2, TILE_EMPTY);
  }

  addCastleBossRoom(startCol) {
    // Approach platform
    this.fillRect(startCol - 4, FLOOR_Y, 4, 2, TILE_CASTLE_BRICK);
    // Lava pit under bridge
    const bridgeLen = 13;
    this.fillLavaPit(startCol, bridgeLen);
    // Bridge
    const bridgeRow = FLOOR_Y - 2;
    for (let c = startCol; c < startCol + bridgeLen; c++) {
      this.set(c, bridgeRow, TILE_BRIDGE);
    }
    // High ceiling for dodging boss
    this.fillRect(startCol - 4, 0, bridgeLen + 20, 2, TILE_CASTLE_BRICK);
    // End wall & floor after bridge
    const axeCol = startCol + bridgeLen;
    this.fillRect(axeCol, FLOOR_Y - 2, 16, 4, TILE_CASTLE_BRICK);
    // Axe
    this.set(axeCol + 1, bridgeRow - 1, TILE_AXE);
    this.axeCol = axeCol + 1;
    this.bossBridge = { startCol, endCol: startCol + bridgeLen - 1, row: bridgeRow };

    // Optional elevated brick platform to jump over boss
    if (this.world <= 5) {
      this.fillRect(startCol + 4, bridgeRow - 4, 5, 1, TILE_CASTLE_BRICK);
    }

    // Boss entity
    this.enemies.push({
      type: 'boss',
      x: (startCol + bridgeLen - 4) * TILE,
      y: (bridgeRow - 3) * TILE,
      minX: (startCol + 2) * TILE,
      maxX: (startCol + bridgeLen - 2) * TILE,
      hp: 4 + this.world,
      throwsHammers: this.world >= 5,
      fireRate: Math.max(1.1, 2.5 - this.world * 0.16),
    });

    // Princess / Toad chamber
    this.princessPos = {
      x: (axeCol + 8) * TILE,
      y: (FLOOR_Y - 4) * TILE,
      isPrincess: this.world === 8,
    };
  }

  build() {
    return {
      world: this.world,
      stage: this.stage,
      code: `${this.world}-${this.stage}`,
      width: this.width,
      height: this.height,
      themeKey: this.themeKey,
      theme: this.theme,
      grid: this.grid,
      enemies: this.enemies,
      platforms: this.platforms,
      firebars: this.firebars,
      cannons: this.cannons,
      cheepSpawner: this.cheepSpawner,
      lakituEnabled: this.lakituEnabled,
      isCastle: this.isCastle,
      isWater: this.isWater,
      timeLimit: this.timeLimit,
      spawnX: this.spawnX,
      spawnY: this.spawnY,
      goalX: this.goalX,
      bossBridge: this.bossBridge,
      flagCol: this.flagCol,
      axeCol: this.axeCol,
      princessPos: this.princessPos,
    };
  }
}

// ============================================================
// Handcrafted Signature Stage 1-1 (Iconic Opening)
// ============================================================
function build1_1() {
  const b = new StageBuilder(1, 1, 210, 'overworld');
  b.fillGround(0, 68);
  b.fillGround(71, 86);
  b.fillGround(90, 152);
  b.fillGround(155, 209);

  // Opening blocks & first enemy
  b.set(16, 11, TILE_Q_COIN);
  b.set(20, 11, TILE_BRICK);
  b.set(21, 11, TILE_Q_POWER);
  b.set(22, 11, TILE_BRICK);
  b.set(23, 11, TILE_Q_COIN);
  b.set(24, 11, TILE_BRICK);
  b.set(22, 7, TILE_Q_COIN);
  b.addEnemy('goomba', 22);

  // Pipes increasing in height
  b.addPipe(28, 2, false);
  b.addPipe(38, 3, false);
  b.addEnemy('goomba', 41);
  b.addPipe(46, 4, true);
  b.addEnemy('goomba', 51);
  b.addEnemy('goomba', 53);
  b.addPipe(57, 4, true);

  // Hidden 1UP before pit
  b.set(64, 10, TILE_HIDDEN_1UP);

  // Mid section after first pit
  b.set(77, 11, TILE_BRICK);
  b.set(78, 11, TILE_Q_POWER);
  b.set(79, 11, TILE_BRICK);
  for (let c = 80; c <= 87; c++) b.set(c, 7, TILE_BRICK);
  b.addEnemy('goomba', 80, 6);
  b.addEnemy('goomba', 83, 6);

  // Coin & Star area
  for (let c = 91; c <= 94; c++) b.set(c, 7, TILE_BRICK);
  b.set(94, 7, TILE_Q_COIN);
  b.set(94, 11, TILE_Q_MULTI);
  b.addEnemy('goomba', 97);
  b.addEnemy('goomba', 99);

  b.set(100, 11, TILE_BRICK);
  b.set(101, 11, TILE_Q_STAR);
  b.set(106, 11, TILE_Q_COIN);
  b.set(109, 11, TILE_Q_COIN);
  b.set(109, 7, TILE_Q_POWER);
  b.set(112, 11, TILE_Q_COIN);
  b.addEnemy('koopa', 107);

  // Bricks & double stairs
  b.set(118, 11, TILE_BRICK);
  for (let c = 121; c <= 123; c++) b.set(c, 7, TILE_BRICK);
  b.set(128, 7, TILE_BRICK);
  b.set(129, 7, TILE_Q_COIN);
  b.set(130, 7, TILE_Q_COIN);
  b.set(131, 7, TILE_BRICK);
  b.set(129, 11, TILE_BRICK);
  b.set(130, 11, TILE_BRICK);
  b.addEnemy('goomba', 124);
  b.addEnemy('goomba', 126);

  // Stairs with gap
  b.addStairs(134, 4, true);
  b.addStairs(140, 4, false);
  b.addStairs(148, 4, true);
  b.set(152, FLOOR_Y - 1, TILE_HARD);
  b.set(152, FLOOR_Y - 2, TILE_HARD);
  b.set(152, FLOOR_Y - 3, TILE_HARD);
  b.set(152, FLOOR_Y - 4, TILE_HARD);
  b.addStairs(155, 4, false);

  // Final sprint
  b.addPipe(163, 2, true);
  b.set(168, 11, TILE_BRICK);
  b.set(169, 11, TILE_BRICK);
  b.set(170, 11, TILE_Q_COIN);
  b.set(171, 11, TILE_BRICK);
  b.addEnemy('goomba', 173);
  b.addEnemy('goomba', 175);
  b.addPipe(179, 2, false);

  b.addGoalFlag(195);
  return b.build();
}

// ============================================================
// Stage Theme & Style Table for all 32 Stages (1-1 to 8-4)
// ============================================================
const STAGE_SPECS = {
  // World 1: Greenland Plains
  '1-1': { custom: build1_1 },
  '1-2': { theme: 'underground', style: 'underground', length: 185 },
  '1-3': { theme: 'athletic', style: 'athletic', length: 180 },
  '1-4': { theme: 'castle', style: 'castle', length: 160 },

  // World 2: Sunlit Dunes & Deep Sea
  '2-1': { theme: 'desert', style: 'overworld', length: 195, springs: true, parakoopa: true },
  '2-2': { theme: 'underwater', style: 'underwater', length: 175 },
  '2-3': { theme: 'athletic', style: 'bridge', length: 185 },
  '2-4': { theme: 'castle', style: 'castle', length: 170 },

  // World 3: Starlight Woods
  '3-1': { theme: 'night', style: 'overworld', length: 200, hammerbro: true },
  '3-2': { theme: 'night', style: 'overworld', length: 200, swarm: true },
  '3-3': { theme: 'night', style: 'athletic', length: 185, lifts: true },
  '3-4': { theme: 'castle', style: 'castle', length: 175 },

  // World 4: Cloudtop Forest
  '4-1': { theme: 'overworld', style: 'overworld', length: 200, lakitu: true },
  '4-2': { theme: 'underground', style: 'underground', length: 195, lifts: true },
  '4-3': { theme: 'athletic', style: 'athletic', length: 190, parakoopa: true },
  '4-4': { theme: 'castle', style: 'castle', length: 185 },

  // World 5: Frostbite Peaks
  '5-1': { theme: 'snow', style: 'overworld', length: 205, ice: true, cannons: true },
  '5-2': { theme: 'snow', style: 'overworld', length: 205, ice: true, hammerbro: true, springs: true },
  '5-3': { theme: 'snow', style: 'athletic', length: 195, ice: true, cannons: true },
  '5-4': { theme: 'castle', style: 'castle', length: 185 },

  // World 6: Twilight Spires
  '6-1': { theme: 'sunset', style: 'overworld', length: 210, lakitu: true, hammerbro: true },
  '6-2': { theme: 'sunset', style: 'overworld', length: 210, pipeField: true },
  '6-3': { theme: 'sunset', style: 'athletic', length: 195, lifts: true, cannons: true },
  '6-4': { theme: 'castle', style: 'castle', length: 190 },

  // World 7: Tempest Fortress
  '7-1': { theme: 'storm', style: 'overworld', length: 215, cannons: true, hammerbro: true },
  '7-2': { theme: 'underwater', style: 'underwater', length: 195 },
  '7-3': { theme: 'storm', style: 'bridge', length: 200 },
  '7-4': { theme: 'castle', style: 'castle', length: 195 },

  // World 8: Dark Dragon Realm
  '8-1': { theme: 'volcano', style: 'overworld', length: 235, cannons: true, parakoopa: true, swarm: true },
  '8-2': { theme: 'volcano', style: 'overworld', length: 225, lakitu: true, springs: true, cannons: true },
  '8-3': { theme: 'volcano', style: 'overworld', length: 220, hammerbro: true, cannons: true },
  '8-4': { theme: 'volcano', style: 'castle', length: 215, finalBoss: true },
};

function buildOverworldStyle(world, stage, spec) {
  const rng = mulberry32(world * 1009 + stage * 97 + 13);
  const b = new StageBuilder(world, stage, spec.length, spec.theme);
  const groundTile = spec.ice ? TILE_ICE : TILE_GROUND;
  b.fillGround(0, spec.length - 1, groundTile);

  if (spec.lakitu) b.lakituEnabled = true;

  // Safe starting power-up
  b.set(13, 11, TILE_BRICK);
  b.set(14, 11, TILE_Q_POWER);
  b.set(15, 11, TILE_BRICK);
  b.addCoinsLine(17, 10, 3);

  let col = 22;
  const endCol = spec.length - 26;
  let sectionIdx = 0;

  while (col < endCol) {
    const roll = rng();
    sectionIdx++;

    if (spec.pipeField && sectionIdx % 2 === 0) {
      // Pipe gauntlet
      const h = 2 + Math.floor(rng() * 3);
      b.addPipe(col, h, rng() < 0.75);
      if (rng() < 0.45) b.set(col + 1, FLOOR_Y - h - 4, TILE_Q_COIN);
      if (rng() < 0.5) b.addEnemy(rng() < 0.5 ? 'goomba' : 'koopa', col + 4);
      col += 8;
    } else if (roll < 0.22) {
      // Pit + elevated block / coins
      const pitW = Math.min(4, 2 + Math.floor(world / 3));
      b.carvePit(col + 1, pitW);
      if (spec.springs && rng() < 0.45) {
        b.set(col - 1, FLOOR_Y - 1, TILE_SPRING);
        b.addCoinsArc(col, 8, pitW + 2);
      } else {
        b.addCoinsArc(col + 1, 12, pitW);
      }
      if (rng() < 0.5) {
        b.fillRect(col + pitW + 2, 11, 4, 1, TILE_BRICK);
        b.set(col + pitW + 3, 11, sectionIdx % 4 === 0 ? TILE_Q_POWER : TILE_Q_COIN);
      }
      col += pitW + 9;
    } else if (roll < 0.42) {
      // Pipe + enemies
      const h = 2 + Math.floor(rng() * 3);
      b.addPipe(col, h, world >= 2 || rng() < 0.6);
      const eType = spec.parakoopa && rng() < 0.35 ? 'parakoopa' : rng() < 0.55 ? 'goomba' : 'koopa';
      b.addEnemy(eType, col + 4, eType === 'parakoopa' ? 11 : FLOOR_Y - 1, { color: world >= 3 ? 'red' : 'green' });
      if (spec.swarm || world >= 4) {
        b.addEnemy('goomba', col + 6);
      }
      col += 10;
    } else if (roll < 0.6) {
      // Brick formation + Star or Powerup or Hammer Bro
      const w = 5 + Math.floor(rng() * 3);
      b.fillRect(col, 11, w, 1, TILE_BRICK);
      b.set(col + 2, 11, sectionIdx === 5 ? TILE_Q_STAR : sectionIdx % 3 === 0 ? TILE_Q_POWER : TILE_Q_COIN);
      if (rng() < 0.6) {
        b.fillRect(col + 1, 7, w - 2, 1, TILE_BRICK);
        b.set(col + 2, 7, rng() < 0.3 ? TILE_Q_MULTI : TILE_Q_COIN);
      }
      if (spec.hammerbro && rng() < 0.55) {
        b.addEnemy('hammerbro', col + 2, 9);
      } else {
        b.addEnemy(rng() < 0.5 ? 'goomba' : 'koopa', col + 1);
        b.addEnemy('goomba', col + 4);
      }
      col += w + 6;
    } else if (roll < 0.78 && (spec.cannons || world >= 5)) {
      // Bullet Bill Cannon fortress
      const h = 2 + Math.floor(rng() * 2);
      b.addCannon(col, h);
      b.addCoinsLine(col + 2, FLOOR_Y - h - 2, 3);
      if (rng() < 0.5) {
        b.addCannon(col + 6, h + 1);
      }
      b.addEnemy('koopa', col + 3, FLOOR_Y - 1, { color: 'red' });
      col += 11;
    } else {
      // Stairs & gap
      const sh = 3 + Math.floor(rng() * 2);
      b.addStairs(col, sh, true, TILE_HARD);
      const gap = Math.min(3, 2 + (world >= 6 ? 1 : 0));
      b.carvePit(col + sh, gap);
      b.addStairs(col + sh + gap, sh, false, TILE_HARD);
      if (rng() < 0.4) b.set(col + sh + 1, FLOOR_Y - sh - 3, TILE_HIDDEN_1UP);
      b.addEnemy(spec.parakoopa ? 'parakoopa' : 'goomba', col + sh + gap + sh + 1, spec.parakoopa ? 11 : FLOOR_Y - 1);
      col += sh * 2 + gap + 6;
    }
  }

  b.addGoalFlag(spec.length - 14);
  return b.build();
}

function buildUndergroundStyle(world, stage, spec) {
  const rng = mulberry32(world * 2027 + stage * 53 + 7);
  const b = new StageBuilder(world, stage, spec.length, spec.theme);
  b.fillGround(0, spec.length - 1, TILE_GROUND);
  b.addCeiling(0, spec.length - 18, 2, TILE_BRICK);

  // Starting powerup
  b.set(11, 11, TILE_Q_POWER);
  b.set(12, 11, TILE_Q_COIN);
  b.set(13, 11, TILE_Q_COIN);
  b.set(14, 11, TILE_Q_COIN);
  b.addEnemy('goomba', 16);

  let col = 20;
  const endCol = spec.length - 28;
  let idx = 0;

  while (col < endCol) {
    idx++;
    const roll = rng();
    if (roll < 0.28) {
      // Brick pillars + coins in alcoves
      b.fillRect(col, 11, 2, 4, TILE_BRICK);
      b.fillRect(col + 6, 10, 2, 5, TILE_BRICK);
      b.addCoinsLine(col + 2, 12, 4);
      b.set(col + 3, 8, idx % 3 === 0 ? TILE_Q_POWER : TILE_Q_COIN);
      b.addEnemy('goomba', col + 3);
      col += 11;
    } else if (roll < 0.54) {
      // Pit with moving lift or brick bridge
      const pitW = 5;
      b.carvePit(col, pitW);
      if (spec.lifts || rng() < 0.5) {
        b.addPlatform(col + 1, 11, 3, 'vertical', 36, 1.4 + world * 0.12);
      } else {
        b.fillRect(col + 1, 12, 3, 1, TILE_BRICK);
      }
      b.addCoinsLine(col + 1, 8, 3);
      col += pitW + 6;
    } else if (roll < 0.78) {
      // Pipe section + Koopa
      b.addPipe(col, 2 + Math.floor(rng() * 2), true);
      b.addEnemy('koopa', col + 4, FLOOR_Y - 1, { color: 'green' });
      b.set(col + 4, 10, TILE_BRICK);
      b.set(col + 5, 10, idx === 4 ? TILE_Q_STAR : TILE_Q_MULTI);
      b.set(col + 6, 10, TILE_BRICK);
      col += 10;
    } else {
      // Low tunnel with bricks
      b.fillRect(col, 10, 8, 1, TILE_BRICK);
      b.addCoinsLine(col + 1, 8, 6);
      b.addEnemy('goomba', col + 2);
      b.addEnemy('goomba', col + 5);
      col += 12;
    }
  }

  // Exit shaft to surface goal
  b.addPipe(spec.length - 25, 3, false);
  b.addGoalFlag(spec.length - 14);
  return b.build();
}

function buildAthleticStyle(world, stage, spec) {
  const rng = mulberry32(world * 3037 + stage * 71 + 19);
  const b = new StageBuilder(world, stage, spec.length, spec.theme);
  const groundTile = spec.ice ? TILE_ICE : TILE_GROUND;

  // Start island
  b.fillGround(0, 16, groundTile);
  b.set(10, 11, TILE_Q_POWER);
  b.addCoinsLine(12, 11, 3);

  let col = 19;
  const endCol = spec.length - 26;
  let lastRow = 12;
  let idx = 0;

  while (col < endCol) {
    idx++;
    const roll = rng();
    const targetRow = Math.max(7, Math.min(13, lastRow + Math.floor(rng() * 5) - 2));
    if (roll < 0.45) {
      // Mushroom island
      const w = 5 + Math.floor(rng() * 4);
      b.addMushroomIsland(col, w, targetRow);
      b.addCoinsLine(col + 1, targetRow - 2, Math.min(4, w - 2));
      if (rng() < 0.65) {
        const et = spec.parakoopa && rng() < 0.4 ? 'parakoopa' : rng() < 0.5 ? 'koopa' : 'goomba';
        b.addEnemy(et, col + Math.floor(w / 2), targetRow - 1, { color: 'red' });
      }
      if (idx % 5 === 0) {
        b.set(col + 2, targetRow - 4, TILE_Q_POWER);
      }
      lastRow = targetRow;
      col += w + 2 + Math.floor(rng() * 2);
    } else if (roll < 0.78) {
      // Moving platform
      const mode = rng() < 0.5 ? 'vertical' : 'horizontal';
      b.addPlatform(col + 1, targetRow, 3, mode, 34, 1.3 + world * 0.14);
      b.addCoinsArc(col, targetRow - 3, 4);
      lastRow = targetRow;
      col += 7;
    } else {
      // Cloud platform + cannon or parakoopa
      const w = 4 + Math.floor(rng() * 3);
      b.addCloudPlat(col, w, targetRow);
      if (spec.cannons && rng() < 0.5) {
        b.set(col + Math.floor(w / 2), targetRow - 1, TILE_CANNON_TOP);
        b.cannons.push({ col: col + Math.floor(w / 2), row: targetRow - 1, timer: 1.8 });
      } else {
        b.addEnemy('parakoopa', col + 2, targetRow - 2, { color: 'green' });
      }
      lastRow = targetRow;
      col += w + 3;
    }
  }

  // Landing island & goal
  b.fillGround(spec.length - 26, spec.length - 1, groundTile);
  b.addGoalFlag(spec.length - 14);
  return b.build();
}

function buildBridgeStyle(world, stage, spec) {
  const rng = mulberry32(world * 4049 + stage * 41 + 5);
  const b = new StageBuilder(world, stage, spec.length, spec.theme);
  b.cheepSpawner = true; // Leaping Cheep-Cheeps from below!

  b.fillGround(0, 15, TILE_GROUND);
  b.set(10, 11, TILE_Q_POWER);

  let col = 16;
  const endCol = spec.length - 25;
  while (col < endCol) {
    const segW = 8 + Math.floor(rng() * 7);
    const row = 12 + (rng() < 0.35 ? -1 : 0);
    for (let c = col; c < col + segW; c++) {
      b.set(c, row, TILE_BRIDGE);
    }
    b.addCoinsArc(col + 1, row - 2, Math.min(5, segW - 2));
    if (rng() < 0.45) {
      b.set(col + Math.floor(segW / 2), row - 4, rng() < 0.3 ? TILE_Q_POWER : TILE_Q_COIN);
    }
    if (rng() < 0.4) {
      b.addEnemy(rng() < 0.5 ? 'koopa' : 'goomba', col + Math.floor(segW / 2), row - 1, { color: 'red' });
    }
    col += segW + 2 + Math.floor(rng() * 2);
  }

  b.fillGround(spec.length - 25, spec.length - 1, TILE_GROUND);
  b.addGoalFlag(spec.length - 14);
  return b.build();
}

function buildUnderwaterStyle(world, stage, spec) {
  const rng = mulberry32(world * 5051 + stage * 67 + 23);
  const b = new StageBuilder(world, stage, spec.length, spec.theme);
  b.fillGround(0, spec.length - 1, TILE_GROUND);
  b.addCeiling(0, spec.length - 1, 1, TILE_HARD); // surface boundary

  b.set(10, 10, TILE_Q_POWER);
  b.addCoinsLine(12, 9, 5);

  let col = 20;
  const endCol = spec.length - 24;
  while (col < endCol) {
    const roll = rng();
    if (roll < 0.35) {
      // Coral pillar from floor
      const h = 3 + Math.floor(rng() * 4);
      for (let r = FLOOR_Y - h; r < FLOOR_Y; r++) {
        b.set(col, r, TILE_CORAL);
        b.set(col + 1, r, TILE_CORAL);
      }
      b.addCoinsLine(col + 3, FLOOR_Y - h - 1, 4);
      b.addEnemy('cheep', col + 5, 5 + Math.floor(rng() * 7));
      col += 9;
    } else if (roll < 0.65) {
      // Underwater pit (whirlpool gap) + ceiling coral
      const pitW = 4;
      b.carvePit(col, pitW);
      const topH = 3 + Math.floor(rng() * 3);
      for (let r = 1; r <= topH; r++) {
        b.set(col + 1, r, TILE_CORAL);
        b.set(col + 2, r, TILE_CORAL);
      }
      b.addEnemy('blooper', col + 4, 6 + Math.floor(rng() * 4));
      col += 10;
    } else {
      // Floating brick reef + coins + enemies
      b.fillRect(col, 9, 5, 1, TILE_BRICK);
      b.set(col + 2, 9, rng() < 0.35 ? TILE_Q_POWER : TILE_Q_COIN);
      b.addCoinsLine(col + 1, 7, 3);
      b.addEnemy('cheep', col + 2, 5);
      if (world >= 5) b.addEnemy('blooper', col + 6, 11);
      col += 10;
    }
  }

  // Exit flag underwater
  b.addGoalFlag(spec.length - 14);
  return b.build();
}

function buildCastleStyle(world, stage, spec) {
  const rng = mulberry32(world * 6067 + stage * 89 + 31);
  const b = new StageBuilder(world, stage, spec.length, spec.theme);
  b.fillRect(0, FLOOR_Y, spec.length, 2, TILE_CASTLE_BRICK);
  b.addCeiling(0, spec.length - 1, 2, TILE_CASTLE_BRICK);

  // Opening powerup
  b.set(10, 11, TILE_Q_POWER);

  let col = 16;
  const bossStart = spec.length - 30;
  let idx = 0;

  while (col < bossStart - 8) {
    idx++;
    const roll = rng();
    const fireLen = Math.min(7, 4 + Math.floor(world / 2));
    const fireSpd = 1.5 + world * 0.18;

    if (roll < 0.35) {
      // Lava pit + stepping stones + Firebar
      const pitW = 6 + Math.floor(rng() * 3);
      b.fillLavaPit(col, pitW);
      b.fillRect(col + 2, FLOOR_Y - 2, 2, 1, TILE_CASTLE_BRICK);
      b.addFirebar(col + Math.floor(pitW / 2), FLOOR_Y - 3, fireLen, fireSpd, idx % 2 === 0 ? 1 : -1);
      if (pitW >= 8) {
        b.fillRect(col + 5, FLOOR_Y - 3, 2, 1, TILE_CASTLE_BRICK);
      }
      col += pitW + 5;
    } else if (roll < 0.65) {
      // Corridor with ceiling/floor firebars & coins
      b.fillRect(col, 6, 8, 1, TILE_CASTLE_BRICK);
      b.addFirebar(col + 3, 11, fireLen, fireSpd, 1);
      b.addCoinsLine(col + 1, 9, 4);
      if (idx % 3 === 0) b.set(col + 6, 11, TILE_Q_POWER);
      if (world >= 4 && rng() < 0.5) {
        b.addEnemy('goomba', col + 5);
      }
      col += 11;
    } else {
      // Lava pit with moving platform (or cannon in W7-8)
      const pitW = 7;
      b.fillLavaPit(col, pitW);
      b.addPlatform(col + 2, FLOOR_Y - 3, 3, rng() < 0.5 ? 'horizontal' : 'vertical', 28, 1.5 + world * 0.14);
      b.addCoinsLine(col + 2, FLOOR_Y - 6, 3);
      if (world >= 7) {
        b.addCannon(col + pitW + 1, 2);
      }
      col += pitW + 6;
    }
  }

  b.addCastleBossRoom(bossStart);
  return b.build();
}

export function createLevel(world, stage) {
  const key = `${world}-${stage}`;
  const spec = STAGE_SPECS[key];
  if (!spec) throw new Error(`Unknown stage ${key}`);
  if (spec.custom) return spec.custom();
  switch (spec.style) {
    case 'underground':
      return buildUndergroundStyle(world, stage, spec);
    case 'athletic':
      return buildAthleticStyle(world, stage, spec);
    case 'bridge':
      return buildBridgeStyle(world, stage, spec);
    case 'underwater':
      return buildUnderwaterStyle(world, stage, spec);
    case 'castle':
      return buildCastleStyle(world, stage, spec);
    default:
      return buildOverworldStyle(world, stage, spec);
  }
}

export function getAllStageList() {
  const list = [];
  for (let w = 1; w <= 8; w++) {
    for (let s = 1; s <= 4; s++) {
      const key = `${w}-${s}`;
      const spec = STAGE_SPECS[key];
      const themeKey = spec.custom ? 'overworld' : spec.theme;
      list.push({
        world: w,
        stage: s,
        code: key,
        themeKey,
        themeName: THEMES[themeKey].name,
        isCastle: s === 4,
      });
    }
  }
  return list;
}
