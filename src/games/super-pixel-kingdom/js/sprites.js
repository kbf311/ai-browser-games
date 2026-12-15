// Procedural Pixel-Art Renderer (tiles, characters, enemies, items, parallax background)

import {
  TILE,
  SCREEN_W,
  SCREEN_H,
  TILE_GROUND,
  TILE_BRICK,
  TILE_Q_COIN,
  TILE_Q_POWER,
  TILE_Q_STAR,
  TILE_Q_1UP,
  TILE_Q_MULTI,
  TILE_USED,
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
  TILE_CANNON_TOP,
  TILE_CANNON_BODY,
  TILE_CASTLE_BRICK,
  TILE_SPRING,
  TILE_COIN,
  TILE_AXE,
  TILE_FLAG_POLE,
  TILE_FLAG_TOP,
  TILE_CORAL,
} from './constants.js';

export function drawBackground(ctx, theme, camX, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  // Stars (night)
  if (theme.stars) {
    ctx.fillStyle = '#fff8c8';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 97 - camX * 0.08) % SCREEN_W + SCREEN_W) % SCREEN_W;
      const sy = (i * 43) % 140;
      const blink = Math.sin(time * 3 + i) > -0.3;
      if (blink) ctx.fillRect(Math.floor(sx), sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
    // Moon
    const mx = ((380 - camX * 0.03) % (SCREEN_W + 60) + (SCREEN_W + 60)) % (SCREEN_W + 60) - 30;
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.arc(mx, 44, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.skyTop;
    ctx.beginPath();
    ctx.arc(mx + 6, 40, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clouds
  if (theme.cloud) {
    ctx.fillStyle = theme.cloud;
    for (let i = 0; i < 9; i++) {
      const cx = (((i * 110 + 30) - camX * 0.18) % (SCREEN_W + 120) + (SCREEN_W + 120)) % (SCREEN_W + 120) - 60;
      const cy = 24 + (i % 3) * 28;
      drawCloud(ctx, Math.floor(cx), cy, i % 2 === 0 ? 1 : 0.8);
    }
  }

  // Far hills / silhouettes
  if (!theme.isWater && theme.name !== 'CASTLE' && theme.name !== 'UNDERGROUND') {
    for (let i = 0; i < 7; i++) {
      const hx = (((i * 140) - camX * 0.25) % (SCREEN_W + 180) + (SCREEN_W + 180)) % (SCREEN_W + 180) - 90;
      const hh = 48 + (i % 3) * 22;
      ctx.fillStyle = theme.hill2;
      ctx.beginPath();
      ctx.moveTo(hx - 60, SCREEN_H);
      ctx.quadraticCurveTo(hx, SCREEN_H - hh * 1.6, hx + 60, SCREEN_H);
      ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      const hx = (((i * 115 + 50) - camX * 0.42) % (SCREEN_W + 160) + (SCREEN_W + 160)) % (SCREEN_W + 160) - 80;
      const hh = 28 + (i % 2) * 18;
      ctx.fillStyle = theme.hill1;
      ctx.beginPath();
      ctx.moveTo(hx - 42, SCREEN_H);
      ctx.quadraticCurveTo(hx, SCREEN_H - hh * 1.5, hx + 42, SCREEN_H);
      ctx.fill();
    }
  }

  // Castle stone background arches
  if (theme.name === 'CASTLE' || theme.name === 'DARK VOLCANO') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 8; i++) {
      const ax = (((i * 96) - camX * 0.3) % (SCREEN_W + 96) + (SCREEN_W + 96)) % (SCREEN_W + 96) - 48;
      ctx.fillRect(Math.floor(ax), 60, 14, SCREEN_H - 60);
      ctx.fillRect(Math.floor(ax - 12), 54, 38, 10);
    }
  }

  // Underwater bubbles
  if (theme.isWater) {
    ctx.fillStyle = 'rgba(180,230,255,0.25)';
    for (let i = 0; i < 20; i++) {
      const bx = (((i * 67) - camX * 0.35) % SCREEN_W + SCREEN_W) % SCREEN_W;
      const by = ((SCREEN_H - ((time * (18 + (i % 4) * 7) + i * 33) % SCREEN_H)));
      ctx.fillRect(Math.floor(bx), Math.floor(by), 3, 3);
    }
  }

  // Weather particles (snow / rain / embers)
  if (theme.snow) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 36; i++) {
      const sx = (((i * 53 + Math.sin(time + i) * 18) - camX * 0.5) % SCREEN_W + SCREEN_W) % SCREEN_W;
      const sy = ((time * (28 + (i % 5) * 8) + i * 29) % SCREEN_H);
      ctx.fillRect(Math.floor(sx), Math.floor(sy), 2, 2);
    }
  }
  if (theme.rain) {
    ctx.strokeStyle = 'rgba(180,210,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 28; i++) {
      const rx = (((i * 41 - time * 80) - camX * 0.5) % SCREEN_W + SCREEN_W) % SCREEN_W;
      const ry = ((time * 240 + i * 37) % SCREEN_H);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 10);
    }
    ctx.stroke();
  }
  if (theme.embers) {
    ctx.fillStyle = '#ff8830';
    for (let i = 0; i < 26; i++) {
      const ex = (((i * 59 + Math.sin(time * 2 + i) * 14) - camX * 0.4) % SCREEN_W + SCREEN_W) % SCREEN_W;
      const ey = SCREEN_H - ((time * (32 + (i % 4) * 10) + i * 31) % SCREEN_H);
      ctx.fillRect(Math.floor(ex), Math.floor(ey), 2, 2);
    }
  }
}

