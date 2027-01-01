// 第二部的專武與招牌招式：共用流程。武器掛在玩家手上、每揮一下觸發效果；招式會召出打敗過的魔神法相一起出手。
// 各地區在自己的檔案裡用 MsGear.weapon／MsGear.skill 登記（殘：cangear.js），資料同時寫進 GAME_DATA。
(() => {
  const MO = window.MoShen, D = window.GAME_DATA; if (!MO || !D) return; const PI = Math.PI, sat = (v) => Math.max(0, Math.min(1, v)), sm = (v) => { v = sat(v); return v * v * (3 - 2 * v); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = {}, SK = {}; let H = null; const use = (el) => { if (window.MS3D && window.MS3D.use && el) window.MS3D.use(el); };

  // ══ 登記 ══
  // 武器：{ id, name, bonus, from 出處, desc, el, build()→Object3D（沿 +z、握點在原點）, scale, y, slash:[外,內], anim(o,秒,揮), swing(C,n), sp 特級屬性（見下方） }
  const weapon = (d) => { W[d.id] = d; return d; }, rk = (d) => (D.RARITIES['sp_' + d.el] ? 'sp_' + d.el : 'artifact'); // 專武都是「特級・元素」
  D.createMsWeapon = (id) => { const d = W[id]; return d ? { id: 'relic_' + id, name: d.name, slot: 'weapon', rarity: rk(d), bonus: d.bonus, isMsWeapon: id, locked: true, desc: `【${D.RARITIES[rk(d)].name}・魔神專武】擊敗【${d.from}】獲得（攻擊 +${d.bonus}%）！${d.sp ? `【${d.sp.n}】${d.sp.d}` : ''}${d.desc}` } : null; };
  // 招式：{ id, name, icon, cat, cost, cd, mult, desc, info, el, dur, cam:{d,h,f,up,far}, shout, col, warm:[特效], ghost:{mesh:'CanDao',S}, start(C), tick(C,t,dt), end(C) }
  const skill = (d) => { SK[d.id] = d; D.ABILITIES[d.id] = { id: d.id, name: d.name, icon: d.icon, category: d.cat || '魔神絕學', costText: `耗${d.cost}·${d.mult}倍基傷·CD${d.cd}s`, desc: d.desc }; return d; };

  // ══ 出手時的工具 ══
  const near = (R, max = 99, x = H.player.pos.x, z = H.player.pos.z, not) => H.targets().filter((T) => T.ref.alive !== false && !T.ref.gone && !(not && not.has(T.ref))).map((T) => { T.d = Math.hypot(T.pos.x - x, T.pos.z - z) - (T.radius || 1); return T; }).filter((T) => T.d < R).sort((a, b) => (b.isBoss ? 1 : 0) - (a.isBoss ? 1 : 0) || a.d - b.d).slice(0, max);
  const hurt = (T, dmg, soft) => { if (soft && T.passive) T.passive(Math.round(dmg)); else T.hit(Math.max(1, Math.round(dmg)), true); };
  const freeze = (T, s) => { const r = T.ref; if (T.isBoss) { if (r.d) r.iceFreezeTimer = Math.max(r.iceFreezeTimer || 0, Math.min(1.2, s)); } else { r.iceFreezeTimer = Math.max(r.iceFreezeTimer || 0, s); } };
  const fx = (k, x, y, z, life, o) => H.fx(k, V(x, y, z), life, Object.assign({ hk: 1 }, o)), gy = (x, z) => (H.domain && H.domain.active && H.domain.arena ? H.domain.arena.y || 10 : H.world.getHeightAt(x, z));
  // 會自己飛的東西：upd(o, dt, 秒) 回傳 false 收掉
  const fly = [], shoot = (name, o) => { if (fly.length > 40) { const q = fly.shift(); H.rel(q.mesh); } o.mesh = H.mesh(name, V(o.x, o.y, o.z), 1); o.mesh.rotation.order = 'YXZ'; o.t = 0; o.seen = new Set(); if (o.scale) { if (Array.isArray(o.scale)) o.mesh.scale.set(...o.scale); else o.mesh.scale.setScalar(o.scale); } fly.push(o); return o; };
  const straight = (o, dt) => { // 直線或追蹤的飛行物：o.a 方向、spd、turn、R、dmg、pierce、life
    if (o.turn) { if (!o.T || o.T.ref.alive === false || o.seen.has(o.T.ref)) o.T = near(o.seek || 70, 1, o.x, o.z, o.seen)[0]; if (o.T) { const w = MO.wrap(Math.atan2(o.T.pos.x - o.x, o.T.pos.z - o.z) - o.a), m = o.turn * dt; o.a += Math.max(-m, Math.min(m, w)); const ty = o.T.pos.y + Math.min(6, 1.4 + (o.T.radius || 1) * 0.4); o.y += (ty - o.y) * Math.min(1, dt * 5); } }
    const s = o.spd * dt; o.x += Math.sin(o.a) * s; o.z += Math.cos(o.a) * s; o.mesh.position.set(o.x, o.y, o.z); o.mesh.rotation.set(o.pitch || 0, o.a, o.roll || 0); if (o.mesh.userData.anim) o.mesh.userData.anim(o.t, sat(o.t * 9) * sat((o.life - o.t) * 6));
    let end = false; near(o.R + s, 99, o.x, o.z, o.seen).forEach((T) => { if (end || Math.abs(T.pos.y - o.y) > 30) return; o.seen.add(T.ref); hurt(T, o.dmg, 1); if (o.hit) o.hit(T, o); if (!o.pierce) end = true; }); return !end && o.t < o.life;
  };

  // ══ 專武：掛在手上 ══
  const HIDE = ['playerTridentGroup', 'playerPanguAxeGroup', 'playerWanHuoSwordGroup', 'playerIceSpecialSwordGroup', 'swordGroup'], built = {}; let hand = null, last = 0, nSw = 0;
  const worn = () => { const w = H.worn && H.worn().weapon; return w && w.isMsWeapon && W[w.isMsWeapon] ? W[w.isMsWeapon] : null; };
  function holdTick(dt, el) {
    const d = worn(), pl = H.player, md = pl.meshData, elb = md && md.armR && md.armR.elbow, on = Boolean(d && !pl.dead && elb && !H.duel); if (hand && (!on || hand.d !== d || hand.elb !== elb)) { hand.g.visible = false; if (hand.elb) hand.elb.remove(hand.g); if (hand.d.off) hand.d.off(); hand = null; if (H.syncGear) H.syncGear(); }
    if (!on) { last = pl.attackTimer || 0; return; } if (!hand) { use(d.el); let o = built[d.id]; if (!o) { o = built[d.id] = d.build(); } const g = new THREE.Group(), t = new THREE.Group(); t.rotation.y = PI / 2; o.rotation.set(-PI / 2, 0, 0); o.scale.setScalar(d.scale || 2.2); o.position.set(0, d.y || 0.36, 0); t.add(o); g.add(t); elb.add(g); hand = { d, g, o, elb }; }
    const sg = md.swordGroup, sw = pl.attackTimer > 0 ? 1 : 0; hand.g.visible = true; if (sg) { hand.g.position.copy(sg.position); hand.g.rotation.set(sg.rotation.x, 0, 0); } HIDE.forEach((k) => { if (md[k]) md[k].visible = false; }); md.weaponSlashColor = d.slash[0]; md.weaponSlashInnerColor = d.slash[1]; if (d.anim) d.anim(hand.o, el, sw, dt);
    const swing = pl.attackTimer > last; last = pl.attackTimer || 0; if (!swing || H.cine.active) return; nSw++; const C = ctx(d), q = d.sp; if (q && q.cut) q.cut(C); d.swing(C, nSw);
    if (q && q.hit) { const L = near(q.R || 14); if (L.length) { spT = 6; q.hit(L, C); } }
  }

  // ══ 特級屬性：每把專武一種，拿在手上就有效 ══
  // 武器的 sp：{ n 名稱, d 說明, R 揮一下算打中多遠以內, cut(C) 出手前, hit(L, C) 打中（L 由近到遠，魔神優先）, atk(H, 對手)→攻擊倍率, guard(傷害, C)→實際傷害（0＝整下擋掉）, hurt() 挨打後, steady 打不退（可以是 getter）, tick(dt, H), hud(攻擊倍率)→[文字, 0~1], off() 收起武器 }
  let spT = 0, spOn = null, spHud = ''; const sp = () => { if (!MO.H) return null; H = MO.H; const w = H.duel ? null : worn(); return w && w.sp ? w.sp : null; }, foe = () => MO.cur() || (H.foe && H.foe.alive ? H.foe : null);
  const spAtk = () => { const q = sp(); return q && q.atk ? q.atk(H, foe()) : 1; }, steady = () => { const q = sp(); return Boolean(q && q.steady); };
  const guard = (d) => { const q = sp(); if (!q) return d; spT = 6; const v = q.guard ? Math.round(q.guard(d, ctx(worn()))) : d; if (v <= 0) return 0; if (q.hurt) q.hurt(); return Math.max(1, v); }; // 回傳 0＝整下擋掉
  function spTick(dt) {
    const q = sp(); if (q !== spOn) { if (spOn && spOn.off) spOn.off(); spOn = q; } if (q && q.tick) q.tick(dt, H); spT -= dt; const e = document.getElementById('sp-hud'); if (!e) return;
    const on = Boolean(q && q.hud && !H.player.dead && !H.cine.active && (spT > 0 || foe())), w = on ? worn() : null, h = on ? q.hud(q.atk ? q.atk(H, foe()) : 1) : null, k = on ? h[0] + Math.round(h[1] * 40) : ''; if (k === spHud) return; spHud = k; e.classList.toggle('hidden', !on); if (!on) return;
    const b = e.querySelector('b'), i = e.querySelector('i'); if (b) b.textContent = h[0]; if (i) i.style.width = `${Math.round(sat(h[1]) * 100)}%`; if (e.style && e.style.setProperty) e.style.setProperty('--c', D.RARITIES[rk(w)].color); e.classList.toggle('full', h[1] >= 1);
  }
  // 行囊卡片上的說明
  const card = (id) => { const d = W[id]; return d ? `<div class="gear-desc gear-sp">${d.sp ? `<b>◆ 特級屬性【${d.sp.n}】</b><span>${d.sp.d}</span>` : ''}<b>◆ 專武招式</b><span>${d.desc}</span></div>` : ''; };
  const ctx = (d) => { const p = H.player.pos, a = H.player.rotY, atk = H.stats().attack; return { H, d, x: p.x, y: p.y, z: p.z, a, atk, near, hurt, freeze, fx, gy, shoot, straight, V, sm, sat, at: H.at, fwd: (k, b = 0) => ({ x: p.x + Math.sin(a + b) * k, z: p.z + Math.cos(a + b) * k }), snd: (k, ...q) => (H.AUDIO.snd ? H.AUDIO.snd(d.el, k, ...q) : H.AUDIO[k] && H.AUDIO[k](...q)), shake: (v) => H.shake(v), area: (x, z, R, k, soft = 1, f) => near(R, 99, x, z).forEach((T) => { hurt(T, atk * k, soft); if (f) f(T); }) }; };

  // ══ 招牌招式 ══
  const run = [], ghosts = {}, cds = () => H.player.msCd || (H.player.msCd = {});
  function ghost(d) { // 法相：第一次用才捏，之後重複使用
    if (!d.ghost || !window.Entities3D || !window.MS3D) return null; const k = d.id; if (ghosts[k]) return ghosts[k]; const f = window.Entities3D[`create${d.ghost.mesh}Mesh`]; if (!f) return null; use(d.el); const md = f(); let av = null, root = md.root; if (!d.ghost.solid) { av = window.MS3D.avatar(md, d.el, d.ghost.z); root = av.root; } root.visible = false; H.scene.add(root); const g = ghosts[k] = { md, av, root, pose: (q) => md.pose(q), o: (v) => { if (av) av.o(v); else root.visible = v > 0.01; }, sync: () => { if (av) av.sync(); } }; return g;
  }
  function cast(id, o = {}) { // o.free：盟友放的，不看冷卻、能量、學過沒
    if (!H) H = MO.H; const d = SK[id], pl = H.player, fr = o.free; if (!d) return false; if (!fr && !H.state.unlockedAbilities.includes(id)) { H.toast(`尚未習得【${d.name}】！（擊敗${d.from}獲得）`, 'warn'); return true; } if (pl.dead || H.cine.active) return true; const c = cds(), cd = fr ? 0 : c[id] || 0; if (cd > 0) { H.toast(`【${d.name}】冷卻中（剩餘 ${cd.toFixed(1)} 秒）`, 'info'); return true; } if (!fr && !H.consume(d.cost)) { H.toast(`能量不足（【${d.name}】需要 ${d.cost} 點能量）`, 'warn'); return true; }
    if (!fr) { c[id] = d.cd; pl.castingTimer = 1; } use(d.el); const T = o.tgt || near(170, 1)[0]; if (o.tgt) T.d = Math.hypot(T.pos.x - pl.pos.x, T.pos.z - pl.pos.z) - (T.radius || 0); if (!fr && T && T.d + (T.radius || 0) > 0.5) pl.rotY = Math.atan2(T.pos.x - pl.pos.x, T.pos.z - pl.pos.z); const C = Object.assign(ctx(d), { t: 0, tgt: T || null, seen: {}, q: [], G: ghost(d) }); const D0 = T ? Math.max(d.minD || 0, T.d + (T.radius || 0)) : d.dist || 40, q = C.fwd(D0); C.tx = q.x; C.tz = q.z; C.ty = T ? T.pos.y : gy(q.x, q.z); C.dist = D0; C.dom = Boolean(H.domain && H.domain.active);
    C.at = (t, fn) => { C.q.push({ t, fn }); }; C.hit = (key, L, k, f) => { const s = C.seen[key] || (C.seen[key] = new Set()); L.forEach((o) => { if (s.has(o.ref)) return; s.add(o.ref); hurt(o, C.atk * k); if (f) f(o); }); }; C.follow = () => { if (C.tgt && C.tgt.ref.alive !== false) { C.tx = C.tgt.pos.x; C.tz = C.tgt.pos.z; } }; C.line = (x, z, a, L, w) => H.targets().filter((o) => { if (o.ref.alive === false || o.ref.gone) return false; const dx = o.pos.x - x, dz = o.pos.z - z, f = dx * Math.sin(a) + dz * Math.cos(a), s = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)), r = Math.min(16, o.radius || 1); return f > -4 - r && f < L + r && s < w + r; }); C.circle = (x, z, R) => near(R, 99, x, z);
    C.keep = {}; C.mesh = (k, name, x, y, z, s = 1) => C.keep[k] || (C.keep[k] = H.mesh(name, V(x, y, z), s)); C.off = (k) => { if (C.keep[k]) { H.rel(C.keep[k]); delete C.keep[k]; } };
    if (o.a !== undefined) { C.a = o.a; C.tx = C.x + Math.sin(C.a) * D0; C.tz = C.z + Math.cos(C.a) * D0; } if (d.cam && !o.nocam) H.setCam(Object.assign({ t: d.dur, far: 1800 }, d.cam)); H.AUDIO.bossCharge(true, d.el); if (H.AUDIO.setHand) H.AUDIO.setHand(d.el); H.text(V(pl.pos.x, pl.pos.y + 4.5, pl.pos.z), o.shout || d.shout || `${d.icon} ${[...d.name].join('・')}！！`, d.col || '#ffe266', 32); if (!fr) fx('heroLightBurst', pl.pos.x, pl.pos.y, pl.pos.z, 0.9, {}); run.push({ d, C }); d.start(C); C.q.sort((a, b) => a.t - b.t); pl.invulnTimer = Math.max(pl.invulnTimer || 0, 0.5); H.hud(); return true;
  }
  const stop = (o) => { o.C.dead = 1; o.C.q.length = 0; if (o.d.end) o.d.end(o.C); Object.keys(o.C.keep).forEach((k) => o.C.off(k)); if (o.C.G) o.C.G.o(0); };
  function clear() { while (run.length) stop(run.pop()); while (fly.length) H.rel(fly.pop().mesh); }
  let lx = 0, lz = 0, prep = 3;
  function tick(dt, el) {
    if (!MO.H) return; H = MO.H; const pl = H.player, c = cds(); for (const k in c) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt); if (pl.dead || Math.hypot(pl.pos.x - lx, pl.pos.z - lz) > 220) clear(); lx = pl.pos.x; lz = pl.pos.z; if (H.duel) { if (run.length || fly.length) clear(); }
    holdTick(dt, el); spTick(dt); for (let i = fly.length - 1; i >= 0; i--) { const o = fly[i]; if (!o) continue; o.t += dt; if ((o.upd || straight)(o, dt) === false) { const k = fly.indexOf(o); if (k >= 0) { H.rel(o.mesh); fly.splice(k, 1); } } } // 打中的瞬間可能觸發過場而整批清掉
    for (let i = run.length - 1; i >= 0; i--) { const o = run[i]; if (!o) continue; const C = o.C; C.t += dt; while (C.q.length && C.q[0].t <= C.t) C.q.shift().fn(); if (C.dead) continue; if (o.d.tick) o.d.tick(C, C.t, dt, el); if (C.dead) continue; if (C.G) C.G.sync(); if (C.t >= o.d.dur) { stop(o); run.splice(run.indexOf(o), 1); } }
    if ((prep -= dt) <= 0) { prep = 1.4; const id = (H.state.abilitySlots || []).find((k) => SK[k] && SK[k].ghost && !ghosts[k]), w = worn(), q = id ? SK[id] : w && w.ghost && !ghosts[w.id] ? w : null; if (q && !run.length && !MO.cur()) { const g = ghost(q); if (g && H.warm) { g.o(0.02); H.warm(g.root); g.root.visible = false; } } } // 裝在技能欄的，趁空檔先把法相捏好
  }
  const api = window.MsGear = { W, SK, weapon, skill, cast, tick, clear, spAtk, guard, steady, ghost, card, worn: () => (MO.H ? (H = MO.H, worn()) : null), cd: (id) => (MO.H ? (MO.H.player.msCd || {})[id] || 0 : 0), ghosts, warm: () => { const o = {}; for (const k in SK) if (SK[k].warm) o[k] = SK[k].warm; return o; }, info: (id, atk) => { const d = SK[id]; return d ? `<div class="ab-extra">${d.info ? d.info(atk) : ''}合計 <strong>${Math.round(atk * d.mult).toLocaleString()} 傷害（${d.mult} 倍基傷）</strong>｜ 冷卻 ${d.cd} 秒</div>` : ''; } }; void api;
})();
