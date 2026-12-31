// 第二部・小隊戰引擎：一關一關打的菁英（世界壁壘起用，三千魔神也用這一套）。
// 菁英跟魔神用同一套招式工具箱（moshen.js 的 kit）：預警圈、彈幕、衝擊環、光束都一樣。
// 規則：一次只准兩三隻同時出手；扣掉三成多的血會「破勢」跪下；剩一隻就來下一波；最後一波是隊長；全滅才開關門。
(() => {
  const M = window.MoShen; if (!M || !M.I) return;
  const { kit, inside, inDom, arena, gy, hzOff, stepMv, stepAct, rnd, sat, sm, ease, wrap, clamp, V } = M.I, PI = Math.PI, TAU = PI * 2, hz = M.hz, hyp = Math.hypot;
  const KD = {}, PK = [], POOL = {}, SEEN = {}; let F = null, ttl = 0, hudT = 0, prepT = 0;
  const H = () => M.H, P = () => M.H.player.pos, NOP = () => {};
  // 詞綴：頭上的名字和腳下的光圈同一個顏色
  const AF = { dun: { n: '護盾', c: 0x7fd0ff, s: '#9fe0ff' }, bao: { n: '爆體', c: 0xffa040, s: '#ffb860' }, ji: { n: '疾行', c: 0x9fffb0, s: '#a8ffb8' }, shi: { n: '噬血', c: 0xff5070, s: '#ff8094' } };

  // ══ 登記 ══
  // 菁英：{ name, title, icon, color, el, els, wc, S, h, hitR, body, zoom 放大, hp, exp, spd, near 出手距離, ring 等候距離, fly, cap 隊長, poise 破勢門檻, mesh, acts:{招}, cycle:[[一階段],[二階段]], tick, draw, hurt, off, hello }
  // 招：同魔神的寫法，另加 w 權重、min／max 距離、cd 冷卻、free 不佔出手名額、ok(b) 能不能用
  function elite(key, d) {
    const E = window.GAME_DATA.ENEMIES; d.key = key; KD[key] = d; Object.keys(d.acts).forEach((k) => { d.acts[k].k = k; });
    E[key] = Object.assign({ id: key, name: d.name, shortName: d.name, title: d.title || '破界先鋒', maxHp: d.hp, damage: d.atk || 120000, exp: d.exp, spiritStones: d.exp * 3, moveSpeed: d.spd || 24, hitR: d.hitR || 1.6, height: d.h || 5, aggroRange: 100, leashRange: 400, attackCooldown: 2, respawnTime: 1e9 }, d.cfg);
    M.defMob(key, Object.assign(window.BiBoss3D ? { mesh: d.mesh } : {}, { ai: 'act', S: d.S || 1, n: d.name })); return d;
  }
  // 一關：{ id, region, name, sub, col, at()→{x,z,R}, face 面向, tok 同時出手上限, waves:[['bi_dao','bi_dao:dun',…], {cap:1,l:[…]}], exp, stones, line 開打台詞, on(first) }
  function pack(d) {
    const n = d.at(), k = Object.assign({ st: 'off', L: [], wi: 0, cd: 0, tokN: 0, off: 0, wt: 0, pend: 0, endT: 0, t: 0 }, d, { x: n.x, z: n.z, R: n.R, tok: d.tok || 2 }); k.W = d.waves.map((w) => (Array.isArray(w) ? { l: w } : w)); k.obj = { k, d: { name: d.name }, cfg: { id: 'pack_' + d.id, hitR: 4, height: 6 }, get hp() { return k.W.length * 100 - k.wi * 100 - 100 * (1 - part(k)); }, get maxHp() { return k.W.length * 100; }, get pos() { const q = lead1(k); return q ? q.pos : P(); }, get alive() { return Boolean(lead1(k)); } }; PK.push(k); return k;
  }
  const part = (k) => { let a = 0, z = 0; k.L.forEach((b) => { if (b.w === k.wi) { z += b.mob.maxHp; if (b.st !== 'die') a += b.mob.hp; } }); return z ? a / z : 1; }, live = (k) => k.L.filter((b) => b.st !== 'die' && b.st !== 'gone'), capOf = (k) => k && k.L.find((b) => b.cap && b.st !== 'die' && b.st !== 'gone'), lead1 = (k) => { const p = P(); return live(k).sort((a, b) => hyp(a.pos.x - p.x, a.pos.z - p.z) - hyp(b.pos.x - p.x, b.pos.z - p.z))[0]; };
  const rec = () => { const r = M.rec(); r.pk = r.pk || {}; return r.pk; }, done = (id) => Boolean(M.H && rec()[id]);

  // ══ 模型池：同一種菁英重複用，死了回池子 ══
  function born(m, key) {
    const d = KD[key], md = m.meshData; if (!md.pose) { md.pose = () => {}; ['hand', 'handL', 'weapon', 'body'].forEach((k) => { if (!md[k]) md[k] = new THREE.Group(); }); } /* 沒有完整繪圖的環境（測試）用替身 */ const b = m.eb = { id: key, key, mob: m, cap: Boolean(d.cap), md, meshData: md, pos: m.pos, cfg: m.cfg, d, home: V(0, 0, 0), R: 100, rotY: 0, pk: null, free: 1, st: 'gone', cd: {}, x: {}, P: {} };
    Object.defineProperty(b, 'hp', { get: () => m.hp, set: (v) => { m.hp = v; } }); Object.defineProperty(b, 'maxHp', { get: () => m.maxHp }); Object.defineProperty(b, 'alive', { get: () => m.alive }); md.root.rotation.order = 'YXZ'; return b;
  }
  function make(key) { const L = POOL[key] = POOL[key] || [], q = PK[0], m = H().mkMob({ x: q ? q.x : 0, z: q ? q.z : 0, v: L.length }, key); born(m, key); m.alive = false; m.respawnTimer = 1e9; H().inScene(m.meshData.root, false); if (H().warm && L.length < 1) H().warm(m.meshData.root); L.push(m); return m; }
  const take = (key) => { const L = POOL[key] || [], m = L.find((q) => q.eb.free) || make(key); m.eb.free = 0; return m; };
  // 每種要準備幾隻：這一波的，加上一波剩下的一隻
  function need(rid) { const N = {}; PK.filter((k) => k.region === rid).forEach((k) => k.W.forEach((w, i) => { const c = {}; w.l.forEach((s) => { const key = s.split(':')[0]; c[key] = (c[key] || 0) + 1; const A = KD[key] && KD[key].adds; if (A) for (const a in A) c[a] = (c[a] || 0) + A[a]; }); if (i && !w.cap) new Set(k.W[i - 1].l.map((s) => s.split(':')[0])).forEach((key) => { c[key] = (c[key] || 0) + 1; }); for (const key in c) N[key] = Math.max(N[key] || 0, c[key]); })); return N; }
  function lack(rid) { const N = need(rid); for (const key in N) if (((POOL[key] || []).length) < N[key]) return key; return null; }
  function prep(rid) { if (!M.H) return; const E = window.MS3D; if (E && E.use) PK.filter((k) => k.region === rid).forEach((k) => k.W.forEach((w) => w.l.forEach((s) => { const d = KD[s.split(':')[0]]; E.use(d.el, ...(d.els || [])); }))); let k, n = 0; while ((k = lack(rid)) && n++ < 60) make(k); }

  // ══ 放上場 ══
  function put(k, spec, x, z, ry, wi) {
    const [key, af] = spec.split(':'), m = take(key), b = m.eb, d = b.d, y = gy(x, z), h = H(); if (window.MS3D && window.MS3D.use) window.MS3D.use(d.el, ...(d.els || []));
    m.alive = true; m.respawnTimer = 0; m.maxHp = d.hp; m.hp = d.hp; m.pos.set(x, y, z); m.home.set(x, y, z); m.iceFreezeTimer = m.rootedTimer = m.slowTimer = m.stunT = m.hitFlash = 0;
    Object.assign(b, { pk: k, R: k.R, rotY: ry, act: null, mv: null, air: 0, gap: rnd(0.4, 1.4), turn: 4, side: Math.random() < 0.5 ? 1 : -1, weak: 0, weakT: 1, stg: 0, stT: 0, ph: 1, v: d.v || 1, af: af || null, sh: 0, x: {}, cd: {}, P: { p: d.wait || 'idle', v: 8, run: 0, kneel: 0, fly: 0, lean: 0, ph: rnd(0, 6) }, st: 'wait', t: 0, last: null, ci: 0, w: wi, fz: 0, dg: false, hideBar: b.cap, T: null, slot: { x, z, ry }, ent: null, tie: 0, bit: af === 'shi' ? bit : null }); b.home.set(k.x, gy(k.x, k.z), k.z);
    if (af === 'dun') { b.sh = b.shM = Math.round(d.hp * 0.35); } if (af === 'ji') b.v *= 1.3; if (af && !b.mark) b.mark = h.mesh('BiMark', V(x, y, z), 1); if (b.mark && b.mark.userData.set) b.mark.userData.set(AF[af].c, (d.hitR || 1.6) + 1.6, af === 'dun' ? d.h : 0);
    const r = b.md.root; r.rotation.set(0, ry, 0); r.scale.setScalar(b.d.zoom || 1); r.position.set(x, y + (d.fly || 0), z); if (d.on) d.on(b); k.L.push(b); return b;
  }
  // 噬血：打中你就回血
  function bit(b) { if (b.st !== 'fight' || b.hp <= 0) return; const v = Math.min(b.maxHp - b.hp, Math.round(b.maxHp * 0.16)); if (v <= 0) return; b.hp += v; H().text(V(b.pos.x, b.pos.y + b.cfg.height + 1, b.pos.z), `🩸 +${v.toLocaleString()}`, AF.shi.s, 18); }
  function gone(b) { const h = H(); drop(b, 1); if (b.d.off) b.d.off(b); if (b.mark) b.mark = h.rel(b.mark); b.st = 'gone'; b.free = 1; b.act = null; b.mob.alive = false; b.mob.respawnTimer = 1e9; h.inScene(b.md.root, false); const r = b.md.root; r.rotation.x = r.rotation.z = 0; r.scale.setScalar(b.d.zoom || 1); }
  // 只收走這一隻的東西；all＝連已經飛出去的也收
  function drop(b, all) { for (let i = hz.length - 1; i >= 0; i--) { const o = hz[i]; if (o.b === b && (all || (o.ty === 'zone' && o.t < o.T) || o.ty === 'beam' || (o.ty === 'shot' && o.wait > 0))) { if (!o.mustEnd) o.end = null; hzOff(o); } } }
  // 招式中途叫幫手：從裂縫跳出來；死了不影響換波的判定以外的事
  function call(b, spec, x, z) { const k = b.pk, p = P(), q = inside(b, x, z, 8), ry = Math.atan2(p.x - q.x, p.z - q.z), m = put(k, spec, q.x, q.z, ry, k.wi); m.st = 'in'; m.t = 0; m.ent = { x: q.x, z: q.z, a: ry }; m.add = b; H().inScene(m.md.root, false); return m; }
  function setup(k) { clearPack(k); const w = k.W[0].l, n = w.length, f = k.face === undefined ? -PI / 2 : k.face, fx = Math.sin(f), fz = Math.cos(f); let a = 0, c = 0; const far = w.filter((s) => (KD[s.split(':')[0]].near || 0) > 20).length, nr = n - far; w.forEach((s) => { const bk = (KD[s.split(':')[0]].near || 0) > 20, i = bk ? c++ : a++, m = bk ? far : nr, o = (i - (m - 1) / 2) * 15, d = bk ? -30 : -8; put(k, s, k.x + fx * d + fz * o, k.z + fz * d - fx * o, f, 0); }); k.wi = 0; k.st = 'idle'; k.pend = 0; k.off = 0; k.endT = 0; k.t = 0; }
  function clearPack(k) { k.L.forEach((b) => { if (b.st !== 'gone') gone(b); }); k.L.length = 0; }
  function begin(k) {
    if (F || M.cur() || k.st !== 'idle') return; const h = H(); F = k; k.st = 'fight'; k.t = 0; k.cd = 0.5; k.L.forEach((b, i) => { if (b.st === 'wait') { b.st = 'fight'; b.gap = 0.6 + i * 0.5; b.P.p = 'roar'; b.stT = 0; } }); M.title(k.name, k.sub || '', k.col || '#ffd8b0'); ttl = 2.8; h.AUDIO.bossCharge(true, 'ruin'); h.shake(1.6); if (k.line) h.toast(k.line, 'warn'); h.bossHud();
  }
  // 後面幾波：從血色裂縫裡跳出來；隊長從天上砸下來
  function wave(k, i) {
    const h = H(), w = k.W[i], p = P(), n = w.l.length; k.wi = i; k.pend = 0; k.cd = 0.6; let a0 = Math.atan2(k.x - p.x, k.z - p.z); if (hyp(k.x - p.x, k.z - p.z) < 14) a0 = h.camCtrl ? h.camCtrl.yaw + PI : 0; let j = 0;
    w.l.forEach((s) => { const d = KD[s.split(':')[0]]; if (d.cap) { const q = inside({ home: V(k.x, 0, k.z), R: k.R, mob: null }, p.x + Math.sin(a0) * 34, p.z + Math.cos(a0) * 34, 26), b = put(k, s, q.x, q.z, a0 + PI, i); b.st = 'drop'; b.t = 0; b.md.root.position.y += 160; H().inScene(b.md.root, false); M.zone(b, { x: q.x, z: q.z, R: 17, T: 1.6, dmg: 170000, why: '從天而降', fx: 'none', mute: 1, sk: 0 }); h.AUDIO.bossCharge(true, d.el); }
      else { const far = (d.near || 0) > 20, a = a0 + (j - (n - 2) / 2) * 0.62 + rnd(-0.12, 0.12), D = far ? rnd(46, 56) : rnd(28, 38), q = inside({ home: V(k.x, 0, k.z), R: k.R, mob: null }, p.x + Math.sin(a) * D, p.z + Math.cos(a) * D, 12), ry = Math.atan2(p.x - q.x, p.z - q.z), b = put(k, s, q.x, q.z, ry, i); j++; b.st = 'in'; b.t = -0.16 * j; b.ent = { x: q.x, z: q.z, a: ry }; h.inScene(b.md.root, false); } });
    h.toast(w.cap ? `${k.icon || '⚔️'} 天上有東西掉下來了！` : `⚔️ 第 ${i + 1}／${k.W.length} 波！`, 'warn'); h.bossHud();
  }
  function reset(k) { clearPack(k); if (F === k) { F = null; } k.st = 'off'; H().bossHud(); }
  function win(k) {
    const h = H(), first = !rec()[k.id], p = P(), pay = first ? 1 : 0.4; rec()[k.id] = (rec()[k.id] || 0) + 1; F = null; k.st = 'done'; clearPack(k); M.title(k.name, k.won || '破關', k.col || '#ffd8b0'); ttl = 3.4; h.AUDIO.bossVictory(); h.shake(2.4); const s = h.stats(), PL = h.player; PL.hp = Math.min(s.maxHp, PL.hp + s.maxHp * 0.4);
    if (k.exp) h.exp(Math.round(k.exp * pay), k.name); if (k.stones) h.stones(Math.round(k.stones * pay), V(p.x, p.y, p.z)); for (let i = 0; i < (first ? 2 : 1); i++) h.orb(V(p.x + rnd(-5, 5), p.y + 1, p.z + rnd(-5, 5))); M.fx('msRing_light', p.x, p.y, p.z, 1.6, { R: 70, h: 4 }); if (k.on) k.on(first); h.save(); h.hud(); h.bossHud();
  }
  const again = (id) => { const k = PK.find((q) => q.id === id); if (!k || F || M.cur()) return false; setup(k); begin(k); return true; };

  // ══ 菁英的一格 ══
  const flash = (b, dt) => { const m = b.mob; if (m.hitFlash > 0) m.hitFlash -= dt; const on = m.hitFlash > 0 ? 1 : 0; if (b.md._fl === on) return; b.md._fl = on; (b.md.flashMaterials || []).forEach((q) => { if (q.baseEi === undefined) q.baseEi = q.emissiveIntensity; q.emissiveIntensity = on ? q.baseEi + 0.5 : q.baseEi; }); };
  function draw(b, dt, el) { const r = b.md.root, d = b.d; if (d.draw) d.draw(b, dt, el); else { r.position.set(b.pos.x, b.pos.y + (d.fly ? d.fly + Math.sin(el * 1.7 + b.slot.x) * 0.25 : 0) + b.air, b.pos.z); r.rotation.y = b.rotY; b.md.pose(Object.assign({ t: el + b.slot.x * 0.13, dt }, b.P)); } flash(b, dt); if (b.mark && b.mark.userData.anim) { b.mark.position.set(b.pos.x, b.pos.y, b.pos.z); b.mark.userData.anim(el, sat(b.sh / (b.shM || 1)), b.air); } }
  const calm = (b) => { b.act = null; b.mv = null; b.air = 0; b.P.lean = 0; b.P.fly = 0; b.P.run = 0; }, stop = (b) => { calm(b); drop(b); };
  function startAct(b, key) {
    const a = b.d.acts[key], h = H(); if (!a) return; b.act = { k: key, a, t: 0, q: [], r: [], len: typeof a.len === 'function' ? a.len(b) : a.len }; b.last = key; b.P.run = 0; b.turn = a.turn === undefined ? 4 : a.turn; b.cd[key] = a.cd || 0; const id = b.key + key; if (!SEEN[id] && a.tip) { SEEN[id] = 1; h.toast(a.tip, 'warn'); }
    h.text(V(b.pos.x, b.pos.y + b.cfg.height + (b.cap ? 4 : 1.4), b.pos.z), `【${a.n}】`, b.d.color || '#ffb0a0', b.cap ? (a.big ? 38 : 28) : 17); a.go(kit(b), b); if (b.act) b.act.q.sort((x, y) => x.t - y.t); if (!b.cap && !a.free) b.pk.cd = rnd(0.4, 0.8); if (b.cap) h.bossHud();
  }
  function endAct(b) { const a = b.act.a; calm(b); b.P.p = 'idle'; b.turn = 3; b.gap = (a.gap === undefined ? (b.cap ? 0.6 : 1.4) : a.gap) * rnd(0.8, 1.25) * (b.af === 'ji' ? 0.6 : 1) * (b.ph > 1 ? 0.75 : 1); if (a.big) weaken(b, b.d.weakT || 4); else if (a.rest) weaken(b, a.rest, 1); if (b.cap) H().bossHud(); }
  function weaken(b, t, quiet) { b.weak = b.weakT = t; b.weakQ = quiet; b.P.p = 'kneel'; b.P.kneel = quiet ? 0.35 : 0.85; b.P.run = 0; if (!quiet) { H().text(V(b.pos.x, b.pos.y + b.cfg.height + 4, b.pos.z), '💫 力竭——傷害 ×1.5！', '#8dffb8', 30); H().AUDIO.bellToll(); } if (b.cap) H().bossHud(); }
  function stagger(b, t = 1.25, txt = '💥 破勢！') { stop(b); b.stT = t; b.P.p = 'kneel'; b.P.kneel = 0.9; H().text(V(b.pos.x, b.pos.y + b.cfg.height + 1.2, b.pos.z), txt, '#8dffb8', 21); M.fx('biBreak', b.pos.x, b.pos.y + b.cfg.height * 0.5, b.pos.z, 0.8, { R: b.cfg.height * 0.9 }); if (H().AUDIO.el) H().AUDIO.el('metal', 'hit', { x: b.pos.x, z: b.pos.z, v: 0.8 }); }
  function phase2(b) { stop(b); b.ph = 2; b.v = (b.d.v || 1) * (b.d.rageV || 1.12); b.ci = 0; H().AUDIO.bossCharge(true, b.d.el); H().shake(2.6); M.fx('msRing_' + b.d.el, b.pos.x, b.pos.y, b.pos.z, 1, { R: 60 }); if (b.d.rage) b.d.rage(b); weaken(b, b.d.rageT || 4); }
  // 隊長照順序出招，小的照權重抽；太遠太近、還在冷卻的都不選
  function pick(b, dist) {
    const A = b.d.acts, ok = (k) => { const a = A[k]; return a && !(b.cd[k] > 0) && !(a.min && dist < a.min) && !(a.max && dist > a.max) && (!a.ok || a.ok(b)); };
    if (b.d.cycle) { const L = b.d.cycle[Math.min(b.ph, b.d.cycle.length) - 1]; for (let n = 0; n < L.length; n++) { const k = L[b.ci++ % L.length]; if (k !== b.last && ok(k)) return k; } return null; }
    const L = Object.keys(A).filter((k) => A[k].w !== 0 && ok(k)), M2 = L.length > 1 ? L.filter((k) => k !== b.last) : L; let s = 0; M2.forEach((k) => { s += A[k].w || 1; }); let r = Math.random() * s; for (const k of M2) { r -= A[k].w || 1; if (r <= 0) return k; } return M2[0] || null;
  }
  function think(b, q, T, dist) {
    const d = b.d, m = b.mob, k = b.pk; b.gap -= q; for (const c in b.cd) if (b.cd[c] > 0) b.cd[c] -= q; b.rotY += clamp(-4.4 * q, 4.4 * q, wrap(T.ang() - b.rotY));
    const go = b.gap <= 0 && !H().player.dead && (b.cap || (k.cd <= 0 && k.tokN < k.tok)), far = (d.near || 9) > 20, want = go || far || b.cap ? d.near || 9 : d.ring || 17, sp = (d.spd || 24) * (m.slowTimer > 0 ? 0.5 : 1); let v = 0, a = b.rotY;
    if (dist > want + (go ? 0 : 3)) { v = sp; b.P.run = 1; b.P.p = 'run'; } else if (dist < want * (far ? 0.6 : 0.62) && !b.cap && !go) { v = sp * 0.55; a += PI; b.P.run = 0.4; b.P.p = 'guard'; } else { v = sp * 0.3; a += b.side * PI / 2; b.P.run = 0.35; b.P.p = 'guard'; if (Math.random() < q * 0.3) b.side *= -1; }
    if (!(m.rootedTimer > 0)) { b.pos.x += Math.sin(a) * v * q; b.pos.z += Math.cos(a) * v * q; b.P.ph += q * v * 0.42 / (d.S || 1); } if (go) { const key = b.next && d.acts[b.next] ? b.next : pick(b, dist); if (key) { b.next = null; startAct(b, key); } }
  }
  const land = (b) => { const h = H(), d = b.d; b.st = 'fight'; b.P.p = 'roar'; b.gap = b.cap ? 1.1 : rnd(0.5, 1.1); b.air = 0; };
  function tick(m, dt, el) {
    const b = m.eb, h = H(); if (!b || b.free || b.st === 'gone') return; const k = b.pk, d = b.d, p = P(), T = kit(b), dom = Boolean(h.domain && h.domain.active), dg = dom && h.dragged(m), dist = T.dist(), show = b.st === 'in' ? b.t > 0.18 : b.st === 'drop' ? b.t > 1.05 : dom ? dg : dist < 520;
    h.inScene(b.md.root, show); if (b.mark) b.mark.visible = show; if (dom && !dg) return;
    if (dg !== b.dg) { b.dg = dg; if (b.st !== 'die') { stop(b); if (b.st === 'in' || b.st === 'drop') land(b); } if (dg && k.st === 'idle') begin(k); }
    ['rootedTimer', 'slowTimer', 'stunT'].forEach((c) => { if (m[c] > 0) m[c] -= dt; }); const cap = b.cap ? 0.8 : 1.6; if (m.iceFreezeTimer > cap) m.iceFreezeTimer = cap;
    if (m.iceFreezeTimer > 0 && !b.cap) { if (!b.fz) { b.fz = 1; if (b.act) stop(b); } flash(b, dt); return; } b.fz = 0; if (b.x.hs > 0) b.x.hs -= dt; const q = dt * b.v * (m.iceFreezeTimer > 0 ? 0.35 : 1) * (b.x.hs > 0 ? 1.28 : 1);
    if (b.st === 'wait') { b.P.p = d.wait || 'idle'; b.P.run = 0; if (hyp(b.pos.x - b.slot.x, b.pos.z - b.slot.z) > 3 && !dg) { b.pos.x = b.slot.x; b.pos.z = b.slot.z; } if (dist < 150) b.rotY += clamp(-1.6 * q, 1.6 * q, wrap(T.ang() - b.rotY)); if (show && !h.player.dead && !h.cine.active && hyp(p.x - k.x, p.z - k.z) < k.R * 0.8) begin(k); }
    else if (b.st === 'in') { b.t += dt; const e = b.ent, u = sat((b.t - 0.2) / 0.6); if (!e.o && b.t > 0) { e.o = 1; M.fx('biTear', e.x, gy(e.x, e.z), e.z, 1.7, { H: b.cfg.height * 1.5, rotY: e.a, seed: b.w * 7 + e.x }); if (h.AUDIO.el) h.AUDIO.el('ruin', 'cast', { x: e.x, z: e.z, v: 0.7 }); } b.P.p = u < 0.72 ? 'leap' : 'slam'; b.air = 6.4 * 4 * u * (1 - u) * (d.fly ? 0.3 : 1); b.pos.x = e.x + Math.sin(e.a) * 11 * u; b.pos.z = e.z + Math.cos(e.a) * 11 * u; if (u >= 1) { land(b); M.fx('msRing_ruin', b.pos.x, b.pos.y, b.pos.z, 0.6, { R: 9 + b.cfg.height, h: 1.6 }); } }
    else if (b.st === 'drop') { b.t += dt; const u = sat((b.t - 1.05) / 0.55); b.P.p = u < 0.9 ? 'slam' : 'slam'; b.air = 170 * (1 - u * u); if (u >= 1) { land(b); h.shake(4); h.AUDIO.bossHeavySlam(d.el); M.fx('msBurst_' + d.el, b.pos.x, b.pos.y, b.pos.z, 1.8, { R: 24 }); M.fx('msRing_' + d.el, b.pos.x, b.pos.y, b.pos.z, 1.2, { R: 70, h: 4 }); M.title(d.name, d.title || '', d.color); ttl = 2.8; if (d.hello) h.toast(`${d.icon} 【${d.name}】${d.hello}`, 'warn'); if (d.enter) d.enter(b); h.bossHud(); } }
    else {
      stepMv(b, q); if (m.stunT > 0 && !b.cap) { if (b.act) stop(b); b.stT = Math.max(b.stT, m.stunT); m.stunT = 0; }
      if (b.stT > 0) { b.stT -= dt; b.P.p = 'kneel'; b.P.kneel = 0.9; b.P.run = 0; if (b.stT <= 0) { b.P.kneel = 0; b.P.p = 'idle'; b.gap = 0.4; } }
      else if (b.act) stepAct(b, q, T, endAct); else if (b.weak > 0) { b.weak -= dt; if (b.weak <= 0) { b.P.kneel = 0; b.P.p = 'idle'; b.gap = 0.3; if (b.cap) h.bossHud(); } } else think(b, q, T, dist);
      if (!(b.mv && b.mv.free) && !b.away) { const c = inside(b, b.pos.x, b.pos.z, 4); b.pos.x = c.x; b.pos.z = c.z; if (!dg && !b.mv) h.world.resolveCollision(b.pos, 1.5); }
    }
    b.pos.y = gy(b.pos.x, b.pos.z, b); if (d.tick) d.tick(b, q, el, T); draw(b, q, el); if (d.body && b.st === 'fight') push(b);
  }
  function push(b) { const p = P(), h = H(), r = b.d.body, dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = hyp(dx, dz); if (d < r && d > 0.01 && p.y - b.pos.y < b.cfg.height * 0.7 && b.air < 3 && !(h.player.dashTimer > 0) && !h.player.dead) { p.x = b.pos.x + dx / d * r; p.z = b.pos.z + dz / d * r; } }
  // 彼此不要疊在一起
  function spread(k, dt) { const L = live(k); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.st !== 'fight' || b.st !== 'fight' || a.dg !== b.dg) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = hyp(dx, dz) || 0.01, r = (a.d.hitR || 1.6) + (b.d.hitR || 1.6) + 2.4; if (d >= r) continue; const f = Math.min(r - d, 14 * dt), wa = a.act || a.cap ? 0 : 1, wb = b.act || b.cap ? 0 : 1, s = wa + wb; if (!s) continue; a.pos.x -= dx / d * f * wa / s; a.pos.z -= dz / d * f * wa / s; b.pos.x += dx / d * f * wb / s; b.pos.z += dz / d * f * wb / s; } }

  // ══ 挨打與倒下（main.js 的 damageMob 會先問這裡；回傳要扣多少，0＝不扣）══
  function hurt(m, dmg) {
    const b = m.eb, h = H(); if (!b) return dmg; const k = b.pk; if (b.free || b.st === 'gone' || b.st === 'die' || b.st === 'drop' || h.cine.active) return 0; if (k !== F) { const p = P(); if (F || M.cur() || k.st !== 'idle' || h.player.dead || hyp(p.x - k.x, p.z - k.z) > k.R + 140) return 0; begin(k); }
    let d = dmg * (b.weak > 0 && !b.weakQ ? 1.5 : b.stT > 0 ? 1.25 : 1) * (b.tie > 0 ? 0.5 : 1); if (b.d.hurt) { d = b.d.hurt(b, d); if (!(d > 0)) return 0; } d = Math.max(1, Math.round(d));
    if (b.sh > 0) { b.sh -= d; m.hitFlash = 0.1; h.AUDIO.hit(false); h.text(V(b.pos.x + rnd(-1, 1), b.pos.y + b.cfg.height * 0.8, b.pos.z), `🛡️ ${d.toLocaleString()}`, AF.dun.s, 16); if (b.sh <= 0) { b.sh = 0; stagger(b, 1.8, '🛡️ 護盾碎了！'); } return 0; }
    if (h.player.dead) return Math.min(d, Math.max(0, m.hp - 1)); if (b.cap && b.ph === 1 && m.hp - d <= m.maxHp * 0.5) { d = Math.max(1, Math.round(m.hp - m.maxHp * 0.5)); phase2(b); } else if (!b.cap && m.hp > d) { b.stg += d; if (b.stg >= m.maxHp * (b.d.poise || 0.34)) { b.stg = 0; if (!(b.stT > 0)) stagger(b); } } if (b.cap) hudT = Math.min(hudT, 0.05); return d;
  }
  function die(m) { // 倒地動畫：小的被打飛炸開，大的跪下崩碎，隊長跪著燒完
    const b = m.eb; if (!b) return false; const p = P(), h = H(), dx = b.pos.x - p.x, dz = b.pos.z - p.z, L = hyp(dx, dz) || 1; stop(b); m.respawnTimer = 1e9; b.st = 'die'; b.t = 0; b.hideBar = true; b.big = b.cfg.height > 9; b.dieT = b.cap ? 2.3 : b.big ? 1.15 : 0.55; b.fl = { x: b.pos.x, z: b.pos.z, dx: dx / L, dz: dz / L, d: b.cap || b.big ? 0 : rnd(8, 14) }; b.P.run = 0; if (b.d.off) b.d.off(b); if (b.mark) b.mark = h.rel(b.mark); if (b.cap) { drop(b, 1); h.AUDIO.bossCharge(false, b.d.el); if (b.d.last) h.toast(`${b.d.icon} ${b.d.last}`, 'info'); } b.rotY = Math.atan2(-dx, -dz);
    if (b.af === 'bao') { const q = inside(b, b.pos.x + dx / L * 10, b.pos.z + dz / L * 10, 4); M.zone(b, { x: q.x, z: q.z, R: 13, T: 1.5, dmg: 170000, why: '爆體', el: 'fire', mustEnd: 1 }); } if (F) F.cd = Math.max(F.cd, 0.4); h.bossHud(); return true;
  }
  function dieTick(b, dt, el) {
    const r = b.md.root, f = b.fl, u = sat((b.t += dt) / b.dieT), h = H(), hh = b.cfg.height; b.P.p = 'kneel'; b.P.kneel = b.cap || b.big ? sm(u * 2) : 0.3; b.pos.x = f.x + f.dx * f.d * ease(u, 2); b.pos.z = f.z + f.dz * f.d * ease(u, 2); b.air = f.d ? 4.2 * 4 * u * (1 - u) : 0; h.inScene(r, true); b.pos.y = gy(b.pos.x, b.pos.z, b); draw(b, dt, el); if (f.d) r.rotation.x = -1.5 * sm(u * 1.3); else if (b.big && !b.cap) r.rotation.x = 0.5 * u * u; if (b.cap) { r.position.x += Math.sin(el * 61) * 0.12 * u; if (Math.floor(b.t / 0.45) !== Math.floor((b.t - dt) / 0.45)) { M.fx('msCast_' + b.d.el, b.pos.x, b.pos.y + hh * 0.45, b.pos.z, 0.6, { s: hh * 0.5 }); h.shake(0.8); } }
    if (u >= 1) { const el2 = b.big && !b.cap ? 'stone' : 'ruin'; M.fx('biBreak', b.pos.x, b.pos.y + hh * 0.45, b.pos.z, 1.1, { R: hh * 1.3 }); if (b.cap || b.big) { M.fx('msBurst_' + (b.cap ? b.d.el : el2), b.pos.x, b.pos.y, b.pos.z, 1.7, { R: b.cap ? 26 : 14 }); h.shake(b.cap ? 4 : 1.6); h.AUDIO.bossHeavySlam(b.cap ? b.d.el : 'stone'); if (b.cap) M.fx('msPillar_' + b.d.el, b.pos.x, b.pos.y, b.pos.z, 1.8, { R: 9, H: 120 }); } else if (h.AUDIO.el) h.AUDIO.el('ruin', 'boom', { x: b.pos.x, z: b.pos.z, v: 0.7 }); gone(b); }
  }

  // ══ 每格：關卡流程 ══
  function update(dt, el) {
    const h = H(); if (!h) return; if (ttl > 0 && (ttl -= dt) <= 0) M.titleOff(); const r = M.here(), p = P(), dom = Boolean(h.domain && h.domain.active); PK.forEach((k) => k.L.forEach((b) => { if (b.st === 'die') dieTick(b, dt, el); }));
    if (!r && !dom) { if (F) reset(F); PK.forEach((k) => { if (k.L.length) { clearPack(k); k.st = 'off'; } }); return; }
    if (r) { let own = false; PK.forEach((k) => { if (k.region !== r.id) { if (k.L.length) { clearPack(k); k.st = 'off'; } return; } own = true; const d = hyp(p.x - k.x, p.z - k.z); if (done(k.id)) { if (k.st === 'off' || k.st === 'idle') { clearPack(k); k.st = 'done'; } } else if (k.st === 'done') k.st = 'off'; else if (k.st === 'off' && !k.wait && d < 640 && (!k.ok || k.ok())) setup(k); else if (k.st === 'idle' && d > 900) { clearPack(k); k.st = 'off'; } }); if (own && (prepT -= dt) <= 0) { prepT = 0.4; const q = lack(r.id); if (q) make(q); } }
    const k = F; if (!k) return; k.t += dt; k.cd -= dt; const A = live(k); k.tokN = A.reduce((n, b) => n + (!b.cap && b.act && !b.act.a.free ? 1 : 0), 0); spread(k, dt); if ((hudT -= dt) <= 0) { hudT = 0.2; h.bossHud(); }
    const PL = h.player, away = !dom && hyp(p.x - k.x, p.z - k.z) > k.R + 110; if (PL.dead || away) { k.off += dt; if (k.off > (PL.dead ? 1.4 : 4)) { if (!PL.dead) h.toast(`🌑 【${k.name}】的破界先鋒退回去整隊了。`, 'info'); reset(k); } return; } k.off = 0;
    if (k.endT > 0) { if ((k.endT -= dt) <= 0) win(k); return; } if (k.L.some((b) => b.st === 'die')) { /* 先把倒地演完 */ if (!A.length) return; }
    const last = k.wi >= k.W.length - 1; if (last) { if (!A.length) { k.endT = 0.9; if (dom && h.endDomain) h.endDomain(); } return; }
    if (!k.pend) { const w = k.W[k.wi + 1]; if (A.length <= (w.cap ? 0 : 1)) { k.pend = 1; k.wt = w.cap ? 1.4 : 0.8; if (dom && h.endDomain && !A.some((b) => b.dg)) h.endDomain(); } } else if (!dom || !A.some((b) => b.dg)) { if ((k.wt -= dt) <= 0) wave(k, k.wi + 1); }
  }

  // ══ 介面 ══
  function hud(tag, name, wrap, cn, cf) {
    const k = F; if (!k) return false; const b = capOf(k), A = live(k), tx = document.getElementById('boss-hp-text'), fl = document.getElementById('boss-hp-fill'); if (b && b.st !== 'drop') { const a = b.act, d = b.d; tag.textContent = b.weak > 0 && !b.weakQ ? '💫 力竭：傷害 ×1.5' : `${d.icon} ${k.name}・${b.ph > 1 ? '第二階段' : d.title}`; name.textContent = d.name; tx.textContent = `${Math.ceil(b.hp).toLocaleString()} / ${b.maxHp.toLocaleString()}`; fl.style.width = `${Math.max(0, b.hp / b.maxHp * 100)}%`; if (wrap) { wrap.classList.remove('hidden'); cn.textContent = a ? `${d.icon} 【${a.a.n}】${a.a.say || ''}` : b.weak > 0 ? (b.weakQ ? '⚔️ 他收招了——快打！' : '💫 撐不住了——全力輸出！') : `${d.icon} ${d.name}正盯著你……`; cf.style.width = a ? `${sat(a.t / (a.a.bar || a.len)) * 100}%` : b.weak > 0 ? `${sat(b.weak / b.weakT) * 100}%` : '100%'; } return true; }
    let a = 0, z = 0; k.L.forEach((q) => { if (q.w === k.wi) { z += q.maxHp; if (q.st !== 'die' && q.st !== 'gone') a += q.hp; } }); tag.textContent = `⚔️ ${k.name}・第 ${k.wi + 1}／${k.W.length} 波`; name.textContent = A.length ? `破界先鋒　還剩 ${A.length} 隻` : k.wi >= k.W.length - 1 ? '關門開了' : '下一波要來了……'; tx.textContent = A.length ? `${Math.ceil(a).toLocaleString()} / ${z.toLocaleString()}` : ''; fl.style.width = `${z ? Math.max(0, a / z * 100) : 0}%`; if (wrap) wrap.classList.add('hidden'); return true;
  }
  function bar(c, m, p) { // 頭上的名字與血條：詞綴有顏色，護盾另外一條，刻度＝破勢的位置
    const b = m.eb, w = b.big || b.cfg.height > 9 ? 128 : 92, h = 7, x = p.x - w / 2, y = p.y, af = AF[b.af], nm = af ? `${b.d.name}・${af.n}` : b.d.name; c.font = '700 13px "Noto Sans TC", sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(0,0,0,0.75)'; c.fillText(nm, p.x + 1, y - 7); c.fillStyle = b.stT > 0 ? '#8dffb8' : af ? af.s : '#ffd9c8'; c.fillText(nm, p.x, y - 8); c.fillStyle = 'rgba(12, 10, 16, 0.88)'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = b.stT > 0 ? '#6fe8a0' : b.tie > 0 ? '#b070ff' : '#e0443c'; c.fillRect(x, y, w * Math.max(0, m.hp / m.maxHp), h); const g = b.d.poise || 0.34; c.fillStyle = 'rgba(0,0,0,0.55)'; for (let u = 1 - g; u > 0.05; u -= g) c.fillRect(x + w * u, y, 1.5, h); if (b.sh > 0) { c.fillStyle = 'rgba(12, 10, 16, 0.88)'; c.fillRect(x - 1, y + h + 1, w + 2, 5); c.fillStyle = AF.dun.s; c.fillRect(x, y + h + 2, w * b.sh / b.shM, 3); }
  }
  const cam = () => { if (!F) return null; const b = capOf(F); if (b && b.st !== 'drop') { const c = b.d.cam || {}; return c[b.act ? b.act.k : ''] || c.idle || [4, 2, 76, 3]; } return [1, 0.6, 74, 2.6]; };
  const api = M.PACK = { KD, PK, POOL, tick, update, hud, cam, hurt, die, prep, begin, setup, reset, again, done, wave, call, put, gone, stagger, weaken, live, stop, get F() { return F; }, music: () => (F ? F.music || 'b_bi' : null), fight: () => (F ? capOf(F) || F.obj : null), resetAll: (min = 0) => { const p = M.H && P(); if (F && hyp(F.x - p.x, F.z - p.z) >= min) reset(F); }, get: (id) => PK.find((k) => k.id === id) };
  Object.assign(M, { elite, pack, mobBar: bar }); M.usePack(api);
})();
