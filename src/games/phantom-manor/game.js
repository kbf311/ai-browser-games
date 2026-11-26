/* =========================================================
   霧鐘館の怪異 — Core Command Adventure Engine
   ========================================================= */

(function () {
  const SAVE_KEY = 'phantom_manor_save_v1';
  const DATA = window.MANOR_DATA;

  const STALKER_PATROL = ['dining', 'kitchen', 'hallway2f', 'study', 'bedroom', 'cellar'];

  class PhantomManorGame {
    constructor() {
      this.audio = new window.ManorAudio();
      this.renderer = new window.ManorRenderer(
        document.getElementById('scene-canvas'),
        document.getElementById('minimap-canvas')
      );

      this.state = this.createInitialState();
      this.activeVerb = 'inspect';
      this.selectedItemId = null;
      this.useSubMode = null; // null | { itemId } | { combineFrom }
      this.customChoices = null; // [{ label, cls, onSelect }]

      // Typewriter queue
      this.msgQueue = [];
      this.currentMsg = null;
      this.typedLen = 0;
      this.typeTimer = null;
      this.toastTimer = null;

      // Safe dial state
      this.dialDigits = [0, 0, 0, 0];

      this.bindDOM();
      this.renderer.start(() => this.getRenderState());
      this.updateTitleButtons();
    }

    createInitialState() {
      return {
        room: 'foyer',
        visited: ['foyer'],
        hp: 100,
        san: 100,
        minutes: DATA.START_MINUTES,
        turns: 0,
        inventory: [], // [{ id, qty }]
        clues: [],     // [{ id, title, body }]
        log: [],       // [{ speaker, text }]
        flags: {
          fireplace_lit: false,
          fireplace_rests: 0,
          chapel_unlocked: false,
          cellar_unlocked: false,
          sanctum_opened: false,
          safe_opened: false,
          mirror_purified: false,
          musicbox_played: false,
          diary_read: false,
          lilia_promised: false,
          curse_broken: false,
          seal_moon: false,
          seal_sun: false,
          seal_star: false,
          heard_stalker_room: null,
          // One-time loot flags
          got_matches: false,
          got_chandelier_sedative: false,
          got_brass_key: false,
          got_table_items: false,
          got_cabinet_items: false,
          got_kitchen_bandage: false,
          got_wine_rack: false,
          got_vanity_sedative: false,
          got_chapel_pray: false,
          got_crowbar: false,
          got_locket: false,
          got_star_crest: false,
        },
        stalkerRoom: 'hallway2f',
        stalkerCooldown: 6,
        encounter: null,
        ended: false,
      };
    }

    getRenderState() {
      return {
        room: this.state.room,
        visited: this.state.visited,
        hp: this.state.hp,
        san: this.state.san,
        flags: this.state.flags,
        stalkerRoom: this.state.stalkerRoom,
        encounter: this.state.encounter,
        hasItem: (id) => this.hasItem(id),
      };
    }

    /* ---------- DOM Binding ---------- */
    bindDOM() {
      this.el = {
        appShell: document.getElementById('app-shell'),
        titleScreen: document.getElementById('title-screen'),
        endingScreen: document.getElementById('ending-screen'),
        btnNewGame: document.getElementById('btn-new-game'),
        btnContinue: document.getElementById('btn-continue'),
        btnMute: document.getElementById('btn-mute'),
        volSlider: document.getElementById('vol-slider'),
        btnSave: document.getElementById('btn-save'),
        btnLoad: document.getElementById('btn-load'),
        btnLog: document.getElementById('btn-log'),
        hpBar: document.getElementById('hp-bar'),
        hpNum: document.getElementById('hp-num'),
        sanBar: document.getElementById('san-bar'),
        sanNum: document.getElementById('san-num'),
        clockPill: document.getElementById('clock-pill'),
        clockText: document.getElementById('clock-text'),
        crestMoon: document.getElementById('crest-moon'),
        crestSun: document.getElementById('crest-sun'),
        crestStar: document.getElementById('crest-star'),
        roomFloorTag: document.getElementById('room-floor-tag'),
        roomNameText: document.getElementById('room-name-text'),
        threatBadge: document.getElementById('threat-badge'),
        safeBadge: document.getElementById('safe-badge'),
        encounterOverlay: document.getElementById('encounter-overlay'),
        encounterTitle: document.getElementById('encounter-title'),
        encounterDesc: document.getElementById('encounter-desc'),
        encounterActions: document.getElementById('encounter-actions'),
        messageBox: document.getElementById('message-box'),
        speakerTag: document.getElementById('speaker-tag'),
        messageText: document.getElementById('message-text'),
        nextCaret: document.getElementById('next-caret'),
        targetTitle: document.getElementById('target-title'),
        targetList: document.getElementById('target-list'),
        invList: document.getElementById('inv-list'),
        invDesc: document.getElementById('inv-desc'),
        btnInvUse: document.getElementById('btn-inv-use'),
        btnInvCombine: document.getElementById('btn-inv-combine'),
        minimapCanvas: document.getElementById('minimap-canvas'),
        toast: document.getElementById('toast'),
        // Modals
        memoModal: document.getElementById('memo-modal'),
        memoList: document.getElementById('memo-list'),
        logModal: document.getElementById('log-modal'),
        logList: document.getElementById('log-list'),
        safeModal: document.getElementById('safe-modal'),
        safeMsg: document.getElementById('safe-msg'),
        btnSafeSubmit: document.getElementById('btn-safe-submit'),
        // Ending
        endingTag: document.getElementById('ending-tag'),
        endingTitle: document.getElementById('ending-title'),
        endingText: document.getElementById('ending-text'),
        endingStats: document.getElementById('ending-stats'),
        btnEndRetry: document.getElementById('btn-end-retry'),
        btnEndLoad: document.getElementById('btn-end-load'),
      };

      // Title Buttons
      this.el.btnNewGame.addEventListener('click', () => {
        this.audio.init();
        this.audio.playSFX('door');
        this.startNewGame();
      });

      this.el.btnContinue.addEventListener('click', () => {
        this.audio.init();
        this.audio.playSFX('click');
        if (this.loadGame()) {
          this.el.titleScreen.classList.add('hidden');
        }
      });

      // Top Controls
      this.el.btnMute.addEventListener('click', () => {
        const muted = this.audio.toggleMute();
        this.el.btnMute.textContent = muted ? '🔇 OFF' : '🔊 ON';
      });

      this.el.volSlider.addEventListener('input', (e) => {
        this.audio.setVolume(Number(e.target.value) / 100);
      });

      this.el.btnSave.addEventListener('click', () => {
        this.audio.playSFX('click');
        this.saveGame();
      });

      this.el.btnLoad.addEventListener('click', () => {
        this.audio.playSFX('click');
        this.loadGame();
      });

      this.el.btnLog.addEventListener('click', () => {
        this.audio.playSFX('click');
        this.openLogModal();
      });

      // Verbs
      document.querySelectorAll('.verb-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.state.ended || this.state.encounter) return;
          this.audio.playSFX('click');
          const verb = btn.dataset.verb;
          this.customChoices = null;
          this.useSubMode = null;

          if (verb === 'memo') {
            this.openMemoModal();
            return;
          }
          if (verb === 'listen') {
            this.performListen();
            return;
          }
          this.activeVerb = verb;
          this.renderCommands();
        });
      });

      // Inventory side actions
      this.el.btnInvUse.addEventListener('click', () => {
        if (!this.selectedItemId || this.state.ended || this.state.encounter) return;
        this.audio.playSFX('click');
        this.customChoices = null;
        this.activeVerb = 'use';
        this.useSubMode = { itemId: this.selectedItemId };
        this.renderCommands();
      });

      this.el.btnInvCombine.addEventListener('click', () => {
        if (!this.selectedItemId || this.state.ended || this.state.encounter) return;
        this.audio.playSFX('click');
        this.customChoices = null;
        this.activeVerb = 'use';
        this.useSubMode = { combineFrom: this.selectedItemId };
        this.renderCommands();
      });

      // Message box advance
      this.el.messageBox.addEventListener('click', () => this.advanceMessage());

      // Floor tabs on minimap
      document.querySelectorAll('.floor-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          this.audio.playSFX('click');
          this.setFloorTab(tab.dataset.floor);
        });
      });

      // Minimap click-to-move
      this.el.minimapCanvas.addEventListener('click', (e) => {
        if (this.state.ended || this.state.encounter) return;
        const roomId = this.renderer.hitTestMinimap(e.clientX, e.clientY);
        if (!roomId || roomId === this.state.room) return;
        const cur = DATA.rooms[this.state.room];
        const exit = cur.exits.find((ex) => ex.to === roomId);
        if (exit) {
          this.attemptMove(exit);
        } else {
          this.showToast('隣接する部屋のみ直接移動できます');
        }
      });

      // Modal close buttons
      document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playSFX('click');
          document.getElementById(btn.dataset.closeModal).classList.add('hidden');
        });
      });

      // Safe dial controls
      document.querySelectorAll('.dial-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playSFX('click');
          const idx = Number(btn.dataset.dial);
          const dir = Number(btn.dataset.dir);
          this.dialDigits[idx] = (this.dialDigits[idx] + dir + 10) % 10;
          document.getElementById(`dial-val-${idx}`).textContent = this.dialDigits[idx];
          this.el.safeMsg.textContent = '';
        });
      });

      this.el.btnSafeSubmit.addEventListener('click', () => this.submitSafeCode());

      // Ending buttons
      this.el.btnEndRetry.addEventListener('click', () => {
        this.audio.playSFX('click');
        this.el.endingScreen.classList.add('hidden');
        this.startNewGame();
      });

      this.el.btnEndLoad.addEventListener('click', () => {
        this.audio.playSFX('click');
        if (this.loadGame()) {
          this.el.endingScreen.classList.add('hidden');
        }
      });

      // Keyboard shortcuts
      window.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          if (!this.el.titleScreen.classList.contains('hidden')) return;
          if (!this.el.safeModal.classList.contains('hidden')) return;
          if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
          e.preventDefault();
          this.advanceMessage();
        } else if (e.key.toLowerCase() === 'm') {
          const muted = this.audio.toggleMute();
          this.el.btnMute.textContent = muted ? '🔇 OFF' : '🔊 ON';
        }
      });
    }

    /* ---------- Lifecycle & Save/Load ---------- */
    startNewGame() {
      this.state = this.createInitialState();
      this.activeVerb = 'inspect';
      this.selectedItemId = null;
      this.useSubMode = null;
      this.customChoices = null;
      this.el.titleScreen.classList.add('hidden');
      this.el.endingScreen.classList.add('hidden');
      this.el.encounterOverlay.classList.add('hidden');

      this.setFloorTab('1F');
      this.audio.playBGM('manor');
      this.audio.playSFX('thunder');
      this.renderer.triggerLightning();

      this.addClue(
        'objective',
        '脱出の条件',
        '霧鐘館の正面扉は「月・太陽・星」の三つの紋章で封印されている。\n午前4:00の鐘が鳴る前に三つの紋章を集め、正面扉にはめて脱出せよ。'
      );

      this.queueMessages([
        {
          speaker: 'ナレーション',
          text: '嵐の山道で車が故障し、霧に包まれた古い洋館「霧鐘館」へと駆け込んだ。\nだが直後、背後で正面の重扉がひとりでに閉ざされ、金属の唸りと共に三つの紋章穴が浮かび上がる。',
        },
        {
          speaker: 'ナレーション',
          text: 'ホールの片隅で、透き通った姿の老執事が静かにこちらを見つめている。\nまずは「話す」や「調べる」コマンドで周囲の情報を集めよう。',
        },
      ]);

      this.updateAllUI();
    }

    saveGame() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
        this.showToast('現在の進行状況をセーブしました');
        this.updateTitleButtons();
      } catch {
        this.showToast('セーブに失敗しました');
      }
    }

    loadGame() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) {
          this.showToast('セーブデータが見つかりません');
          return false;
        }
        const parsed = JSON.parse(raw);
        this.state = Object.assign(this.createInitialState(), parsed);
        this.state.flags = Object.assign(this.createInitialState().flags, parsed.flags || {});
        this.state.encounter = null;
        this.state.ended = false;
        this.activeVerb = 'inspect';
        this.useSubMode = null;
        this.customChoices = null;
        this.el.encounterOverlay.classList.add('hidden');

        const rm = DATA.rooms[this.state.room];
        this.setFloorTab(rm.floor);
        this.syncRoomBGM();
        this.updateAllUI();
        this.queueMessages([{ speaker: 'システム', text: `セーブデータをロードしました。（現在地：${rm.name}）` }]);
        this.showToast('セーブデータをロードしました');
        return true;
      } catch {
        this.showToast('ロードに失敗しました');
        return false;
      }
    }

    updateTitleButtons() {
      const hasSave = !!localStorage.getItem(SAVE_KEY);
      this.el.btnContinue.disabled = !hasSave;
      this.el.btnEndLoad.disabled = !hasSave;
    }

    /* ---------- Messaging & Log ---------- */
    queueMessages(list) {
      this.msgQueue.push(...list);
      if (!this.currentMsg) {
        this.showNextMessage();
      }
    }

    showNextMessage() {
      if (this.msgQueue.length === 0) {
        this.currentMsg = null;
        this.el.nextCaret.classList.add('hidden');
        return;
      }
      this.currentMsg = this.msgQueue.shift();
      this.typedLen = 0;

      // Record to backlog
      this.state.log.push({
        speaker: this.currentMsg.speaker || '',
        text: this.currentMsg.text,
      });
      if (this.state.log.length > 80) this.state.log.shift();

      // Speaker tag styling
      const sp = this.currentMsg.speaker || '';
      this.el.speakerTag.textContent = sp || '探索';
      this.el.speakerTag.className = 'speaker-tag';
      if (this.currentMsg.tone === 'ghost') this.el.speakerTag.classList.add('ghost');
      if (this.currentMsg.tone === 'danger') this.el.speakerTag.classList.add('danger');

      if (this.typeTimer) clearInterval(this.typeTimer);
      this.el.messageText.textContent = '';
      this.el.nextCaret.classList.add('hidden');

      const full = this.currentMsg.text;
      this.typeTimer = setInterval(() => {
        this.typedLen += 2;
        if (this.typedLen >= full.length) {
          this.el.messageText.textContent = full;
          clearInterval(this.typeTimer);
          this.typeTimer = null;
          if (this.msgQueue.length > 0) {
            this.el.nextCaret.classList.remove('hidden');
          }
        } else {
          this.el.messageText.textContent = full.slice(0, this.typedLen);
        }
      }, 16);
    }

    advanceMessage() {
      if (!this.currentMsg) return;
      if (this.typeTimer) {
        clearInterval(this.typeTimer);
        this.typeTimer = null;
        this.el.messageText.textContent = this.currentMsg.text;
        if (this.msgQueue.length > 0) {
          this.el.nextCaret.classList.remove('hidden');
        }
        return;
      }
      if (this.msgQueue.length > 0) {
        this.audio.playSFX('click');
        this.showNextMessage();
      }
    }

    say(text, speaker = '探索', tone = '') {
      this.msgQueue = [];
      this.currentMsg = null;
      this.queueMessages([{ speaker, text, tone }]);
    }

    showToast(msg) {
      this.el.toast.textContent = msg;
      this.el.toast.classList.add('show');
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => this.el.toast.classList.remove('show'), 2600);
    }

    /* ---------- Stats, Time, Clues, Items ---------- */
    hasItem(id) {
      return this.state.inventory.some((it) => it.id === id && it.qty > 0);
    }

    addItem(id, qty = 1) {
      const existing = this.state.inventory.find((it) => it.id === id);
      if (existing) {
        existing.qty += qty;
      } else {
        this.state.inventory.push({ id, qty });
      }
      this.audio.playSFX('item');
      const def = DATA.items[id];
      if (def) this.showToast(`入手：${def.icon} ${def.name}`);
      this.renderInventory();
    }

    removeItem(id, qty = 1) {
      const idx = this.state.inventory.findIndex((it) => it.id === id);
      if (idx === -1) return;
      this.state.inventory[idx].qty -= qty;
      if (this.state.inventory[idx].qty <= 0) {
        this.state.inventory.splice(idx, 1);
        if (this.selectedItemId === id) this.selectedItemId = null;
      }
      this.renderInventory();
    }

    addClue(id, title, body) {
      if (this.state.clues.some((c) => c.id === id)) return false;
      this.state.clues.push({ id, title, body });
      this.showToast(`メモ追加：${title}`);
      return true;
    }

    modifyStats(dHp, dSan, silent = false) {
      this.state.hp = Math.max(0, Math.min(100, this.state.hp + dHp));
      this.state.san = Math.max(0, Math.min(100, this.state.san + dSan));

      if (!silent) {
        if (dHp < 0) {
          this.audio.playSFX('damage');
          this.renderer.triggerFlash('rgba(220, 28, 52, ALPHA)', 0.65);
          this.shakeScreen();
        } else if (dSan < 0) {
          this.audio.playSFX('whisper');
          this.renderer.triggerFlash('rgba(128, 60, 210, ALPHA)', 0.45);
        } else if (dHp > 0 || dSan > 0) {
          this.renderer.triggerFlash('rgba(235, 200, 120, ALPHA)', 0.32);
        }
      }

      this.updateHeaderUI();
      if (this.state.hp <= 0) {
        this.triggerEnding('bad_hp');
        return true;
      }
      if (this.state.san <= 0) {
        this.triggerEnding('bad_san');
        return true;
      }
      return false;
    }

    advanceTurn(mins = 2, allowStalker = true) {
      if (this.state.ended) return true;
      this.state.turns += 1;
      this.state.minutes += mins;
      this.state.flags.heard_stalker_room = null;

      if (this.state.minutes >= DATA.LIMIT_MINUTES) {
        this.audio.playSFX('bell');
        this.triggerEnding('bad_time');
        return true;
      }

      // Darkness SAN drain in cellar/sanctum without lit lantern
      if ((this.state.room === 'cellar' || this.state.room === 'sanctum') && !this.hasItem('lantern_lit')) {
        if (this.modifyStats(0, -10)) return true;
      }

      // Stalker AI patrol
      if (allowStalker && !this.state.flags.curse_broken) {
        if (this.state.stalkerCooldown > 0) {
          this.state.stalkerCooldown -= 1;
        } else {
          this.moveStalker();
          if (this.state.stalkerRoom === this.state.room && !this.isSafeRoom(this.state.room)) {
            this.triggerStalkerEncounter('廊下の闇から、重い鉄鎧の足音が迫る――！\n首のない騎士が剣を引きずりながら、あなたの目の前に立ち塞がった！');
            return true;
          }
        }
      }

      this.updateHeaderUI();
      return false;
    }

    isSafeRoom(roomId) {
      if (roomId === 'foyer' || roomId === 'chapel') return true;
      if (roomId === 'parlor' && this.state.flags.fireplace_lit) return true;
      return false;
    }

    moveStalker() {
      // Move stalker to an adjacent or patrol room
      const cur = DATA.rooms[this.state.stalkerRoom];
      const candidates = cur.exits
        .map((e) => e.to)
        .filter((id) => STALKER_PATROL.includes(id));

      if (candidates.length > 0 && Math.random() < 0.72) {
        this.state.stalkerRoom = candidates[Math.floor(Math.random() * candidates.length)];
      } else {
        this.state.stalkerRoom = STALKER_PATROL[Math.floor(Math.random() * STALKER_PATROL.length)];
      }
    }

    shakeScreen() {
      this.el.appShell.classList.remove('shake');
      void this.el.appShell.offsetWidth;
      this.el.appShell.classList.add('shake');
    }

    syncRoomBGM() {
      if (this.state.ended) return;
      if (this.state.encounter) {
        this.audio.playBGM('danger');
        return;
      }
      if (this.state.room === 'parlor' && this.state.flags.fireplace_lit) {
        this.audio.playBGM('safe');
        return;
      }
      const rm = DATA.rooms[this.state.room];
      this.audio.playBGM(rm.bgm || 'manor');
    }

    /* ---------- Movement ---------- */
    attemptMove(exit) {
      if (exit.lockFlag && !this.state.flags[exit.lockFlag]) {
        this.audio.playSFX('locked');
        this.say(exit.lockMsg, '扉は閉ざされている');
        return;
      }

      this.audio.playSFX('step');
      this.state.room = exit.to;
      if (!this.state.visited.includes(exit.to)) {
        this.state.visited.push(exit.to);
      }

      const rm = DATA.rooms[exit.to];
      this.setFloorTab(rm.floor);
      this.customChoices = null;
      this.useSubMode = null;

      let text = rm.intro;
      if ((exit.to === 'cellar' || exit.to === 'sanctum') && !this.hasItem('lantern_lit')) {
        text += '\n\n【警告】一寸先も見えぬ漆黒の闇だ！ ランタンに火を灯さないと探索できず、正気度が削られていく……！';
      } else if (exit.to === 'parlor' && this.state.flags.fireplace_lit) {
        text = '暖炉の炎がパチパチと音を立てて部屋を照らしている。ここだけは怪異も近づけない安全地帯のようだ。';
      }

      this.say(text, rm.name);
      this.syncRoomBGM();
      this.updateAllUI();

      // Check stalker collision on entry
      if (!this.state.flags.curse_broken && this.state.stalkerCooldown <= 0 && this.state.stalkerRoom === exit.to && !this.isSafeRoom(exit.to)) {
        this.triggerStalkerEncounter('部屋へ踏み込んだ瞬間、凍てつく殺気が背筋を貫いた！\nそこには徘徊する怪異「首なし騎士」が待ち構えていた！');
        return;
      }

      this.advanceTurn(2, true);
      this.updateAllUI();
    }

    /* ---------- Listen Command ---------- */
    performListen() {
      const rm = DATA.rooms[this.state.room];
      const adjIds = rm.exits.map((e) => e.to);
      const stalkerNear = !this.state.flags.curse_broken && adjIds.includes(this.state.stalkerRoom);

      if (stalkerNear) {
        this.audio.playSFX('heartbeat');
        this.state.flags.heard_stalker_room = this.state.stalkerRoom;
        const sRoom = DATA.rooms[this.state.stalkerRoom];
        this.say(
          `息を殺して耳を澄ます……。\nガシャリ、ガシャリ……重い鎧を引きずる音が「${sRoom.name}」の方向から響いている！\n今そちらへ入れば確実に鉢合わせするだろう。（ミニマップに気配を記録）`,
          '聞き耳',
          'danger'
        );
      } else {
        this.audio.playSFX('whisper');
        const ambientHints = {
          foyer: '正面扉の向こうから激しい雨音と雷鳴が響く。2階の方から微かに金属の軋む気配がする……。',
          parlor: this.state.flags.fireplace_lit
            ? '暖炉のパチパチという音に混じり、リリアの小さな吐息が聞こえる。今は安全だ。'
            : '冷たい風が煙突を鳴らしている。暖炉に火を灯せば安心できそうだ。',
          dining: '北の厨房の奥、さらに地下の方角から、低く重い鐘の残響が伝わってくる……。',
          kitchen: '鉄扉の向こうから湿った冷気と、水滴の落ちる音が規則正しく響いている。',
          hallway2f: '廊下のどこかで、誰かがすすり泣くような声と、鏡を叩くような乾いた音が聞こえる。',
          study: this.state.flags.mirror_purified
            ? '書斎は静まり返っている。ただ古書の匂いだけが漂う。'
            : '姿見の方角から「……こっちを見て……」と女の囁きが聞こえ、背筋が凍った。',
          bedroom: this.state.flags.musicbox_played
            ? 'オルゴールの優しい余韻が、まだ部屋の隅に残っている気がする。'
            : 'どこからか、壊れたオルゴールが鳴りたがっているような微かな歯車の音がする。',
          chapel: '聖水盤の水面が静かに波紋を広げている。ここには怪異の気配が一切ない。',
          cellar: '奥の封鎖された扉の向こうから、心臓の鼓動のように重い「ゴォン……」という振動が響いている。',
          sanctum: this.state.flags.curse_broken
            ? '不気味な唸りは消え去り、澄んだ静寂が地下室を満たしている。'
            : '霧鐘がひとりでに揺れ、無数の怨嗟の声が渦を巻いている……！',
        };
        this.say(ambientHints[this.state.room] || '周囲には不気味な静寂が広がっている。', '聞き耳');
      }

      this.advanceTurn(1, false);
      this.updateAllUI();
    }

    /* ---------- Inspect Objects ---------- */
    inspectObject(objId) {
      const f = this.state.flags;

      // Dark cellar / sanctum guard
      if ((this.state.room === 'cellar' || this.state.room === 'sanctum') && !this.hasItem('lantern_lit')) {
        this.audio.playSFX('whisper');
        this.say('真っ暗で何も見えない！ 冷たい何かに足首を掴まれた気がして慌てて飛び退いた……。\n「消えたオイルランタン」と「古びたマッチ」を組み合わせて灯りを用意しよう。', '暗闇', 'danger');
        this.modifyStats(0, -8);
        this.advanceTurn(1, false);
        return;
      }

      switch (objId) {
        /* --- FOYER --- */
        case 'front_door': {
          const count = [f.seal_moon, f.seal_sun, f.seal_star].filter(Boolean).length;
          if (count === 3) {
            this.finishEscape();
            return;
          }
          const missing = [];
          if (!f.seal_moon) missing.push('☽ 月');
          if (!f.seal_sun) missing.push('☀ 太陽');
          if (!f.seal_star) missing.push('★ 星');
          this.say(
            `重厚な正面扉は呪いの封印で開かない。\nはめ込まれた紋章：${count} / 3（残り：${missing.join('・')}）\n紋章を手に入れたら「使う」コマンドで扉にはめ込もう。`,
            '正面の封印扉'
          );
          break;
        }
        case 'clock': {
          this.audio.playSFX('click');
          this.addClue('clue_star', '暗号の手がかり【星】', '玄関ホールの振り子時計の裏板に刻まれていた文字：\n「双子の【星】は 2 つ、夜の空に瞬く」 → 星 ＝ 2');
          this.say(
            '巨大な振り子時計。針は午前3時でぴたりと止まっている。\n側面を覗き込むと、裏板に小さく詩が刻まれていた――\n『双子の【星】は 2 つ、夜の空に瞬く』\n何かの暗号の手がかりになりそうだ。メモに書き留めた。',
            '古い振り子時計'
          );
          break;
        }
        case 'chandelier': {
          if (!f.got_chandelier_sedative) {
            f.got_chandelier_sedative = true;
            this.addItem('sedative', 1);
            this.say('落下したシャンデリアの破片の下に、割れずに残った小瓶を見つけた！\n「ラベンダーの鎮静薬」を手に入れた。', '壊れたシャンデリア');
          } else {
            this.say('砕けたクリスタルが散らばっている。もう使えそうなものはない。', '壊れたシャンデリア');
          }
          break;
        }

        /* --- PARLOR --- */
        case 'fireplace': {
          if (!f.fireplace_lit) {
            this.say('冷え切った大きな暖炉。乾いた薪が組まれているが火がついていない。\n「古びたマッチ」を使えば火を灯せそうだ。', '大きな暖炉');
          } else if (!f.got_brass_key) {
            f.got_brass_key = true;
            this.addItem('brass_key', 1);
            this.say('暖かい炎の傍ら、灰の奥に光るものを見つけた！\n「真鍮の小さな鍵」を手に入れた。', '大きな暖炉');
          } else if (f.fireplace_rests < 3) {
            f.fireplace_rests += 1;
            this.audio.playSFX('fire');
            this.modifyStats(18, 25);
            this.say(`暖炉の火に当たり、凍えた体と心を休めた。（HP+18 / SAN+25、残り休憩可能回数：${3 - f.fireplace_rests}回）`, '安全地帯の暖炉');
          } else {
            this.say('暖炉の炎が穏やかに揺れている。もう十分に休んだ、先を急ごう。', '大きな暖炉');
          }
          break;
        }
        case 'gramophone': {
          this.audio.playSFX('whisper');
          this.addClue('clue_gramophone', '蓄音機の録音', 'ノイズ混じりの声：\n「霧鐘の呪いを断つには、銀の祈りを捧げよ……」');
          this.say('ハンドルを回すと、錆びた針がノイズ混じりの声を再生した。\n『……霧鐘の呪いを断つには……銀の祈りを……清らかな水で……』\nそれきり蓄音機は止まった。', '古い蓄音機', 'ghost');
          break;
        }
        case 'blood_note': {
          this.addClue('clue_salt', '壁の血文字', '「首なし騎士が徘徊している時は『聞き耳』で気配を辿れ。\n聖水で清めた塩（聖塩）があれば、奴を一時的に撃退できる。」');
          this.say('壁紙に乾いた血文字が殴り書きされている。\n『廊下の騎士に気をつけろ。聞き耳を立てて気配を探れ。清めた塩があれば奴を退けられる』\nメモに書き留めた。', '壁の血文字', 'danger');
          break;
        }

        /* --- DINING --- */
        case 'banquet_table': {
          if (!f.got_table_items) {
            f.got_table_items = true;
            this.addItem('table_salt', 1);
            this.addItem('herb_tea', 1);
            this.say('晩餐テーブルの上を調べ、まだ封の切られていない「食卓塩」と「ハーブティーの小瓶」を手に入れた！', '晩餐テーブル');
          } else {
            this.say('埃をかぶった銀皿が並んでいるだけだ。', '晩餐テーブル');
          }
          break;
        }
        case 'silver_cabinet': {
          if (!f.got_cabinet_items) {
            this.audio.playSFX('locked');
            this.say('精巧な彫刻の施された銀の食器棚。小さな真鍮の錠前がかかっている。\n「真鍮の小さな鍵」があれば開けられそうだ。', '銀の食器棚');
          } else {
            this.say('開かれた食器棚の中は空だ。', '銀の食器棚');
          }
          break;
        }
        case 'sun_painting': {
          this.addClue('clue_sun', '暗号の手がかり【太陽】', '大食堂の絵画『太陽の領主』：\n燃える【太陽】の下、領主の前には 4 つの黄金の聖杯が並ぶ → 太陽 ＝ 4');
          this.say('威厳ある領主の肖像画『太陽の領主』。\nよく見ると、燃える【太陽】の紋章の下に、黄金の聖杯がちょうど「4 つ」描かれている。\n額縁のプレートにも『太陽は四つの杯を満たす』とある。メモに記録した。', '絵画『太陽の領主』');
          break;
        }

        /* --- KITCHEN --- */
        case 'counter': {
          if (!f.got_kitchen_bandage) {
            f.got_kitchen_bandage = true;
            this.addItem('bandage', 1);
            this.say('調理台の引き出しから「清潔な救急包帯」を見つけた！ 怪我をした時に使えそうだ。', '調理台と戸棚');
          } else {
            this.say('錆びた包丁と空の瓶があるだけだ。', '調理台と戸棚');
          }
          break;
        }
        case 'wine_rack': {
          if (!f.got_wine_rack) {
            f.got_wine_rack = true;
            this.audio.playSFX('scare');
            this.addItem('table_salt', 1);
            this.addClue('clue_holy', '厨房のメモ', '「礼拝堂の聖水盤の水は尽きることがない。\n塩や銀製品を清めるだけでなく、書斎の姿見に巣食う怪異も祓えるという。」');
            this.say(
              '棚の奥に手を伸ばした瞬間――暗がりから青白い無数の手が腕を掴んだ！\n必死に振り払い、奥に隠されていた「食卓塩」とメモを掴み取った！（HP-10 / SAN-10）',
              '暗いワイン棚',
              'danger'
            );
            this.modifyStats(-10, -10);
          } else {
            this.say('もう二度とあの暗がりに手を突っ込みたくはない……。', '暗いワイン棚');
          }
          break;
        }
        case 'cellar_door': {
          if (f.cellar_unlocked) {
            this.say('地下室への鉄扉は開いている。「移動」から地下ワインセラーへ降りられる。', '地下室への鉄扉');
          } else {
            this.audio.playSFX('locked');
            this.say('重い鉄扉が地下への階段を塞いでいる。「地下室の鍵」が必要だ。', '地下室への鉄扉');
          }
          break;
        }

        /* --- HALLWAY 2F --- */
        case 'portraits': {
          this.addClue('clue_bell', '暗号の手がかり【鐘】', '2F大廊下の肖像画『鐘守の少年』：\n「【鐘】は九度（9）鳴り響き、霧が館を覆った」 → 鐘 ＝ 9');
          this.say(
            '三枚の肖像画が並んでいる。中央の『鐘守の少年』の目が、こちらをじっと追ってくる気がする……。\n額縁の裏をそっと探ると銘板があった：\n『【鐘】は九度（9）鳴り響き、霧が館を覆った』\nメモに書き留めた。',
            '三枚の肖像画'
          );
          break;
        }
        case 'chapel_door': {
          if (f.chapel_unlocked) {
            this.say('礼拝堂の重扉は開かれている。「移動」から中へ入れる。', '礼拝堂の重扉');
          } else {
            this.audio.playSFX('locked');
            this.say('十字架の装飾がある重い扉。固く施錠されており、「礼拝堂の鍵」が必要だ。', '礼拝堂の重扉');
          }
          break;
        }
        case 'storm_window': {
          this.audio.playSFX('thunder');
          this.renderer.triggerLightning();
          this.say('激しい稲妻が中庭を照らし出した！ 濡れた石畳の上に、何十もの人影がこちらを見上げて立っていた――次の閃光ではもう消えていた。（SAN-6）', '廊下の窓', 'danger');
          this.modifyStats(0, -6);
          break;
        }

        /* --- STUDY --- */
        case 'master_desk': {
          const added = this.addClue(
            'clue_safe_order',
            '書斎の暗号メモ',
            '主人の手記：「金庫の4桁の番号は、館に散らばる四つの象徴の数を\n【月 → 鐘 → 太陽 → 星】の順に並べること。」'
          );
          this.say(
            added
              ? '執務机の引き出しから、主人の筆跡で書かれたメモを見つけた！\n『金庫の番号は【月・鐘・太陽・星】の順に刻まれた四つの数』\n館の各所でそれぞれの数字を探せば金庫が開けられそうだ！'
              : '机の上には『金庫の番号は【月・鐘・太陽・星】の順』と書かれたメモが置かれている。',
            '主人の机'
          );
          break;
        }
        case 'safe_box': {
          if (f.safe_opened) {
            this.say('暗号金庫はすでに開いており、中身はすべて回収した。', '4桁の暗号金庫');
          } else {
            this.openSafeModal();
            return; // Don't advance turn just by opening modal
          }
          break;
        }
        case 'cursed_mirror': {
          if (!f.mirror_purified) {
            this.audio.playSFX('scare');
            this.say(
              '巨大な姿見を覗き込んだ瞬間――鏡の中の自分の背後に、黒髪の女が張り付いて笑っていた！\n「……ワタシノ……ツキヲ……カエシテ……」\n鏡の奥に銀色の紋章が透けて見えるが、怨念が強すぎて触れられない！ 聖水で浄化できないだろうか？（SAN-10）',
              '鏡の女',
              'danger'
            );
            this.modifyStats(0, -10);
          } else {
            this.say('浄化されてひび割れた姿見。もう邪悪な気配は一切感じない。', '巨大な姿見');
          }
          break;
        }

        /* --- BEDROOM --- */
        case 'music_box': {
          if (!f.musicbox_played) {
            this.say('美しい細工のオルゴールだが、音を奏でる真鍮のシリンダーが抜け落ちている。\nどこかに「オルゴールのシリンダー」があるはずだ。', '壊れたオルゴール');
          } else {
            this.audio.playSFX('musicbox');
            this.say('オルゴールが優しい子守唄を奏でている。聴いていると少しだけ心が安らぐ。', 'オルゴール');
          }
          break;
        }
        case 'canopy_bed': {
          this.addClue(
            'clue_will',
            '女主人の遺書',
            '「あの子――リリアの銀のロケットには私の祈りが込められている。\nもしオルゴールの音色で記憶を取り戻したら、どうかあの子を救ってほしい。」'
          );
          this.say('枕の下から古びた手紙を見つけた。\n『娘リリアの銀のロケットには私の祈りが込められている。オルゴールの音色を聴けば、あの子はきっと記憶を取り戻すはず――』\nメモに書き留めた。', '天蓋付きベッド');
          break;
        }
        case 'vanity': {
          if (!f.got_vanity_sedative) {
            f.got_vanity_sedative = true;
            this.addItem('sedative', 1);
            this.say('化粧台の引き出しから「ラベンダーの鎮静薬」を見つけた！', '化粧台の引き出し');
          } else {
            this.say('香水瓶が並んでいるが、中身はすべて干からびている。', '化粧台の引き出し');
          }
          break;
        }

        /* --- CHAPEL --- */
        case 'stained_glass': {
          this.addClue('clue_moon', '暗号の手がかり【月】', '礼拝堂のステンドグラス：\n蒼い【月】から差し込む光はちょうど 7 筋の柱となっている → 月 ＝ 7');
          this.say('荘厳なステンドグラスに満月が描かれている。\n見上げると、【月】から差し込む光条がちょうど「7 本」の光の柱となって祭壇を照らしている。\n碑文にも『七つの月光が闇を穿つ』と刻まれている。メモに書き留めた。', '月のステンドグラス');
          break;
        }
        case 'holy_basin': {
          if (!this.hasItem('holy_water')) {
            this.addItem('holy_water', 1);
            this.say('聖水盤には澄み渡った水が絶えず湧いている。\n備え付けの小瓶に「聖水の小瓶」を汲んだ！（使い切ってもまたここで汲める）', '聖水盤');
          } else {
            this.say('清らかな聖水が静かに湛えられている。食卓塩や銀のロケットがあれば、手持ちの「聖水の小瓶」と組み合わせたり、ここで清めたりできそうだ。', '聖水盤');
          }
          break;
        }
        case 'chapel_altar': {
          if (!f.got_chapel_pray) {
            f.got_chapel_pray = true;
            this.audio.playSFX('purify');
            this.modifyStats(10, 22);
            this.say('祭壇の前で静かに祈りを捧げた。胸の奥の恐怖がすっと軽くなる……。（HP+10 / SAN+22）', '祈りの祭壇');
          } else {
            this.say('静謐な祭壇。ここだけは確かな安らぎがある。', '祈りの祭壇');
          }
          break;
        }

        /* --- CELLAR --- */
        case 'wine_barrels': {
          if (!f.got_crowbar) {
            f.got_crowbar = true;
            this.addItem('crowbar', 1);
            this.say('積み上げられたワイン樽の隙間から、ずっしりと重い「鉄のバール」を見つけた！', 'ワイン樽の列');
          } else {
            this.say('古びたワイン樽が並んでいる。中には赤黒い液体がまだ残っているようだ。', 'ワイン樽の列');
          }
          break;
        }
        case 'bloody_diary': {
          f.diary_read = true;
          this.addClue(
            'clue_truth',
            '血塗られた懺悔録（真実）',
            '領主の日記：「愚かな儀式で霧鐘を呼び出してしまい、娘リリアの魂が館に縛られた。\n霧鐘の呪いを完全に断つには、リリアから託される『銀のロケット』を礼拝堂の聖水で清め、地下儀式室の霧鐘に捧げるしかない。」'
          );
          this.say(
            '床に落ちた革表紙の日記を開いた。領主の血文字による懺悔が記されている――\n『禁断の儀式で霧鐘の主を呼び出してしまった。娘リリアの魂は鐘に縛られている。\n呪いを完全に解くには、リリアの「銀のロケット」を聖水で清め、地下儀式室の霧鐘に捧げるしかない……』\n応接間のリリアにこの真実を伝えよう！',
            '血塗られた日記',
            'ghost'
          );
          break;
        }
        case 'barricade_door': {
          if (f.sanctum_opened) {
            this.say('封鎖はすでに破壊されている。「移動」から地下儀式室へ進める。', '封鎖された儀式室の扉');
          } else {
            this.audio.playSFX('locked');
            this.say('厚い板と錆びた鎖で厳重に封鎖されている。「鉄のバール」を使えばこじ開けられそうだ。', '封鎖された儀式室の扉');
          }
          break;
        }

        /* --- SANCTUM --- */
        case 'phantom_bell': {
          if (f.curse_broken) {
            this.say('浄化された霧鐘は静かに沈黙している。玄関ホールへ戻り、三つの紋章で正面扉を開けよう！', '静まった霧鐘');
          } else if (f.got_star_crest) {
            this.say('霧鐘の主が怨嗟の唸りを上げている。真に呪いを解くなら「祝福された銀のロケット」を使う必要がある。', '霧鐘と祭壇', 'danger');
          } else {
            this.say(
              '巨大な黒鉄の霧鐘の下、紅い霧を纏う怪異「霧鐘の主」が鎮座している。\n祭壇の中央には紫紺に輝く「星の紋章」が置かれているが、近づくだけで魂が焼かれるようだ！\nどうする？（「祝福された銀のロケット」があれば「使う」から鎮魂できる）',
              '霧鐘の主',
              'danger'
            );
            this.customChoices = [
              {
                label: '★ 星の紋章を強引に奪う（大ダメージ・呪いは残る）',
                cls: 'locked',
                onSelect: () => {
                  this.customChoices = null;
                  f.got_star_crest = true;
                  this.addItem('crest_star', 1);
                  this.audio.playSFX('scare');
                  this.say(
                    '霧鐘の主の呪撃を受けながらも、強引に「星の紋章」を掴み取った！（HP-25 / SAN-18）\nだが館の呪いはまだ解けていない……。このまま玄関へ戻れば一人で脱出できるが、リリアは救えない。',
                    '霧鐘の主',
                    'danger'
                  );
                  this.modifyStats(-25, -18);
                  this.renderCommands();
                },
              },
              {
                label: '🔔 呪われた霧鐘をそのまま鳴らす（非常に危険）',
                cls: 'locked',
                onSelect: () => {
                  this.customChoices = null;
                  this.audio.playSFX('bell');
                  this.triggerEnding('bad_bell');
                },
              },
              {
                label: '↩ いったん距離を取る',
                cls: '',
                onSelect: () => {
                  this.customChoices = null;
                  this.say('無策で近づくのは危険だ。いったん身を引いた。', '探索');
                  this.renderCommands();
                },
              },
            ];
            this.renderCommands();
            return;
          }
          break;
        }
        case 'ritual_circle': {
          this.say('床に刻まれたおぞましい魔法陣。中央の紋様が「銀の祈りによってのみ封じられる」と古語で記している。', '血の魔法陣');
          break;
        }
      }

      this.advanceTurn(2, true);
      this.updateAllUI();
    }

    /* ---------- Talk to NPCs ---------- */
    talkToNpc(npcId) {
      const f = this.state.flags;
      this.audio.playSFX('click');

      if (npcId === 'sebastian') {
        if (!f.got_matches) {
          f.got_matches = true;
          this.addItem('matches', 1);
          this.addClue(
            'clue_sebastian',
            '老執事セバスチャンの助言',
            '・まず応接間の暖炉にマッチで火を灯すこと（安全地帯になる）。\n・正面扉を開けるには「月・太陽・星」の三つの紋章が必要。\n・館の異変は地下室の「霧鐘」から発している。'
          );
          this.queueMessages([
            {
              speaker: '老執事セバスチャン',
              tone: 'ghost',
              text: '「お客人……運悪くこの霧鐘館に迷い込まれましたか。\n私はかつてこの館に仕えた執事セバスチャン。もはや亡霊の身ですが、あなたにだけは生きて出ていただきたい。」',
            },
            {
              speaker: '老執事セバスチャン',
              tone: 'ghost',
              text: '「まずはこの『古びたマッチ』をお持ちください。西の応接間の暖炉に火を灯せば、怪異も近づけぬ安全な場となります。\n脱出には正面扉の『月・太陽・星』三つの紋章が必要です。午前四時の鐘が鳴る前に、どうかお急ぎを……。」',
            },
          ]);
        } else {
          // Dynamic contextual hint based on player's progress!
          let hint = '「すべての紋章が揃いましたか！ どうぞ正面扉におはめください。」';
          if (!f.fireplace_lit) {
            hint = '「まずは西の応接間へ行き、暖炉にマッチで火を灯してみてください。灰の中に何か残っているかもしれません。」';
          } else if (!f.musicbox_played) {
            hint = '「東の大食堂にある銀の食器棚に、奥様のオルゴールの部品がしまわれていたはずです。2階の寝室へ届けてあげてください。」';
          } else if (!f.chapel_unlocked) {
            hint = '「2階の礼拝堂へはもう行かれましたか？ 聖水盤の水は、書斎の姿見に潜む怪異を祓う力がございます。」';
          } else if (!f.mirror_purified) {
            hint = '「2階書斎の巨大な姿見に、月の紋章が隠されています。礼拝堂の聖水をお持ちになればきっと祓えるでしょう。」';
          } else if (!f.safe_opened) {
            hint = '「書斎の暗号金庫の番号は『月・鐘・太陽・星』の順でございます。礼拝堂・2F廊下の肖像画・食堂の絵画・玄関の時計をお調べください。」';
          } else if (!f.cellar_unlocked) {
            hint = '「地下室の鍵をお持ちなら、厨房の奥にある鉄扉を開けられます。地下は真っ暗ですので、ランタンにマッチで火を灯してからお降りください。」';
          } else if (!f.curse_broken && !f.got_star_crest) {
            hint = '「地下儀式室の霧鐘に最後の紋章がございます。もしリリアお嬢様を真に救いたいのであれば、お嬢様からロケットを預かり、礼拝堂の聖水で清めてから霧鐘へ捧げてください……。」';
          }
          this.say(hint, '老執事セバスチャン', 'ghost');
        }
      } else if (npcId === 'lilia') {
        if (f.curse_broken) {
          this.say(
            '「……ああ、胸の奥の冷たい鎖が、消えたみたい……！\nありがとう！ 玄関の正面扉から、一緒に外へ出ましょう！」',
            'リリア',
            'ghost'
          );
        } else if (f.diary_read && f.got_locket) {
          f.lilia_promised = true;
          this.say(
            '「私が……この館の娘で、霧鐘に魂を縛られていたのね……。\nその銀のロケットを礼拝堂の聖水で清めて、地下の霧鐘に捧げてくれるの？\nお願い……私を、この終わらない夜から連れ出して……！」',
            'リリア',
            'ghost'
          );
        } else if (f.musicbox_played && !f.got_locket) {
          f.got_locket = true;
          this.addItem('silver_locket', 1);
          this.queueMessages([
            {
              speaker: 'リリア',
              tone: 'ghost',
              text: '「さっき二階から……お母様のオルゴールの音色が聞こえたの……！\n少しだけ思い出したわ。私、ずっとこの館で誰かを待っていたの……。」',
            },
            {
              speaker: 'リリア',
              tone: 'ghost',
              text: '「これ、私のお守りだった『銀のロケット』……あなたに託すわ。\nきっと、この館の呪いを解く力になる気がするの……。」',
            },
          ]);
        } else if (!f.fireplace_lit) {
          this.say(
            '「……寒いよ……。ここは暗くて、廊下から怖い足音が聞こえるの……。\nねえ、暖炉に火をつけてくれない……？」',
            '怯える少女リリア',
            'ghost'
          );
        } else {
          this.say(
            '「暖炉の火、あたたかい……ありがとう。\n私、自分の名前が『リリア』だってこと以外、何も思い出せないの。\n二階のお母様の部屋にあったオルゴールの音を聴いたら、思い出せるかもしれないのに……。」',
            'リリア',
            'ghost'
          );
        }
      }

      this.advanceTurn(1, false);
      this.updateAllUI();
    }

    /* ---------- Item Usage & Crafting ---------- */
    useItemOnTarget(itemId, targetId) {
      const f = this.state.flags;
      const itemDef = DATA.items[itemId];
      if (!itemDef) return;

      // Self-use recovery items
      if (targetId === '__self__' && itemDef.selfUse) {
        this.removeItem(itemId, 1);
        this.audio.playSFX('purify');
        this.say(itemDef.selfUse.msg, 'アイテム使用');
        this.modifyStats(itemDef.selfUse.hp, itemDef.selfUse.san, true);
        this.renderer.triggerFlash('rgba(160, 240, 180, ALPHA)', 0.3);
        this.useSubMode = null;
        this.advanceTurn(1, false);
        this.updateAllUI();
        return;
      }

      let handled = false;

      // 1. Matches -> Fireplace
      if (itemId === 'matches' && targetId === 'fireplace') {
        if (!f.fireplace_lit) {
          f.fireplace_lit = true;
          this.audio.playSFX('fire');
          this.renderer.triggerFlash('rgba(255, 165, 65, ALPHA)', 0.45);
          this.modifyStats(0, 15, true);
          this.syncRoomBGM();
          this.say('古びたマッチを擦り、暖炉の薪へ火を移した！\nパチパチと温かい炎が燃え上がり、応接間が安全地帯になった！（SAN+15）\n灰の奥で何かがキラリと光っている。もう一度暖炉を調べてみよう。', '暖炉に点火');
        } else {
          this.say('暖炉にはすでに暖かい火が灯っている。', '大きな暖炉');
        }
        handled = true;
      }

      // 2. Brass Key -> Silver Cabinet
      else if (itemId === 'brass_key' && targetId === 'silver_cabinet') {
        if (!f.got_cabinet_items) {
          f.got_cabinet_items = true;
          this.removeItem('brass_key', 1);
          this.audio.playSFX('unlock');
          this.addItem('music_cylinder', 1);
          this.addItem('silver_knife', 1);
          this.say('真鍮の小さな鍵がカチリと回った！\n食器棚の中から「オルゴールのシリンダー」と、護身用の「銀のナイフ」を手に入れた！', '銀の食器棚');
        }
        handled = true;
      }

      // 3. Music Cylinder -> Music Box
      else if (itemId === 'music_cylinder' && targetId === 'music_box') {
        if (!f.musicbox_played) {
          f.musicbox_played = true;
          this.removeItem('music_cylinder', 1);
          this.audio.playSFX('musicbox');
          this.addItem('chapel_key', 1);
          this.modifyStats(0, 15, true);
          this.say(
            'シリンダーをはめ込んでゼンマイを巻くと、切なくも美しい子守唄が部屋に響き渡った……。（SAN+15）\n曲が終わると底板がパカッと開き、中から「礼拝堂の鍵」が現れた！\n（応接間のリリアにもこの音色が届いたかもしれない）',
            'オルゴール修復'
          );
        }
        handled = true;
      }

      // 4. Chapel Key -> Chapel Door
      else if (itemId === 'chapel_key' && targetId === 'chapel_door') {
        if (!f.chapel_unlocked) {
          f.chapel_unlocked = true;
          this.removeItem('chapel_key', 1);
          this.audio.playSFX('unlock');
          this.say('重厚な錠前が開いた！ 2F北の「館の礼拝堂」へ入れるようになった。', '礼拝堂の重扉');
        }
        handled = true;
      }

      // 5. Holy Water -> Cursed Mirror
      else if (itemId === 'holy_water' && targetId === 'cursed_mirror') {
        if (!f.mirror_purified) {
          f.mirror_purified = true;
          this.removeItem('holy_water', 1);
          this.audio.playSFX('purify');
          this.renderer.triggerFlash('rgba(160, 230, 255, ALPHA)', 0.65);
          this.addItem('crest_moon', 1);
          this.modifyStats(0, 15, true);
          this.say(
            '聖水を姿見に向かって振りかけた！\n「キィィィッ……！」鏡の中の女が白煙となって消滅し、鏡面が砕け散る！\n裏側の隠し棚から、蒼白く輝く「月の紋章」を手に入れた！（SAN+15 / 聖水は礼拝堂でまた汲める）',
            '鏡の怪異を浄化'
          );
        }
        handled = true;
      }

      // 6. Table Salt / Silver Locket -> Holy Basin directly
      else if (itemId === 'table_salt' && targetId === 'holy_basin') {
        this.removeItem('table_salt', 1);
        this.audio.playSFX('purify');
        this.addItem('holy_salt', 1);
        this.say('食卓塩に聖水盤の水を浸して清めた！ 「浄化の聖塩」を手に入れた！', '聖水盤');
        handled = true;
      } else if (itemId === 'silver_locket' && targetId === 'holy_basin') {
        this.removeItem('silver_locket', 1);
        this.audio.playSFX('purify');
        this.renderer.triggerFlash('rgba(255, 235, 165, ALPHA)', 0.55);
        this.addItem('blessed_locket', 1);
        this.say('リリアの銀のロケットを聖水盤に浸し、鎮魂の祈りを込めた。\nロケットが眩い銀光を放ち、「祝福された銀のロケット」へと生まれ変わった！', '聖水盤');
        handled = true;
      }

      // 7. Cellar Key -> Cellar Door
      else if (itemId === 'cellar_key' && targetId === 'cellar_door') {
        if (!f.cellar_unlocked) {
          f.cellar_unlocked = true;
          this.removeItem('cellar_key', 1);
          this.audio.playSFX('unlock');
          this.say('錆びついた鉄扉の錠前が開いた！ 地下ワインセラーへ降りられるようになった。\n（※地下は真っ暗なのでランタンに火を灯してから降りよう）', '地下室への鉄扉');
        }
        handled = true;
      }

      // 8. Crowbar -> Barricade Door
      else if (itemId === 'crowbar' && targetId === 'barricade_door') {
        if (!f.sanctum_opened) {
          f.sanctum_opened = true;
          this.audio.playSFX('damage');
          this.shakeScreen();
          this.say('鉄のバールを板の隙間に差し込み、力任せにこじ開けた！ 地下儀式室への道が開通した！\nだが――激しい破壊音が地下室に響き渡ってしまった……！', '封鎖を破壊');
          this.useSubMode = null;
          this.updateAllUI();
          if (!f.curse_broken) {
            this.triggerStalkerEncounter('封鎖を破った音に引き寄せられ、背後の階段から「首なし騎士」が駆け降りてきた！');
          }
          return;
        }
        handled = true;
      }

      // 9. Blessed Locket -> Phantom Bell (TRUE END KEY!)
      else if (itemId === 'blessed_locket' && targetId === 'phantom_bell') {
        if (!f.curse_broken) {
          f.curse_broken = true;
          this.removeItem('blessed_locket', 1);
          this.audio.playSFX('purify');
          this.renderer.triggerFlash('rgba(255, 240, 175, ALPHA)', 0.85);
          this.modifyStats(20, 35, true);
          if (!f.got_star_crest) {
            f.got_star_crest = true;
            this.addItem('crest_star', 1);
          }
          this.audio.playBGM('safe');
          this.queueMessages([
            {
              speaker: '鎮魂の儀式',
              text: '「祝福された銀のロケット」を霧鐘へ向かって掲げた！\n清らかな銀の鐘声が地下室を満たし、紅い怨念の渦が一瞬で光へと溶けていく――！',
            },
            {
              speaker: '鎮魂の儀式',
              text: '霧鐘の主は静かに頭を垂れ、灰となって消滅した。館を覆っていた呪いが完全に解けた！\n祭壇から「星の紋章」を手に入れた！ 玄関ホールへ戻り、リリアと共に脱出しよう！',
            },
          ]);
        }
        handled = true;
      }

      // 10. Crests -> Front Door
      else if ((itemId === 'crest_moon' || itemId === 'crest_sun' || itemId === 'crest_star') && targetId === 'front_door') {
        const map = { crest_moon: 'seal_moon', crest_sun: 'seal_sun', crest_star: 'seal_star' };
        const flagKey = map[itemId];
        if (!f[flagKey]) {
          f[flagKey] = true;
          this.removeItem(itemId, 1);
          this.audio.playSFX('unlock');
          this.renderer.triggerFlash('rgba(220, 200, 130, ALPHA)', 0.45);
          const count = [f.seal_moon, f.seal_sun, f.seal_star].filter(Boolean).length;
          if (count === 3) {
            this.finishEscape();
            return;
          } else {
            this.say(`「${itemDef.name}」が正面扉の窪みに吸い込まれるように収まり、眩く光った！（封印解除：${count} / 3）`, '正面の封印扉');
          }
        }
        handled = true;
      }

      if (!handled) {
        this.audio.playSFX('locked');
        this.say(`「${itemDef.name}」をここではうまく使えないようだ。別の場所か、アイテム同士の組み合わせを試してみよう。`, '使用失敗');
      }

      this.useSubMode = null;
      this.advanceTurn(1, true);
      this.updateAllUI();
    }

    combineItems(idA, idB) {
      if (idA === idB) return;
      const recipe = DATA.recipes.find(
        (r) => (r.a === idA && r.b === idB) || (r.a === idB && r.b === idA)
      );

      if (!recipe) {
        this.audio.playSFX('locked');
        this.say('その二つのアイテムは組み合わせられないようだ。', '組み合わせ');
        this.useSubMode = null;
        this.renderCommands();
        return;
      }

      if (recipe.consumeA) this.removeItem(recipe.a, 1);
      if (recipe.consumeB) this.removeItem(recipe.b, 1);
      this.addItem(recipe.result, 1);
      if (recipe.sfx) this.audio.playSFX(recipe.sfx);
      this.renderer.triggerFlash('rgba(255, 220, 130, ALPHA)', 0.45);
      this.say(recipe.msg, 'アイテム合成');
      this.useSubMode = null;
      this.updateAllUI();
    }

    /* ---------- Safe Code Puzzle ---------- */
    openSafeModal() {
      this.dialDigits = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        document.getElementById(`dial-val-${i}`).textContent = '0';
      }
      this.el.safeMsg.textContent = '';
      this.el.safeModal.classList.remove('hidden');
    }

    submitSafeCode() {
      const code = this.dialDigits.join('');
      if (code === DATA.SAFE_CODE) {
        this.state.flags.safe_opened = true;
        this.el.safeModal.classList.add('hidden');
        this.audio.playSFX('unlock');
        this.addItem('crest_sun', 1);
        this.addItem('cellar_key', 1);
        this.addItem('lantern_off', 1);
        this.say(
          'ガチャン……重いロックが外れた！\n金庫の中から黄金の「太陽の紋章」、「地下室の鍵」、そして「消えたオイルランタン」を手に入れた！\n（※ランタンは「古びたマッチ」と組み合わせると火を灯せる）',
          '暗号金庫を解錠'
        );
        this.advanceTurn(2, false);
        this.updateAllUI();
      } else {
        this.audio.playSFX('locked');
        this.el.safeMsg.textContent = '番号が違うようだ……。「月・鐘・太陽・星」の順で館のヒントを確かめよう。';
      }
    }

    /* ---------- Stalker Encounter ---------- */
    triggerStalkerEncounter(desc) {
      this.state.encounter = { name: '徘徊する怪異「首なし騎士」', desc };
      this.audio.playSFX('scare');
      this.audio.playBGM('danger');
      this.shakeScreen();

      this.el.encounterTitle.textContent = '⚠ 怪異遭遇：首なし騎士';
      this.el.encounterDesc.textContent = desc;
      this.el.encounterActions.innerHTML = '';

      const actions = [];
      if (this.hasItem('holy_salt')) {
        actions.push({
          label: '✨ 浄化の聖塩を撒く（確実撃退）',
          cls: 'holy',
          run: () => {
            this.removeItem('holy_salt', 1);
            this.audio.playSFX('purify');
            this.renderer.triggerFlash('rgba(255, 240, 180, ALPHA)', 0.6);
            this.resolveEncounter(7, '浄化の聖塩を騎士へ投げつけた！ 白い閃光が爆ぜ、騎士は苦悶の金属音を上げて霧散した！（しばらく現れない）');
          },
        });
      }
      if (this.hasItem('silver_knife')) {
        actions.push({
          label: '🗡️ 銀のナイフで斬り払う（小ダメージ）',
          cls: 'holy',
          run: () => {
            this.audio.playSFX('damage');
            this.resolveEncounter(5, '銀のナイフで騎士の剣を受け流し、懐を斬り裂いた！ 騎士は怯んで闇へ後退した。（HP-6 / SAN-6）', -6, -6);
          },
        });
      }
      actions.push({
        label: '🫣 物陰に息を潜めて隠れる（回避率70%）',
        cls: '',
        run: () => {
          if (Math.random() < 0.7) {
            this.audio.playSFX('heartbeat');
            this.resolveEncounter(3, '物陰に身を潜め、心臓が張り裂けそうな静寂を耐え抜いた……。\nやがて騎士の足音は遠ざかっていった。（SAN-6）', 0, -6);
          } else {
            this.resolveEncounter(3, '息を潜めたが見つかってしまった！ 鎧の腕に薙ぎ払われながらも必死に逃げ延びた！（HP-18 / SAN-12）', -18, -12);
          }
        },
      });
      actions.push({
        label: '🏃 隣の部屋へ全力で逃げる（確実離脱）',
        cls: '',
        run: () => {
          const cur = DATA.rooms[this.state.room];
          const escapeExit = cur.exits.find((e) => !e.lockFlag || this.state.flags[e.lockFlag]);
          if (escapeExit) {
            this.state.room = escapeExit.to;
            this.setFloorTab(DATA.rooms[escapeExit.to].floor);
          }
          this.audio.playSFX('step');
          this.resolveEncounter(4, `騎士の刃を掠めながら「${DATA.rooms[this.state.room].name}」へ転がり込んだ！（HP-12 / SAN-10）`, -12, -10);
        },
      });

      actions.forEach((a) => {
        const btn = document.createElement('button');
        btn.className = `enc-btn ${a.cls}`;
        btn.textContent = a.label;
        btn.addEventListener('click', a.run);
        this.el.encounterActions.appendChild(btn);
      });

      this.el.encounterOverlay.classList.remove('hidden');
      this.updateHeaderUI();
    }

    resolveEncounter(cooldown, msg, dHp = 0, dSan = 0) {
      this.state.encounter = null;
      this.state.stalkerCooldown = cooldown;
      // Push stalker away from current room
      const others = STALKER_PATROL.filter((id) => id !== this.state.room);
      this.state.stalkerRoom = others[Math.floor(Math.random() * others.length)];
      this.el.encounterOverlay.classList.add('hidden');

      this.say(msg, '怪異撃退');
      this.syncRoomBGM();
      if (dHp !== 0 || dSan !== 0) {
        if (this.modifyStats(dHp, dSan)) return;
      }
      this.updateAllUI();
    }

    /* ---------- Escape & Endings ---------- */
    finishEscape() {
      if (this.state.flags.curse_broken) {
        this.triggerEnding('true');
      } else {
        this.triggerEnding('normal');
      }
    }

    triggerEnding(key) {
      this.state.ended = true;
      this.state.encounter = null;
      this.el.encounterOverlay.classList.add('hidden');
      const end = DATA.endings[key];
      this.audio.playBGM(end.bgm);

      this.el.endingTag.textContent = end.tag;
      this.el.endingTag.className = `ending-tag ${end.style}`;
      this.el.endingTitle.textContent = end.title;
      this.el.endingText.textContent = end.text;
      this.el.endingStats.innerHTML = `
        <span>経過時刻: ${this.formatClock(this.state.minutes)}</span>
        <span>行動数: ${this.state.turns}</span>
        <span>残HP: ${this.state.hp}</span>
        <span>残SAN: ${this.state.san}</span>
        <span>発見メモ: ${this.state.clues.length}</span>
      `;
      this.updateTitleButtons();
      this.el.endingScreen.classList.remove('hidden');
    }

    /* ---------- UI Rendering ---------- */
    updateAllUI() {
      this.updateHeaderUI();
      this.renderCommands();
      this.renderInventory();
    }

    formatClock(totalMinutes) {
      const m = totalMinutes % (24 * 60);
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    }

    updateHeaderUI() {
      const s = this.state;
      this.el.hpBar.style.width = `${s.hp}%`;
      this.el.hpNum.textContent = s.hp;
      this.el.sanBar.style.width = `${s.san}%`;
      this.el.sanNum.textContent = s.san;

      this.el.clockText.textContent = `${this.formatClock(s.minutes)} / 04:00`;
      this.el.clockPill.classList.toggle('danger', DATA.LIMIT_MINUTES - s.minutes <= 45);

      this.el.crestMoon.classList.toggle('collected', s.flags.seal_moon || this.hasItem('crest_moon'));
      this.el.crestSun.classList.toggle('collected', s.flags.seal_sun || this.hasItem('crest_sun'));
      this.el.crestStar.classList.toggle('collected', s.flags.seal_star || this.hasItem('crest_star'));

      const rm = DATA.rooms[s.room];
      this.el.roomFloorTag.textContent = `FLOOR ${rm.floor}`;
      this.el.roomNameText.textContent = rm.name;

      // Safe badge
      const isSafe = this.isSafeRoom(s.room);
      this.el.safeBadge.classList.toggle('hidden', !isSafe);

      // Threat badge
      const adj = rm.exits.map((e) => e.to);
      if (s.flags.curse_broken) {
        this.el.threatBadge.textContent = '気配：静寂（呪い解除）';
        this.el.threatBadge.className = 'threat-badge';
      } else if (s.encounter) {
        this.el.threatBadge.textContent = '⚠ 怪異と対峙中！';
        this.el.threatBadge.className = 'threat-badge danger';
      } else if (adj.includes(s.stalkerRoom) && s.stalkerCooldown <= 0) {
        this.el.threatBadge.textContent = '気配：近くに重い足音…';
        this.el.threatBadge.className = 'threat-badge warn';
      } else {
        this.el.threatBadge.textContent = '気配：静か';
        this.el.threatBadge.className = 'threat-badge';
      }
    }

    setFloorTab(floor) {
      this.renderer.setMiniFloor(floor);
      document.querySelectorAll('.floor-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.floor === floor);
      });
    }

    renderCommands() {
      document.querySelectorAll('.verb-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.verb === this.activeVerb);
      });

      const list = this.el.targetList;
      list.innerHTML = '';

      // Special event choices override
      if (this.customChoices) {
        this.el.targetTitle.textContent = '行動を選択してください';
        this.customChoices.forEach((c) => {
          const b = document.createElement('button');
          b.className = `target-btn ${c.cls || ''}`;
          b.textContent = c.label;
          b.addEventListener('click', c.onSelect);
          list.appendChild(b);
        });
        return;
      }

      const rm = DATA.rooms[this.state.room];

      if (this.activeVerb === 'move') {
        this.el.targetTitle.textContent = '移動先を選択（ミニマップからも移動可）';
        rm.exits.forEach((ex) => {
          const locked = ex.lockFlag && !this.state.flags[ex.lockFlag];
          const b = document.createElement('button');
          b.className = `target-btn ${locked ? 'locked' : ''}`;
          b.textContent = `${locked ? '🔒 ' : '🚪 '}${ex.label}`;
          b.addEventListener('click', () => this.attemptMove(ex));
          list.appendChild(b);
        });
      } else if (this.activeVerb === 'inspect') {
        this.el.targetTitle.textContent = `調べる対象（${rm.name}）`;
        rm.objects.forEach((obj) => {
          const b = document.createElement('button');
          b.className = 'target-btn';
          b.textContent = `🔍 ${obj.label}`;
          b.addEventListener('click', () => this.inspectObject(obj.id));
          list.appendChild(b);
        });
      } else if (this.activeVerb === 'talk') {
        this.el.targetTitle.textContent = `話す相手（${rm.name}）`;
        if (rm.npcs.length === 0) {
          list.innerHTML = '<div class="target-empty">この部屋には話せる相手がいない。</div>';
        } else {
          rm.npcs.forEach((npc) => {
            const b = document.createElement('button');
            b.className = 'target-btn highlight';
            b.textContent = `💬 ${npc.label}`;
            b.addEventListener('click', () => this.talkToNpc(npc.id));
            list.appendChild(b);
          });
        }
      } else if (this.activeVerb === 'use') {
        if (this.useSubMode && this.useSubMode.combineFrom) {
          const base = DATA.items[this.useSubMode.combineFrom];
          this.el.targetTitle.textContent = `「${base.name}」と組み合わせるアイテムを選択`;
          const others = this.state.inventory.filter((it) => it.id !== base.id);
          if (others.length === 0) {
            list.innerHTML = '<div class="target-empty">組み合わせられる他のアイテムがない。</div>';
          } else {
            others.forEach((it) => {
              const def = DATA.items[it.id];
              const b = document.createElement('button');
              b.className = 'target-btn highlight';
              b.textContent = `${def.icon} ${def.name}`;
              b.addEventListener('click', () => this.combineItems(base.id, def.id));
              list.appendChild(b);
            });
          }
          const cancel = document.createElement('button');
          cancel.className = 'target-btn';
          cancel.textContent = '↩ 戻る';
          cancel.addEventListener('click', () => {
            this.useSubMode = null;
            this.renderCommands();
          });
          list.appendChild(cancel);
        } else if (this.useSubMode && this.useSubMode.itemId) {
          const def = DATA.items[this.useSubMode.itemId];
          this.el.targetTitle.textContent = `「${def.name}」をどこに使う？`;
          if (def.selfUse) {
            const selfBtn = document.createElement('button');
            selfBtn.className = 'target-btn highlight';
            selfBtn.textContent = '✨ 自分に使用する';
            selfBtn.addEventListener('click', () => this.useItemOnTarget(def.id, '__self__'));
            list.appendChild(selfBtn);
          }
          rm.objects.forEach((obj) => {
            const b = document.createElement('button');
            b.className = 'target-btn';
            b.textContent = `→ ${obj.label}`;
            b.addEventListener('click', () => this.useItemOnTarget(def.id, obj.id));
            list.appendChild(b);
          });
          const combBtn = document.createElement('button');
          combBtn.className = 'target-btn highlight';
          combBtn.textContent = '🔗 他のアイテムと組み合わせる';
          combBtn.addEventListener('click', () => {
            this.useSubMode = { combineFrom: def.id };
            this.renderCommands();
          });
          list.appendChild(combBtn);

          const cancel = document.createElement('button');
          cancel.className = 'target-btn';
          cancel.textContent = '↩ アイテム選び直し';
          cancel.addEventListener('click', () => {
            this.useSubMode = null;
            this.renderCommands();
          });
          list.appendChild(cancel);
        } else {
          this.el.targetTitle.textContent = '使用するアイテムを選択';
          if (this.state.inventory.length === 0) {
            list.innerHTML = '<div class="target-empty">まだアイテムを所持していない。</div>';
          } else {
            this.state.inventory.forEach((it) => {
              const def = DATA.items[it.id];
              const b = document.createElement('button');
              b.className = 'target-btn';
              b.textContent = `${def.icon} ${def.name}${it.qty > 1 ? ` ×${it.qty}` : ''}`;
              b.addEventListener('click', () => {
                this.audio.playSFX('click');
                this.selectedItemId = def.id;
                this.useSubMode = { itemId: def.id };
                this.renderInventory();
                this.renderCommands();
              });
              list.appendChild(b);
            });
          }
        }
      }
    }

    renderInventory() {
      const container = this.el.invList;
      container.innerHTML = '';

      if (this.state.inventory.length === 0) {
        container.innerHTML = '<div class="target-empty">所持品はありません</div>';
        this.el.invDesc.textContent = 'アイテムを選択すると詳細が表示されます。';
        this.el.btnInvUse.disabled = true;
        this.el.btnInvCombine.disabled = true;
        return;
      }

      this.state.inventory.forEach((it) => {
        const def = DATA.items[it.id];
        if (!def) return;
        const btn = document.createElement('button');
        btn.className = `inv-item ${this.selectedItemId === it.id ? 'selected' : ''}`;
        btn.innerHTML = `
          <span class="inv-item-left">
            <span class="inv-icon">${def.icon}</span>
            <span class="inv-name">${def.name}</span>
          </span>
          ${it.qty > 1 ? `<span class="inv-qty">×${it.qty}</span>` : ''}
        `;
        btn.addEventListener('click', () => {
          this.audio.playSFX('click');
          this.selectedItemId = it.id;
          this.renderInventory();
        });
        container.appendChild(btn);
      });

      const sel = this.selectedItemId ? DATA.items[this.selectedItemId] : null;
      this.el.invDesc.textContent = sel ? sel.desc : 'アイテムを選択すると詳細・使用・組み合わせが行えます。';
      this.el.btnInvUse.disabled = !sel;
      this.el.btnInvCombine.disabled = !sel || this.state.inventory.length < 2;
    }

    /* ---------- Modals ---------- */
    openMemoModal() {
      const container = this.el.memoList;
      container.innerHTML = '';
      if (this.state.clues.length === 0) {
        container.innerHTML = '<div class="target-empty">まだ手がかりはありません。</div>';
      } else {
        this.state.clues.forEach((c) => {
          const card = document.createElement('div');
          card.className = 'clue-card';
          card.innerHTML = `<div class="clue-title">📜 ${c.title}</div><div class="clue-body"></div>`;
          card.querySelector('.clue-body').textContent = c.body;
          container.appendChild(card);
        });
      }
      this.el.memoModal.classList.remove('hidden');
    }

    openLogModal() {
      const container = this.el.logList;
      container.innerHTML = '';
      this.state.log.slice().reverse().forEach((entry) => {
        const row = document.createElement('div');
        row.className = 'log-entry';
        row.innerHTML = `<span class="log-speaker">[${entry.speaker || '探索'}]</span><span class="log-body"></span>`;
        row.querySelector('.log-body').textContent = entry.text;
        container.appendChild(row);
      });
      this.el.logModal.classList.remove('hidden');
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.phantomManor = new PhantomManorGame();
  });
})();
