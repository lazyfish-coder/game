// 第二部・神域：七位神的絕學（共用流程在 msgear.js）。道具與特效沿用 shenfx3d.js，出手時那位神會以法相現身。
(() => {
  const MG = window.MsGear, M = window.MS3D, K = window.Entities3D && window.Entities3D._kit; if (!MG) return;
  const PI = Math.PI, TAU = PI * 2, sat = (v) => Math.max(0, Math.min(1, v)), sm = (v) => { v = sat(v); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t, ez = (v, n = 3) => 1 - Math.pow(1 - sat(v), n), fade = (t, life, a = 0.3, z = 0.4) => sat(t / a) * sat((life - t) / z), MOB = Boolean(K && K.fx2 && K.fx2.MOB);
  // 場上的大道具：自己動、時間到自己收
  const prop = (C, name, life, upd, s = 1) => { const o = C.shoot(name, { x: C.x, y: C.y, z: C.z, life, scale: s, upd: (q, dt) => { upd(q.mesh, Math.min(q.t, life), dt); return q.t < life; } }); upd(o.mesh, 0, 0.001); return o; };
  const at = (C, r, d, s = 0) => ({ x: C.tx + Math.sin(r) * d + Math.cos(r) * s, z: C.tz + Math.cos(r) * d - Math.sin(r) * s }), foes = (C, R) => C.circle(C.tx, C.tz, R);
  const boom = (C, n = 1) => { for (let i = 0; i < n; i++) C.snd('bossHeavySlam'); }, loom = (C, d, side, y, s, p) => { const g = C.G; if (!g) return null; const q = at(C, C.a, d, side); C.lx = q.x; C.lz = q.z; C.ly = C.gy(C.tx, C.tz) + y; g.root.position.set(q.x, C.ly, q.z); g.root.rotation.y = Math.atan2(C.x - q.x, C.z - q.z); g.root.scale.setScalar(s); g.pose({ p, snap: 1, t: 0 }); return g; }; // 法相：聳立在敵人背後，面對玩家
  const show = (C, t, end, v = 1.1) => { if (C.G) C.G.o(v * sm(t / 0.4) * (1 - sm((t - end) / 0.7))); }, pose = (C, p, v, el, dt) => { if (C.G) C.G.pose({ p, v, t: el, dt }); };
  const drag = (C, R, v, dt) => foes(C, R).forEach((T) => { if (T.isBoss || T.ref.noDrag) return; const dx = C.tx - T.pos.x, dz = C.tz - T.pos.z, d = Math.hypot(dx, dz); if (d > 3) { const k = Math.min(d, v * dt); T.pos.x += dx / d * k; T.pos.z += dz / d * k; T.ref.stunT = 0.3; } });
  const FR = '附近有敵人會自動瞄準。';

  // 1 金・萬刃天刑：戟陣夾住 → 白虎撲殺 → 天刑巨鉞劈下來，裂縫裡長出一整排刀
  MG.skill({ id: 'ms_jin', name: '萬刃天刑', icon: '🪓', from: '蓐收', cat: '神域絕學・金', el: 'metal', cost: 1100, cd: 55, mult: 44, dur: 4.7, col: '#ffe08a', shout: '🪓 萬・刃・天・刑！！', minD: 24, dist: 46, cam: { d: 35, h: 11, f: 80, up: 21 }, warm: ['msSpike_metal', 'msBurst_metal', 'msSlash_metal', 'msRift_metal', 'msRing_metal', 'ShenRow', 'ShenTiger', 'ShenYueFall'], ghost: { mesh: 'ShenJin' }, info: () => '戟陣 8 倍、白虎 6 倍、巨鉞 22 倍、刀山 8 倍，',
    desc: '擊敗蓐收習得！兩排大戟從左右把敵人夾住，白虎撲上去，接著天刑巨鉞從天上一刀劈下，整條裂縫長出刀山，合計 44 倍基礎傷害。' + FR + '冷卻 55 秒。',
    start(C) {
      const a = C.a, ra = a + PI + 0.85; loom(C, 50, 56, -8, 3.5, 'high'); if (C.G) C.G.root.rotation.y = ra; // ra：巨鉞劈下來的方向（從左後方斜著劈向右前方）
      C.at(0.25, () => { C.snd('bossCharge', true); [-1, 1].forEach((s) => [-1, 0, 1].forEach((k) => prop(C, 'ShenRow', 1.15, (m, t) => { const u = sat(t / 0.9), d = 66 * (1 - u * u) + 7, r = a + s * PI / 2, q = at(C, r, d); q.x += Math.sin(a) * k * 33; q.z += Math.cos(a) * k * 33; m.position.set(q.x, C.gy(q.x, q.z), q.z); m.rotation.set(0, r + PI, 0); m.scale.set(17, 20, 16); m.userData.anim(t, fade(t, 1.15, 0.22, 0.16)); }))); });
      C.at(1.15, () => { for (let i = 0; i < 8; i++) { const q = at(C, i / 8 * TAU, 13); C.fx('msSpike_metal', q.x, C.gy(q.x, q.z), q.z, 1.1, { R: 9, H: 28 + (i % 3) * 7 }); } C.shake(4); boom(C); C.hit('a', foes(C, 36), 8); });
      C.at(1.15, () => { const f = { x: C.x + Math.cos(a) * 20 - Math.sin(a) * 6, z: C.z - Math.sin(a) * 20 - Math.cos(a) * 6 }; prop(C, 'ShenTiger', 1.05, (m, t) => { const u = sat(t / 0.5), e = 1 - (1 - u) * (1 - u), r = Math.atan2(C.tx - f.x, C.tz - f.z), x = lerp(f.x, C.tx, e), z = lerp(f.z, C.tz, e); m.position.set(x, C.gy(x, z) + Math.sin(u * PI) * 13, z); m.rotation.set(0, r, 0); m.scale.setScalar(12); m.userData.anim(t, fade(t, 1.05, 0.12, 0.35), { run: t * 9, st: 1 - 2 * sat((u - 0.5) * 2), jaw: 1, mv: 0.3, pit: lerp(-0.35, 0.25, u), y: 0 }); }, 9); C.snd('dash'); });
      C.at(1.62, () => { [0.5, -0.4, 1.3].forEach((w, i) => C.fx('msSlash_metal', C.tx, C.ty + 6, C.tz, 0.6, { R: 22, rotY: a + w, tilt: 1.1 - i * 0.5, dir: i % 2 ? 1 : -1 })); C.shake(3); C.snd('swordWave'); C.hit('b', foes(C, 26), 6); });
      C.at(1.55, () => { C.L = 122; const q = at(C, ra, -C.L * 0.72); C.px = q.x; C.pz = q.z; prop(C, 'ShenYueFall', 1.75, (m, t) => { const k = sat((t - 0.66) / 0.34); m.position.set(q.x, C.gy(C.tx, C.tz) + 0.5, q.z); m.rotation.set(0, ra, 0); m.scale.setScalar(C.L); m.userData.anim(t, fade(t, 1.75, 0.3, 0.4), k * k); }, C.L); C.snd('bossCharge', true); });
      C.at(2.55, () => { const y = C.gy(C.tx, C.tz); C.fx('msRift_metal', C.px + Math.sin(ra) * 12, y, C.pz + Math.cos(ra) * 12, 1.9, { L: C.L * 1.3, w: 14, rotY: ra, sp: 36 }); C.fx('msBurst_metal', C.tx, y, C.tz, 1.9, { R: 42 }); C.fx('msRing_metal', C.tx, y, C.tz, 1.1, { R: 96, h: 6 }); C.shake(11); boom(C, 2); C.snd('bellToll'); C.hit('c', C.line(C.px, C.pz, ra, C.L * 1.4, 22), 22); });
      for (let k = 0; k < 8; k++) C.at(2.78 + k * 0.06, () => { const d = C.L * (0.30 + k * 0.125), s = k % 2 ? 7 : -7, x = C.px + Math.sin(ra) * d + Math.cos(ra) * s, z = C.pz + Math.cos(ra) * d - Math.sin(ra) * s; C.fx('msSpike_metal', x, C.gy(x, z), z, 1.45, { R: 15, H: 34 + (k % 3) * 9 }); if (k % 3 === 0) { C.shake(4); boom(C); } });
      C.at(3.0, () => C.hit('d', C.line(C.px, C.pz, ra, C.L * 1.4, 28), 8));
    },
    tick(C, t, dt, el) { if (t < 1.1) C.follow(); show(C, t, 3.7, 0.85); pose(C, t < 2.2 ? 'high' : 'chop', t < 2.2 ? 8 : 34, el, dt); if (t > 1.6 && t < 2.5) C.shake(0.6 + t * 0.4); } });

  // 2 水・不周傾海：不周山倒下來，天河跟著灌進來，三條水龍輪流砸
  const dive = (C, kind, r, d, T0, S = 1.7, H = 74) => { const f = at(C, r, d); let P = null; return prop(C, 'ShenDragon_' + kind, T0 + 1.25, (m, t) => { // 從 r 方向 d 公尺外飛一道弧砸到目標
    const D = m.userData.d; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1); if (!D) return; if (!P) P = D.P; const g = C.gy(C.tx, C.tz), L = Math.hypot(C.tx - f.x, C.tz - f.z) || 1, dx = (C.tx - f.x), dz = (C.tz - f.z), h = sat(t / T0), head = h < 1 ? h * h * 0.35 + h * 0.65 : 1 + (t - T0) * 0.85, len = 56 * S / (L + H * 2.4);
    for (let i = 0; i < P.length; i++) { const k = Math.max(-0.6, Math.min(1.55, head - len * i / (P.length - 1))), y = k < 0 ? g + 30 * k : k <= 1 ? g + H * 4 * k * (1 - k) : g - (k - 1) * H * 3.4, w = Math.sin(sat(k) * PI) * 14; P[i][0] = f.x + dx * k + dz / L * w + Math.sin(k * 9 + t * 5) * 2.4; P[i][1] = y; P[i][2] = f.z + dz * k - dx / L * w + Math.cos(k * 8 + t * 5) * 2.4; }
    D.set(P, S); D.jaw(0.35 + 0.65 * sat((t - T0 + 0.35) / 0.2)); D.at(t, 1); D.show(fade(t, T0 + 1.25, 0.12, 0.3)); }); };
  MG.skill({ id: 'ms_shui', name: '不周傾海', icon: '🌊', from: '共工', cat: '神域絕學・水', el: 'water', cost: 1100, cd: 55, mult: 46, dur: 5.6, col: '#a8e8ff', shout: '🌊 不・周・傾・海！！', minD: 30, dist: 52, cam: { d: 38, h: 14, f: 82, up: 20 }, warm: ['msBurst_water', 'msRing_water', 'msSpike_water', 'msRift_water', 'ShenButz', 'ShenFlood', 'ShenDragon_water'], ghost: { mesh: 'ShenShui' }, info: () => '不周山 20 倍、水龍三條各 5 倍、沖天水柱 11 倍，',
    desc: '擊敗共工習得！一頭撞倒不周山，整座山砸在敵人身上，天河跟著灌進來，三條水龍輪流砸下，最後海面沖天炸開，合計 46 倍基礎傷害。' + FR + '冷卻 55 秒。',
    start(C) {
      loom(C, 46, 20, -18, 3.8, 'roar'); const r = C.a + PI / 2, S = 200;
      C.at(0.15, () => { const q = at(C, r, -S * 0.56); C.bx = q.x; C.bz = q.z; C.g0 = C.gy(C.tx, C.tz); prop(C, 'ShenButz', 3.0, (m, t) => { const k = sat((t - 0.55) / 1.2); m.position.set(q.x, C.g0 - 22 * (1 - ez(t / 0.6)) - 30 * sat((t - 2.2) / 0.8), q.z); m.rotation.set(0, r, 0); m.scale.setScalar(S); m.userData.anim(t, fade(t, 3.0, 0.3, 0.3), k * k * k); }, S); C.snd('bossCharge', true); C.shake(3); });
      C.at(0.75, () => { boom(C); C.shake(4); });
      C.at(1.9, () => { for (let i = 0; i < 5; i++) { const q = at(C, r, (i - 2) * 32); C.fx('msBurst_water', q.x, C.g0, q.z, 1.8, { R: 30 }); } C.fx('msRift_water', C.bx, C.g0, C.bz, 1.8, { L: S, w: 20, rotY: r, sp: 34 }); C.fx('msRing_water', C.tx, C.g0, C.tz, 1.2, { R: 110, h: 9 }); C.shake(12); boom(C, 2); C.snd('waterSplash'); C.hit('a', C.line(C.bx, C.bz, r, S * 1.05, 26), 20); });
      C.at(1.8, () => { prop(C, 'ShenFlood', 3.7, (m, t) => { m.position.set(C.tx, C.g0, C.tz); if (m.userData.set) m.userData.set([], 120); m.userData.anim(t, 1.7 * sm(t / 0.7) * (1 - sm((t - 2.9) / 0.8)), fade(t, 3.7, 0.3, 0.6)); }); });
      [0, 1, 2].forEach((i) => C.at(1.95 + i * 0.45, () => { dive(C, 'water', C.a + (i - 1) * 1.5, 96, 0.8, 3.3, 84); C.snd('bossCharge', true); })); [0, 1, 2].forEach((i) => C.at(2.75 + i * 0.45, () => { C.fx('msBurst_water', C.tx, C.g0, C.tz, 1.5, { R: 30 }); C.fx('msRing_water', C.tx, C.g0, C.tz, 0.9, { R: 60, h: 5 }); C.shake(5); boom(C); C.snd('waterSplash'); C.hit('d' + i, foes(C, 44), 5); }));
      C.at(4.15, () => { C.fx('msSpike_water', C.tx, C.g0, C.tz, 1.6, { R: 34, H: 96 }); for (let i = 0; i < 6; i++) { const q = at(C, i / 6 * TAU, 46); C.fx('msSpike_water', q.x, C.g0, q.z, 1.4, { R: 13, H: 44 }); } C.fx('msRing_water', C.tx, C.g0, C.tz, 1.1, { R: 124, h: 9 }); C.shake(9); boom(C, 2); C.snd('waterSplash'); C.hit('z', foes(C, 72), 11); });
    },
    tick(C, t, dt, el) { if (t < 0.15) C.follow(); show(C, t, 4.7, 1.0); pose(C, t < 0.7 ? 'roar' : t < 1.9 ? 'leap' : t < 4 ? 'call2' : 'slam', 10, el, dt); if (t > 0.8 && t < 1.9) C.shake(1 + t); if (t > 1.9 && t < 4.2) drag(C, 110, 20, dt); } });

  // 3 木・建木通天：腳下長出通天的樹，花開三輪，枯了之後把命還給你
  MG.skill({ id: 'ms_mu', name: '建木通天', icon: '🌳', from: '句芒', cat: '神域絕學・木', el: 'wood', cost: 1100, cd: 55, mult: 42, dur: 5.4, col: '#c8ff90', shout: '🌳 建・木・通・天！！', minD: 26, dist: 50, cam: { d: 38, h: 13, f: 82, up: 27 }, warm: ['msSpike_wood', 'msRift_wood', 'msBurst_wood', 'msRing_wood', 'shenBloom', 'ShenJian'], ghost: { mesh: 'ShenMu' }, info: () => '地根 8 倍、建木絞纏四次各 2.5 倍、花開三輪各 5 倍、落葉 9 倍，回復 30% 生命，',
    desc: '擊敗句芒習得！樹根把敵人纏住，一棵通天的建木從他腳下衝出來，花連開三輪，合計 42 倍基礎傷害；每開一輪花，你就回復一成生命。' + FR + '冷卻 55 秒。',
    start(C) {
      loom(C, 34, 0, 20, 3.8, 'call2'); const a = C.a;
      C.at(0.25, () => { const d = Math.max(20, C.dist - 4); C.fx('msRift_wood', C.x + Math.sin(a) * 4, C.y, C.z + Math.cos(a) * 4, 1.6, { L: d, w: 5, rotY: a, sp: 13 }); C.snd('bossCharge', true); C.shake(2); });
      C.at(0.6, () => { C.g0 = C.gy(C.tx, C.tz); for (let i = 0; i < 9; i++) { const q = at(C, i / 9 * TAU, 15); C.fx('msSpike_wood', q.x, C.g0, q.z, 1.7, { R: 10, H: 28 + (i % 3) * 9 }); } C.shake(5); boom(C); C.hit('a', foes(C, 40), 8, (T) => C.freeze(T, 1.4)); });
      C.at(0.85, () => { prop(C, 'ShenJian', 3.7, (m, t) => { m.position.set(C.tx, C.g0 - 1, C.tz); m.rotation.set(0, 0, 0); m.scale.setScalar(132); m.userData.anim(t, sat((3.7 - t) / 0.45), sat(t / 1.15)); }, 132); C.snd('bossCharge', true); C.shake(6); });
      for (let i = 0; i < 4; i++) C.at(0.95 + i * 0.26, () => { C.hit('g' + i, foes(C, 34), 2.5); C.shake(3); });
      [5, 8, 11].forEach((n, i) => C.at(2.05 + i * 0.5, () => { const R = 19 + i * 20; for (let k = 0; k < (MOB ? Math.ceil(n * 0.6) : n); k++) { const q = at(C, k / n * TAU + i * 0.4, R); C.fx('shenBloom', q.x, C.gy(q.x, q.z), q.z, 1.7, { R: 14 + i * 2 }); } C.fx('msRing_wood', C.tx, C.g0, C.tz, 0.9, { R: R + 22, h: 4 }); C.shake(4); boom(C); C.hit('b' + i, foes(C, R + 20), 5); const p = C.H.player, mx = C.H.stats().maxHp, v = Math.round(mx * 0.1); if (!p.dead && p.hp < mx) { p.hp = Math.min(mx, p.hp + v); C.H.text(C.V(p.pos.x, p.pos.y + 3.2, p.pos.z), `🌿 +${v.toLocaleString()}`, '#9aff9a', 22); C.H.hud(); } }));
      C.at(4.1, () => { C.fx('msBurst_wood', C.tx, C.g0, C.tz, 1.9, { R: 56 }); C.fx('msRing_wood', C.tx, C.g0, C.tz, 1.1, { R: 104, h: 7 }); C.shake(9); boom(C, 2); C.hit('z', foes(C, 66), 9); });
    },
    tick(C, t, dt, el) { if (t < 0.6) C.follow(); show(C, t, 4.6, 0.8); pose(C, t < 0.8 ? 'sweep' : t < 3.9 ? 'call2' : 'slam', 10, el, dt); if (C.G && C.G.md.flap) C.G.md.flap(el, dt, 4); if (t > 0.6 && t < 4) drag(C, 90, 14, dt); } });

  // 4 火・九日焚天：九顆太陽排開，八顆一顆一顆砸，最後一顆最大
  MG.skill({ id: 'ms_yan', name: '九日焚天', icon: '☀️', from: '祝融', cat: '神域絕學・火', el: 'fire', cost: 1200, cd: 60, mult: 52, dur: 6.0, col: '#ffb870', shout: '☀️ 九・日・焚・天！！', minD: 30, dist: 54, cam: { d: 38, h: 12, f: 83, up: 27 }, warm: ['msBurst_fire', 'msRing_fire', 'msPillar_fire', 'msField_fire', 'ShenSun', 'ShenDragon_fire'], ghost: { mesh: 'ShenHuo' }, info: () => '八日各 3 倍、第九日 22 倍、餘火六次各 1 倍，',
    desc: '擊敗祝融習得！九顆太陽從地平線升起，前八顆一顆接一顆砸下去，最後一顆把整片地燒成白晝，合計 52 倍基礎傷害。' + FR + '冷卻 60 秒。',
    start(C) {
      loom(C, 42, 0, -14, 3.6, 'sky'); const a = C.a, G0 = () => C.gy(C.tx, C.tz); C.at(0.15, () => { C.snd('bossCharge', true); C.shake(2); });
      for (let i = 0; i < 9; i++) { const last = i === 8, w = last ? 0 : (i % 2 ? 1 : -1) * (0.30 + Math.floor(i / 2) * 0.27), T0 = last ? 4.05 : 1.75 + i * 0.25, D = last ? 0.62 : 0.5, t0 = 0.12 + i * 0.07;
        C.at(t0, () => { const q = at(C, a + w, 92), h = (last ? 104 : 78 - Math.abs(w) * 26); prop(C, 'ShenSun', T0 - t0, (m, t) => { const s = t + t0, u = sat((s - T0 + D) / D), k = u * u, y = G0(); m.position.set(lerp(q.x, C.tx, k), lerp(y - 26 + (h + 26) * ez(t / 1.2, 2), y + 6, k), lerp(q.z, C.tz, k)); const z = last ? 11 + 21 * sm((s - 2.0) / 1.8) : 10 + 2 * u; m.scale.setScalar(z); m.userData.anim(t + i, sat(t / 0.35)); }, 8); });
        C.at(T0, () => { const y = G0(); if (!last) { const q = at(C, i * 2.4, i ? 9 : 0); C.fx('msBurst_fire', q.x, y, q.z, 1.2, { R: 24 }); if (i % 2 === 0) C.fx('msRing_fire', C.tx, y, C.tz, 0.8, { R: 52, h: 4 }); C.shake(4); boom(C); C.hit('s' + i, foes(C, 36), 3); return; } C.fx('msBurst_fire', C.tx, y, C.tz, 2.0, { R: 66 }); C.fx('msPillar_fire', C.tx, y, C.tz, 1.7, { R: 24, H: 180 }); C.fx('msRing_fire', C.tx, y, C.tz, 1.2, { R: 124, h: 8 }); C.fx('msField_fire', C.tx, y, C.tz, 1.9, { R: 48 }); C.shake(12); boom(C, 2); C.hit('z', foes(C, 70), 22); }); }
      for (let i = 0; i < 6; i++) C.at(4.35 + i * 0.22, () => foes(C, 52).forEach((T) => C.hurt(T, C.atk, 1)));
    },
    tick(C, t, dt, el) { if (t < 3.6) C.follow(); show(C, t, 5.0, 0.8); pose(C, t < 1.5 ? 'sky' : t < 3.6 ? 'call2' : t < 4 ? 'high' : 'slam', t < 4 ? 8 : 26, el, dt); if (t > 3.3 && t < 4.05) C.shake(1.5); } });

  // 5 土・六道鎮獄：地母坐在敵人背後，六隻石手攥住、六掌輪流拍，最後一掌蓋下整片地
  const palm = (C, dx, dz, R, y0, T0, life) => { const x = C.tx + dx, z = C.tz + dz, a = C.a + PI; prop(C, 'ShenPalm', life, (m, t) => { const k = sat((t - T0 + 0.36) / 0.36), u = k * k; m.position.set(x, C.gy(x, z) + R * 0.17 + y0 * (1 - u), z); m.rotation.set(0, a, 0); m.scale.setScalar(R); m.userData.anim(t, sat((t - T0 + 0.75) / 0.3) * sat((life - t) / 0.25), u); }, R); };
  MG.skill({ id: 'ms_tu', name: '六道鎮獄', icon: '🖐️', from: '后土', cat: '神域絕學・土', el: 'earth', cost: 1100, cd: 55, mult: 46, dur: 5.2, col: '#ffd890', shout: '🖐️ 六・道・鎮・獄！！', minD: 30, dist: 54, cam: { d: 36, h: 13, f: 81, up: 22 }, warm: ['msBurst_earth', 'msRing_earth', 'shenGrav', 'shenPetal', 'ShenHand', 'ShenPalm'], ghost: { mesh: 'ShenTu' }, info: () => '六手鎮壓 8 倍、六掌各 3 倍、地母掌 20 倍，施放期間不會受傷，',
    desc: '擊敗后土習得！地母在敵人背後坐下，六隻石手把他攥在原地，六掌輪流拍落，最後一掌蓋住整片大地，合計 46 倍基礎傷害。施放期間大地護著你，不會受傷。' + FR + '冷卻 55 秒。',
    start(C) {
      const g = C.G, a = C.a; C.g0 = C.gy(C.tx, C.tz); if (g) { g.root.rotation.y = a + PI; g.root.scale.setScalar(3.2); g.pose({ p: 'seal', snap: 1, t: 0 }); } C.f = [0, 0, 0, 0, 0, 0, 0]; { const p = C.H.player; p.invulnTimer = Math.max(p.invulnTimer || 0, 5.2); }
      C.at(0.2, () => { C.snd('bossCharge', true); C.shake(4); C.fx('shenGrav', C.tx, C.g0, C.tz, 3.4, { R: 44 }); });
      C.at(0.5, () => { for (let i = 0; i < 6; i++) { const w = i / 6 * TAU, q = at(C, w, 18); prop(C, 'ShenHand', 3.2, (m, t) => { m.position.set(q.x, C.g0, q.z); m.rotation.set(0, w + PI, 0); m.scale.setScalar(36); m.userData.anim(t, sat((3.2 - t) / 0.35), sat(t / 0.3), sm((t - 0.18) / 0.25)); }, 27); } });
      C.at(0.85, () => { C.fx('msBurst_earth', C.tx, C.g0, C.tz, 1.6, { R: 32 }); C.shake(6); boom(C); C.hit('a', foes(C, 38), 8, (T) => C.freeze(T, 2.6)); });
      for (let i = 0; i < 6; i++) { const T0 = 1.4 + i * 0.3, w = i / 6 * TAU * 2.0 + (i % 2) * PI, dx = Math.sin(w) * 13, dz = Math.cos(w) * 13; C.at(T0 - 0.7, () => palm(C, dx, dz, 23, 100, 0.7, 1.2)); C.at(T0 - 0.2, () => { C.f[i % 7] = 1; }); C.at(T0, () => { C.fx('msBurst_earth', C.tx + dx, C.g0, C.tz + dz, 1.2, { R: 21 }); C.shake(5); boom(C); C.hit('p' + i, foes(C, 40), 3); }); }
      C.at(2.75, () => { palm(C, 0, 0, 60, 200, 0.95, 1.65); C.snd('bossCharge', true); }); C.at(3.4, () => { C.f = [1, 1, 1, 1, 1, 1, 1]; });
      C.at(3.7, () => { C.fx('msBurst_earth', C.tx, C.g0, C.tz, 2.1, { R: 66 }); C.fx('msRing_earth', C.tx, C.g0, C.tz, 1.2, { R: 128, h: 9 }); for (let i = 0; i < 8; i++) C.fx('shenPetal', C.tx, C.g0, C.tz, 1.6, { L: 100, rotY: i * PI / 4 }); C.shake(13); boom(C, 2); C.snd('bellToll'); C.hit('z', foes(C, 78), 20); });
    },
    tick(C, t, dt, el) { const g = C.G, a = C.a; if (g) { const q = at(C, a, 52); g.root.position.set(q.x, C.g0 - 46 * (1 - sm(t / 0.8)) - 60 * sm((t - 4.3) / 0.9), q.z); if (g.md.fan) { g.md.fan.forEach((o, i) => { o.h += ((C.f[i] || 0) - o.h) * Math.min(1, dt * 13); C.f[i] = Math.max(0, (C.f[i] || 0) - dt * 1.7); }); if (g.md.halo) g.md.halo(el, 1); } } show(C, t, 4.3, 1.3); pose(C, 'seal', 6, el, dt); if (t < 3.7) drag(C, 100, 24, dt); if (t < 0.8) C.shake(1.4); } });

  // 6 光・永晝天光：六面古鏡圍起來，光在中間來回穿，日環收攏，最後天光直落
  MG.skill({ id: 'ms_guang', name: '永晝天光', icon: '🪞', from: '羲和', cat: '神域絕學・光', el: 'light', cost: 1200, cd: 60, mult: 48, dur: 5.4, col: '#fff0a8', shout: '🪞 永・晝・天・光！！', minD: 30, dist: 54, cam: { d: 37, h: 16, f: 82, up: 18 }, warm: ['msBurst_light', 'msRing_light', 'msPillar_light', 'MsBeam_light', 'ShenMirror', 'ShenSunRing', 'ShenFeather'], ghost: { mesh: 'ShenGuang' }, info: () => '鏡光六輪各 2.5 倍、天光 27 倍、光羽六次各 1 倍，',
    desc: '擊敗羲和習得！六面古鏡把敵人圍住，光在鏡子之間來回貫穿六輪，日環收攏的瞬間，天光直落，敵人連時間都停下來，合計 48 倍基礎傷害。' + FR + '冷卻 60 秒。',
    start(C) {
      loom(C, 40, 0, 10, 4.0, 'float'); const R = 42, H = 15, a0 = C.a + PI / 6, mir = Array.from({ length: 6 }, (_, i) => a0 + i / 6 * TAU); C.hot = 0; C.g0 = C.gy(C.tx, C.tz);
      mir.forEach((w, i) => C.at(0.15 + i * 0.07, () => { C.snd('uiClick'); prop(C, 'ShenMirror', 3.7 - i * 0.07, (m, t) => { const q = at(C, w, R), u = ez(t / 0.45), L = 3.7 - i * 0.07; m.position.set(q.x, C.g0 + H + 34 * (1 - u) + Math.sin(t * 2 + i) * 0.5, q.z); m.rotation.set(0, w + PI + (1 - u) * 4, 0); m.scale.setScalar(11 * (0.3 + 0.7 * u)); m.userData.anim(t, fade(t, L, 0.25, 0.3), C.hot); }, 7.5); }));
      C.at(0.6, () => C.snd('bellToll'));
      for (let k = 0; k < 6; k++) C.at(1.0 + k * 0.36, () => { C.hot = 1; const st = k % 3 === 2 ? 3 : 2, n = st === 3 ? 3 : 6; for (let i = 0; i < n; i++) { const p = at(C, mir[i], R - 2), q = at(C, mir[(i + st) % 6], R - 2), dy = st === 3 ? 0 : -6; prop(C, 'MsBeam_light', 0.5, (m, t) => { if (m.userData.set) m.userData.set({ x: p.x, y: C.g0 + H, z: p.z }, { x: q.x, y: C.g0 + H + dy, z: q.z }, 2.6, fade(t, 0.5, 0.06, 0.26) * 0.8, t + i); }); } C.fx('msBurst_light', C.tx, C.g0, C.tz, 0.8, { R: 18 }); C.shake(3); C.snd('swordWave'); if (k % 2 === 0) boom(C); C.hit('m' + k, foes(C, 44), 2.5); });
      C.at(3.05, () => { C.snd('bossCharge', true); prop(C, 'ShenSunRing', 0.62, (m, t) => { m.position.set(C.tx, C.g0, C.tz); m.userData.anim(t, fade(t, 0.62, 0.12, 0.08), lerp(100, 7, sm(t / 0.6)), 0, -0.02, 20); }); });
      C.at(3.65, () => { C.fx('msPillar_light', C.tx, C.g0, C.tz, 1.8, { R: 25, H: 240 }); C.fx('msBurst_light', C.tx, C.g0, C.tz, 1.9, { R: 60 }); C.fx('msRing_light', C.tx, C.g0, C.tz, 1.2, { R: 124, h: 8 }); C.shake(11); boom(C, 2); C.snd('bellToll'); C.hit('z', foes(C, 74), 27, (T) => C.freeze(T, 2.2)); const n = MOB ? 10 : 18; for (let i = 0; i < n; i++) { const w = i / n * TAU; prop(C, 'ShenFeather', 0.95, (m, t) => { const d = 8 + 96 * ez(t / 0.95, 2), q = at(C, w, d); m.position.set(q.x, C.g0 + 6 + Math.sin(t * 4 + i) * 1.5, q.z); m.rotation.set(0, w, 0); m.scale.setScalar(5); m.userData.anim(t, fade(t, 0.95, 0.08, 0.35)); }, 5); } });
      for (let i = 0; i < 6; i++) C.at(4.0 + i * 0.14, () => { const q = at(C, i * 2.4, 12 + i * 5); C.fx('msPillar_light', q.x, C.g0, q.z, 0.8, { R: 5, H: 110 }); foes(C, 60).forEach((T) => C.hurt(T, C.atk, 1)); });
    },
    tick(C, t, dt, el) { show(C, t, 4.6, 0.75); C.hot = Math.max(t > 3.0 && t < 3.65 ? 1 : 0, (C.hot || 0) - dt * 3.2); pose(C, t < 3.0 ? 'cast2' : 'sky', 8, el, dt); if (C.G) { C.G.root.position.y = C.ly + Math.sin(el * 2) * 0.8; if (C.G.md.halo) C.G.md.halo(el, 1); } if (t < 3.65) drag(C, 80, 12, dt); } });

  // 7 風・天罡風眼：颱風把敵人困在眼裡，風神繞著他一刀一刀割，最後八刀一起落下
  MG.skill({ id: 'ms_feng', name: '天罡風眼', icon: '🌀', from: '飛廉', cat: '神域絕學・風', el: 'wind', cost: 1200, cd: 60, mult: 50, dur: 5.2, col: '#c0ffe8', shout: '🌀 天・罡・風・眼！！', minD: 26, dist: 50, cam: { d: 38, h: 18, f: 83, up: 12 }, warm: ['msBurst_wind', 'msRing_wind', 'shenCut', 'ShenEye', 'ShenTwist_wind'], ghost: { mesh: 'ShenFeng' }, info: () => '真空斬十四刀各 1.5 倍、天罡八斬 29 倍，施放期間衝刺不用等冷卻，',
    desc: '擊敗飛廉習得！颱風把敵人困在風眼裡，風神繞著他狂奔，連割十四刀，最後八刀同時落下，合計 50 倍基礎傷害。風起的時候，你的衝刺不用等冷卻。' + FR + '冷卻 60 秒。',
    start(C) {
      const g = C.G; if (g) { g.root.scale.setScalar(2.6); g.pose({ p: 'lance', snap: 1, t: 0 }); } C.g0 = C.gy(C.tx, C.tz); C.w0 = C.a + PI;
      C.at(0.1, () => { C.snd('bossCharge', true); prop(C, 'ShenEye', 4.6, (m, t) => { m.position.set(C.tx, C.g0, C.tz); if (m.userData.set) m.userData.set(0, 0, 17, 108); m.userData.anim(t * 1.3, fade(t, 4.6, 0.6, 0.6) * 0.72); }); });
      for (let i = 0; i < 4; i++) C.at(0.25 + i * 0.1, () => prop(C, 'ShenTwist_wind', 4.0, (m, t) => { const q = at(C, C.a + PI / 4 + i * PI / 2 + t * 1.7, 58 - t * 5); m.position.set(q.x, C.gy(q.x, q.z), q.z); m.rotation.set(0, 0, 0); m.scale.setScalar(1.25); m.userData.anim(t, fade(t, 4.0, 0.5, 0.5) * 0.55); }, 1.25));
      const cut = (w, L, wd, life) => { const q = at(C, w, -L / 2); C.fx('shenCut', q.x, C.g0, q.z, life, { L, w: wd, rotY: w }); };
      for (let i = 0; i < 14; i++) C.at(0.8 + i * 0.205, () => { cut(C.a + i * 2.4, 92, 4.2, 1.0); C.snd('swordWave'); if (i % 3 === 0) { C.shake(3.5); C.snd('dash'); } C.hit('c' + i, foes(C, 44), 1.5); });
      C.at(3.75, () => { C.snd('bossCharge', true); C.shake(3); }); C.at(4.05, () => { for (let i = 0; i < 8; i++) cut(C.a + i * PI / 8, 170, 6, 1.1); C.fx('msBurst_wind', C.tx, C.g0, C.tz, 1.8, { R: 58 }); C.fx('msRing_wind', C.tx, C.g0, C.tz, 1.1, { R: 130, h: 9 }); C.shake(12); boom(C, 2); C.snd('swordWave'); C.hit('z', foes(C, 78), 29); });
    },
    tick(C, t, dt, el) { const g = C.G; C.H.player.dashCooldown = 0; if (t < 0.1) C.follow(); if (g) { const w = C.w0 + t * 2.7, q = at(C, w, 40 - 4 * sm(t / 4)); if (g.md.gait) { g.md.gait.mv = t < 3.8 ? 1 : 0; g.md.gait.rear = t < 3.8 ? 0 : 1; } g.root.position.set(q.x, C.g0, q.z); g.root.rotation.y = t < 3.8 ? w + PI / 2 : w + PI; } show(C, t, 4.4); pose(C, t < 3.8 ? 'lance' : 'bow', 12, el, dt); if (t < 4.05) { drag(C, 110, 34, dt); C.shake(0.6); } } });
})();
