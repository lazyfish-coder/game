// ============================================================================
// 《八十一道枷鎖》核心資料、修為公式、裝備品階與隱藏世界觀架構
// ============================================================================

window.GAME_DATA = (() => {
  // --------------------------------------------------------------------------
  // 1. 說書人開場序章（嚴格貼合前置故事，不提前劇透隱藏真相）
  // --------------------------------------------------------------------------
  const PROLOGUE_CHAPTERS = [
    {
      num: '第壹回',
      en: 'PROLOGUE I · QINGSHI VILLAGE',
      title: '青石破瓦・寒門歲月',
      image: 'assets/story/chapter1_village.jpg',
      panClass: 'pan-zoom-in',
      opener: '「生於青石最偏處，寒瓦遮風不遮霜。」',
      body: '你出生在青石鎮最偏僻的破瓦房裡。父親長年臥病在床，母親靠替人漿洗縫補勉強換幾口糙米，日子過得連野狗都嫌清苦。村裡人見了你家，總免不了嘆一口氣。',
      highlight: '那時的你以為，這輩子最大的願望，不過是讓爹娘吃上一頓飽飯。'
    },
    {
      num: '第貳回',
      en: 'PROLOGUE II · EIGHTY-ONE GOLDEN BEAMS',
      title: '測靈神異・八十一道金光',
      image: 'assets/story/chapter2_81beams.jpg',
      panClass: 'pan-up',
      opener: '「一道萬中無一，三道大帝之姿——而你，撐爆了天地的極限。」',
      body: '十歲那年，仙門執事下山擺開測靈柱與測靈球。大多數孩子手貼上去，靈根球連半點微光都沒有。輪到你時，掌心剛一觸及球面，整顆寶珠猛然劇震嗡鳴！一道、二道、三道金光接連炸開，緊接著金光如狂潮般直貫雲霄，將半邊天空染成白晝——整整八十一道！翻遍古籍，人族最高紀錄不過五道，而你硬生生撐爆了測靈球的極限。',
      highlight: '消息如野火般傳遍修真界，各大聖地、古教與頂級宗門連夜爭搶。'
    },
    {
      num: '第參回',
      en: 'PROLOGUE III · THE CRIMSON NIGHT',
      title: '黑霧蔽月・血色長夜',
      image: 'assets/story/chapter3_massacre.jpg',
      panClass: 'pan-right',
      opener: '「沒等來接引飛舟，等來的卻是漫天火光。」',
      body: '就在測出八十一道金光的當晚，夜半時分，青石鎮被一團不知名的黑霧籠罩。沒有任何徵兆，也沒有任何活口，火光與慘叫只持續了短短半刻鐘。你在父母拼死掩護下，順著村後的枯井暗道一路狂奔，回頭望去，整個村莊已化作焦黑煉獄，村長與鄉親們全數倒在血泊之中。',
      highlight: '那一夜，天之驕子跌入泥淖，青石鎮化作死寂焦土。'
    },
    {
      num: '第肆回',
      en: 'PROLOGUE IV · OATH IN THE ASHES',
      title: '禁忌微燙・踏血問道',
      image: 'assets/story/chapter4_oath.jpg',
      panClass: 'pan-zoom-out',
      opener: '「你活下來只有一個目的——變強，讓他們血債血償。」',
      body: '此後你不敢暴露姓名，也不敢再碰任何測靈法器，只能在荒野與市井間流浪乞討、摸爬滾打。每當閉上眼，耳邊仍是那晚的火燒聲與慘叫。如今你重返破敗的青石鎮廢墟，緊握雙拳，體內那八十一道沉睡的禁忌靈根在暗夜裡隱隱發燙。而霸佔北側破廟的「野狗幫」，竟連父母留給你的唯一遺物「焦黑玉佩」也搶了去……',
      highlight: '先從奪回「焦黑玉佩」開始——練氣入道，斬盡眼前宵小！'
    }
  ];

  // --------------------------------------------------------------------------
  // 2. 修為境界與經驗曲線
  //    練氣境 1重 -> 2重：10
  //    2重 -> 3重：11 (+1)
  //    3重 -> 4重：13 (+2)
  //    4重 -> 5重：16 (+3)
  //    每次增量多 1：expRequired(lv) = 10 + (lv - 1) * lv / 2
  // --------------------------------------------------------------------------
  const REALM_STAGES = [
    '練氣境',
    '築基境',
    '金丹境',
    '元嬰境',
    '化神境',
    '煉虛境',
    '合體境',
    '大乘境',
    '渡劫境'
  ];

  const SUB_STAGES = ['初成', '小成', '穩定', '大成', '圓滿', '巔峰'];
  const LEVELS_PER_REALM = 9 * SUB_STAGES.length; // 每大境界 9 重 × 6 小階 = 54 級
  const MAX_LEVEL = REALM_STAGES.length * LEVELS_PER_REALM; // 486 級

  const MARKET_SHOP_PRICES = {
    equip: {
      common: 1000,
      rare: 5000,
      epic: 15000,
      legendary: 50000,
      mythic: 200000
    },
    bodyPillBuy: 150000,
    bodyPillSell: 100000,
    energyPillBuy: 2000,
    hpPillBuy: 3500,
    sandTornadoSkillBuy: 80000,
    sandBurrowSkillBuy: 80000,
    restaurantDishPrice: 100
  };

  // 無主之城三間特色餐館菜單（一律 100 靈石 · 單項與疊加增益皆不超過 1% · 吃太多次會吃飽！）
  const LAWLESS_RESTAURANT_MENUS = {
    roast_lamb: {
      id: 'roast_lamb',
      name: '大漠烤羊居',
      icon: '🍖',
      keeper: '烤羊老馬',
      greeting: '客官裡面請！剛出炭爐的漠北全羊外酥裡嫩，每道只要 100 靈石，吃太撐可別硬塞啊！',
      dishes: [
        { id: 'roast_lamb_leg', name: '炭烤漠北羊腿', icon: '🍖', price: 100, fullness: 1, buffs: { attackPct: 0.8 }, desc: '炭火慢烤香氣撲鼻：攻擊力 +0.8%（上限 1% · 持續 5 分鐘）' },
        { id: 'cumin_skewer', name: '孜然沙礫羊肉串', icon: '🍢', price: 100, fullness: 1, buffs: { attackPct: 0.5, speedPct: 0.4 }, desc: '爽口微辣解乏：攻擊力 +0.5%、移動速度 +0.4%（上限各 1%）' },
        { id: 'bone_broth', name: '胡楊羊骨濃湯', icon: '🍲', price: 100, fullness: 1, buffs: { hpPct: 0.8 }, desc: '溫潤滋補暖胃：最大氣血 +0.8%（上限 1% · 持續 5 分鐘）' }
      ]
    },
    noodle_tea: {
      id: 'noodle_tea',
      name: '沙海麵茶坊',
      icon: '🍜',
      keeper: '麵娘阿蘭',
      greeting: '風沙大，快進屋喝碗熱茶吃碗手拉麵！每份一律 100 靈石，小補靈氣不貪多～',
      dishes: [
        { id: 'hand_noodle', name: '西漠拉條子寬麵', icon: '🍜', price: 100, fullness: 1, buffs: { energyPct: 0.8 }, desc: '勁道十足回氣：最大能量 +0.8%（上限 1% · 持續 5 分鐘）' },
        { id: 'butter_tea', name: '雪峰鹹香酥油茶', icon: '🍵', price: 100, fullness: 1, buffs: { speedPct: 0.8 }, desc: '提神醒腦步履輕盈：移動速度 +0.8%（上限 1% · 持續 5 分鐘）' },
        { id: 'sesame_naan', name: '爐烤胡麻大饢', icon: '🫓', price: 100, fullness: 1, buffs: { hpPct: 0.6, energyPct: 0.5 }, desc: '酥脆頂飽乾糧：最大氣血 +0.6%、最大能量 +0.5%（上限各 1%）' }
      ]
    },
    drunk_ape_inn: {
      id: 'drunk_ape_inn',
      name: '醉猿酒家',
      icon: '🍶',
      keeper: '酒館老胡',
      greeting: '剛從鬥獸場看戲出來？來口醉猿釀配大鍋燉肉吧！一律 100 靈石，吃飽了可不准吐我店裡！',
      dishes: [
        { id: 'ape_wine', name: '鬥獸烈火醉猿釀', icon: '🍶', price: 100, fullness: 1, buffs: { attackPct: 0.9 }, desc: '酒香烈而不燥：攻擊力 +0.9%（上限 1% · 持續 5 分鐘）' },
        { id: 'warrior_stew', name: '角鬥士大鍋燉肉', icon: '🥘', price: 100, fullness: 1, buffs: { hpPct: 0.9 }, desc: '大塊燉肉強身：最大氣血 +0.9%（上限 1% · 持續 5 分鐘）' },
        { id: 'spice_buns', name: '秘製香辣沙肉包', icon: '🥟', price: 100, fullness: 1, buffs: { attackPct: 0.4, hpPct: 0.4, energyPct: 0.4, speedPct: 0.4 }, desc: '四味俱全小點：攻／血／能／速各 +0.4%（各項上限皆 ≤ 1%）' }
      ]
    }
  };

  const TRIBULATION_CONFIG = {
    maxShields: 9,
    strikeCount: 9,        // 每次渡劫共降下九道天雷（前八道逐步削血，第九道集中最大傷害，過程中不可回血）
    shieldCost: 100,       // 千面鬼市集：每道渡劫護盾 100 靈石
    shieldDamageMult: 0.5, // 每道減免 50% 傷害（疊乘 0.5^n）
    healPillCost: 30,      // 回春丹 30 靈石
    breakthroughXianqi: 3  // 渡劫成功額外賜予 3 點仙氣
  };

  // 九道雷劫傷害權重：前 8 道共 35%（漸強），最後第 9 道滅世神雷獨佔 65%！
  const TRIBULATION_STRIKE_WEIGHTS = [0.02, 0.025, 0.03, 0.035, 0.045, 0.055, 0.065, 0.075, 0.65];

  function getObtainableXianqiAtLevel(level) {
    const lv = Math.max(1, Math.floor(level));
    const completedBreakthroughs = Math.floor((lv - 1) / LEVELS_PER_REALM);
    const normalLevelUps = (lv - 1) - completedBreakthroughs;
    return normalLevelUps + completedBreakthroughs * TRIBULATION_CONFIG.breakthroughXianqi;
  }

  // 各大境界雷劫仙氣倍率：築基劫 0.5（砍半）→ 金丹劫 1.0（全部）→ 元嬰劫 1.5 → 化神劫 2.0 → 以此類推每大境界 +0.5
  function getTribulationXianqiMult(level) {
    const lv = Math.max(1, Math.floor(level));
    const stageIdx = Math.min(REALM_STAGES.length - 2, Math.floor((lv - 1) / LEVELS_PER_REALM));
    return 0.5 * (stageIdx + 1);
  }

  // 雷劫原始總傷害：到該境界可獲得的總仙氣數 × 境界倍率（0.5 / 1.0 / 1.5...）× 20（每點仙氣升血數值）
  function getTribulationRawDamage(level) {
    const totalXianqi = getObtainableXianqiAtLevel(level);
    const mult = getTribulationXianqiMult(level);
    return Math.max(20, Math.round(totalXianqi * mult * PLAYER_BASE.upgradeHpStep));
  }

  // 將渡劫總傷害精準拆分至九道天雷（每道扣血漸強，大部分集中在第九道，總和精準等於 totalDamage）
  function getTribulationStrikeDamages(totalDamage) {
    const total = Math.max(0, Math.round(totalDamage));
    const n = TRIBULATION_STRIKE_WEIGHTS.length;
    const arr = new Array(n).fill(0);
    if (total === 0) return arr;
    if (total < n) {
      const lastAmt = Math.max(1, Math.ceil(total * 0.6));
      arr[n - 1] = lastAmt;
      let rem = total - lastAmt;
      for (let i = n - 2; i >= 0 && rem > 0; i--) {
        arr[i] = 1;
        rem--;
      }
      return arr;
    }
    let used = 0;
    const minLast = Math.max(1, Math.min(total - (n - 1), Math.ceil(total * 0.55)));
    const maxFirst = total - minLast;
    for (let i = 0; i < n - 1; i++) {
      let d = Math.max(1, Math.round(total * TRIBULATION_STRIKE_WEIGHTS[i]));
      const slotsLeft = (n - 2) - i;
      if (used + d > maxFirst - slotsLeft) {
        d = Math.max(1, maxFirst - slotsLeft - used);
      }
      arr[i] = d;
      used += d;
    }
    arr[n - 1] = Math.max(1, total - used);
    return arr;
  }

  function getExpRequired(level) {
    const lv = Math.max(1, Math.floor(level));
    // Lv.1~10 保持原本流暢的新手節奏（10 → 55）
    if (lv <= 10) {
      return Math.round(10 + ((lv - 1) * lv) / 2);
    }
    // Lv.11 起採「三次方累進 × 大境界階梯倍率」，越往高境界修煉越困難，徹底解決後期升等越升越快的失衡！
    const stage = Math.floor((lv - 1) / LEVELS_PER_REALM); // 0=練氣, 1=築基, 2=金丹 ... 8=渡劫
    const d = lv - 10;
    const base = 55 + d * 18 + (d * d) * 1.45 + (d * d * d) * 0.036;
    const realmMult = 1.0 + stage * 0.42 + (stage * stage) * 0.18;
    return Math.round(base * realmMult);
  }

  function getRealmName(level) {
    const lv = Math.max(1, Math.floor(level));
    const idx = lv - 1;
    const stageIdx = Math.min(REALM_STAGES.length - 1, Math.floor(idx / LEVELS_PER_REALM));
    const inStage = idx - stageIdx * LEVELS_PER_REALM;
    const subLayer = Math.min(9, Math.floor(inStage / SUB_STAGES.length) + 1);
    const subStage = SUB_STAGES[Math.min(SUB_STAGES.length - 1, inStage % SUB_STAGES.length)];
    return `${REALM_STAGES[stageIdx]} ${subLayer}重・${subStage}`;
  }

  function isMajorRealmBottleneck(level) {
    const lv = Math.max(1, Math.floor(level));
    const stageIdx = Math.floor((lv - 1) / LEVELS_PER_REALM);
    return lv % LEVELS_PER_REALM === 0 && stageIdx < REALM_STAGES.length - 1;
  }

  function getNextMajorRealmName(level) {
    const lv = Math.max(1, Math.floor(level));
    const nextStageIdx = Math.min(REALM_STAGES.length - 1, Math.floor((lv - 1) / LEVELS_PER_REALM) + 1);
    return REALM_STAGES[nextStageIdx];
  }

  // --------------------------------------------------------------------------
  // 3. 玩家基礎數值與仙氣加點
  // --------------------------------------------------------------------------
  const PLAYER_BASE = {
    maxHp: 120,
    maxEnergy: 100,
    attack: 18,
    moveSpeed: 9.5,
    maxMoveSpeedMult: 7.5,             // 移動速度上限：最高為初始移速的 7.5 倍（71.25）
    hpRegen: 3.0,              // 每秒自然回血（不可用仙氣升級，可透過裝甲裝備增強）
    maxRegenRatio: 0.02,       // 回血與回能速度上限：最高為各自上限的 1/50（每秒 2%）
    minEnergyRegen: 5,         // 最低能量回復速度保底：至少 5/秒（不受前期 1/50 上限壓低）
    healSkillAmount: 25,       // 吐納療傷基礎回血（不可升級，可透過裝甲裝備增強）
    healSkillCost: 20,         // 吐納療傷耗氣
    healSkillCooldown: 8.0,    // 吐納療傷冷卻（秒）
    energyRegen: 5,            // 初始每秒回復能量速度 5
    basicAttackCost: 10,       // 每次揮劍消耗 10 能量
    skillSlashCost: 25,        // 靈氣劍芒耗氣
    skillBurstCost: 40,        // 破妄震氣耗氣
    skillMetalCost: 60,           // 【金】萬金飛刺耗氣 60
    skillMetalTotalDamage: 120,   // 初開保底總傷害 120
    skillMetalTotalMult: 4.0,     // 初開：12 顆全中 = 基礎傷害 4 倍！
    skillMetalSpikeCount: 12,     // 初開：周身召喚 12 顆小金塊刺
    skillMetalMasterTotalDamage: 250, // 大成保底總傷害 250
    skillMetalMasterTotalMult: 5.0,   // 大成：25 顆全中 = 基礎傷害 5 倍！
    skillMetalMasterSpikeCount: 25,   // 大成：周身召喚 25 顆小金塊刺
    skillMetalCooldown: 5.0,      // 冷卻 5 秒
    skillZombieCost: 130,         // 召喚殭屍消耗 130 能量
    skillZombieCooldown: 15.0,    // 召喚殭屍冷卻 15 秒
    skillZombieMasterUses: 30,    // 使用 30 次後達到大成
    skillZombieNoviceMax: 1,      // 初開：一次只能召喚 1 隻
    skillZombieMasterMax: 3,      // 大成：最多一次召喚 3 隻
    skillIronPrisonCost: 100,          // 【金・鐵陣】消耗 100 能量
    skillIronPrisonDuration: 3.0,      // 初開：困住敵人 3 秒（1 個目標）
    skillIronPrisonMasterDuration: 5.0,// 大成：最多困住 5 秒
    skillIronPrisonMasterMaxTargets: 3,// 大成：最多一次關 3 個敵人
    skillIronPrisonCooldown: 10.0,     // 冷卻 10 秒
    skillIronPrisonRadius: 4.5,        // 鐵刺圓陣半徑
    skillBlackPoisonCost: 70,          // 【黑毒粉】消耗 70 能量
    skillBlackPoisonCooldown: 12.0,    // 冷卻 12 秒
    skillBlackPoisonDuration: 6.5,     // 黑霧持續 6.5 秒
    skillBlackPoisonRadius: 9.0,       // 黑霧範圍半徑
    skillBlackPoisonDps: 25,           // 對敵人每秒造成 25 點黑毒傷害並緩速
    skillGoldBlockCost: 90,            // 【金・大金塊】消耗 90 能量
    skillGoldBlockCooldown: 9.0,       // 冷卻 9 秒
    skillGoldBlockMaxCharge: 3.0,      // 最長蓄力 3.0 秒達極限體積與 8 倍傷害
    skillGoldBlockMinMult: 1.5,        // 最短蓄力 1.5 倍基礎傷害
    skillGoldBlockMaxMult: 6.0,        // 初開滿蓄力最大傷害 = 基礎傷害的 6 倍！
    skillGoldBlockMasterMaxMult: 9.0,  // 大成滿蓄力最大傷害 = 基礎傷害的 9 倍！
    skillGoldBlockMinRadius: 3.8,      // 最小落點衝擊半徑
    skillGoldBlockMaxRadius: 10.5,     // 初開滿蓄力衝擊半徑
    skillGoldBlockMasterMaxRadius: 14.5, // 大成 9 倍體積毀滅衝擊半徑
    skillBuddhaPalmCost: 110,          // 【如來佛掌】消耗 110 能量
    skillWolfTransformCost: 60,        // 【狼變身】消耗 60 能量（死了變回原樣、冷卻 30 秒！）
    skillWolfTransformCooldown: 30.0,  // 狼變身冷卻 30 秒
    wolfFormSpeedMult: 1.48,           // 狼變身疾奔移速倍率
    wolfFormHpRatio: 0.1,              // 狼變身血量固定為玩家最大血量的十分之一（10%）
    skillBloodQiSlashCost: 95,         // 【血氣斬】消耗 95 能量
    skillBloodQiSlashCooldown: 11.0,   // 血氣斬初開冷卻 11 秒
    skillBloodQiSlashMasterCooldown: 22.0, // 血氣斬大成冷卻 22 秒（隨持續時間拉長變為兩倍）
    skillBloodQiSlashRadius: 16.5,     // 血氣斬空間連斬半徑
    skillBloodQiSlashWaves: 14,        // 基礎空間斬擊參考段數
    skillBloodQiSlashInterval: 0.13,   // 每 0.13 秒觸發一波空間血氣亂斬
    skillBloodQiSlashNoviceDur: 2.0,   // 初開持續 2.0 秒
    skillBloodQiSlashMasterDur: 10.0,  // 大成最多持續 10.0 秒
    skillBloodQiSlashMasterUses: 30,   // 使用 30 次後達大成（最多持續 10 秒）
    skillBloodQiSlashWaveMult: 0.65,   // 每段空間血斬傷害倍率
    waterWalkCostPerSec: 4.0,          // 【輕功水上飄】(H) 在大河水面奔行每秒消耗 4 能量（耗盡即溺死！）
    skillGiantWaterBladeCost: 85,      // 【大水刃】消耗 85 能量
    skillGiantWaterBladeCooldown: 8.5, // 大水刃冷卻 8.5 秒
    skillGiantWaterBladeMult: 5.5,     // 大水刃傷害倍率（基礎傷害 5.5 倍）
    skillWaterBeamCostPerSec: 100,     // 【水線】按住持續噴射，每秒消耗 100 能量
    skillWaterBeamDpsMult: 0.5,        // 【水線・初開】每秒造成基礎傷害的 0.5 倍＋擊退
    skillWaterBeamMasterDpsMult: 1.5,  // 【水線・大成】傷害變為原本 3 倍（每秒 1.5 倍基礎傷害）！
    skillWaterBeamMasterWidthScale: 2.35, // 【水線・大成】高壓水柱大幅變粗 2.35 倍！
    skillWaterBeamMasterKnockMult: 2.4,// 【水線・大成】擊退力道大幅強化 2.4 倍！
    skillWaterBeamRange: 30.0,         // 水線跟隨滑鼠最大射程 30m
    skillWaterBeamBoomRadius: 4.2,     // 水線轟擊地板連續小爆炸波及半徑 4.2m
    skillWaterBeamMasterBoomRadius: 6.2,// 【水線・大成】連爆波及半徑 6.2m
    tridentThrowOutMult: 2.4,          // 傳奇三叉戟連點兩下投擲飛出倍率
    tridentThrowReturnMult: 2.0,       // 傳奇三叉戟迴旋飛回倍率
    tridentThrowRange: 28.0,           // 傳奇三叉戟最遠投擲距離 28m
    tridentThrowCooldown: 1.6,         // 傳奇三叉戟迴旋投擲冷卻 1.6s
    skillBuddhaPalmCooldown: 12.0,     // 冷卻 12 秒
    skillBuddhaPalmMult: 6.5,          // 玩家如來佛掌傷害倍率
    skillBuddhaPalmRadius: 16.0,       // 玩家如來佛掌巨掌衝擊半徑
    skillHeavenSplitCost: 500,         // 【一劍開天】消耗 500 能量（究極劍冢大招！）
    skillHeavenSplitCooldown: 30.0,    // 【一劍開天】冷卻 30 秒
    skillHeavenSplitMult: 10.0,        // 【一劍開天】傷害為基礎攻擊的 10 倍！
    skillHeavenSplitRadius: 22.0,      // 【一劍開天】終極開天爆炸半徑 22m
    dashCost: 15,                      // 瞬步耗氣
    upgradeAttackStep: 5,      // 1點仙氣：基礎傷害 +5
    upgradeHpStep: 20,         // 1點仙氣：血量 +20
    upgradeEnergyStep: 20,     // 1點仙氣：能量 +20
    upgradeEnergyRegenStep: 2  // 1點仙氣：能量回復速度 +2/秒
  };

  // --------------------------------------------------------------------------
  // 4. 裝備系統（四種部位 + 五大品階 + 合成 + 分解）
  // --------------------------------------------------------------------------
  const EQUIP_SLOTS = {
    weapon:    { key: 'weapon',    name: '武器', icon: '⚔️', statKey: 'attack',    statLabel: '攻擊力' },
    armor:     { key: 'armor',     name: '裝甲', icon: '🛡️', statKey: 'maxHp',     statLabel: '血量與回血' },
    accessory: { key: 'accessory', name: '飾品', icon: '📿', statKey: 'maxEnergy', statLabel: '能量上限' },
    boots:     { key: 'boots',     name: '戰靴', icon: '🥾', statKey: 'moveSpeed', statLabel: '移動速度' }
  };

  const SLOT_KEYS = ['weapon', 'armor', 'accessory', 'boots'];

  const RARITIES = {
    common: {
      key: 'common',
      name: '普通',
      tier: 1,
      minBonus: 5,
      maxBonus: 10,
      color: '#d8d4c8',
      glow: 'rgba(216, 212, 200, 0.35)',
      decomposeExp: 2
    },
    rare: {
      key: 'rare',
      name: '稀有',
      tier: 2,
      minBonus: 10,
      maxBonus: 15,
      color: '#5ec8ff',
      glow: 'rgba(94, 200, 255, 0.45)',
      decomposeExp: 4
    },
    epic: {
      key: 'epic',
      name: '史詩',
      tier: 3,
      minBonus: 20,
      maxBonus: 35,
      color: '#c77dff',
      glow: 'rgba(199, 125, 255, 0.55)',
      decomposeExp: 10
    },
    legendary: {
      key: 'legendary',
      name: '傳說',
      tier: 4,
      minBonus: 40,
      maxBonus: 50,
      color: '#ffbe3d',
      glow: 'rgba(255, 190, 61, 0.65)',
      decomposeExp: 22
    },
    mythic: {
      key: 'mythic',
      name: '神話',
      tier: 5,
      minBonus: 60,
      maxBonus: 80,
      color: '#ff5263',
      glow: 'rgba(255, 82, 99, 0.75)',
      decomposeExp: 45
    },
    artifact: {
      key: 'artifact',
      name: '神器',
      tier: 6,
      minBonus: 100,
      maxBonus: 120,
      color: '#ff79e8',
      glow: 'rgba(110, 245, 255, 0.9)',
      isRainbow: true,
      decomposeExp: 100
    },
    ice_special: {
      key: 'ice_special',
      name: '特級・冰特種',
      tier: 7,
      minBonus: 155,
      maxBonus: 185,
      color: '#8cf4ff',
      glow: 'rgba(125, 249, 255, 0.95)',
      isIceSpecial: true,
      decomposeExp: 180
    },
    fire_special: {
      key: 'fire_special',
      name: '特級・火',
      tier: 7,
      minBonus: 165,
      maxBonus: 195,
      color: '#ff6a2b',
      glow: 'rgba(255, 106, 43, 0.96)',
      isFireSpecial: true,
      decomposeExp: 200
    },
    // 第二部專武：一把一種元素、一種顏色（樣式在 css/style.css 的 rarity-sp_*，外觀色表在 entities3d.js）
    sp_blade: { key: 'sp_blade', name: '特級・刀', tier: 7, minBonus: 300, maxBonus: 330, color: '#ff5a3c', glow: 'rgba(255, 90, 60, 0.95)', isSpecial: true, decomposeExp: 260 },
    sp_ice: { key: 'sp_ice', name: '特級・冰', tier: 7, minBonus: 300, maxBonus: 340, color: '#6fd4ff', glow: 'rgba(111, 212, 255, 0.95)', isSpecial: true, decomposeExp: 260 },
    sp_fire: { key: 'sp_fire', name: '特級・火', tier: 7, minBonus: 320, maxBonus: 360, color: '#ff8a2a', glow: 'rgba(255, 138, 42, 0.95)', isSpecial: true, decomposeExp: 260 },
    sp_sword: { key: 'sp_sword', name: '特級・劍', tier: 7, minBonus: 340, maxBonus: 380, color: '#93a8ff', glow: 'rgba(147, 168, 255, 0.95)', isSpecial: true, decomposeExp: 260 },
    sp_stone: { key: 'sp_stone', name: '特級・石', tier: 7, minBonus: 360, maxBonus: 400, color: '#f0b44e', glow: 'rgba(240, 180, 78, 0.95)', isSpecial: true, decomposeExp: 260 },
    sp_jie: { key: 'sp_jie', name: '特級・界', tier: 7, minBonus: 400, maxBonus: 460, color: '#5cf0cc', glow: 'rgba(92, 240, 204, 0.95)', isSpecial: true, decomposeExp: 300 },
    sp_time: { key: 'sp_time', name: '特級・時', tier: 7, minBonus: 440, maxBonus: 480, color: '#ffe9b0', glow: 'rgba(255, 226, 150, 0.95)', isSpecial: true, decomposeExp: 340 },
    sp_space: { key: 'sp_space', name: '特級・空', tier: 7, minBonus: 460, maxBonus: 500, color: '#b0a2ff', glow: 'rgba(150, 132, 255, 0.95)', isSpecial: true, decomposeExp: 340 },
    sp_ruin: { key: 'sp_ruin', name: '特級・滅', tier: 7, minBonus: 480, maxBonus: 520, color: '#ff4a5c', glow: 'rgba(255, 40, 64, 0.95)', isSpecial: true, decomposeExp: 360 },
    sp_fate: { key: 'sp_fate', name: '特級・命', tier: 7, minBonus: 500, maxBonus: 540, color: '#c8fff0', glow: 'rgba(150, 255, 226, 0.95)', isSpecial: true, decomposeExp: 380 },
    sp_chaos: { key: 'sp_chaos', name: '特級・開天', tier: 7, minBonus: 580, maxBonus: 640, color: '#f6f0ff', glow: 'rgba(255, 214, 140, 0.98)', isSpecial: true, decomposeExp: 420 }
  };

  const GEAR_NAMES = {
    weapon: {
      common: ['生鏽柴刀', '青石鐵劍', '破舊短刃', '流寇彎刀'],
      rare: ['淬火青鋒', '寒鐵長劍', '青竹靈刃', '斬風鋼劍'],
      epic: ['玄煞斷鋼劍', '紫霄靈劍', '血紋重鋒', '幽冥碎石刃'],
      legendary: ['金闕破雲劍', '太乙赤霄劍', '龍淵古鋒'],
      mythic: ['道源斬劫劍', '九霄太初神鋒']
    },
    armor: {
      common: ['補丁布衣', '粗麻護胸', '流寇皮甲', '舊棉道袍'],
      rare: ['青雲藤甲', '玄鐵軟甲', '靈絲道衣', '鎮石護鎧'],
      epic: ['紫紋玄鱗甲', '煞骨戰袍', '幽影護心鎧', '雲霄法衣'],
      legendary: ['鎏金護道甲', '天罡伏魔鎧', '太清寶衣'],
      mythic: ['混沌不滅道袍', '九劫玄黃神甲']
    },
    accessory: {
      common: ['粗石吊墜', '舊銅平安扣', '枯木護符', '青繩鈴鐺'],
      rare: ['聚氣青玉', '寒泉珠串', '微光靈石墜', '玄鐵戒指'],
      epic: ['紫府養神珮', '幽冥聚靈珠', '玄霄道紋環'],
      legendary: ['金烏暖玉', '太極乾坤佩', '天機靈韻墜'],
      mythic: ['太初道源印', '九天星辰神珮']
    },
    boots: {
      common: ['草編行履', '破舊布靴', '青石草鞋', '粗皮短靴'],
      rare: ['疾風布履', '靈鹿軟靴', '踏青雲履', '輕身鐵靴'],
      epic: ['追影紫雲靴', '踏煞疾風履', '浮光靈步靴'],
      legendary: ['縮地金紋靴', '御風凌霄履', '流光踏星靴'],
      mythic: ['瞬空步虛神履', '九霄追日道靴']
    }
  };

  // 特殊唯一遺物：焦黑玉佩（無法刪除、日後可隨進度覺醒變強）
  function createScorchedJadePendant() {
    return {
      id: 'relic_scorched_jade',
      name: '焦黑玉佩',
      slot: 'accessory',
      rarity: 'epic',
      bonus: 35,
      synthLevel: 0,
      locked: true,
      isRelic: true,
      upgradeable: true,
      desc: '父母拚死留下的唯一遺物。玉面雖被那夜大火燻黑，貼近胸口時卻隱隱傳來溫熱脈動，彷彿與體內沉睡的某種力量互相呼應。無法分解或刪除，日後可繼續變強。'
    };
  }

  // 專屬傳說級仙劍：擊敗「漕幫大當家・鐵掌翻江」後獲得
  function createFanjiangLegendarySword() {
    return {
      id: `legend_fanjiang_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      slot: 'weapon',
      name: '翻江鎮雲劍',
      rarity: 'legendary',
      bonus: 50,
      synthLevel: 0,
      locked: false,
      isRelic: false,
      upgradeable: false,
      desc: '擊敗漕幫大當家・鐵掌翻江奪得的傳說級仙劍，劍身銘刻青雲宗秘紋，攻擊力 +50%。'
    };
  }

  // 專屬傳奇武器：擊敗水下小 Boss「水人王」後獲得【海皇・傳奇三叉戟】（連點兩下左鍵可投擲並自動迴旋飛回！）
  function createLegendaryWaterTrident() {
    return {
      id: 'relic_water_trident',
      slot: 'weapon',
      name: '海皇・傳奇三叉戟',
      rarity: 'legendary',
      bonus: 50,
      synthLevel: 0,
      locked: true,
      isRelic: true,
      isTrident: true,
      upgradeable: false,
      desc: '擊敗水下龍宮小 Boss【水人王】奪得的傳奇三叉戟（攻擊 +50%）。裝備後快速連點滑鼠左鍵兩下（或連按空白鍵兩下），即可將三叉戟猛力擲出貫穿沿途敵人並自動迴旋飛回手中！'
    };
  }

  let _uidSeq = 1;
  function makeGearId() {
    return `gear_${Date.now().toString(36)}_${(_uidSeq++).toString(36)}`;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function rollEquipment(rarityKey, forcedSlot) {
    const r = RARITIES[rarityKey] || RARITIES.common;
    const slot = forcedSlot || SLOT_KEYS[randInt(0, SLOT_KEYS.length - 1)];
    const pool = GEAR_NAMES[slot][r.key] || GEAR_NAMES[slot].mythic; // 神器、特級沒有隨機名單，借神話的
    const name = pool[randInt(0, pool.length - 1)];
    const bonus = randInt(r.minBonus, r.maxBonus);
    return {
      id: makeGearId(),
      name,
      slot,
      rarity: r.key,
      bonus,
      synthLevel: 0,
      locked: false,
      isRelic: false,
      upgradeable: false,
      desc: `${r.name}品階${EQUIP_SLOTS[slot].name}，可提升${EQUIP_SLOTS[slot].statLabel} +${bonus}%。`
    };
  }

  // 小怪掉落：有機會獲得普通或稀有（5~15%）
  function rollMobDrop() {
    if (Math.random() > 0.58) return null;
    const rarityKey = Math.random() < 0.72 ? 'common' : 'rare';
    return rollEquipment(rarityKey);
  }

  // Boss 掉落：95% 史詩 / 4% 傳說 / 1% 神話
  function rollBossDrop() {
    const roll = Math.random() * 100;
    let rarityKey = 'epic';
    if (roll < 1) {
      rarityKey = 'mythic';
    } else if (roll < 5) {
      rarityKey = 'legendary';
    }
    return rollEquipment(rarityKey);
  }

  // 分解裝備可獲得的經驗值
  function getDecomposeExp(item) {
    const r = RARITIES[item.rarity] || RARITIES.common;
    return r.decomposeExp + (item.synthLevel || 0) * 2;
  }

  // --------------------------------------------------------------------------
  // 5. 敵人與第一隻 Boss 設定（精確數值）
  // --------------------------------------------------------------------------
  const ENEMIES = {
    gang_thug: {
      id: 'gang_thug',
      name: '幫派小弟',
      title: '野狗幫外圍流寇',
      maxHp: 100,
      damage: 20,
      attackCooldown: 2.0,
      exp: 3,
      moveSpeed: 4.4,
      aggroRange: 13,
      attackRange: 2.5,
      leashRange: 26,
      respawnTime: 11
    },
    street_punk: {
      id: 'street_punk',
      name: '小混混',
      title: '村口遊手好閒惡徒',
      maxHp: 100,
      damage: 20,
      attackCooldown: 2.0,
      exp: 3,
      moveSpeed: 4.5,
      aggroRange: 13,
      attackRange: 2.5,
      leashRange: 28,
      respawnTime: 11
    },
    risen_corpse: {
      id: 'risen_corpse',
      name: '死屍',
      title: '腐屍道人煉製活屍',
      maxHp: 100,
      damage: 20,
      attackCooldown: 2.0,
      exp: 2,
      moveSpeed: 3.9,
      aggroRange: 45,
      attackRange: 2.4,
      leashRange: 65,
      respawnTime: 0
    },
    boss_corpse_daoist: {
      id: 'boss_corpse_daoist',
      name: '腐屍道人',
      shortName: '腐屍道人',
      title: '亂葬崗精英邪修',
      maxHp: 3750,
      exp: 60,
      moveSpeed: 5.2,
      aggroRange: 22,
      leashRange: 62,
      retreatHitThreshold: 5, // 被玩家攻擊超過 5 下觸發後撤跳
      skills: {
        summonCorpses: {
          name: '死屍起棺',
          chargeTime: 1.1,
          count: 3,
          corpseHp: 100,
          corpseDamage: 24
        },
        toxicMiasma: {
          name: '迂腐死屍・迷昏臭氣',
          chargeTime: 0.9,
          radius: 8.5,
          duration: 7.0,
          dps: 6,
          debuffDuration: 3.5
        },
        boxingCombo: {
          name: '奪寶身法・三連組合拳',
          windup: 0.42,
          punchDamage: 36, // 右勾 36 / 左勾 36 / 上勾 36
          reach: 4.3
        },
        backflipRetreat: {
          name: '後撤跳',
          distance: 12.5,
          duration: 0.48
        }
      }
    },
    mountain_wolf: {
      id: 'mountain_wolf',
      name: '黑風惡狼',
      title: '黑風林山路野狼',
      maxHp: 200,
      damage: 50,
      attackCooldown: 1.8,
      exp: 8,
      moveSpeed: 5.8,
      aggroRange: 20,
      attackRange: 3.2,
      leashRange: 34,
      respawnTime: 14,
      leapHitThreshold: 2, // 被攻擊兩下後立即跳開
      leapDistance: 7.5
    },
    black_market_thug: {
      id: 'black_market_thug',
      name: '黑市小弟',
      title: '地下黑市瞬身打手',
      maxHp: 200,           // 數值與黑風惡狼相同：200 血 / 50 傷
      damage: 50,
      attackCooldown: 1.8,
      exp: 8,
      moveSpeed: 5.8,
      aggroRange: 17,
      attackRange: 3.2,
      leashRange: 26,
      respawnTime: 14,
      blinkCooldown: 4.6    // 專屬能力：瞬身至目標身後突襲
    },
    mountain_wolf_ch2: {
      id: 'mountain_wolf_ch2',
      name: '青雲山妖狼',
      title: '青雲古鐘峰兇猛山狼',
      maxHp: 500,           // 第二座山山路惡狼：500 血 / 100 傷
      damage: 100,
      attackCooldown: 1.75,
      exp: 22,
      moveSpeed: 6.1,
      aggroRange: 20,
      attackRange: 3.3,
      leashRange: 34,
      respawnTime: 14,
      leapHitThreshold: 2,  // 被攻擊兩下後跳開
      leapDistance: 7.5
    },
    water_ghost: {
      id: 'water_ghost',
      name: '水鬼',
      title: '青雲水鄉怨靈水怪',
      maxHp: 600,           // 第二章水鄉小怪：600 血 / 100 傷 / 製造緩速水攤
      damage: 100,
      attackCooldown: 1.85,
      exp: 28,
      moveSpeed: 5.4,
      aggroRange: 20,
      attackRange: 3.3,
      leashRange: 34,
      respawnTime: 15,
      puddleCooldown: 6.0,
      puddleRadius: 5.2,
      puddleDuration: 7.5,
      puddleSlowMult: 0.45
    },
    river_turtle: {
      id: 'river_turtle',
      name: '大河小烏龜',
      title: '大河水域千年靈龜幼體',
      maxHp: 1500,          // 血量 1500
      damage: 200,          // 傷害 200（撞擊）
      attackCooldown: 2.1,
      exp: 44,
      moveSpeed: 5.0,
      aggroRange: 24,
      attackRange: 3.4,
      leashRange: 46,
      respawnTime: 22,
      ramSpeed: 15.5,
      diveDuration: 1.7,
      healMinPct: 0.10,     // 血量剩一半時潛下去游上來恢復 10%~20% 血量！
      healMaxPct: 0.20,
      diveCooldown: 20.0
    },
    ancient_water_soul: {
      id: 'ancient_water_soul',
      name: '萬古亡魂',
      title: '河底巨鼋石碑喚出的上古水魂',
      maxHp: 3000,          // 血量 3000
      damage: 200,          // 傷害 200
      attackCooldown: 2.0,
      exp: 58,
      moveSpeed: 5.8,
      aggroRange: 46,
      attackRange: 3.6,
      leashRange: 72
    },
    boss_giant_turtle: {
      id: 'boss_giant_turtle',
      name: '河底巨鼋',
      shortName: '河底巨鼋',
      title: '背負上古石碑的千年老龜 · 大河水域野外 Boss',
      maxHp: 37500,         // 血量 37500
      exp: 600,
      moveSpeed: 4.5,
      aggroRange: 38,
      leashRange: 96,
      skills: {
        ancientSoul: {
          name: '萬古亡魂',
          chargeTime: 0.85,
          maxActive: 2
        },
        waterBlades: {
          name: '三十連水刃',
          chargeTime: 0.65,
          totalCount: 30,     // 共 30 個水刃
          damagePerBlade: 120,// 一刀 120 傷
          interval: 0.095,
          speed: 32
        },
        fountainOra: {
          name: '大噴泉・千古水神歐拉連打',
          stompWindup: 0.9,   // 舉起雙前足蓄力前搖 0.9 秒，拍下水面才引動紅圈與噴泉！
          telegraphTime: 0.2, // 紅圈出現 0.2 秒後大噴泉爆發！
          radius: 4.8,
          totalDamage: 1080   // 總傷害 1080！
        },
        giantWaterBlade: {
          name: '大水刃',
          chargeTime: 0.9,
          damage: 840,        // 一刀 840 傷（水刃體積十倍！）
          speed: 28,
          hitRadius: 5.4
        },
        tsunami: {
          name: '滔天海嘯',
          chargeTime: 1.05,
          maxRadius: 38.0,
          expandSpeed: 28.0,
          damage: 384,        // 未衝刺閃躲即打飛玩家！
          knockbackDist: 22.0
        }
      }
    },
    boss_iron_palm: {
      id: 'boss_iron_palm',
      name: '漕幫大當家・鐵掌翻江',
      shortName: '鐵掌翻江',
      title: '青雲水鄉・漕幫大當家',
      maxHp: 25000,
      exp: 520,
      moveSpeed: 6.0,
      aggroRange: 32,
      leashRange: 84,
      enrageHpRatio: 0.2,   // 剩餘 20% 血量觸發嗑藥變強動畫：攻/速/攻速全部 2 倍！
      retreatHitThreshold: 6,
      skills: {
        ironPalmRiver: {
          name: '鐵掌翻江',
          windup: 0.56,
          palmDamage: 600,  // 本身掌擊傷害 600
          windDamage: 120,  // 推出的狂風波傷害 120
          palmReach: 5.6,
          windSpeed: 28,
          windRange: 32
        },
        myriadSwords: {
          name: '萬劍歸宗',
          chargeTime: 1.0,
          swordCount: 81,   // 召喚 81 把劍在他身後射向玩家
          damagePerSword: 36,
          speed: 38
        },
        backflipRetreat: {
          name: '翻江後撤跳',
          distance: 13.0,
          duration: 0.44
        },
        blinkIronPalm: {
          name: '瞬身・鐵掌翻江',
          delayAfterBlink: 0.36,
          palmDamage: 600,
          windDamage: 120,
          palmReach: 5.8
        },
        buddhaPalm: {
          name: '如來佛掌',
          leapDuration: 0.72,
          hoverDuration: 0.75,
          slamDuration: 1.45,
          radius: 30.0,     // 毒寡婦黑霧 (20m) 的 1.5 倍！
          damage: 840
        },
        hundredPalms: {
          name: '百掌朝宗',
          chargeTime: 0.85,
          count: 20,        // 生成於玩家周圍一圈 20 個小掌印
          damagePerPalm: 36,
          ringRadius: 9.5,
          speed: 24
        }
      }
    },
    boss_poison_widow: {
      id: 'boss_poison_widow',
      name: '百毒門外門執事・毒寡婦',
      shortName: '毒寡婦',
      title: '地下百毒派區域守關執事',
      maxHp: 17000,
      exp: 320,
      moveSpeed: 6.4,
      aggroRange: 28,
      leashRange: 72,
      retreatHitThreshold: 5,
      skills: {
        flyingVenom: {
          name: '飛毒・落劍',
          chargeTime: 0.44,
          speed: 48,
          damage: 90,         // 專打御劍空中目標，命中即強行射落！
          cooldown: 4.0
        },
        poisonWind: {
          name: '蝕骨毒風',
          chargeTime: 1.05,   // 吹襲前蓄力預警，玩家須按衝刺 (Shift/空白鍵) 閃躲
          sweepDuration: 0.72,
          radius: 36.0,
          dps: 36,            // 未按衝刺閃躲：每秒扣 36 血
          debuffDuration: 5.0
        },
        throwingDaggers: {
          name: '十連毒飛刀',
          windup: 0.52,
          count: 10,          // 射出 10 把毒飛刀
          damage: 36,         // 每把直接傷害 36
          dotDps: 6,          // 每把附加持續傷害 6/秒
          dotDuration: 5.0,
          speed: 32
        },
        giantBlackMist: {
          name: '百毒黑霧',
          chargeTime: 0.72,
          radius: 20.0,       // 千面鬼 (10m) 的兩倍範圍！
          duration: 8.5,
          dps: 18
        },
        shadowBlinkBlast: {
          name: '瞬身・黑氣貫背',
          delayAfterBlink: 0.3, // 瞬身至玩家背後 0.3 秒後射出黑氣
          damage: 180,          // 傷害 180
          reach: 8.2
        },
        backflipRetreat: {
          name: '毒影後撤跳',
          distance: 12.0,
          duration: 0.42
        },
        comboPunch: {
          name: '百毒連環組合拳',
          windup: 0.34,
          punchDamage: 96,    // 一拳傷害 96（三連拳）
          reach: 4.8
        }
      }
    },
    boss_thousand_faces: {
      id: 'boss_thousand_faces',
      name: '黑市情報販・千面鬼',
      shortName: '千面鬼',
      title: '地下黑市情報頭子',
      maxHp: 13750,
      exp: 220,
      moveSpeed: 6.2,
      aggroRange: 28,
      leashRange: 74,
      skills: {
        disguise: {
          name: '千面變身',
          duration: 4.2,
          ambushDamage: 114,
          reach: 4.2
        },
        blackPoisonPowder: {
          name: '黑毒粉・屠村黑霧',
          chargeTime: 0.75,
          radius: 10.0,
          duration: 7.5,
          dps: 18,          // 每秒扣 18 血量 + 緩速
          debuffDuration: 3.0,
          slowMult: 0.52
        },
        doubleRetreat: {
          name: '雙重後撤跳',
          hops: 2,          // 連續後撤跳兩次
          hopDistance: 9.5,
          hopDuration: 0.34
        },
        swordTripleSlash: {
          name: '拔劍・三連斬',
          windup: 0.34,
          damage: 96,       // 每一劍傷害 96
          reach: 4.8
        },
        vanishPierce: {
          name: '鬼影消失・背後穿刺',
          vanishDuration: 1.8,   // 消失幾秒後出現在背後
          delayAfterAppear: 0.3, // 0.3 秒後刺穿玩家
          damage: 132,
          reach: 4.6
        }
      }
    },
    summoned_blood_wolf: {
      id: 'summoned_blood_wolf',
      name: '血狼神召喚狼',
      maxHp: 200,
      damage: 50,
      attackCooldown: 2.0,
      exp: 6,
      moveSpeed: 6.4,
      aggroRange: 34,
      attackRange: 3.1,
      leashRange: 44
    },
    boss_blood_wolf_god: {
      id: 'boss_blood_wolf_god',
      name: '血狼神',
      shortName: '血狼神',
      title: '黑風山隱藏洞府妖神',
      maxHp: 19000,
      exp: 360,
      moveSpeed: 8.0,
      aggroRange: 44,
      leashRange: 88,
      retreatHitThreshold: 5,
      skills: {
        bloodQiSlash: {
          name: '血氣斬・萬刃裂空',
          chargeTime: 0.72,
          duration: 2.3,
          interval: 0.21,   // 整個空間被瘋狂斬擊（約 11 連斬）
          radius: 42.0,
          damagePerSlash: 48 // 一劍傷害 48
        },
        blinkAvatarPounce: {
          name: '瞬身・血狼法相下撲',
          delayAfterBlink: 0.2, // 瞬身到玩家背後 0.2 秒後法相下撲！
          damage: 480,          // 傷害 480
          radius: 8.5
        },
        demonicBloodSlash: {
          name: '普攻・魔血斬',
          windup: 0.44,
          reach: 9.2,
          damage: 600,          // 一下傷害 600
          bleedDps: 24,         // 持續扣血 24 滴/秒
          bleedDuration: 10.0   // 持續 10 秒
        },
        backflipRetreat: {
          name: '血影後撤跳',
          distance: 18.0,
          duration: 0.44
        },
        summonWolfPack: {
          name: '召喚狼群',
          chargeTime: 0.8,
          count: 10,            // 召喚 10 隻狼！
          maxActive: 10
        },
        frenzyBite: {
          name: '疾影撕咬',
          runDuration: 1.55,    // 快速跑來跑去製造血影殘象
          biteWindup: 0.22,
          reach: 5.5,
          damage: 660,          // 最後到玩家面前一口咬下 660 傷害
          bleedDps: 24,         // 24 滴持續扣血
          bleedDuration: 10.0   // 持續 10 秒
        },
        skyRend: {
          name: '血神墜劍爪',
          chargeTime: 0.48,     // 發現玩家御劍立即蓄力飛撲！
          flightTime: 0.36,     // 凌空飛躍拍落飛劍
          damage: 504,          // 傷害 504 ＋ 強制擊落飛劍 ＋ 10 秒流血
          radius: 8.8,
          bleedDps: 24,
          bleedDuration: 10.0,
          cooldown: 3.0
        }
      }
    },
    boss_blood_wolf_king: {
      id: 'boss_blood_wolf_king',
      name: '血狼王',
      shortName: '血狼王',
      title: '黑風林深處野外妖獸霸主',
      maxHp: 7500,
      exp: 120,
      moveSpeed: 6.4,
      aggroRange: 28,
      leashRange: 54,
      skills: {
        bloodClawCombo: {
          name: '血爪三連擊',
          chargeTime: 0.7,
          waveCount: 3,
          damage: 108,  // 三道血爪痕朝玩家飛來，每道傷害 108
          speed: 29
        },
        bloodClawBasic: {
          name: '普攻・血爪',
          windup: 0.45,
          reach: 6.4,   // 普通狼 3.2m 的兩倍範圍！
          damage: 84
        },
        shadowBlink: {
          name: '瞬身',
          delayAfterBlink: 0.4, // 化為殘影到背後，0.4 秒後打出一擊
          damage: 78,
          reach: 4.8
        },
        skyClaw: {
          name: '天爪',
          chargeTime: 0.48,
          flightTime: 0.42,
          damage: 96,
          radius: 5.2
        }
      }
    },
    boss_scar_liu: {
      id: 'boss_scar_liu',
      name: '野狗幫幫主・刀疤劉',
      shortName: '刀疤劉',
      title: '荒山破廟霸主',
      maxHp: 1500,
      exp: 28,
      moveSpeed: 4.1,
      aggroRange: 19,
      leashRange: 26,
      skills: {
        heavySlam: {
          name: '裂地重斬',
          chargeTime: 0.7,
          damage: 60,
          radius: 7.2,
          cooldown: 3.4
        },
        whirlwind: {
          name: '拖劍狂風斬',
          chargeTime: 1.0,
          damage: 72,
          radius: 6.4,
          cooldown: 3.8
        },
        leapCrush: {
          name: '霸王大跳重壓',
          chargeTime: 1.5,
          flightTime: 0.52,
          damage: 84,
          radius: 6.8,
          cooldown: 4.5
        }
      }
    },
    waterman: {
      id: 'waterman',
      name: '水人',
      maxHp: 2000,
      damage: 130,
      attackCooldown: 2.4,
      exp: 95,
      moveSpeed: 4.6,
      aggroRange: 24,
      leashRange: 38,
      attackRange: 17.5,
      beamWindup: 0.55,
      beamDuration: 1.05,
      beamRange: 20.0
    },
    boss_water_king: {
      id: 'boss_water_king',
      name: '水下霸主・水人王',
      shortName: '水人王',
      title: '水下龍宮遺跡小 Boss',
      maxHp: 6250,
      exp: 420,
      moveSpeed: 5.8,
      aggroRange: 30,
      leashRange: 62,
      skills: {
        tridentThrust: {
          name: '三叉戟猛刺',
          windup: 0.58,
          damage: 360,
          reach: 7.4,
          lungeDist: 5.0
        },
        tridentThrow: {
          name: '三叉戟投擲迴旋',
          windup: 0.65,
          damage: 360,
          speed: 32,
          maxDist: 28
        }
      }
    },
    qingyun_disciple: {
      id: 'qingyun_disciple',
      name: '青雲弟子',
      maxHp: 3000,
      damage: 150,
      attackCooldown: 1.85,
      exp: 135,
      moveSpeed: 5.5,
      aggroRange: 22,
      leashRange: 38,
      attackRange: 3.1,
      flyHpThreshold: 0.3,     // 血量降至 30%（900 血）時御劍飛起來！
      flyAltitude: 7.8,
      flyAttackRange: 26.0,
      flyBoltSpeed: 28.0
    },
    qingyun_captain: {
      id: 'qingyun_captain',
      name: '青雲演武小隊長',
      maxHp: 10000,            // 血量 10000
      damage: 500,             // 傷害 500
      attackCooldown: 1.75,
      exp: 420,
      moveSpeed: 5.8,
      aggroRange: 26,
      leashRange: 62,
      attackRange: 3.3,
      flyHpThreshold: 0.3,
      flyAltitude: 8.2,
      flyAttackRange: 28.0,
      flyBoltSpeed: 30.0,
      swordQiCooldown: 3.8,    // 專屬劍氣波冷卻
      swordQiRange: 28.0,
      swordQiSpeed: 31.0,
      swordQiDamage: 500
    },
    desert_scorpion: {
      id: 'desert_scorpion',
      name: '毒巨蠍',
      maxHp: 8000,             // 血量 8000
      damage: 300,             // 傷害 300
      attackCooldown: 2.15,
      exp: 680,
      moveSpeed: 6.2,
      aggroRange: 28,
      leashRange: 54,
      attackRange: 7.8,        // 毒尾伸長至體長兩倍穿刺！
      tailExtendRange: 8.2,
      poisonDuration: 20.0,    // 劇毒持續 20 秒（畫面泛紫）
      poisonDps: 30            // 每秒 30 滴血
    },
    desert_sandworm: {
      id: 'desert_sandworm',
      name: '小沙蟲',
      title: '流沙蟲原伏地魔蟲 · 粗約玩家兩倍、長約玩家三倍',
      maxHp: 15000,            // 血量 15,000
      emergeDamage: 1000,      // 破土而出第一口猛咬：1000 傷！
      emergeWarnTime: 0.5,     // 破土前 0.5 秒地面翻沙預警！
      damage: 700,             // 後續地面蠕動不時咬玩家：700 傷！
      attackCooldown: 2.15,
      exp: 1150,
      moveSpeed: 6.2,
      aggroRange: 16.5,        // 玩家靠近才從地板冒出預警！
      attackRange: 4.5,
      leashRange: 64,
      respawnTime: 22
    },
    boss_sandworm_king: {
      id: 'boss_sandworm_king',
      name: '太古噬沙巨蟲王',
      shortName: '沙蟲王',
      title: '體寬 15 公尺・體長 250 公尺的西漠霸主（1,000 萬血 · 每 5 招過熱露核心受 10 倍傷！）',
      maxHp: 10000000,         // 1,000 萬血量！
      exp: 60000,
      spiritStones: 180000,
      moveSpeed: 28.0,
      aggroRange: 210,
      leashRange: 540,
      respawnTime: 120,
      skills: {
        emergeUp: { name: '破土衝天咬', warnTime: 1.05, damage: 8000, radius: 13.5 },
        tailWhip: { name: '二百五十米狂尾橫掃', windup: 1.05, damage: 7000, knockbackDist: 100.0, radius: 145.0 },
        chargeBite: { name: '三百米極速衝刺咬', retreatDist: 300.0, windup: 0.95, speed: 230.0, damage: 800, hitWidth: 11.5 },
        sandBeam: { name: '滅世吐沙巨柱', windup: 0.8, duration: 5.0, maxTrackSpeed: 60.0, dps: 1600, beamRadius: 4.8 },
        burrowEmerge: { name: '鑽沙・破土衝天咬', burrowTime: 0.95, warnTime: 1.0, damage: 8000, radius: 13.5 },
        twentyTornadoes: { name: '二十連狂沙龍捲', count: 20, speed: 26.0, duration: 7.5, dps: 650, radius: 7.5 },
        overheatCore: { name: '過熱・核心外露', triggerEverySkills: 5, duration: 9.0, dmgMult: 10.0 }
      }
    },
    desert_priest_guard: {
      id: 'desert_priest_guard',
      name: '大祭司沙漠保鑣',
      shortName: '沙漠保鑣',
      title: '古國地下遺跡豪宅精英護衛（50,000 血 · 精通沙洞＆1,000 傷沙刃！）',
      maxHp: 50000,
      damage: 1000,
      exp: 6500,
      spiritStones: 8000,
      moveSpeed: 9.2,
      aggroRange: 52,
      leashRange: 105,
      attackRange: 5.5,
      respawnTime: 35,
      isElite: true,
      skills: {
        sandBlade: { damage: 1000, speed: 40, cooldown: 2.6 },
        sandBurrow: { cooldown: 6.5 }
      }
    },
    boss_garuda_priest: {
      id: 'boss_garuda_priest',
      name: '古國祭司・迦樓羅',
      shortName: '迦樓羅',
      title: '守護大漠古國「八十一道金光」壁畫的亡靈大祭司（100 萬血 · 召五保鑣無敵／喚風／沙漠光束／3000 沙漠刀！）',
      maxHp: 1000000,
      exp: 85000,
      spiritStones: 220000,
      moveSpeed: 10.2,
      aggroRange: 72,
      leashRange: 155,
      respawnTime: 110,
      skills: {
        basicSandSaber: { name: '沙漠刀', damage: 3000, range: 11.5, cooldown: 1.75 },
        summonGuards: { name: '喚靈・五保鑣護主無敵', count: 5, hpTriggers: [0.85, 0.42] },
        windPush: { name: '喚風・狂沙斥退', damage: 1200, pushSpeed: 72.0, pushDur: 0.72, range: 58.0 },
        sandBeam: { name: '沙漠光束', windup: 0.75, duration: 4.5, maxTrackSpeed: 60.0, dps: 1600, beamRadius: 4.6 },
        sandBlades: { name: '萬沙月刃', count: 14, damage: 1000, speed: 42.0 },
        sandBurrow: { name: '沙洞遁影', teleportDist: 28.0 },
        sandTornado: { name: '三連沙龍捲', count: 3, speed: 22.0, duration: 6.5, dps: 650, radius: 6.5 },
        sandstorm: { name: '古國沙塵暴', duration: 4.5, dps: 750, radius: 42.0 }
      }
    },
    boss_array_elder: {
      id: 'boss_array_elder',
      name: '護宗陣道古師・陣法老者',
      shortName: '陣法老者',
      title: '親手佈下青雲宗內門護宗大陣的隱世陣法宗師 · 擊敗後方可破陣入內門',
      maxHp: 100,              // 血量 100（限縮陣每次最高只吃 20 傷！）
      maxHitDamage: 20,        // 限縮陣：玩家單次傷害上限 20
      exp: 1800,
      aggroRange: 38,
      leashRange: 54,
      repelRadius: 10.5,       // 排斥陣觸發半徑
      repelCooldown: 1.4,
      skills: {
        fireRain: { name: '火星陣', duration: 10.0, count: 50, damage: 900, hitRadius: 3.4 },
        thunderArray: { name: '雷劫陣', duration: 10.0, perSecond: 3, damage: 1000, hitRadius: 3.6 },
        cloneAttack: { name: '分身攻擊', cloneCount: 3, cloneHp: 7000, cloneDamage: 500, castTime: 2.8 },
        groundSpikes: { name: '地刺陣', waves: 3, spikesPerWave: 9, telegraphTime: 0.85, damage: 900, hitRadius: 3.2 },
        panguAxe: { name: '召喚陣・盤古一斧', windup: 2.2, axeWidth: 56, explosionRadius: 36, damage: 2500 }
      }
    },
    boss_gate_golem: {
      id: 'boss_gate_golem',
      name: '青雲宗・守門傀儡',
      shortName: '守門傀儡',
      title: '鎮守青雲核心四象廣場的極速玄甲戰傀 · 跑速 50 如超人降世',
      maxHp: 250000,           // 血量 25 萬（×2.5 強化）
      damage: 1120,            // 每劍 1120 傷害（×1.6 強化）
      moveSpeed: 50,           // 跑速 50（超人級疾衝！）
      raiseTime: 0.2,          // 舉劍 0.2 秒
      slashTime: 0.2,          // 砍出 0.2 秒
      recoverTime: 0.14,       // 緊湊收劍空檔
      attackRange: 4.4,        // 攻擊範圍不大
      hitRadius: 4.8,
      aggroRange: 44,
      leashRange: 92,
      exp: 2600,
      spiritStones: 5000,
      respawnTime: 60
    },
    boss_second_elder: {
      id: 'boss_second_elder',
      name: '青雲宗・二長老',
      shortName: '二長老',
      title: '坐鎮二長老大殿的萬法劍陣劍尊 · 斬仙三式與百零八定身碎身斬',
      maxHp: 250000,           // 血量 25 萬（×2.5 強化）
      reviveHp: 125000,        // 死後渾身金光大漲復活 12.5 萬血！
      moveSpeed: 10.5,
      aggroRange: 68,
      leashRange: 135,
      exp: 8000,
      spiritStones: 20000,
      respawnTime: 75,
      skills: {
        swordArray: { name: '萬法劍陣', duration: 10.0, perSecond: 15, damage: 512, speed: 40 },
        immortalSlash1: { name: '斬仙術・一式', slowScale: 0.3, slowDuration: 1.7, windup: 0.45, damage: 1600, wallExplodeDamage: 1600, wallExplodeRadius: 16.0, speed: 34 },
        immortalSlash2: { name: '斬仙術・二式', chargeTime: 3.0, waves: 3, bladesPerWave: 32, damage: 320, speed: 27 },
        immortalSlash3: { name: '斬仙術・三式', count: 12, interval: 0.22, damage: 800, speed: 36 },
        seal108: { name: '定・百零八碎身斬', windup: 0.42, boltSpeed: 34, damage: 2400, energyDrain: 500, slashes: 108 }
      }
    },
    boss_first_elder: {
      id: 'boss_first_elder',
      name: '青雲宗・大長老',
      shortName: '大長老',
      title: '坐鎮赤焰大長老大殿的預知炎尊 · 預判未來／火砲／神火／火陣／地火流星／地獄手',
      maxHp: 400000,           // 血量 40 萬（×2.5 強化）
      moveSpeed: 11.2,
      aggroRange: 68,
      leashRange: 135,
      exp: 12000,
      spiritStones: 30000,
      respawnTime: 80,
      skills: {
        foresight: { name: '預判未來', chance: 0.1, cooldown: 2.0 },
        fireCannon: { name: '火砲', damage: 3200, speed: 38, explodeRadius: 13.5, fireDuration: 10.0, fireDps: 320, fireRadius: 6.2 },
        divineFire: { name: '神火', count: 14, interval: 0.21, damage: 960, speed: 36, fireDuration: 10.0, fireDps: 320, fireRadius: 4.4 },
        fireArray: { name: '火陣', duration: 10.0, pillarCount: 10, dps: 800, pillarRadius: 3.1, moveSpeed: 11.5 },
        earthfireMeteor: { name: '地火流星', windup: 0.75, fallTime: 3.2, repairTime: 2.0, damage: 4000, radius: 52.0, fireCount: 16, fireDuration: 10.0, fireDps: 320, fireRadius: 6.2 },
        hellHand: { name: '地獄手', windup: 0.55, grabRange: 54.0, liftTime: 0.65, slamTime: 0.28, damage: 800 }
      }
    },
    boss_sect_master: {
      id: 'boss_sect_master',
      name: '青雲宗宗主・玄機子',
      shortName: '宗主玄機子',
      title: '青雲宗至高宗主 · 劍火雙絕／地火流星／斬仙三式／火獄與劍獄雙領域（區域守關）',
      maxHp: 500000,           // 血量 50 萬（×2.5 強化）
      moveSpeed: 11.8,
      aggroRange: 72,
      leashRange: 145,
      exp: 18000,
      spiritStones: 50000,
      respawnTime: 90,
      skills: {
        divineSword: { name: '神劍', count: 14, interval: 0.21, damage: 1120, speed: 39 }, // 神火劍版：×1.6=1120
        myriadFireArray: { name: '萬火陣', duration: 10.0, perSecond: 15, damage: 352, speed: 54, fireDuration: 10.0, fireDps: 320, fireRadius: 4.5 }, // 劍陣火版：×1.6=352
        swordPillarArray: { name: '劍柱陣', duration: 10.0, pillarCount: 10, dps: 880, pillarRadius: 3.1, moveSpeed: 12.0 }, // 火柱陣劍版：×1.6=880
        swordCannon: { name: '劍炮', damage: 3360, speed: 40, explodeRadius: 14.0 }, // 火砲劍版：×1.6=3360
        earthfireMeteor: { name: '地火流星', damage: 4000, radius: 52.0, windup: 1.5, fallTime: 3.2, repairTime: 1.6, fireCount: 16, fireRadius: 6.2, fireDuration: 10.0, fireDps: 320 }, // ×1.6=4000
        immortalSlash1: { name: '斬仙術・一式', slowScale: 0.3, slowDuration: 1.7, windup: 0.45, damage: 1600, wallExplodeDamage: 1600, wallExplodeRadius: 16.0, speed: 34 },
        immortalSlash2: { name: '斬仙術・二式', chargeTime: 3.0, waves: 3, bladesPerWave: 32, damage: 320, speed: 27 },
        immortalSlash3: { name: '斬仙術・三式', count: 12, interval: 0.22, damage: 800, speed: 36 },
        firePrison: { name: '火獄領域', hpThreshold: 0.8, floorDps: 80 },
        swordPrison: { name: '劍獄領域', hpThreshold: 0.4, swordDamage: 120, perSecond: 8, swordSpeed: 56 }
      }
    },
    sand_gang_thug: {
      id: 'sand_gang_thug',
      name: '沙幫混混',
      title: '無主之城混混聚集地 · 兼修沙洞與沙塵暴的荒漠幫眾',
      maxHp: 10000,
      damage: 500,
      moveSpeed: 6.4,
      aggroRange: 95,
      leashRange: 140,
      attackRange: 3.2,
      attackCooldown: 1.45,
      exp: 680,
      respawnTime: 999999,
      burrowCooldown: 7.2,
      sandstormCooldown: 9.0,
      sandstormRadius: 7.5
    },
    boss_berserk_ape: {
      id: 'boss_berserk_ape',
      name: '無主之城鬥獸場冠軍・狂戰魔猿',
      shortName: '狂戰魔猿',
      title: '黑市擂台連勝百場的半妖戰士 · 擊敗後成為你的情報助力',
      maxHp: 800000,           // 血量 80 萬（×4.0 強化）
      moveSpeed: 10.8,
      aggroRange: 62,
      leashRange: 135,
      exp: 22000,
      spiritStones: 65000,
      respawnTime: 90,
      skills: {
        leapSlam: { name: '大跳砸下', windup: 0.45, airTime: 0.72, damage: 2000, radius: 14.5 },
        sandstorm: { name: '沙塵暴', windup: 0.55, duration: 5.0, dps: 1200, radius: 26.0 },
        crazySpin: { name: '瘋狂螺旋', windup: 0.5, duration: 10.0, dps: 1400, hitRadius: 7.8, spinSpeed: 12.6 },
        vajraQuake: { name: '絕技・金剛大震盪', windup: 0.65, waves: 5, waveInterval: 1.05, damage: 1200, ringSpeed: 32.0, maxRadius: 54.0, ringThickness: 3.5 },
        antiAirGrab: { name: '裂空抓下', windup: 0.32, leapTime: 0.40, slamTime: 0.30, damage: 1800, triggerMinAlt: 2.6, cooldown: 7.5 }
      }
    },
    boss_red_scorpion: {
      id: 'boss_red_scorpion',
      name: '沙盜之王・赤蠍',
      shortName: '沙盜赤蠍',
      title: '流沙地帶悍匪之王 · 靈力灌注萬沙 · 掌握穿越死亡沙暴路線圖（小 Boss）',
      maxHp: 1150000,          // 血量 115 萬（×5.0 強化）
      moveSpeed: 9.8,
      aggroRange: 58,
      leashRange: 145,
      exp: 26000,
      spiritStones: 75000,
      respawnTime: 90,
      skills: {
        basicSandBlade: { name: '普攻沙刃', range: 50.0, damage: 2000, speed: 44, cooldown: 2.2 },
        sandBlades: { name: '沙刃', perSecond: 10, totalCount: 50, damage: 800, speed: 42 },
        sandSaber: { name: '沙刀', windup: 0.35, travelTime: 0.2, damage: 2400, width: 3.4 },
        desertCage: { name: '沙漠牢籠', warnTime: 0.2, duration: 10.0, radius: 4.0 },
        desertSoften: { name: '沙漠軟化', duration: 6.5, speedMult: 0.2, radius: 48.0 },
        desertSeaDomain: { name: '領域・沙漠之海', hpThreshold: 0.65, duration: 24.0, speedMult: 0.5, holeInterval: 2.4, bladeInterval: 0.45, bladeDamage: 760 },
        sandBurrow: { name: '沙洞', hideTime: 0.55 },
        tripleTornado: { name: '三重沙龍捲', count: 3, duration: 6.5, dps: 840, radius: 7.5 },
        sandstorm: { name: '沙塵暴', duration: 5.0, dps: 1040, radius: 26.0 }
      }
    },
    boss_zhao_wuji: {
      id: 'boss_zhao_wuji',
      name: '青雲宗外門長老・趙無極',
      shortName: '趙無極',
      title: '當年主持測靈儀式的執事上司 · 試圖殺人滅口阻止你靠近青雲宗山門',
      maxHp: 50000,            // 血量 50000
      exp: 1200,
      moveSpeed: 6.4,
      aggroRange: 30,
      leashRange: 72,
      flyHpThreshold: 0.5,     // 血量 50% 以下開啟御劍！
      flyAltitude: 7.6,
      drinkLossStepPct: 0.1,   // 每被扣 10% 血量就飲酒回血
      drinkHealMaxPct: 0.03,   // 最多回復 3% 血量（1500 血）
      skills: {
        basicWave: {
          name: '普攻・裂空劍波',
          windup: 0.45,
          damage: 600,         // 揮劍掀起衝擊波，正中 600 傷
          waveSpeed: 30,
          range: 7.5
        },
        swordDefense: {
          name: '劍御・赤炎絕斬',
          spinDuration: 3.0,   // 3 秒劍刃殘影護身
          auraRadius: 6.4,     // 身體周圍不可進入
          tickInterval: 0.1,   // 每 0.1 秒扣 120 血
          tickDamage: 120,
          cleaveDamage: 1320,  // 紅眼揮紅劍重劈：1320 傷（需往前衝刺閃躲！）
          cleaveRadius: 8.6
        },
        giantSword: {
          name: '天降大劍',
          delay: 2.0,          // 劍往上丟 2 秒後超大劍落下
          damage: 960,         // 傷害 960
          radius: 10.2
        },
        chaosBlink: {
          name: '亂影瞬身斬',
          blinkCount: 4,       // 數個胡亂瞬身後到玩家背後
          blinkInterval: 0.24,
          backWindup: 0.34,
          damage: 840,         // 一劍砍出 840 傷
          range: 5.8
        },
        thrust: {
          name: '破風直刺',
          windup: 0.55,
          damage: 720,         // 直刺向玩家 720 傷
          dashDist: 17.0,
          hitRadius: 3.2
        },
        myriadSwords: {
          name: '萬劍歸宗（八十一劍）',
          chargeTime: 0.95,
          totalCount: 81,      // 81 劍
          damagePerSword: 72,  // 每把 72 傷
          speed: 36,
          fireInterval: 0.022
        }
      }
    },
    boss_nameless_soul: {
      id: 'boss_nameless_soul',
      name: '劍冢守墓靈・無名殘魂',
      shortName: '無名殘魂',
      title: '青雲宗禁地內的古劍劍靈 · 認可你的八十一道靈根，傳授核心劍訣',
      maxHp: 75000,            // 血量 75000
      exp: 6000,
      spiritStones: 450,
      moveSpeed: 7.4,
      aggroRange: 54,
      leashRange: 104,
      optional: true,          // 非必打秘境隱藏 Boss
      skills: {
        skySlash: {
          name: '斬天',
          windup: 0.65,
          damage: 1200,        // 揮出一劍超大劍氣，傷害 1200
          speed: 34,
          width: 14.5
        },
        godSlash: {
          name: '斬神',
          chargeTime: 1.05,
          damage: 1200,        // 青綠色十倍巨型劍氣從天而降，傷害 1200
          radius: 10.5
        },
        greenSpaceSlash: {
          name: '翠影空間斬',
          chargeTime: 0.72,
          duration: 3.4,       // 血狼神同款全空間瘋狂亂斬（青綠色劍域版！）
          interval: 0.14,
          radius: 28.0,
          damagePerSlash: 84
        },
        tenThousandSlashes: {
          name: '10800連斬',
          raiseTime: 1.0,      // 舉劍 1 秒
          behindDelay: 0.1,    // 瞬移至背後 0.1 秒後砍下
          hitRange: 6.2,
          totalHits: 10800,
          totalDamage: 2400    // 最後傷害共計 2400
        },
        rainSlash: {
          name: '雨斬',
          chargeTime: 0.85,
          duration: 10.0,      // 劍氣雨持續 10 秒
          spawnInterval: 0.14,
          damage: 120,         // 每個劍氣傷害 120
          hitRadius: 2.4
        },
        oneSwordOpensHeaven: {
          name: '一劍開天',
          chargeTime: 2.0,     // 以身化劍蓄勢 2 秒
          damage: 3600,        // 終極一劍＋最壯觀爆炸特效，傷害 3600
          radius: 17.5
        }
      }
    },
    boss_leng_wushuang: {
      id: 'boss_leng_wushuang',
      name: '聖地巡察使・冷無霜',
      shortName: '冷無霜',
      title: '區域守關・中州太一聖地頂級天驕（曾測出三道金光的大帝之姿）',
      maxHp: 3000000,         // 血量 300 萬！
      exp: 180000,
      spiritStones: 550000,
      moveSpeed: 12.2,
      aggroRange: 95,
      leashRange: 280,
      respawnTime: 130,
      skills: {
        basicIceSlash: {
          name: '冰劍氣',
          damage: 3000,        // 普攻冰劍氣 3,000 傷
          cooldown: 1.55,
          speed: 52.0,
          range: 78.0
        },
        iceAge: {
          name: '冰河時代',
          windup: 0.85,
          maxRadius: 56.0,
          expandSpeed: 48.0,
          damage: 2500,
          freezeDuration: 2.5  // 手碰地板冰塊快速散開，冰封玩家 2.5 秒！
        },
        frostBeam: {
          name: '冰凍光',
          windup: 0.75,
          duration: 4.5,
          dps: 1500,           // 與沙蟲同款追蹤光柱，每秒 1,500 傷
          maxTrackSpeed: 58.0,
          beamRadius: 3.6
        },
        giantIceBlock: {
          name: '大冰塊',
          windup: 1.35,        // 50×50 公尺超巨型冰塊預警落下
          size: 50.0,
          damage: 7000         // 傷害 7,000！
        },
        iceSwordShatter: {
          name: '冰劍・瞬斬碎身',
          behindWarn: 0.38,    // 瞬移到玩家背後極短示警後 0.1 秒砍出！
          slashDelay: 0.1,     // 0.1 秒極速拔劍砍出
          hitRange: 10.5,
          energyCost: 1000,    // 玩家用法力凝聚身體消耗 1,000 能量（不足 1,000 直接死亡！）
          damage: 6000         // 凝聚肉身仍受 6,000 傷
        },
        iceDragonBite: {
          name: '冰龍咬殺',
          windup: 0.72,
          speed: 62.0,
          hitRadius: 7.5,
          damage: 7000,        // 傷害 7,000
          knockbackDist: 100.0 // 咬飛一百公尺！
        },
        frostGale: {
          name: '冰氣',
          windup: 0.82,
          width: 48.0,
          speed: 44.0,
          damage: 6000,        // 單面冰風，衝刺閃躲！沒閃到受 6,000 傷＋凍住
          freezeDuration: 2.2
        },
        tenIceSwords: {
          name: '十劍天降',
          count: 10,           // 十把冰劍依次從天上掉下來
          interval: 0.34,
          fallTime: 0.65,
          hitRadius: 5.2,
          damage: 5000         // 每把 5,000 傷！
        },
        iceSpikeRing: {
          name: '冰刺圍殺',
          ringRadius: 11.5,
          escapeTime: 1.45,    // 一圈冰刺圍住玩家，須按衝刺逃出！
          damage: 7000         // 沒衝出去被大冰刺刺穿，受 7,000 傷！
        },
        frostWorldDomain: {
          name: '領域・冰封世界',
          hpTrigger: 0.6,      // 血量 ≤ 60% 展開【領域・冰封世界】
          duration: 34.0,
          spikePerSec: 3.0,    // 整個領域每秒約 3 根天降冰刺
          spikeDamage: 3000,   // 每根 3,000 傷
          windInterval: 4.5,   // 領域內不斷有冰風吹來
          windPushSpeed: 22.0
        }
      }
    },
    swamp_minor_demon: {
      id: 'swamp_minor_demon',
      name: '迷霧小妖',
      title: '萬妖山脈・迷霧沼澤小妖',
      maxHp: 15000,          // 血量 15,000
      damage: 1500,          // 傷害 1,500
      attackCooldown: 1.75,
      exp: 3600,
      spiritStones: 4500,
      moveSpeed: 8.6,
      aggroRange: 30,
      attackRange: 3.8,
      leashRange: 65,
      respawnTime: 18
    },
    yaozu_treant: {
      id: 'yaozu_treant',
      name: '妖林樹妖',
      title: '妖族內部・古木妖林樹妖',
      maxHp: 30000,          // 血量 30,000
      damage: 2000,          // 傷害 2,000
      attackCooldown: 1.65,
      exp: 6200,
      spiritStones: 5500,
      moveSpeed: 6.8,
      aggroRange: 34,
      attackRange: 4.0,
      leashRange: 72,
      vineBindDuration: 2.0, // 能力【樹捆】：捆住玩家 2 秒！
      vineBindRange: 15.0,
      vineBindCd: 6.2,
      respawnTime: 22
    },
    boss_swamp_dragon: {
      id: 'boss_swamp_dragon',
      name: '沼澤毒蛟',
      shortName: '沼澤毒蛟',
      title: '第四章・迷霧沼澤野外 Boss（10m 雙持龍翼亞龍劍魔）',
      maxHp: 3200000,        // 血量 320 萬！
      exp: 220000,
      spiritStones: 650000,
      moveSpeed: 12.6,
      aggroRange: 98,
      leashRange: 300,
      respawnTime: 135,
      skills: {
        swordLunge: {
          name: '劍刺',
          damage: 7500,        // 從地面後跳飛起再衝刺衝向玩家 7,500 傷再飛回去
          hitRadius: 7.5
        },
        horizontalBisect: {
          name: '橫砍',
          damage: 7500,        // 飛起來衝刺到左/右側橫砍：砍成兩半、傷害 7,500、恢復需 2,000 能量！
          energyCost: 2000,
          hitRange: 13.5
        },
        breathOrb: {
          name: '吐息',
          chargeTime: 1.0,     // 飛起來蓄力 1 秒，凝聚 10m 能量球
          orbRadius: 5.2,      // 直徑 ~10 公尺（跟自己一樣大！）
          directDamage: 8000,  // 能量球本身命中傷害 8,000！
          blastSize: 100.0,    // 落地爆炸範圍 100×100 公尺
          blastDamage: 1000    // 爆炸波及傷害 1,000！
        },
        swordQiFlurry: {
          name: '劍氣',
          count: 30,           // 瘋狂揮劍射出 30 個劍氣
          damage: 2000,        // 每個 2,000 傷
          interval: 0.13,
          speed: 58.0
        },
        skewerSlam: {
          name: '叉燒',
          damage: 7500,        // 飛下來叉著玩家 → 飛上高空再猛衝砸地，7,500 傷！
          hitRadius: 8.5
        },
        myriadFireDomain: {
          name: '領域・萬火',
          hpTrigger: 0.5,      // 血量剩餘 50% 時開啟！
          duration: 36.0,
          pillarCount: 10,     // 領域中有 10 道火焰
          dps: 1000            // 每道火焰每秒傷害 1,000！
        }
      }
    },
    boss_gold_god: {
      id: 'boss_gold_god',
      name: '九大元素之神・金神分身',
      shortName: '金神分身',
      title: '妖族護族機關核心・遭妖族重傷鎮壓的九大元素金神分身',
      maxHp: 5000000,        // 血量 500 萬！
      exp: 360000,
      spiritStones: 950000,
      moveSpeed: 13.5,
      aggroRange: 96,
      leashRange: 250,
      respawnTime: 150,
      skills: {
        myriadGoldSpikes: {
          name: '萬金刺',
          count: 100,          // 身後召喚 100 根金刺
          burstWindow: 1.0,    // 在同一秒內齊射飛來
          speed: 120.0,        // 速度 120 m/s
          damage: 1000         // 每個傷害 1,000
        },
        goldGroundSpikes: {
          name: '金地刺',
          duration: 10.0,      // 持續 10 秒不斷從玩家腳底冒出金刺
          interval: 0.48,
          damage: 5000,        // 每個傷害 5,000
          hitRadius: 3.5
        },
        goldWall: {
          name: '金版子',
          width: 18.0,
          height: 10.5,
          thickness: 2.6,
          frontDist: 5.5,      // 在玩家面朝方向形成純金牆壁
          duration: 7.5
        },
        colossalGoldBlock: {
          name: '大金塊',
          chargeTime: 3.0,     // 蓄力 3 秒
          damage: 10000,       // 傷害 10,000
          hitRadius: 19.0
        },
        goldWaistSlash: {
          name: '金斬',
          warnTime: 0.1,       // 預警 0.1 秒在玩家腰部出現金色斬擊
          damage: 8000,        // 傷害 8,000
          knockbackDist: 100.0 // 往後飛 100 公尺！
        },
        goldIronArray: {
          name: '金鐵陣',
          warnTime: 0.2,       // 預警 0.2 秒
          stunDuration: 10.0,  // 中招被控 10 秒！
          hitRadius: 7.5
        },
        phantomComboFists: {
          name: '金神組合拳',
          triggerRange: 18.0,  // 靠近玩家即召喚左右虛影出拳
          damage: 3000         // 一拳 3,000 傷（左一拳、右一拳）
        },
        goldDreamDomain: {
          name: '領域・掏金人的夢想',
          hpTrigger: 0.5,      // 血量 50% 開啟：招式列狂跳隨機施放＋WASD 全壞掉！
          duration: 28.0
        }
      }
    },
    boss_laolao: {
      id: 'boss_laolao',
      name: '千手樹妖・姥姥',
      shortName: '千手樹妖・姥姥',
      title: '妖族古木林深處 Boss・吞噬修士精血的千年樹精',
      maxHp: 6500000,        // 血量 650 萬！
      exp: 480000,
      spiritStones: 1200000,
      moveSpeed: 9.8,
      aggroRange: 96,
      leashRange: 250,
      respawnTime: 160,
      skills: {
        ghostHandSlap: {
          name: '鬼手連拍',
          triggerRange: 18.5,
          damage: 3500,        // 每掌 3,500 傷
          healPct: 0.01        // 命中吸血回復 1% 血量！
        },
        thousandHandsGrab: {
          name: '千手抓天',
          count: 16,           // 16 隻蒼白枯手猛然竄出
          warnTime: 0.35,
          damage: 2500,        // 每隻 2,500 傷
          rootDuration: 1.5    // 同時被 2 隻抓中定身 1.5 秒
        },
        bloodVinePierce: {
          name: '萬藤穿心',
          warnTime: 0.3,
          bindDuration: 3.0,   // 樹捆 3 秒
          dps: 1500            // 每秒吸取 1,500 血反哺姥姥
        },
        bloodLeafRain: {
          name: '血雨凋零',
          duration: 6.0,       // 持續 6 秒暗紅血葉區域
          dps: 1800            // 每秒 1,800 傷
        },
        soulSiphon: {
          name: '精血噬魂',
          chargeTime: 2.0,     // 蓄力 2 秒
          duration: 4.0,       // 持續 4 秒抽血
          breakDist: 38.0,     // 拉開 > 38m 可掙斷！
          dps: 4000,           // 每秒 4,000 傷
          totalHeal: 150000    // 替姥姥回血 15 萬
        },
        witheredDecoy: {
          name: '枯木替身',
          decoyHp: 150000,     // 假分身 15 萬血，打錯爆毒霧！
          poisonDamage: 3000
        },
        nightmareDomain: {
          name: '領域・十歲屠村之夜',
          hpTrigger: 0.5,      // 血量 <= 50% 開啟！
          duration: 30.0,
          shadowCount: 3,      // 3 個黑衣神秘人剪影（各 10 萬血）
          shadowHp: 100000,
          shadowSlashDmg: 4500,
          weakStunDuration: 5.0 // 斬碎 3 個剪影破幻境，姥姥暈眩虛弱 5 秒！
        }
      }
    },
    boss_roc_king: {
      id: 'boss_roc_king',
      name: '金翅大鵬王',
      shortName: '金翅大鵬王',
      title: '懸空山巔 Boss・妖族極速之王',
      maxHp: 7500000,        // 血量 750 萬！
      exp: 620000,
      spiritStones: 1600000,
      moveSpeed: 28.0,
      hoverAlt: 11.5,        // 平時常駐凌空飛在天上！
      aggroRange: 140,
      leashRange: 380,
      respawnTime: 180,
      skills: {
        dashAndBreath: {
          name: '衝刺・炙熱吐息',
          retreatDist: 200.0,  // 先往後飛 200 公尺
          dashSpeed: 300.0,    // 以 300 速極速衝撞
          dashDamage: 8500,    // 衝撞 8,500 傷
          breathDuration: 5.0, // 銜接炙熱光線吐息 5 秒
          breathDps: 3500      // 光線每秒 3,500 傷
        },
        galeGust: {
          name: '狂風',
          damage: 10000,       // 雙翅一拍掀起狂風 10,000 傷
          knockbackDist: 100.0 // 吹飛玩家 100 公尺！
        },
        extremeDive: {
          name: '極限',
          skyHeight: 300.0,    // 飛至天空 300 公尺處
          diveSpeed: 500.0,    // 以 500 速垂直轟砸下來
          centerSize: 10.0,    // 中心點 10×10 公尺
          centerDamage: 12000, // 中心傷害 12,000
          outerSize: 100.0,    // 其餘 100×100 公尺
          outerDamage: 2000    // 外圍傷害 2,000
        },
        searingCarry: {
          name: '炙熱',
          dashSpeed: 300.0,    // 收翅降下以 300 速衝刺而來
          totalDamage: 10000   // 刺中後帶到高空再用光線打下來，共計 10,000 傷！
        },
        backClawFrenzy: {
          name: '爪擊',
          duration: 3.0,       // 瞬移背後瘋狂爪擊 3 秒
          dps: 3500            // 每秒 3,500 傷
        },
        skyCircleDive: {
          name: '盤旋',
          duration: 10.0,      // 上空瘋狂盤旋 10 秒
          diveCount: 5,        // 共降下來攻擊 5 次
          diveDamage: 8000     // 每次傷害 8,000！
        }
      }
    },
    mob_lava_golem: {
      id: 'mob_lava_golem',
      name: '熔岩小石頭怪',
      shortName: '熔岩小石頭怪',
      title: '地心火山小怪',
      maxHp: 50000,          // 血量 5 萬！
      damage: 5000,          // 傷害 5,000！
      exp: 9500,
      spiritStones: 35000,
      moveSpeed: 9.2,
      attackRange: 4.5,
      aggroRange: 46,
      leashRange: 95,
      attackCooldown: 1.65,
      respawnTime: 18
    },
    boss_lava_behemoth: {
      id: 'boss_lava_behemoth',
      name: '熔岩巨獸・炎魔',
      shortName: '熔岩巨獸・炎魔',
      title: '地心火山 Boss・上古鍛造爐守護火靈',
      maxHp: 100000000,      // 血量 1 億！
      exp: 1800000,
      spiritStones: 4500000,
      moveSpeed: 14.5,
      aggroRange: 135,
      leashRange: 340,
      respawnTime: 240,
      coreWeaknessMult: 12,  // 每放 5 招露出地心核心，受到 12 倍弱點傷害！
      coreSkillsInterval: 5,
      coreDuration: 9.0,
      skills: {
        floorFlames: {
          name: '地板火焰',
          ventCount: 3,        // 地板冒出 3 個噴火孔（必有一個在玩家腳下！）
          dps: 3500,           // 每秒傷害 3,500
          duration: 5.5
        },
        magmaBreath: {
          name: '岩漿吐息',
          dps: 4000,           // 張大嘴噴出熔岩光束，每秒傷害 4,000
          duration: 4.8
        },
        lavaMeteors: {
          name: '岩漿流星',
          count: 15,           // 共 15 顆 20×20m 火焰大隕石！
          size: 20.0,
          damage: 10000        // 每顆傷害 10,000！
        },
        grandEruption: {
          name: '大噴火',
          ventCount: 4,        // 四方各開一孔噴出大火焰（躲到火柱左右側安全區！）
          dps: 5000,           // 每秒傷害 5,000
          duration: 5.2
        },
        heavenFire: {
          name: '天火',
          dps: 5000,           // 與玩家相同的天火巨柱，每秒傷害 5,000
          duration: 5.0
        },
        homingFireballs: {
          name: '追蹤火球',
          count: 3,            // 吐出 3 顆追蹤火球，碰撞大爆炸
          damage: 3000         // 每顆傷害 3,000
        },
        kalpaFireDomain: {
          name: '領域展開・萬劫火獄',
          floorDps: 2000,      // 火獄升級版灼燒地板
          eruptionDps: 5000,   // 領域中地板時不時爆發大噴火！
          duration: 28.0
        }
      }
    },
    mob_ice_mammoth: {
      id: 'mob_ice_mammoth',
      name: '冰原猛獁象',
      shortName: '冰原猛獁象',
      title: '極北冰原巨獸',
      maxHp: 500000,
      damage: 5000,
      exp: 26000,
      spiritStones: 60000,
      moveSpeed: 11.0,
      ramSpeed: 48.0,        // 衝刺撞擊
      ramLength: 50,
      aggroRange: 52,
      leashRange: 130,
      attackCooldown: 3.2,
      respawnTime: 40,
      hitR: 4.4,             // 體型碰撞半徑（所有玩家招式的命中判定都加上它）
      height: 15
    },
    boss_mammoth_king: {
      id: 'boss_mammoth_king',
      name: '冰原猛獁王',
      shortName: '冰原猛獁王',
      title: '極北雪原野外 Boss・史前巨獸',
      maxHp: 13000000,
      exp: 4200000,
      spiritStones: 9000000,
      moveSpeed: 17.0,
      aggroRange: 78,
      respawnTime: 240,
      skills: {
        quake: { name: '震地', damage: 13000, speed: 46, range: 108 },
        charge: { name: '衝撞', damage: 12000, speed: 92, length: 105, width: 17 },
        breath: { name: '冰凍氣息', duration: 2.6, length: 62, freeze: 2.2 },
        swipe: { name: '鼻掃', damage: 10000, radius: 31 },
        jump: { name: '大跳', damage: 13000, radius: 22 },
        iceAge: { name: '冰河時代', radius: 100, duration: 12, slow: 0.65 },
        antarctic: { name: '南極', duration: 28, biteDamage: 10000, holeRadius: 7 }
      }
    },
    boss_snow_witch: {
      id: 'boss_snow_witch',
      name: '寒冰魔女・雪姬',
      shortName: '雪姬',
      title: '冰晶宮殿 Boss・天機閣外圍陣法守護者',
      maxHp: 14000000,
      exp: 4800000,
      spiritStones: 10000000,
      moveSpeed: 15.0,
      aggroRange: 78,
      respawnTime: 240,
      height: 12,
      skills: {
        tornado: { name: '冰龍卷', dps: 7000, freeze: 2.5 },
        gale: { name: '冰暴風', freeze: 5 },
        wall: { name: '冰城牆', damage: 15000, hits: 15, time: 5 },
        spikes: { name: '冰刺', damage: 10000 },
        mist: { name: '冰氣', freeze: 5 },
        hand: { name: '冰手', damage: 18000 },
        dragons: { name: '冰龍', damage: 15000 },
        god: { name: '冰神', damage: 10000, count: 12 }
      }
    },
    boss_xuanwu_tank: {
      id: 'boss_xuanwu_tank',
      name: '天機傀儡・玄武型',
      shortName: '玄武型',
      title: '機關城 Boss・天機閣巨型戰爭機關',
      maxHp: 20000000,
      exp: 6500000,
      spiritStones: 14000000,
      moveSpeed: 15.0,
      aggroRange: 360,
      respawnTime: 300,
      height: 60,
      skills: {
        cannon: { name: '大砲', damage: 20000, size: 150 },
        laser: { name: '雷射炮', dps: 10000, duration: 5 },
        heaven: { name: '天意大砲', dps: 15000, duration: 5 },
        crush: { name: '輾壓', damage: 15000 },
        gatling: { name: '雷射機槍', damage: 5000, count: 100 },
        arm: { name: '機械手臂', damage: 25000 },
        orbital: { name: '太空狙擊', damage: 20000, count: 10, size: 100 },
        ult: { name: '幻滅神砲', damage: 30000, size: 300 }
      }
    },
    boss_mang_elder: {
      id: 'boss_mang_elder',
      name: '算盡天機・盲眼老人',
      shortName: '盲眼老人',
      title: '天機內閣 Boss・能預判出招的占卜大師',
      maxHp: 5000000,
      exp: 7200000,
      spiritStones: 15000000,
      moveSpeed: 13.0,
      aggroRange: 110,
      respawnTime: 240,
      height: 13,
      dodge: { every: 3, max: 3 },
      skills: {
        cane: { name: '盲人棍', damage: 30000 },
        flurry: { name: '連打棍', damage: 10000, hits: 100 },
        finger: { name: '天道指', damage: 35000, size: 50 },
        wrath: { name: '天怒', damage: 10000, count: 50, duration: 5 },
        sweep: { name: '棍圈', damage: 15000, radius: 150 },
        slam: { name: '棍擊', damage: 35000, length: 300 }
      }
    },
    boss_mo_ziyuan: {
      id: 'boss_mo_ziyuan',
      name: '天機閣主・墨子淵',
      shortName: '墨子淵',
      title: '【區域守關】天機閣主・執掌上古帝兵誅仙四劍',
      maxHp: 26000000,
      exp: 26000000,
      spiritStones: 60000000,
      moveSpeed: 17.0,
      aggroRange: 170,
      respawnTime: 300,
      height: 15,
      skills: {
        slash: { name: '砍擊', damage: 20000 },
        zhu: { name: '誅仙・誅', damage: 40000 },
        lu: { name: '誅仙・戮', damage: 5000, hits: 108 },
        jue: { name: '誅仙・絕', damage: 35000, speed: 500 },
        xian: { name: '誅仙・陷', damage: 35000 },
        field: { name: '誅仙・四劍', slash: 1000, sword: 10000, bolt: 10000, duration: 9 },
        star: { name: '星墜', damage: 40000, size: 200 },
        cannon: { name: '法炮', damage: 5000, count: 200, duration: 10 },
        swords: { name: '真・萬劍歸宗', damage: 3000, count: 3000, duration: 20, gates: 100 },
        domain: { name: '領域・神劍域', damage: 3000, gates: 10, perSec: 3, duration: 12 },
        ult: { name: '究極法炮', damage: 60000, size: 500, hpRatio: 0.01 }
      }
    },
    // ── 第六章・九天十地・中州聖地 ──
    mob_xianmen: {
      id: 'mob_xianmen', name: '仙門弟子', shortName: '仙門弟子', title: '中州聖地外門・御劍飛仙',
      maxHp: 1000000, damage: 10000, exp: 90000, spiritStones: 200000,
      moveSpeed: 17.0, swordSpeed: 82, aggroRange: 62, leashRange: 78, attackCooldown: 2.2, respawnTime: 40, hitR: 0.6, height: 4
    },
    mob_dayao: {
      id: 'mob_dayao', name: '大妖', shortName: '大妖', title: '鎮守天階的上古妖獸',
      maxHp: 1000000, damage: 10000, exp: 95000, spiritStones: 200000,
      moveSpeed: 20.0, dashSpeed: 92, dashLength: 40, aggroRange: 62, leashRange: 82, attackCooldown: 2.0, respawnTime: 40, hitR: 2.4, height: 6
    },
    mob_tianjiao: {
      id: 'mob_tianjiao', name: '各路天驕', shortName: '天驕', title: '九天十地各方聖子聖女',
      maxHp: 1500000, damage: 12000, exp: 140000, spiritStones: 320000,
      moveSpeed: 16.0, aggroRange: 64, leashRange: 78, attackCooldown: 2.1, respawnTime: 45, hitR: 0.8, height: 4
    },
    boss_jingang: {
      id: 'boss_jingang',
      name: '大雷音寺護法・怒目金剛',
      shortName: '怒目金剛',
      title: '【登天台】鎮守山門的體修巔峰・佛光護體，刀槍不入',
      maxHp: 5000000,
      exp: 40000000,
      spiritStones: 90000000,
      moveSpeed: 24.0,
      basicMult: 5,          // 所有招式都會被擋掉，只有普攻有效；普攻傷害再乘這個倍率
      aggroRange: 150,
      respawnTime: 300,
      height: 17,
      skills: {
        punch: { name: '揮拳', damage: 35000, range: 150 },
        quake: { name: '捶地', damage: 30000 },
        combo: { name: '連續拳', damage: 35000, hits: 5 },
        sky: { name: '天拳', damage: 35000, radius: 17, wave: 20000 },
        meteor: { name: '流星', damage: 30000, radius: 10, duration: 6.5 },
        grab: { name: '連招', damage: 40000 }
      }
    },
    boss_wuxiang: {
      id: 'boss_wuxiang',
      name: '大雷音寺首座・無相大師',
      shortName: '無相大師',
      title: '【屠村元兇之一】滿口慈悲的偽善高僧・佛門黑蓮陣之主',
      maxHp: 35000000,
      exp: 60000000,
      spiritStones: 120000000,
      moveSpeed: 26.0,
      aggroRange: 190,
      respawnTime: 300,
      height: 15,
      phase2: { hp: 35000000, dmg: 1.3, slap: 15000 }, // 無相魔佛：第二條血、傷害倍率、五指山下每 3.5 秒補一掌
      skills: {
        palm: { name: '普通掌', damage: 30000 },
        shen: { name: '神掌', damage: 40000 },
        long: { name: '龍掌', damage: 45000 },
        mo: { name: '魔掌', damage: 20000, radius: 11, duration: 6.5 },
        god: { name: '掌之魔神', damage: 55000, size: 300 },
        rulai: { name: '如來一掌', damage: 35000, size: 200, pin: 20 },
        wan: { name: '萬掌朝宗', damage: 20000, duration: 6 },
        dragon: { name: '神龍掌', damage: 30000 },
        di: { name: '神帝掌', damage: 66000, size: 500 }
      }
    },
    boss_lingxiao: {
      id: 'boss_lingxiao',
      name: '太一聖主・凌霄子',
      shortName: '凌霄子',
      title: '【屠村元兇之三】整場陰謀的總策劃者，要抽乾你體內八十一道金光、強行飛升成仙',
      maxHp: 40000000, // 每一階段；三階段共 1.2 億
      exp: 200000000,
      spiritStones: 400000000,
      moveSpeed: 34.0,
      aggroRange: 210,
      respawnTime: 300,
      height: 18,
      lives: 3,
      skills: {
        yin: { name: '太一帝印', damage: 60000, size: 200 },
        xing: { name: '星河倒懸', damage: 12000, count: 30, radius: 9 },
        guang: { name: '太一神光', damage: 40000, radius: 20, speed: 130 },
        suo: { name: '抽光鎖鏈', time: 8, pillars: 4, hits: 3, heal: 0.05, power: 0.1, max: 5 },
        zhang: { name: '奪神帝掌', damage: 66000, half: 60, length: 330, speed: 210 },
        lei: { name: '奪紫霄雷劍', damage: 35000, radius: 8 },
        zhu: { name: '奪誅仙四劍', damage: 25000 },
        shi: { name: '時光倒流', back: 3, lock: 15 },
        zhai: { name: '摘星', damage: 80000 },
        he: { name: '天掌合擊', damage: 70000, half: 52 },
        jie: { name: '八十一道天劫', damage: 15000, count: 81, duration: 15, radius: 6.5 },
        chou: { name: '抽乾', damage: 90000, at: 0.2, time: 6, presses: 26 }
      }
    },
    boss_hongmeng: {
      id: 'boss_hongmeng',
      name: '天道化身・鴻蒙道祖',
      shortName: '鴻蒙道祖',
      title: '【最終 Boss】維持舊秩序的偽天道。八十一道金光徹底解封，它親自伸手下來抹殺你',
      maxHp: 400000000, // 每一階段；三階段共 12 億
      exp: 400000000,
      spiritStones: 800000000,
      moveSpeed: 0,
      aggroRange: 400,
      respawnTime: 300,
      height: 40,
      lives: 3,
      skills: {
        palm: { name: '蒼天大手', damage: 600000, radius: 36 },
        rake: { name: '掃天', damage: 450000 },
        poke: { name: '一指', damage: 350000, radius: 15, count: 5 },
        clap: { name: '合天', damage: 600000, half: 56 },
        eye: { name: '天眼', damage: 400000, radius: 10 },
        flip: { name: '翻天', air: 3.6 },
        rocks: { name: '還天', damage: 150000, radius: 11, count: 16 },
        cage: { name: '握碎', damage: 600000 },
        shards: { name: '天塌', damage: 120000, radius: 9, count: 26 },
        press: { name: '滅鎮', damage: 900000, time: 10, need: 26 } // need：十秒內要打出幾倍攻擊力
      }
    },
    boss_dugu: {
      id: 'boss_dugu',
      name: '紫霄聖地劍尊・獨孤敗',
      shortName: '獨孤敗',
      title: '【屠村元兇之二】當年一劍斬斷村口老槐樹、逼死你父母的絕世劍客',
      maxHp: 65000000,
      exp: 90000000,
      spiritStones: 180000000,
      moveSpeed: 32.0,
      aggroRange: 200,
      respawnTime: 300,
      height: 16,
      skills: {
        lei: { name: '紫霄雷斬', damage: 35000, dragon: 30000 },
        wan: { name: '萬劍朝宗', damage: 10000, count: 100, duration: 20, speed: 140 },
        tian: { name: '天意劍', damage: 3500, count: 10, radius: 9 },
        long: { name: '紫霄雷龍', damage: 20000, count: 3, duration: 6.5 },
        wei: { name: '威壓', slow: 0.5, duration: 10 },
        kai: { name: '開天一劍', damage: 70000, height: 500, width: 14, speed: 235 },
        shi: { name: '紫霄劍式', damage: 60000, energy: 5000, radius: 9.5 },
        zhan1: { name: '斬天一式', damage: 70000, size: 50, wind: 10000 },
        zhan9: { name: '斬天九式・斬天', damage: 90000, size: 300, wind: 15000, windR: 800 }
      }
    },
    boss_nine_tail_empress: {
      id: 'boss_nine_tail_empress',
      name: '萬妖女皇・九尾天狐',
      shortName: '九尾天狐',
      title: '第四章區域守關・妖族至高統治者',
      maxHp: 12000000,       // 血量 1,200 萬！
      exp: 3600000,
      spiritStones: 8000000,
      moveSpeed: 58.0,       // 極高機動性，800×800 戰場四處飛奔閃現！
      aggroRange: 340,
      leashRange: 900,
      respawnTime: 240,
      skills: {
        nineTailLamps: {
          name: '九尾魂燈',
          count: 9,            // 九條尾巴同時蓄力射出 9 道藍色魂火
          damage: 12000        // 每道傷害 12,000！
        },
        heavenLight: {
          name: '天光',
          chaseSpeed: 60.0,    // 天上裂縫降下神光追蹤速度 60！
          dps: 7000,           // 每秒傷害 7,000
          duration: 6.5
        },
        foxLampBeam: {
          name: '妖燈光束',
          dps: 10000,          // 嘴巴射出藍色光束，每秒傷害 10,000！
          duration: 4.5
        },
        blueClawDash: {
          name: '爪擊',
          dashSpeed: 300.0,    // 以 300 速度奔來射出藍色爪擊！
          damage: 15000        // 傷害 15,000！
        },
        chaosBell: {
          name: '混沌鐘',
          damage: 30000,       // 蓋住全身散出神光 30,000 傷（無法逃跑，只能衝刺閃避！）
          chargeTime: 1.25
        },
        taixuDomain: {
          name: '九尾焚天・太虛幻界',
          duration: 24.0       // 類似金神領域：打亂 WASD 與技能鍵位！
        },
        empressPressure: {
          name: '威壓',
          duration: 10.0,      // 玩家全數據少一半持續 10 秒！
          statMult: 0.5
        },
        spaceBlink: {
          name: '空間之力'     // 瞬移
        },
        timeBind: {
          name: '時間之力',
          duration: 10.0,      // 玩家速度慢一半持續 10 秒！
          speedMult: 0.5
        },
        illusionSunFall: {
          name: '幻日墮落',
          size: 300.0,         // 300×300 超大太陽落下（800×800 巨型戰場！）
          damage: 45000,
          fallDuration: 4.2
        }
      }
    }
  };

  // --------------------------------------------------------------------------
  // 5b. 御劍術熟練度階級（依累計飛行次數進階：20次熟練 / 50次精熟 / 80次大成）
  // --------------------------------------------------------------------------
  const SWORD_FLIGHT_TIERS = [
    { key: 'novice', name: '初開', costPerSec: 5, minUses: 0,  nextUses: 20 },
    { key: 'adept',  name: '熟練', costPerSec: 3, minUses: 20, nextUses: 50 },
    { key: 'expert', name: '精熟', costPerSec: 2, minUses: 50, nextUses: 80 },
    { key: 'master', name: '大成', costPerSec: 1, minUses: 80, nextUses: null }
  ];

  function getSwordFlightTier(uses = 0) {
    let cur = SWORD_FLIGHT_TIERS[0];
    for (let i = 0; i < SWORD_FLIGHT_TIERS.length; i++) {
      if (uses >= SWORD_FLIGHT_TIERS[i].minUses) cur = SWORD_FLIGHT_TIERS[i];
    }
    return cur;
  }

  function getZombieSummonTier(uses = 0) {
    if (uses >= PLAYER_BASE.skillZombieMasterUses) {
      return { key: 'master', name: '大成', maxSummon: PLAYER_BASE.skillZombieMasterMax, minUses: PLAYER_BASE.skillZombieMasterUses, nextUses: null };
    }
    return { key: 'novice', name: '初開', maxSummon: PLAYER_BASE.skillZombieNoviceMax, minUses: 0, nextUses: PLAYER_BASE.skillZombieMasterUses };
  }

  function getBloodQiSlashTier(uses = 0) {
    const masterUses = PLAYER_BASE.skillBloodQiSlashMasterUses || 30;
    const minDur = PLAYER_BASE.skillBloodQiSlashNoviceDur || 2.0;
    const maxDur = PLAYER_BASE.skillBloodQiSlashMasterDur || 10.0;
    const minCd = PLAYER_BASE.skillBloodQiSlashCooldown || 11.0;
    const maxCd = PLAYER_BASE.skillBloodQiSlashMasterCooldown || minCd * 2;
    const clamped = Math.max(0, Math.min(masterUses, uses || 0));
    const ratio = clamped / masterUses;
    const duration = +(minDur + ratio * (maxDur - minDur)).toFixed(1);
    const cooldown = +(minCd + ratio * (maxCd - minCd)).toFixed(1);
    if ((uses || 0) >= masterUses) {
      return { key: 'master', name: '大成', duration: maxDur, cooldown: maxCd, minUses: masterUses, nextUses: null };
    }
    return { key: 'novice', name: '初開', duration, cooldown, minUses: 0, nextUses: masterUses };
  }

  // --------------------------------------------------------------------------
  // 5c. 能力背包目錄（戰場最多裝備 5 個能力，對應快捷鍵 1~5）
  // --------------------------------------------------------------------------
  const ABILITIES = {
    sword_wave: {
      id: 'sword_wave',
      name: '靈氣劍芒',
      icon: '🌙',
      category: '劍修武學',
      costText: '耗氣 25',
      desc: '向前斬出一道金色半月劍氣，貫穿沿途敵人造成 2.2 倍攻擊力傷害（冷卻 2.6 秒）。'
    },
    qi_burst: {
      id: 'qi_burst',
      name: '破妄震氣',
      icon: '💥',
      category: '劍修武學',
      costText: '耗氣 40',
      desc: '引爆周身靈氣震傷 6.5m 內所有敵人（2.8 倍攻擊力），同時回復 12% 氣血（冷卻 6 秒）。'
    },
    heal_breath: {
      id: 'heal_breath',
      name: '吐納療傷',
      icon: '💚',
      category: '養氣心法',
      costText: '耗氣 20',
      desc: '運轉靈息瞬間回復基礎 25 氣血（不可升級，可受裝甲加成強化；冷卻 8 秒）。'
    },
    sword_flight: {
      id: 'sword_flight',
      name: '御劍術',
      icon: '🗡️',
      category: '奪得武功',
      costText: '依熟練 5~1/秒',
      desc: '翻身召喚飛劍踩踏御空（Space 上升 · C 下降，高空可躲避地面敵人攻擊）。飛滿 20/50/80 次晉升熟練/精熟/大成！血條旁寫著【禁空】的 Boss 會用威壓把你壓回地面。'
    },
    metal_spikes: {
      id: 'metal_spikes',
      name: '萬金飛刺',
      icon: '✨',
      category: '金之神通',
      costText: '耗氣 60',
      desc: '打破枷鎖覺醒的【金】之神通：初開召喚 12 顆金塊刺，全中造成 4 倍基礎傷害（保底 120）；擊敗腐屍道人破鎖晉升【大成】後召喚 25 顆齊射，全中造成 5 倍基礎傷害（保底 250 · 冷卻 5 秒）！'
    },
    summon_zombie: {
      id: 'summon_zombie',
      name: '召喚殭屍',
      icon: '🧟',
      category: '煉屍神通',
      costText: '耗130·15s',
      desc: '每擊敗 1 隻小怪獲得 1 靈魂，召喚出的殭屍完整繼承該敵人的原數值（如 100血/20傷/2秒攻速），且所有敵人會優先攻擊殭屍！初開限召 1 隻，用 30 次達【大成】後最多一次召 3 隻（耗氣 130 · 冷卻 15 秒）。'
    },
    metal_iron_prison: {
      id: 'metal_iron_prison',
      name: '金・鐵陣',
      icon: '⛓️',
      category: '金之神通',
      costText: '耗100·困3~5s',
      desc: '消耗 100 能量在敵人身旁升起玄鐵巨刺牢籠：初開困住 1 名敵人 3 秒；擊敗千面鬼破鎖達【大成】後，最多一次關 3 名敵人、最多關 5 秒！（冷卻 10 秒）'
    },
    black_poison_powder: {
      id: 'black_poison_powder',
      name: '黑毒粉',
      icon: '☠️',
      category: '百毒奇物',
      costText: '耗70·黑霧緩速',
      desc: '從千面鬼身上奪得的詭異黑霧毒粉：消耗 70 能量在身周灑出大片黑霧，使範圍內敵人持續扣血（25/秒）並陷入緩速！（冷卻 12 秒）'
    },
    giant_gold_block: {
      id: 'giant_gold_block',
      name: '金・大金塊',
      icon: '🟨',
      category: '金之最終神通',
      costText: '長按蓄力·最高6~9倍',
      desc: '【金之最終招式】長按技能鍵（1~5 / J 或按住技能鈕）蓄力凝聚純金巨方塊，蓄力越久越龐大並可遠距離投擲引爆！初開滿蓄力 6 倍基礎傷害；擊敗鐵掌翻江破鎖達【大成】後，最高可蓄至 9 倍傷害與 9 倍巨型體積！（耗氣 90 · 冷卻 9 秒）'
    },
    buddha_palm: {
      id: 'buddha_palm',
      name: '如來佛掌',
      icon: '🖐️',
      category: '奪得絕學',
      costText: '耗110·從天而降',
      desc: '擊敗漕幫大當家・鐵掌翻江奪得的鎮派絕學！躍空召喚遮天巨型純金如來佛掌從天轟落，對 16m 超大範圍內所有敵人造成 6.5 倍攻擊力毀滅重擊！（耗氣 110 · 冷卻 12 秒）'
    },
    wolf_transform: {
      id: 'wolf_transform',
      name: '狼變身',
      icon: '🐺',
      category: '妖神傳承',
      costText: '耗60·冷卻30s',
      desc: '擊敗隱藏洞府 Boss【血狼神】獲得的化形神通！化身疾速靈狼奔馳撕咬，狼身血量固定為玩家最大氣血的十分之一（10%）；狼身戰死即自動變回人形且不喪命，變回後進入 30 秒冷卻！（快捷鍵 L）'
    },
    blood_qi_slash: {
      id: 'blood_qi_slash',
      name: '血氣斬',
      icon: '🩸',
      category: '妖神傳承',
      costText: '耗95·最多持續10秒',
      desc: '擊敗隱藏洞府 Boss【血狼神】獲得的空間殺招！對周身 16.5m 空間發動鋪天蓋地的瘋狂血氣亂斬。初開持續 2 秒（冷卻 11 秒），隨熟練度遞增，累計使用 30 次達【大成】後最多可持續整整 10 秒、冷卻同步增至兩倍（22 秒）！（耗氣 95 · 快捷鍵 Y）'
    },
    giant_water_blade: {
      id: 'giant_water_blade',
      name: '大水刃',
      icon: '🌊',
      category: '水行神通',
      costText: '耗85·十倍巨刃',
      desc: '擊敗大河野外 Boss【河底巨鼋】獲得的巨型水行殺招！斬出體積十倍的滔天巨型水刃橫掃前方所有敵人，造成 5.5 倍基礎傷害！（耗氣 85 · 冷卻 8.5 秒 · 快捷鍵 I）'
    },
    water_beam: {
      id: 'water_beam',
      name: '水線',
      icon: '💧',
      category: '水行神通',
      costText: '長按跟鼠·地板連爆',
      desc: '擊敗【河底巨鼋】覺醒的水行神通！長按對應槽位鍵（或按住技能鈕）朝滑鼠指向持續噴射高壓水線，落點地板會不斷爆出連環水柱小爆炸，每秒造成基礎傷害 0.5 倍並附帶強力擊退（放開即停 · 每秒耗氣 100）。'
    },
    one_sword_opens_heaven: {
      id: 'one_sword_opens_heaven',
      name: '一劍開天',
      icon: '⚔️',
      category: '劍冢絕學',
      costText: '耗500·10倍傷·30s',
      desc: '擊敗青雲宗秘境隱藏 Boss【劍冢守墓靈・無名殘魂】獲得的核心劍訣！自己化入 22m 青金開天巨劍高舉劈天而下，引爆滿場雷電烈火、漫天碎石與狂暴立體衝擊波，對 22m 內所有敵人（含御空目標）造成基礎攻擊 10 倍的毀滅重擊！（耗氣 500 · 冷卻 30 秒 · 快捷鍵 6 或槽位 1~5）'
    },
    vast_ocean: {
      id: 'vast_ocean',
      name: '禁忌・汪洋大海',
      icon: '🌊',
      category: '水系禁忌之術',
      costText: '耗180·持續20s·CD40s',
      desc: '擊敗陣法老者連破兩鎖解鎖的水系禁忌之術！將整片地板化為浩瀚無垠的汪洋大海（持續 20 秒），海內所有敵人大幅減速，並會遭海下不時竄出的深海巨獸（巨齒鯊／深海海怪）撕咬 3～5 次，每次造成基礎傷害 5 倍的恐怖重傷！（冷卻 40 秒）'
    },
    pangu_giant_axe: {
      id: 'pangu_giant_axe',
      name: '超大斧氣',
      icon: '🪓',
      category: '神器絕學',
      costText: '耗260·開天巨斧·CD32s',
      desc: '隨神器【開天斧】一併獲得的毀天滅地絕學！召喚媲美城牆的太古盤古巨斧自九天劈落，引爆驚天大爆炸，對範圍內所有敵人造成 12 倍基礎傷害！（冷卻 32 秒）'
    },
    myriad_sword_array: {
      id: 'myriad_sword_array',
      name: '萬法劍陣',
      icon: '🗡️',
      category: '劍尊傳承',
      costText: '耗220·15劍/s·10s·CD28s',
      desc: '擊敗青雲宗【二長老】習得的絕世劍陣！於頭頂展開璀璨金色劍陣，連續 10 秒每秒射出 15 把追蹤飛劍（共 150 劍），每劍造成基礎傷害 1/10 的密集劍雨打擊！（冷卻 28 秒）'
    },
    wood_prison: {
      id: 'wood_prison',
      name: '木・木鎮',
      icon: '🪵',
      category: '木行神通',
      costText: '耗120·10根1000血·15s·CD25s',
      desc: '擊敗二長老再破兩道枷鎖覺醒的木系神通！召喚 10 根青靈神木柱圍困敵人（每根血量 1000，擊敗大長老達大成後變為 2000 血），敵人必須打斷其中一根才能破牢脫困，最多持續 15 秒！（冷卻 25 秒）'
    },
    earthfire_meteor: {
      id: 'earthfire_meteor',
      name: '地火流星',
      icon: '☄️',
      category: '炎尊絕學',
      costText: '耗260·9倍傷+10s火海·CD34s',
      desc: '擊敗青雲宗【大長老】習得的焚天絕學！召喚巨型赤焰地火流星自蒼穹轟落（基礎傷害 9 倍・22m 巨爆），並於地面散落大片熊熊火海持續灼燒敵人 10 秒！（冷卻 34 秒）'
    },
    wood_spike: {
      id: 'wood_spike',
      name: '木・木刺',
      icon: '🌿',
      category: '木行神通',
      costText: '耗110·巨木穿刺·CD14s',
      desc: '擊敗大長老再破兩道枷鎖覺醒的木系殺招！從敵人腳下地板猛然刺出參天青靈巨木尖刺（擊敗宗主達大成後同時刺出 3 根！），貫穿並擊飛範圍內所有敵人，造成基礎傷害 5.5 倍的穿刺重擊！（冷卻 14 秒）'
    },
    fire_prison_domain: {
      id: 'fire_prison_domain',
      name: '領域・火獄',
      icon: '🔥',
      category: '炎道領域',
      costText: '耗300·30s全地灼燒·CD60s',
      desc: '擊敗青雲宗宗主【玄機子】習得的領域展開！將周遭所有敵人強行拖入焦炎熔岩【火獄領域】30 秒，整片熔岩地板持續灼燒所有敵人，每秒造成基礎傷害 1/5 的全場烈焰傷害！（冷卻 60 秒）'
    },
    sword_prison_domain: {
      id: 'sword_prison_domain',
      name: '領域・劍獄',
      icon: '⚔️',
      category: '劍道領域',
      costText: '耗320·30s萬劍飛斬·CD60s',
      desc: '擊敗青雲宗宗主【玄機子】習得的領域展開！將周遭所有敵人拖入【劍獄領域】30 秒，領域內不斷有璀璨神劍橫空飛斬敵陣，每一把飛劍皆造成 1 倍基礎傷害！（冷卻 60 秒）'
    },
    divine_palm: {
      id: 'divine_palm',
      name: '神帝掌',
      icon: '👑',
      category: '掌法絕學',
      costText: '耗500·18倍基傷·CD45s',
      desc: '擊敗大雷音寺首座・無相大師習得的掌法絕學！身後升起一隻遮天巨掌，一路火花帶閃電向前推平，對 260×120 範圍內所有敵人造成 18 倍基礎傷害。附近有敵人時會自動瞄準。冷卻 45 秒。'
    },
    sky_palm: {
      id: 'sky_palm',
      name: '蒼天大手',
      icon: '🖐️',
      category: '掌法絕學',
      costText: '耗800·24倍基傷·CD60s',
      desc: '擊敗天道化身・鴻蒙道祖習得的掌法絕學！借來天外那隻手，從雲裡轟然拍下，再五指一收、當場握碎，對半徑 46 公尺內所有敵人合計造成 24 倍基礎傷害。附近有敵人時會自動瞄準。冷卻 60 秒。'
    },
    world_domain: {
      id: 'world_domain',
      name: '世界領域',
      icon: '🌏',
      category: '終極領域',
      costText: '耗400·30s萬象殺伐·CD60s',
      desc: '擊敗大雷音寺護法・怒目金剛、八十一道枷鎖全開後領悟的終極領域！一念生天地：把周遭所有敵人拖進自己的世界 30 秒，烈火灼燒、飛劍斬擊、木刺穿心，還不時有巨魚躍出咬人，天頂更有三柱天光不停掃動。冷卻 60 秒。'
    },
    forest_domain: {
      id: 'forest_domain',
      name: '木・森林領域',
      icon: '🌲',
      category: '木行領域',
      costText: '耗300·30s連環木刺·CD60s',
      desc: '擊敗宗主玄機子再破兩鎖覺醒的木系終極領域！將周遭所有敵人拖入太古神木【森林領域】30 秒，林海地底不斷破土刺出參天巨木尖刺，每根造成 1 倍基礎傷害！（擊敗狂戰魔猿達【大圓滿】後召喚木刺速度提升至 1.5 倍！冷卻 60 秒）'
    },
    sand_tornado: {
      id: 'sand_tornado',
      name: '沙龍捲',
      icon: '🌪️',
      category: '西漠沙術',
      costText: '耗160·7s捲上天·1/5基傷/秒·CD20s',
      desc: '於無主之城商鋪購得的西漠沙道秘術！召喚狂暴流沙龍捲將周遭敵人與 Boss 強行捲上高空，持續 7 秒，每秒造成基礎傷害 1/5 的撕裂沙暴傷害！（冷卻 20 秒）'
    },
    sand_burrow: {
      id: 'sand_burrow',
      name: '沙洞',
      icon: '🕳️',
      category: '西漠沙術',
      costText: '耗60·遁地瞬移滑鼠(≤100m)·CD10s',
      desc: '於無主之城商鋪購得的遁沙身法！在自己腳下開啟流沙洞口墜入地底，瞬間潛行傳送至滑鼠所指位置（最遠 100 公尺），再開一處沙洞破土躍出！（冷卻 10 秒）'
    },
    sand_blade_basic: {
      id: 'sand_blade_basic',
      name: '普攻沙刃',
      icon: '🗡️',
      category: '赤蠍沙術',
      costText: '耗25·CD 1秒·極速飛刃',
      desc: '擊敗【沙盜之王・赤蠍】獲得的極速沙刃！冷卻僅 1 秒，朝前方瞬發一道鋒銳赤金沙刃貫穿敵人，造成基礎攻擊 1.8 倍傷害！（冷卻 1 秒）'
    },
    sand_blade_barrage: {
      id: 'sand_blade_barrage',
      name: '沙刃',
      icon: '⚔️',
      category: '赤蠍沙術',
      costText: '耗160·10道/s共50道·CD18s',
      desc: '擊敗【沙盜之王・赤蠍】獲得的萬沙齊發絕學！從周遭地面不斷破沙召喚鋒銳沙刃朝目標狂轟，每秒 10 道、共 50 道（持續 5 秒），每道造成基礎傷害 0.25 倍！（冷卻 18 秒）'
    },
    fire_breath_arrays: {
      id: 'fire_breath_arrays',
      name: '火・噴火',
      icon: '🔥',
      category: '火行神通',
      costText: '耗120·法陣噴火(大成匯聚火柱跟鼠)·CD16s',
      desc: '擊敗赤蠍再破兩道枷鎖覺醒的【火】之神通！初開於身體兩側法陣噴火（每秒 0.5 倍基傷）；擊敗【太古噬沙巨蟲王】達【大成】後，烈焰化為超熾熱聚能火柱，即時聚集轟向滑鼠所指之處（每秒 1.2 倍基傷＋落點爆炎火柱）！（冷卻 16 秒）'
    },
    heavenly_fire: {
      id: 'heavenly_fire',
      name: '火・天火',
      icon: '☄️',
      category: '火行絕學',
      costText: '耗220·貫天巨火柱·2倍基傷/s·5s·CD26s',
      desc: '擊敗【太古噬沙巨蟲王】再破兩鎖解鎖的焚天神通！從九霄蒼穹降下一道巨大無比的貫天烈焰火光柱，對範圍內敵人持續焚燒 5 秒，每秒造成基礎傷害 2 倍（共 10 倍基傷）！擊敗【古國祭司・迦樓羅】後達【大成】，火光柱體積與範圍直接變大 2 倍！（冷卻 26 秒）'
    },
    summon_sandworm: {
      id: 'summon_sandworm',
      name: '召喚沙蟲',
      icon: '🪱',
      category: '沙蟲傳承',
      costText: '耗160·破土猛咬5倍基傷·CD18s',
      desc: '擊敗【太古噬沙巨蟲王】奪得的西漠霸主秘術！於目標敵人腳下召喚太古巨型沙蟲破土衝出猛咬一口，造成基礎傷害 5 倍的恐怖重創與漫天沙爆！（冷卻 18 秒）'
    },
    meteor_fall: {
      id: 'meteor_fall',
      name: '火・流星降落',
      icon: '🟣',
      category: '火行大圓滿',
      costText: '耗280·3顆50×50m紫隕·每顆5倍基傷·CD32s',
      desc: '擊敗【聖地巡察使・冷無霜】連開三道枷鎖覺醒的火行最終能力大圓滿！自九天星穹引下 3 顆直徑 50×50 公尺的超巨型毀滅紫色隕石接連砸落，每顆皆造成基礎傷害 5 倍的滅世爆擊與最頂級星爆衝擊波！（冷卻 32 秒）'
    },
    summon_ice_dragon: {
      id: 'summon_ice_dragon',
      name: '太一冰龍',
      icon: '🐉',
      category: '極冰聖術',
      costText: '耗180·召喚冰龍衝咬擊飛＋冰封·CD20s',
      desc: '擊敗中州太一聖地天驕【冷無霜】奪得的極冰龍術！抬手召出太古寒霜冰龍咆哮衝向敵陣，狠咬並擊飛沿途敵人，造成基礎傷害 5.5 倍的極寒重創與 2.5 秒冰封！（冷卻 20 秒）'
    },
    fire_pillars_sky: {
      id: 'fire_pillars_sky',
      name: '火・火柱鋪天',
      icon: '🔥',
      category: '火之最終式大成',
      costText: '耗240·5道移動天火柱·每秒2倍基傷×7秒·CD24s',
      desc: '擊敗【九大元素之神・金神分身】再開兩道枷鎖覺醒的火之最終式大成！天穹降下 5 道通天烈焰光柱不斷巡遊追蹤敵陣，凡觸碰者每秒承受基礎傷害 2 倍的焚天灼燒，持續 7 秒！（冷卻 24 秒）'
    },
    thousand_hands_vine_prison: {
      id: 'thousand_hands_vine_prison',
      name: '木・千手藤獄',
      icon: '🌿',
      category: '古木千手神通',
      costText: '耗200·8木手抓握3s·1倍傷/s＋吸血10%·CD22s',
      desc: '擊敗妖族古木林 Boss【千手樹妖・姥姥】再開兩道枷鎖覺醒的木系神通！於目標區域召喚 8 隻青靈巨木手抓握周圍敵人 3 秒，每秒造成基礎傷害 1 倍的絞殺傷害，並將造成傷害的 10% 轉化為自身氣血回復！（冷卻 22 秒）'
    },
    time_slow: {
      id: 'time_slow',
      name: '時間・時間緩速',
      icon: '⏳',
      category: '時間之力',
      costText: '耗200·全世界0.5倍速×10秒·CD30s',
      desc: '擊敗懸空山巔速度之王【金翅大鵬王】再開兩道枷鎖解開的時間之力！發動後整個世界（所有敵人、Boss 與攻擊彈道）進入 0.5 倍慢動作持續 10 秒，唯有你行動如常！（冷卻 30 秒）'
    },
    roc_gale: {
      id: 'roc_gale',
      name: '風・狂風',
      icon: '🌪️',
      category: '大鵬神通',
      costText: '耗160·金色狂風4.5倍基傷＋擊飛·CD16s',
      desc: '擊敗【金翅大鵬王】奪得的妖族狂風神通！展袖拍出遮天金色狂風巨浪橫掃前方，對沿途敵人造成 4.5 倍基礎傷害並將敵陣猛烈吹飛！（冷卻 16 秒）'
    },
    light_speed: {
      id: 'light_speed',
      name: '光・光速遁行',
      icon: '✨',
      category: '光之力',
      costText: '耗120·光速200自由飛行12s·CD10s',
      desc: '擊敗地心火山 Boss【熔岩巨獸・炎魔】再開兩道枷鎖覺醒的光之力！化作極致聖光以 200 超高速自由飛翔穿梭天地（按 Space 上升、C 下降、再次施放可提前落地，持續 12 秒，冷卻 10 秒）！對上【禁空】的 Boss 飛不起來。'
    },
    lava_meteors: {
      id: 'lava_meteors',
      name: '火・岩漿流星',
      icon: '☄️',
      category: '炎魔神通',
      costText: '耗260·5顆20×20岩漿大隕石3.5倍基傷·CD22s',
      desc: '擊敗【熔岩巨獸・炎魔】奪得的熔岩神通！召下 5 顆 20×20 公尺華麗燃燒的岩漿大隕石轟擊前方戰場，每顆皆引發多層火山大爆炸並造成 3.5 倍基礎傷害！（冷卻 22 秒）'
    },
    light_jet: {
      id: 'light_jet',
      name: '光・光噴射',
      icon: '🌟',
      category: '光之力',
      costText: '耗60/s·瞄準滑鼠持續光束0.5倍基傷/秒',
      desc: '擊敗【萬妖女皇・九尾天狐】再開三道枷鎖覺醒的光道秘術！朝滑鼠所在位置持續射出璀璨聖光洪流（再按或耗盡能量收招），對光束路徑與落點敵人造成每秒 0.5 倍基礎傷害！'
    },
    illusion_sun_fall: {
      id: 'illusion_sun_fall',
      name: '日・幻日墮落',
      icon: '☀️',
      category: '女皇究極大招',
      costText: '耗420·300×300大日降世18倍毀滅基傷·CD45s',
      desc: '擊敗【萬妖女皇・九尾天狐】奪得的當前最強究極神通！鏡頭拉遠見證一顆遮天蔽日的黃金幻日自蒼穹緩緩墜落，轟然引爆超新星級耀斑大爆炸，對大範圍敵人造成驚天 18 倍基礎傷害！（冷卻 45 秒）'
    },
    light_slash: {
      id: 'light_slash',
      name: '光・光斬',
      icon: '⚔️',
      category: '光之力絕殺',
      costText: '耗180·5倍基傷＋爆炸再5倍·CD9s',
      desc: '擊敗【冰原猛獁王】連破兩道枷鎖後領悟的光之力絕殺！一道快到看不見的光刃瞬間劃過戰場，路徑上的敵人受到 5 倍基礎傷害，光刃盡頭隨即聖光爆裂，再造成 5 倍基礎傷害！（冷卻 9 秒）'
    },
    light_kick: {
      id: 'light_kick',
      name: '光・光速踢',
      icon: '🦵',
      category: '光之力絕殺',
      costText: '耗90·瞬移踢擊2倍基傷·CD4s',
      desc: '擊敗【天機傀儡・玄武型】連破兩道枷鎖後領悟！「你被光速踢過嗎？」整個人化作光粒，瞬間出現在準心旁的敵人面前踢出一腳，造成 2 倍基礎傷害，踢擊的光柱會貫穿後方 34 公尺內的敵人。（冷卻 4 秒）'
    },
    zhuxian_zhu: {
      id: 'zhuxian_zhu',
      name: '誅仙・誅',
      icon: '🗡️',
      category: '上古帝兵・誅仙',
      costText: '耗220·三劍共13倍基傷·CD14s',
      desc: '擊敗【天機閣主・墨子淵】獲得！召來三柄通天帝劍，接連劈在滑鼠指向處，依序造成 4、4、5 倍基礎傷害，並炸裂大地。（冷卻 14 秒）'
    },
    zhuxian_lu: {
      id: 'zhuxian_lu',
      name: '誅仙・戮',
      icon: '🟣',
      category: '上古帝兵・誅仙',
      costText: '耗240·108刀共13倍基傷·CD18s',
      desc: '擊敗【天機閣主・墨子淵】獲得！四劍圍住目標，分三輪斬出 108 刀，合計約 13 倍基礎傷害，最後以巨大交叉斬收尾。（冷卻 18 秒）'
    },
    zhuxian_jue: {
      id: 'zhuxian_jue',
      name: '誅仙・絕',
      icon: '❄️',
      category: '上古帝兵・誅仙',
      costText: '耗160·衝斬12倍基傷·CD10s',
      desc: '擊敗【天機閣主・墨子淵】獲得！以 500 的速度一斬而過，路徑上的敵人受到 8 倍基礎傷害；留下的黑色裂隙隨後炸開，再造成 4 倍。衝刺中無敵。（冷卻 10 秒）'
    },
    zhuxian_xian: {
      id: 'zhuxian_xian',
      name: '誅仙・陷',
      icon: '🟡',
      category: '上古帝兵・誅仙',
      costText: '耗200·塌陷10倍基傷·CD16s',
      desc: '擊敗【天機閣主・墨子淵】獲得！讓大地塌成巨坑，把附近小怪吸進坑心，九柄巨劍破土而出，造成 10 倍基礎傷害。（冷卻 16 秒）'
    },
    ultimate_cannon: {
      id: 'ultimate_cannon',
      name: '究極法炮',
      icon: '🔵',
      category: '靈氣終極絕殺',
      costText: '耗盡靈力·500×500·30倍基傷·CD90s',
      desc: '擊敗【天機閣主・墨子淵】獲得！把全身靈力（至少 200）凝成一顆超大靈力球砸向滑鼠指向處，500×500 範圍內所有敵人受到 30 倍基礎傷害。（冷卻 90 秒）'
    },
    wind_blast: {
      id: 'wind_blast',
      name: '風・吹飛',
      icon: '🍃',
      category: '風之力擊退',
      costText: '耗100·周圍60公尺吹飛·CD8s',
      desc: '擊敗【天機閣主・墨子淵】連破兩道枷鎖後領悟！狂風自腳下炸開，把周圍 60 公尺內的敵人全部吹飛出去並短暫站不起來；Boss 也會被推開一小段。（冷卻 8 秒）'
    },
    wind_pressure: {
      id: 'wind_pressure',
      name: '風・威壓',
      icon: '🌬️',
      category: '風之力壓制',
      costText: '耗240·全場壓制10秒·CD40s',
      desc: '擊敗【算盡天機・盲眼老人】連破兩道枷鎖後領悟！天穹風印轟然壓下，將在場所有敵人壓在地上，移動速度只剩四分之一，每秒受到基礎傷害的十分之一，持續 10 秒。（冷卻 40 秒）'
    },
    void_cannon: {
      id: 'void_cannon',
      name: '幻・幻滅神砲',
      icon: '🌸',
      category: '機關絕殺',
      costText: '耗480·300×300·20倍基傷·CD60s',
      desc: '擊敗【天機傀儡・玄武型】奪得的機關城終極兵器！頭頂浮現玄武神砲，砲口如萬花筒綻放，續力 2.2 秒後轟出全遊戲範圍最大的 300×300 毀滅爆炸，造成 20 倍基礎傷害！（冷卻 60 秒）'
    },
    ice_hand: {
      id: 'ice_hand',
      name: '冰・冰手',
      icon: '🖐️',
      category: '冰之力絕殺',
      costText: '耗220·抓取＋連打共12倍·CD14s',
      desc: '擊敗【寒冰魔女・雪姬】連破兩道枷鎖後領悟！朝準心射出一隻巨大冰手，抓住敵人後瞬移到牠面前，左右冰拳狂轟 10 下（每下 0.8 倍基傷），最後雙拳齊出再造成 4 倍基傷！連打期間無敵。（冷卻 14 秒）'
    },
    ice_force_field: {
      id: 'ice_force_field',
      name: '冰・冰力場',
      icon: '🧊',
      category: '冰之力被動',
      costText: '被動·不耗能量',
      desc: '【被動】擊敗【寒冰魔女・雪姬】獲得！三塊冰晶在身旁不停環繞，敵人每碰到一塊就受到 1/4 基礎傷害。不必裝備也會生效；裝進欄位可隨時收起或展開。'
    }
  };

  const FORGE_FIRE_ENCHANT_PRICE = 1000000; // 上古鍛造鼎火屬性附魔費用：1,000,000 靈石！

  const MAX_ABILITY_SLOTS = 5;

  // --------------------------------------------------------------------------
  // 6. 隱藏世界觀底層狀態（供未來章節擴展，介面不對玩家提前劇透）
  //    九大屬性：金、木、水、火、土、雷、風、時間、空間（共 81 道禁制鎖）
  // --------------------------------------------------------------------------
  const HIDDEN_SHACKLE_SCHEMA = {
    totalShackles: 81,
    elements: ['metal', 'wood', 'water', 'fire', 'earth', 'thunder', 'wind', 'time', 'space'],
    shacklesPerElement: 9
  };

  function createPanguHeavenAxe() {
    return {
      id: 'relic_pangu_axe',
      name: '盤古・開天斧',
      slot: 'weapon',
      rarity: 'artifact',
      bonus: 115,
      isPanguAxe: true,
      locked: true,
      desc: '【神器・彩色】擊敗護宗陣道古師・陣法老者獲得的太古開天神器！每砍出一擊都會釋放一道兩個人一般大的開天斧氣橫掃敵陣，並賦予絕學【超大斧氣】！'
    };
  }

  // 青雲神舟・萬里巡航航點清單（造訪過的地方自動解鎖，可乘神舟任意傳送！）
  const SPIRIT_BOAT_WAYPOINTS = [
    { id: 'village', region: '第一域・新手村', name: '青石鎮廢墟', desc: '啟程之地與父母故居', x: 0, z: 54, radius: 55 },
    { id: 'scar_hall', region: '第一域・新手村', name: '破廟大殿（刀疤劉）', desc: '野狗幫盤踞破廟', x: 0, z: -18, radius: 42 },
    { id: 'burial', region: '第一域・黑風山', name: '亂葬崗（腐屍道人）', desc: '陰森腐屍古塚', x: 0, z: -195, radius: 55 },
    { id: 'wolf_peak', region: '第一域・黑風山', name: '黑風山頂（血狼王）', desc: '血狼霸主峰頂', x: 0, z: -380, radius: 52 },
    { id: 'wolf_god', region: '第一域・黑風山', name: '血狼神洞府', desc: '山頂西側秘境洞窟', x: -216, z: -380, radius: 62 },
    { id: 'market', region: '第二域・江湖邊境', name: '地下黑市（千面鬼）', desc: '市集商鋪與神裝交易', x: 0, z: -535, radius: 60 },
    { id: 'widow', region: '第二域・江湖邊境', name: '百毒門內殿（毒寡婦）', desc: '地底千毒煉窟', x: 0, z: -768, radius: 55 },
    { id: 'bell_peak', region: '第二域・江湖邊境', name: '青雲古鐘峰', desc: '山頂古鐘觀景台', x: 0, z: -990, radius: 48 },
    { id: 'water_town', region: '第二域・煙雨江湖', name: '青雲水鄉＆漕幫碼頭', desc: '煙雨古鎮與鐵掌幫', x: 0, z: -1190, radius: 68 },
    { id: 'great_river', region: '第二域・浩瀚大河', name: '浩瀚大河（河底巨鼋）', desc: '波濤大河與巨鼋海域', x: 0, z: -1460, radius: 75 },
    { id: 'underwater', region: '第三域・深海龍宮', name: '水下龍宮（水人王／陣法老者）', desc: '深海遺跡與綠門大陣', x: 0, z: -1780, radius: 95 },
    { id: 'qingyun_outer', region: '第三域・青雲仙宗', name: '青雲宗外門廣場（趙無極）', desc: '山門廣場與外門城牆', x: 0, z: -2030, radius: 75 },
    { id: 'sword_tomb', region: '第三域・青雲秘境', name: '萬古劍冢（無名殘魂）', desc: '隱藏古劍秘境墳場', x: -230, z: -2035, radius: 75 },
    { id: 'qingyun_inner', region: '第三域・青雲仙宗', name: '青雲宗內門演武廣場', desc: '內門殿宇與演武大廣場', x: 0, z: -2220, radius: 75 },
    { id: 'qingyun_core', region: '第三域・青雲核心', name: '青雲核心廣場（守門傀儡／雙長老）', desc: '四象核心廣場與三大殿', x: 0, z: -2455, radius: 95 },
    { id: 'sect_master', region: '第三域・青雲核心', name: '青雲宗・宗主大殿（玄機子）', desc: '至高宗主大殿', x: 0, z: -2618, radius: 68 },
    { id: 'endless_desert', region: '第四域・西漠罪土', name: '無盡沙海', desc: '青雲宗後方沙海・10隻毒巨蠍棲地', x: 0, z: -2765, radius: 130 },
    { id: 'lawless_city', region: '第四域・西漠罪土', name: '無主之城（超巨型荒漠大城）', desc: '流放罪修聚集之城・黑市商鋪／混混聚集地／鬥獸場', x: 0, z: -3645, radius: 260 },
    { id: 'sand_gang_turf', region: '第四域・西漠罪土', name: '無主之城・混混聚集地', desc: '120人4波沙幫混混（沙洞＆沙塵暴）', x: -155, z: -3855, radius: 140 },
    { id: 'colosseum', region: '第四域・西漠罪土', name: '無主之城・黑市鬥獸場', desc: '百勝冠軍・狂戰魔猿（80萬血）擂台下', x: 0, z: -4055, radius: 140 },
    { id: 'quicksand_zone', region: '第四域・西漠罪土', name: '流沙地帶（沙盜之王・赤蠍）', desc: '無主之城北門外沙幫哨道盡頭・115萬血小 Boss 赤蠍', x: 0, z: -4565, radius: 160 },
    { id: 'sandworm_plains', region: '第四域・西漠罪土', name: '流沙蟲原（小沙蟲棲地）', desc: '赤蠍戰場北方・潛伏地底的 15000 血小沙蟲群', x: 0, z: -4805, radius: 160 },
    { id: 'sandworm_basin', region: '第四域・西漠罪土', name: '太古沙海盆地（沙蟲王）', desc: '起伏大漠沙丘盆地・體寬 15m 長 250m 的 1,000 萬血太古噬沙巨蟲王', x: 0, z: -5450, radius: 260 },
    { id: 'ancient_ruins', region: '第四域・西漠罪土', name: '沙洞・地下古國遺跡（迦樓羅）', desc: '沙海盡頭巨型沙洞底下的地下古國豪宅遺跡・五名精英保鑣與亡靈大祭司迦樓羅（八十一道金光壁畫）', x: 0, z: -6445, radius: 180 },
    { id: 'frost_canyon', region: '第四域・西漠罪土', name: '寒霜冰原・太一巡察戰場（冷無霜）', desc: '擊碎地下古國北牆衝出後遭冰龍咬飛抵達的極寒決戰場・區域守關 300 萬血聖地巡察使冷無霜', x: 0, z: -7130, radius: 220 },
    { id: 'swamp_dragon', region: '第四章・萬妖山脈', name: '迷霧毒瘴沼澤（沼澤毒蛟）', desc: '萬妖山脈十萬大山第一道天塹・10隻 15,000 血小妖與 320 萬血 10m 龍翼巨劍 Boss【沼澤毒蛟】', x: 0, z: -7720, radius: 220 },
    { id: 'gold_god', region: '第四章・萬妖山脈', name: '新手村後的金色禁地（金神分身）', desc: '重生點正後方樹叢裡的隱密小路，盡頭是妖族護族機關', x: 0, z: 262, radius: 70, doneKey: 'goldGodDefeated' },
    { id: 'yaozu', region: '第四章・萬妖山脈', name: '古木妖林（千手樹妖・姥姥）', desc: '毒蛟戰場螺旋底下的妖族內部，深處是枯血古祭壇', x: 420, z: -8640, radius: 80, doneKey: 'laolaoDefeated' },
    { id: 'roc_king', region: '第四章・萬妖山脈', name: '懸空山巔（金翅大鵬王）', desc: '雲海之上的大鵬神台，東側斷崖通往地心火山', x: 740, z: -8658, radius: 110, doneKey: 'rocKingDefeated' },
    { id: 'volcano_core', region: '第四章・萬妖山脈', name: '地心火山（熔岩巨獸・炎魔）', desc: '一億血的炎魔，後方有上古鍛造鼎與登天傳送陣', x: 1170, z: -8720, radius: 120, doneKey: 'lavaBehemothDefeated' },
    { id: 'empress', region: '第四章・萬妖山脈', name: '九尾天宮（萬妖女皇・九尾天狐）', desc: '800×800 的黃金天宮，寶座前的齒輪門通往極北冰原', x: 1800, z: -8720, radius: 170, doneKey: 'nineTailEmpressDefeated' },
    { id: 'ice_field', region: '第五章・極北冰原', name: '極北冰原（猛獁象群）', desc: '萬里冰封、極光雪原・20 隻冰原猛獁象棲地，遠方懸浮機關城「天機閣」', x: 2876, z: -7450, radius: 170 },
    { id: 'mammoth_king', region: '第五章・極北冰原', name: '猛獁王冰湖（冰原猛獁王）', desc: '1,300 萬血史前巨獸【冰原猛獁王】盤踞的冰湖', x: 3440, z: -7450, radius: 110 },
    { id: 'ice_palace', region: '第五章・極北冰原', name: '冰晶宮殿（寒冰魔女・雪姬）', desc: '天機閣外圍大陣的陣眼・1,400 萬血冰系大能【雪姬】', x: 3238, z: -8525, radius: 100 },
    { id: 'tianji_city', region: '第五章・天機閣', name: '天機閣機關城', desc: '懸浮於暴風雪之上的機械傀儡城，長街盡頭是天工演武場', x: 5000, z: -7450, radius: 90 },
    { id: 'xuanwu_tank', region: '第五章・天機閣', name: '天工演武場（天機傀儡・玄武型）', desc: '2,000 萬血巨型戰爭機關【天機傀儡・玄武型】', x: 6020, z: -7450, radius: 340 },
    { id: 'mang_elder', region: '第五章・天機閣', name: '天機內閣（算盡天機・盲眼老人）', desc: '500 萬血、能預判出招的內閣長老【盲眼老人】', x: 7300, z: -7450, radius: 230 },
    { id: 'mo_ziyuan', region: '第五章・天機閣', name: '誅仙臺（天機閣主・墨子淵）', desc: '【區域守關】2,600 萬血、手持誅仙四劍的天機閣主【墨子淵】', x: 9000, z: -7450, radius: 380 },
    { id: 'shengdi', region: '第六章・九天十地', name: '中州聖地（上山天階）', desc: '懸浮仙山與金色天階，沿途有仙門弟子、大妖、各路天驕', x: 11000, z: -7450, radius: 90 },
    { id: 'jingang', region: '第六章・九天十地', name: '登天台（大雷音寺護法・怒目金剛）', desc: '500 萬血體修巔峰【怒目金剛】，招式全擋，只有普攻有效', x: 12590, z: -7450, radius: 290 },
    { id: 'wuxiang', region: '第六章・九天十地', name: '大雷音寺（首座・無相大師）', desc: '3,500 萬血、屠村元兇之一【無相大師】，掌法通天', x: 14600, z: -7450, radius: 320 },
    { id: 'dugu', region: '第六章・九天十地', name: '紫霄聖地（劍尊・獨孤敗）', desc: '6,500 萬血、屠村元兇之二【獨孤敗】，紫霄劍道登峰造極', x: 17200, z: -7450, radius: 350 },
    { id: 'lingxiao', region: '第六章・九天十地', name: '太一聖地（聖主・凌霄子）', desc: '三階段共 1.2 億血、屠村元兇之三【凌霄子】，會奪走你的神通；擊敗後正道成聖', x: 20400, z: -7450, radius: 380 },
    { id: 'hongmeng', region: '第六章・九天十地', name: '天外・鴻蒙道臺（天道化身・鴻蒙道祖）', desc: '【最終 Boss】三階段共 12 億血。頂天巨神，只能打他的手；地板會一塊塊碎掉，而且飛不起來', x: 23930, z: -7450, radius: 260 }
  ];

  // 體修丹遞減收益：第 1~5 顆分別 +10% / +8% / +6% / +4% / +2%（累計上限 +30%），第 6 顆起當點心吃 (+0%)
  const BODY_PILL_GAINS = [10, 8, 6, 4, 2];
  function getBodyPillBonusPct(eatenCount = 0) {
    const n = Math.max(0, Math.min(BODY_PILL_GAINS.length, Math.floor(eatenCount || 0)));
    let total = 0;
    for (let i = 0; i < n; i++) total += BODY_PILL_GAINS[i];
    return total;
  }
  function getNextBodyPillGainPct(eatenCount = 0) {
    const idx = Math.max(0, Math.floor(eatenCount || 0));
    return idx < BODY_PILL_GAINS.length ? BODY_PILL_GAINS[idx] : 0;
  }

  function createWanHuoSword() {
    return {
      id: 'relic_wan_huo_sword',
      name: '萬火劍',
      slot: 'weapon',
      rarity: 'artifact',
      bonus: 135,
      isWanHuoSword: true,
      locked: true,
      desc: '【神器・彩色】擊敗青雲宗宗主・玄機子獲得的至高火道神劍（攻擊 +135%）！每一擊都能從背後旋轉的灼炎法陣召喚 3 顆追蹤火球轟擊敵人（合計造成 1.5 倍基礎傷害）！'
    };
  }

  function createReviveAmulet() {
    return {
      id: 'relic_revive_amulet',
      name: '回魂飾',
      slot: 'accessory',
      rarity: 'artifact',
      bonus: 115,
      isReviveAmulet: true,
      locked: true,
      desc: '【彩色神器飾品】擊敗青雲宗二長老獲得的傳奇護身寶飾（能量上限 +115%）！裝備時若遭受致命傷害倒下，將自動綻放回魂金光原地復活並恢復 50% 最大血量（限觸發一次）！'
    };
  }

  function createZhuxianSwords() {
    return {
      id: 'relic_zhuxian_swords',
      name: '誅仙四劍',
      slot: 'weapon',
      rarity: 'artifact',
      bonus: 180,
      isZhuxianSwords: true,
      locked: true,
      desc: '【上古帝兵・彩色】擊敗【天機閣主・墨子淵】獲得（攻擊 +180%）！裝備後四劍自動出擊，按 0 切換型態：【環身】四劍護身，遇 Boss 合體揮砍；【執劍】手持誅劍，另外三劍伴飛；【合一】戰鬥時四劍合入手中，揮劍放出帝劍劍氣，每斬最多 2 倍基礎傷害。手持時（執劍、合一）每揮一劍還會放出一片【火劍氣】追蹤敵人，每個敵人 0.25 倍基礎傷害！'
    };
  }

  function createFatherSword() {
    return {
      id: 'relic_father_sword',
      name: '父親的傳承劍',
      slot: 'weapon',
      rarity: 'artifact',
      bonus: 250,
      isFatherSword: true,
      locked: true,
      desc: '【彩色聖器】擊敗【太一聖主・凌霄子】後取回（攻擊 +250%）！爹留下來的那把劍。劍身的金紋，在你正道成聖的那一刻全部亮起——每一劍都帶著金光。'
    };
  }

  function createLeiSword() {
    return {
      id: 'relic_lei_sword',
      name: '紫霄雷劍',
      slot: 'weapon',
      rarity: 'artifact',
      bonus: 200,
      isLeiSword: true,
      locked: true,
      desc: '【彩色神劍】擊敗【紫霄聖地劍尊・獨孤敗】獲得（攻擊 +200%）！裝備後每揮一劍，都會有紫霄神雷劈在附近最多 3 個敵人身上（Boss 優先），每道 0.5 倍基礎傷害！'
    };
  }

  function createIceSpecialSword() {
    return {
      id: 'relic_ice_special_sword',
      name: '冰劍・太一寒霜',
      slot: 'weapon',
      rarity: 'ice_special',
      bonus: 165,
      isIceSpecialSword: true,
      locked: true,
      desc: '【特級・冰特種神器】擊敗太一聖地巡察使・冷無霜獲得的極冰帝器（非彩虹品階，攻擊 +165%）！裝備後身旁懸浮【四座極冰法陣】，持續朝附近敵人噴射 4 道冰凍光束（每道每秒造成 0.25 倍基傷），且每一次揮擊皆會激射 3 枚【自動追蹤極寒冰刺】！命中一般小怪一刀立即冰封 2.5 秒；累計命中 Boss 20 次觸發【二十擊凝霜】強制冰凍 Boss 2.5 秒！'
    };
  }

  function createBloodLanternAccessory() {
    return {
      id: 'relic_blood_lantern',
      name: '枯心血燈',
      slot: 'accessory',
      rarity: 'artifact',
      bonus: 140,
      isBloodLantern: true,
      lifestealPct: 0.01,
      lifestealCap: 2500,
      locked: true,
      desc: '【彩色神飾】擊敗千年樹精【千手樹妖・姥姥】奪得的精血妖燈（能量上限 +140%）！裝備後每次攻擊命中皆會吸取造成傷害的 1% 轉化為自身氣血（單次上限 2,500 血量，續戰極強！）。'
    };
  }

  function createRocWingsArmor() {
    return {
      id: 'relic_roc_wings_armor',
      name: '金鵬神翼（翅膀）',
      slot: 'armor',
      rarity: 'artifact',
      bonus: 160,
      isRocWingsArmor: true,
      locked: true,
      desc: '【彩色神甲・飛行神翼】擊敗【金翅大鵬王】獲得的純金神翼裝甲（血量上限 +160%）！裝備後背後顯化大鵬金翼，按 [F] 鍵（或連按兩下空格）即可零耗氣絲滑飛翔，空中按 [Space] 上升、[C] 下降，高速 360° 自由滑翔戰鬥！'
    };
  }

  function createDragonShoes() {
    return {
      id: 'relic_dragon_shoes',
      name: '龍鞋',
      slot: 'boots',
      rarity: 'artifact',
      bonus: 160,
      isDragonShoes: true,
      locked: true,
      desc: '【彩色神靴】擊敗【大雷音寺首座・無相大師】獲得（移動速度 +160%）！裝備後衝刺距離變成約 2.4 倍、無敵時間更長，並有金龍虛影裹身同行！'
    };
  }

  function createIceBattleArmor() {
    return {
      id: 'relic_ice_battle_armor',
      name: '寒冰戰衣',
      slot: 'armor',
      rarity: 'ice_special',
      bonus: 165,
      isIceBattleArmor: true,
      locked: true,
      desc: '【特級・冰特種戰衣】以【冰原猛獁王】萬年冰甲鍛成（血量上限 +165%）！身處冰凍區域（寒霜冰原、冰封世界、極北冰原、南極、冰晶宮殿，或腳踏冰河時代的冰面）時，全屬性再 +10%！'
    };
  }

  return {
    PROLOGUE_CHAPTERS,
    REALM_STAGES,
    SUB_STAGES,
    LEVELS_PER_REALM,
    MAX_LEVEL,
    TRIBULATION_CONFIG,
    MARKET_SHOP_PRICES,
    FORGE_FIRE_ENCHANT_PRICE,
    LAWLESS_RESTAURANT_MENUS,
    getExpRequired,
    getRealmName,
    isMajorRealmBottleneck,
    getNextMajorRealmName,
    getObtainableXianqiAtLevel,
    getTribulationXianqiMult,
    getTribulationRawDamage,
    getTribulationStrikeDamages,
    PLAYER_BASE,
    EQUIP_SLOTS,
    SLOT_KEYS,
    RARITIES,
    createScorchedJadePendant,
    createFanjiangLegendarySword,
    createLegendaryWaterTrident,
    SPIRIT_BOAT_WAYPOINTS,
    createPanguHeavenAxe,
    createWanHuoSword,
    createReviveAmulet,
    createIceSpecialSword,
    createZhuxianSwords,
    createLeiSword,
    createFatherSword,
    createBloodLanternAccessory,
    createRocWingsArmor,
    createIceBattleArmor,
    createDragonShoes,
    rollEquipment,
    rollMobDrop,
    rollBossDrop,
    getDecomposeExp,
    ENEMIES,
    SWORD_FLIGHT_TIERS,
    getSwordFlightTier,
    getZombieSummonTier,
    getBloodQiSlashTier,
    BODY_PILL_GAINS,
    getBodyPillBonusPct,
    getNextBodyPillGainPct,
    ABILITIES,
    MAX_ABILITY_SLOTS,
    HIDDEN_SHACKLE_SCHEMA
  };
})();
