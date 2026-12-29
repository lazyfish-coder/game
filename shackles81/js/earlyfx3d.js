// 前期五大 Boss 的招式特效：刀疤劉（赤火）、血狼王／血狼神（血月）、無名殘魂（青玉）、宗主玄機子（金劍）。
// 一次性特效註冊在 EMPRESS_FX，用 spawnBossVfx('ev' + 主題 + 招式, …) 呼叫；飛行物用 bossFxMesh('Ev…')，anim(age, k)。全部進物件池重用。
(() => {
  const E = window.Entities3D; if (!E || !E._kit) return;
  const SG = window.Shengdi3D, K = E._kit, FX = K.EMPRESS_FX, G = K._efxG, PI = Math.PI, TAU = PI * 2, MOB = window.GAME_DEVICE === 'mobile';
  const sat = (v) => Math.max(0, Math.min(1, v)), ease = (v, n = 3) => 1 - Math.pow(1 - sat(v), n), pulse = (p, a, b) => sat(p / a) * sat((1 - p) / b), hs = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  // 主題：c0 亮、c1 主色、pal 能量材質色盤、hot 高溫核心色盤、rock 岩塊裂縫光色
  const TH = {
    Fire: { c0: 0xffd080, c1: 0xff5210, pal: 'ember', hot: 'emberHot', rock: [0xffb040, 0xff3a08], stone: [0x1c1512, 0x4a3024] },
    Blood: { c0: 0xff5058, c1: 0xe0081f, pal: 'gore', hot: 'goreHot', rock: [0xff5060, 0xb00018], stone: [0x16080c, 0x401420] },
    Jade: { c0: 0x9cffd0, c1: 0x18c480, pal: 'jade', hot: 'jadeHot', rock: [0xa0ffd0, 0x18b878], stone: [0x14201e, 0x34524a] },
    Gold: { c0: 0xfff0b8, c1: 0xffa820, pal: 'amber', hot: 'amberHot', rock: [0xffe090, 0xff9010], stone: [0x2a2014, 0x5c4828] }
  };
  // 比共用色盤更深更飽和的顏色：[亮部, 中間, 暗部, 遮蔽度]
  const PAL = { ember: [0xff7a18, 0xf03404, 0x5a0800, 0.94], emberHot: [0xffc860, 0xff7a10, 0xb82800, 0.75], amber: [0xffce60, 0xff9612, 0x7a3a02, 0.85], amberHot: [0xffeeb4, 0xffb83a, 0xb86808, 0.7], gore: [0xff2c38, 0xc20418, 0x240006, 0.95], goreHot: [0xff7a70, 0xff1428, 0x7a000e, 0.85], jade: [0x74f0b4, 0x12b874, 0x023024, 0.88], jadeHot: [0xc8ffe2, 0x4cf0a4, 0x0a8458, 0.7] };
  const energy = (f, type, geo, pal, o, parent) => { const P = PAL[pal], m = K._fxAdd(f, type, geo, P ? 'fire' : pal, o, parent); if (P) { const u = m.material.fx; [0, 1, 2].forEach((i) => { u['c' + i].value = new THREE.Color(P[i]); }); u.uK.value = P[3]; } return m; };
  const flame = (f, geo, pal, o, parent) => energy(f, 'flame', geo, pal, o, parent);
  const dark = (f, geo, color, parent) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.renderOrder = -1; (parent || f.g).add(m); return m; };

  // ── 共用形狀（每種只建一次）──
  const cloud = (mode, n) => G(`ev_cloud_${mode}_${n}`, () => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 0.35 + hs(i, 1) * 0.65, u = hs(i, 2) * 2 - 1, k = Math.sqrt(1 - u * u); p.set(mode === 'ball' ? [Math.cos(a) * k * r, u * r, Math.sin(a) * k * r] : [Math.cos(a) * r, hs(i, 3) * (mode === 'ring' ? 0.12 : 1), Math.sin(a) * r], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g; });
  const vase = () => G('ev_vase', () => new THREE.CylinderGeometry(1, 0.55, 1, 28, 6, true)); // 上寬下窄：噴發的火舌
  // 弧形刀光：半徑 1、朝 +z；v＝0 外緣、1 內緣
  const arc = (span, thick) => G(`ev_arc${span}_${thick}`, () => K._loftBuilder().surf(44, 5, (u, v) => { const a = (u - 0.5) * span, q = Math.pow(Math.sin(u * PI), 0.75), r = 1 - v * thick * q; return [Math.sin(a) * r, Math.sin(v * PI) * 0.03 * q, Math.cos(a) * r, 0xffffff]; }).build());
  // 爪痕：n 道並排的彎月裂口，立在 xy 平面、往 +z 鼓起
  const gash = (n, w) => G(`ev_gash${n}_${w}`, () => { const b = K._loftBuilder(); for (let i = 0; i < n; i++) { const c = i - (n - 1) / 2, L = 1 - Math.abs(c) * 0.13; b.surf(26, 3, (u, v) => { const t = u * 2 - 1, q = 1 - t * t; return [c * 0.36 + q * 0.2 + (v - 0.5) * w * Math.pow(q, 0.8), t * L + c * 0.05, q * 0.32 - Math.abs(c) * 0.06, 0xffffff]; }); } return b.build(); });
  // 空間裂口：亂向的長梭，散在半徑 1 的球內
  const cuts = (seed, w) => G(`ev_cuts${seed}_${w}`, () => { const b = K._loftBuilder(); for (let i = 0; i < 6; i++) { const a = hs(i, seed) * TAU, e = (hs(i, seed + 3) - 0.5) * 1.5, L = 0.7 + hs(i, seed + 5) * 0.6, c = [(hs(i, seed + 7) - 0.5) * 0.9, 0.32 + (hs(i, seed + 8) - 0.5) * 0.5, (hs(i, seed + 9) - 0.5) * 0.9], d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], s = [-Math.sin(a), 0.3, Math.cos(a)]; b.surf(14, 2, (u, v) => { const t = u * 2 - 1, q = (1 - Math.abs(t)) * w * (v - 0.5); return [c[0] + d[0] * t * L + s[0] * q, c[1] + d[1] * t * L + s[1] * q, c[2] + d[2] * t * L + s[2] * q, 0xffffff]; }); } return b.build(); });
  // 地刺：從中心往外炸開、有稜角的岩錐（半徑 1）
  const spikes = (st) => G('ev_spikes' + st[0], () => {
    const P = [], C = [], c0 = new THREE.Color(st[0]), c1 = new THREE.Color(st[1]), tri = (a, b, c, k) => { P.push(...a, ...b, ...c); for (const q of k) { const m = c0.clone().lerp(c1, q); C.push(m.r, m.g, m.b); } };
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * TAU + hs(i) * 0.25, r = 0.34 + hs(i, 1) * 0.56, h = (0.12 + hs(i, 2) * 0.26) * (1.25 - r * 0.45), w = 0.035 + hs(i, 3) * 0.045, o = 0.06 + r * 0.2, n = 5, cx = Math.cos(a), sx = Math.sin(a), bs = [], md = [], tip = [cx * (r + o), h, sx * (r + o)];
      for (let k = 0; k < n; k++) { const t = k / n * TAU + hs(i, k) * 0.7, ww = w * (0.8 + hs(i, k + 9) * 0.5); bs.push([cx * r + Math.cos(t) * ww, -0.05, sx * r + Math.sin(t) * ww]); const f = 0.52 + hs(i, k + 4) * 0.14, q = ww * 0.72; md.push([cx * (r + o * f) + Math.cos(t) * q, h * f, sx * (r + o * f) + Math.sin(t) * q]); }
      for (let k = 0; k < n; k++) { const e = (k + 1) % n; tri(bs[k], md[k], bs[e], [0, 0.45, 0]); tri(bs[e], md[k], md[e], [0, 0.45, 0.45]); tri(md[k], tip, md[e], [0.45, 1, 0.45]); }
    }
    const g = new THREE.BufferGeometry(), at = (n, v, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v), k)); at('position', P, 3); at('color', C, 3); at('uv', new Array(P.length / 3 * 2).fill(0), 2); g.computeVertexNormals(); return g;
  });
  // 劍：沿 +z，劍尖在 z＝1、護手在 0
  const sword = (kind) => G('ev_sword' + kind, () => {
    const b = K._hardBuilder(), [a, c, g, d] = { jade: [0xe6fff4, 0x4fdca6, 0x2a8f78, 0x0c3a34], gold: [0xfffbe2, 0xffd060, 0xd88a20, 0x6a3410], fire: [0xffe0a0, 0xff7a20, 0x7a2410, 0x2a0a06] }[kind];
    if (kind === 'fire') { K._zxBlade(b, [[0, 0.075, 0.022], [0.12, 0.085, 0.024], [0.6, 0.11, 0.022], [0.84, 0.125, 0.018], [1, 0.012, 0.004]], a, c); for (let i = 0; i < 5; i++) b.at(0.085 + i * 0.006, 0, 0.16 + i * 0.13, 0, 0.5, 0).box(0.05, 0.02, 0.05, g); b.at(0, 0, 0).box(0.26, 0.06, 0.05, g); }
    else { K._zxBlade(b, [[0, 0.05, 0.016], [0.08, 0.046, 0.018], [0.62, 0.04, 0.015], [0.88, 0.046, 0.013], [1, 0.002, 0.002]], a, c); b.at(0, 0, 0.3).box(0.012, 0.04, 0.5, g); for (const s of [-1, 1]) { b.at(s * 0.07, 0, 0.012, 0, s * -0.6, 0).box(0.11, 0.04, 0.035, g); b.at(s * 0.125, 0, 0.05, 0, s * -1.1, 0).box(0.06, 0.03, 0.026, a); } b.at(0, 0, 0.004).box(0.05, 0.055, 0.05, a); }
    b.at(0, 0, -0.1).box(0.026, 0.03, 0.18, d); b.at(0, 0, -0.2).box(0.045, 0.045, 0.035, g); return b.build();
  });
  const solid = (geo) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0, fog: false, side: THREE.DoubleSide }));
  const lit = (geo, em, rim, o = {}) => { const m = K._sculptMat(Object.assign({ rough: 0.42, metal: 0.2, ns: 2, bump: 0.03, vary: 0.3, env: 0.5, rim: 1.1, rimC: rim, emissive: em, ei: 0.55 }, o)); m.transparent = true; m.opacity = 0; m.fog = false; return new THREE.Mesh(geo, m); };
  const helix = (n, w, tp) => { const g = K._gHelix(n, w, tp); if (g.getAttribute && !g.getAttribute('normal')) g.computeVertexNormals(); return g; }; // 能量材質需要法線
  const shard = (c) => G('ev_shard' + c, () => { const g = new THREE.DodecahedronGeometry(1, 0); return SG && SG.kit ? SG.kit.tint(g, c) : g; });
  // 狼首：上下顎分開，咬合點在原點、朝 +z
  const jaw = (up) => G('ev_jaw' + up, () => {
    const b = K._loftBuilder(), A = 0xb01020, D = 0x34030a, B = 0x700814, T = 0xffeedd, s = up ? 1 : -1;
    if (up) {
      b.loft([[0, 0.42, -1.7, 0.5, 0.52, D], [0, 0.62, -1.15, 0.66, 0.6, B], [0, 0.64, -0.6, 0.6, 0.46, A], [0, 0.5, -0.12, 0.42, 0.33, A], [0, 0.38, 0.4, 0.31, 0.24, A], [0, 0.34, 0.86, 0.27, 0.21, B], [0, 0.3, 1.06, 0.15, 0.13, D]], { seg: 22, sub: 5 });
      b.orb(0, 0.42, 1.04, 0.12, 0.085, 0.07, 0x120204, 10); // 鼻頭
      for (const x of [-1, 1]) {
        b.tuft([x * 0.34, 1.0, -1.0], [x * 0.46, 1.78, -1.28], 0.2, B, D, 0); b.tuft([x * 0.34, 1.02, -0.93], [x * 0.43, 1.55, -1.1], 0.1, A, A, 0); // 耳
        b.orb(x * 0.34, 0.74, -0.24, 0.13, 0.055, 0.12, 0xffd040, 10); b.tuft([x * 0.14, 0.86, -0.02], [x * 0.52, 0.95, -0.5], 0.1, D, D, 0); // 眼、眉骨
for (let i = 0; i < 22; i++) { const q = i / 21, a = q * 2.5 - 0.15, r = 0.5 + hs(i, 5) * 0.16, l = 0.55 + hs(i) * 0.5; b.tuft([x * Math.sin(a) * r, 0.62 + Math.cos(a) * r * 0.85, -0.95 - hs(i, 1) * 0.45], [x * Math.sin(a) * r * 1.28, 0.6 + Math.cos(a) * r * 1.05, -1.35 - l], 0.085, i % 3 ? B : A, D, 0.03); } // 鬃毛一圈往後貼
      }
    } else { b.loft([[0, -0.42, -1.4, 0.44, 0.28, D], [0, -0.4, -0.7, 0.42, 0.2, B], [0, -0.3, 0.1, 0.28, 0.13, A], [0, -0.24, 0.8, 0.18, 0.1, B], [0, -0.22, 0.95, 0.08, 0.06, D]], { seg: 16, sub: 5 }); b.loft([[0, -0.2, -0.8, 0.2, 0.05, 0x8a1020], [0, -0.14, 0.1, 0.17, 0.045, 0xc02838], [0, -0.12, 0.6, 0.08, 0.03, 0xc02838]], { seg: 10, sub: 4 }); }
    for (const x of [-1, 1]) for (let i = 0; i < 7; i++) { const z = 0.88 - i * 0.2, w = 0.2 + i * 0.03, l = i === 0 ? 0.5 : 0.15 + (i % 2) * 0.09; b.tuft([x * w, s * 0.18, z], [x * w * 0.9, s * (0.18 - l), z + 0.07], i === 0 ? 0.06 : 0.04, T, T, 0); }
    return b.build();
  });
  const moonTex = () => moonTex.t || (moonTex.t = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256); const r = g.createRadialGradient(-50, -50, 20, 0, 0, 186); r.addColorStop(0, '#ffd8c8'); r.addColorStop(0.45, '#ff5a4a'); r.addColorStop(0.85, '#c01024'); r.addColorStop(1, '#6a0010'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 184, 0, 7); g.fill(); for (let i = 0; i < 46; i++) { const a = hs(i, 1) * TAU, d = Math.sqrt(hs(i, 2)) * 150, s = 6 + hs(i, 3) * 34; g.globalAlpha = 0.1 + hs(i, 4) * 0.2; g.fillStyle = i % 3 ? '#7a0214' : '#ffb0a0'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, 7); g.fill(); } return new THREE.CanvasTexture(c); })());

  // ── 一次性特效 ──
  const make = {
    // 橫掃刀光。R 半徑、tilt 傾斜、dir ±1 揮砍方向
    Slash: (t) => () => {
      const f = K._efx(), T = new THREE.Group(), S = new THREE.Group(); f.g.add(T); T.add(S);
      const L = [[t.pal, 1, 0.55, 0.2, 0.6, 0.72], [t.hot, 0.97, 0.5, 0.05, 0.4, 0.28], [t.pal, 1.16, 0.15, 0.6, 0.75, 0.72]].map(([pal, s, b, tp, fb, th]) => { const m = flame(f, arc(3.6, th), pal, { p: 18, s: 1.5, spd: 2.8, tip: tp, bias: b, rim: 0, a: 0.01, b: fb }, S); m.scale.set(s, 1, s); return m; });
      const e = f.mesh(arc(3.3, 0.035), t.c0, 0, null, S), gl = f.mesh(K._gFlat(), t.c1, 0, K._texGlow(), T), sp = f.points(cloud('ring', 60), t.c0, 0, 0.5, S); e.position.y = 0.05;
      f.g.userData.anim = (p, age, el, o) => {
        const R = o.R || 6, d = o.dir || 1, q = ease(p / 0.42), k = pulse(p, 0.06, 0.62); T.rotation.set(o.pitch || 0, 0, o.tilt || 0); S.rotation.y = d * (-1.7 + 2.0 * q + p * 0.3); S.scale.set(R * (0.82 + 0.3 * q), R * (0.82 + 0.3 * q), R * (0.82 + 0.3 * q));
        L[0].o(k * 1.15); L[1].o(k * sat(1.3 - p * 1.6) * 0.75); L[2].o(k * 0.7); e.material.opacity = sat(1 - p * 2.1) * 0.85; gl.scale.setScalar(R * 2.4); gl.material.opacity = k * 0.18; sp.scale.setScalar(1 + p * 0.45); sp.material.size = R * 0.06; sp.material.opacity = k;
      };
      return f.g;
    },
    // 重擊落地：裂地、火牆、岩刺、碎石
    Slam: (t) => () => {
      const f = K._efx(), rock = K._sculptMat({ rough: 0.9, ns: 1.2, bump: 0.1, vary: 0.4, crack: 1, cs: 1.4, cw: 0.16, hot: t.rock[0], warm: t.rock[1] });
      const ck = f.mesh(K._gFlat(), t.c1, 0, K._texCrack()), gl = f.mesh(K._gFlat(), t.c1, 0, K._texGlow()), rg = [0, 1].map((i) => f.mesh(K._gFlat(), i ? t.c1 : t.c0, 0, K._texRing())), rays = f.sprite(t.c0, 0, 1, K._texRays()), fl = f.sprite(t.c0, 0, 1);
      const wall = flame(f, K._gCyl(), t.pal, { p: 22, s: 1.1, spd: 2, tip: 0.95, bias: 0.25, a: 0.03, b: 0.6, rim: 0.4 }), jet = flame(f, vase(), t.pal, { p: 11, s: 1.7, spd: 3, tip: 1.0, bias: 0.3, b: 0.55, rim: 0.7 }), core = flame(f, vase(), t.hot, { p: 7, s: 1.6, spd: 4, tip: 1.0, bias: 0.45, b: 0.6, rim: 1.2 });
      const sk = new THREE.Mesh(spikes(t.stone), rock); f.g.add(sk); const pt = f.points(cloud('ball', 90), t.c0, 0, 1), deb = K._fxDebris(f, MOB ? 6 : 10, rock, 1, 1, shard(t.stone[1]));
      const D = f.g.children.slice(-(MOB ? 6 : 10)); ck.position.y = 0.12; gl.position.y = 0.1; rg.forEach((r, i) => { r.position.y = 0.2 + i * 0.12; });
      f.g.userData.anim = (p, age, el, o) => {
        const R = o.R || 7, k = 1 - p, e = ease(p), w = R * (0.2 + ease(p / 0.55) * 0.85), h = R * (o.h || 1.3) * ease(age / 0.22);
        fl.position.y = rays.position.y = R * 0.25; fl.material.opacity = sat(1 - p * 7) * 0.7; fl.scale.setScalar(R * (1.2 + e)); rays.material.opacity = sat(1 - p * 3) * 0.75; rays.scale.setScalar(R * (1.4 + e * 1.8)); rays.material.rotation = age;
        ck.scale.set(R * 2.2, 1, R * 2.2); ck.material.opacity = sat(k * 1.8); gl.scale.set(R * 2.7, 1, R * 2.7); gl.material.opacity = k * k * 0.55;
        rg.forEach((r, i) => { const q = sat((p - i * 0.08) / 0.5); K._setRingR(r, R * (0.2 + ease(q) * (1.2 - i * 0.25))); r.material.opacity = q > 0 ? 1 - q : 0; });
        wall.scale.set(w, R * 0.45 * k + 0.05, w); wall.position.y = R * 0.22 * k; wall.o(sat(k * 1.4)); jet.scale.set(R * (0.22 + e * 0.12), h + 0.05, R * (0.22 + e * 0.12)); jet.position.y = h / 2; jet.material.fx.uBias.value = 0.3 - p * 0.7; jet.o(sat(k * 1.5)); core.scale.set(R * 0.15 * k + 0.03, h * 0.8 + 0.05, R * 0.15 * k + 0.03); core.position.y = h * 0.4; core.o(sat(1 - p * 2.6));
        const s = ease(age / 0.16) * sat((1 - p) / 0.35); sk.scale.set(R * 0.98, R * s + 0.01, R * 0.98); sk.visible = o.rock !== 0 && s > 0.02; pt.scale.setScalar(R * e * 1.15); pt.position.y = R * 0.2; pt.material.size = R * 0.08; pt.material.opacity = k; deb(age, 40); const c = R * 0.05 * sat(k * 3); D.forEach((m, i) => { m.scale.setScalar(c * (0.5 + hs(i) * 0.9)); m.position.x *= R; m.position.z *= R; m.position.y = Math.max(0.1, R * (1.7 * age * (0.7 + hs(i, 2) * 0.7) - 2.3 * age * age)); });
      };
      return f.g;
    },
    // 蓄力：法陣＋吸聚靈光＋光柱。R 判定半徑、y 靈光高度
    Cast: (t) => () => {
      const f = K._efx(), pool = energy(f, 'pool', K._gFlat(), t.pal, { s: 2.4, spd: 0.8, bias: -0.05 }), seal = f.mesh(K._gFlat(), t.c1, 0, K._texSeal(false)), s2 = f.mesh(K._gFlat(), t.c0, 0, K._texSeal(true)), rg = [0, 1].map(() => f.mesh(K._gFlat(), t.c0, 0, K._texRing())), col = flame(f, K._gCyl(), t.pal, { p: 14, s: 1.4, spd: 2.4, tip: 0.7, bias: 0.15, a: 0.05, b: 0.7, rim: 0.8 });
      const pt = f.points(cloud('ball', 70), t.c0, 0, 0.5), up = f.points(cloud('col', 50), t.c1, 0, 0.5), gl = f.sprite(t.c1, 0, 1), st = f.sprite(t.c0, 0, 1, K._texRays()); pool.position.y = 0.1; seal.position.y = 0.16; s2.position.y = 0.22; rg.forEach((r) => { r.position.y = 0.26; });
      f.g.userData.anim = (p, age, el, o) => {
        const R = o.R || 6, y = o.y || 2.4, k = pulse(p, 0.12, 0.1); pool.scale.set(R * 2, 1, R * 2); pool.fill(Math.max(0.03, p)); pool.o(k * 0.75 * (o.warn === 0 ? 0 : 1)); seal.scale.set(R * 1.9, 1, R * 1.9); seal.rotation.y = age * 1.1; seal.material.opacity = k * (0.35 + p * 0.4); s2.scale.set(R * 1.15, 1, R * 1.15); s2.rotation.y = -age * 1.9; s2.material.opacity = k * 0.5;
        rg.forEach((r, i) => { const q = (age * 1.6 + i * 0.5) % 1; K._setRingR(r, R * (1.15 - q * 0.95)); r.material.opacity = k * q * 0.85; }); const w = R * (0.5 - p * 0.18); col.scale.set(w, R * (0.7 + p * 1.1), w); col.position.y = R * (0.35 + p * 0.55); col.o(k * (0.22 + p * 0.33));
        const q = (age * 1.9) % 1; pt.position.y = gl.position.y = st.position.y = y; pt.scale.setScalar(R * (1.1 - q)); pt.rotation.y = age * 3; pt.material.size = R * 0.07; pt.material.opacity = k * sat(q * 3); up.scale.set(R * 0.8, R * 1.2, R * 0.8); up.position.y = ((age * 1.4) % 1) * R * 0.5; up.rotation.y = age; up.material.size = R * 0.05; up.material.opacity = k * 0.8;
        gl.scale.setScalar(R * (0.35 + p * 0.6)); gl.material.opacity = k * (0.35 + p * 0.5); st.scale.setScalar(R * (0.4 + p * 1.1)); st.material.rotation = age * 1.6; st.material.opacity = k * p * 0.9;
      };
      return f.g;
    },
    // 旋風：三層刀光繞圈＋火龍捲
    Vortex: (t) => () => {
      const f = K._efx(), A = [0, 1, 2].map((i) => { const g = new THREE.Group(), a = flame(f, arc(4.4, 0.5), i === 1 ? t.hot : t.pal, { p: 20, s: 1.4, spd: 3, tip: 0.2, bias: 0.5, rim: 0, a: 0.01, b: 0.6 }, g), b = f.mesh(arc(3.3, 0.07), t.c0, 0, null, g); f.g.add(g); return { g, a, b }; });
      const v = [0, 1].map((i) => flame(f, helix(i ? 2 : 3, 0.35, 0), t.pal, { p: 10, s: 2, spd: 3, tip: 0.3, bias: 0.4, rim: 0, a: 0.1, b: 0.4 })), cy = flame(f, K._gCyl(), t.pal, { p: 18, s: 1.6, spd: 2.6, tip: 0.8, bias: 0.25, a: 0.04, b: 0.6, rim: 0.5 }), rg = f.mesh(K._gFlat(), t.c1, 0, K._texRing()), gl = f.mesh(K._gFlat(), t.c1, 0, K._texGlow()), pt = f.points(cloud('col', 90), t.c0, 0, 0.5); rg.position.y = 0.2; gl.position.y = 0.12;
      f.g.userData.anim = (p, age, el, o) => {
        const R = o.R || 7, k = pulse(p, 0.1, 0.3), e = ease(p / 0.3), h = R * (o.h || 0.8); A.forEach((q, i) => { q.g.position.y = h * (0.16 + i * 0.26); q.g.rotation.set(Math.sin(i * 2) * 0.12, age * (13 - i * 2) * (o.dir || 1) + i * 2.1, 0.1 - i * 0.08); q.g.scale.setScalar(R * (0.7 + 0.32 * e - i * 0.1)); q.a.o(k * 1.1); q.b.material.opacity = k * 0.8; });
        v.forEach((m, i) => { m.rotation.set(-PI / 2, 0, age * (9 + i * 4)); m.scale.set(R * (0.5 + i * 0.2), R * (0.5 + i * 0.2), h * 1.5); m.o(k * 0.6); }); cy.scale.set(R * 0.92 * e + 0.05, h, R * 0.92 * e + 0.05); cy.position.y = h / 2; cy.rotation.y = age * 5; cy.o(k * 0.7); K._setRingR(rg, R * (0.4 + e * 0.65)); rg.material.opacity = k * 0.8; gl.scale.setScalar(R * 2.4); gl.material.opacity = k * 0.5; pt.scale.set(R, h * 1.8, R); pt.rotation.y = age * 7; pt.material.size = R * 0.06; pt.material.opacity = k;
      };
      return f.g;
    },
    // 巨爪：四道裂口撕開空氣。roll 斜度、flat＝1 時貼地
    Claw: (t) => () => {
      const f = K._efx(), S = new THREE.Group(); f.g.add(S); const n = 4, b = dark(f, gash(n, 0.1), 0x12020a, S), a = flame(f, gash(n, 0.3), t.pal, { p: 12, s: 0.8, spd: 1.8, tip: 0, bias: 0.4, rim: 0, a: 0.4, b: 0.4 }, S), c = f.mesh(gash(n, 0.022), t.c0, 0, null, S), gl = f.sprite(t.c1, 0, 1), st = f.sprite(t.c1, 0, 1, K._texRays()), pt = f.points(cloud('ball', 60), t.c0, 0, 0.5);
      f.g.userData.anim = (p, age, el, o) => {
        const R = o.R || 3, e = ease(p / 0.16), k = sat((1 - p) / 0.55); S.rotation.set(o.flat ? -PI / 2 : 0, 0, o.roll === undefined ? -0.6 : o.roll); S.scale.set(R * (0.9 + p * 0.25), R * (0.15 + e * 0.95), R); S.position.z = o.flat ? 0 : R * p * 0.35;
        b.material.opacity = k * 0.85 * e; a.o(k * 1.05 * e); c.material.opacity = sat(1 - p * 2.2) * 0.85; gl.scale.setScalar(R * 3); gl.material.opacity = sat(1 - p * 2.5) * 0.35; st.scale.setScalar(R * (1.4 + p * 2)); st.material.rotation = o.roll || 0; st.material.opacity = sat(1 - p * 4); pt.scale.setScalar(R * (0.4 + ease(p) * 1.2)); pt.material.size = R * 0.09; pt.material.opacity = k;
      };
      return f.g;
    },
    // 空間斬：七道亂向裂口，分兩批閃現，裂口內是黑的
    Cuts: (t) => () => {
      const f = K._efx(), P = [1, 2].map((s) => { const g = new THREE.Group(); f.g.add(g); return { g, b: dark(f, cuts(s, 0.075), 0x02060a, g), a: flame(f, cuts(s, 0.24), t.pal, { p: 9, s: 0.7, spd: 1.4, tip: 0, bias: 0.42, rim: 0, a: 0.42, b: 0.42 }, g), c: f.mesh(cuts(s, 0.02), t.c0, 0, null, g) }; });
      const rg = f.mesh(K._gFlat(), t.c1, 0, K._texRing()), gl = f.sprite(t.c1, 0, 1), pt = f.points(cloud('ball', 80), t.c0, 0, 0.5); rg.position.y = 0.2;
      f.g.userData.anim = (p, age, el, o) => {
        const R = o.R || 8; P.forEach((q, i) => { const t2 = sat((p - i * 0.18) / 0.82), e = ease(t2 / 0.12), k = t2 > 0 ? sat((1 - t2) / 0.6) : 0; q.g.scale.setScalar(R * (0.35 + 0.65 * e)); q.b.material.opacity = k * 0.9; q.a.o(k * 1.2); q.c.material.opacity = sat(1 - t2 * 2) * (t2 > 0 ? 1 : 0); });
        K._setRingR(rg, R * (0.3 + ease(p) * 0.85)); rg.material.opacity = (1 - p) * 0.8; gl.position.y = pt.position.y = R * 0.3; gl.scale.setScalar(R * 1.8); gl.material.opacity = sat(1 - p * 2.5) * 0.25; pt.scale.setScalar(R * (0.5 + p * 0.6)); pt.material.size = R * 0.05; pt.material.opacity = 1 - p;
      };
      return f.g;
    },
    // 爆散：瞬身、命中、現身用
    Burst: (t) => () => {
      const f = K._efx(), sm = flame(f, K._gBall(), t.pal, { p: 9, s: 3, spd: 1.6, tip: 0, bias: 0.05, rim: 0.5, a: 0.01, b: 0.01 }), jet = flame(f, K._gCyl(), t.pal, { p: 7, s: 1.8, spd: 2.6, tip: 0.7, bias: 0.3, b: 0.5, rim: 1 }), rg = f.mesh(K._gFlat(), t.c1, 0, K._texRing()), st = f.sprite(t.c0, 0, 1, K._texRays()), pt = f.points(cloud('ball', 60), t.c0, 0, 0.5); rg.position.y = 0.15;
      f.g.userData.anim = (p, age, el, o) => { const R = o.R || 3, e = ease(p), k = 1 - p, y = R * 0.45; sm.position.y = pt.position.y = st.position.y = y; sm.scale.setScalar(R * (0.3 + e * 0.6)); sm.material.fx.uBias.value = 0.12 - p * 0.6; sm.o(sat(k * 1.3) * 0.6); jet.scale.set(R * 0.3, R * 1.5 * e + 0.05, R * 0.3); jet.position.y = R * 0.75 * e; jet.o(k * 0.9); K._setRingR(rg, R * (0.2 + e)); rg.material.opacity = k; st.scale.setScalar(R * (0.8 + e * 1.4)); st.material.opacity = sat(1 - p * 2.6); st.material.rotation = age * 2; pt.scale.setScalar(R * (0.2 + e)); pt.material.size = R * 0.1; pt.material.opacity = k; };
      return f.g;
    }
  };
  for (const n in TH) for (const k in make) FX[`ev${n}${k}`] = make[k](TH[n]);

  // 刀疤劉【裂地重斬】：比大殿柱子還粗的烈焰巨劍，蓄力時在頭頂凝聚、hit 秒時劈下。L 劍長
  FX.evFireBlade = () => {
    const f = K._efx(), P = new THREE.Group(), H = new THREE.Group(); f.g.add(P); P.add(H); const b = lit(sword('fire'), 0xc02c00, 0xffb050, { metal: 0.5, rough: 0.35, ei: 0.9 }); H.add(b); H.rotation.z = 0.5;
    const au = flame(f, K._gPipe(), 'ember', { p: 9, s: 2.6, spd: 2.6, tip: 0.3, bias: -0.12, a: 0.05, b: 0.3, rim: 0.3 }, H), a2 = flame(f, K._gPipe(), 'emberHot', { p: 7, s: 3, spd: 3.6, tip: 0.3, bias: -0.3, a: 0.05, b: 0.3, rim: 0.2 }, H), tr = flame(f, arc(1.5, 0.75), 'ember', { p: 9, s: 2, spd: 2.4, tip: 0, bias: 0.12, rim: 0, a: 0.3, b: 0.3 }), gl = f.sprite(0xff7a20, 0, 1); au.scale.set(0.2, 0.11, 1.06); a2.scale.set(0.13, 0.07, 1.02);
    f.g.userData.anim = (p, age, el, o) => {
      const L = o.L || 12, h = o.hit || 0.7, up = ease(age / (h * 0.55)), sw = sat((age - h + 0.13) / 0.13), aft = Math.max(0, age - h), k = up * sat(1 - aft / 0.5), a = -(PI / 2 + 0.35) + sw * sw * (PI / 2 + 0.38);
      P.position.y = 1.6 * (1 - sw) + 0.5; P.rotation.x = a; H.scale.setScalar(L * (0.45 + 0.55 * up)); b.material.opacity = k; au.o(k * (0.8 + 0.3 * Math.sin(age * 40))); a2.o(k * 0.8); tr.position.y = 1; tr.scale.setScalar(L); tr.o(sw > 0.05 ? sat(1 - aft / 0.35) * 0.8 : 0); gl.position.set(0, 1.6 + L * 0.55 * (1 - sw), L * 0.5 * sw); gl.scale.setScalar(L * 1.1); gl.material.opacity = k * 0.22;
    };
    // 殘留刀光：弧心在腳下，從頭頂掃到地面的一道火幕，寬度就是劍寬
    tr.geometry = G('ev_varc', () => K._loftBuilder().surf(34, 6, (u, v) => { const a = -0.04 + u * 1.75, r = 1 - Math.abs(v - 0.5) * 0.12, x = (v - 0.5) * 0.34 * Math.pow(Math.sin(Math.min(1, 0.25 + u) * PI * 0.5), 0.5); return [x, Math.sin(a) * r, Math.cos(a) * r, 0xffffff]; }).build()); return f.g;
  };
  // 烈焰包身：跟著飛撲中的刀疤劉
  FX.evFireComet = () => { const f = K._efx(), a = flame(f, K._gSpike(), 'ember', { p: 9, s: 2, spd: 3, tip: 0.5, bias: 0.4, b: 0.4, rim: 0.9 }), b = flame(f, K._gBall(), 'ember', { p: 9, s: 3, spd: 2.4, tip: 0, bias: 0.2, rim: 0.8, a: 0.01, b: 0.01 }), gl = f.sprite(0xff8a30, 0, 9), pt = f.points(cloud('col', 60), 0xffd890, 0, 0.35); f.g.userData.anim = (p, age) => { const k = pulse(p, 0.15, 0.1); a.scale.set(2.2, 9, 2.2); a.position.y = 5; a.o(k); b.scale.set(2.3, 2.8, 2.3); b.position.y = 1.8; b.o(k * 0.8); gl.position.y = 2; gl.material.opacity = k * 0.55; pt.scale.set(2, 9, 2); pt.rotation.y = age * 6; pt.position.y = 1; pt.material.opacity = k; }; return f.g; };

  // 血月狼嘯：血月從背後升起、狼首虛影仰天、嘯聲化成一圈圈血浪。rotY 由呼叫端給（月亮在 Boss 身後）
  FX.evBloodMoon = () => {
    const f = K._efx(), M = f.sprite(0xb09090, 0, 1, moonTex()), hl = f.sprite(0xff2038, 0, 1), ry = f.sprite(0xff5060, 0, 1, K._texRays()), W = new THREE.Group(); M.material.blending = THREE.NormalBlending; f.g.add(W); const J = [1, 0].map((u) => { const m = lit(jaw(u), 0x50000a, 0xff3040, { rim: 0.55, ei: 0.35, rough: 0.7, metal: 0, bump: 0.08, ns: 5 }); W.add(m); return m; }), au = flame(f, K._gBall(), 'gore', { p: 10, s: 3, spd: 1.8, tip: 0, bias: 0.05, rim: 0.6, a: 0.01, b: 0.01 }, W), rg = [0, 1, 2, 3].map(() => f.mesh(K._gFlat(), 0xff2840, 0, K._texRing())), pl = energy(f, 'pool', K._gFlat(), 'gore', { s: 3, spd: 1.2, bias: -0.05 }); pl.position.y = 0.1;
    M.renderOrder = hl.renderOrder = ry.renderOrder = -3;
    f.g.userData.anim = (p, age, el, o) => {
      const R = o.R || 14, k = pulse(p, 0.16, 0.3), e = ease(p / 0.45), y = R * (0.6 + e * 0.75); M.position.set(0, y, -R * 1.7); hl.position.copy(M.position); ry.position.copy(M.position); M.scale.setScalar(R * 1.75); M.material.opacity = k; hl.scale.setScalar(R * 3.4); hl.material.opacity = k * 0.3; ry.scale.setScalar(R * 3.4); ry.material.rotation = age * 0.25; ry.material.opacity = k * 0.12;
      const op = 0.12 + 0.38 * sat(Math.sin(sat(p / 0.8) * PI) * 1.4), s = R * 0.2 * (0.7 + 0.3 * e); W.position.set(0, R * 0.42, -R * 0.3); W.rotation.x = -0.75 * ease(p / 0.3); W.scale.setScalar(s); J[0].rotation.x = -op; J[1].rotation.x = op; J.forEach((m) => { m.material.opacity = k * 0.72; }); au.position.set(0, 0.4, -0.5); au.scale.set(1.5, 1.6, 2.2); au.o(k * 0.6);
      rg.forEach((r, i) => { const q = sat((p - i * 0.13) / 0.5); r.position.y = 0.25 + i * 0.1; K._setRingR(r, R * (0.12 + ease(q, 2) * 1.05)); r.material.opacity = q > 0 ? (1 - q) * 0.9 : 0; }); pl.scale.set(R * 2, 1, R * 2); pl.fill(1); pl.o(k * 0.45);
    };
    return f.g;
  };
  // 狼首咬合：巨大的血氣狼頭猛然合口。R 為頭長的一半
  FX.evBloodBite = () => {
    const f = K._efx(), W = new THREE.Group(); f.g.add(W); const J = [1, 0].map((u) => { const m = lit(jaw(u), 0x50000a, 0xff3040, { rim: 0.55, ei: 0.35, rough: 0.7, metal: 0, bump: 0.08, ns: 5 }); W.add(m); return m; }), au = flame(f, K._gBall(), 'gore', { p: 10, s: 3, spd: 2.4, tip: 0, bias: 0.15, rim: 0.6, a: 0.01, b: 0.01 }, W), tl = flame(f, K._gPipe(), 'gore', { p: 8, s: 1.6, spd: 2.6, tip: 0.5, bias: 0.3, a: 0.1, b: 0.6, rim: 0.7 }, W), st = f.sprite(0xffd0d6, 0, 1, K._texRays()), gl = f.sprite(0xff1c3c, 0, 1), pt = f.points(cloud('ball', 70), 0xff8090, 0, 0.5); tl.rotation.y = PI;
    f.g.userData.anim = (p, age, el, o) => {
      const R = o.R || 3, sn = sat((p - 0.2) / 0.1), op = 0.75 * (1 - sn * sn), k = pulse(p, 0.08, 0.5); W.scale.setScalar(R * (0.8 + ease(p / 0.2) * 0.25)); W.position.set(0, R * 0.3, -R * (0.9 - sn * 0.9)); W.rotation.x = o.down || 0; J[0].rotation.x = -op; J[1].rotation.x = op; J.forEach((m) => { m.material.opacity = k * 0.9; }); au.position.set(0, 0.3, -0.5); au.scale.set(1.15, 1.25, 1.9); au.o(k * 0.4); tl.position.z = -0.9; tl.scale.set(0.8, 0.8, 3); tl.o(k * 0.8);
      st.scale.setScalar(R * (1 + sn * 3)); st.material.opacity = sn * sat(1 - (p - 0.3) * 3.5); gl.scale.setScalar(R * 3.4); gl.material.opacity = k * 0.45; pt.scale.setScalar(R * (0.3 + ease((p - 0.28) / 0.7) * 1.4)); pt.material.size = R * 0.12; pt.material.opacity = sn * (1 - p);
    };
    return f.g;
  };

  // 一劍開天：天幕裂開、百米劍光貫下，大地沿劍勢往兩邊掀。R 影響半徑；gold＝1 為金色（玩家）
  const heaven = (t, gold) => () => {
    const f = K._efx(), wl = () => G('ev_wall', () => { const g = new THREE.PlaneGeometry(1, 1, 1, 6); g.translate(0, 0.5, 0); return g; }), fl = (pal, o, p) => flame(f, wl(), pal, Object.assign({ rim: 0, a: 0.01, b: 0.3, tip: 0.3, bias: 0.4, spd: 3, s: 2, p: 14 }, o), p);
    const blade = [0, 1].map((i) => { const m = fl(i ? t.hot : t.pal, { p: i ? 5 : 9, s: 3, spd: -5, tip: 0, bias: i ? 0.5 : 0.2, a: 0.02, b: 0.1 }); m.rotation.y = 0; return m; }), core = f.mesh(wl(), t.c0, 0, null), side = [-1, 1].map(() => fl(t.pal, { p: 26, s: 1.2, spd: 2.2, tip: 0.85, bias: 0.25 })), sd2 = [-1, 1].map(() => fl(t.hot, { p: 20, s: 1, spd: 3, tip: 1, bias: 0.1 }));
    const sky = energy(f, 'pool', K._gFlat(), t.pal, { s: 2.6, bias: 0.25, spd: 3.4 }), sk2 = f.mesh(K._gFlat(), t.c0, 0, K._texRays()), gash2 = f.mesh(K._gFlat(), t.c0, 0, K._texGlow()), ck = f.mesh(K._gFlat(), t.c1, 0, K._texCrack()), rg = [0, 1].map(() => f.mesh(K._gFlat(), t.c0, 0, K._texRing())), fs = f.sprite(t.c0, 0, 1), pt = f.points(cloud('ball', 130), t.c0, 0, 1), sw = lit(sword(gold ? 'gold' : 'jade'), gold ? 0x9a5c08 : 0x0a6a4a, t.c0, { metal: 0.55, rough: 0.28 }); sw.rotation.x = PI / 2; f.g.add(sw); ck.position.y = 0.15; gash2.position.y = 0.3; rg.forEach((r, i) => { r.position.y = 0.4 + i; });
    f.g.userData.anim = (p, age, el, o) => {
      const R = o.R || 24, H = R * 4.2, e = ease(p), k = 1 - p, hit = ease(age / 0.12), W = R * 2.6;
      blade.forEach((m, i) => { m.rotation.y = i ? 0 : PI / 2; m.scale.set(W * (i ? 0.09 * sat(1.2 - p) : 0.34 * (0.7 + 0.3 * e)), H, 1); m.o(sat(1.15 - p * 1.5) * hit * (i ? 0.8 : 0.7)); }); core.rotation.y = 0; core.scale.set(R * 0.05 * sat(1 - p * 1.5) + 0.01, H, 1); core.material.opacity = sat(1 - p * 1.6);
      side.forEach((m, i) => { const s = i ? 1 : -1; m.position.x = s * R * (0.08 + e * 0.85); m.rotation.set(0, PI / 2, 0); m.scale.set(W, R * 0.75 * Math.pow(k, 0.7) + 0.05, 1); m.o(sat(k * 1.4)); const n = sd2[i]; n.position.x = s * R * (0.04 + e * 0.5); n.rotation.y = PI / 2; n.scale.set(W * 0.9, R * 0.5 * k + 0.05, 1); n.o(sat(1 - p * 1.7)); });
      sky.position.y = H * 0.96; sky.scale.set(R * 5 * (0.35 + e * 0.65), 1, R * 5 * (0.35 + e * 0.65)); sky.o(sat(k * 1.5) * 0.9); sk2.position.y = H * 0.94; sk2.scale.set(R * 4, 1, R * 4); sk2.rotation.y = age * 0.4; sk2.material.opacity = k * 0.8;
      gash2.scale.set(R * 0.3, 1, W * 1.3); gash2.material.opacity = sat(k * 1.6) * 0.8; ck.scale.set(R * 2.3, 1, R * 2.3); ck.material.opacity = sat(k * 1.6); rg.forEach((r, i) => { const q = sat((p - i * 0.1) / 0.55); K._setRingR(r, R * (0.2 + ease(q) * (1.1 - i * 0.3))); r.material.opacity = 1 - q; }); fs.position.y = R * 0.4; fs.scale.setScalar(R * (2 + e * 1.4)); fs.material.opacity = sat(1 - p * 6) * 0.6; pt.scale.set(R * e * 1.3, R * e * 1.6, R * e * 1.3); pt.position.y = R * 0.3; pt.material.size = R * 0.05; pt.material.opacity = k;
      const L = R * 2.1; sw.scale.setScalar(L); sw.position.y = L * (0.86 + (1 - hit) * 1.4); sw.material.opacity = sat(1.3 - p * 2.2);
    };
    return f.g;
  };
  FX.evJadeHeaven = heaven(TH.Jade); FX.evGoldHeaven = heaven(TH.Gold, 1);

  // 宗主背後的金劍輪：十二把飛劍張成扇輪，跟著他轉。life＝施法時間；fire＝1 時最後一齊射出
  const wheel = (kind, t) => () => {
    const f = K._efx(), W = new THREE.Group(); f.g.add(W); const S = Array.from({ length: 12 }, () => { const m = solid(sword(kind)); W.add(m); return m; }), se = f.mesh(K._gFace(), t.c1, 0, K._texSeal(false), W), s2 = f.mesh(K._gFace(), t.c0, 0, K._texSeal(true), W), rg = f.mesh(K._gFace(), t.c0, 0, K._texRing(), W), gl = f.sprite(t.c1, 0, 1), pl = f.mesh(K._gFlat(), t.c1, 0, K._texSeal(false)); pl.position.y = 0.2;
    f.g.userData.anim = (p, age, el, o) => { const R = o.R || 5, k = pulse(p, 0.14, 0.16), e = ease(p / 0.3), y = o.y || 4.2, go = o.fire ? ease((p - 0.82) / 0.18, 2) : 0; W.position.set(0, y, -1.3); W.rotation.z = age * 0.9; S.forEach((m, i) => { const a = i / 12 * TAU, r = R * (0.42 + go * 1.2) * e; m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); m.rotation.set(-a, PI / 2, 0, 'YXZ'); m.scale.setScalar(R * 0.62 * e + 0.01); m.material.opacity = k; }); se.scale.set(R * 1.7, R * 1.7, 1); se.rotation.z = -age * 1.8; se.material.opacity = k * 0.6; s2.scale.set(R * 0.9, R * 0.9, 1); s2.rotation.z = age * 2.6; s2.material.opacity = k * 0.7; rg.scale.set(R * 2.3, R * 2.3, 1); rg.material.opacity = k * 0.6; gl.position.set(0, y, -1.5); gl.scale.setScalar(R * 2.6); gl.material.opacity = k * 0.45; pl.scale.set(R * 2.2, 1, R * 2.2); pl.rotation.y = age; pl.material.opacity = k * 0.55; };
    return f.g;
  };
  FX.evGoldWheel = wheel('gold', TH.Gold); FX.evJadeWheel = wheel('jade', TH.Jade);

  // ── 飛行物與常駐物：anim(age, k 亮度) ──
  const mk = {}, wave = (t) => () => { // 弧形劍氣：弧面朝 +z，半徑 1
    const f = K._efx(), L = [[t.pal, 1, 0, 0.42, 0.1], [t.hot, 0.99, 0.02, 0.3, 0.3], [t.pal, 1.05, -0.2, 0.25, 0.4], [t.pal, 1.1, -0.42, 0.1, 0.6], [t.pal, 1.15, -0.66, 0, 0.8]].map(([pal, s, z, b, tp]) => { const m = flame(f, arc(2.6, 0.5), pal, { p: 16, s: 1.5, spd: 3, tip: tp, bias: b, rim: 0, a: 0.01, b: 0.55 }); m.scale.set(s, 1, s); m.position.z = z; return m; }), e = f.mesh(arc(2.5, 0.035), t.c0, 0), gl = f.sprite(t.c1, 0, 2.6), pt = f.points(cloud('ring', 40), t.c0, 0, 0.14); pt.position.z = -0.5; gl.position.z = 0.4;
    f.g.userData.anim = (age, k = 1) => { L.forEach((m, i) => { m.position.y = [0, 0.02, 0.05, -0.04, 0.03][i]; m.o(k * [1.1, 0.9, 0.7, 0.5, 0.35][i]); }); e.material.opacity = k; gl.material.opacity = k * 0.45; pt.scale.set(1.1, 4, 1.5); pt.rotation.y = age * 5; pt.material.opacity = k; }; return f.g;
  };
  mk.EvFireWave = wave(TH.Fire); mk.EvJadeWave = wave(TH.Jade); mk.EvGoldWave = wave(TH.Gold);
  mk.EvBloodClaw = () => { // 飛行血爪：四道裂口拖著血焰
    const f = K._efx(), b = dark(f, gash(4, 0.09), 0x14020a), a = [0, 1, 2].map((i) => { const m = flame(f, gash(4, 0.34 + i * 0.1), 'gore', { p: 12, s: 0.8, spd: 2, tip: 0, bias: 0.42 - i * 0.16, rim: 0, a: 0.4, b: 0.4 }); m.position.z = -i * 0.4; return m; }), c = f.mesh(gash(4, 0.022), 0xff9aa0, 0), gl = f.sprite(0xff1c3c, 0, 3.6), pt = f.points(cloud('ball', 40), 0xff8090, 0, 0.16); pt.position.z = -0.7;
    f.g.userData.anim = (age, k = 1) => { b.material.opacity = k * 0.8; a.forEach((m, i) => m.o(k * [1.2, 0.7, 0.4][i])); c.material.opacity = k * 0.8; gl.material.opacity = k * 0.3; pt.rotation.z = age * 8; pt.material.opacity = k; f.g.children.forEach((m) => { if (m.isMesh) m.rotation.z = -0.35; }); }; return f.g;
  };
  const fly = (kind, t, tail) => () => { // 飛劍：劍尖朝 +z，長 1
    const f = K._efx(), b = kind === 'fire' ? solid(sword(kind)) : lit(sword(kind), kind === 'jade' ? 0x0a6a4a : 0x8a5206, t.c0, { metal: 0.55, rough: 0.28 }); f.g.add(b); const au = flame(f, K._gPipe(), t.pal, { p: 7, s: 2, spd: -2.6, tip: 0, bias: 0.25, a: 0.3, b: 0.1, rim: 0.9 }), tl = flame(f, K._gPipe(), t.pal, { p: 6, s: 1.6, spd: 3, tip: 0.6, bias: 0.4, a: 0.02, b: 0.6, rim: 0.8 }), gl = f.sprite(t.c1, 0, 0.9); au.scale.set(0.1, 0.05, 1); tl.rotation.y = PI; tl.scale.set(0.06 * tail, 0.06 * tail, 0.9 * tail); gl.position.z = 0.6;
    f.g.userData.anim = (age, k = 1) => { b.material.opacity = k; au.o(k * 0.9); tl.o(k); gl.material.opacity = k * 0.5; f.g.userData.spin && (b.rotation.z = age * 9); }; return f.g;
  };
  mk.EvJadeSword = fly('jade', TH.Jade, 1); mk.EvGoldSword = fly('gold', TH.Gold, 1); mk.EvFireSword = fly('fire', TH.Fire, 1.7);
  mk.EvCannon = () => { // 劍炮：八把飛劍簇擁的劍元彈
    const f = K._efx(), W = new THREE.Group(); f.g.add(W); const S = Array.from({ length: 8 }, (_, i) => { const m = solid(sword(i % 2 ? 'gold' : 'jade')), a = i / 8 * TAU; m.position.set(Math.cos(a) * 1.05, Math.sin(a) * 1.05, -0.9); m.scale.setScalar(2.3); W.add(m); return m; }), o = flame(f, K._gBall(), 'jade', { p: 9, s: 3, spd: 2.4, tip: 0, bias: 0.5, rim: 0.6, a: 0.01, b: 0.01 }), i2 = flame(f, K._gBall(), 'holy', { p: 6, s: 3, spd: 3, tip: 0, bias: 0.8, rim: 1, a: 0.01, b: 0.01 }), tl = flame(f, K._gPipe(), 'jade', { p: 9, s: 1.4, spd: 3, tip: 0.6, bias: 0.4, a: 0.02, b: 0.6, rim: 0.8 }), rg = [0, 1].map(() => f.mesh(K._gFace(), 0xffd878, 0, K._texSeal(false))), gl = f.sprite(0x8affd0, 0, 6); i2.scale.setScalar(0.7); tl.rotation.y = PI; tl.scale.set(1.1, 1.1, 7); rg[1].position.z = -1.6;
    f.g.userData.anim = (age, k = 1) => { W.rotation.z = age * 7; S.forEach((m) => { m.material.opacity = k; }); o.scale.setScalar(1.15 + 0.1 * Math.sin(age * 22)); o.o(k); i2.o(k); tl.o(k); rg.forEach((r, i) => { r.scale.set(4.4 - i, 4.4 - i, 1); r.rotation.z = age * (i ? -5 : 4); r.material.opacity = k * 0.7; }); gl.material.opacity = k * 0.55; }; return f.g;
  };
  mk.EvGodSword = () => { // 斬神：懸在頭頂的青玉巨劍，劍尖朝下在原點，全長 1
    const f = K._efx(), b = lit(sword('jade'), 0x0a6a4a, 0x70ffc0, { metal: 0.55, rough: 0.28 }); b.rotation.x = PI / 2; b.position.y = 1; f.g.add(b); const au = flame(f, K._gCyl(), 'jade', { p: 9, s: 2.4, spd: 1.6, tip: 0, bias: -0.05, a: 0.15, b: 0.2, rim: 0.8 }), tl = flame(f, K._gCyl(), 'jade', { p: 7, s: 1.8, spd: 3, tip: 0.8, bias: 0.15, a: 0.02, b: 0.6, rim: 0.9 }), rg = [0, 1, 2].map(() => f.mesh(K._gFlat(), 0xb0ffe0, 0, K._texSeal(false))), gl = f.sprite(0x40f0a8, 0, 1.3); au.scale.set(0.09, 1.02, 0.09); au.position.y = 0.52; tl.scale.set(0.07, 1.4, 0.07); tl.position.y = 1.7; gl.position.y = 0.5;
    f.g.userData.anim = (age, k = 1) => { b.material.opacity = k; au.o(k * 0.9); tl.o(k * 0.8); rg.forEach((r, i) => { const s = 0.34 + i * 0.1; r.position.y = 1.02 + i * 0.13; r.scale.set(s, 1, s); r.rotation.y = age * (i % 2 ? -2 : 2.4); r.material.opacity = k * 0.8; }); gl.material.opacity = k * 0.45; }; return f.g;
  };
  const warn = (t) => () => { // 落點警示：半徑 1＝判定範圍；anim(age, k, p 蓄力進度)
    const f = K._efx(), pool = energy(f, 'pool', K._gFlat(), t.pal, { s: 2.2, spd: 0.7, bias: -0.08 }), se = f.mesh(K._gFlat(), t.c1, 0, K._texSeal(false)), rg = f.mesh(K._gFlat(), t.c0, 0, K._texRing()), col = flame(f, K._gCyl(), t.pal, { p: 16, s: 1.1, spd: 1.6, tip: 0.8, bias: 0.1, a: 0.03, b: 0.7, rim: 0.3 }); pool.scale.set(2, 1, 2); pool.position.y = 0.02; se.scale.set(1.9, 1, 1.9); se.position.y = 0.04; rg.position.y = 0.05; col.scale.set(1, 0.3, 1); col.position.y = 0.15;
    f.g.userData.anim = (age, k = 1, p = 1) => { pool.fill(Math.max(0.03, p)); pool.o(k * 0.5); se.rotation.y = age * 1.2; se.material.opacity = k * 0.6; K._setRingR(rg, 1.35 - p * 0.35); rg.material.opacity = k * 0.8; col.o(k * (0.3 + p * 0.4)); }; return f.g;
  };
  mk.EvJadeWarn = warn(TH.Jade); mk.EvBloodWarn = warn(TH.Blood); mk.EvFireWarn = warn(TH.Fire); mk.EvGoldWarn = warn(TH.Gold);
  mk.EvRain = () => { // 雨斬：一支落下的青玉小劍，劍尖朝下
    const f = K._efx(), b = solid(sword('jade')); b.rotation.x = PI / 2; b.scale.setScalar(4.4); b.position.y = 4.4; f.g.add(b); const st = f.mesh(G('ev_streak', () => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); return g; }), 0x58ffc0, 0, K._texGlow()), s2 = f.mesh(st.geometry, 0x58ffc0, 0, K._texGlow()); st.scale.set(1.1, 13, 1); s2.scale.set(1.1, 13, 1); s2.rotation.y = PI / 2;
    f.g.userData.anim = (age, k = 1) => { b.material.opacity = k; st.material.opacity = s2.material.opacity = k * 0.8; }; return f.g;
  };
  mk.EvPillar = () => { // 劍柱陣：青金劍氣龍捲，十把飛劍繞柱盤旋；半徑 1、高 1
    const f = K._efx(), W = [0, 1].map(() => { const g = new THREE.Group(); f.g.add(g); return g; }), S = Array.from({ length: 8 }, (_, i) => { const m = solid(sword(i % 2 ? 'gold' : 'jade')), a = i / 8 * TAU * 2; m.position.set(Math.cos(a) * 0.85, 0.08 + i * 0.1, Math.sin(a) * 0.85); W[i % 2].add(m); return m; }), a = flame(f, K._gCyl(), 'jade', { p: 12, s: 2.6, spd: 2.6, tip: 0.35, bias: 0.05, a: 0.03, b: 0.35, rim: 0.5 }), b = flame(f, K._gCyl(), 'gold', { p: 6, s: 2, spd: 4, tip: 0.4, bias: 0.25, a: 0.03, b: 0.3, rim: 1.4 }), h = flame(f, helix(3, 0.18, 0), 'gold', { p: 8, s: 2, spd: 2, tip: 0, bias: 0.5, rim: 0, a: 0.2, b: 0.2 }), pl = energy(f, 'pool', K._gFlat(), 'jade', { s: 2.4, spd: 1, bias: 0 }), rg = f.mesh(K._gFlat(), 0xffe090, 0, K._texSeal(false)); a.position.y = b.position.y = 0.5; b.scale.set(0.16, 1, 0.16); a.scale.set(0.72, 1, 0.72); pl.scale.set(2, 1, 2); rg.scale.set(2.2, 1, 2.2); pl.position.y = 0.004; rg.position.y = 0.008;
    f.g.userData.anim = (age, k = 1) => { const q = f.g.scale; W[0].rotation.y = age * 3.4; W[1].rotation.y = -age * 2.6; S.forEach((m, i) => { m.scale.set(6 / q.x, 6 / q.y, 6 / q.z); m.rotation.set(-PI / 2, 0, 0); m.material.opacity = k; }); a.o(k * 0.85); b.o(k * 0.9); h.rotation.set(-PI / 2, 0, age * 5); h.o(k * 0.8); pl.o(k * 0.8); rg.rotation.y = -age; rg.material.opacity = k * 0.6; }; return f.g;
  };
  mk.EvFirePatch = () => { // 地上的灼燒烈火：半徑 1＝燒到人的範圍
    const f = K._efx(), pl = energy(f, 'pool', K._gFlat(), 'ember', { s: 2.6, spd: 1.4, bias: 0.1 }), a = flame(f, K._gCyl(), 'ember', { p: 14, s: 1.3, spd: 2.2, tip: 1, bias: 0.22, a: 0.05, b: 0.6, rim: 0.4 }), b = flame(f, vase(), 'emberHot', { p: 8, s: 1.4, spd: 2.8, tip: 1.05, bias: 0.12, a: 0.05, b: 0.6, rim: 0.7 }); pl.scale.set(2, 1, 2); pl.position.y = 0.012; a.scale.set(0.9, 0.75, 0.9); a.position.y = 0.375; b.scale.set(0.5, 1, 0.5); b.position.y = 0.5;
    f.g.userData.anim = (age, k = 1) => { pl.fill(1); pl.o(k * 0.6); a.o(k * 0.85); b.o(k * 0.7); b.scale.y = 1 + 0.14 * Math.sin(age * 9); }; return f.g;
  };
  // 數量多的招式用輕量版：斬仙二式的小劍氣、雨斬的落點與濺光
  mk.EvGoldCut = () => { const f = K._efx(), a = flame(f, arc(2.4, 0.6), 'gold', { p: 14, s: 1.5, spd: 3, tip: 0.2, bias: 0.6, rim: 0, a: 0.01, b: 0.5 }), e = f.mesh(arc(2.3, 0.09), 0xfff6d0, 0), t = f.mesh(arc(2.2, 0.5), 0xff9a20, 0); t.position.z = -0.35; t.scale.set(0.9, 1, 1); f.g.userData.anim = (age, k = 1) => { a.o(k * 1.2); e.material.opacity = k; t.material.opacity = k * 0.35; }; return f.g; };
  mk.EvRainWarn = () => { const f = K._efx(), r = f.mesh(K._gFlat(), 0x9affd8, 0, K._texRing()), g = f.mesh(K._gFlat(), 0x30e89c, 0, K._texGlow()); g.scale.set(2.2, 1, 2.2); f.g.userData.anim = (age, k = 1, p = 1) => { K._setRingR(r, 1.5 - p * 0.5); r.material.opacity = k * p; g.material.opacity = k * p * 0.45; }; return f.g; };
  FX.evJadeSplash = () => { const f = K._efx(), r = f.mesh(K._gFlat(), 0xa0ffdc, 0, K._texRing()), st = f.sprite(0xc8ffe8, 0, 1, K._texRays()), j = flame(f, K._gCyl(), 'jade', { p: 6, s: 1.6, spd: 2.4, tip: 0.8, bias: 0.4, b: 0.5, rim: 0.8 }); r.position.y = 0.15; f.g.userData.anim = (p, age, el, o) => { const R = o.R || 2.4, e = ease(p); K._setRingR(r, R * (0.3 + e * 0.8)); r.material.opacity = 1 - p; st.position.y = 0.6; st.scale.setScalar(R * (0.9 + e)); st.material.opacity = sat(1 - p * 2); j.scale.set(R * 0.28 * (1 - p) + 0.02, R * 1.1 * e + 0.05, R * 0.28 * (1 - p) + 0.02); j.position.y = R * 0.55 * e; j.o(1 - p); }; return f.g; };
  for (const n in mk) E[`create${n}Mesh`] = mk[n];
})();
