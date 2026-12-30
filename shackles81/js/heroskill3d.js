// 玩家招式特效（31 招＋普攻、瞬步、三大領域）。
// 一次性特效註冊在 EMPRESS_FX，用 _hk('hk…', 位置, 秒數, 參數) 呼叫；持續存在的用 bossFxMesh('Hk…')，由 main.js 每格呼叫 anim。
(() => {
  const E = window.Entities3D; if (!E || !E._kit || !E._kit.fx2) return;
  const K = E._kit, X = K.fx2, FX = K.EMPRESS_FX, G = K._efxG, LY = window.Leiyin3D, PI = Math.PI, TAU = PI * 2;
  const { sat, ease, pulse, lerp, ss, back, hs, tone, vivid, MOB, noi, part, rocks, slash, gArc, gMoon, water, gSea, vortex, gFunnel, shell, decal, tex, solid, mk, uni } = X;
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  // 自訂色盤的火焰／能量池：c = [亮, 中, 暗]
  const flame = (f, geo, c, o, p) => { const m = K._fxAdd(f, 'flame', geo, 'fire', o, p), u = m.material.fx; c.forEach((v, i) => u['c' + i].value.set(v)); if (o.K !== undefined) u.uK.value = o.K; return m; };
  const pool = (f, c, o, p) => { const m = K._fxAdd(f, 'pool', K._gFlat(), 'fire', o, p), u = m.material.fx; c.forEach((v, i) => u['c' + i].value.set(v)); if (o.K !== undefined) u.uK.value = o.K; return m; };
  const dust = (f, o = {}, p) => part(f, Object.assign({ m: 'ring', k: 'smoke', c: [0xb9a68a, 0x4e4134], n: 26, life: 1.3, size: 1.6, grow: 1.5, spd: 6, drag: 2.6, up: 0.5, dis: 0.8, in: 0.05, out: 0.25 }, o), p); // 貼地揚塵
  const mesh = (name, fn) => { E[`create${name}Mesh`] = fn; };
  const C = { gold: [0xfff2c0, 0xffb52e, 0x8a4a06], fire: [0xffe9a8, 0xff7418, 0x8a1602], jade: [0xe0fff0, 0x3fe0a0, 0x06503c], ghost: [0xe4ffd8, 0x4cf07a, 0x06401c], iron: [0xdfe8f2, 0x8ea2b8, 0x232c38] };
  const GOLD = { metal: 0.7, rough: 0.3, ns: 2.2, bump: 0.02, vary: 0.3, env: 0.5, rim: 0.55, rimC: 0xffcf70, emissive: 0x5a2c02, ei: 0.4 };

  // 花瓣：每片以根部為軸，open 0 含苞 → 1.5 完全攤平；整朵一次畫完
  const PT_VS = `attribute vec2 aA; uniform float uOpen, uR, uT, uCurl; varying vec2 vUv; varying vec3 vN, vV;
    void main() { vUv = uv; float s = uv.y, w = position.x, o = max(0.05, uOpen + 0.05 * sin(uT * 3.0 + aA.x * 3.0) * s), k = uCurl, f = o * (1.0 - k * s), c = cos(aA.x), n = sin(aA.x), r = 0.08 + (cos(f) - cos(o)) / (o * k), y = (sin(o) - sin(f)) / (o * k) + w * w * 0.8 * (0.4 + 0.6 * sin(o));
      vec3 rad = vec3(n, 0.0, c), sd = vec3(c, 0.0, -n), p = (rad * r + sd * w) * uR * aA.y; p.y += y * uR * aA.y; vN = normalMatrix * normalize(rad * cos(f) * -1.0 + vec3(0.0, sin(f), 0.0) + sd * w); vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const PT_FS = `uniform vec3 c0, c1, c2; uniform float uO, uK, uT, uEr; uniform sampler2D map; varying vec2 vUv; varying vec3 vN, vV;
    void main() { float x = abs(vUv.x - 0.5) * 2.0, y = vUv.y, n = texture2D(map, vec2(vUv.x * 0.8, y * 0.7 - uT * 0.12)).r, vein = smoothstep(0.7, 1.0, abs(sin((x * 0.9 + 0.12) * 11.0))) * 0.35 * y, ed = smoothstep(0.72, 1.0, x) + smoothstep(0.86, 1.0, y);
      float i = 0.1 + 0.42 * pow(y, 1.4) + vein * 0.7 + ed * 0.45 + (n - 0.5) * 0.4, a = smoothstep(uEr - 0.08, uEr + 0.12, n * 0.8 + 0.15); vec3 c = mix(mix(c2, c1, smoothstep(0.1, 0.6, i)), c0, smoothstep(0.75, 1.25, i)); i = clamp(i, 0.0, 1.2) * a * uO; gl_FragColor = vec4(c * i, clamp(i * uK, 0.0, 1.0)); }`;
  const gLotus = (rows) => G('hklotus' + rows.map((r) => r.join('_')).join('-'), () => {
    const P = [], U = [], A = [], I = []; for (const [n, sc, off] of rows) for (let i = 0; i < n; i++) { const b = P.length / 3, a = (i + off) / n * TAU, W = 5, H = 9; for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const v = y / H, u = x / W; P.push((u - 0.5) * 0.62 * Math.pow(Math.sin(Math.min(1, 0.12 + v * 0.88) * PI), 0.62) * (1 - v * 0.15) * (12 / Math.max(8, n)), 0, 0); U.push(u, v); A.push(a, sc); } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = b + y * (W + 1) + x; I.push(q, q + 1, q + W + 1, q + 1, q + W + 2, q + W + 1); } }
    const g = new THREE.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); at('position', P, 3); at('uv', U, 2); at('aA', A, 2); g.setIndex(I); return g;
  });
  const lotus = (f, c, rows = [[12, 1, 0], [10, 0.74, 0.5], [7, 0.48, 0]], o = {}, p) => { const u = uni({ map: noi(), uT: 0, uO: 0, uK: o.K === undefined ? 0.55 : o.K, uOpen: 0, uR: 1, uCurl: o.curl || 0.55, uEr: 0, c0: X.col(c[0]), c1: X.col(c[1]), c2: X.col(c[2]) }), m = new THREE.Mesh(gLotus(rows), mk(PT_VS, PT_FS, u)); m.frustumCulled = false; m.visible = false; m.fx = u; m.at = (t, R, open, v, er = 0) => { u.uT.value = t; u.uR.value = R; u.uOpen.value = open; u.uO.value = v; u.uEr.value = er; m.visible = v > 0.004; }; (p || f.g).add(m); return m; };

  // ═══ 劍芒：三疊彎月劍氣＋貼地劍痕 ═══
  const gWake = () => G('hkwake', () => { const b = K._loftBuilder(); for (const s of [-1, 1]) b.surf(26, 5, (u, v) => { const k = Math.pow(u, 0.6); return [s * v * (0.12 + k * 0.88), Math.sin(u * 5 + v * 2) * 0.02, (u - 1) * 1, 0xffffff]; }); return b.build(); });
  mesh('HkWave', () => {
    const f = K._efx(), T = grp(f.g), c = [0xffffff, 0xffa818, 0x7a3602]; T.rotation.set(-0.72, 0, 0.26); T.position.y = 0.4;
    const M = [[1, 0, 0.62, 1.3], [0.94, -0.62, 0.4, 0.5], [0.86, -1.3, 0.34, 0.35], [0.76, -2.05, 0.3, 0.25]].map(([s, z, w, e], i) => { const m = slash(f, gMoon(w, 0.62), c, { edge: e, seed: i + 3, K: 0.95, dens: i ? 1 : 1.35 }, T); m.position.set(0, -i * 0.03, z); m.scale.setScalar(s); return m; });
    const halo = slash(f, gMoon(1, 0.7), c, { edge: 0, seed: 12, K: 0, dens: 0.5 }, T), cut = slash(f, gWake(), c, { edge: 1.6, seed: 5, K: 0.8 }), sp = part(f, { m: 'line', k: 'streak', n: 40, c, loop: 1, life: 0.42, size: 0.1, spd: 7, g: 16, str: 0.05, sh: [1, 1, -5] }), sm = part(f, { m: 'line', k: 'smoke', n: 18, c: [0xb8aa92, 0x4a4036], loop: 1, life: 0.7, size: 0.9, grow: 1.6, spd: 1.6, up: 0.6, sh: [1, 1, -6], dis: 0.7 }); halo.scale.setScalar(1.12);
    f.g.userData.roll = (x = -0.72, z = 0.26) => { T.rotation.set(x, 0, z); };
    f.g.userData.tint = (h) => { h = vivid(h); const a = tone(h, 1, 0.66), d = tone(h, 0.45); M.concat([halo, cut]).forEach((m) => m.tint(a, h, d)); sp.fx.c0.value.set(a); sp.fx.c1.value.set(h); };
    // age 秒、run 已飛距離、gy 離地高度、k 亮度
    f.g.userData.anim = (age, run, gy, k = 1) => {
      const o = ease(age / 0.12), S = 4.1 * (0.5 + 0.5 * o), L = Math.min(run + 1, 8.5); T.scale.setScalar(S); M.forEach((m, i) => m.at(age + i * 0.3, 1.02, i * 0.14, k * (i ? 0.75 - i * 0.16 : 1.25) * sat((run - i * 2) / 1.2))); halo.at(age, 1.02, 0.15, k * 0.55);
      cut.position.set(0, 0.12 - gy, 0.6); cut.scale.set(0.5, 1, L); cut.at(age, 1, 0.05, k * 1.2); sp.position.set(0, 0.15 - gy, 0); sp.at(age, k); sm.position.set(0, 0.35 - gy, 0); sm.at(age, k * 0.42 * o);
    };
    return f.g;
  });
  // 劍氣收尾：彎月碎開、地上的劍痕慢慢冷掉。L 劍痕長、gy 離地
  FX.hkWaveEnd = () => {
    const f = K._efx(), T = grp(f.g), c = [0xffffff, 0xffc040, 0x7a4004], m = slash(f, gMoon(0.62, 0.62), c, { edge: 1.4, seed: 4, K: 0.95, dens: 1.35 }, T), cut = slash(f, gWake(), c, { edge: 1.6, seed: 5, K: 0.6 }), sp = part(f, { m: 'ball', k: 'streak', n: 46, c, life: 0.55, size: 0.1, spd: 11, drag: 3, g: 9, str: 0.05, sh: [2, 0.6, 0.8] }), sm = dust(f, { n: 18, c: [0xc4b69c, 0x5a4e40], size: 1.1, spd: 4.4 }); T.rotation.set(-0.72, 0, 0.26); T.position.y = 0.4;
    f.g.userData.tint = (h) => { h = vivid(h); const a = tone(h, 1, 0.66), d = tone(h, 0.45); m.tint(a, h, d); cut.tint(a, h, d); sp.fx.c0.value.set(a); sp.fx.c1.value.set(h); };
    f.g.userData.anim = (p, age, el, o) => { if (o.c && f.c !== o.c) f.g.userData.tint(f.c = o.c); const gy = o.gy || 1.2; T.scale.setScalar(4.1 * (1 + ease(p) * 0.35)); T.position.z = ease(p) * 1.6; m.at(age, 1.02, 0.15 + p * 1.5, sat(1.2 - p * 1.6)); cut.position.set(0, 0.12 - gy, 0.6); cut.scale.set(0.42, 1, o.L || 8); cut.at(age, 1, p * 1.25, 1 - p); sp.at(age, 1); sm.position.y = 0.3 - gy; sm.at(age, 0.6); };
    return f.g;
  };

  // ═══ 普攻、出劍：貼身的大弧光。dir 揮向、R 半徑、tilt／pitch 傾斜、span 用寬版；three＝1 是第三段重劈 ═══
  FX.hkSwing = () => {
    const f = K._efx(), T = grp(f.g), S = grp(T), c = [0xffffff, 0xffc040, 0x7a4004], a = slash(f, gArc(3.7, 0.56), c, { edge: 1.3, w: 0.95, seed: 2, K: 0.95, dens: 1.3 }, S), b = slash(f, gArc(3.7, 0.2, 0.12), c, { edge: 0.8, w: 0.6, seed: 6, K: 0.3 }, S), d = slash(f, gArc(3.7, 0.9, 0.02), c, { edge: 0, w: 1.2, seed: 8, K: 0, dens: 0.55 }, S), sp = part(f, { m: 'ring', k: 'streak', n: 26, c, life: 0.4, size: 0.07, spd: 5, drag: 2, g: 6, str: 0.05 }, T);
    f.g.userData.tint = (h) => { h = vivid(h); const x = tone(h, 1, 0.66), y = tone(h, 0.45); [a, b, d].forEach((m) => m.tint(x, h, y)); sp.fx.c0.value.set(x); sp.fx.c1.value.set(h); };
    f.g.userData.anim = (p, age, el, o) => {
      if (o.c && f.c !== o.c) f.g.userData.tint(f.c = o.c); const R = o.R || 3.2, q = 1 - Math.pow(1 - sat(p / 0.5), 2.2), er = ss(0.42, 1, p) * 1.25, v = o.v || 1; T.rotation.set(o.pitch || 0, 0, o.tilt || 0); S.scale.set((o.dir || 1) * R, R, R); S.rotation.y = (o.yaw || 0) + p * 0.35 * (o.dir || 1);
      a.at(age, q * 1.1, er, v * 1.1); b.scale.setScalar(1.07); b.at(age + 2, q * 1.16, er * 1.1, v * 0.7); d.at(age, q * 1.05, er * 0.9, v * 0.6); sp.sh(R, 0.2, R); sp.at(age, v * sat(1.4 - p * 1.4) * (o.sp === 0 ? 0 : 1));
    };
    return f.g;
  };

  // ═══ 震氣：吸一口氣，金蓮在腳下炸開。R 判定半徑 ═══
  FX.hkQi = () => {
    const f = K._efx(), suck = part(f, { m: 'dome', k: 'dot', n: 40, c: [0xfff4c8, 0xffb030], life: 0.2, size: 0.28, suck: 1, stag: 0.05 }), lt = lotus(f, C.gold, undefined, { curl: 0.55 }), sh = shell(f, [0xfff2c0, 0xff9c20], { flow: 0.8, pw: 2.2 }), ck = decal(f, K._texCrack(), 0xffa030, { y: 0.1 }), sc = decal(f, tex.scorch(), 0x1c1208, { dark: 1, y: 0.06 }), lo = decal(f, tex.lotus(), 0xffc860, { y: 0.14 }), bl = decal(f, tex.blast(), 0xffd890, { y: 0.18 });
    const du = dust(f, { n: 34, c: [0xd0b98e, 0x5e4a30] }), st = rocks(f, { n: 16, c: [0x9a8462, 0x3e3020], hot: 0xffa030 }), sp = part(f, { m: 'dome', k: 'streak', n: 60, c: [0xfffbe0, 0xffa020], life: 0.8, size: 0.1, drag: 2.4, g: 12, str: 0.05 }), gl = f.sprite(0xffb840, 0, 1);
    f.g.userData.anim = (p, age, el, o) => {
      const R = o.R || 6.5, t = age - 0.12, q = Math.max(0, t), D = o.life - 0.12, k = sat(q / D), e = ease(q / 0.42); suck.sh(R * 0.8, R * 0.6, R * 0.8); suck.at(age, t < 0 ? 0.9 : 0);
      lt.position.y = 0.15; lt.at(age, R * (0.42 + 0.62 * e), 0.25 + 1.2 * ease(q / 0.5), t > 0 ? 1.15 * sat(1.5 - k * 1.5) : 0, k * 0.95); sh.scale.set(R * e * 1.02 + 0.01, R * e * 0.62 + 0.01, R * e * 1.02 + 0.01); sh.at(age, t > 0 ? sat(1 - q / 0.5) * 1.1 : 0, sat(q / 0.5) * 0.7);
      ck.r(R * 1.05); ck.o(t > 0 ? sat(1.2 - k * 1.3) * 0.9 : 0); sc.r(R * 0.95); sc.o(t > 0 ? sat((1 - k) * 2.2) * 0.55 : 0); lo.r(R * (0.5 + e * 0.52)); lo.rotation.y = age * 0.5; lo.o(t > 0 ? sat(1 - k * 1.15) * 0.75 : 0); bl.r(R * (0.6 + e * 0.75)); bl.o(sat(1 - q / 0.28) * (t > 0 ? 0.75 : 0));
      du.fx.uSpd.value = R * 1.5; du.fx.uSize.value = R * 0.26; du.sh(R * 0.45, 1, R * 0.45); du.position.y = 0.4; du.at(q, 0.75); st.fx.uSize.value = R * 0.036; st.fx.uSpd.value = R * 1.05; st.at(q, 1); sp.fx.uSpd.value = R * 2.6; sp.at(q, 1.1); gl.position.y = 1.2; gl.scale.setScalar(R * (0.6 + e * 0.7)); gl.material.opacity = t > 0 ? sat(1 - q / 0.22) * 0.55 : age * 2;
    };
    return f.g;
  };

  // ═══ 吐納：青蓮托身、靈氣螺旋上升，兩次吐息。follow 玩家 ═══
  FX.hkHeal = () => {
    const f = K._efx(), lt = lotus(f, C.jade, [[10, 1, 0], [8, 0.68, 0.5]], { curl: 0.7, K: 0.5 }), lo = decal(f, tex.lotus(), 0x58f0b0, { y: 0.1 }), hx = [0, 1, 2].map((i) => { const g = K._gHelix(2, 0.2 + i * 0.05, 0); if (g.getAttribute && !g.getAttribute('normal')) g.computeVertexNormals(); const m = flame(f, g, C.jade, { p: 12, s: 2, spd: 1.6, tip: 0.1, bias: 0.4, rim: 0, a: 0.2, b: 0.4, K: 0.5 }); m.rotation.x = -PI / 2; return m; }), sh = shell(f, [0xe8fff4, 0x30d898], { full: 1, pw: 2.8 });
    const lf = part(f, { m: 'col', k: 'leaf', n: 26, c: [0x9cf0b0, 0x2f9c60], loop: 1, life: 1.9, size: 0.3, up: 1.5, swirl: 1.5, flip: 5, spin: 3, sh: [1.7, 2.4, 1.7] }), dt = part(f, { m: 'col', k: 'dot', n: 44, c: [0xf4fff8, 0x4cf0a0], loop: 1, life: 1.5, size: 0.16, up: 1.7, swirl: 1.2, sh: [1.4, 2.2, 1.4] }), rg = [0, 1].map((i) => f.mesh(K._gFlat(), 0x7affc4, 0, K._texRing())), gl = f.sprite(0x40e8a0, 0, 1);
    f.g.userData.anim = (p, age, el, o) => {
      const k = pulse(p, 0.12, 0.28), br = Math.pow(Math.max(0, Math.sin(age * 2.6 - 0.5)), 2); lt.position.y = 0.12; lt.at(age, 2.1, 0.5 + 0.85 * ease(age / 0.9), k * 1.05, sat(p * 4 - 3.1)); lo.r(2.7 + br * 0.3); lo.rotation.y = age * 0.45; lo.o(k * (0.55 + br * 0.3));
      hx.forEach((m, i) => { m.scale.set(1.15 + i * 0.28, 1.15 + i * 0.28, 2.9 - i * 0.35); m.rotation.z = age * (2.4 - i * 0.4) + i * 2.1; m.o(k * (0.8 - i * 0.12)); }); sh.position.y = 1.2; sh.scale.set(1.25 + br * 0.2, 1.75 + br * 0.2, 1.25 + br * 0.2); sh.at(age, k * (0.18 + br * 0.4)); lf.at(age, k); dt.at(age, k);
      rg.forEach((r, i) => { const q = sat((age - 0.45 - i * 1.15) / 0.9); r.position.y = 0.2; K._setRingR(r, 1 + ease(q, 2) * 3); r.material.opacity = q > 0 ? (1 - q) * 0.7 : 0; }); gl.position.y = 1.2; gl.scale.setScalar(4.2 + br); gl.material.opacity = k * (0.1 + br * 0.14);
    };
    return f.g;
  };

  // ═══ 御劍：起飛氣浪、飛行時的劍尾流光、落地揚塵 ═══
  const flySwordG = () => G('hkflysword', () => { const b = K._hardBuilder(); K._zxBlade(b, [[-0.5, 0.05, 0.03], [-0.42, 0.13, 0.035], [0.5, 0.115, 0.03], [0.86, 0.13, 0.024], [1.12, 0.003, 0.003]], 0xfffdf0, 0xffd870); b.at(0, 0, -0.52).box(0.46, 0.08, 0.07, 0xd89020); b.at(0, 0, -0.74).box(0.06, 0.06, 0.38, 0x5a1a10); b.at(0, 0, -0.95).box(0.1, 0.1, 0.07, 0xf0c050); return b.build(); });
  FX.hkFlyUp = () => {
    const f = K._efx(), P = grp(f.g), sw = solid(f, flySwordG(), GOLD, P), tr = flame(f, K._gSpike(), C.gold, { p: 7, s: 2, spd: 3, tip: 0.6, bias: 0.35, b: 0.6, K: 0.4 }, P), du = dust(f, { n: 26 }), wd = [0, 1].map((i) => vortex(f, gFunnel(0.5, 1), [0xe8f0f4, 0xa8b4bc, 0x505a62], { K: 0.7, lit: 1, sp: 2.2, s: 2, cut: 0.6, seed: i + 1, tw: 0.8 })), lf = part(f, { m: 'ring', k: 'dot', n: 26, c: [0xfffbe0, 0xffc450], life: 0.9, size: 0.18, spd: 3, up: 5, swirl: 4, drag: 2, sh: [1.5, 1, 1.5] }), rg = f.mesh(K._gFlat(), 0xffe0a0, 0, K._texRing()); tr.rotation.x = -PI / 2;
    f.g.userData.anim = (p, age, el, o) => {
      const q = sat(age / 0.34), e = q * q * (3 - 2 * q), a = (1 - e) * 1.5; P.position.set(Math.sin(a) * 4, 0.2 + (1 - e) * 7 + (o.h || 3.4) * ss(0.3, 0.75, age), -16 * (1 - e)); P.rotation.set(lerp(0.4, 0, e), -a * 0.3, (1 - e) * 5); sw.scale.setScalar(1.5); sw.o(sat(q * 5) * sat((0.5 - age) / 0.12)); tr.position.z = -2.6; tr.scale.set(0.35, 4.2 * (1.2 - e * 0.6), 0.35); tr.o(sat((0.55 - age) / 0.2));
      const t = Math.max(0, age - 0.28); du.fx.uSpd.value = 8; du.position.y = 0.35; du.at(t, 0.7); wd.forEach((m, i) => { m.scale.set(1.6 + t * 3 + i * 0.6, 4.6 + t * 2, 1.6 + t * 3 + i * 0.6); m.rotation.y = -age * 7; m.at(age, t > 0 ? sat(1 - t / 0.7) * 0.4 : 0); }); lf.at(t, 1); K._setRingR(rg, 0.8 + ease(t / 0.45) * 4.4); rg.position.y = 0.2; rg.material.opacity = t > 0 ? sat(1 - t / 0.45) * 0.8 : 0;
    };
    return f.g;
  };
  const gRib = () => G('hkrib', () => { const b = K._loftBuilder(); for (const s of [-1, 1]) b.surf(40, 4, (u, v) => { const t = 1 - u; return [s * (0.36 + t * 0.5 + Math.sin(t * 7) * 0.12 * t) + (v - 0.5) * (0.06 + 0.3 * Math.sin(u * PI)), Math.cos(t * 6 + s) * 0.14 * t, -t, 0xffffff]; }); return b.build(); });
  mesh('HkFlyTrail', () => { // 掛在飛劍後方：spd 0~1 依速度拉長
    const f = K._efx(), rb = slash(f, gRib(), C.gold, { edge: 0.9, seed: 3, K: 0.3, dens: 0.9 }), jt = flame(f, K._gSpike(), C.gold, { p: 7, s: 1.6, spd: 3.2, tip: 0.7, bias: 0.3, b: 0.7, K: 0.35 }), st = part(f, { m: 'beam', k: 'streak', n: 30, c: [0xffffff, 0xffe0a0], loop: 1, life: 0.5, size: 0.05, str: 0.04, spd: 0.4, sh: [1.3, 1, -5] }), gl = f.mesh(K._gFlat(), 0xffc860, 0, K._texGlow()); jt.rotation.x = -PI / 2; let v = 0;
    f.g.userData.anim = (age, dt, spd) => { v += (spd - v) * Math.min(1, dt * 4); const L = 1.4 + v * 6.5; rb.position.z = -0.7; rb.scale.set(1, 1, L); rb.at(age, 1.02, 0.12, 0.25 + v * 0.85); jt.position.set(0, 0, -1.2 - L * 0.28); jt.scale.set(0.2, L * 0.6, 0.2); jt.o(0.35 + v * 0.5); st.fx.uG.value = 0; st.sh(1.4, 1.1, -(2 + v * 8)); st.at(age, v * 0.8); gl.scale.set(2.2, 1, 4.6); gl.material.opacity = 0.35; };
    return f.g;
  });
  FX.hkLand = () => { const f = K._efx(), du = dust(f, { n: 24 }), rg = f.mesh(K._gFlat(), 0xffe8b8, 0, K._texRing()), bl = decal(f, tex.blast(), 0xe8d8b0, { y: 0.12 }), st = rocks(f, { n: 8, size: 0.12, spd: 4, up: 4.5, life: 1.1 }); f.g.userData.anim = (p, age, el, o) => { const R = o.R || 3; du.fx.uSpd.value = R * 2; du.fx.uSize.value = R * 0.42; du.position.y = 0.35; du.at(age, 0.7); K._setRingR(rg, R * (0.2 + ease(p * 1.6))); rg.position.y = 0.16; rg.material.opacity = sat(1 - p * 1.7) * 0.7; bl.r(R * 1.2); bl.o(sat(1 - p * 2.4) * 0.5); st.at(age, 1); }; return f.g; };

  // ═══ 萬金飛刺：身後開出金孔雀屏，一支支射出 ═══
  const gSpikeG = () => G('hkspike', () => { const b = K._hardBuilder(), a = 0xfff6cc, m = 0xffc23a, d = 0xa85e0c; K._zxBlade(b, [[-0.72, 0.012, 0.012], [-0.52, 0.055, 0.055], [-0.34, 0.04, 0.04]], m, d); b.at(0, 0, 0).lathe([[-0.36, 0.04, d], [-0.34, 0.085, m], [-0.28, 0.085, a], [-0.26, 0.05, d]], 8); K._zxBlade(b, [[-0.27, 0.05, 0.04], [-0.05, 0.13, 0.05], [0.14, 0.1, 0.055], [0.7, 0.085, 0.04], [1.3, 0.002, 0.002]], a, m); for (const s of [-1, 1]) b.at(s * 0.13, 0, -0.1, 0, s * 0.5, 0).box(0.05, 0.03, 0.3, m, 0.4, 0.3); return b.build(); });
  mesh('HkSpike', () => { // 金刺本體＋火尾；fly 0 懸停 1 飛行
    const f = K._efx(), b = solid(f, gSpikeG(), GOLD), tl = flame(f, K._gSpike(), C.gold, { p: 6, s: 2, spd: 4, tip: 0.6, bias: 0.4, b: 0.6, K: 0.4 }), gl = f.sprite(0xffb840, 0, 1); tl.rotation.x = -PI / 2;
    f.g.userData.anim = (age, fly) => { const o = back(age / 0.22); b.scale.setScalar(Math.max(0.01, 1.7 * o)); b.rotation.z = fly * age * 16; b.o(1); tl.position.z = -0.8 - fly * 2; tl.scale.set(0.2, 0.6 + fly * 4.6, 0.2); tl.o(0.35 + fly * 0.65); gl.scale.setScalar(1.5); gl.material.opacity = 0.28 + (1 - o) * 0.6; };
    return f.g;
  });
  // 孔雀屏底紋。R 大小；用 follow 貼在玩家背後
  const fanTex = () => X.can('hkfan', 1024, (g, h) => { g.translate(0, h * 0.62); g.lineCap = 'round'; const eye = (x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); for (const [k, al] of [[1, 0.28], [0.72, 0.5], [0.42, 1]]) { g.fillStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.moveTo(0, -r * 1.5 * k); g.quadraticCurveTo(r * k * 1.1, -r * 0.2 * k, 0, r * k); g.quadraticCurveTo(-r * k * 1.1, -r * 0.2 * k, 0, -r * 1.5 * k); g.fill(); } g.restore(); }; for (const [n, L, r, sp] of [[13, 1.42, 40, 1.32], [11, 1.08, 34, 1.16], [9, 0.74, 28, 1]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) * 2 - 1) * sp, x = Math.sin(a) * h * L, y = -Math.cos(a) * h * L * 0.98; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x * 0.4, y * 0.62, x, y); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,0.28)'; for (let k = 3; k < 17; k++) { const t = k / 17, X0 = x * t * (0.8 * (1 - t) + t), Y0 = y * t * (1.24 * (1 - t) + t), l = 14 + t * 34; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X0 + Math.sin(a + s * 0.75) * l, Y0 - Math.cos(a + s * 0.75) * l); g.stroke(); } } eye(x, y, r, a); } });
  FX.hkFan = () => {
    const f = K._efx(), S = grp(f.g), fan = decal(f, fanTex(), 0xffb838, { face: 1 }, S), f2 = decal(f, fanTex(), 0xfff0c0, { face: 1 }, S), rg = f.mesh(K._gFlat(), 0xffc040, 0, K._texRing()), lo = decal(f, K._texSeal(false), 0xffb030, { y: 0.12 }), dt = part(f, { m: 'col', k: 'dot', n: 40, c: [0xfffbe0, 0xffb030], loop: 1, life: 1.1, size: 0.15, up: 2.6, swirl: 1, sh: [2, 2, 2] }); f2.position.z = 0.03;
    f.g.userData.anim = (p, age, el, o) => { const R = o.R || 4.4, e = back(age / 0.42, 1.2), k = pulse(p, 0.06, 0.3); S.position.set(0, R * 0.36, -0.95); fan.scale.set(R * 2.1 * (0.12 + 0.88 * e), R * 2.1 * (0.5 + 0.5 * e), 1); fan.o(k); f2.scale.set(fan.scale.x, fan.scale.y, fan.scale.z); f2.o(k * (0.25 + 0.3 * Math.max(0, Math.sin(age * 9)))); K._setRingR(rg, R * (0.3 + ease(age / 0.5) * 1.1)); rg.position.y = 0.16; rg.material.opacity = sat(1 - age / 0.5) * 0.9; lo.r(R * 0.8); lo.rotation.y = age; lo.o(k * 0.55); dt.at(age, k); };
    return f.g;
  };
  FX.hkSpikeHit = () => { const f = K._efx(), sp = part(f, { m: 'ball', k: 'streak', n: 18, c: [0xfffbe4, 0xffa820], life: 0.4, size: 0.08, spd: 9, drag: 3, g: 14, str: 0.05 }), gl = f.sprite(0xffc850, 0, 1, K._texRays()), b = solid(f, gSpikeG(), GOLD); f.g.userData.anim = (p, age, el, o) => { sp.at(age, 1); gl.scale.setScalar(1.2 + ease(p) * 1.6); gl.material.rotation = o.rotY || 0; gl.material.opacity = sat(1 - p * 3.2) * 0.8; b.position.set(0, 0, -0.9); b.rotation.set(Math.sin(age * 60) * 0.05 * sat(1 - p * 3), 0, 0); b.scale.setScalar(1.7); b.o(sat((1 - p) * 2.4)); }; return f.g; };

  // ═══ 召喚殭屍：黑棺破土、符紙燒盡、棺蓋炸飛 ═══
  const coffin = (lid) => G('hkcoffin' + lid, () => {
    const b = K._hardBuilder(), L = 0x2a1712, D = 0x120a08, R = 0x7a1410, g = 0xd8a040, hx = (y) => (y < 0.5 ? lerp(0.3, 0.46, y / 0.5) : lerp(0.46, 0.34, (y - 0.5) / 0.5)); // 肩寬腳窄
    const P = [0, 0.18, 0.5, 0.8, 1].map((t) => [t * 2.5, hx(t) * (lid ? 1.1 : 1)]), z0 = lid ? 0 : -0.62, z1 = lid ? 0.24 : 0;
    for (let i = 0; i < 4; i++) { const [y0, w0] = P[i], [y1, w1] = P[i + 1], c = i % 2 ? L : 0x331c15; b.at(0, 0, 0).quad([-w0, y0, z1], [w0, y0, z1], [w1, y1, z1], [-w1, y1, z1], lid ? c : D).quad([-w0, y0, z0], [-w1, y1, z0], [w1, y1, z0], [w0, y0, z0], c); for (const s of [-1, 1]) b.quad([s * w0, y0, z0], [s * w1, y1, z0], [s * w1, y1, z1], [s * w0, y0, z1], c); }
    const T = P[4][1], B = P[0][1]; b.quad([-T, 2.5, z0], [T, 2.5, z0], [T, 2.5, z1], [-T, 2.5, z1], L).quad([-B, 0, z0], [B, 0, z0], [B, 0, z1], [-B, 0, z1], L);
    if (lid) { for (const [y, w] of [[0.24, 0.72], [0.62, 0.9], [1.9, 0.92], [2.28, 0.76]]) b.at(0, y, 0.25).box(w, 0.09, 0.05, g); b.at(0, 1.28, 0.28).box(0.52, 0.52, 0.05, R); b.at(0, 1.28, 0.3, 0, 0, PI / 4).box(0.3, 0.3, 0.05, g); for (const s of [-1, 1]) for (const y of [0.24, 0.62, 1.9, 2.28]) b.at(s * 0.3, y, 0.29, PI / 2, 0, 0).box(0.09, 0.07, 0.09, 0xf0c868); }
    else { b.at(0, 2.56, -0.31).box(0.8, 0.12, 0.76, R); b.at(0, 2.66, -0.31).box(0.62, 0.1, 0.6, g); b.at(0, -0.02, -0.31).box(0.78, 0.12, 0.76, R); for (const s of [-1, 1]) for (const y of [0.5, 1.4, 2.1]) b.at(s * 0.43, y, -0.31).box(0.1, 0.1, 0.4, g); }
    return b.build();
  });
  const LACQ = { metal: 0.2, rough: 0.5, ns: 3, bump: 0.03, vary: 0.4, env: 0.22, rim: 0.7, rimC: 0x58ff90, emissive: 0x041008, ei: 0.6, grain: [3, 0.6, 3] };
  FX.hkCoffin = () => { // life 3.6：0.6 出土、1.0 開蓋、2.7 沉回
    const f = K._efx(), S = grp(f.g), bx = solid(f, coffin(0), LACQ, S), H = grp(S), ld = solid(f, coffin(1), LACQ, H), pl = pool(f, [0xd8ffd0, 0x38d868, 0x043014], { s: 2.4, bias: 0.05, K: 0.7 }), ck = decal(f, K._texCrack(), 0x50ff88, { y: 0.12 }), hole = decal(f, tex.scorch(), 0x040a06, { dark: 1, y: 0.05 }), fr = flame(f, K._gCyl(), C.ghost, { p: 12, s: 1.3, spd: 2, tip: 0.95, bias: 0.25, a: 0.03, b: 0.6, rim: 0.5, K: 0.55 });
    const ch = [[-0.2, 1.75, 0.3], [0.22, 0.98, -0.24]].map(([x, y, r]) => { const m = decal(f, tex.charm(), 0xffffff, { face: 1, dark: 1 }, H); m.renderOrder = 1; m.position.set(x, y, 0.33); m.rotation.z = r; m.scale.set(0.42, 0.62, 1); return m; }), du = dust(f, { n: 22, c: [0x8a8570, 0x35322a], size: 1.1, spd: 3.6 }), st = rocks(f, { n: 12, size: 0.14, spd: 3, up: 5, c: [0x6a5a48, 0x2a2018], life: 1.4 }), sm = part(f, { m: 'disc', k: 'smoke', n: 22, c: [0x4a9a66, 0x0a2414], loop: 1, life: 1.6, size: 1.2, grow: 1, up: 0.7, sh: [1.6, 1, 1.4], dis: 0.7 }), bu = part(f, { m: 'dome', k: 'smoke', n: 16, c: [0x7cf0a0, 0x0c3a1c], life: 1, size: 1, grow: 1.6, spd: 3.4, drag: 2.5 }), wi = part(f, { m: 'col', k: 'dot', n: 26, c: [0xf0ffe8, 0x3cf070], loop: 1, life: 1.4, size: 0.17, up: 1.8, swirl: 1.6, sh: [1.5, 2, 1.5] }), pa = part(f, { m: 'dome', k: 'paper', n: 9, c: [0xe8c04a, 0xa01408], life: 1.5, size: 0.34, spd: 4, g: 3, drag: 1.4, flip: 9, sh: [0.5, 0.5, 0.5] });
    f.g.userData.anim = (p, age) => {
      const up = ease(age / 0.6, 2.4), dn = ss(2.8, 3.55, age), op = Math.max(0, age - 1), k = sat(age / 0.25) * sat((3.6 - age) / 0.5), jit = age < 0.6 ? Math.sin(age * 70) * 0.05 : age < 1 ? Math.sin(age * 90) * 0.035 * ss(0.65, 1, age) : 0;
      S.scale.setScalar(1.22); S.position.set(jit, -3.4 * (1 - up) - dn * 3.6, 0); S.rotation.set(-0.05, 0, jit * 0.5); bx.o(1); H.position.set(op * 0.4, op * 3.4 - op * op * 5.2, op * 5.2); H.rotation.set(op * 4.4, 0, op * 0.8); ld.o(age < 1.75 ? 1 : 0); H.visible = age < 1.75; ch.forEach((m, i) => { m.o(sat((0.98 + i * 0.03 - age) / 0.12)); m.material.color.setRGB(1, 1 - ss(0.7, 0.95, age) * 0.4, 1 - ss(0.7, 0.95, age) * 0.7); });
      pl.position.y = 0.09; pl.scale.set(4.6, 1, 4.6); pl.fill(ease(age / 0.5)); pl.o(k * 0.85); ck.r(2.6); ck.o(k * 0.8); hole.r(1.9); hole.o(k * 0.9); fr.scale.set(1.35, 1.6 + 0.8 * sat(op * 4) * sat(1 - op), 1.35); fr.position.y = 0.8; fr.o(k * (0.55 + 0.4 * (1 - up))); du.position.y = 0.3; du.at(age, 0.65); st.at(age, 1); sm.position.y = 0.3; sm.at(age, k * 0.7); bu.position.set(0, 1.3, 0.3); bu.at(op, 0.8); wi.at(age, k); pa.position.set(0, 1.5, 0.4); pa.at(op, 1);
    };
    return f.g;
  };

  // ═══ 鐵陣：十二根燒紅的鐵牙合攏成籠，鎖鏈纏三圈 ═══
  const gFang = () => G('hkfang', () => { const b = K._loftBuilder(0.004), I = 0x3a404a, D = 0x1c2026; b.loft([[0, -0.3, 0.02, 0.1, 0.075, D], [0, 0.02, 0.05, 0.105, 0.08, I], [0, 0.34, 0.1, 0.085, 0.066, I], [0, 0.68, 0.03, 0.068, 0.054, I], [0, 0.95, -0.2, 0.05, 0.04, 0x4c545e], [0, 1.09, -0.52, 0.03, 0.026, 0x66707c], [0, 1.1, -0.82, 0.004, 0.004, 0xa8b4c0]], { seg: 6, sub: 4 }); for (const [y, z] of [[0.18, 0.08], [0.5, 0.075]]) b.ring(0, y, z, [1, 0, 0], [0, 0.1, 1], 0.105, 0.02, 0xb08038, { n: 12, seg: 5 }); for (let i = 0; i < 4; i++) { const y = 0.3 + i * 0.17, z = 0.18 - Math.pow(i / 4, 2) * 0.24; b.tuft([0, y, z - 0.03], [0, y + 0.1, z + 0.09], 0.032, I, 0xb8c4d0, 0); } return b.build(); });
  const gChainR = () => G('hkchainr', () => { const b = K._loftBuilder(0.004); for (const [y, r, w] of [[0.3, 1.13, 0.05], [0.56, 1.12, -0.04], [0.8, 0.98, 0.03]]) b.chain(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU, s = r - 0.03 * Math.pow(Math.sin(a * 6), 2); return [Math.cos(a) * s, y + w * Math.sin(a * 2), Math.sin(a) * s]; }), 0.034, 0.0105, 0x8a7a58); return b.build(); });
  const IRON = { metal: 0.6, rough: 0.5, ns: 5, bump: 0.05, vary: 0.45, env: 0.3, rim: 0.28, rimC: 0xff9040, emissive: 0x120804, ei: 0.5, crack: 1.4, cs: 3.2, cw: 0.24, hot: 0xffd070, warm: 0xff4a08 };
  mesh('HkIronCage', () => { // anim(age, life)；scale 給 R
    const f = K._efx(), N = 12, F = Array.from({ length: N }, (_, i) => { const g = grp(f.g), h = grp(g, 0, 0, 1.02), m = solid(f, gFang(), IRON, h); g.rotation.y = i / N * TAU; return { h, m }; }), cn = solid(f, gChainR(), { metal: 0.7, rough: 0.4, ns: 4, bump: 0.02, vary: 0.4, env: 0.4, rim: 0.35, rimC: 0xffa050, emissive: 0x2a1404, ei: 0.4 }), sl = decal(f, K._texSeal(false), 0xffa040, { y: 0.02 }), ck = decal(f, K._texCrack(), 0xff7a20, { y: 0.016 }), sc = decal(f, tex.scorch(), 0x100a08, { dark: 1, y: 0.01 }), wn = decal(f, tex.seal('禁'), 0xffb050, { face: 1 }), du = dust(f, { n: 30, size: 0.34, spd: 1.5, up: 0.12, sh: [0.9, 1, 0.9] }), sp = part(f, { m: 'ring', k: 'streak', n: 44, c: [0xfff4d0, 0xff7a18], life: 0.6, size: 0.02, spd: 1.4, up: 1, g: 3, str: 0.05 }), lk = part(f, { m: 'ring', k: 'dot', n: 24, c: [0xffe8b0, 0xff8a30], loop: 1, life: 1.4, size: 0.05, up: 0.5, sh: [1.05, 1, 1.05] }), st = rocks(f, { n: 14, size: 0.035, spd: 0.7, up: 1.3, g: 4.2, c: [0x7a6a56, 0x2e241a], sh: [1, 0, 1], life: 1.6 });
    f.g.userData.anim = (age, life) => {
      const end = sat((life - age) / 0.45), hot = 0.25 + 1.5 * Math.exp(-age * 1.5); F.forEach(({ h, m }, i) => { const t = sat((age - (i % 3) * 0.035) / 0.24), cl = ss(0.24, 0.42, age - (i % 3) * 0.03), u = ease(t, 2.4) * ss(0, 0.9, end); h.position.y = -1.25 * (1 - u); h.rotation.x = -(0.42 * (1 - cl)) - 0.35 * (1 - ss(0, 1, end)) + Math.sin(age * 60 + i) * 0.03 * sat((0.6 - age) / 0.18) * (cl > 0.95 ? 1 : 0); m.material.sculpt.uCi.value = hot; m.o(1); });
      const c = ss(0.34, 0.62, age) * end; cn.scale.set(1.35 - 0.35 * c, 1, 1.35 - 0.35 * c); cn.rotation.y = (1 - c) * 2.4; cn.o(c * c * c); sl.r(1.04 * ease(age / 0.4)); sl.rotation.y = age * 0.35; sl.o(0.5 * end * sat(age / 0.3)); ck.r(1.35); ck.o(end * (0.3 + 0.6 * Math.exp(-age * 1.4))); sc.r(1.4); sc.o(0.6 * end); wn.position.y = 1.22; wn.rotation.x = -PI / 2; wn.scale.setScalar(0.62 * (0.4 + 0.6 * c)); wn.rotation.z = age * 0.5; wn.o(c * (0.5 + 0.25 * Math.sin(age * 5)));
      du.at(age, 0.7); const q = Math.max(0, age - 0.36); sp.position.y = 1; sp.sh(0.45, 1, 0.45); sp.at(q, 1); lk.at(age, end * 0.7); st.at(age, 1);
    };
    return f.g;
  });

  // ═══ 黑毒粉：濃煙在毒沼上翻滾，鬼臉浮沉。千面鬼也用這一個 ═══
  mesh('HkPoison', () => { // anim(age, life, R, mine)；mine＝玩家放的（偏紫），否則偏墨綠
    const f = K._efx(), A = part(f, { m: 'disc', k: 'smoke', n: 54, c: [0x54386c, 0x0a0612], loop: 1, life: 3.4, grow: 0.7, up: 0.5, swirl: 0.35, dis: 0.2, in: 0.18, out: 0.68, spin: 0.7, ro: 2 }), B = part(f, { m: 'disc', k: 'smoke', n: 26, c: [0x7a9c34, 0x141c06], loop: 1, life: 2.8, grow: 0.8, up: 0.8, swirl: -0.5, dis: 0.6, in: 0.3, out: 0.45, ro: 3 }), pl = pool(f, [0xd890ff, 0x6a1ea8, 0x0c0414], { s: 4.2, spd: 1.2, bias: 0.1, K: 0.95 }), bb = part(f, { m: 'disc', k: 'drop', n: 34, c: [0xe8ff9a, 0x6aa818], loop: 1, life: 1.1, size: 0.42, up: 0.9, in: 0.1, out: 0.8 }), sp = part(f, { m: 'disc', k: 'dot', n: 30, c: [0xf0c8ff, 0x9a40ff], loop: 1, life: 2, size: 0.2, up: 1.6, swirl: 0.8 }), rg = f.mesh(K._gFlat(), 0xb050ff, 0, K._texRing());
    const gh = Array.from({ length: MOB ? 3 : 6 }, (_, i) => { const m = f.sprite(i % 2 ? 0xb8e070 : 0xc890ff, 0, 1, tex.ghost()); m.renderOrder = 4; return m; });
    f.g.userData.anim = (age, life, R, mine) => {
      const k = sat(age / 0.6) * sat((life - age) / 0.9), r = R * ease(age / 0.7); if (f.m !== mine) { f.m = mine; A.fx.c1.value.set(mine ? 0x57367a : 0x46543a); A.fx.c2.value.set(mine ? 0x07030e : 0x060a04); } A.sh(r * 0.9, 1, r * 0.9); A.fx.uSize.value = R * 0.33; A.position.y = 0.45; A.at(age, k * 0.6); B.sh(r * 0.8, 1, r * 0.8); B.fx.uSize.value = R * 0.2; B.position.y = 0.35; B.at(age, k * 0.45);
      pl.position.y = 0.06; pl.scale.set(r * 2, 1, r * 2); pl.fill(1); pl.o(k * 0.95); bb.sh(r * 0.85, 1, r * 0.85); bb.position.y = 0.15; bb.at(age, k * 0.9); sp.sh(r * 0.9, 1, r * 0.9); sp.at(age, k * 0.8); K._setRingR(rg, r); rg.position.y = 0.12; rg.material.opacity = k * 0.55;
      gh.forEach((m, i) => { const q = (age * 0.34 + i * 0.37) % 1, a = i * 2.4 + Math.floor(age * 0.34 + i * 0.37) * 1.7, d = r * (0.25 + 0.5 * hs(i, 3)); m.position.set(Math.cos(a) * d + Math.sin(age + i) * 0.6, 1 + q * 3.2, Math.sin(a) * d); m.scale.set(1.5 + q * 1.1, 2.3 + q * 2, 1); m.material.rotation = Math.sin(age * 1.7 + i) * 0.22; m.material.opacity = k * Math.sin(q * PI) * 0.42; });
    };
    return f.g;
  });

  // ═══ 大金塊：鎮天金印。底面 y＝0，寬 1 ═══
  const gSeal = () => G('hkseal', () => {
    const b = K._hardBuilder(), A = 0xd89a30, M = 0x9a5a0c, D = 0x4a2404; b.at(0, 0.06, 0).box(0.98, 0.12, 0.98, M, 1, 1, 0.02, A); b.at(0, 0.27, 0).box(0.9, 0.32, 0.9, M, 1, 1, 0.03); b.at(0, 0.47, 0).box(1, 0.1, 1, A, 0.94, 0.94, 0.02, M); b.at(0, 0.545, 0).box(0.8, 0.07, 0.8, D, 0.9, 0.9, 0.015, M);
    for (let s = 0; s < 4; s++) { const a = s * PI / 2, c = Math.cos(a), n = Math.sin(a), P = (u, y, d) => [n * d + c * u, y, c * d - n * u]; const bar = (u, y, w, h, d, col) => { const [x, yy, z] = P(u, y, 0.455); b.at(x, yy, z, 0, a, 0).box(w, h, d, col); }; bar(0, 0.4, 0.78, 0.022, 0.03, A); bar(0, 0.14, 0.78, 0.022, 0.03, A); for (const k of [-1, 1]) { bar(k * 0.38, 0.27, 0.022, 0.27, 0.03, A); bar(k * 0.24, 0.27, 0.05, 0.18, 0.035, A); bar(k * 0.31, 0.33, 0.1, 0.03, 0.03, M); bar(k * 0.31, 0.21, 0.1, 0.03, 0.03, M); } bar(0, 0.27, 0.2, 0.2, 0.02, D); bar(0, 0.27, 0.11, 0.11, 0.05, A); const [x, , z] = P(0.455, 0, 0.455); b.at(x, 0.27, z).box(0.07, 0.34, 0.07, A); } return b.build();
  });
  const gBeast = () => G('hkbeast', () => { // 印鈕：伏地贔屭（龍首龜身）
    const b = K._loftBuilder(0.004), A = 0xe0a23a, M = 0xa8640e, D = 0x5a2e06; b.orb(0, 0.7, -0.03, 0.27, 0.14, 0.31, M, 16); for (let i = 0; i < 3; i++) for (let j = -2; j <= 2; j++) { const z = -0.24 + i * 0.19, x = j * 0.1, q = 1 - Math.pow(x / 0.3, 2) - Math.pow((z + 0.03) / 0.36, 2); if (q > 0) b.orb(x, 0.7 + 0.15 * Math.sqrt(q), z, 0.052, 0.022, 0.08, (i + j) % 2 ? A : D, 6); }
    b.loft([[0, 0.68, 0.2, 0.09, 0.08, M], [0, 0.78, 0.33, 0.08, 0.075, M], [0, 0.9, 0.36, 0.085, 0.08, A], [0, 0.93, 0.44, 0.075, 0.062, A], [0, 0.9, 0.53, 0.05, 0.04, A], [0, 0.89, 0.57, 0.015, 0.012, D]], { seg: 10, sub: 4 });
    for (const s of [-1, 1]) { b.loft([[s * 0.04, 0.96, 0.36, 0.022, 0.022, A], [s * 0.1, 1.06, 0.26, 0.018, 0.018, A], [s * 0.09, 1.12, 0.14, 0.003, 0.003, 0xfff4c8]], { seg: 6 }); b.orb(s * 0.05, 0.945, 0.46, 0.018, 0.016, 0.018, 0xff3a10, 6); b.tuft([s * 0.05, 0.9, 0.52], [s * 0.2, 0.86, 0.6], 0.012, A, A, -0.05); for (const z of [0.18, -0.22]) b.loft([[s * 0.2, 0.68, z, 0.075, 0.075, M], [s * 0.31, 0.62, z + 0.03, 0.06, 0.055, M], [s * 0.34, 0.585, z + 0.08, 0.06, 0.03, A]], { seg: 8 }); for (let i = 0; i < 3; i++) b.tuft([s * 0.03, 0.96 - i * 0.05, 0.3], [s * (0.1 + i * 0.05), 0.95 - i * 0.05, 0.14], 0.024, A, D, -0.03); }
    b.loft([[0, 0.68, -0.32, 0.05, 0.05, M], [0.05, 0.74, -0.42, 0.04, 0.04, M], [0.0, 0.86, -0.42, 0.03, 0.03, A], [-0.06, 0.94, -0.36, 0.004, 0.004, A]], { seg: 7 }); return b.build();
  });
  mesh('HkSeal', () => { // 原點在印中心：anim(age, 蓄力 0..1, 模式 0 蓄力 1 飛行 2 已落地, 亮度)
    const f = K._efx(), S = grp(f.g, 0, -0.5, 0), a = solid(f, gSeal(), Object.assign({}, GOLD, { metal: 0.45, rough: 0.58, env: 0.34, ns: 7, bump: 0.05, vary: 0.4 }), S), b = solid(f, gBeast(), GOLD, S), pr = decal(f, tex.seal('鎮'), 0xff9a20, { face: 1 }, S), hl = f.sprite(0xffb030, 0, 1), rg = [0, 1].map((i) => decal(f, K._texSeal(false), i ? 0xffe0a0 : 0xffa828, {}, f.g)), sk = part(f, { m: 'ball', k: 'dot', n: 60, c: [0xfffbe0, 0xffa820], loop: 1, life: 0.9, size: 0.09, suck: 1, swirl: 2, sh: [1.6, 1.6, 1.6] }), tl = flame(f, K._gSpike(), C.gold, { p: 9, s: 1.8, spd: 3, tip: 0.7, bias: 0.28, b: 0.7, K: 0.45 }); pr.rotation.x = PI / 2; pr.position.y = -0.012; pr.scale.set(0.96, 0.96, 1);
    f.g.userData.anim = (age, ch, mode, v = 1) => { a.o(v); b.o(v); pr.o(v * (0.5 + ch * 0.5)); S.rotation.y = mode ? S.rotation.y * 0.86 : age * 0.9; hl.scale.setScalar(2.1 + ch); hl.material.opacity = v * (0.16 + ch * 0.2) * (mode === 2 ? 0.4 : 1); rg.forEach((m, i) => { m.rotation.set(i ? 0.5 : -0.35, age * (i ? -1.6 : 1.2), i ? 0.3 : -0.2); m.r((i ? 0.95 : 1.2) * (0.8 + ch * 0.2)); m.o(mode === 2 ? 0 : v * (0.3 + ch * 0.35)); }); sk.at(age, mode ? 0 : 0.5 + ch * 0.5); tl.position.y = 1.4; tl.scale.set(0.62, 2.6, 0.62); tl.o(mode === 1 ? 0.8 * v : 0); };
    return f.g;
  });
  // 金印落地：地上烙下「鎮」字。R 判定半徑、S 印寬、pct 蓄力
  FX.hkSealSlam = () => {
    const f = K._efx(), pr = decal(f, tex.seal('鎮'), 0xffa428, { y: 0.16 }), p2 = decal(f, tex.seal('鎮'), 0xfff0c0, { y: 0.2 }), sc = decal(f, tex.scorch(), 0x140c06, { dark: 1, y: 0.06 }), ck = decal(f, K._texCrack(), 0xff9a28, { y: 0.11 }), bl = decal(f, tex.blast(), 0xffe0a0, { y: 0.24 }), sh = shell(f, [0xfff4d0, 0xffa020], { pw: 2, flow: 1 }), du = dust(f, { n: 44, c: [0xd8c096, 0x57442c], life: 1.8 }), d2 = part(f, { m: 'dome', k: 'fire', n: 30, c: [0xb89a68, 0x3c2c1a, 0xfff0b0, 0xff9a18], heat: 0.35, life: 1.5, grow: 1.4, drag: 2.6, up: 1 }), st = rocks(f, { n: 26, c: [0xa08a68, 0x40301e], hot: 0xffa030, life: 2.4 }), gs = rocks(f, { n: 14, c: [0xffd870, 0xb87010], kind: 'shard', life: 2 }), sp = part(f, { m: 'dome', k: 'streak', n: 80, c: [0xfffbe0, 0xffa020], life: 1.1, size: 0.13, drag: 1.8, g: 16, str: 0.05 }), rg = [0, 1].map(() => f.mesh(K._gFlat(), 0xffd070, 0, K._texRing()));
    f.g.userData.anim = (p, age, el, o) => {
      const R = o.R || 9, S = o.S || 4, e = ease(age / 0.5); pr.r(S * 0.85); pr.o(sat(age / 0.08) * sat((1 - p) * 2.6) * 1.1); p2.r(S * 0.85 * (1 + ease(age / 0.9) * 1.1)); p2.o(sat(1 - age / 0.9) * 0.9); sc.r(R * 1.05); sc.o(sat((1 - p) * 2.5) * 0.7); ck.r(R * 1.15); ck.o(sat((1 - p) * 1.8) * 0.6); bl.r(R * (0.7 + e * 0.8)); bl.o(sat(1 - age / 0.3) * 0.8);
      sh.scale.set(R * e + 0.01, R * e * 0.55 + 0.01, R * e + 0.01); sh.at(age, sat(1 - age / 0.55) * 1.1, sat(age / 0.55) * 0.7); rg.forEach((r, i) => { const q = sat((age - i * 0.12) / 0.6); K._setRingR(r, R * (0.25 + ease(q) * 1.05)); r.position.y = 0.3; r.material.opacity = q > 0 ? (1 - q) * 0.9 : 0; });
      du.sh(S * 0.55, 1, S * 0.55); du.fx.uSpd.value = R * 2; du.fx.uSize.value = R * 0.24; du.position.y = 0.5; du.at(age, 0.8); d2.sh(S * 0.5, 0.4, S * 0.5); d2.fx.uSpd.value = R * 1.3; d2.fx.uSize.value = R * 0.24; d2.at(age, 0.9); st.sh(S * 0.6, 0.1, S * 0.6); st.fx.uSize.value = R * 0.045; st.fx.uSpd.value = R * 0.95; st.fx.uUp.value = 8 + R * 0.6; st.at(age, 1); gs.sh(S * 0.6, 0.2, S * 0.6); gs.fx.uSize.value = R * 0.028; gs.fx.uSpd.value = R * 0.8; gs.fx.uUp.value = 10 + R * 0.5; gs.at(age, 1); sp.sh(S * 0.5, 0.4, S * 0.5); sp.fx.uSpd.value = R * 2.4; sp.at(age, 1.1);
    };
    return f.g;
  };
  Object.assign(E._kit, { hk: { grp, flame, pool, dust, mesh, lotus, C, GOLD, IRON } });
})();
