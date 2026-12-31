// 第二部【天外魔神】引擎：地區登記（MSW）、魔神 Boss 共用流程、預警／彈幕／衝擊環／光束、逆大千小怪、壓制力量、過場與題字。
// 各地區的場景與 Boss 在自己的檔案裡登記（can3d.js／can.js…）。main.js 只交出一個橋接物件 H（見 attach），這裡不直接碰 main.js 的變數。
(() => {
  const PI = Math.PI, TAU = PI * 2, clamp = (a, b, v) => Math.max(a, Math.min(b, v)), sat = (v) => clamp(0, 1, v), sm = (v) => { v = sat(v); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t, wrap = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  const ease = (v, n = 3) => 1 - Math.pow(1 - sat(v), n), V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);

  // ══ 地區登記：x ≥ 26000 都歸這裡管；world3d.js 只問 at(x,z) ══
  // { id, name(x,z), x0, x1, x, z, h(x,z) 地面高, clamp(pos, r), mood(x,z), moods, fog 霧密度, far, build(scene)→group（userData.tick(秒,dt,x,y,z)） }
  const RG = [], MSW = window.MSW = { L: RG, moods: {}, wet: {}, add(r) { RG.push(r); Object.assign(MSW.moods, r.moods || {}); Object.assign(MSW.wet, r.wet || {}); return r; }, at(x) { if (!(x >= 26000)) return null; for (const r of RG) if (x < r.x1) return r; return RG[RG.length - 1] || null; }, get: (id) => RG.find((r) => r.id === id) };

  // ══ Boss 登記 ══
  const DEF = {}, IDS = [], B = {}, MOB = {}, SKILL = {}, GO = []; let H = null, S = null, cine = null;
  const define = (d) => { DEF[d.id] = d; IDS.push(d.id); return d; }, defMob = (key, d) => { MOB[key] = d; }, defSkill = (id, d) => { SKILL[id] = d; };
  const P = () => H.player.pos, here = (r) => { const p = P(), q = MSW.at(p.x, p.z); return r ? q && q.id === r : q; };
  const rec = () => { const s = H.state; if (!s.ms || typeof s.ms !== 'object') s.ms = {}; s.ms.d = s.ms.d || {}; s.ms.seen = s.ms.seen || {}; return s.ms; }, beat = (id) => (H ? rec().d[id] || 0 : 0);
  const cur = () => { for (const k of IDS) { const b = B[k]; if (b && b.alive && b.engaged) return b; } return null; };

  // 元素特效是用到才登記；名字帶底線（MsOrb_fire、msBurst_ice）的，第一次用到時自動補登記
  const wrapUse = (h) => { const need = (n, has) => { if (has || !window.MS3D) return; const m = /_([a-z]+)$/.exec(n); if (m && window.MS3D.EL && window.MS3D.EL[m[1]]) window.MS3D.use(m[1]); }, fx = h.fx, mesh = h.mesh; h.fx = (k, ...a) => { const L = window.Entities3D && window.Entities3D._kit && window.Entities3D._kit.EMPRESS_FX; need(k, !L || L[k]); return fx(k, ...a); }; h.mesh = (n, ...a) => { need(n, !window.Entities3D || window.Entities3D[`create${n}Mesh`]); return mesh(n, ...a); }; return h; };
  function attach(h) {
    H = wrapUse(h); IDS.forEach((id) => { const d = DEF[id], r = MSW.get(d.region), n = d.at(r); const b = B[id] = { id, d, cfg: { id, name: d.name, maxHp: d.hp, damage: 20000, hitR: d.hitR || 6, height: d.h || 16, lives: 1 }, home: V(n.x, r.h(n.x, n.z), n.z), pos: V(n.x, r.h(n.x, n.z), n.z), R: n.R, rotY: d.ry || 0, S: d.S || 1, life: 1, hp: d.hp, maxHp: d.hp, alive: true, engaged: false, respawnTimer: 0, hitFlash: 0, state: 'idle', noDrag: d.noDrag || false, md: null, meshData: null }; zero(b); H.LEN['msin:' + id] = d.inLen || 8.5; H.LEN['msout:' + id] = d.outLen || 9; });
    GO.forEach((g) => { H.LEN['msgo:' + g.id] = g.len || 8; }); return api;
  }
  function zero(b) { Object.assign(b, { act: null, next: null, gap: 1.2, ci: 0, mk: 0, ph: 1, v: 1, weak: 0, weakT: 1, lock: 0, air: 0, turn: 3, mv: null, off: 0, P: { p: 'idle', v: 8, run: 0, kneel: 0, fly: 0, lean: 0 }, state: 'idle', iceFreezeTimer: 0, slowTimer: 0, rootedTimer: 0, side: 1, last: null, x: {} }); if (b.d.init) b.d.init(b); }
  function ready(b) { // 第一次靠近才捏模型
    if (b.md || !window.Entities3D || !window.MS3D) return b.md; if (window.MS3D.use) window.MS3D.use(b.d.el, ...(b.d.els || [])); const md = b.d.mesh(); b.md = b.meshData = md; md.root.position.copy(b.pos); md.root.rotation.y = b.rotY; md.root.visible = false; if (H.warm) H.warm(md.root); if (H.AUDIO.need) [b.d.el, ...(b.d.els || [])].forEach((e) => H.AUDIO.need(e)); if (H.warmFx && b.d.warm) H.warmFx(b.d.warm); return md;
  }

  // ══ 場地：平常是主場；被玩家拖進領域就換成領域那塊地 ══
  const inDom = (b) => Boolean(H.domain && H.domain.active && H.domain.arena && H.dragged(b));
  const arena = (b) => { if (inDom(b)) { const a = H.domain.arena; return { x: a.x, z: a.z, y: a.y || 10, R: (a.radius || 78) - 5, dom: 1 }; } return { x: b.home.x, z: b.home.z, y: b.home.y, R: b.R - 4 }; };
  const gy = (x, z, b) => { if (b && inDom(b)) return H.domain.arena.y || 10; return H.world.getHeightAt(x, z); };
  const inside = (b, x, z, m = 0) => { const a = arena(b), dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), R = a.R - m; return d > R ? { x: a.x + dx / d * R, z: a.z + dz / d * R } : { x, z }; };

  // ══ 特效與傷害 ══
  const fx = (k, x, y, z, life = 1.2, o = {}) => H.fx(k, V(x, y, z), life, Object.assign({ ms: 1 }, o));
  const hurt = (d, why, kx, kz, kv) => { if (H.dodge() || H.cine.active) return false; const b = cur(); H.damagePlayer(Math.round(d * (b && b.dmgK ? b.dmgK : 1)), why); if (kv) H.knock(kx, kz, kv); return true; };
  const hz = []; let qi = [], elT = 0; const later = (t, fn) => { qi.push({ t, fn }); };
  const hzOff = (o) => { if (o.off) return; o.off = 1; ['warn', 'mesh', 'mesh2'].forEach((k) => { if (o[k]) o[k] = H.rel(o[k]); }); if (o.e && H.fxList.includes(o.e)) o.e.life = Math.min(o.e.life, o.e.age + 0.12); if (o.end) o.end(o); };
  function clear(keepFx) { hz.forEach((o) => { o.end = null; hzOff(o); }); hz.length = 0; qi.length = 0; if (!keepFx) for (let i = H.fxList.length - 1; i >= 0; i--) if (H.fxList[i].opts.ms) { H.release(H.fxList[i].mesh); H.fxList.splice(i, 1); } }

  // 形狀判定：以 (x,z) 為原點、rot 為 +z 方向
  const hitSh = (o, px, pz, m = 0.4) => { const dx = px - o.x, dz = pz - o.z, d = Math.hypot(dx, dz); if (o.sh === 'l') { const f = dx * Math.sin(o.rot) + dz * Math.cos(o.rot), s = dx * Math.cos(o.rot) - dz * Math.sin(o.rot); return f > -1 && f < o.L && Math.abs(s) < o.w - m * 0.5 + 0.2; } if (o.sh === 'r') return d < o.R - m && d > o.r0 + m; if (o.sh === 'f') { const a = Math.abs(wrap(Math.atan2(dx, dz) - o.rot)); return d < o.R - m && (a < o.a || d < 2); } return d < o.R - m; };
  const EL = () => window.MS3D.EL;
  // 預警區：T 秒後引爆。o：{ sh c|r|l|f, x, z, rot, R, r0, w, L, a, T, dmg, why, el, fx 種類或函式, kb, h 有效高度, track 追蹤到剩幾秒, quiet 不提示, mute, sk 震動, on(中了沒) }
  function zone(b, o) {
    o = Object.assign({ ty: 'zone', sh: 'c', rot: 0, R: 10, r0: 0, w: 4, L: 40, a: 0.6, T: 1, t: 0, dmg: 200000, el: b.d.el, h: 30, kb: 30, sk: 1.4, b }, o); o.y = gy(o.x, o.z, b); const e = EL()[o.el] || EL().blade; if (!o.nowarn) { o.warn = H.mesh('MsWarn', V(o.x, o.y, o.z), 1); o.warn.userData.set({ sh: o.sh, R: o.R, r0: o.r0, w: o.w, L: o.L, a: o.a, c: o.safe ? [0xffffff, 0x40ffb0, 0x00402a] : o.wc || b.d.wc || e.c }); o.warn.rotation.set(0, o.rot, 0); } hz.push(o); return o;
  }
  const BOOM = {
    burst: (o) => fx('msBurst_' + o.el, o.x, o.y, o.z, 1.7, { R: o.R }), pillar: (o) => fx('msPillar_' + o.el, o.x, o.y, o.z, 1.1, { R: o.R * 0.8, H: o.H || 46 }), spike: (o) => fx('msSpike_' + o.el, o.x, o.y, o.z, 1.6, { R: o.R * 0.75, H: o.H || o.R * 1.5 }),
    rift: (o) => fx('msRift_' + o.el, o.x, o.y, o.z, 1.6, { L: o.L, w: o.w * 0.85, rotY: o.rot, sp: o.H }), slash: (o) => fx('msSlash_' + o.el, o.x, o.y + (o.sy || 3), o.z, 0.7, { R: o.R, rotY: o.rot, tilt: o.tilt || 0, pitch: o.pitch || 0, dir: o.dir || 1 }), none: () => {}
  };
  const boom = (o) => { const A = H.AUDIO, l = o.sh === 'l', k = l ? o.L * 0.5 : 0; if (!A.blast || !A.blast(o.el, l ? Math.min(26, o.L * 0.3) : o.sh === 'f' ? o.R * 0.6 : o.R, o.x + Math.sin(o.rot) * k, o.z + Math.cos(o.rot) * k)) A.bossHeavySlam(); }; // 爆炸聲：元素、範圍、方向都跟著預警圈
  function zoneTick(o, dt, px, py, pz) {
    if (o.track !== undefined && o.t < o.T - o.track) { const p = lead(o.b, 0.12), v = (o.tv || 26) * dt, dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (o.sh === 'l' || o.sh === 'f') { if (o.turn) { const w = wrap(Math.atan2(p.x - o.x, p.z - o.z) - o.rot); o.rot += clamp(-o.turn * dt, o.turn * dt, w); } } else if (d > 0.1) { o.x += dx / d * Math.min(v, d); o.z += dz / d * Math.min(v, d); o.y = gy(o.x, o.z, o.b); } }
    if (o.upd) o.upd(o, dt); if (o.warn) { o.warn.position.set(o.x, o.y, o.z); o.warn.rotation.y = o.rot; o.warn.userData.anim(sat(o.t / o.T), o.t, sat(o.t * 6) * (o.dim || 1)); }
    if (!o.cued && !o.quiet && !o.safe && o.t > o.T - 0.38) { o.cued = 1; if (hitSh(o, px, pz, 0)) H.cue(); }
    if (o.t >= o.T) { if (o.warn) o.warn = H.rel(o.warn); const f = typeof o.fx === 'function' ? o.fx : BOOM[o.fx || 'burst']; if (f) f(o); if (!o.mute) boom(o); if (o.sk) H.shake(o.sk); let hit = false; if (o.dmg && hitSh(o, px, pz) && py - o.y < o.h) hit = hurt(o.dmg, `${o.b.d.icon} ${o.b.d.name}・${o.why || '魔神之力'}`, o.sh === 'l' ? px - Math.sin(o.rot) * 10 : o.x, o.sh === 'l' ? pz - Math.cos(o.rot) * 10 : o.z, o.kb); if (o.on) o.on(hit, o); hzOff(o); return true; }
    return false;
  }
  // 飛行物：waveF 劍氣（貼地飛）、orb 光球（可追蹤、可拋物線、落地爆）
  function shot(b, o) {
    o = Object.assign({ ty: 'shot', k: 'Orb', el: b.d.el, t: 0, life: 3, R: 1.6, w: 8, s: 1, dmg: 120000, vy: 0, g: 0, turn: 0, h: 9, b }, o); if (o.y === undefined) o.y = gy(o.x, o.z, b) + (o.k === 'Wave' ? 1.6 : 3); if (o.to) { const dx = o.to.x - o.x, dz = o.to.z - o.z, d = Math.hypot(dx, dz) || 1; o.a = Math.atan2(dx, dz); if (o.g) { o.life = d / o.spd + 0.6; const T = d / o.spd; o.vy = (gy(o.to.x, o.to.z, b) - o.y + 0.5 * o.g * T * T) / T; } else if (o.aimY) o.vy = ((o.to.y === undefined ? P().y + 1.4 : o.to.y) - o.y) / (d / o.spd); }
    o.mesh = H.mesh(o.name || `Ms${o.k}_${o.el}`, V(o.x, o.y, o.z), 1); o.mesh.rotation.order = 'YXZ'; if (o.k === 'Wave') o.mesh.scale.set(o.w, o.ht || 3, o.w * 0.9); else o.mesh.scale.setScalar(o.s); hz.push(o); return o;
  }
  function shotTick(o, dt, px, py, pz) {
    if (o.wait > 0) { o.wait -= dt; if (o.hold) o.hold(o, dt); place(o); if (o.wait <= 0 && o.go) o.go(o); return false; }
    if (o.turn) { const w = wrap(Math.atan2(px - o.x, pz - o.z) - o.a); o.a += clamp(-o.turn * dt, o.turn * dt, w); }
    const x0 = o.x, z0 = o.z, sp = o.spd * (o.acc ? 1 + o.acc * o.t : 1); o.x += Math.sin(o.a) * sp * dt; o.z += Math.cos(o.a) * sp * dt; o.vy -= o.g * dt; o.y += o.vy * dt; const gr = gy(o.x, o.z, o.b); if (o.k === 'Wave') o.y = gr + 1.6; place(o);
    if (!o.done) { const ex = o.x - x0, ez = o.z - z0, L = ex * ex + ez * ez || 1, u = sat(((px - x0) * ex + (pz - z0) * ez) / L), d = Math.hypot(px - x0 - ex * u, pz - z0 - ez * u); let hit; if (o.k === 'Wave') { const f = (px - o.x) * Math.sin(o.a) + (pz - o.z) * Math.cos(o.a), s = (px - o.x) * Math.cos(o.a) - (pz - o.z) * Math.sin(o.a), q = f + s * s / (o.w * 1.4); hit = Math.abs(s) < o.w * 0.92 && q < 2.2 && q > -Math.max(3, sp * dt * 1.4) && py - gr < o.h; } else hit = d < o.R && Math.abs(py + 1.2 - o.y) < o.R + 1.4;
      if (hit && hurt(o.dmg, `${o.b.d.icon} ${o.b.d.name}・${o.why || '劍氣'}`, px - Math.sin(o.a) * 8, pz - Math.cos(o.a) * 8, o.kb === undefined ? 20 : o.kb)) { o.done = 1; if (o.k !== 'Wave') o.t = o.life; } }
    if (o.boom && o.k !== 'Wave' && (o.y < gr + 0.4 || o.t >= o.life)) { o.boom(o, gr); hzOff(o); return true; }
    if (o.t >= o.life || (o.k !== 'Wave' && o.y < gr - 1)) { if (o.k !== 'Wave' && !o.quiet) { fx('msBurst_' + o.el, o.x, Math.max(gr, o.y - 1), o.z, 0.9, { R: o.R * 2.2 }); if (H.AUDIO.el) H.AUDIO.el(o.el, 'hit', { x: o.x, z: o.z, v: 0.75 }); } hzOff(o); return true; } return false;
  }
  const place = (o) => { const m = o.mesh; if (!m) return; m.position.set(o.x, o.y, o.z); m.rotation.set(o.pitch !== undefined ? o.pitch : -Math.atan2(o.vy, o.spd || 1) * (o.k === 'Wave' ? 0 : 1), o.a || 0, o.roll || 0); const v = sat(o.t * 8) * sat((o.life - o.t) * 5); if (m.userData.anim) m.userData.anim(o.t, v); };
  // 墜落物：預警圈＋從天上砸下來
  function fall(b, o) { o = Object.assign({ R: 9, T: 1.15, H: 90, dmg: 180000, el: b.d.el, slant: 0.35 }, o); const g = gy(o.x, o.z, b), m = H.mesh(o.name || 'MsFall_' + o.el, V(o.x, g + o.H, o.z), 1), s = o.s || o.R * 0.55, a = o.sa === undefined ? rnd(0, TAU) : o.sa; m.scale.setScalar(s); const z = zone(b, Object.assign({ fx: 'burst' }, o, { upd: (q) => { const u = sat((q.t - q.T + (o.ft || 0.55)) / (o.ft || 0.55)), k = u * u; m.visible = u > 0; m.position.set(q.x + Math.cos(a) * o.slant * o.H * (1 - k), q.y + o.H * (1 - k), q.z + Math.sin(a) * o.slant * o.H * (1 - k)); if (m.userData.anim) m.userData.anim(q.t, sat(u * 5)); } })); z.mesh = m; return z; }
  // 衝擊環：從 r 擴張到 R；迎面衝刺（無敵）或飛過去就沒事
  function ring(b, o) { o = Object.assign({ ty: 'ring', t: 0, r: 3, R: 90, spd: 42, w: 3.2, h: 5, dmg: 150000, el: b.d.el, b }, o); o.y = gy(o.x, o.z, b); o.life = (o.R - o.r) / o.spd; o.e = fx('msRing_' + o.el, o.x, o.y, o.z, o.life + 0.1, { rad: () => o.r, h: o.vh || 3.6, keep: 1 }); hz.push(o); return o; }
  function ringTick(o, dt, px, py, pz) { const r0 = o.r; o.r += o.spd * dt; const d = Math.hypot(px - o.x, pz - o.z); if (!o.done && d < o.r + 0.5 && d > r0 - o.w && py - o.y < o.h && hurt(o.dmg, `${o.b.d.icon} ${o.b.d.name}・${o.why || '衝擊波'}`, o.x, o.z, 26)) o.done = 1; if (o.r >= o.R) { hzOff(o); return true; } return false; }
  // 光束：src()、dst() 回傳世界座標；w 半寬；on 幾秒後開始有傷害
  function beam(b, o) { o = Object.assign({ ty: 'beam', t: 0, on: 0.6, life: 3, w: 4, tick: 0.4, cd: 0, dmg: 120000, el: b.d.el, b }, o); o.mesh = H.mesh('MsBeam_' + o.el, V(0, -999, 0), 1); hz.push(o); return o; }
  function beamTick(o, dt, px, py, pz) { const A = o.src(o), Z = o.dst(o), live = o.t > o.on, v = live ? sat((o.t - o.on) * 7) * sat((o.life - o.t) * 6) : 0.18 * sat(o.t * 5); o.mesh.userData.set(A, Z, o.w * (live ? 1 : 0.22), v, o.t); o.cd -= dt; if (live && o.cd <= 0) { const ex = Z.x - A.x, ez = Z.z - A.z, L = ex * ex + ez * ez || 1, u = sat(((px - A.x) * ex + (pz - A.z) * ez) / L), d = Math.hypot(px - A.x - ex * u, pz - A.z - ez * u), y = A.y + (Z.y - A.y) * u; if (d < o.w + 0.3 && Math.abs(py + 1 - y) < o.w + 5 && hurt(o.dmg, `${o.b.d.icon} ${o.b.d.name}・${o.why || '光束'}`, 0, 0, 0)) o.cd = o.tick; } if (o.t >= o.life) { hzOff(o); return true; } return false; }
  // 停留的場：每 0.5 秒燒一次
  function field(b, o) { o = Object.assign({ ty: 'field', t: 0, R: 10, life: 6, cd: 0.6, dmg: 40000, el: b.d.el, b }, o); o.y = gy(o.x, o.z, b); o.e = fx('msField_' + o.el, o.x, o.y, o.z, o.life, { R: o.R }); hz.push(o); return o; }
  function fieldTick(o, dt, px, py, pz) { o.cd -= dt; if (o.cd <= 0 && Math.hypot(px - o.x, pz - o.z) < o.R - 0.4 && py - o.y < 8) { if (hurt(o.dmg, `${o.b.d.icon} ${o.b.d.name}・${o.why || '餘燼'}`)) { if (o.slow) H.player.slowDebuffTimer = Math.max(H.player.slowDebuffTimer || 0, o.slow); } o.cd = 0.5; } if (o.t >= o.life) { hzOff(o); return true; } return false; }
  const TK = { zone: zoneTick, shot: shotTick, ring: ringTick, beam: beamTick, field: fieldTick };
  function hazards(dt) { const p = P(); for (let i = hz.length - 1; i >= 0; i--) { const o = hz[i]; if (!o) continue; if (!o.off) { o.t += dt; TK[o.ty](o, dt, p.x, p.y, p.z); if (H.AUDIO.hold && !o.off) { if (o.ty === 'beam') { if (o.t > o.on) H.AUDIO.hold(o.el, 0.9); } else if (o.ty === 'field' && Math.hypot(o.x - p.x, o.z - p.z) < o.R + 26) H.AUDIO.hold(o.el, 0.4); } } if (o.off) { const k = hz.indexOf(o); if (k >= 0) hz.splice(k, 1); } } for (let i = qi.length - 1; i >= 0; i--) { const q = qi[i]; q.t -= dt; if (q.t <= 0) { qi.splice(i, 1); q.fn(); } } }

  const lead = (b, t = 0.35, m = 4) => { const p = P(), v = H.vel; return inside(b, p.x + v.x * t, p.z + v.z * t, m); };

  // ══ 招式工具箱：招式寫成 go(T, b)，用 T.at(秒, 做什麼) 排時間、T.run(起, 迄, 每格做什麼) 連續動作 ══
  const play = (b, k, a) => { const A = H.AUDIO; if (A.snd && b) A.snd(b.d.el, k, ...a); else if (A[k]) A[k](...a); };
  const kit = (b) => { if (b.T) return b.T; const T = b.T = {
    b, at: (t, fn) => b.act && b.act.q.push({ t, fn }), run: (a, z, fn) => b.act && b.act.r.push({ a, z, fn }), later, rnd, V, lerp, sat, sm, ease, wrap,
    get P() { return P(); }, dist: () => Math.hypot(P().x - b.pos.x, P().z - b.pos.z), ang: () => Math.atan2(P().x - b.pos.x, P().z - b.pos.z), lead: (t, m) => lead(b, t, m), in: (x, z, m) => inside(b, x, z, m), A: () => arena(b), gy: (x, z) => gy(x, z, b), f: (d = 1, a = b.rotY) => ({ x: b.pos.x + Math.sin(a) * d, z: b.pos.z + Math.cos(a) * d }),
    pose: (p, v = 10, o) => { b.P.p = p; b.P.v = v; if (o) Object.assign(b.P, o); }, look: (k) => { b.turn = k; }, face: () => { b.rotY = T.ang(); },
    zone: (o) => zone(b, o), shot: (o) => shot(b, o), wave: (o) => shot(b, Object.assign({ k: 'Wave', spd: 70, life: 1.8, why: '劍氣' }, o)), orb: (o) => shot(b, o), fall: (o) => fall(b, o), ring: (o) => ring(b, o), beam: (o) => beam(b, o), field: (o) => field(b, o),
    side: (w = 1.7) => H.camCtrl.yaw + PI + rnd(-w, w), // 閃現用：挑鏡頭對面的方向，不會整個人貼在鏡頭上
    fx: (k, x, y, z, life, o, el = b.d.el) => fx(`ms${k}_${el}`, x, y, z, life, o), raw: fx, hurt, cue: () => H.cue(), shake: (v) => H.shake(v), snd: (k, ...a) => play(b, k, a), text: (s, c = '#ffe0b0', z = 24, y) => H.text(V(b.pos.x, b.pos.y + (y || b.cfg.height + 3), b.pos.z), s, c, z),
    go: (x, z, dur, o = {}) => { const q = o.free ? { x, z } : inside(b, x, z, 6); b.mv = Object.assign({ t: 0, T: dur, x0: b.pos.x, z0: b.pos.z, x1: q.x, z1: q.z, h: 0, e: 2 }, o); }, blink: (x, z) => { const q = inside(b, x, z, 6); fx('msBurst_' + b.d.el, b.pos.x, b.pos.y, b.pos.z, 0.8, { R: 8 }); b.pos.x = q.x; b.pos.z = q.z; b.pos.y = gy(q.x, q.z, b); b.mv = null; fx('msBurst_' + b.d.el, q.x, b.pos.y, q.z, 0.8, { R: 8 }); }
  }; return T; };

  // ══ 流程 ══
  function startAct(b, k) { const a = b.d.acts[k]; if (!a) return; b.act = { k, a, t: 0, q: [], r: [], len: typeof a.len === 'function' ? a.len(b) : a.len }; b.state = k; b.last = k; b.P.run = 0; b.turn = a.turn === undefined ? 4 : a.turn; const sn = b.x.sn = b.x.sn || {}, n = sn[k] = (sn[k] || 0) + 1; if (n < 3 && a.tip) H.toast(a.tip, 'warn'); if (a.big) { H.text(V(b.pos.x, b.pos.y + b.cfg.height + 6, b.pos.z), `【${a.n}】`, b.d.color || '#ffd0a0', 40); } a.go(kit(b), b); b.act.q.sort((x, y) => x.t - y.t); H.bossHud(); }
  function endAct(b) { const a = b.act; b.act = null; b.mv = null; b.air = 0; b.state = 'idle'; b.P.lean = 0; b.P.p = 'idle'; b.turn = 3; b.gap = (a.a.gap === undefined ? 0.55 : a.a.gap) * (b.ph > 1 ? 0.75 : 1); if (a.a.big) { b.lock = 0; weaken(b, b.d.weakT || 5); } else if (a.a.rest) weaken(b, a.a.rest, 1); H.bossHud(); }
  const weaken = (b, t, quiet) => { b.weak = b.weakT = t; b.weakQ = quiet; b.state = 'weak'; b.P.p = 'kneel'; b.P.kneel = quiet ? 0.35 : 0.85; b.P.run = 0; if (!quiet) { H.text(V(b.pos.x, b.pos.y + b.cfg.height + 4, b.pos.z), '💫 力竭——傷害 ×1.5！', '#8dffb8', 32); H.AUDIO.bellToll(); } };
  function cancel(b) { b.act = null; b.mv = null; b.air = 0; b.weak = 0; b.P.kneel = 0; hz.forEach((o) => { o.end = null; hzOff(o); }); hz.length = 0; qi.length = 0; }
  function reset(id) { const b = B[id]; if (!b) return; if (b.engaged || b.act) clear(); if (b.d.off && b.md) b.d.off(b); const e = b.engaged; zero(b); Object.assign(b, { engaged: false, hp: b.maxHp, rotY: b.d.ry || 0, noIntro: false }); b.pos.copy(b.home); if (b.md) { b.md.root.scale.setScalar(1); draw(b, 0.016, elT, 1); } if (b.d.stage) b.d.stage(b, 0); if (e) H.bossHud(); }
  function engage(b) { if (b.engaged || !b.alive) return; ready(b); b.engaged = true; b.gap = 1; H.AUDIO.bossCharge(true, b.d.el); H.shake(2); if (b.d.stage) b.d.stage(b, 1); H.toast(`${b.d.icon} 【${b.d.name}】${b.d.hello || ''}`, 'warn'); H.bossHud(); }
  function meet(b) { if (b.engaged) return; const m = rec(); if (!b.noIntro && !m.seen[b.id] && !H.trial && !H.cine.active) { m.seen[b.id] = 1; H.cineStart('msin:' + b.id); return; } engage(b); }
  const MK = [[0.66, 'big'], [0.33, 'rage']], marks = (b) => b.d.marks || MK;
  function damage(b, dmg, heavy, basic) {
    if (!b.alive || H.cine.active || !b.md) return; if (!b.engaged) { meet(b); if (!b.engaged) return; } if (b.d.shield && b.d.shield(b, dmg, heavy, basic)) return;
    const M = marks(b)[b.mk], lk = M ? Math.round(b.maxHp * M[0]) : 0, d = Math.max(1, Math.round(dmg * (b.weak > 0 && !b.weakQ ? 1.5 : 1) * (b.dk || 1))); b.hp = Math.max(lk, b.hp - d); b.hitFlash = 0.1; H.AUDIO.hit(heavy); const a = b.hitAt || b.pos; H.text(V(a.x + rnd(-3, 3), a.y + 4 + rnd(0, 6), a.z + rnd(-3, 3)), `${heavy ? '💥' : ''}-${d.toLocaleString()}`, b.lock ? '#9aa4b8' : b.weak > 0 && !b.weakQ ? '#ffd860' : heavy ? '#ffe0a0' : '#ffffff', heavy ? 25 : 18); charge(0.006);
    if (H.player.dead) { b.hp = Math.max(b.hp, Math.round(b.maxHp * 0.01)); return; }
    if (M && b.hp <= lk) { b.mk++; b.lock = 1; cancel(b); b.ph = Math.max(b.ph, M[1] === 'rage' ? 2 : b.ph); if (M[1] === 'rage') b.v = b.d.rageV || 1.12; b.state = 'idle'; b.gap = 0.45; b.next = b.d.acts[M[1]] ? M[1] : 'big'; b.P.p = 'roar'; H.AUDIO.bossCharge(true, b.d.el); H.shake(3); fx('msRing_' + b.d.el, b.pos.x, b.pos.y, b.pos.z, 1, { R: 70 }); if (M[1] === 'rage' && b.d.stage) b.d.stage(b, 2); }
    else if (b.hp <= 0) { defeat(b); return; } H.bossHud();
  }
  function defeat(b) { clear(); cancel(b); b.alive = false; b.engaged = false; b.hp = 0; b.respawnTimer = 900; H.AUDIO.bossVictory(); H.cineStart('msout:' + b.id); H.bossHud(); }
  function pick(b) { const c = b.d.cycle, L = typeof c === 'function' ? c(b) : c[Math.min(b.ph, c.length) - 1]; let k = L[b.ci++ % L.length], n = 0; const D = kit(b).dist(); while (n++ < L.length && (!b.d.acts[k] || k === b.last || (b.d.acts[k].min && D < b.d.acts[k].min) || (b.d.acts[k].max && D > b.d.acts[k].max))) k = L[b.ci++ % L.length]; return k; }

  function tick(b, dt, el) {
    const d = b.d, T = kit(b), p = P(), PL = H.player; if (b.hitFlash > 0) b.hitFlash -= dt; ['iceFreezeTimer', 'slowTimer', 'rootedTimer'].forEach((k) => { if (b[k] > 0) b[k] -= dt; });
    if (b.iceFreezeTimer > 1.6) b.iceFreezeTimer = 1.6; const slow = b.iceFreezeTimer > 0 ? 0.35 : b.slowTimer > 0 ? 0.75 : 1, q = dt * slow * b.v, dist = T.dist();
    if (!b.engaged) { b.P.p = d.wait || 'idle'; b.P.run = 0; if (dist < b.R) b.rotY += clamp(-1.4 * q, 1.4 * q, wrap(T.ang() - b.rotY)); if (!PL.dead && !H.cine.active) { const first = !b.noIntro && !rec().seen[b.id] && !H.trial; if (dist < (first ? Math.min(b.R * 0.72, d.see || 110) : d.aggro || 62)) meet(b); } draw(b, q, el); return; }
    { const dm = inDom(b); if (dm !== Boolean(b.dm)) { const k = b.act && b.act.a.big ? b.act.k : null; b.dm = dm; cancel(b); b.state = 'idle'; b.P.p = 'idle'; b.gap = 0.9; if (k) b.next = k; } }
    const A = arena(b), away = Math.hypot(p.x - A.x, p.z - A.z) > A.R + 70 && !A.dom; if (PL.dead || away) { b.off += dt; if (b.off > (PL.dead ? 1.2 : 4)) { if (!PL.dead) H.toast(`${d.icon} 【${d.name}】沒有追上來。離開戰場，他的傷就全好了。`, 'info'); reset(b.id); } if (PL.dead) { draw(b, q, el); return; } } else b.off = 0;
    if (b.mv) { const m = b.mv; m.t += q; const u = sat(m.t / m.T), k = m.e === 1 ? u : m.e === 3 ? u * u : m.e === 4 ? ease(u) : sm(u); b.pos.x = lerp(m.x0, m.x1, k); b.pos.z = lerp(m.z0, m.z1, k); if (m.h) b.air = m.h * 4 * u * (1 - u); if (u >= 1) { b.mv = null; if (m.h) b.air = 0; if (m.on) m.on(); } }
    if (b.act) { const a = b.act; a.t += q; while (b.act === a && a.q.length && a.q[0].t <= a.t) { const f = a.q.shift(); f.fn(); } if (b.act === a) a.r.forEach((r) => { if (a.t >= r.a && (a.t <= r.z || !r.end)) { const u = sat((a.t - r.a) / (r.z - r.a)); r.fn(u, q, a.t); if (u >= 1) r.end = 1; } }); if (b.act === a && b.turn > 0) b.rotY += clamp(-b.turn * q, b.turn * q, wrap(T.ang() - b.rotY)); if (b.act === a && a.t >= a.len) endAct(b); }
    else if (b.weak > 0) { b.weak -= dt; if (b.weak <= 0) { b.P.kneel = 0; b.P.p = 'idle'; b.state = 'idle'; b.gap = 0.35; } }
    else { b.gap -= q; const near = d.near || 20, far = dist > near, w = wrap(T.ang() - b.rotY); b.rotY += clamp(-3.4 * q, 3.4 * q, w); if (!(b.rootedTimer > 0) && !d.still) { const sp = d.spd || 24; if (far) { b.pos.x += Math.sin(b.rotY) * sp * q; b.pos.z += Math.cos(b.rotY) * sp * q; b.P.run = 1; b.P.p = 'run'; } else { const s = b.side, a = b.rotY + s * PI / 2, v = sp * 0.3; b.pos.x += Math.sin(a) * v * q; b.pos.z += Math.cos(a) * v * q; b.P.run = 0.35; b.P.p = 'guard'; } } if (b.next && b.gap <= 0) { const k = b.next; b.next = null; startAct(b, k); } else if (b.gap <= 0 && (dist < (d.reach || 95) || b.gap < -2.5)) { if (Math.random() < 0.5) b.side *= -1; startAct(b, pick(b)); } }
    const c = inside(b, b.pos.x, b.pos.z, d.wall || 4); if (!(b.mv && b.mv.free)) { b.pos.x = c.x; b.pos.z = c.z; } b.pos.y = gy(b.pos.x, b.pos.z, b); if (d.tick) d.tick(b, q, el, T); draw(b, q, el); if (d.push !== 0 && !PL.dead) push(b);
  }
  function push(b) { const p = P(), r = b.d.body || b.cfg.hitR * 0.55, dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = Math.hypot(dx, dz); if (d < r && d > 0.01 && p.y - b.pos.y < b.cfg.height * 0.7 && b.air < 3 && !(H.player.dashTimer > 0)) { p.x = b.pos.x + dx / d * r; p.z = b.pos.z + dz / d * r; } }
  function draw(b, dt, el, snap) { const md = b.md; if (!md) return; if (b.d.draw) { b.d.draw(b, dt, el, snap); } else { md.root.position.set(b.pos.x, b.pos.y + (b.d.fly ? b.d.fly + Math.sin(el * 1.1) * 0.8 : 0) + b.air, b.pos.z); md.root.rotation.y = b.rotY; md.pose(Object.assign({ t: el, dt, snap }, b.P)); } flash(b, md); avTick(b, dt); if (b.d.aura) b.d.aura(b, dt, el); }
  const flash = (b, md) => { const on = b.hitFlash > 0 ? 1 : 0; if (md._fl === on) return; md._fl = on; (md.flashMaterials || []).forEach((m) => { if (m.baseEi === undefined) m.baseEi = m.emissiveIntensity; m.emissiveIntensity = on ? m.baseEi + 0.45 : m.baseEi; }); };
  // 法相：第二階段起，身後站著一尊放大的虛影，跟著他的每個動作
  function avTick(b, dt) { const want = b.avOn && b.engaged ? 1 : 0; b.avV = b.avV || 0; b.avV += (want - b.avV) * Math.min(1, dt * 2.4); if (!b.av) { if (!want) return; b.av = window.MS3D.avatar(b.md, b.d.el); b.av.root.userData.noAv = 1; H.scene.add(b.av.root); } b.av.o(b.avV * (b.avK || 0.8)); if (b.avV < 0.01) return; const s = b.avS || 2.6, k = b.avB === undefined ? 0.42 : b.avB, r = b.md.root; b.av.root.position.set(r.position.x - Math.sin(b.rotY) * b.cfg.height * k, b.pos.y + (b.avY || 0), r.position.z - Math.cos(b.rotY) * b.cfg.height * k); b.av.root.rotation.y = r.rotation.y; b.av.root.scale.setScalar(s * (0.9 + 0.1 * b.avV)); b.av.sync(); }

  // ══ 逆大千小怪：同一套骨架，三種打法＋精英 ══
  // def：{ mesh(i)→md, ai:'melee|range|slam|elite', n 招名, ... }，數值在 data.js ENEMIES
  function mobTick(m, dt, el) {
    const D = MOB[m.enemyKey], c = m.cfg, p = P(), PL = H.player, md = m.meshData, dx = p.x - m.pos.x, dz = p.z - m.pos.z, dist = Math.hypot(dx, dz) || 1, dom = H.domain && H.domain.active, show = dist < 240 && Boolean(here()) || Boolean(dom && dist < 160); H.inScene(md.root, show); if (!show) { if (m.warn) m.warn = H.rel(m.warn); return; }
    if (m.hitFlash > 0) m.hitFlash -= dt; if (md.neg) md.neg.fx.uHit.value = Math.max(0, m.hitFlash > 0 ? 1 : md.neg.fx.uHit.value - dt * 6); if (m.iceFreezeTimer > 0) return; ['rootedTimer', 'slowTimer', 'attackCd', 'stunT'].forEach((k) => { if (m[k] > 0) m[k] -= dt; });
    m.st = m.st || 'idle'; m.stT = (m.stT || 0) + dt; m.ph = m.ph || Math.random() * 6; m.side = m.side || (Math.random() < 0.5 ? 1 : -1); const go = (q) => { m.st = q; m.stT = 0; m.did = 0; if (m.warn) m.warn = H.rel(m.warn); }, slow = m.slowTimer > 0 ? 0.5 : 1, want = Math.atan2(dx, dz), hd = Math.hypot(m.pos.x - m.home.x, m.pos.z - m.home.z), O = m.pose = m.pose || {}; O.t = el + m.home.x * 0.13; O.dt = dt; O.run = 0; O.p = 'idle';
    const face = (a, q) => { m.rotY += clamp(-q * dt, q * dt, wrap(a - m.rotY)); }, step = (v, a = m.rotY) => { if (m.rootedTimer > 0) return; m.pos.x += Math.sin(a) * v * slow * dt; m.pos.z += Math.cos(a) * v * slow * dt; H.world.resolveCollision(m.pos, 1.5); m.ph += dt * v * 0.42 / (D.S || 1); O.run = Math.min(1, v / 12); };
    const hunt = !PL.dead && !H.cine.active && !(dom && dist > 160) && dist < (m.hp < m.maxHp ? c.aggroRange * 1.7 : c.aggroRange) && hd < c.leashRange; m.y = m.y || 0;
    if (m.stunT > 0) { O.p = 'kneel'; O.kneel = 0.8; } else { O.kneel = 0;
      if (m.st === 'idle') { if (hunt) go('hunt'); else { m.wt = (m.wt || 0) - dt; if (m.wt <= 0) { const a = Math.random() * TAU; m.tx = m.home.x + Math.cos(a) * 14; m.tz = m.home.z + Math.sin(a) * 14; m.wt = 4 + Math.random() * 6; } const px = m.tx - m.pos.x, pz = m.tz - m.pos.z; if (Math.hypot(px, pz) > 2) { face(Math.atan2(px, pz), 2); step(4); O.p = 'run'; } } }
      else if (m.st === 'hunt') { face(want, 5); const near = D.near || 9; if (!hunt) { m.tx = m.home.x; m.tz = m.home.z; m.wt = 8; go('idle'); } else if (dist > near) { step(c.moveSpeed); O.p = 'run'; } else { O.p = 'guard'; step(c.moveSpeed * 0.3, m.rotY + m.side * PI / 2); if (m.attackCd <= 0 && Math.abs(wrap(want - m.rotY)) < 0.4) { m.side *= -1; m.ai = Array.isArray(D.ai) ? D.ai[Math.floor(Math.random() * D.ai.length)] : D.ai; go('atk'); } } }
      else if (m.st === 'atk') AI[m.ai](m, D, c, dt, { O, face, step, go, want, dist, dx, dz }); }
    m.pos.y = dom ? Math.max(m.pos.y, H.world.getHeightAt(m.pos.x, m.pos.z)) : H.world.getHeightAt(m.pos.x, m.pos.z); md.root.position.set(m.pos.x, m.pos.y + (D.fly ? D.fly + Math.sin(O.t * 1.8) * 0.2 : 0) + m.y, m.pos.z); md.root.rotation.y = m.rotY; O.ph = m.ph; O.walk = O.run; md.pose(O);
  }
  const mWarn = (m, o) => { m.warn = H.mesh('MsWarn', V(o.x, H.world.getHeightAt(o.x, o.z), o.z), 1); m.warn.userData.set(Object.assign({ c: EL().neg.c }, o)); m.warn.rotation.set(0, o.rot || 0, 0); m.wo = Object.assign({ a: 0.6, rot: 0 }, o); }, mHit = (m, c, why, kv = 24) => { const p = P(), o = m.wo; if (o && hitSh(o, p.x, p.z) && p.y - m.pos.y < 14) { if (!H.dodge()) { H.damagePlayer(Math.round(c.damage * (m.dk || 1)), why); if (kv) H.knock(m.pos.x, m.pos.z, kv); } } };
  const mDone = (m, c, go) => { m.attackCd = c.attackCooldown * (0.8 + Math.random() * 0.5); go('hunt'); };
  const AI = {
    melee(m, D, c, dt, u) { // 衝上來一刀
      const w = D.w || 0.72, R = D.R || 11; if (m.stT < w) { u.O.p = 'high'; u.O.v = 14; if (m.stT < w - 0.2) u.face(u.want, 6); if (!m.warn) mWarn(m, { sh: 'f', x: m.pos.x, z: m.pos.z, R, a: 0.85, rot: m.rotY }); m.warn.position.set(m.pos.x, m.pos.y, m.pos.z); m.warn.rotation.y = m.rotY; Object.assign(m.wo, { x: m.pos.x, z: m.pos.z, rot: m.rotY }); m.warn.userData.anim(m.stT / w, m.stT, 1); }
      else { if (!m.did) { m.did = 1; m.warn = H.rel(m.warn); H.fx('msSlash_neg', V(m.pos.x, m.pos.y + 2.4 * (D.S || 1), m.pos.z), 0.55, { R: R * 0.95, rotY: m.rotY, tilt: m.side * 0.5, dir: m.side, ms: 1 }); H.AUDIO.swordWave('neg'); mHit(m, c, `🌑 ${c.name}・${D.n}`); } u.O.p = 'chop'; u.O.v = 26; if (m.stT < w + 0.16) u.step(26); if (m.stT > w + 0.75) mDone(m, c, u.go); } },
    range(m, D, c, dt, u) { // 三發逆相劍氣
      u.face(u.want, 6); u.O.p = m.stT < 0.55 ? 'call' : 'cast'; for (let i = 0; i < 3; i++) if (m.did === i && m.stT > 0.6 + i * 0.28) { m.did++; const p = P(), b = mobBoss(m, c), d = u.dist, t = d / c.swordSpeed * 0.7; shot(b, { k: 'Orb', el: 'neg', x: m.pos.x, z: m.pos.z, y: m.pos.y + 3.4, to: { x: p.x + H.vel.x * t, z: p.z + H.vel.z * t }, aimY: 1, spd: c.swordSpeed, s: 0.8, R: 1.7, dmg: c.damage, why: D.n, life: 2.2 }); H.AUDIO.swordWave(); } if (m.stT > 1.9) mDone(m, c, u.go); },
    dash(m, D, c, dt, u) { // 衝刺撕咬
      const w = 0.7; if (m.stT < w) { u.O.crouch = sm(m.stT / 0.35); u.O.p = 'draw'; if (m.stT < 0.48) { u.face(u.want, 7); m.dir = m.rotY; } if (!m.warn) mWarn(m, { sh: 'l', x: m.pos.x, z: m.pos.z, L: c.dashLength, w: 3.6, rot: m.dir }); m.warn.position.set(m.pos.x, m.pos.y, m.pos.z); m.warn.rotation.y = m.dir; m.warn.userData.anim(m.stT / w, m.stT, 1); } else { if (m.warn) { m.warn = H.rel(m.warn); m.run = 0; H.AUDIO.dash(); } const q = c.dashSpeed * dt; if (m.run < c.dashLength) { m.run += q; m.pos.x += Math.sin(m.dir) * q; m.pos.z += Math.cos(m.dir) * q; H.world.resolveCollision(m.pos, 1.5); u.O.run = 1.2; u.O.p = 'thrust'; m.ph += dt * 17; if (!m.did && u.dist < 4.6 && !H.dodge()) { m.did = 1; H.damagePlayer(c.damage, `🌑 ${c.name}・${D.n}`); H.knock(m.pos.x - Math.sin(m.dir) * 6, m.pos.z - Math.cos(m.dir) * 6, 26); } } else if (m.stT > w + 1.1) mDone(m, c, u.go); } },
    slam(m, D, c, dt, u) { // 對準腳下砸
      const w = D.w || 1.05, R = D.R || 13; if (m.stT < w) { u.O.p = 'call2'; u.face(u.want, 4); if (!m.warn) { const p = P(); mWarn(m, { sh: 'c', x: p.x + H.vel.x * 0.4, z: p.z + H.vel.z * 0.4, R }); H.text(V(m.pos.x, m.pos.y + (c.height || 5) + 1, m.pos.z), `【${D.n}】`, '#c8a0ff', 20); } m.warn.userData.anim(m.stT / w, m.stT, 1); } else { if (!m.did) { m.did = 1; m.warn = H.rel(m.warn); const o = m.wo, y = H.world.getHeightAt(o.x, o.z); H.fx(D.fx || 'msSpike_neg', V(o.x, y, o.z), 1.3, { R: R * 0.8, H: R * 1.1, ms: 1 }); H.AUDIO.bossHeavySlam(); H.shake(0.8); mHit(m, c, `🌑 ${c.name}・${D.n}`, 30); } u.O.p = 'slam'; if (m.stT > w + 0.8) mDone(m, c, u.go); } }
  };
  AI.elite = AI.melee; const mbC = {}, mobBoss = (m, c) => mbC[m.enemyKey] || (mbC[m.enemyKey] = { d: { el: 'neg', icon: '🌑', name: c.name }, home: m.home });

  // ══ 壓制力量：Z 上鎖／解放，X 換程度 ══
  const LV = [null, { n: '封五成', k: 1, atk: 0.5, hp: 0.75, re: 1.5, sp: 1 }, { n: '封八成', k: 2, atk: 0.2, hp: 0.5, re: 2.5, sp: 2 }, { n: '封到底', k: 3, atk: 0.05, hp: 0.25, re: 5, sp: 4 }];
  const SE = { lv: 0, pick: 1, c: 0, v: 0, buff: 0, bk: 1, cd: 0, mesh: null }; const sealNow = () => LV[SE.lv], sealOk = () => H && !H.trial && !H.duel;
  const charge = (v) => { if (SE.lv && SE.c < 1) { SE.c = Math.min(1, SE.c + v * LV[SE.lv].sp); if (SE.c >= 1) { H.toast(`⛓️ 蓄勢已滿！${kZ()}！`, 'gold'); H.AUDIO.bellToll(); } } };
  const kZ = () => (window.GameTouch && window.GameTouch.on ? '點【解放】' : '按 Z'), kU = () => (window.GameTouch && window.GameTouch.on ? '點【壓制】上鎖' : '按 Z 上鎖');
  function sealKey(k) { // 'E'＝上鎖／解放、'Q'＝換程度（實際按鍵是 Z、X，見 main.js）；有處理就回傳 true
    if (!H || H.player.dead || H.cine.active) return false; if (!sealOk()) { H.toast('⛓️ 這裡不能壓制力量。', 'info'); return true; }
    if (k === 'Q') { if (SE.lv) { H.toast(`⛓️ 先${kZ()}，才能換程度。`, 'info'); return true; } SE.pick = SE.pick % 3 + 1; const q = LV[SE.pick]; H.toast(`⛓️ 壓制程度：【${q.n}】攻擊剩 ${Math.round(q.atk * 100)}%、血量剩 ${Math.round(q.hp * 100)}%，經驗靈石 ×${q.re}，蓄勢 ×${q.sp}（${kU()}）`, 'info'); return true; }
    if (SE.lv) { unseal(); return true; } if (SE.cd > 0) return true; const s0 = H.stats().maxHp, r = H.player.hp / s0; SE.lv = SE.pick; SE.c = 0; SE.buff = 0; const q = LV[SE.lv]; H.player.hp = Math.max(1, Math.round(H.stats().maxHp * r)); if (window.MS3D && !SE.mesh) SE.mesh = H.mesh('MsSeal', P(), 1); H.AUDIO.bossCharge(false); H.AUDIO.bellToll(); H.shake(1.2); H.toast(`⛓️ 【壓制力量・${q.n}】你把修為鎖了起來。邊打邊蓄勢，${kZ()}一口氣放出來！（經驗靈石 ×${q.re}）`, 'gold'); H.hud(); return true;
  }
  function unseal(quiet) {
    const q = LV[SE.lv]; if (!q) return; const c = SE.c, r = H.player.hp / H.stats().maxHp; SE.lv = 0; SE.c = 0; SE.cd = 0.8; H.player.hp = Math.max(1, Math.round(H.stats().maxHp * r)); H.hud(); if (quiet) { if (SE.mesh) SE.mesh = H.rel(SE.mesh); return; }
    const p = P(), R = 45 + 60 * c; SE.bk = 1 + 0.6 * c; SE.buff = c > 0.15 ? 12 : 0; H.fx('msUnseal', V(p.x, p.y, p.z), 1.9, { R, k: c, keep: 1 }); H.AUDIO.shackleBreak(); H.AUDIO.bossHeavySlam('light'); H.shake(2 + 4 * c); H.player.invulnTimer = Math.max(H.player.invulnTimer || 0, 0.7); const A = H.stats().attack, D = A * (8 + 40 * c); H.targets().forEach((t) => { const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z); if (d < R + (t.radius || 1)) { t.hit(Math.round(D * (1 - 0.35 * d / R)), true); if (!t.isBoss && t.ref) t.ref.stunT = 2.5; } }); H.toast(c > 0.15 ? `💥 【解放】力量全數歸位！${SE.buff} 秒內攻擊 +${Math.round((SE.bk - 1) * 100)}%` : '⛓️ 鎖鏈解開了。蓄勢越滿，解放越強。', c > 0.15 ? 'gold' : 'info');
  }
  function sealTick(dt, el) {
    if (SE.cd > 0) SE.cd -= dt; if (SE.buff > 0) { SE.buff -= dt; if (SE.buff <= 0) H.hud(); } if (SE.lv && (!sealOk() || H.player.dead)) unseal(true); SE.v += ((SE.lv ? 1 : 0) - SE.v) * Math.min(1, dt * 7); if (SE.lv && !SE.mesh && window.MS3D) SE.mesh = H.mesh('MsSeal', P(), 1);
    if (SE.mesh) { if (!SE.lv && SE.v < 0.03) { SE.mesh = H.rel(SE.mesh); } else { const p = P(); SE.mesh.position.set(p.x, p.y, p.z); SE.mesh.visible = !H.cine.active; SE.mesh.userData.anim(el, SE.v, SE.c, SE.lv ? LV[SE.lv].k : 3); } }
    const e = document.getElementById('seal-hud'); if (e) { const on = SE.lv > 0 || SE.buff > 0; if (e._on !== on) { e._on = on; e.classList.toggle('hidden', !on); } if (on) { const a = e.querySelector('b'), i = e.querySelector('i'), t = SE.lv ? `⛓️ ${LV[SE.lv].n}　蓄勢 ${Math.round(SE.c * 100)}%` : `💥 解放中　${SE.buff.toFixed(0)} 秒`; if (a && a.textContent !== t) a.textContent = t; if (i) i.style.width = `${Math.round((SE.lv ? SE.c : SE.buff / 12) * 100)}%`; e.classList.toggle('full', SE.lv > 0 && SE.c >= 1); } }
  }
  // 給 getComputedStats 用
  const statMul = () => { const g = window.MsGear && window.MsGear.spAtk ? window.MsGear.spAtk() : 1, s = SE.lv ? { atk: LV[SE.lv].atk, hp: LV[SE.lv].hp } : SE.buff > 0 ? { atk: SE.bk, hp: 1 } : null; return g === 1 ? s : { atk: (s ? s.atk : 1) * g, hp: s ? s.hp : 1 }; }, reward = () => (SE.lv ? LV[SE.lv].re : SE.buff > 0 ? 1.5 : 1);

  // ══ 過場：msin:<Boss> 登場、msout:<Boss> 倒下、msgo:<地區> 抵達 ══
  // 鏡頭用關鍵影格：[秒, 方位角, 距離, 高, 看向的高度, 1＝直接切]，以 C.o 為中心，方位角 0＝在他正前方
  const title = (big, sub, col = '#ffd8b0') => { let e = document.getElementById('ms-title'); if (!e) { if (!document.body || !document.body.appendChild) return; e = document.createElement('div'); e.id = 'ms-title'; document.body.appendChild(e); } e.className = ''; e.innerHTML = `<div class="t1" style="color:${col}">${[...big].map((c, i) => `<span style="animation-delay:${(i * 0.13).toFixed(2)}s">${c}</span>`).join('')}</div><div class="t2">${sub}</div>`; void e.offsetWidth; e.className = 'on'; }, titleOff = () => { const e = document.getElementById('ms-title'); if (e) e.className = ''; };
  function cineStart(kind) {
    const [k, id] = kind.split(':'); titleOff(); elT = H.el; if (k === 'msgo') { const g = GO.find((q) => q.id === id); cine = { k, id, g, C: camKit(), step: 0 }; H.clean(); if (g.start) g.start(cine.C); return; }
    const b = B[id]; ready(b); clear(); cine = { k, id, b, C: camKit(b), step: 0 }; H.clean(); b.act = null; b.mv = null; b.weak = 0; b.air = 0; Object.assign(b.P, { p: 'idle', run: 0, kneel: 0, lean: 0, fly: 0 });
    const p = P(), h = b.home, fr = b.d.ry || 0, D = b.d.stand || 46; if (k === 'msout' && inDom(b) && H.endDomain) H.endDomain(); b.pos.copy(b.home); b.rotY = fr; if (!H.player.dead) { p.set(h.x + Math.sin(fr) * D, 0, h.z + Math.cos(fr) * D); p.y = H.world.getHeightAt(p.x, p.z); H.player.rotY = fr + PI; H.camCtrl.yaw = fr; if (H.player.meshData) { H.player.meshData.root.position.copy(p); H.player.meshData.root.rotation.y = H.player.rotY; } if (H.world.refreshVisibility) H.world.refreshVisibility(p); } H.inScene(b.md.root, true); b.md.root.visible = true; if (b.d.stage) b.d.stage(b, k === 'msin' ? 1 : 3); draw(b, 0.016, H.el, 1); const f = k === 'msin' ? b.d.inStart : b.d.outStart; if (f) f(cine.C, b);
  }
  const camKit = (b) => { const o = b ? V(b.home.x, b.home.y, b.home.z) : V(P().x, P().y, P().z), C = { o, ry: b ? b.d.ry || 0 : 0, b, H, fx, V, lerp, sat, sm, ease, title, n: 0, evs: [], ev: (t, fn) => { C.evs.push({ t, fn }); }, text: (s) => H.cineText(s), snd: (k, ...a) => play(b, k, a), shake: (v) => H.shake(v), pose: (p, v, q) => { Object.assign(b.P, { p, v: v || 8 }, q); },
    cam: (t, K) => { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const a = K[i], z = K[i + 1], c = H.camera; let q; if (!z || z[5]) { const s = z ? z[0] - a[0] : 6, u = (t - a[0]) / s; q = a.map((v, j) => (j ? v : 0)); q[1] += u * 0.12; } else { const u = sm((t - a[0]) / (z[0] - a[0])); q = a.map((v, j) => lerp(v, z[j] === undefined ? v : z[j], u)); } const an = C.ry + q[1], j = Math.min(3, H.camCtrl.shakeIntensity || 0) * 0.35; c.position.set(C.o.x + Math.sin(an) * q[2] + rnd(-j, j), C.o.y + q[3] + rnd(-j, j), C.o.z + Math.cos(an) * q[2] + rnd(-j, j)); const g = H.world.getHeightAt(c.position.x, c.position.z) + 1.2; if (c.position.y < g) c.position.y = g; c.lookAt(C.o.x + (C.lx || 0), C.o.y + q[4], C.o.z + (C.lz || 0)); } }; return C; };
  function cineFrame(kind, t, dt, el) {
    const c = cine; if (!c) return; elT = el; if (window.MS3D) { window.MS3D.tick(el); window.MS3D.seeMe(null); } H.camCtrl.shakeIntensity = Math.max(0, (H.camCtrl.shakeIntensity || 0) - dt * 3.2); const C = c.C; C.evs.sort((a, b) => a.t - b.t); while (C.evs.length && C.evs[0].t <= t) C.evs.shift().fn(); hazards(dt); if (c.k === 'msgo') { H.black(t < 0.8 ? 1 - sm(t / 0.8) : 0); if (c.g.frame) c.g.frame(C, t, dt, el); return; }
    const b = c.b, d = b.d; if (c.k === 'msin') { if (d.inFrame) d.inFrame(C, t, dt, el, b); C.cam(t, d.inCam || [[0, 0.5, 60, 8, 12], [3, 0.1, 42, 6, 13], [5.6, -0.5, 26, 5, 15]]); } else { if (d.outFrame) d.outFrame(C, t, dt, el, b); else outDefault(C, t, b); C.cam(t, d.outCam || [[0, 0.4, 40, 8, 10], [4, -0.3, 30, 5, 7], [d.outLen || 9, -0.6, 44, 16, 6]]); }
    b.pos.y = gy(b.pos.x, b.pos.z); draw(b, dt, el);
  }
  const outDefault = (C, t, b) => { b.P.p = t > 0.4 ? 'kneel' : 'roar'; b.P.kneel = sm((t - 0.4) / 0.8) * 0.9; if (b.neg !== undefined) b.neg = 0; };
  function cineEnd(kind) {
    const c = cine; cine = null; titleOff(); if (!c) return; if (c.k === 'msgo') { H.black(0); if (c.g.end) c.g.end(); H.bossHud(); return; } const b = c.b; clear(); if (H.world.snapMood) H.world.snapMood();
    if (c.k === 'msin') { if (b.d.inEnd) b.d.inEnd(b); engage(b); return; } if (b.d.outEnd) b.d.outEnd(b); if (b.d.off) b.d.off(b); H.inScene(b.md.root, false); b.md.root.scale.setScalar(1); if (b.av) b.av.o(0); b.avV = 0; b.avOn = 0; if (b.d.stage) b.d.stage(b, 0); if (!H.trial) win(b); H.bossHud();
  }
  function win(b) {
    const m = rec(), first = !m.d[b.id], w = b.d.win || {}; m.d[b.id] = (m.d[b.id] || 0) + 1; H.fill(); if (w.exp) H.exp(w.exp, b.d.name); if (w.stones) H.stones(w.stones, b.home); for (let i = 0; i < 3; i++) H.orb(V(b.home.x + rnd(-6, 6), b.home.y + 1, b.home.z + rnd(-6, 6)));
    if (first && w.weapon) H.giveWeapon(w.weapon); if (first && w.skill) H.unlock(w.skill, true); H.toast(`🏆 擊敗【${b.d.name}】！${first && w.text ? w.text : `獲得 ${(w.exp || 0).toLocaleString()} 經驗`}`, 'gold'); const g = first && w.weapon && window.MsGear && window.MsGear.W[w.weapon]; if (g && g.sp) H.toast(`◆ ${window.GAME_DATA.RARITIES[window.GAME_DATA.createMsWeapon(g.id).rarity].name}【${g.name}】特級屬性・${g.sp.n}：${g.sp.d}`, 'gold'); if (w.on) w.on(first); H.save(); H.hud(); if (first) H.refresh();
  }

  // ══ 每格 ══
  let prepT = 0, foot = null, footV = 0;
  function footTick(dt, el) { const b = cur(), on = b && !H.player.dead && !H.cine.active && window.MS3D; footV += ((on ? 1 : 0) - footV) * Math.min(1, dt * 5); if (!foot) { if (!on) return; foot = H.mesh('MsFoot', P(), 1); } if (footV < 0.02) { foot = H.rel(foot); return; } const p = P(), a = b ? b.hitAt || b.pos : p; foot.position.set(p.x, gy(p.x, p.z), p.z); foot.visible = !H.cine.active; foot.userData.anim(el, footV, Math.atan2(a.x - p.x, a.z - p.z), b ? Math.hypot(a.x - p.x, a.z - p.z) - (b.hitRad || b.cfg.hitR) : 0); }
  function update(dt, el) { // 正常遊玩時每格呼叫（過場、暫停時不呼叫）
    if (!H) return; elT = el; if (window.MS3D) window.MS3D.tick(el); sealTick(dt, el); footTick(dt, el); if (window.MS3D) window.MS3D.seeMe(H.camera, P(), Boolean(here() || cur()) && !H.player.dead); const r = here(); if (r || cur()) {
      if (r && (prepT -= dt) <= 0) { prepT = 0.5; const L = IDS.filter((k) => DEF[k].region === r.id && B[k].alive && !B[k].md); if (L.length) { const p = P(); L.sort((a, b) => B[a].home.distanceTo(p) - B[b].home.distanceTo(p)); if (B[L[0]].home.distanceTo(p) < 1200) ready(B[L[0]]); } }
      for (const k of IDS) { const b = B[k]; if (!b.alive) { b.respawnTimer -= dt; if (b.respawnTimer <= 0) { b.alive = true; reset(k); } continue; } if (!b.md) continue; const p = P(), d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z), vis = b.engaged || d < (b.d.seeR || 620); H.inScene(b.md.root, vis); if (vis) tick(b, dt, el); } }
    if (r && r.tick && r.group) r.tick(dt, el); hazards(dt * (cur() && !(cur().act) ? 1 : hzV())); GO.forEach((g) => { if (g.tick) g.tick(dt, el); });
  }
  const hzV = () => { const b = cur(); return b ? b.v * (b.iceFreezeTimer > 0 ? 0.35 : b.slowTimer > 0 ? 0.75 : 1) : 1; };
  const targets = (L) => { if (!H) return; const p = P(); for (const k of IDS) { const b = B[k]; if (!b.alive || !b.md || b.gone) continue; const a = b.hitAt || b.pos; if (!b.engaged && Math.hypot(a.x - p.x, a.z - p.z) > 420) continue; L.push({ pos: a, ref: b, isBoss: true, radius: b.hitRad || b.cfg.hitR, hit: (d, v = true, basic) => damage(b, d, v, basic), atk: 20000 }); } };
  const hud = (tag, name, wrap, cn, cf) => { const b = cur(); if (!b) return false; const d = b.d, a = b.act; tag.textContent = b.lock ? '🔒 鎖血：撐過這一招' : b.weak > 0 && !b.weakQ ? '💫 力竭：傷害 ×1.5' : b.ph > 1 ? `${d.icon} 第二階段・${d.rageName || '魔神法相'}` : `${d.icon} ${d.title}`; name.textContent = d.name; document.getElementById('boss-hp-text').textContent = `${Math.ceil(b.hp).toLocaleString()} / ${b.maxHp.toLocaleString()}`; document.getElementById('boss-hp-fill').style.width = `${Math.max(0, b.hp / b.maxHp * 100)}%`; if (wrap) { wrap.classList.remove('hidden'); cn.textContent = a ? `${d.icon} 【${a.a.n}】${a.a.say || ''}` : b.weak > 0 ? (b.weakQ ? '⚔️ 他收招了——快打！' : '💫 他撐不住了——全力輸出！') : `${d.icon} ${d.name}正盯著你……`; cf.style.width = a ? `${sat(a.t / (a.a.bar || a.len)) * 100}%` : b.weak > 0 ? `${sat(b.weak / b.weakT) * 100}%` : '100%'; } return true; };
  const cam = () => { const b = cur(); if (b) { const c = b.d.cam || {}, q = c[b.state] || c.idle || [30, 8, 74, 3], k = b.d.camK || 0.4; return k === 1 ? q : [q[0] * k, q[1] * (0.35 + k * 0.6), q[2] - (1 - k) * 24, q[3] > 6 && k < 0.7 ? 6 + (q[3] - 6) * 0.38 : q[3]]; } const r = here(); return r ? r.cam || [15, 4, 70, 1] : null; };

  const api = window.MoShen = { attach, define, defMob, defSkill, DEF, IDS, B, MOB, SKILL, GO, boss: (id) => B[id] || null, reset, ready, update, hazards, clear, targets, damage, hud, cam, cur, here, mobTick, sealKey, unseal, SE, LV, statMul, reward, sealNow, charge, cineStart, cineFrame, cineEnd, beat, rec, zone, shot, fall, ring, beam, field, fx, hz, title, titleOff, wrap, music: () => { const b = cur(); return b ? b.d.music || 'b_doom' : null; }, resetAll: (min = 0) => { const p = H && P(); IDS.forEach((k) => { const b = B[k]; if (b && b.alive && b.engaged && Math.hypot(b.home.x - p.x, b.home.z - p.z) >= min) reset(k); }); }, get H() { return H; } };
})();
