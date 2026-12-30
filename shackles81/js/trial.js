// 試煉場：打過的 Boss 可以再挑戰。這裡放名單、難度數值與畫面；流程（傳送、計時、結算）在 main.js 的 startTrial／tickTrial。
// 難度不改 Boss，而是把玩家的攻擊與血量「壓」到同一個水準，所以每隻 Boss 的招式與階段都照原樣。
window.TrialHall = (() => {
  // at＝開打位置（離 Boss 原地的 x,z）；hit＝牠一記重招的傷害；n＝同境時要打掉幾倍攻擊力；LIVES＝有幾條命（凌霄子、鴻蒙道祖）
  const L = [
    ['scar', '第一章', 0, 18, 72], ['corpse', '第一章', 0, 20, 36], ['wolf', '第一章', 0, 24, 90], ['wolfgod', '第一章', 40, 0, 480, '血狼神'], ['faces', '第一章', 0, 20, 114], ['widow', '第一章', 0, 26, 96],
    ['palm', '第二章', 0, 24, 400], ['turtle', '第二章', 0, 30, 130], ['water', '第二章', 0, 26, 360], ['zhao', '第二章', 0, 28, 720], ['nameless', '第二章', 48, 0, 1200, '無名殘魂'], ['array', '第二章', -30, 0, 900], ['golem', '第二章', 0, 40, 1120], ['elder2', '第二章', 50, 0, 1600], ['elder1', '第二章', -50, 0, 2400], ['master', '第二章', 0, 42, 2400],
    ['ape', '第三章', 0, 40, 1200], ['scorpion', '第三章', 0, 54, 2200], ['worm', '第三章', 0, 190, 7000], ['garuda', '第三章', 0, 60, 1200], ['leng', '第三章', 0, 85, 5500],
    ['swamp', '第四章', 0, 85, 7000], ['gold', '第四章', 0, -70, 4500], ['laolao', '第四章', 0, 72, 3000], ['roc', '第四章', 0, 62, 8500], ['lava', '第四章', -110, 0, 8000], ['empress', '第四章', -190, 0, 14000],
    ['mammoth', '第五章', -72, 0, 12500], ['witch', '第五章', -70, 0, 10000], ['tank', '第五章', -130, 0, 15000], ['mang', '第五章', -60, 0, 25000], ['mozi', '第五章', -90, 0, 35000],
    ['jingang', '第六章', -60, 0, 35000], ['wuxiang', '第六章', -100, 0, 32000], ['jian', '第六章', -110, 0, 40000], ['ling', '第六章', -110, 0, 45000], ['hong', '第六章', -174, 0, 600000]
  ];
  // 第二部的魔神：登記在 MoShen.define 的 tr（[重招傷害, 要打掉幾倍攻擊力]），開打位置就是登場時站的地方
  const MO = window.MoShen; if (MO) MO.IDS.forEach((id) => { const d = MO.DEF[id], r = d.ry || 0, k = d.stand || 46; if (d.tr) L.push([id, window.MSW.get(d.region).tch || '第二部', Math.round(Math.sin(r) * k), Math.round(Math.cos(r) * k), d.tr[0]]); });
  const N = { garuda: 420, worm: 300, mang: 300, laolao: 450, jingang: 170, array: 1, hong: 2600 }, LIVES = { ling: 3, hong: 3 };
  const MODES = [
    { id: 0, name: '全力', text: '用你現在的全部實力，看能多快打倒牠。' },
    { id: 1, name: '同境', n: 1, hits: 6, text: '把你的攻擊和血量壓到跟牠同一個境界，大約挨六下重招就會倒。' },
    { id: 2, name: '逆天', n: 2, hits: 3.2, text: '壓得更低：挨三下重招就倒，而且要打兩倍久。' }
  ];
  const SIDE = { wolfgod: 'wolfGodDefeated', nameless: 'namelessSoulDefeated' };
  const list = L.map(([id, ch, x, z, hit, name]) => { const s = window.Guide.STEPS.find((q) => q.id === id); return { id, ch, x, z, hit, n: N[id] || (MO && MO.DEF[id] && MO.DEF[id].tr[1]) || 600, lives: LIVES[id] || 1, name: name || s.name, beaten: s ? s.done : (st) => (st[SIDE[id]] || 0) > 0 }; });
  const get = (id) => list.find((b) => b.id === id);
  // 壓制後的攻擊與血量；全力模式回傳 null
  const sync = (id, mode, maxHp) => { const b = get(id), m = MODES[mode]; return m.n ? { atk: Math.max(1, Math.ceil(maxHp * b.lives / (b.n * m.n))), hp: Math.round(b.hit * m.hits) } : null; };
  const time = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const best = (st, id, mode) => ((st.trialRecords || {})[id] || [])[mode] || 0;
  const record = (st, id, mode, t) => { const r = st.trialRecords = st.trialRecords || {}, a = r[id] = r[id] || [0, 0, 0], old = a[mode] || 0, isNew = !old || t < old; if (isNew) a[mode] = Math.round(t * 10) / 10; return { isNew, old }; };
  const count = (st) => list.filter((b) => b.beaten(st)).length;

  function html(st, mode, hpOf, res) {
    const n = count(st), done = (m) => list.filter((b) => best(st, b.id, m)).length; let ch = '', out = '';
    if (res) { const b = get(res.id); out += `<div class="tr-res ${res.win ? 'win' : 'lose'}"><b>${res.win ? '🏆 擊敗' : '💀 敗給'}【${b.name}】· ${MODES[res.mode].name}</b><span>${res.win ? `用時 ${time(res.t)}${res.isNew ? (res.old ? `　🎉 打破紀錄（原本 ${time(res.old)}）` : '　🎉 首次通關') : `　最佳 ${time(res.best)}`}` : `${res.why}　撐了 ${time(res.t)}，牠還剩 ${res.left}% 血`}</span><div><button class="hud-mini-btn active" data-trial="${res.id}">⚔️ 再戰一次</button><button class="hud-mini-btn" data-trial-back>↩️ 回到原地</button></div></div>`; }
    out += `<div class="tr-modes">${MODES.map((m) => `<button class="hud-mini-btn ${m.id === mode ? 'active' : ''}" data-trial-mode="${m.id}">${m.name}<small>通關 ${done(m.id)}／${list.length}</small></button>`).join('')}</div><p class="tr-note">${MODES[mode].text}</p>`;
    list.forEach((b) => {
      if (b.ch !== ch) { out += `${ch ? '</div>' : ''}<h4 class="tr-ch">${b.ch}</h4><div class="tr-grid">`; ch = b.ch; }
      if (!b.beaten(st)) { out += '<div class="tr-card off"><b>？？？</b><small>還沒打敗過</small></div>'; return; }
      const t = best(st, b.id, mode); out += `<button class="tr-card ${t ? 'done' : ''}" data-trial="${b.id}"><b>${b.name}</b><small>${hpOf(b.id)} 血</small><em>${t ? `⏱️ ${time(t)}` : '尚未通關'}</em></button>`;
    });
    return out + `</div><p class="tr-note">已打敗 ${n}／${list.length} 隻。試煉中死掉不會損失任何東西，也不會用掉復活飾品。</p>`;
  }
  return { list, MODES, get, sync, time, best, record, count, html };
})();
