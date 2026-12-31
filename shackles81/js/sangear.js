// 第二部・終章【混沌・天外】：三千魔神的專武與絕學（共用流程在 msgear.js；道具與特效沿用 sanfx3d.js、出手時那位魔神會以法相現身）。
(() => {
  const MG = window.MsGear, MO = window.MoShen, M = window.MS3D, SB = window.SanBoss3D, F3 = window.Figures3D, W3 = window.MSWorld, K = window.Entities3D && window.Entities3D._kit, X = K && K.fx2; if (!MG || !MO) return;
  const PI = Math.PI, TAU = PI * 2, sat = (v) => Math.max(0, Math.min(1, v)), sm = (v) => { v = sat(v); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t, ez = (v, n = 3) => 1 - Math.pow(1 - sat(v), n), fade = (t, life, a = 0.3, z = 0.4) => sat(t / a) * sat((life - t) / z), hs = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const ok = Boolean(M && M.arms && SB && W3 && window.SanFx3D && K && X && K._efx && THREE.Matrix4), MOB = Boolean(X && X.MOB), G3 = () => new THREE.Group(), none = () => G3(), FR = '附近有敵人會自動瞄準。';
  // 場上的大道具：自己動、時間到自己收
  const prop = (C, name, life, upd, s = 1) => { const o = C.shoot(name, { x: C.x, y: C.y, z: C.z, life, scale: s, upd: (q, dt) => { upd(q.mesh, Math.min(q.t, life), dt, q); return q.t < life && !q.off; } }); upd(o.mesh, 0, 0.001, o); return o; };
  const at = (C, r, d, s = 0) => ({ x: C.tx + Math.sin(r) * d + Math.cos(r) * s, z: C.tz + Math.cos(r) * d - Math.sin(r) * s }), foes = (C, R) => C.circle(C.tx, C.tz, R), boom = (C, n = 1) => { for (let i = 0; i < n; i++) C.snd('bossHeavySlam'); };
  const loom = (C, d, side, y, s, p) => { const g = C.G; if (!g) return null; const q = at(C, C.a, d, side); C.lx = q.x; C.lz = q.z; C.ly = C.gy(C.tx, C.tz) + y; g.root.position.set(q.x, C.ly, q.z); g.root.rotation.y = Math.atan2(C.x - q.x, C.z - q.z); g.root.scale.setScalar(s); g.pose({ p, snap: 1, t: 0 }); return g; }; // 法相：聳立在敵人背後，面對玩家
  const show = (C, t, end, v = 1.1) => { if (C.G) C.G.o(v * sm(t / 0.4) * (1 - sm((t - end) / 0.7))); }, pose = (C, p, v, el, dt) => { if (C.G) C.G.pose({ p, v, t: el, dt }); };
  const drag = (C, R, v, dt) => foes(C, R).forEach((T) => { if (T.isBoss || T.ref.noDrag) return; const dx = C.tx - T.pos.x, dz = C.tz - T.pos.z, d = Math.hypot(dx, dz); if (d > 3) { const k = Math.min(d, v * dt); T.pos.x += dx / d * k; T.pos.z += dz / d * k; T.ref.stunT = 0.3; } });
  // 武器零件
  const arms = (k, fn, wm) => { const g = G3(), o = M.arms(k, fn, wm, 1, null); g.add(o); g.userData.mat = o.userData.mat; return g; };
  const part3 = (p, key, fn, mat, q = 1.2) => { const m = SB.piece(p, 'g_' + key, fn, mat, 1, q, 0.0006); return m; };
  // 立在刀面上的東西（齒輪、圓盤）：法線朝 +x；回傳會轉的那一層
  const face = (p, x, y, z) => { const a = G3(), b = G3(); a.position.set(x, y, z); a.rotation.y = PI / 2; a.add(b); p.add(a); return b; };
  const FX3 = window.SanFx3D || {}, { rails, line3 } = FX3;

  // ══════════ 殘時：一根折斷的時針。每一劍，半秒前的你都會再砍一次 ══════════
  const GOLD = 0xe8b458, GOLD1 = 0xfff0c4, BRZ = 0x5c3a18, SAND = 0xffdf9c;
  const RW = { cd: 0, hist: [], tt: 0, st: 0 }, RCD = 60, EC = { md: null, R: null, ck: 0, t: 0, q: [], sd: 1 };
  const echo = (dt, H) => { // 記下自己每一格的動作，半秒之後讓影子再做一次
    EC.t += dt; const md = H.player.meshData; if (!ok || !M.recorder || !md || !md.root || !md.root.traverse) return; EC.ck -= dt; if (EC.R && (EC.md !== md || (EC.ck <= 0 && !EC.R.ok))) { EC.R.G.forEach((g) => H.scene.remove(g.root)); EC.R = null; } if (EC.ck <= 0) EC.ck = 1.5;
    if (!EC.R) { EC.md = md; EC.R = M.recorder(md, ['time'], { z: 1, max: 90 }); EC.R.G.forEach((g) => { g.o(0); H.scene.add(g.root); ['c0', 'c1', 'c2'].forEach((k, j) => g.u[k].value.set([0xfff8e0, 0xffc050, 0x6a3c08][j])); }); }
    EC.R.rec(EC.t); const g = EC.R.G[0], q = EC.q; while (q.length && EC.t - q[0].t > 1.05) q.shift(); const o = q.find((e) => EC.t - e.t > 0.40), v = o ? sm((EC.t - o.t - 0.40) / 0.08) * (1 - sm((EC.t - o.t - 0.78) / 0.27)) : 0; if (v < 0.02 || H.cine.active) { g.o(0); return; }
    EC.R.play(g, EC.t - 0.45); g.root.position.x += o.x; g.root.position.z += o.z; g.o(v * 0.95);
  };
  const lethal = (d, C) => { // 致命傷：把時間倒回三秒前
    const p = C.H.player, mx = C.H.stats().maxHp; if (RW.cd > 0 || p.hp > d) return d; let h = 0; RW.hist.forEach((q) => { h = Math.max(h, q); }); RW.cd = RCD; RW.st = 1.2; p.hp = Math.round(Math.min(mx, Math.max(mx * 0.5, h))); p.invulnTimer = Math.max(p.invulnTimer || 0, 2); if (C.H.stopWorld && !C.H.trial) C.H.stopWorld(1.1);
    C.fx('saDial', C.x, C.y, C.z, 1.5, { R: 17, dir: -1, n: 3 }); C.fx('msRing_time', C.x, C.y, C.z, 1.0, { R: 40, h: 4 }); C.H.text(C.V(C.x, C.y + 6.6, C.z), '⏪ 倒流！那一下沒有發生過', '#ffe9b0', 36); C.snd('bellToll'); C.snd('bossCharge', true); C.shake(2.4); C.H.hud(); return 0;
  };
  const SP_SHI = {
    n: '倒流', R: 14, d: `受到致命傷的那一刻，時間倒回三秒前：那一下沒有發生過，血量回到那時候（至少一半），全世界停住 1 秒讓你喘口氣。每 ${RCD} 秒一次！`,
    guard: lethal, off() { EC.q.length = 0; if (EC.R) EC.R.G.forEach((g) => g.o(0)); }, hud: () => (RW.cd > 0 ? [`倒流　${Math.ceil(RW.cd)} 秒`, 1 - RW.cd / RCD] : ['倒流　可以救你一命', 1]),
    tick(dt, H) { const p = H.player; RW.cd = Math.max(0, RW.cd - dt); if ((RW.tt -= dt) <= 0) { RW.tt = 0.25; RW.hist.push(p.hp); if (RW.hist.length > 12) RW.hist.shift(); } echo(dt, H); }
  };
  const again = (C, n) => { // 半秒後的那一刀
    const s = (EC.sd = -EC.sd), T = C.near(16, 1)[0], a = C.a, ox = Math.cos(a) * 2.1 * s - Math.sin(a) * 0.5, oz = -Math.sin(a) * 2.1 * s - Math.cos(a) * 0.5, x = C.x, y = C.y, z = C.z; EC.q.push({ t: EC.t, x: ox, z: oz }); void T;
    C.at(0.47, () => { C.fx('msSlash_time', x + ox, y + 1.6, z + oz, 0.5, { R: 8.5, rotY: a, tilt: s * (n % 2 ? 0.55 : -0.35), dir: s }); C.snd('swordWave'); C.near(15, 8, x, z).forEach((q) => C.hurt(q, C.atk * 0.5, 1)); });
  };
  MG.weapon({ id: 'san_shi', sp: SP_SHI, name: '殘時', bonus: 460, from: '時辰道人', el: 'time', slash: [0xffc860, 0xfffbe8], scale: 2.5, desc: '一根折斷的時針。你揮的每一劍，半秒前的你都會從旁邊再砍一次（0.5 倍基傷）；每第六劍「整點」，天上落下一根大時針，把敵人釘在地上（半徑 18 公尺、2.8 倍基傷）！',
    build: ok ? () => {
      const RZ = 0.245, g = arms('psshi', (b, m, q) => {
        M.hilt(b, m, 0.20, 0.0165, 0x2a1c30, GOLD); for (let i = 0; i < 6; i++) m.ring(0, 0, -0.17 + i * 0.045, [1, 0, 0], [0, 1, 0.2], 0.0195, 0.0032, i % 2 ? BRZ : GOLD, { n: 18, seg: 5 });
        // 護手：立起來的一圈鐘面，十二道刻度
        const ax = [0, 1, 0], az = [0, 0, 1]; m.ring(0, 0, RZ, ax, az, 0.108, 0.0105, GOLD, { n: 64, seg: 9 }); m.ring(0, 0, RZ, ax, az, 0.086, 0.0042, BRZ, { n: 60, seg: 6 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a), big = i % 3 === 0; q.loft([[0, c * 0.088, RZ + s * 0.088, 0.0095, big ? 0.0042 : 0.0024, SAND], [0, c * 0.104, RZ + s * 0.104, 0.0095, big ? 0.0042 : 0.0024, 0xfff6dc]], { seg: 5, sub: 1 }); if (big) m.tuft([0, c * 0.112, RZ + s * 0.112], [0, c * 0.150, RZ + s * 0.150], 0.011, GOLD, GOLD1); }
        m.loft([[0, 0, 0.08, 0.018, 0.018, GOLD], [0, 0, 0.15, 0.011, 0.013, BRZ], [0, 0, 0.33, 0.011, 0.015, GOLD], [0, 0, 0.37, 0.014, 0.030, GOLD1]], { seg: 10, sub: 4 });
        // 針身：鏤空的葉形
        const Wo = line3([[0.34, 0.016], [0.52, 0.098], [0.70, 0.072], [0.98, 0.022]]), Wi = line3([[0.34, 0.004], [0.42, 0.040], [0.53, 0.066], [0.70, 0.044], [0.92, 0.006], [0.98, 0.002]]); rails(m, 0.35, 0.985, Wo, Wi, 0.0115, GOLD1, GOLD, 54); q.surf(40, 2, (u, v) => { const z = 0.385 + u * 0.53; return [0, (v * 2 - 1) * Wi(z) * 0.30 * (0.7 + 0.3 * Math.sin(u * 40)), z, u > 0.5 ? 0xffffff : SAND]; });
        // 月牙
        m.surf(46, 9, (u, v) => { const a = lerp(-2.35, 2.35, u), k = Math.pow(Math.max(0, Math.cos(a / 2.35 * PI / 2)), 0.6), r = 0.0165 * k + 0.0008, w = v * TAU, R = 0.054 + Math.cos(w) * r; return [Math.sin(w) * r * 0.75, Math.sin(a) * R, 1.036 - Math.cos(a) * R, Math.cos(w) > 0.4 ? GOLD1 : GOLD, 1]; }); q.orb(0, 0, 1.036, 0.015, 0.015, 0.015, 0xfff8e4, 14);
        // 針尖：斷成兩截，前半截還連著
        rails(m, 1.082, 1.232, line3([[1.08, 0.014], [1.13, 0.036], [1.24, 0.025]]), () => 0, 0.0095, GOLD1, GOLD, 16, 0); m.rock(0, 0.004, 1.236, 0.010, 0.023, 0.012, BRZ, 4, 0.5); q.orb(0, 0, 1.240, 0.006, 0.015, 0.008, 0xffffff, 8);
        // 劍尾：小沙漏的架子
        for (const s of [-1, 1]) m.loft([[0, 0, -0.262 + s * 0.058 - 0.005, 0.034, 0.034, GOLD], [0, 0, -0.262 + s * 0.058 + 0.005, 0.034, 0.034, GOLD1]], { seg: 20, sub: 1 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; m.loft([[Math.cos(a) * 0.029, Math.sin(a) * 0.029, -0.318, 0.0034, 0.0034, GOLD], [Math.cos(a) * 0.029, Math.sin(a) * 0.029, -0.206, 0.0034, 0.0034, GOLD]], { seg: 6, sub: 2 }); } q.loft([[0, 0, -0.316, 0.021, 0.021, SAND], [0, 0, -0.292, 0.017, 0.017, SAND], [0, 0, -0.264, 0.0025, 0.0025, 0xffffff], [0, 0, -0.232, 0.013, 0.013, SAND], [0, 0, -0.224, 0.013, 0.013, SAND]], { seg: 14, sub: 3 });
        void az;
      }, { metal: 0.92, rough: 0.22, ns: 9, bump: 0.004, vary: 0.28, env: 0.95, rim: 1.1, rimC: 0xffdc90, emissive: 0x6a3a06, ei: 0.34 }), mt = g.userData.mat, A = g.userData.A = { cog: [], t: 0 };
      const gl = part3(g, 'shi_gl', (b) => b.surf(24, 18, (u, v) => { const a = u * TAU, y = v * 2 - 1, r = 0.006 + 0.022 * Math.pow(Math.abs(y), 0.75); return [Math.cos(a) * r, Math.sin(a) * r, -0.262 + y * 0.054, 0xffffff]; }), SB.glassM(0xffecc8, { o: 1.3 })); gl.castShadow = false;
      [[0.245, 0, 0.056, 16, 0.9], [0.468, 0.004, 0.034, 11, -1.5], [0.538, -0.018, 0.026, 9, 2.0], [0.600, 0.012, 0.021, 8, -2.4]].forEach(([z, y, R, n, w], i) => { const f = face(g, 0, y, z); part3(f, 'shi_cog' + i, (b) => SB.cog(b, 0, 0, 0, R, n, 0.0062, i % 2 ? 0xc07a34 : GOLD, GOLD1, i ? 4 : 6), mt, 1); A.cog.push([f, w]); });
      // 斷掉的針尖、停在半空的碎片
      const tip = A.tip = G3(); g.add(tip); part3(tip, 'shi_tip', (b) => { rails(b, 0, 0.225, line3([[0, 0.022], [0.05, 0.025], [0.225, 0.0004]]), () => 0, 0.0085, GOLD1, GOLD, 18, 1); b.rock(0, -0.003, -0.002, 0.009, 0.020, 0.012, BRZ, 9, 0.5); }, mt); tip.position.set(0, 0, 1.272); A.sh = []; for (let i = 0; i < 5; i++) { const q = G3(); g.add(q); part3(q, 'shi_sh' + i, (b) => b.rock(0, 0, 0, 0.004 + 0.003 * hs(i, 1), 0.008 + 0.007 * hs(i, 2), 0.007 + 0.006 * hs(i, 3), i % 2 ? GOLD1 : GOLD, 20 + i, 0.5), mt, 1); A.sh.push(q); }
      const f = K._efx(); g.add(f.g); const s0 = A.s0 = f.sprite(0xffd890, 0.0, 0.3); s0.position.set(0, 0, 1.036); A.s1 = f.sprite(0xffc060, 0.0, 0.2); A.s1.position.set(0, 0, 1.255); A.gr = X.part(f, { m: 'line', k: 'dot', n: MOB ? 12 : 26, c: [0xfff4d0, 0xffa838], life: 1.1, loop: 1, size: 0.016, spd: 0.0, in: 0.2, out: 0.6 }, f.g); A.gr.position.set(0, 0, 0.36); A.gr.sh(0.02, 0.05, 0.95); return g;
    } : none,
    anim(o, el, sw, dt) { const A = o.userData.A; if (!A) return; A.k = Math.max((A.k || 0) - dt * 2.4, sw ? 1 : 0); A.t += dt * (1 + 9 * A.k); A.cog.forEach(([f, w]) => { f.rotation.z = A.t * w; }); const b = Math.sin(el * 1.7); A.tip.position.set(0.004 * Math.sin(el * 1.1), 0.010 * b, 1.272 + 0.012 * Math.sin(el * 0.9)); A.tip.rotation.set(0.10 * b, 0.04 * b, 0); A.sh.forEach((q, i) => { const a = el * (0.5 + 0.2 * i) + i * 1.9, r = 0.030 + 0.012 * Math.sin(el + i); q.position.set(Math.cos(a) * r * 0.6, Math.sin(a) * r, 1.252 + (i - 2) * 0.013); q.rotation.set(a * 1.3, a, 0); }); A.s0.material.opacity = 0.30 + 0.14 * Math.sin(el * 3) + 0.4 * A.k; A.s1.material.opacity = 0.24 + 0.4 * A.k; A.gr.at(el, 0.75); },
    swing(C, n) {
      again(C, n); if (n % 6) return; const T = C.near(64, 1)[0], q = T ? T.pos : C.fwd(14), x = q.x, z = q.z, y = C.gy(x, z); C.snd('bellToll'); C.fx('saDial', x, y, z, 1.0, { R: 18, dir: 1, n: 1 });
      C.at(0.34, () => { C.fx('saSlam', x, y, z, 1.6, { R: 18, S: 34, rotY: C.a }); }); C.at(0.44, () => { C.fx('msBurst_time', x, y, z, 1.3, { R: 18 }); C.shake(3.2); C.snd('bossHeavySlam'); C.area(x, z, 18, 2.8, 1, (o) => C.freeze(o, 1)); });
    } });

  // ══ 時停：老道人舉起沙漏，世界停下來。這幾秒裡你打的每一下，最後一起算 ══
  MG.skill({ id: 'ms_shi', name: '時停', icon: '⏳', from: '時辰道人', cat: '三千魔神・時間', el: 'time', cost: 1500, cd: 75, mult: 58, dur: 6.2, col: '#ffe9b0', shout: '⏳ 時・停！！', minD: 24, dist: 44, cam: { d: 38, h: 14, f: 82, up: 19 }, warm: ['msBurst_time', 'msRing_time', 'msPillar_time', 'msSlash_time', 'saDial', 'saSlam', 'saShatter', 'SanStop', 'SanNeedle', 'SanNeedleM', 'SanGlass', 'SanDial'], ghost: { mesh: 'SanShi', z: 1 }, info: () => '全世界停住 3.6 秒（你照常打，停住時的傷害最後一起爆開），十二根時針各 2 倍、沙漏傾倒 34 倍，',
    desc: '擊敗時辰道人習得！時辰道人的法相舉起沙漏，全世界停住 3.6 秒，只有你能動：這段時間你打中的每一下都會記在帳上，時間一恢復全部一起爆開。同時十二根時針懸在敵人四周，最後一起刺下，沙漏整座砸落，合計 58 倍基礎傷害。' + FR + '冷卻 75 秒。',
    start(C) {
      const S0 = 0.55, SL = 3.6, S1 = S0 + SL; C.g0 = C.gy(C.tx, C.tz); C.S1 = S1; loom(C, 54, 0, -6, 2.3, 'spread'); C.snd('bossCharge', true); C.nd = [];
      C.fx('saDial', C.tx, C.g0, C.tz, 1.4, { R: 60, dir: 1, n: 2 });
      C.at(S0, () => { if (C.H.stopWorld) C.H.stopWorld(SL); C.snd('bellToll'); C.shake(3); prop(C, 'SanStop', 1.2, (m, t) => { m.position.set(C.x, C.y, C.z); m.userData.anim(t, 0.42 * (1 - sm((t - 0.35) / 0.6)), 6 + 260 * ez(t / 1.2, 2)); }); C.dl = prop(C, 'SanDial', S1 - S0 + 0.9, (m, t) => { m.position.set(C.tx, C.g0 + 0.2, C.tz); m.scale.setScalar(56); m.userData.anim(t, fade(t, S1 - S0 + 0.9, 0.35, 0.5), { a: PI - Math.floor(t / 0.24) * PI / 6, b: PI, f: 0.6 }); }, 56); });
      // 十二根時針：一根一根停在半空，尖端對準他
      for (let i = 0; i < 12; i++) C.at(S0 + 0.25 + i * 0.24, () => {
        const w = C.a + PI - i * PI / 6, R = 44, h = 15 + (i % 3) * 9, T1 = S1 + 0.10 - (S0 + 0.25 + i * 0.24); C.snd('uiClick'); if (i % 3 === 0) C.snd('bellToll');
        prop(C, i % 2 ? 'SanNeedleM' : 'SanNeedle', T1 + 0.36, (m, t) => { const u = sat((t - T1) / 0.16), q = at(C, w, lerp(R + 14 * (1 - ez(t / 0.35)), 9, u * u)), y = C.g0 + lerp(h, 6, u * u); m.position.set(q.x, y, q.z); const L = Math.hypot(C.tx - q.x, C.tz - q.z) || 1; m.rotation.set(Math.atan2(y - (C.g0 + 7), L), w + PI, 0); m.scale.setScalar(36); m.userData.anim(t, fade(t, T1 + 0.36, 0.2, 0.2), { roll: PI / 2 + (1 - ez(t / 0.4)) * 5, hot: 0.55 + 0.45 * sat((t - T1 + 0.5) / 0.5) }); }, 36);
      });
      C.at(S1 + 0.02, () => { C.snd('bossCharge', false); });
      C.at(S1 + 0.24, () => { for (let i = 0; i < 12; i++) C.hit('n' + i, foes(C, 40), 2); for (let i = 0; i < 6; i++) C.fx('msSlash_time', C.tx, C.g0 + 6 + i * 2, C.tz, 0.6, { R: 26, rotY: C.a + i * 1.05, tilt: (i - 2.5) * 0.4, dir: i % 2 ? 1 : -1 }); C.fx('saShatter', C.tx, C.g0 + 6, C.tz, 1.4, { R: 30 }); C.fx('msRing_time', C.tx, C.g0, C.tz, 1.0, { R: 84, h: 5 }); C.shake(8); boom(C, 2); });
      // 沙漏：翻過來，整座砸下
      C.at(S0 + 1.7, () => { const T1 = S1 + 0.78 - (S0 + 1.7); C.sg = prop(C, 'SanGlass', T1 + 0.05, (m, t) => { const u = sat((t - T1 + 0.42) / 0.42), k = u * u * u, s = 30 * ez(t / 0.8); m.position.set(C.tx, C.g0 + lerp(74, 22, k), C.tz); m.rotation.set(0, t * 0.5, 0); m.scale.setScalar(s); m.userData.anim(t, fade(t, T1 + 0.05, 0.4, 0.04), { lv: sat(1 - t / (T1 - 0.4)), rot: PI * sm((t - 0.3) / 0.8) }); }, 30); });
      C.at(S1 + 0.80, () => { C.fx('msPillar_time', C.tx, C.g0, C.tz, 1.3, { R: 12, H: 170 }); C.fx('msBurst_time', C.tx, C.g0, C.tz, 1.9, { R: 48 }); C.fx('saShatter', C.tx, C.g0 + 14, C.tz, 1.6, { R: 46 }); C.fx('msRing_time', C.tx, C.g0, C.tz, 1.2, { R: 128, h: 9 }); C.shake(13); boom(C, 2); C.snd('bellToll'); C.hit('z', foes(C, 70), 34); });
    },
    tick(C, t, dt, el) { if (t < C.S1 + 0.5) C.follow(); show(C, t, 5.2, 0.95); pose(C, t < 0.5 ? 'spread' : t < 3.9 ? 'stop' : t < 4.7 ? 'up' : 'down', t < 4.4 ? 7 : 24, el, dt); if (C.G && C.G.md.sh) C.G.md.sh.rate = t < 0.55 ? 6 : t < C.S1 ? 0 : 9; if (t > 0.6 && t < C.S1) { const p = C.H.player; p.invulnTimer = Math.max(p.invulnTimer || 0, 0.15); } } });

  // ══════════ 無距：一截柳枝變的劍。劍身斷成三段，中間是洞——距離這種東西，對它沒有意義 ══════════
  const NW = { d: 0 }, RNG = 75, midY = (T, C) => C.gy(T.pos.x, T.pos.z) + Math.min(30, Math.max(2.2, (T.ref.cfg && T.ref.cfg.height ? T.ref.cfg.height : (T.radius || 1) * 1.5) * 0.5));
  const stab = (C, T, a, k, o = {}) => { // 敵人身邊開一個洞，劍尖從裡面刺出來：a 從哪個方向、k 幾倍
    const r = Math.min(20, T.radius || 1), s = o.s || Math.max(3.0, Math.min(10, 2.6 + r * 0.42)), pt = o.pt || 0, L0 = 3.4 * s * 0.62, D = r + L0 * Math.cos(pt) + 1.5, y0 = midY(T, C), px = T.pos.x + Math.sin(a) * D, pz = T.pos.z + Math.cos(a) * D, py = y0 + Math.sin(pt) * (r + L0), t1 = 0.13, life = 0.62;
    prop(C, 'SanStab', life, (m, t) => { m.position.set(px, py, pz); m.rotation.set(pt, a + PI, 0); m.scale.setScalar(s); const v = ez(t / 0.12) * (1 - sm((t - 0.44) / 0.17)); m.userData.anim(t * 2, v, ez((t - t1) / 0.07, 2) * (1 - sm((t - 0.34) / 0.14)), t > t1 ? Math.exp(-(t - t1) * 7) : 0); }, s);
    C.at(t1 + 0.05, () => { if (T.ref.alive === false) return; C.hurt(T, C.atk * k, 1); C.fx('msSlash_space', T.pos.x + Math.sin(a) * r * 0.6, y0, T.pos.z + Math.cos(a) * r * 0.6, 0.4, { R: 4 + r * 0.6, rotY: a + PI, tilt: 0.4, dir: 1 }); });
  };
  const SP_KONG = {
    n: '無距', R: 12, d: '離對手越遠，攻擊越高（60 公尺以上 +40%）。衝刺之後 1.5 秒內的第一劍，會從他身邊七個方向連刺七下（各 0.6 倍基傷）！',
    atk: (H, f) => { const q = f && (f.pos || (f.mesh && f.mesh.position)); if (!q) return 1; const p = H.player.pos, d = Math.hypot(q.x - p.x, q.z - p.z) - (f.d && f.d.body ? f.d.body : 4); return 1 + 0.4 * sat((d - 12) / 48); },
    hud: (k) => [`無距　攻擊 +${Math.round((k - 1) * 100)}%${NW.d > 0 ? '　七連刺！' : ''}`, NW.d > 0 ? 1 : (k - 1) / 0.4], off() { NW.d = 0; }, tick(dt, H) { if (H.player.dashTimer > 0) NW.d = 1.5; else NW.d = Math.max(0, NW.d - dt); },
    cut(C) { if (NW.d <= 0) return; const T = C.near(RNG + 20, 1)[0]; if (!T) return; NW.d = 0; C.H.text(C.V(C.x, C.y + 6, C.z), '七連刺！', '#d8ccff', 30); C.snd('bossCharge', true); for (let i = 0; i < 7; i++) C.at(i * 0.06, () => { if (T.ref.alive === false) return; stab(C, T, C.a + PI + i * TAU / 7 * 3, 0.6, { pt: 0.15 + 0.5 * hs(i, 3) }); C.snd('swordWave'); if (i % 3 === 0) C.shake(1.6); }); }
  };
  MG.weapon({ id: 'san_kong', sp: SP_KONG, name: '無距', bonus: 480, from: '揚眉大仙', el: 'space', slash: [0x8a7aff, 0xf4f2ff], scale: 2.5, desc: `劍身中間隔著洞，砍出去的那一段會從別的地方出來：每揮一劍，${RNG} 公尺內最近的敵人背後就會開一個洞，劍尖從裡面刺出來（0.9 倍基傷）；每第五劍，六個方向一起刺（各 0.45 倍基傷）！`,
    build: ok ? () => {
      const BK = 0x6e6478, JD = 0x9ce8cc, g = arms('pskong', (b, m, q) => {
        // 柄：兩股柳根絞在一起
        for (const s of [0, PI]) b.loft(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = s + t * 9, r = 0.0105; return [Math.cos(a) * r, Math.sin(a) * r, -0.26 + t * 0.38, 0.0125 - 0.003 * Math.sin(t * PI), 0.0125 - 0.003 * Math.sin(t * PI), i % 3 ? BK : 0x8a7e92]; }), { seg: 9, sub: 3, lobes: 4, amp: 0.10 }); b.rock(0, 0, -0.272, 0.022, 0.022, 0.022, BK, 5, 0.3);
        // 護手：一圈柳條，中間含著一個洞
        for (let k = 0; k < 3; k++) b.loft(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU, R = 0.070 + 0.0075 * Math.cos(a * 5 + k * TAU / 3); return [0.010 * Math.sin(a * 5 + k * TAU / 3), Math.sin(a) * R, 0.185 + Math.cos(a) * R, 0.0062, 0.0062, k ? BK : 0x9a90a8]; }), { seg: 7, sub: 1 });
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.2 * hs(i, 1), R = 0.074, L = 0.045 + 0.030 * hs(i, 2), y0 = Math.sin(a) * R, z0 = 0.185 + Math.cos(a) * R, sd = i % 2 ? 1 : -1; if (Math.cos(a) > 0.75) continue; b.surf(2, 7, (u, v) => { const w = (u - 0.5) * 2 * 0.0095 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.06)), d = L * v, sw = a - 0.9 * v * 0.7; return [sd * (0.010 + 0.016 * v * v) + 0.2 * w, y0 + Math.sin(sw) * d + Math.cos(sw) * w, z0 + Math.cos(sw) * d - Math.sin(sw) * w, v > 0.6 ? 0xe4fff4 : JD]; }); }
        // 三個洞口的銀邊
        for (const z of [0.560]) { m.ring(0, 0, z, [1, 0, 0], [0, 1, 0], 0.082, 0.0062, 0xe8e4ff, { n: 44, seg: 8 }); q.ring(0, 0, z, [1, 0, 0], [0, 1, 0], 0.074, 0.0028, 0xd8ccff, { n: 40, seg: 6 }); }
      }, { metal: 0.35, rough: 0.55, ns: 8, bump: 0.010, vary: 0.35, env: 0.55, rim: 0.9, rimC: 0xb8a8ff, emissive: 0x2a2058, ei: 0.25 }), mt = g.userData.mat, A = g.userData.A = { sg: [], k: 0 }, hm = A.hm = SB.holeM({ z: 1.7, c0: 0xc0d4ff, c1: 0x6a5cf0, c2: 0x140c48 }), em = FX3.edgeM();
      const Wb = line3([[0.23, 0.030], [0.34, 0.047], [0.70, 0.050], [1.10, 0.046], [1.30, 0.034], [1.56, 0.0006]]), blade = (p, key, z0, z1, n) => { const q = part3(p, 'kong_' + key, (b) => rails(b, z0, z1, Wb, () => 0, 0.0105, 0xffffff, 0x9a90e0, n, 1, 0.84), em); return q; }, hole = (p, x, y, z, r, ry = 0) => { const h = new THREE.Mesh(FX3.gDsc(), hm); h.position.set(x, y, z); h.rotation.y = ry; h.scale.setScalar(r); p.add(h); return h; }, rim = (p, key, z) => part3(p, 'kong_r' + key, (b) => { b.ring(0, 0, z, [1, 0, 0], [0, 1, 0], 0.082, 0.0062, 0xe8e4ff, { n: 44, seg: 8 }); }, mt);
      hole(g, 0.003, 0, 0.185, 0.062, PI / 2); blade(g, 'a', 0.245, 0.556, 16); hole(g, 0, 0, 0.560, 0.076);
      const s1 = G3(), s2 = G3(); g.add(s1, s2); A.sg = [[s1, 0.115, 0.055], [s2, -0.060, 0.115]]; hole(s1, 0, 0, 0.600, 0.076); rim(s1, 'b', 0.600); blade(s1, 'b', 0.604, 0.930, 16); hole(s1, 0, 0, 0.934, 0.072); rim(s1, 'c', 0.934); hole(s2, 0, 0, 0.974, 0.072); rim(s2, 'd', 0.974); blade(s2, 'c', 0.978, 1.56, 26);
      // 劍尾垂著的柳條
      const tw = A.tw = G3(); g.add(tw); tw.position.z = -0.285; part3(tw, 'kong_tw', (b) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, L = 0.24 + 0.10 * hs(i, 1), P = (t) => [Math.cos(a) * 0.05 * t + 0.02 * Math.sin(t * 5 + i), Math.sin(a) * 0.05 * t, -L * t]; b.loft([0, 0.3, 0.6, 1].map((t) => [...P(t), 0.0024 * (1 - 0.7 * t), 0.0024 * (1 - 0.7 * t), BK]), { seg: 5, sub: 3 }); for (let j = 0; j < 9; j++) { const p = P(0.12 + j * 0.10), w = j * 2.4 + i, l = 0.040; b.surf(2, 6, (u, v) => { const e = (u - 0.5) * 0.013 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.06)); return [p[0] + Math.cos(w) * l * v * 0.6 - Math.sin(w) * e, p[1] + Math.sin(w) * l * v * 0.6 + Math.cos(w) * e, p[2] - l * v * 0.8, v > 0.6 ? 0xe4fff4 : JD]; }); } } }, mt);
      const f = K._efx(); g.add(f.g); A.gl = [0.185, 0.58, 0.954].map((z, i) => { const q = f.sprite(i ? 0x9080ff : 0xb0a0ff, 0, 0.30); q.position.z = z; return q; }); return g;
    } : none,
    anim(o, el, sw, dt) { const A = o.userData.A; if (!A) return; A.k = Math.max(0, A.k - dt * 3, sw ? 1 : 0); A.hm.uniforms.uT.value = el * (1 + A.k); FX3.edgeM().uniforms.uT.value = el; A.sg.forEach(([g, y, x], i) => { const w = 1 + 0.9 * A.k; g.position.set(x * 0.35 * Math.sin(el * 0.9 + i * 2) * w, (y + 0.012 * Math.sin(el * 1.3 + i * 1.7)) * w, 0.010 * Math.sin(el * 0.8 + i) + 0.10 * A.k * (i + 1) * 0.5); }); A.tw.rotation.set(0.5 + 0.12 * Math.sin(el * 1.6), 0.10 * Math.sin(el * 1.1), 0); A.gl.forEach((q, i) => { q.position.y = i ? [0, 0.055, 0.03][i] * (1 + A.k) : 0; q.material.opacity = 0.20 + 0.06 * Math.sin(el * 3 + i) + 0.4 * A.k; }); },
    swing(C, n) {
      const T = C.near(RNG, 1)[0]; if (!T) return; const a = Math.atan2(T.pos.x - C.x, T.pos.z - C.z); C.snd('swordWave');
      if (n % 5) { stab(C, T, a + (n % 2 ? 0.45 : -0.45), 0.9, { pt: 0.12 }); return; }
      C.snd('bossCharge', true); C.fx('msRing_space', T.pos.x, C.gy(T.pos.x, T.pos.z), T.pos.z, 0.8, { R: 16 + Math.min(24, T.radius || 1), h: 2 }); for (let i = 0; i < 6; i++) stab(C, T, a + i * TAU / 6, 0.45, { pt: i % 2 ? 0.7 : 0.12 }); C.at(0.2, () => { C.shake(3); C.snd('bossHeavySlam'); });
    } });

  // ══ 須彌芥子：把敵人那塊空間摺成一粒芥子，再放回來——放回來的是一整個世界 ══
  MG.skill({ id: 'ms_kong', name: '須彌芥子', icon: '🌌', from: '揚眉大仙', cat: '三千魔神・空間', el: 'space', cost: 1500, cd: 75, mult: 60, dur: 6.4, col: '#d8ccff', shout: '🌌 須・彌・芥・子！！', minD: 28, dist: 52, cam: { d: 40, h: 14, f: 84, up: 23 }, warm: ['msBurst_space', 'msRing_space', 'msRift_space', 'saSwap', 'saShatter', 'SanTess', 'SanCells', 'SanHole', 'SanWorld'], ghost: { mesh: 'SanYang', z: 1 }, info: () => '空間摺疊五次各 3 倍、一整個世界砸落 38 倍、塌縮 7 倍，',
    desc: '擊敗揚眉大仙習得！揚眉大仙的法相在敵人背後張開手掌，把那一整塊空間越摺越小，摺成一粒芥子；芥子拋上天，放出一整個世界，砸在敵人頭上，合計 60 倍基礎傷害。' + FR + '冷卻 75 秒。',
    start(C) {
      C.g0 = C.gy(C.tx, C.tz); loom(C, 58, 0, -6, 2.5, 'open'); const a = C.a, F = [0.75, 1.15, 1.5, 1.8, 2.05], R0 = 36, RS = [36, 27, 19, 12, 6, 0.6], hy = 15; C.fl = 0;
      C.at(0.1, () => { C.snd('bossCharge', true); prop(C, 'SanCells', 2.5, (m, t) => { m.position.set(C.tx, C.g0, C.tz); m.rotation.set(0, a, 0); if (t === 0) m.userData.set(78, 15); m.userData.anim(t, fade(t, 2.5, 0.35, 0.35), { ln: 1.5, w: [0, 0], h: [0, 0], f: [C.fl * 0.28, C.fl * 0.14] }); }); });
      C.at(0.22, () => { prop(C, 'SanTess', 2.35, (m, t) => { let r = R0 * ez(t / 0.35), i = 0; const s = t + 0.22; F.forEach((q, k) => { if (s >= q) { r = lerp(RS[k], RS[k + 1], ez((s - q) / 0.24, 4)); i = k + 1; } }); const e = i ? ez((s - F[i - 1]) / 0.30) : 0; m.position.set(C.tx, C.g0 + lerp(Math.max(hy, 3), hy + 4, sat(t / 2)), C.tz); m.rotation.set(0, a + 0.5 + t * 0.35, 0); m.scale.setScalar(Math.max(0.4, r)); m.userData.anim(t, fade(t, 2.35, 0.2, 0.08), { a: PI / 2 * (i > 0 ? i - 1 + e : 0), b: i > 0 ? 0.5 * Math.sin(e * PI) : 0, w: 0.40 + r * 0.030, fl: C.fl }); }); });
      F.forEach((q, i) => C.at(q, () => { C.fl = 1; C.snd('bossHeavySlam'); C.shake(2.5 + i); C.fx('msRing_space', C.tx, C.g0, C.tz, 0.7, { R: 70 - i * 11, h: 4 }); C.fx('saShatter', C.tx, C.g0 + hy, C.tz, 1.1, { R: 26 - i * 4 }); C.hit('f' + i, foes(C, 46), 3, (T) => C.freeze(T, 0.7)); }));
      // 一粒芥子：升到天上
      C.at(2.35, () => { C.snd('bellToll'); C.fx('saSwap', C.tx, C.g0 + 0.3, C.tz, 1.0, { R: 14 }); prop(C, 'SanHole', 0.95, (m, t) => { m.position.set(C.tx, C.g0 + hy + 4 + 62 * Math.pow(sat(t / 0.9), 2.2), C.tz); m.scale.setScalar(1.6 + 1.2 * sat(t / 0.9)); m.userData.anim(t, fade(t, 0.95, 0.08, 0.10)); }, 2); });
      // 放回來：一整個世界
      const T1 = 4.35, Y1 = 80, WR = Math.max(24, Math.min(42, C.dist * 0.62)); C.at(3.15, () => { C.snd('bossCharge', true); C.fx('saShatter', C.tx, C.g0 + Y1 - 6, C.tz, 1.2, { R: 34 }); const wl = T1 - 3.15 + 1.1; prop(C, 'SanWorld', wl, (m, t) => { if (t === 0) m.userData.kind(0); const s = t + 3.15, u = sat((s - 3.45) / (T1 - 3.45)), k = u * u, q = Math.max(0, s - T1); m.position.set(C.tx, C.g0 + lerp(Y1, WR * 0.40, k) - 16 * sm(q / 1.0), C.tz); m.scale.setScalar(Math.max(0.5, WR * ez(t / 0.5) * (1 - 0.75 * sm((q - 0.45) / 0.6)))); m.userData.anim(t, 1 - sm((q - 0.75) / 0.3), { cr: sat(u * 0.5 + q * 5), hot: sat(u * 1.5) * (1 - sat(q * 2)), sp: 0.7 * ez(q / 0.8, 2), yaw: C.a + PI / 2, tilt: 0.25, ts: q }); }, WR); });
      C.at(T1, () => { C.fx('msBurst_space', C.tx, C.g0, C.tz, 2.0, { R: 68 }); C.fx('msRing_space', C.tx, C.g0, C.tz, 1.3, { R: 136, h: 10 }); for (let i = 0; i < 6; i++) C.fx('msRift_space', C.tx, C.g0, C.tz, 1.7, { L: i > 1 && i < 4 ? 40 : 78, w: 6, rotY: a + (i + 0.5) * TAU / 6, sp: 18 }); C.shake(15); boom(C, 2); C.snd('bellToll'); C.hit('z', foes(C, 82), 38); });
      C.at(T1 + 0.62, () => { C.snd('bossCharge', true); prop(C, 'SanHole', 0.75, (m, t) => { m.position.set(C.tx, C.g0 + 14, C.tz); m.scale.setScalar(12 * (1 - 0.9 * sm(t / 0.72))); m.userData.anim(t, fade(t, 0.75, 0.12, 0.04)); }, 11); });
      C.at(T1 + 1.36, () => { C.fx('saShatter', C.tx, C.g0 + 12, C.tz, 1.4, { R: 44 }); C.fx('msRing_space', C.tx, C.g0, C.tz, 1.0, { R: 100, h: 6 }); C.shake(8); boom(C); C.hit('y', foes(C, 74), 7); });
    },
    tick(C, t, dt, el) { if (t < 4.0) C.follow(); C.fl = Math.max(0, (C.fl || 0) - dt * 4.5); show(C, t, 5.3, 0.9); pose(C, t < 0.6 ? 'open' : t < 2.3 ? 'fold' : t < 3.4 ? 'lift' : t < 4.2 ? 'lift' : 'press', t < 4.0 ? 7 : 22, el, dt); if (C.G && C.G.md.ym) C.G.md.ym.rate = 1.6; if (t > 0.6 && t < 5.7) drag(C, 100, t < 2.4 ? 34 : 14, dt); if (t > 3.5 && t < 4.35) C.shake(0.8 + (t - 3.5) * 2.4); } });

  // ══════════ 弒神：殺過神的那桿槍。打中敵人會攢殺意，攢滿了，下一槍就會自己飛出去 ══════════
  const KW = { n: 0, t: 0, full: 0 }, KMAX = 12, BLO = [0xffdccc, 0xff2030, 0x34060c];
  const thrust = (C, a, L, k, o = {}) => { const x = C.x + Math.sin(a) * 1.2, z = C.z + Math.cos(a) * 1.2; C.fx('saStab', x, C.gy(x, z), z, 0.85, { L, w: o.w || 2.6, rotY: a, y: 1.7 }); C.H.targets().forEach((T) => { if (T.ref.alive === false || T.ref.gone) return; const dx = T.pos.x - x, dz = T.pos.z - z, f = dx * Math.sin(a) + dz * Math.cos(a), s = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)), r = Math.min(16, T.radius || 1); if (f > -2 - r && f < L + r && s < (o.w || 2.6) + r) C.hurt(T, C.atk * k, 1); }); };
  const SP_SHEN = {
    n: '殺意', R: 24, d: `每打中一下攢一層殺意，每層攻擊 +2.5%（最多 ${KMAX} 層、+30%），6 秒沒打中才會開始散。攢滿之後，下一槍會自己飛出去：一百公尺內一路貫穿，10 倍基傷！`,
    atk: () => 1 + 0.025 * KW.n, hud: (k) => [KW.n >= KMAX ? '殺意　滿了！下一槍弒神！' : `殺意 ${KW.n} 層　攻擊 +${Math.round((k - 1) * 100)}%`, KW.n / KMAX], off() { KW.n = 0; KW.t = 0; },
    tick(dt) { if (KW.n && (KW.t -= dt) <= 0) { KW.n--; KW.t = 0.6; } }, hit() { if (KW.full) { KW.full = 0; return; } KW.n = Math.min(KMAX, KW.n + 1); KW.t = 6; },
    cut(C) { // 攢滿：把這桿槍丟出去
      if (KW.n < KMAX) return; KW.n = 0; KW.full = 1; const T = C.near(100, 1)[0], a = T ? Math.atan2(T.pos.x - C.x, T.pos.z - C.z) : C.a, L = 100, seen = new Set(), y0 = C.y + 2.0; C.H.text(C.V(C.x, C.y + 6.4, C.z), '弒神！', '#ff9aa0', 40); C.snd('bossHeavySlam'); C.snd('swordWave'); C.shake(4);
      C.shoot('SanSpear', { x: C.x, y: y0, z: C.z, life: 0.62, scale: 5, upd: (q, dt) => { const u = sat(q.t / 0.34), d = L * u; q.x = C.x + Math.sin(a) * d; q.z = C.z + Math.cos(a) * d; q.mesh.position.set(q.x, y0, q.z); q.mesh.rotation.set(0, a, 0); q.mesh.userData.anim(q.t, 1 - sat((q.t - 0.42) / 0.2), { hot: 1, tr: 1 - sat((q.t - 0.32) * 6), roll: q.t * 26 }); C.near(9 + L * dt * 3, 99, q.x, q.z, seen).forEach((o) => { seen.add(o.ref); C.hurt(o, C.atk * 10, 1); C.fx('msBurst_ruin', o.pos.x, C.gy(o.pos.x, o.pos.z), o.pos.z, 1.2, { R: 9 + Math.min(12, o.radius || 1) }); C.shake(5); }); return q.t < q.life; } });
      C.fx('saStab', C.x, C.gy(C.x, C.z), C.z, 1.2, { L, w: 5, rotY: a, y: 2.2 });
    }
  };
  MG.weapon({ id: 'san_shen', sp: SP_SHEN, name: '弒神', bonus: 500, from: '羅睺', el: 'ruin', slash: [0xff2436, 0xffe4d8], scale: 1.9, desc: '一桿殺過神的槍。你揮的每一下都會往前刺出二十六公尺的血色槍芒，一路貫穿（0.9 倍基傷）；每第五槍「開蓮」，腳下炸開一朵業火紅蓮（半徑 20 公尺、2.6 倍基傷）！',
    build: ok ? () => {
      const g = arms('psshen', (b, m, q) => SB.spearG(b, m, q, { b: -0.52, f: 0.72, t: 1 }), { s: 5.0, metal: 0.92, rough: 0.20, env: 0.9, pat: 0x6a0c18, pk: 0.16, wear: 1, glow: 1.7, gm: 0.46, hot: 0xffe0d0, warm: 0xff1c30, rim: 0.95, rimC: 0xff9088 }), A = g.userData.A = { k: 0 }, f = K._efx(); g.add(f.g);
      A.s0 = f.sprite(0xff2838, 0, 0.7); A.s0.position.z = 1.18; A.s1 = f.sprite(0xffd8c8, 0, 0.35, K._texRays()); A.s1.position.z = 1.55; A.em = X.part(f, { m: 'beam', k: 'dot', n: MOB ? 14 : 30, c: [0xffc0b0, 0xff2030], loop: 1, life: 0.7, stag: 0.7, size: 0.016, spd: 0.25, sh: [0.07, 0.07, 0.9] }, f.g); A.em.position.z = 0.75; A.fi = X.part(f, { m: 'disc', k: 'fire', n: MOB ? 8 : 16, c: [0x5a1018, 0x120406, 0xff9070, 0xc01414], loop: 1, life: 0.55, stag: 0.55, size: 0.075, grow: 1.0, up: 0.28, dis: 0.5, heat: 0.5, sh: [0.03, 0.03, 0.34] }, f.g); A.fi.position.z = 1.14; return g;
    } : none,
    anim(o, el, sw, dt) { const A = o.userData.A; if (!A) return; const h = KW.n / KMAX; A.k = Math.max(0, A.k - dt * 3, sw ? 1 : 0); A.s0.scale.setScalar(0.45 + 0.35 * h + 0.3 * A.k); A.s0.material.opacity = 0.10 + 0.34 * h + 0.3 * A.k + (h >= 1 ? 0.14 * Math.sin(el * 14) : 0); A.s1.material.opacity = (h >= 1 ? 0.55 : 0.10 * h) + 0.35 * A.k; A.s1.material.rotation = el * 1.6; A.em.at(el + 1, 0.35 + 0.65 * h); A.fi.at(el + 1, sat(h * 1.3 - 0.25)); },
    swing(C, n) {
      const T = C.near(40, 1)[0], a = T ? Math.atan2(T.pos.x - C.x, T.pos.z - C.z) : C.a; C.snd('swordWave'); thrust(C, a, 26, 0.9); if (n % 5) return;
      const q = T && T.d < 22 ? T.pos : C.fwd(12), y = C.gy(q.x, q.z); C.snd('bossCharge', true); C.fx('saBloom', q.x, y, q.z, 1.4, { R: 20 }); C.fx('msRing_ruin', q.x, y, q.z, 0.9, { R: 34, h: 3 }); C.at(0.06, () => { C.shake(3); C.snd('bossHeavySlam'); C.area(q.x, q.z, 20, 2.6, 1); });
    } });

  // ══ 滅世黑蓮：一朵蓋得住整座山的黑蓮在敵人腳下開，再合起來——合起來的時候，什麼都沒有了 ══
  MG.skill({ id: 'ms_lian', name: '滅世黑蓮', icon: '🪷', from: '羅睺', cat: '三千魔神・毀滅', el: 'ruin', cost: 1550, cd: 75, mult: 63, dur: 6.6, col: '#ff9aa0', shout: '🪷 滅・世・黑・蓮！！', minD: 30, dist: 54, cam: { d: 44, h: 18, f: 85, up: 20 }, warm: ['msBurst_ruin', 'msRing_ruin', 'msPillar_ruin', 'saBloom', 'saRend', 'saStab', 'saRain', 'SanLotus', 'SanEclipse', 'SanSpear', 'SanZhu', 'SanPit'], ghost: { mesh: 'SanLuo', z: 1 }, info: () => '黑日升起、四把劍各 3 倍、蓮瓣合攏 6 段各 1.5 倍、弒神一槍 14 倍、滅世炸開 28 倍，',
    desc: '擊敗羅睺習得！羅睺的法相在敵人背後坐起來，天上的太陽變黑，誅、戮、陷、絕四把劍依序劈落；敵人腳下開出一朵一百公尺寬的黑蓮，花瓣一層一層合起來把他關在裡面，弒神槍從天上釘下去，黑蓮連著裡面的東西一起炸開，合計 63 倍基礎傷害。' + FR + '冷卻 75 秒。',
    start(C) {
      C.g0 = C.gy(C.tx, C.tz); const LR = 50, a = C.a; loom(C, 62, 0, -4, 2.3, 'spread'); C.snd('bossCharge', true); C.op = 0; if (C.G && C.G.md.lu) { C.G.md.lu.kt = 1; C.G.md.lu.k = 1; }
      { const e = at(C, a, 330); prop(C, 'SanEclipse', 6.2, (m, t) => { m.position.set(e.x, C.g0 + 190 - 40 * (1 - ez(t / 1.2)), e.z); m.userData.anim(t, fade(t, 6.2, 0.9, 0.5), 1.4); }, 78); }
      // 黑蓮：開 → 一層一層合 → 被槍釘穿 → 炸
      const T0 = 0.35, T1 = 4.15, T2 = 4.75; C.at(T0, () => { C.fx('msRing_ruin', C.tx, C.g0, C.tz, 1.2, { R: 80, h: 5 }); prop(C, 'SanPit', T2 - T0 + 0.1, (m, t) => { if (t === 0 && m.userData.set) m.userData.set(BLO); m.position.set(C.tx, C.g0 + 0.12, C.tz); m.userData.anim(t, fade(t, T2 - T0 + 0.1, 0.5, 0.15) * 0.8, 40); }, 1); prop(C, 'SanLotus', T2 - T0, (m, t) => { const s = t + T0; C.op = s < 2.5 ? ez(t / 1.0, 2.2) : Math.max(0, 1 - Math.pow(sat((s - 2.5) / (T1 - 2.5)), 1.5)); m.position.set(C.tx, C.g0 + 0.15, C.tz); m.rotation.set(0, a + t * 0.10, 0); m.userData.anim(t, sat(t * 5), 0.02 + 0.98 * C.op, 0.25 + 0.75 * sat((s - 2.4) / 1.9)); }, LR); });
      // 四把劍
      [0, 1, 2, 3].forEach((i) => C.at(0.85 + i * 0.36, () => { const w = a + PI / 4 + i * PI / 2, q = at(C, w, 17), c = FX3.ZC ? FX3.ZC[i] : BLO; C.snd('swordWave'); if (C.G && C.G.md.lu && C.G.md.lu.hit) C.G.md.lu.hit(i); prop(C, 'SanZhu', 0.7, (m, t) => { if (t === 0) m.userData.set(i, c[1]); m.position.set(q.x, C.g0 + 34, q.z); m.userData.anim(t, fade(t, 0.7, 0.08, 0.25)); }, 9); C.fx('saRain', q.x, C.g0, q.z, 1.4, { R: 15, s: 9, H: 90, T: 0.02, F: 0.16, c }); C.at(0.85 + i * 0.36 + 0.20, () => { C.shake(3 + i); C.snd('bossHeavySlam'); C.fx('msRing_ruin', q.x, C.g0, q.z, 0.8, { R: 34, h: 3 }); C.hit('s' + i, foes(C, 40), 3); }); }));
      for (let i = 0; i < 6; i++) C.at(2.65 + i * 0.24, () => { C.snd('uiClick'); C.shake(1.2 + i * 0.5); C.fx('saRend', C.tx, C.g0, C.tz, 1.0, { n: 6, L: 46 - i * 5, w: 3, rotY: a + i * 0.5, H: 6 }); C.hit('c' + i, foes(C, 48), 1.5, (T) => C.freeze(T, 0.6)); });
      // 弒神一槍，從天上釘下去
      C.at(T1 - 0.40, () => { C.snd('bossCharge', true); prop(C, 'SanSpear', T2 - T1 + 0.9, (m, t) => { const u = sat((t - 0.18) / 0.22), y = lerp(150, 34, u * u); m.position.set(C.tx, C.g0 + y, C.tz); m.rotation.set(PI / 2, a, 0); m.userData.anim(t, fade(t, T2 - T1 + 0.9, 0.12, 0.2), { hot: 1, tr: 1 - sat((t - 0.40) * 5), roll: t * 9 }); }, 26); });
      C.at(T1, () => { C.shake(12); C.snd('bossHeavySlam'); C.fx('msPillar_ruin', C.tx, C.g0, C.tz, 1.1, { R: 13, H: 150 }); C.fx('msRing_ruin', C.tx, C.g0, C.tz, 1.0, { R: 90, h: 6 }); C.hit('n', foes(C, 50), 14); });
      C.at(T2, () => { C.shake(16); boom(C, 2); C.snd('bellToll'); C.fx('saBloom', C.tx, C.g0, C.tz, 2.0, { R: 62 }); C.fx('msBurst_ruin', C.tx, C.g0, C.tz, 2.0, { R: 74 }); C.fx('msRing_ruin', C.tx, C.g0, C.tz, 1.5, { R: 150, h: 11 }); C.fx('saRend', C.tx, C.g0, C.tz, 1.9, { n: 12, L: 95, w: 6, rotY: a, H: 13 }); C.hit('z', foes(C, 86), 28); });
    },
    tick(C, t, dt, el) { if (t < 4.0) C.follow(); show(C, t, 5.7, 1.0); pose(C, t < 0.8 ? 'spread' : t < 2.4 ? 'call' : t < 3.7 ? 'seize' : t < 4.1 ? 'toss' : 'slam', t < 3.7 ? 7 : 20, el, dt); if (t > 0.5 && t < 4.6) drag(C, 100, 26, dt); if (t > 2.6 && t < 4.7) C.shake(0.5 + (t - 2.6) * 0.8); } });
})();
