// ============================================================================
// 《八十一道枷鎖》大型 3D 仙俠大地圖：青石鎮廢墟、荒野山道與可進入的「荒山古廟大殿」
// ============================================================================

window.World3D = (() => {
  const MAP_RADIUS = 152;
  const WORLD_BOUNDS = { minX: -760, maxX: 25400, minZ: -9600, maxZ: 520 };
  const SPAWN_POINT = { x: 0, z: 92 };
  const PLAZA_CENTER = { x: 0, z: 58 };

  // 北側荒山古廟大殿（超大開闊宮殿戰場：寬 68m × 深 56m × 高 21m！）
  const HALL_BOUNDS = {
    centerX: 0,
    centerZ: -96,
    halfW: 34,       // 室內寬度 68m
    halfD: 28,       // 室內深度 56m (z: -68 到 -124)
    doorHalfW: 7.8,  // 正門寬度 15.6m
    breachHalfW: 6.5,// 後牆被打穿後的破口半寬（總寬 13m）
    floorY: 8.4,
    wallH: 21.0
  };

  const TEMPLE_CENTER = { x: HALL_BOUNDS.centerX, z: HALL_BOUNDS.centerZ };
  const TEMPLE_RADIUS = 32;
  const VILLAGE_GATE_POS = { x: 0, z: -156 };
  const BURIAL_CENTER = { x: 0, z: -214 };
  const MOUNTAIN_ROAD_START = { x: 0, z: -252 };
  const WOLF_PEAK_CENTER = { x: 0, z: -380 };
  const WOLF_GOD_CAVE_CENTER = { x: -216, z: -380 };
  const MARKET_CENTER = { x: 0, z: -528 };
  const MARKET_FLOOR_BREACH = { x: 0, z: -588 };
  const UNDERGROUND_CENTER = { x: 0, z: -678 };
  const UG_CEILING_BREACH = { x: 0, z: -818 };
  const BELL_PEAK_CENTER = { x: 0, z: -990 };
  const WATER_TOWN_CENTER = { x: 0, z: -1120 };
  const GREEN_GATE_POS = { x: 64, z: -1122 };
  const ARRAY_ELDER_CENTER = { x: 118, z: -1122 };
  const QINGYUN_GOLEM_CENTER = { x: 0, z: -2455 };
  const QINGYUN_LEFT_ELDER_HALL = { x: -162, z: -2455 };
  const QINGYUN_SECOND_ELDER_CENTER = { x: -162, z: -2455 };
  const SECOND_ELDER_HALL_BOUNDS = { minX: -230, maxX: -94, minZ: -2527, maxZ: -2383, ceilingY: 56.5 };
  const QINGYUN_RIGHT_ELDER_HALL = { x: 162, z: -2455 };
  const QINGYUN_FIRST_ELDER_CENTER = { x: 162, z: -2455 };
  const FIRST_ELDER_HALL_BOUNDS = { minX: 94, maxX: 230, minZ: -2527, maxZ: -2383, ceilingY: 56.5 };
  const QINGYUN_SECT_MASTER_HALL = { x: 0, z: -2636 };
  const QINGYUN_SECT_MASTER_CENTER = { x: 0, z: -2636 };
  const SECT_MASTER_HALL_BOUNDS = { minX: -76, maxX: 76, minZ: -2686, maxZ: -2586, ceilingY: 62.5 };
  // 第四域・西漠罪土（青雲宗後方純淨無盡沙海 ＋ 再擴 5 倍面積的超巨型「無主之城」750m×650m：含黑市商鋪、混混聚集地、黑市鬥獸場！）
  const ENDLESS_DESERT_ENTRY = { x: 0, z: -2765 };
  const LAWLESS_CITY_CENTER = { x: 0, z: -3940 };     // 總寬 750m × 總深 650m (x: -375..+375, z: -4265..-3615)
  const LAWLESS_SHOP_POS = { x: 0, z: -3685 };        // 無主之城中央大道南段【無主商鋪】
  const SAND_GANG_TURF_CENTER = { x: -215, z: -3855 }; // 西區【混混聚集地】（120人4波沙幫老巢）
  const COLOSSEUM_CENTER = { x: 0, z: -4140 };        // 北區【無主之城黑市鬥獸場】（約原無主之城大小 152m×136m，狂戰魔猿坐鎮擂台下！）
  const COLOSSEUM_PIT_RADIUS = 50;
  // 無主之城三間可進入之特色餐館（100靈石購買微幅料理增益 ≤ 1%，吃多會吃飽！）
  const LAWLESS_RESTAURANTS = [
    { id: 'roast_lamb', name: '大漠烤羊居', icon: '🍖', desc: '南街炭火烤全羊與孜然肉串香飄十里', x: -60, z: -3730, halfW: 14, halfD: 12, faceDirX: 1 },
    { id: 'noodle_tea', name: '沙海麵茶坊', icon: '🍜', desc: '十字廣場旁拉條子寬麵與酥油茶名店', x: 60, z: -3788, halfW: 14, halfD: 12, faceDirX: -1 },
    { id: 'drunk_ape_inn', name: '醉猿酒家', icon: '🍶', desc: '鬥獸場大道旁角鬥士最愛的燉肉烈酒館', x: 60, z: -3968, halfW: 14, halfD: 12, faceDirX: -1 }
  ];
  // 無主之城北門外【流沙地帶・沙盜之王赤蠍】戰場（往北後移預留沙幫混混哨道！）
  const RED_SCORPION_CENTER = { x: 0, z: -4650 };
  // 赤蠍戰場更北方：【流沙蟲原・小沙蟲棲地】(z: -4780 .. -5200)
  const SANDWORM_PLAINS_CENTER = { x: 0, z: -4980 };
  // 第四域終極巨型沙漠地形：【太古沙海盆地・沙蟲王巢穴】(z: -5220 .. -6300)
  const SANDWORM_BOSS_CENTER = { x: 0, z: -5780 };
  // 沙蟲盆地北方巨型沙洞入口 → 地下古國遺跡豪宅（前殿 5 精英保鑣 ＋ 八十一道金光壁畫神殿・迦樓羅！）
  const RUINS_SANDHOLE_POS = { x: 0, z: -6300 };
  const ANCIENT_RUINS_HALL_CENTER = { x: 0, z: -6540 };
  const GARUDA_SANCTUM_CENTER = { x: 0, z: -6790 };
  const MURAL_WALL_Z = -6905;
  const RUINS_NORTH_WALL_Z = -6925;
  // 轟碎地下古國北牆衝出後 → 遭冰龍咬飛一百公尺抵達的【寒霜冰原・太一巡察戰場】（區域守關：聖地巡察使・冷無霜）
  const FROST_CANYON_CENTER = { x: 0, z: -7240 };
  const LENG_WUSHUANG_CENTER = { x: 0, z: -7265 };
  // 第四章：萬妖山脈・十萬大山【迷霧毒瘴沼澤】（小妖棲地 ＋ 10m 龍翼巨劍 Boss：沼澤毒蛟）
  const SWAMP_ENTRY_POS = { x: 0, z: -7620 };
  const SWAMP_MOB_CENTER = { x: 0, z: -7830 };
  const SWAMP_DRAGON_CENTER = { x: 0, z: -8220 };
  // 六大獨立領域空間戰場（移至 z = -9200，與萬妖山脈迷霧沼澤完全隔離、零穿模！）
  const FIRE_PRISON_ARENA = { x: 0, z: -9200, y: 10.0, radius: 74 };
  const SWORD_PRISON_ARENA = { x: -220, z: -9200, y: 10.0, radius: 74 };
  const FOREST_DOMAIN_ARENA = { x: 220, z: -9200, y: 10.0, radius: 74 };
  const DESERT_SEA_ARENA = { x: 440, z: -9200, y: 10.0, radius: 76 };
  const FROST_WORLD_ARENA = { x: -440, z: -9200, y: 10.0, radius: 76 };
  const MYRIAD_FIRE_ARENA = { x: 640, z: -9200, y: 10.0, radius: 78 };
  const GOLD_DREAM_ARENA = { x: -640, z: -9200, y: 10.0, radius: 78 };
  const HIDDEN_GOLD_PATH_START = { x: 0, z: 108 };
  const GOLD_GOD_ARENA_CENTER = { x: 0, z: 345 };
  const SWAMP_YAOZU_SPIRAL_POS = { x: 0, z: -8220 };
  const YAOZU_INNER_ENTRY = { x: 420, z: -8180 };
  const YAOZU_INNER_CENTER = { x: 420, z: -8400 };
  const YAOZU_LAOLAO_CENTER = { x: 420, z: -8720 };
  const ROC_PEAK_CENTER = { x: 740, z: -8720 };
  const VOLCANO_DROP_LEDGE = { x: 874, z: -8720 };
  const VOLCANO_ENTRY_POS = { x: 1030, z: -8720 };
  const VOLCANO_CORE_CENTER = { x: 1280, z: -8720 };
  const FORGE_CAULDRON_POS = { x: 1388, z: -8720 };
  const EMPRESS_PORTAL_POS = { x: 1412, z: -8720 };
  const EMPRESS_PALACE_CENTER = { x: 2020, z: -8720, half: 400 }; // half＝半邊長；場地大小只改這裡
  const isInEmpressPalace = (x, z) => x >= 1560 && x < 2560 && Math.abs(z - EMPRESS_PALACE_CENTER.z) <= EMPRESS_PALACE_CENTER.half + 10;
  // 第五章・極北冰原：天宮以東的獨立大地圖；南極為猛獁王的領域空間
  const ICE_FIELD = { x: 3300, z: -7450, halfX: 480, halfZ: 360 };
  const ICE_ENTRY_POS = { x: 2856, z: -7450 };
  const MAMMOTH_KING_CENTER = { x: 3580, z: -7450 };
  const ICE_PORTAL_POS = { x: 2340, z: -8720 }; // 天宮寶座前，擊敗九尾後開啟
  const ANTARCTIC_ARENA = { x: 3300, z: -9320, y: 10.0, radius: 94 };
  // 冰晶宮殿（雪姬）：天機閣外圍陣眼；入口在猛獁王冰湖東岸
  const ICE_PALACE = { x: 3300, z: -8525, y: 14.0, radius: 100 };
  const ICE_PALACE_GATE = { x: 3678, z: -7450 };
  // 天機閣・機關城：冰晶宮殿以東的浮空城；長街（gateX→cityX1）通往天工演武場（圓形，機關戰車玄武）
  const TIANJI = { x: 5600, z: -7450, y: 20.0, gateX: 5000, cityX1: 5660, arenaX: 6020, arenaR: 372, inX: 7300, inR: 230, zxX: 9000, zxR: 380 };
  const isInTianji = (x, z) => x >= 4600 && x < 10200, isInNeige = (x, z) => x >= 6800 && x < 8200, isInZhuxian = (x, z) => x >= 8200 && x < 10200; // 天機內閣、誅仙臺也算天機閣的一部分
  const WORLD_DOMAIN_ARENA = { x: -300, z: -9420, y: 10.0, radius: 78 }; // 玩家【世界領域】
  // 第六章・九天十地・中州聖地：入口廣場 → 三座平台（仙門弟子／大妖／天驕）→ 登天台；座標相對 SHENG.x，沿 +x 一路往上
  const SHENG = { x: 11000, z: -7450, y: 20, R0: 62, w: 34, w2: 46, pr: 100, P: [{ x: 300, y: 60 }, { x: 650, y: 105 }, { x: 1000, y: 150 }], top: { x: 1590, y: 215, R: 280 }, gateX: 1330, st: [[58, 204, 34], [396, 554, 34], [746, 904, 34], [1096, 1314, 46]] };
  SHENG.h = (x) => { for (let i = 0; i < 4; i++) { const [a, b] = SHENG.st[i], y0 = i ? SHENG.P[i - 1].y : SHENG.y, y1 = i < 3 ? SHENG.P[i].y : SHENG.top.y; if (x <= a) return y0; if (x < b) return y0 + (y1 - y0) * (x - a) / (b - a); } return SHENG.top.y; };
  SHENG.ax = SHENG.x + SHENG.top.x; // 登天台中心
  const LEIYIN = { x: 14600, z: -7450, y: 215, R: 300 }, isInLeiyin = (x, z) => x >= 13500 && x < 15800; // 大雷音寺・金剛法壇（圓形）
  const ZIXIAO = { x: 17200, z: -7450, y: 260, R: 330 }, isInZixiao = (x, z) => x >= 15800 && x < 18600; // 紫霄聖地・紫霄劍臺（圓形）
  const TAIYI = { x: 20400, z: -7450, y: 320, R: 360 }, isInTaiyi = (x, z) => x >= 18600 && x < 22400; // 太一聖地・觀星臺（圓形）
  const HONG = { x: 24000, z: -7450, y: 320, R: 190, riftX: 70 }, isInHong = (x, z) => x >= 22400; // 天外・鴻蒙道臺（圓形，會碎的地板規則在 js/hongmeng3d.js）；riftX＝太一聖地那道天裂的位置
  let hmMood = 'hmvoid';
  let zixDark = false, taiDark = 0;
  let leiDark = false;
  const isInSheng = (x, z) => x >= 10200 && x < 13500, isInDengtian = (x, z) => x >= SHENG.x + SHENG.gateX - 20 && x < 13500;
  // 可走範圍：四段階梯 ∪ 四個圓臺，取最近的一個投影回去
  function clampSheng(p, r) {
    const X = p.x - SHENG.x, Z = p.z - SHENG.z, L = [[0, SHENG.R0], ...SHENG.P.map((q) => [q.x, SHENG.pr]), [SHENG.top.x, SHENG.top.R - 3]]; let best = null, bd = 1e9; const tryP = (x, z) => { const d = Math.hypot(x - X, z - Z); if (d < bd) { bd = d; best = [x, z]; } };
    for (const [cx, R] of L) { const d = Math.hypot(X - cx, Z); if (d <= R - r) return; tryP(cx + (X - cx) / d * (R - r), Z / d * (R - r)); }
    for (const [a, b, w] of SHENG.st) { const x = Math.max(a - 12, Math.min(b + 12, X)), z = Math.max(-w + r, Math.min(w - r, Z)); if (x === X && z === Z) return; tryP(x, z); }
    p.x = SHENG.x + best[0]; p.z = SHENG.z + best[1];
  }
  const isInIcePalace = (x, z) => x >= 2700 && x < 4600 && z < -8150 && z > -8900;
  const isInIceField = (x, z) => x >= 2700 && x < 4600 && Math.abs(z - ICE_FIELD.z) <= 700;
  const isInAntarctic = (x, z) => x >= 2700 && x < 4600 && z <= -8900;
  // 冰封區域（寒冰戰衣生效）：寒霜冰原、冰封世界、極北冰原、南極
  const isInFrozenArea = (x, z) => isInIceField(x, z) || isInAntarctic(x, z) || isInIcePalace(x, z) || (x < 960 && z <= -7045 && z > -7525) || Math.hypot(x - FROST_WORLD_ARENA.x, z - FROST_WORLD_ARENA.z) < 100;
  const _sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  function iceFieldHeight(x, z) {
    const dk = Math.hypot(x - MAMMOTH_KING_CENTER.x, z - MAMMOTH_KING_CENTER.z), de = Math.hypot(x - ICE_ENTRY_POS.x, z - ICE_ENTRY_POS.z);
    const flat = _sst(150, 300, dk) * _sst(22, 90, de), out = Math.max(Math.abs(x - ICE_FIELD.x) - ICE_FIELD.halfX, Math.abs(z - ICE_FIELD.z) - ICE_FIELD.halfZ);
    const w = Math.sin(x * 0.021 + z * 0.013) * 1.7 + Math.cos(x * 0.012 - z * 0.027) * 1.9 + Math.sin((x + z) * 0.041) * 0.55;
    const e = _sst(-20, 170, out); // 邊界外隆起成連綿雪山
    return 6.0 + (w + 1.6) * flat + e * (62 + Math.sin(x * 0.031 + z * 0.017) * 24 + Math.sin(z * 0.043 - x * 0.019) * 20 + Math.abs(Math.sin(x * 0.07) * Math.cos(z * 0.061)) * 22);
  }
  const NIGHTMARE_VILLAGE_ARENA = { x: 0, z: -9420, y: 10.0, radius: 78 };
  const KALPA_FIRE_ARENA = { x: 880, z: -9420, y: 10.0, radius: 76 };
  const TAIXU_ILLUSION_ARENA = { x: 1120, z: -9420, y: 10.0, radius: 92 };
  const IRON_PALM_ARENA_CENTER = { x: 0, z: -1212 };
  const RIVERBANK_CENTER = { x: 0, z: -1288 };
  const GREAT_RIVER_CENTER = { x: 0, z: -1450 };
  const GIANT_TURTLE_CENTER = { x: 0, z: -1502 };
  const UNDERWATER_RUIN_POS = { x: 0, z: -1574 };
  const UNDERWATER_ENTRY_POS = { x: 0, z: -1636 };
  const WATER_KING_CENTER = { x: 0, z: -1835 };
  const QINGYUN_SURFACE_VORTEX = { x: 0, z: -1880 };
  const QINGYUN_SPIRIT_POOL = { x: 0, z: -1940 };
  const QINGYUN_OUTER_GATE = { x: 0, z: -1950 };
  const QINGYUN_OUTER_CENTER = { x: 0, z: -2030 };
  const SWORD_TOMB_ENTRY_POS = { x: -58, z: -2035 };
  const SWORD_TOMB_CENTER = { x: -248, z: -2035 };
  const ZHAO_WUJI_CENTER = { x: 0, z: -2094 };
  const QINGYUN_INNER_WALL_Z = -2112;
  const QINGYUN_INNER_PLAZA_CENTER = { x: 0, z: -2220 };
  const SEAL_GATE_POS = { x: 0, z: -2345 };

  function isInGreatRiver(x, z) {
    return z < -1312 && z > -1592;
  }

  function isInUnderwaterWorld(x, z) {
    return z <= -1616 && z >= -1890;
  }

  function isInQingyunOuterSect(x, z) {
    return z < -1890;
  }

  function isInSwordTomb(x, z) {
    return x <= -160 && z <= -1944 && z >= -2126;
  }

  function getMountainTrailCenterX(z) {
    if (z > -248 || z < -352) return 0;
    const t = (-248 - z) / 104; // 0 -> 1
    return Math.sin(t * Math.PI * 2) * 14;
  }

  function getBellTrailCenterX(z) {
    if (z > -866 || z < -968) return 0;
    const t = (-866 - z) / 102; // 0 -> 1
    return Math.sin(t * Math.PI * 1.5) * 14;
  }

  // --------------------------------------------------------------------------
  // 地形高度函數（青石鎮 -> 大殿 -> 亂葬崗 -> 黑風山頂 -> 市集 -> 地下黑市 -> 破天登峰青雲古鐘 -> 青雲水鄉）
  // --------------------------------------------------------------------------
  function getHeightAt(x, z) {
    if (isInTianji(x, z)) return TIANJI.y;
    if (isInHong(x, z)) return HONG.y;
    if (isInTaiyi(x, z)) return TAIYI.y;
    if (isInZixiao(x, z)) return ZIXIAO.y;
    if (isInLeiyin(x, z)) return LEIYIN.y;
    if (isInSheng(x, z)) return SHENG.h(x - SHENG.x);
    // 0-gold. 新手村重生點正後方【隱蔽曲折山縫小路】(z: 104..225) 與群山環抱之【妖族護族機關・黃金神殿核心】(z >= 225)
    if (z >= 220) {
      return 2.0;
    }
    if (z > 102) {
      const t = Math.max(0, Math.min(1, (z - 102) / 118));
      const sm = t * t * (3 - 2 * t);
      const cx = Math.sin(t * Math.PI) * 11.0; // S 彎曲折山縫：從村裡完全看不到後方神殿！
      const trailMask = Math.max(0, Math.min(1, (Math.abs(x - cx) - 2.2) / 5.5));
      const flankRidge = trailMask * (8.5 + Math.sin(x * 0.18 + z * 0.11) * 2.6);
      return sm * 2.0 + flankRidge;
    }

    // 0-cave. 黑風山頂西側漫長血狼秘徑 (x: -24..-168) 與超大型【血狼神洞府】(center: -216, -380, r = 52m) 一律齊平於 22.0m！
    if (x <= -24 && z <= -316 && z >= -444) {
      const dCave = Math.hypot(x - WOLF_GOD_CAVE_CENTER.x, z - WOLF_GOD_CAVE_CENTER.z);
      if (dCave <= 60 || (x >= -168 && Math.abs(z - WOLF_PEAK_CENTER.z) <= 22)) {
        return 22.0;
      }
    }

    // -13g. 【萬妖女皇・九尾天狐 800×800 妖皇聖殿】(center: 2020, -8720, x: 1620..2420, z: -8320..-9120)：y = 12.0m！
    if (isInEmpressPalace(x, z)) {
      return 12.0;
    }
    if (isInAntarctic(x, z)) return ANTARCTIC_ARENA.y;
    if (isInIcePalace(x, z)) return ICE_PALACE.y;
    if (isInIceField(x, z)) return iceFieldHeight(x, z);
    // -14. 獨立領域空間戰場 (z <= -8900, x < 1560)：平坦領域地坪 y = 10.0m
    if (z <= -8900 && x < 1560) {
      return 10.0;
    }
    // -13f. 【地心火山・炎魔熔岩裂谷與上古鍛造爐】(960 <= x < 1560, z: -8500..-8940)：地底深處熔岩盆地 y = -40.0m！
    if (x >= 960 && x < 1560 && z <= -8500 && z >= -8940) {
      return -40.0;
    }
    // -13e. 懸空山巔・【金翅大鵬王戰場】(center: 740, -8720) ＆ 東緣火山裂谷跳躍斷崖：海拔 y = 72.0m！
    if (x >= 595 && x < 945 && z <= -8560 && z >= -8880) {
      return 72.0;
    }
    // -13d. 第四章・萬妖山脈【迷霧毒瘴沼澤】＆【妖族內部】(z <= -7525)：平坪 y = 6.0m
    if (z <= -7525) {
      return 6.0;
    }
    // -13c. 寒霜冰原・太一巡察戰場 (z <= -7045)：極寒鏡面冰原平坪 y = 6.0m！
    if (z <= -7045) {
      return 6.0;
    }
    // -13b. 轟碎地下古國北牆後的登出冰岩隧道斜坡 (-7045 < z < -6925)：由地下遺跡 (-16.0) 平順爬升至地表寒霜冰原 (+6.0)！
    if (z < -6925) {
      const upT = Math.max(0, Math.min(1, (-6925 - z) / 120));
      const upSm = upT * upT * (3 - 2 * upT);
      return -16.0 + upSm * 22.0;
    }
    // -13. 沙洞底下【地下古國遺跡豪宅】(z: -6420 .. -6925) 平坦古國地坪 y = -16.0m！
    if (z <= -6420) {
      return -16.0;
    }
    // -12c. 巨型沙洞下沉階梯坡道 (z: -6260 .. -6420)：由沙海 (y=6.0) 平順滑落至地下遺跡 (-16.0)！
    if (z < -6260 && Math.abs(x) < 58) {
      const rampT = Math.max(0, Math.min(1, (-6260 - z) / 160));
      const rampSm = rampT * rampT * (3 - 2 * rampT);
      return 6.0 - rampSm * 22.0;
    }
    // -12b. 太古沙海盆地・真實 3D 起伏沙漠地形 (-6420 < z < -5180)：平順過渡至連綿金色沙丘與環形盆地山脊！
    if (z < -5180) {
      const blend = Math.max(0, Math.min(1, (-5180 - z) / 140));
      const sm = blend * blend * (3 - 2 * blend);
      const dx = x - SANDWORM_BOSS_CENTER.x;
      const dz = z - SANDWORM_BOSS_CENTER.z;
      const dist = Math.hypot(dx, dz);
      const wave = Math.sin(x * 0.015 + z * 0.012) * 2.1 + Math.cos(x * 0.024 - z * 0.018) * 1.15 + Math.sin((x + z) * 0.008) * 1.4;
      const rimT = Math.max(0, Math.min(1, (dist - 340) / 210));
      const rimH = rimT * rimT * (26.0 + Math.sin(Math.atan2(dz, dx) * 7.0) * 7.5);
      // 南方入口大道 (z > -5500) 與北方沙洞入口大道 (z < -6080) 皆壓低保持順暢通行！
      const southFlat = (z > -5500 && Math.abs(x) < 70) ? (1 - Math.max(0, Math.min(1, (70 - Math.abs(x)) / 70)) * 0.85) : 1.0;
      const northFlat = (z < -6080 && Math.abs(x) < 65) ? (1 - Math.max(0, Math.min(1, (65 - Math.abs(x)) / 65)) * 0.92) : 1.0;
      return 6.0 + sm * (wave * 0.72 * northFlat + rimH * southFlat * northFlat);
    }
    // -12. 第四域・西漠罪土（無盡沙海、地下古國遺跡、風蝕魔窟、無主之城, z <= -2745）：金色大漠地坪 y = 6.0m
    if (z <= -2745) {
      return 6.0;
    }
    // -11b. 宗主大殿後門 → 無盡沙海斜坡古道 (-2745 < z < -2688)：10.0m -> 6.0m
    if (z < -2688) {
      const t = (-2688 - z) / 57;
      const smooth = t * t * (3 - 2 * t);
      return 10.0 * (1 - smooth) + 6.0 * smooth;
    }
    // -11. 青雲宗・外門廣場與內門城牆 (z <= -1942)：白玉仙山平坪 y = 10.0m
    if (z <= -1942) {
      return 10.0;
    }
    // -10. 水下龍宮通往青雲宗外門的登仙水雲石階 (-1942 < z < -1886)：-18.0m -> +10.0m
    if (z < -1886) {
      const t = (-1886 - z) / 56;
      const smooth = t * t * (3 - 2 * t);
      return -18.0 * (1 - smooth) + 10.0 * smooth;
    }
    // -9. 深海【水下龍宮遺跡】(-1886 <= z <= -1616)：深海沙床 y = -18.0m
    if (z <= -1616) {
      return -18.0;
    }
    // -8b. 大河最北下潛漩渦斜坡過渡 (-1616 < z <= -1592)：1.6m -> -18.0m
    if (z <= -1592) {
      const t = (-1592 - z) / 24;
      const smooth = t * t * (3 - 2 * t);
      return 1.6 * (1 - smooth) + -18.0 * smooth;
    }

    // -8. 浩瀚大河水域 (-1592 < z < -1312)：水面高度 1.6m（獲水行神通前須輕功水上飄；獲水行神通後不開水上飄只會安全下潛！）
    if (z < -1312) {
      return 1.6;
    }
    // -7. 第二章：煙雨江湖・青雲水鄉、漕幫大碼頭與大河河岸 (-1312 <= z <= -1072)，平坦地坪 y = 2.0m
    if (z <= -1072) {
      return 2.0;
    }

    // -6. 青雲古鐘峰北側下山煙雨石階 (-1072 < z < -1012)：26.0m -> 2.0m
    if (z < -1012) {
      const t = (-1012 - z) / 60;
      const smooth = t * t * (3 - 2 * t);
      return 26.0 * (1 - smooth) + 2.0 * smooth;
    }

    // -5. 青雲古鐘山頂平緩峰頂 (-1012 <= z <= -968)，山頂聳立青雲古鐘 (y = 26.0m)
    if (z <= -968) {
      const dBell = Math.hypot(x - BELL_PEAK_CENTER.x, z - BELL_PEAK_CENTER.z);
      const flat = Math.max(0, Math.min(1, (dBell - 26) / 18));
      return 26.0 + Math.sin(x * 0.06 + z * 0.06) * 2.0 * flat;
    }

    // -4. 第二座山上山蜿蜒山路 (-968 < z <= -866)：8.0m -> 26.0m（500 血 / 100 傷青雲妖狼盤踞！）
    if (z <= -866) {
      const t = (-866 - z) / 102;
      const smooth = t * t * (3 - 2 * t);
      const baseClimb = 8.0 + 18.0 * smooth;
      const cx = getBellTrailCenterX(z);
      const off = Math.max(0, Math.min(1, (Math.abs(x - cx) - 13) / 22));
      return baseClimb + Math.sin(x * 0.05 + z * 0.05) * 1.6 * off;
    }

    // -3b. 打穿毒寡婦地宮天花板後的登天石階秘道 (-866 < z < -820)：-14.0m -> +8.0m
    if (z < -820) {
      const t = (-820 - z) / 46;
      const smooth = t * t * (3 - 2 * t);
      return -14.0 * (1 - smooth) + 8.0 * smooth;
    }

    // -3. 地板底下的「地下黑市地宮」 (-820 <= z <= -626)，深埋地底 y = -14.0m
    if (z <= -626) {
      return -14.0;
    }

    // -2. 市集打穿地板後的下沉石階秘道 (-626 < z < -588)：4.0m -> -14.0m
    if (z < -588) {
      const t = (-588 - z) / 38; // 0 -> 1
      const smooth = t * t * (3 - 2 * t);
      return 4.0 * (1 - smooth) + (-14.0) * smooth;
    }

    // -1. 下山後抵達的大型「邊境黑市・青燈大市集」 (-588 <= z <= -468)：寬廣古城地坪 y = 4.0m
    if (z <= -468) {
      const marketFlat = Math.max(0, Math.min(1, (Math.abs(x) - 66) / 24));
      const edgeHill = Math.sin(x * 0.05 + z * 0.05) * 1.6 * marketFlat;
      return 4.0 + edgeHill;
    }

    // 0. 黑風山頂北側下山山路 (-468 < z < -412)：由山頂 22.0m 平順下山至市集 4.0m
    if (z < -412) {
      const t = (-412 - z) / 56; // 0 (山頂 22.0) -> 1 (市集 4.0)
      const smooth = t * t * (3 - 2 * t);
      const baseDesc = 22.0 * (1 - smooth) + 4.0 * smooth;
      const offRoad = Math.max(0, Math.min(1, (Math.abs(x) - 14) / 20));
      return baseDesc + Math.sin(x * 0.06 + z * 0.05) * 1.5 * offRoad;
    }

    // 0a. 黑風山頂平坦決戰高原 (-412 <= z <= -348)，血狼王盤踞處 (y = 22.0) ＆左側隱藏秘徑與【血狼神洞府】！
    if (z <= -348) {
      const dPeak = Math.hypot(x - WOLF_PEAK_CENTER.x, z - WOLF_PEAK_CENTER.z);
      const peakFlat = Math.max(0, Math.min(1, (dPeak - 32) / 18));
      const ridge =
        (Math.sin(x * 0.055) * Math.cos(z * 0.055) * 2.6 +
          Math.sin(x * 0.09 + z * 0.06) * 1.1) *
        peakFlat;
      return 22.0 + ridge;
    }

    // 0b. 黑風林蜿蜒上山山路 (-348 < z <= -248)：由亂葬崗 2.0m 盤山爬升至山頂 22.0m
    if (z <= -248) {
      const t = (-248 - z) / 100; // 0 -> 1
      const smooth = t * t * (3 - 2 * t);
      const baseClimb = 2.0 + 20.0 * smooth;
      const trailCx = getMountainTrailCenterX(z);
      const offTrail = Math.max(0, Math.min(1, (Math.abs(x - trailCx) - 13) / 22));
      const sideSlope =
        (Math.abs(x - trailCx) * 0.14 + Math.sin(x * 0.06 + z * 0.05) * 1.8) * offTrail;
      return baseClimb + sideSlope;
    }

    // 1. 荒村村口與亂葬崗 (-248 < z <= -144)
    if (z <= -144) {
      const roadFlat = Math.max(0, Math.min(1, (Math.abs(x) - 14) / 22));
      const burialHills =
        (Math.sin(x * 0.055) * Math.cos(z * 0.055) * 1.35 +
          Math.sin(x * 0.09 - z * 0.07) * 0.65) *
        roadFlat;
      return 2.0 + burialHills;
    }

    // 2. 大殿後牆破口通往村口的下山緩坡 (-144 < z < -124)
    if (z < -124) {
      const t = (-124 - z) / 20; // 0 (大殿 8.4) -> 1 (村口 2.0)
      const smooth = t * t * (3 - 2 * t);
      return HALL_BOUNDS.floorY * (1 - smooth) + 2.0 * smooth;
    }

    // 3. 北側大殿高台與前庭 (-124 <= z <= -50)
    if (z <= -50) {
      const dx = x - HALL_BOUNDS.centerX;
      const dz = z - (-88);
      const plateauMask = Math.max(
        0,
        Math.min(1, 1 - Math.max(Math.abs(dx) - 42, Math.abs(dz) - 40) / 16)
      );
      if (plateauMask >= 0.99) return HALL_BOUNDS.floorY;
      const hills = Math.sin(x * 0.045) * Math.cos(z * 0.045) * 1.4;
      return HALL_BOUNDS.floorY * plateauMask + hills * (1 - plateauMask);
    }

    // 壯闊山門石階坡道 (-50 < z < -24)
    if (z < -24 && Math.abs(x) < 22) {
      const t = (-24 - z) / 26; // 0 -> 1
      const smooth = t * t * (3 - 2 * t);
      const sideFade = Math.max(0, Math.min(1, (22 - Math.abs(x)) / 8));
      const sideHills = Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.1;
      return HALL_BOUNDS.floorY * smooth * sideFade + sideHills * (1 - sideFade);
    }

    // 青石鎮村莊與中段荒野起伏（保留主幹道與廣場平坦）
    const roadFlat = Math.max(0, Math.min(1, (Math.abs(x) - 10) / 18));
    const plazaDist = Math.hypot(x - PLAZA_CENTER.x, z - PLAZA_CENTER.z);
    const plazaFlat = Math.max(0, Math.min(1, (plazaDist - 15) / 16));
    const spawnDist = Math.hypot(x - SPAWN_POINT.x, z - SPAWN_POINT.z);
    const spawnFlat = Math.max(0, Math.min(1, (spawnDist - 10) / 12));
    const mask = roadFlat * plazaFlat * spawnFlat;

    const undulation =
      Math.sin(x * 0.052) * Math.cos(z * 0.048) * 1.85 +
      Math.sin(x * 0.025 + z * 0.03) * 1.25;
    return undulation * mask;
  }

  function isInsideGrandHall(x, z, margin = 0) {
    return (
      Math.abs(x - HALL_BOUNDS.centerX) <= HALL_BOUNDS.halfW - margin &&
      z <= HALL_BOUNDS.centerZ + HALL_BOUNDS.halfD - margin &&
      z >= HALL_BOUNDS.centerZ - HALL_BOUNDS.halfD + margin
    );
  }

  // --------------------------------------------------------------------------
  // 程序紋理（焦土青石地、青磚石板、大殿玄石地板）
  // --------------------------------------------------------------------------
  function createGroundTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#242622';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1 + Math.random() * 4.8;
      const p = Math.random();
      if (p < 0.34) ctx.fillStyle = 'rgba(20, 19, 17, 0.38)';
      else if (p < 0.68) ctx.fillStyle = 'rgba(54, 58, 49, 0.28)';
      else ctx.fillStyle = 'rgba(84, 71, 52, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(28, 28);
    return tex;
  }

  function createStoneTexture(repeatX = 3, repeatY = 3) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#474948';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#252726';
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = -32; x < 256; x += 64) {
        const shade = 62 + Math.random() * 20;
        ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade - 1})`;
        ctx.fillRect(x + offset + 2, y + 2, 60, 28);
        ctx.strokeRect(x + offset, y, 64, 32);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.name = 'avg#464846'; return tex;
  }

  function createHallFloorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#262428';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(205, 160, 82, 0.28)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        const c = 34 + Math.random() * 14;
        ctx.fillStyle = `rgb(${c}, ${c - 2}, ${c + 4})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
        ctx.strokeRect(x, y, 64, 64);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 5);
    return tex;
  }

  // --------------------------------------------------------------------------
  // 全地圖細節層：材質細節（世界座標石縫／木紋／瓦壟…）、天空、分區氛圍、地面植被
  //   材質類型寫在材質的 name：'d:石材類型'（見 WD_TYPES）；沒寫的依顏色自動判斷；'d:none' 不套用
  // --------------------------------------------------------------------------
  const WD_TYPES = { block: 0, pave: 1, soil: 2, sand: 3, wood: 4, metal: 5, roof: 6, ice: 7, rock: 8, cloth: 9, leaf: 10, plaster: 11, floor: 12 };
  const WD_HD = typeof window !== 'undefined' && window.GAME_DEVICE === 'mobile' ? 1 : 3; // 場地圖案的解析度倍率；手機維持原尺寸省記憶體
  let _wdTex = null;
  const _wdCol = (h) => ({ value: THREE.Color ? new THREE.Color(h) : null });
  const _wdU = { uWDt: { value: null }, uWDTime: { value: 0 }, uSkT: _wdCol(0x1d2a48), uSkG: _wdCol(0xc0673a), uSkF: _wdCol(0x2a3044) }; // uSk*：天頂／光暈／地平線色，供反射使用

  // 512² 無縫噪聲：R 雲狀雜訊、G 碎裂紋（0＝縫）、B 錯縫砌石（0＝縫，亮度＝每塊深淺）、A 纖維／刮痕
  function _wdNoiseTexture() {
    if (_wdTex || !THREE.DataTexture) return _wdTex;
    const N = 512, D = new Uint8Array(N * N * 4);
    let sd = 20261227; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const lat = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
    const val = (a, nx, ny, x, y) => { // x,y ∈ [0,1)；週期 nx × ny
      const fx = x * nx, fy = y * ny, x0 = Math.floor(fx), y0 = Math.floor(fy); let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const n = Math.max(nx, ny), g = (i, j) => a[(j % ny) * n + (i % nx)]; const p = g(x0, y0), q = g(x0 + 1, y0), r = g(x0, y0 + 1), s = g(x0 + 1, y0 + 1);
      return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
    };
    const L = [[4, .42], [9, .25], [19, .16], [47, .1], [111, .07]].map(([n, w]) => ({ n, w, a: lat(n) })), fA = lat(128), fB = lat(256);
    const C = 14, px = new Float32Array(C * C), py = new Float32Array(C * C); for (let i = 0; i < C * C; i++) { px[i] = 0.12 + rnd() * 0.76; py[i] = 0.12 + rnd() * 0.76; }
    const tone = lat(16);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, k = (y * N + x) * 4;
      let r = 0; for (const o of L) r += val(o.a, o.n, o.n, u, v) * o.w;
      const cx = u * C, cy = v * C, ix = Math.floor(cx), iy = Math.floor(cy); let d1 = 9, d2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = ix + i, gy = iy + j, q = ((gy + C) % C) * C + (gx + C) % C, dx = gx + px[q] - cx, dy = gy + py[q] - cy, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      const crack = Math.min(1, (d2 - d1) * 5.5 + (r - 0.5) * 0.35);
      const rows = 8, cols = 4, row = Math.floor(v * rows), bx = u * cols + (row % 2) * 0.5, col = Math.floor(bx) % cols, ex = Math.min(bx % 1, 1 - bx % 1) / cols * rows, ey = Math.min(v * rows % 1, 1 - v * rows % 1), e = Math.min(ex, ey) + (r - 0.5) * 0.05;
      const brick = Math.max(0, Math.min(1, (e - 0.025) * 16)) * (0.62 + tone[row * 16 + col] * 0.38);
      const fib = val(fA, 128, 5, u, v) * 0.6 + val(fB, 256, 11, u, v) * 0.4;
      D[k] = r * 255; D[k + 1] = Math.max(0, crack) * 255; D[k + 2] = brick * 255; D[k + 3] = fib * 255;
    }
    const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipMapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    _wdU.uWDt.value = t; return (_wdTex = t);
  }

  // 每種材質寫出 h＝高度(公尺)、c＝亮度、moss、snow、wdTn＝色偏；q＝沿表面的公尺座標，up＝朝上的面，wdP＝一個像素涵蓋幾公尺（遠處用來淡掉細縫）
  const _WD_FN = {
    block: `vec4 g = T(q * 0.23), n = T(q * 0.031), m = T(q * 0.93), s = slab(q + (g.ra - 0.5) * 0.06, vec2(1.42, 0.6), 0.3); float e = s.x - smoothstep(0.52, 0.72, g.r) * 0.07 * s.z, sm = seam(e, 0.012), bv = smoothstep(0.0, 0.11, e);
      h = sm * 0.02 + bv * 0.022 + s.w * 1.6 + g.r * 0.05 + m.r * 0.014; c = mix(0.36, 1.0, sm) * (0.84 + bv * 0.16) * (0.72 + s.y * 0.46) * (0.64 + n.r * 0.7) * (0.74 + g.r * 0.5) * (0.86 + m.r * 0.28); wdTn = mix(vec3(1.07, 1.0, 0.9), vec3(0.92, 1.0, 1.1), s.z); moss = smoothstep(0.5, 0.72, n.r + (g.r - 0.5) * 0.3) * (1.0 - sm * 0.55 * bv) * 0.8;`,
    pave: `vec4 g = T(q * 0.21), n = T(q * 0.023), f = T(q * 0.03 + 0.4), m = T(q * 0.87), s = slab(q + (g.ra - 0.5) * 0.05, vec2(1.95, 1.22), 0.42); float br = step(0.93, s.y), e = s.x - smoothstep(0.5, 0.7, g.r) * 0.09 * s.z, sm = seam(e, 0.014), bv = smoothstep(0.0, 0.1, e), ck = smoothstep(0.0, 0.05 + wdP * 0.3, f.g + step(s.z, 0.66));
      h = sm * 0.02 + bv * 0.016 + s.w * 2.0 + g.r * 0.04 + m.r * 0.01 + ck * 0.014 - br * 0.03; c = mix(0.44, 1.0, sm) * (0.86 + bv * 0.14) * mix(0.55, 1.0, ck) * (0.76 + s.y * 0.4) * (0.62 + n.r * 0.74) * (0.72 + g.r * 0.54) * (0.86 + m.r * 0.28) * (1.0 - br * 0.22); wdTn = mix(vec3(1.08, 1.0, 0.88), vec3(0.91, 1.0, 1.1), s.z); moss = smoothstep(0.46, 0.68, n.r + (g.r - 0.5) * 0.4) * (1.0 - sm * bv * 0.86) * 0.85 + br * 0.4;`,
    floor: `vec4 a = T(q * 0.045), n = T(q * 0.017), g = T(q * 0.19), m = T(q * 0.9), s = slab(q, vec2(2.4, 2.4), 0.0); float e = s.x - smoothstep(0.6, 0.76, g.r) * 0.05 * s.z, sm = seam(e, 0.007), bv = smoothstep(0.0, 0.05, e), vn = 1.0 - smoothstep(0.0, 0.09, a.g);
      h = sm * 0.01 + bv * 0.007 + s.w * 0.8 + g.r * 0.012 + m.r * 0.002; c = mix(0.42, 1.0, sm) * (0.84 + s.y * 0.26) * (0.74 + n.r * 0.52) * (0.86 + g.r * 0.28) * (1.0 - vn * 0.2 * step(0.35, s.z)); wdTn = mix(vec3(1.04, 1.0, 0.95), vec3(0.95, 1.0, 1.06), s.z);`,
    carve: `vec4 s = slab(q, vec2(2.3, 1.5), 0.3); float sm = seam(s.x, 0.007); vec4 a = T(q * 0.045), n = T(q * 0.017), g = T(q * 0.21), m = T(q * 0.87); float ck = smoothstep(0.0, 0.05 + wdP * 0.25, a.g + step(n.a, 0.52)); h = g.r * 0.03 + m.r * 0.008 + ck * 0.012 + sm * 0.008 + s.w * 0.6; c = mix(0.74, 1.0, sm) * (0.9 + s.y * 0.2) * mix(0.6, 1.0, ck) * (0.7 + n.r * 0.6) * (0.78 + g.r * 0.44) * (0.88 + m.r * 0.24);`,
    arena: `vec2 d = q - uCen.xy; float r = length(d), an = atan(d.y, d.x) * 0.15915494; vec4 g = T(q * 0.21), n = T(q * 0.021), m = T(q * 0.87), a = T(q * 0.033); float ri = floor(r / 2.3), nn = max(6.0, floor((ri + 0.5) * 2.3 * 6.2832 / 3.3)), x = an * nn + hs(vec2(ri, 3.1)), ci = floor(x), fx = x - ci, fr2 = r / 2.3 - ri; ci = mod(ci + nn * 4.0, nn);
      vec2 ee = vec2(min(fx, 1.0 - fx) * r * 6.2832 / nn, min(fr2, 1.0 - fr2) * 2.3); float k1 = hs(vec2(ci, ri)), k2 = hs(vec2(ri + 9.0, ci)), e = min(ee.x, ee.y) - smoothstep(0.5, 0.72, g.r) * 0.1 * k2, sm = seam(e, 0.016), bv = smoothstep(0.0, 0.12, e), ck = smoothstep(0.0, 0.06 + wdP * 0.3, a.g + step(k2, 0.6));
      h = sm * 0.022 + bv * 0.018 + (k1 - 0.5) * 0.02 + g.r * 0.04 + m.r * 0.01 + ck * 0.014; c = mix(0.36, 1.0, sm) * mix(0.55, 1.0, ck) * (0.76 + k1 * 0.42) * (0.68 + n.r * 0.64) * (0.74 + g.r * 0.5) * (0.86 + m.r * 0.28); wdTn = mix(vec3(1.06, 1.0, 0.9), vec3(0.93, 1.0, 1.08), k2);`,
    soil: `vec4 a = T(q * 0.19), n = T(q * 0.027), g = T(q * 0.071), f = T(q * 0.61), p2 = T(q * 1.07); vec2 pg = q / 0.17, pi = floor(pg); float pr = hs(pi), pw = 0.12 + 0.3 * hs(pi + 17.0); float gv = smoothstep(0.5, 0.64, g.r * 0.62 + a.r * 0.38), pb = smoothstep(pw, pw * 0.45, length((fract(pg) - 0.5 - (vec2(pr, hs(pi + 5.0)) - 0.5) * 0.36) * mix(vec2(0.75, 1.35), vec2(1.35, 0.8), pr)) + (f.r - 0.5) * 0.5) * step(0.68, fract(pr * 13.0)) * gv * (1.0 - smoothstep(0.03, 0.16, wdP)); h = a.r * 0.08 + g.r * 0.12 + f.r * 0.03 + pb * 0.018;
      c = 1.12 * (0.5 + n.r) * (0.5 + a.r * 0.66 + f.r * 0.36) * mix(1.0, 0.9 + pb * (0.35 + pr * 0.5), gv); wdTn = mix(vec3(1.0), vec3(1.1, 1.05, 1.02), gv * 0.8); moss = smoothstep(0.42, 0.58, n.r + (a.r - 0.5) * 0.35 + (f.r - 0.5) * 0.15) * 0.85 * (1.0 - gv * 0.7);`,
    sand: `vec4 n = T(q * 0.012), g = T(q * 0.24), m = T(q * 0.9), b = T(q * 0.043); float wv = q.y * 0.9 + q.x * 0.42 + n.r * 11.0 + b.r * 2.6, f1 = fract(wv * 1.7), r1 = f1 < 0.7 ? f1 / 0.7 : (1.0 - f1) / 0.3, k1 = (1.0 - smoothstep(0.04, 0.2, wdP)) * smoothstep(0.36, 0.56, b.r + (g.r - 0.5) * 0.3), f2 = fract(wv * 0.13), r2 = f2 < 0.74 ? f2 / 0.74 : (1.0 - f2) / 0.26; r2 = r2 * r2 * (3.0 - 2.0 * r2);
      h = r1 * 0.04 * k1 + r2 * 0.34 + g.r * 0.05 + m.r * 0.012; c = (0.68 + n.r * 0.56) * (0.84 + r2 * 0.22) * (0.94 + (r1 - 0.4) * 0.16 * k1) * (0.84 + g.r * 0.32) * (0.9 + m.r * 0.2); wdTn = mix(vec3(0.95, 0.97, 1.04), vec3(1.05, 1.0, 0.94), r2);`,
    snow: `vec4 n = T(q * 0.013), g = T(q * vec2(0.05, 0.16)), m = T(q * 0.83), b = T(q * 0.034); float wv = q.y * 0.8 - q.x * 0.5 + n.r * 14.0 + b.r * 4.0, f2 = fract(wv * 0.11), r2 = f2 < 0.72 ? f2 / 0.72 : (1.0 - f2) / 0.28; r2 = r2 * r2 * (3.0 - 2.0 * r2); float ic = smoothstep(0.60, 0.68, n.r + (b.r - 0.5) * 0.45), ck = 1.0 - smoothstep(0.0, 0.08, b.g);
      h = (r2 * 0.42 + g.r * 0.16 + m.r * 0.015) * (1.0 - ic * 0.85); c = (0.8 + r2 * 0.2) * (0.84 + g.r * 0.3) * (0.95 + m.r * 0.1); vec2 gl = floor(q * 17.0); float sp = step(0.988, hs(gl)) * step(0.35, fract(hs(gl + 4.0) * 7.0 + dot(wdV, vec3(9.0, 5.0, 7.0)))) * (1.0 - smoothstep(0.012, 0.05, wdP)); c += sp * 1.1 * (1.0 - ic); wdTn = mix(mix(vec3(0.82, 0.93, 1.12), vec3(1.03, 1.01, 0.99), r2), vec3(0.40, 0.68, 0.92) * (0.8 + ck * 0.9), ic * 0.8);`,
    wood: `float pi = floor(q.x / 0.72), pf = q.x / 0.72 - pi, k = hs(vec2(pi, 1.7)), ly = q.y / 3.4 + k * 5.0, li = floor(ly), lf = ly - li, k2 = hs(vec2(pi, li)), e = min(min(pf, 1.0 - pf) * 0.72, min(lf, 1.0 - lf) * 3.4), sm = seam(e, 0.005); vec4 a = T(q * vec2(0.36, 0.11) + k2), n = T(q * 0.05), g = T(q * vec2(0.9, 0.2) + k2 * 3.0); float nl = length(vec2(abs(pf - 0.5) * 0.72 - 0.2, min(lf, 1.0 - lf) * 3.4 - 0.12));
      h = sm * 0.014 + a.a * 0.014 + g.a * 0.005 + (k2 - 0.5) * 0.008; c = (0.46 + a.a * 0.82 + g.a * 0.2) * (0.72 + n.r * 0.56) * mix(0.42, 1.0, sm) * (0.8 + k2 * 0.4) * mix(0.45, 1.0, max(smoothstep(0.012, 0.022, nl), smoothstep(0.01, 0.04, wdP))); wdTn = mix(vec3(1.06, 1.0, 0.92), vec3(0.95, 1.0, 1.05), k);`,
    metal: `vec4 a = T(q * 0.27), n = T(q * 0.06), m = T(q * 0.8); h = a.a * 0.004 + a.r * 0.012 + m.r * 0.004; c = (0.72 + n.r * 0.52) * (0.86 + a.a * 0.24) * (0.9 + m.r * 0.2); wdTn = mix(vec3(1.0), vec3(0.72, 0.96, 0.9), smoothstep(0.56, 0.74, n.r + (a.r - 0.5) * 0.4) * 0.45);`,
    roof: `vec3 wp = vWP + wdO, hn = vWN; vec2 d = normalize(hn.xz + 1e-4); float u2 = abs(hn.y) > 0.985 ? wp.x : dot(wp.xz, vec2(-d.y, d.x)), v2 = abs(hn.y) > 0.985 ? wp.z : wp.y / max(0.25, sqrt(1.0 - hn.y * hn.y)); float ff = clamp(wdP * 2.4, 0.0, 1.0), rb = mix(abs(fract(u2 * 1.6) - 0.5) * 2.0, 0.62, ff), fv = fract(v2 * 1.7), rw = mix(fv, 0.5, ff), id = hs(vec2(floor(u2 * 1.6), floor(v2 * 1.7))); vec4 n = T(q * 0.05), g = T(q * 0.4);
      h = (1.0 - rb * rb) * 0.07 + rw * 0.03 + id * 0.012 * (1.0 - ff) + g.r * 0.01; c = (0.4 + (1.0 - rb * rb) * 0.85) * (0.74 + rw * 0.34) * mix(1.0, 0.72 + id * 0.5, 1.0 - ff) * (0.64 + n.r * 0.6) * (0.86 + g.r * 0.28); moss = smoothstep(0.54, 0.74, n.r) * (0.35 + rb * 0.65) * 0.7;`,
    ice: `vec4 a = T(q * 0.034), n = T(q * 0.011), g = T(q * 0.13), m = T(q * 0.8); vec2 pv = up ? wdV.xz / max(0.3, -wdV.y) : vec2(0.0); vec4 d1 = T((q + pv * 0.35) * 0.041 + 0.3), d2 = T((q + pv * 1.1) * 0.027 + 0.6); float k = 1.0 - smoothstep(0.0, 0.05 + wdP * 0.2, a.g), k2 = 1.0 - smoothstep(0.0, 0.05, g.g), k3 = 1.0 - smoothstep(0.0, 0.12, d1.g), k4 = 1.0 - smoothstep(0.0, 0.16, d2.g);
      float sn = smoothstep(0.5, 0.62, n.r + (g.r - 0.5) * 0.34 + (a.r - 0.5) * 0.3); h = g.r * 0.02 - k * 0.02 + sn * (0.05 + g.r * 0.1 + m.r * 0.02); c = (0.58 + n.r * 0.4 + d1.r * 0.3) + k * 0.7 + k2 * 0.1 + k3 * 0.3 + k4 * 0.2 + smoothstep(0.72, 0.8, d2.r) * 0.25; wdTn = mix(vec3(0.86, 1.0, 1.08), vec3(1.0), k); snow = sn * 0.88;`,
    rock: `vec4 a = T(q * 0.047), n = T(q * 0.013), g = T(q * 0.19), f = T(vec2(q.x * 0.03, q.y * 0.11)), m = T(q * 0.71); float rg = 1.0 - abs(a.r * 2.0 - 1.0), st = up ? 0.5 : f.r, ck = smoothstep(0.0, 0.07 + wdP * 0.1, a.g), c2 = smoothstep(0.0, 0.1, g.g); h = rg * 0.14 + g.r * 0.09 + st * 0.16 + ck * 0.03 + m.r * 0.03 + c2 * 0.012;
      c = mix(0.62, 1.0, ck) * mix(0.84, 1.0, c2) * (0.42 + n.r * 0.55 + rg * 0.28) * (0.74 + g.r * 0.5) * (0.72 + st * 0.56) * (0.84 + m.r * 0.32); wdTn = mix(vec3(1.07, 1.0, 0.92), vec3(0.93, 1.0, 1.08), f.a); moss = up ? smoothstep(0.42, 0.6, a.r) * 0.8 : smoothstep(0.55, 0.72, n.r) * 0.4;`,
    cloth: `vec4 n = T(q * 0.05), g = T(q * 0.4); float wf = 1.0 - smoothstep(0.008, 0.035, wdP); vec2 wv = sin(q * 120.0) * wf, t = fract(q * 0.42) - 0.5, t2 = fract(q * 0.42 + 0.5) - 0.5; float r = length(t), a = atan(t.y, t.x), pt = 0.2 + 0.055 * cos(a * 8.0), aw = 0.012 + wdP * 0.42, or = smoothstep(aw, 0.0, abs(r - pt)) + smoothstep(aw, 0.0, abs(r - 0.33)) + smoothstep(0.07 + aw, 0.07 - aw, r) + smoothstep(aw, 0.0, abs(length(t2) - 0.09 - 0.03 * cos(atan(t2.y, t2.x) * 4.0))) + smoothstep(aw * 0.7, 0.0, abs(abs(t.x) + abs(t.y) - 0.47)) * 0.6; or = min(or, 1.0) * (1.0 - smoothstep(0.06, 0.3, wdP));
      h = g.a * 0.004 + or * 0.008 + (wv.x * wv.y) * 0.0012 + n.r * 0.05; c = (0.74 + n.r * 0.44) * (0.96 + wv.x * wv.y * 0.08) * (1.0 + or * 0.3) * (0.9 + g.a * 0.18); wdTn = mix(vec3(1.0), vec3(1.12, 1.16, 0.95), or * 0.6);`,
    leaf: 'vec4 a = T(q * 0.31), n = T(q * 0.09), f = T(q * 0.83); float lf = min(f.g, 0.7) * 0.7 + a.r * 0.6; h = lf * 0.09 + n.r * 0.04; c = (0.2 + lf * 1.1) * (0.5 + n.r * 1.0);',
    plaster: `vec4 a = T(q * 0.08), n = T(q * 0.022), g = T(q * 0.33), m = T(q * 0.9); float ck = smoothstep(0.0, 0.05, a.g + step(0.5, n.r)), ex = up || wdS > 0.42 ? 0.0 : smoothstep(0.80 - uMoss * 0.1, 0.82 - uMoss * 0.1, n.r + (g.r - 0.5) * 0.2); h = a.r * 0.03 + g.r * 0.014 + m.r * 0.004 + ck * 0.006; c = (0.7 + n.r * 0.46) * (0.86 + a.r * 0.26) * (0.92 + g.r * 0.16) * mix(0.78, 1.0, ck);
      if (ex > 0.0) { vec4 s = slab(q, vec2(0.46, 0.15), 0.0); float sm = seam(s.x, 0.008); h = mix(h, sm * 0.012 - 0.03 + g.r * 0.01, ex); c = mix(c, mix(0.35, 1.0, sm) * (0.5 + s.y * 0.34), ex); wdTn = mix(wdTn, vec3(1.0, 0.86, 0.76), ex); }`
  };
  const _WD_BUMP = { inlay: 0, floor: 0.8, leaf: 1.2, metal: 0.9 };
  _wdU.uMoss = { value: 1 }; _wdU.uHQ = { value: 1 }; _wdU.uWet = { value: 0 };

  // 各材質的飽和度壓縮、污漬、反射強度：漆、布、沙不會再像塑膠
  const _WD_LOOK = { block: [.5, .5, .1], pave: [.5, .45, .3], soil: [.3, .3, .05], sand: [.56, .3, 0], snow: [.3, .12, .1], wood: [.3, .5, .1], metal: [.34, .5, 1], roof: [.45, .55, .3], ice: [.45, .2, .8], rock: [.45, .5, .08], cloth: [.42, .4, 0], leaf: [.35, .3, .05], plaster: [.52, .5, .1], floor: [.45, .45, .6], carve: [.24, .2, .36], arena: [.36, .45, .3], inlay: [.5, .8, 0] };
  function _wdPatch(m, type) {
    if (m.userData.wd || !(_WD_FN[type] || type === 'inlay')) return;
    if (m.map && /^avg#/.test(m.map.name || '')) { m.color.multiply(new THREE.Color(parseInt(m.map.name.slice(4), 16))); m.map = null; } // 舊的重複石磚貼圖改由著色器逐塊畫
    if (type === 'floor' && m.map) type = 'carve';
    m.userData.wd = type; m.extensions = { derivatives: true }; const std = m.type === 'MeshStandardMaterial', basic = m.type === 'MeshBasicMaterial', lam = m.type === 'MeshLambertMaterial', lit = std || lam, mossy = /block|pave|soil|roof|rock/.test(type) && !basic, wet = /pave|soil|arena|carve/.test(type), relief = !!m.map && /carve|arena|inlay|pave/.test(type), [sat, grime, refl] = _WD_LOOK[type], f1 = (v) => v.toFixed(3), bk = _WD_BUMP[type] === undefined ? 1 : _WD_BUMP[type];
    if (/soil|sand|ice|snow/.test(type) && m.map && m.map.wrapS === THREE.RepeatWrapping) { m.map.wrapS = m.map.wrapT = THREE.MirroredRepeatWrapping; m.map.needsUpdate = true; } // 鏡像重複，消除貼圖接縫
    if (m.map && m.map.image) { m.map.anisotropy = Math.max(8, m.map.anisotropy || 1); m.map.needsUpdate = true; } // 斜看也清楚
    if (lam) { m.defines = Object.assign(m.defines || {}, { STANDARD: '' }); }
    m.onBeforeCompile = (sh) => {
      if (lam) { const L = THREE.ShaderLib.standard; sh.vertexShader = L.vertexShader; sh.fragmentShader = L.fragmentShader; sh.uniforms.roughness = { value: type === 'metal' ? 0.42 : /floor|carve/.test(type) ? 0.62 : 0.9 }; sh.uniforms.metalness = { value: type === 'metal' ? 0.6 : 0 }; } // Lambert 只在頂點打光，改走逐像素
      Object.assign(sh.uniforms, _wdU); sh.uniforms.uCen = { value: m.userData.cen || new THREE.Vector4() }; sh.uniforms.uMt = { value: relief && m.map.image ? 1.6 / (m.map.image.width || 512) : 0 };
      sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wq = vec4(transformed, 1.0); vec3 wn = normal;
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;
        #endif
        vWP = (modelMatrix * wq).xyz; vWN = normalize(mat3(modelMatrix) * wn); }`);
      sh.fragmentShader = `uniform sampler2D uWDt; uniform vec3 uSkT, uSkG, uSkF; uniform float uMoss, uHQ, uWet, uMt; uniform vec4 uCen; varying vec3 vWP; varying vec3 vWN; float wdC, wdF, wdW, wdP, wdS, wdD = 0.0, wdA = 0.0; vec3 wdG = vec3(0.0), wdTn = vec3(1.0), wdV, wdO = vec3(0.0);
        #define T(p) texture2D(uWDt, p)
        float hs(vec2 p) { vec3 a = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
        float seam(float e, float w) { return mix(smoothstep(w - 0.004, w + 0.014 + wdP * 1.4, e), 0.9, clamp(wdP * 7.0 - 0.2, 0.0, 1.0)); }
        vec4 slab(vec2 q, vec2 z, float sp) { // 一塊塊石板：離邊緣幾公尺、兩個亂數、微微傾斜的高度
          float r = floor(q.y / z.y), x = q.x / z.x + hs(vec2(r, 7.3)), c = floor(x), f = x - c, k = hs(vec2(c, r)), w = 1.0;
          if (k < sp) { float s = 0.34 + 0.32 * fract(k * 37.0); if (f < s) { w = s; f /= s; } else { w = 1.0 - s; f = (f - s) / w; c += 0.5; } }
          float fy = q.y / z.y - r, k1 = hs(vec2(c * 7.0 + 3.0, r + 3.7)), k2 = hs(vec2(r + 9.1, c * 5.0 + 1.0)); vec2 e = vec2(min(f, 1.0 - f) * w * z.x, min(fy, 1.0 - fy) * z.y); float R = min(0.08, z.y * 0.2), mn = min(e.x, e.y);
          return vec4(mn > R ? mn : R - length(max(R - e, 0.0)), k1, k2, ((f - 0.5) * w * z.x * (k1 - 0.5) + (fy - 0.5) * z.y * (k2 - 0.5)) * 0.022 + (fract(k1 * 7.0) - 0.5) * 0.008); }
        void wd(vec2 q, bool up, out float h, out float c, out float moss, out float snow) { h = 0.0; c = 1.0; moss = 0.0; snow = 0.0; ${_WD_FN[type] || 'vec4 a = T(q * 0.09); h = a.r * 0.02; c = 0.7 + a.r * 0.5;'} }
        ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 an = abs(vWN); bool up = an.y > 0.72; vec3 t1 = up || an.x <= an.z ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0), t2 = up ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0); vec2 q = vec2(dot(vWP, t1), dot(vWP, t2)), fw = fwidth(q);
          wdV = normalize(vWP - cameraPosition); wdP = min(1.5, max(min(fw.x, fw.y) * 1.6, max(fw.x, fw.y) * 0.5)); { vec3 b0 = diffuseColor.rgb; float m0 = max(b0.r, max(b0.g, b0.b)); wdS = max((m0 - min(b0.r, min(b0.g, b0.b))) / (m0 + 0.001), step(0.002, length(fwidth(vWN)))); } float ds = length(vWP - cameraPosition), h1, c1, mo, sn, h2, c2, m2, s2; wd(q, up, h1, c1, mo, sn); vec3 tn = wdTn;
          float fd = exp(-ds * ${/sand|soil|ice|snow/.test(type) ? '0.011' : '0.014'}); wdF = fd; vec2 gr = vec2(0.0);
          ${bk ? `if (uHQ > 0.5 && fd > 0.24) { float ep = max(0.022, wdP); wdO = t1 * ep; wd(q + vec2(ep, 0.0), up, h2, c2, m2, s2); gr.x = (h2 - h1) / ep; wdO = t2 * ep; wd(q + vec2(0.0, ep), up, h2, c2, m2, s2); gr.y = (h2 - h1) / ep; gr = clamp(gr * ${f1(bk)}, -1.2, 1.2) * fd * smoothstep(0.24, 0.34, fd); }` : ''}
          vec3 base = diffuseColor.rgb; float mxc = max(base.r, max(base.g, base.b)), mnc = min(base.r, min(base.g, base.b)), sa = (mxc - mnc) / (mxc + 0.001);
          ${relief ? `
          #ifdef USE_MAP
          { vec3 lw = vec3(0.4, 0.5, 0.1); float l0 = dot(texture2D(map, vUv).rgb, lw), lx = dot(texture2D(map, vUv + vec2(uMt, 0.0)).rgb, lw), ly = dot(texture2D(map, vUv + vec2(0.0, uMt)).rgb, lw); vec2 mg = vec2(lx - l0, up ? l0 - ly : ly - l0) * 3.2; gr += clamp(mg, -0.7, 0.7) * exp(-ds * 0.006); } // 圖案的明暗交界變成雕刻的稜線
          #endif
          wdA = smoothstep(0.22, 0.5, sa) * smoothstep(0.22, 0.5, mxc);` : ''}
          ${wet ? 'if (up) { wdD = smoothstep(0.565, 0.645, T(q * 0.019 + 0.3).r * 0.74 + T(q * 0.083).r * 0.26 - h1 * 0.5) * smoothstep(0.96, 0.99, vWN.y) * uWet; gr *= 1.0 - wdD * 0.94; }' : ''}
          wdG = t1 * gr.x + t2 * gr.y; wdG -= vWN * dot(wdG, vWN); float em = clamp(-dot(wdG, vec3(-0.5, 0.78, 0.36)) * ${lit ? '0.55' : '1.5'}, -0.5, 0.6);
          wdC = c1; float lum = dot(base, vec3(0.3, 0.6, 0.1)); base = mix(base, vec3(lum), smoothstep(0.2, 0.9, sa) * ${f1(sat)}) * mix(1.0, ${/carve|arena/.test(type) ? '0.9' : '0.72'}, smoothstep(0.45, 1.0, mxc)) * mix(vec3(1.0), tn, 0.35 + 0.65 * fd);
          float g1 = T(q * 0.0131 + 0.17).r, g2 = up ? T(q * 0.047).r : T(vec2(q.x * 0.071, q.y * 0.019)).r; wdW = clamp((g1 * 0.55 + g2 * 0.45 - 0.36) * 3.2, 0.0, 1.0);
          base *= mix(vec3(1.0), mix(vec3(0.5, 0.47, 0.43), vec3(1.08), wdW), ${f1(grime)});
          diffuseColor.rgb = base * mix(1.0, c1, 0.5 + 0.5 * fd) * (1.0 + em) + base * em * 0.2;
          ${mossy ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.13, 0.06) * (0.5 + c1) * (0.35 + lum * 2.6) * (1.0 + em), mo * smoothstep(-0.2, 0.7, vWN.y) * uMoss);' : ''}
          ${type === 'ice' ? 'diffuseColor.rgb *= up ? 0.8 : mix(0.62, 1.12, T(vWP.xz * 0.05 + vWP.y * 0.09).r);' : ''}
          ${type === 'inlay' ? 'float wr = smoothstep(0.3, 0.56, T(q * 0.13).r * 0.6 + T(q * 0.61).r * 0.4); diffuseColor.rgb *= 0.62; diffuseColor.a *= 0.25 + 0.75 * wr;' : ''}
          ${type === 'ice' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.64, 0.78) * (0.9 + em * 1.6), sn * smoothstep(0.3, 0.9, vWN.y));' : ''}
          ${wet ? 'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.44, 0.47), wdD);' : ''} }`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor * (1.35 - wdC * 0.35) + (1.0 - wdW) * ${type === 'metal' ? '0.3' : '0.08'}, 0.12, 1.0); roughnessFactor = mix(roughnessFactor, 0.34, wdA * 0.8); roughnessFactor = mix(roughnessFactor, 0.09, wdD);`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal = normalize(normal - (viewMatrix * vec4(wdG, 0.0)).xyz * 1.15);`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { totalEmissiveRadiance *= ${type === 'metal' ? '0.4' : type === 'ice' || type === 'leaf' ? '0.7' : '0.55'} * (0.5 + wdC * 0.5);
            vec3 vd = wdV, wn = normalize(vWN - wdG * 0.7), rf = reflect(vd, wn); float fr = pow(1.0 - max(0.0, dot(-vd, wn)), 4.0), gl = 1.0 - roughnessFactor;
            vec3 sk = mix(uSkF, uSkT, smoothstep(0.05, 0.8, rf.y)) + uSkG * exp(-abs(rf.y - 0.06) * 7.0) * 0.55; sk = mix(sk * 0.22, sk, smoothstep(-0.25, 0.1, rf.y)); ${type === 'metal' ? '' : 'sk *= min(1.0, 0.24 / (dot(sk, vec3(0.333)) + 0.001));'} // 白天場景的天空很亮，反光設上限免得地板泛白
            ${type === 'metal' ? 'totalEmissiveRadiance += diffuseColor.rgb * (sk * 1.5 + 0.1) * (0.35 + gl) + sk * fr * 0.3 * gl;' : refl > 0 ? `totalEmissiveRadiance += sk * (0.04 + fr) * gl * gl * ${f1(refl * 1.6)};` : ''}
            ${relief ? 'totalEmissiveRadiance += diffuseColor.rgb * (sk * 1.1 + 0.04) * wdA;' : ''}
            ${wet ? 'totalEmissiveRadiance += sk * (0.06 + 0.94 * fr) * wdD * (0.55 + 0.9 * smoothstep(0.42, 0.7, T(rf.xz / (0.3 + abs(rf.y)) * 0.11).r));' : ''} }`)
          .replace('#include <fog_fragment>', `
          #ifdef USE_FOG
            float fogFactor = min(1.0, (1.0 - exp(- fogDensity * fogDensity * fogDepth * fogDepth)) * 1.07); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
          #endif`);
      if (basic) sh.fragmentShader = sh.fragmentShader.replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 outgoingLight = reflectedLight.indirectDiffuse;
          { vec3 wn = normalize(vWN * sign(-dot(vWN, wdV) + 1e-5) - wdG * 0.7), rf = reflect(wdV, wn); float fr = pow(1.0 - max(0.0, dot(-wdV, wn)), 4.0); vec3 sk = mix(uSkF, uSkT, smoothstep(0.05, 0.8, rf.y)) + uSkG * exp(-abs(rf.y - 0.06) * 7.0) * 0.55; outgoingLight += diffuseColor.rgb * sk * wdA * 1.2 + sk * fr * (0.12 * wdC + wdD * 0.4); }`);
    };
    m.customProgramCacheKey = () => 'wd-' + type + (std ? 's' : basic ? 'b' : 'l') + (relief ? 'r' : '');
    m.needsUpdate = true;
  }

  // 寫實水面：兩層流動波紋、菲涅耳反射天色、日光碎光、深淺變化
  function _wdWater(m) {
    if (m.userData.wd) return; m.userData.wd = 'water'; m.map = null; m.emissive.multiplyScalar(0.3); m.opacity = Math.max(m.opacity, 0.92); m.extensions = { derivatives: true };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, _wdU); sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uWDt; uniform float uWDTime; uniform vec3 uSkT, uSkG, uSkF; varying vec3 vWP;\n' + sh.fragmentShader.replace('#include <output_fragment>', 'WD_OUT').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'WD_OUT').replace('WD_OUT', `
        { vec2 q = vWP.xz; float t = uWDTime; vec3 vd = normalize(vWP - cameraPosition); float ds = length(vWP - cameraPosition), k = exp(-ds * 0.013);
          vec2 a = q * 0.022 + vec2(t * 0.006, t * 0.011), b = q * 0.061 - vec2(t * 0.017, t * 0.004), c = q * 0.19 + vec2(-t * 0.02, t * 0.03);
          #define W(o) (texture2D(uWDt, a + (o) * 0.022).r * 1.5 + texture2D(uWDt, b + (o) * 0.061).r * 0.8 + texture2D(uWDt, c + (o) * 0.19).r * (0.08 + 0.3 * k))
          float h = W(vec2(0.0)), hx = W(vec2(0.35, 0.0)), hz = W(vec2(0.0, 0.35)); vec3 n = normalize(vec3((h - hx) * 1.5 * (0.25 + k), 1.0, (h - hz) * 1.5 * (0.25 + k)));
          vec3 r = reflect(vd, n); r.y = abs(r.y); float fr = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(-vd, n)), 4.0);
          vec3 sk = mix(uSkF, uSkT, smoothstep(0.05, 0.7, r.y)) + uSkG * exp(-r.y * 7.0) * 0.5; float lu = dot(diffuse, vec3(0.3, 0.6, 0.1));
          vec3 deep = mix(diffuse, vec3(lu), 0.35) * (0.28 + 0.4 * smoothstep(1.0, 1.7, h)); float s = pow(max(0.0, dot(r, normalize(vec3(-0.32, 0.36, -0.88)))), 220.0) + 0.35 * pow(max(0.0, dot(r, normalize(vec3(-0.34, 0.58, 0.24)))), 90.0); s *= 0.25 + 0.75 * k;
          float fm = smoothstep(1.66, 1.9, h) * k * 0.12; gl_FragColor = vec4(mix(deep, sk * 1.15, fr * 0.85) + (uSkG * 0.5 + 0.5) * s * 0.8 + fm, diffuseColor.a); }`);
    };
    m.customProgramCacheKey = () => 'wd-water'; m.needsUpdate = true;
  }
  const _wdMoss = _wdU.uMoss;

  function _wdGuess(m) { // 沒標記的材質：依顏色判斷
    if (m.metalness > 0.4) return 'metal';
    if (m.type === 'MeshBasicMaterial') return m.map ? 'floor' : null;
    const c = m.color; if (!c) return null; const mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b), s = mx > 0 ? (mx - mn) / mx : 0;
    if (s > 0.62 && c.r === mx && c.g < c.r * 0.45) return 'cloth';
    if (s > 0.35 && c.r === mx && mx < 0.45) return 'wood';
    if (s > 0.35 && c.g === mx) return 'leaf';
    return mx > 0.6 ? 'plaster' : 'block';
  }

  // 發光小物（原本是純色三角錐／菱形）：錐 → 搖曳火焰，菱形／球 → 有明暗的燈籠
  function _wdGlow(m, flame) {
    if (m.userData.wdl) return; m.userData.wdl = 1; if (flame) { m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; }
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, _wdU); sh.vertexShader = 'uniform float uWDTime; varying vec3 vGN, vGV; varying float vGY; varying vec3 vGP;\n' + sh.vertexShader.replace('#include <project_vertex>', `
        vec3 gw = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vGY = uv.y; ${flame ? 'float gk = uv.y * uv.y; transformed.xz += vec2(sin(uWDTime * 7.0 + gw.x * 3.0 + uv.y * 5.0), cos(uWDTime * 6.1 + gw.z * 3.0 + uv.y * 4.0)) * gk * uFw; transformed.y += sin(uWDTime * 9.0 + gw.x + gw.z) * gk * uFw * 1.2;' : ''}
        #include <project_vertex>
        vGN = normalMatrix * normal; vGV = -mvPosition.xyz; vGP = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      if (flame) { sh.uniforms.uFw = { value: 0.13 }; sh.vertexShader = 'uniform float uFw;\n' + sh.vertexShader; }
      sh.fragmentShader = 'uniform sampler2D uWDt; uniform float uWDTime; varying vec3 vGN, vGV; varying float vGY; varying vec3 vGP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float nv = abs(dot(normalize(vGN), normalize(vGV))); ${flame ? `float n = texture2D(uWDt, vec2((vGP.x + vGP.z) * 0.33, vGP.y * 0.16 - uWDTime * 0.42)).r, k = smoothstep(0.05, 0.75, nv - (1.0 - n) * 0.35 - vGY * 0.25);
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.0, 0.62, 0.45), mix(diffuseColor.rgb, vec3(1.0, 0.95, 0.8), 0.6) * 1.5, k * (1.0 - vGY * 0.75)); diffuseColor.a *= smoothstep(0.0, 0.3, nv - (1.0 - n) * 0.3 * (0.4 + vGY)) * 0.95;`
          : 'float cap = smoothstep(0.4, 0.47, abs(vGY - 0.5)); diffuseColor.rgb *= (0.42 + 0.95 * pow(nv, 1.4)) * mix(1.0, 0.14, cap) * (0.86 + 0.14 * step(0.18, fract(vGY * 9.0)));'} }`);
    };
    m.customProgramCacheKey = () => (flame ? 'wd-flame' : 'wd-lamp'); m.needsUpdate = true;
  }

  // ── 積木幾何自動換成自然形體：松針／闊葉樹冠、岩山、巨石、飛簷屋頂、樹幹、圓滑柱身 ──
  const _wdGeoCache = new Map(), _wdLeafMats = new Map(); let _wdLeafTex = null;
  function _wdLeafTexture() { // 左半：松枝；右半：闊葉叢
    if (_wdLeafTex) return _wdLeafTex; const S = 512, c = document.createElement('canvas'); c.width = S * 2; c.height = S; const g = c.getContext('2d'); let sd = 77; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const sh = (v) => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; };
    g.lineCap = 'round'; const twig = (x, y, a, L, w) => { const n = L / 5 | 0; for (let i = 0; i < n; i++) { const t = i / n, px = x + Math.cos(a) * L * t, py = y + Math.sin(a) * L * t, nl = (34 - t * 20) * (0.7 + r() * 0.5); for (const s of [-1, 1]) { const b = a + s * (0.75 + r() * 0.45); g.strokeStyle = sh(0.42 + r() * 0.5); g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * nl, py + Math.sin(b) * nl); g.stroke(); } } g.strokeStyle = sh(0.3); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); };
    for (let i = 0; i < 9; i++) { const y = 30 + i * 48, L = 80 + i * 17; for (const s of [-1, 1]) twig(S / 2, S - y, -Math.PI / 2 + s * (1.15 - i * 0.05), 215 - i * 19 + r() * 20, 4); } twig(S / 2, S - 8, -Math.PI / 2, S - 40, 8);
    for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 205, x = S * 1.5 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, b = r() * 6.283, L = 24 + r() * 22; g.save(); g.translate(x, y); g.rotate(b); const k = 0.4 + r() * 0.55; g.fillStyle = sh(k); g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -L * 0.62, L, 0); g.quadraticCurveTo(0, L * 0.62, -L, 0); g.fill(); g.strokeStyle = sh(k * 0.7); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore(); }
    // 透明處填入平均色，避免縮小時出現黑白邊
    const im = g.getImageData(0, 0, S * 2, S), D = im.data; for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 8) D[i] = D[i + 1] = D[i + 2] = 130;
    const t = new THREE.DataTexture(new Uint8Array(D.buffer), S * 2, S, THREE.RGBAFormat); t.flipY = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return (_wdLeafTex = t);
  }
  function _wdLeafMat(m) {
    let L = _wdLeafMats.get(m); if (L) return L; const map = _wdLeafTexture(); L = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, color: m.color.clone().multiplyScalar(2.1), emissive: m.emissive ? m.emissive.clone() : 0, emissiveIntensity: (m.emissiveIntensity || 0) * 0.3 }); const hs = {}; L.color.getHSL(hs); L.color.setHSL(hs.h * 0.8 + 0.05, Math.min(0.38, hs.s * 0.62), Math.min(0.42, Math.max(0.2, hs.l)));
    L.userData.wd = 'leaf'; L.onBeforeCompile = (sh) => { sh.uniforms.uT = _wdU.uWDTime; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 w0 = modelMatrix * vec4(position, 1.0); float w = sin(uT * 1.3 + w0.x * 0.35 + w0.z * 0.27) + 0.45 * sin(uT * 3.3 + w0.x * 1.1 + w0.y); transformed.xz += vec2(0.05, 0.035) * w * (0.4 + abs(uv.x - 0.5)); }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>').replace('#include <lights_lambert_vertex>', '#include <lights_lambert_vertex>\n vLightBack = vLightFront; vIndirectBack = vIndirectFront;'); };
    L.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42 }); _wdLeafMats.set(m, L); return L;
  }
  function _wdCardGeo(cards) { // cards：[中心, 右向量, 上向量, 右半?, 明暗, 法線]
    const P = [], N = [], U = [], C = [], I = []; cards.forEach(([o, r, u, k, s, n], q) => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { P.push(o[0] + r[0] * a + u[0] * b, o[1] + r[1] * a + u[1] * b, o[2] + r[2] * a + u[2] * b); N.push(...n); U.push(k * 0.5 + (a + 1) * 0.25, (b + 1) / 2); C.push(s, s, s); }); I.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); });
    const g = new THREE.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]].forEach(([k, a, n]) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n))); g.setIndex(I); return g;
  }
  function _wdPineGeo(R, H, v) { // 錐形樹冠 → 輪生下垂松枝
    const cards = [], rows = Math.max(4, Math.min(8, Math.round(H * 1.6))); for (let i = 0; i < rows; i++) { const t = i / rows, y = -H / 2 + H * t * 0.92, L = (R * (1 - t) * 1.18 + R * 0.12), n = 7 - (i / rows * 3 | 0); for (let j = 0; j < n; j++) { const a = (j + _wdHash(i, j, v) * 0.5 + (i % 2) * 0.5) / n * 6.283, dr = -0.24 - _wdHash(i, j, v + 5) * 0.22 + t * 0.35, c = Math.cos(a), s = Math.sin(a), k = L * (0.85 + _wdHash(i, j, v + 9) * 0.3), roll = (_wdHash(i, j, v + 3) - 0.5) * 0.7; cards.push([[c * k * 0.5, y + dr * k * 0.5 + 0.1, s * k * 0.5], [-s * k * 0.46, roll * k * 0.3, c * k * 0.46], [c * k * 0.5, dr * k * 0.5, s * k * 0.5], 0, 0.55 + t * 0.55 + _wdHash(i, j, v + 7) * 0.25, [c * 0.55, 0.8, s * 0.55]]); } }
    for (let j = 0; j < 3; j++) { const a = j * 1.05 + v; cards.push([[0, H * 0.32, 0], [Math.cos(a) * R * 0.3, 0, Math.sin(a) * R * 0.3], [0, H * 0.26, 0], 0, 1.15, [0, 1, 0]]); } return _wdCardGeo(cards);
  }
  function _wdBushGeo(R, v) { // 團狀樹冠 → 闊葉叢
    const cards = [], n = Math.round(Math.min(54, 26 + R * 5)); for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.85, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + v, d = [q * Math.cos(a), y, q * Math.sin(a)], k = R * (0.68 + _wdHash(i, v, 1) * 0.3), z = R * (0.36 + _wdHash(i, v, 2) * 0.18), b = _wdHash(i, v, 4) * 6.283, tx = [-Math.sin(a), 0, Math.cos(a)], ty = [-d[1] * Math.cos(a), q, -d[1] * Math.sin(a)], cb = Math.cos(b), sb = Math.sin(b), tl = (_wdHash(i, v, 6) - 0.5) * 1.3; const r = tx.map((e, j) => (e * cb + ty[j] * sb + d[j] * tl) * z), u = tx.map((e, j) => (-e * sb + ty[j] * cb) * z); cards.push([d.map((e, j) => e * k * (j === 1 ? 0.8 : 1)), r, u, 1, 0.5 + (y + 1) * 0.3 + _wdHash(i, v, 8) * 0.25, [d[0] * 0.8, d[1] * 0.8 + 0.4, d[2] * 0.8]]); } return _wdCardGeo(cards);
  }
  const _wdRidge = (x, y, z) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { const n = _wdN3(x * f, y * f, z * f); s += (1 - Math.abs(n * 2 - 1)) * a; a *= 0.5; f *= 2.13; } return s; };
  function _wdN3(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), h = (a, b, c) => _wdHash(X + a, Y + b, Z + c), l = (a, b, t) => a + (b - a) * t; return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w); }
  function _wdCragGeo(rt, rb, H, v, open) { // 錐／柱岩體 → 嶙峋山岩（底部與高度不變，碰撞照舊）
    const g = new THREE.CylinderGeometry(rt, rb, H, 36, Math.min(26, Math.max(8, Math.round(H / rb * 9))), open), p = g.attributes.position, R = Math.max(rt, rb); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (y + H / 2) / H, r = Math.hypot(x, z); if (r < 1e-4 && t < 0.5) continue; const a = Math.atan2(z, x), k = 1.7, n = _wdRidge(Math.cos(a) * k + v * 7, y / R * 1.15, Math.sin(a) * k + v * 3), st = Math.round(n * 7) / 7 * 0.5 + n * 0.5, off = (st - 0.5) * R * 0.72 * (0.35 + 0.65 * Math.min(1, r / R + 0.25)); const e = r > 1e-4 ? (r + off * (t > 0.97 && rt > 0.1 ? 0.5 : 1)) / r : 0; x *= Math.max(0.12, e); z *= Math.max(0.12, e); if (t > 0.05) y += (n - 0.5) * H * 0.16 * (rt < 0.1 ? 1 : 0.35); p.setXYZ(i, x, y, z); }
    const f = g.toNonIndexed(); g.computeVertexNormals(); const q = g.toNonIndexed(); f.computeVertexNormals(); const A = f.attributes.normal.array, B = q.attributes.normal.array; for (let i = 0; i < A.length; i++) A[i] = A[i] * 0.55 + B[i] * 0.45; f.setAttribute('position', q.attributes.position); return f;
  }
  function _wdBoulderGeo(R, v) { const g = new THREE.IcosahedronGeometry(R, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R; let n = _wdRidge(x * 1.1 + v * 5, y * 1.1, z * 1.1 + v), c = 1; for (let k = 0; k < 7; k++) { const a = _wdHash(k, v, 1) * 6.283, e = _wdHash(k, v, 2) * 1.8 - 0.75, q = Math.sqrt(Math.max(0, 1 - e * e)), d = x * Math.cos(a) * q + y * e + z * Math.sin(a) * q, m = 0.62 + _wdHash(k, v, 3) * 0.24; if (d > m) c = Math.min(c, m / d); } c *= 0.94 + (n - 0.5) * 0.24; p.setXYZ(i, x * c * R * 1.1, y * c * R * 1.05, z * c * R * 1.1); } g.computeVertexNormals(); return g; } // 平面切削出岩石稜角
  function _wdRoofGeo(R, H) { // 四角錐屋頂 → 凹曲飛簷、瓦壟、屋脊
    const P = [], N = 40, M = 12, I = [], at = (s, i, t, li) => { const u = i / N * 2 - 1, a0 = Math.PI / 2 * s, e = 0.7071 * R * 1.07, q = Math.pow(Math.abs(u), 5) * t * t * t, k = e * t, x = u * k, z = k, y = H * (Math.pow(1 - t, 1.45) - 0.5) + q * R * 0.13 + li, c = Math.cos(a0 + Math.PI / 4), n = Math.sin(a0 + Math.PI / 4); return [x * c + z * n, y, -x * n + z * c]; };
    for (let s = 0; s < 4; s++) { const b = P.length / 3; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) P.push(...at(s, i, j / M, (i % 4 === 0 ? 0.03 : i % 4 === 2 ? 0 : 0.015) * R * 0.55 * (0.4 + j / M * 0.6))); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = b + j * (N + 1) + i; I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
      const c = P.length / 3; for (let i = 0; i <= N; i++) { P.push(...at(s, i, 1, 0.02 * R)); P.push(...at(s, i, 0.985, -0.035 * R)); } for (let i = 0; i < N; i++) { const a = c + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
      const d = P.length / 3, w = 0.028 * R; for (let j = 0; j <= M; j++) { const t = j / M * 1.02, p = at(s, N, Math.min(1, t), 0), l = Math.hypot(p[0], p[2]) || 1, tx = -p[2] / l, tz = p[0] / l; [[-w, 0], [-w * 0.7, w * 1.9], [w * 0.7, w * 1.9], [w, 0]].forEach(([o, h]) => P.push(p[0] * (t > 1 ? 1.02 : 1) + tx * o, p[1] + h, p[2] * (t > 1 ? 1.02 : 1) + tz * o)); } for (let j = 0; j < M; j++) for (let i = 0; i < 3; i++) { const a = d + j * 4 + i; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } const e = d + M * 4; I.push(e, e + 1, e + 2, e, e + 2, e + 3); }
    const f = P.length / 3, z = R * 0.028, pr = [[2.6, -1.2], [2.6, 0], [1.9, 0.5], [1.2, 0.8], [1.9, 1.5], [2.3, 2.3], [1.9, 3.1], [1.0, 3.7], [0.5, 4.3], [0.75, 4.7], [0.02, 6.2]]; pr.forEach(([r0, y]) => { for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.2832; P.push(Math.cos(a) * r0 * z, H / 2 + y * z, Math.sin(a) * r0 * z); } }); for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < 12; i++) { const a = f + j * 13 + i; I.push(a, a + 13, a + 1, a + 1, a + 13, a + 14); } // 寶頂
    for (let s = 0; s < 4; s++) for (let q = 0; q < 4; q++) { const p = at(s, N, 0.7 + q * 0.085, 0.05 * R), b = P.length / 3, t = R * 0.018; [[-t, 0, -t], [t, 0, -t], [t, 0, t], [-t, 0, t], [0, t * (q ? 3 : 5), 0]].forEach(([x, y, zz]) => P.push(p[0] + x, p[1] + y, p[2] + zz)); I.push(b, b + 4, b + 1, b + 1, b + 4, b + 2, b + 2, b + 4, b + 3, b + 3, b + 4, b); } // 脊獸
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function _wdShardGeo(R, H, v) { // 冰錐 → 一簇六角冰晶，尖端偏斜
    const P = [], h = (i, k) => _wdHash(i, v, k), tri = (...t) => t.forEach((q) => P.push(...q)); const shard = (x, z, r, L, lx, lz, k) => { const n = 6, y0 = -H / 2, ring = (t, s) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + k, q = r * s * (0.8 + h(i, k + 2) * 0.4); return [x + lx * t * L + Math.cos(a) * q, y0 + L * (t + (t > 0.5 ? (h(i, k + 5) - 0.5) * 0.16 : 0)), z + lz * t * L + Math.sin(a) * q]; }), A = ring(0, 1), B = ring(0.68, 0.74), tp = [x + lx * L + r * 0.25, y0 + L, z + lz * L]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], B[i], A[j]); tri(A[j], B[i], B[j]); tri(B[i], tp, B[j]); } };
    shard(0, 0, R * 0.72, H, 0, 0, 1); for (let i = 0; i < 5; i++) { const a = i * 1.257 + v, L = H * (0.28 + h(i, 9) * 0.36); shard(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, R * (0.26 + h(i, 11) * 0.2), L, Math.cos(a) * 0.34, Math.sin(a) * 0.34, i + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
  }
  function _wdTrunkGeo(rt, rb, H, v) { const g = new THREE.CylinderGeometry(rt, rb, H, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (y + H / 2) / H, a = Math.atan2(z, x), k = 1 + 0.13 * Math.sin(a * 5 + v + t * 3) * (1 - t * 0.6) + Math.pow(1 - t, 7) * (0.55 + 0.4 * Math.sin(a * 4 + v)); p.setXYZ(i, x * k + Math.sin(t * 4 + v) * rb * 0.28 * t * (1 - t) * 4, y, z * k + Math.cos(t * 3 + v) * rb * 0.22 * t * (1 - t) * 4); } g.computeVertexNormals(); return g; }
  // ── 建築雕飾：倒角方塊、壁柱牆面、須彌座、柱礎柱頭、斗拱、浮雕陣圈、地毯花邊（外框不超出原本尺寸，碰撞照舊） ──
  function _wdBoxes(list) { // list：[cx,cy,cz,w,h,d,倒角,繞y角度]；一次合成一個幾何，稜邊法線圓滑
    const P = [], N = [], U = [], I = []; list.forEach(([cx, cy, cz, w, h, d, bv = 0.03, ry = 0]) => {
      const H = [w / 2, h / 2, d / 2], b = Math.min(bv, H[0] * 0.45, H[1] * 0.45, H[2] * 0.45), o = P.length / 3, id = (a, x, y, z) => o + a * 8 + (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0), c = Math.cos(ry), s = Math.sin(ry);
      for (let a = 0; a < 3; a++) for (let k = 0; k < 8; k++) { const q = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1], p = q.map((e, i) => e * (H[i] - (i === a ? 0 : b))), n = [0, 0, 0]; n[a] = q[a]; P.push(cx + p[0] * c + p[2] * s, cy + p[1], cz - p[0] * s + p[2] * c); N.push(n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c); const u = a === 0 ? -p[2] * q[0] / H[2] : p[0] * (a === 2 ? q[2] : 1) / H[0], v = a === 1 ? -p[2] * q[1] / H[2] : p[1] / H[1]; U.push(u * 0.5 + 0.5, v * 0.5 + 0.5); }
      const tri = (i, j, k) => { const v = (t) => [P[t * 3], P[t * 3 + 1], P[t * 3 + 2]], A = v(i), B = v(j), C = v(k), e = B.map((x, q) => x - A[q]), f = C.map((x, q) => x - A[q]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], g = [(A[0] + B[0] + C[0]) / 3 - cx, (A[1] + B[1] + C[1]) / 3 - cy, (A[2] + B[2] + C[2]) / 3 - cz]; if (m[0] * g[0] + m[1] * g[1] + m[2] * g[2] >= 0) I.push(i, j, k); else I.push(i, k, j); }, quad = (a, b2, c2, d2) => { tri(a, b2, c2); tri(b2, d2, c2); };
      for (const s1 of [-1, 1]) { quad(id(0, s1, -1, -1), id(0, s1, 1, -1), id(0, s1, -1, 1), id(0, s1, 1, 1)); quad(id(1, -1, s1, -1), id(1, 1, s1, -1), id(1, -1, s1, 1), id(1, 1, s1, 1)); quad(id(2, -1, -1, s1), id(2, 1, -1, s1), id(2, -1, 1, s1), id(2, 1, 1, s1));
        for (const s2 of [-1, 1]) { quad(id(0, s1, s2, -1), id(0, s1, s2, 1), id(1, s1, s2, -1), id(1, s1, s2, 1)); quad(id(0, s1, -1, s2), id(0, s1, 1, s2), id(2, s1, -1, s2), id(2, s1, 1, s2)); quad(id(1, -1, s1, s2), id(1, 1, s1, s2), id(2, -1, s1, s2), id(2, 1, s1, s2)); for (const s3 of [-1, 1]) tri(id(0, s1, s2, s3), id(1, s1, s2, s3), id(2, s1, s2, s3)); } } });
    const g = new THREE.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['uv', U, 2]].forEach(([k, a, n]) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n))); g.setIndex(I); return g;
  }
  function _wdWallGeo(w, h, d) { // 牆：牆腳、簷線、壁柱、中間嵌板
    const L = [], ax = w >= d, len = ax ? w : d, t = ax ? d : w, thick = t > 5, add = (a, y, b, la, hh, lb, bv) => L.push(ax ? [a, y, b, la, hh, lb, bv] : [b, y, a, lb, hh, la, bv]), i = Math.min(0.16, t * 0.14), ph = Math.min(1.7, Math.max(0.35, h * 0.1)), ch = Math.min(1.1, Math.max(0.24, h * 0.06)), pw = Math.min(1.1, Math.max(0.3, h * 0.065));
    add(0, 0, 0, len - i * 2, h, t - i * 2, 0.01); add(0, -h / 2 + ph / 2, 0, len, ph, t, 0.06); add(0, -h / 2 + ph + 0.09, 0, len - i, 0.18, t - i, 0.05); add(0, h / 2 - ch / 2, 0, len, ch, t, 0.06); add(0, h / 2 - ch * 1.35, 0, len - i, ch * 0.7, t - i, 0.05);
    const y0 = -h / 2 + ph, y1 = h / 2 - ch, hh = y1 - y0, face = (N, S, put) => { const n = Math.max(1, Math.round(N / S)), sp = N / n; for (let k = 0; k <= n; k++) put(-N / 2 + k * sp, pw, y0 + hh / 2, hh, 0); for (let k = 0; k < n; k++) { const c = -N / 2 + (k + 0.5) * sp, iw = sp - pw * 2.4, ih = hh - pw * 2.2; if (iw > 0.8 && ih > 0.8) { put(c, iw, y0 + hh / 2, 0.14, 1, ih / 2); put(c, iw, y0 + hh / 2, 0.14, 1, -ih / 2); put(c - iw / 2, 0.14, y0 + hh / 2, ih, 1); put(c + iw / 2, 0.14, y0 + hh / 2, ih, 1); if (h > 11) put(c, iw, y0 + hh * 0.3, 0.12, 1); } } }, S = Math.min(11, Math.max(3.4, h * 0.62));
    face(len - pw, S, (c, wd, y, hgt, lv, dy = 0) => add(c, y + dy, 0, wd, hgt, t - (lv ? i * 1.1 : i * 0.25), 0.04)); if (thick) face(t - pw, S, (c, wd, y, hgt, lv, dy = 0) => add(0, y + dy, c, len - (lv ? i * 1.1 : i * 0.25), hgt, wd, 0.04));
    return _wdBoxes(L);
  }
  function _wdPlinthGeo(w, h, d) { // 臺基：上下枋、束腰、小間柱
    const i = Math.min(0.32, h * 0.22), a = h * 0.24, b = h * 0.28, L = [[0, h / 2 - a / 2, 0, w, a, d, Math.min(0.08, a * 0.3)], [0, h / 2 - a - h * 0.04, 0, w - i, h * 0.08, d - i, 0.03], [0, 0, 0, w - i * 2, h, d - i * 2, 0.01], [0, -h / 2 + b + h * 0.04, 0, w - i, h * 0.08, d - i, 0.03], [0, -h / 2 + b / 2, 0, w, b, d, Math.min(0.08, b * 0.3)]];
    const n1 = Math.min(26, Math.max(2, Math.round(w / 3.2))), n2 = Math.min(26, Math.max(2, Math.round(d / 3.2))); for (let k = 0; k <= n1; k++) L.push([(-0.5 + k / n1) * (w - 0.5 - i), 0, 0, 0.36, h * 0.5, d - i * 0.9, 0.04]); for (let k = 1; k < n2; k++) L.push([0, 0, (-0.5 + k / n2) * (d - 0.5 - i), w - i * 0.9, h * 0.5, 0.36, 0.04]); return _wdBoxes(L);
  }
  function _wdPillarGeo(a, b, H) { // 柱：覆蓮柱礎、束帶、收分柱身、柱頭
    const e = [[0, 0], [1.5, 0], [1.5, 0.2], [1.5, 0.2], [1.36, 0.24], [1.36, 0.24], [1.5, 0.42], [1.46, 0.6], [1.26, 0.78], [1.12, 0.84], [1.12, 0.84], [1.16, 0.9], [1.16, 0.98], [1.12, 1.03], [1.12, 1.03], [1.0, 1.05], [1.0, 1.05]].map(([r, y]) => [r * b, y * b]), top = [[1, 1.5], [1, 1.5], [1.1, 1.48], [1.1, 1.34], [1.0, 1.32], [1.0, 1.32], [1.0, 0.92], [1.0, 0.92], [1.12, 0.86], [1.12, 0.74], [1.02, 0.7], [1.06, 0.5], [1.26, 0.3], [1.36, 0.24], [1.36, 0.24], [1.42, 0.22], [1.42, 0], [1.42, 0], [0, 0]].map(([r, y]) => [r * a, H - y * a]);
    const mid = []; for (let k = 1; k < 5; k++) { const t = k / 5, y = b * 1.05 + (H - a * 1.5 - b * 1.05) * t; mid.push([(b + (a - b) * t) * (1 + 0.035 * Math.sin(t * 3.14)), y]); }
    const g = new THREE.LatheGeometry(e.concat(mid, top).map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y - H / 2)), b > 0.9 ? 28 : 18); g.computeVertexNormals(); return g;
  }
  let _wdTrimT = null, _wdMedT = null, _wdBrkM = null; const _wdTrimM = new Map();
  const _wdCan = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  function _wdTrimTex() { // 回紋＋卷草，灰階：亮＝凸、暗＝凹
    return _wdTrimT || (_wdTrimT = _wdCan(1024, 128, (g) => { g.fillStyle = '#6c6c6c'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#fff'; g.fillRect(0, 4, 1024, 9); g.fillRect(0, 115, 1024, 9); g.fillStyle = '#b8b8b8'; g.fillRect(0, 18, 1024, 4); g.fillRect(0, 106, 1024, 4); g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = 'butt'; g.lineJoin = 'miter';
      for (let i = 0; i < 6; i++) { const x = i * 85.33 + 8; g.beginPath(); g.moveTo(x, 96); g.lineTo(x, 34); g.lineTo(x + 66, 34); g.lineTo(x + 66, 84); g.lineTo(x + 24, 84); g.lineTo(x + 24, 56); g.lineTo(x + 46, 56); g.lineTo(x + 46, 70); g.stroke(); g.beginPath(); g.moveTo(x - 4, 96); g.lineTo(x + 82, 96); g.stroke(); }
      g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = 512 + i * 128 + 64, s = i % 2 ? -1 : 1; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 64, 64); g.bezierCurveTo(x - 40, 64 - s * 44, x + 14, 64 - s * 40, x + 14, 64 - s * 4); g.arc(x, 64 - s * 4, 14, 0, s > 0 ? 5 : -5, s < 0); g.stroke(); g.beginPath(); g.moveTo(x - 10, 64 - s * 30); g.bezierCurveTo(x + 30, 64 - s * 46, x + 44, 64 + s * 30, x + 64, 64); g.stroke(); g.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + 34 - k * 14, 64 + s * (18 + k * 5), 11, 5, s * (0.8 + k * 0.3), 0, 6.3); g.fill(); } } }));
  }
  function _wdMedTex() { // 團花：如意雲頭環繞寶相花
    return _wdMedT || (_wdMedT = _wdCan(512, 512, (g) => { g.translate(256, 256); g.lineCap = 'round'; const ring = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.stroke(); }; ring(244, 7, '#fff'); ring(230, 3, '#ddd'); ring(150, 5, '#fff');
      for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * 0.5236); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(-26, 160); g.bezierCurveTo(-56, 186, -34, 222, -8, 204); g.bezierCurveTo(-2, 196, -8, 184, -18, 190); g.moveTo(26, 160); g.bezierCurveTo(56, 186, 34, 222, 8, 204); g.bezierCurveTo(2, 196, 8, 184, 18, 190); g.stroke(); g.restore(); }
      for (const [n, r0, r1, w, c] of [[8, 60, 142, 34, '#e8e8e8'], [8, 40, 104, 24, '#fff'], [6, 14, 62, 17, '#ddd']]) for (let i = 0; i < n; i++) { g.save(); g.rotate((i + (r0 === 40 ? 0.5 : 0)) / n * 6.2832); g.fillStyle = c; g.beginPath(); g.moveTo(0, r0); g.bezierCurveTo(-w, r0 + (r1 - r0) * 0.3, -w * 0.8, r1 * 0.94, 0, r1); g.bezierCurveTo(w * 0.8, r1 * 0.94, w, r0 + (r1 - r0) * 0.3, 0, r0); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, r0 + 6); g.lineTo(0, r1 - 14); g.stroke(); g.restore(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 15, 0, 6.3); g.fill(); }));
  }
  function _wdTrimMat(col, o) { // 同色共用：金色走金屬、其他走玉石
    const k = col.getHex() + '|' + (o ? 1 : 0); let m = _wdTrimM.get(k); if (m) return m; const au = col.r > col.b * 1.15; m = new THREE.MeshStandardMaterial(Object.assign({ name: 'd:carve', color: col.clone(), map: _wdTrimTex(), roughness: au ? 0.42 : 0.55, metalness: au ? 0.35 : 0.1, emissive: col.clone(), emissiveIntensity: au ? 0.1 : 0.42 }, o || {})); _wdTrimM.set(k, m); return m;
  }
  function _wdReliefRing(ri, ro) { // 平貼的圓環 → 高 5 公分、有斜邊的浮雕圈（XY 平面，與原本相同）
    const n = Math.min(160, Math.max(48, Math.round(ro * 5))), w = ro - ri, bv = Math.min(0.05, w * 0.16), q = [[ri, 0, 0], [ri + bv, 0.05, 0.06], [ro - bv, 0.05, 0.94], [ro, 0, 1]], P = [], U = [], I = [], rep = Math.max(2, Math.round(ro * 6.2832 / (w * 8))); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; q.forEach(([r, z, v]) => { P.push(Math.cos(a) * r, Math.sin(a) * r, z); U.push(i / n * rep, v); }); if (i < n) for (let k = 0; k < 3; k++) { const c = i * 4 + k; I.push(c, c + 1, c + 4, c + 1, c + 5, c + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function _wdCarpet(o, w, l, y) { // 地毯：四周織金花邊＋中軸團花
    const bw = Math.min(0.9, w * 0.09), e = bw * 0.55, P = [], U = [], I = [], strip = (x0, z0, x1, z1, nx, nz) => { const L = Math.hypot(x1 - x0, z1 - z0), b = P.length / 3; [[x0, z0, 0, 0], [x1, z1, L, 0], [x0 + nx * bw, z0 + nz * bw, 0, 1], [x1 + nx * bw, z1 + nz * bw, L, 1]].forEach(([x, z, u, v]) => { P.push(x, 0, z); U.push(u / (bw * 8), v); }); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }, W = w / 2 - e, D = l / 2 - e; strip(-W, D, W, D, 0, -1); strip(W, -D, -W, -D, 0, 1); strip(W, D - bw, W, -D + bw, -1, 0); strip(-W, -D + bw, -W, D - bw, 1, 0);
    const mk = (pp, uu, ii) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pp), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uu), 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pp.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ii); return g; }, gold = new THREE.Color(0xc89a48), M1 = _wdTrimMat(gold, { side: THREE.DoubleSide }), M2 = _wdTrimM.get('med') || new THREE.MeshStandardMaterial({ name: 'd:carve', color: gold, map: _wdMedTex(), alphaTest: 0.4, roughness: 0.6, metalness: 0.2, emissive: gold, emissiveIntensity: 0.08, side: THREE.DoubleSide }); _wdTrimM.set('med', M2);
    const R = w * 0.3, sp = Math.max(R * 2.9, 5), n = Math.max(1, Math.floor((l - bw * 4) / sp)), A = [], B = [], C = []; for (let k = 0; k < n; k++) { const z = (k - (n - 1) / 2) * sp, b = A.length / 3; [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, q]) => { A.push(x * R, 0, z + q * R); B.push((x + 1) / 2, (1 - q) / 2); }); C.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    return [new THREE.Mesh(mk(P, U, I), M1), new THREE.Mesh(mk(A, B, C), M2)].map((m) => { m.position.y = y + 0.022; m.userData.wdg = 1; return m; });
  }
  function _wdEaveGeo(R, H) { // 屋簷下：額枋＋一排斗拱
    const e = 0.7071 * R, hb = Math.min(1.1, Math.max(0.24, R * 0.06)), k = e * 0.76, n = Math.min(13, Math.max(3, Math.round(k * 2 / (hb * 2.6)))), L = [], y = -H / 2 - 0.02; for (let s = 0; s < 4; s++) { const a = Math.PI / 4 + s * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a), at = (x, z, yy, w, h, d, b) => L.push([x * c + z * sn, yy, -x * sn + z * c, w, h, d, b, a]); at(0, k, y - hb * 1.14, k * 2 + hb * 0.5, hb * 0.34, hb * 0.42, 0.03);
      for (let i = 0; i <= n; i++) { const x = -k + i / n * k * 2; at(x, k, y - hb * 0.84, hb * 0.52, hb * 0.26, hb * 0.52, 0.03); at(x, k + hb * 0.16, y - hb * 0.55, hb * 1.2, hb * 0.2, hb * 0.3, 0.03); at(x, k + hb * 0.3, y - hb * 0.5, hb * 0.26, hb * 0.24, hb * 1.3, 0.03); at(x, k + hb * 0.55, y - hb * 0.2, hb * 1.5, hb * 0.22, hb * 0.32, 0.03); } } return _wdBoxes(L);
  }
  function _wdReshape(o) {
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.material.type === 'MeshBasicMaterial' && !o.material.map && o.material.blending === THREE.NormalBlending && o.geometry.parameters && !o.userData.wdg) {
      const q = o.geometry.parameters, t = o.geometry.type.replace('Geometry', ''), once = (k, f) => { let n = _wdGeoCache.get(k); if (!n) { n = f(); _wdGeoCache.set(k, n); } o.userData.wdg = 1; o.geometry = n; };
      const lathe = (pts) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 16);
      if (t === 'Cone' && q.height < 7 && q.radialSegments <= 8 && q.radialSegments > 4) { once(`fl${q.radius.toFixed(2)},${q.height.toFixed(2)}`, () => lathe([0, .08, .2, .34, .5, .66, .82, .94, 1.12].map((v, i) => [q.radius * [.25, .72, 1, 1.02, .82, .56, .3, .12, .001][i], (v - 0.5) * q.height]))); _wdGlow(o.material, true); return; }
      if (t === 'Octahedron' && !o.material.transparent && q.radius < 1.3) { const r = q.radius; once(`la${r.toFixed(2)}`, () => lathe([[.001, -1.05], [.12, -1.05], [.42, -.92], [.44, -.84], [.72, -.6], [.86, -.25], [.88, .05], [.8, .4], [.6, .7], [.42, .86], [.42, .94], [.12, 1.05], [.001, 1.05]].map(([a, b]) => [a * r, b * r]))); _wdGlow(o.material, false); return; }
      if (t === 'Sphere' && !o.material.transparent && q.radius < 1.6) { o.userData.wdg = 1; _wdGlow(o.material, false); return; }
    }
    if (o.isInstancedMesh || o.userData.wdg || Array.isArray(o.material) || !o.geometry.parameters) return; o.userData.wdg = 1;
    const ty = o.material.userData.wd, g = o.geometry, T = g.type.replace('Geometry', ''), p = g.parameters, v = Math.abs(Math.round(o.position.x * 3 + o.position.z * 7)) % 5, full = !p.thetaLength || p.thetaLength > 6.28;
    if (ty === 'inlay' && T === 'Ring' && full && !o.material.map && p.outerRadius - p.innerRadius > 0.14 && p.outerRadius - p.innerRadius < p.outerRadius * 0.4 && THREE.InstancedMesh) { const k = `rr${p.innerRadius.toFixed(2)},${p.outerRadius.toFixed(2)}`; let n = _wdGeoCache.get(k); if (!n) { n = _wdReliefRing(p.innerRadius, p.outerRadius); _wdGeoCache.set(k, n); } o.geometry = n; const c = o.material.color; o.material = _wdTrimMat(c, null); _wdPatch(o.material, 'carve'); return; }
    if (!ty || ty === 'inlay' || ty === 'water') return;
    const use = (k, f) => { const K = k + '|' + [p.radiusTop, p.radiusBottom, p.radius, p.height, p.tube, p.openEnded].map((q) => (typeof q === 'number' ? q.toFixed(2) : q ? 1 : '')).join(','); let n = _wdGeoCache.get(K); if (!n) { n = f(); _wdGeoCache.set(K, n); } o.geometry = n; };
    const leafy = (k, f) => { use(k, f); const L = _wdLeafMat(o.material); o.material = L; o.customDepthMaterial = L.depthMat; };
    if (T === 'Box' && THREE.InstancedMesh && !/leaf|soil|sand|snow|ice/.test(ty)) { // 方塊：牆、臺基、地毯、其餘倒角
      const sc = o.scale, one = Math.abs(sc.x - 1) + Math.abs(sc.y - 1) + Math.abs(sc.z - 1) < 0.02, w = p.width * Math.abs(sc.x), h = p.height * Math.abs(sc.y), d = p.depth * Math.abs(sc.z), mx = Math.max(w, d), mn = Math.min(w, d); if (!(w * h * d > 0) || p.widthSegments > 1 || p.heightSegments > 1) return;
      const mk = (k, f) => { const K = `${k}|${[w, h, d].map((q) => q.toFixed(2))}${one ? '' : [sc.x, sc.y, sc.z].map((q) => q.toFixed(2))}`; let n = _wdGeoCache.get(K); if (!n) { n = f(); if (!one) { const P = n.attributes.position.array, N = n.attributes.normal.array, S = [sc.x, sc.y, sc.z]; for (let i = 0; i < P.length; i += 3) { let l = 0; for (let j = 0; j < 3; j++) { P[i + j] /= S[j]; N[i + j] *= S[j]; l += N[i + j] * N[i + j]; } l = Math.sqrt(l) || 1; for (let j = 0; j < 3; j++) N[i + j] /= l; } } _wdGeoCache.set(K, n); } o.geometry = n; };
      if (/block|plaster|pave|wood|metal/.test(ty) && h >= 3 && mx >= 5 && (mn <= 5 || h > 5) && !o.material.map) { mk('wl', () => _wdWallGeo(w, h, d)); return; }
      if (/block|plaster|pave|floor|metal/.test(ty) && h >= 0.85 && h < 3.2 && mn > 2.4 && h < mn * 0.7) { mk('pl', () => _wdPlinthGeo(w, h, d)); return; }
      if (ty === 'cloth' && one && h < 0.3 && mn > 3 && mx > 8 && Math.abs(o.rotation.x) + Math.abs(o.rotation.z) < 0.01) { const al = d >= w; _wdCarpet(o, al ? w : d, al ? d : w, h / 2).forEach((m) => { if (!al) m.rotation.y = Math.PI / 2; o.add(m); }); return; }
      mk('bv', () => _wdBoxes([[0, 0, 0, w, h, d, Math.min(0.09, Math.max(0.008, Math.min(w, h, d) * 0.12))]])); return;
    }
    if (ty === 'cloth' && T === 'Plane' && THREE.InstancedMesh && p.width > 3 && p.height > 8 && Math.abs(o.rotation.x + Math.PI / 2) < 0.01 && Math.abs(o.rotation.y) < 0.01 && Math.abs(o.rotation.z) < 0.01) { _wdCarpet(o, p.width, p.height, 0).forEach((m) => { const g = new THREE.Group(); g.rotation.x = Math.PI / 2; g.add(m); o.add(g); }); return; }
    if (ty === 'leaf') { if (T === 'Cone' && p.radialSegments < 12 && p.radius > 0.6) leafy('pine' + v, () => _wdPineGeo(p.radius, p.height, v)); else if (/Dodeca|Icosa|Octa|Sphere/.test(T) && p.radius > 0.5) leafy('bush' + v, () => _wdBushGeo(p.radius, v)); return; }
    if (/Dodeca|Icosa/.test(T) && /rock|block|pave|sand|plaster|soil/.test(ty) && !p.detail && p.radius > 0.25) { use('bo' + v, () => _wdBoulderGeo(p.radius, v)); return; }
    if (ty === 'rock' && /Cone|Cylinder/.test(T) && full && !p.openEnded && p.radialSegments <= 9 && Math.max(p.radius || 0, p.radiusBottom || 0) > 0.8) { use('cr' + v, () => _wdCragGeo(T === 'Cone' ? 0 : p.radiusTop, T === 'Cone' ? p.radius : p.radiusBottom, p.height, v)); return; }
    if (ty === 'ice' && full && (T === 'Cone' || (T === 'Cylinder' && p.radiusTop < p.radiusBottom * 0.35)) && p.radialSegments <= 8 && p.height > 1) { use('sh' + v, () => _wdShardGeo(T === 'Cone' ? p.radius : p.radiusBottom, p.height, v)); return; }
    if (ty === 'roof' && T === 'Cone' && p.radialSegments === 4 && full && !p.openEnded) { use('rf', () => _wdRoofGeo(p.radius, p.height)); if (THREE.InstancedMesh && p.radius > 2.2) { const K = `ev${p.radius.toFixed(2)},${p.height.toFixed(2)}`; let n = _wdGeoCache.get(K); if (!n) { n = _wdEaveGeo(p.radius, p.height); _wdGeoCache.set(K, n); } const m = new THREE.Mesh(n, _wdBrkM || (_wdBrkM = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x8a3a28, roughness: 0.8 }))); m.userData.wdg = 1; o.add(m); } return; }
    if (T === 'Cylinder' && full && p.radialSegments < 24 && /wood|plaster|metal|cloth|block|pave/.test(ty) && !p.openEnded && THREE.InstancedMesh && o.scale.x === 1 && o.scale.y === 1 && Math.abs(o.rotation.x) + Math.abs(o.rotation.z) < 0.02 && p.height >= 4 && p.radiusTop >= 0.26 && p.radiusTop > p.radiusBottom * 0.72 && p.radiusTop <= p.radiusBottom * 1.02 && p.radiusBottom < 6 && p.height > p.radiusBottom * 4.2 && !(ty === 'wood' && p.radiusTop < p.radiusBottom * 0.85)) { use('pi', () => _wdPillarGeo(p.radiusTop, p.radiusBottom, p.height)); return; }
    if (T === 'Cylinder' && full && p.radialSegments < 16 && /wood|plaster|metal|cloth|leaf|block/.test(ty)) {
      const r = Math.max(p.radiusTop, p.radiusBottom); if (ty === 'wood' && p.height > 3.5 && p.radiusTop < p.radiusBottom * 0.85 && !p.openEnded) { use('tr' + v, () => _wdTrunkGeo(p.radiusTop, p.radiusBottom, p.height, v)); return; }
      if (r < 2.2 && p.height > r * 0.6) use('cy', () => new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, r > 0.5 ? 24 : 12, p.heightSegments, p.openEnded)); return;
    }
    if (T === 'Torus' && p.radialSegments < 9 && p.tubularSegments > 11) use('to' + Math.round((p.arc || 6.283) * 100), () => new THREE.TorusGeometry(p.radius, p.tube, 10, Math.max(40, p.tubularSegments), p.arc));
  }

  // 走訪整個場景套用材質細節；特效類（透明、疊加、天空）一律跳過
  function wdApplyMaterials(root) {
    if (!_wdNoiseTexture()) return;
    root.traverse((o) => {
      if (!o.isMesh || !o.material || !o.geometry) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (m.userData && !m.userData.wd && !Array.isArray(o.material) && m.name !== 'd:none' && m.blending === THREE.NormalBlending && Math.abs(Math.abs(o.rotation.x) - Math.PI / 2) < 0.01) {
          const c = m.color, gp = o.geometry.parameters || {};
          if (m.type === 'MeshStandardMaterial' && m.transparent && /Plane|Circle/.test(o.geometry.type) && (gp.width * gp.height > 60 || gp.radius > 4) && c && c.b >= c.r) { _wdWater(m); return; }
          if (m.type === 'MeshBasicMaterial' && !m.map && /Ring|Circle/.test(o.geometry.type)) { _wdPatch(m, 'inlay'); return; }
        }
        if (!m.userData || m.userData.wd || (m.transparent && !/^d:/.test(m.name || '')) || m.blending !== THREE.NormalBlending || m.fog === false || m.isShaderMaterial) return;
        const nm = /^d:(\w+)/.exec(m.name || '');
        let type = nm ? nm[1] : null;
        if (!type && m.type === 'MeshBasicMaterial') { if (!m.map || !/Circle|Plane/.test(o.geometry.type) || Math.abs(Math.abs(o.rotation.x) - Math.PI / 2) > 0.01) return; }
        if (!type && m.map && m.type === 'MeshBasicMaterial' && o.geometry.type === 'CircleGeometry' && o.geometry.parameters.radius >= 70) { const w = new THREE.Vector3(); o.updateWorldMatrix(true, false); w.setFromMatrixPosition(o.matrixWorld); m.userData.cen = new THREE.Vector4(w.x, w.z, 0, 0); type = 'arena'; }
        if (!type) type = _wdGuess(m);
        if (type && type !== 'none') _wdPatch(m, type);
      });
      _wdReshape(o);
    });
  }

  // 分區氛圍：fog＝霧色（也是地平線顏色）、top／mid＝天頂與中段、glow＝落日或靈光、sky 天光、gnd 地面反光、sun 主光
  //   mtn 遠山剪影、cloud 雲量、star 星星、aur 極光、moss 青苔量
  const WD_MOODS = {
    village: { fog: 0x2a3044, top: 0x070c1c, mid: 0x1d2a48, glow: 0xc0673a, sky: 0x94a6d6, gnd: 0x3a2e24, si: 1.02, sun: 0xffd2a0, li: 1.02, mtn: 1, cloud: 0.55, star: 1, aur: 0, moss: 1 },
    wolf: { fog: 0x1f2b38, top: 0x050914, mid: 0x17263a, glow: 0x8c2f36, sky: 0x8fa6cc, gnd: 0x26302a, si: 1.02, sun: 0xcfdcff, li: 0.95, mtn: 1, cloud: 0.7, star: 0.8, aur: 0, moss: 1 },
    market: { fog: 0x3a2d38, top: 0x0a0c1e, mid: 0x2b2740, glow: 0xe08040, sky: 0xb0a0c8, gnd: 0x4a3424, si: 0.82, sun: 0xffc890, li: 1.0, mtn: 1, cloud: 0.5, star: 0.9, aur: 0, moss: 0.4 },
    cave: { fog: 0x17121f, top: 0x0b0812, mid: 0x140f1c, glow: 0x3a1c50, sky: 0x9a92c0, gnd: 0x241c2c, si: 1.0, sun: 0xd8c8ff, li: 0.8, mtn: 0, cloud: 0, star: 0, aur: 0, moss: 0.7 },
    mist: { fog: 0x4a6474, top: 0x142438, mid: 0x36566c, glow: 0xe0b080, sky: 0xb4cce0, gnd: 0x3a4238, si: 0.86, sun: 0xffe6c4, li: 1.0, mtn: 1, cloud: 0.8, star: 0.25, aur: 0, moss: 1 },
    sea: { fog: 0x0f4658, top: 0x1c7a90, mid: 0x145a70, glow: 0x5fe0f0, sky: 0x9fe0f0, gnd: 0x14404c, si: 0.85, sun: 0xb8f4ff, li: 0.85, mtn: 0, cloud: 0.4, star: 0, aur: 0, moss: 0.6 },
    sect: { fog: 0x3d5f78, top: 0x12284a, mid: 0x2f5a80, glow: 0xffd8a0, sky: 0xb8d4f0, gnd: 0x38424c, si: 0.88, sun: 0xfff0d4, li: 1.02, mtn: 1, cloud: 1, star: 0.4, aur: 0.15, moss: 0.35 },
    tomb: { fog: 0x14302f, top: 0x04100f, mid: 0x0f2c2c, glow: 0x2a8a78, sky: 0x86c0b8, gnd: 0x1c2c28, si: 0.85, sun: 0xb0f0e0, li: 0.9, mtn: 1, cloud: 0.8, star: 0.3, aur: 0.3, moss: 1 },
    desert: { fog: 0xb0744a, top: 0x26305c, mid: 0x8a5a5e, glow: 0xffb45a, sky: 0xe0c0b0, gnd: 0x6a4428, si: 0.72, sun: 0xffcf98, li: 0.88, mtn: 0.7, cloud: 0.5, star: 0.25, aur: 0, moss: 0 },
    ruins: { fog: 0x4a321c, top: 0x20140a, mid: 0x38240f, glow: 0xffc060, sky: 0xe0c8a0, gnd: 0x4a3018, si: 0.72, sun: 0xffe0a8, li: 0.8, mtn: 0, cloud: 0, star: 0, aur: 0, moss: 0.1 },
    frost: { fog: 0x5a86a8, top: 0x081a3c, mid: 0x285a88, glow: 0xa0e0ff, sky: 0xb8dcff, gnd: 0x4a6880, si: 0.86, sun: 0xe4f4ff, li: 0.95, mtn: 1, cloud: 0.6, star: 0.9, aur: 1, moss: 0 },
    swamp: { fog: 0x1c3630, top: 0x050d10, mid: 0x12302a, glow: 0x4a8a50, sky: 0x90c0a8, gnd: 0x1c2c20, si: 1.05, sun: 0xc8f0d0, li: 0.92, mtn: 0.8, cloud: 0.9, star: 0.3, aur: 0.1, moss: 1 },
    gold: { fog: 0x3a2a14, top: 0x0e0a14, mid: 0x2c2018, glow: 0xffb840, sky: 0xe0c890, gnd: 0x40301c, si: 0.82, sun: 0xffe0a0, li: 0.98, mtn: 0.6, cloud: 0.4, star: 1, aur: 0, moss: 0 },
    peak: { fog: 0x8a6a5c, top: 0x16244e, mid: 0x5a4a6c, glow: 0xffc868, sky: 0xd8c8d8, gnd: 0x54483c, si: 0.82, sun: 0xffe0b0, li: 1.02, mtn: 1, cloud: 1, star: 0.6, aur: 0, moss: 0.2 },
    lava: { fog: 0x3c140a, top: 0x0c0406, mid: 0x2a0c08, glow: 0xff5a18, sky: 0xd89880, gnd: 0x5a2010, si: 1.0, sun: 0xffb080, li: 0.92, mtn: 0.8, cloud: 1, star: 0, aur: 0, moss: 0 },
    palace: { fog: 0x3a2c5c, top: 0x0a0820, mid: 0x2c2054, glow: 0xffb878, sky: 0xc8b8f0, gnd: 0x443450, si: 0.84, sun: 0xffe4c0, li: 1.0, mtn: 0.5, cloud: 0.8, star: 1, aur: 0.5, moss: 0 },
    arctic: { fog: 0x34557a, top: 0x040a1e, mid: 0x15325a, glow: 0x5cc8c4, sky: 0x8fb4e0, gnd: 0x2c4260, si: 0.6, sun: 0xe6eeff, li: 0.8, mtn: 1, cloud: 0.45, star: 1, aur: 1, moss: 0 },
    tianji: { fog: 0x3a4a5c, top: 0x070d1c, mid: 0x1c3046, glow: 0xe0954a, sky: 0xb0c4dc, gnd: 0x4a3c2a, si: 0.92, sun: 0xffdcae, li: 1.05, mtn: 0.6, cloud: 0.9, star: 1, aur: 0.3, moss: 0 },
    zhuxian: { fog: 0x3c1a22, top: 0x07040e, mid: 0x2a0e1c, glow: 0xff5a30, sky: 0xd8b0b8, gnd: 0x4a2824, si: 0.95, sun: 0xffd0b0, li: 1.08, mtn: 0.4, cloud: 1, star: 1, aur: 0.15, moss: 0 },
    sheng: { fog: 0xc9b596, top: 0x2f5c9c, mid: 0x7fa4cc, glow: 0xffcf80, sky: 0xc4d4ee, gnd: 0x8a7a62, si: 0.78, sun: 0xffe2b0, li: 1.12, mtn: 0, cloud: 0.75, star: 0, aur: 0, moss: 0.15 },
    leiyin: { fog: 0xd0b48a, top: 0x2c5290, mid: 0x86a0c0, glow: 0xffc870, sky: 0xc8d2e6, gnd: 0x8a7450, si: 0.8, sun: 0xffdca0, li: 1.12, mtn: 0, cloud: 0.35, star: 0, aur: 0, moss: 0.1 },
    leidark: { fog: 0x3a1c40, top: 0x0a0414, mid: 0x2c1038, glow: 0xff3a78, sky: 0xc8a4d8, gnd: 0x4a2c4a, si: 0.95, sun: 0xffc8e0, li: 1.05, mtn: 0, cloud: 0.8, star: 1, aur: 0, moss: 0 },
    zixiao: { fog: 0x4a3a6c, top: 0x120a2c, mid: 0x40306a, glow: 0xc080ff, sky: 0xc8b8f0, gnd: 0x4a3e60, si: 0.92, sun: 0xe8d8ff, li: 1.12, mtn: 0, cloud: 0.8, star: 1, aur: 0.3, moss: 0 },
    zxdark: { fog: 0x241440, top: 0x06030f, mid: 0x20103c, glow: 0xa040ff, sky: 0xc0a8e8, gnd: 0x3a2c54, si: 0.98, sun: 0xe0c8ff, li: 1.06, mtn: 0, cloud: 1, star: 0.4, aur: 0, moss: 0 },
    taiyi: { fog: 0x2c3c68, top: 0x050a20, mid: 0x1c3468, glow: 0xffc870, sky: 0xc4d4f8, gnd: 0x4c4a58, si: 0.92, sun: 0xfff0d0, li: 1.14, mtn: 0, cloud: 0.55, star: 1, aur: 0.35, moss: 0 },
    tydark: { fog: 0x3c2a1c, top: 0x0c0806, mid: 0x3a220c, glow: 0xffa030, sky: 0xe8c8a0, gnd: 0x5a4024, si: 0.95, sun: 0xffd890, li: 1.1, mtn: 0, cloud: 0.8, star: 0.7, aur: 0, moss: 0 },
    tyheaven: { fog: 0x10142c, top: 0x010108, mid: 0x0a0e2c, glow: 0xffe0a0, sky: 0xb8c4f0, gnd: 0x3a3448, si: 0.96, sun: 0xfff0d0, li: 1.08, mtn: 0, cloud: 0.6, star: 1, aur: 0.6, moss: 0 },
    tywhite: { fog: 0xffffff, top: 0xffffff, mid: 0xffffff, glow: 0x000000, sky: 0xeef2ff, gnd: 0xb0aca8, si: 0.7, sun: 0xffffff, li: 0.72, mtn: 0, cloud: 0, star: 0, aur: 0, moss: 0 },
    tysaint: { fog: 0xd8b880, top: 0x34589c, mid: 0xb8a888, glow: 0xffd470, sky: 0xe4dcd0, gnd: 0x9a8258, si: 0.85, sun: 0xffe8b8, li: 1.2, mtn: 0, cloud: 0.5, star: 0, aur: 0, moss: 0 },
    hmvoid: { fog: 0x080614, top: 0x010106, mid: 0x0a0a22, glow: 0x4a2c80, sky: 0xb8b0e4, gnd: 0x3c324c, si: 0.92, sun: 0xffecd0, li: 1.14, mtn: 0, cloud: 0.25, star: 1, aur: 0.5, moss: 0 },
    hmgold: { fog: 0xb8824c, top: 0x2c2250, mid: 0xa06a4a, glow: 0xffc060, sky: 0xe8d0b0, gnd: 0x7a5c40, si: 0.88, sun: 0xffe0a8, li: 1.12, mtn: 0, cloud: 0.8, star: 0.2, aur: 0, moss: 0 },
    hmviolet: { fog: 0x503480, top: 0x0e0828, mid: 0x402874, glow: 0xc080ff, sky: 0xcab8f4, gnd: 0x4a3c64, si: 0.94, sun: 0xecdcff, li: 1.12, mtn: 0, cloud: 0.9, star: 0.7, aur: 0.4, moss: 0 },
    hmsnow: { fog: 0x9cb0cc, top: 0x3c5a90, mid: 0x7c96bc, glow: 0xe8f0ff, sky: 0xd8e4f8, gnd: 0x6c7890, si: 0.84, sun: 0xffffff, li: 1.04, mtn: 0, cloud: 1, star: 0, aur: 0, moss: 0 },
    hmblood: { fog: 0x401418, top: 0x0c0408, mid: 0x300c12, glow: 0xff4824, sky: 0xe0a8a0, gnd: 0x5a2c24, si: 0.96, sun: 0xffc0a0, li: 1.1, mtn: 0, cloud: 1, star: 0.2, aur: 0, moss: 0 },
    hmtown: { fog: 0x34100c, top: 0x080306, mid: 0x260a0c, glow: 0xff5a24, sky: 0xe0aca0, gnd: 0x6a301c, si: 0.98, sun: 0xffc8a0, li: 1.12, mtn: 0, cloud: 0.9, star: 0.4, aur: 0, moss: 0 },
    hmlight: { fog: 0x5a3414, top: 0x180c1c, mid: 0x4a2618, glow: 0xffc860, sky: 0xffe4b8, gnd: 0x8a6438, si: 1.0, sun: 0xffe8b8, li: 1.26, mtn: 0, cloud: 0.8, star: 0.6, aur: 0, moss: 0 },
    hmdawn: { fog: 0xffa65c, top: 0x2258b4, mid: 0x7cb0f0, glow: 0xff9c3c, sky: 0xe6e0f0, gnd: 0x9a7c58, si: 0.92, sun: 0xffd090, li: 1.3, mtn: 0, day: 1, cloud: 0.4, star: 0, aur: 0, moss: 0 },
    domain: { fog: 0x151a26, top: 0x080c18, mid: 0x162035, glow: 0x613d30, sky: 0x90a4d0, gnd: 0x332820, si: 0.78, sun: 0xffd2a0, li: 0.98, mtn: 0, cloud: 0.3, star: 1, aur: 0, moss: 0 }
  };
  // 打贏最終 Boss 之後，青石鎮的夜永遠過去了：清晨的天色（見 setVillageDawn）
  const VILLAGE_NIGHT = Object.assign({ day: 0 }, WD_MOODS.village), VILLAGE_DAWN = { fog: 0xeec39c, top: 0x2c62b4, mid: 0x9cbce8, glow: 0xffb45c, sky: 0xdce4f6, gnd: 0x8a7652, si: 0.96, sun: 0xffd9a0, li: 1.44, mtn: 1, day: 1, cloud: 0.42, star: 0, aur: 0, moss: 1 };
  const WD_WET = { village: 0.55, wolf: 0.6, market: 0.5, cave: 0.8, mist: 0.6, sect: 0.75, tomb: 0.8, swamp: 1, tianji: 0.5, zhuxian: 0.45, sheng: 0.3, leiyin: 0.25, leidark: 0.5, zixiao: 0.55, zxdark: 0.7, taiyi: 0.45, tydark: 0.4, tyheaven: 0.5, tysaint: 0.3, hmvoid: 0.35, hmgold: 0.25, hmviolet: 0.4, hmsnow: 0.5, hmblood: 0.4, hmtown: 0.4, hmlight: 0.3, hmdawn: 0.3 }; // 積水量
  function wdMoodAt(x, z) {
    if (isInHong(x, z)) return hmMood;
    if (isInTaiyi(x, z)) return ['taiyi', 'taiyi', 'tydark', 'tyheaven', 'tysaint', 'tywhite'][taiDark];
    if (isInZixiao(x, z)) return zixDark ? 'zxdark' : 'zixiao';
    if (isInLeiyin(x, z)) return leiDark ? 'leidark' : 'leiyin';
    if (isInSheng(x, z)) return 'sheng';
    if (isInZhuxian(x, z)) return 'zhuxian';
    if (isInTianji(x, z)) return 'tianji';
    if (isInIceField(x, z) || isInAntarctic(x, z) || isInIcePalace(x, z)) return 'arctic';
    if (z > 215) return 'gold';
    if (z > -248) return 'village';
    if (z > -462) return x <= -110 && z < -316 ? 'cave' : 'wolf';
    if (z > -606) return 'market';
    if (z > -842) return 'cave';
    if (z > -1604) return 'mist';
    if (z > -1905) return 'sea';
    if (isInSwordTomb(x, z)) return 'tomb';
    if (z > -2700) return 'sect';
    if (z > -6350) return 'desert';
    if (z > -6990) return 'ruins';
    if (z > -7530) return 'frost';
    if (isInEmpressPalace(x, z)) return 'palace';
    if (z <= -8900) return 'domain';
    if (x >= 960 && x < 1560 && z <= -8480) return 'lava';
    if (x >= 595 && x < 945 && z <= -8540) return 'peak';
    return 'swamp';
  }

  let _wdDot = null;
  function wdDotTexture() { // 圓形柔光點，取代方塊粒子
    if (_wdDot) return _wdDot;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), k = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.35, 'rgba(255,255,255,0.75)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 32, 32);
    return (_wdDot = new THREE.CanvasTexture(c));
  }

  // 天空：漸層＋流雲＋星月＋水墨遠山＋極光；不受鏡頭最遠距離裁切
  function wdCreateSky() {
    if (!THREE.ShaderMaterial || !_wdNoiseTexture()) return null;
    const C = () => ({ value: new THREE.Color(0x151a26) }), F = () => ({ value: 0 });
    const u = { uWDt: _wdU.uWDt, uT: _wdU.uWDTime, uFog: C(), uTop: C(), uMid: C(), uGlow: C(), uMtn: F(), uCloud: F(), uStar: F(), uAur: F(), uDay: F() };
    const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform sampler2D uWDt; uniform float uT, uMtn, uCloud, uStar, uAur, uDay; uniform vec3 uFog, uTop, uMid, uGlow; varying vec3 vD;
        float ridge(float a, float f, float o) { return texture2D(uWDt, vec2(a * f + o, o * 3.7)).r * 0.75 + texture2D(uWDt, vec2(a * f * 3.0 + o, o * 1.3)).r * 0.25; }
        void main() {
          vec3 d = normalize(vD); float y = d.y, a = atan(d.x, -d.z) * 0.15915494;
          vec3 md = normalize(vec3(-0.32, 0.36, -0.88)); float m = dot(d, md);
          vec3 c = mix(uMid, uTop, smoothstep(0.12, 0.75, y)); c = mix(uFog, c, smoothstep(0.0, 0.3, y));
          c += uGlow * (0.42 * exp(-max(y, 0.0) * 9.0) * (0.35 + 0.65 * smoothstep(-0.6, 1.0, m)));
          float up = max(y, 0.0); vec2 sq = d.xz / (0.25 + up);
          if (uStar > 0.01) { vec2 g = sq * 26.0, id = floor(g), f = fract(g) - 0.5; float r = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5); vec2 o = vec2(fract(r * 91.7), fract(r * 37.3)) * 0.6 - 0.3; c += vec3(0.9, 0.95, 1.0) * step(0.86, r) * smoothstep(0.1, 0.0, length(f - o)) * (0.55 + 0.45 * sin(uT * (1.0 + r * 3.0) + r * 60.0)) * smoothstep(0.12, 0.45, y) * uStar; c += mix(uGlow, vec3(0.5, 0.6, 0.9), 0.6) * pow(texture2D(uWDt, sq * 0.11 + 0.3).r, 3.0) * smoothstep(0.55, 0.1, abs(sq.x * 0.7 + sq.y * 0.5 + 0.3)) * 0.35 * uStar * smoothstep(0.1, 0.5, y); }
          float disc = smoothstep(0.99885, 0.99905, m); float cr = texture2D(uWDt, d.xy * 4.2 + 0.2).r; c = mix(c, vec3(0.98, 0.88, 0.7) * (0.42 + smoothstep(0.3, 0.62, cr) * 0.5), disc * min(1.0, uStar * 1.6)); c += mix(uGlow, vec3(1.0, 0.9, 0.7), 0.5) * (pow(max(m, 0.0), 900.0) * 0.3 * (1.0 - disc) + pow(max(m, 0.0), 24.0) * 0.16) * min(1.0, uStar + uCloud);
          if (uAur > 0.01) { float w = texture2D(uWDt, vec2(a * 2.0 + uT * 0.004, uT * 0.003)).r, b = y - 0.24 - w * 0.36, s = texture2D(uWDt, vec2(a * 9.0 + w * 0.6, uT * 0.006)).a; c += mix(vec3(0.15, 0.95, 0.62), vec3(0.45, 0.3, 0.95), smoothstep(0.0, 0.3, b)) * smoothstep(0.0, 0.04, b) * exp(-max(b, 0.0) * 7.0) * (0.35 + s * 0.9) * uAur * 0.75; }
          if (uCloud > 0.01) { float n1 = texture2D(uWDt, sq * 0.075 + vec2(uT * 0.0011, 0.0)).r, n2 = texture2D(uWDt, sq * 0.23 + vec2(uT * 0.0022, n1 * 0.12)).r, k = n1 * 0.65 + n2 * 0.35, cl = smoothstep(0.62 - uCloud * 0.16, 0.8, k) * smoothstep(0.02, 0.22, y), lt = smoothstep(0.75, 0.5, k); c = mix(c, mix(mix(uFog, uGlow, 0.25 + 0.35 * lt * smoothstep(-0.4, 1.0, m)) * (0.62 + lt * 0.7), mix(vec3(0.96, 0.72, 0.66), vec3(1.0, 0.95, 0.88), lt) , uDay), cl * 0.72); }
          if (uMtn > 0.01) for (int i = 0; i < 3; i++) { float fi = float(i), h = (ridge(a, 2.0 + fi, 0.13 + fi * 0.29) - 0.3) * (0.42 - fi * 0.11) * uMtn, e = smoothstep(0.004, -0.004, y - h); vec3 mc = mix(mix(uTop, uFog, 0.62 + fi * 0.05), uFog, smoothstep(h, h - 0.16, y) * 0.9 + 0.08); c = mix(c, mc, e); }
          c = mix(uFog, c, smoothstep(-0.03, 0.05, y));
          gl_FragColor = vec4(c, 1.0); }` });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat); mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.name = 'wdSky'; mesh.userData.u = u;
    return mesh;
  }

  // 地面植被：玩家身邊 36m 內的草叢／碎石／冰晶…，每移動 5m 重排一次，每種只有一次繪製
  const WD_PLANTS = { // step 格距(m)、keep 出現率、size 大小範圍、col 兩端顏色、geo 造型
    village: [['grass', 0.86, 0.78, 0.55, 1.15, 0x4c5a2c, 0x7a7a3c], ['stone', 3.4, 0.4, 0.12, 0.42, 0x5a5850, 0x77736a], ['flower', 2.6, 0.16, 0.5, 0.8, 0xc9a04a, 0xd8d0c0]],
    wolf: [['grass', 0.86, 0.82, 0.6, 1.35, 0x2f4a34, 0x56683c], ['stone', 3.0, 0.45, 0.15, 0.55, 0x4a4e54, 0x666a70], ['fern', 3.2, 0.3, 0.8, 1.5, 0x2a4c34, 0x47683a]],
    market: [['grass', 1.4, 0.4, 0.45, 0.9, 0x55532c, 0x7a6c3c]],
    cave: [['stone', 2.6, 0.4, 0.1, 0.45, 0x2c2636, 0x4a4258], ['mush', 5.2, 0.3, 0.35, 0.8, 0x8a5ad0, 0x5ac0b0]],
    mist: [['grass', 0.86, 0.78, 0.6, 1.25, 0x3e6244, 0x74884c], ['flower', 2.4, 0.2, 0.5, 0.85, 0xd8e4f0, 0x9ab8e8], ['reed', 5.2, 0.24, 0.8, 1.4, 0x5a7048, 0x8a8a52], ['stone', 3.6, 0.35, 0.12, 0.45, 0x5a666a, 0x78868a]],
    sea: [['weed', 2.0, 0.5, 0.9, 2.3, 0x1c7a66, 0x48b08a], ['stone', 3.2, 0.5, 0.15, 0.5, 0x2a5a66, 0x4a8490], ['mush', 5.0, 0.35, 0.6, 1.4, 0xe07a98, 0x48d8e0]],
    tomb: [['grass', 1.25, 0.5, 0.5, 1.15, 0x34504a, 0x5a7a68], ['stone', 3.0, 0.45, 0.12, 0.5, 0x38484a, 0x546668]],
    desert: [['stone', 2.7, 0.34, 0.08, 0.38, 0x9a6a40, 0xc09060], ['dry', 4.2, 0.34, 0.5, 1.2, 0x8a6a3c, 0xb08c50], ['shrub', 9.5, 0.4, 0.9, 1.9, 0x6a5230, 0x94743e], ['bone', 21, 0.4, 0.7, 1.8, 0xcabfa0, 0xe4dcc4], ['rubble', 6.5, 0.34, 0.4, 1.3, 0x8a5c38, 0xb0855a]],
    frost: [['ice', 3.4, 0.34, 0.2, 0.85, 0x9adcf8, 0xe0f6ff], ['snow', 3.6, 0.34, 0.6, 2.2, 0xa4c0da, 0xb4cce2]],
    arctic: [['ice', 4.2, 0.3, 0.2, 1.0, 0x8fd2f4, 0xe0f6ff], ['snow', 4.4, 0.42, 0.9, 3.4, 0x8fa8c2, 0x9ab2ca]],
    swamp: [['grass', 0.86, 0.76, 0.6, 1.5, 0x24503a, 0x4f7a3e], ['mush', 4.2, 0.4, 0.35, 1.1, 0x9a5aff, 0x4ad890], ['fern', 3.4, 0.35, 0.8, 1.7, 0x1e5a3c, 0x3c7a48], ['reed', 5.6, 0.3, 0.9, 1.7, 0x2a5a3a, 0x5a7a48]],
    lava: [['stone', 2.8, 0.5, 0.15, 0.7, 0x2a1c18, 0x4a2a20]]
  };
  const WD_LITTER = { // 落在石板、廣場、擂臺上的散落物：落葉、花瓣、碎石、石縫草
    village: [['leafs', 2.7, 0.4, 0.7, 1.2, 0x6a4a22, 0xa07028], ['rubble', 6.2, 0.24, 0.3, 0.8, 0x55534c, 0x77736a]], wolf: [['leafs', 2.4, 0.46, 0.7, 1.3, 0x5a3c1e, 0x8a3a24], ['rubble', 5.4, 0.3, 0.3, 1.0, 0x4a4e54, 0x6a6e74]],
    market: [['leafs', 3.6, 0.34, 0.6, 1.0, 0x9a7428, 0x8a4a24], ['rubble', 7.5, 0.2, 0.2, 0.5, 0x5a5048, 0x7a6c60]], cave: [['rubble', 4.4, 0.36, 0.3, 1.1, 0x2e2838, 0x4c445a]], mist: [['leafs', 3.0, 0.4, 0.7, 1.2, 0x7a8a48, 0xb0a058]],
    sect: [['leafs', 3.2, 0.42, 0.6, 1.1, 0x5a7a44, 0x98a050], ['tuft', 2.3, 0.4, 0.3, 0.62, 0x3c5a38, 0x64804a], ['rubble', 8, 0.2, 0.2, 0.5, 0x5a6874, 0x7e8e9a]], tomb: [['leafs', 3.0, 0.36, 0.6, 1.2, 0x3a4a34, 0x5a5a38], ['rubble', 5.6, 0.3, 0.3, 1.0, 0x3a4648, 0x586668]],
    ruins: [['rubble', 6.0, 0.32, 0.3, 1.1, 0x6a5030, 0x94784c]], gold: [['rubble', 7.0, 0.24, 0.3, 0.8, 0x6a5430, 0xa88848]], peak: [['rubble', 6.0, 0.3, 0.3, 1.0, 0x4a3e2c, 0x74603e], ['leafs', 4.2, 0.3, 0.7, 1.2, 0xb08c40, 0xd8b868]], lava: [['rubble', 4.6, 0.4, 0.3, 1.2, 0x241816, 0x4a2a20]],
    palace: [['leafs', 3.4, 0.4, 0.6, 1.1, 0xc07ab0, 0xe8b0d8]], tianji: [['rubble', 9, 0.16, 0.2, 0.5, 0x4a5260, 0x7a7468]], sheng: [['leafs', 3.0, 0.42, 0.6, 1.1, 0xd88a9c, 0xf0c8c4]], leiyin: [['leafs', 3.2, 0.4, 0.7, 1.2, 0xb08828, 0xd8b45c]], leidark: [['leafs', 3.2, 0.4, 0.7, 1.2, 0x7a2a4a, 0xa84868]],
    zixiao: [['leafs', 3.4, 0.36, 0.6, 1.1, 0x7a54b8, 0xb898e8], ['rubble', 7.5, 0.24, 0.3, 0.9, 0x4a4460, 0x7a7296]], zxdark: [['leafs', 3.4, 0.36, 0.6, 1.1, 0x5a34a0, 0x9a70d8], ['rubble', 6, 0.3, 0.3, 0.9, 0x3a3450, 0x645a80]], taiyi: [['leafs', 3.6, 0.36, 0.6, 1.1, 0xd0b060, 0xe8dcc0]], tysaint: [['leafs', 3.0, 0.45, 0.6, 1.2, 0xe0b850, 0xf0dca0]]
  };
  const _wdHash = (x, z, k) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  function _wdPlantGeo(kind) {
    const P = [], NN = [], CC = []; // 頂點色 r＝明暗、g＝隨風擺動量
    const tri = (a, b, c, s, w, n) => { [a, b, c].forEach((v, i) => { P.push(...v); NN.push(...(n || [0, 1, 0])); CC.push(s[i], w[i], 0); }); };
    const blade = (x, z, an, len, wd, lean, both = true) => { const c = Math.cos(an), s = Math.sin(an), px = -s * wd, pz = c * wd, m = [x + c * lean * 0.35, len * 0.58, z + s * lean * 0.35], t = [x + c * lean, len, z + s * lean], A = [x - px, 0, z - pz], B = [x + px, 0, z + pz], M = [m[0] - px * 0.7, m[1], m[2] - pz * 0.7], Q = [m[0] + px * 0.7, m[1], m[2] + pz * 0.7];
      const f = (...v) => { tri(...v); if (both) tri(v[1], v[0], v[2], [v[3][1], v[3][0], v[3][2]], [v[4][1], v[4][0], v[4][2]]); }; f(A, B, Q, [.34, .34, .8], [0, 0, .45]); f(A, Q, M, [.34, .8, .8], [0, .45, .45]); f(M, Q, t, [.8, .8, 1.25], [.45, .45, 1]); };
    const poly = (R, H, n, rough, y0 = 0) => { const top = [0, y0 + H, 0], ring = (r, y, k) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + k, q = r * (1 - rough / 2 + rough * _wdHash(i, k * 9, 3)); return [Math.cos(a) * q, y, Math.sin(a) * q]; }), r0 = ring(R, y0 - 0.1, 0), r1 = ring(R * 0.82, y0 + H * 0.62, 0.2);
      const face = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; tri(a, b, c, [.8, .9, 1], [0, 0, 0], m.map((q) => q / l)); };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(r0[i], r1[i], r0[j]); face(r0[j], r1[i], r1[j]); face(r1[i], top, r1[j]); } };
    if (kind === 'grass') for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.11; blade(Math.cos(a) * r, Math.sin(a) * r, a + i, 0.42 + (i * 5 % 4) * 0.11, 0.022, 0.14 + (i % 4) * 0.07); }
    else if (kind === 'weed') for (let i = 0; i < 6; i++) { const a = i * 2.4; blade(Math.cos(a) * 0.12, Math.sin(a) * 0.12, a + i, 0.8 + (i * 5 % 4) * 0.2, 0.05, 0.2); }
    else if (kind === 'dry') for (let i = 0; i < 9; i++) { const a = i * 0.7; blade(0, 0, a, 0.3 + (i * 5 % 4) * 0.12, 0.013, 0.35 + (i % 3) * 0.12); }
    else if (kind === 'fern') for (let i = 0; i < 8; i++) { const a = i * 0.785; blade(0, 0, a, 0.3 + (i % 2) * 0.16, 0.085, 0.55 + (i % 3) * 0.1); }
    else if (kind === 'flower') { for (let i = 0; i < 3; i++) { const a = i * 2.1, x = Math.cos(a) * 0.14, z = Math.sin(a) * 0.14, h = 0.34 + i * 0.07; blade(x, z, a, h, 0.01, 0.02); for (let k = 0; k < 5; k++) { const b = k * 1.257, d = b + 0.9; tri([x, h, z], [x + Math.cos(d) * 0.07, h + 0.03, z + Math.sin(d) * 0.07], [x + Math.cos(b) * 0.07, h + 0.03, z + Math.sin(b) * 0.07], [.8, 1.7, 1.7], [.8, .8, .8]); } } }
    else if (kind === 'stone') poly(1, 0.75, 6, 0.55);
    else if (kind === 'snow') { const Rg = [[0, .3], [.3, .28], [.58, .2], [.82, .09], [1, -.06]], n = 20, at = (i, j) => { const a = (j % n) / n * 6.283, q = Rg[i][0] * (1 + 0.24 * Math.sin(a * 2 + 1) + 0.14 * Math.sin(a * 5 + 2)); return [Math.cos(a) * q * 1.35, Rg[i][1], Math.sin(a) * q]; }, nr = (i, j) => { const a = (j % n) / n * 6.283, t = Rg[i][0] * 0.42, l = Math.hypot(1, t); return [Math.cos(a) * t / l, 1 / l, Math.sin(a) * t / l]; }, al = [1, 0.95, 0.62, 0.2, 0], tq = (v, m, q) => v.forEach((p, i) => { P.push(...p); NN.push(...m[i]); CC.push(1, 0, al[q[i]]); });
      for (let i = 0; i < 4; i++) for (let j = 0; j < n; j++) { tq([at(i, j), at(i + 1, j + 1), at(i + 1, j)], [nr(i, j), nr(i + 1, j + 1), nr(i + 1, j)], [i, i + 1, i + 1]); if (i) tq([at(i, j), at(i, j + 1), at(i + 1, j + 1)], [nr(i, j), nr(i, j + 1), nr(i + 1, j + 1)], [i, i, i + 1]); } }
    else if (kind === 'leafs') for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.16 + _wdHash(i, 3, 1) * 0.75, x = Math.cos(a) * r, z = Math.sin(a) * r, b = _wdHash(i, 5, 2) * 6.283, L = 0.07 + _wdHash(i, 7, 3) * 0.06, w = L * 0.5, y = 0.012 + i * 0.002, u = [Math.cos(b), Math.sin(b)], k = 0.7 + _wdHash(i, 9, 4) * 0.5, up = _wdHash(i, 2, 8) * 0.05; const A = [x - u[0] * L, y + up, z - u[1] * L], B = [x - u[1] * w, y, z + u[0] * w], C = [x + u[0] * L, y + 0.02, z + u[1] * L], D = [x + u[1] * w, y, z - u[0] * w]; tri(A, B, C, [k, k * 0.86, k], [0, 0, 0]); tri(A, C, D, [k, k, k * 1.1], [0, 0, 0]); }
    else if (kind === 'rubble') for (let i = 0; i < 6; i++) { const n0 = P.length, a = i * 2.4, r = i ? 0.25 + _wdHash(i, 3, 5) * 0.6 : 0, q = i ? 0.06 + _wdHash(i, 4, 6) * 0.13 : 0.24; poly(q, q * 0.85, 5, 0.6); for (let k = n0; k < P.length; k += 3) { P[k] += Math.cos(a) * r; P[k + 2] += Math.sin(a) * r; if (P[k + 1] < 0) P[k + 1] = -0.02; } }
    else if (kind === 'tuft') for (let i = 0; i < 6; i++) { const a = i * 2.4, r = (i - 2.5) * 0.09; blade(r, Math.sin(a) * 0.03, a, 0.24 + (i * 5 % 4) * 0.07, 0.016, 0.12); }
    else if (kind === 'reed') { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.1; blade(Math.cos(a) * r, Math.sin(a) * r, a, 1.0 + (i * 5 % 4) * 0.22, 0.026, 0.16 + (i % 3) * 0.1); } for (let i = 0; i < 3; i++) { const n0 = P.length, a = i * 2.1 + 0.5; poly(0.045, 0.34, 6, 0.1); for (let k = n0; k < P.length; k += 3) { P[k] += Math.cos(a) * 0.16; P[k + 1] += 1.25 + i * 0.14; P[k + 2] += Math.sin(a) * 0.16; CC[k] *= 0.5; } blade(Math.cos(a) * 0.16, Math.sin(a) * 0.16, a, 1.4 + i * 0.14, 0.008, 0.01); } }
    else if (kind === 'shrub') for (let i = 0; i < 16; i++) { const a = i * 2.4, L = 0.45 + (i * 5 % 4) * 0.14; blade(0, 0, a, L, 0.017, 0.3 + (i % 4) * 0.14); for (let k = 0; k < 3; k++) { const t = 0.4 + k * 0.18, x = Math.cos(a) * 0.36 * t, z = Math.sin(a) * 0.36 * t, n0 = P.length; blade(x, z, a + (k % 2 ? 1 : -1), 0.17, 0.009, 0.14); for (let m = n0 + 1; m < P.length; m += 3) P[m] += L * t; } }
    else if (kind === 'bone') { const lay = (x, y, z, L, q, an, bend) => { const n0 = P.length; poly(q, L, 6, 0.12); for (let k = n0; k < P.length; k += 3) { const t = P[k + 1], u = P[k], w = P[k + 2], c = Math.cos(an), s = Math.sin(an), h = y + u + bend * Math.sin(Math.min(1, Math.max(0, t / L)) * 3.14), o = NN[k], m = NN[k + 1]; P[k] = x + c * t - s * w; P[k + 1] = h; P[k + 2] = z + s * t + c * w; NN[k] = c * m - s * NN[k + 2]; NN[k + 2] = s * m + c * NN[k + 2]; NN[k + 1] = o; } }; lay(-0.7, 0.03, 0, 1.4, 0.05, 0, 0.04); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) lay(-0.5 + i * 0.22, 0.04, 0, 0.55 - Math.abs(i - 2) * 0.06, 0.028, s * 1.45, 0.24); const n1 = P.length; poly(0.15, 0.2, 7, 0.25); for (let k = n1; k < P.length; k += 3) P[k] += 0.86; }
    else if (kind === 'ice') { poly(0.32, 1.5, 5, 0.3); const n = P.length; for (let i = 0; i < n; i += 3) { P.push(P[i] * 0.7 + 0.42 + P[i + 1] * 0.25, P[i + 1] * 0.6, P[i + 2] * 0.7 + 0.15); NN.push(NN[i], NN[i + 1], NN[i + 2]); CC.push(CC[i], 0, 0); } }
    else if (kind === 'mush') { poly(0.1, 0.62, 5, 0.1); poly(0.44, 0.3, 8, 0.12, 0.5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(NN), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(CC), 3)); return g;
  }

  function wdCreatePlants(scene, groundY, blocked) {
    if (!THREE.InstancedMesh || !THREE.DataTexture) return null;
    const pools = {}, RK = { grass: 40, tuft: 44 }, MX = { grass: 5200, leafs: 900, tuft: 1100 }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), c1 = new THREE.Color(), c2 = new THREE.Color();
    const get = (kind) => { if (pools[kind]) return pools[kind]; const max = MX[kind] || 700;
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: kind === 'leafs' ? THREE.DoubleSide : THREE.FrontSide, emissive: /mush|ice/.test(kind) ? 0xffffff : 0x000000, emissiveIntensity: 0.32 });
      const soft = kind === 'snow'; if (soft) { mat.transparent = true; mat.depthWrite = false; mat.customProgramCacheKey = () => 'wd-drift'; }
      mat.onBeforeCompile = (sh) => { sh.uniforms.uT = _wdU.uWDTime; sh.vertexShader = 'uniform float uT; varying float vAl;\n' + sh.vertexShader.replace('#include <color_vertex>', `vColor = vec3(color.r); vAl = color.b;
          #ifdef USE_INSTANCING_COLOR
            vColor *= instanceColor;
          #endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            { vec2 ip = instanceMatrix[3].xz; float w = sin(uT * 1.7 + ip.x * 0.35 + ip.y * 0.22) + 0.5 * sin(uT * 3.9 + ip.x * 1.3); transformed.xz += vec2(0.075, 0.05) * w * color.g; }
          #endif`);
        sh.fragmentShader = 'varying float vAl;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;' + (soft ? ' diffuseColor.a *= vAl * 0.9;' : '')); };
      const im = new THREE.InstancedMesh(_wdPlantGeo(kind), mat, max); im.setColorAt(0, c1); im.frustumCulled = false; im.count = 0; im.visible = false; im.name = 'wdPlant'; // setColorAt 依當下 count 配置緩衝區，要在歸零前呼叫
      scene.add(im); return (pools[kind] = { im, max }); };
    let lx = 1e9, lz = 1e9, lm = '';
    return (x, z, mood) => {
      if (Math.abs(x - lx) < 5 && Math.abs(z - lz) < 5 && mood === lm) return;
      lx = x; lz = z; lm = mood; const used = {}, own = (WD_PLANTS[mood] || []).length; blocked.near(x, z, 58);
      (WD_PLANTS[mood] || []).concat(WD_LITTER[mood] || []).forEach(([kind, step, keep, s0, s1, a, b], k) => {
        const R = RK[kind] || 58, lit = k >= own;
        const p = get(kind); let n = 0; c1.setHex(a); const i0 = Math.ceil((x - R) / step), i1 = (x + R) / step, j0 = Math.ceil((z - R) / step), j1 = (z + R) / step;
        for (let i = i0; i <= i1 && n < p.max; i++) for (let j = j0; j <= j1 && n < p.max; j++) {
          const r = _wdHash(i, j, k); const px = (i + _wdHash(i, j, k + 11) * 0.9) * step, pz = (j + _wdHash(i, j, k + 23) * 0.9) * step, d2 = (px - x) * (px - x) + (pz - z) * (pz - z); if (d2 > R * R) continue;
          const patch = 0.5 + 0.5 * Math.sin(px * 0.13 + Math.sin(pz * 0.09) * 2.2) * Math.cos(pz * 0.11 + k); if (r > keep * (0.35 + patch * 1.0) || wdMoodAt(px, pz) !== mood || (lit ? blocked.litter(px, pz, mood) : blocked(px, pz, mood))) continue;
          const t = _wdHash(i, j, k + 37), edge = Math.min(1, (R - Math.sqrt(d2)) / 16), sc = (s0 + (s1 - s0) * t * t) * edge; if (sc < 0.03) continue;
          E.set(0, t * 40, 0); Q.setFromEuler(E); V.set(px, groundY(px, pz) + (lit ? (kind === 'leafs' ? 0.1 : 0.05) : -0.03), pz); S.set(sc, sc * (kind === 'stone' ? 0.6 + r : 1), sc); M.compose(V, Q, S); p.im.setMatrixAt(n, M); c2.setHex(b); c2.lerp(c1, _wdHash(i, j, k + 51)); p.im.setColorAt(n, c2); n++;
        }
        p.im.count = n; p.im.visible = n > 0; p.im.instanceMatrix.needsUpdate = true; if (p.im.instanceColor) p.im.instanceColor.needsUpdate = true; used[kind] = 1;
      });
      for (const k in pools) if (!used[k]) pools[k].im.visible = false;
    };
  }

  // --------------------------------------------------------------------------
  // 建構大型 3D 仙俠世界
  // --------------------------------------------------------------------------
  function build(scene) {
    const obstacles = [];  // 圓形障礙物 { x, z, r, camH? }
    const boxWalls = [];   // 牆壁盒形碰撞 { minX, maxX, minZ, maxZ, minY?, maxY? }
    const camBoxes = [];   // 攝影機防穿模專用盒（屋頂、門楣、地宮頂蓋）
    const animatedProps = [];
    const fireLights = [];
    const embers = [];
    let riverWaterTex = null;
    let riverShimmerTex = null;

    // 天空與仙俠水墨霧氣（調淡霧氣讓大型場景與遠山大殿層次清晰可見）
    scene.background = new THREE.Color(0x111521);
    scene.fog = new THREE.FogExp2(0x151a26, 0.0074);

    const skyGeo = new THREE.SphereGeometry(460, 28, 18);
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 32;
    skyCanvas.height = 256;
    const sctx = skyCanvas.getContext('2d');
    const grad = sctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#080c18');
    grad.addColorStop(0.35, '#162035');
    grad.addColorStop(0.6, '#302b3a');
    grad.addColorStop(0.76, '#613d30');
    grad.addColorStop(1.0, '#16171d');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 32, 256);
    const skyMat = new THREE.MeshBasicMaterial({ name: 'd:none',
      map: new THREE.CanvasTexture(skyCanvas),
      side: THREE.BackSide,
      fog: false
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);
    const wdSky = wdCreateSky();
    if (wdSky) { skyMesh.visible = false; scene.add(wdSky); }

    // 高懸北空的清冷殘月與暈輪
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(13, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xf7ddb0, fog: false })
    );
    moon.position.set(-76, 118, -210);
    scene.add(moon);

    const moonHalo = new THREE.Mesh(
      new THREE.RingGeometry(14, 25, 36),
      new THREE.MeshBasicMaterial({
        color: 0xe6ad5c,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        fog: false
      })
    );
    moonHalo.position.copy(moon.position);
    moonHalo.lookAt(0, 15, 0);
    scene.add(moonHalo);
    if (wdSky) moon.visible = moonHalo.visible = false; // 月亮改由天空著色器繪製

    // 漫射天光 + 方向月暮主光
    const hemiLight = new THREE.HemisphereLight(0x90a4d0, 0x332820, 0.78);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffd2a0, 0.98);
    dirLight.position.set(-38, 66, 26);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 165;
    const sd = 46;
    dirLight.shadow.camera.left = -sd;
    dirLight.shadow.camera.right = sd;
    dirLight.shadow.camera.top = sd;
    dirLight.shadow.camera.bottom = -sd;
    dirLight.shadow.bias = -0.0009; dirLight.shadow.normalBias = 0.06;
    scene.add(dirLight);
    scene.add(dirLight.target);

    // ------------------------------------------------------------------------
    // 大型地形網格（精簡頂點密度讓高山與大場景常駐 60FPS 流暢不掉幀）
    // ------------------------------------------------------------------------
    const groundGeo = new THREE.PlaneGeometry(720, 2760, 96, 280);
    groundGeo.rotateX(-Math.PI / 2);
    groundGeo.translate(-95, 0, -1180); // X 涵蓋 -455 到 +265，Z 涵蓋 -2560 到 +200
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const gx = pos.getX(i);
      const gz = pos.getZ(i);
      let gy = getHeightAt(gx, gz);
      // 將浩瀚大河河床真實下切至水面下方 (y = -2.2m)，讓上方清澈流動的大河水面徹底顯露，絕不被泥土地面遮蓋！
      if (gz < -1308 && gz > -1596) {
        let depthT = 1.0;
        if (gz > -1318) depthT = (-1308 - gz) / 10;
        else if (gz < -1586) depthT = (gz - -1596) / 10;
        depthT = Math.max(0, Math.min(1, depthT));
        gy = gy * (1 - depthT) + -2.2 * depthT;
      }
      pos.setY(i, gy);
    }
    groundGeo.computeVertexNormals();
    const ground = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({ name: 'd:soil', map: createGroundTexture(), roughness: 0.94, metalness: 0.04 })
    );
    ground.receiveShadow = true;
    scene.add(ground);

    // 共用仙俠建築材質
    const stoneMat = new THREE.MeshStandardMaterial({ name: 'd:pave', map: createStoneTexture(3, 3), roughness: 0.86, metalness: 0.06 });
    const hallWallMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', map: createStoneTexture(5, 2), color: 0x625a52, roughness: 0.88 });
    const hallFloorMat = new THREE.MeshStandardMaterial({ name: 'd:floor', map: createHallFloorTexture(), roughness: 0.58, metalness: 0.16 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x2d1f18, roughness: 0.9 });
    const charredMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x1b1715, roughness: 0.95 });
    const tileRoofMat = new THREE.MeshStandardMaterial({ name: 'd:roof', color: 0x232d3b, roughness: 0.72, metalness: 0.16 });
    const wallMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0x57524a, roughness: 0.9 });
    const vermilionMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0x85211e, roughness: 0.62, metalness: 0.08 });
    const goldAccentMat = new THREE.MeshStandardMaterial({ name: 'd:metal',
      color: 0xe3b152,
      emissive: 0x6e4710,
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.76
    });

    // 青石古道（貫穿青石鎮、荒野山道直達山門石階）
    for (let z = 88; z >= -24; z -= 3.6) {
      if (Math.abs(z - PLAZA_CENTER.z) < 11) continue;
      const sx = Math.sin(z * 0.045) * 2.2;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 2.8), stoneMat);
      slab.position.set(sx, getHeightAt(sx, z) + 0.05, z);
      slab.rotation.y = Math.cos(z * 0.045) * 0.08;
      slab.receiveShadow = true;
      scene.add(slab);
    }

    // ------------------------------------------------------------------------
    // 1. 村後枯井（主角逃生暗道 / 重生點）
    // ------------------------------------------------------------------------
    function buildDryWell(x, z) {
      const g = new THREE.Group();
      g.position.set(x, getHeightAt(x, z), z);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.75, 1.1, 14, 1, true), stoneMat);
      rim.position.y = 0.55;
      rim.castShadow = true;
      g.add(rim);

      const cap = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.24, 8, 18), stoneMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.y = 1.1;
      g.add(cap);

      const hole = new THREE.Mesh(new THREE.CircleGeometry(1.48, 16), new THREE.MeshBasicMaterial({ color: 0x050507 }));
      hole.rotation.x = -Math.PI / 2;
      hole.position.y = 0.42;
      g.add(hole);

      [[-1.4, 0.07], [1.4, -0.12]].forEach(([px, rz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.18), darkWoodMat);
        post.position.set(px, 1.55, 0);
        post.rotation.z = rz;
        g.add(post);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.18), darkWoodMat);
      beam.position.set(0, 2.65, 0);
      beam.rotation.z = -0.04;
      g.add(beam);

      const aura = new THREE.Mesh(
        new THREE.RingGeometry(2.0, 2.35, 32),
        new THREE.MeshBasicMaterial({ color: 0xe6b95c, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      aura.rotation.x = -Math.PI / 2;
      aura.position.y = 0.08;
      g.add(aura);
      animatedProps.push({ mesh: aura, type: 'pulse', baseOpacity: 0.32 });

      scene.add(g);
      obstacles.push({ x, z, r: 1.9 });
    }
    buildDryWell(0, 98);

    // ------------------------------------------------------------------------
    // 2. 殘破測靈廣場（昔日八十一道金光沖天之所）
    // ------------------------------------------------------------------------
    function buildSpiritPlaza(x, z) {
      const g = new THREE.Group();
      g.position.set(x, getHeightAt(x, z), z);

      const floor = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.2, 0.36, 28), stoneMat);
      floor.position.y = 0.14;
      floor.receiveShadow = true;
      g.add(floor);

      [5.5, 9.6].forEach((r, idx) => {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(r, r + 0.25, 42),
          new THREE.MeshBasicMaterial({ color: 0xd9a84e, transparent: true, opacity: idx === 0 ? 0.34 : 0.22, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.34;
        g.add(ring);
      });

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 0.8, 8), stoneMat);
      pedestal.position.y = 0.65;
      pedestal.castShadow = true;
      g.add(pedestal);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 2.7, 8), stoneMat);
      pillar.position.y = 2.25;
      pillar.rotation.z = 0.06;
      pillar.castShadow = true;
      g.add(pillar);

      const shardCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.5, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffdf82,
          emissive: 0xffb32c,
          emissiveIntensity: 0.95,
          transparent: true,
          opacity: 0.85,
          roughness: 0.18
        })
      );
      shardCore.position.y = 4.1;
      g.add(shardCore);
      animatedProps.push({ mesh: shardCore, type: 'floatSpin', baseY: 4.1 });

      const pLight = new THREE.PointLight(0xffb84d, 1.15, 20);
      pLight.position.set(0, 4.3, 0);
      g.add(pLight);

      // 廣場四隅古燈柱
      [[-8.2, -8.2], [8.2, -8.2], [-8.2, 8.2], [8.2, 8.2]].forEach(([lx, lz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.55), stoneMat);
        post.position.set(lx, 1.7, lz);
        post.castShadow = true;
        g.add(post);
        const lamp = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.28, 0),
          new THREE.MeshBasicMaterial({ color: 0xffb44d })
        );
        lamp.position.set(lx, 3.55, lz);
        g.add(lamp);
        obstacles.push({ x: x + lx, z: z + lz, r: 0.65 });
      });

      scene.add(g);
      obstacles.push({ x, z, r: 1.85 });
    }
    buildSpiritPlaza(PLAZA_CENTER.x, PLAZA_CENTER.z);

    // ------------------------------------------------------------------------
    // 3. 青石鎮焦黑破瓦房（擴大聚落分佈，更多細節）
    // ------------------------------------------------------------------------
    function buildRuinedHouse(x, z, rotY = 0, scale = 1, hasFire = false) {
      const g = new THREE.Group();
      g.position.set(x, getHeightAt(x, z), z);
      g.rotation.y = rotY;
      g.scale.setScalar(scale);

      const foundation = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.55, 5.8), stoneMat);
      foundation.position.y = 0.27;
      foundation.receiveShadow = true;
      g.add(foundation);

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.1, 3.2, 0.42), wallMat);
      backWall.position.set(0, 2.0, -2.4);
      backWall.castShadow = true;
      backWall.receiveShadow = true;
      g.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.8, 4.9), wallMat);
      leftWall.position.set(-3.35, 1.8, 0);
      leftWall.castShadow = true;
      g.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.9, 3.8), charredMat);
      rightWall.position.set(3.35, 1.35, -0.45);
      rightWall.castShadow = true;
      g.add(rightWall);

      [[-3.25, -2.3], [3.25, -2.3], [-3.25, 2.3], [3.25, 2.3]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.6, 6), charredMat);
        post.position.set(px, 2.1, pz);
        post.castShadow = true;
        g.add(post);
      });

      // 雙層飛簷青瓦殘頂
      const eaves = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.25, 6.4), tileRoofMat);
      eaves.position.set(-0.2, 3.85, -0.2);
      eaves.rotation.z = 0.08;
      eaves.castShadow = true;
      g.add(eaves);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.25, 4), tileRoofMat);
      roof.position.set(-0.3, 4.95, -0.2);
      roof.rotation.y = Math.PI / 4;
      roof.rotation.z = 0.08;
      roof.scale.set(1.12, 0.9, 0.85);
      roof.castShadow = true;
      g.add(roof);

      const fallenBeam = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 0.24), charredMat);
      fallenBeam.position.set(1.5, 1.2, 1.8);
      fallenBeam.rotation.set(0.25, 0.4, -0.52);
      g.add(fallenBeam);

      if (hasFire) {
        const ember = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.5, 0),
          new THREE.MeshBasicMaterial({ color: 0xff6224 })
        );
        ember.position.set(0.6, 0.62, 0.7);
        g.add(ember);
        const fLight = new THREE.PointLight(0xff6b2b, 1.4, 18);
        fLight.position.set(0.6, 1.7, 0.7);
        g.add(fLight);
        fireLights.push({ light: fLight, base: 1.4, phase: Math.random() * 10 });
      }

      scene.add(g);
      obstacles.push({ x, z, r: 4.1 * scale, camH: 6.4 * scale });
    }

    const houseList = [
      [-17, 84, 0.22, 1.0, true],   // 主角老家破瓦房
      [18, 82, -0.35, 1.0, false],
      [-26, 66, 1.35, 1.08, false],
      [25, 65, -1.25, 1.02, true],
      [-22, 44, 0.35, 1.05, true],
      [22, 42, -0.45, 1.0, false],
      [-38, 76, 0.7, 0.95, false],
      [39, 72, -0.8, 0.95, false],
      [-36, 48, 1.5, 0.92, false],
      [38, 46, -1.4, 0.96, true],
      [-24, 22, 0.5, 0.95, false],
      [26, 20, -0.6, 1.0, true],
      [-32, -2, 0.9, 0.92, false],
      [33, -4, -0.85, 0.94, false]
    ];
    houseList.forEach(([hx, hz, hr, hs, hf]) => buildRuinedHouse(hx, hz, hr, hs, hf));

    // ------------------------------------------------------------------------
    // 4. 野狗幫營火、血旗哨站與山門牌樓
    // ------------------------------------------------------------------------
    function buildCampfire(x, z) {
      const g = new THREE.Group();
      g.position.set(x, getHeightAt(x, z), z);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), stoneMat);
        rock.position.set(Math.cos(a) * 0.78, 0.16, Math.sin(a) * 0.78);
        g.add(rock);
      }
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.25, 6), new THREE.MeshBasicMaterial({ color: 0xff7728 }));
      flame.position.y = 0.62;
      g.add(flame);
      animatedProps.push({ mesh: flame, type: 'flame', phase: Math.random() * 10 });
      const fLight = new THREE.PointLight(0xff7733, 1.5, 17);
      fLight.position.y = 1.45;
      g.add(fLight);
      fireLights.push({ light: fLight, base: 1.5, phase: Math.random() * 10 });
      scene.add(g);
      obstacles.push({ x, z, r: 0.95, camH: 1.4 });
    }

    function buildBanditBanner(x, z, rotY = 0, scale = 1) {
      const g = new THREE.Group();
      g.position.set(x, getHeightAt(x, z), z);
      g.rotation.y = rotY;
      g.scale.setScalar(scale);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.8, 6), darkWoodMat);
      pole.position.y = 2.4;
      pole.castShadow = true;
      g.add(pole);
      const cloth = new THREE.Mesh(
        new THREE.PlaneGeometry(1.2, 2.5),
        new THREE.MeshStandardMaterial({ color: 0x8f1a1a, roughness: 0.85, side: THREE.DoubleSide })
      );
      cloth.position.set(0.65, 3.4, 0);
      g.add(cloth);
      animatedProps.push({ mesh: cloth, type: 'banner', phase: Math.random() * 10 });
      scene.add(g);
    }

    [[-14, 30], [16, 28], [-18, 6], [19, 4], [-14, -14], [14, -14]].forEach(([cx, cz]) => buildCampfire(cx, cz));
    [[-8, 12, 0.2], [8, 12, -0.2], [-9, -18, 0.15], [9, -18, -0.15]].forEach(([bx, bz, br]) => buildBanditBanner(bx, bz, br, 1.1));

    // 壯觀仙俠山門牌樓（石階起點 z = -23）
    function buildMountainArchway(x, z) {
      const g = new THREE.Group();
      g.position.set(x, getHeightAt(x, z), z);

      [-7.2, 7.2].forEach((px) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.8), stoneMat);
        base.position.set(px, 0.75, 0);
        g.add(base);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.66, 10.5, 12), vermilionMat);
        col.position.set(px, 6.0, 0);
        col.castShadow = true;
        g.add(col);
        obstacles.push({ x: x + px, z, r: 1.1 });
      });

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.1, 1.4), darkWoodMat);
      lintel.position.set(0, 10.4, 0);
      lintel.castShadow = true;
      g.add(lintel);

      const plaque = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.7, 0.45), goldAccentMat);
      plaque.position.set(0, 9.8, 0.55);
      g.add(plaque);

      const roof1 = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.65, 3.6), tileRoofMat);
      roof1.position.set(0, 11.4, 0);
      roof1.castShadow = true;
      g.add(roof1);

      const roof2 = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.4, 2.8), tileRoofMat);
      roof2.position.set(0, 12.4, 0);
      g.add(roof2);

      scene.add(g);
    }
    buildMountainArchway(0, -23);

    // ------------------------------------------------------------------------
    // 5. 通往高台大殿的壯闊石階 (z: -24 -> -50)
    // ------------------------------------------------------------------------
    for (let i = 0; i < 24; i++) {
      const sz = -24.5 - i * 1.08;
      const sy = getHeightAt(0, sz);
      const step = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.55, 1.25), stoneMat);
      step.position.set(0, sy - 0.14, sz);
      step.receiveShadow = true;
      scene.add(step);

      // 石階兩側矮石欄
      if (i % 4 === 0) {
        [-6.8, 6.8].forEach((rx) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.8, 0.75), stoneMat);
          post.position.set(rx, sy + 0.85, sz);
          post.castShadow = true;
          scene.add(post);
        });
      }
    }

    // ------------------------------------------------------------------------
    // 6. 真正可走入內部開戰的「荒山古廟大殿」(z: -70 到 -102，寬 38m × 深 32m)
    //    野狗幫幫主・刀疤劉就坐鎮在大殿中央！
    // ------------------------------------------------------------------------
    function buildGrandTempleHall() {
      const g = new THREE.Group();
      const cx = HALL_BOUNDS.centerX;
      const cz = HALL_BOUNDS.centerZ;
      const fy = HALL_BOUNDS.floorY;
      const hw = HALL_BOUNDS.halfW;
      const hd = HALL_BOUNDS.halfD;
      const wallH = HALL_BOUNDS.wallH;
      const doorHW = HALL_BOUNDS.doorHalfW;

      g.position.set(cx, fy, cz);

      // (a) 大殿前庭寬闊石坪（前庭 z: -50 到 -68）
      const forecourt = new THREE.Mesh(new THREE.BoxGeometry(74, 0.8, 22), stoneMat);
      forecourt.position.set(0, -0.35, hd + 10);
      forecourt.receiveShadow = true;
      g.add(forecourt);

      // 前庭兩側大火盆與野狗幫大旗
      [[-14.5, hd + 9], [14.5, hd + 9]].forEach(([bx, bz]) => {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.75, 1.6, 10), charredMat);
        bowl.position.set(bx, 0.8, bz);
        g.add(bowl);
        const fire = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.0, 6), new THREE.MeshBasicMaterial({ color: 0xff6b22 }));
        fire.position.set(bx, 2.15, bz);
        g.add(fire);
        animatedProps.push({ mesh: fire, type: 'flame', phase: Math.random() * 10 });
        const bl = new THREE.PointLight(0xff7733, 1.85, 28);
        bl.position.set(bx, 3.2, bz);
        g.add(bl);
        fireLights.push({ light: bl, base: 1.85, phase: Math.random() * 10 });
        obstacles.push({ x: cx + bx, z: cz + bz, r: 1.35 });
      });
      buildBanditBanner(cx - 20, cz + hd + 14, 0.2, 1.5);
      buildBanditBanner(cx + 20, cz + hd + 14, -0.2, 1.5);

      // (b) 大殿玄石基座與室內地面
      const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 5, 1.1, hd * 2 + 5), stoneMat);
      basePlinth.position.y = -0.52;
      basePlinth.receiveShadow = true;
      g.add(basePlinth);

      const innerFloor = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, hd * 2), hallFloorMat);
      innerFloor.rotation.x = -Math.PI / 2;
      innerFloor.position.y = 0.05;
      innerFloor.receiveShadow = true;
      g.add(innerFloor);

      // 大殿中央寬闊古紋金圈（Boss 決戰圈，半徑 18m）
      const centerRing = new THREE.Mesh(
        new THREE.RingGeometry(17.5, 18.2, 64),
        new THREE.MeshBasicMaterial({ color: 0xd99b42, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
      );
      centerRing.rotation.x = -Math.PI / 2;
      centerRing.position.y = 0.08;
      g.add(centerRing);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(7.8, 8.2, 48),
        new THREE.MeshBasicMaterial({ color: 0xd9483b, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.08;
      g.add(innerRing);

      // (c) 大殿四面高牆（正南牆留出 15.6m 超寬正門！）
      const wallThick = 1.4;
      const frontSegW = hw - doorHW;

      const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(frontSegW, wallH, wallThick), hallWallMat);
      frontLeft.position.set(-(doorHW + frontSegW / 2), wallH / 2, hd);
      frontLeft.castShadow = true;
      frontLeft.receiveShadow = true;
      g.add(frontLeft);
      boxWalls.push({ minX: cx - hw - 0.8, maxX: cx - doorHW, minZ: cz + hd - 0.9, maxZ: cz + hd + 0.9, minY: fy - 1.0, maxY: fy + wallH + 1.5 });

      const frontRight = new THREE.Mesh(new THREE.BoxGeometry(frontSegW, wallH, wallThick), hallWallMat);
      frontRight.position.set(doorHW + frontSegW / 2, wallH / 2, hd);
      frontRight.castShadow = true;
      frontRight.receiveShadow = true;
      g.add(frontRight);
      boxWalls.push({ minX: cx + doorHW, maxX: cx + hw + 0.8, minZ: cz + hd - 0.9, maxZ: cz + hd + 0.9, minY: fy - 1.0, maxY: fy + wallH + 1.5 });
      camBoxes.push({ minX: cx - doorHW - 1.2, maxX: cx + doorHW + 1.2, minZ: cz + hd - 1.1, maxZ: cz + hd + 1.1, minY: fy + wallH - 5.4, maxY: fy + wallH + 1.5 });

      // 正門上方氣派門楣與金匾
      const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(doorHW * 2 + 2.2, 5.2, 1.8), vermilionMat);
      doorLintel.position.set(0, wallH - 2.6, hd);
      g.add(doorLintel);

      const hallPlaque = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.5, 0.45), goldAccentMat);
      hallPlaque.position.set(0, wallH - 2.8, hd + 1.0);
      g.add(hallPlaque);

      // 兩扇朝內大開的巨型朱紅殿門
      [-1, 1].forEach((side) => {
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(4.8, 13.5, 0.4), vermilionMat);
        doorLeaf.position.set(side * (doorHW - 0.5), 6.75, hd - 2.9);
        doorLeaf.rotation.y = side * 1.18;
        g.add(doorLeaf);
      });

      // 北面後牆（左右固定牆 + 中央 13m 可被玩家一拳轟穿的裂紋牆體！）
      const breachHW = HALL_BOUNDS.breachHalfW;
      const backSegW = hw - breachHW;

      const backLeft = new THREE.Mesh(new THREE.BoxGeometry(backSegW, wallH, wallThick), hallWallMat);
      backLeft.position.set(-(breachHW + backSegW / 2), wallH / 2, -hd);
      backLeft.castShadow = true;
      backLeft.receiveShadow = true;
      g.add(backLeft);
      boxWalls.push({ minX: cx - hw - 0.9, maxX: cx - breachHW, minZ: cz - hd - 0.9, maxZ: cz - hd + 0.9, minY: fy - 1.0, maxY: fy + wallH + 1.5 });

      const backRight = new THREE.Mesh(new THREE.BoxGeometry(backSegW, wallH, wallThick), hallWallMat);
      backRight.position.set(breachHW + backSegW / 2, wallH / 2, -hd);
      backRight.castShadow = true;
      backRight.receiveShadow = true;
      g.add(backRight);
      boxWalls.push({ minX: cx + breachHW, maxX: cx + hw + 0.9, minZ: cz - hd - 0.9, maxZ: cz - hd + 0.9, minY: fy - 1.0, maxY: fy + wallH + 1.5 });
      camBoxes.push({ minX: cx - breachHW - 0.8, maxX: cx + breachHW + 0.8, minZ: cz - hd - 1.1, maxZ: cz - hd + 1.1, minY: fy + 12.2, maxY: fy + wallH + 1.5 });

      // 破口上方保留高聳頂牆
      const backTopLintel = new THREE.Mesh(new THREE.BoxGeometry(breachHW * 2 + 1.2, wallH - 12.5, wallThick + 0.2), hallWallMat);
      backTopLintel.position.set(0, 12.5 + (wallH - 12.5) / 2, -hd);
      g.add(backTopLintel);

      // 中央可擊碎後牆與殘破古神壇（擊敗刀疤劉後一拳打穿，成為通往新地圖「村口・亂葬崗」的入口！）
      const rearBreakableGroup = new THREE.Group();
      const breakableSlab = new THREE.Mesh(new THREE.BoxGeometry(breachHW * 2 + 0.4, 12.6, wallThick + 0.1), hallWallMat);
      breakableSlab.position.set(0, 6.3, -hd);
      breakableSlab.castShadow = true;
      breakableSlab.receiveShadow = true;
      rearBreakableGroup.add(breakableSlab);

      // 牆面隱約龜裂微光（暗示此處可轟穿）
      const crackHint = new THREE.Mesh(
        new THREE.RingGeometry(1.6, 2.0, 6),
        new THREE.MeshBasicMaterial({ color: 0xffc65c, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      crackHint.position.set(0, 5.2, -hd + 0.85);
      rearBreakableGroup.add(crackHint);

      const altar = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.8, 3.8), stoneMat);
      altar.position.set(0, 0.9, -hd + 2.6);
      altar.receiveShadow = true;
      rearBreakableGroup.add(altar);

      const statueBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 2.5, 8), stoneMat);
      statueBase.position.set(0, 2.9, -hd + 2.6);
      rearBreakableGroup.add(statueBase);
      const statueTorso = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 5.6, 8), wallMat);
      statueTorso.position.set(0, 6.7, -hd + 2.6);
      statueTorso.rotation.z = 0.08;
      rearBreakableGroup.add(statueTorso);

      g.add(rearBreakableGroup);

      // 轟穿後顯露的殘垣破口與碎石堆（平時隱藏）
      const rearBreachRubble = new THREE.Group();
      rearBreachRubble.visible = false;
      [[-6.4, -hd + 1.1], [6.4, -hd + 1.1], [-5.8, -hd - 2.4], [5.8, -hd - 2.4], [-4.5, -hd - 4.8], [4.6, -hd - 4.5]].forEach(
        ([rx, rz], i) => {
          const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 + (i % 3) * 0.35, 0), stoneMat);
          chunk.position.set(rx, 0.65, rz);
          chunk.rotation.set(i, i * 0.7, 0.4);
          rearBreachRubble.add(chunk);
        }
      );
      // 破口處微弱引路燈火（提示玩家走出大殿前往新地圖「荒村村口・亂葬崗」）
      const breachLight = new THREE.PointLight(0x8ff5b8, 1.8, 26);
      breachLight.position.set(0, 4.5, -hd - 3.5);
      rearBreachRubble.add(breachLight);
      g.add(rearBreachRubble);

      // 標記此碰撞盒為 'rear_breach'，轟穿後即時解除碰撞！
      boxWalls.push({
        minX: cx - breachHW - 0.5,
        maxX: cx + breachHW + 0.5,
        minZ: cz - hd - 1.0,
        maxZ: cz - hd + 4.8,
        minY: fy - 1.0,
        maxY: fy + 13.0,
        tag: 'rear_breach',
        active: true
      });

      // 暴露破牆視覺與碰撞切換介面
      g.userData.rearBreakableGroup = rearBreakableGroup;
      g.userData.rearBreachRubble = rearBreachRubble;
      scene.userData.grandHallGroup = g;

      // 西面 & 東面側牆
      [-1, 1].forEach((side) => {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, hd * 2), hallWallMat);
        sideWall.position.set(side * hw, wallH / 2, 0);
        sideWall.castShadow = true;
        sideWall.receiveShadow = true;
        g.add(sideWall);
        boxWalls.push({
          minX: cx + side * hw - 0.9,
          maxX: cx + side * hw + 0.9,
          minZ: cz - hd - 0.8,
          maxZ: cz + hd + 0.8,
          minY: fy - 1.0,
          maxY: fy + wallH + 1.5
        });
      });

      // (d) 大殿內部 8 根合抱朱紅巨柱（退至左右壁側 ±28.5m，中央留出 50m 超寬敞無遮擋決戰場！）
      const colZList = [-18, -6, 6, 18];
      colZList.forEach((pz) => {
        [-28.5, 28.5].forEach((px) => {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, 1.1, 10), stoneMat);
          base.position.set(px, 0.55, pz);
          g.add(base);

          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.96, wallH - 0.6, 12), vermilionMat);
          col.position.set(px, wallH / 2, pz);
          col.castShadow = true;
          g.add(col);

          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 16), goldAccentMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(px, wallH - 2.0, pz);
          g.add(ring);

          obstacles.push({ x: cx + px, z: cz + pz, r: 1.25 });
        });
      });

      // 香爐置於神壇右側，避免擋住打穿後牆的中央通道
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.95, 1.65, 12), goldAccentMat);
      burner.position.set(12.5, 0.9, -hd + 6.5);
      g.add(burner);
      obstacles.push({ x: cx + 12.5, z: cz - hd + 6.5, r: 1.45 });

      // 殿內六盞高燃巨型銅火盆（靠兩側巨柱旁排列，明亮照耀大殿）
      [[-24, 15], [24, 15], [-24, 0], [24, 0], [-24, -15], [24, -15]].forEach(([fx, fz], idx) => {
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.62, 1.55, 8), charredMat);
        stand.position.set(fx, 0.78, fz);
        g.add(stand);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.85, 6), new THREE.MeshBasicMaterial({ color: 0xff6e24 }));
        flame.position.set(fx, 2.08, fz);
        g.add(flame);
        animatedProps.push({ mesh: flame, type: 'flame', phase: idx * 1.7 });

        if (idx % 2 === 0 || idx >= 4) {
          const fl = new THREE.PointLight(0xff843b, 2.2, 56);
          fl.position.set(fx, 6.5, fz);
          g.add(fl);
          fireLights.push({ light: fl, base: 2.2, phase: idx * 1.7 });
        }
        obstacles.push({ x: cx + fx, z: cz + fz, r: 1.05 });
      });

      // 大殿中央高空柔和冷月頂光（寬敞大殿內清晰明亮無暗角）
      const hallCenterLight = new THREE.PointLight(0xa8c8ff, 1.65, 76);
      hallCenterLight.position.set(0, wallH - 2.0, 0);
      g.add(hallCenterLight);

      // (f) 巍峨雙重廡殿式飛簷巨型屋頂（高懸於 21m 以上，視野極度開闊！）
      const lowerEaves = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 12, 1.4, hd * 2 + 12), tileRoofMat);
      lowerEaves.position.set(0, wallH + 0.7, 0);
      lowerEaves.castShadow = true;
      g.add(lowerEaves);

      const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 - 4, 3.8, hd * 2 - 6), darkWoodMat);
      upperDeck.position.set(0, wallH + 3.2, 0);
      g.add(upperDeck);

      const topRoof = new THREE.Mesh(new THREE.ConeGeometry(48, 12.5, 4), tileRoofMat);
      topRoof.position.set(0, wallH + 10.8, 0);
      topRoof.rotation.y = Math.PI / 4;
      topRoof.scale.set(1.22, 0.85, 1.02);
      topRoof.castShadow = true;
      g.add(topRoof);

      const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(34, 1.2, 1.2), goldAccentMat);
      ridgeBeam.position.set(0, wallH + 16.0, 0);
      g.add(ridgeBeam);
      camBoxes.push({
        minX: cx - hw - 6.0,
        maxX: cx + hw + 6.0,
        minZ: cz - hd - 6.0,
        maxZ: cz + hd + 6.0,
        minY: fy + wallH - 0.4,
        maxY: fy + wallH + 16.0
      });

      scene.add(g);
    }
    buildGrandTempleHall();

    // ------------------------------------------------------------------------
    // 6b. 新地圖區域：穿過大殿後牆破口 -> 荒村村口（小混混）& 陰森亂葬崗（腐屍道人）
    // ------------------------------------------------------------------------
    function buildVillageGateAndBurialGround() {
      const ghostLightMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0x76ff9e });
      const talismanMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xe6c84e, side: THREE.DoubleSide });
      const graveStoneMat = new THREE.MeshStandardMaterial({ name: 'd:block', color: 0x3b3e42, roughness: 0.94 });
      const moundMat = new THREE.MeshStandardMaterial({ name: 'd:soil', color: 0x262823, roughness: 0.96 });
      const coffinWoodMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x291c15, roughness: 0.92 });

      // (1) 後牆破口通往荒村村口的下山石板階梯 (z: -125 -> -145)
      for (let i = 0; i < 16; i++) {
        const sz = -125.5 - i * 1.2;
        const sy = getHeightAt(0, sz);
        const step = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.45, 1.35), stoneMat);
        step.position.set(0, sy - 0.12, sz);
        step.receiveShadow = true;
        scene.add(step);
      }

      // 村口至亂葬崗碎石荒道
      for (let z = -147; z >= -248; z -= 4.2) {
        const sx = Math.sin(z * 0.05) * 2.8;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 2.8), stoneMat);
        slab.position.set(sx, getHeightAt(sx, z) + 0.05, z);
        slab.rotation.y = (Math.random() - 0.5) * 0.15;
        slab.receiveShadow = true;
        scene.add(slab);
      }

      // (2) 荒村村口殘破牌坊 (z = -156)
      const gateG = new THREE.Group();
      gateG.position.set(VILLAGE_GATE_POS.x, getHeightAt(VILLAGE_GATE_POS.x, VILLAGE_GATE_POS.z), VILLAGE_GATE_POS.z);
      [-6.5, 6.5].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 8.8, 8), darkWoodMat);
        col.position.set(px, 4.4, 0);
        col.castShadow = true;
        gateG.add(col);
        obstacles.push({ x: VILLAGE_GATE_POS.x + px, z: VILLAGE_GATE_POS.z, r: 0.9 });
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.9, 1.0), darkWoodMat);
      beam.position.set(0, 8.2, 0);
      gateG.add(beam);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.65, 3.0), tileRoofMat);
      roof.position.set(0, 9.1, 0);
      roof.rotation.z = 0.035;
      gateG.add(roof);
      // 村口兩盞鬼火燈籠
      [-5.6, 5.6].forEach((lx) => {
        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), ghostLightMat);
        lantern.position.set(lx, 6.8, 0.6);
        gateG.add(lantern);
        const gl = new THREE.PointLight(0x63f094, 1.35, 22);
        gl.position.set(lx, 6.8, 0.6);
        gateG.add(gl);
        fireLights.push({ light: gl, base: 1.35, phase: Math.random() * 10 });
      });
      scene.add(gateG);

      // 村口周邊殘破守衛木屋
      buildRuinedHouse(-24, -158, 0.35, 0.95, false);
      buildRuinedHouse(25, -162, -0.4, 1.0, true);
      buildRuinedHouse(-32, -178, 1.2, 0.9, false);
      buildRuinedHouse(33, -176, -1.1, 0.92, false);

      // (3) 陰森亂葬崗（墓碑、土墳、破棺材、鬼火與鎮屍黃符）
      function buildGrave(gx, gz, withCoffin = false) {
        const gg = new THREE.Group();
        gg.position.set(gx, getHeightAt(gx, gz), gz);
        gg.rotation.y = (Math.random() - 0.5) * 1.1;

        const mound = new THREE.Mesh(new THREE.SphereGeometry(1.65, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), moundMat);
        mound.scale.set(1.15, 0.65, 1.4);
        mound.receiveShadow = true;
        gg.add(mound);

        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.25, 0.28), graveStoneMat);
        slab.position.set(0, 1.1, 1.15);
        slab.rotation.z = (Math.random() - 0.5) * 0.24;
        slab.rotation.x = (Math.random() - 0.5) * 0.14;
        gg.add(slab);

        // 貼在墓碑上的鎮屍黃符
        if (Math.random() < 0.65) {
          const tal = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.72), talismanMat);
          tal.position.set(0, 1.35, 1.32);
          tal.rotation.z = 0.08;
          gg.add(tal);
        }

        if (withCoffin) {
          const coffin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 2.55), coffinWoodMat);
          coffin.position.set(1.9, 0.38, -0.4);
          coffin.rotation.y = 0.42;
          gg.add(coffin);
          const lid = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 2.55), coffinWoodMat);
          lid.position.set(2.55, 0.18, -0.1);
          lid.rotation.set(0.1, 0.78, -0.25);
          gg.add(lid);
        }

        scene.add(gg);
        obstacles.push({ x: gx, z: gz, r: 1.55, camH: 2.2 });
      }

      const gravePositions = [
        [-22, -194, true], [23, -196, false], [-36, -206, false], [37, -208, true],
        [-18, -214, false], [19, -216, true], [-32, -226, true], [34, -228, false],
        [-20, -238, false], [22, -238, false], [-42, -218, false], [44, -220, false],
        [-26, -246, true], [26, -246, false], [-38, -242, false], [38, -244, true],
        [-48, -194, false], [48, -196, false]
      ];
      gravePositions.forEach(([gx, gz, wc]) => buildGrave(gx, gz, wc));

      // 亂葬崗六處飄蕩幽綠鬼火柱燈
      [[-15, -190], [16, -192], [-25, -218], [26, -218], [-16, -244], [16, -244]].forEach(([fx, fz], idx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.6, 6), charredMat);
        const y = getHeightAt(fx, fz);
        post.position.set(fx, y + 1.8, fz);
        scene.add(post);
        const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), ghostLightMat);
        wisp.position.set(fx, y + 3.85, fz);
        scene.add(wisp);
        animatedProps.push({ mesh: wisp, type: 'floatSpin', baseY: y + 3.85 });
        if (idx % 2 === 0) {
          const gl = new THREE.PointLight(0x52eb8a, 1.55, 34);
          gl.position.set(fx, y + 4.4, fz);
          scene.add(gl);
          fireLights.push({ light: gl, base: 1.55, phase: idx * 2.1 });
        }
      });
    }
    buildVillageGateAndBurialGround();

    // ------------------------------------------------------------------------
    // 6b. 新地圖：黑風林山路（惡狼出沒）與黑風山頂（第三隻 Boss・血狼王）
    // ------------------------------------------------------------------------
    function buildMountainRoadAndWolfPeak() {
      const darkPineMat = new THREE.MeshStandardMaterial({ name: 'd:leaf', color: 0x16241f, roughness: 0.9 });
      const rockMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x2d2c33, roughness: 0.92 });
      const crimsonFlameMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xff3b3b });
      const trailStoneMat = new THREE.MeshStandardMaterial({ name: 'd:pave', color: 0x454042, roughness: 0.88 });

      // (1) 山路入口：黑風林石門柱與警示血焰火盆 (z = -252，拓寬至 23m 絕不卡人！)
      const gateY = getHeightAt(0, -252);
      [-11.5, 11.5].forEach((px, idx) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.5, 1.6), rockMat);
        col.position.set(px, gateY + 4.25, -252);
        col.rotation.z = idx === 0 ? 0.06 : -0.06;
        scene.add(col);

        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.55, 0.9, 8), charredMat);
        bowl.position.set(px, gateY + 8.7, -252);
        scene.add(bowl);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.35, 7), crimsonFlameMat);
        fl.position.set(px, gateY + 9.6, -252);
        scene.add(fl);
        animatedProps.push({ mesh: fl, type: 'flame', phase: idx * 1.9 });
        obstacles.push({ x: px, z: -252, r: 1.15, camH: 9.2 });
      });
      const gateLight = new THREE.PointLight(0xff4238, 1.8, 34);
      gateLight.position.set(0, gateY + 7.5, -252);
      scene.add(gateLight);
      fireLights.push({ light: gateLight, base: 1.8, phase: 2.4 });

      // (2) 蜿蜒上山石階古道 (z: -248 -> -352)
      for (let z = -250; z >= -352; z -= 3.2) {
        const cx = getMountainTrailCenterX(z);
        const y = getHeightAt(cx, z);
        const nextX = getMountainTrailCenterX(z - 3.2);
        const nextY = getHeightAt(nextX, z - 3.2);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 2.7), trailStoneMat);
        slab.position.set(cx, y + 0.08, z);
        slab.rotation.y = Math.atan2(nextX - cx, -3.2);
        slab.rotation.x = Math.atan2(nextY - y, 3.2) * 0.65;
        slab.receiveShadow = true;
        scene.add(slab);
      }

      // (3) 黑風林兩側古松、巨岩與血色路燈火炬（大幅拓寬山道、無障礙碰撞、零陰影負擔，上山絲滑流暢！）
      function addDarkPine(x, z, scale = 1.0) {
        const g = new THREE.Group();
        g.position.set(x, getHeightAt(x, z), z);
        const h = (6.2 + Math.random() * 4.2) * scale;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.48 * scale, h, 6), darkWoodMat);
        trunk.position.y = h / 2;
        g.add(trunk);
        for (let i = 0; i < 3; i++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry((2.9 - i * 0.52) * scale, 2.7 * scale, 6), darkPineMat);
          cone.position.y = h * 0.52 + i * 1.65 * scale;
          g.add(cone);
        }
        scene.add(g);
        obstacles.push({ x, z, r: 0.9 * scale, camH: h });
      }

      for (let z = -256; z >= -346; z -= 11.0) {
        const cx = getMountainTrailCenterX(z);
        [-1, 1].forEach((side) => {
          const offset = 20 + Math.random() * 14;
          addDarkPine(cx + side * offset, z + (Math.random() - 0.5) * 3, 0.9 + Math.random() * 0.4);
          if (Math.random() < 0.55) {
            const rx = cx + side * (18 + Math.random() * 8);
            const rz = z - 3.0;
            const rSize = 1.3 + Math.random() * 1.2;
            const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rSize, 0), rockMat);
            rock.position.set(rx, getHeightAt(rx, rz) + rSize * 0.45, rz);
            rock.rotation.set(Math.random(), Math.random(), Math.random());
            scene.add(rock);
            obstacles.push({ x: rx, z: rz, r: rSize * 0.92, camH: rSize * 1.5 });
          }
        });

        // 每隔 28m 一座山道血紅狼火柱照明（放置於路側 10.5m 絕不阻礙通行）
        if (Math.abs(z + 256) % 28 < 11.0) {
          const side = Math.floor(Math.abs(z) / 28) % 2 === 0 ? -1 : 1;
          const tx = cx + side * 10.5;
          const ty = getHeightAt(tx, z);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 4.4, 7), charredMat);
          post.position.set(tx, ty + 2.2, z);
          scene.add(post);
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 6), crimsonFlameMat);
          flame.position.set(tx, ty + 4.85, z);
          scene.add(flame);
          animatedProps.push({ mesh: flame, type: 'flame', phase: z * 0.1 });
          obstacles.push({ x: tx, z, r: 0.5, camH: 4.8 });
        }
      }

      // (4) 黑風山頂・血狼王野外決戰場 (center: 0, -380, y: 22.0)
      const peakG = new THREE.Group();
      const peakY = getHeightAt(WOLF_PEAK_CENTER.x, WOLF_PEAK_CENTER.z);
      peakG.position.set(WOLF_PEAK_CENTER.x, peakY, WOLF_PEAK_CENTER.z);

      const arenaFloor = new THREE.Mesh(
        new THREE.CylinderGeometry(30, 32, 0.35, 36),
        new THREE.MeshStandardMaterial({ color: 0x262229, roughness: 0.86, metalness: 0.1 })
      );
      arenaFloor.position.y = 0.08;
      arenaFloor.receiveShadow = true;
      peakG.add(arenaFloor);

      // 血霧妖氣圓陣雙環
      const bloodOuter = new THREE.Mesh(
        new THREE.RingGeometry(24.5, 25.6, 56),
        new THREE.MeshBasicMaterial({ color: 0xd92638, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      bloodOuter.rotation.x = -Math.PI / 2;
      bloodOuter.position.y = 0.28;
      peakG.add(bloodOuter);

      const bloodInner = new THREE.Mesh(
        new THREE.RingGeometry(10.5, 11.1, 48),
        new THREE.MeshBasicMaterial({ color: 0xff3d4d, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
      );
      bloodInner.rotation.x = -Math.PI / 2;
      bloodInner.position.y = 0.28;
      peakG.add(bloodInner);

      // 山頂周遭 8 座斷裂巨石妖火祭柱（留出正南入口與正北封印門通道）
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.cos(a) * 28.5;
        const pz = Math.sin(a) * 28.5;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 7.6 + (i % 2) * 2.2, 2.1), rockMat);
        pillar.position.set(px, 3.8, pz);
        pillar.rotation.y = -a;
        peakG.add(pillar);

        const brazier = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 7), crimsonFlameMat);
        brazier.position.set(px, 8.2 + (i % 2) * 2.2, pz);
        peakG.add(brazier);
        animatedProps.push({ mesh: brazier, type: 'flame', phase: i * 1.4 });
        obstacles.push({ x: WOLF_PEAK_CENTER.x + px, z: WOLF_PEAK_CENTER.z + pz, r: 1.48, camH: 9.8 });

        if (i % 2 === 0) {
          const pl = new THREE.PointLight(0xff3844, 1.75, 42);
          pl.position.set(px, 9.2, pz);
          peakG.add(pl);
          fireLights.push({ light: pl, base: 1.75, phase: i * 1.7 });
        }
      }

      // 山頂環繞黑風古松（預留正南、正北與正西「血狼神秘徑」入口通道！）
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        if (Math.abs(Math.sin(a) - 1) < 0.22 || Math.abs(Math.sin(a) + 1) < 0.22 || Math.cos(a) < -0.78) continue;
        addDarkPine(WOLF_PEAK_CENTER.x + Math.cos(a) * 38, WOLF_PEAK_CENTER.z + Math.sin(a) * 38, 1.25);
      }

      scene.add(peakG);

      // (5) 血狼王左側漫長幽深隱藏山道（血狼秘徑 x: -31 -> -164，全長約 133m）直通超大型【血狼神洞府】(center: -216, -380, 直徑 104m)！
      const caveRockMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x1e161d, roughness: 0.94, metalness: 0.08 });
      const caveInnerMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x170d14, roughness: 0.92, side: THREE.BackSide });
      const bloodCrystalMat = new THREE.MeshStandardMaterial({
        color: 0xc9182b,
        emissive: 0x8a0a1a,
        emissiveIntensity: 0.85,
        roughness: 0.22,
        metalness: 0.3
      });

      const caveY = 22.0;
      const secretPathG = new THREE.Group();

      // 左側入口標記：兩座高聳血焰巨石柱（讓玩家在血狼王山頂往左遠望漫長幽徑！）
      [-6.8, 6.8].forEach((dz, idx) => {
        const markCol = new THREE.Mesh(new THREE.BoxGeometry(1.65, 7.6, 1.65), caveRockMat);
        markCol.position.set(-33, caveY + 3.8, WOLF_PEAK_CENTER.z + dz);
        markCol.rotation.z = idx === 0 ? 0.07 : -0.07;
        secretPathG.add(markCol);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 6), crimsonFlameMat);
        flame.position.set(-33, caveY + 8.15, WOLF_PEAK_CENTER.z + dz);
        secretPathG.add(flame);
        animatedProps.push({ mesh: flame, type: 'flame', phase: idx * 2.3 + 0.5 });
        obstacles.push({ x: -33, z: WOLF_PEAK_CENTER.z + dz, r: 1.2, camH: 8.2 });
      });

      // 漫長蜿蜒血石峽谷秘徑 (x: -31 -> -164，約 133m，兩端平滑對齊 z = -380！)
      const pathLen = 133;
      const getSecretPathZ = (sx) => {
        const t = Math.max(0, Math.min(1, (-31 - sx) / pathLen));
        return WOLF_PEAK_CENTER.z + Math.sin(t * Math.PI * 2) * 7.2 * Math.sin(t * Math.PI);
      };

      for (let sx = -31; sx >= -164; sx -= 3.6) {
        const pz = getSecretPathZ(sx);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.28, 7.2), trailStoneMat);
        slab.position.set(sx, caveY + 0.08, pz);
        slab.receiveShadow = true;
        secretPathG.add(slab);

        // 峽谷兩側嶙峋血岩峭壁與發光血晶引路燈
        if (Math.abs(sx + 31) % 10.8 < 3.6) {
          [-1, 1].forEach((side) => {
            const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4 + (Math.abs(sx) % 3) * 0.85, 0), caveRockMat);
            boulder.position.set(sx, caveY + 3.2, pz + side * 11.4);
            boulder.scale.set(1.25, 1.65, 1.15);
            secretPathG.add(boulder);
            obstacles.push({ x: sx, z: pz + side * 11.4, r: 3.6, camH: 9.0 });

            const crys = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.85, 5), bloodCrystalMat);
            crys.position.set(sx + 0.9, caveY + 1.0, pz + side * 6.4);
            crys.rotation.z = -side * 0.22;
            secretPathG.add(crys);
            obstacles.push({ x: sx + 0.9, z: pz + side * 6.4, r: 0.65, camH: 2.0 });
          });
        }
      }

      // 秘徑途中兩座古老殘破【血狼古石牌門】，增添漫長古道氛圍！
      [-75, -124].forEach((gx, gIdx) => {
        const gz = getSecretPathZ(gx);
        const gateGrp = new THREE.Group();
        gateGrp.position.set(gx, caveY, gz);
        [-5.6, 5.6].forEach((sideZ, sIdx) => {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 9.2, 1.7), caveRockMat);
          pillar.position.set(0, 4.6, sideZ);
          gateGrp.add(pillar);
          const fl = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.45, 6), crimsonFlameMat);
          fl.position.set(0, 9.8, sideZ);
          gateGrp.add(fl);
          animatedProps.push({ mesh: fl, type: 'flame', phase: gIdx * 3.1 + sIdx * 1.4 });
          obstacles.push({ x: gx, z: gz + sideZ, r: 1.25, camH: 9.8 });
        });
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 13.8), caveRockMat);
        lintel.position.set(0, 9.3, 0);
        gateGrp.add(lintel);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), bloodCrystalMat);
        gem.position.set(0, 10.6, 0);
        gateGrp.add(gem);
        animatedProps.push({ mesh: gem, type: 'floatSpin', baseY: 10.6 });
        secretPathG.add(gateGrp);
      });
      scene.add(secretPathG);

      // 超大型【血狼神洞府】本體（半徑 52m / 直徑 104m / 穹頂高約 40m！正東側敞開宏偉洞口銜接秘徑！）
      const caveG = new THREE.Group();
      caveG.position.set(WOLF_GOD_CAVE_CENTER.x, caveY, WOLF_GOD_CAVE_CENTER.z);

      // 巨型血岩洞口石拱門（相對於洞府中心 x = +50.5，寬敞 31m 巨大洞口！）
      const caveArch = new THREE.Mesh(new THREE.TorusGeometry(15.5, 4.0, 8, 22, Math.PI), caveRockMat);
      caveArch.rotation.y = Math.PI / 2;
      caveArch.position.set(50.5, 0.4, 0);
      caveG.add(caveArch);

      // 洞口兩側銜接山岩巨壁，封實洞口與穹頂接縫
      [-1, 1].forEach((side) => {
        const flank = new THREE.Mesh(new THREE.DodecahedronGeometry(11.5, 0), caveRockMat);
        flank.position.set(48.5, 7.2, side * 21.5);
        flank.scale.set(0.95, 1.35, 1.1);
        caveG.add(flank);
        obstacles.push({ x: WOLF_GOD_CAVE_CENTER.x + 48.5, z: WOLF_GOD_CAVE_CENTER.z + side * 21.5, r: 9.2, camH: 22.0 });
      });

      const archSeal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.85, 0),
        bloodCrystalMat
      );
      archSeal.position.set(53.0, 17.6, 0);
      caveG.add(archSeal);
      animatedProps.push({ mesh: archSeal, type: 'floatSpin', baseY: 17.6 });

      // 洞府超寬闊玄黑血紋圓形戰場地坪 (r = 52m，面積為原本 4.3 倍！)
      const caveFloor = new THREE.Mesh(
        new THREE.CylinderGeometry(52.5, 55.0, 0.42, 48),
        new THREE.MeshStandardMaterial({ color: 0x181017, roughness: 0.85, metalness: 0.14 })
      );
      caveFloor.position.y = 0.08;
      caveFloor.receiveShadow = true;
      caveG.add(caveFloor);

      // 宏偉洞府穹頂巨岩罩（phi 涵蓋 1.14π -> 2.86π，精準在正東 +X 留出寬闊洞口供視野與出入！）
      const caveDome = new THREE.Mesh(
        new THREE.SphereGeometry(56.0, 24, 14, Math.PI * 1.14, Math.PI * 1.72, 0, Math.PI * 0.52),
        caveInnerMat
      );
      caveDome.scale.set(1, 0.72, 1);
      caveDome.position.y = -0.8;
      caveG.add(caveDome);
      const caveShellOuter = new THREE.Mesh(
        new THREE.SphereGeometry(58.5, 18, 12, Math.PI * 1.14, Math.PI * 1.72, 0, Math.PI * 0.5),
        caveRockMat
      );
      caveShellOuter.scale.set(1, 0.72, 1);
      caveShellOuter.position.y = -1.2;
      caveG.add(caveShellOuter);

      // 洞府地面三層巨型【血月妖神大陣】
      const godOuterRing = new THREE.Mesh(
        new THREE.RingGeometry(38.5, 40.8, 64),
        new THREE.MeshBasicMaterial({ color: 0xff1c34, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false })
      );
      godOuterRing.rotation.x = -Math.PI / 2;
      godOuterRing.position.y = 0.32;
      caveG.add(godOuterRing);

      const godMidRing = new THREE.Mesh(
        new THREE.RingGeometry(22.0, 23.2, 12),
        new THREE.MeshBasicMaterial({ color: 0xd91830, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
      );
      godMidRing.rotation.x = -Math.PI / 2;
      godMidRing.position.y = 0.33;
      caveG.add(godMidRing);

      const godInnerRing = new THREE.Mesh(
        new THREE.RingGeometry(10.5, 11.8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff4d5c, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false })
      );
      godInnerRing.rotation.x = -Math.PI / 2;
      godInnerRing.position.y = 0.34;
      caveG.add(godInnerRing);
      animatedProps.push({ mesh: godInnerRing, type: 'spinZ' });

      // 洞府外圍 10 座巍峨血晶巨筍與妖火祭盆 (r = 45.5m，正東入口完全暢通無阻！)
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * 0.24 + (i / 9) * Math.PI * 1.52;
        const cx = Math.cos(a) * 45.5;
        const cz = Math.sin(a) * 45.5;
        const crysH = 14.0 + (i % 3) * 4.2;
        const crys = new THREE.Mesh(new THREE.ConeGeometry(2.6, crysH, 6), bloodCrystalMat);
        crys.position.set(cx, crysH * 0.48, cz);
        crys.rotation.z = -Math.cos(a) * 0.14;
        caveG.add(crys);

        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.5, 6), crimsonFlameMat);
        fl.position.set(cx * 0.88, 2.8, cz * 0.88);
        caveG.add(fl);
        animatedProps.push({ mesh: fl, type: 'flame', phase: i * 1.4 });
        obstacles.push({ x: WOLF_GOD_CAVE_CENTER.x + cx, z: WOLF_GOD_CAVE_CENTER.z + cz, r: 2.55, camH: crysH });
      }

      const caveLight = new THREE.PointLight(0xff2b45, 3.2, 95);
      caveLight.position.set(0, 22.0, 0);
      caveG.add(caveLight);
      fireLights.push({ light: caveLight, base: 3.2, phase: 2.1 });

      const caveGateLight = new THREE.PointLight(0xff4258, 2.2, 58);
      caveGateLight.position.set(36, 12.0, 0);
      caveG.add(caveGateLight);
      fireLights.push({ light: caveGateLight, base: 2.2, phase: 4.3 });

      scene.add(caveG);
    }
    buildMountainRoadAndWolfPeak();

    // ------------------------------------------------------------------------
    // 6c. 下山抵達「邊境市集（千面鬼）」＆打穿地板後的「地下黑市地宮」
    // ------------------------------------------------------------------------
    function buildMarketAndUnderground() {
      const stallWoodMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x4b3322, roughness: 0.88 });
      const awningMats = [
        new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.78, side: THREE.DoubleSide }),
        new THREE.MeshStandardMaterial({ color: 0x9c6b26, roughness: 0.78, side: THREE.DoubleSide }),
        new THREE.MeshStandardMaterial({ color: 0x26545c, roughness: 0.78, side: THREE.DoubleSide })
      ];
      const lanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xffb347 });
      const marketFloorMat = new THREE.MeshStandardMaterial({ name: 'd:floor', color: 0x3b383c, roughness: 0.84, metalness: 0.08 });
      const ugStoneMat = new THREE.MeshStandardMaterial({ name: 'd:block', color: 0x1c1824, roughness: 0.9, metalness: 0.1 });
      const ugPurpleLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xc25eff });

      // (1) 黑風山頂北側下山出口標示燈柱與寬闊下山石階 (-412 -> -468)
      const topExitY = getHeightAt(0, -412);
      [-6.5, 6.5].forEach((ex, idx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 6.2, 8), vermilionMat);
        post.position.set(ex, topExitY + 3.1, -412);
        scene.add(post);
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), lanternMat);
        lan.position.set(ex, topExitY + 6.4, -412);
        scene.add(lan);
        obstacles.push({ x: ex, z: -412, r: 0.7 });
        if (idx === 0) {
          const el = new THREE.PointLight(0xffb347, 2.1, 36);
          el.position.set(0, topExitY + 6.8, -412);
          scene.add(el);
          fireLights.push({ light: el, base: 2.1, phase: 2.2 });
        }
      });

      for (let z = -414; z >= -468; z -= 3.2) {
        const y = getHeightAt(0, z);
        const nextY = getHeightAt(0, z - 3.2);
        const step = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.32, 2.8), stoneMat);
        step.position.set(0, y + 0.08, z);
        step.rotation.x = Math.atan2(nextY - y, 3.2) * 0.65;
        step.receiveShadow = true;
        scene.add(step);

        // 下山階梯兩側暖黃燈籠引路，清楚指引往「邊境市集」方向！
        if (Math.abs(z + 414) % 16 < 3.2) {
          [-6.4, 6.4].forEach((lx) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.8, 6), darkWoodMat);
            p.position.set(lx, y + 1.9, z);
            scene.add(p);
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), lanternMat);
            orb.position.set(lx, y + 4.0, z);
            scene.add(orb);
          });
        }
      }

      // (2) 邊境市集入口大牌樓 (z = -468, y = 4.0)
      const gateY = getHeightAt(0, -468);
      const gateG = new THREE.Group();
      gateG.position.set(0, gateY, -468);
      [-10, 10].forEach((gx, idx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 9.2, 10), vermilionMat);
        col.position.set(gx, 4.6, 0);
        col.castShadow = true;
        gateG.add(col);
        obstacles.push({ x: gx, z: -468, r: 0.9 });

        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 8), lanternMat);
        lan.position.set(gx + (idx === 0 ? 1.4 : -1.4), 7.6, 0.5);
        gateG.add(lan);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(23.5, 1.35, 1.35), darkWoodMat);
      beam.position.set(0, 8.9, 0);
      gateG.add(beam);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.55, 2.6), tileRoofMat);
      roof.position.set(0, 9.85, 0);
      gateG.add(roof);
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.6, 0.35), goldAccentMat);
      plaque.position.set(0, 8.6, 0.8);
      gateG.add(plaque);
      const gateLight = new THREE.PointLight(0xffaa44, 1.85, 42);
      gateLight.position.set(0, 8.5, 2);
      gateG.add(gateLight);
      fireLights.push({ light: gateLight, base: 1.85, phase: 1.1 });
      scene.add(gateG);

      // (3) 大型繁華邊境市集青石街區（寬 128m × 深 120m！含兩層酒樓客棧、民宅商鋪、小巷、牌樓、紅燈籠長街！）
      const mY = 4.0;
      const plasterMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0xc2b8a8, roughness: 0.88 });
      const darkPlasterMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0x8f8578, roughness: 0.9 });
      const warmWindowMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xffc766 });
      const redLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xff4538 });
      const shopBannerMat = new THREE.MeshStandardMaterial({ name: 'd:cloth', color: 0xa62626, roughness: 0.72, side: THREE.DoubleSide });
      const goldBannerMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xc9922c, roughness: 0.65, side: THREE.DoubleSide });

      // 宏闊市集青石地坪 (z: -468 .. -588, x: -64 .. +64)
      const plaza = new THREE.Mesh(new THREE.BoxGeometry(128, 0.28, 122), marketFloorMat);
      plaza.position.set(0, mY + 0.02, -528);
      plaza.receiveShadow = true;
      scene.add(plaza);

      // 主街青石大道紋理石板 (z: -472 .. -584)
      for (let z = -472; z >= -584; z -= 4.2) {
        const roadSlab = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.08, 3.4), stoneMat);
        roadSlab.position.set(0, mY + 0.16, z);
        roadSlab.receiveShadow = true;
        scene.add(roadSlab);
      }

      // 市集中央大圓石雕廣場（千面鬼決戰圈，半徑 16m）
      const marketRingOuter = new THREE.Mesh(
        new THREE.RingGeometry(15.2, 16.2, 56),
        new THREE.MeshBasicMaterial({ color: 0xe3b152, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
      );
      marketRingOuter.rotation.x = -Math.PI / 2;
      marketRingOuter.position.set(0, mY + 0.21, -528);
      scene.add(marketRingOuter);

      const marketRingInner = new THREE.Mesh(
        new THREE.RingGeometry(6.8, 7.3, 40),
        new THREE.MeshBasicMaterial({ color: 0xc25eff, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
      );
      marketRingInner.rotation.x = -Math.PI / 2;
      marketRingInner.position.set(0, mY + 0.21, -528);
      scene.add(marketRingInner);

      // 仙俠古風商鋪／酒樓／民宅建造器（支援一層民宅與兩層飛簷客棧酒樓！）
      function buildMarketHouse(hx, hz, rotY, opts = {}) {
        const w = opts.w || 11.5;
        const d = opts.d || 9.0;
        const twoStory = Boolean(opts.twoStory);
        const h1 = 4.6;
        const h2 = twoStory ? 4.2 : 0;

        const hg = new THREE.Group();
        hg.position.set(hx, mY, hz);
        hg.rotation.y = rotY;

        // 石造台基
        const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.55, d + 0.9), stoneMat);
        base.position.y = 0.27;
        base.receiveShadow = true;
        hg.add(base);

        // 一樓粉牆黛瓦與朱紅立柱
        const body1 = new THREE.Mesh(new THREE.BoxGeometry(w, h1, d), twoStory ? plasterMat : darkPlasterMat);
        body1.position.y = 0.55 + h1 / 2;
        body1.castShadow = true;
        body1.receiveShadow = true;
        hg.add(body1);

        // 四角朱紅木柱
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, h1 + h2 + 0.4, 8), vermilionMat);
          col.position.set(sx * (w / 2 + 0.05), 0.55 + (h1 + h2) / 2, sz * (d / 2 + 0.05));
          hg.add(col);
        });

        // 正門門框與暖光格窗
        const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.1, 0.24), darkWoodMat);
        door.position.set(0, 0.55 + 1.55, d / 2 + 0.05);
        hg.add(door);

        [-w * 0.3, w * 0.3].forEach((wx) => {
          const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.65, 0.18), darkWoodMat);
          winFrame.position.set(wx, 0.55 + 2.55, d / 2 + 0.05);
          hg.add(winFrame);
          const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.3), warmWindowMat);
          winGlow.position.set(wx, 0.55 + 2.55, d / 2 + 0.16);
          hg.add(winGlow);
        });

        // 一樓門簷與紅燈籠
        const eave1 = new THREE.Mesh(new THREE.BoxGeometry(w + 2.2, 0.32, d + 2.2), tileRoofMat);
        eave1.position.y = 0.55 + h1 + 0.12;
        eave1.castShadow = true;
        hg.add(eave1);

        [-w * 0.38, w * 0.38].forEach((lx) => {
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), redLanternMat);
          lan.position.set(lx, 0.55 + h1 - 0.55, d / 2 + 0.95);
          hg.add(lan);
        });

        // 懸掛古風商旗酒幡
        if (opts.banner) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), darkWoodMat);
          pole.rotation.x = Math.PI / 2;
          pole.position.set(w * 0.42, 0.55 + h1 - 0.3, d / 2 + 1.4);
          hg.add(pole);
          const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.3), opts.goldBanner ? goldBannerMat : shopBannerMat);
          flag.position.set(w * 0.42, 0.55 + h1 - 1.5, d / 2 + 2.4);
          flag.rotation.y = Math.PI / 2;
          hg.add(flag);
          animatedProps.push({ mesh: flag, type: 'banner', phase: hx * 0.2 + hz * 0.1 });
        }

        if (twoStory) {
          // 二樓木造樓閣、朱紅護欄迴廊與亮窗
          const body2 = new THREE.Mesh(new THREE.BoxGeometry(w - 1.4, h2, d - 1.4), plasterMat);
          body2.position.y = 0.55 + h1 + 0.25 + h2 / 2;
          body2.castShadow = true;
          hg.add(body2);

          const railFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.85, 0.16), vermilionMat);
          railFront.position.set(0, 0.55 + h1 + 0.72, d / 2 + 0.45);
          hg.add(railFront);

          [-w * 0.24, 0, w * 0.24].forEach((wx) => {
            const w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), warmWindowMat);
            w2.position.set(wx, 0.55 + h1 + 2.25, (d - 1.4) / 2 + 0.08);
            hg.add(w2);
          });

          // 二樓金色匾額
          const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 0.24), goldAccentMat);
          plaque.position.set(0, 0.55 + h1 + 0.85, d / 2 + 0.65);
          hg.add(plaque);
        }

        // 飛簷歇山屋頂
        const roofBaseY = 0.55 + h1 + (twoStory ? h2 + 0.3 : 0.18);
        const roofCone = new THREE.Mesh(
          new THREE.ConeGeometry(Math.max(w, d) * (twoStory ? 0.74 : 0.78), twoStory ? 3.8 : 3.2, 4),
          tileRoofMat
        );
        roofCone.rotation.y = Math.PI / 4;
        roofCone.position.y = roofBaseY + (twoStory ? 1.85 : 1.55);
        roofCone.scale.set(w / Math.max(w, d) * 1.06, 1, d / Math.max(w, d) * 1.06);
        roofCone.castShadow = true;
        hg.add(roofCone);

        const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.34, 0.42), goldAccentMat);
        ridge.position.y = roofBaseY + (twoStory ? 3.65 : 3.1);
        hg.add(ridge);

        scene.add(hg);

        // 精準建築碰撞盒（依朝向旋轉寬深）
        const rotated90 = Math.abs(Math.sin(rotY)) > 0.7;
        const halfX = (rotated90 ? d : w) / 2 + 0.7;
        const halfZ = (rotated90 ? w : d) / 2 + 0.7;
        boxWalls.push({
          minX: hx - halfX,
          maxX: hx + halfX,
          minZ: hz - halfZ,
          maxZ: hz + halfZ,
          minY: mY - 1.0,
          maxY: mY + (twoStory ? 13.8 : 9.4)
        });
      }

      // 沿東西兩側街廓建造 12 棟古風建築（6 座兩層大酒樓／當鋪／藥堂 + 6 棟一層商鋪民宅！）
      const houseConfigs = [
        // 西側街廓（面向東）
        [-44, -482, Math.PI / 2, { w: 14, d: 10.5, twoStory: true, banner: true, goldBanner: true }],
        [-45, -500, Math.PI / 2, { w: 12, d: 9.5, twoStory: false, banner: true }],
        [-46, -520, Math.PI / 2, { w: 15, d: 11, twoStory: true, banner: true }],
        [-46, -542, Math.PI / 2, { w: 12.5, d: 9.5, twoStory: false, banner: true, goldBanner: true }],
        [-45, -562, Math.PI / 2, { w: 14, d: 10.5, twoStory: true, banner: true }],
        [-44, -579, Math.PI / 2, { w: 11.5, d: 9.0, twoStory: false }],
        // 東側街廓（面向西）
        [44, -482, -Math.PI / 2, { w: 14, d: 10.5, twoStory: true, banner: true }],
        [45, -500, -Math.PI / 2, { w: 12, d: 9.5, twoStory: false, banner: true, goldBanner: true }],
        [46, -520, -Math.PI / 2, { w: 15, d: 11, twoStory: true, banner: true, goldBanner: true }],
        [46, -542, -Math.PI / 2, { w: 12.5, d: 9.5, twoStory: false, banner: true }],
        [45, -562, -Math.PI / 2, { w: 14, d: 10.5, twoStory: true, banner: true }],
        [44, -579, -Math.PI / 2, { w: 11.5, d: 9.0, twoStory: false }],
        // 南北轉角四棟角樓民宅（圍塑出完整繁華古城氛圍）
        [-24, -472, 0, { w: 11, d: 8.2, twoStory: false, banner: true }],
        [24, -472, 0, { w: 11, d: 8.2, twoStory: false, banner: true }]
      ];
      houseConfigs.forEach(([hx, hz, ry, opts]) => buildMarketHouse(hx, hz, ry, opts));

      // 橫跨市集大街的 4 道高懸紅燈籠長串（極具仙俠夜市氛圍！）
      [-484, -508, -548, -572].forEach((lz, rowIdx) => {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 72, 6), charredMat);
        cord.rotation.z = Math.PI / 2;
        cord.position.set(0, mY + 8.6, lz);
        scene.add(cord);

        for (let lx = -30; lx <= 30; lx += 7.5) {
          const drop = Math.sin(((lx + 30) / 60) * Math.PI) * 1.1;
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), (Math.round(lx) + rowIdx) % 2 === 0 ? redLanternMat : lanternMat);
          lan.position.set(lx, mY + 8.1 - drop, lz);
          scene.add(lan);
        }
      });

      function buildStall(sx, sz, rotY, colorIdx) {
        const sg = new THREE.Group();
        sg.position.set(sx, mY, sz);
        sg.rotation.y = rotY;
        const counter = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.15, 2.2), stallWoodMat);
        counter.position.set(0, 0.58, 0);
        counter.castShadow = true;
        counter.receiveShadow = true;
        sg.add(counter);

        [[-2.6, -0.9], [2.6, -0.9], [-2.6, 0.9], [2.6, 0.9]].forEach(([px, pz]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.5, 6), stallWoodMat);
          post.position.set(px, 1.75, pz);
          sg.add(post);
        });
        const awning = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 3.4), awningMats[colorIdx % awningMats.length]);
        awning.position.set(0, 3.52, 0.1);
        awning.rotation.x = 0.16;
        awning.castShadow = true;
        sg.add(awning);

        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), lanternMat);
        lan.position.set(2.5, 2.9, 1.18);
        sg.add(lan);

        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 0.95), stallWoodMat);
        crate.position.set(-1.6, 1.55, 0);
        sg.add(crate);
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.72, 8), stoneMat);
        jar.position.set(1.2, 1.5, 0);
        sg.add(jar);

        scene.add(sg);
        obstacles.push({ x: sx, z: sz, r: 2.65 });
      }

      // 14 座沿街排列的熱鬧市集攤位（中央廣場保留寬敞戰鬥空間！）
      const stallConfigs = [
        [-22, -486, Math.PI * 0.5, 0], [22, -486, -Math.PI * 0.5, 1],
        [-24, -498, Math.PI * 0.5, 2], [24, -498, -Math.PI * 0.5, 0],
        [-26, -512, Math.PI * 0.5, 1], [26, -512, -Math.PI * 0.5, 2],
        [-28, -528, Math.PI * 0.5, 0], [28, -528, -Math.PI * 0.5, 1],
        [-26, -544, Math.PI * 0.5, 2], [26, -544, -Math.PI * 0.5, 0],
        [-24, -558, Math.PI * 0.5, 1], [24, -558, -Math.PI * 0.5, 2],
        [-22, -572, Math.PI * 0.5, 0], [22, -572, -Math.PI * 0.5, 1]
      ];
      stallConfigs.forEach(([sx, sz, ry, ci]) => buildStall(sx, sz, ry, ci));

      // 4 輛停在巷口的木輪運貨商車
      [[-34, -492, 0.25], [34, -506, -0.35], [-34, -550, -0.2], [34, -566, 0.3]].forEach(([cx, cz, ry]) => {
        const cg = new THREE.Group();
        cg.position.set(cx, mY, cz);
        cg.rotation.y = ry;
        const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 3.8), stallWoodMat);
        bed.position.y = 0.95;
        bed.castShadow = true;
        cg.add(bed);
        [-1.15, 1.15].forEach((wx) => {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 12), darkWoodMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.62, 0);
          cg.add(wheel);
        });
        const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 2.2), awningMats[1]);
        cargo.position.set(0, 1.65, -0.2);
        cg.add(cargo);
        scene.add(cg);
        obstacles.push({ x: cx, z: cz, r: 2.0 });
      });

      // 三處暖光市集燈火照明整座古城街區
      [-492, -528, -564].forEach((lz, i) => {
        const ml = new THREE.PointLight(0xffb45c, 1.9, 68);
        ml.position.set(0, mY + 13, lz);
        scene.add(ml);
        fireLights.push({ light: ml, base: 1.9, phase: 2.1 + i * 1.4 });
      });

      // (3c) 邊境市集專屬【天寶道商・渡劫護盾商鋪】(x = 22, z = -496)：玩家可在此購買最多 9 道渡劫護盾！
      const shieldShopG = new THREE.Group();
      shieldShopG.position.set(22, mY, -496);
      const shopBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 5.2), stoneMat);
      shopBase.position.y = 0.22;
      shieldShopG.add(shopBase);
      const shopCounter = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.35, 1.6), darkWoodMat);
      shopCounter.position.set(0, 0.9, 1.2);
      shieldShopG.add(shopCounter);
      [-3.1, 3.1].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.6, 8), vermilionMat);
        post.position.set(px, 2.5, 1.8);
        shieldShopG.add(post);
      });
      const shopCanopy = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.55, 5.6), tileRoofMat);
      shopCanopy.position.set(0, 4.9, 0.2);
      shieldShopG.add(shopCanopy);
      // 招牌懸浮金青「渡劫護盾法球」標誌
      const shieldDisplay = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.92, 1),
        new THREE.MeshBasicMaterial({ color: 0x6bffea, wireframe: true })
      );
      shieldDisplay.position.set(0, 2.8, 1.2);
      shieldShopG.add(shieldDisplay);
      animatedProps.push({ mesh: shieldDisplay, type: 'floatSpin', baseY: mY + 2.8 });
      const shieldRing = new THREE.Mesh(
        new THREE.RingGeometry(4.2, 4.8, 28),
        new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      shieldRing.rotation.x = -Math.PI / 2;
      shieldRing.position.set(0, 0.16, 2.2);
      shieldShopG.add(shieldRing);
      // 商販人物簡雕
      const npcBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.35, 10), vermilionMat);
      npcBody.position.set(0, 1.25, -0.2);
      shieldShopG.add(npcBody);
      const npcHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshStandardMaterial({ color: 0xeed0b2, roughness: 0.7 }));
      npcHead.position.set(0, 2.18, -0.2);
      shieldShopG.add(npcHead);
      const npcHat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.25, 12), goldAccentMat);
      npcHat.position.set(0, 2.42, -0.2);
      shieldShopG.add(npcHat);
      scene.add(shieldShopG);
      obstacles.push({ x: 22, z: -496, r: 2.2 });

      // (4) 市集最北端可被一擊打穿的「地下黑市地板封印」 (z = -588..-604)
      const marketFloorIntactGroup = new THREE.Group();
      const intactSlab = new THREE.Mesh(new THREE.BoxGeometry(22, 0.65, 22), stoneMat);
      intactSlab.position.set(0, mY - 0.15, -596);
      intactSlab.receiveShadow = true;
      marketFloorIntactGroup.add(intactSlab);

      const sealRing = new THREE.Mesh(
        new THREE.RingGeometry(4.5, 5.6, 32),
        new THREE.MeshBasicMaterial({ color: 0xb84dff, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
      );
      sealRing.rotation.x = -Math.PI / 2;
      sealRing.position.set(0, mY + 0.22, -588);
      marketFloorIntactGroup.add(sealRing);

      // 尚未打穿地板時，以封閉高牆擋住通往地下黑市的通道
      const intactBackWall = new THREE.Mesh(new THREE.BoxGeometry(20, 9.2, 1.5), hallWallMat);
      intactBackWall.position.set(0, mY + 4.6, -589);
      marketFloorIntactGroup.add(intactBackWall);
      scene.add(marketFloorIntactGroup);

      // 市集北側兩翼永久城牆（引導玩家從中央打穿的地板破口走下地底）
      [-1, 1].forEach((side) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(52, 9.6, 2.0), hallWallMat);
        w.position.set(side * 36, mY + 4.8, -589);
        scene.add(w);
        boxWalls.push({
          minX: side === -1 ? -64 : 10.0,
          maxX: side === -1 ? -10.0 : 64,
          minZ: -591,
          maxZ: -587,
          minY: mY - 1.0,
          maxY: mY + 10.5
        });
      });

      // 中央可擊穿碰撞牆（打穿地板後關閉！）
      boxWalls.push({
        minX: -10.2,
        maxX: 10.2,
        minZ: -591,
        maxZ: -587,
        minY: mY - 1.0,
        maxY: mY + 10.5,
        tag: 'market_floor_breach',
        active: true
      });

      // 打穿地板後顯示的碎裂坑洞、引路紫紅鬼火與下沉地底石梯！
      const marketFloorBrokenGroup = new THREE.Group();
      marketFloorBrokenGroup.visible = false;
      [[-9.2, -588], [9.2, -588], [-8.0, -594], [8.0, -594], [-7.2, -601], [7.2, -601]].forEach(([rx, rz], i) => {
        const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 + (i % 2) * 0.4, 0), stoneMat);
        chunk.position.set(rx, getHeightAt(rx, rz) + 0.6, rz);
        chunk.rotation.set(i, i * 0.8, 0.3);
        marketFloorBrokenGroup.add(chunk);
      });
      const breachGlow = new THREE.PointLight(0xc25eff, 2.5, 40);
      breachGlow.position.set(0, mY + 2.8, -590);
      marketFloorBrokenGroup.add(breachGlow);
      fireLights.push({ light: breachGlow, base: 2.5, phase: 4.8 });
      scene.add(marketFloorBrokenGroup);

      scene.userData.marketFloorIntactGroup = marketFloorIntactGroup;
      scene.userData.marketFloorBrokenGroup = marketFloorBrokenGroup;

      // (5) 下沉石階秘道 (-588 -> -626, y: 4.0 -> -14.0)
      for (let z = -589; z >= -626; z -= 2.4) {
        const y = getHeightAt(0, z);
        const step = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.45, 2.6), ugStoneMat);
        step.position.set(0, y - 0.15, z);
        step.receiveShadow = true;
        scene.add(step);
      }

      // (6) 地板底下的「地下黑市地宮」（外廳小怪區 z: -626..-690 ｜ 百毒門內殿毒寡婦戰場 z: -720..-820）
      const ugY = -14.0;
      const ugFloor = new THREE.Mesh(new THREE.BoxGeometry(108, 0.6, 204), ugStoneMat);
      ugFloor.position.set(0, ugY - 0.25, -724);
      ugFloor.receiveShadow = true;
      scene.add(ugFloor);

      // 地下地宮頂蓋岩層（涵蓋外廳與內殿至 z=-818，絕不遮擋登天石階！）
      const ugCeiling = new THREE.Mesh(
        new THREE.BoxGeometry(112, 1.5, 192),
        new THREE.MeshStandardMaterial({ color: 0x110e18, roughness: 0.96 })
      );
      ugCeiling.position.set(0, ugY + 18.2, -722);
      scene.add(ugCeiling);
      camBoxes.push({ minX: -56, maxX: 56, minY: ugY + 17.0, maxY: ugY + 19.8, minZ: -819, maxZ: -624 });

      // 地下左右與北側岩壁
      [-1, 1].forEach((side) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(3.0, 19.0, 206), ugStoneMat);
        wall.position.set(side * 52, ugY + 9.5, -724);
        scene.add(wall);
        boxWalls.push({
          minX: side === -1 ? -56 : 50,
          maxX: side === -1 ? -50 : 56,
          minZ: -824,
          maxZ: -618,
          minY: ugY - 1.0,
          maxY: ugY + 20.0
        });
      });

      // 地宮內 18 根宏偉盤龍玄石柱 + 紫紅／幽翠幽燈
      for (let i = 0; i < 9; i++) {
        const pz = -636 - i * 21;
        [-22, 22].forEach((px, sIdx) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 18.2, 10), ugStoneMat);
          col.position.set(px, ugY + 9.1, pz);
          col.castShadow = true;
          scene.add(col);
          obstacles.push({ x: px, z: pz, r: 1.55 });

          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), ugPurpleLanternMat);
          orb.position.set(px + (sIdx === 0 ? 1.8 : -1.8), ugY + 4.8, pz);
          scene.add(orb);
          animatedProps.push({ mesh: orb, type: 'floatSpin', baseY: ugY + 4.8 });

          if (i % 3 === 0 && sIdx === 0) {
            const pl = new THREE.PointLight(i >= 5 ? 0x35ff8a : 0xb84dff, 2.2, 56);
            pl.position.set(0, ugY + 8.5, pz);
            scene.add(pl);
            fireLights.push({ light: pl, base: 2.2, phase: i * 1.6 });
          }
        });
      }

      // 外廳中央黑毒法陣印記 (z = -658)
      const ugSigil = new THREE.Mesh(
        new THREE.RingGeometry(11.5, 12.6, 48),
        new THREE.MeshBasicMaterial({ color: 0xa84dff, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
      );
      ugSigil.rotation.x = -Math.PI / 2;
      ugSigil.position.set(0, ugY + 0.12, -658);
      scene.add(ugSigil);

      // 外廳與內殿分界「百毒門玄玉界門」(z = -716)：通過此門即進入無小怪干擾的毒寡婦專屬 Boss 戰場！
      const sanctumGateMat = new THREE.MeshBasicMaterial({ color: 0x2cff82, transparent: true, opacity: 0.55 });
      [-11, 11].forEach((gx) => {
        const gp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 12.5, 2.2), ugStoneMat);
        gp.position.set(gx, ugY + 6.25, -716);
        scene.add(gp);
        obstacles.push({ x: gx, z: -716, r: 1.5 });
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 10.5, 2.35), sanctumGateMat);
        strip.position.set(gx, ugY + 6.2, -716);
        scene.add(strip);
      });
      const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(25, 1.8, 2.4), ugStoneMat);
      gateBeam.position.set(0, ugY + 12.6, -716);
      scene.add(gateBeam);

      // 內殿深處【百毒門煉毒壇】祭陣（毒寡婦區域守關專屬戰場：z = -772，與小怪相距近百米，完全不受干擾！）
      const poisonAltarMat = new THREE.MeshBasicMaterial({ color: 0x26ff7a, transparent: true, opacity: 0.38, side: THREE.DoubleSide });
      const poisonRingOuter = new THREE.Mesh(new THREE.RingGeometry(14.5, 15.8, 48), poisonAltarMat);
      poisonRingOuter.rotation.x = -Math.PI / 2;
      poisonRingOuter.position.set(0, ugY + 0.14, -772);
      scene.add(poisonRingOuter);

      const poisonRingInner = new THREE.Mesh(
        new THREE.RingGeometry(5.6, 6.4, 6),
        new THREE.MeshBasicMaterial({ color: 0xb84dff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      );
      poisonRingInner.rotation.x = -Math.PI / 2;
      poisonRingInner.position.set(0, ugY + 0.16, -772);
      scene.add(poisonRingInner);

      // 四座百毒門青銅煉毒香爐（擺設於內殿祭壇四隅）
      const censerMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0x1e2c26, metalness: 0.65, roughness: 0.38 });
      const censerGlowMat = new THREE.MeshBasicMaterial({ color: 0x32ff84, transparent: true, opacity: 0.78 });
      [
        [-16, -756],
        [16, -756],
        [-16, -788],
        [16, -788]
      ].forEach(([cx, cz], idx) => {
        const censer = new THREE.Group();
        censer.position.set(cx, ugY, cz);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 1.3, 8), censerMat);
        ped.position.y = 0.65;
        censer.add(ped);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.58, 0.9, 10), censerMat);
        bowl.position.y = 1.65;
        censer.add(bowl);
        const ember = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), censerGlowMat);
        ember.scale.set(1.2, 0.55, 1.2);
        ember.position.y = 2.15;
        censer.add(ember);
        animatedProps.push({ mesh: ember, type: 'floatSpin', baseY: 2.15 + (idx % 2) * 0.08 });
        scene.add(censer);
        obstacles.push({ x: cx, z: cz, r: 1.0 });
      });

      // (7) 百毒門內殿北側可打穿的「地宮天花板封印」 (z = -818)：擊敗毒寡婦後一擊轟穿直通第二座山！
      const ugCeilingIntactGroup = new THREE.Group();
      const sealWall = new THREE.Mesh(new THREE.BoxGeometry(106, 19.2, 4.0), ugStoneMat);
      sealWall.position.set(0, ugY + 9.6, -821);
      ugCeilingIntactGroup.add(sealWall);
      const crackSign = new THREE.Mesh(
        new THREE.RingGeometry(4.2, 5.2, 6),
        new THREE.MeshBasicMaterial({ color: 0x38ff8c, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
      );
      crackSign.position.set(0, ugY + 7.5, -818.6);
      ugCeilingIntactGroup.add(crackSign);
      scene.add(ugCeilingIntactGroup);
      scene.userData.ugCeilingIntactGroup = ugCeilingIntactGroup;
      boxWalls.push({ tag: 'ug_ceiling_breach', active: true, minX: -14.2, maxX: 14.2, minZ: -824, maxZ: -818, minY: ugY - 1.0, maxY: ugY + 20.0 });
      boxWalls.push({ minX: -54, maxX: -13.8, minZ: -823.5, maxZ: -818.5, minY: ugY - 1.0, maxY: ugY + 20.0 });
      boxWalls.push({ minX: 13.8, maxX: 54, minZ: -823.5, maxZ: -818.5, minY: ugY - 1.0, maxY: ugY + 20.0 });

      const ugCeilingBrokenGroup = new THREE.Group();
      ugCeilingBrokenGroup.visible = false;
      // 破開天花板後的左右殘牆與漫天陽光石梯
      [-1, 1].forEach((side) => {
        const stub = new THREE.Mesh(new THREE.BoxGeometry(39, 19.0, 3.6), ugStoneMat);
        stub.position.set(side * 33.5, ugY + 9.5, -821);
        ugCeilingBrokenGroup.add(stub);
      });
      for (let i = 0; i < 10; i++) {
        const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (i % 3) * 0.45, 0), ugStoneMat);
        const rx = (i % 2 === 0 ? -1 : 1) * (10.5 + (i % 4) * 2.2);
        const rz = -817 - (i % 3) * 2.5;
        r.position.set(rx, ugY + 0.7, rz);
        ugCeilingBrokenGroup.add(r);
      }
      const ascentBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 9.5, 24, 18, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe49c, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
      );
      ascentBeam.position.set(0, ugY + 12, -824);
      ugCeilingBrokenGroup.add(ascentBeam);
      scene.add(ugCeilingBrokenGroup);
      scene.userData.ugCeilingBrokenGroup = ugCeilingBrokenGroup;

      // 登天出洞石階 (z: -820 -> -866, y: -14 -> +8)
      const ascentStairsG = new THREE.Group();
      for (let sz = -822; sz >= -866; sz -= 3.0) {
        const y = getHeightAt(0, sz);
        const step = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.7, 3.2), stoneMat);
        step.position.set(0, y - 0.1, sz);
        step.receiveShadow = true;
        ascentStairsG.add(step);
        if (Math.abs(sz) % 9 < 3) {
          [-8.6, 8.6].forEach((lx) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.2, 6), darkWoodMat);
            p.position.set(lx, y + 1.6, sz);
            ascentStairsG.add(p);
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), lanternMat);
            orb.position.set(lx, y + 3.4, sz);
            ascentStairsG.add(orb);
          });
        }
      }
      scene.add(ascentStairsG);
    }
    buildMarketAndUnderground();

    // ------------------------------------------------------------------------
    // 6d. 第二座山【青雲古鐘峰】＆【第二章：煙雨江湖・青雲水鄉】（運河古城、大河碼頭、沉船廢墟、水下龍宮、漕幫總舵）
    // ------------------------------------------------------------------------
    function buildChapter2WaterTown() {
      const whitePlasterMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0xd9dfd9, roughness: 0.86 });
      const slateTileMat = new THREE.MeshStandardMaterial({ name: 'd:roof', color: 0x1e2c38, roughness: 0.64, metalness: 0.16 });
      const dockWoodMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x4b3525, roughness: 0.88 });
      const bronzeBellMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0x3b5c4f, metalness: 0.72, roughness: 0.32 });
      const jadePalaceMat = new THREE.MeshStandardMaterial({ name: 'd:plaster',
        color: 0x36c7a8,
        emissive: 0x126658,
        emissiveIntensity: 0.65,
        metalness: 0.35,
        roughness: 0.28
      });
      const tealLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0x6bffdb });
      const warmLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xffc864 });

      // (1) 第二座山上山盤道 (z: -866 .. -968, y: 8 -> 26m；獨立加入場景以便精細距離剔除！)
      for (let z = -868; z >= -966; z -= 3.6) {
        const cx = getBellTrailCenterX(z);
        const y = getHeightAt(cx, z);
        const nextCx = getBellTrailCenterX(z - 3.6);
        const step = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.5, 4.0), stoneMat);
        step.position.set(cx, y + 0.05, z);
        step.rotation.y = Math.atan2(nextCx - cx, -3.6);
        step.receiveShadow = true;
        scene.add(step);
        if (Math.abs(z) % 14 < 4) {
          [-7.5, 7.5].forEach((side) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 3.8, 6), vermilionMat);
            p.position.set(cx + side, y + 1.9, z);
            scene.add(p);
            const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), warmLanternMat);
            lamp.position.set(cx + side, y + 3.9, z);
            scene.add(lamp);
          });
        }
      }

      // (2) 山頂【青雲古鐘亭】＆宏偉青銅古鐘 (z = -990, y = 26.0m)
      const bellY = getHeightAt(BELL_PEAK_CENTER.x, BELL_PEAK_CENTER.z);
      const bellPavilion = new THREE.Group();
      bellPavilion.position.set(BELL_PEAK_CENTER.x, bellY, BELL_PEAK_CENTER.z);

      const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 9.4, 1.2, 8), stoneMat);
      bellBase.position.y = 0.6;
      bellBase.receiveShadow = true;
      bellPavilion.add(bellBase);

      [
        [-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]
      ].forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.54, 10.5, 10), vermilionMat);
        col.position.set(px, 6.2, pz);
        bellPavilion.add(col);
        obstacles.push({ x: BELL_PEAK_CENTER.x + px, z: BELL_PEAK_CENTER.z + pz, r: 0.72, camH: 11.5 });
      });

      const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 4.8, 8), slateTileMat);
      pavRoof.rotation.y = Math.PI / 8;
      pavRoof.position.y = 13.4;
      bellPavilion.add(pavRoof);
      const pavFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), goldAccentMat);
      pavFinial.position.y = 16.0;
      bellPavilion.add(pavFinial);

      // 懸掛正中央的巨大「青雲青銅古鐘」
      const bellHang = new THREE.Group();
      bellHang.position.set(0, 10.2, 0);
      const bellChain = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8), goldAccentMat);
      bellChain.position.y = -1.1;
      bellHang.add(bellChain);
      const bellCrown = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), bronzeBellMat);
      bellCrown.position.y = -2.6;
      bellHang.add(bellCrown);
      const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.55, 3.8, 18), bronzeBellMat);
      bellBody.position.y = -4.5;
      bellHang.add(bellBody);
      const bellRim = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.22, 10, 24), goldAccentMat);
      bellRim.rotation.x = Math.PI / 2;
      bellRim.position.y = -6.35;
      bellHang.add(bellRim);

      // 鐘身發光上古青金篆紋環（被敲響時綻放耀眼音波神芒！）
      const bellRuneMat = new THREE.MeshBasicMaterial({
        color: 0xffe480,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const bellRuneBand = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.38, 1.05, 18, 1, true), bellRuneMat);
      bellRuneBand.position.y = -4.6;
      bellHang.add(bellRuneBand);

      scene.userData.bellHang = bellHang;
      scene.userData.bellRuneMat = bellRuneMat;
      bellPavilion.add(bellHang);
      obstacles.push({ x: BELL_PEAK_CENTER.x, z: BELL_PEAK_CENTER.z, r: 1.8 });

      const bellLight = new THREE.PointLight(0xffd266, 2.4, 48);
      bellLight.position.set(0, 7.5, 0);
      bellPavilion.add(bellLight);
      fireLights.push({ light: bellLight, base: 2.4, phase: 1.1 });

      scene.add(bellPavilion);

      // 下山煙雨石階 (z: -1012 .. -1072, y: 26m -> 2m)
      for (let z = -1014; z >= -1070; z -= 3.5) {
        const y = getHeightAt(0, z);
        const step = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.5, 3.8), stoneMat);
        step.position.set(0, y + 0.04, z);
        step.receiveShadow = true;
        scene.add(step);
      }

      // (3) 第二章：煙雨江湖・青雲水鄉（z: -1072 .. -1258, y = 2.0m）
      const wtY = 2.0;
      const waterTownG = new THREE.Group();

      // 碧波浩瀚大河水面（覆蓋運河古城與大河兩岸，水面 y = 0.85m）
      const riverMat = new THREE.MeshStandardMaterial({
        color: 0x134857,
        emissive: 0x072630,
        emissiveIntensity: 0.45,
        roughness: 0.16,
        metalness: 0.35,
        transparent: true,
        opacity: 0.86
      });
      const riverPlane = new THREE.Mesh(new THREE.PlaneGeometry(252, 210), riverMat);
      riverPlane.rotation.x = -Math.PI / 2;
      riverPlane.position.set(0, wtY - 0.15, -1168);
      waterTownG.add(riverPlane);

      // 中央寬闊「青雲運河大石橋與木棧大碼頭」（玩家可行走的主河岸區域，x: -36..36, z: -1072..-1166）
      const canalDeck = new THREE.Mesh(new THREE.BoxGeometry(74, 0.7, 94), stoneMat);
      canalDeck.position.set(0, wtY - 0.25, -1119);
      canalDeck.receiveShadow = true;
      waterTownG.add(canalDeck);

      // 碼頭木棧道延伸與防撞木樁
      [-1, 1].forEach((side) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(10, 0.55, 86), dockWoodMat);
        pier.position.set(side * 41, wtY - 0.12, -1119);
        pier.receiveShadow = true;
        waterTownG.add(pier);
        for (let pz = -1080; pz >= -1158; pz -= 12) {
          if (side === 1 && pz <= -1112 && pz >= -1132) continue;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 3.6, 8), dockWoodMat);
          post.position.set(side * 45.2, wtY + 0.6, pz);
          waterTownG.add(post);
          const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), tealLanternMat);
          lmp.position.set(side * 45.2, wtY + 2.55, pz);
          waterTownG.add(lmp);
        }
      });

      // 青雲水鄉「煙雨牌坊」（入口地標 z = -1076）
      const archG = new THREE.Group();
      archG.position.set(0, wtY, -1076);
      [-11, -5.5, 5.5, 11].forEach((ax, idx) => {
        const h = idx === 1 || idx === 2 ? 12.2 : 9.4;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, h, 8), whitePlasterMat);
        p.position.set(ax, h / 2, 0);
        archG.add(p);
        obstacles.push({ x: ax, z: -1076, r: 0.85 });
      });
      const archBeam = new THREE.Mesh(new THREE.BoxGeometry(24, 1.3, 1.8), slateTileMat);
      archBeam.position.set(0, 10.6, 0);
      archG.add(archBeam);
      const archRoof = new THREE.Mesh(new THREE.BoxGeometry(26, 0.8, 3.2), slateTileMat);
      archRoof.position.set(0, 12.2, 0);
      archG.add(archRoof);
      waterTownG.add(archG);

      // 江南白牆黛瓦世家大宅＆青雲茶樓（分佈運河東西兩側，營造煙雨古城格局）
      function addJiangnanHouse(hx, hz, w, d, h, rotY = 0) {
        const hg = new THREE.Group();
        hg.position.set(hx, wtY, hz);
        hg.rotation.y = rotY;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), whitePlasterMat);
        body.position.y = h / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        hg.add(body);
        const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 0.65, d + 1.8), slateTileMat);
        eaves.position.y = h + 0.25;
        hg.add(eaves);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 3.4, 4), slateTileMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = h + 2.1;
        hg.add(roof);
        const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 0.35), dockWoodMat);
        door.position.set(0, 1.6, d / 2 + 0.08);
        hg.add(door);
        [-w * 0.3, w * 0.3].forEach((lx) => {
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), warmLanternMat);
          lantern.position.set(lx, h - 1.1, d / 2 + 0.85);
          hg.add(lantern);
        });
        waterTownG.add(hg);
        const rot90 = Math.abs(Math.sin(rotY)) > 0.7;
        const halfX = (rot90 ? d : w) / 2 + 0.55;
        const halfZ = (rot90 ? w : d) / 2 + 0.55;
        boxWalls.push({
          minX: hx - halfX,
          maxX: hx + halfX,
          minZ: hz - halfZ,
          maxZ: hz + halfZ,
          minY: wtY - 1.0,
          maxY: wtY + h + 4.0
        });
      }
      addJiangnanHouse(-30, -1094, 12, 10, 7.6, Math.PI / 2);
      addJiangnanHouse(30, -1094, 12, 10, 7.6, -Math.PI / 2);
      addJiangnanHouse(-30, -1126, 13, 10, 8.8, Math.PI / 2);
      addJiangnanHouse(30, -1148, 12, 10, 8.2, -Math.PI / 2);
      addJiangnanHouse(-30, -1152, 11, 9, 7.2, Math.PI / 2);
      addJiangnanHouse(30, -1152, 11, 9, 7.2, -Math.PI / 2);

      // (4) 西側大河【沉船廢墟】(x = -62, z = -1118)
      const shipG = new THREE.Group();
      shipG.position.set(-64, wtY - 0.8, -1120);
      shipG.rotation.set(0.18, 0.35, -0.34);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 34), dockWoodMat);
      hull.position.y = 2.0;
      shipG.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 10), dockWoodMat);
      cabin.position.set(0, 5.8, -8);
      shipG.add(cabin);
      const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.48, 17, 8), dockWoodMat);
      mast1.position.set(0, 10.5, 2);
      mast1.rotation.z = 0.18;
      shipG.add(mast1);
      const tatteredSail = new THREE.Mesh(
        new THREE.PlaneGeometry(8.5, 10.5),
        new THREE.MeshStandardMaterial({ color: 0xbcb29d, roughness: 0.92, side: THREE.DoubleSide })
      );
      tatteredSail.position.set(1.2, 11.5, 2.6);
      tatteredSail.rotation.y = 0.35;
      shipG.add(tatteredSail);
      waterTownG.add(shipG);
      boxWalls.push({ minX: -72, maxX: -56, minZ: -1138, maxZ: -1102, minY: wtY - 2.0, maxY: wtY + 12.0 });

      // (5) 東側大河【陣道綠門 → 陣法老者戰場】(綠門 x = +64, z = -1122 → 八卦陣道台 x = +118, z = -1122)
      const dragonG = new THREE.Group();
      dragonG.position.set(64, wtY - 1.4, -1122);
      dragonG.rotation.y = Math.PI / 2; // 面向西側水鄉，讓玩家筆直穿過綠門步入陣道戰場！
      [-9, 9].forEach((dx) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 13.5, 10), jadePalaceMat);
        pillar.position.set(dx, 5.6, 0);
        dragonG.add(pillar);
        const pearl = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), tealLanternMat);
        pearl.position.set(dx, 13.4, 0);
        dragonG.add(pearl);
        animatedProps.push({ mesh: pearl, type: 'floatSpin', baseY: 13.4 });
        obstacles.push({ x: 64, z: -1122 - dx, r: 1.55, camH: 14.0 });
      });
      const palaceLint = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 2.6), jadePalaceMat);
      palaceLint.position.set(0, 10.8, 0);
      dragonG.add(palaceLint);
      const gatePortalVeil = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 10.2),
        new THREE.MeshBasicMaterial({ color: 0x3effcf, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      gatePortalVeil.position.set(0, 5.4, 0);
      gatePortalVeil.visible = false;
      dragonG.add(gatePortalVeil);
      animatedProps.push({ mesh: gatePortalVeil, type: 'pulse', baseOpacity: 0.22 });
      waterTownG.add(dragonG);

      // 打敗趙無極前：保持原本翡翠龍宮牌坊模樣（隱匿石橋與八卦陣台，並以水界阻擋）
      const arrayArenaGroup = new THREE.Group();
      arrayArenaGroup.visible = false;

      // 碧玉長橋 ＋ 兩側 6 座翠金陣燈柱
      const arrayBridge = new THREE.Mesh(
        new THREE.BoxGeometry(44, 0.85, 16),
        new THREE.MeshStandardMaterial({ color: 0x1d4746, roughness: 0.72, metalness: 0.2 })
      );
      arrayBridge.position.set(60, wtY - 0.35, -1122);
      arrayArenaGroup.add(arrayBridge);
      [-7.6, 7.6].forEach((bz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(44, 0.45, 0.45), goldAccentMat);
        rail.position.set(60, wtY + 0.35, -1122 + bz);
        arrayArenaGroup.add(rail);
        [44, 58, 72].forEach((bx) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 3.6, 8), jadePalaceMat);
          post.position.set(bx, wtY + 1.8, -1122 + bz);
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), tealLanternMat);
          orb.position.set(bx, wtY + 4.0, -1122 + bz);
          arrayArenaGroup.add(post, orb);
        });
      });

      // 程序化烘焙精緻【上古八卦太極陣盤】地坪紋理（陰陽雙魚＋八方位卦象＋金色陣紋）
      const baguaCanvas = document.createElement('canvas');
      baguaCanvas.width = baguaCanvas.height = 512 * WD_HD;
      const bctx = baguaCanvas.getContext('2d'); bctx.scale(WD_HD, WD_HD);
      bctx.fillStyle = '#12262b';
      bctx.fillRect(0, 0, 512, 512);
      bctx.translate(256, 256);
      // 多重同心陣環
      [244, 232, 186, 174, 108].forEach((rad, i) => {
        bctx.strokeStyle = i % 2 === 0 ? 'rgba(62, 255, 207, 0.72)' : 'rgba(255, 216, 107, 0.68)';
        bctx.lineWidth = i === 0 ? 5 : 2.5;
        bctx.beginPath();
        bctx.arc(0, 0, rad, 0, Math.PI * 2);
        bctx.stroke();
      });
      // 八方位卦象條紋（乾坤震巽坎離艮兌）
      const trigrams = [[1, 1, 1], [0, 0, 0], [1, 0, 0], [0, 1, 1], [0, 1, 0], [1, 0, 1], [0, 0, 1], [1, 1, 0]];
      for (let t = 0; t < 8; t++) {
        bctx.save();
        bctx.rotate((t * Math.PI) / 4);
        bctx.strokeStyle = 'rgba(255, 224, 118, 0.85)';
        bctx.lineWidth = 5;
        for (let b = 0; b < 3; b++) {
          const y = -194 - b * 12;
          if (trigrams[t][b]) {
            bctx.beginPath(); bctx.moveTo(-26, y); bctx.lineTo(26, y); bctx.stroke();
          } else {
            bctx.beginPath(); bctx.moveTo(-26, y); bctx.lineTo(-5, y); bctx.moveTo(5, y); bctx.lineTo(26, y); bctx.stroke();
          }
        }
        // 八方連線
        bctx.strokeStyle = 'rgba(62, 255, 207, 0.28)';
        bctx.lineWidth = 2;
        bctx.beginPath(); bctx.moveTo(0, -108); bctx.lineTo(0, -174); bctx.stroke();
        bctx.restore();
      }
      // 中央太極雙魚陰陽圖
      bctx.fillStyle = 'rgba(62, 255, 207, 0.24)';
      bctx.beginPath(); bctx.arc(0, 0, 104, -Math.PI / 2, Math.PI / 2); bctx.fill();
      bctx.fillStyle = 'rgba(10, 22, 28, 0.78)';
      bctx.beginPath(); bctx.arc(0, 0, 104, Math.PI / 2, Math.PI * 1.5); bctx.fill();
      bctx.fillStyle = 'rgba(62, 255, 207, 0.24)';
      bctx.beginPath(); bctx.arc(0, -52, 52, 0, Math.PI * 2); bctx.fill();
      bctx.fillStyle = 'rgba(10, 22, 28, 0.88)';
      bctx.beginPath(); bctx.arc(0, 52, 52, 0, Math.PI * 2); bctx.fill();
      bctx.fillStyle = '#ffe066';
      bctx.beginPath(); bctx.arc(0, -52, 13, 0, Math.PI * 2); bctx.fill();
      bctx.fillStyle = '#3effcf';
      bctx.beginPath(); bctx.arc(0, 52, 13, 0, Math.PI * 2); bctx.fill();
      const baguaTex = new THREE.CanvasTexture(baguaCanvas);

      const arrayPlatform = new THREE.Mesh(
        new THREE.CylinderGeometry(45, 47.5, 0.95, 32),
        new THREE.MeshStandardMaterial({ color: 0x162b30, roughness: 0.82, metalness: 0.16 })
      );
      arrayPlatform.position.set(ARRAY_ELDER_CENTER.x, wtY - 0.42, ARRAY_ELDER_CENTER.z);
      arrayPlatform.receiveShadow = true;
      arrayArenaGroup.add(arrayPlatform);

      const baguaDisc = new THREE.Mesh(
        new THREE.CircleGeometry(43.5, 48),
        new THREE.MeshStandardMaterial({ name: 'd:carve', map: baguaTex, roughness: 0.6, metalness: 0.1, emissive: 0x1a3a38, emissiveIntensity: 0.5 })
      );
      baguaDisc.rotation.x = -Math.PI / 2;
      baguaDisc.position.set(ARRAY_ELDER_CENTER.x, wtY + 0.08, ARRAY_ELDER_CENTER.z);
      arrayArenaGroup.add(baguaDisc);

      const arrayOuterRing = new THREE.Mesh(
        new THREE.RingGeometry(42.0, 44.2, 48),
        new THREE.MeshBasicMaterial({ color: 0x3effcf, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      arrayOuterRing.rotation.x = -Math.PI / 2;
      arrayOuterRing.position.set(ARRAY_ELDER_CENTER.x, wtY + 0.11, ARRAY_ELDER_CENTER.z);
      arrayArenaGroup.add(arrayOuterRing);
      animatedProps.push({ mesh: arrayOuterRing, type: 'spinZ' });

      // 陣台外圍半透明八卦結界氣壁（西側入口留缺口）
      const arenaVeil = new THREE.Mesh(
        new THREE.CylinderGeometry(44.5, 44.5, 9.5, 32, 1, true, -Math.PI * 0.82, Math.PI * 1.64),
        new THREE.MeshBasicMaterial({ color: 0x2de8c8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      arenaVeil.position.set(ARRAY_ELDER_CENTER.x, wtY + 4.75, ARRAY_ELDER_CENTER.z);
      arenaVeil.rotation.y = Math.PI / 2;
      arrayArenaGroup.add(arenaVeil);

      // 八卦陣台外圍 7 根玄玉盤龍陣柱（附金箍、懸浮光環與匯聚向中央老者的微光陣絲）
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        if (Math.cos(a) < -0.75) continue;
        const px = ARRAY_ELDER_CENTER.x + Math.cos(a) * 42.5;
        const pz = ARRAY_ELDER_CENTER.z + Math.sin(a) * 42.5;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.3, 13.5, 8), jadePalaceMat);
        col.position.set(px, wtY + 6.75, pz);
        arrayArenaGroup.add(col);
        const capRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.14, 6, 16), goldAccentMat);
        capRing.rotation.x = Math.PI / 2;
        capRing.position.set(px, wtY + 12.6, pz);
        arrayArenaGroup.add(capRing);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), tealLanternMat);
        orb.position.set(px, wtY + 14.5, pz);
        arrayArenaGroup.add(orb);
        animatedProps.push({ mesh: orb, type: 'floatSpin', baseY: wtY + 14.5 });
        obstacles.push({ x: px, z: pz, r: 1.5, camH: 14.5 });
        // 由外圍玄玉陣柱匯聚向中央八卦陣心的淡青金靈力陣絲
        const beamLen = Math.hypot(42.5, 11.7);
        const leyBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.11, beamLen, 5),
          new THREE.MeshBasicMaterial({ color: 0x3effcf, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        leyBeam.position.set((px + ARRAY_ELDER_CENTER.x) * 0.5, wtY + 8.65, (pz + ARRAY_ELDER_CENTER.z) * 0.5);
        leyBeam.lookAt(ARRAY_ELDER_CENTER.x, wtY + 2.8, ARRAY_ELDER_CENTER.z);
        leyBeam.rotateX(Math.PI / 2);
        arrayArenaGroup.add(leyBeam);
      }
      waterTownG.add(arrayArenaGroup);
      scene.userData.greenGatePortalVeil = gatePortalVeil;
      scene.userData.arrayArenaGroup = arrayArenaGroup;
      boxWalls.push({ tag: 'green_gate_seal', active: true, minX: 54, maxX: 66, minZ: -1140, maxZ: -1104, minY: wtY - 2.0, maxY: wtY + 24.0 });

      const townLight1 = new THREE.PointLight(0x6bffdb, 2.2, 58);
      townLight1.position.set(0, wtY + 9, -1118);
      waterTownG.add(townLight1);
      fireLights.push({ light: townLight1, base: 2.2, phase: 2.2 });
      scene.add(waterTownG);

      // (6) 北側【漕幫總舵大碼頭廣場】（鐵掌翻江專屬 Boss 競技場：z: -1168 .. -1254，與水鬼區隔絕零干擾！）
      const dockArenaG = new THREE.Group();
      const arenaDeck = new THREE.Mesh(new THREE.BoxGeometry(116, 0.85, 88), stoneMat);
      arenaDeck.position.set(0, wtY - 0.3, -1212);
      arenaDeck.receiveShadow = true;
      dockArenaG.add(arenaDeck);

      // 漕幫總舵界門牌樓 (z = -1168)
      [-12, 12].forEach((gx) => {
        const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 11.5, 8), vermilionMat);
        gp.position.set(gx, wtY + 5.75, -1168);
        dockArenaG.add(gp);
        obstacles.push({ x: gx, z: -1168, r: 1.1 });
      });
      const caoLint = new THREE.Mesh(new THREE.BoxGeometry(28, 1.8, 2.2), vermilionMat);
      caoLint.position.set(0, wtY + 11.4, -1168);
      dockArenaG.add(caoLint);

      // 廣場正中央金色「翻江掌印戰陣」
      const palmArenaRing = new THREE.Mesh(
        new THREE.RingGeometry(18.5, 20.2, 48),
        new THREE.MeshBasicMaterial({ color: 0xffc845, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      palmArenaRing.rotation.x = -Math.PI / 2;
      palmArenaRing.position.set(0, wtY + 0.16, -1212);
      dockArenaG.add(palmArenaRing);

      // 漕幫走私貨箱與紅金戰旗（廣場四周裝飾）
      [
        [-38, -1184], [38, -1184], [-42, -1212], [42, -1212], [-38, -1238], [38, -1238]
      ].forEach(([fx, fz]) => {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 3.2), dockWoodMat);
        crate.position.set(fx, wtY + 1.2, fz);
        dockArenaG.add(crate);
        obstacles.push({ x: fx, z: fz, r: 2.1 });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 9.5, 6), darkWoodMat);
        pole.position.set(fx + (fx < 0 ? -2.2 : 2.2), wtY + 4.75, fz);
        dockArenaG.add(pole);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.2), vermilionMat);
        flag.position.set(fx + (fx < 0 ? -1.0 : 1.0), wtY + 7.2, fz);
        dockArenaG.add(flag);
      });

      const arenaLight = new THREE.PointLight(0xffb84d, 2.4, 64);
      arenaLight.position.set(0, wtY + 11, -1212);
      dockArenaG.add(arenaLight);
      fireLights.push({ light: arenaLight, base: 2.4, phase: 3.7 });
      scene.add(dockArenaG);

      // 江南水鄉水面飄浮黃金荷花河燈（14 盞純發光花瓣，零光源開銷、極具煙雨仙俠意境！）
      const lotusPetalMat = new THREE.MeshBasicMaterial({ color: 0xffd875, transparent: true, opacity: 0.88 });
      const lotusCoreMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xfff6cf });
      [
        [-54, -1090], [54, -1094], [-62, -1112], [60, -1118],
        [-52, -1134], [55, -1140], [-66, -1158], [64, -1162],
        [-48, -1180], [48, -1184], [-58, -1206], [58, -1210],
        [-46, -1232], [46, -1234]
      ].forEach(([lx, lz], idx) => {
        const lotus = new THREE.Group();
        lotus.position.set(lx, wtY - 0.08, lz);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.44, 0.14, 7), lotusPetalMat);
        lotus.add(base);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), lotusCoreMat);
        core.position.y = 0.24;
        lotus.add(core);
        scene.add(lotus);
        animatedProps.push({ mesh: lotus, type: 'floatSpin', baseY: wtY - 0.08 + (idx % 3) * 0.03 });
      });

      // 浩瀚大河流動水波紋理（清澈碧藍水體＋月光碎波＋交錯漣漪，於 update() 即時流動閃爍！）
      function createRiverWaterTexture(isShimmer = false) {
        const cv = document.createElement('canvas');
        cv.width = 256;
        cv.height = 256;
        const c = cv.getContext('2d');
        if (!isShimmer) {
          const g = c.createLinearGradient(0, 0, 256, 256);
          g.addColorStop(0, '#0a4c68');
          g.addColorStop(0.5, '#126d8a');
          g.addColorStop(1, '#0c5270');
          c.fillStyle = g;
          c.fillRect(0, 0, 256, 256);
          // 交錯柔和水流波帶
          for (let i = 0; i < 42; i++) {
            const y = (i / 42) * 256;
            c.strokeStyle = i % 3 === 0 ? 'rgba(110, 236, 255, 0.24)' : 'rgba(18, 152, 188, 0.28)';
            c.lineWidth = i % 3 === 0 ? 2.2 : 4.5;
            c.beginPath();
            for (let x = 0; x <= 256; x += 16) {
              const wy = y + Math.sin((x / 256) * Math.PI * 2 + i * 0.9) * 5;
              if (x === 0) c.moveTo(x, wy);
              else c.lineTo(x, wy);
            }
            c.stroke();
          }
          // 水面銀青碎波亮點
          for (let i = 0; i < 140; i++) {
            c.fillStyle = i % 4 === 0 ? 'rgba(200, 252, 255, 0.32)' : 'rgba(82, 224, 245, 0.22)';
            c.fillRect((i * 73) % 256, (i * 41) % 256, 10 + (i % 14), 2);
          }
        } else {
          c.clearRect(0, 0, 256, 256);
          for (let i = 0; i < 36; i++) {
            const y = (i * 37) % 256;
            c.strokeStyle = i % 2 === 0 ? 'rgba(168, 248, 255, 0.34)' : 'rgba(92, 226, 255, 0.22)';
            c.lineWidth = 1.8;
            c.beginPath();
            for (let x = 0; x <= 256; x += 16) {
              const wy = y + Math.cos((x / 256) * Math.PI * 2 + i * 1.1) * 4;
              if (x === 0) c.moveTo(x, wy);
              else c.lineTo(x, wy);
            }
            c.stroke();
          }
        }
        const tex = new THREE.CanvasTexture(cv);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(isShimmer ? 14 : 18, isShimmer ? 16 : 20);
        return tex;
      }

      // (6) 新地圖：【大河河岸】（z: -1258 .. -1312）與【浩瀚大河水域】（z: -1312 .. -1592）！
      const bankMat = new THREE.MeshStandardMaterial({ name: 'd:soil', color: 0x5c5346, roughness: 0.92 });
      const reedMat = new THREE.MeshStandardMaterial({ name: 'd:leaf', color: 0x2f5e42, roughness: 0.85 });
      riverWaterTex = createRiverWaterTexture(false);
      riverShimmerTex = createRiverWaterTexture(true);
      const deepRiverMat = new THREE.MeshStandardMaterial({
        map: riverWaterTex,
        color: 0x26b4d6,
        emissive: 0x0b4c64,
        emissiveIntensity: 0.62,
        roughness: 0.88, // 太光滑會在玩家腳邊出現白色光團
        metalness: 0.0,
        transparent: true,
        opacity: 0.88
      });
      const shimmerRiverMat = new THREE.MeshBasicMaterial({
        map: riverShimmerTex,
        color: 0x8ef7ff,
        transparent: true,
        opacity: 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      // 大河河岸青石堤岸與渡口階梯（安全乾地，玩家可在此休整回復能量並按 H 開啟輕功水上飄！）
      const riverbankG = new THREE.Group();
      const bankDeck = new THREE.Mesh(new THREE.BoxGeometry(118, 0.8, 56), bankMat);
      bankDeck.position.set(0, wtY - 0.32, -1284);
      bankDeck.receiveShadow = true;
      riverbankG.add(bankDeck);

      // 渡口入河木棧橋延伸至河岸邊緣 (z = -1312)
      const jetty = new THREE.Mesh(new THREE.BoxGeometry(24, 0.55, 22), dockWoodMat);
      jetty.position.set(0, wtY - 0.12, -1302);
      jetty.receiveShadow = true;
      riverbankG.add(jetty);

      // 河岸石燈柱與警戒石碑
      [-12.5, 12.5].forEach((bx, idx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 5.2, 8), stoneMat);
        post.position.set(bx, wtY + 2.6, -1309);
        riverbankG.add(post);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), tealLanternMat);
        lamp.position.set(bx, wtY + 5.45, -1309);
        riverbankG.add(lamp);
        obstacles.push({ x: bx, z: -1309, r: 0.65, camH: 5.8 });
        if (idx === 0) {
          const bl = new THREE.PointLight(0x4ef5e8, 2.2, 46);
          bl.position.set(0, wtY + 6.0, -1308);
          riverbankG.add(bl);
          fireLights.push({ light: bl, base: 2.2, phase: 1.9 });
        }
      });

      // 河岸兩側大片青翠蘆葦叢與古渡木樁
      for (let i = 0; i < 16; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const rx = side * (16 + (i % 5) * 8.5);
        const rz = -1268 - (i % 4) * 11;
        for (let r = 0; r < 4; r++) {
          const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.6 + (r % 2) * 0.8, 5), reedMat);
          reed.position.set(rx + (r - 1.5) * 0.5, wtY + 1.3, rz + (r % 2) * 0.5);
          reed.rotation.z = (r - 1.5) * 0.08;
          riverbankG.add(reed);
        }
      }
      scene.add(riverbankG);

      // 浩瀚大河水域（z: -1312 .. -1592，清澈雙層流動碧藍大河水面 y = 1.58m / 1.62m，北端無縫接壤極北斷流礁壁！）
      const greatRiverSurface = new THREE.Mesh(new THREE.PlaneGeometry(290, 304), deepRiverMat);
      greatRiverSurface.rotation.x = -Math.PI / 2;
      greatRiverSurface.position.set(0, 1.58, -1461);
      scene.add(greatRiverSurface);

      const greatRiverShimmer = new THREE.Mesh(new THREE.PlaneGeometry(290, 304), shimmerRiverMat);
      greatRiverShimmer.rotation.x = -Math.PI / 2;
      greatRiverShimmer.position.set(0, 1.62, -1461);
      scene.add(greatRiverShimmer);

      // 河岸拍岸白浪泡沫帶（讓河岸與水面交界清晰生動！）
      const foamMat = new THREE.MeshBasicMaterial({
        color: 0xcffbff,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const shoreFoam = new THREE.Mesh(new THREE.PlaneGeometry(148, 2.8), foamMat);
      shoreFoam.rotation.x = -Math.PI / 2;
      shoreFoam.position.set(0, 1.64, -1313.2);
      scene.add(shoreFoam);
      animatedProps.push({ mesh: shoreFoam, type: 'flame', phase: 0.8 });

      // 水面引路青蓮浮燈（自古渡口一路筆直延伸入大河深處，讓玩家一眼看出前方水路暢通無阻！）
      for (let i = 0; i < 6; i++) {
        const lz = -1324 - i * 24;
        [-10, 10].forEach((lx, sideIdx) => {
          const buoy = new THREE.Group();
          buoy.position.set(lx, 1.66, lz);
          const petal = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.48, 0.16, 7), tealLanternMat);
          buoy.add(petal);
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0xe6ffff }));
          orb.position.y = 0.34;
          buoy.add(orb);
          scene.add(buoy);
          animatedProps.push({ mesh: buoy, type: 'floatSpin', baseY: 1.66 + sideIdx * 0.04 });
        });
      }

      // 大河水域中浮出水面的古老殘破石柱與青光水紋環（純視覺地標，不阻礙水上飄作戰！）
      [
        [-38, -1352], [38, -1356], [-52, -1410], [52, -1416],
        [-44, -1472], [44, -1472], [-48, -1530], [48, -1534]
      ].forEach(([px, pz], idx) => {
        const pGrp = new THREE.Group();
        pGrp.position.set(px, 1.6, pz);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 9.5 + (idx % 3) * 2.5, 8), stoneMat);
        col.position.y = 4.2;
        pGrp.add(col);
        const rune = new THREE.Mesh(
          new THREE.RingGeometry(2.2, 2.8, 18),
          new THREE.MeshBasicMaterial({ color: 0x3ef5e8, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
        );
        rune.rotation.x = -Math.PI / 2;
        rune.position.y = 0.08;
        pGrp.add(rune);
        scene.add(pGrp);
        obstacles.push({ x: px, z: pz, r: 1.85, camH: 12.0 });
      });

      // 河底巨鼋水域中心古老水紋法陣 (z = -1472)
      const turtleRingOuter = new THREE.Mesh(
        new THREE.RingGeometry(22.0, 23.4, 48),
        new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
      );
      turtleRingOuter.rotation.x = -Math.PI / 2;
      turtleRingOuter.position.set(GIANT_TURTLE_CENTER.x, 1.64, GIANT_TURTLE_CENTER.z);
      scene.add(turtleRingOuter);

      const turtleLight = new THREE.PointLight(0x38e8ff, 2.4, 68);
      turtleLight.position.set(GIANT_TURTLE_CENTER.x, 12.5, GIANT_TURTLE_CENTER.z);
      scene.add(turtleLight);
      fireLights.push({ light: turtleLight, base: 2.4, phase: 2.7 });

      // 極北處【水下遺跡漩渦入口】(z = -1574) ＋ 清楚標示潛入方法的發光古碑牌匾！
      const ruinG = new THREE.Group();
      ruinG.position.set(UNDERWATER_RUIN_POS.x, 1.66, UNDERWATER_RUIN_POS.z);
      const vortex1 = new THREE.Mesh(
        new THREE.RingGeometry(5.5, 9.2, 36),
        new THREE.MeshBasicMaterial({ color: 0x32f5ff, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      vortex1.rotation.x = -Math.PI / 2;
      ruinG.add(vortex1);
      animatedProps.push({ mesh: vortex1, type: 'spinZ' });
      const vortex2 = new THREE.Mesh(
        new THREE.RingGeometry(2.2, 4.4, 24),
        new THREE.MeshBasicMaterial({ color: 0xb6fff8, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      vortex2.rotation.x = -Math.PI / 2;
      vortex2.position.y = 0.04;
      ruinG.add(vortex2);
      animatedProps.push({ mesh: vortex2, type: 'spinZ' });

      // 入口潛入說明發光石碑（把潛入方法直接寫在入口！）
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 512;
      signCanvas.height = 256;
      const sctx = signCanvas.getContext('2d');
      const sGrad = sctx.createLinearGradient(0, 0, 0, 256);
      sGrad.addColorStop(0, '#0b2a38');
      sGrad.addColorStop(1, '#071b24');
      sctx.fillStyle = sGrad;
      sctx.fillRect(0, 0, 512, 256);
      sctx.strokeStyle = '#62f7ff';
      sctx.lineWidth = 8;
      sctx.strokeRect(10, 10, 492, 236);
      sctx.fillStyle = '#8efcff';
      sctx.font = 'bold 34px "Noto Serif TC", sans-serif';
      sctx.textAlign = 'center';
      sctx.fillText('🌀 水下龍宮遺跡入口', 256, 62);
      sctx.fillStyle = '#ffe58f';
      sctx.font = 'bold 26px "Noto Sans TC", sans-serif';
      sctx.fillText('【潛入方法】獲得水行神通後', 256, 118);
      sctx.fillStyle = '#e8ffff';
      sctx.font = 'bold 25px "Noto Sans TC", sans-serif';
      sctx.fillText('按 [H] 關閉輕功水上飄 即會自動下潛！', 256, 166);
      sctx.fillStyle = '#9ce8dc';
      sctx.font = '21px "Noto Sans TC", sans-serif';
      sctx.fillText('（有水系能力後不再淹死 · 亦可按 C 鍵直接潛入）', 256, 212);
      const signTex = new THREE.CanvasTexture(signCanvas);

      const signStand = new THREE.Group();
      signStand.position.set(0, 0, -11.5);
      [-5.6, 5.6].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 8.2, 8), stoneMat);
        pillar.position.set(px, 4.1, 0);
        signStand.add(pillar);
      });
      const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(11.6, 5.9, 0.5), stoneMat);
      boardFrame.position.set(0, 5.4, 0);
      signStand.add(boardFrame);
      const boardFace = new THREE.Mesh(
        new THREE.PlaneGeometry(11.0, 5.4),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      boardFace.position.set(0, 5.4, 0.28);
      signStand.add(boardFace);
      ruinG.add(signStand);
      boxWalls.push({
        minX: UNDERWATER_RUIN_POS.x - 6.2,
        maxX: UNDERWATER_RUIN_POS.x + 6.2,
        minZ: UNDERWATER_RUIN_POS.z - 12.3,
        maxZ: UNDERWATER_RUIN_POS.z - 10.7,
        minY: 1.0,
        maxY: 10.5
      });

      scene.add(ruinG);

      // 極北斷流礁壁（徹底封閉大河最北端 z = -1590 .. -1616 與水下龍宮之間的斷崖，杜絕任何直接跌落或鏡頭穿模！）
      const riverCliffG = new THREE.Group();
      const cliffRockMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x163240, roughness: 0.9, metalness: 0.08 });
      const cliffDarkMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x0e222c, roughness: 0.94, metalness: 0.05 });
      const cliffMistMat = new THREE.MeshBasicMaterial({
        color: 0x62f2ff,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      // 主礁石斷崖牆體（完整橫跨整條大河，向下延伸至水下龍宮海底 y = -19m，向上聳立至水面之上 +15m）
      const mainCliffWall = new THREE.Mesh(new THREE.BoxGeometry(304, 34, 22), cliffDarkMat);
      mainCliffWall.position.set(0, -2.0, -1603);
      riverCliffG.add(mainCliffWall);

      // 錯落起伏的仙俠奇峻礁峰（打破方牆單調感，從大河或水下仰望皆氣勢磅礴）
      for (let rx = -132; rx <= 132; rx += 16.5) {
        const seed = Math.abs(Math.sin(rx * 0.19) * 100);
        const h = 11 + (seed % 9);
        const r = 7.5 + ((seed * 1.7) % 4.5);
        const peak = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), cliffRockMat);
        peak.position.set(rx, 3.0 + h * 0.42, -1595.5 - (seed % 6));
        peak.scale.set(1.35, h / r, 1.1);
        peak.rotation.y = seed * 0.5;
        riverCliffG.add(peak);
      }

      // 礁壁南面薄霧水氣帷幕（呼應漩渦入口的深海靈氣）
      const cliffMist = new THREE.Mesh(new THREE.PlaneGeometry(280, 12), cliffMistMat);
      cliffMist.position.set(0, 6.2, -1591.2);
      riverCliffG.add(cliffMist);
      scene.add(riverCliffG);

      // 實體＋鏡頭盒形碰撞（徹底阻止玩家、怪物或鏡頭穿過大河北壁跌落水下區域！）
      boxWalls.push({
        minX: -158,
        maxX: 158,
        minZ: -1616.5,
        maxZ: -1590.0,
        minY: -22.0,
        maxY: 32.0
      });
    }
    buildChapter2WaterTown();

    // ------------------------------------------------------------------------
    // 6b. 全新區域：【水下龍宮遺跡】(z: -1616 .. -1890, y = -18m)
    //     ＋ 【青雲宗・外門廣場與內門城牆】(z: -1942 .. -2125, y = +10m)
    // ------------------------------------------------------------------------
    function buildUnderwaterAndQingyunOuterSect() {
      const seaFloorMat = new THREE.MeshStandardMaterial({ name: 'd:sand', color: 0x0c3444, roughness: 0.86, metalness: 0.1 });
      const jadePillarMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0x1a5c68, roughness: 0.45, metalness: 0.28 });
      const coralPinkMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0xe86b92, emissive: 0x5c1830, emissiveIntensity: 0.45, roughness: 0.65 });
      const coralCyanMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0x3ef2e8, emissive: 0x14828f, emissiveIntensity: 0.72, roughness: 0.35 });
      const aquaGlowMat = new THREE.MeshBasicMaterial({ color: 0x52f7ff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });

      // 1. 水下龍宮深海地坪與上方透光海面穹頂
      const uwFloor = new THREE.Mesh(new THREE.PlaneGeometry(176, 286), seaFloorMat);
      uwFloor.rotation.x = -Math.PI / 2;
      uwFloor.position.set(0, -17.94, -1754);
      uwFloor.receiveShadow = true;
      scene.add(uwFloor);

      // 中央發光海底龍宮古道
      const uwRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 258),
        new THREE.MeshStandardMaterial({ color: 0x175a6b, emissive: 0x0b3644, emissiveIntensity: 0.55, roughness: 0.42 })
      );
      uwRoad.rotation.x = -Math.PI / 2;
      uwRoad.position.set(0, -17.9, -1756);
      scene.add(uwRoad);

      // 頭頂浮動海面透光水膜（抬頭可見粼粼波光，沉浸感十足！）
      const uwCeiling = new THREE.Mesh(
        new THREE.PlaneGeometry(190, 290),
        new THREE.MeshBasicMaterial({ color: 0x1ea8cf, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })
      );
      uwCeiling.rotation.x = Math.PI / 2;
      uwCeiling.position.set(0, 3.8, -1754);
      scene.add(uwCeiling);

      // 入口上浮返回大河的水渦（z = -1626）
      const exitVortex = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 4.6, 28),
        new THREE.MeshBasicMaterial({ color: 0x9effff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      exitVortex.rotation.x = -Math.PI / 2;
      exitVortex.position.set(0, -17.84, -1626);
      scene.add(exitVortex);
      animatedProps.push({ mesh: exitVortex, type: 'spinZ' });

      // 沿途沉沒龍宮石柱、發光珊瑚礁與上浮氣泡光柱
      for (let z = -1648; z >= -1868; z -= 26) {
        [-22, 22].forEach((px, sideIdx) => {
          const colG = new THREE.Group();
          colG.position.set(px, -18.0, z);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 16.5, 8), jadePillarMat);
          col.position.y = 8.25;
          colG.add(col);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 3.2), jadePillarMat);
          cap.position.y = 16.6;
          colG.add(cap);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.14, 6, 18), coralCyanMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 6.5;
          colG.add(ring);
          scene.add(colG);
          obstacles.push({ x: px, z, r: 1.5 });

          // 發光海底珊瑚叢
          const coral = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.6 + (sideIdx % 2) * 0.4, 0),
            (Math.abs(z) + sideIdx) % 2 === 0 ? coralCyanMat : coralPinkMat
          );
          coral.position.set(px * 1.45, -16.8, z + 6);
          coral.scale.set(1.2, 1.5, 1.1);
          scene.add(coral);
          obstacles.push({ x: px * 1.45, z: z + 6, r: 1.75, camH: 3.4 });
        });

        // 透光水柱光束
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(2.6, 5.2, 22, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x4ae8ff, transparent: true, opacity: 0.085, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        shaft.position.set(Math.sin(z * 0.1) * 14, -7.0, z);
        scene.add(shaft);
      }

      // 水人王海底王座祭壇 (z = -1835)
      const wkRing = new THREE.Mesh(
        new THREE.RingGeometry(18.0, 19.6, 40),
        new THREE.MeshBasicMaterial({ color: 0x3ef2ff, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      wkRing.rotation.x = -Math.PI / 2;
      wkRing.position.set(WATER_KING_CENTER.x, -17.85, WATER_KING_CENTER.z);
      scene.add(wkRing);
      animatedProps.push({ mesh: wkRing, type: 'spinZ' });

      const wkLight = new THREE.PointLight(0x3ceeff, 2.5, 64);
      wkLight.position.set(WATER_KING_CENTER.x, -8.5, WATER_KING_CENTER.z);
      scene.add(wkLight);
      fireLights.push({ light: wkLight, base: 2.5, phase: 1.9 });

      // 水下龍宮北端【破水浮上青雲宗】光柱水渦 (z = -1880, y = -18m → 浮上青雲宗碧波湧泉！)
      const qySurfG = new THREE.Group();
      qySurfG.position.set(QINGYUN_SURFACE_VORTEX.x, -17.84, QINGYUN_SURFACE_VORTEX.z);
      const qyV1 = new THREE.Mesh(
        new THREE.RingGeometry(4.6, 7.6, 36),
        new THREE.MeshBasicMaterial({ color: 0x52f7ff, transparent: true, opacity: 0.76, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      qyV1.rotation.x = -Math.PI / 2;
      qySurfG.add(qyV1);
      animatedProps.push({ mesh: qyV1, type: 'spinZ' });
      const qyV2 = new THREE.Mesh(
        new THREE.RingGeometry(2.0, 3.8, 28),
        new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.86, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      qyV2.rotation.x = -Math.PI / 2;
      qyV2.position.y = 0.05;
      qySurfG.add(qyV2);
      animatedProps.push({ mesh: qyV2, type: 'spinZ' });
      const qyUpCol = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 6.2, 26, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x62f7ff, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      qyUpCol.position.y = 13.0;
      qySurfG.add(qyUpCol);
      const qyGoldCol = new THREE.Mesh(
        new THREE.CylinderGeometry(1.9, 3.0, 26, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      qyGoldCol.position.y = 13.0;
      qySurfG.add(qyGoldCol);
      scene.add(qySurfG);

      // 2. 水下龍宮北端絕壁封鎖 (z = -1892 .. -1932) ＋ 青雲山門南側【青雲碧波湧泉】(z = -1940, y = +10m)
      // 徹底避免玩家繞過水渦直接徒步穿過海面穹頂，讓水下 ↔ 青雲宗一定具備完整的破水上浮／潛入下沉過程！
      const jadeWhiteMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0x6c808f, roughness: 0.72, metalness: 0.10 });
      const qingyunRoofMat = new THREE.MeshStandardMaterial({ name: 'd:roof', color: 0x1b5c74, roughness: 0.48, metalness: 0.25 });
      const qingyunGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal',
        color: 0xf0c869,
        emissive: 0x6b4b12,
        emissiveIntensity: 0.42,
        roughness: 0.28,
        metalness: 0.78
      });

      const uwNorthCliffMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x153545, roughness: 0.9, metalness: 0.08 });
      const uwNorthWall = new THREE.Mesh(new THREE.BoxGeometry(220, 34, 34), uwNorthCliffMat);
      uwNorthWall.position.set(0, -4.0, -1912);
      scene.add(uwNorthWall);
      for (let rx = -90; rx <= 90; rx += 18) {
        const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(8.5 + (Math.abs(rx) % 5), 0), uwNorthCliffMat);
        crag.position.set(rx, -6.5 + (Math.abs(rx * 0.1) % 6), -1895);
        crag.scale.set(1.3, 1.8, 1.0);
        scene.add(crag);
      }
      boxWalls.push({
        minX: -120,
        maxX: 120,
        minZ: -1933.0,
        maxZ: -1891.0,
        minY: -22.0,
        maxY: 28.0
      });

      // 青雲宗山門前【青雲碧波湧泉】（水下龍宮破水浮上之處，踏入亦可潛返水下龍宮！）
      const poolG = new THREE.Group();
      poolG.position.set(QINGYUN_SPIRIT_POOL.x, 10.02, QINGYUN_SPIRIT_POOL.z);
      const poolRim = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.58, 10, 36), jadeWhiteMat);
      poolRim.rotation.x = Math.PI / 2;
      poolRim.position.y = 0.28;
      poolG.add(poolRim);
      const poolGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(6.15, 0.14, 8, 36), qingyunGoldMat);
      poolGoldTrim.rotation.x = Math.PI / 2;
      poolGoldTrim.position.y = 0.55;
      poolG.add(poolGoldTrim);
      const poolWater = new THREE.Mesh(
        new THREE.CircleGeometry(6.2, 36),
        new THREE.MeshBasicMaterial({ color: 0x26cce8, transparent: true, opacity: 0.86, side: THREE.DoubleSide })
      );
      poolWater.rotation.x = -Math.PI / 2;
      poolWater.position.y = 0.16;
      poolG.add(poolWater);
      const poolRipple1 = new THREE.Mesh(
        new THREE.RingGeometry(2.8, 4.8, 32),
        new THREE.MeshBasicMaterial({ color: 0xa6faff, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      poolRipple1.rotation.x = -Math.PI / 2;
      poolRipple1.position.y = 0.21;
      poolG.add(poolRipple1);
      animatedProps.push({ mesh: poolRipple1, type: 'spinZ' });
      const poolRipple2 = new THREE.Mesh(
        new THREE.RingGeometry(1.0, 2.2, 24),
        new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      poolRipple2.rotation.x = -Math.PI / 2;
      poolRipple2.position.y = 0.23;
      poolG.add(poolRipple2);
      animatedProps.push({ mesh: poolRipple2, type: 'spinZ' });
      const poolLight = new THREE.PointLight(0x46efff, 1.9, 34);
      poolLight.position.set(0, 4.2, 0);
      poolG.add(poolLight);
      fireLights.push({ light: poolLight, base: 1.9, phase: 1.1 });
      scene.add(poolG);

      // 3. 【青雲宗・外門山門牌坊】(z = -1950, y = 10.0m)
      const qyGate = new THREE.Group();
      qyGate.position.set(QINGYUN_OUTER_GATE.x, 10.0, QINGYUN_OUTER_GATE.z);
      [-10.5, -5.2, 5.2, 10.5].forEach((gx, idx) => {
        const h = idx === 1 || idx === 2 ? 15.5 : 11.8;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, h, 10), jadeWhiteMat);
        col.position.set(gx, h / 2, 0);
        qyGate.add(col);
        obstacles.push({ x: gx, z: QINGYUN_OUTER_GATE.z, r: 0.9 });
      });
      const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(24.5, 1.4, 1.8), qingyunRoofMat);
      mainBeam.position.set(0, 14.8, 0);
      qyGate.add(mainBeam);
      const gateRoof = new THREE.Mesh(new THREE.BoxGeometry(27.5, 1.1, 4.4), qingyunRoofMat);
      gateRoof.position.set(0, 16.4, 0);
      qyGate.add(gateRoof);

      const qySignCanvas = document.createElement('canvas');
      qySignCanvas.width = 512;
      qySignCanvas.height = 128;
      const qctx = qySignCanvas.getContext('2d');
      qctx.fillStyle = '#0f2d3e';
      qctx.fillRect(0, 0, 512, 128);
      qctx.strokeStyle = '#f5d27a';
      qctx.lineWidth = 8;
      qctx.strokeRect(8, 8, 496, 112);
      qctx.fillStyle = '#ffe9a3';
      qctx.font = 'bold 56px "Noto Serif TC", serif';
      qctx.textAlign = 'center';
      qctx.textBaseline = 'middle';
      qctx.fillText('青 雲 宗 ・ 外 門', 256, 66);
      const qyPlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(10.8, 2.7),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(qySignCanvas) })
      );
      qyPlaque.position.set(0, 14.2, 1.0);
      qyGate.add(qyPlaque);
      scene.add(qyGate);

      // 4. 青雲宗・外門青玄石板廣場 (z: -1952 .. -2112, y = 10.0m；深青玄石地磚，避免過白刺眼並讓敵人清晰易辨！)
      const qyTileCanvas = document.createElement('canvas');
      qyTileCanvas.width = 256;
      qyTileCanvas.height = 256;
      const qtCtx = qyTileCanvas.getContext('2d');
      qtCtx.fillStyle = '#243440';
      qtCtx.fillRect(0, 0, 256, 256);
      for (let ty = 0; ty < 256; ty += 64) {
        for (let tx = 0; tx < 256; tx += 64) {
          const alt = ((tx + ty) / 64) % 2 === 0;
          qtCtx.fillStyle = alt ? '#2b3e4c' : '#243542';
          qtCtx.fillRect(tx + 2, ty + 2, 60, 60);
          qtCtx.strokeStyle = 'rgba(130, 178, 198, 0.22)';
          qtCtx.lineWidth = 2;
          qtCtx.strokeRect(tx + 1, ty + 1, 62, 62);
        }
      }
      const qyFloorTex = new THREE.CanvasTexture(qyTileCanvas);
      qyFloorTex.wrapS = THREE.RepeatWrapping;
      qyFloorTex.wrapT = THREE.RepeatWrapping;
      qyFloorTex.repeat.set(18, 20); qyFloorTex.name = 'avg#2a3c4a';

      const qyFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(150, 166),
        new THREE.MeshStandardMaterial({ name: 'd:pave', map: qyFloorTex, color: 0xe8f4ff, roughness: 0.78, metalness: 0.08 })
      );
      qyFloor.rotation.x = -Math.PI / 2;
      qyFloor.position.set(0, 10.04, -2032);
      qyFloor.receiveShadow = true;
      scene.add(qyFloor);

      // 外門中央青雲大道與雙側金邊飾條（沉穩青灰石板，與敵我高對比！）
      const qyAxis = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 158),
        new THREE.MeshStandardMaterial({ color: 0x3b5060, roughness: 0.68, metalness: 0.1 })
      );
      qyAxis.rotation.x = -Math.PI / 2;
      qyAxis.position.set(0, 10.08, -2032);
      qyAxis.receiveShadow = true;
      scene.add(qyAxis);
      [-8.3, 8.3].forEach((bx) => {
        const trim = new THREE.Mesh(
          new THREE.PlaneGeometry(0.45, 158),
          new THREE.MeshStandardMaterial({ color: 0xc29b4b, roughness: 0.45, metalness: 0.45 })
        );
        trim.rotation.x = -Math.PI / 2;
        trim.position.set(bx, 10.09, -2032);
        scene.add(trim);
      });

      for (let z = -1972; z >= -2092; z -= 24) {
        [-22, 22].forEach((lx) => {
          const lamp = new THREE.Group();
          lamp.position.set(lx, 10.0, z);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 5.2, 8), jadeWhiteMat);
          shaft.position.y = 2.6;
          lamp.add(shaft);
          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), new THREE.MeshBasicMaterial({ color: 0x7efffa }));
          crystal.position.y = 5.8;
          lamp.add(crystal);
          animatedProps.push({ mesh: crystal, type: 'floatSpin', baseY: 5.8 });
          scene.add(lamp);
          obstacles.push({ x: lx, z, r: 0.7 });
        });
      }

      // 兩側外門青雲閣樓
      [[-46, -2005], [46, -2005], [-46, -2065], [46, -2065]].forEach(([px, pz]) => {
        const pav = new THREE.Group();
        pav.position.set(px, 10.0, pz);
        const base = new THREE.Mesh(new THREE.BoxGeometry(18, 1.4, 18), jadeWhiteMat);
        base.position.y = 0.7;
        pav.add(base);
        const body = new THREE.Mesh(new THREE.BoxGeometry(14.5, 9.2, 14.5), jadeWhiteMat);
        body.position.y = 6.0;
        pav.add(body);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(13.2, 4.8, 4), qingyunRoofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 12.8;
        pav.add(roof);
        scene.add(pav);
        boxWalls.push({
          minX: px - 9.4,
          maxX: px + 9.4,
          minZ: pz - 9.4,
          maxZ: pz + 9.4,
          minY: 9.0,
          maxY: 26.0
        });
      });

      const qyLight = new THREE.PointLight(0x7ac7dc, 1.35, 76);
      qyLight.position.set(0, 24, -2030);
      scene.add(qyLight);
      fireLights.push({ light: qyLight, base: 1.35, phase: 0.5 });

      // 4b. 城牆前【青雲宗外門長老・趙無極演武劍陣】(z = -2094)
      const zhaoRingOuter = new THREE.Mesh(
        new THREE.RingGeometry(15.5, 16.8, 48),
        new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false })
      );
      zhaoRingOuter.rotation.x = -Math.PI / 2;
      zhaoRingOuter.position.set(ZHAO_WUJI_CENTER.x, 10.12, ZHAO_WUJI_CENTER.z);
      scene.add(zhaoRingOuter);
      const zhaoRingInner = new THREE.Mesh(
        new THREE.RingGeometry(6.8, 7.6, 8),
        new THREE.MeshBasicMaterial({ color: 0xff4b4b, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
      );
      zhaoRingInner.rotation.x = -Math.PI / 2;
      zhaoRingInner.position.set(ZHAO_WUJI_CENTER.x, 10.13, ZHAO_WUJI_CENTER.z);
      scene.add(zhaoRingInner);
      animatedProps.push({ mesh: zhaoRingInner, type: 'spinZ' });

      // 5. 【青雲宗內門城牆】(z = -2112，擊敗趙無極後中央護宗金門打開，直通內門演武廣場！)
      const innerWallG = new THREE.Group();
      innerWallG.position.set(0, 10.0, QINGYUN_INNER_WALL_Z);
      // 左右城牆翼段（留出中央 15m 寬、13.5m 高的通天大門洞！）
      [-45.75, 45.75].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(76.5, 22, 6.5), jadeWhiteMat);
        wing.position.set(wx, 11.0, 0);
        innerWallG.add(wing);
      });
      // 大門上方城樓過樑
      const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 6.5), jadeWhiteMat);
      gateLintel.position.set(0, 17.75, 0);
      innerWallG.add(gateLintel);
      const wallTrim = new THREE.Mesh(new THREE.BoxGeometry(170, 1.4, 7.2), qingyunRoofMat);
      wallTrim.position.set(0, 22.3, 0);
      innerWallG.add(wallTrim);

      // 城牆左右瞭望箭樓
      [-32, 32, -68, 68].forEach((tx) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(10, 28, 10), jadeWhiteMat);
        tower.position.set(tx, 14, 0);
        innerWallG.add(tower);
        const tRoof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 5.2, 4), qingyunRoofMat);
        tRoof.rotation.y = Math.PI / 4;
        tRoof.position.set(tx, 30.2, 0);
        innerWallG.add(tRoof);
      });

      // 擊敗趙無極前緊閉的護宗青金雙扇大門與結界光幕（開啟後自動隱藏露出門洞！）
      const innerGateClosedGroup = new THREE.Group();
      const closedGate = new THREE.Mesh(new THREE.BoxGeometry(15, 13.5, 1.6), qingyunGoldMat);
      closedGate.position.set(0, 6.75, 2.2);
      innerGateClosedGroup.add(closedGate);

      const barrierVeil = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 15),
        new THREE.MeshBasicMaterial({ color: 0x4ef5ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      barrierVeil.position.set(0, 7.5, 3.6);
      innerGateClosedGroup.add(barrierVeil);
      animatedProps.push({ mesh: barrierVeil, type: 'pulse', baseOpacity: 0.28 });
      innerWallG.add(innerGateClosedGroup);

      // 門洞兩側開啟後的朱金門扉裝飾
      const innerGateOpenGroup = new THREE.Group();
      innerGateOpenGroup.visible = false;
      [-8.2, 8.2].forEach((dx) => {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 13.2, 6.8), qingyunGoldMat);
        leaf.position.set(dx, 6.6, -2.6);
        innerGateOpenGroup.add(leaf);
      });
      innerWallG.add(innerGateOpenGroup);

      const iwCanvas = document.createElement('canvas');
      iwCanvas.width = 512;
      iwCanvas.height = 144;
      const ictx = iwCanvas.getContext('2d');
      ictx.fillStyle = '#0e2536';
      ictx.fillRect(0, 0, 512, 144);
      ictx.strokeStyle = '#ffda78';
      ictx.lineWidth = 8;
      ictx.strokeRect(8, 8, 496, 128);
      ictx.fillStyle = '#ffe58f';
      ictx.font = 'bold 42px "Noto Serif TC", serif';
      ictx.textAlign = 'center';
      ictx.fillText('青 雲 宗 ・ 內 門 演 武 門', 256, 62);
      ictx.fillStyle = '#8efcff';
      ictx.font = 'bold 24px "Noto Sans TC", sans-serif';
      ictx.fillText('⚔️ 擊敗外門長老・趙無極即可破門入內', 256, 110);
      const iwPlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(15.5, 4.4),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(iwCanvas) })
      );
      iwPlaque.position.set(0, 17.2, 3.6);
      innerWallG.add(iwPlaque);

      scene.add(innerWallG);
      scene.userData.innerGateClosedGroup = innerGateClosedGroup;
      scene.userData.innerGateOpenGroup = innerGateOpenGroup;
      // 城牆左右實牆碰撞 + 中央可開關門洞碰撞
      boxWalls.push({ minX: -86, maxX: -7.5, minZ: QINGYUN_INNER_WALL_Z - 4.2, maxZ: QINGYUN_INNER_WALL_Z + 4.4, minY: 9.0, maxY: 38.0 });
      boxWalls.push({ minX: 7.5, maxX: 86, minZ: QINGYUN_INNER_WALL_Z - 4.2, maxZ: QINGYUN_INNER_WALL_Z + 4.4, minY: 9.0, maxY: 38.0 });
      boxWalls.push({ tag: 'inner_gate_door', active: true, minX: -8.0, maxX: 8.0, minZ: QINGYUN_INNER_WALL_Z - 4.2, maxZ: QINGYUN_INNER_WALL_Z + 4.4, minY: 9.0, maxY: 26.0 });

      // ----------------------------------------------------------------------
      // 5b. 【青雲宗・內門演武廣場】(z: -2116 .. -2318, y = 10.0m，打敗趙無極開門後可步入！)
      // 獨立群組以便在核心 Boss 廣場時整塊空間剔除，大幅提升幀率！
      // ----------------------------------------------------------------------
      const innerPlazaGroup = new THREE.Group();
      const innerPlazaFloor = new THREE.Mesh(
        new THREE.BoxGeometry(142, 0.45, 204),
        new THREE.MeshStandardMaterial({ color: 0x384b59, roughness: 0.86, metalness: 0.08 })
      );
      innerPlazaFloor.position.set(0, 9.88, -2218);
      innerPlazaFloor.receiveShadow = true;
      innerPlazaGroup.add(innerPlazaFloor);

      // 內門廣場中央青玉御道與金邊飾條
      const innerAvenue = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.14, 196),
        new THREE.MeshStandardMaterial({ color: 0x4b6373, roughness: 0.8, metalness: 0.1 })
      );
      innerAvenue.position.set(0, 10.12, -2216);
      innerPlazaGroup.add(innerAvenue);
      [-8.3, 8.3].forEach((bx) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 196), qingyunGoldMat);
        trim.position.set(bx, 10.14, -2216);
        innerPlazaGroup.add(trim);
      });

      // 中央【演武校場高台】(z = -2218，小隊長站立指導眾弟子練武！)
      const drillStage = new THREE.Mesh(
        new THREE.CylinderGeometry(28, 30, 0.28, 32),
        new THREE.MeshStandardMaterial({ color: 0x2c4252, roughness: 0.82, metalness: 0.12 })
      );
      drillStage.position.set(0, 10.18, -2218);
      innerPlazaGroup.add(drillStage);
      const drillRing = new THREE.Mesh(
        new THREE.RingGeometry(27.2, 28.5, 48),
        new THREE.MeshBasicMaterial({ color: 0xffd86b, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
      );
      drillRing.rotation.x = -Math.PI / 2;
      drillRing.position.set(0, 10.35, -2218);
      innerPlazaGroup.add(drillRing);

      // 左右兩側宏偉青雲內門建築群（功法閣、藏劍樓、丹藥殿、執事堂，皆附實心碰撞！）
      const innerHallRoofMat = new THREE.MeshStandardMaterial({ name: 'd:roof', color: 0x154d5c, roughness: 0.42, metalness: 0.28 });
      const innerHallWindowMat = new THREE.MeshStandardMaterial({ name: 'd:none',
        color: 0xffdf8c,
        emissive: 0xffb84d,
        emissiveIntensity: 0.72,
        roughness: 0.3
      });
      [-2150, -2196, -2244, -2290].forEach((bz, idx) => {
        [-48, 48].forEach((bx) => {
          const hallG = new THREE.Group();
          hallG.position.set(bx, 10.0, bz);
          const basePlat = new THREE.Mesh(new THREE.BoxGeometry(20, 1.4, 24), jadeWhiteMat);
          basePlat.position.y = 0.7;
          hallG.add(basePlat);
          const bodyH = idx % 2 === 0 ? 11.5 : 14.5;
          const hallBody = new THREE.Mesh(new THREE.BoxGeometry(17.5, bodyH, 21), jadeWhiteMat);
          hallBody.position.y = 1.4 + bodyH * 0.5;
          hallG.add(hallBody);
          const faceX = bx < 0 ? 8.85 : -8.85;
          [-5.5, 0, 5.5].forEach((wz) => {
            const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.2), innerHallWindowMat);
            win.position.set(faceX, 5.5, wz);
            win.rotation.y = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
            hallG.add(win);
          });
          [-8.2, 8.2].forEach((pz) => {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, bodyH, 8), qingyunGoldMat);
            col.position.set(bx < 0 ? 9.1 : -9.1, 1.4 + bodyH * 0.5, pz);
            hallG.add(col);
          });
          const roof1 = new THREE.Mesh(new THREE.ConeGeometry(16.8, 5.6, 4), innerHallRoofMat);
          roof1.rotation.y = Math.PI / 4;
          roof1.position.y = 1.4 + bodyH + 2.6;
          hallG.add(roof1);
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 2.2, 8), qingyunGoldMat);
          spire.position.y = 1.4 + bodyH + 6.1;
          hallG.add(spire);
          innerPlazaGroup.add(hallG);
          boxWalls.push({
            minX: bx - 10.2,
            maxX: bx + 10.2,
            minZ: bz - 12.2,
            maxZ: bz + 12.2,
            minY: 9.0,
            maxY: 32.0
          });
        });
      });
      scene.add(innerPlazaGroup);

      // 內門廣場東西圍牆與北側通往【核心四象 Boss 廣場】之宏偉仙門通道（中開 32m 大道！）
      boxWalls.push({ minX: -72, maxX: -66, minZ: -2324, maxZ: -2114, minY: 9.0, maxY: 32.0 });
      boxWalls.push({ minX: 66, maxX: 72, minZ: -2324, maxZ: -2114, minY: 9.0, maxY: 32.0 });
      boxWalls.push({ minX: -72, maxX: -16.5, minZ: -2326, maxZ: -2318, minY: 9.0, maxY: 32.0 });
      boxWalls.push({ minX: 16.5, maxX: 72, minZ: -2326, maxZ: -2318, minY: 9.0, maxY: 32.0 });

      // ----------------------------------------------------------------------
      // 5c. 【青雲宗・核心四象 Boss 廣場】(z: -2320 .. -2630, y = 10.0m)
      // 中央高台：守門傀儡｜西側宏偉二長老大殿（可步入挑戰二長老！）｜東側大長老大殿＆正北宗主大殿（暫不開放）
      // 三座大殿之間皆以高聳青雲城牆與角樓相連，並附玉石燈柱、古劍碑、仙松花壇細節！
      // ----------------------------------------------------------------------
      const bossPlazaGroup = new THREE.Group();
      function makeHallSignBoard(title, sub, width = 20, height = 5.0, subColor = '#ff7b6b') {
        const sc = document.createElement('canvas');
        sc.width = 512; sc.height = 140;
        const g = sc.getContext('2d');
        g.fillStyle = '#0e1e2b';
        g.fillRect(0, 0, 512, 140);
        g.strokeStyle = '#ffd966';
        g.lineWidth = 8;
        g.strokeRect(8, 8, 496, 124);
        g.fillStyle = '#ffe58f';
        g.font = 'bold 46px "PingFang TC", "Microsoft JhengHei", sans-serif';
        g.textAlign = 'center';
        g.fillText(title, 256, 66);
        g.fillStyle = subColor;
        g.font = 'bold 29px "PingFang TC", "Microsoft JhengHei", sans-serif';
        g.fillText(sub, 256, 114);
        const tex = new THREE.CanvasTexture(sc);
        return new THREE.Mesh(
          new THREE.PlaneGeometry(width, height),
          new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
        );
      }

      // 連接演武廣場與核心 Boss 廣場的【無門開闊玉道】(z: -2318 .. -2368)
      // 效能優化：整個核心 Boss 廣場與三座 4 倍大殿全採用低開銷 MeshLambertMaterial＋共享幾何＋獨立空間剔除群組！
      const bossJadeMat = new THREE.MeshLambertMaterial({ name: 'd:plaster', color: 0xb7cad4, emissive: 0x162834, emissiveIntensity: 0.22 });
      const bossRoofMat = new THREE.MeshLambertMaterial({ name: 'd:roof', color: 0x1d3b4c, emissive: 0x091a24, emissiveIntensity: 0.25 });
      const bossGoldMat = new THREE.MeshLambertMaterial({ name: 'd:metal', color: 0xe6bc4c, emissive: 0x5c3e08, emissiveIntensity: 0.32 });
      const bossFloorMat = new THREE.MeshLambertMaterial({ name: 'd:floor', color: 0x2b3d4b });
      const bossBridgeMat = new THREE.MeshLambertMaterial({ name: 'd:floor', color: 0x3b5263 });
      const roadMat = new THREE.MeshLambertMaterial({ name: 'd:floor', color: 0x455f70 });
      const golemPlatMat = new THREE.MeshLambertMaterial({ name: 'd:floor', color: 0x243746 });
      const pineLeafMat = new THREE.MeshLambertMaterial({ name: 'd:leaf', color: 0x1e5c45 });
      const pineTrunkMat = new THREE.MeshLambertMaterial({ name: 'd:wood', color: 0x4a3424 });

      const coreBridge = new THREE.Mesh(
        new THREE.BoxGeometry(34, 0.5, 52),
        bossBridgeMat
      );
      coreBridge.position.set(0, 9.86, -2344);
      bossPlazaGroup.add(coreBridge);
      const railGeo = new THREE.BoxGeometry(0.9, 1.2, 52);
      [-16.2, 16.2].forEach((bx) => {
        const rail = new THREE.Mesh(railGeo, bossGoldMat);
        rail.position.set(bx, 10.6, -2344);
        bossPlazaGroup.add(rail);
      });
      boxWalls.push({ minX: -20, maxX: -16.4, minZ: -2368, maxZ: -2322, minY: 9.0, maxY: 22.0 });
      boxWalls.push({ minX: 16.4, maxX: 20, minZ: -2368, maxZ: -2322, minY: 9.0, maxY: 22.0 });

      // 核心四象 Boss 廣場主地坪 (x: -246..246, z: -2366..-2704，全面涵蓋 4 倍面積超巨型三殿！)
      const bossPlazaFloor = new THREE.Mesh(
        new THREE.BoxGeometry(492, 0.55, 340),
        bossFloorMat
      );
      bossPlazaFloor.position.set(0, 9.84, -2535);
      bossPlazaGroup.add(bossPlazaFloor);

      // 十字金邊玉道（南北通宗主大殿、東西連二長老與大長老大殿）
      const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 224), roadMat);
      nsRoad.position.set(0, 10.12, -2476);
      const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(224, 0.14, 22), roadMat);
      ewRoad.position.set(0, 10.12, -2455);
      bossPlazaGroup.add(nsRoad, ewRoad);
      // 玉道兩側金邊飾條
      const nsTrimGeo = new THREE.BoxGeometry(0.45, 0.16, 206);
      [-10.3, 10.3].forEach((rx) => {
        const trim = new THREE.Mesh(nsTrimGeo, bossGoldMat);
        trim.position.set(rx, 10.14, -2468);
        bossPlazaGroup.add(trim);
      });
      const ewTrimGeo = new THREE.BoxGeometry(210, 0.16, 0.45);
      [-2444.7, -2465.3].forEach((rz) => {
        const trim = new THREE.Mesh(ewTrimGeo, bossGoldMat);
        trim.position.set(0, 10.14, rz);
        bossPlazaGroup.add(trim);
      });

      // 中央【守門傀儡決戰高台】(center: 0, -2455, r = 40m)
      const golemPlat = new THREE.Mesh(
        new THREE.CylinderGeometry(40, 43, 0.36, 32),
        golemPlatMat
      );
      golemPlat.position.set(QINGYUN_GOLEM_CENTER.x, 10.14, QINGYUN_GOLEM_CENTER.z);
      bossPlazaGroup.add(golemPlat);
      const golemOuterRing = new THREE.Mesh(
        new THREE.RingGeometry(38.4, 40.2, 40),
        new THREE.MeshBasicMaterial({ color: 0xffcf4d, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      golemOuterRing.rotation.x = -Math.PI / 2;
      golemOuterRing.position.set(QINGYUN_GOLEM_CENTER.x, 10.35, QINGYUN_GOLEM_CENTER.z);
      bossPlazaGroup.add(golemOuterRing);
      const golemInnerRing = new THREE.Mesh(
        new THREE.RingGeometry(15.5, 16.5, 32),
        new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
      );
      golemInnerRing.rotation.x = -Math.PI / 2;
      golemInnerRing.position.set(QINGYUN_GOLEM_CENTER.x, 10.36, QINGYUN_GOLEM_CENTER.z);
      bossPlazaGroup.add(golemInnerRing);

      // 8 座外圍玄金石柱＋12 盞玄玉靈燈＋4 座仙松花壇（全共享幾何降 VBO 綁定！）
      const lanternOrbMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xffe484 });
      const obGeo = new THREE.CylinderGeometry(0.95, 1.25, 14.5, 7);
      const obCapGeo = new THREE.OctahedronGeometry(1.1, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = QINGYUN_GOLEM_CENTER.x + Math.cos(a) * 41.5;
        const pz = QINGYUN_GOLEM_CENTER.z + Math.sin(a) * 41.5;
        const ob = new THREE.Mesh(obGeo, bossJadeMat);
        ob.position.set(px, 17.25, pz);
        const cap = new THREE.Mesh(obCapGeo, bossGoldMat);
        cap.position.set(px, 25.4, pz);
        bossPlazaGroup.add(ob, cap);
        obstacles.push({ x: px, z: pz, r: 1.45, camH: 15 });
      }
      // 十字大道兩側 12 座玄玉靈燈柱
      const postGeo = new THREE.CylinderGeometry(0.36, 0.48, 6.2, 7);
      const lampGeo = new THREE.OctahedronGeometry(0.68, 0);
      [[-13, -2386], [13, -2386], [-13, -2524], [13, -2524], [-58, -2441], [-58, -2469], [-78, -2441], [-78, -2469], [58, -2441], [58, -2469], [78, -2441], [78, -2469]].forEach(([lx, lz]) => {
        const post = new THREE.Mesh(postGeo, bossJadeMat);
        post.position.set(lx, 13.1, lz);
        const lamp = new THREE.Mesh(lampGeo, lanternOrbMat);
        lamp.position.set(lx, 16.7, lz);
        bossPlazaGroup.add(post, lamp);
      });
      // 廣場四隅 4 座仙松玉壇
      const planterGeo = new THREE.CylinderGeometry(5.2, 5.8, 1.4, 8);
      const trunkGeo = new THREE.CylinderGeometry(0.45, 0.72, 6.8, 6);
      const crown1Geo = new THREE.ConeGeometry(4.2, 4.6, 7);
      const crown2Geo = new THREE.ConeGeometry(3.0, 3.8, 7);
      [[-62, -2396], [62, -2396], [-62, -2514], [62, -2514]].forEach(([tx, tz]) => {
        const planter = new THREE.Mesh(planterGeo, bossJadeMat);
        planter.position.set(tx, 10.7, tz);
        const trunk = new THREE.Mesh(trunkGeo, pineTrunkMat);
        trunk.position.set(tx, 14.4, tz);
        const crown1 = new THREE.Mesh(crown1Geo, pineLeafMat);
        crown1.position.set(tx, 18.6, tz);
        const crown2 = new THREE.Mesh(crown2Geo, pineLeafMat);
        crown2.position.set(tx, 21.4, tz);
        bossPlazaGroup.add(planter, trunk, crown1, crown2);
        obstacles.push({ x: tx, z: tz, r: 5.2, camH: 14 });
      });

      // ── 連接三座宏偉大殿的【青雲核心城牆與角樓】──
      function addFortressWall(x1, z1, x2, z2, wallH = 18) {
        const len = Math.hypot(x2 - x1, z2 - z1);
        const cx = (x1 + x2) * 0.5, cz = (z1 + z2) * 0.5;
        const ang = Math.atan2(x2 - x1, z2 - z1);
        const wg = new THREE.Group();
        wg.position.set(cx, 10.0, cz);
        wg.rotation.y = ang;
        const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, wallH, len), bossJadeMat);
        body.position.y = wallH * 0.5;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.8, len + 0.6), bossRoofMat);
        cap.position.y = wallH + 0.9;
        const goldBand = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.7, len + 0.2), bossGoldMat);
        goldBand.position.y = wallH - 2.2;
        wg.add(body, cap, goldBand);
        bossPlazaGroup.add(wg);
      }
      const towerBaseGeo = new THREE.BoxGeometry(20, 38, 20);
      const towerRoofGeo = new THREE.ConeGeometry(18, 11, 4);
      const towerSpireGeo = new THREE.CylinderGeometry(0.32, 0.8, 4.4, 6);
      function addCornerWatchtower(tx, tz) {
        const tg = new THREE.Group();
        tg.position.set(tx, 10.0, tz);
        const base = new THREE.Mesh(towerBaseGeo, bossJadeMat);
        base.position.y = 19.0;
        const roof = new THREE.Mesh(towerRoofGeo, bossRoofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 43.2;
        const spire = new THREE.Mesh(towerSpireGeo, bossGoldMat);
        spire.position.y = 50.5;
        tg.add(base, roof, spire);
        bossPlazaGroup.add(tg);
      }
      // 西北高聳城牆（連接 4 倍巨型二長老大殿 ↔ 宗主大殿）＋ 西北角樓
      addFortressWall(-158, -2529, -158, -2594, 28);
      addFortressWall(-158, -2594, -76, -2594, 28);
      addCornerWatchtower(-158, -2594);
      // 東北高聳城牆（連接 4 倍巨型大長老大殿 ↔ 宗主大殿）＋ 東北角樓
      addFortressWall(158, -2529, 158, -2594, 28);
      addFortressWall(158, -2594, 76, -2594, 28);
      addCornerWatchtower(158, -2594);
      // 南側城牆翼段（連接左右巨殿至中央入口玉道）＋ 西南／東南角樓
      addFortressWall(-158, -2381, -158, -2364, 24);
      addFortressWall(-158, -2364, -18, -2364, 24);
      addCornerWatchtower(-158, -2364);
      addFortressWall(158, -2381, 158, -2364, 24);
      addFortressWall(158, -2364, 18, -2364, 24);
      addCornerWatchtower(158, -2364);

      // ── 左側開放超宏偉大殿：【青雲宗・二長老大殿】（面積 4 倍：140m × 148m！高度 2 倍：48m 挑高殿牆！獨立群組加速剔除！）──
      const seG = new THREE.Group();
      seG.position.set(QINGYUN_SECOND_ELDER_CENTER.x, 10.0, QINGYUN_SECOND_ELDER_CENTER.z);
      const seFloor = new THREE.Mesh(new THREE.BoxGeometry(140, 0.4, 148), new THREE.MeshLambertMaterial({ color: 0x1a2634 }));
      seFloor.position.y = 0.14;
      const seCarpet = new THREE.Mesh(new THREE.BoxGeometry(130, 0.08, 28), new THREE.MeshLambertMaterial({ color: 0x6b1723 }));
      seCarpet.position.y = 0.36;
      const seCarpetTrimGeo = new THREE.BoxGeometry(130, 0.1, 0.7);
      [-14.4, 14.4].forEach((cz) => {
        const cTrim = new THREE.Mesh(seCarpetTrimGeo, bossGoldMat);
        cTrim.position.set(0, 0.38, cz);
        seG.add(cTrim);
      });
      const seFloorRing1 = new THREE.Mesh(new THREE.RingGeometry(33.0, 35.0, 44), new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.58, side: THREE.DoubleSide }));
      seFloorRing1.rotation.x = -Math.PI / 2; seFloorRing1.position.y = 0.42;
      const seFloorRing2 = new THREE.Mesh(new THREE.RingGeometry(20.0, 21.2, 36), new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.48, side: THREE.DoubleSide }));
      seFloorRing2.rotation.x = -Math.PI / 2; seFloorRing2.position.y = 0.43;
      seG.add(seFloor, seCarpet, seFloorRing1, seFloorRing2);

      // 西側超宏偉【二長老劍尊寶座高台】＋背後巨型金雕萬劍屏風！
      const dais1 = new THREE.Mesh(new THREE.BoxGeometry(20, 1.6, 48), bossJadeMat);
      dais1.position.set(-54, 0.9, 0);
      const dais2 = new THREE.Mesh(new THREE.BoxGeometry(14, 1.6, 34), bossGoldMat);
      dais2.position.set(-58, 2.5, 0);
      const throneBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 24, 30), new THREE.MeshLambertMaterial({ color: 0x132436 }));
      throneBack.position.set(-64.5, 15.2, 0);
      const throneFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 25.5, 32), bossGoldMat);
      throneFrame.position.set(-65.2, 15.2, 0);
      const throneSword = new THREE.Mesh(new THREE.BoxGeometry(0.6, 20.5, 2.4), bossGoldMat);
      throneSword.position.set(-63.4, 15.6, 0);
      const throneGuard = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 8.6), bossGoldMat);
      throneGuard.position.set(-63.4, 9.2, 0);
      seG.add(dais1, dais2, throneFrame, throneBack, throneSword, throneGuard);

      // 三面 48m 挑高玄玉實牆（西/北/南）＋ 東側左右門翼牆（中留 36m 寬 × 28m 高宏偉敞開大門！）
      const seWallH = 48;
      const seWestW = new THREE.Mesh(new THREE.BoxGeometry(4.2, seWallH, 150), bossJadeMat);
      seWestW.position.set(-69.5, seWallH * 0.5, 0);
      const seNSWallGeo = new THREE.BoxGeometry(142, seWallH, 4.2);
      const seNorthW = new THREE.Mesh(seNSWallGeo, bossJadeMat);
      seNorthW.position.set(0, seWallH * 0.5, -73.5);
      const seSouthW = new THREE.Mesh(seNSWallGeo, bossJadeMat);
      seSouthW.position.set(0, seWallH * 0.5, 73.5);
      const seWingGeo = new THREE.BoxGeometry(4.2, seWallH, 56);
      const seEastWingN = new THREE.Mesh(seWingGeo, bossJadeMat);
      seEastWingN.position.set(69.5, seWallH * 0.5, -46.0);
      const seEastWingS = new THREE.Mesh(seWingGeo, bossJadeMat);
      seEastWingS.position.set(69.5, seWallH * 0.5, 46.0);
      const seEastLintel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 20, 40), bossJadeMat);
      seEastLintel.position.set(69.5, 38.0, 0);
      seG.add(seWestW, seNorthW, seSouthW, seEastWingN, seEastWingS, seEastLintel);

      // 殿內 12 根 48m 盤金通天大柱＋懸掛古玉仙燈＋牆側 8 座巨型金焰鼎爐（全共享幾何！）
      const brazierFlameMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xffb833 });
      const seColGeo = new THREE.CylinderGeometry(1.5, 1.85, seWallH, 8);
      const seColBaseGeo = new THREE.CylinderGeometry(2.4, 2.7, 1.8, 8);
      const seLanternGeo = new THREE.OctahedronGeometry(1.45, 0);
      [[-48, -56], [-48, 56], [-24, -56], [-24, 56], [0, -56], [0, 56], [24, -56], [24, 56], [48, -56], [48, 56], [62, -22], [62, 22]].forEach(([px, pz]) => {
        const col = new THREE.Mesh(seColGeo, bossGoldMat);
        col.position.set(px, seWallH * 0.5, pz);
        const colBase = new THREE.Mesh(seColBaseGeo, bossJadeMat);
        colBase.position.set(px, 0.9, pz);
        const lantern = new THREE.Mesh(seLanternGeo, lanternOrbMat);
        lantern.position.set(px, 28.0, pz < 0 ? pz + 3.6 : pz - 3.6);
        seG.add(col, colBase, lantern);
      });
      const seBowlGeo = new THREE.CylinderGeometry(2.1, 1.3, 2.8, 7);
      const seFlameGeo = new THREE.ConeGeometry(1.45, 3.8, 6);
      [[-36, -64], [-12, -64], [12, -64], [36, -64], [-36, 64], [-12, 64], [12, 64], [36, 64]].forEach(([bx, bz]) => {
        const bowl = new THREE.Mesh(seBowlGeo, bossGoldMat);
        bowl.position.set(bx, 2.0, bz);
        const fl = new THREE.Mesh(seFlameGeo, brazierFlameMat);
        fl.position.set(bx, 4.8, bz);
        seG.add(bowl, fl);
      });
      // 48m 高挑青瓦重簷宏偉大殿屋頂（總高達 90m！）
      const seRoofEave = new THREE.Mesh(new THREE.BoxGeometry(154, 3.6, 162), bossRoofMat);
      seRoofEave.position.y = seWallH + 1.8;
      const seRoofPeak = new THREE.Mesh(new THREE.ConeGeometry(108, 32, 4), bossRoofMat);
      seRoofPeak.rotation.y = Math.PI / 4;
      seRoofPeak.position.y = seWallH + 19.6;
      seG.add(seRoofEave, seRoofPeak);
      // 門前超巨型金匾：「青雲宗・二長老大殿（⚔️ 萬法劍陣・可進入挑戰）」
      const seSign = makeHallSignBoard('青雲宗・二長老大殿', '⚔️ 萬法劍陣・步入大殿挑戰二長老', 36, 7.6, '#6effdf');
      seSign.rotation.y = Math.PI / 2;
      seSign.position.set(72.2, 34.0, 0);
      seG.add(seSign);
      scene.add(seG);
      // 二長老大殿 4 倍面積實心牆碰撞（東側 z: -2473..-2437 完全敞開！）
      boxWalls.push({ minX: -234, maxX: -230, minZ: -2531, maxZ: -2379, minY: 9.0, maxY: 64.0 });
      boxWalls.push({ minX: -234, maxX: -90, minZ: -2531, maxZ: -2527, minY: 9.0, maxY: 64.0 });
      boxWalls.push({ minX: -234, maxX: -90, minZ: -2383, maxZ: -2379, minY: 9.0, maxY: 64.0 });
      boxWalls.push({ minX: -94, maxX: -89.5, minZ: -2531, maxZ: -2473.5, minY: 9.0, maxY: 64.0 });
      boxWalls.push({ minX: -94, maxX: -89.5, minZ: -2436.5, maxZ: -2379, minY: 9.0, maxY: 64.0 });

      // 輔助建構【4 倍面積・2 倍高度】大長老大殿＆宗主大殿（獨立頂層群組，進入二長老大殿時自動隱藏！）
      const sealedBarrierMat = new THREE.MeshBasicMaterial({
        color: 0xff6b4a,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      function buildSealedBossHall(cx, cz, rotY, title, isMaster = false) {
        const hg = new THREE.Group();
        hg.position.set(cx, 10.0, cz);
        hg.rotation.y = rotY;
        const w = isMaster ? 156 : 140;
        const d = isMaster ? 104 : 140;
        const h = isMaster ? 56 : 48;
        const base = new THREE.Mesh(new THREE.BoxGeometry(w + 14, 3.4, d + 14), bossJadeMat);
        base.position.y = 1.7;
        hg.add(base);
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bossJadeMat);
        body.position.y = 3.4 + h * 0.5;
        hg.add(body);
        const roof1 = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, isMaster ? 28 : 26, 4), bossRoofMat);
        roof1.rotation.y = Math.PI / 4;
        roof1.position.y = 3.4 + h + (isMaster ? 13.5 : 12.5);
        hg.add(roof1);
        if (isMaster) {
          const roof2 = new THREE.Mesh(new THREE.ConeGeometry(w * 0.48, 20.0, 4), bossGoldMat);
          roof2.rotation.y = Math.PI / 4;
          roof2.position.y = 3.4 + h + 31.0;
          hg.add(roof2);
        }
        const pSpan = isMaster ? 44 : 36;
        const hColGeo = new THREE.CylinderGeometry(1.4, 1.75, h, 7);
        [-pSpan, -pSpan * 0.45, pSpan * 0.45, pSpan].forEach((px) => {
          const col = new THREE.Mesh(hColGeo, bossGoldMat);
          col.position.set(px, 3.4 + h * 0.5, d * 0.5 + 3.0);
          hg.add(col);
        });
        const sealVeil = new THREE.Mesh(new THREE.PlaneGeometry(pSpan * 1.9, h * 0.82), sealedBarrierMat);
        sealVeil.position.set(0, 3.4 + h * 0.42, d * 0.5 + 3.8);
        hg.add(sealVeil);
        const sign = makeHallSignBoard(title, '🔒 暫不開放（後續版本解鎖）', isMaster ? 44 : 36, isMaster ? 9.2 : 7.6);
        sign.position.set(0, 3.4 + h * 0.72, d * 0.5 + 4.5);
        hg.add(sign);
        scene.add(hg);
        return hg;
      }

      // ── 東側開放超宏偉大殿：【青雲宗・大長老大殿】（赤焰丹火風格 · 4 倍面積 140m × 148m · 2 倍高度 48m · 含可砸破與靈力修復穹頂！）──
      const feG = new THREE.Group();
      feG.position.set(QINGYUN_FIRST_ELDER_CENTER.x, 10.0, QINGYUN_FIRST_ELDER_CENTER.z);
      const feCrimsonWallMat = new THREE.MeshLambertMaterial({ name: 'd:plaster', color: 0x3b1f22, emissive: 0x1c0808, emissiveIntensity: 0.24 });
      const feFloorMat = new THREE.MeshLambertMaterial({ name: 'd:floor', color: 0x221618 });
      const feCarpetMat = new THREE.MeshLambertMaterial({ name: 'd:cloth', color: 0x8c1d18 });
      const feRoofMat = new THREE.MeshLambertMaterial({ name: 'd:roof', color: 0x421514, emissive: 0x1a0605, emissiveIntensity: 0.25 });
      const feFloor = new THREE.Mesh(new THREE.BoxGeometry(140, 0.4, 148), feFloorMat);
      feFloor.position.y = 0.14;
      const feCarpet = new THREE.Mesh(new THREE.BoxGeometry(130, 0.08, 28), feCarpetMat);
      feCarpet.position.y = 0.36;
      [-14.4, 14.4].forEach((cz) => {
        const cTrim = new THREE.Mesh(seCarpetTrimGeo, bossGoldMat);
        cTrim.position.set(0, 0.38, cz);
        feG.add(cTrim);
      });
      const feFloorRing1 = new THREE.Mesh(new THREE.RingGeometry(33.0, 35.4, 44), new THREE.MeshBasicMaterial({ color: 0xff6220, transparent: true, opacity: 0.62, side: THREE.DoubleSide }));
      feFloorRing1.rotation.x = -Math.PI / 2; feFloorRing1.position.y = 0.42;
      const feFloorRing2 = new THREE.Mesh(new THREE.RingGeometry(20.0, 21.4, 36), new THREE.MeshBasicMaterial({ color: 0xffcf40, transparent: true, opacity: 0.52, side: THREE.DoubleSide }));
      feFloorRing2.rotation.x = -Math.PI / 2; feFloorRing2.position.y = 0.43;
      feG.add(feFloor, feCarpet, feFloorRing1, feFloorRing2);

      // 東側超宏偉【大長老赤焰丹尊寶座高台】＋背後烈日炎輪巨型金屏風！
      const feDais1 = new THREE.Mesh(new THREE.BoxGeometry(20, 1.6, 48), feCrimsonWallMat);
      feDais1.position.set(54, 0.9, 0);
      const feDais2 = new THREE.Mesh(new THREE.BoxGeometry(14, 1.6, 34), bossGoldMat);
      feDais2.position.set(58, 2.5, 0);
      const feThroneFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 25.5, 32), bossGoldMat);
      feThroneFrame.position.set(65.2, 15.2, 0);
      const feThroneBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 24, 30), feRoofMat);
      feThroneBack.position.set(64.5, 15.2, 0);
      const feSunRing = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.75, 8, 24), new THREE.MeshBasicMaterial({ color: 0xff7b29 }));
      feSunRing.rotation.y = Math.PI / 2;
      feSunRing.position.set(63.2, 16.5, 0);
      feG.add(feDais1, feDais2, feThroneFrame, feThroneBack, feSunRing);

      // 三面 48m 挑高赤金實牆（東/北/南）＋ 西側左右門翼牆（中留 36m 寬 × 28m 高宏偉敞開大門！）
      const feEastW = new THREE.Mesh(new THREE.BoxGeometry(4.2, seWallH, 150), feCrimsonWallMat);
      feEastW.position.set(69.5, seWallH * 0.5, 0);
      const feNorthW = new THREE.Mesh(seNSWallGeo, feCrimsonWallMat);
      feNorthW.position.set(0, seWallH * 0.5, -73.5);
      const feSouthW = new THREE.Mesh(seNSWallGeo, feCrimsonWallMat);
      feSouthW.position.set(0, seWallH * 0.5, 73.5);
      const feWestWingN = new THREE.Mesh(seWingGeo, feCrimsonWallMat);
      feWestWingN.position.set(-69.5, seWallH * 0.5, -46.0);
      const feWestWingS = new THREE.Mesh(seWingGeo, feCrimsonWallMat);
      feWestWingS.position.set(-69.5, seWallH * 0.5, 46.0);
      const feWestLintel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 20, 40), feCrimsonWallMat);
      feWestLintel.position.set(-69.5, 38.0, 0);
      feG.add(feEastW, feNorthW, feSouthW, feWestWingN, feWestWingS, feWestLintel);

      // 殿內 12 根 48m 炎金大柱＋懸掛赤焰仙燈＋牆側 8 座巨型烈火鼎爐（全共享幾何！）
      const feLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xff6e2b });
      [[-48, -56], [-48, 56], [-24, -56], [-24, 56], [0, -56], [0, 56], [24, -56], [24, 56], [48, -56], [48, 56], [-62, -22], [-62, 22]].forEach(([px, pz]) => {
        const col = new THREE.Mesh(seColGeo, bossGoldMat);
        col.position.set(px, seWallH * 0.5, pz);
        const colBase = new THREE.Mesh(seColBaseGeo, feCrimsonWallMat);
        colBase.position.set(px, 0.9, pz);
        const lantern = new THREE.Mesh(seLanternGeo, feLanternMat);
        lantern.position.set(px, 28.0, pz < 0 ? pz + 3.6 : pz - 3.6);
        feG.add(col, colBase, lantern);
      });
      [[-36, -64], [-12, -64], [12, -64], [36, -64], [-36, 64], [-12, 64], [12, 64], [36, 64]].forEach(([bx, bz]) => {
        const bowl = new THREE.Mesh(seBowlGeo, bossGoldMat);
        bowl.position.set(bx, 2.0, bz);
        const fl = new THREE.Mesh(seFlameGeo, brazierFlameMat);
        fl.position.set(bx, 4.8, bz);
        feG.add(bowl, fl);
      });

      // 大長老大殿【可砸破＆靈力修復屋頂系統】（施放地火流星時直接砸穿破洞，隨後靈力法陣綻放修復！）
      const feCeilingIntact = new THREE.Group();
      const feRoofEave = new THREE.Mesh(new THREE.BoxGeometry(154, 3.6, 162), feRoofMat);
      feRoofEave.position.y = seWallH + 1.8;
      const feRoofPeak = new THREE.Mesh(new THREE.ConeGeometry(108, 32, 4), feRoofMat);
      feRoofPeak.rotation.y = Math.PI / 4;
      feRoofPeak.position.y = seWallH + 19.6;
      feCeilingIntact.add(feRoofEave, feRoofPeak);
      feG.add(feCeilingIntact);

      const feCeilingBroken = new THREE.Group();
      // 四塊殘留屋頂邊緣（中央空出 72m×72m 超巨大焦黑破口，迎接 5 倍面積末日地火流星直穿穹頂！）
      const feBrokenN = new THREE.Mesh(new THREE.BoxGeometry(154, 3.6, 42), feRoofMat); feBrokenN.position.set(0, seWallH + 1.8, -60);
      const feBrokenS = new THREE.Mesh(new THREE.BoxGeometry(154, 3.6, 42), feRoofMat); feBrokenS.position.set(0, seWallH + 1.8, 60);
      const feBrokenW = new THREE.Mesh(new THREE.BoxGeometry(38, 3.6, 78), feRoofMat); feBrokenW.position.set(-58, seWallH + 1.8, 0);
      const feBrokenE = new THREE.Mesh(new THREE.BoxGeometry(38, 3.6, 78), feRoofMat); feBrokenE.position.set(58, seWallH + 1.8, 0);
      const feHoleRim = new THREE.Mesh(
        new THREE.TorusGeometry(37.5, 2.4, 6, 24),
        new THREE.MeshBasicMaterial({ color: 0xff5a18 })
      );
      feHoleRim.rotation.x = Math.PI / 2;
      feHoleRim.position.set(0, seWallH + 0.8, 0);
      feCeilingBroken.add(feBrokenN, feBrokenS, feBrokenW, feBrokenE, feHoleRim);
      feCeilingBroken.visible = false;
      feG.add(feCeilingBroken);

      // 靈力修復天花板法陣光幕（修復中亮起青金法印收攏癒合！）
      const feRepairSeal = new THREE.Mesh(
        new THREE.CircleGeometry(40, 36),
        new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.76, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      feRepairSeal.rotation.x = Math.PI / 2;
      feRepairSeal.position.set(0, seWallH + 0.4, 0);
      feRepairSeal.visible = false;
      feG.add(feRepairSeal);

      const feSign = makeHallSignBoard('青雲宗・大長老大殿', '🔥 預判未來・步入大殿挑戰大長老', 36, 7.6, '#ff9944');
      feSign.rotation.y = -Math.PI / 2;
      feSign.position.set(-72.2, 34.0, 0);
      feG.add(feSign);
      scene.add(feG);
      const firstElderHallGroup = feG;
      scene.userData.secondElderHallGroup = seG;
      scene.userData.feCeilingIntact = feCeilingIntact;
      scene.userData.feCeilingBroken = feCeilingBroken;
      scene.userData.feRepairSeal = feRepairSeal;

      // 大長老大殿 4 倍面積實心牆碰撞（西側 z: -2473..-2437 完全敞開！）
      boxWalls.push({ minX: 230, maxX: 234, minZ: -2531, maxZ: -2379, minY: 9.0, maxY: 64.0 });
      boxWalls.push({ minX: 90, maxX: 234, minZ: -2531, maxZ: -2527, minY: 9.0, maxY: 64.0 });
      boxWalls.push({ minX: 90, maxX: 234, minZ: -2383, maxZ: -2379, minY: 9.0, maxY: 64.0 });
      boxWalls.push({ minX: 89.5, maxX: 94, minZ: -2531, maxZ: -2473.5, minY: 9.0, maxY: 64.0 });
      boxWalls.push({ minX: 89.5, maxX: 94, minZ: -2436.5, maxZ: -2379, minY: 9.0, maxY: 64.0 });

      // ── 正北開放至高大殿：【青雲宗・宗主大殿】（區域守關：宗主玄機子！156m × 104m × 56m 雙層金頂帝殿，南側 40m 寬敞開大門！）──
      const smG = new THREE.Group();
      smG.position.set(QINGYUN_SECT_MASTER_CENTER.x, 10.0, QINGYUN_SECT_MASTER_CENTER.z);
      const smWallH = 56;
      const smWallMat = new THREE.MeshLambertMaterial({ name: 'd:plaster', color: 0x162436, emissive: 0x091322, emissiveIntensity: 0.3 });
      const smFloorMat = new THREE.MeshLambertMaterial({ name: 'd:floor', color: 0x121b28 });
      const smCarpetMat = new THREE.MeshLambertMaterial({ name: 'd:cloth', color: 0x5c1428 });
      const smRoofMat = new THREE.MeshLambertMaterial({ name: 'd:roof', color: 0x1a2f44, emissive: 0x0a1826, emissiveIntensity: 0.28 });

      const smFloor = new THREE.Mesh(new THREE.BoxGeometry(156, 0.4, 104), smFloorMat);
      smFloor.position.y = 0.14;
      const smCarpet = new THREE.Mesh(new THREE.BoxGeometry(30, 0.08, 96), smCarpetMat);
      smCarpet.position.y = 0.36;
      const smCarpetTrimGeo = new THREE.BoxGeometry(0.75, 0.1, 96);
      [-15.4, 15.4].forEach((cx) => {
        const ct = new THREE.Mesh(smCarpetTrimGeo, bossGoldMat);
        ct.position.set(cx, 0.38, 0);
        smG.add(ct);
      });
      // 中央【劍火雙絕太極玄環】
      const smRingOuter = new THREE.Mesh(new THREE.RingGeometry(32.0, 34.4, 48), new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
      smRingOuter.rotation.x = -Math.PI / 2; smRingOuter.position.y = 0.42;
      const smRingFire = new THREE.Mesh(new THREE.RingGeometry(21.0, 22.8, 36, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.68, side: THREE.DoubleSide }));
      smRingFire.rotation.x = -Math.PI / 2; smRingFire.position.y = 0.44;
      const smRingSword = new THREE.Mesh(new THREE.RingGeometry(21.0, 22.8, 36, 1, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.68, side: THREE.DoubleSide }));
      smRingSword.rotation.x = -Math.PI / 2; smRingSword.position.y = 0.44;
      smG.add(smFloor, smCarpet, smRingOuter, smRingFire, smRingSword);

      // 北側至高【玄機宗主玉座高台】＋ 劍火雙絕巨型屏風（與北側封印巨門同組，一拳轟爆後一併化為漫天碎石露出無盡沙海！）
      const smDais1 = new THREE.Mesh(new THREE.BoxGeometry(56, 1.8, 18), smWallMat);
      smDais1.position.set(0, 0.9, -40);
      const smDais2 = new THREE.Mesh(new THREE.BoxGeometry(38, 1.6, 12), bossGoldMat);
      smDais2.position.set(0, 2.6, -42);
      const smScreenFrame = new THREE.Mesh(new THREE.BoxGeometry(40, 28, 2.2), bossGoldMat);
      smScreenFrame.position.set(0, 17.0, -47.5);
      const smScreenBody = new THREE.Mesh(new THREE.BoxGeometry(37, 26, 1.8), smRoofMat);
      smScreenBody.position.set(0, 17.0, -46.8);
      const smEmblemFire = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.65, 8, 22), new THREE.MeshBasicMaterial({ color: 0xff6218 }));
      smEmblemFire.position.set(-9.5, 17.5, -45.5);
      const smEmblemSword = new THREE.Mesh(new THREE.BoxGeometry(1.8, 19.5, 0.6), new THREE.MeshBasicMaterial({ color: 0x6effdf }));
      smEmblemSword.position.set(9.5, 17.5, -45.5);
      const smEmblemGuard = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 0.7), bossGoldMat);
      smEmblemGuard.position.set(9.5, 12.2, -45.4);
      smG.add(smDais1, smDais2);

      // 三面 56m 挑高皇城實牆（北側留 36m 寬北出沙海至高拱門，擊敗宗主後自動開啟！／西／東）＋ 南側左右門翼牆
      const smNorthWingGeo = new THREE.BoxGeometry(60, smWallH, 4.2);
      const smNorthW = new THREE.Mesh(smNorthWingGeo, smWallMat); smNorthW.position.set(-48, smWallH * 0.5, -51.5);
      const smNorthE = new THREE.Mesh(smNorthWingGeo, smWallMat); smNorthE.position.set(48, smWallH * 0.5, -51.5);
      const smNorthLintel = new THREE.Mesh(new THREE.BoxGeometry(40, 26, 4.6), smWallMat);
      smNorthLintel.position.set(0, 43.0, -51.5);
      // 宗主大殿北側巨型可轟爛石金封印大門＋劍火屏風（擊敗宗主後由玩家一拳全數轟碎！）
      const smBackGateIntactGroup = new THREE.Group();
      smBackGateIntactGroup.add(smScreenFrame, smScreenBody, smEmblemFire, smEmblemSword, smEmblemGuard);
      const smGateDoorL = new THREE.Mesh(new THREE.BoxGeometry(17.8, 30, 3.6), smWallMat);
      smGateDoorL.position.set(-9.1, 15.0, -51.5);
      const smGateDoorR = new THREE.Mesh(new THREE.BoxGeometry(17.8, 30, 3.6), smWallMat);
      smGateDoorR.position.set(9.1, 15.0, -51.5);
      const smGateGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(36.2, 1.8, 4.2), bossGoldMat);
      smGateGoldTrim.position.set(0, 15.0, -51.5);
      const smGateGoldV = new THREE.Mesh(new THREE.BoxGeometry(1.8, 30, 4.2), bossGoldMat);
      smGateGoldV.position.set(0, 15.0, -51.5);
      const smGateSealRing = new THREE.Mesh(
        new THREE.TorusGeometry(6.8, 0.55, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      smGateSealRing.position.set(0, 15.0, -49.2);
      const smBackGateVeil = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 30),
        new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      smBackGateVeil.position.set(0, 15.0, -49.4);
      smBackGateIntactGroup.add(smGateDoorL, smGateDoorR, smGateGoldTrim, smGateGoldV, smGateSealRing, smBackGateVeil);

      // 轟爛後的殘骸碎石群（大門被一拳擊碎後顯現！）
      const smBackGateBrokenGroup = new THREE.Group();
      const rubbleGeo = new THREE.DodecahedronGeometry(1.6, 0);
      [[-17, -53, 1.4], [-14, -56, 1.1], [17, -53, 1.3], [14, -57, 1.0], [-19, -49, 1.2], [19, -49, 1.25], [-12, -60, 0.9], [11, -61, 0.95]].forEach(([rx, rz, sc], idx) => {
        const rb = new THREE.Mesh(rubbleGeo, idx % 3 === 0 ? bossGoldMat : smWallMat);
        rb.position.set(rx, 1.1 * sc, rz);
        rb.scale.set(sc * 1.2, sc * 0.75, sc);
        rb.rotation.set(idx * 0.6, idx * 0.9, idx * 0.4);
        smBackGateBrokenGroup.add(rb);
      });
      smBackGateBrokenGroup.visible = false;

      const smBackSign = makeHallSignBoard('北出宗門・無盡沙海', '🏜️ 擊敗宗主後一拳轟開通往西漠沙海古道', 36, 7.2, '#ffe066');
      smBackSign.position.set(0, 34.0, -48.6);
      smBackSign.rotation.y = 0;
      const smSideWGeo = new THREE.BoxGeometry(4.2, smWallH, 106);
      const smWestW = new THREE.Mesh(smSideWGeo, smWallMat); smWestW.position.set(-77.5, smWallH * 0.5, 0);
      const smEastW = new THREE.Mesh(smSideWGeo, smWallMat); smEastW.position.set(77.5, smWallH * 0.5, 0);
      const smSouthWingGeo = new THREE.BoxGeometry(58, smWallH, 4.2);
      const smSouthW = new THREE.Mesh(smSouthWingGeo, smWallMat); smSouthW.position.set(-49, smWallH * 0.5, 51.5);
      const smSouthE = new THREE.Mesh(smSouthWingGeo, smWallMat); smSouthE.position.set(49, smWallH * 0.5, 51.5);
      const smSouthLintel = new THREE.Mesh(new THREE.BoxGeometry(44, 26, 4.6), smWallMat);
      smSouthLintel.position.set(0, 43.0, 51.5);
      smG.add(smNorthW, smNorthE, smNorthLintel, smBackGateIntactGroup, smBackGateBrokenGroup, smBackSign, smWestW, smEastW, smSouthW, smSouthE, smSouthLintel);
      scene.userData.smBackGateIntactGroup = smBackGateIntactGroup;
      scene.userData.smBackGateBrokenGroup = smBackGateBrokenGroup;
      scene.userData.smBackGateVeil = smBackGateVeil;

      // 殿內 12 根 56m 盤龍金柱＋雙色仙燈＋8 座至高炎金鼎爐
      const smColGeo = new THREE.CylinderGeometry(1.65, 2.0, smWallH, 8);
      const smCyanLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0x6effdf });
      [[-58, -36], [58, -36], [-58, -12], [58, -12], [-58, 12], [58, 12], [-58, 36], [58, 36], [-24, -36], [24, -36], [-24, 38], [24, 38]].forEach(([px, pz], idx) => {
        const col = new THREE.Mesh(smColGeo, bossGoldMat);
        col.position.set(px, smWallH * 0.5, pz);
        const base = new THREE.Mesh(seColBaseGeo, smWallMat);
        base.position.set(px, 0.9, pz);
        const lan = new THREE.Mesh(seLanternGeo, idx % 2 === 0 ? feLanternMat : smCyanLanternMat);
        lan.position.set(px < 0 ? px + 3.6 : px - 3.6, 32.0, pz);
        smG.add(col, base, lan);
      });
      [[-42, -38], [42, -38], [-42, -12], [42, -12], [-42, 14], [42, 14], [-42, 38], [42, 38]].forEach(([bx, bz]) => {
        const bowl = new THREE.Mesh(seBowlGeo, bossGoldMat); bowl.position.set(bx, 2.0, bz);
        const fl = new THREE.Mesh(seFlameGeo, brazierFlameMat); fl.position.set(bx, 4.8, bz);
        smG.add(bowl, fl);
      });
      // 雙層帝王金頂（總高達 106m！支援【地火流星】砸破金頂 → 靈力修復！）
      const smCeilingIntact = new THREE.Group();
      const smRoofEave = new THREE.Mesh(new THREE.BoxGeometry(170, 4.0, 118), smRoofMat);
      smRoofEave.position.y = smWallH + 2.0;
      const smRoof1 = new THREE.Mesh(new THREE.ConeGeometry(116, 28, 4), smRoofMat);
      smRoof1.rotation.y = Math.PI / 4; smRoof1.position.y = smWallH + 17.5;
      const smRoof2 = new THREE.Mesh(new THREE.ConeGeometry(72, 22, 4), bossGoldMat);
      smRoof2.rotation.y = Math.PI / 4; smRoof2.position.y = smWallH + 36.5;
      smCeilingIntact.add(smRoofEave, smRoof1, smRoof2);
      smG.add(smCeilingIntact);

      const smCeilingBroken = new THREE.Group();
      const smBrokenRim1 = new THREE.Mesh(new THREE.BoxGeometry(170, 4.0, 32), smRoofMat);
      smBrokenRim1.position.set(0, smWallH + 2.0, -43);
      const smBrokenRim2 = new THREE.Mesh(new THREE.BoxGeometry(170, 4.0, 32), smRoofMat);
      smBrokenRim2.position.set(0, smWallH + 2.0, 43);
      const smBrokenRim3 = new THREE.Mesh(new THREE.BoxGeometry(46, 4.0, 56), smRoofMat);
      smBrokenRim3.position.set(-62, smWallH + 2.0, 0);
      const smBrokenRim4 = new THREE.Mesh(new THREE.BoxGeometry(46, 4.0, 56), smRoofMat);
      smBrokenRim4.position.set(62, smWallH + 2.0, 0);
      const smHoleGlow = new THREE.Mesh(
        new THREE.RingGeometry(24, 34, 24),
        new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
      );
      smHoleGlow.rotation.x = -Math.PI / 2;
      smHoleGlow.position.y = smWallH + 0.5;
      smCeilingBroken.add(smBrokenRim1, smBrokenRim2, smBrokenRim3, smBrokenRim4, smHoleGlow);
      smCeilingBroken.visible = false;
      smG.add(smCeilingBroken);

      const smRepairSeal = new THREE.Mesh(
        new THREE.RingGeometry(8, 36, 32),
        new THREE.MeshBasicMaterial({ color: 0x6effdf, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      smRepairSeal.rotation.x = -Math.PI / 2;
      smRepairSeal.position.y = smWallH + 1.0;
      smRepairSeal.visible = false;
      smG.add(smRepairSeal);

      scene.userData.smCeilingIntact = smCeilingIntact;
      scene.userData.smCeilingBroken = smCeilingBroken;
      scene.userData.smRepairSeal = smRepairSeal;

      const smSign = makeHallSignBoard('青雲宗・宗主大殿', '👑 區域守關・宗主玄機子（劍火雙絕）', 44, 9.2, '#ffe066');
      smSign.position.set(0, 36.0, 54.4);
      smG.add(smSign);
      scene.add(smG);
      const sectMasterHallGroup = smG;

      // 宗主大殿實心牆碰撞（南側 x: -20..+20 敞開；北側 x: -18..+18 擊敗宗主後解封直通無盡沙海！）
      boxWalls.push({ minX: -80, maxX: -18.5, minZ: -2690, maxZ: -2686, minY: 9.0, maxY: 72.0 });
      boxWalls.push({ minX: 18.5, maxX: 80, minZ: -2690, maxZ: -2686, minY: 9.0, maxY: 72.0 });
      boxWalls.push({ minX: -18.5, maxX: 18.5, minZ: -2690, maxZ: -2686, minY: 9.0, maxY: 72.0, tag: 'sect_master_back_gate', active: true });
      boxWalls.push({ minX: -80, maxX: -76, minZ: -2690, maxZ: -2582, minY: 9.0, maxY: 72.0 });
      boxWalls.push({ minX: 76, maxX: 80, minZ: -2690, maxZ: -2582, minY: 9.0, maxY: 72.0 });
      boxWalls.push({ minX: -80, maxX: -20.5, minZ: -2586, maxZ: -2582, minY: 9.0, maxY: 72.0 });
      boxWalls.push({ minX: 20.5, maxX: 80, minZ: -2586, maxZ: -2582, minY: 9.0, maxY: 72.0 });
      scene.userData.firstElderHallGroup = firstElderHallGroup;
      scene.userData.sectMasterHallGroup = sectMasterHallGroup;
      scene.userData.innerPlazaGroup = innerPlazaGroup;

      // ----------------------------------------------------------------------
      // 5e. 【第四域・西漠罪土】(z: -2688 .. -4180, y = 6.0m)
      //     ① 純淨開闊無盡沙海（小沙堆＋風蝕沙柱，預留乾淨空間）
      //     ② 放大 5 倍面積的精細【無主之城】(336m × 290m, 精緻沙屋街市、城牆垛口、中央商鋪！)
      // ----------------------------------------------------------------------
      const desertRegionGroup = new THREE.Group();
      function _makeDesertSandTex() {
        const dc = document.createElement('canvas');
        dc.width = dc.height = 512;
        const dg = dc.getContext('2d');
        dg.fillStyle = '#c99752';
        dg.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 14) {
          dg.strokeStyle = y % 28 === 0 ? 'rgba(236, 206, 148, 0.1)' : 'rgba(138, 96, 56, 0.09)';
          dg.lineWidth = 4;
          dg.beginPath();
          for (let x = 0; x <= 512; x += 32) {
            const wy = y + Math.sin(x * 0.035 + y * 0.08) * 5;
            if (x === 0) dg.moveTo(x, wy); else dg.lineTo(x, wy);
          }
          dg.stroke();
        }
        const t = new THREE.CanvasTexture(dc);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(22, 42);
        return t;
      }
      const desertSandMat = new THREE.MeshLambertMaterial({ name: 'd:sand', map: _makeDesertSandTex() });
      const desertRockMat = new THREE.MeshLambertMaterial({ name: 'd:rock', color: 0x8b5632, emissive: 0x261208, emissiveIntensity: 0.2 });
      const desertDarkRockMat = new THREE.MeshLambertMaterial({ name: 'd:rock', color: 0x4b2a1e, emissive: 0x1a0b08, emissiveIntensity: 0.25 });
      const desertSandstoneMat = new THREE.MeshLambertMaterial({ name: 'd:block', color: 0xc29860, emissive: 0x2b1c0b, emissiveIntensity: 0.18 });
      const desertPlasterMat = new THREE.MeshLambertMaterial({ name: 'd:plaster', color: 0xd9b882, emissive: 0x2e210e, emissiveIntensity: 0.15 });
      const desertWoodMat = new THREE.MeshLambertMaterial({ name: 'd:wood', color: 0x5c371c, emissive: 0x1a0e06, emissiveIntensity: 0.18 });
      const desertDoorMat = new THREE.MeshLambertMaterial({ name: 'd:wood', color: 0x1c110c });
      const desertWinGlowMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xffc864 });
      const desertBannerMat = new THREE.MeshLambertMaterial({ name: 'd:cloth', color: 0x992420, emissive: 0x330a08, emissiveIntensity: 0.3, side: THREE.DoubleSide });
      const desertClothOchreMat = new THREE.MeshLambertMaterial({ name: 'd:cloth', color: 0xc97b28, side: THREE.DoubleSide });
      const desertClothTealMat = new THREE.MeshLambertMaterial({ name: 'd:cloth', color: 0x206a6c, side: THREE.DoubleSide });
      const desertGlowMat = new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.88 });

      // 廣袤無盡沙海＋無主之城＋城北流沙荒原＋流沙蟲原平地 (1100m × 2750m, z: -2650 .. -5400, y = 6.0m)
      const desertFloor = new THREE.Mesh(new THREE.PlaneGeometry(1100, 2750), desertSandMat);
      desertFloor.rotation.x = -Math.PI / 2;
      desertFloor.position.set(0, 6.0, -4025);
      desertRegionGroup.add(desertFloor);

      // 宗主大殿後門 → 無盡沙海斜坡石沙古道 (z: -2688 .. -2745, y: 10.0 -> 6.0)
      const exitRamp = new THREE.Mesh(new THREE.BoxGeometry(38, 1.2, 62), desertSandstoneMat);
      exitRamp.position.set(0, 7.5, -2717);
      exitRamp.rotation.x = Math.atan2(4.0, 57.0);
      desertRegionGroup.add(exitRamp);
      [-18, 18].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 60), desertRockMat);
        rail.position.set(rx, 9.2, -2717);
        rail.rotation.x = Math.atan2(4.0, 57.0);
        desertRegionGroup.add(rail);
      });

      // ① 乾淨自然的沙漠景觀：只有「小沙堆」與「風蝕沙柱」（不亂挖坑，留給後續自由設計！）
      const smallMoundGeo = new THREE.SphereGeometry(14, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const smallMounds = [
        [-58, -2795, 1.1, 0.28], [64, -2820, 1.25, 0.30], [-96, -2885, 1.4, 0.32], [108, -2910, 1.3, 0.29],
        [-38, -2965, 0.9, 0.24], [48, -2990, 1.0, 0.25], [-125, -3060, 1.5, 0.34], [122, -3075, 1.45, 0.33],
        [-72, -3150, 1.15, 0.28], [76, -3185, 1.2, 0.29], [-138, -3260, 1.6, 0.35], [138, -3280, 1.55, 0.34],
        [-52, -3355, 1.0, 0.26], [62, -3385, 1.1, 0.27], [-115, -3475, 1.35, 0.32], [118, -3490, 1.3, 0.30],
        [-245, -3100, 2.2, 0.42], [245, -3150, 2.2, 0.42], [-255, -3480, 2.3, 0.44], [255, -3520, 2.3, 0.44]
      ];
      smallMounds.forEach(([mx, mz, sx, sy]) => {
        const md = new THREE.Mesh(smallMoundGeo, desertSandMat);
        md.position.set(mx, 5.8, mz);
        md.scale.set(sx, sy, sx * 0.88);
        desertRegionGroup.add(md);
      });

      // 自然風蝕沙柱（層疊砂岩柱體，錯落於沙海之間）
      const sandColBotGeo = new THREE.CylinderGeometry(2.6, 3.6, 8.5, 7);
      const sandColMidGeo = new THREE.CylinderGeometry(1.9, 2.5, 7.2, 7);
      const sandColTopGeo = new THREE.CylinderGeometry(2.8, 1.8, 3.2, 7);
      const sandPillars = [
        [-42, -2840, 0.95], [52, -2865, 1.1], [-88, -2950, 1.25], [84, -2970, 1.0],
        [-28, -3065, 0.88], [36, -3095, 1.05], [-104, -3170, 1.3], [102, -3200, 1.15],
        [-64, -3285, 1.0], [68, -3310, 1.2], [-34, -3415, 0.92], [44, -3440, 1.12],
        [-94, -3515, 1.25], [96, -3530, 1.18], [-152, -3360, 1.4], [156, -3380, 1.35]
      ];
      sandPillars.forEach(([px, pz, sc], idx) => {
        const pg = new THREE.Group();
        pg.position.set(px, 6.0, pz);
        pg.rotation.y = idx * 0.9;
        pg.scale.setScalar(sc);
        const b1 = new THREE.Mesh(sandColBotGeo, desertRockMat); b1.position.y = 4.2;
        const b2 = new THREE.Mesh(sandColMidGeo, desertSandstoneMat); b2.position.set(0.18, 11.4, -0.12);
        const b3 = new THREE.Mesh(sandColTopGeo, desertRockMat); b3.position.set(-0.1, 16.0, 0.08);
        pg.add(b1, b2, b3);
        desertRegionGroup.add(pg);
        obstacles.push({ x: px, z: pz, r: 3.1 * sc });
      });

      // ② 【流放罪修聚集的「無主之城」—— 再放大 5 倍面積（750m × 650m）！含黑市商鋪、西區混混聚集地、北區黑市鬥獸場！】
      const cityG = new THREE.Group();
      cityG.position.set(LAWLESS_CITY_CENTER.x, 6.0, LAWLESS_CITY_CENTER.z);
      const cHalfW = 375; // 總寬 750m (x: -375 .. +375)
      const cHalfD = 325; // 總深 650m (z: -4265 .. -3615)
      const cwH = 30;

      // 城內精細砂岩鋪磚主幹道、東西橫街與中央罪修大廣場
      const cityPaveMat = new THREE.MeshLambertMaterial({ name: 'd:pave', color: 0xa68254, emissive: 0x22160a, emissiveIntensity: 0.18 });
      const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(54, cHalfD * 2 - 14), cityPaveMat);
      mainRoad.rotation.x = -Math.PI / 2; mainRoad.position.set(0, 0.06, 0);
      const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(cHalfW * 2 - 26, 44), cityPaveMat);
      crossRoad.rotation.x = -Math.PI / 2; crossRoad.position.set(0, 0.07, 85); // 橫貫西區混混聚集地 (z = -3855) 與東區市井
      const crossRoadNorth = new THREE.Mesh(new THREE.PlaneGeometry(cHalfW * 2 - 26, 34), cityPaveMat);
      crossRoadNorth.rotation.x = -Math.PI / 2; crossRoadNorth.position.set(0, 0.07, -75);
      const plazaDisk = new THREE.Mesh(new THREE.CircleGeometry(52, 32), desertSandstoneMat);
      plazaDisk.rotation.x = -Math.PI / 2; plazaDisk.position.set(0, 0.09, 85);
      const plazaRing = new THREE.Mesh(new THREE.RingGeometry(43, 50, 32), desertRockMat);
      plazaRing.rotation.x = -Math.PI / 2; plazaRing.position.set(0, 0.12, 85);
      cityG.add(mainRoad, crossRoad, crossRoadNorth, plazaDisk, plazaRing);

      // 宏偉高聳城牆＋頂部城垛（垛口）＋宏偉南門樓＆北門樓（南門與北門寬 54m 皆完全敞開，北門直通流沙地帶！）
      const southWingW = cHalfW - 27;
      const citySouthWingGeo = new THREE.BoxGeometry(southWingW, cwH, 8);
      const cityNorthW = new THREE.Mesh(citySouthWingGeo, desertRockMat); cityNorthW.position.set(-(27 + southWingW * 0.5), cwH * 0.5, -cHalfD);
      const cityNorthE = new THREE.Mesh(citySouthWingGeo, desertRockMat); cityNorthE.position.set(27 + southWingW * 0.5, cwH * 0.5, -cHalfD);
      const cityNorthBridge = new THREE.Mesh(new THREE.BoxGeometry(62, 10.5, 11), desertDarkRockMat);
      cityNorthBridge.position.set(0, cwH - 1.5, -cHalfD);
      const cityNorthRoof = new THREE.Mesh(new THREE.BoxGeometry(66, 3.2, 14), desertSandstoneMat);
      cityNorthRoof.position.set(0, cwH + 5.0, -cHalfD);
      const cityNorthSign = makeHallSignBoard('無主之城・北門', '🏜️ 城北流沙荒原・盜匪出沒之地', 46, 8.6, '#ffd87a');
      cityNorthSign.position.set(0, cwH + 12.2, -cHalfD + 6.0);
      const citySideGeo = new THREE.BoxGeometry(8, cwH, cHalfD * 2 + 10);
      const cityWestW = new THREE.Mesh(citySideGeo, desertRockMat); cityWestW.position.set(-cHalfW, cwH * 0.5, 0);
      const cityEastW = new THREE.Mesh(citySideGeo, desertRockMat); cityEastW.position.set(cHalfW, cwH * 0.5, 0);
      const citySouthW = new THREE.Mesh(citySouthWingGeo, desertRockMat); citySouthW.position.set(-(27 + southWingW * 0.5), cwH * 0.5, cHalfD);
      const citySouthE = new THREE.Mesh(citySouthWingGeo, desertRockMat); citySouthE.position.set(27 + southWingW * 0.5, cwH * 0.5, cHalfD);
      const cityGateBridge = new THREE.Mesh(new THREE.BoxGeometry(62, 10.5, 11), desertDarkRockMat);
      cityGateBridge.position.set(0, cwH - 1.5, cHalfD);
      const cityGateRoof = new THREE.Mesh(new THREE.BoxGeometry(66, 3.2, 14), desertSandstoneMat);
      cityGateRoof.position.set(0, cwH + 5.0, cHalfD);
      const citySign = makeHallSignBoard('無 主 之 城', '☠️ 西漠流放罪修巨城 · 商鋪／西區混混聚集地／北區黑市鬥獸場', 56, 10.0, '#ffd87a');
      citySign.position.set(0, cwH + 12.5, cHalfD + 6.0);
      cityG.add(cityNorthW, cityNorthE, cityNorthBridge, cityNorthRoof, cityNorthSign, cityWestW, cityEastW, citySouthW, citySouthE, cityGateBridge, cityGateRoof, citySign);

      // 南城牆＆北城牆垛口裝飾（較寬間距兼顧視覺與極致幀率）
      const merlonGeo = new THREE.BoxGeometry(9.5, 4.6, 9.2);
      for (let mx = -cHalfW + 24; mx <= cHalfW - 24; mx += 34) {
        if (Math.abs(mx) > 36) {
          const ms = new THREE.Mesh(merlonGeo, desertSandstoneMat); ms.position.set(mx, cwH + 2.3, cHalfD); cityG.add(ms);
          const mn = new THREE.Mesh(merlonGeo, desertSandstoneMat); mn.position.set(mx, cwH + 2.3, -cHalfD); cityG.add(mn);
        }
      }

      // 8 座巨型烽火角樓與南門雙守樓
      const dTowerGeo = new THREE.BoxGeometry(24, 44, 24);
      const dTowerCapGeo = new THREE.BoxGeometry(27, 4.0, 27);
      const dBannerGeo = new THREE.PlaneGeometry(8.2, 19.0);
      [
        [-cHalfW, -cHalfD], [cHalfW, -cHalfD], [-cHalfW, cHalfD], [cHalfW, cHalfD],
        [-34, cHalfD], [34, cHalfD], [-cHalfW, 0], [cHalfW, 0]
      ].forEach(([tx, tz]) => {
        const tw = new THREE.Mesh(dTowerGeo, desertDarkRockMat); tw.position.set(tx, 22, tz);
        const cap = new THREE.Mesh(dTowerCapGeo, desertSandstoneMat); cap.position.set(tx, 45.2, tz);
        const braz = new THREE.Mesh(new THREE.SphereGeometry(3.6, 8, 6), desertGlowMat); braz.position.set(tx, 49.5, tz);
        const ban = new THREE.Mesh(dBannerGeo, desertBannerMat);
        ban.position.set(tx, 28, tz + (tz >= 0 ? 12.6 : -12.6));
        cityG.add(tw, cap, braz, ban);
      });

      // 精細多層荒漠沙屋建築工廠（台基＋雙層土坯砂岩主體＋屋頂女兒牆＋拱門＋發光暖黃木窗＋遮陽布棚＋貨箱陶罐！）
      const winGeo = new THREE.BoxGeometry(2.8, 3.4, 0.5);
      const winFrameGeo = new THREE.BoxGeometry(3.4, 4.0, 0.3);
      const crateGeo = new THREE.BoxGeometry(2.6, 2.4, 2.6);
      const jarGeo = new THREE.CylinderGeometry(0.7, 0.95, 1.9, 7);
      const beamGeo = new THREE.BoxGeometry(0.7, 0.7, 2.8);
      const canopyMats = [desertBannerMat, desertClothOchreMat, desertClothTealMat];

      // 依空間分區建立建築子群組，遠區自動剔除維持 60 FPS！
      const cityBuildingsSouth = new THREE.Group();
      const cityBuildingsEast = new THREE.Group();
      const cityBuildingsNW = new THREE.Group();
      cityG.add(cityBuildingsSouth, cityBuildingsEast, cityBuildingsNW);

      function buildDetailedDesertBuilding(parentGrp, bx, bz, w, h, d, faceDirX, styleIdx) {
        const bg = new THREE.Group();
        bg.position.set(bx, 0, bz);
        const base = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 1.8, d + 2.4), desertRockMat);
        base.position.y = 0.9;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), styleIdx % 2 === 0 ? desertPlasterMat : desertSandstoneMat);
        body.position.y = 1.8 + h * 0.5;
        const roofRim = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 1.8, d + 1.4), desertSandstoneMat);
        roofRim.position.y = 1.8 + h + 0.9;
        bg.add(base, body, roofRim);

        if (styleIdx % 3 !== 2) {
          const uw = w * 0.64, uh = h * 0.56, ud = d * 0.62;
          const upper = new THREE.Mesh(new THREE.BoxGeometry(uw, uh, ud), desertSandstoneMat);
          upper.position.set(-faceDirX * w * 0.12, 1.8 + h + uh * 0.5, (styleIdx % 2 === 0 ? -1 : 1) * d * 0.1);
          const uTrim = new THREE.Mesh(new THREE.BoxGeometry(uw + 1.2, 1.0, ud + 1.2), desertRockMat);
          uTrim.position.set(upper.position.x, 1.8 + h + uh + 0.5, upper.position.z);
          bg.add(upper, uTrim);
          if (styleIdx % 3 === 0) {
            const dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(uw, ud) * 0.42, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), desertPlasterMat);
            dome.position.set(upper.position.x, 1.8 + h + uh + 0.8, upper.position.z);
            bg.add(dome);
          }
        }

        const fx = faceDirX * (w * 0.5 + 0.15);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.4, 4.8), desertDoorMat);
        door.position.set(fx, 5.0, 0);
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.2, 6.0), desertWoodMat);
        doorFrame.position.set(fx - faceDirX * 0.2, 5.3, 0);
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.48, d * 0.72), canopyMats[styleIdx % canopyMats.length]);
        canopy.position.set(faceDirX * (w * 0.5 + 3.4), 8.8, 0);
        canopy.rotation.z = faceDirX * -0.18;
        bg.add(doorFrame, door, canopy);

        [-d * 0.3, d * 0.3].forEach((wz) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8.4, 6), desertWoodMat);
          post.position.set(faceDirX * (w * 0.5 + 6.2), 4.2, wz);
          const wf = new THREE.Mesh(winFrameGeo, desertWoodMat);
          wf.rotation.y = Math.PI * 0.5; wf.position.set(fx, h * 0.72 + 1.8, wz);
          const wn = new THREE.Mesh(winGeo, desertWinGlowMat);
          wn.rotation.y = Math.PI * 0.5; wn.position.set(fx + faceDirX * 0.12, h * 0.72 + 1.8, wz);
          const beam = new THREE.Mesh(beamGeo, desertWoodMat);
          beam.rotation.y = Math.PI * 0.5; beam.position.set(fx + faceDirX * 0.8, h + 1.2, wz * 0.65);
          bg.add(post, wf, wn, beam);
        });
        const crate = new THREE.Mesh(crateGeo, desertWoodMat);
        crate.position.set(faceDirX * (w * 0.5 + 3.4), 1.2, d * 0.28);
        const jar = new THREE.Mesh(jarGeo, desertRockMat);
        jar.position.set(faceDirX * (w * 0.5 + 3.6), 0.95, -d * 0.26);
        bg.add(crate, jar);

        parentGrp.add(bg);
        obstacles.push({ x: LAWLESS_CITY_CENTER.x + bx, z: LAWLESS_CITY_CENTER.z + bz, r: Math.max(w, d) * 0.52 });
      }

      // 南區主大道兩側商賈沙屋（保留 [-60, +210] 與 [+60, +152] 給可進入餐館！）
      [
        [-66, 265, 34, 15, 28, 1, 0], [66, 265, 34, 16, 28, -1, 1],
        [66, 210, 36, 15, 30, -1, 0],
        [-68, 155, 34, 16, 28, 1, 1],
        [-145, 255, 38, 18, 30, 1, 0], [-235, 255, 38, 16, 30, 1, 1],
        [-145, 195, 36, 15, 28, 1, 2], [-300, 215, 34, 18, 30, 1, 0]
      ].forEach((b) => buildDetailedDesertBuilding(cityBuildingsSouth, ...b));

      // 東區繁華黑市住宅／酒館／客棧區 (relX: +68 .. +320)
      [
        [145, 255, 38, 17, 30, -1, 1], [235, 255, 38, 18, 30, -1, 0],
        [145, 190, 36, 16, 28, -1, 2], [235, 185, 38, 19, 30, -1, 1],
        [305, 190, 34, 17, 28, -1, 0],
        [115, 20, 38, 17, 30, -1, 0], [205, 20, 38, 19, 32, -1, 1], [295, 20, 36, 18, 30, -1, 2],
        [115, -35, 36, 16, 28, -1, 1], [205, -35, 38, 18, 30, -1, 0], [295, -35, 34, 17, 28, -1, 2],
        [160, -145, 40, 19, 32, -1, 0], [260, -145, 40, 21, 32, -1, 1],
        [170, -230, 38, 18, 30, -1, 2], [275, -230, 38, 20, 30, -1, 0]
      ].forEach((b) => buildDetailedDesertBuilding(cityBuildingsEast, ...b));

      // 西北區荒漠塔樓與罪修屋舍（保留 [+60, -28] 給第三間可進入餐館【醉猿酒家】！）
      [
        [-68, -25, 34, 17, 28, 1, 0],
        [-165, -145, 38, 19, 30, 1, 1], [-265, -145, 40, 20, 32, 1, 0],
        [-175, -235, 38, 18, 30, 1, 2], [-280, -235, 38, 21, 30, 1, 1]
      ].forEach((b) => buildDetailedDesertBuilding(cityBuildingsNW, ...b));

      // 【無主之城・三間可步入式精細餐館】大漠烤羊居／沙海麵茶坊／醉猿酒家！
      const restGroup = new THREE.Group();
      const restFloorMat = new THREE.MeshLambertMaterial({ name: 'd:floor', color: 0xb6854c, emissive: 0x261608, emissiveIntensity: 0.22 });
      const restLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xffb84d });
      const restGlowRingMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.62, side: THREE.DoubleSide });
      const restTableGeo = new THREE.BoxGeometry(3.2, 1.35, 2.2);
      const restStoolGeo = new THREE.CylinderGeometry(0.45, 0.5, 0.9, 6);
      const restBowlGeo = new THREE.CylinderGeometry(0.32, 0.2, 0.24, 7);
      const restDinerBodyGeo = new THREE.CylinderGeometry(0.32, 0.42, 1.0, 7);
      const restDinerHeadGeo = new THREE.SphereGeometry(0.27, 7, 6);
      const dinerRobeMats = [desertClothTealMat, desertClothOchreMat, desertBannerMat, desertWoodMat];

      LAWLESS_RESTAURANTS.forEach((rest, rIdx) => {
        const rg = new THREE.Group();
        const rx = rest.x - LAWLESS_CITY_CENTER.x;
        const rz = rest.z - LAWLESS_CITY_CENTER.z;
        rg.position.set(rx, 0, rz);
        const w = rest.halfW * 2; // 28m
        const d = rest.halfD * 2; // 24m
        const h = 11.5;
        const fd = rest.faceDirX; // +1 門朝東, -1 門朝西

        // 室內鋪磚地板與歡迎光環
        const flr = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), restFloorMat);
        flr.position.y = 0.2;
        const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.2, 28), restGlowRingMat);
        ring.rotation.x = -Math.PI / 2; ring.position.set(fd * 2.2, 0.44, 0);
        // 屋頂與女兒牆（高 11.5m，鏡頭在室內寬敞不壓迫！）
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 2.0, 1.2, d + 2.0), desertSandstoneMat);
        roof.position.y = h + 0.6;
        const roofBanner = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 1.4, d + 2.4), desertBannerMat);
        roofBanner.position.y = h + 1.8;
        // 後牆、北牆、南牆（實心）
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, h, d), desertPlasterMat);
        backWall.position.set(-fd * (w * 0.5 - 0.7), h * 0.5, 0);
        const northWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.4), desertSandstoneMat);
        northWall.position.set(0, h * 0.5, -d * 0.5 + 0.7);
        const southWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.4), desertSandstoneMat);
        southWall.position.set(0, h * 0.5, d * 0.5 - 0.7);
        // 前牆兩側翼牆＋頂部過樑（中央 10m 寬大門洞完全敞開可自由進出！）
        const wingD = (d - 10.0) * 0.5; // 7m
        const frontWingGeo = new THREE.BoxGeometry(1.4, h, wingD);
        const fWingN = new THREE.Mesh(frontWingGeo, desertPlasterMat);
        fWingN.position.set(fd * (w * 0.5 - 0.7), h * 0.5, -(5.0 + wingD * 0.5));
        const fWingS = new THREE.Mesh(frontWingGeo, desertPlasterMat);
        fWingS.position.set(fd * (w * 0.5 - 0.7), h * 0.5, 5.0 + wingD * 0.5);
        const fLintel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.2, 10.8), desertWoodMat);
        fLintel.position.set(fd * (w * 0.5 - 0.7), h - 1.6, 0);
        // 門口迎客紅布棚與一對暖光大燈籠
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, d * 0.85), canopyMats[rIdx % canopyMats.length]);
        canopy.position.set(fd * (w * 0.5 + 2.6), 8.2, 0);
        canopy.rotation.z = fd * -0.18;
        [-5.6, 5.6].forEach((lz) => {
          const lan = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 6), restLanternMat);
          lan.position.set(fd * (w * 0.5 + 2.2), 7.1, lz);
          const win = new THREE.Mesh(winGeo, desertWinGlowMat);
          win.rotation.y = Math.PI * 0.5; win.position.set(fd * (w * 0.5 + 0.1), 5.2, lz * 1.45);
          rg.add(lan, win);
        });
        // 顯眼大招牌（面向中央大道！）
        const sign = makeHallSignBoard(`${rest.icon} ${rest.name}`, '🚪 可步入內用 · 100靈石料理微增益（按 R 點餐）', 26, 5.6, '#ffe066');
        sign.rotation.y = fd > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        sign.position.set(fd * (w * 0.5 + 1.4), h + 5.2, 0);

        // 室內細節：後側木櫃台、大灶爐火／酒罈、掌櫃大廚 NPC
        const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 12.0), desertWoodMat);
        counter.position.set(-fd * (w * 0.5 - 4.8), 1.3, 0);
        const stove = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 2.2, 8), desertDarkRockMat);
        stove.position.set(-fd * (w * 0.5 - 2.6), 1.3, -4.2);
        const stoveFire = new THREE.Mesh(new THREE.SphereGeometry(0.95, 7, 6), desertGlowMat);
        stoveFire.position.set(-fd * (w * 0.5 - 2.6), 2.7, -4.2);
        const chefBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 1.5, 8), desertPlasterMat);
        chefBody.position.set(-fd * (w * 0.5 - 3.2), 1.65, 0.6);
        const chefHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 7), desertSandstoneMat);
        chefHead.position.set(-fd * (w * 0.5 - 3.2), 2.72, 0.6);
        const chefHat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.45, 8), new THREE.MeshLambertMaterial({ color: 0xfaf3e0 }));
        chefHat.position.set(-fd * (w * 0.5 - 3.2), 3.18, 0.6);

        // 室內 4 張餐桌、圓凳、碗盤與 4 位正在大快朵頤的食客！
        [[-2.0, -6.4], [-2.0, 6.4], [4.5, -6.4], [4.5, 6.4]].forEach(([tx, tz], ti) => {
          const px = tx * fd;
          const tbl = new THREE.Mesh(restTableGeo, desertWoodMat); tbl.position.set(px, 1.05, tz);
          const bowl = new THREE.Mesh(restBowlGeo, bossGoldMat); bowl.position.set(px, 1.85, tz);
          const st1 = new THREE.Mesh(restStoolGeo, desertRockMat); st1.position.set(px, 0.85, tz - 1.9);
          const st2 = new THREE.Mesh(restStoolGeo, desertRockMat); st2.position.set(px, 0.85, tz + 1.9);
          // 坐著吃飯的食客 NPC
          const dBody = new THREE.Mesh(restDinerBodyGeo, dinerRobeMats[(rIdx + ti) % dinerRobeMats.length]);
          dBody.position.set(px, 1.55, tz + (ti % 2 === 0 ? -1.9 : 1.9));
          const dHead = new THREE.Mesh(restDinerHeadGeo, desertPlasterMat);
          dHead.position.set(px, 2.3, tz + (ti % 2 === 0 ? -1.9 : 1.9));
          rg.add(tbl, bowl, st1, st2, dBody, dHead);
        });

        rg.add(flr, ring, roof, roofBanner, backWall, northWall, southWall, fWingN, fWingS, fLintel, canopy, sign, counter, stove, stoveFire, chefBody, chefHead, chefHat);
        restGroup.add(rg);

        // 實心牆碰撞（前門中央 10m 完全敞開可直接走進去！）
        const wx = rest.x, wz = rest.z, hw = rest.halfW, hd = rest.halfD;
        boxWalls.push({ minX: wx - hw, maxX: wx + hw, minZ: wz - hd, maxZ: wz - hd + 1.5, minY: 5.0, maxY: 19.0 }); // 北牆
        boxWalls.push({ minX: wx - hw, maxX: wx + hw, minZ: wz + hd - 1.5, maxZ: wz + hd, minY: 5.0, maxY: 19.0 }); // 南牆
        if (fd > 0) {
          boxWalls.push({ minX: wx - hw, maxX: wx - hw + 1.6, minZ: wz - hd, maxZ: wz + hd, minY: 5.0, maxY: 19.0 }); // 西後牆
          boxWalls.push({ minX: wx + hw - 1.6, maxX: wx + hw, minZ: wz - hd, maxZ: wz - 5.0, minY: 5.0, maxY: 19.0 }); // 東前北翼
          boxWalls.push({ minX: wx + hw - 1.6, maxX: wx + hw, minZ: wz + 5.0, maxZ: wz + hd, minY: 5.0, maxY: 19.0 }); // 東前南翼
        } else {
          boxWalls.push({ minX: wx + hw - 1.6, maxX: wx + hw, minZ: wz - hd, maxZ: wz + hd, minY: 5.0, maxY: 19.0 }); // 東後牆
          boxWalls.push({ minX: wx - hw, maxX: wx - hw + 1.6, minZ: wz - hd, maxZ: wz - 5.0, minY: 5.0, maxY: 19.0 }); // 西前北翼
          boxWalls.push({ minX: wx - hw, maxX: wx - hw + 1.6, minZ: wz + 5.0, maxZ: wz + hd, minY: 5.0, maxY: 19.0 }); // 西前南翼
        }
        camBoxes.push({ minX: wx - hw, maxX: wx + hw, minY: 17.2, maxY: 19.2, minZ: wz - hd, maxZ: wz + hd });
      });
      cityG.add(restGroup);
      if (!scene.userData.extraCullables) scene.userData.extraCullables = [];
      scene.userData.extraCullables.push({ obj: restGroup, x: 0, z: LAWLESS_CITY_CENTER.z + 110, halfX: 110, halfZ: 220 });

      if (!scene.userData.extraCullables) scene.userData.extraCullables = [];
      scene.userData.extraCullables.push({ obj: cityBuildingsSouth, x: 0, z: LAWLESS_CITY_CENTER.z + 215, halfX: 340, halfZ: 145 });
      scene.userData.extraCullables.push({ obj: cityBuildingsEast, x: 205, z: LAWLESS_CITY_CENTER.z + 10, halfX: 190, halfZ: 310 });
      scene.userData.extraCullables.push({ obj: cityBuildingsNW, x: -175, z: LAWLESS_CITY_CENTER.z - 145, halfX: 200, halfZ: 180 });

      // 中央大道兩側暖光荒漠燈柱與路標指引牌（西往混混聚集地、北往鬥獸場！）
      const lampPostGeo = new THREE.CylinderGeometry(0.34, 0.46, 11.0, 6);
      const lampHeadGeo = new THREE.OctahedronGeometry(1.0, 0);
      [-105, -45, 15, 145, 205, 265].forEach((lz) => {
        [-28, 28].forEach((lx) => {
          const lp = new THREE.Mesh(lampPostGeo, desertDarkRockMat); lp.position.set(lx, 5.5, lz);
          const lh = new THREE.Mesh(lampHeadGeo, desertGlowMat); lh.position.set(lx, 11.5, lz);
          cityG.add(lp, lh);
        });
      });
      const guideSign = makeHallSignBoard('🧭 無主之城・城區路標', '⬅️ 西行：混混聚集地（120人沙幫） ｜ ⬆️ 直行北上：黑市鬥獸場（狂戰魔猿）', 42, 7.6, '#ffe066');
      guideSign.position.set(0, 12.5, 128);
      cityG.add(guideSign);

      // 中央十字廣場：宏偉【無主孤城暗鐵方尖碑】(位於 relZ = +85 十字路口)
      const cityObelisk = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 5.8, 38, 6), desertDarkRockMat);
      cityObelisk.position.set(0, 19, 85);
      const cityObBase = new THREE.Mesh(new THREE.CylinderGeometry(10.0, 12.0, 3.2, 8), desertSandstoneMat);
      cityObBase.position.set(0, 1.6, 85);
      const cityCrown = new THREE.Mesh(new THREE.OctahedronGeometry(4.8, 0), desertGlowMat);
      cityCrown.position.set(0, 41.5, 85);
      cityG.add(cityObBase, cityObelisk, cityCrown);
      obstacles.push({ x: LAWLESS_CITY_CENTER.x, z: LAWLESS_CITY_CENTER.z + 85, r: 10.2 });

      // 【無主之城・黑市商鋪】專屬華麗交易亭（位於中央大道南段 z = -3685，進南門直走即達！）
      const shopRelZ = LAWLESS_SHOP_POS.z - LAWLESS_CITY_CENTER.z; // +255
      const shopG = new THREE.Group();
      shopG.position.set(0, 0, shopRelZ);
      const shopFloor = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 14), desertSandstoneMat); shopFloor.position.y = 0.6;
      const shopCounter = new THREE.Mesh(new THREE.BoxGeometry(15, 2.4, 2.2), desertWoodMat); shopCounter.position.set(0, 2.2, 3.6);
      const shopRoof = new THREE.Mesh(new THREE.ConeGeometry(16, 6.2, 4), desertBannerMat);
      shopRoof.rotation.y = Math.PI * 0.25; shopRoof.position.y = 11.8;
      const shopGoldRim = new THREE.Mesh(new THREE.BoxGeometry(21.5, 0.8, 13.5), bossGoldMat); shopGoldRim.position.y = 8.9;
      [-9.2, 9.2].forEach((px) => [-5.4, 5.4].forEach((pz) => {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 8.8, 8), bossGoldMat);
        sp.position.set(px, 4.6, pz);
        shopG.add(sp);
      }));
      const keeperBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.9, 8), desertClothTealMat); keeperBody.position.set(0, 2.4, 1.6);
      const keeperHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), desertPlasterMat); keeperHead.position.set(0, 3.7, 1.6);
      const keeperTurban = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.18, 6, 12), bossGoldMat); keeperTurban.rotation.x = Math.PI * 0.5; keeperTurban.position.set(0, 4.02, 1.6);
      const shopSign = makeHallSignBoard('🏮 無主之城・黑市商鋪', '按 O 交易｜含千面鬼全商品＋獨家【沙龍捲】【沙洞】！', 28, 5.8, '#ffe066');
      shopSign.position.set(0, 16.5, 6.4);
      const shopHalo = new THREE.Mesh(
        new THREE.RingGeometry(11.5, 13.2, 32),
        new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      shopHalo.rotation.x = -Math.PI / 2; shopHalo.position.set(0, 0.16, 4.0);
      shopG.add(shopFloor, shopCounter, shopRoof, shopGoldRim, keeperBody, keeperHead, keeperTurban, shopSign, shopHalo);
      cityG.add(shopG);
      obstacles.push({ x: LAWLESS_SHOP_POS.x, z: LAWLESS_SHOP_POS.z, r: 5.5 });

      // ③ 【西區：混混聚集地（沙幫老巢）】(SAND_GANG_TURF_CENTER: x = -215, z = -3855, rel: -215, +85)
      const gangTurfG = new THREE.Group();
      const gtRelX = SAND_GANG_TURF_CENTER.x - LAWLESS_CITY_CENTER.x;
      const gtRelZ = SAND_GANG_TURF_CENTER.z - LAWLESS_CITY_CENTER.z;
      gangTurfG.position.set(gtRelX, 0, gtRelZ);
      const gtGround = new THREE.Mesh(new THREE.CircleGeometry(64, 28), new THREE.MeshLambertMaterial({ color: 0xb07c44 }));
      gtGround.rotation.x = -Math.PI / 2; gtGround.position.y = 0.09;
      const gtRing = new THREE.Mesh(new THREE.RingGeometry(56, 62, 28), desertDarkRockMat);
      gtRing.rotation.x = -Math.PI / 2; gtRing.position.y = 0.12;
      gangTurfG.add(gtGround, gtRing);
      // 聚集地三面木刺沙壘（東側寬闊入口敞開！）
      const barriWallGeo = new THREE.BoxGeometry(118, 6.5, 4.2);
      const barriN = new THREE.Mesh(barriWallGeo, desertRockMat); barriN.position.set(0, 3.25, -60);
      const barriS = new THREE.Mesh(barriWallGeo, desertRockMat); barriS.position.set(0, 3.25, 60);
      const barriW = new THREE.Mesh(new THREE.BoxGeometry(4.2, 6.5, 120), desertRockMat); barriW.position.set(-60, 3.25, 0);
      gangTurfG.add(barriN, barriS, barriW);
      // 沙幫營地帳篷、戰旗、火堆與休眠沙洞痕跡
      const tentGeo = new THREE.ConeGeometry(9.0, 9.5, 5);
      [[-42, -38], [-44, 38], [22, -44], [22, 44]].forEach(([tx, tz], idx) => {
        const tn = new THREE.Mesh(tentGeo, idx % 2 === 0 ? desertBannerMat : desertClothOchreMat);
        tn.position.set(tx, 4.75, tz);
        gangTurfG.add(tn);
        obstacles.push({ x: SAND_GANG_TURF_CENTER.x + tx, z: SAND_GANG_TURF_CENTER.z + tz, r: 7.2 });
      });
      // 沙幫戰旗與東口門樓牌匾
      const gangPoleGeo = new THREE.CylinderGeometry(0.32, 0.42, 16, 6);
      const gangFlagGeo = new THREE.PlaneGeometry(5.8, 10.5);
      [[56, -24], [56, 24], [-54, -52], [-54, 52]].forEach(([fx, fz]) => {
        const pole = new THREE.Mesh(gangPoleGeo, desertWoodMat); pole.position.set(fx, 8.0, fz);
        const flag = new THREE.Mesh(gangFlagGeo, desertBannerMat); flag.position.set(fx, 12.2, fz + 0.5);
        gangTurfG.add(pole, flag);
      });
      const gangSign = makeHallSignBoard('☠️ 混混聚集地・沙幫老巢', '🌪️ 120名沙幫混混（每波30人・沙洞＆沙塵暴）', 40, 7.6, '#ff9452');
      gangSign.rotation.y = Math.PI * 0.5;
      gangSign.position.set(58, 15.5, 0);
      gangTurfG.add(gangSign);
      cityG.add(gangTurfG);
      scene.userData.extraCullables.push({ obj: gangTurfG, x: SAND_GANG_TURF_CENTER.x, z: SAND_GANG_TURF_CENTER.z, halfX: 90, halfZ: 90 });

      // 混混聚集地圍牆碰撞（東側開放）
      const gcx = SAND_GANG_TURF_CENTER.x, gcz = SAND_GANG_TURF_CENTER.z;
      boxWalls.push({ minX: gcx - 61, maxX: gcx + 58, minZ: gcz - 62.5, maxZ: gcz - 57.5, minY: 5.0, maxY: 16.0 });
      boxWalls.push({ minX: gcx - 61, maxX: gcx + 58, minZ: gcz + 57.5, maxZ: gcz + 62.5, minY: 5.0, maxY: 16.0 });
      boxWalls.push({ minX: gcx - 62.5, maxX: gcx - 57.5, minZ: gcz - 62, maxZ: gcz + 62, minY: 5.0, maxY: 16.0 });

      // ④ 【北區：無主之城黑市鬥獸場（狂戰魔猿擂台下）】
      //    外徑 152m × 136m（約還沒放大的原無主之城大小！），中央 100m 直徑擂台坑＋三層階梯觀眾看台＋16根羅馬大漠巨柱！
      const colosseumG = new THREE.Group();
      const colRelX = COLOSSEUM_CENTER.x - LAWLESS_CITY_CENTER.x;
      const colRelZ = COLOSSEUM_CENTER.z - LAWLESS_CITY_CENTER.z; // -200
      colosseumG.position.set(colRelX, 0, colRelZ);

      // 中央擂台下黃沙決鬥地板（半徑 52m，赤紅戰紋圓環）
      const pitFloorMat = new THREE.MeshLambertMaterial({ name: 'd:sand', color: 0xc48b48, emissive: 0x261206, emissiveIntensity: 0.22 });
      const pitFloor = new THREE.Mesh(new THREE.CircleGeometry(52, 36), pitFloorMat);
      pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.y = 0.11;
      const pitInnerRing = new THREE.Mesh(new THREE.RingGeometry(18, 20.5, 36), desertBannerMat);
      pitInnerRing.rotation.x = -Math.PI / 2; pitInnerRing.position.y = 0.15;
      const pitOuterRing = new THREE.Mesh(new THREE.RingGeometry(47, 51, 36), desertDarkRockMat);
      pitOuterRing.rotation.x = -Math.PI / 2; pitOuterRing.position.y = 0.15;
      colosseumG.add(pitFloor, pitInnerRing, pitOuterRing);

      // 環形三層觀眾看台＋擂台下圍牆（南側入口處 -16..+16 敞開直通擂台下！）
      const colSegs = 24;
      const tierSpecs = [
        { r: 53.5, w: 14.5, h: 4.6, y: 2.3, mat: desertDarkRockMat },   // 擂台內牆（玩家從南門步入擂台下！）
        { r: 60.5, w: 16.5, h: 9.2, y: 4.6, mat: desertRockMat },       // 第一層觀眾階梯看台
        { r: 68.5, w: 18.8, h: 14.5, y: 7.25, mat: desertSandstoneMat },// 第二層觀眾看台
        { r: 75.5, w: 20.8, h: 21.0, y: 10.5, mat: desertRockMat }      // 第三層外環巨牆
      ];
      tierSpecs.forEach((ts) => {
        const segGeo = new THREE.BoxGeometry(ts.w, ts.h, 6.2);
        for (let i = 0; i < colSegs; i++) {
          const ang = (i / colSegs) * Math.PI * 2;
          // 南北兩側入口開口（各留 26m 寬大通道，打完魔猿可直接穿出北門去流沙地帶！）
          const sx = Math.cos(ang) * ts.r;
          const sz = Math.sin(ang) * ts.r;
          if (Math.abs(sx) < 16.5) continue;
          const seg = new THREE.Mesh(segGeo, ts.mat);
          seg.position.set(sx, ts.y, sz);
          seg.rotation.y = -ang + Math.PI * 0.5;
          colosseumG.add(seg);
        }
      });

      // 16 根高聳鬥獸場外環拱柱、赤紅戰旗與頂部熾熱烽火盆
      const colPillarGeo = new THREE.CylinderGeometry(2.2, 2.7, 29, 8);
      const colCapGeo = new THREE.BoxGeometry(6.8, 2.8, 6.8);
      const colFlagGeo = new THREE.PlaneGeometry(6.2, 14.0);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const px = Math.cos(ang) * 76.5;
        const pz = Math.sin(ang) * 76.5;
        if (pz > 50 && Math.abs(px) < 15) continue;
        const pil = new THREE.Mesh(colPillarGeo, desertSandstoneMat); pil.position.set(px, 14.5, pz);
        const cap = new THREE.Mesh(colCapGeo, desertDarkRockMat); cap.position.set(px, 29.8, pz);
        const fire = new THREE.Mesh(new THREE.SphereGeometry(2.6, 8, 6), desertGlowMat); fire.position.set(px, 33.0, pz);
        const flg = new THREE.Mesh(colFlagGeo, desertBannerMat);
        flg.position.set(Math.cos(ang) * 71.5, 20.5, Math.sin(ang) * 71.5);
        flg.rotation.y = -ang + Math.PI * 0.5;
        colosseumG.add(pil, cap, fire, flg);
      }

      // 鬥獸場南側巨型拱門與冠軍牌匾
      const colArchL = new THREE.Mesh(new THREE.BoxGeometry(10, 26, 26), desertDarkRockMat); colArchL.position.set(-19, 13, 64);
      const colArchR = new THREE.Mesh(new THREE.BoxGeometry(10, 26, 26), desertDarkRockMat); colArchR.position.set(19, 13, 64);
      const colArchTop = new THREE.Mesh(new THREE.BoxGeometry(48, 8.5, 26), desertRockMat); colArchTop.position.set(0, 25.5, 64);
      const colSign = makeHallSignBoard('🏟️ 無主之城・黑市鬥獸場', '🦍 百勝冠軍【狂戰魔猿】坐鎮擂台下（20萬血・破鎖大圓滿）', 52, 9.6, '#ff6a42');
      colSign.position.set(0, 35.0, 77.5);
      colosseumG.add(colArchL, colArchR, colArchTop, colSign);

      // 鬥獸場三層階梯觀眾席：約 126 名熱血吶喊看戲的罪修觀眾（分 3 波群組歡呼跳動，超低 CPU 開銷！）
      const cheerBands = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
      cheerBands.forEach((cb) => colosseumG.add(cb));
      const spBodyGeo = new THREE.CylinderGeometry(0.42, 0.56, 1.45, 6);
      const spHeadGeo = new THREE.SphereGeometry(0.36, 7, 6);
      const spArmGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.85, 5);
      const spRobeMats = [
        desertBannerMat, desertClothOchreMat, desertClothTealMat,
        new THREE.MeshLambertMaterial({ color: 0x5c3e26 }),
        new THREE.MeshLambertMaterial({ color: 0x3b2c44 }),
        new THREE.MeshLambertMaterial({ color: 0x8a5228 })
      ];
      const spSkinMat = new THREE.MeshLambertMaterial({ name: 'd:none', color: 0xc99c72 });
      const audienceTiers = [
        { r: 58.2, y: 9.2, count: 36 },
        { r: 66.2, y: 14.5, count: 44 },
        { r: 73.2, y: 21.0, count: 52 }
      ];
      audienceTiers.forEach((at, ti) => {
        for (let i = 0; i < at.count; i++) {
          const ang = (i / at.count) * Math.PI * 2 + ti * 0.11;
          const ax = Math.cos(ang) * at.r;
          const az = Math.sin(ang) * at.r;
          if (Math.abs(ax) < 18.5) continue; // 避開南北兩側入口拱門
          const sp = new THREE.Group();
          sp.position.set(ax, at.y, az);
          sp.rotation.y = Math.atan2(-ax, -az);
          const rMat = spRobeMats[(i + ti * 2) % spRobeMats.length];
          const bd = new THREE.Mesh(spBodyGeo, rMat); bd.position.y = 0.72;
          const hd = new THREE.Mesh(spHeadGeo, spSkinMat); hd.position.y = 1.72;
          const aL = new THREE.Mesh(spArmGeo, rMat); aL.position.set(-0.52, 1.55, 0.18); aL.rotation.set(-0.4, 0, 0.55);
          const aR = new THREE.Mesh(spArmGeo, rMat); aR.position.set(0.52, 1.55, 0.18); aR.rotation.set(-0.4, 0, -0.55);
          sp.add(bd, hd, aL, aR);
          cheerBands[(i + ti) % 3].add(sp);
        }
      });
      scene.userData.colosseumCheerBands = cheerBands;

      cityG.add(colosseumG);
      scene.userData.extraCullables.push({ obj: colosseumG, x: COLOSSEUM_CENTER.x, z: COLOSSEUM_CENTER.z, halfX: 110, halfZ: 110 });

      desertRegionGroup.add(cityG);

      // 無主之城（750m×650m 超巨城）城牆碰撞（南門與北門 x: -27..+27 皆完全敞開！）
      const lcz = LAWLESS_CITY_CENTER.z;
      boxWalls.push({ minX: -cHalfW - 5, maxX: -27.5, minZ: lcz - cHalfD - 5, maxZ: lcz - cHalfD + 5, minY: 5.0, maxY: 42.0 });
      boxWalls.push({ minX: 27.5, maxX: cHalfW + 5, minZ: lcz - cHalfD - 5, maxZ: lcz - cHalfD + 5, minY: 5.0, maxY: 42.0 });
      boxWalls.push({ minX: -cHalfW - 5, maxX: -cHalfW + 5, minZ: lcz - cHalfD - 5, maxZ: lcz + cHalfD + 5, minY: 5.0, maxY: 42.0 });
      boxWalls.push({ minX: cHalfW - 5, maxX: cHalfW + 5, minZ: lcz - cHalfD - 5, maxZ: lcz + cHalfD + 5, minY: 5.0, maxY: 42.0 });
      boxWalls.push({ minX: -cHalfW - 5, maxX: -27.5, minZ: lcz + cHalfD - 5, maxZ: lcz + cHalfD + 5, minY: 5.0, maxY: 42.0 });
      boxWalls.push({ minX: 27.5, maxX: cHalfW + 5, minZ: lcz + cHalfD - 5, maxZ: lcz + cHalfD + 5, minY: 5.0, maxY: 42.0 });

      // ⑤ 【無主之城北門外：城北沙幫哨道 (-4280..-4540) ＋ 流沙地帶赤蠍戰場】(RED_SCORPION_CENTER: x = 0, z = -4650)
      // 城北哨道兩側小沙堆與殘破商隊貨箱，自然過渡至流沙地帶
      const approachG = new THREE.Group();
      [[-46, -4335, 1.15, 0.28], [52, -4360, 1.2, 0.29], [-64, -4435, 1.3, 0.30], [58, -4465, 1.25, 0.30], [-48, -4530, 1.1, 0.26], [54, -4545, 1.15, 0.27]].forEach(([mx, mz, sx, sy]) => {
        const md = new THREE.Mesh(smallMoundGeo, desertSandMat);
        md.position.set(mx, 5.8, mz);
        md.scale.set(sx, sy, sx * 0.88);
        approachG.add(md);
      });
      [[-34, -4355], [36, -4410], [-38, -4470], [34, -4510]].forEach(([px, pz], idx) => {
        const pg = new THREE.Group();
        pg.position.set(px, 6.0, pz);
        pg.rotation.y = idx * 1.1;
        const b1 = new THREE.Mesh(sandColBotGeo, desertRockMat); b1.position.y = 4.2;
        const b2 = new THREE.Mesh(sandColMidGeo, desertSandstoneMat); b2.position.set(0.15, 11.4, -0.1);
        pg.add(b1, b2);
        approachG.add(pg);
        obstacles.push({ x: px, z: pz, r: 3.1 });
      });
      desertRegionGroup.add(approachG);
      scene.userData.extraCullables.push({ obj: approachG, x: 0, z: -4430, halfX: 110, halfZ: 170 });

      const qsG = new THREE.Group();
      qsG.position.set(RED_SCORPION_CENTER.x, 6.0, RED_SCORPION_CENTER.z);
      const qsRingMat = new THREE.MeshLambertMaterial({ name: 'd:sand', color: 0xb57838, emissive: 0x361408, emissiveIntensity: 0.25 });
      const qsDisk = new THREE.Mesh(new THREE.CircleGeometry(78, 36), qsRingMat);
      qsDisk.rotation.x = -Math.PI / 2; qsDisk.position.y = 0.08;
      const qsOuter = new THREE.Mesh(new THREE.RingGeometry(64, 72, 36), desertBannerMat);
      qsOuter.rotation.x = -Math.PI / 2; qsOuter.position.y = 0.12;
      qsG.add(qsDisk, qsOuter);
      // 遭沙盜劫殺翻覆的商隊馬車殘骸、散落貨箱與赤蠍赤旗（不掛怪異名牌！）
      const wagonBodyGeo = new THREE.BoxGeometry(7.2, 3.2, 4.2);
      const wagonWheelGeo = new THREE.TorusGeometry(1.3, 0.22, 6, 12);
      [[-36, 38, 0.45], [40, 26, -0.6], [-42, -32, 0.85], [44, -36, -0.35]].forEach(([wx, wz, rot]) => {
        const wg = new THREE.Group();
        wg.position.set(wx, 0, wz);
        wg.rotation.y = rot;
        const wb = new THREE.Mesh(wagonBodyGeo, desertWoodMat); wb.position.y = 1.8; wb.rotation.z = 0.26;
        const wh1 = new THREE.Mesh(wagonWheelGeo, desertDarkRockMat); wh1.position.set(-2.4, 1.3, 2.2);
        const wh2 = new THREE.Mesh(wagonWheelGeo, desertDarkRockMat); wh2.position.set(2.4, 1.3, -2.2);
        const cr = new THREE.Mesh(crateGeo, desertSandstoneMat); cr.position.set(5.2, 1.2, 1.4);
        wg.add(wb, wh1, wh2, cr);
        qsG.add(wg);
        obstacles.push({ x: RED_SCORPION_CENTER.x + wx, z: RED_SCORPION_CENTER.z + wz, r: 4.5 });
      });
      // 赤蠍沙盜赤旗與高聳風蝕岩柱圍繞劫道
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.22;
        const px = Math.cos(a) * 68;
        const pz = Math.sin(a) * 68;
        const pole = new THREE.Mesh(gangPoleGeo, desertDarkRockMat); pole.position.set(px, 8.0, pz);
        const flag = new THREE.Mesh(gangFlagGeo, desertBannerMat); flag.position.set(px, 12.2, pz); flag.rotation.y = -a;
        qsG.add(pole, flag);
      }
      desertRegionGroup.add(qsG);
      scene.userData.extraCullables.push({ obj: qsG, x: RED_SCORPION_CENTER.x, z: RED_SCORPION_CENTER.z, halfX: 115, halfZ: 120 });

      // ⑥ 【流沙蟲原・小沙蟲棲地】(z: -4770 .. -5220)：巨型太古沙蟲白骨拱門、沙丘與風蝕石柱！
      const wormPlainsG = new THREE.Group();
      const fossilBoneMat = new THREE.MeshLambertMaterial({ name: 'd:plaster', color: 0xe2d3b5, emissive: 0x2b2012, emissiveIntensity: 0.16 });
      const ribGeo = new THREE.TorusGeometry(9.5, 0.72, 7, 16, Math.PI * 0.78);
      [[-42, -4820, 0.25], [46, -4885, -0.35], [-48, -4970, 0.4], [44, -5055, -0.25], [-38, -5140, 0.3]].forEach(([bx, bz, ry]) => {
        const bg = new THREE.Group();
        bg.position.set(bx, 6.0, bz);
        bg.rotation.y = ry;
        for (let r = 0; r < 3; r++) {
          const rib = new THREE.Mesh(ribGeo, fossilBoneMat);
          rib.position.set(0, -1.2, r * 5.2 - 5.2);
          rib.rotation.z = -0.25 + r * 0.08;
          bg.add(rib);
        }
        wormPlainsG.add(bg);
      });
      [[-76, -4810, 1.4, 0.34], [82, -4840, 1.5, 0.36], [-88, -4960, 1.6, 0.38], [86, -5010, 1.55, 0.35], [-74, -5130, 1.45, 0.34], [78, -5160, 1.5, 0.36]].forEach(([mx, mz, sx, sy]) => {
        const md = new THREE.Mesh(smallMoundGeo, desertSandMat);
        md.position.set(mx, 5.8, mz);
        md.scale.set(sx, sy, sx * 0.9);
        wormPlainsG.add(md);
      });
      [[-58, -4855], [62, -4920], [-64, -5035], [58, -5115]].forEach(([px, pz], idx) => {
        const pg = new THREE.Group();
        pg.position.set(px, 6.0, pz);
        pg.rotation.y = idx * 0.95;
        const b1 = new THREE.Mesh(sandColBotGeo, desertRockMat); b1.position.y = 4.2;
        const b2 = new THREE.Mesh(sandColMidGeo, desertSandstoneMat); b2.position.set(0.15, 11.4, -0.1);
        pg.add(b1, b2);
        wormPlainsG.add(pg);
        obstacles.push({ x: px, z: pz, r: 3.1 });
      });
      desertRegionGroup.add(wormPlainsG);
      scene.userData.extraCullables.push({ obj: wormPlainsG, x: SANDWORM_PLAINS_CENTER.x, z: SANDWORM_PLAINS_CENTER.z, halfX: 135, halfZ: 245 });

      // ⑦ 【太古沙海盆地・真實 3D 起伏沙漠地形】(z: -5180 .. -6620, 寬 1320m × 深 1440m)：
      //    連綿起伏沙丘＋高聳赤岩台地＋巨型風蝕拱門＋45m 太古巨獸白骨群，供 30m×500m 沙蟲王盤踞！
      const duneBasinGroup = new THREE.Group();
      const duneGeo = new THREE.PlaneGeometry(1320, 1180, 60, 56);
      duneGeo.rotateX(-Math.PI / 2);
      duneGeo.translate(0, 0, -5770);
      const dPos = duneGeo.attributes.position;
      const dColors = new Float32Array(dPos.count * 3);
      const cLow = new THREE.Color(0xb07436);
      const cMid = new THREE.Color(0xd9a255);
      const cHigh = new THREE.Color(0xf0c97a);
      const cTmp = new THREE.Color();
      for (let i = 0; i < dPos.count; i++) {
        const vx = dPos.getX(i);
        const vz = dPos.getZ(i);
        const vy = getHeightAt(vx, vz);
        dPos.setY(i, vy);
        const ht = Math.max(0, Math.min(1, (vy - 4.0) / 26.0));
        if (ht < 0.4) cTmp.copy(cLow).lerp(cMid, ht / 0.4);
        else cTmp.copy(cMid).lerp(cHigh, (ht - 0.4) / 0.6);
        dColors[i * 3] = cTmp.r; dColors[i * 3 + 1] = cTmp.g; dColors[i * 3 + 2] = cTmp.b;
      }
      duneGeo.setAttribute('color', new THREE.BufferAttribute(dColors, 3));
      duneGeo.computeVertexNormals();
      const duneMat = new THREE.MeshLambertMaterial({ name: 'd:sand', map: desertSandMat.map, vertexColors: true });
      const duneMesh = new THREE.Mesh(duneGeo, duneMat);
      duneBasinGroup.add(duneMesh);

      // 盆地周緣壯闊赤岩台地 (Mesas)、巨大自然砂岩拱門與太古巨獸白骨（圍繞 r = 330..450m）
      const mesaTopGeo = new THREE.CylinderGeometry(24, 38, 34, 8);
      const mesaCapGeo = new THREE.CylinderGeometry(22, 25, 8, 8);
      const giantRibGeo = new THREE.TorusGeometry(24, 1.8, 7, 18, Math.PI * 0.72);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        if (Math.abs(Math.abs(Math.sin(a)) - 1) < 0.22 && Math.abs(Math.cos(a)) < 0.35) continue; // 保留正南＆正北沙洞入口大道！
        const dist = 365 + (i % 3) * 35;
        const mx = SANDWORM_BOSS_CENTER.x + Math.cos(a) * dist;
        const mz = SANDWORM_BOSS_CENTER.z + Math.sin(a) * dist;
        const my = getHeightAt(mx, mz);
        const mg = new THREE.Group();
        mg.position.set(mx, my - 2.0, mz);
        mg.rotation.y = a * 1.7;
        const sc = 0.85 + (i % 3) * 0.35;
        mg.scale.set(sc, sc * (0.9 + (i % 2) * 0.4), sc);
        const mBot = new THREE.Mesh(mesaTopGeo, desertRockMat); mBot.position.y = 16;
        const mCap = new THREE.Mesh(mesaCapGeo, desertDarkRockMat); mCap.position.y = 35;
        mg.add(mBot, mCap);
        duneBasinGroup.add(mg);
      }
      // 3 組 45m 高太古巨蟲遠古白骨拱肋散落於沙漠盆地邊緣
      [[-240, -5620, 0.4], [250, -5760, -0.5], [-190, -6040, 0.9]].forEach(([bx, bz, ry]) => {
        const bg = new THREE.Group();
        bg.position.set(bx, getHeightAt(bx, bz) - 3.0, bz);
        bg.rotation.y = ry;
        for (let r = 0; r < 4; r++) {
          const rib = new THREE.Mesh(giantRibGeo, fossilBoneMat);
          rib.position.set(0, 0, r * 14 - 21);
          rib.rotation.z = -0.2 + r * 0.08;
          bg.add(rib);
        }
        duneBasinGroup.add(bg);
      });
      // 4 座 38m 風蝕天然石拱門點綴大漠天際線
      const archGeo = new THREE.TorusGeometry(28, 4.2, 7, 16, Math.PI);
      [[-280, -5480, 0.3], [285, -5520, -0.4], [-310, -5920, 0.8], [300, -5990, -0.7]].forEach(([ax, az, ry]) => {
        const ar = new THREE.Mesh(archGeo, desertRockMat);
        ar.position.set(ax, getHeightAt(ax, az) - 2.0, az);
        ar.rotation.y = ry;
        duneBasinGroup.add(ar);
      });
      desertRegionGroup.add(duneBasinGroup);
      scene.userData.extraCullables.push({ obj: duneBasinGroup, x: SANDWORM_BOSS_CENTER.x, z: SANDWORM_BOSS_CENTER.z, halfX: 680, halfZ: 740 });

      // ======================================================================
      // 【沙洞底下的古國遺跡豪宅】：沙洞入口 (z=-6300) → 下沉坡道 →
      // 豪宅第一部分前殿大廳 (z=-6420..-6655, 5 名精英保鑣) →
      // 古國壁畫神殿 (z=-6655..-6925, 小 Boss 古國祭司・迦樓羅 ＋ 八十一道金光太古壁畫！)
      // ======================================================================
      {
        const ancientRuinsGroup = new THREE.Group();
        const ruinsGoldMat = new THREE.MeshLambertMaterial({ name: 'd:metal', color: 0xd9a84e, emissive: 0x4a2f08, emissiveIntensity: 0.35 });
        const ruinsSandstoneMat = new THREE.MeshLambertMaterial({ name: 'd:block', color: 0xb88c52, emissive: 0x2c1b0a, emissiveIntensity: 0.22 });
        const ruinsDarkStoneMat = new THREE.MeshLambertMaterial({ name: 'd:block', color: 0x5c3f22, emissive: 0x1e1106, emissiveIntensity: 0.25 });
        const ruinsCarpetMat = new THREE.MeshLambertMaterial({ name: 'd:cloth', color: 0x8f1d1d, emissive: 0x3b0909, emissiveIntensity: 0.35 });
        const ruinsTealGlowMat = new THREE.MeshBasicMaterial({ color: 0x45f5d8, transparent: true, opacity: 0.9 });
        const ruinsSunbeamMat = new THREE.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.14, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

        // A. 盆地北方巨型【沙洞遺跡入口】(z = -6300) ＋ 四根古國方尖碑 ＋ 下沉沙石巨坡
        const sinkRim = new THREE.Mesh(new THREE.TorusGeometry(30, 3.6, 8, 32), ruinsSandstoneMat);
        sinkRim.rotation.x = Math.PI * 0.5;
        sinkRim.position.set(0, 6.4, RUINS_SANDHOLE_POS.z);
        const sinkSwirl = new THREE.Mesh(new THREE.RingGeometry(18, 29, 32), new THREE.MeshBasicMaterial({ color: 0xffc864, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
        sinkSwirl.rotation.x = -Math.PI * 0.5;
        sinkSwirl.position.set(0, 6.2, RUINS_SANDHOLE_POS.z);
        ancientRuinsGroup.add(sinkRim, sinkSwirl);
        scene.userData.ruinsSinkSwirl = sinkSwirl;

        const obeliskGeo = new THREE.CylinderGeometry(1.6, 3.8, 34, 4);
        const obeliskCapGeo = new THREE.ConeGeometry(2.2, 5.5, 4);
        [[-34, -6268], [34, -6268], [-34, -6332], [34, -6332]].forEach(([ox, oz]) => {
          const og = new THREE.Group();
          og.position.set(ox, getHeightAt(ox, oz) - 1, oz);
          const shaft = new THREE.Mesh(obeliskGeo, ruinsSandstoneMat); shaft.position.y = 17;
          const cap = new THREE.Mesh(obeliskCapGeo, ruinsGoldMat); cap.position.y = 36.5;
          const glowBand = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.2, 3.8), ruinsTealGlowMat); glowBand.position.y = 26;
          og.add(shaft, cap, glowBand);
          ancientRuinsGroup.add(og);
        });

        const rampGeo = new THREE.PlaneGeometry(76, 168, 4, 16);
        rampGeo.rotateX(-Math.PI * 0.5);
        rampGeo.translate(0, 0, -6340);
        const rPos = rampGeo.attributes.position;
        for (let i = 0; i < rPos.count; i++) {
          rPos.setY(i, getHeightAt(rPos.getX(i), rPos.getZ(i)));
        }
        rampGeo.computeVertexNormals();
        ancientRuinsGroup.add(new THREE.Mesh(rampGeo, ruinsSandstoneMat));
        for (const side of [-1, 1]) {
          const rw = new THREE.Mesh(new THREE.BoxGeometry(6, 26, 166), ruinsDarkStoneMat);
          rw.position.set(side * 40, -5, -6340);
          ancientRuinsGroup.add(rw);
          boxWalls.push({ minX: side * 40 - 3.5, maxX: side * 40 + 3.5, minZ: -6422, maxZ: -6258 });
        }

        // B. 地下古國遺跡豪宅主體地板（前殿 z=-6420..-6655 + 壁畫神殿 z=-6655..-6930, y = -16.0）
        const floorY = -16.0;
        const palaceFloor = new THREE.Mesh(new THREE.PlaneGeometry(162, 520), ruinsSandstoneMat);
        palaceFloor.rotation.x = -Math.PI * 0.5;
        palaceFloor.position.set(0, floorY, -6675);
        const carpet = new THREE.Mesh(new THREE.PlaneGeometry(24, 480), ruinsCarpetMat);
        carpet.rotation.x = -Math.PI * 0.5;
        carpet.position.set(0, floorY + 0.08, -6668);
        const carpetTrimL = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 480), ruinsGoldMat);
        carpetTrimL.rotation.x = -Math.PI * 0.5; carpetTrimL.position.set(-12.6, floorY + 0.1, -6668);
        const carpetTrimR = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 480), ruinsGoldMat);
        carpetTrimR.rotation.x = -Math.PI * 0.5; carpetTrimR.position.set(12.6, floorY + 0.1, -6668);
        ancientRuinsGroup.add(palaceFloor, carpet, carpetTrimL, carpetTrimR);

        const sideWallGeo = new THREE.BoxGeometry(8, 56, 520);
        for (const side of [-1, 1]) {
          const sw = new THREE.Mesh(sideWallGeo, ruinsDarkStoneMat);
          sw.position.set(side * 76, floorY + 28, -6675);
          ancientRuinsGroup.add(sw);
          boxWalls.push({ minX: side * 76 - 4.5, maxX: side * 76 + 4.5, minZ: -6936, maxZ: -6418 });
        }
        // 北側牆壁左右翼永久實體＋中央可轟碎冰裂石牆 (x: -16..+16, h: 22m)，上方高懸【八十一道金光太古壁畫】！
        for (const side of [-1, 1]) {
          const nwWing = new THREE.Mesh(new THREE.BoxGeometry(64, 56, 8), ruinsDarkStoneMat);
          nwWing.position.set(side * 48, floorY + 28, -6925);
          ancientRuinsGroup.add(nwWing);
          boxWalls.push({ minX: side * 48 - 32, maxX: side * 48 + 32, minZ: -6932, maxZ: -6912 });
        }
        const nwUpper = new THREE.Mesh(new THREE.BoxGeometry(36, 34, 8), ruinsDarkStoneMat);
        nwUpper.position.set(0, floorY + 39, -6925);
        ancientRuinsGroup.add(nwUpper);

        const ruinsWallIntactGroup = new THREE.Group();
        const ruinsWallCenter = new THREE.Mesh(new THREE.BoxGeometry(34, 23, 8.2), ruinsDarkStoneMat);
        ruinsWallCenter.position.set(0, floorY + 11.5, -6925);
        ruinsWallIntactGroup.add(ruinsWallCenter);
        const frostSeamMat = new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
        for (let c = 0; c < 6; c++) {
          const crack = new THREE.Mesh(new THREE.BoxGeometry(0.45 + (c % 2) * 0.25, 13 + (c % 3) * 3, 0.3), frostSeamMat);
          crack.position.set((c - 2.5) * 4.8, floorY + 11 + (c % 2) * 2, -6920.6);
          crack.rotation.z = (c % 2 === 0 ? 0.24 : -0.28);
          ruinsWallIntactGroup.add(crack);
        }
        ancientRuinsGroup.add(ruinsWallIntactGroup);

        const ruinsWallBrokenGroup = new THREE.Group();
        ruinsWallBrokenGroup.visible = false;
        const frostPortalGlow = new THREE.Mesh(new THREE.PlaneGeometry(31, 21), new THREE.MeshBasicMaterial({ color: 0x9befff, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
        frostPortalGlow.position.set(0, floorY + 10.5, -6925);
        ruinsWallBrokenGroup.add(frostPortalGlow);
        for (let rb = 0; rb < 10; rb++) {
          const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + (rb % 3) * 0.7, 0), ruinsDarkStoneMat);
          chunk.position.set((rb < 5 ? -18.5 : 18.5) + (rb % 3 - 1) * 2.2, floorY + 1.2, -6924 - (rb % 5) * 2.6);
          ruinsWallBrokenGroup.add(chunk);
        }
        ancientRuinsGroup.add(ruinsWallBrokenGroup);
        scene.userData.ruinsWallIntactGroup = ruinsWallIntactGroup;
        scene.userData.ruinsWallBrokenGroup = ruinsWallBrokenGroup;
        boxWalls.push({ minX: -17, maxX: 17, minZ: -6932, maxZ: -6912, tag: 'ruins_north_wall', active: true });
        for (const side of [-1, 1]) {
          const swin = new THREE.Mesh(new THREE.BoxGeometry(44, 56, 8), ruinsDarkStoneMat);
          swin.position.set(side * 56, floorY + 28, -6420);
          ancientRuinsGroup.add(swin);
          boxWalls.push({ minX: side * 56 - 22, maxX: side * 56 + 22, minZ: -6425, maxZ: -6415 });
        }

        const archPillarGeo = new THREE.BoxGeometry(12, 42, 12);
        for (const side of [-1, 1]) {
          const ap = new THREE.Mesh(archPillarGeo, ruinsSandstoneMat);
          ap.position.set(side * 28, floorY + 21, -6655);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 14), ruinsGoldMat);
          cap.position.set(side * 28, floorY + 42, -6655);
          ancientRuinsGroup.add(ap, cap);
        }
        const archLint = new THREE.Mesh(new THREE.BoxGeometry(72, 7.5, 13), ruinsGoldMat);
        archLint.position.set(0, floorY + 44, -6655);
        ancientRuinsGroup.add(archLint);

        const colShaftGeo = new THREE.CylinderGeometry(2.6, 3.2, 42, 10);
        const colCapGeo = new THREE.CylinderGeometry(4.8, 2.6, 4.2, 10);
        const brazierGeo = new THREE.CylinderGeometry(2.2, 1.2, 2.4, 8);
        const flameGeo = new THREE.OctahedronGeometry(1.5, 0);
        const beamGeo = new THREE.CylinderGeometry(4.5, 12.0, 56, 10, 1, true);
        const roofRibGeo = new THREE.BoxGeometry(156, 4.5, 7.0);
        const zRows = [-6465, -6515, -6565, -6615, -6705, -6765, -6825];
        zRows.forEach((rz, idx) => {
          for (const side of [-1, 1]) {
            const cx = side * 38;
            const col = new THREE.Mesh(colShaftGeo, ruinsSandstoneMat);
            col.position.set(cx, floorY + 21, rz);
            const cap = new THREE.Mesh(colCapGeo, ruinsGoldMat);
            cap.position.set(cx, floorY + 42, rz);
            const braz = new THREE.Mesh(brazierGeo, ruinsDarkStoneMat);
            braz.position.set(side * 24, floorY + 1.2, rz);
            const fl = new THREE.Mesh(flameGeo, ruinsTealGlowMat);
            fl.position.set(side * 24, floorY + 3.4, rz);
            ancientRuinsGroup.add(col, cap, braz, fl);
            obstacles.push({ x: cx, z: rz, r: 3.4 });
          }
          const rib = new THREE.Mesh(roofRibGeo, ruinsDarkStoneMat);
          rib.position.set(0, floorY + 48, rz);
          ancientRuinsGroup.add(rib);
          if (idx % 2 === 0) {
            const sunBeam = new THREE.Mesh(beamGeo, ruinsSunbeamMat);
            sunBeam.position.set((idx % 4 === 0 ? -10 : 10), floorY + 28, rz);
            sunBeam.rotation.z = idx % 4 === 0 ? 0.14 : -0.14;
            ancientRuinsGroup.add(sunBeam);
          }
        });

        // C. 神殿中央【迦樓羅祭壇高台】(z = -6790) ＋ 盡頭巨型發光【八十一道金光太古壁畫】(z = -6905)！
        const altar1 = new THREE.Mesh(new THREE.CylinderGeometry(24, 28, 1.2, 20), ruinsDarkStoneMat);
        altar1.position.set(0, floorY + 0.6, GARUDA_SANCTUM_CENTER.z);
        const altarRing = new THREE.Mesh(new THREE.RingGeometry(20, 23, 32), new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
        altarRing.rotation.x = -Math.PI * 0.5;
        altarRing.position.set(0, floorY + 1.25, GARUDA_SANCTUM_CENTER.z);
        ancientRuinsGroup.add(altar1, altarRing);

        const muralCanvas = document.createElement('canvas');
        muralCanvas.width = 1024; muralCanvas.height = 512;
        const mg = muralCanvas.getContext('2d');
        const mBg = mg.createLinearGradient(0, 0, 0, 512);
        mBg.addColorStop(0, '#2a1b0d'); mBg.addColorStop(0.5, '#472f16'); mBg.addColorStop(1, '#221409');
        mg.fillStyle = mBg; mg.fillRect(0, 0, 1024, 512);
        const mx0 = 512, my0 = 370;
        for (let b = 0; b < 81; b++) {
          const ang = -Math.PI * 0.92 + (b / 80) * Math.PI * 0.84;
          const len = 330 + (b % 3) * 45;
          mg.strokeStyle = b % 9 === 0 ? 'rgba(255, 244, 170, 0.92)' : 'rgba(255, 198, 72, 0.55)';
          mg.lineWidth = b % 9 === 0 ? 3.2 : 1.5;
          mg.beginPath();
          mg.moveTo(mx0, my0);
          mg.lineTo(mx0 + Math.cos(ang) * len, my0 + Math.sin(ang) * len);
          mg.stroke();
        }
        for (let r = 1; r <= 9; r++) {
          mg.strokeStyle = r % 3 === 0 ? 'rgba(255, 230, 120, 0.85)' : 'rgba(235, 165, 58, 0.45)';
          mg.lineWidth = r % 3 === 0 ? 3.0 : 1.6;
          mg.beginPath();
          mg.arc(mx0, my0, 32 + r * 24, Math.PI * 1.04, Math.PI * 1.96);
          mg.stroke();
        }
        mg.fillStyle = '#ffe999';
        mg.beginPath(); mg.arc(mx0, my0 - 44, 18, 0, Math.PI * 2); mg.fill();
        mg.fillRect(mx0 - 16, my0 - 22, 32, 68);
        mg.strokeStyle = '#ffd86b'; mg.lineWidth = 6; mg.strokeRect(18, 18, 988, 476);
        mg.fillStyle = '#fff0b8';
        mg.font = 'bold 34px serif'; mg.textAlign = 'center';
        mg.fillText('太 古 秘 錄 ・ 八 十 一 道 金 光 即 八 十 一 枷 鎖', 512, 68);
        const muralTex = new THREE.CanvasTexture(muralCanvas);
        const muralMesh = new THREE.Mesh(new THREE.PlaneGeometry(72, 26), new THREE.MeshBasicMaterial({ map: muralTex }));
        muralMesh.position.set(0, floorY + 37, MURAL_WALL_Z);
        const muralFrame = new THREE.Mesh(new THREE.BoxGeometry(76, 29, 2.4), ruinsGoldMat);
        muralFrame.position.set(0, floorY + 37, MURAL_WALL_Z - 1.5);
        const muralLight = new THREE.PointLight(0xffd266, 2.2, 95);
        muralLight.position.set(0, floorY + 32, MURAL_WALL_Z + 18);
        const hallLight1 = new THREE.PointLight(0xffcb78, 1.8, 140);
        hallLight1.position.set(0, floorY + 28, ANCIENT_RUINS_HALL_CENTER.z);
        const hallLight2 = new THREE.PointLight(0x52ffd8, 1.5, 130);
        hallLight2.position.set(0, floorY + 26, GARUDA_SANCTUM_CENTER.z);
        ancientRuinsGroup.add(muralFrame, muralMesh, muralLight, hallLight1, hallLight2);

        desertRegionGroup.add(ancientRuinsGroup);
        scene.userData.ancientRuinsGroup = ancientRuinsGroup;
        scene.userData.extraCullables.push({ obj: ancientRuinsGroup, x: 0, z: -6600, halfX: 140, halfZ: 420 });
      }

      // ----------------------------------------------------------------------
      // 5j. 轟碎地下遺跡北牆衝出 → 【寒霜冰原・太一巡察戰場】（區域守關：聖地巡察使・冷無霜）
      // ----------------------------------------------------------------------
      {
        const frostCanyonGroup = new THREE.Group();
        const iceFloorY = 6.0;
        const frostRockMat = new THREE.MeshLambertMaterial({ name: 'd:ice', color: 0x204868 });
        const frostCrystalMat = new THREE.MeshStandardMaterial({ name: 'd:ice',
          color: 0x8ef2ff,
          emissive: 0x1a78a8,
          emissiveIntensity: 0.62,
          roughness: 0.16,
          metalness: 0.35,
          transparent: true,
          opacity: 0.9
        });
        const frostGlowMat = new THREE.MeshBasicMaterial({
          color: 0x56c8f5,
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
          depthWrite: false
        });

        // A. 登出斜坡冰岩隧道 (z: -6925 .. -7045)
        const exitRampGeo = new THREE.PlaneGeometry(36, 126, 6, 18);
        exitRampGeo.rotateX(-Math.PI * 0.5);
        const erPos = exitRampGeo.attributes.position;
        for (let i = 0; i < erPos.count; i++) {
          const gz = -6985 + erPos.getZ(i);
          const upT = Math.max(0, Math.min(1, (-6925 - gz) / 120));
          const upSm = upT * upT * (3 - 2 * upT);
          erPos.setY(i, -16.0 + upSm * 22.0);
        }
        exitRampGeo.computeVertexNormals();
        const exitRampMesh = new THREE.Mesh(exitRampGeo, frostRockMat);
        exitRampMesh.position.set(0, 0, -6985);
        frostCanyonGroup.add(exitRampMesh);
        for (const side of [-1, 1]) {
          const tw = new THREE.Mesh(new THREE.BoxGeometry(8, 36, 126), frostRockMat);
          tw.position.set(side * 22, -4, -6985);
          frostCanyonGroup.add(tw);
          boxWalls.push({ minX: side * 22 - 4.5, maxX: side * 22 + 4.5, minZ: -7048, maxZ: -6924 });
        }

        // B. 廣闊極寒冰原決戰場 (360m × 480m, z: -7045 .. -7525, y = 6.0m · 深藍高對比不刺眼！)
        const fcCanvas = document.createElement('canvas'); fcCanvas.width = fcCanvas.height = 512;
        const fcg = fcCanvas.getContext('2d');
        const fcGrad = fcg.createRadialGradient(256, 256, 20, 256, 256, 256);
        fcGrad.addColorStop(0, '#366f96');
        fcGrad.addColorStop(0.35, '#25557a');
        fcGrad.addColorStop(0.75, '#163854');
        fcGrad.addColorStop(1, '#0b1e30');
        fcg.fillStyle = fcGrad; fcg.fillRect(0, 0, 512, 512);
        for (let rr = 42; rr <= 238; rr += 38) {
          fcg.strokeStyle = rr % 76 === 0 ? 'rgba(130,218,250,0.48)' : 'rgba(82,185,235,0.3)';
          fcg.lineWidth = rr % 76 === 0 ? 4.0 : 2.0;
          fcg.beginPath(); fcg.arc(256, 256, rr, 0, Math.PI * 2); fcg.stroke();
        }
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          fcg.strokeStyle = 'rgba(125,212,248,0.32)'; fcg.lineWidth = 2.2;
          fcg.beginPath(); fcg.moveTo(256 + Math.cos(a) * 32, 256 + Math.sin(a) * 32);
          fcg.lineTo(256 + Math.cos(a) * 244, 256 + Math.sin(a) * 244); fcg.stroke();
        }
        const fcFloorTex = new THREE.CanvasTexture(fcCanvas);
        const fcFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(360, 480),
          new THREE.MeshStandardMaterial({ name: 'd:ice', map: fcFloorTex, roughness: 0.82, metalness: 0.06 })
        );
        fcFloor.rotation.x = -Math.PI * 0.5;
        fcFloor.position.set(0, iceFloorY - 0.04, -7285);
        frostCanyonGroup.add(fcFloor);

        // 太一聖地極寒戰陣環印
        const taiyiRing = new THREE.Mesh(new THREE.RingGeometry(46, 52, 48), frostGlowMat);
        taiyiRing.rotation.x = -Math.PI * 0.5;
        taiyiRing.position.set(0, iceFloorY + 0.08, LENG_WUSHUANG_CENTER.z);
        const taiyiInnerRing = new THREE.Mesh(new THREE.RingGeometry(20, 23, 36), frostGlowMat);
        taiyiInnerRing.rotation.x = -Math.PI * 0.5;
        taiyiInnerRing.position.set(0, iceFloorY + 0.1, LENG_WUSHUANG_CENTER.z);
        frostCanyonGroup.add(taiyiRing, taiyiInnerRing);

        // C. 環繞決戰場的 28 座聳立巨型冰川晶峰與太一極冰碑陣
        const spireGeo = new THREE.ConeGeometry(12, 62, 6);
        const subSpireGeo = new THREE.ConeGeometry(6.5, 34, 5);
        for (let i = 0; i < 28; i++) {
          const ang = (i / 28) * Math.PI * 2;
          const rx = Math.cos(ang) * 168;
          const rz = -7265 + Math.sin(ang) * 212;
          if (rz > -7068 && Math.abs(rx) < 38) continue; // 保留南側出口通道
          const sp = new THREE.Mesh(spireGeo, i % 2 === 0 ? frostCrystalMat : frostRockMat);
          sp.position.set(rx, iceFloorY + 26 + (i % 3) * 6, rz);
          sp.rotation.z = (i % 2 === 0 ? 0.14 : -0.14);
          sp.scale.set(1.0 + (i % 3) * 0.25, 0.85 + (i % 4) * 0.2, 1.0 + (i % 2) * 0.25);
          const sub = new THREE.Mesh(subSpireGeo, frostCrystalMat);
          sub.position.set(rx * 0.91, iceFloorY + 14, rz + (i % 2 === 0 ? 6 : -6));
          frostCanyonGroup.add(sp, sub);
        }
        // 8 座懸浮太一寒霜晶碑
        const obGeo = new THREE.OctahedronGeometry(5.5, 0);
        const frostObelisks = [];
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const ox = Math.cos(ang) * 92;
          const oz = LENG_WUSHUANG_CENTER.z + Math.sin(ang) * 92;
          const ob = new THREE.Mesh(obGeo, frostCrystalMat);
          ob.scale.set(0.65, 2.2, 0.65);
          ob.position.set(ox, iceFloorY + 16, oz);
          frostCanyonGroup.add(ob);
          frostObelisks.push({ mesh: ob, baseY: iceFloorY + 16, phase: i * 0.85 });
        }
        // 戰場四邊不可越出之寒冰絕壁碰撞牆（正北中央 x:-26..+26 敞開直通第四章・萬妖山脈迷霧沼澤！）
        boxWalls.push({ minX: -178, maxX: -168, minZ: -7515, maxZ: -7045 });
        boxWalls.push({ minX: 168, maxX: 178, minZ: -7515, maxZ: -7045 });
        boxWalls.push({ minX: -178, maxX: -26, minZ: -7525, maxZ: -7508 });
        boxWalls.push({ minX: 26, maxX: 178, minZ: -7525, maxZ: -7508 });
        for (const side of [-1, 1]) {
          boxWalls.push({ minX: side * 102 - 76, maxX: side * 102 + 76, minZ: -7052, maxZ: -7042 });
        }

        // 240 粒寒霜戰場漫天飛雪微塵
        const fcSnowCnt = 240;
        const fcSnowPos = new Float32Array(fcSnowCnt * 3);
        for (let i = 0; i < fcSnowCnt; i++) {
          fcSnowPos[i * 3] = (Math.random() - 0.5) * 320;
          fcSnowPos[i * 3 + 1] = iceFloorY + 1.0 + Math.random() * 44;
          fcSnowPos[i * 3 + 2] = -7055 - Math.random() * 440;
        }
        const fcSnowGeo = new THREE.BufferGeometry();
        fcSnowGeo.setAttribute('position', new THREE.BufferAttribute(fcSnowPos, 3));
        const fcSnowPts = new THREE.Points(fcSnowGeo, new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0xe0fbff, size: 1.05, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false }));
        frostCanyonGroup.add(fcSnowPts);

        const frostLight1 = new THREE.PointLight(0x52b8e8, 0.45, 190);
        frostLight1.position.set(0, iceFloorY + 42, LENG_WUSHUANG_CENTER.z);
        frostCanyonGroup.add(frostLight1);

        desertRegionGroup.add(frostCanyonGroup);
        scene.userData.frostCanyonGroup = frostCanyonGroup;
        scene.userData.frostCanyonAnim = { taiyiRing, taiyiInnerRing, frostObelisks, fcSnowGeo, fcSnowCnt };
        scene.userData.extraCullables.push({ obj: frostCanyonGroup, x: 0, z: -7240, halfX: 220, halfZ: 340 });
      }

      // ----------------------------------------------------------------------
      // 5k. 第四章：萬妖山脈・十萬大山【迷霧毒瘴沼澤】（AAA 精雕毒瘴大澤・盤根參天古木・冒泡毒潭・萬妖界碑・龍骨祭壇！）
      // ----------------------------------------------------------------------
      {
        const mistySwampGroup = new THREE.Group();
        const swY = 6.0;
        const barkMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x261d16, roughness: 0.92, metalness: 0.04 });
        const mossStoneMat = new THREE.MeshStandardMaterial({ name: 'd:block', color: 0x2c3f34, roughness: 0.85, metalness: 0.08 });
        const darkCliffMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x182622, roughness: 0.92 });
        const canopyMat = new THREE.MeshStandardMaterial({ name: 'd:leaf', color: 0x143d2c, roughness: 0.88 });
        const canopyAltMat = new THREE.MeshStandardMaterial({ name: 'd:leaf', color: 0x1d4d32, roughness: 0.85 });
        const vineMat = new THREE.MeshBasicMaterial({ color: 0x38d878, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
        const venomPoolMat = new THREE.MeshBasicMaterial({ color: 0x2ae878, transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false });
        const lanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0x62ff9b });
        const violetMushMat = new THREE.MeshStandardMaterial({ color: 0x9b4dff, emissive: 0x5b21b6, emissiveIntensity: 0.78, roughness: 0.3 });
        const boneMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0x9ca89e, emissive: 0x1b3b2c, emissiveIntensity: 0.35, roughness: 0.65 });

        // A. 高精細深墨綠毒瘴泥沼地坪＋中央青苔石道 (380m × 980m, z: -7525 .. -8505)
        const swCanvas = document.createElement('canvas'); swCanvas.width = swCanvas.height = 512;
        const swg = swCanvas.getContext('2d');
        swg.fillStyle = '#0e2019'; swg.fillRect(0, 0, 512, 512);
        // 泥沼蜿蜒暗溪與幽紫毒氣斑紋
        for (let p = 0; p < 34; p++) {
          const px = (p * 97 + 31) % 512, py = (p * 151 + 19) % 512, pr = 30 + (p % 5) * 24;
          const g = swg.createRadialGradient(px, py, 3, px, py, pr);
          if (p % 3 === 0) {
            g.addColorStop(0, 'rgba(54, 212, 118, 0.36)');
            g.addColorStop(0.55, 'rgba(20, 86, 56, 0.24)');
            g.addColorStop(1, 'rgba(14, 32, 25, 0)');
          } else if (p % 3 === 1) {
            g.addColorStop(0, 'rgba(124, 58, 200, 0.3)');
            g.addColorStop(0.55, 'rgba(42, 22, 68, 0.2)');
            g.addColorStop(1, 'rgba(14, 32, 25, 0)');
          } else {
            g.addColorStop(0, 'rgba(28, 46, 36, 0.45)');
            g.addColorStop(1, 'rgba(14, 32, 25, 0)');
          }
          swg.fillStyle = g; swg.fillRect(px - pr, py - pr, pr * 2, pr * 2);
        }
        // 地面細碎青苔裂石紋理
        swg.strokeStyle = 'rgba(72, 168, 112, 0.16)'; swg.lineWidth = 2;
        for (let k = 1; k < 24; k++) {
          swg.beginPath(); swg.moveTo((k * 43) % 512, 0); swg.bezierCurveTo((k * 71) % 512, 180, (k * 29) % 512, 340, (k * 83) % 512, 512); swg.stroke();
        }
        const swFloorTex = new THREE.CanvasTexture(swCanvas);
        swFloorTex.wrapS = swFloorTex.wrapT = THREE.RepeatWrapping;
        swFloorTex.repeat.set(4, 9);
        const swFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(380, 980),
          new THREE.MeshStandardMaterial({ name: 'd:soil', map: swFloorTex, roughness: 0.85, metalness: 0.08 })
        );
        swFloor.rotation.x = -Math.PI * 0.5;
        swFloor.position.set(0, swY - 0.04, -8015);
        mistySwampGroup.add(swFloor);

        // B. 邊境宏偉【萬妖山脈古石牌坊】＋ 懸掛妖火石燈 ＋ 太一聖地通緝令石碑 (z = -7565)
        for (const side of [-1, 1]) {
          const gp = new THREE.Mesh(new THREE.BoxGeometry(8.5, 30, 8.5), mossStoneMat);
          gp.position.set(side * 25, swY + 15, -7565);
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4, 11.5), darkCliffMat);
          plinth.position.set(side * 25, swY + 2, -7565);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 7.5, 4), darkCliffMat);
          roof.position.set(side * 25, swY + 33.5, -7565); roof.rotation.y = Math.PI * 0.25;
          const lant = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), lanternMat);
          lant.position.set(side * 19, swY + 22, -7565);
          mistySwampGroup.add(gp, plinth, roof, lant);
        }
        const gateBeam1 = new THREE.Mesh(new THREE.BoxGeometry(62, 5.2, 7.5), mossStoneMat);
        gateBeam1.position.set(0, swY + 26.5, -7565);
        const gateBeam2 = new THREE.Mesh(new THREE.BoxGeometry(66, 3.0, 9.2), darkCliffMat);
        gateBeam2.position.set(0, swY + 30.5, -7565);
        // 牌坊匾額文字「萬妖山脈・十萬大山」
        const signC = document.createElement('canvas'); signC.width = 512; signC.height = 128;
        const sg = signC.getContext('2d');
        sg.fillStyle = '#18241d'; sg.fillRect(0, 0, 512, 128);
        sg.strokeStyle = '#4ade80'; sg.lineWidth = 6; sg.strokeRect(6, 6, 500, 116);
        sg.fillStyle = '#a7f3d0'; sg.font = 'bold 46px serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
        sg.fillText('萬 妖 山 脈 ・ 迷 霧 沼 澤', 256, 66);
        const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(28, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signC) }));
        signMesh.position.set(0, swY + 26.5, -7561.1);
        mistySwampGroup.add(gateBeam1, gateBeam2, signMesh);

        // C. 破敗青苔妖道石柱陣 ＋ 斷裂古石棧橋 (z: -7610 .. -7980)
        const roadSlabGeo = new THREE.BoxGeometry(16, 0.55, 11);
        const ruinColGeo = new THREE.CylinderGeometry(2.1, 2.7, 16, 8);
        for (let r = 0; r < 14; r++) {
          const rz = -7615 - r * 28;
          const sl = new THREE.Mesh(roadSlabGeo, mossStoneMat);
          sl.position.set(Math.sin(r * 0.7) * 5.5, swY + 0.2, rz);
          sl.rotation.y = Math.sin(r) * 0.08;
          mistySwampGroup.add(sl);
          if (r % 2 === 0) {
            for (const side of [-1, 1]) {
              const colH = 11 + ((r + (side > 0 ? 1 : 0)) % 3) * 4;
              const col = new THREE.Mesh(ruinColGeo, mossStoneMat);
              col.scale.y = colH / 16;
              col.position.set(side * 24, swY + colH * 0.5, rz);
              col.rotation.z = side * (0.04 + (r % 3) * 0.03);
              const braz = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), lanternMat);
              braz.position.set(side * 24, swY + colH + 1.2, rz);
              mistySwampGroup.add(col, braz);
            }
          }
        }

        // D. 14 座冒泡發光毒瘴沼澤毒潭（實時上升冒氣泡！）
        const swampBubbles = [];
        const poolGeo = new THREE.CircleGeometry(10.5, 20);
        const bubGeo = new THREE.SphereGeometry(0.9, 8, 6);
        const poolCoords = [
          [-42, -7680], [45, -7710], [-52, -7790], [48, -7825], [-40, -7900], [52, -7940],
          [-78, -8080], [78, -8080], [-95, -8210], [95, -8210], [-72, -8340], [72, -8340], [-36, -8410], [36, -8410]
        ];
        poolCoords.forEach(([px, pz], idx) => {
          const pm = new THREE.Mesh(poolGeo, venomPoolMat);
          pm.rotation.x = -Math.PI * 0.5;
          pm.scale.setScalar(0.85 + (idx % 3) * 0.35);
          pm.position.set(px, swY + 0.08, pz);
          mistySwampGroup.add(pm);
          for (let b = 0; b < 2; b++) {
            const bm = new THREE.Mesh(bubGeo, lanternMat);
            bm.position.set(px + (b - 0.5) * 6, swY + 0.4, pz + (b % 2) * 4);
            mistySwampGroup.add(bm);
            swampBubbles.push({ mesh: bm, baseY: swY + 0.25, phase: idx * 0.9 + b * 2.1 });
          }
        });

        // E. 盤根錯節【參天古妖巨木】（多根拱形樹根＋彎曲樹幹＋三叉巨枝＋層疊樹冠＋垂掛發光青藤！）
        const buildTwistedSwampTree = (tx, tz, sc, flip) => {
          const tg = new THREE.Group();
          tg.position.set(tx, swY, tz);
          // 4 條拱形巨根深入泥沼
          for (let rt = 0; rt < 4; rt++) {
            const a = (rt / 4) * Math.PI * 2 + 0.4;
            const rootSeg = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * sc, 2.2 * sc, 11 * sc, 6), barkMat);
            rootSeg.position.set(Math.cos(a) * 3.8 * sc, 3.2 * sc, Math.sin(a) * 3.8 * sc);
            rootSeg.rotation.z = Math.cos(a) * -0.55; rootSeg.rotation.x = Math.sin(a) * 0.55;
            tg.add(rootSeg);
          }
          // 兩段扭曲粗壯樹幹
          const tr1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6 * sc, 4.2 * sc, 28 * sc, 8), barkMat);
          tr1.position.set(0, 14 * sc, 0); tr1.rotation.z = flip * 0.08;
          const tr2 = new THREE.Mesh(new THREE.CylinderGeometry(1.7 * sc, 2.7 * sc, 26 * sc, 7), barkMat);
          tr2.position.set(-flip * 2.2 * sc, 38 * sc, 0); tr2.rotation.z = -flip * 0.1;
          tg.add(tr1, tr2);
          // 三道向外伸展的粗大分枝＋層疊樹冠＋垂墜青藤！
          for (let br = 0; br < 3; br++) {
            const ba = (br / 3) * Math.PI * 2 + flip * 0.5;
            const bLen = (16 + br * 2) * sc;
            const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * sc, 1.45 * sc, bLen, 6), barkMat);
            limb.position.set(Math.cos(ba) * bLen * 0.42, (42 + br * 3) * sc, Math.sin(ba) * bLen * 0.42);
            limb.rotation.z = Math.cos(ba) * -0.82; limb.rotation.x = Math.sin(ba) * 0.82;
            const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry((10.5 + (br % 2) * 3) * sc, 0), br % 2 === 0 ? canopyMat : canopyAltMat);
            leaf.scale.set(1.35, 0.72, 1.35);
            leaf.position.set(Math.cos(ba) * bLen * 0.78, (48 + br * 3.5) * sc, Math.sin(ba) * bLen * 0.78);
            const vine = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * sc, 18 * sc), vineMat);
            vine.position.set(Math.cos(ba) * bLen * 0.75, (36 + br * 2) * sc, Math.sin(ba) * bLen * 0.75);
            tg.add(limb, leaf, vine);
          }
          return tg;
        };
        const mushStemGeo = new THREE.CylinderGeometry(1.0, 1.4, 4.6, 6);
        const mushCapGeo = new THREE.ConeGeometry(4.2, 2.8, 8);
        for (let i = 0; i < 26; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const tz = -7590 - Math.floor(i / 2) * 72;
          const tx = side * (128 + (i % 3) * 20);
          mistySwampGroup.add(buildTwistedSwampTree(tx, tz, 0.88 + (i % 3) * 0.16, side));
          for (let m = 0; m < 2; m++) {
            const ms = new THREE.Mesh(mushStemGeo, mossStoneMat);
            const mc = new THREE.Mesh(mushCapGeo, violetMushMat);
            const mx = tx - side * (22 + m * 12), mz = tz + (m - 0.5) * 18;
            ms.position.set(mx, swY + 2.2, mz); mc.position.set(mx, swY + 5.0, mz);
            mistySwampGroup.add(ms, mc);
          }
        }

        // F. 遠景險峻【十萬大山漆黑妖峰群】＋ 低空緩慢飄移的【24 團毒瘴迷霧雲層】！
        const peakGeo = new THREE.ConeGeometry(46, 135, 6);
        for (let i = 0; i < 22; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const pz = -7550 - Math.floor(i / 2) * 95;
          const pk = new THREE.Mesh(peakGeo, darkCliffMat);
          pk.position.set(side * (235 + (i % 3) * 35), swY + 58, pz);
          pk.scale.set(1.2, 0.8 + (i % 4) * 0.22, 1.3);
          mistySwampGroup.add(pk);
        }
        const swampFogBanks = [];
        const fogBankMat = new THREE.MeshBasicMaterial({ color: 0x1e5c42, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
        const fogBankGeo = new THREE.CircleGeometry(36, 14);
        for (let i = 0; i < 24; i++) {
          const fb = new THREE.Mesh(fogBankGeo, fogBankMat);
          fb.rotation.x = -Math.PI * 0.5;
          fb.position.set(((i * 73) % 280) - 140, swY + 2.2 + (i % 4) * 1.8, -7600 - i * 36);
          mistySwampGroup.add(fb);
          swampFogBanks.push({ mesh: fb, speed: (i % 2 === 0 ? 1 : -1) * (2.2 + (i % 3) * 1.1) });
        }

        // G. 沼澤毒蛟核心戰場：【太古毒蛟龍骨星陣祭壇】(z = -8220)！
        const altarC = document.createElement('canvas'); altarC.width = altarC.height = 512;
        const ag = altarC.getContext('2d');
        ag.translate(256, 256);
        const agRad = ag.createRadialGradient(0, 0, 12, 0, 0, 252);
        agRad.addColorStop(0, 'rgba(30, 120, 74, 0.36)');
        agRad.addColorStop(0.65, 'rgba(18, 66, 46, 0.22)');
        agRad.addColorStop(1, 'rgba(14, 32, 25, 0)');
        ag.fillStyle = agRad; ag.fillRect(-256, -256, 512, 512);
        [238, 214, 162, 110].forEach((r, idx) => {
          ag.strokeStyle = idx % 2 === 0 ? 'rgba(68, 238, 138, 0.72)' : 'rgba(168, 85, 247, 0.52)';
          ag.lineWidth = idx === 0 ? 6 : 3.2;
          ag.beginPath(); ag.arc(0, 0, r, 0, Math.PI * 2); ag.stroke();
        });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ag.strokeStyle = 'rgba(74, 222, 128, 0.65)'; ag.lineWidth = 3.5;
          ag.beginPath(); ag.moveTo(Math.cos(a) * 44, Math.sin(a) * 44); ag.lineTo(Math.cos(a) * 234, Math.sin(a) * 234); ag.stroke();
        }
        const swampBossRing = new THREE.Mesh(
          new THREE.CircleGeometry(56, 44),
          new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(altarC), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
        );
        swampBossRing.rotation.x = -Math.PI * 0.5;
        swampBossRing.position.set(0, swY + 0.14, SWAMP_DRAGON_CENTER.z);
        mistySwampGroup.add(swampBossRing);

        // 環繞戰場的 8 座彎曲太古巨龍肋骨石碑＋幽綠妖火盆！
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rx = Math.cos(a) * 72, rz = SWAMP_DRAGON_CENTER.z + Math.sin(a) * 72;
          const rib = new THREE.Mesh(new THREE.ConeGeometry(2.6, 26, 5), boneMat);
          rib.position.set(rx, swY + 12, rz);
          rib.rotation.z = Math.cos(a) * 0.34; rib.rotation.x = -Math.sin(a) * 0.34;
          const fl = new THREE.Mesh(new THREE.OctahedronGeometry(1.9, 0), lanternMat);
          fl.position.set(rx * 0.88, swY + 4.8, SWAMP_DRAGON_CENTER.z + Math.sin(a) * 63);
          mistySwampGroup.add(rib, fl);
        }

        // 迷霧沼澤四邊界限牆
        boxWalls.push({ minX: -186, maxX: -176, minZ: -8495, maxZ: -7525 });
        boxWalls.push({ minX: 176, maxX: 186, minZ: -8495, maxZ: -7525 });
        boxWalls.push({ minX: -186, maxX: 186, minZ: -8505, maxZ: -8488 });

        // 320 粒飄蕩於迷霧沼澤的幽綠毒瘴孢子微塵
        const swMoteCnt = 320;
        const swMotePos = new Float32Array(swMoteCnt * 3);
        for (let i = 0; i < swMoteCnt; i++) {
          swMotePos[i * 3] = (Math.random() - 0.5) * 340;
          swMotePos[i * 3 + 1] = swY + 1.0 + Math.random() * 28;
          swMotePos[i * 3 + 2] = -7560 - Math.random() * 900;
        }
        const swMoteGeo = new THREE.BufferGeometry();
        swMoteGeo.setAttribute('position', new THREE.BufferAttribute(swMotePos, 3));
        const swMotePts = new THREE.Points(swMoteGeo, new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0x62ff9b, size: 1.25, transparent: true, opacity: 0.78, depthWrite: false }));
        mistySwampGroup.add(swMotePts);

        const swampLight = new THREE.PointLight(0x38d878, 0.55, 220);
        swampLight.position.set(0, swY + 38, SWAMP_DRAGON_CENTER.z);
        mistySwampGroup.add(swampLight);

        desertRegionGroup.add(mistySwampGroup);
        scene.userData.mistySwampGroup = mistySwampGroup;
        scene.userData.mistySwampAnim = { swampBossRing, swampBubbles, swampFogBanks, swMoteGeo, swMoteCnt };
        scene.userData.extraCullables.push({ obj: mistySwampGroup, x: 0, z: -8015, halfX: 280, halfZ: 560 });
      }


      // 沙海與無主之城飄散黃沙微塵（240 粒，離開即停零開銷！）
      const dsCount = 240;
      const dsPos = new Float32Array(dsCount * 3);
      for (let i = 0; i < dsCount; i++) {
        dsPos[i * 3] = (Math.random() - 0.5) * 740;
        dsPos[i * 3 + 1] = 7.0 + Math.random() * 26;
        dsPos[i * 3 + 2] = -2720 - Math.random() * 1540;
      }
      const dsGeo = new THREE.BufferGeometry();
      dsGeo.setAttribute('position', new THREE.BufferAttribute(dsPos, 3));
      const desertSandPoints = new THREE.Points(
        dsGeo,
        new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0xf4cf86, size: 0.75, transparent: true, opacity: 0.52, depthWrite: false })
      );
      desertRegionGroup.add(desertSandPoints);
      scene.userData.desertSandGeo = dsGeo;
      scene.userData.desertRegionGroup = desertRegionGroup;
      scene.add(desertRegionGroup);

      // ----------------------------------------------------------------------
      // 5d. 三大獨立領域空間戰場（z = -3120, y = 10.0m, r = 74m）：
      //     ① 【火獄領域】(0, -3120) ② 【劍獄領域】(-220, -3120) ③ 【森林領域】(+220, -3120)
      // ----------------------------------------------------------------------
      function _makeDomainFloorTex(kind) {
        const c = document.createElement('canvas'); c.width = c.height = 512;
        const g = c.getContext('2d');
        g.translate(256, 256);
        if (kind === 'fire') {
          const rad = g.createRadialGradient(0, 0, 12, 0, 0, 252);
          rad.addColorStop(0, '#ff8a24'); rad.addColorStop(0.35, '#c92a0c');
          rad.addColorStop(0.75, '#4a0d08'); rad.addColorStop(1, '#1c0504');
          g.fillStyle = rad; g.fillRect(-256, -256, 512, 512);
          for (let i = 0; i < 34; i++) {
            const a = (i / 34) * Math.PI * 2;
            g.strokeStyle = i % 2 === 0 ? 'rgba(255, 224, 96, 0.85)' : 'rgba(255, 92, 18, 0.72)';
            g.lineWidth = i % 3 === 0 ? 4.5 : 2.2;
            g.beginPath(); g.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
            g.lineTo(Math.cos(a + 0.14) * 128, Math.sin(a + 0.14) * 128);
            g.lineTo(Math.cos(a - 0.08) * 246, Math.sin(a - 0.08) * 246);
            g.stroke();
          }
          [90, 175, 236].forEach((rr) => {
            g.strokeStyle = 'rgba(255, 195, 65, 0.58)'; g.lineWidth = 3;
            g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke();
          });
        } else if (kind === 'sword') {
          const rad = g.createRadialGradient(0, 0, 12, 0, 0, 252);
          rad.addColorStop(0, '#1c4054'); rad.addColorStop(0.45, '#0e2234');
          rad.addColorStop(0.85, '#08131f'); rad.addColorStop(1, '#040a12');
          g.fillStyle = rad; g.fillRect(-256, -256, 512, 512);
          [64, 132, 196, 240].forEach((rr, idx) => {
            g.strokeStyle = idx % 2 === 0 ? 'rgba(110, 255, 223, 0.78)' : 'rgba(255, 218, 96, 0.65)';
            g.lineWidth = idx === 3 ? 5 : 2.5;
            g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke();
          });
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            g.strokeStyle = 'rgba(110, 255, 223, 0.5)'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(Math.cos(a) * 64, Math.sin(a) * 64);
            g.lineTo(Math.cos(a) * 240, Math.sin(a) * 240); g.stroke();
          }
        } else {
          const rad = g.createRadialGradient(0, 0, 12, 0, 0, 252);
          rad.addColorStop(0, '#1d5e38'); rad.addColorStop(0.48, '#103b24');
          rad.addColorStop(0.85, '#092216'); rad.addColorStop(1, '#04120b');
          g.fillStyle = rad; g.fillRect(-256, -256, 512, 512);
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            g.strokeStyle = i % 2 === 0 ? 'rgba(84, 255, 146, 0.68)' : 'rgba(165, 255, 120, 0.42)';
            g.lineWidth = 3;
            g.beginPath(); g.moveTo(0, 0);
            g.quadraticCurveTo(Math.cos(a + 0.3) * 120, Math.sin(a + 0.3) * 120, Math.cos(a) * 244, Math.sin(a) * 244);
            g.stroke();
          }
          [85, 168, 238].forEach((rr) => {
            g.strokeStyle = 'rgba(78, 255, 130, 0.55)'; g.lineWidth = 3;
            g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke();
          });
        }
        return new THREE.CanvasTexture(c);
      }

      // ① 【火獄領域・焦炎煉獄】(0, -3120, r = 74m) —— 真實流動烈焰火海＋32處地板躍動火簇＋34m烈焰火牆＋220道上升火星！
      const firePrisonArenaGroup = new THREE.Group();
      firePrisonArenaGroup.position.set(FIRE_PRISON_ARENA.x, FIRE_PRISON_ARENA.y, FIRE_PRISON_ARENA.z);

      // 程序化流動火焰貼圖（白金焰心→熾橙火舌→深紅飛焰→頂部透明，支援 UV 垂直捲動！）
      function _makeRealFlameTex(tongues = 6) {
        const fc = document.createElement('canvas');
        fc.width = 256; fc.height = 512;
        const fg = fc.getContext('2d');
        fg.clearRect(0, 0, 256, 512);
        // 底層熾熱白金→橙紅熱焰漸層
        const baseG = fg.createLinearGradient(0, 512, 0, 60);
        baseG.addColorStop(0.0, 'rgba(255, 252, 215, 0.96)');
        baseG.addColorStop(0.22, 'rgba(255, 175, 42, 0.92)');
        baseG.addColorStop(0.55, 'rgba(255, 68, 12, 0.72)');
        baseG.addColorStop(0.84, 'rgba(180, 20, 4, 0.28)');
        baseG.addColorStop(1.0, 'rgba(80, 4, 0, 0)');
        for (let i = 0; i < tongues; i++) {
          const cx = ((i + 0.5) / tongues) * 256 + Math.sin(i * 2.7) * 14;
          const bw = (256 / tongues) * (0.78 + (i % 2) * 0.24);
          const topY = 26 + ((i * 73) % 130);
          fg.save();
          fg.fillStyle = baseG;
          fg.beginPath();
          fg.moveTo(cx - bw * 0.65, 512);
          fg.bezierCurveTo(cx - bw * 0.72, 360, cx - bw * 0.28 + Math.sin(i) * 18, 220, cx + Math.cos(i * 1.9) * 14, topY);
          fg.bezierCurveTo(cx + bw * 0.34, 210, cx + bw * 0.72, 355, cx + bw * 0.65, 512);
          fg.closePath();
          fg.fill();
          // 內層亮黃白核心焰舌
          const coreG = fg.createLinearGradient(0, 512, 0, topY + 120);
          coreG.addColorStop(0, 'rgba(255, 255, 235, 0.95)');
          coreG.addColorStop(0.45, 'rgba(255, 215, 85, 0.78)');
          coreG.addColorStop(1, 'rgba(255, 95, 18, 0)');
          fg.fillStyle = coreG;
          fg.beginPath();
          fg.moveTo(cx - bw * 0.34, 512);
          fg.quadraticCurveTo(cx - bw * 0.14, 340, cx, topY + 115);
          fg.quadraticCurveTo(cx + bw * 0.16, 340, cx + bw * 0.34, 512);
          fg.closePath();
          fg.fill();
          fg.restore();
        }
        // 散落火苗點綴
        for (let s = 0; s < 36; s++) {
          const sx = (s * 67 + 19) % 244 + 6;
          const sy = 40 + ((s * 97) % 380);
          const sr = 2.5 + (s % 4) * 1.6;
          const sg = fg.createRadialGradient(sx, sy, 0, sx, sy, sr * 2.2);
          sg.addColorStop(0, 'rgba(255, 245, 180, 0.92)');
          sg.addColorStop(0.5, 'rgba(255, 120, 24, 0.55)');
          sg.addColorStop(1, 'rgba(255, 40, 0, 0)');
          fg.fillStyle = sg;
          fg.beginPath(); fg.arc(sx, sy, sr * 2.2, 0, Math.PI * 2); fg.fill();
        }
        const tex = new THREE.CanvasTexture(fc);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        return tex;
      }

      const fpFloorFlameTex = _makeRealFlameTex(5);
      const fpWallFlameTex = _makeRealFlameTex(8);
      fpWallFlameTex.repeat.set(14, 1);

      const fpFloor = new THREE.Mesh(new THREE.CircleGeometry(76, 40), new THREE.MeshBasicMaterial({ map: _makeDomainFloorTex('fire'), side: THREE.DoubleSide }));
      fpFloor.rotation.x = -Math.PI / 2; fpFloor.position.y = 0.0;
      const fpBase = new THREE.Mesh(new THREE.CylinderGeometry(77, 79, 4.0, 28), new THREE.MeshLambertMaterial({ color: 0x160504 }));
      fpBase.position.y = -2.06;
      const fpWallRing = new THREE.Mesh(
        new THREE.CylinderGeometry(74.5, 76.5, 36, 32, 1, true),
        new THREE.MeshBasicMaterial({ map: fpWallFlameTex, color: 0xff9a44, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      fpWallRing.position.y = 17.5;
      firePrisonArenaGroup.add(fpFloor, fpBase, fpWallRing);

      const fpSpireGeo = new THREE.ConeGeometry(8.5, 42, 6);
      const fpSpireMat = new THREE.MeshLambertMaterial({ name: 'd:rock', color: 0x260908, emissive: 0x7a1a08, emissiveIntensity: 0.55 });
      const fpFlameSheetMat = new THREE.MeshBasicMaterial({
        map: fpFloorFlameTex,
        color: 0xffb35c,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const fpCoreSheetMat = new THREE.MeshBasicMaterial({
        map: fpFloorFlameTex,
        color: 0xffe896,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const fpScorchRingGeo = new THREE.RingGeometry(1.4, 4.2, 16);
      const fpScorchRingMat = new THREE.MeshBasicMaterial({ color: 0xff5a12, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const fpAnimatedFlames = [];

      // 外圍 16 座焦炎石峰＋16 道 24m 烈焰火柱（十字交叉真實火幕）
      const fpEdgeSheetGeo = new THREE.PlaneGeometry(11.5, 24.0);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const sp = new THREE.Mesh(fpSpireGeo, fpSpireMat);
        sp.position.set(Math.cos(a) * 76, 18 + (i % 3) * 5, Math.sin(a) * 76);
        sp.rotation.set((i % 2 ? 0.14 : -0.14), a, 0.1);
        firePrisonArenaGroup.add(sp);

        const fg = new THREE.Group();
        fg.position.set(Math.cos(a) * 67, 0.0, Math.sin(a) * 67);
        const p1 = new THREE.Mesh(fpEdgeSheetGeo, fpFlameSheetMat); p1.position.y = 11.5; p1.rotation.y = a;
        const p2 = new THREE.Mesh(fpEdgeSheetGeo, fpCoreSheetMat); p2.position.y = 11.5; p2.rotation.y = a + Math.PI * 0.5;
        fg.add(p1, p2);
        firePrisonArenaGroup.add(fg);
        fpAnimatedFlames.push({ grp: fg, baseY: 1.0, phase: i * 0.75, amp: 0.18 });
      }

      // 全場地板 32 處真實燃燒火海（內／中／外三環均勻分佈，雙層十字火舌＋發光熔岩環！）
      const fpFloorSheetGeo = new THREE.PlaneGeometry(6.8, 7.6);
      const fpRingsSpec = [
        { count: 6, rMin: 9, rVar: 5, scale: 0.85 },
        { count: 12, rMin: 24, rVar: 9, scale: 1.08 },
        { count: 14, rMin: 44, rVar: 11, scale: 1.28 }
      ];
      let fpIdx = 0;
      fpRingsSpec.forEach((spec, rIdx) => {
        for (let i = 0; i < spec.count; i++) {
          const a = (i / spec.count) * Math.PI * 2 + rIdx * 0.42 + ((i % 3) - 1) * 0.08;
          const r = spec.rMin + ((i * 37) % 10) * (spec.rVar / 10);
          const fx0 = Math.cos(a) * r;
          const fz0 = Math.sin(a) * r;
          const sc = spec.scale * (0.85 + (fpIdx % 4) * 0.12);
          const cl = new THREE.Group();
          cl.position.set(fx0, 0.0, fz0);
          const s1 = new THREE.Mesh(fpFloorSheetGeo, fpFlameSheetMat);
          s1.position.y = 3.55 * sc; s1.scale.set(sc, sc, sc); s1.rotation.y = a;
          const s2 = new THREE.Mesh(fpFloorSheetGeo, fpCoreSheetMat);
          s2.position.y = 3.25 * sc; s2.scale.set(sc * 0.84, sc * 0.92, sc * 0.84); s2.rotation.y = a + Math.PI * 0.5;
          const s3 = new THREE.Mesh(fpFloorSheetGeo, fpFlameSheetMat);
          s3.position.y = 2.6 * sc; s3.scale.set(sc * 0.65, sc * 0.72, sc * 0.65); s3.rotation.y = a + Math.PI * 0.25;
          cl.add(s1, s2, s3);
          firePrisonArenaGroup.add(cl);
          fpAnimatedFlames.push({ grp: cl, baseY: 1.0, phase: fpIdx * 1.13, amp: 0.22 });

          const glowRing = new THREE.Mesh(fpScorchRingGeo, fpScorchRingMat);
          glowRing.rotation.x = -Math.PI / 2;
          glowRing.position.set(fx0, 0.08, fz0);
          glowRing.scale.setScalar(sc * 0.9);
          firePrisonArenaGroup.add(glowRing);
          fpIdx++;
        }
      });

      // 火獄全場 220 顆熾熱上升飛焰火星
      const fpEmberCount = 220;
      const fpEmberPos = new Float32Array(fpEmberCount * 3);
      const fpEmberCol = new Float32Array(fpEmberCount * 3);
      const fpEmberMeta = [];
      for (let i = 0; i < fpEmberCount; i++) {
        const ea = Math.random() * Math.PI * 2;
        const er = Math.sqrt(Math.random()) * 70;
        const ey = Math.random() * 34;
        fpEmberPos[i * 3] = Math.cos(ea) * er;
        fpEmberPos[i * 3 + 1] = ey;
        fpEmberPos[i * 3 + 2] = Math.sin(ea) * er;
        const hot = i % 3 === 0;
        fpEmberCol[i * 3] = 1.0;
        fpEmberCol[i * 3 + 1] = hot ? 0.92 : (0.38 + Math.random() * 0.35);
        fpEmberCol[i * 3 + 2] = hot ? 0.45 : 0.08;
        fpEmberMeta.push({ spd: 4.5 + Math.random() * 7.5, drift: (Math.random() - 0.5) * 2.4, phase: Math.random() * 6.28 });
      }
      const fpEmberGeo = new THREE.BufferGeometry();
      fpEmberGeo.setAttribute('position', new THREE.BufferAttribute(fpEmberPos, 3));
      fpEmberGeo.setAttribute('color', new THREE.BufferAttribute(fpEmberCol, 3));
      const fpEmberPoints = new THREE.Points(
        fpEmberGeo,
        new THREE.PointsMaterial({ map: wdDotTexture(),  size: 0.85, vertexColors: true, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      firePrisonArenaGroup.add(fpEmberPoints);
      scene.userData.firePrisonAnim = {
        fpFloorFlameTex,
        fpWallFlameTex,
        fpWallRing,
        fpAnimatedFlames,
        fpEmberGeo,
        fpEmberMeta,
        fpEmberCount
      };
      scene.add(firePrisonArenaGroup);

      // ② 【劍獄領域・萬劍煉獄】(-220, -3120, r = 74m)
      const swordPrisonArenaGroup = new THREE.Group();
      swordPrisonArenaGroup.position.set(SWORD_PRISON_ARENA.x, SWORD_PRISON_ARENA.y, SWORD_PRISON_ARENA.z);
      const spFloor = new THREE.Mesh(new THREE.CircleGeometry(76, 40), new THREE.MeshBasicMaterial({ map: _makeDomainFloorTex('sword'), side: THREE.DoubleSide }));
      spFloor.rotation.x = -Math.PI / 2; spFloor.position.y = 0.0;
      const spBase = new THREE.Mesh(new THREE.CylinderGeometry(77, 79, 4.0, 28), new THREE.MeshLambertMaterial({ color: 0x050c16 }));
      spBase.position.y = -2.06;
      const spDomeRing = new THREE.Mesh(new THREE.TorusGeometry(68, 1.4, 8, 36), new THREE.MeshBasicMaterial({ color: 0x6effdf, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
      spDomeRing.rotation.x = Math.PI / 2; spDomeRing.position.y = 38;
      swordPrisonArenaGroup.add(spFloor, spBase, spDomeRing);
      const giantBladeGeo = new THREE.BoxGeometry(2.8, 38, 0.7);
      const giantGuardGeo = new THREE.BoxGeometry(9.5, 1.6, 1.4);
      const spBladeMat = new THREE.MeshLambertMaterial({ name: 'd:metal', color: 0xaef6ff, emissive: 0x186e7a, emissiveIntensity: 0.65 });
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const sg = new THREE.Group();
        sg.position.set(Math.cos(a) * 74, 0, Math.sin(a) * 74);
        sg.rotation.y = -a + Math.PI / 2;
        sg.rotation.x = (i % 2 === 0 ? 0.18 : -0.14);
        const bl = new THREE.Mesh(giantBladeGeo, spBladeMat); bl.position.y = 19;
        const gd = new THREE.Mesh(giantGuardGeo, bossGoldMat); gd.position.y = 35;
        sg.add(bl, gd);
        swordPrisonArenaGroup.add(sg);
      }
      scene.add(swordPrisonArenaGroup);

      // ③ 【森林領域・太古神木林海】(+220, -3120, r = 74m)
      const forestDomainArenaGroup = new THREE.Group();
      forestDomainArenaGroup.position.set(FOREST_DOMAIN_ARENA.x, FOREST_DOMAIN_ARENA.y, FOREST_DOMAIN_ARENA.z);
      const fdFloor = new THREE.Mesh(new THREE.CircleGeometry(76, 40), new THREE.MeshBasicMaterial({ map: _makeDomainFloorTex('forest'), side: THREE.DoubleSide }));
      fdFloor.rotation.x = -Math.PI / 2; fdFloor.position.y = 0.0;
      const fdBase = new THREE.Mesh(new THREE.CylinderGeometry(77, 79, 4.0, 28), new THREE.MeshLambertMaterial({ color: 0x05140b }));
      fdBase.position.y = -2.06;
      const fdHalo = new THREE.Mesh(new THREE.TorusGeometry(66, 1.2, 8, 36), new THREE.MeshBasicMaterial({ color: 0x4eff7a, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false }));
      fdHalo.rotation.x = Math.PI / 2; fdHalo.position.y = 32;
      forestDomainArenaGroup.add(fdFloor, fdBase, fdHalo);
      const fdTrunkGeo = new THREE.CylinderGeometry(2.1, 3.4, 28, 7);
      const fdCrown1Geo = new THREE.ConeGeometry(13.5, 18, 7);
      const fdCrown2Geo = new THREE.ConeGeometry(9.5, 14, 7);
      const fdTrunkMat = new THREE.MeshLambertMaterial({ name: 'd:wood', color: 0x3b2414, emissive: 0x102916, emissiveIntensity: 0.35 });
      const fdLeafMat = new THREE.MeshLambertMaterial({ name: 'd:leaf', color: 0x186e3b, emissive: 0x145c2c, emissiveIntensity: 0.5 });
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const r = 72 + (i % 2) * 5;
        const tg = new THREE.Group();
        tg.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        const tr = new THREE.Mesh(fdTrunkGeo, fdTrunkMat); tr.position.y = 14;
        const c1 = new THREE.Mesh(fdCrown1Geo, fdLeafMat); c1.position.y = 26;
        const c2 = new THREE.Mesh(fdCrown2Geo, fdLeafMat); c2.position.y = 35;
        tg.add(tr, c1, c2);
        forestDomainArenaGroup.add(tg);
      }
      scene.add(forestDomainArenaGroup);

      // ④ 【沙漠之海領域・無盡流沙煉獄】(+440, -5650, r = 76m)：赤蠍專屬領域升級版！
      //    翻湧流沙海＋滾動紋理 36m 沙暴巨壁＋220 顆飛舞金沙＋12 座巨型赤蠍岩拱＋天空血沙日輪！
      const desertSeaArenaGroup = new THREE.Group();
      desertSeaArenaGroup.position.set(DESERT_SEA_ARENA.x, DESERT_SEA_ARENA.y, DESERT_SEA_ARENA.z);
      const dsCanvas = document.createElement('canvas'); dsCanvas.width = dsCanvas.height = 512 * WD_HD;
      const dsg = dsCanvas.getContext('2d'); dsg.scale(WD_HD, WD_HD);
      dsg.translate(256, 256);
      const dsRad = dsg.createRadialGradient(0, 0, 14, 0, 0, 254);
      dsRad.addColorStop(0, '#f5b852'); dsRad.addColorStop(0.38, '#c97428');
      dsRad.addColorStop(0.75, '#782b12'); dsRad.addColorStop(1, '#2b0d06');
      dsg.fillStyle = dsRad; dsg.fillRect(-256, -256, 512, 512);
      for (let rr = 26; rr <= 242; rr += 22) {
        dsg.strokeStyle = rr % 44 === 0 ? 'rgba(255,228,136,0.78)' : 'rgba(255,112,54,0.58)';
        dsg.lineWidth = rr % 44 === 0 ? 5 : 3;
        dsg.beginPath(); dsg.arc(0, 0, rr, 0, Math.PI * 2); dsg.stroke();
      }
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        dsg.strokeStyle = i % 2 === 0 ? 'rgba(255,214,112,0.56)' : 'rgba(255,96,42,0.48)';
        dsg.lineWidth = 3.5;
        dsg.beginPath(); dsg.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
        dsg.quadraticCurveTo(Math.cos(a + 0.55) * 140, Math.sin(a + 0.55) * 140, Math.cos(a + 0.32) * 246, Math.sin(a + 0.32) * 246);
        dsg.stroke();
      }
      const dsFloorTex = new THREE.CanvasTexture(dsCanvas);
      const dsFloor = new THREE.Mesh(new THREE.CircleGeometry(78, 44), new THREE.MeshBasicMaterial({ map: dsFloorTex, side: THREE.DoubleSide }));
      dsFloor.rotation.x = -Math.PI / 2; dsFloor.position.y = 0.0;
      const dsBase = new THREE.Mesh(new THREE.CylinderGeometry(79, 81, 4.0, 28), new THREE.MeshLambertMaterial({ color: 0x3b1a0c }));
      dsBase.position.y = -2.06;

      // 滾動紋理沙暴巨壁（36m 高斜向飛沙結界牆）
      const dsWallCanvas = document.createElement('canvas'); dsWallCanvas.width = dsWallCanvas.height = 256;
      const dwg = dsWallCanvas.getContext('2d');
      dwg.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 36; i++) {
        const y = (i / 36) * 256;
        dwg.strokeStyle = i % 3 === 0 ? 'rgba(255,220,130,0.72)' : (i % 2 === 0 ? 'rgba(220,138,48,0.62)' : 'rgba(165,58,24,0.52)');
        dwg.lineWidth = 5 + (i % 4) * 3;
        dwg.beginPath(); dwg.moveTo(-20, y); dwg.bezierCurveTo(90, y - 22, 170, y + 20, 276, y - 14); dwg.stroke();
      }
      const dsWallTex = new THREE.CanvasTexture(dsWallCanvas);
      dsWallTex.wrapS = dsWallTex.wrapT = THREE.RepeatWrapping;
      dsWallTex.repeat.set(6, 2);
      const dsWallMat = new THREE.MeshBasicMaterial({ map: dsWallTex, color: 0xffad42, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
      const dsWall = new THREE.Mesh(new THREE.CylinderGeometry(77, 74, 38, 40, 1, true), dsWallMat);
      dsWall.position.y = 19.0;
      const dsSkyHalo = new THREE.Mesh(new THREE.TorusGeometry(68, 1.8, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffaa38, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }));
      dsSkyHalo.rotation.x = Math.PI / 2; dsSkyHalo.position.y = 36;
      const dsInnerHalo = new THREE.Mesh(new THREE.TorusGeometry(46, 1.1, 8, 36), new THREE.MeshBasicMaterial({ color: 0xff5a26, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false }));
      dsInnerHalo.rotation.x = Math.PI / 2; dsInnerHalo.position.y = 42;
      // 穹頂赤金沙海烈日（熾熱赤金日輪，避免出現黑塊）
      const dsEclipse = new THREE.Mesh(new THREE.CircleGeometry(16, 28), new THREE.MeshBasicMaterial({ color: 0xd9561c, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      dsEclipse.rotation.x = Math.PI / 2; dsEclipse.position.y = 58;
      const dsEclipseRing = new THREE.Mesh(new THREE.RingGeometry(15.5, 22.5, 32), new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      dsEclipseRing.rotation.x = Math.PI / 2; dsEclipseRing.position.y = 57.6;
      desertSeaArenaGroup.add(dsFloor, dsBase, dsWall, dsSkyHalo, dsInnerHalo, dsEclipse, dsEclipseRing);

      // 16 座高聳赤蠍砂岩尖塔與懸浮巨型沙刃石碑
      const dsSpireGeo = new THREE.ConeGeometry(4.8, 32, 6);
      const dsBladeObGeo = new THREE.ConeGeometry(1.8, 14, 4);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const sp = new THREE.Mesh(dsSpireGeo, i % 2 === 0 ? desertRockMat : desertDarkRockMat);
        sp.position.set(Math.cos(a) * 74, 15, Math.sin(a) * 74);
        sp.rotation.z = (i % 2 === 0 ? 0.22 : -0.22);
        const fb = new THREE.Mesh(dsBladeObGeo, desertGlowMat);
        fb.position.set(Math.cos(a) * 63, 24 + (i % 3) * 4, Math.sin(a) * 63);
        fb.rotation.x = Math.PI;
        desertSeaArenaGroup.add(sp, fb);
      }

      // 220 顆領域內旋轉飛騰的金赤流沙粒子
      const dsMoteCount = 220;
      const dsMotePos = new Float32Array(dsMoteCount * 3);
      for (let i = 0; i < dsMoteCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 8 + Math.random() * 64;
        dsMotePos[i * 3] = Math.cos(a) * r;
        dsMotePos[i * 3 + 1] = 0.8 + Math.random() * 28;
        dsMotePos[i * 3 + 2] = Math.sin(a) * r;
      }
      const dsMoteGeo = new THREE.BufferGeometry();
      dsMoteGeo.setAttribute('position', new THREE.BufferAttribute(dsMotePos, 3));
      const dsMotes = new THREE.Points(dsMoteGeo, new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0xffd166, size: 0.9, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      desertSeaArenaGroup.add(dsMotes);

      scene.userData.desertSeaAnim = { dsFloor, dsWall, dsWallTex, dsSkyHalo, dsInnerHalo, dsMotes };
      scene.add(desertSeaArenaGroup);

      // ⑤ 【領域・冰封世界】(-440, 10, -8400, r = 76m)：聖地巡察使・冷無霜專屬極寒領域！
      const frostWorldArenaGroup = new THREE.Group();
      frostWorldArenaGroup.position.set(FROST_WORLD_ARENA.x, FROST_WORLD_ARENA.y, FROST_WORLD_ARENA.z);
      const fwCanvas = document.createElement('canvas'); fwCanvas.width = fwCanvas.height = 512 * WD_HD;
      const fwg = fwCanvas.getContext('2d'); fwg.scale(WD_HD, WD_HD);
      fwg.translate(256, 256);
      const fwRad = fwg.createRadialGradient(0, 0, 14, 0, 0, 254);
      fwRad.addColorStop(0, '#2e6c99'); fwRad.addColorStop(0.32, '#1e5078');
      fwRad.addColorStop(0.72, '#113252'); fwRad.addColorStop(1, '#071526');
      fwg.fillStyle = fwRad; fwg.fillRect(-256, -256, 512, 512);
      for (let rr = 28; rr <= 240; rr += 26) {
        fwg.strokeStyle = rr % 52 === 0 ? 'rgba(135,222,255,0.58)' : 'rgba(72,185,240,0.36)';
        fwg.lineWidth = rr % 52 === 0 ? 4.0 : 2.2;
        fwg.beginPath(); fwg.arc(0, 0, rr, 0, Math.PI * 2); fwg.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        fwg.strokeStyle = 'rgba(128,216,252,0.42)'; fwg.lineWidth = 2.6;
        fwg.beginPath(); fwg.moveTo(0, 0); fwg.lineTo(Math.cos(a) * 246, Math.sin(a) * 246); fwg.stroke();
      }
      const fwFloorTex = new THREE.CanvasTexture(fwCanvas);
      const fwFloor = new THREE.Mesh(new THREE.CircleGeometry(78, 44), new THREE.MeshBasicMaterial({ map: fwFloorTex, side: THREE.DoubleSide }));
      fwFloor.rotation.x = -Math.PI / 2;
      const fwBase = new THREE.Mesh(new THREE.CylinderGeometry(79, 81, 4.0, 28), new THREE.MeshLambertMaterial({ color: 0x0b2540 }));
      fwBase.position.y = -2.06;

      const fwWallCanvas = document.createElement('canvas'); fwWallCanvas.width = fwWallCanvas.height = 256;
      const fwwg = fwWallCanvas.getContext('2d');
      fwwg.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 36; i++) {
        const y = (i / 36) * 256;
        fwwg.strokeStyle = i % 3 === 0 ? 'rgba(230,252,255,0.82)' : (i % 2 === 0 ? 'rgba(110,224,255,0.68)' : 'rgba(56,162,235,0.52)');
        fwwg.lineWidth = 4 + (i % 4) * 2.5;
        fwwg.beginPath(); fwwg.moveTo(-20, y); fwwg.bezierCurveTo(90, y - 18, 170, y + 18, 276, y - 10); fwwg.stroke();
      }
      const fwWallTex = new THREE.CanvasTexture(fwWallCanvas);
      fwWallTex.wrapS = fwWallTex.wrapT = THREE.RepeatWrapping;
      fwWallTex.repeat.set(6, 2);
      const fwWall = new THREE.Mesh(
        new THREE.CylinderGeometry(77, 74, 40, 40, 1, true),
        new THREE.MeshBasicMaterial({ map: fwWallTex, color: 0xaef6ff, transparent: true, opacity: 0.66, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      fwWall.position.y = 20.0;
      const fwSkyHalo = new THREE.Mesh(new THREE.TorusGeometry(68, 1.8, 8, 40), new THREE.MeshBasicMaterial({ color: 0x9ef6ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      fwSkyHalo.rotation.x = Math.PI / 2; fwSkyHalo.position.y = 38;
      const fwInnerHalo = new THREE.Mesh(new THREE.TorusGeometry(44, 1.2, 8, 36), new THREE.MeshBasicMaterial({ color: 0x52c8ff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false }));
      fwInnerHalo.rotation.x = Math.PI / 2; fwInnerHalo.position.y = 45;
      const fwMoon = new THREE.Mesh(new THREE.CircleGeometry(17, 28), new THREE.MeshBasicMaterial({ color: 0xdcfaff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      fwMoon.rotation.x = Math.PI / 2; fwMoon.position.y = 60;
      const fwMoonRing = new THREE.Mesh(new THREE.RingGeometry(17.5, 24.5, 32), new THREE.MeshBasicMaterial({ color: 0x62d9ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      fwMoonRing.rotation.x = Math.PI / 2; fwMoonRing.position.y = 59.6;
      frostWorldArenaGroup.add(fwFloor, fwBase, fwWall, fwSkyHalo, fwInnerHalo, fwMoon, fwMoonRing);

      const fwSpireGeo = new THREE.ConeGeometry(4.6, 36, 6);
      const fwSpireMat = new THREE.MeshStandardMaterial({ name: 'd:ice', color: 0x9cf4ff, emissive: 0x1d7eb3, emissiveIntensity: 0.65, roughness: 0.15, metalness: 0.3 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const sp = new THREE.Mesh(fwSpireGeo, fwSpireMat);
        sp.position.set(Math.cos(a) * 73, 17, Math.sin(a) * 73);
        sp.rotation.z = (i % 2 === 0 ? 0.2 : -0.2);
        frostWorldArenaGroup.add(sp);
      }
      const fwMoteCount = 260;
      const fwMotePos = new Float32Array(fwMoteCount * 3);
      for (let i = 0; i < fwMoteCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 6 + Math.random() * 66;
        fwMotePos[i * 3] = Math.cos(a) * r;
        fwMotePos[i * 3 + 1] = 1.0 + Math.random() * 34;
        fwMotePos[i * 3 + 2] = Math.sin(a) * r;
      }
      const fwMoteGeo = new THREE.BufferGeometry();
      fwMoteGeo.setAttribute('position', new THREE.BufferAttribute(fwMotePos, 3));
      const fwMotes = new THREE.Points(fwMoteGeo, new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0xe6fbff, size: 1.05, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
      frostWorldArenaGroup.add(fwMotes);
      scene.userData.frostWorldAnim = { fwFloor, fwWall, fwWallTex, fwSkyHalo, fwInnerHalo, fwMotes };
      scene.add(frostWorldArenaGroup);

      // ⑥ 【領域・萬火】(+640, 10, -9200, r = 78m)：沼澤毒蛟血量 ≤ 50% 展開之十柱焚天萬火領域！
      const myriadFireArenaGroup = new THREE.Group();
      myriadFireArenaGroup.position.set(MYRIAD_FIRE_ARENA.x, MYRIAD_FIRE_ARENA.y, MYRIAD_FIRE_ARENA.z);
      const mfCanvas = document.createElement('canvas'); mfCanvas.width = mfCanvas.height = 512 * WD_HD;
      const mfg = mfCanvas.getContext('2d'); mfg.scale(WD_HD, WD_HD);
      mfg.translate(256, 256);
      const mfRad = mfg.createRadialGradient(0, 0, 14, 0, 0, 254);
      mfRad.addColorStop(0, '#5c190a'); mfRad.addColorStop(0.45, '#3b1108');
      mfRad.addColorStop(0.8, '#210a06'); mfRad.addColorStop(1, '#0e0403');
      mfg.fillStyle = mfRad; mfg.fillRect(-256, -256, 512, 512);
      for (let rr = 34; rr <= 240; rr += 34) {
        mfg.strokeStyle = rr % 68 === 0 ? 'rgba(255,112,38,0.68)' : 'rgba(255,190,62,0.42)';
        mfg.lineWidth = rr % 68 === 0 ? 4.5 : 2.5;
        mfg.beginPath(); mfg.arc(0, 0, rr, 0, Math.PI * 2); mfg.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        mfg.strokeStyle = 'rgba(255,96,32,0.48)'; mfg.lineWidth = 3.0;
        mfg.beginPath(); mfg.moveTo(0, 0); mfg.lineTo(Math.cos(a) * 246, Math.sin(a) * 246); mfg.stroke();
      }
      const mfFloorTex = new THREE.CanvasTexture(mfCanvas);
      const mfFloor = new THREE.Mesh(new THREE.CircleGeometry(80, 44), new THREE.MeshBasicMaterial({ map: mfFloorTex, side: THREE.DoubleSide }));
      mfFloor.rotation.x = -Math.PI / 2;
      const mfBase = new THREE.Mesh(new THREE.CylinderGeometry(81, 83, 4.0, 28), new THREE.MeshLambertMaterial({ color: 0x1c0805 }));
      mfBase.position.y = -2.06;
      const mfWall = new THREE.Mesh(
        new THREE.CylinderGeometry(79, 76, 40, 40, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
      );
      mfWall.position.y = 20.0;
      const mfSkyHalo = new THREE.Mesh(new THREE.TorusGeometry(68, 2.0, 8, 40), new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.78, depthWrite: false }));
      mfSkyHalo.rotation.x = Math.PI / 2; mfSkyHalo.position.y = 38;
      myriadFireArenaGroup.add(mfFloor, mfBase, mfWall, mfSkyHalo);

      const mfSpireGeo = new THREE.ConeGeometry(5.0, 34, 6);
      const mfSpireMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x3b1812, emissive: 0xc2340a, emissiveIntensity: 0.65, roughness: 0.45 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const sp = new THREE.Mesh(mfSpireGeo, mfSpireMat);
        sp.position.set(Math.cos(a) * 75, 16, Math.sin(a) * 75);
        sp.rotation.z = (i % 2 === 0 ? 0.2 : -0.2);
        myriadFireArenaGroup.add(sp);
      }
      const mfEmberCnt = 240;
      const mfEmberPos = new Float32Array(mfEmberCnt * 3);
      for (let i = 0; i < mfEmberCnt; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 6 + Math.random() * 68;
        mfEmberPos[i * 3] = Math.cos(a) * r;
        mfEmberPos[i * 3 + 1] = 1.0 + Math.random() * 34;
        mfEmberPos[i * 3 + 2] = Math.sin(a) * r;
      }
      const mfEmberGeo = new THREE.BufferGeometry();
      mfEmberGeo.setAttribute('position', new THREE.BufferAttribute(mfEmberPos, 3));
      const mfEmbers = new THREE.Points(mfEmberGeo, new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0xffa838, size: 1.1, transparent: true, opacity: 0.85, depthWrite: false }));
      myriadFireArenaGroup.add(mfEmbers);
      scene.userData.myriadFireAnim = { mfFloor, mfWall, mfSkyHalo, mfEmbers };
      scene.add(myriadFireArenaGroup);

      // ⑦ 【領域・掏金人的夢想】(-640, 10, -9200, r = 78m)：金神分身展開之金碧輝煌貪念迷魂寶庫！
      const goldDreamArenaGroup = new THREE.Group();
      goldDreamArenaGroup.position.set(GOLD_DREAM_ARENA.x, GOLD_DREAM_ARENA.y, GOLD_DREAM_ARENA.z);
      const gdCanvas = document.createElement('canvas'); gdCanvas.width = gdCanvas.height = 512 * WD_HD;
      const gdg = gdCanvas.getContext('2d'); gdg.scale(WD_HD, WD_HD);
      gdg.translate(256, 256);
      const gdRad = gdg.createRadialGradient(0, 0, 16, 0, 0, 254);
      gdRad.addColorStop(0, '#78500c'); gdRad.addColorStop(0.45, '#543608');
      gdRad.addColorStop(0.82, '#332005'); gdRad.addColorStop(1, '#1c1003');
      gdg.fillStyle = gdRad; gdg.fillRect(-256, -256, 512, 512);
      for (let rr = 34; rr <= 240; rr += 34) {
        gdg.strokeStyle = rr % 68 === 0 ? 'rgba(255,218,86,0.72)' : 'rgba(255,186,44,0.44)';
        gdg.lineWidth = rr % 68 === 0 ? 5.0 : 2.5;
        gdg.beginPath(); gdg.arc(0, 0, rr, 0, Math.PI * 2); gdg.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        gdg.strokeStyle = 'rgba(255,224,102,0.45)'; gdg.lineWidth = 3.0;
        gdg.beginPath(); gdg.moveTo(0, 0); gdg.lineTo(Math.cos(a) * 246, Math.sin(a) * 246); gdg.stroke();
      }
      // 地面方孔古金錢紋樣
      gdg.strokeStyle = 'rgba(255,232,120,0.68)'; gdg.lineWidth = 5;
      gdg.strokeRect(-42, -42, 84, 84);
      const gdFloorTex = new THREE.CanvasTexture(gdCanvas);
      const gdFloor = new THREE.Mesh(new THREE.CircleGeometry(80, 44), new THREE.MeshBasicMaterial({ map: gdFloorTex, side: THREE.DoubleSide }));
      gdFloor.rotation.x = -Math.PI / 2;
      const gdBase = new THREE.Mesh(new THREE.CylinderGeometry(81, 83, 4.0, 28), new THREE.MeshLambertMaterial({ color: 0x2b1b04 }));
      gdBase.position.y = -2.06;
      const gdWall = new THREE.Mesh(
        new THREE.CylinderGeometry(79, 76, 42, 40, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffc838, transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false })
      );
      gdWall.position.y = 21.0;
      const gdSkyHalo = new THREE.Mesh(new THREE.TorusGeometry(62, 1.8, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffe26b, transparent: true, opacity: 0.78 }));
      gdSkyHalo.rotation.x = Math.PI * 0.5; gdSkyHalo.position.y = 38.0;
      goldDreamArenaGroup.add(gdFloor, gdBase, gdWall, gdSkyHalo);

      // 12 座堆疊閃耀的金山元寶堆 ＋ 8 根純金方孔寶錢巨柱！
      const gdGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xffd242, emissive: 0x8f5608, emissiveIntensity: 0.48, metalness: 0.88, roughness: 0.2 });
      const gdBrightGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xfff094, emissive: 0xc27b0e, emissiveIntensity: 0.62, metalness: 0.92, roughness: 0.14 });
      const gdPileGeo = new THREE.ConeGeometry(8.5, 11.5, 7);
      const gdBarGeo = new THREE.BoxGeometry(2.6, 1.1, 1.3);
      const gdCoinGeo = new THREE.CylinderGeometry(2.4, 2.4, 0.45, 12);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.18;
        const r = 56 + (i % 3) * 6;
        const pile = new THREE.Mesh(gdPileGeo, i % 2 === 0 ? gdGoldMat : gdBrightGoldMat);
        pile.position.set(Math.cos(a) * r, 5.4, Math.sin(a) * r);
        pile.scale.set(0.85 + (i % 3) * 0.22, 0.8 + (i % 4) * 0.25, 0.85 + (i % 3) * 0.22);
        goldDreamArenaGroup.add(pile);
        for (let b = 0; b < 3; b++) {
          const bar = new THREE.Mesh(gdBarGeo, gdBrightGoldMat);
          bar.position.set(Math.cos(a) * (r - 6) + (b - 1) * 2.2, 0.6 + b * 0.5, Math.sin(a) * (r - 6));
          bar.rotation.y = a + b * 0.6;
          goldDreamArenaGroup.add(bar);
        }
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 34, 8), gdGoldMat);
        pil.position.set(Math.cos(a) * 70, 17, Math.sin(a) * 70);
        const coinTop = new THREE.Mesh(gdCoinGeo, gdBrightGoldMat);
        coinTop.rotation.x = Math.PI * 0.5; coinTop.rotation.z = a;
        coinTop.position.set(Math.cos(a) * 70, 35.5, Math.sin(a) * 70);
        goldDreamArenaGroup.add(pil, coinTop);
      }
      const gdSparkCount = 260;
      const gdSparkPos = new Float32Array(gdSparkCount * 3);
      for (let i = 0; i < gdSparkCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = 8 + Math.random() * 68;
        gdSparkPos[i * 3] = Math.cos(a) * rr;
        gdSparkPos[i * 3 + 1] = 1.5 + Math.random() * 34;
        gdSparkPos[i * 3 + 2] = Math.sin(a) * rr;
      }
      const gdSparkGeo = new THREE.BufferGeometry();
      gdSparkGeo.setAttribute('position', new THREE.BufferAttribute(gdSparkPos, 3));
      const gdSparks = new THREE.Points(gdSparkGeo, new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0xffe46b, size: 1.25, transparent: true, opacity: 0.88, depthWrite: false }));
      goldDreamArenaGroup.add(gdSparks);
      scene.userData.goldDreamAnim = { gdFloor, gdWall, gdSkyHalo, gdSparks };
      scene.add(goldDreamArenaGroup);

      // ⑧ 【夢魘領域・十歲屠村之夜】(0, 10, -9420, r = 78m)：千手樹妖・姥姥重現主角十歲屠村火海夢魘！
      const nightmareArenaGroup = new THREE.Group();
      nightmareArenaGroup.position.set(NIGHTMARE_VILLAGE_ARENA.x, NIGHTMARE_VILLAGE_ARENA.y, NIGHTMARE_VILLAGE_ARENA.z);
      const nmC = document.createElement('canvas'); nmC.width = nmC.height = 512 * WD_HD;
      const nmg = nmC.getContext('2d'); nmg.scale(WD_HD, WD_HD);
      nmg.fillStyle = '#180909'; nmg.fillRect(0, 0, 512, 512);
      const nmRad = nmg.createRadialGradient(256, 256, 20, 256, 256, 250);
      nmRad.addColorStop(0, '#3a1410'); nmRad.addColorStop(0.55, '#220b09'); nmRad.addColorStop(1, '#0e0404');
      nmg.fillStyle = nmRad; nmg.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 180; i++) {
        nmg.fillStyle = i % 3 === 0 ? 'rgba(255,86,28,0.45)' : 'rgba(140,18,18,0.38)';
        nmg.beginPath(); nmg.arc((i * 89) % 512, (i * 149) % 512, 3 + (i % 10), 0, Math.PI * 2); nmg.fill();
      }
      const nmFloorTex = new THREE.CanvasTexture(nmC);
      const nmFloor = new THREE.Mesh(new THREE.CircleGeometry(80, 44), new THREE.MeshBasicMaterial({ map: nmFloorTex, side: THREE.DoubleSide }));
      nmFloor.rotation.x = -Math.PI / 2;
      const nmBase = new THREE.Mesh(new THREE.CylinderGeometry(81, 83, 4.0, 28), new THREE.MeshLambertMaterial({ color: 0x120505 }));
      nmBase.position.y = -2.06;
      const nmWall = new THREE.Mesh(
        new THREE.CylinderGeometry(79, 76, 44, 40, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x7a0c14, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
      );
      nmWall.position.y = 22.0;
      // 懸於黑夜低空的巨型【血月】
      const nmBloodMoon = new THREE.Mesh(
        new THREE.SphereGeometry(16, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0xd91c28 })
      );
      nmBloodMoon.position.set(0, 44, -68);
      nightmareArenaGroup.add(nmFloor, nmBase, nmWall, nmBloodMoon);

      // 10 座正在熊熊燃燒的焦黑村屋殘影＋火柱（重現十歲屠村當晚火海！）
      const nmWoodMat = new THREE.MeshLambertMaterial({ name: 'd:wood', color: 0x1c120e });
      const nmRoofMat = new THREE.MeshLambertMaterial({ name: 'd:roof', color: 0x261410 });
      const nmFlameMat = new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
      const nmFlameCoreMat = new THREE.MeshBasicMaterial({ color: 0xffd24d, transparent: true, opacity: 0.9, depthWrite: false });
      const nmFlames = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.31;
        const hr = 52 + (i % 3) * 7;
        const hx = Math.cos(a) * hr, hz = Math.sin(a) * hr;
        const hut = new THREE.Group();
        hut.position.set(hx, 0, hz);
        hut.rotation.y = -a + Math.PI * 0.5;
        const body = new THREE.Mesh(new THREE.BoxGeometry(9.5, 6.2, 7.2), nmWoodMat); body.position.y = 3.1;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 4.2, 4), nmRoofMat); roof.position.y = 8.2; roof.rotation.y = Math.PI * 0.25;
        const flOuter = new THREE.Mesh(new THREE.ConeGeometry(3.8, 11.5, 7), nmFlameMat); flOuter.position.set(0, 9.5, 0);
        const flCore = new THREE.Mesh(new THREE.ConeGeometry(2.0, 8.2, 6), nmFlameCoreMat); flCore.position.set(0, 8.5, 0);
        hut.add(body, roof, flOuter, flCore);
        nightmareArenaGroup.add(hut);
        nmFlames.push({ flOuter, flCore, phase: i * 0.9 });
      }
      // 燃燒餘燼粒子
      const nmAshCount = 260;
      const nmAshPos = new Float32Array(nmAshCount * 3);
      for (let i = 0; i < nmAshCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = 6 + Math.random() * 68;
        nmAshPos[i * 3] = Math.cos(a) * rr;
        nmAshPos[i * 3 + 1] = 1.0 + Math.random() * 34;
        nmAshPos[i * 3 + 2] = Math.sin(a) * rr;
      }
      const nmAshGeo = new THREE.BufferGeometry();
      nmAshGeo.setAttribute('position', new THREE.BufferAttribute(nmAshPos, 3));
      const nmAsh = new THREE.Points(nmAshGeo, new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0xff6222, size: 1.15, transparent: true, opacity: 0.85, depthWrite: false }));
      nightmareArenaGroup.add(nmAsh);
      scene.userData.nightmareArenaAnim = { nmWall, nmFlames, nmAsh, nmBloodMoon };
      scene.add(nightmareArenaGroup);

      // ======================================================================
      // 新手村重生點正後方【真正隱蔽的曲折山縫密徑】(z: 102..226) → 群山深谷【妖族護族機關・黃金神殿核心】(z: 226..468)
      // 村裡望去只見枯井後方的普通亂石密林與山坡，完全看不出後面藏著神殿；鑽進窄縫拐過山壁才豁然開朗！
      // ======================================================================
      const goldSanctumGroup = new THREE.Group();
      const gsTrailCenterX = (z) => {
        const t = Math.max(0, Math.min(1, (z - 102) / 118));
        return Math.sin(t * Math.PI) * 11.0;
      };
      const gsCliffMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x1d232c, roughness: 0.96 });
      const gsStoneMat = new THREE.MeshLambertMaterial({ name: 'd:pave', color: 0x3b3d36 });
      const gsDirtMat = new THREE.MeshLambertMaterial({ name: 'd:soil', color: 0x262f1f });
      const gsBarkMat = new THREE.MeshLambertMaterial({ name: 'd:wood', color: 0x2d2118 });
      const gsLeafMat = new THREE.MeshLambertMaterial({ name: 'd:leaf', color: 0x1a2d24 }); // 與新手村同色系深松綠，完全融為一體！
      const gsBronzeMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0x8a6424, emissive: 0x3b2406, emissiveIntensity: 0.28, metalness: 0.78, roughness: 0.34 });
      const gsGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xe6b43a, emissive: 0x734a08, emissiveIntensity: 0.42, metalness: 0.88, roughness: 0.22 });
      const gsSealRedMat = new THREE.MeshBasicMaterial({ color: 0xff5a2b, transparent: true, opacity: 0.78, side: THREE.DoubleSide });

      // 1. 曲折窄小山縫密徑：順著 S 彎鋪設狹窄暗土路、半埋青苔碎石、緊逼兩側的天然山岩與雜木（絕無華麗大道感！）
      const gsPebbleGeo = new THREE.BoxGeometry(1.15, 0.12, 1.25);
      const gsBushGeo = new THREE.DodecahedronGeometry(1.9, 0);
      const gsRockGeo = new THREE.DodecahedronGeometry(3.8, 0);
      const gsTrunkGeo = new THREE.CylinderGeometry(0.32, 0.52, 6.2, 6);
      const gsCrownGeo = new THREE.ConeGeometry(2.9, 7.6, 6);
      for (let z = 104; z <= 222; z += 7.5) {
        const cx = gsTrailCenterX(z);
        const gy = getHeightAt(cx, z);
        // 僅約 3.4m 寬的暗色草土小徑片（與周圍泥土毫無違和）
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 9.0), gsDirtMat);
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(cx, gy + 0.02, z);
        goldSanctumGroup.add(patch);

        // 零星半埋於泥土中的小青苔石（不連成明顯石板大道）
        if (Math.floor(z) % 2 === 0) {
          const sl = new THREE.Mesh(gsPebbleGeo, gsStoneMat);
          sl.position.set(cx + Math.sin(z) * 0.45, gy + 0.03, z);
          sl.rotation.y = z * 0.4;
          goldSanctumGroup.add(sl);
        }

        for (const side of [-1, 1]) {
          // 入口處 (z: 104..116) 用雜草灌木緊密半遮掩，像毫不起眼的灌木山縫
          const bx = cx + side * (z < 118 ? 1.85 : 2.6 + (z % 3) * 0.3);
          const bush = new THREE.Mesh(gsBushGeo, gsLeafMat);
          bush.scale.set(1.15, 0.85, 1.1);
          bush.position.set(bx, getHeightAt(bx, z) + 0.9, z);
          goldSanctumGroup.add(bush);

          // 緊貼窄縫兩側的天然深色岩壁（完全遮擋村裡看向南方的視線！）
          const rx = cx + side * (5.6 + (z % 4) * 0.6);
          const rk = new THREE.Mesh(gsRockGeo, gsCliffMat);
          rk.scale.set(1.4, 2.2 + (z % 3) * 0.45, 1.4);
          rk.position.set(rx, getHeightAt(rx, z) + 3.2, z + 1.5);
          goldSanctumGroup.add(rk);

          // 兩側低調暗綠村松
          const tx = cx + side * (4.2 + (z % 3) * 0.55);
          const ty = getHeightAt(tx, z);
          const tr = new THREE.Mesh(gsTrunkGeo, gsBarkMat); tr.position.set(tx, ty + 3.1, z);
          const cr = new THREE.Mesh(gsCrownGeo, gsLeafMat); cr.position.set(tx, ty + 7.8, z);
          goldSanctumGroup.add(tr, cr);
        }
      }
      // 村南遮景天然山丘（擋住 z=155 處正南方的直線視線，迫使玩家沿著 S 彎向右繞過這座山壁才看到神殿！）
      const blindHill = new THREE.Mesh(new THREE.ConeGeometry(16.5, 22, 7), gsCliffMat);
      blindHill.position.set(-10.5, 9.5, 152);
      const blindHill2 = new THREE.Mesh(new THREE.ConeGeometry(14.5, 19, 7), gsCliffMat);
      blindHill2.position.set(24.5, 8.5, 168);
      goldSanctumGroup.add(blindHill, blindHill2);

      // 打敗沼澤毒蛟後才點亮的【極微弱引路金螢】（僅在入口與轉彎處微弱閃爍，保持隱密感！）
      const goldPathHintGroup = new THREE.Group();
      goldPathHintGroup.visible = false;
      const hintOrbGeo = new THREE.OctahedronGeometry(0.26, 0);
      const hintOrbMat = new THREE.MeshBasicMaterial({ color: 0xffdf6b, transparent: true, opacity: 0.72 });
      const hintOrbs = [];
      for (let z = 104; z <= 216; z += 18) {
        const hx = gsTrailCenterX(z);
        const orb = new THREE.Mesh(hintOrbGeo, hintOrbMat);
        orb.position.set(hx, getHeightAt(hx, z) + 1.25, z);
        goldPathHintGroup.add(orb);
        hintOrbs.push({ mesh: orb, baseY: orb.position.y, phase: z * 0.25 });
      }
      goldSanctumGroup.add(goldPathHintGroup);

      // 2. 低調嵌於山谷出口的【妖族古機關石門】(z = 226，高僅 11.5m，不會從村裡露出頭來！)
      const gateArch = new THREE.Group();
      gateArch.position.set(0, 2.0, 226);
      for (const side of [-1, 1]) {
        const gp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 11.5, 3.8), gsBronzeMat);
        gp.position.set(side * 8.2, 5.75, 0);
        gateArch.add(gp);
      }
      const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(20, 2.4, 4.2), gsBronzeMat);
      gateBeam.position.set(0, 11.2, 0);
      const gateGear = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.45, 8, 22), gsGoldMat);
      gateGear.position.set(0, 13.0, 0);
      gateArch.add(gateBeam, gateGear);
      goldSanctumGroup.add(gateArch);

      // 3. 藏身於群山深谷內的【妖族護族機關・黃金神殿核心】大戰場 (center: 0, 345, r = 120m, y = 2.0m)
      //    徹底移除了所有穿模進戰場的舊遠山，改以戰場外圍 r = 136m 的天然群山絕壁環抱！
      const sanctumArena = new THREE.Group();
      sanctumArena.position.set(GOLD_GOD_ARENA_CENTER.x, 2.0, GOLD_GOD_ARENA_CENTER.z);

      // 繪製精密妖族金輪機關地板紋理
      const gsC = document.createElement('canvas'); gsC.width = gsC.height = 512 * WD_HD;
      const gsg = gsC.getContext('2d'); gsg.scale(WD_HD, WD_HD);
      gsg.translate(256, 256);
      const gsRad = gsg.createRadialGradient(0, 0, 12, 0, 0, 254);
      gsRad.addColorStop(0, '#594218'); gsRad.addColorStop(0.38, '#382a13');
      gsRad.addColorStop(0.75, '#241b0e'); gsRad.addColorStop(1, '#14100a');
      gsg.fillStyle = gsRad; gsg.fillRect(-256, -256, 512, 512);
      for (let rr = 28; rr <= 242; rr += 30) {
        gsg.strokeStyle = rr % 60 === 0 ? 'rgba(242,190,68,0.68)' : 'rgba(186,132,42,0.42)';
        gsg.lineWidth = rr % 60 === 0 ? 4.5 : 2.2;
        gsg.beginPath(); gsg.arc(0, 0, rr, 0, Math.PI * 2); gsg.stroke();
      }
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        gsg.strokeStyle = i % 2 === 0 ? 'rgba(245,198,74,0.48)' : 'rgba(220,76,42,0.36)';
        gsg.lineWidth = i % 2 === 0 ? 3.2 : 2.0;
        gsg.beginPath(); gsg.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); gsg.lineTo(Math.cos(a) * 246, Math.sin(a) * 246); gsg.stroke();
      }
      const gsFloorTex = new THREE.CanvasTexture(gsC);
      const gsFloor = new THREE.Mesh(new THREE.CircleGeometry(122, 56), new THREE.MeshBasicMaterial({ map: gsFloorTex, side: THREE.DoubleSide }));
      gsFloor.rotation.x = -Math.PI / 2; gsFloor.position.y = 0.06;
      const gsFloorBase = new THREE.Mesh(new THREE.CylinderGeometry(126, 130, 5.0, 40), new THREE.MeshLambertMaterial({ color: 0x1c160c }));
      gsFloorBase.position.y = -2.5;
      sanctumArena.add(gsFloor, gsFloorBase);

      // 戰場最外圍 (r = 144m，完全在 120m 戰場之外零穿模！) 環抱神殿的天然群山山谷屏障
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        // 留出正北入口 (sin(a) < -0.92)
        if (Math.sin(a) < -0.90 && Math.abs(Math.cos(a)) < 0.35) continue;
        const mr = 20 + (i % 4) * 5;
        const mh = 38 + (i % 5) * 9;
        const pk = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), gsCliffMat);
        pk.position.set(Math.cos(a) * 146, mh * 0.44 - 4, Math.sin(a) * 146);
        pk.rotation.y = i * 0.7;
        sanctumArena.add(pk);
      }

      // 6 座矗立於聖殿四周的巨型旋轉【妖族黃金機關齒輪】！
      const sanctumGears = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.52;
        if (Math.abs(Math.cos(a)) < 0.25 && Math.sin(a) < 0) continue;
        const gearGrp = new THREE.Group();
        gearGrp.position.set(Math.cos(a) * 116, 17, Math.sin(a) * 116);
        gearGrp.rotation.y = -a + Math.PI * 0.5;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.5, 8, 24), gsGoldMat);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2.8, 10), gsBronzeMat);
        hub.rotation.x = Math.PI * 0.5;
        gearGrp.add(ring, hub);
        for (let t = 0; t < 12; t++) {
          const ta = (t / 12) * Math.PI * 2;
          const tooth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.8, 2.0), gsGoldMat);
          tooth.position.set(Math.cos(ta) * 15.2, Math.sin(ta) * 15.2, 0);
          tooth.rotation.z = ta - Math.PI * 0.5;
          gearGrp.add(tooth);
        }
        for (let sp = 0; sp < 4; sp++) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(25, 1.2, 1.2), gsBronzeMat);
          spoke.rotation.z = (sp / 4) * Math.PI;
          gearGrp.add(spoke);
        }
        sanctumArena.add(gearGrp);
        sanctumGears.push({ grp: gearGrp, spd: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.08) });
      }

      // 8 根鎮壓金神的【妖族血符玄金柱】（壓低高度至 24m 藏身山谷內，進谷才震撼現身！）
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.39;
        const px = Math.cos(a) * 106, pz = Math.sin(a) * 106;
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 24, 8), gsBronzeMat);
        pil.position.set(px, 12, pz);
        const band = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.4, 6, 16), gsSealRedMat);
        band.rotation.x = Math.PI * 0.5; band.position.set(px, 16, pz);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), gsGoldMat);
        orb.position.set(px, 26, pz);
        sanctumArena.add(pil, band, orb);
      }

      // 聖殿內高空旋轉【九元素金神星環】（高度 26m 藏於群山山谷之內）
      const sanctumSkyRing = new THREE.Mesh(new THREE.TorusGeometry(76, 1.35, 8, 48), gsGoldMat);
      sanctumSkyRing.rotation.x = Math.PI * 0.5; sanctumSkyRing.position.y = 26;
      sanctumArena.add(sanctumSkyRing);

      goldSanctumGroup.add(sanctumArena);
      scene.add(goldSanctumGroup);
      scene.userData.goldSanctumAnim = { gateGear, sanctumGears, sanctumSkyRing, goldPathHintGroup, hintOrbs };

      // ======================================================================
      // 破開妖族護族機關（擊敗金神分身）後開啟：
      // ① 沼澤毒蛟戰場地板【妖族內部螺旋入口】(0, 6, -8220) — 踩上去按 9 潛入妖族內部！
      // ② 【妖族內部・參天古木妖林】(420, 6, -8180..-8640) — 樹妖領地！
      // ======================================================================
      const spiralC = document.createElement('canvas'); spiralC.width = spiralC.height = 512 * WD_HD;
      const spg = spiralC.getContext('2d'); spg.scale(WD_HD, WD_HD);
      spg.translate(256, 256);
      const spRad = spg.createRadialGradient(0, 0, 10, 0, 0, 248);
      spRad.addColorStop(0, 'rgba(255, 242, 160, 0.96)');
      spRad.addColorStop(0.28, 'rgba(56, 232, 148, 0.85)');
      spRad.addColorStop(0.68, 'rgba(18, 92, 62, 0.72)');
      spRad.addColorStop(1, 'rgba(8, 28, 18, 0)');
      spg.fillStyle = spRad;
      spg.beginPath(); spg.arc(0, 0, 248, 0, Math.PI * 2); spg.fill();
      for (let arm = 0; arm < 5; arm++) {
        const baseA = (arm / 5) * Math.PI * 2;
        spg.strokeStyle = arm % 2 === 0 ? 'rgba(255, 224, 102, 0.92)' : 'rgba(120, 255, 186, 0.88)';
        spg.lineWidth = 11;
        spg.beginPath();
        for (let k = 0; k <= 34; k++) {
          const f = k / 34;
          const a = baseA + f * 4.4;
          const rr = 14 + f * 222;
          if (k === 0) spg.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else spg.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        spg.stroke();
      }
      const spiralTex = new THREE.CanvasTexture(spiralC);

      const makeSpiralPortal = (x, y, z) => {
        const grp = new THREE.Group();
        grp.position.set(x, y, z);
        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(12.5, 40),
          new THREE.MeshBasicMaterial({ map: spiralTex, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false })
        );
        disc.rotation.x = -Math.PI * 0.5; disc.position.y = 0.22;
        const outerRing = new THREE.Mesh(
          new THREE.TorusGeometry(12.2, 0.52, 12, 96),
          new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.88 })
        );
        outerRing.rotation.x = Math.PI * 0.5; outerRing.position.y = 0.35;
        const innerVortex = new THREE.Mesh(
          new THREE.CylinderGeometry(7.2, 2.2, 16, 20, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x4effa6, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
        );
        innerVortex.position.y = 8.0;
        grp.add(disc, outerRing, innerVortex);
        grp.userData = { disc, outerRing, innerVortex };
        return grp;
      };

      const swampYaozuSpiralGroup = makeSpiralPortal(SWAMP_YAOZU_SPIRAL_POS.x, 6.0, SWAMP_YAOZU_SPIRAL_POS.z);
      swampYaozuSpiralGroup.visible = false; // 擊敗金神分身破開妖族護族機關後自動開啟！
      scene.add(swampYaozuSpiralGroup);

      // ② 【妖族內部・參天古木妖林】 (x: 280..560, z: -8140..-8660, y = 6.0)
      const yaozuInnerGroup = new THREE.Group();
      const yiGroundC = document.createElement('canvas'); yiGroundC.width = yiGroundC.height = 512;
      const yig = yiGroundC.getContext('2d');
      yig.fillStyle = '#15291c'; yig.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 650; i++) {
        const bx = (i * 73) % 512, by = (i * 139) % 512, br = 14 + (i % 14) * 3, bg = yig.createRadialGradient(bx, by, 1, bx, by, br); bg.addColorStop(0, i % 3 === 0 ? 'rgba(46,110,72,0.3)' : 'rgba(18,42,26,0.4)'); bg.addColorStop(1, 'rgba(20,40,28,0)');
        yig.fillStyle = bg; yig.fillRect(bx - br, by - br, br * 2, br * 2);
      }
      const yiGroundTex = new THREE.CanvasTexture(yiGroundC);
      yiGroundTex.wrapS = yiGroundTex.wrapT = THREE.RepeatWrapping;
      yiGroundTex.repeat.set(3, 5);
      const yiFloor = new THREE.Mesh(new THREE.PlaneGeometry(290, 560), new THREE.MeshLambertMaterial({ name: 'd:soil', map: yiGroundTex }));
      yiFloor.rotation.x = -Math.PI * 0.5;
      yiFloor.position.set(YAOZU_INNER_CENTER.x, 6.02, YAOZU_INNER_CENTER.z);
      yaozuInnerGroup.add(yiFloor);
      { const L = []; for (let i = 0; i < 230; i++) { const z = 268 - i * 2.33, x = (_wdHash(i, 1, 3) - 0.5) * 8.4 + Math.sin(z * 0.03) * 2.4, w = 1.5 + _wdHash(i, 2, 3) * 2.1; if (Math.abs(z - 260) > 14) L.push([x, _wdHash(i, 3, 3) * 0.03, z, w, 0.14, 1.2 + _wdHash(i, 4, 3) * 1.1, 0.05, (_wdHash(i, 5, 3) - 0.5) * 0.9]); } // 中央古道：半埋的石板
        const p = new THREE.Mesh(_wdBoxes(L), new THREE.MeshStandardMaterial({ name: 'd:pave', color: 0x5c7a66, roughness: 0.88 })); p.position.set(YAOZU_INNER_CENTER.x, 6.06, YAOZU_INNER_CENTER.z); p.userData.noSlab = 1; yaozuInnerGroup.add(p); }

      // 返回沼澤的螺旋出口（踩上按 9 返回沼澤毒蛟戰場）
      const yaozuReturnSpiral = makeSpiralPortal(YAOZU_INNER_ENTRY.x, 6.0, YAOZU_INNER_ENTRY.z);
      yaozuInnerGroup.add(yaozuReturnSpiral);

      // 28 棵參天古妖靈木＋發光翡翠妖紋＋遠處妖族古殿剪影
      const yiBarkMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x2b1e16, roughness: 0.88 });
      const yiCanopyMat = new THREE.MeshStandardMaterial({ name: 'd:leaf', color: 0x164a2e, emissive: 0x082416, emissiveIntensity: 0.35, roughness: 0.72 });
      const yiGlowMat = new THREE.MeshBasicMaterial({ color: 0x58ffb2, transparent: true, opacity: 0.82 });
      const yiGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xd9a838, emissive: 0x6b4608, emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.25 });
      const yiTrunkGeo = new THREE.CylinderGeometry(1.8, 3.2, 26, 8);
      const yiRootGeo = new THREE.ConeGeometry(2.6, 8.5, 5);
      const yiCanopyGeo = new THREE.DodecahedronGeometry(9.5, 1);
      for (let i = 0; i < 28; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const tx = YAOZU_INNER_CENTER.x + side * (26 + (i % 4) * 24);
        const tz = -8165 - row * 34;
        const tr = new THREE.Mesh(yiTrunkGeo, yiBarkMat); tr.position.set(tx, 19, tz);
        const can = new THREE.Mesh(yiCanopyGeo, yiCanopyMat); can.scale.set(1.25, 0.72, 1.25); can.position.set(tx, 33, tz);
        const runeRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 6, 16), yiGlowMat);
        runeRing.rotation.x = Math.PI * 0.5; runeRing.position.set(tx, 12.5, tz);
        yaozuInnerGroup.add(tr, can, runeRing);
        for (let r = 0; r < 3; r++) {
          const ra = (r / 3) * Math.PI * 2 + i;
          const rt = new THREE.Mesh(yiRootGeo, yiBarkMat);
          rt.position.set(tx + Math.cos(ra) * 3.0, 8.2, tz + Math.sin(ra) * 3.0);
          rt.rotation.set(Math.sin(ra) * 0.55, 0, -Math.cos(ra) * 0.55);
          yaozuInnerGroup.add(rt);
        }
      }
      // 妖族內部古石拱門牌坊 (z = -8235)
      const yiArch = new THREE.Group(); yiArch.position.set(YAOZU_INNER_CENTER.x, 6.0, -8235);
      for (const s of [-1, 1]) {
        const p1 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 22, 8), yiBarkMat); p1.position.set(s * 14, 11, 0);
        const lnt = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), yiGlowMat); lnt.position.set(s * 14, 23.2, 0);
        yiArch.add(p1, lnt);
      }
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(34, 3.0, 3.6), yiGoldMat); archTop.position.set(0, 21.5, 0);
      yiArch.add(archTop);
      yaozuInnerGroup.add(yiArch);

      // 妖族靈林飄浮螢綠靈孢粒子
      const yiSporeCount = 260;
      const yiSporePos = new Float32Array(yiSporeCount * 3);
      for (let i = 0; i < yiSporeCount; i++) {
        yiSporePos[i * 3] = YAOZU_INNER_CENTER.x + (Math.random() - 0.5) * 240;
        yiSporePos[i * 3 + 1] = 7.5 + Math.random() * 24;
        yiSporePos[i * 3 + 2] = YAOZU_INNER_CENTER.z + (Math.random() - 0.5) * 480;
      }
      const yiSporeGeo = new THREE.BufferGeometry();
      yiSporeGeo.setAttribute('position', new THREE.BufferAttribute(yiSporePos, 3));
      const yiSpores = new THREE.Points(yiSporeGeo, new THREE.PointsMaterial({ map: wdDotTexture(),  color: 0x7dffbe, size: 0.95, transparent: true, opacity: 0.82, depthWrite: false }));
      yaozuInnerGroup.add(yiSpores);
      // ③ 妖林最深處：【枯血古祭壇】（千手樹妖・姥姥戰場, center: 420, 6.0, -8720, r = 104m）
      const laolaoAltar = new THREE.Group();
      laolaoAltar.position.set(YAOZU_LAOLAO_CENTER.x, 6.0, YAOZU_LAOLAO_CENTER.z);
      const laC = document.createElement('canvas'); laC.width = laC.height = 512 * WD_HD;
      const lag = laC.getContext('2d'); lag.scale(WD_HD, WD_HD);
      lag.translate(256, 256);
      const laRad = lag.createRadialGradient(0, 0, 14, 0, 0, 252);
      laRad.addColorStop(0, '#4a1014'); laRad.addColorStop(0.42, '#2a1212');
      laRad.addColorStop(0.78, '#171c15'); laRad.addColorStop(1, '#0d140e');
      lag.fillStyle = laRad; lag.fillRect(-256, -256, 512, 512);
      for (let rr = 34; rr <= 238; rr += 34) {
        lag.strokeStyle = rr % 68 === 0 ? 'rgba(214,42,56,0.62)' : 'rgba(64,196,120,0.36)';
        lag.lineWidth = rr % 68 === 0 ? 4.5 : 2.2;
        lag.beginPath(); lag.arc(0, 0, rr, 0, Math.PI * 2); lag.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        lag.strokeStyle = 'rgba(180,28,42,0.45)'; lag.lineWidth = 3.2;
        lag.beginPath(); lag.moveTo(0, 0); lag.lineTo(Math.cos(a) * 244, Math.sin(a) * 244); lag.stroke();
      }
      const laFloorTex = new THREE.CanvasTexture(laC);
      const laFloor = new THREE.Mesh(new THREE.CircleGeometry(106, 48), new THREE.MeshBasicMaterial({ map: laFloorTex, side: THREE.DoubleSide }));
      laFloor.rotation.x = -Math.PI / 2; laFloor.position.y = 0.08;
      laolaoAltar.add(laFloor);

      // 8 棵圍繞祭壇的彎曲千年血枯古樹＋垂吊【幽綠＆暗紅妖魂燈籠】！
      const laLanterns = [];
      const laGreenLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0x58ffb2 });
      const laRedLanternMat = new THREE.MeshBasicMaterial({ name: 'd:none', color: 0xff3b4a });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.39;
        if (Math.sin(a) > 0.85 && Math.abs(Math.cos(a)) < 0.35) continue; // 留出南側古木林入口
        const tx = Math.cos(a) * 96, tz = Math.sin(a) * 96;
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.8, 30, 8), yiBarkMat);
        tr.position.set(tx, 15, tz);
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 18, 6), yiBarkMat);
        branch.position.set(tx * 0.9, 24, tz * 0.9);
        branch.rotation.z = Math.cos(a) * 0.7; branch.rotation.x = -Math.sin(a) * 0.7;
        const lnt = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), i % 2 === 0 ? laRedLanternMat : laGreenLanternMat);
        lnt.position.set(tx * 0.84, 18.5, tz * 0.84);
        laolaoAltar.add(tr, branch, lnt);
        laLanterns.push({ mesh: lnt, baseY: 18.5, phase: i * 1.1 });
      }
      yaozuInnerGroup.add(laolaoAltar);

      // ④ 隔開古木林祭壇與懸空山巔的【巍峨巨山山脊】(x = 575, z = -8720)：打敗姥姥後會被大鵬王一陣狂風直接吹越這座大山！
      const divMountainMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x1e2824, roughness: 0.94 });
      for (let m = -2; m <= 2; m++) {
        const mh = 96 - Math.abs(m) * 12;
        const mr = 38 - Math.abs(m) * 4;
        const pk = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), divMountainMat);
        pk.position.set(578 + (m % 2) * 14, mh * 0.45, -8720 + m * 46);
        pk.rotation.y = m * 0.8;
        yaozuInnerGroup.add(pk);
      }

      // ⑤ 【懸空山巔・大鵬神台】(740, 72, -8720, r = 128m)：懸浮於萬丈雲海之上的金翅大鵬王戰場！
      const rocPeakGroup = new THREE.Group();
      rocPeakGroup.position.set(ROC_PEAK_CENTER.x, 72.0, ROC_PEAK_CENTER.z);

      const rpC = document.createElement('canvas'); rpC.width = rpC.height = 512 * WD_HD;
      const rpg = rpC.getContext('2d'); rpg.scale(WD_HD, WD_HD);
      rpg.translate(256, 256);
      const rpRad = rpg.createRadialGradient(0, 0, 14, 0, 0, 252);
      rpRad.addColorStop(0, '#6e5628'); rpRad.addColorStop(0.45, '#473a22');
      rpRad.addColorStop(0.82, '#2d261a'); rpRad.addColorStop(1, '#1a1612');
      rpg.fillStyle = rpRad; rpg.fillRect(-256, -256, 512, 512);
      for (let rr = 32; rr <= 240; rr += 32) {
        rpg.strokeStyle = rr % 64 === 0 ? 'rgba(255,214,74,0.72)' : 'rgba(220,170,64,0.38)';
        rpg.lineWidth = rr % 64 === 0 ? 4.5 : 2.2;
        rpg.beginPath(); rpg.arc(0, 0, rr, 0, Math.PI * 2); rpg.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        rpg.strokeStyle = 'rgba(255,216,84,0.42)'; rpg.lineWidth = 2.6;
        rpg.beginPath(); rpg.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); rpg.lineTo(Math.cos(a) * 246, Math.sin(a) * 246); rpg.stroke();
      }
      const rpFloorTex = new THREE.CanvasTexture(rpC);
      const rpFloor = new THREE.Mesh(new THREE.CircleGeometry(130, 56), new THREE.MeshBasicMaterial({ map: rpFloorTex, side: THREE.DoubleSide }));
      rpFloor.rotation.x = -Math.PI * 0.5; rpFloor.position.y = 0.08;
      // 懸浮倒錐形巨岩島底座（懸空山巔靈魂外觀！）
      const rpRockBase = new THREE.Mesh(new THREE.ConeGeometry(132, 62, 16), new THREE.MeshLambertMaterial({ color: 0x2b2520 }));
      rpRockBase.rotation.x = Math.PI; rpRockBase.position.y = -31.2;
      rocPeakGroup.add(rpFloor, rpRockBase);

      // 圍繞懸空山巔的 8 根【金鵬展翼圖騰巨柱】＋ 底部翻湧雲海環！
      const rpGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xffd23f, emissive: 0x996008, emissiveIntensity: 0.48, metalness: 0.88, roughness: 0.2 });
      const rpStoneMat = new THREE.MeshLambertMaterial({ name: 'd:pave', color: 0x453e34 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.39;
        const px = Math.cos(a) * 122, pz = Math.sin(a) * 122;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 26, 8), rpStoneMat);
        col.position.set(px, 13, pz);
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.2, 2.2), rpGoldMat);
        wingL.position.set(px, 24.5, pz); wingL.rotation.y = -a; wingL.rotation.z = 0.25;
        const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 0), rpGoldMat);
        beacon.position.set(px, 28, pz);
        rocPeakGroup.add(col, wingL, beacon);
      }
      const rpCloudRing = new THREE.Group();
      const rpCloudMat = new THREE.MeshBasicMaterial({ color: 0xf6eedc, transparent: true, opacity: 0.36, depthWrite: false });
      for (let c = 0; c < 18; c++) {
        const a = (c / 18) * Math.PI * 2;
        const cl = new THREE.Mesh(new THREE.SphereGeometry(18 + (c % 4) * 5, 10, 8), rpCloudMat);
        cl.scale.set(1.8, 0.38, 1.4);
        cl.position.set(Math.cos(a) * (138 + (c % 3) * 14), -8 - (c % 3) * 6, Math.sin(a) * (138 + (c % 3) * 14));
        rpCloudRing.add(cl);
      }
      const rpSkyHalo = new THREE.Mesh(new THREE.TorusGeometry(96, 1.5, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.65 }));
      rpSkyHalo.rotation.x = Math.PI * 0.5; rpSkyHalo.position.y = 48;
      rocPeakGroup.add(rpCloudRing, rpSkyHalo);
      scene.add(rocPeakGroup);


      // ⑤b 懸空山巔東緣【地心火山裂谷直線下落斷崖】(x: 850..892, z = -8720)：走過去即可直線墜落地心火山！
      const dropBridgeGroup = new THREE.Group();
      dropBridgeGroup.position.set(132, 0, 0);
      const dbStoneMat = new THREE.MeshLambertMaterial({ name: 'd:pave', color: 0x2b1e1a });
      const dbMagmaMat = new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.88 });
      const dbSlab = new THREE.Mesh(new THREE.BoxGeometry(44, 3.2, 24), dbStoneMat);
      dbSlab.position.set(0, -1.5, 0);
      const dbGlowStrip = new THREE.Mesh(new THREE.PlaneGeometry(38, 6.5), dbMagmaMat);
      dbGlowStrip.rotation.x = -Math.PI * 0.5; dbGlowStrip.position.set(2, 0.16, 0);
      const dbBeacon = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.6, 8, 28), new THREE.MeshBasicMaterial({ color: 0xff7b1c, transparent: true, opacity: 0.85 }));
      dbBeacon.rotation.x = Math.PI * 0.5; dbBeacon.position.set(16, 0.8, 0);
      for (const s of [-1, 1]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 14, 7), dbStoneMat);
        pillar.position.set(14, 7, s * 11);
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(2.0, 0), dbMagmaMat);
        cap.position.set(14, 15.2, s * 11);
        dropBridgeGroup.add(pillar, cap);
      }
      dropBridgeGroup.add(dbSlab, dbGlowStrip, dbBeacon);
      rocPeakGroup.add(dropBridgeGroup);

      // ⑥ 【地心火山・熔岩裂谷入口步道 ＋ 1億血熔岩巨獸炎魔戰場 ＋ 上古鍛造鼎】(y = -40.0m)
      const volcanoCoreGroup = new THREE.Group();
      volcanoCoreGroup.position.set(0, -40.0, 0);

      // 流動岩漿紋理（可每幀捲動！）
      const vlC = document.createElement('canvas'); vlC.width = vlC.height = 256;
      const vlg = vlC.getContext('2d');
      vlg.fillStyle = '#5c1404'; vlg.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 22; k++) {
        const y = (k / 22) * 256;
        const gr = vlg.createLinearGradient(0, y, 256, y + 14);
        gr.addColorStop(0, '#ff4500'); gr.addColorStop(0.5, '#ffae19'); gr.addColorStop(1, '#fff099');
        vlg.fillStyle = gr;
        vlg.fillRect(0, y, 256, 6 + (k % 3) * 3);
      }
      const volcanoLavaTex = new THREE.CanvasTexture(vlC);
      volcanoLavaTex.wrapS = THREE.RepeatWrapping; volcanoLavaTex.wrapT = THREE.RepeatWrapping;
      volcanoLavaTex.repeat.set(8, 8);
      const lavaSeaMat = new THREE.MeshBasicMaterial({ name: 'd:none', map: volcanoLavaTex, color: 0xff6a1a });
      const obsidianRockMat = new THREE.MeshLambertMaterial({ name: 'd:rock', color: 0x1e1818 });
      const scorchStoneMat = new THREE.MeshLambertMaterial({ name: 'd:rock', color: 0x2d211d });
      const magmaGlowMat = new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.9 });

      // 整片地心熔岩海底座（在步道與圓形主戰場下方翻滾！）
      const lavaSea = new THREE.Mesh(new THREE.PlaneGeometry(540, 440), lavaSeaMat);
      lavaSea.rotation.x = -Math.PI * 0.5;
      lavaSea.position.set(1235, -3.2, -8720);
      volcanoCoreGroup.add(lavaSea);

      // 入口黑曜石熔岩長橋（x: 990..1170，8 隻 5萬血熔岩小石頭怪鎮守於此！）
      const entryBridge = new THREE.Mesh(new THREE.BoxGeometry(190, 4.0, 68), scorchStoneMat);
      entryBridge.position.set(1080, -1.95, -8720);
      volcanoCoreGroup.add(entryBridge);
      for (let i = 0; i < 6; i++) {
        const bx = 1008 + i * 28;
        for (const s of [-1, 1]) {
          const brazier = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.6, 12, 7), obsidianRockMat);
          brazier.position.set(bx, 6, -8720 + s * 31);
          const fl = new THREE.Mesh(new THREE.ConeGeometry(2.1, 6.2, 6), magmaGlowMat);
          fl.position.set(bx, 14.5, -8720 + s * 31);
          volcanoCoreGroup.add(brazier, fl);
        }
      }

      // 主戰場【地心火山核心巨台】(1280, -40, -8720, r = 138m)：手繪黑曜石熔岩龜裂鍛造法陣！
      const vcC = document.createElement('canvas'); vcC.width = vcC.height = 512 * WD_HD;
      const vcg = vcC.getContext('2d'); vcg.scale(WD_HD, WD_HD);
      vcg.translate(256, 256);
      const vcRad = vcg.createRadialGradient(0, 0, 18, 0, 0, 252);
      vcRad.addColorStop(0, '#3a1a12'); vcRad.addColorStop(0.55, '#261512'); vcRad.addColorStop(0.88, '#1b1110'); vcRad.addColorStop(1, '#ff4800');
      vcg.fillStyle = vcRad; vcg.fillRect(-256, -256, 512, 512);
      // 龜裂炙熱岩漿脈絡＋上古鍛造同心符文環
      for (let r = 46; r <= 232; r += 46) {
        vcg.strokeStyle = r >= 180 ? 'rgba(255, 112, 24, 0.78)' : 'rgba(255, 196, 64, 0.45)';
        vcg.lineWidth = r >= 180 ? 5.5 : 2.8;
        vcg.beginPath(); vcg.arc(0, 0, r, 0, Math.PI * 2); vcg.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        vcg.strokeStyle = i % 2 === 0 ? 'rgba(255, 130, 28, 0.72)' : 'rgba(255, 224, 96, 0.48)';
        vcg.lineWidth = i % 2 === 0 ? 4.2 : 2.2;
        vcg.beginPath(); vcg.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); vcg.lineTo(Math.cos(a) * 246, Math.sin(a) * 246); vcg.stroke();
      }
      const vcFloorTex = new THREE.CanvasTexture(vcC);
      const vcFloor = new THREE.Mesh(new THREE.CircleGeometry(138, 60), new THREE.MeshBasicMaterial({ map: vcFloorTex, side: THREE.DoubleSide }));
      vcFloor.rotation.x = -Math.PI * 0.5; vcFloor.position.set(VOLCANO_CORE_CENTER.x, 0.08, VOLCANO_CORE_CENTER.z);
      const vcSlab = new THREE.Mesh(new THREE.CylinderGeometry(140, 146, 4.2, 48), obsidianRockMat);
      vcSlab.position.set(VOLCANO_CORE_CENTER.x, -2.1, VOLCANO_CORE_CENTER.z);
      volcanoCoreGroup.add(vcFloor, vcSlab);

      // 環繞地心火山戰場的 14 座巍峨黑曜火山岩峰與垂落岩漿瀑布！
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        // 留出正西方入口橋梁通道（cos(a) < -0.82）
        if (Math.cos(a) < -0.82 && Math.abs(Math.sin(a)) < 0.35) continue;
        const px = VOLCANO_CORE_CENTER.x + Math.cos(a) * 162;
        const pz = VOLCANO_CORE_CENTER.z + Math.sin(a) * 162;
        const h = 72 + (i % 4) * 18;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(24 + (i % 3) * 6, h, 7), obsidianRockMat);
        spire.position.set(px, h * 0.42, pz);
        volcanoCoreGroup.add(spire);
        if (i % 2 === 0) {
          const lavaFall = new THREE.Mesh(new THREE.PlaneGeometry(7.5, h * 0.72), lavaSeaMat);
          lavaFall.position.set(VOLCANO_CORE_CENTER.x + Math.cos(a) * 144, h * 0.32, VOLCANO_CORE_CENTER.z + Math.sin(a) * 144);
          lavaFall.lookAt(VOLCANO_CORE_CENTER.x, h * 0.32, VOLCANO_CORE_CENTER.z);
          volcanoCoreGroup.add(lavaFall);
        }
      }

      // ⑦ 戰場正東祭壇上的【上古鍛造鼎】(1388, -40, -8720)：擊敗炎魔後可花 1,000,000 靈石為任何裝備附加火屬性！
      const forgeCauldronGroup = new THREE.Group();
      forgeCauldronGroup.position.set(FORGE_CAULDRON_POS.x, 0, FORGE_CAULDRON_POS.z);
      const bronzeMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0x6b3a18, emissive: 0x3b1404, emissiveIntensity: 0.45, metalness: 0.88, roughness: 0.25 });
      const forgeGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xffc83b, emissive: 0xd96808, emissiveIntensity: 0.85, metalness: 0.92, roughness: 0.16 });
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(16, 19, 2.2, 24), scorchStoneMat);
      dais.position.y = 1.1;
      for (let l = 0; l < 3; l++) {
        const a = (l / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 6.2, 8), bronzeMat);
        leg.position.set(Math.cos(a) * 6.2, 4.8, Math.sin(a) * 6.2);
        forgeCauldronGroup.add(leg);
      }
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 6.8, 7.6, 18), bronzeMat);
      bowl.position.y = 10.6;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.95, 8, 28), forgeGoldMat);
      rim.rotation.x = Math.PI * 0.5; rim.position.y = 14.3;
      const magmaPool = new THREE.Mesh(new THREE.CircleGeometry(8.5, 24), new THREE.MeshBasicMaterial({ color: 0xffb824 }));
      magmaPool.rotation.x = -Math.PI * 0.5; magmaPool.position.y = 14.2;
      const cauldronFlame = new THREE.Mesh(new THREE.ConeGeometry(5.6, 14.5, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff6b14, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }));
      cauldronFlame.position.y = 20.5;
      const cauldronRingA = new THREE.Mesh(new THREE.TorusGeometry(12.2, 0.42, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.86 }));
      cauldronRingA.rotation.x = Math.PI * 0.5; cauldronRingA.position.y = 16.5;
      const cauldronRingB = new THREE.Mesh(new THREE.TorusGeometry(14.6, 0.32, 6, 36), new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.72 }));
      cauldronRingB.rotation.x = Math.PI * 0.35; cauldronRingB.position.y = 18.0;
      forgeCauldronGroup.add(dais, bowl, rim, magmaPool, cauldronFlame, cauldronRingA, cauldronRingB);
      volcanoCoreGroup.add(forgeCauldronGroup);

      // ⑧ 領域展開【萬劫火獄】獨立空間戰場 (880, 10, -9420, r = 76m)：火獄終極升級版！
      const kalpaFireGroup = new THREE.Group();
      kalpaFireGroup.position.set(KALPA_FIRE_ARENA.x, KALPA_FIRE_ARENA.y, KALPA_FIRE_ARENA.z);
      const kfFloor = new THREE.Mesh(new THREE.CircleGeometry(78, 56), new THREE.MeshBasicMaterial({ map: vcFloorTex, color: 0xff7838, side: THREE.DoubleSide }));
      kfFloor.rotation.x = -Math.PI * 0.5; kfFloor.position.y = 0.08;
      const kfWall = new THREE.Mesh(
        new THREE.CylinderGeometry(77, 77, 46, 36, 1, true),
        new THREE.MeshBasicMaterial({ map: volcanoLavaTex, color: 0xff5512, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false })
      );
      kfWall.position.y = 23;
      const kfSkyHalo = new THREE.Mesh(new THREE.TorusGeometry(62, 1.8, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffb824, transparent: true, opacity: 0.78 }));
      kfSkyHalo.rotation.x = Math.PI * 0.5; kfSkyHalo.position.y = 42;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ob = new THREE.Mesh(new THREE.ConeGeometry(4.2, 28, 6), obsidianRockMat);
        ob.position.set(Math.cos(a) * 72, 14, Math.sin(a) * 72);
        const ofl = new THREE.Mesh(new THREE.ConeGeometry(3.2, 12, 6), magmaGlowMat);
        ofl.position.set(Math.cos(a) * 72, 31, Math.sin(a) * 72);
        kalpaFireGroup.add(ob, ofl);
      }
      kalpaFireGroup.add(kfFloor, kfWall, kfSkyHalo);

      // ⑦b 鍛造鼎後方【妖皇聖殿星光登天門】(1412, -40, -8720)：擊敗炎魔後靠近按 9 踏入 800×800 妖皇聖殿！
      const empressPortalGroup = new THREE.Group();
      empressPortalGroup.position.set(EMPRESS_PORTAL_POS.x, 0, EMPRESS_PORTAL_POS.z);
      const epArchRing = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.85, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.92 }));
      epArchRing.rotation.y = Math.PI * 0.5; epArchRing.position.y = 10.5;
      const epVeil = new THREE.Mesh(new THREE.CircleGeometry(8.8, 28), new THREE.MeshBasicMaterial({ color: 0x38b6ff, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false }));
      epVeil.rotation.y = Math.PI * 0.5; epVeil.position.y = 10.5;
      empressPortalGroup.add(epArchRing, epVeil);
      volcanoCoreGroup.add(empressPortalGroup);

      // ⑨ 【第四章區域守關戰場：800×800m 妖皇聖殿・九尾天壇】(2020, 12, -8720)
      const empressPalaceGroup = new THREE.Group();
      empressPalaceGroup.position.set(EMPRESS_PALACE_CENTER.x, 12.0, EMPRESS_PALACE_CENTER.z);
      const EPH = EMPRESS_PALACE_CENTER.half;

      const epC = document.createElement('canvas'); epC.width = epC.height = 2048;
      const epg = epC.getContext('2d'); epg.scale(4, 4); // 以 512 座標作畫、4 倍解析度輸出
      const epGrad = epg.createRadialGradient(256, 256, 10, 256, 256, 340);
      epGrad.addColorStop(0, '#5a3f1e'); epGrad.addColorStop(0.3, '#2d2340'); epGrad.addColorStop(0.7, '#1c1830'); epGrad.addColorStop(1, '#141022');
      epg.fillStyle = epGrad; epg.fillRect(0, 0, 512, 512);
      // 玉磚：深淺交錯＋細金縫
      for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) {
        epg.fillStyle = `rgba(${(i * 7 + j * 13) % 3 ? '150,130,210' : '0,0,10'}, ${0.03 + ((i * 31 + j * 17) % 7) * 0.011})`; epg.fillRect(i * 16, j * 16, 16, 16);
      }
      epg.strokeStyle = 'rgba(255, 210, 110, 0.13)'; epg.lineWidth = 0.4;
      for (let i = 1; i < 32; i++) { epg.beginPath(); epg.moveTo(i * 16, 0); epg.lineTo(i * 16, 512); epg.moveTo(0, i * 16); epg.lineTo(512, i * 16); epg.stroke(); }
      for (const [m, w, a] of [[5, 3, 0.85], [11, 0.8, 0.7], [19, 1.4, 0.5]]) { epg.strokeStyle = `rgba(255, 214, 96, ${a})`; epg.lineWidth = w; epg.strokeRect(m, m, 512 - m * 2, 512 - m * 2); }
      for (const [rr, w, blue] of [[44, 1.6, 0], [48, 0.6, 0], [104, 0.7, 0], [110, 2, 0], [156, 2.4, 1], [161, 0.6, 1], [206, 0.7, 0], [214, 2.2, 0]]) {
        epg.strokeStyle = blue ? 'rgba(96, 214, 255, 0.75)' : 'rgba(255, 212, 92, 0.6)'; epg.lineWidth = w;
        epg.beginPath(); epg.arc(256, 256, rr, 0, Math.PI * 2); epg.stroke();
      }
      epg.save(); epg.translate(256, 256);
      for (let i = 0; i < 9; i++) { // 九尾紋：九道捲曲狐尾由中央盤旋而出
        epg.save(); epg.rotate((i / 9) * Math.PI * 2);
        epg.fillStyle = 'rgba(255, 206, 92, 0.2)'; epg.strokeStyle = 'rgba(255, 222, 130, 0.65)'; epg.lineWidth = 1.1;
        epg.beginPath(); epg.moveTo(0, -46); epg.bezierCurveTo(-46, -78, -26, -140, 34, -150); epg.bezierCurveTo(10, -132, 14, -92, 0, -46); epg.fill(); epg.stroke();
        epg.strokeStyle = 'rgba(255, 224, 130, 0.42)'; epg.lineWidth = 0.9; epg.beginPath(); epg.moveTo(0, -161); epg.lineTo(0, -214); epg.stroke();
        epg.fillStyle = 'rgba(120, 226, 255, 0.8)'; epg.beginPath(); epg.arc(0, -186, 3.4, 0, Math.PI * 2); epg.fill();
        epg.restore();
      }
      for (let i = 0; i < 54; i++) { epg.save(); epg.rotate((i / 54) * Math.PI * 2); epg.fillStyle = 'rgba(255, 214, 110, 0.5)'; epg.fillRect(-1, -210, 2, i % 6 ? 5 : 10); epg.restore(); }
      epg.restore();
      const epFloorTex = new THREE.CanvasTexture(epC); epFloorTex.anisotropy = 8;
      // 近看用的玉磚細節：每 25m 重複一次，以 lightMap 相乘在大地紋上
      const dtC = document.createElement('canvas'); dtC.width = dtC.height = 512;
      const dtg = dtC.getContext('2d'); dtg.fillStyle = '#b4b4b4'; dtg.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const v = 160 + ((i * 7 + j * 11) % 5) * 13; dtg.fillStyle = `rgb(${v},${v},${v})`; dtg.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
        dtg.strokeStyle = 'rgba(255,255,255,0.4)'; dtg.lineWidth = 2; dtg.strokeRect(i * 128 + 9, j * 128 + 9, 110, 110);
        dtg.strokeStyle = 'rgba(255,255,255,0.16)'; dtg.lineWidth = 3; // 雲紋刻痕
        for (let k = 0; k < 4; k++) { dtg.beginPath(); dtg.arc(i * 128 + 64 + Math.cos(k * 1.571) * 19, j * 128 + 64 + Math.sin(k * 1.571) * 19, 17, k * 1.571 - 2.2, k * 1.571 + 2.2); dtg.stroke(); }
        dtg.strokeStyle = 'rgba(60,60,60,0.7)'; dtg.lineWidth = 3; dtg.strokeRect(i * 128, j * 128, 128, 128);
      }
      const epDetailTex = new THREE.CanvasTexture(dtC); epDetailTex.wrapS = THREE.RepeatWrapping; epDetailTex.wrapT = THREE.RepeatWrapping; epDetailTex.anisotropy = 8;
      const epFloorGeo = new THREE.PlaneGeometry(EPH * 2, EPH * 2), dr = EPH * 2 / 25;
      epFloorGeo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array([0, dr, dr, dr, 0, 0, dr, 0]), 2));
      const epFloor = new THREE.Mesh(epFloorGeo, new THREE.MeshBasicMaterial({ name: 'd:carve', map: epFloorTex, lightMap: epDetailTex, lightMapIntensity: 1.75, side: THREE.DoubleSide }));
      epFloor.rotation.x = -Math.PI * 0.5; epFloor.position.y = 0.08;
      const epBase = new THREE.Mesh(new THREE.BoxGeometry(EPH * 2 + 8, 14, EPH * 2 + 8), new THREE.MeshLambertMaterial({ color: 0x3a2f4a }));
      epBase.position.y = -8.0; // 頂面低於地板 1m，遠看才不會閃爍
      empressPalaceGroup.add(epFloor, epBase);

      const epJadeMat = new THREE.MeshLambertMaterial({ name: 'd:plaster', color: 0xe8e0cc });
      const epGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xffd23f, emissive: 0xb06808, emissiveIntensity: 0.58, metalness: 0.9, roughness: 0.18 });
      const epBlueLampMat = new THREE.MeshBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.92 });
      // 皇旗：赤底金邊狐首紋
      const bnC = document.createElement('canvas'); bnC.width = 128; bnC.height = 384;
      const bng = bnC.getContext('2d');
      const bnGr = bng.createLinearGradient(0, 0, 0, 384); bnGr.addColorStop(0, '#a5142a'); bnGr.addColorStop(1, '#4a0a1c');
      bng.fillStyle = bnGr; bng.beginPath(); bng.moveTo(0, 0); bng.lineTo(128, 0); bng.lineTo(128, 330); bng.lineTo(64, 384); bng.lineTo(0, 330); bng.closePath(); bng.fill();
      bng.strokeStyle = '#ffd060'; bng.lineWidth = 6; bng.stroke();
      bng.fillStyle = '#ffd878'; bng.beginPath(); bng.moveTo(64, 235); bng.lineTo(30, 185); bng.lineTo(22, 110); bng.lineTo(48, 150); bng.lineTo(80, 150); bng.lineTo(106, 110); bng.lineTo(98, 185); bng.closePath(); bng.fill();
      const epBannerMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bnC), transparent: true, side: THREE.DoubleSide });
      const epColGeo = new THREE.CylinderGeometry(4.6, 5.8, 96, 14), epFootGeo = new THREE.BoxGeometry(16, 6, 16), epCapGeo = new THREE.CylinderGeometry(8.5, 5, 7, 14), epRingGeo = new THREE.TorusGeometry(5.6, 0.8, 6, 22), epLampGeo = new THREE.OctahedronGeometry(5.2, 0), epBannerGeo = new THREE.PlaneGeometry(17, 51);
      // 玉柱全部移到場邊，不再擋在戰鬥區中間；四面各 5 根＋四角
      const epPart = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; empressPalaceGroup.add(m); return m; };
      for (let side = 0; side < 4; side++) {
        const ry = side * Math.PI * 0.5, cs = Math.cos(ry), sn = Math.sin(ry);
        const at = (u, v) => [u * cs + v * sn, -u * sn + v * cs];
        for (let i = 0; i < 6; i++) {
          const [x, z] = at(-EPH + 4 + i * (EPH * 2 - 8) / 6, EPH - 4);
          epPart(epFootGeo, epJadeMat, x, 3, z); epPart(epColGeo, epJadeMat, x, 52, z); epPart(epCapGeo, epGoldMat, x, 102, z); epPart(epLampGeo, epBlueLampMat, x, 113, z);
          for (const y of [10, 86]) epPart(epRingGeo, epGoldMat, x, y, z).rotation.x = Math.PI * 0.5;
          const [bx, bz] = at(-EPH + 4 + (i + 0.5) * (EPH * 2 - 8) / 6, EPH - 2);
          epPart(epBannerGeo, epBannerMat, bx, 52, bz, ry);
        }
        const [rx, rz] = at(0, EPH - 1);
        epPart(new THREE.BoxGeometry(EPH * 2, 3.2, 2), epJadeMat, rx, 1.6, rz, ry); epPart(new THREE.BoxGeometry(EPH * 2, 0.7, 2.6), epGoldMat, rx, 3.4, rz, ry); epPart(new THREE.BoxGeometry(EPH * 2, 1.6, 1.6), epGoldMat, rx, 78, rz, ry);
      }
      // 聖殿正東三重飛簷【萬妖女皇紫金寶座殿】（位於場外，不佔戰場）
      const throneG = new THREE.Group(); throneG.position.set(EPH + 52, 0, 0);
      const thHallMat = new THREE.MeshLambertMaterial({ name: 'd:plaster', color: 0x5a2036 });
      for (const [w, d, y, h] of [[84, 230, 0, 16], [58, 180, 16, 44], [44, 128, 74, 32], [30, 78, 118, 24]]) {
        const isBase = y === 0, hall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), isBase ? epJadeMat : thHallMat); hall.position.y = y + h / 2; throneG.add(hall);
        if (isBase) continue;
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1, 14, 4, 1), epGoldMat); roof.rotation.y = Math.PI * 0.25; // 四角錐台先轉正，再由外層拉成長方形屋頂
        const rg = new THREE.Group(); rg.add(roof); rg.scale.set((w + 22) * 0.72, 1, (d + 26) * 0.72); rg.position.y = y + h + 7; throneG.add(rg);
      }
      for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(epLampGeo, epBlueLampMat); l.position.set(-36, 40, (i - 4) * 19); l.scale.setScalar(0.6); throneG.add(l); }
      empressPalaceGroup.add(throneG);

      // 雲海與浮空仙島：天宮懸於九天之上
      const clC = document.createElement('canvas'); clC.width = clC.height = 512;
      const clg = clC.getContext('2d'); clg.fillStyle = '#2a2444'; clg.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 130; i++) {
        const x = (i * 197) % 512, y = (i * 311) % 512, r = 34 + (i * 53) % 70, warm = i % 3 === 0;
        for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
          if (x + ox < -r || x + ox > 512 + r || y + oy < -r || y + oy > 512 + r) continue;
          const cg = clg.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); cg.addColorStop(0, warm ? 'rgba(236, 184, 130, 0.26)' : 'rgba(150, 140, 205, 0.26)'); cg.addColorStop(1, 'rgba(150, 140, 205, 0)');
          clg.fillStyle = cg; clg.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
        }
      }
      const epCloudTex = new THREE.CanvasTexture(clC); epCloudTex.wrapS = THREE.RepeatWrapping; epCloudTex.wrapT = THREE.RepeatWrapping; epCloudTex.repeat.set(5, 5);
      const epCloud = new THREE.Mesh(new THREE.CircleGeometry(1500, 48), new THREE.MeshBasicMaterial({ map: epCloudTex }));
      epCloud.rotation.x = -Math.PI * 0.5; epCloud.position.y = -70; empressPalaceGroup.add(epCloud);
      const isRockGeo = new THREE.ConeGeometry(1, 1, 9), isTopGeo = new THREE.CylinderGeometry(1, 0.92, 1, 9), isRockMat = new THREE.MeshLambertMaterial({ color: 0x5a4d70 }), isTopMat = new THREE.MeshLambertMaterial({ color: 0x4f8a78 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.35, r = 690 + (i % 3) * 90, sc = 34 + (i * 17) % 30, is = new THREE.Group();
        is.position.set(Math.cos(a) * r, 20 + (i * 37) % 90, Math.sin(a) * r);
        const rock = new THREE.Mesh(isRockGeo, isRockMat); rock.rotation.x = Math.PI; rock.scale.set(sc, sc * 1.9, sc); rock.position.y = -sc * 0.95;
        const top = new THREE.Mesh(isTopGeo, isTopMat); top.scale.set(sc, 5, sc); top.position.y = 2; is.add(rock, top);
        for (let k = 0; k < 3; k++) {
          const w = new THREE.Mesh(isTopGeo, epJadeMat); w.scale.set(sc * (0.3 - k * 0.07), 13, sc * (0.3 - k * 0.07)); w.position.y = 11 + k * 18;
          const rf = new THREE.Mesh(isRockGeo, epGoldMat); rf.scale.set(sc * (0.52 - k * 0.11), 9, sc * (0.52 - k * 0.11)); rf.position.y = 21 + k * 18; is.add(w, rf);
        }
        empressPalaceGroup.add(is);
      }

      // 高空巨型旋轉日月星軌神環
      const epSkyHaloA = new THREE.Mesh(new THREE.TorusGeometry(300, 2.8, 8, 80), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.68 }));
      epSkyHaloA.rotation.x = Math.PI * 0.5; epSkyHaloA.position.y = 185;
      const epSkyHaloB = new THREE.Mesh(new THREE.TorusGeometry(245, 2.0, 8, 72), new THREE.MeshBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.55 }));
      epSkyHaloB.rotation.x = Math.PI * 0.44; epSkyHaloB.position.y = 185;
      empressPalaceGroup.add(epSkyHaloA, epSkyHaloB);

      // ⑩ 領域展開【九尾焚天・太虛幻界】獨立空間戰場 (1120, 10, -9420, r = 92m)
      const taixuIllusionGroup = new THREE.Group();
      taixuIllusionGroup.position.set(TAIXU_ILLUSION_ARENA.x, TAIXU_ILLUSION_ARENA.y, TAIXU_ILLUSION_ARENA.z);
      const txFloor = new THREE.Mesh(new THREE.CircleGeometry(94, 56), new THREE.MeshBasicMaterial({ name: 'd:carve', map: epFloorTex, color: 0xc6ccff, side: THREE.DoubleSide }));
      txFloor.rotation.x = -Math.PI * 0.5; txFloor.position.y = 0.08;
      const txWall = new THREE.Mesh(
        new THREE.CylinderGeometry(93, 93, 52, 36, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x3ca8ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
      );
      txWall.position.y = 26;
      const txSkyHalo = new THREE.Mesh(new THREE.TorusGeometry(74, 2.0, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.78 }));
      txSkyHalo.rotation.x = Math.PI * 0.5; txSkyHalo.position.y = 48;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const ob = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 26, 7), epGoldMat);
        ob.position.set(Math.cos(a) * 84, 13, Math.sin(a) * 84);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), epBlueLampMat);
        orb.position.set(Math.cos(a) * 84, 29, Math.sin(a) * 84);
        taixuIllusionGroup.add(ob, orb);
      }
      taixuIllusionGroup.add(txFloor, txWall, txSkyHalo);
      // 太虛星空天幕：與領域展開動畫的結界內壁同一片星空（半徑需小於相鄰領域的距離）
      let txCosmos = null;
      if (window.Entities3D && window.Entities3D.createEmpressCosmosDome) { txCosmos = window.Entities3D.createEmpressCosmosDome(142); taixuIllusionGroup.add(txCosmos); }
      scene.add(empressPalaceGroup, taixuIllusionGroup);
      scene.userData.empressWorldAnim = { epArchRing, epCloudTex, epSkyHaloA, epSkyHaloB, txCosmos, txWall, txSkyHalo };

      // ----------------------------------------------------------------------
      // 第五章・極北冰原：萬里雪原、猛獁王冰湖、暴風雪中的機械傀儡城「天機閣」
      // ----------------------------------------------------------------------
      const iceFieldGroup = new THREE.Group(), antarcticGroup = new THREE.Group();
      const ihs = (i) => { const v = Math.sin(i * 91.7 + 2.3) * 43758.5453; return v - Math.floor(v); };
      const iceSnowMat = new THREE.MeshStandardMaterial({ name: 'd:snow', color: 0xb4c6da, roughness: 0.92, metalness: 0 });
      const iceLakeMat = new THREE.MeshStandardMaterial({ name: 'd:ice', color: 0x3f86b8, roughness: 0.16, metalness: 0.28, emissive: 0x0b3a5e, emissiveIntensity: 0.4 });
      const iceSpireMat = new THREE.MeshStandardMaterial({ name: 'd:ice', color: 0x6fb8e4, roughness: 0.14, metalness: 0.2, emissive: 0x145a8c, emissiveIntensity: 0.5, flatShading: true });
      const iceRockMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x5b6b7e, roughness: 0.9 });
      const tjBrassMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xb98a44, emissive: 0x4a2c08, emissiveIntensity: 0.5, metalness: 0.75, roughness: 0.34 });
      const tjIronMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0x48566a, emissive: 0x101c2c, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.42 });
      const tjRoofMat = new THREE.MeshStandardMaterial({ name: 'd:roof', color: 0x2f5a72, emissive: 0x0a2434, emissiveIntensity: 0.6, roughness: 0.6 });
      const tjGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc860, fog: false }), tjCyanMat = new THREE.MeshBasicMaterial({ color: 0x6fe8ff, fog: false });
      const tjWinC = document.createElement('canvas'); tjWinC.width = tjWinC.height = 128; const twg = tjWinC.getContext('2d'); twg.fillStyle = '#3a4658'; twg.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { twg.fillStyle = (i * 7 + j * 5) % 4 ? '#ffce72' : '#7a5a30'; twg.fillRect(i * 32 + 9, j * 32 + 6, 14, 20); twg.fillStyle = '#2a3342'; twg.fillRect(i * 32 + 15, j * 32 + 6, 2, 20); twg.fillRect(i * 32 + 9, j * 32 + 15, 14, 2); twg.fillStyle = '#a87c3c'; twg.fillRect(i * 32, j * 32 + 29, 32, 2); }
      const tjWinTex = new THREE.CanvasTexture(tjWinC); tjWinTex.wrapS = tjWinTex.wrapT = THREE.RepeatWrapping; tjWinTex.repeat.set(4, 2);
      const tjWallMat = new THREE.MeshBasicMaterial({ name: 'd:none', map: tjWinTex, color: 0xd8d0c0 });
      const put = (p, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); return m; };
      // 雪原地形：頂點高度與 getHeightAt 同一公式
      const isg = new THREE.PlaneGeometry(1400, 1160, 200, 166); isg.rotateX(-Math.PI / 2);
      if (isg.attributes && isg.attributes.position && isg.attributes.position.setY) { const p = isg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, iceFieldHeight(p.getX(i) + ICE_FIELD.x, p.getZ(i) + ICE_FIELD.z)); isg.computeVertexNormals(); }
      put(iceFieldGroup, isg, iceSnowMat, ICE_FIELD.x, 0, ICE_FIELD.z).receiveShadow = true;
      const gCirc = new THREE.CircleGeometry(1, 72); gCirc.rotateX(-Math.PI / 2);
      // 猛獁王冰湖：不規則湖岸
      const lkg = new THREE.CircleGeometry(112, 96); lkg.rotateX(-Math.PI / 2);
      if (lkg.attributes && lkg.attributes.position && lkg.attributes.position.setX) { const p = lkg.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 5) * 0.035 + Math.sin(a * 11 + 2) * 0.03; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
      put(iceFieldGroup, lkg, iceLakeMat, MAMMOTH_KING_CENTER.x, 6.06, MAMMOTH_KING_CENTER.z).receiveShadow = true;
      // 冰柱叢、雪岩：戰場外圍；大型者帶碰撞
      const spGeo = new THREE.CylinderGeometry(0.12, 1, 1, 6, 1), rkGeo = new THREE.DodecahedronGeometry(1, 1);
      const cluster = (x, z, s, seed) => { const y = iceFieldHeight(x, z); for (let k = 0; k < 6; k++) { const a = k * 1.13 + seed, d = k ? s * (0.45 + ihs(seed + k) * 0.5) : 0, h = s * (k ? 1.3 + ihs(seed * 3 + k) * 1.6 : 3.8), m = put(iceFieldGroup, spGeo, iceSpireMat, x + Math.cos(a) * d, y + h * 0.42, z + Math.sin(a) * d, s * 0.42, h, s * 0.42); m.rotation.set(k ? Math.sin(a) * 0.42 : 0.05, a, k ? -Math.cos(a) * 0.42 : -0.06); m.castShadow = true; } obstacles.push({ x, z, r: s * 0.95 }); };
      for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + ihs(i) * 0.12, r = 128 + ihs(i + 40) * 26; if (Math.abs(Math.cos(a) + 1) < 0.12) continue; cluster(MAMMOTH_KING_CENTER.x + Math.cos(a) * r, MAMMOTH_KING_CENTER.z + Math.sin(a) * r, 4 + ihs(i + 9) * 5.5, i); }
      for (let i = 0; i < 26; i++) { const x = 2850 + ihs(i + 70) * 560, z = -7450 + (i % 2 ? 1 : -1) * (150 + ihs(i + 130) * 190); cluster(x, z, 3.5 + ihs(i + 200) * 7, i + 50); }
      for (let i = 0; i < 24; i++) { const x = 2860 + ihs(i + 300) * 900, z = -7450 + (i % 2 ? 1 : -1) * (120 + ihs(i + 330) * 225), s = 4 + ihs(i + 360) * 9; if (Math.hypot(x - MAMMOTH_KING_CENTER.x, z - MAMMOTH_KING_CENTER.z) < 150) continue; const y = iceFieldHeight(x, z), m = put(iceFieldGroup, rkGeo, iceRockMat, x, y + s * 0.25, z, s, s * 0.8, s * 0.9); m.rotation.y = i; put(iceFieldGroup, rkGeo, iceSnowMat, x, y + s * 0.62, z, s * 0.82, s * 0.5, s * 0.75).rotation.y = i; obstacles.push({ x, z, r: s * 0.95 }); }
      // 齒輪：天機閣墜落的殘骸與城體共用
      const ggT = new THREE.TorusGeometry(1, 0.16, 6, 40), ggB = new THREE.BoxGeometry(0.2, 0.3, 0.26), ggS = new THREE.BoxGeometry(0.1, 1.9, 0.12);
      const gear = (p, R, mat, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(R); put(g, ggT, mat); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, t = put(g, ggB, mat, Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0); t.rotation.z = a; } for (let i = 0; i < 3; i++) put(g, ggS, mat).rotation.z = i * 1.047; put(g, ggT, mat, 0, 0, 0, 0.3, 0.3, 1.4); p.add(g); return g; };
      for (const [x, z, R, t] of [[2960, -7368, 13, 0.35], [3140, -7588, 20, -0.5], [3330, -7300, 10, 0.8], [3420, -7640, 15, 0.25]]) { const g = gear(iceFieldGroup, R, tjBrassMat, x, iceFieldHeight(x, z) + R * 0.35, z); g.rotation.set(t, t * 5, 0.4); obstacles.push({ x, z, r: R * 0.5 }); }
      // ── 天機閣：巨型傀儡法身托舉的機關城，懸在東方天際 ──
      const tj = new THREE.Group(); tj.position.set(4130, 205, -7560); tj.rotation.y = -Math.PI / 2; tj.scale.setScalar(1.25); iceFieldGroup.add(tj);
      const cyl = (a, b, n = 8) => new THREE.CylinderGeometry(a, b, 1, n, 1), box = new THREE.BoxGeometry(1, 1, 1), tjSpin = [];
      put(tj, cyl(1, 0.94, 24), tjIronMat, 0, -7, 0, 128, 12, 128); put(tj, cyl(0.9, 0.35, 12), iceRockMat, 0, -48, 0, 122, 74, 122); put(tj, cyl(0.6, 0.02, 9), iceSpireMat, 0, -112, 0, 62, 70, 62);
      for (const [R, y] of [[150, -4], [112, -24], [76, -52]]) { const g = gear(tj, R, tjBrassMat, 0, y, 0); g.rotation.x = Math.PI / 2; const h = new THREE.Group(); tj.remove(g); h.position.y = y; g.position.set(0, 0, 0); h.add(g); tj.add(h); tjSpin.push(g); }
      const roofG = new THREE.ConeGeometry(1, 1, 4, 1); roofG.rotateY(Math.PI / 4);
      const tower = (x, z, w, n, h) => { let y = 0; for (let i = 0; i < n; i++) { const q = w * (1 - i * 0.13); put(tj, box, tjWallMat, x, y + h / 2, z, q, h, q); put(tj, roofG, tjRoofMat, x, y + h + q * 0.13, z, q * 0.98, q * 0.32, q * 0.98); put(tj, box, tjBrassMat, x, y + h * 0.03, z, q * 1.12, h * 0.08, q * 1.12); y += h + q * 0.12; } put(tj, cyl(0.1, 1, 6), tjBrassMat, x, y + w * 0.3, z, w * 0.08, w * 0.9, w * 0.08); const o = put(tj, rkGeo, tjCyanMat, x, y + w * 0.82, z, w * 0.07, w * 0.07, w * 0.07); return o; };
      tower(0, -20, 62, 5, 34); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.35; tower(Math.cos(a) * 82, Math.sin(a) * 82, 24 + ihs(i) * 10, 2 + i % 3, 20); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; put(tj, cyl(1, 1.15, 8), tjIronMat, Math.cos(a) * 118, 6, Math.sin(a) * 118, 5, 26, 5); put(tj, rkGeo, tjGlowMat, Math.cos(a) * 118, 22, Math.sin(a) * 118, 3, 3, 3); }
      const hal = gear(tj, 74, tjBrassMat, 0, 150, -62); tjSpin.push(hal); const hal2 = gear(tj, 44, tjCyanMat, 0, 150, -56); tjSpin.push(hal2);
      // 傀儡法身：城下巨像雙臂托城
      const pp = new THREE.Group(); pp.position.set(0, -150, -40); tj.add(pp); put(pp, cyl(0.8, 0.5, 8), tjIronMat, 0, -28, 0, 60, 96, 42); put(pp, box, tjBrassMat, 0, 14, 4, 104, 20, 44); put(pp, rkGeo, tjCyanMat, 0, -8, 40, 9, 9, 5); put(pp, cyl(0.9, 0.7, 8), tjIronMat, 0, 48, 10, 27, 40, 27); put(pp, box, tjBrassMat, 0, 58, 30, 44, 7, 12); for (const e of [-1, 1]) { put(pp, box, tjCyanMat, e * 11, 48, 35, 10, 4, 3); put(pp, cyl(0.3, 1, 6), tjBrassMat, e * 30, 72, 10, 5, 34, 5).rotation.z = -e * 0.4;
        const jt = (x, y, z, r) => put(pp, rkGeo, tjBrassMat, x, y, z, r, r, r), bone = (a, b, r) => { const m = put(pp, cyl(1, 0.8, 8), tjIronMat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), r); m.rotation.set(Math.atan2(b[2] - a[2], b[1] - a[1]), 0, -Math.asin((b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))); }; const A = [e * 60, 14, 0], B = [e * 142, 34, 30], C = [e * 116, 128, 44]; jt(...A, 20); jt(...B, 16); jt(...C, 17); bone(A, B, 13); bone(B, C, 11); for (let k = 0; k < 4; k++) put(pp, box, tjBrassMat, e * (104 - k * 2), 142, 24 + k * 13, 28, 8, 9).rotation.z = -e * 0.5; }
      // 斷鏈與浮空零件
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, d = 190 + ihs(i) * 70; const g = gear(tj, 6 + ihs(i + 8) * 13, i % 3 ? tjBrassMat : tjIronMat, Math.cos(a) * d, -60 + ihs(i + 20) * 190, Math.sin(a) * d); g.rotation.set(ihs(i) * 3, ihs(i + 2) * 3, 0); tjSpin.push(g); }
      // ── 傳送門：機關齒輪環＋寒霧渦 ──
      const vtC = document.createElement('canvas'); vtC.width = vtC.height = 256; const vtg = vtC.getContext('2d'); vtg.translate(128, 128); for (let i = 0; i < 240; i++) { const t = i / 240, a = t * 5.2; for (let k = 0; k < 4; k++) { vtg.fillStyle = `rgba(${150 + t * 80 | 0},${225 + t * 20 | 0},255,${0.42 * (1 - t) + 0.06})`; vtg.beginPath(); vtg.arc(Math.cos(a + k * 1.57) * t * 120, Math.sin(a + k * 1.57) * t * 120, 5 + t * 12, 0, 6.3); vtg.fill(); } }
      const vtT = new THREE.CanvasTexture(vtC), icePortalSpin = [];
      const mkPortal = () => { const g = new THREE.Group(), v = put(g, new THREE.CircleGeometry(8.6, 40), new THREE.MeshBasicMaterial({ map: vtT, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }), 0, 10, 0), r1 = gear(g, 9.6, tjBrassMat, 0, 10, 0), r2 = put(g, new THREE.TorusGeometry(8.4, 0.25, 6, 48), tjCyanMat, 0, 10, 0); r1.children.slice(-4).forEach((c) => r1.remove(c)); put(g, box, tjIronMat, 0, 0.4, 0, 26, 1.2, 9); for (const e of [-1, 1]) { put(g, spGeo, iceSpireMat, e * 12, 5, 0, 2, 12, 2).rotation.z = -e * 0.16; put(g, spGeo, iceSpireMat, e * 14, 3, 1.5, 1.4, 7, 1.4).rotation.z = -e * 0.4; } icePortalSpin.push(v, r1); return g; };
      const icePortalA = mkPortal(); icePortalA.position.set(ICE_PORTAL_POS.x - EMPRESS_PALACE_CENTER.x, 0, ICE_PORTAL_POS.z - EMPRESS_PALACE_CENTER.z); icePortalA.rotation.y = -Math.PI / 2; icePortalA.visible = false; empressPalaceGroup.add(icePortalA);
      const icePortalB = mkPortal(); icePortalB.position.set(ICE_ENTRY_POS.x - 14, 6, ICE_ENTRY_POS.z); icePortalB.rotation.y = Math.PI / 2; iceFieldGroup.add(icePortalB);
      // ── 南極：四面黑海、浮冰、冰山，中央一塊隨時會裂的浮冰 ──
      const aa = ANTARCTIC_ARENA, seaMat = new THREE.MeshStandardMaterial({ name: 'd:none', color: 0x0a2a44, roughness: 0.12, metalness: 0.55, emissive: 0x04182a, emissiveIntensity: 0.7 });
      const antFloorMat = new THREE.MeshStandardMaterial({ name: 'd:ice', color: 0x78b4d8, roughness: 0.2, metalness: 0.15, emissive: 0x0e3f66, emissiveIntensity: 0.4 });
      antarcticGroup.position.set(aa.x, aa.y, aa.z); put(antarcticGroup, gCirc, seaMat, 0, -5, 0, 1500, 1, 1500);
      const flo = new THREE.CylinderGeometry(aa.radius + 3, aa.radius - 4, 9, 64, 1); if (flo.attributes && flo.attributes.position && flo.attributes.position.setX) { const p = flo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.abs(Math.sin(a * 7)) * 0.05 + Math.sin(a * 17) * 0.012; p.setX(i, x * k); p.setZ(i, z * k); } flo.computeVertexNormals(); }
      put(antarcticGroup, flo, antFloorMat, 0, -4.45, 0).receiveShadow = true;
      for (let i = 0; i < 26; i++) { const a = i * 2.39996, d = 135 + ihs(i) * 420, s = 14 + ihs(i + 5) * 46, m = put(antarcticGroup, rkGeo, i % 3 ? iceSpireMat : iceSnowMat, Math.cos(a) * d, -5 + s * 0.12, Math.sin(a) * d, s, s * (0.35 + ihs(i + 12) * 0.85), s * 0.8); m.rotation.y = i; }
      for (let i = 0; i < 40; i++) { const a = i * 2.39996 + 1, d = 104 + ihs(i + 60) * 130, s = 3 + ihs(i + 66) * 9; put(antarcticGroup, cyl(1, 0.9, 7), antFloorMat, Math.cos(a) * d, -4.6, Math.sin(a) * d, s, 1.4, s * 0.8).rotation.y = i; }
      // 暴風雪：雪點圍著玩家循環，不管走到哪都在雪裡
      const snN = 1500, snP = new Float32Array(snN * 3); for (let i = 0; i < snN; i++) { snP[i * 3] = (ihs(i) - 0.5) * 150; snP[i * 3 + 1] = ihs(i + 0.37) * 60; snP[i * 3 + 2] = (ihs(i + 0.71) - 0.5) * 150; }
      const snG = new THREE.BufferGeometry(); snG.setAttribute('position', new THREE.BufferAttribute(snP, 3)); const snow = new THREE.Points(snG, new THREE.PointsMaterial({ map: wdDotTexture(), color: 0xf2f9ff, size: 0.5, transparent: true, opacity: 0.85, depthWrite: false, fog: false })); snow.frustumCulled = false; snow.visible = false; scene.add(snow);
      const wrap = (v, c, h) => { v -= c; return c + (v - Math.floor((v + h) / (2 * h)) * 2 * h); };
      // ── 冰晶宮殿：浮在雲海上的圓形冰殿，雙層冰柱迴廊、冰后王座與身後的水晶宮城 ──
      const icePalaceGroup = new THREE.Group(), pa = ICE_PALACE, icePortalC = mkPortal(), icePortalD = mkPortal(), pSpin = [];
      icePortalC.position.set(ICE_PALACE_GATE.x + 8, 6, ICE_PALACE_GATE.z); icePortalC.rotation.y = -Math.PI / 2; icePortalC.visible = false; iceFieldGroup.add(icePortalC);
      icePalaceGroup.position.set(pa.x, pa.y, pa.z); icePortalD.position.set(-pa.radius + 7, 0, 0); icePortalD.rotation.y = Math.PI / 2; icePalaceGroup.add(icePortalD);
      const pfC = document.createElement('canvas'); pfC.width = pfC.height = 2048; const pg = pfC.getContext('2d'); pg.scale(2, 2);
      const bg = pg.createRadialGradient(512, 512, 30, 512, 512, 512); bg.addColorStop(0, '#5f9fd0'); bg.addColorStop(0.5, '#2f6298'); bg.addColorStop(1, '#1d3f6c'); pg.fillStyle = bg; pg.fillRect(0, 0, 1024, 1024);
      for (let k = 0; k < 9; k++) for (let i = 0; i < 12 + k * 6; i++) { const n = 12 + k * 6, a0 = i / n * 6.2832 + (k % 2) * 0.12, a1 = (i + 1) / n * 6.2832 + (k % 2) * 0.12, r0 = 60 + k * 50, r1 = r0 + 48; pg.beginPath(); pg.arc(512, 512, r1, a0, a1); pg.arc(512, 512, r0, a1, a0, true); pg.closePath(); pg.fillStyle = `rgba(${150 + ihs(i * 7 + k) * 80 | 0},${205 + ihs(i + k * 9) * 40 | 0},255,${0.06 + ihs(i * 3 + k * 5) * 0.16})`; pg.fill(); pg.strokeStyle = 'rgba(12,34,66,0.75)'; pg.lineWidth = 2.5; pg.stroke(); }
      pg.save(); pg.translate(512, 512); pg.lineCap = 'round'; for (let i = 0; i < 6; i++) { pg.rotate(Math.PI / 3); for (const [w, c] of [[16, 'rgba(14,48,92,0.7)'], [7, 'rgba(214,244,255,0.9)']]) { pg.strokeStyle = c; pg.lineWidth = w; pg.beginPath(); pg.moveTo(0, 0); pg.lineTo(0, -330); for (const q of [110, 180, 250]) for (const e of [-1, 1]) { pg.moveTo(0, -q); pg.lineTo(e * (330 - q) * 0.42, -q - (330 - q) * 0.42); } pg.stroke(); } } pg.restore();
      for (const [q, w] of [[350, 5], [362, 2], [470, 7], [488, 2]]) { pg.strokeStyle = 'rgba(200,236,255,0.85)'; pg.lineWidth = w; pg.beginPath(); pg.arc(512, 512, q, 0, 6.3); pg.stroke(); }
      const pfT = new THREE.CanvasTexture(pfC); pfT.anisotropy = 8; const pFloorMat = new THREE.MeshStandardMaterial({ name: 'd:carve', map: pfT, color: 0x93a9c4, roughness: 0.36, metalness: 0.25, emissive: 0x0c2c50, emissiveIntensity: 0.35 });
      const pWallMat = new THREE.MeshStandardMaterial({ name: 'd:ice', color: 0x5f97c8, roughness: 0.22, metalness: 0.2, emissive: 0x123c68, emissiveIntensity: 0.45 }), pDarkMat = new THREE.MeshStandardMaterial({ name: 'd:ice', color: 0x33447e, roughness: 0.3, metalness: 0.35, emissive: 0x14185a, emissiveIntensity: 0.5 }), pTrimMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0xb8d8f4, roughness: 0.25, metalness: 0.65, emissive: 0x1c4c78, emissiveIntensity: 0.4 });
      const pf = put(icePalaceGroup, gCirc, pFloorMat, 0, 0, 0, pa.radius, 1, pa.radius); pf.receiveShadow = true;
      put(icePalaceGroup, cyl(1, 0.96, 48), pDarkMat, 0, -4.1, 0, pa.radius + 6, 8, pa.radius + 6); put(icePalaceGroup, cyl(0.96, 0.1, 14), iceSpireMat, 0, -58, 0, pa.radius, 100, pa.radius);
      const pMist = new THREE.MeshBasicMaterial({ map: wdDotTexture(), color: 0x7ea6d0, transparent: true, opacity: 0.5, depthWrite: false, fog: false }); for (let i = 0; i < 26; i++) { const a = i * 2.39996, d = 125 + ihs(i) * 340, w = 170 + ihs(i + 4) * 220, m = put(icePalaceGroup, gCirc, pMist, Math.cos(a) * d, -26 - ihs(i + 8) * 26, Math.sin(a) * d, w, 1, w * 0.6); m.rotation.y = a; }
      // 迴廊：高柱＋尖拱＋吊冰燈
      const N = 24, colG = cyl(0.82, 1, 12), arcG = new THREE.TorusGeometry(1, 0.075, 6, 20, Math.PI);
      for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * 6.28318, c = Math.cos(a), q = Math.sin(a), R = pa.radius + 1; if (c < -0.97) continue;
        put(icePalaceGroup, colG, pWallMat, c * R, 18, q * R, 2.7, 36, 2.7); put(icePalaceGroup, box, pTrimMat, c * R, 1.2, q * R, 7, 2.4, 7).rotation.y = -a; put(icePalaceGroup, box, pTrimMat, c * R, 36, q * R, 7, 2, 7).rotation.y = -a; for (let k = 0; k < 3; k++) { const m = put(icePalaceGroup, spGeo, k ? iceSpireMat : pDarkMat, c * R + (k - 1) * 1.6 * -q, 42 + (k === 1 ? 5 : 0), q * R + (k - 1) * 1.6 * c, 1.8, 13 + (k === 1 ? 12 : 0), 1.8); m.rotation.set(q * 0.08 * k, a, 0); }
        const a2 = (i + 1) / N * 6.28318, ar = put(icePalaceGroup, arcG, pTrimMat, Math.cos(a2) * (R + 0.5), 29, Math.sin(a2) * (R + 0.5), 12.4, 10, 12.4); ar.rotation.y = Math.PI / 2 - a2; const lm = put(icePalaceGroup, rkGeo, tjCyanMat, Math.cos(a2) * R, 31, Math.sin(a2) * R, 1.1, 2.2, 1.1); pSpin.push([lm, 31, i]); }
      // 王座高台（東側）與宮城
      for (let i = 0; i < 6; i++) put(icePalaceGroup, box, i % 2 ? pTrimMat : pDarkMat, 97 + i * 2.6, 0.9 + i * 1.5, 0, 16 - i * 0.4, 1.7, 44 - i * 4.4); const th = new THREE.Group(); th.position.set(114, 9.6, 0); th.rotation.y = -Math.PI / 2; icePalaceGroup.add(th); put(th, box, pDarkMat, 0, 2, 0, 8, 4, 7); put(th, box, pTrimMat, 0, 4.3, 0.4, 8.6, 0.6, 7.6); for (const e of [-1, 1]) { put(th, box, pTrimMat, e * 4.2, 5.8, 0.5, 1.2, 3, 7); put(th, spGeo, iceSpireMat, e * 4.2, 9, 3.4, 0.9, 5, 0.9); } for (let i = -5; i <= 5; i++) { const h = 28 - Math.abs(i) * 3.1 - (i % 2 ? 4 : 0), m = put(th, spGeo, i % 2 ? pDarkMat : iceSpireMat, i * 1.5, 4 + h / 2, -3.6 - Math.abs(i) * 0.25, 1.25, h, 1.1); m.rotation.z = -i * 0.085; }
      const pTower = (x, z, w, h, k) => { put(icePalaceGroup, cyl(0.86, 1, 10), k % 2 ? pDarkMat : pWallMat, x, h / 2 - 40, z, w, h + 80, w); for (let j = 1; j < 4; j++) put(icePalaceGroup, cyl(1, 1, 10), pTrimMat, x, h * j / 3.4, z, w * 1.05, 1.6, w * 1.05); put(icePalaceGroup, cyl(1.18, 0.9, 10), pTrimMat, x, h + 2.5, z, w, 5, w); put(icePalaceGroup, spGeo, iceSpireMat, x, h + 5 + w * 2.2, z, w * 1.02, w * 4.4, w * 1.02); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283 + k; put(icePalaceGroup, spGeo, iceSpireMat, x + Math.cos(a) * w, h + 7 + w * 0.5, z + Math.sin(a) * w, w * 0.18, w * 1.3, w * 0.18); } for (let j = 0; j < 5; j++) put(icePalaceGroup, box, tjWinMatIce, x - w * 0.9, h * (0.25 + j * 0.15), z, w * 0.16, w * 0.62, w * 0.3); };
      const tjWinMatIce = new THREE.MeshBasicMaterial({ color: 0x9fe8ff }); pTower(196, 0, 30, 118, 0); for (const e of [-1, 1]) { pTower(172, e * 48, 17, 82, 1); pTower(214, e * 74, 20, 98, 2); pTower(158, e * 96, 13, 60, 3); pTower(230, e * 34, 14, 142, 5); pTower(120, e * 138, 12, 46, 4); put(icePalaceGroup, box, pWallMat, 166, 14, e * 72, 9, 60, 50); } const pHalo = gear(icePalaceGroup, 46, pTrimMat, 226, 128, 0); pHalo.rotation.y = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, d = 150 + ihs(i + 60) * 160, s2 = 7 + ihs(i + 61) * 14; if (Math.cos(a) > 0.55) continue; const m = put(icePalaceGroup, rkGeo, iceSpireMat, Math.cos(a) * d, -10 + ihs(i + 62) * 60, Math.sin(a) * d, s2, s2 * 1.7, s2); pSpin.push([m, m.position.y, i]); }
      scene.add(iceFieldGroup, antarcticGroup, icePalaceGroup);
      // ══ 天機閣・機關城：浮空長街、城門、天工演武場與天樞塔（材質相同者合併，減少繪製次數）══
      const tianjiGroup = new THREE.Group(), tc = TIANJI, tjSpin2 = [], TB = {};
      tianjiGroup.position.set(tc.x, tc.y, tc.z);
      const tw3 = (key, o) => TB[key] || (TB[key] = { mat: new THREE.MeshStandardMaterial(Object.assign({ name: 'd:metal' }, o)), P: [], N: [], U: [] });
      tw3('bronze', { color: 0xa9793a, emissive: 0x3c2206, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.38 }); tw3('iron', { color: 0x3c4a5c, emissive: 0x0c1826, emissiveIntensity: 0.6, metalness: 0.65, roughness: 0.45 }); tw3('dark', { color: 0x232c3a, emissive: 0x080e18, emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.6 });
      tw3('roof', { name: 'd:roof', color: 0x1f6a72, emissive: 0x07282e, emissiveIntensity: 0.7, roughness: 0.5 }); tw3('red', { name: 'd:none', color: 0x8e2a24, emissive: 0x320a08, emissiveIntensity: 0.6, roughness: 0.6 }); tw3('stone', { name: 'd:rock', color: 0x59636f, roughness: 0.9 });
      TB.win = { mat: tjWallMat, P: [], N: [], U: [] }; TB.glow = { mat: tjGlowMat, P: [], N: [], U: [] }; TB.cyan = { mat: tjCyanMat, P: [], N: [], U: [] };
      // 把一個幾何體以「縮放→旋轉(x,y,z)→平移」寫進同材質的批次
      const bat = (k, geo, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => {
        const A = geo.attributes, B = TB[k]; if (!A || !A.normal || !A.position.getX) return; const ix = geo.index, n = ix ? ix.count : A.position.count, cy = Math.cos(ry), sy2 = Math.sin(ry), cx = Math.cos(rx), sx2 = Math.sin(rx), cz = Math.cos(rz), sz2 = Math.sin(rz);
        const R = (a, b, c) => { let u = a * cz - b * sz2, v = a * sz2 + b * cz, w = c; const v2 = v * cx - w * sx2, w2 = v * sx2 + w * cx; return [u * cy + w2 * sy2, v2, -u * sy2 + w2 * cy]; };
        for (let i = 0; i < n; i++) { const j = ix ? ix.getX(i) : i, p = R(A.position.getX(j) * sx, A.position.getY(j) * sy, A.position.getZ(j) * sz), q = R(A.normal.getX(j) / sx, A.normal.getY(j) / sy, A.normal.getZ(j) / sz), l = Math.hypot(q[0], q[1], q[2]) || 1; B.P.push(p[0] + x, p[1] + y, p[2] + z); B.N.push(q[0] / l, q[1] / l, q[2] / l); B.U.push(A.uv ? A.uv.getX(j) : 0, A.uv ? A.uv.getY(j) : 0); }
      };
      const c8 = cyl(1, 1, 8), c16 = cyl(1, 1, 16), c48 = cyl(1, 1, 64), tor = new THREE.TorusGeometry(1, 0.05, 6, 48), sph = new THREE.SphereGeometry(1, 12, 8);
      // 中式翹角屋頂：四片內凹曲面
      const rfG = new THREE.BufferGeometry(); { const P = [], N = 7, M = 8, at = (s, u, v) => { const r = 1.18 - v * 1.12, y = Math.pow(v, 1.7) + Math.pow(Math.abs(u), 5) * 0.22 * (1 - v), a = s * Math.PI / 2, x = u * r, z = r; return [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]; }; for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const u0 = j / M * 2 - 1, u1 = (j + 1) / M * 2 - 1, a = at(s, u0, i / N), b = at(s, u1, i / N), c = at(s, u1, (i + 1) / N), d = at(s, u0, (i + 1) / N); P.push(...a, ...b, ...c, ...a, ...c, ...d); } rfG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); rfG.computeVertexNormals(); }
      TB.roof.mat.side = THREE.DoubleSide;
      const bgear = (k, R, x, y, z, ry, rx, n = 14, dp = 1) => { bat(k, ggT, x, y, z, R, R, R * 1.4 * dp, ry, rx); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, cx = Math.cos(a) * R * 1.16, cyy = Math.sin(a) * R * 1.16, v2 = cyy * Math.cos(rx), w2 = cyy * Math.sin(rx); bat(k, box, x + cx * Math.cos(ry) + w2 * Math.sin(ry), y + v2, z - cx * Math.sin(ry) + w2 * Math.cos(ry), R * 0.24, R * 0.24, R * 0.26 * dp, ry, rx, a); } };
      // 樓閣：每層＝牆身、立柱、腰簷、翹角屋頂
      const pagoda = (x, z, w, n, h, ry = 0, y0 = 0) => {
        const c = Math.cos(ry), s = Math.sin(ry), L = (a, b) => [x + a * c + b * s, z - a * s + b * c]; let y = y0; bat('stone', box, x, y + 1.5, z, w * 1.2, 3, w * 1.2, ry); y += 3;
        for (let i = 0; i < n; i++) { const q = w * (1 - i * 0.15), hh = h * (1 - i * 0.08); bat('win', box, x, y + hh / 2, z, q * 0.88, hh, q * 0.88, ry); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) { const [px, pz] = L(a * q * 0.46, b * q * 0.46); bat('red', c8, px, y + hh / 2, pz, q * 0.035, hh, q * 0.035); } bat('bronze', box, x, y + hh * 0.98, z, q * 1.02, hh * 0.09, q * 1.02, ry); bat('bronze', box, x, y + 0.6, z, q * 1.04, 1.2, q * 1.04, ry); bat('roof', rfG, x, y + hh, z, q * 0.62, q * 0.34, q * 0.62, ry); y += hh + q * 0.15; }
        const q = w * (1 - n * 0.15); bat('bronze', c8, x, y + q * 0.42, z, w * 0.03, q * 0.9, w * 0.03); bat('glow', sph, x, y + q * 0.9, z, w * 0.055, w * 0.055, w * 0.055); return y;
      };
      const chimney = (x, z, r, h) => { bat('iron', cyl(0.72, 1, 14), x, h / 2, z, r, h, r); for (let i = 1; i < 5; i++) bat('bronze', c16, x, h * i / 4.6, z, r * (1.05 - i * 0.055), 1.6, r * (1.05 - i * 0.055)); bat('glow', c16, x, h + 0.2, z, r * 0.6, 0.6, r * 0.6); };
      // 傀儡守衛：立於長街兩側，持戟
      const golem = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry), at = (k, g, a, y, b, sx, sy, sz, rx = 0, rz = 0) => bat(k, g, x + a * c + b * s, y, z - a * s + b * c, sx, sy, sz, ry, rx, rz); at('stone', box, 0, 1.5, 0, 9, 3, 9); for (const e of [-1, 1]) { at('iron', box, e * 1.7, 6, 0, 1.9, 6.4, 2.2); at('bronze', box, e * 1.7, 3.6, 0.5, 2.5, 1.4, 3.4); at('bronze', sph, e * 1.7, 9, 0.2, 1.4, 1.4, 1.4); at('bronze', sph, e * 3.9, 15.6, 0, 2, 1.7, 2); at('iron', box, e * 4.2, 12.4, 0.5, 1.5, 5, 1.6, -0.12); at('iron', box, e * 4, 9.6, 2, 1.3, 4, 1.4, -1.1); } at('iron', cyl(1, 0.72, 8), 0, 12.8, 0, 3.4, 6.8, 2.5); at('bronze', box, 0, 9.8, 0, 5, 1.3, 3.6); at('cyan', sph, 0, 13.6, 2.2, 0.95, 0.95, 0.6); at('bronze', box, 0, 17.8, 0, 2.5, 2.8, 2.6); at('cyan', box, 0, 18, 1.35, 1.7, 0.4, 0.2); at('bronze', cyl(0.05, 1, 6), 0, 20.6, 0, 1.6, 2.8, 1.6); at('dark', c8, 4.6, 12, 3.6, 0.28, 24, 0.28); at('bronze', cyl(0, 1, 4), 4.6, 25.8, 3.6, 0.9, 4.4, 0.35); };
      const lantern = (x, z, h = 11) => { bat('dark', c8, x, h / 2, z, 0.4, h, 0.4); bat('bronze', box, x, h, z, 4.4, 0.4, 0.4); for (const e of [-1, 1]) { bat('glow', sph, x + e * 1.9, h - 1.9, z, 0.85, 1.15, 0.85); bat('bronze', c8, x + e * 1.9, h - 0.7, z, 0.6, 0.3, 0.6); } };
      const X0 = tc.gateX - tc.x, X1 = tc.cityX1 - tc.x, AX = tc.arenaX - tc.x, AR = tc.arenaR;
      // 地面貼圖：青銅地磚、能量溝槽；演武場為八卦星盤
      const mkCan = (n, fn) => { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
      const roadT = mkCan(1024, (g, n) => { g.fillStyle = '#2c3340'; g.fillRect(0, 0, n, n); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = ihs(i * 13 + j * 7); g.fillStyle = (i + j) % 2 ? `rgb(${66 + v * 26 | 0},${72 + v * 22 | 0},${84 + v * 20 | 0})` : `rgb(${92 + v * 30 | 0},${72 + v * 20 | 0},${46 + v * 12 | 0})`; g.fillRect(i * 128 + 4, j * 128 + 4, 120, 120); g.strokeStyle = 'rgba(20,16,12,0.7)'; g.lineWidth = 3; g.strokeRect(i * 128 + 13, j * 128 + 13, 102, 102); g.fillStyle = '#c49a50'; for (const [a, b] of [[18, 18], [110, 18], [18, 110], [110, 110]]) { g.beginPath(); g.arc(i * 128 + a, j * 128 + b, 3.6, 0, 7); g.fill(); } }
        g.translate(n / 2, n / 2); for (const [r, w, c] of [[330, 26, '#b88a44'], [300, 6, '#6fe8ff'], [190, 14, '#b88a44'], [120, 5, '#6fe8ff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.fillStyle = '#b88a44'; for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * 6.2832); g.fillRect(-16, -366, 32, 34); g.restore(); } for (let i = 0; i < 6; i++) { g.save(); g.rotate(i / 6 * 6.2832); g.fillRect(-9, -300, 18, 112); g.restore(); } });
      roadT.wrapS = roadT.wrapT = THREE.RepeatWrapping; roadT.repeat.set(9, 1.5);
      const arT = mkCan(2048, (g, n) => { const h = n / 2, bg = g.createRadialGradient(h, h, 60, h, h, h); bg.addColorStop(0, '#574a34'); bg.addColorStop(0.45, '#36414f'); bg.addColorStop(1, '#262d3a'); g.fillStyle = bg; g.fillRect(0, 0, n, n); g.translate(h, h);
        for (let k = 0; k < 14; k++) { const m = 12 + k * 8, r0 = 90 + k * 66; for (let i = 0; i < m; i++) { const a0 = i / m * 6.2832 + (k % 2) * 0.05, a1 = a0 + 6.2832 / m, v = ihs(i * 7 + k * 31); g.beginPath(); g.arc(0, 0, r0 + 63, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.closePath(); g.fillStyle = v > 0.72 ? `rgba(196,142,66,${0.16 + v * 0.16})` : `rgba(130,160,190,${v * 0.14})`; g.fill(); g.strokeStyle = 'rgba(8,12,18,0.85)'; g.lineWidth = 3; g.stroke(); } }
        for (const [r, w, c] of [[1000, 16, '#c0924a'], [972, 5, '#6fe8ff'], [742, 20, '#a97e3c'], [716, 5, '#6fe8ff'], [430, 16, '#c0924a'], [406, 4, '#6fe8ff'], [210, 12, '#e0b060']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
        g.fillStyle = '#c0924a'; const GUA = [7, 3, 5, 1, 0, 4, 2, 6]; GUA.forEach((q, i) => { g.save(); g.rotate(i / 8 * 6.2832); for (let k = 0; k < 3; k++) { const y = -640 + k * 44; if (q >> k & 1) g.fillRect(-90, y, 180, 24); else { g.fillRect(-90, y, 76, 24); g.fillRect(14, y, 76, 24); } } g.restore(); }); for (let i = 0; i < 48; i++) { g.save(); g.rotate(i / 48 * 6.2832); g.fillRect(-14, -790, 28, 40); g.restore(); }
        g.strokeStyle = 'rgba(111,232,255,0.6)'; g.lineWidth = 6; for (let i = 0; i < 8; i++) { g.save(); g.rotate((i + 0.5) / 8 * 6.2832); g.beginPath(); g.moveTo(0, -215); g.lineTo(0, -400); g.moveTo(0, -435); g.lineTo(0, -712); g.moveTo(0, -745); g.lineTo(0, -968); g.stroke(); g.restore(); }
        g.fillStyle = '#6fe8ff'; for (let i = 0; i < 28; i++) { const a = i * 4 % 28 / 28 * 6.2832 + 0.1, r = 840 + ihs(i) * 90; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 7, 0, 7); g.fill(); }
        for (const e of [0, 1]) { g.save(); g.rotate(e * Math.PI); g.fillStyle = e ? '#e6c27a' : '#18202c'; g.beginPath(); g.arc(0, 0, 196, -Math.PI / 2, Math.PI / 2); g.arc(0, 98, 98, Math.PI / 2, -Math.PI / 2, true); g.arc(0, -98, 98, Math.PI / 2, -Math.PI / 2); g.fill(); g.restore(); } for (const e of [-1, 1]) { g.fillStyle = e > 0 ? '#18202c' : '#e6c27a'; g.beginPath(); g.arc(0, e * 98, 26, 0, 7); g.fill(); } });
      const fMat = (t) => new THREE.MeshStandardMaterial({ name: 'd:carve', map: t, roughness: 0.42, metalness: 0.4, emissive: 0x1a222e, emissiveIntensity: 0.55 });
      const road = put(tianjiGroup, new THREE.PlaneGeometry(1, 1), fMat(roadT), (X0 + X1) / 2 + 60, 0, 0, X1 - X0 + 120, 84, 1); road.rotation.x = -Math.PI / 2; put(tianjiGroup, gCirc, fMat(arT), AX, 0.06, 0, AR, 1, AR);
      const plT = roadT.clone ? roadT.clone() : roadT; if (plT.repeat && plT !== roadT) { plT.repeat.set(1.6, 1.6); plT.needsUpdate = true; } put(tianjiGroup, gCirc, fMat(plT), X0, 0.04, 0, 66, 1, 66);
      // 浮島底座
      bat('iron', box, (X0 + X1) / 2 + 60, -5.2, 0, X1 - X0 + 130, 10, 96); bat('dark', box, (X0 + X1) / 2 + 60, -16, 0, X1 - X0 + 120, 14, 72); bat('iron', c48, X0, -5.1, 0, 70, 10, 70); bat('iron', c48, AX, -6.1, 0, AR + 16, 12, AR + 16); bat('dark', cyl(1, 0.42, 40), AX, -72, 0, AR, 120, AR); bat('stone', cyl(1, 0.1, 11), AX, -200, 0, AR * 0.46, 170, AR * 0.46); for (const [R, y] of [[1.0, -34], [0.84, -72], [0.64, -112]]) bgear('bronze', AR * R, AX, y, 0, 0, Math.PI / 2, 48, 0.2);
      // 長街兩側：能量溝、欄杆、傀儡、宮燈、樓群
      for (const e of [-1, 1]) { bat('cyan', box, (X0 + X1) / 2 + 60, 0.12, e * 41, X1 - X0, 0.3, 1.4); bat('bronze', box, (X0 + X1) / 2 + 60, 1.3, e * 44, X1 - X0, 2.6, 1.6); }
      for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const x = X0 + 88 + i * 70; if (x > X1 + 30) continue; golem(x, e * 56, e > 0 ? Math.PI : 0); bat('stone', box, x, -3, e * 56, 14, 6, 14); lantern(x + 35, e * 38.4); }
      for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const x = X0 + 118 + i * 68, d = 92 + ihs(i + e * 5) * 22, w = 34 + ihs(i * 3 + e) * 16, n = 2 + Math.floor(ihs(i * 5 + e * 2) * 3); if (x > X1 + 20) continue; bat('iron', box, x, -9, e * (d + 4), 62, 18, 66); bat('dark', cyl(1, 0.3, 7), x, -44, e * (d + 4), 36, 54, 36); pagoda(x, e * d, w, n, 19 + ihs(i + 9) * 7, e > 0 ? Math.PI : 0);
        if (i % 3 === 1) chimney(x + 30, e * (d + 22), 6, 78 + ihs(i) * 34); if (i % 3 !== 0) { const R = 11 + ihs(i + 20) * 9, G = gear(tianjiGroup, R, i % 2 ? tjBrassMat : tjIronMat, x - 30, 22 + R * 0.6, e * (d - w * 0.5 - 1.5)); tjSpin2.push([G, (i % 2 ? 1 : -1) * 4 / R]); const G2 = gear(tianjiGroup, R * 0.55, tjIronMat, x - 30 + R * 1.62, 22 + R * 0.95, e * (d - w * 0.5 - 1.5)); tjSpin2.push([G2, (i % 2 ? -1 : 1) * 4 / R / 0.55]); }
        bat('iron', box, x, -6, e * 62, 26, 6, 40); }
      for (let i = 0; i < 12; i++) for (const e of [-1, 1]) { const x = X0 + 60 + i * 62, d = 190 + ihs(i * 2 + e) * 90, w = 52 + ihs(i + 33) * 26; if (x > X1 + 40) continue; bat('dark', cyl(1, 0.2, 9), x, -58, e * d, w * 0.9, 116, w * 0.9); pagoda(x, e * d, w, 3 + i % 4, 24, ihs(i) * 0.6); }
      // 飛橋：橫跨長街
      for (const x of [X0 + 230, X0 + 436]) { for (let k = -6; k <= 6; k++) { const y = 44 - k * k * 0.42; bat('red', box, x, y, k * 7.4, 9, 1.4, 8, 0, k * 0.11); bat('bronze', box, x - 4.4, y + 2.2, k * 7.4, 0.6, 3, 8, 0, k * 0.11); bat('bronze', box, x + 4.4, y + 2.2, k * 7.4, 0.6, 3, 8, 0, k * 0.11); if (k % 2 === 0) { bat('dark', c8, x, y - 3, k * 7.4, 0.12, 5, 0.12); bat('glow', sph, x, y - 6.4, k * 7.4, 1.2, 1.6, 1.2); } } }
      // 城門（牌樓）：題字「天機閣」
      const gateAt = (x, W, H, txt) => { for (const e of [-1, 1]) for (const f of [1, 0.55]) { bat('red', c16, x, H / 2, e * W * f, 2.8, H, 2.8); bat('bronze', c16, x, 3, e * W * f, 4.2, 6, 4.2); bat('bronze', c16, x, H * 0.72, e * W * f, 3.3, 1.6, 3.3); } bat('iron', box, x, H * 0.8, 0, 4, 6, W * 2.2); bat('bronze', box, x, H, 0, 5, 3.4, W * 2.3); for (const [w, y, d] of [[W * 0.78, H + 1, 0], [W * 0.42, H - 4, -W * 0.78], [W * 0.42, H - 4, W * 0.78]]) bat('roof', rfG, x, y + 1.6, d, 9, 12, w * 0.92); bgear('bronze', 13, x, H + 26, 0, Math.PI / 2, 0, 16);
        const pl = put(tianjiGroup, new THREE.PlaneGeometry(38, 13), new THREE.MeshBasicMaterial({ map: mkCan(512, (g, n) => { g.fillStyle = '#10161f'; g.fillRect(0, 0, n, n); g.strokeStyle = '#d9a84e'; g.lineWidth = 22; g.strokeRect(11, 11, n - 22, n - 22); g.save(); g.scale(1, 2.9); g.fillStyle = '#ffdf90'; g.font = '900 118px "Kaiti TC","STKaiti","Noto Serif TC",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, n / 2, n / 5.8); g.restore(); }), fog: false }), x - 4.2, H * 0.8 + 3, 0); pl.rotation.y = -Math.PI / 2; };
      gateAt(X0 + 64, 40, 40, '天機閣'); gateAt(X1 + 4, 40, 46, '天工演武場');
      // 演武場：城垣、哨塔、弩砲台
      const NS = 40; for (let i = 0; i < NS; i++) { const a = i / NS * 6.2832, R = AR + 7; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.13) continue; const x = AX + Math.cos(a) * R, z = Math.sin(a) * R, L2 = 2 * Math.PI * R / NS + 1; bat('iron', box, x, 9, z, 9, 18, L2, -a); bat('bronze', box, x, 18.4, z, 11, 1.6, L2, -a); bat('cyan', box, x - Math.cos(a) * 4.7, 12, z - Math.sin(a) * 4.7, 0.3, 0.9, L2 * 0.8, -a); for (let k = -2; k <= 2; k++) bat('iron', box, x - Math.sin(a) * k * L2 / 5, 21, z + Math.cos(a) * k * L2 / 5, 8, 4, L2 / 9, -a);
        if (i % 4 === 2) { const tx = AX + Math.cos(a) * (R + 22), tz = Math.sin(a) * (R + 22); bat('dark', cyl(1, 0.3, 9), tx, -40, tz, 24, 84, 24); pagoda(tx, tz, 34, 3, 24, -a); lantern(x - Math.cos(a) * 12, z - Math.sin(a) * 12, 15); } if (i % 4 === 0) { const R2 = 17, G = gear(tianjiGroup, R2, tjBrassMat, x + Math.cos(a) * 3, 27, z + Math.sin(a) * 3); G.rotation.y = Math.PI / 2 - a; tjSpin2.push([G, i % 8 ? 0.3 : -0.3]); } }
      // 天樞塔：東方主樓與渾天儀
      const TX = AX + AR + 150; bat('dark', cyl(1, 0.3, 24), TX, -92, 0, 150, 186, 150); bat('iron', c48, TX, 3, 0, 128, 12, 128); bat('bronze', c48, TX, 9.4, 0, 120, 1.2, 120); pagoda(TX, 0, 112, 6, 42, 0, 9); for (const e of [-1, 1]) { pagoda(TX - 62, e * 82, 44, 4, 27, 0, 9); pagoda(TX + 30, e * 150, 58, 4, 34); bat('dark', cyl(1, 0.2, 9), TX + 30, -60, e * 150, 50, 120, 50); chimney(TX - 20, e * 66, 9, 170); }
      const armil = new THREE.Group(); armil.position.set(TX - 40, 318, 0); tianjiGroup.add(armil); put(armil, sph, tjCyanMat, 0, 0, 0, 13, 13, 13); const arm2 = [[96, tjBrassMat, 0.3, 0], [84, tjCyanMat, 1.3, 0.5], [74, tjBrassMat, 0.7, 1.7], [58, tjBrassMat, 2.2, 0.9], [44, tjCyanMat, 1.1, 2.4]].map(([R, m, rx, ry], i) => { const h = new THREE.Group(); h.rotation.set(rx, ry, 0); armil.add(h); const g = i % 2 ? put(h, tor, m, 0, 0, 0, R, R, R) : gear(h, R, m, 0, 0, 0); return g; });
      // 遠方懸浮齒輪與浮島、雲海
      for (let i = 0; i < 18; i++) { const a = i * 2.39996, d = 640 + ihs(i) * 420, s = 18 + ihs(i + 4) * 46, x = AX + Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(z) < 260 && x < AX) continue; const y = -40 + ihs(i + 8) * 260; if (i % 3) { const G = gear(tianjiGroup, s, i % 2 ? tjBrassMat : tjIronMat, x, y, z); G.rotation.set(ihs(i) * 2, a, 0); tjSpin2.push([G, 0.1]); } else { bat('stone', cyl(1, 0.1, 9), x, y - s, z, s * 1.3, s * 2.4, s * 1.3); pagoda(x, z, s * 0.9, 3, s * 0.5, a, y + s * 0.2); } }
      const tjMist = new THREE.MeshBasicMaterial({ map: wdDotTexture(), color: 0x7d93a8, transparent: true, opacity: 0.42, depthWrite: false, fog: false }); for (let i = 0; i < 44; i++) { const w = 260 + ihs(i + 4) * 340, x = X0 - 200 + ihs(i * 3) * 1900, z = (ihs(i * 7) - 0.5) * 1500, m = put(tianjiGroup, gCirc, tjMist, x, -46 - ihs(i + 8) * 60, z, w, 1, w * 0.6); m.rotation.y = i; }
      for (const k in TB) { const B = TB[k]; if (!B.P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(B.N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B.U), 2)); const m = new THREE.Mesh(g, B.mat); m.frustumCulled = false; tianjiGroup.add(m); B.P = B.N = B.U = null; }
      const tjPortalA = mkPortal(); tjPortalA.position.set(ICE_PALACE.radius * 0.62, 0, ICE_PALACE.radius * 0.62); tjPortalA.rotation.y = -Math.PI * 0.75; tjPortalA.visible = false; icePalaceGroup.add(tjPortalA);
      const tjPortalB = mkPortal(); tjPortalB.position.set(X0 - 46, 0, 0); tjPortalB.rotation.y = Math.PI / 2; tianjiGroup.add(tjPortalB); scene.add(tianjiGroup);
      // ── 天機內閣：演武場東側傳送門進入；懸在星海中的圓形觀星殿，四壁卷宗書閣、頭頂渾天儀 ──
      const neigeGroup = new THREE.Group(), NR = tc.inR; neigeGroup.position.set(tc.inX, tc.y, tc.z); for (const k in TB) { TB[k].P = []; TB[k].N = []; TB[k].U = []; }
      tw3('wood', { name: 'd:wood', color: 0x4a2c1c, emissive: 0x1a0c06, emissiveIntensity: 0.6, roughness: 0.6 }); tw3('jade', { name: 'd:none', color: 0x1f5a50, emissive: 0x08281f, emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.2 }); tw3('paper', { name: 'd:none', color: 0x7a6844, emissive: 0x2a1e0e, emissiveIntensity: 0.5, roughness: 0.9 });
      const inT = mkCan(2048, (g, n) => { const h = n / 2, bg = g.createRadialGradient(h, h, 40, h, h, h); bg.addColorStop(0, '#1d3a3c'); bg.addColorStop(0.5, '#121d2c'); bg.addColorStop(1, '#0c1220'); g.fillStyle = bg; g.fillRect(0, 0, n, n); g.translate(h, h);
        for (let k = 0; k < 11; k++) { const m = 16 + k * 8, r0 = 200 + k * 74; for (let i = 0; i < m; i++) { const a0 = i / m * 6.2832, a1 = a0 + 6.2832 / m, v = ihs(i * 5 + k * 17); g.beginPath(); g.arc(0, 0, r0 + 72, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.closePath(); g.fillStyle = `rgba(${90 + v * 60 | 0},${150 + v * 50 | 0},${150 + v * 40 | 0},${0.03 + v * 0.1})`; g.fill(); g.strokeStyle = 'rgba(4,8,14,0.8)'; g.lineWidth = 3; g.stroke(); } }
        for (const [r, w, c] of [[1004, 18, '#c0924a'], [960, 4, '#7dffd0'], [800, 10, '#c0924a'], [640, 4, '#7dffd0'], [470, 14, '#c0924a'], [200, 10, '#e0b060']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d9ac5c'; g.font = '700 74px "Kaiti TC","STKaiti",serif'; '子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'.split('').forEach((ch, i) => { g.save(); g.rotate(i / 24 * 6.2832); g.fillText(ch, 0, -880); g.restore(); });
        [7, 3, 5, 1, 0, 4, 2, 6].forEach((q, i) => { g.save(); g.rotate(i / 8 * 6.2832); for (let k = 0; k < 3; k++) { const y = -600 + k * 40; if (q >> k & 1) g.fillRect(-80, y, 160, 22); else { g.fillRect(-80, y, 68, 22); g.fillRect(12, y, 68, 22); } } g.restore(); });
        for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, b = 3 + Math.floor(ihs(i) * 4); let px = 0, py = 0; for (let k = 0; k < b; k++) { const r = 660 + ihs(i * 7 + k) * 120, q = a + (ihs(i * 3 + k * 5) - 0.5) * 0.2, x = Math.cos(q) * r, y = Math.sin(q) * r; if (k) { g.strokeStyle = 'rgba(125,255,208,0.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); } g.fillStyle = '#eafff4'; g.beginPath(); g.arc(x, y, 6 + ihs(k + i) * 5, 0, 7); g.fill(); px = x; py = y; } }
        for (const e of [0, 1]) { g.save(); g.rotate(e * Math.PI); g.fillStyle = e ? '#6f9488' : '#0a1018'; g.beginPath(); g.arc(0, 0, 186, -Math.PI / 2, Math.PI / 2); g.arc(0, 93, 93, Math.PI / 2, -Math.PI / 2, true); g.arc(0, -93, 93, Math.PI / 2, -Math.PI / 2); g.fill(); g.restore(); } for (const e of [-1, 1]) { g.fillStyle = e > 0 ? '#0a1018' : '#6f9488'; g.beginPath(); g.arc(0, e * 93, 24, 0, 7); g.fill(); } });
      put(neigeGroup, gCirc, fMat(inT), 0, 0.05, 0, NR, 1, NR); bat('iron', c48, 0, -4, 0, NR + 40, 8, NR + 40); bat('bronze', c48, 0, -9, 0, NR + 46, 2.4, NR + 46); bat('stone', cyl(1, 0.08, 11), 0, -120, 0, NR * 0.95, 220, NR * 0.95); for (const [k, y] of [[1.12, -26], [0.86, -66]]) bgear('bronze', NR * k, 0, y, 0, 0, Math.PI / 2, 40, 0.3);
      // 書閣牆：每一格都塞滿竹簡與卷軸
      const NB = 30, slot = (i, j, k) => ihs(i * 53 + j * 17 + k * 7); for (let i = 0; i < NB; i++) { const a = (i + 0.5) / NB * 6.2832, R = NR + 12, L3 = 2 * Math.PI * R / NB, c = Math.cos(a), q = Math.sin(a), gate = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.16, at = (k, g, u, y, v, sx, sy, sz, rx = 0) => bat(k, g, c * (R + v) - q * u, y, q * (R + v) + c * u, sx, sy, sz, -a, rx); if (gate) continue;
        const H = 58 + (i % 3) * 13; at('wood', box, 0, H / 2, 5, 2, H, L3); for (const e of [-1, 1]) at('wood', box, e * L3 * 0.49, H / 2, 0, 11, H + 2, 1.4); const NF = Math.floor(H / 9); for (let j = 0; j <= NF; j++) { at('wood', box, 0, j * 9 + 0.5, 0, 10, 0.9, L3); if (j < NF) for (let k = 0; k < 6; k++) { const v = slot(i, j, k), u = (k - 2.5) * L3 * 0.155; if (v < 0.12) continue; if (v > 0.62) for (let m = 0; m < 3; m++) at(m === 1 ? 'bronze' : 'paper', c8, u + (m - 1) * 1.3, j * 9 + 1.9 + (m === 1 ? 1.4 : 0), -0.6, 0.8, 7, 0.8, 0); else at(v > 0.4 ? 'paper' : v > 0.25 ? 'jade' : 'wood', box, u, j * 9 + 1 + 2.6 + v * 2, 0.5, 6, 5.2 + v * 4, L3 * 0.12); } }
        at('bronze', box, 0, H + 1, -1, 13, 2, L3 * 1.02); at('roof', rfG, 0, H + 2, 0, L3 * 0.6, 9, L3 * 0.6); if (i % 2) at('glow', sph, 0, H * 0.62, -6.5, 1.3, 1.7, 1.3); }
      // 十二根盤柱與宮燈
      for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.2832, x = Math.cos(a) * (NR + 2), z = Math.sin(a) * (NR + 2); bat('red', c16, x, 44, z, 3, 88, 3); for (const [y, r, h] of [[2, 5, 4], [6, 4, 2], [84, 4.4, 3], [44, 3.5, 2]]) bat('bronze', c16, x, y, z, r, h, r); for (let k = 0; k < 16; k++) { const b = k * 0.8 + i; bat('jade', sph, x + Math.cos(b) * 3.3, 9 + k * 4.4, z + Math.sin(b) * 3.3, 1.2, 1.6, 1.2); } bat('glow', c16, x * 0.965, 14, z * 0.965, 1, 1.6, 1); }
      // 題字與殿外浮空書樓
      { const pl = put(neigeGroup, new THREE.PlaneGeometry(64, 20), new THREE.MeshBasicMaterial({ map: mkCan(512, (g, n) => { g.fillStyle = '#0c1218'; g.fillRect(0, 0, n, n); g.strokeStyle = '#d9a84e'; g.lineWidth = 20; g.strokeRect(10, 10, n - 20, n - 20); g.save(); g.scale(1, 3.2); g.fillStyle = '#ffdf90'; g.font = '900 104px "Kaiti TC","STKaiti",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('算盡天機', n / 2, n / 6.4); g.restore(); }), fog: false }), NR + 1, 66, 0); pl.rotation.y = -Math.PI / 2; }
      for (let i = 0; i < 14; i++) { const a = i * 2.39996, d = NR + 150 + ihs(i) * 260, w = 34 + ihs(i + 4) * 34, y = -60 + ihs(i + 8) * 150, x = Math.cos(a) * d, z = Math.sin(a) * d; bat('stone', cyl(1, 0.1, 9), x, y - w, z, w * 1.1, w * 2, w * 1.1); pagoda(x, z, w, 3 + i % 3, w * 0.55, a, y); }
      for (const k in TB) { const B = TB[k]; if (!B.P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(B.N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B.U), 2)); const m = new THREE.Mesh(g, B.mat); m.frustumCulled = false; neigeGroup.add(m); B.P = B.N = B.U = null; }
      const nArm = new THREE.Group(); nArm.position.y = 165; neigeGroup.add(nArm); put(nArm, sph, tjCyanMat, 0, 0, 0, 9, 9, 9); const nRing = [[92, tjBrassMat, 1.2, 0], [78, tjCyanMat, 1.5, 0.6], [66, tjBrassMat, 0.7, 1.7], [50, tjBrassMat, 2.2, 0.9], [34, tjCyanMat, 1.1, 2.4]].map(([R, m, rx, ry], i) => { const h = new THREE.Group(); h.rotation.set(rx, ry, 0); nArm.add(h); return i % 2 ? put(h, tor, m, 0, 0, 0, R, R, R) : gear(h, R, m, 0, 0, 0); });
      for (let i = 0; i < 26; i++) { const m = put(neigeGroup, gCirc, tjMist, Math.cos(i * 2.4) * (NR + 60 + ihs(i) * 380), -50 - ihs(i + 8) * 60, Math.sin(i * 2.4) * (NR + 60 + ihs(i) * 380), 220 + ihs(i + 4) * 200, 1, 150); m.rotation.y = i; }
      const mgPortalA = mkPortal(); mgPortalA.position.set(AX + AR - 26, 0, 0); mgPortalA.rotation.y = -Math.PI / 2; mgPortalA.visible = false; tianjiGroup.add(mgPortalA); const mgPortalB = mkPortal(); mgPortalB.position.set(-NR + 9, 0, 0); mgPortalB.rotation.y = Math.PI / 2; neigeGroup.add(mgPortalB); scene.add(neigeGroup);
      // ── 誅仙臺：內閣東側傳送門進入；懸在血色天穹中的圓形劍臺，四柄通天古劍插在四角、萬劍劍塚環繞、東側閣主大殿 ──
      const zxGroup = new THREE.Group(), ZR = tc.zxR, ZC = [0xff3020, 0xb84cff, 0x9ff0ff, 0xffc040]; zxGroup.position.set(tc.zxX, tc.y, tc.z); for (const k in TB) { TB[k].P = []; TB[k].N = []; TB[k].U = []; }
      ZC.forEach((c, i) => tw3('zx' + i, { name: 'd:none', color: c, emissive: c, emissiveIntensity: 0.75, roughness: 0.4 })); tw3('blade', { name: 'd:none', color: 0x8e97a8, emissive: 0x1a1420, emissiveIntensity: 0.7, roughness: 0.32, metalness: 0.75 }); tw3('blade2', { name: 'd:none', color: 0x453a44, emissive: 0x180c10, emissiveIntensity: 0.7, roughness: 0.45, metalness: 0.7 }); tw3('zxring', { name: 'd:none', color: 0xb8925a, emissive: 0x6a3410, emissiveIntensity: 0.8, roughness: 0.35, metalness: 0.7 });
      const zxT = mkCan(2048, (g, n) => { const h = n / 2, bg = g.createRadialGradient(h, h, 40, h, h, h); bg.addColorStop(0, '#3a2a30'); bg.addColorStop(0.45, '#231a24'); bg.addColorStop(1, '#17121c'); g.fillStyle = bg; g.fillRect(0, 0, n, n); g.translate(h, h);
        for (let k = 0; k < 13; k++) { const m = 14 + k * 8, r0 = 150 + k * 67; for (let i = 0; i < m; i++) { const a0 = i / m * 6.2832 + k * 0.3, a1 = a0 + 6.2832 / m, v = ihs(i * 7 + k * 23); g.beginPath(); g.arc(0, 0, r0 + 65, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.closePath(); g.fillStyle = `rgba(${130 + v * 70 | 0},${105 + v * 50 | 0},${115 + v * 50 | 0},${0.04 + v * 0.12})`; g.fill(); g.strokeStyle = 'rgba(5,3,8,0.85)'; g.lineWidth = 3; g.stroke(); } }
        // 劍痕
        for (let i = 0; i < 130; i++) { const a = ihs(i) * 6.2832, r = 160 + ihs(i + 50) * 820, L = 20 + ihs(i + 9) * 90, b = ihs(i + 31) * 6.2832; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(b); g.fillStyle = 'rgba(4,2,6,0.8)'; g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -2.5); g.lineTo(L, 0); g.lineTo(0, 2.5); g.fill(); g.restore(); }
        for (const [r, w, c] of [[1006, 18, '#b8863c'], [968, 4, '#ff6a48'], [880, 8, '#b8863c'], [500, 4, '#ff6a48'], [470, 10, '#b8863c'], [168, 12, '#d8a050']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
        const cs = ['#ff5238', '#c878ff', '#b8f4ff', '#ffcc58']; g.textAlign = 'center'; g.textBaseline = 'middle';
        '誅戮絕陷'.split('').forEach((ch, i) => { const a = i / 4 * 6.2832 + Math.PI / 4; g.save(); g.rotate(a + Math.PI / 2); g.strokeStyle = cs[i]; g.lineWidth = 5; g.globalAlpha = 0.9; g.beginPath(); g.arc(0, -680, 158, 0, 7); g.stroke(); g.beginPath(); for (let k = 0; k < 9; k++) { const q = k * 4 / 9 * 6.2832; g[k ? 'lineTo' : 'moveTo'](Math.sin(q) * 150, -680 + Math.cos(q) * 150); } g.stroke(); g.fillStyle = cs[i]; g.font = '900 210px "Kaiti TC","STKaiti",serif'; g.fillText(ch, 0, -676); g.restore(); // 能量溝槽通往中央
          g.save(); g.rotate(a); g.fillStyle = cs[i]; g.globalAlpha = 0.55; g.fillRect(172, -5, 330, 10); g.restore(); });
        for (let i = 0; i < 48; i++) { g.save(); g.rotate(i / 48 * 6.2832); g.fillStyle = i % 4 ? '#8a6430' : '#e8b460'; g.beginPath(); g.moveTo(0, -960); g.lineTo(9, -900); g.lineTo(0, -888); g.lineTo(-9, -900); g.fill(); g.restore(); }
        for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * 6.2832); g.fillStyle = i % 2 ? '#d8a050' : '#ff7a50'; g.beginPath(); g.moveTo(0, -156); g.lineTo(20, -20); g.lineTo(0, 0); g.lineTo(-20, -20); g.fill(); g.restore(); } });
      put(zxGroup, gCirc, fMat(zxT), 0, 0.05, 0, ZR, 1, ZR); bat('dark', c48, 0, -5, 0, ZR + 74, 10, ZR + 74); bat('bronze', c48, 0, -11, 0, ZR + 80, 3, ZR + 80); bat('stone', cyl(1, 0.05, 13), 0, -190, 0, ZR * 1.08, 360, ZR * 1.08);
      // 劍：以劍尖為原點、劍身沿 +y；s＝全長
      const swd = (x, y, z, s, ry, rx, rz, kb, kg, wd = 1) => { const c = Math.cos(ry), q = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz), at = (k, g, u, v, sx2, sy, sz2) => { const a = u * cz - v * sz, b0 = u * sz + v * cz, b = b0 * cx, w = b0 * sx; bat(k, g, x + a * c + w * q, y + b, z - a * q + w * c, sx2, sy, sz2, ry, rx, rz); }; at(kb, zBld, 0, s * 0.4, s * 0.05 * wd, s * 0.8, s * 0.014); at(kg, box, 0, s * 0.8, s * 0.2 * wd, s * 0.028, s * 0.035); at(kg, c8, 0, s * 0.89, s * 0.013, s * 0.16, s * 0.013); at(kg, sph, 0, s * 0.98, s * 0.024, s * 0.024, s * 0.024); return at; };
      const zBld = new THREE.BufferGeometry(); { const P = [], H = [[-0.5, 0.02], [-0.38, 0.8], [0.44, 1], [0.5, 1.1]], q = [[1, 0], [0, 1], [-1, 0], [0, -1]]; for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const [a, b] = [q[k], q[(k + 1) % 4]], [y0, r0] = H[i], [y1, r1] = H[i + 1], A = [a[0] * r0, y0, a[1] * r0], B = [b[0] * r0, y0, b[1] * r0], C = [b[0] * r1, y1, b[1] * r1], D = [a[0] * r1, y1, a[1] * r1]; P.push(...A, ...D, ...C, ...A, ...C, ...B); } zBld.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); zBld.computeVertexNormals(); } TB.blade.mat.side = TB.blade2.mat.side = THREE.DoubleSide;
      // 四柄通天古劍（高 300）：插在臺緣四角，鐵鍊匯向穹頂劍輪
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + Math.PI / 4, x = Math.cos(a) * (ZR + 34), z = Math.sin(a) * (ZR + 34), s = 330, ry = -a + Math.PI / 2, lean = -0.07, at = swd(x, -26, z, s, ry, lean, 0, i === 1 ? 'blade2' : 'blade', 'bronze', [1.15, 1, 0.8, 1.5][i]);
        for (const e of [-1, 1]) at('zx' + i, box, 0, s * 0.44, s * 0.007, s * 0.66, s * 0.0305); for (let k = 0; k < 7; k++) at('zx' + i, cyl(0.02, 1, 4), 0, s * (0.16 + k * 0.09), s * 0.014, s * 0.03, s * 0.017); at('zx' + i, sph, 0, s * 0.8, s * 0.034, s * 0.034, s * 0.034); at('zx' + i, sph, 0, s * 0.98, s * 0.018, s * 0.018, s * 0.03);
        for (const e of [-1, 1]) { at('bronze', box, e * s * 0.11, s * 0.815, s * 0.03, s * 0.09, s * 0.03); at('bronze', sph, e * s * 0.11, s * 0.87, s * 0.02, s * 0.035, s * 0.02); } for (let k = 0; k < 6; k++) at('red', c16, 0, s * (0.83 + k * 0.022), s * 0.016, s * 0.009, s * 0.016);
        for (let k = 0; k < 11; k++) { const b = a + (k - 5) * 0.052, r = ZR + 20 + ihs(k + i * 9) * 26, w = 6 + ihs(k * 3 + i) * 12; bat('stone', cyl(0.3, 1, 5), Math.cos(b) * r, w * 0.6, Math.sin(b) * r, w, w * 1.7, w, k, 0.2, 0.2 - ihs(k) * 0.5); }
        // 鐵鍊
        const A = [x * 0.98, 236, z * 0.98], N = 40; for (let k = 0; k < N; k++) { const t = k / N, px = A[0] * (1 - t * 0.8), pz = A[2] * (1 - t * 0.8), py = A[1] + t * 40 - Math.sin(t * 3.1416) * 46; bat('iron', box, px, py, pz, k % 2 ? 2 : 5, k % 2 ? 5 : 2, 11, -a - Math.PI / 2, 0, 0); } }
      // 劍塚：臺緣插滿殘劍
      for (let i = 0; i < 190; i++) { const a = ihs(i * 3 + 1) * 6.2832, r = ZR + 6 + ihs(i * 5) * 62; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.09 || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.2) continue; const s = 12 + ihs(i + 7) * 26; swd(Math.cos(a) * r, -s * 0.16, Math.sin(a) * r, s, ihs(i + 2) * 6.28, (ihs(i + 4) - 0.5) * 0.8, (ihs(i + 6) - 0.5) * 0.5, i % 3 ? 'blade' : 'blade2', i % 4 ? 'bronze' : 'iron', 1.1); }
      // 臺緣劍欄與火盆
      for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.07) continue; const x = Math.cos(a) * (ZR + 1), z = Math.sin(a) * (ZR + 1); bat('bronze', box, x, 1.6, z, 2.6, 3.2, 2.6, -a); if (i % 6 === 0) { bat('dark', cyl(1, 0.5, 8), x, 6, z, 4, 6, 4); bat('bronze', c16, x, 9, z, 4.6, 1, 4.6); bat('zx0', sph, x, 11, z, 2.6, 3.6, 2.6); bat('zx3', sph, x, 10.4, z, 3.2, 1.8, 3.2); } else bat('iron', cyl(0.05, 1, 4), x, 5, z, 0.9, 5, 0.9); }
      // 東側：九階大殿、寶座與副閣
      for (let i = 0; i < 9; i++) bat('stone', box, ZR + 34 + i * 6, i * 1.7, 0, 60 - i * 2, 3.4, 150 - i * 6); pagoda(ZR + 132, 0, 128, 4, 38, 0, 14); for (const e of [-1, 1]) { pagoda(ZR + 118, e * 142, 60, 5, 24, 0, 0); bat('dark', cyl(1, 0.12, 11), ZR + 118, -90, e * 142, 66, 180, 66); bat('zx' + (e > 0 ? 0 : 3), box, ZR + 51, 38, e * 22, 0.6, 46, 9); bat('bronze', box, ZR + 51, 62, e * 22, 1.6, 2.4, 12); } bat('dark', cyl(1, 0.12, 13), ZR + 132, -110, 0, 120, 240, 120);
      { const pl = put(zxGroup, new THREE.PlaneGeometry(74, 23), new THREE.MeshBasicMaterial({ map: mkCan(512, (g, n) => { g.fillStyle = '#180a0c'; g.fillRect(0, 0, n, n); g.strokeStyle = '#d9a84e'; g.lineWidth = 20; g.strokeRect(10, 10, n - 20, n - 20); g.save(); g.scale(1, 3.2); g.fillStyle = '#ff7850'; g.font = '900 128px "Kaiti TC","STKaiti",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('誅仙臺', n / 2, n / 6.4); g.restore(); }), fog: false }), ZR + 64, 47, 0); pl.rotation.y = -Math.PI / 2; }
      // 遠方浮空劍峰
      for (let i = 0; i < 16; i++) { const a = i * 2.39996 + 0.4, d = ZR + 260 + ihs(i) * 420, w = 40 + ihs(i + 4) * 46, y = -90 + ihs(i + 8) * 170, x = Math.cos(a) * d, z = Math.sin(a) * d; bat('stone', cyl(1, 0.06, 9), x, y - w * 1.2, z, w, w * 2.4, w); swd(x, y - w * 0.2, z, w * (2.4 + ihs(i + 2) * 2), i, 0.1 * (ihs(i) - 0.5), 0.2 * (ihs(i + 1) - 0.5), 'blade2', 'bronze', 1.4); if (i % 3 === 0) pagoda(x + w * 0.5, z, w * 0.45, 3, w * 0.3, a, y); }
      // 穹頂劍輪：三十六柄劍朝外，緩緩旋轉
      for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832, r = i % 3 ? 78 : 78; swd(Math.cos(a) * (r + (i % 3 ? 62 : 96)), 0, Math.sin(a) * (r + (i % 3 ? 62 : 96)), i % 3 ? 62 : 96, -a + Math.PI / 2, -Math.PI / 2, 0, 'zxring', 'zxring', 1.5); } for (const r of [72, 58]) bat('zxring', tor, 0, 0, 0, r, r, r * 1.6, 0, Math.PI / 2);
      const zxWheel = new THREE.Group(); zxWheel.position.y = 285; zxGroup.add(zxWheel); const zxCore = [0, 1].map((i) => put(zxWheel, gCirc, new THREE.MeshBasicMaterial({ map: wdDotTexture(), color: i ? 0xffd890 : 0xff4a28, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), 0, -2 - i, 0, i ? 60 : 130, 1, i ? 60 : 130));
      for (const k in TB) { const B = TB[k]; if (!B.P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(B.N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B.U), 2)); const m = new THREE.Mesh(g, B.mat); m.frustumCulled = false; (k === 'zxring' ? zxWheel : zxGroup).add(m); B.P = B.N = B.U = null; }
      const zxMist = tjMist.clone(); zxMist.color.setHex(0x8a3a34); for (let i = 0; i < 30; i++) { const m = put(zxGroup, gCirc, zxMist, Math.cos(i * 2.4) * (ZR + 90 + ihs(i) * 480), -60 - ihs(i + 8) * 70, Math.sin(i * 2.4) * (ZR + 90 + ihs(i) * 480), 240 + ihs(i + 4) * 240, 1, 170); m.rotation.y = i; }
      const mzPortalA = mkPortal(); mzPortalA.position.set(NR - 9, 0, 0); mzPortalA.rotation.y = -Math.PI / 2; mzPortalA.visible = false; neigeGroup.add(mzPortalA); const mzPortalB = mkPortal(); mzPortalB.position.set(-ZR + 10, 0, 0); mzPortalB.rotation.y = Math.PI / 2; zxGroup.add(mzPortalB); scene.add(zxGroup);
      const shengGate = window.Shengdi3D ? window.Shengdi3D.gate() : new THREE.Group(); shengGate.position.set(ZR - 16, 0, 0); shengGate.rotation.y = -Math.PI / 2; shengGate.visible = false; zxGroup.add(shengGate); // 擊敗墨子淵後在他背後升起的金色巨門
      const shengGroup = window.Shengdi3D ? window.Shengdi3D.build(scene, SHENG) : null, worldDomGroup = window.Shengdi3D ? window.Shengdi3D.domain(scene, WORLD_DOMAIN_ARENA) : null;
      const leiyinGroup = window.Leiyin3D ? window.Leiyin3D.build(scene, LEIYIN) : null;
      const zixiaoGroup = window.Zixiao3D ? window.Zixiao3D.build(scene, ZIXIAO) : null, zixGate = window.Zixiao3D && leiyinGroup ? window.Zixiao3D.gateway() : null; if (zixGate) { zixGate.position.set(LEIYIN.R - 16, LEIYIN.y, 0); leiyinGroup.add(zixGate); }
      const taiyiGroup = window.Taiyi3D ? window.Taiyi3D.build(scene, TAIYI) : null, taiGate = window.Taiyi3D && zixiaoGroup ? window.Taiyi3D.gateway() : null; if (taiGate) { taiGate.position.set(ZIXIAO.R - 16, ZIXIAO.y, 0); zixiaoGroup.add(taiGate); }
      const hongGroup = window.Hongmeng3D && window.Hongmeng3D.build ? window.Hongmeng3D.build(scene, HONG) : null, hongRift = hongGroup && taiyiGroup ? window.Hongmeng3D.rift() : null; if (hongRift) { hongRift.position.set(HONG.riftX, TAIYI.y, 0); hongRift.visible = false; taiyiGroup.add(hongRift); }
      scene.userData.iceWorldAnim = { hongGroup, hongRift, taiyiGroup, taiGate, zixiaoGroup, zixGate, leiyinGroup, tianjiGate: tjPortalA, neigeGate: mgPortalA, zhuxianGate: mzPortalA, shengGate, shengGroup, worldDomGroup, portal: icePortalA, palaceGate: icePortalC, spin: icePortalSpin, update(dt, el, fx, fy, fz) {
        for (let i = 0; i < snN; i++) { const j = i * 3, k = 0.6 + (i % 7) * 0.13; snP[j] = wrap(snP[j] - (15 + Math.sin(el * 0.4) * 7) * k * dt, fx, 75); snP[j + 1] = wrap(snP[j + 1] - 7.5 * k * dt, fy + 22, 30); snP[j + 2] = wrap(snP[j + 2] + Math.sin(el * 0.9 + i) * 3.4 * dt, fz, 75); }
        snG.attributes.position.needsUpdate = true; this.t = el;
        if (worldDomGroup && worldDomGroup.visible) worldDomGroup.userData.tick(el);
        if (isInHong(fx, fz)) { if (hongGroup) hongGroup.userData.tick(el, dt); return; }
        if (isInTaiyi(fx, fz)) { if (taiyiGroup) taiyiGroup.userData.tick(el, dt); if (hongRift && hongRift.visible) hongRift.userData.tick(el); return; }
        if (isInZixiao(fx, fz)) { if (zixiaoGroup) zixiaoGroup.userData.tick(el, dt); if (taiGate && taiGate.visible) taiGate.userData.tick(el); return; }
        if (isInLeiyin(fx, fz)) { if (leiyinGroup) leiyinGroup.userData.tick(el, dt); if (zixGate && zixGate.visible) zixGate.userData.tick(el); return; }
        if (isInSheng(fx, fz)) { if (shengGroup) shengGroup.userData.tick(el, dt); return; }
        if (isInZhuxian(fx, fz)) { if (shengGate.visible && shengGate.userData.tick) shengGate.userData.tick(el); zxWheel.rotation.y = el * 0.09; zxCore[0].material.opacity = 0.7 + 0.2 * Math.sin(el * 1.7); return; }
        if (isInNeige(fx, fz)) { nRing.forEach((g, i) => { g.rotation.z += dt * (0.14 + i * 0.05) * (i % 2 ? -1 : 1); }); nArm.rotation.y = el * 0.08; return; }
        if (isInTianji(fx, fz)) { tjSpin2.forEach(([g, v]) => { g.rotation.z += v * dt; }); arm2.forEach((g, i) => { g.rotation.z += dt * (0.12 + i * 0.05) * (i % 2 ? -1 : 1); }); armil.rotation.y = el * 0.07; return; }
        if (isInIcePalace(fx, fz)) { pHalo.rotation.z += dt * 0.06; pSpin.forEach(([m, y, i]) => { m.position.y = y + Math.sin(el * 0.6 + i) * 0.7; m.rotation.y = el * 0.25 + i; }); return; }
        if (isInIceField(fx, fz)) { tj.position.y = 205 + Math.sin(el * 0.25) * 6; tjSpin.forEach((g, i) => { g.rotation.z += dt * (i < 3 ? 0.05 : 0.22) * (i % 2 ? -1 : 1); }); } else antarcticGroup.children[0].position.y = -5 + Math.sin(el * 0.8) * 0.35;
      }, snow };

      scene.add(volcanoCoreGroup, kalpaFireGroup);
      scene.userData.ch4ZoneGroups = { yaozuInnerGroup, rocPeakGroup, volcanoCoreGroup, kalpaFireGroup, empressPalaceGroup, taixuIllusionGroup, iceFieldGroup, antarcticGroup, icePalaceGroup, tianjiGroup, neigeGroup, zxGroup, shengGroup, worldDomGroup, leiyinGroup, zixiaoGroup, taiyiGroup, hongGroup };
      scene.userData.volcanoWorldAnim = { volcanoLavaTex, dbBeacon, cauldronFlame, cauldronRingA, cauldronRingB, kfWall, kfSkyHalo };

      scene.add(yaozuInnerGroup);
      scene.userData.yaozuSpiralAnim = { swampYaozuSpiralGroup, yaozuReturnSpiral, yiSpores, laLanterns, rpCloudRing, rpSkyHalo };

      // 核心廣場外圍城牆碰撞（配合四座角樓與連接城牆）
      boxWalls.push({ minX: -162, maxX: -154, minZ: -2598, maxZ: -2529, minY: 9.0, maxY: 42.0 });
      boxWalls.push({ minX: -162, maxX: -76, minZ: -2598, maxZ: -2590, minY: 9.0, maxY: 42.0 });
      boxWalls.push({ minX: 154, maxX: 162, minZ: -2598, maxZ: -2529, minY: 9.0, maxY: 42.0 });
      boxWalls.push({ minX: 76, maxX: 162, minZ: -2598, maxZ: -2590, minY: 9.0, maxY: 42.0 });
      boxWalls.push({ minX: -162, maxX: -154, minZ: -2381, maxZ: -2362, minY: 9.0, maxY: 42.0 });
      boxWalls.push({ minX: -162, maxX: -16.5, minZ: -2368, maxZ: -2361, minY: 9.0, maxY: 42.0 });
      boxWalls.push({ minX: 154, maxX: 162, minZ: -2381, maxZ: -2362, minY: 9.0, maxY: 42.0 });
      boxWalls.push({ minX: 16.5, maxX: 162, minZ: -2368, maxZ: -2361, minY: 9.0, maxY: 42.0 });
      scene.add(bossPlazaGroup);

      // ----------------------------------------------------------------------
      // 6. 青雲宗西側隱藏小徑 → 【青雲宗秘境・萬古劍冢】（非必打隱藏秘境 Boss：劍冢守墓靈・無名殘魂）
      // ----------------------------------------------------------------------
      const tombStoneMat = new THREE.MeshStandardMaterial({ name: 'd:block', color: 0x1e2c33, roughness: 0.86, metalness: 0.14 });
      const tombJadeMat = new THREE.MeshStandardMaterial({ name: 'd:plaster', color: 0x164a4f, emissive: 0x0a2e33, emissiveIntensity: 0.5, roughness: 0.45, metalness: 0.3 });
      const tombBladeMat = new THREE.MeshStandardMaterial({ name: 'd:metal', color: 0x9ec7cf, metalness: 0.78, roughness: 0.25 });
      const tombGlowBladeMat = new THREE.MeshStandardMaterial({ name: 'd:metal',
        color: 0x58ffd2,
        emissive: 0x18c49a,
        emissiveIntensity: 0.82,
        metalness: 0.4,
        roughness: 0.2
      });
      const tombGoldMat = new THREE.MeshStandardMaterial({ name: 'd:metal',
        color: 0xf4cf70,
        emissive: 0x6b4b12,
        emissiveIntensity: 0.45,
        metalness: 0.76,
        roughness: 0.28
      });
      const tombPathZ = SWORD_TOMB_CENTER.z; // -2035

      // (a) 入口古樸秘境石坊（位於西側兩座閣樓之間 x = -58, z = -2035，面朝東側廣場）
      const entryArch = new THREE.Group();
      entryArch.position.set(SWORD_TOMB_ENTRY_POS.x, 10.0, tombPathZ);
      [-5.2, 5.2].forEach((dz) => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 10.5, 8), tombStoneMat);
        pil.position.set(0, 5.25, dz);
        entryArch.add(pil);
        obstacles.push({ x: SWORD_TOMB_ENTRY_POS.x, z: tombPathZ + dz, r: 0.85, camH: 10.5 });
      });
      const archLint = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 12.8), tombJadeMat);
      archLint.position.set(0, 10.3, 0);
      entryArch.add(archLint);
      const archRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 14.6), qingyunRoofMat);
      archRoof.position.set(0, 11.4, 0);
      entryArch.add(archRoof);

      const stCanvas = document.createElement('canvas');
      stCanvas.width = 512;
      stCanvas.height = 144;
      const stCtx = stCanvas.getContext('2d');
      stCtx.fillStyle = '#091f24';
      stCtx.fillRect(0, 0, 512, 144);
      stCtx.strokeStyle = '#58ffd2';
      stCtx.lineWidth = 7;
      stCtx.strokeRect(8, 8, 496, 128);
      stCtx.fillStyle = '#8affdf';
      stCtx.font = 'bold 42px "Noto Serif TC", serif';
      stCtx.textAlign = 'center';
      stCtx.fillText('禁 地 小 徑 ・ 萬 古 劍 冢', 256, 62);
      stCtx.fillStyle = '#ffe58f';
      stCtx.font = 'bold 23px "Noto Sans TC", sans-serif';
      stCtx.fillText('⚔️ 青雲宗秘境入口（內有守墓劍靈・非必打隱藏 Boss）', 256, 110);
      const stPlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(10.8, 3.0),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(stCanvas), side: THREE.DoubleSide })
      );
      stPlaque.rotation.y = Math.PI / 2;
      stPlaque.position.set(1.05, 9.6, 0);
      entryArch.add(stPlaque);
      scene.add(entryArch);

      // (b) 幽深青竹斷劍小徑（x = -54 .. -166, z = -2035, 寬 12m）
      const pathFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(116, 12.5),
        new THREE.MeshStandardMaterial({ color: 0x1a2a30, roughness: 0.85, metalness: 0.08 })
      );
      pathFloor.rotation.x = -Math.PI / 2;
      pathFloor.position.set(-110, 10.06, tombPathZ);
      pathFloor.receiveShadow = true;
      scene.add(pathFloor);

      // 小徑兩側引路古劍碑、青綠靈燈與斜插斷劍
      for (let px = -66; px >= -160; px -= 13.5) {
        [-7.6, 7.6].forEach((dz, sideIdx) => {
          const lz = tombPathZ + dz;
          const swordG = new THREE.Group();
          swordG.position.set(px + (sideIdx === 0 ? -1.2 : 1.2), 10.0, lz);
          const blH = 3.2 + ((Math.abs(px) + sideIdx * 3) % 3) * 0.9;
          const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, blH, 0.08), (Math.abs(Math.round(px)) + sideIdx) % 2 === 0 ? tombGlowBladeMat : tombBladeMat);
          bl.position.y = blH * 0.5;
          const gd = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.24), tombGoldMat);
          gd.position.y = blH + 0.05;
          const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 6), tombStoneMat);
          hl.position.y = blH + 0.45;
          swordG.add(bl, gd, hl);
          swordG.rotation.z = (sideIdx === 0 ? -0.18 : 0.18);
          swordG.rotation.x = (sideIdx === 0 ? 0.14 : -0.14);
          scene.add(swordG);

          if (Math.round(Math.abs(px)) % 2 === 0) {
            const lantern = new THREE.Group();
            lantern.position.set(px + 4.0, 10.0, lz + (sideIdx === 0 ? -1.4 : 1.4));
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3.6, 6), tombStoneMat);
            post.position.y = 1.8;
            const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: 0x58ffd2 }));
            orb.position.y = 4.0;
            lantern.add(post, orb);
            animatedProps.push({ mesh: orb, type: 'floatSpin', baseY: 4.0 });
            scene.add(lantern);
          }

          const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), tombStoneMat);
          boulder.position.set(px, 11.4, tombPathZ + (sideIdx === 0 ? -11.5 : 11.5));
          boulder.scale.set(1.4, 1.35, 1.1);
          scene.add(boulder);
          obstacles.push({ x: px, z: tombPathZ + (sideIdx === 0 ? -11.5 : 11.5), r: 3.1, camH: 5.5 });
        });
      }

      // (c) 【青雲宗秘境・萬古劍冢墳場】超遼闊露天古劍墳場決戰地 (center: -248, -2035, r = 84m，開闊夜空無遮蔽！)
      const tombG = new THREE.Group();
      tombG.position.set(SWORD_TOMB_CENTER.x, 10.0, SWORD_TOMB_CENTER.z);

      const graveSoilMat = new THREE.MeshStandardMaterial({ name: 'd:soil', color: 0x192324, roughness: 0.94, metalness: 0.05 });
      const moundMat = new THREE.MeshStandardMaterial({ name: 'd:soil', color: 0x202b2a, roughness: 0.95, metalness: 0.04 });
      const weatheredStoneMat = new THREE.MeshStandardMaterial({ name: 'd:block', color: 0x4b575b, roughness: 0.9, metalness: 0.08 });
      const wispGlowMat = new THREE.MeshBasicMaterial({
        color: 0x58ffd2,
        transparent: true,
        opacity: 0.84,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const tombFloor = new THREE.Mesh(new THREE.CircleGeometry(86, 56), graveSoilMat);
      tombFloor.rotation.x = -Math.PI / 2;
      tombFloor.position.y = 0.05;
      tombFloor.receiveShadow = true;
      tombG.add(tombFloor);

      // 劍冢墳場中央萬古劍陣雙環（預留超大空曠決戰場，方便閃避大範圍劍招！）
      const tombRingOuter = new THREE.Mesh(
        new THREE.RingGeometry(28.0, 29.8, 56),
        new THREE.MeshBasicMaterial({ color: 0x4effc9, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      tombRingOuter.rotation.x = -Math.PI / 2;
      tombRingOuter.position.y = 0.11;
      tombG.add(tombRingOuter);
      animatedProps.push({ mesh: tombRingOuter, type: 'spinZ' });

      const tombRingInner = new THREE.Mesh(
        new THREE.RingGeometry(12.0, 13.4, 40),
        new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      tombRingInner.rotation.x = -Math.PI / 2;
      tombRingInner.position.y = 0.13;
      tombG.add(tombRingInner);
      animatedProps.push({ mesh: tombRingInner, type: 'spinZ' });

      // 36 座古劍墳塚＋風化墓碑＋墓前殘劍（分佈於 r = 46..78m，中央 r < 45m 寬闊暢通！）
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + (i % 2) * 0.05;
        if (Math.cos(ang) > 0.88 && Math.abs(Math.sin(ang)) < 0.28) continue; // 保留東側入口大道
        const dist = 46 + (i % 4) * 8.2;
        const gx = Math.cos(ang) * dist;
        const gz = Math.sin(ang) * dist;

        const grave = new THREE.Group();
        grave.position.set(gx, 0, gz);
        grave.rotation.y = -ang + Math.PI * 0.5;

        // 低矮土墳塚
        const mound = new THREE.Mesh(new THREE.SphereGeometry(2.4 + (i % 3) * 0.45, 9, 6), moundMat);
        mound.scale.set(1.2, 0.42, 1.45);
        mound.position.set(0, 0.22, -0.6);
        grave.add(mound);

        // 風化傾斜古墓碑
        const steleH = 2.4 + (i % 3) * 0.65;
        const stele = new THREE.Mesh(new THREE.BoxGeometry(1.15, steleH, 0.34), weatheredStoneMat);
        stele.position.set(0, steleH * 0.48, 0.85);
        stele.rotation.z = ((i % 2 === 0 ? 1 : -1) * (0.04 + (i % 3) * 0.04));
        grave.add(stele);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.46), tombStoneMat);
        cap.position.set(0, steleH + 0.05, 0.85);
        grave.add(cap);

        // 墓前斜插古劍／巨型鎮墓劍
        const isGiant = i % 4 === 0;
        const bh = isGiant ? 11.5 + (i % 3) * 2.2 : 3.4 + (i % 4) * 1.0;
        const bw = isGiant ? 0.82 : 0.28;
        const sw = new THREE.Group();
        sw.position.set((i % 2 === 0 ? 1 : -1) * 1.35, 0, 1.35);
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, isGiant ? 0.2 : 0.09),
          i % 3 === 0 ? tombGlowBladeMat : tombBladeMat
        );
        blade.position.y = bh * 0.46;
        const guard = new THREE.Mesh(new THREE.BoxGeometry(bw * 3.1, bw * 0.42, bw * 0.8), tombGoldMat);
        guard.position.y = bh * 0.9;
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(bw * 0.22, bw * 0.26, bw * 2.0, 6), tombStoneMat);
        hilt.position.y = bh * 0.9 + bw * 1.1;
        sw.add(blade, guard, hilt);
        sw.rotation.z = (i % 2 === 0 ? -0.14 : 0.14);
        grave.add(sw);

        // 飄浮於墳塚上空的幽綠鬼火
        if (i % 2 === 0) {
          const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), wispGlowMat);
          wisp.position.set(0, steleH + 1.4 + (i % 3) * 0.6, 0.2);
          grave.add(wisp);
          animatedProps.push({ mesh: wisp, type: 'floatSpin', baseY: steleH + 1.4 + (i % 3) * 0.6 });
        }

        tombG.add(grave);
        if (isGiant) {
          obstacles.push({ x: SWORD_TOMB_CENTER.x + gx, z: SWORD_TOMB_CENTER.z + gz, r: 1.9, camH: bh });
        }
      }

      // 18 棵扭曲枯樹剪影點綴墳場外圍（襯托遼闊露天夜空！）
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2 + 0.12;
        if (Math.cos(ang) > 0.86 && Math.abs(Math.sin(ang)) < 0.26) continue;
        const dist = 68 + (i % 3) * 5.5;
        const tx = Math.cos(ang) * dist;
        const tz = Math.sin(ang) * dist;
        const tree = new THREE.Group();
        tree.position.set(tx, 0, tz);
        const th = 7.5 + (i % 4) * 1.8;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.62, th, 6), charredMat);
        trunk.position.y = th * 0.5;
        trunk.rotation.z = (i % 2 === 0 ? 0.08 : -0.08);
        tree.add(trunk);
        for (let b = 0; b < 3; b++) {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 3.6 + b * 0.6, 5), charredMat);
          br.position.set((b - 1) * 0.9, th * 0.68 + b * 0.85, (b % 2 === 0 ? 0.6 : -0.6));
          br.rotation.z = b === 0 ? 0.95 : (b === 1 ? -0.88 : 0.65);
          br.rotation.x = (b % 2 === 0 ? 0.4 : -0.4);
          tree.add(br);
        }
        tombG.add(tree);
        obstacles.push({ x: SWORD_TOMB_CENTER.x + tx, z: SWORD_TOMB_CENTER.z + tz, r: 0.95, camH: th });
      }

      // 四角遠處屹立【四尊古劍石神像】(r = 66m，不擋中央戰場，抬頭可見露天夜空！)
      [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].forEach((ang) => {
        const sx = Math.cos(ang) * 66.0;
        const sz = Math.sin(ang) * 66.0;
        const stG = new THREE.Group();
        stG.position.set(sx, 0, sz);
        stG.lookAt(SWORD_TOMB_CENTER.x, 10.0, SWORD_TOMB_CENTER.z);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.0, 2.2, 8), tombStoneMat);
        ped.position.y = 1.1;
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.8, 9.5, 8), tombJadeMat);
        torso.position.y = 6.8;
        const shoulders = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.2, 2.6), tombStoneMat);
        shoulders.position.y = 10.8;
        const head = new THREE.Mesh(new THREE.OctahedronGeometry(1.55, 1), tombStoneMat);
        head.position.y = 13.4;
        const crown = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.2, 6), tombGoldMat);
        crown.position.y = 15.6;
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), new THREE.MeshBasicMaterial({ color: 0x58ffd2 }));
        eyeL.position.set(-0.5, 13.5, 1.28);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.5;
        const stSword = new THREE.Mesh(new THREE.BoxGeometry(0.68, 12.2, 0.22), tombGlowBladeMat);
        stSword.position.set(0, 6.2, 2.2);
        const stGuard = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.7), tombGoldMat);
        stGuard.position.set(0, 10.5, 2.2);
        const stHalo = new THREE.Mesh(
          new THREE.TorusGeometry(3.4, 0.16, 6, 24),
          new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        stHalo.position.set(0, 12.2, -1.6);
        stG.add(ped, torso, shoulders, head, crown, eyeL, eyeR, stSword, stGuard, stHalo);
        tombG.add(stG);
        obstacles.push({ x: SWORD_TOMB_CENTER.x + sx, z: SWORD_TOMB_CENTER.z + sz, r: 3.6, camH: 16.5 });
      });

      // 外圍低矮古墳圍岩（r = 85m，不遮擋整片露天夜空！）
      for (let i = 0; i < 32; i++) {
        const ang = (i / 32) * Math.PI * 2;
        if (Math.cos(ang) > 0.92 && Math.abs(Math.sin(ang)) < 0.22) continue;
        const cx = Math.cos(ang) * 85.5;
        const cz = Math.sin(ang) * 85.5;
        const rkH = 6.5 + (i % 4) * 3.2;
        const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8 + (i % 3) * 1.4, 0), tombStoneMat);
        rk.position.set(cx, rkH * 0.36, cz);
        rk.scale.set(1.35, rkH / 7.5, 1.2);
        tombG.add(rk);
      }

      const tombLight = new THREE.PointLight(0x4effc9, 2.1, 115);
      tombLight.position.set(0, 26, 0);
      tombG.add(tombLight);
      fireLights.push({ light: tombLight, base: 2.1, phase: 1.4 });
      scene.add(tombG);
    }
    buildUnderwaterAndQingyunOuterSect();

    // ------------------------------------------------------------------------
    // 7. 後山深處的神秘古老禁制碑（伏筆不劇透）
    // ------------------------------------------------------------------------
    function buildSealedGate() {
      const g = new THREE.Group();
      g.position.set(SEAL_GATE_POS.x, getHeightAt(SEAL_GATE_POS.x, SEAL_GATE_POS.z), SEAL_GATE_POS.z);

      [-4.8, 4.8].forEach((mx, idx) => {
        const monolith = new THREE.Mesh(new THREE.BoxGeometry(2.1, 11.2, 2.1), stoneMat);
        monolith.position.set(mx, 5.6, 0);
        monolith.rotation.z = idx === 0 ? 0.05 : -0.05;
        g.add(monolith);
      });

      const veil = new THREE.Mesh(
        new THREE.PlaneGeometry(8.2, 9.6),
        new THREE.MeshBasicMaterial({ color: 0xf4c259, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
      );
      veil.position.y = 5.0;
      g.add(veil);
      animatedProps.push({ mesh: veil, type: 'pulse', baseOpacity: 0.2 });

      const sigil = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.09, 8, 32), goldAccentMat);
      sigil.position.y = 5.2;
      g.add(sigil);
      animatedProps.push({ mesh: sigil, type: 'spinZ' });

      scene.add(g);
      obstacles.push({ x: SEAL_GATE_POS.x, z: SEAL_GATE_POS.z, r: 5.0 });
    }
    buildSealedGate();

    // ------------------------------------------------------------------------
    // 8. 蒼松、枯木、墨竹叢與遠方仙俠險峰群山
    // ------------------------------------------------------------------------
    const pineLeafMat = new THREE.MeshStandardMaterial({ name: 'd:leaf', color: 0x20312a, roughness: 0.88 });
    const trunkMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x2b2019, roughness: 0.95 });
    const bambooMat = new THREE.MeshStandardMaterial({ name: 'd:wood', color: 0x2d4a36, roughness: 0.65 });

    function buildTree(x, z, withered = false) {
      const g = new THREE.Group();
      g.position.set(x, getHeightAt(x, z), z);
      const h = 4.5 + Math.random() * 3.8;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.4, h, 6), trunkMat);
      trunk.position.y = h / 2;
      trunk.rotation.z = (Math.random() - 0.5) * 0.14;
      g.add(trunk);

      if (!withered) {
        for (let i = 0; i < 3; i++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3 - i * 0.42, 2.2, 6), pineLeafMat);
          cone.position.y = h * 0.62 + i * 1.35;
          g.add(cone);
        }
      } else {
        for (let i = 0; i < (THREE.Quaternion ? 9 : 0); i++) { // 枯枝：主枝向外上揚，末端再分岔
          const a = i * 2.4, t = 0.42 + i * 0.065, L = 2.5 - i * 0.16, up = 0.55 + (i % 3) * 0.2, dir = new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.1 - i * 0.006, L, 6), charredMat); b.position.set(0, h * t, 0).addScaledVector(dir, L / 2); b.quaternion.copy(q); g.add(b);
          const d2 = new THREE.Vector3(Math.cos(a + 0.9), up + 0.5, Math.sin(a + 0.9)).normalize(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.045, L * 0.6, 5), charredMat); c.position.set(0, h * t, 0).addScaledVector(dir, L * 0.6).addScaledVector(d2, L * 0.3); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d2); g.add(c);
        }
      }
      scene.add(g);
      obstacles.push({ x, z, r: 0.85 });
    }

    function buildBambooCluster(x, z) {
      const g = new THREE.Group();
      g.position.set(x, getHeightAt(x, z), z);
      for (let i = 0; i < 5; i++) {
        const bh = 6 + Math.random() * 4.5;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, bh, 6), bambooMat);
        stalk.position.set((Math.random() - 0.5) * 2.2, bh / 2, (Math.random() - 0.5) * 2.2);
        stalk.rotation.z = (Math.random() - 0.5) * 0.12;
        g.add(stalk);
        for (let k = 0; k < 3; k++) { const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 + k * 0.12, 0), pineLeafMat); lf.position.set(stalk.position.x + (Math.random() - 0.5) * 0.9, bh * (0.98 - k * 0.17), stalk.position.z + (Math.random() - 0.5) * 0.9); lf.scale.y = 0.8; g.add(lf); }
      }
      scene.add(g);
      obstacles.push({ x, z, r: 1.25, camH: 8.0 });
    }

    const treeCoords = [
      [-14, 96, true], [14, 95, false], [-44, 88, false], [45, 86, false],
      [-52, 62, false], [52, 60, true], [-48, 34, false], [49, 32, false],
      [-44, 8, false], [45, 6, true], [-38, -16, false], [38, -18, false],
      [-32, -40, false], [32, -40, false], [-50, -68, false], [50, -68, false],
      [-52, -98, false], [52, -98, false], [-15, 42, true], [14, 44, true],
      [-62, 42, false], [64, 40, false], [-66, 12, false], [66, 10, false],
      [-60, -24, false], [60, -24, false], [-54, -56, false], [54, -56, false],
      [-28, 92, false], [29, 90, true], [-10, 72, true], [12, 74, false]
    ];
    treeCoords.forEach(([tx, tz, w]) => buildTree(tx, tz, w));

    [[-12, 86], [13, 86], [-28, 32], [29, 30], [-25, -28], [26, -28], [-28, -56], [28, -56]].forEach(([bx, bz]) =>
      buildBambooCluster(bx, bz)
    );

    // 壯闊環山仙俠絕壁（環繞整座仙俠世界最外圍 z: -2780 .. +210，徹底避開青雲核心四象 Boss 廣場與三座大殿！）
    const cliffMat = new THREE.MeshStandardMaterial({ name: 'd:rock', color: 0x1b202b, roughness: 0.96 });
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const mx = Math.cos(a) * (310 + (i % 3) * 18);
      const mz = -1310 + Math.sin(a) * (1560 + (i % 3) * 18);
      // 避開西側血狼秘徑與血狼神洞府、青雲西側萬古劍冢墳場、東側綠門陣道台、整個青雲核心廣場，以及北側西漠無盡沙海大陸 (mz < -2640)！
      if (mx < -105 && mz <= -300 && mz >= -460) continue;
      if (mx < -40 && mz <= -1920 && mz >= -2160) continue;
      if (mx > 40 && mz <= -1040 && mz >= -1210) continue;
      if (mz < -2640) continue;
      if (Math.abs(mx) < 310 && mz < -1230 && mz > -2820) continue;
      // 徹底避開新手村正後方隱蔽山縫與金神分身黃金神殿核心（絕不讓遠山擋在神殿裡面！）
      if (mz > 115 && Math.abs(mx) < 210) continue;
      const mh = 56 + (i % 5) * 18;
      const mr = 22 + (i % 4) * 7;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), cliffMat);
      peak.position.set(mx, mh * 0.46 - 4, mz);
      peak.rotation.y = Math.random() * Math.PI;
      scene.add(peak);
    }

    // ------------------------------------------------------------------------
    // 9. 全谷飄散餘燼與金塵粒子
    // ------------------------------------------------------------------------
    const particleCount = 260;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const px = (Math.random() - 0.5) * 210;
      const pz = (Math.random() - 0.5) * 210;
      const py = getHeightAt(px, pz) + 0.8 + Math.random() * 14;
      pPositions[i * 3] = px;
      pPositions[i * 3 + 1] = py;
      pPositions[i * 3 + 2] = pz;
      const isEmber = Math.random() < 0.58;
      pColors[i * 3] = isEmber ? 1.0 : 0.96;
      pColors[i * 3 + 1] = isEmber ? 0.48 : 0.84;
      pColors[i * 3 + 2] = isEmber ? 0.16 : 0.44;
      embers.push({ idx: i, speed: 0.45 + Math.random() * 0.9, drift: Math.random() * Math.PI * 2 });
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const emberPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ map: wdDotTexture(),  size: 0.32, vertexColors: true, transparent: true, opacity: 0.78, depthWrite: false })
    );
    scene.add(emberPoints);

    // 9b. 全大地圖分區靈氣微塵（單一 Points 繪製，零效能負擔：亂葬崗鬼火、黑風山赤塵、市集金粉、地宮紫霧、青雲煙雨螢火！）
    const zoneMoteCount = 220;
    const zmGeo = new THREE.BufferGeometry();
    const zmPos = new Float32Array(zoneMoteCount * 3);
    const zmCol = new Float32Array(zoneMoteCount * 3);
    const zoneSpecs = [
      { zMin: -245, zMax: -155, spreadX: 60, r: 0.42, g: 0.96, b: 0.56 }, // 亂葬崗幽綠靈塵
      { zMin: -410, zMax: -252, spreadX: 52, r: 1.0, g: 0.34, b: 0.38 }, // 黑風山血焰飛塵
      { zMin: -584, zMax: -472, spreadX: 62, r: 1.0, g: 0.82, b: 0.42 }, // 邊境市集暖燈金塵
      { zMin: -810, zMax: -632, spreadX: 46, r: 0.72, g: 0.42, b: 1.0 }, // 地下黑市紫翠毒霧塵
      { zMin: -1010, zMax: -870, spreadX: 46, r: 1.0, g: 0.88, b: 0.58 }, // 青雲古鐘峰金霞微塵
      { zMin: -1245, zMax: -1075, spreadX: 78, r: 0.46, g: 0.96, b: 0.92 } // 青雲水鄉煙雨青螢
    ];
    for (let i = 0; i < zoneMoteCount; i++) {
      const sp = zoneSpecs[i % zoneSpecs.length];
      const mx = (Math.random() - 0.5) * sp.spreadX * 2;
      const mz = sp.zMin + Math.random() * (sp.zMax - sp.zMin);
      const my = getHeightAt(mx, mz) + 1.2 + Math.random() * 12;
      zmPos[i * 3] = mx;
      zmPos[i * 3 + 1] = my;
      zmPos[i * 3 + 2] = mz;
      zmCol[i * 3] = sp.r;
      zmCol[i * 3 + 1] = sp.g;
      zmCol[i * 3 + 2] = sp.b;
    }
    zmGeo.setAttribute('position', new THREE.BufferAttribute(zmPos, 3));
    zmGeo.setAttribute('color', new THREE.BufferAttribute(zmCol, 3));
    const zoneMotes = new THREE.Points(
      zmGeo,
      new THREE.PointsMaterial({ map: wdDotTexture(), 
        size: 0.38,
        vertexColors: true,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    scene.add(zoneMotes);

    // ------------------------------------------------------------------------
    // 效能核心優化：(1) 動態光源池化（把 28+ 盞 PointLight 收斂為 4 盞近身動態光源，GPU 幀率提升 5 倍！）
    //              (2) 空間距離剔除（自動隱藏 185m 以外的遠方區域建築與道具，大幅減少 Draw Calls！）
    // ------------------------------------------------------------------------
    scene.updateMatrixWorld(true);
    const fireLightMap = new Map();
    fireLights.forEach((f) => fireLightMap.set(f.light, f));

    const lightAnchors = [];
    const lightsToRemove = [];
    scene.traverse((obj) => {
      if (obj.isPointLight) {
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        const meta = fireLightMap.get(obj);
        lightAnchors.push({
          x: wp.x,
          y: wp.y,
          z: wp.z,
          colorHex: obj.color.getHex(),
          base: meta ? meta.base : obj.intensity,
          distance: obj.distance || 40,
          phase: meta ? meta.phase : Math.random() * 6.28,
          ownerGroup: obj.parent && obj.parent !== scene ? obj.parent : null
        });
        lightsToRemove.push(obj);
      }
    });
    lightsToRemove.forEach((pl) => {
      if (pl.parent) pl.parent.remove(pl);
    });
    fireLights.length = 0;

    // 固定 3 盞可複用動態火光點光源（降低片元著色器光影開銷，全圖穩跑 60FPS！）
    const pooledLights = [];
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(0xffaa44, 0, 44);
      scene.add(pl);
      pooledLights.push(pl);
    }

    // 收集所有可依 Z 軸距離自動剔除的靜態場景物件（排除天空、月亮、地形、主光與動態破口物件）
    const excludedFromCull = new Set([
      wdSky,
      hemiLight,
      skyMesh,
      moon,
      moonHalo,
      ground,
      emberPoints,
      zoneMotes,
      dirLight,
      dirLight.target,
      scene.userData.marketFloorIntactGroup,
      scene.userData.marketFloorBrokenGroup,
      scene.userData.ugCeilingIntactGroup,
      scene.userData.ugCeilingBrokenGroup
    ]);
    pooledLights.forEach((l) => excludedFromCull.add(l));

    const ch4Set = new Set();
    if (scene.userData.ch4ZoneGroups) {
      Object.values(scene.userData.ch4ZoneGroups).forEach((g) => { if (g) ch4Set.add(g); });
    }
    const cullables = [];
    if (Array.isArray(scene.userData.extraCullables)) {
      scene.userData.extraCullables.forEach((ec) => {
        if (ec && ec.obj) {
          ec.parentRef = ec.obj.parent || scene;
          ec.inScene = true;
          cullables.push(ec);
        }
      });
    }
    const tmpBox = new THREE.Box3();
    scene.children.forEach((child) => {
      if (excludedFromCull.has(child) || ch4Set.has(child) || child.isLight) return;
      tmpBox.setFromObject(child);
      if (!tmpBox.isEmpty()) {
        const cx = (tmpBox.min.x + tmpBox.max.x) * 0.5;
        const halfX = (tmpBox.max.x - tmpBox.min.x) * 0.5;
        const cz = (tmpBox.min.z + tmpBox.max.z) * 0.5;
        const halfZ = (tmpBox.max.z - tmpBox.min.z) * 0.5;
        cullables.push({ obj: child, parentRef: scene, inScene: true, x: cx, halfX, z: cz, halfZ });
      }
    });

    // 預先快取每個 animatedProps 的世界 Z 座標，遠處道具直接跳過每幀動畫
    animatedProps.forEach((p) => {
      const wp = new THREE.Vector3();
      p.mesh.getWorldPosition(wp);
      p.worldZ = wp.z;
    });
    let cullTimer = 99;

    // 全地圖材質細節＋分區氛圍＋地面植被（遠處群組此時都還在場景裡，一次走訪完）
    wdApplyMaterials(scene);
    if (scene.userData.ch4ZoneGroups) Object.values(scene.userData.ch4ZoneGroups).forEach((g) => { if (g) wdApplyMaterials(g); });
    if (Array.isArray(scene.userData.extraCullables)) scene.userData.extraCullables.forEach((ec) => { if (ec && ec.obj) wdApplyMaterials(ec.obj); });
    // 陰影：不透明的實體全部投影與受影；大片天花板、地坪不投影，室內才不會整間變黑
    if (THREE.DataTexture) { const seen = new Set(), mark = (root) => root && root.traverse((o) => {
      if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.userData.wd || seen.has(o)) return; seen.add(o); const k = o.material.userData.wd; if (k === 'water' || k === 'inlay' || o.material.type === 'MeshBasicMaterial') return; o.receiveShadow = true; if (o.isInstancedMesh) return;
      tmpBox.setFromObject(o); const w = tmpBox.max.x - tmpBox.min.x, d = tmpBox.max.z - tmpBox.min.z, h = tmpBox.max.y - tmpBox.min.y, big = Math.max(w, d), mn = Math.min(w, d); o.castShadow = h > 0.35 && !(mn > 13 && h < mn * 0.6) && !(big > 46) && h < 60; });
      mark(scene); if (scene.userData.ch4ZoneGroups) Object.values(scene.userData.ch4ZoneGroups).forEach(mark); (scene.userData.extraCullables || []).forEach((e) => mark(e && e.obj)); }
    const gArr = groundGeo.attributes.position.array, gdx = 720 / 96, gdz = 2760 / 280;
    const wdGroundY = (x, z) => { // 與畫面上的粗網格地形同高，草才不會浮空
      const u = (x + 455) / gdx, v = (z + 2560) / gdz; if (u < 0 || u >= 96 || v < 0 || v >= 280 || (z < -1300 && z > -2700)) return getHeightAt(x, z);
      const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, H = (p, q) => gArr[(q * 97 + p) * 3 + 1], h00 = H(i, j), h10 = H(i + 1, j), h01 = H(i, j + 1), h11 = H(i + 1, j + 1);
      return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
    };
    // 貼地的石板、木棧道、地坪：草不可穿出
    const wdSlabs = []; let nearO = [], nearB = [], nearW = 0;
    if (wdSky) scene.traverse((o) => {
      if (!o.isMesh || o.userData.noSlab || !o.material || !o.geometry || !/^d:(pave|floor|wood|block|plaster)$/.test(o.material.name || '')) return;
      tmpBox.setFromObject(o); const a = tmpBox.min, b = tmpBox.max; if (b.x - a.x < 1 || b.z - a.z < 1 || b.x - a.x > 400) return;
      const gy = getHeightAt((a.x + b.x) / 2, (a.z + b.z) / 2); if (a.y < gy + 0.9 && b.y > gy - 0.3) wdSlabs.push({ minX: a.x, maxX: b.x, minZ: a.z, maxZ: b.z });
    });
    const wdBlocked = (x, z, mood) => {
      const ax = Math.abs(x);
      if (mood === 'tianji' || mood === 'zhuxian' || mood === 'sheng' || mood === 'leiyin' || mood === 'leidark' || mood === 'zixiao' || mood === 'zxdark' || mood === 'taiyi' || mood.startsWith('ty') || mood.startsWith('hm')) return true;
      if (mood === 'village') { if (ax < (z > 102 ? 0 : 4.4) || (z < -20 && z > -142 && ax < 47) || Math.hypot(x - PLAZA_CENTER.x, z - PLAZA_CENTER.z) < 14 || Math.hypot(x, z - 98) < 4) return true; }
      else if (mood === 'wolf') { if (z > -352 && Math.abs(x - getMountainTrailCenterX(z)) < 5 || z <= -412 && ax < 7 || Math.hypot(x, z + 380) < 20 || (x < -24 && z < -350 && z > -410)) return true; }
      else if (mood === 'market') { if (ax < 62) return true; }
      else if (mood === 'cave') { if (ax < 7 && z < -600) return true; }
      else if (mood === 'mist') { if (z < -1300 || (z > -968 && Math.abs(x - getBellTrailCenterX(z)) < 5) || Math.hypot(x, z + 990) < 13 || (z < -1010 && ax < 9) || Math.hypot(x - 118, z + 1122) < 50) return true; }
      else if (mood === 'sea') { if (ax < 11 || ax > 84) return true; }
      else if (mood === 'tomb') { if (Math.hypot(x + 248, z + 2035) > 82) return true; }
      else if (mood === 'desert') { if (z > -2760 || (ax < 382 && z < -3605 && z > -4275)) return true; }
      else if (mood === 'frost') { if (z > -7050 || Math.hypot(x, z + 7265) < 30) return true; }
      else if (mood === 'arctic') { if (z < -8150 || Math.hypot(x - ICE_PALACE_GATE.x, z - ICE_PALACE_GATE.z) < 18 || Math.hypot(x - MAMMOTH_KING_CENTER.x, z - MAMMOTH_KING_CENTER.z) < 116 || Math.hypot(x - ICE_ENTRY_POS.x, z - ICE_ENTRY_POS.z) < 16) return true; }
      else if (mood === 'swamp') { if (ax < 7 || (x > 408 && x < 432 && z > -8640) || Math.hypot(x, z + 8220) < 58 || Math.hypot(x - 420, z + 8720) < 104 || (ax > 185 && x < 278) || x > 562) return true; }
      else if (mood === 'lava') { if (Math.hypot(x - 1280, z + 8720) > 134 || Math.hypot(x - 1280, z + 8720) < 60) return true; }
      for (let i = 0; i < nearO.length; i++) { const o = nearO[i], dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz < o.r * o.r) return true; }
      for (let i = 0; i < nearB.length; i++) { const b = nearB[i]; if (x > b.minX - 0.3 && x < b.maxX + 0.3 && z > b.minZ - 0.3 && z < b.maxZ + 0.3) return true; }
      return false;
    };
    wdBlocked.litter = (x, z, mood) => {
      if (mood === 'sect' ? z < -2330 || Math.abs(x) > 74 : mood === 'mist' ? z < -1290 : mood === 'market' ? Math.abs(x) > 64 : mood === 'sheng' ? (x < SHENG.x + SHENG.gateX ? Math.hypot(x - SHENG.x, z - SHENG.z) > SHENG.R0 - 2 : Math.hypot(x - SHENG.x - SHENG.top.x, z - SHENG.z) > SHENG.top.R - 4) : mood.startsWith('lei') ? Math.hypot(x - LEIYIN.x, z - LEIYIN.z) > LEIYIN.R - 4 : mood[0] === 'z' && mood !== 'zhuxian' ? Math.hypot(x - ZIXIAO.x, z - ZIXIAO.z) > ZIXIAO.R - 4 : mood === 'taiyi' || mood === 'tysaint' ? Math.hypot(x - TAIYI.x, z - TAIYI.z) > TAIYI.R - 4 : mood === 'tianji' ? Math.abs(z - TIANJI.z) > 38 && Math.hypot(x - TIANJI.arenaX, z - TIANJI.z) > TIANJI.arenaR - 4 : mood === 'peak' ? Math.hypot(x - ROC_PEAK_CENTER.x, z - ROC_PEAK_CENTER.z) > 124 : mood === 'lava' ? Math.hypot(x - 1280, z + 8720) > 132 : mood === 'gold' ? Math.hypot(x, z - 345) > 110 : false) return true;
      for (let i = 0; i < nearO.length; i++) { const o = nearO[i], dx = o.x - x, dz = o.z - z; if (dx * dx + dz * dz < o.r * o.r) return true; }
      for (let i = 0; i < nearW; i++) { const b = nearB[i]; if (x > b.minX - 0.3 && x < b.maxX + 0.3 && z > b.minZ - 0.3 && z < b.maxZ + 0.3) return true; }
      return false;
    };
    wdBlocked.near = (x, z, R) => {
      const hit = (b) => b.maxX > x - R && b.minX < x + R && b.maxZ > z - R && b.minZ < z + R;
      nearO = obstacles.filter((o) => Math.abs(o.x - x) < R + o.r && Math.abs(o.z - z) < R + o.r); nearB = boxWalls.filter(hit); nearW = nearB.length; nearB = nearB.concat(wdSlabs.filter(hit));
    };
    const wdPlants = wdCreatePlants(scene, wdGroundY, wdBlocked);
    const wdMoodCol = {}; let wdFirst = true, villageAfter = null, villageDawn = false;
    const wdTint = (k) => ['fog', 'top', 'mid', 'glow', 'sky', 'gnd', 'sun'].forEach((c) => { if (wdMoodCol[k][c].setHex) wdMoodCol[k][c].setHex(WD_MOODS[k][c]); });
    for (const k in WD_MOODS) { wdMoodCol[k] = {}; ['fog', 'top', 'mid', 'glow', 'sky', 'gnd', 'sun'].forEach((c) => { wdMoodCol[k][c] = new THREE.Color(WD_MOODS[k][c]); }); }
    function wdUpdate(dt, elapsed, fx, fz) {
      const name = wdMoodAt(fx, fz), m = WD_MOODS[name], c = wdMoodCol[name], k = wdFirst ? 1 : Math.min(1, dt * 1.6); wdFirst = false;
      _wdU.uWDTime.value = elapsed; _wdU.uHQ.value = window.RenderFX && window.RenderFX.level < 2 ? 0 : 1; _wdU.uWet.value += ((WD_WET[name] || 0) - _wdU.uWet.value) * k;
      scene.fog.color.lerp(c.fog, k); hemiLight.color.lerp(c.sky, k); hemiLight.groundColor.lerp(c.gnd, k); dirLight.color.lerp(c.sun, k);
      hemiLight.intensity += (m.si - hemiLight.intensity) * k; dirLight.intensity += (m.li - dirLight.intensity) * k; _wdMoss.value += (m.moss - _wdMoss.value) * k;
      const u = wdSky.userData.u; u.uFog.value.copy(scene.fog.color); u.uTop.value.lerp(c.top, k); u.uMid.value.lerp(c.mid, k); u.uGlow.value.lerp(c.glow, k);
      _wdU.uSkT.value.copy(u.uMid.value).lerp(u.uTop.value, 0.35); _wdU.uSkG.value.copy(u.uGlow.value); _wdU.uSkF.value.copy(scene.fog.color);
      [['uMtn', 'mtn'], ['uCloud', 'cloud'], ['uStar', 'star'], ['uAur', 'aur'], ['uDay', 'day']].forEach(([a, b]) => { u[a].value += ((m[b] || 0) - u[a].value) * k; });
      if (wdPlants) wdPlants(fx, fz, name);
    }

    function setRearWallBroken(broken) {
      const g = scene.userData.grandHallGroup;
      if (g && g.userData.rearBreakableGroup) {
        g.userData.rearBreakableGroup.visible = !broken;
        g.userData.rearBreachRubble.visible = !!broken;
      }
      for (let i = 0; i < boxWalls.length; i++) {
        if (boxWalls[i].tag === 'rear_breach') {
          boxWalls[i].active = !broken;
        }
      }
    }

    function setMarketFloorBroken(broken) {
      if (scene.userData.marketFloorIntactGroup) {
        scene.userData.marketFloorIntactGroup.visible = !broken;
      }
      if (scene.userData.marketFloorBrokenGroup) {
        scene.userData.marketFloorBrokenGroup.visible = !!broken;
      }
      for (let i = 0; i < boxWalls.length; i++) {
        if (boxWalls[i].tag === 'market_floor_breach') {
          boxWalls[i].active = !broken;
        }
      }
    }

    function setUgCeilingBroken(broken) {
      if (scene.userData.ugCeilingIntactGroup) {
        scene.userData.ugCeilingIntactGroup.visible = !broken;
      }
      if (scene.userData.ugCeilingBrokenGroup) {
        scene.userData.ugCeilingBrokenGroup.visible = !!broken;
      }
      for (let i = 0; i < boxWalls.length; i++) {
        if (boxWalls[i].tag === 'ug_ceiling_breach') {
          boxWalls[i].active = !broken;
        }
      }
    }

    function setInnerGateOpened(opened) {
      if (scene.userData.innerGateClosedGroup) {
        scene.userData.innerGateClosedGroup.visible = !opened;
      }
      if (scene.userData.innerGateOpenGroup) {
        scene.userData.innerGateOpenGroup.visible = !!opened;
      }
      for (let i = 0; i < boxWalls.length; i++) {
        if (boxWalls[i].tag === 'inner_gate_door') {
          boxWalls[i].active = !opened;
        }
      }
    }

    function setFirstElderCeilingState(mode = 'intact') {
      if (scene.userData.feCeilingIntact) scene.userData.feCeilingIntact.visible = (mode === 'intact');
      if (scene.userData.feCeilingBroken) scene.userData.feCeilingBroken.visible = (mode !== 'intact');
      if (scene.userData.feRepairSeal) scene.userData.feRepairSeal.visible = (mode === 'repairing');
    }

    function setSectMasterCeilingState(mode = 'intact') {
      if (scene.userData.smCeilingIntact) scene.userData.smCeilingIntact.visible = (mode === 'intact');
      if (scene.userData.smCeilingBroken) scene.userData.smCeilingBroken.visible = (mode !== 'intact');
      if (scene.userData.smRepairSeal) scene.userData.smRepairSeal.visible = (mode === 'repairing');
    }

    function setSectMasterBackGateOpened(opened) {
      if (scene.userData.smBackGateIntactGroup) scene.userData.smBackGateIntactGroup.visible = !opened;
      if (scene.userData.smBackGateBrokenGroup) scene.userData.smBackGateBrokenGroup.visible = !!opened;
      if (scene.userData.smBackGateVeil) scene.userData.smBackGateVeil.visible = !opened;
      for (let i = 0; i < boxWalls.length; i++) {
        if (boxWalls[i].tag === 'sect_master_back_gate') {
          boxWalls[i].active = !opened;
        }
      }
    }

    function setRuinsNorthWallBroken(broken) {
      if (scene.userData.ruinsWallIntactGroup) scene.userData.ruinsWallIntactGroup.visible = !broken;
      if (scene.userData.ruinsWallBrokenGroup) scene.userData.ruinsWallBrokenGroup.visible = !!broken;
      for (let i = 0; i < boxWalls.length; i++) {
        if (boxWalls[i].tag === 'ruins_north_wall') {
          boxWalls[i].active = !broken;
        }
      }
    }

    function setGreenGateAwakened(awakened) {
      if (scene.userData.greenGatePortalVeil) {
        scene.userData.greenGatePortalVeil.visible = !!awakened;
      }
      if (scene.userData.arrayArenaGroup) {
        scene.userData.arrayArenaGroup.visible = !!awakened;
      }
      for (let i = 0; i < boxWalls.length; i++) {
        if (boxWalls[i].tag === 'green_gate_seal') {
          boxWalls[i].active = !awakened;
        }
      }
    }

    // ------------------------------------------------------------------------
    // 碰撞解析（圓柱障礙 + 牆壁盒形碰撞，後牆被打穿後即可直通新地圖！）
    // ------------------------------------------------------------------------
    function resolveCollision(posObj, radius = 0.65) {
      posObj.x = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, posObj.x));
      posObj.z = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, posObj.z));

      // 圓柱障礙物（先做 Z 軸快速剔除，加速 5 倍！）
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        const minDist = o.r + radius;
        const dz = posObj.z - o.z;
        if (dz > minDist || dz < -minDist) continue;
        const dx = posObj.x - o.x;
        if (dx > minDist || dx < -minDist) continue;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const push = minDist - d;
          posObj.x += (dx / d) * push;
          posObj.z += (dz / d) * push;
        }
      }

      // 牆壁盒形碰撞 (AABB vs Circle)
      for (let i = 0; i < boxWalls.length; i++) {
        const b = boxWalls[i];
        if (b.active === false) continue;
        const closestX = Math.max(b.minX, Math.min(posObj.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(posObj.z, b.maxZ));
        const dx = posObj.x - closestX;
        const dz = posObj.z - closestZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < radius * radius) {
          if (dSq > 0.00001) {
            const d = Math.sqrt(dSq);
            const push = radius - d;
            posObj.x += (dx / d) * push;
            posObj.z += (dz / d) * push;
          } else {
            // 中心在盒內時推往最近邊
            const dl = Math.abs(posObj.x - b.minX);
            const dr = Math.abs(b.maxX - posObj.x);
            const dt = Math.abs(posObj.z - b.minZ);
            const db = Math.abs(b.maxZ - posObj.z);
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) posObj.x = b.minX - radius;
            else if (m === dr) posObj.x = b.maxX + radius;
            else if (m === dt) posObj.z = b.minZ - radius;
            else posObj.z = b.maxZ + radius;
          }
        }
      }

      // 六大領域空間圓形邊界碰撞（火獄 / 劍獄 / 森林 / 沙漠之海 / 冰封世界 / 萬火，絕不掉出領域！）
      if (posObj.z <= -9000) {
        const arenas = [FIRE_PRISON_ARENA, SWORD_PRISON_ARENA, FOREST_DOMAIN_ARENA, DESERT_SEA_ARENA, FROST_WORLD_ARENA, MYRIAD_FIRE_ARENA, GOLD_DREAM_ARENA, NIGHTMARE_VILLAGE_ARENA, KALPA_FIRE_ARENA, TAIXU_ILLUSION_ARENA, ANTARCTIC_ARENA, WORLD_DOMAIN_ARENA];
        for (let i = 0; i < arenas.length; i++) {
          const ar = arenas[i];
          if (Math.abs(posObj.x - ar.x) <= 95 && Math.abs(posObj.z - ar.z) <= 95) {
            const cdx = posObj.x - ar.x;
            const cdz = posObj.z - ar.z;
            const d = Math.hypot(cdx, cdz);
            const maxR = (ar.radius - 3.0) - radius;
            if (d > maxR && d > 0.001) {
              posObj.x = ar.x + (cdx / d) * maxR;
              posObj.z = ar.z + (cdz / d) * maxR;
            }
            break;
          }
        }
      }

      if (isInHong(posObj.x, posObj.z)) { const dx = posObj.x - HONG.x, dz = posObj.z - HONG.z, d = Math.hypot(dx, dz), m = HONG.R - 0.6; if (d > m) { posObj.x = HONG.x + dx / d * m; posObj.z = HONG.z + dz / d * m; } }
      if (isInTaiyi(posObj.x, posObj.z)) { const dx = posObj.x - TAIYI.x, dz = posObj.z - TAIYI.z, d = Math.hypot(dx, dz), m = TAIYI.R - 3 - radius; if (d > m) { posObj.x = TAIYI.x + dx / d * m; posObj.z = TAIYI.z + dz / d * m; } }
      if (isInZixiao(posObj.x, posObj.z)) { const dx = posObj.x - ZIXIAO.x, dz = posObj.z - ZIXIAO.z, d = Math.hypot(dx, dz), m = ZIXIAO.R - 3 - radius; if (d > m) { posObj.x = ZIXIAO.x + dx / d * m; posObj.z = ZIXIAO.z + dz / d * m; } }
      if (isInLeiyin(posObj.x, posObj.z)) { const dx = posObj.x - LEIYIN.x, dz = posObj.z - LEIYIN.z, d = Math.hypot(dx, dz), m = LEIYIN.R - 3 - radius; if (d > m) { posObj.x = LEIYIN.x + dx / d * m; posObj.z = LEIYIN.z + dz / d * m; } }
      else if (isInSheng(posObj.x, posObj.z)) clampSheng(posObj, radius);
      else if (isInZhuxian(posObj.x, posObj.z)) { const T = TIANJI, dx = posObj.x - T.zxX, dz = posObj.z - T.z, d = Math.hypot(dx, dz), m = T.zxR - 4 - radius; if (d > m) { posObj.x = T.zxX + dx / d * m; posObj.z = T.z + dz / d * m; } }
      else if (isInNeige(posObj.x, posObj.z)) { const T = TIANJI, dx = posObj.x - T.inX, dz = posObj.z - T.z, d = Math.hypot(dx, dz), m = T.inR - 4 - radius; if (d > m) { posObj.x = T.inX + dx / d * m; posObj.z = T.z + dz / d * m; } }
      else if (isInTianji(posObj.x, posObj.z)) { // 可走範圍＝入口廣場 ∪ 長街 ∪ 演武場
        const T = TIANJI, zz = posObj.z - T.z, inside = (cx, R) => Math.hypot(posObj.x - cx, zz) <= R - radius;
        if (!inside(T.gateX, 60) && !inside(T.arenaX, T.arenaR - 4) && !(posObj.x > T.gateX && posObj.x < T.arenaX && Math.abs(zz) <= 40 - radius)) {
          const c = [[T.gateX, 60], [T.arenaX, T.arenaR - 4]].map(([cx, R]) => { const dx = posObj.x - cx, d = Math.hypot(dx, zz) || 1, k = (R - radius) / d; return [cx + dx * k, T.z + zz * k]; }); c.push([Math.max(T.gateX, Math.min(T.arenaX, posObj.x)), T.z + Math.max(-40 + radius, Math.min(40 - radius, zz))]);
          c.sort((a, b) => Math.hypot(a[0] - posObj.x, a[1] - posObj.z) - Math.hypot(b[0] - posObj.x, b[1] - posObj.z)); posObj.x = c[0][0]; posObj.z = c[0][1];
        }
      }
      if (isInIcePalace(posObj.x, posObj.z)) {
        const px = posObj.x - ICE_PALACE.x, pz = posObj.z - ICE_PALACE.z, pd = Math.hypot(px, pz), pm = ICE_PALACE.radius - 4 - radius;
        if (pd > pm) { posObj.x = ICE_PALACE.x + px / pd * pm; posObj.z = ICE_PALACE.z + pz / pd * pm; }
      }
      if (isInIceField(posObj.x, posObj.z)) {
        posObj.x = Math.max(ICE_FIELD.x - ICE_FIELD.halfX + radius, Math.min(ICE_FIELD.x + ICE_FIELD.halfX - radius, posObj.x));
        posObj.z = Math.max(ICE_FIELD.z - ICE_FIELD.halfZ + radius, Math.min(ICE_FIELD.z + ICE_FIELD.halfZ - radius, posObj.z));
      }
      // 【萬妖女皇・九尾天狐 800×800 妖皇聖殿】方形巨型戰場邊界約束！
      if (isInEmpressPalace(posObj.x, posObj.z)) {
        const eh = EMPRESS_PALACE_CENTER.half - 10 - radius;
        posObj.x = Math.max(EMPRESS_PALACE_CENTER.x - eh, Math.min(EMPRESS_PALACE_CENTER.x + eh, posObj.x));
        posObj.z = Math.max(EMPRESS_PALACE_CENTER.z - eh, Math.min(EMPRESS_PALACE_CENTER.z + eh, posObj.z));
      }

      // 【地心火山・入口黑曜橋與 1億血炎魔戰場】邊界約束（絕不掉進岩漿海！）
      if (posObj.x >= 960 && posObj.x < 1560 && posObj.z <= -8500 && posObj.z >= -8940) {
        if (posObj.x < 1154) {
          posObj.x = Math.max(992, posObj.x);
          posObj.z = Math.max(-8752, Math.min(-8688, posObj.z));
        } else {
          const vdx = posObj.x - VOLCANO_CORE_CENTER.x;
          const vdz = posObj.z - VOLCANO_CORE_CENTER.z;
          const vd = Math.hypot(vdx, vdz);
          const inWestBridgeMouth = (posObj.x < 1168 && Math.abs(posObj.z - VOLCANO_CORE_CENTER.z) <= 32);
          const maxR = 134.0 - radius;
          if (!inWestBridgeMouth && vd > maxR && vd > 0.001) {
            posObj.x = VOLCANO_CORE_CENTER.x + (vdx / vd) * maxR;
            posObj.z = VOLCANO_CORE_CENTER.z + (vdz / vd) * maxR;
          }
        }
      }

      // 【懸空山巔・金翅大鵬王戰場】圓形雲巔邊界約束（東緣開放通往地心火山直線下落斷崖！）
      if (posObj.x >= 595 && posObj.x < 945 && posObj.z <= -8560 && posObj.z >= -8880) {
        const onDropBridge = (posObj.x > 844 && Math.abs(posObj.z - ROC_PEAK_CENTER.z) <= 13.0);
        if (onDropBridge) {
          posObj.x = Math.min(894, posObj.x);
          posObj.z = Math.max(ROC_PEAK_CENTER.z - 12.0, Math.min(ROC_PEAK_CENTER.z + 12.0, posObj.z));
        } else {
          const rdx = posObj.x - ROC_PEAK_CENTER.x;
          const rdz = posObj.z - ROC_PEAK_CENTER.z;
          const rd = Math.hypot(rdx, rdz);
          const maxR = 124.0 - radius;
          if (rd > maxR && rd > 0.001) {
            posObj.x = ROC_PEAK_CENTER.x + (rdx / rd) * maxR;
            posObj.z = ROC_PEAK_CENTER.z + (rdz / rd) * maxR;
          }
        }
      }

      // 【妖族內部・參天古木妖林 ＆ 枯血古祭壇】邊界約束（嚴格限定 x < 595，絕不把懸空山巔 x=740 的玩家拉回樹林！）
      if (posObj.x >= 260 && posObj.x < 595 && posObj.z <= -8120 && posObj.z >= -8860) {
        posObj.x = Math.max(292, Math.min(548, posObj.x));
        posObj.z = Math.max(-8820, Math.min(-8155, posObj.z));
      }

      // 新手村後方【曲折隱蔽山縫密徑】與【妖族護族機關・黃金神殿核心】邊界碰撞（順著 S 彎平順導引，絕不掉出戰場！）
      if (posObj.z > 104 && posObj.z < 228) {
        const ct = Math.max(0, Math.min(1, (posObj.z - 102) / 118));
        const cx = Math.sin(ct * Math.PI) * 11.0;
        posObj.x = Math.max(cx - 2.4, Math.min(cx + 2.4, posObj.x));
      } else if (posObj.z >= 228) {
        const gdx = posObj.x - GOLD_GOD_ARENA_CENTER.x;
        const gdz = posObj.z - GOLD_GOD_ARENA_CENTER.z;
        const gd = Math.hypot(gdx, gdz);
        const inNorthGate = posObj.z < 246 && Math.abs(posObj.x) <= 10.5;
        const maxR = 114.0 - radius;
        if (!inNorthGate && gd > maxR && gd > 0.001) {
          posObj.x = GOLD_GOD_ARENA_CENTER.x + (gdx / gd) * maxR;
          posObj.z = GOLD_GOD_ARENA_CENTER.z + (gdz / gd) * maxR;
        }
      }

      // 無主之城黑市鬥獸場環形看台碰撞（南北兩側拱門 x: -13.5..+13.5 敞開直通擂台下與北門！）
      if (Math.abs(posObj.x - COLOSSEUM_CENTER.x) <= 84 && Math.abs(posObj.z - COLOSSEUM_CENTER.z) <= 84) {
        const cdx = posObj.x - COLOSSEUM_CENTER.x;
        const cdz = posObj.z - COLOSSEUM_CENTER.z;
        const inArch = Math.abs(cdz) > 32 && Math.abs(cdx) < 13.5;
        if (!inArch) {
          const dist = Math.hypot(cdx, cdz);
          const innerR = COLOSSEUM_PIT_RADIUS - radius;
          const outerR = 78.5 + radius;
          if (dist > innerR && dist < outerR && dist > 0.001) {
            const midR = (innerR + outerR) * 0.5;
            const targetR = dist < midR ? innerR : outerR;
            posObj.x = COLOSSEUM_CENTER.x + (cdx / dist) * targetR;
            posObj.z = COLOSSEUM_CENTER.z + (cdz / dist) * targetR;
          }
        }
      }

      // 血狼神洞府圓形岩壁實體碰撞（除正東寬闊洞口外，防止穿出洞壁！）
      if (posObj.x <= -166 && Math.abs(posObj.z - WOLF_GOD_CAVE_CENTER.z) <= 58) {
        const cdx = posObj.x - WOLF_GOD_CAVE_CENTER.x;
        const cdz = posObj.z - WOLF_GOD_CAVE_CENTER.z;
        const inEastMouth = cdx > 36 && Math.abs(cdz) < 11.5;
        if (!inEastMouth) {
          const dist = Math.hypot(cdx, cdz);
          const maxR = 50.0 - radius;
          if (dist > maxR && dist > 0.001) {
            posObj.x = WOLF_GOD_CAVE_CENTER.x + (cdx / dist) * maxR;
            posObj.z = WOLF_GOD_CAVE_CENTER.z + (cdz / dist) * maxR;
          }
        }
      }

      // 萬古劍冢露天墳場圓形圍界碰撞（r = 82m，除正東入口通道外防止走出邊界！）
      if (posObj.x <= -164 && Math.abs(posObj.z - SWORD_TOMB_CENTER.z) <= 92) {
        const cdx = posObj.x - SWORD_TOMB_CENTER.x;
        const cdz = posObj.z - SWORD_TOMB_CENTER.z;
        const inEastMouth = cdx > 66 && Math.abs(cdz) < 13.0;
        if (!inEastMouth) {
          const dist = Math.hypot(cdx, cdz);
          const maxR = 82.0 - radius;
          if (dist > maxR && dist > 0.001) {
            posObj.x = SWORD_TOMB_CENTER.x + (cdx / dist) * maxR;
            posObj.z = SWORD_TOMB_CENTER.z + (cdz / dist) * maxR;
          }
        }
      }
    }

    // ------------------------------------------------------------------------
    // 3D 攝影機防穿牆／防穿頂／防遮擋彈簧臂求解器 (Spring-Arm Raycast)
    // ------------------------------------------------------------------------
    function raycastAABBFraction(ox, oy, oz, dx, dy, dz, minX, maxX, minY, maxY, minZ, maxZ) {
      let tmin = 0.0;
      let tmax = 1.0;
      if (Math.abs(dx) < 1e-6) {
        if (ox < minX || ox > maxX) return null;
      } else {
        let t1 = (minX - ox) / dx;
        let t2 = (maxX - ox) / dx;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
      }
      if (Math.abs(dy) < 1e-6) {
        if (oy < minY || oy > maxY) return null;
      } else {
        let t1 = (minY - oy) / dy;
        let t2 = (maxY - oy) / dy;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
      }
      if (Math.abs(dz) < 1e-6) {
        if (oz < minZ || oz > maxZ) return null;
      } else {
        let t1 = (minZ - oz) / dz;
        let t2 = (maxZ - oz) / dz;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
      }
      return tmin > 0.015 ? tmin : null;
    }

    function raycastCylinderFraction(ox, oy, oz, dx, dy, dz, cx, cz, r, minY, maxY) {
      const fx = ox - cx;
      const fz = oz - cz;
      const a = dx * dx + dz * dz;
      if (a < 1e-6) return null;
      const b = 2 * (fx * dx + fz * dz);
      const c = fx * fx + fz * fz - r * r;
      if (c <= 0) return null; // 起點已在圓柱內時忽略，避免鏡頭鎖死
      const disc = b * b - 4 * a * c;
      if (disc < 0) return null;
      const t = (-b - Math.sqrt(disc)) / (2 * a);
      if (t <= 0.015 || t > 1.0) return null;
      const hy = oy + dy * t;
      if (hy < minY || hy > maxY) return null;
      return t;
    }

    function resolveCameraPosition(target, desiredPos, focusPos) {
      const ox = target.x, oy = target.y, oz = target.z;
      const dx = desiredPos.x - ox;
      const dy = desiredPos.y - oy;
      const dz = desiredPos.z - oz;
      const rayLen = Math.hypot(dx, dy, dz);
      if (rayLen < 0.05) {
        return { x: desiredPos.x, y: desiredPos.y, z: desiredPos.z, occluded: false, groundLift: 0 };
      }

      const minT = Math.min(1.0, 2.0 / rayLen);
      const marginT = Math.min(0.4, 0.5 / rayLen);
      const pad = 0.28;
      let bestT = 1.0;
      let occluded = false;

      const rayMinX = Math.min(ox, desiredPos.x) - 1.2;
      const rayMaxX = Math.max(ox, desiredPos.x) + 1.2;
      const rayMinZ = Math.min(oz, desiredPos.z) - 1.2;
      const rayMaxZ = Math.max(oz, desiredPos.z) + 1.2;

      // 1. 射線檢測所有實體牆壁與建築 (boxWalls)
      for (let i = 0; i < boxWalls.length; i++) {
        const b = boxWalls[i];
        if (b.active === false) continue;
        if (b.maxX + pad < rayMinX || b.minX - pad > rayMaxX || b.maxZ + pad < rayMinZ || b.minZ - pad > rayMaxZ) continue;
        const bMinY = b.minY !== undefined ? b.minY : -40;
        const bMaxY = b.maxY !== undefined ? b.maxY : 120;
        const t = raycastAABBFraction(ox, oy, oz, dx, dy, dz, b.minX - pad, b.maxX + pad, bMinY - pad, bMaxY + pad, b.minZ - pad, b.maxZ + pad);
        if (t !== null && t < bestT) {
          bestT = Math.max(minT, t - marginT);
          occluded = true;
        }
      }

      // 2. 射線檢測屋頂／門楣／地宮頂蓋 (camBoxes)
      for (let i = 0; i < camBoxes.length; i++) {
        const b = camBoxes[i];
        if (b.maxX + pad < rayMinX || b.minX - pad > rayMaxX || b.maxZ + pad < rayMinZ || b.minZ - pad > rayMaxZ) continue;
        const t = raycastAABBFraction(ox, oy, oz, dx, dy, dz, b.minX - pad, b.maxX + pad, b.minY - pad, b.maxY + pad, b.minZ - pad, b.maxZ + pad);
        if (t !== null && t < bestT) {
          bestT = Math.max(minT, t - marginT);
          occluded = true;
        }
      }

      // 3. 射線檢測大型立體柱體／房屋／巨晶／峭壁巨岩 (r >= 1.35)
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (o.r < 1.35) continue;
        const cr = o.r + 0.18;
        if (o.x + cr < rayMinX || o.x - cr > rayMaxX || o.z + cr < rayMinZ || o.z - cr > rayMaxZ) continue;
        const camH = o.camH !== undefined ? o.camH : Math.max(5.0, o.r * 3.0);
        if (camH < 2.8) continue; // 低矮墳塚不強制拉近鏡頭
        const baseY = getHeightAt(o.x, o.z) - 1.0;
        const t = raycastCylinderFraction(ox, oy, oz, dx, dy, dz, o.x, o.z, cr, baseY, baseY + camH + 1.0);
        if (t !== null && t < bestT) {
          bestT = Math.max(minT, t - marginT);
          occluded = true;
        }
      }

      // 4. 室內／地宮／血狼神洞府穹頂／水下空間約束（沿視線拉近，絕不穿牆或穿出穹頂遮擋內部！）
      const fx = focusPos ? focusPos.x : ox;
      const fy = focusPos ? focusPos.y : oy - 1.85;
      const fz = focusPos ? focusPos.z : oz;

      if (isInsideGrandHall(fx, fz, -0.4)) {
        const hallCeilY = HALL_BOUNDS.floorY + HALL_BOUNDS.wallH - 1.5;
        if (oy < hallCeilY && oy + dy * bestT > hallCeilY && dy > 0.01) {
          const ct = (hallCeilY - oy) / dy;
          if (ct < bestT) { bestT = Math.max(minT, ct); occluded = true; }
        }
      }

      if (fz <= -614 && fz >= -824 && fy < 3.5) {
        const ugCeilY = 2.4;
        if (oy < ugCeilY && oy + dy * bestT > ugCeilY && dy > 0.01) {
          const ct = (ugCeilY - oy) / dy;
          if (ct < bestT) { bestT = Math.max(minT, ct); occluded = true; }
        }
      }

      // 血狼神洞府穹頂內外防穿模（半徑 56m 橢球罩，正東口開放）
      const focusCaveDist = Math.hypot(fx - WOLF_GOD_CAVE_CENTER.x, fz - WOLF_GOD_CAVE_CENTER.z);
      if (focusCaveDist <= 54.0) {
        const steps = 12;
        for (let s = 1; s <= steps; s++) {
          const st = (s / steps) * bestT;
          const sx = ox + dx * st;
          const sy = oy + dy * st;
          const sz = oz + dz * st;
          const cdx = sx - WOLF_GOD_CAVE_CENTER.x;
          const cdz = sz - WOLF_GOD_CAVE_CENTER.z;
          const inEastMouth = cdx > 36 && Math.abs(cdz) < 11.0;
          const r = Math.hypot(cdx, cdz);
          const domeLimitY = 21.2 + Math.sqrt(Math.max(16, 55.0 * 55.0 - Math.min(54.8 * 54.8, r * r))) * 0.72 - 1.6;
          if ((!inEastMouth && r > 50.8) || (!inEastMouth && sy > domeLimitY)) {
            bestT = Math.max(minT, ((s - 1) / steps) * bestT);
            occluded = true;
            break;
          }
        }
      }

      if (isInUnderwaterWorld(fx, fz)) {
        const uwCeilY = 2.6;
        if (oy < uwCeilY && oy + dy * bestT > uwCeilY && dy > 0.01) {
          const ct = (uwCeilY - oy) / dy;
          if (ct < bestT) { bestT = Math.max(minT, ct); occluded = true; }
        }
      }

      // 5. 地形視線抽樣防山坡／崖壁遮擋（10 段抽樣）
      const terrainSteps = 10;
      for (let s = 1; s < terrainSteps; s++) {
        const st = (s / terrainSteps) * bestT;
        const sx = ox + dx * st;
        const sy = oy + dy * st;
        const sz = oz + dz * st;
        const gy = getHeightAt(sx, sz);
        if (gy > oy + 0.65 && gy + 0.55 > sy) {
          bestT = Math.max(minT, Math.max(0.05, st - 0.06));
          occluded = true;
          break;
        }
      }

      let outX = ox + dx * bestT;
      let outY = oy + dy * bestT;
      let outZ = oz + dz * bestT;

      // 6. 最終地面淨空防穿地（同時回傳抬升量供仰視天空順滑補償）
      const minGroundY = getHeightAt(outX, outZ) + 1.05;
      let groundLift = 0;
      if (outY < minGroundY) {
        groundLift = minGroundY - outY;
        outY = minGroundY;
      }

      // 室內最終高度安全保險
      if (isInsideGrandHall(fx, fz, -0.4)) {
        outY = Math.min(HALL_BOUNDS.floorY + HALL_BOUNDS.wallH - 1.4, outY);
      } else if (fz <= -614 && fz >= -824 && fy < 3.5) {
        outY = Math.min(2.4, outY);
      } else if (isInUnderwaterWorld(fx, fz)) {
        outY = Math.min(2.6, outY);
      }

      return { x: outX, y: outY, z: outZ, occluded, groundLift };
    }

    function refreshVisibility(focusPos) {
      cullTimer = 99;
      if (focusPos) update(0.016, 0, focusPos);
    }

    // 青雲古鐘物理鐘擺晃動與篆紋發光狀態（可被玩家揮劍或按鈕敲響，供後續大劇情使用！）
    const bellSwing = { amp: 0, phase: 0, dirX: 0, dirZ: -1, glow: 0 };
    function triggerBellStrike(dirX = 0, dirZ = -1) {
      const len = Math.hypot(dirX, dirZ) || 1;
      bellSwing.dirX = dirX / len;
      bellSwing.dirZ = dirZ / len;
      bellSwing.amp = 0.34;
      bellSwing.phase = 0;
      bellSwing.glow = 1.0;
    }

    function update(dt, elapsed, focusPos = null) {
      const fx = focusPos ? focusPos.x : 0;
      const fy = focusPos ? focusPos.y : 2;
      const fz = focusPos ? focusPos.z : 50;

      // 天空穹頂與月亮平滑跟隨玩家 X / Z 座標，確保進入沙漠之海 (+440) 等偏東／偏西領域時天空球絕不切進戰場！
      skyMesh.position.x = fx;
      skyMesh.position.z = fz;
      moon.position.x = fx - 76;
      moon.position.z = fz - 220;
      moonHalo.position.x = fx - 76;
      moonHalo.position.z = fz - 220;
      if (wdSky) wdUpdate(dt, elapsed, fx, fz);

      // 進入太古沙海盆地（250m 沙蟲王戰場）或【懸空山巔・金翅大鵬王戰場】時大幅拉遠能見度並放大天空穹頂！
      const inIce = isInIceField(fx, fz) || isInAntarctic(fx, fz) || isInIcePalace(fx, fz), inSg = isInSheng(fx, fz) || isInLeiyin(fx, fz) || isInZixiao(fx, fz) || isInTaiyi(fx, fz) || isInHong(fx, fz), inTj = isInTianji(fx, fz) || inSg;
      const inSandwormBasin = (fz < -5150 && fz > -7200 && !inIce && !inTj);
      const inRocPeak = (fx >= 595 && fx < 945 && fz <= -8560 && fz >= -8880);
      const inVolcanoCore = (fx >= 960 && fx < 1560 && fz <= -8500 && fz >= -8940);
      const inEmpressPalace = isInEmpressPalace(fx, fz);
      const inKalpaFire = (Math.abs(fx - KALPA_FIRE_ARENA.x) < 120 && Math.abs(fz - KALPA_FIRE_ARENA.z) < 120);
      const inTaixuDomain = (Math.abs(fx - TAIXU_ILLUSION_ARENA.x) < 140 && Math.abs(fz - TAIXU_ILLUSION_ARENA.z) < 140);
      skyMesh.scale.setScalar(inEmpressPalace || inIce || inTj ? 3.8 : ((inRocPeak || inVolcanoCore || inKalpaFire || inTaixuDomain) ? 2.85 : (inSandwormBasin ? 2.45 : 1.0)));
      skyMesh.position.y = inRocPeak ? 65 : (inVolcanoCore ? -40 : (inEmpressPalace ? 12 : 0));
      if (scene.fog) {
        const targetDensity = isInHong(fx, fz) ? 0.00024 : inSg ? 0.00042 : inTj ? 0.00062 : inIce ? 0.00105 : inEmpressPalace ? 0.0003 : ((inRocPeak || inVolcanoCore || inKalpaFire || inTaixuDomain) ? 0.0005 : ((fz < -6360 && fz > -7100) ? 0.0018 : (inSandwormBasin ? 0.00072 : 0.0074)));
        scene.fog.density += (targetDensity - scene.fog.density) * Math.min(1, dt * 3.0);
      }
      const iwa = scene.userData.iceWorldAnim;
      if (iwa) {
        if (iwa.portal.visible && (inEmpressPalace || inIce || inTj)) iwa.spin.forEach((o, i) => { o.rotation.z += dt * (i % 2 ? -0.5 : 0.35); });
        iwa.snow.visible = inIce || (inTj && !inSg); if (villageAfter && villageAfter.visible) villageAfter.userData.tick(elapsed); if (inIce || inTj) iwa.update(dt, elapsed, fx, fy, fz);
      }
      const ewa = scene.userData.empressWorldAnim;
      if (ewa) {
        if (inVolcanoCore && ewa.epArchRing) ewa.epArchRing.rotation.x += dt * 1.4;
        if (inEmpressPalace) {
          if (ewa.epCloudTex) { ewa.epCloudTex.offset.x += dt * 0.006; ewa.epCloudTex.offset.y += dt * 0.003; }
          if (ewa.epSkyHaloA) ewa.epSkyHaloA.rotation.z += dt * 0.14;
          if (ewa.epSkyHaloB) ewa.epSkyHaloB.rotation.z -= dt * 0.22;
        }
        if (inTaixuDomain) {
          if (ewa.txCosmos) ewa.txCosmos.rotation.y += dt * 0.03;
          if (ewa.txWall) ewa.txWall.rotation.y += dt * 0.25;
          if (ewa.txSkyHalo) ewa.txSkyHalo.rotation.z -= dt * 0.42;
        }
      }
      const vwa = scene.userData.volcanoWorldAnim;
      if (vwa && (inVolcanoCore || inKalpaFire || inRocPeak)) {
        if (vwa.volcanoLavaTex && vwa.volcanoLavaTex.offset) { vwa.volcanoLavaTex.offset.y -= dt * 0.14; vwa.volcanoLavaTex.offset.x += dt * 0.06; }
        if (vwa.dbBeacon) vwa.dbBeacon.rotation.z += dt * 2.2;
        if (vwa.cauldronFlame) {
          vwa.cauldronFlame.rotation.y += dt * 4.5;
          vwa.cauldronFlame.scale.set(1 + Math.sin(elapsed * 12) * 0.12, 0.9 + Math.cos(elapsed * 15) * 0.2, 1 + Math.sin(elapsed * 12) * 0.12);
        }
        if (vwa.cauldronRingA) vwa.cauldronRingA.rotation.z += dt * 1.4;
        if (vwa.cauldronRingB) vwa.cauldronRingB.rotation.z -= dt * 1.8;
        if (inKalpaFire && vwa.kfWall) { vwa.kfWall.rotation.y += dt * 0.22; if (vwa.kfSkyHalo) vwa.kfSkyHalo.rotation.z -= dt * 0.45; }
      }
      if (scene.userData.ruinsSinkSwirl && fz < -5800 && fz > -6600) {
        scene.userData.ruinsSinkSwirl.rotation.z += dt * 1.4;
      }

      // 身處【西漠無盡沙海／無主之城】時驅動漫天飄散風沙（離開即停、零開銷）
      if (fz < -2680 && fz > -6650 && scene.userData.desertSandGeo) {
        const dpAttr = scene.userData.desertSandGeo.attributes.position;
        if (dpAttr && dpAttr.array) {
          const arr = dpAttr.array;
          for (let i = 0; i < 240; i++) {
            arr[i * 3] += (10.5 + (i % 4) * 2.5) * dt;
            if (arr[i * 3] > 370) arr[i * 3] = -370;
          }
          dpAttr.needsUpdate = true;
        }
      }

      // 身處【無主之城鬥獸場】附近時，驅動看台上 126 名觀眾分波起立吶喊看戲！
      const cBands = scene.userData.colosseumCheerBands;
      if (cBands && Math.abs(fz - COLOSSEUM_CENTER.z) < 165 && Math.abs(fx - COLOSSEUM_CENTER.x) < 165) {
        for (let i = 0; i < cBands.length; i++) {
          cBands[i].position.y = Math.abs(Math.sin(elapsed * 5.2 + i * 2.09)) * 0.48;
        }
      }

      // 身處【萬火領域】時，緩慢旋轉焦炎法陣與漫天火星！
      const mfa = scene.userData.myriadFireAnim;
      if (mfa && Math.abs(fz - MYRIAD_FIRE_ARENA.z) < 120 && Math.abs(fx - MYRIAD_FIRE_ARENA.x) < 120) {
        mfa.mfFloor.rotation.z -= dt * 0.22;
        mfa.mfWall.rotation.y += dt * 0.32;
        mfa.mfSkyHalo.rotation.z += dt * 0.45;
        if (mfa.mfEmbers) mfa.mfEmbers.rotation.y += dt * 0.55;
      }

      // 身處【領域・掏金人的夢想】時，旋轉黃金迷魂法陣與漫天金塵！
      const gda = scene.userData.goldDreamAnim;
      if (gda && Math.abs(fz - GOLD_DREAM_ARENA.z) < 120 && Math.abs(fx - GOLD_DREAM_ARENA.x) < 120) {
        gda.gdFloor.rotation.z += dt * 0.26;
        gda.gdWall.rotation.y -= dt * 0.35;
        gda.gdSkyHalo.rotation.z -= dt * 0.52;
        if (gda.gdSparks) gda.gdSparks.rotation.y += dt * 0.65;
      }

      // 身處【夢魘領域・十歲屠村之夜】時，驅動燃燒村屋烈焰、血月脈動與飄散餘燼！
      const nma = scene.userData.nightmareArenaAnim;
      if (nma && Math.abs(fz - NIGHTMARE_VILLAGE_ARENA.z) < 120 && Math.abs(fx - NIGHTMARE_VILLAGE_ARENA.x) < 120) {
        nma.nmWall.rotation.y += dt * 0.18;
        if (nma.nmAsh) nma.nmAsh.rotation.y -= dt * 0.42;
        if (nma.nmFlames) {
          for (let i = 0; i < nma.nmFlames.length; i++) {
            const fl = nma.nmFlames[i];
            const sc = 0.85 + Math.sin(elapsed * 9.5 + fl.phase) * 0.22;
            fl.flOuter.scale.set(1, sc, 1);
            fl.flCore.scale.set(1, 0.8 + Math.cos(elapsed * 11 + fl.phase) * 0.24, 1);
          }
        }
      }

      // 身處新手村後方【隱密小路】或【妖族護族機關・黃金神殿核心】時，轉動巨型機關齒輪與引路金光！
      const gsa = scene.userData.goldSanctumAnim;
      if (gsa && fz > 70) {
        if (gsa.gateGear) gsa.gateGear.rotation.z += dt * 0.55;
        if (gsa.sanctumSkyRing) gsa.sanctumSkyRing.rotation.z -= dt * 0.22;
        if (gsa.sanctumGears) {
          for (let i = 0; i < gsa.sanctumGears.length; i++) {
            gsa.sanctumGears[i].grp.rotation.z += dt * gsa.sanctumGears[i].spd;
          }
        }
        if (gsa.goldPathHintGroup && gsa.goldPathHintGroup.visible && gsa.hintOrbs) {
          for (let i = 0; i < gsa.hintOrbs.length; i++) {
            const ho = gsa.hintOrbs[i];
            ho.mesh.position.y = ho.baseY + Math.sin(elapsed * 3.2 + ho.phase) * 0.35;
            ho.mesh.rotation.y += dt * 2.4;
          }
        }
      }

      // 驅動沼澤毒蛟地板【妖族螺旋入口】與【妖族內部】返回螺旋旋轉！
      const ysa = scene.userData.yaozuSpiralAnim;
      if (ysa && fz < -7900 && fz > -8850) {
        for (const sp of [ysa.swampYaozuSpiralGroup, ysa.yaozuReturnSpiral]) {
          if (sp && sp.visible && sp.userData) {
            sp.userData.disc.rotation.z -= dt * 1.45;
            sp.userData.outerRing.rotation.z += dt * 0.95;
            sp.userData.innerVortex.rotation.y -= dt * 2.2;
          }
        }
        if (ysa.yiSpores && fx > 240) ysa.yiSpores.position.y = Math.sin(elapsed * 1.1) * 0.85;
        if (ysa.rpCloudRing && fx > 560) {
          ysa.rpCloudRing.rotation.y += dt * 0.08;
          if (ysa.rpSkyHalo) ysa.rpSkyHalo.rotation.z -= dt * 0.25;
        }
        if (ysa.laLanterns && fx > 240) {
          for (let i = 0; i < ysa.laLanterns.length; i++) {
            const l = ysa.laLanterns[i];
            l.mesh.position.y = l.baseY + Math.sin(elapsed * 2.4 + l.phase) * 0.65;
            l.mesh.rotation.y += dt * 1.2;
          }
        }
      }

      // 身處【迷霧毒瘴沼澤】時，驅動冒泡毒潭、低空飄移迷霧雲層、毒瘴孢子與龍骨星陣！
      const msa = scene.userData.mistySwampAnim;
      if (msa && fz < -7520 && fz > -8550) {
        msa.swampBossRing.rotation.z += dt * 0.18;
        if (msa.swampBubbles) {
          for (let i = 0; i < msa.swampBubbles.length; i++) {
            const b = msa.swampBubbles[i];
            const cy = (elapsed * 1.4 + b.phase) % 2.4;
            b.mesh.position.y = b.baseY + cy * 1.1;
            b.mesh.scale.setScalar(0.35 + Math.sin((cy / 2.4) * Math.PI) * 0.95);
          }
        }
        if (msa.swampFogBanks) {
          for (let i = 0; i < msa.swampFogBanks.length; i++) {
            const fb = msa.swampFogBanks[i];
            fb.mesh.position.x += fb.speed * dt;
            if (fb.mesh.position.x > 165) fb.mesh.position.x = -165;
            if (fb.mesh.position.x < -165) fb.mesh.position.x = 165;
          }
        }
        const spAttr = msa.swMoteGeo.attributes.position;
        if (spAttr && spAttr.array) {
          const arr = spAttr.array;
          for (let i = 0; i < msa.swMoteCnt; i++) {
            let ny = arr[i * 3 + 1] + (1.4 + (i % 4) * 0.45) * dt;
            if (ny > 34.0) ny = 6.8;
            arr[i * 3 + 1] = ny;
          }
          spAttr.needsUpdate = true;
        }
      }

      // 身處【冰封世界領域】時，驅動冰晶冰壁旋轉與暴雪旋風微塵！
      const fwa = scene.userData.frostWorldAnim;
      if (fwa && Math.abs(fz - FROST_WORLD_ARENA.z) < 120 && Math.abs(fx - FROST_WORLD_ARENA.x) < 120) {
        fwa.fwFloor.rotation.z += dt * 0.16;
        fwa.fwWall.rotation.y -= dt * 0.42;
        if (fwa.fwWallTex) fwa.fwWallTex.offset.x = (fwa.fwWallTex.offset.x - dt * 0.28) % 1;
        fwa.fwSkyHalo.rotation.z -= dt * 0.36;
        if (fwa.fwInnerHalo) fwa.fwInnerHalo.rotation.z += dt * 0.58;
        if (fwa.fwMotes) fwa.fwMotes.rotation.y -= dt * 0.65;
      }

      // 身處【寒霜冰原戰場】時，浮動太一寒霜晶碑與漫天飛雪！
      const fca = scene.userData.frostCanyonAnim;
      if (fca && fz < -6950 && fz > -7620) {
        fca.taiyiRing.rotation.z += dt * 0.22;
        fca.taiyiInnerRing.rotation.z -= dt * 0.38;
        for (let i = 0; i < fca.frostObelisks.length; i++) {
          const ob = fca.frostObelisks[i];
          ob.mesh.position.y = ob.baseY + Math.sin(elapsed * 2.1 + ob.phase) * 1.4;
          ob.mesh.rotation.y += dt * 0.9;
        }
        const spAttr = fca.fcSnowGeo.attributes.position;
        if (spAttr && spAttr.array) {
          const arr = spAttr.array;
          for (let i = 0; i < fca.fcSnowCnt; i++) {
            let ny = arr[i * 3 + 1] - (5.5 + (i % 5) * 1.2) * dt;
            if (ny < 6.4) ny = 50.0;
            arr[i * 3 + 1] = ny;
          }
          spAttr.needsUpdate = true;
        }
      }

      // 身處【沙漠之海領域】時，緩慢旋轉翻湧流沙海、滾動沙暴巨壁與漫天金沙微塵！
      const dsa = scene.userData.desertSeaAnim;
      if (dsa && Math.abs(fz - DESERT_SEA_ARENA.z) < 120 && Math.abs(fx - DESERT_SEA_ARENA.x) < 120) {
        dsa.dsFloor.rotation.z -= dt * 0.22;
        dsa.dsWall.rotation.y += dt * 0.35;
        if (dsa.dsWallTex) dsa.dsWallTex.offset.x = (dsa.dsWallTex.offset.x + dt * 0.22) % 1;
        dsa.dsSkyHalo.rotation.z += dt * 0.42;
        if (dsa.dsInnerHalo) dsa.dsInnerHalo.rotation.z -= dt * 0.65;
        if (dsa.dsMotes) dsa.dsMotes.rotation.y += dt * 0.48;
      }

      // 身處【火獄領域】內時，即時驅動真實烈焰火海、34m 旋轉火牆與 220 顆熾熱上升火星（離開後零開銷！）
      const fpa = scene.userData.firePrisonAnim;
      if (fpa && Math.abs(fz - FIRE_PRISON_ARENA.z) < 115 && Math.abs(fx - FIRE_PRISON_ARENA.x) < 115) {
        fpa.fpFloorFlameTex.offset.y = (fpa.fpFloorFlameTex.offset.y - dt * 1.15) % 1;
        fpa.fpWallFlameTex.offset.y = (fpa.fpWallFlameTex.offset.y - dt * 0.95) % 1;
        fpa.fpWallRing.rotation.y += dt * 0.14;
        for (let i = 0; i < fpa.fpAnimatedFlames.length; i++) {
          const af = fpa.fpAnimatedFlames[i];
          const flick = af.baseY + Math.sin(elapsed * 9.5 + af.phase) * af.amp + Math.cos(elapsed * 15.2 + af.phase * 1.7) * (af.amp * 0.45);
          af.grp.scale.set(1.0 + Math.sin(elapsed * 6.0 + af.phase) * 0.08, Math.max(0.62, flick), 1.0 + Math.cos(elapsed * 6.0 + af.phase) * 0.08);
        }
        const epAttr = fpa.fpEmberGeo.attributes.position;
        if (epAttr && epAttr.array) {
          const arr = epAttr.array;
          for (let i = 0; i < fpa.fpEmberCount; i++) {
            const em = fpa.fpEmberMeta[i];
            let ny = arr[i * 3 + 1] + em.spd * dt;
            if (ny > 34) ny = 0.4;
            arr[i * 3 + 1] = ny;
            arr[i * 3] += Math.sin(elapsed * 2.4 + em.phase) * em.drift * dt;
          }
          epAttr.needsUpdate = true;
        }
      }

      // 方向光陰影視錐對齊 4m 三維網格（含 Y 軸量化，徹底避免爬山斜坡時每幀重算陰影貼圖造成卡頓！）
      const sx = Math.round(fx / 4) * 4;
      const sy = Math.round(fy / 4) * 4;
      const sz = Math.round(fz / 4) * 4;
      dirLight.target.position.set(sx, sy, sz);
      dirLight.position.set(sx - 34, sy + 58, sz + 24);

      // 每 0.14 秒執行一次精準 2D (X+Z) 空間距離剔除與室內遮擋隱藏，徹底消除核心廣場／大殿 GPU 過繪卡頓！
      cullTimer += dt;
      if (cullTimer >= 0.14) {
        cullTimer = 0;
        const insideSecondElderHall = fx < -98 && fx > -232 && fz < -2383 && fz > -2527;
        const insideFirstElderHall = fx > 98 && fx < 232 && fz < -2383 && fz > -2527;
        const insideSectMasterHall = Math.abs(fx) < 78 && fz < -2588 && fz > -2688;
        const insideBossPlazaWalls = fz < -2395;
        // 步入全封閉高牆圍繞的核心 Boss 廣場／長老大殿／三大領域空間時，下方 53,760 三角形地形全數隱藏大幅提升幀率！
        if (ground.visible === insideBossPlazaWalls) ground.visible = !insideBossPlazaWalls;
        for (let i = 0; i < cullables.length; i++) {
          const c = cullables[i];
          let vis = Math.abs(c.x - fx) <= 135 + c.halfX && Math.abs(c.z - fz) <= 116 + c.halfZ;
          if (insideSecondElderHall && (c.obj === scene.userData.firstElderHallGroup || c.obj === scene.userData.sectMasterHallGroup || c.obj === scene.userData.innerPlazaGroup)) {
            vis = false;
          }
          if (insideFirstElderHall && (c.obj === scene.userData.secondElderHallGroup || c.obj === scene.userData.sectMasterHallGroup || c.obj === scene.userData.innerPlazaGroup)) {
            vis = false;
          }
          if (insideSectMasterHall && (c.obj === scene.userData.firstElderHallGroup || c.obj === scene.userData.secondElderHallGroup || c.obj === scene.userData.innerPlazaGroup)) {
            vis = false;
          }
          if (vis) {
            if (!c.inScene) {
              c.obj.visible = true;
              if (c.parentRef && c.obj.parent !== c.parentRef) c.parentRef.add(c.obj);
              c.inScene = true;
            } else if (!c.obj.visible) {
              c.obj.visible = true;
            }
          } else {
            if (c.inScene) {
              c.obj.visible = false;
              if (c.obj.parent) c.obj.parent.remove(c.obj);
              c.inScene = false;
            } else if (c.obj.visible) {
              c.obj.visible = false;
            }
          }
        }
        // 第四章四大獨立戰場直接從 scene 卸載／掛載（讓 Three.js r128 每幀完全跳過萬級矩陣更新！）
        const ch4 = scene.userData.ch4ZoneGroups;
        if (ch4) {
          const inCh4Z = (fz < -7800 && fz > -9050);
          const _syncCh4 = (grp, show) => {
            if (!grp) return;
            grp.visible = show;
            if (show) { if (grp.parent !== scene) scene.add(grp); }
            else { if (grp.parent === scene) scene.remove(grp); }
          };
          _syncCh4(ch4.yaozuInnerGroup, inCh4Z && fx >= 160 && fx <= 690);
          _syncCh4(ch4.rocPeakGroup, inCh4Z && fx >= 510 && fx <= 965);
          _syncCh4(ch4.volcanoCoreGroup, inCh4Z && fx >= 900 && fx <= 1565);
          _syncCh4(ch4.empressPalaceGroup, fx >= 1490 && isInEmpressPalace(1560, fz));
          _syncCh4(ch4.iceFieldGroup, isInIceField(fx, fz));
          _syncCh4(ch4.antarcticGroup, isInAntarctic(fx, fz));
          _syncCh4(ch4.icePalaceGroup, isInIcePalace(fx, fz));
          _syncCh4(ch4.tianjiGroup, isInTianji(fx, fz) && fx < 6800);
          _syncCh4(ch4.zxGroup, isInZhuxian(fx, fz));
          _syncCh4(ch4.shengGroup, isInSheng(fx, fz));
          _syncCh4(ch4.leiyinGroup, isInLeiyin(fx, fz));
          _syncCh4(ch4.zixiaoGroup, isInZixiao(fx, fz));
          _syncCh4(ch4.taiyiGroup, taiDark !== 5 && isInTaiyi(fx, fz)); // 5＝純白領域，把場地整個藏起來
          _syncCh4(ch4.hongGroup, isInHong(fx, fz));
          if (villageAfter) _syncCh4(villageAfter, villageDawn && fz > -320 && fz < 260 && Math.abs(fx) < 320);
          _syncCh4(ch4.worldDomGroup, Math.abs(fx - WORLD_DOMAIN_ARENA.x) <= 100 && Math.abs(fz - WORLD_DOMAIN_ARENA.z) <= 100);
          _syncCh4(ch4.neigeGroup, isInNeige(fx, fz));
          _syncCh4(ch4.kalpaFireGroup, Math.abs(fx - KALPA_FIRE_ARENA.x) <= 165 && Math.abs(fz - KALPA_FIRE_ARENA.z) <= 165);
          _syncCh4(ch4.taixuIllusionGroup, Math.abs(fx - TAIXU_ILLUSION_ARENA.x) <= 185 && Math.abs(fz - TAIXU_ILLUSION_ARENA.z) <= 185);
        }

        // 挑出距離玩家最近的 3 處光源錨點（自動避開隱藏群組內的光源）
        const topN = [];
        const maxLights = pooledLights.length;
        for (let i = 0; i < lightAnchors.length; i++) {
          const a = lightAnchors[i];
          if (a.ownerGroup && !a.ownerGroup.visible) continue;
          const dz = a.z - fz;
          if (dz > 72 || dz < -72) continue;
          const dx = a.x - fx;
          const d2 = dx * dx + dz * dz;
          if (d2 > 72 * 72) continue;
          if (topN.length < maxLights) {
            topN.push({ a, d2 });
            if (topN.length === maxLights) topN.sort((u, v) => u.d2 - v.d2);
          } else if (d2 < topN[maxLights - 1].d2) {
            topN[maxLights - 1] = { a, d2 };
            topN.sort((u, v) => u.d2 - v.d2);
          }
        }
        for (let i = 0; i < pooledLights.length; i++) {
          const pl = pooledLights[i];
          if (i < topN.length) {
            const a = topN[i].a;
            pl.position.set(a.x, a.y, a.z);
            pl.color.setHex(a.colorHex);
            pl.distance = a.distance;
            pl.userData.anchor = a;
          } else {
            pl.intensity = 0;
            pl.userData.anchor = null;
          }
        }
      }

      // 近身動態火光平滑閃爍
      for (let i = 0; i < pooledLights.length; i++) {
        const pl = pooledLights[i];
        const a = pl.userData.anchor;
        if (a) {
          pl.intensity = a.base + Math.sin(elapsed * 8.5 + a.phase) * 0.24 + Math.cos(elapsed * 14 + a.phase) * 0.12;
        }
      }

      // 浩瀚大河水面流動波紋與閃光動畫
      if (riverWaterTex && fz < -1180) {
        riverWaterTex.offset.y = (elapsed * 0.09) % 1;
        riverWaterTex.offset.x = Math.sin(elapsed * 0.28) * 0.06;
      }
      if (riverShimmerTex && fz < -1180) {
        riverShimmerTex.offset.y = (elapsed * 0.14) % 1;
        riverShimmerTex.offset.x = -Math.sin(elapsed * 0.4) * 0.09;
      }

      // 僅更新玩家 105m 內的動態道具（火苗、旗幟、鬼火），遠處直接跳過
      for (let i = 0; i < animatedProps.length; i++) {
        const p = animatedProps[i];
        if (Math.abs(p.worldZ - fz) > 105) continue;
        if (p.type === 'floatSpin') {
          p.mesh.position.y = p.baseY + Math.sin(elapsed * 2.2) * 0.2;
          p.mesh.rotation.y += dt * 1.1;
        } else if (p.type === 'pulse') {
          p.mesh.material.opacity = p.baseOpacity + Math.sin(elapsed * 2.4) * 0.09;
        } else if (p.type === 'flame') {
          const s = 0.88 + Math.sin(elapsed * 11 + p.phase) * 0.18;
          p.mesh.scale.set(1, s, 1);
        } else if (p.type === 'banner') {
          p.mesh.rotation.y = Math.sin(elapsed * 2.8 + p.phase) * 0.2;
        } else if (p.type === 'spinZ') {
          p.mesh.rotation.z += dt * 0.45;
        }
      }

      // 餘燼粒子只在青石村／南段附近時才更新，節省緩衝區上傳
      if (fz > -180) {
        emberPoints.visible = true;
        const arr = pGeo.attributes.position.array;
        for (let i = 0; i < embers.length; i++) {
          const e = embers[i];
          const base = e.idx * 3;
          arr[base] += Math.sin(elapsed * 0.8 + e.drift) * dt * 0.38;
          arr[base + 1] += e.speed * dt;
          if (arr[base + 1] > 22) {
            arr[base + 1] = getHeightAt(arr[base], arr[base + 2]) + 0.6;
          }
        }
        pGeo.attributes.position.needsUpdate = true;
      } else {
        emberPoints.visible = false;
      }

      // 分區靈氣微塵平滑漂浮呼吸（單一 Group/Points 位移，零緩衝區上傳！）
      zoneMotes.position.y = Math.sin(elapsed * 0.95) * 0.65;
      zoneMotes.position.x = Math.cos(elapsed * 0.55) * 0.45;

      // 青雲古鐘阻尼鐘擺晃動與古篆共鳴餘韻
      if (bellSwing.amp > 0.002 && scene.userData.bellHang) {
        bellSwing.phase += dt * 7.2;
        bellSwing.amp *= Math.exp(-dt * 1.15);
        const swingVal = Math.sin(bellSwing.phase) * bellSwing.amp;
        scene.userData.bellHang.rotation.x = -bellSwing.dirZ * swingVal;
        scene.userData.bellHang.rotation.z = bellSwing.dirX * swingVal;
      } else if (scene.userData.bellHang) {
        scene.userData.bellHang.rotation.x = 0;
        scene.userData.bellHang.rotation.z = 0;
      }
      if (scene.userData.bellRuneMat) {
        bellSwing.glow = Math.max(0, bellSwing.glow - dt * 0.42);
        scene.userData.bellRuneMat.opacity = 0.2 + bellSwing.glow * 0.72;
      }
    }

    function refreshVisibility(focusPos) {
      cullTimer = 99;
      if (focusPos) update(0.016, 0, focusPos);
    }

    return {
      refreshVisibility,
      MAP_RADIUS,
      WORLD_BOUNDS,
      HALL_BOUNDS,
      TEMPLE_CENTER,
      TEMPLE_RADIUS,
      SPAWN_POINT,
      PLAZA_CENTER,
      VILLAGE_GATE_POS,
      BURIAL_CENTER,
      MOUNTAIN_ROAD_START,
      WOLF_PEAK_CENTER,
      WOLF_GOD_CAVE_CENTER,
      MARKET_CENTER,
      MARKET_FLOOR_BREACH,
      UNDERGROUND_CENTER,
      UG_CEILING_BREACH,
      BELL_PEAK_CENTER,
      WATER_TOWN_CENTER,
      GREEN_GATE_POS,
      ARRAY_ELDER_CENTER,
      QINGYUN_GOLEM_CENTER,
      QINGYUN_LEFT_ELDER_HALL,
      QINGYUN_SECOND_ELDER_CENTER,
      SECOND_ELDER_HALL_BOUNDS,
      QINGYUN_RIGHT_ELDER_HALL,
      QINGYUN_FIRST_ELDER_CENTER,
      FIRST_ELDER_HALL_BOUNDS,
      QINGYUN_SECT_MASTER_HALL,
      QINGYUN_SECT_MASTER_CENTER,
      SECT_MASTER_HALL_BOUNDS,
      ENDLESS_DESERT_ENTRY,
      LAWLESS_CITY_CENTER,
      LAWLESS_SHOP_POS,
      SAND_GANG_TURF_CENTER,
      COLOSSEUM_CENTER,
      COLOSSEUM_PIT_RADIUS,
      LAWLESS_RESTAURANTS,
      RED_SCORPION_CENTER,
      SANDWORM_PLAINS_CENTER,
      SANDWORM_BOSS_CENTER,
      RUINS_SANDHOLE_POS,
      ANCIENT_RUINS_HALL_CENTER,
      GARUDA_SANCTUM_CENTER,
      MURAL_WALL_Z,
      RUINS_NORTH_WALL_Z,
      FROST_CANYON_CENTER,
      LENG_WUSHUANG_CENTER,
      SWAMP_ENTRY_POS,
      SWAMP_MOB_CENTER,
      SWAMP_DRAGON_CENTER,
      FIRE_PRISON_ARENA,
      SWORD_PRISON_ARENA,
      FOREST_DOMAIN_ARENA,
      DESERT_SEA_ARENA,
      FROST_WORLD_ARENA,
      MYRIAD_FIRE_ARENA,
      GOLD_DREAM_ARENA,
      HIDDEN_GOLD_PATH_START,
      GOLD_GOD_ARENA_CENTER,
      SWAMP_YAOZU_SPIRAL_POS,
      YAOZU_INNER_ENTRY,
      YAOZU_INNER_CENTER,
      YAOZU_LAOLAO_CENTER,
      ROC_PEAK_CENTER,
      VOLCANO_DROP_LEDGE,
      VOLCANO_ENTRY_POS,
      VOLCANO_CORE_CENTER,
      FORGE_CAULDRON_POS,
      EMPRESS_PORTAL_POS,
      isInEmpressPalace,
      EMPRESS_PALACE_CENTER,
      NIGHTMARE_VILLAGE_ARENA,
      KALPA_FIRE_ARENA,
      TAIXU_ILLUSION_ARENA,
      ICE_FIELD,
      ICE_ENTRY_POS,
      ICE_PORTAL_POS,
      MAMMOTH_KING_CENTER,
      ANTARCTIC_ARENA,
      ICE_PALACE,
      ICE_PALACE_GATE,
      isInIcePalace,
      TIANJI,
      SHENG,
      LEIYIN,
      isInLeiyin,
      ZIXIAO,
      isInZixiao,
      TAIYI,
      isInTaiyi,
      HONG,
      isInHong,
      // 最終戰：場景控制（phase／tint／sink／speed／calm／floor）、天色、天裂、打贏後的青石鎮
      hongStage: () => { const a = scene.userData.iceWorldAnim; return a && a.hongGroup ? a.hongGroup.userData : null; },
      setHongMood: (k) => { if (WD_MOODS[k]) hmMood = k; },
      snapMood: () => { wdFirst = true; },
      setHongRift: (v) => { const a = scene.userData.iceWorldAnim; if (a && a.hongRift) a.hongRift.visible = Boolean(v); },
      setVillageDawn: (v) => { villageDawn = Boolean(v); Object.assign(WD_MOODS.village, villageDawn ? VILLAGE_DAWN : VILLAGE_NIGHT); wdTint('village'); if (villageDawn && !villageAfter && window.Hongmeng3D && window.Hongmeng3D.village) villageAfter = window.Hongmeng3D.village(scene, getHeightAt); if (villageAfter) villageAfter.visible = villageDawn; },
      villageAfter: () => (villageAfter ? villageAfter.userData : null),
      setTaiyiGate: (v) => { const a = scene.userData.iceWorldAnim; if (a && a.taiGate) a.taiGate.visible = Boolean(v); },
      // 0 平時、1 開戰、2 奪法、3 偽天道、4 成聖
      setTaiyiDark: (k) => { const a = scene.userData.iceWorldAnim; taiDark = Math.max(0, Math.min(5, k | 0)); if (a && a.taiyiGroup) { a.taiyiGroup.userData.dark(taiDark > 4 ? 3 : taiDark); const g = a.taiyiGroup; if (taiDark === 5) g.visible = false; else if (!g.visible && g.userData.wasWhite) { g.visible = true; if (!g.parent) scene.add(g); } g.userData.wasWhite = taiDark === 5; } },
      setZixiaoGate: (v) => { const a = scene.userData.iceWorldAnim; if (a && a.zixGate) a.zixGate.visible = Boolean(v); },
      setZixiaoDark: (k) => { const a = scene.userData.iceWorldAnim; zixDark = k > 0; if (a && a.zixiaoGroup) a.zixiaoGroup.userData.dark(k); },
      setLeiyinDark: (k) => { const a = scene.userData.iceWorldAnim; leiDark = k > 0; if (a && a.leiyinGroup) a.leiyinGroup.userData.dark(k); },
      WORLD_DOMAIN_ARENA,
      isInSheng,
      isInDengtian,
      clampSheng,
      setShengOpened: (flag) => { const a = scene.userData.iceWorldAnim; if (a) a.shengGate.visible = Boolean(flag); },
      setLeiyinReveal: (k) => { const a = scene.userData.iceWorldAnim; if (a && a.shengGroup) a.shengGroup.userData.reveal(k); WD_MOODS.sheng.cloud = 0.75 * (1 - Math.max(0, Math.min(1, k))); },
      isInTianji,
      isInNeige,
      isInZhuxian,
      setZhuxianOpened: (flag) => { if (scene.userData.iceWorldAnim) scene.userData.iceWorldAnim.zhuxianGate.visible = Boolean(flag); },
      setNeigeOpened: (flag) => { if (scene.userData.iceWorldAnim) scene.userData.iceWorldAnim.neigeGate.visible = Boolean(flag); },
      setTianjiOpened: (flag) => { if (scene.userData.iceWorldAnim) scene.userData.iceWorldAnim.tianjiGate.visible = Boolean(flag); },
      setIcePalaceOpened: (flag) => { if (scene.userData.iceWorldAnim) scene.userData.iceWorldAnim.palaceGate.visible = Boolean(flag); },
      isInIceField,
      isInAntarctic,
      isInFrozenArea,
      moodAt: wdMoodAt,
      setIcePortalOpened: (flag) => { if (scene.userData.iceWorldAnim) scene.userData.iceWorldAnim.portal.visible = Boolean(flag); },
      setSwampYaozuSpiralOpened: (flag) => {
        if (scene.userData.yaozuSpiralAnim && scene.userData.yaozuSpiralAnim.swampYaozuSpiralGroup) {
          scene.userData.yaozuSpiralAnim.swampYaozuSpiralGroup.visible = Boolean(flag);
        }
      },
      setGoldPathHintVisible: (flag) => {
        if (scene.userData.goldSanctumAnim && scene.userData.goldSanctumAnim.goldPathHintGroup) {
          scene.userData.goldSanctumAnim.goldPathHintGroup.visible = Boolean(flag);
        }
      },
      IRON_PALM_ARENA_CENTER,
      RIVERBANK_CENTER,
      GREAT_RIVER_CENTER,
      GIANT_TURTLE_CENTER,
      UNDERWATER_RUIN_POS,
      UNDERWATER_ENTRY_POS,
      WATER_KING_CENTER,
      QINGYUN_SURFACE_VORTEX,
      QINGYUN_SPIRIT_POOL,
      QINGYUN_OUTER_GATE,
      QINGYUN_OUTER_CENTER,
      SWORD_TOMB_ENTRY_POS,
      SWORD_TOMB_CENTER,
      ZHAO_WUJI_CENTER,
      QINGYUN_INNER_WALL_Z,
      QINGYUN_INNER_PLAZA_CENTER,
      SEAL_GATE_POS,
      isInGreatRiver,
      isInUnderwaterWorld,
      isInQingyunOuterSect,
      isInSwordTomb,
      getMountainTrailCenterX,
      getBellTrailCenterX,
      getHeightAt,
      isInsideGrandHall,
      setRearWallBroken,
      setMarketFloorBroken,
      setUgCeilingBroken,
      setInnerGateOpened,
      setGreenGateAwakened,
      setFirstElderCeilingState,
      setSectMasterCeilingState,
      setSectMasterBackGateOpened,
      setRuinsNorthWallBroken,
      refreshVisibility,
      triggerBellStrike,
      resolveCollision,
      resolveCameraPosition,
      update
    };
  }

  return {
    MAP_RADIUS,
    WORLD_BOUNDS,
    HALL_BOUNDS,
    TEMPLE_CENTER,
    TEMPLE_RADIUS,
    SPAWN_POINT,
    PLAZA_CENTER,
    VILLAGE_GATE_POS,
    BURIAL_CENTER,
    MOUNTAIN_ROAD_START,
    WOLF_PEAK_CENTER,
    WOLF_GOD_CAVE_CENTER,
    MARKET_CENTER,
    MARKET_FLOOR_BREACH,
    UNDERGROUND_CENTER,
    UG_CEILING_BREACH,
    BELL_PEAK_CENTER,
    WATER_TOWN_CENTER,
    IRON_PALM_ARENA_CENTER,
    RIVERBANK_CENTER,
    GREAT_RIVER_CENTER,
    GIANT_TURTLE_CENTER,
    UNDERWATER_RUIN_POS,
    UNDERWATER_ENTRY_POS,
    WATER_KING_CENTER,
    QINGYUN_SURFACE_VORTEX,
    QINGYUN_SPIRIT_POOL,
    QINGYUN_OUTER_GATE,
    QINGYUN_OUTER_CENTER,
    SWORD_TOMB_ENTRY_POS,
    SWORD_TOMB_CENTER,
    ZHAO_WUJI_CENTER,
    QINGYUN_INNER_WALL_Z,
    SEAL_GATE_POS,
    isInGreatRiver,
    isInUnderwaterWorld,
    isInQingyunOuterSect,
    isInSwordTomb,
    getMountainTrailCenterX,
    getBellTrailCenterX,
    getHeightAt,
    isInsideGrandHall,
    build
  };
})();
