// 3D 核心數值設定、三段劍招、一級小怪、裝備系統與升級選項
(function (global) {
  const WORLD_RADIUS = 135; // 3D 草原可活動半徑（寬闊原野，外圍環繞濃密立體灰霧牆）

  // 玩家初始數值（嚴格遵循設定）
  const PLAYER_BASE = {
    baseDamage: 10,
    maxHp: 100,
    hpRegen: 5,       // 每秒回復 5 血量
    maxEnergy: 100,
    energyRegen: 15,  // 每秒回復 15 能量
    moveSpeed: 9.8,   // 3D 移動速度（公尺/秒）
    radius: 0.85,
  };

  // 召喚・劍 三段連擊定義（一套 30 能量，一劍 10 能量）
  const COMBO_MOVES = [
    {
      index: 0,
      name: '平砍',
      tag: '一式・平砍',
      multiplier: 3.0,     // 基礎傷害 × 3
      energyCost: 10,
      range: 4.9,
      arc: Math.PI * 0.92,
      duration: 0.24,
      cooldown: 0.27,
      knockback: 5.5,
      colorPrimary: 0x7dd3fc,
      colorSecondary: 0xf0cf85,
      hexText: '#ffffff',
      slashType: 'horizontal',
    },
    {
      index: 1,
      name: '上挑',
      tag: '二式・上挑',
      multiplier: 2.5,     // 基礎傷害 × 2.5
      energyCost: 10,
      range: 4.6,
      arc: Math.PI * 0.8,
      duration: 0.22,
      cooldown: 0.24,
      knockback: 6.2,
      lift: 3.4,           // 上挑微浮空感
      colorPrimary: 0xa5f3fc,
      colorSecondary: 0xfef08a,
      hexText: '#e0f2fe',
      slashType: 'upward',
    },
    {
      index: 2,
      name: '斜砍',
      tag: '三式・斜砍',
      multiplier: 3.5,     // 基礎傷害 × 3.5
      energyCost: 10,
      range: 5.8,
      arc: Math.PI * 1.05,
      duration: 0.31,
      cooldown: 0.38,
      knockback: 10.5,
      colorPrimary: 0xfde047,
      colorSecondary: 0x38bdf8,
      hexText: '#fde047',
      slashType: 'diagonal',
    },
  ];

  // 升級經驗曲線（每殺一隻拿 1 經驗）
  function getExpRequired(level) {
    if (level === 1) return 5;
    if (level === 2) return 8;
    if (level === 3) return 12;
    return 12 + (level - 3) * 5;
  }

  // 升級 4 選 1 選項（完全對應指定項目）
  const UPGRADE_OPTIONS = [
    {
      id: 'dmg',
      icon: '⚔',
      title: '基礎傷害 +2',
      apply(player) {
        player.baseDamage += 2;
      },
      describe(player) {
        const cur = player.getTotalDamage();
        const next = cur + 2;
        return `基礎傷害 ${cur} → ${next}（三連斬：${Math.round(next * 3)} / ${Math.round(next * 2.5)} / ${Math.round(next * 3.5)}）`;
      },
    },
    {
      id: 'hp',
      icon: '❤',
      title: '血量上限 +20',
      apply(player) {
        player.baseMaxHp += 20;
        player.hp = Math.min(player.getMaxHp(), player.hp + 20);
      },
      describe(player) {
        const cur = player.getMaxHp();
        return `最大血量 ${cur} → ${cur + 20}，並立刻回復 20 點生命`;
      },
    },
    {
      id: 'en',
      icon: '💠',
      title: '能量上限 +20',
      apply(player) {
        player.baseMaxEnergy += 20;
        player.energy = Math.min(player.getMaxEnergy(), player.energy + 20);
      },
      describe(player) {
        const cur = player.getMaxEnergy();
        return `最大能量 ${cur} → ${cur + 20}，可連續施展更多召喚劍連擊`;
      },
    },
    {
      id: 'enRegen',
      icon: '⚡',
      title: '能量回復 +4 / 秒',
      apply(player) {
        player.baseEnergyRegen += 4;
      },
      describe(player) {
        const cur = player.getEnergyRegen();
        return `能量恢復速度 ${cur}/s → ${cur + 4}/s，大幅加快連斬續航`;
      },
    },
    {
      id: 'time',
      icon: '⏳',
      title: '感受以往的能力・時間',
      requiresTimePower: true,
      maxLevel: 20,
      apply(player) {
        player.timePowerLevel = Math.min(player.timePowerMaxLevel, player.timePowerLevel + 1);
      },
      describe(player) {
        const lv = player.timePowerLevel;
        const maxLv = player.timePowerMaxLevel;
        const curScale = player.getTimeSlowScale().toFixed(2);
        const curDur = player.getTimeSlowDuration().toFixed(1);
        const curCd = player.getTimeSlowCooldown().toFixed(1);
        if (lv >= maxLv) {
          return `目前：世界流速 ${curScale}× · 時長 ${curDur}s · 冷卻 ${curCd}s（已觸及記憶瓶頸，無法繼續回想更深層的時間權能……）`;
        }
        const nextScale = (0.70 - (lv + 1) * 0.02).toFixed(2);
        const nextDur = (10.0 + (lv + 1) * 0.2).toFixed(1);
        const nextCd = (15.0 - (lv + 1) * 0.5).toFixed(1);
        return `冷卻 ${curCd}s→${nextCd}s (-0.5s) · 時長 ${curDur}s→${nextDur}s (+0.2s) · 世界流速 ${curScale}×→${nextScale}× (-0.02倍)`;
      },
    },
    {
      id: 'time_accel',
      icon: '⏩',
      title: '感受以往的能力・時間加速',
      requiresTimeAccel: true,
      maxLevel: 20,
      getCount(player) { return player.timeAccelLevel; },
      getMaxLevel(player) { return player.timeAccelMaxLevel; },
      apply(player) {
        player.timeAccelLevel = Math.min(player.timeAccelMaxLevel, player.timeAccelLevel + 1);
      },
      describe(player) {
        const lv = player.timeAccelLevel;
        const maxLv = player.timeAccelMaxLevel;
        const curSpd = player.getTimeAccelSpeed().toFixed(1);
        const curDur = player.getTimeAccelDuration().toFixed(1);
        const curCost = player.getTimeAccelCost();
        if (lv >= maxLv) {
          return `【時間加速 (長按 T)】目前：自身速度 ${curSpd}× · 持續 ${curDur}s · 耗能 ${curCost}（已達極限 20/20！）`;
        }
        const nextSpd = (1.5 + (lv + 1) * 0.1).toFixed(1);
        const nextDur = (10.0 + (lv + 1) * 0.5).toFixed(1);
        const nextCost = Math.max(20, 200 - (lv + 1) * 5);
        return `自身速度 ${curSpd}×→${nextSpd}× (+0.1) · 持續 ${curDur}s→${nextDur}s (+0.5s) · 耗能 ${curCost}→${nextCost} (-5)`;
      },
    },
    {
      id: 'teleport',
      icon: '🌌',
      title: '感受以往的能力・瞬間移動',
      requiresTeleport: true,
      maxLevel: 20,
      getTitle(player) {
        if (player.teleportLevel >= player.teleportMaxLevel && player.spaceHandUnlocked) {
          return '感受以往的能力・空間之手';
        }
        return '感受以往的能力・瞬間移動';
      },
      getCount(player) {
        if (player.teleportLevel >= player.teleportMaxLevel && player.spaceHandUnlocked) {
          return player.spaceHandLevel;
        }
        return player.teleportLevel;
      },
      getMaxLevel(player) {
        if (player.teleportLevel >= player.teleportMaxLevel && player.spaceHandUnlocked) {
          return player.spaceHandMaxLevel;
        }
        return player.teleportMaxLevel;
      },
      apply(player) {
        if (player.teleportLevel < player.teleportMaxLevel) {
          player.teleportLevel = Math.min(player.teleportMaxLevel, player.teleportLevel + 1);
        } else if (player.spaceHandUnlocked) {
          player.spaceHandLevel = Math.min(player.spaceHandMaxLevel, player.spaceHandLevel + 1);
        }
      },
      describe(player) {
        const lv = player.teleportLevel;
        const maxLv = player.teleportMaxLevel;
        const curCd = player.getTeleportCooldown().toFixed(1);
        const curRange = player.getTeleportRange();
        const curCost = player.getTeleportCost();
        if (lv >= maxLv) {
          if (player.spaceHandUnlocked) {
            const shLv = player.spaceHandLevel;
            const shMax = player.spaceHandMaxLevel;
            const shCost = player.getSpaceHandCost();
            const shDur = player.getSpaceHandDuration().toFixed(1);
            if (shLv >= shMax) {
              return `【空間之手】目前：耗能 ${shCost} · 持續 ${shDur}s（空間之手已回想至極限 20/20！）`;
            }
            const nextCost = 100 - (shLv + 1) * 2;
            const nextDur = (3.0 + (shLv + 1) * 0.2).toFixed(1);
            return `【空間之手 (長按 R 舉敵)】耗能 ${shCost}→${nextCost} (-2) · 持續 ${shDur}s→${nextDur}s (+0.2s)`;
          }
          return `目前：冷卻 ${curCd}s · 最遠距離 ${curRange}m · 耗能 ${curCost}（已觸及瓶頸——擊敗鬼族族長尋回創世者卷軸後可突破升級【空間之手】！）`;
        }
        const nextCd = (15.0 - (lv + 1) * 0.5).toFixed(1);
        const nextRange = 30 + (lv + 1);
        const nextCost = 50 - (lv + 1);
        return `冷卻 ${curCd}s→${nextCd}s (-0.5s) · 最遠距離 ${curRange}m→${nextRange}m (+1m) · 耗能 ${curCost}→${nextCost} (-1)`;
      },
    },
    {
      id: 'myriad_swords',
      icon: '⚔',
      title: '管理權能進化：萬劍召喚',
      requiresMyriadSwords: true,
      maxLevel: 10,
      getCount: (p) => p.myriadSwordsLevel,
      getMaxLevel: (p) => p.myriadSwordsMaxLevel,
      apply: (p) => {
        if (p.myriadSwordsLevel < p.myriadSwordsMaxLevel) p.myriadSwordsLevel += 1;
      },
      describe: (p) => {
        const lv = p.myriadSwordsLevel;
        const cnt = p.getMyriadSwordCount();
        const mult = p.getMyriadSwordMult().toFixed(2);
        const cd = p.getMyriadSwordCooldown().toFixed(1);
        if (lv >= p.myriadSwordsMaxLevel) {
          return `目前：召喚 ${cnt} 把飛劍 · 每劍 ${mult}× 傷害 · 冷卻 ${cd}s（已達萬劍歸宗極境！）`;
        }
        return `飛劍數 ${cnt}→${cnt + 2} 把 (+2) · 每劍倍率 ${mult}×→${(Number(mult) + 0.15).toFixed(2)}× · 冷卻 ${cd}s→${(Number(cd) - 0.4).toFixed(1)}s`;
      },
    },
  ];

  // 原初草原 5 種一級小怪（初始一套 3 刀 = 90 傷，第 4 刀 = 120 傷 → 每隻都是 3~4 刀解決）
  const MONSTER_TYPES = {
    slime: {
      id: 'slime',
      name: '史萊姆',
      level: 1,
      maxHp: 95,
      damage: 3,
      exp: 1,
      speed: 3.1,
      radius: 0.85,
      colorHex: 0x34d399,
      accentHex: 0xa7f3d0,
      color: '#34d399',
      accent: '#a7f3d0',
      gimmickName: '黏液滯留',
      gimmickDesc: '移動與受擊時會留下黏稠黏液灘，踩中會大幅減速 45%，並偶爾彈跳拉開距離。',
    },
    fluff: {
      id: 'fluff',
      name: '毛怪',
      level: 1,
      maxHp: 90,
      damage: 4,
      exp: 1,
      speed: 4.1,
      radius: 0.9,
      colorHex: 0xead2ac,
      accentHex: 0xfff8eb,
      color: '#e8cfa6',
      accent: '#fff7e6',
      gimmickName: '漫天絨毛',
      gimmickDesc: '受擊會受驚四處亂竄，並抖出飄浮絨毛雲，吸入會打噴嚏使攻速短暫變慢並輕微遮蔽視線。',
    },
    grassball: {
      id: 'grassball',
      name: '草球',
      level: 1,
      maxHp: 85,
      damage: 3,
      exp: 1,
      speed: 3.7,
      radius: 0.85,
      colorHex: 0x65a30d,
      accentHex: 0xbef264,
      color: '#65a30d',
      accent: '#bef264',
      gimmickName: '翻滾纏繞',
      gimmickDesc: '會縮成球高速翻滾撞開玩家，偶爾喚出草藤將你短暫束縛在原地 0.9 秒（瞬步可掙脫）。',
    },
    earthball: {
      id: 'earthball',
      name: '土球',
      level: 1,
      maxHp: 112,
      damage: 5,
      exp: 1,
      speed: 2.6,
      radius: 1.0,
      colorHex: 0x9a5b37,
      accentHex: 0xd6a47c,
      color: '#a1623b',
      accent: '#d6a47c',
      gimmickName: '縮殼硬化',
      gimmickDesc: '血量受損時會短暫展開石殼護盾（減傷 50%），並釋放震地波把貼臉的玩家震開。',
    },
    airman: {
      id: 'airman',
      name: '空氣人',
      level: 1,
      maxHp: 85,
      damage: 3,
      exp: 1,
      speed: 4.4,
      radius: 0.85,
      colorHex: 0xbae6fd,
      accentHex: 0xffffff,
      color: '#bae6fd',
      accent: '#ffffff',
      gimmickName: '化風吹飛',
      gimmickDesc: '身形飄忽若隱若現，常會化作清風瞬移閃到側面，並吹出微風氣旋把你往外推開。',
    },
  };

  const MONSTER_LIST = Object.values(MONSTER_TYPES);

  // ==================== 裝備系統（刷裝備） ====================
  const RARITIES = [
    { id: 'common',    name: '普通',     tier: 0, weight: 48, mult: 1.0, color: '#d6dde6', hex: 0xd6dde6, glow: 'rgba(214,221,230,0.45)' },
    { id: 'uncommon',  name: '精良',     tier: 1, weight: 29, mult: 1.5, color: '#5eead4', hex: 0x5eead4, glow: 'rgba(94,234,212,0.6)' },
    { id: 'rare',      name: '稀有',     tier: 2, weight: 15, mult: 2.2, color: '#60a5fa', hex: 0x60a5fa, glow: 'rgba(96,165,250,0.72)' },
    { id: 'epic',      name: '史詩',     tier: 3, weight: 6,  mult: 3.1, color: '#c084fc', hex: 0xc084fc, glow: 'rgba(192,132,252,0.82)' },
    { id: 'legendary', name: '古神遺物', tier: 4, weight: 2,  mult: 4.5, color: '#fbbf24', hex: 0xfbbf24, glow: 'rgba(251,191,36,0.95)' },
  ];

  const EQUIP_SLOTS = {
    weapon:    { id: 'weapon',    label: '召喚劍印', icon: '⚔' },
    armor:     { id: 'armor',     label: '神權披風', icon: '🛡' },
    accessory: { id: 'accessory', label: '靈能飾品', icon: '✦' },
    boots:     { id: 'boots',     label: '原初輕靴', icon: '🥾' },
  };

  const EQUIP_TEMPLATES = {
    weapon: [
      { name: '微光劍印',   prefix: ['草原', '晨露', '星屑', '破霧', '原初'] },
      { name: '裂空符劍',   prefix: ['清風', '流光', '輝金', '蒼穹', '神諭'] },
      { name: '管理者殘印', prefix: ['舊日', '覺醒', '審判', '星辰', '真理'] },
    ],
    armor: [
      { name: '旅人長袍',   prefix: ['草葉', '柔軟', '暖陽', '青苔', '堅韌'] },
      { name: '守護披風',   prefix: ['微風', '星織', '晨霧', '岩心', '聖輝'] },
      { name: '神座殘衣',   prefix: ['墜落', '古神', '蒼穹', '天幕', '永恆'] },
    ],
    accessory: [
      { name: '露珠護符',   prefix: ['澄澈', '靈泉', '微光', '聚能', '青嵐'] },
      { name: '星紋指環',   prefix: ['迴響', '秘銀', '流螢', '喚劍', '天啟'] },
      { name: '權能結晶',   prefix: ['碎裂', '共鳴', '輝耀', '神格', '創世'] },
    ],
    boots: [
      { name: '原野軟靴',   prefix: ['踏草', '輕靈', '疾風', '飛葉', '逐光'] },
      { name: '抗阻行履',   prefix: ['淨泥', '破風', '穩步', '乘雲', '星步'] },
    ],
  };

  let nextItemId = 1;

  function rollRarity() {
    const total = RARITIES.reduce((s, r) => s + r.weight, 0);
    let r = Math.random() * total;
    for (const rar of RARITIES) {
      if (r < rar.weight) return rar;
      r -= rar.weight;
    }
    return RARITIES[0];
  }

  function generateEquipment(playerLevel, forcedSlot, forcedRarityTier) {
    const slotKeys = Object.keys(EQUIP_SLOTS);
    const slot = forcedSlot || slotKeys[Math.floor(Math.random() * slotKeys.length)];
    const rarity =
      forcedRarityTier !== undefined && forcedRarityTier !== null && RARITIES[forcedRarityTier]
        ? RARITIES[forcedRarityTier]
        : rollRarity();
    const pool = EQUIP_TEMPLATES[slot];
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const prefix = tpl.prefix[Math.min(tpl.prefix.length - 1, rarity.tier + (Math.random() < 0.35 ? 1 : 0))];
    const scale = rarity.mult * (1 + (playerLevel - 1) * 0.14);

    const stats = {};
    if (slot === 'weapon') {
      stats.damage = Math.max(1, Math.round(1.4 * scale));
      if (rarity.tier >= 2) stats.energyRegen = Math.max(1, Math.round(1.1 * rarity.tier));
    } else if (slot === 'armor') {
      stats.maxHp = Math.round(12 * scale);
      stats.hpRegen = Number((0.5 * scale).toFixed(1));
    } else if (slot === 'accessory') {
      stats.maxEnergy = Math.round(10 * scale);
      stats.energyRegen = Math.max(1, Math.round(1.4 * scale));
      if (rarity.tier >= 3) stats.damage = Math.max(1, Math.round(1.0 * rarity.tier));
    } else if (slot === 'boots') {
      stats.moveSpeed = Number((0.45 * scale).toFixed(1));
      stats.resist = Math.min(55, Math.round(10 * scale));
      if (rarity.tier >= 2) stats.maxHp = Math.round(8 * rarity.tier);
    }

    return {
      id: nextItemId++,
      slot,
      name: `${prefix}${tpl.name}`,
      rarity,
      stats,
      score: Object.values(stats).reduce((a, b) => a + b, 0) + rarity.tier * 20,
    };
  }

  function formatItemStats(stats) {
    const parts = [];
    if (stats.damage) parts.push(`基礎傷害 +${stats.damage}`);
    if (stats.maxHp) parts.push(`血量上限 +${stats.maxHp}`);
    if (stats.hpRegen) parts.push(`血量回復 +${stats.hpRegen}/s`);
    if (stats.maxEnergy) parts.push(`能量上限 +${stats.maxEnergy}`);
    if (stats.energyRegen) parts.push(`能量回復 +${stats.energyRegen}/s`);
    if (stats.moveSpeed) parts.push(`移速 +${Math.round(stats.moveSpeed * 10)}%`);
    if (stats.resist) parts.push(`異常抗性 +${stats.resist}%`);
    return parts.join(' · ');
  }

  global.GameData = {
    WORLD_RADIUS,
    PLAYER_BASE,
    COMBO_MOVES,
    UPGRADE_OPTIONS,
    MONSTER_TYPES,
    MONSTER_LIST,
    RARITIES,
    EQUIP_SLOTS,
    getExpRequired,
    generateEquipment,
    formatItemStats,
  };
})(window);
