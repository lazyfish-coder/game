// 手機版：開場選擇設備、虛擬搖桿、觸控按鈕與選單。
// 與主程式的橋接是 window.GameTouch（js/main.js 的 bindEvents 建立）；按鈕多半直接送出對應的鍵盤事件，所以電腦版新增快捷鍵時這裡不必跟著改邏輯。
(() => {
  const KEY = 'shackles_device', $ = (id) => document.getElementById(id);
  const guess = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1100 ? 'mobile' : 'desktop');
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  window.GAME_DEVICE = saved || guess(); // 主程式建立畫布時先參考（手機不開反鋸齒）
  const G = () => window.GameTouch, held = {};
  const press = (code) => { if (held[code]) return; held[code] = 1; window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code.slice(-1).toLowerCase() })); };
  const release = (code) => { if (!held[code]) return; delete held[code]; window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code.slice(-1).toLowerCase() })); };
  const tap = (code) => { press(code); setTimeout(() => release(code), 60); };
  const capture = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (x) {} };
  let built = false, on = false, atkTimer = 0, stick = null, knob = null, base = null; const cams = new Map();

  // ── 搖桿：在左下區域任何地方按下就以該點為中心 ──
  function moveStick(e) {
    const R = 46, dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const T = G(); if (d < 9) { T.x = T.y = 0; } else { T.x = dx / d; T.y = -dy / d; }
    for (const [c, v] of [['KeyW', T.y > 0.38], ['KeyS', T.y < -0.38], ['KeyD', T.x > 0.38], ['KeyA', T.x < -0.38]]) v ? press(c) : release(c);
  }
  function endStick() { stick = null; if (knob) knob.style.transform = ''; if (base) { base.style.left = base.style.top = base.style.bottom = ''; base.classList.remove('on'); } const T = G(); if (T) T.x = T.y = 0; ['KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach(release); }
  function endAttack() { clearInterval(atkTimer); atkTimer = 0; }
  function releaseAll() { endStick(); endAttack(); cams.clear(); Object.keys(held).forEach(release); window.dispatchEvent(new MouseEvent('mouseup', { button: 0 })); }
  const usable = () => on && G() && G().started() && !G().modal();

  const KEYS = [['KeyF', '🗡️ 御劍／飛行', 'F'], ['Digit0', '⚔️ 四劍型態', '0'], ['Digit6', '🌌 一劍開天', '6'], ['KeyH', '🌊 水上飄', 'H'], ['KeyC', '🫧 下潛', 'C'], ['KeyT', '🎯 鎖定 Boss／背後', 'T'], ['KeyL', '🐺 狼變身', 'L'], ['KeyY', '🩸 血氣斬', 'Y'], ['KeyI', '💧 大水刃', 'I'], ['KeyG', '🔥 玉佩火模式', 'G'], ['KeyZ', '⛓️ 壓制／解放力量', 'Z'], ['KeyX', '⛓️ 換壓制程度', 'X']];
  function build() {
    if (built) return; built = true; const hud = $('hud'), root = document.createElement('div'); root.id = 'tc';
    root.innerHTML = `<div id="tc-stick"><div id="tc-base"><div id="tc-knob"></div></div></div>
      <button class="tc-btn" id="tc-up" data-hold="Space">▲<small>上升</small></button><button class="tc-btn" id="tc-down" data-hold="KeyC">▼<small>下降</small></button>
      <button class="tc-btn" id="tc-fly" data-tap="KeyF">🕊️<small>飛行</small></button><button class="tc-btn" id="tc-use" data-tap="Digit9">9<small>互動</small></button>
      <div id="tc-row"><button class="tc-btn" data-tap="Digit7">❤️<small>血丹</small></button><button class="tc-btn" data-tap="Digit8">💧<small>靈丹</small></button><button class="tc-btn" data-tap="Digit0">⚔️<small>型態</small></button><button class="tc-btn" id="tc-seal" data-tap="KeyZ">⛓️<small>壓制</small></button><button class="tc-btn" id="tc-lock" data-tap="KeyT">🎯<small>鎖定</small></button></div>
      <button class="tc-btn" id="tc-menu">☰<small>選單</small></button>`;
    hud.appendChild(root);
    const skip = document.createElement('button'); skip.id = 'tc-skip'; skip.textContent = '跳過動畫 ⏭'; skip.onclick = () => tap('Enter'); $('game-root').appendChild(skip);
    const rot = document.createElement('div'); rot.id = 'tc-rotate'; rot.innerHTML = '<div><b>📱↻</b><p>請把手機橫過來玩</p><small>畫面沒有跟著轉？先關掉手機的「直向鎖定」</small><button>就用直向玩</button></div>'; rot.querySelector('button').onclick = () => document.body.classList.add('tc-portrait-ok'); $('game-root').appendChild(rot);
    // 選單：沿用原本右側的功能鈕，再加上其他快捷鍵
    const qa = document.querySelector('.quick-actions'), kg = document.createElement('div'); kg.id = 'tc-keys'; kg.innerHTML = KEYS.map(([c, n, k]) => `<button class="hud-mini-btn" data-tap="${c}">${n} <kbd>${k}</kbd></button>`).join('') + '<button class="hud-mini-btn" id="tc-device">💻 切換設備</button>'; qa.appendChild(kg);
    qa.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !on) return; document.body.classList.remove('tc-menu-open'); if (b.dataset.tap) tap(b.dataset.tap); if (b.id === 'tc-device') $('device-select').classList.remove('hidden'); });

    stick = null; base = $('tc-base'); knob = $('tc-knob'); const zone = $('tc-stick');
    zone.addEventListener('pointerdown', (e) => { if (!usable() || stick) return; e.preventDefault(); capture(zone, e); stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; const r = zone.getBoundingClientRect(); base.style.left = `${e.clientX - r.left - 56}px`; base.style.top = `${e.clientY - r.top - 56}px`; base.style.bottom = 'auto'; base.classList.add('on'); });
    zone.addEventListener('pointermove', (e) => { if (stick && e.pointerId === stick.id) moveStick(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, (e) => { if (stick && e.pointerId === stick.id) endStick(); });

    // 視角：畫面空白處拖曳；兩指縮放
    const cv = $('webgl-container');
    cv.addEventListener('pointerdown', (e) => { if (!usable()) return; document.body.classList.remove('tc-menu-open'); capture(cv, e); if (cams.size < 2) cams.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
    cv.addEventListener('pointermove', (e) => {
      const c = cams.get(e.pointerId); if (!c || !usable()) return; const gap = () => { const [a, b] = [...cams.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, two = cams.size === 2, g0 = two ? gap() : 0, dx = e.clientX - c.x, dy = e.clientY - c.y; c.x = e.clientX; c.y = e.clientY;
      if (two) G().zoom((g0 - gap()) * 0.05); else G().cam(dx * 1.35, dy * 1.2);
    });
    for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, (e) => cams.delete(e.pointerId));

    // 按住型與點按型按鈕
    root.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.tc-btn'); if (!b) return; e.preventDefault(); if (b.id === 'tc-menu') { document.body.classList.toggle('tc-menu-open'); return; } if (!usable()) return; capture(b, e); b.classList.add('down');
      if (b.dataset.tap) tap(b.dataset.tap); if (b.dataset.hold) press(b.dataset.hold);
    });
    for (const t of ['pointerup', 'pointercancel']) root.addEventListener(t, (e) => { const b = e.target.closest('.tc-btn'); if (!b) return; b.classList.remove('down'); if (b.dataset.hold) release(b.dataset.hold); });

    // 普攻可按住連打（間隔要大於三叉戟的 340ms 連點判定）；瞬步與五格技能按下立刻施放
    const atk = $('skill-btn-atk'), dash = $('skill-btn-dash'), bar = $('ability-slots-bar');
    atk.addEventListener('pointerdown', (e) => { if (!usable()) return; e.preventDefault(); capture(atk, e); endAttack(); G().attack(); atkTimer = setInterval(() => (usable() ? G().attack() : endAttack()), 360); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) atk.addEventListener(t, endAttack);
    dash.addEventListener('pointerdown', (e) => { if (!usable()) return; e.preventDefault(); G().dash(); });
    bar.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-ability-slot]'); if (!b || !usable()) return; e.preventDefault(); if (!b.dataset.abilityId) { tap('KeyK'); return; } for (const t of ['mousedown', 'click']) b.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, button: 0 })); });
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, (e) => { if (on && e.target && e.target.closest && e.target.closest('#ability-slots-bar')) window.dispatchEvent(new MouseEvent('mouseup', { button: 0 })); });
    // 手機瀏覽器放開後會補送滑鼠事件，擋掉才不會多放一次
    for (const el of [atk, dash, bar]) for (const t of ['mousedown', 'mouseup', 'click']) el.addEventListener(t, (e) => { if (on && e.isTrusted) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

    window.addEventListener('blur', () => on && releaseAll()); document.addEventListener('visibilitychange', () => on && document.hidden && releaseAll());
    for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => on && e.preventDefault(), { passive: false });
    window.addEventListener('touchend', () => on && G() && G().unlock(), { passive: true }); // iOS 要在 touchend 才允許出聲
    let was = false, seal = 0, lock = 0; setInterval(() => { if (!on || !G()) return; const lq = G().lock ? G().lock() : 0; if (lq !== lock) { lock = lq; const b = $('tc-lock'); b.classList.toggle('show', lq > 0); b.classList.toggle('full', lq === 2); b.querySelector('small').textContent = lq === 2 ? '解除' : '鎖定'; } const m = G().modal(); if (m && !was) { releaseAll(); document.body.classList.remove('tc-menu-open'); } was = m; skip.classList.toggle('show', G().cine()); const sq = G().seal ? G().seal() : 0; if (sq !== seal) { seal = sq; const b = $('tc-seal'); b.classList.toggle('show', sq > 0); b.classList.toggle('full', sq === 3); b.querySelector('small').textContent = sq > 1 ? '解放' : '壓制'; } }, 150);
  }

  function choose(dev) {
    window.GAME_DEVICE = dev; try { localStorage.setItem(KEY, dev); } catch (e) {}
    $('device-select').classList.add('hidden'); if (on) releaseAll(); on = dev === 'mobile'; document.body.classList.toggle('mobile', on); document.body.classList.remove('tc-menu-open'); if (on) build(); if (G()) G().enable(on);
    if (on) { const el = document.documentElement, full = el.requestFullscreen || el.webkitRequestFullscreen; try { const p = full && full.call(el); const lock = () => { try { const q = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (q && q.catch) q.catch(() => {}); } catch (e) {} }; if (p && p.then) p.then(lock, () => {}); else lock(); } catch (e) {} }
    window.dispatchEvent(new Event('resize'));
  }
  window.addEventListener('DOMContentLoaded', () => {
    const best = window.GAME_DEVICE; document.querySelectorAll('#device-select [data-device]').forEach((b) => { b.classList.toggle('best', b.dataset.device === best); b.querySelector('i').textContent = b.dataset.device !== best ? '' : saved ? '上次使用' : '建議'; b.addEventListener('click', () => choose(b.dataset.device)); });
  });
})();
