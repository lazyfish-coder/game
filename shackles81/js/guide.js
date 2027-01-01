// 主線指引：目前該打誰、在哪裡、怎麼走。main.js 傳入 state 與座標，這裡只算結果與畫箭頭，不碰遊戲狀態。
window.Guide = (() => {
  // 主線順序。done＝完成條件；x,z＝目的地；boss＝main.js 的 Boss 代號（取血量用）；wp＝神舟航點；side＝沿路的隱藏內容
  const n = (k) => (s) => (s[k] || 0) > 0 || s[k] === true;
  const or = (...ks) => (s) => ks.some((k) => (s[k] || 0) > 0 || s[k] === true);
  const STEPS = [
    { id: 'scar', ch: '第一章', name: '刀疤劉', x: 0, z: -96, wp: 'scar_hall', done: or('hasScorchedJade', 'bossDefeatedCount', 'rearWallBroken'), text: '他搶走了爹娘留下的「焦黑玉佩」，人就在北邊的荒山古廟。先打幾個小弟提升修為再進去。' },
    { id: 'corpse', ch: '第一章', name: '腐屍道人', x: 0, z: -214, wp: 'burial', done: or('corpseDaoistDefeated', 'corpseShacklesBroken', 'hasBlackRobeClue'), text: '從大殿後牆的破口往北走，到亂葬崗追查屠村那晚的黑衣人。' },
    { id: 'wolf', ch: '第一章', name: '血狼王', x: 0, z: -380, wp: 'wolf_peak', done: or('wolfKingDefeated', 'wolfShacklesBroken'), text: '沿黑風林山路上到山頂。', side: ['wolfGodDefeated', '山頂西側的秘徑盡頭，藏著隱藏 Boss【血狼神】。'] },
    { id: 'faces', ch: '第一章', name: '千面鬼', x: 0, z: -535, wp: 'market', done: or('thousandFacesDefeated', 'hasBaidumenIntel', 'marketFloorBroken'), text: '翻過黑風山往北下山，到邊境市集逼問黑霧毒粉的來源。', side: ['wolfGodDefeated', '黑風山頂西側的秘徑盡頭，藏著隱藏 Boss【血狼神】。'] },
    { id: 'widow', ch: '第一章', name: '毒寡婦', x: 0, z: -772, wp: 'widow', done: or('poisonWidowDefeated', 'hasSpiritStoneClue', 'ugCeilingBroken'), text: '市集地板已經打穿，跳下去穿過地下黑市，到最深處的百毒門內殿。' },
    { id: 'palm', ch: '第二章', name: '鐵掌翻江', x: 0, z: -1212, wp: 'water_town', done: or('ironPalmDefeated', 'ironPalmShacklesBroken'), text: '從天花板破口上到青雲山，翻過古鐘峰進入青雲水鄉，他守在北邊的漕幫碼頭。' },
    { id: 'turtle', ch: '第二章', name: '河底巨鼋', x: 0, z: -1502, wp: 'great_river', done: or('giantTurtleDefeated', 'waterElementUnlocked'), text: '到大河岸邊按 H 開啟水上飄，往河中央去。能量用完會溺水，記得留意。' },
    { id: 'water', ch: '第二章', name: '水人王', x: 0, z: -1835, wp: 'underwater', done: or('waterKingDefeated', 'hasLegendaryTrident'), text: '你已經能潛水了。從大河北端的漩渦潛入水下龍宮，走到最深處。' },
    { id: 'zhao', ch: '第二章', name: '趙無極', x: 0, z: -2030, wp: 'qingyun_outer', done: or('zhaoWujiDefeated', 'zhaoShacklesBroken'), text: '從龍宮北側浮上水面就是青雲宗山門，外門長老守在廣場。', side: ['namelessSoulDefeated', '外門廣場西側的禁地小徑，通往隱藏 Boss【無名殘魂】。'] },
    { id: 'array', ch: '第二章', name: '陣法老者', x: 118, z: -1122, wp: 'water_town', done: n('arrayElderDefeated'), text: '內門被護宗大陣封住。回青雲水鄉，進東邊發光的綠門，打敗布陣的人。', side: ['namelessSoulDefeated', '外門廣場西側的禁地小徑，通往隱藏 Boss【無名殘魂】。'] },
    { id: 'golem', ch: '第二章', name: '守門傀儡', x: 0, z: -2455, wp: 'qingyun_core', done: n('gateGolemDefeated'), text: '內門已開。穿過演武廣場，到四象核心廣場。' },
    { id: 'elder2', ch: '第二章', name: '二長老', x: -162, z: -2455, wp: 'qingyun_core', done: n('secondElderDefeated'), text: '在核心廣場西側的大殿。' },
    { id: 'elder1', ch: '第二章', name: '大長老', x: 162, z: -2455, wp: 'qingyun_core', done: n('firstElderDefeated'), text: '在核心廣場東側的大殿。' },
    { id: 'master', ch: '第二章', name: '宗主玄機子', x: 0, z: -2636, wp: 'sect_master', done: n('sectMasterDefeated'), text: '在核心廣場正北的宗主大殿。打贏就能得到可以傳送的【青雲神舟】。' },
    { id: 'gang', ch: '第三章', name: '沙幫混混（120 人）', x: -215, z: -3855, wp: 'sand_gang_turf', done: or('sandGangWavesCleared', 'berserkApeDefeated'), text: '從宗主殿後門進入西漠，一路往北到無主之城，清掉城西的混混聚集地。城裡的商鋪和餐館可以補給。' },
    { id: 'ape', ch: '第三章', name: '狂戰魔猿', x: 0, z: -4140, wp: 'colosseum', done: n('berserkApeDefeated'), text: '在無主之城北邊的黑市鬥獸場。' },
    { id: 'scorpion', ch: '第三章', name: '沙盜之王赤蠍', x: 0, z: -4650, wp: 'quicksand_zone', done: n('redScorpionDefeated'), text: '從無主之城北門出去，走到流沙地帶。' },
    { id: 'worm', ch: '第三章', name: '太古噬沙巨蟲王', x: 0, z: -5780, wp: 'sandworm_basin', done: n('sandwormKingDefeated'), text: '穿過流沙蟲原，到太古沙海盆地。牠每出五招會露出核心，那時打傷害最高。' },
    { id: 'garuda', ch: '第三章', name: '古國祭司迦樓羅', x: 0, z: -6790, wp: 'ancient_ruins', done: n('garudaDefeated'), text: '沙海盡頭有個大沙洞，走下去就是古國遺跡。先打倒前殿的五名保鑣。' },
    { id: 'leng', ch: '第三章', name: '冷無霜', x: 0, z: -7265, wp: 'frost_canyon', done: n('lengWushuangDefeated'), text: '打穿遺跡北牆，會被冰龍帶到寒霜冰原。' },
    { id: 'swamp', ch: '第四章', name: '沼澤毒蛟', x: 0, z: -8220, wp: 'swamp_dragon', done: n('swampDragonDefeated'), text: '往北進入萬妖山脈，穿過迷霧毒瘴沼澤。' },
    { id: 'gold', ch: '第四章', name: '金神分身', x: 0, z: 345, wp: 'gold_god', near: 'village', done: n('goldGodDefeated'), text: '妖族入口被機關鎖住，鑰匙在新手村：回到青石鎮重生點的正後方，樹叢裡有一條隱密小路。' },
    { id: 'laolao', ch: '第四章', name: '千手樹妖姥姥', x: 420, z: -8720, wp: 'yaozu', near: 'swamp_dragon', done: n('laolaoDefeated'), text: '妖族入口已打開。回到毒蛟戰場，踩上地板的螺旋按 9，再往古木林深處走。' },
    { id: 'roc', ch: '第四章', name: '金翅大鵬王', x: 740, z: -8720, wp: 'roc_king', done: n('rocKingDefeated'), text: '打敗姥姥後，會被狂風直接吹上懸空山巔。中途離開過的話，再打一次姥姥就能上去。' },
    { id: 'lava', ch: '第四章', name: '熔岩巨獸炎魔', x: 1280, z: -8720, wp: 'volcano_core', done: n('lavaBehemothDefeated'), text: '從山巔東側的斷崖走出去，會直接落進地心火山。' },
    { id: 'empress', ch: '第四章', name: '九尾天狐', x: 2020, z: -8720, wp: 'empress', done: n('nineTailEmpressDefeated'), text: '炎魔後方、鍛造鼎旁邊有登天傳送陣，站上去按 9。' },
    { id: 'mammoth', ch: '第五章', name: '冰原猛獁王', x: 3580, z: -7450, wp: 'mammoth_king', done: n('mammothKingDefeated'), text: '九尾天宮寶座前的齒輪門按 9，前往極北冰原，往東走到冰湖。' },
    { id: 'witch', ch: '第五章', name: '寒冰魔女雪姬', x: 3300, z: -8525, wp: 'ice_palace', done: n('snowWitchDefeated'), text: '冰湖東邊的傳送門按 9，進入冰晶宮殿。' },
    { id: 'tank', ch: '第五章', name: '天機傀儡玄武型', x: 6020, z: -7450, wp: 'xuanwu_tank', done: n('xuanwuDefeated'), text: '冰晶宮殿東南側的門按 9 進入天機閣，走到長街盡頭的天工演武場。' },
    { id: 'mang', ch: '第五章', name: '盲眼老人', x: 7300, z: -7450, wp: 'mang_elder', done: n('mangDefeated'), text: '演武場東側的門按 9，進入天機內閣。' },
    { id: 'mozi', ch: '第五章', name: '天機閣主墨子淵', x: 9000, z: -7450, wp: 'mo_ziyuan', done: n('moziDefeated'), text: '內閣東側的門按 9，登上誅仙臺。' },
    { id: 'jingang', ch: '第六章', name: '怒目金剛', x: 12590, z: -7450, wp: 'jingang', done: n('jingangDefeated'), text: '誅仙臺東邊的金色巨門按 9 前往中州聖地，沿金色天階走到登天台。他只怕普攻。' },
    { id: 'wuxiang', ch: '第六章', name: '無相大師', x: 14600, z: -7450, wp: 'wuxiang', done: n('wuxiangDefeated'), text: '屠村元兇之一。登天台後方按 9，飛上大雷音寺。' },
    { id: 'jian', ch: '第六章', name: '劍尊獨孤敗', x: 17200, z: -7450, wp: 'dugu', done: n('jianDefeated'), text: '屠村元兇之二。大雷音寺東側按 9，御劍飛往紫霄聖地。' },
    { id: 'ling', ch: '第六章', name: '太一聖主凌霄子', x: 20400, z: -7450, wp: 'lingxiao', done: n('lingDefeated'), text: '屠村元兇之三。紫霄聖地東側的登天星門按 9，前往太一聖地。' },
    { id: 'hong', ch: '終章', name: '鴻蒙道祖', x: 24000, z: -7450, wp: 'hongmeng', done: n('hongDefeated'), text: '太一聖地的天上裂開了一道縫，站到底下按 9。那隻蒼天大手的主人，在天外等你。' }
  ];
  // 第二部：Boss、連結與地圖都登記在各地區自己的檔案裡（MoShen.define 的 guide、MSW.add 的 links／map／end），這裡只接上去
  const MO = window.MoShen, RG = MO && window.MSW ? window.MSW.L : [];
  RG.forEach((r) => { if (r.steps) STEPS.push(...r.steps); MO.IDS.forEach((id) => { const d = MO.DEF[id]; if (d.region !== r.id || !d.guide) return; const p = d.at(r); STEPS.push({ id, ch: r.ch || '第二部', name: d.name, x: p.x, z: p.z, wp: id, done: (s) => Boolean(s.ms && s.ms.d && s.ms.d[id]), text: d.guide }); }); if (r.after) STEPS.push(...r.after); }); // r.steps＝沒有 Boss 的關卡（世界壁壘的五座關）；r.after＝打完那一區的 Boss 之後的（三千魔神大決戰）
  const last = RG.filter((r) => r.end).pop(), END = Object.assign({ id: 'end', name: '' }, last ? last.end : { ch: '第一部', text: '舊的天碎了，青石鎮天亮了。只是腳邊那圈斷鎖上刻著「第八十二」——天外的鎖鏈，還連著誰。' });

  // 目前進度＝「最後一個打完的」下一個；跳過的不會再倒回去
  function current(s) {
    let last = -1;
    for (let i = 0; i < STEPS.length; i++) if (STEPS[i].done(s)) last = i;
    return STEPS[last + 1] || END;
  }
  const doneCount = (s) => STEPS.filter((q) => q.done(s)).length;

  // 地圖分區；區與區之間只能走傳送點
  function zoneOf(w, x, z) {
    const q = (f) => w[f] && w[f](x, z);
    if (x >= 26000) { const r = window.MSW && window.MSW.at(x); return r ? r.id : null; }
    if (q('isInHong')) return 'hong'; if (q('isInTaiyi')) return 'taiyi'; if (q('isInZixiao')) return 'zixiao'; if (q('isInLeiyin')) return 'leiyin';
    if (w.SHENG && x >= 10200) return 'sheng';
    if (q('isInZhuxian')) return 'zhuxian'; if (q('isInNeige')) return 'neige'; if (q('isInTianji')) return 'tianji';
    if (q('isInIcePalace')) return 'icepalace'; if (q('isInIceField')) return 'ice'; if (q('isInEmpressPalace')) return 'palace';
    if (z <= -8900) return null; // 領域裡不指路
    if (x >= 960) return 'volcano'; if (x >= 595 && z <= -8500) return 'peak'; if (x >= 250 && z <= -8000) return 'yaozu';
    return z > -1600 ? 'south' : z > -1886 ? 'under' : 'north';
  }
  const LINKS = [
    ['south', 'under', 0, -1574, '潛入漩渦'], ['under', 'south', 0, -1636, '浮上大河'], ['under', 'north', 0, -1880, '浮上青雲宗'], ['north', 'under', 0, -1940, '靈泉按 C 下潛'],
    ['north', 'yaozu', 0, -8220, '螺旋按 9'], ['yaozu', 'north', 420, -8180, '螺旋按 9'], ['yaozu', 'peak', 420, -8720, '打敗姥姥'],
    ['peak', 'volcano', 874, -8720, '跳下斷崖'], ['volcano', 'palace', 1412, -8720, '傳送陣按 9'], ['palace', 'ice', 2340, -8720, '齒輪門按 9'], ['ice', 'palace', 2842, -7450, '按 9 返回'],
    ['ice', 'icepalace', 3686, -7450, '傳送門按 9'], ['icepalace', 'ice', 3207, -8525, '按 9 返回'], ['icepalace', 'tianji', 3362, -8463, '傳送門按 9'], ['tianji', 'icepalace', 4954, -7450, '按 9 返回'],
    ['tianji', 'neige', 6366, -7450, '大門按 9'], ['neige', 'tianji', 7079, -7450, '按 9 返回'], ['neige', 'zhuxian', 7521, -7450, '大門按 9'], ['zhuxian', 'neige', 8630, -7450, '按 9 返回'],
    ['zhuxian', 'sheng', 9356, -7450, '金色巨門按 9'], ['sheng', 'zhuxian', 10950, -7450, '按 9 返回'], ['sheng', 'leiyin', 12780, -7450, '按 9 飛上去'], ['leiyin', 'sheng', 14312, -7450, '按 9 返回'],
    ['leiyin', 'zixiao', 14884, -7450, '按 9 御劍'], ['zixiao', 'leiyin', 16882, -7450, '按 9 返回'], ['zixiao', 'taiyi', 17514, -7450, '星門按 9'], ['taiyi', 'zixiao', 20052, -7450, '按 9 返回'], ['taiyi', 'hong', 20470, -7450, '天裂按 9'], ['hong', 'taiyi', 23850, -7450, '按 9 返回'], ['hong', 'south', 23850, -7450, '按 9 回青石鎮']
  ];
  RG.forEach((r) => { if (r.links) LINKS.push(...r.links); });
  // 從 a 區到 b 區的第一個傳送點（廣度優先）
  function firstLink(a, b) {
    if (a === b) return null;
    const seen = { [a]: 1 }, q = [[a, null]];
    while (q.length) {
      const [z, f] = q.shift();
      for (const L of LINKS) if (L[0] === z && !seen[L[1]]) { const g = f || L; if (L[1] === b) return g; seen[L[1]] = 1; q.push([L[1], g]); }
    }
    return undefined;
  }

  // 下一步的箭頭指哪裡：{ x, z, label, boat }；回傳 null 代表現在不用指
  function target(s, w, p) {
    const st = current(s); if (st === END) return null;
    const a = zoneOf(w, p.x, p.z), b = zoneOf(w, st.x, st.z); if (!a || !b) return null;
    const L = firstLink(a, b), t = L ? { x: L[2], z: L[3], label: L[4] } : { x: st.x, z: st.z, label: st.name };
    t.step = st; t.dist = Math.hypot(t.x - p.x, t.z - p.z);
    const seen = s.visitedWaypoints || [], wp = seen.includes(st.wp) ? st.wp : st.near && seen.includes(st.near) ? st.near : '';
    t.boat = s.spiritBoatUnlocked && wp && (L || t.dist > 700) ? wp : '';
    t.hide = Boolean(t.boat && t.dist > 900); // 搭神舟才合理時不畫箭頭
    return t;
  }

  const big = (v) => v >= 1e8 ? `${+(v / 1e8).toFixed(1)} 億` : v >= 1e4 ? `${Math.round(v / 1e4).toLocaleString('en-US')} 萬` : v.toLocaleString('en-US');
  // 「當前執念」的文字
  function html(s, hp, boatName) {
    const st = current(s); if (st === END) return `<strong>${END.ch}・終</strong>　${END.text}`;
    const side = st.side && !(s[st.side[0]] > 0) ? `<div class="quest-side">✧ ${st.side[1]}</div>` : '';
    const boat = boatName ? `<div class="quest-side">⛵ 按 V 搭神舟到「${boatName}」比較快。</div>` : '';
    return `<span class="quest-ch">${st.ch}</span><strong>${st.name}${hp ? `（${big(hp)}血）` : ''}</strong><br>${st.text}${boat}${side}`;
  }

  // 畫在畫面上的箭頭。v＝目標在鏡頭座標裡的位置，sx/sy＝投影後的畫面座標（在鏡頭後方時不用）
  function draw(c, W, H, v, sx, sy, t, time) {
    const cx = W / 2, cy = H * 0.46, rx = W * 0.31, ry = H * 0.3, front = v.z < 0;
    let x = sx, y = sy, edge = false;
    if (!front || ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) {
      let dx = front ? sx - cx : v.x, dy = front ? sy - cy : Math.abs(v.x) * 0.2 + 1; const m = Math.hypot(dx / rx, dy / ry) || 1;
      x = cx + dx / m; y = cy + dy / m; edge = true;
    }
    const a = Math.min(1, (t.dist - 30) / 25); if (a <= 0) return;
    const bob = Math.sin(time * 3) * 2.5, s = 9;
    c.save(); c.globalAlpha = a * 0.95; c.translate(x, y + (edge ? 0 : bob));
    if (edge) {
      const ang = Math.atan2(y - cy, x - cx), k = 17 + bob * 0.6; c.save(); c.rotate(ang); c.beginPath(); c.moveTo(k + 9, 0); c.lineTo(k - 1, -7); c.lineTo(k + 2, 0); c.lineTo(k - 1, 7); c.closePath();
      c.fillStyle = '#ffe08a'; c.strokeStyle = 'rgba(40,22,4,.85)'; c.lineWidth = 2; c.stroke(); c.fill(); c.restore();
    }
    const g = c.createRadialGradient(0, 0, 1, 0, 0, 20); g.addColorStop(0, 'rgba(255,214,110,.55)'); g.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = g; c.fillRect(-20, -20, 40, 40);
    c.rotate(Math.PI / 4); c.fillStyle = '#ffd56a'; c.strokeStyle = 'rgba(50,28,4,.9)'; c.lineWidth = 2; c.fillRect(-s / 1.4, -s / 1.4, s * 1.43, s * 1.43); c.strokeRect(-s / 1.4, -s / 1.4, s * 1.43, s * 1.43);
    c.fillStyle = '#fff6d8'; c.fillRect(-2.4, -2.4, 4.8, 4.8); c.rotate(-Math.PI / 4);
    c.font = '700 13px "PingFang TC","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(12,8,4,.82)';
    const d = t.dist >= 1000 ? `${(t.dist / 1000).toFixed(1)} 公里` : `${Math.round(t.dist)} 公尺`;
    c.strokeText(t.label, 0, 29); c.fillStyle = '#fff0c4'; c.fillText(t.label, 0, 29);
    c.font = '600 11px "PingFang TC","Microsoft JhengHei",sans-serif'; c.strokeText(d, 0, 44); c.fillStyle = '#ffd56a'; c.fillText(d, 0, 44);
    c.restore();
  }

  // 第四～六域的區域地圖：地標在底圖上的位置（0~1）
  const R = (name, step, nx, ny, side, sub) => ({ name, step, nx, ny, side, sub });
  const REGIONS = {
    yaozu: {
      tab: '🐉 第四域：萬妖山脈', seal: '萬妖輿圖', title: '🐉 第四域：萬妖山脈・十萬大山', place: '第四域・萬妖山脈', img: 'assets/maps/region4_yaozu_map.jpg',
      desc: '寒霜冰原以北的妖族領地。先過<strong>迷霧毒瘴沼澤</strong>，再潛入<strong>古木妖林</strong>，被狂風吹上<strong>懸空山巔</strong>，跳進<strong>地心火山</strong>，最後登上<strong>九尾天宮</strong>。',
      pins: [R('迷霧毒瘴沼澤', 'swamp', 0.27, 0.83, 'right', '萬妖山脈的第一道關卡'), R('新手村後的金色禁地', 'gold', 0.77, 0.87, 'left', '在青石鎮重生點正後方，不在這張圖上'), R('古木妖林', 'laolao', 0.72, 0.62, 'left', '毒蛟戰場的螺旋按 9 進入'), R('懸空山巔', 'roc', 0.27, 0.47, 'right', '打敗姥姥後被狂風吹上去'), R('地心火山', 'lava', 0.74, 0.35, 'left', '山巔東側斷崖直接落下；鍛造鼎也在這裡'), R('九尾天宮', 'empress', 0.4, 0.13, 'right', '炎魔後方的登天傳送陣按 9')]
    },
    ice: {
      tab: '❄️ 第五域：極北・天機閣', seal: '極北輿圖', title: '❄️ 第五域：極北冰原・天機閣', place: '第五域・極北天機', img: 'assets/maps/region5_ice_map.jpg',
      desc: '九尾天宮的齒輪門通往<strong>極北冰原</strong>。打過<strong>猛獁王冰湖</strong>與<strong>冰晶宮殿</strong>後，進入漂浮在風雪上的<strong>天機閣</strong>，一路打到<strong>誅仙臺</strong>。',
      pins: [R('猛獁王冰湖', 'mammoth', 0.27, 0.82, 'right', '從冰原入口一路往東'), R('冰晶宮殿', 'witch', 0.72, 0.66, 'left', '冰湖東邊的傳送門按 9'), R('天工演武場', 'tank', 0.28, 0.46, 'right', '機關城長街的盡頭'), R('天機內閣', 'mang', 0.73, 0.33, 'left', '演武場東側大門按 9'), R('誅仙臺', 'mozi', 0.38, 0.13, 'right', '內閣東側大門按 9')]
    },
    sheng: {
      tab: '☁️ 第六域：九天十地', seal: '九天輿圖', title: '☁️ 第六域：九天十地・中州聖地', place: '第六域・九天十地', img: 'assets/maps/region6_sheng_map.jpg',
      desc: '仙門所在的雲上世界。走完<strong>金色天階</strong>到<strong>登天台</strong>，再依序找三大元兇算帳：<strong>大雷音寺</strong>、<strong>紫霄聖地</strong>、<strong>太一聖地</strong>。最後從天裂上去，到<strong>天外</strong>找那隻手的主人。',
      pins: [R('登天台', 'jingang', 0.27, 0.8, 'right', '沿途有仙門弟子、大妖與各路天驕'), R('大雷音寺', 'wuxiang', 0.72, 0.6, 'left', '登天台後方按 9 飛上去'), R('紫霄聖地', 'jian', 0.28, 0.38, 'right', '大雷音寺東側按 9 御劍'), R('太一聖地', 'ling', 0.68, 0.15, 'left', '紫霄聖地東側的星門按 9'), R('天外', 'hong', 0.2, 0.13, 'right', '太一聖地的天裂按 9')]
    }
  };
  RG.forEach((r) => { if (r.map) REGIONS[r.id] = Object.assign({}, r.map, { ms: 1, pins: r.map.pins.map((q) => R(...q)) }); });
  function regionOf(w, x, z) {
    const a = zoneOf(w, x, z); if (REGIONS[a] && REGIONS[a].ms) return a;
    if (['sheng', 'leiyin', 'zixiao', 'taiyi', 'hong'].includes(a)) return 'sheng';
    if (['ice', 'icepalace', 'tianji', 'neige', 'zhuxian'].includes(a)) return 'ice';
    if (['yaozu', 'peak', 'volcano', 'palace'].includes(a) || (a === 'north' && z <= -7525)) return 'yaozu';
    return null;
  }
  // 玩家在地圖上的位置：同一區內以地標為中心，按實際距離微調
  function pinPos(key, w, x, z) {
    const a = zoneOf(w, x, z); let best = null, bd = 1e9;
    for (const p of REGIONS[key].pins) { const st = STEPS.find((q) => q.id === p.step), d = Math.hypot(st.x - x, st.z - z) + (zoneOf(w, st.x, st.z) === a ? 0 : 1e6); if (d < bd) { bd = d; best = [p, st]; } }
    if (!best || bd >= 1e6) return null; const [p, st] = best, k = (v, m) => Math.max(-m, Math.min(m, v * 0.0002));
    return { nx: p.nx + k(x - st.x, 0.12), ny: p.ny + 0.035 + k(z - st.z, 0.05) };
  }
  return { STEPS, END, LINKS, REGIONS, current, doneCount, zoneOf, firstLink, target, html, draw, regionOf, pinPos, big };
})();
