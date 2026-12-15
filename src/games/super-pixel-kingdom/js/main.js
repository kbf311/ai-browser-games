// Entry point: DOM overlays, keyboard & touch controls, world select UI

import { SuperPixelKingdomGame } from './game.js';
import { WORLD_NAMES } from './constants.js';

const canvas = document.getElementById('game-canvas');
const overlayTitle = document.getElementById('overlay-title');
const overlaySelect = document.getElementById('overlay-select');
const overlayPause = document.getElementById('overlay-pause');
const overlayGameOver = document.getElementById('overlay-gameover');
const overlayEnding = document.getElementById('overlay-ending');
const stageGrid = document.getElementById('stage-grid');
const titleStats = document.getElementById('title-stats');
const endingScore = document.getElementById('ending-score');
const btnMute = document.getElementById('btn-mute');
const btnPauseTop = document.getElementById('btn-pause-top');
const btnSelectTop = document.getElementById('btn-select-top');

let selectOpen = false;

function hideAllOverlays() {
  overlayTitle.classList.add('hidden');
  overlaySelect.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayGameOver.classList.add('hidden');
  overlayEnding.classList.add('hidden');
}

function renderStageGrid(game) {
  stageGrid.innerHTML = '';
  for (let w = 1; w <= 8; w++) {
    const row = document.createElement('div');
    row.className = 'world-row';

    const label = document.createElement('div');
    label.className = 'world-label';
    label.textContent = `W${w} ${WORLD_NAMES[w]}`;
    row.appendChild(label);

    const btns = document.createElement('div');
    btns.className = 'world-stages';
    for (let s = 1; s <= 4; s++) {
      const code = `${w}-${s}`;
      const cleared = game.clearedStages.has(code);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `stage-btn${s === 4 ? ' castle' : ''}${cleared ? ' cleared' : ''}`;
      b.innerHTML = `<span>${code}</span>${cleared ? '<em class="star">★</em>' : s === 4 ? '<em class="boss">♛</em>' : ''}`;
      b.addEventListener('click', () => {
        selectOpen = false;
        game.selectStage(w, s);
      });
      btns.appendChild(b);
    }
    row.appendChild(btns);
    stageGrid.appendChild(row);
  }
}

const uiHooks = {
  syncOverlay(game) {
    hideAllOverlays();
    if (selectOpen) {
      renderStageGrid(game);
      overlaySelect.classList.remove('hidden');
      return;
    }
    if (game.state === 'title') {
      titleStats.textContent = `HI-SCORE ${String(game.hiScore).padStart(6, '0')}  |  CLEARED ${game.clearedStages.size} / 32`;
      overlayTitle.classList.remove('hidden');
    } else if (game.state === 'paused') {
      overlayPause.classList.remove('hidden');
    } else if (game.state === 'gameover') {
      overlayGameOver.classList.remove('hidden');
    } else if (game.state === 'ending') {
      endingScore.textContent = `FINAL SCORE: ${String(game.score).padStart(6, '0')}  |  CLEARED ${game.clearedStages.size} / 32`;
      overlayEnding.classList.remove('hidden');
    }
  },
};

const game = new SuperPixelKingdomGame(canvas, uiHooks);
uiHooks.syncOverlay(game);
game.startLoop();

// Overlay buttons
document.getElementById('btn-start').addEventListener('click', () => {
  selectOpen = false;
  game.startNewGame(1, 1);
});

document.getElementById('btn-open-select').addEventListener('click', () => {
  selectOpen = true;
  uiHooks.syncOverlay(game);
});

document.getElementById('btn-close-select').addEventListener('click', () => {
  selectOpen = false;
  uiHooks.syncOverlay(game);
});

document.getElementById('btn-resume').addEventListener('click', () => {
  game.togglePause();
});

document.getElementById('btn-restart-stage').addEventListener('click', () => {
  game.selectStage(game.world, game.stage);
});

document.getElementById('btn-pause-select').addEventListener('click', () => {
  selectOpen = true;
  uiHooks.syncOverlay(game);
});

document.getElementById('btn-pause-title').addEventListener('click', () => {
  selectOpen = false;
  game.returnToTitle();
});

document.getElementById('btn-continue').addEventListener('click', () => {
  game.continueWorld();
});

document.getElementById('btn-gameover-title').addEventListener('click', () => {
  game.returnToTitle();
});

document.getElementById('btn-ending-title').addEventListener('click', () => {
  game.returnToTitle();
});

btnMute.addEventListener('click', () => {
  game.sound.unlock();
  const muted = game.sound.toggleMute();
  btnMute.textContent = muted ? '🔇 MUTE' : '🔊 SOUND';
});

btnPauseTop.addEventListener('click', () => {
  game.togglePause();
});

btnSelectTop.addEventListener('click', () => {
  if (game.state === 'playing') game.togglePause();
  selectOpen = true;
  uiHooks.syncOverlay(game);
});

// Keyboard mapping
const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowUp: 'up',
  KeyW: 'up',
  Space: 'jump',
  KeyZ: 'jump',
  KeyK: 'jump',
  ShiftLeft: 'run',
  ShiftRight: 'run',
  KeyX: 'run',
  KeyJ: 'run',
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (selectOpen) {
      selectOpen = false;
      uiHooks.syncOverlay(game);
    } else if (game.state === 'playing' || game.state === 'paused') {
      game.togglePause();
    }
    return;
  }
  if (e.code === 'Enter' && game.state === 'title' && !selectOpen) {
    game.startNewGame(1, 1);
    return;
  }
  const action = KEY_MAP[e.code];
  if (action) {
    e.preventDefault();
    game.setInput(action, true);
  }
});

window.addEventListener('keyup', (e) => {
  const action = KEY_MAP[e.code];
  if (action) {
    e.preventDefault();
    game.setInput(action, false);
  }
});

window.addEventListener('blur', () => {
  for (const k of ['left', 'right', 'up', 'down', 'jump', 'run']) {
    game.setInput(k, false);
  }
});

// Touch controls
document.querySelectorAll('[data-action]').forEach((btn) => {
  const action = btn.getAttribute('data-action');
  const down = (e) => {
    e.preventDefault();
    btn.classList.add('active');
    game.setInput(action, true);
  };
  const up = (e) => {
    e.preventDefault();
    btn.classList.remove('active');
    game.setInput(action, false);
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('pointerleave', up);
});
