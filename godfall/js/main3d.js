// 3D 動作 RPG 主控引擎：Three.js 渲染、第三人稱自由視角、召喚劍三連斬判定、刷怪掉寶、升級與裝備系統
(function (global) {
  const {
    COMBO_MOVES,
    MONSTER_LIST,
    UPGRADE_OPTIONS,
    EQUIP_SLOTS,
    getExpRequired,
    generateEquipment,
    formatItemStats,
  } = global.GameData;
  const {
    Player3D,
    SlashEffect3D,
    Monster3D,
    Hazard3D,
    LootDrop3D,
    TimeBurst3D,
    TeleportRift3D,
    WindGust3D,
    SpaceHandLift3D,
    MyriadSwords3D,
  } = global.GameEntities3D;

  class Game3D {
    constructor() {
      this.webglContainer = document.getElementById('webgl-container');
      this.overlayCanvas = document.getElementById('overlay-canvas');
      this.overlayCtx = this.overlayCanvas.getContext('2d');
      this.minimapCanvas = document.getElementById('minimap-canvas');
      this.miniCtx = this.minimapCanvas.getContext('2d');

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      // 建立 Three.js 場景、鏡頭與 WebGL 渲染器
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(50, this.width / this.height, 0.2, 520);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.width, this.height);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.webglContainer.appendChild(this.renderer.domElement);

      // 建立 3D 草原世界、玩家與北方深處領地的區域 Boss【大自然精靈】
      this.world = new global.MeadowWorld3D(this.scene);
      this.player = new Player3D(this.scene);
      this.boss = new global.NatureSpiritBoss3D(this.scene, 0, -96, this.world);
      this.worldGuardian = null; // 散去村後灰霧後降臨於北方古神遺境 (0, -645)
      this.bossFootMistFactor = 0;

      // 第三人稱鏡頭參數
      this.camYaw = 0;         // 水平環繞角
      this.camPitch = 0.46;    // 俯仰角
      this.camDist = 13.5;     // 距離
      this.camLookTarget = new THREE.Vector3(0, 1.4, 0);

      // 實體清單
      this.monsters = [];
      this.hazards = [];
      this.lootDrops = [];
      this.slashes = [];
      this.vfxEffects = [];
      this.particles = [];
      this.expOrbs = [];
      this.floatingTexts = [];

      this.timeBurstFlash = 0;
      this.tpFlash = 0;
      this.baseFogColor = new THREE.Color(0x9eaab2);
      this.timeFogColor = new THREE.Color(0x5b5882);
      this.villageEvent = new global.VillageEventDirector(this);
      this.guardianCutscene = global.GuardianDefeatCutscene ? new global.GuardianDefeatCutscene(this) : null;
      this.bashiComboCutscene = global.BashiComboCinematic ? new global.BashiComboCinematic(this) : null;
      this.sectCutscene = global.SectInvasionCutscene ? new global.SectInvasionCutscene(this) : null;
      this.ghostSword108Cutscene = global.GhostSword108Cinematic ? new global.GhostSword108Cinematic(this) : null;
      this.chiefIntroCutscene = global.ChiefIntroCutscene ? new global.ChiefIntroCutscene(this) : null;
      this.chiefVictoryCutscene = global.ChiefVictoryCutscene ? new global.ChiefVictoryCutscene(this) : null;
      this.timeGodIntroCutscene = global.TimeGodIntroCutscene ? new global.TimeGodIntroCutscene(this) : null;
      this.timeGodFateCutscene = global.TimeGodFateCutscene ? new global.TimeGodFateCutscene(this) : null;
      this.boundaryExecCutscene = global.BoundaryExecCutscene ? new global.BoundaryExecCutscene(this) : null;

      // 共用粒子幾何體提升效能
      this.particleGeo = new THREE.OctahedronGeometry(1, 0);
      this.orbGeo = new THREE.SphereGeometry(0.18, 8, 8);
      this.orbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

      this.started = false;
      this.paused = false;
      this.modalOpen = null;

      this.shakeTime = 0;
      this.shakePower = 0;
      this.hitstopTimer = 0;
      this.levelUpFlash = 0;
      this.mistToastCooldown = 0;
      this.spawnTimer = 0;
      this.maxMonsters = 42;
      this.maxLv2Monsters = 28;
      this.maxLv3Monsters = 26;
      this.maxLv4Monsters = 26;
      this.maxLv5Monsters = 24;
      this.maxLv6Monsters = 24;
      this.maxLv7Monsters = 22;
      this.maxLv8Monsters = 22;
      this.maxLv20Monsters = 18;
      this.maxLv21Monsters = 18;
      this.maxLv22Monsters = 18;
      this.bossRespawnTimer = 0;
      this.bossRespawnDuration = 30.0; // 大自然精靈每半分鐘刷新一次
      this.guardianRespawnTimer = 0;
      this.guardianRespawnDuration = 120.0; // 世界守衛者每兩分鐘（120秒）刷新一次
      this.ghostTitan = null;
      this.titanRespawnTimer = 0;
      this.titanRespawnDuration = 60.0; // 鬼族泰坦每分鐘刷新一次
      this.titanFirstKilled = false;
      this.bashi = null;
      this.bashiRespawnTimer = 0;
      this.bashiRespawnDuration = 120.0; // 霸世每 2 分鐘刷新一次
      this.bashiFirstKilled = false;
      this.ghostChief = null;
      this.chiefRespawnTimer = 0;
      this.chiefRespawnDuration = 120.0; // 鬼族族長每 2 分鐘刷新一次
      this.chiefFirstKilled = false;
      this.timeGod = null;
      this.boundaryKeeper = null;
      this.boundaryRespawnTimer = 0;
      this.boundaryRespawnDuration = 120.0; // 守界者每 2 分鐘刷新一次
      this.boundaryFirstKilled = false;
      this.boneDragon = null;
      this.dragonRespawnTimer = 0;
      this.dragonRespawnDuration = 120.0; // 萬骸骨龍每 2 分鐘刷新一次
      this.dragonFirstKilled = false;
      this.ghostIntelUnlocked = false;
      this.rKeyDown = false;
      this.rHoldTimer = 0;
      this.rHoldTriggered = false;
      this.tKeyDown = false;
      this.tHoldTimer = 0;
      this.tHoldTriggered = false;
      this.bossFirstKilled = false;
      this.guardianFirstKilled = false;
      this.currentZoneId = 'meadow1';
      this.worldTime = 0;
      this.devUnlocked = false;

      this.raycaster = new THREE.Raycaster();
      this.mouseNDC = new THREE.Vector2(0, 0);

      this.input = {
        up: false,
        down: false,
        left: false,
        right: false,
        rotLeft: false,
        rotRight: false,
        attackHeld: false,
        attackByMouse: false,
        rightDragging: false,
        lastMouseX: 0,
        lastMouseY: 0,
      };

      this._resizeOverlay();
      this._cacheDom();
      this._bindEvents();
      this._renderBestiary();
      this._populateInitialMonsters();

      // 開場說書人序章（配圖講述世界管理者為何墜落至此）
      this.storyteller = global.StorytellerPrologue
        ? new global.StorytellerPrologue(() => this._onStorytellerFinish())
        : null;
      if (this.storyteller) {
        this.storyteller.start(false);
      } else {
        this.el.titleOverlay.classList.add('active');
      }

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    }

    _resizeOverlay() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.overlayCanvas.width = Math.floor(this.width * this.dpr);
      this.overlayCanvas.height = Math.floor(this.height * this.dpr);
      this.overlayCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width, this.height);
    }

    _cacheDom() {
      this.el = {
        titleOverlay: document.getElementById('title-overlay'),
        btnStart: document.getElementById('btn-start'),
        hud: document.getElementById('hud'),
        hudLevel: document.getElementById('hud-level'),
        hudRealm: document.getElementById('hud-realm'),
        hudHp: document.getElementById('hud-hp'),
        hudHpMax: document.getElementById('hud-hp-max'),
        hudHpRegen: document.getElementById('hud-hp-regen'),
        hudHpFill: document.getElementById('hud-hp-fill'),
        hudEn: document.getElementById('hud-en'),
        hudEnMax: document.getElementById('hud-en-max'),
        hudEnRegen: document.getElementById('hud-en-regen'),
        hudEnFill: document.getElementById('hud-en-fill'),
        hudExp: document.getElementById('hud-exp'),
        hudExpMax: document.getElementById('hud-exp-max'),
        hudExpFill: document.getElementById('hud-exp-fill'),
        hudAtk: document.getElementById('hud-atk'),
        hudEssencePill: document.getElementById('hud-essence-pill'),
        hudEssence: document.getElementById('hud-essence'),
        hudKills: document.getElementById('hud-kills'),
        hudShards: document.getElementById('hud-shards'),
        debuffBar: document.getElementById('debuff-bar'),
        dashCdMask: document.getElementById('dash-cd-mask'),
        zoneToast: document.getElementById('zone-toast'),
        lootFeed: document.getElementById('loot-feed'),
        bagBadge: document.getElementById('bag-badge'),
        btnReplayStory: document.getElementById('btn-replay-story'),
        btnAudio: document.getElementById('btn-audio'),
        btnBossTp: document.getElementById('btn-boss-tp'),
        bossBtnText: document.getElementById('boss-btn-text'),
        btnVillageTp: document.getElementById('btn-village-tp'),
        btnGuardianTp: document.getElementById('btn-guardian-tp'),
        guardianBtnText: document.getElementById('guardian-btn-text'),
        btnGhostTp: document.getElementById('btn-ghost-tp'),
        ghostBtnText: document.getElementById('ghost-btn-text'),
        btnBashiTp: document.getElementById('btn-bashi-tp'),
        bashiBtnText: document.getElementById('bashi-btn-text'),
        btnChiefTp: document.getElementById('btn-chief-tp'),
        chiefBtnText: document.getElementById('chief-btn-text'),
        btnTimeGodTp: document.getElementById('btn-timegod-tp'),
        timeGodBtnText: document.getElementById('timegod-btn-text'),
        btnBoundaryTp: document.getElementById('btn-boundary-tp'),
        boundaryBtnText: document.getElementById('boundary-btn-text'),
        btnDragonTp: document.getElementById('btn-dragon-tp'),
        dragonBtnText: document.getElementById('dragon-btn-text'),
        btnGhostIntel: document.getElementById('btn-ghost-intel'),
        ghostIntelOverlay: document.getElementById('ghost-intel-overlay'),
        btnCloseIntel: document.getElementById('btn-close-intel'),
        btnIntelGoGhost: document.getElementById('btn-intel-go-ghost'),
        btnIntelGoBashi: document.getElementById('btn-intel-go-bashi'),
        btnIntelGoChief: document.getElementById('btn-intel-go-chief'),
        btnEnhance: document.getElementById('btn-enhance'),
        enhanceBadge: document.getElementById('enhance-badge'),
        btnBag: document.getElementById('btn-bag'),
        btnBestiary: document.getElementById('btn-bestiary'),
        timeSlot: document.getElementById('time-slot'),
        timeActiveBar: document.getElementById('time-active-bar'),
        timeCdMask: document.getElementById('time-cd-mask'),
        timeLabel: document.getElementById('time-label'),
        tpSlot: document.getElementById('tp-slot'),
        tpCdMask: document.getElementById('tp-cd-mask'),
        tpLabel: document.getElementById('tp-label'),
        tpKey: document.getElementById('tp-key'),
        windSlot: document.getElementById('wind-slot'),
        windCdMask: document.getElementById('wind-cd-mask'),
        windLabel: document.getElementById('wind-label'),
        swordsSlot: document.getElementById('swords-slot'),
        swordsCdMask: document.getElementById('swords-cd-mask'),
        swordsLabel: document.getElementById('swords-label'),
        invasionHud: document.getElementById('invasion-hud'),
        invasionRemain: document.getElementById('invasion-remain'),
        invasionFill: document.getElementById('invasion-fill'),
        cinemaBars: document.getElementById('cinema-bars'),
        cinemaSceneBadge: document.getElementById('cinema-scene-badge'),
        cinemaSubtitle: document.getElementById('cinema-subtitle'),
        btnSkipCinema: document.getElementById('btn-skip-cinema'),
        zoneNamePill: document.getElementById('zone-name-pill'),
        timeCutsceneOverlay: document.getElementById('time-cutscene-overlay'),
        cutsceneLines: document.getElementById('cutscene-lines'),
        cutsceneSummary: document.getElementById('cutscene-summary'),
        btnCutsceneContinue: document.getElementById('btn-cutscene-continue'),
        bossHud: document.getElementById('boss-hud'),
        bossTag: document.getElementById('boss-tag'),
        bossName: document.getElementById('boss-name'),
        bossHp: document.getElementById('boss-hp'),
        bossHpMax: document.getElementById('boss-hp-max'),
        bossHpFill: document.getElementById('boss-hp-fill'),
        bossArmorBadge: document.getElementById('boss-armor-badge'),
        bossCastBadge: document.getElementById('boss-cast-badge'),
        enhanceOverlay: document.getElementById('enhance-overlay'),
        btnCloseEnhance: document.getElementById('btn-close-enhance'),
        enhanceEssenceCount: document.getElementById('enhance-essence-count'),
        enhanceLiveStats: document.getElementById('enhance-live-stats'),
        upgradeChoices: document.getElementById('upgrade-choices'),
        bagOverlay: document.getElementById('bag-overlay'),
        btnCloseBag: document.getElementById('btn-close-bag'),
        bagStatsSummary: document.getElementById('bag-stats-summary'),
        equippedGrid: document.getElementById('equipped-grid'),
        inventoryList: document.getElementById('inventory-list'),
        bagCount: document.getElementById('bag-count'),
        btnDismantleJunk: document.getElementById('btn-dismantle-junk'),
        bestiaryOverlay: document.getElementById('bestiary-overlay'),
        btnCloseBestiary: document.getElementById('btn-close-bestiary'),
        bestiaryList: document.getElementById('bestiary-list'),
        btnDev: document.getElementById('btn-dev'),
        devOverlay: document.getElementById('dev-overlay'),
        btnCloseDev: document.getElementById('btn-close-dev'),
        devLockView: document.getElementById('dev-lock-view'),
        devPassInput: document.getElementById('dev-pass-input'),
        btnDevUnlock: document.getElementById('btn-dev-unlock'),
        devPassError: document.getElementById('dev-pass-error'),
        devBodyView: document.getElementById('dev-body-view'),
        devInLv: document.getElementById('dev-in-lv'),
        devInEssence: document.getElementById('dev-in-essence'),
        devInDmg: document.getElementById('dev-in-dmg'),
        devInHp: document.getElementById('dev-in-hp'),
        devInHpr: document.getElementById('dev-in-hpr'),
        devInEn: document.getElementById('dev-in-en'),
        devInEnr: document.getElementById('dev-in-enr'),
        devInSpd: document.getElementById('dev-in-spd'),
        btnDevApplyStats: document.getElementById('btn-dev-apply-stats'),
        btnDevFullRestore: document.getElementById('btn-dev-full-restore'),
        btnDevGodmode: document.getElementById('btn-dev-godmode'),
        btnDevLevelup: document.getElementById('btn-dev-levelup'),
        devEqSlot: document.getElementById('dev-eq-slot'),
        devEqRarity: document.getElementById('dev-eq-rarity'),
        btnDevGiveEq: document.getElementById('btn-dev-give-eq'),
        btnDevEquipNow: document.getElementById('btn-dev-equip-now'),
        btnDevFullLegend: document.getElementById('btn-dev-full-legend'),
        btnDevProgBossReady: document.getElementById('btn-dev-prog-boss-ready'),
        btnDevProgExpanded: document.getElementById('btn-dev-prog-expanded'),
        btnDevUnlockTime: document.getElementById('btn-dev-unlock-time'),
        btnDevKillBoss: document.getElementById('btn-dev-kill-boss'),
        btnDevRespawnBoss: document.getElementById('btn-dev-respawn-boss'),
        btnDevReplayTimeCs: document.getElementById('btn-dev-replay-time-cs'),
        btnDevVillageEvent: document.getElementById('btn-dev-village-event'),
        btnDevClearArmy: document.getElementById('btn-dev-clear-army'),
        btnDevUnlockTp: document.getElementById('btn-dev-unlock-tp'),
        btnDevTpSpawn: document.getElementById('btn-dev-tp-spawn'),
        btnDevTpBoss: document.getElementById('btn-dev-tp-boss'),
        btnDevTpLv2: document.getElementById('btn-dev-tp-lv2'),
        btnDevTpVillage: document.getElementById('btn-dev-tp-village'),
        btnDevTpLv3: document.getElementById('btn-dev-tp-lv3'),
        btnDevTpLv4: document.getElementById('btn-dev-tp-lv4'),
        btnDevTpGuardian: document.getElementById('btn-dev-tp-guardian'),
        btnDevKillGuardian: document.getElementById('btn-dev-kill-guardian'),
        btnDevRespawnGuardian: document.getElementById('btn-dev-respawn-guardian'),
        btnDevUnlockWind: document.getElementById('btn-dev-unlock-wind'),
        btnDevGuardianCs: document.getElementById('btn-dev-guardian-cs'),
        btnDevUnlockGhost: document.getElementById('btn-dev-unlock-ghost'),
        btnDevTpTitan: document.getElementById('btn-dev-tp-titan'),
        btnDevKillTitan: document.getElementById('btn-dev-kill-titan'),
        btnDevRespawnTitan: document.getElementById('btn-dev-respawn-titan'),
        btnDevSectCs: document.getElementById('btn-dev-sect-cs'),
        btnDevTpBashi: document.getElementById('btn-dev-tp-bashi'),
        btnDevKillBashi: document.getElementById('btn-dev-kill-bashi'),
        btnDevRespawnBashi: document.getElementById('btn-dev-respawn-bashi'),
        btnDevChiefIntroCs: document.getElementById('btn-dev-chief-intro-cs'),
        btnDevTpChief: document.getElementById('btn-dev-tp-chief'),
        btnDevKillChief: document.getElementById('btn-dev-kill-chief'),
        btnDevRespawnChief: document.getElementById('btn-dev-respawn-chief'),
        btnDevChiefWinCs: document.getElementById('btn-dev-chief-win-cs'),
        btnDevUnlockSpaceHand: document.getElementById('btn-dev-unlock-spacehand'),
        btnDevTpLv5: document.getElementById('btn-dev-tp-lv5'),
        btnDevTpLv6: document.getElementById('btn-dev-tp-lv6'),
        btnDevTpTimeGod: document.getElementById('btn-dev-tp-timegod'),
        btnDevTimeGodIntro: document.getElementById('btn-dev-timegod-intro'),
        btnDevTimeGodFate: document.getElementById('btn-dev-timegod-fate'),
        btnDevUnlockTimeAccel: document.getElementById('btn-dev-unlock-timeaccel'),
        btnDevTpLv7: document.getElementById('btn-dev-tp-lv7'),
        btnDevTpLv8: document.getElementById('btn-dev-tp-lv8'),
        btnDevTpBoundary: document.getElementById('btn-dev-tp-boundary'),
        btnDevKillBoundary: document.getElementById('btn-dev-kill-boundary'),
        btnDevRespawnBoundary: document.getElementById('btn-dev-respawn-boundary'),
        btnDevBoundaryExec: document.getElementById('btn-dev-boundary-exec'),
        btnDevTpLv20: document.getElementById('btn-dev-tp-lv20'),
        btnDevTpLv21: document.getElementById('btn-dev-tp-lv21'),
        btnDevTpLv22: document.getElementById('btn-dev-tp-lv22'),
        btnDevTpDragon: document.getElementById('btn-dev-tp-dragon'),
        btnDevKillDragon: document.getElementById('btn-dev-kill-dragon'),
        btnDevRespawnDragon: document.getElementById('btn-dev-respawn-dragon'),
        btnDevUnlockSwords: document.getElementById('btn-dev-unlock-swords'),
        comboSteps: [0, 1, 2].map((i) => document.getElementById(`combo-step-${i}`)),
        comboDmgs: [0, 1, 2].map((i) => document.getElementById(`combo-dmg-${i}`)),
      };
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._resizeOverlay());

      this.el.btnStart.addEventListener('click', () => {
        global.Sound.init();
        this.started = true;
        this.el.btnStart.blur();
        this.el.titleOverlay.classList.remove('active');
        this.el.hud.classList.remove('hidden');
        this.showToast('原初草原 3D · 左鍵或空白鍵揮出【召喚・劍】三連斬，右鍵拖曳旋轉視角');
      });

      this.el.btnAudio.addEventListener('click', () => {
        const on = global.Sound.toggle();
        this.el.btnAudio.textContent = on ? '🔊' : '🔇';
      });

      if (this.el.btnReplayStory) {
        this.el.btnReplayStory.addEventListener('click', () => {
          if (!this.storyteller) return;
          global.Sound.init();
          this.closeModal();
          this.paused = true;
          this.storyteller.start(true);
        });
      }

      this.el.btnBossTp.addEventListener('click', () => this._warpToBoss());
      this.el.btnVillageTp.addEventListener('click', () => this._warpToVillage());
      this.el.btnGuardianTp.addEventListener('click', () => this._warpToGuardian());
      if (this.el.btnGhostTp) this.el.btnGhostTp.addEventListener('click', () => this._warpToGhostGate());
      if (this.el.btnBashiTp) this.el.btnBashiTp.addEventListener('click', () => this._warpToBashi());
      if (this.el.btnChiefTp) this.el.btnChiefTp.addEventListener('click', () => this._warpToChief());
      if (this.el.btnTimeGodTp) this.el.btnTimeGodTp.addEventListener('click', () => this._warpToTimeGod());
      if (this.el.btnBoundaryTp) this.el.btnBoundaryTp.addEventListener('click', () => this._warpToBoundary());
      if (this.el.btnDragonTp) this.el.btnDragonTp.addEventListener('click', () => this._warpToDragon());
      if (this.el.btnGhostIntel) this.el.btnGhostIntel.addEventListener('click', () => this.toggleModal('intel'));
      if (this.el.btnCloseIntel) this.el.btnCloseIntel.addEventListener('click', () => this.closeModal());
      if (this.el.btnIntelGoGhost) this.el.btnIntelGoGhost.addEventListener('click', () => this._warpToGhostGate());
      if (this.el.btnIntelGoBashi) this.el.btnIntelGoBashi.addEventListener('click', () => this._warpToBashi());
      if (this.el.btnIntelGoChief) this.el.btnIntelGoChief.addEventListener('click', () => this._warpToChief());
      this.el.timeSlot.addEventListener('click', () => this._triggerTimeSlow());
      this.el.tpSlot.addEventListener('click', () => this._triggerTeleport());
      this.el.windSlot.addEventListener('click', () => this._triggerWindGust());
      if (this.el.swordsSlot) this.el.swordsSlot.addEventListener('click', () => this._triggerMyriadSwords());
      this.el.btnSkipCinema.addEventListener('click', () => {
        // Boss 攻擊受擊動畫（霸世連擊 / 鬼族族長 108 劍 / 守界者 66 刀處決）不可跳過，只允許跳過劇情過場
        if (
          (this.ghostSword108Cutscene && this.ghostSword108Cutscene.isPlaying()) ||
          (this.bashiComboCutscene && this.bashiComboCutscene.isPlaying()) ||
          (this.boundaryExecCutscene && this.boundaryExecCutscene.isPlaying())
        ) {
          return;
        }
        if (this.boundaryExecCutscene && this.boundaryExecCutscene.isPlaying()) {
          // 守界者 66 刀處決動畫不可跳過！
          return;
        }
        if (this.timeGodIntroCutscene && this.timeGodIntroCutscene.isPlaying()) {
          this.timeGodIntroCutscene.skip();
        } else if (this.timeGodFateCutscene && this.timeGodFateCutscene.isPlaying()) {
          this.timeGodFateCutscene.skip();
        } else if (this.chiefIntroCutscene && this.chiefIntroCutscene.isPlaying()) {
          this.chiefIntroCutscene.skip();
        } else if (this.chiefVictoryCutscene && this.chiefVictoryCutscene.isPlaying()) {
          this.chiefVictoryCutscene.skip();
        } else if (this.sectCutscene && this.sectCutscene.isPlaying()) {
          this.sectCutscene.skip();
        } else if (this.guardianCutscene && this.guardianCutscene.isPlaying()) {
          this.guardianCutscene.skip();
        } else {
          this.villageEvent.skipCutscene();
        }
      });
      this.el.btnEnhance.addEventListener('click', () => this.toggleModal('enhance'));
      this.el.hudEssencePill.addEventListener('click', () => this.toggleModal('enhance'));
      this.el.btnCloseEnhance.addEventListener('click', () => this.closeModal());
      this.el.enhanceOverlay.addEventListener('click', (e) => {
        if (e.target === this.el.enhanceOverlay) this.closeModal();
      });
      // 滑鼠停在升級面板任何區域（標題、精華列或遮罩背景）轉動滾輪都能上下滑動強化列表
      this.el.enhanceOverlay.addEventListener('wheel', (e) => {
        const list = this.el.upgradeChoices;
        if (!list) return;
        if (!list.contains(e.target)) {
          list.scrollTop += e.deltaY;
          e.preventDefault();
        }
      }, { passive: false });
      this.el.btnBag.addEventListener('click', () => this.toggleModal('bag'));
      this.el.btnCloseBag.addEventListener('click', () => this.closeModal());
      this.el.btnBestiary.addEventListener('click', () => this.toggleModal('bestiary'));
      this.el.btnCloseBestiary.addEventListener('click', () => this.closeModal());
      this.el.btnDismantleJunk.addEventListener('click', () => this._dismantleLowTier());

      // 作者面板事件綁定
      this.el.btnDev.addEventListener('click', () => this.toggleModal('dev'));
      this.el.btnCloseDev.addEventListener('click', () => this.closeModal());
      this.el.btnDevUnlock.addEventListener('click', () => this._tryUnlockDev());
      this.el.devPassInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this._tryUnlockDev();
      });
      this._bindDevActions();

      // 時間之力覺醒過場點擊快轉與關閉
      this.el.btnCutsceneContinue.addEventListener('click', (e) => {
        e.stopPropagation();
        this._closeTimePowerCutscene();
      });
      this.el.timeCutsceneOverlay.addEventListener('click', () => {
        if (this.modalOpen === 'cutscene') this._revealAllCutsceneLines();
      });

      const domEl = this.renderer.domElement;

      domEl.addEventListener('mousemove', (e) => {
        this.mouseNDC.x = (e.clientX / this.width) * 2 - 1;
        this.mouseNDC.y = -(e.clientY / this.height) * 2 + 1;

        if (this.input.rightDragging) {
          const dx = e.clientX - this.input.lastMouseX;
          const dy = e.clientY - this.input.lastMouseY;
          this.camYaw -= dx * 0.0065;
          this.camPitch = Math.max(-0.48, Math.min(1.35, this.camPitch + dy * 0.0055));
          this.input.lastMouseX = e.clientX;
          this.input.lastMouseY = e.clientY;
        }
      });

      domEl.addEventListener('mousedown', (e) => {
        if (!this.started || this.paused) return;
        global.Sound.init();
        if (e.button === 0) {
          this.mouseNDC.x = (e.clientX / this.width) * 2 - 1;
          this.mouseNDC.y = -(e.clientY / this.height) * 2 + 1;
          this.input.attackHeld = true;
          this.input.attackByMouse = true;
          this._triggerPlayerAttack(true);
        } else if (e.button === 2) {
          this.input.rightDragging = true;
          this.input.lastMouseX = e.clientX;
          this.input.lastMouseY = e.clientY;
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) {
          this.input.attackHeld = false;
          this.input.attackByMouse = false;
        } else if (e.button === 2) {
          this.input.rightDragging = false;
        }
      });

      domEl.addEventListener('wheel', (e) => {
        if (!this.started || this.paused) return;
        this.camDist = Math.max(7.2, Math.min(22, this.camDist + e.deltaY * 0.01));
      }, { passive: true });

      domEl.addEventListener('contextmenu', (e) => e.preventDefault());

      window.addEventListener('blur', () => {
        this.input.up = false;
        this.input.down = false;
        this.input.left = false;
        this.input.right = false;
        this.input.rotLeft = false;
        this.input.rotRight = false;
        this.input.attackHeld = false;
        this.input.rightDragging = false;
      });

      window.addEventListener('keydown', (e) => {
        const code = e.code;
        const k = (e.key || '').toLowerCase();
        const inInput = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA');

        if (code === 'Escape' || k === 'escape') {
          if (this.modalOpen) this.closeModal();
          return;
        }
        if (inInput) return; // 在作者面板輸入密碼或數值時不觸發任何遊戲熱鍵

        if (this.storyteller && this.storyteller.active) {
          this.storyteller.handleKeyDown(e);
          return;
        }

        if (!this.started) {
          if (code === 'Enter' || code === 'Space' || k === 'enter' || k === ' ') {
            e.preventDefault();
            this.el.btnStart.click();
          }
          return;
        }

        if (code === 'F9') {
          e.preventDefault();
          this.toggleModal('dev');
          return;
        }

        if (this.boundaryExecCutscene && this.boundaryExecCutscene.isPlaying()) {
          // 守界者 66 刀處決動畫不可跳過！
          return;
        }
        if (this.timeGodIntroCutscene && this.timeGodIntroCutscene.isPlaying()) {
          if (code === 'Escape' || k === 'escape') this.timeGodIntroCutscene.skip();
          return;
        }
        if (this.timeGodFateCutscene && this.timeGodFateCutscene.isPlaying()) {
          if (code === 'Escape' || k === 'escape') this.timeGodFateCutscene.skip();
          return;
        }
        if (this.ghostSword108Cutscene && this.ghostSword108Cutscene.isPlaying()) {
          return; // 鬼族族長 108 劍攻擊動畫禁止按 Esc 跳過
        }
        if (this.chiefIntroCutscene && this.chiefIntroCutscene.isPlaying()) {
          if (code === 'Escape' || k === 'escape') this.chiefIntroCutscene.skip();
          return;
        }
        if (this.chiefVictoryCutscene && this.chiefVictoryCutscene.isPlaying()) {
          if (code === 'Escape' || k === 'escape') this.chiefVictoryCutscene.skip();
          return;
        }
        if (this.bashiComboCutscene && this.bashiComboCutscene.isPlaying()) {
          return; // 霸世連擊攻擊動畫禁止按 Esc 跳過
        }
        if (this.sectCutscene && this.sectCutscene.isPlaying()) {
          if (code === 'Escape' || k === 'escape') this.sectCutscene.skip();
          return;
        }
        if (this.guardianCutscene && this.guardianCutscene.isPlaying()) {
          if (code === 'Escape' || k === 'escape') this.guardianCutscene.skip();
          return;
        }

        if (this.villageEvent && this.villageEvent.isCutscenePlaying()) {
          if (code === 'Escape' || k === 'escape') this.villageEvent.skipCutscene();
          return;
        }

        if (this.modalOpen === 'cutscene') {
          if (code === 'Space' || code === 'Enter' || k === ' ' || k === 'enter') {
            e.preventDefault();
            if (this.el.btnCutsceneContinue.classList.contains('visible')) {
              this._closeTimePowerCutscene();
            } else {
              this._revealAllCutsceneLines();
            }
          }
          return;
        }

        if (this.modalOpen === 'enhance') {
          const digitMap = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5 };
          let visPos = -1;
          if (code in digitMap) visPos = digitMap[code];
          else if (['1', '2', '3', '4', '5', '6'].includes(k)) visPos = Number(k) - 1;
          if (visPos >= 0 && this._visibleUpgradeIndices && visPos < this._visibleUpgradeIndices.length) {
            e.preventDefault();
            this._selectUpgrade(this._visibleUpgradeIndices[visPos]);
            return;
          }
        }
        if (code === 'KeyU' || k === 'u') {
          e.preventDefault();
          this.toggleModal('enhance');
          return;
        }
        if (code === 'KeyB' || code === 'Tab' || k === 'b' || k === 'tab') {
          e.preventDefault();
          this.toggleModal('bag');
          return;
        }
        if (code === 'KeyH' || k === 'h') {
          e.preventDefault();
          this.toggleModal('bestiary');
          return;
        }
        if (code === 'KeyG' || k === 'g') {
          e.preventDefault();
          this._warpToBoss();
          return;
        }
        if (code === 'KeyV' || k === 'v') {
          if (this.world.expanded) {
            e.preventDefault();
            this._warpToVillage();
          }
          return;
        }
        if (code === 'KeyY' || k === 'y') {
          if (this.world.beyondVillageExpanded) {
            e.preventDefault();
            this._warpToGuardian();
          }
          return;
        }
        if (code === 'KeyK' || k === 'k') {
          if (this.world.ghostRealmExpanded) {
            e.preventDefault();
            this._warpToGhostGate();
          }
          return;
        }
        if (code === 'KeyM' || k === 'm') {
          if (this.world.ghostSectExpanded) {
            e.preventDefault();
            this._warpToBashi();
          }
          return;
        }
        if (code === 'KeyP' || k === 'p') {
          if (this.ghostChief) {
            e.preventDefault();
            this._warpToChief();
          }
          return;
        }
        if (code === 'KeyO' || k === 'o') {
          if (this.timeGod) {
            e.preventDefault();
            this._warpToTimeGod();
          }
          return;
        }
        if (code === 'KeyJ' || k === 'j') {
          if (this.boundaryKeeper) {
            e.preventDefault();
            this._warpToBoundary();
          }
          return;
        }
        if (code === 'KeyL' || k === 'l') {
          if (this.boneDragon) {
            e.preventDefault();
            this._warpToDragon();
          }
          return;
        }
        if (code === 'KeyN' || k === 'n') {
          if (this.ghostIntelUnlocked) {
            e.preventDefault();
            this.toggleModal('intel');
          }
          return;
        }
        if (this.paused) return;

        if (code === 'KeyT' || k === 't') {
          e.preventDefault();
          if (!this.player.timeAccelUnlocked) {
            this._triggerTimeSlow();
          } else if (!this.tKeyDown) {
            // 解鎖【時間加速】後：短按 T 世界減速，長按 T (≥0.28s) 加快自身速度！
            this.tKeyDown = true;
            this.tHoldTimer = 0;
            this.tHoldTriggered = false;
          }
          return;
        }
        if (code === 'KeyR' || k === 'r') {
          e.preventDefault();
          if (!this.player.spaceHandUnlocked) {
            this._triggerTeleport();
          } else if (!this.rKeyDown) {
            // 解鎖【空間之手】後：短按 R 瞬間移動，長按 R (≥0.28s) 舉起敵人！
            this.rKeyDown = true;
            this.rHoldTimer = 0;
            this.rHoldTriggered = false;
          }
          return;
        }
        if (code === 'KeyF' || k === 'f') {
          e.preventDefault();
          this._triggerWindGust();
          return;
        }
        if (code === 'KeyX' || k === 'x') {
          e.preventDefault();
          this._triggerMyriadSwords();
          return;
        }

        // 使用 e.code 實體鍵位，即使開著中文輸入法（注音／全形）也能順暢移動！
        if (code === 'KeyW' || code === 'ArrowUp' || k === 'w') {
          if (code === 'ArrowUp') e.preventDefault();
          this.input.up = true;
        }
        if (code === 'KeyS' || code === 'ArrowDown' || k === 's') {
          if (code === 'ArrowDown') e.preventDefault();
          this.input.down = true;
        }
        if (code === 'KeyA' || code === 'ArrowLeft' || k === 'a') {
          if (code === 'ArrowLeft') e.preventDefault();
          this.input.left = true;
        }
        if (code === 'KeyD' || code === 'ArrowRight' || k === 'd') {
          if (code === 'ArrowRight') e.preventDefault();
          this.input.right = true;
        }
        if (code === 'KeyQ' || k === 'q') this.input.rotLeft = true;
        if (code === 'KeyE' || k === 'e') this.input.rotRight = true;

        if (code === 'Space' || code === 'KeyJ' || k === 'j') {
          e.preventDefault();
          this.input.attackHeld = true;
          this.input.attackByMouse = false;
          this._triggerPlayerAttack(false);
        }
        if (code === 'ShiftLeft' || code === 'ShiftRight' || e.key === 'Shift') {
          this._triggerDash();
        }
      });

      window.addEventListener('keyup', (e) => {
        const code = e.code;
        const k = (e.key || '').toLowerCase();
        if (code === 'KeyW' || code === 'ArrowUp' || k === 'w') this.input.up = false;
        if (code === 'KeyS' || code === 'ArrowDown' || k === 's') this.input.down = false;
        if (code === 'KeyA' || code === 'ArrowLeft' || k === 'a') this.input.left = false;
        if (code === 'KeyD' || code === 'ArrowRight' || k === 'd') this.input.right = false;
        if (code === 'KeyQ' || k === 'q') this.input.rotLeft = false;
        if (code === 'KeyE' || k === 'e') this.input.rotRight = false;
        if (code === 'Space' || code === 'KeyJ' || k === 'j') this.input.attackHeld = false;
        if (code === 'KeyR' || k === 'r') {
          if (this.rKeyDown) {
            this.rKeyDown = false;
            if (!this.rHoldTriggered && this.started && !this.paused) {
              this._triggerTeleport();
            }
            this.rHoldTimer = 0;
            this.rHoldTriggered = false;
          }
        }
        if (code === 'KeyT' || k === 't') {
          if (this.tKeyDown) {
            this.tKeyDown = false;
            if (!this.tHoldTriggered && this.started && !this.paused) {
              this._triggerTimeSlow();
            }
            this.tHoldTimer = 0;
            this.tHoldTriggered = false;
          }
        }
      });
    }

    // 說書人序章結束或略過後進入原初草原（若為遊戲中重溫則直接解除暫停）
    _onStorytellerFinish() {
      global.Sound.init();
      if (!this.started) {
        this.started = true;
        this.paused = false;
        this.el.titleOverlay.classList.remove('active');
        this.el.hud.classList.remove('hidden');
        this.showToast('原初草原 3D · 左鍵或空白鍵揮出【召喚・劍】三連斬，右鍵拖曳旋轉視角');
      } else {
        this.paused = false;
      }
    }

    // 依鏡頭朝向計算 3D 世界平面移動向量
    _getMoveVector() {
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      let mx = 0;
      let mz = 0;
      if (this.input.up) { mx += fwdX; mz += fwdZ; }
      if (this.input.down) { mx -= fwdX; mz -= fwdZ; }
      if (this.input.right) { mx += rightX; mz += rightZ; }
      if (this.input.left) { mx -= rightX; mz -= rightZ; }

      const len = Math.hypot(mx, mz);
      if (len > 0) {
        mx /= len;
        mz /= len;
      }
      return { x: mx, z: mz };
    }

    // 計算出劍瞄準方向（滑鼠射線地面交點＋近距離敵人貼心軟鎖定）
    _resolveAttackYaw(useMouse) {
      if (useMouse) {
        this.raycaster.setFromCamera(this.mouseNDC, this.camera);
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.player.y);
        const hit = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(plane, hit)) {
          const dx = hit.x - this.player.x;
          const dz = hit.z - this.player.z;
          if (Math.hypot(dx, dz) > 0.35) {
            return Math.atan2(dx, dz);
          }
        }
      }

      // 鍵盤出劍或游標太近：優先自動微調面向 8 公尺內最近的魔物或區域 Boss
      let nearest = null;
      let bestDist = 8.2;
      for (const m of this.monsters) {
        if (m.dead) continue;
        const d = Math.hypot(m.x - this.player.x, m.z - this.player.z);
        if (d < bestDist) {
          bestDist = d;
          nearest = m;
        }
      }
      if (this.boss && !this.boss.dead && this.boss.jumpY < 8) {
        const bd = Math.hypot(this.boss.x - this.player.x, this.boss.z - this.player.z) - this.boss.radius;
        if (bd < bestDist) {
          bestDist = bd;
          nearest = this.boss;
        }
      }
      if (this.worldGuardian && !this.worldGuardian.dead && this.worldGuardian.jumpY < 12) {
        const gd = Math.hypot(this.worldGuardian.x - this.player.x, this.worldGuardian.z - this.player.z) - this.worldGuardian.radius;
        if (gd < bestDist) {
          bestDist = gd;
          nearest = this.worldGuardian;
        }
      }
      if (this.ghostTitan && !this.ghostTitan.dead) {
        const td = Math.hypot(this.ghostTitan.x - this.player.x, this.ghostTitan.z - this.player.z) - this.ghostTitan.radius;
        if (td < bestDist) {
          bestDist = td;
          nearest = this.ghostTitan;
        }
      }
      if (this.bashi && !this.bashi.dead && this.bashi.jumpY < 10) {
        const hd = Math.hypot(this.bashi.x - this.player.x, this.bashi.z - this.player.z) - this.bashi.radius;
        if (hd < bestDist) {
          bestDist = hd;
          nearest = this.bashi;
        }
      }
      if (this.ghostChief && !this.ghostChief.dead) {
        const cd = Math.hypot(this.ghostChief.x - this.player.x, this.ghostChief.z - this.player.z) - this.ghostChief.radius;
        if (cd < bestDist) {
          bestDist = cd;
          nearest = this.ghostChief;
        }
      }
      if (this.timeGod && !this.timeGod.dead) {
        const tgd = Math.hypot(this.timeGod.x - this.player.x, this.timeGod.z - this.player.z) - this.timeGod.radius;
        if (tgd < bestDist) {
          bestDist = tgd;
          nearest = this.timeGod;
        }
      }
      if (this.boundaryKeeper && !this.boundaryKeeper.dead) {
        const bkd = Math.hypot(this.boundaryKeeper.x - this.player.x, this.boundaryKeeper.z - this.player.z) - this.boundaryKeeper.radius;
        if (bkd < bestDist) {
          bestDist = bkd;
          nearest = this.boundaryKeeper;
        }
      }
      if (this.boneDragon && !this.boneDragon.dead) {
        const bdd = Math.hypot(this.boneDragon.x - this.player.x, this.boneDragon.z - this.player.z) - this.boneDragon.radius;
        if (bdd < bestDist) {
          bestDist = bdd;
          nearest = this.boneDragon;
        }
      }
      if (this.villageEvent && this.villageEvent.soldiers.length > 0) {
        for (const s of this.villageEvent.soldiers) {
          if (s.dead) continue;
          const sd = Math.hypot(s.x - this.player.x, s.z - this.player.z);
          if (sd < bestDist) {
            bestDist = sd;
            nearest = s;
          }
        }
      }
      if (nearest) {
        return Math.atan2(nearest.x - this.player.x, nearest.z - this.player.z);
      }
      return this.player.facingYaw;
    }

    // 按 G 或點擊按鈕快速前往區域 Boss【大自然精靈】
    _warpToBoss() {
      if (!this.started) return;
      if (this.modalOpen) this.closeModal();
      if (this.boss.dead) {
        this.showToast(`大自然精靈正在凝聚重生中，剩餘 ${Math.ceil(this.bossRespawnTimer)} 秒（已傳送至北方領地）`);
      } else {
        this.showToast('已傳送至北方原野，直面區域 BOSS【大自然精靈】！');
      }
      this.player.x = this.boss.spawnX;
      this.player.z = this.boss.spawnZ + 16;
      this.player.y = this.world.getHeight(this.player.x, this.player.z);
      this.player.facingYaw = Math.PI;
      this.camYaw = 0;
      this.camLookTarget.set(this.player.x, this.player.y + 1.5, this.player.z);
      global.Sound.playDash();
    }

    // 按 V 或點擊按鈕前往晨霧村莊（展開大地圖後解鎖）
    _warpToVillage() {
      if (!this.started || !this.world.expanded) return;
      if (this.modalOpen) this.closeModal();
      this.player.x = 0;
      this.player.z = -316;
      this.player.y = this.world.getHeight(0, -316);
      this.player.facingYaw = Math.PI;
      this.camYaw = 0;
      this.camLookTarget.set(this.player.x, this.player.y + 1.5, this.player.z);
      this.showToast('已抵達【晨霧村莊】· 這裡是和平的安全區，村民們正靜靜生活著');
      global.Sound.playDash();
    }

    // 按 Y 或點擊按鈕前往古神遺境挑戰高階 BOSS【世界守衛者】
    _warpToGuardian() {
      if (!this.started || !this.world.beyondVillageExpanded) return;
      if (this.modalOpen) this.closeModal();
      if (this.worldGuardian && this.worldGuardian.dead) {
        this.showToast(`世界守衛者正在凝聚重生中，剩餘 ${Math.ceil(this.guardianRespawnTimer)} 秒（已傳送至古神遺境）`);
      } else {
        this.showToast('已傳送至【古神遺境】，直面高階領主【世界守衛者】！');
      }
      const gx = this.worldGuardian ? this.worldGuardian.spawnX : 0;
      const gz = this.worldGuardian ? this.worldGuardian.spawnZ + 27 : -618;
      this.player.x = gx;
      this.player.z = gz;
      this.player.y = this.world.getHeight(gx, gz);
      this.player.facingYaw = Math.PI;
      this.camYaw = 0;
      this.camLookTarget.set(this.player.x, this.player.y + 1.5, this.player.z);
      global.Sound.playDash();
    }

    // 取得《鬼族情報》並展開北方【陰魂鬼域・鬼門關】與守門人【鬼族泰坦】
    _unlockGhostRealmAndIntel() {
      this.ghostIntelUnlocked = true;
      if (!this.world.ghostRealmExpanded) {
        this.world.expandGhostRealm();
      }
      if (!this.ghostTitan && global.GhostTitanBoss3D) {
        this.ghostTitan = new global.GhostTitanBoss3D(this.scene, 0, -868, this.world);
      }
      if (this.el.btnGhostTp) this.el.btnGhostTp.classList.remove('hidden');
      if (this.el.btnGhostIntel) this.el.btnGhostIntel.classList.remove('hidden');
    }

    // 按 K 或點擊按鈕強闖【陰魂鬼域・鬼門關】直面守門人【鬼族泰坦】
    _warpToGhostGate() {
      if (!this.started || !this.world.ghostRealmExpanded) return;
      if (this.modalOpen) this.closeModal();
      const tx = this.ghostTitan ? this.ghostTitan.spawnX : 0;
      const tz = this.ghostTitan ? this.ghostTitan.spawnZ + 32 : -836;
      const msg = this.ghostTitan && this.ghostTitan.dead
        ? `鬼族泰坦將於 ${Math.ceil(this.titanRespawnTimer)} 秒後重整旗鼓（已強闖至鬼門關前）`
        : '已強闖【陰魂鬼域・鬼門關】！前方守門人正是【鬼族泰坦】（按 N 可查閱鬼族情報）';
      this._teleportPlayerTo(tx, tz, msg);
    }

    // 破開鬼門展開【陰魂鬼族・宗門大殿前】並生成鬼族第一天驕【霸世】
    _unlockGhostSectAndBashi() {
      this._unlockGhostRealmAndIntel();
      if (!this.world.ghostSectExpanded) {
        this.world.expandGhostSect();
      }
      if (!this.bashi && global.BashiBoss3D) {
        this.bashi = new global.BashiBoss3D(this.scene, 0, -1088, this.world);
      }
      if (this.el.btnBashiTp) this.el.btnBashiTp.classList.remove('hidden');
      if (this.el.btnIntelGoBashi) this.el.btnIntelGoBashi.classList.remove('hidden');
    }

    // 嚴格互斥輔助：宗門大殿前同一時間只允許【霸世】或【鬼族族長】其中一人在場！
    _deactivateGhostChief() {
      if (!this.ghostChief) return;
      this.ghostChief._clearTelegraphs();
      this.ghostChief._clearBlackGround();
      this.ghostChief.dead = true;
      this.ghostChief.engaged = false;
      this.ghostChief.state = 'idle';
      this.ghostChief.castLabel = '';
      if (this.ghostChief.mesh) {
        this.ghostChief.mesh.visible = false;
        if (this.ghostChief.mesh.parent) this.scene.remove(this.ghostChief.mesh);
      }
    }

    _deactivateBashi() {
      if (!this.bashi) return;
      this.bashi._clearTelegraphs();
      this.bashi.dead = true;
      this.bashi.engaged = false;
      this.bashi.state = 'idle';
      this.bashi.castLabel = '';
      if (this.bashi.mesh) {
        this.bashi.mesh.visible = false;
        if (this.bashi.mesh.parent) this.scene.remove(this.bashi.mesh);
      }
    }

    // 按 M 或點擊按鈕直闖宗門大殿挑戰【霸世】
    _warpToBashi() {
      if (!this.started || !this.world.ghostSectExpanded) return;
      if (this.modalOpen) this.closeModal();
      // 嚴格收起鬼族族長，避免要打霸世時族長直接出來亂入！
      this._deactivateGhostChief();
      if (this.bashi && this.bashi.dead && this.bashiRespawnTimer <= 0) {
        this.bashi.resetForRematch();
      }
      const bx = this.bashi ? this.bashi.spawnX : 0;
      const bz = this.bashi ? this.bashi.spawnZ + 26 : -1062;
      const msg = this.bashi && this.bashi.dead
        ? `鬼族第一天驕【霸世】將於 ${Math.ceil(this.bashiRespawnTimer)} 秒後重整戰意`
        : '已直闖【陰魂鬼族・宗門大殿前】！直面最強體修【霸世】！';
      this._teleportPlayerTo(bx, bz, msg);
    }

    _unlockGhostChief(spawnDormant) {
      this._unlockGhostSectAndBashi();
      if (!this.ghostChief && global.GhostChiefBoss3D) {
        this.ghostChief = new global.GhostChiefBoss3D(this.scene, 0, -1086, this.world);
        if (spawnDormant || (this.bashi && !this.bashi.dead)) {
          // 若霸世目前仍在殿前，先將族長休眠隱藏，絕不與霸世同時現身！
          this._deactivateGhostChief();
        }
      }
      if (this.el.btnChiefTp) this.el.btnChiefTp.classList.remove('hidden');
      if (this.el.btnIntelGoChief) this.el.btnIntelGoChief.classList.remove('hidden');
    }

    _warpToChief() {
      if (!this.started || !this.ghostChief) return;
      if (this.modalOpen) this.closeModal();
      // 嚴格收起霸世，避免打族長時霸世同時在場！
      this._deactivateBashi();
      if (this.ghostChief.dead && this.chiefRespawnTimer <= 0) {
        this.ghostChief.resetForRematch();
      }
      const msg = this.ghostChief.dead
        ? `鬼族族長將於 ${Math.ceil(this.chiefRespawnTimer)} 秒後重聚鬼氣`
        : '已直面終極主宰【鬼族族長】！小心四面八方勾魂球、108 劍鬼斬、200/s 追蹤鬼光與鬼地！';
      this._teleportPlayerTo(0, -1064, msg);
    }

    // 打敗鬼族族長並看完創世者卷軸後：解鎖【空間之手】並展開鬼族後方 Lv.5 & Lv.6 + 六級之外的時間之神聖殿！
    _unlockBeyondGhostSect() {
      this._unlockGhostChief(true);
      this.player.spaceHandUnlocked = true;
      if (!this.world.beyondSectExpanded) {
        this.world.expandBeyondGhostSect();
        for (let i = 0; i < 20; i++) this._spawnZoneMonster(5, -1178, -1325, 14);
        for (let i = 0; i < 20; i++) this._spawnZoneMonster(6, -1345, -1560, 14);
      }
      if (!this.timeGod && global.TimeGodBoss3D) {
        this.timeGod = new global.TimeGodBoss3D(this.scene, 0, -1700, this.world);
      }
      if (this.el.btnTimeGodTp) this.el.btnTimeGodTp.classList.remove('hidden');
    }

    _warpToTimeGod() {
      if (!this.started || !this.timeGod) return;
      if (this.modalOpen) this.closeModal();
      const msg = this.timeGod.erased
        ? '時間之神殘魂已被你以命運能力抹除存在（可往北進入 Lv.7／Lv.8 區域）'
        : '已抵達六級之外【時間聖殿】，直面九大古神之一【時間之神・殘魂】！';
      this._teleportPlayerTo(0, -1668, msg);
    }

    // 抹除時間之神殘魂後：展開七、八級小怪區域（時隙回廊 Lv.7 & 命運星海 Lv.8）、解鎖【時間加速】(長按 T)，並於北方死門出現新 BOSS【守界者】！
    _unlockBeyondTimeGod() {
      this._unlockBeyondGhostSect();
      this.player.timePowerUnlocked = true;
      this.player.timeAccelUnlocked = true;
      if (!this.world.beyondTimeExpanded) {
        this.world.expandBeyondTimeGod();
        for (let i = 0; i < 20; i++) this._spawnZoneMonster(7, -1835, -2015, 14);
        for (let i = 0; i < 20; i++) this._spawnZoneMonster(8, -2035, -2215, 14);
      }
      if (!this.boundaryKeeper && global.BoundaryKeeperBoss3D) {
        this.boundaryKeeper = new global.BoundaryKeeperBoss3D(this.scene, 0, -2340, this.world);
      }
      if (this.el.btnBoundaryTp) this.el.btnBoundaryTp.classList.remove('hidden');
    }

    _warpToBoundary() {
      if (!this.started || !this.boundaryKeeper) return;
      if (this.modalOpen) this.closeModal();
      const msg = this.boundaryKeeper.dead
        ? `守界者將於 ${Math.ceil(this.boundaryRespawnTimer)} 秒後重新凝聚傀儡身軀`
        : '已抵達死寂大陸邊界【守界死門】！孤高劍客傀儡【守界者】正擋在死寂大陸之前！';
      this._teleportPlayerTo(0, -2308, msg);
    }

    // 擊敗【守界者】後：開啟死寂大陸 Lv.20 / Lv.21 / Lv.22 高階練等區域，並在寂滅深陸生成絕地巨獸【萬骸骨龍・燼滅】！
    _unlockDeadContinent() {
      this._unlockBeyondTimeGod();
      if (!this.world.deadContinentExpanded) {
        this.world.expandDeadContinent();
        for (let i = 0; i < 16; i++) this._spawnZoneMonster(20, -2480, -2640, 14);
        for (let i = 0; i < 16; i++) this._spawnZoneMonster(21, -2680, -2840, 14);
        for (let i = 0; i < 16; i++) this._spawnZoneMonster(22, -2880, -3030, 14);
      }
      if (!this.boneDragon && global.BoneDragonBoss3D) {
        this.boneDragon = new global.BoneDragonBoss3D(this.scene, 0, -2980, this.world);
      }
      if (this.el.btnDragonTp) this.el.btnDragonTp.classList.remove('hidden');
    }

    _warpToDragon() {
      if (!this.started || !this.boneDragon) return;
      if (this.modalOpen) this.closeModal();
      const msg = this.boneDragon.dead
        ? `萬骸骨龍將於 ${Math.ceil(this.dragonRespawnTimer)} 秒後於寂滅深陸重新拼組骸骨`
        : '已抵達寂滅深陸骨坑！絕地第一巨獸【萬骸骨龍・燼滅】(HP 22000) 正在前方咆哮！';
      this._teleportPlayerTo(0, -2942, msg);
    }

    // 按 X 施展管理權能進化【萬劍召喚】：背後展開十數把星輝光劍懸浮成陣，自動齊射鎖定前方敵人！
    _triggerMyriadSwords() {
      if (!this.started || this.paused) return;
      if (this.villageEvent && this.villageEvent.isCutscenePlaying()) return;
      const yaw = this._resolveAttackYaw(true);
      const res = this.player.tryMyriadSwords(yaw);
      if (res.status === 'locked') {
        this.showToast('尚未解鎖管理權能進化【萬劍召喚】！請前往死寂大陸擊敗【萬骸骨龍・燼滅】');
        global.Sound.playNoEnergy();
        return;
      }
      if (res.status === 'frozen') {
        this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, '❄ 時間禁止中無法施法', '#c084fc', 15);
        return;
      }
      if (res.status === 'cooldown') {
        this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, `萬劍冷卻 (${res.remaining.toFixed(1)}s)`, '#fde047', 15);
        global.Sound.playNoEnergy();
        return;
      }
      if (res.status === 'no_energy') {
        this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, `需要 ${res.cost} 能量!`, '#fde047', 15);
        global.Sound.playNoEnergy();
        return;
      }

      const dmgPerSword = Math.round(this.player.getTotalDamage() * res.mult);
      global.Sound.playLevelUp();
      this.shakeTime = 0.2;
      this.shakePower = 0.3;
      this.vfxEffects.push(new MyriadSwords3D(this.scene, this, res.yaw, res.count, dmgPerSword));
      this.addFloatingText(this.player.x, this.player.y + 2.9, this.player.z, `⚔ 萬劍召喚 (${res.count} 劍齊發！)`, '#fde047', 20);
    }

    // 處理單把萬劍光劍命中任意敵人或 BOSS 的傷害結算
    _applyMyriadSwordHit(target, rawDamage, hx, hy, hz) {
      if (!target || target.dead) return;
      global.Sound.playHit(false, false);
      for (let k = 0; k < 4; k++) {
        this.spawnParticle(hx, hy, hz, k % 2 === 0 ? 0xfde047 : 0x67e8f9, 0.2, 0.35);
      }
      if (target === this.boneDragon) {
        const res = target.takeDamage(rawDamage, this);
        if (res) {
          this.addFloatingText(hx, hy + 1.2, hz, res.isCoreHit ? `${res.dmg} (核心!)` : `${res.dmg}`, res.isCoreBreak ? '#fde047' : '#67e8f9', 18);
          if (target.dead) this._onDragonKilled();
        }
      } else if (target === this.boundaryKeeper) {
        const res = target.takeDamage(rawDamage);
        if (res) {
          this.addFloatingText(hx, hy + 1.2, hz, `${res.dmg}`, '#67e8f9', 18);
          if (target.dead) this._onBoundaryKilled();
        }
      } else if (target === this.timeGod) {
        const res = target.takeDamage(rawDamage);
        if (res) {
          this.addFloatingText(hx, hy + 1.2, hz, `${res.dmg}`, '#fde047', 18);
          if (res.reachedThreshold) this._onTimeGodThresholdReached();
        }
      } else if (target === this.ghostChief) {
        const res = target.takeDamage(rawDamage, false);
        if (res) {
          this.addFloatingText(hx, hy + 1.2, hz, `${res.dmg}`, '#e879f9', 18);
          if (target.dead) this._onChiefKilled();
        }
      } else if (target === this.bashi) {
        const res = target.takeDamage(rawDamage);
        if (res) {
          this.addFloatingText(hx, hy + 1.2, hz, `${res.dmg}`, '#fda4af', 18);
          if (target.dead) this._onBashiKilled();
        }
      } else if (target === this.ghostTitan) {
        const res = target.takeDamage(rawDamage);
        if (res) {
          this.addFloatingText(hx, hy + 1.2, hz, `${res.dmg}`, '#f0abfc', 18);
          if (target.dead) this._onTitanKilled();
        }
      } else if (target === this.worldGuardian) {
        const res = target.takeDamage(rawDamage, !this.guardianFirstKilled);
        if (res) {
          this.addFloatingText(hx, hy + 1.2, hz, `${res.dmg}`, '#fde047', 18);
          if (target.dead) this._onGuardianKilled();
        }
      } else if (target === this.boss) {
        const res = target.takeDamage(rawDamage, this);
        if (res) {
          this.addFloatingText(hx, hy + 1.2, hz, `${res.dmg}`, '#d9f99d', 18);
          if (target.dead) this._onBossKilled();
        }
      } else if (this.villageEvent && this.villageEvent.soldiers && this.villageEvent.soldiers.includes(target)) {
        const res = target.takeDamage(rawDamage, 0, 0, 1.5);
        this.addFloatingText(hx, hy + 1.0, hz, `${res.dmg}`, '#67e8f9', 16);
        if (target.dead) this.villageEvent.onSoldierKilled(target);
      } else if (typeof target.takeDamage === 'function') {
        const res = target.takeDamage(rawDamage, 0, 0, 1.8, this);
        this.addFloatingText(hx, hy + 1.0, hz, `${res.dmg}`, '#67e8f9', 16);
        if (target.dead) this._onMonsterKilled(target);
      }
    }

    // 長按 T 施展【時間加速】（原本 1.5 倍速、持續 10 秒、消耗 200 能量，加快移動與揮劍攻速！）
    _triggerTimeAccel() {
      if (!this.started || this.paused) return;
      const res = this.player.tryTimeAccel();
      if (res.status === 'locked') {
        this.showToast('尚未掌握【時間加速】！請前往六級之外擊退【時間之神・殘魂】');
        global.Sound.playNoEnergy();
      } else if (res.status === 'active') {
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, '時間加速發動中!', '#fde047', 15);
      } else if (res.status === 'cooldown') {
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, `加速冷卻 (${res.remaining.toFixed(1)}s)`, '#7dd3fc', 15);
        global.Sound.playNoEnergy();
      } else if (res.status === 'low_max_energy') {
        this.showToast(`能量上限不足 ${res.cost}，請提升能量上限或升級【時間加速】減少耗能！`);
        global.Sound.playNoEnergy();
      } else if (res.status === 'no_energy') {
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, `需要 ${res.cost} 能量!`, '#fde047', 15);
        global.Sound.playNoEnergy();
      } else if (res.status === 'ok') {
        global.Sound.playTimeSlow();
        global.Sound.playDash();
        this.timeBurstFlash = 0.45;
        this.vfxEffects.push(new TimeBurst3D(this.scene, this.player.x, this.player.y, this.player.z));
        this.showToast(`⏩ 【時間加速】發動！自身速度提升至 ${res.speed.toFixed(1)} 倍，持續 ${res.duration.toFixed(1)} 秒！`);
        this.addFloatingText(this.player.x, this.player.y + 2.8, this.player.z, `⏩ 時間加速 ${res.speed.toFixed(1)}× (${res.duration.toFixed(1)}s)`, '#fde047', 20);
        for (let i = 0; i < 24; i++) {
          this.spawnParticle(this.player.x, this.player.y + 1.2, this.player.z, i % 2 === 0 ? 0xfde047 : 0x38bdf8, 0.25, 0.7);
        }
      }
    }

    // 長按 R 施展【空間之手】：直接用空間法則把前方敵人高高舉到半空中定身！
    _triggerSpaceHand() {
      if (!this.started || this.paused) return;
      let yaw = this.player.facingYaw;
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.player.y);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(plane, hit)) {
        const dx = hit.x - this.player.x;
        const dz = hit.z - this.player.z;
        if (Math.hypot(dx, dz) > 0.35) yaw = Math.atan2(dx, dz);
      }

      const res = this.player.trySpaceHand(yaw);
      if (res.status === 'locked') {
        this.showToast('尚未解鎖【空間之手】！請擊敗【鬼族族長】並進入大殿尋回創世者卷軸');
        global.Sound.playNoEnergy();
        return;
      }
      if (res.status === 'cooldown') {
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, `空間之手冷卻 (${res.remaining.toFixed(1)}s)`, '#38bdf8', 15);
        global.Sound.playNoEnergy();
        return;
      }
      if (res.status === 'no_energy') {
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, `空間之手需要 ${res.cost} 能量!`, '#38bdf8', 15);
        global.Sound.playNoEnergy();
        return;
      }

      global.Sound.playTeleport();
      this.tpFlash = 0.25;
      this.shakeTime = 0.16;
      this.shakePower = 0.26;

      // 抓取前方 24 公尺扇形內最多 6 名敵人（包含小怪、鬼兵與各路 Boss！）直接舉上高空！
      const candidates = [];
      const checkTarget = (t, priority) => {
        if (!t || t.dead) return;
        const dx = t.x - this.player.x;
        const dz = t.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 24 + (t.radius || 1)) return;
        const ang = Math.atan2(dx, dz);
        let diff = ang - res.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= 1.25 || dist < (t.radius || 1) + 4.0) {
          candidates.push({ target: t, score: dist - priority * 10 });
        }
      };

      for (const m of this.monsters) checkTarget(m, 0);
      if (this.villageEvent && this.villageEvent.soldiers.length > 0) {
        for (const s of this.villageEvent.soldiers) checkTarget(s, 0);
      }
      checkTarget(this.boss, 2);
      checkTarget(this.worldGuardian, 2);
      checkTarget(this.ghostTitan, 2);
      checkTarget(this.bashi, 2);
      checkTarget(this.ghostChief, 3);
      checkTarget(this.timeGod, 3);
      checkTarget(this.boundaryKeeper, 3);
      checkTarget(this.boneDragon, 3);

      candidates.sort((a, b) => a.score - b.score);
      const picked = candidates.slice(0, 6);
      picked.forEach((item, idx) => {
        const t = item.target;
        this.vfxEffects.push(new SpaceHandLift3D(this.scene, t, res.duration, this, idx, picked.length));
        this.addFloatingText(t.x, t.y + 4.2, t.z, `✋ 空間巨手握住 (${res.duration.toFixed(1)}s)!`, '#38bdf8', 17);
        for (let k = 0; k < 10; k++) {
          this.spawnParticle(t.x + (Math.random() - 0.5) * 2, t.y + 1.5 + Math.random() * 2, t.z + (Math.random() - 0.5) * 2, k % 2 === 0 ? 0x38bdf8 : 0xfde047, 0.22, 0.55);
        }
      });

      if (picked.length > 0) {
        this.showToast(`【空間之手】巨掌握住 ${picked.length} 名敵人（${res.duration.toFixed(1)} 秒）！移動滑鼠即可把怪物轉來轉去甩動！`);
      } else {
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, '✋ 空間之手（前方無敵人）', '#7dd3fc', 15);
      }
    }

    // 按 T 施展【時間之力】（200 能量，套用目前流速、時長與冷卻）
    _triggerTimeSlow() {
      if (!this.started || this.paused) return;
      const res = this.player.tryTimeSlow();
      if (res === 'locked') {
        this.showToast('尚未解鎖【時間之力】！請先擊敗北方區域 BOSS【大自然精靈】');
        global.Sound.playNoEnergy();
      } else if (res === 'active') {
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, '時間之力發動中!', '#c084fc', 14);
      } else if (res === 'cooldown') {
        const cd = this.player.timeSlowCooldown.toFixed(1);
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, `時間冷卻中 (${cd}s)`, '#c4b5fd', 15);
        global.Sound.playNoEnergy();
      } else if (res === 'low_max_energy') {
        this.showToast(`能量上限不足 200（目前 ${this.player.getMaxEnergy()}），請透過增強面板提升能量上限或穿戴靈能飾品！`);
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, '上限不足 200 EN!', '#c084fc', 15);
        global.Sound.playNoEnergy();
      } else if (res === 'no_energy') {
        this.addFloatingText(this.player.x, this.player.y + 2.6, this.player.z, '需要 200 能量!', '#c084fc', 15);
        global.Sound.playNoEnergy();
      } else if (res === 'ok') {
        const sc = this.player.getTimeSlowScale().toFixed(2);
        const dur = this.player.getTimeSlowDuration().toFixed(1);
        global.Sound.playTimeSlow();
        // 啟動瞬間視覺大爆發：3D 時空穹頂衝擊波 + 全螢幕衝擊閃光 + 鏡頭微震
        this.timeBurstFlash = 0.78;
        this.shakeTime = 0.28;
        this.shakePower = 0.38;
        this.vfxEffects.push(new TimeBurst3D(this.scene, this.player.x, this.player.y, this.player.z));
        this.showToast(`【時間之力】發動！世界流速降至 ${sc} 倍，持續 ${dur} 秒`);
        this.addFloatingText(this.player.x, this.player.y + 2.8, this.player.z, `⏳ 時間領域 ${sc}x (${dur}s)`, '#e9d5ff', 20);
        for (let i = 0; i < 32; i++) {
          this.spawnParticle(this.player.x, this.player.y + 1.2, this.player.z, i % 2 === 0 ? 0xc084fc : 0xfde047, 0.28, 0.85);
        }
      }
    }

    // 按 R 施展【瞬間移動】（冷卻 15s / 最遠 30m / 耗能 50，朝滑鼠指向的 3D 地面瞬移）
    _triggerTeleport() {
      if (!this.started || this.paused) return;
      if (this.villageEvent && this.villageEvent.isCutscenePlaying()) return;

      // 射線求取滑鼠指向的地面座標
      let tx = this.player.x + Math.sin(this.player.facingYaw) * this.player.getTeleportRange() * 0.7;
      let tz = this.player.z + Math.cos(this.player.facingYaw) * this.player.getTeleportRange() * 0.7;
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.player.y);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(plane, hit)) {
        tx = hit.x;
        tz = hit.z;
      }

      const res = this.player.tryTeleport(tx, tz, this.world);
      if (res.status === 'locked') {
        this.showToast('尚未恢復【瞬間移動】！前往北方【晨霧村莊】解決陰魂鬼族事件即可喚醒');
        global.Sound.playNoEnergy();
      } else if (res.status === 'cooldown') {
        this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, `瞬移冷卻 (${res.remaining.toFixed(1)}s)`, '#7dd3fc', 15);
        global.Sound.playNoEnergy();
      } else if (res.status === 'no_energy') {
        this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, `需要 ${res.cost} 能量!`, '#7dd3fc', 15);
        global.Sound.playNoEnergy();
      } else if (res.status === 'ok') {
        global.Sound.playTeleport();
        this.tpFlash = 0.28;
        this.vfxEffects.push(new TeleportRift3D(this.scene, res.fromX, res.fromY, res.fromZ, 0x38bdf8));
        this.vfxEffects.push(new TeleportRift3D(this.scene, res.toX, res.toY, res.toZ, 0xfde047));
        for (let i = 0; i < 16; i++) {
          this.spawnParticle(res.fromX, res.fromY + 1.0, res.fromZ, 0x38bdf8, 0.2, 0.45);
          this.spawnParticle(res.toX, res.toY + 1.0, res.toZ, 0xfde047, 0.22, 0.5);
        }
      }
    }

    // 按 F 施展自然之神（小神）的能力【吹風】（無法升級，可將前方敵人擊退、吹飛 20 公尺）
    _triggerWindGust() {
      if (!this.started || this.paused) return;
      if (this.villageEvent && this.villageEvent.isCutscenePlaying()) return;

      let yaw = this.player.facingYaw;
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.player.y);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(plane, hit)) {
        const dx = hit.x - this.player.x;
        const dz = hit.z - this.player.z;
        if (Math.hypot(dx, dz) > 0.35) yaw = Math.atan2(dx, dz);
      }

      const res = this.player.tryWindGust(yaw);
      if (res.status === 'locked') {
        this.showToast('尚未獲得自然之神（小神）的能力【吹風】！請擊敗古神遺境的【世界守衛者】');
        global.Sound.playNoEnergy();
        return;
      }
      if (res.status === 'cooldown') {
        this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, `吹風冷卻 (${res.remaining.toFixed(1)}s)`, '#6ee7b7', 15);
        global.Sound.playNoEnergy();
        return;
      }
      if (res.status === 'no_energy') {
        this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, `需要 ${res.cost} 能量!`, '#6ee7b7', 15);
        global.Sound.playNoEnergy();
        return;
      }

      global.Sound.playGaleGust();
      this.shakeTime = 0.16;
      this.shakePower = 0.28;
      this.vfxEffects.push(new WindGust3D(this.scene, this.player.x, this.player.y, this.player.z, res.yaw));

      const dirX = Math.sin(res.yaw);
      const dirZ = Math.cos(res.yaw);
      for (let i = 0; i < 26; i++) {
        const spread = (Math.random() - 0.5) * 1.4;
        const a = res.yaw + spread;
        const r = 1.5 + Math.random() * 14;
        this.spawnParticle(
          this.player.x + Math.sin(a) * r,
          this.player.y + 0.6 + Math.random() * 1.6,
          this.player.z + Math.cos(a) * r,
          i % 2 === 0 ? 0x6ee7b7 : 0xe0f2fe,
          0.22 + Math.random() * 0.12,
          0.52
        );
      }

      // 物理積分：knockV *= 0.002^dt => 總位移 = v0 / (-ln(0.002)) = v0 / 6.2146，故 v0 = 20 * 6.2146 ≈ 124.3 精準吹飛 20 公尺！
      const pushDist = this.player.windPushDistance || 20;
      const pushSpeed = pushDist * 6.2146;
      const range = 18.0;
      const halfArc = 1.15;
      let blownCount = 0;

      const tryBlow = (target, heightOffset, canLift) => {
        if (!target || target.dead) return;
        if (target.jumpY && target.jumpY > 12) return;
        const dx = target.x - this.player.x;
        const dz = target.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        const radius = target.radius || 1.0;
        if (dist > range + radius) return;

        const angleTo = Math.atan2(dx, dz);
        let diff = angleTo - res.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        if (Math.abs(diff) <= halfArc || dist < radius + 3.5) {
          // 沿狂風方向混合微幅徑向推開，精準吹飛 20 公尺
          const nx = dist > 0.2 ? dx / dist : dirX;
          const nz = dist > 0.2 ? dz / dist : dirZ;
          let bx = dirX * 0.72 + nx * 0.28;
          let bz = dirZ * 0.72 + nz * 0.28;
          const bLen = Math.hypot(bx, bz) || 1;
          bx /= bLen;
          bz /= bLen;

          target.knockVx = bx * pushSpeed;
          target.knockVz = bz * pushSpeed;
          if (canLift) target.jumpVy = Math.max(target.jumpVy || 0, 6.8);
          blownCount += 1;
          this.addFloatingText(target.x, target.y + heightOffset, target.z, `🌬 吹飛 ${pushDist}m!`, '#6ee7b7', 16);
        }
      };

      for (const m of this.monsters) tryBlow(m, 2.3, true);
      if (this.villageEvent && this.villageEvent.soldiers.length > 0) {
        for (const s of this.villageEvent.soldiers) tryBlow(s, 2.4, true);
      }
      if (this.boss && !this.boss.dead) tryBlow(this.boss, 5.2, false);
      if (this.worldGuardian && !this.worldGuardian.dead) tryBlow(this.worldGuardian, 10.5, false);
      if (this.ghostTitan && !this.ghostTitan.dead) tryBlow(this.ghostTitan, 8.2, false);
      if (this.bashi && !this.bashi.dead) tryBlow(this.bashi, 3.2, false);
      if (this.ghostChief && !this.ghostChief.dead) tryBlow(this.ghostChief, 4.2, false);
      if (this.timeGod && !this.timeGod.dead) tryBlow(this.timeGod, 5.2, false);
      if (this.boundaryKeeper && !this.boundaryKeeper.dead) tryBlow(this.boundaryKeeper, 4.4, false);
      if (this.boneDragon && !this.boneDragon.dead) tryBlow(this.boneDragon, 6.2, false);

      if (blownCount > 0) {
        this.addFloatingText(this.player.x, this.player.y + 2.8, this.player.z, `🌬 吹風擊飛 ${blownCount} 名敵人!`, '#a7f3d0', 17);
      }
    }

    // Boss 造成傷害（可能致死，陣亡後於中央神印無痛滿血復活）
    damagePlayer(amount, pushX, pushZ) {
      const hit = this.player.takeDamage(amount, pushX, pushZ, true);
      if (!hit) return false;
      if (this.player.hp <= 0) {
        // 原地神格重聚復活於中央神印，保留所有等級與裝備
        this.player.hp = this.player.getMaxHp();
        this.player.energy = this.player.getMaxEnergy();
        this.player.x = 0;
        this.player.z = 4;
        this.player.y = this.world.getHeight(0, 4);
        this.player.knockVx = 0;
        this.player.knockVz = 0;
        this.player.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0, timeFreeze: 0, aging: 0 };
        this.boss.resetForRematch();
        if (this.worldGuardian && !this.worldGuardian.dead) this.worldGuardian.resetForRematch();
        if (this.ghostTitan && !this.ghostTitan.dead) this.ghostTitan.resetForRematch();
        if (this.bashi && !this.bashi.dead) this.bashi.resetForRematch();
        if (this.ghostChief && !this.ghostChief.dead) this.ghostChief.resetForRematch();
        if (this.timeGod && !this.timeGod.dead) {
          this.timeGod.resetForRematch();
          this.timeGod.setShackled(true);
        }
        if (this.boundaryKeeper && !this.boundaryKeeper.dead) {
          this.boundaryKeeper.resetForRematch();
        }
        if (this.boneDragon && !this.boneDragon.dead) {
          this.boneDragon.resetForRematch();
        }
        this.showToast('神格受創！已在中央神印重聚復活（等級與裝備全數保留，按 G / Y 可再次挑戰領主）');
        global.Sound.playLevelUp();
      }
      return true;
    }

    _populateInitialMonsters() {
      const starterAngles = [0.3, 1.55, 2.8, 4.05, 5.3];
      MONSTER_LIST.forEach((def, idx) => {
        const a = starterAngles[idx];
        const dist = 11.5 + (idx % 2) * 3.0;
        this.monsters.push(new Monster3D(this.scene, def.id, Math.cos(a) * dist, Math.sin(a) * dist, this.world));
      });

      while (this.monsters.length < this.maxMonsters) {
        this._spawnOneMonster(18);
      }
    }

    _spawnOneMonster(minDist) {
      const def = MONSTER_LIST[Math.floor(Math.random() * MONSTER_LIST.length)];
      const R = this.world.radius - 12;
      let x = 0;
      let z = 0;
      for (let tries = 0; tries < 16; tries++) {
        // 優先在玩家周邊中距離（16~58m）與全草原自然刷怪，並避開 Boss 領地正中央
        const useNear = Math.random() < 0.65;
        if (useNear) {
          const dist = (minDist || 18) + Math.random() * 40;
          const a = Math.random() * Math.PI * 2;
          x = this.player.x + Math.cos(a) * dist;
          z = this.player.z + Math.sin(a) * dist;
        } else {
          const dist = 12 + Math.sqrt(Math.random()) * (R - 12);
          const a = Math.random() * Math.PI * 2;
          x = Math.cos(a) * dist;
          z = Math.sin(a) * dist;
        }
        const inBounds = Math.hypot(x, z) < R;
        const farFromBoss = !this.boss || Math.hypot(x - this.boss.spawnX, z - this.boss.spawnZ) > 22;
        const farFromPlayer = Math.hypot(x - this.player.x, z - this.player.z) >= (minDist || 16);
        if (inBounds && farFromBoss && farFromPlayer) break;
      }
      this.monsters.push(new Monster3D(this.scene, def.id, x, z, this.world));
    }

    _triggerDash() {
      const mv = this._getMoveVector();
      if (this.player.tryDash(mv)) {
        global.Sound.playDash();
        for (let i = 0; i < 10; i++) {
          this.spawnParticle(this.player.x, this.player.y + 0.9, this.player.z, 0x7dd3fc, 0.2, 0.35);
        }
      }
    }

    _triggerPlayerAttack(useMouse) {
      const yaw = this._resolveAttackYaw(useMouse);
      const res = this.player.tryAttack(yaw);
      if (!res) return;
      if (res === 'no_energy') {
        global.Sound.playNoEnergy();
        this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, '能量不足!', '#7dd3fc', 14);
        return;
      }

      const move = res;
      global.Sound.playSlash(move.index);

      // 生成 3D 立體劍光弧
      this.slashes.push(new SlashEffect3D(this.scene, this.player.x, this.player.y, this.player.z, yaw, move));

      // 劍光星芒 3D 粒子
      for (let i = 0; i < (move.index === 2 ? 16 : 9); i++) {
        const spread = (Math.random() - 0.5) * move.arc;
        const a = yaw + spread;
        const r = move.range * (0.45 + Math.random() * 0.55);
        this.spawnParticle(
          this.player.x + Math.sin(a) * r,
          this.player.y + 0.8 + Math.random() * 0.8,
          this.player.z + Math.cos(a) * r,
          i % 2 === 0 ? move.colorPrimary : move.colorSecondary,
          move.index === 2 ? 0.22 : 0.16,
          0.36
        );
      }

      // 3D 扇形命中判定
      const rawDamage = Math.round(this.player.getTotalDamage() * move.multiplier);
      let hitAny = false;
      let hitArmored = false;

      for (const m of this.monsters) {
        if (m.dead) continue;
        const dx = m.x - this.player.x;
        const dz = m.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist > move.range + m.radius) continue;

        const angleToM = Math.atan2(dx, dz);
        let diff = angleToM - yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        if (Math.abs(diff) <= move.arc * 0.58 || dist < 1.8) {
          const nx = dx / (dist || 1);
          const nz = dz / (dist || 1);
          const { dmg, isArmored } = m.takeDamage(rawDamage, nx * move.knockback, nz * move.knockback, move.lift || 0, this);
          hitAny = true;
          if (isArmored) hitArmored = true;

          const color = isArmored ? '#fcd34d' : move.hexText;
          const size = move.index === 2 ? 21 : 16;
          const label = isArmored ? `${dmg} (硬化)` : `${dmg}`;
          this.addFloatingText(m.x + (Math.random() - 0.5) * 0.5, m.y + 2.1, m.z, label, color, size);

          for (let k = 0; k < (move.index === 2 ? 12 : 7); k++) {
            this.spawnParticle(m.x, m.y + 1.0, m.z, isArmored ? 0xfcd34d : move.colorSecondary, 0.18, 0.35);
          }

          if (m.dead) this._onMonsterKilled(m);
        }
      }

      // 檢查是否命中村莊保衛戰的 150 名陰魂鬼族士兵
      if (this.villageEvent && this.villageEvent.soldiers.length > 0) {
        for (const s of this.villageEvent.soldiers) {
          if (s.dead) continue;
          const dx = s.x - this.player.x;
          const dz = s.z - this.player.z;
          const dist = Math.hypot(dx, dz);
          if (dist > move.range + s.radius) continue;

          const angleToS = Math.atan2(dx, dz);
          let diff = angleToS - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.58 || dist < 1.8) {
            const nx = dx / (dist || 1);
            const nz = dz / (dist || 1);
            const { dmg } = s.takeDamage(rawDamage, nx * move.knockback, nz * move.knockback, move.lift || 0);
            hitAny = true;
            this.addFloatingText(s.x + (Math.random() - 0.5) * 0.5, s.y + 2.2, s.z, `${dmg}`, move.hexText, move.index === 2 ? 21 : 16);
            for (let k = 0; k < (move.index === 2 ? 10 : 6); k++) {
              this.spawnParticle(s.x, s.y + 1.0, s.z, 0xc084fc, 0.18, 0.35);
            }
            if (s.dead) this.villageEvent.onSoldierKilled(s);
          }
        }
      }

      // 檢查是否命中區域 BOSS【大自然精靈】
      if (this.boss && !this.boss.dead && this.boss.jumpY < 8) {
        const dx = this.boss.x - this.player.x;
        const dz = this.boss.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= move.range + this.boss.radius + 0.35) {
          const angleToB = Math.atan2(dx, dz);
          let diff = angleToB - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.62 || dist < this.boss.radius + 1.6) {
            const bRes = this.boss.takeDamage(rawDamage, this);
            if (bRes) {
              hitAny = true;
              if (bRes.isArmored) hitArmored = true;
              const color = bRes.isArmored ? '#fcd34d' : move.hexText;
              const size = move.index === 2 ? 23 : 18;
              const label = bRes.isArmored ? `${bRes.dmg} (硬化)` : `${bRes.dmg}`;
              this.addFloatingText(
                this.boss.x + (Math.random() - 0.5) * 1.4,
                this.boss.y + 4.8 + Math.random() * 0.6,
                this.boss.z,
                label, color, size
              );
              for (let k = 0; k < (move.index === 2 ? 14 : 8); k++) {
                this.spawnParticle(
                  this.boss.x + (Math.random() - 0.5) * 2.2,
                  this.boss.y + 2.4 + Math.random() * 1.4,
                  this.boss.z + (Math.random() - 0.5) * 2.2,
                  bRes.isArmored ? 0xfcd34d : move.colorSecondary,
                  0.22, 0.38
                );
              }
              if (this.boss.dead) this._onBossKilled();
            }
          }
        }
      }

      // 檢查是否命中高階 BOSS【世界守衛者】
      if (this.worldGuardian && !this.worldGuardian.dead && this.worldGuardian.jumpY < 12) {
        const dx = this.worldGuardian.x - this.player.x;
        const dz = this.worldGuardian.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= move.range + this.worldGuardian.radius + 0.6) {
          const angleToG = Math.atan2(dx, dz);
          let diff = angleToG - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.65 || dist < this.worldGuardian.radius + 2.0) {
            const gRes = this.worldGuardian.takeDamage(rawDamage, !this.guardianFirstKilled);
            if (gRes) {
              hitAny = true;
              if (gRes.isArmored) hitArmored = true;
              const color = gRes.isArmored ? '#fcd34d' : move.hexText;
              const size = move.index === 2 ? 25 : 19;
              const label = gRes.isArmored ? `${gRes.dmg} (硬化)` : `${gRes.dmg}`;
              this.addFloatingText(
                this.worldGuardian.x + (Math.random() - 0.5) * 2.4,
                this.worldGuardian.y + 9.5 + Math.random() * 0.8,
                this.worldGuardian.z,
                label, color, size
              );
              for (let k = 0; k < (move.index === 2 ? 18 : 10); k++) {
                this.spawnParticle(
                  this.worldGuardian.x + (Math.random() - 0.5) * 4.2,
                  this.worldGuardian.y + 4.0 + Math.random() * 3.0,
                  this.worldGuardian.z + (Math.random() - 0.5) * 4.2,
                  gRes.isArmored ? 0xfcd34d : move.colorSecondary,
                  0.28, 0.42
                );
              }
              if (this.worldGuardian.dead) this._onGuardianKilled();
            }
          }
        }
      }

      // 檢查是否命中鬼域守門人【鬼族泰坦】
      if (this.ghostTitan && !this.ghostTitan.dead) {
        const dx = this.ghostTitan.x - this.player.x;
        const dz = this.ghostTitan.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= move.range + this.ghostTitan.radius + 0.5) {
          const angleToT = Math.atan2(dx, dz);
          let diff = angleToT - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.65 || dist < this.ghostTitan.radius + 1.8) {
            const tRes = this.ghostTitan.takeDamage(rawDamage);
            if (tRes) {
              hitAny = true;
              this.addFloatingText(
                this.ghostTitan.x + (Math.random() - 0.5) * 1.8,
                this.ghostTitan.y + 6.8 + Math.random() * 0.6,
                this.ghostTitan.z,
                `${tRes.dmg}`, move.hexText, move.index === 2 ? 23 : 18
              );
              for (let k = 0; k < (move.index === 2 ? 14 : 8); k++) {
                this.spawnParticle(
                  this.ghostTitan.x + (Math.random() - 0.5) * 2.8,
                  this.ghostTitan.y + 3.2 + Math.random() * 2.0,
                  this.ghostTitan.z + (Math.random() - 0.5) * 2.8,
                  0xc084fc, 0.24, 0.4
                );
              }
              if (this.ghostTitan.dead) this._onTitanKilled();
            }
          }
        }
      }

      // 檢查是否命中鬼族第一天驕・最強體修【霸世】
      if (this.bashi && !this.bashi.dead && this.bashi.jumpY < 10) {
        const dx = this.bashi.x - this.player.x;
        const dz = this.bashi.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= move.range + this.bashi.radius + 0.5) {
          const angleToH = Math.atan2(dx, dz);
          let diff = angleToH - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.65 || dist < this.bashi.radius + 1.8) {
            const hRes = this.bashi.takeDamage(rawDamage);
            if (hRes) {
              hitAny = true;
              this.addFloatingText(
                this.bashi.x + (Math.random() - 0.5) * 1.1,
                this.bashi.y + 3.2 + Math.random() * 0.5,
                this.bashi.z,
                `${hRes.dmg}`, move.hexText, move.index === 2 ? 23 : 18
              );
              for (let k = 0; k < (move.index === 2 ? 14 : 8); k++) {
                this.spawnParticle(
                  this.bashi.x + (Math.random() - 0.5) * 1.8,
                  this.bashi.y + 1.5 + Math.random() * 1.2,
                  this.bashi.z + (Math.random() - 0.5) * 1.8,
                  0xf43f5e, 0.22, 0.38
                );
              }
              if (this.bashi.dead) this._onBashiKilled();
            }
          }
        }
      }

      // 檢查是否命中終極 BOSS【鬼族族長】
      if (this.ghostChief && !this.ghostChief.dead) {
        const dx = this.ghostChief.x - this.player.x;
        const dz = this.ghostChief.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= move.range + this.ghostChief.radius + 0.6) {
          const angleToC = Math.atan2(dx, dz);
          let diff = angleToC - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.65 || dist < this.ghostChief.radius + 2.0) {
            const cRes = this.ghostChief.takeDamage(rawDamage, false);
            if (cRes) {
              hitAny = true;
              this.addFloatingText(
                this.ghostChief.x + (Math.random() - 0.5) * 1.3,
                this.ghostChief.y + 4.4 + Math.random() * 0.6,
                this.ghostChief.z,
                `${cRes.dmg}`, move.hexText, move.index === 2 ? 25 : 19
              );
              for (let k = 0; k < (move.index === 2 ? 16 : 9); k++) {
                this.spawnParticle(
                  this.ghostChief.x + (Math.random() - 0.5) * 2.2,
                  this.ghostChief.y + 2.0 + Math.random() * 1.8,
                  this.ghostChief.z + (Math.random() - 0.5) * 2.2,
                  0xe879f9, 0.24, 0.42
                );
              }
              if (this.ghostChief.dead) this._onChiefKilled();
            }
          }
        }
      }

      // 檢查是否命中九大古神之一【時間之神・殘魂】（累計打掉 7000 血立即觸發切大號雙法相動畫！）
      if (this.timeGod && !this.timeGod.dead) {
        const dx = this.timeGod.x - this.player.x;
        const dz = this.timeGod.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= move.range + this.timeGod.radius + 0.8) {
          const angleToTG = Math.atan2(dx, dz);
          let diff = angleToTG - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.65 || dist < this.timeGod.radius + 2.2) {
            const tgRes = this.timeGod.takeDamage(rawDamage);
            if (tgRes) {
              hitAny = true;
              this.addFloatingText(
                this.timeGod.x + (Math.random() - 0.5) * 1.6,
                this.timeGod.y + 5.6 + Math.random() * 0.6,
                this.timeGod.z,
                `${tgRes.dmg}`, move.hexText, move.index === 2 ? 25 : 20
              );
              for (let k = 0; k < (move.index === 2 ? 16 : 9); k++) {
                this.spawnParticle(
                  this.timeGod.x + (Math.random() - 0.5) * 2.8,
                  this.timeGod.y + 2.5 + Math.random() * 2.2,
                  this.timeGod.z + (Math.random() - 0.5) * 2.8,
                  0xfde047, 0.25, 0.45
                );
              }
              if (tgRes.reachedThreshold) {
                this._onTimeGodThresholdReached();
              }
            }
          }
        }
      }

      // 檢查是否命中死寂邊界劍客傀儡【守界者】
      if (this.boundaryKeeper && !this.boundaryKeeper.dead) {
        const dx = this.boundaryKeeper.x - this.player.x;
        const dz = this.boundaryKeeper.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= move.range + this.boundaryKeeper.radius + 0.65) {
          const angleToBK = Math.atan2(dx, dz);
          let diff = angleToBK - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.65 || dist < this.boundaryKeeper.radius + 2.0) {
            const bkRes = this.boundaryKeeper.takeDamage(rawDamage);
            if (bkRes) {
              hitAny = true;
              this.addFloatingText(
                this.boundaryKeeper.x + (Math.random() - 0.5) * 1.4,
                this.boundaryKeeper.y + 4.4 + Math.random() * 0.6,
                this.boundaryKeeper.z,
                `${bkRes.dmg}`, move.hexText, move.index === 2 ? 24 : 19
              );
              for (let k = 0; k < (move.index === 2 ? 15 : 8); k++) {
                this.spawnParticle(
                  this.boundaryKeeper.x + (Math.random() - 0.5) * 2.2,
                  this.boundaryKeeper.y + 2.0 + Math.random() * 1.8,
                  this.boundaryKeeper.z + (Math.random() - 0.5) * 2.2,
                  0x67e8f9, 0.24, 0.42
                );
              }
              if (this.boundaryKeeper.dead) this._onBoundaryKilled();
            }
          }
        }
      }

      // 檢查是否命中死寂大陸絕地巨獸【萬骸骨龍・燼滅】（含二階餘燼核心判定！）
      if (this.boneDragon && !this.boneDragon.dead) {
        const dx = this.boneDragon.x - this.player.x;
        const dz = this.boneDragon.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= move.range + this.boneDragon.radius + 1.0) {
          const angleToBD = Math.atan2(dx, dz);
          let diff = angleToBD - yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          if (Math.abs(diff) <= move.arc * 0.68 || dist < this.boneDragon.radius + 2.4) {
            const bdRes = this.boneDragon.takeDamage(rawDamage, this);
            if (bdRes) {
              hitAny = true;
              const label = bdRes.isCoreHit ? `${bdRes.dmg} (核心!)` : `${bdRes.dmg}`;
              this.addFloatingText(
                this.boneDragon.x + (Math.random() - 0.5) * 2.4,
                this.boneDragon.y + (this.boneDragon.state === 'reassemble' ? 3.2 : 6.4) + Math.random() * 0.6,
                this.boneDragon.z,
                label, bdRes.isCoreHit || bdRes.isCoreBreak ? '#fde047' : move.hexText, move.index === 2 ? 25 : 20
              );
              for (let k = 0; k < (move.index === 2 ? 16 : 9); k++) {
                this.spawnParticle(
                  this.boneDragon.x + (Math.random() - 0.5) * 3.5,
                  this.boneDragon.y + 2.5 + Math.random() * 2.8,
                  this.boneDragon.z + (Math.random() - 0.5) * 3.5,
                  k % 2 === 0 ? 0xff6b00 : 0xe7e2d5, 0.28, 0.45
                );
              }
              if (this.boneDragon.dead) this._onDragonKilled();
            }
          }
        }
      }

      if (hitAny) {
        global.Sound.playHit(move.index === 2, hitArmored);
        this.shakeTime = move.index === 2 ? 0.14 : 0.07;
        this.shakePower = move.index === 2 ? 0.32 : 0.14;
        if (move.index === 2) this.hitstopTimer = 0.03;
      }
    }

    _spawnOneLv2Monster(minDist) {
      this._spawnZoneMonster(2, -142, -286, minDist);
    }

    _spawnZoneMonster(level, zMax, zMin, minDist) {
      const def = MONSTER_LIST[Math.floor(Math.random() * MONSTER_LIST.length)];
      let x = 0;
      let z = (zMax + zMin) / 2;
      for (let tries = 0; tries < 18; tries++) {
        z = zMax - Math.random() * (zMax - zMin);
        const cz = Math.max(this.world.northExtent, Math.min(0, z));
        const maxX = Math.sqrt(Math.max(25, this.world.radius * this.world.radius - (z - cz) * (z - cz))) - 14;
        x = (Math.random() * 2 - 1) * maxX;
        const farFromVillage = !this.world.isInVillageSafeZone(x, z);
        const farFromPlayer = Math.hypot(x - this.player.x, z - this.player.z) >= (minDist || 16);
        if (farFromVillage && farFromPlayer) break;
      }
      this.monsters.push(new Monster3D(this.scene, def.id, x, z, this.world, level));
    }

    // 打敗鬼族大長老後呼叫：散去村後灰霧，展開北方 Lv.3 暮色原野 & Lv.4 古神遺境，並生成高階 BOSS【世界守衛者】
    onVillageCleared() {
      if (this.villageEvent && this.villageEvent.stage !== 'cleared') {
        for (const s of this.villageEvent.soldiers) {
          if (s.mesh && s.mesh.parent) this.scene.remove(s.mesh);
        }
        this.villageEvent.soldiers = [];
        this.villageEvent.stage = 'cleared';
        if (this.el.invasionHud) this.el.invasionHud.classList.add('hidden');
      }
      if (!this.world.beyondVillageExpanded) {
        this.world.expandBeyondVillage();
        for (let i = 0; i < 20; i++) this._spawnZoneMonster(3, -408, -536, 14);
        for (let i = 0; i < 20; i++) this._spawnZoneMonster(4, -548, -708, 14);
      }
      if (!this.worldGuardian && global.WorldGuardianBoss3D) {
        this.worldGuardian = new global.WorldGuardianBoss3D(this.scene, 0, -645, this.world);
      }
      if (this.el.btnGuardianTp) {
        this.el.btnGuardianTp.classList.remove('hidden');
      }
    }

    _onMonsterKilled(m) {
      global.Sound.playKill();
      this.player.kills += 1;

      for (let i = 0; i < 16; i++) {
        this.spawnParticle(m.x, m.y + 0.9, m.z, i % 2 === 0 ? m.def.colorHex : m.def.accentHex, 0.24, 0.58);
      }

      // 3D 金色經驗光球（Lv.1 +1 / Lv.2 +2 / Lv.3 +3 / Lv.4 +4 EXP）
      const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
      orbMesh.position.set(m.x, m.y + 1.0, m.z);
      this.scene.add(orbMesh);
      this.expOrbs.push({
        mesh: orbMesh,
        x: m.x,
        y: m.y + 1.0,
        z: m.z,
        vy: 3.5,
        amount: m.expReward || m.def.exp,
        age: 0,
      });

      // 裝備掉落（等級越高掉率與裝等越高）
      const dropChance = m.level >= 4 ? 0.56 : m.level >= 3 ? 0.48 : m.level >= 2 ? 0.42 : 0.34;
      const guaranteed = this.player.kills === 2 && this.player.inventory.length === 0 && !this.player.equipped.weapon;
      if (guaranteed || Math.random() < dropChance) {
        const levelBonus = m.level >= 4 ? 6 : m.level >= 3 ? 4 : m.level >= 2 ? 2 : 0;
        const item = generateEquipment(this.player.level + levelBonus, guaranteed ? 'weapon' : null);
        this.lootDrops.push(new LootDrop3D(this.scene, item, m.x, m.z, this.world));
        global.Sound.playLoot(item.rarity.tier);
      }
    }

    _onBossKilled() {
      global.Sound.playLevelUp();
      this.player.kills += 1;
      this.shakeTime = 0.5;
      this.shakePower = 0.7;
      // 大自然精靈每半分鐘（30 秒）自動刷新一次
      this.bossRespawnTimer = this.bossRespawnDuration;

      if (!this.bossFirstKilled) {
        this.bossFirstKilled = true;
        // 1. 解鎖九大古神權能【時間之力】
        this.player.timePowerUnlocked = true;
        // 2. 展開大地圖：北方灰霧散開，通往 Lv.2 深層草原與晨霧村莊！
        this.world.expandWorld();
        this.el.btnVillageTp.classList.remove('hidden');
        // 立即於深層草原刷出首批 Lv.2 雙倍數值魔物
        for (let i = 0; i < 22; i++) {
          this._spawnOneLv2Monster(14);
        }
        this.showToast('擊敗大自然精靈！北方灰霧散開・大地圖展開，並覺醒古神權能【時間之力】(按 T)！');
        this.pushLootFeed(
          '⏳ <b>解鎖權能【時間之力】</b>（九大古神之一的能力：耗費 200 能量，世界 0.70× 流速 10.0 秒，冷卻 15.0 秒）',
          '#c084fc'
        );
        this.pushLootFeed(
          '🗺 <b>大地圖已展開！</b>沿北方大道穿越【深層草原 (Lv.2)】可抵達【晨霧村莊】（按 V 可快速傳送）',
          '#fde047'
        );
        // 0.7 秒後播映獲得【時間之力】的覺醒過場動畫
        setTimeout(() => {
          if (this.started) this._playTimePowerCutscene();
        }, 700);
      } else {
        this.showToast('再次擊敗【大自然精靈】！掉落高階神裝，30 秒後將重新刷新');
      }

      for (let i = 0; i < 45; i++) {
        this.spawnParticle(
          this.boss.x + (Math.random() - 0.5) * 4,
          this.boss.y + 1 + Math.random() * 4,
          this.boss.z + (Math.random() - 0.5) * 4,
          i % 3 === 0 ? 0xfde047 : i % 2 === 0 ? 0x65a30d : 0x7a4e32,
          0.35, 0.95
        );
      }

      // 大量經驗光球（共 30 EXP）
      for (let i = 0; i < 10; i++) {
        const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
        const ox = this.boss.x + (Math.random() - 0.5) * 3.5;
        const oz = this.boss.z + (Math.random() - 0.5) * 3.5;
        orbMesh.position.set(ox, this.boss.y + 2.2, oz);
        this.scene.add(orbMesh);
        this.expOrbs.push({ mesh: orbMesh, x: ox, y: this.boss.y + 2.2, z: oz, vy: 5 + Math.random() * 3, amount: 3, age: 0 });
      }

      // 必掉 2 件高稀有度神裝（史詩或古神遺物）
      for (let i = 0; i < 2; i++) {
        let item = generateEquipment(this.player.level + 3);
        let guard = 0;
        while (item.rarity.tier < 3 && guard < 25) {
          item = generateEquipment(this.player.level + 3);
          guard++;
        }
        this.lootDrops.push(new LootDrop3D(this.scene, item, this.boss.x + (i === 0 ? -1.8 : 1.8), this.boss.z, this.world));
      }
    }

    _onGuardianKilled() {
      this.player.kills += 1;
      // 第一次打敗【世界守衛者】時，進入 3D 實機運鏡下跪祈求動畫！
      if (!this.guardianFirstKilled && this.guardianCutscene && this.worldGuardian) {
        this.guardianFirstKilled = true;
        this.guardianCutscene.start(this.worldGuardian, () => {
          this._grantGuardianRewards(true);
        });
        return;
      }
      this._grantGuardianRewards(false);
    }

    _grantGuardianRewards(isFirst) {
      global.Sound.playLevelUp();
      this.shakeTime = 0.65;
      this.shakePower = 0.95;
      // 世界守衛者每 2 分鐘（120 秒）重生一次
      this.guardianRespawnTimer = this.guardianRespawnDuration;

      const firstUnlock = isFirst || !this.player.windUnlocked;
      this.player.windUnlocked = true;
      this._unlockGhostRealmAndIntel();

      if (firstUnlock) {
        this.showToast('擊敗【世界守衛者】！獲得 200 EXP、自然之神能力【吹風】(F) 與《鬼族情報》(按 N 查閱)！');
        this.pushLootFeed(
          '🌬 <b>獲得自然之神（小神）能力【吹風】</b>（按 F 施放・無法升級・可將前方敵人擊退吹飛 20 公尺）',
          '#6ee7b7'
        );
        this.pushLootFeed(
          '📖 <b>獲得【陰魂鬼族・機密情報】</b>（按 N 查閱）並開啟北方【陰魂鬼域・鬼門關】（按 K 強闖鬼族領地）！',
          '#e879f9'
        );
        this.pushLootFeed(
          '🌍 <b>擊敗世界守衛者！</b>獲得 200 EXP 與古神遺物裝備，守衛者將於 2 分鐘後重生',
          '#fde047'
        );
      } else {
        this.showToast('再次擊敗【世界守衛者】！獲得 200 經驗值與古神遺物，2 分鐘後將重新重生');
      }

      const gx = this.worldGuardian ? this.worldGuardian.x : 0;
      const gy = this.worldGuardian ? this.worldGuardian.y : 0;
      const gz = this.worldGuardian ? this.worldGuardian.z : -645;

      for (let i = 0; i < 70; i++) {
        this.spawnParticle(
          gx + (Math.random() - 0.5) * 8,
          gy + 1.5 + Math.random() * 9,
          gz + (Math.random() - 0.5) * 8,
          i % 3 === 0 ? 0xfde047 : i % 2 === 0 ? 0x6ee7b7 : 0x6c462e,
          0.45, 1.15
        );
      }

      // 爆出 200 經驗值（20 顆 × 10 EXP = 200 EXP）
      for (let i = 0; i < 20; i++) {
        const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
        const ox = gx + (Math.random() - 0.5) * 7.5;
        const oz = gz + (Math.random() - 0.5) * 7.5;
        orbMesh.position.set(ox, gy + 3.5, oz);
        this.scene.add(orbMesh);
        this.expOrbs.push({ mesh: orbMesh, x: ox, y: gy + 3.5, z: oz, vy: 6 + Math.random() * 4, amount: 10, age: 0 });
      }

      // 必掉 2 件古神遺物等級神裝
      for (let i = 0; i < 2; i++) {
        const item = generateEquipment(this.player.level + 6, null, 4);
        this.lootDrops.push(new LootDrop3D(this.scene, item, gx + (i === 0 ? -2.8 : 2.8), gz, this.world));
      }
      this._syncHud();
    }

    _onTitanKilled() {
      global.Sound.playLevelUp();
      this.player.kills += 1;
      this.shakeTime = 0.45;
      this.shakePower = 0.72;
      this.titanRespawnTimer = this.titanRespawnDuration;

      this.showToast('擊敗鬼門守門人【鬼族泰坦】！正如世界守衛者評價——「這傢伙弱的要命」！');
      this.pushLootFeed(
        '👹 <b>擊敗守門人【鬼族泰坦】！</b>獲得 120 EXP 與古神遺物（鬼門深處將於後續劇情開放）',
        '#e879f9'
      );

      const tx = this.ghostTitan ? this.ghostTitan.x : 0;
      const ty = this.ghostTitan ? this.ghostTitan.y : 0;
      const tz = this.ghostTitan ? this.ghostTitan.z : -868;

      for (let i = 0; i < 48; i++) {
        this.spawnParticle(
          tx + (Math.random() - 0.5) * 6,
          ty + 1.5 + Math.random() * 6,
          tz + (Math.random() - 0.5) * 6,
          i % 2 === 0 ? 0xc084fc : 0xfde047,
          0.35, 0.95
        );
      }

      // 爆出 120 EXP（12 顆 × 10 EXP）
      for (let i = 0; i < 12; i++) {
        const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
        const ox = tx + (Math.random() - 0.5) * 5.5;
        const oz = tz + (Math.random() - 0.5) * 5.5;
        orbMesh.position.set(ox, ty + 2.6, oz);
        this.scene.add(orbMesh);
        this.expOrbs.push({ mesh: orbMesh, x: ox, y: ty + 2.6, z: oz, vy: 5 + Math.random() * 3, amount: 10, age: 0 });
      }

      for (let i = 0; i < 2; i++) {
        const item = generateEquipment(this.player.level + 7, null, 4);
        this.lootDrops.push(new LootDrop3D(this.scene, item, tx + (i === 0 ? -2.2 : 2.2), tz, this.world));
      }

      // 首次打敗鬼族泰坦：破開鬼門、進入「強闖鬼族領地一刀一個 → 宗門大殿霸世登場」3D 動畫！
      if (!this.titanFirstKilled) {
        this.titanFirstKilled = true;
        this._unlockGhostSectAndBashi();
        if (this.sectCutscene && this.bashi) {
          this.sectCutscene.start(this.bashi, () => {
            this.showToast('鬼族第一天驕【霸世】攔住宗門大殿去路！小心罡拳氣浪、瞬身背拳與 250 傷連擊！');
            this.pushLootFeed(
              '🔥 <b>遭遇鬼族最強體修【霸世】</b>（HP 8000 / 攻 120 · 按 M 快速直闖大殿 · 按 N 查閱情報）',
              '#fb7185'
            );
            this._syncHud();
          });
        }
      }
      this._syncHud();
    }

    _onBashiKilled() {
      global.Sound.playLevelUp();
      this.player.kills += 1;
      this.shakeTime = 0.65;
      this.shakePower = 0.95;
      this.bashiRespawnTimer = this.bashiRespawnDuration;

      this.showToast('驚天之戰！你擊敗了鬼族第一天驕、最強體修【霸世】！獲得 350 EXP 與古神遺物！');
      this.pushLootFeed(
        '🔥 <b>擊敗鬼族第一天驕【霸世】！</b>獲得 350 EXP 與 2 件頂級古神遺物（2 分鐘後重生）',
        '#fde047'
      );

      const bx = this.bashi ? this.bashi.x : 0;
      const by = this.bashi ? this.bashi.y : 0;
      const bz = this.bashi ? this.bashi.z : -1088;

      for (let i = 0; i < 64; i++) {
        this.spawnParticle(
          bx + (Math.random() - 0.5) * 6,
          by + 1.0 + Math.random() * 4.5,
          bz + (Math.random() - 0.5) * 6,
          i % 2 === 0 ? 0xf43f5e : 0xfde047,
          0.36, 1.0
        );
      }

      // 爆出 350 EXP（25 顆 × 14 EXP = 350 EXP）
      for (let i = 0; i < 25; i++) {
        const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
        const ox = bx + (Math.random() - 0.5) * 6.5;
        const oz = bz + (Math.random() - 0.5) * 6.5;
        orbMesh.position.set(ox, by + 2.4, oz);
        this.scene.add(orbMesh);
        this.expOrbs.push({ mesh: orbMesh, x: ox, y: by + 2.4, z: oz, vy: 5.5 + Math.random() * 3.5, amount: 14, age: 0 });
      }

      for (let i = 0; i < 2; i++) {
        const item = generateEquipment(this.player.level + 9, null, 4);
        this.lootDrops.push(new LootDrop3D(this.scene, item, bx + (i === 0 ? -2.2 : 2.2), bz, this.world));
      }

      // 初次擊敗【霸世】後：觸發「霸世倒飛進大殿 → 怒吼 → 鬼族族長猛然瞬現面前」3D 動畫！
      if (!this.bashiFirstKilled) {
        this.bashiFirstKilled = true;
        this._unlockGhostChief(false);
        if (this.ghostChief && this.ghostChief.dead) {
          this.chiefRespawnTimer = 0;
          this.ghostChief.resetForRematch();
        }
        if (this.chiefIntroCutscene && this.ghostChief) {
          this.chiefIntroCutscene.start(this.bashi, this.ghostChief, () => {
            this.showToast('終極 BOSS【鬼族族長】猛然現身！HP 10000｜小心勾魂球(Shift閃)、108劍、追蹤鬼光與鬼地！');
            this.pushLootFeed(
              '👑 <b>終極主宰【鬼族族長】降臨！</b>按 P 快速直面族長 · 按 N 查閱完整鬼族情報',
              '#e879f9'
            );
            this._syncHud();
          });
        }
      }
      this._syncHud();
    }

    _onChiefKilled() {
      this.player.kills += 1;
      if (!this.chiefFirstKilled && this.chiefVictoryCutscene) {
        this.chiefFirstKilled = true;
        this.chiefVictoryCutscene.start(() => {
          this._grantChiefRewards(true);
        });
        return;
      }
      this._grantChiefRewards(false);
    }

    _grantChiefRewards(isFirst) {
      global.Sound.playLevelUp();
      this.shakeTime = 0.7;
      this.shakePower = 1.0;
      this.chiefRespawnTimer = this.chiefRespawnDuration;

      const firstUnlock = isFirst || !this.player.spaceHandUnlocked;
      this._unlockBeyondGhostSect();

      if (firstUnlock) {
        this.showToast('擊敗鬼族族長並讀完創世者卷軸！恢復記憶解鎖【空間之手】(長按 R 舉起敵人)，鬼族後方 Lv.5／Lv.6 區域已開放！');
        this.pushLootFeed(
          '✋ <b>空間法則進階【空間之手】已覺醒！</b>長按 <code>R</code> 可直接將敵人舉至半空（耗能 100 · 持續 3.0s；瞬間移動滿 20 級後可繼續升級 20 次！）',
          '#38bdf8'
        );
        this.pushLootFeed(
          '🌌 <b>鬼族後方已解封！</b>向北穿越宗門大殿兩側可進入【幽冥荒境 (Lv.5)】與【太古星淵 (Lv.6)】練等刷裝！',
          '#fde047'
        );
      } else {
        this.showToast('再次擊敗【鬼族族長】！獲得 600 EXP 與頂級古神遺物（2 分鐘後重生）');
      }

      const cx = this.ghostChief ? this.ghostChief.x : 0;
      const cy = this.ghostChief ? this.ghostChief.y : 0;
      const cz = this.ghostChief ? this.ghostChief.z : -1086;

      for (let i = 0; i < 72; i++) {
        this.spawnParticle(
          cx + (Math.random() - 0.5) * 7,
          cy + 1.5 + Math.random() * 5,
          cz + (Math.random() - 0.5) * 7,
          i % 2 === 0 ? 0xe879f9 : 0xfde047,
          0.38, 1.1
        );
      }

      // 爆出 600 EXP（30 顆 × 20 EXP = 600 EXP）
      for (let i = 0; i < 30; i++) {
        const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
        const ox = cx + (Math.random() - 0.5) * 7.5;
        const oz = cz + (Math.random() - 0.5) * 7.5;
        orbMesh.position.set(ox, cy + 2.8, oz);
        this.scene.add(orbMesh);
        this.expOrbs.push({ mesh: orbMesh, x: ox, y: cy + 2.8, z: oz, vy: 6 + Math.random() * 4, amount: 20, age: 0 });
      }

      for (let i = 0; i < 3; i++) {
        const item = generateEquipment(this.player.level + 12, null, 4);
        this.lootDrops.push(new LootDrop3D(this.scene, item, cx + (i - 1) * 2.4, cz, this.world));
      }
      this._syncHud();
    }

    // 打掉時間之神殘魂 7000 血：玩家切大號（萬分之一實力），進入雙法相・命運抹除 3D 動畫！
    _onTimeGodThresholdReached() {
      if (!this.timeGod || this.timeGod.erased) return;
      if (this.timeGodFateCutscene && !this.timeGodFateCutscene.isPlaying()) {
        this.timeGodFateCutscene.start(this.timeGod, () => {
          this._onTimeGodErased();
        });
      } else {
        this._onTimeGodErased();
      }
    }

    _onTimeGodErased() {
      global.Sound.playLevelUp();
      this.player.kills += 1;
      this.shakeTime = 0.7;
      this.shakePower = 1.0;
      this._unlockBeyondTimeGod();

      this.showToast('命運一碰，時間之神殘魂徹底抹除！解鎖【時間加速】(長按 T) 並開啟七、八級小怪區域！');
      this.pushLootFeed(
        '⏩ <b>掌握更強的時間權能【時間加速】！</b>長按 <code>T</code> 加快自己速度（基礎 1.5× · 持續 10s · 耗能 200；可於增強面板 U 持續強化！）',
        '#fde047'
      );
      this.pushLootFeed(
        '🌌 <b>七、八級練等區域開放！</b>向北穿越時間聖殿可進入【時隙回廊 (Lv.7)】與【命運星海 (Lv.8)】！',
        '#2dd4bf'
      );

      // 爆出 1000 EXP（25 顆 × 40 EXP）與 3 件頂級古神遺物
      for (let i = 0; i < 25; i++) {
        const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
        const ox = (Math.random() - 0.5) * 9;
        const oz = -1690 + (Math.random() - 0.5) * 9;
        const oy = this.world.getHeight(ox, oz) + 3.0;
        orbMesh.position.set(ox, oy, oz);
        this.scene.add(orbMesh);
        this.expOrbs.push({ mesh: orbMesh, x: ox, y: oy, z: oz, vy: 6 + Math.random() * 4, amount: 40, age: 0 });
      }
      for (let i = 0; i < 3; i++) {
        const item = generateEquipment(this.player.level + 16, null, 4);
        this.lootDrops.push(new LootDrop3D(this.scene, item, (i - 1) * 2.8, -1692, this.world));
      }
      this._syncHud();
    }

    _onBoundaryKilled() {
      global.Sound.playLevelUp();
      this.player.kills += 1;
      this.shakeTime = 0.72;
      this.shakePower = 1.0;
      this.boundaryRespawnTimer = this.boundaryRespawnDuration;
      const isFirst = !this.boundaryFirstKilled;
      this.boundaryFirstKilled = true;
      this._unlockDeadContinent();

      if (isFirst) {
        this.showToast('斬碎傀儡【守界者】！死門結界崩塌——後方【死寂大陸】(Lv.20 / Lv.21 / Lv.22) 已全面開啟！');
        this.pushLootFeed(
          '⚔ <b>擊敗死寂邊界劍客傀儡【守界者】！</b>獲得 1500 EXP 與頂級古神遺物，後方 <b>死寂大陸（Lv.20 / 21 / 22）</b>已開放！',
          '#67e8f9'
        );
      } else {
        this.showToast('再次斬碎【守界者】！獲得 1500 EXP 與古神遺物（2 分鐘後重新凝聚傀儡身軀）');
      }

      const bx = this.boundaryKeeper ? this.boundaryKeeper.x : 0;
      const by = this.boundaryKeeper ? this.boundaryKeeper.y : 0;
      const bz = this.boundaryKeeper ? this.boundaryKeeper.z : -2340;
      for (let i = 0; i < 72; i++) {
        this.spawnParticle(
          bx + (Math.random() - 0.5) * 7,
          by + 1.2 + Math.random() * 5,
          bz + (Math.random() - 0.5) * 7,
          i % 2 === 0 ? 0x67e8f9 : 0xe2e8f0,
          0.36, 1.05
        );
      }
      // 爆出 1500 EXP（30 顆 × 50 EXP）與 3 件頂級古神遺物
      for (let i = 0; i < 30; i++) {
        const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
        const ox = bx + (Math.random() - 0.5) * 8;
        const oz = bz + (Math.random() - 0.5) * 8;
        orbMesh.position.set(ox, by + 2.8, oz);
        this.scene.add(orbMesh);
        this.expOrbs.push({ mesh: orbMesh, x: ox, y: by + 2.8, z: oz, vy: 6 + Math.random() * 4, amount: 50, age: 0 });
      }
      for (let i = 0; i < 3; i++) {
        const item = generateEquipment(this.player.level + 20, null, 4);
        this.lootDrops.push(new LootDrop3D(this.scene, item, bx + (i - 1) * 2.6, bz, this.world));
      }
      this._syncHud();
    }

    _onDragonKilled() {
      global.Sound.playLevelUp();
      this.player.kills += 1;
      this.shakeTime = 0.8;
      this.shakePower = 1.05;
      this.dragonRespawnTimer = this.dragonRespawnDuration;
      const firstUnlock = !this.dragonFirstKilled || !this.player.myriadSwordsUnlocked;
      this.dragonFirstKilled = true;
      this.player.myriadSwordsUnlocked = true;

      if (firstUnlock) {
        this.showToast('斬滅絕地巨獸【萬骸骨龍・燼滅】！管理權能進化——解鎖【萬劍召喚】(按 X 背後浮現十數把光劍自動齊射！)');
        this.pushLootFeed(
          '⚔ <b>管理權能進化：【萬劍召喚】已覺醒！</b>按 <code>X</code> 消耗 80 能量，一次召喚 14+ 把星輝光劍懸浮背後自動齊射前方敵人（可於增強面板 U 持續升級！）',
          '#fde047'
        );
      } else {
        this.showToast('再次斬滅【萬骸骨龍・燼滅】！獲得 2500 EXP 與古神遺物（2 分鐘後重新拼組骸骨）');
      }

      const dx = this.boneDragon ? this.boneDragon.x : 0;
      const dy = this.boneDragon ? this.boneDragon.y : 0;
      const dz = this.boneDragon ? this.boneDragon.z : -2980;
      for (let i = 0; i < 84; i++) {
        this.spawnParticle(
          dx + (Math.random() - 0.5) * 10,
          dy + 1.5 + Math.random() * 6.5,
          dz + (Math.random() - 0.5) * 10,
          i % 3 === 0 ? 0xfde047 : i % 2 === 0 ? 0xff5500 : 0xe7e2d5,
          0.42, 1.15
        );
      }
      // 爆出 2500 EXP（25 顆 × 100 EXP）與 3 件頂級古神遺物
      for (let i = 0; i < 25; i++) {
        const orbMesh = new THREE.Mesh(this.orbGeo, this.orbMat);
        const ox = dx + (Math.random() - 0.5) * 9.5;
        const oz = dz + (Math.random() - 0.5) * 9.5;
        orbMesh.position.set(ox, dy + 3.2, oz);
        this.scene.add(orbMesh);
        this.expOrbs.push({ mesh: orbMesh, x: ox, y: dy + 3.2, z: oz, vy: 6.5 + Math.random() * 4, amount: 100, age: 0 });
      }
      for (let i = 0; i < 3; i++) {
        const item = generateEquipment(this.player.level + 24, null, 4);
        this.lootDrops.push(new LootDrop3D(this.scene, item, dx + (i - 1) * 3.0, dz, this.world));
      }
      this._syncHud();
    }

    spawnHazard(kind, x, z, radius, duration) {
      this.hazards.push(new Hazard3D(this.scene, kind, x, z, radius, duration, this.world));
    }

    spawnParticle(x, y, z, colorHex, size, life) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(size);
      this.scene.add(mesh);

      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 6.5;
      this.particles.push({
        mesh,
        mat,
        vx: Math.cos(a) * spd,
        vy: 2.0 + Math.random() * 4.5,
        vz: Math.sin(a) * spd,
        size,
        life,
        maxLife: life,
      });
    }

    addFloatingText(x, y, z, text, color, size) {
      this.floatingTexts.push({
        x, y, z,
        vy: 2.2,
        text,
        color,
        size: size || 16,
        life: 0.88,
        maxLife: 0.88,
      });
    }

    showToast(message) {
      const el = this.el.zoneToast;
      el.textContent = message;
      el.classList.add('show');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
    }

    pushLootFeed(text, color) {
      const div = document.createElement('div');
      div.className = 'loot-toast';
      div.style.borderLeftColor = color || '#f0cf85';
      div.innerHTML = text;
      this.el.lootFeed.appendChild(div);
      while (this.el.lootFeed.children.length > 4) this.el.lootFeed.firstChild.remove();
      setTimeout(() => {
        div.style.opacity = '0';
        div.style.transition = 'opacity 0.35s';
        setTimeout(() => div.remove(), 380);
      }, 3600);
    }

    // ==================== 獲得【時間之力】覺醒過場動畫 ====================
    _playTimePowerCutscene() {
      this.closeModal();
      this.modalOpen = 'cutscene';
      this.paused = true;
      this._clearCutsceneTimers();

      const lines = Array.from(this.el.cutsceneLines.querySelectorAll('.cs-line'));
      lines.forEach((el) => el.classList.remove('visible'));
      this.el.cutsceneSummary.classList.remove('visible');
      this.el.btnCutsceneContinue.classList.remove('visible');
      this.el.timeCutsceneOverlay.classList.add('active');

      global.Sound.playTimeSlow();

      this._csTimers = [];
      lines.forEach((el, idx) => {
        const t = setTimeout(() => {
          el.classList.add('visible');
        }, 350 + idx * 850);
        this._csTimers.push(t);
      });
      this._csTimers.push(setTimeout(() => {
        this.el.cutsceneSummary.classList.add('visible');
      }, 350 + lines.length * 850 + 250));
      this._csTimers.push(setTimeout(() => {
        this.el.btnCutsceneContinue.classList.add('visible');
      }, 350 + lines.length * 850 + 650));
    }

    _clearCutsceneTimers() {
      if (this._csTimers) {
        this._csTimers.forEach((t) => clearTimeout(t));
        this._csTimers = [];
      }
    }

    _revealAllCutsceneLines() {
      this._clearCutsceneTimers();
      this.el.cutsceneLines.querySelectorAll('.cs-line').forEach((el) => el.classList.add('visible'));
      this.el.cutsceneSummary.classList.add('visible');
      this.el.btnCutsceneContinue.classList.add('visible');
    }

    _closeTimePowerCutscene() {
      this._clearCutsceneTimers();
      this.el.timeCutsceneOverlay.classList.remove('active');
      if (this.modalOpen === 'cutscene') {
        this.modalOpen = null;
        this.paused = false;
      }
      this._syncHud();
    }

    // ==================== 神格增強面板（歷練精華消費）與彈窗管理 ====================
    _renderEnhancePanel() {
      const p = this.player;
      const dmg = p.getTotalDamage();
      this.el.enhanceEssenceCount.textContent = p.essence;
      const timeSummary = p.timePowerUnlocked
        ? `<span>時間之力 <b>${p.getTimeSlowScale().toFixed(2)}× / ${p.getTimeSlowDuration().toFixed(1)}s / CD ${p.getTimeSlowCooldown().toFixed(1)}s</b></span>`
        : '';
      const accelSummary = p.timeAccelUnlocked
        ? `<span>時間加速 (長按 T) <b>${p.getTimeAccelSpeed().toFixed(1)}× / ${p.getTimeAccelDuration().toFixed(1)}s / 耗能 ${p.getTimeAccelCost()}</b></span>`
        : '';
      const tpSummary = p.teleportUnlocked
        ? `<span>瞬間移動 <b>${p.getTeleportRange()}m / 耗能 ${p.getTeleportCost()} / CD ${p.getTeleportCooldown().toFixed(1)}s</b></span>`
        : '';
      const handSummary = p.spaceHandUnlocked
        ? `<span>空間之手 (長按 R) <b>耗能 ${p.getSpaceHandCost()} / 持續 ${p.getSpaceHandDuration().toFixed(1)}s (${p.spaceHandLevel}/${p.spaceHandMaxLevel})</b></span>`
        : '';
      const myriadSummary = p.myriadSwordsUnlocked
        ? `<span>萬劍召喚 (按 X) <b>${p.getMyriadSwordCount()} 劍 / 每劍 ${p.getMyriadSwordMult().toFixed(2)}× / CD ${p.getMyriadSwordCooldown().toFixed(1)}s</b></span>`
        : '';
      this.el.enhanceLiveStats.innerHTML = `
        <span>基礎傷害 <b>${dmg}</b>（三連斬 ${Math.round(dmg * 3)} / ${Math.round(dmg * 2.5)} / ${Math.round(dmg * 3.5)}）</span>
        <span>血量上限 <b>${p.getMaxHp()}</b></span>
        <span>能量上限 <b>${p.getMaxEnergy()}</b></span>
        <span>能量回復 <b>${p.getEnergyRegen()}/s</b></span>
        ${timeSummary}
        ${accelSummary}
        ${tpSummary}
        ${handSummary}
        ${myriadSummary}
      `;

      this.el.upgradeChoices.innerHTML = '';
      this._visibleUpgradeIndices = [];
      const hasEssence = p.essence > 0;
      let visibleNum = 0;

      UPGRADE_OPTIONS.forEach((opt, idx) => {
        const isTimeOpt = !!opt.requiresTimePower;
        const isTimeAccelOpt = !!opt.requiresTimeAccel;
        const isTpOpt = !!opt.requiresTeleport;
        const isMyriadOpt = !!opt.requiresMyriadSwords;
        // 還沒獲得對應能力前，不顯示該能力的升級選項
        if (isTimeOpt && !p.timePowerUnlocked) return;
        if (isTimeAccelOpt && !p.timeAccelUnlocked) return;
        if (isTpOpt && !p.teleportUnlocked) return;
        if (isMyriadOpt && !p.myriadSwordsUnlocked) return;

        this._visibleUpgradeIndices.push(idx);
        visibleNum += 1;
        const count = opt.getCount
          ? opt.getCount(p)
          : isTimeOpt
            ? p.timePowerLevel
            : isTimeAccelOpt
              ? p.timeAccelLevel
              : isTpOpt
                ? p.teleportLevel
                : isMyriadOpt
                  ? p.myriadSwordsLevel
                  : (p.upgradeCounts[opt.id] || 0);
        const maxLv = opt.getMaxLevel ? opt.getMaxLevel(p) : opt.maxLevel;
        const titleText = opt.getTitle ? opt.getTitle(p) : opt.title;
        const atBottleneck = maxLv !== undefined && count >= maxLv;
        const canUpgrade = !atBottleneck && hasEssence;

        const btn = document.createElement('button');
        const classes = ['upgrade-btn'];
        if (isTimeOpt || isTimeAccelOpt || isMyriadOpt) classes.push('time-memory-card');
        if (isTpOpt) classes.push('tp-memory-card');
        if (atBottleneck) classes.push('bottleneck');
        if (!canUpgrade) classes.push('disabled');
        btn.className = classes.join(' ');

        const descHtml = opt.describe(p);
        let metaHtml = '';
        if (atBottleneck) {
          metaHtml = `<span class="bottleneck-tag">🚧 已達瓶頸 (${count} / ${maxLv}) · 無法回想</span>`;
        } else {
          const countLabel = maxLv !== undefined ? `回想進度 ${count} / ${maxLv}` : `已強化 ${count} 次`;
          metaHtml = `<span class="upgrade-cost-tag">✨ 消耗 1 歷練精華</span><span class="upgrade-count-tag">${countLabel}</span>`;
        }

        btn.innerHTML = `
          <div class="upgrade-icon">${opt.icon}</div>
          <div>
            <div class="upgrade-title">${titleText}</div>
            <div class="upgrade-detail">${descHtml}</div>
            <div class="upgrade-meta-row">${metaHtml}</div>
          </div>
          <kbd class="upgrade-key">${visibleNum}</kbd>
        `;
        btn.addEventListener('click', () => this._selectUpgrade(idx));
        this.el.upgradeChoices.appendChild(btn);
      });
    }

    _selectUpgrade(idx) {
      const opt = UPGRADE_OPTIONS[idx];
      if (!opt) return;

      if (opt.requiresTimePower && !this.player.timePowerUnlocked) {
        global.Sound.playNoEnergy();
        return;
      }
      if (opt.requiresTimeAccel && !this.player.timeAccelUnlocked) {
        global.Sound.playNoEnergy();
        return;
      }
      if (opt.requiresTeleport && !this.player.teleportUnlocked) {
        global.Sound.playNoEnergy();
        return;
      }
      if (opt.requiresMyriadSwords && !this.player.myriadSwordsUnlocked) {
        global.Sound.playNoEnergy();
        return;
      }

      const curCount = opt.getCount
        ? opt.getCount(this.player)
        : opt.requiresTimePower
          ? this.player.timePowerLevel
          : opt.requiresTimeAccel
            ? this.player.timeAccelLevel
            : opt.requiresTeleport
              ? this.player.teleportLevel
              : opt.requiresMyriadSwords
                ? this.player.myriadSwordsLevel
                : (this.player.upgradeCounts[opt.id] || 0);
      const maxLv = opt.getMaxLevel ? opt.getMaxLevel(this.player) : opt.maxLevel;
      const titleBefore = opt.getTitle ? opt.getTitle(this.player) : opt.title;
      if (maxLv !== undefined && curCount >= maxLv) {
        global.Sound.playNoEnergy();
        this.showToast(`【遭遇瓶頸】${titleBefore}已達強化極限 (${maxLv}/${maxLv})！`);
        return;
      }

      if (this.player.essence <= 0) {
        global.Sound.playNoEnergy();
        this.showToast('歷練精華不足！打怪升級每升 1 級即可獲得 1 點歷練精華');
        return;
      }

      this.player.essence -= 1;
      opt.apply(this.player);
      this.player.upgradeCounts[opt.id] = (this.player.upgradeCounts[opt.id] || 0) + 1;
      const isAbility = opt.requiresTimePower || opt.requiresTimeAccel || opt.requiresTeleport || opt.requiresMyriadSwords;
      global.Sound.playLoot(isAbility ? 3 : 2);

      const newCount = opt.getCount
        ? opt.getCount(this.player)
        : opt.requiresTimePower
          ? this.player.timePowerLevel
          : opt.requiresTimeAccel
            ? this.player.timeAccelLevel
            : opt.requiresTeleport
              ? this.player.teleportLevel
              : opt.requiresMyriadSwords
                ? this.player.myriadSwordsLevel
                : 0;
      const newMax = opt.getMaxLevel ? opt.getMaxLevel(this.player) : opt.maxLevel;
      if (isAbility && newMax !== undefined && newCount >= newMax) {
        this.showToast(`【瓶頸觸發】${titleBefore}已回想至極限 (20/20)！`);
        this.addFloatingText(this.player.x, this.player.y + 2.8, this.player.z, '🚧 權能回想達極限 (20/20)', '#fecdd3', 17);
      } else {
        this.addFloatingText(this.player.x, this.player.y + 2.8, this.player.z, `強化成功：${titleBefore}`, isAbility ? '#bae6fd' : '#fde047', 17);
      }

      this._renderEnhancePanel();
      this._syncHud();
    }

    _onPlayerLevelUp(levelsGained) {
      if (levelsGained <= 0) return;
      global.Sound.playLevelUp();
      this.levelUpFlash = 1.0;
      for (let k = 0; k < 28; k++) {
        this.spawnParticle(this.player.x, this.player.y + 1.0, this.player.z, k % 2 === 0 ? 0xfde047 : 0x67e8f9, 0.24, 0.78);
      }
      this.addFloatingText(this.player.x, this.player.y + 3.0, this.player.z, `LV UP! 歷練精華 +${levelsGained}`, '#fde047', 18);
      this.showToast(`等級提升至 LV ${this.player.level}！獲得 歷練精華 +${levelsGained}（按 U 開啟增強面板強化）`);
      if (this.modalOpen === 'enhance') this._renderEnhancePanel();
    }

    toggleModal(name) {
      if (this.modalOpen === name) {
        this.closeModal();
        return;
      }
      this.closeModal();
      this.modalOpen = name;
      this.paused = true;
      if (name === 'enhance') {
        this._renderEnhancePanel();
        this.el.enhanceOverlay.classList.add('active');
      } else if (name === 'bag') {
        this._renderBag();
        this.el.bagOverlay.classList.add('active');
      } else if (name === 'bestiary') {
        this.el.bestiaryOverlay.classList.add('active');
      } else if (name === 'intel') {
        if (this.el.ghostIntelOverlay) this.el.ghostIntelOverlay.classList.add('active');
      } else if (name === 'dev') {
        this._openDevModal();
        this.el.devOverlay.classList.add('active');
      }
    }

    closeModal() {
      this._clearCutsceneTimers();
      this.el.timeCutsceneOverlay.classList.remove('active');
      this.el.enhanceOverlay.classList.remove('active');
      this.el.bagOverlay.classList.remove('active');
      this.el.bestiaryOverlay.classList.remove('active');
      if (this.el.ghostIntelOverlay) this.el.ghostIntelOverlay.classList.remove('active');
      this.el.devOverlay.classList.remove('active');
      this.modalOpen = null;
      this.paused = false;
    }

    // ==================== 作者面板（驗證碼 15208） ====================
    _openDevModal() {
      this.el.devPassError.classList.add('hidden');
      if (this.devUnlocked) {
        this.el.devLockView.classList.add('hidden');
        this.el.devBodyView.classList.remove('hidden');
        this._syncDevInputs();
      } else {
        this.el.devLockView.classList.remove('hidden');
        this.el.devBodyView.classList.add('hidden');
        this.el.devPassInput.value = '';
        setTimeout(() => this.el.devPassInput.focus(), 40);
      }
    }

    _tryUnlockDev() {
      const val = (this.el.devPassInput.value || '').trim();
      if (val === '15208') {
        this.devUnlocked = true;
        this.el.devPassError.classList.add('hidden');
        this.el.devLockView.classList.add('hidden');
        this.el.devBodyView.classList.remove('hidden');
        this._syncDevInputs();
        global.Sound.playLevelUp();
      } else {
        this.el.devPassError.classList.remove('hidden');
        this.el.devPassInput.value = '';
        this.el.devPassInput.focus();
        global.Sound.playNoEnergy();
      }
    }

    _syncDevInputs() {
      const p = this.player;
      this.el.devInLv.value = p.level;
      this.el.devInEssence.value = p.essence;
      this.el.devInDmg.value = p.baseDamage;
      this.el.devInHp.value = p.baseMaxHp;
      this.el.devInHpr.value = p.baseHpRegen;
      this.el.devInEn.value = p.baseMaxEnergy;
      this.el.devInEnr.value = p.baseEnergyRegen;
      this.el.devInSpd.value = p.baseMoveSpeed;
      this.el.btnDevGodmode.textContent = `🛡 無敵模式：${p.godMode ? '開' : '關'}`;
    }

    _ensureExpandedWorld() {
      if (!this.world.expanded) {
        this.world.expandWorld();
        this.el.btnVillageTp.classList.remove('hidden');
        const lv2Count = this.monsters.filter((m) => m.level >= 2).length;
        for (let i = lv2Count; i < 22; i++) {
          this._spawnOneLv2Monster(14);
        }
      }
    }

    _teleportPlayerTo(x, z, toastMsg) {
      this.player.x = x;
      this.player.z = z;
      this.player.y = this.world.getHeight(x, z);
      this.player.knockVx = 0;
      this.player.knockVz = 0;
      this.player.dashTimer = 0;
      this.player.facingYaw = Math.PI;
      this.player.mesh.position.set(this.player.x, this.player.y, this.player.z);
      this.player.mesh.rotation.y = this.player.facingYaw;
      this.camYaw = 0;
      this.camLookTarget.set(this.player.x, this.player.y + 1.5, this.player.z);
      this.closeModal();
      this._syncHud();
      if (toastMsg) this.showToast(toastMsg);
      global.Sound.playDash();
    }

    _bindDevActions() {
      // 1. 修改數值
      this.el.btnDevApplyStats.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        const p = this.player;
        const lv = Math.max(1, Math.floor(Number(this.el.devInLv.value) || p.level));
        p.level = lv;
        p.expToNext = getExpRequired(lv);
        p.essence = Math.max(0, Math.floor(Number(this.el.devInEssence.value) || 0));
        p.baseDamage = Math.max(1, Number(this.el.devInDmg.value) || p.baseDamage);
        p.baseMaxHp = Math.max(10, Number(this.el.devInHp.value) || p.baseMaxHp);
        p.baseHpRegen = Math.max(0, Number(this.el.devInHpr.value) || 0);
        p.baseMaxEnergy = Math.max(10, Number(this.el.devInEn.value) || p.baseMaxEnergy);
        p.baseEnergyRegen = Math.max(0, Number(this.el.devInEnr.value) || 0);
        p.baseMoveSpeed = Math.max(2, Number(this.el.devInSpd.value) || p.baseMoveSpeed);
        p.hp = p.getMaxHp();
        p.energy = p.getMaxEnergy();
        this._syncHud();
        this.showToast('🛠 作者面板：玩家數值已套用並補滿生命與能量！');
        global.Sound.playLoot(2);
      });

      this.el.btnDevFullRestore.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.player.hp = this.player.getMaxHp();
        this.player.energy = this.player.getMaxEnergy();
        this.player.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0, timeFreeze: 0, aging: 0 };
        this._syncHud();
        this.showToast('🛠 已瞬間補滿血量、能量並清除所有負面狀態');
      });

      this.el.btnDevGodmode.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.player.godMode = !this.player.godMode;
        this._syncDevInputs();
        this.showToast(`🛠 無敵模式已${this.player.godMode ? '開啟' : '關閉'}`);
      });

      this.el.btnDevLevelup.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        const gained = this.player.gainExp(this.player.expToNext - this.player.exp);
        this._onPlayerLevelUp(gained);
        this._syncDevInputs();
        this._syncHud();
      });

      // 2. 直接拿裝備
      const spawnGear = (equipDirect) => {
        if (!this.devUnlocked) return;
        const slot = this.el.devEqSlot.value || null;
        const rarTier = Number(this.el.devEqRarity.value);
        const item = generateEquipment(this.player.level, slot, rarTier);
        if (equipDirect) {
          const prev = this.player.equipped[item.slot];
          if (prev && this.player.inventory.length < 24) this.player.inventory.push(prev);
          this.player.equipped[item.slot] = item;
          this.player.hp = Math.min(this.player.getMaxHp(), this.player.hp);
          this.player.energy = Math.min(this.player.getMaxEnergy(), this.player.energy);
          this.pushLootFeed(`🛠 直接穿戴 <span class="rarity-${item.rarity.id}">[${item.rarity.name}] ${item.name}</span>`, item.rarity.color);
        } else {
          if (this.player.inventory.length < 24) this.player.inventory.push(item);
          this.pushLootFeed(`🛠 已放入行囊 <span class="rarity-${item.rarity.id}">[${item.rarity.name}] ${item.name}</span>`, item.rarity.color);
        }
        global.Sound.playLoot(item.rarity.tier);
        this._syncHud();
      };

      this.el.btnDevGiveEq.addEventListener('click', () => spawnGear(false));
      this.el.btnDevEquipNow.addEventListener('click', () => spawnGear(true));
      this.el.btnDevFullLegend.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        Object.keys(EQUIP_SLOTS).forEach((slotKey) => {
          const item = generateEquipment(Math.max(5, this.player.level), slotKey, 4);
          this.player.equipped[slotKey] = item;
        });
        this.player.hp = this.player.getMaxHp();
        this.player.energy = this.player.getMaxEnergy();
        global.Sound.playLevelUp();
        this._syncHud();
        this.showToast('🛠 已穿滿全套 4 件【古神遺物】裝備！');
      });

      // 3. 進度與傳送
      this.el.btnDevProgBossReady.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.bossRespawnTimer = 0;
        this.boss.resetForRematch();
        this._teleportPlayerTo(this.boss.spawnX, this.boss.spawnZ + 16, '🛠 進度跳轉：直面區域 BOSS【大自然精靈】！');
      });

      this.el.btnDevProgExpanded.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.bossFirstKilled = true;
        this.player.timePowerUnlocked = true;
        if (this.player.getMaxEnergy() < 220) {
          this.player.baseMaxEnergy = Math.max(this.player.baseMaxEnergy, 220);
          this.player.energy = this.player.getMaxEnergy();
        }
        this._ensureExpandedWorld();
        this._syncDevInputs();
        this._syncHud();
        this.closeModal();
        this.showToast('🛠 進度跳轉：已展開大地圖、解鎖【時間之力】(按 T) 並補足 220 能量上限！');
        global.Sound.playLevelUp();
      });

      this.el.btnDevUnlockTime.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.player.timePowerUnlocked = true;
        if (this.player.getMaxEnergy() < 200) {
          this.player.baseMaxEnergy = 200;
          this.player.energy = 200;
        }
        this._syncDevInputs();
        this._syncHud();
        this.showToast('🛠 已解鎖【時間之力】並將能量補至 200！');
      });

      this.el.btnDevKillBoss.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        if (this.boss && !this.boss.dead) {
          this.boss.hp = 0;
          this.boss.dead = true;
          this.boss._clearTelegraphs();
          this.scene.remove(this.boss.mesh);
          this._onBossKilled();
          this.closeModal();
        } else {
          this.showToast('🛠 大自然精靈目前已陣亡，等待刷新中');
        }
      });

      this.el.btnDevRespawnBoss.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.bossRespawnTimer = 0;
        this.boss.resetForRematch();
        this._syncHud();
        this.showToast('🛠 已立即刷新【大自然精靈】！');
      });

      this.el.btnDevReplayTimeCs.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._playTimePowerCutscene();
      });

      this.el.btnDevVillageEvent.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.villageEvent.startIntroCutscene();
      });

      this.el.btnDevClearArmy.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.villageEvent.devClearArmyNow();
      });

      this.el.btnDevUnlockTp.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.player.teleportUnlocked = true;
        this._syncHud();
        this.showToast('🛠 已解鎖空間權能【瞬間移動】(按 R)！');
      });

      this.el.btnDevTpSpawn.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._teleportPlayerTo(0, 6, '🛠 已傳送至【原初草原 (Lv.1)】中央神印');
      });
      this.el.btnDevTpBoss.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._teleportPlayerTo(this.boss.spawnX, this.boss.spawnZ + 16, '🛠 已傳送至【大自然精靈】北方領地');
      });
      this.el.btnDevTpLv2.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this._teleportPlayerTo(0, -210, '🛠 已展開大地圖並傳送至【深層草原 (Lv.2)】');
      });
      this.el.btnDevTpVillage.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this._teleportPlayerTo(0, -316, '🛠 已展開大地圖並傳送至【晨霧村莊】入口');
      });
      this.el.btnDevTpLv3.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._teleportPlayerTo(0, -445, '🛠 已散去村後灰霧並傳送至【暮色原野 (Lv.3)】');
      });
      this.el.btnDevTpLv4.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._teleportPlayerTo(0, -605, '🛠 已散去村後灰霧並傳送至【古神遺境 (Lv.4)】');
      });
      this.el.btnDevTpGuardian.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        if (this.worldGuardian && this.worldGuardian.dead) {
          this.guardianRespawnTimer = 0;
          this.worldGuardian.resetForRematch();
        }
        this._teleportPlayerTo(0, -618, '🛠 已傳送至古神遺境，直面高階 BOSS【世界守衛者】！');
      });
      this.el.btnDevKillGuardian.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        if (this.worldGuardian && !this.worldGuardian.dead) {
          this.worldGuardian.hp = 0;
          this.worldGuardian.dead = true;
          this.worldGuardian._clearTelegraphs();
          if (this.guardianFirstKilled) {
            this.scene.remove(this.worldGuardian.mesh);
          }
          this.closeModal();
          this._onGuardianKilled();
        } else {
          this.showToast('🛠 世界守衛者目前已陣亡，等待 2 分鐘重生中');
        }
      });
      this.el.btnDevRespawnGuardian.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this.guardianRespawnTimer = 0;
        if (this.worldGuardian) this.worldGuardian.resetForRematch();
        this._syncHud();
        this.showToast('🛠 已立即重生【世界守衛者】！');
      });
      this.el.btnDevUnlockWind.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.player.windUnlocked = true;
        this._syncHud();
        this.showToast('🛠 已解鎖自然之神（小神）能力【吹風】(按 F，吹飛敵人 20 公尺，無法升級)！');
      });
      this.el.btnDevGuardianCs.addEventListener('click', () => {
        if (!this.devUnlocked || !this.guardianCutscene) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        const wasAlive = this.worldGuardian && !this.worldGuardian.dead;
        this.guardianCutscene.start(this.worldGuardian, () => {
          if (wasAlive && this.worldGuardian) {
            this.worldGuardian.resetForRematch();
          }
          this._syncHud();
        });
      });
      this.el.btnDevUnlockGhost.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostRealmAndIntel();
        this.toggleModal('intel');
        this.showToast('🛠 已領取《鬼族情報》(按 N) 並開啟【陰魂鬼域・鬼門關】(按 K)！');
      });
      this.el.btnDevTpTitan.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostRealmAndIntel();
        if (this.ghostTitan && this.ghostTitan.dead) {
          this.titanRespawnTimer = 0;
          this.ghostTitan.resetForRematch();
        }
        this._teleportPlayerTo(0, -836, '🛠 已強闖【陰魂鬼域・鬼門關】，直面守門人【鬼族泰坦】！');
      });
      this.el.btnDevKillTitan.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostRealmAndIntel();
        if (this.ghostTitan && !this.ghostTitan.dead) {
          this.ghostTitan.hp = 0;
          this.ghostTitan.dead = true;
          this.ghostTitan._clearTelegraphs();
          this.scene.remove(this.ghostTitan.mesh);
          this.closeModal();
          this._onTitanKilled();
        } else {
          this.showToast('🛠 鬼族泰坦目前已倒下，等待刷新中');
        }
      });
      this.el.btnDevRespawnTitan.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostRealmAndIntel();
        this.titanRespawnTimer = 0;
        if (this.ghostTitan) this.ghostTitan.resetForRematch();
        this._syncHud();
        this.showToast('🛠 已立即刷新守門人【鬼族泰坦】！');
      });
      this.el.btnDevSectCs.addEventListener('click', () => {
        if (!this.devUnlocked || !this.sectCutscene) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostSectAndBashi();
        this._deactivateGhostChief();
        if (this.bashi && this.bashi.dead) {
          this.bashiRespawnTimer = 0;
          this.bashi.resetForRematch();
        }
        this.sectCutscene.start(this.bashi, () => {
          this.showToast('鬼族第一天驕【霸世】攔住去路！');
          this._syncHud();
        });
      });
      this.el.btnDevTpBashi.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostSectAndBashi();
        this._deactivateGhostChief();
        if (this.bashi && this.bashi.dead) {
          this.bashiRespawnTimer = 0;
          this.bashi.resetForRematch();
        }
        this._teleportPlayerTo(0, -1062, '🛠 已直闖【陰魂鬼族・宗門大殿前】，直面最強體修【霸世】！');
      });
      this.el.btnDevKillBashi.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostSectAndBashi();
        if (this.bashi && !this.bashi.dead) {
          this.bashi.hp = 0;
          this.bashi.dead = true;
          this.bashi._clearTelegraphs();
          this.scene.remove(this.bashi.mesh);
          this.closeModal();
          this._onBashiKilled();
        } else {
          this.showToast('🛠 霸世目前已倒下，等待 2 分鐘刷新中');
        }
      });
      this.el.btnDevRespawnBashi.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostSectAndBashi();
        this._deactivateGhostChief();
        this.bashiRespawnTimer = 0;
        if (this.bashi) this.bashi.resetForRematch();
        this._syncHud();
        this.showToast('🛠 已立即刷新鬼族第一天驕【霸世】！');
      });
      this.el.btnDevChiefIntroCs.addEventListener('click', () => {
        if (!this.devUnlocked || !this.chiefIntroCutscene) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._deactivateBashi();
        this._unlockGhostChief(false);
        this.chiefIntroCutscene.start(this.bashi, this.ghostChief, () => {
          this.showToast('終極主宰【鬼族族長】現身！');
          this._syncHud();
        });
      });
      this.el.btnDevTpChief.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._deactivateBashi();
        this._unlockGhostChief(false);
        if (this.ghostChief && this.ghostChief.dead) {
          this.chiefRespawnTimer = 0;
          this.ghostChief.resetForRematch();
        }
        this._teleportPlayerTo(0, -1064, '🛠 已直面終極主宰【鬼族族長】！');
      });
      this.el.btnDevKillChief.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockGhostChief(false);
        if (this.ghostChief && !this.ghostChief.dead) {
          this.ghostChief.hp = 0;
          this.ghostChief.dead = true;
          this.ghostChief._clearTelegraphs();
          this.ghostChief._clearBlackGround();
          this.scene.remove(this.ghostChief.mesh);
          this.closeModal();
          this._onChiefKilled();
        } else {
          this.showToast('🛠 鬼族族長目前已伏誅，等待 2 分鐘重生中');
        }
      });
      this.el.btnDevRespawnChief.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._deactivateBashi();
        this._unlockGhostChief(false);
        this.chiefRespawnTimer = 0;
        if (this.ghostChief) this.ghostChief.resetForRematch();
        this._syncHud();
        this.showToast('🛠 已立即刷新【鬼族族長】！');
      });
      this.el.btnDevChiefWinCs.addEventListener('click', () => {
        if (!this.devUnlocked || !this.chiefVictoryCutscene) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondGhostSect();
        this.chiefVictoryCutscene.start(() => {
          this.showToast('創世者卷軸覺醒：【空間之手】(長按 R 舉起敵人) 已解鎖！');
          this._syncHud();
        });
      });
      this.el.btnDevUnlockSpaceHand.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondGhostSect();
        this.player.teleportUnlocked = true;
        this.player.teleportLevel = 20;
        this.player.spaceHandUnlocked = true;
        if (this.player.getMaxEnergy() < 160) {
          this.player.baseMaxEnergy = 160;
          this.player.energy = 160;
        }
        this._syncDevInputs();
        this._syncHud();
        this.showToast('🛠 已將瞬間移動滿級 (20/20) 並解鎖【空間之手】(長按 R 舉敵，按 U 可繼續強化 20 次)！');
      });
      this.el.btnDevTpLv5.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondGhostSect();
        this._teleportPlayerTo(0, -1230, '🛠 已解封鬼族後方並傳送至【幽冥荒境 (Lv.5)】');
      });
      this.el.btnDevTpLv6.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondGhostSect();
        this._teleportPlayerTo(0, -1410, '🛠 已解封鬼族後方並傳送至【太古星淵 (Lv.6)】');
      });
      this.el.btnDevTpTimeGod.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondGhostSect();
        if (this.timeGod && (this.timeGod.dead || this.timeGod.erased)) {
          this.timeGod.resetForRematch();
          this.timeGod.setShackled(false);
          this.timeGod.introPlayed = false;
        }
        this._teleportPlayerTo(0, -1668, '🛠 已傳送至【太古時間聖殿】，直面九大古神之一【時間之神・殘魂】！');
      });
      this.el.btnDevTimeGodIntro.addEventListener('click', () => {
        if (!this.devUnlocked || !this.timeGodIntroCutscene) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondGhostSect();
        if (this.timeGod && (this.timeGod.dead || this.timeGod.erased)) {
          this.timeGod.resetForRematch();
          this.timeGod.setShackled(false);
        }
        if (this.timeGod) {
          this.timeGod.introPlayed = true;
          this.timeGodIntroCutscene.start(this.timeGod, () => {
            this.timeGod.setShackled(true);
            this.timeGod.engaged = true;
            this.timeGod.state = 'chase';
            this.timeGod.skillCooldown = 1.6;
            this.showToast('世界之神（普神）本尊已設下 9981 道枷鎖！時間之神傷害被壓制至 220！');
            this._syncHud();
          });
        }
      });
      this.el.btnDevTimeGodFate.addEventListener('click', () => {
        if (!this.devUnlocked || !this.timeGodFateCutscene) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondGhostSect();
        if (this.timeGod && (this.timeGod.dead || this.timeGod.erased)) {
          this.timeGod.resetForRematch();
          this.timeGod.setShackled(true);
        }
        if (this.timeGod) {
          this.timeGodFateCutscene.start(this.timeGod, () => {
            this._onTimeGodErased();
          });
        }
      });
      this.el.btnDevUnlockTimeAccel.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondTimeGod();
        this.player.timePowerUnlocked = true;
        if (this.player.getMaxEnergy() < 220) {
          this.player.baseMaxEnergy = Math.max(this.player.baseMaxEnergy, 220);
          this.player.energy = this.player.getMaxEnergy();
        }
        this._syncDevInputs();
        this._syncHud();
        this.showToast('🛠 已解鎖【時間加速】(長按 T：1.5× 速／10s／耗能 200) 並開放七、八級小怪區域！');
      });
      this.el.btnDevTpLv7.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondTimeGod();
        this._teleportPlayerTo(0, -1910, '🛠 已開放時間聖殿後方並傳送至【時隙回廊 (Lv.7)】');
      });
      this.el.btnDevTpLv8.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondTimeGod();
        this._teleportPlayerTo(0, -2110, '🛠 已開放時間聖殿後方並傳送至【命運星海 (Lv.8)】');
      });
      this.el.btnDevTpBoundary.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondTimeGod();
        if (this.boundaryKeeper && this.boundaryKeeper.dead) {
          this.boundaryRespawnTimer = 0;
          this.boundaryKeeper.resetForRematch();
        }
        this._teleportPlayerTo(0, -2308, '🛠 已傳送至死寂大陸邊界，直面孤高劍客傀儡【守界者】！');
      });
      this.el.btnDevKillBoundary.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondTimeGod();
        if (this.boundaryKeeper && !this.boundaryKeeper.dead) {
          this.boundaryKeeper.hp = 0;
          this.boundaryKeeper.dead = true;
          this.boundaryKeeper._clearTelegraphs();
          this.boundaryKeeper._clearProjectiles();
          if (this.boundaryKeeper.mesh.parent) this.scene.remove(this.boundaryKeeper.mesh);
          this.closeModal();
          this._onBoundaryKilled();
        } else {
          this.showToast('🛠 守界者目前已粉碎，等待 2 分鐘重新凝聚');
        }
      });
      this.el.btnDevRespawnBoundary.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondTimeGod();
        this.boundaryRespawnTimer = 0;
        if (this.boundaryKeeper) this.boundaryKeeper.resetForRematch();
        this._syncHud();
        this.showToast('🛠 已立即重新凝聚【守界者】傀儡！');
      });
      this.el.btnDevBoundaryExec.addEventListener('click', () => {
        if (!this.devUnlocked || !this.boundaryExecCutscene) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockBeyondTimeGod();
        if (this.boundaryKeeper && this.boundaryKeeper.dead) {
          this.boundaryRespawnTimer = 0;
          this.boundaryKeeper.resetForRematch();
        }
        this.player.x = 0;
        this.player.z = -2332;
        this.player.y = this.world.getHeight(0, -2332);
        this.boundaryExecCutscene.start(this.boundaryKeeper, () => {
          this._syncHud();
        });
      });
      this.el.btnDevTpLv20.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockDeadContinent();
        this._teleportPlayerTo(0, -2550, '🛠 已破開守界死門並傳送至死寂大陸【死寂外域 (Lv.20)】');
      });
      this.el.btnDevTpLv21.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockDeadContinent();
        this._teleportPlayerTo(0, -2750, '🛠 已傳送至死寂大陸【枯骨荒原 (Lv.21)】');
      });
      this.el.btnDevTpLv22.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockDeadContinent();
        this._teleportPlayerTo(0, -2940, '🛠 已傳送至死寂大陸【寂滅深陸 (Lv.22)】');
      });
      this.el.btnDevTpDragon.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockDeadContinent();
        if (this.boneDragon && this.boneDragon.dead) {
          this.dragonRespawnTimer = 0;
          this.boneDragon.resetForRematch();
        }
        this._teleportPlayerTo(0, -2942, '🛠 已傳送至寂滅深陸骨坑，直面絕地巨獸【萬骸骨龍・燼滅】！');
      });
      this.el.btnDevKillDragon.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockDeadContinent();
        if (this.boneDragon && !this.boneDragon.dead) {
          this.boneDragon.hp = 0;
          this.boneDragon.dead = true;
          this.boneDragon._clearTelegraphs();
          this.boneDragon._clearBreathBeam();
          this.boneDragon._clearPrison();
          if (this.boneDragon.mesh.parent) this.scene.remove(this.boneDragon.mesh);
          this.closeModal();
          this._onDragonKilled();
        } else {
          this.showToast('🛠 萬骸骨龍目前已粉碎，等待 2 分鐘重新拼組');
        }
      });
      this.el.btnDevRespawnDragon.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this._ensureExpandedWorld();
        this.onVillageCleared();
        this._unlockDeadContinent();
        this.dragonRespawnTimer = 0;
        if (this.boneDragon) this.boneDragon.resetForRematch();
        this._syncHud();
        this.showToast('🛠 已立即重新拼組【萬骸骨龍・燼滅】！');
      });
      this.el.btnDevUnlockSwords.addEventListener('click', () => {
        if (!this.devUnlocked) return;
        this.player.myriadSwordsUnlocked = true;
        if (this.player.getMaxEnergy() < 120) {
          this.player.baseMaxEnergy = Math.max(this.player.baseMaxEnergy, 120);
          this.player.energy = this.player.getMaxEnergy();
        }
        this._syncDevInputs();
        this._syncHud();
        this.showToast('🛠 已解鎖管理權能進化【萬劍召喚】(按 X 背後浮現 14+ 把光劍自動齊射，可於增強面板 U 升級)！');
      });
    }

    _renderBag() {
      const p = this.player;
      const dmg = p.getTotalDamage();
      this.el.bagStatsSummary.innerHTML = `
        <div class="stat-row"><span>基礎傷害</span><span>${dmg} (${p.baseDamage}+${p.getEquipBonus('damage')})</span></div>
        <div class="stat-row"><span>三連斬傷害</span><span>${Math.round(dmg * 3)} / ${Math.round(dmg * 2.5)} / ${Math.round(dmg * 3.5)}</span></div>
        <div class="stat-row"><span>生命上限 / 回復</span><span>${p.getMaxHp()} (+${p.getHpRegen()}/s)</span></div>
        <div class="stat-row"><span>能量上限 / 回復</span><span>${p.getMaxEnergy()} (+${p.getEnergyRegen()}/s)</span></div>
        <div class="stat-row"><span>移動速度</span><span>${(p.baseMoveSpeed + p.getEquipBonus('moveSpeed')).toFixed(1)} m/s</span></div>
        <div class="stat-row"><span>異常抗性</span><span>${p.getEquipBonus('resist')}%</span></div>
      `;

      this.el.equippedGrid.innerHTML = '';
      for (const slotKey of Object.keys(EQUIP_SLOTS)) {
        const slotInfo = EQUIP_SLOTS[slotKey];
        const item = p.equipped[slotKey];
        const card = document.createElement('div');
        card.className = 'slot-card';
        if (item) {
          card.style.borderColor = item.rarity.glow;
          card.innerHTML = `
            <div class="slot-label">${slotInfo.icon} ${slotInfo.label}</div>
            <div class="slot-item-name rarity-${item.rarity.id}">[${item.rarity.name}] ${item.name}</div>
            <div class="slot-item-stats">${formatItemStats(item.stats)}</div>
          `;
        } else {
          card.innerHTML = `
            <div class="slot-label">${slotInfo.icon} ${slotInfo.label}</div>
            <div class="slot-item-name" style="color:#64748b">未裝備</div>
            <div class="slot-item-stats" style="color:#475569">擊殺草原魔物機率掉落</div>
          `;
        }
        this.el.equippedGrid.appendChild(card);
      }

      this.el.bagCount.textContent = p.inventory.length;
      this.el.inventoryList.innerHTML = '';
      if (p.inventory.length === 0) {
        this.el.inventoryList.innerHTML = '<div class="empty-tip">行囊目前空空如也，去草原斬殺小怪刷裝備吧！</div>';
        return;
      }

      const sorted = [...p.inventory].sort((a, b) => b.score - a.score);
      for (const item of sorted) {
        const row = document.createElement('div');
        row.className = 'inv-item';
        row.style.borderLeft = `3px solid ${item.rarity.color}`;
        const slotInfo = EQUIP_SLOTS[item.slot];
        row.innerHTML = `
          <div class="inv-item-info">
            <div class="inv-item-head">
              <span class="inv-slot-tag">${slotInfo.icon} ${slotInfo.label}</span>
              <span class="slot-item-name rarity-${item.rarity.id}">${item.name}</span>
            </div>
            <div class="slot-item-stats">${formatItemStats(item.stats)}</div>
          </div>
          <div class="inv-item-actions">
            <button class="btn-equip">穿戴</button>
            <button class="btn-salvage">分解</button>
          </div>
        `;
        row.querySelector('.btn-equip').addEventListener('click', () => this._equipItem(item.id));
        row.querySelector('.btn-salvage').addEventListener('click', () => this._salvageItem(item.id));
        this.el.inventoryList.appendChild(row);
      }
    }

    _equipItem(itemId) {
      const p = this.player;
      const idx = p.inventory.findIndex((i) => i.id === itemId);
      if (idx === -1) return;
      const item = p.inventory.splice(idx, 1)[0];
      const prev = p.equipped[item.slot];
      if (prev) p.inventory.push(prev);
      p.equipped[item.slot] = item;
      p.hp = Math.min(p.getMaxHp(), p.hp);
      p.energy = Math.min(p.getMaxEnergy(), p.energy);
      global.Sound.playLoot(item.rarity.tier);
      this._renderBag();
      this._syncHud();
    }

    _salvageItem(itemId) {
      const p = this.player;
      const idx = p.inventory.findIndex((i) => i.id === itemId);
      if (idx === -1) return;
      const item = p.inventory.splice(idx, 1)[0];
      const shardGain = 1 + item.rarity.tier * 2;
      p.shards += shardGain;
      this.pushLootFeed(`分解 <b>${item.name}</b>：神力碎屑 +${shardGain}`, '#f0cf85');
      this._renderBag();
      this._syncHud();
    }

    _dismantleLowTier() {
      const p = this.player;
      let count = 0;
      let expBonus = 0;
      let shards = 0;
      p.inventory = p.inventory.filter((item) => {
        if (item.rarity.tier <= 1) {
          count += 1;
          shards += 1 + item.rarity.tier * 2;
          expBonus += item.rarity.tier === 1 ? 1 : 0;
          return false;
        }
        return true;
      });
      if (count === 0) {
        this.showToast('行囊中沒有普通或精良裝備可一鍵分解');
        return;
      }
      p.shards += shards;
      if (expBonus > 0) {
        const gained = p.gainExp(expBonus);
        if (gained > 0) this._onPlayerLevelUp(gained);
      }
      this.pushLootFeed(`一鍵分解 ${count} 件裝備：碎屑 +${shards}${expBonus ? `、額外經驗 +${expBonus}` : ''}`, '#facc15');
      this._renderBag();
      this._syncHud();
    }

    _renderBestiary() {
      this.el.bestiaryList.innerHTML = '';
      // 死寂大陸絕地第一巨獸：萬骸骨龍・燼滅圖鑑卡
      const dragonCard = document.createElement('div');
      dragonCard.className = 'monster-card';
      dragonCard.style.gridColumn = '1 / -1';
      dragonCard.style.borderColor = 'rgba(251, 146, 60, 0.85)';
      dragonCard.style.background = 'linear-gradient(135deg, rgba(124, 45, 18, 0.88), rgba(24, 16, 16, 0.94))';
      dragonCard.innerHTML = `
        <div class="monster-card-head">
          <span class="monster-card-name" style="color:#ffedd5">🐉 絕地巨獸 · 萬骸骨龍・燼滅（寂滅深陸骨坑）</span>
          <span class="monster-lv-tag" style="background:rgba(249,115,22,0.34);color:#fed7aa">絕地首王 · 2 分鐘重生</span>
        </div>
        <div class="monster-card-stats">血量 22000 · 傷害 300（二階狂暴 360）· 擊敗進化管理權能【萬劍召喚】(按 X)！</div>
        <div class="monster-card-gimmick">
          <strong>【骨牢鎖地】</strong>於玩家周身破土喚出環狀巨骨困住退路，必須用 <b>瞬間移動 (R)</b> 或 <b>時間加速</b> 逃出，否則 2.6 秒後引爆骨牢！<br/>
          <strong>【餘燼吐息】</strong>張開巨顎掃射地面留下一整條<b>燃燒餘燼帶</b>，踩到持續灼燒扣血（65 傷 / 0.5s）。<br/>
          <strong style="color:#fde047">【骸骨重組・二階段 (30% 血觸發)】</strong>散架成一堆白骨並暴露中央跳動的<b>餘燼核心</b>！<b>3 秒內</b>打爆核心可阻止重組並重創 2500＋眩暈，否則回血 +5500 並進入狂暴燼滅形態！
        </div>
      `;
      this.el.bestiaryList.appendChild(dragonCard);

      // 死寂大陸邊界：守界者圖鑑卡
      const boundaryCard = document.createElement('div');
      boundaryCard.className = 'monster-card';
      boundaryCard.style.gridColumn = '1 / -1';
      boundaryCard.style.borderColor = 'rgba(103, 232, 249, 0.8)';
      boundaryCard.style.background = 'linear-gradient(135deg, rgba(39, 42, 48, 0.92), rgba(74, 18, 28, 0.85))';
      boundaryCard.innerHTML = `
        <div class="monster-card-head">
          <span class="monster-card-name" style="color:#e2e8f0">⚔ 死寂邊界 · 守界者（孤高劍客傀儡）</span>
          <span class="monster-lv-tag" style="background:rgba(103,232,249,0.24);color:#e0f2fe">守界傀儡 · 2 分鐘重生</span>
        </div>
        <div class="monster-card-stats">血量 13000 · 傷害 250 · 身後為死寂大陸，擋住所有生者 · 擊敗開放 Lv.20 / Lv.21 / Lv.22 死寂大陸</div>
        <div class="monster-card-gimmick">
          <strong>【普攻・背身一斬】</strong>瞬移至玩家背後 0.7 秒劈落，單刀傷害 250。<br/>
          <strong>【劍氣】</strong>揮動手中巨劍斬出高速半月劍氣波（250 傷）。<br/>
          <strong>【八連斬】</strong>連續 8 次瞬移至玩家背後砍下，每次 0.7 秒，每下傷害 50。<br/>
          <strong>【斬地】</strong>劈砍地板向外擴散地面劍氣衝擊環，<b>必須按 Shift 衝刺閃躲</b>（250 傷）。<br/>
          <strong style="color:#fda4af">【絕招・斷界六十六斬】</strong>舉劍蓄力 5 秒 → 瞬步背後虛晃一槍 → 瞬移正面斬落，命中進入不可跳過 3D 處決動畫：倒飛 → 背後連砍 66 刀 → 最後爆擊打飛，<b>傷害共 350</b>！
        </div>
      `;
      this.el.bestiaryList.appendChild(boundaryCard);

      // 九大古神之一：時間之神・殘魂圖鑑卡
      const timeGodCard = document.createElement('div');
      timeGodCard.className = 'monster-card';
      timeGodCard.style.gridColumn = '1 / -1';
      timeGodCard.style.borderColor = 'rgba(253, 224, 71, 0.85)';
      timeGodCard.style.background = 'linear-gradient(135deg, rgba(49, 46, 129, 0.88), rgba(20, 14, 46, 0.95))';
      timeGodCard.innerHTML = `
        <div class="monster-card-head">
          <span class="monster-card-name" style="color:#fef08a">⏳ 九大古神之一 · 時間之神・殘魂（六級之外 · 太古時間聖殿）</span>
          <span class="monster-lv-tag" style="background:rgba(253,224,71,0.28);color:#fef08a">古神殘魂</span>
        </div>
        <div class="monster-card-stats">血量 1000 億 · 原始傷害 20 億 → 世界之神（普神）本尊 9981 道枷鎖壓制後剩 220 · 削去 7000 血觸發切大號抹除</div>
        <div class="monster-card-gimmick">
          <strong>【世界枷鎖束縛】</strong>開戰前世界之神本尊現身，以編織數個紀元的 9981 道枷鎖將其傷害壓制至 220。<br/>
          <strong>【時間禁止】</strong>將玩家徹底凍結於原地 5 秒。<br/>
          <strong>【時間回溯】</strong>逆轉背後時輪，將自身血量回復至 10 秒前的狀態。<br/>
          <strong>【老化】</strong>歲月侵蝕使玩家移動速度、攻擊速度與攻擊力全部減半！<br/>
          <strong>【揮拳】</strong>打出 220 傷重拳並掀起一片狂暴大風。<br/>
          <strong style="color:#fde047">【切大號・命運抹除】</strong>累計打掉 7000 血即透過戰鬥恢復萬分之一本體實力，雙方展開法相，瞬移至背後以【命運能力】一碰抹除殘魂存在！戰後解鎖【時間加速】(長按 T) 與七、八級小怪區域。
        </div>
      `;
      this.el.bestiaryList.appendChild(timeGodCard);

      // 終極主宰：鬼族族長圖鑑卡
      const chiefCard = document.createElement('div');
      chiefCard.className = 'monster-card';
      chiefCard.style.gridColumn = '1 / -1';
      chiefCard.style.borderColor = 'rgba(217, 70, 239, 0.78)';
      chiefCard.style.background = 'linear-gradient(135deg, rgba(64, 10, 92, 0.86), rgba(14, 6, 26, 0.94))';
      chiefCard.innerHTML = `
        <div class="monster-card-head">
          <span class="monster-card-name" style="color:#f5d0fe">👑 終極主宰 · 鬼族族長（陰魂宗門大殿）</span>
          <span class="monster-lv-tag" style="background:rgba(217,70,239,0.34);color:#fae8ff">終極 BOSS</span>
        </div>
        <div class="monster-card-stats">血量 10000 · 傷害 150 · 擊敗解鎖【空間之手】(長按 R) 與鬼族後方 Lv.5／Lv.6 區域</div>
        <div class="monster-card-gimmick">
          <strong>【勾魂球】</strong>高舉雙手蓄力 2 秒，四面八方射出勾魂球（按 Shift 衝刺閃躲）。<br/>
          <strong>【陰魂鬼劍】</strong>高速突襲撞中玩家進入 3D 動畫，連續砍出 108 劍（每劍 2 傷）。<br/>
          <strong>【陰魂鬼光】</strong>蓄力 3 秒由背後輪盤射出追蹤光束，持續 5 秒、每秒傷害 200。<br/>
          <strong>【鬼地】</strong>手碰地蓄力 3 秒令整片地板徹底變黑！
        </div>
      `;
      this.el.bestiaryList.appendChild(chiefCard);

      // 鬼族第一天驕：霸世圖鑑卡
      const bashiCard = document.createElement('div');
      bashiCard.className = 'monster-card';
      bashiCard.style.gridColumn = '1 / -1';
      bashiCard.style.borderColor = 'rgba(244, 63, 94, 0.7)';
      bashiCard.style.background = 'linear-gradient(135deg, rgba(68, 16, 32, 0.82), rgba(18, 10, 24, 0.92))';
      bashiCard.innerHTML = `
        <div class="monster-card-head">
          <span class="monster-card-name" style="color:#fda4af">🔥 鬼族第一天驕 · 最強體修【霸世】（宗門大殿前）</span>
          <span class="monster-lv-tag" style="background:rgba(244,63,94,0.3);color:#ffe4e6">絕世體修</span>
        </div>
        <div class="monster-card-stats">血量 8000 · 攻擊力 120 · 連擊一套 250 傷 · 大跳 150 傷</div>
        <div class="monster-card-gimmick">
          <strong>【平 A・打拳】</strong>一拳 120 傷並轟出狂暴氣浪將玩家震飛。<br/>
          <strong>【瞬身】</strong>瞬間移動至玩家背後打出一記重拳。<br/>
          <strong>【連擊 250 傷】</strong>衝刺命中進入 3D 處決動畫：打飛 → 瞬身背後踢上天 → 凌空重砸大地！<br/>
          <strong>【大跳 150 傷】</strong>躍上高空後重重砸回地面。<br/>
          <strong style="color:#fde047">【世界守衛者評價】</strong>「我全盛時期也只能跟這畜生五五開。」
        </div>
      `;
      this.el.bestiaryList.appendChild(bashiCard);

      // 陰魂鬼域守門人：鬼族泰坦圖鑑卡
      const titanCard = document.createElement('div');
      titanCard.className = 'monster-card';
      titanCard.style.gridColumn = '1 / -1';
      titanCard.style.borderColor = 'rgba(192, 132, 252, 0.6)';
      titanCard.style.background = 'linear-gradient(135deg, rgba(44, 20, 62, 0.78), rgba(16, 12, 26, 0.9))';
      titanCard.innerHTML = `
        <div class="monster-card-head">
          <span class="monster-card-name" style="color:#f0abfc">👹 鬼域守門人 · 鬼族泰坦（陰魂鬼域・鬼門關）</span>
          <span class="monster-lv-tag" style="background:rgba(168,85,247,0.28);color:#f3e8ff">守門人</span>
        </div>
        <div class="monster-card-stats">血量 6666 · 攻擊力 70 · 每 5 秒揮拳一次（打前先蓄力 3 秒）</div>
        <div class="monster-card-gimmick">
          <strong>【攻擊方式・揮拳】</strong>每 5 秒才慢吞吞打出一記 70 傷巨拳，而且出拳前必先原地蓄力 3 秒並顯示大紅圈。<br/>
          <strong style="color:#fde047">【世界守衛者評價】</strong>「這傢伙弱的要命。」
        </div>
      `;
      this.el.bestiaryList.appendChild(titanCard);

      // 高階領主：世界守衛者圖鑑卡
      const guardianCard = document.createElement('div');
      guardianCard.className = 'monster-card';
      guardianCard.style.gridColumn = '1 / -1';
      guardianCard.style.borderColor = 'rgba(245, 158, 11, 0.65)';
      guardianCard.style.background = 'linear-gradient(135deg, rgba(46, 32, 18, 0.78), rgba(22, 16, 30, 0.88))';
      guardianCard.innerHTML = `
        <div class="monster-card-head">
          <span class="monster-card-name" style="color:#fde68a">🌍 高階 BOSS · 世界守衛者（古神遺境 Lv.4）</span>
          <span class="monster-lv-tag" style="background:rgba(245,158,11,0.28);color:#fde68a">高階領主 · 2 分鐘重生</span>
        </div>
        <div class="monster-card-stats">生命 7500 · 攻擊 100 · 體型為大自然精靈 2 倍（四隻巨手） · 擊敗獲 200 EXP＋自然之神（小神）能力【吹風】</div>
        <div class="monster-card-gimmick">
          <strong>【特性】</strong>每 10 秒有 5 秒開啟世界岩土硬化（減傷 50%）；超大範圍腳旁灰霧使視野灰濛濛。<br/>
          <strong>【巨神大跳 100 傷】</strong>蓄力 2 秒躍出高空，紅圈追蹤玩家並於最後 1 秒鎖定重砸。<br/>
          <strong>【三連煙霧彈 0 傷】</strong>蓄力 2 秒扇形連射三顆煙霧彈，命中遮蔽視野 5 秒。<br/>
          <strong>【四手連拳＋衝刺】</strong>蓄力 1 秒依序揮出四隻巨臂（各 50 傷）再接猛烈衝撞（100 傷）。<br/>
          <strong>【整圈尖刺地板 100 傷】</strong>蓄力 3 秒顯示 360° 環形預警，震地召喚一整圈巨型岩刺破土！
        </div>
      `;
      this.el.bestiaryList.appendChild(guardianCard);

      // 先放區域 Boss 圖鑑卡
      const bossCard = document.createElement('div');
      bossCard.className = 'monster-card';
      bossCard.style.gridColumn = '1 / -1';
      bossCard.style.borderColor = 'rgba(163, 230, 53, 0.55)';
      bossCard.style.background = 'linear-gradient(135deg, rgba(28, 42, 26, 0.72), rgba(16, 22, 28, 0.85))';
      bossCard.innerHTML = `
        <div class="monster-card-head">
          <span class="monster-card-name" style="color:#d9f99d">👑 區域 BOSS · 大自然精靈（北方原野）</span>
          <span class="monster-lv-tag" style="background:rgba(239,68,68,0.25);color:#fecaca">BOSS</span>
        </div>
        <div class="monster-card-stats">生命 2500 · 基礎傷害 50 · 體型約玩家 3.5 倍 · 擊敗必掉史詩／古神遺物</div>
        <div class="monster-card-gimmick">
          <strong>【特性】</strong>每 10 秒有 5 秒開啟岩土硬化（減傷 50%）；腳旁灰霧會使靠近的玩家視野灰濛濛。<br/>
          <strong>【大跳 50 傷】</strong>蓄力 2 秒跳出畫面，紅圈持續追蹤玩家並於最後 1 秒鎖定砸落。<br/>
          <strong>【煙霧彈 0 傷】</strong>蓄力 2 秒發射，命中不扣血但遮蔽視野 5 秒。<br/>
          <strong>【揮拳連招】</strong>蓄力 1 秒打出左拳(25) → 右拳(25) → 猛衝撞擊(50)。<br/>
          <strong>【尖刺地板 50 傷】</strong>蓄力 3 秒顯示預警地板，敲地召喚一整排尖刺破土而出。
        </div>
      `;
      this.el.bestiaryList.appendChild(bossCard);

      for (const m of MONSTER_LIST) {
        const card = document.createElement('div');
        card.className = 'monster-card';
        card.innerHTML = `
          <div class="monster-card-head">
            <span class="monster-card-name" style="color:${m.accent}">● ${m.name}</span>
            <span class="monster-lv-tag">LV.${m.level}</span>
          </div>
          <div class="monster-card-stats">生命 ${m.maxHp} · 傷害 ${m.damage} · 擊殺經驗 +${m.exp}</div>
          <div class="monster-card-gimmick"><strong>【${m.gimmickName}】</strong>${m.gimmickDesc}</div>
        `;
        this.el.bestiaryList.appendChild(card);
      }
    }

    _collectItem(item) {
      const p = this.player;
      const slotInfo = EQUIP_SLOTS[item.slot];
      if (!p.equipped[item.slot]) {
        p.equipped[item.slot] = item;
        this.pushLootFeed(
          `自動裝備 <span class="rarity-${item.rarity.id}">[${item.rarity.name}] ${item.name}</span><br><small style="color:#94a3b8">${formatItemStats(item.stats)}</small>`,
          item.rarity.color
        );
      } else if (p.inventory.length < 24) {
        p.inventory.push(item);
        this.pushLootFeed(
          `獲得 ${slotInfo.icon} <span class="rarity-${item.rarity.id}">[${item.rarity.name}] ${item.name}</span>（按 B 查看）`,
          item.rarity.color
        );
      } else {
        p.shards += 1 + item.rarity.tier * 2;
        this.pushLootFeed(`行囊已滿，自動分解 <b>${item.name}</b> 轉化為碎屑`, '#94a3b8');
      }
      global.Sound.playLoot(item.rarity.tier);
    }

    // ==================== 主迴圈 ====================
    _loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      const timeSec = now * 0.001;

      const inVillageCs = this.villageEvent && this.villageEvent.isCutscenePlaying();
      const inGuardianCs = this.guardianCutscene && this.guardianCutscene.isPlaying();
      const inSectCs = this.sectCutscene && this.sectCutscene.isPlaying();
      const inBashiCombo = this.bashiComboCutscene && this.bashiComboCutscene.isPlaying();
      const inSword108 = this.ghostSword108Cutscene && this.ghostSword108Cutscene.isPlaying();
      const inChiefIntro = this.chiefIntroCutscene && this.chiefIntroCutscene.isPlaying();
      const inChiefWin = this.chiefVictoryCutscene && this.chiefVictoryCutscene.isPlaying();
      const inTimeGodIntro = this.timeGodIntroCutscene && this.timeGodIntroCutscene.isPlaying();
      const inTimeGodFate = this.timeGodFateCutscene && this.timeGodFateCutscene.isPlaying();
      const inBoundaryExec = this.boundaryExecCutscene && this.boundaryExecCutscene.isPlaying();
      const inAnyCs =
        inVillageCs || inGuardianCs || inSectCs || inBashiCombo ||
        inSword108 || inChiefIntro || inChiefWin || inTimeGodIntro || inTimeGodFate || inBoundaryExec;

      if (this.started && inAnyCs) {
        // 3D 實機運鏡過場動畫播放中（直接操控 Three.js 攝影機與 3D 角色演出！）
        this.world.update(dt, timeSec, this.player);
        if (inBoundaryExec) {
          this.boundaryExecCutscene.update(dt, timeSec);
        } else if (inTimeGodFate) {
          this.timeGodFateCutscene.update(dt, timeSec);
        } else if (inTimeGodIntro) {
          this.timeGodIntroCutscene.update(dt, timeSec);
        } else if (inSword108) {
          this.ghostSword108Cutscene.update(dt, timeSec);
        } else if (inChiefIntro) {
          this.chiefIntroCutscene.update(dt, timeSec);
        } else if (inChiefWin) {
          this.chiefVictoryCutscene.update(dt, timeSec);
        } else if (inBashiCombo) {
          this.bashiComboCutscene.update(dt, timeSec);
        } else if (inSectCs) {
          this.sectCutscene.update(dt, timeSec);
        } else if (inGuardianCs) {
          this.guardianCutscene.update(dt, timeSec);
        } else {
          this.villageEvent.update(dt, dt, timeSec);
        }
        this.slashes = this.slashes.filter((s) => s.update(dt));
        this.vfxEffects = this.vfxEffects.filter((v) => v.update(dt));
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const pt = this.particles[i];
          pt.life -= dt;
          if (pt.life <= 0) {
            this.scene.remove(pt.mesh);
            pt.mat.dispose();
            this.particles.splice(i, 1);
            continue;
          }
          pt.vy -= 9.5 * dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          pt.mesh.scale.setScalar(pt.size * (pt.life / pt.maxLife));
          pt.mat.opacity = pt.life / pt.maxLife;
        }
      } else if (this.started && !this.paused) {
        this._update(dt, timeSec);
      } else {
        // 標題頁背景緩緩環繞原初草原展示 3D 風景
        if (!this.started) {
          this.camYaw += dt * 0.14;
          this.world.update(dt, timeSec, this.player);
          this._updateCamera(dt, true);
        }
      }

      this.renderer.render(this.scene, this.camera);
      this._renderOverlay(timeSec);
      if (this.started && !inAnyCs) {
        this._renderMinimap();
      }

      requestAnimationFrame((t) => this._loop(t));
    }

    _update(dt, time) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
        return;
      }

      if (this.shakeTime > 0) this.shakeTime -= dt;
      if (this.levelUpFlash > 0) this.levelUpFlash = Math.max(0, this.levelUpFlash - dt * 1.4);
      if (this.timeBurstFlash > 0) this.timeBurstFlash = Math.max(0, this.timeBurstFlash - dt);
      if (this.tpFlash > 0) this.tpFlash = Math.max(0, this.tpFlash - dt);
      if (this.mistToastCooldown > 0) this.mistToastCooldown -= dt;

      // Q / E 鍵盤順滑旋轉 3D 鏡頭
      if (this.input.rotLeft) this.camYaw += dt * 2.1;
      if (this.input.rotRight) this.camYaw -= dt * 2.1;

      // 按住攻擊鍵自動連段
      if (this.input.attackHeld && this.player.attackCooldown <= 0) {
        this._triggerPlayerAttack(this.input.attackByMouse);
      }

      // 長按 R (≥0.28s) 施展空間法則進階用法【空間之手】直接舉起敵人！
      if (this.rKeyDown && !this.rHoldTriggered && this.player.spaceHandUnlocked) {
        this.rHoldTimer += dt;
        if (this.rHoldTimer >= 0.28) {
          this.rHoldTriggered = true;
          this._triggerSpaceHand();
        }
      }

      // 長按 T (≥0.28s) 施展更強的時間權能【時間加速】大幅加快自己移動與揮劍速度！
      if (this.tKeyDown && !this.tHoldTriggered && this.player.timeAccelUnlocked) {
        this.tHoldTimer += dt;
        if (this.tHoldTimer >= 0.28) {
          this.tHoldTriggered = true;
          this._triggerTimeAccel();
        }
      }

      // 【時間之力】世界流速倍率：依目前強化等級動態減緩（初始 0.70x，滿 20 次可達 0.30x）
      const worldScale = this.player.timeSlowTimer > 0 ? this.player.getTimeSlowScale() : 1.0;
      const worldDt = dt * worldScale;
      this.worldTime += worldDt;

      // 玩家更新（保持 1.0 倍速；若開啟時間加速則自身疾速移動）
      const mv = this._getMoveVector();
      const hitMist = this.player.update(dt, time, mv, this.world);
      if (hitMist && this.mistToastCooldown <= 0) {
        this.mistToastCooldown = 4.5;
        if (hitMist === 'village_back') {
          this.showToast('村莊後方被濃密灰霧封鎖……必須先擊敗【陰魂鬼族大長老】，這片灰霧才會散去！');
        } else if (hitMist === 'ghost_gate_sealed') {
          this.showToast('巨型鬼門被守門結界封鎖……先擊倒守門人【鬼族泰坦】即可強闖鬼族宗門！');
        } else if (hitMist === 'sect_hall_sealed') {
          this.showToast('鬼族宗門大殿正門緊閉，先擊敗殿前的第一天驕【霸世】！');
        } else if (hitMist === 'time_gate_sealed') {
          this.showToast('前方被太古時光結界封鎖……需先擊退九大古神之一【時間之神・殘魂】才可踏入七、八級區域！');
        } else if (hitMist === 'boundary_gate_sealed') {
          this.showToast('死寂邊界死門緊閉！擊敗孤高劍客傀儡【守界者】方可跨入【死寂大陸】(Lv.20~22)！');
        } else {
          this.showToast(
            this.world.expanded
              ? '遠方邊境仍被九大古神的灰霧封鎖……'
              : '九大古神布下的灰霧封鎖了去路……擊敗北方的【大自然精靈】也許能破開迷霧！'
          );
        }
      }

      // 區域切換提示
      const zone = this.world.getZone(this.player.x, this.player.z);
      if (zone.id !== this.currentZoneId) {
        this.currentZoneId = zone.id;
        this.showToast(`進入區域：【${zone.name}】`);
      }

      // 3D 世界（套用 worldDt）與鏡頭更新 + 時間之力／時間加速動態霧色／FOV 張力變化
      this.world.update(worldDt, this.worldTime, this.player);
      const isTimeActive = this.player.timeSlowTimer > 0;
      const isAccelActive = this.player.timeAccelTimer > 0;
      const targetFov = isAccelActive ? 58 : isTimeActive ? (this.timeBurstFlash > 0.35 ? 57 : 53) : 50;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
        this.camera.updateProjectionMatrix();
      }
      if (this.scene.fog && this.scene.fog.color) {
        this.scene.fog.color.lerp(isTimeActive ? this.timeFogColor : this.baseFogColor, Math.min(1, dt * 6));
      }
      if (this.world.sunLight) {
        const targetSun = isTimeActive ? 0.82 : 1.25;
        this.world.sunLight.intensity += (targetSun - this.world.sunLight.intensity) * Math.min(1, dt * 6);
      }
      this._updateCamera(dt, false);

      // 晨霧村莊事件導演更新（抵達觸發斬旗 3D 動畫 / 150 鬼族攻城戰 / 大長老 3D 動畫）
      if (this.villageEvent) {
        this.villageEvent.update(dt, worldDt, this.worldTime);
      }

      // 大自然精靈每 30 秒自動刷新
      if (this.boss && this.boss.dead && this.bossRespawnTimer > 0) {
        this.bossRespawnTimer -= dt;
        if (this.bossRespawnTimer <= 0) {
          this.bossRespawnTimer = 0;
          this.boss.resetForRematch();
          this.showToast('區域 BOSS【大自然精靈】已於原初草原北方重新刷新！');
        }
      }

      // 世界守衛者每 2 分鐘（120 秒）自動重生
      if (this.worldGuardian && this.worldGuardian.dead && this.guardianRespawnTimer > 0) {
        this.guardianRespawnTimer -= dt;
        if (this.guardianRespawnTimer <= 0) {
          this.guardianRespawnTimer = 0;
          this.worldGuardian.resetForRematch();
          this.showToast('高階 BOSS【世界守衛者】已於古神遺境北方重新重生！');
        }
      }

      // 鬼族泰坦每 60 秒自動刷新
      if (this.ghostTitan && this.ghostTitan.dead && this.titanRespawnTimer > 0) {
        this.titanRespawnTimer -= dt;
        if (this.titanRespawnTimer <= 0) {
          this.titanRespawnTimer = 0;
          this.ghostTitan.resetForRematch();
          this.showToast('鬼域守門人【鬼族泰坦】已於鬼門關前重新站崗！');
        }
      }

      // 鬼族第一天驕【霸世】與終極主宰【鬼族族長】嚴格互斥刷新：另一人在場時絕不亂入刷新！
      const chiefOnField = this.ghostChief && !this.ghostChief.dead;
      const bashiOnField = this.bashi && !this.bashi.dead;
      if (this.bashi && this.bashi.dead && this.bashiRespawnTimer > 0 && !chiefOnField) {
        this.bashiRespawnTimer -= dt;
        if (this.bashiRespawnTimer <= 0) {
          this.bashiRespawnTimer = 0;
          this._deactivateGhostChief();
          this.bashi.resetForRematch();
          this.showToast('鬼族第一天驕【霸世】已於宗門大殿前重整戰意！');
        }
      }

      // 終極主宰【鬼族族長】每 2 分鐘自動刷新（若霸世正在殿前，暫停族長刷新，避免要打霸世時族長直接出來！）
      if (this.ghostChief && this.ghostChief.dead && this.chiefRespawnTimer > 0 && !bashiOnField) {
        this.chiefRespawnTimer -= dt;
        if (this.chiefRespawnTimer <= 0) {
          this.chiefRespawnTimer = 0;
          this._deactivateBashi();
          this.ghostChief.resetForRematch();
          this.showToast('終極主宰【鬼族族長】已於宗門大殿前重新凝聚鬼氣！');
        }
      }

      // 死寂邊界劍客傀儡【守界者】每 2 分鐘自動重新凝聚
      if (this.boundaryKeeper && this.boundaryKeeper.dead && this.boundaryRespawnTimer > 0) {
        this.boundaryRespawnTimer -= dt;
        if (this.boundaryRespawnTimer <= 0) {
          this.boundaryRespawnTimer = 0;
          this.boundaryKeeper.resetForRematch();
          this.showToast('死寂邊界【守界者】已於死門前重新凝聚劍客傀儡！');
        }
      }

      // 死寂大陸絕地巨獸【萬骸骨龍・燼滅】每 2 分鐘自動重新拼組骸骨
      if (this.boneDragon && this.boneDragon.dead && this.dragonRespawnTimer > 0) {
        this.dragonRespawnTimer -= dt;
        if (this.dragonRespawnTimer <= 0) {
          this.dragonRespawnTimer = 0;
          this.boneDragon.resetForRematch();
          this.showToast('寂滅深陸【萬骸骨龍・燼滅】已重新拼組萬骸甦醒！');
        }
      }

      // 持續補怪（Lv.1~Lv.8 + 死寂大陸 Lv.20~Lv.22 全區域魔物）
      this.spawnTimer += worldDt;
      if (this.spawnTimer >= 1.5) {
        this.spawnTimer = 0;
        const lv1Count = this.monsters.filter((m) => m.level === 1).length;
        const lv2Count = this.monsters.filter((m) => m.level === 2).length;
        const lv3Count = this.monsters.filter((m) => m.level === 3).length;
        const lv4Count = this.monsters.filter((m) => m.level === 4).length;
        const lv5Count = this.monsters.filter((m) => m.level === 5).length;
        const lv6Count = this.monsters.filter((m) => m.level === 6).length;
        const lv7Count = this.monsters.filter((m) => m.level === 7).length;
        const lv8Count = this.monsters.filter((m) => m.level === 8).length;
        const lv20Count = this.monsters.filter((m) => m.level === 20).length;
        const lv21Count = this.monsters.filter((m) => m.level === 21).length;
        const lv22Count = this.monsters.filter((m) => m.level === 22).length;
        if (lv1Count < this.maxMonsters) {
          this._spawnOneMonster(18);
        }
        if (this.world.expanded && lv2Count < this.maxLv2Monsters) {
          this._spawnOneLv2Monster(18);
        }
        if (this.world.beyondVillageExpanded) {
          if (lv3Count < this.maxLv3Monsters) this._spawnZoneMonster(3, -408, -536, 18);
          if (lv4Count < this.maxLv4Monsters) this._spawnZoneMonster(4, -548, -708, 18);
        }
        if (this.world.beyondSectExpanded) {
          if (lv5Count < this.maxLv5Monsters) this._spawnZoneMonster(5, -1178, -1325, 18);
          if (lv6Count < this.maxLv6Monsters) this._spawnZoneMonster(6, -1345, -1505, 18);
        }
        if (this.world.beyondTimeExpanded) {
          if (lv7Count < this.maxLv7Monsters) this._spawnZoneMonster(7, -1835, -2015, 18);
          if (lv8Count < this.maxLv8Monsters) this._spawnZoneMonster(8, -2035, -2215, 18);
        }
        if (this.world.deadContinentExpanded) {
          if (lv20Count < this.maxLv20Monsters) this._spawnZoneMonster(20, -2480, -2640, 18);
          if (lv21Count < this.maxLv21Monsters) this._spawnZoneMonster(21, -2680, -2840, 18);
          if (lv22Count < this.maxLv22Monsters) this._spawnZoneMonster(22, -2880, -3030, 18);
        }
      }

      // 更新 3D 魔物（受時間之力 0.7x 減緩）
      for (const m of this.monsters) {
        m.update(worldDt, this.worldTime, this.player, this.world, this);
      }
      this.monsters = this.monsters.filter((m) => !m.dead);

      // 更新各區域 BOSS（被【空間之手】舉起時定身懸浮於半空）
      let bossMist = 0;
      if (this.boss && !(this.boss.spaceLiftTimer > 0)) {
        this.boss.update(worldDt, this.worldTime, this.player, this);
        bossMist = Math.max(bossMist, this.boss.getFootMistFactor(this.player.x, this.player.z));
      }
      if (this.worldGuardian && !(this.worldGuardian.spaceLiftTimer > 0)) {
        this.worldGuardian.update(worldDt, this.worldTime, this.player, this);
        bossMist = Math.max(bossMist, this.worldGuardian.getFootMistFactor(this.player.x, this.player.z));
      }
      if (this.ghostTitan && !(this.ghostTitan.spaceLiftTimer > 0)) {
        this.ghostTitan.update(worldDt, this.worldTime, this.player, this);
      }
      if (this.bashi && !(this.bashi.spaceLiftTimer > 0)) {
        this.bashi.update(worldDt, this.worldTime, this.player, this);
      }
      if (this.ghostChief && !(this.ghostChief.spaceLiftTimer > 0)) {
        this.ghostChief.update(worldDt, this.worldTime, this.player, this);
      }
      if (this.timeGod && !(this.timeGod.spaceLiftTimer > 0)) {
        this.timeGod.update(worldDt, this.worldTime, this.player, this);
      }
      if (this.boundaryKeeper && !(this.boundaryKeeper.spaceLiftTimer > 0)) {
        this.boundaryKeeper.update(worldDt, this.worldTime, this.player, this);
      }
      if (this.boneDragon && !(this.boneDragon.spaceLiftTimer > 0)) {
        this.boneDragon.update(worldDt, this.worldTime, this.player, this);
      }
      this.bossFootMistFactor = bossMist;
      if (this.bossFootMistFactor > 0.01) {
        this.scene.fog.density = Math.max(this.scene.fog.density, 0.014 + this.bossFootMistFactor * 0.048);
      }

      // 魔物彼此防重疊
      for (let i = 0; i < this.monsters.length; i++) {
        for (let j = i + 1; j < this.monsters.length; j++) {
          const a = this.monsters[i];
          const b = this.monsters[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz) || 0.01;
          const minD = a.radius + b.radius + 0.25;
          if (dist < minD) {
            const push = (minD - dist) * 0.35;
            a.x -= (dx / dist) * push;
            a.z -= (dz / dist) * push;
            b.x += (dx / dist) * push;
            b.z += (dz / dist) * push;
          }
        }
      }

      // 更新地面干擾（受 0.7x 減緩）、斬擊、空間/時間 3D 特效與掉落物
      this.hazards = this.hazards.filter((h) => h.update(worldDt, this.player, this));
      this.slashes = this.slashes.filter((s) => s.update(dt));
      this.vfxEffects = this.vfxEffects.filter((v) => v.update(dt));

      for (const drop of this.lootDrops) {
        if (drop.update(dt, time, this.player, this.world)) {
          this._collectItem(drop.item);
        }
      }
      this.lootDrops = this.lootDrops.filter((d) => !d.collected);

      // 更新 3D 經驗光球飛向玩家
      for (let i = this.expOrbs.length - 1; i >= 0; i--) {
        const o = this.expOrbs[i];
        o.age += dt;
        const dx = this.player.x - o.x;
        const dy = this.player.y + 1.1 - o.y;
        const dz = this.player.z - o.z;
        const dist = Math.hypot(dx, dy, dz) || 0.01;
        const spd = 9 + o.age * 22;
        o.x += (dx / dist) * spd * dt;
        o.y += (dy / dist) * spd * dt + Math.max(0, o.vy) * dt;
        o.vy -= 10 * dt;
        o.z += (dz / dist) * spd * dt;
        o.mesh.position.set(o.x, o.y, o.z);

        if (dist < 1.1) {
          this.scene.remove(o.mesh);
          this.expOrbs.splice(i, 1);
          const gained = this.player.gainExp(o.amount);
          this.addFloatingText(this.player.x, this.player.y + 2.5, this.player.z, `+${o.amount} EXP`, '#fde047', 13);
          if (gained > 0) {
            this._onPlayerLevelUp(gained);
          }
        }
      }

      // 更新 3D 粒子（受時間之力 0.7x 影響）
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= worldDt;
        if (pt.life <= 0) {
          this.scene.remove(pt.mesh);
          pt.mat.dispose();
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy -= 9.5 * worldDt;
        pt.mesh.position.x += pt.vx * worldDt;
        pt.mesh.position.y += pt.vy * worldDt;
        pt.mesh.position.z += pt.vz * worldDt;
        pt.mesh.rotation.x += worldDt * 6;
        pt.mesh.rotation.y += worldDt * 5;
        const ratio = pt.life / pt.maxLife;
        pt.mesh.scale.setScalar(pt.size * ratio);
        pt.mat.opacity = ratio;
      }

      // 更新浮字
      for (const ft of this.floatingTexts) {
        ft.y += ft.vy * dt;
        ft.vy *= Math.pow(0.2, dt);
        ft.life -= dt;
      }
      this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);

      this._syncHud();
    }

    _updateCamera(dt, isTitle) {
      const targetY = this.player.y + (isTitle ? 1.8 : 1.45);
      const lerp = 1 - Math.pow(0.0008, dt);
      this.camLookTarget.x += (this.player.x - this.camLookTarget.x) * lerp;
      this.camLookTarget.y += (targetY - this.camLookTarget.y) * lerp;
      this.camLookTarget.z += (this.player.z - this.camLookTarget.z) * lerp;

      const dist = isTitle ? 15.5 : this.camDist;
      const pitch = isTitle ? 0.36 : this.camPitch;
      const horiz = Math.cos(pitch) * dist;
      const vert = Math.sin(pitch) * dist;

      let sx = 0, sy = 0;
      if (this.shakeTime > 0) {
        sx = (Math.random() - 0.5) * this.shakePower;
        sy = (Math.random() - 0.5) * this.shakePower;
      }

      const cx = this.camLookTarget.x + Math.sin(this.camYaw) * horiz + sx;
      const cz = this.camLookTarget.z + Math.cos(this.camYaw) * horiz;
      const groundAtCam = this.world.getHeight(cx, cz);
      const minGroundY = groundAtCam + 0.35;
      const rawCy = this.camLookTarget.y + vert;
      const cy = Math.max(minGroundY, rawCy) + sy;

      // 當鏡頭壓低至玩家下方（負俯仰角）時，貼地防穿模並自然抬高注視點實現低角度仰視
      const lookPoint = this.camLookTarget.clone();
      if (rawCy < minGroundY) {
        lookPoint.y += (minGroundY - rawCy) * 0.85;
      }

      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(lookPoint);
    }

    // ==================== 2D 螢幕投影圖層（魔物血條、掉寶標籤、浮字、環境氛圍） ====================
    _projectToScreen(x, y, z) {
      const v = new THREE.Vector3(x, y, z);
      v.project(this.camera);
      if (v.z > 1) return null; // 在鏡頭後方
      return {
        x: (v.x * 0.5 + 0.5) * this.width,
        y: (-v.y * 0.5 + 0.5) * this.height,
        depth: v.z,
      };
    }

    _drawRoundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    _renderOverlay(time) {
      const ctx = this.overlayCtx;
      ctx.clearRect(0, 0, this.width, this.height);
      if (!this.started) return;
      if (
        (this.villageEvent && this.villageEvent.isCutscenePlaying()) ||
        (this.guardianCutscene && this.guardianCutscene.isPlaying()) ||
        (this.sectCutscene && this.sectCutscene.isPlaying()) ||
        (this.bashiComboCutscene && this.bashiComboCutscene.isPlaying()) ||
        (this.ghostSword108Cutscene && this.ghostSword108Cutscene.isPlaying()) ||
        (this.chiefIntroCutscene && this.chiefIntroCutscene.isPlaying()) ||
        (this.chiefVictoryCutscene && this.chiefVictoryCutscene.isPlaying()) ||
        (this.timeGodIntroCutscene && this.timeGodIntroCutscene.isPlaying()) ||
        (this.timeGodFateCutscene && this.timeGodFateCutscene.isPlaying()) ||
        (this.boundaryExecCutscene && this.boundaryExecCutscene.isPlaying())
      ) return;

      // 1. 魔物頭頂 Lv.1 / Lv.2 名稱與血條 + 陰魂鬼兵血條
      ctx.textAlign = 'center';
      if (this.villageEvent && this.villageEvent.soldiers.length > 0) {
        for (const s of this.villageEvent.soldiers) {
          const dist = Math.hypot(s.x - this.player.x, s.z - this.player.z);
          if (dist > 40) continue;
          const pos = this._projectToScreen(s.x, s.y + s.jumpY + 2.4, s.z);
          if (!pos) continue;
          const hpRatio = Math.max(0, s.hp / s.maxHp);
          ctx.fillStyle = 'rgba(12, 8, 22, 0.8)';
          this._drawRoundRect(ctx, pos.x - 28, pos.y, 56, 7, 3.5);
          ctx.fill();
          ctx.fillStyle = '#c084fc';
          this._drawRoundRect(ctx, pos.x - 27, pos.y + 1, Math.max(2, 54 * hpRatio), 5, 2.5);
          ctx.fill();
          ctx.font = '700 11px "PingFang TC", sans-serif';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(8, 6, 16, 0.82)';
          ctx.strokeText('陰魂鬼兵', pos.x, pos.y - 5);
          ctx.fillStyle = '#f3e8ff';
          ctx.fillText('陰魂鬼兵', pos.x, pos.y - 5);
        }
      }
      for (const m of this.monsters) {
        const dist = Math.hypot(m.x - this.player.x, m.z - this.player.z);
        if (dist > 38) continue;
        const pos = this._projectToScreen(m.x, m.y + m.jumpY + (m.level >= 2 ? 2.75 : 2.35), m.z);
        if (!pos) continue;

        const hpRatio = Math.max(0, m.hp / m.maxHp);
        if (hpRatio < 1) {
          ctx.fillStyle = 'rgba(10, 15, 22, 0.76)';
          this._drawRoundRect(ctx, pos.x - 26, pos.y, 52, 7, 3.5);
          ctx.fill();
          ctx.fillStyle =
            m.armoredTimer > 0 ? '#facc15'
            : m.level >= 22 ? '#e11d48'
            : m.level === 21 ? '#f97316'
            : m.level >= 20 ? '#cbd5e1'
            : m.level >= 8 ? '#fde047'
            : m.level === 7 ? '#2dd4bf'
            : m.level === 6 ? '#38bdf8'
            : m.level === 5 ? '#c084fc'
            : m.level >= 4 ? '#f43f5e'
            : m.level === 3 ? '#38bdf8'
            : m.level === 2 ? '#fb923c'
            : '#f43f5e';
          this._drawRoundRect(ctx, pos.x - 25, pos.y + 1, Math.max(2, 50 * hpRatio), 5, 2.5);
          ctx.fill();
        }
        ctx.font = m.level >= 2 ? '700 11.5px "PingFang TC", sans-serif' : '600 11px "PingFang TC", sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(8, 12, 18, 0.78)';
        const label = `Lv.${m.level} ${m.def.name}`;
        ctx.strokeText(label, pos.x, pos.y - 5);
        ctx.fillStyle =
          m.level >= 22 ? '#fda4af'
          : m.level === 21 ? '#fdba74'
          : m.level >= 20 ? '#e2e8f0'
          : m.level >= 8 ? '#ffffff'
          : m.level === 7 ? '#5eead4'
          : m.level === 6 ? '#bae6fd'
          : m.level === 5 ? '#e9d5ff'
          : m.level >= 4 ? '#fda4af'
          : m.level === 3 ? '#7dd3fc'
          : m.level === 2 ? '#fde047'
          : '#f8fafc';
        ctx.fillText(label, pos.x, pos.y - 5);
      }

      // 1.5 晨霧村莊村民頭頂名牌（目前無功能互動）
      if (this.world.expanded && this.world.villagers.length > 0) {
        for (const v of this.world.villagers) {
          const dist = Math.hypot(v.x - this.player.x, v.z - this.player.z);
          if (dist > 28) continue;
          const pos = this._projectToScreen(v.x, v.y + 2.25, v.z);
          if (!pos) continue;
          ctx.font = '600 11px "PingFang TC", sans-serif';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(10, 15, 22, 0.76)';
          ctx.strokeText(v.name, pos.x, pos.y);
          ctx.fillStyle = '#a7f3d0';
          ctx.fillText(v.name, pos.x, pos.y);
        }
      }

      // 2. 掉落裝備名稱標籤
      for (const drop of this.lootDrops) {
        const pos = this._projectToScreen(drop.x, drop.y + 1.85, drop.z);
        if (!pos) continue;
        ctx.font = '700 11.5px "PingFang TC", sans-serif';
        const label = `[${drop.item.rarity.name}] ${drop.item.name}`;
        const tw = ctx.measureText(label).width + 14;
        ctx.fillStyle = 'rgba(10, 15, 22, 0.78)';
        this._drawRoundRect(ctx, pos.x - tw / 2, pos.y - 16, tw, 20, 6);
        ctx.fill();
        ctx.fillStyle = drop.item.rarity.color;
        ctx.fillText(label, pos.x, pos.y - 2);
      }

      // 3. 浮動傷害數字與提示
      for (const ft of this.floatingTexts) {
        const pos = this._projectToScreen(ft.x, ft.y, ft.z);
        if (!pos) continue;
        const a = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.45)));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `800 ${ft.size}px "PingFang TC", sans-serif`;
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = 'rgba(8, 12, 18, 0.82)';
        ctx.strokeText(ft.text, pos.x, pos.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, pos.x, pos.y);
        ctx.restore();
      }

      // 4. 靠近邊界灰霧 或 大自然精靈腳旁灰霧（視野灰濛濛）
      const edgeMist = this.world.getMistFactor(this.player.x, this.player.z);
      const footMist = this.bossFootMistFactor || 0;
      if (edgeMist > 0.02) {
        const vig = ctx.createRadialGradient(
          this.width / 2, this.height / 2, this.height * 0.25,
          this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.72
        );
        vig.addColorStop(0, 'rgba(165, 175, 182, 0)');
        vig.addColorStop(1, `rgba(148, 158, 166, ${0.52 * edgeMist})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (footMist > 0.02) {
        // 腳旁灰霧：整片視野變得灰濛濛，周圍翻湧淡灰霧團
        ctx.fillStyle = `rgba(154, 164, 173, ${0.46 * footMist})`;
        ctx.fillRect(0, 0, this.width, this.height);
        const fVig = ctx.createRadialGradient(
          this.width / 2, this.height / 2, this.height * 0.14,
          this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.68
        );
        fVig.addColorStop(0, 'rgba(166, 176, 184, 0.08)');
        fVig.addColorStop(1, `rgba(130, 140, 148, ${0.56 * footMist})`);
        ctx.fillStyle = fVig;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // 4.5 大自然精靈煙霧彈致盲（遮住視野 5 秒）
      if (this.player.debuffs.smokeBlind > 0) {
        const fade = Math.min(1, this.player.debuffs.smokeBlind / 0.75);
        // 濃密灰白煙幕大幅遮蔽畫面
        const smokeBg = ctx.createRadialGradient(
          this.width / 2, this.height / 2, 18,
          this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.62
        );
        smokeBg.addColorStop(0, `rgba(176, 185, 194, ${0.84 * fade})`);
        smokeBg.addColorStop(0.55, `rgba(148, 158, 168, ${0.95 * fade})`);
        smokeBg.addColorStop(1, `rgba(116, 126, 136, ${0.98 * fade})`);
        ctx.fillStyle = smokeBg;
        ctx.fillRect(0, 0, this.width, this.height);

        // 動態翻滾煙霧雲團
        ctx.save();
        ctx.globalAlpha = 0.42 * fade;
        for (let i = 0; i < 12; i++) {
          const sx = ((i * 223 + time * 68 * (i % 2 === 0 ? 1 : -1)) % (this.width + 260) + this.width + 260) % (this.width + 260) - 130;
          const sy = ((i * 157 + Math.sin(time * 1.4 + i) * 70) % (this.height + 200) + this.height + 200) % (this.height + 200) - 100;
          const r = 110 + (i % 4) * 45;
          const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, r);
          g.addColorStop(0, 'rgba(226, 232, 240, 0.9)');
          g.addColorStop(1, 'rgba(203, 213, 225, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 中央淡提示剩餘遮蔽秒數
        ctx.save();
        ctx.globalAlpha = 0.9 * fade;
        ctx.font = '700 18px "PingFang TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(`煙霧遮蔽視野中… ${this.player.debuffs.smokeBlind.toFixed(1)}s`, this.width / 2, this.height * 0.34);
        ctx.restore();
      }

      // 5. 毛怪絨毛干擾（螢幕飄過絨毛絮）
      if (this.player.debuffs.fuzz > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.7, this.player.debuffs.fuzz * 0.45);
        for (let i = 0; i < 14; i++) {
          const fx = ((i * 197 + time * 55) % (this.width + 80)) - 40;
          const fy = ((i * 131 + Math.sin(time * 2 + i) * 60 + time * 24) % (this.height + 60)) - 30;
          ctx.fillStyle = 'rgba(255, 248, 228, 0.78)';
          ctx.beginPath();
          ctx.arc(fx, fy, 10 + (i % 4) * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5.5 陰魂鬼兵【勾魂球】命中：視線變暗 5 秒！
      if (this.player.debuffs.soulDark > 0) {
        const fade = Math.min(1, this.player.debuffs.soulDark / 0.7);
        const darkGrad = ctx.createRadialGradient(
          this.width / 2, this.height / 2, Math.min(this.width, this.height) * 0.12,
          this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.58
        );
        darkGrad.addColorStop(0, `rgba(18, 6, 32, ${0.42 * fade})`);
        darkGrad.addColorStop(0.55, `rgba(12, 4, 24, ${0.84 * fade})`);
        darkGrad.addColorStop(1, `rgba(4, 2, 10, ${0.96 * fade})`);
        ctx.fillStyle = darkGrad;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // 6. 【時間之力】大幅度視覺變化：啟動衝擊環＋巨型旋轉星盤時鐘＋宇宙紫金時緩色調＋浮空光屑
      if (this.timeBurstFlash > 0) {
        const p = 1 - this.timeBurstFlash / 0.78;
        const maxR = Math.hypot(this.width, this.height) * 0.65;
        ctx.save();
        // 瞬間冷紫金閃白過渡
        ctx.fillStyle = `rgba(216, 180, 254, ${(1 - p) * 0.32})`;
        ctx.fillRect(0, 0, this.width, this.height);
        // 擴張中的時空衝擊光環
        ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - p) * 0.92})`;
        ctx.lineWidth = 10 * (1 - p) + 2;
        ctx.beginPath();
        ctx.arc(this.width / 2, this.height / 2, p * maxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(103, 232, 249, ${(1 - p) * 0.85})`;
        ctx.lineWidth = 5 * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(this.width / 2, this.height / 2, Math.max(10, (p - 0.08) * maxR), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (this.player.timeSlowTimer > 0) {
        const pulse = 0.86 + 0.14 * Math.sin(time * 4.2);
        const cx = this.width / 2;
        const cy = this.height / 2;
        const dialR = Math.min(this.width, this.height) * 0.44;

        // 宇宙紫藍領域暗角與低飽和冷色氛圍
        const tVig = ctx.createRadialGradient(cx, cy, this.height * 0.22, cx, cy, Math.max(this.width, this.height) * 0.72);
        tVig.addColorStop(0, 'rgba(76, 29, 149, 0.12)');
        tVig.addColorStop(0.65, `rgba(67, 24, 145, ${0.32 * pulse})`);
        tVig.addColorStop(1, `rgba(24, 15, 62, ${0.62 * pulse})`);
        ctx.fillStyle = tVig;
        ctx.fillRect(0, 0, this.width, this.height);

        // 巨型半透明旋轉星盤時鐘刻度與逆轉指針
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = `rgba(216, 180, 254, ${0.24 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, dialR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([10, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, dialR * 0.9, -time * 0.3, -time * 0.3 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // 12 方位時鐘刻度
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 - time * 0.08;
          const r1 = dialR * (i % 3 === 0 ? 0.86 : 0.92);
          const r2 = dialR * 1.0;
          ctx.strokeStyle = i % 3 === 0 ? 'rgba(253, 224, 71, 0.42)' : 'rgba(196, 181, 253, 0.26)';
          ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
          ctx.stroke();
        }

        // 緩慢逆轉的金紫指針
        const slowAngle = -time * 0.9;
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(slowAngle) * dialR * 0.62, Math.sin(slowAngle) * dialR * 0.62);
        ctx.stroke();
        ctx.restore();

        // 上浮的金紫時間光屑絲帶
        ctx.save();
        for (let i = 0; i < 20; i++) {
          const sx = ((i * 173 + Math.sin(time + i) * 35) % this.width + this.width) % this.width;
          const sy = ((this.height - ((time * 42 + i * 97) % (this.height + 60))) + this.height) % (this.height + 60) - 30;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.45)' : 'rgba(192, 132, 252, 0.48)';
          ctx.fillRect(sx, sy, 2.5, 16 + (i % 3) * 8);
        }
        ctx.restore();
      }

      // 6.5 瞬間移動空間閃光
      if (this.tpFlash > 0) {
        ctx.fillStyle = `rgba(103, 232, 249, ${(this.tpFlash / 0.28) * 0.26})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // 6.6 時間之神【時間禁止】凍結 5 秒冰紫停滯畫面
      if (this.player.debuffs.timeFreeze > 0) {
        const cx = this.width / 2;
        const cy = this.height / 2;
        const fVig = ctx.createRadialGradient(cx, cy, this.height * 0.16, cx, cy, Math.max(this.width, this.height) * 0.68);
        fVig.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
        fVig.addColorStop(0.65, 'rgba(79, 70, 229, 0.36)');
        fVig.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
        ctx.fillStyle = fVig;
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.save();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(this.width, this.height) * 0.34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '800 22px "PingFang TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        const fTxt = `❄ 時間禁止凍結中… ${this.player.debuffs.timeFreeze.toFixed(1)}s`;
        ctx.strokeText(fTxt, cx, this.height * 0.31);
        ctx.fillStyle = '#bae6fd';
        ctx.fillText(fTxt, cx, this.height * 0.31);
        ctx.restore();
      }

      // 6.7 時間之神【老化】歲月凋零棕灰暗角（移速／攻速／攻擊力減半）
      if (this.player.debuffs.aging > 0) {
        const cx = this.width / 2;
        const cy = this.height / 2;
        const aVig = ctx.createRadialGradient(cx, cy, this.height * 0.22, cx, cy, Math.max(this.width, this.height) * 0.7);
        aVig.addColorStop(0, 'rgba(120, 102, 72, 0.10)');
        aVig.addColorStop(1, 'rgba(68, 54, 38, 0.55)');
        ctx.fillStyle = aVig;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // 6.8 【時間加速】金青疾速速度線（長按 T 啟動）
      if (this.player.timeAccelTimer > 0) {
        const cx = this.width / 2;
        const cy = this.height / 2;
        const maxR = Math.hypot(this.width, this.height) * 0.56;
        ctx.save();
        for (let i = 0; i < 24; i++) {
          const ang = (i / 24) * Math.PI * 2 + Math.sin(time * 6 + i) * 0.03;
          const r1 = maxR * (0.62 + ((time * 3.5 + i * 0.27) % 0.26));
          const r2 = maxR * 1.04;
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.36)' : 'rgba(56, 189, 249, 0.34)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
          ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 7. 升級金色光暈
      if (this.levelUpFlash > 0) {
        ctx.fillStyle = `rgba(250, 204, 21, ${this.levelUpFlash * 0.26})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }

    _renderMinimap() {
      const mCtx = this.miniCtx;
      const w = this.minimapCanvas.width;
      const h = this.minimapCanvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const mapR = w * 0.44;

      mCtx.clearRect(0, 0, w, h);
      mCtx.fillStyle = '#6c7782';
      mCtx.fillRect(0, 0, w, h);

      if (!this.world.expanded) {
        // 未展開：原初草原圓盤
        const scale = mapR / this.world.radius;
        mCtx.fillStyle = '#366441';
        mCtx.beginPath();
        mCtx.arc(cx, cy, mapR, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = 'rgba(209, 218, 224, 0.7)';
        mCtx.lineWidth = 3;
        mCtx.stroke();

        mCtx.strokeStyle = 'rgba(240, 207, 133, 0.45)';
        mCtx.lineWidth = 1.2;
        mCtx.beginPath();
        mCtx.arc(cx, cy, 7, 0, Math.PI * 2);
        mCtx.stroke();

        this._drawMinimapEntities(mCtx, cx, cy, 0, 0, scale);
      } else {
        // 已展開大地圖：玩家置中捲動雷達，清楚顯示 Lv.1 草原、Lv.2 深層草原、大道、晨霧村莊與灰霧邊界
        const scale = 0.56; // 1 公尺 = 0.56px（顯示周遭約 ±130m 視野）
        const ox = this.player.x;
        const oz = this.player.z;
        const toX = (wx) => cx + (wx - ox) * scale;
        const toY = (wz) => cy + (wz - oz) * scale;

        mCtx.save();
        mCtx.beginPath();
        mCtx.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
        mCtx.clip();

        // 繪製展開後的膠囊形草原區域
        const R = this.world.radius * scale;
        const topY = toY(this.world.northExtent);
        const botY = toY(0);
        mCtx.fillStyle = '#366441';
        mCtx.beginPath();
        mCtx.arc(toX(0), botY, R, 0, Math.PI);
        mCtx.arc(toX(0), topY, R, Math.PI, Math.PI * 2);
        mCtx.closePath();
        mCtx.fill();

        // Lv.2 深層草原色區
        mCtx.fillStyle = 'rgba(28, 86, 52, 0.65)';
        mCtx.fillRect(toX(-this.world.radius), toY(-298), this.world.radius * 2 * scale, 163 * scale);

        if (this.world.beyondVillageExpanded) {
          // Lv.3 暮色原野（秋金色）與 Lv.4 古神遺境（幽紫色）
          mCtx.fillStyle = 'rgba(138, 114, 62, 0.62)';
          mCtx.fillRect(toX(-this.world.radius), toY(-540), this.world.radius * 2 * scale, 144 * scale);
          mCtx.fillStyle = 'rgba(68, 56, 102, 0.72)';
          mCtx.fillRect(toX(-this.world.radius), toY(-760), this.world.radius * 2 * scale, 220 * scale);
        } else {
          // 村莊後方未解鎖前的灰霧封鎖帶
          mCtx.fillStyle = 'rgba(138, 148, 156, 0.85)';
          mCtx.fillRect(toX(-this.world.radius), toY(-460), this.world.radius * 2 * scale, 68 * scale);
        }

        if (this.world.ghostRealmExpanded) {
          // 陰魂鬼域・鬼門關（深紫黑曜色）與巨型鬼門標記
          mCtx.fillStyle = 'rgba(46, 16, 72, 0.85)';
          mCtx.fillRect(toX(-this.world.radius), toY(-1000), this.world.radius * 2 * scale, 260 * scale);
          mCtx.strokeStyle = '#d946ef';
          mCtx.lineWidth = 3;
          mCtx.beginPath();
          mCtx.moveTo(toX(-16), toY(-906));
          mCtx.lineTo(toX(16), toY(-906));
          mCtx.stroke();
        }
        if (this.world.ghostSectExpanded) {
          // 陰魂鬼族・宗門大殿演武廣場（血紫暗紅）
          mCtx.fillStyle = 'rgba(76, 18, 44, 0.88)';
          mCtx.fillRect(toX(-this.world.radius), toY(-1250), this.world.radius * 2 * scale, 344 * scale);
          mCtx.fillStyle = '#9f1239';
          mCtx.fillRect(toX(-24), toY(-1162), 48 * scale, 22 * scale);
        }
        if (this.world.beyondSectExpanded) {
          // 鬼族後方 Lv.5 幽冥荒境（冥紫）與 Lv.6 太古星淵（深星藍）與 太古時間聖殿（金靛色）
          mCtx.fillStyle = 'rgba(76, 29, 149, 0.72)';
          mCtx.fillRect(toX(-this.world.radius), toY(-1340), this.world.radius * 2 * scale, 175 * scale);
          mCtx.fillStyle = 'rgba(14, 65, 128, 0.82)';
          mCtx.fillRect(toX(-this.world.radius), toY(-1600), this.world.radius * 2 * scale, 260 * scale);
          mCtx.fillStyle = 'rgba(55, 48, 122, 0.88)';
          mCtx.fillRect(toX(-this.world.radius), toY(-1820), this.world.radius * 2 * scale, 220 * scale);
          mCtx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
          mCtx.lineWidth = 1.6;
          mCtx.beginPath();
          mCtx.arc(toX(0), toY(-1700), 26 * scale, 0, Math.PI * 2);
          mCtx.stroke();
        }
        if (this.world.beyondTimeExpanded) {
          // Lv.7 時隙回廊、Lv.8 命運星海、死寂邊界【守界死門】
          mCtx.fillStyle = 'rgba(15, 118, 110, 0.76)';
          mCtx.fillRect(toX(-this.world.radius), toY(-2020), this.world.radius * 2 * scale, 200 * scale);
          mCtx.fillStyle = 'rgba(49, 46, 129, 0.86)';
          mCtx.fillRect(toX(-this.world.radius), toY(-2240), this.world.radius * 2 * scale, 220 * scale);
          mCtx.fillStyle = 'rgba(55, 65, 81, 0.9)';
          mCtx.fillRect(toX(-this.world.radius), toY(-2460), this.world.radius * 2 * scale, 220 * scale);
        }
        if (this.world.deadContinentExpanded) {
          // 死寂大陸（Lv.20 死寂外域 / Lv.21 枯骨荒原 / Lv.22 寂滅深陸）
          mCtx.fillStyle = 'rgba(63, 63, 70, 0.88)';
          mCtx.fillRect(toX(-this.world.radius), toY(-2660), this.world.radius * 2 * scale, 200 * scale);
          mCtx.fillStyle = 'rgba(67, 40, 34, 0.9)';
          mCtx.fillRect(toX(-this.world.radius), toY(-2860), this.world.radius * 2 * scale, 200 * scale);
          mCtx.fillStyle = 'rgba(24, 20, 28, 0.94)';
          mCtx.fillRect(toX(-this.world.radius), toY(-3060), this.world.radius * 2 * scale, 200 * scale);
        }

        // 泥石大道
        mCtx.strokeStyle = 'rgba(218, 198, 162, 0.75)';
        mCtx.lineWidth = 4;
        mCtx.beginPath();
        mCtx.moveTo(toX(0), toY(-108));
        mCtx.lineTo(toX(0), toY(this.world.beyondVillageExpanded ? -680 : -312));
        mCtx.stroke();

        // 晨霧村莊暖色安全廣場與村民綠點
        const vc = this.world.villageCenter;
        mCtx.fillStyle = 'rgba(234, 211, 162, 0.78)';
        mCtx.beginPath();
        mCtx.arc(toX(vc.x), toY(vc.z), 36 * scale, 0, Math.PI * 2);
        mCtx.fill();

        mCtx.fillStyle = '#6ee7b7';
        for (const v of this.world.villagers) {
          mCtx.beginPath();
          mCtx.arc(toX(v.x), toY(v.z), 2.0, 0, Math.PI * 2);
          mCtx.fill();
        }

        this._drawMinimapEntities(mCtx, cx, cy, ox, oz, scale);
        mCtx.restore();
      }
    }

    _drawMinimapEntities(mCtx, cx, cy, ox, oz, scale) {
      const toX = (wx) => cx + (wx - ox) * scale;
      const toY = (wz) => cy + (wz - oz) * scale;

      for (const drop of this.lootDrops) {
        mCtx.fillStyle = drop.item.rarity.color;
        mCtx.beginPath();
        mCtx.arc(toX(drop.x), toY(drop.z), 2.5, 0, Math.PI * 2);
        mCtx.fill();
      }

      for (const m of this.monsters) {
        mCtx.fillStyle =
          m.level >= 22 ? '#e11d48'
          : m.level === 21 ? '#f97316'
          : m.level >= 20 ? '#cbd5e1'
          : m.level >= 8 ? '#ffffff'
          : m.level === 7 ? '#2dd4bf'
          : m.level === 6 ? '#38bdf8'
          : m.level === 5 ? '#c084fc'
          : m.level >= 4 ? '#f43f5e'
          : m.level === 3 ? '#38bdf8'
          : m.level === 2 ? '#fb923c'
          : '#fb7185';
        mCtx.beginPath();
        mCtx.arc(toX(m.x), toY(m.z), m.level >= 3 ? 2.6 : m.level === 2 ? 2.4 : 2.0, 0, Math.PI * 2);
        mCtx.fill();
      }

      // 陰魂鬼族攻城士兵紫點
      if (this.villageEvent && this.villageEvent.soldiers.length > 0) {
        mCtx.fillStyle = '#d946ef';
        for (const s of this.villageEvent.soldiers) {
          mCtx.beginPath();
          mCtx.arc(toX(s.x), toY(s.z), 2.5, 0, Math.PI * 2);
          mCtx.fill();
        }
      }

      if (this.boss && !this.boss.dead) {
        const bx = toX(this.boss.x);
        const by = toY(this.boss.z);
        mCtx.fillStyle = 'rgba(180, 192, 200, 0.28)';
        mCtx.beginPath();
        mCtx.arc(bx, by, this.boss.footMistRadius * scale, 0, Math.PI * 2);
        mCtx.fill();

        mCtx.fillStyle = '#ef4444';
        mCtx.beginPath();
        mCtx.arc(bx, by, 4.6, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = '#bef264';
        mCtx.lineWidth = 1.5;
        mCtx.stroke();
      }

      if (this.worldGuardian && !this.worldGuardian.dead) {
        const gx = toX(this.worldGuardian.x);
        const gy = toY(this.worldGuardian.z);
        mCtx.fillStyle = 'rgba(180, 192, 200, 0.32)';
        mCtx.beginPath();
        mCtx.arc(gx, gy, this.worldGuardian.footMistRadius * scale, 0, Math.PI * 2);
        mCtx.fill();

        mCtx.fillStyle = '#f59e0b';
        mCtx.beginPath();
        mCtx.arc(gx, gy, 6.2, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = '#fef08a';
        mCtx.lineWidth = 1.8;
        mCtx.stroke();
      }

      if (this.ghostTitan && !this.ghostTitan.dead) {
        const tx = toX(this.ghostTitan.x);
        const ty = toY(this.ghostTitan.z);
        mCtx.fillStyle = '#d946ef';
        mCtx.beginPath();
        mCtx.arc(tx, ty, 5.2, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = '#f5d0fe';
        mCtx.lineWidth = 1.6;
        mCtx.stroke();
      }

      if (this.bashi && !this.bashi.dead) {
        const hx = toX(this.bashi.x);
        const hy = toY(this.bashi.z);
        mCtx.fillStyle = '#f43f5e';
        mCtx.beginPath();
        mCtx.arc(hx, hy, 5.5, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = '#fde047';
        mCtx.lineWidth = 1.8;
        mCtx.stroke();
      }

      if (this.ghostChief && !this.ghostChief.dead) {
        const cxm = toX(this.ghostChief.x);
        const cym = toY(this.ghostChief.z);
        mCtx.fillStyle = '#e879f9';
        mCtx.beginPath();
        mCtx.arc(cxm, cym, 6.2, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = '#fde047';
        mCtx.lineWidth = 2.0;
        mCtx.stroke();
      }

      if (this.timeGod && !this.timeGod.dead) {
        const tgx = toX(this.timeGod.x);
        const tgy = toY(this.timeGod.z);
        mCtx.fillStyle = '#fef08a';
        mCtx.beginPath();
        mCtx.arc(tgx, tgy, 6.8, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = '#ffffff';
        mCtx.lineWidth = 2.2;
        mCtx.stroke();
      }

      if (this.boundaryKeeper && !this.boundaryKeeper.dead) {
        const bkx = toX(this.boundaryKeeper.x);
        const bky = toY(this.boundaryKeeper.z);
        mCtx.fillStyle = '#67e8f9';
        mCtx.beginPath();
        mCtx.arc(bkx, bky, 6.4, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = '#f43f5e';
        mCtx.lineWidth = 2.0;
        mCtx.stroke();
      }

      if (this.boneDragon && !this.boneDragon.dead) {
        const bdx = toX(this.boneDragon.x);
        const bdy = toY(this.boneDragon.z);
        mCtx.fillStyle = '#ff6b00';
        mCtx.beginPath();
        mCtx.arc(bdx, bdy, 7.2, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.strokeStyle = '#fef3c7';
        mCtx.lineWidth = 2.2;
        mCtx.stroke();
      }

      const px = toX(this.player.x);
      const py = toY(this.player.z);
      const viewAngle = Math.atan2(-Math.cos(this.camYaw), -Math.sin(this.camYaw));
      mCtx.fillStyle = 'rgba(103, 232, 249, 0.24)';
      mCtx.beginPath();
      mCtx.moveTo(px, py);
      mCtx.arc(px, py, 20, viewAngle - 0.48, viewAngle + 0.48);
      mCtx.closePath();
      mCtx.fill();

      mCtx.fillStyle = '#fde047';
      mCtx.beginPath();
      mCtx.arc(px, py, 3.8, 0, Math.PI * 2);
      mCtx.fill();
      mCtx.strokeStyle = '#ffffff';
      mCtx.lineWidth = 1.2;
      mCtx.stroke();
    }

    _syncHud() {
      const p = this.player;
      const maxHp = p.getMaxHp();
      const maxEn = p.getMaxEnergy();
      const totalDmg = p.getTotalDamage();

      this.el.hudLevel.textContent = p.level;
      this.el.hudHp.textContent = Math.floor(p.hp);
      this.el.hudHpMax.textContent = maxHp;
      this.el.hudHpRegen.textContent = `(+${p.getHpRegen()}/s)`;
      this.el.hudHpFill.style.width = `${Math.max(0, Math.min(100, (p.hp / maxHp) * 100))}%`;

      this.el.hudEn.textContent = Math.floor(p.energy);
      this.el.hudEnMax.textContent = maxEn;
      this.el.hudEnRegen.textContent = `(+${p.getEnergyRegen()}/s)`;
      this.el.hudEnFill.style.width = `${Math.max(0, Math.min(100, (p.energy / maxEn) * 100))}%`;

      this.el.hudExp.textContent = p.exp;
      this.el.hudExpMax.textContent = p.expToNext;
      this.el.hudExpFill.style.width = `${Math.max(0, Math.min(100, (p.exp / p.expToNext) * 100))}%`;

      this.el.hudAtk.textContent = totalDmg;
      this.el.hudEssence.textContent = p.essence;
      this.el.hudKills.textContent = p.kills;
      this.el.hudShards.textContent = p.shards;

      if (p.essence > 0) {
        this.el.hudEssencePill.classList.add('has-points');
        this.el.btnEnhance.classList.add('has-points');
        this.el.enhanceBadge.textContent = p.essence;
        this.el.enhanceBadge.classList.remove('hidden');
      } else {
        this.el.hudEssencePill.classList.remove('has-points');
        this.el.btnEnhance.classList.remove('has-points');
        this.el.enhanceBadge.classList.add('hidden');
      }

      const zone = this.world.getZone(p.x, p.z);
      this.el.zoneNamePill.textContent = zone.name;
      if (p.level >= 8) this.el.hudRealm.textContent = `初醒神權 · ${zone.name}`;
      else if (p.level >= 4) this.el.hudRealm.textContent = `微光管理者 · ${zone.name}`;
      else this.el.hudRealm.textContent = `神格殘片 · ${zone.name}`;

      // Boss 30 秒刷新按鈕文字同步
      if (this.boss && this.boss.dead && this.bossRespawnTimer > 0) {
        this.el.bossBtnText.textContent = `🌿 精靈刷新 ${Math.ceil(this.bossRespawnTimer)}s`;
      } else {
        this.el.bossBtnText.textContent = '🌿 挑戰大自然精靈';
      }

      // 世界守衛者 2 分鐘刷新按鈕文字同步
      if (this.el.guardianBtnText) {
        if (this.worldGuardian && this.worldGuardian.dead && this.guardianRespawnTimer > 0) {
          const sec = Math.ceil(this.guardianRespawnTimer);
          const mm = Math.floor(sec / 60);
          const ss = String(sec % 60).padStart(2, '0');
          this.el.guardianBtnText.textContent = `🌍 守衛者重生 ${mm}:${ss}`;
        } else {
          this.el.guardianBtnText.textContent = '🌍 挑戰世界守衛者';
        }
      }

      // 鬼族泰坦按鈕文字同步
      if (this.el.ghostBtnText) {
        if (this.ghostTitan && this.ghostTitan.dead && this.titanRespawnTimer > 0) {
          this.el.ghostBtnText.textContent = `⛩ 泰坦刷新 ${Math.ceil(this.titanRespawnTimer)}s`;
        } else {
          this.el.ghostBtnText.textContent = '⛩ 強闖鬼族領地';
        }
      }

      // 鬼族第一天驕【霸世】按鈕文字同步
      if (this.el.bashiBtnText) {
        if (this.bashi && this.bashi.dead && this.bashiRespawnTimer > 0) {
          const sec = Math.ceil(this.bashiRespawnTimer);
          const mm = Math.floor(sec / 60);
          const ss = String(sec % 60).padStart(2, '0');
          this.el.bashiBtnText.textContent = `🔥 霸世重生 ${mm}:${ss}`;
        } else {
          this.el.bashiBtnText.textContent = '🔥 挑戰霸世（大殿）';
        }
      }

      // 終極主宰【鬼族族長】按鈕文字同步
      if (this.el.chiefBtnText) {
        if (this.ghostChief && this.ghostChief.dead && this.chiefRespawnTimer > 0) {
          const sec = Math.ceil(this.chiefRespawnTimer);
          const mm = Math.floor(sec / 60);
          const ss = String(sec % 60).padStart(2, '0');
          this.el.chiefBtnText.textContent = `👑 族長重生 ${mm}:${ss}`;
        } else {
          this.el.chiefBtnText.textContent = '👑 挑戰鬼族族長';
        }
      }

      // 九大古神之一【時間之神・殘魂】按鈕文字同步
      if (this.el.timeGodBtnText) {
        if (this.timeGod && (this.timeGod.erased || this.timeGod.dead)) {
          this.el.timeGodBtnText.textContent = '⏳ 時間神殿（已抹除）';
        } else {
          this.el.timeGodBtnText.textContent = '⏳ 挑戰時間之神';
        }
      }

      // 死寂邊界劍客傀儡【守界者】按鈕文字同步
      if (this.el.boundaryBtnText) {
        if (this.boundaryKeeper && this.boundaryKeeper.dead && this.boundaryRespawnTimer > 0) {
          const sec = Math.ceil(this.boundaryRespawnTimer);
          const mm = Math.floor(sec / 60);
          const ss = String(sec % 60).padStart(2, '0');
          this.el.boundaryBtnText.textContent = `⚔ 守界者重生 ${mm}:${ss}`;
        } else {
          this.el.boundaryBtnText.textContent = '⚔ 挑戰守界者';
        }
      }

      // 死寂大陸絕地巨獸【萬骸骨龍・燼滅】按鈕文字同步
      if (this.el.dragonBtnText) {
        if (this.boneDragon && this.boneDragon.dead && this.dragonRespawnTimer > 0) {
          const sec = Math.ceil(this.dragonRespawnTimer);
          const mm = Math.floor(sec / 60);
          const ss = String(sec % 60).padStart(2, '0');
          this.el.dragonBtnText.textContent = `🐉 骨龍重生 ${mm}:${ss}`;
        } else {
          this.el.dragonBtnText.textContent = '🐉 挑戰萬骸骨龍';
        }
      }

      // 【時間之力 / 時間加速】技能格同步（短按 T 時緩，長按 T 加速！）
      const curScale = p.getTimeSlowScale().toFixed(2);
      const curDur = p.getTimeSlowDuration();
      const curCd = p.getTimeSlowCooldown();
      const accelSpd = p.getTimeAccelSpeed().toFixed(1);
      const accelDur = p.getTimeAccelDuration();
      const accelCost = p.getTimeAccelCost();
      const timeKeyEl = this.el.timeSlot.querySelector('.time-key');
      if (timeKeyEl) {
        timeKeyEl.textContent = p.timeAccelUnlocked ? `T短緩/長${accelCost}` : 'T · 200';
      }
      if (!p.timePowerUnlocked && !p.timeAccelUnlocked) {
        this.el.timeSlot.classList.add('locked');
        this.el.timeSlot.classList.remove('active');
        this.el.timeLabel.textContent = '未解鎖';
        this.el.timeActiveBar.style.height = '0%';
        this.el.timeCdMask.style.height = '0%';
      } else if (p.timeAccelTimer > 0) {
        this.el.timeSlot.classList.remove('locked');
        this.el.timeSlot.classList.add('active');
        this.el.timeLabel.textContent = `加速${accelSpd}× ${p.timeAccelTimer.toFixed(1)}s`;
        this.el.timeActiveBar.style.height = `${Math.min(100, (p.timeAccelTimer / accelDur) * 100)}%`;
        this.el.timeCdMask.style.height = '0%';
      } else if (p.timeSlowTimer > 0) {
        this.el.timeSlot.classList.remove('locked');
        this.el.timeSlot.classList.add('active');
        this.el.timeLabel.textContent = `${curScale}x ${p.timeSlowTimer.toFixed(1)}s`;
        this.el.timeActiveBar.style.height = `${Math.min(100, (p.timeSlowTimer / curDur) * 100)}%`;
        this.el.timeCdMask.style.height = '0%';
      } else if (p.timeSlowCooldown > 0) {
        this.el.timeSlot.classList.remove('locked', 'active');
        this.el.timeLabel.textContent = `CD ${p.timeSlowCooldown.toFixed(1)}s`;
        this.el.timeActiveBar.style.height = '0%';
        this.el.timeCdMask.style.height = `${Math.min(100, (p.timeSlowCooldown / curCd) * 100)}%`;
      } else {
        this.el.timeSlot.classList.remove('locked', 'active');
        this.el.timeLabel.textContent = p.timeAccelUnlocked
          ? (p.timeAccelCooldown > 0 ? `速CD ${p.timeAccelCooldown.toFixed(0)}s` : '時緩/加速')
          : '時間之力';
        this.el.timeActiveBar.style.height = '0%';
        this.el.timeCdMask.style.height = '0%';
        this.el.timeSlot.title = p.timeAccelUnlocked
          ? `短按 T：時間之力 (耗能 200 · 世界 ${curScale}× · ${curDur.toFixed(1)}s)｜長按 T：時間加速 (耗能 ${accelCost} · 自身 ${accelSpd}× 速 · ${accelDur.toFixed(1)}s)`
          : `時間之力 (T) · 耗能 200 · 世界 ${curScale}× · 時長 ${curDur.toFixed(1)}s · 冷卻 ${curCd.toFixed(1)}s`;
      }

      // 【瞬間移動 / 空間之手】技能格同步
      const tpCost = p.getTeleportCost();
      const tpRange = p.getTeleportRange();
      const tpCdMax = p.getTeleportCooldown();
      this.el.tpKey.textContent = p.spaceHandUnlocked ? `R短${tpCost}/長${p.getSpaceHandCost()}` : `R · ${tpCost}`;
      if (!p.teleportUnlocked) {
        this.el.tpSlot.classList.add('locked');
        this.el.tpLabel.textContent = '未解鎖';
        this.el.tpCdMask.style.height = '0%';
      } else if (p.teleportCooldown > 0) {
        this.el.tpSlot.classList.remove('locked');
        this.el.tpLabel.textContent = `CD ${p.teleportCooldown.toFixed(1)}s`;
        this.el.tpCdMask.style.height = `${Math.min(100, (p.teleportCooldown / tpCdMax) * 100)}%`;
      } else {
        this.el.tpSlot.classList.remove('locked');
        this.el.tpLabel.textContent = p.spaceHandUnlocked
          ? (p.spaceHandCooldown > 0 ? `舉CD ${p.spaceHandCooldown.toFixed(0)}s` : '瞬移/空間手')
          : '瞬間移動';
        this.el.tpCdMask.style.height = '0%';
        this.el.tpSlot.title = p.spaceHandUnlocked
          ? `短按 R：瞬間移動 (耗能 ${tpCost} · 最遠 ${tpRange}m)｜長按 R：空間之手舉起敵人 (耗能 ${p.getSpaceHandCost()} · 持續 ${p.getSpaceHandDuration().toFixed(1)}s)`
          : `瞬間移動 (R) · 耗能 ${tpCost} · 最遠 ${tpRange}m · 冷卻 ${tpCdMax.toFixed(1)}s`;
      }

      // 自然之神（小神）能力【吹風】技能格同步（不可升級，吹飛敵人 20 公尺）
      if (this.el.windSlot) {
        if (!p.windUnlocked) {
          this.el.windSlot.classList.add('locked');
          this.el.windLabel.textContent = '未解鎖';
          this.el.windCdMask.style.height = '0%';
        } else if (p.windCooldown > 0) {
          this.el.windSlot.classList.remove('locked');
          this.el.windLabel.textContent = `CD ${p.windCooldown.toFixed(1)}s`;
          this.el.windCdMask.style.height = `${Math.min(100, (p.windCooldown / p.windMaxCooldown) * 100)}%`;
        } else {
          this.el.windSlot.classList.remove('locked');
          this.el.windLabel.textContent = '吹風';
          this.el.windCdMask.style.height = '0%';
          this.el.windSlot.title = `自然之神（小神）能力：吹風 (F) · 無法升級 · 耗能 ${p.windCost} · 擊退吹飛敵人 ${p.windPushDistance} 公尺`;
        }
      }

      // 管理權能進化【萬劍召喚】技能格同步（按 X 背後浮現 14+ 把光劍自動齊射！）
      if (this.el.swordsSlot) {
        const swCdMax = p.getMyriadSwordCooldown();
        if (!p.myriadSwordsUnlocked) {
          this.el.swordsSlot.classList.add('locked');
          this.el.swordsLabel.textContent = '未解鎖';
          this.el.swordsCdMask.style.height = '0%';
        } else if (p.myriadSwordsCooldown > 0) {
          this.el.swordsSlot.classList.remove('locked');
          this.el.swordsLabel.textContent = `CD ${p.myriadSwordsCooldown.toFixed(1)}s`;
          this.el.swordsCdMask.style.height = `${Math.min(100, (p.myriadSwordsCooldown / swCdMax) * 100)}%`;
        } else {
          this.el.swordsSlot.classList.remove('locked');
          this.el.swordsLabel.textContent = `萬劍(${p.getMyriadSwordCount()})`;
          this.el.swordsCdMask.style.height = '0%';
          this.el.swordsSlot.title = `管理權能進化：萬劍召喚 (X) · 耗能 ${p.myriadSwordsCost} · 召喚 ${p.getMyriadSwordCount()} 把光劍自動齊射（每劍 ${p.getMyriadSwordMult().toFixed(2)}× 傷害）· 冷卻 ${swCdMax.toFixed(1)}s`;
        }
      }

      // 村莊 150 鬼族攻城戰計數條同步
      if (this.villageEvent && this.villageEvent.stage === 'battle') {
        const rem = this.villageEvent.getRemainingCount();
        this.el.invasionHud.classList.remove('hidden');
        this.el.invasionRemain.textContent = rem;
        this.el.invasionFill.style.width = `${(rem / this.villageEvent.totalArmy) * 100}%`;
      } else {
        this.el.invasionHud.classList.add('hidden');
      }

      COMBO_MOVES.forEach((m, i) => {
        const dmgVal = Math.round(totalDmg * m.multiplier);
        this.el.comboDmgs[i].textContent = `×${m.multiplier} (${dmgVal})`;
        const stepEl = this.el.comboSteps[i];
        stepEl.classList.remove('active', 'next');
        if (p.attackAnimTimer > 0 && p.activeSlashMove && p.activeSlashMove.index === i) {
          stepEl.classList.add('active');
        } else if (p.comboStep === i) {
          stepEl.classList.add('next');
        }
      });

      const dashPct = Math.max(0, Math.min(100, (p.dashCooldown / p.dashMaxCooldown) * 100));
      this.el.dashCdMask.style.height = `${dashPct}%`;

      if (p.inventory.length > 0) {
        this.el.bagBadge.textContent = p.inventory.length;
        this.el.bagBadge.classList.remove('hidden');
      } else {
        this.el.bagBadge.classList.add('hidden');
      }

      const chips = [];
      if (p.timeAccelTimer > 0) chips.push(`<span class="debuff-chip accel">⏩ 時間加速 ${accelSpd}× (${p.timeAccelTimer.toFixed(1)}s)</span>`);
      if (p.timeSlowTimer > 0) chips.push(`<span class="debuff-chip time-buff">⏳ 時間之力 ${curScale}× (${p.timeSlowTimer.toFixed(1)}s)</span>`);
      if (p.debuffs.timeFreeze > 0) chips.push(`<span class="debuff-chip freeze">❄ 時間禁止凍結 ${p.debuffs.timeFreeze.toFixed(1)}s</span>`);
      if (p.debuffs.aging > 0) chips.push(`<span class="debuff-chip aging">⌛ 老化(移/攻/傷減半) ${p.debuffs.aging.toFixed(1)}s</span>`);
      if (p.debuffs.soulDark > 0) chips.push(`<span class="debuff-chip soul-dark">🟣 勾魂暗視 ${p.debuffs.soulDark.toFixed(1)}s</span>`);
      if (p.debuffs.smokeBlind > 0) chips.push(`<span class="debuff-chip smoke">💨 視野遮蔽 ${p.debuffs.smokeBlind.toFixed(1)}s</span>`);
      if (this.bossFootMistFactor > 0.08) chips.push(`<span class="debuff-chip mist">🌫 精靈腳霧（視野灰濛）</span>`);
      if (p.debuffs.slow > 0) chips.push(`<span class="debuff-chip slow">黏液減速 ${p.debuffs.slow.toFixed(1)}s</span>`);
      if (p.debuffs.fuzz > 0) chips.push(`<span class="debuff-chip fuzz">絨毛干擾 ${p.debuffs.fuzz.toFixed(1)}s</span>`);
      if (p.debuffs.root > 0) chips.push(`<span class="debuff-chip root">藤蔓束縛 ${p.debuffs.root.toFixed(1)}s</span>`);
      this.el.debuffBar.innerHTML = chips.join('');

      // 區域 BOSS / 高階 BOSS / 鬼族三 BOSS / 時間之神 / 守界者 / 絕地巨獸【萬骸骨龍・燼滅】頂部血條動態切換
      let activeBoss = null;
      if (this.boneDragon && !this.boneDragon.dead) {
        const bdDist = Math.hypot(this.boneDragon.x - p.x, this.boneDragon.z - p.z);
        if (this.boneDragon.engaged || bdDist < 54) activeBoss = this.boneDragon;
      }
      if (!activeBoss && this.boundaryKeeper && !this.boundaryKeeper.dead) {
        const bkDist = Math.hypot(this.boundaryKeeper.x - p.x, this.boundaryKeeper.z - p.z);
        if (this.boundaryKeeper.engaged || bkDist < 46) activeBoss = this.boundaryKeeper;
      }
      if (!activeBoss && this.timeGod && !this.timeGod.dead) {
        const tgDist = Math.hypot(this.timeGod.x - p.x, this.timeGod.z - p.z);
        if (this.timeGod.engaged || tgDist < 46) activeBoss = this.timeGod;
      }
      if (!activeBoss && this.ghostChief && !this.ghostChief.dead) {
        const cDist = Math.hypot(this.ghostChief.x - p.x, this.ghostChief.z - p.z);
        if (this.ghostChief.engaged || cDist < 38) activeBoss = this.ghostChief;
      }
      if (!activeBoss && this.bashi && !this.bashi.dead) {
        const hDist = Math.hypot(this.bashi.x - p.x, this.bashi.z - p.z);
        if (this.bashi.engaged || hDist < 36) activeBoss = this.bashi;
      }
      if (!activeBoss && this.ghostTitan && !this.ghostTitan.dead) {
        const tDist = Math.hypot(this.ghostTitan.x - p.x, this.ghostTitan.z - p.z);
        if (this.ghostTitan.engaged || tDist < 34) activeBoss = this.ghostTitan;
      }
      if (!activeBoss && this.worldGuardian && !this.worldGuardian.dead) {
        const gDist = Math.hypot(this.worldGuardian.x - p.x, this.worldGuardian.z - p.z);
        if (this.worldGuardian.engaged || gDist < 36) activeBoss = this.worldGuardian;
      }
      if (!activeBoss && this.boss && !this.boss.dead) {
        const bDist = Math.hypot(this.boss.x - p.x, this.boss.z - p.z);
        if (this.boss.engaged || bDist < 24) activeBoss = this.boss;
      }

      if (activeBoss) {
        const isDragon = activeBoss === this.boneDragon;
        const isBoundary = activeBoss === this.boundaryKeeper;
        const isTimeGod = activeBoss === this.timeGod;
        const isGuardian = activeBoss === this.worldGuardian;
        const isTitan = activeBoss === this.ghostTitan;
        const isBashi = activeBoss === this.bashi;
        const isChief = activeBoss === this.ghostChief;
        this.el.bossHud.classList.remove('hidden');
        if (this.el.bossTag) {
          this.el.bossTag.textContent = isDragon
            ? '死寂大陸 · 絕地骸骨巨獸'
            : isBoundary
              ? '死寂邊界 · 孤高劍客傀儡'
              : isTimeGod
                ? '九大古神之一 · 時間之神'
                : isChief
                  ? '陰魂鬼族 · 終極主宰'
                  : isBashi
                    ? '鬼族第一天驕 · 最強體修'
                    : isTitan
                      ? '鬼域守門人'
                      : isGuardian
                        ? '高階 BOSS'
                        : '區域 BOSS';
        }
        if (this.el.bossName) this.el.bossName.textContent = activeBoss.name;
        if (isTimeGod) {
          const dealt = Math.round(activeBoss.getDamageDealt());
          const goal = activeBoss.awakenThreshold || 7000;
          this.el.bossHp.textContent = `${Math.ceil(activeBoss.hp).toLocaleString()} (1000億 - ${dealt})`;
          this.el.bossHpMax.textContent = '1000 億';
          this.el.bossHpFill.style.width = `${Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100))}%`;
          this.el.bossArmorBadge.textContent = activeBoss.shackled
            ? `⛓ 9981 枷鎖(傷220) · 切大號進度 ${Math.min(goal, dealt)} / ${goal}`
            : `⚡ 原始傷害 20 億 · 切大號進度 ${Math.min(goal, dealt)} / ${goal}`;
          this.el.bossArmorBadge.classList.remove('hidden');
        } else {
          this.el.bossHp.textContent = Math.ceil(activeBoss.hp);
          this.el.bossHpMax.textContent = activeBoss.maxHp;
          this.el.bossHpFill.style.width = `${Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100))}%`;

          if (isDragon && activeBoss.state === 'reassemble') {
            this.el.bossArmorBadge.textContent = `💥 餘燼核心暴露 (${Math.ceil(activeBoss.coreHp)} / ${activeBoss.coreMaxHp})`;
            this.el.bossArmorBadge.classList.remove('hidden');
          } else if (isDragon && activeBoss.enraged) {
            this.el.bossArmorBadge.textContent = '🔥 二階狂暴燼滅（傷害 360）';
            this.el.bossArmorBadge.classList.remove('hidden');
          } else if (activeBoss.isArmored) {
            const rem = Math.max(0, 5.0 - activeBoss.armorCycleTimer).toFixed(1);
            this.el.bossArmorBadge.textContent = isGuardian
              ? `🛡 世界岩土硬化（傷-50%）${rem}s`
              : `🛡 岩土硬化中（傷-50%）${rem}s`;
            this.el.bossArmorBadge.classList.remove('hidden');
          } else {
            this.el.bossArmorBadge.classList.add('hidden');
          }
        }

        if (activeBoss.castLabel) {
          this.el.bossCastBadge.textContent = activeBoss.castLabel;
          this.el.bossCastBadge.classList.remove('hidden');
        } else {
          this.el.bossCastBadge.classList.add('hidden');
        }
      } else {
        this.el.bossHud.classList.add('hidden');
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.game = new Game3D();
  });
})(window);
