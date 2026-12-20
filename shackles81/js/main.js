// ============================================================================
// 《八十一道枷鎖》主遊戲引擎：3D戰鬥、修為成長、裝備合成/分解、刀疤劉 Boss 戰
// ============================================================================

(() => {
  const DATA = window.GAME_DATA;
  const AUDIO = window.GameAudio;
  const SAVE_KEY = 'eighty_one_shackles_save_v1';
  const SAVE_SLOTS_KEY = 'eighty_one_shackles_save_slots_v2';
  const MAX_SAVE_SLOTS = 3;
  const AUTHOR_PASSCODE = '15208';
  let authorUnlocked = false;

  // --------------------------------------------------------------------------
  // 玩家存檔狀態（含隱藏 81 枷鎖底層進度，暫不對玩家介面揭示真相）
  // --------------------------------------------------------------------------
  function createDefaultState() {
    return {
      level: 1,
      exp: 0,
      xianqi: 0,
      spiritStones: 0,              // 靈石（擊殺敵人／分解裝備獲得，可在邊境市集購買渡劫護盾）
      tribulationShields: 0,        // 已佈設渡劫護盾數（0~9 道，每道減免 50% 雷劫傷害）
      tribulationPending: false,    // 是否達當前大境界 9重・巔峰，須渡天雷劫突破下一大境界
      upgrades: {
        attack: 0,       // 每點 +5 基礎傷害
        hp: 0,           // 每點 +20 血量
        energy: 0,       // 每點 +20 能量
        energyRegen: 0   // 每點 +2/秒 能量回復速度
      },
      equipped: {
        weapon: null,
        armor: null,
        accessory: null,
        boots: null
      },
      inventory: [],
      bossDefeatedCount: 0,
      hasScorchedJade: false,
      rearWallBroken: false,        // 擊敗刀疤劉後一拳轟穿大殿後牆，打通通往「村口・亂葬崗」新地圖入口
      corpseDaoistDefeated: 0,      // 擊敗亂葬崗精英 Boss「腐屍道人」次數
      hasBlackRobeClue: false,      // 從腐屍道人處尋獲青石鎮血夜遺落的殘破黑衣線索
      wolfKingDefeated: 0,          // 擊敗黑風山頂「血狼王」次數
      wolfGodDefeated: 0,           // 擊敗黑風山隱藏洞府 Boss「血狼神」次數
      wolfTransformUnlocked: false, // 擊敗血狼神獲得【狼變身】
      bloodQiSlashUnlocked: false,  // 擊敗血狼神獲得【血氣斬】
      thousandFacesDefeated: 0,     // 擊敗邊境市集「千面鬼」次數
      hasBaidumenIntel: false,      // 從千面鬼口中拷問出「百毒門」情報
      marketFloorBroken: false,     // 擊敗千面鬼後一擊打穿市集地板，開啟地下黑市入口
      poisonWidowDefeated: 0,       // 擊敗地下百毒門執事「毒寡婦」次數
      hasSpiritStoneClue: false,    // 從毒寡婦臨死供詞得知僱主使用「仙門制式靈石」
      ugCeilingBroken: false,       // 打完毒寡婦後一擊轟穿地宮天花板，開啟通往第二座山與第二章之路
      ironPalmDefeated: 0,          // 擊敗第二章 Boss「漕幫大當家・鐵掌翻江」次數
      ironPalmShacklesBroken: false,// 擊敗鐵掌翻江後再破兩道枷鎖（共 11 道）
      giantTurtleDefeated: 0,       // 擊敗大河野外 Boss「河底巨鼋」次數
      waterElementUnlocked: false,  // 獲得水行神通（不再溺水，不開水上飄會直接潛入水下世界！）
      waterKingDefeated: 0,         // 擊敗水下小 Boss「水人王」次數
      zhaoWujiDefeated: 0,          // 擊敗青雲宗外門長老「趙無極」次數
    innerPlazaCleared: false,     // 是否已全殲青雲內門演武廣場 20 弟子 + 小隊長
    arrayElderDefeated: 0,        // 擊敗水鄉綠門【陣法老者】次數（解鎖青雲內門）
    arrayElderShacklesBroken: false, // 擊敗陣法老者連破兩鎖（第 14、15 道）
    vastOceanUnlocked: false,     // 水系禁忌之術【汪洋大海】
    panguGiantAxeUnlocked: false, // 神器絕學【超大斧氣】
    hasPanguAxe: false,           // 彩色神器【盤古・開天斧】
      namelessSoulDefeated: 0,      // 擊敗青雲秘境隱藏 Boss「劍冢守墓靈・無名殘魂」次數
      oneSwordOpensHeavenUnlocked: false, // 獲得劍冢絕學【一劍開天】（10倍基傷・冷卻30秒）
      zhaoShacklesBroken: false,    // 擊敗趙無極後連破兩道枷鎖（第 12、13 道）
      waterBeamMastered: false,     // 水系能力【水線大成】：水柱變粗、傷害 3 倍、擊退更強！
      hasLegendaryTrident: false,   // 擊敗水人王獲得【海皇・傳奇三叉戟】（連點兩下丟出並自動飛回！）
      giantWaterBladeUnlocked: false,// 獲得【大水刃】
      waterBeamUnlocked: false,     // 獲得水之能力【水線】
      bellStrikeCount: 0,           // 累計敲響山頂「青雲古鐘」次數（後續大用伏筆！）
      bellResonanceUnlocked: false, // 已觸發青雲古鐘神祕共鳴
      goldBlockMastered: false,     // 【金・大金塊】達大成（最高 9 倍傷害與 9 倍體積！）
      buddhaPalmUnlocked: false,    // 獲得絕學【如來佛掌】
      hasFanjiangSword: false,      // 獲得傳說級仙劍【翻江鎮雲劍】
      swordFlightUnlocked: false,   // 擊敗刀疤劉後獲得武功《御劍術》
      swordFlightUses: 0,           // 御劍術累計起飛次數（20次熟練 / 50次精熟 / 80次大成）
      firstShackleBroken: false,    // 打破第一道枷鎖（向後相容）
      corpseShacklesBroken: false,  // 擊敗腐屍道人後再次解開兩道枷鎖（累計 3 道）
      wolfShacklesBroken: false,    // 擊敗血狼王後再次解開兩道枷鎖（累計 5 道）
      ghostShacklesBroken: false,   // 擊敗千面鬼後再次解開兩道枷鎖（累計 7 道）
      widowShacklesBroken: false,   // 擊敗毒寡婦後再次解開兩道枷鎖（累計 9 道 · 金系九鎖圓滿）
      shacklesBrokenCount: 0,       // 已解開枷鎖總數（每道全屬性 +20%）
      metalAbilityUnlocked: false,  // 覺醒【金】萬金飛刺（初開 12 塊）
      metalAbilityMastered: false,  // 擊敗腐屍道人後【金】飛刺達大成（25 塊）
      ironPrisonUnlocked: false,    // 擊敗血狼王後覺醒【金・鐵陣】（耗100能量困敵3秒）
      ironPrisonMastered: false,    // 擊敗千面鬼後【金・鐵陣】達大成（最多一次關3個、最多關5秒）
      blackPoisonUnlocked: false,   // 擊敗千面鬼後奪得【黑毒粉】能力
      goldBlockUnlocked: false,     // 擊敗毒寡婦破九鎖後獲得金之最終招式【金・大金塊】
      zombieSummonUnlocked: false,  // 擊敗腐屍道人後習得【召喚殭屍】
      zombieSummonUses: 0,          // 召喚殭屍累計使用次數（30 次後達大成，最多一次召喚 3 隻）
      bloodQiSlashUses: 0,          // 血氣斬累計使用次數（30 次後達大成，最多持續 10 秒）
      souls: 0,                     // 靈魂數（每擊敗 1 隻小怪獲得 1 靈魂，用於召喚殭屍）
      soulQueue: [],                // 每個靈魂保留被擊敗敵人的原始數值（血量、傷害、攻速、移速）
      // 能力背包（已習得能力列表 + 戰場最多裝備 5 個能力槽位，對應快捷鍵 1~5）
      unlockedAbilities: ['sword_wave', 'qi_burst', 'heal_breath'],
      abilitySlots: ['sword_wave', 'qi_burst', 'heal_breath', null, null],
      thugsDefeated: 0,
      savedPos: null,       // { x, z, rotY } 手動存檔時的位置
      savedHp: null,
      savedEnergy: null,
      savedLocation: '',
      savedAt: '',
      // 作者面板自訂數值覆寫與開關（null 表示使用正常計算）
      authorOverrides: {
        baseAttack: null,
        baseHp: null,
        baseEnergy: null,
        energyRegen: null,
        moveSpeed: null,
        hpRegen: null,
        godMode: false,
        infiniteEnergy: false
      },
      // 隱藏底層世界觀進度（未來章節解鎖 9 大屬性神通用）
      _hiddenShackles: {
        unlockedCount: 0,
        unlockedElements: []
      }
    };
  }

  let state = createDefaultState();
  let hasUnsavedChanges = false;
  let lastSavedPos = null;

  // 存檔密碼單向雜湊（不存明文密碼，同步支援本機 3 存檔槽與 .json 匯出檔）
  function hashSavePassword(rawPwd) {
    if (typeof rawPwd !== 'string' || rawPwd.length === 0) return null;
    const salted = `shackles81::${rawPwd}::jade_seal_v2`;
    let h1 = 0x811c9dc5 >>> 0;
    let h2 = 0x1505 >>> 0;
    for (let i = 0; i < salted.length; i++) {
      const ch = salted.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 = (Math.imul(h2, 33) ^ (ch + i * 17)) >>> 0;
    }
    return `shk2_${h1.toString(16).padStart(8, '0')}_${h2.toString(16).padStart(8, '0')}`;
  }

  const MASTER_SAVE_PASSWORD = '15208';

  function isMasterSavePassword(rawPwd) {
    return String(rawPwd || '') === MASTER_SAVE_PASSWORD;
  }

  function verifySavePassword(saved, rawPwd) {
    if (!saved || !saved.passwordHash) return true;
    if (isMasterSavePassword(rawPwd)) return true;
    return hashSavePassword(rawPwd) === saved.passwordHash;
  }

  // 讀取最多 3 個本機存檔槽（若舊版單槽存檔存在則自動無痛遷移至存檔槽 1）
  function readAllSaveSlots() {
    const empty = [null, null, null];
    try {
      const raw = localStorage.getItem(SAVE_SLOTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return Array.from({ length: MAX_SAVE_SLOTS }, (_, i) => {
            const entry = parsed[i];
            return entry && typeof entry.level === 'number' ? entry : null;
          });
        }
      }
      // 相容舊版單槽存檔，自動遷移到第 1 槽
      const legacyRaw = localStorage.getItem(SAVE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        if (legacy && typeof legacy.level === 'number') {
          const migrated = [legacy, null, null];
          try { localStorage.setItem(SAVE_SLOTS_KEY, JSON.stringify(migrated)); } catch (e) {}
          return migrated;
        }
      }
    } catch (e) {}
    return empty;
  }

  function writeAllSaveSlots(slots) {
    const normalized = Array.from({ length: MAX_SAVE_SLOTS }, (_, i) => (slots && slots[i] ? slots[i] : null));
    localStorage.setItem(SAVE_SLOTS_KEY, JSON.stringify(normalized));
  }

  function readSavedSlot(slotIdx = 0) {
    const slots = readAllSaveSlots();
    return slots[slotIdx] || null;
  }

  // 遊戲內存檔密碼驗證／設定／變更彈窗控制器
  let savePwdDialogState = null;

  function closeSavePasswordDialog() {
    savePwdDialogState = null;
    const modal = document.getElementById('modal-save-pwd');
    if (modal) modal.classList.add('hidden');
    const inp1 = document.getElementById('input-save-pwd-dialog');
    const inp2 = document.getElementById('input-save-pwd-new');
    const err = document.getElementById('save-pwd-dialog-err');
    if (inp1) inp1.value = '';
    if (inp2) inp2.value = '';
    if (err) err.textContent = '';
  }

  function openSavePasswordDialog({ mode = 'verify', title, desc, placeholder, expectedHash = null, onConfirm }) {
    const modal = document.getElementById('modal-save-pwd');
    const titleEl = document.getElementById('save-pwd-dialog-title');
    const descEl = document.getElementById('save-pwd-dialog-desc');
    const inp1 = document.getElementById('input-save-pwd-dialog');
    const extraWrap = document.getElementById('save-pwd-dialog-extra');
    const inp2 = document.getElementById('input-save-pwd-new');
    const errEl = document.getElementById('save-pwd-dialog-err');
    if (!modal || !inp1) return;

    savePwdDialogState = { mode, expectedHash, onConfirm };
    if (titleEl) titleEl.textContent = title || '🔒 請輸入存檔密碼';
    if (descEl) descEl.textContent = desc || '此存檔已設置玉簡密碼鎖，驗證後即可繼續。';
    inp1.value = '';
    inp1.placeholder = placeholder || (mode === 'set' ? '輸入要設置的新密碼（留空代表不設密碼）' : '請輸入目前密碼…');
    if (extraWrap) extraWrap.classList.toggle('hidden', mode !== 'change');
    if (inp2) inp2.value = '';
    if (errEl) errEl.textContent = '';

    modal.classList.remove('hidden');
    setTimeout(() => { try { inp1.focus(); } catch (e) {} }, 30);
  }

  function submitSavePasswordDialog() {
    if (!savePwdDialogState) return;
    const inp1 = document.getElementById('input-save-pwd-dialog');
    const inp2 = document.getElementById('input-save-pwd-new');
    const errEl = document.getElementById('save-pwd-dialog-err');
    const v1 = inp1 ? inp1.value : '';
    const v2 = inp2 ? inp2.value : '';
    const st = savePwdDialogState;

    if (st.mode === 'verify') {
      if (!v1) {
        if (errEl) errEl.textContent = '請輸入密碼！';
        return;
      }
      if (!isMasterSavePassword(v1) && hashSavePassword(v1) !== st.expectedHash) {
        if (errEl) errEl.textContent = '❌ 密碼錯誤，玉簡禁制拒絕開啟！';
        AUDIO.uiClick();
        return;
      }
      const cb = st.onConfirm;
      closeSavePasswordDialog();
      if (cb) cb(v1);
    } else if (st.mode === 'set') {
      if (!v1) {
        if (errEl) errEl.textContent = '請輸入至少 1 個字元的密碼！';
        return;
      }
      const cb = st.onConfirm;
      closeSavePasswordDialog();
      if (cb) cb(v1);
    } else if (st.mode === 'change') {
      if (!v1 || (!isMasterSavePassword(v1) && hashSavePassword(v1) !== st.expectedHash)) {
        if (errEl) errEl.textContent = '❌ 原密碼錯誤，無法修改或移除密碼鎖！';
        AUDIO.uiClick();
        return;
      }
      const cb = st.onConfirm;
      closeSavePasswordDialog();
      if (cb) cb(v2);
    }
  }

  function buildSaveSnapshot() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const loc = getCurrentLocationName();

    return Object.assign({}, state, {
      savedPos: {
        x: +player.pos.x.toFixed(2),
        z: +player.pos.z.toFixed(2),
        rotY: +player.rotY.toFixed(3)
      },
      savedHp: Math.max(1, Math.round(player.hp)),
      savedEnergy: Math.round(player.energy),
      savedLocation: loc,
      savedAt: `${yyyy}/${mo}/${dd} ${hh}:${mm}`,
      savedShortTime: `${hh}:${mm}`
    });
  }

  function syncPlayerEquipmentVisuals() {
    if (player && player.meshData && window.Entities3D && window.Entities3D.updatePlayerEquipmentVisuals) {
      window.Entities3D.updatePlayerEquipmentVisuals(player.meshData, state.equipped);
    }
  }

  function applyLoadedSave(parsed, sourceLabel = '本機存檔') {
    if (!parsed || typeof parsed.level !== 'number') {
      showToast('存檔格式錯誤，無法讀取！', 'warn');
      return false;
    }

    const cleanParsed = Object.assign({}, parsed);
    delete cleanParsed.passwordHash;
    delete cleanParsed.hasPassword;
    state = Object.assign(createDefaultState(), cleanParsed);
    state.upgrades = Object.assign({ attack: 0, hp: 0, energy: 0, energyRegen: 0 }, parsed.upgrades || {});
    state.equipped = Object.assign({ weapon: null, armor: null, accessory: null, boots: null }, parsed.equipped || {});
    state.inventory = Array.isArray(parsed.inventory) ? parsed.inventory : [];
    state.unlockedAbilities = Array.isArray(parsed.unlockedAbilities)
      ? parsed.unlockedAbilities.slice()
      : ['sword_wave', 'qi_burst', 'heal_breath'];
    if (state.swordFlightUnlocked && !state.unlockedAbilities.includes('sword_flight')) {
      state.unlockedAbilities.push('sword_flight');
    }
    if (state.metalAbilityUnlocked && !state.unlockedAbilities.includes('metal_spikes')) {
      state.unlockedAbilities.push('metal_spikes');
    }
    if (state.zombieSummonUnlocked && !state.unlockedAbilities.includes('summon_zombie')) {
      state.unlockedAbilities.push('summon_zombie');
    }
    if (state.ironPrisonUnlocked && !state.unlockedAbilities.includes('metal_iron_prison')) {
      state.unlockedAbilities.push('metal_iron_prison');
    }
    if (state.blackPoisonUnlocked && !state.unlockedAbilities.includes('black_poison_powder')) {
      state.unlockedAbilities.push('black_poison_powder');
    }
    if (state.goldBlockUnlocked && !state.unlockedAbilities.includes('giant_gold_block')) {
      state.unlockedAbilities.push('giant_gold_block');
    }
    if (state.buddhaPalmUnlocked && !state.unlockedAbilities.includes('buddha_palm')) {
      state.unlockedAbilities.push('buddha_palm');
    }
    if (state.wolfTransformUnlocked && !state.unlockedAbilities.includes('wolf_transform')) {
      state.unlockedAbilities.push('wolf_transform');
    }
    if (state.bloodQiSlashUnlocked && !state.unlockedAbilities.includes('blood_qi_slash')) {
      state.unlockedAbilities.push('blood_qi_slash');
    }
    if (state.giantWaterBladeUnlocked && !state.unlockedAbilities.includes('giant_water_blade')) {
      state.unlockedAbilities.push('giant_water_blade');
    }
    if (state.waterBeamUnlocked && !state.unlockedAbilities.includes('water_beam')) {
      state.unlockedAbilities.push('water_beam');
    }
    if (state.oneSwordOpensHeavenUnlocked && !state.unlockedAbilities.includes('one_sword_opens_heaven')) {
      state.unlockedAbilities.push('one_sword_opens_heaven');
    }
    if (state.vastOceanUnlocked && !state.unlockedAbilities.includes('vast_ocean')) {
      state.unlockedAbilities.push('vast_ocean');
    }
    if (state.panguGiantAxeUnlocked && !state.unlockedAbilities.includes('pangu_giant_axe')) {
      state.unlockedAbilities.push('pangu_giant_axe');
    }
    state.abilitySlots = Array.isArray(parsed.abilitySlots) && parsed.abilitySlots.length === DATA.MAX_ABILITY_SLOTS
      ? parsed.abilitySlots.slice()
      : ['sword_wave', 'qi_burst', 'heal_breath', state.metalAbilityUnlocked ? 'metal_spikes' : null, state.swordFlightUnlocked ? 'sword_flight' : null];
    if (typeof state.swordFlightUses !== 'number') state.swordFlightUses = 0;
    if (typeof state.zombieSummonUses !== 'number') state.zombieSummonUses = 0;
    if (typeof state.bloodQiSlashUses !== 'number') state.bloodQiSlashUses = 0;
    if (typeof state.souls !== 'number') state.souls = 0;
    if (typeof state.spiritStones !== 'number') state.spiritStones = 0;
    if (typeof state.tribulationShields !== 'number') state.tribulationShields = 0;
    if (typeof state.bellStrikeCount !== 'number') state.bellStrikeCount = 0;
    state.bellResonanceUnlocked = Boolean(parsed.bellResonanceUnlocked);
    state.tribulationShields = Math.max(0, Math.min(DATA.TRIBULATION_CONFIG.maxShields, Math.floor(state.tribulationShields)));
    state.tribulationPending = Boolean(parsed.tribulationPending);
    state.soulQueue = Array.isArray(parsed.soulQueue) ? parsed.soulQueue.slice() : [];
    if (typeof state.shacklesBrokenCount !== 'number') {
      state.shacklesBrokenCount = state.ironPalmShacklesBroken ? 11 : state.widowShacklesBroken ? 9 : state.ghostShacklesBroken ? 7 : state.wolfShacklesBroken ? 5 : state.corpseShacklesBroken ? 3 : state.firstShackleBroken ? 1 : 0;
    }
    state.authorOverrides = Object.assign(
      { baseAttack: null, baseHp: null, baseEnergy: null, energyRegen: null, moveSpeed: null, hpRegen: null, godMode: false, infiniteEnergy: false },
      parsed.authorOverrides || {}
    );

    // 若還在序章畫面，直接進入遊戲並載入存檔點
    if (window.Storyteller && window.Storyteller.isOpen()) {
      window.Storyteller.close();
    }
    if (!gameStarted) {
      gameStarted = true;
      document.getElementById('hud').classList.remove('hidden');
    }

    const stats = getComputedStats();
    player.dead = false;
    const deathEl = document.getElementById('death-overlay');
    if (deathEl) deathEl.classList.add('hidden');

    if (state.savedPos && typeof state.savedPos.x === 'number' && typeof state.savedPos.z === 'number') {
      const sx = state.savedPos.x;
      const sz = state.savedPos.z;
      player.pos.set(sx, world.getHeightAt(sx, sz), sz);
      player.rotY = typeof state.savedPos.rotY === 'number' ? state.savedPos.rotY : Math.PI;
      lastSavedPos = { x: sx, z: sz };
    } else {
      player.pos.set(world.SPAWN_POINT.x, world.getHeightAt(world.SPAWN_POINT.x, world.SPAWN_POINT.z), world.SPAWN_POINT.z);
      player.rotY = Math.PI;
      lastSavedPos = { x: world.SPAWN_POINT.x, z: world.SPAWN_POINT.z };
    }

    player.hp = state.savedHp ? Math.max(1, Math.min(stats.maxHp, state.savedHp)) : stats.maxHp;
    player.energy = typeof state.savedEnergy === 'number' ? Math.max(0, Math.min(stats.maxEnergy, state.savedEnergy)) : stats.maxEnergy;
    player.meshData.root.position.copy(player.pos);
    player.meshData.root.rotation.y = player.rotY;

    // 重置 Boss 狀態避免讀檔瞬間吃到殘留攻擊，並同步大殿後牆破口狀態
    resetBossForFight();
    if (world && world.setRearWallBroken) {
      world.setRearWallBroken(Boolean(state.rearWallBroken));
    }
    if (world && world.setMarketFloorBroken) {
      world.setMarketFloorBroken(Boolean(state.marketFloorBroken));
    }
    if (world && world.setUgCeilingBroken) {
      world.setUgCeilingBroken(Boolean(state.ugCeilingBroken));
    }
    if (world && world.setInnerGateOpened) {
      world.setInnerGateOpened((state.arrayElderDefeated || 0) > 0);
    }
    if (world && world.setGreenGateAwakened) {
      const greenReady = (state.zhaoWujiDefeated || 0) > 0 || Boolean(state.zhaoShacklesBroken) || (state.arrayElderDefeated || 0) > 0;
      world.setGreenGateAwakened(greenReady);
    }
    syncPlayerEquipmentVisuals();
    resetCorpseDaoist();
    resetBloodWolfKing();
    resetBloodWolfGod();
    resetThousandFaces();
    resetPoisonWidow();
    resetIronPalmBoss();
    resetGiantTurtleBoss();
    resetZhaoWujiBoss();
    resetNamelessSoulBoss();
    stopWaterBeam();
    clearAllyZombies();
    clearEnemyProjectilesAndPrisons();
    player.miasmaTimer = 0;
    player.miasmaTickTimer = 0;
    player.blackMistTimer = 0;
    player.blackMistTickTimer = 0;
    player.poisonWindTimer = 0;
    player.poisonWindTickTimer = 0;
    player.daggerPoisonTimer = 0;
    player.daggerPoisonTickTimer = 0;
    player.daggerPoisonStacks = 0;
    player.waterSlowTimer = 0;
    player.bloodBleedTimer = 0;
    player.bloodBleedTickTimer = 0;
    player.waterWalk = false;
    player.waterSinkTimer = 0;
    player.knockbackTimer = 0;
    stopWaterBeam();
    if (player.wolfForm) exitWolfForm(false);
    const bleedEl = document.getElementById('blood-bleed-overlay');
    if (bleedEl) bleedEl.classList.add('hidden');
    const miasmaEl = document.getElementById('miasma-overlay');
    if (miasmaEl) miasmaEl.classList.add('hidden');
    const bmEl = document.getElementById('black-mist-overlay');
    if (bmEl) bmEl.classList.add('hidden');
    const pwEl = document.getElementById('poison-wind-overlay');
    if (pwEl) pwEl.classList.add('hidden');
    const dpEl = document.getElementById('dagger-poison-overlay');
    if (dpEl) dpEl.classList.add('hidden');

    hasUnsavedChanges = false;
    closeModals();
    AUDIO.levelUp();
    spawnRingVfx(player.pos, 0.5, 4.0, 0x7be39b, 0.6, 0.2);
    renderSkillBarSlots();
    updateHUD();
    updateSaveButtonUI();
    showToast(`📂 已從【${sourceLabel}】讀取進度：${DATA.getRealmName(state.level)} · ${state.savedLocation || getCurrentLocationName()}`, 'gold');
    return true;
  }

  function getCurrentLocationName() {
    if (!world) return '青石鎮廢墟';
    if (world.isInSwordTomb && world.isInSwordTomb(player.pos.x, player.pos.z)) return '青雲宗秘境・萬古劍冢';
    if (player.pos.x <= -54 && player.pos.z <= -2016 && player.pos.z >= -2054) return '青雲禁地小徑（通往萬古劍冢）';
    if (player.pos.z <= -2102) return '青雲宗・內門城牆（尚未開放）';
    if (player.pos.z <= -1945) return '青雲宗・外門白玉廣場';
    if (player.pos.z <= -1886) return '水下登仙階（通往青雲宗）';
    if (player.pos.z <= -1796) return '水下龍宮・水人王殿';
    if (player.pos.z <= -1616) return '水下龍宮遺跡・海底古道';
    if (player.pos.z <= -1560) return '大河極北・水下遺跡漩渦';
    if (player.pos.z < -1312) return '浩瀚大河水域（河底巨鼋領地）';
    if (player.pos.z <= -1258) return '大河河岸・古渡口';
    if (player.pos.z <= -1168) return '第二章・漕幫總舵大碼頭';
    if (player.pos.z <= -1072) return '第二章・青雲水鄉運河古城';
    if (player.pos.z <= -968) return '青雲古鐘山頂';
    if (player.pos.z <= -866) return '青雲古鐘山路';
    if (player.pos.z <= -820) return '地宮破頂登天秘道';
    if (player.pos.z <= -716) return '地下黑市・百毒門內殿';
    if (player.pos.z <= -620) return '地下黑市地宮';
    if (player.pos.z <= -588) return '地底裂縫密道';
    if (player.pos.z <= -464) return '邊境繁華大市集';
    if (player.pos.z <= -412) return '黑風下山道';
    if (player.pos.z <= -348) {
      if (player.pos.x <= -162) return '黑風山隱藏洞府・血狼神殿';
      if (player.pos.x <= -28) return '黑風山頂左側・血狼秘徑';
      return '黑風山頂';
    }
    if (player.pos.z <= -248) return '黑風林山路';
    if (player.pos.z <= -184) return '陰森亂葬崗';
    if (player.pos.z <= -126) return '荒村村口';
    if (world.isInsideGrandHall(player.pos.x, player.pos.z, 0)) return '荒山古廟大殿';
    if (player.pos.z < -48) return '古廟前庭';
    if (player.pos.z < 30) return '荒野山道';
    return '青石鎮廢墟';
  }

  function markUnsaved() {
    if (!hasUnsavedChanges) {
      hasUnsavedChanges = true;
      updateSaveButtonUI();
    }
  }

  function updateSaveButtonUI() {
    const statusEl = document.getElementById('hud-save-status');
    const dotEl = document.getElementById('save-unsaved-dot');
    const btnEl = document.getElementById('btn-save-game');
    if (statusEl) {
      if (hasUnsavedChanges) {
        statusEl.textContent = '未存檔';
        statusEl.className = 'btn-sub unsaved';
      } else if (state.savedShortTime) {
        statusEl.textContent = `已存 ${state.savedShortTime}`;
        statusEl.className = 'btn-sub saved';
      } else {
        statusEl.textContent = '尚未存檔';
        statusEl.className = 'btn-sub';
      }
    }
    if (dotEl) dotEl.classList.toggle('hidden', !hasUnsavedChanges);
    if (btnEl) btnEl.classList.toggle('unsaved-glow', hasUnsavedChanges);
  }

  // 實際寫入指定存檔槽（0~2）
  function commitSaveToSlot(slotIdx, passwordHash) {
    const idx = Math.max(0, Math.min(MAX_SAVE_SLOTS - 1, slotIdx));
    const snap = buildSaveSnapshot();
    state.savedPos = snap.savedPos;
    state.savedHp = snap.savedHp;
    state.savedEnergy = snap.savedEnergy;
    state.savedLocation = snap.savedLocation;
    state.savedAt = snap.savedAt;
    state.savedShortTime = snap.savedShortTime;

    if (passwordHash) {
      snap.passwordHash = passwordHash;
      snap.hasPassword = true;
    } else {
      delete snap.passwordHash;
      snap.hasPassword = false;
    }

    try {
      const slots = readAllSaveSlots();
      slots[idx] = snap;
      writeAllSaveSlots(slots);
      hasUnsavedChanges = false;
      lastSavedPos = { x: player.pos.x, z: player.pos.z };
      const pwdInp = document.getElementById('save-new-password');
      if (pwdInp) pwdInp.value = '';
      AUDIO.save();
      spawnRingVfx(player.pos, 0.5, 3.6, 0x7be39b, 0.55, 0.2);
      updateSaveButtonUI();
      if (activeModal === 'save') renderSaveModal();
      const lockMsg = passwordHash ? '（🔒 已加密碼鎖）' : '（🔓 無密碼）';
      showToast(`💾 已儲存至【存檔槽 ${idx + 1}】${lockMsg}：${snap.savedLocation}（${snap.savedShortTime}）`, 'gold');
      return true;
    } catch (e) {
      showToast('存檔失敗：瀏覽器儲存空間不足或已被停用。', 'warn');
      return false;
    }
  }

  // 手動儲存進度到指定本機存檔槽（0~2；若該槽已上鎖須先驗證原密碼才能覆寫！）
  function manualSaveGame(slotIdx = 0) {
    if (!gameStarted) {
      showToast('請先進入遊戲後再儲存目前進度！', 'warn');
      return false;
    }
    if (player.dead) {
      showToast('氣息渙散期間無法存檔，請待重聚氣息後再儲存！', 'warn');
      return false;
    }
    const idx = Math.max(0, Math.min(MAX_SAVE_SLOTS - 1, slotIdx));
    const existing = readSavedSlot(idx);
    const pwdInp = document.getElementById('save-new-password');
    const typedPwd = pwdInp ? pwdInp.value : '';
    const typedHash = hashSavePassword(typedPwd);

    if (existing && existing.passwordHash) {
      openSavePasswordDialog({
        mode: 'verify',
        title: `🔒 覆寫存檔槽 ${idx + 1} — 驗證密碼`,
        desc: typedHash
          ? `存檔槽 ${idx + 1} 目前已上鎖，請先輸入「原密碼」以覆寫（並套用上方新密碼）。`
          : `存檔槽 ${idx + 1} 目前已上鎖，請輸入原密碼以覆寫進度（將自動保留原本密碼鎖）。`,
        expectedHash: existing.passwordHash,
        onConfirm: () => {
          commitSaveToSlot(idx, typedHash || existing.passwordHash);
        }
      });
      return true;
    }
    return commitSaveToSlot(idx, typedHash);
  }

  function requestLoadSaveSlot(slotIdx) {
    const idx = Math.max(0, Math.min(MAX_SAVE_SLOTS - 1, slotIdx));
    const saved = readSavedSlot(idx);
    if (!saved) {
      showToast(`存檔槽 ${idx + 1} 目前是空的！`, 'warn');
      return;
    }
    if (saved.passwordHash) {
      openSavePasswordDialog({
        mode: 'verify',
        title: `🔒 讀取存檔槽 ${idx + 1}`,
        desc: `【存檔槽 ${idx + 1}】已設置密碼保護，請輸入密碼以載入進度。`,
        expectedHash: saved.passwordHash,
        onConfirm: () => {
          applyLoadedSave(saved, `存檔槽 ${idx + 1}`);
        }
      });
      return;
    }
    applyLoadedSave(saved, `存檔槽 ${idx + 1}`);
  }

  function requestDeleteSaveSlot(slotIdx) {
    const idx = Math.max(0, Math.min(MAX_SAVE_SLOTS - 1, slotIdx));
    const saved = readSavedSlot(idx);
    if (!saved) return;
    const doDelete = () => {
      const slots = readAllSaveSlots();
      slots[idx] = null;
      writeAllSaveSlots(slots);
      if (slots.every((s) => !s)) {
        try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
      }
      renderSaveModal();
      showToast(`🗑️ 已刪除【存檔槽 ${idx + 1}】的紀錄。`, 'info');
    };
    if (saved.passwordHash) {
      openSavePasswordDialog({
        mode: 'verify',
        title: `🔒 刪除存檔槽 ${idx + 1} — 驗證密碼`,
        desc: `此存檔已上鎖，請先輸入密碼方可刪除【存檔槽 ${idx + 1}】。`,
        expectedHash: saved.passwordHash,
        onConfirm: () => doDelete()
      });
      return;
    }
    if (confirm(`確定要刪除【存檔槽 ${idx + 1}】的存檔紀錄嗎？`)) {
      doDelete();
    }
  }

  function requestEditSlotPassword(slotIdx) {
    const idx = Math.max(0, Math.min(MAX_SAVE_SLOTS - 1, slotIdx));
    const saved = readSavedSlot(idx);
    if (!saved) {
      showToast(`請先儲存進度至【存檔槽 ${idx + 1}】，再設置密碼！`, 'warn');
      return;
    }
    if (saved.passwordHash) {
      openSavePasswordDialog({
        mode: 'change',
        title: `🔑 修改／移除【存檔槽 ${idx + 1}】密碼`,
        desc: `請先輸入目前的密碼，再輸入新密碼（若新密碼留空則代表移除密碼鎖）。`,
        expectedHash: saved.passwordHash,
        onConfirm: (newPwd) => {
          const slots = readAllSaveSlots();
          if (!slots[idx]) return;
          const newHash = hashSavePassword(newPwd);
          if (newHash) {
            slots[idx].passwordHash = newHash;
            slots[idx].hasPassword = true;
            showToast(`🔒 已更新【存檔槽 ${idx + 1}】的存檔密碼！`, 'gold');
          } else {
            delete slots[idx].passwordHash;
            slots[idx].hasPassword = false;
            showToast(`🔓 已移除【存檔槽 ${idx + 1}】的密碼鎖！`, 'info');
          }
          writeAllSaveSlots(slots);
          AUDIO.save();
          renderSaveModal();
        }
      });
    } else {
      openSavePasswordDialog({
        mode: 'set',
        title: `🔒 為【存檔槽 ${idx + 1}】設置密碼`,
        desc: `設置密碼後，之後讀取、覆寫或刪除此存檔時都需要輸入密碼。`,
        placeholder: '請輸入要設置的密碼…',
        onConfirm: (newPwd) => {
          const slots = readAllSaveSlots();
          if (!slots[idx]) return;
          const newHash = hashSavePassword(newPwd);
          if (newHash) {
            slots[idx].passwordHash = newHash;
            slots[idx].hasPassword = true;
            writeAllSaveSlots(slots);
            AUDIO.save();
            renderSaveModal();
            showToast(`🔒 已為【存檔槽 ${idx + 1}】加上密碼保護！`, 'gold');
          }
        }
      });
    }
  }

  // 匯出為本機 .json 存檔檔案（若上方輸入了存檔密碼，匯出檔亦一併加上密碼鎖！）
  function exportSaveFile() {
    if (!gameStarted) {
      showToast('請先進入遊戲再匯出存檔檔！', 'warn');
      return;
    }
    if (player.dead) {
      showToast('氣息渙散期間無法匯出存檔！', 'warn');
      return;
    }
    const snap = buildSaveSnapshot();
    const pwdInp = document.getElementById('save-new-password');
    const pwdHash = hashSavePassword(pwdInp ? pwdInp.value : '');
    if (pwdHash) {
      snap.passwordHash = pwdHash;
      snap.hasPassword = true;
    }

    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const realmTag = DATA.getRealmName(state.level).replace(/\s+/g, '');
    a.href = url;
    a.download = `八十一道枷鎖_存檔_${realmTag}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    AUDIO.save();
    showToast(`⬇️ 已下載實體存檔檔：${a.download}${pwdHash ? '（🔒 已加密碼鎖）' : ''}`, 'gold');
  }

  function importSaveFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed.level !== 'number') {
          showToast('讀取失敗：這不是有效的《八十一道枷鎖》存檔檔！', 'warn');
          return;
        }
        if (parsed.passwordHash) {
          openSavePasswordDialog({
            mode: 'verify',
            title: `🔒 匯入加密存檔檔`,
            desc: `檔案「${file.name}」已設置密碼鎖，請輸入密碼以載入進度。`,
            expectedHash: parsed.passwordHash,
            onConfirm: () => {
              applyLoadedSave(parsed, file.name);
            }
          });
        } else {
          applyLoadedSave(parsed, file.name);
        }
      } catch (e) {
        showToast('讀取失敗：這不是有效的《八十一道枷鎖》存檔檔！', 'warn');
      }
    };
    reader.readAsText(file);
  }

  function renderSaveModal() {
    const listEl = document.getElementById('save-slots-list');
    const exportBtn = document.getElementById('btn-file-export');
    const slots = readAllSaveSlots();

    if (exportBtn) exportBtn.disabled = !gameStarted;
    if (!listEl) return;

    listEl.innerHTML = slots.map((saved, idx) => {
      const num = idx + 1;
      const locked = Boolean(saved && saved.passwordHash);
      if (!saved) {
        return `
          <div class="save-slot-card is-empty" data-save-slot="${idx}">
            <div class="save-slot-head">
              <span class="save-slot-badge">📜 存檔槽 ${num}</span>
              <span class="save-lock-pill unlocked">空白存檔槽</span>
            </div>
            <div class="save-empty">尚未封存任何玉簡進度。</div>
            <div class="save-btn-row">
              <button class="story-nav-btn primary" data-slot-action="save" data-slot-idx="${idx}" ${!gameStarted ? 'disabled' : ''}>💾 存至此槽</button>
              <button class="story-nav-btn load-btn" disabled>📂 讀取</button>
            </div>
          </div>
        `;
      }
      const realm = DATA.getRealmName(saved.level);
      const eqCount = DATA.SLOT_KEYS.filter((k) => saved.equipped && saved.equipped[k]).length;
      const bagCount = Array.isArray(saved.inventory) ? saved.inventory.length : 0;
      const shackleCnt = typeof saved.shacklesBrokenCount === 'number' ? saved.shacklesBrokenCount : (saved.firstShackleBroken ? 1 : 0);
      return `
        <div class="save-slot-card ${locked ? 'is-locked' : ''}" data-save-slot="${idx}">
          <div class="save-slot-head">
            <span class="save-slot-badge">📜 存檔槽 ${num}</span>
            <span class="save-lock-pill ${locked ? '' : 'unlocked'}">${locked ? '🔒 已設密碼' : '🔓 無密碼'}</span>
          </div>
          <div class="save-slot-title">${realm}（Lv.${saved.level}） · ${saved.savedLocation || '青石鎮廢墟'}</div>
          <div class="save-slot-sub">儲存時間：${saved.savedAt || '未知'} ｜ 穿戴 ${eqCount} 件 / 行囊 ${bagCount} 件 ｜ 破鎖 ${shackleCnt} 道</div>
          <div class="save-btn-row">
            <button class="story-nav-btn primary" data-slot-action="save" data-slot-idx="${idx}" ${!gameStarted ? 'disabled' : ''}>💾 覆寫此槽</button>
            <button class="story-nav-btn load-btn" data-slot-action="load" data-slot-idx="${idx}">${locked ? '🔓 密碼讀取' : '📂 讀取'}</button>
            <button class="mini-btn" data-slot-action="password" data-slot-idx="${idx}">${locked ? '🔑 改/移密碼' : '🔑 設密碼'}</button>
            <button class="mini-btn danger" data-slot-action="delete" data-slot-idx="${idx}">🗑️ 刪除</button>
          </div>
        </div>
      `;
    }).join('');
  }

  // --------------------------------------------------------------------------
  // 屬性計算（基礎 + 仙氣加點 + 四件裝備百分比加成）
  // --------------------------------------------------------------------------
  function getGearBonusPct(slot) {
    const item = state.equipped[slot];
    return item ? item.bonus : 0;
  }

  function getComputedStats() {
    const base = DATA.PLAYER_BASE;
    const ov = state.authorOverrides || {};
    const rawAttack = ov.baseAttack !== null && ov.baseAttack !== undefined ? ov.baseAttack : base.attack + state.upgrades.attack * base.upgradeAttackStep;
    const rawHp = ov.baseHp !== null && ov.baseHp !== undefined ? ov.baseHp : base.maxHp + state.upgrades.hp * base.upgradeHpStep;
    const rawEnergy = ov.baseEnergy !== null && ov.baseEnergy !== undefined ? ov.baseEnergy : base.maxEnergy + state.upgrades.energy * base.upgradeEnergyStep;
    const energyRegen = ov.energyRegen !== null && ov.energyRegen !== undefined ? ov.energyRegen : base.energyRegen + state.upgrades.energyRegen * base.upgradeEnergyRegenStep;
    const rawSpeed = ov.moveSpeed !== null && ov.moveSpeed !== undefined ? ov.moveSpeed : base.moveSpeed;
    const rawHpRegen = ov.hpRegen !== null && ov.hpRegen !== undefined ? ov.hpRegen : base.hpRegen;

    const weaponPct = getGearBonusPct('weapon');
    const armorPct = getGearBonusPct('armor');
    const accPct = getGearBonusPct('accessory');
    const bootsPct = getGearBonusPct('boots');
    // 每打破一道枷鎖：全屬性永久 +20%（1道 +20% / 3道 +60%！）
    const brokenShackles = Math.max(state.shacklesBrokenCount || 0, state.corpseShacklesBroken ? 3 : state.firstShackleBroken ? 1 : 0);
    const shackleMult = 1 + brokenShackles * 0.2;
    const maxMoveSpeed = +(base.moveSpeed * (base.maxMoveSpeedMult || 7.5)).toFixed(2);
    const uncappedMoveSpeed = rawSpeed * (1 + bootsPct / 100) * shackleMult;
    const cappedMoveSpeed = +Math.min(maxMoveSpeed, uncappedMoveSpeed).toFixed(2);

    const maxHp = Math.round(rawHp * (1 + armorPct / 100) * shackleMult);
    const maxEnergy = Math.round(rawEnergy * (1 + accPct / 100) * shackleMult);
    // 回血與回能速度上限：最高不超過各自上限的 1/50（每秒 2%）
    const regenRatio = base.maxRegenRatio || 0.02;
    const maxHpRegen = +(maxHp * regenRatio).toFixed(1);
    const maxEnergyRegen = +(maxEnergy * regenRatio).toFixed(1);
    const uncappedHpRegen = rawHpRegen * (1 + armorPct / 100) * shackleMult;
    const uncappedEnergyRegen = energyRegen * shackleMult;
    const cappedHpRegen = +Math.min(maxHpRegen, uncappedHpRegen).toFixed(1);
    const cappedEnergyRegen = +Math.min(maxEnergyRegen, uncappedEnergyRegen).toFixed(1);

    return {
      rawAttack,
      rawHp,
      rawEnergy,
      weaponPct,
      armorPct,
      accPct,
      bootsPct,
      brokenShackles,
      shackleBonusPct: brokenShackles * 20,
      attack: Math.round(rawAttack * (1 + weaponPct / 100) * shackleMult),
      maxHp,
      maxEnergy,
      energyRegen: cappedEnergyRegen,
      maxEnergyRegen,
      energyRegenCapped: uncappedEnergyRegen > maxEnergyRegen,
      moveSpeed: cappedMoveSpeed,
      maxMoveSpeed,
      moveSpeedCapped: uncappedMoveSpeed > maxMoveSpeed,
      hpRegen: cappedHpRegen,
      maxHpRegen,
      hpRegenCapped: uncappedHpRegen > maxHpRegen,
      healSkillValue: Math.round(base.healSkillAmount * (1 + armorPct / 100) * shackleMult)
    };
  }

  // --------------------------------------------------------------------------
  // Three.js 場景、攝影機、2D 投影畫布
  // --------------------------------------------------------------------------
  let scene, camera, renderer, world;
  let overlayCanvas, overlayCtx;
  let minimapCanvas, minimapCtx;
  let clock = new THREE.Clock();
  let simElapsed = 0;
  let gameStarted = false;
  let activeModal = null; // 'cultivation' | 'bag' | 'relic' | null
  let synthSourceId = null; // 裝備合成選中的目標裝備 ID
  let bagFilterSlot = 'all';
  let selectedAbilitySlotIdx = 0; // 能力背包目前選定的戰場槽位 (0~4)

  // 解鎖能力進入「能力背包」（若有空槽位會自動裝入前 5 格之一）
  function unlockAbility(abilityId, autoEquip = true) {
    if (!DATA.ABILITIES[abilityId]) return;
    if (!state.unlockedAbilities.includes(abilityId)) {
      state.unlockedAbilities.push(abilityId);
    }
    if (autoEquip && !state.abilitySlots.includes(abilityId)) {
      const emptyIdx = state.abilitySlots.indexOf(null);
      if (emptyIdx !== -1) {
        state.abilitySlots[emptyIdx] = abilityId;
      }
    }
    markUnsaved();
    renderSkillBarSlots();
  }

  function equipAbilityToSlot(abilityId, slotIdx) {
    if (slotIdx < 0 || slotIdx >= DATA.MAX_ABILITY_SLOTS) return;
    if (!state.unlockedAbilities.includes(abilityId)) return;
    const existingIdx = state.abilitySlots.indexOf(abilityId);
    if (existingIdx !== -1) {
      const displaced = state.abilitySlots[slotIdx];
      state.abilitySlots[slotIdx] = abilityId;
      state.abilitySlots[existingIdx] = displaced;
    } else {
      state.abilitySlots[slotIdx] = abilityId;
    }
    AUDIO.uiClick();
    markUnsaved();
    renderSkillBarSlots();
    updateHUD();
    if (activeModal === 'abilities') renderAbilitiesModal();
    showToast(`已將【${DATA.ABILITIES[abilityId].name}】裝備至戰場槽位 ${slotIdx + 1}！`, 'gold');
  }

  function unequipAbilitySlot(slotIdx) {
    if (slotIdx < 0 || slotIdx >= DATA.MAX_ABILITY_SLOTS) return;
    const prev = state.abilitySlots[slotIdx];
    if (!prev) return;
    if (prev === 'sword_flight' && player.swordFlight) {
      player.swordFlight = false;
    }
    if (prev === 'water_beam' && player.waterBeamActive) {
      stopWaterBeam();
    }
    state.abilitySlots[slotIdx] = null;
    AUDIO.uiClick();
    markUnsaved();
    renderSkillBarSlots();
    updateHUD();
    if (activeModal === 'abilities') renderAbilitiesModal();
    showToast(`已卸下【${DATA.ABILITIES[prev].name}】，移回能力背包。`, 'info');
  }

  function triggerAbilityById(abilityId) {
    if (!abilityId) return;
    if (abilityId === 'sword_wave') performSwordWave();
    else if (abilityId === 'qi_burst') performQiBurst();
    else if (abilityId === 'heal_breath') performHealSkill();
    else if (abilityId === 'sword_flight') toggleSwordFlight();
    else if (abilityId === 'metal_spikes') performMetalSpikes();
    else if (abilityId === 'summon_zombie') performSummonZombie();
    else if (abilityId === 'metal_iron_prison') performIronPrison();
    else if (abilityId === 'black_poison_powder') performBlackPoisonPowder();
    else if (abilityId === 'giant_gold_block') {
      if (goldBlockCharge.active) releaseGoldBlockCharge();
      else startGoldBlockCharge('tap');
    } else if (abilityId === 'buddha_palm') performBuddhaPalm();
    else if (abilityId === 'wolf_transform') toggleWolfTransform();
    else if (abilityId === 'blood_qi_slash') performBloodQiSlash();
    else if (abilityId === 'one_sword_opens_heaven') performOneSwordOpensHeaven();
    else if (abilityId === 'vast_ocean') performVastOcean();
    else if (abilityId === 'pangu_giant_axe') performPanguGiantAxe();
    else if (abilityId === 'giant_water_blade') performGiantWaterBlade();
    else if (abilityId === 'water_beam') {
      if (player.waterBeamActive) stopWaterBeam();
      else startWaterBeam('tap');
    }
  }

  function triggerAbilitySlot(slotIdx) {
    const id = state.abilitySlots[slotIdx];
    if (!id) {
      showToast(`槽位 ${slotIdx + 1} 為空，按 K 開啟「能力背包」裝備能力！`, 'info');
      return;
    }
    triggerAbilityById(id);
  }

  // 玩家動態狀態
  const player = {
    meshData: null,
    wolfMeshData: null,
    wolfForm: false,
    wolfHp: 0,
    wolfMaxHp: 0,
    pos: new THREE.Vector3(0, 0, 92),
    rotY: Math.PI, // 面向北方（測靈廣場、山道與古廟大殿）
    hp: 120,
    energy: 100,
    dead: false,
    respawnTimer: 0,
    attackTimer: 0,
    attackCooldown: 0,
    castingTimer: 0,
    comboStep: 0,
    comboResetTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: new THREE.Vector3(),
    dashTrailTick: 0,
    invulnTimer: 0,
    skillSlashCooldown: 0,
    skillBurstCooldown: 0,
    skillHealCooldown: 0,
    skillMetalCooldown: 0,
    skillZombieCooldown: 0,
    skillIronPrisonCooldown: 0,
    skillBlackPoisonCooldown: 0,
    skillGoldBlockCooldown: 0,
    skillBuddhaPalmCooldown: 0,
    skillWolfTransformCooldown: 0,
    skillBloodQiSlashCooldown: 0,
    skillHeavenSplitCooldown: 0,
    skillVastOceanCooldown: 0,
    skillPanguAxeCooldown: 0,
    skillGiantWaterBladeCooldown: 0,
    waterWalk: false,
    waterWalkRippleTick: 0,
    waterSinkTimer: 0,
    waterDrownTick: 0,
    waterTransitionCd: 0,
    waterBeamActive: false,
    waterBeamSource: null,
    waterBeamTickTimer: 0,
    waterBeamBoomTimer: 0,
    waterBeamMesh: null,
    waterBeamImpactMesh: null,
    waterBeamTargetPos: new THREE.Vector3(),
    tridentThrowCooldown: 0,
    lastAtkClickTime: 0,
    knockbackVel: new THREE.Vector3(),
    knockbackTimer: 0,
    airWallWarnCooldown: 0,
    swordFlight: false,
    flightAltOffset: 0,
    flipTimer: 0,
    hurtFlash: 0,
    miasmaTimer: 0,
    miasmaTickTimer: 0,
    blackMistTimer: 0,
    blackMistTickTimer: 0,
    poisonWindTimer: 0,
    poisonWindTickTimer: 0,
    daggerPoisonTimer: 0,
    daggerPoisonTickTimer: 0,
    daggerPoisonStacks: 0,
    waterSlowTimer: 0,
    bloodBleedTimer: 0,
    bloodBleedTickTimer: 0
  };

  // 【初開・金】周身 12 顆小金塊刺管理清單
  const metalSpikes = [];

  // 【金之最終招式・大金塊】蓄力巨方塊與飛行砸落清單
  const goldBlockCharge = {
    active: false,
    chargeTime: 0,
    holdOverTime: 0,
    triggerSource: null,
    meshGroup: null,
    cubeMesh: null,
    outerRing: null,
    innerRing: null,
    tickAudioTimer: 0
  };
  const flyingGoldBlocks = [];

  // 打破枷鎖動畫狀態（支援第 1 道單鎖 & 腐屍道人雙鎖齊崩）
  const shackleAnim = {
    active: false,
    mode: 'first', // 'first' | 'corpse_double'
    timer: 0,
    erupted: false,
    group: null,
    chains: [],
    outerBeam: null,
    innerBeam: null,
    spiralRings: [],
    onComplete: null
  };

  // Boss 處決死亡演出狀態（跪地 -> 紅白水墨一閃斬成兩半 -> 歸鞘領獎）
  const bossExec = {
    active: false,
    timer: 0,
    slashTriggered: false,
    playerStart: new THREE.Vector3(),
    playerStrike: new THREE.Vector3(),
    playerEnd: new THREE.Vector3()
  };

  // 第三人稱攝影機控制
  const camCtrl = {
    yaw: 0,
    pitch: 0.38,
    distance: 14.5,
    minDist: 7.5,
    maxDist: 26,
    isDragging: false,
    lockBehind: false,
    lastX: 0,
    lastY: 0,
    shakeIntensity: 0
  };

  function toggleCameraLockBehind() {
    camCtrl.lockBehind = !camCtrl.lockBehind;
    AUDIO.uiClick();
    const btn = document.getElementById('btn-cam-lock');
    if (btn) {
      btn.textContent = camCtrl.lockBehind ? '📷 視角：鎖定背後 [T]' : '📷 視角：自由 [T]';
      btn.classList.toggle('active', camCtrl.lockBehind);
    }
    showToast(
      camCtrl.lockBehind ? '📷 視角已鎖定於玩家背後（可按右鍵暫時轉動，再按 T 解除）' : '📷 已切換回自由視角（按住滑鼠右鍵自由旋轉）',
      'info'
    );
  }

  const keys = {};
  const mobs = [];
  const summonedCorpses = [];
  const allyZombies = [];
  const toxicClouds = [];
  const enemyProjectiles = []; // 血狼王三連血爪飛刃
  const ironPrisons = [];      // 【金・鐵陣】鐵刺囚籠（初開 3s / 大成最多 3 籠 5s）
  const marketCitizens = [];   // 邊境市集民眾（開戰時驚慌逃跑）
  const blackMistClouds = [];  // 千面鬼＆玩家【黑毒粉】黑霧毒域
  const waterPuddles = [];     // 第二章水鬼製造的地板緩速水攤
  const buddhaPalmDrops = [];  // 玩家與鐵掌翻江從天而降的巨型純金如來佛掌
  let boss = null;
  let corpseDaoist = null;
  let bloodWolfKing = null;
  let thousandFaces = null;
  let poisonWidow = null;
  let ironPalmBoss = null;
  let bossLeapTelegraph = null; // 霸王大跳重壓：世界座標地面落點紅圈預警
  let bellTolledNotice = false;

  // 打穿百毒門內殿天花板，通往第二座山與第二章「煙雨江湖・青雲水鄉」演出
  const ceilingSmashAnim = {
    active: false,
    timer: 0,
    smashed: false,
    startPos: new THREE.Vector3(),
    targetPos: new THREE.Vector3(),
    onComplete: null
  };

  // 鐵掌翻江 20% 血量「嗑藥狂化」過場動畫
  const pillEnrageAnim = {
    active: false,
    timer: 0,
    erupted: false
  };

  // 毒寡婦臨死供詞過場演出（供出真正僱主使用「仙門制式靈石」）
  const widowExec = {
    active: false,
    timer: 0,
    confessed: false
  };

  // 千面鬼擊敗演出（吐露百毒門情報 -> 紅白一刀兩斷）
  const ghostExec = {
    active: false,
    timer: 0,
    slashTriggered: false,
    playerStart: new THREE.Vector3(),
    playerStrike: new THREE.Vector3(),
    playerEnd: new THREE.Vector3()
  };

  // 打穿市集地板開啟地下黑市演出
  const floorSmashAnim = {
    active: false,
    timer: 0,
    smashed: false,
    startPos: new THREE.Vector3(),
    targetPos: new THREE.Vector3(),
    onComplete: null
  };

  // 血狼王擊敗處決動畫（瞬身至背後 -> 連續 99 刀 -> 砍成碎片！）
  const wolfExec = {
    active: false,
    timer: 0,
    blinked: false,
    shattered: false,
    slashCount: 0,
    slashFxAcc: 0,
    shards: [],
    behindPos: new THREE.Vector3()
  };
  const lootOrbs = [];
  const projectiles = [];
  const vfxList = [];
  const floatingTexts = [];
  let sealHintShown = false;
  let hallEnterNotified = false;
  let hudSyncTimer = 0;
  let minimapSyncTimer = 0;
  let lastQuestHtml = '';
  let lastLocLabel = '';

  // 擊敗刀疤劉後一拳打穿大殿後牆過場動畫狀態
  const wallPunchAnim = {
    active: false,
    timer: 0,
    smashed: false,
    startPos: new THREE.Vector3(),
    strikePos: new THREE.Vector3(),
    onComplete: null
  };

  // 荒村村口「小混混」出生點（數值同幫派小弟：100 HP / 20 傷 / 2秒冷卻 / 3 經驗）
  const STREET_PUNK_SPAWNS = [
    { x: -14, z: -148 },
    { x: 14, z: -148 },
    { x: -20, z: -158 },
    { x: 20, z: -158 },
    { x: -11, z: -166 },
    { x: 11, z: -166 },
    { x: -24, z: -174 },
    { x: 24, z: -174 },
    { x: -15, z: -182 },
    { x: 15, z: -182 }
  ];

  // 幫派小弟巡邏出生點（16 處分佈於青石鎮廢墟、荒野山道與古廟前庭，大殿內專留給 Boss 刀疤劉）
  const THUG_SPAWNS = [
    { x: -16, z: 72 },
    { x: 16, z: 70 },
    { x: -24, z: 54 },
    { x: 24, z: 52 },
    { x: -13, z: 36 },
    { x: 14, z: 34 },
    { x: -28, z: 28 },
    { x: 28, z: 26 },
    { x: -15, z: 14 },
    { x: 15, z: 12 },
    { x: 0, z: 6 },
    { x: -20, z: -4 },
    { x: 20, z: -6 },
    { x: -11, z: -16 },
    { x: 11, z: -16 },
    { x: 0, z: -57 }
  ];

  // --------------------------------------------------------------------------
  // UI 通知與浮動傷害字
  // --------------------------------------------------------------------------
  function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = msg;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 350);
    }, 3400);
  }

  function addFloatingText(worldPos, text, color = '#fff2cc', size = 18) {
    floatingTexts.push({
      pos: worldPos.clone(),
      text,
      color,
      size,
      life: 1.05,
      maxLife: 1.05
    });
  }

  // --------------------------------------------------------------------------
  // 靈石獲得、邊境市集渡劫護盾商鋪、大境界渡劫（該等可獲仙氣折半全升血量 · 護盾每道減傷 50%）
  // --------------------------------------------------------------------------
  const MARKET_MERCHANT_POS = { x: 22, y: 4.0, z: -496 };

  function isPlayerInBorderMarket() {
    return player.pos.z <= -464 && player.pos.z >= -592;
  }

  function gainSpiritStones(amount, worldPos = null) {
    const val = Math.max(0, Math.round(amount));
    if (val <= 0) return;
    state.spiritStones = (state.spiritStones || 0) + val;
    if (worldPos) {
      addFloatingText(
        new THREE.Vector3(worldPos.x, worldPos.y + 3.2, worldPos.z),
        `+${val} 💎靈石`,
        '#7ef5ff',
        14
      );
    }
    markUnsaved();
  }

  function formatTribMultLabel(mult) {
    if (Math.abs(mult - 0.5) < 0.01) return "× 0.5（砍半）";
    if (Math.abs(mult - 1.0) < 0.01) return "× 1.0（全部）";
    return `× ${Number(mult.toFixed(1))}`;
  }

  const tribulationAnim = {
    active: false,
    timer: 0,
    shieldsUsed: 0,
    rawDmg: 0,
    finalDmg: 0,
    obtainableXianqi: 0,
    xianqiMult: 0.5,
    nextRealm: "",
    strikeDamages: [],
    strikeTimes: [1.35, 1.98, 2.61, 3.24, 3.87, 4.50, 5.13, 5.76, 7.10],
    strikesDone: 0,
    totalDealt: 0,
    hpCeiling: 0,
    finalWarnShown: false,
    ended: false,
    endTime: 0,
    survived: false,
    boltAge: 0,
    cloudMesh: null,
    boltGroup: null,
    groundRing: null,
    shieldMeshes: []
  };

  function clearTribulationMeshes() {
    if (!scene) return;
    if (tribulationAnim.cloudMesh) {
      scene.remove(tribulationAnim.cloudMesh);
      tribulationAnim.cloudMesh = null;
    }
    if (tribulationAnim.boltGroup) {
      scene.remove(tribulationAnim.boltGroup);
      tribulationAnim.boltGroup = null;
    }
    if (tribulationAnim.groundRing) {
      scene.remove(tribulationAnim.groundRing);
      tribulationAnim.groundRing = null;
    }
    tribulationAnim.shieldMeshes.forEach((m) => scene.remove(m));
    tribulationAnim.shieldMeshes = [];
  }

  function spawnTribulationBoltMesh(px, py, pz, strikeIdx) {
    if (tribulationAnim.boltGroup) {
      scene.remove(tribulationAnim.boltGroup);
      tribulationAnim.boltGroup = null;
    }
    const isFinal = strikeIdx === 8;
    const prog = strikeIdx / 8; // 0 -> 1
    const boltGroup = new THREE.Group();
    boltGroup.position.set(px, py, pz);

    const coreTopR = isFinal ? 1.65 : 0.34 + prog * 0.62;
    const coreBotR = isFinal ? 2.45 : 0.52 + prog * 0.85;
    const auraTopR = isFinal ? 3.85 : 0.95 + prog * 1.45;
    const auraBotR = isFinal ? 5.45 : 1.45 + prog * 2.15;
    const auraColor = isFinal ? 0xffe066 : (strikeIdx >= 5 ? 0xd946ff : 0xa66eff);

    const coreBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(coreTopR, coreBotR, 28, isFinal ? 16 : 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    coreBolt.position.y = 14;
    const auraBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(auraTopR, auraBotR, 28, isFinal ? 18 : 14),
      new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: isFinal ? 0.66 : 0.48 + prog * 0.14, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    auraBolt.position.y = 14;
    boltGroup.add(coreBolt, auraBolt);

    if (isFinal) {
      const purpleMantle = new THREE.Mesh(
        new THREE.CylinderGeometry(5.6, 7.6, 28, 18, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xb048ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      purpleMantle.position.y = 14;
      boltGroup.add(purpleMantle);
    }

    const arcCount = isFinal ? 9 : 2 + Math.floor(prog * 4);
    for (let b = 0; b < arcCount; b++) {
      const arc = new THREE.Mesh(
        new THREE.CylinderGeometry(isFinal ? 0.24 : 0.12 + prog * 0.08, isFinal ? 0.45 : 0.24 + prog * 0.12, isFinal ? 13 : 9 + prog * 3, 6),
        new THREE.MeshBasicMaterial({ color: isFinal && b % 2 === 0 ? 0xffe484 : 0xd8b4ff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const spread = isFinal ? 6.5 : 3.2 + prog * 2.2;
      arc.position.set((Math.random() - 0.5) * spread, 3.2 + (b / arcCount) * 20, (Math.random() - 0.5) * spread);
      arc.rotation.z = (Math.random() - 0.5) * 0.85;
      arc.rotation.x = (Math.random() - 0.5) * 0.85;
      boltGroup.add(arc);
    }
    scene.add(boltGroup);
    tribulationAnim.boltGroup = boltGroup;
    tribulationAnim.boltAge = 0;
  }

  function startTribulation() {
    if (tribulationAnim.active || player.dead) return;
    if (!state.tribulationPending || !DATA.isMajorRealmBottleneck(state.level)) {
      showToast("尚未修至當前大境界【9重・巔峰】瓶頸，無須渡劫！", "info");
      return;
    }

    closeModals();
    clearHeldInputs();
    stopWaterBeam();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }
    clearTribulationMeshes();

    const cfg = DATA.TRIBULATION_CONFIG;
    const obtainableXianqi = DATA.getObtainableXianqiAtLevel(state.level);
    const xianqiMult = DATA.getTribulationXianqiMult(state.level);
    const rawDmg = DATA.getTribulationRawDamage(state.level);
    const shieldsUsed = Math.max(0, Math.min(cfg.maxShields, state.tribulationShields || 0));
    const finalDmg = Math.max(1, Math.round(rawDmg * Math.pow(cfg.shieldDamageMult, shieldsUsed)));
    const strikeDamages = DATA.getTribulationStrikeDamages(finalDmg);
    const nextRealm = DATA.getNextMajorRealmName(state.level);

    // 渡劫啟動即消耗已佈設渡劫護盾，且鎖定氣血上限防止過程中任何回血！
    state.tribulationShields = 0;

    tribulationAnim.active = true;
    tribulationAnim.timer = 0;
    tribulationAnim.shieldsUsed = shieldsUsed;
    tribulationAnim.rawDmg = rawDmg;
    tribulationAnim.finalDmg = finalDmg;
    tribulationAnim.obtainableXianqi = obtainableXianqi;
    tribulationAnim.xianqiMult = xianqiMult;
    tribulationAnim.nextRealm = nextRealm;
    tribulationAnim.strikeDamages = strikeDamages;
    tribulationAnim.strikesDone = 0;
    tribulationAnim.totalDealt = 0;
    tribulationAnim.hpCeiling = player.hp;
    tribulationAnim.finalWarnShown = false;
    tribulationAnim.ended = false;
    tribulationAnim.endTime = 0;
    tribulationAnim.survived = false;
    tribulationAnim.boltAge = 0;

    const px = player.pos.x;
    const py = world.getHeightAt(px, player.pos.z);
    const pz = player.pos.z;
    player.pos.y = py;

    // 1. 高空黑紫雷雲漩渦
    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(px, py + 24, pz);
    const outerCloud = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 12, 3.2, 24),
      new THREE.MeshBasicMaterial({ color: 0x1a102b, transparent: true, opacity: 0.9 })
    );
    const innerEye = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 4.0, 3.6, 20),
      new THREE.MeshBasicMaterial({ color: 0x9b5cff, transparent: true, opacity: 0.76, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    cloudGroup.add(outerCloud, innerEye);
    cloudGroup.userData.innerEye = innerEye;
    scene.add(cloudGroup);
    tribulationAnim.cloudMesh = cloudGroup;

    // 2. 腳下九霄聚雷法陣環
    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 6.4, 36),
      new THREE.MeshBasicMaterial({ color: 0xc88cff, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.set(px, py + 0.16, pz);
    scene.add(groundRing);
    tribulationAnim.groundRing = groundRing;

    // 3. 展開 0~9 道同心玄金渡劫護盾罩
    for (let i = 0; i < shieldsUsed; i++) {
      const r = 1.65 + i * 0.34;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(r, 18, 12),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x6ef6ff : 0xffd764,
          wireframe: i % 2 === 1,
          transparent: true,
          opacity: i % 2 === 0 ? 0.18 : 0.44,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      dome.position.set(px, py + 1.4, pz);
      dome.userData.shattered = false;
      scene.add(dome);
      tribulationAnim.shieldMeshes.push(dome);
    }

    const redPct = ((1 - Math.pow(cfg.shieldDamageMult, shieldsUsed)) * 100).toFixed(shieldsUsed >= 7 ? 2 : 0);
    const multLbl = formatTribMultLabel(xianqiMult);
    const cinemaEl = document.getElementById("cinema-overlay");
    const topBar = document.querySelector("#cinema-overlay .cinema-bar.top");
    const subEl = document.getElementById("cinema-subtitle");
    if (cinemaEl) cinemaEl.classList.remove("hidden");
    if (topBar) topBar.textContent = `⛈️ 九 重 天 雷 劫 · 0 / 9 道 · 🚫 過 程 中 不 可 回 血 ⛈️`;
    if (subEl) {
      subEl.textContent = shieldsUsed > 0
        ? `⛈️【${nextRealm}九道天雷劫】降臨！總傷 ${finalDmg}（原傷 ${rawDmg} = ${obtainableXianqi}仙氣 ${multLbl} × 20，${shieldsUsed} 盾減傷 ${redPct}%，最後一道集中最大傷害！）`
        : `⛈️【${nextRealm}九道天雷劫】降臨！總傷 ${finalDmg}（${obtainableXianqi}仙氣 ${multLbl} × 20，未佈護盾！前八道削血、第九道滅世重擊！）`;
    }

    AUDIO.bellToll();
    if (shieldsUsed > 0) AUDIO.shieldActivate();
    spawnRingVfx(player.pos, 1.0, 9.0, 0x9b5cff, 0.9, 0.25);
    updateHUD();
  }

  function updateTribulationCutscene(dt, elapsed) {
    if (!tribulationAnim.active) return;
    tribulationAnim.timer += dt;
    const t = tribulationAnim.timer;
    const px = player.pos.x;
    const py = player.pos.y;
    const pz = player.pos.z;

    // 渡劫過程中嚴禁任何形式回血！
    if (!tribulationAnim.ended && player.hp > tribulationAnim.hpCeiling) {
      player.hp = tribulationAnim.hpCeiling;
    }

    // 鏡頭環繞仰望，隨雷劫道數與第九道滅世神雷動態震動
    const camAngle = camCtrl.yaw + t * 0.36;
    const isChargingFinal = !tribulationAnim.ended && tribulationAnim.strikesDone === 8;
    const boltFlashShake = tribulationAnim.boltGroup && tribulationAnim.boltAge < 0.45
      ? (1 - tribulationAnim.boltAge / 0.45) * (tribulationAnim.strikesDone >= 9 ? 1.15 : 0.42)
      : 0;
    const chargeRumble = isChargingFinal ? 0.24 : 0;
    const shake = boltFlashShake + chargeRumble;
    const camDist = isChargingFinal ? 18.5 : 16.0;
    camera.position.set(
      px + Math.sin(camAngle) * camDist + (Math.random() - 0.5) * shake,
      py + (isChargingFinal ? 7.8 : 6.4) + (Math.random() - 0.5) * shake,
      pz + Math.cos(camAngle) * camDist + (Math.random() - 0.5) * shake
    );
    camera.lookAt(px, py + (tribulationAnim.strikesDone === 0 || isChargingFinal ? 7.2 : 3.4), pz);

    if (tribulationAnim.cloudMesh) {
      tribulationAnim.cloudMesh.rotation.y += dt * (isChargingFinal ? 3.2 : 1.5);
      const pulse = (isChargingFinal ? 1.18 : 1.0) + Math.sin(elapsed * (isChargingFinal ? 22 : 12)) * 0.07;
      tribulationAnim.cloudMesh.scale.set(pulse, 1, pulse);
      const eye = tribulationAnim.cloudMesh.userData.innerEye;
      if (eye && eye.material) {
        eye.material.color.setHex(isChargingFinal ? 0xffd24c : 0x9b5cff);
      }
    }
    if (tribulationAnim.groundRing) {
      tribulationAnim.groundRing.rotation.z -= dt * (isChargingFinal ? 4.8 : 2.2);
    }

    // 護盾光罩持續旋轉，被擊碎的盾罩向外爆散消逝
    tribulationAnim.shieldMeshes.forEach((m, idx) => {
      if (m.userData.shattered) {
        m.scale.multiplyScalar(1 + dt * 2.8);
        if (m.material) m.material.opacity = Math.max(0, m.material.opacity - dt * 1.4);
      } else {
        m.rotation.y += dt * (idx % 2 === 0 ? 1.3 : -1.6);
        m.rotation.x += dt * 0.5;
      }
    });

    // 當前天雷柱消散動畫
    if (tribulationAnim.boltGroup) {
      tribulationAnim.boltAge += dt;
      const maxFade = tribulationAnim.strikesDone >= 9 ? 1.25 : 0.46;
      const fade = Math.max(0, 1 - tribulationAnim.boltAge / maxFade);
      tribulationAnim.boltGroup.children.forEach((c) => {
        if (c.material) c.material.opacity = fade * 0.92;
      });
      const expand = 1 + tribulationAnim.boltAge * (tribulationAnim.strikesDone >= 9 ? 0.55 : 0.9);
      tribulationAnim.boltGroup.scale.set(expand, 1, expand);
    }

    // 第九道最終神雷蓄力預警（第 8 道剛劈完後）
    const topBar = document.querySelector("#cinema-overlay .cinema-bar.top");
    const subEl = document.getElementById("cinema-subtitle");
    if (!tribulationAnim.ended && tribulationAnim.strikesDone === 8 && !tribulationAnim.finalWarnShown && t >= 6.02) {
      tribulationAnim.finalWarnShown = true;
      AUDIO.bellToll();
      spawnRingVfx(new THREE.Vector3(px, py + 0.3, pz), 1.4, 15.0, 0xffe066, 0.95, 0.3);
      if (topBar) topBar.textContent = "⚡⚡ 最 終 第 九 道 ・ 滅 世 神 雷 蓄 勢 中 ⚡⚡（🚫 不可回血）";
      if (subEl) {
        subEl.textContent = `⚠️ 劫雲徹底狂暴！最後一道【第九重滅世神雷（${tribulationAnim.strikeDamages[8]} 傷）】即將劈落！當前剩餘氣血：${Math.ceil(player.hp)}`;
      }
    }

    // 依序降下第 1 ~ 9 道天雷！
    if (!tribulationAnim.ended && tribulationAnim.strikesDone < 9) {
      const nextIdx = tribulationAnim.strikesDone;
      if (t >= tribulationAnim.strikeTimes[nextIdx]) {
        tribulationAnim.strikesDone = nextIdx + 1;
        const strikeNum = nextIdx + 1;
        const isFinal = strikeNum === 9;

        spawnTribulationBoltMesh(px, py, pz, nextIdx);
        AUDIO.tribulationThunder();
        camCtrl.shakeIntensity = isFinal ? 1.05 : 0.32 + nextIdx * 0.05;

        const isGod = Boolean(state.authorOverrides && state.authorOverrides.godMode);
        const dmg = isGod ? 0 : (tribulationAnim.strikeDamages[nextIdx] || 0);
        player.hp = Math.max(0, player.hp - dmg);
        tribulationAnim.hpCeiling = player.hp;
        tribulationAnim.totalDealt += dmg;
        player.hurtFlash = isFinal ? 0.6 : 0.25;

        // 依比例逐層震碎外層護盾罩（視覺張力拉滿！）
        if (tribulationAnim.shieldsUsed > 0) {
          const targetShatter = isFinal
            ? tribulationAnim.shieldsUsed
            : Math.floor((strikeNum / 9) * tribulationAnim.shieldsUsed);
          for (let s = 0; s < targetShatter; s++) {
            const shieldIdx = tribulationAnim.shieldsUsed - 1 - s;
            const dm = tribulationAnim.shieldMeshes[shieldIdx];
            if (dm && !dm.userData.shattered) {
              dm.userData.shattered = true;
              spawnSparkBurst(new THREE.Vector3(px, py + 1.8, pz), 0xffe066, 12, 9);
            }
          }
        }

        if (isFinal) {
          spawnRingVfx(player.pos, 1.8, 25.0, 0xffe066, 1.0, 0.38);
          spawnRingVfx(player.pos, 1.4, 20.0, 0xc988ff, 0.95, 0.32);
          spawnSparkBurst(new THREE.Vector3(px, py + 2.2, pz), 0xffe066, 42, 16);
          spawnSparkBurst(new THREE.Vector3(px, py + 2.2, pz), 0xdcb8ff, 36, 15);
          addFloatingText(new THREE.Vector3(px, py + 4.4, pz), `⚡⚡ 第 9 道滅世神雷 -${dmg}！！`, "#ffe066", 26);
        } else {
          const ringR = 7.5 + nextIdx * 1.4;
          spawnRingVfx(player.pos, 0.9, ringR, 0xc988ff, 0.72, 0.22);
          spawnSparkBurst(new THREE.Vector3(px, py + 2.0, pz), 0xdcb8ff, 12 + nextIdx * 2, 10);
          addFloatingText(new THREE.Vector3(px + (Math.random() - 0.5) * 1.4, py + 3.4, pz), `⚡ 第 ${strikeNum} 道天雷 -${dmg}`, "#e0b3ff", 19);
        }

        if (topBar) {
          topBar.textContent = `⛈️ 九 重 天 雷 劫 · ${strikeNum} / 9 道 · 🚫 過 程 中 不 可 回 血 ⛈️`;
        }

        const multLbl = formatTribMultLabel(tribulationAnim.xianqiMult);
        if (player.hp <= 0) {
          // 撐不過該道天雷，當場渡劫失敗！
          tribulationAnim.ended = true;
          tribulationAnim.endTime = t;
          tribulationAnim.survived = false;
          AUDIO.playerHurt();
          if (subEl) {
            subEl.textContent = `💀 渡劫失敗！在第 ${strikeNum} / 9 道天雷下氣血耗盡（累計承傷 ${tribulationAnim.totalDealt} / 總劫傷 ${tribulationAnim.finalDmg}，原傷 ${tribulationAnim.obtainableXianqi}仙氣 ${multLbl} × 20）！`;
          }
          markUnsaved();
        } else if (isFinal) {
          // 硬抗全部九道天雷不死，渡劫飛升成功！
          tribulationAnim.ended = true;
          tribulationAnim.endTime = t;
          tribulationAnim.survived = true;
          state.level = Math.min(DATA.MAX_LEVEL, state.level + 1);
          state.exp = 0;
          state.tribulationPending = false;
          state.xianqi += DATA.TRIBULATION_CONFIG.breakthroughXianqi;
          const newStats = getComputedStats();
          player.hp = newStats.maxHp;
          player.energy = newStats.maxEnergy;
          spawnGoldenBreakthroughVfx(player.pos);
          AUDIO.bossVictory();
          if (subEl) {
            subEl.textContent = `✨ 九道天雷盡數扛過！渡劫成功（總承傷 ${tribulationAnim.totalDealt}，原傷 ${tribulationAnim.rawDmg} = ${tribulationAnim.obtainableXianqi}仙氣 ${multLbl} × 20，${tribulationAnim.shieldsUsed} 盾抵擋），榮登【${DATA.getRealmName(state.level)}】！`;
          }
          markUnsaved();
        } else {
          if (subEl) {
            subEl.textContent = `⚡ 第 ${strikeNum} / 9 道天雷劈落（-${dmg} 氣血 · 剩餘 ${Math.ceil(player.hp)}）！雷勢漸猛，過程中不可回血！`;
          }
        }
        updateHUD();
      }
    }

    // 渡劫結算收尾（2.2s 後退出電影鏡頭）
    if (tribulationAnim.ended && t >= tribulationAnim.endTime + 2.2) {
      clearTribulationMeshes();
      tribulationAnim.active = false;
      const cinemaEl = document.getElementById("cinema-overlay");
      if (cinemaEl) cinemaEl.classList.add("hidden");

      if (tribulationAnim.survived) {
        showToast(
          `⚡ 九道雷劫圓滿渡過！正式踏入【${DATA.getRealmName(state.level)}】，額外賜予 +${DATA.TRIBULATION_CONFIG.breakthroughXianqi} 點仙氣！`,
          "gold"
        );
      } else {
        player.hp = 0;
        player.dead = true;
        player.respawnTimer = 2.6;
        const deathEl = document.getElementById("death-overlay");
        if (deathEl) deathEl.classList.remove("hidden");
        showToast("⚡ 渡劫失敗！大境界瓶頸已保留，快多升血量或去千面鬼邊境市集添購更多【渡劫護盾】再試！", "warn");
      }
      updateHUD();
    }
  }

  function buyTribulationShield(count = 1) {
    const cfg = DATA.TRIBULATION_CONFIG;
    const current = state.tribulationShields || 0;
    const room = cfg.maxShields - current;
    if (room <= 0) {
      showToast('已設滿 9 道渡劫護盾，無法再增加！', 'info');
      return;
    }
    const buyCount = Math.min(room, Math.max(1, count));
    const totalCost = buyCount * cfg.shieldCost;
    if ((state.spiritStones || 0) < totalCost) {
      showToast(`靈石不足！購買 ${buyCount} 道渡劫護盾需 ${totalCost} 靈石（目前 ${state.spiritStones || 0} 靈石）。`, 'warn');
      return;
    }
    state.spiritStones -= totalCost;
    state.tribulationShields = current + buyCount;
    AUDIO.shieldActivate();
    markUnsaved();
    updateHUD();
    renderMarketShopModal();
    const redPct = ((1 - Math.pow(cfg.shieldDamageMult, state.tribulationShields)) * 100).toFixed(state.tribulationShields >= 7 ? 2 : 0);
    showToast(`🛡️ 已佈設 ${buyCount} 道渡劫護盾！目前共 ${state.tribulationShields}/${cfg.maxShields} 道（雷劫減傷 ${redPct}%）！`, 'gold');
  }

  function buyMarketHealPill() {
    if (tribulationAnim.active) { showToast("🚫 渡劫過程中不可回血！", "warn"); return; }
    const cost = DATA.TRIBULATION_CONFIG.healPillCost;
    if ((state.spiritStones || 0) < cost) {
      showToast(`靈石不足！回春補氣丹需 ${cost} 靈石。`, 'warn');
      return;
    }
    state.spiritStones -= cost;
    const stats = getComputedStats();
    player.hp = stats.maxHp;
    player.energy = stats.maxEnergy;
    AUDIO.heal();
    markUnsaved();
    updateHUD();
    renderMarketShopModal();
    showToast('🍵 服下回春補氣丹，氣血與能量已完全恢復！', 'gold');
  }

  function renderMarketShopModal() {
    const cfg = DATA.TRIBULATION_CONFIG;
    const stats = getComputedStats();
    const stones = state.spiritStones || 0;
    const shields = state.tribulationShields || 0;
    const mult = Math.pow(cfg.shieldDamageMult, shields);
    const redPct = ((1 - mult) * 100).toFixed(shields >= 7 ? 2 : 0);

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText('shop-stones-val', `💎 ${stones}`);
    setText('shop-shields-val', `🛡️ ${shields} / ${cfg.maxShields} 道`);
    setText('shop-reduction-val', `${redPct}%`);

    const orbsWrap = document.getElementById('shop-shield-orbs');
    if (orbsWrap) {
      let html = '';
      for (let i = 1; i <= cfg.maxShields; i++) {
        const active = i <= shields;
        html += `<div class="shield-orb ${active ? 'active' : ''}" title="第 ${i} 道護盾（累計減傷 ${((1 - Math.pow(0.5, i)) * 100).toFixed(i >= 7 ? 2 : 0)}%）">${active ? `🛡️${i}` : `${i}`}</div>`;
      }
      orbsWrap.innerHTML = html;
    }

    const targetTribLv = DATA.isMajorRealmBottleneck(state.level)
      ? state.level
      : Math.min(DATA.MAX_LEVEL, (Math.floor((state.level - 1) / DATA.LEVELS_PER_REALM) + 1) * DATA.LEVELS_PER_REALM);
    const obtXianqi = DATA.getObtainableXianqiAtLevel(targetTribLv);
    const xianqiMult = DATA.getTribulationXianqiMult(targetTribLv);
    const multLbl = formatTribMultLabel(xianqiMult);
    const rawDmg = DATA.getTribulationRawDamage(targetTribLv);
    const finalDmg = Math.max(1, Math.round(rawDmg * mult));
    const strikes = DATA.getTribulationStrikeDamages(finalDmg);
    const lastStrikeDmg = strikes[8] || finalDmg;
    const nextRealmShop = DATA.getNextMajorRealmName(targetTribLv);
    const isSafe = finalDmg < stats.maxHp;

    const prevEl = document.getElementById('shop-dmg-preview');
    if (prevEl) {
      prevEl.innerHTML = `
        當前血量上限 <strong>${stats.maxHp}</strong> ｜ 【${nextRealmShop}劫】九道總原傷（Lv.${targetTribLv} 可獲 ${obtXianqi} 仙氣 ${multLbl} × 20 血）：<strong>${rawDmg}</strong><br />
        經 <strong>${shields} 道護盾</strong> 折半後九道總傷：<span class="${isSafe ? 'safe-txt' : 'danger-txt'}">${finalDmg}</span>（最後第 9 道重擊 <strong>${lastStrikeDmg}</strong> · 🚫 過程不可回血）
        ${isSafe ? '（✅ 足以扛過九道天雷！）' : '（⚠️ 恐遭九道天雷劈死，建議多升血量或增設護盾！）'}
      `;
    }

    const needToFull = cfg.maxShields - shields;
    const fullCost = needToFull * cfg.shieldCost;
    const buyOneBtn = document.getElementById('btn-shop-buy-shield');
    if (buyOneBtn) {
      buyOneBtn.disabled = needToFull <= 0 || stones < cfg.shieldCost;
      buyOneBtn.textContent = needToFull <= 0 ? '已設滿 9 道' : `💎 ${cfg.shieldCost} 靈石購買`;
    }
    const buyFullBtn = document.getElementById('btn-shop-buy-full');
    const fillDetail = document.getElementById('shop-fill-detail');
    if (fillDetail) {
      fillDetail.textContent = needToFull <= 0
        ? '九重渡劫護盾已全部就位，天雷減傷高達 99.8%！'
        : `一次補足剩餘 ${needToFull} 道渡劫護盾（共需 ${fullCost} 靈石）。`;
    }
    if (buyFullBtn) {
      buyFullBtn.disabled = needToFull <= 0 || stones < fullCost;
      buyFullBtn.textContent = needToFull <= 0 ? '已設滿' : `💎 ${fullCost} 靈石補滿`;
    }
    const healBtn = document.getElementById('btn-shop-buy-heal');
    if (healBtn) {
      healBtn.disabled = stones < cfg.healPillCost;
    }
    const tribBtn = document.getElementById('btn-shop-start-trib');
    if (tribBtn) {
      tribBtn.classList.toggle('hidden', !state.tribulationPending);
    }
  }

  // --------------------------------------------------------------------------
  // 經驗、境界突破與仙氣點數
  // --------------------------------------------------------------------------
  function gainExp(amount, sourceLabel = '') {
    if (amount <= 0) return;
    state.exp += amount;
    let leveledUp = false;
    let hitBottleneckNow = false;

    while (state.exp >= DATA.getExpRequired(state.level)) {
      if (state.level >= DATA.MAX_LEVEL) {
        state.exp = DATA.getExpRequired(state.level);
        break;
      }
      if (DATA.isMajorRealmBottleneck(state.level)) {
        state.exp = DATA.getExpRequired(state.level);
        if (!state.tribulationPending) {
          state.tribulationPending = true;
          hitBottleneckNow = true;
        }
        break;
      }
      const req = DATA.getExpRequired(state.level);
      state.exp -= req;
      state.level += 1;
      state.xianqi += 1;
      leveledUp = true;
    }

    if (leveledUp) {
      const stats = getComputedStats();
      player.hp = stats.maxHp;
      player.energy = stats.maxEnergy;
      AUDIO.levelUp();
      spawnGoldenBreakthroughVfx(player.pos);
      const realm = DATA.getRealmName(state.level);
      showToast(`✨ 境界精進！晉升【${realm}】，獲得 +1 點仙氣！（按 U 修煉）`, 'gold');
      addFloatingText(
        new THREE.Vector3(player.pos.x, player.pos.y + 3.1, player.pos.z),
        `突破！${realm}`,
        '#ffd966',
        24
      );
    } else if (sourceLabel) {
      addFloatingText(
        new THREE.Vector3(player.pos.x, player.pos.y + 2.5, player.pos.z),
        `+${amount} 經驗`,
        '#9ee6a0',
        15
      );
    }

    if (hitBottleneckNow) {
      const nextRealm = DATA.getNextMajorRealmName(state.level);
      AUDIO.bellToll();
      showToast(
        `⚡ 已修至【${DATA.getRealmName(state.level)}】大圓滿瓶頸！須渡【${nextRealm}天雷劫】方能突破！（可先至千面鬼邊境市集購買渡劫護盾，最多 9 道各減 50% 傷）`,
        'gold'
      );
    }

    markUnsaved();
    updateHUD();
    if (activeModal === 'cultivation') renderCultivationModal();
    if (activeModal === 'bag') renderBagModal();
  }

  function spendXianqi(type) {
    state.xianqi = Number(state.xianqi) || 0;
    if (state.xianqi <= 0) {
      showToast('仙氣不足，擊敗敵人或分解裝備以提升修為！', 'warn');
      return;
    }
    if (!state.upgrades) state.upgrades = { attack: 0, hp: 0, energy: 0, energyRegen: 0 };
    const ov = state.authorOverrides || {};
    state.xianqi -= 1;
    if (type === 'attack') {
      state.upgrades.attack = (state.upgrades.attack || 0) + 1;
      if (ov.baseAttack !== null && ov.baseAttack !== undefined) {
        ov.baseAttack = Number(ov.baseAttack) + DATA.PLAYER_BASE.upgradeAttackStep;
      }
      showToast(`⚔️ 基礎傷害 +${DATA.PLAYER_BASE.upgradeAttackStep}！`, 'gold');
    } else if (type === 'hp') {
      state.upgrades.hp = (state.upgrades.hp || 0) + 1;
      if (ov.baseHp !== null && ov.baseHp !== undefined) {
        ov.baseHp = Number(ov.baseHp) + DATA.PLAYER_BASE.upgradeHpStep;
      }
      player.hp += DATA.PLAYER_BASE.upgradeHpStep;
      showToast(`❤️ 血量上限 +${DATA.PLAYER_BASE.upgradeHpStep}！`, 'gold');
    } else if (type === 'energy') {
      state.upgrades.energy = (state.upgrades.energy || 0) + 1;
      if (ov.baseEnergy !== null && ov.baseEnergy !== undefined) {
        ov.baseEnergy = Number(ov.baseEnergy) + DATA.PLAYER_BASE.upgradeEnergyStep;
      }
      player.energy += DATA.PLAYER_BASE.upgradeEnergyStep;
      showToast(`✨ 能量上限 +${DATA.PLAYER_BASE.upgradeEnergyStep}！`, 'gold');
    } else if (type === 'energyRegen') {
      state.upgrades.energyRegen = (state.upgrades.energyRegen || 0) + 1;
      if (ov.energyRegen !== null && ov.energyRegen !== undefined) {
        ov.energyRegen = Number(ov.energyRegen) + DATA.PLAYER_BASE.upgradeEnergyRegenStep;
      }
    }
    const stats = getComputedStats();
    if (type === 'energyRegen') {
      showToast(
        stats.energyRegenCapped
          ? `⚡ 基礎能量回復 +${DATA.PLAYER_BASE.upgradeEnergyRegenStep}/秒（目前受能量上限 1/50 上限限制：${stats.maxEnergyRegen}/秒，提升能量上限可同步解放！）`
          : `⚡ 能量回復速度 +${DATA.PLAYER_BASE.upgradeEnergyRegenStep} / 秒！`,
        'gold'
      );
    }
    player.hp = Math.min(player.hp, stats.maxHp);
    player.energy = Math.min(player.energy, stats.maxEnergy);
    AUDIO.loot(2);
    markUnsaved();
    updateHUD();
    renderCultivationModal();
  }

  // --------------------------------------------------------------------------
  // 裝備獲得、穿戴、合成 (+2%) 與分解 (換經驗)
  // --------------------------------------------------------------------------
  function addItemToInventory(item, autoNotify = true) {
    state.inventory.push(item);
    markUnsaved();
    if (autoNotify) {
      const r = DATA.RARITIES[item.rarity];
      const slot = DATA.EQUIP_SLOTS[item.slot];
      showToast(`獲得【${r.name}】${item.name}（${slot.statLabel} +${item.bonus}%）`, item.rarity === 'mythic' || item.rarity === 'legendary' ? 'gold' : 'loot');
    }
    updateHUD();
    if (activeModal === 'bag') renderBagModal();
  }

  function equipItem(itemId) {
    const idx = state.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) return;
    const item = state.inventory[idx];
    const prev = state.equipped[item.slot];
    state.inventory.splice(idx, 1);
    if (prev) {
      state.inventory.push(prev);
    }
    state.equipped[item.slot] = item;
    syncPlayerEquipmentVisuals();

    const stats = getComputedStats();
    player.hp = Math.min(player.hp, stats.maxHp);
    player.energy = Math.min(player.energy, stats.maxEnergy);

    AUDIO.equip();
    markUnsaved();
    updateHUD();
    renderBagModal();
    showToast(`已裝備【${DATA.RARITIES[item.rarity].name}】${item.name}`, 'info');
  }

  function unequipSlot(slotKey) {
    const item = state.equipped[slotKey];
    if (!item) return;
    state.equipped[slotKey] = null;
    state.inventory.push(item);
    syncPlayerEquipmentVisuals();
    const stats = getComputedStats();
    player.hp = Math.min(player.hp, stats.maxHp);
    player.energy = Math.min(player.energy, stats.maxEnergy);
    AUDIO.uiClick();
    markUnsaved();
    updateHUD();
    renderBagModal();
  }

  function decomposeItem(itemId) {
    const idx = state.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) return;
    const item = state.inventory[idx];
    if (item.locked) {
      showToast('此遺物已鎖定，無法刪除或分解！', 'warn');
      return;
    }
    const expGain = DATA.getDecomposeExp(item);
    const stoneGain = Math.max(8, expGain * 2);
    state.inventory.splice(idx, 1);
    if (synthSourceId === itemId) synthSourceId = null;
    AUDIO.decompose();
    gainSpiritStones(stoneGain);
    showToast(`分解【${item.name}】，獲得 +${expGain} 經驗、+${stoneGain} 💎靈石！`, 'info');
    gainExp(expGain);
    renderBagModal();
  }

  function batchDecomposeCommon() {
    let totalExp = 0;
    let count = 0;
    state.inventory = state.inventory.filter((item) => {
      if (!item.locked && item.rarity === 'common') {
        totalExp += DATA.getDecomposeExp(item);
        count++;
        return false;
      }
      return true;
    });
    if (count === 0) {
      showToast('行囊中沒有可分解的普通裝備。', 'info');
      return;
    }
    const totalStones = count * 10;
    synthSourceId = null;
    AUDIO.decompose();
    gainSpiritStones(totalStones);
    showToast(`一鍵分解 ${count} 件普通裝備，共獲得 +${totalExp} 經驗、+${totalStones} 💎靈石！`, 'gold');
    gainExp(totalExp);
    renderBagModal();
  }

  function findItemAnywhere(itemId) {
    for (const slot of DATA.SLOT_KEYS) {
      if (state.equipped[slot] && state.equipped[slot].id === itemId) {
        return { item: state.equipped[slot], location: 'equipped', slot };
      }
    }
    const idx = state.inventory.findIndex((i) => i.id === itemId);
    if (idx !== -1) {
      return { item: state.inventory[idx], location: 'inventory', idx };
    }
    return null;
  }

  // 兩個同等級（同品階）裝備合成：加成 +2%
  function synthesizeItems(targetId, fodderId) {
    if (targetId === fodderId) return;
    const targetRef = findItemAnywhere(targetId);
    const fodderIdx = state.inventory.findIndex((i) => i.id === fodderId);
    if (!targetRef || fodderIdx === -1) return;

    const target = targetRef.item;
    const fodder = state.inventory[fodderIdx];
    if (fodder.locked) {
      showToast('鎖定的遺物無法作為合成材料消耗！', 'warn');
      return;
    }
    if (target.rarity !== fodder.rarity) {
      showToast('必須使用「同品階（同等級）」的兩件裝備才能合成！', 'warn');
      return;
    }

    target.bonus += 2;
    target.synthLevel = (target.synthLevel || 0) + 1;
    state.inventory.splice(fodderIdx, 1);
    synthSourceId = null;

    AUDIO.synth();
    markUnsaved();
    updateHUD();
    renderBagModal();
    showToast(`✨ 合成成功！【${target.name}】加成提升 +2%（現為 +${target.bonus}%）`, 'gold');
  }

  // --------------------------------------------------------------------------
  // 3D 特效（震波、刀光、靈氣劍芒、突破金柱）
  // --------------------------------------------------------------------------
  function spawnRingVfx(pos, startR, endR, colorHex, duration = 0.5, yOffset = 0.25) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.0, 36),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, pos.y + yOffset, pos.z);
    mesh.scale.setScalar(startR);
    scene.add(mesh);
    vfxList.push({
      mesh,
      type: 'ring',
      startR,
      endR,
      life: duration,
      maxLife: duration
    });
  }

  function spawnGoldenBreakthroughVfx(pos) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.5, 22, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd15c,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    pillar.position.set(pos.x, pos.y + 11, pos.z);
    scene.add(pillar);
    vfxList.push({ mesh: pillar, type: 'pillar', life: 1.25, maxLife: 1.25 });
    spawnRingVfx(pos, 0.8, 7.5, 0xffd15c, 0.75, 0.2);
  }

  function spawnSparkBurst(pos, colorHex, count = 12, speed = 7) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.16),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 })
      );
      m.position.set(pos.x, pos.y + 1.0, pos.z);
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.75);
      const vel = new THREE.Vector3(Math.cos(a) * spd, 2.5 + Math.random() * 4.5, Math.sin(a) * spd);
      scene.add(m);
      vfxList.push({ mesh: m, type: 'spark', vel, life: 0.45 + Math.random() * 0.25, maxLife: 0.65 });
    }
  }

  function spawnDashGhost(pos, rotY) {
    const ghost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.44, 1.55, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffd269,
        transparent: true,
        opacity: 0.36,
        depthWrite: false
      })
    );
    ghost.position.set(pos.x, pos.y + 0.9, pos.z);
    ghost.rotation.y = rotY;
    scene.add(ghost);
    vfxList.push({ mesh: ghost, type: 'ghost', life: 0.28, maxLife: 0.28 });
  }

  // 三道血紅／銀紅平行利爪斜斬特效（銳利雙層月牙爪痕斜劈而出，不再像浮空圓環！）
  function spawnClawMarkVfx(pos, rotY, scale = 1.0, colorHex = 0xff3b4d) {
    const g = new THREE.Group();
    const fwd = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));
    g.position.set(pos.x + fwd.x * (1.25 * scale), pos.y + 1.1 * Math.min(1.85, scale), pos.z + fwd.z * (1.25 * scale));
    g.rotation.y = rotY;
    g.rotation.z = -0.52;

    for (let i = -1; i <= 1; i++) {
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(0.88 * scale, 1.18 * scale, 18, 1, -Math.PI * 0.42, Math.PI * 0.84),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      outer.rotation.y = Math.PI / 2;
      outer.position.set(i * 0.34 * scale, i * 0.08 * scale, 0);
      g.add(outer);

      const core = new THREE.Mesh(
        new THREE.RingGeometry(0.98 * scale, 1.08 * scale, 18, 1, -Math.PI * 0.36, Math.PI * 0.72),
        new THREE.MeshBasicMaterial({
          color: 0xffeef0,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      core.rotation.y = Math.PI / 2;
      core.position.set(i * 0.34 * scale, i * 0.08 * scale, 0.02);
      g.add(core);
    }
    scene.add(g);
    vfxList.push({ mesh: g, type: 'claw', vel: fwd.multiplyScalar(7.5 * scale), life: 0.3, maxLife: 0.3 });
  }

  // 血狼神專屬普攻特效：【魔血月牙斬波】（巨型凹面朝向狼神的黑紅雙層血月弧刃橫掃而出！）
  function spawnDemonicBloodSlashVfx(pos, rotY, reach = 9.0) {
    const g = new THREE.Group();
    const fwd = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));
    g.position.set(pos.x + fwd.x * 2.1, pos.y + 2.05, pos.z + fwd.z * 2.1);
    g.rotation.y = rotY;
    g.rotation.z = -0.22;

    const rOut = Math.max(4.4, reach * 0.62);
    const rIn = rOut * 0.56;
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(rIn, rOut, 32, 1, -Math.PI * 0.92, Math.PI * 0.84),
      new THREE.MeshBasicMaterial({
        color: 0xff162e,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    outer.rotation.x = -Math.PI / 2;
    g.add(outer);

    const core = new THREE.Mesh(
      new THREE.RingGeometry(rOut * 0.78, rOut * 0.94, 32, 1, -Math.PI * 0.86, Math.PI * 0.72),
      new THREE.MeshBasicMaterial({
        color: 0xffd6dc,
        transparent: true,
        opacity: 0.98,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    core.rotation.x = -Math.PI / 2;
    core.position.y = 0.04;
    g.add(core);

    const darkEdge = new THREE.Mesh(
      new THREE.RingGeometry(rIn * 0.75, rIn * 1.05, 28, 1, -Math.PI * 0.88, Math.PI * 0.76),
      new THREE.MeshBasicMaterial({
        color: 0x3b0410,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    darkEdge.rotation.x = -Math.PI / 2;
    darkEdge.position.y = -0.04;
    g.add(darkEdge);

    scene.add(g);
    vfxList.push({
      mesh: g,
      type: 'blood_crescent',
      vel: fwd.multiplyScalar(14.5),
      life: 0.36,
      maxLife: 0.36
    });
  }

  function spawnWolfAfterimage(pos, rotY) {
    const ghost = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.2, 2.8),
      new THREE.MeshBasicMaterial({ color: 0x8f0d22, transparent: true, opacity: 0.52, depthWrite: false })
    );
    ghost.position.set(pos.x, pos.y + 1.4, pos.z);
    ghost.rotation.y = rotY;
    scene.add(ghost);
    vfxList.push({ mesh: ghost, type: 'ghost', life: 0.48, maxLife: 0.48 });
  }

  function spawnWolfBloodClawProjectile(originPos, dirVec, damage, speed = 29) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff2238,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    for (let i = -1; i <= 1; i++) {
      const slash = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 8, 22, Math.PI * 0.78), mat);
      slash.position.set(i * 0.52, 0, 0);
      slash.rotation.x = Math.PI / 2;
      slash.rotation.z = Math.PI / 2 - Math.PI * 0.39;
      g.add(slash);
    }
    g.rotation.y = Math.atan2(dirVec.x, dirVec.z);
    g.position.copy(originPos);
    scene.add(g);
    enemyProjectiles.push({
      mesh: g,
      pos: originPos.clone(),
      dir: dirVec.clone().normalize(),
      speed,
      damage,
      life: 1.5,
      hitPlayer: false,
      hitZombies: new Set()
    });
  }

  function spawnLootOrb(worldPos, item) {
    const meshData = window.Entities3D.createLootOrbMesh(item.rarity);
    const offsetAngle = Math.random() * Math.PI * 2;
    const ox = worldPos.x + Math.cos(offsetAngle) * 1.1;
    const oz = worldPos.z + Math.sin(offsetAngle) * 1.1;
    const oy = world.getHeightAt(ox, oz);
    meshData.root.position.set(ox, oy, oz);
    scene.add(meshData.root);
    lootOrbs.push({
      item,
      meshData,
      pos: new THREE.Vector3(ox, oy, oz),
      age: 0
    });
  }

  // --------------------------------------------------------------------------
  // 幫派小弟 / 村口小混混 / 黑風林山路惡狼生成與 AI
  // --------------------------------------------------------------------------
  function createMob(spawnCfg, enemyKey = 'gang_thug') {
    const cfg = DATA.ENEMIES[enemyKey] || DATA.ENEMIES.gang_thug;
    const meshData =
      enemyKey === 'mountain_wolf_ch2'
        ? window.Entities3D.createCh2WolfMesh()
        : enemyKey === 'mountain_wolf'
        ? window.Entities3D.createWolfMesh()
        : enemyKey === 'water_ghost'
        ? window.Entities3D.createWaterGhostMesh()
        : enemyKey === 'river_turtle'
        ? window.Entities3D.createRiverTurtleMesh()
        : enemyKey === 'waterman'
        ? window.Entities3D.createWatermanMesh()
        : enemyKey === 'qingyun_disciple' || enemyKey === 'qingyun_captain'
        ? window.Entities3D.createQingyunDiscipleMesh()
        : enemyKey === 'black_market_thug'
        ? window.Entities3D.createBlackMarketThugMesh()
        : enemyKey === 'street_punk'
        ? window.Entities3D.createStreetPunkMesh()
        : window.Entities3D.createGangThugMesh();
    const y = world.getHeightAt(spawnCfg.x, spawnCfg.z);
    meshData.root.position.set(spawnCfg.x, y, spawnCfg.z);
    if (enemyKey === 'qingyun_captain') meshData.root.scale.setScalar(1.14);
    scene.add(meshData.root);

    return {
      cfg,
      enemyKey,
      meshData,
      home: new THREE.Vector3(spawnCfg.x, y, spawnCfg.z),
      pos: new THREE.Vector3(spawnCfg.x, y, spawnCfg.z),
      rotY: Math.random() * Math.PI * 2,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      respawnTimer: 0,
      attackCd: 0.5,
      attackAnim: 0,
      hitFlash: 0,
      rootedTimer: 0,
      slowTimer: 0,
      blinkCd: 1.8 + Math.random() * 2.0,
      puddleCd: 2.0 + Math.random() * 2.5,
      diveTimer: 0,
      diveCd: 0,
      ramTimer: 0,
      ramDir: new THREE.Vector3(),
      beamWindup: 0,
      beamActive: 0,
      beamHitTick: 0,
      beamDir: new THREE.Vector3(0, 0, 1),
      beamMesh: null,
      isFlyingSword: false,
      flyAlt: 0,
      flyOrbitAngle: Math.random() * Math.PI * 2,
      swordQiCd: 2.4 + Math.random() * 1.4,
      isInnerPlazaSquad: Boolean(spawnCfg.isInnerPlazaSquad),
      squadPassive: Boolean(spawnCfg.squadPassive),
      hitsTakenSinceLeap: 0,
      leapTimer: 0,
      leapDur: 0.36,
      leapStart: new THREE.Vector3(spawnCfg.x, y, spawnCfg.z),
      leapTarget: new THREE.Vector3(spawnCfg.x, y, spawnCfg.z),
      patrolTarget: new THREE.Vector3(spawnCfg.x, y, spawnCfg.z),
      patrolWait: 1 + Math.random() * 3
    };
  }

  let innerPlazaBattleActive = false;

  function triggerInnerPlazaSquadAggro() {
    if (innerPlazaBattleActive || state.innerPlazaCleared) return;
    innerPlazaBattleActive = true;
    mobs.forEach((m) => {
      if (m.isInnerPlazaSquad) m.squadPassive = false;
    });
    AUDIO.bossCharge(true);
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.52);
    showToast('⚔️ 演武場開戰！青雲演武小隊長怒喝迎敵，20 名青雲弟子全體拔劍殺來！', 'warn');
  }

  function damageMob(mob, dmg, isCrit = false) {
    if (!mob.alive) return;
    if (mob.enemyKey === 'river_turtle' && (mob.diveTimer || 0) > 0) return;
    if (mob.isInnerPlazaSquad && !innerPlazaBattleActive && !state.innerPlazaCleared) {
      triggerInnerPlazaSquadAggro();
    }
    mob.hp -= dmg;
    mob.hitFlash = 0.16;
    AUDIO.hit(isCrit);
    spawnSparkBurst(mob.pos, isCrit ? 0xffd25a : 0xff7b47, isCrit ? 10 : 6, 5.5);
    addFloatingText(
      new THREE.Vector3(mob.pos.x, mob.pos.y + 2.35, mob.pos.z),
      `${dmg}`,
      isCrit ? '#ffd859' : '#fff5d6',
      isCrit ? 22 : 17
    );

    if ((mob.rootedTimer || 0) <= 0) {
      const pushDir = new THREE.Vector3().subVectors(mob.pos, player.pos).setY(0).normalize();
      mob.pos.addScaledVector(pushDir, 0.55);
      world.resolveCollision(mob.pos, 0.65);
    }

    if (mob.hp <= 0) {
      mob.hp = 0;
      mob.alive = false;
      mob.rootedTimer = 0;
      mob.leapTimer = 0;
      mob.beamWindup = 0;
      mob.beamActive = 0;
      if (mob.beamMesh) mob.beamMesh.visible = false;
      mob.isFlyingSword = false;
      mob.flyAlt = 0;
      mob.hitsTakenSinceLeap = 0;
      mob.respawnTimer = (mob.isInnerPlazaSquad && !state.innerPlazaCleared) ? 999999 : (mob.cfg.respawnTime || 14);
      mob.meshData.root.visible = false;
      if (mob.isInnerPlazaSquad && !state.innerPlazaCleared) {
        const remain = mobs.filter((x) => x.isInnerPlazaSquad && x.alive).length;
        if (remain <= 0) {
          state.innerPlazaCleared = true;
          innerPlazaBattleActive = false;
          mobs.forEach((x) => {
            if (x.isInnerPlazaSquad) {
              x.squadPassive = false;
              x.respawnTimer = 14 + Math.random() * 10;
            }
          });
          AUDIO.bossVictory();
          showToast('🏆 你已全殲青雲演武小隊長與 20 名青雲弟子！內門演武廣場已恢復正常刷怪頻率！', 'gold');
        }
      }
      state.thugsDefeated += 1;
      pushSoulFromEnemy(mob.cfg);

      spawnSparkBurst(mob.pos, 0xff5a36, 14, 6.5);
      spawnSparkBurst(mob.pos, 0x6ef7ff, 7, 5.0);
      addFloatingText(
        new THREE.Vector3(mob.pos.x, mob.pos.y + 2.85, mob.pos.z),
        `+1 ${mob.cfg.name}之魂`,
        '#72f7ff',
        15
      );
      gainExp(mob.cfg.exp, mob.cfg.name);
      gainSpiritStones(Math.max(12, mob.cfg.exp * 3), mob.pos);

      const drop = DATA.rollMobDrop();
      if (drop) {
        spawnLootOrb(mob.pos, drop);
      }
      return;
    }

    // 青雲宗外門弟子特性：血量被打至 30%（900 血）以下時，立刻召喚飛劍御劍飛上高空作戰！
    if (mob.enemyKey === 'qingyun_disciple' && mob.hp > 0 && !mob.isFlyingSword && mob.hp <= mob.maxHp * (mob.cfg.flyHpThreshold || 0.3)) {
      mob.isFlyingSword = true;
      mob.flyAlt = Math.max(mob.flyAlt || 0, 4.2);
      mob.pos.y = world.getHeightAt(mob.pos.x, mob.pos.z) + mob.flyAlt;
      mob.flyOrbitAngle = Math.atan2(mob.pos.z - player.pos.z, mob.pos.x - player.pos.x);
      AUDIO.swordFlight(true);
      spawnRingVfx(mob.pos, 0.5, 4.2, 0x52f7ff, 0.55, 0.2);
      addFloatingText(new THREE.Vector3(mob.pos.x, mob.pos.y + 2.8, mob.pos.z), '⚔️ 青雲御劍升空！', '#7efffa', 19);
      showToast('⚔️ 青雲弟子御劍升至高空！地面攻擊已打不到，請按 [F] 御劍升空迎戰或用【萬金飛刺】對空！', 'warn');
    }

    // 大河小烏龜特性：血量剩一半以下時潛入河底再游上來恢復 10%~20% 血量！
    if (mob.enemyKey === 'river_turtle' && mob.hp > 0 && mob.hp <= mob.maxHp * 0.5 && (mob.diveCd || 0) <= 0 && (mob.diveTimer || 0) <= 0) {
      mob.diveTimer = mob.cfg.diveDuration || 1.7;
      mob.diveCd = mob.cfg.diveCooldown || 20.0;
      mob.ramTimer = 0;
      AUDIO.waterSplash();
      spawnRingVfx(mob.pos, 0.8, 3.8, 0x4ef5ff, 0.55, 0.16);
      addFloatingText(new THREE.Vector3(mob.pos.x, mob.pos.y + 2.2, mob.pos.z), '🐢 潛入河底回血…', '#6bffea', 16);
      return;
    }

    // 黑風惡狼特性：被攻擊兩下後會靈敏跳開（若被【金・鐵陣】困住則無法跳開！）
    if ((mob.enemyKey === 'mountain_wolf' || mob.enemyKey === 'mountain_wolf_ch2') && (mob.rootedTimer || 0) <= 0) {
      mob.hitsTakenSinceLeap = (mob.hitsTakenSinceLeap || 0) + 1;
      if (mob.hitsTakenSinceLeap >= (mob.cfg.leapHitThreshold || 2) && mob.leapTimer <= 0) {
        mob.hitsTakenSinceLeap = 0;
        const away = new THREE.Vector3(mob.pos.x - player.pos.x, 0, mob.pos.z - player.pos.z);
        if (away.lengthSq() < 0.01) away.set(1, 0, 0);
        away.normalize();
        const sideAngle = (Math.random() < 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.4);
        const dirX = away.x * Math.cos(sideAngle) - away.z * Math.sin(sideAngle);
        const dirZ = away.x * Math.sin(sideAngle) + away.z * Math.cos(sideAngle);
        const leapDist = mob.cfg.leapDistance || 7.5;

        mob.leapTimer = mob.leapDur;
        mob.leapStart.copy(mob.pos);
        const zMinLeap = mob.enemyKey === 'mountain_wolf_ch2' ? -968 : -350;
        const zMaxLeap = mob.enemyKey === 'mountain_wolf_ch2' ? -866 : -248;
        mob.leapTarget.set(
          Math.max(world.WORLD_BOUNDS.minX + 4, Math.min(world.WORLD_BOUNDS.maxX - 4, mob.pos.x + dirX * leapDist)),
          0,
          Math.max(zMinLeap, Math.min(zMaxLeap, mob.pos.z + dirZ * leapDist))
        );
        mob.leapTarget.y = world.getHeightAt(mob.leapTarget.x, mob.leapTarget.z);
        AUDIO.dash();
        spawnRingVfx(mob.pos, 0.35, 2.2, 0xff5a66, 0.3, 0.15);
        addFloatingText(new THREE.Vector3(mob.pos.x, mob.pos.y + 2.5, mob.pos.z), '閃跳！', '#ff99a4', 15);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 第一隻 Boss：野狗幫幫主・刀疤劉（坐鎮北側「荒山古廟大殿」內部）
  // 血量 1200 | 裂地重斬(蓄力3s, 震動, 傷50) | 拖劍狂風斬(蓄力3s, 轉圈, 傷60)
  // --------------------------------------------------------------------------
  function initBoss() {
    const cfg = DATA.ENEMIES.boss_scar_liu;
    const meshData = window.Entities3D.createBossScarLiuMesh();
    const bx = world.HALL_BOUNDS.centerX;
    const bz = world.HALL_BOUNDS.centerZ - 4;
    const by = world.getHeightAt(bx, bz);
    meshData.root.position.set(bx, by, bz);
    scene.add(meshData.root);

    boss = {
      cfg,
      meshData,
      home: new THREE.Vector3(bx, by, bz),
      pos: new THREE.Vector3(bx, by, bz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'idle',
      stateTimer: 0,
      nextSkill: 'heavySlam',
      skillGapTimer: 1.5,
      hitFlash: 0,
      spinHitDealt: false,
      leapStart: new THREE.Vector3(bx, by, bz),
      leapTarget: new THREE.Vector3(bx, by, bz),
      respawnTimer: 0
    };

    // 建立世界空間「霸王大跳重壓」落點紅圈預警
    if (!bossLeapTelegraph) {
      const grp = new THREE.Group();
      grp.visible = false;
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(0.92, 1.0, 56),
        new THREE.MeshBasicMaterial({ color: 0xff2a1f, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
      );
      outer.rotation.x = -Math.PI / 2;
      const inner = new THREE.Mesh(
        new THREE.CircleGeometry(1.0, 56),
        new THREE.MeshBasicMaterial({ color: 0xff3b1a, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
      );
      inner.rotation.x = -Math.PI / 2;
      inner.scale.set(0.01, 0.01, 1);
      grp.add(outer, inner);
      scene.add(grp);
      bossLeapTelegraph = { group: grp, inner };
    }
  }

  function resetBossForFight() {
    if (!boss) return;
    boss.alive = true;
    boss.hp = boss.maxHp;
    boss.pos.copy(boss.home);
    boss.rotY = 0;
    boss.engaged = false;
    boss.state = 'idle';
    boss.stateTimer = 0;
    boss.skillGapTimer = 1.4;
    boss.meshData.root.visible = true;
    boss.meshData.root.position.copy(boss.home);
    boss.meshData.telegraphGroup.visible = false;
    if (bossLeapTelegraph) bossLeapTelegraph.group.visible = false;
    boss.meshData.spinVortex.material.opacity = 0;
    boss.meshData.bladeMat.emissiveIntensity = 0.08;
    updateBossHUD();
  }

  function damageBoss(dmg, isCrit = false) {
    if (!boss || !boss.alive) return;
    if (!boss.engaged) { boss.engaged = true; if (boss.state === 'idle') { boss.state = 'chase'; boss.skillGapTimer = Math.min(boss.skillGapTimer || 1.0, 0.9); } }
    boss.hp -= dmg;
    boss.hitFlash = 0.14;
    AUDIO.hit(true);
    spawnSparkBurst(
      new THREE.Vector3(boss.pos.x, boss.pos.y + 1.1, boss.pos.z),
      isCrit ? 0xffd25a : 0xff6238,
      isCrit ? 12 : 8,
      6.5
    );
    addFloatingText(
      new THREE.Vector3(boss.pos.x, boss.pos.y + 3.9, boss.pos.z),
      `${dmg}`,
      isCrit ? '#ffd859' : '#ffead1',
      isCrit ? 24 : 19
    );

    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.alive = false;
      boss.engaged = false;
      boss.meshData.telegraphGroup.visible = false;
      if (bossLeapTelegraph) bossLeapTelegraph.group.visible = false;
      boss.meshData.spinVortex.material.opacity = 0;
      startBossExecutionCutscene();
    }
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // Boss 死亡處決特效：刀疤劉跪地 -> 畫面瞬間化為紅白 -> 玩家當機立斷一劍斬成兩半！
  // --------------------------------------------------------------------------
  function startBossExecutionCutscene() {
    clearHeldInputs();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }

    bossExec.active = true;
    bossExec.timer = 0;
    bossExec.slashTriggered = false;
    boss.state = 'kneel';
    boss.stateTimer = 0;
    boss.pos.y = world.getHeightAt(boss.pos.x, boss.pos.z);

    // 讓玩家站在刀疤劉正前方 4.2m 起勢，斬殺後瞬穿至其背後 4.8m 處
    const toPlayer = new THREE.Vector3(player.pos.x - boss.pos.x, 0, player.pos.z - boss.pos.z);
    if (toPlayer.lengthSq() < 0.01) toPlayer.set(0, 0, 1);
    toPlayer.normalize();

    boss.rotY = Math.atan2(toPlayer.x, toPlayer.z);
    bossExec.playerStart.copy(player.pos);
    bossExec.playerStrike.set(
      boss.pos.x + toPlayer.x * 4.2,
      world.getHeightAt(boss.pos.x + toPlayer.x * 4.2, boss.pos.z + toPlayer.z * 4.2),
      boss.pos.z + toPlayer.z * 4.2
    );
    bossExec.playerEnd.set(
      boss.pos.x - toPlayer.x * 5.0,
      world.getHeightAt(boss.pos.x - toPlayer.x * 5.0, boss.pos.z - toPlayer.z * 5.0),
      boss.pos.z - toPlayer.z * 5.0
    );

    const cinema = document.getElementById('cinema-overlay');
    const sub = document.getElementById('cinema-subtitle');
    if (cinema) cinema.classList.remove('hidden');
    if (sub) sub.textContent = '刀疤劉重創跪地——你目露寒芒，當機立斷提劍逼近……';
    AUDIO.bossCharge(false);
  }

  function updateBossExecutionCutscene(dt, elapsed) {
    bossExec.timer += dt;
    const t = bossExec.timer;
    const mdBoss = boss.meshData;
    const mdPlayer = player.meshData;
    const rootEl = document.getElementById('game-root');
    const slashFx = document.getElementById('execution-slash-overlay');
    const sub = document.getElementById('cinema-subtitle');

    if (t < 1.05) {
      // 第一段（0 ~ 1.05s）：刀疤劉雙膝重跪喘息，玩家踏步逼近蓄勢
      const p = Math.min(1, t / 0.85);
      player.pos.lerpVectors(bossExec.playerStart, bossExec.playerStrike, 1 - Math.pow(1 - p, 2));
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
      player.rotY = Math.atan2(boss.pos.x - player.pos.x, boss.pos.z - player.pos.z);

      mdBoss.root.position.copy(boss.pos);
      mdBoss.root.rotation.y = boss.rotY;
      window.Entities3D.animateBoss(mdBoss, { state: 'kneel', moving: false, chargePct: 0, execPct: 0 }, dt, elapsed);

      mdPlayer.root.position.copy(player.pos);
      mdPlayer.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        mdPlayer,
        { moving: p < 0.9, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: null },
        dt,
        elapsed
      );

      // 電影側面低角度特寫運鏡
      const sideX = Math.cos(boss.rotY);
      const sideZ = -Math.sin(boss.rotY);
      const camPos = new THREE.Vector3(
        boss.pos.x + sideX * 7.8 + Math.sin(boss.rotY) * 2.2,
        boss.pos.y + 2.35,
        boss.pos.z + sideZ * 7.8 + Math.cos(boss.rotY) * 2.2
      );
      camera.position.lerp(camPos, Math.min(1, dt * 6));
      camera.lookAt(boss.pos.x, boss.pos.y + 1.4, boss.pos.z);
    } else if (t < 2.25) {
      // 第二段（1.05 ~ 2.25s）：畫面瞬間化為紅白！玩家一劍瞬斬將刀疤劉劈成兩半！
      if (!bossExec.slashTriggered) {
        bossExec.slashTriggered = true;
        boss.state = 'split';
        if (rootEl) rootEl.classList.add('red-white-impact');
        if (slashFx) {
          slashFx.classList.remove('hidden');
          slashFx.classList.remove('trigger');
          void slashFx.offsetWidth;
          slashFx.classList.add('trigger');
        }
        if (sub) sub.textContent = '「青石鎮的血債——拿命來償！」　一劍兩斷！';
        AUDIO.executionSlash();
        camCtrl.shakeIntensity = 0.95;
        spawnRingVfx(boss.pos, 0.8, 12.5, 0xff2222, 0.85, 1.1);
        spawnSparkBurst(new THREE.Vector3(boss.pos.x, boss.pos.y + 1.2, boss.pos.z), 0xff2b2b, 34, 11);
        spawnSparkBurst(new THREE.Vector3(boss.pos.x, boss.pos.y + 1.2, boss.pos.z), 0xffffff, 18, 9);
      }

      const sp = Math.min(1, (t - 1.05) / 1.1);
      // 玩家瞬身穿越至刀疤劉背後定格收劍
      const dashP = Math.min(1, (t - 1.05) / 0.16);
      player.pos.lerpVectors(bossExec.playerStrike, bossExec.playerEnd, dashP);
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
      mdPlayer.root.position.copy(player.pos);
      mdPlayer.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        mdPlayer,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: 'slash' },
        dt,
        elapsed
      );

      // 刀疤劉身軀從腰際緩緩滑裂成兩半倒下！
      window.Entities3D.animateBoss(mdBoss, { state: 'split', moving: false, chargePct: 0, execPct: sp }, dt, elapsed);

      // 戲劇性拉遠鏡頭見證兩斷瞬間
      const sideX = Math.cos(boss.rotY);
      const sideZ = -Math.sin(boss.rotY);
      const camPos = new THREE.Vector3(
        boss.pos.x + sideX * (8.5 + sp * 3.5),
        boss.pos.y + 2.9 + sp * 0.8,
        boss.pos.z + sideZ * (8.5 + sp * 3.5)
      );
      if (camCtrl.shakeIntensity > 0.01) {
        camPos.x += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.1;
        camPos.y += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.1;
        camCtrl.shakeIntensity = Math.max(0, camCtrl.shakeIntensity - dt * 2.2);
      }
      camera.position.lerp(camPos, Math.min(1, dt * 8));
      camera.lookAt(boss.pos.x, boss.pos.y + 1.25, boss.pos.z);
    } else if (t < 2.95) {
      // 第三段（2.25 ~ 2.95s）：褪去紅白濾鏡、歸還色彩、刀疤劉化作飛灰
      if (rootEl) rootEl.classList.remove('red-white-impact');
      if (slashFx) slashFx.classList.add('hidden');
      window.Entities3D.animateBoss(mdBoss, { state: 'split', moving: false, chargePct: 0, execPct: 1 }, dt, elapsed);
      window.Entities3D.animatePlayer(
        mdPlayer,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: null },
        dt,
        elapsed
      );
      updateCamera(dt);
    } else {
      // 處決演出結束：隱藏 Boss；若尚未打破第一道枷鎖，無縫銜接「打破第一道枷鎖・金光直衝雲霄」動畫！
      bossExec.active = false;
      if (rootEl) rootEl.classList.remove('red-white-impact');
      if (slashFx) slashFx.classList.add('hidden');

      mdBoss.root.visible = false;
      boss.respawnTimer = 25;

      if (!state.firstShackleBroken) {
        startFirstShackleBreakCutscene(() => {
          if (!state.rearWallBroken) {
            startRearWallPunchCutscene(() => onBossDefeated(true));
          } else {
            onBossDefeated(true);
          }
        });
      } else if (!state.rearWallBroken) {
        startRearWallPunchCutscene(() => onBossDefeated(false));
      } else {
        const cinema = document.getElementById('cinema-overlay');
        if (cinema) cinema.classList.add('hidden');
        onBossDefeated(false);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 打破第一道枷鎖 3D 史詩動畫：鎖鏈崩裂 + 恐怖金色能量直衝雲霄！
  // --------------------------------------------------------------------------
  function cleanupShackleAnimMeshes() {
    if (shackleAnim.group) {
      scene.remove(shackleAnim.group);
      shackleAnim.group = null;
    }
    shackleAnim.chains = [];
    shackleAnim.outerBeam = null;
    shackleAnim.innerBeam = null;
    shackleAnim.spiralRings = [];
  }

  function startFirstShackleBreakCutscene(onDone) {
    startShackleBreakCutscene('first', onDone);
  }

  function startShackleBreakCutscene(mode = 'first', onDone) {
    clearHeldInputs();
    closeModals();
    cleanupShackleAnimMeshes();

    const isArrayElderDouble = mode === 'array_elder_double';
    const isZhaoDouble = mode === 'zhao_double';
    const isIronPalmDouble = mode === 'iron_palm_double';
    const isWidowDouble = mode === 'widow_double';
    const isGhostDouble = mode === 'ghost_double';
    const isWolfDouble = mode === 'wolf_double';
    const isDouble = mode === 'corpse_double' || isWolfDouble || isGhostDouble || isWidowDouble || isIronPalmDouble || isZhaoDouble || isArrayElderDouble;
    shackleAnim.active = true;
    shackleAnim.mode = mode;
    shackleAnim.timer = 0;
    shackleAnim.erupted = false;
    shackleAnim.onComplete = onDone || null;

    const grp = new THREE.Group();
    grp.position.copy(player.pos);
    scene.add(grp);
    shackleAnim.group = grp;

    // 纏繞在玩家周身的古老金色枷鎖環（雙鎖齊崩時顯示 6 道雙重金青鎖鏈！）
    const chainMat = new THREE.MeshStandardMaterial({
      color: 0xffd25c,
      emissive: isDouble ? 0xff981a : 0xffa81a,
      emissiveIntensity: isDouble ? 1.45 : 1.2,
      metalness: 0.85,
      roughness: 0.2
    });
    const chainCount = isDouble ? 6 : 3;
    for (let i = 0; i < chainCount; i++) {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(1.1 + i * 0.14, 0.075, 10, 32), chainMat);
      torus.position.y = 1.15 + (i % 2) * 0.28;
      torus.rotation.set(i * 0.85, i * 0.72, i * 0.55);
      grp.add(torus);
      shackleAnim.chains.push(torus);
    }

    // 直貫天際的恐怖金色能量光柱（雙鎖齊崩時更粗壯耀眼！）
    const beamRadiusTop = isDouble ? 5.2 : 3.4;
    const beamRadiusBot = isDouble ? 6.4 : 4.4;
    const outerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(beamRadiusTop, beamRadiusBot, 240, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: isDouble ? 0xffd24c : 0xffc438,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    outerBeam.position.y = 120;
    outerBeam.visible = false;
    grp.add(outerBeam);
    shackleAnim.outerBeam = outerBeam;

    const innerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(isDouble ? 2.2 : 1.45, isDouble ? 2.8 : 1.85, 240, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfff8d6,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    innerBeam.position.y = 120;
    innerBeam.visible = false;
    grp.add(innerBeam);
    shackleAnim.innerBeam = innerBeam;

    for (let i = 0; i < (isDouble ? 8 : 6); i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.8 + i * 0.45, 0.2, 8, 32),
        new THREE.MeshBasicMaterial({ color: isDouble && i % 2 === 1 ? 0x72f7ff : 0xffe27a, transparent: true, opacity: 0, depthWrite: false })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = i * 4;
      ring.visible = false;
      grp.add(ring);
      shackleAnim.spiralRings.push(ring);
    }

    const cinema = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const sub = document.getElementById('cinema-subtitle');
    const titleEl = document.getElementById('shackle-break-title');
    if (cinema) cinema.classList.remove('hidden');
    if (topBar) {
      topBar.textContent = isZhaoDouble
        ? '✦ 十 三 鎖 破 ・ 水 系 神 通 ・ 水 線 大 成 ✦'
        : isIronPalmDouble
        ? '✦ 十 一 鎖 破 ・ 大 金 塊 大 成 ＆ 如 來 佛 掌 ✦'
        : isWidowDouble
        ? '✦ 九 鎖 圓 滿 ・ 金 之 最 終 招 式 ✦'
        : isGhostDouble
        ? '✦ 雙 鎖 連 破 ・ 鐵 陣 大 成 ✦'
        : isWolfDouble
        ? '✦ 雙 鎖 再 崩 ・ 金 鐵 陣 覺 醒 ✦'
        : isDouble
        ? '✦ 雙 鎖 齊 崩 ・ 連 破 兩 道 枷 鎖 ✦'
        : '✦ 第 壹 道 枷 鎖 ・ 碎 裂 ✦';
    }
    if (titleEl) {
      titleEl.textContent = isZhaoDouble
        ? '連 破 兩 道 ・ 水 線 大 成'
        : isIronPalmDouble
        ? '連 破 兩 道 ・ 大 金 塊 大 成'
        : isWidowDouble
        ? '連 破 兩 道 ・ 金 之 大 金 塊'
        : isGhostDouble
        ? '連 破 兩 道 ・ 鐵 陣 大 成'
        : isWolfDouble
        ? '連 破 兩 道 枷 鎖 ・ 金 鐵 陣'
        : isDouble
        ? '連 破 兩 道 枷 鎖 ・ 飛 刺 大 成'
        : '第 壹 道 枷 鎖 ・ 破';
    }
    if (sub) {
      sub.textContent = isZhaoDouble
        ? '青雲長老趙無極伏誅！體內第十二、第十三道枷鎖轟然碎裂，水行靈氣貫通周天——【水線】正式晉升大成！'
        : isIronPalmDouble
        ? '漕幫大當家伏誅，體內第十、第十一道枷鎖轟然崩斷！金塊神威登峰造極！'
        : isWidowDouble
        ? '毒寡婦伏誅，體內第八、第九道禁忌枷鎖轟然崩斷——金之大道徹底圓滿！'
        : isGhostDouble
        ? '千面鬼伏誅，體內第七道枷鎖轟然崩斷！玄鐵神威躍升大成，同時奪得【黑毒粉】！'
        : isWolfDouble
        ? '血狼王化作齏粉，體內又兩道金色禁制轟然震顫——更浩瀚的金系神通正在覺醒！'
        : isDouble
        ? '腐屍道人伏誅，體內兩道更深沉的禁忌枷鎖同時劇震哀鳴……萬道金光奔湧而出！'
        : '體內沉睡的禁忌金光驟然沸騰……彷彿有一道無形的古老枷鎖正在劇烈龜裂！';
    }
    AUDIO.bossCharge(true);
  }

  function updateFirstShackleBreakCutscene(dt, elapsed) {
    shackleAnim.timer += dt;
    const t = shackleAnim.timer;
    const sub = document.getElementById('cinema-subtitle');
    const flashEl = document.getElementById('shackle-break-overlay');

    shackleAnim.group.position.copy(player.pos);
    window.Entities3D.animatePlayer(
      player.meshData,
      {
        moving: false,
        speedRatio: 1,
        attackTimer: 0,
        comboStep: 0,
        dashTimer: 0,
        castingTimer: 0.3,
        swordFlight: false,
        flipTimer: 0,
        execPose: null
      },
      dt,
      elapsed
    );

    if (t < 0.85) {
      // 第一段（0 ~ 0.85s）：三道金色枷鎖環高速劇震、火花四濺
      const p = t / 0.85;
      shackleAnim.chains.forEach((ch, idx) => {
        ch.rotation.x += dt * (4 + p * 12);
        ch.rotation.y += dt * (3 + p * 10) * (idx % 2 === 0 ? 1 : -1);
        const jitter = 1 + Math.sin(elapsed * 55 + idx) * 0.08 * p;
        ch.scale.setScalar(jitter);
      });
      if (Math.random() < 0.45) {
        spawnSparkBurst(new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z), 0xffd25c, 2, 5.5);
      }
      const angle = player.rotY + 0.5 + t * 1.4;
      const camPos = new THREE.Vector3(
        player.pos.x + Math.sin(angle) * 6.8,
        player.pos.y + 2.2,
        player.pos.z + Math.cos(angle) * 6.8
      );
      camera.position.lerp(camPos, Math.min(1, dt * 8));
      camera.lookAt(player.pos.x, player.pos.y + 1.4, player.pos.z);
    } else if (t < 2.75) {
      // 第二段（0.85 ~ 2.75s）：轟然破鎖！一道恐怖金色能量光柱直衝雲霄！
      if (!shackleAnim.erupted) {
        shackleAnim.erupted = true;
        shackleAnim.chains.forEach((ch) => (ch.visible = false));
        shackleAnim.outerBeam.visible = true;
        shackleAnim.innerBeam.visible = true;
        shackleAnim.spiralRings.forEach((r) => (r.visible = true));

        // 永久套用枷鎖打破加成（1/3/5/7/9/11 道，每道全屬性 +20%！）
        const isArrayElderDouble = shackleAnim.mode === 'array_elder_double';
        const isZhaoDouble = shackleAnim.mode === 'zhao_double';
        const isIronPalmDouble = shackleAnim.mode === 'iron_palm_double';
        const isWidowDouble = shackleAnim.mode === 'widow_double';
        const isGhostDouble = shackleAnim.mode === 'ghost_double';
        const isWolfDouble = shackleAnim.mode === 'wolf_double';
        const isDouble = shackleAnim.mode === 'corpse_double' || isWolfDouble || isGhostDouble || isWidowDouble || isIronPalmDouble || isZhaoDouble || isArrayElderDouble;
        state.firstShackleBroken = true;
        state.metalAbilityUnlocked = true;
        unlockAbility('metal_spikes', true);

        if (isArrayElderDouble) {
          state.arrayElderShacklesBroken = true;
          state.shacklesBrokenCount = Math.max((state.shacklesBrokenCount || 0) + 2, 15);
          state.vastOceanUnlocked = true;
          state.panguGiantAxeUnlocked = true;
          unlockAbility('vast_ocean', true);
          unlockAbility('pangu_giant_axe', true);
          if (!state.hasPanguAxe) {
            state.hasPanguAxe = true;
            const axeItem = DATA.createPanguHeavenAxe();
            addItemToInventory(axeItem, false);
            state.equipped.weapon = axeItem;
            syncPlayerEquipmentVisuals();
          }
        } else if (isZhaoDouble) {
          state.zhaoShacklesBroken = true;
          state.shacklesBrokenCount = Math.max((state.shacklesBrokenCount || 0) + 2, 13);
          state.waterElementUnlocked = true;
          state.waterBeamUnlocked = true;
          state.waterBeamMastered = true;
          unlockAbility('water_beam', true);
          if (!state._hiddenShackles.unlockedElements.includes('water')) {
            state._hiddenShackles.unlockedElements.push('water');
          }
        } else if (isIronPalmDouble) {
          state.ironPalmShacklesBroken = true;
          state.widowShacklesBroken = true;
          state.shacklesBrokenCount = Math.max(state.shacklesBrokenCount || 0, 11);
          state.goldBlockUnlocked = true;
          state.goldBlockMastered = true;
          state.buddhaPalmUnlocked = true;
          unlockAbility('giant_gold_block', true);
          unlockAbility('buddha_palm', true);
          if (!state.hasFanjiangSword) {
            state.hasFanjiangSword = true;
            addItemToInventory(DATA.createFanjiangLegendarySword(), false);
          }
        } else if (isWidowDouble) {
          state.widowShacklesBroken = true;
          state.shacklesBrokenCount = Math.max(state.shacklesBrokenCount || 0, 9);
          state.goldBlockUnlocked = true;
          unlockAbility('giant_gold_block', true);
        } else if (isGhostDouble) {
          state.ghostShacklesBroken = true;
          state.shacklesBrokenCount = Math.max(state.shacklesBrokenCount || 0, 7);
          state.ironPrisonUnlocked = true;
          state.ironPrisonMastered = true;
          state.blackPoisonUnlocked = true;
          unlockAbility('metal_iron_prison', true);
          unlockAbility('black_poison_powder', true);
        } else if (isWolfDouble) {
          state.wolfShacklesBroken = true;
          state.shacklesBrokenCount = Math.max(state.shacklesBrokenCount || 0, 5);
          state.ironPrisonUnlocked = true;
          unlockAbility('metal_iron_prison', true);
        } else if (isDouble) {
          state.corpseShacklesBroken = true;
          state.shacklesBrokenCount = Math.max(state.shacklesBrokenCount || 0, 3);
          state.metalAbilityMastered = true;
          state.zombieSummonUnlocked = true;
          unlockAbility('summon_zombie', true);
        } else {
          state.shacklesBrokenCount = Math.max(state.shacklesBrokenCount || 0, 1);
        }

        state._hiddenShackles.unlockedCount = Math.max(state._hiddenShackles.unlockedCount, state.shacklesBrokenCount);
        if (!state._hiddenShackles.unlockedElements.includes('metal')) {
          state._hiddenShackles.unlockedElements.push('metal');
        }
        const newStats = getComputedStats();
        player.hp = newStats.maxHp;
        player.energy = newStats.maxEnergy;
        markUnsaved();
        updateHUD();

        AUDIO.shackleBreak();
        camCtrl.shakeIntensity = isDouble ? 1.45 : 1.15;
        if (flashEl) {
          flashEl.classList.remove('hidden');
          flashEl.classList.remove('trigger');
          void flashEl.offsetWidth;
          flashEl.classList.add('trigger');
        }
        if (sub) {
          sub.textContent = isIronPalmDouble
            ? '轟隆隆——！！連破兩道枷鎖（共破 11 道 · 全屬性 +220%）！【金・大金塊】達大成（9 倍傷害 · 9 倍體積）並獲得傳說劍【翻江鎮雲劍】＆【如來佛掌】！'
            : isWidowDouble
            ? '轟隆隆——！！連破兩道枷鎖（共破 9 道 · 全屬性 +180%）！覺醒金之最終招式【金・大金塊】（長按蓄力越久越大顆 · 最高 6 倍基礎傷害）！'
            : isGhostDouble
            ? '轟隆隆——！！再次解開兩道枷鎖（共破 7 道 · 全屬性 +140%）！【金・鐵陣】達大成（最多關 3 個 · 5 秒）並獲得【黑毒粉】！'
            : isWolfDouble
            ? '轟隆隆——！！再次解開兩道枷鎖（共破 5 道 · 全屬性 +100%）！覺醒金系神通【金・鐵陣】（耗 100 能量困敵 3 秒）！'
            : isDouble
            ? '轟隆隆——！！再次解開兩道枷鎖（共破 3 道 · 全屬性 +60%）！【萬金飛刺】達大成 25 塊 · 習得【召喚殭屍】！'
            : '轟——！！第一道枷鎖崩斷，恐怖金光直貫雲霄！全屬性永久 +20% · 覺醒【初開・金】神通！';
        }
        spawnRingVfx(player.pos, 1.0, isDouble ? 28.0 : 22.0, 0xffd24c, 1.15, 0.25);
        spawnRingVfx(player.pos, 0.8, isDouble ? 20.0 : 15.0, isGhostDouble ? 0xc25eff : isWolfDouble ? 0xff7b42 : isDouble ? 0x72f7ff : 0xfff5c2, 0.9, 0.5);
        spawnSparkBurst(new THREE.Vector3(player.pos.x, player.pos.y + 1.6, player.pos.z), 0xffd452, isDouble ? 58 : 42, 15);
      }

      const ep = (t - 0.85) / 1.9;
      const pulse = 1 + Math.sin(elapsed * 32) * 0.08;
      const fade = ep > 0.72 ? Math.max(0, 1 - (ep - 0.72) / 0.28) : 1;

      shackleAnim.outerBeam.scale.set(pulse * (0.85 + ep * 0.35), 1, pulse * (0.85 + ep * 0.35));
      shackleAnim.outerBeam.material.opacity = 0.76 * fade;
      shackleAnim.innerBeam.scale.set(pulse, 1, pulse);
      shackleAnim.innerBeam.material.opacity = 0.94 * fade;

      shackleAnim.spiralRings.forEach((ring, i) => {
        ring.position.y = ((ep * 48 + i * 7.5) % 45) + 0.5;
        const s = 1 + Math.sin(elapsed * 12 + i) * 0.16;
        ring.scale.set(s, s, 1);
        ring.material.opacity = 0.72 * fade;
      });

      // 攝影機仰角拉遠望向直衝雲霄的恐怖金光巨柱！
      const camPos = new THREE.Vector3(
        player.pos.x + Math.sin(player.rotY + 0.4) * (12 + ep * 12),
        player.pos.y + 2.4 + ep * 4.5,
        player.pos.z + Math.cos(player.rotY + 0.4) * (12 + ep * 12)
      );
      if (camCtrl.shakeIntensity > 0.01) {
        camPos.x += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.2;
        camPos.y += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.2;
        camCtrl.shakeIntensity = Math.max(0, camCtrl.shakeIntensity - dt * 1.4);
      }
      camera.position.lerp(camPos, Math.min(1, dt * 6));
      camera.lookAt(player.pos.x, player.pos.y + 5.5 + ep * 14, player.pos.z);
    } else {
      // 動畫結束，清理特效並回呼領獎
      shackleAnim.active = false;
      cleanupShackleAnimMeshes();
      if (flashEl) flashEl.classList.add('hidden');
      const cinema = document.getElementById('cinema-overlay');
      const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
      if (cinema) cinema.classList.add('hidden');
      if (topBar) topBar.textContent = '✦ 決 殺 處 決 ✦';

      const cb = shackleAnim.onComplete;
      shackleAnim.onComplete = null;
      if (typeof cb === 'function') cb();
    }
  }

  // --------------------------------------------------------------------------
  // 擊敗刀疤劉後過場：一拳打穿大殿後牆，開闢通往新地圖「荒村村口・亂葬崗」入口！
  // --------------------------------------------------------------------------
  function startRearWallPunchCutscene(onDone) {
    clearHeldInputs();
    closeModals();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }

    const hb = world.HALL_BOUNDS;
    const wallZ = hb.centerZ - hb.halfD; // z = -124
    wallPunchAnim.active = true;
    wallPunchAnim.timer = 0;
    wallPunchAnim.smashed = false;
    wallPunchAnim.startPos.copy(player.pos);
    wallPunchAnim.strikePos.set(hb.centerX, world.getHeightAt(hb.centerX, wallZ + 4.4), wallZ + 4.4);
    wallPunchAnim.onComplete = onDone || null;

    const cinema = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const sub = document.getElementById('cinema-subtitle');
    if (cinema) cinema.classList.remove('hidden');
    if (topBar) topBar.textContent = '✦ 破 壁 開 道 ・ 新 境 啟 程 ✦';
    if (sub) sub.textContent = '體內沸騰的金光尚未散去——你凝拳疾奔大殿後牆，一拳蓄勢轟出！';
    AUDIO.dash();
  }

  function updateRearWallPunchCutscene(dt, elapsed) {
    wallPunchAnim.timer += dt;
    const t = wallPunchAnim.timer;
    const hb = world.HALL_BOUNDS;
    const wallZ = hb.centerZ - hb.halfD;
    const sub = document.getElementById('cinema-subtitle');

    if (t < 0.85) {
      // 第一段（0 ~ 0.85s）：玩家疾奔至大殿北側後牆前蓄力握拳
      const p = Math.min(1, t / 0.82);
      player.pos.lerpVectors(wallPunchAnim.startPos, wallPunchAnim.strikePos, 1 - Math.pow(1 - p, 2));
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
      player.rotY = Math.PI; // 面朝正北後牆

      player.meshData.root.position.copy(player.pos);
      player.meshData.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        player.meshData,
        { moving: p < 0.92, speedRatio: 1.4, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: p > 0.72 ? 0.3 : 0, swordFlight: false, flipTimer: 0, execPose: null },
        dt,
        elapsed
      );

      const camPos = new THREE.Vector3(player.pos.x + 6.8, player.pos.y + 3.2, player.pos.z + 7.4);
      camera.position.lerp(camPos, Math.min(1, dt * 7));
      camera.lookAt(hb.centerX, player.pos.y + 2.6, wallZ);
    } else if (t < 2.45) {
      // 第二段（0.85 ~ 2.45s）：轟然一拳打穿大殿後牆！碎石飛濺露出「荒村村口・亂葬崗」！
      if (!wallPunchAnim.smashed) {
        wallPunchAnim.smashed = true;
        state.rearWallBroken = true;
        if (world && world.setRearWallBroken) world.setRearWallBroken(true);
        markUnsaved();

        AUDIO.wallSmash();
        camCtrl.shakeIntensity = 1.25;
        const impactPos = new THREE.Vector3(hb.centerX, player.pos.y + 1.5, wallZ);
        spawnRingVfx(impactPos, 1.0, 14.5, 0xffd25c, 0.85, 0.5);
        spawnRingVfx(impactPos, 0.6, 10.0, 0x9effc2, 0.72, 1.2);
        spawnSparkBurst(impactPos, 0x8f8a82, 34, 13.5);
        spawnSparkBurst(impactPos, 0xffd452, 24, 11.5);

        if (sub) {
          sub.textContent = '轟隆——！！你一拳打穿大殿後牆！牆外通往【荒村村口・亂葬崗】的幽暗新路赫然敞開！';
        }
      }

      const sp = Math.min(1, (t - 0.85) / 1.6);
      player.pos.z = wallPunchAnim.strikePos.z - Math.min(1.6, sp * 3.2);
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
      player.rotY = Math.PI;
      player.meshData.root.position.copy(player.pos);
      player.meshData.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        player.meshData,
        { moving: false, speedRatio: 1, attackTimer: sp < 0.25 ? 0.22 : 0, comboStep: 0, dashTimer: 0, castingTimer: sp < 0.35 ? 0.3 : 0, swordFlight: false, flipTimer: 0, execPose: sp < 0.4 ? 'slash' : null },
        dt,
        elapsed
      );

      // 鏡頭穿過破口望向遠方幽暗的荒村村口與亂葬崗
      const camPos = new THREE.Vector3(hb.centerX + 4.5 * (1 - sp), player.pos.y + 3.6 + sp * 2.4, wallZ + 11.5 - sp * 4.5);
      if (camCtrl.shakeIntensity > 0.01) {
        camPos.x += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.2;
        camPos.y += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.2;
        camCtrl.shakeIntensity = Math.max(0, camCtrl.shakeIntensity - dt * 1.8);
      }
      camera.position.lerp(camPos, Math.min(1, dt * 6));
      camera.lookAt(hb.centerX, player.pos.y + 1.8, wallZ - 36);
    } else {
      wallPunchAnim.active = false;
      const cinema = document.getElementById('cinema-overlay');
      const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
      if (cinema) cinema.classList.add('hidden');
      if (topBar) topBar.textContent = '✦ 決 殺 處 決 ✦';
      showToast('🧱 已一拳轟穿大殿後牆！從北方破口走出即可踏入新地圖【荒村村口・亂葬崗】！', 'gold');

      const cb = wallPunchAnim.onComplete;
      wallPunchAnim.onComplete = null;
      if (typeof cb === 'function') cb();
    }
  }

  // --------------------------------------------------------------------------
  // 新地圖精英 Boss：腐屍道人（亂葬崗與村口遊蕩，3000 HP）
  // 能力：死屍（地底爬起 3 隻 100HP/20傷死屍）| 迂腐死屍（迷昏臭氣 5/s + 畫面搖晃）
  //      組合拳（右勾/左勾/上勾 各 30 傷）| 後撤跳（被玩家攻擊超過 5 下即後空翻撤離）
  // --------------------------------------------------------------------------
  function initCorpseDaoist() {
    const cfg = DATA.ENEMIES.boss_corpse_daoist;
    const meshData = window.Entities3D.createCorpseDaoistMesh();
    const cx = world.BURIAL_CENTER.x;
    const cz = world.BURIAL_CENTER.z + 16; // 預設在亂葬崗與村口之間遊蕩
    const cy = world.getHeightAt(cx, cz);
    meshData.root.position.set(cx, cy, cz);
    scene.add(meshData.root);

    corpseDaoist = {
      cfg,
      meshData,
      home: new THREE.Vector3(cx, cy, cz),
      pos: new THREE.Vector3(cx, cy, cz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'wander',
      stateTimer: 0,
      skillGapTimer: 1.4,
      nextSkillIdx: 0,
      hitsTakenSinceRetreat: 0,
      hitFlash: 0,
      punchStage: 0,
      punchHitDealt: false,
      retreatStart: new THREE.Vector3(cx, cy, cz),
      retreatTarget: new THREE.Vector3(cx, cy, cz),
      wanderTarget: new THREE.Vector3(cx, cy, cz),
      wanderWait: 1.5,
      respawnTimer: 0
    };
  }

  function clearCorpseDaoistSummons() {
    for (let i = summonedCorpses.length - 1; i >= 0; i--) {
      scene.remove(summonedCorpses[i].meshData.root);
    }
    summonedCorpses.length = 0;

    for (let i = toxicClouds.length - 1; i >= 0; i--) {
      scene.remove(toxicClouds[i].group);
    }
    toxicClouds.length = 0;
  }

  function resetCorpseDaoist() {
    clearCorpseDaoistSummons();
    if (!corpseDaoist) return;
    corpseDaoist.alive = true;
    corpseDaoist.hp = corpseDaoist.maxHp;
    corpseDaoist.pos.copy(corpseDaoist.home);
    corpseDaoist.rotY = 0;
    corpseDaoist.engaged = false;
    corpseDaoist.state = 'wander';
    corpseDaoist.stateTimer = 0;
    corpseDaoist.skillGapTimer = 1.4;
    corpseDaoist.hitsTakenSinceRetreat = 0;
    corpseDaoist.punchStage = 0;
    corpseDaoist.meshData.root.visible = true;
    corpseDaoist.meshData.root.position.copy(corpseDaoist.home);
    updateBossHUD();
  }

  function spawnRisenCorpsesAround(centerPos) {
    const cfg = DATA.ENEMIES.risen_corpse;
    AUDIO.corpseRise();
    // 最多同時存在 6 隻召喚死屍，避免畫面上過多屍群
    while (summonedCorpses.length > 3) {
      const old = summonedCorpses.shift();
      scene.remove(old.meshData.root);
    }

    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 3.2 + Math.random() * 2.2;
      const sx = Math.max(-58, Math.min(58, centerPos.x + Math.cos(angle) * dist));
      const sz = Math.max(-256, Math.min(-140, centerPos.z + Math.sin(angle) * dist));
      const sy = world.getHeightAt(sx, sz);

      const meshData = window.Entities3D.createRisenCorpseMesh();
      meshData.root.position.set(sx, sy, sz);
      scene.add(meshData.root);

      const pos = new THREE.Vector3(sx, sy, sz);
      spawnRingVfx(pos, 0.35, 2.2, 0x52eb8a, 0.65, 0.12);
      spawnSparkBurst(pos, 0x4b5c42, 8, 4.5);

      summonedCorpses.push({
        cfg,
        meshData,
        pos,
        rotY: Math.atan2(player.pos.x - sx, player.pos.z - sz),
        hp: cfg.maxHp,
        maxHp: cfg.maxHp,
        alive: true,
        emergeTimer: 0,
        attackCd: 0.7,
        attackAnim: 0,
        hitFlash: 0
      });
    }
    showToast('🧟 腐屍道人施展【死屍】——三隻 100 血死屍從地底破土爬出！', 'warn');
  }

  function spawnToxicMiasmaCloud(centerPos) {
    const sk = corpseDaoist.cfg.skills.toxicMiasma;
    AUDIO.toxicCloud();

    const grp = new THREE.Group();
    const gy = world.getHeightAt(centerPos.x, centerPos.z);
    grp.position.set(centerPos.x, gy + 0.15, centerPos.z);

    const baseDisc = new THREE.Mesh(
      new THREE.CircleGeometry(sk.radius, 36),
      new THREE.MeshBasicMaterial({
        color: 0x3ec95c,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    baseDisc.rotation.x = -Math.PI / 2;
    grp.add(baseDisc);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(sk.radius - 0.35, sk.radius, 40),
      new THREE.MeshBasicMaterial({
        color: 0x7bff6b,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.05;
    grp.add(outerRing);

    const puffs = [];
    const puffMat = new THREE.MeshBasicMaterial({
      color: 0x5be66e,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = (i % 2 === 0 ? 0.42 : 0.68) * sk.radius;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1.8 + (i % 3) * 0.55, 10, 8), puffMat.clone());
      puff.position.set(Math.cos(a) * r, 1.05 + (i % 2) * 0.65, Math.sin(a) * r);
      grp.add(puff);
      puffs.push({ mesh: puff, baseY: puff.position.y, phase: i * 1.1 });
    }

    scene.add(grp);
    toxicClouds.push({
      group: grp,
      baseDisc,
      outerRing,
      puffs,
      pos: new THREE.Vector3(centerPos.x, gy, centerPos.z),
      radius: sk.radius,
      life: sk.duration,
      maxLife: sk.duration,
      debuffDuration: sk.debuffDuration
    });
    showToast('☠️ 腐屍道人噴吐【迂腐死屍・迷昏臭氣】！沾染將心神不寧（畫面搖晃且每秒 -5 氣血）！', 'warn');
  }

  function triggerCorpseDaoistRetreat() {
    if (!corpseDaoist || !corpseDaoist.alive) return;
    const sk = corpseDaoist.cfg.skills.backflipRetreat;
    const away = new THREE.Vector3(corpseDaoist.pos.x - player.pos.x, 0, corpseDaoist.pos.z - player.pos.z);
    if (away.lengthSq() < 0.01) away.set(0, 0, -1);
    away.normalize();

    const tx = Math.max(-56, Math.min(56, corpseDaoist.pos.x + away.x * sk.distance));
    const tz = Math.max(-254, Math.min(-142, corpseDaoist.pos.z + away.z * sk.distance));

    corpseDaoist.state = 'retreat';
    corpseDaoist.stateTimer = 0;
    corpseDaoist.hitsTakenSinceRetreat = 0;
    corpseDaoist.retreatStart.copy(corpseDaoist.pos);
    corpseDaoist.retreatTarget.set(tx, world.getHeightAt(tx, tz), tz);
    corpseDaoist.rotY = Math.atan2(player.pos.x - corpseDaoist.pos.x, player.pos.z - corpseDaoist.pos.z);

    AUDIO.dash();
    spawnRingVfx(corpseDaoist.pos, 0.5, 3.6, 0x6dff8c, 0.35, 0.2);
    addFloatingText(
      new THREE.Vector3(corpseDaoist.pos.x, corpseDaoist.pos.y + 3.2, corpseDaoist.pos.z),
      '後撤跳！',
      '#7dffb3',
      19
    );
    showToast('💨 腐屍道人連中數招，立刻施展【後撤跳】靈巧拉開距離！', 'info');
  }

  function damageSummonedCorpse(c, dmg, isCrit = false) {
    if (!c.alive) return;
    c.hp -= dmg;
    c.hitFlash = 0.16;
    AUDIO.hit(isCrit);
    spawnSparkBurst(c.pos, 0x76e07d, 7, 5.2);
    addFloatingText(
      new THREE.Vector3(c.pos.x, c.pos.y + 2.2, c.pos.z),
      `${dmg}`,
      isCrit ? '#ffd859' : '#d6ffd9',
      isCrit ? 20 : 16
    );
    if (c.hp <= 0) {
      c.hp = 0;
      c.alive = false;
      spawnSparkBurst(c.pos, 0x45a858, 12, 6);
      scene.remove(c.meshData.root);
      gainExp(c.cfg.exp, c.cfg.name);
    }
  }

  function damageCorpseDaoist(dmg, isCrit = false) {
    if (!corpseDaoist || !corpseDaoist.alive) return;
    if (!corpseDaoist.engaged) { corpseDaoist.engaged = true; if (corpseDaoist.state === 'idle') { corpseDaoist.state = 'chase'; corpseDaoist.skillGapTimer = Math.min(corpseDaoist.skillGapTimer || 1.0, 0.9); } }
    corpseDaoist.hp -= dmg;
    corpseDaoist.hitFlash = 0.14;
    AUDIO.hit(true);
    spawnSparkBurst(
      new THREE.Vector3(corpseDaoist.pos.x, corpseDaoist.pos.y + 1.4, corpseDaoist.pos.z),
      isCrit ? 0xffd25a : 0x6dff8c,
      isCrit ? 11 : 7,
      6.2
    );
    addFloatingText(
      new THREE.Vector3(corpseDaoist.pos.x, corpseDaoist.pos.y + 3.4, corpseDaoist.pos.z),
      `${dmg}`,
      isCrit ? '#ffd859' : '#d9ffe0',
      isCrit ? 24 : 19
    );

    if (corpseDaoist.hp <= 0) {
      corpseDaoist.hp = 0;
      corpseDaoist.alive = false;
      corpseDaoist.engaged = false;
      corpseDaoist.respawnTimer = 30;
      updateBossHUD();
      startBossDefeatCutscene('corpse_daoist', corpseDaoist.pos, corpseDaoist, () => onCorpseDaoistDefeated());
      return;
    }

    // 被玩家攻擊超過 5 下（第 6 下）立即發動「後撤跳」！
    corpseDaoist.hitsTakenSinceRetreat += 1;
    if (
      corpseDaoist.hitsTakenSinceRetreat > corpseDaoist.cfg.retreatHitThreshold &&
      corpseDaoist.state !== 'retreat'
    ) {
      triggerCorpseDaoistRetreat();
    }
    updateBossHUD();
  }

  function onCorpseDaoistDefeated() {
    state.corpseDaoistDefeated += 1;
    clearCorpseDaoistSummons();
    AUDIO.bossVictory();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.65);
    spawnRingVfx(corpseDaoist.pos, 1.0, 13.0, 0x6dff8c, 0.95, 0.3);
    spawnSparkBurst(corpseDaoist.pos, 0x7dff9e, 28, 9.5);

    gainExp(corpseDaoist.cfg.exp, corpseDaoist.cfg.name);
    gainSpiritStones(220, corpseDaoist.pos);

    // 精英 Boss 掉落：95% 史詩 / 4% 傳說 / 1% 神話
    const drop = DATA.rollBossDrop();
    spawnLootOrb(corpseDaoist.pos, drop);
    const r = DATA.RARITIES[drop.rarity];

    if (!state.hasBlackRobeClue) {
      state.hasBlackRobeClue = true;
      markUnsaved();
    }

    if (!state.corpseShacklesBroken) {
      startShackleBreakCutscene('corpse_double', () => {
        const equippedZombie = state.abilitySlots.includes('summon_zombie');
        showToast(
          `⛓️ 連破兩道枷鎖！【萬金飛刺】晉升大成（25 塊）並習得【召喚殭屍】！${equippedZombie ? '已自動裝備至快捷槽' : '請按 K 開啟能力背包裝備至 1~5 槽位'}！`,
          'gold'
        );
        showToast(
          `⚔️ 尋獲青石血夜「殘破黑衣」線索——衣角竟暗繡名門金紋絲線！同時掉落【${r.name}】${drop.name}！`,
          'loot'
        );
        updateHUD();
        openBossRewardsModal({
          kicker: '⛓️ 連破兩道枷鎖（共 3 道 · 全屬性 +60%）',
          title: '擊敗【腐屍道人】獲得新能力！',
          subtitle: '你自亂葬崗邪修身上悟出聚魂之法，體內金光枷鎖再破兩道！',
          rewards: [
            {
              abilityId: 'summon_zombie',
              icon: '🧟',
              name: '召喚殭屍',
              badge: '✨ 新獲得能力',
              desc: '擊敗小怪可收集靈魂，消耗 130 能量召喚生前同等戰力的殭屍助戰並吸引敵人仇恨！初開召 1 隻，累計使用 30 次達【大成】後最多同時召喚 3 隻（快捷鍵 Z / 槽位 1~5）。'
            },
            {
              abilityId: 'metal_spikes',
              icon: '🔱',
              name: '萬金飛刺 → 大成（25 顆）',
              badge: '⬆️ 能力大成進階',
              isUpgrade: true,
              desc: '飛刺數量由 12 顆暴增至 25 顆金塊飛刺，全中最高可造成基礎傷害 5 倍的爆發輸出（快捷鍵 R / 槽位 1~5）！'
            }
          ],
          footerHtml: `同時掉落戰利品：<strong style="color:${r.color}">【${r.name}】${drop.name}</strong>，並已解開通往北方<strong>【黑風林山道】</strong>的空氣牆！`
        });
      });
    } else {
      markUnsaved();
      showToast(`⚔️ 再次斬殺【腐屍道人】！掉落【${r.name}】${drop.name}，請於地面拾取！`, 'gold');
      updateHUD();
    }
  }

  function updateCorpseDaoistAndSummons(dt, elapsed) {
    // 1. 更新所有地面召喚死屍（100 HP / 20 傷 / 2 秒攻擊冷卻）
    for (let i = summonedCorpses.length - 1; i >= 0; i--) {
      const c = summonedCorpses[i];
      if (!c.alive) {
        summonedCorpses.splice(i, 1);
        continue;
      }
      if (c.attackCd > 0) c.attackCd -= dt;
      if (c.attackAnim > 0) c.attackAnim -= dt;
      if (c.rootedTimer > 0) c.rootedTimer = Math.max(0, c.rootedTimer - dt);
      if (c.hitFlash > 0) {
        c.hitFlash -= dt;
        c.meshData.flashMaterials.forEach((mat) => mat.emissive.setHex(c.hitFlash > 0 ? 0x229933 : 0x000000));
      }

      c.emergeTimer = Math.min(1.0, c.emergeTimer + dt * 1.15);
      const emerging = c.emergeTimer < 1.0;
      let moving = false;

      if (!emerging && !player.dead) {
        // 死屍優先攻擊玩家的友軍殭屍，場上無殭屍才追擊玩家！
        const prioZ = findPriorityZombieTarget(c.pos, 45);
        const tPos = prioZ ? prioZ.pos : player.pos;
        const dx = tPos.x - c.pos.x;
        const dz = tPos.z - c.pos.z;
        const dist = Math.hypot(dx, dz);
        c.rotY = Math.atan2(dx, dz);

        if (dist > c.cfg.attackRange) {
          if ((c.rootedTimer || 0) <= 0) {
            const inv = 1 / Math.max(0.001, dist);
            c.pos.x += dx * inv * c.cfg.moveSpeed * dt;
            c.pos.z += dz * inv * c.cfg.moveSpeed * dt;
            moving = true;
          }
        } else if (c.attackCd <= 0) {
          if (prioZ) {
            c.attackCd = c.cfg.attackCooldown;
            c.attackAnim = 0.4;
            damageAllyZombie(prioZ, c.cfg.damage, '腐屍道人・死屍');
          } else if (Math.abs(player.pos.y - c.pos.y) <= 2.4) {
            c.attackCd = c.cfg.attackCooldown;
            c.attackAnim = 0.4;
            damagePlayer(c.cfg.damage, '腐屍道人・死屍');
          }
        }
      }

      if (moving) world.resolveCollision(c.pos, 0.55);
      c.pos.y = world.getHeightAt(c.pos.x, c.pos.z);
      c.meshData.root.position.copy(c.pos);
      c.meshData.root.rotation.y = c.rotY;
      window.Entities3D.animateCorpse(
        c.meshData,
        { emergePct: c.emergeTimer, moving, attackAnim: c.attackAnim },
        dt,
        elapsed
      );
    }

    // 2. 更新「迂腐死屍・迷昏臭氣」毒霧雲（碰到即心神不寧：畫面搖晃 + 每秒 5 傷）
    for (let i = toxicClouds.length - 1; i >= 0; i--) {
      const tc = toxicClouds[i];
      tc.life -= dt;
      const fade = Math.min(1, tc.life / 1.2);
      tc.baseDisc.material.opacity = 0.24 * fade;
      tc.outerRing.material.opacity = 0.55 * fade;
      tc.outerRing.rotation.z += dt * 0.8;
      tc.puffs.forEach((pf) => {
        pf.mesh.position.y = pf.baseY + Math.sin(elapsed * 2.6 + pf.phase) * 0.35;
        pf.mesh.scale.setScalar(0.92 + Math.sin(elapsed * 2.1 + pf.phase) * 0.14);
        pf.mesh.material.opacity = 0.28 * fade;
      });

      if (!player.dead && tc.life > 0) {
        const pDist = Math.hypot(player.pos.x - tc.pos.x, player.pos.z - tc.pos.z);
        const hDiff = player.pos.y - tc.pos.y;
        if (pDist <= tc.radius && hDiff <= 4.5) {
          player.miasmaTimer = Math.max(player.miasmaTimer, tc.debuffDuration);
        }
        // 毒霧雲同樣會每秒對範圍內的友軍殭屍造成 5 點傷害
        const miasmaDps = DATA.ENEMIES.boss_corpse_daoist.skills.toxicMiasma.dps;
        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (!z.alive) continue;
          if (Math.hypot(z.pos.x - tc.pos.x, z.pos.z - tc.pos.z) <= tc.radius) {
            z.miasmaTickTimer = (z.miasmaTickTimer || 0) + dt;
            if (z.miasmaTickTimer >= 1.0) {
              z.miasmaTickTimer -= 1.0;
              damageAllyZombie(z, miasmaDps, '迷昏臭氣');
            }
          }
        }
      }

      if (tc.life <= 0) {
        scene.remove(tc.group);
        toxicClouds.splice(i, 1);
      }
    }

    // 3. 更新亂葬崗精英 Boss：腐屍道人
    if (!corpseDaoist) return;
    if (!corpseDaoist.alive) {
      corpseDaoist.respawnTimer -= dt;
      if (corpseDaoist.respawnTimer <= 0) {
        resetCorpseDaoist();
      }
      return;
    }

    const md = corpseDaoist.meshData;
    if (corpseDaoist.rootedTimer > 0) corpseDaoist.rootedTimer = Math.max(0, corpseDaoist.rootedTimer - dt);
    if (corpseDaoist.hitFlash > 0) {
      corpseDaoist.hitFlash -= dt;
      md.flashMaterials.forEach((mat) => mat.emissive.setHex(corpseDaoist.hitFlash > 0 ? 0x1b7a38 : 0x000000));
    }

    const dx = player.pos.x - corpseDaoist.pos.x;
    const dz = player.pos.z - corpseDaoist.pos.z;
    const dist = Math.hypot(dx, dz);
    const inNorthZone = player.pos.z <= -130;

    if (!corpseDaoist.engaged) {
      // 在荒村村口與亂葬崗間陰森遊蕩
      let wandering = false;
      const wdx = corpseDaoist.wanderTarget.x - corpseDaoist.pos.x;
      const wdz = corpseDaoist.wanderTarget.z - corpseDaoist.pos.z;
      const wDist = Math.hypot(wdx, wdz);
      if (wDist > 0.8) {
        corpseDaoist.rotY = Math.atan2(wdx, wdz);
        corpseDaoist.pos.x += (wdx / wDist) * 2.4 * dt;
        corpseDaoist.pos.z += (wdz / wDist) * 2.4 * dt;
        wandering = true;
      } else {
        corpseDaoist.wanderWait -= dt;
        if (corpseDaoist.wanderWait <= 0) {
          corpseDaoist.wanderTarget.set(
            (Math.random() - 0.5) * 52,
            0,
            -162 - Math.random() * 72
          );
          corpseDaoist.wanderWait = 1.6 + Math.random() * 2.0;
        }
      }

      world.resolveCollision(corpseDaoist.pos, 0.9);
      corpseDaoist.pos.y = world.getHeightAt(corpseDaoist.pos.x, corpseDaoist.pos.z);
      md.root.position.copy(corpseDaoist.pos);
      md.root.rotation.y = corpseDaoist.rotY;
      window.Entities3D.animateCorpseDaoist(
        md,
        { state: 'wander', moving: wandering, punchStage: 0, phasePct: 0 },
        dt,
        elapsed
      );

      if (!player.dead && inNorthZone && dist <= corpseDaoist.cfg.aggroRange) {
        corpseDaoist.engaged = true;
        corpseDaoist.state = 'chase';
        corpseDaoist.skillGapTimer = 1.1;
        showToast('☠️ 遭遇亂葬崗精英 Boss【腐屍道人】！「桀桀……新鮮的活體材料，正好給貧道拿來煉屍！」', 'warn');
        updateBossHUD();
      }
      return;
    }

    // 玩家死亡或逃回大殿以南時脫戰重置
    if (player.dead || !inNorthZone || dist > corpseDaoist.cfg.leashRange) {
      resetCorpseDaoist();
      return;
    }

    // 腐屍道人優先鎖定攻擊玩家的友軍殭屍！
    const prioZombie = findPriorityZombieTarget(corpseDaoist.pos, 55, (z) => z.pos.z <= -130);
    const targetPos = prioZombie ? prioZombie.pos : player.pos;
    const tdx = targetPos.x - corpseDaoist.pos.x;
    const tdz = targetPos.z - corpseDaoist.pos.z;
    const tDist = Math.hypot(tdx, tdz);

    const skills = corpseDaoist.cfg.skills;
    let moving = false;
    let animState = 'wander';
    let phasePct = 0;

    if (corpseDaoist.state === 'chase') {
      corpseDaoist.rotY = Math.atan2(tdx, tdz);
      if ((corpseDaoist.rootedTimer || 0) <= 0 && tDist > 3.6) {
        const inv = 1 / Math.max(0.001, tDist);
        corpseDaoist.pos.x += tdx * inv * corpseDaoist.cfg.moveSpeed * dt;
        corpseDaoist.pos.z += tdz * inv * corpseDaoist.cfg.moveSpeed * dt;
        moving = true;
      }

      corpseDaoist.skillGapTimer -= dt;
      if (corpseDaoist.skillGapTimer <= 0) {
        const order = ['combo', 'summon', 'miasma', 'combo'];
        const chosen = order[corpseDaoist.nextSkillIdx % order.length];
        if (chosen === 'combo' && tDist <= 7.2) {
          corpseDaoist.nextSkillIdx += 1;
          corpseDaoist.state = 'combo';
          corpseDaoist.stateTimer = 0;
          corpseDaoist.punchStage = 1;
          corpseDaoist.punchHitDealt = false;
          showToast('🥊 腐屍道人踏步近身——小心【奪寶身法・三連組合拳】（右勾→左勾→上勾）！', 'warn');
        } else if (chosen === 'summon') {
          corpseDaoist.nextSkillIdx += 1;
          corpseDaoist.state = 'charge_summon';
          corpseDaoist.stateTimer = 0;
          AUDIO.bossCharge(false);
        } else if (chosen === 'miasma') {
          corpseDaoist.nextSkillIdx += 1;
          corpseDaoist.state = 'charge_miasma';
          corpseDaoist.stateTimer = 0;
          AUDIO.bossCharge(true);
        } else if (tDist <= 6.2) {
          corpseDaoist.nextSkillIdx += 1;
          corpseDaoist.state = 'combo';
          corpseDaoist.stateTimer = 0;
          corpseDaoist.punchStage = 1;
          corpseDaoist.punchHitDealt = false;
        }
      }
    } else if (corpseDaoist.state === 'charge_summon') {
      animState = 'summon';
      corpseDaoist.stateTimer += dt;
      corpseDaoist.rotY = Math.atan2(tdx, tdz);
      phasePct = Math.min(1, corpseDaoist.stateTimer / skills.summonCorpses.chargeTime);
      if (corpseDaoist.stateTimer >= skills.summonCorpses.chargeTime) {
        const midPos = new THREE.Vector3(
          (corpseDaoist.pos.x + targetPos.x) * 0.5,
          corpseDaoist.pos.y,
          (corpseDaoist.pos.z + targetPos.z) * 0.5
        );
        spawnRisenCorpsesAround(midPos);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(midPos);
          if (bossVfx) bossVfx.spawnPoisonField3D(midPos, { radius: 5.8, duration: 2.2, color: 0x22c55e, coreColor: 0xd9f99d, darkColor: 0x052e16 });
          if (bossSfx) bossSfx.playPoisonGas(pan);
        }
        corpseDaoist.state = 'recover';
        corpseDaoist.stateTimer = 0;
      }
    } else if (corpseDaoist.state === 'charge_miasma') {
      animState = 'miasma';
      corpseDaoist.stateTimer += dt;
      corpseDaoist.rotY = Math.atan2(tdx, tdz);
      phasePct = Math.min(1, corpseDaoist.stateTimer / skills.toxicMiasma.chargeTime);
      if (corpseDaoist.stateTimer >= skills.toxicMiasma.chargeTime) {
        // 往優先目標方向釋放迷昏臭氣毒雲
        const cloudCenter = new THREE.Vector3(
          corpseDaoist.pos.x + (targetPos.x - corpseDaoist.pos.x) * 0.45,
          corpseDaoist.pos.y,
          corpseDaoist.pos.z + (targetPos.z - corpseDaoist.pos.z) * 0.45
        );
        spawnToxicMiasmaCloud(cloudCenter);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(cloudCenter);
          if (bossVfx) {
            bossVfx.spawnPoisonField3D(cloudCenter, { radius: 7.6, duration: 3.4, color: 0x22c55e, coreColor: 0xbef264, darkColor: 0x041f11 });
            bossVfx.spawnPoisonBlast3D(corpseDaoist.pos, corpseDaoist.rotY, { range: 8.5, color: 0x4ade80, coreColor: 0xd9f99d });
          }
          if (bossSfx) { bossSfx.playPoisonGas(pan); bossSfx.playPoisonBlast(1.0, pan); }
        }
        corpseDaoist.state = 'recover';
        corpseDaoist.stateTimer = 0;
      }
    } else if (corpseDaoist.state === 'combo') {
      // 靈巧三連組合拳：1 右勾拳 (30傷) -> 2 左勾拳 (30傷) -> 3 上勾拳 (30傷)
      animState = 'combo';
      const punchDur = skills.boxingCombo.windup;
      corpseDaoist.stateTimer += dt;
      phasePct = Math.min(1, corpseDaoist.stateTimer / punchDur);
      corpseDaoist.rotY = Math.atan2(tdx, tdz);

      // 每拳前段皆微幅滑步貼近優先目標（殭屍或玩家）
      if (phasePct < 0.45 && tDist > 2.2) {
        const inv = 1 / Math.max(0.001, tDist);
        corpseDaoist.pos.x += tdx * inv * 9.5 * dt;
        corpseDaoist.pos.z += tdz * inv * 9.5 * dt;
      }

      if (!corpseDaoist.punchHitDealt && phasePct >= 0.45) {
        corpseDaoist.punchHitDealt = true;
        const isUpper = corpseDaoist.punchStage === 3;
        const punchNames = ['', '右勾拳', '左勾拳', '上勾拳'];
        AUDIO.punchHit(isUpper);
        const fwd = new THREE.Vector3(Math.sin(corpseDaoist.rotY), 0, Math.cos(corpseDaoist.rotY));
        const fistPos = corpseDaoist.pos.clone().addScaledVector(fwd, 1.8);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(fistPos);
          if (bossVfx) bossVfx.spawnCorpsePunch3D(corpseDaoist.pos, corpseDaoist.rotY, { scale: 1.05, isFinisher: isUpper, color: 0x4ade80, coreColor: 0xecfccb });
          if (bossSfx) bossSfx.playCorpsePunch(Math.max(0, corpseDaoist.punchStage - 1), 1.0, pan);
        }
        spawnSparkBurst(fistPos, isUpper ? 0xffe066 : 0x6dff8c, isUpper ? 14 : 8, 7.5);
        if (isUpper) {
          spawnRingVfx(corpseDaoist.pos, 0.6, 4.4, 0x7dff9e, 0.38, 1.1);
        }

        let hitAny = false;
        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (!z.alive) continue;
          if (Math.hypot(z.pos.x - corpseDaoist.pos.x, z.pos.z - corpseDaoist.pos.z) <= skills.boxingCombo.reach) {
            damageAllyZombie(z, skills.boxingCombo.punchDamage, `腐屍道人・${punchNames[corpseDaoist.punchStage]}`);
            hitAny = true;
          }
        }
        const pDist = Math.hypot(player.pos.x - corpseDaoist.pos.x, player.pos.z - corpseDaoist.pos.z);
        if (pDist <= skills.boxingCombo.reach && Math.abs(player.pos.y - corpseDaoist.pos.y) <= 3.0) {
          damagePlayer(skills.boxingCombo.punchDamage, `腐屍道人・${punchNames[corpseDaoist.punchStage]}`);
          hitAny = true;
        }
        if (hitAny) {
          addFloatingText(
            new THREE.Vector3(corpseDaoist.pos.x, corpseDaoist.pos.y + 3.0, corpseDaoist.pos.z),
            punchNames[corpseDaoist.punchStage] + '！',
            isUpper ? '#ffd966' : '#8cffb0',
            18
          );
        }
      }

      if (corpseDaoist.stateTimer >= punchDur) {
        if (corpseDaoist.punchStage < 3) {
          corpseDaoist.punchStage += 1;
          corpseDaoist.stateTimer = 0;
          corpseDaoist.punchHitDealt = false;
        } else {
          corpseDaoist.punchStage = 0;
          corpseDaoist.state = 'recover';
          corpseDaoist.stateTimer = 0;
        }
      }
    } else if (corpseDaoist.state === 'retreat') {
      animState = 'retreat';
      const dur = skills.backflipRetreat.duration;
      corpseDaoist.stateTimer += dt;
      phasePct = Math.min(1, corpseDaoist.stateTimer / dur);
      corpseDaoist.pos.x =
        corpseDaoist.retreatStart.x + (corpseDaoist.retreatTarget.x - corpseDaoist.retreatStart.x) * phasePct;
      corpseDaoist.pos.z =
        corpseDaoist.retreatStart.z + (corpseDaoist.retreatTarget.z - corpseDaoist.retreatStart.z) * phasePct;
      corpseDaoist.pos.y = world.getHeightAt(corpseDaoist.pos.x, corpseDaoist.pos.z) + Math.sin(phasePct * Math.PI) * 4.4;

      if (corpseDaoist.stateTimer >= dur) {
        corpseDaoist.pos.copy(corpseDaoist.retreatTarget);
        corpseDaoist.pos.y = world.getHeightAt(corpseDaoist.pos.x, corpseDaoist.pos.z);
        spawnRingVfx(corpseDaoist.pos, 0.5, 3.2, 0x6dff8c, 0.32, 0.15);
        corpseDaoist.state = 'chase';
        corpseDaoist.skillGapTimer = 0.65;
      }
    } else if (corpseDaoist.state === 'recover') {
      corpseDaoist.stateTimer += dt;
      if (corpseDaoist.stateTimer >= 0.85) {
        corpseDaoist.state = 'chase';
        corpseDaoist.skillGapTimer = 1.15;
      }
    }

    // 限制腐屍道人在荒村村口與亂葬崗範圍內活動
    corpseDaoist.pos.x = Math.max(-62, Math.min(62, corpseDaoist.pos.x));
    corpseDaoist.pos.z = Math.max(-256, Math.min(-140, corpseDaoist.pos.z));
    if (corpseDaoist.state !== 'retreat') {
      world.resolveCollision(corpseDaoist.pos, 0.9);
      corpseDaoist.pos.y = world.getHeightAt(corpseDaoist.pos.x, corpseDaoist.pos.z);
    }

    md.root.position.copy(corpseDaoist.pos);
    md.root.rotation.y = corpseDaoist.rotY;
    window.Entities3D.animateCorpseDaoist(
      md,
      { state: animState, moving, punchStage: corpseDaoist.punchStage, phasePct },
      dt,
      elapsed
    );
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 第三隻 Boss：血狼王（黑風林深處野外 Boss，盤踞黑風山頂，血量 6000）
  // 血爪三連擊（三道飛來 各 90 傷）| 普攻血爪（2 倍範圍 70 傷）| 瞬身（0.4s 後背後 65 傷）| 天爪（擊落御劍）
  // --------------------------------------------------------------------------
  function clearEnemyProjectilesAndPrisons() {
    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
      scene.remove(enemyProjectiles[i].mesh);
    }
    enemyProjectiles.length = 0;

    for (let i = ironPrisons.length - 1; i >= 0; i--) {
      scene.remove(ironPrisons[i].group);
    }
    ironPrisons.length = 0;

    for (let i = blackMistClouds.length - 1; i >= 0; i--) {
      scene.remove(blackMistClouds[i].group);
    }
    blackMistClouds.length = 0;
  }

  function initBloodWolfKing() {
    const cfg = DATA.ENEMIES.boss_blood_wolf_king;
    const meshData = window.Entities3D.createBloodWolfKingMesh();
    const wx = world.WOLF_PEAK_CENTER.x;
    const wz = world.WOLF_PEAK_CENTER.z;
    const wy = world.getHeightAt(wx, wz);
    meshData.root.position.set(wx, wy, wz);
    scene.add(meshData.root);

    bloodWolfKing = {
      cfg,
      meshData,
      home: new THREE.Vector3(wx, wy, wz),
      pos: new THREE.Vector3(wx, wy, wz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.2,
      nextSkillIdx: 0,
      comboFired: 0,
      clawHitDealt: false,
      skyClawCd: 0,
      skyStart: new THREE.Vector3(wx, wy, wz),
      skyTarget: new THREE.Vector3(wx, wy, wz),
      blinkTargetRef: null,
      hitFlash: 0,
      rootedTimer: 0,
      respawnTimer: 0
    };
  }

  function resetBloodWolfKing() {
    if (!bloodWolfKing) return;
    bloodWolfKing.alive = true;
    bloodWolfKing.hp = bloodWolfKing.maxHp;
    bloodWolfKing.pos.copy(bloodWolfKing.home);
    bloodWolfKing.rotY = 0;
    bloodWolfKing.engaged = false;
    bloodWolfKing.state = 'idle';
    bloodWolfKing.stateTimer = 0;
    bloodWolfKing.skillGapTimer = 1.2;
    bloodWolfKing.comboFired = 0;
    bloodWolfKing.skyClawCd = 0;
    bloodWolfKing.rootedTimer = 0;
    bloodWolfKing.meshData.root.visible = true;
    bloodWolfKing.meshData.root.position.copy(bloodWolfKing.home);
    updateBossHUD();
  }

  function damageBloodWolfKing(dmg, isCrit = false) {
    if (!bloodWolfKing || !bloodWolfKing.alive) return;
    if (!bloodWolfKing.engaged) { bloodWolfKing.engaged = true; if (bloodWolfKing.state === 'idle') { bloodWolfKing.state = 'chase'; bloodWolfKing.skillGapTimer = Math.min(bloodWolfKing.skillGapTimer || 1.0, 0.9); } }
    bloodWolfKing.hp -= dmg;
    bloodWolfKing.hitFlash = 0.14;
    AUDIO.hit(true);
    spawnSparkBurst(
      new THREE.Vector3(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 1.8, bloodWolfKing.pos.z),
      isCrit ? 0xffd25a : 0xff3b4d,
      isCrit ? 12 : 8,
      7.0
    );
    addFloatingText(
      new THREE.Vector3(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 4.0, bloodWolfKing.pos.z),
      `${dmg}`,
      isCrit ? '#ffd859' : '#ffdbe0',
      isCrit ? 24 : 19
    );

    if (bloodWolfKing.hp <= 0) {
      bloodWolfKing.hp = 0;
      bloodWolfKing.alive = false;
      bloodWolfKing.engaged = false;
      bloodWolfKing.rootedTimer = 0;
      startWolfExecutionCutscene();
    }
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 血狼王擊敗處決動畫：玩家瞬身至狼背後 -> 連續砍出 99 刀 -> 把狼砍成碎片！
  // --------------------------------------------------------------------------
  function cleanupWolfExecShards() {
    for (let i = wolfExec.shards.length - 1; i >= 0; i--) {
      scene.remove(wolfExec.shards[i].mesh);
    }
    wolfExec.shards.length = 0;
  }

  function startWolfExecutionCutscene() {
    clearHeldInputs();
    closeModals();
    clearEnemyProjectilesAndPrisons();
    cleanupWolfExecShards();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }

    wolfExec.active = true;
    wolfExec.timer = 0;
    wolfExec.blinked = false;
    wolfExec.shattered = false;
    wolfExec.slashCount = 0;
    wolfExec.slashFxAcc = 0;

    bloodWolfKing.pos.y = world.getHeightAt(bloodWolfKing.pos.x, bloodWolfKing.pos.z);
    // 計算血狼王正背後 3.8m 的瞬身位置
    const backX = bloodWolfKing.pos.x - Math.sin(bloodWolfKing.rotY) * 3.8;
    const backZ = bloodWolfKing.pos.z - Math.cos(bloodWolfKing.rotY) * 3.8;
    wolfExec.behindPos.set(backX, world.getHeightAt(backX, backZ), backZ);

    const cinema = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const sub = document.getElementById('cinema-subtitle');
    const wolfOv = document.getElementById('wolf-exec-overlay');
    const cntEl = document.getElementById('wolf-slash-count');
    if (cinema) cinema.classList.remove('hidden');
    if (topBar) topBar.textContent = '✦ 瞬 身 絕 殺 ・ 九 十 九 斬 ✦';
    if (sub) sub.textContent = '血狼王氣力耗盡——你身化金光，一記瞬身閃至狼王背後！';
    if (wolfOv) wolfOv.classList.add('hidden');
    if (cntEl) cntEl.textContent = '00';
    AUDIO.wolfHowl();
  }

  function updateWolfExecutionCutscene(dt, elapsed) {
    wolfExec.timer += dt;
    const t = wolfExec.timer;
    const mdWolf = bloodWolfKing.meshData;
    const mdPlayer = player.meshData;
    const sub = document.getElementById('cinema-subtitle');
    const wolfOv = document.getElementById('wolf-exec-overlay');
    const cntEl = document.getElementById('wolf-slash-count');
    const tagEl = document.getElementById('wolf-slash-tag');

    if (t < 0.55) {
      // 第一段（0 ~ 0.55s）：瞬身閃到血狼王背後！
      if (!wolfExec.blinked && t >= 0.22) {
        wolfExec.blinked = true;
        spawnDashGhost(player.pos, player.rotY);
        spawnRingVfx(player.pos, 0.5, 3.8, 0xffe066, 0.35, 0.3);
        player.pos.copy(wolfExec.behindPos);
        player.rotY = Math.atan2(bloodWolfKing.pos.x - player.pos.x, bloodWolfKing.pos.z - player.pos.z);
        AUDIO.wolfBlink();
        spawnRingVfx(player.pos, 0.4, 3.6, 0xffd25c, 0.35, 0.3);
      }
      mdWolf.root.position.copy(bloodWolfKing.pos);
      mdWolf.root.rotation.y = bloodWolfKing.rotY;
      window.Entities3D.animateBloodWolfKing(mdWolf, { state: 'stagger', moving: false, phasePct: 0 }, dt, elapsed);

      mdPlayer.root.position.copy(player.pos);
      mdPlayer.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        mdPlayer,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0.25, swordFlight: false, flipTimer: 0, execPose: null },
        dt,
        elapsed
      );

      const camPos = new THREE.Vector3(bloodWolfKing.pos.x + 8.5, bloodWolfKing.pos.y + 3.6, bloodWolfKing.pos.z + 8.5);
      camera.position.lerp(camPos, Math.min(1, dt * 8));
      camera.lookAt(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 1.8, bloodWolfKing.pos.z);
    } else if (t < 2.45) {
      // 第二段（0.55 ~ 2.45s）：在狼王身後與周身高速連砍 99 刀！
      if (wolfOv) wolfOv.classList.remove('hidden');
      const p = Math.min(1, (t - 0.55) / 1.85);
      const targetCount = Math.min(99, Math.max(1, Math.floor(p * 99) + 1));
      if (targetCount > wolfExec.slashCount) {
        wolfExec.slashCount = targetCount;
        if (cntEl) cntEl.textContent = String(wolfExec.slashCount).padStart(2, '0');
        if (tagEl) tagEl.textContent = wolfExec.slashCount >= 99 ? '九 十九 斬 ・ 粉 碎 ！' : '瞬 身 連 斬 中 …';
      }
      if (sub) sub.textContent = `劍影如電！你在血狼王背後瘋狂連斬——第 ${wolfExec.slashCount} / 99 刀！！`;

      // 玩家在血狼王周身高速閃爍殘影連斬
      wolfExec.slashFxAcc += dt;
      if (wolfExec.slashFxAcc >= 0.055) {
        wolfExec.slashFxAcc = 0;
        AUDIO.rapidSlash99();
        const a = Math.random() * Math.PI * 2;
        const r = 3.2 + Math.random() * 1.4;
        spawnDashGhost(player.pos, player.rotY);
        player.pos.set(
          bloodWolfKing.pos.x + Math.cos(a) * r,
          bloodWolfKing.pos.y,
          bloodWolfKing.pos.z + Math.sin(a) * r
        );
        player.rotY = Math.atan2(bloodWolfKing.pos.x - player.pos.x, bloodWolfKing.pos.z - player.pos.z);

        // 凌空縱橫刀光與火花
        const hitPt = new THREE.Vector3(
          bloodWolfKing.pos.x + (Math.random() - 0.5) * 2.6,
          bloodWolfKing.pos.y + 0.8 + Math.random() * 2.4,
          bloodWolfKing.pos.z + (Math.random() - 0.5) * 2.6
        );
        spawnSparkBurst(hitPt, Math.random() < 0.55 ? 0xffd25c : 0xff2b40, 4, 9.5);
        spawnRingVfx(hitPt, 0.3, 3.2, Math.random() < 0.5 ? 0xffe699 : 0xff3048, 0.18, 0);
        camCtrl.shakeIntensity = 0.35;
      }

      // 血狼王劇烈受創震顫
      mdWolf.root.position.set(
        bloodWolfKing.pos.x + (Math.random() - 0.5) * 0.25,
        bloodWolfKing.pos.y,
        bloodWolfKing.pos.z + (Math.random() - 0.5) * 0.25
      );
      window.Entities3D.animateBloodWolfKing(mdWolf, { state: 'stagger', moving: false, phasePct: 0 }, dt, elapsed);

      mdPlayer.root.position.copy(player.pos);
      mdPlayer.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        mdPlayer,
        { moving: false, speedRatio: 2, attackTimer: 0.2, comboStep: wolfExec.slashCount % 3, dashTimer: 0.1, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: 'slash' },
        dt,
        elapsed
      );

      const orbitA = elapsed * 2.2;
      const camPos = new THREE.Vector3(
        bloodWolfKing.pos.x + Math.cos(orbitA) * 10.5 + (Math.random() - 0.5) * 0.4,
        bloodWolfKing.pos.y + 3.4 + (Math.random() - 0.5) * 0.3,
        bloodWolfKing.pos.z + Math.sin(orbitA) * 10.5
      );
      camera.position.lerp(camPos, Math.min(1, dt * 8));
      camera.lookAt(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 1.8, bloodWolfKing.pos.z);
    } else if (t < 3.65) {
      // 第三段（2.45 ~ 3.65s）：第 99 刀收劍——血狼王轟然碎裂成數十塊血黑碎片飛濺滿地！
      if (!wolfExec.shattered) {
        wolfExec.shattered = true;
        if (cntEl) cntEl.textContent = '99';
        if (tagEl) tagEl.textContent = '九 十 九 斬 ・ 碎 屍 滅 妖 ！';
        if (sub) sub.textContent = '「九十九斬，一刀不留！」——血狼王身軀當場崩解成漫天碎片！';

        AUDIO.wolfShatter();
        camCtrl.shakeIntensity = 1.35;
        mdWolf.root.visible = false;

        // 玩家定格於狼王背後帥氣收劍
        player.pos.copy(wolfExec.behindPos);
        player.rotY = Math.atan2(bloodWolfKing.pos.x - player.pos.x, bloodWolfKing.pos.z - player.pos.z);
        mdPlayer.root.position.copy(player.pos);
        mdPlayer.root.rotation.y = player.rotY;

        spawnRingVfx(bloodWolfKing.pos, 1.0, 16.5, 0xff2238, 0.9, 1.2);
        spawnRingVfx(bloodWolfKing.pos, 0.6, 12.0, 0xffd25c, 0.75, 1.6);
        spawnSparkBurst(new THREE.Vector3(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 1.8, bloodWolfKing.pos.z), 0xff2b40, 36, 13);

        // 生成 52 塊血黑妖獸碎片向四面八方炸裂翻滾！
        const shardMatA = new THREE.MeshStandardMaterial({ color: 0x2a0a12, emissive: 0x6b0b1a, emissiveIntensity: 0.7, roughness: 0.5 });
        const shardMatB = new THREE.MeshStandardMaterial({ color: 0xff2b40, emissive: 0xd9142b, emissiveIntensity: 0.9, roughness: 0.35 });
        for (let i = 0; i < 52; i++) {
          const sz = 0.22 + Math.random() * 0.44;
          const shard = new THREE.Mesh(
            new THREE.OctahedronGeometry(sz, 0),
            i % 3 === 0 ? shardMatB : shardMatA
          );
          shard.scale.set(1.2, 0.65, 1.5);
          shard.position.set(
            bloodWolfKing.pos.x + (Math.random() - 0.5) * 2.4,
            bloodWolfKing.pos.y + 0.8 + Math.random() * 2.4,
            bloodWolfKing.pos.z + (Math.random() - 0.5) * 2.4
          );
          const a = Math.random() * Math.PI * 2;
          const spd = 6.5 + Math.random() * 14.5;
          scene.add(shard);
          wolfExec.shards.push({
            mesh: shard,
            vel: new THREE.Vector3(Math.cos(a) * spd, 4.5 + Math.random() * 9.5, Math.sin(a) * spd),
            rotSpd: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14)
          });
        }
      }

      // 更新飛濺碎片重力與地面反彈
      const floorY = world.getHeightAt(bloodWolfKing.pos.x, bloodWolfKing.pos.z);
      wolfExec.shards.forEach((sh) => {
        sh.vel.y -= 24 * dt;
        sh.mesh.position.addScaledVector(sh.vel, dt);
        if (sh.mesh.position.y < floorY + 0.18) {
          sh.mesh.position.y = floorY + 0.18;
          sh.vel.y *= -0.35;
          sh.vel.x *= 0.72;
          sh.vel.z *= 0.72;
        }
        sh.mesh.rotation.x += sh.rotSpd.x * dt;
        sh.mesh.rotation.y += sh.rotSpd.y * dt;
        sh.mesh.rotation.z += sh.rotSpd.z * dt;
      });

      window.Entities3D.animatePlayer(
        mdPlayer,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: 'slash' },
        dt,
        elapsed
      );

      const sp = Math.min(1, (t - 2.45) / 1.15);
      const camPos = new THREE.Vector3(
        bloodWolfKing.pos.x + 12 + sp * 4,
        bloodWolfKing.pos.y + 4.5 + sp * 2,
        bloodWolfKing.pos.z + 12 + sp * 4
      );
      if (camCtrl.shakeIntensity > 0.01) {
        camPos.x += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.2;
        camPos.y += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.2;
        camCtrl.shakeIntensity = Math.max(0, camCtrl.shakeIntensity - dt * 2.0);
      }
      camera.position.lerp(camPos, Math.min(1, dt * 6));
      camera.lookAt(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 1.5, bloodWolfKing.pos.z);
    } else {
      // 處決結束：清理碎片，若尚未解開血狼王雙枷鎖則無縫銜接破雙鎖動畫！
      wolfExec.active = false;
      cleanupWolfExecShards();
      if (wolfOv) wolfOv.classList.add('hidden');
      bloodWolfKing.respawnTimer = 35;

      if (!state.wolfShacklesBroken) {
        startShackleBreakCutscene('wolf_double', () => onBloodWolfKingDefeated(true));
      } else {
        const cinema = document.getElementById('cinema-overlay');
        const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
        if (cinema) cinema.classList.add('hidden');
        if (topBar) topBar.textContent = '✦ 決 殺 處 決 ✦';
        onBloodWolfKingDefeated(false);
      }
    }
  }

  function onBloodWolfKingDefeated(justBrokeShackles = false) {
    state.wolfKingDefeated = (state.wolfKingDefeated || 0) + 1;
    AUDIO.bossVictory();
    gainExp(bloodWolfKing.cfg.exp, bloodWolfKing.cfg.name);
    gainSpiritStones(350, bloodWolfKing.pos);

    const drop = DATA.rollBossDrop();
    spawnLootOrb(bloodWolfKing.pos, drop);
    const r = DATA.RARITIES[drop.rarity];
    markUnsaved();

    if (justBrokeShackles) {
      const equippedIron = state.abilitySlots.includes('metal_iron_prison');
      showToast(
        `⛓️ 斬滅【血狼王】再破兩道枷鎖（共 5 道 · 全屬性 +100%）！覺醒【金・鐵陣】（耗100能量困敵3秒）！${equippedIron ? '已裝備至快捷槽' : '按 K 於能力背包裝備'}！`,
        'gold'
      );
      showToast(`⚔️ 掉落【${r.name}】${drop.name}（於山頂地面拾取）！`, 'loot');
      openBossRewardsModal({
        kicker: '⛓️ 連破兩道枷鎖（共 5 道 · 全屬性 +100%）',
        title: '擊敗【血狼王】獲得新能力！',
        subtitle: '99 斬粉碎妖獸霸主，體內金行神通進一步覺醒！',
        rewards: [
          {
            abilityId: 'metal_iron_prison',
            icon: '⛓️',
            name: '金・鐵陣',
            badge: '✨ 新獲得能力',
            desc: '消耗 100 能量在敵人身旁升起玄鐵巨刺牢籠，強行禁錮敵人 3 秒無法移動（冷卻 10 秒 · 快捷鍵 V / 槽位 1~5）！'
          }
        ],
        footerHtml: `同時掉落戰利品：<strong style="color:${r.color}">【${r.name}】${drop.name}</strong>（請於山頂地面拾取）！`
      });
    } else {
      showToast(`⚔️ 再次以 99 斬粉碎【血狼王】！掉落【${r.name}】${drop.name}！`, 'gold');
    }
    updateHUD();
  }

  function updateBloodWolfKing(dt, elapsed) {
    if (!bloodWolfKing) return;
    if (!bloodWolfKing.alive) {
      bloodWolfKing.respawnTimer -= dt;
      if (bloodWolfKing.respawnTimer <= 0) {
        resetBloodWolfKing();
      }
      return;
    }

    const md = bloodWolfKing.meshData;
    if (bloodWolfKing.hitFlash > 0) {
      bloodWolfKing.hitFlash -= dt;
      md.flashMaterials.forEach((mat) => mat.emissive.setHex(bloodWolfKing.hitFlash > 0 ? 0xcc1a2b : 0x2a050b));
    }
    if (bloodWolfKing.skyClawCd > 0) bloodWolfKing.skyClawCd -= dt;
    if (bloodWolfKing.rootedTimer > 0) bloodWolfKing.rootedTimer = Math.max(0, bloodWolfKing.rootedTimer - dt);

    const dxP = player.pos.x - bloodWolfKing.pos.x;
    const dzP = player.pos.z - bloodWolfKing.pos.z;
    const distP = Math.hypot(dxP, dzP);
    const onPeakZone = player.pos.z <= -336;

    if (!bloodWolfKing.engaged) {
      window.Entities3D.animateBloodWolfKing(md, { state: 'idle', moving: false, phasePct: 0 }, dt, elapsed);
      if (!player.dead && onPeakZone && distP <= bloodWolfKing.cfg.aggroRange) {
        bloodWolfKing.engaged = true;
        bloodWolfKing.state = 'chase';
        bloodWolfKing.skillGapTimer = 1.0;
        AUDIO.wolfHowl();
        showToast('🐺 踏上黑風山頂！妖獸霸主【血狼王】（HP 6000）仰天長嘯撲來！', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || !onPeakZone || distP > bloodWolfKing.cfg.leashRange) {
      resetBloodWolfKing();
      return;
    }

    const rooted = bloodWolfKing.rootedTimer > 0;
    const prioZ = findPriorityZombieTarget(bloodWolfKing.pos, 52, (z) => z.pos.z <= -336);
    const targetPos = prioZ ? prioZ.pos : player.pos;
    const tdx = targetPos.x - bloodWolfKing.pos.x;
    const tdz = targetPos.z - bloodWolfKing.pos.z;
    const tDist = Math.hypot(tdx, tdz);

    const skills = bloodWolfKing.cfg.skills;
    let moving = false;
    let animState = 'idle';
    let phasePct = 0;

    if (bloodWolfKing.state === 'chase') {
      bloodWolfKing.rotY = Math.atan2(tdx, tdz);
      if (!rooted && tDist > 5.0) {
        const inv = 1 / Math.max(0.001, tDist);
        bloodWolfKing.pos.x += tdx * inv * bloodWolfKing.cfg.moveSpeed * dt;
        bloodWolfKing.pos.z += tdz * inv * bloodWolfKing.cfg.moveSpeed * dt;
        moving = true;
      }

      // 反制御劍飛行：若玩家御劍升空且血狼王未被鐵陣困住，立刻發動【天爪】飛撲擊落！
      const playerFlying = !player.dead && (player.swordFlight || player.flightAltOffset > 2.2);
      if (!rooted && playerFlying && bloodWolfKing.skyClawCd <= 0 && distP <= 42) {
        bloodWolfKing.state = 'charge_sky';
        bloodWolfKing.stateTimer = 0;
        bloodWolfKing.skyClawCd = 4.2;
        AUDIO.wolfHowl();
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(bloodWolfKing.pos);
          if (bossVfx) bossVfx.spawnWolfHowl3D(bloodWolfKing.pos, { radius: 9.2, color: 0xe11d48, coreColor: 0xfecdd3 });
          if (bossSfx) { bossSfx.playWolfHowl(pan); bossSfx.playWolfAvatarCharge(pan); }
        }
        showToast('⚠️ 血狼王鎖定空中御劍——【天爪】蓄力飛撲而上！', 'warn');
      } else {
        bloodWolfKing.skillGapTimer -= dt;
        if (bloodWolfKing.skillGapTimer <= 0) {
          const cycle = ['bloodClawBasic', 'bloodClawCombo', 'shadowBlink', 'bloodClawBasic'];
          const pick = cycle[bloodWolfKing.nextSkillIdx % cycle.length];

          if (pick === 'shadowBlink' && !rooted && tDist <= 38) {
            bloodWolfKing.nextSkillIdx += 1;
            // 化為殘影瞬間閃到目標身後，0.4 秒後打出一擊（傷害 65）！
            spawnWolfAfterimage(bloodWolfKing.pos, bloodWolfKing.rotY);
            AUDIO.wolfBlink();
            const tRot = prioZ ? prioZ.rotY : player.rotY;
            const bx = targetPos.x - Math.sin(tRot) * 2.8;
            const bz = targetPos.z - Math.cos(tRot) * 2.8;
            bloodWolfKing.pos.x = Math.max(-42, Math.min(42, bx));
            bloodWolfKing.pos.z = Math.max(-412, Math.min(-348, bz));
            bloodWolfKing.pos.y = world.getHeightAt(bloodWolfKing.pos.x, bloodWolfKing.pos.z);
            bloodWolfKing.rotY = Math.atan2(targetPos.x - bloodWolfKing.pos.x, targetPos.z - bloodWolfKing.pos.z);
            bloodWolfKing.state = 'blink_wait';
            bloodWolfKing.stateTimer = 0;
            bloodWolfKing.blinkTargetRef = prioZ || null;
            spawnRingVfx(bloodWolfKing.pos, 0.6, 4.4, 0xff2238, 0.38, 0.2);
            showToast('⚠️ 血狼王【瞬身】閃至背後——0.4 秒後突襲！', 'warn');
          } else if (pick === 'bloodClawCombo') {
            bloodWolfKing.nextSkillIdx += 1;
            bloodWolfKing.state = 'charge_combo';
            bloodWolfKing.stateTimer = 0;
            bloodWolfKing.comboFired = 0;
            AUDIO.wolfHowl();
            showToast('⚠️ 血狼王仰天聚氣——小心【血爪三連擊】（三道 90 傷血爪飛來）！', 'warn');
          } else if (tDist <= skills.bloodClawBasic.reach + 1.2) {
            bloodWolfKing.nextSkillIdx += 1;
            bloodWolfKing.state = 'basic_claw';
            bloodWolfKing.stateTimer = 0;
            bloodWolfKing.clawHitDealt = false;
          } else if (tDist > 10) {
            // 遠距離未進普攻範圍時直接放血爪三連擊
            bloodWolfKing.nextSkillIdx += 1;
            bloodWolfKing.state = 'charge_combo';
            bloodWolfKing.stateTimer = 0;
            bloodWolfKing.comboFired = 0;
            AUDIO.wolfHowl();
          }
        }
      }
    } else if (bloodWolfKing.state === 'basic_claw') {
      // 普攻・血爪（普通狼的兩倍範圍 6.4m，三道巨大血爪痕，傷害 70）
      animState = 'basic_claw';
      bloodWolfKing.stateTimer += dt;
      phasePct = Math.min(1, bloodWolfKing.stateTimer / skills.bloodClawBasic.windup);
      bloodWolfKing.rotY = Math.atan2(tdx, tdz);

      if (!bloodWolfKing.clawHitDealt && phasePct >= 0.48) {
        bloodWolfKing.clawHitDealt = true;
        AUDIO.clawSlash(true);
        spawnClawMarkVfx(bloodWolfKing.pos, bloodWolfKing.rotY, 2.05, 0xff2238);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(bloodWolfKing.pos);
          if (bossVfx) bossVfx.spawnWolfClaw3D(bloodWolfKing.pos, bloodWolfKing.rotY, { radius: 5.6, lines: 4, clockwise: Math.random() > 0.5, color: 0xf43f5e, coreColor: 0xffe4e6 });
          if (bossSfx) bossSfx.playWolfClaw(1.0, pan);
        }
        spawnRingVfx(bloodWolfKing.pos, 1.0, skills.bloodClawBasic.reach, 0xff2b40, 0.38, 0.35);

        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - bloodWolfKing.pos.x, z.pos.z - bloodWolfKing.pos.z) <= skills.bloodClawBasic.reach) {
            damageAllyZombie(z, skills.bloodClawBasic.damage, '血狼王・血爪');
          }
        }
        if (distP <= skills.bloodClawBasic.reach && Math.abs(player.pos.y - bloodWolfKing.pos.y) <= 3.6) {
          damagePlayer(skills.bloodClawBasic.damage, '血狼王・血爪');
        }
      }

      if (bloodWolfKing.stateTimer >= skills.bloodClawBasic.windup) {
        bloodWolfKing.state = 'recover';
        bloodWolfKing.stateTimer = 0;
      }
    } else if (bloodWolfKing.state === 'charge_combo') {
      animState = 'charge_combo';
      bloodWolfKing.stateTimer += dt;
      bloodWolfKing.rotY = Math.atan2(tdx, tdz);
      if (bloodWolfKing.stateTimer >= skills.bloodClawCombo.chargeTime) {
        bloodWolfKing.state = 'exec_combo';
        bloodWolfKing.stateTimer = 0;
        bloodWolfKing.comboFired = 0;
      }
    } else if (bloodWolfKing.state === 'exec_combo') {
      // 連續射出三道血爪痕，每道傷害 90！
      animState = 'basic_claw';
      bloodWolfKing.stateTimer += dt;
      bloodWolfKing.rotY = Math.atan2(tdx, tdz);
      const fireSlot = Math.floor(bloodWolfKing.stateTimer / 0.22);
      if (fireSlot >= bloodWolfKing.comboFired && bloodWolfKing.comboFired < skills.bloodClawCombo.waveCount) {
        bloodWolfKing.comboFired += 1;
        AUDIO.clawSlash(true);
        const origin = new THREE.Vector3(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 1.65, bloodWolfKing.pos.z);
        const dir = new THREE.Vector3(targetPos.x - origin.x, (targetPos.y + 1.2) - origin.y, targetPos.z - origin.z).normalize();
        spawnWolfBloodClawProjectile(origin, dir, skills.bloodClawCombo.damage, skills.bloodClawCombo.speed);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(origin);
          if (bossVfx) bossVfx.spawnWolfClaw3D(bloodWolfKing.pos, bloodWolfKing.rotY, { radius: 4.5, lines: 3, clockwise: bloodWolfKing.comboFired % 2 === 0, color: 0xe11d48, coreColor: 0xffe4e6 });
          if (bossSfx) bossSfx.playWolfClaw(1.2, pan);
        }
      }
      phasePct = (bloodWolfKing.stateTimer % 0.22) / 0.22;
      if (bloodWolfKing.comboFired >= skills.bloodClawCombo.waveCount && bloodWolfKing.stateTimer >= 0.72) {
        bloodWolfKing.state = 'recover';
        bloodWolfKing.stateTimer = 0;
      }
    } else if (bloodWolfKing.state === 'blink_wait') {
      // 瞬身到背後等待 0.4 秒後打出一擊（傷害 65）！
      animState = 'blink_wait';
      bloodWolfKing.stateTimer += dt;
      bloodWolfKing.rotY = Math.atan2(tdx, tdz);
      if (bloodWolfKing.stateTimer >= skills.shadowBlink.delayAfterBlink) {
        AUDIO.clawSlash(true);
        spawnClawMarkVfx(bloodWolfKing.pos, bloodWolfKing.rotY, 1.55, 0xff1e3a);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(targetPos);
          if (bossVfx) bossVfx.spawnWolfBite3D(targetPos, bloodWolfKing.rotY, { scale: 1.25, color: 0xe11d48, coreColor: 0xffe4e6 });
          if (bossSfx) bossSfx.playWolfBite(pan);
        }
        spawnSparkBurst(new THREE.Vector3(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 1.4, bloodWolfKing.pos.z), 0xff2b40, 14, 8);

        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - bloodWolfKing.pos.x, z.pos.z - bloodWolfKing.pos.z) <= skills.shadowBlink.reach) {
            damageAllyZombie(z, skills.shadowBlink.damage, '血狼王・瞬身突襲');
          }
        }
        if (distP <= skills.shadowBlink.reach && Math.abs(player.pos.y - bloodWolfKing.pos.y) <= 3.2) {
          damagePlayer(skills.shadowBlink.damage, '血狼王・瞬身突襲');
        }
        bloodWolfKing.state = 'recover';
        bloodWolfKing.stateTimer = 0;
      }
    } else if (bloodWolfKing.state === 'charge_sky') {
      animState = 'charge_combo';
      bloodWolfKing.stateTimer += dt;
      bloodWolfKing.rotY = Math.atan2(dxP, dzP);
      if (bloodWolfKing.stateTimer >= skills.skyClaw.chargeTime) {
        bloodWolfKing.state = 'exec_sky';
        bloodWolfKing.stateTimer = 0;
        bloodWolfKing.skyStart.copy(bloodWolfKing.pos);
        bloodWolfKing.skyTarget.copy(player.pos);
        AUDIO.dash();
        spawnRingVfx(bloodWolfKing.pos, 0.8, 5.5, 0xff2238, 0.4, 0.2);
      }
    } else if (bloodWolfKing.state === 'exec_sky') {
      // 【天爪】：高空直撲正在御劍的玩家，一爪把玩家從空中拍回地面！
      animState = 'sky_claw';
      bloodWolfKing.stateTimer += dt;
      const dur = skills.skyClaw.flightTime;
      phasePct = Math.min(1, bloodWolfKing.stateTimer / dur);
      if (phasePct < 0.72) {
        bloodWolfKing.skyTarget.copy(player.pos);
      }
      bloodWolfKing.pos.lerpVectors(bloodWolfKing.skyStart, bloodWolfKing.skyTarget, phasePct);
      bloodWolfKing.pos.y += Math.sin(phasePct * Math.PI) * 3.8;
      bloodWolfKing.rotY = Math.atan2(bloodWolfKing.skyTarget.x - bloodWolfKing.pos.x, bloodWolfKing.skyTarget.z - bloodWolfKing.pos.z);

      if (bloodWolfKing.stateTimer >= dur) {
        AUDIO.clawSlash(true);
        AUDIO.bossSlam();
        spawnClawMarkVfx(bloodWolfKing.pos, bloodWolfKing.rotY, 2.2, 0xff1a30);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(bloodWolfKing.pos);
          if (bossVfx) bossVfx.spawnWolfAvatarSlam3D(bloodWolfKing.pos, { radius: 10.5, color: 0xbe123c, coreColor: 0xfecdd3 });
          if (bossSfx) bossSfx.playWolfAvatarSlam(pan);
        }
        const dist3D = bloodWolfKing.pos.distanceTo(player.pos);
        if (dist3D <= skills.skyClaw.radius + 2.2) {
          // 強制擊落御劍狀態回地面！
          if (player.swordFlight || player.flightAltOffset > 0.5) {
            player.swordFlight = false;
            player.flightAltOffset = 0;
            player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
            spawnRingVfx(player.pos, 0.8, 7.5, 0xff2238, 0.65, 0.25);
            camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.95);
            showToast('💥 遭血狼王【天爪】從空中狠狠擊落地面！', 'warn');
          }
          damagePlayer(skills.skyClaw.damage, '血狼王・天爪');
        }
        bloodWolfKing.pos.y = world.getHeightAt(bloodWolfKing.pos.x, bloodWolfKing.pos.z);
        bloodWolfKing.state = 'recover';
        bloodWolfKing.stateTimer = 0;
      }
    } else if (bloodWolfKing.state === 'recover') {
      bloodWolfKing.stateTimer += dt;
      if (bloodWolfKing.stateTimer >= 0.88) {
        bloodWolfKing.state = 'chase';
        bloodWolfKing.skillGapTimer = 0.95;
      }
    }

    // 限制血狼王於黑風山頂區域內活動
    bloodWolfKing.pos.x = Math.max(-44, Math.min(44, bloodWolfKing.pos.x));
    bloodWolfKing.pos.z = Math.max(-414, Math.min(-346, bloodWolfKing.pos.z));
    if (bloodWolfKing.state !== 'exec_sky') {
      world.resolveCollision(bloodWolfKing.pos, 1.35);
      bloodWolfKing.pos.y = world.getHeightAt(bloodWolfKing.pos.x, bloodWolfKing.pos.z);
    }

    md.root.position.copy(bloodWolfKing.pos);
    md.root.rotation.y = bloodWolfKing.rotY;
    window.Entities3D.animateBloodWolfKing(md, { state: animState, moving, phasePct }, dt, elapsed);
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 隱藏洞府 Boss：【血狼神】（HP 15000，位於血狼王左側小道直通的血狼神洞府！）
  // 能力：血氣斬(全空間狂斬 40/劍) | 瞬身 0.2s 法相下撲(400傷) | 普攻魔血斬(500傷+20/s 10秒)
  //      後撤跳 | 召喚狼群(10隻) | 疾影撕咬(狂奔後面前咬下 550傷+20/s 10秒)
  // 擊敗獲得：【狼變身】(獨立狼血，死了變回人形、冷卻 30 秒) ＋ 【血氣斬】！
  // --------------------------------------------------------------------------
  let bloodWolfGod = null;
  const summonedBloodWolves = [];
  const spaceSlashVfx = [];
  const wolfGodAvatars = [];
  const playerBloodQiStorm = {
    active: false,
    center: new THREE.Vector3(),
    timer: 0,
    waveTimer: 0,
    wavesLeft: 0,
    radius: 16.5,
    dmgPerWave: 0
  };

  function spawnSpaceSlashBurst(centerPos, radius, count = 7, isPlayer = false, customColors = null) {
    const colMain = customColors && customColors.main ? customColors.main : (isPlayer ? 0xff3b58 : 0xff162e);
    const colCore = customColors && customColors.core ? customColors.core : (isPlayer ? 0xffe49c : 0xffd0d6);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius * 0.86;
      const len = 7.5 + Math.random() * 11.0;
      const sx = centerPos.x + Math.cos(a) * dist;
      const sz = centerPos.z + Math.sin(a) * dist;
      const sy = centerPos.y + 0.8 + Math.random() * 5.2;

      const grp = new THREE.Group();
      grp.position.set(sx, sy, sz);
      grp.rotation.set(
        (Math.random() - 0.5) * 1.4,
        Math.random() * Math.PI,
        (Math.random() - 0.5) * 1.4
      );
      const outer = new THREE.Mesh(
        new THREE.BoxGeometry(len, 0.26, 0.08),
        new THREE.MeshBasicMaterial({ color: colMain, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(len * 0.92, 0.09, 0.1),
        new THREE.MeshBasicMaterial({ color: colCore, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      grp.add(outer, core);
      scene.add(grp);
      spaceSlashVfx.push({ group: grp, outer, core, life: 0.28, maxLife: 0.28 });
    }
  }

  function spawnWolfGodAvatarDrop(targetPos) {
    const mesh = window.Entities3D.createWolfGodAvatarMesh();
    const gy = world.getHeightAt(targetPos.x, targetPos.z);
    mesh.position.set(targetPos.x, gy + 8.5, targetPos.z);
    mesh.rotation.y = Math.atan2(player.pos.x - targetPos.x, player.pos.z - targetPos.z);
    scene.add(mesh);
    wolfGodAvatars.push({ mesh, startY: gy + 8.5, endY: gy + 0.2, timer: 0, duration: 0.55 });
  }

  function applyBloodBleed(dps, duration) {
    if (state.authorOverrides && state.authorOverrides.godMode) return;
    player.bloodBleedTimer = Math.max(player.bloodBleedTimer || 0, duration);
    addFloatingText(
      new THREE.Vector3(player.pos.x, player.pos.y + 3.0, player.pos.z),
      `🩸 魔血蝕骨 -${dps}/秒 × ${duration}s`,
      '#ff4d66',
      17
    );
  }

  function clearSummonedBloodWolves() {
    while (summonedBloodWolves.length > 0) {
      const w = summonedBloodWolves.pop();
      if (w.meshData && w.meshData.root) scene.remove(w.meshData.root);
    }
  }

  function initBloodWolfGod() {
    const cfg = DATA.ENEMIES.boss_blood_wolf_god;
    const meshData = window.Entities3D.createBloodWolfGodMesh();
    const gx = world.WOLF_GOD_CAVE_CENTER.x;
    const gz = world.WOLF_GOD_CAVE_CENTER.z;
    const gy = world.getHeightAt(gx, gz);
    meshData.root.position.set(gx, gy, gz);
    meshData.root.rotation.y = Math.PI / 2; // 面向洞口東側 (+X)
    scene.add(meshData.root);

    bloodWolfGod = {
      cfg,
      meshData,
      home: new THREE.Vector3(gx, gy, gz),
      pos: new THREE.Vector3(gx, gy, gz),
      rotY: Math.PI / 2,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.0,
      nextSkillIdx: 0,
      hitsSinceRetreat: 0,
      hitDealt: false,
      slashTickTimer: 0,
      avatarTarget: new THREE.Vector3(gx, gy, gz),
      retreatStart: new THREE.Vector3(gx, gy, gz),
      retreatTarget: new THREE.Vector3(gx, gy, gz),
      skyRendCd: 0,
      skyStart: new THREE.Vector3(gx, gy, gz),
      skyTarget: new THREE.Vector3(gx, gy, gz),
      frenzyPoints: [],
      frenzyIdx: 0,
      frenzyAfterimageTick: 0,
      hitFlash: 0,
      rootedTimer: 0,
      slowTimer: 0,
      respawnTimer: 0
    };
  }

  function resetBloodWolfGod() {
    if (!bloodWolfGod) return;
    clearSummonedBloodWolves();
    bloodWolfGod.hp = bloodWolfGod.maxHp;
    bloodWolfGod.alive = true;
    bloodWolfGod.engaged = false;
    bloodWolfGod.state = 'idle';
    bloodWolfGod.stateTimer = 0;
    bloodWolfGod.skillGapTimer = 1.0;
    bloodWolfGod.nextSkillIdx = 0;
    bloodWolfGod.hitsSinceRetreat = 0;
    bloodWolfGod.hitDealt = false;
    bloodWolfGod.skyRendCd = 0;
    bloodWolfGod.rootedTimer = 0;
    bloodWolfGod.slowTimer = 0;
    bloodWolfGod.pos.copy(bloodWolfGod.home);
    bloodWolfGod.rotY = Math.PI / 2;
    bloodWolfGod.meshData.root.visible = true;
    bloodWolfGod.meshData.root.position.copy(bloodWolfGod.pos);
    bloodWolfGod.meshData.root.rotation.y = bloodWolfGod.rotY;
    updateBossHUD();
  }

  function damageSummonedBloodWolf(w, dmg, isCrit = false) {
    if (!w || !w.alive) return;
    w.hp -= dmg;
    w.hitFlash = 0.16;
    AUDIO.hit(isCrit);
    spawnSparkBurst(w.pos, isCrit ? 0xffd25a : 0xff4d66, isCrit ? 9 : 5, 5.5);
    addFloatingText(
      new THREE.Vector3(w.pos.x, w.pos.y + 2.0, w.pos.z),
      `${dmg}`,
      isCrit ? '#ffd859' : '#ffe2e8',
      isCrit ? 20 : 16
    );
    if (w.hp <= 0) {
      w.hp = 0;
      w.alive = false;
      if (w.meshData && w.meshData.root) scene.remove(w.meshData.root);
      pushSoulFromEnemy(w.cfg);
      gainExp(w.cfg.exp, w.cfg.name);
      gainSpiritStones(16, w.pos);
      spawnSparkBurst(w.pos, 0xff2b45, 12, 6.5);
    }
  }

  function damageBloodWolfGod(dmg, isCrit = false) {
    if (!bloodWolfGod || !bloodWolfGod.alive) return;
    if (!bloodWolfGod.engaged) { bloodWolfGod.engaged = true; if (bloodWolfGod.state === 'idle') { bloodWolfGod.state = 'chase'; bloodWolfGod.skillGapTimer = Math.min(bloodWolfGod.skillGapTimer || 0.85, 0.85); } }
    bloodWolfGod.hp -= dmg;
    bloodWolfGod.hitFlash = 0.16;
    bloodWolfGod.hitsSinceRetreat = (bloodWolfGod.hitsSinceRetreat || 0) + 1;
    AUDIO.hit(isCrit);
    spawnSparkBurst(bloodWolfGod.pos, isCrit ? 0xffe066 : 0xff3b58, isCrit ? 14 : 8, 7.5);
    addFloatingText(
      new THREE.Vector3(bloodWolfGod.pos.x, bloodWolfGod.pos.y + 5.2, bloodWolfGod.pos.z),
      `${dmg}`,
      isCrit ? '#ffe066' : '#ffdbe0',
      isCrit ? 26 : 20
    );

    if (bloodWolfGod.hp <= 0) {
      bloodWolfGod.hp = 0;
      bloodWolfGod.alive = false;
      bloodWolfGod.engaged = false;
      bloodWolfGod.respawnTimer = 60.0;
      updateBossHUD();
      startBossDefeatCutscene('blood_wolf_god', bloodWolfGod.pos, bloodWolfGod, () => onBloodWolfGodDefeated());
      return;
    }

    // 被連擊 5 下觸發靈敏【血影後撤跳】！
    if (
      bloodWolfGod.state === 'chase' &&
      (bloodWolfGod.rootedTimer || 0) <= 0 &&
      bloodWolfGod.hitsSinceRetreat >= (bloodWolfGod.cfg.retreatHitThreshold || 5)
    ) {
      bloodWolfGod.hitsSinceRetreat = 0;
      startWolfGodRetreat();
    }
    updateBossHUD();
  }

  function startWolfGodRetreat() {
    if (!bloodWolfGod) return;
    const sk = bloodWolfGod.cfg.skills.backflipRetreat;
    bloodWolfGod.state = 'retreat';
    bloodWolfGod.stateTimer = 0;
    bloodWolfGod.retreatStart.copy(bloodWolfGod.pos);
    const away = new THREE.Vector3(bloodWolfGod.pos.x - player.pos.x, 0, bloodWolfGod.pos.z - player.pos.z);
    if (away.lengthSq() < 0.01) away.set(-1, 0, 0);
    away.normalize();
    const tx = Math.max(-260, Math.min(-170, bloodWolfGod.pos.x + away.x * sk.distance));
    const tz = Math.max(-424, Math.min(-336, bloodWolfGod.pos.z + away.z * sk.distance));
    bloodWolfGod.retreatTarget.set(tx, world.getHeightAt(tx, tz), tz);
    spawnWolfAfterimage(bloodWolfGod.pos, bloodWolfGod.rotY);
    AUDIO.wolfBlink();
  }

  function onBloodWolfGodDefeated() {
    state.wolfGodDefeated = (state.wolfGodDefeated || 0) + 1;
    clearSummonedBloodWolves();
    AUDIO.bossVictory();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.75);
    spawnRingVfx(bloodWolfGod.pos, 1.2, 20.0, 0xff223d, 1.0, 0.3);
    spawnSparkBurst(bloodWolfGod.pos, 0xff4d66, 36, 13.0);

    gainExp(bloodWolfGod.cfg.exp, bloodWolfGod.cfg.name);
    gainSpiritStones(750, bloodWolfGod.pos);

    const drop = DATA.rollBossDrop();
    spawnLootOrb(bloodWolfGod.pos, drop);
    const r = DATA.RARITIES[drop.rarity];

    const firstUnlock = !state.wolfTransformUnlocked || !state.bloodQiSlashUnlocked;
    state.wolfTransformUnlocked = true;
    state.bloodQiSlashUnlocked = true;
    unlockAbility('wolf_transform', true);
    unlockAbility('blood_qi_slash', true);
    markUnsaved();

    if (firstUnlock) {
      showToast(
        '🐺 斬殺隱藏洞府妖神【血狼神】！獲得妖神傳承【狼變身】（獨立狼血 · 戰死自動變回人形 · 冷卻 30s · 快捷鍵 L）與【血氣斬】（空間瘋狂亂斬 · 快捷鍵 Y）！',
        'gold'
      );
      showToast(`🎁 血狼神掉落【${r.name}】${drop.name} ＆ +750 💎靈石！（按 K 開啟能力背包可隨時配置至 1~5 槽位）`, 'loot');
      openBossRewardsModal({
        kicker: '🩸 隱藏洞府・妖神傳承覺醒',
        title: '擊敗【血狼神】獲得新能力！',
        subtitle: '你斬殺黑風山深處的上古妖神，奪得兩大血狼傳承神通！',
        rewards: [
          {
            abilityId: 'wolf_transform',
            icon: '🐺',
            name: '狼變身',
            badge: '✨ 新獲得能力',
            desc: '消耗 60 能量化身為疾速靈狼奔馳撕咬，狼身氣血固定為本體最大血量的 1/10；狼身戰死即自動變回人形且不喪命（冷卻 30 秒 · 快捷鍵 L / 槽位 1~5）！'
          },
          {
            abilityId: 'blood_qi_slash',
            icon: '🩸',
            name: '血氣斬',
            badge: '✨ 新獲得能力',
            desc: '消耗 95 能量於周身 16.5m 展開瘋狂空間血氣亂斬！初開持續 2 秒，累計使用 30 次達【大成】後最多可持續整整 10 秒（冷卻 11 秒 · 快捷鍵 Y / 槽位 1~5）！'
          }
        ],
        footerHtml: `同時掉落戰利品：<strong style="color:${r.color}">【${r.name}】${drop.name}</strong> ＆ +750 💎靈石！`
      });
    } else {
      showToast(`🩸 再次斬殺隱藏洞府妖神【血狼神】！掉落【${r.name}】${drop.name} ＆ +750 💎靈石！`, 'loot');
    }
    updateBossHUD();
    updateHUD();
  }

  function updateSummonedBloodWolves(dt, elapsed) {
    for (let i = summonedBloodWolves.length - 1; i >= 0; i--) {
      const w = summonedBloodWolves[i];
      if (!w.alive) {
        summonedBloodWolves.splice(i, 1);
        continue;
      }
      if (w.attackCd > 0) w.attackCd -= dt;
      if (w.attackAnim > 0) w.attackAnim -= dt;
      if (w.rootedTimer > 0) w.rootedTimer = Math.max(0, w.rootedTimer - dt);
      if (w.slowTimer > 0) w.slowTimer = Math.max(0, w.slowTimer - dt);
      if (w.hitFlash > 0) {
        w.hitFlash -= dt;
        w.meshData.flashMaterials.forEach((mat) => mat.emissive.setHex(w.hitFlash > 0 ? 0xff2238 : 0x3b0810));
      }

      const prioZ = findPriorityZombieTarget(w.pos, 32, null);
      const tPos = prioZ ? prioZ.pos : player.pos;
      const dx = tPos.x - w.pos.x;
      const dz = tPos.z - w.pos.z;
      const dist = Math.hypot(dx, dz);
      let moving = false;
      w.rotY = Math.atan2(dx, dz);

      if (dist > w.cfg.attackRange) {
        if ((w.rootedTimer || 0) <= 0) {
          const spd = w.cfg.moveSpeed * (w.slowTimer > 0 ? 0.55 : 1.0);
          const inv = 1 / Math.max(0.001, dist);
          w.pos.x += dx * inv * spd * dt;
          w.pos.z += dz * inv * spd * dt;
          moving = true;
        }
      } else if (w.attackCd <= 0 && !player.dead) {
        w.attackCd = w.cfg.attackCooldown;
        w.attackAnim = 0.35;
        AUDIO.clawSlash(false);
        spawnClawMarkVfx(w.pos, w.rotY, 1.0, 0xff3b52);
        if (prioZ) {
          damageAllyZombie(prioZ, w.cfg.damage, w.cfg.name);
        } else if (Math.abs(player.pos.y - w.pos.y) <= 2.6) {
          damagePlayer(w.cfg.damage, w.cfg.name);
        }
      }

      w.pos.x = Math.max(-262, Math.min(-162, w.pos.x));
      w.pos.z = Math.max(-426, Math.min(-334, w.pos.z));
      w.pos.y = world.getHeightAt(w.pos.x, w.pos.z);
      w.meshData.root.position.copy(w.pos);
      w.meshData.root.rotation.y = w.rotY;
      window.Entities3D.animateWolf(w.meshData, { moving, leaping: false, attackAnim: w.attackAnim }, dt, elapsed);
    }
  }

  function updateBloodWolfGod(dt, elapsed) {
    // 更新空間血氣斬＆血狼法相視覺特效
    for (let i = spaceSlashVfx.length - 1; i >= 0; i--) {
      const s = spaceSlashVfx[i];
      s.life -= dt;
      const p = Math.max(0, s.life / s.maxLife);
      s.outer.material.opacity = p * 0.92;
      s.core.material.opacity = p * 0.95;
      s.group.scale.x = 1 + (1 - p) * 0.38;
      if (s.life <= 0) {
        scene.remove(s.group);
        spaceSlashVfx.splice(i, 1);
      }
    }
    for (let i = wolfGodAvatars.length - 1; i >= 0; i--) {
      const av = wolfGodAvatars[i];
      av.timer += dt;
      const p = Math.min(1, av.timer / av.duration);
      const ease = 1 - Math.pow(1 - Math.min(1, p * 2.1), 3);
      av.mesh.position.y = av.startY * (1 - ease) + av.endY * ease;
      const fade = p > 0.55 ? 1 - (p - 0.55) / 0.45 : 1;
      av.mesh.traverse((c) => {
        if (c.isMesh && c.material) c.material.opacity = fade * 0.62;
      });
      if (av.timer >= av.duration) {
        scene.remove(av.mesh);
        wolfGodAvatars.splice(i, 1);
      }
    }

    updateSummonedBloodWolves(dt, elapsed);
    if (!bloodWolfGod) return;

    if (!bloodWolfGod.alive) {
      bloodWolfGod.respawnTimer -= dt;
      if (bloodWolfGod.respawnTimer <= 0) {
        resetBloodWolfGod();
      }
      return;
    }

    const md = bloodWolfGod.meshData;
    if (bloodWolfGod.hitFlash > 0) {
      bloodWolfGod.hitFlash -= dt;
      md.flashMaterials.forEach((mat) => mat.emissive.setHex(bloodWolfGod.hitFlash > 0 ? 0xff2238 : 0x3b050e));
    }
    if (bloodWolfGod.rootedTimer > 0) bloodWolfGod.rootedTimer = Math.max(0, bloodWolfGod.rootedTimer - dt);
    if (bloodWolfGod.slowTimer > 0) bloodWolfGod.slowTimer = Math.max(0, bloodWolfGod.slowTimer - dt);
    if ((bloodWolfGod.skyRendCd || 0) > 0) bloodWolfGod.skyRendCd = Math.max(0, bloodWolfGod.skyRendCd - dt);

    const dxP = player.pos.x - bloodWolfGod.pos.x;
    const dzP = player.pos.z - bloodWolfGod.pos.z;
    const distP = Math.hypot(dxP, dzP);
    const inCaveArea = player.pos.x <= -160 && Math.abs(player.pos.z - world.WOLF_GOD_CAVE_CENTER.z) <= 56;

    if (!bloodWolfGod.engaged) {
      window.Entities3D.animateBloodWolfGod(md, { state: 'idle', moving: false, phasePct: 0 }, dt, elapsed);
      if (!player.dead && inCaveArea && distP <= bloodWolfGod.cfg.aggroRange) {
        bloodWolfGod.engaged = true;
        bloodWolfGod.state = 'chase';
        bloodWolfGod.skillGapTimer = 0.85;
        AUDIO.wolfHowl();
        showToast('🩸 踏入【血狼神洞府】！隱藏妖神【血狼神（HP 15000）】血瞳睜開！', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || distP > bloodWolfGod.cfg.leashRange) {
      resetBloodWolfGod();
      return;
    }

    const rooted = (bloodWolfGod.rootedTimer || 0) > 0;
    const spdMult = (bloodWolfGod.slowTimer || 0) > 0 ? 0.58 : 1.0;
    const prioZ = findPriorityZombieTarget(bloodWolfGod.pos, 32, null);
    const targetPos = prioZ ? prioZ.pos : player.pos;
    const tdx = targetPos.x - bloodWolfGod.pos.x;
    const tdz = targetPos.z - bloodWolfGod.pos.z;
    const tDist = Math.hypot(tdx, tdz);
    const skills = bloodWolfGod.cfg.skills;

    let moving = false;
    let animState = 'idle';
    let phasePct = 0;

    if (bloodWolfGod.state === 'chase') {
      bloodWolfGod.rotY = Math.atan2(tdx, tdz);
      if (!rooted && tDist > 5.8) {
        const inv = 1 / Math.max(0.001, tDist);
        bloodWolfGod.pos.x += tdx * inv * bloodWolfGod.cfg.moveSpeed * spdMult * dt;
        bloodWolfGod.pos.z += tdz * inv * bloodWolfGod.cfg.moveSpeed * spdMult * dt;
        moving = true;
      }

      // 防御劍逃課：只要玩家御劍浮空，血狼神會立刻發動【血神墜劍爪】凌空飛撲將玩家從劍上拍落！
      if (!rooted && (player.swordFlight || player.flightAltOffset > 1.8) && (bloodWolfGod.skyRendCd || 0) <= 0) {
        bloodWolfGod.state = 'sky_rend_charge';
        bloodWolfGod.stateTimer = 0;
        bloodWolfGod.skyRendCd = skills.skyRend.cooldown || 3.0;
        bloodWolfGod.skyStart.copy(bloodWolfGod.pos);
        bloodWolfGod.skyTarget.copy(player.pos);
        AUDIO.wolfHowl();
        spawnRingVfx(player.pos, 0.8, 5.2, 0xff1c34, 0.55, 0.2);
        showToast('⚠️ 血狼神鎖定高空目標——發動【血神墜劍爪】，快按 Shift 衝刺閃躲否則將被從飛劍拍落！', 'warn');
        updateBossHUD();
        return;
      }

      bloodWolfGod.skillGapTimer -= dt;
      if (bloodWolfGod.skillGapTimer <= 0) {
        const cycle = ['demonicBloodSlash', 'bloodQiSlash', 'blinkAvatarPounce', 'frenzyBite', 'summonWolfPack', 'demonicBloodSlash'];
        const pick = cycle[bloodWolfGod.nextSkillIdx % cycle.length];
        bloodWolfGod.nextSkillIdx += 1;

        if (pick === 'bloodQiSlash') {
          bloodWolfGod.state = 'charge_blood_qi';
          bloodWolfGod.stateTimer = 0;
          bloodWolfGod.slashTickTimer = 0;
          AUDIO.wolfHowl();
          spawnRingVfx(bloodWolfGod.pos, 1.5, 24.0, 0xff1c34, 0.75, 0.25);
          showToast('🩸 血狼神施展【血氣斬】——整個洞府空間即將被血刃狂斬！', 'warn');
        } else if (pick === 'blinkAvatarPounce' && !rooted) {
          // 瞬身到玩家背後 0.2 秒後法相下撲（傷害 400）！
          spawnWolfAfterimage(bloodWolfGod.pos, bloodWolfGod.rotY);
          AUDIO.wolfBlink();
          const tRot = prioZ ? prioZ.rotY : player.rotY;
          const bx = Math.max(-260, Math.min(-170, targetPos.x - Math.sin(tRot) * 3.4));
          const bz = Math.max(-424, Math.min(-336, targetPos.z - Math.cos(tRot) * 3.4));
          bloodWolfGod.pos.set(bx, world.getHeightAt(bx, bz), bz);
          bloodWolfGod.rotY = Math.atan2(targetPos.x - bx, targetPos.z - bz);
          bloodWolfGod.avatarTarget.copy(targetPos);
          bloodWolfGod.state = 'blink_avatar_wait';
          bloodWolfGod.stateTimer = 0;
          spawnWolfGodAvatarDrop(targetPos);
          spawnRingVfx(targetPos, 0.8, skills.blinkAvatarPounce.radius, 0xff223d, 0.35, 0.2);
          addFloatingText(new THREE.Vector3(bloodWolfGod.pos.x, bloodWolfGod.pos.y + 3.8, bloodWolfGod.pos.z), '瞬身・法相下撲！', '#ff4d66', 20);
        } else if (pick === 'summonWolfPack' && summonedBloodWolves.length < skills.summonWolfPack.maxActive) {
          bloodWolfGod.state = 'summon_pack';
          bloodWolfGod.stateTimer = 0;
          bloodWolfGod.hitDealt = false;
          AUDIO.wolfHowl();
          spawnRingVfx(bloodWolfGod.pos, 1.0, 14.0, 0xff2b45, 0.8, 0.25);
          showToast('🐺 血狼神仰天長嘯——【召喚狼群（10 隻血狼）】湧現洞府！', 'warn');
        } else if (pick === 'frenzyBite' && !rooted) {
          bloodWolfGod.state = 'frenzy_run';
          bloodWolfGod.stateTimer = 0;
          bloodWolfGod.frenzyIdx = 0;
          bloodWolfGod.frenzyAfterimageTick = 0;
          bloodWolfGod.hitDealt = false;
          bloodWolfGod.frenzyPoints = [];
          for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2 + Math.random() * 0.6;
            const r = 18 + Math.random() * 18;
            bloodWolfGod.frenzyPoints.push(new THREE.Vector3(
              Math.max(-258, Math.min(-172, world.WOLF_GOD_CAVE_CENTER.x + Math.cos(ang) * r)),
              world.getHeightAt(world.WOLF_GOD_CAVE_CENTER.x, world.WOLF_GOD_CAVE_CENTER.z),
              Math.max(-422, Math.min(-338, world.WOLF_GOD_CAVE_CENTER.z + Math.sin(ang) * r))
            ));
          }
          AUDIO.wolfHowl();
          showToast('🩸 血狼神發動【疾影撕咬】——極速狂奔逼近準備致命一咬！', 'warn');
        } else {
          // 普攻：魔血斬（500 傷 + 20 持續扣血 10 秒）
          bloodWolfGod.state = 'demonic_slash';
          bloodWolfGod.stateTimer = 0;
          bloodWolfGod.hitDealt = false;
          AUDIO.bossCharge(false);
        }
      }
    } else if (bloodWolfGod.state === 'charge_blood_qi') {
      animState = 'charge_blood_qi';
      bloodWolfGod.stateTimer += dt;
      if (bloodWolfGod.stateTimer >= skills.bloodQiSlash.chargeTime) {
        bloodWolfGod.state = 'exec_blood_qi';
        bloodWolfGod.stateTimer = 0;
        bloodWolfGod.slashTickTimer = 0;
      }
    } else if (bloodWolfGod.state === 'exec_blood_qi') {
      animState = 'exec_blood_qi';
      bloodWolfGod.stateTimer += dt;
      bloodWolfGod.slashTickTimer -= dt;
      if (bloodWolfGod.slashTickTimer <= 0) {
        bloodWolfGod.slashTickTimer = skills.bloodQiSlash.interval;
        AUDIO.bloodQiSlash();
        spawnSpaceSlashBurst(bloodWolfGod.pos, skills.bloodQiSlash.radius, 8, false);
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.22);
        if (prioZ && Math.hypot(prioZ.pos.x - bloodWolfGod.pos.x, prioZ.pos.z - bloodWolfGod.pos.z) <= skills.bloodQiSlash.radius) {
          damageAllyZombie(prioZ, skills.bloodQiSlash.damagePerSlash, '血狼神・血氣斬');
        }
        if (distP <= skills.bloodQiSlash.radius) {
          damagePlayer(skills.bloodQiSlash.damagePerSlash, '血狼神・血氣斬');
        }
      }
      if (bloodWolfGod.stateTimer >= skills.bloodQiSlash.duration) {
        bloodWolfGod.state = 'chase';
        bloodWolfGod.skillGapTimer = 1.15;
      }
    } else if (bloodWolfGod.state === 'blink_avatar_wait') {
      animState = 'demonic_slash';
      bloodWolfGod.stateTimer += dt;
      phasePct = bloodWolfGod.stateTimer / skills.blinkAvatarPounce.delayAfterBlink;
      if (bloodWolfGod.stateTimer >= skills.blinkAvatarPounce.delayAfterBlink) {
        AUDIO.wolfGodAvatar();
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.65);
        spawnRingVfx(bloodWolfGod.avatarTarget, 1.0, skills.blinkAvatarPounce.radius * 1.35, 0xff1c34, 0.65, 0.25);
        spawnSparkBurst(bloodWolfGod.avatarTarget, 0xff3852, 24, 11.0);
        if (prioZ && Math.hypot(prioZ.pos.x - bloodWolfGod.avatarTarget.x, prioZ.pos.z - bloodWolfGod.avatarTarget.z) <= skills.blinkAvatarPounce.radius) {
          damageAllyZombie(prioZ, skills.blinkAvatarPounce.damage, '血狼神・法相下撲');
        }
        if (Math.hypot(player.pos.x - bloodWolfGod.avatarTarget.x, player.pos.z - bloodWolfGod.avatarTarget.z) <= skills.blinkAvatarPounce.radius) {
          damagePlayer(skills.blinkAvatarPounce.damage, '血狼神・法相下撲');
        }
        bloodWolfGod.state = 'chase';
        bloodWolfGod.skillGapTimer = 1.05;
      }
    } else if (bloodWolfGod.state === 'demonic_slash') {
      animState = 'demonic_slash';
      bloodWolfGod.stateTimer += dt;
      const sk = skills.demonicBloodSlash;
      phasePct = Math.min(1, bloodWolfGod.stateTimer / (sk.windup + 0.34));
      bloodWolfGod.rotY = Math.atan2(tdx, tdz);
      if (!bloodWolfGod.hitDealt && bloodWolfGod.stateTimer >= sk.windup) {
        bloodWolfGod.hitDealt = true;
        AUDIO.bossHeavySlam();
        spawnDemonicBloodSlashVfx(bloodWolfGod.pos, bloodWolfGod.rotY, sk.reach);
        spawnClawMarkVfx(bloodWolfGod.pos, bloodWolfGod.rotY, 2.55, 0xff142c);
        spawnSparkBurst(
          new THREE.Vector3(
            bloodWolfGod.pos.x + Math.sin(bloodWolfGod.rotY) * 3.2,
            bloodWolfGod.pos.y + 1.9,
            bloodWolfGod.pos.z + Math.cos(bloodWolfGod.rotY) * 3.2
          ),
          0xff2b45,
          16,
          10.5
        );
        if (prioZ && Math.hypot(prioZ.pos.x - bloodWolfGod.pos.x, prioZ.pos.z - bloodWolfGod.pos.z) <= sk.reach) {
          damageAllyZombie(prioZ, sk.damage, '血狼神・魔血斬');
        } else if (distP <= sk.reach && Math.abs(player.pos.y - bloodWolfGod.pos.y) <= 4.8) {
          damagePlayer(sk.damage, '血狼神・魔血斬');
          applyBloodBleed(sk.bleedDps, sk.bleedDuration);
        }
      }
      if (bloodWolfGod.stateTimer >= sk.windup + 0.38) {
        bloodWolfGod.state = 'chase';
        bloodWolfGod.skillGapTimer = 0.95;
      }
    } else if (bloodWolfGod.state === 'summon_pack') {
      animState = 'summon_pack';
      bloodWolfGod.stateTimer += dt;
      const sk = skills.summonWolfPack;
      if (!bloodWolfGod.hitDealt && bloodWolfGod.stateTimer >= sk.chargeTime) {
        bloodWolfGod.hitDealt = true;
        const need = Math.max(0, sk.maxActive - summonedBloodWolves.length);
        const wolfCfg = DATA.ENEMIES.summoned_blood_wolf;
        for (let k = 0; k < need; k++) {
          const ang = (k / Math.max(1, need)) * Math.PI * 2;
          const r = 10.0 + (k % 3) * 4.5;
          const wx = Math.max(-260, Math.min(-170, bloodWolfGod.pos.x + Math.cos(ang) * r));
          const wz = Math.max(-424, Math.min(-336, bloodWolfGod.pos.z + Math.sin(ang) * r));
          const wy = world.getHeightAt(wx, wz);
          const wMesh = window.Entities3D.createWolfMesh();
          wMesh.root.position.set(wx, wy, wz);
          scene.add(wMesh.root);
          spawnRingVfx(new THREE.Vector3(wx, wy, wz), 0.4, 2.2, 0xff2b45, 0.45, 0.15);
          summonedBloodWolves.push({
            cfg: wolfCfg,
            meshData: wMesh,
            pos: new THREE.Vector3(wx, wy, wz),
            rotY: Math.atan2(player.pos.x - wx, player.pos.z - wz),
            hp: wolfCfg.maxHp,
            maxHp: wolfCfg.maxHp,
            alive: true,
            attackCd: 0.6 + Math.random() * 0.8,
            attackAnim: 0,
            hitFlash: 0,
            rootedTimer: 0,
            slowTimer: 0
          });
        }
      }
      if (bloodWolfGod.stateTimer >= sk.chargeTime + 0.4) {
        bloodWolfGod.state = 'chase';
        bloodWolfGod.skillGapTimer = 1.25;
      }
    } else if (bloodWolfGod.state === 'frenzy_run') {
      animState = 'frenzy_run';
      moving = true;
      bloodWolfGod.stateTimer += dt;
      bloodWolfGod.frenzyAfterimageTick += dt;
      if (bloodWolfGod.frenzyAfterimageTick >= 0.16) {
        bloodWolfGod.frenzyAfterimageTick = 0;
        spawnWolfAfterimage(bloodWolfGod.pos, bloodWolfGod.rotY);
      }
      const wp = bloodWolfGod.frenzyPoints[bloodWolfGod.frenzyIdx % Math.max(1, bloodWolfGod.frenzyPoints.length)];
      if (wp && !rooted) {
        const wdx = wp.x - bloodWolfGod.pos.x;
        const wdz = wp.z - bloodWolfGod.pos.z;
        const wd = Math.hypot(wdx, wdz);
        bloodWolfGod.rotY = Math.atan2(wdx, wdz);
        if (wd < 2.2) {
          bloodWolfGod.frenzyIdx += 1;
        } else {
          bloodWolfGod.pos.x += (wdx / wd) * 26 * dt;
          bloodWolfGod.pos.z += (wdz / wd) * 26 * dt;
        }
      }
      if (bloodWolfGod.stateTimer >= skills.frenzyBite.runDuration) {
        // 瞬閃至玩家正前方一口咬下！
        spawnWolfAfterimage(bloodWolfGod.pos, bloodWolfGod.rotY);
        AUDIO.wolfBlink();
        const tRot = prioZ ? prioZ.rotY : player.rotY;
        const fx = Math.max(-260, Math.min(-170, targetPos.x + Math.sin(tRot) * 3.2));
        const fz = Math.max(-424, Math.min(-336, targetPos.z + Math.cos(tRot) * 3.2));
        bloodWolfGod.pos.set(fx, world.getHeightAt(fx, fz), fz);
        bloodWolfGod.rotY = Math.atan2(targetPos.x - fx, targetPos.z - fz);
        bloodWolfGod.state = 'frenzy_bite';
        bloodWolfGod.stateTimer = 0;
        bloodWolfGod.hitDealt = false;
      }
    } else if (bloodWolfGod.state === 'frenzy_bite') {
      animState = 'frenzy_bite';
      bloodWolfGod.stateTimer += dt;
      const sk = skills.frenzyBite;
      phasePct = Math.min(1, bloodWolfGod.stateTimer / (sk.biteWindup + 0.3));
      if (!bloodWolfGod.hitDealt && bloodWolfGod.stateTimer >= sk.biteWindup) {
        bloodWolfGod.hitDealt = true;
        AUDIO.wolfFrenzyBite();
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.58);
        spawnClawMarkVfx(bloodWolfGod.pos, bloodWolfGod.rotY, 2.2, 0xff162e);
        spawnSparkBurst(targetPos, 0xff2b45, 22, 10.0);
        if (prioZ && Math.hypot(prioZ.pos.x - bloodWolfGod.pos.x, prioZ.pos.z - bloodWolfGod.pos.z) <= sk.reach) {
          damageAllyZombie(prioZ, sk.damage, '血狼神・疾影撕咬');
        } else if (distP <= sk.reach && Math.abs(player.pos.y - bloodWolfGod.pos.y) <= 4.2) {
          damagePlayer(sk.damage, '血狼神・疾影撕咬');
          applyBloodBleed(sk.bleedDps, sk.bleedDuration);
        }
      }
      if (bloodWolfGod.stateTimer >= sk.biteWindup + 0.35) {
        bloodWolfGod.state = 'chase';
        bloodWolfGod.skillGapTimer = 1.05;
      }
    } else if (bloodWolfGod.state === 'sky_rend_charge') {
      animState = 'charge_blood_qi';
      bloodWolfGod.rotY = Math.atan2(player.pos.x - bloodWolfGod.pos.x, player.pos.z - bloodWolfGod.pos.z);
      bloodWolfGod.stateTimer += dt;
      bloodWolfGod.skyTarget.copy(player.pos);
      if (bloodWolfGod.stateTimer >= skills.skyRend.chargeTime) {
        bloodWolfGod.state = 'sky_rend_leap';
        bloodWolfGod.stateTimer = 0;
        bloodWolfGod.skyStart.copy(bloodWolfGod.pos);
        bloodWolfGod.skyTarget.copy(player.pos);
        spawnWolfAfterimage(bloodWolfGod.pos, bloodWolfGod.rotY);
        AUDIO.wolfBlink();
      }
    } else if (bloodWolfGod.state === 'sky_rend_leap') {
      animState = 'frenzy_bite';
      bloodWolfGod.stateTimer += dt;
      const dur = skills.skyRend.flightTime || 0.36;
      const p = Math.min(1, bloodWolfGod.stateTimer / dur);
      const ease = 1 - Math.pow(1 - p, 2);
      bloodWolfGod.skyTarget.lerp(player.pos, Math.min(1, dt * 8));
      bloodWolfGod.pos.x = bloodWolfGod.skyStart.x + (bloodWolfGod.skyTarget.x - bloodWolfGod.skyStart.x) * ease;
      bloodWolfGod.pos.z = bloodWolfGod.skyStart.z + (bloodWolfGod.skyTarget.z - bloodWolfGod.skyStart.z) * ease;
      bloodWolfGod.pos.y = bloodWolfGod.skyStart.y + (bloodWolfGod.skyTarget.y - bloodWolfGod.skyStart.y) * ease + Math.sin(p * Math.PI) * 3.5;
      bloodWolfGod.rotY = Math.atan2(player.pos.x - bloodWolfGod.pos.x, player.pos.z - bloodWolfGod.pos.z);
      if (Math.random() < 0.45) spawnWolfAfterimage(bloodWolfGod.pos, bloodWolfGod.rotY);
      if (p >= 1) {
        const sk = skills.skyRend;
        AUDIO.wolfGodAvatar();
        AUDIO.clawSlash(true);
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.72);
        spawnClawMarkVfx(bloodWolfGod.pos, bloodWolfGod.rotY, 2.8, 0xff162e);
        spawnRingVfx(bloodWolfGod.pos, 1.0, sk.radius * 1.1, 0xff1c34, 0.65, 0.22);
        spawnSparkBurst(bloodWolfGod.pos, 0xff3852, 28, 12.5);
        const hitDist = Math.hypot(player.pos.x - bloodWolfGod.pos.x, player.pos.z - bloodWolfGod.pos.z);
        const hitY = Math.abs(player.pos.y - bloodWolfGod.pos.y);
        if (!player.dead && hitDist <= sk.radius && hitY <= 6.5 && player.dashTimer <= 0 && player.invulnTimer <= 0) {
          if (player.swordFlight || player.flightAltOffset > 0) {
            player.swordFlight = false;
            player.flightAltOffset = 0;
            player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
            AUDIO.swordFlight(false);
            spawnRingVfx(player.pos, 0.8, 6.2, 0xff2b48, 0.65, 0.22);
            addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 3.0, player.pos.z), '💥 被從飛劍拍落！', '#ff4d66', 24);
            showToast('🩸 遭血狼神【血神墜劍爪】凌空拍落飛劍並重創！', 'warn');
          }
          damagePlayer(sk.damage, '血狼神・血神墜劍爪');
          applyBloodBleed(sk.bleedDps, sk.bleedDuration);
        }
        bloodWolfGod.state = 'sky_rend_drop';
        bloodWolfGod.stateTimer = 0;
        bloodWolfGod.skyStart.copy(bloodWolfGod.pos);
      }
    } else if (bloodWolfGod.state === 'sky_rend_drop') {
      animState = 'retreat';
      bloodWolfGod.stateTimer += dt;
      const p = Math.min(1, bloodWolfGod.stateTimer / 0.26);
      const gy = world.getHeightAt(bloodWolfGod.pos.x, bloodWolfGod.pos.z);
      bloodWolfGod.pos.y = bloodWolfGod.skyStart.y * (1 - p * p) + gy * (p * p);
      if (p >= 1) {
        bloodWolfGod.pos.y = gy;
        AUDIO.bossHeavySlam();
        spawnRingVfx(bloodWolfGod.pos, 0.8, 6.5, 0xff2b45, 0.45, 0.2);
        bloodWolfGod.state = 'chase';
        bloodWolfGod.skillGapTimer = 0.85;
      }
    } else if (bloodWolfGod.state === 'retreat') {
      animState = 'retreat';
      bloodWolfGod.stateTimer += dt;
      const dur = skills.backflipRetreat.duration;
      const p = Math.min(1, bloodWolfGod.stateTimer / dur);
      bloodWolfGod.pos.x = bloodWolfGod.retreatStart.x + (bloodWolfGod.retreatTarget.x - bloodWolfGod.retreatStart.x) * p;
      bloodWolfGod.pos.z = bloodWolfGod.retreatStart.z + (bloodWolfGod.retreatTarget.z - bloodWolfGod.retreatStart.z) * p;
      bloodWolfGod.pos.y = world.getHeightAt(bloodWolfGod.pos.x, bloodWolfGod.pos.z) + Math.sin(p * Math.PI) * 3.2;
      bloodWolfGod.rotY = Math.atan2(player.pos.x - bloodWolfGod.pos.x, player.pos.z - bloodWolfGod.pos.z);
      if (p >= 1) {
        bloodWolfGod.state = 'chase';
        bloodWolfGod.skillGapTimer = 0.75;
      }
    }

    if (bloodWolfGod.state !== 'retreat' && bloodWolfGod.state !== 'sky_rend_leap' && bloodWolfGod.state !== 'sky_rend_drop') {
      bloodWolfGod.pos.x = Math.max(-260, Math.min(-170, bloodWolfGod.pos.x));
      bloodWolfGod.pos.z = Math.max(-424, Math.min(-336, bloodWolfGod.pos.z));
      bloodWolfGod.pos.y = world.getHeightAt(bloodWolfGod.pos.x, bloodWolfGod.pos.z);
    }
    md.root.position.copy(bloodWolfGod.pos);
    md.root.rotation.y = bloodWolfGod.rotY;
    window.Entities3D.animateBloodWolfGod(md, { state: animState, moving, phasePct }, dt, elapsed);
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 玩家獲得之妖神神通：【狼變身】(L) 與 【血氣斬】(Y)
  // --------------------------------------------------------------------------
  function exitWolfForm(fromDeath = false) {
    if (!player.wolfForm) return;
    player.wolfForm = false;
    player.wolfHp = 0;
    player.skillWolfTransformCooldown = DATA.PLAYER_BASE.skillWolfTransformCooldown; // 冷卻 30 秒！
    if (player.meshData) player.meshData.root.visible = true;
    if (player.wolfMeshData) player.wolfMeshData.root.visible = false;
    AUDIO.wolfTransform(false);
    spawnRingVfx(player.pos, 0.6, 4.5, 0xff4d66, 0.55, 0.2);
    spawnSparkBurst(player.pos, 0xffe066, 16, 8.0);
    if (fromDeath) {
      player.invulnTimer = 1.15;
      showToast('🐺 狼身氣血耗盡，已自動變回人形！（狼變身進入 30 秒冷卻）', 'gold');
    } else {
      showToast('🐺 已解除【狼變身】恢復人形（冷卻 30 秒）', 'info');
    }
    updateHUD();
  }

  function toggleWolfTransform() {
    if (player.dead || activeModal || tribulationAnim.active) return;
    if (!state.wolfTransformUnlocked) {
      showToast('尚未習得【狼變身】！擊敗黑風山頂左側隱藏洞府 Boss【血狼神】即可獲得！', 'warn');
      return;
    }
    if (player.wolfForm) {
      exitWolfForm(false);
      return;
    }
    if (player.skillWolfTransformCooldown > 0) {
      showToast(`【狼變身】冷卻中（剩餘 ${player.skillWolfTransformCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }
    const cost = DATA.PLAYER_BASE.skillWolfTransformCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【狼變身】需要 ${cost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }
    const stats = getComputedStats();
    const wolfHpCap = Math.max(1, Math.round(stats.maxHp * (DATA.PLAYER_BASE.wolfFormHpRatio || 0.1)));
    player.wolfForm = true;
    player.wolfMaxHp = wolfHpCap;
    player.wolfHp = wolfHpCap;
    if (player.meshData) player.meshData.root.visible = false;
    if (player.wolfMeshData) {
      player.wolfMeshData.root.visible = true;
      player.wolfMeshData.root.position.copy(player.pos);
      player.wolfMeshData.root.rotation.y = player.rotY;
    }
    AUDIO.wolfTransform(true);
    spawnRingVfx(player.pos, 0.6, 5.2, 0xff3b58, 0.62, 0.22);
    spawnSparkBurst(player.pos, 0xff526b, 20, 9.0);
    showToast(`🐺 施展【狼變身】！化身疾速靈狼（狼身氣血固定為本體 1/10：${player.wolfHp} · 戰死即變回人形，冷卻 30s）！`, 'gold');
    updateHUD();
  }

  function performBloodQiSlash() {
    if (player.dead || activeModal || tribulationAnim.active) return;
    if (!state.bloodQiSlashUnlocked) {
      showToast('尚未習得【血氣斬】！擊敗隱藏洞府 Boss【血狼神】即可獲得！', 'warn');
      return;
    }
    if (player.skillBloodQiSlashCooldown > 0) {
      showToast(`【血氣斬】冷卻中（剩餘 ${player.skillBloodQiSlashCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }
    const cost = DATA.PLAYER_BASE.skillBloodQiSlashCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【血氣斬】需要 ${cost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();
    const prevTier = DATA.getBloodQiSlashTier(state.bloodQiSlashUses || 0);
    state.bloodQiSlashUses = (state.bloodQiSlashUses || 0) + 1;
    const tier = DATA.getBloodQiSlashTier(state.bloodQiSlashUses);
    markUnsaved();

    const stats = getComputedStats();
    player.skillBloodQiSlashCooldown = tier.cooldown || DATA.PLAYER_BASE.skillBloodQiSlashCooldown;
    player.castingTimer = 0.42;

    playerBloodQiStorm.active = true;
    playerBloodQiStorm.center.copy(player.pos);
    playerBloodQiStorm.timer = 0;
    playerBloodQiStorm.duration = Math.min(DATA.PLAYER_BASE.skillBloodQiSlashMasterDur || 10.0, tier.duration);
    playerBloodQiStorm.waveTimer = 0;
    playerBloodQiStorm.radius = DATA.PLAYER_BASE.skillBloodQiSlashRadius;
    playerBloodQiStorm.dmgPerWave = Math.max(25, Math.round(stats.attack * DATA.PLAYER_BASE.skillBloodQiSlashWaveMult));

    AUDIO.wolfHowl();
    spawnRingVfx(player.pos, 1.0, playerBloodQiStorm.radius, 0xff2b48, 0.72, 0.25);
    if (prevTier.key !== 'master' && tier.key === 'master') {
      AUDIO.levelUp();
      showToast(`✨ 累計施展 ${state.bloodQiSlashUses} 次！【血氣斬】臻至大成，空間狂斬最多可持續 ${tier.duration} 秒（冷卻同步為 ${tier.cooldown} 秒）！`, 'gold');
    } else {
      const progTxt = tier.nextUses ? `（${state.bloodQiSlashUses}/${tier.nextUses} 次大成）` : '（已大成）';
      showToast(`🩸 施展【${tier.name}・血氣斬】——持續 ${tier.duration} 秒空間血氣狂斬！${progTxt}`, 'gold');
    }
    updateHUD();
  }

  function updatePlayerBloodQiStorm(dt) {
    if (!playerBloodQiStorm.active) return;
    if (player.dead) {
      playerBloodQiStorm.active = false;
      updateHUD();
      return;
    }
    playerBloodQiStorm.timer += dt;
    playerBloodQiStorm.center.copy(player.pos);
    const maxDur = playerBloodQiStorm.duration || 2.0;
    if (playerBloodQiStorm.timer >= maxDur) {
      playerBloodQiStorm.active = false;
      updateHUD();
      return;
    }

    playerBloodQiStorm.waveTimer -= dt;
    if (playerBloodQiStorm.waveTimer <= 0) {
      playerBloodQiStorm.waveTimer = DATA.PLAYER_BASE.skillBloodQiSlashInterval || 0.13;
      const c = playerBloodQiStorm.center;
      const r = playerBloodQiStorm.radius;
      const d = playerBloodQiStorm.dmgPerWave;
      AUDIO.bloodQiSlash();
      spawnSpaceSlashBurst(c, r, 6, true);
      camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.14);

      const inR = (pos, extra = 0) => Math.hypot(pos.x - c.x, pos.z - c.z) <= r + extra && Math.abs(pos.y - c.y) <= 3.6;
      mobs.forEach((m) => { if (m.alive && inR(m.pos, 0.9)) damageMob(m, d, true); });
      summonedCorpses.forEach((sc) => { if (sc.alive && inR(sc.pos, 0.9)) damageSummonedCorpse(sc, d, true); });
      summonedBloodWolves.forEach((sw) => { if (sw.alive && inR(sw.pos, 0.9)) damageSummonedBloodWolf(sw, d, true); });
      if (boss && boss.alive && inR(boss.pos, 1.8)) damageBoss(d, true);
      if (corpseDaoist && corpseDaoist.alive && inR(corpseDaoist.pos, 1.5)) damageCorpseDaoist(d, true);
      if (bloodWolfKing && bloodWolfKing.alive && inR(bloodWolfKing.pos, 2.2)) damageBloodWolfKing(d, true);
      if (bloodWolfGod && bloodWolfGod.alive && inR(bloodWolfGod.pos, 2.2)) damageBloodWolfGod(d, true);
      if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && inR(thousandFaces.pos, 1.6)) damageThousandFaces(d, true);
      if (poisonWidow && poisonWidow.alive && inR(poisonWidow.pos, 1.6)) damagePoisonWidow(d, true);
      if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && inR(ironPalmBoss.pos, 2.2)) damageIronPalmBoss(d, true);
      if (giantTurtleBoss && giantTurtleBoss.alive && inR(giantTurtleBoss.pos, 4.2)) damageGiantTurtleBoss(d, true);
      if (waterKingBoss && waterKingBoss.alive && inR(waterKingBoss.pos, 2.4)) damageWaterKingBoss(d, true);
      if (zhaoWujiBoss && zhaoWujiBoss.alive && inR(zhaoWujiBoss.pos, 2.4)) damageZhaoWujiBoss(d, true);
      if (namelessSoulBoss && namelessSoulBoss.alive && inR(namelessSoulBoss.pos, 2.6)) damageNamelessSoulBoss(d, true);
      ancientWaterSouls.forEach((as) => { if (as.alive && inR(as.pos, 1.2)) damageAncientWaterSoul(as, d, true); });
    }
  }

  // --------------------------------------------------------------------------
  // 大河水域野外 Boss：【河底巨鼋】（HP 30000 · 背負上古石碑的千年老龜！）
  // 能力：萬古亡魂(3000血/200傷) | 水刃(30個×100傷) | 噴泉(0.2s紅圈→飛起一拳打飛→水刃打回→千古水靈水神歐拉歐拉共900傷)
  //      大水刃(體積10倍·700傷) | 海嘯(中心擴散打飛玩家，衝刺可閃躲)
  // 擊敗獲得：水行神通（可潛入水下遺跡）＋ 【大水刃】 ＋ 【水線】(0.5×基傷/s＋擊退·100能/s)！
  // --------------------------------------------------------------------------
  let giantTurtleBoss = null;
  const ancientWaterSouls = [];
  const tsunamiWaves = [];
  const fountainZones = [];
  const fountainEruptionVfx = [];
  const oraPunchVfx = [];

  function spawnFountainEruptionVfx(pos, rad = 4.6) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.62, pos.z);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x3ceeff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xe6ffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const crownMat = new THREE.MeshBasicMaterial({
      color: 0xc8ffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const outerCol = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.max(1.8, rad * 0.52), Math.max(2.6, rad * 0.78), 24, 18, 1, true),
      outerMat
    );
    outerCol.position.y = 12;
    const innerCol = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.max(0.95, rad * 0.25), Math.max(1.5, rad * 0.42), 25.5, 14, 1, true),
      innerMat
    );
    innerCol.position.y = 12.75;
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(Math.max(2.1, rad * 0.56), 0.58, 10, 24),
      crownMat
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 22.8;
    const baseFoam = new THREE.Mesh(
      new THREE.TorusGeometry(Math.max(2.6, rad * 0.76), 0.52, 8, 24),
      crownMat
    );
    baseFoam.rotation.x = Math.PI / 2;
    baseFoam.position.y = 0.55;
    grp.add(outerCol, innerCol, crown, baseFoam);
    grp.scale.set(0.9, 0.08, 0.9);
    scene.add(grp);
    fountainEruptionVfx.push({
      group: grp,
      outerCol,
      innerCol,
      crown,
      outerMat,
      innerMat,
      crownMat,
      age: 0,
      maxAge: 0.95
    });
    spawnRingVfx(pos, 1.0, rad * 1.65, 0x48f2ff, 0.82, 0.24);
    spawnSparkBurst(new THREE.Vector3(pos.x, pos.y + 3.8, pos.z), 0x9effff, 26, 13);
    spawnSparkBurst(new THREE.Vector3(pos.x, pos.y + 11.5, pos.z), 0xe6ffff, 18, 11);
  }

  function createWaterBladeMesh(scale = 1.0, isPlayer = false) {
    const grp = new THREE.Group();
    const arc = Math.PI * 0.84;
    const outerCol = isPlayer ? 0x38f2ff : 0x1ee6ff;
    const coreCol = 0xe0ffff;
    const arcPlane = new THREE.Group();
    arcPlane.rotation.x = Math.PI / 2;

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.14, 8, 22, arc),
      new THREE.MeshBasicMaterial({ color: outerCol, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    rim.rotation.z = Math.PI / 2 - arc / 2;
    arcPlane.add(rim);

    const core = new THREE.Mesh(
      new THREE.TorusGeometry(1.13, 0.06, 6, 18, arc * 0.88),
      new THREE.MeshBasicMaterial({ color: coreCol, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    core.rotation.z = Math.PI / 2 - (arc * 0.88) / 2;
    arcPlane.add(core);

    const glow = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 1.24, 22, 1, Math.PI / 2 - arc / 2, arc),
      new THREE.MeshBasicMaterial({ color: outerCol, transparent: true, opacity: 0.44, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    arcPlane.add(glow);

    grp.add(arcPlane);
    grp.scale.setScalar(scale);
    return grp;
  }

  // 噴泉 0.2s 命中後進入電影演出：巨龜飛起一拳打飛 → 水刃打回 → 召喚千古水靈・水神 歐拉歐拉歐拉（共 900 傷）！
  const fountainOraAnim = {
    active: false,
    timer: 0,
    origin: new THREE.Vector3(),
    turtleOrigin: new THREE.Vector3(),
    flyDir: new THREE.Vector3(),
    punched: false,
    bladedBack: false,
    standSummoned: false,
    oraTick: 0,
    oraCount: 0,
    totalDmgDealt: 0,
    geyserMesh: null,
    standMesh: null,
    bladeMesh: null
  };

  function cleanupFountainOraMeshes() {
    if (fountainOraAnim.geyserMesh) { scene.remove(fountainOraAnim.geyserMesh); fountainOraAnim.geyserMesh = null; }
    if (fountainOraAnim.standMesh) { scene.remove(fountainOraAnim.standMesh); fountainOraAnim.standMesh = null; }
    if (fountainOraAnim.bladeMesh) { scene.remove(fountainOraAnim.bladeMesh); fountainOraAnim.bladeMesh = null; }
    while (oraPunchVfx.length > 0) {
      const p = oraPunchVfx.pop();
      scene.remove(p.mesh);
    }
    const oraEl = document.getElementById('ora-cutscene-overlay');
    if (oraEl) oraEl.classList.add('hidden');
    const cinemaEl = document.getElementById('cinema-overlay');
    if (cinemaEl) cinemaEl.classList.add('hidden');
  }

  function startFountainOraCutscene(geyserPos) {
    if (fountainOraAnim.active || player.dead || !giantTurtleBoss) return;
    cleanupFountainOraMeshes();
    clearHeldInputs();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }

    fountainOraAnim.active = true;
    fountainOraAnim.timer = 0;
    fountainOraAnim.origin.copy(geyserPos);
    fountainOraAnim.turtleOrigin.copy(giantTurtleBoss.pos);
    fountainOraAnim.flyDir.set(
      player.pos.x - giantTurtleBoss.pos.x,
      0,
      player.pos.z - giantTurtleBoss.pos.z
    );
    if (fountainOraAnim.flyDir.lengthSq() < 0.01) fountainOraAnim.flyDir.set(0, 0, 1);
    fountainOraAnim.flyDir.normalize();
    fountainOraAnim.punched = false;
    fountainOraAnim.bladedBack = false;
    fountainOraAnim.standSummoned = false;
    fountainOraAnim.oraTick = 0;
    fountainOraAnim.oraCount = 0;
    fountainOraAnim.totalDmgDealt = 0;

    // 噴天巨型水柱噴泉
    const geyser = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.8, 22, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x48f2ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    geyser.position.set(geyserPos.x, 12.6, geyserPos.z);
    scene.add(geyser);
    fountainOraAnim.geyserMesh = geyser;

    AUDIO.tsunamiRoar();
    spawnRingVfx(geyserPos, 1.0, 9.5, 0x48f2ff, 0.85, 0.22);
    const cinemaEl = document.getElementById('cinema-overlay');
    const subEl = document.getElementById('cinema-subtitle');
    if (cinemaEl) cinemaEl.classList.remove('hidden');
    if (subEl) subEl.textContent = '🌊 腳下大噴泉轟然噴發！河底巨鼋飛身躍上高空——！';
  }

  function updateFountainOraCutscene(dt, elapsed) {
    if (!fountainOraAnim.active || !giantTurtleBoss) return;
    fountainOraAnim.timer += dt;
    const t = fountainOraAnim.timer;
    const o = fountainOraAnim.origin;
    const fd = fountainOraAnim.flyDir;
    const subEl = document.getElementById('cinema-subtitle');
    const oraEl = document.getElementById('ora-cutscene-overlay');
    const oraBig = document.getElementById('ora-big-text');
    const oraSub = document.getElementById('ora-sub-text');

    // 更新飛射的歐拉水神幻影拳頭
    for (let i = oraPunchVfx.length - 1; i >= 0; i--) {
      const p = oraPunchVfx[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.material.opacity = Math.max(0, (p.life / p.maxLife) * 0.88);
      if (p.life <= 0) {
        scene.remove(p.mesh);
        oraPunchVfx.splice(i, 1);
      }
    }

    if (fountainOraAnim.geyserMesh) {
      fountainOraAnim.geyserMesh.rotation.y += dt * 6.5;
      fountainOraAnim.geyserMesh.material.opacity = Math.max(0, 0.78 * (1 - t / 0.85));
    }

    let playerTiltX = 0;

    // 階段 1 (0 ~ 0.24s)：大噴泉瞬間爆發衝天，巨龜同步疾躍騰空！
    if (t < 0.24) {
      const p = t / 0.24;
      const easeOut = 1 - Math.pow(1 - p, 3);
      player.pos.set(o.x, 1.6 + easeOut * 11.4, o.z);
      giantTurtleBoss.pos.set(
        fountainOraAnim.turtleOrigin.x * (1 - easeOut) + (o.x - fd.x * 4.0) * easeOut,
        1.6 + easeOut * 10.9,
        fountainOraAnim.turtleOrigin.z * (1 - easeOut) + (o.z - fd.z * 4.0) * easeOut
      );
      playerTiltX = -0.35 * easeOut;
    } else if (t < 0.48) {
      // 階段 2 (0.24 ~ 0.48s)：巨龜凌空重拳一擊，爆速將玩家轟飛 22 米！
      const p = (t - 0.24) / 0.24;
      const easeOut = 1 - Math.pow(1 - p, 3);
      if (!fountainOraAnim.punched) {
        fountainOraAnim.punched = true;
        AUDIO.bossHeavySlam();
        camCtrl.shakeIntensity = 0.82;
        spawnSparkBurst(player.pos, 0x7efffa, 28, 16);
        spawnRingVfx(player.pos, 0.8, 7.5, 0x80faff, 0.4, 0.18);
        addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.2, player.pos.z), '💥 巨龜重拳轟飛！', '#7efffa', 22);
        if (subEl) subEl.textContent = '💥 河底巨鼋凌空重拳爆轟，瞬間將你打飛！';
      }
      player.pos.set(o.x + fd.x * easeOut * 22, 13.0 + Math.sin(p * Math.PI) * 2.2, o.z + fd.z * easeOut * 22);
      playerTiltX = -0.95;
    } else if (t < 0.74) {
      // 階段 3 (0.48 ~ 0.74s)：巨型水刃疾馳繞後，超高速一刀把玩家狠狠劈打回來！
      const p = (t - 0.48) / 0.26;
      const whip = Math.pow(p, 1.35);
      if (!fountainOraAnim.bladedBack) {
        fountainOraAnim.bladedBack = true;
        AUDIO.waterBlade(true);
        camCtrl.shakeIntensity = 0.65;
        const bm = createWaterBladeMesh(2.8, false);
        bm.position.set(o.x + fd.x * 24, 13.0, o.z + fd.z * 24);
        scene.add(bm);
        fountainOraAnim.bladeMesh = bm;
        spawnSparkBurst(player.pos, 0x48f2ff, 20, 14);
        addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.2, player.pos.z), '🌊 水刃疾斬打回！', '#48f2ff', 22);
        if (subEl) subEl.textContent = '🌊 巨型水刃瞬閃截擊，一刀將你高速劈回巨鼋身前！';
      }
      const back = 1 - whip;
      player.pos.set(o.x + fd.x * back * 22, 13.0 - whip * 4.4, o.z + fd.z * back * 22);
      if (fountainOraAnim.bladeMesh) {
        fountainOraAnim.bladeMesh.position.set(player.pos.x + fd.x * 1.4, player.pos.y, player.pos.z + fd.z * 1.4);
        fountainOraAnim.bladeMesh.rotation.z += dt * 22;
      }
      playerTiltX = 0.85;
    } else if (t < 2.52) {
      // 階段 4 (0.74 ~ 2.52s)：召喚【千古水靈・水神】，承太郎式「歐拉歐拉歐拉歐拉——！！」18 拳共 900 傷！
      if (!fountainOraAnim.standSummoned) {
        fountainOraAnim.standSummoned = true;
        if (fountainOraAnim.bladeMesh) { scene.remove(fountainOraAnim.bladeMesh); fountainOraAnim.bladeMesh = null; }
        const stand = window.Entities3D.createWaterGodStandMesh();
        stand.position.set(o.x - fd.x * 5.2, 6.2, o.z - fd.z * 5.2);
        stand.lookAt(o.x, 7.6, o.z);
        scene.add(stand);
        fountainOraAnim.standMesh = stand;
        AUDIO.tsunamiRoar();
        if (oraEl) oraEl.classList.remove('hidden');
        if (oraSub) oraSub.textContent = '🌊 千古水靈・水神降臨 —— 歐拉歐拉歐拉連打（總計 900 傷）！';
        if (subEl) subEl.textContent = '⚡ 河底巨鼋召喚【千古水靈・水神】——「歐拉歐拉歐拉歐拉歐拉——！！」';
      }

      player.pos.set(
        o.x + (Math.random() - 0.5) * 0.7,
        8.6 + (Math.random() - 0.5) * 0.55,
        o.z + (Math.random() - 0.5) * 0.7
      );
      playerTiltX = -0.22 + (Math.random() - 0.5) * 0.28;

      // 水神左右雙拳超高速輪番猛轟！
      if (fountainOraAnim.standMesh && fountainOraAnim.standMesh.userData) {
        const ud = fountainOraAnim.standMesh.userData;
        ud.armL.position.z = 0.4 + Math.sin(elapsed * 58) * 1.5;
        ud.armR.position.z = 0.4 - Math.sin(elapsed * 58) * 1.5;
        ud.backHalo.rotation.z += dt * 7.5;
      }

      fountainOraAnim.oraTick -= dt;
      if (fountainOraAnim.oraTick <= 0 && fountainOraAnim.oraCount < 18) {
        fountainOraAnim.oraTick = 0.092;
        fountainOraAnim.oraCount += 1;
        AUDIO.oraPunch();
        camCtrl.shakeIntensity = 0.58;

        // 18 拳 × 50 傷 = 精準 900 總傷害！
        const hitDmg = 50;
        fountainOraAnim.totalDmgDealt += hitDmg;
        if (!(state.authorOverrides && state.authorOverrides.godMode)) {
          if (player.wolfForm) {
            player.wolfHp -= hitDmg;
            if (player.wolfHp <= 0) exitWolfForm(true);
          } else {
            player.hp = Math.max(0, player.hp - hitDmg);
          }
          updateHUD();
        }

        // 生成飛射水神拳影
        const fistMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.68, 1.35),
          new THREE.MeshBasicMaterial({ color: 0x80faff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        const sideJitter = (Math.random() - 0.5) * 2.6;
        const yJitter = (Math.random() - 0.5) * 2.2;
        fistMesh.position.set(
          o.x - fd.x * 3.8 + (-fd.z) * sideJitter,
          8.6 + yJitter,
          o.z - fd.z * 3.8 + fd.x * sideJitter
        );
        fistMesh.lookAt(player.pos);
        scene.add(fistMesh);
        oraPunchVfx.push({ mesh: fistMesh, vel: fd.clone().multiplyScalar(32), life: 0.16, maxLife: 0.16 });

        spawnSparkBurst(player.pos, 0x7efffa, 8, 9.5);
        const shouts = ['歐拉！', '歐拉歐拉！', 'ORA！', '歐拉！！'];
        addFloatingText(
          new THREE.Vector3(player.pos.x + (Math.random() - 0.5) * 2.4, player.pos.y + 1.5 + Math.random() * 1.4, player.pos.z),
          `${shouts[fountainOraAnim.oraCount % shouts.length]} -${hitDmg}`,
          '#9bffff',
          21
        );
        if (oraBig) {
          oraBig.textContent = fountainOraAnim.oraCount >= 17 ? '歐 啦 啦 啦 啦 啦 ！！' : '歐 拉 歐 拉 歐 拉 歐 拉 ！！';
        }
      }
    } else {
      // 階段 5 (2.52 ~ 2.86s)：最後一記重拳俐落轟落水面結束演出！
      const p = Math.min(1, (t - 2.52) / 0.34);
      const dropEase = p * p;
      player.pos.set(o.x + fd.x * p * 12, 8.6 * (1 - dropEase) + 1.65 * dropEase, o.z + fd.z * p * 12);
      giantTurtleBoss.pos.set(
        fountainOraAnim.turtleOrigin.x,
        12.5 * (1 - p) + 1.6 * p,
        fountainOraAnim.turtleOrigin.z
      );
      playerTiltX = 0;
      if (t >= 2.86) {
        cleanupFountainOraMeshes();
        fountainOraAnim.active = false;
        player.pos.x = Math.max(-68, Math.min(68, player.pos.x));
        player.pos.z = Math.max(-1552, Math.min(-1425, player.pos.z));
        world.resolveCollision(player.pos, 0.5);
        player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
        player.waterSinkTimer = 0;
        player.waterDrownTick = 0;
        giantTurtleBoss.pos.y = world.getHeightAt(giantTurtleBoss.pos.x, giantTurtleBoss.pos.z);
        giantTurtleBoss.state = 'chase';
        giantTurtleBoss.skillGapTimer = 1.3;
        AUDIO.waterSplash();
        spawnRingVfx(player.pos, 1.0, 8.5, 0x48f2ff, 0.7, 0.2);

        if (player.hp <= 0 && !(state.authorOverrides && state.authorOverrides.godMode)) {
          player.hp = 0;
          player.dead = true;
          player.respawnTimer = 2.8;
          const overlay = document.getElementById('death-overlay');
          if (overlay) overlay.classList.remove('hidden');
          showToast('遭【河底巨鼋・千古水神歐拉連打（900 傷）】重創倒地！', 'warn');
        }
        updateHUD();
      }
    }

    // 同步角色與巨龜模型與動態電影運鏡
    if (player.meshData) {
      player.meshData.root.position.copy(player.pos);
      player.meshData.root.rotation.x = playerTiltX;
    }
    giantTurtleBoss.meshData.root.position.copy(giantTurtleBoss.pos);
    giantTurtleBoss.meshData.root.rotation.y = Math.atan2(fd.x, fd.z);
    window.Entities3D.animateGiantTurtleBoss(
      giantTurtleBoss.meshData,
      { state: t < 0.52 ? 'fountain_stomp' : 'charge_tsunami', moving: false, phasePct: Math.min(1, t / 0.42) },
      dt,
      elapsed
    );
    const camSideX = -fd.z;
    const camSideZ = fd.x;
    camera.position.set(
      player.pos.x + camSideX * 15 + fd.x * 5,
      Math.max(4.5, player.pos.y + 4.5),
      player.pos.z + camSideZ * 15 + fd.z * 5
    );
    camera.lookAt(player.pos.x, player.pos.y + 0.5, player.pos.z);
  }

  function clearAncientWaterSouls() {
    while (ancientWaterSouls.length > 0) {
      const s = ancientWaterSouls.pop();
      if (s.meshData && s.meshData.root) scene.remove(s.meshData.root);
    }
  }

  function clearRiverBossHazards() {
    while (tsunamiWaves.length > 0) {
      const tw = tsunamiWaves.pop();
      scene.remove(tw.group);
    }
    while (fountainZones.length > 0) {
      const fz = fountainZones.pop();
      scene.remove(fz.group);
    }
    while (fountainEruptionVfx.length > 0) {
      const fv = fountainEruptionVfx.pop();
      scene.remove(fv.group);
    }
  }

  function initGiantTurtleBoss() {
    const cfg = DATA.ENEMIES.boss_giant_turtle;
    const meshData = window.Entities3D.createGiantTurtleBossMesh();
    const gx = world.GIANT_TURTLE_CENTER.x;
    const gz = world.GIANT_TURTLE_CENTER.z;
    const gy = world.getHeightAt(gx, gz);
    meshData.root.position.set(gx, gy, gz);
    scene.add(meshData.root);

    giantTurtleBoss = {
      cfg,
      meshData,
      home: new THREE.Vector3(gx, gy, gz),
      pos: new THREE.Vector3(gx, gy, gz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.2,
      nextSkillIdx: 0,
      bladesLeft: 0,
      bladeTick: 0,
      hitDealt: false,
      hitFlash: 0,
      rootedTimer: 0,
      slowTimer: 0,
      respawnTimer: 0
    };
  }

  function resetGiantTurtleBoss() {
    if (!giantTurtleBoss) return;
    clearAncientWaterSouls();
    clearRiverBossHazards();
    giantTurtleBoss.hp = giantTurtleBoss.maxHp;
    giantTurtleBoss.alive = true;
    giantTurtleBoss.engaged = false;
    giantTurtleBoss.state = 'idle';
    giantTurtleBoss.stateTimer = 0;
    giantTurtleBoss.skillGapTimer = 1.2;
    giantTurtleBoss.nextSkillIdx = 0;
    giantTurtleBoss.bladesLeft = 0;
    giantTurtleBoss.rootedTimer = 0;
    giantTurtleBoss.slowTimer = 0;
    giantTurtleBoss.pos.copy(giantTurtleBoss.home);
    giantTurtleBoss.rotY = 0;
    giantTurtleBoss.meshData.root.visible = true;
    giantTurtleBoss.meshData.root.position.copy(giantTurtleBoss.home);
    if (giantTurtleBoss.meshData.body) {
      giantTurtleBoss.meshData.body.position.y = 1.48;
      giantTurtleBoss.meshData.body.rotation.x = 0;
    }
    if (giantTurtleBoss.meshData.head) giantTurtleBoss.meshData.head.rotation.x = 0;
    if (giantTurtleBoss.meshData.jaw) giantTurtleBoss.meshData.jaw.rotation.x = 0;
    if (giantTurtleBoss.meshData.limbs) {
      giantTurtleBoss.meshData.limbs.forEach((leg) => {
        leg.position.y = (leg.userData && leg.userData.baseY !== undefined) ? leg.userData.baseY : 0.05;
        leg.rotation.x = 0;
      });
    }
    updateBossHUD();
  }

  function damageAncientWaterSoul(s, dmg, isCrit = false) {
    if (!s || !s.alive) return;
    s.hp -= dmg;
    s.hitFlash = 0.16;
    AUDIO.hit(isCrit);
    spawnSparkBurst(s.pos, 0x52f7ff, isCrit ? 10 : 6, 6.0);
    addFloatingText(new THREE.Vector3(s.pos.x, s.pos.y + 2.6, s.pos.z), `${dmg}`, isCrit ? '#ffe066' : '#aafbff', isCrit ? 22 : 17);
    if (s.hp <= 0) {
      s.hp = 0;
      s.alive = false;
      if (s.meshData && s.meshData.root) scene.remove(s.meshData.root);
      pushSoulFromEnemy(s.cfg);
      gainExp(s.cfg.exp, s.cfg.name);
      gainSpiritStones(45, s.pos);
      spawnRingVfx(s.pos, 0.5, 3.8, 0x52f7ff, 0.5, 0.2);
    }
  }

  function damageGiantTurtleBoss(dmg, isCrit = false) {
    if (!giantTurtleBoss || !giantTurtleBoss.alive) return;
    if (!giantTurtleBoss.engaged) { giantTurtleBoss.engaged = true; if (!giantTurtleBoss.state || giantTurtleBoss.state === 'idle') { giantTurtleBoss.state = 'chase'; giantTurtleBoss.skillGapTimer = 0.85; } }
    giantTurtleBoss.hp -= dmg;
    giantTurtleBoss.hitFlash = 0.15;
    AUDIO.hit(isCrit);
    spawnSparkBurst(new THREE.Vector3(giantTurtleBoss.pos.x, giantTurtleBoss.pos.y + 2.6, giantTurtleBoss.pos.z), isCrit ? 0xffe066 : 0x52f7ff, isCrit ? 15 : 8, 8.5);
    addFloatingText(new THREE.Vector3(giantTurtleBoss.pos.x, giantTurtleBoss.pos.y + 6.8, giantTurtleBoss.pos.z), `${dmg}`, isCrit ? '#ffe066' : '#c2ffff', isCrit ? 26 : 20);

    if (giantTurtleBoss.hp <= 0) {
      giantTurtleBoss.hp = 0;
      giantTurtleBoss.alive = false;
      giantTurtleBoss.engaged = false;
      giantTurtleBoss.respawnTimer = 65;
      clearRiverBossHazards();
      updateBossHUD();
      startBossDefeatCutscene('giant_turtle', giantTurtleBoss.pos, giantTurtleBoss, () => onGiantTurtleDefeated());
      return;
    }
    updateBossHUD();
  }

  function onGiantTurtleDefeated() {
    state.giantTurtleDefeated = (state.giantTurtleDefeated || 0) + 1;
    clearAncientWaterSouls();
    clearRiverBossHazards();
    AUDIO.bossVictory();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.85);
    spawnRingVfx(giantTurtleBoss.pos, 1.5, 26.0, 0x38f2ff, 1.0, 0.3);
    spawnSparkBurst(new THREE.Vector3(giantTurtleBoss.pos.x, giantTurtleBoss.pos.y + 3.0, giantTurtleBoss.pos.z), 0x7efffa, 42, 14);

    gainExp(giantTurtleBoss.cfg.exp, giantTurtleBoss.cfg.name);
    gainSpiritStones(1200, giantTurtleBoss.pos);
    const drop = DATA.rollBossDrop();
    spawnLootOrb(giantTurtleBoss.pos, drop);
    const r = DATA.RARITIES[drop.rarity];

    const firstClear = !state.waterElementUnlocked;
    state.waterElementUnlocked = true;
    state.giantWaterBladeUnlocked = true;
    state.waterBeamUnlocked = true;
    unlockAbility('giant_water_blade', true);
    unlockAbility('water_beam', true);
    markUnsaved();

    if (firstClear) {
      showToast('🌊 斬殺千年老龜【河底巨鼋】！獲得【水行神通】（現可潛入北方水下遺跡！）、【大水刃】（十倍巨刃 · 快捷鍵 I）與【水線】（每秒 0.5× 基傷＋擊退 · 耗氣 100/秒）！', 'gold');
      showToast(`🎁 河底巨鼋掉落【${r.name}】${drop.name} ＆ +1200 💎靈石！`, 'loot');
      openBossRewardsModal({
        kicker: '🌊 斬殺千年老龜・水行神通覺醒',
        title: '擊敗【河底巨鼋】獲得新能力！',
        subtitle: '你擊破背負上古石碑的千年巨鼋，獲得兩大水行殺招並解開水下遺跡封印！',
        rewards: [
          {
            abilityId: 'giant_water_blade',
            icon: '🌊',
            name: '大水刃',
            badge: '✨ 新獲得能力',
            desc: '消耗 85 能量斬出體積十倍的滔天巨型水刃橫掃前方所有敵人，造成 5.5 倍基礎傷害（冷卻 8.5 秒 · 快捷鍵 I / 槽位 1~5）！'
          },
          {
            abilityId: 'water_beam',
            icon: '💧',
            name: '水線',
            badge: '✨ 新獲得能力',
            desc: '長按對應槽位鍵（1~5）或按住技能鈕，朝滑鼠指向持續噴射高壓水線，落點地板不斷爆出連環小爆炸並附帶強力擊退（每秒 0.5× 基傷 · 耗氣 100/秒）！'
          },
          {
            icon: '🌀',
            name: '水行神通（潛入水下遺跡）',
            badge: '🌊 特殊通行神通',
            isUpgrade: true,
            desc: '已解開極北【水下遺跡漩渦】的空氣牆封印，日後可潛入探索水下龍宮遺跡！'
          }
        ],
        footerHtml: `同時掉落戰利品：<strong style="color:${r.color}">【${r.name}】${drop.name}</strong> ＆ +1200 💎靈石！`
      });
    } else {
      showToast(`🌊 再次擊敗【河底巨鼋】！掉落【${r.name}】${drop.name} ＆ +1200 💎靈石！`, 'loot');
    }
    updateBossHUD();
    updateHUD();
  }

  function updateGiantTurtleBoss(dt, elapsed) {
    // 1. 更新萬古亡魂 (3000血 / 200傷)
    for (let i = ancientWaterSouls.length - 1; i >= 0; i--) {
      const s = ancientWaterSouls[i];
      if (!s.alive) { ancientWaterSouls.splice(i, 1); continue; }
      if (s.attackCd > 0) s.attackCd -= dt;
      if (s.rootedTimer > 0) s.rootedTimer = Math.max(0, s.rootedTimer - dt);
      if (s.hitFlash > 0) {
        s.hitFlash -= dt;
        s.meshData.flashMaterials.forEach((m) => m.emissive.setHex(s.hitFlash > 0 ? 0xffffff : 0x1ea8c9));
      }
      const prioZ = findPriorityZombieTarget(s.pos, 38, null);
      const tPos = prioZ ? prioZ.pos : player.pos;
      const dx = tPos.x - s.pos.x;
      const dz = tPos.z - s.pos.z;
      const dist = Math.hypot(dx, dz);
      s.rotY = Math.atan2(dx, dz);
      if (dist > s.cfg.attackRange && (s.rootedTimer || 0) <= 0) {
        const inv = 1 / Math.max(0.001, dist);
        s.pos.x += dx * inv * s.cfg.moveSpeed * dt;
        s.pos.z += dz * inv * s.cfg.moveSpeed * dt;
      } else if (s.attackCd <= 0 && !player.dead) {
        s.attackCd = s.cfg.attackCooldown;
        AUDIO.waterBlade(false);
        spawnRingVfx(tPos, 0.3, 2.2, 0x52f7ff, 0.35, 0.2);
        if (prioZ) damageAllyZombie(prioZ, s.cfg.damage, s.cfg.name);
        else damagePlayer(s.cfg.damage, s.cfg.name);
      }
      s.pos.y = world.getHeightAt(s.pos.x, s.pos.z);
      s.meshData.root.position.copy(s.pos);
      s.meshData.root.rotation.y = s.rotY;
      if (s.meshData.body) s.meshData.body.position.y = 1.45 + Math.sin(elapsed * 3.5 + i) * 0.22;
      if (s.meshData.halo) s.meshData.halo.rotation.z += dt * 2.5;
    }

    // 2. 更新腳下噴泉紅圈（0.2 秒後大噴泉噴發！）
    for (let i = fountainZones.length - 1; i >= 0; i--) {
      const fz = fountainZones[i];
      fz.timer += dt;
      const pct = Math.min(1, fz.timer / fz.telegraphTime);
      fz.fillDisc.scale.set(pct, pct, 1);
      if (fz.timer >= fz.telegraphTime) {
        const pos = fz.pos.clone();
        const rad = fz.radius;
        scene.remove(fz.group);
        fountainZones.splice(i, 1);

        const dPlayer = Math.hypot(player.pos.x - pos.x, player.pos.z - pos.z);
        if (!player.dead && dPlayer <= rad && player.dashTimer <= 0 && player.invulnTimer <= 0) {
          startFountainOraCutscene(pos);
        } else {
          // 玩家成功閃開紅圈！依然在原地轟然噴出沖天大噴泉水柱特效！
          AUDIO.tsunamiRoar();
          AUDIO.waterSplash();
          camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.35);
          spawnFountainEruptionVfx(pos, rad);
          showToast('💨 驚險躲過【大噴泉・歐拉連打】！', 'gold');
        }
      }
    }

    // 2b. 更新空噴／爆發的沖天大噴泉 3D 水柱特效
    for (let i = fountainEruptionVfx.length - 1; i >= 0; i--) {
      const fv = fountainEruptionVfx[i];
      fv.age += dt;
      const p = fv.age / fv.maxAge;
      if (p < 0.16) {
        const rise = 1 - Math.pow(1 - p / 0.16, 3);
        fv.group.scale.set(0.95 + rise * 0.2, 0.08 + rise * 0.98, 0.95 + rise * 0.2);
      } else {
        const fade = Math.max(0, 1 - (p - 0.16) / 0.84);
        const swell = 1.15 + (1 - fade) * 0.22;
        fv.group.scale.set(swell, Math.max(0.18, 1.06 * (0.35 + fade * 0.65)), swell);
        fv.outerMat.opacity = 0.78 * fade;
        fv.innerMat.opacity = 0.9 * fade;
        fv.crownMat.opacity = 0.85 * fade;
      }
      fv.outerCol.rotation.y += dt * 5.2;
      fv.innerCol.rotation.y -= dt * 7.5;
      fv.crown.rotation.z += dt * 4.0;
      if (fv.age >= fv.maxAge) {
        scene.remove(fv.group);
        fountainEruptionVfx.splice(i, 1);
      }
    }

    // 3. 更新中心擴散【滔天海嘯】（衝刺閃躲可免打飛！）
    for (let i = tsunamiWaves.length - 1; i >= 0; i--) {
      const tw = tsunamiWaves[i];
      const prevR = tw.radius;
      tw.radius += tw.expandSpeed * dt;
      const sc = tw.radius / 4.0;
      tw.group.scale.set(sc, 1 + (tw.radius / tw.maxRadius) * 0.55, sc);
      const fade = Math.max(0, 1 - tw.radius / tw.maxRadius);
      tw.wallMat.opacity = fade * 0.72;
      tw.crestMat.opacity = fade * 0.9;

      if (!tw.hitPlayer && !player.dead) {
        const dp = Math.hypot(player.pos.x - tw.center.x, player.pos.z - tw.center.z);
        if (dp >= prevR - 2.2 && dp <= tw.radius + 2.2 && Math.abs(player.pos.y - tw.center.y) <= 7.5) {
          tw.hitPlayer = true;
          if (player.dashTimer > 0 || player.invulnTimer > 0) {
            showToast('💨 瞬步衝刺穿過【滔天海嘯】！', 'gold');
            addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.6, player.pos.z), '💨 閃過海嘯！', '#80faff', 20);
          } else {
            // 沒衝刺閃躲：被海嘯巨浪狠狠打飛出去！
            const away = new THREE.Vector3(player.pos.x - tw.center.x, 0, player.pos.z - tw.center.z);
            if (away.lengthSq() < 0.01) away.set(0, 0, 1);
            away.normalize();
            player.knockbackVel.copy(away).multiplyScalar(tw.knockbackDist / 0.6);
            player.knockbackTimer = 0.6;
            AUDIO.tsunamiRoar();
            camCtrl.shakeIntensity = 0.72;
            damagePlayer(tw.damage, '河底巨鼋・滔天海嘯');
            addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.8, player.pos.z), '🌊 被海嘯打飛！', '#52f7ff', 22);
          }
        }
      }

      if (tw.radius >= tw.maxRadius) {
        scene.remove(tw.group);
        tsunamiWaves.splice(i, 1);
      }
    }

    if (!giantTurtleBoss) return;
    if (!giantTurtleBoss.alive) {
      giantTurtleBoss.respawnTimer -= dt;
      if (giantTurtleBoss.respawnTimer <= 0) resetGiantTurtleBoss();
      return;
    }

    const md = giantTurtleBoss.meshData;
    if (giantTurtleBoss.hitFlash > 0) {
      giantTurtleBoss.hitFlash -= dt;
      md.flashMaterials.forEach((m) => m.emissive.setHex(giantTurtleBoss.hitFlash > 0 ? 0x52f7ff : 0x000000));
    }
    if (giantTurtleBoss.rootedTimer > 0) giantTurtleBoss.rootedTimer = Math.max(0, giantTurtleBoss.rootedTimer - dt);
    if (giantTurtleBoss.slowTimer > 0) giantTurtleBoss.slowTimer = Math.max(0, giantTurtleBoss.slowTimer - dt);

    const dxP = player.pos.x - giantTurtleBoss.pos.x;
    const dzP = player.pos.z - giantTurtleBoss.pos.z;
    const distP = Math.hypot(dxP, dzP);

    if (!giantTurtleBoss.engaged) {
      window.Entities3D.animateGiantTurtleBoss(md, { state: 'idle', moving: false }, dt, elapsed);
      if (!player.dead && player.pos.z <= -1450 && distP <= giantTurtleBoss.cfg.aggroRange) {
        giantTurtleBoss.engaged = true;
        giantTurtleBoss.state = 'chase';
        giantTurtleBoss.skillGapTimer = 1.1;
        AUDIO.tsunamiRoar();
        showToast('🐢 千年老龜【河底巨鼋（HP 30000）】背負上古石碑破浪現身！', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || distP > giantTurtleBoss.cfg.leashRange) {
      resetGiantTurtleBoss();
      return;
    }

    const rooted = (giantTurtleBoss.rootedTimer || 0) > 0;
    const spdMult = (giantTurtleBoss.slowTimer || 0) > 0 ? 0.58 : 1.0;
    const prioZ = findPriorityZombieTarget(giantTurtleBoss.pos, 42, null);
    const targetPos = prioZ ? prioZ.pos : player.pos;
    const tdx = targetPos.x - giantTurtleBoss.pos.x;
    const tdz = targetPos.z - giantTurtleBoss.pos.z;
    const tDist = Math.hypot(tdx, tdz);
    const skills = giantTurtleBoss.cfg.skills;
    let moving = false;

    // 防呆保護：已開戰時若仍處於 idle，立即切入 chase 開始追擊與施放技能
    if (!giantTurtleBoss.state || giantTurtleBoss.state === 'idle') {
      giantTurtleBoss.state = 'chase';
      giantTurtleBoss.skillGapTimer = Math.min(giantTurtleBoss.skillGapTimer || 0.85, 0.85);
    }

    if (giantTurtleBoss.state === 'chase') {
      giantTurtleBoss.rotY = Math.atan2(tdx, tdz);
      if (!rooted && tDist > 8.5) {
        const inv = 1 / Math.max(0.001, tDist);
        giantTurtleBoss.pos.x += tdx * inv * giantTurtleBoss.cfg.moveSpeed * spdMult * dt;
        giantTurtleBoss.pos.z += tdz * inv * giantTurtleBoss.cfg.moveSpeed * spdMult * dt;
        moving = true;
      }

      giantTurtleBoss.skillGapTimer -= dt;
      if (giantTurtleBoss.skillGapTimer <= 0) {
        const cycle = ['waterBlades', 'fountainOra', 'giantWaterBlade', 'tsunami', 'ancientSoul'];
        const pick = cycle[giantTurtleBoss.nextSkillIdx % cycle.length];
        giantTurtleBoss.nextSkillIdx += 1;

        if (pick === 'ancientSoul' && ancientWaterSouls.length < skills.ancientSoul.maxActive) {
          giantTurtleBoss.state = 'summon_soul';
          giantTurtleBoss.stateTimer = 0;
          giantTurtleBoss.hitDealt = false;
          AUDIO.bellToll();
          showToast('👻 河底巨鼋背上石碑震動——召喚【萬古亡魂（3000 血 · 200 傷）】！', 'warn');
        } else if (pick === 'waterBlades') {
          giantTurtleBoss.state = 'fire_blades';
          giantTurtleBoss.stateTimer = 0;
          giantTurtleBoss.bladesLeft = skills.waterBlades.totalCount; // 共 30 個水刃！
          giantTurtleBoss.bladeTick = 0;
          AUDIO.waterBlade(true);
          showToast('🌊 河底巨鼋發動【三十連水刃】（共 30 道 · 一刀 100 傷）！', 'warn');
        } else if (pick === 'fountainOra') {
          // 前搖：河底巨鼋先高舉雙前足蓄力 0.9 秒，拍下水面瞬間才在玩家腳下引出紅圈噴泉！
          giantTurtleBoss.state = 'fountain_stomp';
          giantTurtleBoss.stateTimer = 0;
          giantTurtleBoss.hitDealt = false;
          AUDIO.bossCharge(true);
          spawnRingVfx(giantTurtleBoss.pos, 1.8, 10.5, 0xff5a6a, 0.85, 0.35);
          showToast('🐢 河底巨鼋高舉雙前足蓄力！即將重拍水面引發【大噴泉】，注意閃避！', 'warn');
        } else if (pick === 'giantWaterBlade') {
          giantTurtleBoss.state = 'charge_giant_blade';
          giantTurtleBoss.stateTimer = 0;
          giantTurtleBoss.hitDealt = false;
          AUDIO.bossCharge(true);
          spawnRingVfx(giantTurtleBoss.pos, 1.5, 10.0, 0x32f5ff, 0.85, 0.35);
          showToast('🌊 河底巨鼋凝聚十倍體積【大水刃（一刀 700 傷）】！', 'warn');
        } else {
          giantTurtleBoss.state = 'charge_tsunami';
          giantTurtleBoss.stateTimer = 0;
          giantTurtleBoss.hitDealt = false;
          AUDIO.tsunamiRoar();
          spawnRingVfx(giantTurtleBoss.pos, 2.0, 14.0, 0x48f2ff, 0.95, 0.35);
          showToast('🌊 河底巨鼋蓄力發動【滔天海嘯】——快按 Shift 衝刺閃躲，否則將被打飛！', 'warn');
        }
      }
    } else if (giantTurtleBoss.state === 'summon_soul') {
      giantTurtleBoss.stateTimer += dt;
      if (!giantTurtleBoss.hitDealt && giantTurtleBoss.stateTimer >= skills.ancientSoul.chargeTime) {
        giantTurtleBoss.hitDealt = true;
        const sCfg = DATA.ENEMIES.ancient_water_soul;
        const sx = giantTurtleBoss.pos.x + (Math.random() - 0.5) * 8;
        const sz = giantTurtleBoss.pos.z + 6;
        const sy = world.getHeightAt(sx, sz);
        const sm = window.Entities3D.createAncientWaterSoulMesh();
        sm.root.position.set(sx, sy, sz);
        scene.add(sm.root);
        spawnRingVfx(new THREE.Vector3(sx, sy, sz), 0.6, 4.5, 0x52f7ff, 0.6, 0.2);
        ancientWaterSouls.push({
          cfg: sCfg,
          meshData: sm,
          pos: new THREE.Vector3(sx, sy, sz),
          rotY: 0,
          hp: sCfg.maxHp,
          maxHp: sCfg.maxHp,
          alive: true,
          attackCd: 1.0,
          hitFlash: 0,
          rootedTimer: 0
        });
      }
      if (giantTurtleBoss.stateTimer >= skills.ancientSoul.chargeTime + 0.45) {
        giantTurtleBoss.state = 'chase';
        giantTurtleBoss.skillGapTimer = 1.25;
      }
    } else if (giantTurtleBoss.state === 'fire_blades') {
      giantTurtleBoss.rotY = Math.atan2(tdx, tdz);
      giantTurtleBoss.bladeTick -= dt;
      if (giantTurtleBoss.bladeTick <= 0 && giantTurtleBoss.bladesLeft > 0) {
        giantTurtleBoss.bladesLeft -= 1;
        giantTurtleBoss.bladeTick = skills.waterBlades.interval;
        AUDIO.waterBlade(false);
        const start = new THREE.Vector3(
          giantTurtleBoss.pos.x + (Math.random() - 0.5) * 6.5,
          giantTurtleBoss.pos.y + 2.0 + Math.random() * 1.4,
          giantTurtleBoss.pos.z + (Math.random() - 0.5) * 4.5
        );
        const aim = new THREE.Vector3(targetPos.x + (Math.random() - 0.5) * 2.2, targetPos.y + 1.2, targetPos.z + (Math.random() - 0.5) * 2.2);
        const dir = aim.sub(start).normalize();
        const mesh = createWaterBladeMesh(1.0, false);
        mesh.position.copy(start);
        mesh.lookAt(start.clone().add(dir));
        scene.add(mesh);
        enemyProjectiles.push({
          kind: 'water_blade',
          label: '河底巨鼋・水刃',
          mesh,
          pos: start,
          dir,
          speed: skills.waterBlades.speed,
          damage: skills.waterBlades.damagePerBlade,
          life: 2.2,
          hitPlayer: false,
          hitZombies: new Set()
        });
      }
      if (giantTurtleBoss.bladesLeft <= 0) {
        giantTurtleBoss.state = 'chase';
        giantTurtleBoss.skillGapTimer = 1.2;
      }
    } else if (giantTurtleBoss.state === 'fountain_stomp') {
      giantTurtleBoss.rotY = Math.atan2(tdx, tdz);
      giantTurtleBoss.stateTimer += dt;
      const windup = skills.fountainOra.stompWindup || 0.9;
      if (!giantTurtleBoss.hitDealt && giantTurtleBoss.stateTimer >= windup) {
        giantTurtleBoss.hitDealt = true;
        AUDIO.bossHeavySlam();
        AUDIO.waterSplash();
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.58);
        spawnRingVfx(giantTurtleBoss.pos, 1.5, 12.5, 0x48f2ff, 0.6, 0.25);

        // 雙腳重拍水面瞬間，在玩家腳下出現紅圈，0.2 秒後大噴泉轟然噴發！
        const fGrp = new THREE.Group();
        const fp = new THREE.Vector3(player.pos.x, 1.68, player.pos.z);
        fGrp.position.copy(fp);
        const rad = skills.fountainOra.radius;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(rad - 0.35, rad, 32),
          new THREE.MeshBasicMaterial({ color: 0xff2b38, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
        );
        ring.rotation.x = -Math.PI / 2;
        const fillDisc = new THREE.Mesh(
          new THREE.CircleGeometry(rad, 32),
          new THREE.MeshBasicMaterial({ color: 0xff3b4d, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
        );
        fillDisc.rotation.x = -Math.PI / 2;
        fillDisc.scale.set(0.05, 0.05, 1);
        fGrp.add(ring, fillDisc);
        scene.add(fGrp);
        fountainZones.push({ group: fGrp, fillDisc, pos: fp, radius: rad, timer: 0, telegraphTime: skills.fountainOra.telegraphTime });
        showToast('💥 巨鼋重掌拍擊水面！腳下出現紅圈 0.2 秒後【大噴泉】噴發，快閃！', 'warn');

        giantTurtleBoss.state = 'cast_fountain';
        giantTurtleBoss.stateTimer = 0;
      }
    } else if (giantTurtleBoss.state === 'cast_fountain') {
      giantTurtleBoss.stateTimer += dt;
      if (giantTurtleBoss.stateTimer >= 0.55) {
        giantTurtleBoss.state = 'chase';
        giantTurtleBoss.skillGapTimer = 1.3;
      }
    } else if (giantTurtleBoss.state === 'charge_giant_blade') {
      giantTurtleBoss.rotY = Math.atan2(tdx, tdz);
      giantTurtleBoss.stateTimer += dt;
      if (!giantTurtleBoss.hitDealt && giantTurtleBoss.stateTimer >= skills.giantWaterBlade.chargeTime) {
        giantTurtleBoss.hitDealt = true;
        AUDIO.waterBlade(true);
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.55);
        const dir = new THREE.Vector3(tdx, 0, tdz).normalize();
        const start = new THREE.Vector3(giantTurtleBoss.pos.x + dir.x * 4.2, giantTurtleBoss.pos.y + 2.4, giantTurtleBoss.pos.z + dir.z * 4.2);
        // 水刃體積十倍的巨型【大水刃】！
        const mesh = createWaterBladeMesh(3.4, false);
        mesh.position.copy(start);
        mesh.lookAt(start.clone().add(dir));
        scene.add(mesh);
        enemyProjectiles.push({
          kind: 'giant_water_blade',
          label: '河底巨鼋・大水刃',
          mesh,
          pos: start,
          dir,
          speed: skills.giantWaterBlade.speed,
          damage: skills.giantWaterBlade.damage,
          life: 2.6,
          hitPlayer: false,
          hitZombies: new Set()
        });
      }
      if (giantTurtleBoss.stateTimer >= skills.giantWaterBlade.chargeTime + 0.5) {
        giantTurtleBoss.state = 'chase';
        giantTurtleBoss.skillGapTimer = 1.25;
      }
    } else if (giantTurtleBoss.state === 'charge_tsunami') {
      giantTurtleBoss.stateTimer += dt;
      if (!giantTurtleBoss.hitDealt && giantTurtleBoss.stateTimer >= skills.tsunami.chargeTime) {
        giantTurtleBoss.hitDealt = true;
        AUDIO.tsunamiRoar();
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.72);
        const twG = new THREE.Group();
        twG.position.set(giantTurtleBoss.pos.x, 1.65, giantTurtleBoss.pos.z);
        const wallMat = new THREE.MeshBasicMaterial({ color: 0x1cc8ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
        const crestMat = new THREE.MeshBasicMaterial({ color: 0xdcffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.4, 5.2, 32, 1, true), wallMat);
        wall.position.y = 2.6;
        const crest = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.52, 8, 32), crestMat);
        crest.rotation.x = Math.PI / 2;
        crest.position.y = 5.1;
        twG.add(wall, crest);
        scene.add(twG);
        tsunamiWaves.push({
          group: twG,
          wallMat,
          crestMat,
          center: giantTurtleBoss.pos.clone(),
          radius: 4.0,
          maxRadius: skills.tsunami.maxRadius,
          expandSpeed: skills.tsunami.expandSpeed,
          damage: skills.tsunami.damage,
          knockbackDist: skills.tsunami.knockbackDist,
          hitPlayer: false
        });
      }
      if (giantTurtleBoss.stateTimer >= skills.tsunami.chargeTime + 0.55) {
        giantTurtleBoss.state = 'chase';
        giantTurtleBoss.skillGapTimer = 1.35;
      }
    }

    giantTurtleBoss.pos.x = Math.max(-72, Math.min(72, giantTurtleBoss.pos.x));
    giantTurtleBoss.pos.z = Math.max(-1556, Math.min(-1452, giantTurtleBoss.pos.z));
    giantTurtleBoss.pos.y = world.getHeightAt(giantTurtleBoss.pos.x, giantTurtleBoss.pos.z);
    md.root.position.copy(giantTurtleBoss.pos);
    md.root.rotation.y = giantTurtleBoss.rotY;
    const turtlePhasePct = giantTurtleBoss.state === 'fountain_stomp'
      ? Math.min(1, giantTurtleBoss.stateTimer / (skills.fountainOra.stompWindup || 0.9))
      : 0;
    window.Entities3D.animateGiantTurtleBoss(md, { state: giantTurtleBoss.state, moving, phasePct: turtlePhasePct }, dt, elapsed);
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 潛入水下龍宮遺跡 ／ 上浮返回浩瀚大河 ／ 破水浮上【青雲宗・外門】3D 專屬過場動畫！
  // --------------------------------------------------------------------------
  const waterTransitionAnim = {
    active: false,
    mode: "dive", // "dive" | "dive_from_qingyun" | "surface_river" | "surface_qingyun"
    timer: 0,
    phase1Triggered: false,
    phase2Triggered: false,
    phase3Triggered: false,
    bubbleTick: 0,
    startRotY: 0,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    vfxGroup: null,
    vortexCone: null,
    ringOuter: null,
    ringInner: null,
    helixA: null,
    helixB: null,
    bubbles: [],
    splashShards: []
  };

  function setWaterTransitionScreenFx(active, dir, tintOp, streakOp, flashOp, isGold) {
    const fxEl = document.getElementById("water-transition-fx");
    if (!fxEl) return;
    if (!active) {
      fxEl.classList.add("hidden");
      fxEl.classList.remove("dir-up", "dir-down", "gold-theme");
      return;
    }
    fxEl.classList.remove("hidden");
    fxEl.classList.toggle("dir-down", dir === "down");
    fxEl.classList.toggle("dir-up", dir === "up");
    fxEl.classList.toggle("gold-theme", Boolean(isGold));
    const tintEl = document.getElementById("water-fx-tint");
    const streakEl = document.getElementById("water-fx-streaks");
    const flashEl = document.getElementById("water-fx-flash");
    if (tintEl) tintEl.style.opacity = String(Math.max(0, Math.min(1, tintOp)));
    if (streakEl) streakEl.style.opacity = String(Math.max(0, Math.min(1, streakOp)));
    if (flashEl) flashEl.style.opacity = String(Math.max(0, Math.min(1, flashOp)));
  }

  function cleanupWaterTransitionVfx() {
    if (waterTransitionAnim.vfxGroup) {
      scene.remove(waterTransitionAnim.vfxGroup);
      waterTransitionAnim.vfxGroup = null;
      waterTransitionAnim.vortexCone = null;
      waterTransitionAnim.ringOuter = null;
      waterTransitionAnim.ringInner = null;
      waterTransitionAnim.helixA = null;
      waterTransitionAnim.helixB = null;
    }
    for (let i = 0; i < waterTransitionAnim.bubbles.length; i++) {
      scene.remove(waterTransitionAnim.bubbles[i].mesh);
    }
    waterTransitionAnim.bubbles = [];
    for (let i = 0; i < waterTransitionAnim.splashShards.length; i++) {
      scene.remove(waterTransitionAnim.splashShards[i].mesh);
    }
    waterTransitionAnim.splashShards = [];
    setWaterTransitionScreenFx(false, "down", 0, 0, 0, false);
  }

  function spawnWaterTransitionBubbles(origin, count, colorHex, dirSign) {
    const col = colorHex || 0xa6f9ff;
    const sign = dirSign || 1;
    for (let i = 0; i < count; i++) {
      const r = 0.14 + Math.random() * 0.26;
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 7), mat);
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.55 + Math.random() * 2.4;
      mesh.position.set(
        origin.x + Math.cos(ang) * rad,
        origin.y + (Math.random() - 0.35) * 2.8,
        origin.z + Math.sin(ang) * rad
      );
      scene.add(mesh);
      waterTransitionAnim.bubbles.push({
        mesh,
        mat,
        vy: sign * (6.0 + Math.random() * 8.5),
        swirlAng: ang,
        swirlSpd: (Math.random() < 0.5 ? 1 : -1) * (2.8 + Math.random() * 3.8),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45
      });
    }
  }

  // 3D 立體破水水花王冠（入水沈下／破水浮上瞬間轟然綻放！）
  function spawnSplashCrown(origin, scale, colorHex, accentHex) {
    const sc = scale || 1.0;
    const count = 14;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const col = accentHex && i % 3 === 0 ? accentHex : (colorHex || 0x86f8ff);
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.42 * sc, (2.2 + Math.random() * 1.4) * sc, 6),
        mat
      );
      const rad = (1.1 + Math.random() * 0.7) * sc;
      mesh.position.set(origin.x + Math.cos(ang) * rad, origin.y + 0.35, origin.z + Math.sin(ang) * rad);
      mesh.rotation.z = -Math.cos(ang) * 0.48;
      mesh.rotation.x = Math.sin(ang) * 0.48;
      scene.add(mesh);
      const outSpd = (5.2 + Math.random() * 4.5) * sc;
      waterTransitionAnim.splashShards.push({
        mesh,
        mat,
        vx: Math.cos(ang) * outSpd,
        vy: (10.5 + Math.random() * 6.5) * sc,
        vz: Math.sin(ang) * outSpd,
        life: 0,
        maxLife: 0.68 + Math.random() * 0.25
      });
    }
    spawnRingVfx(new THREE.Vector3(origin.x, origin.y + 0.12, origin.z), 0.9 * sc, 8.8 * sc, colorHex || 0x62f7ff, 0.78, 0.26);
    if (accentHex) {
      spawnRingVfx(new THREE.Vector3(origin.x, origin.y + 0.25, origin.z), 0.7 * sc, 6.4 * sc, accentHex, 0.7, 0.22);
    }
  }

  function startWaterTransitionCutscene(mode, endPos) {
    if (waterTransitionAnim.active) return;
    clearHeldInputs();
    closeModals();
    cleanupWaterTransitionVfx();
    stopWaterBeam();

    player.waterSinkTimer = 0;
    player.waterDrownTick = 0;
    player.dashTimer = 0;
    player.knockbackTimer = 0;
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }

    waterTransitionAnim.active = true;
    waterTransitionAnim.mode = mode;
    waterTransitionAnim.timer = 0;
    waterTransitionAnim.phase1Triggered = false;
    waterTransitionAnim.phase2Triggered = false;
    waterTransitionAnim.phase3Triggered = false;
    waterTransitionAnim.bubbleTick = 0;
    waterTransitionAnim.startRotY = player.rotY;
    waterTransitionAnim.startPos.copy(player.pos);
    waterTransitionAnim.endPos.copy(endPos);

    const isQingyun = mode === "surface_qingyun" || mode === "dive_from_qingyun";
    const isDive = mode === "dive" || mode === "dive_from_qingyun";
    const g = new THREE.Group();
    const coneMat = new THREE.MeshBasicMaterial({
      color: isQingyun ? 0x62f7ff : 0x3ce8ff,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(isDive ? 0.65 : 2.75, isDive ? 2.75 : 0.75, 5.2, 20, 1, true),
      coneMat
    );
    cone.position.y = 1.6;
    g.add(cone);

    const ringOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.1, 8, 28),
      new THREE.MeshBasicMaterial({
        color: 0x72f8ff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    ringOuter.rotation.x = Math.PI * 0.44;
    ringOuter.position.y = 1.3;
    g.add(ringOuter);

    const ringInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.32, 0.085, 8, 24),
      new THREE.MeshBasicMaterial({
        color: isQingyun ? 0xffe484 : 0x45d8ff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    ringInner.rotation.x = -Math.PI * 0.36;
    ringInner.position.y = 2.1;
    g.add(ringInner);

    // 雙螺旋纏身水流環帶
    const helixA = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.07, 6, 24, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({ color: 0xb6ffff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    helixA.rotation.x = Math.PI * 0.3;
    helixA.position.y = 0.8;
    g.add(helixA);

    const helixB = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.07, 6, 24, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({ color: isQingyun ? 0xffe484 : 0x52e8ff, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    helixB.rotation.x = -Math.PI * 0.3;
    helixB.rotation.y = Math.PI;
    helixB.position.y = 2.4;
    g.add(helixB);

    g.position.copy(player.pos);
    scene.add(g);
    waterTransitionAnim.vfxGroup = g;
    waterTransitionAnim.vortexCone = cone;
    waterTransitionAnim.ringOuter = ringOuter;
    waterTransitionAnim.ringInner = ringInner;
    waterTransitionAnim.helixA = helixA;
    waterTransitionAnim.helixB = helixB;

    AUDIO.diveUnderwater();
    AUDIO.waterSplash();
    spawnRingVfx(player.pos, 0.8, 6.2, isQingyun ? 0xffe484 : 0x46f2ff, 0.65, 0.22);
    spawnWaterTransitionBubbles(player.pos, 20, isQingyun ? 0xd9fff8 : 0x9cf8ff, isDive ? 1 : 1);

    const cinemaEl = document.getElementById("cinema-overlay");
    const topBar = document.querySelector("#cinema-overlay .cinema-bar.top");
    const subEl = document.getElementById("cinema-subtitle");
    if (cinemaEl) cinemaEl.classList.remove("hidden");
    if (mode === "dive") {
      if (topBar) topBar.textContent = "🌀 躍 身 沈 下 · 潛 入 龍 宮 🌀";
      if (subEl) subEl.textContent = "「氣沉丹田、躍身破波——憑水行神通潛入萬丈深海！」";
    } else if (mode === "dive_from_qingyun") {
      if (topBar) topBar.textContent = "🌀 湧 泉 返 潛 · 重 歸 深 海 🌀";
      if (subEl) subEl.textContent = "「縱身躍入青雲碧波湧泉——順水脈靈流潛返水下龍宮！」";
    } else if (mode === "surface_river") {
      if (topBar) topBar.textContent = "🌊 破 水 浮 上 · 重 返 大 河 🌊";
      if (subEl) subEl.textContent = "「划浪御流、氣泡簇擁——自海底龍宮疾升破水而出！」";
    } else {
      if (topBar) topBar.textContent = "🌊 乘 浪 破 海 · 浮 上 青 雲 宗 🌊";
      if (subEl) subEl.textContent = "「水龍捲升、衝破深海穹頂——自青雲碧波湧泉破水登臨！」";
    }
  }

  function updateWaterTransitionCutscene(dt, elapsed) {
    if (!waterTransitionAnim.active) return;
    waterTransitionAnim.timer += dt;
    const t = waterTransitionAnim.timer;
    const mode = waterTransitionAnim.mode;
    const sp = waterTransitionAnim.startPos;
    const ep = waterTransitionAnim.endPos;
    const subEl = document.getElementById("cinema-subtitle");

    // 更新氣泡上升動畫
    for (let i = waterTransitionAnim.bubbles.length - 1; i >= 0; i--) {
      const b = waterTransitionAnim.bubbles[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        scene.remove(b.mesh);
        waterTransitionAnim.bubbles.splice(i, 1);
        continue;
      }
      b.swirlAng += b.swirlSpd * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.x += Math.cos(b.swirlAng) * 1.5 * dt;
      b.mesh.position.z += Math.sin(b.swirlAng) * 1.5 * dt;
      const lp = b.life / b.maxLife;
      b.mat.opacity = 0.82 * (1 - lp);
      const sc = 1 + lp * 0.6;
      b.mesh.scale.set(sc, sc, sc);
    }

    // 更新 3D 水花王冠飛濺水柱
    for (let i = waterTransitionAnim.splashShards.length - 1; i >= 0; i--) {
      const sh = waterTransitionAnim.splashShards[i];
      sh.life += dt;
      if (sh.life >= sh.maxLife) {
        scene.remove(sh.mesh);
        waterTransitionAnim.splashShards.splice(i, 1);
        continue;
      }
      sh.vy -= 26.0 * dt;
      sh.mesh.position.x += sh.vx * dt;
      sh.mesh.position.y += sh.vy * dt;
      sh.mesh.position.z += sh.vz * dt;
      const lp = sh.life / sh.maxLife;
      sh.mat.opacity = 0.88 * (1 - lp);
      const sc = 1 + lp * 0.4;
      sh.mesh.scale.set(sc, Math.max(0.25, 1.15 - lp * 0.7), sc);
    }

    waterTransitionAnim.bubbleTick += dt;
    if (waterTransitionAnim.bubbleTick >= 0.065) {
      waterTransitionAnim.bubbleTick = 0;
      spawnWaterTransitionBubbles(player.pos, 6, mode === "surface_qingyun" ? 0xe4fff8 : 0x9ef8ff, 1);
    }

    let camTarget = new THREE.Vector3();
    let lookTarget = new THREE.Vector3();
    let waterAnimPose = { phase: "dive_sink", p: 0 };

    if (mode === "dive" || mode === "dive_from_qingyun") {
      const fromQy = mode === "dive_from_qingyun";
      const poolX = fromQy && world && world.QINGYUN_SPIRIT_POOL ? world.QINGYUN_SPIRIT_POOL.x : sp.x;
      const poolZ = fromQy && world && world.QINGYUN_SPIRIT_POOL ? world.QINGYUN_SPIRIT_POOL.z : sp.z;
      const surfaceY = fromQy ? 10.0 : sp.y;

      if (t < 0.48) {
        // 階段 1 (0 ~ 0.48s)：屈膝躍身起跳 → 流線頭朝下優雅扎入水面！
        const p = t / 0.48;
        waterAnimPose = { phase: "dive_leap", p };
        const leapArc = Math.sin(p * Math.PI) * 2.1;
        const diveDip = p > 0.65 ? ((p - 0.65) / 0.35) * 1.4 : 0;
        const px = sp.x * (1 - p) + poolX * p;
        const pz = sp.z * (1 - p) + poolZ * p;
        player.pos.set(px, surfaceY + leapArc - diveDip, pz);
        player.rotY = waterTransitionAnim.startRotY;
        camTarget.set(px + 7.2, surfaceY + 4.4 - diveDip * 0.4, pz + 9.2);
        lookTarget.set(px, player.pos.y + 1.0, pz);
        setWaterTransitionScreenFx(true, "down", p * 0.18, 0, p > 0.8 ? (p - 0.8) * 3.5 : 0, fromQy);
      } else if (t < 1.22) {
        // 階段 2 (0.48 ~ 1.22s)：破水轟濺水花王冠 → 氣泡翻湧下沉萬丈幽藍！
        if (!waterTransitionAnim.phase1Triggered) {
          waterTransitionAnim.phase1Triggered = true;
          AUDIO.waterSplash();
          camCtrl.shakeIntensity = 0.28;
          spawnSplashCrown(new THREE.Vector3(poolX, surfaceY, poolZ), 1.25, 0x6ef8ff, fromQy ? 0xffe484 : null);
          spawnWaterTransitionBubbles(new THREE.Vector3(poolX, surfaceY, poolZ), 24, 0xa8faff, 1);
          if (subEl) subEl.textContent = "「水花四濺、氣泡翻湧——御水下沉，深入龍宮幽藍秘境！」";
        }
        const p = (t - 0.48) / 0.74;
        const e = p * p * (3 - 2 * p);
        waterAnimPose = { phase: "dive_sink", p };
        player.pos.set(poolX, surfaceY - 1.4 - e * 9.8, poolZ);
        player.rotY = waterTransitionAnim.startRotY + p * Math.PI * 1.25;
        camTarget.set(poolX + Math.sin(p * 1.3) * 8.5, surfaceY + 2.5 - e * 6.5, poolZ + 9.8);
        lookTarget.set(player.pos.x, player.pos.y + 1.0, player.pos.z);
        const flashFade = Math.max(0, 1 - p * 3.4);
        setWaterTransitionScreenFx(true, "down", 0.42 + e * 0.45, 0.75, flashFade * 0.78, fromQy);
      } else if (t < 1.84) {
        // 階段 3 (1.22 ~ 1.84s)：穿過水下龍宮透光穹頂，在氣泡與光束中飄然下沉至海底！
        if (!waterTransitionAnim.phase2Triggered) {
          waterTransitionAnim.phase2Triggered = true;
          AUDIO.waterSplash();
          spawnRingVfx(new THREE.Vector3(ep.x, ep.y + 16.0, ep.z), 1.0, 8.2, 0x3cf2ff, 0.7, 0.24);
          spawnWaterTransitionBubbles(new THREE.Vector3(ep.x, ep.y + 14.5, ep.z), 22, 0x8efcff, 1);
          if (subEl) subEl.textContent = "「萬丈碧波盡收眼底——緩緩降落【水下龍宮遺跡】！」";
        }
        const p = (t - 1.22) / 0.62;
        const e = 1 - Math.pow(1 - p, 2.0);
        waterAnimPose = { phase: "dive_sink", p };
        player.pos.set(ep.x, ep.y + 15.8 * (1 - e) + 1.2 * e, ep.z);
        player.rotY = (fromQy ? 0 : Math.PI) + (1 - e) * Math.PI * 1.1;
        camTarget.set(ep.x + (1 - e) * 4.5, player.pos.y + 4.4, ep.z + (fromQy ? -11.5 : 11.5));
        lookTarget.set(ep.x, player.pos.y + 1.1, ep.z + (fromQy ? 6.0 : -6.0));
        setWaterTransitionScreenFx(true, "down", 0.72 * (1 - p * 0.55), 0.55 * (1 - p), 0, fromQy);
      } else if (t < 2.15) {
        // 階段 4 (1.84 ~ 2.15s)：展開雙臂減速，足尖輕點海底沙床穩穩落地！
        if (!waterTransitionAnim.phase3Triggered) {
          waterTransitionAnim.phase3Triggered = true;
          AUDIO.waterSplash();
          spawnRingVfx(ep, 0.8, 7.2, 0x48f4ff, 0.72, 0.22);
          spawnSparkBurst(new THREE.Vector3(ep.x, ep.y + 1.4, ep.z), 0x8efcff, 22, 9.5);
        }
        const p = Math.min(1, (t - 1.84) / 0.31);
        waterAnimPose = { phase: "dive_land", p };
        player.pos.set(ep.x, ep.y + 1.2 * (1 - p), ep.z);
        player.rotY = fromQy ? 0 : Math.PI;
        camTarget.set(ep.x + 2.0 * (1 - p), ep.y + 5.2, ep.z + (fromQy ? -11.5 : 11.5));
        lookTarget.set(ep.x, ep.y + 1.6, ep.z + (fromQy ? 5.0 : -5.0));
        setWaterTransitionScreenFx(true, "down", 0.32 * (1 - p), 0, 0, fromQy);
      } else {
        waterTransitionAnim.active = false;
        cleanupWaterTransitionVfx();
        const cinemaEl = document.getElementById("cinema-overlay");
        if (cinemaEl) cinemaEl.classList.add("hidden");
        player.waterWalk = false;
        player.waterSinkTimer = 0;
        player.waterTransitionCd = 2.6;
        player.pos.copy(ep);
        player.rotY = fromQy ? 0 : Math.PI;
        camCtrl.yaw = fromQy ? Math.PI : 0;
        markUnsaved();
        updateHUD();
        showToast(
          fromQy
            ? "🌀 已由【青雲碧波湧泉】潛返【水下龍宮遺跡】！（踏入北端水渦可再度破水浮上青雲宗）"
            : "🌀 已憑【水行神通】潛入【水下龍宮遺跡】！前方遍布會水線的水人與小 Boss【水人王】！（南側水渦回大河／北側光柱浮上青雲宗）",
          "gold"
        );
        return;
      }
    } else if (mode === "surface_river") {
      if (t < 0.92) {
        // 階段 1 (0 ~ 0.92s)：雙手划浪御流、雙腿有力蹬水，從 -18m 深海直衝海面波光！
        const p = t / 0.92;
        const e = p * p * (3 - 2 * p);
        waterAnimPose = { phase: "surface_rise", p };
        player.pos.set(sp.x, sp.y + e * 22.0, sp.z);
        player.rotY = waterTransitionAnim.startRotY + p * Math.PI * 1.6;
        camTarget.set(sp.x + 8.5, Math.min(sp.y + 16.0, player.pos.y + 2.2), sp.z + 10.5);
        lookTarget.set(player.pos.x, player.pos.y + 1.5, player.pos.z);
        setWaterTransitionScreenFx(true, "up", 0.65 * (1 - p * 0.45), 0.78, p > 0.82 ? ((p - 0.82) / 0.18) * 0.85 : 0, false);
      } else if (t < 1.78) {
        // 階段 2 (0.92 ~ 1.78s)：轟然衝破大河水面！水花王冠沖天綻放＋凌空 360° 翻躍！
        if (!waterTransitionAnim.phase2Triggered) {
          waterTransitionAnim.phase2Triggered = true;
          AUDIO.waterSplash();
          AUDIO.swordFlight(true);
          camCtrl.shakeIntensity = 0.36;
          spawnSplashCrown(new THREE.Vector3(ep.x, ep.y, ep.z - 2.5), 1.45, 0x62f7ff, 0xe4ffff);
          spawnSparkBurst(new THREE.Vector3(ep.x, ep.y + 2.2, ep.z - 2.0), 0xa8f9ff, 34, 13);
          if (subEl) subEl.textContent = "「轟然破水騰空、翻身踏浪——重返【浩瀚大河水域】！」";
        }
        const p = (t - 0.92) / 0.86;
        waterAnimPose = { phase: "surface_breach", p };
        const arcY = ep.y + Math.sin(p * Math.PI) * 6.4;
        player.pos.set(ep.x, arcY, ep.z - 2.8 * (1 - p));
        player.rotY = (1 - p) * Math.PI * 0.5;
        camTarget.set(ep.x + 9.8, ep.y + 5.8 + Math.sin(p * Math.PI) * 2.2, ep.z + 11.8);
        lookTarget.set(player.pos.x, player.pos.y + 1.1, player.pos.z);
        const flashFade = Math.max(0, 1 - p * 3.0);
        setWaterTransitionScreenFx(true, "up", 0.25 * (1 - p), 0.35 * (1 - p), flashFade * 0.9, false);
      } else if (t < 2.15) {
        // 階段 3 (1.78 ~ 2.15s)：輕功水上飄點波輕落，腳下碧藍水環盪開！
        if (!waterTransitionAnim.phase3Triggered) {
          waterTransitionAnim.phase3Triggered = true;
          AUDIO.waterSplash();
          spawnRingVfx(ep, 0.8, 7.6, 0x52f7ff, 0.72, 0.22);
        }
        const p = Math.min(1, (t - 1.78) / 0.37);
        waterAnimPose = { phase: "surface_land", p };
        player.pos.copy(ep);
        player.rotY = 0;
        camTarget.set(ep.x + 5.0 * (1 - p), ep.y + 5.4, ep.z + 11.2);
        lookTarget.set(ep.x, ep.y + 1.6, ep.z);
        setWaterTransitionScreenFx(false, "up", 0, 0, 0, false);
      } else {
        waterTransitionAnim.active = false;
        cleanupWaterTransitionVfx();
        const cinemaEl = document.getElementById("cinema-overlay");
        if (cinemaEl) cinemaEl.classList.add("hidden");
        player.waterWalk = true;
        player.waterSinkTimer = 0;
        player.waterTransitionCd = 2.6;
        player.pos.copy(ep);
        player.rotY = 0;
        camCtrl.yaw = Math.PI;
        markUnsaved();
        updateHUD();
        showToast("🌊 已破水浮出返回【浩瀚大河水域】（已自動開啟輕功水上飄）！", "gold");
        return;
      }
    } else {
      // mode === "surface_qingyun"：水下龍宮北端破海疾升 → 自【青雲碧波湧泉】破水騰空降臨青雲宗外門！
      const vx = world && world.QINGYUN_SURFACE_VORTEX ? world.QINGYUN_SURFACE_VORTEX.x : 0;
      const vz = world && world.QINGYUN_SURFACE_VORTEX ? world.QINGYUN_SURFACE_VORTEX.z : -1880;
      const poolX = world && world.QINGYUN_SPIRIT_POOL ? world.QINGYUN_SPIRIT_POOL.x : 0;
      const poolZ = world && world.QINGYUN_SPIRIT_POOL ? world.QINGYUN_SPIRIT_POOL.z : -1940;
      if (t < 1.05) {
        // 階段 1 (0 ~ 1.05s)：捲入北端金青水柱，划水乘浪自 -18m 深海疾速浮上衝向海面穹頂！
        const p = t / 1.05;
        const e = p * p * (3 - 2 * p);
        waterAnimPose = { phase: "surface_rise", p };
        const px = sp.x * (1 - e) + vx * e;
        const pz = sp.z * (1 - e) + vz * e;
        const py = sp.y * (1 - e) + 4.8 * e;
        player.pos.set(px, py, pz);
        player.rotY = Math.PI + p * Math.PI * 2.0;
        camTarget.set(px + 9.5, Math.min(3.2, py + 2.6), pz + 12.2);
        lookTarget.set(px, py + 1.6, pz);
        setWaterTransitionScreenFx(true, "up", 0.68 * (1 - p * 0.35), 0.85, p > 0.82 ? ((p - 0.82) / 0.18) * 0.92 : 0, true);
      } else if (t < 2.05) {
        // 階段 2 (1.05 ~ 2.05s)：自青雲山門前【青雲碧波湧泉】轟然破水沖天！金青水花王冠＋凌空翻躍降臨山門！
        if (!waterTransitionAnim.phase2Triggered) {
          waterTransitionAnim.phase2Triggered = true;
          AUDIO.waterSplash();
          AUDIO.swordFlight(true);
          camCtrl.shakeIntensity = 0.45;
          spawnSplashCrown(new THREE.Vector3(poolX, 10.1, poolZ), 1.75, 0x62f7ff, 0xffe484);
          spawnSparkBurst(new THREE.Vector3(poolX, 12.8, poolZ), 0x8efcff, 42, 16);
          if (subEl) subEl.textContent = "「自【青雲碧波湧泉】轟然破水飛躍——踏浪登臨【青雲宗・外門山門】！」";
        }
        const p = (t - 1.05) / 1.0;
        const e = p * p * (3 - 2 * p);
        waterAnimPose = { phase: "surface_breach", p };
        const px = poolX * (1 - e) + ep.x * e;
        const pz = poolZ * (1 - e) + ep.z * e;
        const py = 10.0 + Math.sin(p * Math.PI) * 9.2;
        player.pos.set(px, py, pz);
        player.rotY = Math.PI;
        camTarget.set(px + 12.5 * (1 - e * 0.48), py + 3.6, pz + 14.5);
        lookTarget.set(px, py + 0.8, pz - 10.0);
        const flashFade = Math.max(0, 1 - p * 2.8);
        setWaterTransitionScreenFx(true, "up", 0.24 * (1 - p), 0.42 * (1 - p), flashFade * 0.95, true);
      } else if (t < 2.50) {
        // 階段 3 (2.05 ~ 2.50s)：英雄式屈膝穩落青雲外門白玉廣場，金青雙波盪開！
        if (!waterTransitionAnim.phase3Triggered) {
          waterTransitionAnim.phase3Triggered = true;
          AUDIO.bossHeavySlam();
          camCtrl.shakeIntensity = 0.34;
          spawnRingVfx(ep, 1.0, 9.8, 0xffe484, 0.78, 0.26);
          spawnRingVfx(ep, 0.8, 7.4, 0x52f7ff, 0.68, 0.22);
          spawnSparkBurst(new THREE.Vector3(ep.x, ep.y + 1.6, ep.z), 0xa8f9ff, 32, 12);
        }
        const p = Math.min(1, (t - 2.05) / 0.45);
        waterAnimPose = { phase: "surface_land", p };
        player.pos.copy(ep);
        player.rotY = Math.PI;
        camTarget.set(ep.x + 6.5 * (1 - p), ep.y + 5.6, ep.z + 12.5);
        lookTarget.set(ep.x, ep.y + 2.0, ep.z - 14.0);
        setWaterTransitionScreenFx(false, "up", 0, 0, 0, true);
      } else {
        waterTransitionAnim.active = false;
        cleanupWaterTransitionVfx();
        const cinemaEl = document.getElementById("cinema-overlay");
        if (cinemaEl) cinemaEl.classList.add("hidden");
        player.waterWalk = false;
        player.waterSinkTimer = 0;
        player.waterTransitionCd = 2.8;
        player.pos.copy(ep);
        player.rotY = Math.PI;
        camCtrl.yaw = 0;
        markUnsaved();
        updateHUD();
        showToast("🌊 已破水浮上【青雲宗・外門山門】！前方有御劍青雲弟子與外門長老【趙無極】鎮守山門！（踏入身後碧波湧泉可潛返水下龍宮）", "gold");
        return;
      }
    }

    // 同步玩家（含狼變身）全身專屬下潛／上浮動作姿態 + 水流漩渦護罩旋轉
    const md = player.meshData;
    if (player.wolfForm && player.wolfMeshData) {
      player.wolfMeshData.root.visible = true;
      md.root.visible = false;
      player.wolfMeshData.root.position.copy(player.pos);
      player.wolfMeshData.root.rotation.y = player.rotY;
      window.Entities3D.animateWolf(player.wolfMeshData, { moving: false, leaping: true, attackAnim: 0 }, dt, elapsed);
    } else {
      if (player.wolfMeshData) player.wolfMeshData.root.visible = false;
      md.root.visible = true;
      md.root.position.copy(player.pos);
      md.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        md,
        {
          moving: false,
          speedRatio: 1.3,
          attackTimer: 0,
          comboStep: 0,
          dashTimer: 0,
          castingTimer: 0,
          swordFlight: false,
          flipTimer: 0,
          execPose: null,
          waterAnim: waterAnimPose
        },
        dt,
        elapsed
      );
    }

    if (waterTransitionAnim.vfxGroup) {
      waterTransitionAnim.vfxGroup.position.copy(player.pos);
      if (waterTransitionAnim.vortexCone) waterTransitionAnim.vortexCone.rotation.y += dt * 8.2;
      if (waterTransitionAnim.ringOuter) waterTransitionAnim.ringOuter.rotation.z += dt * 6.5;
      if (waterTransitionAnim.ringInner) waterTransitionAnim.ringInner.rotation.z -= dt * 8.8;
      if (waterTransitionAnim.helixA) {
        waterTransitionAnim.helixA.rotation.y += dt * 9.5;
        waterTransitionAnim.helixA.position.y = 1.4 + Math.sin(elapsed * 7.5) * 0.65;
      }
      if (waterTransitionAnim.helixB) {
        waterTransitionAnim.helixB.rotation.y -= dt * 9.5;
        waterTransitionAnim.helixB.position.y = 1.4 - Math.sin(elapsed * 7.5) * 0.65;
      }
    }

    camera.position.lerp(camTarget, Math.min(1, dt * 8.5));
    camera.lookAt(lookTarget);
  }

  function diveIntoUnderwaterWorld() {
    if (player.dead || activeModal || waterTransitionAnim.active || !world || !world.UNDERWATER_ENTRY_POS) return;
    if (!state.waterElementUnlocked) {
      showToast("🔒 尚未獲得【水行神通】，請先擊敗【河底巨鼋】方可安全潛入水下遺跡！", "warn");
      return;
    }
    player.waterWalk = false;
    const ep = world.UNDERWATER_ENTRY_POS;
    startWaterTransitionCutscene("dive", new THREE.Vector3(ep.x, world.getHeightAt(ep.x, ep.z), ep.z));
  }

  function diveFromQingyunPool() {
    if (player.dead || activeModal || waterTransitionAnim.active || !world) return;
    player.waterWalk = false;
    const uwNorthZ = -1862;
    startWaterTransitionCutscene("dive_from_qingyun", new THREE.Vector3(0, world.getHeightAt(0, uwNorthZ), uwNorthZ));
  }

  function surfaceFromUnderwaterWorld() {
    if (player.dead || activeModal || waterTransitionAnim.active || !world || !world.UNDERWATER_RUIN_POS) return;
    const rp = world.UNDERWATER_RUIN_POS;
    startWaterTransitionCutscene("surface_river", new THREE.Vector3(rp.x, world.getHeightAt(rp.x, rp.z), rp.z + 10));
  }

  function surfaceToQingyunSect() {
    if (player.dead || activeModal || waterTransitionAnim.active || !world) return;
    const wkCleared = (state.waterKingDefeated || 0) > 0 || Boolean(state.hasLegendaryTrident);
    if (!wkCleared) {
      showToast("🔒 北端破水上浮水渦尚被封印！請先擊敗水下小 Boss【水人王】方可浮上【青雲宗・外門】！", "warn");
      return;
    }
    const qyZ = -1949;
    startWaterTransitionCutscene("surface_qingyun", new THREE.Vector3(0, world.getHeightAt(0, qyZ), qyZ));
  }

  // --------------------------------------------------------------------------
  // 水下龍宮小 Boss：【水人王】（HP 5000 · 攻擊力 300 · 拿三叉戟丟人＆搓人！）
  // 擊敗後獲得傳奇武器【海皇・傳奇三叉戟】（連點兩下丟出去會自己飛回來！）並打通通往【青雲宗外門】之路！
  // --------------------------------------------------------------------------
  let waterKingBoss = null;
  let kingThrownTrident = null;

  function initWaterKingBoss() {
    if (!world || !world.WATER_KING_CENTER) return;
    const cfg = DATA.ENEMIES.boss_water_king;
    const meshData = window.Entities3D.createWaterKingBossMesh();
    const wx = world.WATER_KING_CENTER.x;
    const wz = world.WATER_KING_CENTER.z;
    const wy = world.getHeightAt(wx, wz);
    meshData.root.position.set(wx, wy, wz);
    scene.add(meshData.root);

    waterKingBoss = {
      cfg,
      meshData,
      home: new THREE.Vector3(wx, wy, wz),
      pos: new THREE.Vector3(wx, wy, wz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.0,
      nextSkillIdx: 0,
      hasTrident: true,
      hitDealt: false,
      hitFlash: 0,
      rootedTimer: 0,
      slowTimer: 0,
      respawnTimer: 0
    };
  }

  function clearWaterKingTrident() {
    if (kingThrownTrident) {
      if (kingThrownTrident.mesh) scene.remove(kingThrownTrident.mesh);
      kingThrownTrident = null;
    }
    if (waterKingBoss) waterKingBoss.hasTrident = true;
  }

  function resetWaterKingBoss() {
    if (!waterKingBoss) return;
    clearWaterKingTrident();
    waterKingBoss.hp = waterKingBoss.maxHp;
    waterKingBoss.alive = true;
    waterKingBoss.engaged = false;
    waterKingBoss.state = 'idle';
    waterKingBoss.stateTimer = 0;
    waterKingBoss.skillGapTimer = 1.0;
    waterKingBoss.nextSkillIdx = 0;
    waterKingBoss.hasTrident = true;
    waterKingBoss.rootedTimer = 0;
    waterKingBoss.slowTimer = 0;
    waterKingBoss.pos.copy(waterKingBoss.home);
    waterKingBoss.rotY = 0;
    waterKingBoss.meshData.root.visible = true;
    waterKingBoss.meshData.root.position.copy(waterKingBoss.home);
    updateBossHUD();
  }

  function damageWaterKingBoss(dmg, isCrit = false) {
    if (!waterKingBoss || !waterKingBoss.alive) return;
    if (!waterKingBoss.engaged) { waterKingBoss.engaged = true; if (!waterKingBoss.state || waterKingBoss.state === 'idle') { waterKingBoss.state = 'chase'; waterKingBoss.skillGapTimer = 0.85; } }
    waterKingBoss.hp -= dmg;
    waterKingBoss.hitFlash = 0.15;
    AUDIO.hit(isCrit);
    spawnSparkBurst(new THREE.Vector3(waterKingBoss.pos.x, waterKingBoss.pos.y + 2.2, waterKingBoss.pos.z), isCrit ? 0xffe066 : 0x52f7ff, isCrit ? 12 : 7, 7.5);
    addFloatingText(new THREE.Vector3(waterKingBoss.pos.x, waterKingBoss.pos.y + 4.4, waterKingBoss.pos.z), `${dmg}`, isCrit ? '#ffe066' : '#a8ffff', isCrit ? 24 : 19);

    if (waterKingBoss.hp <= 0) {
      waterKingBoss.hp = 0;
      waterKingBoss.alive = false;
      waterKingBoss.engaged = false;
      waterKingBoss.respawnTimer = 50;
      clearWaterKingTrident();
      updateBossHUD();
      startBossDefeatCutscene('water_king', waterKingBoss.pos, waterKingBoss, () => onWaterKingDefeated());
      return;
    }
    updateBossHUD();
  }

  function onWaterKingDefeated() {
    state.waterKingDefeated = (state.waterKingDefeated || 0) + 1;
    AUDIO.bossVictory();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.72);
    spawnRingVfx(waterKingBoss.pos, 1.2, 18.0, 0x48f2ff, 0.9, 0.3);
    spawnSparkBurst(new THREE.Vector3(waterKingBoss.pos.x, waterKingBoss.pos.y + 2.4, waterKingBoss.pos.z), 0xffd55c, 34, 12);

    gainExp(waterKingBoss.cfg.exp, waterKingBoss.cfg.name);
    gainSpiritStones(1400, waterKingBoss.pos);
    const drop = DATA.rollBossDrop();
    spawnLootOrb(waterKingBoss.pos, drop);
    const r = DATA.RARITIES[drop.rarity];

    const firstClear = !state.hasLegendaryTrident;
    if (firstClear) {
      state.hasLegendaryTrident = true;
      const trident = DATA.createLegendaryWaterTrident();
      const alreadyHas = state.inventory.some((i) => i.id === trident.id) || (state.equipped.weapon && state.equipped.weapon.id === trident.id);
      if (!alreadyHas) {
        addItemToInventory(trident, false);
      }
      if (!state.equipped.weapon || state.equipped.weapon.rarity !== 'mythic') {
        equipItem(trident.id);
      }
      markUnsaved();
      showToast('🔱 斬殺水下小 Boss【水人王】！獲得【海皇・傳奇三叉戟】（連點兩下丟出去會自動飛回來！）並打通通往【青雲宗外門】之路！', 'gold');
      openBossRewardsModal({
        kicker: '🔱 水下龍宮突破・傳奇神兵奪手',
        title: '擊敗【水人王】獲得傳奇三叉戟！',
        subtitle: '水下龍宮的登仙白玉長階已正式解除封鎖，一路向北即可踏入【青雲宗・外門】！',
        rewards: [
          {
            icon: '🔱',
            name: '海皇・傳奇三叉戟（傳說武器 · 攻擊 +50%）',
            badge: '✨ 傳奇專屬神兵',
            desc: '裝備後快速連點滑鼠左鍵兩下（或連按空白鍵兩下），即可將三叉戟猛力擲出貫穿沿途敵人（2.4× 傷害），飛至極限距離後會自動迴旋飛回手中並造成二次貫穿傷害（2.0× 傷害）！'
          },
          {
            icon: '☁️',
            name: '正式開放前往【青雲宗・外門】',
            badge: '🔓 新區域解鎖',
            isUpgrade: true,
            desc: '水人王身後的空氣牆已解除！沿北方白玉登仙階即可進入青雲宗外門廣場（小心 3000 血、殘血 30% 會御劍飛天的青雲弟子！）。'
          }
        ],
        footerHtml: `同時掉落戰利品：<strong style="color:${r.color}">【${r.name}】${drop.name}</strong> ＆ +1400 💎靈石！（按 B 可隨時在裝備行囊切換【海皇・傳奇三叉戟】）`
      });
    } else {
      markUnsaved();
      showToast(`🔱 再次擊敗【水人王】！掉落【${r.name}】${drop.name} ＆ +1400 💎靈石！`, 'loot');
    }
    updateBossHUD();
    updateHUD();
  }

  function updateWaterKingBoss(dt, elapsed) {
    if (kingThrownTrident) {
      const kt = kingThrownTrident;
      if (kt.phase === 'out') {
        const step = kt.speed * dt;
        kt.pos.addScaledVector(kt.dir, step);
        kt.traveled += step;
        if (kt.traveled >= kt.maxDist) {
          kt.phase = 'return';
          kt.hitPlayerReturn = false;
        }
      } else {
        const target = waterKingBoss && waterKingBoss.alive
          ? new THREE.Vector3(waterKingBoss.pos.x, waterKingBoss.pos.y + 2.2, waterKingBoss.pos.z)
          : kt.origin;
        const toKing = target.clone().sub(kt.pos);
        const dBack = toKing.length();
        if (dBack < 2.2 || !waterKingBoss || !waterKingBoss.alive) {
          scene.remove(kt.mesh);
          kingThrownTrident = null;
          if (waterKingBoss) {
            waterKingBoss.hasTrident = true;
            AUDIO.tridentCatch();
            if (waterKingBoss.state === 'wait_trident') {
              waterKingBoss.state = 'chase';
              waterKingBoss.skillGapTimer = 1.1;
            }
          }
        } else {
          kt.dir.copy(toKing.normalize());
          kt.pos.addScaledVector(kt.dir, (kt.speed * 1.15) * dt);
        }
      }
      if (kingThrownTrident && kingThrownTrident.mesh) {
        const ktNow = kingThrownTrident;
        ktNow.mesh.position.copy(ktNow.pos);
        ktNow.mesh.lookAt(ktNow.pos.clone().add(ktNow.dir));
        ktNow.mesh.rotation.z += dt * 18;
        if (ktNow.mesh.userData && ktNow.mesh.userData.spinRing) {
          ktNow.mesh.userData.spinRing.rotation.z += dt * 16;
        }
        const alreadyHit = ktNow.phase === 'out' ? ktNow.hitPlayerOut : ktNow.hitPlayerReturn;
        if (!alreadyHit && !player.dead) {
          const dp = Math.hypot(player.pos.x - ktNow.pos.x, player.pos.z - ktNow.pos.z);
          if (dp <= 2.3 && Math.abs((player.pos.y + 1.2) - ktNow.pos.y) <= 2.8) {
            if (ktNow.phase === 'out') ktNow.hitPlayerOut = true;
            else ktNow.hitPlayerReturn = true;
            AUDIO.tridentThrust();
            spawnSparkBurst(player.pos, 0x52f7ff, 14, 9);
            damagePlayer(ktNow.damage, '水人王・三叉戟投擲');
          }
        }
        allyZombies.forEach((z) => {
          if (!z.alive) return;
          if (Math.hypot(z.pos.x - ktNow.pos.x, z.pos.z - ktNow.pos.z) <= 2.2) {
            damageAllyZombie(z, Math.round(ktNow.damage * 0.6), '水人王・三叉戟投擲');
          }
        });
      }
    }

    if (!waterKingBoss) return;
    if (!waterKingBoss.alive) {
      waterKingBoss.respawnTimer -= dt;
      if (waterKingBoss.respawnTimer <= 0) resetWaterKingBoss();
      return;
    }

    const md = waterKingBoss.meshData;
    if (waterKingBoss.hitFlash > 0) {
      waterKingBoss.hitFlash -= dt;
      md.flashMaterials.forEach((m) => m.emissive.setHex(waterKingBoss.hitFlash > 0 ? 0x6ef8ff : 0x0a4ea8));
    }
    if (waterKingBoss.rootedTimer > 0) waterKingBoss.rootedTimer = Math.max(0, waterKingBoss.rootedTimer - dt);
    if (waterKingBoss.slowTimer > 0) waterKingBoss.slowTimer = Math.max(0, waterKingBoss.slowTimer - dt);

    const dxP = player.pos.x - waterKingBoss.pos.x;
    const dzP = player.pos.z - waterKingBoss.pos.z;
    const distP = Math.hypot(dxP, dzP);

    if (!waterKingBoss.engaged) {
      window.Entities3D.animateWaterKingBoss(md, { state: 'idle', moving: false, hasTrident: true }, dt, elapsed);
      if (!player.dead && player.pos.z <= -1796 && player.pos.z >= -1890 && distP <= waterKingBoss.cfg.aggroRange) {
        waterKingBoss.engaged = true;
        waterKingBoss.state = 'chase';
        waterKingBoss.skillGapTimer = 0.9;
        AUDIO.tsunamiRoar();
        showToast('🔱 水下小 Boss【水人王（HP 5000 · 攻擊 300）】手持傳奇三叉戟鎮守深海神殿！', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || distP > waterKingBoss.cfg.leashRange || player.pos.z > -1770) {
      resetWaterKingBoss();
      return;
    }

    const rooted = (waterKingBoss.rootedTimer || 0) > 0;
    const spdMult = (waterKingBoss.slowTimer || 0) > 0 ? 0.58 : 1.0;
    const prioZ = findPriorityZombieTarget(waterKingBoss.pos, 38, null);
    const targetPos = prioZ ? prioZ.pos : player.pos;
    const tdx = targetPos.x - waterKingBoss.pos.x;
    const tdz = targetPos.z - waterKingBoss.pos.z;
    const tDist = Math.hypot(tdx, tdz);
    const skills = waterKingBoss.cfg.skills;
    let moving = false;

    if (waterKingBoss.state === 'chase') {
      waterKingBoss.rotY = Math.atan2(tdx, tdz);
      if (!rooted && tDist > 5.8) {
        const inv = 1 / Math.max(0.001, tDist);
        waterKingBoss.pos.x += tdx * inv * waterKingBoss.cfg.moveSpeed * spdMult * dt;
        waterKingBoss.pos.z += tdz * inv * waterKingBoss.cfg.moveSpeed * spdMult * dt;
        moving = true;
      }
      waterKingBoss.skillGapTimer -= dt;
      if (waterKingBoss.skillGapTimer <= 0 && waterKingBoss.hasTrident) {
        const doThrow = tDist > 9.5 || (waterKingBoss.nextSkillIdx % 2 === 1);
        waterKingBoss.nextSkillIdx += 1;
        waterKingBoss.stateTimer = 0;
        waterKingBoss.hitDealt = false;
        if (doThrow) {
          waterKingBoss.state = 'charge_throw';
          AUDIO.bossCharge(false);
          spawnRingVfx(waterKingBoss.pos, 0.8, 5.2, 0xffd55c, 0.65, 0.25);
        } else {
          waterKingBoss.state = 'charge_thrust';
          AUDIO.bossCharge(false);
          spawnRingVfx(waterKingBoss.pos, 0.8, 5.2, 0x48f2ff, 0.55, 0.25);
        }
      }
    } else if (waterKingBoss.state === 'charge_thrust') {
      waterKingBoss.rotY = Math.atan2(tdx, tdz);
      waterKingBoss.stateTimer += dt;
      if (waterKingBoss.stateTimer >= skills.tridentThrust.windup) {
        waterKingBoss.state = 'exec_thrust';
        waterKingBoss.stateTimer = 0;
        AUDIO.tridentThrust();
        const dir = new THREE.Vector3(Math.sin(waterKingBoss.rotY), 0, Math.cos(waterKingBoss.rotY));
        if (!rooted) {
          waterKingBoss.pos.addScaledVector(dir, skills.tridentThrust.lungeDist);
        }
        const tipPos = new THREE.Vector3(
          waterKingBoss.pos.x + dir.x * 3.8,
          waterKingBoss.pos.y + 1.8,
          waterKingBoss.pos.z + dir.z * 3.8
        );
        spawnRingVfx(tipPos, 0.6, 5.4, 0x4ef5ff, 0.45, 0.2);
        spawnSparkBurst(tipPos, 0xffdf7a, 18, 10);
        if (prioZ && Math.hypot(prioZ.pos.x - waterKingBoss.pos.x, prioZ.pos.z - waterKingBoss.pos.z) <= skills.tridentThrust.reach) {
          damageAllyZombie(prioZ, skills.tridentThrust.damage, '水人王・三叉戟猛刺');
        } else if (!player.dead && Math.hypot(player.pos.x - waterKingBoss.pos.x, player.pos.z - waterKingBoss.pos.z) <= skills.tridentThrust.reach && Math.abs(player.pos.y - waterKingBoss.pos.y) <= 4.0) {
          damagePlayer(skills.tridentThrust.damage, '水人王・三叉戟猛刺');
        }
      }
    } else if (waterKingBoss.state === 'exec_thrust') {
      waterKingBoss.stateTimer += dt;
      if (waterKingBoss.stateTimer >= 0.42) {
        waterKingBoss.state = 'chase';
        waterKingBoss.skillGapTimer = 1.15;
      }
    } else if (waterKingBoss.state === 'charge_throw') {
      waterKingBoss.rotY = Math.atan2(tdx, tdz);
      waterKingBoss.stateTimer += dt;
      if (waterKingBoss.stateTimer >= skills.tridentThrow.windup) {
        waterKingBoss.hasTrident = false;
        waterKingBoss.state = 'wait_trident';
        waterKingBoss.stateTimer = 0;
        AUDIO.tridentThrow();
        const start = new THREE.Vector3(waterKingBoss.pos.x, waterKingBoss.pos.y + 2.3, waterKingBoss.pos.z);
        const aim = new THREE.Vector3(targetPos.x, targetPos.y + 1.3, targetPos.z);
        const dir = aim.sub(start).normalize();
        const mesh = window.Entities3D.createTridentProjectileMesh(1.2);
        mesh.position.copy(start);
        mesh.lookAt(start.clone().add(dir));
        scene.add(mesh);
        kingThrownTrident = {
          mesh,
          origin: start.clone(),
          pos: start,
          dir,
          speed: skills.tridentThrow.speed,
          maxDist: skills.tridentThrow.maxDist,
          traveled: 0,
          phase: 'out',
          damage: skills.tridentThrow.damage,
          hitPlayerOut: false,
          hitPlayerReturn: false
        };
      }
    } else if (waterKingBoss.state === 'wait_trident') {
      waterKingBoss.rotY = Math.atan2(tdx, tdz);
      waterKingBoss.stateTimer += dt;
      if (!kingThrownTrident || waterKingBoss.stateTimer >= 3.2) {
        clearWaterKingTrident();
        waterKingBoss.state = 'chase';
        waterKingBoss.skillGapTimer = 1.05;
      }
    }

    waterKingBoss.pos.x = Math.max(-44, Math.min(44, waterKingBoss.pos.x));
    waterKingBoss.pos.z = Math.max(-1878, Math.min(-1798, waterKingBoss.pos.z));
    waterKingBoss.pos.y = world.getHeightAt(waterKingBoss.pos.x, waterKingBoss.pos.z);
    md.root.position.copy(waterKingBoss.pos);
    md.root.rotation.y = waterKingBoss.rotY;
    window.Entities3D.animateWaterKingBoss(md, { state: waterKingBoss.state, moving, hasTrident: waterKingBoss.hasTrident }, dt, elapsed);
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 青雲宗外門長老：【趙無極】（守在青雲宗內門城牆前 · HP 40000 · 8 大絕技！）
  //   1. 劍御（3s 殘影護身 0.1s 扣 100 血 → 瞬身紅眼揮紅劍重劈 1100 傷，需往前衝刺閃避＋掀翻碎石泥沙！）
  //   2. 天降大劍（劍往上丟 2s 後 16m 超大靈劍直墜 800 傷）
  //   3. 亂影瞬身斬（數次胡亂瞬身殘影後閃至玩家背後砍出 700 傷）
  //   4. 普攻・裂空劍波（揮劍掀起衝擊波，正中 500 傷）
  //   5. 御劍升空（血量 <= 50% 開啟御劍高空作戰）
  //   6. 飲酒回血（每被扣 10% 血量就飲酒回復最多 3% 氣血）
  //   7. 破風直刺（高速突刺直穿玩家 600 傷）
  //   8. 萬劍歸宗（81 把靈劍暴雨齊射，每把 60 傷）
  // --------------------------------------------------------------------------
  let zhaoWujiBoss = null;
  const zhaoGiantSwords = [];
  const zhaoDebrisList = [];
  const zhaoAfterimages = [];
  let zhaoCleaveTelegraph = null;
  let zhaoThrustLine = null;
  const zhaoDeathAnim = {
    active: false,
    timer: 0,
    startPos: new THREE.Vector3(),
    groundY: 10.0,
    crashed: false,
    swordSpun: false
  };

  function clearZhaoSubEffects() {
    while (zhaoGiantSwords.length > 0) {
      const gs = zhaoGiantSwords.pop();
      if (gs.ringGroup) scene.remove(gs.ringGroup);
      if (gs.swordMesh) scene.remove(gs.swordMesh);
      if (gs.throwMesh) scene.remove(gs.throwMesh);
    }
    while (zhaoDebrisList.length > 0) {
      const d = zhaoDebrisList.pop();
      scene.remove(d.mesh);
    }
    while (zhaoAfterimages.length > 0) {
      const a = zhaoAfterimages.pop();
      scene.remove(a.mesh);
    }
    if (zhaoCleaveTelegraph) {
      scene.remove(zhaoCleaveTelegraph);
      zhaoCleaveTelegraph = null;
    }
    if (zhaoThrustLine) {
      scene.remove(zhaoThrustLine);
      zhaoThrustLine = null;
    }
    const cinemaEl = document.getElementById('cinema-overlay');
    if (cinemaEl && !fountainOraAnim.active && !tribulationAnim.active && !pillEnrageAnim.active && !bossExec.active) {
      cinemaEl.classList.add('hidden');
    }
  }

  // 掀翻碎石泥沙、滾滾塵浪與赤紅裂地巨坑特效！
  function spawnZhaoDebrisExplosion(centerPos, scale = 1.0) {
    const gy = world.getHeightAt(centerPos.x, centerPos.z);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c6872, roughness: 0.92 });
    const sandMat = new THREE.MeshBasicMaterial({
      color: 0xc9a878,
      transparent: true,
      opacity: 0.62,
      depthWrite: false
    });
    const emberMat = new THREE.MeshBasicMaterial({
      color: 0xff4526,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // 26 塊激射飛濺的立體碎石岩塊
    const rockCount = Math.round(26 * scale);
    for (let i = 0; i < rockCount; i++) {
      const ang = (i / rockCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = (8 + Math.random() * 14) * scale;
      const sz = (0.28 + Math.random() * 0.55) * scale;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), i % 5 === 0 ? emberMat : rockMat);
      rock.position.set(centerPos.x + Math.cos(ang) * 1.4, gy + 0.5, centerPos.z + Math.sin(ang) * 1.4);
      scene.add(rock);
      zhaoDebrisList.push({
        kind: 'rock',
        mesh: rock,
        vel: new THREE.Vector3(Math.cos(ang) * spd, (10 + Math.random() * 12) * scale, Math.sin(ang) * spd),
        rotVel: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
        groundY: gy + sz * 0.4,
        life: 1.55 + Math.random() * 0.55,
        maxLife: 2.1
      });
    }

    // 16 團滾滾翻湧泥沙煙塵雲團
    const dustCount = Math.round(16 * scale);
    for (let i = 0; i < dustCount; i++) {
      const ang = (i / dustCount) * Math.PI * 2 + Math.random() * 0.3;
      const spd = (5.5 + Math.random() * 8.5) * scale;
      const dMat = sandMat.clone();
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry((1.1 + Math.random() * 0.9) * scale, 1), dMat);
      puff.position.set(centerPos.x + Math.cos(ang) * 1.8, gy + 0.8, centerPos.z + Math.sin(ang) * 1.8);
      scene.add(puff);
      zhaoDebrisList.push({
        kind: 'dust',
        mesh: puff,
        mat: dMat,
        vel: new THREE.Vector3(Math.cos(ang) * spd, (2.2 + Math.random() * 3.4) * scale, Math.sin(ang) * spd),
        life: 1.35 + Math.random() * 0.45,
        maxLife: 1.8
      });
    }

    // 地面赤紅劍裂巨痕光環
    const craterMat = new THREE.MeshBasicMaterial({
      color: 0xff3b24,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const crater = new THREE.Mesh(new THREE.RingGeometry(0.6, 5.2 * scale, 24), craterMat);
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(centerPos.x, gy + 0.14, centerPos.z);
    scene.add(crater);
    zhaoDebrisList.push({
      kind: 'crater',
      mesh: crater,
      mat: craterMat,
      vel: new THREE.Vector3(),
      life: 1.8,
      maxLife: 1.8
    });

    spawnRingVfx(new THREE.Vector3(centerPos.x, gy + 0.25, centerPos.z), 1.4, 14.5 * scale, 0xff4b2b, 0.72, 0.3);
    spawnRingVfx(new THREE.Vector3(centerPos.x, gy + 0.35, centerPos.z), 0.8, 10.2 * scale, 0xffd266, 0.55, 0.25);
  }

  function spawnZhaoAfterimage(pos, rotY, colorHex = 0x52f7ff) {
    const grp = new THREE.Group();
    grp.position.copy(pos);
    grp.rotation.y = rotY;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.5, 8), mat);
    body.position.y = 1.3;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), mat);
    head.position.y = 2.85;
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.08), mat);
    sword.position.set(0.65, 1.65, 0.6);
    sword.rotation.x = Math.PI * 0.4;
    grp.add(body, head, sword);
    scene.add(grp);
    zhaoAfterimages.push({ mesh: grp, mat, life: 0.42, maxLife: 0.42 });
  }

  function spawnZhaoShockwave(originPos, dir, damage, speed) {
    const grp = new THREE.Group();
    const arc = Math.PI * 0.92;
    const plane = new THREE.Group();
    plane.rotation.x = Math.PI / 2;
    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.22, 10, 26, arc),
      new THREE.MeshBasicMaterial({ color: 0x52f7ff, transparent: true, opacity: 0.92 })
    );
    outer.rotation.z = Math.PI / 2 - arc / 2;
    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.1, 8, 22, arc * 0.9),
      new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    inner.rotation.z = Math.PI / 2 - (arc * 0.9) / 2;
    const veil = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 2.75, 24, 1, Math.PI / 2 - arc / 2, arc),
      new THREE.MeshBasicMaterial({ color: 0x38d8ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    plane.add(outer, inner, veil);
    grp.add(plane);
    grp.position.copy(originPos);
    grp.rotation.y = Math.atan2(dir.x, dir.z);
    scene.add(grp);

    enemyProjectiles.push({
      kind: 'zhao_shockwave',
      label: '趙無極・裂空劍波',
      mesh: grp,
      pos: originPos.clone(),
      dir: dir.clone().normalize(),
      speed,
      damage,
      life: 1.5,
      hitPlayer: false,
      hitZombies: new Set()
    });
  }

  function spawnZhaoGiantSword(targetPos) {
    const cfg = DATA.ENEMIES.boss_zhao_wuji.skills.giantSword;
    const gy = world.getHeightAt(targetPos.x, targetPos.z);
    const landPos = new THREE.Vector3(targetPos.x, gy, targetPos.z);

    // 1. 拋向九天的飛劍流光
    const throwMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 3.8, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x8efcff, transparent: true, opacity: 0.92 })
    );
    throwMesh.position.set(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 3.0, zhaoWujiBoss.pos.z);
    scene.add(throwMesh);

    // 2. 地面 10.2m 警示紅金大陣
    const ringGroup = new THREE.Group();
    ringGroup.position.set(landPos.x, gy + 0.14, landPos.z);
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(cfg.radius - 0.45, cfg.radius, 40),
      new THREE.MeshBasicMaterial({ color: 0xff3b4d, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    outer.rotation.x = -Math.PI / 2;
    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(cfg.radius, 40),
      new THREE.MeshBasicMaterial({ color: 0xff524d, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
    );
    fill.rotation.x = -Math.PI / 2;
    fill.scale.set(0.05, 0.05, 1);
    ringGroup.add(outer, fill);
    scene.add(ringGroup);

    // 3. 16m 超大青金靈劍（於最後 0.42 秒自九天高速插落！）
    const swordMesh = window.Entities3D.createColossalSpiritSwordMesh();
    swordMesh.position.set(landPos.x, gy + 74, landPos.z);
    swordMesh.visible = false;
    scene.add(swordMesh);

    zhaoGiantSwords.push({
      pos: landPos,
      radius: cfg.radius,
      damage: cfg.damage,
      timer: 0,
      delay: cfg.delay, // 2.0 秒後超大劍落下！
      impacted: false,
      stayTimer: 1.15,
      ringGroup,
      fillDisc: fill,
      swordMesh,
      throwMesh
    });
  }

  function initZhaoWujiBoss() {
    if (!world || !world.ZHAO_WUJI_CENTER) return;
    const cfg = DATA.ENEMIES.boss_zhao_wuji;
    const meshData = window.Entities3D.createZhaoWujiMesh();
    const zx = world.ZHAO_WUJI_CENTER.x;
    const zz = world.ZHAO_WUJI_CENTER.z;
    const zy = world.getHeightAt(zx, zz);
    meshData.root.position.set(zx, zy, zz);
    scene.add(meshData.root);

    zhaoWujiBoss = {
      cfg,
      meshData,
      home: new THREE.Vector3(zx, zy, zz),
      pos: new THREE.Vector3(zx, zy, zz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.0,
      nextSkillIdx: 0,
      hitDealt: false,
      isFlyingSword: false,
      flyAlt: 0,
      flyOrbitAngle: 0,
      nextDrinkThreshold: 0.9, // 每扣 10% 血量就飲酒回血最多 3%！
      defenseTick: 0,
      blinkLeft: 0,
      blinkTick: 0,
      swordsLeft: 0,
      swordFireTick: 0,
      cleaveTargetPos: new THREE.Vector3(zx, zy, zz),
      cleaveForward: new THREE.Vector3(0, 0, 1),
      thrustStart: new THREE.Vector3(zx, zy, zz),
      thrustDir: new THREE.Vector3(0, 0, 1),
      hitFlash: 0,
      rootedTimer: 0,
      slowTimer: 0,
      respawnTimer: 0
    };
  }

  function resetZhaoWujiBoss() {
    if (!zhaoWujiBoss) return;
    clearZhaoSubEffects();
    zhaoWujiBoss.hp = zhaoWujiBoss.maxHp;
    zhaoWujiBoss.alive = true;
    zhaoWujiBoss.engaged = false;
    zhaoWujiBoss.state = 'idle';
    zhaoWujiBoss.stateTimer = 0;
    zhaoWujiBoss.skillGapTimer = 1.0;
    zhaoWujiBoss.nextSkillIdx = 0;
    zhaoWujiBoss.hitDealt = false;
    zhaoWujiBoss.isFlyingSword = false;
    zhaoWujiBoss.flyAlt = 0;
    zhaoWujiBoss.nextDrinkThreshold = 0.9;
    zhaoWujiBoss.rootedTimer = 0;
    zhaoWujiBoss.slowTimer = 0;
    zhaoWujiBoss.pos.copy(zhaoWujiBoss.home);
    zhaoWujiBoss.rotY = 0;
    zhaoWujiBoss.meshData.root.visible = true;
    zhaoWujiBoss.meshData.root.position.copy(zhaoWujiBoss.home);
    updateBossHUD();
  }

  function damageZhaoWujiBoss(dmg, isCrit = false) {
    if (!zhaoWujiBoss || !zhaoWujiBoss.alive) return;
    if (!zhaoWujiBoss.engaged) {
      zhaoWujiBoss.engaged = true;
      if (!zhaoWujiBoss.state || zhaoWujiBoss.state === 'idle') {
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 0.85;
      }
      AUDIO.zhaoRedCleave(true);
      showToast('⚔️ 【青雲宗外門長老・趙無極】冷笑拔劍：「當年漏網的小畜生，今日休想踏入青雲山門半步！」', 'warn');
    }
    zhaoWujiBoss.hp -= dmg;
    zhaoWujiBoss.hitFlash = 0.14;
    AUDIO.hit(isCrit);
    spawnSparkBurst(new THREE.Vector3(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 2.0, zhaoWujiBoss.pos.z), isCrit ? 0xffe066 : 0x62f7ff, isCrit ? 14 : 7, 9);
    addFloatingText(new THREE.Vector3(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 3.8, zhaoWujiBoss.pos.z), `${dmg}`, isCrit ? '#ffdf6b' : '#ffffff', isCrit ? 22 : 17);

    // 血量 50% 以下：開啟【御劍升空】！
    if (zhaoWujiBoss.hp > 0 && !zhaoWujiBoss.isFlyingSword && zhaoWujiBoss.hp <= zhaoWujiBoss.maxHp * (zhaoWujiBoss.cfg.flyHpThreshold || 0.5)) {
      zhaoWujiBoss.isFlyingSword = true;
      zhaoWujiBoss.flyAlt = Math.max(zhaoWujiBoss.flyAlt || 0, 4.2);
      zhaoWujiBoss.flyOrbitAngle = Math.atan2(zhaoWujiBoss.pos.z - player.pos.z, zhaoWujiBoss.pos.x - player.pos.x);
      AUDIO.swordFlight(true);
      spawnRingVfx(zhaoWujiBoss.pos, 0.8, 7.5, 0x52f7ff, 0.7, 0.25);
      addFloatingText(new THREE.Vector3(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 4.4, zhaoWujiBoss.pos.z), '⚔️ 趙無極・御劍升空！', '#7efffa', 24);
      showToast('⚔️ 趙無極血量跌破 50%！祭出長老青雲飛劍【御劍升空】——按 [F] 御劍迎戰！', 'warn');
    }

    // 每被扣 10% 血量：立刻觸發【飲酒回血】（最多回 3% = 1200 血）！
    if (zhaoWujiBoss.hp > 0 && zhaoWujiBoss.nextDrinkThreshold > 0.05 && zhaoWujiBoss.hp <= zhaoWujiBoss.maxHp * zhaoWujiBoss.nextDrinkThreshold) {
      while (zhaoWujiBoss.nextDrinkThreshold > 0.05 && zhaoWujiBoss.hp <= zhaoWujiBoss.maxHp * zhaoWujiBoss.nextDrinkThreshold) {
        zhaoWujiBoss.nextDrinkThreshold = +(zhaoWujiBoss.nextDrinkThreshold - 0.1).toFixed(2);
      }
      if (zhaoWujiBoss.state !== 'red_cleave_windup' && zhaoWujiBoss.state !== 'red_cleave_slam' && zhaoWujiBoss.state !== 'drinking') {
        zhaoWujiBoss.state = 'drinking';
        zhaoWujiBoss.stateTimer = 0;
        zhaoWujiBoss.hitDealt = false;
        AUDIO.zhaoWineDrink();
        showToast('🍶 趙無極解下腰間玉葫蘆暢飲靈酒——【飲酒回血】恢復氣血！', 'warn');
      }
    }

    if (zhaoWujiBoss.hp <= 0) {
      zhaoWujiBoss.hp = 0;
      zhaoWujiBoss.alive = false;
      zhaoWujiBoss.engaged = false;
      zhaoWujiBoss.respawnTimer = 60;
      clearZhaoSubEffects();
      updateBossHUD(); // 立刻隱藏趙無極血條與施法條！
      startZhaoWujiDeathCutscene();
      return;
    }
    updateBossHUD();
  }

  function startZhaoWujiDeathCutscene() {
    if (!zhaoWujiBoss || zhaoDeathAnim.active) return;
    clearHeldInputs();
    closeModals();
    zhaoDeathAnim.active = true;
    zhaoDeathAnim.timer = 0;
    zhaoDeathAnim.crashed = false;
    zhaoDeathAnim.swordSpun = false;
    const gy = world.getHeightAt(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.z);
    zhaoDeathAnim.groundY = gy;
    // 確保趙無極在空中飛劍上開始墜落演出！
    const startY = Math.max(gy + 8.5, zhaoWujiBoss.pos.y);
    zhaoWujiBoss.pos.y = startY;
    zhaoDeathAnim.startPos.copy(zhaoWujiBoss.pos);
    const md = zhaoWujiBoss.meshData;
    md.root.visible = true;
    md.root.position.copy(zhaoWujiBoss.pos);
    if (md.flyingSword) {
      md.flyingSword.visible = true;
      md.flyingSword.position.set(0, 0.1, 0);
      md.flyingSword.rotation.set(0, 0, 0);
    }
    if (md.bladeBarrierGroup) md.bladeBarrierGroup.visible = false;
    AUDIO.bossVictory();
    spawnSparkBurst(new THREE.Vector3(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 1.4, zhaoWujiBoss.pos.z), 0x7efffa, 28, 12);

    const cinemaEl = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const subEl = document.getElementById('cinema-subtitle');
    if (cinemaEl) cinemaEl.classList.remove('hidden');
    if (topBar) topBar.textContent = '⚔️ 青 雲 長 老 墜 劍 伏 誅 ⚔️';
    if (subEl) subEl.textContent = '「噗——！不可能……老夫的青雲御劍竟被你破了……」趙無極腳下飛劍崩裂失控！';
    updateBossHUD();
  }

  function updateZhaoWujiDeathCutscene(dt, elapsed) {
    if (!zhaoDeathAnim.active || !zhaoWujiBoss) return;
    zhaoDeathAnim.timer += dt;
    const t = zhaoDeathAnim.timer;
    const md = zhaoWujiBoss.meshData;
    const sp = zhaoDeathAnim.startPos;
    const gy = zhaoDeathAnim.groundY;
    const subEl = document.getElementById('cinema-subtitle');

    if (t < 0.65) {
      // 階段 1 (0 ~ 0.65s)：趙無極在高空飛劍上吐血踉蹌、腳下飛劍劇震火花四濺！
      const p = t / 0.65;
      md.root.position.set(sp.x + Math.sin(elapsed * 42) * 0.25, sp.y, sp.z + Math.cos(elapsed * 38) * 0.25);
      md.body.rotation.x = 0.25 * p;
      md.body.rotation.z = Math.sin(elapsed * 26) * 0.22;
      if (md.flyingSword) {
        md.flyingSword.rotation.z = Math.sin(elapsed * 34) * 0.45 * p;
        md.flyingSword.rotation.x = p * 0.35;
      }
      if (Math.random() < 0.5) {
        spawnSparkBurst(new THREE.Vector3(sp.x, sp.y + 0.3, sp.z), 0x7efffa, 4, 7);
      }
    } else if (t < 1.45) {
      // 階段 2 (0.65 ~ 1.45s)：飛劍脫腳翻飛，趙無極從劍上失衡翻滾狠狠跌落地面！
      if (!zhaoDeathAnim.swordSpun) {
        zhaoDeathAnim.swordSpun = true;
        AUDIO.swordFlight(false);
        spawnRingVfx(new THREE.Vector3(sp.x, sp.y, sp.z), 0.6, 5.5, 0x7efffa, 0.5, 0.2);
        if (subEl) subEl.textContent = '💥 青雲神劍哀鳴脫足翻飛，趙無極自九天劍上慘烈跌落！';
      }
      const p = Math.min(1, (t - 0.65) / 0.8);
      const fallY = sp.y * (1 - p * p) + gy * (p * p);
      md.root.position.set(sp.x + p * 2.2, fallY, sp.z + p * 1.6);
      md.body.rotation.x = p * Math.PI * 1.48;
      md.body.rotation.z = p * Math.PI * 0.85;
      if (md.flyingSword) {
        md.flyingSword.position.set(-p * 6.5, p * 3.8, -p * 3.2);
        md.flyingSword.rotation.x += dt * 11;
        md.flyingSword.rotation.z += dt * 9;
      }
    } else {
      // 階段 3 (1.45 ~ 2.75s)：重摔青石廣場、碎石飛濺、吐露內門秘辛後伏誅！
      if (!zhaoDeathAnim.crashed) {
        zhaoDeathAnim.crashed = true;
        const crashPos = new THREE.Vector3(sp.x + 2.2, gy, sp.z + 1.6);
        zhaoWujiBoss.pos.copy(crashPos);
        md.root.position.copy(crashPos);
        md.body.rotation.set(Math.PI * 0.48, 0, 0.18);
        md.body.position.y = 0.45;
        if (md.flyingSword) md.flyingSword.visible = false;
        AUDIO.bossHeavySlam();
        camCtrl.shakeIntensity = 0.88;
        spawnZhaoDebrisExplosion(crashPos, 0.85);
        if (subEl) subEl.textContent = '「咳……當年下令滅口的……是內門更高層……你小子……究竟解開了什麼怪物……」';
      }
      if (t >= 2.75) {
        zhaoDeathAnim.active = false;
        md.root.visible = false;
        md.body.rotation.set(0, 0, 0);
        md.body.position.y = 0;
        if (md.flyingSword) {
          md.flyingSword.position.set(0, 0.1, 0);
          md.flyingSword.rotation.set(0, 0, 0);
          md.flyingSword.visible = false;
        }
        const cinemaEl = document.getElementById('cinema-overlay');
        if (cinemaEl) cinemaEl.classList.add('hidden');
        handleZhaoWujiDefeated();
        return;
      }
    }

    // 電影鏡頭全程緊跟趙無極從劍上墜落！
    const focusY = md.root.position.y + 1.6;
    const camTarget = new THREE.Vector3(md.root.position.x + 11.5, Math.max(gy + 3.2, focusY + 3.5), md.root.position.z + 12.5);
    camera.position.lerp(camTarget, Math.min(1, dt * 8));
    camera.lookAt(md.root.position.x, focusY, md.root.position.z);
  }

  function handleZhaoWujiDefeated() {
    const firstShackleClear = !state.zhaoShacklesBroken;
    state.zhaoWujiDefeated = (state.zhaoWujiDefeated || 0) + 1;
    if (world && world.setGreenGateAwakened) world.setGreenGateAwakened(true);
    if ((state.arrayElderDefeated || 0) <= 0) {
      showToast('🔒 內門護宗大陣依然封鎖！水鄉東側【翡翠綠門】已亮起光幕，須前往擊敗創造此陣法之【陣法老者】方可進入青雲宗內門！（地圖已標示綠門）', 'gold');
    }
    AUDIO.bossVictory();
    camCtrl.shakeIntensity = 0.72;
    spawnRingVfx(zhaoWujiBoss.pos, 1.2, 22.0, 0xffd25a, 0.95, 0.3);
    spawnSparkBurst(new THREE.Vector3(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 2.0, zhaoWujiBoss.pos.z), 0xffc857, 45, 16);

    gainExp(zhaoWujiBoss.cfg.exp, zhaoWujiBoss.cfg.name);
    gainSpiritStones(2000, zhaoWujiBoss.pos);
    const drop = DATA.rollBossDrop();
    spawnLootOrb(zhaoWujiBoss.pos, drop);
    const r = DATA.RARITIES[drop.rarity];
    updateBossHUD();
    updateHUD();

    if (firstShackleClear) {
      // 連破兩道枷鎖（第 12、13 道）＋ 獲得水系能力【水線大成】！
      startShackleBreakCutscene('zhao_double', () => {
        showToast('⛓️ 連破兩道枷鎖！水系能力【水線・大成】已覺醒（水柱變粗 · 傷害 3 倍 · 擊退強化）！', 'gold');
        showBossVictoryRewardsModal({
          bossName: '青雲宗外門長老・趙無極',
          subtitle: '趙無極墜劍伏誅！連破第 12、13 道枷鎖，水行神通進階大成！',
          items: [
            {
              icon: '⛓️',
              title: `再破兩道枷鎖（累計 ${state.shacklesBrokenCount} / 81 道）`,
              tag: '全屬性 +40%',
              desc: '全屬性永久再提升 +40%！體內水行神通徹底貫通周天！'
            },
            {
              icon: '🌊',
              title: '水系能力進階：【水線・大成】',
              tag: '變粗 · 3倍傷 · 強擊退',
              desc: '按住技能槽鍵跟隨滑鼠掃射的【水線】大幅變粗 2.35 倍、傷害提升為原本 3 倍（每秒 1.5 倍基礎傷害）、擊退力道大幅增強且地板連爆範圍擴大！'
            },
            {
              icon: '🎁',
              title: `戰利品：【${r.name}】${drop.name} ＋ 2000 靈石`,
              tag: '豐厚獎勵',
              desc: '已於戰場掉落發光戰利品光球，走近即可拾取並於行囊裝備強化戰力！'
            }
          ]
        });
      });
    } else {
      showToast(`🏆 再次擊敗【趙無極】！掉落【${r.name}】${drop.name} ＆ +2000 💎靈石！`, 'loot');
    }
  }

  function updateZhaoWujiBoss(dt, elapsed) {
    // 1. 更新碎石泥沙飛濺與裂地巨坑特效
    for (let i = zhaoDebrisList.length - 1; i >= 0; i--) {
      const d = zhaoDebrisList[i];
      d.life -= dt;
      if (d.kind === 'rock') {
        d.vel.y -= 32 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        if (d.mesh.position.y < d.groundY) {
          d.mesh.position.y = d.groundY;
          d.vel.y *= -0.35;
          d.vel.x *= 0.62;
          d.vel.z *= 0.62;
        }
        d.mesh.rotation.x += d.rotVel.x * dt;
        d.mesh.rotation.y += d.rotVel.y * dt;
        d.mesh.rotation.z += d.rotVel.z * dt;
        if (d.life < 0.35) d.mesh.scale.setScalar(Math.max(0.01, d.life / 0.35));
      } else if (d.kind === 'dust') {
        d.mesh.position.addScaledVector(d.vel, dt);
        d.vel.multiplyScalar(Math.exp(-dt * 2.2));
        const p = 1 - Math.max(0, d.life / d.maxLife);
        d.mesh.scale.setScalar(1 + p * 2.2);
        d.mat.opacity = 0.58 * Math.max(0, d.life / d.maxLife);
      } else if (d.kind === 'crater') {
        d.mat.opacity = 0.78 * Math.max(0, d.life / d.maxLife);
      }
      if (d.life <= 0) {
        scene.remove(d.mesh);
        zhaoDebrisList.splice(i, 1);
      }
    }

    // 2. 更新瞬身殘影
    for (let i = zhaoAfterimages.length - 1; i >= 0; i--) {
      const a = zhaoAfterimages[i];
      a.life -= dt;
      a.mat.opacity = 0.68 * Math.max(0, a.life / a.maxLife);
      if (a.life <= 0) {
        scene.remove(a.mesh);
        zhaoAfterimages.splice(i, 1);
      }
    }

    // 3. 更新【天降大劍】（2.0 秒後 16m 超大靈劍轟然墜落，800 傷！）
    for (let i = zhaoGiantSwords.length - 1; i >= 0; i--) {
      const gs = zhaoGiantSwords[i];
      gs.timer += dt;
      if (gs.throwMesh) {
        gs.throwMesh.position.y += 68 * dt;
        gs.throwMesh.rotation.y += 14 * dt;
        if (gs.timer >= 0.7) {
          scene.remove(gs.throwMesh);
          gs.throwMesh = null;
        }
      }
      if (!gs.impacted) {
        const pct = Math.min(1, gs.timer / gs.delay);
        if (gs.fillDisc) gs.fillDisc.scale.set(pct, pct, 1);
        if (gs.timer >= gs.delay - 0.42) {
          gs.swordMesh.visible = true;
          const dp = Math.min(1, (gs.timer - (gs.delay - 0.42)) / 0.42);
          gs.swordMesh.position.y = gs.pos.y + 74 * (1 - dp * dp);
          gs.swordMesh.rotation.y += dt * 4.5;
        }
        if (gs.timer >= gs.delay) {
          gs.impacted = true;
          gs.swordMesh.visible = true;
          gs.swordMesh.position.y = gs.pos.y - 1.2;
          if (gs.ringGroup) { scene.remove(gs.ringGroup); gs.ringGroup = null; }
          AUDIO.zhaoGiantSwordDrop(false);
          camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.85);
          spawnZhaoDebrisExplosion(gs.pos, 0.82);

          if (!player.dead) {
            const dP = Math.hypot(player.pos.x - gs.pos.x, player.pos.z - gs.pos.z);
            if (dP <= gs.radius && player.dashTimer <= 0 && player.invulnTimer <= 0) {
              damagePlayer(gs.damage, '趙無極・天降大劍');
              addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 3.0, player.pos.z), `⚔️ 天降大劍 -${gs.damage}`, '#ff5e66', 24);
            } else if (dP <= gs.radius + 4) {
              showToast('💨 驚險逃出【天降大劍】轟擊範圍！', 'gold');
            }
          }
          allyZombies.forEach((z) => {
            if (z.alive && Math.hypot(z.pos.x - gs.pos.x, z.pos.z - gs.pos.z) <= gs.radius) {
              damageAllyZombie(z, gs.damage, '趙無極・天降大劍');
            }
          });
        }
      } else {
        gs.stayTimer -= dt;
        if (gs.stayTimer < 0.35) {
          gs.swordMesh.scale.setScalar(Math.max(0.01, gs.stayTimer / 0.35));
        }
        if (gs.stayTimer <= 0) {
          if (gs.swordMesh) scene.remove(gs.swordMesh);
          zhaoGiantSwords.splice(i, 1);
        }
      }
    }

    if (!zhaoWujiBoss) return;
    if (!zhaoWujiBoss.alive) {
      zhaoWujiBoss.respawnTimer -= dt;
      if (zhaoWujiBoss.respawnTimer <= 0) resetZhaoWujiBoss();
      return;
    }

    const md = zhaoWujiBoss.meshData;
    if (zhaoWujiBoss.hitFlash > 0) {
      zhaoWujiBoss.hitFlash -= dt;
      md.flashMaterials.forEach((mat) => mat.emissive.setHex(zhaoWujiBoss.hitFlash > 0 ? 0xffd25a : 0x071222));
    }
    if (zhaoWujiBoss.rootedTimer > 0) zhaoWujiBoss.rootedTimer = Math.max(0, zhaoWujiBoss.rootedTimer - dt);
    if (zhaoWujiBoss.slowTimer > 0) zhaoWujiBoss.slowTimer = Math.max(0, zhaoWujiBoss.slowTimer - dt);

    const dxP = player.pos.x - zhaoWujiBoss.pos.x;
    const dzP = player.pos.z - zhaoWujiBoss.pos.z;
    const distP = Math.hypot(dxP, dzP);

    if (!zhaoWujiBoss.engaged) {
      window.Entities3D.animateZhaoWuji(md, { state: 'idle', moving: false, flying: false, redHeat: 0 }, dt, elapsed);
      if (!player.dead && player.pos.z <= -2060 && distP <= zhaoWujiBoss.cfg.aggroRange) {
        zhaoWujiBoss.engaged = true;
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 0.9;
        AUDIO.zhaoRedCleave(true);
        showToast('⚔️ 【青雲宗外門長老・趙無極（HP 40000）】攔在內門城牆前！「當年測靈之事，豈容你活著說出去！」', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || distP > zhaoWujiBoss.cfg.leashRange) {
      resetZhaoWujiBoss();
      return;
    }

    const rooted = (zhaoWujiBoss.rootedTimer || 0) > 0;
    const spdMult = (zhaoWujiBoss.slowTimer || 0) > 0 ? 0.6 : 1.0;
    const prioZ = findPriorityZombieTarget(zhaoWujiBoss.pos, 38, null);
    const targetPos = prioZ ? prioZ.pos : player.pos;
    const tdx = targetPos.x - zhaoWujiBoss.pos.x;
    const tdz = targetPos.z - zhaoWujiBoss.pos.z;
    const tDist = Math.hypot(tdx, tdz);
    const skills = zhaoWujiBoss.cfg.skills;
    let moving = false;
    let redHeat = 0;
    let phasePct = 0;
    let wantGroundForSkill = false;

    if (!zhaoWujiBoss.state || zhaoWujiBoss.state === 'idle') {
      zhaoWujiBoss.state = 'chase';
      zhaoWujiBoss.skillGapTimer = 0.8;
    }

    if (zhaoWujiBoss.state === 'chase') {
      zhaoWujiBoss.rotY = Math.atan2(tdx, tdz);
      if (!rooted) {
        if (zhaoWujiBoss.isFlyingSword) {
          zhaoWujiBoss.flyOrbitAngle += dt * 1.05;
          const desiredDist = 14.0;
          const gx = targetPos.x + Math.cos(zhaoWujiBoss.flyOrbitAngle) * desiredDist;
          const gz = Math.max(-2105, Math.min(-2054, targetPos.z + Math.sin(zhaoWujiBoss.flyOrbitAngle) * desiredDist));
          const ox = gx - zhaoWujiBoss.pos.x;
          const oz = gz - zhaoWujiBoss.pos.z;
          const od = Math.hypot(ox, oz);
          if (od > 0.6) {
            zhaoWujiBoss.pos.x += (ox / od) * zhaoWujiBoss.cfg.moveSpeed * 1.2 * spdMult * dt;
            zhaoWujiBoss.pos.z += (oz / od) * zhaoWujiBoss.cfg.moveSpeed * 1.2 * spdMult * dt;
            moving = true;
          }
        } else if (tDist > 5.8) {
          const inv = 1 / Math.max(0.001, tDist);
          zhaoWujiBoss.pos.x += tdx * inv * zhaoWujiBoss.cfg.moveSpeed * spdMult * dt;
          zhaoWujiBoss.pos.z += tdz * inv * zhaoWujiBoss.cfg.moveSpeed * spdMult * dt;
          moving = true;
        }
      }

      zhaoWujiBoss.skillGapTimer -= dt;
      if (zhaoWujiBoss.skillGapTimer <= 0) {
        const cycle = ['basicWave', 'swordDefense', 'thrust', 'giantSword', 'chaosBlink', 'myriadSwords'];
        const pick = cycle[zhaoWujiBoss.nextSkillIdx % cycle.length];
        zhaoWujiBoss.nextSkillIdx += 1;
        zhaoWujiBoss.stateTimer = 0;
        zhaoWujiBoss.hitDealt = false;

        if (pick === 'basicWave') {
          zhaoWujiBoss.state = 'basic_slash';
          AUDIO.bossCharge(false);
        } else if (pick === 'swordDefense') {
          zhaoWujiBoss.state = 'sword_defense';
          zhaoWujiBoss.defenseTick = 0;
          AUDIO.zhaoSwordWhirl();
          showToast('🔥 趙無極施展【劍御】！周身 3 秒殘影劍幕（靠近每 0.1 秒扣 100 血），小心後續紅眼絕斬！', 'warn');
        } else if (pick === 'giantSword') {
          zhaoWujiBoss.state = 'giant_sword_throw';
          AUDIO.zhaoGiantSwordDrop(true);
          spawnZhaoGiantSword(player.pos);
          showToast('⚔️ 趙無極將神劍拋向九天——2 秒後【天降大劍（800 傷）】轟落，快跑離紅圈！', 'warn');
        } else if (pick === 'chaosBlink') {
          zhaoWujiBoss.state = 'chaos_blink';
          zhaoWujiBoss.blinkLeft = skills.chaosBlink.blinkCount;
          zhaoWujiBoss.blinkTick = 0;
          AUDIO.blinkFlash();
          showToast('⚡ 趙無極發動【亂影瞬身斬】！數道殘影狂閃，即將出現在你背後！', 'warn');
        } else if (pick === 'thrust') {
          zhaoWujiBoss.state = 'thrust_windup';
          zhaoWujiBoss.thrustStart.copy(zhaoWujiBoss.pos);
          zhaoWujiBoss.thrustDir.set(tdx, 0, tdz).normalize();
          if (zhaoWujiBoss.thrustDir.lengthSq() < 0.01) zhaoWujiBoss.thrustDir.set(0, 0, 1);
          AUDIO.bossCharge(false);
          if (zhaoThrustLine) scene.remove(zhaoThrustLine);
          const tl = new THREE.Mesh(
            new THREE.PlaneGeometry(2.6, skills.thrust.dashDist),
            new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false })
          );
          tl.rotation.x = -Math.PI / 2;
          tl.rotation.z = -Math.atan2(zhaoWujiBoss.thrustDir.x, zhaoWujiBoss.thrustDir.z);
          tl.position.set(
            zhaoWujiBoss.pos.x + zhaoWujiBoss.thrustDir.x * (skills.thrust.dashDist * 0.5),
            world.getHeightAt(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.z) + 0.18,
            zhaoWujiBoss.pos.z + zhaoWujiBoss.thrustDir.z * (skills.thrust.dashDist * 0.5)
          );
          scene.add(tl);
          zhaoThrustLine = tl;
          showToast('🗡️ 趙無極蓄勢【破風直刺（600 傷）】！注意側閃！', 'warn');
        } else {
          zhaoWujiBoss.state = 'charge_81_swords';
          zhaoWujiBoss.swordsLeft = skills.myriadSwords.totalCount; // 81 劍！
          zhaoWujiBoss.swordFireTick = 0;
          AUDIO.bossCharge(true);
          spawnRingVfx(zhaoWujiBoss.pos, 1.5, 11.0, 0xffe066, 0.9, 0.3);
          showToast('⚔️ 趙無極祭出青雲絕學【萬劍歸宗（81 劍 · 每把 60 傷）】！', 'warn');
        }
      }
    } else if (zhaoWujiBoss.state === 'drinking') {
      zhaoWujiBoss.stateTimer += dt;
      if (!zhaoWujiBoss.hitDealt && zhaoWujiBoss.stateTimer >= 0.65) {
        zhaoWujiBoss.hitDealt = true;
        const healAmt = Math.round(zhaoWujiBoss.maxHp * (zhaoWujiBoss.cfg.drinkHealMaxPct || 0.03));
        const actual = Math.min(zhaoWujiBoss.maxHp - zhaoWujiBoss.hp, healAmt);
        zhaoWujiBoss.hp += actual;
        spawnRingVfx(zhaoWujiBoss.pos, 0.6, 5.5, 0x6bffa8, 0.65, 0.25);
        spawnSparkBurst(new THREE.Vector3(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 2.4, zhaoWujiBoss.pos.z), 0x7dffb0, 16, 8);
        addFloatingText(new THREE.Vector3(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 4.2, zhaoWujiBoss.pos.z), `🍶 飲酒回血 +${actual}`, '#7dffb0', 22);
      }
      if (zhaoWujiBoss.stateTimer >= 1.15) {
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 0.95;
      }
    } else if (zhaoWujiBoss.state === 'basic_slash') {
      zhaoWujiBoss.rotY = Math.atan2(tdx, tdz);
      zhaoWujiBoss.stateTimer += dt;
      phasePct = Math.min(1, zhaoWujiBoss.stateTimer / skills.basicWave.windup);
      if (!zhaoWujiBoss.hitDealt && zhaoWujiBoss.stateTimer >= skills.basicWave.windup) {
        zhaoWujiBoss.hitDealt = true;
        AUDIO.swordWave();
        const dir = new THREE.Vector3(tdx, 0, tdz).normalize();
        if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
        const start = new THREE.Vector3(zhaoWujiBoss.pos.x + dir.x * 1.8, zhaoWujiBoss.pos.y + 1.6, zhaoWujiBoss.pos.z + dir.z * 1.8);
        spawnZhaoShockwave(start, dir, skills.basicWave.damage, skills.basicWave.waveSpeed);
        if (tDist <= skills.basicWave.range && Math.abs(targetPos.y - zhaoWujiBoss.pos.y) <= 4.0) {
          if (prioZ) damageAllyZombie(prioZ, skills.basicWave.damage, skills.basicWave.name);
          else damagePlayer(skills.basicWave.damage, skills.basicWave.name);
        }
      }
      if (zhaoWujiBoss.stateTimer >= skills.basicWave.windup + 0.35) {
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 1.05;
      }
    } else if (zhaoWujiBoss.state === 'sword_defense') {
      zhaoWujiBoss.stateTimer += dt;
      redHeat = Math.min(1, zhaoWujiBoss.stateTimer / skills.swordDefense.spinDuration);
      zhaoWujiBoss.rotY = Math.atan2(tdx, tdz);
      if (Math.floor(zhaoWujiBoss.stateTimer * 10) !== Math.floor((zhaoWujiBoss.stateTimer - dt) * 10)) {
        AUDIO.zhaoSwordWhirl();
      }
      zhaoWujiBoss.defenseTick += dt;
      while (zhaoWujiBoss.defenseTick >= skills.swordDefense.tickInterval) {
        zhaoWujiBoss.defenseTick -= skills.swordDefense.tickInterval;
        const rad = skills.swordDefense.auraRadius;
        if (!player.dead && distP <= rad && Math.abs(player.pos.y - zhaoWujiBoss.pos.y) <= 4.8) {
          damagePlayer(skills.swordDefense.tickDamage, '趙無極・劍御殘影');
        }
        allyZombies.forEach((z) => {
          if (z.alive && Math.hypot(z.pos.x - zhaoWujiBoss.pos.x, z.pos.z - zhaoWujiBoss.pos.z) <= rad) {
            damageAllyZombie(z, skills.swordDefense.tickDamage, '趙無極・劍御殘影');
          }
        });
      }
      if (zhaoWujiBoss.stateTimer >= skills.swordDefense.spinDuration) {
        spawnZhaoAfterimage(zhaoWujiBoss.pos, zhaoWujiBoss.rotY, 0xff3b3b);
        wantGroundForSkill = true;
        const pFwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
        const blinkX = Math.max(-58, Math.min(58, player.pos.x + pFwd.x * 5.2));
        const blinkZ = Math.max(-2105, Math.min(-2052, player.pos.z + pFwd.z * 5.2));
        zhaoWujiBoss.pos.set(blinkX, world.getHeightAt(blinkX, blinkZ), blinkZ);
        zhaoWujiBoss.rotY = Math.atan2(player.pos.x - blinkX, player.pos.z - blinkZ);
        zhaoWujiBoss.cleaveForward.set(Math.sin(zhaoWujiBoss.rotY), 0, Math.cos(zhaoWujiBoss.rotY)).normalize();
        zhaoWujiBoss.cleaveTargetPos.set(
          blinkX + zhaoWujiBoss.cleaveForward.x * 4.8,
          world.getHeightAt(blinkX, blinkZ),
          blinkZ + zhaoWujiBoss.cleaveForward.z * 4.8
        );
        zhaoWujiBoss.state = 'red_cleave_windup';
        zhaoWujiBoss.stateTimer = 0;
        zhaoWujiBoss.hitDealt = false;
        AUDIO.blinkFlash();
        AUDIO.zhaoRedCleave(true);
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.42);

        if (zhaoCleaveTelegraph) scene.remove(zhaoCleaveTelegraph);
        const cg = new THREE.Group();
        cg.position.set(zhaoWujiBoss.cleaveTargetPos.x, zhaoWujiBoss.cleaveTargetPos.y + 0.16, zhaoWujiBoss.cleaveTargetPos.z);
        const cr = new THREE.Mesh(
          new THREE.RingGeometry(skills.swordDefense.cleaveRadius - 0.5, skills.swordDefense.cleaveRadius, 40),
          new THREE.MeshBasicMaterial({ color: 0xff1e24, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false })
        );
        cr.rotation.x = -Math.PI / 2;
        const cf = new THREE.Mesh(
          new THREE.CircleGeometry(skills.swordDefense.cleaveRadius, 40),
          new THREE.MeshBasicMaterial({ color: 0xff2b22, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
        );
        cf.rotation.x = -Math.PI / 2;
        cg.add(cr, cf);
        scene.add(cg);
        zhaoCleaveTelegraph = cg;

        const cinemaEl = document.getElementById('cinema-overlay');
        const subEl = document.getElementById('cinema-subtitle');
        if (cinemaEl) cinemaEl.classList.remove('hidden');
        if (subEl) subEl.textContent = '🔥 趙無極雙眼冒紅光高舉赤紅長劍——快按 [Shift] 往前衝刺穿過劍下！！（否則吃 1100 重劈！）';
        showToast('🔥 趙無極紅眼絕斬蓄力中！快按 [Shift] 往前衝刺躲避 1100 重擊！', 'warn');
      }
    } else if (zhaoWujiBoss.state === 'red_cleave_windup') {
      wantGroundForSkill = true;
      redHeat = 1.0;
      zhaoWujiBoss.stateTimer += dt;
      if (zhaoWujiBoss.stateTimer >= 1.05) {
        zhaoWujiBoss.state = 'red_cleave_slam';
        zhaoWujiBoss.stateTimer = 0;
        if (zhaoCleaveTelegraph) { scene.remove(zhaoCleaveTelegraph); zhaoCleaveTelegraph = null; }
        const cinemaEl = document.getElementById('cinema-overlay');
        if (cinemaEl) cinemaEl.classList.add('hidden');
        AUDIO.zhaoRedCleave(false);
        camCtrl.shakeIntensity = 0.98;
        spawnZhaoDebrisExplosion(zhaoWujiBoss.cleaveTargetPos, 1.25);

        if (!player.dead) {
          const dSlam = Math.hypot(player.pos.x - zhaoWujiBoss.cleaveTargetPos.x, player.pos.z - zhaoWujiBoss.cleaveTargetPos.z);
          const relX = player.pos.x - zhaoWujiBoss.pos.x;
          const relZ = player.pos.z - zhaoWujiBoss.pos.z;
          const behindZhao = (relX * zhaoWujiBoss.cleaveForward.x + relZ * zhaoWujiBoss.cleaveForward.z) < -0.6;
          if (!behindZhao && dSlam <= skills.swordDefense.cleaveRadius && player.dashTimer <= 0 && player.invulnTimer <= 0) {
            damagePlayer(skills.swordDefense.cleaveDamage, '趙無極・赤炎絕斬');
            const away = new THREE.Vector3(relX, 0, relZ);
            if (away.lengthSq() < 0.01) away.copy(zhaoWujiBoss.cleaveForward);
            away.normalize();
            player.knockbackVel.copy(away).multiplyScalar(18);
            player.knockbackTimer = 0.42;
            addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 3.2, player.pos.z), '💥 赤炎絕斬 -1100！', '#ff3b3b', 26);
          } else {
            showToast('💨 漂亮！成功往前衝刺穿過趙無極【赤炎絕斬】！', 'gold');
            addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 3.0, player.pos.z), '💨 完美前衝閃避！', '#7efffa', 22);
          }
        }
        allyZombies.forEach((z) => {
          if (z.alive && Math.hypot(z.pos.x - zhaoWujiBoss.cleaveTargetPos.x, z.pos.z - zhaoWujiBoss.cleaveTargetPos.z) <= skills.swordDefense.cleaveRadius) {
            damageAllyZombie(z, skills.swordDefense.cleaveDamage, '趙無極・赤炎絕斬');
          }
        });
      }
    } else if (zhaoWujiBoss.state === 'red_cleave_slam') {
      wantGroundForSkill = true;
      redHeat = Math.max(0, 1 - zhaoWujiBoss.stateTimer / 0.65);
      zhaoWujiBoss.stateTimer += dt;
      if (zhaoWujiBoss.stateTimer >= 0.65) {
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 1.25;
      }
    } else if (zhaoWujiBoss.state === 'giant_sword_throw') {
      zhaoWujiBoss.stateTimer += dt;
      if (zhaoWujiBoss.stateTimer >= 0.55) {
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 1.2;
      }
    } else if (zhaoWujiBoss.state === 'chaos_blink') {
      zhaoWujiBoss.blinkTick -= dt;
      if (zhaoWujiBoss.blinkTick <= 0) {
        spawnZhaoAfterimage(zhaoWujiBoss.pos, zhaoWujiBoss.rotY, 0x52f7ff);
        AUDIO.blinkFlash();
        if (zhaoWujiBoss.blinkLeft > 0) {
          zhaoWujiBoss.blinkLeft -= 1;
          zhaoWujiBoss.blinkTick = skills.chaosBlink.blinkInterval;
          const randAng = Math.random() * Math.PI * 2;
          const randDist = 7 + Math.random() * 11;
          zhaoWujiBoss.pos.x = Math.max(-56, Math.min(56, player.pos.x + Math.cos(randAng) * randDist));
          zhaoWujiBoss.pos.z = Math.max(-2105, Math.min(-2054, player.pos.z + Math.sin(randAng) * randDist));
          zhaoWujiBoss.rotY = Math.atan2(player.pos.x - zhaoWujiBoss.pos.x, player.pos.z - zhaoWujiBoss.pos.z);
        } else {
          const pFwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
          zhaoWujiBoss.pos.x = Math.max(-56, Math.min(56, player.pos.x - pFwd.x * 2.8));
          zhaoWujiBoss.pos.z = Math.max(-2105, Math.min(-2054, player.pos.z - pFwd.z * 2.8));
          zhaoWujiBoss.rotY = Math.atan2(player.pos.x - zhaoWujiBoss.pos.x, player.pos.z - zhaoWujiBoss.pos.z);
          zhaoWujiBoss.state = 'chaos_blink_slash';
          zhaoWujiBoss.stateTimer = 0;
          zhaoWujiBoss.hitDealt = false;
          spawnRingVfx(zhaoWujiBoss.pos, 0.5, 4.8, 0xff4048, 0.36, 0.25);
          showToast('⚠️ 趙無極瞬身出現在你背後！快閃！', 'warn');
        }
      }
    } else if (zhaoWujiBoss.state === 'chaos_blink_slash') {
      wantGroundForSkill = !player.swordFlight;
      zhaoWujiBoss.rotY = Math.atan2(dxP, dzP);
      zhaoWujiBoss.stateTimer += dt;
      phasePct = Math.min(1, zhaoWujiBoss.stateTimer / skills.chaosBlink.backWindup);
      if (!zhaoWujiBoss.hitDealt && zhaoWujiBoss.stateTimer >= skills.chaosBlink.backWindup) {
        zhaoWujiBoss.hitDealt = true;
        AUDIO.swordSwing(0);
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.55);
        spawnRingVfx(zhaoWujiBoss.pos, 0.8, 6.2, 0xff4b4b, 0.42, 0.3);
        if (!player.dead && distP <= skills.chaosBlink.range && Math.abs(player.pos.y - zhaoWujiBoss.pos.y) <= 4.2) {
          damagePlayer(skills.chaosBlink.damage, '趙無極・亂影瞬身斬');
        }
      }
      if (zhaoWujiBoss.stateTimer >= skills.chaosBlink.backWindup + 0.36) {
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 1.05;
      }
    } else if (zhaoWujiBoss.state === 'thrust_windup') {
      zhaoWujiBoss.rotY = Math.atan2(zhaoWujiBoss.thrustDir.x, zhaoWujiBoss.thrustDir.z);
      zhaoWujiBoss.stateTimer += dt;
      if (zhaoWujiBoss.stateTimer >= skills.thrust.windup) {
        if (zhaoThrustLine) { scene.remove(zhaoThrustLine); zhaoThrustLine = null; }
        zhaoWujiBoss.state = 'thrust_dash';
        zhaoWujiBoss.stateTimer = 0;
        zhaoWujiBoss.hitDealt = false;
        AUDIO.tridentThrust();
      }
    } else if (zhaoWujiBoss.state === 'thrust_dash') {
      zhaoWujiBoss.stateTimer += dt;
      const dashDur = 0.28;
      const stepSpd = skills.thrust.dashDist / dashDur;
      zhaoWujiBoss.pos.x += zhaoWujiBoss.thrustDir.x * stepSpd * dt;
      zhaoWujiBoss.pos.z += zhaoWujiBoss.thrustDir.z * stepSpd * dt;
      if (Math.random() < 0.5) spawnZhaoAfterimage(zhaoWujiBoss.pos, zhaoWujiBoss.rotY, 0xffe484);
      if (!zhaoWujiBoss.hitDealt && !player.dead && distP <= skills.thrust.hitRadius + 1.2 && Math.abs(player.pos.y - zhaoWujiBoss.pos.y) <= 4.0) {
        zhaoWujiBoss.hitDealt = true;
        damagePlayer(skills.thrust.damage, '趙無極・破風直刺');
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.52);
      }
      if (zhaoWujiBoss.stateTimer >= dashDur) {
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 1.05;
      }
    } else if (zhaoWujiBoss.state === 'charge_81_swords') {
      zhaoWujiBoss.rotY = Math.atan2(tdx, tdz);
      zhaoWujiBoss.stateTimer += dt;
      if (zhaoWujiBoss.stateTimer >= skills.myriadSwords.chargeTime) {
        zhaoWujiBoss.state = 'fire_81_swords';
        zhaoWujiBoss.stateTimer = 0;
        zhaoWujiBoss.swordFireTick = 0;
        AUDIO.swordWave();
      }
    } else if (zhaoWujiBoss.state === 'fire_81_swords') {
      zhaoWujiBoss.rotY = Math.atan2(tdx, tdz);
      zhaoWujiBoss.swordFireTick -= dt;
      if (zhaoWujiBoss.swordFireTick <= 0 && zhaoWujiBoss.swordsLeft > 0) {
        const batch = Math.min(3, zhaoWujiBoss.swordsLeft);
        zhaoWujiBoss.swordsLeft -= batch;
        zhaoWujiBoss.swordFireTick = skills.myriadSwords.fireInterval * batch;
        AUDIO.swordSwing(1);
        const baseAim = Math.atan2(tdx, tdz);
        for (let bi = 0; bi < batch; bi++) {
          const sideX = Math.cos(baseAim);
          const sideZ = -Math.sin(baseAim);
          const fan = ((zhaoWujiBoss.swordsLeft + bi) % 9 - 4) * 1.05;
          const start = new THREE.Vector3(
            zhaoWujiBoss.pos.x + sideX * fan - Math.sin(baseAim) * 2.0,
            zhaoWujiBoss.pos.y + 2.2 + ((zhaoWujiBoss.swordsLeft + bi) % 3) * 1.05,
            zhaoWujiBoss.pos.z + sideZ * fan - Math.cos(baseAim) * 2.0
          );
          const aimPt = new THREE.Vector3(
            targetPos.x + (Math.random() - 0.5) * 4.2,
            targetPos.y + 1.2,
            targetPos.z + (Math.random() - 0.5) * 4.2
          );
          const dir = aimPt.sub(start).normalize();
          const grp = createMyriadFlyingSwordMesh(false, 1.08);
          grp.position.copy(start);
          grp.lookAt(start.clone().add(dir));
          scene.add(grp);
          enemyProjectiles.push({
            kind: 'myriad_sword',
            label: '趙無極・萬劍歸宗',
            mesh: grp,
            pos: start,
            dir,
            speed: skills.myriadSwords.speed,
            damage: skills.myriadSwords.damagePerSword,
            life: 2.0,
            hitPlayer: false,
            hitZombies: new Set()
          });
        }
      }
      if (zhaoWujiBoss.swordsLeft <= 0) {
        zhaoWujiBoss.state = 'chase';
        zhaoWujiBoss.skillGapTimer = 1.35;
      }
    }

    zhaoWujiBoss.pos.x = Math.max(-58, Math.min(58, zhaoWujiBoss.pos.x));
    zhaoWujiBoss.pos.z = Math.max(-2105, Math.min(-2050, zhaoWujiBoss.pos.z));
    const groundY = world.getHeightAt(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.z);
    if (zhaoWujiBoss.isFlyingSword && !wantGroundForSkill) {
      const defaultFlyAlt = zhaoWujiBoss.cfg.flyAltitude || 7.6;
      const playerInAir = !player.dead && (player.swordFlight || (player.flightAltOffset || 0) > 1.8);
      const targetAlt = playerInAir ? Math.max(defaultFlyAlt, player.flightAltOffset || 0) : defaultFlyAlt;
      const curAlt = zhaoWujiBoss.flyAlt || 0;
      if (curAlt < targetAlt) {
        zhaoWujiBoss.flyAlt = Math.min(targetAlt, curAlt + dt * 14.0);
      } else {
        zhaoWujiBoss.flyAlt = Math.max(targetAlt, curAlt - dt * 12.0);
      }
    } else {
      zhaoWujiBoss.flyAlt = Math.max(0, (zhaoWujiBoss.flyAlt || 0) - dt * 18.0);
    }
    zhaoWujiBoss.pos.y = groundY + zhaoWujiBoss.flyAlt;

    md.root.position.copy(zhaoWujiBoss.pos);
    md.root.rotation.y = zhaoWujiBoss.rotY;
    window.Entities3D.animateZhaoWuji(
      md,
      {
        state: zhaoWujiBoss.state,
        moving,
        flying: zhaoWujiBoss.isFlyingSword && zhaoWujiBoss.flyAlt > 0.6,
        redHeat,
        phasePct
      },
      dt,
      elapsed
    );
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 玩家【海皇・傳奇三叉戟】連點兩下迴旋投擲（丟出去貫穿敵人，會自己飛回來二次貫穿！）
  // --------------------------------------------------------------------------
  let playerTridentFly = null;

  function isPlayerWieldingTrident() {
    const wp = state.equipped && state.equipped.weapon;
    return Boolean(wp && (wp.isTrident || wp.id === 'relic_water_trident' || (wp.name && wp.name.includes('三叉戟'))));
  }


  function isPlayerWieldingPanguAxe() {
    const wp = state.equipped && state.equipped.weapon;
    return Boolean(wp && (wp.isPanguAxe || wp.id === 'relic_pangu_axe' || (wp.name && wp.name.includes('開天斧'))));
  }

  // 神器【盤古・開天斧】普攻專屬：每砍出一擊都飛出一道「兩個人一般大（寬約 4.4m）」的彩色開天斧氣！
  function spawnPanguSwingAxeWave(stats, isThirdHit, comboStep) {
    const dir = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();
    const scale = isThirdHit ? 1.28 : 1.05;
    const hueBase = (performance.now() * 0.0005 + comboStep * 0.3) % 1;
    const c1 = new THREE.Color().setHSL(hueBase, 1.0, 0.62);
    const c2 = new THREE.Color().setHSL((hueBase + 0.33) % 1, 1.0, 0.65);

    const waveGroup = new THREE.Group();
    const rollGroup = new THREE.Group();
    const arcPlane = new THREE.Group();
    arcPlane.rotation.x = Math.PI / 2;

    const arc = Math.PI * 0.96;
    const outerMat = new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: 0.95 });
    const waveOuter = new THREE.Mesh(new THREE.TorusGeometry(2.2 * scale, 0.24 * scale, 10, 26, arc), outerMat);
    waveOuter.rotation.z = Math.PI / 2 - arc / 2;
    arcPlane.add(waveOuter);

    const innerMat = new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
    const waveInner = new THREE.Mesh(new THREE.TorusGeometry(2.05 * scale, 0.13 * scale, 8, 22, arc * 0.9), innerMat);
    waveInner.rotation.z = Math.PI / 2 - (arc * 0.9) / 2;
    arcPlane.add(waveInner);

    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const waveGlow = new THREE.Mesh(new THREE.RingGeometry(1.05 * scale, 2.38 * scale, 24, 1, Math.PI / 2 - arc / 2, arc), glowMat);
    arcPlane.add(waveGlow);

    if (comboStep === 1) rollGroup.rotation.z = 0.22;
    else if (comboStep === 2) rollGroup.rotation.z = -0.22;
    else rollGroup.rotation.z = Math.PI * 0.5;

    rollGroup.add(arcPlane);
    waveGroup.add(rollGroup);
    waveGroup.rotation.y = player.rotY;

    const startPos = player.pos.clone().add(new THREE.Vector3(0, 1.45, 0)).addScaledVector(dir, 1.8);
    waveGroup.position.copy(startPos);
    scene.add(waveGroup);

    AUDIO.swordWave();
    projectiles.push({
      kind: 'pangu_swing_axe',
      mesh: waveGroup,
      pos: startPos,
      altOffset: player.flightAltOffset || 0,
      dir,
      speed: 31,
      hitRadius: 4.4 * scale,
      damage: Math.round(stats.attack * (isThirdHit ? 1.85 : 1.45)),
      life: 1.05,
      hitIds: new Set()
    });
  }

  // ── 水系禁忌之術：【汪洋大海】（整片地板化為大海 · 減速 · 3~5次深海巨獸咬擊每次5倍基傷 · 持續20s · 冷卻40s）──
  const vastOceanState = {
    active: false,
    timer: 0,
    duration: 20.0,
    radius: 36.0,
    center: new THREE.Vector3(),
    groundY: 0,
    group: null,
    waveRing: null,
    biteTimes: [],
    biteIdx: 0,
    monsters: []
  };

  // ── 神器絕學：【超大斧氣】（玩家召喚城牆級盤古彩虹巨斧從天劈落 · 12倍基傷 · 冷卻32s）──
  const playerPanguAxeAnims = [];

  function damageAllEnemiesInRadius(centerPos, radius, dmg, isCrit = true, applySlow = false) {
    mobs.forEach((m) => {
      if (!m.alive) return;
      if (Math.hypot(m.pos.x - centerPos.x, m.pos.z - centerPos.z) <= radius + 1.0) {
        if (applySlow) m.slowTimer = Math.max(m.slowTimer || 0, 1.6);
        if (dmg > 0) damageMob(m, dmg, isCrit);
      }
    });
    const hitSingleBoss = (b, fn, rAdd = 2.0) => {
      if (b && b.alive && Math.hypot(b.pos.x - centerPos.x, b.pos.z - centerPos.z) <= radius + rAdd) {
        if (applySlow) b.slowTimer = Math.max(b.slowTimer || 0, 1.6);
        if (dmg > 0) fn(dmg, isCrit);
      }
    };
    hitSingleBoss(boss, damageBoss, 2.2);
    hitSingleBoss(corpseDaoist, damageCorpseDaoist, 2.2);
    hitSingleBoss(bloodWolfKing, damageBloodWolfKing, 2.6);
    hitSingleBoss(bloodWolfGod, damageBloodWolfGod, 2.8);
    hitSingleBoss(thousandFaces, damageThousandFaces, 2.2);
    hitSingleBoss(poisonWidow, damagePoisonWidow, 2.2);
    hitSingleBoss(ironPalmBoss, damageIronPalmBoss, 2.6);
    hitSingleBoss(giantTurtleBoss, damageGiantTurtleBoss, 4.5);
    hitSingleBoss(waterKingBoss, damageWaterKingBoss, 2.6);
    hitSingleBoss(zhaoWujiBoss, damageZhaoWujiBoss, 2.8);
    hitSingleBoss(namelessSoulBoss, damageNamelessSoulBoss, 2.8);
    hitSingleBoss(arrayElderBoss, damageArrayElderBoss, 2.8);
    elderClones.forEach((cl) => {
      if (cl.alive && Math.hypot(cl.pos.x - centerPos.x, cl.pos.z - centerPos.z) <= radius + 1.4) {
        if (dmg > 0) damageElderClone(cl, dmg, isCrit);
      }
    });
  }

  function performVastOcean() {
    if (!state.vastOceanUnlocked && !state.unlockedAbilities.includes('vast_ocean')) {
      showToast('尚未解鎖水系禁忌之術【汪洋大海】！（擊敗水鄉綠門陣法老者獲得）', 'warn');
      return;
    }
    if (player.skillVastOceanCooldown > 0) {
      showToast(`【汪洋大海】冷卻中（剩餘 ${player.skillVastOceanCooldown.toFixed(1)} 秒）`, 'warn');
      return;
    }
    const cost = 180;
    if (player.energy < cost) {
      showToast(`靈氣不足！施展【汪洋大海】需要 ${cost} 能量。`, 'warn');
      return;
    }
    player.energy -= cost;
    player.skillVastOceanCooldown = 40.0;

    if (vastOceanState.group) scene.remove(vastOceanState.group);
    vastOceanState.monsters.forEach((m) => scene.remove(m.mesh));
    vastOceanState.monsters.length = 0;

    const gy = world.getHeightAt(player.pos.x, player.pos.z);
    vastOceanState.active = true;
    vastOceanState.timer = 0;
    vastOceanState.center.set(player.pos.x, gy, player.pos.z);
    vastOceanState.groundY = gy;

    // 隨機安排 3 ~ 5 次深海巨獸突襲咬擊時間點（分佈於 20 秒內）
    const totalBites = 3 + Math.floor(Math.random() * 3); // 3, 4, 或 5 次
    const times = [];
    for (let i = 0; i < totalBites; i++) {
      const slotStart = 1.6 + (i * 16.5) / totalBites;
      times.push(slotStart + Math.random() * (14.5 / totalBites));
    }
    times.sort((a, b) => a - b);
    vastOceanState.biteTimes = times;
    vastOceanState.biteIdx = 0;

    const grp = new THREE.Group();
    grp.position.set(player.pos.x, gy + 0.16, player.pos.z);
    const seaDisc = new THREE.Mesh(
      new THREE.CircleGeometry(vastOceanState.radius, 48),
      new THREE.MeshBasicMaterial({ color: 0x0a5b88, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false })
    );
    seaDisc.rotation.x = -Math.PI / 2;
    const waveRing = new THREE.Mesh(
      new THREE.RingGeometry(vastOceanState.radius - 1.4, vastOceanState.radius, 48),
      new THREE.MeshBasicMaterial({ color: 0x5ef7ff, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    waveRing.rotation.x = -Math.PI / 2;
    waveRing.position.y = 0.06;
    grp.add(seaDisc, waveRing);
    scene.add(grp);
    vastOceanState.group = grp;
    vastOceanState.waveRing = waveRing;

    AUDIO.waterSplash();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.65);
    spawnRingVfx(vastOceanState.center, 2.0, vastOceanState.radius, 0x38bdf8, 0.95, 0.35);
    showToast(`🌊 水系禁忌【汪洋大海】展開！整片大地化為深海（持續 20 秒 · 深海巨獸將突襲咬擊 ${totalBites} 次！）`, 'gold');
    updateHUD();
  }

  function performPanguGiantAxe() {
    if (!state.panguGiantAxeUnlocked && !state.unlockedAbilities.includes('pangu_giant_axe')) {
      showToast('尚未解鎖【超大斧氣】！（擊敗水鄉綠門陣法老者獲得）', 'warn');
      return;
    }
    if (player.skillPanguAxeCooldown > 0) {
      showToast(`【超大斧氣】冷卻中（剩餘 ${player.skillPanguAxeCooldown.toFixed(1)} 秒）`, 'warn');
      return;
    }
    const cost = 260;
    if (player.energy < cost) {
      showToast(`靈氣不足！施展【超大斧氣】需要 ${cost} 能量。`, 'warn');
      return;
    }
    player.energy -= cost;
    player.skillPanguAxeCooldown = 32.0;

    const dir = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();
    const tx = player.pos.x + dir.x * 16;
    const tz = player.pos.z + dir.z * 16;
    const gy = world.getHeightAt(tx, tz);
    const axeMesh = window.Entities3D.createPanguAxeMesh();
    axeMesh.scale.setScalar(0.92);
    axeMesh.position.set(tx, gy + 36, tz);
    axeMesh.rotation.set(-0.35, player.rotY, 0);
    scene.add(axeMesh);

    AUDIO.bossCharge(true);
    showToast('🪓 神器絕學【超大斧氣】！召喚彩色盤古開天巨斧自九天劈落！', 'gold');
    playerPanguAxeAnims.push({
      mesh: axeMesh,
      tx, tz, gy,
      age: 0,
      windup: 0.45,
      impacted: false,
      damage: Math.round(getPlayerStats().attack * 12)
    });
    updateHUD();
  }

  function updateVastOceanAndPanguAxe(dt, elapsed) {
    // 1. 更新【汪洋大海】持續 20 秒＋減速＋3~5 次深海巨獸咬擊（每次 5 倍基礎傷害）
    if (vastOceanState.active) {
      vastOceanState.timer += dt;
      if (vastOceanState.waveRing) {
        vastOceanState.waveRing.rotation.z += dt * 0.65;
        const pulse = 1 + Math.sin(elapsed * 4.5) * 0.025;
        vastOceanState.group.scale.set(pulse, 1, pulse);
      }
      // 持續減速海內所有敵人
      damageAllEnemiesInRadius(vastOceanState.center, vastOceanState.radius, 0, false, true);

      // 觸發排程中的深海巨獸竄出咬擊！
      while (vastOceanState.biteIdx < vastOceanState.biteTimes.length && vastOceanState.timer >= vastOceanState.biteTimes[vastOceanState.biteIdx]) {
        vastOceanState.biteIdx += 1;
        // 優先鎖定海內的活著敵人或 Boss
        const candidates = [];
        mobs.forEach((m) => { if (m.alive && Math.hypot(m.pos.x - vastOceanState.center.x, m.pos.z - vastOceanState.center.z) <= vastOceanState.radius) candidates.push(m.pos); });
        elderClones.forEach((cl) => { if (cl.alive && Math.hypot(cl.pos.x - vastOceanState.center.x, cl.pos.z - vastOceanState.center.z) <= vastOceanState.radius) candidates.push(cl.pos); });
        [boss, corpseDaoist, bloodWolfKing, bloodWolfGod, thousandFaces, poisonWidow, ironPalmBoss, giantTurtleBoss, waterKingBoss, zhaoWujiBoss, namelessSoulBoss, arrayElderBoss].forEach((b) => {
          if (b && b.alive && Math.hypot(b.pos.x - vastOceanState.center.x, b.pos.z - vastOceanState.center.z) <= vastOceanState.radius + 4) candidates.push(b.pos);
        });
        let bitePos;
        if (candidates.length > 0) {
          bitePos = candidates[Math.floor(Math.random() * candidates.length)].clone();
        } else {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * (vastOceanState.radius * 0.65);
          bitePos = new THREE.Vector3(vastOceanState.center.x + Math.cos(a) * r, vastOceanState.groundY, vastOceanState.center.z + Math.sin(a) * r);
        }
        const isKraken = Math.random() < 0.45;
        const mMesh = window.Entities3D.createSeaMonsterMesh(isKraken);
        mMesh.position.set(bitePos.x, vastOceanState.groundY - 4.5, bitePos.z);
        mMesh.rotation.y = Math.random() * Math.PI * 2;
        scene.add(mMesh);
        vastOceanState.monsters.push({ mesh: mMesh, baseY: vastOceanState.groundY, age: 0, dur: 1.35 });

        const biteDmg = Math.round(getPlayerStats().attack * 5);
        AUDIO.waterSplash();
        AUDIO.bossSlam();
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.52);
        spawnRingVfx(new THREE.Vector3(bitePos.x, vastOceanState.groundY + 0.3, bitePos.z), 1.0, 9.2, 0x5ef7ff, 0.85, 0.28);
        spawnSparkBurst(new THREE.Vector3(bitePos.x, vastOceanState.groundY + 2.4, bitePos.z), 0x8efcff, 18, 12);
        addFloatingText(new THREE.Vector3(bitePos.x, vastOceanState.groundY + 4.8, bitePos.z), isKraken ? '🐙 深海海怪撕咬！(5倍傷)' : '🦈 巨齒鯊破海狂咬！(5倍傷)', '#72f7ff', 21);
        damageAllEnemiesInRadius(bitePos, 8.2, biteDmg, true, true);
      }

      if (vastOceanState.timer >= vastOceanState.duration) {
        vastOceanState.active = false;
        if (vastOceanState.group) {
          scene.remove(vastOceanState.group);
          vastOceanState.group = null;
        }
      }
    }

    // 更新竄出海面的深海巨獸動畫
    for (let i = vastOceanState.monsters.length - 1; i >= 0; i--) {
      const sm = vastOceanState.monsters[i];
      sm.age += dt;
      const p = Math.min(1, sm.age / sm.dur);
      const lift = Math.sin(p * Math.PI) * 5.6;
      sm.mesh.position.y = sm.baseY - 4.2 + lift;
      sm.mesh.rotation.y += dt * 1.6;
      if (sm.age >= sm.dur) {
        scene.remove(sm.mesh);
        vastOceanState.monsters.splice(i, 1);
      }
    }

    // 2. 更新玩家【超大斧氣】彩色盤古巨斧劈落與爆炸（12 倍基傷！）
    for (let i = playerPanguAxeAnims.length - 1; i >= 0; i--) {
      const a = playerPanguAxeAnims[i];
      a.age += dt;
      const hue = (elapsed * 0.85) % 1;
      if (a.mesh.userData && a.mesh.userData.bladeOuterMat) {
        a.mesh.userData.bladeOuterMat.color.setHSL(hue, 1.0, 0.62);
      }
      if (a.age < a.windup) {
        const p = a.age / a.windup;
        a.mesh.position.y = a.gy + 36 - p * 4;
        a.mesh.rotation.x = -0.35 - p * 0.22;
      } else if (!a.impacted) {
        const fp = Math.min(1, (a.age - a.windup) / 0.24);
        a.mesh.position.y = a.gy + 32 * (1 - fp * fp) + 6;
        a.mesh.rotation.x = -0.57 + fp * 0.85;
        if (fp >= 1) {
          a.impacted = true;
          a.impactTime = a.age;
          AUDIO.heavenSplitExplosion(false);
          camCtrl.shakeIntensity = 1.4;
          spawnRingVfx(new THREE.Vector3(a.tx, a.gy, a.tz), 2.2, 28.0, 0xff79e8, 1.25, 0.42);
          spawnRingVfx(new THREE.Vector3(a.tx, a.gy + 1.0, a.tz), 1.6, 22.0, 0x5ef7ff, 1.05, 0.35);
          spawnSparkBurst(new THREE.Vector3(a.tx, a.gy + 3.0, a.tz), 0xffe066, 42, 20);
          damageAllEnemiesInRadius(new THREE.Vector3(a.tx, a.gy, a.tz), 28.0, a.damage, true, false);
        }
      } else {
        const fadeP = Math.min(1, (a.age - (a.impactTime || a.windup)) / 0.65);
        if (a.mesh.userData) {
          if (a.mesh.userData.handleMat) a.mesh.userData.handleMat.opacity = (1 - fadeP) * 0.92;
          if (a.mesh.userData.bladeOuterMat) a.mesh.userData.bladeOuterMat.opacity = (1 - fadeP) * 0.78;
          if (a.mesh.userData.bladeCoreMat) a.mesh.userData.bladeCoreMat.opacity = (1 - fadeP) * 0.96;
        }
        if (fadeP >= 1) {
          scene.remove(a.mesh);
          playerPanguAxeAnims.splice(i, 1);
        }
      }
    }
  }

  function isPlayerWieldingMythicSword() {
    const wp = state.equipped && state.equipped.weapon;
    return Boolean(wp && wp.rarity === 'mythic' && !isPlayerWieldingTrident());
  }

  function spawnMythicSwingSwordWave(stats, isThirdHit, comboStep) {
    const dir = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();
    const arc = Math.PI * (isThirdHit ? 0.92 : 0.78);
    const scale = isThirdHit ? 1.32 : 1.02;

    const waveGroup = new THREE.Group();
    // 外層 rollGroup 繞飛行軸 (+Z) 滾轉傾斜，確保三段連斬（斜斬／反撩／重劈縱斬）鋒刃永遠朝前、凹陷永遠正對玩家！
    const rollGroup = new THREE.Group();
    const arcPlane = new THREE.Group();
    arcPlane.rotation.x = Math.PI / 2; // +Y 對齊飛行前方 +Z（凹陷面朝玩家 -Z）

    const outerMat = new THREE.MeshBasicMaterial({ color: 0xff3b52, transparent: true, opacity: 0.94 });
    const waveOuter = new THREE.Mesh(new THREE.TorusGeometry(1.38 * scale, 0.13 * scale, 10, 24, arc), outerMat);
    waveOuter.rotation.z = Math.PI / 2 - arc / 2;
    arcPlane.add(waveOuter);

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    const waveCore = new THREE.Mesh(new THREE.TorusGeometry(1.35 * scale, 0.065 * scale, 8, 20, arc * 0.88), coreMat);
    waveCore.rotation.z = Math.PI / 2 - (arc * 0.88) / 2;
    arcPlane.add(waveCore);

    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xff5e4d,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const waveGlow = new THREE.Mesh(new THREE.RingGeometry(0.72 * scale, 1.52 * scale, 22, 1, Math.PI / 2 - arc / 2, arc), glowMat);
    arcPlane.add(waveGlow);

    // 繞飛行前方軸 (+Z) 傾斜：第 1 段右斜斬、第 2 段左斜撩、第 3 段立劈縱斬（凹陷始終面朝玩家！）
    if (comboStep === 1) rollGroup.rotation.z = 0.28;
    else if (comboStep === 2) rollGroup.rotation.z = -0.28;
    else rollGroup.rotation.z = Math.PI * 0.5;

    rollGroup.add(arcPlane);
    waveGroup.add(rollGroup);
    waveGroup.rotation.y = player.rotY;

    const startPos = player.pos.clone().add(new THREE.Vector3(0, 1.25, 0)).addScaledVector(dir, 1.45);
    waveGroup.position.copy(startPos);
    scene.add(waveGroup);

    AUDIO.swordWave();
    projectiles.push({
      kind: 'mythic_swing_wave',
      mesh: waveGroup,
      pos: startPos,
      altOffset: player.flightAltOffset || 0,
      dir,
      speed: isThirdHit ? 32 : 29,
      hitRadius: isThirdHit ? 3.2 : 2.5,
      damage: Math.round(stats.attack * (isThirdHit ? 1.25 : 0.95)),
      life: isThirdHit ? 0.78 : 0.65,
      hitIds: new Set()
    });
  }

  function performTridentBoomerangThrow() {
    if (player.dead || activeModal || player.wolfForm || !isPlayerWieldingTrident()) return false;
    if (playerTridentFly || player.tridentThrowCooldown > 0) return false;
    AUDIO.unlock();
    const stats = getComputedStats();
    player.tridentThrowCooldown = DATA.PLAYER_BASE.tridentThrowCooldown || 1.6;
    player.castingTimer = 0.28;

    const aimPt = getMouseGroundAimPoint(DATA.PLAYER_BASE.tridentThrowRange || 28.0);
    const dx = aimPt.x - player.pos.x;
    const dz = aimPt.z - player.pos.z;
    if (Math.hypot(dx, dz) > 0.4) {
      player.rotY = Math.atan2(dx, dz);
    }
    const start = new THREE.Vector3(player.pos.x, player.pos.y + 1.45, player.pos.z);
    const target3D = new THREE.Vector3(aimPt.x, aimPt.y + 1.3, aimPt.z);
    const dir = target3D.sub(start);
    if (dir.lengthSq() < 0.01) dir.set(Math.sin(player.rotY), 0, Math.cos(player.rotY));
    dir.normalize();

    const mesh = window.Entities3D.createTridentProjectileMesh(1.1);
    mesh.position.copy(start);
    mesh.lookAt(start.clone().add(dir));
    scene.add(mesh);

    if (player.meshData && player.meshData.playerTridentGroup) {
      player.meshData.playerTridentGroup.visible = false;
    }

    playerTridentFly = {
      mesh,
      pos: start,
      dir,
      speed: 38.0,
      maxDist: DATA.PLAYER_BASE.tridentThrowRange || 28.0,
      traveled: 0,
      phase: 'out',
      outDmg: Math.round(stats.attack * (DATA.PLAYER_BASE.tridentThrowOutMult || 2.4)),
      retDmg: Math.round(stats.attack * (DATA.PLAYER_BASE.tridentThrowReturnMult || 2.0)),
      hitOut: new Set(),
      hitRet: new Set()
    };

    AUDIO.tridentThrow();
    spawnRingVfx(start, 0.4, 3.2, 0x52f7ff, 0.35, 0.15);
    addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.5, player.pos.z), '🔱 傳奇三叉戟・迴旋投擲！', '#7efffa', 19);
    return true;
  }

  function updatePlayerTridentBoomerang(dt) {
    if (player.tridentThrowCooldown > 0) {
      player.tridentThrowCooldown = Math.max(0, player.tridentThrowCooldown - dt);
    }
    if (!playerTridentFly) return;
    const tf = playerTridentFly;

    if (tf.phase === 'out') {
      const step = tf.speed * dt;
      tf.pos.addScaledVector(tf.dir, step);
      tf.traveled += step;
      if (tf.traveled >= tf.maxDist) {
        tf.phase = 'return';
        AUDIO.tridentThrow();
        spawnRingVfx(tf.pos, 0.5, 4.2, 0xffdf7a, 0.38, 0.16);
      }
    } else {
      const hand = new THREE.Vector3(player.pos.x, player.pos.y + 1.45, player.pos.z);
      const toHand = hand.clone().sub(tf.pos);
      const d = toHand.length();
      if (d < 1.8 || player.dead) {
        scene.remove(tf.mesh);
        playerTridentFly = null;
        if (player.meshData && player.meshData.playerTridentGroup) {
          player.meshData.playerTridentGroup.visible = isPlayerWieldingTrident();
        }
        AUDIO.tridentCatch();
        spawnRingVfx(hand, 0.35, 2.6, 0x7efffa, 0.3, 0.12);
        return;
      }
      tf.dir.copy(toHand.normalize());
      tf.pos.addScaledVector(tf.dir, (tf.speed * 1.18) * dt);
    }

    tf.mesh.position.copy(tf.pos);
    tf.mesh.lookAt(tf.pos.clone().add(tf.dir));
    tf.mesh.rotation.z += dt * 22;
    if (tf.mesh.userData && tf.mesh.userData.spinRing) {
      tf.mesh.userData.spinRing.rotation.z += dt * 18;
    }

    const hitSet = tf.phase === 'out' ? tf.hitOut : tf.hitRet;
    const dmg = tf.phase === 'out' ? tf.outDmg : tf.retDmg;
    const hitTarget = (key, pos, rad, onHit) => {
      if (hitSet.has(key)) return;
      if (Math.hypot(pos.x - tf.pos.x, pos.z - tf.pos.z) <= rad && Math.abs((pos.y + 1.4) - tf.pos.y) <= 3.2) {
        hitSet.add(key);
        onHit();
        spawnSparkBurst(new THREE.Vector3(pos.x, pos.y + 1.4, pos.z), 0x62f7ff, 10, 8);
      }
    };

    mobs.forEach((m, idx) => { if (m.alive) hitTarget('m_' + idx, m.pos, 2.2, () => damageMob(m, dmg, true)); });
    summonedCorpses.forEach((sc, idx) => { if (sc.alive) hitTarget('sc_' + idx, sc.pos, 2.0, () => damageSummonedCorpse(sc, dmg, true)); });
    summonedBloodWolves.forEach((sw, idx) => { if (sw.alive) hitTarget('sw_' + idx, sw.pos, 2.1, () => damageSummonedBloodWolf(sw, dmg, true)); });
    ancientWaterSouls.forEach((as, idx) => { if (as.alive) hitTarget('as_' + idx, as.pos, 2.2, () => damageAncientWaterSoul(as, dmg, true)); });
    if (boss && boss.alive) hitTarget('boss', boss.pos, 2.8, () => damageBoss(dmg, true));
    if (corpseDaoist && corpseDaoist.alive) hitTarget('corpse', corpseDaoist.pos, 2.5, () => damageCorpseDaoist(dmg, true));
    if (bloodWolfKing && bloodWolfKing.alive) hitTarget('wolf', bloodWolfKing.pos, 3.0, () => damageBloodWolfKing(dmg, true));
    if (bloodWolfGod && bloodWolfGod.alive) hitTarget('wolfgod', bloodWolfGod.pos, 3.8, () => damageBloodWolfGod(dmg, true));
    if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished) hitTarget('ghost', thousandFaces.pos, 2.6, () => damageThousandFaces(dmg, true));
    if (poisonWidow && poisonWidow.alive) hitTarget('widow', poisonWidow.pos, 2.6, () => damagePoisonWidow(dmg, true));
    if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky) hitTarget('iron', ironPalmBoss.pos, 3.0, () => damageIronPalmBoss(dmg, true));
    if (giantTurtleBoss && giantTurtleBoss.alive) hitTarget('turtle', giantTurtleBoss.pos, 4.8, () => damageGiantTurtleBoss(dmg, true));
    if (waterKingBoss && waterKingBoss.alive) hitTarget('waterking', waterKingBoss.pos, 2.8, () => damageWaterKingBoss(dmg, true));
    if (zhaoWujiBoss && zhaoWujiBoss.alive) hitTarget('zhaowuji', zhaoWujiBoss.pos, 2.6, () => damageZhaoWujiBoss(dmg, true));
    if (namelessSoulBoss && namelessSoulBoss.alive) hitTarget('nameless', namelessSoulBoss.pos, 2.6, () => damageNamelessSoulBoss(dmg, true));
  }

  // --------------------------------------------------------------------------
  // 輕功水上飄 (H) ＆ 擊敗河底巨鼋後獲得之水行神通：【大水刃】(I) ＋ 【水線】
  // --------------------------------------------------------------------------
  function toggleWaterWalk() {
    if (player.dead || activeModal || fountainOraAnim.active || tribulationAnim.active) return;
    if (player.waterWalk) {
      player.waterWalk = false;
      AUDIO.uiClick();
      showToast('🌊 已關閉【輕功水上飄】！（在河中落水會每秒溺水 -100 血，隨時再按 [H] 即可浮上水面！）', 'info');
    } else {
      if (player.energy < 1 && !(state.authorOverrides && state.authorOverrides.infiniteEnergy)) {
        showToast('能量不足，稍待氣力回復後即可按 [H] 浮出水面！', 'warn');
        return;
      }
      const wasSinking = player.waterSinkTimer > 0;
      player.waterWalk = true;
      player.waterSinkTimer = 0;
      player.waterDrownTick = 0;
      AUDIO.waterSplash();
      spawnRingVfx(new THREE.Vector3(player.pos.x, 1.66, player.pos.z), 0.5, 3.8, 0x52f7ff, 0.55, 0.16);
      showToast(
        wasSinking
          ? '🌊 【輕功水上飄】破水浮出水面！踏波疾行（每秒耗氣 4）'
          : '🌊 已開啟【輕功水上飄】！可在大河水面踏波疾行（每秒耗氣 4 · 落水每秒扣 100 血，隨時按 H 浮上）！',
        'gold'
      );
    }
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 青雲宗秘境隱藏 Boss：【劍冢守墓靈・無名殘魂】（HP 60000 · 非必打秘境 Boss！）
  // 能力：斬天(1000) | 斬神(青綠十倍天降巨劍氣 1000) | 10800連斬(舉劍1s→背後0.1s→單手→四方殘影→四尊神像同斬 共2000)
  //      雨斬(10秒劍氣雨 每道100) | 一劍開天(以身化劍＋全遊戲最壯觀開天巨爆 3000)
  // 擊敗獲得：劍冢絕學【一劍開天】（傷害為基傷 10 倍 · 冷卻 30 秒）！
  // --------------------------------------------------------------------------
  let namelessSoulBoss = null;
  const namelessSkyWaves = [];
  const namelessGodSlashes = [];
  const namelessRainBolts = [];
  const heavenSplitVfx = [];
  let heavenFlashTimer = 0;

  const namelessRainState = {
    active: false,
    timer: 0,
    duration: 10.0,
    spawnTick: 0
  };

  const nameless10800Anim = {
    active: false,
    timer: 0,
    stage: 1,
    clonesSpawned: 0,
    hitTick: 0,
    ticksDone: 0,
    totalTicks: 22,
    dmgDealt: 0,
    baseCamYaw: 0,
    origin: new THREE.Vector3(),
    bossStart: new THREE.Vector3(),
    bossAnchor: new THREE.Vector3(),
    clones: [],
    statues: [],
    slashArcs: []
  };

  const playerHeavenSplitAnim = {
    active: false,
    timer: 0,
    impacted: false,
    cleaveYaw: 0,
    startPos: new THREE.Vector3(),
    targetPos: new THREE.Vector3(),
    pivotGroup: null,
    swordMesh: null,
    slashArcMesh: null,
    targetRing: null,
    mergeOrb: null
  };

  // 玩家施放【一劍開天】時的動態全景拉遠鏡頭控制器（看清 22m 巨劍劈落與整片 44m 電火碎石衝擊波！）
  const heavenCamZoom = {
    extraDist: 0,
    extraHeight: 0,
    holdTimer: 0,
    focusBlend: 0,
    focusPos: new THREE.Vector3()
  };

  function triggerHeavenSplitScreenFlash() {
    heavenFlashTimer = 0.95;
    const el = document.getElementById('heaven-split-flash');
    if (el) {
      el.classList.remove('hidden');
      el.style.opacity = '0.98';
    }
  }

  // 建立一段曲折狂暴的 3D 閃電光束（供一劍開天滿場電火使用！）
  function createZigzagLightning(startPos, endPos, colorHex, thickness = 0.22) {
    const grp = new THREE.Group();
    const segs = 5;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || 0x9efeff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    let prev = startPos.clone();
    for (let i = 1; i <= segs; i++) {
      const f = i / segs;
      const nxt = new THREE.Vector3(
        startPos.x + (endPos.x - startPos.x) * f + (i < segs ? (Math.random() - 0.5) * 2.8 : 0),
        startPos.y + (endPos.y - startPos.y) * f + (i < segs ? (Math.random() - 0.5) * 2.2 : 0),
        startPos.z + (endPos.z - startPos.z) * f + (i < segs ? (Math.random() - 0.5) * 2.8 : 0)
      );
      const diff = nxt.clone().sub(prev);
      const len = Math.max(0.2, diff.length());
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(thickness * 0.7, thickness, len, 5), mat);
      seg.position.copy(prev).addScaledVector(diff, 0.5);
      seg.lookAt(nxt);
      seg.rotateX(Math.PI / 2);
      grp.add(seg);
      prev = nxt;
    }
    grp.userData.mat = mat;
    return grp;
  }

  // 建立高舉弧線劈天巨劍容器（樞紐位於斬落點，讓巨劍可從頭頂後方大弧線劈落大地！）
  function createCleavingHeavenSwordRig(originPos, yaw, scale = 1.25) {
    const pivot = new THREE.Group();
    pivot.position.set(originPos.x, originPos.y + 0.5, originPos.z);
    pivot.rotation.y = yaw;

    // 讓 createHeavenSplittingSwordMesh（劍尖在 y=0，劍柄在 y=19.7）反轉並掛於樞紐上：
    // 劍柄在樞紐處，劍尖向外伸出 22m，如此繞 X 軸由 -2.15 → +0.08 揮動時就是極具壓迫感的「高舉過頂劈天一劍」！
    const arm = new THREE.Group();
    const sw = window.Entities3D.createHeavenSplittingSwordMesh(scale);
    sw.rotation.x = Math.PI; // 翻轉讓劍柄靠近樞紐、劍尖朝高空伸出！
    sw.position.y = 20.5 * scale;
    arm.add(sw);

    // 揮斬時拖出的巨幅青金赤焰開天月牙劍芒殘影！
    const slashArcMat = new THREE.MeshBasicMaterial({
      color: 0x62ffe0,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const slashArc = new THREE.Mesh(
      new THREE.RingGeometry(10.5 * scale, 21.5 * scale, 32, 1, -Math.PI * 0.1, Math.PI * 0.72),
      slashArcMat
    );
    slashArc.rotation.y = Math.PI / 2;
    arm.add(slashArc);

    pivot.add(arm);
    scene.add(pivot);
    return { pivot, arm, swordMesh: sw, slashArc };
  }

  // 全遊戲最壯觀的【一劍開天】終極大招爆炸：一大片雷電烈火 ＋ 漫天飛濺碎石 ＋ 狂暴立體衝擊波！
  function spawnHeavenSplitExplosion(origin, isPlayer = false, cleaveYaw = 0) {
    AUDIO.heavenSplitExplosion(false);
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 1.38);
    triggerHeavenSplitScreenFlash();

    const g = new THREE.Group();
    g.position.set(origin.x, origin.y, origin.z);

    // 1. 貫穿九霄的 76m 開天斬裂光柱（白核＋青綠劍光＋炙烈赤金外暈）
    const pillarCore = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 4.6, 76, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pillarCore.position.y = 38;
    const pillarJade = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 9.2, 76, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x3ef8c4, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pillarJade.position.y = 38;
    const pillarFire = new THREE.Mesh(
      new THREE.CylinderGeometry(9.5, 14.5, 58, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff7a22, transparent: true, opacity: 0.44, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pillarFire.position.y = 29;
    g.add(pillarCore, pillarJade, pillarFire);

    // 2. 狂暴立體 3D 橫掃衝擊波（實體巨型氣浪環＋高速膨脹衝擊穹頂＋直立劈天衝擊劍幕！）
    const shockTorus = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 1.45, 12, 42),
      new THREE.MeshBasicMaterial({ color: 0xbafff4, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    shockTorus.rotation.x = Math.PI / 2;
    shockTorus.position.y = 1.6;
    const shockTorusFire = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 1.15, 10, 38),
      new THREE.MeshBasicMaterial({ color: 0xffae33, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    shockTorusFire.rotation.x = Math.PI / 2;
    shockTorusFire.position.y = 2.6;
    const shockDome = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 22, 16),
      new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.56, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    shockDome.position.y = 1.4;
    const shockWaveWall = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 4.6, 9.5, 28, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    shockWaveWall.position.y = 4.6;
    g.add(shockTorus, shockTorusFire, shockDome, shockWaveWall);

    // 3. ⚡ 一大片肆虐雷電（18 道曲折青白／金紫天雷電弧橫掃整片焦土！）
    const lightnings = [];
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const dist = 7 + Math.random() * 19;
      const startP = i % 3 === 0
        ? new THREE.Vector3((Math.random() - 0.5) * 6, 22 + Math.random() * 16, (Math.random() - 0.5) * 6)
        : new THREE.Vector3(Math.cos(ang) * 1.5, 1.8 + Math.random() * 4.5, Math.sin(ang) * 1.5);
      const endP = new THREE.Vector3(Math.cos(ang) * dist, 0.3 + Math.random() * 3.8, Math.sin(ang) * dist);
      const col = i % 3 === 0 ? 0xffffff : (i % 3 === 1 ? 0x58ffff : 0xffe46b);
      const bolt = createZigzagLightning(startP, endP, col, i % 3 === 0 ? 0.32 : 0.2);
      g.add(bolt);
      lightnings.push(bolt);
    }

    // 4. 🔥 一大片烈焰電火海（26 團翻湧赤橙／亮金／電青爆炸火球與火柱！）
    const fireballs = [];
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * 18.5;
      const fCol = i % 4 === 0 ? 0xff4512 : (i % 4 === 1 ? 0xff9424 : (i % 4 === 2 ? 0xffe066 : 0x4effcc));
      const fMat = new THREE.MeshBasicMaterial({
        color: fCol,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const baseR = 1.4 + Math.random() * 2.4;
      const mesh = new THREE.Mesh(
        i % 2 === 0 ? new THREE.SphereGeometry(baseR, 10, 8) : new THREE.ConeGeometry(baseR * 0.9, baseR * 3.2, 7),
        fMat
      );
      mesh.position.set(Math.cos(ang) * rad, 0.9 + Math.random() * 2.2, Math.sin(ang) * rad);
      g.add(mesh);
      fireballs.push({
        mesh,
        mat: fMat,
        vx: Math.cos(ang) * (2.5 + Math.random() * 6.5),
        vy: 3.5 + Math.random() * 9.5,
        vz: Math.sin(ang) * (2.5 + Math.random() * 6.5),
        baseR
      });
    }

    // 5. 🪨 漫天飛濺的一大片碎石（48 塊立體巨石／焦岩／熾熱熔石翻滾狂飛＋12 塊炸裂地刺巨岩！）
    const rockDarkMat = new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.94, metalness: 0.08 });
    const rockEmberMat = new THREE.MeshStandardMaterial({
      color: 0x3b2418,
      emissive: 0xff5a18,
      emissiveIntensity: 0.85,
      roughness: 0.82
    });
    const rockJadeMat = new THREE.MeshStandardMaterial({
      color: 0x1e383c,
      emissive: 0x38f8c2,
      emissiveIntensity: 0.72,
      roughness: 0.75
    });
    const rocks = [];
    for (let i = 0; i < 48; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 10 + Math.random() * 26;
      const rSize = 0.42 + Math.random() * 1.15;
      const rMat = i % 4 === 0 ? rockEmberMat : (i % 5 === 0 ? rockJadeMat : rockDarkMat);
      const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(rSize, 0), rMat);
      rk.scale.set(0.8 + Math.random() * 0.7, 0.7 + Math.random() * 0.7, 0.8 + Math.random() * 0.7);
      rk.position.set(Math.cos(ang) * (1.2 + Math.random() * 5.0), 0.8 + Math.random() * 2.2, Math.sin(ang) * (1.2 + Math.random() * 5.0));
      g.add(rk);
      rocks.push({
        mesh: rk,
        vx: Math.cos(ang) * spd,
        vy: 14 + Math.random() * 24,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        bounced: false
      });
    }

    // 12 塊環形崩裂隆起的地表岩刺與 14 團翻滾焦土塵雲
    const craterSlabs = [];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const slab = new THREE.Mesh(new THREE.ConeGeometry(1.4 + (i % 3) * 0.45, 4.8 + (i % 3) * 1.6, 5), i % 2 === 0 ? rockDarkMat : rockEmberMat);
      slab.position.set(Math.cos(ang) * 9.5, 1.4, Math.sin(ang) * 9.5);
      slab.rotation.z = -Math.cos(ang) * 0.52;
      slab.rotation.x = Math.sin(ang) * 0.52;
      g.add(slab);
      craterSlabs.push(slab);
    }
    const dustClouds = [];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const dMat = new THREE.MeshBasicMaterial({ color: 0x6b5c4d, transparent: true, opacity: 0.46, depthWrite: false });
      const dust = new THREE.Mesh(new THREE.SphereGeometry(2.4 + Math.random() * 1.6, 8, 7), dMat);
      dust.position.set(Math.cos(ang) * 5.0, 1.6, Math.sin(ang) * 5.0);
      g.add(dust);
      dustClouds.push({ mesh: dust, mat: dMat, vx: Math.cos(ang) * 11.5, vz: Math.sin(ang) * 11.5 });
    }

    // 沿著劈劍方向的巨大大地劍溝裂痕光束
    const cleaveScar = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 36),
      new THREE.MeshBasicMaterial({ color: 0xffd269, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    cleaveScar.rotation.x = -Math.PI / 2;
    cleaveScar.rotation.z = cleaveYaw;
    cleaveScar.position.y = 0.25;
    g.add(cleaveScar);

    scene.add(g);
    heavenSplitVfx.push({
      group: g,
      pillarCore,
      pillarJade,
      pillarFire,
      shockTorus,
      shockTorusFire,
      shockDome,
      shockWaveWall,
      lightnings,
      fireballs,
      rocks,
      craterSlabs,
      dustClouds,
      cleaveScar,
      life: 0,
      maxLife: 2.35
    });

    // 6. 五層地面擴散衝擊波環＋熾熱雷火粒子噴泉
    spawnRingVfx(new THREE.Vector3(origin.x, origin.y + 0.2, origin.z), 2.2, 44.0, 0xffffff, 1.0, 0.48);
    spawnRingVfx(new THREE.Vector3(origin.x, origin.y + 0.35, origin.z), 1.8, 38.0, 0xff8c24, 0.96, 0.42);
    spawnRingVfx(new THREE.Vector3(origin.x, origin.y + 0.5, origin.z), 1.5, 32.0, 0x4effcc, 0.95, 0.38);
    spawnRingVfx(new THREE.Vector3(origin.x, origin.y + 0.65, origin.z), 1.2, 25.0, 0xffe27a, 0.9, 0.32);
    spawnRingVfx(new THREE.Vector3(origin.x, origin.y + 0.8, origin.z), 1.0, 18.0, 0x58ffff, 0.85, 0.26);
    spawnSparkBurst(new THREE.Vector3(origin.x, origin.y + 2.4, origin.z), 0xff8420, 52, 24);
    spawnSparkBurst(new THREE.Vector3(origin.x, origin.y + 3.0, origin.z), 0x58ffd2, 48, 22);
    addFloatingText(
      new THREE.Vector3(origin.x, origin.y + 7.2, origin.z),
      isPlayer ? '⚔️ 一 劍 開 天 ！！' : '☄️ 無名殘魂・一劍開天！！',
      '#ffe57a',
      30
    );
  }

  function updateHeavenSplitVfx(dt) {
    if (heavenFlashTimer > 0) {
      heavenFlashTimer = Math.max(0, heavenFlashTimer - dt);
      const el = document.getElementById('heaven-split-flash');
      if (el) {
        if (heavenFlashTimer <= 0) {
          el.style.opacity = '0';
          el.classList.add('hidden');
        } else {
          el.style.opacity = String(Math.pow(heavenFlashTimer / 0.95, 1.5) * 0.94);
        }
      }
    }
    for (let i = heavenSplitVfx.length - 1; i >= 0; i--) {
      const fx = heavenSplitVfx[i];
      fx.life += dt;
      const p = Math.min(1, fx.life / fx.maxLife);
      const easeOut = 1 - Math.pow(1 - p, 2.5);
      const fade = Math.max(0, 1 - Math.pow(p, 1.3));

      // 光柱擴散與消退
      fx.pillarCore.scale.set(1 + p * 1.8, 1, 1 + p * 1.8);
      fx.pillarCore.material.opacity = Math.max(0, (1 - p * 1.35) * 0.98);
      fx.pillarJade.scale.set(1 + easeOut * 2.6, 1, 1 + easeOut * 2.6);
      fx.pillarJade.material.opacity = fade * 0.65;
      fx.pillarJade.rotation.y += dt * 4.5;
      fx.pillarFire.scale.set(1 + easeOut * 2.9, 1, 1 + easeOut * 2.9);
      fx.pillarFire.material.opacity = fade * 0.44;
      fx.pillarFire.rotation.y -= dt * 3.8;

      // 狂暴立體衝擊波急速橫掃 44m！
      const shockScale = 1 + easeOut * 12.2;
      fx.shockTorus.scale.set(shockScale, shockScale, 1 + easeOut * 1.8);
      fx.shockTorus.material.opacity = Math.max(0, (1 - p * 1.25) * 0.92);
      fx.shockTorusFire.scale.set(shockScale * 0.88, shockScale * 0.88, 1 + easeOut * 2.2);
      fx.shockTorusFire.material.opacity = Math.max(0, (1 - p * 1.2) * 0.78);
      const domeS = 1 + easeOut * 10.5;
      fx.shockDome.scale.set(domeS, domeS * 0.68, domeS);
      fx.shockDome.material.opacity = Math.max(0, (1 - p * 1.45) * 0.56);
      const wallS = 1 + easeOut * 9.5;
      fx.shockWaveWall.scale.set(wallS, 1 + easeOut * 0.8, wallS);
      fx.shockWaveWall.material.opacity = Math.max(0, (1 - p * 1.3) * 0.62);
      fx.shockWaveWall.rotation.y += dt * 3.2;

      // 閃電電弧高頻狂閃跳動
      for (let l = 0; l < fx.lightnings.length; l++) {
        const bolt = fx.lightnings[l];
        bolt.visible = p < 0.78 && Math.random() > 0.22;
        if (bolt.userData.mat) bolt.userData.mat.opacity = Math.max(0, (1 - p * 1.2) * 0.96);
        bolt.rotation.y += (Math.random() - 0.5) * 0.14;
      }

      // 火焰電火球翻滾升騰膨脹
      for (let f = 0; f < fx.fireballs.length; f++) {
        const fb = fx.fireballs[f];
        fb.mesh.position.x += fb.vx * dt;
        fb.mesh.position.y += fb.vy * dt;
        fb.mesh.position.z += fb.vz * dt;
        fb.vy *= Math.max(0.2, 1 - dt * 1.6);
        const fs = 1 + easeOut * 1.85;
        fb.mesh.scale.set(fs, fs * 1.25, fs);
        fb.mat.opacity = Math.max(0, (1 - p * 1.15) * 0.86);
      }

      // 48 塊碎石受重力拋飛翻滾並彈地
      for (let r = 0; r < fx.rocks.length; r++) {
        const rk = fx.rocks[r];
        rk.vy -= 36 * dt;
        rk.mesh.position.x += rk.vx * dt;
        rk.mesh.position.y += rk.vy * dt;
        rk.mesh.position.z += rk.vz * dt;
        rk.mesh.rotation.x += rk.rx * dt;
        rk.mesh.rotation.y += rk.ry * dt;
        if (rk.mesh.position.y < 0.35) {
          rk.mesh.position.y = 0.35;
          if (!rk.bounced) {
            rk.bounced = true;
            rk.vy = Math.abs(rk.vy) * 0.36;
            rk.vx *= 0.62;
            rk.vz *= 0.62;
          } else {
            rk.vy = 0;
            rk.vx *= 0.85;
            rk.vz *= 0.85;
          }
        }
        if (p > 0.72) {
          const shrink = Math.max(0.01, 1 - (p - 0.72) / 0.28);
          rk.mesh.scale.multiplyScalar(0.95 + shrink * 0.05);
        }
      }

      // 地表崩裂岩刺後段緩沉消退
      const slabScaleY = p < 0.7 ? 1 : Math.max(0.02, 1 - (p - 0.7) / 0.3);
      for (let c = 0; c < fx.craterSlabs.length; c++) {
        fx.craterSlabs[c].scale.y = slabScaleY;
      }

      // 焦土塵雲向外翻滾擴散
      for (let d = 0; d < fx.dustClouds.length; d++) {
        const dc = fx.dustClouds[d];
        dc.mesh.position.x += dc.vx * dt;
        dc.mesh.position.z += dc.vz * dt;
        dc.mesh.position.y += dt * 2.2;
        const ds = 1 + easeOut * 2.6;
        dc.mesh.scale.set(ds, ds * 0.75, ds);
        dc.mat.opacity = Math.max(0, (1 - p) * 0.44);
      }

      fx.cleaveScar.material.opacity = fade * 0.9;

      if (fx.life >= fx.maxLife) {
        scene.remove(fx.group);
        heavenSplitVfx.splice(i, 1);
      }
    }
  }

  function cleanupNameless10800Meshes() {
    while (nameless10800Anim.clones.length > 0) {
      const c = nameless10800Anim.clones.pop();
      const root = c && (c.root || (c.md && c.md.root));
      if (root) scene.remove(root);
    }
    while (nameless10800Anim.statues.length > 0) {
      const st = nameless10800Anim.statues.pop();
      scene.remove(st);
    }
    while (nameless10800Anim.slashArcs.length > 0) {
      const sl = nameless10800Anim.slashArcs.pop();
      scene.remove(sl.mesh);
    }
    const ov = document.getElementById('nameless-10800-overlay');
    if (ov) ov.classList.add('hidden');
    const cin = document.getElementById('cinema-overlay');
    if (cin) cin.classList.add('hidden');
  }

  function spawn10800SlashArc(origin, colorHex, scale) {
    const sc = scale || 1.0;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex || 0x58ffd2,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(1.2 * sc, 2.2 * sc, 18, 1, 0, Math.PI * 1.15), mat);
    mesh.position.set(
      origin.x + (Math.random() - 0.5) * 2.8,
      origin.y + 1.0 + Math.random() * 2.6,
      origin.z + (Math.random() - 0.5) * 2.8
    );
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    scene.add(mesh);
    nameless10800Anim.slashArcs.push({ mesh, mat, life: 0, maxLife: 0.24 });
  }

  function startNameless10800Cutscene() {
    if (nameless10800Anim.active || player.dead || !namelessSoulBoss) return;
    cleanupNameless10800Meshes();
    clearHeldInputs();
    stopWaterBeam();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }
    const gy = world.getHeightAt(player.pos.x, player.pos.z);
    player.pos.y = gy;

    nameless10800Anim.active = true;
    nameless10800Anim.timer = 0;
    nameless10800Anim.stage = 1;
    nameless10800Anim.clonesSpawned = 0;
    nameless10800Anim.hitTick = 0.08;
    nameless10800Anim.ticksDone = 0;
    nameless10800Anim.dmgDealt = 0;
    nameless10800Anim.origin.copy(player.pos);
    nameless10800Anim.bossStart.copy(namelessSoulBoss.pos);

    // 固定無名殘魂站位於玩家身前 3.0m（穩重不亂跳轉！），攝影機以流暢固定側角緩慢拉遠
    const dirX = Math.sin(player.rotY);
    const dirZ = Math.cos(player.rotY);
    nameless10800Anim.bossAnchor.set(player.pos.x - dirX * 3.0, gy, player.pos.z - dirZ * 3.0);
    nameless10800Anim.baseCamYaw = Math.atan2(dirX, dirZ) + 0.72;

    const ov = document.getElementById("nameless-10800-overlay");
    const cntEl = document.getElementById("nameless-10800-count");
    const stgEl = document.getElementById("nameless-10800-stage");
    if (ov) ov.classList.remove("hidden");
    if (cntEl) cntEl.textContent = "1";
    if (stgEl) stgEl.textContent = "⚔️ 第一重：單手起勢・漸速連斬";

    const cin = document.getElementById("cinema-overlay");
    const topBar = document.querySelector("#cinema-overlay .cinema-bar.top");
    const subEl = document.getElementById("cinema-subtitle");
    if (cin) cin.classList.remove("hidden");
    if (topBar) topBar.textContent = "⚔️ 劍 冢 禁 術 ・ 一 萬 零 八 百 連 斬 ⚔️";
    if (subEl) subEl.textContent = "「無名殘魂單手起劍——由慢漸疾、劍影漸密！」";
  }

  function updateNameless10800Cutscene(dt, elapsed) {
    if (!nameless10800Anim.active || !namelessSoulBoss) return;
    nameless10800Anim.timer += dt;
    const t = nameless10800Anim.timer;
    const o = nameless10800Anim.origin;
    const cntEl = document.getElementById("nameless-10800-count");
    const stgEl = document.getElementById("nameless-10800-stage");
    const subEl = document.getElementById("cinema-subtitle");

    // 更新飛散斬痕
    for (let i = nameless10800Anim.slashArcs.length - 1; i >= 0; i--) {
      const sl = nameless10800Anim.slashArcs[i];
      sl.life += dt;
      const lp = sl.life / sl.maxLife;
      sl.mat.opacity = Math.max(0, (1 - lp) * 0.92);
      sl.mesh.scale.setScalar(1 + lp * 0.75);
      if (sl.life >= sl.maxLife) {
        scene.remove(sl.mesh);
        nameless10800Anim.slashArcs.splice(i, 1);
      }
    }

    // 階段 2 (1.35s ~ 2.70s)：四方殘影依序從東西南北踏出定點齊斬（不亂繞跳！）
    if (t >= 1.35 && nameless10800Anim.stage < 2) {
      nameless10800Anim.stage = 2;
      if (stgEl) stgEl.textContent = "⚔️ 第二重：四方殘影依次現身・劍網合圍！";
      if (subEl) subEl.textContent = "「劍影化四——東西南北四方殘影依次踏出，萬道劍氣越斬越疾！」";
    }
    if (t >= 1.35 && nameless10800Anim.clonesSpawned < 4) {
      const cloneSlots = [
        [4.8, 0, 1.35],
        [-4.8, 0, 1.52],
        [0, 4.8, 1.69],
        [0, -4.8, 1.86]
      ];
      while (nameless10800Anim.clonesSpawned < 4 && t >= cloneSlots[nameless10800Anim.clonesSpawned][2]) {
        const [dx, dz] = cloneSlots[nameless10800Anim.clonesSpawned];
        nameless10800Anim.clonesSpawned += 1;
        AUDIO.blinkFlash();
        const cm = window.Entities3D.createNamelessSoulMesh();
        cm.root.position.set(o.x + dx, o.y, o.z + dz);
        cm.root.rotation.set(0, Math.atan2(-dx, -dz), 0);
        scene.add(cm.root);
        spawnRingVfx(new THREE.Vector3(o.x + dx, o.y + 0.25, o.z + dz), 0.5, 3.6, 0x58ffd2, 0.5, 0.16);
        nameless10800Anim.clones.push({ md: cm, dx, dz, bornAt: t });
      }
    }

    // 階段 3 (2.70s ~ 4.10s)：四尊古劍神像自墳場大地緩緩升起，齊舉巨劍轟斬終結！
    if (t >= 2.70 && nameless10800Anim.stage < 3) {
      nameless10800Anim.stage = 3;
      AUDIO.namelessGodSlash(true);
      camCtrl.shakeIntensity = 0.85;
      if (stgEl) stgEl.textContent = "⚡ 第三重：四尊古劍神像破土降世・10800 斬齊斬！！";
      if (subEl) subEl.textContent = "「萬古劍冢四尊古劍神像齊齊升起——與四方殘影同斬出最終一萬零八百劍！！」";
      [[9.8, -9.8], [-9.8, -9.8], [9.8, 9.8], [-9.8, 9.8]].forEach(([dx, dz]) => {
        const st = window.Entities3D.createSwordGodStatueMesh();
        st.position.set(o.x + dx, o.y - 11.0, o.z + dz);
        st.rotation.set(0, Math.atan2(-dx, -dz), 0);
        st.userData.bornAt = t;
        scene.add(st);
        nameless10800Anim.statues.push(st);
        spawnRingVfx(new THREE.Vector3(o.x + dx, o.y + 0.3, o.z + dz), 1.0, 8.5, 0xffe27a, 0.8, 0.28);
      });
    }

    // 循序漸進的指數斬數曲線：1 → 120（單手漸速）→ 2,400（四方殘影）→ 10,800（四神同斬終結！）
    let displayHits = 1;
    if (t < 1.35) {
      const p1 = t / 1.35;
      displayHits = Math.max(1, Math.round(1 + Math.pow(p1, 2.3) * 119));
    } else if (t < 2.70) {
      const p2 = (t - 1.35) / 1.35;
      displayHits = Math.round(120 + Math.pow(p2, 1.85) * 2280);
    } else {
      const p3 = Math.min(1, (t - 2.70) / 1.35);
      displayHits = Math.min(10800, Math.round(2400 + Math.pow(p3, 1.45) * 8400));
    }
    if (cntEl) cntEl.textContent = displayHits.toLocaleString();

    // 循序漸進的揮斬節奏與遞增傷害（單手慢→快、四方密、四神重斬終結，總傷害精準 2000！）
    const totalDmgTarget = DATA.ENEMIES.boss_nameless_soul.skills.tenThousandSlashes.totalDamage || 2000;
    const hitSchedule = [
      // 第一重：單手起勢（緩→漸快，6 擊共 260 傷）
      { at: 0.14, dmg: 25, stg: 1 }, { at: 0.42, dmg: 30, stg: 1 }, { at: 0.68, dmg: 38, stg: 1 },
      { at: 0.90, dmg: 45, stg: 1 }, { at: 1.10, dmg: 55, stg: 1 }, { at: 1.26, dmg: 67, stg: 1 },
      // 第二重：四方殘影（漸密加速，7 擊共 640 傷）
      { at: 1.48, dmg: 70, stg: 2 }, { at: 1.68, dmg: 78, stg: 2 }, { at: 1.88, dmg: 86, stg: 2 },
      { at: 2.06, dmg: 94, stg: 2 }, { at: 2.24, dmg: 100, stg: 2 }, { at: 2.40, dmg: 104, stg: 2 }, { at: 2.56, dmg: 108, stg: 2 },
      // 第三重：四尊神像齊斬（高速高潮＋最終四神合斬，6 擊共 1100 傷 → 精準合計 2000！）
      { at: 2.98, dmg: 120, stg: 3 }, { at: 3.16, dmg: 135, stg: 3 }, { at: 3.34, dmg: 150, stg: 3 },
      { at: 3.52, dmg: 165, stg: 3 }, { at: 3.70, dmg: 180, stg: 3 }, { at: 3.94, dmg: 350, stg: 3, isFinal: true }
    ];
    while (nameless10800Anim.ticksDone < hitSchedule.length && t >= hitSchedule[nameless10800Anim.ticksDone].at) {
      const ev = hitSchedule[nameless10800Anim.ticksDone];
      nameless10800Anim.ticksDone += 1;
      const isLast = Boolean(ev.isFinal);
      const hitDmg = isLast ? Math.max(1, totalDmgTarget - nameless10800Anim.dmgDealt) : ev.dmg;
      nameless10800Anim.dmgDealt += hitDmg;

      AUDIO.namelessMultiSlash(ev.stg);
      if (isLast) AUDIO.namelessGodSlash(true);
      camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, isLast ? 1.05 : 0.16 + ev.stg * 0.16);

      const arcCount = isLast ? 5 : ev.stg;
      for (let a = 0; a < arcCount; a++) {
        spawn10800SlashArc(o, ev.stg === 3 ? 0xffe27a : 0x58ffd2, 0.72 + ev.stg * 0.42);
      }
      if (isLast) {
        spawnRingVfx(o, 1.4, 16.0, 0xffe27a, 0.9, 0.32);
        spawnRingVfx(o, 1.0, 12.0, 0x58ffd2, 0.85, 0.25);
      }
      spawnSparkBurst(new THREE.Vector3(o.x, o.y + 1.6, o.z), ev.stg === 3 ? 0xffe27a : 0x58ffd2, isLast ? 28 : 6 + ev.stg * 4, isLast ? 16 : 10);

      if (!(state.authorOverrides && state.authorOverrides.godMode)) {
        if (player.wolfForm) {
          player.wolfHp -= hitDmg;
          if (player.wolfHp <= 0) exitWolfForm(true);
        } else {
          player.hp = Math.max(0, player.hp - hitDmg);
        }
        player.hurtFlash = isLast ? 0.45 : 0.18;
        updateHUD();
      }
      addFloatingText(
        new THREE.Vector3(o.x + (Math.random() - 0.5) * 2.0, o.y + 2.2 + Math.random() * 1.2, o.z),
        isLast ? `⚡ 10800斬終結 -${hitDmg}！` : `-${hitDmg}`,
        ev.stg === 3 ? "#ffe27a" : "#7effdf",
        isLast ? 25 : 15 + ev.stg
      );
    }

    // 無名殘魂本體穩立於玩家身前揮劍（速度隨階段漸加快，絕不亂閃跳轉！）
    const ba = nameless10800Anim.bossAnchor;
    const lunge = Math.sin(t * (nameless10800Anim.stage === 1 ? 10 : nameless10800Anim.stage === 2 ? 18 : 26)) * 0.45;
    const toPlayerX = o.x - ba.x;
    const toPlayerZ = o.z - ba.z;
    const toLen = Math.hypot(toPlayerX, toPlayerZ) || 1;
    namelessSoulBoss.pos.set(ba.x + (toPlayerX / toLen) * lunge, o.y, ba.z + (toPlayerZ / toLen) * lunge);
    namelessSoulBoss.rotY = Math.atan2(toPlayerX, toPlayerZ);
    namelessSoulBoss.meshData.root.position.copy(namelessSoulBoss.pos);
    namelessSoulBoss.meshData.root.rotation.set(0, namelessSoulBoss.rotY, 0);
    const swingFreq = nameless10800Anim.stage === 1 ? 9 + t * 8 : (nameless10800Anim.stage === 2 ? 22 : 30);
    window.Entities3D.animateNamelessSoul(
      namelessSoulBoss.meshData,
      { state: Math.sin(t * swingFreq) > 0 ? "slash_release" : "charge_sky_slash", phasePct: 0.75 },
      dt,
      elapsed
    );

    // 四方殘影穩站四方節奏突刺揮砍（絕不繞圈跳轉！）
    nameless10800Anim.clones.forEach((c, idx) => {
      const cLunge = Math.sin(t * 16 + idx * 1.57) * 0.55;
      const clLen = Math.hypot(c.dx, c.dz) || 1;
      const cx = o.x + c.dx - (c.dx / clLen) * cLunge;
      const cz = o.z + c.dz - (c.dz / clLen) * cLunge;
      c.md.root.position.set(cx, o.y, cz);
      c.md.root.rotation.set(0, Math.atan2(o.x - cx, o.z - cz), 0);
      window.Entities3D.animateNamelessSoul(
        c.md,
        { state: Math.sin(t * 20 + idx * 1.57) > 0 ? "slash_release" : "charge_sky_slash", phasePct: 0.8 },
        dt,
        elapsed
      );
    });

    // 四尊古劍神像：先破土升起（0.35s），再同步高舉巨劍隨連斬節奏重劈！
    nameless10800Anim.statues.forEach((st, idx) => {
      const age = Math.max(0, t - (st.userData.bornAt || 2.7));
      const riseP = Math.min(1, age / 0.35);
      const riseEase = 1 - Math.pow(1 - riseP, 3);
      st.position.y = o.y - 11.0 * (1 - riseEase);
      if (st.userData.armPivot) {
        if (age < 0.30) {
          st.userData.armPivot.rotation.x = -2.4 * riseEase;
        } else if (t >= 3.88) {
          // 最終四神齊斬重劈定格！
          st.userData.armPivot.rotation.x = 0.22;
        } else {
          st.userData.armPivot.rotation.x = -1.35 + Math.sin(age * 16 + idx * 0.35) * 1.15;
        }
      }
      if (st.userData.halo) st.userData.halo.rotation.z += dt * 4.5;
    });

    // 平穩漸進拉遠運鏡（近距單手 9.5m → 中距四方 15m → 宏闊四神 24m，微緩側移不頭暈！）
    const prog = Math.min(1, t / 4.0);
    const camR = 9.5 + prog * 15.0;
    const camH = 3.8 + prog * 7.2;
    const camAng = nameless10800Anim.baseCamYaw + prog * 0.55;
    camera.position.set(o.x + Math.sin(camAng) * camR, o.y + camH, o.z + Math.cos(camAng) * camR);
    camera.lookAt(o.x, o.y + 1.8 + prog * 1.4, o.z);

    // 4.35s 圓滿結束演出
    if (t >= 4.35) {
      cleanupNameless10800Meshes();
      nameless10800Anim.active = false;
      namelessSoulBoss.state = "chase";
      namelessSoulBoss.skillGapTimer = 1.75;

      if (player.hp <= 0 && !(state.authorOverrides && state.authorOverrides.godMode)) {
        player.hp = 0;
        player.dead = true;
        player.respawnTimer = 2.8;
        const deathEl = document.getElementById("death-overlay");
        if (deathEl) deathEl.classList.remove("hidden");
        showToast("遭【無名殘魂・10800連斬（2000 傷）】四神齊斬重創倒地！", "warn");
      } else {
        showToast("⚔️ 硬扛【無名殘魂・10800連斬（總傷 2000）】生還！", "gold");
      }
      updateHUD();
    }
  }

  function clearNamelessSoulHazards() {
    while (namelessSkyWaves.length > 0) {
      const w = namelessSkyWaves.pop();
      scene.remove(w.mesh);
    }
    while (namelessGodSlashes.length > 0) {
      const gs = namelessGodSlashes.pop();
      if (gs.ring) scene.remove(gs.ring);
      if (gs.blade) scene.remove(gs.blade);
    }
    while (namelessRainBolts.length > 0) {
      const rb = namelessRainBolts.pop();
      if (rb.mesh) scene.remove(rb.mesh);
      if (rb.ring) scene.remove(rb.ring);
    }
    namelessRainState.active = false;
    namelessRainState.timer = 0;
  }

  // --------------------------------------------------------------------------
  // 全遊戲六大 Boss 專屬擊敗過場動畫系統（腐屍道人／血狼神／鐵掌翻江／河底巨鼋／水人王／無名殘魂）
  // 連同刀疤劉、血狼王、千面鬼、毒寡婦、趙無極，全遊戲 11 位 Boss 皆有獨立專屬擊敗演出！
  // --------------------------------------------------------------------------
  const bossDefeatAnim = {
    active: false,
    bossType: '', // 'corpse_daoist' | 'blood_wolf_god' | 'iron_palm' | 'giant_turtle' | 'water_king' | 'nameless_soul'
    timer: 0,
    duration: 3.3,
    phase2Triggered: false,
    phase3Triggered: false,
    bossObj: null,
    origin: new THREE.Vector3(),
    playerStart: new THREE.Vector3(),
    facingYaw: 0,
    onFinish: null,
    vfxMeshes: [],
    orbs: []
  };

  function cleanupBossDefeatVfx() {
    while (bossDefeatAnim.vfxMeshes.length > 0) {
      scene.remove(bossDefeatAnim.vfxMeshes.pop());
    }
    while (bossDefeatAnim.orbs.length > 0) {
      const o = bossDefeatAnim.orbs.pop();
      scene.remove(o.mesh);
    }
    const cin = document.getElementById('cinema-overlay');
    if (cin) cin.classList.add('hidden');
  }

  function startBossDefeatCutscene(bossType, bossPos, bossObj, onFinish) {
    if (bossDefeatAnim.active) {
      if (onFinish) onFinish();
      return;
    }
    cleanupBossDefeatVfx();
    clearHeldInputs();
    closeModals();
    stopWaterBeam();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }

    const gy = world.getHeightAt(bossPos.x, bossPos.z);
    bossDefeatAnim.active = true;
    bossDefeatAnim.bossType = bossType;
    bossDefeatAnim.timer = 0;
    bossDefeatAnim.phase2Triggered = false;
    bossDefeatAnim.phase3Triggered = false;
    bossDefeatAnim.bossObj = bossObj;
    bossDefeatAnim.origin.set(bossPos.x, gy, bossPos.z);
    bossDefeatAnim.onFinish = onFinish || null;

    // 讓玩家俐落站位在 Boss 正前方 6.8m 處面對 Boss，便於電影鏡頭同框！
    let dx = player.pos.x - bossPos.x;
    let dz = player.pos.z - bossPos.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) { dx = 0; dz = 1; } else { dx /= len; dz /= len; }
    const px = bossPos.x + dx * 6.8;
    const pz = bossPos.z + dz * 6.8;
    const py = world.getHeightAt(px, pz);
    player.pos.set(px, py, pz);
    player.rotY = Math.atan2(bossPos.x - px, bossPos.z - pz);
    bossDefeatAnim.playerStart.copy(player.pos);
    bossDefeatAnim.facingYaw = Math.atan2(dx, dz);

    if (bossObj && bossObj.meshData && bossObj.meshData.root) {
      bossObj.meshData.root.visible = true;
      bossObj.meshData.root.position.set(bossPos.x, gy, bossPos.z);
      bossObj.meshData.root.rotation.set(0, bossDefeatAnim.facingYaw, 0);
      bossObj.meshData.root.scale.setScalar(1);
    }

    const cin = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const subEl = document.getElementById('cinema-subtitle');
    if (cin) cin.classList.remove('hidden');

    const headers = {
      corpse_daoist: ['✦ 正 氣 斬 邪 ・ 腐 屍 淨 化 ✦', '「邪道屍氣反噬！你運起純陽靈氣，準備一劍淨化腐屍道人！」', 3.2],
      blood_wolf_god: ['✦ 妖 神 伏 誅 ・ 血 魂 歸 主 ✦', '「隱藏妖神血狼神仰天悲嘯，猩紅妖力翻湧欲碎！」', 3.3],
      iron_palm: ['✦ 以 劍 破 掌 ・ 霸 主 覆 滅 ✦', '「鐵掌翻江藥力反噬，雙掌仍燃最後金焰作困獸之鬥！」', 3.3],
      giant_turtle: ['✦ 古 碑 解 印 ・ 巨 鼋 歸 淵 ✦', '「千年河底巨鼋仰頸長鳴，背上上古石碑綻放萬丈碧藍神光！」', 3.5],
      water_king: ['✦ 折 戟 稱 臣 ・ 海 皇 歸 寂 ✦', '「水人王單膝跪於龍宮海底，晶體身軀開始龜裂綻光！」', 3.2],
      nameless_soul: ['✦ 萬 劍 朝 宗 ・ 劍 靈 託 訣 ✦', '「無名殘魂緩緩收劍拱手：『好一座八十一道靈根……吾願傾囊相授！』」', 3.6]
    };
    const info = headers[bossType] || ['✦ 強 敵 伏 誅 ✦', '「強敵轟然倒地！」', 3.2];
    bossDefeatAnim.duration = info[2];
    if (topBar) topBar.textContent = info[0];
    if (subEl) subEl.textContent = info[1];

    AUDIO.bellToll();
    spawnRingVfx(bossDefeatAnim.origin, 1.0, 9.5, bossType === 'blood_wolf_god' ? 0xff2a48 : (bossType === 'nameless_soul' ? 0x58ffd2 : 0xffe066), 0.75, 0.25);
  }

  function updateBossDefeatCutscene(dt, elapsed) {
    if (!bossDefeatAnim.active) return;
    bossDefeatAnim.timer += dt;
    const t = bossDefeatAnim.timer;
    const dur = bossDefeatAnim.duration;
    const type = bossDefeatAnim.bossType;
    const o = bossDefeatAnim.origin;
    const ps = bossDefeatAnim.playerStart;
    const bObj = bossDefeatAnim.bossObj;
    const bRoot = bObj && bObj.meshData ? bObj.meshData.root : null;
    const subEl = document.getElementById('cinema-subtitle');

    // 更新飛向玩家或升空消散的光球粒子
    for (let i = bossDefeatAnim.orbs.length - 1; i >= 0; i--) {
      const ob = bossDefeatAnim.orbs[i];
      ob.life += dt;
      if (ob.targetPlayer) {
        const p = Math.min(1, ob.life / ob.maxLife);
        const e = p * p * (3 - 2 * p);
        const swirl = (1 - p) * 2.6;
        ob.mesh.position.set(
          ob.start.x * (1 - e) + player.pos.x * e + Math.cos(ob.phase + p * 9) * swirl,
          ob.start.y * (1 - e) + (player.pos.y + 1.5) * e + Math.sin(p * Math.PI) * 3.5,
          ob.start.z * (1 - e) + player.pos.z * e + Math.sin(ob.phase + p * 9) * swirl
        );
      } else {
        ob.mesh.position.x += ob.vx * dt;
        ob.mesh.position.y += ob.vy * dt;
        ob.mesh.position.z += ob.vz * dt;
        if (ob.gravity) ob.vy -= ob.gravity * dt;
      }
      const fade = Math.max(0, 1 - ob.life / ob.maxLife);
      if (ob.mat) ob.mat.opacity = fade * 0.9;
      if (ob.life >= ob.maxLife) {
        scene.remove(ob.mesh);
        bossDefeatAnim.orbs.splice(i, 1);
      }
    }

    // 依不同 Boss 執行專屬三階段電影動畫！
    let playerPose = { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: null };
    const midX = (o.x + ps.x) * 0.5;
    const midZ = (o.z + ps.z) * 0.5;
    const camYaw = bossDefeatAnim.facingYaw + 0.65 + (t / dur) * 0.55;
    const camDist = type === 'giant_turtle' ? 23.0 : (type === 'nameless_soul' ? 17.5 : 14.5);
    const camH = type === 'giant_turtle' ? 10.5 : 5.6;

    if (type === 'corpse_daoist') {
      // 1. 腐屍道人：正氣純陽劍光貫穿 → 屍毒黑霧炸裂、怨魂四散淨化！
      if (t < 1.05) {
        if (bRoot) {
          bRoot.position.set(o.x + Math.sin(elapsed * 26) * 0.14, o.y, o.z + Math.cos(elapsed * 26) * 0.14);
          bRoot.rotation.set(0.18 * (t / 1.05), bossDefeatAnim.facingYaw, Math.sin(elapsed * 18) * 0.12);
        }
        playerPose.castingTimer = 0.25;
      } else if (t < 2.25) {
        if (!bossDefeatAnim.phase2Triggered) {
          bossDefeatAnim.phase2Triggered = true;
          AUDIO.zhaoRedCleave(false);
          camCtrl.shakeIntensity = 0.68;
          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(1.4, 2.6, 32, 16),
            new THREE.MeshBasicMaterial({ color: 0xffe884, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          beam.position.set(o.x, o.y + 16, o.z);
          scene.add(beam);
          bossDefeatAnim.vfxMeshes.push(beam);
          spawnRingVfx(o, 1.0, 14.0, 0xffe884, 0.9, 0.3);
          spawnRingVfx(o, 0.8, 10.0, 0x52ff9a, 0.8, 0.25);
          spawnSparkBurst(new THREE.Vector3(o.x, o.y + 2.0, o.z), 0xffe884, 34, 14);
          for (let k = 0; k < 14; k++) {
            const ang = (k / 14) * Math.PI * 2;
            const mat = new THREE.MeshBasicMaterial({ color: k % 2 === 0 ? 0x62ff9e : 0xffe884, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
            const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), mat);
            orb.position.set(o.x + Math.cos(ang) * 1.2, o.y + 1.5, o.z + Math.sin(ang) * 1.2);
            scene.add(orb);
            bossDefeatAnim.orbs.push({ mesh: orb, mat, vx: Math.cos(ang) * 4.2, vy: 5.5 + Math.random() * 4, vz: Math.sin(ang) * 4.2, life: 0, maxLife: 1.5 });
          }
          if (subEl) subEl.textContent = '「純陽劍芒貫穿邪軀——腐屍道人怨氣盡散、化作飛灰！」';
        }
        const p = (t - 1.05) / 1.2;
        player.pos.set(ps.x * (1 - Math.min(1, p * 2.5)) + (o.x + (ps.x - o.x) * 0.38) * Math.min(1, p * 2.5), o.y, ps.z * (1 - Math.min(1, p * 2.5)) + (o.z + (ps.z - o.z) * 0.38) * Math.min(1, p * 2.5));
        playerPose.execPose = 'slash';
        if (bRoot) {
          bRoot.position.set(o.x, o.y + p * 1.8, o.z);
          bRoot.rotation.set(-0.45 * p, bossDefeatAnim.facingYaw + p * 3.0, 0);
          bRoot.scale.setScalar(Math.max(0.05, 1 - p * 0.95));
        }
      } else {
        if (bRoot) bRoot.visible = false;
      }
    } else if (type === 'blood_wolf_god') {
      // 2. 血狼神：裂空重斬貫胸 → 猩紅妖神血魂脫殼飛旋融入玩家體內！
      if (t < 1.05) {
        if (bRoot) {
          bRoot.position.set(o.x, o.y, o.z);
          bRoot.rotation.set(-0.25 * Math.sin((t / 1.05) * Math.PI), bossDefeatAnim.facingYaw, 0);
        }
        playerPose.castingTimer = 0.25;
      } else if (t < 2.35) {
        if (!bossDefeatAnim.phase2Triggered) {
          bossDefeatAnim.phase2Triggered = true;
          AUDIO.wolfHowl();
          AUDIO.namelessSkySlash();
          camCtrl.shakeIntensity = 0.82;
          spawnRingVfx(o, 1.2, 16.0, 0xff2244, 0.95, 0.32);
          spawnSparkBurst(new THREE.Vector3(o.x, o.y + 2.5, o.z), 0xff3b58, 42, 16);
          for (let k = 0; k < 12; k++) {
            const mat = new THREE.MeshBasicMaterial({ color: k % 3 === 0 ? 0xffe066 : 0xff2244, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false });
            const orb = new THREE.Mesh(new THREE.SphereGeometry(k === 0 ? 0.95 : 0.35, 10, 8), mat);
            orb.position.set(o.x, o.y + 2.4, o.z);
            scene.add(orb);
            bossDefeatAnim.orbs.push({ mesh: orb, mat, targetPlayer: true, start: new THREE.Vector3(o.x, o.y + 2.4, o.z), phase: k * 0.7, life: 0, maxLife: 1.15 });
          }
          if (subEl) subEl.textContent = '「一劍斬破妖神真身——血狼神猩紅本源血魂破體而出、匯入你的丹田！」';
        }
        const p = (t - 1.05) / 1.3;
        playerPose.execPose = p < 0.35 ? 'slash' : null;
        if (bRoot) {
          bRoot.rotation.set(0.75 * Math.min(1, p * 1.4), bossDefeatAnim.facingYaw, 0);
          bRoot.scale.setScalar(Math.max(0.05, 1 - p * 0.95));
        }
      } else {
        if (!bossDefeatAnim.phase3Triggered) {
          bossDefeatAnim.phase3Triggered = true;
          AUDIO.levelUp();
          spawnRingVfx(player.pos, 0.8, 10.5, 0xff2244, 0.85, 0.25);
          if (subEl) subEl.textContent = '「妖神血脈認主——你承接了【狼變身】與【血氣斬】！」';
        }
        if (bRoot) bRoot.visible = false;
      }
    } else if (type === 'iron_palm') {
      // 3. 鐵掌翻江：十字金芒雙斬擊碎佛掌虛影 → 霸主倒飛重摔碼頭、翻江鎮雲劍升空現世！
      if (t < 1.05) {
        if (bRoot) {
          bRoot.position.set(o.x + Math.sin(elapsed * 22) * 0.16, o.y, o.z);
          bRoot.rotation.set(0.12, bossDefeatAnim.facingYaw, Math.sin(elapsed * 16) * 0.14);
        }
        playerPose.castingTimer = 0.25;
      } else if (t < 2.35) {
        if (!bossDefeatAnim.phase2Triggered) {
          bossDefeatAnim.phase2Triggered = true;
          AUDIO.zhaoRedCleave(false);
          camCtrl.shakeIntensity = 0.85;
          // 十字璀璨金劍斬痕
          [-0.65, 0.65].forEach((rz) => {
            const sl = new THREE.Mesh(
              new THREE.BoxGeometry(9.5, 0.55, 0.2),
              new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
            );
            sl.position.set(o.x, o.y + 2.4, o.z);
            sl.rotation.set(0, bossDefeatAnim.facingYaw, rz);
            scene.add(sl);
            bossDefeatAnim.vfxMeshes.push(sl);
          });
          spawnRingVfx(o, 1.2, 16.5, 0xffd24c, 0.95, 0.32);
          spawnSparkBurst(new THREE.Vector3(o.x, o.y + 2.2, o.z), 0xffd24c, 42, 16);
          if (subEl) subEl.textContent = '「十字劍芒破盡翻江鐵掌——漕幫大當家仰天重摔、霸業崩塌！」';
        }
        const p = (t - 1.05) / 1.3;
        const backDist = Math.min(1, p * 1.4) * 6.5;
        const bx = o.x - Math.sin(bossDefeatAnim.facingYaw) * backDist;
        const bz = o.z - Math.cos(bossDefeatAnim.facingYaw) * backDist;
        const arcY = p < 0.6 ? Math.sin((p / 0.6) * Math.PI) * 3.8 : 0;
        playerPose.execPose = p < 0.4 ? 'slash' : null;
        if (bRoot) {
          bRoot.position.set(bx, o.y + arcY, bz);
          bRoot.rotation.set(-Math.min(Math.PI * 0.48, p * 2.6), bossDefeatAnim.facingYaw, 0);
        }
      } else {
        if (!bossDefeatAnim.phase3Triggered) {
          bossDefeatAnim.phase3Triggered = true;
          AUDIO.bossHeavySlam();
          spawnRingVfx(bRoot ? bRoot.position : o, 1.0, 12.0, 0xffe27a, 0.8, 0.25);
          if (subEl) subEl.textContent = '「一代水路霸主伏誅——體內枷鎖應聲鬆動！」';
        }
        if (bRoot) bRoot.scale.setScalar(Math.max(0.05, 1 - (t - 2.35) / 0.95));
      }
    } else if (type === 'giant_turtle') {
      // 4. 河底巨鼋：上古石碑綻放碧光 → 水龍光靈賜福融入玩家 → 巨龜莊嚴緩緩沉入大河深淵！
      if (t < 1.15) {
        if (bRoot) {
          bRoot.position.set(o.x, o.y + Math.sin(t * 5) * 0.22, o.z);
          bRoot.rotation.set(0.18 * Math.sin((t / 1.15) * Math.PI), bossDefeatAnim.facingYaw, 0);
        }
      } else if (t < 2.35) {
        if (!bossDefeatAnim.phase2Triggered) {
          bossDefeatAnim.phase2Triggered = true;
          AUDIO.tsunamiRoar();
          AUDIO.diveUnderwater();
          spawnRingVfx(o, 2.0, 22.0, 0x38f2ff, 0.95, 0.32);
          for (let k = 0; k < 16; k++) {
            const mat = new THREE.MeshBasicMaterial({ color: k % 3 === 0 ? 0xffffff : 0x48f5ff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
            const orb = new THREE.Mesh(new THREE.SphereGeometry(k === 0 ? 1.1 : 0.4, 10, 8), mat);
            orb.position.set(o.x, o.y + 4.8, o.z);
            scene.add(orb);
            bossDefeatAnim.orbs.push({ mesh: orb, mat, targetPlayer: true, start: new THREE.Vector3(o.x, o.y + 4.8, o.z), phase: k * 0.55, life: 0, maxLife: 1.15 });
          }
          if (subEl) subEl.textContent = '「千年巨龜俯首認可——背上石碑湧出湛藍水行神通，凌空匯入你的體內！」';
        }
        const p = (t - 1.15) / 1.2;
        if (bRoot) {
          bRoot.position.set(o.x, o.y - p * 3.8, o.z);
        }
      } else {
        if (!bossDefeatAnim.phase3Triggered) {
          bossDefeatAnim.phase3Triggered = true;
          AUDIO.waterSplash();
          spawnRingVfx(o, 2.5, 26.0, 0x62f7ff, 0.9, 0.35);
          spawnSparkBurst(new THREE.Vector3(o.x, o.y + 1.5, o.z), 0x8efcff, 40, 14);
          if (subEl) subEl.textContent = '「巨鼋化作滔天水環緩緩沉入河底——水下龍宮遺跡封印已解！」';
        }
        const p3 = (t - 2.35) / 1.15;
        if (bRoot) {
          bRoot.position.set(o.x, o.y - 3.8 - p3 * 8.5, o.z);
          bRoot.scale.setScalar(Math.max(0.05, 1 - p3 * 0.7));
        }
      }
    } else if (type === 'water_king') {
      // 5. 水人王：一劍挑飛傳奇三叉戟插落玩家身前 → 水人王晶體身軀爆散成漫天海藍水珠氣泡！
      if (t < 1.0) {
        if (bRoot) {
          bRoot.position.set(o.x, o.y - 0.55 * (t / 1.0), o.z);
          bRoot.rotation.set(0.28 * (t / 1.0), bossDefeatAnim.facingYaw, 0);
        }
        playerPose.castingTimer = 0.25;
      } else if (t < 2.2) {
        if (!bossDefeatAnim.phase2Triggered) {
          bossDefeatAnim.phase2Triggered = true;
          AUDIO.tridentThrow();
          AUDIO.waterSplash();
          camCtrl.shakeIntensity = 0.65;
          const tri = window.Entities3D.createTridentProjectileMesh();
          tri.position.set(o.x, o.y + 2.4, o.z);
          scene.add(tri);
          bossDefeatAnim.vfxMeshes.push(tri);
          spawnRingVfx(o, 1.0, 14.0, 0x3ef2ff, 0.9, 0.28);
          for (let k = 0; k < 22; k++) {
            const ang = Math.random() * Math.PI * 2;
            const mat = new THREE.MeshBasicMaterial({ color: k % 2 === 0 ? 0x62f7ff : 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
            const bub = new THREE.Mesh(new THREE.SphereGeometry(0.26 + Math.random() * 0.35, 8, 8), mat);
            bub.position.set(o.x + (Math.random() - 0.5) * 2, o.y + 1.2 + Math.random() * 2, o.z + (Math.random() - 0.5) * 2);
            scene.add(bub);
            bossDefeatAnim.orbs.push({ mesh: bub, mat, vx: Math.cos(ang) * 4.5, vy: 5.5 + Math.random() * 6.5, vz: Math.sin(ang) * 4.5, life: 0, maxLife: 1.6 });
          }
          if (subEl) subEl.textContent = '「水人王晶軀轟然碎散為漫天水泡——海皇傳奇三叉戟飛旋插落你身前！」';
        }
        const p = (t - 1.0) / 1.2;
        playerPose.execPose = p < 0.3 ? 'slash' : null;
        if (bRoot) {
          bRoot.scale.setScalar(Math.max(0.04, 1 - p * 1.1));
          if (p > 0.85) bRoot.visible = false;
        }
        const tri = bossDefeatAnim.vfxMeshes[0];
        if (tri) {
          const tp = Math.min(1, p * 1.3);
          const tx = o.x * (1 - tp) + (ps.x - Math.sin(bossDefeatAnim.facingYaw) * 2.2) * tp;
          const tz = o.z * (1 - tp) + (ps.z - Math.cos(bossDefeatAnim.facingYaw) * 2.2) * tp;
          tri.position.set(tx, o.y + 1.8 + Math.sin(tp * Math.PI) * 5.2, tz);
          tri.rotation.x = tp < 1 ? tp * Math.PI * 4 : Math.PI * 0.5;
        }
      } else {
        if (!bossDefeatAnim.phase3Triggered) {
          bossDefeatAnim.phase3Triggered = true;
          AUDIO.tridentCatch();
          spawnRingVfx(player.pos, 0.8, 9.5, 0xffe484, 0.85, 0.25);
          if (subEl) subEl.textContent = '「通往【青雲宗・外門】的北端破水光柱封印已解！」';
        }
        if (bRoot) bRoot.visible = false;
      }
    } else if (type === 'nameless_soul') {
      // 6. 劍冢守墓靈・無名殘魂：收劍拱手致敬 → 萬點青金劍魂匯入玩家傳授【一劍開天】→ 化羽消散於劍冢夜空！
      if (t < 1.2) {
        if (bRoot) {
          bRoot.position.set(o.x, o.y + 0.5 + Math.sin(t * 3) * 0.15, o.z);
          bRoot.rotation.set(0.14 * Math.sin((t / 1.2) * Math.PI * 0.5), bossDefeatAnim.facingYaw, 0);
        }
      } else if (t < 2.55) {
        if (!bossDefeatAnim.phase2Triggered) {
          bossDefeatAnim.phase2Triggered = true;
          AUDIO.namelessGodSlash(false);
          AUDIO.levelUp();
          spawnRingVfx(o, 1.2, 18.0, 0x58ffd2, 0.95, 0.3);
          spawnRingVfx(o, 1.0, 14.0, 0xffe27a, 0.9, 0.26);
          for (let k = 0; k < 18; k++) {
            const mat = new THREE.MeshBasicMaterial({ color: k % 2 === 0 ? 0x58ffd2 : 0xffe27a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
            const orb = new THREE.Mesh(new THREE.OctahedronGeometry(k === 0 ? 0.85 : 0.34, 0), mat);
            orb.position.set(o.x, o.y + 2.4, o.z);
            scene.add(orb);
            bossDefeatAnim.orbs.push({ mesh: orb, mat, targetPlayer: true, start: new THREE.Vector3(o.x, o.y + 2.4, o.z), phase: k * 0.6, life: 0, maxLife: 1.25 });
          }
          if (subEl) subEl.textContent = '「無名殘魂一拂衣袖——萬古劍意化作青金星河湧入你的丹田，傳授核心劍訣【一劍開天】！」';
        }
        const p = (t - 1.2) / 1.35;
        if (bRoot) {
          bRoot.position.set(o.x, o.y + 0.5 + p * 3.8, o.z);
          bRoot.rotation.set(0, bossDefeatAnim.facingYaw + p * 2.2, 0);
          bRoot.scale.setScalar(Math.max(0.05, 1 - p * 0.95));
        }
      } else {
        if (!bossDefeatAnim.phase3Triggered) {
          bossDefeatAnim.phase3Triggered = true;
          spawnRingVfx(player.pos, 1.0, 14.0, 0x58ffd2, 0.9, 0.28);
          spawnSparkBurst(new THREE.Vector3(o.x, o.y + 4.5, o.z), 0x8effdf, 45, 14);
          if (subEl) subEl.textContent = '「萬古劍冢群劍齊鳴送別——無名殘魂化作青綠劍羽消散於夜空！」';
        }
        if (bRoot) bRoot.visible = false;
      }
    }

    // 同步玩家外觀與電影環繞鏡頭
    if (player.meshData && player.meshData.root) {
      player.meshData.root.visible = !player.wolfForm;
      player.meshData.root.position.copy(player.pos);
      player.meshData.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(player.meshData, playerPose, dt, elapsed);
    }
    if (player.wolfForm && player.wolfMeshData) {
      player.wolfMeshData.root.visible = true;
      player.wolfMeshData.root.position.copy(player.pos);
      player.wolfMeshData.root.rotation.y = player.rotY;
    }

    const shake = camCtrl.shakeIntensity > 0.01 ? camCtrl.shakeIntensity : 0;
    if (camCtrl.shakeIntensity > 0) camCtrl.shakeIntensity = Math.max(0, camCtrl.shakeIntensity - dt * 1.6);
    camera.position.set(
      midX + Math.sin(camYaw) * camDist + (Math.random() - 0.5) * shake,
      o.y + camH + (Math.random() - 0.5) * shake,
      midZ + Math.cos(camYaw) * camDist + (Math.random() - 0.5) * shake
    );
    camera.lookAt(midX, o.y + (type === 'giant_turtle' ? 3.5 : 2.2), midZ);

    // 過場結束：復位 Boss 模型隱藏並呼叫原獎勵／破鎖回呼！
    if (t >= dur) {
      cleanupBossDefeatVfx();
      bossDefeatAnim.active = false;
      if (bRoot) {
        bRoot.visible = false;
        bRoot.scale.setScalar(1);
        bRoot.rotation.set(0, 0, 0);
      }
      const cb = bossDefeatAnim.onFinish;
      bossDefeatAnim.onFinish = null;
      bossDefeatAnim.bossObj = null;
      if (cb) cb();
    }
  }


  // --------------------------------------------------------------------------
  // 6f. 【護宗陣道古師・陣法老者】（水鬼旁綠門 Boss · HP 100 · 三重開局 Buff · 六大陣法 · 靈力枯竭）
  // --------------------------------------------------------------------------
  let arrayElderBoss = null;
  const elderClones = [];
  const elderHazards = []; // 火星雨 / 雷劫 / 地刺預警 / 盤古開天巨斧

  function clearArrayElderHazards() {
    for (let i = elderHazards.length - 1; i >= 0; i--) {
      const h = elderHazards[i];
      if (h.mesh) scene.remove(h.mesh);
      if (h.telegraph) scene.remove(h.telegraph);
    }
    elderHazards.length = 0;
    for (let i = elderClones.length - 1; i >= 0; i--) {
      if (elderClones[i].meshData && elderClones[i].meshData.root) {
        scene.remove(elderClones[i].meshData.root);
      }
    }
    elderClones.length = 0;
  }

  function hitArrayElderAndClonesInRadius(centerPos, radius, dmg, isCrit = false) {
    if (arrayElderBoss && arrayElderBoss.alive) {
      if (Math.hypot(arrayElderBoss.pos.x - centerPos.x, arrayElderBoss.pos.z - centerPos.z) <= radius + 1.6) {
        damageArrayElderBoss(dmg, isCrit);
      }
    }
    for (let i = elderClones.length - 1; i >= 0; i--) {
      const cl = elderClones[i];
      if (cl.alive && Math.hypot(cl.pos.x - centerPos.x, cl.pos.z - centerPos.z) <= radius + 1.3) {
        damageElderClone(cl, dmg, isCrit);
      }
    }
  }

  function initArrayElderBoss() {
    const cfg = DATA.ENEMIES.boss_array_elder;
    const meshData = window.Entities3D.createArrayElderMesh(false);
    const c = world.ARRAY_ELDER_CENTER || { x: 118, z: -1122 };
    const gy = world.getHeightAt(c.x, c.z);
    meshData.root.position.set(c.x, gy, c.z);
    scene.add(meshData.root);

    arrayElderBoss = {
      cfg,
      meshData,
      home: new THREE.Vector3(c.x, gy, c.z),
      pos: new THREE.Vector3(c.x, gy, c.z),
      rotY: -Math.PI / 2,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      buffsDone: false,
      buffsCount: 0,
      state: 'idle',
      stateTimer: 0,
      cycleIdx: 0,
      subTimer: 0,
      subCount: 0,
      repelCd: 0,
      hitFlash: 0,
      respawnTimer: 0
    };
  }

  function resetArrayElderBoss() {
    if (!arrayElderBoss) return;
    clearArrayElderHazards();
    arrayElderBoss.hp = arrayElderBoss.maxHp;
    arrayElderBoss.alive = true;
    arrayElderBoss.engaged = false;
    arrayElderBoss.buffsDone = false;
    arrayElderBoss.buffsCount = 0;
    arrayElderBoss.state = 'idle';
    arrayElderBoss.stateTimer = 0;
    arrayElderBoss.cycleIdx = 0;
    arrayElderBoss.subTimer = 0;
    arrayElderBoss.subCount = 0;
    arrayElderBoss.repelCd = 0;
    arrayElderBoss.pos.copy(arrayElderBoss.home);
    arrayElderBoss.meshData.root.position.copy(arrayElderBoss.pos);
    arrayElderBoss.meshData.root.visible = true;
    updateBossHUD();
  }

  function triggerArrayElderRepel(msg = '🌀 【排斥陣】發動！無形陣力將你震飛推開！') {
    if (!arrayElderBoss) return;
    arrayElderBoss.repelCd = arrayElderBoss.cfg.repelCooldown || 1.4;
    AUDIO.bossCharge(true);
    spawnRingVfx(arrayElderBoss.pos, 1.4, 15.0, 0x3effcf, 0.72, 0.28);
    spawnSparkBurst(new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z), 0x3effcf, 14, 10);
    const away = new THREE.Vector3(player.pos.x - arrayElderBoss.pos.x, 0, player.pos.z - arrayElderBoss.pos.z);
    if (away.lengthSq() < 0.01) away.set(-1, 0, 0);
    away.normalize();
    player.pos.x = arrayElderBoss.pos.x + away.x * 19.5;
    player.pos.z = arrayElderBoss.pos.z + away.z * 19.5;
    world.resolveCollision(player.pos, 0.5);
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.48);
    showToast(msg, 'warn');
  }

  function spawnElderClones() {
    const sk = arrayElderBoss.cfg.skills.cloneAttack;
    for (let i = 0; i < sk.cloneCount; i++) {
      if (elderClones.length >= 6) break;
      const a = (i / sk.cloneCount) * Math.PI * 2 + Math.random() * 0.4;
      const cx = arrayElderBoss.pos.x + Math.cos(a) * 10;
      const cz = arrayElderBoss.pos.z + Math.sin(a) * 10;
      const cy = world.getHeightAt(cx, cz);
      const md = window.Entities3D.createArrayElderMesh(true);
      md.root.position.set(cx, cy, cz);
      scene.add(md.root);
      spawnRingVfx(new THREE.Vector3(cx, cy, cz), 0.5, 4.5, 0x3effcf, 0.55, 0.2);
      elderClones.push({
        meshData: md,
        pos: new THREE.Vector3(cx, cy, cz),
        rotY: 0,
        hp: sk.cloneHp,
        maxHp: sk.cloneHp,
        damage: sk.cloneDamage,
        alive: true,
        attackCd: 0.7,
        hitFlash: 0
      });
    }
    showToast('👥 陣法老者施展【分身攻擊】！召喚 3 具分身（各 7000 血・一拳 500 傷）圍攻而來！', 'warn');
  }

  function damageElderClone(cl, dmg, isCrit = false) {
    if (!cl || !cl.alive) return;
    cl.hp -= dmg;
    cl.hitFlash = 0.16;
    AUDIO.hit(isCrit);
    spawnSparkBurst(new THREE.Vector3(cl.pos.x, cl.pos.y + 1.5, cl.pos.z), 0x3effcf, 8, 6);
    addFloatingText(new THREE.Vector3(cl.pos.x, cl.pos.y + 2.8, cl.pos.z), `${Math.round(dmg)}`, isCrit ? '#ffd859' : '#8efcff', isCrit ? 22 : 17);
    if (cl.hp <= 0) {
      cl.alive = false;
      scene.remove(cl.meshData.root);
      spawnRingVfx(cl.pos, 0.6, 5.2, 0x3effcf, 0.5, 0.2);
      addFloatingText(new THREE.Vector3(cl.pos.x, cl.pos.y + 2.6, cl.pos.z), '💥 分身破滅！', '#7dffb3', 18);
    }
  }

  function damageArrayElderBoss(dmg, isCrit = false) {
    if (!arrayElderBoss || !arrayElderBoss.alive) return;
    if (!arrayElderBoss.engaged) {
      arrayElderBoss.engaged = true;
      arrayElderBoss.state = 'opening_buff';
      arrayElderBoss.stateTimer = 0;
      arrayElderBoss.buffsCount = 0;
      arrayElderBoss.buffsDone = false;
      updateBossHUD();
      return;
    }
    // 非靈力枯竭期間受大陣護體免疫傷害！
    if (arrayElderBoss.state !== 'exhausted') {
      if ((arrayElderBoss.immuneToastCd || 0) <= 0) {
        arrayElderBoss.immuneToastCd = 1.1;
        addFloatingText(new THREE.Vector3(arrayElderBoss.pos.x, arrayElderBoss.pos.y + 3.4, arrayElderBoss.pos.z), '🛡️ 陣法護體（等其靈力枯竭！）', '#7effea', 17);
      }
      return;
    }
    // 【限縮陣】：玩家單次傷害上限最多 20！
    const cappedDmg = Math.min(arrayElderBoss.cfg.maxHitDamage || 20, Math.max(1, Math.round(dmg)));
    arrayElderBoss.hp = Math.max(0, arrayElderBoss.hp - cappedDmg);
    arrayElderBoss.hitFlash = 0.22;
    AUDIO.hit(true);
    spawnSparkBurst(new THREE.Vector3(arrayElderBoss.pos.x, arrayElderBoss.pos.y + 1.8, arrayElderBoss.pos.z), 0xffdf66, 16, 10);
    addFloatingText(new THREE.Vector3(arrayElderBoss.pos.x, arrayElderBoss.pos.y + 3.4, arrayElderBoss.pos.z), `-${cappedDmg} (限縮陣上限)`, '#ffe066', 23);

    if (arrayElderBoss.hp <= 0) {
      arrayElderBoss.alive = false;
      arrayElderBoss.engaged = false;
      arrayElderBoss.respawnTimer = 60;
      arrayElderBoss.meshData.root.visible = false;
      clearArrayElderHazards();
      state.arrayElderDefeated = (state.arrayElderDefeated || 0) + 1;
      if (world && world.setInnerGateOpened) world.setInnerGateOpened(true);
      AUDIO.bossVictory();
      camCtrl.shakeIntensity = 0.82;
      spawnRingVfx(arrayElderBoss.pos, 1.4, 26.0, 0x3effcf, 0.95, 0.3);
      gainExp(arrayElderBoss.cfg.exp, arrayElderBoss.cfg.name);
      gainSpiritStones(2500, arrayElderBoss.pos);
      const drop = DATA.rollBossDrop();
      spawnLootOrb(arrayElderBoss.pos, drop);
      const firstElderClear = !state.arrayElderShacklesBroken;
      updateBossHUD();
      updateHUD();
      if (firstElderClear) {
        startShackleBreakCutscene('array_elder_double', () => {
          showToast('⛓️ 連破兩道枷鎖！解鎖水系禁忌【汪洋大海】、彩色神器【開天斧】＆【超大斧氣】，青雲宗內門大門已洞開！', 'gold');
          showBossVictoryRewardsModal({
            bossName: '護宗陣道古師・陣法老者',
            subtitle: '護宗大陣崩解，青雲宗內門大門現已洞開！連破第 14、15 道枷鎖！',
            items: [
              {
                icon: '⛓️',
                title: `再開兩道枷鎖（累計 ${state.shacklesBrokenCount} / 81 道）`,
                tag: '全屬性 +40%',
                desc: '體內枷鎖再碎兩道，全屬性永久再提升 +40%！'
              },
              {
                icon: '🌊',
                title: '水系禁忌之術：【汪洋大海】',
                tag: '持續20s · 巨獸咬3~5次(5倍傷) · CD40s',
                desc: '將整片地板化為汪洋大海，海內敵人大幅減速，並會遭海下竄出的深海巨獸（巨齒鯊／海怪）咬擊 3～5 次，每次造成 5 倍基礎傷害！'
              },
              {
                icon: '🪓',
                title: '彩色神器：【盤古・開天斧】＆絕學【超大斧氣】',
                tag: '神器・彩色（已自動裝備）',
                desc: '每砍出一擊都會釋放兩個人一般大的彩色開天斧氣！同時領悟絕學【超大斧氣】，召喚城牆級開天巨斧劈落造成 12 倍毀滅重擊！'
              }
            ]
          });
        });
      } else {
        showToast('🏆 再次擊敗【陣法老者】！青雲宗內門大門已開啟！', 'gold');
      }
      return;
    }

    // 玩家趁靈力枯竭打完這一下後，老者立刻重聚靈力開啟下一輪六大陣法！
    arrayElderBoss.state = 'cycle_ready';
    arrayElderBoss.stateTimer = 0;
    arrayElderBoss.cycleIdx = 0;
    triggerArrayElderRepel('🌀 老者重聚靈力！排斥陣將你彈開，新一輪陣法循環開始！');
    updateBossHUD();
  }

  function updateArrayElderBoss(dt, elapsed) {
    if (!arrayElderBoss) return;
    const greenReady = (state.zhaoWujiDefeated || 0) > 0 || Boolean(state.zhaoShacklesBroken) || (state.arrayElderDefeated || 0) > 0;
    if (!greenReady) {
      if (arrayElderBoss.meshData && arrayElderBoss.meshData.root.visible) arrayElderBoss.meshData.root.visible = false;
      return;
    }
    if (arrayElderBoss.alive && arrayElderBoss.meshData && !arrayElderBoss.meshData.root.visible) {
      arrayElderBoss.meshData.root.visible = true;
    }
    if (!arrayElderBoss.alive) {
      arrayElderBoss.respawnTimer -= dt;
      if (arrayElderBoss.respawnTimer <= 0) resetArrayElderBoss();
      return;
    }
    if (arrayElderBoss.repelCd > 0) arrayElderBoss.repelCd -= dt;
    if (arrayElderBoss.immuneToastCd > 0) arrayElderBoss.immuneToastCd -= dt;
    if (arrayElderBoss.hitFlash > 0) {
      arrayElderBoss.hitFlash -= dt;
      arrayElderBoss.meshData.flashMaterials.forEach((m) => m.emissive && m.emissive.setHex(arrayElderBoss.hitFlash > 0 ? 0xccaa22 : 0x064e3b));
    }

    const dxP = player.pos.x - arrayElderBoss.pos.x;
    const dzP = player.pos.z - arrayElderBoss.pos.z;
    const distP = Math.hypot(dxP, dzP);
    arrayElderBoss.rotY = Math.atan2(dxP, dzP);

    if (!arrayElderBoss.engaged) {
      if (!player.dead && distP <= arrayElderBoss.cfg.aggroRange && player.pos.x >= 72) {
        arrayElderBoss.engaged = true;
        arrayElderBoss.state = 'opening_buff';
        arrayElderBoss.stateTimer = 0;
        arrayElderBoss.buffsCount = 0;
        arrayElderBoss.buffsDone = false;
        showToast('👴 陣法老者現身！「老夫親手佈下青雲護宗大陣，豈容爾等輕易破之！」', 'gold');
        updateBossHUD();
      }
      window.Entities3D.animateArrayElder(arrayElderBoss.meshData, { state: 'idle', moving: false, buffsCount: 0, exhausted: false }, dt, elapsed);
      return;
    }

    if (player.dead || distP > arrayElderBoss.cfg.leashRange + 16) {
      resetArrayElderBoss();
      return;
    }

    // 1. 更新分身 AI（7000 血 / 一拳 500 傷）
    for (let i = elderClones.length - 1; i >= 0; i--) {
      const cl = elderClones[i];
      if (!cl.alive) { elderClones.splice(i, 1); continue; }
      if (cl.attackCd > 0) cl.attackCd -= dt;
      if (cl.hitFlash > 0) {
        cl.hitFlash -= dt;
        cl.meshData.flashMaterials.forEach((m) => m.emissive && m.emissive.setHex(cl.hitFlash > 0 ? 0xffffff : 0x0d9488));
      }
      const cdx = player.pos.x - cl.pos.x;
      const cdz = player.pos.z - cl.pos.z;
      const cd = Math.hypot(cdx, cdz);
      cl.rotY = Math.atan2(cdx, cdz);
      if (cd > 2.8) {
        cl.pos.x += (cdx / cd) * 6.8 * dt;
        cl.pos.z += (cdz / cd) * 6.8 * dt;
      } else if (cl.attackCd <= 0 && !player.dead && Math.abs(player.pos.y - cl.pos.y) <= 3.2) {
        cl.attackCd = 1.45;
        AUDIO.punchHit(true);
        damagePlayer(cl.damage, '陣法老者分身・靈力重拳');
        spawnSparkBurst(new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z), 0x3effcf, 10, 8);
      }
      cl.pos.y = world.getHeightAt(cl.pos.x, cl.pos.z);
      cl.meshData.root.position.copy(cl.pos);
      cl.meshData.root.rotation.y = cl.rotY;
      window.Entities3D.animateArrayElder(cl.meshData, { state: 'chase', moving: cd > 2.8, buffsCount: 0, exhausted: false }, dt, elapsed);
    }

    // 2. 更新所有陣法投射／地面預警特效（火星雨 / 雷劫 / 地刺 / 盤古一斧）
    for (let i = elderHazards.length - 1; i >= 0; i--) {
      const h = elderHazards[i];
      h.age += dt;
      if (h.kind === 'fireball') {
        const p = Math.min(1, h.age / h.dur);
        if (h.mesh) {
          h.mesh.position.set(h.tx, h.gy + 26 * (1 - p), h.tz);
        }
        if (h.age >= h.dur) {
          if (h.mesh) scene.remove(h.mesh);
          if (h.telegraph) scene.remove(h.telegraph);
          spawnRingVfx(new THREE.Vector3(h.tx, h.gy, h.tz), 0.5, h.hitRadius * 1.25, 0xff5a1f, 0.42, 0.16);
          if (!player.dead && Math.hypot(player.pos.x - h.tx, player.pos.z - h.tz) <= h.hitRadius && Math.abs(player.pos.y - h.gy) <= 4.5) {
            damagePlayer(h.damage, '陣法老者・火星陣');
          }
          elderHazards.splice(i, 1);
        }
      } else if (h.kind === 'thunder') {
        if (!h.struck && h.age >= h.teleDur) {
          h.struck = true;
          if (h.telegraph) scene.remove(h.telegraph);
          h.telegraph = null;
          const bolt = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.75, 42, 8),
            new THREE.MeshBasicMaterial({ color: 0xb8f3ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          bolt.position.set(h.tx, h.gy + 21, h.tz);
          scene.add(bolt);
          h.mesh = bolt;
          AUDIO.lightningStrike();
          spawnRingVfx(new THREE.Vector3(h.tx, h.gy, h.tz), 0.6, h.hitRadius * 1.3, 0x70e4ff, 0.45, 0.18);
          if (!player.dead && Math.hypot(player.pos.x - h.tx, player.pos.z - h.tz) <= h.hitRadius && Math.abs(player.pos.y - h.gy) <= 12) {
            damagePlayer(h.damage, '陣法老者・雷劫陣');
          }
        }
        if (h.age >= h.teleDur + 0.28) {
          if (h.mesh) scene.remove(h.mesh);
          elderHazards.splice(i, 1);
        }
      } else if (h.kind === 'spike') {
        if (!h.erupted && h.age >= h.teleDur) {
          h.erupted = true;
          if (h.telegraph) scene.remove(h.telegraph);
          h.telegraph = null;
          const spk = new THREE.Mesh(
            new THREE.ConeGeometry(1.15, 6.4, 6),
            new THREE.MeshStandardMaterial({ color: 0x3a5254, emissive: 0x186a5e, emissiveIntensity: 0.55, roughness: 0.5 })
          );
          spk.position.set(h.tx, h.gy + 3.1, h.tz);
          scene.add(spk);
          h.mesh = spk;
          AUDIO.floorSmash();
          if (!player.dead && Math.hypot(player.pos.x - h.tx, player.pos.z - h.tz) <= h.hitRadius && (player.pos.y - h.gy) <= 5.6) {
            damagePlayer(h.damage, '陣法老者・地刺陣');
          }
        }
        if (h.age >= h.teleDur + 0.85) {
          if (h.mesh) scene.remove(h.mesh);
          elderHazards.splice(i, 1);
        }
      } else if (h.kind === 'pangu_axe') {
        if (h.age < h.windup) {
          const p = h.age / h.windup;
          if (h.mesh) {
            h.mesh.position.set(h.tx, h.gy + 58 - p * 12, h.tz);
            h.mesh.rotation.y = Math.atan2(player.pos.x - h.tx, player.pos.z - h.tz);
          }
        } else if (!h.impacted) {
          const fallP = Math.min(1, (h.age - h.windup) / 0.36);
          if (h.mesh) h.mesh.position.set(h.tx, h.gy + 46 * (1 - fallP) + 8, h.tz);
          if (fallP >= 1) {
            h.impacted = true;
            if (h.telegraph) scene.remove(h.telegraph);
            h.telegraph = null;
            AUDIO.heavenSplitExplosion();
            camCtrl.shakeIntensity = 1.45;
            spawnRingVfx(new THREE.Vector3(h.tx, h.gy, h.tz), 2.5, h.explosionRadius, 0xff7b29, 1.35, 0.45);
            spawnRingVfx(new THREE.Vector3(h.tx, h.gy + 1.2, h.tz), 1.8, h.explosionRadius * 0.72, 0xfef08a, 1.15, 0.38);
            spawnSparkBurst(new THREE.Vector3(h.tx, h.gy + 3.5, h.tz), 0xffb84d, 48, 22);
            if (!player.dead && Math.hypot(player.pos.x - h.tx, player.pos.z - h.tz) <= h.explosionRadius && Math.abs(player.pos.y - h.gy) <= 18) {
              damagePlayer(h.damage, '陣法老者・召喚陣【盤古一斧】');
            }
          }
        } else if (h.age >= h.windup + 1.25) {
          if (h.mesh) scene.remove(h.mesh);
          elderHazards.splice(i, 1);
        }
      }
    }

    // 3. 被動【排斥陣】：只要未靈力枯竭，玩家靠近立刻震開！
    if (arrayElderBoss.state !== 'exhausted' && arrayElderBoss.state !== 'opening_buff' && arrayElderBoss.repelCd <= 0 && distP <= arrayElderBoss.cfg.repelRadius) {
      triggerArrayElderRepel();
    }

    // 4. 狀態機：開場三重 Buff 動畫 → 依序施展 5 大陣法 → 靈力枯竭（給玩家打 1 下）
    arrayElderBoss.stateTimer += dt;
    const sk = arrayElderBoss.cfg.skills;
    const cycleOrder = ['fire_rain', 'thunder_array', 'clone_summon', 'ground_spikes', 'pangu_axe'];

    if (arrayElderBoss.state === 'opening_buff') {
      if (arrayElderBoss.buffsCount < 1 && arrayElderBoss.stateTimer >= 0.25) {
        arrayElderBoss.buffsCount = 1;
        AUDIO.bossCharge(false);
        spawnRingVfx(arrayElderBoss.pos, 1.0, 14.0, 0x38bdf8, 0.75, 0.25);
        showToast('🛡️ 陣法老者開啟【限縮陣】：你對他造成的傷害最多為 20！', 'gold');
      } else if (arrayElderBoss.buffsCount < 2 && arrayElderBoss.stateTimer >= 1.35) {
        arrayElderBoss.buffsCount = 2;
        AUDIO.bossCharge(true);
        spawnRingVfx(arrayElderBoss.pos, 1.0, 16.0, 0xfbbf24, 0.75, 0.25);
        showToast('🔥 陣法老者開啟【強法陣】：所有陣法威力提升十倍！', 'warn');
      } else if (arrayElderBoss.buffsCount < 3 && arrayElderBoss.stateTimer >= 2.45) {
        arrayElderBoss.buffsCount = 3;
        AUDIO.bossCharge(true);
        spawnRingVfx(arrayElderBoss.pos, 1.0, 18.0, 0x34d399, 0.75, 0.25);
        showToast('💠 陣法老者開啟【取靈陣】：持續汲取天地靈氣維繫法力！', 'info');
      }
      if (arrayElderBoss.stateTimer >= 3.55) {
        arrayElderBoss.buffsDone = true;
        arrayElderBoss.state = 'cycle_ready';
        arrayElderBoss.stateTimer = 0;
        arrayElderBoss.cycleIdx = 0;
      }
    } else if (arrayElderBoss.state === 'cycle_ready') {
      if (arrayElderBoss.stateTimer >= 1.1) {
        if (arrayElderBoss.cycleIdx >= cycleOrder.length) {
          arrayElderBoss.state = 'exhausted';
          arrayElderBoss.stateTimer = 0;
          AUDIO.uiClick();
          spawnRingVfx(arrayElderBoss.pos, 1.0, 12.0, 0xffe066, 0.65, 0.22);
          showToast('⚡ 陣法老者所有陣法施放完畢——【靈力枯竭】！排斥陣已失效，快上前打他一下（上限 20 傷）！', 'gold');
        } else {
          const nextSkill = cycleOrder[arrayElderBoss.cycleIdx++];
          arrayElderBoss.state = nextSkill;
          arrayElderBoss.stateTimer = 0;
          arrayElderBoss.subTimer = 0;
          arrayElderBoss.subCount = 0;
          if (nextSkill === 'fire_rain') {
            showToast('☄️ 陣法老者開啟【火星陣】！10 秒內降下 50 顆火星雨（每顆 900 傷）！', 'warn');
          } else if (nextSkill === 'thunder_array') {
            showToast('⚡ 陣法老者開啟【雷劫陣】！10 秒內每秒降下 3 道天雷（每道 1000 傷）！', 'warn');
          } else if (nextSkill === 'clone_summon') {
            spawnElderClones();
          } else if (nextSkill === 'ground_spikes') {
            showToast('🪨 陣法老者開啟【地刺陣】！注意地板紅圈預警，快閃躲尖刺（每刺 900 傷）！', 'warn');
          } else if (nextSkill === 'pangu_axe') {
            showToast('🪓 陣法老者大招【召喚陣・盤古一斧】！城牆級開天巨斧自九天劈落（3 倍爆炸・2500 傷）！', 'warn');
            const tx = player.pos.x;
            const tz = player.pos.z;
            const gy = world.getHeightAt(tx, tz);
            const tel = new THREE.Mesh(
              new THREE.RingGeometry(sk.panguAxe.explosionRadius - 1.2, sk.panguAxe.explosionRadius, 48),
              new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
            );
            tel.rotation.x = -Math.PI / 2;
            tel.position.set(tx, gy + 0.18, tz);
            scene.add(tel);
            const axeMesh = window.Entities3D.createPanguAxeMesh();
            axeMesh.position.set(tx, gy + 58, tz);
            scene.add(axeMesh);
            elderHazards.push({
              kind: 'pangu_axe',
              tx, tz, gy,
              age: 0,
              windup: sk.panguAxe.windup,
              explosionRadius: sk.panguAxe.explosionRadius,
              damage: sk.panguAxe.damage,
              impacted: false,
              mesh: axeMesh,
              telegraph: tel
            });
          }
        }
      }
    } else if (arrayElderBoss.state === 'fire_rain') {
      // 10 秒 50 顆火星雨（每 0.2s 落 1 顆，每顆 900 傷）
      arrayElderBoss.subTimer += dt;
      while (arrayElderBoss.subTimer >= 0.2 && arrayElderBoss.subCount < sk.fireRain.count) {
        arrayElderBoss.subTimer -= 0.2;
        arrayElderBoss.subCount += 1;
        const aimPlayer = arrayElderBoss.subCount % 3 === 0;
        const a = Math.random() * Math.PI * 2;
        const rad = aimPlayer ? Math.random() * 5.5 : Math.sqrt(Math.random()) * 36;
        const tx = aimPlayer ? player.pos.x + Math.cos(a) * rad : arrayElderBoss.home.x + Math.cos(a) * rad;
        const tz = aimPlayer ? player.pos.z + Math.sin(a) * rad : arrayElderBoss.home.z + Math.sin(a) * rad;
        const gy = world.getHeightAt(tx, tz);
        const tel = new THREE.Mesh(
          new THREE.RingGeometry(sk.fireRain.hitRadius - 0.35, sk.fireRain.hitRadius, 20),
          new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
        );
        tel.rotation.x = -Math.PI / 2;
        tel.position.set(tx, gy + 0.14, tz);
        scene.add(tel);
        const fb = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff7b29 })
        );
        fb.position.set(tx, gy + 26, tz);
        scene.add(fb);
        elderHazards.push({ kind: 'fireball', tx, tz, gy, age: 0, dur: 0.65, hitRadius: sk.fireRain.hitRadius, damage: sk.fireRain.damage, mesh: fb, telegraph: tel });
      }
      if (arrayElderBoss.stateTimer >= sk.fireRain.duration) {
        arrayElderBoss.state = 'cycle_ready';
        arrayElderBoss.stateTimer = 0;
      }
    } else if (arrayElderBoss.state === 'thunder_array') {
      // 10 秒雷劫陣，每秒降下 3 道雷劫（每道 1000 傷）
      arrayElderBoss.subTimer += dt;
      while (arrayElderBoss.subTimer >= (1 / sk.thunderArray.perSecond) && arrayElderBoss.subCount < 30) {
        arrayElderBoss.subTimer -= (1 / sk.thunderArray.perSecond);
        arrayElderBoss.subCount += 1;
        const aimPlayer = arrayElderBoss.subCount % 3 === 1;
        const a = Math.random() * Math.PI * 2;
        const rad = aimPlayer ? Math.random() * 5.0 : Math.sqrt(Math.random()) * 36;
        const tx = aimPlayer ? player.pos.x + Math.cos(a) * rad : arrayElderBoss.home.x + Math.cos(a) * rad;
        const tz = aimPlayer ? player.pos.z + Math.sin(a) * rad : arrayElderBoss.home.z + Math.sin(a) * rad;
        const gy = world.getHeightAt(tx, tz);
        const tel = new THREE.Mesh(
          new THREE.RingGeometry(sk.thunderArray.hitRadius - 0.35, sk.thunderArray.hitRadius, 20),
          new THREE.MeshBasicMaterial({ color: 0x70e4ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
        );
        tel.rotation.x = -Math.PI / 2;
        tel.position.set(tx, gy + 0.15, tz);
        scene.add(tel);
        elderHazards.push({ kind: 'thunder', tx, tz, gy, age: 0, teleDur: 0.58, struck: false, hitRadius: sk.thunderArray.hitRadius, damage: sk.thunderArray.damage, mesh: null, telegraph: tel });
      }
      if (arrayElderBoss.stateTimer >= sk.thunderArray.duration) {
        arrayElderBoss.state = 'cycle_ready';
        arrayElderBoss.stateTimer = 0;
      }
    } else if (arrayElderBoss.state === 'clone_summon') {
      if (arrayElderBoss.stateTimer >= sk.cloneAttack.castTime) {
        arrayElderBoss.state = 'cycle_ready';
        arrayElderBoss.stateTimer = 0;
      }
    } else if (arrayElderBoss.state === 'ground_spikes') {
      arrayElderBoss.subTimer += dt;
      if (arrayElderBoss.subCount < sk.groundSpikes.waves && (arrayElderBoss.subCount === 0 || arrayElderBoss.subTimer >= 1.35)) {
        arrayElderBoss.subTimer = 0;
        arrayElderBoss.subCount += 1;
        for (let k = 0; k < sk.groundSpikes.spikesPerWave; k++) {
          const underP = k === 0;
          const a = Math.random() * Math.PI * 2;
          const rad = underP ? 0 : (4 + Math.random() * 26);
          const tx = underP ? player.pos.x : player.pos.x + Math.cos(a) * rad;
          const tz = underP ? player.pos.z : player.pos.z + Math.sin(a) * rad;
          const gy = world.getHeightAt(tx, tz);
          const tel = new THREE.Mesh(
            new THREE.RingGeometry(sk.groundSpikes.hitRadius - 0.35, sk.groundSpikes.hitRadius, 20),
            new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
          );
          tel.rotation.x = -Math.PI / 2;
          tel.position.set(tx, gy + 0.16, tz);
          scene.add(tel);
          elderHazards.push({ kind: 'spike', tx, tz, gy, age: 0, teleDur: sk.groundSpikes.telegraphTime, erupted: false, hitRadius: sk.groundSpikes.hitRadius, damage: sk.groundSpikes.damage, mesh: null, telegraph: tel });
        }
      }
      if (arrayElderBoss.stateTimer >= 4.4) {
        arrayElderBoss.state = 'cycle_ready';
        arrayElderBoss.stateTimer = 0;
      }
    } else if (arrayElderBoss.state === 'pangu_axe') {
      if (arrayElderBoss.stateTimer >= sk.panguAxe.windup + 1.35) {
        arrayElderBoss.state = 'cycle_ready';
        arrayElderBoss.stateTimer = 0;
      }
    } else if (arrayElderBoss.state === 'exhausted') {
      // 靈力枯竭狀態：等待玩家上前攻擊一下！
    }

    arrayElderBoss.meshData.root.position.copy(arrayElderBoss.pos);
    arrayElderBoss.meshData.root.rotation.y = arrayElderBoss.rotY;
    window.Entities3D.animateArrayElder(arrayElderBoss.meshData, {
      state: arrayElderBoss.state,
      moving: false,
      buffsCount: arrayElderBoss.buffsCount,
      exhausted: arrayElderBoss.state === 'exhausted'
    }, dt, elapsed);
    updateBossHUD();
  }

  function initNamelessSoulBoss() {
    if (!world || !world.SWORD_TOMB_CENTER) return;
    const cfg = DATA.ENEMIES.boss_nameless_soul;
    const meshData = window.Entities3D.createNamelessSoulMesh();
    const bx = world.SWORD_TOMB_CENTER.x;
    const bz = world.SWORD_TOMB_CENTER.z;
    const by = world.getHeightAt(bx, bz);
    meshData.root.position.set(bx, by, bz);
    meshData.root.rotation.y = Math.PI / 2;
    scene.add(meshData.root);

    namelessSoulBoss = {
      cfg,
      meshData,
      home: new THREE.Vector3(bx, by, bz),
      pos: new THREE.Vector3(bx, by, bz),
      rotY: Math.PI / 2,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.1,
      nextSkillIdx: 0,
      hitDealt: false,
      hitFlash: 0,
      rootedTimer: 0,
      slowTimer: 0,
      respawnTimer: 0,
      slashTickTimer: 0,
      heavenTarget: new THREE.Vector3(bx, by, bz),
      heavenRing: null,
      heavenCleaver: null,
      heavenYaw: 0
    };
  }

  function resetNamelessSoulBoss() {
    if (!namelessSoulBoss) return;
    clearNamelessSoulHazards();
    cleanupNameless10800Meshes();
    nameless10800Anim.active = false;
    if (namelessSoulBoss.heavenRing) {
      scene.remove(namelessSoulBoss.heavenRing);
      namelessSoulBoss.heavenRing = null;
    }
    if (namelessSoulBoss.heavenCleaver) {
      scene.remove(namelessSoulBoss.heavenCleaver.pivot);
      namelessSoulBoss.heavenCleaver = null;
    }
    namelessSoulBoss.meshData.body.scale.setScalar(1.26);
    namelessSoulBoss.hp = namelessSoulBoss.maxHp;
    namelessSoulBoss.alive = true;
    namelessSoulBoss.engaged = false;
    namelessSoulBoss.state = 'idle';
    namelessSoulBoss.stateTimer = 0;
    namelessSoulBoss.skillGapTimer = 1.1;
    namelessSoulBoss.nextSkillIdx = 0;
    namelessSoulBoss.hitDealt = false;
    namelessSoulBoss.rootedTimer = 0;
    namelessSoulBoss.slowTimer = 0;
    namelessSoulBoss.pos.copy(namelessSoulBoss.home);
    namelessSoulBoss.rotY = Math.PI / 2;
    namelessSoulBoss.meshData.root.visible = true;
    namelessSoulBoss.meshData.root.position.copy(namelessSoulBoss.home);
    namelessSoulBoss.meshData.root.rotation.set(0, namelessSoulBoss.rotY, 0);
    namelessSoulBoss.meshData.body.visible = true;
    if (namelessSoulBoss.meshData.swordFormGroup) namelessSoulBoss.meshData.swordFormGroup.visible = false;
    updateBossHUD();
  }

  function damageNamelessSoulBoss(dmg, isCrit = false) {
    if (!namelessSoulBoss || !namelessSoulBoss.alive) return;
    if (!namelessSoulBoss.engaged) {
      namelessSoulBoss.engaged = true;
      if (!namelessSoulBoss.state || namelessSoulBoss.state === 'idle') {
        namelessSoulBoss.state = 'chase';
        namelessSoulBoss.skillGapTimer = 0.85;
      }
      showToast('⚔️【劍冢守墓靈・無名殘魂】緩緩拔出古劍：「讓吾試試你的八十一道靈根！」', 'gold');
    }
    namelessSoulBoss.hp -= dmg;
    namelessSoulBoss.hitFlash = 0.14;
    AUDIO.hit(isCrit);
    spawnSparkBurst(new THREE.Vector3(namelessSoulBoss.pos.x, namelessSoulBoss.pos.y + 2.2, namelessSoulBoss.pos.z), isCrit ? 0xffe27a : 0x58ffd2, isCrit ? 12 : 7, 7.5);
    addFloatingText(new THREE.Vector3(namelessSoulBoss.pos.x, namelessSoulBoss.pos.y + 4.0, namelessSoulBoss.pos.z), `${dmg}`, isCrit ? '#ffe27a' : '#8effdf', isCrit ? 24 : 18);
    if (namelessSoulBoss.hp <= 0) {
      namelessSoulBoss.hp = 0;
      namelessSoulBoss.alive = false;
      namelessSoulBoss.engaged = false;
      namelessSoulBoss.respawnTimer = 60;
      clearNamelessSoulHazards();
      cleanupNameless10800Meshes();
      nameless10800Anim.active = false;
      if (namelessSoulBoss.heavenRing) {
        scene.remove(namelessSoulBoss.heavenRing);
        namelessSoulBoss.heavenRing = null;
      }
      if (namelessSoulBoss.heavenCleaver) {
        scene.remove(namelessSoulBoss.heavenCleaver.pivot);
        namelessSoulBoss.heavenCleaver = null;
      }
      updateBossHUD();
      startBossDefeatCutscene('nameless_soul', namelessSoulBoss.pos, namelessSoulBoss, () => handleNamelessSoulDefeated());
    } else {
      updateBossHUD();
    }
  }

  function handleNamelessSoulDefeated() {
    state.namelessSoulDefeated = (state.namelessSoulDefeated || 0) + 1;
    const firstClear = !state.oneSwordOpensHeavenUnlocked;
    state.oneSwordOpensHeavenUnlocked = true;
    unlockAbility('one_sword_opens_heaven', true);

    AUDIO.bossVictory();
    spawnRingVfx(namelessSoulBoss.pos, 1.5, 26.0, 0x58ffd2, 1.0, 0.35);
    spawnRingVfx(namelessSoulBoss.pos, 1.2, 20.0, 0xffe27a, 0.9, 0.28);
    spawnSparkBurst(new THREE.Vector3(namelessSoulBoss.pos.x, namelessSoulBoss.pos.y + 2.5, namelessSoulBoss.pos.z), 0x8effdf, 48, 16);

    gainExp(namelessSoulBoss.cfg.exp, namelessSoulBoss.cfg.name);
    gainSpiritStones(namelessSoulBoss.cfg.spiritStones || 450, namelessSoulBoss.pos);
    const drop = DATA.rollBossDrop();
    spawnLootOrb(namelessSoulBoss.pos, drop);
    markUnsaved();
    updateHUD();

    if (firstClear) {
      showBossRewardsModal({
        kicker: '✦ 萬 古 劍 冢 ・ 秘 境 傳 承 ✦',
        title: '無名殘魂認可了你的八十一道靈根！',
        story: '「……好一座八十一道靈根。萬古以來，青雲劍冢從未見過如此逆天劍胚——此式【一劍開天】，便傳予你了！」',
        rewards: [
          {
            abilityId: 'one_sword_opens_heaven',
            icon: '⚔️',
            name: '一劍開天',
            tag: '劍冢核心絕學',
            desc: '以身化為開天青金神劍凌空轟斬，引爆全遊戲最壯觀的開天裂地巨爆！傷害為基礎攻擊的 10 倍，涵蓋 21m 範圍（含空中目標），冷卻 30 秒！（槽位 1~5 或按 6 直接施放）'
          }
        ],
        footerText: `同時獲得 +${namelessSoulBoss.cfg.exp} 經驗、+${namelessSoulBoss.cfg.spiritStones} 靈石與極品裝備掉落！（本 Boss 為非必打秘境隱藏 Boss）`
      });
    } else {
      showToast('⚔️ 再度擊敗秘境劍靈【無名殘魂】！獲得大量經驗、靈石與極品掉落！', 'gold');
    }
  }

  function spawnNamelessSkySlashWave(origin, dir) {
    const g = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xf4ffff, transparent: true, opacity: 0.96, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const jadeMat = new THREE.MeshBasicMaterial({ color: 0x3ef8c4, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    // 弧形外緣朝前方 (+Z 朝向玩家)，凹陷內側精準朝向施招的無名殘魂 (-Z)！
    const arcOuter = new THREE.Mesh(new THREE.RingGeometry(4.2, 7.8, 28, 1, -Math.PI * 0.42, Math.PI * 0.84), jadeMat);
    arcOuter.rotation.x = Math.PI / 2;
    arcOuter.rotation.z = Math.PI / 2;
    const arcCore = new THREE.Mesh(new THREE.RingGeometry(5.5, 7.1, 24, 1, -Math.PI * 0.38, Math.PI * 0.76), coreMat);
    arcCore.rotation.x = Math.PI / 2;
    arcCore.rotation.z = Math.PI / 2;
    arcCore.position.y = 0.08;
    const arcRimTop = new THREE.Mesh(new THREE.RingGeometry(5.8, 7.5, 24, 1, -Math.PI * 0.36, Math.PI * 0.72), jadeMat);
    arcRimTop.rotation.x = Math.PI / 2;
    arcRimTop.rotation.z = Math.PI / 2;
    arcRimTop.position.y = 0.52;
    const arcRimBot = arcRimTop.clone();
    arcRimBot.position.y = -0.44;
    g.add(arcOuter, arcCore, arcRimTop, arcRimBot);
    g.position.copy(origin);
    g.lookAt(origin.clone().add(dir));
    scene.add(g);

    namelessSkyWaves.push({
      mesh: g,
      pos: origin.clone(),
      dir: dir.clone().normalize(),
      speed: DATA.ENEMIES.boss_nameless_soul.skills.skySlash.speed,
      damage: DATA.ENEMIES.boss_nameless_soul.skills.skySlash.damage,
      life: 2.2,
      hitPlayer: false
    });
  }

  function spawnNamelessGodSlashZone(targetPos) {
    const sk = DATA.ENEMIES.boss_nameless_soul.skills.godSlash;
    const gy = world.getHeightAt(targetPos.x, targetPos.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(sk.radius - 0.8, sk.radius, 42),
      new THREE.MeshBasicMaterial({ color: 0x38f8a8, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(targetPos.x, gy + 0.18, targetPos.z);
    scene.add(ring);

    // 青綠色近乎玩家十倍長度的巨型天降劍氣（18m 長！）
    const bladeG = new THREE.Group();
    const greenCore = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 18.5, 0.65),
      new THREE.MeshBasicMaterial({ color: 0xd8fff0, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const greenEdge = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 20.0, 0.35),
      new THREE.MeshBasicMaterial({ color: 0x26f5a4, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const greenTip = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 5.2, 4),
      new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    greenTip.rotation.x = Math.PI;
    greenTip.rotation.y = Math.PI / 4;
    greenTip.position.y = -11.5;
    bladeG.add(greenCore, greenEdge, greenTip);
    bladeG.position.set(targetPos.x, gy + 48, targetPos.z);
    bladeG.rotation.y = Math.random() * Math.PI;
    scene.add(bladeG);

    AUDIO.namelessGodSlash(false);
    namelessGodSlashes.push({
      pos: new THREE.Vector3(targetPos.x, gy, targetPos.z),
      ring,
      blade: bladeG,
      timer: 0,
      chargeTime: sk.chargeTime,
      radius: sk.radius,
      damage: sk.damage,
      impacted: false
    });
  }

  function spawnNamelessRainBolt(targetPos) {
    const sk = DATA.ENEMIES.boss_nameless_soul.skills.rainSlash;
    const gy = world.getHeightAt(targetPos.x, targetPos.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, sk.hitRadius, 18),
      new THREE.MeshBasicMaterial({ color: 0x52ffca, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(targetPos.x, gy + 0.16, targetPos.z);
    scene.add(ring);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 3.6, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x62ffe0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mesh.position.set(targetPos.x, gy + 26, targetPos.z);
    scene.add(mesh);

    namelessRainBolts.push({
      pos: new THREE.Vector3(targetPos.x, gy, targetPos.z),
      ring,
      mesh,
      timer: 0,
      fallTime: 0.48,
      damage: sk.damage,
      hitRadius: sk.hitRadius
    });
  }

  function updateNamelessSoulBoss(dt, elapsed) {
    updateHeavenSplitVfx(dt);
    updatePlayerHeavenSplitAnim(dt);
    if (!namelessSoulBoss) return;

    // 1. 更新【斬天】超大劍氣波
    for (let i = namelessSkyWaves.length - 1; i >= 0; i--) {
      const w = namelessSkyWaves[i];
      w.life -= dt;
      w.pos.addScaledVector(w.dir, w.speed * dt);
      w.mesh.position.copy(w.pos);
      if (!w.hitPlayer && !player.dead && Math.abs(player.pos.y - w.pos.y) <= 5.5 && Math.hypot(player.pos.x - w.pos.x, player.pos.z - w.pos.z) <= 6.8) {
        w.hitPlayer = true;
        damagePlayer(w.damage, '無名殘魂・斬天');
      }
      if (w.life <= 0) {
        scene.remove(w.mesh);
        namelessSkyWaves.splice(i, 1);
      }
    }

    // 2. 更新【斬神】青綠十倍巨型天降劍氣
    for (let i = namelessGodSlashes.length - 1; i >= 0; i--) {
      const gs = namelessGodSlashes[i];
      gs.timer += dt;
      if (!gs.impacted) {
        const p = Math.min(1, gs.timer / gs.chargeTime);
        gs.blade.position.y = gs.pos.y + 48 * (1 - p * p) + 10.5;
        gs.ring.rotation.z += dt * 4.5;
        if (gs.timer >= gs.chargeTime) {
          gs.impacted = true;
          gs.blade.position.y = gs.pos.y + 10.5;
          AUDIO.namelessGodSlash(true);
          camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.78);
          spawnRingVfx(gs.pos, 1.5, gs.radius * 1.4, 0x38f8a8, 0.9, 0.3);
          spawnSparkBurst(new THREE.Vector3(gs.pos.x, gs.pos.y + 2.5, gs.pos.z), 0x58ffd2, 32, 14);
          const dP = Math.hypot(player.pos.x - gs.pos.x, player.pos.z - gs.pos.z);
          if (!player.dead && dP <= gs.radius && Math.abs(player.pos.y - gs.pos.y) <= 22) {
            damagePlayer(gs.damage, '無名殘魂・斬神');
          }
        }
      } else {
        const after = gs.timer - gs.chargeTime;
        const fade = Math.max(0, 1 - after / 0.7);
        gs.blade.children.forEach((c) => { if (c.material) c.material.opacity = fade * 0.85; });
        gs.ring.material.opacity = fade * 0.75;
        if (after >= 0.7) {
          scene.remove(gs.blade);
          scene.remove(gs.ring);
          namelessGodSlashes.splice(i, 1);
        }
      }
    }

    // 3. 更新【雨斬】10 秒劍氣雨
    if (namelessRainState.active) {
      namelessRainState.timer += dt;
      namelessRainState.spawnTick -= dt;
      if (namelessRainState.spawnTick <= 0 && namelessSoulBoss.alive) {
        namelessRainState.spawnTick = DATA.ENEMIES.boss_nameless_soul.skills.rainSlash.spawnInterval || 0.14;
        for (let k = 0; k < 2; k++) {
          const nearPlayer = k === 0;
          const base = nearPlayer ? player.pos : namelessSoulBoss.home;
          const spread = nearPlayer ? 13.5 : 32.0;
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * spread;
          spawnNamelessRainBolt(new THREE.Vector3(base.x + Math.cos(ang) * rad, base.y, base.z + Math.sin(ang) * rad));
        }
      }
      if (namelessRainState.timer >= namelessRainState.duration) {
        namelessRainState.active = false;
      }
    }
    for (let i = namelessRainBolts.length - 1; i >= 0; i--) {
      const rb = namelessRainBolts[i];
      rb.timer += dt;
      const p = Math.min(1, rb.timer / rb.fallTime);
      rb.mesh.position.y = rb.pos.y + 26 * (1 - p) + 1.4;
      if (rb.timer >= rb.fallTime) {
        if (!player.dead && Math.hypot(player.pos.x - rb.pos.x, player.pos.z - rb.pos.z) <= rb.hitRadius && Math.abs(player.pos.y - rb.pos.y) <= 4.2) {
          damagePlayer(rb.damage, '無名殘魂・雨斬');
        }
        spawnSparkBurst(new THREE.Vector3(rb.pos.x, rb.pos.y + 0.6, rb.pos.z), 0x58ffd2, 4, 5.5);
        scene.remove(rb.mesh);
        scene.remove(rb.ring);
        namelessRainBolts.splice(i, 1);
      }
    }

    if (!namelessSoulBoss.alive) {
      namelessSoulBoss.respawnTimer -= dt;
      if (namelessSoulBoss.respawnTimer <= 0) resetNamelessSoulBoss();
      return;
    }

    const md = namelessSoulBoss.meshData;
    const skills = namelessSoulBoss.cfg.skills;
    if (namelessSoulBoss.rootedTimer > 0) namelessSoulBoss.rootedTimer = Math.max(0, namelessSoulBoss.rootedTimer - dt);
    if (namelessSoulBoss.slowTimer > 0) namelessSoulBoss.slowTimer = Math.max(0, namelessSoulBoss.slowTimer - dt);

    const dxP = player.pos.x - namelessSoulBoss.pos.x;
    const dzP = player.pos.z - namelessSoulBoss.pos.z;
    const distP = Math.hypot(dxP, dzP);
    const inTomb = world.isInSwordTomb && world.isInSwordTomb(player.pos.x, player.pos.z);

    if (!namelessSoulBoss.engaged) {
      if (!player.dead && inTomb && distP <= namelessSoulBoss.cfg.aggroRange) {
        namelessSoulBoss.engaged = true;
        namelessSoulBoss.state = 'chase';
        namelessSoulBoss.skillGapTimer = 0.85;
        AUDIO.namelessGodSlash(false);
        showToast('⚔️ 踏入萬古劍冢！【劍冢守墓靈・無名殘魂】現身試劍（非必打隱藏 Boss）！', 'gold');
        updateBossHUD();
      } else {
        window.Entities3D.animateNamelessSoul(md, { state: 'idle' }, dt, elapsed);
        return;
      }
    }

    if (player.dead || Math.hypot(player.pos.x - namelessSoulBoss.home.x, player.pos.z - namelessSoulBoss.home.z) > namelessSoulBoss.cfg.leashRange) {
      if (namelessSoulBoss.engaged) resetNamelessSoulBoss();
      return;
    }

    const targetPos = player.pos;
    const tdx = targetPos.x - namelessSoulBoss.pos.x;
    const tdz = targetPos.z - namelessSoulBoss.pos.z;
    const tDist = Math.hypot(tdx, tdz);
    const gyHome = world.getHeightAt(namelessSoulBoss.pos.x, namelessSoulBoss.pos.z);

    let animState = 'idle';
    let phasePct = 0;

    if (namelessSoulBoss.state === 'chase') {
      namelessSoulBoss.rotY = Math.atan2(tdx, tdz);
      if (namelessSoulBoss.rootedTimer <= 0 && tDist > 8.0) {
        const inv = 1 / Math.max(0.001, tDist);
        const spd = namelessSoulBoss.cfg.moveSpeed * (namelessSoulBoss.slowTimer > 0 ? 0.55 : 1.0);
        namelessSoulBoss.pos.x += tdx * inv * spd * dt;
        namelessSoulBoss.pos.z += tdz * inv * spd * dt;
      }
      namelessSoulBoss.pos.y = gyHome;
      namelessSoulBoss.skillGapTimer -= dt;
      if (namelessSoulBoss.skillGapTimer <= 0) {
        const cycle = ['skySlash', 'godSlash', 'greenSpaceSlash', 'tenThousandSlashes', 'rainSlash', 'oneSwordOpensHeaven'];
        const pick = cycle[namelessSoulBoss.nextSkillIdx % cycle.length];
        namelessSoulBoss.nextSkillIdx += 1;
        namelessSoulBoss.stateTimer = 0;
        namelessSoulBoss.hitDealt = false;
        if (pick === 'skySlash') {
          namelessSoulBoss.state = 'charge_sky_slash';
          addFloatingText(new THREE.Vector3(namelessSoulBoss.pos.x, namelessSoulBoss.pos.y + 4.4, namelessSoulBoss.pos.z), '⚔️ 斬天！', '#8effdf', 22);
        } else if (pick === 'godSlash') {
          namelessSoulBoss.state = 'charge_god_slash';
          spawnNamelessGodSlashZone(player.pos);
          showToast('⚔️ 無名殘魂施展【斬神】——青綠色十倍巨型劍氣正從九天劈落！', 'warn');
        } else if (pick === 'greenSpaceSlash') {
          namelessSoulBoss.state = 'charge_green_space';
          namelessSoulBoss.slashTickTimer = 0;
          AUDIO.namelessGodSlash(false);
          spawnRingVfx(namelessSoulBoss.pos, 1.5, 28.0, 0x1eff7c, 0.85, 0.28);
          showToast('💚 無名殘魂施展【翠影空間斬】——整個墳場空間即將被無數翠綠劍影瘋狂亂斬！', 'warn');
        } else if (pick === 'tenThousandSlashes') {
          namelessSoulBoss.state = 'windup_10800';
          AUDIO.zhaoRedCleave(true);
          spawnRingVfx(namelessSoulBoss.pos, 0.8, 7.5, 0xffe27a, 0.85, 0.25);
          showToast('⚡ 無名殘魂高舉古劍 1 秒蓄勢！即將瞬移背後施展【10800連斬】——準備衝刺閃避！', 'warn');
        } else if (pick === 'rainSlash') {
          namelessSoulBoss.state = 'cast_rain';
          AUDIO.namelessGodSlash(false);
          showToast('🌧️ 無名殘魂施展【雨斬】——持續 10 秒的劍氣雨傾盆而降（每道 100 傷）！', 'warn');
        } else {
          namelessSoulBoss.state = 'heaven_charge';
          namelessSoulBoss.heavenTarget.set(player.pos.x, gyHome, player.pos.z);
          namelessSoulBoss.heavenYaw = Math.atan2(player.pos.x - namelessSoulBoss.pos.x, player.pos.z - namelessSoulBoss.pos.z);
          AUDIO.heavenSplitExplosion(true);
          if (namelessSoulBoss.heavenRing) scene.remove(namelessSoulBoss.heavenRing);
          if (namelessSoulBoss.heavenCleaver) scene.remove(namelessSoulBoss.heavenCleaver.pivot);
          const hRing = new THREE.Mesh(
            new THREE.RingGeometry(skills.oneSwordOpensHeaven.radius - 1.1, skills.oneSwordOpensHeaven.radius, 48),
            new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          hRing.rotation.x = -Math.PI / 2;
          hRing.position.set(namelessSoulBoss.heavenTarget.x, gyHome + 0.2, namelessSoulBoss.heavenTarget.z);
          scene.add(hRing);
          namelessSoulBoss.heavenRing = hRing;
          namelessSoulBoss.heavenCleaver = createCleavingHeavenSwordRig(namelessSoulBoss.heavenTarget, namelessSoulBoss.heavenYaw, 1.32);
          namelessSoulBoss.heavenCleaver.arm.rotation.x = -2.28;
          spawnRingVfx(namelessSoulBoss.pos, 0.8, 9.5, 0x58ffd2, 0.75, 0.25);
          showToast('☄️ 無名殘魂【化入開天巨劍】高舉九霄——終極大招【一劍開天（3000 傷）】即將劈落！快逃離金環！', 'warn');
        }
      }
    } else if (namelessSoulBoss.state === 'charge_sky_slash') {
      namelessSoulBoss.stateTimer += dt;
      namelessSoulBoss.rotY = Math.atan2(tdx, tdz);
      animState = 'charge_sky_slash';
      phasePct = Math.min(1, namelessSoulBoss.stateTimer / skills.skySlash.windup);
      if (!namelessSoulBoss.hitDealt && namelessSoulBoss.stateTimer >= skills.skySlash.windup) {
        namelessSoulBoss.hitDealt = true;
        AUDIO.namelessSkySlash();
        const dir = new THREE.Vector3(tdx, 0, tdz).normalize();
        spawnNamelessSkySlashWave(new THREE.Vector3(namelessSoulBoss.pos.x, namelessSoulBoss.pos.y + 2.2, namelessSoulBoss.pos.z), dir);
      }
      if (namelessSoulBoss.stateTimer >= skills.skySlash.windup + 0.45) {
        namelessSoulBoss.state = 'chase';
        namelessSoulBoss.skillGapTimer = 1.2;
      }
    } else if (namelessSoulBoss.state === 'charge_god_slash') {
      namelessSoulBoss.stateTimer += dt;
      animState = 'charge_god_slash';
      if (namelessSoulBoss.stateTimer >= skills.godSlash.chargeTime + 0.3) {
        namelessSoulBoss.state = 'chase';
        namelessSoulBoss.skillGapTimer = 1.3;
      }
    } else if (namelessSoulBoss.state === 'charge_green_space') {
      namelessSoulBoss.stateTimer += dt;
      namelessSoulBoss.rotY = Math.atan2(tdx, tdz);
      animState = 'charge_god_slash';
      if (namelessSoulBoss.stateTimer >= skills.greenSpaceSlash.chargeTime) {
        namelessSoulBoss.state = 'green_space_slash';
        namelessSoulBoss.stateTimer = 0;
        namelessSoulBoss.slashTickTimer = 0;
      }
    } else if (namelessSoulBoss.state === 'green_space_slash') {
      namelessSoulBoss.stateTimer += dt;
      namelessSoulBoss.slashTickTimer -= dt;
      animState = 'cast_rain';
      if (namelessSoulBoss.slashTickTimer <= 0) {
        namelessSoulBoss.slashTickTimer = skills.greenSpaceSlash.interval;
        AUDIO.bloodQiSlash();
        spawnSpaceSlashBurst(namelessSoulBoss.pos, skills.greenSpaceSlash.radius, 9, false, { main: 0x18ff72, core: 0xd8ffeb });
        if (!player.dead && distP <= skills.greenSpaceSlash.radius) {
          damagePlayer(skills.greenSpaceSlash.damagePerSlash, '無名殘魂・翠影空間斬');
        }
      }
      if (namelessSoulBoss.stateTimer >= skills.greenSpaceSlash.duration) {
        namelessSoulBoss.state = 'chase';
        namelessSoulBoss.skillGapTimer = 1.35;
      }
    } else if (namelessSoulBoss.state === 'windup_10800') {
      namelessSoulBoss.stateTimer += dt;
      namelessSoulBoss.rotY = Math.atan2(tdx, tdz);
      animState = 'windup_10800';
      if (namelessSoulBoss.stateTimer >= skills.tenThousandSlashes.raiseTime) {
        AUDIO.blinkFlash();
        spawnRingVfx(namelessSoulBoss.pos, 0.5, 4.5, 0x58ffd2, 0.45, 0.16);
        const bx = player.pos.x - Math.sin(player.rotY) * 2.6;
        const bz = player.pos.z - Math.cos(player.rotY) * 2.6;
        namelessSoulBoss.pos.set(bx, world.getHeightAt(bx, bz), bz);
        namelessSoulBoss.rotY = Math.atan2(player.pos.x - bx, player.pos.z - bz);
        spawnRingVfx(namelessSoulBoss.pos, 0.5, 5.2, 0xffe27a, 0.55, 0.18);
        namelessSoulBoss.state = 'behind_10800';
        namelessSoulBoss.stateTimer = 0;
        namelessSoulBoss.hitDealt = false;
      }
    } else if (namelessSoulBoss.state === 'behind_10800') {
      namelessSoulBoss.stateTimer += dt;
      animState = 'slash_release';
      if (!namelessSoulBoss.hitDealt && namelessSoulBoss.stateTimer >= skills.tenThousandSlashes.behindDelay) {
        namelessSoulBoss.hitDealt = true;
        const dNow = Math.hypot(player.pos.x - namelessSoulBoss.pos.x, player.pos.z - namelessSoulBoss.pos.z);
        if (!player.dead && player.dashTimer <= 0 && dNow <= skills.tenThousandSlashes.hitRange && Math.abs(player.pos.y - namelessSoulBoss.pos.y) <= 4.5) {
          startNameless10800Cutscene();
          return;
        } else {
          AUDIO.namelessSkySlash();
          addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 3.0, player.pos.z), '💨 險閃 10800 連斬！', '#8effdf', 22);
        }
      }
      if (namelessSoulBoss.stateTimer >= skills.tenThousandSlashes.behindDelay + 0.5) {
        namelessSoulBoss.state = 'chase';
        namelessSoulBoss.skillGapTimer = 1.25;
      }
    } else if (namelessSoulBoss.state === 'cast_rain') {
      namelessSoulBoss.stateTimer += dt;
      animState = 'cast_rain';
      if (!namelessSoulBoss.hitDealt && namelessSoulBoss.stateTimer >= skills.rainSlash.chargeTime) {
        namelessSoulBoss.hitDealt = true;
        namelessRainState.active = true;
        namelessRainState.timer = 0;
        namelessRainState.duration = skills.rainSlash.duration;
        namelessRainState.spawnTick = 0;
        spawnRingVfx(namelessSoulBoss.pos, 1.0, 14.0, 0x58ffd2, 0.75, 0.25);
      }
      if (namelessSoulBoss.stateTimer >= skills.rainSlash.chargeTime + 0.45) {
        namelessSoulBoss.state = 'chase';
        namelessSoulBoss.skillGapTimer = 1.5;
      }
    } else if (namelessSoulBoss.state === 'heaven_charge') {
      namelessSoulBoss.stateTimer += dt;
      const p = Math.min(1, namelessSoulBoss.stateTimer / skills.oneSwordOpensHeaven.chargeTime);
      if (p < 0.58) {
        namelessSoulBoss.heavenTarget.x += (player.pos.x - namelessSoulBoss.heavenTarget.x) * Math.min(1, dt * 3.4);
        namelessSoulBoss.heavenTarget.z += (player.pos.z - namelessSoulBoss.heavenTarget.z) * Math.min(1, dt * 3.4);
        namelessSoulBoss.heavenTarget.y = world.getHeightAt(namelessSoulBoss.heavenTarget.x, namelessSoulBoss.heavenTarget.z);
      }
      const tPos = namelessSoulBoss.heavenTarget;
      const cl = namelessSoulBoss.heavenCleaver;
      if (cl) {
        cl.pivot.position.set(tPos.x, tPos.y + 0.5, tPos.z);
        cl.arm.rotation.x = -2.28 - Math.sin(p * Math.PI) * 0.25;
        if (cl.swordMesh && cl.swordMesh.userData.haloRing) cl.swordMesh.userData.haloRing.rotation.z += dt * 7.5;
      }
      if (namelessSoulBoss.heavenRing) {
        namelessSoulBoss.heavenRing.position.set(tPos.x, tPos.y + 0.22, tPos.z);
        namelessSoulBoss.heavenRing.rotation.z += dt * 5.2;
      }
      // 前 0.7s：劍靈真身流光沖天並肉眼可見地縮小融入巨劍核心！
      if (p < 0.38) {
        const mp = p / 0.38;
        const mergeTargetY = tPos.y + 9.0;
        namelessSoulBoss.pos.set(
          namelessSoulBoss.pos.x * (1 - mp * 0.35) + tPos.x * (mp * 0.35),
          tPos.y + mp * 9.0,
          namelessSoulBoss.pos.z * (1 - mp * 0.35) + tPos.z * (mp * 0.35)
        );
        md.body.visible = true;
        md.body.scale.setScalar(Math.max(0.08, 1.26 * (1 - mp)));
        if (md.swordFormGroup) md.swordFormGroup.visible = false;
        animState = 'windup_10800';
      } else {
        // 已完全化入開天巨劍之中！
        namelessSoulBoss.pos.set(tPos.x, tPos.y + 12.0, tPos.z);
        md.body.visible = false;
        if (md.swordFormGroup) md.swordFormGroup.visible = false;
        animState = 'idle';
      }
      if (namelessSoulBoss.stateTimer >= skills.oneSwordOpensHeaven.chargeTime) {
        namelessSoulBoss.state = 'heaven_plunge';
        namelessSoulBoss.stateTimer = 0;
        namelessSoulBoss.hitDealt = false;
      }
    } else if (namelessSoulBoss.state === 'heaven_plunge') {
      namelessSoulBoss.stateTimer += dt;
      const tPos = namelessSoulBoss.heavenTarget;
      const cl = namelessSoulBoss.heavenCleaver;
      const cleaveDur = 0.34;
      const p = Math.min(1, namelessSoulBoss.stateTimer / cleaveDur);
      const swingEase = p * p * p; // 重劍下劈加速！
      if (cl) {
        cl.pivot.position.set(tPos.x, tPos.y + 0.5, tPos.z);
        // 巨劍高舉過頂大弧線劈天砍落大地（-2.28 -> +0.12 rad）！
        cl.arm.rotation.x = -2.28 + swingEase * 2.40;
        if (cl.slashArc && cl.slashArc.material) {
          cl.slashArc.material.opacity = !namelessSoulBoss.hitDealt ? Math.sin(p * Math.PI) * 0.92 : Math.max(0, 0.85 * (1 - (namelessSoulBoss.stateTimer - cleaveDur) / 0.45));
        }
      }
      md.body.visible = Boolean(namelessSoulBoss.hitDealt && namelessSoulBoss.stateTimer > 0.72);
      if (md.body.visible) md.body.scale.setScalar(1.26);
      if (md.swordFormGroup) md.swordFormGroup.visible = false;

      if (!namelessSoulBoss.hitDealt && namelessSoulBoss.stateTimer >= cleaveDur) {
        namelessSoulBoss.hitDealt = true;
        if (namelessSoulBoss.heavenRing) {
          scene.remove(namelessSoulBoss.heavenRing);
          namelessSoulBoss.heavenRing = null;
        }
        spawnHeavenSplitExplosion(tPos, false, namelessSoulBoss.heavenYaw);
        const dP = Math.hypot(player.pos.x - tPos.x, player.pos.z - tPos.z);
        if (!player.dead && dP <= skills.oneSwordOpensHeaven.radius) {
          damagePlayer(skills.oneSwordOpensHeaven.damage, '無名殘魂・一劍開天');
        }
      }
      if (namelessSoulBoss.stateTimer >= 1.25) {
        if (namelessSoulBoss.heavenCleaver) {
          scene.remove(namelessSoulBoss.heavenCleaver.pivot);
          namelessSoulBoss.heavenCleaver = null;
        }
        namelessSoulBoss.pos.set(tPos.x, world.getHeightAt(tPos.x, tPos.z), tPos.z);
        md.body.visible = true;
        md.body.scale.setScalar(1.26);
        namelessSoulBoss.state = 'chase';
        namelessSoulBoss.skillGapTimer = 1.9;
      }
    }

    const hdx = namelessSoulBoss.pos.x - namelessSoulBoss.home.x;
    const hdz = namelessSoulBoss.pos.z - namelessSoulBoss.home.z;
    const hd = Math.hypot(hdx, hdz);
    if (hd > 75) {
      namelessSoulBoss.pos.x = namelessSoulBoss.home.x + (hdx / hd) * 75;
      namelessSoulBoss.pos.z = namelessSoulBoss.home.z + (hdz / hd) * 75;
    }
    md.root.position.copy(namelessSoulBoss.pos);
    md.root.rotation.set(0, namelessSoulBoss.rotY, 0);
    if (namelessSoulBoss.state !== 'heaven_charge' && namelessSoulBoss.state !== 'heaven_plunge') {
      window.Entities3D.animateNamelessSoul(md, { state: animState, phasePct }, dt, elapsed);
    }
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 玩家獲得之劍冢核心絕學：【一劍開天】（傷害為基礎攻擊 10 倍 · 冷卻 30 秒 · 以身化劍＋終極開天巨爆！）
  // --------------------------------------------------------------------------
  function performOneSwordOpensHeaven() {
    if (player.dead || activeModal || tribulationAnim.active || playerHeavenSplitAnim.active) return;
    const hasSkill = Boolean(state.oneSwordOpensHeavenUnlocked) || (Array.isArray(state.unlockedAbilities) && state.unlockedAbilities.includes('one_sword_opens_heaven'));
    if (!hasSkill) {
      showToast('尚未習得【一劍開天】！擊敗青雲宗秘境隱藏 Boss【劍冢守墓靈・無名殘魂】即可習得！', 'warn');
      return;
    }
    if (player.skillHeavenSplitCooldown > 0) {
      showToast(`【一劍開天】冷卻中（剩餘 ${player.skillHeavenSplitCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }
    const cost = DATA.PLAYER_BASE.skillHeavenSplitCost || 500;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【一劍開天】需要 ${cost} 點能量）`, 'warn');
      return;
    }

    AUDIO.unlock();
    AUDIO.heavenSplitExplosion(true);
    player.skillHeavenSplitCooldown = DATA.PLAYER_BASE.skillHeavenSplitCooldown || 30.0;
    player.dashTimer = 0;
    player.knockbackTimer = 0;

    // 鎖定前方 10m 處（或自動鎖定 28m 內最近 Boss／敵人）作為開天劈斬中心！
    const fwdX = Math.sin(player.rotY);
    const fwdZ = Math.cos(player.rotY);
    let tx = player.pos.x + fwdX * 10.0;
    let tz = player.pos.z + fwdZ * 10.0;
    const bossCandidates = [
      namelessSoulBoss, zhaoWujiBoss, waterKingBoss, giantTurtleBoss,
      ironPalmBoss, poisonWidow, thousandFaces, bloodWolfGod, bloodWolfKing, corpseDaoist, boss
    ];
    let bestD = 28.0;
    for (let i = 0; i < bossCandidates.length; i++) {
      const b = bossCandidates[i];
      if (b && b.alive && b.pos) {
        const d = Math.hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z);
        if (d < bestD) {
          bestD = d;
          tx = b.pos.x;
          tz = b.pos.z;
        }
      }
    }
    if (bestD === 28.0) {
      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        if (m.alive) {
          const d = Math.hypot(m.pos.x - player.pos.x, m.pos.z - player.pos.z);
          if (d < bestD) {
            bestD = d;
            tx = m.pos.x;
            tz = m.pos.z;
          }
        }
      }
    }

    const clampedTarget = new THREE.Vector3(tx, world.getHeightAt(tx, tz), tz);
    world.resolveCollision(clampedTarget, 0.6);
    clampedTarget.y = world.getHeightAt(clampedTarget.x, clampedTarget.z);
    const cleaveYaw = Math.atan2(clampedTarget.x - player.pos.x, clampedTarget.z - player.pos.z);
    player.rotY = cleaveYaw;

    // 清理殘留並建立 22m 開天劈劍組件＋地面金青法陣環＋化劍流光球
    if (playerHeavenSplitAnim.pivotGroup) scene.remove(playerHeavenSplitAnim.pivotGroup);
    if (playerHeavenSplitAnim.targetRing) scene.remove(playerHeavenSplitAnim.targetRing);
    if (playerHeavenSplitAnim.mergeOrb) scene.remove(playerHeavenSplitAnim.mergeOrb);

    const rig = createCleavingHeavenSwordRig(clampedTarget, cleaveYaw, 1.24);
    rig.arm.rotation.x = -2.28;

    const rad = DATA.PLAYER_BASE.skillHeavenSplitRadius || 22.0;
    const tRing = new THREE.Mesh(
      new THREE.RingGeometry(rad - 1.2, rad, 48),
      new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    tRing.rotation.x = -Math.PI / 2;
    tRing.position.set(clampedTarget.x, clampedTarget.y + 0.24, clampedTarget.z);
    scene.add(tRing);

    const mergeOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0x9effef, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mergeOrb.position.set(player.pos.x, player.pos.y + 1.4, player.pos.z);
    scene.add(mergeOrb);

    spawnRingVfx(player.pos, 0.8, 9.5, 0x58ffd2, 0.72, 0.24);
    spawnSparkBurst(new THREE.Vector3(player.pos.x, player.pos.y + 2.0, player.pos.z), 0xffe27a, 28, 13);

    playerHeavenSplitAnim.active = true;
    playerHeavenSplitAnim.timer = 0;
    playerHeavenSplitAnim.impacted = false;
    playerHeavenSplitAnim.cleaveYaw = cleaveYaw;
    playerHeavenSplitAnim.startPos.copy(player.pos);
    playerHeavenSplitAnim.targetPos.copy(clampedTarget);
    playerHeavenSplitAnim.pivotGroup = rig.pivot;
    playerHeavenSplitAnim.swordMesh = rig.arm;
    playerHeavenSplitAnim.slashArcMesh = rig.slashArc;
    playerHeavenSplitAnim.targetRing = tRing;
    playerHeavenSplitAnim.mergeOrb = mergeOrb;
    heavenCamZoom.focusPos.copy(clampedTarget);

    showToast('⚔️ 人劍合一・化入巨劍——【一劍開天】（10 倍基礎傷害）！！', 'gold');
    updateHUD();
  }

  function updatePlayerHeavenSplitAnim(dt) {
    if (!playerHeavenSplitAnim.active) return;
    playerHeavenSplitAnim.timer += dt;
    const t = playerHeavenSplitAnim.timer;
    const arm = playerHeavenSplitAnim.swordMesh;
    const pivot = playerHeavenSplitAnim.pivotGroup;
    const slashArc = playerHeavenSplitAnim.slashArcMesh;
    const tr = playerHeavenSplitAnim.targetRing;
    const orb = playerHeavenSplitAnim.mergeOrb;
    const tp = playerHeavenSplitAnim.targetPos;
    const sp = playerHeavenSplitAnim.startPos;

    // 階段 1 (0 ~ 0.62s)：玩家騰空化作青金流光「鑽入開天巨劍劍身之中」，同時巨劍高舉蓄勢！
    if (t < 0.62) {
      const p = t / 0.62;
      if (arm) arm.rotation.x = -2.28 - Math.sin(p * Math.PI) * 0.2;
      if (tr) {
        tr.rotation.z += dt * 5.2;
        tr.material.opacity = 0.48 + p * 0.44;
      }
      if (p < 0.58) {
        // 肉眼可見玩家騰空縮小融入巨劍核心！
        const mp = p / 0.58;
        const e = mp * mp * (3 - 2 * mp);
        const curX = sp.x * (1 - e) + tp.x * e;
        const curZ = sp.z * (1 - e) + tp.z * e;
        const curY = sp.y * (1 - e) + (tp.y + 8.5) * e;
        player.pos.set(curX, curY, curZ);
        if (player.meshData && player.meshData.root) {
          player.meshData.root.visible = !player.wolfForm;
          player.meshData.root.position.copy(player.pos);
          player.meshData.root.scale.setScalar(Math.max(0.08, 1 - e * 0.92));
        }
        if (orb) {
          orb.visible = true;
          orb.position.set(curX, curY + 1.1, curZ);
          orb.scale.setScalar(1.0 + Math.sin(mp * Math.PI) * 1.6);
        }
      } else {
        // 已完全化入巨劍之中！
        player.pos.set(tp.x, tp.y + 8.5, tp.z);
        if (player.meshData && player.meshData.root) player.meshData.root.visible = false;
        if (player.wolfMeshData && player.wolfMeshData.root) player.wolfMeshData.root.visible = false;
        if (orb) orb.visible = false;
      }
    } else if (t < 0.94) {
      // 階段 2 (0.62 ~ 0.94s)：化劍完成，22m 巨劍以雷霆萬鈞之勢大弧線劈天砍下！
      const p = (t - 0.62) / 0.32;
      const swingEase = p * p * p;
      if (arm) arm.rotation.x = -2.28 + swingEase * 2.40;
      if (slashArc && slashArc.material) {
        slashArc.material.opacity = Math.sin(p * Math.PI) * 0.95;
      }
      if (tr) tr.rotation.z += dt * 9.5;
      player.pos.set(tp.x, tp.y + 8.5 * (1 - swingEase), tp.z);
      if (player.meshData && player.meshData.root) player.meshData.root.visible = false;
      if (player.wolfMeshData && player.wolfMeshData.root) player.wolfMeshData.root.visible = false;
    } else {
      // 階段 3 (t >= 0.94s)：保證觸發終極電火碎石衝擊波巨爆與 10 倍基礎傷害！
      if (!playerHeavenSplitAnim.impacted) {
        playerHeavenSplitAnim.impacted = true;
        if (arm) arm.rotation.x = 0.12;
        if (tr) {
          scene.remove(tr);
          playerHeavenSplitAnim.targetRing = null;
        }
        if (orb) {
          scene.remove(orb);
          playerHeavenSplitAnim.mergeOrb = null;
        }

        // 玩家自開天劍光中帥氣現身於落點身側
        const backX = tp.x - Math.sin(playerHeavenSplitAnim.cleaveYaw) * 2.8;
        const backZ = tp.z - Math.cos(playerHeavenSplitAnim.cleaveYaw) * 2.8;
        player.pos.set(backX, world.getHeightAt(backX, backZ), backZ);
        world.resolveCollision(player.pos, 0.5);
        player.pos.y = world.getHeightAt(player.pos.x, player.pos.z) + (player.swordFlight ? player.flightAltOffset : 0);
        if (player.meshData && player.meshData.root) {
          player.meshData.root.scale.setScalar(1);
          player.meshData.root.visible = !player.wolfForm;
        }
        if (player.wolfMeshData && player.wolfMeshData.root && player.wolfForm) {
          player.wolfMeshData.root.visible = true;
        }

        spawnHeavenSplitExplosion(tp, true, playerHeavenSplitAnim.cleaveYaw);
        heavenCamZoom.focusPos.copy(tp);
        heavenCamZoom.holdTimer = 1.95;

        const stats = getComputedStats();
        const dmg = Math.round(stats.attack * (DATA.PLAYER_BASE.skillHeavenSplitMult || 10.0));
        const rad = DATA.PLAYER_BASE.skillHeavenSplitRadius || 22.0;
        const inR = (pos, extra = 0) => Math.hypot(pos.x - tp.x, pos.z - tp.z) <= rad + extra;

        for (let i = 0; i < mobs.length; i++) {
          if (mobs[i].alive && inR(mobs[i].pos, 1.5)) damageMob(mobs[i], dmg, true);
        }
        for (let i = 0; i < summonedCorpses.length; i++) {
          if (summonedCorpses[i].alive && inR(summonedCorpses[i].pos, 1.5)) damageSummonedCorpse(summonedCorpses[i], dmg, true);
        }
        for (let i = 0; i < ancientWaterSouls.length; i++) {
          if (ancientWaterSouls[i].alive && inR(ancientWaterSouls[i].pos, 1.8)) damageAncientWaterSoul(ancientWaterSouls[i], dmg, true);
        }
        if (boss && boss.alive && inR(boss.pos, 2.5)) damageBoss(dmg, true);
        if (corpseDaoist && corpseDaoist.alive && inR(corpseDaoist.pos, 2.5)) damageCorpseDaoist(dmg, true);
        if (bloodWolfKing && bloodWolfKing.alive && inR(bloodWolfKing.pos, 3.0)) damageBloodWolfKing(dmg, true);
        if (bloodWolfGod && bloodWolfGod.alive && inR(bloodWolfGod.pos, 3.2)) damageBloodWolfGod(dmg, true);
        if (thousandFaces && thousandFaces.alive && inR(thousandFaces.pos, 2.5)) damageThousandFaces(dmg, true);
        if (poisonWidow && poisonWidow.alive && inR(poisonWidow.pos, 2.5)) damagePoisonWidow(dmg, true);
        if (ironPalmBoss && ironPalmBoss.alive && inR(ironPalmBoss.pos, 3.0)) damageIronPalmBoss(dmg, true);
        if (giantTurtleBoss && giantTurtleBoss.alive && inR(giantTurtleBoss.pos, 4.5)) damageGiantTurtleBoss(dmg, true);
        if (waterKingBoss && waterKingBoss.alive && inR(waterKingBoss.pos, 2.8)) damageWaterKingBoss(dmg, true);
        if (zhaoWujiBoss && zhaoWujiBoss.alive && inR(zhaoWujiBoss.pos, 3.0)) damageZhaoWujiBoss(dmg, true);
        if (namelessSoulBoss && namelessSoulBoss.alive && inR(namelessSoulBoss.pos, 3.0)) damageNamelessSoulBoss(dmg, true);
        if (arrayElderBoss && arrayElderBoss.alive && inR(arrayElderBoss.pos, 3.0)) damageArrayElderBoss(dmg, true);
        elderClones.forEach((cl) => { if (cl.alive && inR(cl.pos, 2.2)) damageElderClone(cl, dmg, true); });
      }

      const after = t - 0.94;
      const fade = Math.max(0, 1 - after / 0.42);
      if (slashArc && slashArc.material) slashArc.material.opacity = fade * 0.72;
      if (pivot) pivot.scale.setScalar(0.55 + fade * 0.45);
      if (after >= 0.42) {
        if (pivot) scene.remove(pivot);
        playerHeavenSplitAnim.pivotGroup = null;
        playerHeavenSplitAnim.swordMesh = null;
        playerHeavenSplitAnim.slashArcMesh = null;
        playerHeavenSplitAnim.active = false;
        if (player.meshData && player.meshData.root) {
          player.meshData.root.scale.setScalar(1);
          if (!player.wolfForm) player.meshData.root.visible = true;
        }
      }
    }
  }

  function performGiantWaterBlade() {
    if (player.dead || activeModal || fountainOraAnim.active || tribulationAnim.active) return;
    if (!state.giantWaterBladeUnlocked) {
      showToast('尚未獲得【大水刃】！擊敗大河水域野外 Boss【河底巨鼋】即可習得！', 'warn');
      return;
    }
    if (player.skillGiantWaterBladeCooldown > 0) {
      showToast(`【大水刃】冷卻中（剩餘 ${player.skillGiantWaterBladeCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }
    const cost = DATA.PLAYER_BASE.skillGiantWaterBladeCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【大水刃】需要 ${cost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();
    AUDIO.waterBlade(true);
    const stats = getComputedStats();
    player.skillGiantWaterBladeCooldown = DATA.PLAYER_BASE.skillGiantWaterBladeCooldown;
    player.castingTimer = 0.4;
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.42);

    const dir = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();
    const mesh = createWaterBladeMesh(3.4, true);
    const startPos = player.pos.clone().addScaledVector(dir, 2.2);
    startPos.y += 1.8;
    mesh.position.copy(startPos);
    mesh.lookAt(startPos.clone().add(dir));
    scene.add(mesh);

    projectiles.push({
      kind: 'player_giant_water_blade',
      mesh,
      pos: startPos,
      altOffset: player.flightAltOffset || 0,
      dir,
      speed: 28,
      hitRadius: 5.2,
      damage: Math.round(stats.attack * DATA.PLAYER_BASE.skillGiantWaterBladeMult),
      life: 1.5,
      hitIds: new Set()
    });
    showToast('🌊 斬出十倍巨型【大水刃】橫掃千軍！', 'gold');
    updateHUD();
  }

  const mouseNDC = { x: 0, y: 0, initialized: false };
  const waterBeamRaycaster = new THREE.Raycaster();
  const waterBeamExplosions = [];

  function getMouseGroundAimPoint(maxRange = DATA.PLAYER_BASE.skillWaterBeamRange) {
    const fallback = new THREE.Vector3(
      player.pos.x + Math.sin(player.rotY) * Math.min(16, maxRange),
      player.pos.y,
      player.pos.z + Math.cos(player.rotY) * Math.min(16, maxRange)
    );
    if (!camera || !world) return fallback;

    const ndc = mouseNDC.initialized ? mouseNDC : { x: 0, y: -0.06 };
    waterBeamRaycaster.setFromCamera(ndc, camera);
    const ro = waterBeamRaycaster.ray.origin;
    const rd = waterBeamRaycaster.ray.direction;

    let hitPt = null;
    let prevT = 1.5;
    let prevDiff = (ro.y + rd.y * prevT) - world.getHeightAt(ro.x + rd.x * prevT, ro.z + rd.z * prevT);
    const maxRayDist = 140;
    for (let t = 3.0; t <= maxRayDist; t += 1.6) {
      const px = ro.x + rd.x * t;
      const py = ro.y + rd.y * t;
      const pz = ro.z + rd.z * t;
      const gy = world.getHeightAt(px, pz);
      const diff = py - gy;
      if (diff <= 0) {
        // 二分逼近精準地板交點（支援山坡、石橋、大河水面與洞府地形！）
        let lo = prevT;
        let hi = t;
        for (let k = 0; k < 6; k++) {
          const mid = (lo + hi) * 0.5;
          const mx = ro.x + rd.x * mid;
          const my = ro.y + rd.y * mid;
          const mz = ro.z + rd.z * mid;
          if (my - world.getHeightAt(mx, mz) <= 0) hi = mid;
          else lo = mid;
        }
        const fx = ro.x + rd.x * hi;
        const fz = ro.z + rd.z * hi;
        hitPt = new THREE.Vector3(fx, world.getHeightAt(fx, fz), fz);
        break;
      }
      prevT = t;
      prevDiff = diff;
    }

    if (!hitPt) {
      if (Math.abs(rd.y) > 0.02) {
        const tPlane = (player.pos.y - ro.y) / rd.y;
        if (tPlane > 0 && tPlane < 180) {
          const fx = ro.x + rd.x * tPlane;
          const fz = ro.z + rd.z * tPlane;
          hitPt = new THREE.Vector3(fx, world.getHeightAt(fx, fz), fz);
        }
      }
      if (!hitPt) {
        const hLen = Math.hypot(rd.x, rd.z) || 1;
        const fx = player.pos.x + (rd.x / hLen) * maxRange;
        const fz = player.pos.z + (rd.z / hLen) * maxRange;
        hitPt = new THREE.Vector3(fx, world.getHeightAt(fx, fz), fz);
      }
    }

    const dx = hitPt.x - player.pos.x;
    const dz = hitPt.z - player.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > maxRange) {
      const s = maxRange / dist;
      hitPt.x = player.pos.x + dx * s;
      hitPt.z = player.pos.z + dz * s;
    } else if (dist < 1.8) {
      const fx = dist > 0.01 ? dx / dist : Math.sin(player.rotY);
      const fz = dist > 0.01 ? dz / dist : Math.cos(player.rotY);
      hitPt.x = player.pos.x + fx * 1.8;
      hitPt.z = player.pos.z + fz * 1.8;
    }
    hitPt.y = world.getHeightAt(hitPt.x, hitPt.z);
    return hitPt;
  }

  function spawnWaterBeamMiniExplosion(pos, scaleMult = 1.0) {
    const jx = (Math.random() - 0.5) * 0.85 * scaleMult;
    const jz = (Math.random() - 0.5) * 0.85 * scaleMult;
    const ex = pos.x + jx;
    const ez = pos.z + jz;
    const ey = world.getHeightAt(ex, ez);

    const grp = new THREE.Group();
    grp.position.set(ex, ey + 0.08, ez);
    grp.scale.setScalar(scaleMult);

    const domeMat = new THREE.MeshBasicMaterial({
      color: 0xb8ffff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 8), domeMat);
    dome.scale.set(1.0, 0.78, 1.0);
    dome.position.y = 0.28;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x32eeff,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.14, 7, 18), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;

    const spoutMat = new THREE.MeshBasicMaterial({
      color: 0x74f8ff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.62, 1.75, 10, 1, true), spoutMat);
    spout.position.y = 0.85;

    grp.add(dome, ring, spout);
    scene.add(grp);
    waterBeamExplosions.push({
      group: grp,
      dome,
      ring,
      spout,
      domeMat,
      ringMat,
      spoutMat,
      age: 0,
      maxAge: 0.28
    });

    spawnSparkBurst(new THREE.Vector3(ex, ey + 0.4, ez), 0x84fbff, 7, 8.8);
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.085);
    AUDIO.waterBeamBoom();
  }

  function startWaterBeam(triggerSource = 'key') {
    if (player.dead || activeModal || fountainOraAnim.active || tribulationAnim.active) return;
    if (!state.waterBeamUnlocked) {
      showToast('尚未習得水行能力【水線】！擊敗大河野外 Boss【河底巨鼋】即可獲得！', 'warn');
      return;
    }
    if (player.waterBeamActive) return;
    if (player.energy < 8 && !(state.authorOverrides && state.authorOverrides.infiniteEnergy)) {
      showToast('能量不足（【水線】按住持續噴射，每秒消耗 100 能量）！', 'warn');
      return;
    }
    AUDIO.unlock();
    player.waterBeamActive = true;
    player.waterBeamSource = triggerSource;
    player.waterBeamTickTimer = 0;
    player.waterBeamBoomTimer = 0;

    if (!player.waterBeamMesh) {
      const grp = new THREE.Group();
      // 單位長度 1m 光柱（從 z=0 延伸至 z=+1），每幀依玩家手部到滑鼠地板落點動態拉長對準！
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.32, 1.0, 12),
        new THREE.MeshBasicMaterial({ color: 0xebffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      core.rotation.x = Math.PI / 2;
      core.position.z = 0.5;
      const sheath = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.72, 1.0, 14, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x22e8ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      sheath.rotation.x = Math.PI / 2;
      sheath.position.z = 0.5;
      grp.add(core, sheath);
      grp.userData = { core, sheath };
      scene.add(grp);
      player.waterBeamMesh = grp;
    }
    if (!player.waterBeamImpactMesh) {
      const ig = new THREE.Group();
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xdcffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.35, 0.16, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0x26ecff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      halo.rotation.x = Math.PI / 2;
      ig.add(orb, halo);
      ig.userData = { orb, halo };
      scene.add(ig);
      player.waterBeamImpactMesh = ig;
    }

    player.waterBeamMesh.visible = true;
    player.waterBeamImpactMesh.visible = true;
    AUDIO.waterBeamPulse();
    updateHUD();
  }

  function stopWaterBeam() {
    const wasActive = player.waterBeamActive;
    player.waterBeamActive = false;
    player.waterBeamSource = null;
    if (player.waterBeamMesh) player.waterBeamMesh.visible = false;
    if (player.waterBeamImpactMesh) player.waterBeamImpactMesh.visible = false;
    if (wasActive) updateHUD();
  }

  // --------------------------------------------------------------------------
  // 敲響山頂【青雲古鐘】（揮劍攻擊古鐘或點擊按鈕皆可敲響，保留敲鐘狀態供後續大用！）
  // --------------------------------------------------------------------------
  let bellStrikeCooldown = 0;
  function strikeQingyunBell(fromPos = null) {
    if (bellStrikeCooldown > 0 || !world || !world.BELL_PEAK_CENTER) return;
    bellStrikeCooldown = 1.4;
    const bc = world.BELL_PEAK_CENTER;
    const src = fromPos || player.pos;
    const dirX = bc.x - src.x;
    const dirZ = bc.z - src.z;
    if (world.triggerBellStrike) world.triggerBellStrike(dirX, dirZ);

    state.bellStrikeCount = (state.bellStrikeCount || 0) + 1;
    state.bellResonanceUnlocked = true;
    AUDIO.bellToll();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.34);

    const bellCenter = new THREE.Vector3(bc.x, world.getHeightAt(bc.x, bc.z) + 4.8, bc.z);
    spawnRingVfx(bellCenter, 2.2, 22.0, 0xffe066, 0.9, 0.1);
    spawnRingVfx(bellCenter, 1.8, 34.0, 0x6bffdb, 1.15, 0.25);
    spawnSparkBurst(bellCenter, 0xffe480, 26, 11.5);
    addFloatingText(new THREE.Vector3(bc.x, bellCenter.y + 3.2, bc.z), '🔔 鐺——！！', '#ffe88f', 28);

    if (state.bellStrikeCount === 1) {
      showToast('🔔 「鐺——！」青雲古鐘悠揚巨響震盪山河！遠方雲海深處隱約傳來一陣古老回音……（累計敲鐘 1 次）', 'gold');
    } else if (state.bellStrikeCount === 3) {
      showToast('🔔 三聲鐘鳴貫徹九霄！古鐘表面青金古篆微亮，彷彿正等待著未來的重大契機……（累計敲鐘 3 次）', 'gold');
    } else {
      showToast(`🔔 「鐺——！」青雲古鐘宏鳴震天，音波蕩開四方雲霧！（累計敲鐘 ${state.bellStrikeCount} 次）`, 'gold');
    }
    markUnsaved();
    updateHUD();
  }

  function updatePlayerWaterBeam(dt) {
    // 永遠先更新地板水爆小爆炸特效，確保鬆手後殘留爆炸也能平滑播完
    for (let i = waterBeamExplosions.length - 1; i >= 0; i--) {
      const ex = waterBeamExplosions[i];
      ex.age += dt;
      const p = Math.min(1, ex.age / ex.maxAge);
      const easeOut = 1 - Math.pow(1 - p, 2.4);
      const fade = Math.max(0, 1 - p);
      ex.dome.scale.set(0.65 + easeOut * 2.55, 0.55 + easeOut * 1.95, 0.65 + easeOut * 2.55);
      ex.ring.scale.setScalar(0.75 + easeOut * 3.1);
      ex.spout.scale.set(0.7 + easeOut * 1.45, 0.4 + easeOut * 1.65, 0.7 + easeOut * 1.45);
      ex.spout.rotation.y += dt * 11;
      ex.domeMat.opacity = 0.85 * fade;
      ex.ringMat.opacity = 0.86 * fade;
      ex.spoutMat.opacity = 0.76 * fade;
      if (ex.age >= ex.maxAge) {
        scene.remove(ex.group);
        waterBeamExplosions.splice(i, 1);
      }
    }

    if (!player.waterBeamActive) return;
    if (player.dead || activeModal) { stopWaterBeam(); return; }

    // 若是由鍵盤觸發但鍵已被放開（防切窗漏事件），立即停止
    if (player.waterBeamSource && player.waterBeamSource.startsWith('Digit') && !keys[player.waterBeamSource]) {
      stopWaterBeam();
      return;
    }

    const drain = DATA.PLAYER_BASE.skillWaterBeamCostPerSec * dt; // 每秒消耗 100 能量
    if (!(state.authorOverrides && state.authorOverrides.infiniteEnergy)) {
      player.energy -= drain;
      if (player.energy <= 0) {
        player.energy = 0;
        stopWaterBeam();
        showToast('💧 能量耗盡，【水線】自動停止！', 'warn');
        updateHUD();
        return;
      }
    }

    // 即時追蹤滑鼠指向的 3D 地板落點，玩家與水柱跟著滑鼠掃射！
    const maxRange = DATA.PLAYER_BASE.skillWaterBeamRange;
    const impact = getMouseGroundAimPoint(maxRange);
    player.waterBeamTargetPos.copy(impact);

    const aimDx = impact.x - player.pos.x;
    const aimDz = impact.z - player.pos.z;
    const aimDist = Math.max(0.5, Math.hypot(aimDx, aimDz));
    const fwd = new THREE.Vector3(aimDx / aimDist, 0, aimDz / aimDist);
    player.rotY = Math.atan2(aimDx, aimDz);

    const origin = new THREE.Vector3(player.pos.x + fwd.x * 0.55, player.pos.y + 1.32, player.pos.z + fwd.z * 0.55);
    const hit3D = new THREE.Vector3(impact.x, impact.y + 0.16, impact.z);
    const beamLen = Math.max(0.8, origin.distanceTo(hit3D));

    const isMasterBeam = Boolean(state.waterBeamMastered);
    const beamThickness = isMasterBeam ? (DATA.PLAYER_BASE.skillWaterBeamMasterWidthScale || 2.35) : 1.0;
    if (player.waterBeamMesh) {
      player.waterBeamMesh.position.copy(origin);
      player.waterBeamMesh.lookAt(hit3D);
      const pulse = (0.92 + Math.sin(simElapsed * 36) * 0.14) * beamThickness;
      player.waterBeamMesh.scale.set(pulse, pulse, beamLen);
      if (player.waterBeamMesh.userData && player.waterBeamMesh.userData.sheath) {
        player.waterBeamMesh.userData.sheath.rotation.y += dt * (isMasterBeam ? 22 : 16);
      }
    }
    if (player.waterBeamImpactMesh) {
      player.waterBeamImpactMesh.position.set(impact.x, impact.y + 0.22, impact.z);
      const s = (0.9 + Math.sin(simElapsed * 40) * 0.22) * (isMasterBeam ? 1.85 : 1.0);
      player.waterBeamImpactMesh.scale.set(s, s, s);
      if (player.waterBeamImpactMesh.userData && player.waterBeamImpactMesh.userData.halo) {
        player.waterBeamImpactMesh.userData.halo.rotation.z += dt * (isMasterBeam ? 20 : 14);
      }
    }

    // 地板落點每隔 0.075 秒持續轟出高壓水爆小爆炸（大成版爆裂更壯觀！）
    player.waterBeamBoomTimer -= dt;
    if (player.waterBeamBoomTimer <= 0) {
      player.waterBeamBoomTimer = 0.075;
      spawnWaterBeamMiniExplosion(impact, isMasterBeam ? 1.65 : 1.0);
    }

    player.waterBeamTickTimer -= dt;
    if (player.waterBeamTickTimer <= 0) {
      player.waterBeamTickTimer = 0.2; // 每 0.2 秒結算一次（初開 0.5× / 大成 1.5× = 3 倍傷害！）
      AUDIO.waterBeamPulse();
      const stats = getComputedStats();
      const dpsMult = isMasterBeam ? (DATA.PLAYER_BASE.skillWaterBeamMasterDpsMult || 1.5) : DATA.PLAYER_BASE.skillWaterBeamDpsMult;
      const tickDmg = Math.max(1, Math.round(stats.attack * dpsMult * 0.2));
      const boomRad = isMasterBeam ? (DATA.PLAYER_BASE.skillWaterBeamMasterBoomRadius || 6.2) : (DATA.PLAYER_BASE.skillWaterBeamBoomRadius || 4.2);
      const beamWidthHit = isMasterBeam ? 3.8 : 2.3;
      const knockForce = isMasterBeam ? 2.8 * (DATA.PLAYER_BASE.skillWaterBeamMasterKnockMult || 2.4) : 2.8;

      const tryBeamHit = (targetPos, onDamage, knockScale = 1.0) => {
        const rx = targetPos.x - player.pos.x;
        const rz = targetPos.z - player.pos.z;
        const along = rx * fwd.x + rz * fwd.z;
        const perp = Math.abs(rx * (-fwd.z) + rz * fwd.x);
        const onBeam = along >= 0.3 && along <= aimDist + 1.2 && perp <= beamWidthHit && Math.abs(targetPos.y - player.pos.y) <= (isMasterBeam ? 4.0 : 3.2);
        const distImpact = Math.hypot(targetPos.x - impact.x, targetPos.z - impact.z);
        const inBoom = distImpact <= boomRad && Math.abs(targetPos.y - impact.y) <= (isMasterBeam ? 4.2 : 3.4);
        if (!onBeam && !inBoom) return false;
        onDamage();
        // 持續強力擊退效果（大成版擊退力道 2.4 倍！）
        let kx = fwd.x;
        let kz = fwd.z;
        if (inBoom && !onBeam && distImpact > 0.1) {
          kx = (targetPos.x - impact.x) / distImpact;
          kz = (targetPos.z - impact.z) / distImpact;
        }
        targetPos.x += kx * knockForce * knockScale;
        targetPos.z += kz * knockForce * knockScale;
        world.resolveCollision(targetPos, 0.7);
        spawnSparkBurst(new THREE.Vector3(targetPos.x, targetPos.y + 1.4, targetPos.z), 0x62f7ff, 6, 7);
        return true;
      };

      mobs.forEach((m) => { if (m.alive) tryBeamHit(m.pos, () => damageMob(m, tickDmg, false), 1.0); });
      summonedCorpses.forEach((sc) => { if (sc.alive) tryBeamHit(sc.pos, () => damageSummonedCorpse(sc, tickDmg, false), 1.0); });
      summonedBloodWolves.forEach((sw) => { if (sw.alive) tryBeamHit(sw.pos, () => damageSummonedBloodWolf(sw, tickDmg, false), 1.0); });
      ancientWaterSouls.forEach((as) => { if (as.alive) tryBeamHit(as.pos, () => damageAncientWaterSoul(as, tickDmg, false), 1.0); });
      if (boss && boss.alive) tryBeamHit(boss.pos, () => damageBoss(tickDmg, false), 0.7);
      if (corpseDaoist && corpseDaoist.alive) tryBeamHit(corpseDaoist.pos, () => damageCorpseDaoist(tickDmg, false), 0.75);
      if (bloodWolfKing && bloodWolfKing.alive) tryBeamHit(bloodWolfKing.pos, () => damageBloodWolfKing(tickDmg, false), 0.75);
      if (bloodWolfGod && bloodWolfGod.alive) tryBeamHit(bloodWolfGod.pos, () => damageBloodWolfGod(tickDmg, false), 0.75);
      if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished) tryBeamHit(thousandFaces.pos, () => damageThousandFaces(tickDmg, false), 0.75);
      if (poisonWidow && poisonWidow.alive) tryBeamHit(poisonWidow.pos, () => damagePoisonWidow(tickDmg, false), 0.75);
      if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky) tryBeamHit(ironPalmBoss.pos, () => damageIronPalmBoss(tickDmg, false), 0.65);
      if (giantTurtleBoss && giantTurtleBoss.alive) tryBeamHit(giantTurtleBoss.pos, () => damageGiantTurtleBoss(tickDmg, false), 0.55);
      if (waterKingBoss && waterKingBoss.alive) tryBeamHit(waterKingBoss.pos, () => damageWaterKingBoss(tickDmg, false), 0.72);
      if (zhaoWujiBoss && zhaoWujiBoss.alive) tryBeamHit(zhaoWujiBoss.pos, () => damageZhaoWujiBoss(tickDmg, false), 0.65);
      if (namelessSoulBoss && namelessSoulBoss.alive) tryBeamHit(namelessSoulBoss.pos, () => damageNamelessSoulBoss(tickDmg, false), 0.65);
      if (arrayElderBoss && arrayElderBoss.alive) tryBeamHit(arrayElderBoss.pos, () => damageArrayElderBoss(tickDmg, false), 0.7);
      elderClones.forEach((cl) => { if (cl.alive) tryBeamHit(cl.pos, () => damageElderClone(cl, tickDmg, false), 0.7); });
    }
  }

  // --------------------------------------------------------------------------
  // 【金・鐵陣】神通：初開困住 1 個敵人 3 秒；大成最多一次關 3 個、最多關 5 秒（耗 100 能量）
  // --------------------------------------------------------------------------
  function spawnSingleIronCage(centerPos, rad, dur) {
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, centerPos.y, centerPos.z);
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0xc2b28a,
      emissive: 0x8a5d16,
      emissiveIntensity: 0.55,
      metalness: 0.9,
      roughness: 0.25
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.8, 5), ironMat);
      spike.position.set(Math.cos(a) * rad, 1.85, Math.sin(a) * rad);
      spike.rotation.z = Math.cos(a) * 0.22;
      spike.rotation.x = -Math.sin(a) * 0.22;
      spike.castShadow = true;
      grp.add(spike);
    }
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(rad - 0.35, rad + 0.25, 36),
      new THREE.MeshBasicMaterial({ color: 0xffd25c, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.12;
    grp.add(baseRing);

    // 牢籠中段金色禁制鎖鏈環＋內圈符文環（純視覺強化！）
    const midChain = new THREE.Mesh(
      new THREE.TorusGeometry(rad * 0.96, 0.09, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe47a, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    midChain.rotation.x = Math.PI / 2;
    midChain.position.y = 1.85;
    grp.add(midChain);

    const innerSeal = new THREE.Mesh(
      new THREE.RingGeometry(rad * 0.42, rad * 0.52, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd25c, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
    );
    innerSeal.rotation.x = -Math.PI / 2;
    innerSeal.position.y = 0.14;
    grp.add(innerSeal);

    grp.scale.set(1, 0.05, 1);
    scene.add(grp);
    ironPrisons.push({ group: grp, baseRing, pos: centerPos.clone(), radius: rad, life: dur, maxLife: dur });
    spawnRingVfx(centerPos, 0.8, rad * 1.2, 0xffd25c, 0.45, 0.25);
    spawnSparkBurst(centerPos, 0xffe082, 14, 8.0);
  }

  function performIronPrison() {
    if (player.dead || activeModal || bossExec.active || shackleAnim.active || wallPunchAnim.active || wolfExec.active || ghostExec.active || floorSmashAnim.active) return;
    if (!state.ironPrisonUnlocked) {
      showToast('尚未覺醒【金・鐵陣】！擊敗黑風山頂的血狼王即可解鎖。', 'warn');
      return;
    }
    if (player.skillIronPrisonCooldown > 0) {
      showToast(`【金・鐵陣】冷卻中（剩餘 ${player.skillIronPrisonCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }

    const cost = DATA.PLAYER_BASE.skillIronPrisonCost; // 100 能量
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【金・鐵陣】需要 ${cost} 點能量）`, 'warn');
      return;
    }

    AUDIO.unlock();
    AUDIO.ironPrison();
    player.skillIronPrisonCooldown = DATA.PLAYER_BASE.skillIronPrisonCooldown;
    player.castingTimer = 0.36;
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.35);

    const isMaster = Boolean(state.ironPrisonMastered);
    const dur = isMaster ? DATA.PLAYER_BASE.skillIronPrisonMasterDuration : DATA.PLAYER_BASE.skillIronPrisonDuration; // 初開 3s / 大成 5s
    const maxTargets = isMaster ? DATA.PLAYER_BASE.skillIronPrisonMasterMaxTargets : 1; // 初開 1 個 / 大成最多 3 個
    const rad = DATA.PLAYER_BASE.skillIronPrisonRadius; // 4.5m

    // 收集 34m 內所有活著的敵人，依距離由近到遠排序
    const candidates = [];
    const addCand = (enemy, extraR) => {
      if (!enemy || !enemy.alive || enemy.isFlyingSword || enemy.inSky || (enemy.flyAlt || 0) > 2.2) return;
      const d = Math.hypot(enemy.pos.x - player.pos.x, enemy.pos.z - player.pos.z);
      if (d <= 34) candidates.push({ enemy, d, extraR });
    };
    addCand(zhaoWujiBoss, 1.8);
    addCand(waterKingBoss, 1.8);
    addCand(ironPalmBoss, 2.0);
    addCand(poisonWidow, 1.5);
    addCand(thousandFaces, 1.5);
    addCand(bloodWolfKing, 2.0);
    addCand(corpseDaoist, 1.5);
    addCand(boss, 1.8);
    mobs.forEach((m) => addCand(m, 1.0));
    summonedCorpses.forEach((c) => addCand(c, 1.0));
    candidates.sort((a, b) => a.d - b.d);

    const picked = candidates.slice(0, maxTargets);
    let trappedCount = 0;

    if (picked.length > 0) {
      const cagedSet = new Set();
      picked.forEach(({ enemy }) => {
        const cPos = enemy.pos.clone();
        cPos.y = world.getHeightAt(cPos.x, cPos.z);
        spawnSingleIronCage(cPos, rad, dur);

        // 困住每個鐵刺圈內所有敵人（最多關 maxTargets 名或同圈敵人）
        candidates.forEach(({ enemy: e2, extraR }) => {
          if (cagedSet.has(e2)) return;
          if (Math.hypot(e2.pos.x - cPos.x, e2.pos.z - cPos.z) <= rad + extraR) {
            e2.rootedTimer = Math.max(e2.rootedTimer || 0, dur);
            cagedSet.add(e2);
            trappedCount += 1;
            addFloatingText(new THREE.Vector3(e2.pos.x, e2.pos.y + 3.2, e2.pos.z), `⛓️ 鐵陣困住 ${dur}s！`, '#ffdf66', 18);
          }
        });
      });
    } else {
      const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
      const fallback = player.pos.clone().addScaledVector(fwd, 6.5);
      fallback.y = world.getHeightAt(fallback.x, fallback.z);
      spawnSingleIronCage(fallback, rad, dur);
    }

    showToast(
      trappedCount > 0
        ? `⛓️ 施展【${isMaster ? '大成・' : ''}金・鐵陣】！玄鐵巨刺牢籠困住 ${trappedCount} 名敵人 ${dur} 秒！`
        : `⛓️ 施展【${isMaster ? '大成・' : ''}金・鐵陣】！玄鐵巨刺環陣已升起（持續 ${dur} 秒）！`,
      'gold'
    );
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 黑毒粉（千面鬼＆玩家共用黑霧毒域：owner === 'boss' 扣玩家 15/s+緩速；'player' 扣敵人 25/s+緩速）
  // --------------------------------------------------------------------------
  function spawnBlackMistCloud(centerPos, owner = 'boss', radius = 10.0, duration = 7.5, dps = 15) {
    AUDIO.blackMistHiss();
    const grp = new THREE.Group();
    const gy = world.getHeightAt(centerPos.x, centerPos.z);
    grp.position.set(centerPos.x, gy + 0.16, centerPos.z);

    const discColor = owner === 'player' ? 0x621c9e : 0x1a0826;
    const ringColor = owner === 'player' ? 0xc25eff : 0x9924d9;

    const baseDisc = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 36),
      new THREE.MeshBasicMaterial({ color: discColor, transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false })
    );
    baseDisc.rotation.x = -Math.PI / 2;
    grp.add(baseDisc);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.35, radius, 40),
      new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.06;
    grp.add(outerRing);

    const puffs = [];
    const puffCount = radius >= 16 ? 16 : 10;
    const puffScale = radius >= 16 ? 1.55 : 1.0;
    for (let i = 0; i < puffCount; i++) {
      const a = (i / puffCount) * Math.PI * 2;
      const r = (i % 3 === 0 ? 0.28 : i % 2 === 0 ? 0.56 : 0.8) * radius;
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry((1.9 + (i % 3) * 0.55) * puffScale, 9, 7),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x160721 : 0x45126e, transparent: true, opacity: 0.36, depthWrite: false })
      );
      puff.position.set(Math.cos(a) * r, 1.2 + (i % 2) * 0.85, Math.sin(a) * r);
      grp.add(puff);
      puffs.push({ mesh: puff, baseY: puff.position.y, phase: i * 0.9 });
    }
    scene.add(grp);

    blackMistClouds.push({
      owner,
      group: grp,
      baseDisc,
      outerRing,
      puffs,
      pos: new THREE.Vector3(centerPos.x, gy, centerPos.z),
      radius,
      life: duration,
      maxLife: duration,
      dps,
      tickTimer: 0
    });
  }

  function performBlackPoisonPowder() {
    if (player.dead || activeModal || bossExec.active || shackleAnim.active || wallPunchAnim.active || wolfExec.active || ghostExec.active || floorSmashAnim.active) return;
    if (!state.blackPoisonUnlocked) {
      showToast('尚未獲得【黑毒粉】！擊敗邊境市集的千面鬼即可奪得。', 'warn');
      return;
    }
    if (player.skillBlackPoisonCooldown > 0) {
      showToast(`【黑毒粉】冷卻中（剩餘 ${player.skillBlackPoisonCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }
    const cost = DATA.PLAYER_BASE.skillBlackPoisonCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【黑毒粉】需要 ${cost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();
    player.skillBlackPoisonCooldown = DATA.PLAYER_BASE.skillBlackPoisonCooldown;
    player.castingTimer = 0.36;

    const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
    const castPos = player.pos.clone().addScaledVector(fwd, 3.2);
    spawnBlackMistCloud(
      castPos,
      'player',
      DATA.PLAYER_BASE.skillBlackPoisonRadius,
      DATA.PLAYER_BASE.skillBlackPoisonDuration,
      DATA.PLAYER_BASE.skillBlackPoisonDps
    );
    addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.8, player.pos.z), '☠️ 黑毒粉！', '#d46eff', 20);
    showToast('☠️ 灑出【黑毒粉】！大片黑霧籠罩戰場，範圍內敵人持續扣血並陷入緩速！', 'gold');
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 金之最終招式：【金・大金塊】（長按蓄力越久越大顆，鬆開如隕星砸落，滿蓄力 = 基礎傷害 8 倍！）
  // --------------------------------------------------------------------------
  function createGiantGoldBlockMesh() {
    const grp = new THREE.Group();
    const goldBodyMat = new THREE.MeshStandardMaterial({
      color: 0xffd24c,
      emissive: 0xff9f1a,
      emissiveIntensity: 0.72,
      metalness: 0.92,
      roughness: 0.16
    });
    const edgeGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfff0a8,
      emissive: 0xffc838,
      emissiveIntensity: 1.05,
      metalness: 0.96,
      roughness: 0.12
    });

    const cubeMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), goldBodyMat);
    cubeMesh.castShadow = true;
    grp.add(cubeMesh);

    // 十二條仙紋鎏金邊框與中心符印凸雕，讓大金塊充滿神聖鎮天巨印質感
    const frameBars = [
      [0, 0.5, 0.5, 1.06, 0.09, 0.09], [0, -0.5, 0.5, 1.06, 0.09, 0.09],
      [0, 0.5, -0.5, 1.06, 0.09, 0.09], [0, -0.5, -0.5, 1.06, 0.09, 0.09],
      [0.5, 0, 0.5, 0.09, 1.06, 0.09], [-0.5, 0, 0.5, 0.09, 1.06, 0.09],
      [0.5, 0, -0.5, 0.09, 1.06, 0.09], [-0.5, 0, -0.5, 0.09, 1.06, 0.09],
      [0.5, 0.5, 0, 0.09, 0.09, 1.06], [-0.5, 0.5, 0, 0.09, 0.09, 1.06],
      [0.5, -0.5, 0, 0.09, 0.09, 1.06], [-0.5, -0.5, 0, 0.09, 0.09, 1.06]
    ];
    frameBars.forEach(([x, y, z, w, h, d]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), edgeGoldMat);
      bar.position.set(x, y, z);
      grp.add(bar);
    });

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.78 })
    );
    grp.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.032, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
    );
    innerRing.rotation.x = Math.PI / 2;
    grp.add(innerRing);

    return { grp, cubeMesh, outerRing, innerRing, goldBodyMat };
  }

  function updateGoldChargeHudUI() {
    const hud = document.getElementById('gold-charge-hud');
    if (!hud) return;
    if (!goldBlockCharge.active) {
      hud.classList.add('hidden');
      hud.classList.remove('maxed');
      return;
    }
    hud.classList.remove('hidden');
    const maxC = DATA.PLAYER_BASE.skillGoldBlockMaxCharge;
    const isMaster = Boolean(state.goldBlockMastered);
    const maxMult = isMaster ? DATA.PLAYER_BASE.skillGoldBlockMasterMaxMult : DATA.PLAYER_BASE.skillGoldBlockMaxMult;
    const pct = Math.min(1, goldBlockCharge.chargeTime / maxC);
    const mult = DATA.PLAYER_BASE.skillGoldBlockMinMult + pct * (maxMult - DATA.PLAYER_BASE.skillGoldBlockMinMult);
    const estDmg = Math.round(getComputedStats().attack * mult);
    const fill = document.getElementById('gold-charge-fill');
    const label = document.getElementById('gold-charge-label');
    if (fill) fill.style.width = `${Math.round(pct * 100)}%`;
    if (label) {
      label.textContent = pct >= 1
        ? `✨ ${isMaster ? '大成・9倍體積' : '極限'}大金塊蓄滿！${mult.toFixed(1)} 倍基礎傷害（預估 ${estDmg} 傷害）· 鬆開砸落！`
        : `🟨 【${isMaster ? '大成・' : ''}金・大金塊】蓄力 ${Math.round(pct * 100)}% · ${mult.toFixed(1)} 倍（預估 ${estDmg} 傷害）· 持續按住越蓄越大！`;
    }
    hud.classList.toggle('maxed', pct >= 1);
  }

  function startGoldBlockCharge(triggerSource = 'key') {
    if (player.dead || activeModal || bossExec.active || shackleAnim.active || wallPunchAnim.active || wolfExec.active || ghostExec.active || floorSmashAnim.active || widowExec.active) return;
    if (!state.goldBlockUnlocked) {
      showToast('尚未獲得【金・大金塊】！擊敗地下百毒門執事・毒寡婦破九鎖即可覺醒！', 'warn');
      return;
    }
    if (goldBlockCharge.active) return;
    if (player.skillGoldBlockCooldown > 0) {
      showToast(`【金・大金塊】冷卻中（剩餘 ${player.skillGoldBlockCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }
    const cost = DATA.PLAYER_BASE.skillGoldBlockCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【金・大金塊】需要 ${cost} 點能量）`, 'warn');
      return;
    }

    AUDIO.unlock();
    AUDIO.goldBlockChargeTick(0);
    const built = createGiantGoldBlockMesh();
    built.grp.position.set(player.pos.x, player.pos.y + 3.0, player.pos.z);
    built.grp.scale.setScalar(0.72);
    scene.add(built.grp);

    goldBlockCharge.active = true;
    goldBlockCharge.chargeTime = 0;
    goldBlockCharge.holdOverTime = 0;
    goldBlockCharge.triggerSource = triggerSource;
    goldBlockCharge.meshGroup = built.grp;
    goldBlockCharge.cubeMesh = built.cubeMesh;
    goldBlockCharge.outerRing = built.outerRing;
    goldBlockCharge.innerRing = built.innerRing;
    goldBlockCharge.goldBodyMat = built.goldBodyMat;
    goldBlockCharge.tickAudioTimer = 0;

    spawnRingVfx(player.pos, 0.7, 4.2, 0xffd24c, 0.45, 0.4);
    updateGoldChargeHudUI();
    updateHUD();
  }

  function cancelGoldBlockCharge() {
    if (!goldBlockCharge.active) return;
    if (goldBlockCharge.meshGroup) {
      scene.remove(goldBlockCharge.meshGroup);
    }
    goldBlockCharge.active = false;
    goldBlockCharge.chargeTime = 0;
    goldBlockCharge.holdOverTime = 0;
    goldBlockCharge.triggerSource = null;
    goldBlockCharge.meshGroup = null;
    goldBlockCharge.cubeMesh = null;
    goldBlockCharge.outerRing = null;
    goldBlockCharge.innerRing = null;
    updateGoldChargeHudUI();
  }

  function releaseGoldBlockCharge() {
    if (!goldBlockCharge.active || !goldBlockCharge.meshGroup) return;
    const base = DATA.PLAYER_BASE;
    const isMaster = Boolean(state.goldBlockMastered);
    const pct = Math.min(1, goldBlockCharge.chargeTime / base.skillGoldBlockMaxCharge);
    const maxScale = isMaster ? 6.48 : 4.32; // 初開最高 6 倍體積 (4.32m) / 大成最高 9 倍體積 (6.48m)
    const maxMult = isMaster ? base.skillGoldBlockMasterMaxMult : base.skillGoldBlockMaxMult; // 初開 6 倍 / 大成 9 倍！
    const maxRad = isMaster ? base.skillGoldBlockMasterMaxRadius : base.skillGoldBlockMaxRadius;
    const scale = 0.72 + pct * (maxScale - 0.72);
    const mult = base.skillGoldBlockMinMult + pct * (maxMult - base.skillGoldBlockMinMult);
    const stats = getComputedStats();
    const damage = Math.round(stats.attack * mult);
    const impactRadius = base.skillGoldBlockMinRadius + pct * (maxRad - base.skillGoldBlockMinRadius);

    // 尋找前方 72m 內敵人作為超遠程自動鎖定落點；無敵人則往玩家朝向遠投 32~68m！
    const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();
    let bestTargetPos = null;
    let bestScore = Infinity;
    const considerTarget = (e) => {
      if (!e || !e.alive || e.vanished || e.inSky) return;
      const dx = e.pos.x - player.pos.x;
      const dz = e.pos.z - player.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 72) return;
      const dot = d > 0.1 ? (dx * fwd.x + dz * fwd.z) / d : 1;
      if (dot < 0.15 && d > 10) return;
      const score = d - dot * 16;
      if (score < bestScore) {
        bestScore = score;
        bestTargetPos = e.pos.clone();
      }
    };
    considerTarget(ironPalmBoss);
    considerTarget(poisonWidow);
    considerTarget(thousandFaces);
    considerTarget(bloodWolfKing);
    considerTarget(corpseDaoist);
    considerTarget(boss);
    mobs.forEach(considerTarget);
    summonedCorpses.forEach(considerTarget);

    const freeThrowDist = 32.0 + pct * (isMaster ? 36.0 : 26.0); // 32m ~ 58m (大成最高 68m！)
    const targetPos = bestTargetPos || player.pos.clone().addScaledVector(fwd, freeThrowDist);
    targetPos.x = Math.max(world.WORLD_BOUNDS.minX + 2, Math.min(world.WORLD_BOUNDS.maxX - 2, targetPos.x));
    targetPos.z = Math.max(world.WORLD_BOUNDS.minZ + 2, Math.min(world.WORLD_BOUNDS.maxZ - 2, targetPos.z));
    targetPos.y = world.getHeightAt(targetPos.x, targetPos.z);

    const startPos = goldBlockCharge.meshGroup.position.clone();
    const throwDist = Math.hypot(targetPos.x - startPos.x, targetPos.z - startPos.z);
    const flightDur = Math.max(0.45, Math.min(0.95, throwDist / 54));
    flyingGoldBlocks.push({
      mesh: goldBlockCharge.meshGroup,
      outerRing: goldBlockCharge.outerRing,
      innerRing: goldBlockCharge.innerRing,
      startPos,
      targetPos,
      throwDist,
      scale,
      pct,
      mult,
      damage,
      impactRadius,
      t: 0,
      flightDur,
      trailTick: 0,
      landed: false,
      lingerTimer: 0.12
    });

    goldBlockCharge.active = false;
    goldBlockCharge.chargeTime = 0;
    goldBlockCharge.holdOverTime = 0;
    goldBlockCharge.triggerSource = null;
    goldBlockCharge.meshGroup = null;
    goldBlockCharge.cubeMesh = null;
    goldBlockCharge.outerRing = null;
    goldBlockCharge.innerRing = null;

    player.skillGoldBlockCooldown = base.skillGoldBlockCooldown;
    player.castingTimer = 0.42;
    AUDIO.goldBlockLaunch();
    addFloatingText(
      new THREE.Vector3(player.pos.x, player.pos.y + 3.0, player.pos.z),
      pct >= 0.99 ? `🟨 ${isMaster ? '大成9倍' : '極限'}大金塊（${mult.toFixed(1)} 倍）！！` : `🟨 金・大金塊（${mult.toFixed(1)} 倍）！`,
      '#ffe266',
      pct >= 0.99 ? 26 : 21
    );
    updateGoldChargeHudUI();
    updateHUD();
  }

  function spawnGoldBlockExplosion(centerPos, impactRadius, pct, scale) {
    // 1. 熾熱純金爆裂火球雙層膨脹（內層白金核 + 外層赤金烈焰球）
    const expGrp = new THREE.Group();
    expGrp.position.set(centerPos.x, centerPos.y + 0.6, centerPos.z);

    const innerMat = new THREE.MeshBasicMaterial({ color: 0xfff8cc, transparent: true, opacity: 0.95, depthWrite: false });
    const innerBall = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 12), innerMat);
    expGrp.add(innerBall);

    const outerMat = new THREE.MeshBasicMaterial({ color: 0xffa61a, transparent: true, opacity: 0.72, depthWrite: false });
    const outerBall = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 12), outerMat);
    expGrp.add(outerBall);

    // 2. 沖天金光爆裂光柱
    const pillarH = 16 + pct * 22;
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0xffdf66,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.85, pillarH, 14, 1, true), pillarMat);
    pillar.position.y = pillarH * 0.5;
    expGrp.add(pillar);

    scene.add(expGrp);
    const maxBallScale = Math.max(2.6, impactRadius * 0.62);
    vfxList.push({
      mesh: expGrp,
      life: 0.68,
      maxLife: 0.68,
      onUpdate: (dt, t) => {
        const grow = 1 - Math.pow(1 - t, 3);
        const sInner = 0.8 + grow * maxBallScale * 0.72;
        const sOuter = 1.0 + grow * maxBallScale;
        innerBall.scale.setScalar(sInner);
        outerBall.scale.setScalar(sOuter);
        innerMat.opacity = 0.95 * (1 - t);
        outerMat.opacity = 0.72 * Math.pow(1 - t, 1.3);
        pillar.scale.set(1 + t * (1.2 + pct * 1.4), 1, 1 + t * (1.2 + pct * 1.4));
        pillarMat.opacity = 0.78 * (1 - t);
      }
    });

    // 3. 三重地面衝擊波光環
    spawnRingVfx(centerPos, 1.0, impactRadius * 1.15, 0xffd24c, 0.92, 0.35);
    spawnRingVfx(centerPos, 0.8, impactRadius * 0.85, 0xff7b1c, 0.78, 0.9);
    spawnRingVfx(centerPos, 0.5, impactRadius * 0.58, 0xfff8cc, 0.65, 1.5);

    // 4. 金塊炸裂四濺的 3D 純金立體碎塊（在重力下翻滾飛散！）
    const shardCount = Math.round(14 + pct * 14);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xff9a1a,
      emissiveIntensity: 0.85,
      metalness: 0.92,
      roughness: 0.16
    });
    const baseChunk = Math.max(0.28, Math.min(0.95, scale * 0.16));
    for (let k = 0; k < shardCount; k++) {
      const sz = baseChunk * (0.65 + Math.random() * 0.85);
      const chunk = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), shardMat);
      chunk.position.set(
        centerPos.x + (Math.random() - 0.5) * 1.8,
        centerPos.y + 0.9 + Math.random() * 1.2,
        centerPos.z + (Math.random() - 0.5) * 1.8
      );
      scene.add(chunk);
      const ang = (k / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = (8 + pct * 14) * (0.65 + Math.random() * 0.6);
      const vx = Math.cos(ang) * spd;
      const vz = Math.sin(ang) * spd;
      let vy = (9 + pct * 10) * (0.7 + Math.random() * 0.55);
      const rx = (Math.random() - 0.5) * 14;
      const ry = (Math.random() - 0.5) * 14;
      vfxList.push({
        mesh: chunk,
        life: 0.85 + Math.random() * 0.35,
        maxLife: 1.0,
        onUpdate: (dt, t) => {
          vy -= 26 * dt;
          chunk.position.x += vx * dt;
          chunk.position.y = Math.max(centerPos.y + 0.2, chunk.position.y + vy * dt);
          chunk.position.z += vz * dt;
          chunk.rotation.x += rx * dt;
          chunk.rotation.y += ry * dt;
          if (t > 0.65) {
            chunk.scale.setScalar(Math.max(0.01, 1 - (t - 0.65) / 0.35));
          }
        }
      });
    }

    // 5. 漫天金色火花雨
    spawnSparkBurst(
      new THREE.Vector3(centerPos.x, centerPos.y + 1.4, centerPos.z),
      0xffe066,
      Math.round(24 + pct * 28),
      13 + pct * 10
    );
  }

  function updateGoldBlockSkill(dt, elapsed) {
    // 1. 蓄力中：巨型金塊懸浮於頭頂越長越大、高速旋轉、散發金光電弧！
    if (goldBlockCharge.active && goldBlockCharge.meshGroup) {
      if (player.dead) {
        cancelGoldBlockCharge();
      } else {
        const maxC = DATA.PLAYER_BASE.skillGoldBlockMaxCharge;
        if (goldBlockCharge.chargeTime < maxC) {
          goldBlockCharge.chargeTime = Math.min(maxC, goldBlockCharge.chargeTime + dt);
        } else {
          goldBlockCharge.holdOverTime += dt;
        }
        const pct = Math.min(1, goldBlockCharge.chargeTime / maxC);
        const maxScale = state.goldBlockMastered ? 6.48 : 4.32;
        const scale = 0.72 + pct * (maxScale - 0.72);
        const hoverY = player.pos.y + 2.35 + scale * 0.62 + Math.sin(elapsed * 6.5) * 0.14;
        goldBlockCharge.meshGroup.position.set(player.pos.x, hoverY, player.pos.z);
        goldBlockCharge.meshGroup.scale.setScalar(scale);
        goldBlockCharge.meshGroup.rotation.y += dt * (1.6 + pct * 3.4);
        goldBlockCharge.meshGroup.rotation.x = Math.sin(elapsed * 2.4) * 0.22;
        if (goldBlockCharge.outerRing) goldBlockCharge.outerRing.rotation.z += dt * (2.5 + pct * 5.0);
        if (goldBlockCharge.innerRing) goldBlockCharge.innerRing.rotation.y -= dt * (3.2 + pct * 6.0);
        if (goldBlockCharge.goldBodyMat) {
          goldBlockCharge.goldBodyMat.emissiveIntensity = 0.72 + pct * 1.15 + Math.sin(elapsed * 14) * 0.12;
        }

        goldBlockCharge.tickAudioTimer += dt;
        if (goldBlockCharge.tickAudioTimer >= 0.36) {
          goldBlockCharge.tickAudioTimer = 0;
          AUDIO.goldBlockChargeTick(pct);
          spawnSparkBurst(goldBlockCharge.meshGroup.position, 0xffdf66, Math.round(4 + pct * 8), 5 + pct * 5);
        }

        player.castingTimer = 0.16;
        updateGoldChargeHudUI();

        // 若蓄滿後持續按住超過 2.2 秒則自動砸落，避免卡手
        if (goldBlockCharge.holdOverTime >= 2.2) {
          releaseGoldBlockCharge();
        }
      }
    }

    // 2. 已投擲的大金塊：遠距高空拋物線隕落，落地瞬間引爆巨型純金爆炸！
    for (let i = flyingGoldBlocks.length - 1; i >= 0; i--) {
      const fb = flyingGoldBlocks[i];
      if (!fb.landed) {
        fb.t += dt / fb.flightDur;
        const p = Math.min(1, fb.t);
        const curX = fb.startPos.x + (fb.targetPos.x - fb.startPos.x) * p;
        const curZ = fb.startPos.z + (fb.targetPos.z - fb.startPos.z) * p;
        const arcH = Math.sin(p * Math.PI) * Math.min(26, 7.5 + (fb.throwDist || 20) * 0.24 + fb.pct * 5.0);
        const curY = fb.startPos.y + (fb.targetPos.y + fb.scale * 0.48 - fb.startPos.y) * p + arcH;
        fb.mesh.position.set(curX, curY, curZ);
        fb.mesh.rotation.x += dt * 7.5;
        fb.mesh.rotation.y += dt * 5.8;

        fb.trailTick = (fb.trailTick || 0) + dt;
        if (fb.trailTick >= 0.055) {
          fb.trailTick = 0;
          spawnSparkBurst(fb.mesh.position, 0xffdf66, 3, 4.5);
        }

        if (p >= 1) {
          fb.landed = true;
          scene.remove(fb.mesh); // 撞擊瞬間炸成漫天金塊碎片與爆炸火球！
          AUDIO.goldBlockImpact(fb.pct);
          camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.72 + fb.pct * 0.95);
          spawnGoldBlockExplosion(fb.targetPos, fb.impactRadius, fb.pct, fb.scale);

          // 範圍內所有敵人＆Boss 承受蓄力倍率巨額傷害（初開 8 倍 / 大成 15 倍！）
          const r = fb.impactRadius;
          const hitAt = (pos, extraR) => Math.abs(pos.y - fb.targetPos.y) <= 3.6 && Math.hypot(pos.x - fb.targetPos.x, pos.z - fb.targetPos.z) <= r + extraR;
          mobs.forEach((m) => {
            if (m.alive && hitAt(m.pos, 1.0)) damageMob(m, fb.damage, true);
          });
          summonedCorpses.forEach((c) => {
            if (c.alive && hitAt(c.pos, 1.0)) damageSummonedCorpse(c, fb.damage, true);
          });
          if (boss && boss.alive && hitAt(boss.pos, 1.8)) damageBoss(fb.damage, true);
          if (corpseDaoist && corpseDaoist.alive && hitAt(corpseDaoist.pos, 1.5)) damageCorpseDaoist(fb.damage, true);
          if (bloodWolfKing && bloodWolfKing.alive && hitAt(bloodWolfKing.pos, 2.2)) damageBloodWolfKing(fb.damage, true);
          if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && hitAt(thousandFaces.pos, 1.6)) damageThousandFaces(fb.damage, true);
          if (poisonWidow && poisonWidow.alive && hitAt(poisonWidow.pos, 1.6)) damagePoisonWidow(fb.damage, true);
          if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && hitAt(ironPalmBoss.pos, 2.2)) damageIronPalmBoss(fb.damage, true);
          if (bloodWolfGod && bloodWolfGod.alive && hitAt(bloodWolfGod.pos, 2.2)) damageBloodWolfGod(fb.damage, true);
          if (giantTurtleBoss && giantTurtleBoss.alive && hitAt(giantTurtleBoss.pos, 4.4)) damageGiantTurtleBoss(fb.damage, true);
          if (waterKingBoss && waterKingBoss.alive && hitAt(waterKingBoss.pos, 2.6)) damageWaterKingBoss(fb.damage, true);
          if (zhaoWujiBoss && zhaoWujiBoss.alive && hitAt(zhaoWujiBoss.pos, 2.4)) damageZhaoWujiBoss(fb.damage, true);
          if (namelessSoulBoss && namelessSoulBoss.alive && hitAt(namelessSoulBoss.pos, 2.6)) damageNamelessSoulBoss(fb.damage, true);
          if (arrayElderBoss && arrayElderBoss.alive && hitAt(arrayElderBoss.pos, 2.6)) damageArrayElderBoss(fb.damage, true);
          elderClones.forEach((cl) => { if (cl.alive && hitAt(cl.pos, 2.0)) damageElderClone(cl, fb.damage, true); });
          ancientWaterSouls.forEach((as) => { if (as.alive && hitAt(as.pos, 1.3)) damageAncientWaterSoul(as, fb.damage, true); });
          summonedBloodWolves.forEach((sw) => { if (sw.alive && hitAt(sw.pos, 1.0)) damageSummonedBloodWolf(sw, fb.damage, true); });
          flyingGoldBlocks.splice(i, 1);
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // 邊境市集民眾（18 名百姓漫步在寬闊市集大街與商鋪前，開打時驚慌四處逃跑！）
  // --------------------------------------------------------------------------
  function initMarketCitizens() {
    const citizenSpots = [
      [-12, -482], [13, -484], [-16, -496], [16, -498], [-12, -510],
      [14, -512], [-18, -524], [18, -526], [-14, -540], [14, -542],
      [-16, -556], [16, -558], [-12, -570], [12, -572], [-8, -492],
      [9, -518], [-9, -548], [8, -564]
    ];
    citizenSpots.forEach(([cx, cz], idx) => {
      const md = window.Entities3D.createCitizenMesh(idx);
      const y = world.getHeightAt(cx, cz);
      md.root.position.set(cx, y, cz);
      scene.add(md.root);
      marketCitizens.push({
        meshData: md,
        home: new THREE.Vector3(cx, y, cz),
        pos: new THREE.Vector3(cx, y, cz),
        rotY: Math.random() * Math.PI * 2,
        target: new THREE.Vector3(cx, y, cz),
        wait: 1 + Math.random() * 2,
        fleeSide: cx < 0 ? -1 : 1,
        fleeZ: cz
      });
    });
  }

  function updateMarketCitizens(dt, elapsed) {
    // 玩家真正下山接近市集（<= 86m）時才啟動民眾，在黑風山頂絕不白跑 18 名市民繪製與碰撞！
    const nearMarket = Math.abs(player.pos.z - (-528)) <= 86;
    if (!nearMarket) {
      for (let i = 0; i < marketCitizens.length; i++) {
        if (marketCitizens[i].meshData.root.visible) marketCitizens[i].meshData.root.visible = false;
      }
      return;
    }
    const panicNow = Boolean(thousandFaces && thousandFaces.alive && thousandFaces.engaged);
    for (let i = 0; i < marketCitizens.length; i++) {
      const c = marketCitizens[i];
      if (!c.meshData.root.visible) c.meshData.root.visible = true;
      let moving = false;

      if (panicNow) {
        // 開打時旁邊的民眾驚慌逃往屋舍外圍巷弄與街角！
        const targetX = c.fleeSide * (32 + (i % 3) * 2.5);
        const targetZ = Math.max(-582, Math.min(-474, c.fleeZ + Math.sin(elapsed * 1.4 + i) * 18));
        const dx = targetX - c.pos.x;
        const dz = targetZ - c.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.9) {
          c.rotY = Math.atan2(dx, dz);
          c.pos.x += (dx / dist) * 6.8 * dt;
          c.pos.z += (dz / dist) * 6.8 * dt;
          moving = true;
        }
      } else {
        // 平時在繁華市集大街與商鋪前悠閒漫步
        const dx = c.target.x - c.pos.x;
        const dz = c.target.z - c.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.6) {
          c.rotY = Math.atan2(dx, dz);
          c.pos.x += (dx / dist) * 2.1 * dt;
          c.pos.z += (dz / dist) * 2.1 * dt;
          moving = true;
        } else {
          c.wait -= dt;
          if (c.wait <= 0) {
            c.target.set(
              Math.max(-34, Math.min(34, c.home.x + (Math.random() - 0.5) * 12)),
              0,
              Math.max(-580, Math.min(-476, c.home.z + (Math.random() - 0.5) * 12))
            );
            c.wait = 1.8 + Math.random() * 2.5;
          }
        }
      }

      if (moving) world.resolveCollision(c.pos, 0.55);
      c.pos.y = world.getHeightAt(c.pos.x, c.pos.z);
      c.meshData.root.position.copy(c.pos);
      c.meshData.root.rotation.y = c.rotY;
      window.Entities3D.animateCitizen(c.meshData, { moving, panicking: panicNow }, dt, elapsed);
    }
  }

  // --------------------------------------------------------------------------
  // 第四隻 Boss：黑市情報販・千面鬼（血量 11000，盤踞邊境市集）
  // 變身逃跑民眾偷襲 | 黑毒粉(15/s+緩速) | 雙重後撤跳 | 拔劍三連斬(80×3) | 消失0.3s背後刺穿
  // --------------------------------------------------------------------------
  function initThousandFaces() {
    const cfg = DATA.ENEMIES.boss_thousand_faces;
    const meshData = window.Entities3D.createThousandFacesMesh();
    const mx = world.MARKET_CENTER.x;
    const mz = world.MARKET_CENTER.z;
    const my = world.getHeightAt(mx, mz);
    meshData.root.position.set(mx, my, mz);
    scene.add(meshData.root);

    thousandFaces = {
      cfg,
      meshData,
      home: new THREE.Vector3(mx, my, mz),
      pos: new THREE.Vector3(mx, my, mz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      disguised: false,
      vanished: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.1,
      nextSkillIdx: 0,
      slashStage: 0,
      slashHitDealt: false,
      retreatHopsLeft: 0,
      retreatStart: new THREE.Vector3(mx, my, mz),
      retreatTarget: new THREE.Vector3(mx, my, mz),
      disguiseWaypoint: new THREE.Vector3(mx, my, mz),
      hitFlash: 0,
      rootedTimer: 0,
      slowTimer: 0,
      respawnTimer: 0
    };
  }

  function resetThousandFaces() {
    if (!thousandFaces) return;
    thousandFaces.alive = true;
    thousandFaces.hp = thousandFaces.maxHp;
    thousandFaces.pos.copy(thousandFaces.home);
    thousandFaces.rotY = 0;
    thousandFaces.engaged = false;
    thousandFaces.disguised = false;
    thousandFaces.vanished = false;
    thousandFaces.state = 'idle';
    thousandFaces.stateTimer = 0;
    thousandFaces.skillGapTimer = 1.1;
    thousandFaces.rootedTimer = 0;
    thousandFaces.slowTimer = 0;
    thousandFaces.meshData.root.visible = true;
    thousandFaces.meshData.root.position.copy(thousandFaces.home);
    updateBossHUD();
  }

  function damageThousandFaces(dmg, isCrit = false) {
    if (!thousandFaces || !thousandFaces.alive || thousandFaces.vanished) return;
    if (!thousandFaces.engaged) { thousandFaces.engaged = true; if (!thousandFaces.state || thousandFaces.state === 'idle') { thousandFaces.state = 'chase'; thousandFaces.skillGapTimer = 0.9; } }
    thousandFaces.hp -= dmg;
    thousandFaces.hitFlash = 0.14;
    AUDIO.hit(true);
    spawnSparkBurst(
      new THREE.Vector3(thousandFaces.pos.x, thousandFaces.pos.y + 1.5, thousandFaces.pos.z),
      isCrit ? 0xffd25a : 0xc25eff,
      isCrit ? 12 : 8,
      6.8
    );
    addFloatingText(
      new THREE.Vector3(thousandFaces.pos.x, thousandFaces.pos.y + 3.4, thousandFaces.pos.z),
      `${dmg}`,
      isCrit ? '#ffd859' : '#f3d9ff',
      isCrit ? 24 : 19
    );

    // 若玩家在千面鬼變身成逃跑民眾期間打中他，直接識破偽裝！
    if (thousandFaces.disguised) {
      thousandFaces.disguised = false;
      thousandFaces.state = 'recover';
      thousandFaces.stateTimer = 0;
      AUDIO.disguisePoof();
      spawnSparkBurst(thousandFaces.pos, 0xc25eff, 18, 8.5);
      showToast('👁️ 識破【千面鬼】的民眾偽裝，逼出真身！', 'gold');
    }

    if (thousandFaces.hp <= 0) {
      thousandFaces.hp = 0;
      thousandFaces.alive = false;
      thousandFaces.engaged = false;
      thousandFaces.disguised = false;
      thousandFaces.vanished = false;
      thousandFaces.meshData.root.visible = true;
      startGhostExecutionCutscene();
    }
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 千面鬼擊敗處決：吐露「百毒門」情報 -> 紅白一刀兩斷 -> 再破兩道枷鎖 -> 一擊打穿地板！
  // --------------------------------------------------------------------------
  function startGhostExecutionCutscene() {
    clearHeldInputs();
    closeModals();
    clearEnemyProjectilesAndPrisons();
    if (player.swordFlight) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
    }

    ghostExec.active = true;
    ghostExec.timer = 0;
    ghostExec.slashTriggered = false;
    thousandFaces.state = 'kneel';
    thousandFaces.pos.y = world.getHeightAt(thousandFaces.pos.x, thousandFaces.pos.z);

    const toP = new THREE.Vector3(player.pos.x - thousandFaces.pos.x, 0, player.pos.z - thousandFaces.pos.z);
    if (toP.lengthSq() < 0.01) toP.set(0, 0, 1);
    toP.normalize();
    thousandFaces.rotY = Math.atan2(toP.x, toP.z);

    ghostExec.playerStart.copy(player.pos);
    ghostExec.playerStrike.set(
      thousandFaces.pos.x + toP.x * 4.0,
      world.getHeightAt(thousandFaces.pos.x + toP.x * 4.0, thousandFaces.pos.z + toP.z * 4.0),
      thousandFaces.pos.z + toP.z * 4.0
    );
    ghostExec.playerEnd.set(
      thousandFaces.pos.x - toP.x * 4.8,
      world.getHeightAt(thousandFaces.pos.x - toP.x * 4.8, thousandFaces.pos.z - toP.z * 4.8),
      thousandFaces.pos.z - toP.z * 4.8
    );

    const cinema = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const sub = document.getElementById('cinema-subtitle');
    if (cinema) cinema.classList.remove('hidden');
    if (topBar) topBar.textContent = '✦ 黑 市 拷 問 ・ 百 毒 門 秘 辛 ✦';
    if (sub) sub.textContent = '千面鬼吐血跪地求饒：「別殺我！我說——當年屠盡青石鎮的黑霧毒粉，全都源自【百毒門】！！」';
    AUDIO.bossCharge(false);
  }

  function updateGhostExecutionCutscene(dt, elapsed) {
    ghostExec.timer += dt;
    const t = ghostExec.timer;
    const mdG = thousandFaces.meshData;
    const mdP = player.meshData;
    const rootEl = document.getElementById('game-root');
    const slashFx = document.getElementById('execution-slash-overlay');
    const sub = document.getElementById('cinema-subtitle');

    if (t < 2.2) {
      const p = Math.min(1, t / 1.2);
      player.pos.lerpVectors(ghostExec.playerStart, ghostExec.playerStrike, 1 - Math.pow(1 - p, 2));
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
      player.rotY = Math.atan2(thousandFaces.pos.x - player.pos.x, thousandFaces.pos.z - player.pos.z);

      mdG.root.position.copy(thousandFaces.pos);
      mdG.root.rotation.y = thousandFaces.rotY;
      window.Entities3D.animateThousandFaces(mdG, { state: 'kneel', moving: false, disguised: false, slashStage: 0, phasePct: 0, execPct: 0 }, dt, elapsed);

      mdP.root.position.copy(player.pos);
      mdP.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        mdP,
        { moving: p < 0.85, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: null },
        dt,
        elapsed
      );

      const sideX = Math.cos(thousandFaces.rotY);
      const sideZ = -Math.sin(thousandFaces.rotY);
      const camPos = new THREE.Vector3(
        thousandFaces.pos.x + sideX * 7.2 + Math.sin(thousandFaces.rotY) * 2.0,
        thousandFaces.pos.y + 2.4,
        thousandFaces.pos.z + sideZ * 7.2 + Math.cos(thousandFaces.rotY) * 2.0
      );
      camera.position.lerp(camPos, Math.min(1, dt * 6));
      camera.lookAt(thousandFaces.pos.x, thousandFaces.pos.y + 1.35, thousandFaces.pos.z);
    } else if (t < 3.45) {
      // 情報問出——玩家冷酷一刀兩斷！
      if (!ghostExec.slashTriggered) {
        ghostExec.slashTriggered = true;
        if (rootEl) rootEl.classList.add('red-white-impact');
        if (slashFx) {
          slashFx.classList.remove('hidden');
          slashFx.classList.remove('trigger');
          void slashFx.offsetWidth;
          slashFx.classList.add('trigger');
        }
        if (sub) sub.textContent = '「百毒門……多謝你的情報，現在可以上路了。」——一刀兩斷！';
        AUDIO.executionSlash();
        camCtrl.shakeIntensity = 1.05;
        spawnRingVfx(thousandFaces.pos, 0.8, 12.5, 0xff2238, 0.85, 1.1);
        spawnSparkBurst(new THREE.Vector3(thousandFaces.pos.x, thousandFaces.pos.y + 1.2, thousandFaces.pos.z), 0xff2b38, 34, 11);
      }

      const sp = Math.min(1, (t - 2.2) / 1.15);
      const dashP = Math.min(1, (t - 2.2) / 0.16);
      player.pos.lerpVectors(ghostExec.playerStrike, ghostExec.playerEnd, dashP);
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
      mdP.root.position.copy(player.pos);
      mdP.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        mdP,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: 'slash' },
        dt,
        elapsed
      );
      window.Entities3D.animateThousandFaces(mdG, { state: 'split', moving: false, disguised: false, slashStage: 0, phasePct: 0, execPct: sp }, dt, elapsed);

      const sideX = Math.cos(thousandFaces.rotY);
      const sideZ = -Math.sin(thousandFaces.rotY);
      const camPos = new THREE.Vector3(
        thousandFaces.pos.x + sideX * (8.5 + sp * 3.2),
        thousandFaces.pos.y + 2.9 + sp * 0.8,
        thousandFaces.pos.z + sideZ * (8.5 + sp * 3.2)
      );
      camera.position.lerp(camPos, Math.min(1, dt * 8));
      camera.lookAt(thousandFaces.pos.x, thousandFaces.pos.y + 1.25, thousandFaces.pos.z);
    } else {
      ghostExec.active = false;
      if (rootEl) rootEl.classList.remove('red-white-impact');
      if (slashFx) slashFx.classList.add('hidden');
      mdG.root.visible = false;
      thousandFaces.respawnTimer = 40;
      state.hasBaidumenIntel = true;

      const finishChain = (brokeShackles) => {
        if (!state.marketFloorBroken) {
          startFloorSmashCutscene(() => onThousandFacesDefeated(brokeShackles));
        } else {
          const cinema = document.getElementById('cinema-overlay');
          const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
          if (cinema) cinema.classList.add('hidden');
          if (topBar) topBar.textContent = '✦ 決 殺 處 決 ✦';
          onThousandFacesDefeated(brokeShackles);
        }
      };

      if (!state.ghostShacklesBroken) {
        startShackleBreakCutscene('ghost_double', () => finishChain(true));
      } else {
        finishChain(false);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 擊敗千面鬼後過場：一擊打穿市集地板，開啟地板底下的「地下黑市地宮」！
  // --------------------------------------------------------------------------
  function startFloorSmashCutscene(onDone) {
    clearHeldInputs();
    closeModals();
    floorSmashAnim.active = true;
    floorSmashAnim.timer = 0;
    floorSmashAnim.smashed = false;
    floorSmashAnim.startPos.copy(player.pos);
    floorSmashAnim.targetPos.set(0, world.getHeightAt(0, -582), -582);
    floorSmashAnim.onComplete = onDone || null;

    const cinema = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const sub = document.getElementById('cinema-subtitle');
    if (cinema) cinema.classList.remove('hidden');
    if (topBar) topBar.textContent = '✦ 震 碎 地 層 ・ 潛 入 地 下 黑 市 ✦';
    if (sub) sub.textContent = '你察覺市集石板之下藏著陰冷妖氣——凌空躍起，匯聚金光重拳轟向地面！';
    AUDIO.dash();
  }

  function updateFloorSmashCutscene(dt, elapsed) {
    floorSmashAnim.timer += dt;
    const t = floorSmashAnim.timer;
    const sub = document.getElementById('cinema-subtitle');

    if (t < 0.85) {
      const p = Math.min(1, t / 0.82);
      player.pos.lerpVectors(floorSmashAnim.startPos, floorSmashAnim.targetPos, p);
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z) + Math.sin(p * Math.PI) * 6.5;
      player.rotY = Math.PI;
      player.meshData.root.position.copy(player.pos);
      player.meshData.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        player.meshData,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0.3, swordFlight: false, flipTimer: 0, execPose: null },
        dt,
        elapsed
      );
      camera.position.lerp(new THREE.Vector3(8.5, player.pos.y + 4.5, -574), Math.min(1, dt * 7));
      camera.lookAt(0, 4.0, -588);
    } else if (t < 2.4) {
      if (!floorSmashAnim.smashed) {
        floorSmashAnim.smashed = true;
        state.marketFloorBroken = true;
        if (world && world.setMarketFloorBroken) world.setMarketFloorBroken(true);
        markUnsaved();
        AUDIO.floorSmash();
        camCtrl.shakeIntensity = 1.4;
        const impactPos = new THREE.Vector3(0, 4.1, -588);
        spawnRingVfx(impactPos, 1.0, 16.0, 0xffd25c, 0.9, 0.25);
        spawnRingVfx(impactPos, 0.6, 12.0, 0xc25eff, 0.78, 0.45);
        spawnSparkBurst(impactPos, 0x8a827d, 40, 14);
        spawnSparkBurst(impactPos, 0xc25eff, 24, 11);
        if (sub) sub.textContent = '轟隆隆——！！市集石板應聲塌裂，地板底下赫然露出一條直通【地下黑市地宮】的幽暗密道！';
      }
      player.pos.copy(floorSmashAnim.targetPos);
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z);
      player.meshData.root.position.copy(player.pos);
      window.Entities3D.animatePlayer(
        player.meshData,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: 'slash' },
        dt,
        elapsed
      );
      const sp = Math.min(1, (t - 0.85) / 1.5);
      const camPos = new THREE.Vector3(6 * (1 - sp), 10.5 - sp * 2.5, -576 - sp * 8);
      if (camCtrl.shakeIntensity > 0.01) {
        camPos.x += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.2;
        camPos.y += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.2;
        camCtrl.shakeIntensity = Math.max(0, camCtrl.shakeIntensity - dt * 1.8);
      }
      camera.position.lerp(camPos, Math.min(1, dt * 6));
      camera.lookAt(0, -4.5, -612);
    } else {
      floorSmashAnim.active = false;
      const cinema = document.getElementById('cinema-overlay');
      const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
      if (cinema) cinema.classList.add('hidden');
      if (topBar) topBar.textContent = '✦ 決 殺 處 決 ✦';
      showToast('🕳️ 已打穿市集地板！順著前方塌陷石梯即可進入地板底下的【地下黑市地宮】！', 'gold');
      const cb = floorSmashAnim.onComplete;
      floorSmashAnim.onComplete = null;
      if (typeof cb === 'function') cb();
    }
  }

  function onThousandFacesDefeated(justBrokeShackles = false) {
    state.thousandFacesDefeated = (state.thousandFacesDefeated || 0) + 1;
    AUDIO.bossVictory();
    gainExp(thousandFaces.cfg.exp, thousandFaces.cfg.name);
    gainSpiritStones(500, thousandFaces.pos);
    const drop = DATA.rollBossDrop();
    spawnLootOrb(thousandFaces.pos, drop);
    const r = DATA.RARITIES[drop.rarity];
    markUnsaved();

    if (justBrokeShackles) {
      showToast(
        '⛓️ 連破兩道枷鎖（共 7 道 · 全屬性 +140%）！【金・鐵陣】達大成（最多關 3 個、5 秒）並獲得【黑毒粉】（按 K 裝備）！',
        'gold'
      );
      showToast(`📜 情報更新：黑霧毒粉源自【百毒門】！掉落【${r.name}】${drop.name}！`, 'loot');
      openBossRewardsModal({
        kicker: '⛓️ 連破兩道枷鎖（共 7 道 · 全屬性 +140%）',
        title: '擊敗【千面鬼】獲得新能力！',
        subtitle: '逼問出「百毒門」情報並一刀兩斷，市集地板已轟穿直通地下黑市！',
        rewards: [
          {
            abilityId: 'black_poison_powder',
            icon: '☠️',
            name: '黑毒粉',
            badge: '✨ 新獲得能力',
            desc: '消耗 70 能量在身周灑出大片黑霧，使範圍內敵人每秒持續扣血 25 並陷入緩速（冷卻 12 秒 · 快捷鍵 X / 槽位 1~5）！'
          },
          {
            abilityId: 'metal_iron_prison',
            icon: '⛓️',
            name: '金・鐵陣 → 大成（3 目標 / 5 秒）',
            badge: '⬆️ 能力大成進階',
            isUpgrade: true,
            desc: '鐵陣晉升大成，一次最多同時困住 3 名敵人，禁錮時間大幅延長至 5 秒（快捷鍵 V / 槽位 1~5）！'
          }
        ],
        footerHtml: `同時掉落戰利品：<strong style="color:${r.color}">【${r.name}】${drop.name}</strong>，並已解開通往<strong>【地下黑市】</strong>的入口！`
      });
    } else {
      showToast(`⚔️ 再次斬殺【千面鬼】！掉落【${r.name}】${drop.name}！`, 'gold');
    }
    updateHUD();
  }

  function updateThousandFaces(dt, elapsed) {
    if (!thousandFaces) return;
    if (!thousandFaces.alive) {
      thousandFaces.respawnTimer -= dt;
      if (thousandFaces.respawnTimer <= 0) {
        resetThousandFaces();
      }
      return;
    }

    const md = thousandFaces.meshData;
    if (thousandFaces.rootedTimer > 0) thousandFaces.rootedTimer = Math.max(0, thousandFaces.rootedTimer - dt);
    if (thousandFaces.slowTimer > 0) thousandFaces.slowTimer = Math.max(0, thousandFaces.slowTimer - dt);
    if (thousandFaces.hitFlash > 0) {
      thousandFaces.hitFlash -= dt;
      md.flashMaterials.forEach((mat) => mat.emissive.setHex(thousandFaces.hitFlash > 0 ? 0x9922bb : 0x000000));
    }

    const dxP = player.pos.x - thousandFaces.pos.x;
    const dzP = player.pos.z - thousandFaces.pos.z;
    const distP = Math.hypot(dxP, dzP);
    const inMarket = player.pos.z <= -460 && player.pos.z >= -594;

    if (!thousandFaces.engaged) {
      window.Entities3D.animateThousandFaces(
        md,
        { state: 'idle', moving: false, disguised: false, slashStage: 0, phasePct: 0, execPct: 0 },
        dt,
        elapsed
      );
      if (!player.dead && inMarket && distP <= thousandFaces.cfg.aggroRange) {
        thousandFaces.engaged = true;
        thousandFaces.state = 'chase';
        thousandFaces.skillGapTimer = 1.0;
        AUDIO.disguisePoof();
        showToast('🎭 遭遇地下黑市 Boss【黑市情報販・千面鬼】（11000 血）！市集民眾驚慌四散逃跑！', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || !inMarket || distP > thousandFaces.cfg.leashRange) {
      resetThousandFaces();
      return;
    }

    const rooted = thousandFaces.rootedTimer > 0;
    const speedMult = thousandFaces.slowTimer > 0 ? 0.55 : 1.0;
    const prioZ = findPriorityZombieTarget(thousandFaces.pos, 58, (z) => z.pos.z <= -460 && z.pos.z >= -594);
    const targetPos = prioZ ? prioZ.pos : player.pos;
    const tdx = targetPos.x - thousandFaces.pos.x;
    const tdz = targetPos.z - thousandFaces.pos.z;
    const tDist = Math.hypot(tdx, tdz);

    const skills = thousandFaces.cfg.skills;
    let moving = false;
    let animState = 'idle';
    let phasePct = 0;

    if (thousandFaces.state === 'chase') {
      thousandFaces.rotY = Math.atan2(tdx, tdz);
      if (!rooted && tDist > 3.8) {
        const inv = 1 / Math.max(0.001, tDist);
        thousandFaces.pos.x += tdx * inv * thousandFaces.cfg.moveSpeed * speedMult * dt;
        thousandFaces.pos.z += tdz * inv * thousandFaces.cfg.moveSpeed * speedMult * dt;
        moving = true;
      }

      thousandFaces.skillGapTimer -= dt;
      if (thousandFaces.skillGapTimer <= 0) {
        const cycle = ['triple_slash', 'black_poison', 'double_retreat', 'vanish', 'disguise'];
        const pick = cycle[thousandFaces.nextSkillIdx % cycle.length];

        if (pick === 'triple_slash' && tDist <= 7.8) {
          thousandFaces.nextSkillIdx += 1;
          thousandFaces.state = 'triple_slash';
          thousandFaces.stateTimer = 0;
          thousandFaces.slashStage = 1;
          thousandFaces.slashHitDealt = false;
          showToast('⚔️ 千面鬼拔劍出鞘——小心【拔劍・三連斬】（每劍 80 傷害）！', 'warn');
        } else if (pick === 'black_poison') {
          thousandFaces.nextSkillIdx += 1;
          thousandFaces.state = 'charge_poison';
          thousandFaces.stateTimer = 0;
          showToast('☠️ 千面鬼拿出黑毒粉冷笑：「這就是當初屠村的粉啊！」', 'warn');
          addFloatingText(new THREE.Vector3(thousandFaces.pos.x, thousandFaces.pos.y + 3.6, thousandFaces.pos.z), '這就是當初屠村的粉啊！', '#d46eff', 18);
        } else if (pick === 'double_retreat' && !rooted) {
          thousandFaces.nextSkillIdx += 1;
          thousandFaces.state = 'double_retreat';
          thousandFaces.stateTimer = 0;
          thousandFaces.retreatHopsLeft = skills.doubleRetreat.hops; // 連續後撤跳兩次！
          const away = new THREE.Vector3(thousandFaces.pos.x - targetPos.x, 0, thousandFaces.pos.z - targetPos.z);
          if (away.lengthSq() < 0.01) away.set(0, 0, -1);
          away.normalize();
          thousandFaces.retreatStart.copy(thousandFaces.pos);
          thousandFaces.retreatTarget.set(
            Math.max(-34, Math.min(34, thousandFaces.pos.x + away.x * skills.doubleRetreat.hopDistance)),
            4.0,
            Math.max(-582, Math.min(-476, thousandFaces.pos.z + away.z * skills.doubleRetreat.hopDistance))
          );
          AUDIO.dash();
          showToast('💨 千面鬼身法詭譎，連續【後撤跳兩次】！', 'info');
        } else if (pick === 'vanish' && !rooted) {
          thousandFaces.nextSkillIdx += 1;
          thousandFaces.state = 'vanished';
          thousandFaces.stateTimer = 0;
          thousandFaces.vanished = true;
          thousandFaces.blinkFromPos = thousandFaces.pos.clone();
          md.root.visible = false;
          AUDIO.disguisePoof();
          if (bossSfx) bossSfx.playBlink(getBossSfxPan(thousandFaces.pos));
          spawnSparkBurst(thousandFaces.pos, 0x7b2cbf, 18, 7.5);
          showToast('👻 千面鬼憑空【消失】了！提防背後突襲！', 'warn');
        } else if (pick === 'disguise' && !rooted) {
          thousandFaces.nextSkillIdx += 1;
          thousandFaces.state = 'disguised';
          thousandFaces.stateTimer = 0;
          thousandFaces.disguised = true;
          AUDIO.disguisePoof();
          spawnSparkBurst(thousandFaces.pos, 0xd46eff, 18, 7.5);
          if (bossVfx || bossSfx) {
            const pan = getBossSfxPan(thousandFaces.pos);
            if (bossVfx) bossVfx.spawnDisguise3D(thousandFaces.pos, { color: 0xa855f7, coreColor: 0xfef08a });
            if (bossSfx) bossSfx.playDisguise(pan);
          }
          // 瞬移混入逃跑民眾的側翼
          const side = Math.random() < 0.5 ? -1 : 1;
          thousandFaces.pos.x = Math.max(-34, Math.min(34, targetPos.x + side * (11 + Math.random() * 5)));
          thousandFaces.pos.z = Math.max(-582, Math.min(-476, targetPos.z + (Math.random() - 0.5) * 16));
          thousandFaces.disguiseWaypoint.set(
            Math.max(-34, Math.min(34, thousandFaces.pos.x - side * 14)),
            4.0,
            Math.max(-582, Math.min(-476, thousandFaces.pos.z + (Math.random() - 0.5) * 12))
          );
          showToast('🎭 千面鬼施展【變身】，混進了逃跑中的市集民眾伺機偷襲！', 'warn');
        } else if (tDist <= 7.8) {
          thousandFaces.nextSkillIdx += 1;
          thousandFaces.state = 'triple_slash';
          thousandFaces.stateTimer = 0;
          thousandFaces.slashStage = 1;
          thousandFaces.slashHitDealt = false;
        }
      }
    } else if (thousandFaces.state === 'charge_poison') {
      animState = 'poison';
      thousandFaces.stateTimer += dt;
      thousandFaces.rotY = Math.atan2(tdx, tdz);
      if (thousandFaces.stateTimer >= skills.blackPoisonPowder.chargeTime) {
        spawnBlackMistCloud(
          thousandFaces.pos,
          'boss',
          skills.blackPoisonPowder.radius,
          skills.blackPoisonPowder.duration,
          skills.blackPoisonPowder.dps
        );
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(thousandFaces.pos);
          if (bossVfx) bossVfx.spawnPoisonField3D(thousandFaces.pos, { radius: skills.blackPoisonPowder.radius * 0.88, duration: 3.4, color: 0x7e22ce, coreColor: 0xe879f9, darkColor: 0x130722 });
          if (bossSfx) bossSfx.playBlackMist(pan);
        }
        thousandFaces.state = 'recover';
        thousandFaces.stateTimer = 0;
      }
    } else if (thousandFaces.state === 'triple_slash') {
      // 拔劍三連斬：每劍 80 傷害！
      animState = 'triple_slash';
      const dur = skills.swordTripleSlash.windup;
      thousandFaces.stateTimer += dt;
      phasePct = Math.min(1, thousandFaces.stateTimer / dur);
      thousandFaces.rotY = Math.atan2(tdx, tdz);

      if (!rooted && phasePct < 0.45 && tDist > 2.3) {
        const inv = 1 / Math.max(0.001, tDist);
        thousandFaces.pos.x += tdx * inv * 10.5 * speedMult * dt;
        thousandFaces.pos.z += tdz * inv * 10.5 * speedMult * dt;
      }

      if (!thousandFaces.slashHitDealt && phasePct >= 0.45) {
        thousandFaces.slashHitDealt = true;
        AUDIO.swordSwing(thousandFaces.slashStage);
        spawnClawMarkVfx(thousandFaces.pos, thousandFaces.rotY, 1.35, 0xc25eff);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(thousandFaces.pos);
          if (bossVfx) bossVfx.spawnSlash3D(thousandFaces.pos, thousandFaces.rotY, { radius: 4.8, clockwise: thousandFaces.slashStage % 2 === 1, color: 0xa855f7, coreColor: 0xf5d0fe });
          if (bossSfx) bossSfx.playGhostSlash(Math.max(0, thousandFaces.slashStage - 1), 1.1, pan);
        }

        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - thousandFaces.pos.x, z.pos.z - thousandFaces.pos.z) <= skills.swordTripleSlash.reach) {
            damageAllyZombie(z, skills.swordTripleSlash.damage, `千面鬼・三連斬(${thousandFaces.slashStage})`);
          }
        }
        if (distP <= skills.swordTripleSlash.reach && Math.abs(player.pos.y - thousandFaces.pos.y) <= 3.2) {
          damagePlayer(skills.swordTripleSlash.damage, `千面鬼・拔劍三連斬`);
        }
      }

      if (thousandFaces.stateTimer >= dur) {
        if (thousandFaces.slashStage < 3) {
          thousandFaces.slashStage += 1;
          thousandFaces.stateTimer = 0;
          thousandFaces.slashHitDealt = false;
        } else {
          thousandFaces.slashStage = 0;
          thousandFaces.state = 'recover';
          thousandFaces.stateTimer = 0;
        }
      }
    } else if (thousandFaces.state === 'double_retreat') {
      animState = 'retreat';
      const hopDur = skills.doubleRetreat.hopDuration;
      thousandFaces.stateTimer += dt;
      phasePct = Math.min(1, thousandFaces.stateTimer / hopDur);
      thousandFaces.pos.x = thousandFaces.retreatStart.x + (thousandFaces.retreatTarget.x - thousandFaces.retreatStart.x) * phasePct;
      thousandFaces.pos.z = thousandFaces.retreatStart.z + (thousandFaces.retreatTarget.z - thousandFaces.retreatStart.z) * phasePct;
      thousandFaces.pos.y = world.getHeightAt(thousandFaces.pos.x, thousandFaces.pos.z) + Math.sin(phasePct * Math.PI) * 3.8;

      if (thousandFaces.stateTimer >= hopDur) {
        thousandFaces.pos.copy(thousandFaces.retreatTarget);
        thousandFaces.pos.y = world.getHeightAt(thousandFaces.pos.x, thousandFaces.pos.z);
        spawnRingVfx(thousandFaces.pos, 0.4, 2.8, 0xc25eff, 0.28, 0.15);
        thousandFaces.retreatHopsLeft -= 1;

        if (thousandFaces.retreatHopsLeft > 0 && !rooted) {
          // 緊接著發動第二次後撤跳！
          const away = new THREE.Vector3(thousandFaces.pos.x - targetPos.x, 0, thousandFaces.pos.z - targetPos.z);
          if (away.lengthSq() < 0.01) away.set(0, 0, -1);
          away.normalize();
          thousandFaces.retreatStart.copy(thousandFaces.pos);
          thousandFaces.retreatTarget.set(
            Math.max(-34, Math.min(34, thousandFaces.pos.x + away.x * skills.doubleRetreat.hopDistance)),
            4.0,
            Math.max(-582, Math.min(-476, thousandFaces.pos.z + away.z * skills.doubleRetreat.hopDistance))
          );
          thousandFaces.stateTimer = 0;
          AUDIO.dash();
        } else {
          thousandFaces.state = 'recover';
          thousandFaces.stateTimer = 0;
        }
      }
    } else if (thousandFaces.state === 'vanished') {
      // 完全消失幾秒後，突然出現在目標背後，0.3 秒後刺穿玩家！
      thousandFaces.stateTimer += dt;
      if (thousandFaces.stateTimer >= skills.vanishPierce.vanishDuration) {
        thousandFaces.vanished = false;
        md.root.visible = true;
        const tRot = prioZ ? prioZ.rotY : player.rotY;
        thousandFaces.pos.x = Math.max(-34, Math.min(34, targetPos.x - Math.sin(tRot) * 2.5));
        thousandFaces.pos.z = Math.max(-582, Math.min(-476, targetPos.z - Math.cos(tRot) * 2.5));
        thousandFaces.pos.y = world.getHeightAt(thousandFaces.pos.x, thousandFaces.pos.z);
        thousandFaces.rotY = Math.atan2(targetPos.x - thousandFaces.pos.x, targetPos.z - thousandFaces.pos.z);
        thousandFaces.state = 'vanish_appear';
        thousandFaces.stateTimer = 0;
        AUDIO.wolfBlink();
        spawnRingVfx(thousandFaces.pos, 0.5, 4.2, 0xff2244, 0.3, 0.2);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(thousandFaces.pos);
          if (bossVfx) bossVfx.spawnBlink3D(thousandFaces.blinkFromPos || thousandFaces.pos, thousandFaces.pos, { color: 0xa855f7, coreColor: 0xe879f9 });
          if (bossSfx) bossSfx.playBlink(pan);
        }
        showToast('⚠️ 千面鬼現身於你背後——0.3 秒後刺穿突襲！', 'warn');
      }
      updateBossHUD();
      return;
    } else if (thousandFaces.state === 'vanish_appear') {
      animState = 'vanish_appear';
      thousandFaces.stateTimer += dt;
      thousandFaces.rotY = Math.atan2(tdx, tdz);
      if (thousandFaces.stateTimer >= skills.vanishPierce.delayAfterAppear) {
        AUDIO.pierceStrike();
        spawnClawMarkVfx(thousandFaces.pos, thousandFaces.rotY, 1.5, 0xff2255);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(thousandFaces.pos);
          if (bossVfx) bossVfx.spawnWindThrust3D(thousandFaces.pos, thousandFaces.rotY, { length: 7.5, color: 0xc026d3, coreColor: 0xf5d0fe });
          if (bossSfx) bossSfx.playGhostSlash(2, 1.3, pan);
        }
        spawnSparkBurst(new THREE.Vector3(thousandFaces.pos.x, thousandFaces.pos.y + 1.4, thousandFaces.pos.z), 0xff2b55, 16, 9);

        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - thousandFaces.pos.x, z.pos.z - thousandFaces.pos.z) <= skills.vanishPierce.reach) {
            damageAllyZombie(z, skills.vanishPierce.damage, '千面鬼・背後穿刺');
          }
        }
        if (distP <= skills.vanishPierce.reach && Math.abs(player.pos.y - thousandFaces.pos.y) <= 3.2) {
          damagePlayer(skills.vanishPierce.damage, '千面鬼・背後穿刺');
        }
        thousandFaces.state = 'recover';
        thousandFaces.stateTimer = 0;
      }
    } else if (thousandFaces.state === 'disguised') {
      // 偽裝成逃跑中的民眾：先裝作抱頭奔逃 1.8s，接著偷偷繞近偷襲！
      thousandFaces.stateTimer += dt;
      const ambushPhase = thousandFaces.stateTimer >= 1.75;
      const moveTarget = ambushPhase ? targetPos : thousandFaces.disguiseWaypoint;
      const mdx = moveTarget.x - thousandFaces.pos.x;
      const mdz = moveTarget.z - thousandFaces.pos.z;
      const mDist = Math.hypot(mdx, mdz);
      if (!rooted && mDist > 1.2) {
        thousandFaces.rotY = Math.atan2(mdx, mdz);
        const spd = (ambushPhase ? 9.2 : 6.6) * speedMult;
        thousandFaces.pos.x += (mdx / mDist) * spd * dt;
        thousandFaces.pos.z += (mdz / mDist) * spd * dt;
        moving = true;
      }

      if ((ambushPhase && tDist <= skills.disguise.reach) || thousandFaces.stateTimer >= skills.disguise.duration) {
        // 現出真身發動偷襲！
        thousandFaces.disguised = false;
        AUDIO.pierceStrike();
        spawnSparkBurst(thousandFaces.pos, 0xc25eff, 18, 8);
        spawnClawMarkVfx(thousandFaces.pos, thousandFaces.rotY, 1.4, 0xd46eff);
        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - thousandFaces.pos.x, z.pos.z - thousandFaces.pos.z) <= skills.disguise.reach + 0.8) {
            damageAllyZombie(z, skills.disguise.ambushDamage, '千面鬼・偽裝偷襲');
          }
        }
        if (distP <= skills.disguise.reach + 0.8 && Math.abs(player.pos.y - thousandFaces.pos.y) <= 3.2) {
          damagePlayer(skills.disguise.ambushDamage, '千面鬼・偽裝偷襲');
        }
        thousandFaces.state = 'recover';
        thousandFaces.stateTimer = 0;
      }
    } else if (thousandFaces.state === 'recover') {
      thousandFaces.stateTimer += dt;
      if (thousandFaces.stateTimer >= 0.85) {
        thousandFaces.state = 'chase';
        thousandFaces.skillGapTimer = 0.9;
      }
    }

    thousandFaces.pos.x = Math.max(-36, Math.min(36, thousandFaces.pos.x));
    thousandFaces.pos.z = Math.max(-584, Math.min(-474, thousandFaces.pos.z));
    if (thousandFaces.state !== 'double_retreat') {
      world.resolveCollision(thousandFaces.pos, 0.9);
      thousandFaces.pos.y = world.getHeightAt(thousandFaces.pos.x, thousandFaces.pos.z);
    }

    md.root.position.copy(thousandFaces.pos);
    md.root.rotation.y = thousandFaces.rotY;
    window.Entities3D.animateThousandFaces(
      md,
      { state: animState, moving, disguised: thousandFaces.disguised, slashStage: thousandFaces.slashStage, phasePct, execPct: 0 },
      dt,
      elapsed
    );
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 第五隻 Boss：【區域守關】百毒門外門執事・毒寡婦（13500 血 · 地下黑市深處百毒壇）
  // 技能：飛毒(射落御劍) / 毒風(未衝刺閃躲每秒-30) / 10小飛刀(30傷+5持續) / 雙倍黑霧(20m) / 瞬身0.3秒黑氣(150) / 後撤跳 / 組合拳(80/拳)
  // --------------------------------------------------------------------------
  function initPoisonWidow() {
    const cfg = DATA.ENEMIES.boss_poison_widow;
    const meshData = window.Entities3D.createPoisonWidowMesh();
    const hx = 0;
    const hz = -772;
    const hy = world.getHeightAt(hx, hz);
    meshData.root.position.set(hx, hy, hz);
    scene.add(meshData.root);

    poisonWidow = {
      cfg,
      meshData,
      home: new THREE.Vector3(hx, hy, hz),
      pos: new THREE.Vector3(hx, hy, hz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.0,
      lastSkill: '',
      flyVenomCd: 0,
      hitsTakenSinceRetreat: 0,
      punchStage: 0,
      punchHitDone: false,
      windDodged: false,
      windHitDone: false,
      daggersLaunched: false,
      retreatStart: new THREE.Vector3(hx, hy, hz),
      retreatTarget: new THREE.Vector3(hx, hy, hz),
      rootedTimer: 0,
      slowTimer: 0,
      hitFlash: 0,
      respawnTimer: 0
    };
  }

  function resetPoisonWidow() {
    if (!poisonWidow) return;
    poisonWidow.alive = true;
    poisonWidow.hp = poisonWidow.maxHp;
    poisonWidow.pos.copy(poisonWidow.home);
    poisonWidow.rotY = 0;
    poisonWidow.engaged = false;
    poisonWidow.state = 'idle';
    poisonWidow.stateTimer = 0;
    poisonWidow.skillGapTimer = 1.0;
    poisonWidow.lastSkill = '';
    poisonWidow.flyVenomCd = 0;
    poisonWidow.hitsTakenSinceRetreat = 0;
    poisonWidow.punchStage = 0;
    poisonWidow.windDodged = false;
    poisonWidow.windHitDone = false;
    poisonWidow.daggersLaunched = false;
    poisonWidow.rootedTimer = 0;
    poisonWidow.slowTimer = 0;
    poisonWidow.meshData.root.visible = true;
    poisonWidow.meshData.root.position.copy(poisonWidow.home);
    updateBossHUD();
  }

  function spawnFlyingVenomProjectile(fromPos, targetPos, speed, damage) {
    AUDIO.flyingVenomShot();
    const grp = new THREE.Group();
    const spearMat = new THREE.MeshBasicMaterial({ color: 0x35ff8a });
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.85, 6), spearMat);
    core.rotation.x = Math.PI / 2;
    grp.add(core);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.06, 6, 14),
      new THREE.MeshBasicMaterial({ color: 0xb54cff, transparent: true, opacity: 0.85 })
    );
    halo.position.z = -0.3;
    grp.add(halo);

    const start = new THREE.Vector3(fromPos.x, fromPos.y + 1.9, fromPos.z);
    const aim = new THREE.Vector3(targetPos.x, targetPos.y + 1.2, targetPos.z);
    const dir = aim.clone().sub(start).normalize();
    grp.position.copy(start);
    grp.lookAt(aim);
    scene.add(grp);

    enemyProjectiles.push({
      kind: 'flying_venom',
      label: '毒寡婦・飛毒',
      mesh: grp,
      pos: start,
      dir,
      speed,
      damage,
      life: 2.2,
      hitPlayer: false,
      hitZombies: new Set()
    });
  }

  function spawnPoisonDaggerVolley(fromPos, aimRotY, skillsCfg) {
    AUDIO.daggerVolley();
    const count = skillsCfg.count; // 10 把飛刀
    const spreadTotal = 0.92; // ~53 度扇面齊射
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0x38ff8c });
    const hiltMat = new THREE.MeshBasicMaterial({ color: 0xb94eff });

    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? i / (count - 1) - 0.5 : 0;
      const yaw = aimRotY + frac * spreadTotal;
      const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).normalize();

      const grp = new THREE.Group();
      const dagger = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.05, 4), bladeMat);
      dagger.rotation.x = Math.PI / 2;
      grp.add(dagger);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.08), hiltMat);
      guard.position.z = -0.36;
      grp.add(guard);

      const start = new THREE.Vector3(fromPos.x + dir.x * 1.1, fromPos.y + 1.45, fromPos.z + dir.z * 1.1);
      grp.position.copy(start);
      grp.rotation.y = yaw;
      scene.add(grp);

      enemyProjectiles.push({
        kind: 'poison_dagger',
        label: '毒寡婦・小飛刀',
        mesh: grp,
        pos: start,
        dir,
        speed: skillsCfg.speed,
        damage: skillsCfg.damage,     // 30 直接傷害
        dotDps: skillsCfg.dotDps,     // 5 持續傷害/秒
        dotDuration: skillsCfg.dotDuration,
        life: 1.8,
        hitPlayer: false,
        hitZombies: new Set()
      });
    }
  }

  function spawnDarkQiBlastVfx(originPos, rotY, reach) {
    AUDIO.darkQiBlast();
    const dir = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).normalize();
    const grp = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 1.45, reach, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x1e0730, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.rotation.x = Math.PI / 2;
    beam.position.z = reach * 0.5;
    grp.add(beam);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.72, reach * 0.96, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xbb3eff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    core.rotation.x = Math.PI / 2;
    core.position.z = reach * 0.5;
    grp.add(core);

    grp.position.set(originPos.x, originPos.y + 1.35, originPos.z);
    grp.rotation.y = rotY;
    scene.add(grp);
    vfxList.push({
      mesh: grp,
      life: 0.42,
      maxLife: 0.42,
      onUpdate: (dt, t) => {
        const sc = 1 + t * 0.6;
        grp.scale.set(sc, sc, 1);
        beam.material.opacity = 0.88 * (1 - t);
        core.material.opacity = 0.9 * (1 - t);
      }
    });
    spawnRingVfx(originPos.clone().addScaledVector(dir, 2.2), 0.7, 6.2, 0x9c2eff, 0.5, 1.2);
    spawnSparkBurst(new THREE.Vector3(originPos.x + dir.x * 2.5, originPos.y + 1.35, originPos.z + dir.z * 2.5), 0x35ff8a, 24, 12);
  }

  function spawnPoisonWindVfx(centerPos, radius) {
    AUDIO.poisonWindHowl();
    spawnRingVfx(centerPos, 1.5, radius, 0x2cff82, 0.78, 1.2);
    spawnRingVfx(centerPos, 1.0, radius * 0.85, 0xa84dff, 0.72, 2.1);
    spawnRingVfx(centerPos, 0.8, radius * 0.65, 0x2cff82, 0.65, 0.4);
    spawnSparkBurst(new THREE.Vector3(centerPos.x, centerPos.y + 1.8, centerPos.z), 0x38ff8c, 34, 18);
  }

  function damagePoisonWidow(dmg, isCrit = false) {
    if (!poisonWidow || !poisonWidow.alive) return;
    if (!poisonWidow.engaged) { poisonWidow.engaged = true; if (!poisonWidow.state || poisonWidow.state === 'idle') { poisonWidow.state = 'chase'; poisonWidow.skillGapTimer = 0.85; } }
    poisonWidow.hp -= dmg;
    poisonWidow.hitFlash = 0.14;
    poisonWidow.hitsTakenSinceRetreat += 1;
    AUDIO.hit(isCrit);
    spawnSparkBurst(
      new THREE.Vector3(poisonWidow.pos.x, poisonWidow.pos.y + 1.5, poisonWidow.pos.z),
      isCrit ? 0xffd25a : 0x38ff8c,
      isCrit ? 12 : 7,
      6.5
    );
    addFloatingText(
      new THREE.Vector3(poisonWidow.pos.x, poisonWidow.pos.y + 3.4, poisonWidow.pos.z),
      `${dmg}${isCrit ? '!' : ''}`,
      isCrit ? '#ffd859' : '#9dffbe',
      isCrit ? 24 : 18
    );

    if (poisonWidow.hp <= 0) {
      poisonWidow.hp = 0;
      poisonWidow.alive = false;
      poisonWidow.engaged = false;
      startWidowConfessionCutscene();
    }
    updateBossHUD();
  }

  function startWidowConfessionCutscene() {
    clearHeldInputs();
    closeModals();
    clearEnemyProjectilesAndPrisons();
    player.swordFlight = false;
    player.flightAltOffset = 0;
    player.poisonWindTimer = 0;
    player.daggerPoisonTimer = 0;
    player.daggerPoisonStacks = 0;
    const pwEl = document.getElementById('poison-wind-overlay');
    if (pwEl) pwEl.classList.add('hidden');
    const dpEl = document.getElementById('dagger-poison-overlay');
    if (dpEl) dpEl.classList.add('hidden');

    widowExec.active = true;
    widowExec.timer = 0;
    widowExec.confessed = false;

    poisonWidow.state = 'kneel';
    poisonWidow.pos.y = world.getHeightAt(poisonWidow.pos.x, poisonWidow.pos.z);
    const toP = new THREE.Vector3(player.pos.x - poisonWidow.pos.x, 0, player.pos.z - poisonWidow.pos.z);
    if (toP.lengthSq() < 0.1) toP.set(0, 0, 1);
    toP.normalize();
    poisonWidow.rotY = Math.atan2(toP.x, toP.z);

    const cinema = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const sub = document.getElementById('cinema-subtitle');
    if (cinema) cinema.classList.remove('hidden');
    if (topBar) topBar.textContent = '✦ 百 毒 執 事 ・ 臨 死 供 詞 ✦';
    if (sub) sub.textContent = '百毒門外門執事・毒寡婦重創跪倒於百毒壇前，黑紫面紗滑落，嘴角溢出墨綠毒血……';
    AUDIO.bossVictory();
    spawnRingVfx(poisonWidow.pos, 0.8, 7.5, 0x32ff84, 0.75, 0.4);
  }

  function updateWidowConfessionCutscene(dt, elapsed) {
    widowExec.timer += dt;
    const t = widowExec.timer;
    const sub = document.getElementById('cinema-subtitle');
    const mdW = poisonWidow.meshData;

    mdW.root.position.copy(poisonWidow.pos);
    mdW.root.rotation.y = poisonWidow.rotY;
    window.Entities3D.animatePoisonWidow(mdW, { state: 'kneel', moving: false, punchStage: 0, phasePct: 0 }, dt, elapsed);

    const orbitA = poisonWidow.rotY + 0.45 + t * 0.24;
    const camPos = new THREE.Vector3(
      poisonWidow.pos.x + Math.sin(orbitA) * 7.2,
      poisonWidow.pos.y + 2.45,
      poisonWidow.pos.z + Math.cos(orbitA) * 7.2
    );
    camera.position.lerp(camPos, Math.min(1, dt * 6));
    camera.lookAt(poisonWidow.pos.x, poisonWidow.pos.y + 1.25, poisonWidow.pos.z);

    if (t >= 1.85 && !widowExec.confessed) {
      widowExec.confessed = true;
      if (sub) {
        sub.textContent = '毒寡婦冷笑吐血：「咳……別查我百毒門了……我們不過是拿錢調配黑霧的棋子……真正僱主付的，可是『仙門制式靈石』……！」';
      }
      AUDIO.blackMistHiss();
      spawnSparkBurst(new THREE.Vector3(poisonWidow.pos.x, poisonWidow.pos.y + 1.2, poisonWidow.pos.z), 0x35ff8a, 24, 9);
    }

    if (t >= 4.7) {
      widowExec.active = false;
      mdW.root.visible = false;
      spawnRingVfx(poisonWidow.pos, 0.8, 12.0, 0x32ff84, 0.8, 0.6);
      spawnSparkBurst(new THREE.Vector3(poisonWidow.pos.x, poisonWidow.pos.y + 1.3, poisonWidow.pos.z), 0xb048ff, 34, 11);
      poisonWidow.respawnTimer = 45;

      const finishWidowChain = (broke) => {
        if (!state.ugCeilingBroken) {
          startCeilingSmashCutscene(() => onPoisonWidowDefeated(broke));
        } else {
          const cinema = document.getElementById('cinema-overlay');
          const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
          if (cinema) cinema.classList.add('hidden');
          if (topBar) topBar.textContent = '✦ 決 殺 處 決 ✦';
          onPoisonWidowDefeated(broke);
        }
      };

      if (!state.widowShacklesBroken) {
        startShackleBreakCutscene('widow_double', () => finishWidowChain(true));
      } else {
        finishWidowChain(false);
      }
    }
  }

  function onPoisonWidowDefeated(justBrokeShackles = false) {
    const firstClear = !state.hasSpiritStoneClue;
    state.hasSpiritStoneClue = true;
    state.poisonWidowDefeated = (state.poisonWidowDefeated || 0) + 1;
    gainExp(poisonWidow.cfg.exp, poisonWidow.cfg.name);
    gainSpiritStones(650, poisonWidow.pos);
    const drop = DATA.rollBossDrop();
    spawnLootOrb(poisonWidow.pos, drop);
    const r = DATA.RARITIES[drop.rarity];
    markUnsaved();
    if (justBrokeShackles) {
      showToast(
        '⛓️ 連破兩道枷鎖（共 9 道 · 全屬性 +180%）！獲得金之最終招式【金・大金塊】（按 K 裝備 · 長按蓄力越久越大顆 · 最高 6 倍基礎傷害）！',
        'gold'
      );
    }
    if (firstClear) {
      showToast('📜 驚天線索！毒寡婦臨死供出：百毒門只是拿錢辦事，真正僱主使用的是【仙門制式靈石】！', 'gold');
    }
    showToast(`☠️ 斬殺【百毒門外門執事・毒寡婦】！掉落【${r.name}】${drop.name}！`, 'loot');
    updateHUD();
    if (justBrokeShackles) {
      openBossRewardsModal({
        kicker: '⛓️ 連破兩道枷鎖（共 9 道 · 全屬性 +180%）',
        title: '擊敗【毒寡婦】獲得新能力！',
        subtitle: '百毒門執事伏誅，地宮天花板已轟穿，通往第二章【青雲篇】之路開啟！',
        rewards: [
          {
            abilityId: 'giant_gold_block',
            icon: '🟨',
            name: '金・大金塊（金之最終招式）',
            badge: '✨ 新獲得能力',
            desc: '長按對應槽位鍵 1~5（或長按 J / 技能鈕）蓄力凝聚純金巨方塊，蓄力越久體積越大，鬆開遠距離投擲引爆！初開滿蓄力高達 6 倍基礎傷害（耗氣 90 · 冷卻 9 秒）！'
          }
        ],
        footerHtml: `同時掉落戰利品：<strong style="color:${r.color}">【${r.name}】${drop.name}</strong>，並獲得關鍵線索「仙門制式靈石」！`
      });
    }
  }

  function updatePoisonWidow(dt, elapsed) {
    if (!poisonWidow) return;
    if (!poisonWidow.alive) {
      poisonWidow.respawnTimer -= dt;
      if (poisonWidow.respawnTimer <= 0) {
        resetPoisonWidow();
      }
      return;
    }

    const md = poisonWidow.meshData;
    if (poisonWidow.rootedTimer > 0) poisonWidow.rootedTimer = Math.max(0, poisonWidow.rootedTimer - dt);
    if (poisonWidow.slowTimer > 0) poisonWidow.slowTimer = Math.max(0, poisonWidow.slowTimer - dt);
    if (poisonWidow.flyVenomCd > 0) poisonWidow.flyVenomCd = Math.max(0, poisonWidow.flyVenomCd - dt);
    if (poisonWidow.hitFlash > 0) {
      poisonWidow.hitFlash -= dt;
      md.flashMaterials.forEach((mat) => mat.emissive.setHex(poisonWidow.hitFlash > 0 ? 0x24b85e : 0x000000));
    }

    const dxP = player.pos.x - poisonWidow.pos.x;
    const dzP = player.pos.z - poisonWidow.pos.z;
    const distP = Math.hypot(dxP, dzP);
    const inUnderground = player.pos.z <= -712;

    if (!poisonWidow.engaged) {
      window.Entities3D.animatePoisonWidow(md, { state: 'idle', moving: false, punchStage: 0, phasePct: 0 }, dt, elapsed);
      if (!player.dead && inUnderground && distP <= poisonWidow.cfg.aggroRange) {
        poisonWidow.engaged = true;
        poisonWidow.state = 'chase';
        poisonWidow.skillGapTimer = 0.85;
        AUDIO.poisonWindHowl();
        showToast('☠️ 遭遇地下百毒派區域守關【百毒門外門執事・毒寡婦】（13500 血）！小心毒風與背後黑氣！', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || !inUnderground || distP > poisonWidow.cfg.leashRange) {
      resetPoisonWidow();
      return;
    }

    const rooted = poisonWidow.rootedTimer > 0;
    const speedMult = poisonWidow.slowTimer > 0 ? 0.55 : 1.0;
    const prioZ = findPriorityZombieTarget(poisonWidow.pos, 58, (z) => z.pos.z <= -712);
    const targetPos = prioZ ? prioZ.pos : player.pos;
    const tdx = targetPos.x - poisonWidow.pos.x;
    const tdz = targetPos.z - poisonWidow.pos.z;
    const tDist = Math.hypot(tdx, tdz);

    const skills = poisonWidow.cfg.skills;
    let moving = false;
    let animState = 'idle';
    let phasePct = 0;

    if (poisonWidow.state === 'chase') {
      poisonWidow.rotY = Math.atan2(tdx, tdz);
      if (!rooted && tDist > 3.8) {
        const inv = 1 / Math.max(0.001, tDist);
        poisonWidow.pos.x += tdx * inv * poisonWidow.cfg.moveSpeed * speedMult * dt;
        poisonWidow.pos.z += tdz * inv * poisonWidow.cfg.moveSpeed * speedMult * dt;
        moving = true;
      }

      poisonWidow.skillGapTimer -= dt;
      // 1) 反制御劍優先：玩家御劍浮空即發動【飛毒】將玩家射落！
      if (player.swordFlight && poisonWidow.flyVenomCd <= 0 && distP <= 48) {
        poisonWidow.state = 'charge_flying_venom';
        poisonWidow.stateTimer = 0;
        poisonWidow.flyVenomCd = skills.flyingVenom.cooldown;
        poisonWidow.rotY = Math.atan2(dxP, dzP);
        spawnRingVfx(poisonWidow.pos, 0.6, 3.8, 0x35ff8a, 0.42, 1.5);
        showToast('⚠️ 毒寡婦鎖定空中御劍——發動【飛毒】準備將你射落！', 'warn');
      } else if (!rooted && poisonWidow.hitsTakenSinceRetreat >= poisonWidow.cfg.retreatHitThreshold) {
        // 2) 近戰連擊受創過多：觸發【後撤跳】拉開距離
        poisonWidow.hitsTakenSinceRetreat = 0;
        const away = new THREE.Vector3(poisonWidow.pos.x - targetPos.x, 0, poisonWidow.pos.z - targetPos.z);
        if (away.lengthSq() < 0.01) away.set(0, 0, -1);
        away.normalize();
        poisonWidow.retreatStart.copy(poisonWidow.pos);
        poisonWidow.retreatTarget.set(
          Math.max(-42, Math.min(42, poisonWidow.pos.x + away.x * skills.backflipRetreat.distance)),
          poisonWidow.pos.y,
          Math.max(-808, Math.min(-724, poisonWidow.pos.z + away.z * skills.backflipRetreat.distance))
        );
        poisonWidow.state = 'retreat';
        poisonWidow.stateTimer = 0;
        AUDIO.dash();
      } else if (poisonWidow.skillGapTimer <= 0) {
        // 3) 輪替施放 6 大招牌能力（不連續重複同一招）
        const pool = [];
        if (tDist <= 6.2) {
          pool.push('combo_punch', 'combo_punch');
          if (!rooted) pool.push('retreat');
        }
        pool.push('poison_wind', 'throwing_daggers', 'giant_black_mist');
        if (!rooted) pool.push('shadow_blink', 'shadow_blink');

        const filtered = pool.filter((sk) => sk !== poisonWidow.lastSkill);
        const pick = filtered[Math.floor(Math.random() * filtered.length)] || 'throwing_daggers';
        poisonWidow.lastSkill = pick;

        if (pick === 'poison_wind') {
          poisonWidow.state = 'charge_poison_wind';
          poisonWidow.stateTimer = 0;
          poisonWidow.windDodged = false;
          poisonWidow.windHitDone = false;
          AUDIO.poisonWindHowl();
          spawnRingVfx(poisonWidow.pos, 1.0, 14.0, 0x2cff82, 0.95, 0.8);
          if (bossSfx) bossSfx.playWidowUltimate(false, getBossSfxPan(poisonWidow.pos));
          showToast('🌪️ 毒寡婦捲起【蝕骨毒風】！快按【Shift / 空白鍵】衝刺閃躲！（未閃躲每秒 -30 血）', 'warn');
        } else if (pick === 'throwing_daggers') {
          poisonWidow.state = 'charge_daggers';
          poisonWidow.stateTimer = 0;
          poisonWidow.daggersLaunched = false;
          showToast('🗡️ 毒寡婦甩腕蓄勁——【十連毒飛刀】齊射（每把 30 傷＋5/秒持續毒傷）！', 'warn');
        } else if (pick === 'giant_black_mist') {
          poisonWidow.state = 'charge_black_mist';
          poisonWidow.stateTimer = 0;
          AUDIO.blackMistHiss();
          spawnRingVfx(poisonWidow.pos, 1.2, skills.giantBlackMist.radius, 0x9c2eff, 0.72, 0.35);
          showToast('☠️ 毒寡婦釋放【百毒黑霧】！覆蓋範圍為千面鬼的兩倍（20 米）！', 'warn');
        } else if (pick === 'shadow_blink') {
          const tRot = prioZ ? prioZ.rotY : player.rotY;
          const bx = Math.max(-42, Math.min(42, targetPos.x - Math.sin(tRot) * 2.8));
          const bz = Math.max(-808, Math.min(-724, targetPos.z - Math.cos(tRot) * 2.8));
          spawnSparkBurst(poisonWidow.pos, 0x35ff8a, 14, 7);
          poisonWidow.pos.set(bx, world.getHeightAt(bx, bz), bz);
          poisonWidow.rotY = Math.atan2(targetPos.x - poisonWidow.pos.x, targetPos.z - poisonWidow.pos.z);
          poisonWidow.state = 'blink_wait';
          poisonWidow.stateTimer = 0;
          AUDIO.wolfBlink();
          spawnRingVfx(poisonWidow.pos, 0.5, 4.4, 0xb03eff, 0.32, 0.3);
          showToast('⚠️ 毒寡婦瞬身至你背後——0.3 秒後轟出黑氣（150 傷害）！', 'warn');
        } else if (pick === 'combo_punch') {
          poisonWidow.state = 'combo_punch';
          poisonWidow.stateTimer = 0;
          poisonWidow.punchStage = 1;
          poisonWidow.punchHitDone = false;
        } else {
          const away = new THREE.Vector3(poisonWidow.pos.x - targetPos.x, 0, poisonWidow.pos.z - targetPos.z);
          if (away.lengthSq() < 0.01) away.set(0, 0, -1);
          away.normalize();
          poisonWidow.retreatStart.copy(poisonWidow.pos);
          poisonWidow.retreatTarget.set(
            Math.max(-42, Math.min(42, poisonWidow.pos.x + away.x * skills.backflipRetreat.distance)),
            poisonWidow.pos.y,
            Math.max(-808, Math.min(-724, poisonWidow.pos.z + away.z * skills.backflipRetreat.distance))
          );
          poisonWidow.state = 'retreat';
          poisonWidow.stateTimer = 0;
          AUDIO.dash();
        }
      }
    } else if (poisonWidow.state === 'charge_flying_venom') {
      animState = 'flying_venom';
      poisonWidow.stateTimer += dt;
      poisonWidow.rotY = Math.atan2(dxP, dzP);
      if (poisonWidow.stateTimer >= skills.flyingVenom.chargeTime) {
        spawnFlyingVenomProjectile(poisonWidow.pos, player.pos, skills.flyingVenom.speed, skills.flyingVenom.damage);
        poisonWidow.state = 'recover';
        poisonWidow.stateTimer = 0;
      }
    } else if (poisonWidow.state === 'charge_poison_wind') {
      animState = 'poison_wind';
      poisonWidow.stateTimer += dt;
      // 蓄力末段即可按衝刺預先閃躲
      if (poisonWidow.stateTimer >= skills.poisonWind.chargeTime - 0.35 && (player.dashTimer > 0 || player.invulnTimer > 0)) {
        if (!poisonWidow.windDodged) {
          poisonWidow.windDodged = true;
          addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.7, player.pos.z), '✨ 衝刺閃過毒風！', '#7dffb3', 20);
          showToast('💨 成功以衝刺閃過【蝕骨毒風】！', 'info');
        }
      }
      if (poisonWidow.stateTimer >= skills.poisonWind.chargeTime) {
        poisonWidow.state = 'exec_poison_wind';
        poisonWidow.stateTimer = 0;
        spawnPoisonWindVfx(poisonWidow.pos, skills.poisonWind.radius);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(poisonWidow.pos);
          if (bossVfx) bossVfx.spawnSpiritDetonation3D(poisonWidow.pos, { radius: 12.5, color: 0xa855f7 });
          if (bossSfx) bossSfx.playWidowUltimate(true, pan);
        }
      }
    } else if (poisonWidow.state === 'exec_poison_wind') {
      animState = 'poison_wind';
      poisonWidow.stateTimer += dt;
      if (player.dashTimer > 0 || player.invulnTimer > 0) {
        if (!poisonWidow.windDodged) {
          poisonWidow.windDodged = true;
          addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.7, player.pos.z), '✨ 衝刺閃過毒風！', '#7dffb3', 20);
          showToast('💨 成功以衝刺閃過【蝕骨毒風】！', 'info');
        }
      }
      if (!poisonWidow.windHitDone && poisonWidow.stateTimer >= 0.32) {
        poisonWidow.windHitDone = true;
        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - poisonWidow.pos.x, z.pos.z - poisonWidow.pos.z) <= skills.poisonWind.radius) {
            damageAllyZombie(z, skills.poisonWind.dps, '毒寡婦・毒風');
          }
        }
        if (!player.dead && distP <= skills.poisonWind.radius && !poisonWidow.windDodged) {
          player.poisonWindTimer = Math.max(player.poisonWindTimer, skills.poisonWind.debuffDuration);
          addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.7, player.pos.z), '🌪️ 毒風入體 (-30/秒)', '#35ff8a', 21);
          showToast('🌪️ 未以衝刺閃躲【毒風】！劇毒狂風蝕骨，每秒損失 30 氣血！', 'warn');
        }
      }
      if (poisonWidow.stateTimer >= skills.poisonWind.sweepDuration) {
        poisonWidow.state = 'recover';
        poisonWidow.stateTimer = 0;
      }
    } else if (poisonWidow.state === 'charge_daggers') {
      animState = 'daggers';
      poisonWidow.stateTimer += dt;
      poisonWidow.rotY = Math.atan2(tdx, tdz);
      if (poisonWidow.stateTimer >= skills.throwingDaggers.windup) {
        spawnPoisonDaggerVolley(poisonWidow.pos, poisonWidow.rotY, skills.throwingDaggers);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(poisonWidow.pos);
          if (bossVfx) bossVfx.spawnVenomNeedles3D(poisonWidow.pos, poisonWidow.rotY, { count: 13, color: 0xa855f7, coreColor: 0xecfccb });
          if (bossSfx) bossSfx.playWidowNeedles(pan);
        }
        poisonWidow.state = 'recover';
        poisonWidow.stateTimer = 0;
      }
    } else if (poisonWidow.state === 'charge_black_mist') {
      animState = 'black_mist';
      poisonWidow.stateTimer += dt;
      if (poisonWidow.stateTimer >= skills.giantBlackMist.chargeTime) {
        // 範圍為千面鬼 (10m) 的兩倍：20.0m 巨型黑霧毒域！
        spawnBlackMistCloud(
          poisonWidow.pos,
          'boss',
          skills.giantBlackMist.radius,
          skills.giantBlackMist.duration,
          skills.giantBlackMist.dps
        );
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(poisonWidow.pos);
          if (bossVfx) bossVfx.spawnSpiderWeb3D(poisonWidow.pos, { radius: 11.5, color: 0x9333ea, coreColor: 0xe879f9 });
          if (bossSfx) { bossSfx.playWidowWeb(pan); bossSfx.playWidowCauldron(pan); }
        }
        addFloatingText(
          new THREE.Vector3(poisonWidow.pos.x, poisonWidow.pos.y + 3.5, poisonWidow.pos.z),
          '「百毒黑霧・覆地！」',
          '#d46eff',
          22
        );
        poisonWidow.state = 'recover';
        poisonWidow.stateTimer = 0;
      }
    } else if (poisonWidow.state === 'blink_wait') {
      animState = 'blink_wait';
      poisonWidow.stateTimer += dt;
      poisonWidow.rotY = Math.atan2(tdx, tdz);
      if (poisonWidow.stateTimer >= skills.shadowBlinkBlast.delayAfterBlink) {
        poisonWidow.state = 'blink_blast';
        poisonWidow.stateTimer = 0;
        spawnDarkQiBlastVfx(poisonWidow.pos, poisonWidow.rotY, skills.shadowBlinkBlast.reach);
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(poisonWidow.pos);
          if (bossVfx) {
            const fromB = new THREE.Vector3(poisonWidow.pos.x - Math.sin(poisonWidow.rotY) * 5, poisonWidow.pos.y, poisonWidow.pos.z - Math.cos(poisonWidow.rotY) * 5);
            bossVfx.spawnBlink3D(fromB, poisonWidow.pos, { color: 0x9333ea, coreColor: 0xe879f9 });
            bossVfx.spawnSpiderWeb3D(targetPos, { radius: 6.8, color: 0x7e22ce, coreColor: 0xd8b4fe });
          }
          if (bossSfx) { bossSfx.playBlink(pan); bossSfx.playWidowWeb(pan); }
        }
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.55);

        const fwd = new THREE.Vector3(Math.sin(poisonWidow.rotY), 0, Math.cos(poisonWidow.rotY)).normalize();
        const hitTarget = (pos) => {
          const toT = new THREE.Vector3(pos.x - poisonWidow.pos.x, 0, pos.z - poisonWidow.pos.z);
          const dist = toT.length();
          if (dist > skills.shadowBlinkBlast.reach) return false;
          if (dist < 2.2) return true;
          return fwd.dot(toT.normalize()) > 0.45;
        };
        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && hitTarget(z.pos)) {
            damageAllyZombie(z, skills.shadowBlinkBlast.damage, '毒寡婦・背後黑氣');
          }
        }
        if (!player.dead && Math.abs(player.pos.y - poisonWidow.pos.y) <= 3.5 && hitTarget(player.pos)) {
          damagePlayer(skills.shadowBlinkBlast.damage, '毒寡婦・背後黑氣');
        }
      }
    } else if (poisonWidow.state === 'blink_blast') {
      animState = 'blink_blast';
      poisonWidow.stateTimer += dt;
      if (poisonWidow.stateTimer >= 0.36) {
        poisonWidow.state = 'recover';
        poisonWidow.stateTimer = 0;
      }
    } else if (poisonWidow.state === 'retreat') {
      animState = 'retreat';
      poisonWidow.stateTimer += dt;
      const dur = skills.backflipRetreat.duration;
      phasePct = Math.min(1, poisonWidow.stateTimer / dur);
      poisonWidow.pos.lerpVectors(poisonWidow.retreatStart, poisonWidow.retreatTarget, phasePct);
      poisonWidow.pos.y = world.getHeightAt(poisonWidow.pos.x, poisonWidow.pos.z) + Math.sin(phasePct * Math.PI) * 2.9;
      if (phasePct >= 1) {
        poisonWidow.pos.y = world.getHeightAt(poisonWidow.pos.x, poisonWidow.pos.z);
        poisonWidow.state = 'recover';
        poisonWidow.stateTimer = 0;
      }
    } else if (poisonWidow.state === 'combo_punch') {
      animState = 'combo';
      poisonWidow.stateTimer += dt;
      const dur = skills.comboPunch.windup;
      phasePct = Math.min(1, poisonWidow.stateTimer / dur);
      poisonWidow.rotY = Math.atan2(tdx, tdz);

      if (!rooted && tDist > 2.4 && phasePct < 0.6) {
        const inv = 1 / Math.max(0.001, tDist);
        poisonWidow.pos.x += tdx * inv * 6.5 * dt;
        poisonWidow.pos.z += tdz * inv * 6.5 * dt;
      }

      if (!poisonWidow.punchHitDone && phasePct >= 0.52) {
        poisonWidow.punchHitDone = true;
        AUDIO.punchHit(poisonWidow.punchStage === 3);
        const fx = poisonWidow.pos.x + Math.sin(poisonWidow.rotY) * 1.8;
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(poisonWidow.pos);
          if (bossVfx) bossVfx.spawnCorpsePunch3D(poisonWidow.pos, poisonWidow.rotY, { scale: 0.95, isFinisher: poisonWidow.punchStage === 3, color: 0xa855f7, coreColor: 0xf5d0fe });
          if (bossSfx) bossSfx.playCorpsePunch(Math.max(0, poisonWidow.punchStage - 1), 1.15, pan);
        }
        const fz = poisonWidow.pos.z + Math.cos(poisonWidow.rotY) * 1.8;
        spawnRingVfx(new THREE.Vector3(fx, poisonWidow.pos.y, fz), 0.4, 3.2, 0x32ff84, 0.34, 1.1);
        spawnSparkBurst(new THREE.Vector3(fx, poisonWidow.pos.y + 1.35, fz), 0xb048ff, 12, 7.5);

        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - poisonWidow.pos.x, z.pos.z - poisonWidow.pos.z) <= skills.comboPunch.reach) {
            damageAllyZombie(z, skills.comboPunch.punchDamage, `毒寡婦・組合拳第${poisonWidow.punchStage}拳`);
          }
        }
        if (!player.dead && distP <= skills.comboPunch.reach && Math.abs(player.pos.y - poisonWidow.pos.y) <= 3.2) {
          damagePlayer(skills.comboPunch.punchDamage, `毒寡婦・組合拳第${poisonWidow.punchStage}拳`);
        }
      }

      if (poisonWidow.stateTimer >= dur) {
        if (poisonWidow.punchStage < 3) {
          poisonWidow.punchStage += 1;
          poisonWidow.stateTimer = 0;
          poisonWidow.punchHitDone = false;
        } else {
          poisonWidow.punchStage = 0;
          poisonWidow.state = 'recover';
          poisonWidow.stateTimer = 0;
        }
      }
    } else if (poisonWidow.state === 'recover') {
      poisonWidow.stateTimer += dt;
      if (poisonWidow.stateTimer >= 0.78) {
        poisonWidow.state = 'chase';
        poisonWidow.skillGapTimer = 0.85;
      }
    }

    poisonWidow.pos.x = Math.max(-44, Math.min(44, poisonWidow.pos.x));
    poisonWidow.pos.z = Math.max(-810, Math.min(-722, poisonWidow.pos.z));
    if (poisonWidow.state !== 'retreat') {
      world.resolveCollision(poisonWidow.pos, 0.9);
      poisonWidow.pos.y = world.getHeightAt(poisonWidow.pos.x, poisonWidow.pos.z);
    }

    md.root.position.copy(poisonWidow.pos);
    md.root.rotation.y = poisonWidow.rotY;
    window.Entities3D.animatePoisonWidow(
      md,
      { state: animState, moving, punchStage: poisonWidow.punchStage, phasePct },
      dt,
      elapsed
    );
    updateBossHUD();
  }

  // --------------------------------------------------------------------------
  // 打完毒寡婦過場：一擊轟穿百毒門內殿天花板，開啟登天石階通往第二座山與第二章！
  // --------------------------------------------------------------------------
  function startCeilingSmashCutscene(onDone) {
    clearHeldInputs();
    closeModals();
    ceilingSmashAnim.active = true;
    ceilingSmashAnim.timer = 0;
    ceilingSmashAnim.smashed = false;
    ceilingSmashAnim.startPos.copy(player.pos);
    ceilingSmashAnim.targetPos.set(0, world.getHeightAt(0, -812), -812);
    ceilingSmashAnim.onComplete = onDone || null;

    const cinema = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const sub = document.getElementById('cinema-subtitle');
    if (cinema) cinema.classList.remove('hidden');
    if (topBar) topBar.textContent = '✦ 破 頂 登 峰 ・ 邁 向 第 二 章 ✦';
    if (sub) sub.textContent = '你仰望地宮北側龜裂的岩頂，匯聚九道金鎖之力凌空沖天——一拳轟碎地宮天花板！';
    AUDIO.dash();
  }

  function updateCeilingSmashCutscene(dt, elapsed) {
    ceilingSmashAnim.timer += dt;
    const t = ceilingSmashAnim.timer;
    const sub = document.getElementById('cinema-subtitle');

    if (t < 0.85) {
      const p = Math.min(1, t / 0.82);
      player.pos.lerpVectors(ceilingSmashAnim.startPos, ceilingSmashAnim.targetPos, p);
      player.pos.y = world.getHeightAt(player.pos.x, player.pos.z) + p * 11.0;
      player.rotY = Math.PI;
      player.meshData.root.position.copy(player.pos);
      player.meshData.root.rotation.y = player.rotY;
      window.Entities3D.animatePlayer(
        player.meshData,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0.3, swordFlight: false, flipTimer: 0, execPose: null },
        dt,
        elapsed
      );
      camera.position.lerp(new THREE.Vector3(10, player.pos.y + 2.5, -798), Math.min(1, dt * 7));
      camera.lookAt(0, -5, -818);
    } else if (t < 2.5) {
      if (!ceilingSmashAnim.smashed) {
        ceilingSmashAnim.smashed = true;
        state.ugCeilingBroken = true;
        if (world && world.setUgCeilingBroken) world.setUgCeilingBroken(true);
        markUnsaved();
        AUDIO.floorSmash();
        camCtrl.shakeIntensity = 1.45;
        const burstPos = new THREE.Vector3(0, -3.5, -818);
        spawnRingVfx(burstPos, 1.2, 18.0, 0xffd25c, 0.95, 0.4);
        spawnSparkBurst(burstPos, 0xffdf66, 38, 15);
        spawnSparkBurst(burstPos, 0x8a827d, 34, 13);
        if (sub) sub.textContent = '轟隆隆——！！地宮岩頂徹底轟穿！天光灑落，登天石階直通另一座仙山【青雲古鐘峰】與【第二章：煙雨江湖・青雲水鄉】！';
      }
      const pDown = Math.min(1, (t - 0.85) / 0.55);
      player.pos.set(0, world.getHeightAt(0, -812) + (1 - pDown) * 11.0, -812);
      player.meshData.root.position.copy(player.pos);
      window.Entities3D.animatePlayer(
        player.meshData,
        { moving: false, speedRatio: 1, attackTimer: 0, comboStep: 0, dashTimer: 0, castingTimer: 0, swordFlight: false, flipTimer: 0, execPose: 'slash' },
        dt,
        elapsed
      );
      camera.position.lerp(new THREE.Vector3(8, -2.0, -796), Math.min(1, dt * 5));
      camera.lookAt(0, -4.0, -836);
    } else {
      ceilingSmashAnim.active = false;
      const cinema = document.getElementById('cinema-overlay');
      const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
      if (cinema) cinema.classList.add('hidden');
      if (topBar) topBar.textContent = '✦ 決 殺 處 決 ✦';
      showToast('⛰️ 已打穿地宮天花板！順著北側登天石階翻越【青雲古鐘峰】即可進入第二章【煙雨江湖・青雲水鄉】！', 'gold');
      const cb = ceilingSmashAnim.onComplete;
      ceilingSmashAnim.onComplete = null;
      if (typeof cb === 'function') cb();
    }
  }

  // --------------------------------------------------------------------------
  // 水鬼地板緩速水攤 + 巨型純金【如來佛掌】砸落系統（玩家＆鐵掌翻江共用！）
  // --------------------------------------------------------------------------
  function spawnWaterPuddle(centerPos, radius = 5.2, duration = 7.5) {
    AUDIO.waterSplash();
    const grp = new THREE.Group();
    const gy = world.getHeightAt(centerPos.x, centerPos.z);
    grp.position.set(centerPos.x, gy + 0.12, centerPos.z);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 28),
      new THREE.MeshBasicMaterial({ color: 0x168ea6, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    grp.add(disc);
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.35, radius, 28),
      new THREE.MeshBasicMaterial({ color: 0x6bffea, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.04;
    grp.add(rim);
    scene.add(grp);
    waterPuddles.push({
      group: grp,
      disc,
      rim,
      pos: new THREE.Vector3(centerPos.x, gy, centerPos.z),
      radius,
      life: duration
    });
  }

  function spawnBuddhaPalmExplosion(landPos, radius, isBoss) {
    // 1. 巨型黃金爆裂衝擊半球＋沖天佛光柱
    const expGrp = new THREE.Group();
    expGrp.position.set(landPos.x, landPos.y + 0.3, landPos.z);

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff8cc, transparent: true, opacity: 0.95, depthWrite: false });
    const coreDome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), coreMat);
    expGrp.add(coreDome);

    const outerMat = new THREE.MeshBasicMaterial({
      color: isBoss ? 0xff7b1c : 0xffc838,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const outerDome = new THREE.Mesh(new THREE.SphereGeometry(1.32, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), outerMat);
    expGrp.add(outerDome);

    const pillarH = isBoss ? 48 : 38;
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0xffe478,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.8, pillarH, 16, 1, true), pillarMat);
    pillar.position.y = pillarH * 0.5;
    expGrp.add(pillar);

    scene.add(expGrp);
    const maxScale = Math.max(8, radius * 0.78);
    vfxList.push({
      mesh: expGrp,
      life: 0.95,
      maxLife: 0.95,
      onUpdate: (dt, t) => {
        const grow = 1 - Math.pow(1 - t, 3);
        coreDome.scale.setScalar(1.2 + grow * maxScale * 0.75);
        outerDome.scale.setScalar(1.5 + grow * maxScale);
        coreMat.opacity = 0.95 * (1 - t);
        outerMat.opacity = 0.72 * Math.pow(1 - t, 1.2);
        pillar.scale.set(1 + t * 2.4, 1, 1 + t * 2.4);
        pillarMat.opacity = 0.78 * (1 - t);
      }
    });

    // 2. 四重高速外擴毀滅衝擊波光環（席捲整個戰場！）
    spawnRingVfx(landPos, 2.0, radius * 1.45, 0xffd24c, 1.05, 0.3);
    spawnRingVfx(landPos, 1.5, radius * 1.2, 0xff8c1a, 0.92, 0.9);
    spawnRingVfx(landPos, 1.2, radius * 0.95, 0xfff8cc, 0.82, 1.6);
    spawnRingVfx(landPos, 1.0, radius * 0.7, isBoss ? 0xff3b2f : 0xffe066, 0.72, 2.4);

    // 3. 地面焦灼金色巨掌坑印光盤（餘暉停留 2.2 秒）
    const craterMat = new THREE.MeshBasicMaterial({
      color: 0xffb838,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const crater = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.78, 36), craterMat);
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(landPos.x, landPos.y + 0.14, landPos.z);
    scene.add(crater);
    vfxList.push({
      mesh: crater,
      life: 2.2,
      maxLife: 2.2,
      onUpdate: (dt, t) => {
        craterMat.opacity = 0.65 * (1 - t);
      }
    });

    // 4. 震飛四散的 26 塊巨石與熔金碎塊！
    const debrisCount = isBoss ? 28 : 22;
    const stoneDebrisMat = new THREE.MeshStandardMaterial({ color: 0x574c42, roughness: 0.9 });
    const goldDebrisMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xff981a,
      emissiveIntensity: 0.9,
      metalness: 0.9,
      roughness: 0.18
    });
    for (let k = 0; k < debrisCount; k++) {
      const sz = 0.45 + Math.random() * 0.75;
      const chunk = new THREE.Mesh(
        new THREE.DodecahedronGeometry(sz, 0),
        k % 2 === 0 ? goldDebrisMat : stoneDebrisMat
      );
      const ang = (k / debrisCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const startR = 1.5 + Math.random() * (radius * 0.35);
      chunk.position.set(landPos.x + Math.cos(ang) * startR, landPos.y + 0.8, landPos.z + Math.sin(ang) * startR);
      scene.add(chunk);
      const spd = (12 + Math.random() * 14) * (isBoss ? 1.25 : 1.0);
      const vx = Math.cos(ang) * spd;
      const vz = Math.sin(ang) * spd;
      let vy = 11 + Math.random() * 12;
      const rx = (Math.random() - 0.5) * 12;
      const ry = (Math.random() - 0.5) * 12;
      vfxList.push({
        mesh: chunk,
        life: 1.05 + Math.random() * 0.35,
        maxLife: 1.2,
        onUpdate: (dt, t) => {
          vy -= 26 * dt;
          chunk.position.x += vx * dt;
          chunk.position.y = Math.max(landPos.y + 0.25, chunk.position.y + vy * dt);
          chunk.position.z += vz * dt;
          chunk.rotation.x += rx * dt;
          chunk.rotation.y += ry * dt;
          if (t > 0.68) chunk.scale.setScalar(Math.max(0.01, 1 - (t - 0.68) / 0.32));
        }
      });
    }

    spawnSparkBurst(new THREE.Vector3(landPos.x, landPos.y + 2.0, landPos.z), 0xffe478, isBoss ? 48 : 38, 22);
  }

  function spawnBuddhaPalmDrop(targetPos, owner = 'player', radius = 16.0, damage = 500, hoverDur = 0.52, slamDur = 1.28) {
    const gy = world.getHeightAt(targetPos.x, targetPos.z);
    const landPos = new THREE.Vector3(targetPos.x, gy, targetPos.z);
    const palmScale = owner === 'boss' ? 6.8 : 5.0; // 超巨型遮天如來神掌！
    const built = window.Entities3D.createGiantBuddhaPalmMesh(palmScale);
    const startY = gy + (owner === 'boss' ? 46.0 : 38.0);
    built.group.position.set(landPos.x, startY, landPos.z);
    built.group.rotation.y = owner === 'boss' ? (ironPalmBoss ? ironPalmBoss.rotY : 0) : player.rotY;
    scene.add(built.group);

    // 雲端壓境的貫地神聖金光柱（隨佛掌緩慢壓下愈發耀眼）
    const beamMat = new THREE.MeshBasicMaterial({
      color: owner === 'boss' ? 0xffae26 : 0xffe266,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.58, startY - gy + 6, 20, 1, true), beamMat);
    skyBeam.position.set(landPos.x, gy + (startY - gy) * 0.5, landPos.z);
    scene.add(skyBeam);

    // 地面巨型紅金警示法陣
    const teleMat = new THREE.MeshBasicMaterial({
      color: owner === 'boss' ? 0xff3b2f : 0xffd24c,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const teleRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.88, radius, 48), teleMat);
    teleRing.rotation.x = -Math.PI / 2;
    teleRing.position.set(landPos.x, gy + 0.16, landPos.z);
    scene.add(teleRing);

    const teleFill = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 40),
      new THREE.MeshBasicMaterial({
        color: owner === 'boss' ? 0xff6b26 : 0xffe066,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    teleFill.rotation.x = -Math.PI / 2;
    teleFill.position.set(landPos.x, gy + 0.13, landPos.z);
    scene.add(teleFill);

    buddhaPalmDrops.push({
      owner,
      palmGroup: built.group,
      lotusHalo: built.lotusHalo,
      raysGroup: built.raysGroup,
      skyBeam,
      beamMat,
      teleRing,
      teleFill,
      landPos,
      startY,
      palmScale,
      radius,
      damage,
      hoverTimer: hoverDur,
      slamDur,
      slamT: 0,
      windTick: 0,
      slammed: false,
      lingerTimer: 1.15
    });
  }

  function performBuddhaPalm() {
    if (player.dead || activeModal || bossExec.active || shackleAnim.active || wallPunchAnim.active || wolfExec.active || ghostExec.active || floorSmashAnim.active || widowExec.active || ceilingSmashAnim.active || pillEnrageAnim.active) return;
    if (!state.buddhaPalmUnlocked) {
      showToast('尚未獲得【如來佛掌】！擊敗第二章青雲水鄉的漕幫大當家・鐵掌翻江即可習得！', 'warn');
      return;
    }
    if (player.skillBuddhaPalmCooldown > 0) {
      showToast(`【如來佛掌】冷卻中（剩餘 ${player.skillBuddhaPalmCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }
    const cost = DATA.PLAYER_BASE.skillBuddhaPalmCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【如來佛掌】需要 ${cost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();
    AUDIO.bossCharge(false);
    player.skillBuddhaPalmCooldown = DATA.PLAYER_BASE.skillBuddhaPalmCooldown;
    player.castingTimer = 0.45;
    player.flipTimer = 0.35;

    const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();
    let bestTarget = null;
    let bestD = 34;
    const tryPick = (e) => {
      if (!e || !e.alive || e.vanished) return;
      const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
      if (d < bestD) {
        bestD = d;
        bestTarget = e.pos.clone();
      }
    };
    tryPick(ironPalmBoss);
    tryPick(poisonWidow);
    tryPick(thousandFaces);
    tryPick(bloodWolfKing);
    tryPick(corpseDaoist);
    tryPick(boss);
    mobs.forEach(tryPick);

    const dropPos = bestTarget || player.pos.clone().addScaledVector(fwd, 14);
    const dmg = Math.round(getComputedStats().attack * DATA.PLAYER_BASE.skillBuddhaPalmMult);
    spawnBuddhaPalmDrop(dropPos, 'player', DATA.PLAYER_BASE.skillBuddhaPalmRadius, dmg, 0.48, 1.28);
    addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 3.1, player.pos.z), '🖐️ 如來神掌・從天而降！！', '#ffe266', 25);
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 第二章大 Boss：漕幫大當家・鐵掌翻江（20000 血 · 青雲水鄉漕幫總舵大碼頭）
  // 能力：鐵掌翻江(500+100風) / 萬劍歸宗(81劍×30) / 後撤跳 / 瞬身鐵掌翻江 / 20%血嗑藥2倍 / 如來佛掌(30m·700傷) / 百掌朝宗(20掌×30)
  // --------------------------------------------------------------------------
  function initIronPalmBoss() {
    const cfg = DATA.ENEMIES.boss_iron_palm;
    const meshData = window.Entities3D.createIronPalmBossMesh();
    const hx = 0;
    const hz = -1212;
    const hy = world.getHeightAt(hx, hz);
    meshData.root.position.set(hx, hy, hz);
    scene.add(meshData.root);

    ironPalmBoss = {
      cfg,
      meshData,
      home: new THREE.Vector3(hx, hy, hz),
      pos: new THREE.Vector3(hx, hy, hz),
      rotY: 0,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      alive: true,
      engaged: false,
      enraged: false,
      enrageTriggered: false,
      inSky: false,
      state: 'idle',
      stateTimer: 0,
      skillGapTimer: 1.0,
      lastSkill: '',
      hitsTakenSinceRetreat: 0,
      palmHitDone: false,
      myriadWavesLeft: 0,
      myriadWaveTimer: 0,
      myriadHaloGroup: null,
      hundredPalmsList: [],
      buddhaTarget: new THREE.Vector3(hx, hy, hz),
      retreatStart: new THREE.Vector3(hx, hy, hz),
      retreatTarget: new THREE.Vector3(hx, hy, hz),
      rootedTimer: 0,
      slowTimer: 0,
      hitFlash: 0,
      respawnTimer: 0
    };
  }

  function cleanupIronPalmSkillMeshes() {
    if (!ironPalmBoss) return;
    if (ironPalmBoss.myriadHaloGroup) {
      scene.remove(ironPalmBoss.myriadHaloGroup);
      ironPalmBoss.myriadHaloGroup = null;
    }
    if (ironPalmBoss.hundredPalmsList && ironPalmBoss.hundredPalmsList.length > 0) {
      ironPalmBoss.hundredPalmsList.forEach((hp) => scene.remove(hp.mesh));
      ironPalmBoss.hundredPalmsList = [];
    }
  }

  function resetIronPalmBoss() {
    if (!ironPalmBoss) return;
    cleanupIronPalmSkillMeshes();
    ironPalmBoss.alive = true;
    ironPalmBoss.hp = ironPalmBoss.maxHp;
    ironPalmBoss.pos.copy(ironPalmBoss.home);
    ironPalmBoss.rotY = 0;
    ironPalmBoss.engaged = false;
    ironPalmBoss.enraged = false;
    ironPalmBoss.enrageTriggered = false;
    ironPalmBoss.inSky = false;
    ironPalmBoss.state = 'idle';
    ironPalmBoss.stateTimer = 0;
    ironPalmBoss.skillGapTimer = 1.0;
    ironPalmBoss.lastSkill = '';
    ironPalmBoss.hitsTakenSinceRetreat = 0;
    ironPalmBoss.rootedTimer = 0;
    ironPalmBoss.slowTimer = 0;
    ironPalmBoss.meshData.root.visible = true;
    ironPalmBoss.meshData.root.position.copy(ironPalmBoss.home);
    updateBossHUD();
  }

  // 共用幾何體快取：讓 81 把真實仙劍【萬劍歸宗】、20 道立體五指【百掌朝宗】與霸氣【鐵掌翻江】常駐 60FPS 零掉幀！
  let _myriadSwordCache = null;
  function getMyriadSwordCache() {
    if (_myriadSwordCache) return _myriadSwordCache;
    const tipGeo = new THREE.ConeGeometry(0.095, 0.46, 4);
    tipGeo.rotateX(Math.PI / 2);
    tipGeo.rotateZ(Math.PI / 4);
    tipGeo.scale(1.05, 0.36, 1);

    const hiltGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.44, 6);
    hiltGeo.rotateX(Math.PI / 2);

    _myriadSwordCache = {
      bladeGeo: new THREE.BoxGeometry(0.135, 0.032, 1.55),
      veinGeo: new THREE.BoxGeometry(0.036, 0.044, 1.48),
      tipGeo,
      guardGeo: new THREE.BoxGeometry(0.48, 0.068, 0.11),
      wingGeo: new THREE.ConeGeometry(0.048, 0.18, 4),
      hiltGeo,
      pommelGeo: new THREE.OctahedronGeometry(0.068, 0),
      trailGeo: new THREE.PlaneGeometry(0.24, 1.35),
      goldBladeMat: new THREE.MeshStandardMaterial({ color: 0xf7fbff, emissive: 0xffc845, emissiveIntensity: 0.95, metalness: 0.88, roughness: 0.14 }),
      redBladeMat: new THREE.MeshStandardMaterial({ color: 0xffe4e8, emissive: 0xff2842, emissiveIntensity: 1.15, metalness: 0.86, roughness: 0.14 }),
      goldVeinMat: new THREE.MeshBasicMaterial({ color: 0xfff8cf }),
      redVeinMat: new THREE.MeshBasicMaterial({ color: 0xffb3bd }),
      guardMat: new THREE.MeshStandardMaterial({ color: 0xffcc48, emissive: 0x8a4e0c, emissiveIntensity: 0.55, metalness: 0.86, roughness: 0.22 }),
      hiltMat: new THREE.MeshStandardMaterial({ color: 0x241714, roughness: 0.86 }),
      goldTrailMat: new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      redTrailMat: new THREE.MeshBasicMaterial({ color: 0xff3b52, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    };
    return _myriadSwordCache;
  }

  // 打造真正有劍鋒、劍脊、雙翼護手、劍柄與流光劍尾的仙俠飛劍（劍尖精準朝向 +Z！）
  function createMyriadFlyingSwordMesh(enraged = false, scale = 1.0) {
    const c = getMyriadSwordCache();
    const grp = new THREE.Group();
    const bMat = enraged ? c.redBladeMat : c.goldBladeMat;
    const vMat = enraged ? c.redVeinMat : c.goldVeinMat;
    const tMat = enraged ? c.redTrailMat : c.goldTrailMat;

    const blade = new THREE.Mesh(c.bladeGeo, bMat);
    blade.position.z = 0.25;
    grp.add(blade);

    const vein = new THREE.Mesh(c.veinGeo, vMat);
    vein.position.z = 0.24;
    grp.add(vein);

    const tip = new THREE.Mesh(c.tipGeo, bMat);
    tip.position.z = 1.24;
    grp.add(tip);

    const guard = new THREE.Mesh(c.guardGeo, c.guardMat);
    guard.position.z = -0.54;
    grp.add(guard);

    const wingL = new THREE.Mesh(c.wingGeo, c.guardMat);
    wingL.position.set(-0.27, 0, -0.5);
    wingL.rotation.z = 1.15;
    grp.add(wingL);
    const wingR = new THREE.Mesh(c.wingGeo, c.guardMat);
    wingR.position.set(0.27, 0, -0.5);
    wingR.rotation.z = -1.15;
    grp.add(wingR);

    const hilt = new THREE.Mesh(c.hiltGeo, c.hiltMat);
    hilt.position.z = -0.8;
    grp.add(hilt);

    const pommel = new THREE.Mesh(c.pommelGeo, c.guardMat);
    pommel.position.z = -1.04;
    grp.add(pommel);

    const trail = new THREE.Mesh(c.trailGeo, tMat);
    trail.rotation.x = Math.PI / 2;
    trail.position.z = -0.95;
    grp.add(trail);

    if (scale !== 1.0) grp.scale.setScalar(scale);
    return grp;
  }

  let _miniPalmCache = null;
  function getMiniPalmCache() {
    if (_miniPalmCache) return _miniPalmCache;
    // 立體圓潤手掌掌面（含掌丘輪廓，掌心朝 +Z 方向向前轟推！）
    const pShape = new THREE.Shape();
    pShape.moveTo(-0.26, -0.34);
    pShape.quadraticCurveTo(0, -0.44, 0.26, -0.34);
    pShape.quadraticCurveTo(0.38, -0.14, 0.34, 0.16);
    pShape.quadraticCurveTo(0.18, 0.28, 0, 0.28);
    pShape.quadraticCurveTo(-0.18, 0.28, -0.34, 0.16);
    pShape.quadraticCurveTo(-0.38, -0.14, -0.26, -0.34);
    const palmGeo = new THREE.ExtrudeGeometry(pShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 2
    });
    palmGeo.translate(0, 0, -0.07);

    _miniPalmCache = {
      palmGeo,
      fingerGeo: new THREE.CylinderGeometry(0.052, 0.068, 0.5, 8),
      tipGeo: new THREE.SphereGeometry(0.054, 7, 6),
      thumbGeo: new THREE.CylinderGeometry(0.058, 0.075, 0.38, 8),
      wristGeo: new THREE.CylinderGeometry(0.19, 0.22, 0.2, 10),
      sealRingGeo: new THREE.RingGeometry(0.11, 0.165, 16),
      haloGeo: new THREE.RingGeometry(0.54, 0.72, 24),
      goldMat: new THREE.MeshStandardMaterial({ color: 0xffd24c, emissive: 0xd9800a, emissiveIntensity: 0.92, metalness: 0.76, roughness: 0.2 }),
      redMat: new THREE.MeshStandardMaterial({ color: 0xff5a66, emissive: 0xc91628, emissiveIntensity: 1.05, metalness: 0.72, roughness: 0.22 }),
      goldSealMat: new THREE.MeshBasicMaterial({ color: 0xfff8cf, side: THREE.DoubleSide, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
      goldHaloMat: new THREE.MeshBasicMaterial({ color: 0xffd85a, side: THREE.DoubleSide, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }),
      redHaloMat: new THREE.MeshBasicMaterial({ color: 0xff3b52, side: THREE.DoubleSide, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false })
    };
    return _miniPalmCache;
  }

  // 打造清晰可見五根張開手指＋大拇指＋掌心佛印的 3D 立體金掌印（掌心精準面向 +Z！）
  function createGoldenPalmSealMesh(enraged = false, scale = 1.0) {
    const c = getMiniPalmCache();
    const grp = new THREE.Group();
    const mat = enraged ? c.redMat : c.goldMat;
    const hMat = enraged ? c.redHaloMat : c.goldHaloMat;

    const palm = new THREE.Mesh(c.palmGeo, mat);
    grp.add(palm);

    const wrist = new THREE.Mesh(c.wristGeo, mat);
    wrist.position.set(0, -0.44, 0);
    wrist.scale.set(1.15, 1, 0.65);
    grp.add(wrist);

    // 四根立體張開手指（食、中、無名、小指，長短與微張角度自然清晰！）
    const fingers = [
      { x: -0.25, y: 0.24, len: 0.88, rz: 0.16 },
      { x: -0.085, y: 0.28, len: 1.04, rz: 0.05 },
      { x: 0.09, y: 0.27, len: 0.96, rz: -0.05 },
      { x: 0.25, y: 0.21, len: 0.76, rz: -0.17 }
    ];
    fingers.forEach((f) => {
      const fg = new THREE.Group();
      fg.position.set(f.x, f.y, 0);
      fg.rotation.z = f.rz;
      const shaft = new THREE.Mesh(c.fingerGeo, mat);
      shaft.scale.set(1, f.len, 0.85);
      shaft.position.y = 0.24 * f.len;
      fg.add(shaft);
      const tip = new THREE.Mesh(c.tipGeo, mat);
      tip.position.y = 0.49 * f.len;
      fg.add(tip);
      grp.add(fg);
    });

    // 側向張開大拇指
    const thumbG = new THREE.Group();
    thumbG.position.set(-0.34, -0.06, 0.02);
    thumbG.rotation.z = 0.76;
    const tShaft = new THREE.Mesh(c.thumbGeo, mat);
    tShaft.position.y = 0.19;
    thumbG.add(tShaft);
    const tTip = new THREE.Mesh(c.tipGeo, mat);
    tTip.scale.setScalar(1.12);
    tTip.position.y = 0.38;
    thumbG.add(tTip);
    grp.add(thumbG);

    // 掌心發光金印與背光掌環
    const seal = new THREE.Mesh(c.sealRingGeo, c.goldSealMat);
    seal.position.set(0, -0.04, 0.13);
    grp.add(seal);

    const halo = new THREE.Mesh(c.haloGeo, hMat);
    halo.position.set(0, 0.08, -0.1);
    grp.add(halo);

    grp.scale.setScalar(scale);
    return grp;
  }

  // 【鐵掌翻江】霸氣巨浪罡氣大掌波：巨型立體五指金掌＋翻騰江濤浪壁＋雙層裂空狂風弧！
  function spawnIronPalmWindWave(fromPos, rotY, windDmg, speed) {
    const dir = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).normalize();
    const enraged = Boolean(ironPalmBoss && ironPalmBoss.enraged);
    const grp = new THREE.Group();

    // 1. 中央巨型 3D 立體五指金掌印轟推向前！
    const giantPalm = createGoldenPalmSealMesh(enraged, 2.35);
    giantPalm.position.set(0, 1.05, 0.85);
    grp.add(giantPalm);

    // 2. 翻江倒海巨型青碧浪濤拱壁（左右張開 7.4m 寬的滔天江浪！）
    const waveMat = new THREE.MeshBasicMaterial({
      color: enraged ? 0xff4b38 : 0x26e6d4,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const foamMat = new THREE.MeshBasicMaterial({
      color: enraged ? 0xffe49c : 0xd8fffb,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const waveArcMain = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.42, 10, 28, Math.PI * 0.86), waveMat);
    waveArcMain.rotation.x = Math.PI / 2;
    waveArcMain.rotation.z = Math.PI * 0.07;
    waveArcMain.position.y = 0.25;
    grp.add(waveArcMain);

    // 翻捲高浪弧頂（呈現大浪拍岸翻江之勢！）
    const waveCrest = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 8, 24, Math.PI * 0.78), foamMat);
    waveCrest.rotation.x = Math.PI * 0.34;
    waveCrest.rotation.z = Math.PI * 0.11;
    waveCrest.position.set(0, 1.35, -0.35);
    grp.add(waveCrest);

    // 3. 雙層赤金／耀金破空狂風刃弧（霸氣撕裂地表！）
    const windMat = new THREE.MeshBasicMaterial({
      color: enraged ? 0xff2b45 : 0xffc838,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const windBladeOuter = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.2, 8, 26, Math.PI * 0.9), windMat);
    windBladeOuter.rotation.x = Math.PI / 2;
    windBladeOuter.rotation.z = Math.PI * 0.05;
    windBladeOuter.position.y = 0.95;
    grp.add(windBladeOuter);

    const windDisc = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 4.15, 28, 1, Math.PI * 0.08, Math.PI * 0.84),
      new THREE.MeshBasicMaterial({
        color: enraged ? 0xff6242 : 0x52fff0,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    windDisc.rotation.x = -Math.PI / 2;
    windDisc.position.y = -0.75;
    grp.add(windDisc);

    // 4. 掌背後高速旋轉罡氣光輪
    const vortexRing = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 2.05, 16),
      foamMat
    );
    vortexRing.position.set(0, 1.05, -0.45);
    grp.add(vortexRing);
    grp.userData.vortexRing = vortexRing;

    const start = new THREE.Vector3(fromPos.x + dir.x * 1.9, fromPos.y + 1.2, fromPos.z + dir.z * 1.9);
    grp.position.copy(start);
    grp.rotation.y = rotY;
    scene.add(grp);

    enemyProjectiles.push({
      kind: 'iron_wind',
      label: '鐵掌翻江・狂風波',
      mesh: grp,
      pos: start,
      dir,
      speed,
      damage: windDmg,
      life: 1.4,
      maxLife: 1.4,
      hitPlayer: false,
      hitZombies: new Set()
    });
  }

  function fireIronPalmStrike(targetPos, prioZ, palmDmg, windDmg, reach, windSpeed) {
    AUDIO.palmStrike();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.78);
    const enraged = Boolean(ironPalmBoss && ironPalmBoss.enraged);
    const fwd = new THREE.Vector3(Math.sin(ironPalmBoss.rotY), 0, Math.cos(ironPalmBoss.rotY)).normalize();
    const impactPos = ironPalmBoss.pos.clone().addScaledVector(fwd, 2.8);
    // 三重翻江倒海霸氣爆發環：耀金掌勁＋青碧江濤＋赤金震波！
    spawnRingVfx(impactPos, 0.9, 8.8, enraged ? 0xff2b38 : 0xffc438, 0.62, 0.32);
    spawnRingVfx(impactPos, 0.7, 7.2, enraged ? 0xff7838 : 0x32f0e0, 0.56, 0.95);
    spawnRingVfx(impactPos, 0.5, 5.2, 0xfff4c2, 0.44, 1.6);
    spawnSparkBurst(new THREE.Vector3(impactPos.x, impactPos.y + 1.5, impactPos.z), enraged ? 0xff4d5c : 0xffd24c, 26, 13.5);
    spawnSparkBurst(new THREE.Vector3(impactPos.x, impactPos.y + 1.2, impactPos.z), enraged ? 0xffa842 : 0x52fff0, 18, 11.5);

    for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
      const z = allyZombies[zi];
      if (z.alive && Math.hypot(z.pos.x - ironPalmBoss.pos.x, z.pos.z - ironPalmBoss.pos.z) <= reach) {
        damageAllyZombie(z, palmDmg, '鐵掌翻江・本體重掌');
      }
    }
    const distP = Math.hypot(player.pos.x - ironPalmBoss.pos.x, player.pos.z - ironPalmBoss.pos.z);
    if (!player.dead && distP <= reach && Math.abs(player.pos.y - ironPalmBoss.pos.y) <= 3.6) {
      damagePlayer(palmDmg, '鐵掌翻江・本體重掌');
    }
    // 同時推出霸氣翻江巨掌浪濤波（遠距額外 100 傷害，狂化 200 傷害！）
    spawnIronPalmWindWave(ironPalmBoss.pos, ironPalmBoss.rotY, windDmg, windSpeed);
  }

  function spawnMyriadSwordBatch(bossPos, targetPos, batchCount, damagePerSword, speed) {
    const enraged = Boolean(ironPalmBoss && ironPalmBoss.enraged);
    const baseAim = Math.atan2(targetPos.x - bossPos.x, targetPos.z - bossPos.z);
    for (let i = 0; i < batchCount; i++) {
      const sideX = Math.cos(baseAim);
      const sideZ = -Math.sin(baseAim);
      const fanOff = (i - (batchCount - 1) / 2) * 0.85;
      const start = new THREE.Vector3(
        bossPos.x + sideX * fanOff - Math.sin(baseAim) * 1.8,
        bossPos.y + 2.4 + (i % 3) * 0.95,
        bossPos.z + sideZ * fanOff - Math.cos(baseAim) * 1.8
      );
      const aimPt = new THREE.Vector3(
        targetPos.x + (Math.random() - 0.5) * 3.8,
        targetPos.y + 1.15,
        targetPos.z + (Math.random() - 0.5) * 3.8
      );
      const dir = aimPt.sub(start).normalize();

      const grp = createMyriadFlyingSwordMesh(enraged, 1.05);
      grp.position.copy(start);
      grp.lookAt(start.clone().add(dir));
      scene.add(grp);

      enemyProjectiles.push({
        kind: 'myriad_sword',
        label: '鐵掌翻江・萬劍歸宗',
        mesh: grp,
        pos: start,
        dir,
        speed,
        damage: damagePerSword,
        life: 1.85,
        hitPlayer: false,
        hitZombies: new Set()
      });
    }
  }

  function damageIronPalmBoss(dmg, isCrit = false) {
    if (!ironPalmBoss || !ironPalmBoss.alive || ironPalmBoss.inSky) return;
    if (!ironPalmBoss.engaged) { ironPalmBoss.engaged = true; if (!ironPalmBoss.state || ironPalmBoss.state === 'idle') { ironPalmBoss.state = 'chase'; ironPalmBoss.skillGapTimer = 0.85; } }
    ironPalmBoss.hp -= dmg;
    ironPalmBoss.hitFlash = 0.14;
    ironPalmBoss.hitsTakenSinceRetreat += 1;
    AUDIO.hit(isCrit);
    spawnSparkBurst(
      new THREE.Vector3(ironPalmBoss.pos.x, ironPalmBoss.pos.y + 1.8, ironPalmBoss.pos.z),
      isCrit ? 0xffd25a : 0xff7c38,
      isCrit ? 12 : 7,
      6.8
    );
    addFloatingText(
      new THREE.Vector3(ironPalmBoss.pos.x, ironPalmBoss.pos.y + 3.9, ironPalmBoss.pos.z),
      `${dmg}${isCrit ? '!' : ''}`,
      isCrit ? '#ffd859' : '#ffcf88',
      isCrit ? 24 : 18
    );

    // 血量剩餘 20%（<= 4000 血）時觸發「嗑藥變強」過場動畫（攻擊力/移速/攻速全部 2 倍！）
    if (!ironPalmBoss.enrageTriggered && ironPalmBoss.hp > 0 && ironPalmBoss.hp <= ironPalmBoss.maxHp * ironPalmBoss.cfg.enrageHpRatio) {
      ironPalmBoss.enrageTriggered = true;
      startPillEnrageCutscene();
      updateBossHUD();
      return;
    }

    if (ironPalmBoss.hp <= 0) {
      ironPalmBoss.hp = 0;
      ironPalmBoss.alive = false;
      ironPalmBoss.engaged = false;
      ironPalmBoss.inSky = false;
      cleanupIronPalmSkillMeshes();
      ironPalmBoss.respawnTimer = 50;
      updateBossHUD();
      startBossDefeatCutscene('iron_palm', ironPalmBoss.pos, ironPalmBoss, () => {
        AUDIO.bossVictory();
        spawnRingVfx(ironPalmBoss.pos, 1.0, 18.0, 0xffd24c, 0.95, 0.4);
        spawnSparkBurst(new THREE.Vector3(ironPalmBoss.pos.x, ironPalmBoss.pos.y + 1.8, ironPalmBoss.pos.z), 0xffd24c, 42, 13);
        if (!state.ironPalmShacklesBroken) {
          startShackleBreakCutscene('iron_palm_double', () => onIronPalmDefeated(true));
        } else {
          onIronPalmDefeated(false);
        }
      });
    }
    updateBossHUD();
  }

  function startPillEnrageCutscene() {
    clearHeldInputs();
    closeModals();
    cleanupIronPalmSkillMeshes();
    pillEnrageAnim.active = true;
    pillEnrageAnim.timer = 0;
    pillEnrageAnim.erupted = false;

    const cinema = document.getElementById('cinema-overlay');
    const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
    const sub = document.getElementById('cinema-subtitle');
    if (cinema) cinema.classList.remove('hidden');
    if (topBar) topBar.textContent = '✦ 禁 藥 狂 化 ・ 雙 倍 暴 走 ✦';
    if (sub) sub.textContent = '漕幫大當家・鐵掌翻江氣血僅餘兩成，獰笑掏出仙門走私血金丹仰頭吞下：「逼我吃禁藥……全都去死吧！！」';
    AUDIO.bossCharge(true);
  }

  function updatePillEnrageCutscene(dt, elapsed) {
    pillEnrageAnim.timer += dt;
    const t = pillEnrageAnim.timer;
    const sub = document.getElementById('cinema-subtitle');
    const md = ironPalmBoss.meshData;

    md.root.position.copy(ironPalmBoss.pos);
    md.root.rotation.y = ironPalmBoss.rotY;
    window.Entities3D.animateIronPalmBoss(
      md,
      { state: 'pill_enrage', moving: false, enraged: pillEnrageAnim.erupted, phasePct: Math.min(1, t / 2.2) },
      dt,
      elapsed
    );

    const a = ironPalmBoss.rotY + 0.4 + t * 0.5;
    camera.position.lerp(
      new THREE.Vector3(
        ironPalmBoss.pos.x + Math.sin(a) * 8.2,
        ironPalmBoss.pos.y + 2.8,
        ironPalmBoss.pos.z + Math.cos(a) * 8.2
      ),
      Math.min(1, dt * 7)
    );
    camera.lookAt(ironPalmBoss.pos.x, ironPalmBoss.pos.y + 1.8, ironPalmBoss.pos.z);

    if (t >= 1.35 && !pillEnrageAnim.erupted) {
      pillEnrageAnim.erupted = true;
      ironPalmBoss.enraged = true;
      AUDIO.pillEnrage();
      camCtrl.shakeIntensity = 1.25;
      spawnRingVfx(ironPalmBoss.pos, 1.0, 22.0, 0xff2b38, 0.95, 0.5);
      spawnSparkBurst(new THREE.Vector3(ironPalmBoss.pos.x, ironPalmBoss.pos.y + 1.8, ironPalmBoss.pos.z), 0xff3b2f, 40, 14);
      if (sub) sub.textContent = '轟——！！血金丹藥力轟然炸開！鐵掌翻江【攻擊力 ×2】【移動速度 ×2】【攻擊速度 ×2】！！';
    }

    if (t >= 2.95) {
      pillEnrageAnim.active = false;
      const cinema = document.getElementById('cinema-overlay');
      const topBar = document.querySelector('#cinema-overlay .cinema-bar.top');
      if (cinema) cinema.classList.add('hidden');
      if (topBar) topBar.textContent = '✦ 決 殺 處 決 ✦';
      ironPalmBoss.state = 'chase';
      ironPalmBoss.stateTimer = 0;
      ironPalmBoss.skillGapTimer = 0.45;
      showToast('🔥 鐵掌翻江嗑藥狂化！全傷害／移速／攻速全面翻倍（×2）！', 'warn');
      updateBossHUD();
    }
  }

  function onIronPalmDefeated(justBrokeShackles = false) {
    state.ironPalmDefeated = (state.ironPalmDefeated || 0) + 1;
    gainExp(ironPalmBoss.cfg.exp, ironPalmBoss.cfg.name);
    gainSpiritStones(900, ironPalmBoss.pos);
    const drop = DATA.rollBossDrop();
    spawnLootOrb(ironPalmBoss.pos, drop);
    const r = DATA.RARITIES[drop.rarity];
    markUnsaved();
    if (justBrokeShackles) {
      showToast(
        '⛓️ 連破兩道枷鎖（共 11 道 · 全屬性 +220%）！【金・大金塊】達大成（最高 9 倍傷害與 9 倍體積）！',
        'gold'
      );
      showToast('⚔️ 獲得傳說級仙劍【翻江鎮雲劍】（攻擊 +50%）並習得絕學【如來佛掌】（按 K 裝備 · 快捷鍵 N）！', 'gold');
      openBossRewardsModal({
        kicker: '⛓️ 連破兩道枷鎖（共 11 道 · 全屬性 +220%）',
        title: '擊敗【鐵掌翻江】獲得新能力！',
        subtitle: '漕幫總舵易主，前方通往【大河河岸】與浩瀚大河水域的結界已然破除！',
        rewards: [
          {
            abilityId: 'buddha_palm',
            icon: '🖐️',
            name: '如來佛掌',
            badge: '✨ 新獲得能力',
            desc: '消耗 110 能量躍空召喚遮天巨型純金佛掌從天緩壓轟落，引爆 16m 超大衝擊波造成 6.5 倍基礎傷害（冷卻 12 秒 · 快捷鍵 N / 槽位 1~5）！'
          },
          {
            abilityId: 'giant_gold_block',
            icon: '🟨',
            name: '金・大金塊 → 大成（9 倍威力＆體積）',
            badge: '⬆️ 能力大成進階',
            isUpgrade: true,
            desc: '大金塊達大成境界！滿蓄力傷害與體積上限全面提升至 9 倍，遠程投擲引爆毀天滅地！'
          },
          {
            icon: '⚔️',
            name: '傳說仙劍【翻江鎮雲劍】',
            badge: '⚔️ 必得傳說武器',
            desc: '已收入裝備行囊（按 B 開啟裝備欄穿戴），提供傳說級攻擊力 +50% 加成！'
          }
        ],
        footerHtml: `同時掉落戰利品：<strong style="color:${r.color}">【${r.name}】${drop.name}</strong> ＆ +900 💎靈石！`
      });
    } else {
      showToast(`🖐️ 再次斬殺【漕幫大當家・鐵掌翻江】！掉落【${r.name}】${drop.name}！`, 'loot');
    }
    updateHUD();
  }

  function updateIronPalmBoss(dt, elapsed) {
    if (!ironPalmBoss) return;
    if (!ironPalmBoss.alive) {
      ironPalmBoss.respawnTimer -= dt;
      if (ironPalmBoss.respawnTimer <= 0) {
        resetIronPalmBoss();
      }
      return;
    }

    const md = ironPalmBoss.meshData;
    const mult = ironPalmBoss.enraged ? 2.0 : 1.0; // 嗑藥狂化：攻/速/攻速全部 ×2！
    if (ironPalmBoss.rootedTimer > 0) ironPalmBoss.rootedTimer = Math.max(0, ironPalmBoss.rootedTimer - dt);
    if (ironPalmBoss.slowTimer > 0) ironPalmBoss.slowTimer = Math.max(0, ironPalmBoss.slowTimer - dt);
    if (ironPalmBoss.hitFlash > 0) {
      ironPalmBoss.hitFlash -= dt;
      md.flashMaterials.forEach((mat) => mat.emissive.setHex(ironPalmBoss.hitFlash > 0 ? 0xcc4411 : 0x000000));
    }

    const dxP = player.pos.x - ironPalmBoss.pos.x;
    const dzP = player.pos.z - ironPalmBoss.pos.z;
    const distP = Math.hypot(dxP, dzP);
    const inDockArena = player.pos.z <= -1164;

    if (!ironPalmBoss.engaged) {
      window.Entities3D.animateIronPalmBoss(md, { state: 'idle', moving: false, enraged: false, phasePct: 0 }, dt, elapsed);
      if (!player.dead && inDockArena && distP <= ironPalmBoss.cfg.aggroRange) {
        ironPalmBoss.engaged = true;
        ironPalmBoss.state = 'chase';
        ironPalmBoss.skillGapTimer = 0.9;
        AUDIO.palmStrike();
        showToast('🖐️ 遭遇第二章大 Boss【漕幫大當家・鐵掌翻江】（20000 血）！', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || !inDockArena || distP > ironPalmBoss.cfg.leashRange) {
      resetIronPalmBoss();
      return;
    }

    const rooted = ironPalmBoss.rootedTimer > 0;
    const slowMult = ironPalmBoss.slowTimer > 0 ? 0.55 : 1.0;
    const prioZ = findPriorityZombieTarget(ironPalmBoss.pos, 64, (z) => z.pos.z <= -1164);
    const targetPos = prioZ ? prioZ.pos : player.pos;
    const tdx = targetPos.x - ironPalmBoss.pos.x;
    const tdz = targetPos.z - ironPalmBoss.pos.z;
    const tDist = Math.hypot(tdx, tdz);

    const skills = ironPalmBoss.cfg.skills;
    let moving = false;
    let animState = 'idle';
    let phasePct = 0;

    if (ironPalmBoss.state === 'chase') {
      ironPalmBoss.rotY = Math.atan2(tdx, tdz);
      if (!rooted && tDist > 4.4) {
        const inv = 1 / Math.max(0.001, tDist);
        ironPalmBoss.pos.x += tdx * inv * ironPalmBoss.cfg.moveSpeed * mult * slowMult * dt;
        ironPalmBoss.pos.z += tdz * inv * ironPalmBoss.cfg.moveSpeed * mult * slowMult * dt;
        moving = true;
      }

      ironPalmBoss.skillGapTimer -= dt * mult;
      if (!rooted && ironPalmBoss.hitsTakenSinceRetreat >= ironPalmBoss.cfg.retreatHitThreshold) {
        ironPalmBoss.hitsTakenSinceRetreat = 0;
        const away = new THREE.Vector3(ironPalmBoss.pos.x - targetPos.x, 0, ironPalmBoss.pos.z - targetPos.z);
        if (away.lengthSq() < 0.01) away.set(0, 0, -1);
        away.normalize();
        ironPalmBoss.retreatStart.copy(ironPalmBoss.pos);
        ironPalmBoss.retreatTarget.set(
          Math.max(-46, Math.min(46, ironPalmBoss.pos.x + away.x * skills.backflipRetreat.distance)),
          2.0,
          Math.max(-1244, Math.min(-1176, ironPalmBoss.pos.z + away.z * skills.backflipRetreat.distance))
        );
        ironPalmBoss.state = 'retreat';
        ironPalmBoss.stateTimer = 0;
        AUDIO.dash();
      } else if (ironPalmBoss.skillGapTimer <= 0) {
        const pool = ['iron_palm', 'myriad_swords', 'hundred_palms', 'buddha_palm'];
        if (!rooted) pool.push('blink_palm', 'retreat');
        const filtered = pool.filter((sk) => sk !== ironPalmBoss.lastSkill);
        const pick = filtered[Math.floor(Math.random() * filtered.length)] || 'iron_palm';
        ironPalmBoss.lastSkill = pick;

        if (pick === 'iron_palm') {
          ironPalmBoss.state = 'iron_palm';
          ironPalmBoss.stateTimer = 0;
          ironPalmBoss.palmHitDone = false;
          AUDIO.bossCharge(false);
        } else if (pick === 'myriad_swords') {
          ironPalmBoss.state = 'charge_myriad';
          ironPalmBoss.stateTimer = 0;
          ironPalmBoss.myriadWavesLeft = 9; // 9 波 × 9 把 = 精確 81 把劍！
          ironPalmBoss.myriadWaveTimer = 0;
          AUDIO.myriadSwordsSummon();

          // 身後展開宏偉【萬劍歸宗・雙層劍輪大陣】（27 把精雕仙俠飛劍＋雙旋轉劍陣法輪，發射時精確射出全部 81 把實體仙劍！）
          cleanupIronPalmSkillMeshes();
          const halo = new THREE.Group();
          const enragedNow = Boolean(ironPalmBoss.enraged);
          const ringMat = new THREE.MeshBasicMaterial({
            color: enragedNow ? 0xff3b52 : 0xffd24c,
            transparent: true,
            opacity: 0.68,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          const outerArr = new THREE.Mesh(new THREE.RingGeometry(4.65, 4.95, 36), ringMat);
          outerArr.position.set(0, 3.6, -2.2);
          halo.add(outerArr);
          const innerArr = new THREE.Mesh(new THREE.RingGeometry(2.65, 2.88, 12), ringMat);
          innerArr.position.set(0, 3.6, -2.15);
          halo.add(innerArr);

          const swordWheel = new THREE.Group();
          swordWheel.position.set(0, 3.6, -1.9);
          for (let k = 0; k < 27; k++) {
            const ang = (k / 27) * Math.PI * 2;
            const ringIdx = k % 3;
            const rad = 2.4 + ringIdx * 1.15;
            const sw = createMyriadFlyingSwordMesh(enragedNow, 0.92 + ringIdx * 0.1);
            sw.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, ringIdx * 0.22);
            sw.rotation.z = ang - Math.PI / 2;
            swordWheel.add(sw);
          }
          halo.add(swordWheel);
          halo.userData.swordWheel = swordWheel;
          halo.userData.outerArr = outerArr;
          halo.userData.innerArr = innerArr;
          halo.position.copy(ironPalmBoss.pos);
          halo.rotation.y = ironPalmBoss.rotY;
          scene.add(halo);
          ironPalmBoss.myriadHaloGroup = halo;
          showToast('⚔️ 鐵掌翻江施展【萬劍歸宗】——身後劍輪展開，81 把仙劍萬劍齊發！', 'warn');
        } else if (pick === 'blink_palm') {
          const tRot = prioZ ? prioZ.rotY : player.rotY;
          const bx = Math.max(-46, Math.min(46, targetPos.x - Math.sin(tRot) * 3.0));
          const bz = Math.max(-1244, Math.min(-1176, targetPos.z - Math.cos(tRot) * 3.0));
          spawnSparkBurst(ironPalmBoss.pos, 0xffb838, 16, 8);
          ironPalmBoss.pos.set(bx, world.getHeightAt(bx, bz), bz);
          ironPalmBoss.rotY = Math.atan2(targetPos.x - ironPalmBoss.pos.x, targetPos.z - ironPalmBoss.pos.z);
          ironPalmBoss.state = 'blink_palm';
          ironPalmBoss.stateTimer = 0;
          AUDIO.wolfBlink();
          spawnRingVfx(ironPalmBoss.pos, 0.6, 5.2, 0xff4d3b, 0.36, 0.3);
          showToast('⚠️ 鐵掌翻江瞬身至你背後——即將轟出【鐵掌翻江】！', 'warn');
        } else if (pick === 'buddha_palm') {
          ironPalmBoss.state = 'buddha_leap';
          ironPalmBoss.stateTimer = 0;
          ironPalmBoss.inSky = true;
          ironPalmBoss.buddhaTarget.copy(targetPos);
          AUDIO.dash();
          spawnRingVfx(ironPalmBoss.pos, 0.8, 7.5, 0xffd24c, 0.6, 0.4);
          showToast('🖐️ 鐵掌翻江飛上高空化作【如來佛掌】（30 米超廣範圍 · 700 傷）！快拉開距離或閃避！', 'warn');
        } else if (pick === 'hundred_palms') {
          ironPalmBoss.state = 'charge_hundred';
          ironPalmBoss.stateTimer = 0;
          cleanupIronPalmSkillMeshes();
          const cPos = targetPos.clone();
          const r = skills.hundredPalms.ringRadius;
          const enragedNow = Boolean(ironPalmBoss.enraged);
          spawnRingVfx(cPos, 0.8, r, enragedNow ? 0xff3b52 : 0xffd24c, 0.72, 0.25);
          for (let k = 0; k < skills.hundredPalms.count; k++) {
            const ang = (k / skills.hundredPalms.count) * Math.PI * 2;
            const px = cPos.x + Math.cos(ang) * r;
            const pz = cPos.z + Math.sin(ang) * r;
            const py = world.getHeightAt(px, pz) + 1.65;
            const palm = createGoldenPalmSealMesh(enragedNow, 1.18);
            palm.position.set(px, py, pz);
            palm.lookAt(cPos.x, py, cPos.z);
            scene.add(palm);
            ironPalmBoss.hundredPalmsList.push({ mesh: palm, pos: new THREE.Vector3(px, py, pz), center: cPos.clone() });
          }
          AUDIO.bossCharge(false);
          showToast('🖐️ 鐵掌翻江施展【百掌朝宗】——20 道立體五指金掌印圍成一圈朝你拍擊！', 'warn');
        } else {
          const away = new THREE.Vector3(ironPalmBoss.pos.x - targetPos.x, 0, ironPalmBoss.pos.z - targetPos.z);
          if (away.lengthSq() < 0.01) away.set(0, 0, -1);
          away.normalize();
          ironPalmBoss.retreatStart.copy(ironPalmBoss.pos);
          ironPalmBoss.retreatTarget.set(
            Math.max(-46, Math.min(46, ironPalmBoss.pos.x + away.x * skills.backflipRetreat.distance)),
            2.0,
            Math.max(-1244, Math.min(-1176, ironPalmBoss.pos.z + away.z * skills.backflipRetreat.distance))
          );
          ironPalmBoss.state = 'retreat';
          ironPalmBoss.stateTimer = 0;
          AUDIO.dash();
        }
      }
    } else if (ironPalmBoss.state === 'iron_palm') {
      animState = 'iron_palm';
      ironPalmBoss.stateTimer += dt * mult;
      const dur = skills.ironPalmRiver.windup;
      phasePct = Math.min(1, ironPalmBoss.stateTimer / dur);
      ironPalmBoss.rotY = Math.atan2(tdx, tdz);
      if (!ironPalmBoss.palmHitDone && phasePct >= 0.56) {
        ironPalmBoss.palmHitDone = true;
        fireIronPalmStrike(
          targetPos,
          prioZ,
          Math.round(skills.ironPalmRiver.palmDamage * mult),
          Math.round(skills.ironPalmRiver.windDamage * mult),
          skills.ironPalmRiver.palmReach,
          skills.ironPalmRiver.windSpeed
        );
      }
      if (ironPalmBoss.stateTimer >= dur) {
        ironPalmBoss.state = 'recover';
        ironPalmBoss.stateTimer = 0;
      }
    } else if (ironPalmBoss.state === 'blink_palm') {
      animState = 'iron_palm';
      ironPalmBoss.stateTimer += dt * mult;
      ironPalmBoss.rotY = Math.atan2(tdx, tdz);
      if (ironPalmBoss.stateTimer >= skills.blinkIronPalm.delayAfterBlink) {
        fireIronPalmStrike(
          targetPos,
          prioZ,
          Math.round(skills.blinkIronPalm.palmDamage * mult),
          Math.round(skills.blinkIronPalm.windDamage * mult),
          skills.blinkIronPalm.palmReach,
          skills.ironPalmRiver.windSpeed
        );
        ironPalmBoss.state = 'recover';
        ironPalmBoss.stateTimer = 0;
      }
    } else if (ironPalmBoss.state === 'charge_myriad') {
      animState = 'myriad_swords';
      ironPalmBoss.stateTimer += dt * mult;
      ironPalmBoss.rotY = Math.atan2(tdx, tdz);
      if (ironPalmBoss.myriadHaloGroup) {
        ironPalmBoss.myriadHaloGroup.position.copy(ironPalmBoss.pos);
        ironPalmBoss.myriadHaloGroup.rotation.y = ironPalmBoss.rotY;
        if (ironPalmBoss.myriadHaloGroup.userData.swordWheel) {
          ironPalmBoss.myriadHaloGroup.userData.swordWheel.rotation.z += dt * 2.2;
        }
        if (ironPalmBoss.myriadHaloGroup.userData.outerArr) {
          ironPalmBoss.myriadHaloGroup.userData.outerArr.rotation.z -= dt * 1.6;
        }
        if (ironPalmBoss.myriadHaloGroup.userData.innerArr) {
          ironPalmBoss.myriadHaloGroup.userData.innerArr.rotation.z += dt * 3.1;
        }
      }
      if (ironPalmBoss.stateTimer >= skills.myriadSwords.chargeTime) {
        ironPalmBoss.state = 'fire_myriad';
        ironPalmBoss.stateTimer = 0;
        ironPalmBoss.myriadWaveTimer = 0;
      }
    } else if (ironPalmBoss.state === 'fire_myriad') {
      animState = 'myriad_swords';
      ironPalmBoss.rotY = Math.atan2(tdx, tdz);
      if (ironPalmBoss.myriadHaloGroup) {
        ironPalmBoss.myriadHaloGroup.position.copy(ironPalmBoss.pos);
        ironPalmBoss.myriadHaloGroup.rotation.y = ironPalmBoss.rotY;
        if (ironPalmBoss.myriadHaloGroup.userData.swordWheel) {
          ironPalmBoss.myriadHaloGroup.userData.swordWheel.rotation.z += dt * 4.5;
        }
      }
      ironPalmBoss.myriadWaveTimer -= dt * mult;
      if (ironPalmBoss.myriadWaveTimer <= 0 && ironPalmBoss.myriadWavesLeft > 0) {
        ironPalmBoss.myriadWavesLeft -= 1;
        ironPalmBoss.myriadWaveTimer = 0.11;
        AUDIO.metalSpikeLaunch();
        spawnMyriadSwordBatch(
          ironPalmBoss.pos,
          targetPos,
          9, // 9 波 × 9 把 = 整整 81 把劍！
          Math.round(skills.myriadSwords.damagePerSword * mult),
          skills.myriadSwords.speed
        );
      }
      if (ironPalmBoss.myriadWavesLeft <= 0) {
        cleanupIronPalmSkillMeshes();
        ironPalmBoss.state = 'recover';
        ironPalmBoss.stateTimer = 0;
      }
    } else if (ironPalmBoss.state === 'charge_hundred') {
      animState = 'hundred_palms';
      ironPalmBoss.stateTimer += dt * mult;
      ironPalmBoss.rotY = Math.atan2(tdx, tdz);
      if (ironPalmBoss.stateTimer >= skills.hundredPalms.chargeTime) {
        AUDIO.palmStrike();
        const dmg = Math.round(skills.hundredPalms.damagePerPalm * mult);
        ironPalmBoss.hundredPalmsList.forEach((hp) => {
          const dir = hp.center.clone().sub(hp.pos).setY(0).normalize();
          enemyProjectiles.push({
            kind: 'mini_palm',
            label: '鐵掌翻江・百掌朝宗',
            mesh: hp.mesh,
            pos: hp.pos.clone(),
            dir,
            speed: skills.hundredPalms.speed,
            damage: dmg,
            life: 0.95,
            hitPlayer: false,
            hitZombies: new Set()
          });
        });
        ironPalmBoss.hundredPalmsList = [];
        ironPalmBoss.state = 'recover';
        ironPalmBoss.stateTimer = 0;
      }
    } else if (ironPalmBoss.state === 'buddha_leap') {
      ironPalmBoss.stateTimer += dt * mult;
      const p = Math.min(1, ironPalmBoss.stateTimer / skills.buddhaPalm.leapDuration);
      ironPalmBoss.pos.y = 2.0 + p * 28.0;
      if (p >= 1) {
        ironPalmBoss.meshData.root.visible = false; // 身化大金掌！
        ironPalmBoss.buddhaTarget.copy(targetPos);
        spawnBuddhaPalmDrop(
          ironPalmBoss.buddhaTarget,
          'boss',
          skills.buddhaPalm.radius, // 30.0m = 毒寡婦黑霧 20m 的 1.5 倍！
          Math.round(skills.buddhaPalm.damage * mult),
          skills.buddhaPalm.hoverDuration / mult,
          skills.buddhaPalm.slamDuration
        );
        ironPalmBoss.state = 'buddha_wait';
        ironPalmBoss.stateTimer = 0;
      }
    } else if (ironPalmBoss.state === 'buddha_wait') {
      ironPalmBoss.stateTimer += dt;
      const totalWait = skills.buddhaPalm.hoverDuration / mult + skills.buddhaPalm.slamDuration + 0.35;
      if (ironPalmBoss.stateTimer >= totalWait) {
        ironPalmBoss.inSky = false;
        ironPalmBoss.meshData.root.visible = true;
        ironPalmBoss.pos.set(
          Math.max(-46, Math.min(46, ironPalmBoss.buddhaTarget.x)),
          2.0,
          Math.max(-1244, Math.min(-1176, ironPalmBoss.buddhaTarget.z))
        );
        ironPalmBoss.state = 'recover';
        ironPalmBoss.stateTimer = 0;
      }
      updateBossHUD();
      return;
    } else if (ironPalmBoss.state === 'retreat') {
      animState = 'retreat';
      ironPalmBoss.stateTimer += dt * mult;
      const dur = skills.backflipRetreat.duration;
      phasePct = Math.min(1, ironPalmBoss.stateTimer / dur);
      ironPalmBoss.pos.lerpVectors(ironPalmBoss.retreatStart, ironPalmBoss.retreatTarget, phasePct);
      ironPalmBoss.pos.y = 2.0 + Math.sin(phasePct * Math.PI) * 3.4;
      if (phasePct >= 1) {
        ironPalmBoss.pos.y = 2.0;
        ironPalmBoss.state = 'recover';
        ironPalmBoss.stateTimer = 0;
      }
    } else if (ironPalmBoss.state === 'recover') {
      ironPalmBoss.stateTimer += dt * mult;
      if (ironPalmBoss.stateTimer >= 0.8) {
        ironPalmBoss.state = 'chase';
        ironPalmBoss.skillGapTimer = 0.85;
      }
    }

    if (ironPalmBoss.state !== 'buddha_leap' && ironPalmBoss.state !== 'retreat') {
      ironPalmBoss.pos.x = Math.max(-48, Math.min(48, ironPalmBoss.pos.x));
      ironPalmBoss.pos.z = Math.max(-1246, Math.min(-1174, ironPalmBoss.pos.z));
      world.resolveCollision(ironPalmBoss.pos, 1.1);
      ironPalmBoss.pos.y = world.getHeightAt(ironPalmBoss.pos.x, ironPalmBoss.pos.z);
    }

    md.root.position.copy(ironPalmBoss.pos);
    md.root.rotation.y = ironPalmBoss.rotY;
    window.Entities3D.animateIronPalmBoss(
      md,
      { state: animState, moving, enraged: ironPalmBoss.enraged, phasePct },
      dt,
      elapsed
    );
    updateBossHUD();
  }

  function updateIronPrisonsAndEnemyProjectiles(dt, elapsed = 0) {
    // 0. 更新千面鬼＆玩家【黑毒粉】黑霧毒域
    for (let i = blackMistClouds.length - 1; i >= 0; i--) {
      const bm = blackMistClouds[i];
      bm.life -= dt;
      const fade = Math.min(1, bm.life / 1.2);
      bm.baseDisc.material.opacity = 0.44 * fade;
      bm.outerRing.material.opacity = 0.68 * fade;
      bm.outerRing.rotation.z -= dt * 0.9;
      bm.puffs.forEach((pf) => {
        pf.mesh.position.y = pf.baseY + Math.sin(elapsed * 2.4 + pf.phase) * 0.35;
        pf.mesh.material.opacity = 0.36 * fade;
      });

      if (bm.life > 0) {
        if (bm.owner === 'boss') {
          if (!player.dead && Math.hypot(player.pos.x - bm.pos.x, player.pos.z - bm.pos.z) <= bm.radius && (player.pos.y - bm.pos.y) <= 4.5) {
            player.blackMistTimer = Math.max(player.blackMistTimer, 2.5);
          }
          bm.tickTimer += dt;
          if (bm.tickTimer >= 1.0) {
            bm.tickTimer -= 1.0;
            for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
              const z = allyZombies[zi];
              if (z.alive && Math.hypot(z.pos.x - bm.pos.x, z.pos.z - bm.pos.z) <= bm.radius) {
                damageAllyZombie(z, bm.dps, '千面鬼・黑毒粉');
              }
            }
          }
        } else if (bm.owner === 'player') {
          // 玩家的黑毒粉：每秒對範圍內敵人造成 25 傷害並附加緩速！
          const slowAll = (e) => {
            if (e && e.alive && Math.hypot(e.pos.x - bm.pos.x, e.pos.z - bm.pos.z) <= bm.radius) {
              e.slowTimer = Math.max(e.slowTimer || 0, 1.5);
            }
          };
          mobs.forEach(slowAll);
          slowAll(boss);
          slowAll(corpseDaoist);
          slowAll(bloodWolfKing);
          slowAll(thousandFaces);
          slowAll(poisonWidow);
          slowAll(ironPalmBoss);

          bm.tickTimer += dt;
          if (bm.tickTimer >= 1.0) {
            bm.tickTimer -= 1.0;
            mobs.forEach((m) => {
              if (m.alive && Math.abs(m.pos.y - bm.pos.y) <= 3.2 && Math.hypot(m.pos.x - bm.pos.x, m.pos.z - bm.pos.z) <= bm.radius) damageMob(m, bm.dps, false);
            });
            summonedCorpses.forEach((c) => {
              if (c.alive && Math.hypot(c.pos.x - bm.pos.x, c.pos.z - bm.pos.z) <= bm.radius) damageSummonedCorpse(c, bm.dps, false);
            });
            if (boss && boss.alive && Math.hypot(boss.pos.x - bm.pos.x, boss.pos.z - bm.pos.z) <= bm.radius + 1.5) damageBoss(bm.dps, false);
            if (corpseDaoist && corpseDaoist.alive && Math.hypot(corpseDaoist.pos.x - bm.pos.x, corpseDaoist.pos.z - bm.pos.z) <= bm.radius + 1.5) damageCorpseDaoist(bm.dps, false);
            if (bloodWolfKing && bloodWolfKing.alive && Math.hypot(bloodWolfKing.pos.x - bm.pos.x, bloodWolfKing.pos.z - bm.pos.z) <= bm.radius + 2.0) damageBloodWolfKing(bm.dps, false);
            if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && Math.hypot(thousandFaces.pos.x - bm.pos.x, thousandFaces.pos.z - bm.pos.z) <= bm.radius + 1.5) damageThousandFaces(bm.dps, false);
            if (poisonWidow && poisonWidow.alive && Math.hypot(poisonWidow.pos.x - bm.pos.x, poisonWidow.pos.z - bm.pos.z) <= bm.radius + 1.5) damagePoisonWidow(bm.dps, false);
            if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && Math.hypot(ironPalmBoss.pos.x - bm.pos.x, ironPalmBoss.pos.z - bm.pos.z) <= bm.radius + 2.0) damageIronPalmBoss(bm.dps, false);
            if (bloodWolfGod && bloodWolfGod.alive && Math.hypot(bloodWolfGod.pos.x - bm.pos.x, bloodWolfGod.pos.z - bm.pos.z) <= bm.radius + 2.0) {
              bloodWolfGod.slowTimer = Math.max(bloodWolfGod.slowTimer || 0, 1.4);
              damageBloodWolfGod(bm.dps, false);
            }
            if (giantTurtleBoss && giantTurtleBoss.alive && Math.hypot(giantTurtleBoss.pos.x - bm.pos.x, giantTurtleBoss.pos.z - bm.pos.z) <= bm.radius + 4.2) {
              giantTurtleBoss.slowTimer = Math.max(giantTurtleBoss.slowTimer || 0, 1.4);
              damageGiantTurtleBoss(bm.dps, false);
            }
            if (waterKingBoss && waterKingBoss.alive && Math.hypot(waterKingBoss.pos.x - bm.pos.x, waterKingBoss.pos.z - bm.pos.z) <= bm.radius + 2.4) {
              waterKingBoss.slowTimer = Math.max(waterKingBoss.slowTimer || 0, 1.4);
              damageWaterKingBoss(bm.dps, false);
            }
            if (zhaoWujiBoss && zhaoWujiBoss.alive && Math.abs(zhaoWujiBoss.pos.y - bm.pos.y) <= 3.6 && Math.hypot(zhaoWujiBoss.pos.x - bm.pos.x, zhaoWujiBoss.pos.z - bm.pos.z) <= bm.radius + 2.2) {
              zhaoWujiBoss.slowTimer = Math.max(zhaoWujiBoss.slowTimer || 0, 1.4);
              damageZhaoWujiBoss(bm.dps, false);
            }
            if (namelessSoulBoss && namelessSoulBoss.alive && Math.abs(namelessSoulBoss.pos.y - bm.pos.y) <= 3.6 && Math.hypot(namelessSoulBoss.pos.x - bm.pos.x, namelessSoulBoss.pos.z - bm.pos.z) <= bm.radius + 2.4) {
              namelessSoulBoss.slowTimer = Math.max(namelessSoulBoss.slowTimer || 0, 1.4);
              damageNamelessSoulBoss(bm.dps, false);
            }
            ancientWaterSouls.forEach((as) => {
              if (as.alive && Math.hypot(as.pos.x - bm.pos.x, as.pos.z - bm.pos.z) <= bm.radius + 1.2) {
                damageAncientWaterSoul(as, bm.dps, false);
              }
            });
            summonedBloodWolves.forEach((sw) => {
              if (sw.alive && Math.hypot(sw.pos.x - bm.pos.x, sw.pos.z - bm.pos.z) <= bm.radius + 1.0) {
                sw.slowTimer = Math.max(sw.slowTimer || 0, 1.4);
                damageSummonedBloodWolf(sw, bm.dps, false);
              }
            });
          }
        }
      }

      if (bm.life <= 0) {
        scene.remove(bm.group);
        blackMistClouds.splice(i, 1);
      }
    }

    // 1. 更新【金・鐵陣】3D 鐵刺牢籠升降動畫
    for (let i = ironPrisons.length - 1; i >= 0; i--) {
      const ip = ironPrisons[i];
      ip.life -= dt;
      const elapsedLife = ip.maxLife - ip.life;
      if (elapsedLife < 0.14) {
        ip.group.scale.y = Math.min(1, elapsedLife / 0.14);
      } else if (ip.life < 0.25) {
        ip.group.scale.y = Math.max(0.01, ip.life / 0.25);
      } else {
        ip.group.scale.y = 1;
      }
      ip.baseRing.rotation.z += dt * 1.4;

      if (ip.life <= 0) {
        scene.remove(ip.group);
        ironPrisons.splice(i, 1);
      }
    }

    // 2. 更新敵方投射物：血狼王三連血爪飛刃 / 毒寡婦【飛毒】(射落御劍) / 毒寡婦【十連小飛刀】(30傷+5持續)
    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = enemyProjectiles[i];
      ep.life -= dt;
      if (ep.kind === 'flying_venom' && !player.dead) {
        // 飛毒微幅空中追蹤御劍目標，確保準確將御劍玩家射落！
        const aim = new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z);
        const desired = aim.sub(ep.pos).normalize();
        ep.dir.lerp(desired, Math.min(1, dt * 6.5)).normalize();
        ep.mesh.lookAt(ep.pos.clone().add(ep.dir));
      }
      ep.pos.addScaledVector(ep.dir, ep.speed * dt);
      ep.mesh.position.copy(ep.pos);
      if (ep.kind === 'iron_wind') {
        const prog = ep.maxLife ? 1 - Math.max(0, ep.life / ep.maxLife) : 0;
        const sc = 1 + prog * 0.36;
        ep.mesh.scale.set(sc, sc * 0.95, sc);
        if (ep.mesh.userData && ep.mesh.userData.vortexRing) {
          ep.mesh.userData.vortexRing.rotation.z += dt * 7.5;
        }
      }

      let hit = false;
      const isSingleHit = ep.kind === 'flying_venom' || ep.kind === 'poison_dagger' || ep.kind === 'myriad_sword' || ep.kind === 'mini_palm' || ep.kind === 'water_blade' || ep.kind === 'giant_water_blade' || ep.kind === 'disciple_sword_bolt';
      const hitRadius =
        ep.kind === 'giant_water_blade'
          ? 5.2
          : ep.kind === 'iron_wind' || ep.kind === 'zhao_shockwave'
          ? 3.6
          : ep.kind === 'poison_dagger' || ep.kind === 'myriad_sword' || ep.kind === 'mini_palm' || ep.kind === 'water_blade' || ep.kind === 'disciple_sword_bolt'
          ? 1.65
          : ep.kind === 'flying_venom'
          ? 2.1
          : 2.3;

      for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
        const z = allyZombies[zi];
        if (!z.alive || ep.hitZombies.has(z)) continue;
        if (Math.hypot(z.pos.x - ep.pos.x, z.pos.z - ep.pos.z) < hitRadius && Math.abs((z.pos.y + 1.0) - ep.pos.y) < 2.6) {
          ep.hitZombies.add(z);
          damageAllyZombie(z, ep.damage, ep.label || '血狼王・血爪三連擊');
          hit = true;
          if (isSingleHit) {
            ep.life = 0;
            break;
          }
        }
      }
      if (ep.life > 0 && !ep.hitPlayer && !player.dead) {
        const pDist = Math.hypot(player.pos.x - ep.pos.x, player.pos.z - ep.pos.z);
        const hDiff = Math.abs((player.pos.y + 1.1) - ep.pos.y);
        if (pDist < hitRadius && hDiff < (ep.kind === 'flying_venom' ? 2.4 : 2.6)) {
          ep.hitPlayer = true;
          if (ep.kind === 'flying_venom') {
            if (player.swordFlight) {
              player.swordFlight = false;
              player.flightAltOffset = 0;
              player.flipTimer = 0.25;
              camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.72);
              spawnRingVfx(player.pos, 0.6, 5.2, 0x35ff8a, 0.55, 0.4);
              addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.8, player.pos.z), '☠️ 飛毒落劍！', '#35ff8a', 22);
              showToast('☠️ 遭毒寡婦【飛毒】貫穿靈劍！已被強行射落地面！', 'warn');
            }
            damagePlayer(ep.damage, ep.label);
            ep.life = 0;
          } else if (ep.kind === 'poison_dagger') {
            damagePlayer(ep.damage, ep.label);
            player.daggerPoisonTimer = Math.max(player.daggerPoisonTimer, ep.dotDuration || 5.0);
            player.daggerPoisonStacks = Math.min(10, (player.daggerPoisonStacks || 0) + 1);
            addFloatingText(
              new THREE.Vector3(player.pos.x, player.pos.y + 2.6, player.pos.z),
              `🗡️ 劇毒 +${ep.dotDps || 5}/秒 (${player.daggerPoisonStacks}層)`,
              '#5effa0',
              16
            );
            ep.life = 0;
          } else {
            damagePlayer(ep.damage, ep.label || '血狼王・血爪三連擊');
            if (isSingleHit) ep.life = 0;
          }
          hit = true;
        }
      }

      if (hit) {
        spawnSparkBurst(ep.pos, ep.kind === 'poison_dagger' || ep.kind === 'flying_venom' ? 0x35ff8a : ep.kind === 'myriad_sword' || ep.kind === 'mini_palm' || ep.kind === 'iron_wind' ? 0xffd24c : 0xff2238, 8, 7);
      }
      if (ep.life <= 0) {
        scene.remove(ep.mesh);
        enemyProjectiles.splice(i, 1);
      }
    }

    // 3. 更新水鬼製造的地板緩速水攤
    for (let i = waterPuddles.length - 1; i >= 0; i--) {
      const wp = waterPuddles[i];
      wp.life -= dt;
      const fade = Math.min(1, wp.life / 1.2);
      wp.disc.material.opacity = 0.52 * fade;
      wp.rim.material.opacity = 0.72 * fade;
      wp.rim.rotation.z += dt * 1.1;
      if (wp.life > 0 && !player.dead && Math.hypot(player.pos.x - wp.pos.x, player.pos.z - wp.pos.z) <= wp.radius && Math.abs(player.pos.y - wp.pos.y) <= 2.4) {
        player.waterSlowTimer = Math.max(player.waterSlowTimer || 0, 1.2);
      }
      if (wp.life <= 0) {
        scene.remove(wp.group);
        waterPuddles.splice(i, 1);
      }
    }

    // 4. 更新【如來神掌】從天緩慢威壓降落＆觸地衝擊波大爆炸！
    for (let i = buddhaPalmDrops.length - 1; i >= 0; i--) {
      const bp = buddhaPalmDrops[i];
      if (bp.lotusHalo) bp.lotusHalo.rotation.y += dt * 1.9;
      if (bp.raysGroup) bp.raysGroup.rotation.y -= dt * 1.3;
      if (bp.teleRing) bp.teleRing.rotation.z += dt * 1.2;

      if (bp.hoverTimer > 0) {
        bp.hoverTimer -= dt;
        bp.palmGroup.position.y = bp.startY + Math.sin(elapsed * 5.5) * 0.45;
      } else if (!bp.slammed) {
        bp.slamT += dt / bp.slamDur;
        const p = Math.min(1, bp.slamT);
        // 沉重緩慢的蒼穹威壓降落曲線（先緩慢壓境，最後重磅轟落！）
        const ease = p * p * (0.38 + 0.62 * p);
        const targetGroundY = bp.landPos.y + bp.palmScale * 0.32;
        bp.palmGroup.position.y = bp.startY * (1 - ease) + targetGroundY * ease;

        // 下降過程不斷散發金色氣壓波與微震，霸氣十足！
        if (bp.beamMat) bp.beamMat.opacity = 0.22 + p * 0.28;
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.12 + p * 0.25);
        bp.windTick = (bp.windTick || 0) + dt;
        if (bp.windTick >= 0.24) {
          bp.windTick = 0;
          spawnRingVfx(bp.palmGroup.position, bp.palmScale * 0.7, bp.radius * 0.72, 0xffe066, 0.36, 0.4);
        }

        if (p >= 1) {
          bp.slammed = true;
          AUDIO.buddhaPalmSlam();
          camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, bp.owner === 'boss' ? 1.75 : 1.38);
          if (bp.skyBeam) scene.remove(bp.skyBeam);
          scene.remove(bp.teleRing);
          scene.remove(bp.teleFill);

          // 觸地瞬間引爆遮天衝擊波大爆炸！
          spawnBuddhaPalmExplosion(bp.landPos, bp.radius, bp.owner === 'boss');

          if (bp.owner === 'boss') {
            for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
              const z = allyZombies[zi];
              if (z.alive && Math.hypot(z.pos.x - bp.landPos.x, z.pos.z - bp.landPos.z) <= bp.radius) {
                damageAllyZombie(z, bp.damage, '鐵掌翻江・如來佛掌');
              }
            }
            if (!player.dead && Math.hypot(player.pos.x - bp.landPos.x, player.pos.z - bp.landPos.z) <= bp.radius) {
              damagePlayer(bp.damage, '鐵掌翻江・如來佛掌');
            }
          } else {
            const hitR = (pos, extra) => Math.abs(pos.y - bp.landPos.y) <= 4.2 && Math.hypot(pos.x - bp.landPos.x, pos.z - bp.landPos.z) <= bp.radius + extra;
            mobs.forEach((m) => { if (m.alive && hitR(m.pos, 1.0)) damageMob(m, bp.damage, true); });
            summonedCorpses.forEach((c) => { if (c.alive && hitR(c.pos, 1.0)) damageSummonedCorpse(c, bp.damage, true); });
            if (boss && boss.alive && hitR(boss.pos, 1.8)) damageBoss(bp.damage, true);
            if (corpseDaoist && corpseDaoist.alive && hitR(corpseDaoist.pos, 1.5)) damageCorpseDaoist(bp.damage, true);
            if (bloodWolfKing && bloodWolfKing.alive && hitR(bloodWolfKing.pos, 2.2)) damageBloodWolfKing(bp.damage, true);
            if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && hitR(thousandFaces.pos, 1.6)) damageThousandFaces(bp.damage, true);
            if (poisonWidow && poisonWidow.alive && hitR(poisonWidow.pos, 1.6)) damagePoisonWidow(bp.damage, true);
            if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && hitR(ironPalmBoss.pos, 2.2)) damageIronPalmBoss(bp.damage, true);
            if (bloodWolfGod && bloodWolfGod.alive && hitR(bloodWolfGod.pos, 2.2)) damageBloodWolfGod(bp.damage, true);
            if (giantTurtleBoss && giantTurtleBoss.alive && hitR(giantTurtleBoss.pos, 4.4)) damageGiantTurtleBoss(bp.damage, true);
            if (waterKingBoss && waterKingBoss.alive && hitR(waterKingBoss.pos, 2.6)) damageWaterKingBoss(bp.damage, true);
            if (zhaoWujiBoss && zhaoWujiBoss.alive && hitR(zhaoWujiBoss.pos, 2.4)) damageZhaoWujiBoss(bp.damage, true);
            if (namelessSoulBoss && namelessSoulBoss.alive && hitR(namelessSoulBoss.pos, 2.6)) damageNamelessSoulBoss(bp.damage, true);
            if (arrayElderBoss && arrayElderBoss.alive && hitR(arrayElderBoss.pos, 2.6)) damageArrayElderBoss(bp.damage, true);
            elderClones.forEach((cl) => { if (cl.alive && hitR(cl.pos, 2.0)) damageElderClone(cl, bp.damage, true); });
            ancientWaterSouls.forEach((as) => { if (as.alive && hitR(as.pos, 1.3)) damageAncientWaterSoul(as, bp.damage, true); });
            summonedBloodWolves.forEach((sw) => { if (sw.alive && hitR(sw.pos, 1.0)) damageSummonedBloodWolf(sw, bp.damage, true); });
          }
        }
      } else {
        bp.lingerTimer -= dt;
        const fade = Math.max(0.01, bp.lingerTimer / 1.15);
        if (fade < 0.45) {
          bp.palmGroup.scale.setScalar(bp.palmScale * (fade / 0.45));
        }
        if (bp.lingerTimer <= 0) {
          scene.remove(bp.palmGroup);
          buddhaPalmDrops.splice(i, 1);
        }
      }
    }
  }

  function onBossDefeated(justBrokeFirstShackle = false) {
    state.bossDefeatedCount += 1;

    AUDIO.bossVictory();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.55);
    spawnRingVfx(boss.pos, 1.0, 12.0, 0xffd25a, 0.9, 0.3);
    spawnSparkBurst(boss.pos, 0xffcc4d, 26, 9.5);

    gainExp(boss.cfg.exp, boss.cfg.name);
    gainSpiritStones(120, boss.pos);

    // 打敗 Boss 掉落：95% 史詩 / 4% 傳說 / 1% 神話
    const bossDrop = DATA.rollBossDrop();
    spawnLootOrb(boss.pos, bossDrop);

    // 獲得刀疤劉收藏的武功秘籍《御劍術》！
    const unlockedSwordFlightNow = !state.swordFlightUnlocked;
    if (unlockedSwordFlightNow) {
      state.swordFlightUnlocked = true;
      unlockAbility('sword_flight', true);
      markUnsaved();
    }

    // 首次擊敗必得無法刪除的遺物飾品「焦黑玉佩」（史詩 能量 +35%）
    if (!state.hasScorchedJade) {
      state.hasScorchedJade = true;
      const relic = DATA.createScorchedJadePendant();
      addItemToInventory(relic, false);
      state._hiddenShackles.unlockedCount = Math.max(state._hiddenShackles.unlockedCount, 1);
      markUnsaved();
      openRelicVictoryModal(relic, bossDrop, unlockedSwordFlightNow, justBrokeFirstShackle);
    } else {
      const r = DATA.RARITIES[bossDrop.rarity];
      showToast(`⚔️ 再次斬殺【刀疤劉】！戰利品【${r.name}】${bossDrop.name} 已掉落於地面！`, 'gold');
    }
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 玩家受擊與死亡重生
  // --------------------------------------------------------------------------
  function damagePlayer(amount, sourceName = '') {
    if (playerHeavenSplitAnim.active && !playerHeavenSplitAnim.impacted) return;
    if (player.dead || player.invulnTimer > 0) return;
    if (state.authorOverrides && state.authorOverrides.godMode) {
      addFloatingText(
        new THREE.Vector3(player.pos.x, player.pos.y + 2.4, player.pos.z),
        '無敵免疫',
        '#ffe066',
        16
      );
      return;
    }
    // 狼變身獨立狼身血條機制：狼身承受傷害，死了立刻自動變回人形（人形不死），並進入 30 秒冷卻！
    if (player.wolfForm) {
      player.wolfHp -= amount;
      player.hurtFlash = 0.22;
      AUDIO.playerHurt();
      camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.24);
      addFloatingText(
        new THREE.Vector3(player.pos.x, player.pos.y + 2.2, player.pos.z),
        `-${amount}（狼身）`,
        '#ff8599',
        19
      );
      if (player.wolfHp <= 0) {
        exitWolfForm(true);
      } else {
        updateHUD();
      }
      return;
    }

    player.hp -= amount;
    player.hurtFlash = 0.25;
    AUDIO.playerHurt();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.28);
    addFloatingText(
      new THREE.Vector3(player.pos.x, player.pos.y + 2.4, player.pos.z),
      `-${amount}`,
      '#ff5555',
      20
    );

    if (player.hp <= 0) {
      player.hp = 0;
      player.dead = true;
      player.respawnTimer = 2.8;
      const overlay = document.getElementById('death-overlay');
      if (overlay) overlay.classList.remove('hidden');
      showToast(`遭【${sourceName || '敵人'}】重創！即將在青石枯井處重聚氣息……`, 'warn');
    }
    updateHUD();
  }

  function respawnPlayer() {
    const stats = getComputedStats();
    player.dead = false;
    player.hp = stats.maxHp;
    player.energy = stats.maxEnergy;
    player.pos.set(world.SPAWN_POINT.x, world.getHeightAt(world.SPAWN_POINT.x, world.SPAWN_POINT.z), world.SPAWN_POINT.z);
    player.rotY = Math.PI;
    player.invulnTimer = 1.5;
    player.miasmaTimer = 0;
    player.miasmaTickTimer = 0;
    player.blackMistTimer = 0;
    player.blackMistTickTimer = 0;
    player.poisonWindTimer = 0;
    player.poisonWindTickTimer = 0;
    player.daggerPoisonTimer = 0;
    player.daggerPoisonTickTimer = 0;
    player.daggerPoisonStacks = 0;
    player.waterSlowTimer = 0;
    player.bloodBleedTimer = 0;
    player.bloodBleedTickTimer = 0;
    player.waterWalk = false;
    player.waterSinkTimer = 0;
    player.knockbackTimer = 0;
    stopWaterBeam();
    if (player.wolfForm) exitWolfForm(false);
    const bleedEl = document.getElementById('blood-bleed-overlay');
    if (bleedEl) bleedEl.classList.add('hidden');
    const miasmaEl = document.getElementById('miasma-overlay');
    if (miasmaEl) miasmaEl.classList.add('hidden');
    const bmEl = document.getElementById('black-mist-overlay');
    if (bmEl) bmEl.classList.add('hidden');
    const pwEl = document.getElementById('poison-wind-overlay');
    if (pwEl) pwEl.classList.add('hidden');
    const dpEl = document.getElementById('dagger-poison-overlay');
    if (dpEl) dpEl.classList.add('hidden');
    const wsEl = document.getElementById('water-slow-overlay');
    if (wsEl) wsEl.classList.add('hidden');

    if (boss && boss.alive && boss.engaged) {
      resetBossForFight();
    }
    if (corpseDaoist && corpseDaoist.alive && corpseDaoist.engaged) {
      resetCorpseDaoist();
    }
    if (bloodWolfKing && bloodWolfKing.alive && bloodWolfKing.engaged) {
      resetBloodWolfKing();
    }
    if (bloodWolfGod && bloodWolfGod.alive && bloodWolfGod.engaged) {
      resetBloodWolfGod();
    }
    if (thousandFaces && thousandFaces.alive && thousandFaces.engaged) {
      resetThousandFaces();
    }
    if (poisonWidow && poisonWidow.alive && poisonWidow.engaged) {
      resetPoisonWidow();
    }
    if (ironPalmBoss && ironPalmBoss.alive && ironPalmBoss.engaged) {
      resetIronPalmBoss();
    }
    if (giantTurtleBoss && giantTurtleBoss.alive && giantTurtleBoss.engaged) {
      resetGiantTurtleBoss();
    }
    clearEnemyProjectilesAndPrisons();

    const overlay = document.getElementById('death-overlay');
    if (overlay) overlay.classList.add('hidden');
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 玩家攻擊與靈氣武學
  // --------------------------------------------------------------------------
  function consumeEnergy(cost) {
    if (state.authorOverrides && state.authorOverrides.infiniteEnergy) return true;
    if (player.energy < cost) return false;
    player.energy -= cost;
    return true;
  }

  function performBasicAttack() {
    if (player.dead || activeModal) return;
    // 若裝備【海皇・傳奇三叉戟】，連點兩下（340ms 內）直接將三叉戟猛擲出去並自動迴旋飛回！
    const nowMs = performance.now();
    if (isPlayerWieldingTrident() && !player.wolfForm) {
      if (nowMs - (player.lastAtkClickTime || 0) <= 340 && !playerTridentFly && player.tridentThrowCooldown <= 0) {
        player.lastAtkClickTime = 0;
        if (performTridentBoomerangThrow()) return;
      }
      player.lastAtkClickTime = nowMs;
    }
    if (player.attackCooldown > 0) return;
    const atkCost = DATA.PLAYER_BASE.basicAttackCost;
    if (!consumeEnergy(atkCost)) {
      showToast(`能量不足（揮劍需要 ${atkCost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();

    const stats = getComputedStats();
    player.attackCooldown = 0.34;
    player.attackTimer = 0.28;
    player.comboStep = (player.comboStep + 1) % 3;
    player.comboResetTimer = 1.3;

    const isThirdHit = player.comboStep === 0;
    const dmg = Math.round(stats.attack * (isThirdHit ? 1.35 : 1.0));
    if (player.wolfForm) {
      AUDIO.clawSlash(isThirdHit);
      spawnClawMarkVfx(player.pos, player.rotY, isThirdHit ? 1.55 : 1.15, 0xff4d66);
    } else {
      AUDIO.swordSwing(player.comboStep);
    }

    // 揮劍時微幅踏步前衝，打擊手感更流暢
    const forward = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
    player.pos.addScaledVector(forward, isThirdHit ? 0.52 : 0.26);
    world.resolveCollision(player.pos, 0.5);

    // 雙層流光斬擊弧隨段數與身上穿戴武器品階流光變換色澤！
    const md = player.meshData;
    if (!player.wolfForm) {
      const wCol = md.weaponSlashColor || 0xffe082;
      const wInCol = md.weaponSlashInnerColor || 0xfff5cf;
      md.slashOuter.material.opacity = isThirdHit ? 0.94 : 0.72;
      md.slashInner.material.opacity = isThirdHit ? 0.98 : 0.78;
      md.slashOuter.material.color.setHex(isThirdHit && !state.equipped.weapon ? 0xffae33 : wCol);
      md.slashInner.material.color.setHex(wInCol);
      md.slashGroup.rotation.y = 0;
      if (player.comboStep === 1) {
        md.slashGroup.rotation.set(0.06, -0.52, 0.14);
      } else if (player.comboStep === 2) {
        md.slashGroup.rotation.set(-0.08, 0.52, -0.26);
      } else {
        md.slashGroup.rotation.set(-0.42, 0, Math.PI * 0.44);
      }
      // 神話級長劍專屬技能：每一劍皆順勢斬出一道貫穿赤金神話劍氣！
      if (isPlayerWieldingPanguAxe()) {
        spawnPanguSwingAxeWave(stats, isThirdHit, player.comboStep);
      } else if (isPlayerWieldingMythicSword()) {
        spawnMythicSwingSwordWave(stats, isThirdHit, player.comboStep);
      }
    }

    const reach = isThirdHit ? 4.4 : 3.7;
    let hitAny = false;

    const checkHit = (targetPos, targetRadius, onHit) => {
      if (Math.abs(targetPos.y - player.pos.y) > 3.2) return;
      const toTarget = new THREE.Vector3(targetPos.x - player.pos.x, 0, targetPos.z - player.pos.z);
      const dist = toTarget.length();
      if (dist <= reach + targetRadius) {
        if (dist < 1.3 || forward.dot(toTarget.normalize()) > -0.18) {
          onHit();
          hitAny = true;
        }
      }
    };

    mobs.forEach((m) => {
      if (m.alive) checkHit(m.pos, 0.88, () => damageMob(m, dmg, isThirdHit));
    });
    summonedCorpses.forEach((c) => {
      if (c.alive) checkHit(c.pos, 0.85, () => damageSummonedCorpse(c, dmg, isThirdHit));
    });

    if (boss && boss.alive) {
      checkHit(boss.pos, 1.75, () => damageBoss(dmg, isThirdHit));
    }
    if (corpseDaoist && corpseDaoist.alive) {
      checkHit(corpseDaoist.pos, 1.35, () => damageCorpseDaoist(dmg, isThirdHit));
    }
    if (bloodWolfKing && bloodWolfKing.alive) {
      checkHit(bloodWolfKing.pos, 2.2, () => damageBloodWolfKing(dmg, isThirdHit));
    }
    if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished) {
      checkHit(thousandFaces.pos, 1.45, () => damageThousandFaces(dmg, isThirdHit));
    }
    if (poisonWidow && poisonWidow.alive) {
      checkHit(poisonWidow.pos, 1.45, () => damagePoisonWidow(dmg, isThirdHit));
    }
    if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky) {
      checkHit(ironPalmBoss.pos, 2.0, () => damageIronPalmBoss(dmg, isThirdHit));
    }
    if (bloodWolfGod && bloodWolfGod.alive) {
      checkHit(bloodWolfGod.pos, 3.6, () => damageBloodWolfGod(dmg, isThirdHit));
    }
    if (giantTurtleBoss && giantTurtleBoss.alive) {
      checkHit(giantTurtleBoss.pos, 4.4, () => damageGiantTurtleBoss(dmg, isThirdHit));
    }
    if (waterKingBoss && waterKingBoss.alive) {
      checkHit(waterKingBoss.pos, 2.5, () => damageWaterKingBoss(dmg, isThirdHit));
    }
    if (zhaoWujiBoss && zhaoWujiBoss.alive) {
      checkHit(zhaoWujiBoss.pos, 2.2, () => damageZhaoWujiBoss(dmg, isThirdHit));
    }
    if (namelessSoulBoss && namelessSoulBoss.alive) {
      checkHit(namelessSoulBoss.pos, 2.4, () => damageNamelessSoulBoss(dmg, isThirdHit));
    }
    if (arrayElderBoss && arrayElderBoss.alive) {
      checkHit(arrayElderBoss.pos, 2.4, () => damageArrayElderBoss(dmg, isThirdHit));
    }
    elderClones.forEach((cl) => {
      if (cl.alive) checkHit(cl.pos, 2.0, () => damageElderClone(cl, dmg, isThirdHit));
    });
    ancientWaterSouls.forEach((as) => {
      if (as.alive) checkHit(as.pos, 1.2, () => damageAncientWaterSoul(as, dmg, isThirdHit));
    });
    // 揮劍敲響山頂【青雲古鐘】！
    if (world && world.BELL_PEAK_CENTER) {
      const bc = world.BELL_PEAK_CENTER;
      if (Math.hypot(bc.x - player.pos.x, bc.z - player.pos.z) <= 7.8 && Math.abs(player.pos.y - world.getHeightAt(bc.x, bc.z)) <= 7.5) {
        strikeQingyunBell(player.pos);
      }
    }
    summonedBloodWolves.forEach((sw) => {
      if (sw.alive) checkHit(sw.pos, 0.95, () => damageSummonedBloodWolf(sw, dmg, isThirdHit));
    });

    updateHUD();
  }

  function performSwordWave() {
    if (player.dead || activeModal || player.skillSlashCooldown > 0) return;
    const cost = DATA.PLAYER_BASE.skillSlashCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（需要 ${cost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();
    const stats = getComputedStats();
    player.skillSlashCooldown = 2.6;
    player.castingTimer = 0.34;
    AUDIO.swordWave();

    const dir = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();
    const arc = Math.PI * 0.85;
    // 外層容器對齊玩家面朝方向（+Z 為飛行前方，-Z 為朝向玩家）
    const waveGroup = new THREE.Group();
    const arcPlane = new THREE.Group();
    arcPlane.rotation.x = Math.PI / 2; // 使 arcPlane 的 +Y 對應 +Z（劍氣鋒刃朝前、凹陷面朝玩家）

    const waveColor = (player.meshData && player.meshData.weaponSlashColor) || 0xffd15c;
    const waveOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.14, 10, 26, arc),
      new THREE.MeshBasicMaterial({ color: waveColor, transparent: true, opacity: 0.95 })
    );
    waveOuter.rotation.z = Math.PI / 2 - arc / 2;
    arcPlane.add(waveOuter);

    const waveCore = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.06, 8, 22, arc * 0.88),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    waveCore.rotation.z = Math.PI / 2 - (arc * 0.88) / 2;
    arcPlane.add(waveCore);

    const waveGlow = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.62, 26, 1, Math.PI / 2 - arc / 2, arc),
      new THREE.MeshBasicMaterial({
        color: waveColor,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    arcPlane.add(waveGlow);

    waveGroup.add(arcPlane);
    waveGroup.rotation.y = player.rotY;
    const startPos = player.pos.clone().addScaledVector(dir, 1.2);
    startPos.y += 1.22;
    waveGroup.position.copy(startPos);
    scene.add(waveGroup);

    projectiles.push({
      mesh: waveGroup,
      pos: startPos,
      altOffset: player.flightAltOffset || 0,
      dir,
      speed: 25,
      damage: Math.round(stats.attack * 2.2),
      life: 0.78,
      hitIds: new Set()
    });
    updateHUD();
  }

  function performQiBurst() {
    if (player.dead || activeModal || player.skillBurstCooldown > 0) return;
    const cost = DATA.PLAYER_BASE.skillBurstCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（需要 ${cost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();
    const stats = getComputedStats();
    player.skillBurstCooldown = 6.0;
    player.castingTimer = 0.36;
    AUDIO.qiBurst();
    camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.25);

    const dmg = Math.round(stats.attack * 2.8);
    const radius = 6.5;
    spawnRingVfx(player.pos, 0.7, radius, 0xffd25c, 0.55, 0.3);
    spawnRingVfx(player.pos, 0.4, radius * 0.62, 0xfff3b8, 0.42, 0.85);
    spawnSparkBurst(player.pos, 0xffe082, 22, 9.2);

    const heal = Math.round(stats.maxHp * 0.12);
    player.hp = Math.min(stats.maxHp, player.hp + heal);
    addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.6, player.pos.z), `+${heal} 氣血`, '#7dff9e', 17);

    mobs.forEach((m) => {
      if (m.alive && Math.abs(m.pos.y - player.pos.y) <= 3.4 && Math.hypot(m.pos.x - player.pos.x, m.pos.z - player.pos.z) <= radius) {
        damageMob(m, dmg, true);
      }
    });
    summonedCorpses.forEach((c) => {
      if (c.alive && Math.abs(c.pos.y - player.pos.y) <= 5.0 && Math.hypot(c.pos.x - player.pos.x, c.pos.z - player.pos.z) <= radius) {
        damageSummonedCorpse(c, dmg, true);
      }
    });
    if (boss && boss.alive && Math.abs(boss.pos.y - player.pos.y) <= 5.5 && Math.hypot(boss.pos.x - player.pos.x, boss.pos.z - player.pos.z) <= radius + 1.4) {
      damageBoss(dmg, true);
    }
    if (corpseDaoist && corpseDaoist.alive && Math.abs(corpseDaoist.pos.y - player.pos.y) <= 5.5 && Math.hypot(corpseDaoist.pos.x - player.pos.x, corpseDaoist.pos.z - player.pos.z) <= radius + 1.2) {
      damageCorpseDaoist(dmg, true);
    }
    if (bloodWolfKing && bloodWolfKing.alive && Math.abs(bloodWolfKing.pos.y - player.pos.y) <= 5.8 && Math.hypot(bloodWolfKing.pos.x - player.pos.x, bloodWolfKing.pos.z - player.pos.z) <= radius + 1.8) {
      damageBloodWolfKing(dmg, true);
    }
    if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && Math.abs(thousandFaces.pos.y - player.pos.y) <= 5.5 && Math.hypot(thousandFaces.pos.x - player.pos.x, thousandFaces.pos.z - player.pos.z) <= radius + 1.4) {
      damageThousandFaces(dmg, true);
    }
    if (poisonWidow && poisonWidow.alive && Math.abs(poisonWidow.pos.y - player.pos.y) <= 5.5 && Math.hypot(poisonWidow.pos.x - player.pos.x, poisonWidow.pos.z - player.pos.z) <= radius + 1.4) {
      damagePoisonWidow(dmg, true);
    }
    if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && Math.abs(ironPalmBoss.pos.y - player.pos.y) <= 6.0 && Math.hypot(ironPalmBoss.pos.x - player.pos.x, ironPalmBoss.pos.z - player.pos.z) <= radius + 2.0) {
      damageIronPalmBoss(dmg, true);
    }
    if (bloodWolfGod && bloodWolfGod.alive && Math.abs(bloodWolfGod.pos.y - player.pos.y) <= 6.0 && Math.hypot(bloodWolfGod.pos.x - player.pos.x, bloodWolfGod.pos.z - player.pos.z) <= radius + 2.0) {
      damageBloodWolfGod(dmg, true);
    }
    if (giantTurtleBoss && giantTurtleBoss.alive && Math.abs(giantTurtleBoss.pos.y - player.pos.y) <= 6.5 && Math.hypot(giantTurtleBoss.pos.x - player.pos.x, giantTurtleBoss.pos.z - player.pos.z) <= radius + 4.4) {
      damageGiantTurtleBoss(dmg, true);
    }
    if (waterKingBoss && waterKingBoss.alive && Math.abs(waterKingBoss.pos.y - player.pos.y) <= 5.5 && Math.hypot(waterKingBoss.pos.x - player.pos.x, waterKingBoss.pos.z - player.pos.z) <= radius + 2.6) {
      damageWaterKingBoss(dmg, true);
    }
    if (zhaoWujiBoss && zhaoWujiBoss.alive && Math.abs(zhaoWujiBoss.pos.y - player.pos.y) <= 3.8 && Math.hypot(zhaoWujiBoss.pos.x - player.pos.x, zhaoWujiBoss.pos.z - player.pos.z) <= radius + 2.2) {
      damageZhaoWujiBoss(dmg, true);
    }
    if (namelessSoulBoss && namelessSoulBoss.alive && Math.abs(namelessSoulBoss.pos.y - player.pos.y) <= 3.8 && Math.hypot(namelessSoulBoss.pos.x - player.pos.x, namelessSoulBoss.pos.z - player.pos.z) <= radius + 2.4) {
      damageNamelessSoulBoss(dmg, true);
    }
    hitArrayElderAndClonesInRadius(player.pos, range + 1.8, dmg, true);
    ancientWaterSouls.forEach((as) => {
      if (as.alive && Math.abs(as.pos.y - player.pos.y) <= 5.5 && Math.hypot(as.pos.x - player.pos.x, as.pos.z - player.pos.z) <= radius + 1.2) {
        damageAncientWaterSoul(as, dmg, true);
      }
    });
    summonedBloodWolves.forEach((sw) => {
      if (sw.alive && Math.abs(sw.pos.y - player.pos.y) <= 5.0 && Math.hypot(sw.pos.x - player.pos.x, sw.pos.z - player.pos.z) <= radius + 0.9) {
        damageSummonedBloodWolf(sw, dmg, true);
      }
    });
    updateHUD();
  }

  // 主動回血：吐納療傷（3 / H 鍵，不可升級，回血量隨裝甲裝備加成增強）
  function performHealSkill() {
    if (player.dead || activeModal || player.skillHealCooldown > 0) return;
    const stats = getComputedStats();
    if (player.hp >= stats.maxHp) {
      showToast('目前氣血已滿，無需吐納療傷。', 'info');
      return;
    }
    const cost = DATA.PLAYER_BASE.healSkillCost;
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（吐納療傷需要 ${cost} 點能量）`, 'warn');
      return;
    }
    AUDIO.unlock();
    player.skillHealCooldown = DATA.PLAYER_BASE.healSkillCooldown;
    player.castingTimer = 0.34;
    AUDIO.heal();

    const healAmt = stats.healSkillValue;
    player.hp = Math.min(stats.maxHp, player.hp + healAmt);
    spawnRingVfx(player.pos, 0.5, 3.2, 0x5ef2a8, 0.62, 0.22);
    spawnRingVfx(player.pos, 0.35, 2.1, 0xc4ffe0, 0.52, 1.15);
    spawnSparkBurst(player.pos, 0x7dffb3, 18, 5.8);
    addFloatingText(
      new THREE.Vector3(player.pos.x, player.pos.y + 2.65, player.pos.z),
      `+${healAmt} 氣血`,
      '#6ef7a8',
      20
    );
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 【初開・金】神通：周身召喚 12 顆小金塊刺射向敵人（總傷害 120、消耗 60 能量）
  // --------------------------------------------------------------------------
  function performMetalSpikes() {
    if (player.dead || activeModal || bossExec.active || shackleAnim.active || wallPunchAnim.active || wolfExec.active) return;
    if (!state.metalAbilityUnlocked) {
      showToast('尚未覺醒【初開・金】神通！打破第一道枷鎖後即可施展。', 'warn');
      return;
    }
    if (player.skillMetalCooldown > 0) return;

    const cost = DATA.PLAYER_BASE.skillMetalCost; // 60 能量
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（【初開・金】萬金飛刺需要 ${cost} 點能量）`, 'warn');
      return;
    }

    AUDIO.unlock();
    AUDIO.metalSpikesSummon();
    player.skillMetalCooldown = DATA.PLAYER_BASE.skillMetalCooldown;
    player.castingTimer = 0.38;

    const stats = getComputedStats();
    const isMaster = Boolean(state.metalAbilityMastered);
    const count = isMaster ? DATA.PLAYER_BASE.skillMetalMasterSpikeCount : DATA.PLAYER_BASE.skillMetalSpikeCount; // 初開 12 顆 / 大成 25 顆
    const baseFloor = isMaster ? DATA.PLAYER_BASE.skillMetalMasterTotalDamage : DATA.PLAYER_BASE.skillMetalTotalDamage;
    const totalMult = isMaster ? DATA.PLAYER_BASE.skillMetalMasterTotalMult : DATA.PLAYER_BASE.skillMetalTotalMult; // 初開 4 倍 / 大成 5 倍基礎傷害！
    const totalDmg = Math.max(baseFloor, Math.round(stats.attack * totalMult));
    const basePerSpike = Math.floor(totalDmg / count);
    const dmgRemainder = totalDmg - basePerSpike * count;

    // 找出周圍 30m 內活著的敵人目標（優先鎖定大殿 Boss、腐屍道人或最近小怪／死屍）
    const candidateTargets = [];
    if (boss && boss.alive && Math.hypot(boss.pos.x - player.pos.x, boss.pos.z - player.pos.z) <= 34) {
      candidateTargets.push({ kind: 'boss', ref: boss });
    }
    if (corpseDaoist && corpseDaoist.alive && Math.hypot(corpseDaoist.pos.x - player.pos.x, corpseDaoist.pos.z - player.pos.z) <= 34) {
      candidateTargets.push({ kind: 'corpse_daoist', ref: corpseDaoist });
    }
    if (bloodWolfKing && bloodWolfKing.alive && Math.hypot(bloodWolfKing.pos.x - player.pos.x, bloodWolfKing.pos.z - player.pos.z) <= 38) {
      candidateTargets.push({ kind: 'blood_wolf_king', ref: bloodWolfKing });
    }
    if (bloodWolfGod && bloodWolfGod.alive && Math.hypot(bloodWolfGod.pos.x - player.pos.x, bloodWolfGod.pos.z - player.pos.z) <= 38) {
      candidateTargets.push({ kind: 'blood_wolf_god', ref: bloodWolfGod });
    }
    if (giantTurtleBoss && giantTurtleBoss.alive && Math.hypot(giantTurtleBoss.pos.x - player.pos.x, giantTurtleBoss.pos.z - player.pos.z) <= 44) {
      candidateTargets.push({ kind: 'giant_turtle', ref: giantTurtleBoss });
    }
    ancientWaterSouls.forEach((as) => {
      if (as.alive && Math.hypot(as.pos.x - player.pos.x, as.pos.z - player.pos.z) <= 36) {
        candidateTargets.push({ kind: 'ancient_soul', ref: as });
      }
    });
    if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && Math.hypot(thousandFaces.pos.x - player.pos.x, thousandFaces.pos.z - player.pos.z) <= 38) {
      candidateTargets.push({ kind: 'thousand_faces', ref: thousandFaces });
    }
    if (poisonWidow && poisonWidow.alive && Math.hypot(poisonWidow.pos.x - player.pos.x, poisonWidow.pos.z - player.pos.z) <= 38) {
      candidateTargets.push({ kind: 'poison_widow', ref: poisonWidow });
    }
    if (zhaoWujiBoss && zhaoWujiBoss.alive && Math.hypot(zhaoWujiBoss.pos.x - player.pos.x, zhaoWujiBoss.pos.z - player.pos.z) <= 44) {
      candidateTargets.push({ kind: 'zhao_wuji', ref: zhaoWujiBoss });
    }
    if (namelessSoulBoss && namelessSoulBoss.alive && Math.hypot(namelessSoulBoss.pos.x - player.pos.x, namelessSoulBoss.pos.z - player.pos.z) <= 46) {
      candidateTargets.push({ kind: 'nameless_soul', ref: namelessSoulBoss });
    }
    if (waterKingBoss && waterKingBoss.alive && Math.hypot(waterKingBoss.pos.x - player.pos.x, waterKingBoss.pos.z - player.pos.z) <= 42) {
      candidateTargets.push({ kind: 'water_king', ref: waterKingBoss });
    }
    if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && Math.hypot(ironPalmBoss.pos.x - player.pos.x, ironPalmBoss.pos.z - player.pos.z) <= 42) {
      candidateTargets.push({ kind: 'iron_palm', ref: ironPalmBoss });
    }
    mobs.forEach((m) => {
      if (m.alive && Math.hypot(m.pos.x - player.pos.x, m.pos.z - player.pos.z) <= 30) {
        candidateTargets.push({ kind: 'mob', ref: m });
      }
    });
    summonedCorpses.forEach((c) => {
      if (c.alive && Math.hypot(c.pos.x - player.pos.x, c.pos.z - player.pos.z) <= 30) {
        candidateTargets.push({ kind: 'corpse', ref: c });
      }
    });
    summonedBloodWolves.forEach((sw) => {
      if (sw.alive && Math.hypot(sw.pos.x - player.pos.x, sw.pos.z - player.pos.z) <= 30) {
        candidateTargets.push({ kind: 'blood_wolf', ref: sw });
      }
    });
    candidateTargets.sort((a, b) => {
      const da = Math.hypot(a.ref.pos.x - player.pos.x, a.ref.pos.z - player.pos.z);
      const db = Math.hypot(b.ref.pos.x - player.pos.x, b.ref.pos.z - player.pos.z);
      return da - db;
    });

    spawnRingVfx(player.pos, 0.8, isMaster ? 5.2 : 3.8, 0xffd24c, 0.48, 1.3);
    addFloatingText(
      new THREE.Vector3(player.pos.x, player.pos.y + 2.8, player.pos.z),
      isMaster ? '【大成・金】25 連萬金飛刺！' : '【初開・金】萬金飛刺！',
      '#ffdf66',
      isMaster ? 22 : 20
    );

    const goldSpikeMat = new THREE.MeshStandardMaterial({
      color: 0xffd866,
      emissive: isMaster ? 0xffb824 : 0xffa61a,
      emissiveIntensity: isMaster ? 1.15 : 0.9,
      metalness: 0.92,
      roughness: 0.16
    });

    for (let i = 0; i < count; i++) {
      // 雕塑尖銳小金塊刺（大成 25 塊採雙環懸浮陣勢！）
      const spikeGrp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldSpikeMat);
      body.scale.set(0.75, 0.75, 1.45);
      spikeGrp.add(body);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 4), goldSpikeMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.34;
      spikeGrp.add(tip);

      const outerRing = isMaster && i >= 12;
      const ringIdx = outerRing ? i - 12 : i;
      const ringTotal = outerRing ? count - 12 : Math.min(count, 12);
      const angle = (ringIdx / ringTotal) * Math.PI * 2 + (outerRing ? 0.24 : 0);
      const orbitRadius = outerRing ? 2.45 : 1.75;
      const heightOff = outerRing ? 1.75 + (ringIdx % 2 === 0 ? 0.45 : -0.15) : 1.2 + (i % 2 === 0 ? 0.55 : -0.15);
      spikeGrp.position.set(
        player.pos.x + Math.cos(angle) * orbitRadius,
        player.pos.y + heightOff,
        player.pos.z + Math.sin(angle) * orbitRadius
      );
      scene.add(spikeGrp);

      // 依序分配目標（若只有單一 Boss 則全部齊刺 Boss！）
      const assigned = candidateTargets.length > 0 ? candidateTargets[i % candidateTargets.length] : null;
      const fallbackDir = new THREE.Vector3(
        Math.sin(player.rotY + (i - (count - 1) / 2) * (isMaster ? 0.04 : 0.065)),
        0,
        Math.cos(player.rotY + (i - (count - 1) / 2) * (isMaster ? 0.04 : 0.065))
      ).normalize();

      metalSpikes.push({
        mesh: spikeGrp,
        orbitAngle: angle,
        orbitRadius,
        heightOff,
        hoverDelay: isMaster ? 0.16 + i * 0.022 : 0.22 + i * 0.036,
        launched: false,
        pos: spikeGrp.position.clone(),
        dir: fallbackDir,
        target: assigned,
        damage: basePerSpike + (i < dmgRemainder ? 1 : 0),
        life: 1.6
      });
    }
    updateHUD();
  }

  // --------------------------------------------------------------------------
  // 召喚殭屍神通：消耗靈魂（完整繼承被擊敗敵人的血量、傷害、攻速與移速！）
  // 敵人皆會優先攻擊玩家的友軍殭屍｜初開限召 1 隻｜30 次大成最多召 3 隻｜耗 130｜CD 15s
  // --------------------------------------------------------------------------
  function pushSoulFromEnemy(cfg) {
    if (!Array.isArray(state.soulQueue)) state.soulQueue = [];
    const base = cfg || DATA.ENEMIES.gang_thug;
    state.soulQueue.push({
      name: base.name || '幫派小弟',
      maxHp: base.maxHp || 100,
      damage: base.damage || 20,
      attackCooldown: base.attackCooldown || 2.0,
      moveSpeed: base.moveSpeed || 4.3,
      attackRange: base.attackRange || 2.3
    });
    state.souls = state.soulQueue.length;
  }

  function popSoulForSummon() {
    if (!Array.isArray(state.soulQueue)) state.soulQueue = [];
    if (state.soulQueue.length > 0) {
      const soul = state.soulQueue.shift();
      state.souls = Math.max(0, state.souls - 1);
      return soul;
    }
    state.souls = Math.max(0, (state.souls || 0) - 1);
    const fb = DATA.ENEMIES.gang_thug;
    return {
      name: fb.name,
      maxHp: fb.maxHp,
      damage: fb.damage,
      attackCooldown: fb.attackCooldown,
      moveSpeed: fb.moveSpeed,
      attackRange: fb.attackRange
    };
  }

  function findPriorityZombieTarget(fromPos, maxDist, filterFn = null) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < allyZombies.length; i++) {
      const z = allyZombies[i];
      if (!z.alive || z.hp <= 0) continue;
      if (filterFn && !filterFn(z)) continue;
      const d = Math.hypot(z.pos.x - fromPos.x, z.pos.z - fromPos.z);
      if (d <= bestD) {
        bestD = d;
        best = z;
      }
    }
    return best;
  }

  function damageAllyZombie(z, amount, sourceName = '') {
    if (!z || !z.alive) return;
    z.hp -= amount;
    z.hitFlash = 0.18;
    AUDIO.hit(false);
    spawnSparkBurst(z.pos, 0x5eeeff, 6, 4.8);
    addFloatingText(
      new THREE.Vector3(z.pos.x, z.pos.y + 2.2, z.pos.z),
      `-${amount}`,
      '#ff9e8a',
      17
    );
    if (z.hp <= 0) {
      z.hp = 0;
      z.alive = false;
      spawnRingVfx(z.pos, 0.3, 2.0, 0x5eeeff, 0.35, 0.15);
      spawnSparkBurst(z.pos, 0x72f7ff, 12, 6.0);
      addFloatingText(
        new THREE.Vector3(z.pos.x, z.pos.y + 2.55, z.pos.z),
        `${z.sourceName}之魂潰散`,
        '#72f7ff',
        15
      );
      scene.remove(z.meshData.root);
    }
  }

  function clearAllyZombies() {
    for (let i = allyZombies.length - 1; i >= 0; i--) {
      scene.remove(allyZombies[i].meshData.root);
    }
    allyZombies.length = 0;
  }

  function performSummonZombie() {
    if (player.dead || activeModal || bossExec.active || shackleAnim.active || wallPunchAnim.active) return;
    if (!state.zombieSummonUnlocked) {
      showToast('尚未習得【召喚殭屍】！擊敗亂葬崗的腐屍道人即可解鎖。', 'warn');
      return;
    }
    if (player.skillZombieCooldown > 0) {
      showToast(`【召喚殭屍】冷卻中（剩餘 ${player.skillZombieCooldown.toFixed(1)} 秒）`, 'info');
      return;
    }
    if ((state.souls || 0) < 1) {
      showToast('靈魂不足！擊敗幫派小弟或村口小混混即可獲得靈魂（每隻 +1 靈魂）。', 'warn');
      return;
    }

    const cost = DATA.PLAYER_BASE.skillZombieCost; // 130 能量
    if (!consumeEnergy(cost)) {
      showToast(`能量不足（召喚殭屍需要 ${cost} 點能量）`, 'warn');
      return;
    }

    const prevTier = DATA.getZombieSummonTier(state.zombieSummonUses);
    state.zombieSummonUses = (state.zombieSummonUses || 0) + 1;
    const newTier = DATA.getZombieSummonTier(state.zombieSummonUses);
    const tierUp = newTier.key !== prevTier.key;

    const summonCount = Math.min(newTier.maxSummon, state.souls);
    player.skillZombieCooldown = DATA.PLAYER_BASE.skillZombieCooldown; // 15 秒冷卻
    player.castingTimer = 0.42;
    markUnsaved();

    AUDIO.unlock();
    if (tierUp) {
      AUDIO.levelUp();
    } else {
      AUDIO.summonAllyZombie(summonCount);
    }

    // 清理已死亡殘留，並確保場上最多保留 6 隻友軍殭屍
    for (let i = allyZombies.length - 1; i >= 0; i--) {
      if (!allyZombies[i].alive) allyZombies.splice(i, 1);
    }
    while (allyZombies.length + summonCount > 6) {
      const oldest = allyZombies.shift();
      scene.remove(oldest.meshData.root);
    }

    const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
    const right = new THREE.Vector3(Math.cos(player.rotY), 0, -Math.sin(player.rotY));

    let sampleSoul = null;
    for (let i = 0; i < summonCount; i++) {
      const soul = popSoulForSummon();
      if (!sampleSoul) sampleSoul = soul;
      const spread = summonCount === 1 ? 0 : (i - (summonCount - 1) / 2) * 2.2;
      const sx = player.pos.x + fwd.x * 2.6 + right.x * spread;
      const sz = player.pos.z + fwd.z * 2.6 + right.z * spread;
      const sy = world.getHeightAt(sx, sz);

      const meshData = window.Entities3D.createAllyZombieMesh();
      meshData.root.position.set(sx, sy, sz);
      scene.add(meshData.root);

      const pos = new THREE.Vector3(sx, sy, sz);
      spawnRingVfx(pos, 0.35, 2.5, 0x5eeeff, 0.65, 0.14);
      spawnSparkBurst(pos, 0x72f7ff, 10, 5.2);

      // 召喚出的靈魂與當初擊敗該敵人時完全一樣強（如小弟／小混混：100血 / 20傷 / 2秒攻速）！
      allyZombies.push({
        meshData,
        sourceName: soul.name,
        pos,
        rotY: player.rotY,
        hp: soul.maxHp,
        maxHp: soul.maxHp,
        damage: soul.damage,
        moveSpeed: soul.moveSpeed,
        attackRange: soul.attackRange,
        attackCooldown: soul.attackCooldown,
        attackCd: 0.45,
        attackAnim: 0,
        hitFlash: 0,
        miasmaTickTimer: 0,
        alive: true,
        emergeTimer: 0
      });
    }

    addFloatingText(
      new THREE.Vector3(player.pos.x, player.pos.y + 2.85, player.pos.z),
      tierUp ? '召喚殭屍【大成】！' : `召喚 ${summonCount} 隻靈魂殭屍！`,
      '#72f7ff',
      21
    );
    const statHint = sampleSoul ? `HP ${sampleSoul.maxHp} / 傷 ${sampleSoul.damage}` : 'HP 100 / 傷 20';
    if (tierUp) {
      showToast(`✨ 累計召喚 ${state.zombieSummonUses} 次！【召喚殭屍】達大成，最多一次召喚 3 隻（本次已召 ${summonCount} 隻 · ${statHint}）！`, 'gold');
    } else {
      showToast(`🧟 召喚 ${summonCount} 隻【${sampleSoul ? sampleSoul.name : '亡魂'}】殭屍（${statHint}，敵人將優先攻擊殭屍！剩餘靈魂 ${state.souls}）`, 'gold');
    }
    updateHUD();
  }

  function updateAllyZombies(dt, elapsed) {
    for (let i = allyZombies.length - 1; i >= 0; i--) {
      const z = allyZombies[i];
      if (!z.alive || z.hp <= 0) {
        allyZombies.splice(i, 1);
        continue;
      }

      if (z.attackCd > 0) z.attackCd -= dt;
      if (z.attackAnim > 0) z.attackAnim -= dt;
      if (z.hitFlash > 0) {
        z.hitFlash -= dt;
        z.meshData.flashMaterials.forEach((mat) => mat.emissive.setHex(z.hitFlash > 0 ? 0xaa2822 : 0x0c2c3d));
      }
      z.emergeTimer = Math.min(1.0, z.emergeTimer + dt * 1.4);
      z.meshData.allyRing.rotation.z += dt * 1.8;

      let moving = false;
      if (z.emergeTimer >= 1.0 && !player.dead) {
        // 尋找 34m 內最近的敵人目標（優先攻擊已開戰 Boss 或最近小怪／死屍）
        let bestTarget = null;
        let bestDist = 34;

        mobs.forEach((m) => {
          if (!m.alive || m.isFlyingSword || (m.flyAlt || 0) > 2.2) return;
          const d = Math.hypot(m.pos.x - z.pos.x, m.pos.z - z.pos.z);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = { kind: 'mob', ref: m };
          }
        });
        summonedCorpses.forEach((c) => {
          if (!c.alive) return;
          const d = Math.hypot(c.pos.x - z.pos.x, c.pos.z - z.pos.z);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = { kind: 'corpse', ref: c };
          }
        });
        if (boss && boss.alive && (boss.engaged || Math.hypot(boss.pos.x - player.pos.x, boss.pos.z - player.pos.z) < 22)) {
          const d = Math.hypot(boss.pos.x - z.pos.x, boss.pos.z - z.pos.z);
          if (d < bestDist + 6) {
            bestDist = d;
            bestTarget = { kind: 'boss', ref: boss };
          }
        }
        if (corpseDaoist && corpseDaoist.alive && (corpseDaoist.engaged || Math.hypot(corpseDaoist.pos.x - player.pos.x, corpseDaoist.pos.z - player.pos.z) < 24)) {
          const d = Math.hypot(corpseDaoist.pos.x - z.pos.x, corpseDaoist.pos.z - z.pos.z);
          if (d < bestDist + 6) {
            bestDist = d;
            bestTarget = { kind: 'corpse_daoist', ref: corpseDaoist };
          }
        }
        if (bloodWolfKing && bloodWolfKing.alive && (bloodWolfKing.engaged || Math.hypot(bloodWolfKing.pos.x - player.pos.x, bloodWolfKing.pos.z - player.pos.z) < 28)) {
          const d = Math.hypot(bloodWolfKing.pos.x - z.pos.x, bloodWolfKing.pos.z - z.pos.z);
          if (d < bestDist + 8) {
            bestDist = d;
            bestTarget = { kind: 'blood_wolf_king', ref: bloodWolfKing };
          }
        }
        if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && (thousandFaces.engaged || Math.hypot(thousandFaces.pos.x - player.pos.x, thousandFaces.pos.z - player.pos.z) < 28)) {
          const d = Math.hypot(thousandFaces.pos.x - z.pos.x, thousandFaces.pos.z - z.pos.z);
          if (d < bestDist + 8) {
            bestDist = d;
            bestTarget = { kind: 'thousand_faces', ref: thousandFaces };
          }
        }
        if (poisonWidow && poisonWidow.alive && (poisonWidow.engaged || Math.hypot(poisonWidow.pos.x - player.pos.x, poisonWidow.pos.z - player.pos.z) < 28)) {
          const d = Math.hypot(poisonWidow.pos.x - z.pos.x, poisonWidow.pos.z - z.pos.z);
          if (d < bestDist + 8) {
            bestDist = d;
            bestTarget = { kind: 'poison_widow', ref: poisonWidow };
          }
        }
        if (zhaoWujiBoss && zhaoWujiBoss.alive && (zhaoWujiBoss.flyAlt || 0) <= 2.4 && (zhaoWujiBoss.engaged || Math.hypot(zhaoWujiBoss.pos.x - player.pos.x, zhaoWujiBoss.pos.z - player.pos.z) < 32)) {
          const d = Math.hypot(zhaoWujiBoss.pos.x - z.pos.x, zhaoWujiBoss.pos.z - z.pos.z);
          if (d < bestDist + 8) {
            bestDist = d;
            bestTarget = { kind: 'zhao_wuji', ref: zhaoWujiBoss };
          }
        }
        if (namelessSoulBoss && namelessSoulBoss.alive && namelessSoulBoss.state !== 'heaven_charge' && (namelessSoulBoss.engaged || Math.hypot(namelessSoulBoss.pos.x - player.pos.x, namelessSoulBoss.pos.z - player.pos.z) < 34)) {
          const d = Math.hypot(namelessSoulBoss.pos.x - z.pos.x, namelessSoulBoss.pos.z - z.pos.z);
          if (d < bestDist + 8) {
            bestDist = d;
            bestTarget = { kind: 'nameless_soul', ref: namelessSoulBoss };
          }
        }
        if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && (ironPalmBoss.engaged || Math.hypot(ironPalmBoss.pos.x - player.pos.x, ironPalmBoss.pos.z - player.pos.z) < 32)) {
          const d = Math.hypot(ironPalmBoss.pos.x - z.pos.x, ironPalmBoss.pos.z - z.pos.z);
          if (d < bestDist + 8) {
            bestDist = d;
            bestTarget = { kind: 'iron_palm', ref: ironPalmBoss };
          }
        }

        if (bestTarget) {
          const tx = bestTarget.ref.pos.x;
          const tz = bestTarget.ref.pos.z;
          const dx = tx - z.pos.x;
          const dz = tz - z.pos.z;
          const dist = Math.hypot(dx, dz);
          z.rotY = Math.atan2(dx, dz);

          const reach =
            bestTarget.kind === 'blood_wolf_king'
              ? 3.8
              : bestTarget.kind === 'boss'
              ? 3.5
              : bestTarget.kind === 'corpse_daoist' || bestTarget.kind === 'thousand_faces' || bestTarget.kind === 'poison_widow'
              ? 3.0
              : z.attackRange;
          if (dist > reach) {
            const inv = 1 / Math.max(0.001, dist);
            z.pos.x += dx * inv * z.moveSpeed * dt;
            z.pos.z += dz * inv * z.moveSpeed * dt;
            moving = true;
          } else if (z.attackCd <= 0) {
            z.attackCd = z.attackCooldown;
            z.attackAnim = 0.4;
            if (bestTarget.kind === 'mob') damageMob(bestTarget.ref, z.damage, false);
            else if (bestTarget.kind === 'corpse') damageSummonedCorpse(bestTarget.ref, z.damage, false);
            else if (bestTarget.kind === 'boss') damageBoss(z.damage, false);
            else if (bestTarget.kind === 'corpse_daoist') damageCorpseDaoist(z.damage, false);
            else if (bestTarget.kind === 'blood_wolf_king') damageBloodWolfKing(z.damage, false);
            else if (bestTarget.kind === 'thousand_faces') damageThousandFaces(z.damage, false);
            else if (bestTarget.kind === 'poison_widow') damagePoisonWidow(z.damage, false);
            else if (bestTarget.kind === 'iron_palm') damageIronPalmBoss(z.damage, false);
            else if (bestTarget.kind === 'blood_wolf_god') damageBloodWolfGod(z.damage, false);
            else if (bestTarget.kind === 'giant_turtle') damageGiantTurtleBoss(z.damage, false);
            else if (bestTarget.kind === 'water_king') damageWaterKingBoss(z.damage, false);
            else if (bestTarget.kind === 'zhao_wuji' && (zhaoWujiBoss.flyAlt || 0) <= 2.4) damageZhaoWujiBoss(z.damage, false);
            else if (bestTarget.kind === 'nameless_soul') damageNamelessSoulBoss(z.damage, false);
            else if (bestTarget.kind === 'ancient_soul') damageAncientWaterSoul(bestTarget.ref, z.damage, false);
          }
        } else {
          // 無敵人時乖巧跟隨在玩家身側
          const angle = player.rotY + Math.PI + ((i % 3) - 1) * 0.65;
          const fx = player.pos.x + Math.sin(angle) * 3.2;
          const fz = player.pos.z + Math.cos(angle) * 3.2;
          const dx = fx - z.pos.x;
          const dz = fz - z.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 1.2) {
            z.rotY = Math.atan2(dx, dz);
            const spd = dist > 12 ? z.moveSpeed * 1.45 : z.moveSpeed;
            z.pos.x += (dx / dist) * spd * dt;
            z.pos.z += (dz / dist) * spd * dt;
            moving = true;
          }
        }
      }

      world.resolveCollision(z.pos, 0.55);
      z.pos.y = world.getHeightAt(z.pos.x, z.pos.z);
      z.meshData.root.position.copy(z.pos);
      z.meshData.root.rotation.y = z.rotY;
      window.Entities3D.animateCorpse(
        z.meshData,
        { emergePct: z.emergeTimer, moving, attackAnim: z.attackAnim },
        dt,
        elapsed
      );
    }
  }

  // --------------------------------------------------------------------------
  // 武功《御劍術》：翻身召喚巨型飛劍踩踏飛行（飛20次熟練3/s -> 50次精熟2/s -> 80次大成1/s）
  // --------------------------------------------------------------------------
  function toggleSwordFlight() {
    if (player.dead || activeModal || bossExec.active || shackleAnim.active || wallPunchAnim.active) return;
    if (!state.swordFlightUnlocked) {
      showToast('尚未習得《御劍術》！擊敗大殿中的刀疤劉即可奪得此武功。', 'warn');
      return;
    }

    if (player.swordFlight) {
      player.swordFlight = false;
      player.flipTimer = 0.28;
      AUDIO.dash();
      spawnRingVfx(player.pos, 0.5, 2.8, 0xffe291, 0.38, 0.1);
      showToast('收劍翻身落地。', 'info');
      updateHUD();
      return;
    }

    const prevTier = DATA.getSwordFlightTier(state.swordFlightUses);
    if (!state.authorOverrides.infiniteEnergy && player.energy < prevTier.costPerSec) {
      showToast(`能量不足（御劍術【${prevTier.name}】每秒消耗 ${prevTier.costPerSec} 能量）`, 'warn');
      return;
    }

    // 每次翻身起飛，累計飛行次數 +1！滿 20 / 50 / 80 次晉升熟練度
    state.swordFlightUses += 1;
    const newTier = DATA.getSwordFlightTier(state.swordFlightUses);
    const tierUp = newTier.key !== prevTier.key;
    markUnsaved();

    AUDIO.unlock();
    if (tierUp) {
      AUDIO.levelUp();
    } else {
      AUDIO.summonFlyingSword();
    }
    player.swordFlight = true;
    player.flipTimer = 0.46; // 翻身 360° 召喚飛劍並踩上去！
    player.flightAltOffset = Math.max(3.6, player.flightAltOffset); // 起飛即升空 3.6m，脫離地面敵人近戰範圍！
    spawnRingVfx(player.pos, 0.6, 4.4, 0xffd25c, 0.55, 0.25);
    spawnSparkBurst(player.pos, 0xffe49e, 16, 6.5);
    addFloatingText(
      new THREE.Vector3(player.pos.x, player.pos.y + 2.8, player.pos.z),
      tierUp ? `御劍術晉升【${newTier.name}】！` : `御劍術（第 ${state.swordFlightUses} 次）`,
      '#ffe17d',
      21
    );
    if (tierUp) {
      showToast(`✨ 累計御劍 ${state.swordFlightUses} 次！《御劍術》晉升【${newTier.name}】，每秒消耗降至 ${newTier.costPerSec} 能量！`, 'gold');
    } else {
      showToast(`⚔️ 翻身踏劍騰空！（第 ${state.swordFlightUses} 次 · 【${newTier.name}】${newTier.costPerSec}/秒 · Space 上升 · C 下降）`, 'gold');
    }
    updateHUD();
  }

  function performDash() {
    if (player.dead || activeModal || player.dashCooldown > 0) return;
    const cost = DATA.PLAYER_BASE.dashCost;
    if (!consumeEnergy(cost)) {
      showToast('能量不足，無法施展瞬步！', 'warn');
      return;
    }
    AUDIO.unlock();
    player.dashTimer = 0.24;
    player.dashCooldown = 0.92;
    player.dashTrailTick = 0;
    player.invulnTimer = 0.38;
    AUDIO.dash();

    const moveInput = getMoveInputVector();
    if (moveInput.lengthSq() > 0.01) {
      player.dashDir.copy(moveInput).normalize();
      player.rotY = Math.atan2(player.dashDir.x, player.dashDir.z);
    } else {
      player.dashDir.set(Math.sin(player.rotY), 0, Math.cos(player.rotY));
    }
    spawnDashGhost(player.pos, player.rotY);
    spawnRingVfx(player.pos, 0.4, 2.3, 0x99d9ff, 0.32, 0.15);
    updateHUD();
  }

  function goToBossTemple() {
    if (player.dead) return;
    closeModals();
    AUDIO.dash();
    const tx = 0;
    const tz = -58; // 傳送至荒山古廟大殿寬闊前庭，正對 15.6m 朱紅敞開殿門
    player.pos.set(tx, world.getHeightAt(tx, tz), tz);
    player.rotY = Math.PI;
    camCtrl.yaw = 0;
    if (boss && !boss.alive) {
      resetBossForFight();
      showToast('你抵達「荒山古廟大殿」門前——野狗幫幫主・刀疤劉已在大殿內提劍等候！', 'warn');
    } else {
      showToast('已抵達「荒山古廟大殿」前庭——踏入正門大殿即可挑戰刀疤劉！', 'warn');
    }
    spawnRingVfx(player.pos, 0.6, 3.0, 0xffd25c, 0.45, 0.2);
  }

  function getMoveInputVector() {
    let f = 0;
    let r = 0;
    if (keys['KeyW'] || keys['ArrowUp']) f += 1;
    if (keys['KeyS'] || keys['ArrowDown']) f -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) r += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) r -= 1;

    const vec = new THREE.Vector3();
    if (f === 0 && r === 0) return vec;

    const forwardX = -Math.sin(camCtrl.yaw);
    const forwardZ = -Math.cos(camCtrl.yaw);
    const rightX = Math.cos(camCtrl.yaw);
    const rightZ = -Math.sin(camCtrl.yaw);

    vec.set(forwardX * f + rightX * r, 0, forwardZ * f + rightZ * r);
    if (vec.lengthSq() > 0) vec.normalize();
    return vec;
  }

  // --------------------------------------------------------------------------
  // 每幀更新
  // --------------------------------------------------------------------------
  function updatePlayer(dt, elapsed) {
    const stats = getComputedStats();

    if (player.dead) {
      player.swordFlight = false;
      player.flightAltOffset = 0;
      player.respawnTimer -= dt;
      if (player.respawnTimer <= 0) respawnPlayer();
      return;
    }

    // 御劍術持續耗氣（依累計飛行次數決定每秒耗氣：初開 5 / 熟練 3 / 精熟 2 / 大成 1）
    if (player.swordFlight) {
      const curTier = DATA.getSwordFlightTier(state.swordFlightUses);
      const drain = curTier.costPerSec * dt;
      if (!state.authorOverrides.infiniteEnergy) {
        player.energy -= drain;
        if (player.energy <= 0) {
          player.energy = 0;
          player.swordFlight = false;
          player.flipTimer = 0.26;
          showToast('能量耗盡，收劍落地！', 'warn');
        }
      }
    } else if (player.energy < stats.maxEnergy) {
      player.energy = Math.min(stats.maxEnergy, player.energy + stats.energyRegen * dt);
    }

    // 自然氣血回復（不可用仙氣升級，可透過裝甲裝備加成增強）
    if (player.hp < stats.maxHp) {
      player.hp = Math.min(stats.maxHp, player.hp + stats.hpRegen * dt);
    }

    // 迂腐死屍・迷昏臭氣減益：每秒固定受到 5 點傷害且畫面搖晃、心神不寧
    const miasmaEl = document.getElementById('miasma-overlay');
    if (player.miasmaTimer > 0) {
      player.miasmaTimer = Math.max(0, player.miasmaTimer - dt);
      player.miasmaTickTimer += dt;
      if (miasmaEl) miasmaEl.classList.remove('hidden');
      if (player.miasmaTickTimer >= 1.0) {
        player.miasmaTickTimer -= 1.0;
        const miasmaDps = DATA.ENEMIES.boss_corpse_daoist.skills.toxicMiasma.dps;
        if (!(state.authorOverrides && state.authorOverrides.godMode)) {
          player.hp -= miasmaDps;
          addFloatingText(
            new THREE.Vector3(player.pos.x, player.pos.y + 2.45, player.pos.z),
            `-${miasmaDps} 臭氣`,
            '#7dff7a',
            17
          );
          if (player.hp <= 0) {
            player.hp = 0;
            player.dead = true;
            player.respawnTimer = 2.8;
            player.miasmaTimer = 0;
            const overlay = document.getElementById('death-overlay');
            if (overlay) overlay.classList.remove('hidden');
            showToast('遭【迷昏臭氣】侵蝕心神重創！即將在青石枯井處重聚氣息……', 'warn');
          }
          updateHUD();
        }
      }
    } else {
      player.miasmaTickTimer = 0;
      if (miasmaEl) miasmaEl.classList.add('hidden');
    }

    // 千面鬼「黑毒粉・黑霧」減益：每秒扣 15 血量並陷入緩速！
    const bmEl = document.getElementById('black-mist-overlay');
    if (player.blackMistTimer > 0) {
      player.blackMistTimer = Math.max(0, player.blackMistTimer - dt);
      player.blackMistTickTimer += dt;
      if (bmEl) bmEl.classList.remove('hidden');
      if (player.blackMistTickTimer >= 1.0) {
        player.blackMistTickTimer -= 1.0;
        const bmDps = DATA.ENEMIES.boss_thousand_faces.skills.blackPoisonPowder.dps; // 15 傷害/秒
        if (!(state.authorOverrides && state.authorOverrides.godMode)) {
          player.hp -= bmDps;
          addFloatingText(
            new THREE.Vector3(player.pos.x, player.pos.y + 2.55, player.pos.z),
            `-${bmDps} 黑毒`,
            '#d46eff',
            18
          );
          if (player.hp <= 0) {
            player.hp = 0;
            player.dead = true;
            player.respawnTimer = 2.8;
            player.blackMistTimer = 0;
            const overlay = document.getElementById('death-overlay');
            if (overlay) overlay.classList.remove('hidden');
            showToast('遭【黑霧毒粉】侵蝕重創！即將在青石枯井處重聚氣息……', 'warn');
          }
          updateHUD();
        }
      }
    } else {
      player.blackMistTickTimer = 0;
      if (bmEl) bmEl.classList.add('hidden');
    }

    // 毒寡婦「蝕骨毒風」減益：未以衝刺閃躲時，每秒固定扣 30 血！
    const pwEl = document.getElementById('poison-wind-overlay');
    if (player.poisonWindTimer > 0) {
      player.poisonWindTimer = Math.max(0, player.poisonWindTimer - dt);
      player.poisonWindTickTimer += dt;
      if (pwEl) pwEl.classList.remove('hidden');
      if (player.poisonWindTickTimer >= 1.0) {
        player.poisonWindTickTimer -= 1.0;
        const pwDps = DATA.ENEMIES.boss_poison_widow.skills.poisonWind.dps; // 30 傷害/秒
        if (!(state.authorOverrides && state.authorOverrides.godMode)) {
          player.hp -= pwDps;
          addFloatingText(
            new THREE.Vector3(player.pos.x, player.pos.y + 2.65, player.pos.z),
            `-${pwDps} 毒風`,
            '#38ff8c',
            20
          );
          if (player.hp <= 0) {
            player.hp = 0;
            player.dead = true;
            player.respawnTimer = 2.8;
            player.poisonWindTimer = 0;
            const overlay = document.getElementById('death-overlay');
            if (overlay) overlay.classList.remove('hidden');
            showToast('遭【蝕骨毒風】重創！下次毒風吹襲時請按 Shift / 空白鍵衝刺閃躲！', 'warn');
          }
          updateHUD();
        }
      }
    } else {
      player.poisonWindTickTimer = 0;
      if (pwEl) pwEl.classList.add('hidden');
    }

    // 毒寡婦「十連小飛刀」劇毒持續傷害：每層每秒固定扣 5 血！
    const dpEl = document.getElementById('dagger-poison-overlay');
    if (player.daggerPoisonTimer > 0 && (player.daggerPoisonStacks || 0) > 0) {
      player.daggerPoisonTimer = Math.max(0, player.daggerPoisonTimer - dt);
      player.daggerPoisonTickTimer += dt;
      const stacks = Math.max(1, player.daggerPoisonStacks || 1);
      const dpDps = DATA.ENEMIES.boss_poison_widow.skills.throwingDaggers.dotDps * stacks;
      if (dpEl) {
        dpEl.classList.remove('hidden');
        const dpBadge = dpEl.querySelector('.dagger-poison-badge');
        if (dpBadge) dpBadge.textContent = `🗡️ 飛刀劇毒（${stacks} 層 · -${dpDps} 氣血/秒）`;
      }
      if (player.daggerPoisonTickTimer >= 1.0) {
        player.daggerPoisonTickTimer -= 1.0;
        if (!(state.authorOverrides && state.authorOverrides.godMode)) {
          player.hp -= dpDps;
          addFloatingText(
            new THREE.Vector3(player.pos.x, player.pos.y + 2.35, player.pos.z),
            `-${dpDps} 毒刃`,
            '#6dffab',
            17
          );
          if (player.hp <= 0) {
            player.hp = 0;
            player.dead = true;
            player.respawnTimer = 2.8;
            player.daggerPoisonTimer = 0;
            player.daggerPoisonStacks = 0;
            const overlay = document.getElementById('death-overlay');
            if (overlay) overlay.classList.remove('hidden');
            showToast('遭【飛刀劇毒】毒發重創！即將在青石枯井處重聚氣息……', 'warn');
          }
          updateHUD();
        }
      }
    } else {
      player.daggerPoisonTickTimer = 0;
      player.daggerPoisonStacks = 0;
      if (dpEl) dpEl.classList.add('hidden');
    }

    if (player.attackCooldown > 0) player.attackCooldown -= dt;
    if (player.attackTimer > 0) player.attackTimer -= dt;
    if (player.castingTimer > 0) player.castingTimer -= dt;
    if (player.flipTimer > 0) player.flipTimer = Math.max(0, player.flipTimer - dt);
    if (player.comboResetTimer > 0) {
      player.comboResetTimer -= dt;
      if (player.comboResetTimer <= 0) player.comboStep = 0;
    }
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.invulnTimer > 0) player.invulnTimer -= dt;
    if (player.skillSlashCooldown > 0) player.skillSlashCooldown -= dt;
    if (player.skillBurstCooldown > 0) player.skillBurstCooldown -= dt;
    if (player.skillHealCooldown > 0) player.skillHealCooldown -= dt;
    if (player.skillMetalCooldown > 0) player.skillMetalCooldown -= dt;
    if (player.skillZombieCooldown > 0) player.skillZombieCooldown -= dt;
    if (player.skillIronPrisonCooldown > 0) player.skillIronPrisonCooldown -= dt;
    if (player.skillBlackPoisonCooldown > 0) player.skillBlackPoisonCooldown -= dt;
    if (player.skillGoldBlockCooldown > 0) player.skillGoldBlockCooldown -= dt;
    if (player.skillBuddhaPalmCooldown > 0) player.skillBuddhaPalmCooldown -= dt;
    if (player.skillWolfTransformCooldown > 0) player.skillWolfTransformCooldown = Math.max(0, player.skillWolfTransformCooldown - dt);
    if (player.skillBloodQiSlashCooldown > 0) player.skillBloodQiSlashCooldown = Math.max(0, player.skillBloodQiSlashCooldown - dt);
    if (player.skillHeavenSplitCooldown > 0) player.skillHeavenSplitCooldown = Math.max(0, player.skillHeavenSplitCooldown - dt);
    if (player.skillVastOceanCooldown > 0) player.skillVastOceanCooldown = Math.max(0, player.skillVastOceanCooldown - dt);
    if (player.skillPanguAxeCooldown > 0) player.skillPanguAxeCooldown = Math.max(0, player.skillPanguAxeCooldown - dt);
    if (player.skillGiantWaterBladeCooldown > 0) player.skillGiantWaterBladeCooldown = Math.max(0, player.skillGiantWaterBladeCooldown - dt);
    if (bellStrikeCooldown > 0) bellStrikeCooldown = Math.max(0, bellStrikeCooldown - dt);
    if (player.hurtFlash > 0) player.hurtFlash -= dt;

    const prevPlayerZ = player.pos.z;
    if (player.airWallWarnCooldown > 0) player.airWallWarnCooldown = Math.max(0, player.airWallWarnCooldown - dt);
    if (player.waterTransitionCd > 0) player.waterTransitionCd = Math.max(0, player.waterTransitionCd - dt);

    // 海嘯擊飛位移
    if (player.knockbackTimer > 0) {
      player.knockbackTimer = Math.max(0, player.knockbackTimer - dt);
      player.pos.x += player.knockbackVel.x * dt;
      player.pos.z += player.knockbackVel.z * dt;
    }

    // 輕功水上飄 (H) 與大河溺水機制：在大河中若沒開輕功水上飄（且未御劍）或能量歸零即直接溺死！
    const inGreatRiver = world.isInGreatRiver && world.isInGreatRiver(player.pos.x, player.pos.z);
    const wwOverlay = document.getElementById('waterwalk-overlay');
    if (wwOverlay) {
      wwOverlay.classList.toggle('hidden', !player.waterWalk);
    }
    if (inGreatRiver && !player.swordFlight && player.flightAltOffset < 1.2 && !player.dead) {
      const hasInfEn = Boolean(state.authorOverrides && state.authorOverrides.infiniteEnergy);
      const isGod = Boolean(state.authorOverrides && state.authorOverrides.godMode);
      if (player.waterWalk) {
        if (!hasInfEn) {
          player.energy = Math.max(0, player.energy - DATA.PLAYER_BASE.waterWalkCostPerSec * dt);
        }
        player.waterWalkRippleTick += dt;
        if (player.waterWalkRippleTick >= 0.24) {
          player.waterWalkRippleTick = 0;
          spawnRingVfx(new THREE.Vector3(player.pos.x, 1.66, player.pos.z), 0.35, 1.85, 0x52f7ff, 0.36, 0.08);
        }
        if (player.energy <= 0) {
          player.waterWalk = false;
          if (state.waterElementUnlocked && player.waterTransitionCd <= 0) {
            diveIntoUnderwaterWorld();
            return;
          }
          AUDIO.waterSplash();
          showToast('🌊 能量耗盡沉入大河（溺水每秒 -100 血）！待氣力回復可隨時按 [H] 浮出水面！', 'warn');
        }
      } else {
        if (state.waterElementUnlocked) {
          if (player.waterTransitionCd <= 0) {
            if (player.waterSinkTimer === 0) {
              AUDIO.waterSplash();
              showToast('💧 已獲【水行神通】護體不會淹死，正在緩緩潛入水下龍宮遺跡……', 'gold');
            }
            player.waterSinkTimer += dt;
            if (player.waterSinkTimer >= 0.45) {
              diveIntoUnderwaterWorld();
              return;
            }
          }
        } else {
          if (player.waterSinkTimer === 0) {
            AUDIO.waterSplash();
            player.waterDrownTick = 0.35; // 落水後短暫緩衝再開始每秒扣 100 血
            showToast('🌊 跌入大河開始溺水（每秒 -100 血）！隨時按 [H] 開啟【輕功水上飄】即可浮出水面！', 'warn');
          }
          player.waterSinkTimer = Math.min(1.5, player.waterSinkTimer + dt);
          player.waterDrownTick += dt;
          if (player.waterDrownTick >= 1.0) {
            player.waterDrownTick -= 1.0;
            if (!isGod) {
              const drownDmg = 100;
              if (player.wolfForm) {
                player.wolfHp -= drownDmg;
                if (player.wolfHp <= 0) exitWolfForm(true);
              } else {
                player.hp = Math.max(0, player.hp - drownDmg);
              }
              AUDIO.waterSplash();
              spawnRingVfx(new THREE.Vector3(player.pos.x, 1.66, player.pos.z), 0.3, 2.2, 0x52d6ff, 0.4, 0.12);
              addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.5, player.pos.z), '🌊 溺水 -100', '#ff6e7a', 19);
              if (player.hp <= 0) {
                player.hp = 0;
                player.dead = true;
                player.respawnTimer = 2.8;
                stopWaterBeam();
                const overlay = document.getElementById('death-overlay');
                if (overlay) overlay.classList.remove('hidden');
                showToast('🌊 在大河中氣血耗盡溺斃！下次落水可隨時按 [H] 浮出水面！', 'warn');
                updateHUD();
                return;
              }
              updateHUD();
            }
          }
        }
      }
    } else {
      player.waterSinkTimer = 0;
      player.waterDrownTick = 0;
    }

    // 血狼神「魔血斬／疾影撕咬」持續流血（每秒扣 20 滴，持續 10 秒）
    const bleedEl = document.getElementById('blood-bleed-overlay');
    if (player.bloodBleedTimer > 0) {
      player.bloodBleedTimer = Math.max(0, player.bloodBleedTimer - dt);
      player.bloodBleedTickTimer += dt;
      if (bleedEl) {
        bleedEl.classList.remove('hidden');
        const bBadge = document.getElementById('blood-bleed-badge');
        if (bBadge) bBadge.textContent = `🩸 魔血蝕骨（持續扣血 -20 氣血/秒 · 剩餘 ${player.bloodBleedTimer.toFixed(1)}s）`;
      }
      if (player.bloodBleedTickTimer >= 1.0) {
        player.bloodBleedTickTimer -= 1.0;
        const bleedDmg = DATA.ENEMIES.boss_blood_wolf_god.skills.demonicBloodSlash.bleedDps;
        if (!(state.authorOverrides && state.authorOverrides.godMode)) {
          if (player.wolfForm) {
            player.wolfHp -= bleedDmg;
            addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.4, player.pos.z), `-${bleedDmg} 魔血（狼身）`, '#ff4d66', 17);
            if (player.wolfHp <= 0) exitWolfForm(true);
          } else {
            player.hp -= bleedDmg;
            addFloatingText(new THREE.Vector3(player.pos.x, player.pos.y + 2.4, player.pos.z), `-${bleedDmg} 魔血`, '#ff4d66', 17);
            if (player.hp <= 0) {
              player.hp = 0;
              player.dead = true;
              player.respawnTimer = 2.8;
              player.bloodBleedTimer = 0;
              const overlay = document.getElementById('death-overlay');
              if (overlay) overlay.classList.remove('hidden');
              showToast('遭【血狼神魔血】流血致命！即將在青石枯井處重聚氣息……', 'warn');
            }
          }
          updateHUD();
        }
      }
    } else {
      player.bloodBleedTickTimer = 0;
      if (bleedEl) bleedEl.classList.add('hidden');
    }

    // 狼變身狀態條即時更新（狼身最大血量固定同步為玩家最大血量的 1/10）
    if (player.wolfForm) {
      const targetWolfMax = Math.max(1, Math.round(stats.maxHp * (DATA.PLAYER_BASE.wolfFormHpRatio || 0.1)));
      player.wolfMaxHp = targetWolfMax;
      if (player.wolfHp > player.wolfMaxHp) player.wolfHp = player.wolfMaxHp;
    }
    const wolfFormEl = document.getElementById('wolf-form-overlay');
    if (wolfFormEl) {
      if (player.wolfForm) {
        wolfFormEl.classList.remove('hidden');
        const wfBadge = document.getElementById('wolf-form-badge');
        if (wfBadge) {
          wfBadge.textContent = `🐺 狼變身中｜狼身氣血 ${Math.max(0, Math.ceil(player.wolfHp))} / ${player.wolfMaxHp}（戰死自動變回人形 · 冷卻 30s · 按 L 解除）`;
        }
      } else {
        wolfFormEl.classList.add('hidden');
      }
    }

    // 水鬼水攤緩速提示
    const wsEl = document.getElementById('water-slow-overlay');
    if (player.waterSlowTimer > 0) {
      player.waterSlowTimer = Math.max(0, player.waterSlowTimer - dt);
      if (wsEl) wsEl.classList.remove('hidden');
    } else if (wsEl) {
      wsEl.classList.add('hidden');
    }

    // 接近青雲古鐘峰頂時悠揚鳴鐘
    if (!bellTolledNotice && world.BELL_PEAK_CENTER) {
      const dBell = Math.hypot(player.pos.x - world.BELL_PEAK_CENTER.x, player.pos.z - world.BELL_PEAK_CENTER.z);
      if (dBell < 16) {
        bellTolledNotice = true;
        AUDIO.bellToll();
        showToast('🔔 青雲古鐘在煙雨中悠揚長鳴！往北下山即為【第二章：煙雨江湖・青雲水鄉】！', 'gold');
      }
    }

    if (!activeModal) {
      if (keys['KeyQ']) camCtrl.yaw += 1.9 * dt;
      if (keys['KeyE']) camCtrl.yaw -= 1.9 * dt;
    }

    let moving = false;
    const slowMult = player.blackMistTimer > 0 ? DATA.ENEMIES.boss_thousand_faces.skills.blackPoisonPowder.slowMult : 1.0;
    const waterSlowMult = player.waterSlowTimer > 0 ? DATA.ENEMIES.water_ghost.puddleSlowMult : 1.0;
    const chargeMoveMult = goldBlockCharge.active ? 0.65 : 1.0;
    const wolfMoveMult = player.wolfForm ? DATA.PLAYER_BASE.wolfFormSpeedMult : 1.0;
    const moveMult = (player.swordFlight ? 1.85 : 1.0) * slowMult * waterSlowMult * chargeMoveMult * wolfMoveMult;
    // 最終移動速度上限：最高不超過初始移速的 7.5 倍（71.25），兼顧爽快感與後期操控穩定
    const effectiveMoveSpeed = Math.min(stats.maxMoveSpeed, stats.moveSpeed * moveMult);
    const effectiveDashSpeed = Math.min(stats.maxMoveSpeed * 1.45, stats.moveSpeed * 2.75);
    if (!activeModal) {
      if (player.dashTimer > 0) {
        player.dashTimer -= dt;
        player.dashTrailTick += dt;
        if (player.dashTrailTick >= 0.065) {
          player.dashTrailTick = 0;
          spawnDashGhost(player.pos, player.rotY);
        }
        player.pos.addScaledVector(player.dashDir, effectiveDashSpeed * dt);
        moving = true;
      } else if (camCtrl.lockBehind && !camCtrl.isDragging) {
        let f = 0;
        let steer = 0;
        if (keys['KeyW'] || keys['ArrowUp']) f += 1;
        if (keys['KeyS'] || keys['ArrowDown']) f -= 1;
        if (keys['KeyA'] || keys['ArrowLeft']) steer += 1;
        if (keys['KeyD'] || keys['ArrowRight']) steer -= 1;

        if (steer !== 0) {
          player.rotY += steer * 2.55 * dt;
        }
        if (f !== 0) {
          const dirX = Math.sin(player.rotY);
          const dirZ = Math.cos(player.rotY);
          const spd = f > 0 ? effectiveMoveSpeed : effectiveMoveSpeed * 0.72;
          player.pos.x += dirX * f * spd * dt;
          player.pos.z += dirZ * f * spd * dt;
          moving = true;
        } else if (steer !== 0) {
          const dirX = Math.sin(player.rotY);
          const dirZ = Math.cos(player.rotY);
          player.pos.x += dirX * effectiveMoveSpeed * 0.55 * dt;
          player.pos.z += dirZ * effectiveMoveSpeed * 0.55 * dt;
          moving = true;
        }
      } else {
        const moveVec = getMoveInputVector();
        if (moveVec.lengthSq() > 0.001) {
          player.pos.addScaledVector(moveVec, effectiveMoveSpeed * dt);
          const targetRot = Math.atan2(moveVec.x, moveVec.z);
          let diff = targetRot - player.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.rotY += diff * Math.min(1, dt * 14);
          moving = true;
        }
      }

      // 御劍飛行高度控制（Space 上升、C / Ctrl 下降）
      if (player.swordFlight) {
        const inHall = world.isInsideGrandHall(player.pos.x, player.pos.z, 0);
        const maxAlt = inHall ? world.HALL_BOUNDS.wallH - 4.2 : 36;
        if (keys['Space']) player.flightAltOffset += 11.5 * dt;
        if (keys['KeyC'] || keys['ControlLeft']) player.flightAltOffset -= 11.5 * dt;
        player.flightAltOffset = Math.max(1.6, Math.min(maxAlt, player.flightAltOffset));
      } else if (player.flightAltOffset > 0) {
        // 收劍落地平滑下降
        player.flightAltOffset = Math.max(0, player.flightAltOffset - 18 * dt);
      }
    }

    // 高空御劍可越過地面房屋與低矮障礙，但仍保留大殿牆壁與整張大地圖邊界限制
    const inHallNow = world.isInsideGrandHall(player.pos.x, player.pos.z, -2);
    if (!player.swordFlight || player.flightAltOffset < 6.0 || inHallNow) {
      world.resolveCollision(player.pos, 0.5);
    } else {
      const wb = world.WORLD_BOUNDS;
      player.pos.x = Math.max(wb.minX + 3, Math.min(wb.maxX - 3, player.pos.x));
      player.pos.z = Math.max(wb.minZ + 3, Math.min(wb.maxZ - 3, player.pos.z));
    }

    // 必打 Boss 進度空氣牆（除了【血狼王】與隱藏支線【血狼神】可跳過外，其餘主線 Boss 沒打敗前，不論步行或御劍飛行皆會被無形空氣牆擋下！）
    const mandatoryBossAirWalls = [
      {
        z: -126.5,
        cleared: (state.bossDefeatedCount || 0) > 0 || Boolean(state.rearWallBroken),
        bossName: '野狗幫幫主・刀疤劉',
        nextArea: '村口・亂葬崗'
      },
      {
        z: -250.0,
        cleared: (state.corpseDaoistDefeated || 0) > 0 || Boolean(state.corpseShacklesBroken),
        bossName: '腐屍道人',
        nextArea: '黑風林山道'
      },
      {
        z: -600.0,
        cleared: (state.thousandFacesDefeated || 0) > 0 || Boolean(state.marketFloorBroken),
        bossName: '黑市情報販・千面鬼',
        nextArea: '地下黑市'
      },
      {
        z: -848.0,
        cleared: (state.poisonWidowDefeated || 0) > 0 || Boolean(state.ugCeilingBroken),
        bossName: '百毒門執事・毒寡婦',
        nextArea: '第二章・青雲篇'
      },
      {
        z: -1256.0,
        cleared: (state.ironPalmDefeated || 0) > 0 || Boolean(state.ironPalmShacklesBroken),
        bossName: '漕幫大當家・鐵掌翻江',
        nextArea: '大河河岸與大河水域'
      },
      {
        z: -1556.0,
        cleared: (state.giantTurtleDefeated || 0) > 0 || Boolean(state.waterElementUnlocked),
        bossName: '河底巨鼋',
        nextArea: '極北水下遺跡'
      },
      {
        z: -1882.0,
        cleared: (state.waterKingDefeated || 0) > 0 || Boolean(state.hasLegendaryTrident),
        bossName: '水人王',
        nextArea: '青雲宗・外門'
      },
      {
        z: -2105.0,
        cleared: (state.arrayElderDefeated || 0) > 0,
        minX: -95,
        bossName: '護宗陣道古師・陣法老者',
        nextArea: '青雲宗・內門演武廣場',
        customMsg: (state.zhaoWujiDefeated || 0) > 0
          ? '🔒 護宗大陣尚未消散！請按 [M] 查看地圖，前往【青雲水鄉・水鬼旁綠門】擊敗創造此陣法之【陣法老者】方可進入！'
          : '⛩️ 前方為【青雲宗內門大門】，須先擊敗趙無極並破除【陣法老者】的護宗大陣方可入內！'
      }
    ];
    for (let i = 0; i < mandatoryBossAirWalls.length; i++) {
      const wall = mandatoryBossAirWalls[i];
      if (!wall.cleared && (wall.minX === undefined || player.pos.x >= wall.minX) && prevPlayerZ >= wall.z - 8.5 && player.pos.z < wall.z) {
        player.pos.z = wall.z;
        player.dashTimer = 0;
        if ((player.airWallWarnCooldown || 0) <= 0) {
          player.airWallWarnCooldown = 1.65;
          AUDIO.uiClick();
          spawnRingVfx(new THREE.Vector3(player.pos.x, player.pos.y + 1.2, wall.z - 0.4), 0.6, 3.2, 0xffd269, 0.35, 0.2);
          showToast(wall.customMsg || `🚧 前方有空氣牆阻擋！須先擊敗必打 Boss【${wall.bossName}】方可前往「${wall.nextArea}」！`, 'warn');
        }
        break;
      }
    }

    // 浩瀚大河 ↔ 水下龍宮 雙向絕壁封鎖（不論步行、衝刺、海嘯擊飛或高空御劍，皆不可直接跌落或穿牆往返，須由漩渦正常下潛／上浮！）
    if (prevPlayerZ > -1604 && player.pos.z < -1588.5) {
      player.pos.z = -1588.5;
      player.dashTimer = 0;
      player.knockbackTimer = 0;
      if ((player.airWallWarnCooldown || 0) <= 0) {
        player.airWallWarnCooldown = 1.65;
        AUDIO.uiClick();
        spawnRingVfx(new THREE.Vector3(player.pos.x, Math.max(2.2, player.pos.y + 1.0), -1588.8), 0.6, 3.0, 0x52f7ff, 0.35, 0.18);
        showToast(
          state.waterElementUnlocked
            ? "🌀 前方為極北斷流礁壁！請在水面按 [H] 關閉輕功水上飄（或按 C／點按鈕）安全潛入水下龍宮！"
            : "🌊 前方為極北斷流礁壁，無法越過！請先擊敗【河底巨鼋】獲得水行神通再由漩渦下潛！",
          "warn"
        );
      }
    } else if (prevPlayerZ <= -1604 && player.pos.z > -1620.0) {
      player.pos.z = -1620.0;
      player.dashTimer = 0;
      player.knockbackTimer = 0;
      if ((player.airWallWarnCooldown || 0) <= 0) {
        player.airWallWarnCooldown = 1.65;
        AUDIO.uiClick();
        showToast("🌊 前方為海底斷崖岩壁！請踏至【上浮水渦】按 [C] 或點「上浮返回大河」返回水面！", "warn");
      }
    }
    // 浩瀚大河與水下龍宮左右水界約束，防止橫向跑出水面或海底邊界
    if (player.pos.z < -1312 && player.pos.z > -1604) {
      player.pos.x = Math.max(-122, Math.min(122, player.pos.x));
    } else if (player.pos.z <= -1604 && player.pos.z >= -1890) {
      player.pos.x = Math.max(-82, Math.min(82, player.pos.x));
    }

    // 水下龍宮 ↔ 青雲宗外門 完整浮上／返潛流程（絕不允許繞過水渦徒步穿出海面穹頂！）
    if (!waterTransitionAnim.active) {
      const wkClearedNow = (state.waterKingDefeated || 0) > 0 || Boolean(state.hasLegendaryTrident);
      if (prevPlayerZ > -1910 && player.pos.z <= -1873) {
        if (wkClearedNow && player.waterTransitionCd <= 0 && (Math.abs(player.pos.x) <= 18 || player.pos.z <= -1885)) {
          surfaceToQingyunSect();
          return;
        }
        if (player.pos.z < -1886) {
          player.pos.z = -1886;
          player.dashTimer = 0;
        }
      } else if (prevPlayerZ <= -1910) {
        const pool = world.QINGYUN_SPIRIT_POOL || { x: 0, z: -1940 };
        const dPool = Math.hypot(player.pos.x - pool.x, player.pos.z - pool.z);
        if (player.waterTransitionCd <= 0 && !player.swordFlight && dPool <= 5.4 && player.pos.z >= -1944.5) {
          diveFromQingyunPool();
          return;
        }
        if (player.pos.z > -1935.5) {
          player.pos.z = -1935.5;
          player.dashTimer = 0;
          if ((player.airWallWarnCooldown || 0) <= 0) {
            player.airWallWarnCooldown = 1.65;
            AUDIO.uiClick();
            showToast("🌊 前方為青雲山南側絕壁！請踏入【青雲碧波湧泉】按 [C] 或點按鈕潛返水下龍宮！", "warn");
          }
        }
      }
    }

    player.pos.y = world.getHeightAt(player.pos.x, player.pos.z) + player.flightAltOffset - (player.waterSinkTimer > 0 ? Math.min(2.2, player.waterSinkTimer * 3.0) : 0);

    const md = player.meshData;
    md.root.position.copy(player.pos);
    md.root.rotation.y = player.rotY;
    if (player.wolfForm && player.wolfMeshData) {
      player.wolfMeshData.root.visible = true;
      md.root.visible = false;
      player.wolfMeshData.root.position.copy(player.pos);
      player.wolfMeshData.root.rotation.y = player.rotY;
      if (player.wolfMeshData.wolfAura) player.wolfMeshData.wolfAura.rotation.z += dt * (moving ? 4.2 : 1.5);
      window.Entities3D.animateWolf(
        player.wolfMeshData,
        { moving, leaping: player.dashTimer > 0, attackAnim: player.attackTimer },
        dt,
        elapsed
      );
    } else {
      if (player.wolfMeshData) player.wolfMeshData.root.visible = false;
      md.root.visible = true;
      window.Entities3D.animatePlayer(
        md,
        {
          moving,
          speedRatio: effectiveMoveSpeed / DATA.PLAYER_BASE.moveSpeed,
          attackTimer: player.attackTimer,
          comboStep: player.comboStep,
          dashTimer: player.dashTimer,
          castingTimer: player.castingTimer,
          swordFlight: player.swordFlight,
          flipTimer: player.flipTimer,
          execPose: null
        },
        dt,
        elapsed
      );
    }

    // 移動離開上次存檔位置超過 3.5m 即標記為有未儲存進度
    if (lastSavedPos && !hasUnsavedChanges) {
      if (Math.hypot(player.pos.x - lastSavedPos.x, player.pos.z - lastSavedPos.z) > 3.5) {
        markUnsaved();
      }
    }

    // 動態顯示當前區域地名（僅地名改變時才寫入 DOM）
    const curLoc = getCurrentLocationName();
    if (curLoc !== lastLocLabel) {
      lastLocLabel = curLoc;
      const locEl = document.getElementById('minimap-loc-label');
      if (locEl) locEl.textContent = curLoc;
      const regSubEl = document.getElementById('hud-region-sub');
      if (regSubEl) regSubEl.textContent = getCurrentRegionKey() === 'qingyun' ? '第二域・青雲篇' : '第一域・青石荒野';
    }

    if (!sealHintShown) {
      const dSeal = Math.hypot(player.pos.x - world.SEAL_GATE_POS.x, player.pos.z - world.SEAL_GATE_POS.z);
      if (dSeal < 11.5) {
        sealHintShown = true;
        showToast('「古老的金色禁制封鎖著通往山外的道路……不知為何，胸口卻隱隱發熱。」', 'gold');
      }
    }
  }

  function updateMobs(dt, elapsed) {
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (!m.alive) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.alive = true;
          m.hp = m.maxHp;
          m.pos.copy(m.home);
          m.attackCd = 0.6;
          m.meshData.root.visible = Math.abs(m.pos.z - player.pos.z) <= 135;
          if (m.meshData.root.visible) spawnRingVfx(m.pos, 0.3, 1.8, 0xd9483b, 0.35, 0.15);
        }
        continue;
      }

      // 遠距小怪（距離玩家 > 95m）直接隱藏並跳過每幀骨架動畫與碰撞運算！
      if (Math.abs(m.pos.z - player.pos.z) > 95) {
        if (m.meshData.root.visible) m.meshData.root.visible = false;
        if (m.beamMesh && m.beamMesh.visible) m.beamMesh.visible = false;
        continue;
      }
      if (!m.meshData.root.visible) m.meshData.root.visible = true;

      if (m.attackCd > 0) m.attackCd -= dt;
      if (m.attackAnim > 0) m.attackAnim -= dt;
      if (m.rootedTimer > 0) m.rootedTimer = Math.max(0, m.rootedTimer - dt);
      if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
      if (m.blinkCd > 0) m.blinkCd -= dt;
      if (m.puddleCd > 0) m.puddleCd -= dt;
      if (m.diveCd > 0) m.diveCd -= dt;
      if (m.hitFlash > 0) {
        m.hitFlash -= dt;
        m.meshData.flashMaterials.forEach((mat) => mat.emissive.setHex(m.hitFlash > 0 ? 0xaa2211 : 0x000000));
      }

      const isWolf = m.enemyKey === 'mountain_wolf' || m.enemyKey === 'mountain_wolf_ch2';
      const isMarketThug = m.enemyKey === 'black_market_thug';
      const isWaterGhost = m.enemyKey === 'water_ghost';
      const isTurtle = m.enemyKey === 'river_turtle';
      const isWaterman = m.enemyKey === 'waterman';
      const isCaptain = m.enemyKey === 'qingyun_captain';
      const isDisciple = m.enemyKey === 'qingyun_disciple' || isCaptain;
      if (m.swordQiCd > 0) m.swordQiCd -= dt;

      // 內門演武廣場開戰前：小隊長教導 20 名青雲弟子齊練劍法，互不主動攻擊，直到玩家出手！
      if (m.isInnerPlazaSquad && m.squadPassive && !state.innerPlazaCleared && !innerPlazaBattleActive) {
        m.pos.copy(m.home);
        m.pos.y = world.getHeightAt(m.pos.x, m.pos.z);
        m.rotY = isCaptain ? 0 : Math.PI;
        const drillBeat = (elapsed * 0.95 + (isCaptain ? 0 : 0.35)) % 2.4;
        const drillSwing = drillBeat < 0.42 ? (0.42 - drillBeat) : 0;
        m.meshData.root.position.copy(m.pos);
        m.meshData.root.rotation.y = m.rotY;
        window.Entities3D.animateQingyunDisciple(m.meshData, { moving: false, flying: false, attackAnim: drillSwing }, dt, elapsed);
        continue;
      }
      const mSpdMult = (m.slowTimer || 0) > 0 ? 0.55 : 1.0;
      let moving = false;

      // 水下【水人】（2000 血 / 130 傷）：每個都會施展高壓【水線】攻擊！
      if (isWaterman && ((m.beamWindup || 0) > 0 || (m.beamActive || 0) > 0)) {
        if (!m.beamMesh) {
          const bLen = m.cfg.beamRange || 20.0;
          const bGrp = new THREE.Group();
          const core = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.26, bLen, 10),
            new THREE.MeshBasicMaterial({ color: 0xe0ffff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          core.rotation.x = Math.PI / 2;
          core.position.z = bLen / 2 + 0.6;
          const sheath = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.58, bLen, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: 0x24e6ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          sheath.rotation.x = Math.PI / 2;
          sheath.position.z = bLen / 2 + 0.6;
          bGrp.add(core, sheath);
          bGrp.visible = false;
          scene.add(bGrp);
          m.beamMesh = bGrp;
        }
        if (m.beamWindup > 0) {
          m.beamWindup -= dt;
          const aimX = player.pos.x - m.pos.x;
          const aimZ = player.pos.z - m.pos.z;
          m.rotY = Math.atan2(aimX, aimZ);
          m.beamDir.set(aimX, 0, aimZ).normalize();
          m.beamMesh.visible = false;
          if (m.beamWindup <= 0) {
            m.beamActive = m.cfg.beamDuration || 1.05;
            m.beamHitTick = 0;
            AUDIO.waterBeamPulse();
            m.beamMesh.visible = true;
          }
        } else if (m.beamActive > 0) {
          m.beamActive -= dt;
          m.beamMesh.visible = true;
          m.beamMesh.position.set(m.pos.x, m.pos.y + 1.55, m.pos.z);
          m.beamMesh.rotation.y = Math.atan2(m.beamDir.x, m.beamDir.z);
          m.beamMesh.rotation.z += dt * 14;
          m.beamHitTick -= dt;
          if (m.beamHitTick <= 0 && !player.dead) {
            m.beamHitTick = 0.52;
            const rx = player.pos.x - m.pos.x;
            const rz = player.pos.z - m.pos.z;
            const along = rx * m.beamDir.x + rz * m.beamDir.z;
            const perp = Math.abs(rx * (-m.beamDir.z) + rz * m.beamDir.x);
            if (along >= 0.3 && along <= (m.cfg.beamRange || 20) && perp <= 1.75 && Math.abs(player.pos.y - m.pos.y) <= 3.6) {
              damagePlayer(m.cfg.damage, '水人・高壓水線');
              spawnSparkBurst(new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z), 0x52f7ff, 10, 7);
            }
          }
          if (m.beamActive <= 0) {
            m.beamMesh.visible = false;
            m.attackCd = m.cfg.attackCooldown;
          }
        }
        m.pos.y = world.getHeightAt(m.pos.x, m.pos.z);
        m.meshData.root.position.copy(m.pos);
        m.meshData.root.rotation.y = m.rotY;
        window.Entities3D.animateWaterman(m.meshData, { moving: false, casting: true }, dt, elapsed);
        continue;
      }

      // 青雲宗外門弟子：血量 <=30% 後御劍飛在空中盤旋並發射青雲劍氣！
      if (isDisciple && m.isFlyingSword) {
        const targetAlt = m.cfg.flyAltitude || 7.8;
        m.flyAlt = Math.min(targetAlt, (m.flyAlt || 0) + dt * 14.0);
        const dxP = player.pos.x - m.pos.x;
        const dzP = player.pos.z - m.pos.z;
        const distP = Math.hypot(dxP, dzP);
        m.rotY = Math.atan2(dxP, dzP);
        if ((m.rootedTimer || 0) <= 0 && !player.dead && distP <= m.cfg.leashRange) {
          m.flyOrbitAngle += dt * 1.15;
          const desiredDist = 13.5;
          const gx = player.pos.x + Math.cos(m.flyOrbitAngle) * desiredDist;
          const zLo = m.isInnerPlazaSquad ? -2310 : -2098;
          const zHi = m.isInnerPlazaSquad ? -2120 : -1956;
          const gz = Math.max(zLo, Math.min(zHi, player.pos.z + Math.sin(m.flyOrbitAngle) * desiredDist));
          const ox = gx - m.pos.x;
          const oz = gz - m.pos.z;
          const od = Math.hypot(ox, oz);
          if (od > 0.6) {
            m.pos.x += (ox / od) * m.cfg.moveSpeed * 1.15 * mSpdMult * dt;
            m.pos.z += (oz / od) * m.cfg.moveSpeed * 1.15 * mSpdMult * dt;
          }
        }
        if (!player.dead && m.attackCd <= 0 && distP <= (m.cfg.flyAttackRange || 26)) {
          m.attackCd = m.cfg.attackCooldown;
          m.attackAnim = 0.36;
          AUDIO.swordWave();
          const start = new THREE.Vector3(m.pos.x, m.pos.y + 1.4, m.pos.z);
          const aim = new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z);
          const dir = aim.sub(start).normalize();
          const bolt = new THREE.Mesh(
            new THREE.ConeGeometry(0.22, 1.85, 6),
            new THREE.MeshBasicMaterial({ color: 0x7efffa, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          bolt.rotation.x = Math.PI / 2;
          const bGrp = new THREE.Group();
          bGrp.add(bolt);
          bGrp.position.copy(start);
          bGrp.lookAt(start.clone().add(dir));
          scene.add(bGrp);
          enemyProjectiles.push({
            kind: 'disciple_sword_bolt',
            label: '青雲弟子・御劍飛斬',
            mesh: bGrp,
            pos: start,
            dir,
            speed: m.cfg.flyBoltSpeed || 28,
            damage: m.cfg.damage,
            life: 2.0,
            hitPlayer: false,
            hitZombies: new Set()
          });
        }
        m.pos.x = Math.max(-62, Math.min(62, m.pos.x));
        m.pos.z = m.isInnerPlazaSquad ? Math.max(-2312, Math.min(-2118, m.pos.z)) : Math.max(-2100, Math.min(-1954, m.pos.z));
        m.pos.y = world.getHeightAt(m.pos.x, m.pos.z) + m.flyAlt;
        m.meshData.root.position.copy(m.pos);
        m.meshData.root.rotation.y = m.rotY;
        window.Entities3D.animateQingyunDisciple(m.meshData, { moving: true, flying: true, attackAnim: m.attackAnim }, dt, elapsed);
        continue;
      }

      // 大河小烏龜：半血潛水回血（下去再游上來恢復 10%~20% 血量！）
      if (isTurtle && (m.diveTimer || 0) > 0) {
        m.diveTimer = Math.max(0, m.diveTimer - dt);
        m.pos.y = world.getHeightAt(m.pos.x, m.pos.z);
        m.meshData.root.position.copy(m.pos);
        window.Entities3D.animateRiverTurtle(m.meshData, { moving: false, ramming: false, diving: true }, dt, elapsed);
        if (m.diveTimer <= 0) {
          const healPct = (m.cfg.healMinPct || 0.1) + Math.random() * ((m.cfg.healMaxPct || 0.2) - (m.cfg.healMinPct || 0.1));
          const healAmt = Math.round(m.maxHp * healPct);
          m.hp = Math.min(m.maxHp, m.hp + healAmt);
          AUDIO.waterSplash();
          spawnRingVfx(m.pos, 0.8, 4.2, 0x5ef2a8, 0.55, 0.16);
          addFloatingText(new THREE.Vector3(m.pos.x, m.pos.y + 2.3, m.pos.z), `+${healAmt} 潛水回血`, '#7dffb3', 17);
        }
        continue;
      }

      // 大河小烏龜：衝鋒撞擊動作（傷害 200）
      if (isTurtle && (m.ramTimer || 0) > 0) {
        m.ramTimer = Math.max(0, m.ramTimer - dt);
        m.pos.x += m.ramDir.x * (m.cfg.ramSpeed || 15.5) * dt;
        m.pos.z = Math.max(-1404, m.pos.z + m.ramDir.z * (m.cfg.ramSpeed || 15.5) * dt);
        m.pos.y = world.getHeightAt(m.pos.x, m.pos.z);
        m.meshData.root.position.copy(m.pos);
        m.meshData.root.rotation.y = m.rotY;
        window.Entities3D.animateRiverTurtle(m.meshData, { moving: true, ramming: true, diving: false }, dt, elapsed);
        if (!m.ramHit && !player.dead && Math.hypot(player.pos.x - m.pos.x, player.pos.z - m.pos.z) <= 3.1 && Math.abs(player.pos.y - m.pos.y) <= 2.6) {
          m.ramHit = true;
          AUDIO.waterSplash();
          damagePlayer(m.cfg.damage, m.cfg.name);
        }
        continue;
      }

      // 黑風惡狼受擊兩下後的靈敏閃跳位移！
      if (isWolf && m.leapTimer > 0 && (m.rootedTimer || 0) <= 0) {
        m.leapTimer = Math.max(0, m.leapTimer - dt);
        const lp = 1 - m.leapTimer / (m.leapDur || 0.36);
        m.pos.x = m.leapStart.x + (m.leapTarget.x - m.leapStart.x) * lp;
        m.pos.z = m.leapStart.z + (m.leapTarget.z - m.leapStart.z) * lp;
        world.resolveCollision(m.pos, 0.7);
        m.pos.y = world.getHeightAt(m.pos.x, m.pos.z) + Math.sin(lp * Math.PI) * 2.3;
        m.rotY = Math.atan2(player.pos.x - m.pos.x, player.pos.z - m.pos.z);

        const md = m.meshData;
        md.root.position.copy(m.pos);
        md.root.rotation.y = m.rotY;
        window.Entities3D.animateWolf(md, { moving: false, leaping: true, attackAnim: 0 }, dt, elapsed);
        continue;
      }

      // 小怪／惡狼優先攻擊範圍內的友軍殭屍，無殭屍時才攻擊玩家！（黑市小弟不闖百毒門內殿、水鬼不闖漕幫碼頭戰場、小烏龜不闖河底巨鼋領地、水人不闖水人王殿！）
      const thugBlockedBySanctum = (isMarketThug && player.pos.z <= -706) || (isWaterGhost && player.pos.z <= -1162) || (isTurtle && player.pos.z <= -1412) || (isWaterman && player.pos.z <= -1798);
      const prioZ = findPriorityZombieTarget(
        m.pos,
        m.cfg.aggroRange,
        isMarketThug ? (z) => z.pos.z > -702 : isWaterGhost ? (z) => z.pos.z > -1158 : isTurtle ? (z) => z.pos.z > -1408 : null
      );
      const distToPlayer = Math.hypot(player.pos.x - m.pos.x, player.pos.z - m.pos.z);
      const heightDiff = player.pos.y - m.pos.y;
      const distFromHome = Math.hypot(m.pos.x - m.home.x, m.pos.z - m.home.z);

      // 青雲演武小隊長專屬招式：交戰時揮出一道凌厲【青雲劍氣】（傷害 500）！
      if (isCaptain && !player.dead && distToPlayer <= (m.cfg.swordQiRange || 28) && distFromHome <= (m.isInnerPlazaSquad ? 85 : m.cfg.leashRange) && (m.swordQiCd || 0) <= 0) {
        m.swordQiCd = m.cfg.swordQiCooldown || 3.8;
        m.attackAnim = 0.45;
        m.rotY = Math.atan2(player.pos.x - m.pos.x, player.pos.z - m.pos.z);
        AUDIO.swordWave();
        const start = new THREE.Vector3(m.pos.x, m.pos.y + 1.5, m.pos.z);
        const aim = new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z);
        const dir = aim.sub(start).normalize();
        const qGrp = new THREE.Group();
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(1.75, 0.16, 8, 20, Math.PI * 0.85),
          new THREE.MeshBasicMaterial({ color: 0x6ef8ff, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        arc.rotation.x = Math.PI / 2;
        arc.rotation.z = -Math.PI * 0.425;
        const coreArc = new THREE.Mesh(
          new THREE.TorusGeometry(1.75, 0.08, 8, 20, Math.PI * 0.8),
          new THREE.MeshBasicMaterial({ color: 0xfff6b8, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        coreArc.rotation.x = Math.PI / 2;
        coreArc.rotation.z = -Math.PI * 0.4;
        qGrp.add(arc, coreArc);
        qGrp.position.copy(start);
        qGrp.lookAt(start.clone().add(dir));
        scene.add(qGrp);
        enemyProjectiles.push({
          kind: 'captain_sword_qi',
          label: '青雲演武小隊長・青雲劍氣',
          mesh: qGrp,
          pos: start,
          dir,
          speed: m.cfg.swordQiSpeed || 31,
          damage: m.cfg.swordQiDamage || 500,
          life: 2.1,
          hitPlayer: false,
          hitZombies: new Set()
        });
        addFloatingText(new THREE.Vector3(m.pos.x, m.pos.y + 2.75, m.pos.z), '⚔️ 青雲劍氣！', '#7efffa', 18);
      }

      // 水鬼專屬能力：交戰時於玩家腳下製造緩速水攤！
      if (isWaterGhost && !player.dead && !thugBlockedBySanctum && distToPlayer <= 18 && distFromHome <= m.cfg.leashRange && m.puddleCd <= 0) {
        m.puddleCd = m.cfg.puddleCooldown || 6.0;
        spawnWaterPuddle(player.pos, m.cfg.puddleRadius || 5.2, m.cfg.puddleDuration || 7.5);
        addFloatingText(new THREE.Vector3(m.pos.x, m.pos.y + 2.5, m.pos.z), '💧 水攤緩速！', '#6bffea', 16);
      }

      if (prioZ && distFromHome <= m.cfg.leashRange) {
        const dx = prioZ.pos.x - m.pos.x;
        const dz = prioZ.pos.z - m.pos.z;
        const distZ = Math.hypot(dx, dz);
        m.rotY = Math.atan2(dx, dz);

        if (distZ > m.cfg.attackRange) {
          if ((m.rootedTimer || 0) <= 0) {
            if (isMarketThug && m.blinkCd <= 0 && distZ >= 5.2 && distZ <= 20) {
              // 地下黑市小弟專屬能力：瞬身閃至目標背後！
              m.blinkCd = m.cfg.blinkCooldown || 4.6;
              spawnDashGhost(m.pos, m.rotY);
              AUDIO.wolfBlink();
              m.pos.x = prioZ.pos.x - Math.sin(prioZ.rotY) * 2.1;
              m.pos.z = prioZ.pos.z - Math.cos(prioZ.rotY) * 2.1;
              spawnSparkBurst(m.pos, 0xa84dff, 8, 5.5);
              addFloatingText(new THREE.Vector3(m.pos.x, m.pos.y + 2.4, m.pos.z), '瞬身！', '#d46eff', 15);
            } else {
              const inv = 1 / Math.max(0.001, distZ);
              m.pos.x += dx * inv * m.cfg.moveSpeed * mSpdMult * dt;
              m.pos.z += dz * inv * m.cfg.moveSpeed * mSpdMult * dt;
              moving = true;
            }
          }
        } else if (m.attackCd <= 0) {
          m.attackCd = m.cfg.attackCooldown;
          m.attackAnim = isWolf ? 0.36 : 0.42;
          if (isWolf) {
            AUDIO.clawSlash(false);
            spawnClawMarkVfx(m.pos, m.rotY, 1.0, 0xff4b5c);
          }
          damageAllyZombie(prioZ, m.cfg.damage, m.cfg.name);
        }
      } else if (!player.dead && !thugBlockedBySanctum && (distToPlayer <= m.cfg.aggroRange || (m.isInnerPlazaSquad && innerPlazaBattleActive)) && distFromHome <= (m.isInnerPlazaSquad ? 85 : m.cfg.leashRange)) {
        const dx = player.pos.x - m.pos.x;
        const dz = player.pos.z - m.pos.z;
        m.rotY = Math.atan2(dx, dz);

        if (distToPlayer > m.cfg.attackRange) {
          if ((m.rootedTimer || 0) <= 0) {
            if (isMarketThug && m.blinkCd <= 0 && distToPlayer >= 5.2 && distToPlayer <= 20 && Math.abs(heightDiff) <= 3.0) {
              // 地下黑市小弟專屬能力：瞬身閃至玩家背後！
              m.blinkCd = m.cfg.blinkCooldown || 4.6;
              spawnDashGhost(m.pos, m.rotY);
              AUDIO.wolfBlink();
              m.pos.x = player.pos.x - Math.sin(player.rotY) * 2.1;
              m.pos.z = player.pos.z - Math.cos(player.rotY) * 2.1;
              spawnSparkBurst(m.pos, 0xa84dff, 8, 5.5);
              addFloatingText(new THREE.Vector3(m.pos.x, m.pos.y + 2.4, m.pos.z), '瞬身！', '#d46eff', 15);
            } else {
              const inv = 1 / Math.max(0.001, distToPlayer);
              m.pos.x += dx * inv * m.cfg.moveSpeed * mSpdMult * dt;
              m.pos.z += dz * inv * m.cfg.moveSpeed * mSpdMult * dt;
              moving = true;
            }
          }
        } else if (m.attackCd <= 0 && (isWaterman ? Math.abs(heightDiff) <= 5.0 : Math.abs(heightDiff) <= 2.4)) {
          // 玩家飛到高空 (> 2.4m) 時，地面野怪砍刀／爪擊完全打不到（水人則會發射高壓水線！）
          m.attackCd = m.cfg.attackCooldown;
          m.attackAnim = isWolf ? 0.36 : 0.42;
          if (isWaterman) {
            m.beamWindup = m.cfg.beamWindup || 0.55;
            m.beamDir.set(dx, 0, dz).normalize();
            spawnRingVfx(new THREE.Vector3(m.pos.x, m.pos.y + 1.4, m.pos.z), 0.3, 2.2, 0x48f2ff, 0.45, 0.16);
          } else if (isTurtle) {
            m.ramTimer = 0.32;
            m.ramHit = false;
            m.ramDir.set(dx, 0, dz).normalize();
            AUDIO.waterSplash();
          } else {
            if (isWolf) {
              AUDIO.clawSlash(false);
              spawnClawMarkVfx(m.pos, m.rotY, 1.0, 0xff4b5c);
            }
            damagePlayer(m.cfg.damage, m.cfg.name);
          }
        }
      } else if ((m.rootedTimer || 0) <= 0) {
        const pdx = m.patrolTarget.x - m.pos.x;
        const pdz = m.patrolTarget.z - m.pos.z;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist > 0.6) {
          m.rotY = Math.atan2(pdx, pdz);
          m.pos.x += (pdx / pDist) * (m.cfg.moveSpeed * 0.52) * dt;
          m.pos.z += (pdz / pDist) * (m.cfg.moveSpeed * 0.52) * dt;
          moving = true;
        } else {
          m.patrolWait -= dt;
          if (m.patrolWait <= 0) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * 5.2;
            m.patrolTarget.set(m.home.x + Math.cos(a) * r, 0, m.home.z + Math.sin(a) * r);
            m.patrolWait = 2.0 + Math.random() * 2.5;
          }
        }
      }

      if (isTurtle && m.pos.z < -1404) m.pos.z = -1404;
      if (isWaterman && m.pos.z < -1792) m.pos.z = -1792;
      if (isDisciple) {
        m.pos.z = m.isInnerPlazaSquad
          ? Math.max(-2312, Math.min(-2118, m.pos.z))
          : Math.max(-2102, Math.min(-1954, m.pos.z));
      }
      world.resolveCollision(m.pos, isWolf ? 0.72 : 0.65);
      m.pos.y = world.getHeightAt(m.pos.x, m.pos.z);

      const md = m.meshData;
      md.root.position.copy(m.pos);
      md.root.rotation.y = m.rotY;
      if (isWolf) {
        window.Entities3D.animateWolf(md, { moving, leaping: false, attackAnim: m.attackAnim }, dt, elapsed);
      } else if (isTurtle) {
        window.Entities3D.animateRiverTurtle(md, { moving, ramming: false, diving: false }, dt, elapsed);
      } else if (isWaterman) {
        window.Entities3D.animateWaterman(md, { moving, casting: false }, dt, elapsed);
      } else if (isDisciple) {
        window.Entities3D.animateQingyunDisciple(md, { moving, flying: false, attackAnim: m.attackAnim }, dt, elapsed);
      } else {
        window.Entities3D.animateThug(md, { moving, attackAnim: m.attackAnim, hitFlash: m.hitFlash }, dt, elapsed);
      }
    }
  }

  function updateBoss(dt, elapsed) {
    if (!boss) return;

    if (!boss.alive) {
      boss.respawnTimer -= dt;
      if (boss.respawnTimer <= 0) {
        resetBossForFight();
      }
      return;
    }

    const md = boss.meshData;
    if (boss.rootedTimer > 0) boss.rootedTimer = Math.max(0, boss.rootedTimer - dt);
    if (boss.hitFlash > 0) {
      boss.hitFlash -= dt;
      md.flashMaterials.forEach((mat) => mat.emissive.setHex(boss.hitFlash > 0 ? 0x992211 : 0x000000));
    }

    const dx = player.pos.x - boss.pos.x;
    const dz = player.pos.z - boss.pos.z;
    const dist = Math.hypot(dx, dz);
    const playerInHall = world.isInsideGrandHall(player.pos.x, player.pos.z, -1.2);
    const playerNearHall = world.isInsideGrandHall(player.pos.x, player.pos.z, -10);

    if (!boss.engaged) {
      window.Entities3D.animateBoss(md, { state: 'idle', moving: false, chargePct: 0, execPct: 0 }, dt, elapsed);
      if (!player.dead && playerInHall) {
        boss.engaged = true;
        boss.state = 'chase';
        boss.skillGapTimer = 1.25;
        if (!hallEnterNotified) {
          hallEnterNotified = true;
        }
        showToast('踏入荒山古廟大殿！「哪來的野小子，敢闖野狗幫大殿？那塊破玉佩老子收下了！」— 刀疤劉', 'warn');
        updateBossHUD();
      }
      return;
    }

    if (player.dead || !playerNearHall) {
      resetBossForFight();
      return;
    }

    // 刀疤劉優先鎖定大殿內的友軍殭屍！
    const bossPrioZ = findPriorityZombieTarget(boss.pos, 52, (z) => world.isInsideGrandHall(z.pos.x, z.pos.z, -2));
    const bTargetPos = bossPrioZ ? bossPrioZ.pos : player.pos;
    const bdx = bTargetPos.x - boss.pos.x;
    const bdz = bTargetPos.z - boss.pos.z;
    const bDist = Math.hypot(bdx, bdz);

    const skills = boss.cfg.skills;
    let bossMoving = false;
    let chargePct = 0;
    let execPct = 0;

    if (boss.state === 'chase') {
      boss.rotY = Math.atan2(bdx, bdz);
      if ((boss.rootedTimer || 0) <= 0 && bDist > 4.4) {
        const inv = 1 / Math.max(0.001, bDist);
        boss.pos.x += bdx * inv * boss.cfg.moveSpeed * dt;
        boss.pos.z += bdz * inv * boss.cfg.moveSpeed * dt;
        bossMoving = true;
      }
      md.bladeMat.emissiveIntensity = 0.12;
      md.telegraphGroup.visible = false;
      md.spinVortex.material.opacity = 0;

      boss.skillGapTimer -= dt;
      if (boss.skillGapTimer <= 0) {
        // 距離拉遠時優先使出「霸王大跳重壓」撲殺；近距離依序輪替三大招式！
        const wantLeap = (bDist > 10.5 && bDist <= 34) || (boss.nextSkill === 'leapCrush' && bDist <= 34);
        if (wantLeap) {
          boss.state = 'charge_leap';
          boss.stateTimer = 0;
          boss.nextSkill = 'heavySlam';
          boss.leapStart.copy(boss.pos);
          boss.leapTarget.copy(bTargetPos);
          AUDIO.bossCharge(false);
          showToast('⚠️ 刀疤劉深蹲蓄力 1.5 秒——快逃離落點躲避【霸王大跳重壓】！', 'warn');
        } else if (bDist <= 9.8) {
          if (boss.nextSkill === 'heavySlam') {
            boss.state = 'charge_slam';
            boss.stateTimer = 0;
            boss.nextSkill = 'whirlwind';
            AUDIO.bossCharge(false);
            showToast('⚠️ 刀疤劉舉劍蓄力 0.7 秒——【裂地重斬】即將落下！', 'warn');
          } else {
            boss.state = 'charge_spin';
            boss.stateTimer = 0;
            boss.nextSkill = 'leapCrush';
            boss.spinHitDealt = false;
            boss.spinHitZombies = new Set();
            AUDIO.bossCharge(true);
            showToast('⚠️ 刀疤劉拖劍蓄力 1.0 秒——小心【拖劍狂風斬】！', 'warn');
          }
        }
      }
    } else if (boss.state === 'charge_slam') {
      boss.stateTimer += dt;
      chargePct = Math.min(1, boss.stateTimer / skills.heavySlam.chargeTime);
      if (chargePct < 0.68) {
        boss.rotY = Math.atan2(bdx, bdz);
      }

      md.bladeMat.emissiveIntensity = 0.25 + chargePct * 2.4;
      md.telegraphGroup.visible = true;
      const r = skills.heavySlam.radius;
      md.telegraphGroup.scale.set(r, 1, r);
      md.fillDisc.scale.set(Math.max(0.02, chargePct), Math.max(0.02, chargePct), 1);

      if (boss.stateTimer >= skills.heavySlam.chargeTime) {
        boss.state = 'exec_slam';
        boss.stateTimer = 0;
        md.telegraphGroup.visible = false;
        AUDIO.bossSlam();
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.72);

        const slamCenter = boss.pos.clone();
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(slamCenter);
          if (bossVfx) {
            bossVfx.spawnSlash3D(slamCenter, boss.rotY, { radius: r * 0.72, clockwise: true, color: 0xff5722, coreColor: 0xfef08a });
            bossVfx.spawnSlam3D(slamCenter, { radius: r, color: 0xff4b26, coreColor: 0xfef08a });
          }
          if (bossSfx) { bossSfx.playSlash(1.0, pan); bossSfx.playSlamImpact(1.0, pan); }
        }
        spawnRingVfx(slamCenter, 0.8, r, 0xff4b26, 0.65, 0.22);
        spawnRingVfx(slamCenter, 0.4, r * 0.72, 0xffb84d, 0.5, 0.3);
        spawnSparkBurst(slamCenter, 0xff6224, 24, 9.5);

        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - slamCenter.x, z.pos.z - slamCenter.z) <= r) {
            damageAllyZombie(z, skills.heavySlam.damage, '刀疤劉・裂地重斬');
          }
        }
        const pDist = Math.hypot(player.pos.x - slamCenter.x, player.pos.z - slamCenter.z);
        if (pDist <= r && (player.pos.y - slamCenter.y) <= 3.2) {
          damagePlayer(skills.heavySlam.damage, '刀疤劉・裂地重斬');
        }
      }
    } else if (boss.state === 'exec_slam') {
      boss.stateTimer += dt;
      execPct = Math.min(1, boss.stateTimer / 0.75);
      md.bladeMat.emissiveIntensity = Math.max(0.1, 2.0 - boss.stateTimer * 3.5);
      if (boss.stateTimer >= 0.75) {
        boss.state = 'recover';
        boss.stateTimer = 0;
      }
    } else if (boss.state === 'charge_spin') {
      boss.stateTimer += dt;
      chargePct = Math.min(1, boss.stateTimer / skills.whirlwind.chargeTime);
      if (chargePct < 0.75) {
        boss.rotY = Math.atan2(bdx, bdz);
      }

      md.bladeMat.emissiveIntensity = 0.25 + chargePct * 2.5;
      if (Math.random() < 0.34) {
        spawnSparkBurst(
          new THREE.Vector3(boss.pos.x + Math.cos(boss.rotY) * 1.9, boss.pos.y, boss.pos.z - Math.sin(boss.rotY) * 1.9),
          0xff9d3b,
          1,
          3.4
        );
      }

      md.telegraphGroup.visible = true;
      const r = skills.whirlwind.radius;
      md.telegraphGroup.scale.set(r, 1, r);
      md.fillDisc.scale.set(Math.max(0.02, chargePct), Math.max(0.02, chargePct), 1);

      if (boss.stateTimer >= skills.whirlwind.chargeTime) {
        boss.state = 'exec_spin';
        boss.stateTimer = 0;
        boss.spinHitDealt = false;
        boss.spinHitZombies = new Set();
        md.telegraphGroup.visible = false;
        AUDIO.bossSpin();
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(boss.pos);
          if (bossVfx) {
            bossVfx.spawnSlash3D(boss.pos, boss.rotY, { radius: r * 0.85, clockwise: false, color: 0xf97316, coreColor: 0xfff7ed });
            bossVfx.spawnWindThrust3D(boss.pos, boss.rotY, { length: r * 1.15, color: 0xfb923c, coreColor: 0xfef08a });
          }
          if (bossSfx) { bossSfx.playWindThrust(1.1, pan); bossSfx.playSlash(1.2, pan); }
        }
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.42);
        spawnRingVfx(boss.pos, 1.2, r, 0xff7729, 0.55, 1.25);
      }
    } else if (boss.state === 'exec_spin') {
      boss.stateTimer += dt;
      const dur = 0.58;
      execPct = Math.min(1, boss.stateTimer / dur);
      boss.rotY += ((Math.PI * 2 * 1.25) / dur) * dt;
      md.spinVortex.material.opacity = Math.sin(execPct * Math.PI) * 0.74;
      md.spinVortex.rotation.z += dt * 16;

      if (execPct >= 0.15) {
        if (!boss.spinHitZombies) boss.spinHitZombies = new Set();
        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && !boss.spinHitZombies.has(z) && Math.hypot(z.pos.x - boss.pos.x, z.pos.z - boss.pos.z) <= skills.whirlwind.radius) {
            boss.spinHitZombies.add(z);
            damageAllyZombie(z, skills.whirlwind.damage, '刀疤劉・拖劍狂風斬');
          }
        }
        if (!boss.spinHitDealt) {
          const pDist = Math.hypot(player.pos.x - boss.pos.x, player.pos.z - boss.pos.z);
          if (pDist <= skills.whirlwind.radius && Math.abs(player.pos.y - boss.pos.y) <= 3.6) {
            boss.spinHitDealt = true;
            damagePlayer(skills.whirlwind.damage, '刀疤劉・拖劍狂風斬');
          }
        }
      }

      if (boss.stateTimer >= dur) {
        md.spinVortex.material.opacity = 0;
        boss.state = 'recover';
        boss.stateTimer = 0;
      }
    } else if (boss.state === 'charge_leap') {
      // 霸王大跳重壓：蓄力 1.5 秒，前 1.05 秒追蹤優先目標落點（殭屍優先）、後 0.45 秒鎖定落點
      boss.stateTimer += dt;
      chargePct = Math.min(1, boss.stateTimer / skills.leapCrush.chargeTime);
      if (chargePct < 0.72) {
        boss.leapTarget.set(bTargetPos.x, world.getHeightAt(bTargetPos.x, bTargetPos.z), bTargetPos.z);
        const hb0 = world.HALL_BOUNDS;
        boss.leapTarget.x = Math.max(hb0.centerX - hb0.halfW + 3.5, Math.min(hb0.centerX + hb0.halfW - 3.5, boss.leapTarget.x));
        boss.leapTarget.z = Math.max(hb0.centerZ - hb0.halfD + 6.8, Math.min(hb0.centerZ + hb0.halfD - 3.0, boss.leapTarget.z));
      }
      boss.rotY = Math.atan2(boss.leapTarget.x - boss.pos.x, boss.leapTarget.z - boss.pos.z);
      md.bladeMat.emissiveIntensity = 0.35 + chargePct * 2.5;

      if (bossLeapTelegraph) {
        const r = skills.leapCrush.radius;
        bossLeapTelegraph.group.visible = true;
        bossLeapTelegraph.group.position.set(boss.leapTarget.x, boss.leapTarget.y + 0.14, boss.leapTarget.z);
        bossLeapTelegraph.group.scale.set(r, 1, r);
        bossLeapTelegraph.inner.scale.set(Math.max(0.02, chargePct), Math.max(0.02, chargePct), 1);
      }

      if (boss.stateTimer >= skills.leapCrush.chargeTime) {
        boss.state = 'exec_leap';
        boss.stateTimer = 0;
        boss.leapStart.copy(boss.pos);
        AUDIO.dash();
        spawnRingVfx(boss.pos, 0.8, 4.5, 0xffaa33, 0.38, 0.2);
      }
    } else if (boss.state === 'exec_leap') {
      // 高高躍起飛撲並重壓目標（拋物線最高離地 +9.8m，落地傷害 70！）
      boss.stateTimer += dt;
      const flight = skills.leapCrush.flightTime;
      execPct = Math.min(1, boss.stateTimer / flight);
      boss.pos.x = boss.leapStart.x + (boss.leapTarget.x - boss.leapStart.x) * execPct;
      boss.pos.z = boss.leapStart.z + (boss.leapTarget.z - boss.leapStart.z) * execPct;
      const baseFloorY = world.getHeightAt(boss.pos.x, boss.pos.z);
      const jumpArcY = Math.sin(execPct * Math.PI) * 9.8;
      boss.pos.y = baseFloorY + jumpArcY;

      if (bossLeapTelegraph) {
        bossLeapTelegraph.group.visible = true;
        bossLeapTelegraph.inner.scale.set(1, 1, 1);
      }

      if (boss.stateTimer >= flight) {
        boss.pos.x = boss.leapTarget.x;
        boss.pos.z = boss.leapTarget.z;
        boss.pos.y = world.getHeightAt(boss.pos.x, boss.pos.z);
        if (bossLeapTelegraph) bossLeapTelegraph.group.visible = false;

        AUDIO.bossSlam();
        camCtrl.shakeIntensity = Math.max(camCtrl.shakeIntensity, 0.96);

        const r = skills.leapCrush.radius;
        if (bossVfx || bossSfx) {
          const pan = getBossSfxPan(boss.pos);
          if (bossVfx) bossVfx.spawnSlam3D(boss.pos, { radius: r * 1.12, color: 0xef4444, coreColor: 0xffffff });
          if (bossSfx) bossSfx.playSlamImpact(1.15, pan);
        }
        spawnRingVfx(boss.pos, 0.9, r * 1.15, 0xff2e1f, 0.72, 0.22);
        spawnRingVfx(boss.pos, 0.5, r * 0.78, 0xffb84d, 0.55, 0.34);
        spawnSparkBurst(boss.pos, 0xff5a22, 32, 11.5);

        for (let zi = allyZombies.length - 1; zi >= 0; zi--) {
          const z = allyZombies[zi];
          if (z.alive && Math.hypot(z.pos.x - boss.pos.x, z.pos.z - boss.pos.z) <= r) {
            damageAllyZombie(z, skills.leapCrush.damage, '刀疤劉・霸王大跳重壓');
          }
        }
        const pDist = Math.hypot(player.pos.x - boss.pos.x, player.pos.z - boss.pos.z);
        if (pDist <= r && (player.pos.y - boss.pos.y) <= 4.0) {
          damagePlayer(skills.leapCrush.damage, '刀疤劉・霸王大跳重壓');
        }
        boss.state = 'recover';
        boss.stateTimer = 0;
      }
    } else if (boss.state === 'recover') {
      boss.stateTimer += dt;
      md.bladeMat.emissiveIntensity = 0.1;
      if (boss.stateTimer >= 1.25) {
        boss.state = 'chase';
        boss.skillGapTimer = 1.35;
      }
    }

    // 限制刀疤劉在大殿內部範圍內活動，大跳騰空時保留拋物線高度
    const hb = world.HALL_BOUNDS;
    boss.pos.x = Math.max(hb.centerX - hb.halfW + 3.2, Math.min(hb.centerX + hb.halfW - 3.2, boss.pos.x));
    boss.pos.z = Math.max(hb.centerZ - hb.halfD + 6.5, Math.min(hb.centerZ + hb.halfD - 2.6, boss.pos.z));
    if (boss.state !== 'exec_leap') {
      world.resolveCollision(boss.pos, 1.25);
      boss.pos.y = world.getHeightAt(boss.pos.x, boss.pos.z);
    }

    md.root.position.copy(boss.pos);
    md.root.rotation.y = boss.rotY;
    window.Entities3D.animateBoss(md, { state: boss.state, moving: bossMoving, chargePct, execPct }, dt, elapsed);

    updateBossHUD();
  }

  function updateProjectilesAndVfx(dt, elapsed) {
    updateVastOceanAndPanguAxe(dt, elapsed);
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.dir, p.speed * dt);
      p.pos.y = world.getHeightAt(p.pos.x, p.pos.z) + 1.25 + (p.altOffset || 0);
      p.mesh.position.copy(p.pos);

      const projR = p.hitRadius ? Math.min(3.4, p.hitRadius * 0.65) : 2.2;
      mobs.forEach((m, idx) => {
        if (!m.alive || p.hitIds.has(`m_${idx}`)) return;
        if (Math.abs((m.pos.y + 1.2) - p.pos.y) <= 3.2 && Math.hypot(m.pos.x - p.pos.x, m.pos.z - p.pos.z) < projR) {
          p.hitIds.add(`m_${idx}`);
          damageMob(m, p.damage, true);
        }
      });
      summonedCorpses.forEach((c, idx) => {
        if (!c.alive || p.hitIds.has(`c_${idx}`)) return;
        if (Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 2.2) {
          p.hitIds.add(`c_${idx}`);
          damageSummonedCorpse(c, p.damage, true);
        }
      });
      if (boss && boss.alive && !p.hitIds.has('boss')) {
        if (Math.hypot(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z) < 2.8) {
          p.hitIds.add('boss');
          damageBoss(p.damage, true);
        }
      }
      if (corpseDaoist && corpseDaoist.alive && !p.hitIds.has('corpse_daoist')) {
        if (Math.hypot(corpseDaoist.pos.x - p.pos.x, corpseDaoist.pos.z - p.pos.z) < 2.5) {
          p.hitIds.add('corpse_daoist');
          damageCorpseDaoist(p.damage, true);
        }
      }
      if (bloodWolfKing && bloodWolfKing.alive && !p.hitIds.has('blood_wolf_king')) {
        if (Math.hypot(bloodWolfKing.pos.x - p.pos.x, bloodWolfKing.pos.z - p.pos.z) < 3.2) {
          p.hitIds.add('blood_wolf_king');
          damageBloodWolfKing(p.damage, true);
        }
      }
      if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && !p.hitIds.has('thousand_faces')) {
        if (Math.hypot(thousandFaces.pos.x - p.pos.x, thousandFaces.pos.z - p.pos.z) < 2.6) {
          p.hitIds.add('thousand_faces');
          damageThousandFaces(p.damage, true);
        }
      }
      if (poisonWidow && poisonWidow.alive && !p.hitIds.has('poison_widow')) {
        if (Math.hypot(poisonWidow.pos.x - p.pos.x, poisonWidow.pos.z - p.pos.z) < 2.6) {
          p.hitIds.add('poison_widow');
          damagePoisonWidow(p.damage, true);
        }
      }
      if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && !p.hitIds.has('iron_palm')) {
        if (Math.hypot(ironPalmBoss.pos.x - p.pos.x, ironPalmBoss.pos.z - p.pos.z) < 3.0) {
          p.hitIds.add('iron_palm');
          damageIronPalmBoss(p.damage, true);
        }
      }
      if (bloodWolfGod && bloodWolfGod.alive && !p.hitIds.has('blood_wolf_god')) {
        if (Math.hypot(bloodWolfGod.pos.x - p.pos.x, bloodWolfGod.pos.z - p.pos.z) < (p.hitRadius || 3.0)) {
          p.hitIds.add('blood_wolf_god');
          damageBloodWolfGod(p.damage, true);
        }
      }
      if (giantTurtleBoss && giantTurtleBoss.alive && !p.hitIds.has('giant_turtle')) {
        if (Math.hypot(giantTurtleBoss.pos.x - p.pos.x, giantTurtleBoss.pos.z - p.pos.z) < (p.hitRadius ? p.hitRadius + 2.2 : 4.8)) {
          p.hitIds.add('giant_turtle');
          damageGiantTurtleBoss(p.damage, true);
        }
      }
      if (waterKingBoss && waterKingBoss.alive && !p.hitIds.has('water_king')) {
        if (Math.hypot(waterKingBoss.pos.x - p.pos.x, waterKingBoss.pos.z - p.pos.z) < (p.hitRadius ? p.hitRadius + 1.0 : 2.8)) {
          p.hitIds.add('water_king');
          damageWaterKingBoss(p.damage, true);
        }
      }
      if (zhaoWujiBoss && zhaoWujiBoss.alive && !p.hitIds.has('zhao_wuji')) {
        if (Math.abs((zhaoWujiBoss.pos.y + 1.5) - p.pos.y) <= 3.6 && Math.hypot(zhaoWujiBoss.pos.x - p.pos.x, zhaoWujiBoss.pos.z - p.pos.z) < (p.hitRadius ? p.hitRadius + 0.9 : 2.6)) {
          p.hitIds.add('zhao_wuji');
          damageZhaoWujiBoss(p.damage, true);
        }
      }
      if (arrayElderBoss && arrayElderBoss.alive && !p.hitIds.has('array_elder')) {
        if (Math.abs((arrayElderBoss.pos.y + 1.5) - p.pos.y) <= 3.6 && Math.hypot(arrayElderBoss.pos.x - p.pos.x, arrayElderBoss.pos.z - p.pos.z) <= (p.hitRadius || 2.5) + 1.4) {
          p.hitIds.add('array_elder');
          damageArrayElderBoss(p.damage, true);
        }
      }
      elderClones.forEach((cl, ci) => {
        const key = 'elder_clone_' + ci;
        if (cl.alive && !p.hitIds.has(key) && Math.hypot(cl.pos.x - p.pos.x, cl.pos.z - p.pos.z) <= (p.hitRadius || 2.5) + 1.1) {
          p.hitIds.add(key);
          damageElderClone(cl, p.damage, true);
        }
      });
      if (namelessSoulBoss && namelessSoulBoss.alive && !p.hitIds.has('nameless_soul')) {
        if (Math.abs((namelessSoulBoss.pos.y + 1.6) - p.pos.y) <= 4.0 && Math.hypot(namelessSoulBoss.pos.x - p.pos.x, namelessSoulBoss.pos.z - p.pos.z) < (p.hitRadius ? p.hitRadius + 1.0 : 2.8)) {
          p.hitIds.add('nameless_soul');
          damageNamelessSoulBoss(p.damage, true);
        }
      }
      if (world && world.BELL_PEAK_CENTER && !p.hitIds.has('qingyun_bell')) {
        const bc = world.BELL_PEAK_CENTER;
        if (Math.hypot(bc.x - p.pos.x, bc.z - p.pos.z) < (p.hitRadius || 3.4) + 1.8) {
          p.hitIds.add('qingyun_bell');
          strikeQingyunBell(p.pos);
        }
      }
      ancientWaterSouls.forEach((as, idx) => {
        const key = 'as_' + idx;
        if (as.alive && !p.hitIds.has(key) && Math.hypot(as.pos.x - p.pos.x, as.pos.z - p.pos.z) < (p.hitRadius || 2.2)) {
          p.hitIds.add(key);
          damageAncientWaterSoul(as, p.damage, true);
        }
      });
      summonedBloodWolves.forEach((sw, idx) => {
        const key = 'sw_' + idx;
        if (sw.alive && !p.hitIds.has(key) && Math.hypot(sw.pos.x - p.pos.x, sw.pos.z - p.pos.z) < 2.2) {
          p.hitIds.add(key);
          damageSummonedBloodWolf(sw, p.damage, true);
        }
      });

      if (p.life <= 0) {
        scene.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }

    // 【初開・金】周身 12 顆小金塊刺懸停瞄準與高速追敵飛刺
    for (let i = metalSpikes.length - 1; i >= 0; i--) {
      const sp = metalSpikes[i];
      if (!sp.launched) {
        sp.hoverDelay -= dt;
        sp.orbitAngle += dt * 4.2;
        const orbR = sp.orbitRadius || 1.8;
        sp.pos.set(
          player.pos.x + Math.cos(sp.orbitAngle) * orbR,
          player.pos.y + sp.heightOff + Math.sin(elapsed * 10 + i) * 0.08,
          player.pos.z + Math.sin(sp.orbitAngle) * orbR
        );
        sp.mesh.position.copy(sp.pos);

        if (sp.target && sp.target.ref.alive) {
          const tPos = new THREE.Vector3(sp.target.ref.pos.x, sp.target.ref.pos.y + (sp.target.kind === 'boss' ? 1.8 : 1.15), sp.target.ref.pos.z);
          sp.mesh.lookAt(tPos);
        } else {
          sp.mesh.lookAt(sp.pos.clone().add(sp.dir));
        }

        if (sp.hoverDelay <= 0) {
          sp.launched = true;
          AUDIO.metalSpikeLaunch();
          if (sp.target && sp.target.ref.alive) {
            const tPos = new THREE.Vector3(sp.target.ref.pos.x, sp.target.ref.pos.y + (sp.target.kind === 'boss' ? 1.8 : 1.15), sp.target.ref.pos.z);
            sp.dir.subVectors(tPos, sp.pos).normalize();
          }
        }
        continue;
      }

      sp.life -= dt;
      // 輕度追蹤鎖定敵人，確保金塊刺精準刺中！
      if (sp.target && sp.target.ref.alive) {
        const tPos = new THREE.Vector3(sp.target.ref.pos.x, sp.target.ref.pos.y + (sp.target.kind === 'boss' ? 1.8 : 1.15), sp.target.ref.pos.z);
        const desired = tPos.clone().sub(sp.pos).normalize();
        sp.dir.lerp(desired, Math.min(1, dt * 11)).normalize();
      }
      sp.pos.addScaledVector(sp.dir, 36 * dt);
      sp.mesh.position.copy(sp.pos);
      sp.mesh.lookAt(sp.pos.clone().add(sp.dir));

      let hit = false;
      if (boss && boss.alive && Math.hypot(boss.pos.x - sp.pos.x, boss.pos.z - sp.pos.z) < 2.2) {
        damageBoss(sp.damage, true);
        hit = true;
      } else if (corpseDaoist && corpseDaoist.alive && Math.hypot(corpseDaoist.pos.x - sp.pos.x, corpseDaoist.pos.z - sp.pos.z) < 2.0) {
        damageCorpseDaoist(sp.damage, true);
        hit = true;
      } else if (bloodWolfKing && bloodWolfKing.alive && Math.hypot(bloodWolfKing.pos.x - sp.pos.x, bloodWolfKing.pos.z - sp.pos.z) < 2.8) {
        damageBloodWolfKing(sp.damage, true);
        hit = true;
      } else if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && Math.hypot(thousandFaces.pos.x - sp.pos.x, thousandFaces.pos.z - sp.pos.z) < 2.2) {
        damageThousandFaces(sp.damage, true);
        hit = true;
      } else if (poisonWidow && poisonWidow.alive && Math.hypot(poisonWidow.pos.x - sp.pos.x, poisonWidow.pos.z - sp.pos.z) < 2.2) {
        damagePoisonWidow(sp.damage, true);
        hit = true;
      } else if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky && Math.hypot(ironPalmBoss.pos.x - sp.pos.x, ironPalmBoss.pos.z - sp.pos.z) < 2.6) {
        damageIronPalmBoss(sp.damage, true);
        hit = true;
      } else if (bloodWolfGod && bloodWolfGod.alive && Math.hypot(bloodWolfGod.pos.x - sp.pos.x, bloodWolfGod.pos.z - sp.pos.z) < 2.8) {
        damageBloodWolfGod(sp.damage, true);
        hit = true;
      } else if (giantTurtleBoss && giantTurtleBoss.alive && Math.hypot(giantTurtleBoss.pos.x - sp.pos.x, giantTurtleBoss.pos.z - sp.pos.z) < 4.8) {
        damageGiantTurtleBoss(sp.damage, true);
        hit = true;
      } else if (waterKingBoss && waterKingBoss.alive && Math.hypot(waterKingBoss.pos.x - sp.pos.x, waterKingBoss.pos.z - sp.pos.z) < 2.8) {
        damageWaterKingBoss(sp.damage, true);
        hit = true;
      } else if (zhaoWujiBoss && zhaoWujiBoss.alive && Math.abs((zhaoWujiBoss.pos.y + 1.5) - sp.pos.y) <= 2.8 && Math.hypot(zhaoWujiBoss.pos.x - sp.pos.x, zhaoWujiBoss.pos.z - sp.pos.z) < 2.4) {
        damageZhaoWujiBoss(sp.damage, true);
        hit = true;
      } else if (arrayElderBoss && arrayElderBoss.alive && Math.abs((arrayElderBoss.pos.y + 1.6) - sp.pos.y) <= 3.0 && Math.hypot(arrayElderBoss.pos.x - sp.pos.x, arrayElderBoss.pos.z - sp.pos.z) <= 2.4) {
        damageArrayElderBoss(sp.damage, true);
        hit = true;
      } else if (namelessSoulBoss && namelessSoulBoss.alive && Math.abs((namelessSoulBoss.pos.y + 1.6) - sp.pos.y) <= 3.2 && Math.hypot(namelessSoulBoss.pos.x - sp.pos.x, namelessSoulBoss.pos.z - sp.pos.z) < 2.6) {
        damageNamelessSoulBoss(sp.damage, true);
        hit = true;
      } else {
        for (let mIdx = 0; mIdx < mobs.length; mIdx++) {
          const m = mobs[mIdx];
          if (m.alive && Math.abs((m.pos.y + 1.15) - sp.pos.y) <= 2.4 && Math.hypot(m.pos.x - sp.pos.x, m.pos.z - sp.pos.z) < 1.6) {
            damageMob(m, sp.damage, true);
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (let cIdx = 0; cIdx < summonedCorpses.length; cIdx++) {
            const c = summonedCorpses[cIdx];
            if (c.alive && Math.hypot(c.pos.x - sp.pos.x, c.pos.z - sp.pos.z) < 1.5) {
              damageSummonedCorpse(c, sp.damage, true);
              hit = true;
              break;
            }
          }
        }
      }

      if (hit || sp.life <= 0) {
        if (hit) spawnSparkBurst(sp.pos, 0xffd24c, 4, 5.5);
        scene.remove(sp.mesh);
        metalSpikes.splice(i, 1);
      }
    }

    for (let i = lootOrbs.length - 1; i >= 0; i--) {
      const orb = lootOrbs[i];
      orb.age += dt;
      orb.meshData.orb.rotation.y += dt * 2.4;
      orb.meshData.orb.position.y = 0.72 + Math.sin(elapsed * 3.5 + i) * 0.16;

      const dist = Math.hypot(player.pos.x - orb.pos.x, player.pos.z - orb.pos.z);
      if (!player.dead && dist < 4.5 && orb.age > 0.35) {
        orb.pos.lerp(player.pos, Math.min(1, dt * 8));
        orb.meshData.root.position.set(orb.pos.x, world.getHeightAt(orb.pos.x, orb.pos.z), orb.pos.z);
      }
      if (!player.dead && dist < 1.55 && orb.age > 0.35) {
        const tier = DATA.RARITIES[orb.item.rarity].tier;
        AUDIO.loot(tier);
        addItemToInventory(orb.item, true);
        scene.remove(orb.meshData.root);
        lootOrbs.splice(i, 1);
      }
    }

    for (let i = vfxList.length - 1; i >= 0; i--) {
      const v = vfxList[i];
      v.life -= dt;
      const t = 1 - Math.max(0, v.life / v.maxLife);
      if (v.type === 'ring') {
        const cur = v.startR + (v.endR - v.startR) * (1 - Math.pow(1 - t, 2));
        v.mesh.scale.setScalar(cur);
        v.mesh.material.opacity = (1 - t) * 0.85;
      } else if (v.type === 'pillar') {
        v.mesh.scale.set(1 + t * 0.6, 1, 1 + t * 0.6);
        v.mesh.material.opacity = (1 - t) * 0.72;
      } else if (v.type === 'ghost') {
        v.mesh.material.opacity = (1 - t) * 0.36;
        v.mesh.scale.setScalar(1 + t * 0.15);
      } else if (v.type === 'spark') {
        v.vel.y -= 14 * dt;
        v.mesh.position.addScaledVector(v.vel, dt);
        v.mesh.material.opacity = 1 - t;
        v.mesh.rotation.x += dt * 8;
        v.mesh.rotation.y += dt * 8;
      } else if (v.type === 'claw') {
        if (v.vel) v.mesh.position.addScaledVector(v.vel, dt);
        v.mesh.scale.setScalar(1 + t * 0.28);
        v.mesh.children.forEach((ch) => {
          if (ch.material) ch.material.opacity = (1 - t) * 0.94;
        });
      } else if (v.type === 'blood_crescent') {
        if (v.vel) v.mesh.position.addScaledVector(v.vel, dt);
        v.mesh.scale.set(1 + t * 0.45, 1, 1 + t * 0.32);
        v.mesh.children.forEach((ch) => {
          if (ch.material) ch.material.opacity = (1 - t) * 0.95;
        });
      }
      if (v.life <= 0) {
        scene.remove(v.mesh);
        vfxList.splice(i, 1);
      }
    }
  }

  function updateCamera(dt) {
    // 若開啟 T 背後鎖定且目前沒按住右鍵，鏡頭自動平滑對齊玩家正後方
    if (camCtrl.lockBehind && !camCtrl.isDragging) {
      const targetYaw = player.rotY + Math.PI;
      let diff = targetYaw - camCtrl.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      camCtrl.yaw += diff * Math.min(1, dt * 9.5);
    }

    // 一劍開天全景拉遠鏡頭（蓄勢化劍略微拉遠、爆炸瞬間大幅拉遠並略微俯瞰，看清整片電火碎石與 44m 衝擊波！）
    if (heavenCamZoom.holdTimer > 0) {
      heavenCamZoom.holdTimer = Math.max(0, heavenCamZoom.holdTimer - dt);
    }
    const isExplodingWide = heavenCamZoom.holdTimer > 0;
    const isChargingHeaven = playerHeavenSplitAnim.active && !playerHeavenSplitAnim.impacted;
    const goalExtraDist = isExplodingWide ? 29.0 : (isChargingHeaven ? 14.5 : 0);
    const goalExtraH = isExplodingWide ? 9.5 : (isChargingHeaven ? 4.5 : 0);
    const goalFocusBlend = isExplodingWide ? 0.65 : (isChargingHeaven ? 0.5 : 0);
    const zoomRate = (isExplodingWide || isChargingHeaven) ? 5.8 : 2.8;
    heavenCamZoom.extraDist += (goalExtraDist - heavenCamZoom.extraDist) * Math.min(1, dt * zoomRate);
    heavenCamZoom.extraHeight += (goalExtraH - heavenCamZoom.extraHeight) * Math.min(1, dt * zoomRate);
    heavenCamZoom.focusBlend += (goalFocusBlend - heavenCamZoom.focusBlend) * Math.min(1, dt * zoomRate);

    const target = new THREE.Vector3(player.pos.x, player.pos.y + 1.85, player.pos.z);
    if (heavenCamZoom.focusBlend > 0.01) {
      const fb = heavenCamZoom.focusBlend;
      target.x = target.x * (1 - fb) + heavenCamZoom.focusPos.x * fb;
      target.y = target.y * (1 - fb) + (heavenCamZoom.focusPos.y + 4.5) * fb;
      target.z = target.z * (1 - fb) + heavenCamZoom.focusPos.z * fb;
    }
    const inHall = world.isInsideGrandHall(player.pos.x, player.pos.z, -1.0);
    const baseDist = inHall ? Math.min(camCtrl.distance, 19.0) : camCtrl.distance;
    const effectiveDist = baseDist + (inHall ? Math.min(heavenCamZoom.extraDist, 10.0) : heavenCamZoom.extraDist);
    let effectivePitch = inHall ? Math.min(camCtrl.pitch, 0.56) : camCtrl.pitch;
    if (heavenCamZoom.extraDist > 1.5 && !inHall) {
      const wideRatio = Math.min(1, heavenCamZoom.extraDist / 26.0);
      effectivePitch = effectivePitch * (1 - wideRatio * 0.45) + 0.44 * (wideRatio * 0.45);
    }

    const horizDist = Math.cos(effectivePitch) * effectiveDist;
    const vertDist = Math.sin(effectivePitch) * effectiveDist + (inHall ? Math.min(heavenCamZoom.extraHeight, 3.5) : heavenCamZoom.extraHeight);
    const desiredPos = new THREE.Vector3(
      target.x + Math.sin(camCtrl.yaw) * horizDist,
      target.y + vertDist,
      target.z + Math.cos(camCtrl.yaw) * horizDist
    );

    // 3D 攝影機防穿牆／防穿頂／防洞窟遮擋彈簧臂求解器
    const camSolved = world.resolveCameraPosition(target, desiredPos, player.pos);
    desiredPos.set(camSolved.x, camSolved.y, camSolved.z);
    if (camSolved.groundLift > 0 && effectivePitch < 0) {
      // 當仰角往上看天空時，攝影機貼近地面防穿模，同時等量抬升視線焦點，使仰視角度完全連續滑順！
      target.y += camSolved.groundLift;
    }

    if (camCtrl.shakeIntensity > 0.005) {
      desiredPos.x += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.4;
      desiredPos.y += (Math.random() - 0.5) * camCtrl.shakeIntensity * 1.4;
      camCtrl.shakeIntensity = Math.max(0, camCtrl.shakeIntensity - dt * 1.65);
    }

    // 沾染腐屍道人「迷昏臭氣」時：心神不寧、鏡頭劇烈暈眩搖晃！
    if (player.miasmaTimer > 0 && !player.dead) {
      const swayStrength = Math.min(1, player.miasmaTimer / 0.8);
      desiredPos.x += Math.sin(simElapsed * 5.2) * 0.95 * swayStrength;
      desiredPos.y += Math.cos(simElapsed * 3.9) * 0.48 * swayStrength;
      target.x += Math.cos(simElapsed * 4.7) * 0.45 * swayStrength;
      target.y += Math.sin(simElapsed * 6.1) * 0.25 * swayStrength;
    }

    const camLerp = camSolved.occluded ? Math.min(1, dt * 28) : Math.min(1, dt * 12);
    camera.position.lerp(desiredPos, camLerp);
    // 二次防穿牆保護：即使快速甩鏡頭或震動，也絕不讓插值過程短暫切穿牆面或穹頂！
    const camSafe = world.resolveCameraPosition(target, camera.position, player.pos);
    if (camSafe.occluded) {
      camera.position.set(camSafe.x, camSafe.y, camSafe.z);
    }
    camera.lookAt(target);
    if (player.miasmaTimer > 0 && !player.dead) {
      const swayStrength = Math.min(1, player.miasmaTimer / 0.8);
      camera.rotation.z += Math.sin(simElapsed * 4.4) * 0.085 * swayStrength;
    }
  }

  // --------------------------------------------------------------------------
  // 2D 螢幕投影層與小地圖
  // --------------------------------------------------------------------------
  let bossVfx = null;
  const bossSfx = typeof window.UnifiedBossSFX === 'function' ? new window.UnifiedBossSFX() : null;

  function projectToScreen(vec3) {
    const v = vec3.clone().project(camera);
    if (v.z > 1) return null;
    return {
      x: (v.x * 0.5 + 0.5) * overlayCanvas.width,
      y: (-v.y * 0.5 + 0.5) * overlayCanvas.height
    };
  }

  function getBossSfxPan(pos) {
    if (!pos) return 0;
    const pt = projectToScreen(new THREE.Vector3(pos.x, pos.y + 1.25, pos.z));
    if (!pt) return 0;
    return Math.max(-0.85, Math.min(0.85, (pt.x / Math.max(1, overlayCanvas.width)) * 2 - 1));
  }

  function render2DOverlay(dt) {
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    // 更新前五大 Boss 真 3D 立體特效（完全以 Three.js 世界座標渲染，絕無 2D 貼紙感）
    if (bossVfx) {
      const vfxDt = isWorldPaused() ? 0 : Math.min(0.05, dt || 0.016);
      bossVfx.update(vfxDt, camera);
    }

    mobs.forEach((m) => {
      if (!m.alive) return;
      const dist = Math.hypot(m.pos.x - player.pos.x, m.pos.z - player.pos.z);
      if (dist > 34) return;
      const p = projectToScreen(new THREE.Vector3(m.pos.x, m.pos.y + 2.45, m.pos.z));
      if (!p) return;

      const w = 64;
      const h = 6;
      overlayCtx.font = '600 12px "Noto Sans TC", sans-serif';
      overlayCtx.textAlign = 'center';
      overlayCtx.fillStyle = 'rgba(0,0,0,0.68)';
      overlayCtx.fillText(m.cfg.name, p.x + 1, p.y - 7);
      overlayCtx.fillStyle = '#f2dcc0';
      overlayCtx.fillText(m.cfg.name, p.x, p.y - 8);

      overlayCtx.fillStyle = 'rgba(15, 14, 18, 0.85)';
      overlayCtx.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, h + 2);
      overlayCtx.fillStyle = '#d9483b';
      overlayCtx.fillRect(p.x - w / 2, p.y, w * Math.max(0, m.hp / m.maxHp), h);
    });

    // 山頂【青雲古鐘】互動提示標牌
    if (world && world.BELL_PEAK_CENTER) {
      const bc = world.BELL_PEAK_CENTER;
      const dBellSign = Math.hypot(bc.x - player.pos.x, bc.z - player.pos.z);
      if (dBellSign < 42) {
        const bp = projectToScreen(new THREE.Vector3(bc.x, world.getHeightAt(bc.x, bc.z) + 11.4, bc.z));
        if (bp) {
          overlayCtx.font = '700 14px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
          const bellTitle = state.bellStrikeCount > 0 ? `🔔 青雲古鐘（已敲響 ${state.bellStrikeCount} 次）` : '🔔 青雲古鐘';
          overlayCtx.fillText(bellTitle, bp.x + 1, bp.y - 9);
          overlayCtx.fillStyle = '#ffe580';
          overlayCtx.fillText(bellTitle, bp.x, bp.y - 10);
          if (dBellSign < 18) {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#9bfff4';
            overlayCtx.fillText('揮劍攻擊 或 點右側按鈕即可敲響古鐘！', bp.x, bp.y + 8);
          }
        }
      }
    }

    // 河岸輕功水上飄提示牌、河底巨鼋頭頂名牌、萬古亡魂血條與水下遺跡標示
    const dBankSign = Math.hypot(0 - player.pos.x, -1309 - player.pos.z);
    if (dBankSign < 48) {
      const bp = projectToScreen(new THREE.Vector3(0, 7.6, -1309));
      if (bp) {
        overlayCtx.font = '700 13px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
        overlayCtx.fillText('🌊 大河河岸：按 [H] 開啟輕功水上飄渡河（無能量會溺死！）', bp.x + 1, bp.y - 9);
        overlayCtx.fillStyle = '#72f7ff';
        overlayCtx.fillText('🌊 大河河岸：按 [H] 開啟輕功水上飄渡河（無能量會溺死！）', bp.x, bp.y - 10);
      }
    }
    ancientWaterSouls.forEach((as) => {
      if (!as.alive) return;
      const p = projectToScreen(new THREE.Vector3(as.pos.x, as.pos.y + 3.0, as.pos.z));
      if (!p) return;
      const w = 68;
      const h = 6;
      overlayCtx.font = '700 11px "Noto Sans TC", sans-serif';
      overlayCtx.textAlign = 'center';
      overlayCtx.fillStyle = '#9bffff';
      overlayCtx.fillText(`👻 萬古亡魂 ${Math.ceil(as.hp)}/${as.maxHp}`, p.x, p.y - 7);
      overlayCtx.fillStyle = 'rgba(8, 22, 32, 0.85)';
      overlayCtx.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, h + 2);
      overlayCtx.fillStyle = '#38f2ff';
      overlayCtx.fillRect(p.x - w / 2, p.y, w * Math.max(0, as.hp / as.maxHp), h);
    });
    if (giantTurtleBoss && giantTurtleBoss.alive) {
      const dGT = Math.hypot(giantTurtleBoss.pos.x - player.pos.x, giantTurtleBoss.pos.z - player.pos.z);
      if (dGT < 88) {
        const p = projectToScreen(new THREE.Vector3(giantTurtleBoss.pos.x, giantTurtleBoss.pos.y + 8.6, giantTurtleBoss.pos.z));
        if (p) {
          overlayCtx.font = '700 16px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
          overlayCtx.fillText('🐢 大河野外 Boss・河底巨鼋（背負上古石碑）', p.x + 1, p.y - 11);
          overlayCtx.fillStyle = '#52f7ff';
          overlayCtx.fillText('🐢 大河野外 Boss・河底巨鼋（背負上古石碑）', p.x, p.y - 12);
        }
      }
    }
    const dRuin = Math.hypot(0 - player.pos.x, -1574 - player.pos.z);
    if (dRuin < 62) {
      const rp = projectToScreen(new THREE.Vector3(0, 6.2, -1574));
      if (rp) {
        overlayCtx.font = '700 13px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        overlayCtx.fillStyle = state.waterElementUnlocked ? '#7dffb3' : '#9bffff';
        overlayCtx.fillText(
          state.waterElementUnlocked
            ? '🌀 水下龍宮入口：按 [H] 關閉輕功水上飄（或按 C／點按鈕）即可安全下潛！'
            : '🔒 水下遺跡漩渦（擊敗河底巨鼋獲得【水行神通】後，關閉水上飄即可潛入）',
          rp.x,
          rp.y - 8
        );
      }
    }
    const dQyVortex = Math.hypot(0 - player.pos.x, -1880 - player.pos.z);
    if (dQyVortex < 58 && world.isInUnderwaterWorld && world.isInUnderwaterWorld(player.pos.x, player.pos.z)) {
      const vp = projectToScreen(new THREE.Vector3(0, -11.5, -1880));
      if (vp) {
        const wkClear = (state.waterKingDefeated || 0) > 0 || Boolean(state.hasLegendaryTrident);
        overlayCtx.font = '700 13px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        overlayCtx.fillStyle = wkClear ? '#ffe88f' : '#9bffff';
        overlayCtx.fillText(
          wkClear
            ? '🌊 破水浮上光柱：踏入（或按 C）即可破海浮上【青雲宗・外門】！'
            : '🔒 破水上浮水渦（擊敗水人王後方可破水浮上青雲宗）',
          vp.x,
          vp.y - 8
        );
      }
    }
    if (world && world.QINGYUN_SPIRIT_POOL) {
      const pool = world.QINGYUN_SPIRIT_POOL;
      const dPoolLbl = Math.hypot(pool.x - player.pos.x, pool.z - player.pos.z);
      if (dPoolLbl < 48 && player.pos.z <= -1910) {
        const pp = projectToScreen(new THREE.Vector3(pool.x, 14.0, pool.z));
        if (pp) {
          overlayCtx.font = '700 13px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = '#8efcff';
          overlayCtx.fillText('🌀 青雲碧波湧泉：踏入（或按 C）可潛返水下龍宮', pp.x, pp.y - 8);
        }
      }
    }
    if (waterKingBoss && waterKingBoss.alive) {
      const dWK = Math.hypot(waterKingBoss.pos.x - player.pos.x, waterKingBoss.pos.z - player.pos.z);
      if (dWK < 72) {
        const p = projectToScreen(new THREE.Vector3(waterKingBoss.pos.x, waterKingBoss.pos.y + 5.2, waterKingBoss.pos.z));
        if (p) {
          overlayCtx.font = '700 16px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
          overlayCtx.fillText('🔱 水下小 Boss・水人王（HP 5000）', p.x + 1, p.y - 11);
          overlayCtx.fillStyle = '#6ef8ff';
          overlayCtx.fillText('🔱 水下小 Boss・水人王（HP 5000）', p.x, p.y - 12);
        }
      }
    }
    if (namelessSoulBoss && namelessSoulBoss.alive) {
      const dNS = Math.hypot(namelessSoulBoss.pos.x - player.pos.x, namelessSoulBoss.pos.z - player.pos.z);
      if (dNS < 74) {
        const p = projectToScreen(new THREE.Vector3(namelessSoulBoss.pos.x, namelessSoulBoss.pos.y + 5.1, namelessSoulBoss.pos.z));
        if (p) {
          const lbl = '🗡️ 秘境隱藏 Boss・劍冢守墓靈（無名殘魂 · HP 60000）';
          overlayCtx.font = '700 16px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
          overlayCtx.fillText(lbl, p.x + 1, p.y - 11);
          overlayCtx.fillStyle = '#6effde';
          overlayCtx.fillText(lbl, p.x, p.y - 12);
        }
      }
    }
    if (zhaoWujiBoss && zhaoWujiBoss.alive) {
      const dZW = Math.hypot(zhaoWujiBoss.pos.x - player.pos.x, zhaoWujiBoss.pos.z - player.pos.z);
      if (dZW < 78) {
        const p = projectToScreen(new THREE.Vector3(zhaoWujiBoss.pos.x, zhaoWujiBoss.pos.y + 4.9, zhaoWujiBoss.pos.z));
        if (p) {
          const lbl = `⚔️ 青雲外門長老・趙無極（HP 40000）${zhaoWujiBoss.isFlyingSword ? '【御劍】' : ''}`;
          overlayCtx.font = '700 16px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
          overlayCtx.fillText(lbl, p.x + 1, p.y - 11);
          overlayCtx.fillStyle = zhaoWujiBoss.isFlyingSword ? '#ff7c7c' : '#ffda6b';
          overlayCtx.fillText(lbl, p.x, p.y - 12);
        }
      }
    }
    // 水鬼旁綠門 & 陣法老者 2D 標牌
    if (((state.zhaoWujiDefeated || 0) > 0 || Boolean(state.zhaoShacklesBroken) || (state.arrayElderDefeated || 0) > 0) && world && world.GREEN_GATE_POS && Math.hypot(world.GREEN_GATE_POS.x - player.pos.x, world.GREEN_GATE_POS.z - player.pos.z) < 55) {
      const gp = projectToScreen(new THREE.Vector3(world.GREEN_GATE_POS.x, 14.5, world.GREEN_GATE_POS.z));
      if (gp) {
        overlayCtx.font = '700 14px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        const gTxt = (state.arrayElderDefeated || 0) > 0
          ? '🟢 陣道綠門（陣法老者已破 · 青雲內門已開啟）'
          : '🟢 陣道綠門：進入討伐創造護宗大陣之【陣法老者】！';
        overlayCtx.fillStyle = 'rgba(0,0,0,0.85)';
        overlayCtx.fillText(gTxt, gp.x + 1, gp.y - 9);
        overlayCtx.fillStyle = '#5effcf';
        overlayCtx.fillText(gTxt, gp.x, gp.y - 10);
      }
    }
    if (((state.zhaoWujiDefeated || 0) > 0 || Boolean(state.zhaoShacklesBroken) || (state.arrayElderDefeated || 0) > 0) && arrayElderBoss && arrayElderBoss.alive && Math.hypot(arrayElderBoss.pos.x - player.pos.x, arrayElderBoss.pos.z - player.pos.z) < 65) {
      const ep = projectToScreen(new THREE.Vector3(arrayElderBoss.pos.x, arrayElderBoss.pos.y + 4.4, arrayElderBoss.pos.z));
      if (ep) {
        overlayCtx.font = '700 15px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        const eTxt = arrayElderBoss.state === 'exhausted'
          ? '⚡ 陣法老者【靈力枯竭 — 快打他一下！】'
          : `👴 護宗陣道古師・陣法老者（HP ${Math.ceil(arrayElderBoss.hp)} / 100）`;
        overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
        overlayCtx.fillText(eTxt, ep.x + 1, ep.y - 9);
        overlayCtx.fillStyle = arrayElderBoss.state === 'exhausted' ? '#ffe066' : '#6effdf';
        overlayCtx.fillText(eTxt, ep.x, ep.y - 10);
      }
    }
    elderClones.forEach((cl) => {
      if (!cl.alive) return;
      const cp = projectToScreen(new THREE.Vector3(cl.pos.x, cl.pos.y + 3.2, cl.pos.z));
      if (!cp) return;
      overlayCtx.font = '700 11px "Noto Sans TC", sans-serif';
      overlayCtx.textAlign = 'center';
      overlayCtx.fillStyle = '#8efcff';
      overlayCtx.fillText(`👥 陣法分身 ${Math.ceil(cl.hp)}/${cl.maxHp}`, cp.x, cp.y - 7);
      overlayCtx.fillStyle = 'rgba(10, 20, 24, 0.85)';
      overlayCtx.fillRect(cp.x - 32, cp.y, 64, 5);
      overlayCtx.fillStyle = '#3effcf';
      overlayCtx.fillRect(cp.x - 32, cp.y, 64 * Math.max(0, cl.hp / cl.maxHp), 5);
    });
    if (player.pos.z < -2108) {
      const cap = mobs.find((m) => m.enemyKey === 'qingyun_captain' && m.alive);
      if (cap && Math.hypot(cap.pos.x - player.pos.x, cap.pos.z - player.pos.z) < 68) {
        const cp = projectToScreen(new THREE.Vector3(cap.pos.x, cap.pos.y + 3.6, cap.pos.z));
        if (cp) {
          overlayCtx.font = '700 14px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.85)';
          const sqRemain = mobs.filter((x) => x.isInnerPlazaSquad && x.alive).length;
          const capText = !state.innerPlazaCleared && !innerPlazaBattleActive
            ? '🎓 青雲演武小隊長（教導 20 名弟子練武中 · 攻擊任一人即全員開戰）'
            : !state.innerPlazaCleared
            ? `⚔️ 青雲演武廣場激戰中（剩餘 ${sqRemain} / 21 人）`
            : '⚔️ 青雲演武小隊長（HP 10000 · 劍氣）';
          overlayCtx.fillText(capText, cp.x + 1, cp.y - 11);
          overlayCtx.fillStyle = innerPlazaBattleActive ? '#ff8b7b' : '#ffe580';
          overlayCtx.fillText(capText, cp.x, cp.y - 12);
        }
      }
    }

    // 血狼神召喚狼群血條
    summonedBloodWolves.forEach((sw) => {
      if (!sw.alive) return;
      const dist = Math.hypot(sw.pos.x - player.pos.x, sw.pos.z - player.pos.z);
      if (dist > 36) return;
      const p = projectToScreen(new THREE.Vector3(sw.pos.x, sw.pos.y + 2.0, sw.pos.z));
      if (!p) return;
      const w = 58;
      const h = 5;
      overlayCtx.font = '600 11px "Noto Sans TC", sans-serif';
      overlayCtx.textAlign = 'center';
      overlayCtx.fillStyle = '#ff9eab';
      overlayCtx.fillText(sw.cfg.name, p.x, p.y - 7);
      overlayCtx.fillStyle = 'rgba(22, 8, 12, 0.85)';
      overlayCtx.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, h + 2);
      overlayCtx.fillStyle = '#ff2b45';
      overlayCtx.fillRect(p.x - w / 2, p.y, w * Math.max(0, sw.hp / sw.maxHp), h);
    });

    // 血狼王左側隱藏小道標示、洞府入口標牌 & 巨型四足血狼神頭頂名牌
    const dSecretGate = Math.hypot(-33 - player.pos.x, -380 - player.pos.z);
    if (dSecretGate < 48) {
      const gp = projectToScreen(new THREE.Vector3(-33, 30.8, -380));
      if (gp) {
        overlayCtx.font = '700 13px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        overlayCtx.fillStyle = 'rgba(0,0,0,0.85)';
        overlayCtx.fillText('🩸 隱藏秘徑 → 血狼神洞府', gp.x + 1, gp.y - 9);
        overlayCtx.fillStyle = '#ff6b7f';
        overlayCtx.fillText('🩸 隱藏秘徑 → 血狼神洞府', gp.x, gp.y - 10);
      }
    }
    const dCaveGate = Math.hypot(-165 - player.pos.x, -380 - player.pos.z);
    if (dCaveGate < 56) {
      const cg = projectToScreen(new THREE.Vector3(-165, 39.2, -380));
      if (cg) {
        overlayCtx.font = '700 15px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
        overlayCtx.fillText('🩸 太古血狼神洞府', cg.x + 1, cg.y - 9);
        overlayCtx.fillStyle = '#ff4d66';
        overlayCtx.fillText('🩸 太古血狼神洞府', cg.x, cg.y - 10);
      }
    }
    if (bloodWolfGod && bloodWolfGod.alive) {
      const dWG = Math.hypot(bloodWolfGod.pos.x - player.pos.x, bloodWolfGod.pos.z - player.pos.z);
      if (dWG < 86) {
        const p = projectToScreen(new THREE.Vector3(bloodWolfGod.pos.x, bloodWolfGod.pos.y + 5.8, bloodWolfGod.pos.z));
        if (p) {
          overlayCtx.font = '700 16px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
          overlayCtx.fillText('🐺 隱藏妖神・血狼神', p.x + 1, p.y - 11);
          overlayCtx.fillStyle = '#ff3852';
          overlayCtx.fillText('🐺 隱藏妖神・血狼神', p.x, p.y - 12);
        }
      }
    }

    // 召喚死屍血條
    summonedCorpses.forEach((c) => {
      if (!c.alive) return;
      const dist = Math.hypot(c.pos.x - player.pos.x, c.pos.z - player.pos.z);
      if (dist > 34) return;
      const p = projectToScreen(new THREE.Vector3(c.pos.x, c.pos.y + 2.3, c.pos.z));
      if (!p) return;
      const w = 58;
      const h = 5;
      overlayCtx.font = '600 11px "Noto Sans TC", sans-serif';
      overlayCtx.textAlign = 'center';
      overlayCtx.fillStyle = '#9dffb0';
      overlayCtx.fillText(c.cfg.name, p.x, p.y - 7);
      overlayCtx.fillStyle = 'rgba(12, 18, 14, 0.85)';
      overlayCtx.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, h + 2);
      overlayCtx.fillStyle = '#4ad674';
      overlayCtx.fillRect(p.x - w / 2, p.y, w * Math.max(0, c.hp / c.maxHp), h);
    });

    // 玩家召喚「友軍殭屍」青金血條（顯示繼承自擊敗敵人的真實血量）
    allyZombies.forEach((z) => {
      if (!z.alive) return;
      const p = projectToScreen(new THREE.Vector3(z.pos.x, z.pos.y + 2.35, z.pos.z));
      if (!p) return;
      const w = 66;
      const h = 6;
      const label = `${z.sourceName || '亡魂'}・靈屍`;
      overlayCtx.font = '700 11px "Noto Sans TC", sans-serif';
      overlayCtx.textAlign = 'center';
      overlayCtx.fillStyle = 'rgba(0,0,0,0.75)';
      overlayCtx.fillText(`${label} ${Math.ceil(z.hp)}/${z.maxHp}`, p.x + 1, p.y - 6);
      overlayCtx.fillStyle = '#72f7ff';
      overlayCtx.fillText(`${label} ${Math.ceil(z.hp)}/${z.maxHp}`, p.x, p.y - 7);
      overlayCtx.fillStyle = 'rgba(8, 22, 30, 0.85)';
      overlayCtx.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, h + 2);
      overlayCtx.fillStyle = '#4de8ff';
      overlayCtx.fillRect(p.x - w / 2, p.y, w * Math.max(0, z.hp / z.maxHp), h);
    });

    if (corpseDaoist && corpseDaoist.alive) {
      const dist = Math.hypot(corpseDaoist.pos.x - player.pos.x, corpseDaoist.pos.z - player.pos.z);
      if (dist < 58) {
        const p = projectToScreen(new THREE.Vector3(corpseDaoist.pos.x, corpseDaoist.pos.y + 3.55, corpseDaoist.pos.z));
        if (p) {
          overlayCtx.font = '700 14px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.85)';
          overlayCtx.fillText('☠️ ' + corpseDaoist.cfg.name, p.x + 1, p.y - 11);
          overlayCtx.fillStyle = '#7dff9e';
          overlayCtx.fillText('☠️ ' + corpseDaoist.cfg.name, p.x, p.y - 12);

          if (corpseDaoist.state === 'charge_summon') {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#9effb8';
            overlayCtx.fillText('⚠️ 死屍起棺中…', p.x, p.y - 28);
          } else if (corpseDaoist.state === 'charge_miasma') {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#a6ff6b';
            overlayCtx.fillText('☠️ 迂腐死屍・迷昏臭氣！', p.x, p.y - 28);
          } else if (corpseDaoist.state === 'combo') {
            const pNames = ['', '右勾拳', '左勾拳', '上勾拳'];
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ffdf6b';
            overlayCtx.fillText(`🥊 組合拳・${pNames[corpseDaoist.punchStage] || ''}`, p.x, p.y - 28);
          }
        }
      }
    }

    if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && !thousandFaces.disguised) {
      const distG = Math.hypot(thousandFaces.pos.x - player.pos.x, thousandFaces.pos.z - player.pos.z);
      if (distG < 62) {
        const p = projectToScreen(new THREE.Vector3(thousandFaces.pos.x, thousandFaces.pos.y + 3.6, thousandFaces.pos.z));
        if (p) {
          overlayCtx.font = '700 15px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.85)';
          overlayCtx.fillText('🎭 ' + thousandFaces.cfg.name, p.x + 1, p.y - 11);
          overlayCtx.fillStyle = '#e08cff';
          overlayCtx.fillText('🎭 ' + thousandFaces.cfg.name, p.x, p.y - 12);

          if (thousandFaces.rootedTimer > 0) {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ffe066';
            overlayCtx.fillText(`⛓️ 金・鐵陣困住 ${thousandFaces.rootedTimer.toFixed(1)}s`, p.x, p.y - 30);
          } else if (thousandFaces.state === 'vanish_appear') {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ff4d6d';
            overlayCtx.fillText('⚠️ 背後穿刺！', p.x, p.y - 30);
          }
        }
      }
    }

    // 邊境市集「天寶道商・渡劫護盾鋪」頭頂標示
    const distShop = Math.hypot(MARKET_MERCHANT_POS.x - player.pos.x, MARKET_MERCHANT_POS.z - player.pos.z);
    if (distShop < 72) {
      const sp = projectToScreen(new THREE.Vector3(MARKET_MERCHANT_POS.x, MARKET_MERCHANT_POS.y + 4.3, MARKET_MERCHANT_POS.z));
      if (sp) {
        overlayCtx.font = '700 14px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
        overlayCtx.fillText('🏮 天寶道商・渡劫護盾商鋪', sp.x + 1, sp.y - 9);
        overlayCtx.fillStyle = '#79f4ff';
        overlayCtx.fillText('🏮 天寶道商・渡劫護盾商鋪', sp.x, sp.y - 10);
        if (distShop < 26) {
          overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
          overlayCtx.fillStyle = '#ffe580';
          overlayCtx.fillText('按 [O] 購買渡劫護盾（100 靈石/道 · 最多 9 道）', sp.x, sp.y + 8);
        }
      }
    }

    if (poisonWidow && poisonWidow.alive) {
      const distPW = Math.hypot(poisonWidow.pos.x - player.pos.x, poisonWidow.pos.z - player.pos.z);
      if (distPW < 66) {
        const p = projectToScreen(new THREE.Vector3(poisonWidow.pos.x, poisonWidow.pos.y + 3.6, poisonWidow.pos.z));
        if (p) {
          overlayCtx.font = '700 15px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
          overlayCtx.fillText('🕷️ ' + poisonWidow.cfg.name, p.x + 1, p.y - 11);
          overlayCtx.fillStyle = '#42ff96';
          overlayCtx.fillText('🕷️ ' + poisonWidow.cfg.name, p.x, p.y - 12);

          if (poisonWidow.rootedTimer > 0) {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ffe066';
            overlayCtx.fillText(`⛓️ 金・鐵陣困住 ${poisonWidow.rootedTimer.toFixed(1)}s`, p.x, p.y - 30);
          } else if (poisonWidow.state === 'charge_poison_wind' || poisonWidow.state === 'exec_poison_wind') {
            overlayCtx.font = '700 13px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#4dff9b';
            overlayCtx.fillText('🌪️ 毒風吹襲！快按衝刺閃躲！', p.x, p.y - 30);
          } else if (poisonWidow.state === 'blink_wait') {
            overlayCtx.font = '700 13px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#df80ff';
            overlayCtx.fillText('⚠️ 背後黑氣（150 傷）！', p.x, p.y - 30);
          } else if (poisonWidow.state === 'charge_flying_venom') {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#4dff9b';
            overlayCtx.fillText('⚠️ 飛毒・射落御劍！', p.x, p.y - 30);
          }
        }
      }
    }

    if (ironPalmBoss && ironPalmBoss.alive && !ironPalmBoss.inSky) {
      const distIP = Math.hypot(ironPalmBoss.pos.x - player.pos.x, ironPalmBoss.pos.z - player.pos.z);
      if (distIP < 72) {
        const p = projectToScreen(new THREE.Vector3(ironPalmBoss.pos.x, ironPalmBoss.pos.y + 4.2, ironPalmBoss.pos.z));
        if (p) {
          const title = (ironPalmBoss.enraged ? '🔥【狂化×2】' : '🖐️ ') + ironPalmBoss.cfg.name;
          overlayCtx.font = '700 15px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.88)';
          overlayCtx.fillText(title, p.x + 1, p.y - 11);
          overlayCtx.fillStyle = ironPalmBoss.enraged ? '#ff4d5c' : '#ffd24c';
          overlayCtx.fillText(title, p.x, p.y - 12);

          if (ironPalmBoss.rootedTimer > 0) {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ffe066';
            overlayCtx.fillText(`⛓️ 金・鐵陣困住 ${ironPalmBoss.rootedTimer.toFixed(1)}s`, p.x, p.y - 30);
          } else if (ironPalmBoss.state === 'charge_myriad' || ironPalmBoss.state === 'fire_myriad') {
            overlayCtx.font = '700 13px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ffe066';
            overlayCtx.fillText('⚔️ 萬劍歸宗（81 劍齊射）！', p.x, p.y - 30);
          } else if (ironPalmBoss.state === 'charge_hundred') {
            overlayCtx.font = '700 13px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ffb84d';
            overlayCtx.fillText('🖐️ 百掌朝宗（20 掌環擊）！', p.x, p.y - 30);
          }
        }
      }
    }

    if (bloodWolfKing && bloodWolfKing.alive) {
      const distW = Math.hypot(bloodWolfKing.pos.x - player.pos.x, bloodWolfKing.pos.z - player.pos.z);
      if (distW < 68) {
        const p = projectToScreen(new THREE.Vector3(bloodWolfKing.pos.x, bloodWolfKing.pos.y + 4.2, bloodWolfKing.pos.z));
        if (p) {
          overlayCtx.font = '700 15px "Noto Serif TC", serif';
          overlayCtx.textAlign = 'center';
          overlayCtx.fillStyle = 'rgba(0,0,0,0.85)';
          overlayCtx.fillText('🐺 ' + bloodWolfKing.cfg.name, p.x + 1, p.y - 11);
          overlayCtx.fillStyle = '#ff5268';
          overlayCtx.fillText('🐺 ' + bloodWolfKing.cfg.name, p.x, p.y - 12);

          if (bloodWolfKing.rootedTimer > 0) {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ffe066';
            overlayCtx.fillText(`⛓️ 金・鐵陣困住 ${bloodWolfKing.rootedTimer.toFixed(1)}s`, p.x, p.y - 30);
          } else if (bloodWolfKing.state === 'charge_combo' || bloodWolfKing.state === 'exec_combo') {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ff7b89';
            overlayCtx.fillText('⚠️ 血爪三連擊！', p.x, p.y - 30);
          } else if (bloodWolfKing.state === 'blink_wait') {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ffdf6b';
            overlayCtx.fillText('⚠️ 瞬身背後突襲！', p.x, p.y - 30);
          } else if (bloodWolfKing.state === 'charge_sky' || bloodWolfKing.state === 'exec_sky') {
            overlayCtx.font = '700 12px "Noto Sans TC", sans-serif';
            overlayCtx.fillStyle = '#ff5268';
            overlayCtx.fillText('⚠️ 天爪・反制御劍！', p.x, p.y - 30);
          }
        }
      }
    }

    if (boss && boss.alive) {
      const p = projectToScreen(new THREE.Vector3(boss.pos.x, boss.pos.y + 4.15, boss.pos.z));
      if (p) {
        overlayCtx.font = '700 14px "Noto Serif TC", serif';
        overlayCtx.textAlign = 'center';
        overlayCtx.fillStyle = 'rgba(0,0,0,0.8)';
        overlayCtx.fillText(boss.cfg.name, p.x + 1, p.y - 11);
        overlayCtx.fillStyle = '#ff9c59';
        overlayCtx.fillText(boss.cfg.name, p.x, p.y - 12);

        if (boss.state === 'charge_slam' || boss.state === 'charge_spin' || boss.state === 'charge_leap') {
          const skill =
            boss.state === 'charge_slam'
              ? boss.cfg.skills.heavySlam
              : boss.state === 'charge_spin'
              ? boss.cfg.skills.whirlwind
              : boss.cfg.skills.leapCrush;
          const remain = Math.max(0, skill.chargeTime - boss.stateTimer).toFixed(1);
          overlayCtx.font = '700 13px "Noto Sans TC", sans-serif';
          overlayCtx.fillStyle = '#ffdf6b';
          overlayCtx.fillText(`⚠️ ${skill.name} 蓄力 ${remain}s`, p.x, p.y - 30);
        }
      }
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      ft.pos.y += dt * 1.45;
      const p = projectToScreen(ft.pos);
      if (p && ft.life > 0) {
        const alpha = Math.min(1, ft.life / 0.35);
        overlayCtx.save();
        overlayCtx.globalAlpha = alpha;
        overlayCtx.font = `800 ${ft.size}px "Noto Sans TC", sans-serif`;
        overlayCtx.textAlign = 'center';
        overlayCtx.strokeStyle = 'rgba(0,0,0,0.85)';
        overlayCtx.lineWidth = 3.5;
        overlayCtx.strokeText(ft.text, p.x, p.y);
        overlayCtx.fillStyle = ft.color;
        overlayCtx.fillText(ft.text, p.x, p.y);
        overlayCtx.restore();
      }
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    minimapSyncTimer += dt;
    if (minimapSyncTimer >= 0.085) {
      minimapSyncTimer = 0;
      renderMinimap();
    }
  }

  function renderMinimap() {
    if (!minimapCtx) return;
    const size = minimapCanvas.width;
    const half = size / 2;
    const radarRange = 105; // 玩家為中心的動態仙俠雷達，涵蓋青石廢墟、大殿與北方村口／亂葬崗
    const scale = (half - 8) / radarRange;
    const ctx = minimapCtx;
    const toMapX = (wx) => half + (wx - player.pos.x) * scale;
    const toMapY = (wz) => half + (wz - player.pos.z) * scale;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(13, 16, 23, 0.9)';
    ctx.fillRect(0, 0, size, size);

    // 主道（南村 -> 大殿 -> 北村口 -> 亂葬崗 -> 黑風林山路 -> 黑風山頂）
    ctx.strokeStyle = 'rgba(155, 148, 130, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(toMapX(0), toMapY(92));
    ctx.lineTo(toMapX(0), toMapY(-250));
    for (let mz = -256; mz >= -352; mz -= 8) {
      ctx.lineTo(toMapX(world.getMountainTrailCenterX(mz)), toMapY(mz));
    }
    ctx.lineTo(toMapX(0), toMapY(-726));
    ctx.stroke();

    // 繁華邊境大市集輪廓（128m × 120m）
    ctx.fillStyle = 'rgba(245, 178, 72, 0.16)';
    ctx.fillRect(toMapX(-60), toMapY(-588), 120 * scale, 120 * scale);
    ctx.strokeStyle = 'rgba(255, 198, 92, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(toMapX(-60), toMapY(-588), 120 * scale, 120 * scale);

    // 若地板已打穿，標記紫色地底入口
    if (state.marketFloorBroken) {
      ctx.fillStyle = '#c25eff';
      ctx.fillRect(toMapX(-10), toMapY(-588) - 2, 20 * scale, 5);
    }

    // 地下黑市地宮輪廓（外廳小怪區＋深處百毒門內殿毒寡婦戰場）
    ctx.fillStyle = 'rgba(138, 43, 226, 0.18)';
    ctx.fillRect(toMapX(-50), toMapY(-820), 100 * scale, 196 * scale);
    ctx.strokeStyle = 'rgba(194, 94, 255, 0.52)';
    ctx.strokeRect(toMapX(-50), toMapY(-820), 100 * scale, 196 * scale);

    // 百毒門內殿・毒寡婦煉毒壇幽翠戰場圈
    ctx.beginPath();
    ctx.arc(toMapX(0), toMapY(-772), 26 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(38, 255, 122, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 255, 140, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 第二座山：青雲古鐘峰頂
    ctx.beginPath();
    ctx.arc(toMapX(0), toMapY(-990), 22 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 214, 102, 0.15)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 102, 0.48)';
    ctx.stroke();

    // 第二章：煙雨江湖・青雲水鄉與漕幫大碼頭
    ctx.fillStyle = 'rgba(42, 188, 198, 0.16)';
    ctx.fillRect(toMapX(-54), toMapY(-1254), 108 * scale, 182 * scale);
    ctx.strokeStyle = 'rgba(107, 255, 219, 0.52)';
    ctx.strokeRect(toMapX(-54), toMapY(-1254), 108 * scale, 182 * scale);

    // 黑風山頂血色圓陣
    ctx.beginPath();
    ctx.arc(toMapX(world.WOLF_PEAK_CENTER.x), toMapY(world.WOLF_PEAK_CENTER.z), 30 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220, 42, 62, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 76, 98, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 黑風山頂西側漫長血狼秘徑與超大型【血狼神洞府】(r = 52m)
    ctx.strokeStyle = 'rgba(220, 48, 72, 0.42)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(toMapX(-30), toMapY(-380));
    ctx.lineTo(toMapX(-164), toMapY(-380));
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(toMapX(world.WOLF_GOD_CAVE_CENTER.x), toMapY(world.WOLF_GOD_CAVE_CENTER.z), 52 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(180, 18, 42, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 56, 82, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 荒山古廟大殿輪廓
    const hb = world.HALL_BOUNDS;
    const hx = toMapX(hb.centerX - hb.halfW);
    const hy = toMapY(hb.centerZ - hb.halfD);
    const hw = hb.halfW * 2 * scale;
    const hh = hb.halfD * 2 * scale;
    ctx.fillStyle = 'rgba(185, 52, 42, 0.28)';
    ctx.fillRect(hx, hy, hw, hh);
    ctx.strokeStyle = 'rgba(240, 178, 86, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(hx, hy, hw, hh);

    // 若後牆已轟穿，標記綠色通道破口
    if (state.rearWallBroken) {
      ctx.fillStyle = '#6dff9c';
      ctx.fillRect(toMapX(-hb.breachHalfW), toMapY(hb.centerZ - hb.halfD) - 2, hb.breachHalfW * 2 * scale, 4);
    }

    // 亂葬崗幽綠範圍圈
    ctx.beginPath();
    ctx.arc(toMapX(world.BURIAL_CENTER.x), toMapY(world.BURIAL_CENTER.z), 34 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(62, 180, 108, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(109, 255, 140, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 測靈廣場
    ctx.beginPath();
    ctx.arc(toMapX(world.PLAZA_CENTER.x), toMapY(world.PLAZA_CENTER.z), 11 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(217, 168, 78, 0.22)';
    ctx.fill();

    // 封印大門
    ctx.fillStyle = '#ffd666';
    ctx.fillRect(toMapX(world.SEAL_GATE_POS.x) - 3, toMapY(world.SEAL_GATE_POS.z) - 2, 6, 4);

    lootOrbs.forEach((o) => {
      ctx.fillStyle = DATA.RARITIES[o.item.rarity].color;
      ctx.beginPath();
      ctx.arc(toMapX(o.pos.x), toMapY(o.pos.z), 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    mobs.forEach((m) => {
      if (!m.alive) return;
      ctx.fillStyle =
        m.enemyKey === 'water_ghost'
          ? '#42fff0'
          : m.enemyKey === 'mountain_wolf_ch2'
          ? '#82d8ff'
          : m.enemyKey === 'black_market_thug'
          ? '#c77dff'
          : m.enemyKey === 'mountain_wolf'
          ? '#ff5e78'
          : m.enemyKey === 'street_punk'
          ? '#e88b43'
          : '#e05848';
      ctx.beginPath();
      ctx.arc(toMapX(m.pos.x), toMapY(m.pos.z), m.enemyKey === 'mountain_wolf' || m.enemyKey === 'mountain_wolf_ch2' || m.enemyKey === 'black_market_thug' || m.enemyKey === 'water_ghost' ? 3.0 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    summonedCorpses.forEach((c) => {
      if (!c.alive) return;
      ctx.fillStyle = '#56e87c';
      ctx.beginPath();
      ctx.arc(toMapX(c.pos.x), toMapY(c.pos.z), 2.6, 0, Math.PI * 2);
      ctx.fill();
    });

    allyZombies.forEach((z) => {
      ctx.fillStyle = '#5eeeff';
      ctx.beginPath();
      ctx.arc(toMapX(z.pos.x), toMapY(z.pos.z), 3.0, 0, Math.PI * 2);
      ctx.fill();
    });

    if (boss && boss.alive) {
      ctx.fillStyle = '#ff3824';
      ctx.beginPath();
      ctx.arc(toMapX(boss.pos.x), toMapY(boss.pos.z), 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd966';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    if (corpseDaoist && corpseDaoist.alive) {
      ctx.fillStyle = '#38e878';
      ctx.beginPath();
      ctx.arc(toMapX(corpseDaoist.pos.x), toMapY(corpseDaoist.pos.z), 5.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d07aff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    if (bloodWolfKing && bloodWolfKing.alive) {
      ctx.fillStyle = '#ff1f3d';
      ctx.beginPath();
      ctx.arc(toMapX(bloodWolfKing.pos.x), toMapY(bloodWolfKing.pos.z), 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    if (thousandFaces && thousandFaces.alive && !thousandFaces.vanished && !thousandFaces.disguised) {
      ctx.fillStyle = '#b84dff';
      ctx.beginPath();
      ctx.arc(toMapX(thousandFaces.pos.x), toMapY(thousandFaces.pos.z), 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    if (poisonWidow && poisonWidow.alive) {
      ctx.fillStyle = '#26ff7a';
      ctx.beginPath();
      ctx.arc(toMapX(poisonWidow.pos.x), toMapY(poisonWidow.pos.z), 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c25eff';
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }

    if (ironPalmBoss && ironPalmBoss.alive) {
      ctx.fillStyle = ironPalmBoss.enraged ? '#ff2438' : '#ffc838';
      ctx.beginPath();
      ctx.arc(toMapX(ironPalmBoss.pos.x), toMapY(ironPalmBoss.pos.z), 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // 玩家固定於雷達正中央
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(-player.rotY + Math.PI);
    ctx.fillStyle = '#fff0b8';
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4, 4.5);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // --------------------------------------------------------------------------
  // HUD 與視窗 UI 渲染
  // --------------------------------------------------------------------------
  function updateHUD() {
    const stats = getComputedStats();
    const reqExp = DATA.getExpRequired(state.level);
    const realm = DATA.getRealmName(state.level);

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('hud-realm', realm);
    setText('hud-level-badge', `Lv.${state.level}`);
    setText('hud-hp-text', `${Math.ceil(player.hp)} / ${stats.maxHp}`);
    setText('hud-energy-text', `${Math.floor(player.energy)} / ${stats.maxEnergy}`);
    setText('hud-exp-text', `${state.exp} / ${reqExp}`);
    setText('hud-atk-val', `${stats.attack}`);
    setText('hud-souls-val', `${state.souls || 0}`);
    setText('hud-stones-val', `${state.spiritStones || 0}`);
    setText('hud-shields-val', `${state.tribulationShields || 0}/${DATA.TRIBULATION_CONFIG.maxShields}`);
    setText('hud-xianqi-val', `${state.xianqi}`);
    setText('hud-bag-count', `${state.inventory.length}`);
    setText('hud-ab-count', `${state.abilitySlots.filter(Boolean).length}/${DATA.MAX_ABILITY_SLOTS}`);

    const shopBtn = document.getElementById('btn-hud-market-shop');
    if (shopBtn) {
      shopBtn.classList.toggle('hidden', !isPlayerInBorderMarket());
    }
    const bellBtn = document.getElementById('btn-hud-strike-bell');
    if (bellBtn && world && world.BELL_PEAK_CENTER) {
      const dBellHud = Math.hypot(player.pos.x - world.BELL_PEAK_CENTER.x, player.pos.z - world.BELL_PEAK_CENTER.z);
      bellBtn.classList.toggle('hidden', dBellHud > 15);
      setText('hud-bell-sub', state.bellStrikeCount > 0 ? `已鳴 ${state.bellStrikeCount} 次` : '揮劍亦可敲');
    }
    const diveBtn = document.getElementById('btn-hud-dive-ruin');
    if (diveBtn && world && world.UNDERWATER_RUIN_POS) {
      const inUw = Boolean(world.isInUnderwaterWorld && world.isInUnderwaterWorld(player.pos.x, player.pos.z));
      const nearRiverRuin = Math.hypot(player.pos.x - world.UNDERWATER_RUIN_POS.x, player.pos.z - world.UNDERWATER_RUIN_POS.z) <= 28;
      const nearUwSouthExit = inUw && player.pos.z >= -1646;
      const nearUwNorthExit = inUw && player.pos.z <= -1856;
      const qyPool = world.QINGYUN_SPIRIT_POOL || { x: 0, z: -1940 };
      const nearQyPool = Math.hypot(player.pos.x - qyPool.x, player.pos.z - qyPool.z) <= 16;
      diveBtn.classList.toggle('hidden', !(nearRiverRuin || nearUwSouthExit || nearUwNorthExit || nearQyPool));
      if (nearQyPool) {
        setText('hud-dive-title', '🌀 湧泉潛返水下');
        setText('hud-dive-sub', '踏入湧泉或按 C 潛入');
      } else if (nearUwNorthExit) {
        const wkCleared = (state.waterKingDefeated || 0) > 0 || Boolean(state.hasLegendaryTrident);
        if (wkCleared) {
          setText('hud-dive-title', '🌊 破水浮上青雲宗');
          setText('hud-dive-sub', '踏入光柱或點此上浮');
        } else {
          setText('hud-dive-title', '🔒 破水出口封印中');
          setText('hud-dive-sub', '須先擊敗水人王');
        }
      } else if (nearUwSouthExit) {
        setText('hud-dive-title', '🌊 上浮返回大河');
        setText('hud-dive-sub', '點擊破水浮出水面');
      } else if (state.waterElementUnlocked) {
        setText('hud-dive-title', '🌀 潛入水下龍宮');
        setText('hud-dive-sub', '關水上飄(H)或點此');
      } else {
        setText('hud-dive-title', '🔒 水下遺跡入口');
        setText('hud-dive-sub', '須先擊敗河底巨鼋');
      }
    }
    const tribBtn = document.getElementById('btn-hud-tribulation');
    if (tribBtn) {
      tribBtn.classList.toggle('hidden', !state.tribulationPending);
      setText('hud-trib-sub', `護盾 ${state.tribulationShields || 0}/${DATA.TRIBULATION_CONFIG.maxShields}`);
    }

    const hpBar = document.getElementById('hud-hp-fill');
    const enBar = document.getElementById('hud-energy-fill');
    const expBar = document.getElementById('hud-exp-fill');
    if (hpBar) hpBar.style.width = `${Math.max(0, Math.min(100, (player.hp / stats.maxHp) * 100))}%`;
    if (enBar) enBar.style.width = `${Math.max(0, Math.min(100, (player.energy / stats.maxEnergy) * 100))}%`;
    if (expBar) expBar.style.width = `${Math.max(0, Math.min(100, (state.exp / reqExp) * 100))}%`;

    const badge = document.getElementById('xianqi-dot');
    if (badge) {
      badge.classList.toggle('hidden', state.xianqi <= 0);
      badge.textContent = state.xianqi;
    }

    const questEl = document.getElementById('hud-quest-text');
    if (questEl) {
      let nextQuestHtml = '';
      if (!state.hasScorchedJade) {
        nextQuestHtml = '擊敗北側破廟的<strong>野狗幫幫主・刀疤劉</strong>，奪回父母遺物「焦黑玉佩」（先刷幫派小弟提升修為！）';
      } else if (!state.hasBlackRobeClue) {
        nextQuestHtml = '大殿後牆已一拳轟穿！穿過北側破口前往<strong>荒村村口・亂葬崗</strong>，討伐遊蕩精英 Boss<strong>腐屍道人</strong>追查黑夜線索！';
      } else if (!state.wolfShacklesBroken) {
        nextQuestHtml = '循亂葬崗北方走上<strong>黑風林山路</strong>直抵山頂，斬滅盤踞山頂的妖獸霸主<strong>血狼王（6000 血）</strong>！';
      } else if (!state.hasBaidumenIntel) {
        nextQuestHtml = '從黑風山頂往北<strong>下山抵達邊境市集</strong>，擊敗<strong>黑市情報販・千面鬼（11000 血）</strong>拷問屠村黑霧毒粉的來源！';
      } else if (!state.hasSpiritStoneClue) {
        nextQuestHtml = '深入地板底下的<strong>地下黑市地宮深處</strong>，擊敗區域守關菁英<strong>百毒門外門執事・毒寡婦（13500 血）</strong>，追查黑霧背後的真正主使！';
      } else if (!state.ironPalmShacklesBroken) {
        nextQuestHtml = '已轟穿地宮天花板！翻越<strong>青雲古鐘峰</strong>（小心 500 血山狼）下山前往<strong>第二章：煙雨江湖・青雲水鄉</strong>，討伐<strong>漕幫大當家・鐵掌翻江（20000 血）</strong>追查「青雲宗」線索！';
      } else {
        nextQuestHtml = '已斬殺<strong>鐵掌翻江</strong>並突破 11 道枷鎖（大金塊大成 9 倍 · 獲得【翻江鎮雲劍】＆【如來佛掌】）！線索直指當年主持測靈的<strong>青雲宗</strong>！';
      }
      if (nextQuestHtml !== lastQuestHtml) {
        lastQuestHtml = nextQuestHtml;
        questEl.innerHTML = nextQuestHtml;
      }
    }

    const cdDash = document.getElementById('skill-cd-dash');
    if (cdDash) cdDash.textContent = player.dashCooldown > 0 ? player.dashCooldown.toFixed(1) + 's' : '';
    updateSkillBarSlotsLive(stats);
  }

  // 動態渲染底部 5 格戰場能力槽（最多裝 5 個，對應快捷鍵 1~5）
  function renderSkillBarSlots() {
    const wrap = document.getElementById('ability-slots-bar');
    if (!wrap) return;
    wrap.innerHTML = state.abilitySlots
      .map((abId, idx) => {
        const keyNum = idx + 1;
        if (!abId || !DATA.ABILITIES[abId]) {
          return `
            <button class="skill-slot empty-ab-slot" data-ability-slot="${idx}" title="空槽位：按 K 開啟能力背包裝備能力">
              <span class="skill-key">${keyNum}</span>
              <span class="skill-icon">＋</span>
              <span class="skill-name">空槽位</span>
              <span class="skill-cost">按 K 裝備</span>
            </button>
          `;
        }
        const ab = DATA.ABILITIES[abId];
        return `
          <button class="skill-slot" data-ability-slot="${idx}" data-ability-id="${ab.id}" title="${ab.desc}">
            <span class="skill-key">${keyNum}</span>
            <span class="skill-icon">${ab.icon}</span>
            <span class="skill-name">${ab.name}</span>
            <span id="slot-cost-${idx}" class="skill-cost">${ab.costText}</span>
            <span id="slot-cd-${idx}" class="skill-cd"></span>
          </button>
        `;
      })
      .join('');
    updateSkillBarSlotsLive(getComputedStats());
  }

  function updateSkillBarSlotsLive(stats) {
    for (let i = 0; i < DATA.MAX_ABILITY_SLOTS; i++) {
      const abId = state.abilitySlots[i];
      if (!abId) continue;
      const cdEl = document.getElementById(`slot-cd-${i}`);
      const costEl = document.getElementById(`slot-cost-${i}`);
      const btnEl = document.querySelector(`[data-ability-slot="${i}"]`);
      if (abId === 'sword_wave' && cdEl) {
        cdEl.textContent = player.skillSlashCooldown > 0 ? player.skillSlashCooldown.toFixed(1) + 's' : '';
      } else if (abId === 'qi_burst' && cdEl) {
        cdEl.textContent = player.skillBurstCooldown > 0 ? player.skillBurstCooldown.toFixed(1) + 's' : '';
      } else if (abId === 'heal_breath') {
        if (cdEl) cdEl.textContent = player.skillHealCooldown > 0 ? player.skillHealCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = `耗氣20·回${stats.healSkillValue}`;
      } else if (abId === 'metal_spikes') {
        if (cdEl) cdEl.textContent = player.skillMetalCooldown > 0 ? player.skillMetalCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = state.metalAbilityMastered ? '大成·25塊 耗60' : '初開·12塊 耗60';
      } else if (abId === 'summon_zombie') {
        const zt = DATA.getZombieSummonTier(state.zombieSummonUses);
        if (cdEl) cdEl.textContent = player.skillZombieCooldown > 0 ? player.skillZombieCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = `${zt.name}·魂${state.souls || 0}·耗130`;
      } else if (abId === 'metal_iron_prison') {
        if (cdEl) cdEl.textContent = player.skillIronPrisonCooldown > 0 ? player.skillIronPrisonCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = state.ironPrisonMastered ? '大成·3籠5s 耗100' : '初開·1籠3s 耗100';
      } else if (abId === 'black_poison_powder') {
        if (cdEl) cdEl.textContent = player.skillBlackPoisonCooldown > 0 ? player.skillBlackPoisonCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = '耗70·黑霧緩速';
      } else if (abId === 'giant_gold_block') {
        const maxMult = state.goldBlockMastered ? DATA.PLAYER_BASE.skillGoldBlockMasterMaxMult : DATA.PLAYER_BASE.skillGoldBlockMaxMult;
        if (cdEl) cdEl.textContent = player.skillGoldBlockCooldown > 0 ? player.skillGoldBlockCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = goldBlockCharge.active ? '蓄力中·鬆開砸落' : `${state.goldBlockMastered ? '大成' : '初開'}·${maxMult}倍(${stats.attack * maxMult})`;
        if (btnEl) btnEl.classList.toggle('active-flight', goldBlockCharge.active);
      } else if (abId === 'buddha_palm') {
        if (cdEl) cdEl.textContent = player.skillBuddhaPalmCooldown > 0 ? player.skillBuddhaPalmCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = `耗110·從天而降`;
      } else if (abId === 'wolf_transform') {
        if (cdEl) cdEl.textContent = player.skillWolfTransformCooldown > 0 ? player.skillWolfTransformCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = player.wolfForm ? `狼血 ${Math.ceil(player.wolfHp)}` : '耗60·冷卻30s';
        if (btnEl) btnEl.classList.toggle('active-flight', player.wolfForm);
      } else if (abId === 'blood_qi_slash') {
        const bt = DATA.getBloodQiSlashTier(state.bloodQiSlashUses || 0);
        if (cdEl) cdEl.textContent = player.skillBloodQiSlashCooldown > 0 ? player.skillBloodQiSlashCooldown.toFixed(1) + 's' : '';
        if (costEl) {
          if (playerBloodQiStorm.active) {
            const rem = Math.max(0, (playerBloodQiStorm.duration || bt.duration) - playerBloodQiStorm.timer);
            costEl.textContent = `狂斬中·剩 ${rem.toFixed(1)}s`;
          } else {
            costEl.textContent = `${bt.name}·持續${bt.duration}s`;
          }
        }
        if (btnEl) btnEl.classList.toggle('active-flight', playerBloodQiStorm.active);
      } else if (abId === 'giant_water_blade') {
        if (cdEl) cdEl.textContent = player.skillGiantWaterBladeCooldown > 0 ? player.skillGiantWaterBladeCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = '耗85·十倍巨刃';
      } else if (abId === 'vast_ocean') {
        state.vastOceanUnlocked = true;
      } else if (abId === 'pangu_giant_axe') {
        state.panguGiantAxeUnlocked = true;
      } else if (abId === 'one_sword_opens_heaven') {
        if (cdEl) cdEl.textContent = player.skillHeavenSplitCooldown > 0 ? player.skillHeavenSplitCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = '耗500·10倍傷';
        if (btnEl) btnEl.classList.toggle('active-flight', playerHeavenSplitAnim.active);
      } else if (abId === 'vast_ocean') {
        if (cdEl) cdEl.textContent = player.skillVastOceanCooldown > 0 ? player.skillVastOceanCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = vastOceanState.active ? `海域展開 ${(vastOceanState.duration - vastOceanState.timer).toFixed(0)}s` : '耗180·巨獸咬5倍';
        if (btnEl) btnEl.classList.toggle('active-flight', vastOceanState.active);
      } else if (abId === 'pangu_giant_axe') {
        if (cdEl) cdEl.textContent = player.skillPanguAxeCooldown > 0 ? player.skillPanguAxeCooldown.toFixed(1) + 's' : '';
        if (costEl) costEl.textContent = '耗260·12倍巨斧';
      } else if (abId === 'water_beam') {
        if (cdEl) cdEl.textContent = '';
        if (costEl) costEl.textContent = player.waterBeamActive ? (state.waterBeamMastered ? '大成巨柱噴射中' : '噴射中·跟鼠連爆') : (state.waterBeamMastered ? '大成·3倍巨水柱' : '長按·跟鼠連爆');
        if (btnEl) btnEl.classList.toggle('active-flight', player.waterBeamActive);
      } else if (abId === 'sword_flight') {
        const ft = DATA.getSwordFlightTier(state.swordFlightUses);
        if (cdEl) cdEl.textContent = '';
        if (costEl) costEl.textContent = player.swordFlight ? `御空中·${ft.costPerSec}/秒` : `${ft.name}·${ft.costPerSec}/秒`;
        if (btnEl) btnEl.classList.toggle('active-flight', player.swordFlight);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 能力背包視窗（K 鍵：管理已習得能力，最多裝備 5 個至戰場槽位 1~5）
  // --------------------------------------------------------------------------
  function renderAbilitiesModal() {
    const slotsWrap = document.getElementById('ab-equipped-slots');
    const bagWrap = document.getElementById('ab-backpack-list');
    if (!slotsWrap || !bagWrap) return;

    slotsWrap.innerHTML = state.abilitySlots
      .map((abId, idx) => {
        const isSel = selectedAbilitySlotIdx === idx;
        if (!abId || !DATA.ABILITIES[abId]) {
          return `
            <div class="ab-slot-card empty ${isSel ? 'selected' : ''}" data-select-ab-slot="${idx}">
              <div class="ab-slot-num">槽位 ${idx + 1}（按 ${idx + 1}）</div>
              <div class="ab-slot-empty">空槽位 · 點此選定</div>
            </div>
          `;
        }
        const ab = DATA.ABILITIES[abId];
        return `
          <div class="ab-slot-card filled ${isSel ? 'selected' : ''}" data-select-ab-slot="${idx}">
            <div class="ab-slot-num">槽位 ${idx + 1}（按 ${idx + 1}）</div>
            <div class="ab-slot-title">${ab.icon} ${ab.name}</div>
            <div class="ab-slot-sub">${ab.category}</div>
            <button class="mini-btn danger" data-unequip-ab-slot="${idx}">卸下</button>
          </div>
        `;
      })
      .join('');

    // 僅顯示玩家目前已獲取（已解鎖）的能力，不預先劇透尚未獲得的神通
    const unlockedList = Object.values(DATA.ABILITIES).filter((ab) => state.unlockedAbilities.includes(ab.id));
    if (unlockedList.length === 0) {
      bagWrap.innerHTML = `<div class="ab-slot-empty" style="grid-column:1/-1;padding:18px;text-align:center;">目前尚未獲取任何能力，繼續探索與擊敗強敵即可習得新武學與神通。</div>`;
      return;
    }
    bagWrap.innerHTML = unlockedList
      .map((ab) => {
        const unlocked = true;
        const equippedIdx = state.abilitySlots.indexOf(ab.id);
        let extraInfo = '';
        if (ab.id === 'sword_flight' && unlocked) {
          const ft = DATA.getSwordFlightTier(state.swordFlightUses);
          const nextTxt = ft.nextUses ? `（${state.swordFlightUses} / ${ft.nextUses} 次進階）` : '（已大成！）';
          extraInfo = `<div class="ab-extra">目前熟練度：<strong>${ft.name}</strong>（${ft.costPerSec} 能量/秒）${nextTxt}</div>`;
        } else if (ab.id === 'metal_spikes' && unlocked) {
          extraInfo = state.metalAbilityMastered
            ? `<div class="ab-extra">目前階段：<strong>大成</strong>（召喚 <strong>25 顆</strong>小金塊刺 · 總傷 <strong>250</strong> · 耗氣 60）</div>`
            : `<div class="ab-extra">目前階段：<strong>初開</strong>（12 顆小金塊刺 · 總傷 120 · 擊敗腐屍道人後達大成 25 顆）</div>`;
        } else if (ab.id === 'summon_zombie' && unlocked) {
          const zt = DATA.getZombieSummonTier(state.zombieSummonUses);
          const nextTxt = zt.nextUses ? `（已用 ${state.zombieSummonUses || 0} / ${zt.nextUses} 次達大成）` : `（已用 ${state.zombieSummonUses} 次 · 已大成！）`;
          extraInfo = `<div class="ab-extra">熟練度：<strong>${zt.name}</strong>（一次最多召 <strong>${zt.maxSummon}</strong> 隻）${nextTxt} ｜ 目前靈魂：<strong>${state.souls || 0}</strong></div>`;
        } else if (ab.id === 'giant_gold_block' && unlocked) {
          const isMaster = Boolean(state.goldBlockMastered);
          const maxMult = isMaster ? DATA.PLAYER_BASE.skillGoldBlockMasterMaxMult : DATA.PLAYER_BASE.skillGoldBlockMaxMult;
          const maxDmg = Math.round(getComputedStats().attack * maxMult);
          extraInfo = isMaster
            ? `<div class="ab-extra">目前階段：<strong>大成（9 倍體積）</strong>｜ 滿蓄力 <strong>9 倍基礎傷害（${maxDmg} 傷）</strong>｜ 長按蓄力 0~3 秒 · 耗氣 90</div>`
            : `<div class="ab-extra">金之最終神通：<strong>長按蓄力 0~3 秒</strong>｜ 滿蓄力 <strong>6 倍基礎傷害（${maxDmg} 傷）</strong>（擊敗鐵掌翻江達大成 9 倍）</div>`;
        } else if (ab.id === 'buddha_palm' && unlocked) {
          const dmg = Math.round(getComputedStats().attack * DATA.PLAYER_BASE.skillBuddhaPalmMult);
          extraInfo = `<div class="ab-extra">從天而降巨型金掌：<strong>16m 超大範圍</strong> · 造成 <strong>${dmg} 傷害（6.5 倍）</strong>｜ 耗氣 110 · 冷卻 12 秒（快捷鍵 N）</div>`;
        } else if (ab.id === 'one_sword_opens_heaven' && unlocked) {
          const hDmg = Math.round(getComputedStats().attack * (DATA.PLAYER_BASE.skillHeavenSplitMult || 10.0));
          extraInfo = `<div class="ab-extra">劍冢核心絕學：自己化入開天巨劍劈落，引爆滿場電火碎石與狂暴衝擊波 · 造成 <strong>${hDmg} 傷害（基礎攻擊 10 倍）</strong>｜ 耗氣 500 · 冷卻 30 秒（快捷鍵 6 或槽位 1~5）</div>`;
        } else if (ab.id === 'blood_qi_slash' && unlocked) {
          const bt = DATA.getBloodQiSlashTier(state.bloodQiSlashUses || 0);
          const nextTxt = bt.nextUses ? `（已用 ${state.bloodQiSlashUses || 0} / ${bt.nextUses} 次達大成 10 秒）` : `（已用 ${state.bloodQiSlashUses} 次 · 已大成！）`;
          extraInfo = `<div class="ab-extra">熟練度：<strong>${bt.name}</strong>（目前持續 <strong>${bt.duration} 秒</strong> · 冷卻 <strong>${bt.cooldown} 秒</strong> · 大成持續 10 秒／冷卻 22 秒）${nextTxt}</div>`;
        }

        let actions = '';
        if (!unlocked) {
          actions = `<span class="ab-locked-tag">🔒 尚未習得</span>`;
        } else if (equippedIdx !== -1) {
          actions = `
            <span class="ab-eq-badge">已裝備於槽位 ${equippedIdx + 1}</span>
            <button class="mini-btn" data-equip-ab="${ab.id}">換到槽位 ${selectedAbilitySlotIdx + 1}</button>
            <button class="mini-btn danger" data-unequip-ab-slot="${equippedIdx}">卸下</button>
          `;
        } else {
          actions = `
            <button class="mini-btn equip" data-equip-ab="${ab.id}">裝備至槽位 ${selectedAbilitySlotIdx + 1}</button>
          `;
        }

        return `
          <div class="ab-card ${unlocked ? 'unlocked' : 'locked-card'}">
            <div class="ab-card-head">
              <span class="ab-icon">${ab.icon}</span>
              <div>
                <div class="ab-name">${ab.name} <span class="ab-cat">${ab.category}</span></div>
                <div class="ab-cost">${ab.costText}</div>
              </div>
            </div>
            <p class="ab-desc">${ab.desc}</p>
            ${extraInfo}
            <div class="ab-actions">${actions}</div>
          </div>
        `;
      })
      .join('');
  }

  function updateBossHUD() {
    const barWrap = document.getElementById('boss-hud');
    if (!barWrap) return;

    const showNameless = namelessSoulBoss && namelessSoulBoss.alive && namelessSoulBoss.engaged;
    const showArrayElder = arrayElderBoss && arrayElderBoss.alive && arrayElderBoss.engaged;
    const showZhaoWuji = zhaoWujiBoss && zhaoWujiBoss.alive && zhaoWujiBoss.engaged;
    const showWaterKing = waterKingBoss && waterKingBoss.alive && waterKingBoss.engaged;
    const showGiantTurtle = giantTurtleBoss && giantTurtleBoss.alive && giantTurtleBoss.engaged;
    const showIronPalm = ironPalmBoss && ironPalmBoss.alive && ironPalmBoss.engaged;
    const showWolfGod = bloodWolfGod && bloodWolfGod.alive && bloodWolfGod.engaged;
    const showWidow = poisonWidow && poisonWidow.alive && poisonWidow.engaged;
    const showGhost = thousandFaces && thousandFaces.alive && thousandFaces.engaged;
    const showWolf = bloodWolfKing && bloodWolfKing.alive && bloodWolfKing.engaged;
    const showCorpse = corpseDaoist && corpseDaoist.alive && corpseDaoist.engaged;
    const showScar = boss && boss.alive && boss.engaged;
    const syncBgmBtn = (mode) => {
      const btn = document.getElementById('btn-bgm-toggle');
      if (!btn || !AUDIO.isBgmEnabled) return;
      if (!AUDIO.isBgmEnabled()) {
        btn.textContent = '🔇 音樂：關';
      } else {
        btn.textContent = mode === 'boss' ? '🔥 戰樂：開' : '🎶 古箏：開';
      }
    };

    if (!showArrayElder && !showNameless && !showZhaoWuji && !showWaterKing && !showGiantTurtle && !showIronPalm && !showWolfGod && !showWidow && !showGhost && !showWolf && !showCorpse && !showScar) {
      barWrap.classList.add('hidden');
      if (AUDIO.setBgmMode) AUDIO.setBgmMode('calm');
      syncBgmBtn('calm');
      return;
    }

    barWrap.classList.remove('hidden');
    if (AUDIO.setBgmMode) AUDIO.setBgmMode('boss');
    syncBgmBtn('boss');
    const tagEl = barWrap.querySelector('.boss-tag');
    const nameEl = barWrap.querySelector('.boss-name');
    const castWrap = document.getElementById('boss-cast-wrap');
    const castName = document.getElementById('boss-cast-name');
    const castFill = document.getElementById('boss-cast-fill');

    if (showArrayElder) {
      if (tagEl) tagEl.textContent = '🟢 水鄉綠門・護宗陣道古師（破陣開青雲內門）';
      if (nameEl) nameEl.textContent = arrayElderBoss.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(arrayElderBoss.hp)} / ${arrayElderBoss.maxHp}（限縮陣：單次上限 20 傷）`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (arrayElderBoss.hp / arrayElderBoss.maxHp) * 100)}%`;
      const stMap = {
        opening_buff: '✨ 開局上陣：限縮陣・強法陣・取靈陣！',
        fire_rain: '☄️ 【火星陣】50 顆火星雨傾瀉中（900/顆）！',
        thunder_array: '⚡ 【雷劫陣】每秒 3 道天雷轟擊中（1000/道）！',
        clone_summon: '👥 【分身攻擊】3 具 7000 血分身圍攻！',
        ground_spikes: '🪨 【地刺陣】注意紅圈預警閃避（900/刺）！',
        pangu_axe: '🪓 大招【召喚陣・盤古一斧】天降巨斧（2500 傷）！',
        exhausted: '⚡ 【靈力枯竭】排斥陣失效！快上前攻擊他一下！',
        cycle_ready: '🌀 【取靈陣】重聚陣法靈力中…'
      };
      if (castWrap) castWrap.classList.remove('hidden');
      castName.textContent = stMap[arrayElderBoss.state] || '🌀 陣法運轉中';
      castFill.style.width = arrayElderBoss.state === 'exhausted' ? '100%' : `${Math.min(100, (arrayElderBoss.stateTimer / 3.0) * 100)}%`;
    } else if (showNameless) {
      if (tagEl) tagEl.textContent = '🗡️ 青雲宗秘境・萬古劍冢隱藏 Boss（非必打）';
      if (nameEl) nameEl.textContent = namelessSoulBoss.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(namelessSoulBoss.hp)} / ${namelessSoulBoss.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (namelessSoulBoss.hp / namelessSoulBoss.maxHp) * 100)}%`;
      const sk = namelessSoulBoss.cfg.skills;
      if (namelessSoulBoss.state === 'charge_sky_slash') {
        castWrap.classList.remove('hidden');
        castName.textContent = '⚔️ 斬天（超大劍氣 · 1000 傷！）';
        castFill.style.width = `${Math.min(100, (namelessSoulBoss.stateTimer / sk.skySlash.windup) * 100)}%`;
      } else if (namelessSoulBoss.state === 'charge_god_slash') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💚 斬神（十倍青綠巨劍氣從天而降 · 1000 傷！）';
        castFill.style.width = `${Math.min(100, (namelessSoulBoss.stateTimer / sk.godSlash.chargeTime) * 100)}%`;
      } else if (namelessSoulBoss.state === 'charge_green_space' || namelessSoulBoss.state === 'green_space_slash') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💚 翠影空間斬（全空間青綠狂斬 · 每劍 70 傷！）';
        castFill.style.width = namelessSoulBoss.state === 'charge_green_space'
          ? `${Math.min(100, (namelessSoulBoss.stateTimer / sk.greenSpaceSlash.chargeTime) * 100)}%`
          : `${Math.min(100, (namelessSoulBoss.stateTimer / sk.greenSpaceSlash.duration) * 100)}%`;
      } else if (namelessSoulBoss.state === 'windup_10800' || namelessSoulBoss.state === 'behind_10800') {
        castWrap.classList.remove('hidden');
        castName.textContent = '⚡ 10800連斬（舉劍 1 秒 → 瞬移背後 0.1 秒 · 快衝刺閃避！）';
        castFill.style.width = `${Math.min(100, namelessSoulBoss.state === 'behind_10800' ? 100 : (namelessSoulBoss.stateTimer / sk.tenThousandSlashes.raiseTime) * 100)}%`;
      } else if (namelessSoulBoss.state === 'cast_rain' || namelessRainState.active) {
        castWrap.classList.remove('hidden');
        castName.textContent = `🌧️ 雨斬（劍氣雨傾盆 · 每道 100 傷 · 剩餘 ${Math.max(0, namelessRainState.duration - namelessRainState.timer).toFixed(1)}s）`;
        castFill.style.width = `${Math.min(100, (namelessRainState.timer / Math.max(0.1, namelessRainState.duration)) * 100)}%`;
      } else if (namelessSoulBoss.state === 'heaven_charge' || namelessSoulBoss.state === 'heaven_plunge') {
        castWrap.classList.remove('hidden');
        castName.textContent = '☄️ 一劍開天（以身化劍終極巨爆 · 3000 傷！速離金環！）';
        castFill.style.width = `${Math.min(100, namelessSoulBoss.state === 'heaven_plunge' ? 100 : (namelessSoulBoss.stateTimer / sk.oneSwordOpensHeaven.chargeTime) * 100)}%`;
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }
    if (showZhaoWuji) {
      if (tagEl) tagEl.textContent = zhaoWujiBoss.isFlyingSword ? '⚔️ 青雲宗外門長老 · 御劍半血狂態' : '⚔️ 青雲宗外門長老 · 當年測靈執事上司';
      if (nameEl) nameEl.textContent = zhaoWujiBoss.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(zhaoWujiBoss.hp)} / ${zhaoWujiBoss.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (zhaoWujiBoss.hp / zhaoWujiBoss.maxHp) * 100)}%`;
      const sk = zhaoWujiBoss.cfg.skills;
      if (zhaoWujiBoss.state === 'sword_defense') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🔥 劍御・殘影劍幕（切勿靠近！0.1s 扣 100 血，3 秒後紅眼絕斬！）';
        castFill.style.width = `${Math.min(100, (zhaoWujiBoss.stateTimer / sk.swordDefense.spinDuration) * 100)}%`;
      } else if (zhaoWujiBoss.state === 'red_cleave_windup') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💥 紅眼熾劍絕斬（1100 傷）——快按 [Shift] 往前衝刺穿過劍下！！';
        castFill.style.width = `${Math.min(100, (zhaoWujiBoss.stateTimer / 1.05) * 100)}%`;
      } else if (zhaoWujiBoss.state === 'drinking') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🍶 飲酒回血（玉葫蘆靈酒恢復最多 3% 氣血！）';
        castFill.style.width = `${Math.min(100, (zhaoWujiBoss.stateTimer / 1.15) * 100)}%`;
      } else if (zhaoWujiBoss.state === 'thrust_windup') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🗡️ 破風直刺（蓄力高速穿刺 600 傷！）';
        castFill.style.width = `${Math.min(100, (zhaoWujiBoss.stateTimer / sk.thrust.windup) * 100)}%`;
      } else if (zhaoWujiBoss.state === 'charge_81_swords' || zhaoWujiBoss.state === 'fire_81_swords') {
        castWrap.classList.remove('hidden');
        castName.textContent = `⚔️ 萬劍歸宗（剩餘 ${zhaoWujiBoss.swordsLeft} / 81 劍 · 每把 60 傷！）`;
        castFill.style.width = `${Math.min(100, ((81 - zhaoWujiBoss.swordsLeft) / 81) * 100)}%`;
      } else if (zhaoWujiBoss.state === 'chaos_blink' || zhaoWujiBoss.state === 'chaos_blink_slash') {
        castWrap.classList.remove('hidden');
        castName.textContent = '⚡ 亂影瞬身斬（即將閃至背後砍出 700 傷！）';
        castFill.style.width = `${Math.min(100, zhaoWujiBoss.state === 'chaos_blink_slash' ? 100 : (1 - zhaoWujiBoss.blinkLeft / 4) * 80)}%`;
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (showWaterKing) {
      if (tagEl) tagEl.textContent = '🔱 水下龍宮遺跡小 Boss · 傳奇三叉戟';
      if (nameEl) nameEl.textContent = waterKingBoss.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(waterKingBoss.hp)} / ${waterKingBoss.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (waterKingBoss.hp / waterKingBoss.maxHp) * 100)}%`;
      const sk = waterKingBoss.cfg.skills;
      if (waterKingBoss.state === 'charge_thrust') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🔱 三叉戟猛刺（蓄力突刺 300 傷！）';
        castFill.style.width = `${Math.min(100, (waterKingBoss.stateTimer / sk.tridentThrust.windup) * 100)}%`;
      } else if (waterKingBoss.state === 'charge_throw') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🔱 三叉戟投擲迴旋（飛出＋飛回各 300 傷！）';
        castFill.style.width = `${Math.min(100, (waterKingBoss.stateTimer / sk.tridentThrow.windup) * 100)}%`;
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (showGiantTurtle) {
      if (tagEl) tagEl.textContent = '🌊 大河水域野外 Boss · 背負上古石碑';
      if (nameEl) nameEl.textContent = giantTurtleBoss.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(giantTurtleBoss.hp)} / ${giantTurtleBoss.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (giantTurtleBoss.hp / giantTurtleBoss.maxHp) * 100)}%`;
      const sk = giantTurtleBoss.cfg.skills;
      if (giantTurtleBoss.state === 'summon_soul') {
        castWrap.classList.remove('hidden');
        castName.textContent = '👻 萬古亡魂（召喚 3000 血 / 200 傷上古水魂！）';
        castFill.style.width = `${Math.min(100, (giantTurtleBoss.stateTimer / sk.ancientSoul.chargeTime) * 100)}%`;
      } else if (giantTurtleBoss.state === 'fire_blades') {
        castWrap.classList.remove('hidden');
        castName.textContent = `🌊 三十連水刃（剩餘 ${giantTurtleBoss.bladesLeft} 道 · 一刀 100 傷！）`;
        castFill.style.width = `${Math.min(100, ((30 - giantTurtleBoss.bladesLeft) / 30) * 100)}%`;
      } else if (giantTurtleBoss.state === 'fountain_stomp') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🐢 舉足蓄力！重拍水面將引爆【大噴泉・水神歐拉連打（900 傷）】！';
        castFill.style.width = `${Math.min(100, (giantTurtleBoss.stateTimer / (sk.fountainOra.stompWindup || 0.9)) * 100)}%`;
      } else if (giantTurtleBoss.state === 'cast_fountain') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💥 巨鼋重掌拍下！腳下紅圈 0.2s 爆發【大噴泉】快閃！';
        castFill.style.width = '100%';
      } else if (giantTurtleBoss.state === 'charge_giant_blade') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🌊 大水刃（十倍巨型水刃 · 一刀 700 傷！）';
        castFill.style.width = `${Math.min(100, (giantTurtleBoss.stateTimer / sk.giantWaterBlade.chargeTime) * 100)}%`;
      } else if (giantTurtleBoss.state === 'charge_tsunami') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🌊 滔天海嘯（快按 Shift 衝刺閃躲，否則被打飛！）';
        castFill.style.width = `${Math.min(100, (giantTurtleBoss.stateTimer / sk.tsunami.chargeTime) * 100)}%`;
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (showIronPalm) {
      if (tagEl) tagEl.textContent = ironPalmBoss.enraged ? '🔥 禁藥狂化 ×2 · 第二章大 Boss' : '第二章 · 青雲水鄉大 Boss';
      if (nameEl) nameEl.textContent = ironPalmBoss.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(ironPalmBoss.hp)} / ${ironPalmBoss.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (ironPalmBoss.hp / ironPalmBoss.maxHp) * 100)}%`;

      const mult = ironPalmBoss.enraged ? 2 : 1;
      const sk = ironPalmBoss.cfg.skills;
      if (ironPalmBoss.state === 'iron_palm' || ironPalmBoss.state === 'blink_palm') {
        castWrap.classList.remove('hidden');
        castName.textContent = `🖐️ 鐵掌翻江（本體 ${500 * mult} 傷 ＋ 狂風 ${100 * mult} 傷！）`;
        castFill.style.width = '100%';
      } else if (ironPalmBoss.state === 'charge_myriad' || ironPalmBoss.state === 'fire_myriad') {
        castWrap.classList.remove('hidden');
        castName.textContent = `⚔️ 萬劍歸宗（81 把飛劍齊射 · 每劍 ${30 * mult} 傷！）`;
        castFill.style.width = ironPalmBoss.state === 'charge_myriad' ? `${Math.min(100, (ironPalmBoss.stateTimer / sk.myriadSwords.chargeTime) * 100)}%` : '100%';
      } else if (ironPalmBoss.state === 'buddha_leap' || ironPalmBoss.state === 'buddha_wait') {
        castWrap.classList.remove('hidden');
        castName.textContent = `💥 如來佛掌（身化遮天大金掌 · 30m 範圍 · ${700 * mult} 傷！）`;
        castFill.style.width = '100%';
      } else if (ironPalmBoss.state === 'charge_hundred') {
        castWrap.classList.remove('hidden');
        castName.textContent = `🖐️ 百掌朝宗（周圍一圈 20 掌印 · 每掌 ${30 * mult} 傷！）`;
        castFill.style.width = `${Math.min(100, (ironPalmBoss.stateTimer / sk.hundredPalms.chargeTime) * 100)}%`;
      } else if (ironPalmBoss.state === 'retreat') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💨 翻江後撤跳！';
        castFill.style.width = '100%';
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (showWolfGod) {
      if (tagEl) tagEl.textContent = '🩸 黑風山隱藏洞府妖神';
      if (nameEl) nameEl.textContent = bloodWolfGod.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(bloodWolfGod.hp)} / ${bloodWolfGod.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (bloodWolfGod.hp / bloodWolfGod.maxHp) * 100)}%`;

      const sk = bloodWolfGod.cfg.skills;
      if (bloodWolfGod.state === 'charge_blood_qi' || bloodWolfGod.state === 'exec_blood_qi') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🩸 血氣斬（整個空間瘋狂斬擊 · 每劍 40 傷害！）';
        castFill.style.width = bloodWolfGod.state === 'charge_blood_qi' ? `${Math.min(100, (bloodWolfGod.stateTimer / sk.bloodQiSlash.chargeTime) * 100)}%` : '100%';
      } else if (bloodWolfGod.state === 'blink_avatar_wait') {
        castWrap.classList.remove('hidden');
        castName.textContent = '👹 瞬身背後・0.2 秒血狼法相下撲（400 傷害！）';
        castFill.style.width = `${Math.min(100, (bloodWolfGod.stateTimer / sk.blinkAvatarPounce.delayAfterBlink) * 100)}%`;
      } else if (bloodWolfGod.state === 'demonic_slash') {
        castWrap.classList.remove('hidden');
        castName.textContent = '⚔️ 魔血斬（500 傷害 ＋ 每秒 20 流血 × 10 秒！）';
        castFill.style.width = `${Math.min(100, (bloodWolfGod.stateTimer / sk.demonicBloodSlash.windup) * 100)}%`;
      } else if (bloodWolfGod.state === 'summon_pack') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🐺 召喚狼群（召喚 10 隻血狼圍攻！）';
        castFill.style.width = `${Math.min(100, (bloodWolfGod.stateTimer / sk.summonWolfPack.chargeTime) * 100)}%`;
      } else if (bloodWolfGod.state === 'frenzy_run' || bloodWolfGod.state === 'frenzy_bite') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🩸 疾影撕咬（狂奔逼近一口咬下 550 傷害 ＋ 20/秒 × 10 秒！）';
        castFill.style.width = '100%';
      } else if (bloodWolfGod.state === 'sky_rend_charge' || bloodWolfGod.state === 'sky_rend_leap') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🩸 血神墜劍爪（凌空飛撲將你從飛劍拍落 · 420 傷＋流血！）';
        castFill.style.width = bloodWolfGod.state === 'sky_rend_charge' ? `${Math.min(100, (bloodWolfGod.stateTimer / sk.skyRend.chargeTime) * 100)}%` : '100%';
      } else if (bloodWolfGod.state === 'retreat') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💨 血影後撤跳！';
        castFill.style.width = '100%';
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (showWidow) {
      if (tagEl) tagEl.textContent = '區域守關 · 地下百毒派菁英 Boss';
      if (nameEl) nameEl.textContent = poisonWidow.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(poisonWidow.hp)} / ${poisonWidow.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (poisonWidow.hp / poisonWidow.maxHp) * 100)}%`;

      const sk = poisonWidow.cfg.skills;
      if (poisonWidow.state === 'charge_flying_venom') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🏹 飛毒（鎖定御劍目標・射落地面！）';
        castFill.style.width = `${Math.min(100, (poisonWidow.stateTimer / sk.flyingVenom.chargeTime) * 100)}%`;
      } else if (poisonWidow.state === 'charge_poison_wind' || poisonWidow.state === 'exec_poison_wind') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🌪️ 蝕骨毒風（快按 Shift/空白鍵 衝刺閃躲！未閃躲 -30/秒）';
        castFill.style.width = poisonWidow.state === 'charge_poison_wind'
          ? `${Math.min(100, (poisonWidow.stateTimer / sk.poisonWind.chargeTime) * 100)}%`
          : '100%';
      } else if (poisonWidow.state === 'charge_daggers') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🗡️ 十連毒飛刀（10 把 · 每把 30 傷＋5/秒持續毒傷）';
        castFill.style.width = `${Math.min(100, (poisonWidow.stateTimer / sk.throwingDaggers.windup) * 100)}%`;
      } else if (poisonWidow.state === 'charge_black_mist') {
        castWrap.classList.remove('hidden');
        castName.textContent = '☠️ 百毒黑霧（20 米超廣範圍 · 千面鬼的兩倍！）';
        castFill.style.width = `${Math.min(100, (poisonWidow.stateTimer / sk.giantBlackMist.chargeTime) * 100)}%`;
      } else if (poisonWidow.state === 'blink_wait' || poisonWidow.state === 'blink_blast') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💥 瞬身背後・0.3 秒黑氣貫背（150 傷害！）';
        castFill.style.width = '100%';
      } else if (poisonWidow.state === 'combo_punch') {
        castWrap.classList.remove('hidden');
        castName.textContent = `🥊 百毒連環組合拳（第 ${poisonWidow.punchStage} 拳 · 每拳 80 傷害）`;
        castFill.style.width = `${(poisonWidow.punchStage / 3) * 100}%`;
      } else if (poisonWidow.state === 'retreat') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💨 毒影後撤跳！';
        castFill.style.width = '100%';
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (showGhost) {
      if (tagEl) tagEl.textContent = '地下黑市 Boss';
      if (nameEl) nameEl.textContent = thousandFaces.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(thousandFaces.hp)} / ${thousandFaces.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (thousandFaces.hp / thousandFaces.maxHp) * 100)}%`;

      if (thousandFaces.state === 'disguised') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🎭 千面變身（混入逃跑民眾中伺機偷襲！）';
        castFill.style.width = '100%';
      } else if (thousandFaces.state === 'charge_poison') {
        castWrap.classList.remove('hidden');
        castName.textContent = '☠️ 黑毒粉：「這就是當初屠村的粉啊！」（15/秒 + 緩速）';
        castFill.style.width = `${Math.min(100, (thousandFaces.stateTimer / thousandFaces.cfg.skills.blackPoisonPowder.chargeTime) * 100)}%`;
      } else if (thousandFaces.state === 'triple_slash') {
        castWrap.classList.remove('hidden');
        castName.textContent = `⚔️ 拔劍・三連斬（第 ${thousandFaces.slashStage} 劍 · 每劍 80 傷害）`;
        castFill.style.width = `${(thousandFaces.slashStage / 3) * 100}%`;
      } else if (thousandFaces.state === 'vanished') {
        castWrap.classList.remove('hidden');
        castName.textContent = '👻 鬼影消失（即將現身於背後刺穿！）';
        castFill.style.width = `${Math.min(100, (thousandFaces.stateTimer / thousandFaces.cfg.skills.vanishPierce.vanishDuration) * 100)}%`;
      } else if (thousandFaces.state === 'vanish_appear') {
        castWrap.classList.remove('hidden');
        castName.textContent = '⚠️ 現身背後！0.3 秒後穿刺突襲！';
        castFill.style.width = '100%';
      } else if (thousandFaces.state === 'double_retreat') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💨 雙重後撤跳！';
        castFill.style.width = '100%';
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (showWolf) {
      if (tagEl) tagEl.textContent = '黑風山頂・野外 Boss';
      if (nameEl) nameEl.textContent = bloodWolfKing.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(bloodWolfKing.hp)} / ${bloodWolfKing.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (bloodWolfKing.hp / bloodWolfKing.maxHp) * 100)}%`;

      if (bloodWolfKing.state === 'charge_combo' || bloodWolfKing.state === 'exec_combo') {
        castWrap.classList.remove('hidden');
        castName.textContent = '⚠️ 血爪三連擊（三道血爪痕飛襲 · 每道 90 傷害！）';
        castFill.style.width = bloodWolfKing.state === 'charge_combo'
          ? `${Math.min(100, (bloodWolfKing.stateTimer / bloodWolfKing.cfg.skills.bloodClawCombo.chargeTime) * 100)}%`
          : '100%';
      } else if (bloodWolfKing.state === 'blink_wait') {
        const rem = Math.max(0, bloodWolfKing.cfg.skills.shadowBlink.delayAfterBlink - bloodWolfKing.stateTimer).toFixed(2);
        castWrap.classList.remove('hidden');
        castName.textContent = `⚠️ 瞬身至背後！（${rem}s 後突襲 · 65 傷害！）`;
        castFill.style.width = `${Math.min(100, (bloodWolfKing.stateTimer / bloodWolfKing.cfg.skills.shadowBlink.delayAfterBlink) * 100)}%`;
      } else if (bloodWolfKing.state === 'charge_sky' || bloodWolfKing.state === 'exec_sky') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💥 天爪（飛躍高空擊落御劍！）';
        castFill.style.width = '100%';
      } else if (bloodWolfKing.state === 'basic_claw') {
        castWrap.classList.remove('hidden');
        castName.textContent = '🩸 血爪（雙倍範圍重擊 · 70 傷害）';
        castFill.style.width = '100%';
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (showCorpse) {
      if (tagEl) tagEl.textContent = '亂葬崗精英 Boss';
      if (nameEl) nameEl.textContent = corpseDaoist.cfg.name;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(corpseDaoist.hp)} / ${corpseDaoist.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (corpseDaoist.hp / corpseDaoist.maxHp) * 100)}%`;

      if (corpseDaoist.state === 'charge_summon') {
        const sk = corpseDaoist.cfg.skills.summonCorpses;
        castWrap.classList.remove('hidden');
        castName.textContent = `🧟 ${sk.name}（召喚 3 隻死屍爬出地底！）`;
        castFill.style.width = `${Math.min(100, (corpseDaoist.stateTimer / sk.chargeTime) * 100)}%`;
      } else if (corpseDaoist.state === 'charge_miasma') {
        const sk = corpseDaoist.cfg.skills.toxicMiasma;
        castWrap.classList.remove('hidden');
        castName.textContent = `☠️ ${sk.name}（釋放迷昏臭氣 · 每秒 5 傷！）`;
        castFill.style.width = `${Math.min(100, (corpseDaoist.stateTimer / sk.chargeTime) * 100)}%`;
      } else if (corpseDaoist.state === 'combo') {
        const pNames = ['', '右勾拳', '左勾拳', '上勾拳'];
        castWrap.classList.remove('hidden');
        castName.textContent = `🥊 組合拳・${pNames[corpseDaoist.punchStage] || ''}（每拳 30 傷害）`;
        castFill.style.width = `${Math.min(100, (corpseDaoist.punchStage / 3) * 100)}%`;
      } else if (corpseDaoist.state === 'retreat') {
        castWrap.classList.remove('hidden');
        castName.textContent = '💨 後撤跳（受擊超過 5 下閃避拉距！）';
        castFill.style.width = '100%';
      } else {
        castWrap.classList.add('hidden');
      }
      return;
    }

    if (tagEl) tagEl.textContent = '區域頭目';
    if (nameEl) nameEl.textContent = boss.cfg.name;
    document.getElementById('boss-hp-text').textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
    document.getElementById('boss-hp-fill').style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;

    if (boss.state === 'charge_slam' || boss.state === 'charge_spin' || boss.state === 'charge_leap') {
      const sk =
        boss.state === 'charge_slam'
          ? boss.cfg.skills.heavySlam
          : boss.state === 'charge_spin'
          ? boss.cfg.skills.whirlwind
          : boss.cfg.skills.leapCrush;
      const pct = Math.min(100, (boss.stateTimer / sk.chargeTime) * 100);
      const rem = Math.max(0, sk.chargeTime - boss.stateTimer).toFixed(1);
      castWrap.classList.remove('hidden');
      castName.textContent = `⚠️ ${sk.name}（蓄力中 ${rem}s · 傷害 ${sk.damage}）`;
      castFill.style.width = `${pct}%`;
    } else if (boss.state === 'exec_leap') {
      castWrap.classList.remove('hidden');
      castName.textContent = `💥 ${boss.cfg.skills.leapCrush.name}（凌空重壓落下！傷害 ${boss.cfg.skills.leapCrush.damage}）`;
      castFill.style.width = '100%';
    } else {
      castWrap.classList.add('hidden');
    }
  }

  function renderCultivationModal() {
    const stats = getComputedStats();
    const reqExp = DATA.getExpRequired(state.level);
    document.getElementById('cult-realm').textContent = DATA.getRealmName(state.level);
    document.getElementById('cult-exp').textContent = state.tribulationPending
      ? `${state.exp} / ${reqExp}（⚡ 已達大境界巔峰，待渡劫！）`
      : `${state.exp} / ${reqExp}（下階需 ${DATA.getExpRequired(state.level + 1)} 經驗）`;
    document.getElementById('cult-xianqi').textContent = `${state.xianqi}`;

    const tribBox = document.getElementById('cult-tribulation-box');
    if (tribBox) {
      const cfg = DATA.TRIBULATION_CONFIG;
      const shields = state.tribulationShields || 0;
      const mult = Math.pow(cfg.shieldDamageMult, shields);
      const redPct = ((1 - mult) * 100).toFixed(shields >= 7 ? 2 : 0);
      const targetTribLv = DATA.isMajorRealmBottleneck(state.level)
        ? state.level
        : Math.min(DATA.MAX_LEVEL, (Math.floor((state.level - 1) / DATA.LEVELS_PER_REALM) + 1) * DATA.LEVELS_PER_REALM);
      const obtXianqi = DATA.getObtainableXianqiAtLevel(targetTribLv);
      const xianqiMult = DATA.getTribulationXianqiMult(targetTribLv);
      const multLbl = formatTribMultLabel(xianqiMult);
      const rawDmg = DATA.getTribulationRawDamage(targetTribLv);
      const mitDmg = Math.max(1, Math.round(rawDmg * mult));
      const strikes = DATA.getTribulationStrikeDamages(mitDmg);
      const lastStrikeDmg = strikes[8] || mitDmg;
      if (state.tribulationPending && DATA.isMajorRealmBottleneck(state.level)) {
        const nextRealm = DATA.getNextMajorRealmName(state.level);
        tribBox.classList.add('pending');
        tribBox.innerHTML = `
          <div class="cult-trib-text">
            <strong>⚡ 大境界渡劫瓶頸：即將衝擊【${nextRealm}】（共九道天雷 · 過程中不可回血）！</strong><br />
            總原傷：<strong>${rawDmg}</strong>（Lv.${targetTribLv} 可獲 ${obtXianqi} 仙氣 ${multLbl} × 20 血）｜已設 <strong>${shields}/9 盾</strong>（減傷 ${redPct}%）→ 九道總傷 <strong>${mitDmg}</strong>（第 9 道重擊 <strong>${lastStrikeDmg}</strong>）
          </div>
          <button id="btn-cult-start-trib" class="story-nav-btn primary">⚡ 引動九道天雷渡劫</button>
        `;
        const b = document.getElementById('btn-cult-start-trib');
        if (b) b.onclick = () => startTribulation();
      } else {
        const stagesLeft = DATA.LEVELS_PER_REALM - ((state.level - 1) % DATA.LEVELS_PER_REALM) - 1;
        const nextRealm = DATA.getNextMajorRealmName(state.level);
        tribBox.classList.remove('pending');
        tribBox.innerHTML = `
          <div class="cult-trib-text">
            🌩️ <strong>大境界渡劫預告</strong>：距離衝擊【${nextRealm}】還差 <strong>${stagesLeft}</strong> 個小階（修至 9重・巔峰滿經驗時觸發天雷劫）。<br />
            目前已備渡劫護盾：<strong>${shields} / 9 道</strong>（減傷 ${redPct}%）｜持有 <strong>💎 ${state.spiritStones || 0} 靈石</strong>（可至千面鬼邊境市集購買）
          </div>
        `;
      }
    }

    const shackleMultTxt = (1 + stats.shackleBonusPct / 100).toFixed(1);
    const shackleTag = stats.brokenShackles > 0 ? ` × ${shackleMultTxt}（破 ${stats.brokenShackles} 鎖 +${stats.shackleBonusPct}%）` : '';
    document.getElementById('cult-atk-detail').textContent = `基礎 ${stats.rawAttack} × (1 + ${stats.weaponPct}%)${shackleTag} = ${stats.attack}`;
    document.getElementById('cult-hp-detail').textContent = `基礎 ${stats.rawHp} × (1 + ${stats.armorPct}%)${shackleTag} = ${stats.maxHp}`;
    document.getElementById('cult-en-detail').textContent = `基礎 ${stats.rawEnergy} × (1 + ${stats.accPct}%)${shackleTag} = ${stats.maxEnergy}`;
    document.getElementById('cult-enregen-detail').textContent = `${stats.energyRegen} / 秒${stats.brokenShackles > 0 ? `（含破 ${stats.brokenShackles} 鎖 +${stats.shackleBonusPct}%）` : ''}${stats.energyRegenCapped ? ` · 已達 1/50 上限` : ` · 上限 ${stats.maxEnergyRegen}/秒`}`;
    document.getElementById('cult-spd-detail').textContent = `${stats.moveSpeed}（戰靴 +${stats.bootsPct}%${stats.brokenShackles > 0 ? ` · 破 ${stats.brokenShackles} 鎖 +${stats.shackleBonusPct}%` : ''}${stats.moveSpeedCapped ? ' · 已達上限 7.5×' : ` · 上限 ${stats.maxMoveSpeed}`}）`;
    document.getElementById('cult-heal-detail').textContent = `自然回血 ${stats.hpRegen}/秒${stats.hpRegenCapped ? '（已達 1/50 上限）' : `（上限 ${stats.maxHpRegen}/秒）`} ｜ 吐納療傷 +${stats.healSkillValue} 氣血`;
    const shackleRowEl = document.getElementById('cult-shackle-detail');
    if (shackleRowEl) {
      if (stats.brokenShackles >= 7) {
        shackleRowEl.textContent = `已打破 ${stats.brokenShackles} 道枷鎖：全屬性永久 +${stats.shackleBonusPct}% ｜ 鐵陣【大成 3 籠 5 秒】｜ 已獲【黑毒粉】`;
      } else if (stats.brokenShackles >= 5) {
        shackleRowEl.textContent = `已打破 ${stats.brokenShackles} 道枷鎖：全屬性永久 +${stats.shackleBonusPct}% ｜ 萬金飛刺【大成 25 塊】｜ 已覺醒【金・鐵陣】`;
      } else if (stats.brokenShackles >= 3) {
        shackleRowEl.textContent = `已打破 ${stats.brokenShackles} 道枷鎖：全屬性永久 +${stats.shackleBonusPct}% ｜ 萬金飛刺【大成 25 塊】｜ 已習得【召喚殭屍】`;
      } else if (stats.brokenShackles >= 1) {
        shackleRowEl.textContent = `已打破 ${stats.brokenShackles} 道枷鎖：全屬性永久 +${stats.shackleBonusPct}% ｜ 已覺醒【初開・金】萬金飛刺（12 塊）`;
      } else {
        shackleRowEl.textContent = '尚未打破（體內沉睡著莫名熾熱的古老力量……）';
      }
    }
    const sfEl = document.getElementById('cult-flight-detail');
    if (sfEl) {
      if (!state.swordFlightUnlocked) {
        sfEl.textContent = '未習得（擊敗大殿中的刀疤劉後解鎖）';
      } else {
        const ft = DATA.getSwordFlightTier(state.swordFlightUses);
        const nextText = ft.nextUses ? `（累計飛行 ${state.swordFlightUses} / ${ft.nextUses} 次進階）` : `（累計 ${state.swordFlightUses} 次 · 已大成！）`;
        sfEl.textContent = `【${ft.name}】每秒消耗 ${ft.costPerSec} 能量 ${nextText}`;
      }
    }

    ['btn-up-atk', 'btn-up-hp', 'btn-up-en', 'btn-up-enregen'].forEach((id) => {
      const b = document.getElementById(id);
      if (b) b.disabled = state.xianqi <= 0;
    });
  }

  function createGearCardHTML(item, context) {
    const r = DATA.RARITIES[item.rarity];
    const slot = DATA.EQUIP_SLOTS[item.slot];
    const isSynthSource = synthSourceId === item.id;
    const sourceRef = synthSourceId ? findItemAnywhere(synthSourceId) : null;
    const canBeFodder =
      context === 'bag' &&
      sourceRef &&
      sourceRef.item.id !== item.id &&
      sourceRef.item.rarity === item.rarity &&
      !item.locked;

    const synthBadge = item.synthLevel > 0 ? `<span class="gear-synth-tag">+${item.synthLevel} 合成</span>` : '';
    const relicBadge = item.locked ? `<span class="gear-lock-tag">🔒 遺物·不可刪</span>` : '';

    let actions = '';
    if (context === 'equipped') {
      actions = `
        <button class="mini-btn" data-action="unequip" data-slot="${item.slot}">卸下</button>
        <button class="mini-btn synth ${isSynthSource ? 'active' : ''}" data-action="select-synth" data-id="${item.id}">
          ${isSynthSource ? '取消合成' : '作為主裝合成'}
        </button>
      `;
    } else {
      if (canBeFodder) {
        actions = `
          <button class="mini-btn synth-confirm" data-action="confirm-synth" data-id="${item.id}">
            ✨ 消耗此裝合成 (+2%)
          </button>
        `;
      } else {
        const expVal = DATA.getDecomposeExp(item);
        actions = `
          <button class="mini-btn equip" data-action="equip" data-id="${item.id}">裝備</button>
          <button class="mini-btn synth ${isSynthSource ? 'active' : ''}" data-action="select-synth" data-id="${item.id}">
            ${isSynthSource ? '取消合成' : '合成 +2%'}
          </button>
          ${
            item.locked
              ? `<button class="mini-btn disabled" disabled title="父母遺物無法刪除或分解">不可分解</button>`
              : `<button class="mini-btn danger" data-action="decompose" data-id="${item.id}">分解 +${expVal}經驗</button>`
          }
        `;
      }
    }

    return `
      <div class="gear-card rarity-${item.rarity} ${isSynthSource ? 'synth-selected' : ''} ${canBeFodder ? 'synth-fodder-ready' : ''}">
        <div class="gear-card-top">
          <span class="gear-icon">${slot.icon}</span>
          <div class="gear-meta">
            <div class="gear-name" style="color:${r.color}">
              ${item.name} ${synthBadge} ${relicBadge}
            </div>
            <div class="gear-sub">【${r.name}】${slot.name} · <strong>${slot.statLabel} +${item.bonus}%</strong></div>
          </div>
        </div>
        ${item.isRelic ? `<div class="gear-desc">${item.desc}</div>` : ''}
        ${item.slot === 'weapon' && item.rarity === 'mythic' && !item.isTrident ? `<div class="gear-desc" style="color:#ff8f8f;">⚡ 神話劍技：每次揮劍必斬出赤金劍氣貫穿敵人 ｜ ✨ 背後浮現護道小金人（純特效）</div>` : ''}
        ${item.slot === 'weapon' && item.rarity === 'legendary' ? `<div class="gear-desc" style="color:#ffe27a;">✨ 傳說外觀：裝備後背後浮現【護道小金人】（純特效）</div>` : ''}
        <div class="gear-actions">${actions}</div>
      </div>
    `;
  }

  function renderBagModal() {
    const eqWrap = document.getElementById('equipped-slots');
    eqWrap.innerHTML = DATA.SLOT_KEYS.map((slotKey) => {
      const slot = DATA.EQUIP_SLOTS[slotKey];
      const item = state.equipped[slotKey];
      if (!item) {
        return `
          <div class="gear-card empty-slot">
            <div class="gear-card-top">
              <span class="gear-icon">${slot.icon}</span>
              <div class="gear-meta">
                <div class="gear-name muted">未裝備${slot.name}</div>
                <div class="gear-sub">加成項目：${slot.statLabel}</div>
              </div>
            </div>
          </div>
        `;
      }
      return createGearCardHTML(item, 'equipped');
    }).join('');

    const banner = document.getElementById('synth-banner');
    const sourceRef = synthSourceId ? findItemAnywhere(synthSourceId) : null;
    if (sourceRef) {
      const r = DATA.RARITIES[sourceRef.item.rarity];
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <span>✨ 合成模式：主裝備為 <strong style="color:${r.color}">【${r.name}】${sourceRef.item.name} (+${sourceRef.item.bonus}%)</strong> — 請選擇另一件<strong>同品階（${r.name}）</strong>未鎖定裝備消耗，使其加成 <strong>+2%</strong>！</span>
        <button class="mini-btn" id="btn-cancel-synth">取消</button>
      `;
      document.getElementById('btn-cancel-synth').onclick = () => {
        synthSourceId = null;
        renderBagModal();
      };
    } else {
      banner.classList.add('hidden');
    }

    const listWrap = document.getElementById('bag-list');
    const filtered = state.inventory
      .filter((i) => bagFilterSlot === 'all' || i.slot === bagFilterSlot)
      .slice()
      .sort((a, b) => DATA.RARITIES[b.rarity].tier - DATA.RARITIES[a.rarity].tier || b.bonus - a.bonus);

    if (filtered.length === 0) {
      listWrap.innerHTML = `<div class="bag-empty">行囊空空如也——去擊敗「幫派小弟」或挑戰「刀疤劉」奪取裝備吧！</div>`;
    } else {
      listWrap.innerHTML = filtered.map((item) => createGearCardHTML(item, 'bag')).join('');
    }
  }

  function clearHeldInputs() {
    Object.keys(keys).forEach((k) => {
      keys[k] = false;
    });
    camCtrl.isDragging = false;
    cancelGoldBlockCharge();
    stopWaterBeam();
  }

  let activeRegionMapTab = 'qingshi';

  const regionMapImages = {
    qingshi: new Image(),
    qingyun: new Image()
  };
  regionMapImages.qingshi.src = 'assets/maps/region1_qingshi_map.jpg?v=20261216j';
  regionMapImages.qingyun.src = 'assets/maps/region2_qingyun_map.jpg?v=20261216j';
  Object.values(regionMapImages).forEach((img) => {
    img.onload = () => {
      if (activeModal === 'region-map') renderRegionMapModal();
    };
  });

  // 區域劃分：抵達青雲篇前 (z >= -866) 全部屬於【第一域：青石荒野～百毒地宮】；踏上青雲山路起 (z < -866) 屬於【第二域：青雲篇・煙雨大河】
  function getCurrentRegionKey() {
    return player.pos.z < -866 ? 'qingyun' : 'qingshi';
  }

  function renderRegionMapModal(forcedRegion) {
    const curRegion = getCurrentRegionKey();
    if (forcedRegion) {
      activeRegionMapTab = forcedRegion;
    }
    const region = activeRegionMapTab;

    document.querySelectorAll('#region-map-tabs [data-region-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.regionTab === region);
    });
    const pill = document.getElementById('region-current-pill');
    if (pill) {
      pill.textContent = curRegion === 'qingyun'
        ? `📍 目前位於：第二域・${getCurrentLocationName()}`
        : `📍 目前位於：第一域・${getCurrentLocationName()}`;
    }
    const titleEl = document.getElementById('region-map-title');
    const descEl = document.getElementById('region-desc');
    const listEl = document.getElementById('region-landmarks-list');
    const canvas = document.getElementById('region-map-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // 1. 繪製古風仙俠手繪水墨輿圖底圖（若圖片尚未載入則先顯示暖宣紙古卷底色）
    const mapImg = regionMapImages[region];
    if (mapImg && mapImg.complete && mapImg.naturalWidth > 0) {
      ctx.drawImage(mapImg, 0, 0, W, H);
      // 柔和微暗宣紙邊角暈染，讓前景地標牌與玩家游標更清晰突出
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.34, W * 0.5, H * 0.5, W * 0.72);
      vig.addColorStop(0, 'rgba(20, 14, 8, 0)');
      vig.addColorStop(1, 'rgba(22, 14, 7, 0.28)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    } else {
      const parch = ctx.createLinearGradient(0, 0, 0, H);
      parch.addColorStop(0, '#dfd0b0');
      parch.addColorStop(0.5, '#d5c29b');
      parch.addColorStop(1, '#c8b287');
      ctx.fillStyle = parch;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(65, 45, 25, 0.75)';
      ctx.font = '700 15px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('正在展開山河輿圖……', W / 2, H / 2);
    }

    // 2. 左上角朱砂古印印章（「青石輿圖」／「青雲輿圖」）
    const drawSeal = (text) => {
      const sx = 24, sy = 24, sw = 28, sh = 74;
      ctx.save();
      ctx.fillStyle = 'rgba(168, 34, 28, 0.86)';
      ctx.strokeStyle = 'rgba(248, 224, 178, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff3dc';
      ctx.font = '700 13px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < text.length; i++) {
        ctx.fillText(text[i], sx + sw / 2, sy + 13 + i * 16);
      }
      ctx.restore();
    };
    drawSeal(region === 'qingyun' ? '青雲輿圖' : '青石輿圖');

    // 3. 右下角古風羅盤方位徽記
    const drawCompass = () => {
      const cx = W - 40, cy = H - 40, r = 20;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(26, 19, 12, 0.72)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 194, 114, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // 指北針
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx + 4, cy + 2);
      ctx.lineTo(cx, cy - 1);
      ctx.lineTo(cx - 4, cy + 2);
      ctx.closePath();
      ctx.fillStyle = '#e8524a';
      ctx.fill();
      ctx.fillStyle = '#fce7b2';
      ctx.font = '700 10px "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('北', cx, cy - r - 7);
      ctx.restore();
    };
    drawCompass();

    // 4. 古風墨底金框地標牌繪製器（完美融合手繪輿圖且文字極清晰）
    const drawScrollPin = (nx, ny, color, radius, label, sub = '', side = 'left') => {
      const px = nx * W;
      const py = ny * H;

      ctx.save();
      // 外圈柔光與玉石標點
      ctx.beginPath();
      ctx.arc(px, py, radius + 4.5, 0, Math.PI * 2);
      ctx.fillStyle = color.replace('1)', '0.26)');
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff5dc';
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // 計算文字牌寬高並自動防超出畫布邊界
      ctx.font = '700 11.5px "Noto Serif TC", "Noto Sans TC", serif';
      const titleW = ctx.measureText(label).width;
      ctx.font = '600 9.5px "Noto Sans TC", sans-serif';
      const subW = sub ? ctx.measureText(sub).width : 0;
      const boxW = Math.max(titleW, subW) + 14;
      const boxH = sub ? 30 : 20;

      let bx, by;
      if (side === 'right') {
        bx = px + radius + 7;
        by = py - boxH / 2;
      } else if (side === 'left') {
        bx = px - radius - 7 - boxW;
        by = py - boxH / 2;
      } else if (side === 'top') {
        bx = px - boxW / 2;
        by = py - radius - 6 - boxH;
      } else {
        bx = px - boxW / 2;
        by = py + radius + 6;
      }
      bx = Math.max(10, Math.min(W - boxW - 10, bx));
      by = Math.max(10, Math.min(H - boxH - 10, by));

      ctx.fillStyle = 'rgba(22, 16, 11, 0.80)';
      ctx.strokeStyle = 'rgba(232, 194, 114, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 5);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 11.5px "Noto Serif TC", "Noto Sans TC", serif';
      ctx.fillStyle = '#fff3d6';
      ctx.fillText(label, bx + boxW / 2, sub ? by + 10 : by + boxH / 2 + 0.5);
      if (sub) {
        ctx.font = '600 9.5px "Noto Sans TC", sans-serif';
        ctx.fillStyle = '#d7c6a5';
        ctx.fillText(sub, bx + boxW / 2, by + 22);
      }
      ctx.restore();
    };

    // 5. 玩家即時位置金光箭頭游標（分段貼合手繪地圖上的真實地標路線！）
    const interpAnchors = (val, anchors) => {
      // anchors 依世界 z 由大到小排序（南 -> 北）
      if (val >= anchors[0].z) return { nx: anchors[0].nx, ny: anchors[0].ny };
      const last = anchors[anchors.length - 1];
      if (val <= last.z) return { nx: last.nx, ny: last.ny };
      for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i];
        const b = anchors[i + 1];
        if (val <= a.z && val >= b.z) {
          const t = (a.z - val) / Math.max(0.001, a.z - b.z);
          return {
            nx: a.nx + (b.nx - a.nx) * t,
            ny: a.ny + (b.ny - a.ny) * t
          };
        }
      }
      return { nx: 0.5, ny: 0.5 };
    };

    const drawPlayerMarker = (nx, ny) => {
      const px = Math.max(18, Math.min(W - 18, nx * W));
      const py = Math.max(18, Math.min(H - 18, ny * H));
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 214, 72, 0.34)';
      ctx.fill();
      ctx.strokeStyle = '#fff2a6';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-player.rotY + Math.PI);
      ctx.fillStyle = '#ffe052';
      ctx.strokeStyle = '#3b2404';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7, 7);
      ctx.lineTo(0, 4);
      ctx.lineTo(-7, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(26, 18, 8, 0.88)';
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px - 14, py + 14, 28, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 10.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffec8b';
      ctx.fillText('你', px, py + 22.5);
      ctx.restore();
    };

    if (region === 'qingshi') {
      if (titleEl) titleEl.textContent = '🗺️ 第一域：青石荒野・邊境暗域（青雲篇前全圖）';
      if (descEl) {
        descEl.innerHTML = '涵蓋自<strong>青石鎮廢墟</strong>出發，一路北上突破<strong>荒山古廟大殿</strong>、<strong>亂葬崗</strong>、<strong>黑風山頂（含西側血狼秘徑與血狼神洞府）</strong>、<strong>邊境大市集</strong>，直至打穿地板深入<strong>地下黑市・百毒門內殿</strong>的完整區域。';
      }

      drawScrollPin(0.66, 0.885, 'rgba(242, 200, 96, 1)', 5.5, '青石鎮廢墟', '測靈廣場·起點', 'left');
      drawScrollPin(0.615, 0.715, boss && boss.alive ? 'rgba(255, 76, 82, 1)' : 'rgba(92, 224, 148, 1)', 6, '荒山古廟大殿', 'Boss·刀疤劉', 'left');
      drawScrollPin(0.79, 0.625, corpseDaoist && corpseDaoist.alive ? 'rgba(118, 240, 130, 1)' : 'rgba(92, 224, 148, 1)', 6, '村口・亂葬崗', 'Boss·腐屍道人', 'bottom');
      drawScrollPin(0.645, 0.47, bloodWolfKing && bloodWolfKing.alive ? 'rgba(255, 62, 85, 1)' : 'rgba(92, 224, 148, 1)', 6.5, '黑風山頂', 'Boss·血狼王', 'right');
      drawScrollPin(0.19, 0.435, bloodWolfGod && bloodWolfGod.alive ? 'rgba(255, 36, 72, 1)' : 'rgba(92, 224, 148, 1)', 6.5, '血狼神洞府', '隱藏妖神·血狼神', 'bottom');
      drawScrollPin(0.665, 0.295, thousandFaces && thousandFaces.alive ? 'rgba(255, 178, 72, 1)' : 'rgba(92, 224, 148, 1)', 6, '邊境大市集', 'Boss·千面鬼', 'left');
      drawScrollPin(0.835, 0.365, 'rgba(118, 240, 255, 1)', 5, '💎 護盾商鋪', '', 'bottom');
      drawScrollPin(0.76, 0.125, poisonWidow && poisonWidow.alive ? 'rgba(194, 94, 255, 1)' : 'rgba(92, 224, 148, 1)', 6.5, '百毒門內殿', 'Boss·毒寡婦', 'left');
      drawScrollPin(0.76, 0.045, state.ugCeilingBroken ? 'rgba(82, 247, 184, 1)' : 'rgba(180, 188, 204, 1)', 5, '↑ 通往第二域：青雲篇', state.ugCeilingBroken ? '登天秘道已開啟' : '擊敗毒寡婦破頂開啟', 'left');

      if (curRegion === 'qingshi') {
        const anchors1 = [
          { z: 95, nx: 0.66, ny: 0.90 },
          { z: -96, nx: 0.615, ny: 0.715 },
          { z: -214, nx: 0.76, ny: 0.62 },
          { z: -380, nx: 0.645, ny: 0.47 },
          { z: -528, nx: 0.665, ny: 0.295 },
          { z: -772, nx: 0.76, ny: 0.125 },
          { z: -855, nx: 0.76, ny: 0.05 }
        ];
        let posMap;
        if (player.pos.z <= -330 && player.pos.z >= -440 && player.pos.x < -30) {
          // 位於西側血狼秘徑／血狼神洞府：沿石橋精準映射至左側血紅洞窟！
          const frac = Math.min(1, Math.max(0, (-30 - player.pos.x) / 186));
          posMap = {
            nx: 0.645 * (1 - frac) + 0.19 * frac,
            ny: 0.47 * (1 - frac) + 0.435 * frac
          };
        } else {
          posMap = interpAnchors(player.pos.z, anchors1);
          posMap.nx += Math.max(-0.14, Math.min(0.16, player.pos.x * 0.0022));
        }
        drawPlayerMarker(posMap.nx, posMap.ny);
      }

      if (listEl) {
        const items = [
          { name: '🏚️ 青石鎮廢墟＆測靈廣場', tag: '起點', cls: 'info', sub: '幫派小弟盤踞，破敗故鄉出發之地。' },
          { name: '⛩️ 荒山古廟大殿・刀疤劉', tag: boss && boss.alive ? '👹 存活' : '✅ 已破', cls: boss && boss.alive ? 'alive' : 'done', sub: `HP 1200｜後牆通道：${state.rearWallBroken ? '🔓 已轟穿' : '🔒 待破開'}` },
          { name: '🪦 村口・亂葬崗・腐屍道人', tag: corpseDaoist && corpseDaoist.alive ? '👹 存活' : '✅ 已破', cls: corpseDaoist && corpseDaoist.alive ? 'alive' : 'done', sub: 'HP 3000｜解鎖萬金飛刺大成(25塊)＆召喚殭屍' },
          { name: '🐺 黑風林山頂・血狼王', tag: bloodWolfKing && bloodWolfKing.alive ? '👹 存活' : '✅ 已破', cls: bloodWolfKing && bloodWolfKing.alive ? 'alive' : 'done', sub: 'HP 6000｜解鎖【金・鐵陣】' },
          { name: '🩸 隱藏洞府・血狼神', tag: bloodWolfGod && bloodWolfGod.alive ? '👹 隱藏妖神' : '✅ 已斬', cls: bloodWolfGod && bloodWolfGod.alive ? 'alive' : 'done', sub: '位於黑風山頂正西 133m 血狼秘徑盡頭｜HP 15000｜獲狼變身＆血氣斬' },
          { name: '🏮 邊境大市集・千面鬼＆天寶道商', tag: thousandFaces && thousandFaces.alive ? '👹 存活' : '✅ 已破', cls: thousandFaces && thousandFaces.alive ? 'alive' : 'done', sub: `HP 11000｜按 O 買渡劫護盾｜市集地板：${state.marketFloorBroken ? '🔓 已打穿' : '🔒 待破開'}` },
          { name: '☠️ 地下黑市・百毒門內殿・毒寡婦', tag: poisonWidow && poisonWidow.alive ? '👹 區域守關' : '✅ 已破', cls: poisonWidow && poisonWidow.alive ? 'alive' : 'done', sub: `HP 13500｜破頂通道：${state.ugCeilingBroken ? '🔓 已打穿通往青雲篇' : '🔒 擊敗毒寡婦開啟'}` }
        ];
        listEl.innerHTML = items.map((it) => `
          <div class="region-lm-row">
            <div class="region-lm-head">
              <span class="region-lm-name">${it.name}</span>
              <span class="region-lm-tag ${it.cls}">${it.tag}</span>
            </div>
            <div class="region-lm-sub">${it.sub}</div>
          </div>
        `).join('');
      }
    } else {
      if (titleEl) titleEl.textContent = '🌊 第二域：青雲篇・煙雨江湖與浩瀚大河';
      if (descEl) {
        descEl.innerHTML = '打穿百毒地宮天花板後踏入的全新篇章：攀登<strong>青雲古鐘山頂</strong>，下山進入<strong>青雲水鄉與漕幫大碼頭</strong>，再由<strong>大河河岸</strong>施展輕功水上飄（按 H）橫渡<strong>浩瀚大河水域</strong>挑戰千年巨鼋！';
      }

      drawScrollPin(0.50, 0.935, 'rgba(82, 247, 184, 1)', 5, '↓ 來自第一域：百毒地宮破頂', '', 'top');
      drawScrollPin(0.50, 0.695, 'rgba(255, 224, 110, 1)', 6.5, '🔔 青雲古鐘山頂', state.bellStrikeCount > 0 ? `已敲響 ${state.bellStrikeCount} 次` : '揮劍或點鈕敲鐘', 'right');
      drawScrollPin(0.46, 0.565, 'rgba(107, 255, 219, 1)', 5.5, '青雲水鄉古城', '水鬼盤踞', 'left');
      if ((state.zhaoWujiDefeated || 0) > 0 || Boolean(state.zhaoShacklesBroken) || (state.arrayElderDefeated || 0) > 0) {
        drawScrollPin(0.84, 0.565, (state.arrayElderDefeated || 0) > 0 ? 'rgba(92, 224, 148, 1)' : 'rgba(255, 224, 72, 1)', 7, '🟢 水鄉綠門・陣法老者', (state.arrayElderDefeated || 0) > 0 ? '✅ 護宗大陣已破' : '⭐ 目標！打敗後開青雲內門', 'bottom');
      }
      drawScrollPin(0.56, 0.455, ironPalmBoss && ironPalmBoss.alive ? 'rgba(255, 196, 56, 1)' : 'rgba(92, 224, 148, 1)', 6.5, '漕幫總舵大碼頭', 'Boss·鐵掌翻江', 'right');
      drawScrollPin(0.535, 0.365, 'rgba(128, 242, 180, 1)', 5.5, '大河河岸・古渡口', '按 H 輕功水上飄', 'left');
      drawScrollPin(0.50, 0.255, giantTurtleBoss && giantTurtleBoss.alive ? 'rgba(56, 232, 255, 1)' : 'rgba(92, 224, 148, 1)', 7, '浩瀚大河・河底巨鼋', '野外 Boss (HP 30000)', 'right');
      drawScrollPin(0.50, 0.11, state.waterElementUnlocked ? 'rgba(110, 255, 185, 1)' : 'rgba(176, 128, 255, 1)', 6, '🌀 水下遺跡漩渦', state.waterElementUnlocked ? '已獲水行神通' : '擊敗巨鼋後可潛入', 'right');

      if (curRegion === 'qingyun') {
        const anchors2 = [
          { z: -866, nx: 0.50, ny: 0.935 },
          { z: -990, nx: 0.50, ny: 0.695 },
          { z: -1120, nx: 0.48, ny: 0.565 },
          { z: -1212, nx: 0.55, ny: 0.455 },
          { z: -1292, nx: 0.535, ny: 0.365 },
          { z: -1502, nx: 0.50, ny: 0.255 },
          { z: -1580, nx: 0.50, ny: 0.11 }
        ];
        const posMap = interpAnchors(player.pos.z, anchors2);
        posMap.nx += Math.max(-0.34, Math.min(0.34, player.pos.x * 0.0034));
        drawPlayerMarker(posMap.nx, posMap.ny);
      }

          if (listEl) {
        const items = [
          { name: '🐺 青雲山路', tag: '野怪區', cls: 'info', sub: '500 血 / 100 傷青雲妖狼盤踞山道。' },
          { name: '🔔 青雲古鐘山頂', tag: state.bellStrikeCount > 0 ? `已敲 ${state.bellStrikeCount} 次` : '可互動', cls: state.bellStrikeCount > 0 ? 'done' : 'info', sub: '山頂古老巨鐘，揮劍或點擊按鈕即可敲響（日後將有大用）。' },
          { name: '🏮 青雲水鄉・運河古城', tag: '水鬼區', cls: 'info', sub: '600 血水鬼盤踞，會於地面製造緩速水攤。' },
          { name: '🟢 水鄉綠門・護宗陣道古師（陣法老者）', tag: (state.arrayElderDefeated || 0) > 0 ? '✅ 已破陣' : ((state.zhaoWujiDefeated || 0) > 0 ? '⭐ 必打目標' : '👹 陣法 Boss'), cls: (state.arrayElderDefeated || 0) > 0 ? 'done' : 'alive', sub: '位於青雲水鄉東側水鬼旁綠門｜HP 100（限縮陣單次最多20傷）｜火星陣、雷劫陣、7000血分身、地刺陣、盤古一斧｜擊敗後開啟青雲宗內門！' },
          { name: '🖐️ 漕幫大碼頭・鐵掌翻江', tag: ironPalmBoss && ironPalmBoss.alive ? '👹 存活' : '✅ 已破', cls: ironPalmBoss && ironPalmBoss.alive ? 'alive' : 'done', sub: 'HP 20000｜破十一鎖、大金塊大成 9 倍、獲翻江鎮雲劍＆如來佛掌。' },
          { name: '🏞️ 大河河岸・古渡口', tag: '輕功渡河', cls: 'info', sub: '踏入大河前須按 [H] 開啟輕功水上飄，能量歸零將直接溺死！' },
          { name: '🐢 浩瀚大河・河底巨鼋', tag: giantTurtleBoss && giantTurtleBoss.alive ? '👹 野外 Boss' : '✅ 已破', cls: giantTurtleBoss && giantTurtleBoss.alive ? 'alive' : 'done', sub: 'HP 30000（周圍伴生 1500 血回血小烏龜）｜獲水行神通、大水刃＆水線。' },
          { name: '🌀 水下龍宮遺跡・水人王', tag: (state.waterKingDefeated || 0) > 0 ? '✅ 已破' : '🔱 小 Boss', cls: (state.waterKingDefeated || 0) > 0 ? 'done' : 'alive', sub: '2000 血水人＆5000 血水人王｜獲傳奇迴旋三叉戟，開啟青雲宗通道。' },
          { name: '⚔️ 青雲宗城牆・外門長老趙無極', tag: zhaoWujiBoss && zhaoWujiBoss.alive ? '👹 長老 Boss' : '✅ 已破', cls: zhaoWujiBoss && zhaoWujiBoss.alive ? 'alive' : 'done', sub: 'HP 40000｜劍御紅眼絕斬、天降大劍、50% 御劍、每扣 10% 飲酒回血、萬劍歸宗 81 劍！' },
          { name: '🗡️ 青雲宗秘境・萬古劍冢（無名殘魂）', tag: namelessSoulBoss && namelessSoulBoss.alive ? '✨ 隱藏 Boss' : '✅ 已承劍訣', cls: namelessSoulBoss && namelessSoulBoss.alive ? 'alive' : 'done', sub: '外門西側禁地小徑｜HP 60000 非必打｜掉【一劍開天】（10倍傷・冷卻30s）！' }
        ];
        listEl.innerHTML = items.map((it) => `
          <div class="region-lm-row">
            <div class="region-lm-head">
              <span class="region-lm-name">${it.name}</span>
              <span class="region-lm-tag ${it.cls}">${it.tag}</span>
            </div>
            <div class="region-lm-sub">${it.sub}</div>
          </div>
        `).join('');
      }
    }
  }

  function openModal(name) {
    closeModals();
    clearHeldInputs();
    activeModal = name;
    AUDIO.uiClick();
    if (name === 'cultivation') {
      renderCultivationModal();
      document.getElementById('modal-cultivation').classList.remove('hidden');
    } else if (name === 'bag') {
      synthSourceId = null;
      renderBagModal();
      document.getElementById('modal-bag').classList.remove('hidden');
    } else if (name === 'abilities') {
      renderAbilitiesModal();
      document.getElementById('modal-abilities').classList.remove('hidden');
    } else if (name === 'market-shop') {
      renderMarketShopModal();
      document.getElementById('modal-market-shop').classList.remove('hidden');
    } else if (name === 'region-map') {
      renderRegionMapModal(getCurrentRegionKey());
      document.getElementById('modal-region-map').classList.remove('hidden');
    } else if (name === 'save') {
      renderSaveModal();
      document.getElementById('modal-save').classList.remove('hidden');
    } else if (name === 'author') {
      if (!authorUnlocked) {
        activeModal = 'author-auth';
        const errEl = document.getElementById('auth-pass-error');
        const inpEl = document.getElementById('auth-pass-input');
        if (errEl) errEl.textContent = '';
        if (inpEl) inpEl.value = '';
        document.getElementById('modal-author-auth').classList.remove('hidden');
        setTimeout(() => inpEl && inpEl.focus(), 30);
        return;
      }
      renderAuthorModal();
      document.getElementById('modal-author').classList.remove('hidden');
    }
  }

  function submitAuthorPasscode() {
    const inpEl = document.getElementById('auth-pass-input');
    const errEl = document.getElementById('auth-pass-error');
    const val = (inpEl ? inpEl.value : '').trim();
    if (val === AUTHOR_PASSCODE) {
      authorUnlocked = true;
      AUDIO.synth();
      openModal('author');
      showToast('🔓 作者權限已解鎖！', 'gold');
    } else {
      AUDIO.playerHurt();
      if (errEl) errEl.textContent = '密碼錯誤，無法開啟作者面板。';
      if (inpEl) {
        inpEl.value = '';
        inpEl.focus();
      }
    }
  }

  function closeModals() {
    closeSavePasswordDialog();
    activeModal = null;
    synthSourceId = null;
    ['modal-cultivation', 'modal-bag', 'modal-abilities', 'modal-market-shop', 'modal-region-map', 'modal-relic', 'modal-boss-rewards', 'modal-save', 'modal-author', 'modal-author-auth'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
  }

  // --------------------------------------------------------------------------
  // 作者面板（直接修改玩家數值、無敵／無限能量、自訂生成與即時改裝裝備）
  // --------------------------------------------------------------------------
  function isAbilityMastered(abId) {
    if (abId === 'sword_flight') return (state.swordFlightUses || 0) >= 80;
    if (abId === 'metal_spikes') return Boolean(state.metalAbilityMastered);
    if (abId === 'summon_zombie') return (state.zombieSummonUses || 0) >= DATA.PLAYER_BASE.skillZombieMasterUses;
    if (abId === 'metal_iron_prison') return Boolean(state.ironPrisonMastered);
    if (abId === 'giant_gold_block') return Boolean(state.goldBlockMastered);
    if (abId === 'blood_qi_slash') return (state.bloodQiSlashUses || 0) >= DATA.PLAYER_BASE.skillBloodQiSlashMasterUses;
    return false;
  }

  function hasMasteryTier(abId) {
    return ['sword_flight', 'metal_spikes', 'summon_zombie', 'metal_iron_prison', 'giant_gold_block', 'blood_qi_slash'].includes(abId);
  }

  function grantSingleAbility(abId, master = false, silent = false) {
    const ab = DATA.ABILITIES[abId];
    if (!ab) return;
    if (abId === 'sword_flight') {
      state.swordFlightUnlocked = true;
      if (master) state.swordFlightUses = Math.max(state.swordFlightUses || 0, 80);
    } else if (abId === 'metal_spikes') {
      state.metalAbilityUnlocked = true;
      if (master) state.metalAbilityMastered = true;
    } else if (abId === 'summon_zombie') {
      state.zombieSummonUnlocked = true;
      while ((state.souls || 0) < 10) pushSoulFromEnemy(DATA.ENEMIES.gang_thug);
      if (master) state.zombieSummonUses = Math.max(state.zombieSummonUses || 0, DATA.PLAYER_BASE.skillZombieMasterUses);
    } else if (abId === 'metal_iron_prison') {
      state.ironPrisonUnlocked = true;
      if (master) state.ironPrisonMastered = true;
    } else if (abId === 'black_poison_powder') {
      state.blackPoisonUnlocked = true;
    } else if (abId === 'giant_gold_block') {
      state.goldBlockUnlocked = true;
      if (master) state.goldBlockMastered = true;
    } else if (abId === 'buddha_palm') {
      state.buddhaPalmUnlocked = true;
    } else if (abId === 'wolf_transform') {
      state.wolfTransformUnlocked = true;
    } else if (abId === 'blood_qi_slash') {
      state.bloodQiSlashUnlocked = true;
      if (master) state.bloodQiSlashUses = Math.max(state.bloodQiSlashUses || 0, DATA.PLAYER_BASE.skillBloodQiSlashMasterUses);
    } else if (abId === 'giant_water_blade') {
      state.giantWaterBladeUnlocked = true;
      state.waterElementUnlocked = true;
    } else if (abId === 'one_sword_opens_heaven') {
      state.oneSwordOpensHeavenUnlocked = true;
    } else if (abId === 'water_beam') {
      state.waterBeamUnlocked = true;
      state.waterElementUnlocked = true;
      if (master) state.waterBeamMastered = true;
    }
    unlockAbility(abId, true);
    if (!silent) {
      AUDIO.levelUp();
      markUnsaved();
      updateHUD();
      renderAuthorModal();
      showToast(`✨ 已${master ? '升至大成並' : '單獨'}獲得能力【${ab.icon} ${ab.name}】！（按 K 可調整 1~5 戰場槽位）`, 'gold');
    }
  }

  function updateAuthorRealmPreview() {
    const majEl = document.getElementById('auth-realm-major');
    const layEl = document.getElementById('auth-realm-layer');
    const subEl = document.getElementById('auth-realm-sub');
    const prevEl = document.getElementById('auth-realm-preview');
    if (!majEl || !layEl || !subEl || !prevEl) return;
    const maj = parseInt(majEl.value, 10) || 0;
    const lay = parseInt(layEl.value, 10) || 1;
    const sub = parseInt(subEl.value, 10) || 0;
    const lv = Math.max(1, Math.min(DATA.MAX_LEVEL, maj * DATA.LEVELS_PER_REALM + (lay - 1) * DATA.SUB_STAGES.length + sub + 1));
    const isBottle = DATA.isMajorRealmBottleneck(lv);
    prevEl.textContent = `預覽：${DATA.getRealmName(lv)}（Lv.${lv} / ${DATA.MAX_LEVEL}）${isBottle ? ' · ⚡ 大境界渡劫瓶頸' : ''}`;
    return lv;
  }

  function renderAuthorModal() {
    const stats = getComputedStats();
    const ov = state.authorOverrides;
    document.getElementById('auth-level').value = state.level;
    document.getElementById('auth-exp').value = state.exp;
    document.getElementById('auth-xianqi').value = state.xianqi;
    document.getElementById('auth-base-atk').value = stats.rawAttack;
    document.getElementById('auth-base-hp').value = stats.rawHp;
    document.getElementById('auth-base-en').value = stats.rawEnergy;
    document.getElementById('auth-en-regen').value = stats.energyRegen;
    document.getElementById('auth-move-spd').value = ov.moveSpeed !== null ? ov.moveSpeed : DATA.PLAYER_BASE.moveSpeed;
    document.getElementById('auth-hp-regen').value = ov.hpRegen !== null ? ov.hpRegen : DATA.PLAYER_BASE.hpRegen;

    const godBtn = document.getElementById('btn-auth-god');
    const infBtn = document.getElementById('btn-auth-inf-en');
    if (godBtn) {
      godBtn.textContent = ov.godMode ? '🛡️ 無敵模式：開' : '🛡️ 無敵模式：關';
      godBtn.classList.toggle('active', !!ov.godMode);
    }
    if (infBtn) {
      infBtn.textContent = ov.infiniteEnergy ? '⚡ 無限能量：開' : '⚡ 無限能量：關';
      infBtn.classList.toggle('active', !!ov.infiniteEnergy);
    }

    const shackleStatusEl = document.getElementById('auth-shackle-status');
    if (shackleStatusEl) {
      const broken = stats.brokenShackles || 0;
      const tailNote = broken >= 11
        ? ' · 第 12 道起目前僅提供全屬性數值加成'
        : ' · 前 11 道達里程碑同步解鎖對應能力，第 12 道起純加全屬性數值';
      shackleStatusEl.textContent = `目前已破枷鎖：${broken} / 81 道（全屬性 +${broken * 20}%${tailNote}）`;
    }

    // 身上 4 件穿戴中裝備即時編輯列
    const eqEditWrap = document.getElementById('auth-equipped-editor');
    const rarityOptions = Object.values(DATA.RARITIES)
      .map((r) => `<option value="${r.key}">${r.name}</option>`)
      .join('');

    eqEditWrap.innerHTML = DATA.SLOT_KEYS.map((slotKey) => {
      const slot = DATA.EQUIP_SLOTS[slotKey];
      const item = state.equipped[slotKey];
      if (!item) {
        return `
          <div class="auth-eq-row empty">
            <span>${slot.icon} <strong>${slot.name}</strong>：未穿戴</span>
            <button class="mini-btn equip" data-auth-quick-equip="${slotKey}">生成神話並穿戴</button>
          </div>
        `;
      }
      const r = DATA.RARITIES[item.rarity];
      return `
        <div class="auth-eq-row">
          <span class="auth-eq-label" style="color:${r.color}">${slot.icon} ${item.name}</span>
          <div class="auth-eq-controls">
            <select class="auth-input small" data-auth-slot-rarity="${slotKey}">
              ${Object.values(DATA.RARITIES)
                .map((ro) => `<option value="${ro.key}" ${ro.key === item.rarity ? 'selected' : ''}>${ro.name}</option>`)
                .join('')}
            </select>
            <input type="number" class="auth-input num" data-auth-slot-bonus="${slotKey}" value="${item.bonus}" min="0" max="9999" />
            <span class="pct-unit">%</span>
            <button class="mini-btn synth" data-auth-apply-slot="${slotKey}">套用</button>
          </div>
        </div>
      `;
    }).join('');

    // 同步境界設定下拉選單（大境界 / 1~9重 / 6小階）
    const majSel = document.getElementById('auth-realm-major');
    const laySel = document.getElementById('auth-realm-layer');
    const subSel = document.getElementById('auth-realm-sub');
    if (majSel && laySel && subSel) {
      if (!majSel.options.length) {
        majSel.innerHTML = DATA.REALM_STAGES.map((name, idx) => `<option value="${idx}">${name}</option>`).join('');
      }
      if (!laySel.options.length) {
        laySel.innerHTML = Array.from({ length: 9 }, (_, i) => `<option value="${i + 1}">${i + 1}重</option>`).join('');
      }
      if (!subSel.options.length) {
        subSel.innerHTML = DATA.SUB_STAGES.map((name, idx) => `<option value="${idx}">${name}</option>`).join('');
      }
      const idx = Math.max(0, state.level - 1);
      const stageIdx = Math.min(DATA.REALM_STAGES.length - 1, Math.floor(idx / DATA.LEVELS_PER_REALM));
      const inStage = idx - stageIdx * DATA.LEVELS_PER_REALM;
      const layer = Math.min(9, Math.floor(inStage / DATA.SUB_STAGES.length) + 1);
      const subIdx = Math.min(DATA.SUB_STAGES.length - 1, inStage % DATA.SUB_STAGES.length);
      majSel.value = String(stageIdx);
      laySel.value = String(layer);
      subSel.value = String(subIdx);
      updateAuthorRealmPreview();
    }

    // 渲染單獨獲得能力列表
    const abGrid = document.getElementById('auth-abilities-grid');
    if (abGrid) {
      abGrid.innerHTML = Object.values(DATA.ABILITIES)
        .map((ab) => {
          const unlocked = state.unlockedAbilities.includes(ab.id);
          const mastered = unlocked && isAbilityMastered(ab.id);
          const canMaster = hasMasteryTier(ab.id);
          const badgeClass = mastered ? 'master' : unlocked ? 'done' : '';
          const badgeText = mastered ? '👑 已大成' : unlocked ? '✅ 已獲得' : '🔒 未獲得';
          return `
            <div class="auth-ab-card ${unlocked ? 'unlocked' : ''}">
              <div class="auth-ab-top">
                <div class="auth-ab-name">${ab.icon} ${ab.name} <span class="auth-ab-cat">· ${ab.category}</span></div>
                <span class="auth-ab-status ${badgeClass}">${badgeText}</span>
              </div>
              <div class="auth-ab-btns">
                <button class="mini-btn ${unlocked ? '' : 'equip'}" data-auth-grant-ab="${ab.id}">${unlocked ? '放入槽位 / 重給' : '✨ 單獨獲得'}</button>
                ${canMaster ? `<button class="mini-btn synth" data-auth-master-ab="${ab.id}">👑 升至大成</button>` : ''}
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  function applyAuthorStats() {
    const lv = Math.max(1, Math.min(DATA.MAX_LEVEL, parseInt(document.getElementById('auth-level').value, 10) || 1));
    const exp = Math.max(0, parseInt(document.getElementById('auth-exp').value, 10) || 0);
    const xianqi = Math.max(0, parseInt(document.getElementById('auth-xianqi').value, 10) || 0);
    const baseAttack = Math.max(1, parseFloat(document.getElementById('auth-base-atk').value) || 18);
    const baseHp = Math.max(10, parseFloat(document.getElementById('auth-base-hp').value) || 120);
    const baseEnergy = Math.max(10, parseFloat(document.getElementById('auth-base-en').value) || 100);
    const energyRegen = Math.max(0, parseFloat(document.getElementById('auth-en-regen').value) || 5);
    const moveSpeed = Math.max(2, parseFloat(document.getElementById('auth-move-spd').value) || 9.5);
    const hpRegen = Math.max(0, parseFloat(document.getElementById('auth-hp-regen').value) || 3);

    state.level = lv;
    state.exp = exp;
    state.xianqi = xianqi;
    state.authorOverrides.baseAttack = baseAttack;
    state.authorOverrides.baseHp = baseHp;
    state.authorOverrides.baseEnergy = baseEnergy;
    state.authorOverrides.energyRegen = energyRegen;
    state.authorOverrides.moveSpeed = moveSpeed;
    state.authorOverrides.hpRegen = hpRegen;

    const stats = getComputedStats();
    player.hp = stats.maxHp;
    player.energy = stats.maxEnergy;

    AUDIO.synth();
    markUnsaved();
    updateHUD();
    renderAuthorModal();
    showToast(`🛠️ 作者數值已套用！${DATA.getRealmName(state.level)} · 攻擊 ${stats.attack} · 氣血 ${stats.maxHp}`, 'gold');
  }

  function authorForgeEquipment(equipImmediately) {
    const slot = document.getElementById('auth-gear-slot').value;
    const rarity = document.getElementById('auth-gear-rarity').value;
    const customName = (document.getElementById('auth-gear-name').value || '').trim();
    const customBonus = parseInt(document.getElementById('auth-gear-bonus').value, 10);

    const item = DATA.rollEquipment(rarity, slot);
    if (customName) item.name = customName;
    if (!Number.isNaN(customBonus) && customBonus >= 0) {
      item.bonus = customBonus;
      item.desc = `作者神鑄【${DATA.RARITIES[rarity].name}】${DATA.EQUIP_SLOTS[slot].name}，${DATA.EQUIP_SLOTS[slot].statLabel} +${item.bonus}%。`;
    }

    if (equipImmediately) {
      const prev = state.equipped[slot];
      if (prev) state.inventory.push(prev);
      state.equipped[slot] = item;
      syncPlayerEquipmentVisuals();
      const stats = getComputedStats();
      player.hp = Math.min(player.hp, stats.maxHp);
      player.energy = Math.min(player.energy, stats.maxEnergy);
      showToast(`🛠️ 已神鑄並穿戴【${DATA.RARITIES[rarity].name}】${item.name}（+${item.bonus}%）`, 'gold');
    } else {
      state.inventory.push(item);
      showToast(`🛠️ 已生成至行囊：【${DATA.RARITIES[rarity].name}】${item.name}（+${item.bonus}%）`, 'loot');
    }

    AUDIO.loot(DATA.RARITIES[rarity].tier);
    markUnsaved();
    updateHUD();
    renderAuthorModal();
  }

  function openBossRewardsModal({
    kicker = '✦ 斬敵悟道・新能力覺醒 ✦',
    title = '擊敗 Boss 獲得新能力！',
    subtitle = '',
    rewards = [],
    footerHtml = ''
  }) {
    if (!rewards || !rewards.length) return;
    clearHeldInputs();
    closeModals();
    activeModal = 'boss-rewards';
    const kickerEl = document.getElementById('boss-reward-kicker');
    const titleEl = document.getElementById('boss-reward-title');
    const subEl = document.getElementById('boss-reward-sub');
    const listEl = document.getElementById('boss-reward-list');
    const footEl = document.getElementById('boss-reward-footer-drop');
    if (kickerEl) kickerEl.textContent = kicker;
    if (titleEl) titleEl.textContent = title;
    if (subEl) subEl.innerHTML = subtitle;
    if (listEl) {
      listEl.innerHTML = rewards.map((rw) => {
        let slotBadge = '';
        if (rw.abilityId) {
          const sIdx = state.abilitySlots.indexOf(rw.abilityId);
          slotBadge = sIdx !== -1
            ? `<span class="boss-reward-slot">✅ 已裝備於槽位 ${sIdx + 1}</span>`
            : `<span class="boss-reward-slot">🎒 已收入能力背包（按 K 裝備）</span>`;
        }
        const cls = rw.isUpgrade ? ' upgrade' : '';
        return `
          <div class="boss-reward-card${cls}">
            <div class="boss-reward-icon">${rw.icon || '✨'}</div>
            <div class="boss-reward-info">
              <div class="boss-reward-head">
                <span class="boss-reward-name">${rw.name}</span>
                <span class="boss-reward-badge${cls}">${rw.badge || '✨ 新獲得能力'}</span>
                ${slotBadge}
              </div>
              <p class="boss-reward-desc">${rw.desc}</p>
            </div>
          </div>
        `;
      }).join('');
    }
    if (footEl) {
      footEl.innerHTML = footerHtml || '';
      footEl.classList.toggle('hidden', !footerHtml);
    }
    const modal = document.getElementById('modal-boss-rewards');
    if (modal) modal.classList.remove('hidden');
  }

  function openRelicVictoryModal(relic, bossDrop, unlockedSwordFlight = false, justBrokeFirstShackle = false) {
    clearHeldInputs();
    activeModal = 'relic';
    const rDrop = DATA.RARITIES[bossDrop.rarity];
    const slotDrop = DATA.EQUIP_SLOTS[bossDrop.slot];
    document.getElementById('relic-drop-summary').innerHTML = `
      ${
        justBrokeFirstShackle
          ? `<div class="relic-shackle-box">
               <div class="relic-tag">⛓️ 第一道枷鎖・轟然碎裂！</div>
               <div class="relic-martial-name">全屬性永久 +20% · 覺醒【初開・金】</div>
               <p class="relic-lore">恐怖金色能量直衝雲霄！按 <strong>4 / R</strong> 可在周身召喚 <strong>12 顆小金塊刺</strong>射向敵人（總傷害 <strong>120</strong>、消耗 <strong>60</strong> 能量）！</p>
             </div>`
          : ''
      }
      <div class="relic-item-box">
        <div class="relic-tag">父母唯一遺物 · 無法刪除 · 日後可變強</div>
        <div class="relic-name">📿 ${relic.name}（史詩飾品）</div>
        <div class="relic-stat">能量上限 <strong>+${relic.bonus}%</strong></div>
        <p class="relic-lore">${relic.desc}</p>
      </div>
      ${
        unlockedSwordFlight
          ? `<div class="relic-martial-box">
               <div class="relic-tag">⚔️ 奪得武功秘籍 · 已習得！</div>
               <div class="relic-martial-name">《御劍術》</div>
               <p class="relic-lore">按 <strong>F</strong> 即可翻身召喚飛劍踩踏御空（Space 上升 · C 下降）！<br />熟練度耗氣：<strong>初開 5/秒 → 熟練 3/秒 → 精熟 2/秒 → 大成 1/秒</strong></p>
             </div>`
          : ''
      }
      <div class="relic-bonus-drop">
        同時刀疤劉掉落了戰利品：<strong style="color:${rDrop.color}">【${rDrop.name}】${bossDrop.name}（${slotDrop.statLabel} +${bossDrop.bonus}%）</strong>，請於地面拾取！<br />
        🧱 <strong>大殿後牆已被你一拳轟穿</strong>，穿過北側破口即可進入新地圖【荒村村口・亂葬崗】！
      </div>
    `;
    document.getElementById('modal-relic').classList.remove('hidden');
  }

  function bindEvents() {
    window.addEventListener('resize', () => {
      if (!renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      overlayCanvas.width = window.innerWidth;
      overlayCanvas.height = window.innerHeight;
    });

    window.addEventListener('keydown', (e) => {
      const isTyping = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA');
      if (isTyping) {
        if (e.code === 'Escape' && activeModal) closeModals();
        return;
      }

      keys[e.code] = true;
      if (!gameStarted) return;

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
        e.preventDefault();
        manualSaveGame();
        return;
      }
      if (e.code === 'F9' || e.code === 'Backquote') {
        e.preventDefault();
        (activeModal === 'author' || activeModal === 'author-auth') ? closeModals() : openModal('author');
        return;
      }
      if (e.code === 'KeyM') {
        e.preventDefault();
        activeModal === 'region-map' ? closeModals() : openModal('region-map');
        return;
      }
      if (e.code === 'KeyP') {
        e.preventDefault();
        activeModal === 'save' ? closeModals() : openModal('save');
        return;
      }
      if (e.code === 'Escape') {
        if (savePwdDialogState) { closeSavePasswordDialog(); return; }
        if (activeModal) closeModals();
        return;
      }
      if (e.code === 'KeyU') {
        e.preventDefault();
        activeModal === 'cultivation' ? closeModals() : openModal('cultivation');
        return;
      }
      if (e.code === 'KeyB' || e.code === 'Tab') {
        e.preventDefault();
        activeModal === 'bag' ? closeModals() : openModal('bag');
        return;
      }
      if (e.code === 'KeyK') {
        e.preventDefault();
        activeModal === 'abilities' ? closeModals() : openModal('abilities');
        return;
      }
      if (e.code === 'KeyO') {
        e.preventDefault();
        if (activeModal === 'market-shop') {
          closeModals();
        } else if (isPlayerInBorderMarket()) {
          openModal('market-shop');
        } else {
          showToast('🏮 請前往千面鬼所在的【邊境市集】天寶道商攤位購買渡劫護盾！', 'info');
        }
        return;
      }
      if (activeModal || bossDefeatAnim.active || nameless10800Anim.active || waterTransitionAnim.active || zhaoDeathAnim.active || fountainOraAnim.active || tribulationAnim.active || bossExec.active || shackleAnim.active || wallPunchAnim.active || wolfExec.active || ghostExec.active || floorSmashAnim.active || widowExec.active || ceilingSmashAnim.active || pillEnrageAnim.active) return;

      const digitMap = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 };
      if (e.code === 'Space') {
        e.preventDefault();
        if (!player.swordFlight) performBasicAttack();
      } else if (e.code in digitMap) {
        const sIdx = digitMap[e.code];
        if (state.abilitySlots[sIdx] === 'giant_gold_block') {
          if (!e.repeat) startGoldBlockCharge(e.code);
        } else if (state.abilitySlots[sIdx] === 'water_beam') {
          if (!e.repeat) startWaterBeam(e.code);
        } else {
          triggerAbilitySlot(sIdx);
        }
      } else if (e.code === 'KeyJ') {
        if (state.abilitySlots.includes('giant_gold_block')) {
          if (!e.repeat) startGoldBlockCharge('KeyJ');
        } else {
          showToast('請先按 K 開啟「能力背包」將《金・大金塊》裝備至戰場 5 格之一！', 'warn');
        }
      } else if (e.code === 'KeyN') {
        if (state.abilitySlots.includes('buddha_palm')) performBuddhaPalm();
        else showToast('請先按 K 開啟「能力背包」將《如來佛掌》裝備至戰場 5 格之一！', 'warn');
      } else if (e.code === 'KeyL') {
        if (state.wolfTransformUnlocked) toggleWolfTransform();
        else showToast('請先擊敗黑風山頂左側隱藏洞府 Boss【血狼神】解鎖《狼變身》！', 'warn');
      } else if (e.code === 'KeyY') {
        if (state.bloodQiSlashUnlocked) performBloodQiSlash();
        else showToast('請先擊敗黑風山頂左側隱藏洞府 Boss【血狼神】解鎖《血氣斬》！', 'warn');
      } else if (e.code === 'KeyF') {
        if (state.abilitySlots.includes('sword_flight')) toggleSwordFlight();
        else showToast('請先按 K 開啟「能力背包」將《御劍術》裝備至戰場 5 格之一！', 'warn');
      } else if (e.code === 'KeyH') {
        toggleWaterWalk();
      } else if (e.code === 'KeyC' && !player.swordFlight) {
        if (world && world.isInGreatRiver && world.isInGreatRiver(player.pos.x, player.pos.z) && state.waterElementUnlocked) {
          diveIntoUnderwaterWorld();
        } else if (world && world.isInUnderwaterWorld && world.isInUnderwaterWorld(player.pos.x, player.pos.z)) {
          if (player.pos.z <= -1856) {
            surfaceToQingyunSect();
          } else if (player.pos.z >= -1646) {
            surfaceFromUnderwaterWorld();
          }
        } else if (world && world.QINGYUN_SPIRIT_POOL && Math.hypot(player.pos.x - world.QINGYUN_SPIRIT_POOL.x, player.pos.z - world.QINGYUN_SPIRIT_POOL.z) <= 16) {
          diveFromQingyunPool();
        }
      } else if (e.code === 'Digit6') {
        performOneSwordOpensHeaven();
      } else if (e.code === 'KeyI') {
        if (state.giantWaterBladeUnlocked) performGiantWaterBlade();
        else showToast('請先擊敗大河水域野外 Boss【河底巨鼋】解鎖《大水刃》！', 'warn');
      } else if (e.code === 'KeyR') {
        if (state.abilitySlots.includes('metal_spikes')) performMetalSpikes();
        else showToast('請先按 K 開啟「能力背包」將《萬金飛刺》裝備至戰場 5 格之一！', 'warn');
      } else if (e.code === 'KeyZ') {
        if (state.abilitySlots.includes('summon_zombie')) performSummonZombie();
        else showToast('請先按 K 開啟「能力背包」將《召喚殭屍》裝備至戰場 5 格之一！', 'warn');
      } else if (e.code === 'KeyV') {
        if (state.abilitySlots.includes('metal_iron_prison')) performIronPrison();
        else showToast('請先按 K 開啟「能力背包」將《金・鐵陣》裝備至戰場 5 格之一！', 'warn');
      } else if (e.code === 'KeyX') {
        if (state.abilitySlots.includes('black_poison_powder')) performBlackPoisonPowder();
        else showToast('請先按 K 開啟「能力背包」將《黑毒粉》裝備至戰場 5 格之一！', 'warn');
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        performDash();
      } else if (e.code === 'KeyG') {
        goToBossTemple();
      } else if (e.code === 'KeyT') {
        toggleCameraLockBehind();
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
      if (goldBlockCharge.active && goldBlockCharge.triggerSource === e.code) {
        releaseGoldBlockCharge();
      }
      if (player.waterBeamActive && player.waterBeamSource === e.code) {
        stopWaterBeam();
      }
    });

    window.addEventListener('mouseup', () => {
      if (goldBlockCharge.active && goldBlockCharge.triggerSource === 'mouse') {
        releaseGoldBlockCharge();
      }
      if (player.waterBeamActive && player.waterBeamSource === 'mouse') {
        stopWaterBeam();
      }
    });

    const container = document.getElementById('webgl-container');
    // 全視窗攔截右鍵選單，讓「一直按住滑鼠右鍵移動」在畫面任何位置都能順暢控制視角
    window.addEventListener('contextmenu', (e) => {
      if (gameStarted && !activeModal) e.preventDefault();
    });

    window.addEventListener('mousedown', (e) => {
      mouseNDC.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      mouseNDC.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      mouseNDC.initialized = true;
      if (!gameStarted || activeModal) return;
      AUDIO.unlock();
      if (e.button === 2) {
        camCtrl.isDragging = true;
        camCtrl.lastX = e.clientX;
        camCtrl.lastY = e.clientY;
      }
    });

    container.addEventListener('mousedown', (e) => {
      if (!gameStarted || activeModal || tribulationAnim.active || bossExec.active || shackleAnim.active || wallPunchAnim.active || wolfExec.active || ghostExec.active || floorSmashAnim.active || widowExec.active || ceilingSmashAnim.active || pillEnrageAnim.active) return;
      AUDIO.unlock();
      if (e.button === 0) {
        performBasicAttack();
      }
    });

    window.addEventListener('mousemove', (e) => {
      mouseNDC.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      mouseNDC.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      mouseNDC.initialized = true;
      if (!gameStarted || activeModal) {
        camCtrl.isDragging = false;
        return;
      }
      const rightHeld = (e.buttons & 2) === 2;
      if (!rightHeld && !camCtrl.isDragging) return;
      if (!camCtrl.isDragging && rightHeld) {
        camCtrl.isDragging = true;
        camCtrl.lastX = e.clientX;
        camCtrl.lastY = e.clientY;
        return;
      }
      const dx = e.clientX - camCtrl.lastX;
      const dy = e.clientY - camCtrl.lastY;
      camCtrl.lastX = e.clientX;
      camCtrl.lastY = e.clientY;
      camCtrl.yaw -= dx * 0.0058;
      camCtrl.pitch = Math.max(-1.02, Math.min(1.15, camCtrl.pitch + dy * 0.0048));
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2 || (e.buttons & 2) === 0) {
        camCtrl.isDragging = false;
      }
    });

    window.addEventListener('blur', () => {
      camCtrl.isDragging = false;
      stopWaterBeam();
    });

    container.addEventListener('wheel', (e) => {
      if (!gameStarted || activeModal) return;
      camCtrl.distance = Math.max(camCtrl.minDist, Math.min(camCtrl.maxDist, camCtrl.distance + e.deltaY * 0.01));
    }, { passive: true });

    document.getElementById('btn-cam-lock').onclick = () => toggleCameraLockBehind();

    document.getElementById('btn-open-cultivation').onclick = () => openModal('cultivation');
    document.getElementById('btn-open-bag').onclick = () => openModal('bag');
    document.getElementById('btn-open-abilities').onclick = () => openModal('abilities');
    document.getElementById('btn-save-game').onclick = () => openModal('save');
    document.getElementById('btn-open-author').onclick = () => openModal('author');
    const hudShopBtn = document.getElementById('btn-hud-market-shop');
    if (hudShopBtn) hudShopBtn.onclick = () => openModal('market-shop');
    const hudBellBtn = document.getElementById('btn-hud-strike-bell');
    if (hudBellBtn) hudBellBtn.onclick = () => strikeQingyunBell(player.pos);
    const hudDiveBtn = document.getElementById('btn-hud-dive-ruin');
    if (hudDiveBtn) {
      hudDiveBtn.onclick = () => {
        if (world && world.isInUnderwaterWorld && world.isInUnderwaterWorld(player.pos.x, player.pos.z)) {
          if (player.pos.z <= -1856) {
            surfaceToQingyunSect();
          } else {
            surfaceFromUnderwaterWorld();
          }
        } else if (world && world.isInQingyunOuterSect && world.isInQingyunOuterSect(player.pos.x, player.pos.z)) {
          diveFromQingyunPool();
        } else {
          diveIntoUnderwaterWorld();
        }
      };
    }
    const hudTribBtn = document.getElementById('btn-hud-tribulation');
    if (hudTribBtn) hudTribBtn.onclick = () => startTribulation();
    const shopBuyOne = document.getElementById('btn-shop-buy-shield');
    if (shopBuyOne) shopBuyOne.onclick = () => buyTribulationShield(1);
    const shopBuyFull = document.getElementById('btn-shop-buy-full');
    if (shopBuyFull) shopBuyFull.onclick = () => buyTribulationShield(DATA.TRIBULATION_CONFIG.maxShields);
    const shopBuyHeal = document.getElementById('btn-shop-buy-heal');
    if (shopBuyHeal) shopBuyHeal.onclick = () => buyMarketHealPill();
    const shopStartTrib = document.getElementById('btn-shop-start-trib');
    if (shopStartTrib) shopStartTrib.onclick = () => startTribulation();
    document.getElementById('btn-auth-pass-submit').onclick = () => submitAuthorPasscode();
    document.getElementById('auth-pass-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitAuthorPasscode();
      }
    });
    document.getElementById('btn-story-load').onclick = () => openModal('save');
    document.getElementById('btn-goto-boss').onclick = () => goToBossTemple();
    const openMapBtn = document.getElementById('btn-open-region-map');
    if (openMapBtn) openMapBtn.onclick = () => openModal('region-map');
    const miniOpenEl = document.getElementById('btn-minimap-open');
    if (miniOpenEl) miniOpenEl.onclick = () => openModal('region-map');
    const regionTabsEl = document.getElementById('region-map-tabs');
    if (regionTabsEl) {
      regionTabsEl.addEventListener('click', (e) => {
        const tb = e.target.closest('[data-region-tab]');
        if (!tb) return;
        AUDIO.uiClick();
        renderRegionMapModal(tb.dataset.regionTab);
      });
    }

    // 作者面板按鈕事件
    document.getElementById('btn-auth-apply-stats').onclick = () => applyAuthorStats();
    document.getElementById('btn-auth-reset-overrides').onclick = () => {
      state.authorOverrides = {
        baseAttack: null,
        baseHp: null,
        baseEnergy: null,
        energyRegen: null,
        moveSpeed: null,
        hpRegen: null,
        godMode: false,
        infiniteEnergy: false
      };
      const stats = getComputedStats();
      player.hp = Math.min(player.hp, stats.maxHp);
      player.energy = Math.min(player.energy, stats.maxEnergy);
      AUDIO.uiClick();
      updateHUD();
      renderAuthorModal();
      showToast('已恢復為正常境界與仙氣公式數值。', 'info');
    };
    document.getElementById('btn-auth-full-heal').onclick = () => {
      const stats = getComputedStats();
      player.hp = stats.maxHp;
      player.energy = stats.maxEnergy;
      AUDIO.heal();
      updateHUD();
      showToast('✨ 氣血與能量已全部補滿！', 'gold');
    };
    document.getElementById('btn-auth-god').onclick = () => {
      state.authorOverrides.godMode = !state.authorOverrides.godMode;
      AUDIO.uiClick();
      renderAuthorModal();
      showToast(state.authorOverrides.godMode ? '🛡️ 無敵模式已開啟' : '🛡️ 無敵模式已關閉', 'gold');
    };
    document.getElementById('btn-auth-inf-en').onclick = () => {
      state.authorOverrides.infiniteEnergy = !state.authorOverrides.infiniteEnergy;
      AUDIO.uiClick();
      renderAuthorModal();
      showToast(state.authorOverrides.infiniteEnergy ? '⚡ 無限能量已開啟' : '⚡ 無限能量已關閉', 'gold');
    };
    document.getElementById('btn-auth-add-xianqi').onclick = () => {
      state.xianqi += 100;
      AUDIO.synth();
      markUnsaved();
      updateHUD();
      renderAuthorModal();
      showToast('🔥 已獲得 +100 點仙氣！', 'gold');
    };
    document.getElementById('btn-auth-realm-up').onclick = () => {
      state.level = Math.min(DATA.MAX_LEVEL, state.level + DATA.SUB_STAGES.length);
      state.xianqi += DATA.SUB_STAGES.length;
      state.tribulationPending = DATA.isMajorRealmBottleneck(state.level) && state.exp >= DATA.getExpRequired(state.level);
      const stats = getComputedStats();
      player.hp = stats.maxHp;
      player.energy = stats.maxEnergy;
      AUDIO.levelUp();
      markUnsaved();
      updateHUD();
      renderAuthorModal();
      showToast(`✨ 連升 1 重（+6 小階）！現為【${DATA.getRealmName(state.level)}】（+${DATA.SUB_STAGES.length} 仙氣）`, 'gold');
    };
    const authGiveShieldsBtn = document.getElementById('btn-auth-give-shields');
    if (authGiveShieldsBtn) {
      authGiveShieldsBtn.onclick = () => {
        state.spiritStones = (state.spiritStones || 0) + 5000;
        state.tribulationShields = DATA.TRIBULATION_CONFIG.maxShields;
        AUDIO.shieldActivate();
        markUnsaved();
        updateHUD();
        showToast('🛡️ 已獲得 +5000 靈石並設滿 9 道渡劫護盾（雷劫減傷 99.8%）！', 'gold');
      };
    }
    const authTestTribBtn = document.getElementById('btn-auth-test-tribulation');
    if (authTestTribBtn) {
      authTestTribBtn.onclick = () => {
        const curStage = Math.min(DATA.REALM_STAGES.length - 2, Math.floor((state.level - 1) / DATA.LEVELS_PER_REALM));
        state.level = (curStage + 1) * DATA.LEVELS_PER_REALM;
        state.exp = DATA.getExpRequired(state.level);
        state.tribulationPending = true;
        const stats = getComputedStats();
        player.hp = stats.maxHp;
        player.energy = stats.maxEnergy;
        closeModals();
        AUDIO.bellToll();
        markUnsaved();
        updateHUD();
        showToast(`⚡ 已直達【${DATA.getRealmName(state.level)}】大圓滿瓶頸！點擊右上角「⚡ 引動天雷渡劫」即可測試渡劫！`, 'gold');
      };
    }
    document.getElementById('btn-auth-respawn-boss').onclick = () => {
      resetBossForFight();
      AUDIO.bossCharge(false);
      showToast('👹 已於荒山古廟大殿重新召喚刀疤劉（滿血 1200）！', 'warn');
    };
    document.getElementById('btn-auth-forge-bag').onclick = () => authorForgeEquipment(false);
    document.getElementById('btn-auth-forge-equip').onclick = () => authorForgeEquipment(true);
    document.getElementById('btn-auth-full-mythic').onclick = () => {
      DATA.SLOT_KEYS.forEach((slotKey) => {
        const prev = state.equipped[slotKey];
        if (prev) state.inventory.push(prev);
        const item = DATA.rollEquipment('mythic', slotKey);
        item.bonus = 80;
        item.desc = `作者賜予【神話】${DATA.EQUIP_SLOTS[slotKey].name}，${DATA.EQUIP_SLOTS[slotKey].statLabel} +80%。`;
        state.equipped[slotKey] = item;
      });
      syncPlayerEquipmentVisuals();
      const stats = getComputedStats();
      player.hp = stats.maxHp;
      player.energy = stats.maxEnergy;
      AUDIO.bossVictory();
      markUnsaved();
      updateHUD();
      renderAuthorModal();
      showToast('👑 已一鍵穿戴全套【神話 +80%】神裝！', 'gold');
    };
    document.getElementById('btn-auth-give-jade').onclick = () => {
      const exists =
        (state.equipped.accessory && state.equipped.accessory.id === 'relic_scorched_jade') ||
        state.inventory.some((i) => i.id === 'relic_scorched_jade');
      if (exists) {
        showToast('你已經擁有「焦黑玉佩」了！', 'info');
        return;
      }
      state.hasScorchedJade = true;
      const relic = DATA.createScorchedJadePendant();
      state.inventory.push(relic);
      AUDIO.loot(4);
      markUnsaved();
      updateHUD();
      renderAuthorModal();
      showToast('📿 已將父母遺物「焦黑玉佩」（史詩 能量 +35%）放入行囊！', 'gold');
    };
    const majSelBind = document.getElementById('auth-realm-major');
    const laySelBind = document.getElementById('auth-realm-layer');
    const subSelBind = document.getElementById('auth-realm-sub');
    [majSelBind, laySelBind, subSelBind].forEach((el) => {
      if (el) el.addEventListener('change', updateAuthorRealmPreview);
    });
    const applyRealmBtn = document.getElementById('btn-auth-apply-realm');
    if (applyRealmBtn) {
      applyRealmBtn.onclick = () => {
        const lv = updateAuthorRealmPreview() || 1;
        state.level = lv;
        const isBottle = DATA.isMajorRealmBottleneck(lv);
        state.exp = isBottle ? DATA.getExpRequired(lv) : 0;
        state.tribulationPending = isBottle;
        const stats = getComputedStats();
        player.hp = stats.maxHp;
        player.energy = stats.maxEnergy;
        AUDIO.levelUp();
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast(`🏔️ 境界已設定為【${DATA.getRealmName(lv)}】（Lv.${lv}${isBottle ? ' · 可立即渡劫' : ''}）！`, 'gold');
      };
    }
    const maxRealmBtn = document.getElementById('btn-auth-realm-max');
    if (maxRealmBtn) {
      maxRealmBtn.onclick = () => {
        state.level = DATA.MAX_LEVEL;
        state.exp = 0;
        state.tribulationPending = false;
        const stats = getComputedStats();
        player.hp = stats.maxHp;
        player.energy = stats.maxEnergy;
        AUDIO.bossVictory();
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast(`👑 已直達最高境界【${DATA.getRealmName(state.level)}】（Lv.${state.level}）！`, 'gold');
      };
    }
    const unlockAllAbBtn = document.getElementById('btn-auth-unlock-all-abilities');
    if (unlockAllAbBtn) {
      unlockAllAbBtn.onclick = () => {
        Object.keys(DATA.ABILITIES).forEach((id) => grantSingleAbility(id, false, true));
        AUDIO.bossVictory();
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast('🌟 已一鍵獲得全部 14 種能力與水行神通！（按 K 開啟能力背包自由裝備至 1~5 槽）', 'gold');
      };
    }
    const masterAllAbBtn = document.getElementById('btn-auth-master-all-abilities');
    if (masterAllAbBtn) {
      masterAllAbBtn.onclick = () => {
        Object.keys(DATA.ABILITIES).forEach((id) => grantSingleAbility(id, true, true));
        AUDIO.bossVictory();
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast('👑 已將全部能力解鎖並全部晉升至【大成】！', 'gold');
      };
    }
    const giveFanjiangBtn = document.getElementById('btn-auth-give-fanjiang');
    if (giveFanjiangBtn) {
      giveFanjiangBtn.onclick = () => {
        const sw = DATA.createFanjiangLegendarySword();
        state.inventory.push(sw);
        AUDIO.loot(4);
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast('⚔️ 已將傳說仙劍【翻江鎮雲劍（攻擊 +50%）】放入行囊！', 'gold');
      };
    }
    const giveTridentBtn = document.getElementById('btn-auth-give-trident');
    if (giveTridentBtn) {
      giveTridentBtn.onclick = () => {
        state.hasLegendaryTrident = true;
        const tri = DATA.createLegendaryWaterTrident();
        const exists = state.inventory.some((i) => i.id === tri.id) || (state.equipped.weapon && state.equipped.weapon.id === tri.id);
        if (!exists) state.inventory.push(tri);
        equipItem(tri.id);
        AUDIO.loot(4);
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast('🔱 已獲得並裝備【海皇・傳奇三叉戟】！快速連點左鍵兩下即可迴旋投擲！', 'gold');
      };
    }

    document.getElementById('modal-author').addEventListener('click', (e) => {
      // 分頁切換
      const tabBtn = e.target.closest('[data-auth-tab]');
      if (tabBtn) {
        const tabKey = tabBtn.dataset.authTab;
        document.querySelectorAll('#modal-author [data-auth-tab]').forEach((b) => {
          b.classList.toggle('active', b.dataset.authTab === tabKey);
        });
        document.querySelectorAll('#modal-author [data-auth-panel]').forEach((p) => {
          p.classList.toggle('active', p.dataset.authPanel === tabKey);
        });
        AUDIO.uiClick();
        return;
      }
      // 單獨獲得能力 / 升至大成
      const grantAbBtn = e.target.closest('[data-auth-grant-ab]');
      if (grantAbBtn) {
        grantSingleAbility(grantAbBtn.dataset.authGrantAb, false, false);
        return;
      }
      const masterAbBtn = e.target.closest('[data-auth-master-ab]');
      if (masterAbBtn) {
        grantSingleAbility(masterAbBtn.dataset.authMasterAb, true, false);
        return;
      }
      // 刷新全圖所有 Boss
      const respawnAllBtn = e.target.closest('[data-auth-respawn="all"]');
      if (respawnAllBtn) {
        resetBossForFight();
        resetCorpseDaoist();
        resetBloodWolfKing();
        resetBloodWolfGod();
        resetThousandFaces();
        resetPoisonWidow();
        resetIronPalmBoss();
        resetGiantTurtleBoss();
        resetWaterKingBoss();
        AUDIO.bossCharge(false);
        showToast('🔄 已將全圖 8 位 Boss 全部滿血重生刷新！', 'gold');
        return;
      }
      // 全圖傳送快捷地點
      const tpBtn = e.target.closest('[data-auth-tp]');
      if (tpBtn) {
        const dest = tpBtn.dataset.authTp;
        const unlockAllGates = () => {
          state.rearWallBroken = true;
          state.marketFloorBroken = true;
          state.ugCeilingBroken = true;
          if (world && world.setRearWallBroken) world.setRearWallBroken(true);
          if (world && world.setMarketFloorBroken) world.setMarketFloorBroken(true);
          if (world && world.setUgCeilingBroken) world.setUgCeilingBroken(true);
        };
        let tx = 0, tz = 92, rotY = Math.PI, yaw = 0, msg = '', col = 0xffd269;
        if (dest === 'village') {
          tx = 0; tz = 92; msg = '🏚️ 已傳送回【青石鎮廢墟】出生點！';
        } else if (dest === 'hall') {
          resetBossForFight();
          tx = 0; tz = -76; msg = '⛩️ 已傳送至【荒山古廟大殿】正面迎戰刀疤劉！'; col = 0xff6b4a;
        } else if (dest === 'shop') {
          state.rearWallBroken = true;
          if (world && world.setRearWallBroken) world.setRearWallBroken(true);
          tx = 15; tz = -496; rotY = Math.PI / 2; yaw = -Math.PI / 2;
          msg = '💎 已傳送至邊境市集【天寶道商・渡劫護盾商鋪】（按 O 開啟商店）！'; col = 0xffe066;
        } else if (dest === 'widow') {
          state.rearWallBroken = true;
          state.marketFloorBroken = true;
          if (world && world.setRearWallBroken) world.setRearWallBroken(true);
          if (world && world.setMarketFloorBroken) world.setMarketFloorBroken(true);
          resetPoisonWidow();
          tx = 0; tz = -742; msg = '☠️ 已直達【百毒門內殿・煉毒壇】正面迎戰毒寡婦！'; col = 0x4dff88;
        } else if (dest === 'bell') {
          unlockAllGates();
          tx = 0; tz = -978; msg = '🔔 已傳送至【青雲古鐘山頂】！揮劍或點右側按鈕即可敲鐘！'; col = 0xffe580;
        } else if (dest === 'turtle') {
          unlockAllGates();
          resetGiantTurtleBoss();
          player.waterWalk = true;
          const stats = getComputedStats();
          player.energy = Math.max(player.energy, stats.maxEnergy);
          tx = 0; tz = -1462; msg = '🐢 已開啟輕功水上飄並傳送至【大河水域・河底巨鼋領地】！'; col = 0x52f7ff;
        } else if (dest === 'underwater') {
          unlockAllGates();
          state.waterElementUnlocked = true;
          resetWaterKingBoss();
          player.waterWalk = false;
          tx = 0; tz = -1640; msg = '🌀 已傳送至【水下龍宮遺跡】！前方遍布會水線的水人與小 Boss【水人王】！'; col = 0x38f2ff;
        } else if (dest === 'qingyun_outer') {
          unlockAllGates();
          state.waterElementUnlocked = true;
          tx = 0; tz = -1962; msg = '☁️ 已傳送至【青雲宗・外門廣場】！小心殘血 30% 會御劍飛天的青雲弟子！'; col = 0x9bfff4;
        } else if (dest === 'zhao_wuji') {
          unlockAllGates();
          state.waterElementUnlocked = true;
          resetZhaoWujiBoss();
          tx = 0; tz = -2064; msg = '⚔️ 已傳送至青雲城牆前【外門長老・趙無極】戰場！'; col = 0xff5a5a;
        } else if (dest === 'sword_tomb') {
          unlockAllGates();
          state.waterElementUnlocked = true;
          resetNamelessSoulBoss();
          tx = -176; tz = -2035; rotY = -Math.PI / 2; yaw = Math.PI / 2; msg = '🗡️ 已傳送至【青雲宗秘境・萬古劍冢】入口！前方為 60000 血隱藏 Boss【劍冢守墓靈・無名殘魂】！'; col = 0x58ffd2;
        } else if (dest === 'array_elder') {
          unlockAllGates();
          state.zhaoWujiDefeated = Math.max(1, state.zhaoWujiDefeated || 0);
          if (world && world.setGreenGateAwakened) world.setGreenGateAwakened(true);
          resetArrayElderBoss();
          tx = 72; tz = -1122; rotY = Math.PI / 2; yaw = -Math.PI / 2; msg = '🟢 已傳送至水鄉綠門【護宗陣道古師・陣法老者】八卦陣台入口！'; col = 0x3effcf;
        } else if (dest === 'inner_plaza') {
          unlockAllGates();
          state.waterElementUnlocked = true;
          state.arrayElderDefeated = Math.max(1, state.arrayElderDefeated || 0);
          if (world && world.setInnerGateOpened) world.setInnerGateOpened(true);
          tx = 0; tz = -2148; msg = '⛩️ 已傳送至【青雲宗・內門演武廣場】！前方小隊長正教導 20 名弟子練武！'; col = 0xffe066;
        }
        closeModals();
        player.pos.set(tx, world.getHeightAt(tx, tz), tz);
        player.rotY = rotY;
        camCtrl.yaw = yaw;
        AUDIO.dash();
        spawnRingVfx(player.pos, 0.8, 4.5, col, 0.55, 0.22);
        markUnsaved();
        updateHUD();
        showToast(msg, 'gold');
        return;
      }
      const quickSlot = e.target.closest('[data-auth-quick-equip]');
      if (quickSlot) {
        const slotKey = quickSlot.dataset.authQuickEquip;
        const item = DATA.rollEquipment('mythic', slotKey);
        item.bonus = 80;
        state.equipped[slotKey] = item;
        syncPlayerEquipmentVisuals();
        AUDIO.loot(5);
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast(`已生成並穿戴神話${DATA.EQUIP_SLOTS[slotKey].name}（+80%）`, 'gold');
        return;
      }
      const applyBtn = e.target.closest('[data-auth-apply-slot]');
      if (applyBtn) {
        const slotKey = applyBtn.dataset.authApplySlot;
        const item = state.equipped[slotKey];
        if (!item) return;
        const rSel = document.querySelector(`[data-auth-slot-rarity="${slotKey}"]`);
        const bInp = document.querySelector(`[data-auth-slot-bonus="${slotKey}"]`);
        if (rSel) item.rarity = rSel.value;
        if (bInp) item.bonus = Math.max(0, parseInt(bInp.value, 10) || 0);
        syncPlayerEquipmentVisuals();
        const stats = getComputedStats();
        player.hp = Math.min(player.hp, stats.maxHp);
        player.energy = Math.min(player.energy, stats.maxEnergy);
        AUDIO.synth();
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast(`已修改【${item.name}】為【${DATA.RARITIES[item.rarity].name}】+${item.bonus}%！`, 'gold');
      }
    });

    // 三重存檔槽視窗事件委派（儲存／讀取／設改密碼／刪除）
    const saveSlotsListEl = document.getElementById('save-slots-list');
    if (saveSlotsListEl) {
      saveSlotsListEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-slot-action]');
        if (!btn || btn.disabled) return;
        const action = btn.dataset.slotAction;
        const idx = parseInt(btn.dataset.slotIdx, 10);
        if (Number.isNaN(idx)) return;
        if (action === 'save') manualSaveGame(idx);
        else if (action === 'load') requestLoadSaveSlot(idx);
        else if (action === 'password') requestEditSlotPassword(idx);
        else if (action === 'delete') requestDeleteSaveSlot(idx);
      });
    }
    const pwdConfirmBtn = document.getElementById('btn-save-pwd-confirm');
    if (pwdConfirmBtn) pwdConfirmBtn.onclick = () => submitSavePasswordDialog();
    const pwdCancelBtn = document.getElementById('btn-save-pwd-cancel');
    if (pwdCancelBtn) pwdCancelBtn.onclick = () => closeSavePasswordDialog();
    const pwdCloseBtn = document.getElementById('btn-save-pwd-close');
    if (pwdCloseBtn) pwdCloseBtn.onclick = () => closeSavePasswordDialog();
    ['input-save-pwd-dialog', 'input-save-pwd-new'].forEach((inpId) => {
      const el = document.getElementById(inpId);
      if (el) {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submitSavePasswordDialog();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            closeSavePasswordDialog();
          }
        });
      }
    });
    document.getElementById('btn-file-export').onclick = () => exportSaveFile();
    const fileInput = document.getElementById('input-file-import');
    document.getElementById('btn-file-import').onclick = () => {
      fileInput.value = '';
      fileInput.click();
    };
    fileInput.onchange = (e) => {
      if (e.target.files && e.target.files[0]) {
        importSaveFile(e.target.files[0]);
      }
    };
    document.getElementById('btn-replay-story').onclick = () => {
      closeModals();
      window.Storyteller.open(() => {});
    };
    document.getElementById('btn-mute').onclick = () => {
      const next = !AUDIO.isMuted();
      AUDIO.setMuted(next);
      document.getElementById('btn-mute').textContent = next ? '🔇 靜音' : '🔊 音效';
    };
    const bgmBtn = document.getElementById('btn-bgm-toggle');
    if (bgmBtn) {
      bgmBtn.onclick = () => {
        const next = !AUDIO.isBgmEnabled();
        AUDIO.setBgmEnabled(next);
        const isBoss = AUDIO.getBgmMode && AUDIO.getBgmMode() === 'boss';
        bgmBtn.textContent = next ? (isBoss ? '🔥 戰樂：開' : '🎶 古箏：開') : '🔇 音樂：關';
        showToast(next ? (isBoss ? '🔥 已開啟熱血 Boss 決戰配樂《破枷決戰・燃魂》！' : '🎶 已開啟仙俠古箏背景樂《青石問道》') : '🔇 已暫停背景音樂', 'info');
      };
    }
    const autoStartGuzheng = () => {
      AUDIO.unlock();
      window.removeEventListener('pointerdown', autoStartGuzheng);
      window.removeEventListener('keydown', autoStartGuzheng);
    };
    window.addEventListener('pointerdown', autoStartGuzheng, { passive: true });
    window.addEventListener('keydown', autoStartGuzheng, { passive: true });

    document.getElementById('skill-btn-atk').onclick = () => performBasicAttack();
    document.getElementById('skill-btn-dash').onclick = () => performDash();
    const abBar = document.getElementById('ability-slots-bar');
    abBar.addEventListener('mousedown', (e) => {
      const btn = e.target.closest('[data-ability-slot]');
      if (!btn) return;
      const idx = parseInt(btn.dataset.abilitySlot, 10);
      if (state.abilitySlots[idx] === 'giant_gold_block') {
        e.preventDefault();
        startGoldBlockCharge('mouse');
      } else if (state.abilitySlots[idx] === 'water_beam') {
        e.preventDefault();
        startWaterBeam('mouse');
      }
    });
    abBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ability-slot]');
      if (!btn) return;
      const idx = parseInt(btn.dataset.abilitySlot, 10);
      if (state.abilitySlots[idx] === 'giant_gold_block' || state.abilitySlots[idx] === 'water_beam') return;
      triggerAbilitySlot(idx);
    });

    // 能力背包事件代理（選定槽位 / 裝備 / 卸下）
    document.getElementById('modal-abilities').addEventListener('click', (e) => {
      const unequipBtn = e.target.closest('[data-unequip-ab-slot]');
      if (unequipBtn) {
        unequipAbilitySlot(parseInt(unequipBtn.dataset.unequipAbSlot, 10));
        return;
      }
      const equipBtn = e.target.closest('[data-equip-ab]');
      if (equipBtn) {
        equipAbilityToSlot(equipBtn.dataset.equipAb, selectedAbilitySlotIdx);
        return;
      }
      const selectSlot = e.target.closest('[data-select-ab-slot]');
      if (selectSlot) {
        selectedAbilitySlotIdx = parseInt(selectSlot.dataset.selectAbSlot, 10);
        AUDIO.uiClick();
        renderAbilitiesModal();
      }
    });

    const breakOneShackleBtn = document.getElementById('btn-auth-break-one-shackle');
    if (breakOneShackleBtn) {
      breakOneShackleBtn.onclick = () => {
        const cur = Math.max(state.shacklesBrokenCount || 0, state.corpseShacklesBroken ? 3 : state.firstShackleBroken ? 1 : 0);
        if (cur >= 81) {
          showToast('✨ 已破開全部 81 / 81 道枷鎖（全屬性 +1620%）！', 'gold');
          return;
        }
        const next = cur + 1;
        state.shacklesBrokenCount = next;
        if (state._hiddenShackles) {
          state._hiddenShackles.unlockedCount = Math.max(state._hiddenShackles.unlockedCount || 0, next);
          if (!state._hiddenShackles.unlockedElements.includes('metal')) {
            state._hiddenShackles.unlockedElements.push('metal');
          }
        }

        // 前 11 道若剛好達到已實裝能力里程碑則同步解鎖；第 12 道起尚未製作後續能力，純給予每道全屬性 +20% 數值！
        let unlockNote = '';
        if (next === 1) {
          state.firstShackleBroken = true;
          state.metalAbilityUnlocked = true;
          unlockAbility('metal_spikes', true);
          unlockNote = ' · 同步解鎖【萬金飛刺】';
        } else if (next === 3) {
          state.firstShackleBroken = true;
          state.corpseShacklesBroken = true;
          state.metalAbilityUnlocked = true;
          state.metalAbilityMastered = true;
          state.zombieSummonUnlocked = true;
          unlockAbility('metal_spikes', true);
          unlockAbility('summon_zombie', true);
          unlockNote = ' · 同步解鎖【飛刺大成 25 塊＋召喚殭屍】';
        } else if (next === 5) {
          state.wolfShacklesBroken = true;
          state.ironPrisonUnlocked = true;
          unlockAbility('metal_iron_prison', true);
          unlockNote = ' · 同步解鎖【金・鐵陣】';
        } else if (next === 7) {
          state.ghostShacklesBroken = true;
          state.ironPrisonUnlocked = true;
          state.ironPrisonMastered = true;
          state.blackPoisonUnlocked = true;
          unlockAbility('metal_iron_prison', true);
          unlockAbility('black_poison_powder', true);
          unlockNote = ' · 同步解鎖【鐵陣大成＋黑毒粉】';
        } else if (next === 9) {
          state.widowShacklesBroken = true;
          state.goldBlockUnlocked = true;
          unlockAbility('giant_gold_block', true);
          unlockNote = ' · 同步解鎖【金・大金塊】';
        } else if (next === 11) {
          state.widowShacklesBroken = true;
          state.ironPalmShacklesBroken = true;
          state.goldBlockUnlocked = true;
          state.goldBlockMastered = true;
          state.buddhaPalmUnlocked = true;
          unlockAbility('giant_gold_block', true);
          unlockAbility('buddha_palm', true);
          if (!state.hasFanjiangSword) {
            state.hasFanjiangSword = true;
            addItemToInventory(DATA.createFanjiangLegendarySword(), false);
          }
          unlockNote = ' · 同步解鎖【大金塊大成 9 倍＋如來佛掌】';
        } else if (next === 13) {
          state.zhaoShacklesBroken = true;
          state.waterElementUnlocked = true;
          state.waterBeamUnlocked = true;
          state.waterBeamMastered = true;
          unlockAbility('water_beam', true);
          unlockNote = ' · 同步解鎖【水線・大成（變粗・3倍傷・強擊退）】';
        } else if (next >= 12) {
          unlockNote = '（後續神通尚未實裝，目前純提供全屬性數值加成）';
        }

        const newStats = getComputedStats();
        player.hp = newStats.maxHp;
        player.energy = newStats.maxEnergy;
        AUDIO.shackleBreak();
        spawnRingVfx(player.pos, 0.8, 7.5, 0xffd75e, 0.65, 0.22);
        markUnsaved();
        updateHUD();
        renderAuthorModal();
        showToast(`⛓️ 突破第 ${next} / 81 道枷鎖！全屬性 +20%（累計 +${next * 20}%）${unlockNote}`, 'gold');
      };
    }

    document.getElementById('btn-auth-break-shackle').onclick = () => {
      startFirstShackleBreakCutscene(() => {
        showToast('⛓️ 第一道枷鎖已破！全屬性 +20% · 【初開・金】萬金飛刺已加入能力背包！', 'gold');
      });
    };

    const gotoBurialBtn = document.getElementById('btn-auth-goto-burial');
    if (gotoBurialBtn) {
      gotoBurialBtn.onclick = () => {
        state.rearWallBroken = true;
        if (world && world.setRearWallBroken) world.setRearWallBroken(true);
        resetCorpseDaoist();
        closeModals();
        const tx = 0;
        const tz = -150;
        player.pos.set(tx, world.getHeightAt(tx, tz), tz);
        player.rotY = Math.PI;
        camCtrl.yaw = 0;
        AUDIO.wallSmash();
        spawnRingVfx(player.pos, 0.8, 4.2, 0x6dff8c, 0.55, 0.2);
        markUnsaved();
        updateHUD();
        showToast('🧱 已破開大殿後牆並傳送至【荒村村口・亂葬崗】！前方遊蕩著精英 Boss【腐屍道人】！', 'gold');
      };
    }

    const corpseShackleBtn = document.getElementById('btn-auth-corpse-shackle');
    if (corpseShackleBtn) {
      corpseShackleBtn.onclick = () => {
        startShackleBreakCutscene('corpse_double', () => {
          showToast('⛓️ 已再解開兩道枷鎖（共 3 道 +60%）！萬金飛刺大成 25 塊，並解鎖【召喚殭屍】！', 'gold');
        });
      };
    }
    const addSoulsBtn = document.getElementById('btn-auth-add-souls');
    if (addSoulsBtn) {
      addSoulsBtn.onclick = () => {
        for (let k = 0; k < 30; k++) pushSoulFromEnemy(DATA.ENEMIES.gang_thug);
        AUDIO.synth();
        markUnsaved();
        updateHUD();
        showToast(`👻 已獲得 +30 靈魂（100血/20傷，目前靈魂：${state.souls}）`, 'gold');
      };
    }
    const zombieMasterBtn = document.getElementById('btn-auth-zombie-master');
    if (zombieMasterBtn) {
      zombieMasterBtn.onclick = () => {
        state.zombieSummonUnlocked = true;
        state.zombieSummonUses = DATA.PLAYER_BASE.skillZombieMasterUses;
        while ((state.souls || 0) < 10) pushSoulFromEnemy(DATA.ENEMIES.gang_thug);
        unlockAbility('summon_zombie', true);
        AUDIO.levelUp();
        markUnsaved();
        updateHUD();
        showToast('🧟 已將【召喚殭屍】設為大成（30 次 · 最多一次召喚 3 隻），請按 K 確認已裝備於 1~5 槽位！', 'gold');
      };
    }

    const gotoWolfBtn = document.getElementById('btn-auth-goto-wolf');
    if (gotoWolfBtn) {
      gotoWolfBtn.onclick = () => {
        state.rearWallBroken = true;
        if (world && world.setRearWallBroken) world.setRearWallBroken(true);
        resetBloodWolfKing();
        closeModals();
        const tx = 0;
        const tz = -346;
        player.pos.set(tx, world.getHeightAt(tx, tz), tz);
        player.rotY = Math.PI;
        camCtrl.yaw = 0;
        AUDIO.wolfHowl();
        spawnRingVfx(player.pos, 0.8, 4.5, 0xff3b4d, 0.55, 0.25);
        markUnsaved();
        updateHUD();
        showToast('🐺 已傳送至【黑風林山頂入口】！身後山路滿布黑風惡狼，前方山頂即為【血狼王】！', 'gold');
      };
    }

    const gotoWolfGodBtn = document.getElementById('btn-auth-goto-wolfgod');
    if (gotoWolfGodBtn) {
      gotoWolfGodBtn.onclick = () => {
        state.rearWallBroken = true;
        if (world && world.setRearWallBroken) world.setRearWallBroken(true);
        resetBloodWolfGod();
        closeModals();
        const tx = -42;
        const tz = -380;
        player.pos.set(tx, world.getHeightAt(tx, tz), tz);
        player.rotY = -Math.PI / 2;
        camCtrl.yaw = Math.PI / 2;
        AUDIO.wolfHowl();
        spawnRingVfx(player.pos, 0.8, 4.5, 0xff223d, 0.55, 0.25);
        markUnsaved();
        updateHUD();
        showToast('🩸 已傳送至血狼王左側【血狼秘徑】！往前直走即進入隱藏洞府挑戰【血狼神（15000 血）】！', 'gold');
      };
    }
    const unlockWolfGodBtn = document.getElementById('btn-auth-unlock-wolfgod');
    if (unlockWolfGodBtn) {
      unlockWolfGodBtn.onclick = () => {
        state.wolfTransformUnlocked = true;
        state.bloodQiSlashUnlocked = true;
        unlockAbility('wolf_transform', true);
        unlockAbility('blood_qi_slash', true);
        AUDIO.wolfTransform(true);
        markUnsaved();
        updateHUD();
        showToast('🐺 已解鎖【狼變身】（按 L · 獨立狼血死了變回人形 · 30s 冷卻）與【血氣斬】（按 Y · 空間瘋狂亂斬）！', 'gold');
      };
    }

    const wolfShackleBtn = document.getElementById('btn-auth-wolf-shackle');
    if (wolfShackleBtn) {
      wolfShackleBtn.onclick = () => {
        startShackleBreakCutscene('wolf_double', () => {
          showToast('⛓️ 已再破兩道枷鎖（共 5 道 +100%）並覺醒【金・鐵陣】（耗100能量困敵3秒）！', 'gold');
        });
      };
    }

    const gotoMarketBtn = document.getElementById('btn-auth-goto-market');
    if (gotoMarketBtn) {
      gotoMarketBtn.onclick = () => {
        state.rearWallBroken = true;
        if (world && world.setRearWallBroken) world.setRearWallBroken(true);
        resetThousandFaces();
        closeModals();
        const tx = 0;
        const tz = -474;
        player.pos.set(tx, world.getHeightAt(tx, tz), tz);
        player.rotY = Math.PI;
        camCtrl.yaw = 0;
        AUDIO.disguisePoof();
        spawnRingVfx(player.pos, 0.8, 4.2, 0xffb347, 0.55, 0.2);
        markUnsaved();
        updateHUD();
        showToast('🏮 已傳送至【邊境市集】！前方廣場即是地下黑市頭子【千面鬼】！', 'gold');
      };
    }

    const gotoUgBtn = document.getElementById('btn-auth-goto-underground');
    if (gotoUgBtn) {
      gotoUgBtn.onclick = () => {
        state.rearWallBroken = true;
        state.marketFloorBroken = true;
        if (world && world.setRearWallBroken) world.setRearWallBroken(true);
        if (world && world.setMarketFloorBroken) world.setMarketFloorBroken(true);
        resetPoisonWidow();
        closeModals();
        const tx = 0;
        const tz = -634;
        player.pos.set(tx, world.getHeightAt(tx, tz), tz);
        player.rotY = Math.PI;
        camCtrl.yaw = 0;
        AUDIO.floorSmash();
        spawnRingVfx(player.pos, 0.8, 4.5, 0xc25eff, 0.55, 0.2);
        markUnsaved();
        updateHUD();
        showToast('🕳️ 已打穿市集地板並傳送至【地下黑市地宮】！小心會瞬身的黑市小弟！', 'gold');
      };
    }

    const ghostShackleBtn = document.getElementById('btn-auth-ghost-shackle');
    if (ghostShackleBtn) {
      ghostShackleBtn.onclick = () => {
        startShackleBreakCutscene('ghost_double', () => {
          showToast('⛓️ 已破至第 7 道枷鎖（+140%）！鐵陣達大成（最多關 3 個、5 秒）並獲得【黑毒粉】！', 'gold');
        });
      };
    }

    const widowShackleBtn = document.getElementById('btn-auth-widow-shackle');
    if (widowShackleBtn) {
      widowShackleBtn.onclick = () => {
        startShackleBreakCutscene('widow_double', () => {
          showToast('⛓️ 已破至第 9 道枷鎖（+180%）！獲得金之最終招式【金・大金塊】（長按蓄力最高 6 倍基礎傷害）！', 'gold');
        });
      };
    }

    const gotoCh2Btn = document.getElementById('btn-auth-goto-ch2');
    if (gotoCh2Btn) {
      gotoCh2Btn.onclick = () => {
        state.rearWallBroken = true;
        state.marketFloorBroken = true;
        state.ugCeilingBroken = true;
        if (world && world.setRearWallBroken) world.setRearWallBroken(true);
        if (world && world.setMarketFloorBroken) world.setMarketFloorBroken(true);
        if (world && world.setUgCeilingBroken) world.setUgCeilingBroken(true);
        resetIronPalmBoss();
        closeModals();
        const tx = 0;
        const tz = -1082;
        player.pos.set(tx, world.getHeightAt(tx, tz), tz);
        player.rotY = Math.PI;
        camCtrl.yaw = 0;
        AUDIO.bellToll();
        spawnRingVfx(player.pos, 0.8, 5.0, 0x6bffdb, 0.6, 0.25);
        markUnsaved();
        updateHUD();
        showToast('🌊 已傳送至【第二章：煙雨江湖・青雲水鄉】！小心水鬼水攤，北方漕幫大碼頭即為【鐵掌翻江】！', 'gold');
      };
    }

    const ironPalmShackleBtn = document.getElementById('btn-auth-ironpalm-shackle');
    if (ironPalmShackleBtn) {
      ironPalmShackleBtn.onclick = () => {
        startShackleBreakCutscene('iron_palm_double', () => {
          showToast('⛓️ 已破至第 11 道枷鎖（+220%）！大金塊達大成（9 倍）並獲得【翻江鎮雲劍】＆【如來佛掌】！', 'gold');
        });
      };
    }

    const gotoRiverBtn = document.getElementById('btn-auth-goto-river');
    if (gotoRiverBtn) {
      gotoRiverBtn.onclick = () => {
        state.rearWallBroken = true;
        state.marketFloorBroken = true;
        state.ugCeilingBroken = true;
        if (world && world.setRearWallBroken) world.setRearWallBroken(true);
        if (world && world.setMarketFloorBroken) world.setMarketFloorBroken(true);
        if (world && world.setUgCeilingBroken) world.setUgCeilingBroken(true);
        resetGiantTurtleBoss();
        closeModals();
        const tx = 0;
        const tz = -1298;
        player.pos.set(tx, world.getHeightAt(tx, tz), tz);
        player.rotY = Math.PI;
        camCtrl.yaw = 0;
        AUDIO.waterSplash();
        spawnRingVfx(player.pos, 0.8, 4.5, 0x52f7ff, 0.55, 0.25);
        markUnsaved();
        updateHUD();
        showToast('🌊 已傳送至【大河河岸】！按 H 開啟【輕功水上飄】渡河挑戰小烏龜與【河底巨鼋（30000 血）】！', 'gold');
      };
    }
    const unlockWaterBtn = document.getElementById('btn-auth-unlock-water');
    if (unlockWaterBtn) {
      unlockWaterBtn.onclick = () => {
        state.waterElementUnlocked = true;
        state.giantWaterBladeUnlocked = true;
        state.waterBeamUnlocked = true;
        unlockAbility('giant_water_blade', true);
        unlockAbility('water_beam', true);
        AUDIO.waterBlade(true);
        markUnsaved();
        updateHUD();
        showToast('💧 已解鎖【水行神通】＋【大水刃（按 I）】＋【水線（按 K 裝備至 1~5 槽）】！', 'gold');
      };
    }

    // 作者面板：快速設定《御劍術》解鎖與四階次數（0 / 20 / 50 / 80 次）
    document.querySelectorAll('[data-auth-flight-uses]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uses = parseInt(btn.dataset.authFlightUses, 10) || 0;
        state.swordFlightUnlocked = true;
        state.swordFlightUses = uses;
        unlockAbility('sword_flight', true);
        const ft = DATA.getSwordFlightTier(uses);
        AUDIO.synth();
        markUnsaved();
        updateHUD();
        showToast(`🛠️ 已將《御劍術》設為【${ft.name}】（${uses} 次 · 每秒消耗 ${ft.costPerSec} 能量）`, 'gold');
      });
    });

    const upAtkBtn = document.getElementById('btn-up-atk');
    const upHpBtn = document.getElementById('btn-up-hp');
    const upEnBtn = document.getElementById('btn-up-en');
    const upEnRegenBtn = document.getElementById('btn-up-enregen');
    if (upAtkBtn) upAtkBtn.onclick = () => spendXianqi('attack');
    if (upHpBtn) upHpBtn.onclick = () => spendXianqi('hp');
    if (upEnBtn) upEnBtn.onclick = () => spendXianqi('energy');
    if (upEnRegenBtn) upEnRegenBtn.onclick = () => spendXianqi('energyRegen');
    document.getElementById('btn-reset-save').onclick = () => {
      if (confirm('確定要刪除所有本機存檔槽並重置目前修為、裝備與進度嗎？')) {
        hasUnsavedChanges = false;
        localStorage.removeItem(SAVE_KEY);
        localStorage.removeItem(SAVE_SLOTS_KEY);
        location.reload();
      }
    };

    // 關閉或重整分頁前若有未手動儲存的進度，提醒玩家
    window.addEventListener('beforeunload', (e) => {
      if (gameStarted && hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '你還有尚未手動儲存的遊戲進度，確定要離開嗎？';
      }
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeModals);
    });

    document.getElementById('btn-relic-equip').onclick = () => {
      const hasInBag = state.inventory.some((i) => i.id === 'relic_scorched_jade');
      if (hasInBag) equipItem('relic_scorched_jade');
      closeModals();
    };
    const relicAbBtn = document.getElementById('btn-relic-open-abilities');
    if (relicAbBtn) {
      relicAbBtn.onclick = () => openModal('abilities');
    }
    const bossRewardAbBtn = document.getElementById('btn-boss-reward-abilities');
    if (bossRewardAbBtn) {
      bossRewardAbBtn.onclick = () => openModal('abilities');
    }

    document.querySelectorAll('.bag-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.bag-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        bagFilterSlot = tab.dataset.slot;
        renderBagModal();
      });
    });
    document.getElementById('btn-decompose-common').onclick = batchDecomposeCommon;

    document.getElementById('modal-bag').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'equip') {
        equipItem(btn.dataset.id);
      } else if (action === 'unequip') {
        unequipSlot(btn.dataset.slot);
      } else if (action === 'decompose') {
        decomposeItem(btn.dataset.id);
      } else if (action === 'select-synth') {
        const id = btn.dataset.id;
        synthSourceId = synthSourceId === id ? null : id;
        AUDIO.uiClick();
        renderBagModal();
      } else if (action === 'confirm-synth') {
        if (synthSourceId) synthesizeItems(synthSourceId, btn.dataset.id);
      }
    });
  }

  function init3D() {
    scene = new THREE.Scene();
    bossVfx = typeof window.UnifiedBossVFX3D === 'function'
      ? new window.UnifiedBossVFX3D(scene, (x, z) => (world ? world.getHeightAt(x, z) : 0))
      : null;
    camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 220);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    document.getElementById('webgl-container').appendChild(renderer.domElement);

    overlayCanvas = document.getElementById('overlay-canvas');
    overlayCanvas.width = window.innerWidth;
    overlayCanvas.height = window.innerHeight;
    overlayCtx = overlayCanvas.getContext('2d');

    minimapCanvas = document.getElementById('minimap-canvas');
    minimapCtx = minimapCanvas.getContext('2d');

    world = window.World3D.build(scene);

    // 每次重開頁面一律重置為全新開局（練氣境 1重、青石枯井），只能透過「讀取存檔」恢復舊進度！
    player.meshData = window.Entities3D.createPlayerMesh();
    player.wolfMeshData = window.Entities3D.createPlayerWolfMesh();
    scene.add(player.wolfMeshData.root);
    syncPlayerEquipmentVisuals();
    const stats = getComputedStats();
    player.hp = stats.maxHp;
    player.energy = stats.maxEnergy;
    player.pos.set(world.SPAWN_POINT.x, world.getHeightAt(world.SPAWN_POINT.x, world.SPAWN_POINT.z), world.SPAWN_POINT.z);
    lastSavedPos = { x: world.SPAWN_POINT.x, z: world.SPAWN_POINT.z };
    player.meshData.root.position.copy(player.pos);
    player.meshData.root.rotation.y = player.rotY;
    scene.add(player.meshData.root);

    THUG_SPAWNS.forEach((sp) => mobs.push(createMob(sp, 'gang_thug')));
    STREET_PUNK_SPAWNS.forEach((sp) => mobs.push(createMob(sp, 'street_punk')));
    // 黑風林上山山路 12 隻黑風惡狼（沿蜿蜒山道成群埋伏，200 HP / 50 傷 / 受擊兩下閃跳！）
    for (let i = 0; i < 12; i++) {
      const wz = -258 - i * 7.6;
      const trailX = world.getMountainTrailCenterX(wz);
      const sideOff = (i % 2 === 0 ? -1 : 1) * (3.5 + (i % 3) * 2.2);
      mobs.push(createMob({ x: trailX + sideOff, z: wz }, 'mountain_wolf'));
    }
    // 地下黑市地宮外廳 14 名會瞬身的黑市小弟（集中於 z: -636..-678，與 z=-772 的毒寡婦內殿拉開近百米絕不干擾！）
    const ugThugSpots = [
      [-14, -636], [14, -636], [-30, -644], [30, -644], [-12, -652], [12, -652],
      [-34, -658], [34, -658], [-16, -666], [16, -666], [-32, -672], [32, -672],
      [-14, -678], [14, -678]
    ];
    ugThugSpots.forEach(([tx, tz]) => mobs.push(createMob({ x: tx, z: tz }, 'black_market_thug')));

    // 第二座山（青雲古鐘峰山路）10 隻 500 血 / 100 傷青雲山妖狼！
    for (let i = 0; i < 10; i++) {
      const wz = -872 - i * 9.5;
      const cx = world.getBellTrailCenterX ? world.getBellTrailCenterX(wz) : 0;
      const side = (i % 2 === 0 ? -1 : 1) * (4.0 + (i % 3) * 2.0);
      mobs.push(createMob({ x: cx + side, z: wz }, 'mountain_wolf_ch2'));
    }

    // 第二章青雲水鄉運河碼頭 12 隻水鬼（600 血 / 100 傷 / 地板製造緩速水攤，集中於 z: -1084..-1148 絕不干擾鐵掌翻江！）
    const waterGhostSpots = [
      [-14, -1086], [14, -1086], [-20, -1098], [20, -1098],
      [-12, -1110], [12, -1110], [-22, -1122], [22, -1122],
      [-14, -1134], [14, -1134], [-18, -1146], [18, -1146]
    ];
    waterGhostSpots.forEach(([gx, gz]) => mobs.push(createMob({ x: gx, z: gz }, 'water_ghost')));

    // 大河水域 8 隻小烏龜（1500 血 / 200 撞擊傷 / 半血潛水游上來恢復 10%~20% 血量！集中於 z: -1324..-1374，與 z=-1502 河底巨鼋拉開逾 128 米絕不干擾！）
    const turtleSpots = [
      [-18, -1324], [18, -1328], [-28, -1342], [26, -1346],
      [-16, -1358], [20, -1362], [-24, -1372], [24, -1374]
    ];
    turtleSpots.forEach(([tx, tz]) => mobs.push(createMob({ x: tx, z: tz }, 'river_turtle')));

    // 水下龍宮遺跡 10 名【水人】（2000 血 / 130 傷 / 每個都會發射水線！集中於 z: -1658..-1774 絕不干擾水人王！）
    const watermanSpots = [
      [-12, -1660], [12, -1664], [-18, -1688], [18, -1692],
      [-10, -1716], [14, -1720], [-18, -1744], [18, -1748],
      [-12, -1770], [12, -1774]
    ];
    watermanSpots.forEach(([wx, wz]) => mobs.push(createMob({ x: wx, z: wz }, 'waterman')));

    // 青雲宗外門廣場 10 名【青雲弟子】（3000 血 / 150 傷 / 打至 30% 血量會御劍飛天！）
    const discipleSpots = [
      [-16, -1972], [16, -1974], [-28, -1992], [28, -1994],
      [-14, -2010], [14, -2012], [-28, -2028], [28, -2030],
      [-16, -2046], [16, -2048]
    ];
    discipleSpots.forEach(([dx, dz]) => mobs.push(createMob({ x: dx, z: dz }, 'qingyun_disciple')));

    // 青雲宗・內門演武廣場：20 名青雲弟子（4 排 × 5 列）＋ 1 名演武小隊長（HP 10000 / 傷害 500 / 劍氣）
    const squadPassiveInit = !state.innerPlazaCleared;
    const innerRows = [-2198, -2205, -2212, -2219];
    const innerCols = [-14, -7, 0, 7, 14];
    innerRows.forEach((iz) => {
      innerCols.forEach((ix) => {
        mobs.push(createMob({ x: ix, z: iz, isInnerPlazaSquad: true, squadPassive: squadPassiveInit }, 'qingyun_disciple'));
      });
    });
    mobs.push(createMob({ x: 0, z: -2231, isInnerPlazaSquad: true, squadPassive: squadPassiveInit }, 'qingyun_captain'));

    initBoss();
    initCorpseDaoist();
    initBloodWolfKing();
    initBloodWolfGod();
    initMarketCitizens();
    initThousandFaces();
    initPoisonWidow();
    initIronPalmBoss();
    initGiantTurtleBoss();
    initWaterKingBoss();
    initZhaoWujiBoss();
    initNamelessSoulBoss();
    initArrayElderBoss();
    if (world && world.setRearWallBroken) {
      world.setRearWallBroken(Boolean(state.rearWallBroken));
    }
    if (world && world.setMarketFloorBroken) {
      world.setMarketFloorBroken(Boolean(state.marketFloorBroken));
    }
    if (world && world.setUgCeilingBroken) {
      world.setUgCeilingBroken(Boolean(state.ugCeilingBroken));
    }
    if (world && world.setInnerGateOpened) {
      world.setInnerGateOpened((state.arrayElderDefeated || 0) > 0);
    }
    if (world && world.setGreenGateAwakened) {
      const greenReady = (state.zhaoWujiDefeated || 0) > 0 || Boolean(state.zhaoShacklesBroken) || (state.arrayElderDefeated || 0) > 0;
      world.setGreenGateAwakened(greenReady);
    }
  }

  function isWorldPaused() {
    return Boolean(activeModal) || (window.Storyteller && window.Storyteller.isOpen());
  }

  let shadowFrameToggle = 0;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    shadowFrameToggle = (shadowFrameToggle + 1) & 1;
    if (renderer && shadowFrameToggle === 0) {
      renderer.shadowMap.needsUpdate = true;
    }

    if (gameStarted) {
      if (bossDefeatAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.45, simElapsed, player.pos);
        updateBossDefeatCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (nameless10800Anim.active) {
        simElapsed += dt;
        world.update(dt * 0.45, simElapsed, player.pos);
        updateNameless10800Cutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (waterTransitionAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.65, simElapsed, player.pos);
        updateWaterTransitionCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (zhaoDeathAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.45, simElapsed, player.pos);
        updateZhaoWujiDeathCutscene(dt, simElapsed);
        updateZhaoWujiBoss(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (fountainOraAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.4, simElapsed, player.pos);
        updateFountainOraCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (tribulationAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.4, simElapsed, player.pos);
        updateTribulationCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (pillEnrageAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.4, simElapsed, player.pos);
        updatePillEnrageCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (ceilingSmashAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.5, simElapsed, player.pos);
        updateCeilingSmashCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (widowExec.active) {
        simElapsed += dt;
        world.update(dt * 0.4, simElapsed, player.pos);
        updateWidowConfessionCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (ghostExec.active) {
        simElapsed += dt;
        world.update(dt * 0.4, simElapsed, player.pos);
        updateGhostExecutionCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (floorSmashAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.5, simElapsed, player.pos);
        updateFloorSmashCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (wolfExec.active) {
        simElapsed += dt;
        world.update(dt * 0.4, simElapsed, player.pos);
        updateWolfExecutionCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (wallPunchAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.5, simElapsed, player.pos);
        updateRearWallPunchCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (shackleAnim.active) {
        simElapsed += dt;
        world.update(dt * 0.5, simElapsed, player.pos);
        updateFirstShackleBreakCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (bossExec.active) {
        simElapsed += dt;
        world.update(dt * 0.4, simElapsed, player.pos);
        updateBossExecutionCutscene(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        render2DOverlay(dt);
      } else if (!isWorldPaused()) {
        simElapsed += dt;
        world.update(dt, simElapsed, player.pos);
        updatePlayer(dt, simElapsed);
        updateMobs(dt, simElapsed);
        updateBoss(dt, simElapsed);
        updateCorpseDaoistAndSummons(dt, simElapsed);
        updateBloodWolfKing(dt, simElapsed);
        updateBloodWolfGod(dt, simElapsed);
        updatePlayerBloodQiStorm(dt);
        updateMarketCitizens(dt, simElapsed);
        updateThousandFaces(dt, simElapsed);
        updatePoisonWidow(dt, simElapsed);
        updateIronPalmBoss(dt, simElapsed);
        updateGiantTurtleBoss(dt, simElapsed);
        updateWaterKingBoss(dt, simElapsed);
        updateZhaoWujiBoss(dt, simElapsed);
        updateNamelessSoulBoss(dt, simElapsed);
      updateArrayElderBoss(dt, simElapsed);
      if (player.meshData && player.meshData.pAxeBladeMat && isPlayerWieldingPanguAxe()) {
        player.meshData.pAxeBladeMat.color.setHSL((simElapsed * 0.45) % 1, 1.0, 0.65);
        player.meshData.pAxeBladeMat.emissive.setHSL(((simElapsed * 0.45) + 0.5) % 1, 1.0, 0.5);
      }
        updatePlayerTridentBoomerang(dt);
        updatePlayerWaterBeam(dt);
        updateAllyZombies(dt, simElapsed);
        updateIronPrisonsAndEnemyProjectiles(dt, simElapsed);
        updateGoldBlockSkill(dt, simElapsed);
        updateProjectilesAndVfx(dt, simElapsed);
        updateCamera(dt);
        render2DOverlay(dt);
        hudSyncTimer += dt;
        if (hudSyncTimer >= 0.08) {
          hudSyncTimer = 0;
          updateHUD();
        }
      } else {
        // 開啟修煉面板、行囊裝備或重看序章時，外界時間完全暫停（怪物、Boss蓄力、技能、特效全凍結）
        render2DOverlay(0);
      }
    } else {
      simElapsed += dt;
      world.update(dt, simElapsed);
      const a = simElapsed * 0.12;
      camera.position.set(Math.sin(a) * 52, 26, 48 + Math.cos(a) * 44);
      camera.lookAt(0, 4, 24);
    }

    renderer.render(scene, camera);
  }

  function startGameplay() {
    if (gameStarted) return;
    gameStarted = true;
    AUDIO.unlock();
    document.getElementById('hud').classList.remove('hidden');
    renderSkillBarSlots();
    updateHUD();
    updateSaveButtonUI();
    showToast('新開局已就緒！按 K 開啟能力背包（最多裝 5 個能力），按 P 可手動存檔／讀檔。', 'gold');
  }

  window.addEventListener('DOMContentLoaded', () => {
    // 每次重新開啟皆重置為全新進度，不自動載入舊存檔
    state = createDefaultState();
    init3D();
    bindEvents();
    window.Storyteller.init();
    window.Storyteller.open(startGameplay);
    animate();
  });
})();