function drawCloud(ctx, x, y, s) {
  const w = Math.floor(38 * s);
  const h = Math.floor(12 * s);
  ctx.fillRect(x, y + 4, w, h);
  ctx.fillRect(x + 6, y, w - 12, h + 2);
  ctx.fillRect(x + 12, y - 4, w - 24, 8);
}

export function drawTile(ctx, id, x, y, theme, time, bumpY = 0) {
  const py = Math.floor(y + bumpY);
  const px = Math.floor(x);
  switch (id) {
    case TILE_GROUND: {
      ctx.fillStyle = theme.groundMain;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = theme.groundTop;
      ctx.fillRect(px, py, TILE, 4);
      ctx.fillStyle = theme.groundDark;
      ctx.fillRect(px, py + 14, TILE, 2);
      ctx.fillRect(px + 2, py + 7, 4, 3);
      ctx.fillRect(px + 10, py + 10, 4, 3);
      break;
    }
    case TILE_ICE: {
      ctx.fillStyle = '#88d8ff';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#e8faff';
      ctx.fillRect(px, py, TILE, 4);
      ctx.fillStyle = '#50a8dc';
      ctx.fillRect(px, py + 13, TILE, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 3, py + 6, 4, 2);
      ctx.fillRect(px + 10, py + 9, 3, 2);
      break;
    }
    case TILE_BRICK: {
      ctx.fillStyle = theme.brickMain;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = theme.brickLine;
      ctx.fillRect(px, py + 7, TILE, 2);
      ctx.fillRect(px, py + 15, TILE, 1);
      ctx.fillRect(px + 7, py, 2, 7);
      ctx.fillRect(px + 3, py + 9, 2, 7);
      ctx.fillRect(px + 12, py + 9, 2, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(px + 1, py + 1, 5, 1);
      ctx.fillRect(px + 10, py + 1, 5, 1);
      break;
    }
    case TILE_CASTLE_BRICK: {
      ctx.fillStyle = '#5c6070';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#282a34';
      ctx.fillRect(px, py + 7, TILE, 2);
      ctx.fillRect(px, py + 15, TILE, 1);
      ctx.fillRect(px + 7, py, 2, 8);
      ctx.fillRect(px + 15, py + 8, 1, 8);
      ctx.fillStyle = '#848898';
      ctx.fillRect(px + 1, py + 1, 6, 1);
      ctx.fillRect(px + 1, py + 9, 13, 1);
      break;
    }
    case TILE_Q_COIN:
    case TILE_Q_POWER:
    case TILE_Q_STAR:
    case TILE_Q_1UP:
    case TILE_Q_MULTI: {
      const pulse = Math.floor(time * 5) % 4;
      const bg = pulse === 0 ? '#f8b800' : pulse === 1 ? '#fca800' : pulse === 2 ? '#e48800' : '#fca800';
      ctx.fillStyle = bg;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#7c3800';
      ctx.fillRect(px, py, TILE, 1);
      ctx.fillRect(px, py + 15, TILE, 1);
      ctx.fillRect(px, py, 1, TILE);
      ctx.fillRect(px + 15, py, 1, TILE);
      // Rivets
      ctx.fillRect(px + 2, py + 2, 1, 1);
      ctx.fillRect(px + 13, py + 2, 1, 1);
      ctx.fillRect(px + 2, py + 13, 1, 1);
      ctx.fillRect(px + 13, py + 13, 1, 1);
      // Question mark
      ctx.fillStyle = '#fff4c0';
      ctx.fillRect(px + 5, py + 3, 6, 2);
      ctx.fillRect(px + 9, py + 5, 2, 3);
      ctx.fillRect(px + 7, py + 7, 3, 2);
      ctx.fillRect(px + 7, py + 9, 2, 2);
      ctx.fillRect(px + 7, py + 12, 2, 2);
      break;
    }
    case TILE_USED: {
      ctx.fillStyle = '#885838';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#3c2010';
      ctx.fillRect(px, py, TILE, 1);
      ctx.fillRect(px, py + 15, TILE, 1);
      ctx.fillRect(px, py, 1, TILE);
      ctx.fillRect(px + 15, py, 1, TILE);
      ctx.fillRect(px + 2, py + 2, 1, 1);
      ctx.fillRect(px + 13, py + 2, 1, 1);
      ctx.fillRect(px + 2, py + 13, 1, 1);
      ctx.fillRect(px + 13, py + 13, 1, 1);
      break;
    }
    case TILE_HARD: {
      ctx.fillStyle = '#b86838';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#f0a870';
      ctx.fillRect(px + 1, py + 1, TILE - 2, 2);
      ctx.fillRect(px + 1, py + 1, 2, TILE - 2);
      ctx.fillStyle = '#582810';
      ctx.fillRect(px, py + 14, TILE, 2);
      ctx.fillRect(px + 14, py, 2, TILE);
      break;
    }
    case TILE_PIPE_TL: {
      ctx.fillStyle = '#00a800';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#80e810';
      ctx.fillRect(px + 3, py + 2, 4, TILE - 4);
      ctx.fillStyle = '#005800';
      ctx.fillRect(px, py, TILE, 2);
      ctx.fillRect(px, py, 2, TILE);
      ctx.fillRect(px, py + 14, TILE, 2);
      break;
    }
    case TILE_PIPE_TR: {
      ctx.fillStyle = '#00a800';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#006800';
      ctx.fillRect(px + 9, py + 2, 5, TILE - 4);
      ctx.fillStyle = '#005800';
      ctx.fillRect(px, py, TILE, 2);
      ctx.fillRect(px + 14, py, 2, TILE);
      ctx.fillRect(px, py + 14, TILE, 2);
      break;
    }
    case TILE_PIPE_BL: {
      ctx.fillStyle = '#00a800';
      ctx.fillRect(px + 2, py, TILE - 2, TILE);
      ctx.fillStyle = '#80e810';
      ctx.fillRect(px + 4, py, 4, TILE);
      ctx.fillStyle = '#005800';
      ctx.fillRect(px + 2, py, 2, TILE);
      break;
    }
    case TILE_PIPE_BR: {
      ctx.fillStyle = '#00a800';
      ctx.fillRect(px, py, TILE - 2, TILE);
      ctx.fillStyle = '#006800';
      ctx.fillRect(px + 8, py, 4, TILE);
      ctx.fillStyle = '#005800';
      ctx.fillRect(px + 12, py, 2, TILE);
      break;
    }
    case TILE_BRIDGE: {
      ctx.fillStyle = '#c87828';
      ctx.fillRect(px, py, TILE, 7);
      ctx.fillStyle = '#f8c860';
      ctx.fillRect(px + 1, py + 1, 6, 2);
      ctx.fillRect(px + 9, py + 1, 6, 2);
      ctx.fillStyle = '#582808';
      ctx.fillRect(px, py + 6, TILE, 2);
      ctx.fillRect(px + 7, py, 2, 7);
      break;
    }
    case TILE_LAVA_TOP: {
      ctx.fillStyle = '#e82800';
      ctx.fillRect(px, py + 4, TILE, TILE - 4);
      ctx.fillStyle = '#ff9800';
      const wave = Math.floor(Math.sin(time * 5 + px * 0.2) * 2);
      ctx.fillRect(px, py + 3 + wave, 8, 4);
      ctx.fillRect(px + 8, py + 3 - wave, 8, 4);
      ctx.fillStyle = '#fff060';
      ctx.fillRect(px + 2, py + 4 + wave, 4, 2);
      break;
    }
    case TILE_LAVA: {
      ctx.fillStyle = '#d82000';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#f85800';
      ctx.fillRect(px + ((Math.floor(time * 16) + py) % 12), py + 4, 4, 3);
      break;
    }
    case TILE_CLOUD_PLAT: {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px, py + 2, TILE, 10);
      ctx.fillRect(px + 2, py, TILE - 4, 12);
      ctx.fillStyle = '#b8d8ff';
      ctx.fillRect(px + 1, py + 10, TILE - 2, 3);
      break;
    }
    case TILE_MUSH_L:
    case TILE_MUSH_M:
    case TILE_MUSH_R: {
      ctx.fillStyle = '#e83828';
      ctx.fillRect(px, py + 1, TILE, 11);
      ctx.fillStyle = '#fff0c8';
      ctx.fillRect(px + 4, py + 3, 4, 4);
      if (id === TILE_MUSH_M) ctx.fillRect(px + 11, py + 5, 3, 3);
      ctx.fillStyle = '#f8d898';
      ctx.fillRect(px, py + 12, TILE, 4);
      break;
    }
    case TILE_MUSH_STEM: {
      ctx.fillStyle = '#e8c080';
      ctx.fillRect(px + 3, py, 10, TILE);
      ctx.fillStyle = '#c09050';
      ctx.fillRect(px + 10, py, 3, TILE);
      break;
    }
    case TILE_CANNON_TOP: {
      ctx.fillStyle = '#24242c';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#606470';
      ctx.fillRect(px + 2, py + 2, 12, 3);
      ctx.fillStyle = '#0c0c10';
      ctx.fillRect(px, py + 4, 3, 8);
      ctx.fillRect(px + 13, py + 4, 3, 8);
      break;
    }
    case TILE_CANNON_BODY: {
      ctx.fillStyle = '#383c48';
      ctx.fillRect(px + 1, py, TILE - 2, TILE);
      ctx.fillStyle = '#707888';
      ctx.fillRect(px + 3, py, 3, TILE);
      ctx.fillStyle = '#181a20';
      ctx.fillRect(px + 12, py, 3, TILE);
      break;
    }
    case TILE_SPRING: {
      ctx.fillStyle = '#d82828';
      ctx.fillRect(px + 1, py + 2, TILE - 2, 4);
      ctx.fillRect(px + 1, py + 12, TILE - 2, 4);
      ctx.fillStyle = '#e8e8f0';
      ctx.fillRect(px + 3, py + 6, 10, 2);
      ctx.fillRect(px + 5, py + 8, 6, 2);
      ctx.fillRect(px + 3, py + 10, 10, 2);
      break;
    }
    case TILE_COIN: {
      const phase = Math.floor(time * 7) % 4;
      const w = phase === 0 ? 10 : phase === 1 ? 6 : phase === 2 ? 2 : 6;
      const ox = Math.floor((TILE - w) / 2);
      ctx.fillStyle = '#f8c800';
      ctx.fillRect(px + ox, py + 2, w, 12);
      if (w >= 6) {
        ctx.fillStyle = '#fff8a0';
        ctx.fillRect(px + ox + 1, py + 3, 2, 10);
      }
      break;
    }
    case TILE_AXE: {
      const bob = Math.floor(Math.sin(time * 6) * 1.5);
      ctx.fillStyle = '#c87828';
      ctx.fillRect(px + 7, py + 4 + bob, 3, 12);
      ctx.fillStyle = '#f8d820';
      ctx.fillRect(px + 2, py + 1 + bob, 11, 7);
      ctx.fillStyle = '#fff8a8';
      ctx.fillRect(px + 3, py + 2 + bob, 4, 4);
      break;
    }
    case TILE_FLAG_POLE: {
      ctx.fillStyle = '#28a828';
      ctx.fillRect(px + 7, py, 3, TILE);
      ctx.fillStyle = '#88f060';
      ctx.fillRect(px + 7, py, 1, TILE);
      break;
    }
    case TILE_FLAG_TOP: {
      ctx.fillStyle = '#28a828';
      ctx.fillRect(px + 7, py + 8, 3, 8);
      ctx.fillStyle = '#f8d820';
      ctx.beginPath();
      ctx.arc(px + 8.5, py + 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8a8';
      ctx.fillRect(px + 6, py + 3, 2, 2);
      break;
    }
    case TILE_CORAL: {
      ctx.fillStyle = '#e85888';
      ctx.fillRect(px + 1, py + 2, 14, 14);
      ctx.fillStyle = '#ff98b8';
      ctx.fillRect(px + 3, py, 4, 5);
      ctx.fillRect(px + 9, py + 1, 4, 4);
      ctx.fillStyle = '#a82858';
      ctx.fillRect(px + 5, py + 8, 3, 3);
      ctx.fillRect(px + 10, py + 11, 3, 3);
      break;
    }
    default:
      break;
  }
}

export function drawPlayer(ctx, p, time) {
  if (p.invuln > 0 && Math.floor(time * 24) % 2 === 0 && !p.dead) return;

  ctx.save();
  const cx = Math.floor(p.x + p.w / 2);
  const by = Math.floor(p.y + p.h);
  ctx.translate(cx, by);
  ctx.scale(p.facing, 1);

  const star = p.starTimer > 0;
  const starColors = ['#ff3838', '#ffe828', '#38e858', '#38b8ff', '#e858ff'];
  const sc = starColors[Math.floor(time * 18) % starColors.length];

  const hatColor = star ? sc : p.power === 2 ? '#ffffff' : '#e02820';
  const shirtColor = star ? starColors[(Math.floor(time * 18) + 2) % 5] : p.power === 2 ? '#e02820' : '#2858d8';
  const skinColor = '#ffcc98';
  const hairColor = '#583010';
  const shoeColor = '#683410';

  const big = p.power >= 1;
  const h = big ? (p.crouching ? 18 : 28) : 15;
  const runFrame = Math.abs(p.vx) > 15 && p.onGround ? Math.floor(time * 14) % 3 : 0;
  const legOff = p.onGround ? (runFrame === 1 ? 2 : runFrame === 2 ? -2 : 0) : 2;

  if (big) {
    // Big Hero
    const crouchY = p.crouching ? 10 : 0;
    // Shoes
    ctx.fillStyle = shoeColor;
    ctx.fillRect(-6 - legOff, -4, 5, 4);
    ctx.fillRect(1 + legOff, -4, 5, 4);
    // Overalls / legs
    ctx.fillStyle = shirtColor;
    ctx.fillRect(-5, -14 + crouchY, 10, 10 - crouchY * 0.6);
    // Arms & torso
    ctx.fillStyle = hatColor;
    ctx.fillRect(-6, -16 + crouchY, 12, 6);
    ctx.fillStyle = '#f8d820'; // buttons
    ctx.fillRect(-3, -12 + crouchY, 2, 2);
    ctx.fillRect(1, -12 + crouchY, 2, 2);
    // Head
    const headY = -h;
    ctx.fillStyle = skinColor;
    ctx.fillRect(-5, headY + 4, 10, 8);
    // Cap
    ctx.fillStyle = hatColor;
    ctx.fillRect(-6, headY, 11, 4);
    ctx.fillRect(-4, headY + 3, 11, 2);
    // Eye & mustache
    ctx.fillStyle = '#101018';
    ctx.fillRect(2, headY + 6, 2, 2);
    ctx.fillStyle = hairColor;
    ctx.fillRect(1, headY + 9, 5, 2);
    ctx.fillRect(-5, headY + 5, 2, 4);
  } else {
    // Small Hero
    ctx.fillStyle = shoeColor;
    ctx.fillRect(-5 - legOff, -3, 4, 3);
    ctx.fillRect(1 + legOff, -3, 4, 3);
    ctx.fillStyle = shirtColor;
    ctx.fillRect(-4, -8, 8, 5);
    ctx.fillStyle = hatColor;
    ctx.fillRect(-5, -9, 10, 3);
    // Head
    ctx.fillStyle = skinColor;
    ctx.fillRect(-4, -13, 9, 5);
    ctx.fillStyle = hatColor;
    ctx.fillRect(-5, -16, 9, 3);
    ctx.fillRect(-3, -14, 9, 2);
    ctx.fillStyle = '#101018';
    ctx.fillRect(2, -12, 2, 2);
    ctx.fillStyle = hairColor;
    ctx.fillRect(1, -10, 4, 1);
  }

  ctx.restore();
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  const x = Math.floor(e.x);
  const y = Math.floor(e.y);
  const anim = Math.floor(time * 8) % 2;

  if (e.type === 'goomba') {
    if (e.squished) {
      ctx.fillStyle = '#a04818';
      ctx.fillRect(x, y + 10, 16, 6);
      ctx.fillStyle = '#101010';
      ctx.fillRect(x + 3, y + 12, 3, 2);
      ctx.fillRect(x + 10, y + 12, 3, 2);
    } else {
      // Mushroom cap
      ctx.fillStyle = '#b04c18';
      ctx.fillRect(x + 2, y + 1, 12, 9);
      ctx.fillRect(x, y + 4, 16, 6);
      // Stem
      ctx.fillStyle = '#f8d8a8';
      ctx.fillRect(x + 4, y + 9, 8, 4);
      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 3, y + 4, 3, 4);
      ctx.fillRect(x + 10, y + 4, 3, 4);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x + 4, y + 5, 2, 3);
      ctx.fillRect(x + 10, y + 5, 2, 3);
      // Brows
      ctx.fillRect(x + 2, y + 3, 4, 1);
      ctx.fillRect(x + 10, y + 3, 4, 1);
      // Feet
      ctx.fillStyle = '#281810';
      ctx.fillRect(x + (anim ? 1 : 2), y + 13, 5, 3);
      ctx.fillRect(x + (anim ? 9 : 10), y + 13, 5, 3);
    }
  } else if (e.type === 'koopa' || e.type === 'parakoopa') {
    const dir = e.vx >= 0 ? 1 : -1;
    ctx.translate(Math.floor(x + e.w / 2), Math.floor(y + e.h));
    ctx.scale(dir, 1);
    const shellCol = e.color === 'red' ? '#d82820' : '#18a828';
    const shellHi = e.color === 'red' ? '#ff7860' : '#68e860';
    if (e.shell) {
      ctx.fillStyle = shellCol;
      ctx.fillRect(-7, -13, 14, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-7, -3, 14, 3);
      ctx.fillStyle = shellHi;
      ctx.fillRect(-4, -11, 8, 5);
    } else {
      // Feet
      ctx.fillStyle = '#f8b820';
      ctx.fillRect(-5 + (anim ? 1 : -1), -4, 4, 4);
      ctx.fillRect(1 + (anim ? -1 : 1), -4, 4, 4);
      // Shell
      ctx.fillStyle = shellCol;
      ctx.fillRect(-7, -16, 12, 12);
      ctx.fillStyle = shellHi;
      ctx.fillRect(-5, -14, 7, 6);
      // Head
      ctx.fillStyle = '#f8d850';
      ctx.fillRect(2, -22, 7, 8);
      ctx.fillStyle = '#000000';
      ctx.fillRect(6, -20, 2, 2);
      // Wings
      if (e.type === 'parakoopa') {
        ctx.fillStyle = '#ffffff';
        const wy = anim ? -20 : -16;
        ctx.fillRect(-9, wy, 7, 5);
        ctx.fillStyle = '#c8d8f0';
        ctx.fillRect(-8, wy + 3, 5, 2);
      }
    }
  } else if (e.type === 'piranha') {
    // Stem
    ctx.fillStyle = '#18a828';
    ctx.fillRect(x + 5, y + 10, 6, Math.max(0, e.h - 10));
    // Head
    ctx.fillStyle = '#d82820';
    ctx.fillRect(x + 1, y, 14, 11);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 3, y + 2, 2, 2);
    ctx.fillRect(x + 11, y + 3, 2, 2);
    ctx.fillRect(x + 5, y + 7, 2, 2);
    // Mouth
    ctx.fillStyle = '#f8f8f8';
    const open = anim ? 4 : 2;
    ctx.fillRect(x + 5, y, 6, open);
  } else if (e.type === 'spiny') {
    ctx.fillStyle = '#d82020';
    ctx.fillRect(x + 1, y + 5, 14, 9);
    // Spikes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 3, y + 1, 2, 4);
    ctx.fillRect(x + 7, y, 2, 5);
    ctx.fillRect(x + 11, y + 1, 2, 4);
    ctx.fillStyle = '#f8c860';
    ctx.fillRect(x + 3, y + 13, 4, 3);
    ctx.fillRect(x + 9, y + 13, 4, 3);
  } else if (e.type === 'lakitu') {
    // Cloud
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 2, y + 10, 20, 9);
    ctx.fillRect(x + 2, y + 7, 12, 12);
    ctx.fillStyle = '#101010';
    ctx.fillRect(x + 3, y + 13, 2, 2);
    ctx.fillRect(x + 11, y + 13, 2, 2);
    // Rider
    ctx.fillStyle = '#18a828';
    ctx.fillRect(x + 3, y + 2, 10, 7);
    ctx.fillStyle = '#f8d850';
    ctx.fillRect(x + 4, y - 2, 8, 5);
    ctx.fillStyle = '#101010';
    ctx.fillRect(x + 5, y, 6, 2); // goggles
  } else if (e.type === 'hammerbro') {
    const dir = e.facing || -1;
    ctx.translate(Math.floor(x + e.w / 2), Math.floor(y + e.h));
    ctx.scale(dir, 1);
    ctx.fillStyle = '#189828';
    ctx.fillRect(-7, -22, 14, 16);
    ctx.fillStyle = '#f8d850';
    ctx.fillRect(-4, -18, 9, 10);
    // Helmet
    ctx.fillStyle = '#187820';
    ctx.fillRect(-6, -24, 12, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, -21, 3, 3);
    ctx.fillStyle = '#000000';
    ctx.fillRect(2, -20, 2, 2);
    // Feet
    ctx.fillStyle = '#f8b820';
    ctx.fillRect(-5, -5, 4, 5);
    ctx.fillRect(1, -5, 4, 5);
  } else if (e.type === 'bullet') {
    const dir = e.vx >= 0 ? 1 : -1;
    ctx.translate(Math.floor(x + e.w / 2), Math.floor(y + e.h / 2));
    ctx.scale(dir, 1);
    ctx.fillStyle = '#181820';
    ctx.fillRect(-8, -6, 15, 12);
    ctx.fillRect(6, -4, 2, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, -4, 4, 3);
    ctx.fillRect(-5, 1, 5, 3);
    ctx.fillStyle = '#d82820';
    ctx.fillRect(-8, -3, 2, 6);
  } else if (e.type === 'cheep') {
    const dir = e.vx >= 0 ? 1 : -1;
    ctx.translate(Math.floor(x + e.w / 2), Math.floor(y + e.h / 2));
    ctx.scale(dir, 1);
    ctx.fillStyle = '#e83020';
    ctx.fillRect(-7, -5, 13, 10);
    ctx.fillStyle = '#f8d840';
    ctx.fillRect(-8, -2, 3, 4); // tail
    ctx.fillRect(-1, anim ? -2 : 0, 4, 3); // fin
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, -3, 3, 3);
    ctx.fillStyle = '#000000';
    ctx.fillRect(3, -2, 2, 2);
  } else if (e.type === 'blooper') {
    ctx.fillStyle = '#f8f8ff';
    ctx.fillRect(x + 2, y, 12, 11);
    ctx.fillRect(x, y + 4, 16, 7);
    ctx.fillStyle = '#101020';
    ctx.fillRect(x + 3, y + 5, 3, 3);
    ctx.fillRect(x + 10, y + 5, 3, 3);
    ctx.fillStyle = '#e0e8ff';
    const spread = anim ? 2 : 0;
    ctx.fillRect(x + 1 - spread, y + 11, 3, 6);
    ctx.fillRect(x + 6, y + 11, 4, 7);
    ctx.fillRect(x + 12 + spread, y + 11, 3, 6);
  } else if (e.type === 'boss') {
    // King Drago (Bowser-inspired castle boss)
    const dir = e.facing || -1;
    ctx.translate(Math.floor(x + e.w / 2), Math.floor(y + e.h));
    ctx.scale(dir, 1);
    // Tail
    ctx.fillStyle = '#209830';
    ctx.fillRect(-20, -12, 8, 6);
    // Shell
    ctx.fillStyle = '#187828';
    ctx.fillRect(-15, -30, 18, 22);
    // Spikes on shell
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(-18, -26, 4, 4);
    ctx.fillRect(-19, -18, 4, 4);
    ctx.fillRect(-16, -33, 4, 4);
    // Belly
    ctx.fillStyle = '#f8d868';
    ctx.fillRect(-2, -24, 14, 18);
    // Head
    ctx.fillStyle = '#28b038';
    ctx.fillRect(2, -36, 16, 14);
    ctx.fillStyle = '#e83020'; // crest/mane
    ctx.fillRect(-2, -38, 8, 5);
    // Horns
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(2, -41, 3, 5);
    ctx.fillRect(9, -41, 3, 5);
    // Eyes & jaw
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, -33, 4, 4);
    ctx.fillStyle = '#d82020';
    ctx.fillRect(12, -32, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, -25, 2, 3);
    ctx.fillRect(14, -25, 2, 3);
    // Legs
    ctx.fillStyle = '#209830';
    ctx.fillRect(-10 + (anim ? 1 : -1), -8, 8, 8);
    ctx.fillRect(2 + (anim ? -1 : 1), -8, 8, 8);
  }
  ctx.restore();
}

