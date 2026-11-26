/* =========================================================
   霧鐘館の怪異 — Procedural Canvas Scene & Phantom Renderer
   Renders all 10 atmospheric rooms, characters, phantoms,
   lighting, particles, lightning, and SAN distortion effects.
   ========================================================= */

class ManorRenderer {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.miniCanvas = minimapCanvas;
    this.miniCtx = minimapCanvas.getContext('2d');

    this.time = 0;
    this.lightningAlpha = 0;
    this.nextLightning = 6 + Math.random() * 10;
    this.flashColor = null;
    this.flashAlpha = 0;

    this.particles = [];
    for (let i = 0; i < 42; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.015,
        vy: -0.008 - Math.random() * 0.02,
        a: 0.15 + Math.random() * 0.45,
      });
    }

    this.stateRef = null;
    this.miniFloor = '1F';
    this.miniNodes = [];
    this._raf = null;
  }

  start(getState) {
    this.getState = getState;
    const loop = (ts) => {
      this.time = ts * 0.001;
      this.render();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  triggerLightning() {
    this.lightningAlpha = 0.85;
  }

  triggerFlash(color, alpha = 0.65) {
    this.flashColor = color;
    this.flashAlpha = alpha;
  }

  setMiniFloor(floor) {
    this.miniFloor = floor;
  }

  _resizeIfNeeded(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  render() {
    if (!this.getState) return;
    const state = this.getState();
    const { w, h } = this._resizeIfNeeded(this.canvas);
    const ctx = this.ctx;

    // Periodic ambient lightning
    if (this.time > this.nextLightning) {
      this.nextLightning = this.time + 11 + Math.random() * 16;
      if (['foyer', 'parlor', 'hallway2f', 'bedroom', 'chapel'].includes(state.room)) {
        this.lightningAlpha = 0.42;
      }
    }
    this.lightningAlpha = Math.max(0, this.lightningAlpha - 0.028);
    this.flashAlpha = Math.max(0, this.flashAlpha - 0.025);

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // SAN jitter
    if (state.san < 40) {
      const intensity = ((40 - state.san) / 40) * 3.5;
      ctx.translate((Math.random() - 0.5) * intensity, (Math.random() - 0.5) * intensity);
    }

    // Draw room background
    this._drawRoom(ctx, w, h, state);

    // Draw room occupants / phantoms
    this._drawEntities(ctx, w, h, state);

    // Atmospheric particles (dust / embers / mist)
    this._drawParticles(ctx, w, h, state);

    // Darkness mask for cellar without lit lantern
    if ((state.room === 'cellar' || state.room === 'sanctum') && !state.hasItem('lantern_lit')) {
      this._drawDarknessMask(ctx, w, h, false);
    } else if (state.room === 'cellar' || state.room === 'sanctum') {
      this._drawDarknessMask(ctx, w, h, true);
    }

    // Encounter stalker silhouette
    if (state.encounter) {
      this._drawEncounterPhantom(ctx, w, h, state.encounter);
    }

    // Lightning flash
    if (this.lightningAlpha > 0.01) {
      ctx.fillStyle = `rgba(210, 225, 255, ${this.lightningAlpha * 0.45})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Event flash (damage red / purify gold)
    if (this.flashAlpha > 0.01 && this.flashColor) {
      ctx.fillStyle = this.flashColor.replace('ALPHA', this.flashAlpha.toFixed(2));
      ctx.fillRect(0, 0, w, h);
    }

    // Vignette & SAN distortion
    this._drawVignette(ctx, w, h, state);

    ctx.restore();

    // Also render minimap
    this.renderMinimap(state);
  }

  _drawRoom(ctx, w, h, state) {
    const r = state.room;
    const t = this.time;
    const flicker = 0.92 + Math.sin(t * 7.3) * 0.05 + Math.sin(t * 17.1) * 0.03;

    // Base perspective walls & floor
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    const palettes = {
      foyer: ['#1d1628', '#100c18', '#08060c'],
      parlor: state.flags.fireplace_lit ? ['#2d1b18', '#181012', '#0b0709'] : ['#181624', '#0e0d16', '#07060b'],
      dining: ['#22141c', '#130b11', '#090508'],
      kitchen: ['#141c1d', '#0b1113', '#06090b'],
      hallway2f: ['#201426', '#110b16', '#08050b'],
      study: ['#1c1816', '#100e0d', '#080706'],
      bedroom: ['#1a1529', '#100c1b', '#07050d'],
      chapel: ['#12182b', '#0b0e1c', '#060710'],
      cellar: ['#121010', '#090808', '#040404'],
      sanctum: state.flags.curse_broken ? ['#282438', '#151220', '#0a0812'] : ['#290c14', '#14060a', '#070204'],
    };
    const pal = palettes[r] || palettes.foyer;
    wallGrad.addColorStop(0, pal[0]);
    wallGrad.addColorStop(0.65, pal[1]);
    wallGrad.addColorStop(1, pal[2]);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle wallpaper vertical stripes
    ctx.fillStyle = 'rgba(255,255,255,0.018)';
    for (let x = 0; x < w; x += Math.max(24, w / 28)) {
      ctx.fillRect(x, 0, 2, h * 0.72);
    }

    // Floor plane
    const floorY = h * 0.7;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, 'rgba(0,0,0,0.55)');
    floorGrad.addColorStop(1, 'rgba(30,22,18,0.45)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Floor perspective boards
    ctx.strokeStyle = 'rgba(255,235,200,0.06)';
    ctx.lineWidth = 1;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * (w * 0.08), floorY);
      ctx.lineTo(w * 0.5 + i * (w * 0.24), h);
      ctx.stroke();
    }

    // Wainscoting line
    ctx.strokeStyle = 'rgba(214,177,106,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(w, floorY);
    ctx.stroke();

    // Room-specific architecture
    if (r === 'foyer') {
      // Grand crimson carpet
      ctx.fillStyle = 'rgba(128, 24, 38, 0.55)';
      ctx.beginPath();
      ctx.moveTo(w * 0.42, floorY);
      ctx.lineTo(w * 0.58, floorY);
      ctx.lineTo(w * 0.68, h);
      ctx.lineTo(w * 0.32, h);
      ctx.closePath();
      ctx.fill();

      // Sealed grand door (center)
      const dx = w * 0.39, dy = h * 0.19, dw = w * 0.22, dh = floorY - dy;
      ctx.fillStyle = '#1b1116';
      ctx.strokeStyle = '#9b7b44';
      ctx.lineWidth = 3;
      ctx.fillRect(dx, dy, dw, dh);
      ctx.strokeRect(dx, dy, dw, dh);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, dy);
      ctx.lineTo(w * 0.5, dy + dh);
      ctx.stroke();

      // 3 Seal sockets on door
      const seals = [
        { key: 'seal_moon', x: w * 0.445, color: '#78d2ff', sym: '☽' },
        { key: 'seal_sun', x: w * 0.5, color: '#ffd166', sym: '☀' },
        { key: 'seal_star', x: w * 0.555, color: '#e59eff', sym: '★' },
      ];
      seals.forEach((s) => {
        const sy = dy + dh * 0.42;
        const lit = !!state.flags[s.key];
        ctx.save();
        ctx.beginPath();
        ctx.arc(s.x, sy, w * 0.022, 0, Math.PI * 2);
        ctx.fillStyle = lit ? s.color : 'rgba(10,8,14,0.85)';
        if (lit) {
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 18;
        }
        ctx.fill();
        ctx.strokeStyle = lit ? '#fff' : 'rgba(214,177,106,0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = lit ? '#140c18' : 'rgba(214,177,106,0.38)';
        ctx.font = `bold ${Math.round(w * 0.022)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.sym, s.x, sy + 1);
        ctx.restore();
      });

      // Grandfather clock (left)
      const cx = w * 0.14, cy = h * 0.24, cw = w * 0.095, ch = floorY - cy;
      ctx.fillStyle = '#231710';
      ctx.strokeStyle = 'rgba(214,177,106,0.45)';
      ctx.lineWidth = 2;
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeRect(cx, cy, cw, ch);
      // Clock face
      const fx = cx + cw * 0.5, fy = cy + ch * 0.2;
      ctx.beginPath();
      ctx.arc(fx, fy, cw * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = '#e8dcc0';
      ctx.fill();
      // Hands stuck at 3:00
      ctx.strokeStyle = '#1d1410';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - cw * 0.24);
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + cw * 0.19, fy);
      ctx.stroke();

      // Grand stairs hint (right)
      ctx.fillStyle = '#18111c';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(w * 0.72 + i * 10, floorY - i * 18, w * 0.25, 16);
      }

      // Chandelier glow at top
      this._drawGlow(ctx, w * 0.5, h * 0.1, w * 0.28 * flicker, 'rgba(240, 195, 110, 0.16)');
    } else if (r === 'parlor') {
      // Rainy window on left
      this._drawStormWindow(ctx, w * 0.1, h * 0.14, w * 0.18, h * 0.42);

      // Fireplace (center)
      const fx = w * 0.36, fy = h * 0.34, fw = w * 0.28, fh = floorY - fy;
      ctx.fillStyle = '#241b1e';
      ctx.strokeStyle = 'rgba(214,177,106,0.4)';
      ctx.lineWidth = 2;
      ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeRect(fx, fy, fw, fh);
      // Mantlepiece
      ctx.fillStyle = '#332528';
      ctx.fillRect(fx - 12, fy - 12, fw + 24, 16);
      // Hearth opening
      const hx = fx + fw * 0.18, hy = fy + fh * 0.26, hw = fw * 0.64, hh = fh * 0.74;
      ctx.fillStyle = '#080608';
      ctx.fillRect(hx, hy, hw, hh);

      if (state.flags.fireplace_lit) {
        // Warm animated flames
        this._drawGlow(ctx, hx + hw * 0.5, hy + hh * 0.65, w * 0.38 * flicker, 'rgba(255, 130, 45, 0.32)');
        for (let i = 0; i < 6; i++) {
          const flameX = hx + hw * (0.25 + i * 0.1);
          const flameH = hh * (0.35 + Math.sin(t * 9 + i * 1.4) * 0.12 + (i === 2 || i === 3 ? 0.18 : 0));
          const fg = ctx.createLinearGradient(flameX, hy + hh, flameX, hy + hh - flameH);
          fg.addColorStop(0, '#ff5511');
          fg.addColorStop(0.55, '#ffaa22');
          fg.addColorStop(1, 'rgba(255, 245, 180, 0.1)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(flameX - 14, hy + hh);
          ctx.quadraticCurveTo(flameX + Math.sin(t * 11 + i) * 8, hy + hh - flameH, flameX + 14, hy + hh);
          ctx.fill();
        }
      }

      // Gramophone (right table)
      ctx.fillStyle = '#251a15';
      ctx.fillRect(w * 0.74, floorY - h * 0.18, w * 0.14, h * 0.18);
      ctx.fillStyle = '#b48d44';
      ctx.beginPath();
      ctx.moveTo(w * 0.81, floorY - h * 0.22);
      ctx.lineTo(w * 0.86, floorY - h * 0.34);
      ctx.lineTo(w * 0.78, floorY - h * 0.31);
      ctx.closePath();
      ctx.fill();
    } else if (r === 'dining') {
      // Painting of Sun Lord (center wall)
      this._drawPortraitFrame(ctx, w * 0.38, h * 0.12, w * 0.24, h * 0.32, '#d89b3c', '☀ IV');

      // Long Banquet Table
      ctx.fillStyle = '#281716';
      ctx.strokeStyle = 'rgba(214,177,106,0.35)';
      ctx.beginPath();
      ctx.moveTo(w * 0.2, floorY - h * 0.05);
      ctx.lineTo(w * 0.8, floorY - h * 0.05);
      ctx.lineTo(w * 0.88, floorY + h * 0.12);
      ctx.lineTo(w * 0.12, floorY + h * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Candelabras
      [0.34, 0.66].forEach((px) => {
        const cx = w * px, cy = floorY - h * 0.16;
        ctx.fillStyle = '#a8894c';
        ctx.fillRect(cx - 2, cy, 4, h * 0.12);
        this._drawGlow(ctx, cx, cy - 4, w * 0.12 * flicker, 'rgba(255, 195, 95, 0.26)');
        ctx.fillStyle = '#ffe596';
        ctx.beginPath();
        ctx.arc(cx, cy - 5, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Silver cabinet (right)
      ctx.fillStyle = '#1b141a';
      ctx.strokeStyle = 'rgba(180,190,210,0.35)';
      ctx.fillRect(w * 0.82, h * 0.22, w * 0.13, floorY - h * 0.22);
      ctx.strokeRect(w * 0.82, h * 0.22, w * 0.13, floorY - h * 0.22);
    } else if (r === 'kitchen') {
      // Hanging pots
      ctx.strokeStyle = '#607078';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.12, h * 0.18);
      ctx.lineTo(w * 0.56, h * 0.18);
      ctx.stroke();
      [0.18, 0.28, 0.4, 0.5].forEach((px, idx) => {
        ctx.fillStyle = '#2c353a';
        ctx.beginPath();
        ctx.arc(w * px, h * 0.28 + (idx % 2) * 8, 12 + (idx % 2) * 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Counter
      ctx.fillStyle = '#20282b';
      ctx.fillRect(w * 0.08, floorY - h * 0.2, w * 0.46, h * 0.2);

      // Cellar Iron Gate (right)
      const gx = w * 0.68, gy = h * 0.22, gw = w * 0.2, gh = floorY - gy;
      ctx.fillStyle = '#060709';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = state.flags.cellar_unlocked ? '#6ec4d8' : '#734848';
      ctx.lineWidth = 3;
      ctx.strokeRect(gx, gy, gw, gh);
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(gx + (gw / 6) * i, gy);
        ctx.lineTo(gx + (gw / 6) * i, gy + gh);
        ctx.stroke();
      }
      this._drawGlow(ctx, w * 0.32, h * 0.12, w * 0.22, 'rgba(130, 180, 185, 0.15)');
    } else if (r === 'hallway2f') {
      // Deep corridor vanishing point
      ctx.strokeStyle = 'rgba(214,177,106,0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.34, h * 0.22, w * 0.32, h * 0.44);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(w * 0.34, h * 0.22);
      ctx.moveTo(w, 0); ctx.lineTo(w * 0.66, h * 0.22);
      ctx.moveTo(0, h); ctx.lineTo(w * 0.34, h * 0.66);
      ctx.moveTo(w, h); ctx.lineTo(w * 0.66, h * 0.66);
      ctx.stroke();

      // 3 Portraits along walls
      this._drawPortraitFrame(ctx, w * 0.1, h * 0.22, w * 0.14, h * 0.28, '#c89b44', '☀');
      this._drawPortraitFrame(ctx, w * 0.43, h * 0.25, w * 0.14, h * 0.26, '#d95368', '🔔 IX');
      this._drawPortraitFrame(ctx, w * 0.76, h * 0.22, w * 0.14, h * 0.28, '#77b8d9', '☽');

      this._drawGlow(ctx, w * 0.5, h * 0.45, w * 0.25 * flicker, 'rgba(140, 80, 180, 0.16)');
    } else if (r === 'study') {
      // Bookshelves (left)
      ctx.fillStyle = '#221712';
      ctx.fillRect(w * 0.05, h * 0.12, w * 0.28, floorY - h * 0.12);
      for (let row = 0; row < 5; row++) {
        const y = h * 0.16 + row * (h * 0.1);
        ctx.fillStyle = '#120b08';
        ctx.fillRect(w * 0.065, y, w * 0.25, h * 0.075);
        for (let b = 0; b < 11; b++) {
          ctx.fillStyle = ['#6e2b33', '#2e465c', '#5b4b2a', '#3d2a4d'][ (row + b) % 4 ];
          ctx.fillRect(w * 0.07 + b * (w * 0.021), y + 4, w * 0.017, h * 0.068);
        }
      }

      // Desk + Safe (center)
      ctx.fillStyle = '#2a1c14';
      ctx.fillRect(w * 0.38, floorY - h * 0.17, w * 0.26, h * 0.17);
      // Safe box
      ctx.fillStyle = state.flags.safe_opened ? '#1c2a22' : '#262932';
      ctx.strokeStyle = '#b4924c';
      ctx.lineWidth = 2;
      ctx.fillRect(w * 0.45, floorY - h * 0.29, w * 0.12, h * 0.12);
      ctx.strokeRect(w * 0.45, floorY - h * 0.29, w * 0.12, h * 0.12);
      ctx.beginPath();
      ctx.arc(w * 0.51, floorY - h * 0.23, 8, 0, Math.PI * 2);
      ctx.stroke();

      // Tall Cursed Mirror (right)
      const mx = w * 0.72, my = h * 0.14, mw = w * 0.18, mh = floorY - my;
      ctx.fillStyle = state.flags.mirror_purified ? '#1a2733' : '#160d1c';
      ctx.strokeStyle = '#c49f62';
      ctx.lineWidth = 4;
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeRect(mx, my, mw, mh);
      if (!state.flags.mirror_purified) {
        // Mirror woman ghostly eyes & reflection
        this._drawGlow(ctx, mx + mw * 0.5, my + mh * 0.42, mw * 0.75, 'rgba(170, 50, 95, 0.28)');
        ctx.fillStyle = 'rgba(20, 10, 26, 0.85)';
        ctx.beginPath();
        ctx.ellipse(mx + mw * 0.5, my + mh * 0.55, mw * 0.26, mh * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff6b86';
        const blink = Math.sin(t * 2.5) > -0.88 ? 1 : 0.1;
        ctx.beginPath();
        ctx.ellipse(mx + mw * 0.41, my + mh * 0.38, 4, 3 * blink, 0, 0, Math.PI * 2);
        ctx.ellipse(mx + mw * 0.59, my + mh * 0.38, 4, 3 * blink, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Cracked clear reflection
        ctx.strokeStyle = 'rgba(190, 235, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mx + mw * 0.2, my + mh * 0.2);
        ctx.lineTo(mx + mw * 0.5, my + mh * 0.5);
        ctx.lineTo(mx + mw * 0.8, my + mh * 0.75);
        ctx.moveTo(mx + mw * 0.5, my + mh * 0.5);
        ctx.lineTo(mx + mw * 0.78, my + mh * 0.24);
        ctx.stroke();
      }
    } else if (r === 'bedroom') {
      // Moonlit window
      this._drawStormWindow(ctx, w * 0.74, h * 0.14, w * 0.18, h * 0.4);

      // Canopy bed (left)
      ctx.fillStyle = '#2b1624';
      ctx.fillRect(w * 0.08, floorY - h * 0.22, w * 0.36, h * 0.22);
      ctx.strokeStyle = '#75533a';
      ctx.lineWidth = 4;
      ctx.strokeRect(w * 0.08, h * 0.16, w * 0.36, floorY - h * 0.16);
      // Curtains
      ctx.fillStyle = 'rgba(110, 32, 58, 0.5)';
      ctx.fillRect(w * 0.08, h * 0.16, w * 0.06, floorY - h * 0.16);
      ctx.fillRect(w * 0.38, h * 0.16, w * 0.06, floorY - h * 0.16);

      // Vanity & Music Box (center-right)
      ctx.fillStyle = '#271b1c';
      ctx.fillRect(w * 0.5, floorY - h * 0.19, w * 0.18, h * 0.19);
      ctx.fillStyle = '#b48d44';
      ctx.fillRect(w * 0.55, floorY - h * 0.25, w * 0.08, h * 0.06);
      if (state.flags.musicbox_played) {
        this._drawGlow(ctx, w * 0.59, floorY - h * 0.24, w * 0.16, 'rgba(255, 224, 140, 0.34)');
      }
    } else if (r === 'chapel') {
      // Gothic stained glass window (center)
      const sx = w * 0.38, sy = h * 0.08, sw = w * 0.24, sh = h * 0.46;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx + sw * 0.5, sy + sw * 0.5, sw * 0.5, Math.PI, 0);
      ctx.lineTo(sx + sw, sy + sh);
      ctx.lineTo(sx, sy + sh);
      ctx.closePath();
      const sg = ctx.createLinearGradient(sx, sy, sx, sy + sh);
      sg.addColorStop(0, '#4f8ee8');
      sg.addColorStop(0.5, '#9d68e8');
      sg.addColorStop(1, '#315499');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = '#d6b16a';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // 7 Moonbeams streaming onto floor (Visual clue for Moon = 7!)
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = 'rgba(130, 195, 255, 0.075)';
        const bx = sx + (sw / 7) * i;
        ctx.beginPath();
        ctx.moveTo(bx + 4, sy + sh);
        ctx.lineTo(bx + sw / 7 - 2, sy + sh);
        ctx.lineTo(bx + sw / 7 + 40, h);
        ctx.lineTo(bx + 20, h);
        ctx.closePath();
        ctx.fill();
      }

      // Holy Water Basin (left-center)
      ctx.fillStyle = '#3c404f';
      ctx.fillRect(w * 0.22, floorY - h * 0.16, w * 0.1, h * 0.16);
      this._drawGlow(ctx, w * 0.27, floorY - h * 0.18, w * 0.13, 'rgba(110, 220, 255, 0.34)');
      ctx.fillStyle = '#8ef0ff';
      ctx.beginPath();
      ctx.ellipse(w * 0.27, floorY - h * 0.16, w * 0.045, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Altar
      ctx.fillStyle = '#252030';
      ctx.fillRect(w * 0.4, floorY - h * 0.15, w * 0.2, h * 0.15);
    } else if (r === 'cellar') {
      // Stone arches
      ctx.strokeStyle = 'rgba(120, 110, 100, 0.22)';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(w * (0.2 + i * 0.3), floorY, w * 0.15, Math.PI, 0);
        ctx.stroke();
      }
      // Wine barrels
      [0.12, 0.24, 0.36].forEach((px) => {
        ctx.fillStyle = '#2e1d14';
        ctx.strokeStyle = '#5c4636';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(w * px, floorY - h * 0.1, w * 0.055, h * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      // Barricaded Sanctum door (right)
      const bx = w * 0.68, by = h * 0.24, bw = w * 0.2, bh = floorY - by;
      ctx.fillStyle = '#14080c';
      ctx.strokeStyle = '#734444';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      if (!state.flags.sanctum_opened) {
        ctx.strokeStyle = '#6c4932';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(bx - 10, by + bh * 0.3);
        ctx.lineTo(bx + bw + 10, by + bh * 0.5);
        ctx.moveTo(bx - 10, by + bh * 0.72);
        ctx.lineTo(bx + bw + 10, by + bh * 0.56);
        ctx.stroke();
      } else {
        this._drawGlow(ctx, bx + bw * 0.5, by + bh * 0.5, w * 0.14, 'rgba(220, 45, 75, 0.32)');
      }
    } else if (r === 'sanctum') {
      // Crimson Ritual Circle on floor
      ctx.save();
      ctx.strokeStyle = state.flags.curse_broken ? 'rgba(214,177,106,0.55)' : 'rgba(220, 45, 72, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, floorY + h * 0.12, w * 0.3, h * 0.1, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(w * 0.5, floorY + h * 0.12, w * 0.22, h * 0.068, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // The Giant Phantom Bell suspended from ceiling
      const sway = state.flags.curse_broken ? 0 : Math.sin(t * 1.8) * 10;
      const bellX = w * 0.5 + sway;
      const bellY = h * 0.28;
      ctx.strokeStyle = '#7c6b58';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(bellX, bellY - 30);
      ctx.stroke();

      const bellGlow = state.flags.curse_broken ? 'rgba(255, 224, 150, 0.35)' : 'rgba(225, 32, 68, 0.38)';
      this._drawGlow(ctx, bellX, bellY + 20, w * 0.34 * flicker, bellGlow);

      ctx.fillStyle = state.flags.curse_broken ? '#8f7b55' : '#2d1c26';
      ctx.strokeStyle = state.flags.curse_broken ? '#ffe4a3' : '#d6526a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bellX - 24, bellY - 26);
      ctx.quadraticCurveTo(bellX - 42, bellY + 28, bellX - 56, bellY + 58);
      ctx.lineTo(bellX + 56, bellY + 58);
      ctx.quadraticCurveTo(bellX + 42, bellY + 28, bellX + 24, bellY - 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawEntities(ctx, w, h, state) {
    const t = this.time;
    const floorY = h * 0.72;

    // Sebastian (Ghost Butler in Foyer)
    if (state.room === 'foyer') {
      const bx = w * 0.28, by = floorY - h * 0.22 + Math.sin(t * 2) * 5;
      ctx.save();
      ctx.globalAlpha = 0.72 + Math.sin(t * 3.1) * 0.1;
      this._drawGlow(ctx, bx, by, w * 0.12, 'rgba(110, 200, 230, 0.22)');
      // Coat silhouette
      ctx.fillStyle = '#182433';
      ctx.beginPath();
      ctx.moveTo(bx, by - 36);
      ctx.lineTo(bx - 24, by + 62);
      ctx.lineTo(bx + 24, by + 62);
      ctx.closePath();
      ctx.fill();
      // Head
      ctx.fillStyle = '#bcdbe6';
      ctx.beginPath();
      ctx.arc(bx, by - 46, 14, 0, Math.PI * 2);
      ctx.fill();
      // Monocle glint
      ctx.fillStyle = '#ffe599';
      ctx.beginPath();
      ctx.arc(bx + 5, by - 47, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Lilia (Girl in Parlor)
    if (state.room === 'parlor') {
      const lx = w * 0.26, ly = floorY - h * 0.15 + Math.sin(t * 1.6) * 2;
      ctx.save();
      this._drawGlow(ctx, lx, ly - 10, w * 0.11, state.flags.fireplace_lit ? 'rgba(255, 205, 145, 0.22)' : 'rgba(145, 165, 220, 0.18)');
      // Dress
      ctx.fillStyle = '#33243f';
      ctx.beginPath();
      ctx.moveTo(lx, ly - 24);
      ctx.lineTo(lx - 24, ly + 48);
      ctx.lineTo(lx + 24, ly + 48);
      ctx.closePath();
      ctx.fill();
      // Silver hair & face
      ctx.fillStyle = '#dad4e8';
      ctx.beginPath();
      ctx.arc(lx, ly - 35, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2e8df';
      ctx.beginPath();
      ctx.arc(lx, ly - 33, 10, 0, Math.PI * 2);
      ctx.fill();
      // Eyes
      ctx.fillStyle = '#7358a8';
      ctx.fillRect(lx - 5, ly - 34, 2.5, 2.5);
      ctx.fillRect(lx + 2.5, ly - 34, 2.5, 2.5);
      ctx.restore();
    }

    // Phantom Bell Lord in Sanctum (before curse is broken)
    if (state.room === 'sanctum' && !state.flags.curse_broken && state.hasItem('lantern_lit')) {
      const px = w * 0.5, py = h * 0.56 + Math.sin(t * 2.8) * 6;
      ctx.save();
      ctx.fillStyle = 'rgba(18, 4, 12, 0.85)';
      ctx.beginPath();
      ctx.ellipse(px, py, 36, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glowing crimson eyes
      ctx.fillStyle = '#ff3b5c';
      ctx.shadowColor = '#ff3b5c';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(px - 11, py - 14, 4, 0, Math.PI * 2);
      ctx.arc(px + 11, py - 14, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawEncounterPhantom(ctx, w, h, enc) {
    const t = this.time;
    const cx = w * 0.5 + Math.sin(t * 14) * 4;
    const cy = h * 0.44 + Math.cos(t * 9) * 5;
    ctx.save();
    this._drawGlow(ctx, cx, cy, w * 0.35, 'rgba(210, 20, 48, 0.38)');
    // Headless Knight broad armored silhouette
    ctx.fillStyle = '#0f0810';
    ctx.strokeStyle = 'rgba(255, 77, 99, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 30);
    ctx.lineTo(cx + 56, cy - 30);
    ctx.lineTo(cx + 38, cy + 95);
    ctx.lineTo(cx - 38, cy + 95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spectral flame where head should be
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 72, 102, 0.7)' : 'rgba(145, 75, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(
        cx + Math.sin(t * 8 + i) * 14,
        cy - 44 - i * 8,
        14 - i * 2,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  _drawStormWindow(ctx, x, y, ww, wh) {
    ctx.fillStyle = this.lightningAlpha > 0.1 ? '#6e84a8' : '#101829';
    ctx.fillRect(x, y, ww, wh);
    // Rain streaks
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.25)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const rx = x + ((i * 29 + this.time * 40) % ww);
      const ry = y + ((i * 41 + this.time * 160) % wh);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, Math.min(y + wh, ry + 14));
      ctx.stroke();
    }
    // Window bars
    ctx.strokeStyle = '#2d2326';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, ww, wh);
    ctx.beginPath();
    ctx.moveTo(x + ww * 0.5, y);
    ctx.lineTo(x + ww * 0.5, y + wh);
    ctx.moveTo(x, y + wh * 0.5);
    ctx.lineTo(x + ww, y + wh * 0.5);
    ctx.stroke();
  }

  _drawPortraitFrame(ctx, x, y, pw, ph, accent, label) {
    ctx.fillStyle = '#140f17';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.fillRect(x, y, pw, ph);
    ctx.strokeRect(x, y, pw, ph);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(x + pw * 0.5, y + ph * 0.42, pw * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = `bold ${Math.max(11, Math.round(pw * 0.16))}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + pw * 0.5, y + ph * 0.84);
  }

  _drawDarknessMask(ctx, w, h, hasLantern) {
    const t = this.time;
    const rad = hasLantern ? Math.min(w, h) * (0.46 + Math.sin(t * 8) * 0.015) : Math.min(w, h) * 0.12;
    const g = ctx.createRadialGradient(w * 0.5, h * 0.52, rad * 0.25, w * 0.5, h * 0.52, rad * 1.45);
    if (hasLantern) {
      g.addColorStop(0, 'rgba(255, 190, 95, 0.08)');
      g.addColorStop(0.65, 'rgba(8, 6, 10, 0.45)');
      g.addColorStop(1, 'rgba(3, 2, 5, 0.92)');
    } else {
      g.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
      g.addColorStop(1, 'rgba(2, 1, 4, 0.97)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (!hasLantern) {
      // Unseen eyes staring in pitch darkness
      ctx.fillStyle = 'rgba(255, 64, 88, 0.7)';
      ctx.beginPath();
      ctx.arc(w * 0.65, h * 0.44, 3, 0, Math.PI * 2);
      ctx.arc(w * 0.68, h * 0.44, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawParticles(ctx, w, h, state) {
    const isWarm = state.room === 'parlor' && state.flags.fireplace_lit;
    this.particles.forEach((p) => {
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;

      ctx.fillStyle = isWarm
        ? `rgba(255, 188, 98, ${p.a * 0.85})`
        : state.room === 'sanctum' && !state.flags.curse_broken
          ? `rgba(235, 65, 95, ${p.a * 0.7})`
          : `rgba(210, 200, 235, ${p.a * 0.5})`;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  _drawVignette(ctx, w, h, state) {
    const lowSan = Math.max(0, (55 - state.san) / 55);
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, lowSan > 0.2 ? `rgba(55, 4, 18, ${0.65 + lowSan * 0.28})` : 'rgba(3, 2, 6, 0.72)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    // Subtle SAN static scanlines
    if (lowSan > 0.15) {
      ctx.fillStyle = `rgba(180, 120, 255, ${lowSan * 0.06})`;
      for (let i = 0; i < 6; i++) {
        const y = ((this.time * 90 + i * 73) % h);
        ctx.fillRect(0, y, w, 2);
      }
    }
  }

  _drawGlow(ctx, x, y, radius, color) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ---------- Interactive Minimap Renderer ---------- */
  renderMinimap(state) {
    const { w, h, dpr } = this._resizeIfNeeded(this.miniCanvas);
    const ctx = this.miniCtx;
    ctx.clearRect(0, 0, w, h);

    const rooms = window.MANOR_DATA.rooms;
    const floorRooms = Object.values(rooms).filter((rm) => rm.floor === this.miniFloor);
    this.miniNodes = [];

    // Draw connections first
    ctx.strokeStyle = 'rgba(214, 177, 106, 0.35)';
    ctx.lineWidth = 2 * dpr;
    floorRooms.forEach((rm) => {
      rm.exits.forEach((ex) => {
        const target = rooms[ex.to];
        if (!target || target.floor !== this.miniFloor) return;
        ctx.beginPath();
        ctx.moveTo(rm.mapX * w, rm.mapY * h);
        ctx.lineTo(target.mapX * w, target.mapY * h);
        ctx.stroke();
      });
    });

    // Draw room boxes
    floorRooms.forEach((rm) => {
      const cx = rm.mapX * w;
      const cy = rm.mapY * h;
      const bw = 72 * dpr;
      const bh = 30 * dpr;
      const visited = state.visited.includes(rm.id);
      const isHere = state.room === rm.id;
      const isStalker = state.stalkerRoom === rm.id && state.flags.heard_stalker_room === rm.id;
      const isAdj = rooms[state.room].exits.some((e) => e.to === rm.id);

      this.miniNodes.push({
        id: rm.id,
        x: (cx - bw / 2) / dpr,
        y: (cy - bh / 2) / dpr,
        w: bw / dpr,
        h: bh / dpr,
      });

      ctx.fillStyle = isHere
        ? 'rgba(214, 177, 106, 0.3)'
        : visited
          ? 'rgba(34, 28, 48, 0.92)'
          : 'rgba(18, 15, 24, 0.65)';
      ctx.strokeStyle = isHere
        ? '#ffd98a'
        : isStalker
          ? '#ff4d63'
          : isAdj
            ? 'rgba(110, 196, 216, 0.7)'
            : 'rgba(164, 146, 180, 0.3)';
      ctx.lineWidth = (isHere ? 2 : 1.2) * dpr;

      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 5 * dpr);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isHere ? '#fff4d2' : visited ? '#ddd2e8' : '#7a708a';
      ctx.font = `bold ${10 * dpr}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(visited || isHere || isAdj ? rm.shortName : '？？？', cx, cy);

      if (isStalker) {
        ctx.fillStyle = '#ff4d63';
        ctx.beginPath();
        ctx.arc(cx + bw / 2 - 6 * dpr, cy - bh / 2 + 6 * dpr, 4 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  hitTestMinimap(clientX, clientY) {
    const rect = this.miniCanvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (const n of this.miniNodes) {
      if (x >= n.x && x <= n.x + n.w && y >= n.y && y <= n.y + n.h) {
        return n.id;
      }
    }
    return null;
  }
}

window.ManorRenderer = ManorRenderer;