export function drawItem(ctx, it, time) {
  const x = Math.floor(it.x);
  const y = Math.floor(it.y);
  if (it.type === 'mushroom' || it.type === '1up') {
    const cap = it.type === '1up' ? '#20c830' : '#e82820';
    ctx.fillStyle = cap;
    ctx.fillRect(x + 2, y + 1, 12, 8);
    ctx.fillRect(x, y + 4, 16, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 3, y + 3, 3, 3);
    ctx.fillRect(x + 10, y + 3, 3, 3);
    ctx.fillStyle = '#ffe0a8';
    ctx.fillRect(x + 4, y + 9, 8, 7);
    ctx.fillStyle = '#101010';
    ctx.fillRect(x + 6, y + 11, 1, 2);
    ctx.fillRect(x + 9, y + 11, 1, 2);
  } else if (it.type === 'flower') {
    const cols = ['#ff3820', '#ffe820', '#ffffff', '#ff9020'];
    const c = cols[Math.floor(time * 12) % cols.length];
    ctx.fillStyle = '#20b028';
    ctx.fillRect(x + 6, y + 9, 4, 7);
    ctx.fillRect(x + 3, y + 11, 3, 3);
    ctx.fillRect(x + 10, y + 11, 3, 3);
    ctx.fillStyle = c;
    ctx.fillRect(x + 2, y + 1, 12, 9);
    ctx.fillStyle = '#fff8a0';
    ctx.fillRect(x + 5, y + 3, 6, 5);
    ctx.fillStyle = '#101010';
    ctx.fillRect(x + 6, y + 4, 1, 3);
    ctx.fillRect(x + 9, y + 4, 1, 3);
  } else if (it.type === 'star') {
    const cols = ['#ffe820', '#ff9820', '#fff8a0', '#60f0ff'];
    ctx.fillStyle = cols[Math.floor(time * 14) % cols.length];
    ctx.fillRect(x + 6, y, 4, 15);
    ctx.fillRect(x + 1, y + 5, 14, 4);
    ctx.fillRect(x + 3, y + 9, 10, 4);
    ctx.fillRect(x + 2, y + 12, 4, 4);
    ctx.fillRect(x + 10, y + 12, 4, 4);
    ctx.fillStyle = '#101010';
    ctx.fillRect(x + 6, y + 6, 1, 3);
    ctx.fillRect(x + 9, y + 6, 1, 3);
  }
}

export function drawPrincess(ctx, x, y, time) {
  const bob = Math.sin(time * 4) > 0 ? 0 : -1;
  const px = Math.floor(x);
  const py = Math.floor(y + bob);
  // Dress
  ctx.fillStyle = '#ff78b8';
  ctx.fillRect(px + 2, py + 12, 12, 16);
  ctx.fillRect(px, py + 18, 16, 10);
  ctx.fillStyle = '#ffb8d8';
  ctx.fillRect(px + 5, py + 14, 6, 12);
  // Head & Hair
  ctx.fillStyle = '#f8d040';
  ctx.fillRect(px + 2, py + 3, 12, 10);
  ctx.fillStyle = '#ffd8b0';
  ctx.fillRect(px + 4, py + 6, 8, 6);
  // Crown
  ctx.fillStyle = '#ffe820';
  ctx.fillRect(px + 4, py, 8, 4);
  ctx.fillStyle = '#e82848';
  ctx.fillRect(px + 7, py + 1, 2, 2);
  // Eye
  ctx.fillStyle = '#101020';
  ctx.fillRect(px + 5, py + 8, 2, 2);
}
