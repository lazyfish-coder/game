// ============================================================================
// 《八十一道枷鎖》精雕 3D 仙俠角色模型、關節骨架與流暢動畫融合系統
// ============================================================================

window.Entities3D = (() => {
  // 平滑阻尼插值工具（徹底消除動作生硬跳動）
  function damp(cur, target, speed, dt) {
    return cur + (target - cur) * (1 - Math.exp(-speed * dt));
  }

  function dampRot(obj, tx, ty, tz, speed, dt) {
    obj.rotation.x = damp(obj.rotation.x, tx, speed, dt);
    obj.rotation.y = damp(obj.rotation.y, ty, speed, dt);
    obj.rotation.z = damp(obj.rotation.z, tz, speed, dt);
  }

  // 建立圓潤流線肢段（比方塊自然十倍）
  function makeLimbSegment(topR, botR, len, mat) {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, len, 10), mat);
    cyl.position.y = -len / 2;
    cyl.castShadow = true;
    g.add(cyl);

    const jointCap = new THREE.Mesh(new THREE.SphereGeometry(topR * 1.02, 10, 8), mat);
    g.add(jointCap);
    return g;
  }

  // 玩家共用雕塑工具：硬稜劍刃、弧面甲片、布幅
  function _plBlade(b, pts, th, edge, ridge, o = {}) { // pts：[y, 半寬, x 偏移]；四個獨立切面，稜線銳利
    const n = pts.length - 1, at = (v) => pts[Math.round(v * n)];
    for (const s of [-1, 1]) for (const e of (o.single ? [1] : [-1, 1])) b.surf(1, n, (u, v) => { const [y, w, x = 0] = at(v), k = v > 0.86 ? (1 - v) / 0.14 : 1; return [x + (o.single ? -w * 0.45 : 0) + e * w * u * (o.single ? 1.45 : 1), y, s * th * k * (1 - u), u ? edge : ridge]; });
    if (o.single) for (const s of [-1, 1]) b.surf(1, n, (u, v) => { const [y, w, x = 0] = at(v); return [x - w * 0.45, y, s * th * u * (v > 0.86 ? (1 - v) / 0.14 : 1), ridge]; });
    return b;
  }
  const _plSteps = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  // 覆碗形甲片：以 (x,y,z) 為頂，朝 side 外側傾斜 tilt；jag 為下緣尖齒
  function _plShell(b, x, y, z, rx, ry, rz, side, tilt, c0, c1, o = {}) {
    const ct = Math.cos(tilt), st = Math.sin(tilt) * side, h = o.h || 0.52;
    return b.surf(o.nu || 20, 6, (u, v) => { const a = u * Math.PI * 2, f = ((o.v0 || 0) + v * (1 - (o.v0 || 0))) * Math.PI * h * (1 + (o.jag || 0) * (v > 0.9 ? Math.cos(a * (o.teeth || 6)) : 0)), px = Math.sin(f) * Math.sin(a) * rx * (1 + (v > 0.8 ? 0.06 : 0)), py = Math.cos(f) * ry, pz = Math.sin(f) * Math.cos(a) * rz; return [x + px * ct + py * st, y - px * st + py * ct, z + pz, v > 0.78 ? c1 : c0]; });
  }
  const _plTex = {
    face: () => _efxCanvasTex('heroface', 256, (g, s) => {
      g.clearRect(0, 0, s, s); const X = s / 2;
      for (const k of [-1, 1]) {
        const ex = X + k * 47, ey = 118; g.save(); g.translate(ex, ey); g.scale(k, 1);
        g.fillStyle = '#fbf6f0'; g.beginPath(); g.moveTo(-25, 3); g.quadraticCurveTo(-6, -17, 27, -9); g.quadraticCurveTo(20, 13, -4, 13); g.quadraticCurveTo(-18, 11, -25, 3); g.fill();
        g.fillStyle = '#2a1c12'; g.beginPath(); g.arc(1, -1, 12.5, 0, 7); g.fill(); g.fillStyle = '#b9781f'; g.beginPath(); g.arc(1, 2, 9.5, 0, 7); g.fill(); g.fillStyle = '#ffd66e'; g.beginPath(); g.arc(1, 6, 5, 0, 7); g.fill(); g.fillStyle = '#140c08'; g.beginPath(); g.arc(1, -1, 4.6, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-4, -6, 3.4, 0, 7); g.fill();
        g.strokeStyle = '#17100e'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-26, 3); g.quadraticCurveTo(-6, -19, 32, -13); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 13); g.quadraticCurveTo(8, 17, 24, 3); g.stroke();
        g.lineWidth = 8; g.beginPath(); g.moveTo(-22, -25); g.quadraticCurveTo(4, -39, 38, -41); g.stroke(); g.restore();
      }
      g.strokeStyle = '#96483c'; g.lineWidth = 4; g.beginPath(); g.moveTo(X - 17, 192); g.quadraticCurveTo(X, 197, X + 18, 189); g.stroke();
      g.fillStyle = '#d8402c'; g.beginPath(); g.moveTo(X, 62); g.quadraticCurveTo(X + 7, 76, X, 88); g.quadraticCurveTo(X - 7, 76, X, 62); g.fill();
    })
  };

  // --------------------------------------------------------------------------
  // 1. 玩家（七頭身仙俠劍客）。骨架樞軸與動作共用；裝備依品階換造型：1 凡品 → 7 特級
  // --------------------------------------------------------------------------
  function createPlayerMesh() {
    const root = new THREE.Group(), PI = Math.PI, W = 0xffffff;
    const cloth = (o) => _sculptMat(Object.assign({ rough: 0.78, ns: 26, bump: 0.0016, vary: 0.22, rim: 0.12 }, o));
    const metal = (o) => _sculptMat(Object.assign({ metal: 0.55, rough: 0.3, ns: 22, bump: 0.0012, vary: 0.2, env: 0.55, rim: 0.3, rimC: 0xfff0d0 }, o));
    const outerRobeMat = cloth({ rimC: 0x9fc4ff }), innerRobeMat = cloth({ rimC: 0xffffff }), darkClothMat = cloth({}), ribbonMat = cloth({ emissive: 0x5a0c06, ei: 0.35, sway: 0.05 }), sashMat = cloth({ emissive: 0x4a0a06, ei: 0.3 });
    const trimGoldMat = metal({ emissive: 0x6a430c, ei: 0.35 }), skinMat = _sculptMat({ rough: 0.62, rim: 0.22, rimC: 0xffb090, emissive: 0x8a5440, ei: 0.55 }), hairMat = _sculptMat({ rough: 0.42, ns: 30, grain: [2.4, 0.25, 2.4], bump: 0.0025, vary: 0.5, rim: 0.4, rimC: 0x6f8fd0 }), bootMat = cloth({ rough: 0.6 });
    const softHairMat = _sculptMat({ rough: 0.42, ns: 30, grain: [2.4, 0.25, 2.4], bump: 0.0025, vary: 0.5, rim: 0.4, rimC: 0x6f8fd0, sway: 0.035 });
    const glow = (c, op = 1, map = null) => new THREE.MeshBasicMaterial({ color: c, map, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const add = (p, b, mat, sh = false) => { const m = new THREE.Mesh(b.build ? b.build() : b, mat); m.castShadow = sh; p.add(m); return m; };
    const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const B = () => { const b = _loftBuilder(0.0012); b.tuft = (p, e, r, c0, c1, bend = 0) => { const at = (k, d) => [p[0] + (e[0] - p[0]) * k, p[1] + (e[1] - p[1]) * k - d, p[2] + (e[2] - p[2]) * k]; return b.loft([[...p, r * 0.75, r * 0.6, c0], [...at(0.4, bend), r, r * 0.7, c0], [...at(0.75, bend * 0.7), r * 0.55, r * 0.42, c1], [...e, r * 0.05, r * 0.05, c1]], { seg: 6, sub: 2 }); }; return b; }; // 尖端隨粗細縮放（通用版的尖端是 Boss 尺寸）

    // 腳下靈陣
    const auraRing = add(root, _gFlat(), new THREE.MeshBasicMaterial({ color: 0xf2c663, map: _texSeal(false), transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const auraInnerRing = add(root, _gFlat(), new THREE.MeshBasicMaterial({ color: 0xffe49e, map: _texRing(), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    // 兩環以幾何平躺；animatePlayer 轉的是 rotation.z，外包一層才會水平旋轉
    for (const [m, r, y] of [[auraRing, 1.5, 0.04], [auraInnerRing, 1.0, 0.045]]) { const g = grp(root, 0, y, 0); g.rotation.x = -PI / 2; root.remove(m); m.geometry = _gFace(); m.scale.set(r, r, 1); g.add(m); }

    const hips = grp(root, 0, 0.94, 0);
    // ── 腰：束腰、寬腰封、獸首帶扣 ──
    add(hips, B().loft([[0, -0.12, 0, 0.17, 0.135, 0x9aa0b0], [0, 0, 0, 0.17, 0.13, W], [0, 0.1, 0, 0.158, 0.118, W]], { seg: 20 }), outerRobeMat, true);
    { const b = B(); b.loft([[0, -0.015, 0, 0.176, 0.137, 0x7c1c16], [0, 0.02, 0, 0.181, 0.142, 0xc83a2c], [0, 0.085, 0, 0.174, 0.134, 0xc83a2c], [0, 0.115, 0, 0.166, 0.126, 0x7c1c16]], { seg: 24, open: true }); b.tuft([-0.05, 0.05, 0.145], [-0.13, 0.0, 0.16], 0.03, 0xc83a2c, 0x9a261c); b.tuft([0.05, 0.05, 0.145], [0.12, -0.02, 0.16], 0.03, 0xc83a2c, 0x9a261c); add(hips, b, sashMat); }
    { const b = B(); for (const y of [0.0, 0.1]) b.ring(0, y, 0, [1, 0, 0], [0, 0, 0.78], y ? 0.176 : 0.186, 0.0075, 0xf0c058, { n: 32, seg: 6 }); b.ring(0, 0.05, 0.15, [1, 0, 0], [0, 1, 0], 0.042, 0.009, 0xf0c058, { n: 16, seg: 6 }); for (const s of [-1, 1]) b.tuft([s * 0.03, 0.07, 0.15], [s * 0.085, 0.095, 0.135], 0.012, 0xf0c058, 0xffe09a); add(hips, b, trimGoldMat); }
    const jadeClasp = add(hips, B().orb(0, 0.05, 0.152, 0.03, 0.032, 0.016, 0x73f2c8, 12), _sculptMat({ rough: 0.2, env: 0.5, rim: 0.8, rimC: 0xc0ffe8, emissive: 0x1f8063, ei: 0.7 }));

    // ── 袍擺：四片帶褶布幅＋金邊（樞軸各自飄動）──
    const panel = (g, mat, a0, a1, r0, r1, len, c, folds = 5) => {
      const at = (u, v, k = 1) => { const a = a0 + (a1 - a0) * u, r = (r0 + (r1 - r0) * Math.pow(v, 0.8)) * (1 + 0.045 * v * Math.sin(u * folds * PI * 2)) * k; return [Math.sin(a) * r, -v * len * (1 - 0.06 * Math.pow(Math.abs(u - 0.5) * 2, 3)), Math.cos(a) * r * 0.82]; };
      const dk = c === W ? 0x8c92a2 : 0xb0aca4; add(g, B().surf(26, 9, (u, v) => { const f = Math.sin(u * folds * PI * 2) * v; return [...at(u, v), f < -0.25 ? dk : c]; }), mat, true);
      const t = B(); t.surf(26, 1, (u, v) => [...at(u, 0.945 + v * 0.057, 1.012), v ? 0xffd878 : 0xc88c30]); t.surf(26, 1, (u, v) => [...at(u, 0.905 + v * 0.014, 1.01), 0xe8b04a]); for (const e of [0, 1]) t.surf(1, 9, (u, v) => [...at(e ? 1 - u * 0.05 : u * 0.05, v, 1.014), 0xe8b04a]); add(g, t, trimGoldMat);
    };
    const coatBack = grp(hips, 0, 0.01, -0.02), coatFront = grp(hips, 0, 0.01, 0.03), coatSideL = grp(hips), coatSideR = grp(hips);
    panel(coatBack, outerRobeMat, PI * 0.6, PI * 1.4, 0.182, 0.37, 0.82, W, 6); panel(coatFront, innerRobeMat, -PI * 0.17, PI * 0.17, 0.172, 0.25, 0.7, 0xe6e4e0, 2);
    panel(coatSideL, outerRobeMat, PI * 1.24, PI * 1.76, 0.186, 0.33, 0.74, W, 3); panel(coatSideR, outerRobeMat, PI * 0.24, PI * 0.76, 0.186, 0.33, 0.74, W, 3);
    const strip = (x, z, w, len, c0, c1, wob = 0.03) => B().surf(3, 12, (u, v) => [x + (u - 0.5) * w * (1 - v * 0.15) + Math.sin(v * 5) * wob * v, -v * len - (v > 0.95 ? Math.abs(u - 0.5) * 0.04 : 0), z - v * 0.05 + Math.sin(u * PI) * 0.008, v > 0.9 ? c1 : c0]);
    const waistRibbon = grp(hips, -0.18, 0.03, -0.02); add(waistRibbon, strip(0, 0, 0.062, 0.68, 0xc83a2c, 0xffc860), ribbonMat); add(waistRibbon, strip(0.05, 0.03, 0.045, 0.52, 0xa82a20, 0xffc860, -0.03), ribbonMat);

    // ── 腿與長靴 ──
    const makeLeg = (side) => {
      const hipPivot = grp(hips, side * 0.1, -0.02, 0); add(hipPivot, B().loft([[0, 0.05, 0, 0.085, 0.09, 0x3a4258], [0, -0.12, 0.004, 0.088, 0.092, 0x3a4258], [0, -0.3, 0, 0.07, 0.074, 0x2c3346], [0, -0.45, 0, 0.066, 0.068, 0x2c3346]], { seg: 14 }), darkClothMat, true);
      const kneePivot = grp(hipPivot, 0, -0.43, 0), b = B();
      b.loft([[0, 0.03, 0, 0.066, 0.068, 0x2c3346], [0, -0.07, 0, 0.064, 0.066, 0x2c3346], [0, -0.1, 0, 0.07, 0.072, 0x4a3a30], [0, -0.2, -0.006, 0.064, 0.068, 0x3a2c26], [0, -0.35, 0, 0.047, 0.053, 0x33261f], [0, -0.44, 0.0, 0.05, 0.062, 0x33261f]], { seg: 14 });
      b.loft([[0, -0.432, -0.06, 0.038, 0.034, 0x33261f], [0, -0.425, 0.0, 0.05, 0.052, 0x3a2c26], [0, -0.44, 0.09, 0.052, 0.036, 0x3a2c26], [0, -0.445, 0.15, 0.042, 0.027, 0x3a2c26], [0, -0.425, 0.195, 0.012, 0.012, 0x4a3a30]], { seg: 12 }); add(kneePivot, b, bootMat, true);
      const t = B(); t.ring(0, -0.1, 0, [1, 0, 0], [0, 0, 1], 0.073, 0.007, 0xf0c058, { n: 20, seg: 6 }); t.ring(0, -0.36, 0.0, [1, 0, 0], [0, 0, 1.1], 0.052, 0.005, 0xf0c058, { n: 18, seg: 5 }); t.loft([[0, -0.473, -0.085, 0.036, 0.009, 0xd8d0c0], [0, -0.473, 0.0, 0.05, 0.01, 0xd8d0c0], [0, -0.473, 0.1, 0.055, 0.01, 0xd8d0c0], [0, -0.462, 0.185, 0.02, 0.008, 0xd8d0c0]], { seg: 8 }); add(kneePivot, t, trimGoldMat);
      return { hipPivot, kneePivot };
    };
    const legL = makeLeg(-1), legR = makeLeg(1);

    // ── 上身：象牙白內袍、外褂交領、立領 ──
    const spine = grp(hips, 0, 0.07, 0);
    const TR = [[0, 0.158, 0.118], [0.1, 0.156, 0.115], [0.22, 0.186, 0.132], [0.33, 0.206, 0.134], [0.41, 0.188, 0.118], [0.47, 0.11, 0.09]], rad = (y) => { let i = 0; while (i < TR.length - 2 && y > TR[i + 1][0]) i++; const a = TR[i], b = TR[i + 1], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), q = k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; };
    add(spine, B().loft(TR.map(([y, x, z]) => [0, y, 0, x, z, 0xf0eee8]).concat([[0, 0.5, 0, 0.07, 0.068, 0xf0eee8]]), { seg: 22 }), innerRobeMat, true);
    const onTorso = (a, y, k) => { const [x, z] = rad(y); return [Math.sin(a) * x * k, y, Math.cos(a) * z * k]; }, open = (y) => 0.06 + 0.62 * Math.pow(Math.max(0, (y - 0.03) / 0.44), 1.3);
    add(spine, B().surf(32, 14, (u, v) => { const y = v * 0.462, g = open(y), a = g + (PI * 2 - g * 2) * u, f = Math.sin(a * 9) * (1 - v); return [...onTorso(a, y, 1.075 + f * 0.012), f < -0.5 ? 0x9aa0b0 : W]; }), outerRobeMat, true);
    const lapels = grp(spine); { const t = B(); for (const s of [-1, 1]) t.loft(_plSteps(9, (v) => { const y = 0.005 + v * 0.455, p = onTorso(s * open(y), y, 1.1); return [p[0], p[1], p[2], 0.016, 0.006, 0xf0c058]; }), { seg: 6, sub: 2 }); add(lapels, t, trimGoldMat); }
    { const t = B(); t.loft(_plSteps(12, (v) => { const a = (v - 0.5) * 4.6 + PI; return [Math.sin(a) * 0.09, 0.505 + Math.cos(a - PI) * 0.012, Math.cos(a) * 0.084, 0.007, 0.007, 0xf0c058]; }), { seg: 6, sub: 1 }); for (const s of [-1, 1]) { t.ring(s * 0.115, 0.335, 0.108, [0.92, 0, -0.38 * s], [0, 1, 0], 0.026, 0.004, 0xe8b04a, { n: 16, seg: 5 }); t.ring(s * 0.115, 0.335, 0.11, [0.92, 0, -0.38 * s], [0, 1, 0], 0.012, 0.004, 0xe8b04a, { n: 12, seg: 5 }); } add(spine, t, trimGoldMat); }
    add(spine, B().surf(20, 3, (u, v) => { const a = PI + (u - 0.5) * 4.5; return [Math.sin(a) * (0.088 + v * 0.008), 0.44 + v * 0.07, Math.cos(a) * (0.082 + v * 0.008), W]; }), outerRobeMat);
    const basePauldrons = grp(spine); { const b = B(), t = B(); for (const s of [-1, 1]) { _plShell(b, s * 0.215, 0.4, 0, 0.1, 0.07, 0.095, s, 0.5, W, 0xa8aec0); _plShell(t, s * 0.216, 0.397, 0, 0.107, 0.074, 0.102, s, 0.5, 0xf0c058, 0xffd878, { h: 0.56, v0: 0.8 }); } add(basePauldrons, b, outerRobeMat, true); add(basePauldrons, t, trimGoldMat); }

    // ── 頭：臉型、五官貼面、層次長髮、金冠高馬尾 ──
    const headGroup = grp(spine, 0, 0.48, 0), hp = (a, q, m = 1) => { const k = Math.sqrt(Math.max(0, 1 - q * q)), j = q < 0 ? 1 - 0.42 * q * q : 1, f = Math.max(0, Math.cos(a)); return [Math.sin(a) * k * j * 0.121 * m, 0.205 + q * 0.148 * m, Math.cos(a) * k * (q < 0 ? 1 - 0.12 * q * q : 1) * 0.136 * m + f * (q < -0.5 ? 0.012 : 0)]; };
    { const b = B(); b.loft([[0, -0.03, -0.005, 0.058, 0.056, 0xe0b496], [0, 0.05, -0.005, 0.048, 0.05, 0xe0b496], [0, 0.12, 0, 0.05, 0.055, 0xe8bfa0]], { seg: 14 }); b.surf(28, 18, (u, v) => [...hp(PI + u * PI * 2, -0.999 + v * 1.998), 0xf4d2b6]); b.loft([[0, 0.222, 0.126, 0.005, 0.005, 0xecc6a8], [0, 0.195, 0.134, 0.008, 0.009, 0xecc6a8], [0, 0.176, 0.139, 0.010, 0.008, 0xf0cbae], [0, 0.166, 0.13, 0.006, 0.005, 0xe8bfa0]], { seg: 8 }); for (const s of [-1, 1]) b.orb(s * 0.121, 0.198, -0.005, 0.012, 0.03, 0.02, 0xeec4a6, 8); add(headGroup, b, skinMat, true); }
    { const b = B(); b.surf(18, 16, (u, v) => { const q = -0.86 + v * 1.45, p = hp((u - 0.5) * 1.9, q, 1.02); return [p[0], p[1], p[2] + (q < -0.2 ? Math.min(0.012, (-0.2 - q) * 0.05) : 0), W]; }); add(headGroup, b, new THREE.MeshLambertMaterial({ map: _plTex.face(), transparent: true, emissive: 0xffffff, emissiveIntensity: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); }
    { const b = B(), H0 = 0x1a1c28, H1 = 0x2c3148;
      b.surf(44, 10, (u, v) => { const a = u * PI * 2, fr = Math.max(0, Math.cos(a)), lim = 2.15 - 1.12 * Math.pow(fr, 0.6), th = v * lim, r = 1.1 + 0.022 * Math.sin(a * 15) * v; return [Math.sin(a) * Math.sin(th) * 0.127 * r, 0.212 + Math.cos(th) * 0.148 * r, Math.cos(a) * Math.sin(th) * 0.139 * r - 0.006, Math.sin(a * 15) > 0.3 ? H1 : H0]; });
      [[-0.1, 0.262, 0.085, -0.118, 0.17, 0.103, 0.026], [-0.07, 0.29, 0.112, -0.085, 0.205, 0.142, 0.024], [-0.03, 0.305, 0.128, -0.05, 0.232, 0.152, 0.022], [0.012, 0.31, 0.13, -0.008, 0.238, 0.157, 0.018], [0.045, 0.3, 0.125, 0.07, 0.222, 0.148, 0.023], [0.08, 0.284, 0.105, 0.105, 0.188, 0.122, 0.025], [0.105, 0.258, 0.075, 0.123, 0.165, 0.09, 0.025]].forEach(([x, y, z, X, Y, Z, r]) => b.tuft([x, y, z], [X, Y, Z], r, H0, H1, -0.02));
      for (const s of [-1, 1]) { b.tuft([s * 0.112, 0.25, 0.05], [s * 0.125, -0.03, 0.098], 0.021, H0, H1, 0.01); b.tuft([s * 0.12, 0.23, 0.02], [s * 0.14, 0.03, 0.05], 0.024, H0, H1); }
      for (let i = 0; i < 9; i++) { const x = (i - 4) / 4; b.tuft([x * 0.1, 0.16, -0.095 + x * x * 0.05], [x * 0.125, -0.13 - (i % 3) * 0.04, -0.13 + x * x * 0.05], 0.036, H0, i % 2 ? H1 : H0); } add(headGroup, b, hairMat, true); }
    { const b = B(); b.ring(0, 0.258, -0.004, [1, 0, 0], [0, 0.1, 1.1], 0.136, 0.0065, 0xf0c058, { n: 32, seg: 6 }); b.orb(0, 0.273, 0.15, 0.013, 0.018, 0.008, 0xffe09a, 8); add(headGroup, b, trimGoldMat); }
    const ponytailPivot = grp(headGroup, 0, 0.315, -0.115);
    { const b = B(); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.32, r = 0.022 + (i % 3) * 0.004, L = 0.56 + (i * 5 % 4) * 0.05, x = Math.sin(a) * 0.075; b.loft([[Math.sin(a) * 0.012, 0.03, -0.005, 0.018, 0.018, 0x1a1c28], [Math.sin(a) * 0.03, 0.045, -0.06, r, r, 0x1a1c28], [x * 0.8, -0.1, -0.125, r * 1.3, r * 1.1, 0x23273a], [x * 1.3, -L * 0.6, -0.12, r * 1.05, r, 0x2c3148], [x * 1.1, -L, -0.075 - (i % 2) * 0.03, 0.003, 0.003, 0x39405c]], { seg: 7, sub: 3 }); } add(ponytailPivot, b, hairMat, true); }
    { const b = B(); b.loft([[0, -0.02, -0.006, 0.03, 0.03, 0xe8b04a], [0, 0.015, -0.01, 0.036, 0.034, 0xf0c058], [0, 0.05, -0.012, 0.026, 0.024, 0xf0c058], [0, 0.075, -0.012, 0.006, 0.006, 0xffe09a]], { seg: 12 }); for (const s of [-1, 1]) b.tuft([s * 0.02, 0.03, 0.01], [s * 0.05, 0.085, 0.0], 0.012, 0xf0c058, 0xffe09a); b.loft([[-0.11, 0.02, -0.012, 0.004, 0.004, 0xffe09a], [0, 0.02, -0.012, 0.005, 0.005, 0xf0c058], [0.1, 0.02, -0.012, 0.005, 0.005, 0xf0c058], [0.125, 0.02, -0.012, 0.012, 0.012, 0xffe09a]], { seg: 6 }); add(ponytailPivot, b, trimGoldMat); }
    for (const s of [-1, 1]) { const g = grp(ponytailPivot, s * 0.025, 0.0, -0.05); g.rotation.z = s * 0.1; g.rotation.x = 0.12; add(g, strip(0, 0, 0.034, 0.66, 0xc83a2c, 0xffc860, s * 0.03), ribbonMat); }

    // ── 手臂：寬肩袖＋窄腕＋握拳的手 ──
    const makeArm = (side) => {
      const shoulder = grp(spine, side * 0.225, 0.4, 0); add(shoulder, B().loft([[0, 0.045, 0, 0.045, 0.05, W], [0, 0, 0, 0.069, 0.073, W], [0, -0.14, 0, 0.062, 0.066, W], [0, -0.26, 0, 0.074, 0.08, 0xb8bece], [0, -0.325, 0.002, 0.088, 0.096, W]], { seg: 14, lobes: 5, amp: 0.035 }), outerRobeMat, true); add(shoulder, B().ring(0, -0.325, 0.002, [1, 0, 0], [0, 0, 1.08], 0.089, 0.0065, 0xf0c058, { n: 20, seg: 6 }), trimGoldMat);
      const elbow = grp(shoulder, 0, -0.29, 0); add(elbow, B().loft([[0, 0.03, 0, 0.05, 0.052, 0xf0eee8], [0, -0.08, 0, 0.05, 0.053, 0xf0eee8], [0, -0.17, 0, 0.044, 0.046, 0xd0ccc4]], { seg: 12, lobes: 5, amp: 0.03 }), innerRobeMat, true);
      const w = B(); w.loft([[0, -0.12, 0, 0.049, 0.051, 0x3a4258], [0, -0.18, 0, 0.046, 0.048, 0x46506a], [0, -0.262, 0, 0.037, 0.038, 0x3a4258]], { seg: 12 }); add(elbow, w, darkClothMat); const t = B(); t.ring(0, -0.122, 0, [1, 0, 0], [0, 0, 1], 0.051, 0.006, 0xf0c058, { n: 18, seg: 6 }); t.ring(0, -0.258, 0, [1, 0, 0], [0, 0, 1], 0.039, 0.005, 0xf0c058, { n: 16, seg: 6 }); add(elbow, t, trimGoldMat);
      const h = B(); h.loft([[0, -0.25, 0, 0.026, 0.028, 0xf0c8aa], [0, -0.285, 0.004, 0.024, 0.036, 0xf4d2b6], [0, -0.32, 0.012, 0.022, 0.036, 0xf4d2b6]], { seg: 10 }); for (let i = 0; i < 4; i++) { const z = -0.018 + i * 0.019; h.loft([[-side * 0.006, -0.315, z, 0.011, 0.01, 0xf4d2b6], [-side * 0.012, -0.342, z + 0.003, 0.011, 0.01, 0xf0c8aa], [-side * 0.036, -0.338, z + 0.004, 0.01, 0.0095, 0xf4d2b6], [-side * 0.042, -0.315, z + 0.003, 0.007, 0.007, 0xe8bfa0]], { seg: 6, sub: 2 }); } h.tuft([-side * 0.012, -0.278, 0.03], [-side * 0.042, -0.318, 0.046], 0.012, 0xf4d2b6, 0xf0c8aa); add(elbow, h, skinMat);
      return { shoulder, elbow };
    };
    const armL = makeArm(-1), armR = makeArm(1);

    // ════════ 武器 ════════
    // 一般劍／刀：每個品階一套造型（1..6；7 級借用 6）；顏色由 updatePlayerEquipmentVisuals 決定
    const swordGroup = grp(armR.elbow, 0, -0.3, 0.04); swordGroup.rotation.x = PI * 0.48;
    const weaponTrimMat = metal({ emissive: 0x5c3c0e, ei: 0.34 }), bladeMat = metal({ metal: 0.6, rough: 0.16, ns: 9, grain: [6, 0.4, 6], bump: 0.0006, vary: 0.14, env: 0.7, rim: 0.7, rimC: W, emissive: 0xe8b84e, ei: 0.4 }), swordVeinMat = new THREE.MeshBasicMaterial({ color: 0xffdf80 }), gripMat = cloth({ rough: 0.6 }), guardGemMat = new THREE.MeshBasicMaterial({ color: 0xffe47a }), bladeAuraMat = glow(0x62d4ff, 0.34);
    const PROF = {
      1: () => _plSteps(8, (v) => [0.17 + v * 1.3, v < 0.85 ? 0.03 - v * 0.004 : 0.027 * (1 - v) / 0.15]),
      dao: () => _plSteps(14, (v) => [0.17 + v * 1.15, (0.03 + v * 0.032) * (v > 0.82 ? (1 - v) / 0.18 : 1), Math.pow(v, 2) * -0.13 + (v > 0.82 ? (v - 0.82) * -0.22 : 0)]),
      2: () => _plSteps(12, (v) => [0.17 + v * 1.38, (0.034 - Math.sin(v * PI) * 0.007) * (v > 0.86 ? (1 - v) / 0.14 : 1)]),
      3: () => _plSteps(24, (v) => [0.17 + v * 1.42, (0.036 + (v < 0.2 ? Math.max(0, Math.sin(v / 0.2 * PI * 2)) * 0.03 : 0) + v * 0.012) * (v > 0.8 ? (1 - v) / 0.2 : 1)]),
      4: () => _plSteps(24, (v) => [0.17 + v * 1.48, (0.04 + Math.exp(-Math.pow((v - 0.72) * 6, 2)) * 0.022 + Math.exp(-Math.pow((v - 0.06) * 16, 2)) * 0.022) * (v > 0.78 ? Math.pow((1 - v) / 0.22, 0.8) : 1)]),
      5: () => _plSteps(40, (v) => [0.17 + v * 1.55, (0.05 + Math.sin(v * 30) * 0.013) * (v > 0.82 ? (1 - v) / 0.18 : 1), Math.sin(v * 15) * 0.012]),
      6: () => _plSteps(36, (v) => [0.17 + v * 1.6, (0.044 + Math.exp(-Math.pow((v - 0.1) * 11, 2)) * 0.05 + Math.exp(-Math.pow((v - 0.76) * 9, 2)) * 0.028) * (v > 0.8 ? Math.pow((1 - v) / 0.2, 0.85) : 1)])
    };
    const swordModels = {};
    for (const k of [1, 'dao', 2, 3, 4, 5, 6]) {
      const g = grp(swordGroup), t = k === 'dao' ? 1 : k, P = PROF[k](), b = _plBlade(B(), P, 0.009 + t * 0.0012, W, 0xb4bccc, { single: k === 'dao' }), tr = B(), v = B(); g.visible = k === 1;
      if (k === 6) for (const s of [-1, 1]) _plBlade(b, _plSteps(6, (q) => [0.2 + q * 0.42, 0.016 * (1 - q), s * (0.075 + Math.sin(q * PI) * 0.035)]), 0.008, W, 0xb4bccc);
      tr.loft([[0, -0.2, 0, 0.008, 0.008, W], [0, -0.17, 0, 0.022 + t * 0.002, 0.018 + t * 0.002, W], [0, -0.14, 0, 0.017, 0.015, 0xc8c8c8]], { seg: 10 }); tr.loft([[0, 0.1, 0, 0.018, 0.016, 0xc8c8c8], [0, 0.135, 0, 0.034, 0.02, W], [0, 0.18, 0, 0.03 + t * 0.003, 0.018, W], [0, 0.225, 0, 0.004, 0.012, W]], { seg: 10 });
      if (k === 'dao') tr.ring(0, 0.13, 0, [1, 0, 0], [0, 0, 0.8], 0.05, 0.009, W, { n: 18, seg: 6 });
      else for (const s of [-1, 1]) {
        tr.tuft([s * 0.02, 0.14, 0], [s * (0.09 + t * 0.012), 0.13 + (t > 1 ? 0.03 + t * 0.012 : 0), 0], 0.017 + t * 0.002, W, 0xd8d8d8, -0.01);
        if (t >= 3) tr.tuft([s * 0.03, 0.16, 0], [s * (0.075 + t * 0.012), 0.24 + t * 0.018, 0], 0.013 + t * 0.001, W, W, 0.02);
        if (t >= 4) { tr.tuft([s * 0.07, 0.15, 0], [s * (0.15 + t * 0.01), 0.06, 0], 0.014, W, W, -0.02); tr.ring(s * 0.105, 0.155, 0, [1, 0, 0], [0, 1, 0], 0.02, 0.005, W, { n: 14, seg: 5 }); }
        if (t >= 5) for (let i = 0; i < 3; i++) tr.tuft([s * 0.035, 0.18, 0], [s * (0.07 + i * 0.05), 0.4 - i * 0.07, 0], 0.011, W, W, 0.015);
      }
      const y1 = P[Math.round(P.length * 0.8)][0]; for (const s of [-1, 1]) v.surf(1, 16, (u, q) => [(u - 0.5) * (0.011 + t * 0.0018) * (1 - q * 0.6) + (k === 5 ? Math.sin(q * 12) * 0.01 : 0), 0.23 + q * (y1 - 0.23), s * (0.011 + t * 0.0013), W]);
      if (t >= 3) for (const s of [-1, 1]) for (let i = 0; i < t + 1; i++) { const y = 0.34 + i * 0.12; for (const e of [-1, 1]) v.surf(1, 1, (u, q) => [e * (0.006 + u * 0.016), y + u * 0.024 + q * 0.012, s * (0.0115 + t * 0.0013), W]); }
      add(g, b, bladeMat, true); add(g, tr, weaponTrimMat); add(g, v, swordVeinMat); swordModels[k] = g;
    }
    { const b = B(); b.loft([[0, -0.15, 0, 0.015, 0.014, 0x5a2a20], [0, 0, 0, 0.018, 0.016, 0x6a3428], [0, 0.12, 0, 0.016, 0.015, 0x5a2a20]], { seg: 10, lobes: 2, amp: 0.05 }); b.loft(_plSteps(40, (v) => [Math.cos(v * 44) * 0.0185, -0.14 + v * 0.25, Math.sin(v * 44) * 0.0175, 0.003, 0.003, 0xc89a50]), { seg: 4, sub: 1 }); add(swordGroup, b, gripMat); }
    const swordTasselPivot = grp(swordGroup, 0, -0.19, 0); swordTasselPivot.visible = false; const tasselMat = new THREE.MeshLambertMaterial({ color: 0xffd269, emissive: 0xffffff, emissiveIntensity: 0.12, vertexColors: true });
    { const b = B(); b.loft([[0, 0, 0, 0.004, 0.004, W], [0, -0.07, 0, 0.004, 0.004, W]], { seg: 5 }); b.orb(0, -0.085, 0, 0.015, 0.015, 0.015, W, 8); for (let i = 0; i < 7; i++) { const a = i * 0.9; b.loft([[Math.cos(a) * 0.006, -0.1, Math.sin(a) * 0.006, 0.006, 0.006, W], [Math.cos(a) * 0.016, -0.2, Math.sin(a) * 0.016, 0.006, 0.006, 0xd0d0d0], [Math.cos(a) * 0.02, -0.3, Math.sin(a) * 0.02, 0.002, 0.002, 0xa0a0a0]], { seg: 4 }); } add(swordTasselPivot, b, tasselMat); }
    const ornateGuardGroup = grp(swordGroup); ornateGuardGroup.visible = false; { const b = B(); for (const s of [-1, 1]) b.orb(0, 0.165, s * 0.021, 0.017, 0.024, 0.01, W, 10); add(ornateGuardGroup, b, guardGemMat); }
    const swordOrbitRing = grp(swordGroup, 0, 0.3, 0); swordOrbitRing.visible = false; swordOrbitRing.material = glow(0xffe066, 0.75, _texSeal(false)); { const m = add(swordOrbitRing, _gFlat(), swordOrbitRing.material); m.scale.set(0.42, 1, 0.42); }
    const bladeAura = add(swordGroup, _plBlade(B(), _plSteps(14, (v) => [0.2 + v * 1.55, 0.075 * Math.pow(Math.sin(Math.min(1, v * 1.02 + 0.06) * PI), 0.5)]), 0.03, 0x000000, 0x4a4a4a), bladeAuraMat); bladeAuraMat.vertexColors = true; bladeAura.visible = false;
    // 高階武器的火光：傳說金焰、神話血焰、神器靈光、特級炎焰（流動材質）
    const flameOn = (g, pal, y, h, r, o = {}) => { const m = _fxAdd({ g }, 'flame', _gTaper(), pal, Object.assign({ p: 5, s: 1.6, spd: 2.2, tip: 0.7, bias: 0.12, a: 0.05, b: 0.5 }, o)); m.position.y = y; m.scale.set(r, h, r * 0.5); m.o(0.6); return m; };
    const bladeFlames = { 4: flameOn(swordGroup, 'gold', 1.0, 1.6, 0.085), 5: flameOn(swordGroup, 'blood', 1.03, 1.7, 0.1), 6: flameOn(swordGroup, 'ice', 1.06, 1.75, 0.11), 7: flameOn(swordGroup, 'fire', 1.06, 1.75, 0.12) }; for (const k in bladeFlames) bladeFlames[k].visible = false;

    // 海皇三叉戟
    const playerTridentGroup = grp(armR.elbow, 0, -0.3, 0.04); playerTridentGroup.rotation.x = PI * 0.48; playerTridentGroup.visible = false;
    const pTriAqua = _sculptMat({ metal: 0.3, rough: 0.15, env: 0.8, rim: 1, rimC: 0xc0ffff, emissive: 0x18a8d8, ei: 0.7 });
    { const b = B(), g = B(), G0 = 0xe0a838, G1 = 0xffdc80; b.loft([[0, -0.42, 0, 0.004, 0.004, G1], [0, -0.32, 0, 0.03, 0.03, G1], [0, -0.26, 0, 0.02, 0.02, G0], [0, 0.6, 0, 0.019, 0.019, 0x2a7a8c], [0, 1.38, 0, 0.022, 0.022, G0], [0, 1.46, 0, 0.045, 0.036, G1], [0, 1.54, 0, 0.022, 0.02, G0]], { seg: 10 }); b.loft(_plSteps(60, (v) => [Math.cos(v * 40) * 0.022, 0.12 + v * 1.2, Math.sin(v * 40) * 0.022, 0.005, 0.005, G1]), { seg: 4, sub: 1 });
      for (const s of [-1, 1]) { b.loft([[0, 1.46, 0, 0.026, 0.02, G1], [s * 0.14, 1.45, 0, 0.026, 0.018, G0], [s * 0.21, 1.56, 0, 0.022, 0.016, G1], [s * 0.18, 1.68, 0, 0.016, 0.012, G0]], { seg: 8 }); b.tuft([s * 0.17, 1.47, 0], [s * 0.3, 1.36, 0], 0.018, G1, G0); _plBlade(g, _plSteps(10, (v) => [1.62 + v * 0.42, (0.03 + (v < 0.3 ? Math.sin(v / 0.3 * PI) * 0.02 : 0)) * (1 - v * 0.95), s * (0.185 - v * 0.05)]), 0.013, 0xe0ffff, 0x3cc8e8); }
      _plBlade(g, _plSteps(12, (v) => [1.52 + v * 0.68, (0.038 + (v < 0.35 ? Math.sin(v / 0.35 * PI) * 0.028 : 0)) * (1 - v * 0.95)]), 0.017, 0xe0ffff, 0x3cc8e8); g.orb(0, 1.46, 0.036, 0.024, 0.028, 0.014, 0x60f0ff); g.orb(0, 1.46, -0.036, 0.024, 0.028, 0.014, 0x60f0ff); add(playerTridentGroup, b, metal({ emissive: 0x8a520a, ei: 0.3 }), true); add(playerTridentGroup, g, pTriAqua, true); flameOn(playerTridentGroup, 'ice', 1.8, 0.8, 0.26, { bias: 0.05 }); }

    // 盤古開天斧
    const playerPanguAxeGroup = grp(armR.elbow, 0.02, -0.34, 0.06); playerPanguAxeGroup.rotation.set(0.62, PI * 0.5, 0); playerPanguAxeGroup.visible = false;
    const pAxeBladeMat = _sculptMat({ metal: 0.5, rough: 0.28, ns: 5, bump: 0.006, vary: 0.35, crack: 1.1, cs: 3.2, cw: 0.13, hot: 0xffe090, warm: 0xff6a10, env: 0.45, rim: 0.7, rimC: 0xffb050, emissive: 0x7a2c04, ei: 0.72 });
    { const b = B(), g = B(), k = B(), G0 = 0xd89a30, G1 = 0xffd878; k.loft([[0, -0.5, 0, 0.034, 0.034, 0x3a281c], [0, 0.4, 0, 0.03, 0.03, 0x4a3224], [0, 1.2, 0, 0.036, 0.036, 0x3a281c]], { seg: 10 }); k.loft(_plSteps(50, (v) => [Math.cos(v * 50) * 0.034, -0.3 + v * 0.7, Math.sin(v * 50) * 0.034, 0.007, 0.007, 0x8a2a1c]), { seg: 4, sub: 1 });
      g.loft([[0, -0.68, 0, 0.006, 0.006, G1], [0, -0.56, 0, 0.06, 0.06, G1], [0, -0.47, 0, 0.034, 0.034, G0]], { seg: 8 }); g.loft([[0, 1.1, 0, 0.034, 0.034, G0], [0, 1.2, 0, 0.066, 0.066, G1], [0, 1.4, 0, 0.055, 0.075, G0], [0, 1.72, 0, 0.055, 0.075, G0], [0, 1.88, 0, 0.066, 0.066, G1], [0, 1.98, 0, 0.035, 0.035, G0], [0, 2.4, 0, 0.004, 0.004, G1]], { seg: 10 });
      for (const s of [-1, 1]) { for (const f of [-1, 1]) b.surf(10, 14, (u, v) => { const q = (v - 0.5) * 2, h = q * (0.17 + 0.05 * u + 0.44 * Math.pow(u, 2.2)); return [s * (0.03 + u * 0.68 - q * q * (0.2 * u * u) - (1 - u) * q * q * 0.02), 1.56 + h, f * 0.055 * (1 - Math.pow(u, 1.6)), u > 0.88 ? 0xffe8c0 : u > 0.78 ? 0xb87838 : 0x4a342c]; }); g.ring(s * 0.27, 1.56, 0, [1, 0, 0], [0, 1, 0], 0.085, 0.056, G0, { n: 20, seg: 6 }); g.tuft([s * 0.06, 1.78, 0], [s * 0.24, 2.06, 0], 0.035, G1, G0); g.tuft([s * 0.06, 1.34, 0], [s * 0.2, 1.1, 0], 0.032, G1, G0); }
      add(playerPanguAxeGroup, k, darkClothMat, true); add(playerPanguAxeGroup, g, metal({ emissive: 0x8a4c08, ei: 0.35 }), true); add(playerPanguAxeGroup, b, pAxeBladeMat, true); const c = B(); for (const s of [-1, 1]) { c.orb(s * 0.27, 1.56, 0, 0.055, 0.055, 0.07, 0xffe48a); } add(playerPanguAxeGroup, c, new THREE.MeshBasicMaterial({ color: 0xffc860, vertexColors: true })); }

    // 萬火劍＋背後灼炎法陣
    const playerWanHuoSwordGroup = grp(armR.elbow, 0.02, -0.34, 0.06); playerWanHuoSwordGroup.rotation.set(PI * 0.48, 0, 0); playerWanHuoSwordGroup.visible = false;
    { const b = B(), g = B(), v = B(), G0 = 0xe09a2c, G1 = 0xffdc80; _plBlade(b, _plSteps(48, (q) => [0.2 + q * 1.9, (0.075 + Math.sin(q * 34) * 0.018 + Math.exp(-Math.pow((q - 0.08) * 14, 2)) * 0.04) * (q > 0.8 ? (1 - q) / 0.2 : 1), Math.sin(q * 17) * 0.014]), 0.022, 0xffd080, 0x5a1c0c); g.loft([[0, -0.3, 0, 0.005, 0.005, G1], [0, -0.24, 0, 0.034, 0.03, G1], [0, -0.19, 0, 0.022, 0.02, G0], [0, 0.0, 0, 0.022, 0.02, 0x7a2414], [0, 0.09, 0, 0.022, 0.02, G0], [0, 0.16, 0, 0.055, 0.036, G1], [0, 0.25, 0, 0.03, 0.026, G0]], { seg: 10 });
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) g.tuft([s * 0.035, 0.15, 0], [s * (0.26 - i * 0.045), 0.12 + i * 0.11, 0], 0.024 - i * 0.002, G1, i % 2 ? 0xff8a30 : G0, i ? 0.02 : -0.02); v.orb(0, 0.16, s * 0.036, 0.026, 0.034, 0.014, W); } add(playerWanHuoSwordGroup, b, _sculptMat({ metal: 0.3, rough: 0.3, ns: 8, bump: 0.004, vary: 0.3, crack: 1.5, cs: 6, cw: 0.2, hot: 0xfff0a0, warm: 0xff5a10, env: 0.4, rim: 0.9, rimC: 0xff8a30, emissive: 0xc02c04, ei: 0.55 }), true); add(playerWanHuoSwordGroup, g, metal({ emissive: 0xa05008, ei: 0.4 }), true); add(playerWanHuoSwordGroup, v, new THREE.MeshBasicMaterial({ color: 0xfff0a0 })); flameOn(playerWanHuoSwordGroup, 'fire', 1.2, 2.1, 0.17, { p: 7, bias: 0.25 }); }
    const playerWanHuoBackArray = grp(spine, 0, 0.44, -0.44); playerWanHuoBackArray.visible = false;
    const whArrOuter = add(playerWanHuoBackArray, _gFace(), glow(0xff7a28, 0.8, _texSeal(false))); whArrOuter.scale.set(2.1, 2.1, 1); const whArrSpin = grp(playerWanHuoBackArray); { const m = add(whArrSpin, _gFace(), glow(0xffd258, 0.6, _texSeal(true))); m.scale.set(1.25, 1.25, 1); const nb = B(); for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2 + PI * 0.5, x = Math.cos(a) * 0.92, y = Math.sin(a) * 0.92; nb.orb(x, y, 0.02, 0.07, 0.07, 0.07, 0xfff0a8); const f = _fxAdd({ g: whArrSpin }, 'flame', _gBall(), 'fire', { p: 5, s: 2, spd: 2, tip: 0.3, bias: 0.3, a: 0.05, b: 0.3 }); f.position.set(x, y, 0.02); f.scale.setScalar(0.17); f.o(1); } add(whArrSpin, nb, new THREE.MeshBasicMaterial({ color: 0xffe080 })); }
    playerWanHuoBackArray.userData = { spinGrp: whArrSpin, outerRing: whArrOuter };

    // 冰劍・太一寒霜＋四座寒霜法陣
    const playerIceSpecialSwordGroup = grp(armR.elbow, 0, -0.34, 0.08); playerIceSpecialSwordGroup.rotation.x = PI * 0.45; playerIceSpecialSwordGroup.visible = false;
    { const b = B(), g = B(), v = B(); _plBlade(b, _plSteps(16, (q) => [0.2 + q * 2.05, (0.07 + (q < 0.12 ? 0.03 : 0) + Math.exp(-Math.pow((q - 0.7) * 7, 2)) * 0.022) * (q > 0.78 ? (1 - q) / 0.22 : 1)]), 0.03, 0xf4feff, 0x4aa8e0); for (const s of [-1, 1]) { [[0.05, 0.16, 0.36, 0.3, 0.04], [0.05, 0.2, 0.22, 0.52, 0.032], [0.05, 0.14, 0.24, 0.0, 0.03]].forEach(([x, y, X, Y, r]) => b.loft([[s * x, y, 0, r, r * 0.6, 0x5ab8e8], [s * (x + (X - x) * 0.4), y + (Y - y) * 0.4, 0, r * 1.1, r * 0.7, 0xa0e4ff], [s * X, Y, 0, 0.003, 0.003, 0xf4feff]], { seg: 5, sub: 1 })); v.orb(0, 0.17, s * 0.036, 0.032, 0.042, 0.016, W); for (let i = 0; i < 6; i++) b.loft([[s * 0.05, 0.6 + i * 0.2, 0, 0.012, 0.012, 0x8adcff], [s * (0.115 + (i % 2) * 0.02), 0.7 + i * 0.2, 0, 0.002, 0.002, 0xf4feff]], { seg: 4, sub: 1 }); }
      g.loft([[0, -0.3, 0, 0.004, 0.004, 0xf4feff], [0, -0.23, 0, 0.036, 0.036, 0x8adcff], [0, -0.17, 0, 0.02, 0.02, 0xc8dcf0], [0, 0.0, 0, 0.022, 0.021, 0x3a5a88], [0, 0.09, 0, 0.022, 0.02, 0xc8dcf0], [0, 0.17, 0, 0.055, 0.036, 0xe8f6ff], [0, 0.25, 0, 0.03, 0.026, 0xc8dcf0]], { seg: 6, sub: 1 }); add(playerIceSpecialSwordGroup, b, _sculptMat({ metal: 0.1, rough: 0.08, env: 0.9, rim: 1.1, rimC: 0xd0faff, emissive: 0x2a9cd8, ei: 0.55, ns: 6, vary: 0.2 }), true); add(playerIceSpecialSwordGroup, g, metal({ emissive: 0x2a78a8, ei: 0.35, rimC: 0xc0f0ff }), true); add(playerIceSpecialSwordGroup, v, new THREE.MeshBasicMaterial({ color: 0xffffff })); flameOn(playerIceSpecialSwordGroup, 'ice', 1.25, 2.2, 0.15, { bias: 0.08 }); }
    const playerFourIceArraysGroup = grp(root); playerFourIceArraysGroup.visible = false; const fourIceArrays = [], iceArrA = glow(0x8ef7ff, 0.95, _texSeal(false)), iceArrB = glow(0xd8fcff, 0.7, _texSeal(true)), iceCoreMat = _sculptMat({ rough: 0.1, env: 0.8, rim: 1, rimC: W, emissive: 0x4ac8ff, ei: 0.7 }), iceCr = B().loft([[0, -0.16, 0, 0.004, 0.004, 0xf4feff], [0, 0.03, 0, 0.062, 0.062, 0x8adcff], [0, 0.18, 0, 0.004, 0.004, 0xf4feff]], { seg: 6, sub: 1 }).build();
    [{ x: -1.45, y: 2.05, z: -0.35 }, { x: 1.45, y: 2.05, z: -0.35 }, { x: -1.15, y: 1.05, z: 0.38 }, { x: 1.15, y: 1.05, z: 0.38 }].forEach((p, k) => { const ag = grp(playerFourIceArraysGroup, p.x, p.y, p.z), a = add(ag, _gFace(), iceArrA), b = add(ag, _gFace(), iceArrB); a.scale.set(1.2, 1.2, 1); b.scale.set(0.68, 0.68, 1); b.position.z = 0.03; add(ag, iceCr, iceCoreMat); fourIceArrays.push({ grp: ag, basePos: p, phase: k * 1.57 }); });
    playerFourIceArraysGroup.userData = { arrays: fourIceArrays };

    // 金鵬神翼：雙關節，三層羽片（每節合併成一個網格）
    const playerRocWingsGroup = grp(root, 0, 1.38, -0.22); playerRocWingsGroup.visible = false;
    const wingMat = _sculptMat({ metal: 0.35, rough: 0.34, ns: 14, grain: [1, 1, 1], bump: 0.002, vary: 0.25, env: 0.5, rim: 0.8, rimC: 0xffe090, emissive: 0xa05c08, ei: 0.45 });
    const feather = (b, x, y, z, rz, len, w, c0, c1, side) => { const c = Math.cos(rz), s = Math.sin(rz); b.surf(4, 8, (u, v) => { const q = (u - 0.5) * 2, ww = w * 0.5 * Math.pow(Math.sin(Math.min(1, v * 0.9 + 0.1) * PI), 0.55) * (v > 0.985 ? 0.05 : 1), px = q * ww + side * Math.sin(v * 1.6) * len * 0.06, py = v * len, pz = (1 - q * q) * w * 0.12 - v * v * len * 0.08; return [x + px * c - py * s, y + px * s + py * c, z + pz, v > 0.7 ? c1 : (Math.abs(q) < 0.2 ? 0xfff0b8 : c0)]; }); };
    const buildPlayerWing = (side) => {
      const wg = grp(playerRocWingsGroup, side * 0.15, 0, 0), b = B(); b.loft([[0, 0, 0, 0.05, 0.05, 0xe8a830], [side * 0.45, 0.36, -0.04, 0.05, 0.045, 0xffd060], [side * 0.94, 0.66, -0.08, 0.04, 0.036, 0xffe090]], { seg: 8 });
      for (let f = 0; f < 8; f++) { const t = f / 7; feather(b, side * (0.1 + t * 0.86), 0.04 + t * 0.6, -0.07 - t * 0.03, -side * (2.62 - t * 0.62), 0.72 + t * 0.56, 0.21, 0xe09c28, 0xff7a20, side); } for (let f = 0; f < 9; f++) { const t = f / 8; feather(b, side * (0.08 + t * 0.88), 0.06 + t * 0.62, -0.035 - t * 0.03, -side * (2.55 - t * 0.6), 0.42 + t * 0.26, 0.16, 0xffc848, 0xffe8a0, side); } for (let f = 0; f < 10; f++) { const t = f / 9; feather(b, side * (0.05 + t * 0.9), 0.07 + t * 0.62, -0.005 - t * 0.04, -side * (2.45 - t * 0.6), 0.22 + t * 0.12, 0.12, 0xffe090, 0xfff4c8, side); } add(wg, b, wingMat, true);
      const tipGrp = grp(wg, side * 0.94, 0.66, -0.08), c = B(); c.loft([[0, 0, 0, 0.04, 0.036, 0xffe090], [side * 0.6, 0.1, -0.03, 0.03, 0.026, 0xffd060], [side * 1.25, 0.1, -0.08, 0.006, 0.006, 0xffb040]], { seg: 8 });
      for (let p = 0; p < 10; p++) { const t = p / 9; feather(c, side * (0.04 + t * 1.16), 0.03 + Math.sin(t * PI * 0.6) * 0.1, -0.03 - t * 0.05, -side * (2.3 - t * 0.92), 1.1 + t * 0.55, 0.2, t > 0.6 ? 0xf08a28 : 0xe8a430, 0xff5a18, side); } for (let p = 0; p < 9; p++) { const t = p / 8; feather(c, side * (0.03 + t * 1.05), 0.05 + Math.sin(t * PI * 0.6) * 0.1, 0.0 - t * 0.05, -side * (2.2 - t * 0.85), 0.55 + t * 0.2, 0.15, 0xffc848, 0xffe8a0, side); } add(tipGrp, c, wingMat, true);
      return { root: wg, tip: tipGrp };
    };
    const wL = buildPlayerWing(-1), wR = buildPlayerWing(1); playerRocWingsGroup.userData = { wingL: wL.root, wingR: wR.root, tipL: wL.tip, tipR: wR.tip, foldBlend: 1.0 };

    // ════════ 裝甲（armorTiers[i]：品階 ≥ i 才顯示；pauldrons：依品階只顯示一種）════════
    const armorPlateMat = metal({ emissive: 0x262f3b, ei: 0.28 }), armorTrimMat = metal({ emissive: 0x664212, ei: 0.4, env: 0.7 }), armorGemMat = new THREE.MeshBasicMaterial({ color: 0xffe066 }), armorHaloMat = glow(0xffd252, 0.5, _texSeal(false));
    const eqArmorChest = grp(spine); eqArmorChest.visible = false; const armorTiers = {}, tierAt = (n, parent) => { const g = grp(parent); (armorTiers[n] = armorTiers[n] || []).push(g); return g; };
    { const p = B(), t = B(), g = B(), plate = (a0, a1, y0, y1, k, c0, c1, n = 14) => p.surf(n, 8, (u, v) => { const a = a0 + (a1 - a0) * u, y = y0 + (y1 - y0) * v - Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.03 * (1 - v), pec = Math.exp(-Math.pow((Math.abs(a) - 0.5) * 2.6, 2)) * Math.exp(-Math.pow((y - 0.32) * 13, 2)) * 0.07; return [...onTorso(a, y, k + pec), v < 0.12 || v > 0.9 ? c1 : c0]; });
      plate(-1.35, 1.35, 0.17, 0.42, 1.13, 0xd8d8d8, W); plate(PI - 1.35, PI + 1.35, 0.15, 0.43, 1.13, 0xd0d0d0, W); for (let r = 0; r < 3; r++) for (let i = 0; i < 20; i++) { const a = (i + (r % 2) * 0.5) / 20 * PI * 2, q = onTorso(a, 0.055 + r * 0.045, 1.1); p.orb(q[0], q[1], q[2], 0.024, 0.031, 0.02, r % 2 ? 0xc0c0c0 : 0xe8e8e8, 6); }
      for (const s of [-1, 1]) { t.loft(_plSteps(8, (v) => { const a = s * (0.1 + v * 1.2), q = onTorso(a, 0.172 - v * v * 0.02, 1.2); return [...q, 0.009, 0.009, W]; }), { seg: 6, sub: 1 }); t.loft([[s * 0.06, 0.34, 0.165, 0.006, 0.006, W], [s * 0.13, 0.42, 0.125, 0.012, 0.008, W], [s * 0.14, 0.455, 0.0, 0.012, 0.008, W], [s * 0.12, 0.42, -0.12, 0.012, 0.008, W]], { seg: 6 }); } t.ring(0, 0.3, 0.166, [1, 0, 0], [0, 1, -0.08], 0.05, 0.009, W, { n: 24, seg: 6 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; t.orb(Math.cos(a) * 0.062, 0.3 + Math.sin(a) * 0.062, 0.162, 0.008, 0.008, 0.008, W, 6); } g.orb(0, 0.3, 0.166, 0.036, 0.036, 0.016, W, 12);
      add(eqArmorChest, p, armorPlateMat, true); add(eqArmorChest, t, armorTrimMat); add(eqArmorChest, g, armorGemMat); }
    // 肩甲：1 圓甲、2 三疊甲、3 翼肩、4 獸首、5 烈焰巨肩
    const pauldrons = {}; for (let k = 1; k <= 5; k++) { const G = pauldrons[k] = grp(eqArmorChest), p = B(), t = B(), g = B(); G.visible = false;
      for (const s of [-1, 1]) { const x = s * 0.232, sz = 0.088 + k * 0.011, n = k === 1 ? 1 : 3; for (let i = n - 1; i >= 0; i--) { const X = x + s * i * 0.022, Y = 0.405 - i * 0.05; _plShell(p, X, Y, 0, sz * (1.08 - i * 0.07), sz * 0.72, sz * (1.08 - i * 0.05), s, 0.42 + i * 0.12, 0xd0d0d0, W, { jag: k >= 3 ? 0.07 : 0, teeth: 7 }); _plShell(t, X, Y, 0, sz * (1.13 - i * 0.07), sz * 0.76, sz * (1.13 - i * 0.05), s, 0.42 + i * 0.12, 0xd0d0d0, W, { h: 0.55, v0: 0.82, jag: k >= 3 ? 0.07 : 0, teeth: 7 }); }
        g.orb(x + s * 0.045, 0.45, sz * 0.8, 0.014, 0.014, 0.01, W, 8);
        if (k === 3) for (let i = 0; i < 3; i++) t.tuft([x + s * 0.03, 0.46, -0.03 + i * 0.03], [x + s * (0.16 + i * 0.03), 0.6 - i * 0.05, -0.08 + i * 0.03], 0.02, W, 0xe0e0e0, -0.02);
        if (k >= 4) { t.orb(x + s * 0.06, 0.455, 0.055, 0.042, 0.036, 0.05, 0xe0e0e0, 12); t.orb(x + s * 0.066, 0.44, 0.105, 0.024, 0.02, 0.03, W, 10); for (const e of [-1, 1]) { g.orb(x + s * 0.06 + e * 0.02, 0.472, 0.094, 0.007, 0.006, 0.006, W, 6); t.tuft([x + s * 0.06 + e * 0.022, 0.48, 0.05], [x + s * (0.1) + e * 0.05, 0.57, -0.03], 0.013, W, W, -0.015); } }
        if (k >= 4) for (let i = 0; i < k; i++) t.tuft([x + s * 0.05, 0.45, -0.02 - i * 0.012], [x + s * (0.13 + i * 0.045 * (k - 3)), 0.7 - i * 0.075 + (k - 4) * 0.08, -0.1 - i * 0.02], 0.022, i % 2 ? 0xe0e0e0 : W, W, -0.03); }
      add(G, p, armorPlateMat, true); add(G, t, armorTrimMat, true); add(G, g, armorGemMat); }
    // 品階 2+：腰側戰裙甲片（掛在骨盆）
    const eqArmorHips = tierAt(2, hips); { const p = B(), t = B(); for (const c of [PI * 0.36, PI * 0.64, PI * 1.36, PI * 1.64]) for (let i = 0; i < 4; i++) { const f = (u, v, k) => { const a = c + (u - 0.5) * 0.62, r = (0.212 + (i + v) * 0.018) * k; return [Math.sin(a) * r, -0.005 - (i + v * 1.15) * 0.072 - (v ? Math.sin(u * PI) * 0.012 : 0), Math.cos(a) * r * 0.84]; }; p.surf(6, 2, (u, v) => [...f(u, v, 1), v > 0.6 ? W : 0xc8c8c8]); t.surf(6, 1, (u, v) => [...f(u, 0.9 + v * 0.12, 1.02), W]); } add(eqArmorHips, p, armorPlateMat, true); add(eqArmorHips, t, armorTrimMat); }
    // 品階 3+：額冠與披風；4+：龍角金冠、胸前翼飾；5+：背後飛劍
    const crown3 = tierAt(3, headGroup); { const t = B(), g = B(); t.ring(0, 0.27, -0.002, [1, 0, 0], [0, 0.12, 1.1], 0.142, 0.01, W, { n: 32, seg: 6 }); for (let i = -2; i <= 2; i++) t.tuft([Math.sin(i * 0.24) * 0.14, 0.275, Math.cos(i * 0.24) * 0.155], [Math.sin(i * 0.28) * 0.15, 0.35 - Math.abs(i) * 0.024, Math.cos(i * 0.28) * 0.16], 0.012, W, W); g.orb(0, 0.293, 0.164, 0.013, 0.019, 0.009, W, 8); add(crown3, t, armorTrimMat); add(crown3, g, armorGemMat); }
    const crown4 = tierAt(4, headGroup); { const t = B(); for (const s of [-1, 1]) { t.loft([[s * 0.1, 0.29, 0.05, 0.014, 0.014, W], [s * 0.155, 0.34, 0.03, 0.013, 0.013, W], [s * 0.18, 0.42, -0.03, 0.009, 0.009, 0xe0e0e0], [s * 0.165, 0.5, -0.06, 0.002, 0.002, W]], { seg: 7 }); t.tuft([s * 0.158, 0.35, 0.028], [s * 0.225, 0.41, 0.02], 0.009, W, W); } add(crown4, t, armorTrimMat, true); }
    const capePivot = tierAt(3, spine); capePivot.position.set(0, 0.43, -0.13); const capeMat = cloth({ sway: 0.075, rim: 0.25, rimC: W, emissive: W, ei: 0 });
    add(capePivot, B().surf(26, 18, (u, v) => { const x = (u - 0.5) * (0.4 + v * 0.46), f = Math.sin(u * PI * 9); return [x, -v * 1.12 - (v > 0.97 ? Math.abs(Math.sin(u * PI * 5)) * 0.05 : 0), -0.045 - v * 0.2 + f * 0.022 * v + Math.pow((u - 0.5) * 2, 2) * 0.1, v > 0.93 || u < 0.04 || u > 0.96 ? W : f < -0.3 ? 0x50505a : 0x8c8c98]; }), capeMat, true);
    const chest4 = tierAt(4, eqArmorChest); { const t = B(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.tuft([s * 0.055, 0.3 + i * 0.006, 0.166], [s * (0.15 - i * 0.012), 0.37 - i * 0.045, 0.135 + i * 0.008], 0.012, W, 0xe0e0e0, -0.01); add(chest4, t, armorTrimMat); }
    const eqArmorBlades = tierAt(5, spine); eqArmorBlades.position.set(0, 0.42, -0.34); { const b = B(), t = B(); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.42, c = Math.cos(a), s = Math.sin(a), pt = (x, y, z, q) => [x * c + y * s, -x * s + y * c, z, q]; for (const f of [-1, 1]) for (const e of [-1, 1]) b.surf(1, 8, (u, v) => pt(e * u * 0.034 * (v > 0.75 ? (1 - v) * 4 : 1), 0.46 + v * 0.52, f * 0.01 * (1 - u) * (v > 0.95 ? 0 : 1), u ? W : 0xb0b0b0)); for (const e of [-1, 1]) t.tuft(pt(0, 0.46, 0).slice(0, 3), pt(e * 0.07, 0.49, 0).slice(0, 3), 0.014, W, W); t.tuft(pt(0, 0.46, 0).slice(0, 3), pt(0, 0.33, 0).slice(0, 3), 0.013, 0xc0c0c0, W); } add(eqArmorBlades, b, armorPlateMat, true); add(eqArmorBlades, t, armorTrimMat); }
    const eqArmorBracerL = grp(armL.elbow), eqArmorBracerR = grp(armR.elbow);
    [eqArmorBracerL, eqArmorBracerR].forEach((bg, i) => { const s = i ? 1 : -1, p = B(), t = B(), g = B(); bg.visible = false; p.loft([[0, -0.075, 0, 0.062, 0.064, W], [0, -0.13, 0, 0.056, 0.058, 0xc8c8c8], [0, -0.245, 0, 0.046, 0.047, W]], { seg: 14 }); for (const [y, r] of [[-0.075, 0.064], [-0.245, 0.048]]) t.ring(0, y, 0, [1, 0, 0], [0, 0, 1], r, 0.008, W, { n: 18, seg: 6 }); for (let k = 0; k < 3; k++) t.tuft([s * 0.05, -0.2 + k * 0.045, 0], [s * 0.1, -0.12 + k * 0.05, -0.02], 0.013, W, W); g.orb(s * 0.05, -0.16, 0.03, 0.012, 0.018, 0.012, W, 8); add(bg, p, armorPlateMat, true); add(bg, t, armorTrimMat); add(bg, g, armorGemMat); });
    const eqArmorHaloGroup = grp(spine, 0, 0.52, -0.3); eqArmorHaloGroup.visible = false; const backHaloOuter = add(eqArmorHaloGroup, _gFace(), armorHaloMat), backHaloInner = add(eqArmorHaloGroup, _gFace(), armorHaloMat); backHaloOuter.scale.set(1.25, 1.25, 1); backHaloInner.scale.set(0.72, 0.72, 1); backHaloInner.position.z = 0.02;
    const backSilkMat = glow(0xffe066, 0.42); for (const s of [-1, 1]) add(eqArmorHaloGroup, B().surf(2, 22, (u, v) => { const a = v * 3.6; return [s * (0.16 + Math.sin(a) * 0.32 + (u - 0.5) * 0.02), 0.12 - v * 1.0 + Math.cos(a) * 0.12, 0.05 - Math.sin(v * PI) * 0.22 + (u - 0.5) * 0.09, W]; }), backSilkMat);

    // ════════ 飾品 ════════
    const accMainMat = _sculptMat({ rough: 0.2, env: 0.6, rim: 0.8, rimC: W, ns: 30, vary: 0.25, emissive: 0x26b88e, ei: 0.6 }), accAccentMat = metal({ emissive: 0xffffff, ei: 0.12 }), accAuraMat = glow(0x7ef5ff, 0.7, _texSeal(false));
    const eqAccWaist = grp(hips, 0.2, 0.02, 0.08); eqAccWaist.visible = false; { const j = B(), t = B(), q = B(); j.ring(0, -0.12, 0, [1, 0, 0], [0, 1, 0], 0.034, 0.013, W, { n: 24, seg: 8 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; j.orb(Math.cos(a) * 0.048, -0.12 + Math.sin(a) * 0.048, 0, 0.012, 0.012, 0.009, W, 6); } t.loft([[0, 0, 0, 0.003, 0.003, W], [0, -0.07, 0, 0.003, 0.003, W]], { seg: 5 }); t.orb(0, -0.062, 0, 0.01, 0.01, 0.01, W, 8); t.orb(0, -0.185, 0, 0.012, 0.014, 0.012, W, 8); for (let i = 0; i < 7; i++) { const a = i * 0.9; q.loft([[Math.cos(a) * 0.005, -0.195, Math.sin(a) * 0.005, 0.005, 0.005, 0xc83a2c], [Math.cos(a) * 0.014, -0.27, Math.sin(a) * 0.014, 0.005, 0.005, 0xc83a2c], [Math.cos(a) * 0.018, -0.35, Math.sin(a) * 0.018, 0.002, 0.002, 0x8c2018]], { seg: 4 }); } add(eqAccWaist, j, accMainMat); add(eqAccWaist, t, accAccentMat); add(eqAccWaist, q, sashMat); }
    const scorchedCracks = grp(eqAccWaist, 0, -0.12, 0); scorchedCracks.visible = false; { const b = B(); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; b.loft([[Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0.014, 0.003, 0.003, W], [Math.cos(a + 0.2) * 0.036, Math.sin(a + 0.2) * 0.036, 0.016, 0.003, 0.003, W], [Math.cos(a - 0.1) * 0.05, Math.sin(a - 0.1) * 0.05, 0.01, 0.002, 0.002, W]], { seg: 4 }); } add(scorchedCracks, b, new THREE.MeshBasicMaterial({ color: 0xffb030 })); }
    const eqAccOrbit = grp(spine, -0.46, 0.62, -0.18); eqAccOrbit.visible = false; const accOrbCore = grp(eqAccOrbit), accShapes = { orb: grp(accOrbCore), lantern: grp(accOrbCore), amulet: grp(accOrbCore) };
    { const j = B(), t = B(); j.orb(0, 0, 0, 0.055, 0.055, 0.055, W, 16); for (let i = 0; i < 3; i++) { const a = i * PI / 3; t.ring(0, 0, 0, [Math.cos(a), 0, Math.sin(a)], [0, 1, 0], 0.06, 0.004, W, { n: 24, seg: 5 }); } for (const s of [-1, 1]) t.tuft([0, s * 0.055, 0], [0, s * 0.1, 0], 0.012, W, W); add(accShapes.orb, j, accMainMat); add(accShapes.orb, t, accAccentMat); }
    { const j = B(), t = B(); j.loft([[0, -0.07, 0, 0.03, 0.03, W], [0, 0, 0, 0.062, 0.062, W], [0, 0.07, 0, 0.034, 0.034, W]], { seg: 12, lobes: 6, amp: 0.05 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; t.loft([[Math.cos(a) * 0.032, -0.075, Math.sin(a) * 0.032, 0.005, 0.005, 0x9a7a60], [Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07, 0.005, 0.005, 0x9a7a60], [Math.cos(a) * 0.036, 0.075, Math.sin(a) * 0.036, 0.005, 0.005, 0x9a7a60]], { seg: 5 }); } _plShell(t, 0, 0.06, 0, 0.075, 0.05, 0.075, 1, 0, W, W); t.tuft([0, 0.1, 0], [0, 0.16, 0], 0.008, W, W); add(accShapes.lantern, j, accMainMat); add(accShapes.lantern, t, accAccentMat); const f = _fxAdd({ g: accShapes.lantern }, 'flame', _gBall(), 'blood', { p: 4, s: 2, spd: 2, tip: 0.5, bias: 0.2, a: 0.05, b: 0.4 }); f.scale.setScalar(0.12); f.o(0.8); }
    { const j = B(), t = B(); j.loft([[0, -0.1, 0, 0.004, 0.004, W], [0, -0.02, 0, 0.045, 0.018, W], [0, 0.05, 0, 0.036, 0.016, W], [0, 0.075, 0, 0.004, 0.004, W]], { seg: 6, sub: 1 }); t.ring(0, 0, 0, [1, 0, 0], [0, 1, 0], 0.075, 0.007, W, { n: 28, seg: 6 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) t.tuft([s * 0.07, 0.01 * i, 0], [s * (0.17 - i * 0.02), 0.08 - i * 0.045, 0], 0.013, W, W, -0.01); add(accShapes.amulet, j, accMainMat); add(accShapes.amulet, t, accAccentMat); }
    const accOrbRing = grp(eqAccOrbit); { const m = add(accOrbRing, _gFace(), accAuraMat); m.scale.set(0.34, 0.34, 1); } accOrbRing.rotation.x = PI * 0.38; const accOrbCracks = grp(eqAccOrbit); { const b = B(); b.ring(0, 0, 0, [1, 0, 0], [0, 1, 0], 0.115, 0.004, W, { n: 28, seg: 5 }); b.orb(0.115, 0, 0, 0.012, 0.012, 0.012, W, 6); b.orb(-0.115, 0, 0, 0.012, 0.012, 0.012, W, 6); add(accOrbCracks, b, accAccentMat); } accOrbCracks.rotation.y = PI * 0.45;

    // ════════ 戰靴：1+ 護脛、3+ 踝翼、4+ 腳踏焰輪 ════════
    const bootArmorMat = metal({ emissive: 0x263242, ei: 0.3 }), bootTrimMat = metal({ emissive: 0x704810, ei: 0.4 }), bootHaloMat = glow(0x62d4ff, 0.7, _texSeal(true));
    const eqBootL = grp(legL.kneePivot), eqBootR = grp(legR.kneePivot), bootHaloMeshes = [], bootWings = [], bootWheels = [];
    [eqBootL, eqBootR].forEach((bg, i) => { const s = i ? 1 : -1, p = B(), t = B(); bg.visible = false; for (let k = 0; k < 3; k++) p.surf(12, 3, (u, v) => { const a = (u - 0.5) * 4.2, y = -0.09 - (k + v * 1.1) * 0.088, r = 0.083 - (k + v) * 0.0085; return [Math.sin(a) * r, y - Math.cos(a) * 0.01, Math.cos(a) * r * 1.08, v > 0.8 ? W : 0xc4c4c4]; }); p.loft([[0, -0.425, -0.045, 0.048, 0.05, 0xd0d0d0], [0, -0.415, 0.03, 0.06, 0.058, W], [0, -0.43, 0.1, 0.06, 0.042, 0xd8d8d8], [0, -0.44, 0.16, 0.047, 0.031, W], [0, -0.41, 0.215, 0.014, 0.014, W]], { seg: 12 });
      _plShell(t, 0, -0.035, 0.05, 0.055, 0.06, 0.042, 1, 0, 0xd0d0d0, W, { jag: 0.08, teeth: 5 }); t.loft([[0, -0.1, 0.09, 0.006, 0.006, W], [0, -0.22, 0.082, 0.008, 0.008, W], [0, -0.35, 0.062, 0.005, 0.005, W]], { seg: 6 }); t.loft([[0, -0.41, 0.2, 0.016, 0.014, W], [0, -0.38, 0.235, 0.012, 0.011, W], [0, -0.35, 0.225, 0.004, 0.004, W]], { seg: 6 }); t.ring(0, -0.355, 0.004, [1, 0, 0], [0, 0, 1.1], 0.06, 0.008, W, { n: 18, seg: 6 }); add(bg, p, bootArmorMat, true); add(bg, t, bootTrimMat);
      const w = grp(bg), wb = B(); for (const e of [-1, 1]) for (let k = 0; k < 4; k++) wb.tuft([e * 0.055, -0.35, -0.01], [e * (0.11 + k * 0.012), -0.2 - k * 0.045, -0.12 - k * 0.018], 0.014, W, 0xe0e0e0, -0.02); add(w, wb, bootTrimMat); bootWings.push(w);
      const h = grp(bg, 0, -0.37, 0.03), hh = grp(h), m = add(hh, _gFace(), bootHaloMat); h.rotation.x = -PI / 2; m.scale.set(0.42, 0.42, 1); hh.visible = false; bootHaloMeshes.push(hh);
      const f = _fxAdd({ g: bg }, 'flame', _gCyl(), 'gold', { p: 7, s: 1.6, spd: 2.4, tip: 0.8, bias: 0.3, a: 0.05, b: 0.6 }); f.position.set(0, -0.39, 0.03); f.scale.set(0.15, 0.14, 0.17); f.o(0.9); f.visible = false; bootWheels.push(f); });

    // 雙層流光斬擊弧
    const slashGroup = grp(root, 0, 1.12, 0.15), slashM = (r0, r1, a0, a1, c) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40, 1, a0, a1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -PI / 2; slashGroup.add(m); return m; };
    const slashOuter = slashM(1.05, 2.55, -PI * 0.96, PI * 0.92, 0xffd269), slashInner = slashM(1.5, 2.18, -PI * 0.88, PI * 0.76, 0xfff5cf);

    // 御劍飛行的巨劍（劍尖朝 +z）
    const flyingSword = grp(root, 0, 0.16, 0); flyingSword.visible = false; const flyBladeMat = metal({ metal: 0.5, rough: 0.16, ns: 5, bump: 0.002, env: 0.7, rim: 0.8, rimC: W, emissive: 0xffc857, ei: 0.12 }), fBody = grp(flyingSword); fBody.rotation.x = PI / 2;
    { const t = B(), v = B(), P = _plSteps(24, (q) => [-1.05 + q * 3.55, (0.2 + Math.exp(-Math.pow((q - 0.72) * 6, 2)) * 0.07 + Math.exp(-Math.pow((q - 0.05) * 14, 2)) * 0.08) * (q > 0.78 ? Math.pow((1 - q) / 0.22, 0.8) : 1)]); add(fBody, _plBlade(B(), P, 0.045, 0xe8f0ff, 0x7c8ca8), flyBladeMat, true); t.loft([[0, -2.0, 0, 0.01, 0.01, 0xffe09a], [0, -1.88, 0, 0.09, 0.07, 0xf0c058], [0, -1.78, 0, 0.05, 0.045, 0xd89a30], [0, -1.3, 0, 0.055, 0.05, 0x6a3428], [0, -1.12, 0, 0.13, 0.08, 0xf0c058], [0, -0.85, 0, 0.02, 0.05, 0xffe09a]], { seg: 10 }); for (const s of [-1, 1]) { t.tuft([s * 0.08, -1.1, 0], [s * 0.52, -0.92, 0], 0.075, 0xf0c058, 0xffe09a, -0.04); t.tuft([s * 0.1, -1.05, 0], [s * 0.36, -0.55, 0], 0.055, 0xf0c058, 0xffe09a, 0.05); t.tuft([s * 0.2, -1.05, 0], [s * 0.46, -1.35, 0], 0.045, 0xd89a30, 0xffe09a); } add(fBody, t, trimGoldMat, true); for (const s of [-1, 1]) { v.surf(1, 12, (u, q) => [(u - 0.5) * 0.05 * (1 - q * 0.6), -0.8 + q * 2.7, s * 0.047, W]); for (let i = 0; i < 7; i++) for (const e of [-1, 1]) v.surf(1, 1, (u, q) => [e * (0.035 + u * 0.085), -0.5 + i * 0.3 + u * 0.12 + q * 0.03, s * (0.046 - u * 0.018), W]); } }
    const fVein = grp(fBody); { const v = B(); for (const s of [-1, 1]) { v.surf(1, 12, (u, q) => [(u - 0.5) * 0.05 * (1 - q * 0.6), -0.8 + q * 2.7, s * 0.047, W]); for (let i = 0; i < 7; i++) for (const e of [-1, 1]) v.surf(1, 1, (u, q) => [e * (0.035 + u * 0.085), -0.5 + i * 0.3 + u * 0.12 + q * 0.03, s * (0.046 - u * 0.018), W]); } add(fVein, v, new THREE.MeshBasicMaterial({ color: 0xfff0a6 })); }
    const fa = grp(flyingSword, 0, -0.05, 0), fAura = grp(fa); fa.rotation.x = -PI / 2; { const m = add(fAura, _gFace(), glow(0xffd66b, 0.55, _texSeal(false))); m.scale.set(2.5, 2.5, 1); }
    const fTrail = add(flyingSword, new THREE.PlaneGeometry(0.55, 2.6), glow(0xffe49e, 0.36, _texGlow())); fTrail.rotation.x = -PI / 2; fTrail.position.set(0, -0.02, -2.55); for (const x of [-0.36, 0.36]) { const m = add(flyingSword, new THREE.PlaneGeometry(0.16, 2.3), glow(0xfff3c4, 0.4, _texGlow())); m.rotation.x = -PI / 2; m.position.set(x, -0.01, -2.2); }

    // 傳說／神話武器的【護道小金人】
    const goldenAvatarGroup = grp(root, 0.82, 2.02, -0.5); goldenAvatarGroup.visible = false; goldenAvatarGroup.scale.set(0.72, 0.72, 0.72); const gaBodyMat = metal({ env: 0.4, rim: 0.9, rimC: 0xfff0b0, emissive: 0x9a5008, ei: 0.3 }), gaGlowMat = glow(0xfff0a3, 0.7), gaHaloMat = glow(0xffd24d, 0.62, _texSeal(false)), gaFigure = grp(goldenAvatarGroup);
    const flatSpin = (p, y, r, mat) => { const o = grp(p, 0, y, 0), i = grp(o), m = add(i, _gFace(), mat); o.rotation.x = -PI / 2; m.scale.set(r, r, 1); return i; }, gaLotusOuter = flatSpin(goldenAvatarGroup, -0.36, 0.95, gaHaloMat), gaLotusInner = grp(goldenAvatarGroup, 0, -0.3, 0); gaLotusInner.rotation.x = PI / 2; { const b = B(); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const a = (i + r * 0.5) / 9 * PI * 2, q = 0.13 + r * 0.05; b.loft([[Math.cos(a) * q * 0.6, Math.sin(a) * q * 0.6, 0.03, 0.03, 0.012, 0xffc850], [Math.cos(a) * q * 1.25, Math.sin(a) * q * 1.25, 0.02, 0.045, 0.012, 0xffd870], [Math.cos(a) * q * 1.6, Math.sin(a) * q * 1.6, -0.05 + r * 0.03, 0.004, 0.004, 0xfff0b0]], { seg: 6, sub: 2 }); } add(gaLotusInner, b, gaBodyMat); }
    { const b = B(); b.loft([[0, -0.24, 0.02, 0.2, 0.15, 0xffc850], [0, -0.16, 0.01, 0.17, 0.13, 0xffd870], [0, -0.04, 0, 0.1, 0.075, 0xffc850], [0, 0.1, 0, 0.105, 0.075, 0xffd870], [0, 0.24, 0, 0.13, 0.078, 0xffd870], [0, 0.32, 0, 0.07, 0.055, 0xffc850], [0, 0.37, 0, 0.032, 0.032, 0xffe09a]], { seg: 16, lobes: 7, amp: 0.03 }); b.orb(0, 0.46, 0, 0.068, 0.085, 0.074, 0xffe8b0, 14); b.orb(0, 0.52, -0.012, 0.074, 0.05, 0.078, 0xd89a30, 12); b.orb(0, 0.585, -0.01, 0.03, 0.036, 0.03, 0xd89a30, 10); for (const s of [-1, 1]) b.tuft([s * 0.02, 0.58, 0.02], [s * 0.07, 0.68, 0], 0.014, 0xffe09a, 0xfff0b0); add(gaFigure, b, gaBodyMat); }
    const gaArm = (s) => { const g = grp(gaFigure, s * 0.14, 0.26, 0), b = B(); b.loft([[0, 0.02, 0, 0.035, 0.035, 0xffd870], [0, -0.1, 0, 0.036, 0.036, 0xffc850], [0, -0.23, 0, 0.06, 0.055, 0xffe09a]], { seg: 10 }); b.orb(0, -0.25, 0, 0.022, 0.026, 0.022, 0xffe8b0, 8); add(g, b, gaBodyMat); return g; }, gaArmL = gaArm(-1), gaArmR = gaArm(1); gaArmL.rotation.set(-0.55, 0, -0.35); gaArmR.rotation.set(-0.35, 0, 0.25); { const m = add(gaArmR, _plBlade(B(), _plSteps(8, (v) => [v * 0.62, v < 0.85 ? 0.02 : 0.02 * (1 - v) / 0.15]), 0.007, W, 0xffe090), gaGlowMat); m.position.set(0, -0.25, 0); m.rotation.x = PI * 0.42; }
    const gaBackHalo = grp(gaFigure, 0, 0.36, -0.14), gaBackHaloInner = grp(gaFigure, 0, 0.36, -0.13); { const m = add(gaBackHalo, _gFace(), gaHaloMat), n = add(gaBackHaloInner, _gFace(), gaHaloMat); m.scale.set(0.95, 0.95, 1); n.scale.set(0.55, 0.55, 1); }

    return {
      root, auraRing, auraInnerRing, hips, spine, headGroup, ponytailPivot, coatBack, coatFront, coatSideL, coatSideR, waistRibbon, capePivot, legL, legR, armL, armR, swordGroup,
      playerTridentGroup, playerPanguAxeGroup, playerWanHuoSwordGroup, playerWanHuoBackArray, playerIceSpecialSwordGroup, playerFourIceArraysGroup, playerRocWingsGroup, pAxeBladeMat, bladeMat, flyBladeMat, fVein,
      slashGroup, slashOuter, slashInner, flyingSword, fAura, fTrail, weaponSlashColor: 0xffd269, weaponSlashInnerColor: 0xfff5cf,
      eqVisuals: {
        weaponTrimMat, swordVeinMat, swordModels, bladeFlames, bladeAura, bladeAuraMat, swordTasselPivot, tasselMat, ornateGuardGroup, guardGemMat, swordOrbitRing, outerRobeMat, trimGoldMat, basePauldrons, lapels,
        armorPlateMat, armorTrimMat, armorGemMat, armorHaloMat, armorTiers, pauldrons, capeMat, eqArmorBlades, eqArmorChest, eqArmorBracerL, eqArmorBracerR, eqArmorHaloGroup, backHaloOuter, backHaloInner, backSilkMat,
        accMainMat, accAccentMat, accAuraMat, accShapes, eqAccWaist, scorchedCracks, eqAccOrbit, accOrbCore, accOrbRing, accOrbCracks, bootArmorMat, bootTrimMat, bootHaloMat, eqBootL, eqBootR, bootHaloMeshes, bootWings, bootWheels,
        goldenAvatarGroup, gaFigure, gaArmL, gaArmR, gaBackHalo, gaBackHaloInner, gaLotusOuter, gaLotusInner, gaBodyMat, gaGlowMat, gaHaloMat
      },
      walkPhase: 0
    };
  }

  // --------------------------------------------------------------------------
  // 1b. 玩家身上裝備實體外觀即時更新（武器・裝甲・飾品・戰靴，純視覺呈現！）
  // --------------------------------------------------------------------------
  // 每個品階都要有齊全欄位（缺 metal／emissiveInt 會讓裝備變黑）；robe 袍色、cape 披風色
  const _pal = (tier, metal, trim, emissive, emissiveInt, aura, bladeColor, robeTint, cape) => ({ tier, metal, trim, emissive, emissiveInt, aura, bladeColor, robeTint, cape });
  const EQUIP_RARITY_PALETTES = {
    common: _pal(1, 0x9aa2ae, 0xb08a5c, 0x1a1e26, 0.2, 0xd8dce6, 0xd4dae4, 0x44566e, 0x5a6474),
    rare: _pal(2, 0x6fb4e8, 0xd4e8f8, 0x0e3f7a, 0.4, 0x62d8ff, 0xc8ecff, 0x1f5c9a, 0x2a78c0),
    epic: _pal(3, 0x8a5cd8, 0xe8c078, 0x3c1080, 0.5, 0xd084ff, 0xe4ccff, 0x43287e, 0x7a3ad0),
    legendary: _pal(4, 0xf0b440, 0xffe8a8, 0x7a4206, 0.5, 0xffe46b, 0xfff0c0, 0xe8dcc4, 0xc89030),
    mythic: _pal(5, 0xd82c40, 0xffcc58, 0x70081a, 0.6, 0xff5a6a, 0xffc8cc, 0x7a1426, 0xc01830),
    artifact: _pal(6, 0xc8a0ff, 0xffe28a, 0x2a5a9c, 0.6, 0x70f8ff, 0xf0f0ff, 0x2c2a78, 0x7a50e0),
    fire_special: _pal(7, 0xff8434, 0xffe07a, 0x9a2404, 0.7, 0xff6a2b, 0xffd890, 0x7c2008, 0xe84a10),
    ice_special: _pal(7, 0xa8e8ff, 0xf0fcff, 0x1a6ca0, 0.6, 0x7df9ff, 0xe0faff, 0xb8dcf0, 0x58b8e8)
  };

  function updatePlayerEquipmentVisuals(md, equipped) {
    if (!md || !md.eqVisuals || !equipped) return;
    const eq = md.eqVisuals;

    // 1. ⚔️ 武器外觀（劍身色澤、劍氣光膜、華麗護手、劍穗流蘇、傳說翻江鎮雲劍／海皇傳奇三叉戟／特級冰劍專屬外觀）
    const wp = equipped.weapon;
    const isTrident = Boolean(wp && (wp.isTrident || wp.id === 'relic_water_trident' || (wp.name && wp.name.includes('三叉戟'))));
    const isPanguAxe = Boolean(wp && (wp.isPanguAxe || wp.id === 'relic_pangu_axe' || (wp.name && wp.name.includes('開天斧'))));
    const isWanHuoSword = Boolean(wp && (wp.isWanHuoSword || wp.id === 'relic_wan_huo_sword' || (wp.name && wp.name.includes('萬火劍'))));
    const isIceSpecialSword = Boolean(wp && (wp.isIceSpecialSword || wp.id === 'relic_ice_special_sword' || wp.rarity === 'ice_special'));
    if (md.playerTridentGroup) {
      md.playerTridentGroup.visible = isTrident;
    }
    if (md.playerPanguAxeGroup) {
      md.playerPanguAxeGroup.visible = isPanguAxe;
    }
    if (md.playerWanHuoSwordGroup) {
      md.playerWanHuoSwordGroup.visible = isWanHuoSword;
    }
    if (md.playerWanHuoBackArray) {
      md.playerWanHuoBackArray.visible = isWanHuoSword;
    }
    if (md.playerIceSpecialSwordGroup) {
      md.playerIceSpecialSwordGroup.visible = isIceSpecialSword;
    }
    if (md.playerFourIceArraysGroup) {
      md.playerFourIceArraysGroup.visible = isIceSpecialSword;
    }
    const arm = equipped.armor;
    const isRocWingsArmor = Boolean(arm && (arm.isRocWingsArmor || arm.id === 'relic_roc_wings_armor' || (arm.name && arm.name.includes('金鵬神翼'))));
    if (md.playerRocWingsGroup) {
      md.playerRocWingsGroup.visible = isRocWingsArmor;
    }
    // 劍身造型：名稱帶「刀／刃」的凡品用彎刀，其餘依品階
    const wTier = wp ? (EQUIP_RARITY_PALETTES[wp.rarity] || EQUIP_RARITY_PALETTES.common).tier : 1, wShape = wp && wTier === 1 && /刀|刃/.test(wp.name || '') ? 'dao' : Math.min(6, wTier);
    for (const k in eq.swordModels) eq.swordModels[k].visible = k === String(wShape);
    for (const k in eq.bladeFlames) eq.bladeFlames[k].visible = Boolean(wp) && k === String(wTier);
    md.swordGroup.visible = !isTrident && !isPanguAxe && !isWanHuoSword && !isIceSpecialSword;
    if (!wp) {
      md.swordGroup.scale.set(1, 1, 1);
      md.bladeMat.color.setHex(0xeff7ff);
      md.bladeMat.emissive.setHex(0xe8b84e);
      md.bladeMat.emissiveIntensity = 0.38;
      eq.weaponTrimMat.color.setHex(0xe8bf66);
      eq.weaponTrimMat.emissive.setHex(0x5c3c0e);
      eq.swordVeinMat.color.setHex(0xffdf80);
      eq.bladeAura.visible = false;
      eq.swordTasselPivot.visible = false;
      eq.ornateGuardGroup.visible = false;
      eq.swordOrbitRing.visible = false;
      md.weaponSlashColor = 0xffd269;
      md.weaponSlashInnerColor = 0xfff5cf;
      if (md.flyBladeMat) {
        md.flyBladeMat.emissive.setHex(0xffc857);
      }
      if (eq.goldenAvatarGroup) eq.goldenAvatarGroup.visible = false;
    } else {
      const isFanjiang = wp.id === 'fanjiang_legendary_sword' || (wp.name && wp.name.includes('翻江'));
      const pal = EQUIP_RARITY_PALETTES[wp.rarity] || EQUIP_RARITY_PALETTES.common;
      md.swordGroup.scale.set(1 + (pal.tier - 1) * 0.03, 1 + (pal.tier - 1) * 0.03, 1 + (pal.tier - 1) * 0.03);

      if (isTrident) {
        md.weaponSlashColor = 0x4ef5ff;
        md.weaponSlashInnerColor = 0xffeb99;
      } else if (isWanHuoSword) {
        md.weaponSlashColor = 0xff5a18;
        md.weaponSlashInnerColor = 0xfff0a8;
      }
      if (isFanjiang) {
        md.bladeMat.color.setHex(0xd4fff7);
        md.bladeMat.emissive.setHex(0x28d6b8);
        md.bladeMat.emissiveIntensity = 0.5;
        eq.weaponTrimMat.color.setHex(0xffd252);
        eq.weaponTrimMat.emissive.setHex(0x9a5c0e);
        eq.swordVeinMat.color.setHex(0x7efce8);
        eq.bladeAuraMat.color.setHex(0x52ffdf);
        eq.bladeAuraMat.opacity = 0.34;
        eq.bladeAura.visible = true;
        eq.tasselMat.color.setHex(0x6effea);
        eq.swordTasselPivot.visible = true;
        eq.guardGemMat.color.setHex(0x7effea);
        eq.ornateGuardGroup.visible = true;
        eq.swordOrbitRing.material.color.setHex(0xffd85a);
        eq.swordOrbitRing.visible = true;
        md.weaponSlashColor = 0x52ffdf;
        md.weaponSlashInnerColor = 0xfff4b8;
        if (md.flyBladeMat) md.flyBladeMat.emissive.setHex(0x3ce8cc);
      } else {
        md.bladeMat.color.setHex(pal.bladeColor);
        md.bladeMat.emissive.setHex(pal.emissive);
        md.bladeMat.emissiveIntensity = 0.25 + pal.tier * 0.07;
        eq.weaponTrimMat.color.setHex(pal.trim);
        eq.weaponTrimMat.emissive.setHex(pal.emissive);
        eq.swordVeinMat.color.setHex(pal.aura);
        eq.bladeAuraMat.color.setHex(pal.aura);
        eq.bladeAuraMat.opacity = 0.16 + pal.tier * 0.04;
        eq.bladeAura.visible = pal.tier >= 2;
        eq.tasselMat.color.setHex(pal.aura);
        eq.swordTasselPivot.visible = true;
        eq.guardGemMat.color.setHex(pal.aura);
        eq.ornateGuardGroup.visible = pal.tier >= 3;
        eq.swordOrbitRing.material.color.setHex(pal.aura);
        eq.swordOrbitRing.visible = pal.tier >= 4;
        md.weaponSlashColor = pal.aura;
        md.weaponSlashInnerColor = pal.tier >= 4 ? 0xfff8dc : 0xffffff;
        if (md.flyBladeMat) md.flyBladeMat.emissive.setHex(pal.aura);
      }

      // 傳說級（tier 4）與神話級（tier 5）武器：背後浮現【護道小金人（純特效）】！
      if (eq.goldenAvatarGroup) {
        const showAvatar = wp.rarity === 'legendary' || wp.rarity === 'mythic';
        eq.goldenAvatarGroup.visible = showAvatar;
        if (showAvatar) {
          const isMythic = wp.rarity === 'mythic';
          eq.gaBodyMat.color.setHex(isMythic ? 0xffd054 : 0xffdc62);
          eq.gaBodyMat.emissive.setHex(isMythic ? 0xd43818 : 0xd98212);
          eq.gaGlowMat.color.setHex(isMythic ? 0xffe49e : 0xfff2b0);
          eq.gaHaloMat.color.setHex(isMythic ? 0xff5a52 : 0xffd24d);
        }
      }
    }

    // 2. 🛡️ 裝甲外觀（胸甲護心鏡、雙肩層疊戰甲、雙臂精鋼護腕、史詩以上背光仙環與披帛）
    const ar = equipped.armor;
    if (!ar) {
      eq.eqArmorChest.visible = false;
      eq.eqArmorBracerL.visible = false;
      eq.eqArmorBracerR.visible = false;
      eq.eqArmorHaloGroup.visible = false;
      eq.outerRobeMat.color.setHex(0x2c4a78);
      eq.basePauldrons.visible = eq.lapels.visible = true;
      for (const k in eq.armorTiers) eq.armorTiers[k].forEach((g) => { g.visible = false; });
    } else {
      const pal = EQUIP_RARITY_PALETTES[ar.rarity] || EQUIP_RARITY_PALETTES.common;
      eq.eqArmorChest.visible = true;
      eq.eqArmorBracerL.visible = true;
      eq.eqArmorBracerR.visible = true;
      eq.basePauldrons.visible = eq.lapels.visible = false; // 胸甲蓋住領襟
      for (const k in eq.armorTiers) eq.armorTiers[k].forEach((g) => { g.visible = pal.tier >= Number(k); });
      for (const k in eq.pauldrons) eq.pauldrons[k].visible = Number(k) === Math.min(5, pal.tier);
      if (isRocWingsArmor) { md.capePivot.visible = false; eq.eqArmorBlades.visible = false; } // 背後讓給金翼
      eq.capeMat.color.setHex(pal.cape);
      eq.armorPlateMat.color.setHex(pal.metal);
      eq.armorPlateMat.emissive.setHex(pal.emissive);
      eq.armorPlateMat.emissiveIntensity = pal.emissiveInt * 0.65;
      eq.armorTrimMat.color.setHex(pal.trim);
      eq.armorTrimMat.emissive.setHex(pal.emissive);
      eq.armorGemMat.color.setHex(pal.aura);
      eq.outerRobeMat.color.setHex(pal.robeTint);

      eq.eqArmorHaloGroup.visible = pal.tier >= 3 && !isRocWingsArmor;
      eq.armorHaloMat.color.setHex(pal.aura);
      eq.armorHaloMat.opacity = pal.tier >= 5 ? 0.6 : pal.tier >= 4 ? 0.48 : 0.34;
      eq.backHaloInner.visible = pal.tier >= 4;
      eq.backSilkMat.color.setHex(pal.aura);
      eq.backSilkMat.opacity = pal.tier >= 4 ? 0.44 : 0.28;
    }

    // 3. 📿 飾品外觀（腰懸玉佩＋左肩後方盤旋靈寶；「焦黑玉佩」專屬黑焦暗金裂紋特效！）
    const ac = equipped.accessory;
    if (!ac) {
      eq.eqAccWaist.visible = false;
      eq.eqAccOrbit.visible = false;
    } else {
      const isScorchedJade = ac.id === 'relic_scorched_jade' || (ac.name && ac.name.includes('焦黑玉佩'));
      const pal = EQUIP_RARITY_PALETTES[ac.rarity] || EQUIP_RARITY_PALETTES.common;
      eq.eqAccWaist.visible = true;
      const accShape = ac.isBloodLantern || /燈/.test(ac.name || '') ? 'lantern' : ac.isReviveAmulet || /墜|符|佩|珮|珠串|飾/.test(ac.name || '') ? 'amulet' : 'orb';
      for (const k in eq.accShapes) eq.accShapes[k].visible = k === accShape;
      eq.eqAccOrbit.visible = true;
      if (isScorchedJade) {
        eq.accMainMat.color.setHex(0x211b18);
        eq.accMainMat.emissive.setHex(0xb86f12);
        eq.accMainMat.emissiveIntensity = 0.58;
        eq.accAccentMat.color.setHex(0xffd25a);
        eq.accAuraMat.color.setHex(0xffc94d);
        eq.scorchedCracks.visible = true;
      } else {
        eq.accMainMat.color.setHex(pal.metal);
        eq.accMainMat.emissive.setHex(pal.emissive);
        eq.accMainMat.emissiveIntensity = 0.45 + pal.tier * 0.14;
        eq.accAccentMat.color.setHex(pal.trim);
        eq.accAuraMat.color.setHex(pal.aura);
        eq.scorchedCracks.visible = false;
      }
    }

    // 4. 🥾 戰靴外觀（精鑄護脛、護膝、翹頭祥雲仙靴＋稀有以上踏雲靈環）
    const bt = equipped.boots;
    if (!bt) {
      eq.eqBootL.visible = false;
      eq.eqBootR.visible = false;
    } else {
      const pal = EQUIP_RARITY_PALETTES[bt.rarity] || EQUIP_RARITY_PALETTES.common;
      eq.eqBootL.visible = true;
      eq.eqBootR.visible = true;
      eq.bootArmorMat.color.setHex(pal.metal);
      eq.bootArmorMat.emissive.setHex(pal.emissive);
      eq.bootArmorMat.emissiveIntensity = pal.emissiveInt * 0.55;
      eq.bootTrimMat.color.setHex(pal.trim);
      eq.bootTrimMat.emissive.setHex(pal.emissive);
      eq.bootHaloMat.color.setHex(pal.aura);
      eq.bootHaloMeshes.forEach((h) => {
        h.visible = pal.tier >= 2;
      });
      eq.bootWings.forEach((g) => { g.visible = pal.tier >= 3; });
      eq.bootWheels.forEach((g) => { g.visible = pal.tier >= 4; });
    }

    // 腳下靈氣微陣顏色呼應身上最高品階裝備
    let maxTier = 0;
    let topRarity = null;
    ['weapon', 'armor', 'accessory', 'boots'].forEach((k) => {
      if (equipped[k]) {
        const p = EQUIP_RARITY_PALETTES[equipped[k].rarity];
        if (p && p.tier > maxTier) {
          maxTier = p.tier;
          topRarity = p;
        }
      }
    });
    if (md.auraRing && md.auraInnerRing) {
      const ringCol = topRarity ? topRarity.aura : 0xf2c663;
      md.auraRing.material.color.setHex(ringCol);
      md.auraInnerRing.material.color.setHex(ringCol);
      md.auraRing.material.opacity = topRarity ? 0.22 + maxTier * 0.045 : 0.22;
    }
  }

  // 玩家流暢關節動畫融合器
  function animatePlayer(md, stateInfo, dt, elapsed) {
    const {
      moving = false,
      speedRatio = 1,
      attackTimer = 0,
      comboStep = 0,
      dashTimer = 0,
      castingTimer = 0,
      swordFlight = false,
      flipTimer = 0,
      execPose = null,
      waterAnim = null
    } = stateInfo || {};
    const blend = 14;
    if (!Number.isFinite(md.walkPhase)) md.walkPhase = 0;

    if (moving && !swordFlight) {
      md.walkPhase += dt * (9.5 + (Number.isFinite(speedRatio) ? speedRatio : 1) * 3.5);
    }

    const s = Math.sin(md.walkPhase);
    const c = Math.cos(md.walkPhase);

    // 飛劍顯示與懸浮呼吸
    md.flyingSword.visible = Boolean(swordFlight || flipTimer > 0);
    if (md.flyingSword.visible) {
      const hover = Math.sin(elapsed * 5.2) * 0.06;
      md.flyingSword.position.y = 0.16 + hover;
      md.fAura.rotation.z += dt * 3.2;
      md.fTrail.material.opacity = moving ? 0.48 + Math.sin(elapsed * 18) * 0.1 : 0.22;
      md.fTrail.scale.y = moving ? 1.25 : 0.7;
    }

    // 預設目標姿勢（待機呼吸 vs 疾步奔跑）
    let hipsY = 0.94 + (moving ? Math.abs(s) * 0.065 : Math.sin(elapsed * 2.5) * 0.02);
    let hipsRotX = 0;
    let spineX = moving ? 0.16 : 0.03;
    let spineY = moving ? -s * 0.13 : Math.sin(elapsed * 1.4) * 0.035;
    let spineZ = 0;

    let lHipX = moving ? s * 0.68 : -0.04;
    let lKneeX = moving ? Math.max(0, -c) * 0.88 + 0.06 : 0.06;
    let rHipX = moving ? -s * 0.68 : 0.04;
    let rKneeX = moving ? Math.max(0, c) * 0.88 + 0.06 : 0.06;

    let lShX = moving ? -s * 0.56 : 0.1;
    let lShZ = -0.12;
    let lElX = moving ? -0.58 - Math.max(0, s) * 0.32 : -0.28;

    let rShX = moving ? 0.24 + s * 0.28 : 0.16;
    let rShY = 0;
    let rShZ = 0.14;
    let rElX = moving ? -0.48 : -0.34;
    let swordX = Math.PI * 0.48;

    let directHipsRotX = false;
    let customFlowLift = null;

    if (waterAnim && waterAnim.phase) {
      const wp = Math.max(0, Math.min(1, waterAnim.p || 0));
      const ph = waterAnim.phase;
      if (ph === 'dive_leap') {
        // 躍身入水：先屈膝蓄勁，再流暢前拱頭朝下斜扎入水！
        if (wp < 0.32) {
          const cp = wp / 0.32;
          hipsY = 0.94 - cp * 0.24;
          hipsRotX = cp * 0.22;
          spineX = 0.28 * cp;
          lHipX = -0.58 * cp;
          lKneeX = 0.95 * cp;
          rHipX = -0.58 * cp;
          rKneeX = 0.95 * cp;
          lShX = 0.65 * cp;
          rShX = 0.65 * cp;
          lShZ = -0.22;
          rShZ = 0.22;
          customFlowLift = 0.28;
        } else {
          const dp = (wp - 0.32) / 0.68;
          const de = dp * dp * (3 - 2 * dp);
          hipsY = 1.05;
          hipsRotX = 0.22 + de * 1.48; // 優雅前傾流線入水！
          directHipsRotX = true;
          spineX = 0.14;
          lHipX = 0.12;
          lKneeX = 0.08;
          rHipX = 0.12;
          rKneeX = 0.08;
          lShX = -2.65;
          lShZ = 0.08;
          lElX = -0.1;
          rShX = -2.65;
          rShY = 0;
          rShZ = -0.08;
          rElX = -0.1;
          swordX = Math.PI * 0.16;
          customFlowLift = 0.95;
        }
      } else if (ph === 'dive_sink') {
        // 潛流下沉：浮力托身、胸前掐避水訣、雙腿輕輕踩水下潛、衣袂與高馬尾向上翻飛！
        const kick = Math.sin(elapsed * 7.8);
        hipsY = 0.96 + Math.sin(elapsed * 4.2) * 0.05;
        hipsRotX = 0.28 + Math.sin(elapsed * 3.8) * 0.06;
        directHipsRotX = true;
        spineX = 0.06;
        spineY = Math.sin(elapsed * 3.2) * 0.12;
        lHipX = kick * 0.28 - 0.08;
        lKneeX = 0.25 + Math.max(0, -kick) * 0.32;
        rHipX = -kick * 0.28 - 0.08;
        rKneeX = 0.25 + Math.max(0, kick) * 0.32;
        lShX = -0.92;
        lShZ = 0.22;
        lElX = -1.18;
        rShX = -0.35;
        rShY = 0.18;
        rShZ = 0.52 + Math.sin(elapsed * 5.0) * 0.08;
        rElX = -0.45;
        swordX = Math.PI * 0.42;
        customFlowLift = 1.25;
      } else if (ph === 'dive_land') {
        // 輕落海底：展開雙臂減速，足尖觸底微蹲緩衝後穩立！
        const crouch = Math.sin(wp * Math.PI) * 0.26;
        hipsY = 0.94 - crouch;
        hipsRotX = (1 - wp) * 0.22;
        directHipsRotX = true;
        spineX = 0.14 * (1 - wp) + 0.04;
        lHipX = -0.32 * Math.sin(wp * Math.PI);
        lKneeX = 0.55 * Math.sin(wp * Math.PI) + 0.08;
        rHipX = 0.24 * Math.sin(wp * Math.PI);
        rKneeX = 0.45 * Math.sin(wp * Math.PI) + 0.08;
        lShX = -0.28;
        lShZ = -0.95 * (1 - wp * 0.72);
        lElX = -0.25;
        rShX = -0.18;
        rShZ = 0.92 * (1 - wp * 0.72);
        rElX = -0.3;
        customFlowLift = 0.85 * (1 - wp) + 0.14;
      } else if (ph === 'surface_rise') {
        // 御流上浮：抬頭望向波光水面、雙手節奏划水托升、雙腿有力踩水直衝而上！
        const stroke = Math.sin(elapsed * 10.5);
        const kick = Math.sin(elapsed * 13.5);
        hipsY = 0.98 + Math.sin(elapsed * 6.5) * 0.04;
        hipsRotX = -0.24 - Math.sin(elapsed * 4.0) * 0.05;
        directHipsRotX = true;
        spineX = -0.18;
        spineY = stroke * 0.14;
        lHipX = kick * 0.42 + 0.1;
        lKneeX = 0.34 + Math.max(0, -kick) * 0.42;
        rHipX = -kick * 0.42 + 0.1;
        rKneeX = 0.34 + Math.max(0, kick) * 0.42;
        lShX = -1.65 + stroke * 0.95;
        lShZ = -0.52 - Math.max(0, stroke) * 0.38;
        lElX = -0.42;
        rShX = -1.65 - stroke * 0.95;
        rShY = 0.12;
        rShZ = 0.52 + Math.max(0, -stroke) * 0.38;
        rElX = -0.42;
        swordX = Math.PI * 0.36;
        customFlowLift = 0.05;
      } else if (ph === 'surface_breach') {
        // 破水騰空翻躍：衝出海面瞬間凌空 360° 仙俠前空翻再展臂御風！
        hipsY = 1.08 + Math.sin(wp * Math.PI) * 0.25;
        if (wp < 0.72) {
          const fp = wp / 0.72;
          hipsRotX = -fp * Math.PI * 2;
          lHipX = -0.78;
          lKneeX = 1.28;
          rHipX = -0.78;
          rKneeX = 1.28;
          lShX = -1.25;
          lShZ = -0.35;
          rShX = -1.25;
          rShZ = 0.35;
        } else {
          const op = (wp - 0.72) / 0.28;
          hipsRotX = 0;
          spineX = 0.14 * op;
          lHipX = -0.28 * (1 - op);
          lKneeX = 0.42;
          rHipX = 0.25;
          rKneeX = 0.22;
          lShX = -0.55;
          lShZ = -0.82;
          rShX = 0.22;
          rShZ = 0.78;
        }
        directHipsRotX = true;
        customFlowLift = 0.95;
      } else if (ph === 'surface_land') {
        // 點水輕落／穩落仙門：俐落武俠屈膝點地收勢！
        const crouch = Math.sin((1 - wp) * Math.PI * 0.85) * 0.28;
        hipsY = 0.94 - crouch;
        hipsRotX = 0;
        spineX = 0.24 * (1 - wp) + 0.04;
        spineY = -0.25 * (1 - wp);
        lHipX = 0.35 * (1 - wp);
        lKneeX = 0.62 * (1 - wp) + 0.08;
        rHipX = -0.32 * (1 - wp);
        rKneeX = 0.52 * (1 - wp) + 0.08;
        lShX = -0.55 * (1 - wp);
        lShZ = -0.58 * (1 - wp) - 0.12;
        rShX = 0.38 * (1 - wp) + 0.14;
        rShZ = 0.42 * (1 - wp) + 0.14;
        customFlowLift = 0.55 * (1 - wp) + 0.08;
      }
    } else if (execPose === 'slash') {
      // 處決刀疤劉的居合疾閃斬姿勢
      hipsY = 0.84;
      spineX = 0.36;
      spineY = 0.85;
      lHipX = 0.55;
      lKneeX = 0.75;
      rHipX = -0.62;
      rKneeX = 0.35;
      rShX = -0.45;
      rShY = 1.25;
      rShZ = 0.65;
      rElX = -0.15;
      lShX = 0.45;
      lShZ = -0.55;
    } else if (flipTimer > 0) {
      // 翻身召喚飛劍（流暢 360° 空中後空翻踏劍！）
      const fp = 1 - Math.max(0, flipTimer / 0.46);
      hipsY = 1.15 + Math.sin(fp * Math.PI) * 1.1;
      hipsRotX = -fp * Math.PI * 2;
      lHipX = -0.75;
      lKneeX = 1.35;
      rHipX = -0.75;
      rKneeX = 1.35;
      lShX = -1.2;
      rShX = -1.2;
    } else if (swordFlight) {
      // 御劍騰空仙俠身姿（穩踏飛劍、左手胸前結劍指、衣袂迎風獵獵！）
      const hover = Math.sin(elapsed * 5.2) * 0.06;
      hipsY = 1.1 + hover;
      spineX = moving ? 0.18 : 0.04;
      spineY = -0.28;
      lHipX = -0.18;
      lKneeX = 0.22;
      rHipX = 0.18;
      rKneeX = 0.14;
      lShX = -0.95;
      lShZ = 0.25;
      lElX = -1.1;
      rShX = 0.25;
      rShY = 0.15;
      rShZ = 0.32;
      rElX = -0.35;
    } else if (dashTimer > 0) {
      hipsY = 0.84;
      spineX = 0.45;
      lHipX = 0.62;
      lKneeX = 0.72;
      rHipX = -0.52;
      rKneeX = 0.42;
      lShX = 0.8;
      rShX = 0.9;
      rShZ = 0.38;
    } else if (castingTimer > 0) {
      spineX = 0.15;
      spineY = -0.36;
      rShX = -1.42;
      rShY = 0.2;
      rElX = -0.15;
      lShX = -1.05;
      lElX = -0.38;
      swordX = Math.PI * 0.52;
    } else if (attackTimer > 0) {
      const p = 1 - Math.max(0, attackTimer / 0.28);
      const ease = 1 - Math.pow(1 - p, 3);
      if (comboStep === 1) {
        spineX = 0.2;
        spineY = -0.76 + ease * 1.52;
        rShX = -1.22;
        rShY = -0.92 + ease * 2.05;
        rShZ = 0.48;
        rElX = -0.22;
        lShX = 0.32;
        lShZ = -0.38;
      } else if (comboStep === 2) {
        spineX = 0.12;
        spineY = 0.7 - ease * 1.44;
        rShX = -0.42 - ease * 1.22;
        rShY = 0.82 - ease * 1.8;
        rShZ = 0.2;
        rElX = -0.32;
        lShX = -0.5;
      } else {
        hipsY = 0.94 + Math.sin(p * Math.PI) * 0.2;
        spineX = -0.18 + ease * 0.58;
        spineY = -0.34 + ease * 0.68;
        rShX = -2.5 + ease * 3.1;
        rShY = 0.1;
        rShZ = 0.14;
        rElX = -0.16;
        lShX = -1.15 + ease * 1.45;
      }
    }

    md.hips.position.y = damp(md.hips.position.y, hipsY, flipTimer > 0 || directHipsRotX ? 28 : 16, dt);
    md.hips.rotation.x = flipTimer > 0 || directHipsRotX ? hipsRotX : damp(md.hips.rotation.x, 0, 18, dt);
    dampRot(md.spine, spineX, spineY, spineZ, blend, dt);
    dampRot(md.legL.hipPivot, lHipX, 0, 0, blend, dt);
    dampRot(md.legL.kneePivot, lKneeX, 0, 0, blend, dt);
    dampRot(md.legR.hipPivot, rHipX, 0, 0, blend, dt);
    dampRot(md.legR.kneePivot, rKneeX, 0, 0, blend, dt);

    dampRot(md.armL.shoulder, lShX, 0, lShZ, blend, dt);
    dampRot(md.armL.elbow, lElX, 0, 0, blend, dt);
    dampRot(md.armR.shoulder, rShX, rShY, rShZ, 22, dt);
    dampRot(md.armR.elbow, rElX, 0, 0, 22, dt);
    md.swordGroup.rotation.x = damp(md.swordGroup.rotation.x, swordX, 18, dt);

    // 立體四片袍擺與高馬尾飄動跟隨
    const wind = Math.sin(elapsed * 3.8) * 0.06;
    const flowLift = customFlowLift !== null ? customFlowLift : swordFlight ? (moving ? 0.78 : 0.34 + wind) : dashTimer > 0 ? 0.72 : moving ? 0.38 + Math.abs(s) * 0.12 : 0.06 + wind;
    md.coatBack.rotation.x = damp(md.coatBack.rotation.x, flowLift, 10, dt);
    md.coatFront.rotation.x = damp(md.coatFront.rotation.x, swordFlight ? -0.06 : moving ? -0.14 - Math.abs(s) * 0.18 : -0.02, 12, dt);
    md.coatSideL.rotation.z = damp(md.coatSideL.rotation.z, moving || swordFlight ? -0.16 - Math.abs(s) * 0.06 : -0.03, 10, dt);
    md.coatSideR.rotation.z = damp(md.coatSideR.rotation.z, moving || swordFlight ? 0.16 + Math.abs(s) * 0.06 : 0.03, 10, dt);

    md.ponytailPivot.rotation.x = damp(md.ponytailPivot.rotation.x, flowLift * 1.05, 11, dt);
    md.ponytailPivot.rotation.z = damp(md.ponytailPivot.rotation.z, -spineY * 0.32 + wind, 10, dt);
    md.waistRibbon.rotation.x = damp(md.waistRibbon.rotation.x, flowLift * 1.15, 9, dt);
    if (md.capePivot.visible) { md.capePivot.rotation.x = damp(md.capePivot.rotation.x, 0.05 + flowLift * 0.85, 7, dt); md.capePivot.rotation.z = damp(md.capePivot.rotation.z, -wind * 0.5, 7, dt); }
    md.waistRibbon.rotation.z = damp(md.waistRibbon.rotation.z, -0.15 - wind, 9, dt);

    // 腳下靈陣＋身上實體裝備的細膩呼吸、流光旋轉與飄動動畫！
    if (md.auraRing) md.auraRing.rotation.z += dt * (moving || swordFlight ? 1.45 : 0.55);
    if (md.auraInnerRing) md.auraInnerRing.rotation.z -= dt * (moving || swordFlight ? 2.1 : 0.85);
    if (md.eqVisuals) {
      const eq = md.eqVisuals;
      if (eq.swordTasselPivot.visible) {
        eq.swordTasselPivot.rotation.x = Math.sin(elapsed * 5.2) * 0.14 + (moving ? 0.32 : 0);
        eq.swordTasselPivot.rotation.z = Math.cos(elapsed * 4.1) * 0.12;
      }
      if (eq.swordOrbitRing.visible) {
        eq.swordOrbitRing.rotation.y += dt * 3.4;
        eq.swordOrbitRing.rotation.x = Math.sin(elapsed * 2.8) * 0.45;
      }
      if (eq.bladeAura.visible) {
        eq.bladeAura.scale.x = 1 + Math.sin(elapsed * 9.0) * 0.1;
      }
      if (eq.eqArmorHaloGroup.visible) {
        eq.backHaloOuter.rotation.z += dt * 0.85;
        eq.backHaloInner.rotation.z -= dt * 1.4;
        eq.eqArmorHaloGroup.position.y = 0.52 + Math.sin(elapsed * 2.6) * 0.03;
      }
      if (eq.eqAccWaist.visible) {
        eq.eqAccWaist.rotation.x = damp(eq.eqAccWaist.rotation.x, flowLift * 0.55, 10, dt);
        eq.eqAccWaist.rotation.z = Math.sin(elapsed * 3.2) * 0.08;
      }
      if (eq.eqAccOrbit.visible) {
        eq.eqAccOrbit.position.x = -0.45 + Math.cos(elapsed * 1.9) * 0.06;
        eq.eqAccOrbit.position.y = 0.62 + Math.sin(elapsed * 2.8) * 0.08;
        eq.accOrbCore.rotation.y += dt * 2.0;
        eq.accOrbRing.rotation.z += dt * 2.6;
        eq.accOrbCracks.rotation.x -= dt * 1.8;
      }
      if (eq.eqBootL.visible) {
        const spinSpd = dashTimer > 0 ? 7.5 : moving ? 4.2 : 1.5;
        eq.bootHaloMeshes.forEach((h, i) => {
          if (h.visible) h.rotation.z += dt * (i === 0 ? spinSpd : -spinSpd);
        });
      }
      if (eq.goldenAvatarGroup && eq.goldenAvatarGroup.visible) {
        const hoverY = Math.sin(elapsed * 3.1) * 0.11;
        const swayX = Math.cos(elapsed * 1.9) * 0.08;
        eq.goldenAvatarGroup.position.set(0.82 + swayX, 2.02 + hoverY + (swordFlight ? 0.18 : 0), -0.5); // 懸在肩側，不擋背後視角
        eq.gaBackHalo.rotation.z += dt * 1.65;
        eq.gaBackHaloInner.rotation.z -= dt * 2.4;
        eq.gaLotusOuter.rotation.z += dt * 1.1;
        eq.gaLotusInner.rotation.z -= dt * 1.8;
        eq.gaFigure.rotation.x = damp(eq.gaFigure.rotation.x, moving ? 0.14 : 0.0, 8, dt);
        if (attackTimer > 0) {
          const ap = 1 - Math.max(0, attackTimer / 0.28);
          eq.gaArmR.rotation.x = -1.6 + ap * 2.2;
          eq.gaArmR.rotation.y = comboStep === 1 ? -0.9 + ap * 1.8 : 0.8 - ap * 1.6;
        } else {
          eq.gaArmR.rotation.x = damp(eq.gaArmR.rotation.x, -0.35 + Math.sin(elapsed * 2.5) * 0.08, 10, dt);
          eq.gaArmR.rotation.y = damp(eq.gaArmR.rotation.y, 0, 10, dt);
        }
      }
    }

    if (md.slashOuter.material.opacity > 0.01) {
      md.slashOuter.material.opacity = Math.max(0, md.slashOuter.material.opacity - dt * 4.2);
      md.slashInner.material.opacity = Math.max(0, md.slashInner.material.opacity - dt * 4.8);
      if (comboStep === 1) {
        md.slashGroup.rotation.y += dt * 6.4;
      } else if (comboStep === 2) {
        md.slashGroup.rotation.y -= dt * 6.4;
      } else {
        md.slashGroup.rotation.x += dt * 4.8;
      }
    }
  }

  // --------------------------------------------------------------------------
  // 2. 幫派小弟精雕 3D 模型（多關節流寇、布頭巾飄帶、鬼頭彎刀）
  // --------------------------------------------------------------------------
  function createGangThugMesh() {
    const root = new THREE.Group();
    const tunicMat = new THREE.MeshStandardMaterial({ color: 0x52221e, roughness: 0.82 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2b2019, roughness: 0.88 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x23201e, roughness: 0.9 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a682, roughness: 0.78 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xb82525, roughness: 0.7, side: THREE.DoubleSide });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xb6c0ca, metalness: 0.78, roughness: 0.3 });

    const hips = new THREE.Group();
    hips.position.y = 0.9;
    root.add(hips);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.22, 10), leatherMat);
    hips.add(belt);

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.15, -0.06, 0);
      hip.add(makeLimbSegment(0.11, 0.088, 0.42, pantsMat));
      const knee = new THREE.Group();
      knee.position.y = -0.42;
      knee.add(makeLimbSegment(0.082, 0.068, 0.42, leatherMat));
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.24), leatherMat);
      foot.position.set(0, -0.42, 0.05);
      knee.add(foot);
      hip.add(knee);
      hips.add(hip);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    const spine = new THREE.Group();
    spine.position.y = 0.1;
    hips.add(spine);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.58, 10), tunicMat);
    torso.position.y = 0.29;
    torso.scale.set(1.06, 1, 0.78);
    torso.castShadow = true;
    spine.add(torso);

    // 斜挎皮甲帶
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.64, 0.48), leatherMat);
    strap.position.set(0, 0.3, 0);
    strap.rotation.z = 0.58;
    spine.add(strap);

    // 頭部與紅布頭巾
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), skinMat);
    head.position.y = 0.76;
    head.castShadow = true;
    spine.add(head);

    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.024, 0.02), new THREE.MeshBasicMaterial({ color: 0x1a1210 }));
      eye.position.set(s * 0.075, 0.77, 0.205);
      eye.rotation.z = -s * 0.22;
      spine.add(eye);
    });

    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.035, 8, 18), bandMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.85;
    spine.add(headband);

    const bandTail = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.38), bandMat);
    bandTail.position.set(0.08, 0.7, -0.24);
    bandTail.rotation.x = 0.35;
    spine.add(bandTail);

    // 肌肉雙臂與鬼頭砍刀
    const armL = new THREE.Group();
    armL.position.set(-0.37, 0.5, 0);
    armL.add(makeLimbSegment(0.092, 0.076, 0.32, skinMat));
    const elbowL = new THREE.Group();
    elbowL.position.y = -0.32;
    elbowL.add(makeLimbSegment(0.076, 0.064, 0.3, leatherMat));
    armL.add(elbowL);
    spine.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.37, 0.5, 0);
    armR.add(makeLimbSegment(0.092, 0.076, 0.32, skinMat));
    const elbowR = new THREE.Group();
    elbowR.position.y = -0.32;
    elbowR.add(makeLimbSegment(0.076, 0.064, 0.3, leatherMat));
    armR.add(elbowR);
    spine.add(armR);

    // 鬼頭彎刀
    const dao = new THREE.Group();
    dao.position.set(0, -0.32, 0.06);
    dao.rotation.x = Math.PI * 0.48;
    const daoHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.28, 6), leatherMat);
    dao.add(daoHilt);
    const daoGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), leatherMat);
    daoGuard.position.y = 0.14;
    dao.add(daoGuard);
    const daoBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.032), bladeMat);
    daoBlade.position.set(0, 0.62, 0.03);
    daoBlade.rotation.x = -0.08;
    dao.add(daoBlade);
    elbowR.add(dao);

    return {
      root,
      hips,
      spine,
      legL,
      legR,
      armL,
      elbowL,
      armR,
      elbowR,
      bandTail,
      walkPhase: Math.random() * 6,
      flashMaterials: [tunicMat, skinMat]
    };
  }

  function animateThug(md, { moving, attackAnim, hitFlash }, dt, elapsed) {
    if (moving) md.walkPhase += dt * 9.5;
    const s = Math.sin(md.walkPhase);
    const c = Math.cos(md.walkPhase);

    const hipsY = 0.9 + (moving ? Math.abs(s) * 0.07 : Math.sin(elapsed * 2.4) * 0.02);
    md.hips.position.y = damp(md.hips.position.y, hipsY, 14, dt);

    dampRot(md.legL.hip, moving ? s * 0.65 : 0, 0, 0, 12, dt);
    dampRot(md.legL.knee, moving ? Math.max(0, -c) * 0.8 : 0.06, 0, 0, 12, dt);
    dampRot(md.legR.hip, moving ? -s * 0.65 : 0, 0, 0, 12, dt);
    dampRot(md.legR.knee, moving ? Math.max(0, c) * 0.8 : 0.06, 0, 0, 12, dt);

    let spineX = moving ? 0.18 : 0.05;
    let spineY = moving ? -s * 0.12 : 0;
    let rArmX = moving ? s * 0.45 : 0.15;
    let rElX = -0.45;
    let lArmX = moving ? -s * 0.5 : 0.1;

    if (hitFlash > 0) {
      spineX = -0.28;
    } else if (attackAnim > 0) {
      const p = 1 - attackAnim / 0.42;
      if (p < 0.35) {
        // 舉刀前搖
        spineX = -0.15;
        spineY = -0.4;
        rArmX = -2.2;
        rElX = -0.35;
      } else {
        // 揮砍落刀
        spineX = 0.34;
        spineY = 0.45;
        rArmX = 0.85;
        rElX = -0.15;
      }
    }

    dampRot(md.spine, spineX, spineY, 0, 16, dt);
    if (md.armR) dampRot(md.armR, rArmX, 0, 0.18, 18, dt);
    if (md.elbowR) dampRot(md.elbowR, rElX, 0, 0, 18, dt);
    if (md.armL) dampRot(md.armL, lArmX, 0, -0.18, 14, dt);
    if (md.elbowL) dampRot(md.elbowL, -0.45, 0, 0, 14, dt);
    if (md.bandTail) {
      md.bandTail.rotation.x = damp(md.bandTail.rotation.x, moving ? 0.85 : 0.3 + Math.sin(elapsed * 4) * 0.1, 10, dt);
    }
    if (md.rippleRing) {
      md.rippleRing.rotation.z += dt * (moving ? 2.4 : 0.9);
    }
  }

  // --------------------------------------------------------------------------
  // 3. 大殿頭目：野狗幫幫主・刀疤劉（1.85 倍魁梧霸王骨架 + 4.2m 玄鐵斬馬巨劍）
  // --------------------------------------------------------------------------
  function _waveCloth(mesh, baseArr, elapsed, amp = 0.08, speed = 3.2) {
    if (!mesh || !baseArr) return;
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = baseArr[i * 3];
      const by = baseArr[i * 3 + 1];
      const bz = baseArr[i * 3 + 2];
      const t = Math.max(0, (0.76 - by) / 1.52);
      const w = Math.sin(elapsed * speed + bx * 4.5 - t * 5.0) * amp * t;
      pos.setZ(i, bz + w);
    }
    pos.needsUpdate = true;
  }

  function createBossScarLiuMesh() {
    if (window.Boss3DModels && window.Boss3DModels.createStarterBoss3D) {
      const built = window.Boss3DModels.createStarterBoss3D('scar', window.Boss3DModels.getSharedPBR());
      if (built) {
        const root = new THREE.Group();
        built.charGroup.scale.setScalar(1.42);
        root.add(built.charGroup);

        const telegraphGroup = new THREE.Group();
        telegraphGroup.position.y = 0.09;
        telegraphGroup.visible = false;
        const outerRing = new THREE.Mesh(
          new THREE.RingGeometry(0.92, 1.0, 48),
          new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        outerRing.rotation.x = -Math.PI / 2;
        const fillDisc = new THREE.Mesh(
          new THREE.CircleGeometry(1.0, 48),
          new THREE.MeshBasicMaterial({ color: 0xff4229, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
        );
        fillDisc.rotation.x = -Math.PI / 2;
        fillDisc.position.y = -0.01;
        telegraphGroup.add(outerRing, fillDisc);
        root.add(telegraphGroup);

        const spinVortex = new THREE.Mesh(
          new THREE.RingGeometry(1.8, 7.2, 40),
          new THREE.MeshBasicMaterial({ color: 0xff6229, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
        );
        spinVortex.rotation.x = -Math.PI / 2;
        spinVortex.position.y = 1.65;
        root.add(spinVortex);

        // 處決攔腰斬成兩截時的猩紅切面光環（平時隱藏）
        const splitGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0, side: THREE.DoubleSide });
        const splitGlowBot = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), splitGlowMat);
        splitGlowBot.rotation.x = -Math.PI / 2;
        splitGlowBot.position.y = 0.92;
        built.charGroup.add(splitGlowBot);
        const splitGlowTop = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), splitGlowMat);
        splitGlowTop.rotation.x = Math.PI / 2;
        splitGlowTop.position.y = 0.02;
        built.upperBody.add(splitGlowTop);

        const bladeMat = built.hitMats[3] || new THREE.MeshStandardMaterial({ color: 0xdbe4ef });
        if (!bladeMat.emissive) bladeMat.emissive = new THREE.Color(0x000000);
        return {
          root,
          customModel: built,
          bladeMat,
          telegraphGroup,
          outerRing,
          fillDisc,
          spinVortex,
          splitGlowMat,
          walkPhase: 0,
          flashMaterials: built.hitMats
        };
      }
    }
    const root = new THREE.Group();

    const ironArmorMat = new THREE.MeshStandardMaterial({ color: 0x241c1b, metalness: 0.56, roughness: 0.48 });
    const darkLeatherMat = new THREE.MeshStandardMaterial({ color: 0x382219, roughness: 0.82 });
    const capeMat = new THREE.MeshStandardMaterial({ color: 0x7e1414, roughness: 0.78, side: THREE.DoubleSide });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc9926d, roughness: 0.76 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xd49b42, metalness: 0.76, roughness: 0.32 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x171414, roughness: 0.9 });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x5c6470,
      emissive: 0xff3b14,
      emissiveIntensity: 0.1,
      metalness: 0.86,
      roughness: 0.24
    });

    const hips = new THREE.Group();
    hips.position.y = 1.55;
    root.add(hips);

    const waistGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.46, 12), ironArmorMat);
    waistGuard.castShadow = true;
    hips.add(waistGuard);

    const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.18), bronzeMat);
    beltBuckle.position.set(0, 0.04, 0.58);
    hips.add(beltBuckle);

    // 魁梧雙腿（大腿 -> 膝甲 -> 小腿戰靴）
    function makeBossLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.34, -0.14, 0);
      hip.add(makeLimbSegment(0.24, 0.19, 0.72, darkLeatherMat));
      const knee = new THREE.Group();
      knee.position.y = -0.72;
      const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), bronzeMat);
      kneePad.position.set(0, 0, 0.08);
      knee.add(kneePad);
      knee.add(makeLimbSegment(0.18, 0.16, 0.72, ironArmorMat));
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.52), ironArmorMat);
      boot.position.set(0, -0.7, 0.12);
      boot.castShadow = true;
      knee.add(boot);
      hip.add(knee);
      hips.add(hip);
      return { hip, knee };
    }
    const legL = makeBossLeg(-1);
    const legR = makeBossLeg(1);

    // 上身胸鎧與狂野披風
    const spine = new THREE.Group();
    spine.position.y = 0.22;
    hips.add(spine);

    // 處決斬成兩半時的猩紅切面光環（平時隱藏）
    const splitGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const splitGlowBot = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), splitGlowMat);
    splitGlowBot.rotation.x = -Math.PI / 2;
    splitGlowBot.position.y = 0.24;
    hips.add(splitGlowBot);

    const splitGlowTop = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), splitGlowMat);
    splitGlowTop.rotation.x = Math.PI / 2;
    splitGlowTop.position.y = 0.02;
    spine.add(splitGlowTop);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.55, 1.15, 12), ironArmorMat);
    chest.position.y = 0.58;
    chest.scale.set(1.12, 1, 0.78);
    chest.castShadow = true;
    spine.add(chest);

    const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bronzeMat);
    chestEmblem.position.set(0, 0.74, 0.56);
    chestEmblem.scale.set(1.2, 1.1, 0.45);
    spine.add(chestEmblem);

    // 尖刺玄銅巨肩甲
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), bronzeMat);
      pauldron.position.set(side * 0.94, 1.05, 0);
      pauldron.scale.set(1.15, 0.76, 1.05);
      pauldron.castShadow = true;
      spine.add(pauldron);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 6), bronzeMat);
      spike.position.set(side * 1.12, 1.32, 0);
      spike.rotation.z = -side * 0.55;
      spine.add(spike);
    });

    // 霸主殘破猩紅大披風（動態飄蕩）
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 1.08, -0.48);
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.35), capeMat);
    cape.position.y = -1.15;
    cape.castShadow = true;
    capePivot.add(cape);
    spine.add(capePivot);

    // 兇悍頭顱、猩紅刀疤、發光狠目、絡腮鬍與披肩狂髮
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.24;
    spine.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.39, 16, 16), skinMat);
    head.position.y = 0.32;
    head.scale.set(0.98, 1.06, 0.96);
    head.castShadow = true;
    headGroup.add(head);

    const mane = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    mane.position.set(0, 0.36, -0.06);
    headGroup.add(mane);

    const scar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.05), new THREE.MeshBasicMaterial({ color: 0xb81414 }));
    scar.position.set(0.14, 0.32, 0.36);
    scar.rotation.z = -0.35;
    headGroup.add(scar);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffae3d });
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
      eye.scale.set(1.2, 0.6, 0.5);
      eye.position.set(s * 0.13, 0.34, 0.36);
      headGroup.add(eye);
    });

    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.36, 8), hairMat);
    beard.position.set(0, 0.04, 0.16);
    beard.rotation.x = Math.PI;
    headGroup.add(beard);

    // 左臂（關節化）
    const armL = new THREE.Group();
    armL.position.set(-0.96, 0.98, 0);
    armL.add(makeLimbSegment(0.21, 0.17, 0.62, skinMat));
    const elbowL = new THREE.Group();
    elbowL.position.y = -0.62;
    elbowL.add(makeLimbSegment(0.17, 0.15, 0.58, ironArmorMat));
    armL.add(elbowL);
    spine.add(armL);

    // 右臂與 4.2m「玄鐵斬馬巨劍」
    const armR = new THREE.Group();
    armR.position.set(0.96, 0.98, 0);
    armR.add(makeLimbSegment(0.21, 0.17, 0.62, skinMat));
    const elbowR = new THREE.Group();
    elbowR.position.y = -0.62;
    elbowR.add(makeLimbSegment(0.17, 0.15, 0.58, ironArmorMat));
    armR.add(elbowR);
    spine.add(armR);

    const sword = new THREE.Group();
    sword.position.set(0, -0.62, 0.12);
    sword.rotation.x = Math.PI * 0.44;

    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.9, 8), bronzeMat);
    sword.add(hilt);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.28), bronzeMat);
    guard.position.y = 0.45;
    sword.add(guard);

    const bladeBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.1, 0.12), bladeMat);
    bladeBody.position.y = 2.08;
    bladeBody.castShadow = true;
    sword.add(bladeBody);

    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 4), bladeMat);
    bladeTip.position.y = 3.98;
    bladeTip.scale.set(1, 1, 0.34);
    sword.add(bladeTip);

    const runeMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
    const bladeRune = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, 0.14), runeMat);
    bladeRune.position.y = 2.05;
    sword.add(bladeRune);

    elbowR.add(sword);

    // 地面預警紅圈（3 秒蓄力平滑填滿）
    const telegraphGroup = new THREE.Group();
    telegraphGroup.visible = false;
    telegraphGroup.position.y = 0.12;

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.93, 1.0, 56),
      new THREE.MeshBasicMaterial({ color: 0xff3c28, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    outerRing.rotation.x = -Math.PI / 2;
    telegraphGroup.add(outerRing);

    const fillDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 56),
      new THREE.MeshBasicMaterial({ color: 0xff4b24, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
    );
    fillDisc.rotation.x = -Math.PI / 2;
    fillDisc.scale.set(0.01, 0.01, 1);
    telegraphGroup.add(fillDisc);
    root.add(telegraphGroup);

    // 360° 狂風烈焰劍氣環
    const spinVortex = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 6.4, 48),
      new THREE.MeshBasicMaterial({ color: 0xff6229, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    spinVortex.rotation.x = -Math.PI / 2;
    spinVortex.position.y = 1.65;
    root.add(spinVortex);

    return {
      root,
      hips,
      spine,
      headGroup,
      capePivot,
      legL,
      legR,
      armL,
      elbowL,
      armR,
      elbowR,
      sword,
      bladeMat,
      telegraphGroup,
      outerRing,
      fillDisc,
      spinVortex,
      splitGlowMat,
      walkPhase: 0,
      flashMaterials: [ironArmorMat, skinMat]
    };
  }

  // Boss 刀疤劉流暢關節動畫狀態機
  function animateBoss(md, { state, moving, chargePct, execPct }, dt, elapsed) {
    if (md.customModel) {
      const m = md.customModel;
      if (moving) md.walkPhase += dt * 7.2;
      const s = Math.sin(md.walkPhase);
      const breath = Math.sin(elapsed * 2.4) * 0.03;
      _waveCloth(m.capeMesh, m.capeBase, elapsed, moving ? 0.14 : 0.07, moving ? 5.2 : 2.8);
      if (m.ribbon1) m.ribbon1.rotation.z = -0.35 + Math.sin(elapsed * 4.5) * 0.18;
      if (m.ribbon2) m.ribbon2.rotation.z = -0.58 + Math.cos(elapsed * 4.2) * 0.18;
      if (m.jadeGroup) m.jadeGroup.rotation.z = Math.sin(elapsed * 3.1) * 0.12;
      if (m.bladeRings) m.bladeRings.forEach((rp, idx) => { rp.rotation.z = Math.sin(elapsed * 5 + idx) * 0.25; });

      let bodyY = 0, upperX = 0.06, upperY = 0, upperZ = 0, upperPosX = 0, upperPosY = 0.92, upperPosZ = 0;
      let rArmX = -0.2, rArmZ = 0, lArmX = 0, spinOp = 0;
      if (md.splitGlowMat) md.splitGlowMat.opacity = 0;
      if (state === 'split') {
        const sp = Math.min(1, execPct || 0);
        bodyY = -0.45 * sp;
        upperPosX = sp * 1.18;
        upperPosY = 0.92 - sp * 0.62;
        upperPosZ = sp * 0.24;
        upperX = 0.25 * sp;
        upperZ = -sp * 1.48;
        rArmX = 0.55; lArmX = 0.45;
        if (md.splitGlowMat) md.splitGlowMat.opacity = Math.max(0, 1 - sp * 0.42);
      } else if (state === 'kneel') {
        bodyY = -0.58; upperX = 0.42; rArmX = 0.5; lArmX = 0.4;
      } else if (state === 'charge_slam') {
        const p = chargePct || 0;
        upperX = -0.28 * p; rArmX = -2.35 * p; lArmX = -0.7 * p;
      } else if (state === 'exec_slam') {
        const p = execPct || 0;
        upperX = 0.45 * (1 - p * 0.4); rArmX = 1.15 - p * 0.45; lArmX = 0.35;
      } else if (state === 'charge_spin') {
        const p = chargePct || 0;
        upperY = -0.95 * p; rArmX = -0.5; rArmZ = -1.1 * p;
      } else if (state === 'exec_spin') {
        m.charGroup.rotation.y += dt * 15.5;
        rArmX = -0.3; rArmZ = -1.45; spinOp = 0.55;
      } else if (state === 'charge_leap') {
        const p = chargePct || 0;
        bodyY = -0.22 * p; upperX = 0.35 * p; rArmX = -1.6 * p;
      } else if (state === 'exec_leap') {
        upperX = 0.38; rArmX = -2.2 + (execPct || 0) * 3.1;
      } else {
        m.charGroup.rotation.y *= Math.exp(-dt * 10);
        bodyY = moving ? Math.abs(s) * 0.11 : breath;
        upperX = moving ? 0.14 : 0.05;
        rArmX = moving ? s * 0.45 : -0.12 + breath;
        lArmX = moving ? -s * 0.5 : 0.08 - breath;
      }
      if (state !== 'exec_spin') m.charGroup.rotation.y *= Math.exp(-dt * 12);
      m.charGroup.position.y = bodyY;
      m.upperBody.position.set(upperPosX, upperPosY, upperPosZ);
      m.upperBody.rotation.x = upperX;
      m.upperBody.rotation.y = upperY;
      m.upperBody.rotation.z = upperZ;
      m.rightArm.rotation.x = rArmX;
      m.rightArm.rotation.z = rArmZ;
      m.leftArm.rotation.x = lArmX;
      if (md.spinVortex) {
        md.spinVortex.material.opacity = spinOp;
        md.spinVortex.rotation.z += dt * 9.5;
      }
      return;
    }
    if (moving) md.walkPhase += dt * 6.8;
    const s = Math.sin(md.walkPhase);
    const c = Math.cos(md.walkPhase);

    let hipsY = 1.55 + (moving ? Math.abs(s) * 0.1 : Math.sin(elapsed * 2.2) * 0.04);
    let spineX = moving ? 0.14 : 0.06;
    let spineY = moving ? -s * 0.1 : 0;
    let lHipX = moving ? s * 0.55 : -0.06;
    let lKneeX = moving ? Math.max(0, -c) * 0.65 + 0.08 : 0.12;
    let rHipX = moving ? -s * 0.55 : 0.06;
    let rKneeX = moving ? Math.max(0, c) * 0.65 + 0.08 : 0.12;

    let lArmX = moving ? -s * 0.45 : 0.15;
    let lArmZ = -0.25;
    let lElX = -0.45;
    let rArmX = moving ? 0.25 + s * 0.25 : 0.22;
    let rArmY = 0;
    let rArmZ = 0.22;
    let rElX = -0.35;
    let swordX = Math.PI * 0.44;
    let capeX = moving ? 0.48 : 0.16 + Math.sin(elapsed * 2.8) * 0.06;

    if (state === 'charge_slam') {
      // 舉劍蓄力 3 秒：沉馬步、雙臂高舉斬馬巨劍震顫聚能！
      const tremor = Math.sin(elapsed * 44) * 0.045 * chargePct;
      hipsY = 1.38;
      spineX = -0.24 - chargePct * 0.12 + tremor;
      lHipX = -0.35;
      lKneeX = 0.52;
      rHipX = 0.25;
      rKneeX = 0.48;
      rArmX = -2.75 + tremor;
      rArmY = -0.22;
      rArmZ = 0.12;
      rElX = -0.22;
      lArmX = -2.45 + tremor;
      lArmZ = 0.35;
      lElX = -0.32;
      swordX = Math.PI * 0.18;
      capeX = 0.55;
    } else if (state === 'exec_slam') {
      // 一劍重重劈落震碎地板！
      hipsY = 1.24;
      spineX = 0.56;
      lHipX = -0.45;
      lKneeX = 0.72;
      rHipX = 0.35;
      rKneeX = 0.68;
      rArmX = 0.78;
      rElX = -0.1;
      lArmX = 0.65;
      lArmZ = 0.2;
      swordX = Math.PI * 0.58;
      capeX = 0.82;
    } else if (state === 'charge_spin') {
      // 拖劍蓄力 3 秒：伏低身軀、右臂大幅後擺將巨劍貼地拖行！
      const tremor = Math.sin(elapsed * 38) * 0.04 * chargePct;
      hipsY = 1.28;
      spineX = 0.32;
      spineY = -0.78 + tremor;
      lHipX = -0.48;
      lKneeX = 0.75;
      rHipX = 0.42;
      rKneeX = 0.68;
      rArmX = 0.95;
      rArmY = -0.85;
      rArmZ = 0.82;
      rElX = -0.18;
      lArmX = -0.65;
      lArmZ = -0.48;
      swordX = Math.PI * 0.54;
      capeX = 0.68;
    } else if (state === 'exec_spin') {
      // 360 度橫掃狂風斬！
      hipsY = 1.42;
      spineX = 0.22;
      spineY = 0.35;
      rArmX = -0.15;
      rArmY = 0;
      rArmZ = 1.48;
      rElX = -0.08;
      lArmX = -0.35;
      lArmZ = -0.85;
      swordX = Math.PI * 0.5;
      capeX = 1.05;
    } else if (state === 'charge_leap') {
      // 大跳蓄力 1.5 秒：極低深蹲壓縮重心、雙拳大劍後張積蓄爆發力！
      const tremor = Math.sin(elapsed * 48) * 0.05 * chargePct;
      hipsY = 1.05 - chargePct * 0.14;
      spineX = 0.58 + tremor;
      lHipX = -0.82;
      lKneeX = 1.35;
      rHipX = -0.68;
      rKneeX = 1.25;
      rArmX = 0.85;
      rArmZ = 0.55;
      rElX = -0.55;
      lArmX = 0.75;
      lArmZ = -0.65;
      lElX = -0.65;
      swordX = Math.PI * 0.62;
      capeX = 0.95;
    } else if (state === 'exec_leap') {
      // 騰空飛躍重壓：前半段凌空伸展舉劍，後半段流星下壓砸地！
      const diving = execPct > 0.45;
      hipsY = 1.58;
      spineX = diving ? 0.55 : -0.25;
      lHipX = diving ? -0.45 : 0.45;
      lKneeX = diving ? 0.85 : 0.65;
      rHipX = diving ? -0.35 : -0.35;
      rKneeX = diving ? 0.75 : 0.55;
      rArmX = diving ? -2.25 : -1.85;
      rArmZ = 0.25;
      rElX = -0.25;
      lArmX = diving ? -1.95 : -1.45;
      lArmZ = -0.3;
      swordX = Math.PI * 0.28;
      capeX = 1.35;
    } else if (state === 'kneel') {
      // 敗北重傷跪地：雙膝重重跪落、低頭喘息、大劍垂地
      const shiver = Math.sin(elapsed * 22) * 0.03;
      hipsY = 0.84;
      spineX = 0.52 + shiver;
      lHipX = -1.35;
      lKneeX = 2.05;
      rHipX = -1.25;
      rKneeX = 1.98;
      rArmX = 0.55;
      rArmZ = 0.28;
      rElX = -0.25;
      lArmX = 0.65;
      lArmZ = -0.22;
      lElX = -0.35;
      swordX = Math.PI * 0.62;
      capeX = 0.45;
    } else if (state === 'split') {
      // 被玩家一劍斬成兩半：上半身（spine）沿斬線滑落翻飛、下半身（hips）跪倒後仰！
      const spProg = Math.min(1, execPct);
      const ease = 1 - Math.pow(1 - spProg, 2);
      md.hips.position.y = damp(md.hips.position.y, 0.72 - ease * 0.28, 16, dt);
      md.hips.rotation.x = damp(md.hips.rotation.x, -ease * 0.65, 14, dt);
      md.spine.position.set(ease * 1.95, 0.22 - ease * 0.85, -ease * 0.85);
      md.spine.rotation.set(0.4 + ease * 1.15, ease * 0.5, -ease * 1.28);
      if (md.splitGlowMat) md.splitGlowMat.opacity = Math.max(0, 0.95 - ease * 0.45);
      return;
    } else if (state === 'recover') {
      // 揮斬後短暫喘息破綻
      hipsY = 1.44 + Math.sin(elapsed * 6) * 0.04;
      spineX = 0.26;
      rArmX = 0.48;
      rElX = -0.25;
      lArmX = 0.28;
    }

    const sp = state.startsWith('exec') ? 22 : 12;
    md.hips.position.y = damp(md.hips.position.y, hipsY, sp, dt);
    md.hips.rotation.x = damp(md.hips.rotation.x, 0, 12, dt);
    md.spine.position.set(0, 0.22, 0);
    if (md.splitGlowMat) md.splitGlowMat.opacity = 0;
    dampRot(md.spine, spineX, spineY, 0, sp, dt);
    dampRot(md.legL.hip, lHipX, 0, 0, sp, dt);
    dampRot(md.legL.knee, lKneeX, 0, 0, sp, dt);
    dampRot(md.legR.hip, rHipX, 0, 0, sp, dt);
    dampRot(md.legR.knee, rKneeX, 0, 0, sp, dt);

    dampRot(md.armL, lArmX, 0, lArmZ, sp, dt);
    dampRot(md.elbowL, lElX, 0, 0, sp, dt);
    dampRot(md.armR, rArmX, rArmY, rArmZ, sp + 4, dt);
    dampRot(md.elbowR, rElX, 0, 0, sp + 4, dt);
    md.sword.rotation.x = damp(md.sword.rotation.x, swordX, sp, dt);
    md.capePivot.rotation.x = damp(md.capePivot.rotation.x, capeX, 10, dt);
  }

  // --------------------------------------------------------------------------
  // 3b. 小混混 3D 模型（村口惡徒：灰綠短打、狼牙木棒，共用流暢關節動畫）
  // --------------------------------------------------------------------------
  function createStreetPunkMesh() {
    const root = new THREE.Group();
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x364236, roughness: 0.85 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2b241d, roughness: 0.88 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x222526, roughness: 0.9 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9aa86, roughness: 0.78 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xb8862b, roughness: 0.72, side: THREE.DoubleSide });
    const clubMat = new THREE.MeshStandardMaterial({ color: 0x4f3522, roughness: 0.88 });

    const hips = new THREE.Group();
    hips.position.y = 0.9;
    root.add(hips);
    hips.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.22, 10), leatherMat));

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.15, -0.06, 0);
      hip.add(makeLimbSegment(0.105, 0.085, 0.42, pantsMat));
      const knee = new THREE.Group();
      knee.position.y = -0.42;
      knee.add(makeLimbSegment(0.08, 0.065, 0.42, leatherMat));
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.24), leatherMat);
      foot.position.set(0, -0.42, 0.05);
      knee.add(foot);
      hip.add(knee);
      hips.add(hip);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    const spine = new THREE.Group();
    spine.position.y = 0.1;
    hips.add(spine);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.56, 10), vestMat);
    torso.position.y = 0.28;
    torso.scale.set(1.06, 1, 0.78);
    torso.castShadow = true;
    spine.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
    head.position.y = 0.74;
    head.castShadow = true;
    spine.add(head);

    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.032, 8, 16), bandMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.83;
    spine.add(headband);

    const bandTail = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.36), bandMat);
    bandTail.position.set(-0.08, 0.68, -0.22);
    bandTail.rotation.x = 0.35;
    spine.add(bandTail);

    const armL = new THREE.Group();
    armL.position.set(-0.35, 0.48, 0);
    armL.add(makeLimbSegment(0.088, 0.074, 0.31, skinMat));
    const elbowL = new THREE.Group();
    elbowL.position.y = -0.31;
    elbowL.add(makeLimbSegment(0.072, 0.062, 0.29, leatherMat));
    armL.add(elbowL);
    spine.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.35, 0.48, 0);
    armR.add(makeLimbSegment(0.088, 0.074, 0.31, skinMat));
    const elbowR = new THREE.Group();
    elbowR.position.y = -0.31;
    elbowR.add(makeLimbSegment(0.072, 0.062, 0.29, leatherMat));
    armR.add(elbowR);
    spine.add(armR);

    // 狼牙木棒
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.038, 1.15, 8), clubMat);
    club.position.set(0, -0.34, 0.44);
    club.rotation.x = Math.PI * 0.48;
    elbowR.add(club);

    return {
      root,
      hips,
      spine,
      legL,
      legR,
      armL,
      elbowL,
      armR,
      elbowR,
      bandTail,
      walkPhase: Math.random() * 6,
      flashMaterials: [vestMat, skinMat]
    };
  }

  // --------------------------------------------------------------------------
  // 3c. 死屍（腐屍道人從地板爬出的活屍：灰綠屍膚、破壽衣、額前鎮屍黃符）
  // --------------------------------------------------------------------------
  function createRisenCorpseMesh() {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x677d69, roughness: 0.9 });
    const shroudMat = new THREE.MeshStandardMaterial({ color: 0x262d30, roughness: 0.92, side: THREE.DoubleSide });
    const talMat = new THREE.MeshBasicMaterial({ color: 0xf2d24e, side: THREE.DoubleSide });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7dff92 });

    const body = new THREE.Group();
    root.add(body);

    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.32, 10), shroudMat);
    robe.position.y = 0.72;
    robe.castShadow = true;
    body.add(robe);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), skinMat);
    head.position.y = 1.62;
    head.castShadow = true;
    body.add(head);

    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
      eye.position.set(s * 0.07, 1.64, 0.19);
      body.add(eye);
    });

    // 額前黃色鎮屍符
    const talisman = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.34), talMat);
    talisman.position.set(0, 1.56, 0.23);
    body.add(talisman);

    // 僵直前伸的雙臂利爪
    const armL = new THREE.Group();
    armL.position.set(-0.34, 1.32, 0);
    const aMeshL = makeLimbSegment(0.078, 0.062, 0.62, skinMat);
    aMeshL.rotation.x = -Math.PI * 0.44;
    armL.add(aMeshL);
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.34, 1.32, 0);
    const aMeshR = makeLimbSegment(0.078, 0.062, 0.62, skinMat);
    aMeshR.rotation.x = -Math.PI * 0.44;
    armR.add(aMeshR);
    body.add(armR);

    return { root, body, armL, armR, talisman, flashMaterials: [skinMat, shroudMat] };
  }

  // --------------------------------------------------------------------------
  // 3c-2. 玩家召喚「友軍殭屍」（青金護法靈屍：青金道袍、金紋敕令符、腳下青金靈環）
  // --------------------------------------------------------------------------
  function createAllyZombieMesh() {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x7c9ca8, roughness: 0.78 });
    const shroudMat = new THREE.MeshStandardMaterial({
      color: 0x1a3040,
      emissive: 0x0c2c3d,
      emissiveIntensity: 0.45,
      roughness: 0.72,
      side: THREE.DoubleSide
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffd266,
      emissive: 0xd99b26,
      emissiveIntensity: 0.65,
      metalness: 0.8,
      roughness: 0.25
    });
    const talMat = new THREE.MeshBasicMaterial({ color: 0x6ef7ff, side: THREE.DoubleSide });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x70f8ff });

    const body = new THREE.Group();
    root.add(body);

    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.38, 1.36, 10), shroudMat);
    robe.position.y = 0.74;
    robe.castShadow = true;
    body.add(robe);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.16, 10), goldTrimMat);
    sash.position.y = 0.96;
    body.add(sash);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 12), skinMat);
    head.position.y = 1.64;
    head.castShadow = true;
    body.add(head);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.16, 10), shroudMat);
    cap.position.y = 1.82;
    body.add(cap);
    const capGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldTrimMat);
    capGem.position.set(0, 1.82, 0.2);
    body.add(capGem);

    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
      eye.position.set(s * 0.072, 1.66, 0.19);
      body.add(eye);
    });

    // 額前青金敕令符（標誌屬於玩家的護法靈屍）
    const talisman = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.36), talMat);
    talisman.position.set(0, 1.56, 0.24);
    body.add(talisman);

    const armL = new THREE.Group();
    armL.position.set(-0.35, 1.34, 0);
    const aMeshL = makeLimbSegment(0.082, 0.066, 0.64, skinMat);
    aMeshL.rotation.x = -Math.PI * 0.44;
    armL.add(aMeshL);
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.35, 1.34, 0);
    const aMeshR = makeLimbSegment(0.082, 0.066, 0.64, skinMat);
    aMeshR.rotation.x = -Math.PI * 0.44;
    armR.add(aMeshR);
    body.add(armR);

    // 腳下青金友軍靈陣光環
    const allyRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0x5eeeff, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    allyRing.rotation.x = -Math.PI / 2;
    allyRing.position.y = 0.07;
    root.add(allyRing);

    return { root, body, armL, armR, talisman, allyRing, flashMaterials: [skinMat, shroudMat] };
  }

  function animateCorpse(md, { emergePct, moving, attackAnim }, dt, elapsed) {
    // emergePct: 0 -> 1 從地板緩緩爬出！
    const yOff = emergePct < 1 ? -1.85 * (1 - emergePct) : Math.abs(Math.sin(elapsed * 7.5)) * (moving ? 0.16 : 0.03);
    md.body.position.y = damp(md.body.position.y, yOff, 14, dt);
    md.body.rotation.x = damp(md.body.rotation.x, emergePct < 1 ? 0.45 * (1 - emergePct) : 0.14, 10, dt);

    const clawSwing = attackAnim > 0 ? Math.sin((1 - attackAnim / 0.4) * Math.PI) * 0.95 : Math.sin(elapsed * 6) * 0.12;
    md.armL.rotation.x = damp(md.armL.rotation.x, -clawSwing, 16, dt);
    md.armR.rotation.x = damp(md.armR.rotation.x, -clawSwing, 16, dt);
    md.talisman.rotation.x = Math.sin(elapsed * 8) * 0.15;
  }

  // --------------------------------------------------------------------------
  // 3d. 亂葬崗精英 Boss：腐屍道人（高挑陰森邪修：殘破玄青道袍、邪冠、縛符拳套）
  // --------------------------------------------------------------------------
  function createCorpseDaoistMesh() {
    if (window.Boss3DModels && window.Boss3DModels.createStarterBoss3D) {
      const built = window.Boss3DModels.createStarterBoss3D('daoist', window.Boss3DModels.getSharedPBR());
      if (built) {
        const root = new THREE.Group();
        built.charGroup.scale.setScalar(1.36);
        root.add(built.charGroup);
        built.ghostFlames.forEach((gf) => {
          gf.group.scale.setScalar(1.25);
          root.add(gf.group);
        });
        return {
          root,
          customModel: built,
          walkPhase: 0,
          flashMaterials: built.hitMats
        };
      }
    }
    const root = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x162926, roughness: 0.72, side: THREE.DoubleSide });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x243b35, roughness: 0.78 });
    const rotGoldMat = new THREE.MeshStandardMaterial({
      color: 0xa99e4b,
      emissive: 0x2d4a1e,
      emissiveIntensity: 0.4,
      metalness: 0.65,
      roughness: 0.36
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x8ea392, roughness: 0.8 });
    const fistWrapMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c22,
      emissive: 0x1f6b32,
      emissiveIntensity: 0.35,
      roughness: 0.65
    });
    const talMat = new THREE.MeshBasicMaterial({ color: 0xf2d24e, side: THREE.DoubleSide });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x6dff8c });

    const hips = new THREE.Group();
    hips.position.y = 1.38;
    root.add(hips);

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.35, 12), robeMat);
    hips.add(waist);

    // 陰森分岔道袍長擺與飄飛黃符
    const skirtBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.68, 1.22, 12, 1, true, Math.PI * 0.6, Math.PI * 0.8),
      robeMat
    );
    skirtBack.position.y = -0.6;
    hips.add(skirtBack);

    [-0.36, 0.36].forEach((tx) => {
      const tal = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.78), talMat);
      tal.position.set(tx, -0.45, 0.14);
      hips.add(tal);
    });

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.22, -0.1, 0);
      hip.add(makeLimbSegment(0.15, 0.12, 0.64, robeMat));
      const knee = new THREE.Group();
      knee.position.y = -0.64;
      knee.add(makeLimbSegment(0.12, 0.1, 0.64, fistWrapMat));
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.38), fistWrapMat);
      foot.position.set(0, -0.64, 0.08);
      knee.add(foot);
      hip.add(knee);
      hips.add(hip);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    const spine = new THREE.Group();
    spine.position.y = 0.16;
    hips.add(spine);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.33, 0.94, 12), innerMat);
    chest.position.y = 0.48;
    chest.scale.set(1.1, 1, 0.76);
    chest.castShadow = true;
    spine.add(chest);

    // 幽綠念珠掛飾
    for (let i = 0; i < 9; i++) {
      const a = -0.9 + (i / 8) * 1.8;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), eyeMat);
      bead.position.set(Math.sin(a) * 0.38, 0.82 - Math.cos(a) * 0.28, 0.32);
      spine.add(bead);
    }

    // 陰森道冠頭顱
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.02;
    spine.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), skinMat);
    head.position.y = 0.26;
    head.scale.set(0.92, 1.08, 0.95);
    head.castShadow = true;
    headGroup.add(head);

    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
      eye.scale.set(1.25, 0.6, 0.5);
      eye.position.set(s * 0.095, 0.27, 0.255);
      headGroup.add(eye);
    });

    // 高聳邪道蓮花冠與插簪
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.36, 8), rotGoldMat);
    crown.position.y = 0.64;
    headGroup.add(crown);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6), rotGoldMat);
    pin.rotation.z = Math.PI / 2;
    pin.position.y = 0.66;
    headGroup.add(pin);

    // 靈活搏擊雙臂與巨拳套（右勾、左勾、上勾組合拳！）
    function makeDaoistArm(side) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.54, 0.84, 0);
      arm.add(makeLimbSegment(0.135, 0.11, 0.52, robeMat));
      const elbow = new THREE.Group();
      elbow.position.y = -0.52;
      elbow.add(makeLimbSegment(0.115, 0.11, 0.48, fistWrapMat));
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), fistWrapMat);
      fist.position.y = -0.52;
      fist.castShadow = true;
      elbow.add(fist);
      arm.add(elbow);
      spine.add(arm);
      return { arm, elbow, fist };
    }
    const armL = makeDaoistArm(-1);
    const armR = makeDaoistArm(1);

    // 腳下幽綠屍氣光環＋三道盤旋鎮屍道符！
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.35, 28),
      new THREE.MeshBasicMaterial({ color: 0x52eb8a, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.08;
    root.add(aura);

    const talismansGroup = new THREE.Group();
    talismansGroup.position.y = 1.65;
    const talPaperMat = new THREE.MeshBasicMaterial({ color: 0xd8ff72, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const tal = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.62), talPaperMat);
      tal.position.set(Math.cos(a) * 1.05, Math.sin(i * 1.7) * 0.16, Math.sin(a) * 1.05);
      tal.rotation.y = -a + Math.PI / 2;
      talismansGroup.add(tal);
    }
    root.add(talismansGroup);

    return {
      root,
      hips,
      spine,
      headGroup,
      legL,
      legR,
      armL,
      armR,
      fistWrapMat,
      aura,
      talismansGroup,
      walkPhase: 0,
      flashMaterials: [innerMat, skinMat]
    };
  }

  function animateCorpseDaoist(md, { state, moving, punchStage, phasePct }, dt, elapsed) {
    if (md.customModel) {
      const m = md.customModel;
      if (moving) md.walkPhase += dt * 8.5;
      const s = Math.sin(md.walkPhase);
      _waveCloth(m.bcMesh, m.bcBase, elapsed, moving ? 0.14 : 0.08, 4.0);
      m.talismans.forEach((tm, idx) => { tm.rotation.x = Math.sin(elapsed * 3.8 + idx) * 0.22; });
      m.ghostFlames.forEach((gf, idx) => {
        const a = gf.angle + elapsed * (1.45 + idx * 0.2);
        gf.group.position.set(Math.cos(a) * gf.rad * 1.25, gf.baseY * 1.25 + Math.sin(elapsed * 3 + idx) * 0.2, Math.sin(a) * gf.rad * 1.25);
      });

      let upperX = 0.08, upperY = 0, lArmX = 0, rArmX = 0;
      if (state === 'combo') {
        const p = Math.sin((phasePct || 0) * Math.PI);
        if (punchStage === 1) { upperY = -0.55 * p; rArmX = -1.65 * p; lArmX = 0.3; }
        else if (punchStage === 2) { upperY = 0.55 * p; lArmX = -1.65 * p; rArmX = 0.3; }
        else { upperX = -0.25 * p; lArmX = -1.9 * p; rArmX = -1.9 * p; }
      } else if (state === 'summon' || state === 'miasma') {
        upperX = -0.18; lArmX = -1.55 + Math.sin(elapsed * 12) * 0.18; rArmX = -1.55 + Math.cos(elapsed * 12) * 0.18;
      } else {
        upperX = moving ? 0.16 : 0.08;
        lArmX = moving ? s * 0.55 : Math.sin(elapsed * 2.5) * 0.12;
        rArmX = moving ? -s * 0.55 : -Math.sin(elapsed * 2.5) * 0.12;
      }
      m.charGroup.position.y = moving ? Math.abs(s) * 0.09 : Math.sin(elapsed * 2.6) * 0.04;
      m.upperBody.rotation.x = upperX;
      m.upperBody.rotation.y = upperY;
      m.leftArm.rotation.x = lArmX;
      m.rightArm.rotation.x = rArmX;
      return;
    }
    if (moving) md.walkPhase += dt * 8.5;
    if (md.aura) md.aura.rotation.z += dt * 1.1;
    if (md.talismansGroup) {
      md.talismansGroup.rotation.y += dt * 1.45;
      md.talismansGroup.position.y = 1.65 + Math.sin(elapsed * 2.8) * 0.12;
    }
    const s = Math.sin(md.walkPhase);
    const c = Math.cos(md.walkPhase);

    let hipsY = 1.38 + (moving ? Math.abs(s) * 0.1 : Math.sin(elapsed * 2.8) * 0.04);
    let hipsRotX = 0;
    let spineX = moving ? 0.22 : 0.1;
    let spineY = moving ? -s * 0.14 : 0;

    let lHipX = moving ? s * 0.62 : -0.06;
    let lKneeX = moving ? Math.max(0, -c) * 0.78 + 0.08 : 0.1;
    let rHipX = moving ? -s * 0.62 : 0.06;
    let rKneeX = moving ? Math.max(0, c) * 0.78 + 0.08 : 0.1;

    // 格鬥抱架預設姿勢
    let lArmX = moving ? -0.55 - s * 0.3 : -0.75;
    let lArmY = 0.25;
    let lArmZ = -0.25;
    let lElX = -1.15;

    let rArmX = moving ? -0.55 + s * 0.3 : -0.75;
    let rArmY = -0.25;
    let rArmZ = 0.25;
    let rElX = -1.15;

    if (state === 'summon') {
      // 雙手舉天招魂起屍
      spineX = -0.18;
      lArmX = -2.45;
      rArmX = -2.45;
      lArmZ = -0.35;
      rArmZ = 0.35;
      lElX = -0.25;
      rElX = -0.25;
    } else if (state === 'miasma') {
      // 雙臂張開噴吐迷昏屍氣
      spineX = -0.12;
      lArmX = -1.1;
      rArmX = -1.1;
      lArmZ = -1.15;
      rArmZ = 1.15;
      lElX = -0.35;
      rElX = -0.35;
    } else if (state === 'combo') {
      // 組合拳：1 右勾拳 / 2 左勾拳 / 3 升龍上勾拳
      const swing = Math.sin(Math.min(1, phasePct) * Math.PI);
      if (punchStage === 1) {
        spineY = -0.65 + swing * 1.45;
        rArmX = -1.35;
        rArmY = -0.8 + swing * 1.85;
        rArmZ = 0.55;
        rElX = -0.95;
      } else if (punchStage === 2) {
        spineY = 0.65 - swing * 1.45;
        lArmX = -1.35;
        lArmY = 0.8 - swing * 1.85;
        lArmZ = -0.55;
        lElX = -0.95;
      } else {
        // 升龍上勾拳！
        hipsY = 1.2 + swing * 0.42;
        spineX = 0.25 - swing * 0.55;
        spineY = -0.4 + swing * 0.9;
        rArmX = 0.4 - swing * 2.55;
        rArmZ = 0.2;
        rElX = -0.65;
      }
    } else if (state === 'retreat') {
      // 靈巧後撤後空翻！
      hipsRotX = phasePct * Math.PI * 2;
      lHipX = -0.8;
      lKneeX = 1.4;
      rHipX = -0.8;
      rKneeX = 1.4;
      lArmX = -1.5;
      rArmX = -1.5;
    }

    const sp = state === 'combo' || state === 'retreat' ? 24 : 13;
    md.hips.position.y = damp(md.hips.position.y, hipsY, sp, dt);
    md.hips.rotation.x = state === 'retreat' ? hipsRotX : damp(md.hips.rotation.x, 0, 16, dt);
    dampRot(md.spine, spineX, spineY, 0, sp, dt);
    dampRot(md.legL.hip, lHipX, 0, 0, sp, dt);
    dampRot(md.legL.knee, lKneeX, 0, 0, sp, dt);
    dampRot(md.legR.hip, rHipX, 0, 0, sp, dt);
    dampRot(md.legR.knee, rKneeX, 0, 0, sp, dt);

    dampRot(md.armL.arm, lArmX, lArmY, lArmZ, sp, dt);
    dampRot(md.armL.elbow, lElX, 0, 0, sp, dt);
    dampRot(md.armR.arm, rArmX, rArmY, rArmZ, sp, dt);
    dampRot(md.armR.elbow, rElX, 0, 0, sp, dt);
  }

  // --------------------------------------------------------------------------
  // 3e. 黑風林山路野怪：黑風惡狼（四足奔行、血瞳利爪）
  // --------------------------------------------------------------------------
  function buildQuadrupedWolf(scale = 1.0, isKing = false) {
    const root = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({
      color: isKing ? 0x1b1016 : 0x2c2f36,
      emissive: isKing ? 0x2a050b : 0x000000,
      emissiveIntensity: isKing ? 0.55 : 0,
      roughness: 0.85
    });
    const maneMat = new THREE.MeshStandardMaterial({
      color: isKing ? 0x4a0c18 : 0x1e2026,
      emissive: isKing ? 0x6e0d1d : 0x000000,
      emissiveIntensity: isKing ? 0.6 : 0,
      roughness: 0.78
    });
    const clawMat = new THREE.MeshStandardMaterial({
      color: isKing ? 0xff3b4d : 0xd9dde6,
      emissive: isKing ? 0xd9142b : 0x222222,
      emissiveIntensity: isKing ? 0.9 : 0.1,
      metalness: 0.75,
      roughness: 0.25
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: isKing ? 0xff293b : 0xff6238 });

    const body = new THREE.Group();
    body.position.y = 0.86 * scale;
    root.add(body);

    // 軀幹與厚重胸鬃
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56 * scale, 0.48 * scale, 1.38 * scale), furMat);
    torso.castShadow = true;
    body.add(torso);

    const chestMane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 * scale, 0), maneMat);
    chestMane.position.set(0, 0.08 * scale, 0.52 * scale);
    chestMane.scale.set(0.95, 1.05, 1.05);
    chestMane.castShadow = true;
    body.add(chestMane);

    // 血狼王背脊血紅妖刺
    if (isKing) {
      for (let i = 0; i < 5; i++) {
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.11 * scale, 0.45 * scale, 5), clawMat);
        spine.position.set(0, 0.34 * scale, (0.45 - i * 0.28) * scale);
        spine.rotation.x = -0.45;
        body.add(spine);
      }
    }

    // 狼頭與獠牙下顎
    const head = new THREE.Group();
    head.position.set(0, 0.26 * scale, 0.78 * scale);
    body.add(head);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.36 * scale, 0.48 * scale), furMat);
    skull.castShadow = true;
    head.add(skull);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.2 * scale, 0.38 * scale), maneMat);
    snout.position.set(0, -0.05 * scale, 0.34 * scale);
    head.add(snout);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09 * scale, 0.28 * scale, 4), maneMat);
      ear.position.set(side * 0.15 * scale, 0.28 * scale, -0.04 * scale);
      ear.rotation.z = -side * 0.18;
      head.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042 * scale, 6, 6), eyeMat);
      eye.position.set(side * 0.13 * scale, 0.05 * scale, 0.22 * scale);
      head.add(eye);

      if (isKing) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.03 * scale, 0.14 * scale, 4), clawMat);
        fang.position.set(side * 0.08 * scale, -0.18 * scale, 0.44 * scale);
        fang.rotation.x = Math.PI;
        head.add(fang);
      }
    });

    // 蓬鬆狼尾
    const tail = new THREE.Group();
    tail.position.set(0, 0.12 * scale, -0.72 * scale);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.14 * scale, 0.85 * scale, 6), maneMat);
    tailMesh.rotation.x = -Math.PI * 0.62;
    tailMesh.position.set(0, 0.1 * scale, -0.32 * scale);
    tail.add(tailMesh);
    body.add(tail);

    // 四足利爪
    function makeWolfLeg(x, z, isFront) {
      const hip = new THREE.Group();
      hip.position.set(x * scale, -0.14 * scale, z * scale);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15 * scale, 0.72 * scale, 0.18 * scale), furMat);
      leg.position.y = -0.34 * scale;
      leg.castShadow = true;
      hip.add(leg);
      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.18 * scale, 0.11 * scale, 0.26 * scale), clawMat);
      paw.position.set(0, -0.68 * scale, 0.06 * scale);
      hip.add(paw);
      if (isFront) {
        for (let c = -1; c <= 1; c++) {
          const cl = new THREE.Mesh(new THREE.ConeGeometry(0.024 * scale, 0.18 * scale, 4), clawMat);
          cl.rotation.x = Math.PI * 0.5;
          cl.position.set(c * 0.055 * scale, -0.69 * scale, 0.24 * scale);
          hip.add(cl);
        }
      }
      body.add(hip);
      return hip;
    }

    const legFL = makeWolfLeg(-0.24, 0.48, true);
    const legFR = makeWolfLeg(0.24, 0.48, true);
    const legBL = makeWolfLeg(-0.24, -0.48, false);
    const legBR = makeWolfLeg(0.24, -0.48, false);

    // 血狼王專屬黑霧血氣環
    const mistRings = [];
    if (isKing) {
      const aura = new THREE.Mesh(
        new THREE.RingGeometry(1.75, 2.45, 36),
        new THREE.MeshBasicMaterial({ color: 0xff2238, transparent: true, opacity: 0.46, side: THREE.DoubleSide })
      );
      aura.rotation.x = -Math.PI / 2;
      aura.position.y = 0.09;
      root.add(aura);
      mistRings.push(aura);

      const darkMist = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.16, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0x2b0812, transparent: true, opacity: 0.55 })
      );
      darkMist.rotation.x = Math.PI / 2;
      darkMist.position.y = 1.35;
      root.add(darkMist);
      mistRings.push(darkMist);

      // 血狼王專屬雙肩血煞靈火＋額間血月印
      const bloodFireMat = new THREE.MeshBasicMaterial({
        color: 0xff3b4d,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      [-0.42, 0.42].forEach((sx) => {
        const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 * scale, 0), bloodFireMat);
        wisp.position.set(sx * scale, 0.48 * scale, 0.35 * scale);
        body.add(wisp);
      });
      const browMoon = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * scale, 0), bloodFireMat);
      browMoon.scale.set(0.7, 1.35, 0.45);
      browMoon.position.set(0, 0.25 * scale, 0.32 * scale);
      head.add(browMoon);
    }

    return {
      root,
      body,
      head,
      tail,
      legFL,
      legFR,
      legBL,
      legBR,
      mistRings,
      baseBodyY: 0.86 * scale,
      walkPhase: Math.random() * 6,
      flashMaterials: [furMat, maneMat]
    };
  }

  function createWolfMesh() {
    return buildQuadrupedWolf(1.05, false);
  }

  function animateWolf(md, { moving, leaping, attackAnim }, dt, elapsed) {
    if (moving) md.walkPhase += dt * 13.5;
    const s = Math.sin(md.walkPhase);

    let bodyY = md.baseBodyY + (moving ? Math.abs(s) * 0.12 : Math.sin(elapsed * 3.2) * 0.03);
    let bodyPitch = 0;
    let fl = moving ? s * 0.72 : 0;
    let fr = moving ? -s * 0.72 : 0;
    let bl = moving ? -s * 0.72 : 0;
    let br = moving ? s * 0.72 : 0;

    if (leaping) {
      bodyPitch = -0.35;
      fl = -0.85;
      fr = -0.85;
      bl = 0.85;
      br = 0.85;
    } else if (attackAnim > 0) {
      const sw = Math.sin((1 - attackAnim / 0.36) * Math.PI);
      bodyPitch = -0.25 * sw;
      fl = -1.35 * sw;
      fr = -1.1 * sw;
    }

    const sp = leaping || attackAnim > 0 ? 22 : 14;
    md.body.position.y = damp(md.body.position.y, bodyY, sp, dt);
    md.body.rotation.x = damp(md.body.rotation.x, bodyPitch, sp, dt);
    md.legFL.rotation.x = damp(md.legFL.rotation.x, fl, sp, dt);
    md.legFR.rotation.x = damp(md.legFR.rotation.x, fr, sp, dt);
    md.legBL.rotation.x = damp(md.legBL.rotation.x, bl, sp, dt);
    md.legBR.rotation.x = damp(md.legBR.rotation.x, br, sp, dt);
    md.tail.rotation.y = Math.sin(elapsed * (moving ? 11 : 4)) * 0.35;
  }

  // --------------------------------------------------------------------------
  // 3f. 第三隻 Boss：血狼王（2.15 倍體型、血紅黑霧妖氣纏繞）
  // --------------------------------------------------------------------------
  function createBloodWolfKingMesh() {
    if (window.Boss3DModels && window.Boss3DModels.createStarterBoss3D) {
      const built = window.Boss3DModels.createStarterBoss3D('wolf', window.Boss3DModels.getSharedPBR());
      if (built) {
        const root = new THREE.Group();
        built.charGroup.scale.setScalar(1.62);
        root.add(built.charGroup);
        built.mistOrbs.forEach((mo) => {
          mo.mesh.scale.setScalar(1.4);
          root.add(mo.mesh);
        });
        built.avatarGroup.scale.setScalar(1.38);
        built.avatarGroup.position.set(0, 4.4, 0.3);
        built.avatarGroup.visible = false;
        root.add(built.avatarGroup);
        return {
          root,
          customModel: built,
          mistRings: [],
          walkPhase: 0,
          flashMaterials: built.hitMats
        };
      }
    }
    return buildQuadrupedWolf(2.15, true);
  }

  function animateBloodWolfKing(md, { state, moving, phasePct }, dt, elapsed) {
    if (md.customModel) {
      const m = md.customModel;
      if (moving) md.walkPhase += dt * 11.5;
      const s = Math.sin(md.walkPhase);
      m.mistOrbs.forEach((mo, idx) => {
        const a = mo.angle + elapsed * (1.8 + (idx % 2) * 0.4);
        mo.mesh.position.set(Math.cos(a) * mo.rad * 1.5, mo.baseY * 1.45 + Math.sin(elapsed * 3.6 + idx) * 0.25, Math.sin(a) * mo.rad * 1.5);
      });
      if (m.chainLinks) m.chainLinks.forEach((ch, idx) => { ch.rotation.z = Math.sin(elapsed * 5 + idx) * 0.28; });
      m.tail.rotation.y = Math.sin(elapsed * 4.5) * 0.35;

      const showAvatar = state === 'charge_sky' || state === 'sky_claw' || state === 'exec_sky';
      m.avatarGroup.visible = showAvatar;
      if (showAvatar) {
        m.avatarGroup.position.y = 4.4 + Math.sin(elapsed * 8) * 0.28;
      }

      if (state === 'basic_claw' || state === 'exec_combo') {
        const p = Math.sin((phasePct || 0.5) * Math.PI);
        m.body.rotation.x = -0.25 * p;
        m.flLeg.rotation.x = -1.45 * p;
        m.frLeg.rotation.x = -1.25 * p;
        m.jaw.rotation.x = 0.55 * p;
      } else if (showAvatar) {
        m.body.rotation.x = -0.32;
        m.neckGroup.rotation.x = -0.35;
        m.jaw.rotation.x = 0.65;
        m.flLeg.rotation.x = -0.9;
        m.frLeg.rotation.x = -0.9;
      } else if (state === 'charge_combo') {
        m.body.rotation.x = 0.14;
        m.neckGroup.rotation.x = -0.45;
        m.jaw.rotation.x = 0.52 + Math.sin(elapsed * 18) * 0.12;
      } else {
        m.body.rotation.x = moving ? Math.sin(md.walkPhase * 2) * 0.08 : 0;
        m.neckGroup.rotation.x = Math.sin(elapsed * 2.5) * 0.06;
        m.jaw.rotation.x = 0.12 + Math.sin(elapsed * 3.2) * 0.08;
        m.flLeg.rotation.x = moving ? s * 0.65 : 0;
        m.frLeg.rotation.x = moving ? -s * 0.65 : 0;
      }
      m.charGroup.position.y = moving ? Math.abs(s) * 0.18 : Math.sin(elapsed * 2.8) * 0.05;
      return;
    }
    if (moving) md.walkPhase += dt * 11.5;
    const s = Math.sin(md.walkPhase);

    md.mistRings.forEach((ring, idx) => {
      ring.rotation.z += dt * (idx === 0 ? 1.2 : -2.2);
      if (idx === 1) {
        ring.position.y = 1.45 + Math.sin(elapsed * 3.5) * 0.25;
      }
    });

    let bodyY = md.baseBodyY + (moving ? Math.abs(s) * 0.2 : Math.sin(elapsed * 2.5) * 0.06);
    let bodyPitch = 0;
    let headPitch = 0;
    let fl = moving ? s * 0.68 : 0;
    let fr = moving ? -s * 0.68 : 0;
    let bl = moving ? -s * 0.68 : 0;
    let br = moving ? s * 0.68 : 0;

    if (state === 'charge_combo') {
      // 仰天狼嚎蓄力三連血爪
      bodyPitch = -0.32;
      headPitch = -0.45;
      fl = -0.5;
      fr = -0.5;
    } else if (state === 'basic_claw') {
      const sw = Math.sin(Math.min(1, phasePct) * Math.PI);
      bodyPitch = -0.38 * sw;
      fl = -1.55 * sw;
      fr = -1.35 * sw;
    } else if (state === 'blink_wait') {
      // 瞬身到背後伏低殺意姿勢
      bodyY = md.baseBodyY * 0.78;
      bodyPitch = 0.22;
      fl = -0.6;
      fr = -0.6;
      bl = 0.65;
      br = 0.65;
    } else if (state === 'sky_claw') {
      bodyPitch = -0.55 + phasePct * 1.1;
      fl = -1.35;
      fr = -1.35;
      bl = 0.9;
      br = 0.9;
    } else if (state === 'stagger') {
      bodyY = md.baseBodyY * 0.62;
      bodyPitch = 0.26;
      headPitch = 0.45;
    }

    const sp = state === 'basic_claw' || state === 'sky_claw' ? 24 : 14;
    md.body.position.y = damp(md.body.position.y, bodyY, sp, dt);
    md.body.rotation.x = damp(md.body.rotation.x, bodyPitch, sp, dt);
    md.head.rotation.x = damp(md.head.rotation.x, headPitch, sp, dt);
    md.legFL.rotation.x = damp(md.legFL.rotation.x, fl, sp, dt);
    md.legFR.rotation.x = damp(md.legFR.rotation.x, fr, sp, dt);
    md.legBL.rotation.x = damp(md.legBL.rotation.x, bl, sp, dt);
    md.legBR.rotation.x = damp(md.legBR.rotation.x, br, sp, dt);
    md.tail.rotation.y = Math.sin(elapsed * 7) * 0.35;
  }

  // --------------------------------------------------------------------------
  // 3g. 邊境市集民眾（開戰時會驚慌逃跑，也是千面鬼「變身」偽裝的外觀！）
  // --------------------------------------------------------------------------
  function createCitizenMesh(variant = 0) {
    const root = new THREE.Group();
    const robeColors = [0x6e5d47, 0x3b4e63, 0x70433c, 0x4b5c49, 0x6b5663];
    const robeMat = new THREE.MeshStandardMaterial({ color: robeColors[variant % robeColors.length], roughness: 0.88 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9a, roughness: 0.72 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x9c8052, roughness: 0.9 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b191d, roughness: 0.85 });

    const body = new THREE.Group();
    root.add(body);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.15, 10), robeMat);
    torso.position.y = 0.85;
    torso.castShadow = true;
    body.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), skinMat);
    head.position.y = 1.62;
    head.castShadow = true;
    body.add(head);

    if (variant % 2 === 0) {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.22, 12), hatMat);
      hat.position.y = 1.82;
      body.add(hat);
    } else {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), hairMat);
      bun.position.set(0, 1.82, -0.05);
      body.add(bun);
    }

    const armL = new THREE.Group();
    armL.position.set(-0.3, 1.32, 0);
    armL.add(makeLimbSegment(0.065, 0.055, 0.52, robeMat));
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.3, 1.32, 0);
    armR.add(makeLimbSegment(0.065, 0.055, 0.52, robeMat));
    body.add(armR);

    const legL = new THREE.Group();
    legL.position.set(-0.12, 0.52, 0);
    legL.add(makeLimbSegment(0.08, 0.065, 0.52, hairMat));
    body.add(legL);

    const legR = new THREE.Group();
    legR.position.set(0.12, 0.52, 0);
    legR.add(makeLimbSegment(0.08, 0.065, 0.52, hairMat));
    body.add(legR);

    return { root, body, armL, armR, legL, legR, walkPhase: Math.random() * 6, flashMaterials: [robeMat, skinMat] };
  }

  function animateCitizen(md, { moving, panicking }, dt, elapsed) {
    if (moving) md.walkPhase += dt * (panicking ? 15.5 : 6.5);
    const s = Math.sin(md.walkPhase);
    md.body.position.y = moving ? Math.abs(s) * (panicking ? 0.14 : 0.05) : Math.sin(elapsed * 2.5) * 0.02;
    md.legL.rotation.x = moving ? s * (panicking ? 0.85 : 0.42) : 0;
    md.legR.rotation.x = moving ? -s * (panicking ? 0.85 : 0.42) : 0;
    if (panicking) {
      // 驚慌高舉雙臂抱頭逃跑！
      md.armL.rotation.x = -2.4 + Math.sin(elapsed * 16) * 0.28;
      md.armR.rotation.x = -2.4 - Math.sin(elapsed * 16) * 0.28;
      md.armL.rotation.z = -0.35;
      md.armR.rotation.z = 0.35;
    } else {
      md.armL.rotation.x = moving ? -s * 0.35 : 0;
      md.armR.rotation.x = moving ? s * 0.35 : 0;
      md.armL.rotation.z = 0;
      md.armR.rotation.z = 0;
    }
  }

  // --------------------------------------------------------------------------
  // 3h. 地下黑市小弟（蒙面黑紫刺客，擅長瞬身突襲，復用 animateThug）
  // --------------------------------------------------------------------------
  function createBlackMarketThugMesh() {
    const root = new THREE.Group();
    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x1a1426, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x8a2be2, emissive: 0x4a1282, emissiveIntensity: 0.45, roughness: 0.45 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xcca486, roughness: 0.75 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xd9c2ff, emissive: 0x7c2bff, emissiveIntensity: 0.55, metalness: 0.9, roughness: 0.18 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd46eff });

    const hips = new THREE.Group();
    hips.position.y = 1.02;
    root.add(hips);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.24, 10), cloakMat);
    hips.add(pelvis);

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.15, -0.06, 0);
      hip.add(makeLimbSegment(0.105, 0.085, 0.48, cloakMat));
      const knee = new THREE.Group();
      knee.position.y = -0.48;
      knee.add(makeLimbSegment(0.085, 0.072, 0.48, cloakMat));
      hips.add(hip);
      hip.add(knee);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    const spine = new THREE.Group();
    spine.position.y = 0.14;
    hips.add(spine);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.62, 10), cloakMat);
    torso.position.y = 0.3;
    torso.castShadow = true;
    spine.add(torso);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.14, 10), trimMat);
    sash.position.y = 0.08;
    spine.add(sash);

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.78;
    spine.add(headGroup);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), cloakMat);
    headGroup.add(head);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 8), cloakMat);
    hood.position.set(0, 0.16, -0.06);
    hood.rotation.x = -0.25;
    headGroup.add(hood);
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
      eye.position.set(s * 0.07, 0.02, 0.18);
      headGroup.add(eye);
    });

    const bandTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.03), trimMat);
    bandTail.position.set(0, -0.1, -0.22);
    headGroup.add(bandTail);

    const armL = new THREE.Group();
    armL.position.set(-0.34, 0.56, 0);
    armL.add(makeLimbSegment(0.08, 0.068, 0.36, cloakMat));
    const elbowL = new THREE.Group();
    elbowL.position.y = -0.36;
    elbowL.add(makeLimbSegment(0.068, 0.056, 0.34, cloakMat));
    armL.add(elbowL);
    spine.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.34, 0.56, 0);
    armR.add(makeLimbSegment(0.08, 0.068, 0.36, cloakMat));
    const elbowR = new THREE.Group();
    elbowR.position.y = -0.36;
    elbowR.add(makeLimbSegment(0.068, 0.056, 0.34, cloakMat));
    const dagger = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.1), bladeMat);
    dagger.position.set(0, -0.36, 0.32);
    dagger.rotation.x = Math.PI * 0.42;
    elbowR.add(dagger);
    armR.add(elbowR);
    spine.add(armR);

    return {
      root,
      hips,
      spine,
      headGroup,
      legL,
      legR,
      armL,
      elbowL,
      armR,
      elbowR,
      bandTail,
      walkPhase: Math.random() * 6,
      flashMaterials: [cloakMat, trimMat, skinMat]
    };
  }

  // --------------------------------------------------------------------------
  // 3i. 第四隻 Boss：黑市情報販・千面鬼（精雕彩繪白瓷鬼面、環繞浮空千面、玄紫金紋交領長袍、黑毒葫蘆、垂紗玄笠、幽冥細劍）
  // --------------------------------------------------------------------------
  const _operaMaskTextureCache = {};

  function createOperaMaskTexture(style) {
    if (_operaMaskTextureCache[style]) return _operaMaskTextureCache[style];
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // 白瓷底色與微暗立體邊緣陰影
    const bgGrad = ctx.createRadialGradient(128, 122, 18, 128, 128, 134);
    if (style === 'wrath') {
      bgGrad.addColorStop(0, '#f3e7de');
      bgGrad.addColorStop(0.68, '#dfd0c7');
      bgGrad.addColorStop(1, '#581523');
    } else if (style === 'weep') {
      bgGrad.addColorStop(0, '#edf3f8');
      bgGrad.addColorStop(0.7, '#cfd9e6');
      bgGrad.addColorStop(1, '#3d4563');
    } else {
      bgGrad.addColorStop(0, '#fbf6ee');
      bgGrad.addColorStop(0.72, '#e8ddd0');
      bgGrad.addColorStop(1, '#6c5368');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 256, 256);

    // 細緻瓷器金線邊框與古老裂紋
    ctx.strokeStyle = 'rgba(205, 160, 74, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(128, 128, 108, 118, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(42, 24, 38, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(186, 46);
    ctx.lineTo(168, 76);
    ctx.lineTo(175, 95);
    ctx.moveTo(74, 178);
    ctx.lineTo(94, 198);
    ctx.stroke();

    // 額間妖紋（不同表情面具各有仙俠戲曲印記）
    if (style === 'boss' || style === 'charm') {
      ctx.fillStyle = style === 'boss' ? '#9e132d' : '#7b229e';
      ctx.beginPath();
      ctx.moveTo(128, 34);
      ctx.quadraticCurveTo(142, 54, 128, 78);
      ctx.quadraticCurveTo(114, 54, 128, 34);
      ctx.fill();
      // 兩側雲紋
      ctx.strokeStyle = '#d4a348';
      ctx.lineWidth = 3;
      [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(128 + s * 16, 62);
        ctx.quadraticCurveTo(128 + s * 36, 46, 128 + s * 54, 62);
        ctx.stroke();
      });
    } else if (style === 'wrath') {
      ctx.fillStyle = '#8b0e20';
      ctx.beginPath();
      ctx.moveTo(128, 30);
      ctx.lineTo(148, 62);
      ctx.lineTo(128, 82);
      ctx.lineTo(108, 62);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'smile') {
      ctx.fillStyle = '#c4243b';
      ctx.beginPath();
      ctx.arc(128, 58, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'weep') {
      ctx.strokeStyle = '#334678';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(112, 58);
      ctx.quadraticCurveTo(128, 72, 144, 58);
      ctx.stroke();
    }

    // 戲曲眉眼描繪
    [-1, 1].forEach((s) => {
      const ex = 128 + s * 42;
      // 胭脂紫紅眼尾暈染
      const eyeGlow = ctx.createRadialGradient(ex + s * 6, 108, 4, ex + s * 6, 108, 34);
      eyeGlow.addColorStop(0, style === 'weep' ? 'rgba(65, 90, 155, 0.55)' : 'rgba(168, 22, 58, 0.58)');
      eyeGlow.addColorStop(1, 'rgba(168, 22, 58, 0)');
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.arc(ex + s * 6, 108, 34, 0, Math.PI * 2);
      ctx.fill();

      // 挑眉
      ctx.strokeStyle = style === 'wrath' ? '#1c0b12' : '#2e1222';
      ctx.lineWidth = style === 'wrath' ? 7 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (style === 'weep') {
        ctx.moveTo(128 + s * 16, 92);
        ctx.quadraticCurveTo(ex, 84, ex + s * 28, 100);
      } else if (style === 'wrath') {
        ctx.moveTo(128 + s * 14, 102);
        ctx.lineTo(ex + s * 32, 76);
      } else {
        ctx.moveTo(128 + s * 16, 94);
        ctx.quadraticCurveTo(ex + s * 6, 78, ex + s * 34, 86);
      }
      ctx.stroke();

      // 眼眶與瞳孔
      if (style === 'smile') {
        ctx.strokeStyle = '#1b0d14';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(ex, 118, 20, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#140911';
        ctx.beginPath();
        ctx.moveTo(ex - s * 22, 114);
        ctx.quadraticCurveTo(ex, 98, ex + s * 26, 106);
        ctx.quadraticCurveTo(ex + s * 4, 126, ex - s * 22, 114);
        ctx.fill();

        // 妖異紅紫微光眼仁
        ctx.fillStyle = style === 'weep' ? '#7ab8ff' : '#ff2e55';
        ctx.beginPath();
        ctx.ellipse(ex + s * 2, 111, 7, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 臉頰戲曲紋飾
      if (style === 'boss') {
        ctx.strokeStyle = s < 0 ? '#782296' : '#b81d38';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(ex + s * 20, 126);
        ctx.quadraticCurveTo(ex + s * 12, 154, ex - s * 6, 166);
        ctx.stroke();
      } else if (style === 'weep') {
        ctx.fillStyle = 'rgba(42, 62, 118, 0.72)';
        ctx.beginPath();
        ctx.moveTo(ex, 122);
        ctx.quadraticCurveTo(ex - s * 6, 160, ex + s * 4, 198);
        ctx.quadraticCurveTo(ex + s * 12, 160, ex + s * 6, 122);
        ctx.fill();
      } else if (style === 'smile' || style === 'charm') {
        ctx.fillStyle = 'rgba(214, 52, 78, 0.28)';
        ctx.beginPath();
        ctx.arc(ex + s * 14, 148, 17, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 鼻樑淡淡水墨陰影
    ctx.strokeStyle = 'rgba(65, 45, 55, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(123, 146);
    ctx.quadraticCurveTo(128, 152, 133, 146);
    ctx.stroke();

    // 詭異戲曲嘴形
    if (style === 'boss' || style === 'smile') {
      ctx.strokeStyle = '#9e1029';
      ctx.lineWidth = style === 'smile' ? 7 : 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(84, style === 'smile' ? 172 : 178);
      ctx.quadraticCurveTo(128, style === 'smile' ? 216 : 204, 172, style === 'smile' ? 172 : 178);
      ctx.stroke();
      // 唇角上挑血紋
      ctx.strokeStyle = '#290a14';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(92, 180);
      ctx.quadraticCurveTo(128, 198, 164, 180);
      ctx.stroke();
    } else if (style === 'weep') {
      ctx.strokeStyle = '#3b2442';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(96, 198);
      ctx.quadraticCurveTo(128, 174, 160, 198);
      ctx.stroke();
    } else if (style === 'wrath') {
      ctx.fillStyle = '#2a080f';
      ctx.beginPath();
      ctx.ellipse(128, 184, 34, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6efe4';
      [-20, -8, 8, 20].forEach((tx) => {
        ctx.beginPath();
        ctx.moveTo(128 + tx - 5, 172);
        ctx.lineTo(128 + tx, 186);
        ctx.lineTo(128 + tx + 5, 172);
        ctx.fill();
      });
    } else {
      // 魅面點絳紅唇
      ctx.fillStyle = '#c4183a';
      ctx.beginPath();
      ctx.moveTo(106, 184);
      ctx.quadraticCurveTo(128, 174, 150, 184);
      ctx.quadraticCurveTo(128, 198, 106, 184);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    _operaMaskTextureCache[style] = tex;
    return tex;
  }

  // 建立曲面精雕戲曲白瓷面具（弧面立體外殼 + 鎏金滾邊 + 玄黑內襯）
  function buildSculptedMask(style, scale, goldMat, backingMat) {
    const g = new THREE.Group();
    const faceMat = new THREE.MeshStandardMaterial({
      map: createOperaMaskTexture(style),
      roughness: 0.22,
      metalness: 0.08,
      emissive: 0x000000,
      side: THREE.DoubleSide
    });
    // 局部球面裁切形成貼臉立體弧面，再拉伸成修長瓜子臉比例
    const domeGeo = new THREE.SphereGeometry(0.24, 16, 14, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.2, Math.PI * 0.6);
    const faceMesh = new THREE.Mesh(domeGeo, faceMat);
    faceMesh.rotation.y = Math.PI / 2;
    faceMesh.scale.set(0.82, 1.18, 0.92);
    g.add(faceMesh);

    const innerRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.015, 7, 18),
      goldMat
    );
    innerRim.scale.set(0.9, 1.12, 0.45);
    innerRim.position.z = 0.095;
    g.add(innerRim);

    const backPlate = new THREE.Mesh(new THREE.CircleGeometry(0.175, 14), backingMat);
    backPlate.rotation.y = Math.PI;
    backPlate.scale.set(0.9, 1.12, 1);
    backPlate.position.z = 0.09;
    g.add(backPlate);

    g.scale.setScalar(scale || 1);
    return { group: g, faceMat };
  }

  function createThousandFacesMesh() {
    if (window.Boss3DModels && window.Boss3DModels.createStarterBoss3D) {
      const built = window.Boss3DModels.createStarterBoss3D('ghost', window.Boss3DModels.getSharedPBR());
      if (built) {
        const root = new THREE.Group();
        built.charGroup.scale.setScalar(1.34);
        built.civilianBody.visible = false;
        root.add(built.charGroup);
        // 偽裝成與市集逃跑民眾一模一樣的原版路人模型，混入人群更難分辨！
        const disguiseCitizen = createCitizenMesh(2);
        disguiseCitizen.root.visible = false;
        root.add(disguiseCitizen.root);
        const splitGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2244, transparent: true, opacity: 0, side: THREE.DoubleSide });
        const splitGlowBot = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), splitGlowMat);
        splitGlowBot.rotation.x = -Math.PI / 2;
        splitGlowBot.position.y = 0.90;
        built.ghostBody.add(splitGlowBot);
        const splitGlowTop = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), splitGlowMat);
        splitGlowTop.rotation.x = Math.PI / 2;
        splitGlowTop.position.y = 0.02;
        built.upperBody.add(splitGlowTop);
        return {
          root,
          customModel: built,
          trueForm: built.ghostBody,
          disguiseCitizen,
          bladeMat: built.hitMats[2],
          splitGlowMat,
          walkPhase: 0,
          flashMaterials: built.hitMats
        };
      }
    }
    const root = new THREE.Group();

    // (A) 真身精雕骨架（身高約 2.35m，修長詭譎的地下黑市情報宗師氣勢）
    const trueForm = new THREE.Group();
    root.add(trueForm);

    // 材質調色盤（確保 flashMaterials 皆為靜止無自發光或低自發光之 MeshStandardMaterial）
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x181024, roughness: 0.62, metalness: 0.14, side: THREE.DoubleSide });
    const silkMat = new THREE.MeshStandardMaterial({ color: 0x3b1648, roughness: 0.48, metalness: 0.2, side: THREE.DoubleSide });
    const innerSilkMat = new THREE.MeshStandardMaterial({ color: 0x260d33, roughness: 0.56, side: THREE.DoubleSide });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x7d142b, roughness: 0.54, side: THREE.DoubleSide });
    const darkArmorMat = new THREE.MeshStandardMaterial({ color: 0x221b2e, metalness: 0.68, roughness: 0.34 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6bc5c,
      emissive: 0x452d08,
      emissiveIntensity: 0.28,
      metalness: 0.86,
      roughness: 0.22
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xd47cff,
      emissive: 0x9b2eff,
      emissiveIntensity: 0.95,
      metalness: 0.3,
      roughness: 0.14
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xefe3ff,
      emissive: 0x9c33ff,
      emissiveIntensity: 0.72,
      metalness: 0.94,
      roughness: 0.14
    });
    const veilMat = new THREE.MeshStandardMaterial({
      color: 0x280d29,
      emissive: 0x2a0720,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.72,
      roughness: 0.7,
      side: THREE.DoubleSide
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc9, roughness: 0.65 });
    const splitGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2b38, transparent: true, opacity: 0, side: THREE.DoubleSide });

    // 腳下雙重玄紫暗金詭陣（無需額外 PointLight，高效又具 Boss 壓迫感）
    const auraOuter = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.46, 36),
      new THREE.MeshBasicMaterial({ color: 0x9e3dff, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
    );
    auraOuter.rotation.x = -Math.PI / 2;
    auraOuter.position.y = 0.06;
    trueForm.add(auraOuter);

    const auraInner = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.86, 6),
      new THREE.MeshBasicMaterial({ color: 0xe8b54c, transparent: true, opacity: 0.44, side: THREE.DoubleSide })
    );
    auraInner.rotation.x = -Math.PI / 2;
    auraInner.position.y = 0.08;
    trueForm.add(auraInner);

    // ── 1. 骨盆與鎏金玉帶 (hips) ──
    const hips = new THREE.Group();
    hips.position.y = 1.24;
    trueForm.add(hips);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.26, 14), robeMat);
    pelvis.scale.set(1.08, 1, 0.78);
    pelvis.castShadow = true;
    hips.add(pelvis);

    // 緋紅束腰錦帶 + 鎏金玉帶 + 紫晶妖扣
    const waistSash = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.265, 0.14, 16), crimsonMat);
    waistSash.scale.set(1.09, 1, 0.8);
    waistSash.position.y = 0.05;
    hips.add(waistSash);

    const goldBelt = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.032, 8, 22), goldMat);
    goldBelt.rotation.x = Math.PI / 2;
    goldBelt.scale.set(1.08, 0.82, 1);
    goldBelt.position.y = 0.055;
    hips.add(goldBelt);

    const beltClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), gemMat);
    beltClasp.scale.set(1, 1.25, 0.6);
    beltClasp.position.set(0, 0.055, 0.235);
    hips.add(beltClasp);

    // 腰間垂墜金紋流蘇
    [-0.1, 0.1].forEach((tx) => {
      const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.028, 0.34, 6), crimsonMat);
      tassel.position.set(tx, -0.14, 0.22);
      tassel.rotation.z = tx * 0.45;
      hips.add(tassel);
    });

    // 左腰懸掛「百毒門・黑毒葫蘆」（呼應黑毒粉招牌技！）
    const gourd = new THREE.Group();
    gourd.position.set(-0.32, -0.06, 0.06);
    gourd.rotation.z = 0.24;
    const gourdMat = new THREE.MeshStandardMaterial({ color: 0x1a0b24, metalness: 0.45, roughness: 0.22 });
    const gBot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), gourdMat);
    gBot.position.y = -0.11;
    gourd.add(gBot);
    const gTop = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), gourdMat);
    gTop.position.y = 0.03;
    gourd.add(gTop);
    const gWaist = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 6, 14), crimsonMat);
    gWaist.rotation.x = Math.PI / 2;
    gWaist.position.y = -0.03;
    gourd.add(gWaist);
    const gCork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.06, 8), gemMat);
    gCork.position.y = 0.115;
    gourd.add(gCork);
    hips.add(gourd);

    // 右腰斜掛「玄紫鑲金劍鞘」
    const scabbard = new THREE.Group();
    scabbard.position.set(0.3, -0.02, -0.05);
    scabbard.rotation.set(0.55, 0.15, -0.28);
    const scabBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 1.38, 8), darkArmorMat);
    scabBody.scale.set(0.75, 1, 1.35);
    scabBody.position.y = -0.45;
    scabbard.add(scabBody);
    [-0.08, -0.58, -1.12].forEach((sy) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.06, 8), goldMat);
      band.scale.set(0.78, 1, 1.38);
      band.position.y = sy;
      scabbard.add(band);
    });
    hips.add(scabbard);

    // 腰斬紅光斷面（一刀兩斷處決時點亮！）
    const splitDisc = new THREE.Mesh(new THREE.CircleGeometry(0.46, 18), splitGlowMat);
    splitDisc.rotation.x = -Math.PI / 2;
    splitDisc.position.y = 0.16;
    hips.add(splitDisc);

    // 四片式立體弧形分岔長袍下擺（前襟、後擺、左右側翼，皆鑲暗金下緣）
    const coatBack = new THREE.Group();
    coatBack.position.set(0, 0.02, -0.03);
    const backShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.56, 1.06, 14, 1, true, Math.PI * 0.62, Math.PI * 0.76),
      robeMat
    );
    backShell.position.y = -0.53;
    backShell.castShadow = true;
    coatBack.add(backShell);
    const backTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.545, 0.57, 0.06, 14, 1, true, Math.PI * 0.62, Math.PI * 0.76),
      goldMat
    );
    backTrim.position.y = -1.04;
    coatBack.add(backTrim);
    hips.add(coatBack);

    const coatFront = new THREE.Group();
    coatFront.position.set(0, 0.02, 0.05);
    const frontApron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.34, 0.88, 10, 1, true, -Math.PI * 0.2, Math.PI * 0.4),
      silkMat
    );
    frontApron.position.y = -0.44;
    coatFront.add(frontApron);
    const frontHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.335, 0.35, 0.055, 10, 1, true, -Math.PI * 0.2, Math.PI * 0.4),
      goldMat
    );
    frontHem.position.y = -0.87;
    coatFront.add(frontHem);
    hips.add(coatFront);

    // 左右側翼袍擺
    [-1, 1].forEach((side) => {
      const startA = side < 0 ? Math.PI * 1.15 : Math.PI * 0.18;
      const sideFlap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.46, 0.92, 8, 1, true, startA, Math.PI * 0.35),
        innerSilkMat
      );
      sideFlap.position.y = -0.46;
      hips.add(sideFlap);
    });

    // ── 2. 修長雙腿、護膝與雲頭玄金戰靴 ──
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.16, -0.06, 0);
      hip.add(makeLimbSegment(0.115, 0.092, 0.58, robeMat));

      const knee = new THREE.Group();
      knee.position.y = -0.58;
      knee.add(makeLimbSegment(0.09, 0.072, 0.56, darkArmorMat));

      // 雕金護膝
      const kneeGuard = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), goldMat);
      kneeGuard.scale.set(0.9, 1.15, 0.65);
      kneeGuard.position.set(0, 0.02, 0.075);
      knee.add(kneeGuard);

      // 雲頭玄黑金邊長靴
      const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.08, 0.14, 10), goldMat);
      bootCuff.position.y = -0.34;
      knee.add(bootCuff);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.28), darkArmorMat);
      foot.position.set(0, -0.54, 0.07);
      knee.add(foot);
      const toeTip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.12, 8), goldMat);
      toeTip.rotation.x = Math.PI * 0.42;
      toeTip.position.set(0, -0.53, 0.23);
      knee.add(toeTip);

      hips.add(hip);
      hip.add(knee);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    // ── 3. 上半身玄紫交領錦袍、立領與雕金肩甲 (spine) ──
    const spine = new THREE.Group();
    spine.position.y = 0.18;
    hips.add(spine);

    // 倒梯形精實胸腹
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.24, 0.78, 14), silkMat);
    chest.scale.set(1.12, 1, 0.78);
    chest.position.y = 0.4;
    chest.castShadow = true;
    spine.add(chest);

    // 交領右衽（深紅與鎏金雙斜襟，層次分明）
    const lapelR = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.72, 0.055), crimsonMat);
    lapelR.position.set(0.06, 0.42, 0.235);
    lapelR.rotation.z = -0.34;
    spine.add(lapelR);
    const lapelGoldR = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.74, 0.06), goldMat);
    lapelGoldR.position.set(0.015, 0.42, 0.248);
    lapelGoldR.rotation.z = -0.34;
    spine.add(lapelGoldR);

    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.66, 0.05), innerSilkMat);
    lapelL.position.set(-0.09, 0.45, 0.228);
    lapelL.rotation.z = 0.34;
    spine.add(lapelL);
    const lapelGoldL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.66, 0.055), goldMat);
    lapelGoldL.position.set(-0.045, 0.45, 0.242);
    lapelGoldL.rotation.z = 0.34;
    spine.add(lapelGoldL);

    // 胸口暗金雲紋扣與玄紫寶珠
    const chestBrooch = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 14), goldMat);
    chestBrooch.position.set(0, 0.64, 0.27);
    spine.add(chestBrooch);
    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), gemMat);
    chestGem.position.set(0, 0.64, 0.285);
    spine.add(chestGem);

    // 高聳仙俠立領（玄黑錦領＋金邊）
    const highCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.22, 14, 1, true, Math.PI * 0.22, Math.PI * 1.56),
      robeMat
    );
    highCollar.position.y = 0.84;
    spine.add(highCollar);
    const collarRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.235, 0.022, 8, 20, Math.PI * 1.56),
      goldMat
    );
    collarRim.rotation.x = Math.PI / 2;
    collarRim.rotation.z = Math.PI * 0.22;
    collarRim.position.y = 0.945;
    spine.add(collarRim);

    // 雙肩疊層玄金鬼紋肩甲（左右對稱上翹弧形甲片）
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Group();
      pauldron.position.set(side * 0.4, 0.78, 0);
      pauldron.rotation.z = side * -0.22;

      const upperPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.16, 10, 1, false, 0, Math.PI * 1.25), darkArmorMat);
      upperPlate.rotation.y = side < 0 ? Math.PI * 0.4 : -Math.PI * 0.65;
      upperPlate.scale.set(1.15, 0.7, 1.05);
      pauldron.add(upperPlate);

      const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), goldMat);
      wingTip.rotation.z = side * -1.15;
      wingTip.position.set(side * 0.16, 0.07, 0);
      pauldron.add(wingTip);

      const lowerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.26), silkMat);
      lowerPlate.position.set(side * 0.05, -0.08, 0);
      lowerPlate.rotation.z = side * -0.18;
      pauldron.add(lowerPlate);

      spine.add(pauldron);
    });

    // ── 4. 背後飄逸三片式燕尾長披風 (cloakPivot) ──
    const cloakPivot = new THREE.Group();
    cloakPivot.position.set(0, 0.79, -0.2);
    spine.add(cloakPivot);

    const cloakCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 1.55, 10, 1, true, Math.PI * 0.72, Math.PI * 0.56), robeMat);
    cloakCenter.position.y = -0.78;
    cloakCenter.castShadow = true;
    cloakPivot.add(cloakCenter);

    const cloakGoldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.48, 0.02), goldMat);
    cloakGoldStripe.position.set(0, -0.76, -0.44);
    cloakGoldStripe.rotation.x = 0.17;
    cloakPivot.add(cloakGoldStripe);

    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.38, 0.025), crimsonMat);
      wing.position.set(side * 0.34, -0.68, -0.18);
      wing.rotation.set(0.18, side * -0.35, side * 0.16);
      cloakPivot.add(wing);
    });

    // ── 5. 招牌「浮空環繞千面鬼面具」＋ 幽紫靈環 (floatingMasks) ──
    const maskHaloGroup = new THREE.Group();
    maskHaloGroup.position.set(0, 0.88, -0.22);
    spine.add(maskHaloGroup);

    const backHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.018, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xb95cff, transparent: true, opacity: 0.45 })
    );
    maskHaloGroup.add(backHalo);

    const floatingMaskStyles = ['smile', 'weep', 'wrath', 'charm'];
    const floatingMasks = floatingMaskStyles.map((st, idx) => {
      const built = buildSculptedMask(st, 0.86, goldMat, robeMat);
      const angle = (idx / floatingMaskStyles.length) * Math.PI * 2 + Math.PI * 0.25;
      built.group.position.set(Math.cos(angle) * 0.86, Math.sin(angle) * 0.62, -0.08);
      maskHaloGroup.add(built.group);
      return {
        group: built.group,
        faceMat: built.faceMat,
        baseAngle: angle,
        phase: idx * 1.57
      };
    });

    // ── 6. 頭部：彩繪白瓷主面具 ＋ 垂紗玄黑竹斗笠 (headGroup) ──
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.02;
    spine.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.18, 10), robeMat);
    neck.position.y = -0.1;
    headGroup.add(neck);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), robeMat);
    skull.scale.set(0.94, 1.08, 0.98);
    headGroup.add(skull);

    // 背後兩束飄逸銀黑長髮絲
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x262133, roughness: 0.55 });
    const hairTailL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.62, 7), hairMat);
    hairTailL.position.set(-0.14, -0.24, -0.14);
    hairTailL.rotation.set(0.28, 0, -0.18);
    headGroup.add(hairTailL);
    const hairTailR = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.62, 7), hairMat);
    hairTailR.position.set(0.14, -0.24, -0.14);
    hairTailR.rotation.set(0.28, 0, 0.18);
    headGroup.add(hairTailR);

    // 精雕弧面彩繪白瓷鬼面（正臉主角面具！）
    const mainMaskBuilt = buildSculptedMask('boss', 1.08, goldMat, robeMat);
    mainMaskBuilt.group.position.set(0, -0.01, 0.09);
    headGroup.add(mainMaskBuilt.group);

    // 招牌玄黑大斗笠（多層編紋笠身 + 鎏金蓮頂 + 暗金笠緣 + 兩側與後方垂紗）
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.19, -0.01);
    hatGroup.rotation.x = -0.09; // 微微前傾，壓低神秘感同時完整露臉
    headGroup.add(hatGroup);

    const hatBrim = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.24, 24, 1, true), robeMat);
    hatBrim.castShadow = true;
    hatGroup.add(hatBrim);

    const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 16), darkArmorMat);
    hatCrown.position.y = 0.14;
    hatGroup.add(hatCrown);

    const hatFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), goldMat);
    hatFinial.scale.set(0.8, 1.5, 0.8);
    hatFinial.position.y = 0.28;
    hatGroup.add(hatFinial);

    const hatRimGold = new THREE.Mesh(new THREE.TorusGeometry(0.755, 0.02, 8, 28), goldMat);
    hatRimGold.rotation.x = Math.PI / 2;
    hatRimGold.position.y = -0.115;
    hatGroup.add(hatRimGold);

    // 斗笠兩側與後方半透明緋黑垂紗（留出前方清楚展現精繪白瓷鬼面）
    const veilStrips = [];
    const veilAngles = [Math.PI * 0.36, Math.PI * 0.62, Math.PI * 0.88, Math.PI * 1.12, Math.PI * 1.38, Math.PI * 1.64];
    veilAngles.forEach((va, idx) => {
      const stripPivot = new THREE.Group();
      stripPivot.position.set(Math.sin(va) * 0.68, -0.12, Math.cos(va) * 0.68);
      stripPivot.rotation.y = va;
      const stripLen = idx === 2 || idx === 3 ? 0.56 : 0.44;
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.24, stripLen), veilMat);
      strip.position.y = -stripLen / 2;
      stripPivot.add(strip);
      hatGroup.add(stripPivot);
      veilStrips.push({ pivot: stripPivot, phase: idx * 0.9 });
    });

    // ── 7. 雙臂、廣袖、雕金護腕與毒霧左手 ──
    function makeArm(side) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.44, 0.72, 0);
      arm.add(makeLimbSegment(0.095, 0.082, 0.44, silkMat));

      const elbow = new THREE.Group();
      elbow.position.y = -0.44;
      elbow.add(makeLimbSegment(0.082, 0.066, 0.42, robeMat));

      // 仙俠寬大廣袖垂襬
      const wideSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.22, 0.36, 10, 1, true),
        silkMat
      );
      wideSleeve.position.set(0, -0.18, -0.02);
      elbow.add(wideSleeve);
      const sleeveRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.215, 0.014, 6, 14),
        goldMat
      );
      sleeveRim.rotation.x = Math.PI / 2;
      sleeveRim.position.set(0, -0.355, -0.02);
      elbow.add(sleeveRim);

      // 雕金護腕與修長手掌
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.16, 10), goldMat);
      bracer.position.y = -0.34;
      elbow.add(bracer);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 8), skinMat);
      hand.scale.set(0.85, 1.15, 0.75);
      hand.position.y = -0.45;
      elbow.add(hand);

      arm.add(elbow);
      spine.add(arm);
      return { arm, elbow };
    }
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // 左掌暗紫毒霧法球（施放黑毒粉時劇烈膨脹發光）
    const poisonOrbMat = new THREE.MeshBasicMaterial({ color: 0xb83eff, transparent: true, opacity: 0.48 });
    const leftHandOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), poisonOrbMat);
    leftHandOrb.position.set(0, -0.52, 0.08);
    armL.elbow.add(leftHandOrb);

    // ── 8. 精雕「幽冥千面細劍」（月牙金格、紫晶劍心、菱形銳利長刃、緋紅劍穗） ──
    const sword = new THREE.Group();
    sword.position.set(0, -0.46, 0.08);
    sword.rotation.x = Math.PI * 0.46;

    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.36, 8), crimsonMat);
    sword.add(hilt);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
    pommel.position.y = -0.2;
    sword.add(pommel);
    const swordTassel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.32, 6), crimsonMat);
    swordTassel.position.y = -0.36;
    sword.add(swordTassel);

    // 月牙雙翼雕金護手 + 紫晶劍心
    const guardCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), gemMat);
    guardCore.scale.set(1.2, 0.85, 0.75);
    guardCore.position.y = 0.19;
    sword.add(guardCore);
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.24, 6), goldMat);
      wing.rotation.z = side * -1.35;
      wing.position.set(side * 0.14, 0.22, 0);
      sword.add(wing);
    });

    // 修長菱形劍身 + 銳利劍尖 + 暗紫血槽中脊
    const bladeMain = new THREE.Mesh(new THREE.BoxGeometry(0.082, 1.88, 0.034), bladeMat);
    bladeMain.position.y = 1.15;
    sword.add(bladeMain);
    const bladeRidge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 1.76, 0.048), goldMat);
    bladeRidge.position.y = 1.12;
    sword.add(bladeRidge);
    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.38, 4), bladeMat);
    bladeTip.rotation.y = Math.PI / 4;
    bladeTip.scale.set(1.05, 1, 0.45);
    bladeTip.position.y = 2.27;
    sword.add(bladeTip);

    armR.elbow.add(sword);

    // (B) 變身偽裝成逃跑民眾的外觀
    const disguiseCitizen = createCitizenMesh(2);
    disguiseCitizen.root.visible = false;
    root.add(disguiseCitizen.root);

    return {
      root,
      trueForm,
      disguiseCitizen,
      hips,
      spine,
      headGroup,
      legL,
      legR,
      armL,
      armR,
      sword,
      bladeMat,
      splitGlowMat,
      cloakPivot,
      coatBack,
      coatFront,
      maskHaloGroup,
      floatingMasks,
      veilStrips,
      leftHandOrb,
      poisonOrbMat,
      auraOuter,
      auraInner,
      walkPhase: 0,
      flashMaterials: [silkMat, robeMat, crimsonMat, mainMaskBuilt.faceMat]
    };
  }

  function animateThousandFaces(md, { state, moving, disguised, slashStage, phasePct, execPct }, dt, elapsed) {
    if (md.customModel) {
      const m = md.customModel;
      m.ghostBody.visible = !disguised;
      m.civilianBody.visible = false;
      md.disguiseCitizen.root.visible = !!disguised;
      if (moving) md.walkPhase += dt * 10.5;
      const s = Math.sin(md.walkPhase);
      if (disguised) {
        animateCitizen(md.disguiseCitizen, { moving: true, panicking: true }, dt, elapsed);
        return;
      }
      _waveCloth(m.capeMesh, m.capeBase, elapsed, moving ? 0.15 : 0.08, 4.6);
      m.floatingMasks.forEach((fm, idx) => {
        const a = fm.angle + elapsed * 1.55;
        fm.group.position.set(Math.cos(a) * fm.rad, fm.baseY + Math.sin(elapsed * 3.2 + idx) * 0.12, Math.sin(a) * fm.rad);
        fm.group.rotation.y = -a + Math.PI / 2;
      });
      let bodyY = moving ? Math.abs(s) * 0.1 : Math.sin(elapsed * 2.6) * 0.04;
      let upperX = 0.06, upperY = 0, upperZ = 0, upperPosX = 0, upperPosY = 0.90, lArmX = 0, rArmX = 0;
      if (md.splitGlowMat) md.splitGlowMat.opacity = 0;
      if (state === 'split') {
        const sp = Math.min(1, execPct || 0);
        bodyY = -0.42 * sp;
        upperPosX = sp * 1.12;
        upperPosY = 0.90 - sp * 0.58;
        upperZ = -sp * 1.42;
        if (md.splitGlowMat) md.splitGlowMat.opacity = Math.max(0, 1 - sp * 0.45);
      } else if (state === 'kneel') {
        bodyY = -0.52; upperX = 0.42; lArmX = 0.35; rArmX = 0.35;
      } else if (state === 'triple_slash') {
        const p = Math.sin((phasePct || 0) * Math.PI);
        const dir = slashStage % 2 === 1 ? 1 : -1;
        upperY = 0.72 * p * dir;
        rArmX = -1.65 * p;
        lArmX = -1.15 * p;
      } else if (state === 'vanish_appear') {
        upperX = 0.35; rArmX = -1.75; lArmX = -1.75;
      } else if (state === 'poison') {
        upperX = -0.15; lArmX = -1.4; rArmX = -1.4;
      } else {
        upperX = moving ? 0.16 : 0.06;
        lArmX = moving ? s * 0.6 : Math.sin(elapsed * 2.8) * 0.1;
        rArmX = moving ? -s * 0.6 : -Math.sin(elapsed * 2.8) * 0.1;
      }
      m.charGroup.position.y = bodyY;
      m.upperBody.position.set(upperPosX, upperPosY, 0);
      m.upperBody.rotation.x = upperX;
      m.upperBody.rotation.y = upperY;
      m.upperBody.rotation.z = upperZ;
      m.leftArm.rotation.x = lArmX;
      m.rightArm.rotation.x = rArmX;
      return;
    }
    md.trueForm.visible = !disguised;
    md.disguiseCitizen.root.visible = !!disguised;
    if (disguised) {
      animateCitizen(md.disguiseCitizen, { moving: true, panicking: true }, dt, elapsed);
      return;
    }

    if (moving) md.walkPhase += dt * 9.5;
    const s = Math.sin(md.walkPhase);
    const c = Math.cos(md.walkPhase);

    let hipsY = 1.24 + (moving ? Math.abs(s) * 0.09 : Math.sin(elapsed * 2.5) * 0.035);
    let hipsRotX = 0;
    let spineX = moving ? 0.16 : 0.05;
    let spineY = moving ? -s * 0.09 : Math.sin(elapsed * 1.4) * 0.04;
    let spinePosY = 0.18;
    let spinePosX = 0;
    let spineRotZ = 0;

    let headX = moving ? -0.06 : Math.sin(elapsed * 1.9) * 0.05;
    let headY = moving ? s * 0.08 : Math.sin(elapsed * 1.1) * 0.1;

    let lHipX = moving ? s * 0.6 : -0.05;
    let lKneeX = moving ? Math.max(0, -c) * 0.7 + 0.08 : 0.09;
    let rHipX = moving ? -s * 0.6 : 0.05;
    let rKneeX = moving ? Math.max(0, c) * 0.7 + 0.08 : 0.09;

    let lArmX = moving ? -s * 0.42 : 0.12 + Math.sin(elapsed * 2.1) * 0.05;
    let lArmZ = -0.24;
    let lElX = -0.32;
    let rArmX = moving ? s * 0.42 : -0.26;
    let rArmY = 0;
    let rArmZ = 0.24;
    let rElX = -0.48;
    let cloakLift = moving ? 0.34 + Math.abs(s) * 0.16 : 0.1 + Math.sin(elapsed * 2.4) * 0.05;
    let maskOrbitSpeed = 0.85;
    let maskRadius = 0.86;
    let orbScale = 0.75 + Math.sin(elapsed * 4.5) * 0.15;
    let orbOpacity = 0.35;
    md.splitGlowMat.opacity = 0;

    if (state === 'poison') {
      spineX = -0.16;
      headX = -0.18;
      lArmX = -1.65;
      lArmZ = -0.82;
      lElX = -0.1;
      rArmX = -1.55;
      rArmZ = 0.88;
      cloakLift = 0.52 + Math.sin(elapsed * 14) * 0.12;
      maskOrbitSpeed = 3.8;
      maskRadius = 1.18;
      orbScale = 2.15 + Math.sin(elapsed * 18) * 0.35;
      orbOpacity = 0.92;
    } else if (state === 'triple_slash') {
      const sw = Math.sin(Math.min(1, phasePct) * Math.PI);
      if (slashStage === 1) {
        spineY = -0.85 + sw * 1.8;
        rArmX = -1.25;
        rArmY = -0.95 + sw * 2.0;
      } else if (slashStage === 2) {
        spineY = 0.85 - sw * 1.8;
        rArmX = -1.35;
        rArmY = 0.95 - sw * 2.0;
      } else {
        spineX = 0.36 * sw;
        rArmX = -2.25 + sw * 2.85;
      }
      rElX = -0.12;
      cloakLift = 0.58;
      maskOrbitSpeed = 5.2;
      maskRadius = 1.08;
    } else if (state === 'vanish_appear') {
      spineX = 0.34;
      rArmX = -1.6;
      rElX = -0.05;
      cloakLift = 0.65;
      maskOrbitSpeed = 4.2;
      maskRadius = 0.68;
    } else if (state === 'retreat') {
      hipsRotX = phasePct * Math.PI * 2;
      lHipX = -0.7;
      lKneeX = 1.3;
      rHipX = -0.7;
      rKneeX = 1.3;
      cloakLift = 0.72;
      maskOrbitSpeed = 4.6;
    } else if (state === 'kneel') {
      hipsY = 0.68;
      spineX = 0.36;
      headX = 0.25;
      lHipX = -1.1;
      lKneeX = 1.7;
      rHipX = -1.1;
      rKneeX = 1.7;
      lArmX = -0.38;
      rArmX = -0.38;
      cloakLift = 0.05;
      maskOrbitSpeed = 0.25;
      maskRadius = 0.72;
      orbOpacity = 0.1;
    } else if (state === 'split') {
      const sp = Math.min(1, execPct || 0);
      hipsY = 0.68;
      lHipX = -1.1;
      lKneeX = 1.7;
      rHipX = -1.1;
      rKneeX = 1.7;
      spinePosX = sp * 1.15;
      spinePosY = 0.18 - sp * 0.45;
      spineRotZ = -sp * 1.35;
      md.splitGlowMat.opacity = Math.max(0, 1 - sp * 0.5);
      cloakLift = 0.4 * sp;
      maskOrbitSpeed = 0.15;
      orbOpacity = 0;
    }

    const sp = state === 'triple_slash' || state === 'retreat' ? 24 : 13;
    md.hips.position.y = damp(md.hips.position.y, hipsY, sp, dt);
    md.hips.rotation.x = state === 'retreat' ? hipsRotX : damp(md.hips.rotation.x, 0, 16, dt);
    md.spine.position.x = damp(md.spine.position.x, spinePosX, 14, dt);
    md.spine.position.y = damp(md.spine.position.y, spinePosY, 14, dt);
    dampRot(md.spine, spineX, spineY, spineRotZ, sp, dt);
    if (md.headGroup) dampRot(md.headGroup, headX, headY, 0, 12, dt);
    dampRot(md.legL.hip, lHipX, 0, 0, sp, dt);
    dampRot(md.legL.knee, lKneeX, 0, 0, sp, dt);
    dampRot(md.legR.hip, rHipX, 0, 0, sp, dt);
    dampRot(md.legR.knee, rKneeX, 0, 0, sp, dt);
    dampRot(md.armL.arm, lArmX, 0, lArmZ, sp, dt);
    dampRot(md.armL.elbow, lElX, 0, 0, sp, dt);
    dampRot(md.armR.arm, rArmX, rArmY, rArmZ, sp, dt);
    dampRot(md.armR.elbow, rElX, 0, 0, sp, dt);

    // 披風、衣擺與斗笠垂紗隨動作自然飄動
    if (md.cloakPivot) {
      md.cloakPivot.rotation.x = damp(md.cloakPivot.rotation.x, cloakLift, 10, dt);
    }
    if (md.coatBack) {
      md.coatBack.rotation.x = damp(md.coatBack.rotation.x, moving ? 0.22 + Math.abs(s) * 0.12 : 0.04, 10, dt);
    }
    if (md.coatFront) {
      md.coatFront.rotation.x = damp(md.coatFront.rotation.x, moving ? -0.14 - Math.abs(c) * 0.1 : -0.02, 10, dt);
    }
    if (md.veilStrips) {
      for (let i = 0; i < md.veilStrips.length; i++) {
        const vs = md.veilStrips[i];
        vs.pivot.rotation.x = (moving ? 0.22 : 0.06) + Math.sin(elapsed * 3.4 + vs.phase) * 0.09;
      }
    }

    // 背後四具浮空戲曲面具（笑・哭・怒・魅）陰森環繞律動
    if (md.floatingMasks) {
      md.maskOrbitPhase = (md.maskOrbitPhase || 0) + dt * maskOrbitSpeed;
      for (let i = 0; i < md.floatingMasks.length; i++) {
        const fm = md.floatingMasks[i];
        const a = fm.baseAngle + md.maskOrbitPhase;
        const bob = Math.sin(elapsed * 3.1 + fm.phase) * 0.11;
        const tx = Math.cos(a) * maskRadius;
        const ty = Math.sin(a) * (maskRadius * 0.72) + bob;
        const tz = -0.1 + Math.sin(a * 2) * 0.12;
        fm.group.position.x = damp(fm.group.position.x, tx, 9, dt);
        fm.group.position.y = damp(fm.group.position.y, ty, 9, dt);
        fm.group.position.z = damp(fm.group.position.z, tz, 9, dt);
        fm.group.rotation.y = Math.sin(elapsed * 1.8 + fm.phase) * 0.35;
        fm.group.rotation.z = Math.cos(elapsed * 2.2 + fm.phase) * 0.12;
      }
    }

    // 左手毒霧光球＆腳下玄陣旋轉
    if (md.leftHandOrb && md.poisonOrbMat) {
      const sc = damp(md.leftHandOrb.scale.x, orbScale, 10, dt);
      md.leftHandOrb.scale.setScalar(sc);
      md.leftHandOrb.rotation.y += dt * 3.2;
      md.poisonOrbMat.opacity = damp(md.poisonOrbMat.opacity, orbOpacity, 10, dt);
    }
    if (md.auraOuter) md.auraOuter.rotation.z += dt * (state === 'poison' ? 2.4 : 0.65);
    if (md.auraInner) md.auraInner.rotation.z -= dt * (state === 'triple_slash' ? 3.5 : 0.95);
  }

  // --------------------------------------------------------------------------
  // 3j. 第五隻 Boss：【區域守關】百毒門外門執事・毒寡婦（墨翠收腰仙俠女修、紫黑面紗、高髻毒玉簪、背後四道幽翠蛛刃、雙掌毒霧）
  // --------------------------------------------------------------------------
  let _widowFaceTex = null;
  function createWidowFaceTexture() {
    if (_widowFaceTex) return _widowFaceTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(128, 120, 20, 128, 128, 138);
    grad.addColorStop(0, '#f5ebe4');
    grad.addColorStop(0.75, '#e2d2c9');
    grad.addColorStop(1, '#584457');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // 額間幽翠八足蛛印
    ctx.fillStyle = '#18b85c';
    ctx.beginPath();
    ctx.ellipse(128, 60, 10, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#144d2d';
    ctx.lineWidth = 2.4;
    [-1, 1].forEach((s) => {
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(128 + s * 8, 58 + k * 5);
        ctx.quadraticCurveTo(128 + s * 22, 46 + k * 9, 128 + s * 32, 62 + k * 10);
        ctx.stroke();
      }
    });

    // 魅惑妖異柳眉與翠毒鳳眼
    [-1, 1].forEach((s) => {
      const ex = 128 + s * 40;
      const shadow = ctx.createRadialGradient(ex + s * 8, 108, 4, ex + s * 8, 108, 32);
      shadow.addColorStop(0, 'rgba(98, 20, 118, 0.56)');
      shadow.addColorStop(1, 'rgba(98, 20, 118, 0)');
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(ex + s * 8, 108, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#1d0f22';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(128 + s * 16, 94);
      ctx.quadraticCurveTo(ex + s * 8, 80, ex + s * 32, 86);
      ctx.stroke();

      ctx.fillStyle = '#140b18';
      ctx.beginPath();
      ctx.moveTo(ex - s * 22, 114);
      ctx.quadraticCurveTo(ex, 100, ex + s * 26, 106);
      ctx.quadraticCurveTo(ex + s * 4, 124, ex - s * 22, 114);
      ctx.fill();

      ctx.fillStyle = '#2eff86';
      ctx.beginPath();
      ctx.ellipse(ex + s * 1, 111, 7.5, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#082012';
      ctx.beginPath();
      ctx.ellipse(ex + s * 1, 111, 2.6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // 半透明黑紫蛛紋面紗遮覆下半張臉（露出冷艷魅眼與隱約紅唇）
    const veilGrad = ctx.createLinearGradient(0, 134, 0, 256);
    veilGrad.addColorStop(0, 'rgba(26, 10, 34, 0.86)');
    veilGrad.addColorStop(0.55, 'rgba(18, 8, 28, 0.94)');
    veilGrad.addColorStop(1, 'rgba(10, 18, 16, 0.98)');
    ctx.fillStyle = veilGrad;
    ctx.beginPath();
    ctx.moveTo(0, 144);
    ctx.quadraticCurveTo(128, 126, 256, 144);
    ctx.lineTo(256, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();

    // 面紗上緣暗銀金絲滾邊與翠綠小珠
    ctx.strokeStyle = '#d4bc7c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, 144);
    ctx.quadraticCurveTo(128, 128, 240, 144);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(46, 255, 134, 0.35)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(30 + i * 38, 145);
      ctx.lineTo(128, 226);
      ctx.stroke();
    }

    _widowFaceTex = new THREE.CanvasTexture(canvas);
    _widowFaceTex.needsUpdate = true;
    return _widowFaceTex;
  }

  function createPoisonWidowMesh() {
    if (window.Boss3DModels && window.Boss3DModels.createStarterBoss3D) {
      const built = window.Boss3DModels.createStarterBoss3D('widow', window.Boss3DModels.getSharedPBR());
      if (built) {
        const root = new THREE.Group();
        built.charGroup.scale.setScalar(1.34);
        root.add(built.charGroup);
        built.spiritStoneGroup.scale.setScalar(1.22);
        root.add(built.spiritStoneGroup);
        return {
          root,
          customModel: built,
          walkPhase: 0,
          flashMaterials: built.hitMats
        };
      }
    }
    const root = new THREE.Group();

    const robeMat = new THREE.MeshStandardMaterial({ color: 0x101c19, roughness: 0.58, metalness: 0.16, side: THREE.DoubleSide });
    const jadeSilkMat = new THREE.MeshStandardMaterial({ color: 0x164a38, roughness: 0.44, metalness: 0.2, side: THREE.DoubleSide });
    const violetSilkMat = new THREE.MeshStandardMaterial({ color: 0x3b124d, roughness: 0.48, metalness: 0.18, side: THREE.DoubleSide });
    const silverGoldMat = new THREE.MeshStandardMaterial({
      color: 0xdcc789,
      emissive: 0x362a10,
      emissiveIntensity: 0.22,
      metalness: 0.86,
      roughness: 0.22
    });
    const venomGlowMat = new THREE.MeshStandardMaterial({
      color: 0x4dff9b,
      emissive: 0x19d966,
      emissiveIntensity: 0.92,
      metalness: 0.35,
      roughness: 0.16
    });
    const bladeDarkMat = new THREE.MeshStandardMaterial({ color: 0x181524, metalness: 0.78, roughness: 0.28 });
    const sheerMat = new THREE.MeshStandardMaterial({
      color: 0x22cc6e,
      emissive: 0x0f5c32,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.62,
      roughness: 0.55,
      side: THREE.DoubleSide
    });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x110e18, roughness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xeedcd2, roughness: 0.62 });

    // 腳下雙重百毒門幽翠／紫金陣紋
    const auraOuter = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 36),
      new THREE.MeshBasicMaterial({ color: 0x24f07a, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    auraOuter.rotation.x = -Math.PI / 2;
    auraOuter.position.y = 0.06;
    root.add(auraOuter);

    const auraInner = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.86, 6),
      new THREE.MeshBasicMaterial({ color: 0xb048ff, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
    );
    auraInner.rotation.x = -Math.PI / 2;
    auraInner.position.y = 0.08;
    root.add(auraInner);

    // ── 1. 纖細骨盆與高開叉百毒仙裙 (hips) ──
    const hips = new THREE.Group();
    hips.position.y = 1.22;
    root.add(hips);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.24, 14), robeMat);
    pelvis.scale.set(1.06, 1, 0.82);
    pelvis.castShadow = true;
    hips.add(pelvis);

    // 紫翠收腰封與銀絲蛛紋玉扣
    const waistSash = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.23, 0.14, 16), violetSilkMat);
    waistSash.scale.set(1.08, 1, 0.84);
    waistSash.position.y = 0.06;
    hips.add(waistSash);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.026, 8, 22), silverGoldMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.08, 0.85, 1);
    belt.position.y = 0.06;
    hips.add(belt);

    const waistGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), venomGlowMat);
    waistGem.scale.set(0.95, 1.3, 0.6);
    waistGem.position.set(0, 0.06, 0.21);
    hips.add(waistGem);

    // 腰間懸掛一排「十連毒飛刀皮囊」與淬毒玉瓶
    [-0.24, 0.24].forEach((sx, idx) => {
      const pouch = new THREE.Group();
      pouch.position.set(sx, -0.04, 0.1);
      pouch.rotation.z = sx < 0 ? 0.25 : -0.25;
      for (let d = 0; d < 3; d++) {
        const hilt = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.18, 5), idx === 0 ? venomGlowMat : silverGoldMat);
        hilt.position.set((d - 1) * 0.036, 0.05, 0);
        pouch.add(hilt);
      }
      const holder = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.055), violetSilkMat);
      holder.position.y = -0.04;
      pouch.add(holder);
      hips.add(pouch);
    });

    // 高開叉華麗後裙擺 + 前擺垂帶
    const skirtBack = new THREE.Group();
    skirtBack.position.set(0, 0.01, -0.03);
    const backShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.56, 1.08, 14, 1, true, Math.PI * 0.58, Math.PI * 0.84),
      robeMat
    );
    backShell.position.y = -0.54;
    backShell.castShadow = true;
    skirtBack.add(backShell);
    const backTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.545, 0.57, 0.065, 14, 1, true, Math.PI * 0.58, Math.PI * 0.84),
      jadeSilkMat
    );
    backTrim.position.y = -1.06;
    skirtBack.add(backTrim);
    hips.add(skirtBack);

    const skirtFront = new THREE.Group();
    skirtFront.position.set(0, 0.02, 0.08);
    const frontSash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.028), jadeSilkMat);
    frontSash.position.set(0, -0.44, 0.14);
    frontSash.rotation.x = -0.06;
    skirtFront.add(frontSash);
    const frontStripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.84, 0.034), silverGoldMat);
    frontStripe.position.set(0, -0.44, 0.145);
    frontStripe.rotation.x = -0.06;
    skirtFront.add(frontStripe);
    hips.add(skirtFront);

    // ── 2. 修長雙腿與玄銀毒刺高跟戰靴 ──
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.14, -0.06, 0);
      hip.add(makeLimbSegment(0.102, 0.078, 0.58, robeMat));

      const knee = new THREE.Group();
      knee.position.y = -0.58;
      knee.add(makeLimbSegment(0.076, 0.06, 0.56, bladeDarkMat));

      const kneeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), silverGoldMat);
      kneeGem.position.set(0, 0.01, 0.066);
      knee.add(kneeGem);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.25), bladeDarkMat);
      foot.position.set(0, -0.54, 0.06);
      knee.add(foot);
      const heelSpike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), silverGoldMat);
      heelSpike.rotation.x = Math.PI;
      heelSpike.position.set(0, -0.58, -0.05);
      knee.add(heelSpike);

      hips.add(hip);
      hip.add(knee);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    // ── 3. 纖腰上身、鳳翼高立領、銀絲蛛紋胸飾 (spine) ──
    const spine = new THREE.Group();
    spine.position.y = 0.16;
    hips.add(spine);

    const waistTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.36, 14), robeMat);
    waistTorso.scale.set(1.02, 1, 0.78);
    waistTorso.position.y = 0.2;
    spine.add(waistTorso);

    const bustTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.44, 14), jadeSilkMat);
    bustTorso.scale.set(1.08, 1, 0.84);
    bustTorso.position.y = 0.56;
    bustTorso.castShadow = true;
    spine.add(bustTorso);

    // 銀絲交領與胸口幽翠蛛心寶石
    [-1, 1].forEach((side) => {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.56, 0.045), silverGoldMat);
      trim.position.set(side * 0.06, 0.52, 0.225);
      trim.rotation.z = side * 0.32;
      spine.add(trim);
    });
    const chestSpiderCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), venomGlowMat);
    chestSpiderCore.position.set(0, 0.62, 0.245);
    spine.add(chestSpiderCore);

    // 鳳翼高聳立領（墨玉紫邊向後上方張開）
    [-1, 1].forEach((side) => {
      const collarWing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.032), violetSilkMat);
      collarWing.position.set(side * 0.2, 0.9, -0.14);
      collarWing.rotation.set(-0.22, side * -0.45, side * -0.35);
      spine.add(collarWing);
      const collarEdge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.39, 0.038), silverGoldMat);
      collarEdge.position.set(side * 0.28, 0.92, -0.13);
      collarEdge.rotation.set(-0.22, side * -0.45, side * -0.35);
      spine.add(collarEdge);
    });

    // ── 4. 背後招牌四道「百毒幽翠蛛刃披飾」(spiderBlades) ──
    const spiderBlades = [];
    const bladeSpecs = [
      { side: -1, y: 0.72, zRot: 0.45, len: 1.25 },
      { side: 1, y: 0.72, zRot: -0.45, len: 1.25 },
      { side: -1, y: 0.5, zRot: 1.05, len: 1.08 },
      { side: 1, y: 0.5, zRot: -1.05, len: 1.08 }
    ];
    bladeSpecs.forEach((sp, idx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sp.side * 0.16, sp.y, -0.2);
      pivot.rotation.set(-0.22, sp.side * 0.24, sp.zRot);

      const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, sp.len * 0.55, 6), bladeDarkMat);
      seg1.position.y = sp.len * 0.275;
      pivot.add(seg1);

      const joint = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), silverGoldMat);
      joint.position.y = sp.len * 0.56;
      pivot.add(joint);

      const tipGroup = new THREE.Group();
      tipGroup.position.y = sp.len * 0.56;
      tipGroup.rotation.z = sp.side * -0.68;
      const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.062, sp.len * 0.72, 4), bladeDarkMat);
      bladeTip.scale.set(0.55, 1, 1.35);
      bladeTip.position.y = sp.len * 0.36;
      tipGroup.add(bladeTip);
      const venomEdge = new THREE.Mesh(new THREE.ConeGeometry(0.032, sp.len * 0.64, 4), venomGlowMat);
      venomEdge.position.set(sp.side * 0.03, sp.len * 0.36, 0.02);
      tipGroup.add(venomEdge);
      pivot.add(tipGroup);

      spine.add(pivot);
      spiderBlades.push({ pivot, baseZ: sp.zRot, side: sp.side, phase: idx * 1.45 });
    });

    // ── 5. 頭部：彩繪妖艷面紗容顏、高髻髮冠與雙毒玉步搖髮簪 (headGroup) ──
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.96;
    spine.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.16, 10), skinMat);
    neck.position.y = -0.09;
    headGroup.add(neck);

    const headSkull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), hairMat);
    headSkull.scale.set(0.92, 1.06, 0.96);
    headGroup.add(headSkull);

    // 彩繪面容與黑紫蛛紋面紗弧面（精準對齊 +Z 正面）
    const faceMat = new THREE.MeshStandardMaterial({
      map: createWidowFaceTexture(),
      roughness: 0.36,
      metalness: 0.06,
      emissive: 0x000000
    });
    const faceGeo = new THREE.SphereGeometry(0.196, 16, 14, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.2, Math.PI * 0.6);
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.rotation.y = Math.PI / 2;
    faceMesh.scale.set(0.96, 1.06, 0.92);
    faceMesh.position.z = 0.015;
    headGroup.add(faceMesh);

    // 仙俠高髻與鎏金銀冠
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), hairMat);
    bun.position.set(0, 0.22, -0.04);
    headGroup.add(bun);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.024, 7, 16), silverGoldMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.18, -0.02);
    headGroup.add(crown);

    // 雙插「幽翠毒玉步搖髮簪」
    [-1, 1].forEach((side) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.56, 6), silverGoldMat);
      pin.position.set(side * 0.08, 0.25, -0.04);
      pin.rotation.z = side * -1.05;
      headGroup.add(pin);
      const pinGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), venomGlowMat);
      pinGem.position.set(side * 0.32, 0.37, -0.04);
      headGroup.add(pinGem);

      // 兩束垂肩烏黑長髮
      const lock = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.68, 7), hairMat);
      lock.position.set(side * 0.16, -0.24, -0.06);
      lock.rotation.set(0.14, 0, side * 0.15);
      headGroup.add(lock);
    });

    // ── 6. 雙臂、飄逸翠毒水袖、銀爪護腕與掌心劇毒法球 ──
    const sleeveStreamers = [];
    function makeArm(side) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.34, 0.72, 0);
      arm.add(makeLimbSegment(0.075, 0.064, 0.42, jadeSilkMat));

      const elbow = new THREE.Group();
      elbow.position.y = -0.42;
      elbow.add(makeLimbSegment(0.064, 0.052, 0.4, robeMat));

      // 雕銀毒爪護腕
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.16, 8), silverGoldMat);
      bracer.position.y = -0.3;
      elbow.add(bracer);

      // 飄逸半透明幽翠仙俠水袖飄帶
      const streamerPivot = new THREE.Group();
      streamerPivot.position.set(0, -0.26, -0.04);
      const streamer = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.92), sheerMat);
      streamer.position.y = -0.46;
      streamerPivot.add(streamer);
      elbow.add(streamerPivot);
      sleeveStreamers.push({ pivot: streamerPivot, side });

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), skinMat);
      hand.position.y = -0.42;
      elbow.add(hand);

      const orbMat = new THREE.MeshBasicMaterial({ color: 0x32ff88, transparent: true, opacity: 0.45 });
      const handOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), orbMat);
      handOrb.position.set(0, -0.48, 0.06);
      elbow.add(handOrb);

      arm.add(elbow);
      spine.add(arm);
      return { arm, elbow, handOrb, orbMat };
    }
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // 水鬼腳下幽青水紋漣漪環
    const rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.78, 18),
      new THREE.MeshBasicMaterial({ color: 0x4df5ea, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.y = 0.06;
    root.add(rippleRing);

    return {
      root,
      hips,
      spine,
      headGroup,
      legL,
      legR,
      armL,
      armR,
      skirtBack,
      skirtFront,
      spiderBlades,
      sleeveStreamers,
      auraOuter,
      auraInner,
      walkPhase: 0,
      flashMaterials: [robeMat, jadeSilkMat, violetSilkMat, faceMat]
    };
  }

  function animatePoisonWidow(md, { state, moving, punchStage, phasePct }, dt, elapsed) {
    if (md.customModel) {
      const m = md.customModel;
      if (moving) md.walkPhase += dt * 9.8;
      const s = Math.sin(md.walkPhase);
      _waveCloth(m.sashMesh, m.sashBase, elapsed, moving ? 0.14 : 0.07, 4.2);

      // 仙門制式靈石環繞自轉浮動
      const stAngle = elapsed * 1.15;
      m.spiritStoneGroup.position.set(Math.cos(stAngle) * 1.55, 2.25 + Math.sin(elapsed * 2.8) * 0.22, Math.sin(stAngle) * 1.55);
      m.crystal.rotation.y += dt * 1.8;
      m.haloRing.rotation.x += dt * 1.6;
      m.haloRing.rotation.y += dt * 1.2;
      m.haloRing2.rotation.z -= dt * 2.1;

      // 四根背部金屬毒蛛骨刃獨立張合呼吸
      const aggroFlex = (state === 'poison_wind' || state === 'black_mist' || state === 'daggers') ? 0.42 : 0;
      m.spiderLegs.forEach((leg, idx) => {
        leg.pivot.rotation.z = leg.side * (Math.sin(elapsed * 3.6 + idx * 1.2) * 0.16 + aggroFlex);
        leg.pivot.rotation.x = Math.cos(elapsed * 3.0 + idx) * 0.14;
      });

      let bodyY = moving ? Math.abs(s) * 0.08 : Math.sin(elapsed * 2.5) * 0.04;
      let upperX = 0.05, upperY = 0, lArmX = 0, rArmX = 0;
      if (state === 'kneel') {
        bodyY = -0.52; upperX = 0.42; lArmX = -0.3; rArmX = -0.3;
      } else if (state === 'combo') {
        const p = Math.sin((phasePct || 0) * Math.PI);
        if (punchStage === 1) { upperY = -0.5 * p; rArmX = -1.6 * p; }
        else if (punchStage === 2) { upperY = 0.5 * p; lArmX = -1.6 * p; }
        else { upperX = -0.2 * p; lArmX = -1.8 * p; rArmX = -1.8 * p; }
      } else if (state === 'poison_wind' || state === 'black_mist' || state === 'flying_venom' || state === 'daggers') {
        upperX = -0.15; lArmX = -1.45; rArmX = -1.45;
      } else {
        upperX = moving ? 0.12 : 0.05;
        lArmX = moving ? s * 0.5 : Math.sin(elapsed * 2.4) * 0.1;
        rArmX = moving ? -s * 0.5 : -Math.sin(elapsed * 2.4) * 0.1;
      }
      m.charGroup.position.y = bodyY;
      m.upperBody.rotation.x = upperX;
      m.upperBody.rotation.y = upperY;
      m.leftArm.rotation.x = lArmX;
      m.rightArm.rotation.x = rArmX;
      return;
    }
    if (moving) md.walkPhase += dt * 9.8;
    const s = Math.sin(md.walkPhase);
    const c = Math.cos(md.walkPhase);

    let hipsY = 1.22 + (moving ? Math.abs(s) * 0.08 : Math.sin(elapsed * 2.6) * 0.035);
    let hipsRotX = 0;
    let spineX = moving ? 0.14 : 0.04;
    let spineY = moving ? -s * 0.1 : Math.sin(elapsed * 1.5) * 0.05;
    let headX = moving ? -0.05 : Math.sin(elapsed * 2.0) * 0.04;
    let headY = Math.sin(elapsed * 1.2) * 0.09;

    let lHipX = moving ? s * 0.58 : -0.05;
    let lKneeX = moving ? Math.max(0, -c) * 0.68 + 0.08 : 0.08;
    let rHipX = moving ? -s * 0.58 : 0.05;
    let rKneeX = moving ? Math.max(0, c) * 0.68 + 0.08 : 0.08;

    let lArmX = moving ? -s * 0.45 : -0.15;
    let lArmZ = -0.26;
    let lElX = -0.42;
    let rArmX = moving ? s * 0.45 : -0.15;
    let rArmZ = 0.26;
    let rElX = -0.42;

    let bladeSpread = 0.08 + Math.sin(elapsed * 2.8) * 0.06;
    let orbScale = 0.72 + Math.sin(elapsed * 5.0) * 0.14;
    let orbOpacity = 0.36;
    let orbColorHex = 0x32ff88;

    if (state === 'flying_venom') {
      spineX = -0.26;
      headX = -0.35;
      rArmX = -2.45;
      rArmZ = 0.18;
      rElX = -0.08;
      lArmX = -0.7;
      lArmZ = -0.5;
      bladeSpread = 0.48;
      orbScale = 1.8;
      orbOpacity = 0.92;
    } else if (state === 'poison_wind') {
      hipsY = 1.48 + Math.sin(elapsed * 10) * 0.08;
      spineX = -0.18;
      lArmX = -1.45;
      lArmZ = -1.15;
      lElX = -0.12;
      rArmX = -1.45;
      rArmZ = 1.15;
      rElX = -0.12;
      bladeSpread = 0.68;
      orbScale = 2.3 + Math.sin(elapsed * 18) * 0.3;
      orbOpacity = 0.95;
    } else if (state === 'daggers') {
      const flick = Math.sin(elapsed * 28);
      spineY = flick * 0.42;
      lArmX = -1.45 + flick * 0.38;
      lArmZ = -0.48;
      lElX = -0.12;
      rArmX = -1.45 - flick * 0.38;
      rArmZ = 0.48;
      rElX = -0.12;
      bladeSpread = 0.42;
      orbScale = 1.35;
      orbOpacity = 0.78;
    } else if (state === 'black_mist') {
      hipsY = 1.54 + Math.sin(elapsed * 8) * 0.06;
      spineX = -0.12;
      lArmX = -1.7;
      lArmZ = -0.8;
      rArmX = -1.7;
      rArmZ = 0.8;
      bladeSpread = 0.62;
      orbScale = 2.25;
      orbOpacity = 0.95;
      orbColorHex = 0xb84dff;
    } else if (state === 'blink_wait') {
      hipsY = 1.05;
      spineX = 0.28;
      lArmX = -0.95;
      lArmZ = -0.35;
      rArmX = -0.95;
      rArmZ = 0.35;
      bladeSpread = -0.15;
      orbScale = 1.85;
      orbOpacity = 0.9;
      orbColorHex = 0x9b2eff;
    } else if (state === 'blink_blast') {
      spineX = 0.24;
      lArmX = -1.62;
      lArmZ = -0.08;
      lElX = -0.05;
      rArmX = -1.62;
      rArmZ = 0.08;
      rElX = -0.05;
      bladeSpread = 0.72;
      orbScale = 2.6;
      orbOpacity = 0.98;
      orbColorHex = 0x8f22ff;
    } else if (state === 'retreat') {
      hipsRotX = (phasePct || 0) * Math.PI * 2;
      lHipX = -0.7;
      lKneeX = 1.3;
      rHipX = -0.7;
      rKneeX = 1.3;
      bladeSpread = 0.55;
    } else if (state === 'combo') {
      const sw = Math.sin(Math.min(1, phasePct || 0) * Math.PI);
      if (punchStage === 1) {
        spineY = -0.75 + sw * 1.45;
        rArmX = -1.55 * sw - 0.2;
        rElX = -0.15;
        lArmX = -0.6;
      } else if (punchStage === 2) {
        spineY = 0.75 - sw * 1.45;
        lArmX = -1.55 * sw - 0.2;
        lElX = -0.15;
        rArmX = -0.6;
      } else {
        spineX = -0.15 + sw * 0.4;
        spineY = (phasePct || 0) * Math.PI * 2;
        lArmX = -1.85 * sw;
        rArmX = -1.85 * sw;
      }
      bladeSpread = 0.35;
      orbScale = 1.65;
      orbOpacity = 0.88;
    } else if (state === 'kneel') {
      hipsY = 0.64;
      spineX = 0.42;
      headX = 0.28;
      lHipX = -1.1;
      lKneeX = 1.7;
      rHipX = -1.1;
      rKneeX = 1.7;
      lArmX = -0.35;
      rArmX = -0.35;
      bladeSpread = -0.35;
      orbOpacity = 0.08;
    }

    const sp = state === 'combo' || state === 'retreat' || state === 'blink_blast' ? 24 : 13;
    md.hips.position.y = damp(md.hips.position.y, hipsY, sp, dt);
    md.hips.rotation.x = state === 'retreat' ? hipsRotX : damp(md.hips.rotation.x, 0, 16, dt);
    dampRot(md.spine, spineX, spineY, 0, sp, dt);
    if (md.headGroup) dampRot(md.headGroup, headX, headY, 0, 12, dt);
    dampRot(md.legL.hip, lHipX, 0, 0, sp, dt);
    dampRot(md.legL.knee, lKneeX, 0, 0, sp, dt);
    dampRot(md.legR.hip, rHipX, 0, 0, sp, dt);
    dampRot(md.legR.knee, rKneeX, 0, 0, sp, dt);
    dampRot(md.armL.arm, lArmX, 0, lArmZ, sp, dt);
    dampRot(md.armL.elbow, lElX, 0, 0, sp, dt);
    dampRot(md.armR.arm, rArmX, 0, rArmZ, sp, dt);
    dampRot(md.armR.elbow, rElX, 0, 0, sp, dt);

    if (md.skirtBack) {
      md.skirtBack.rotation.x = damp(md.skirtBack.rotation.x, moving ? 0.24 + Math.abs(s) * 0.14 : 0.05, 10, dt);
    }
    if (md.skirtFront) {
      md.skirtFront.rotation.x = damp(md.skirtFront.rotation.x, moving ? -0.14 - Math.abs(c) * 0.1 : -0.02, 10, dt);
    }
    if (md.spiderBlades) {
      for (let i = 0; i < md.spiderBlades.length; i++) {
        const b = md.spiderBlades[i];
        const targetZ = b.baseZ + b.side * (bladeSpread + Math.sin(elapsed * 3.8 + b.phase) * 0.06);
        b.pivot.rotation.z = damp(b.pivot.rotation.z, targetZ, 10, dt);
      }
    }
    if (md.sleeveStreamers) {
      const lift = state === 'poison_wind' ? 0.72 : moving ? 0.38 : 0.12;
      for (let i = 0; i < md.sleeveStreamers.length; i++) {
        const st = md.sleeveStreamers[i];
        st.pivot.rotation.x = damp(st.pivot.rotation.x, lift + Math.sin(elapsed * 4.5 + i * 1.7) * 0.14, 10, dt);
      }
    }
    [md.armL, md.armR].forEach((a) => {
      if (a.handOrb && a.orbMat) {
        const sc = damp(a.handOrb.scale.x, orbScale, 12, dt);
        a.handOrb.scale.setScalar(sc);
        a.handOrb.rotation.y += dt * 4.0;
        a.orbMat.opacity = damp(a.orbMat.opacity, orbOpacity, 12, dt);
        a.orbMat.color.setHex(orbColorHex);
      }
    });
    if (md.auraOuter) md.auraOuter.rotation.z += dt * (state === 'poison_wind' ? 3.2 : 0.75);
    if (md.auraInner) md.auraInner.rotation.z -= dt * (state === 'black_mist' ? 2.6 : 1.05);
  }

  // --------------------------------------------------------------------------
  // 3k. 第二章山路：青雲妖狼（500血/100傷 · 銀青妖毛、體型更威猛）
  // --------------------------------------------------------------------------
  function createCh2WolfMesh() {
    const built = createWolfMesh();
    built.root.scale.setScalar(1.24);
    if (built.flashMaterials && built.flashMaterials.length > 0) {
      built.flashMaterials.forEach((m, idx) => {
        if (m && m.color) {
          m.color.setHex(idx === 0 ? 0x3b4d5e : 0x8fb8cc);
        }
      });
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.86, 20),
      new THREE.MeshBasicMaterial({ color: 0x5eeeff, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    built.root.add(ring);
    return built;
  }

  // --------------------------------------------------------------------------
  // 3l. 第二章青雲水鄉小怪：水鬼（600血/100傷 · 青藍濕衣怨靈、腳下幽藍水環）
  // --------------------------------------------------------------------------
  function createWaterGhostMesh() {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c8b8a, roughness: 0.55 });
    const wetRobeMat = new THREE.MeshStandardMaterial({ color: 0x163640, roughness: 0.42, metalness: 0.16, side: THREE.DoubleSide });
    const kelpMat = new THREE.MeshStandardMaterial({ color: 0x1f5954, roughness: 0.6, side: THREE.DoubleSide });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x6bffea });

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.92, 24),
      new THREE.MeshBasicMaterial({ color: 0x3de8d8, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.05;
    root.add(aura);

    const hips = new THREE.Group();
    hips.position.y = 0.94;
    root.add(hips);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.24, 10), wetRobeMat);
    hips.add(pelvis);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 0.72, 10, 1, true), kelpMat);
    skirt.position.y = -0.36;
    hips.add(skirt);

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.14, -0.06, 0);
      hip.add(makeLimbSegment(0.085, 0.068, 0.44, wetRobeMat));
      const knee = new THREE.Group();
      knee.position.y = -0.44;
      knee.add(makeLimbSegment(0.068, 0.055, 0.44, skinMat));
      hips.add(hip);
      hip.add(knee);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    const spine = new THREE.Group();
    spine.position.y = 0.14;
    hips.add(spine);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.62, 10), wetRobeMat);
    torso.position.y = 0.32;
    torso.castShadow = true;
    spine.add(torso);

    const head = new THREE.Group();
    head.position.y = 0.78;
    spine.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), skinMat);
    head.add(skull);
    // 濕漉凌亂長髮
    const hair = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0x0e1d22, roughness: 0.7 }));
    hair.position.set(0, -0.04, -0.08);
    hair.rotation.x = 0.22;
    head.add(hair);
    [-0.07, 0.07].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
      eye.position.set(ex, 0.02, 0.17);
      head.add(eye);
    });

    function makeArm(side) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.32, 0.56, 0);
      arm.add(makeLimbSegment(0.07, 0.058, 0.38, wetRobeMat));
      const elbow = new THREE.Group();
      elbow.position.y = -0.38;
      elbow.add(makeLimbSegment(0.058, 0.046, 0.36, skinMat));
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 5), new THREE.MeshBasicMaterial({ color: 0x52ffec }));
      claw.rotation.x = Math.PI;
      claw.position.y = -0.44;
      elbow.add(claw);
      arm.add(elbow);
      spine.add(arm);
      return { arm, elbow };
    }
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // 水鬼腳下幽青水紋漣漪環
    const rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.78, 18),
      new THREE.MeshBasicMaterial({ color: 0x4df5ea, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.y = 0.06;
    root.add(rippleRing);

    return {
      root,
      hips,
      spine,
      legL,
      legR,
      armL: armL.arm,
      elbowL: armL.elbow,
      armR: armR.arm,
      elbowR: armR.elbow,
      rippleRing,
      walkPhase: Math.random() * 6.28,
      flashMaterials: [wetRobeMat, kelpMat, skinMat]
    };
  }

  // --------------------------------------------------------------------------
  // 3n. 第二章大 Boss：漕幫大當家・鐵掌翻江（2.75m 魁梧水路霸主、玄鐵金紋巨掌、紅巾飄帶、嗑藥赤金狂化！）
  // --------------------------------------------------------------------------
  function createIronPalmBossMesh() {
    const root = new THREE.Group();

    const vestMat = new THREE.MeshStandardMaterial({ color: 0x6e1418, roughness: 0.56, metalness: 0.16, side: THREE.DoubleSide });
    const darkPantsMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.68, side: THREE.DoubleSide });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc99672, roughness: 0.62 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x262933, metalness: 0.82, roughness: 0.28 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xebb849,
      emissive: 0x4f3006,
      emissiveIntensity: 0.32,
      metalness: 0.88,
      roughness: 0.2
    });
    const palmGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffc94c,
      emissive: 0xff7b1c,
      emissiveIntensity: 0.85,
      metalness: 0.85,
      roughness: 0.22
    });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x16141a, roughness: 0.72 });

    // 腳下霸王翻江金環陣（嗑藥狂化時轉為耀眼赤金！）
    const auraOuterMat = new THREE.MeshBasicMaterial({ color: 0xffb838, transparent: true, opacity: 0.44, side: THREE.DoubleSide });
    const auraOuter = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.85, 36), auraOuterMat);
    auraOuter.rotation.x = -Math.PI / 2;
    auraOuter.position.y = 0.06;
    root.add(auraOuter);

    const enrageHaloMat = new THREE.MeshBasicMaterial({ color: 0xff2b38, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const enrageHalo = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.75, 36), enrageHaloMat);
    enrageHalo.rotation.x = -Math.PI / 2;
    enrageHalo.position.y = 0.09;
    root.add(enrageHalo);

    // 骨盆與鎏金鎮江腰帶 (hips)
    const hips = new THREE.Group();
    hips.position.y = 1.38;
    root.add(hips);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.34, 14), darkPantsMat);
    pelvis.scale.set(1.12, 1, 0.86);
    hips.add(pelvis);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.4, 0.18, 16), goldMat);
    belt.scale.set(1.12, 1, 0.88);
    belt.position.y = 0.08;
    hips.add(belt);

    const beltClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), palmGlowMat);
    beltClasp.position.set(0, 0.08, 0.36);
    hips.add(beltClasp);

    // 紅金武師戰裙擺
    const sashFront = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.04), vestMat);
    sashFront.position.set(0, -0.44, 0.34);
    hips.add(sashFront);
    const sashBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.62, 1.05, 12, 1, true, Math.PI * 0.62, Math.PI * 0.76),
      vestMat
    );
    sashBack.position.y = -0.52;
    hips.add(sashBack);

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.24, -0.08, 0);
      hip.add(makeLimbSegment(0.17, 0.14, 0.64, darkPantsMat));
      const knee = new THREE.Group();
      knee.position.y = -0.64;
      knee.add(makeLimbSegment(0.14, 0.115, 0.64, ironMat));
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.36), ironMat);
      boot.position.set(0, -0.62, 0.08);
      knee.add(boot);
      hips.add(hip);
      hip.add(knee);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    // 魁梧霸王上身 (spine)
    const spine = new THREE.Group();
    spine.position.y = 0.2;
    hips.add(spine);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.38, 0.98, 14), skinMat);
    chest.scale.set(1.18, 1, 0.82);
    chest.position.y = 0.5;
    chest.castShadow = true;
    spine.add(chest);

    // 敞胸紅金漕幫背心左右護胸
    [-1, 1].forEach((side) => {
      const vestSide = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.94, 0.56), vestMat);
      vestSide.position.set(side * 0.36, 0.5, 0.02);
      spine.add(vestSide);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.96, 0.58), goldMat);
      trim.position.set(side * 0.21, 0.5, 0.03);
      spine.add(trim);

      // 玄鐵龍鱗厚重肩甲
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), ironMat);
      pauldron.scale.set(1.15, 0.8, 1.05);
      pauldron.position.set(side * 0.62, 0.92, 0);
      spine.add(pauldron);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 6), goldMat);
      spike.rotation.z = side * -1.1;
      spike.position.set(side * 0.82, 0.98, 0);
      spine.add(spike);
    });

    // 頭部：威嚴霸主、紅巾額帶、雙眼金赤芒
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.18;
    spine.add(headGroup);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), skinMat);
    skull.scale.set(0.96, 1.06, 0.98);
    headGroup.add(skull);
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hairTop.position.y = 0.05;
    headGroup.add(hairTop);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.16), hairMat);
    beard.position.set(0, -0.14, 0.16);
    headGroup.add(beard);

    // 霸王紅巾與飄帶
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.042, 7, 18), vestMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.09;
    headGroup.add(headband);
    const ribbonL = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.72), vestMat);
    ribbonL.position.set(-0.1, -0.2, -0.28);
    ribbonL.rotation.set(0.32, 0, -0.18);
    headGroup.add(ribbonL);
    const ribbonR = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.72), vestMat);
    ribbonR.position.set(0.1, -0.2, -0.28);
    ribbonR.rotation.set(0.32, 0, 0.18);
    headGroup.add(ribbonR);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd24c });
    [-0.09, 0.09].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
      eye.position.set(ex, 0.03, 0.24);
      headGroup.add(eye);
    });

    // 粗壯雙臂與招牌「翻江玄鐵巨掌」！
    function makeArm(side) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.64, 0.86, 0);
      arm.add(makeLimbSegment(0.16, 0.14, 0.52, skinMat));
      const elbow = new THREE.Group();
      elbow.position.y = -0.52;
      elbow.add(makeLimbSegment(0.15, 0.14, 0.48, ironMat));

      // 招牌超大玄鐵金紋巨掌（翻江鐵掌！）＋掌心罡氣環
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.2), palmGlowMat);
      palm.position.set(0, -0.56, 0.04);
      elbow.add(palm);

      const palmAura = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.022, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xffc84a, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      palmAura.rotation.x = Math.PI / 2;
      palmAura.position.set(0, -0.46, 0.02);
      elbow.add(palmAura);

      arm.add(elbow);
      spine.add(arm);
      return { arm, elbow, palm, palmAura };
    }
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // 嗑藥狂化時手中舉起的「仙門禁藥血金丹」
    const pillMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff3248 })
    );
    pillMesh.position.set(0, -0.56, 0.22);
    pillMesh.visible = false;
    armR.elbow.add(pillMesh);

    return {
      root,
      hips,
      spine,
      headGroup,
      legL,
      legR,
      armL,
      armR,
      pillMesh,
      auraOuter,
      auraOuterMat,
      enrageHalo,
      enrageHaloMat,
      eyeMat,
      palmGlowMat,
      walkPhase: 0,
      flashMaterials: [vestMat, darkPantsMat, skinMat, ironMat]
    };
  }

  function animateIronPalmBoss(md, { state, moving, enraged, phasePct }, dt, elapsed) {
    const rate = enraged ? 1.55 : 1.0;
    if (moving) md.walkPhase += dt * 8.6 * rate;
    const s = Math.sin(md.walkPhase);
    const c = Math.cos(md.walkPhase);

    let hipsY = 1.38 + (moving ? Math.abs(s) * 0.1 : Math.sin(elapsed * 2.5 * rate) * 0.04);
    let hipsRotX = 0;
    let spineX = moving ? 0.14 : 0.04;
    let spineY = moving ? -s * 0.1 : 0;
    let lHipX = moving ? s * 0.56 : -0.05;
    let lKneeX = moving ? Math.max(0, -c) * 0.65 + 0.08 : 0.08;
    let rHipX = moving ? -s * 0.56 : 0.05;
    let rKneeX = moving ? Math.max(0, c) * 0.65 + 0.08 : 0.08;
    let lArmX = moving ? -s * 0.48 : -0.18;
    let lArmZ = -0.28;
    let lElX = -0.35;
    let rArmX = moving ? s * 0.48 : -0.18;
    let rArmZ = 0.28;
    let rElX = -0.35;

    if (md.pillMesh) md.pillMesh.visible = false;

    if (state === 'iron_palm') {
      const sw = Math.sin(Math.min(1, phasePct || 0) * Math.PI);
      spineY = -0.6 + sw * 1.4;
      spineX = 0.24 * sw;
      rArmX = -1.65;
      rElX = -0.05;
      lArmX = -1.2;
    } else if (state === 'myriad_swords') {
      spineX = -0.22;
      lArmX = -1.55;
      lArmZ = -1.1;
      rArmX = -1.55;
      rArmZ = 1.1;
    } else if (state === 'hundred_palms') {
      spineX = -0.1;
      lArmX = -1.45;
      lArmZ = -0.6;
      rArmX = -1.45;
      rArmZ = 0.6;
    } else if (state === 'pill_enrage') {
      spineX = -0.35;
      rArmX = -2.1;
      rElX = -0.9;
      lArmX = -0.9;
      lArmZ = -0.75;
      if (md.pillMesh) md.pillMesh.visible = (phasePct || 0) < 0.55;
    } else if (state === 'retreat') {
      hipsRotX = (phasePct || 0) * Math.PI * 2;
      lHipX = -0.7;
      lKneeX = 1.3;
      rHipX = -0.7;
      rKneeX = 1.3;
    } else if (state === 'kneel') {
      hipsY = 0.72;
      spineX = 0.45;
      lHipX = -1.1;
      lKneeX = 1.7;
      rHipX = -1.1;
      rKneeX = 1.7;
    }

    const sp = state === 'iron_palm' || state === 'retreat' ? 24 : 13;
    md.hips.position.y = damp(md.hips.position.y, hipsY, sp, dt);
    md.hips.rotation.x = state === 'retreat' ? hipsRotX : damp(md.hips.rotation.x, 0, 16, dt);
    dampRot(md.spine, spineX, spineY, 0, sp, dt);
    dampRot(md.legL.hip, lHipX, 0, 0, sp, dt);
    dampRot(md.legL.knee, lKneeX, 0, 0, sp, dt);
    dampRot(md.legR.hip, rHipX, 0, 0, sp, dt);
    dampRot(md.legR.knee, rKneeX, 0, 0, sp, dt);
    dampRot(md.armL.arm, lArmX, 0, lArmZ, sp, dt);
    dampRot(md.armL.elbow, lElX, 0, 0, sp, dt);
    dampRot(md.armR.arm, rArmX, 0, rArmZ, sp, dt);
    dampRot(md.armR.elbow, rElX, 0, 0, sp, dt);

    // 嗑藥狂化紅金爆發特效
    if (md.auraOuter) md.auraOuter.rotation.z += dt * (enraged ? 3.2 : 0.8);
    if (md.enrageHalo && md.enrageHaloMat) {
      md.enrageHalo.rotation.z -= dt * 2.6;
      md.enrageHaloMat.opacity = enraged ? 0.58 + Math.sin(elapsed * 12) * 0.16 : 0;
    }
    if (md.auraOuterMat) md.auraOuterMat.color.setHex(enraged ? 0xff2b38 : 0xffb838);
    if (md.eyeMat) md.eyeMat.color.setHex(enraged ? 0xff1e32 : 0xffd24c);
    if (md.palmGlowMat) {
      md.palmGlowMat.emissive.setHex(enraged ? 0xff1f2d : 0xff7b1c);
      md.palmGlowMat.emissiveIntensity = enraged ? 1.55 : 0.85;
    }
    [md.armL.palmAura, md.armR.palmAura].forEach((pa, idx) => {
      if (!pa) return;
      pa.rotation.z += dt * (enraged ? 6.5 : 2.4) * (idx === 0 ? 1 : -1);
      pa.material.color.setHex(enraged ? 0xff3248 : 0xffc84a);
      pa.scale.setScalar(enraged ? 1.25 + Math.sin(elapsed * 14) * 0.1 : 1.0);
    });
  }

  // --------------------------------------------------------------------------
  // 4. 裝備掉落 3D 光球與品階光柱
  // --------------------------------------------------------------------------
  function createLootOrbMesh(rarityKey) {
    const r = window.GAME_DATA.RARITIES[rarityKey] || window.GAME_DATA.RARITIES.common;
    const color = new THREE.Color(r.color);
    const g = new THREE.Group();

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 1),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.18, metalness: 0.45 })
    );
    orb.position.y = 0.78;
    g.add(orb);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.68, 22),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    if (r.tier >= 3) {
      const beamH = r.tier >= 5 ? 10.5 : r.tier >= 4 ? 7.8 : 5.4;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.36, beamH, 12, 1, true),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = beamH / 2;
      g.add(beam);
    }

    return { root: g, orb };
  }

  // --------------------------------------------------------------------------
  // 5. 隱藏洞府 Boss：【血狼神】真正巨型四足太古血狼妖神！（體長 7.5m、雙彎金魔角、血月神輪、炙烈赤焰狼鬃、四足血煞巨爪！）
  // --------------------------------------------------------------------------
  function createBloodWolfGodMesh() {
    const root = new THREE.Group();
    const S = 2.75; // 宏偉巨型四足狼神比例（比血狼王更雄壯威武！）

    const furMat = new THREE.MeshStandardMaterial({
      color: 0x160a10,
      emissive: 0x3b050e,
      emissiveIntensity: 0.48,
      roughness: 0.78
    });
    const maneMat = new THREE.MeshStandardMaterial({
      color: 0x6b0b1a,
      emissive: 0x990c22,
      emissiveIntensity: 0.65,
      roughness: 0.62
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x4a0a16,
      emissive: 0x2e040c,
      emissiveIntensity: 0.42,
      metalness: 0.78,
      roughness: 0.28
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffc84a,
      emissive: 0x8a4e0c,
      emissiveIntensity: 0.48,
      metalness: 0.86,
      roughness: 0.2
    });
    const clawMat = new THREE.MeshStandardMaterial({
      color: 0xff3b52,
      emissive: 0xe6122c,
      emissiveIntensity: 1.05,
      metalness: 0.82,
      roughness: 0.16
    });
    const fangMat = new THREE.MeshBasicMaterial({ color: 0xfff0f2 });
    const bloodGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff223d,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // 腳下血月神陣光環＋盤旋黑血妖霧
    const auraRing = new THREE.Mesh(new THREE.RingGeometry(2.95, 4.1, 48), bloodGlowMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.12;
    root.add(auraRing);

    const mistRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.24, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x360612, transparent: true, opacity: 0.55 })
    );
    mistRing.rotation.x = Math.PI / 2;
    mistRing.position.y = 1.65;
    root.add(mistRing);

    // 巨型四足狼軀幹群組
    const baseBodyY = 0.88 * S;
    const body = new THREE.Group();
    body.position.y = baseBodyY;
    root.add(body);

    // 寬闊結實的狼胸腔、腰腹與後臀（流線猛獸體態）
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.76 * S, 0.62 * S, 0.86 * S), furMat);
    chest.position.set(0, 0.08 * S, 0.34 * S);
    chest.castShadow = true;
    body.add(chest);

    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.58 * S, 0.48 * S, 0.72 * S), furMat);
    waist.position.set(0, 0.02 * S, -0.26 * S);
    waist.castShadow = true;
    body.add(waist);

    const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.66 * S, 0.54 * S, 0.56 * S), furMat);
    haunch.position.set(0, 0.04 * S, -0.64 * S);
    haunch.castShadow = true;
    body.add(haunch);

    // 狼胸玄金血甲護胸＋血月核心
    const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * S, 0.34 * S, 0.55 * S, 10), armorMat);
    chestPlate.rotation.x = Math.PI * 0.42;
    chestPlate.position.set(0, 0.04 * S, 0.64 * S);
    body.add(chestPlate);

    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14 * S, 0), new THREE.MeshBasicMaterial({ color: 0xff3b52 }));
    chestGem.position.set(0, 0.06 * S, 0.88 * S);
    body.add(chestGem);

    // 熾烈赤焰巨狼頸鬃（立體環繞狼頸與雙肩，極具妖神氣勢！）
    const neckMane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52 * S, 0), maneMat);
    neckMane.position.set(0, 0.22 * S, 0.66 * S);
    neckMane.scale.set(1.06, 1.05, 1.12);
    body.add(neckMane);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.16 * S, 0.62 * S, 5), i % 2 === 0 ? maneMat : clawMat);
      tuft.position.set(Math.cos(a) * 0.42 * S, 0.22 * S + Math.sin(a) * 0.24 * S, 0.6 * S);
      tuft.rotation.z = -Math.cos(a) * 0.72;
      tuft.rotation.x = -0.58;
      body.add(tuft);
    }

    // 背脊 7 根巨大血晶妖神骨刺
    for (let i = 0; i < 7; i++) {
      const h = (0.52 - Math.abs(i - 2.5) * 0.06) * S;
      const spineSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11 * S, h, 5), i % 2 === 0 ? clawMat : goldMat);
      spineSpike.position.set(0, 0.4 * S, (0.58 - i * 0.24) * S);
      spineSpike.rotation.x = -0.42;
      body.add(spineSpike);
    }

    // 懸浮於巨狼神背脊上空的【太古血月妖神輪】
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.15 * S, 0.06 * S);
    const haloOuter = new THREE.Mesh(new THREE.RingGeometry(0.82 * S, 0.98 * S, 40), bloodGlowMat);
    haloGroup.add(haloOuter);
    const haloInner = new THREE.Mesh(
      new THREE.RingGeometry(0.54 * S, 0.63 * S, 6),
      new THREE.MeshBasicMaterial({
        color: 0xffd25a,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    haloGroup.add(haloInner);
    body.add(haloGroup);

    // 威嚴巨狼神頭顱（修長狼吻、可動血牙下顎、立耳、雙彎黃金神角、額間血月印！）
    const head = new THREE.Group();
    head.position.set(0, 0.42 * S, 0.98 * S);
    body.add(head);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.5 * S, 0.42 * S, 0.56 * S), furMat);
    skull.castShadow = true;
    head.add(skull);

    // 上顎狼吻與黑鼻尖
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28 * S, 0.2 * S, 0.52 * S), furMat);
    snout.position.set(0, -0.02 * S, 0.44 * S);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14 * S, 0.1 * S, 0.1 * S), new THREE.MeshStandardMaterial({ color: 0x0a0608, roughness: 0.4 }));
    nose.position.set(0, 0.04 * S, 0.7 * S);
    head.add(nose);

    // 可張合咬合的狼下顎（附帶尖銳獠牙！）
    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.14 * S, 0.18 * S);
    const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24 * S, 0.11 * S, 0.46 * S), maneMat);
    jawMesh.position.set(0, -0.03 * S, 0.22 * S);
    jawPivot.add(jawMesh);
    [-1, 1].forEach((side) => {
      const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.032 * S, 0.14 * S, 4), fangMat);
      lFang.position.set(side * 0.08 * S, 0.06 * S, 0.36 * S);
      jawPivot.add(lFang);
    });
    head.add(jawPivot);

    // 上排雙巨獠牙、白熾血瞳、尖立狼耳、雙彎黃金神角
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe0e6 });
    [-1, 1].forEach((side) => {
      const uFang = new THREE.Mesh(new THREE.ConeGeometry(0.038 * S, 0.18 * S, 4), fangMat);
      uFang.position.set(side * 0.095 * S, -0.17 * S, 0.56 * S);
      uFang.rotation.x = Math.PI;
      head.add(uFang);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055 * S, 8, 8), eyeMat);
      eye.scale.set(1.25, 0.75, 0.8);
      eye.position.set(side * 0.17 * S, 0.08 * S, 0.27 * S);
      head.add(eye);

      // 尖銳立起的狼耳
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11 * S, 0.36 * S, 4), maneMat);
      ear.position.set(side * 0.18 * S, 0.34 * S, -0.04 * S);
      ear.rotation.z = -side * 0.18;
      ear.rotation.x = 0.12;
      head.add(ear);

      // 宏偉向後微彎的雙黃金妖神角
      const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.085 * S, 0.74 * S, 6), goldMat);
      hornBase.position.set(side * 0.23 * S, 0.44 * S, -0.14 * S);
      hornBase.rotation.z = -side * 0.44;
      hornBase.rotation.x = -0.58;
      head.add(hornBase);
    });

    // 額間炙烈血月神印
    const browMoon = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * S, 0), new THREE.MeshBasicMaterial({ color: 0xff1e38 }));
    browMoon.scale.set(0.75, 1.4, 0.45);
    browMoon.position.set(0, 0.26 * S, 0.28 * S);
    head.add(browMoon);

    // 巨大蓬鬆赤焰血狼尾
    const tail = new THREE.Group();
    tail.position.set(0, 0.14 * S, -0.92 * S);
    const tailCore = new THREE.Mesh(new THREE.ConeGeometry(0.22 * S, 1.25 * S, 7), maneMat);
    tailCore.rotation.x = -Math.PI * 0.64;
    tailCore.position.set(0, 0.16 * S, -0.46 * S);
    tail.add(tailCore);
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.15 * S, 0.58 * S, 6), clawMat);
    tailTip.rotation.x = -Math.PI * 0.55;
    tailTip.position.set(0, 0.42 * S, -0.92 * S);
    tail.add(tailTip);
    body.add(tail);

    // 四隻粗壯巨型四足狼腿＋赤金護腕＋發光三道血煞巨爪
    function makeWolfGodLeg(x, z, isFront) {
      const hip = new THREE.Group();
      hip.position.set(x * S, -0.1 * S, z * S);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.24 * S, 0.46 * S, 0.28 * S), furMat);
      upper.position.y = -0.2 * S;
      upper.castShadow = true;
      hip.add(upper);

      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.19 * S, 0.42 * S, 0.22 * S), isFront ? armorMat : furMat);
      lower.position.set(0, -0.56 * S, isFront ? 0.03 * S : -0.04 * S);
      lower.castShadow = true;
      hip.add(lower);

      if (isFront) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.13 * S, 0.028 * S, 6, 12), goldMat);
        band.rotation.x = Math.PI / 2;
        band.position.set(0, -0.64 * S, 0.03 * S);
        hip.add(band);
      }

      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.24 * S, 0.14 * S, 0.34 * S), furMat);
      paw.position.set(0, -0.74 * S, 0.09 * S);
      hip.add(paw);

      for (let c = -1; c <= 1; c++) {
        const cl = new THREE.Mesh(new THREE.ConeGeometry(0.034 * S, (isFront ? 0.28 : 0.2) * S, 5), clawMat);
        cl.rotation.x = Math.PI * 0.48;
        cl.position.set(c * 0.075 * S, -0.75 * S, (isFront ? 0.32 : 0.27) * S);
        hip.add(cl);
      }
      body.add(hip);
      return hip;
    }

    const legFL = makeWolfGodLeg(-0.34, 0.56, true);
    const legFR = makeWolfGodLeg(0.34, 0.56, true);
    const legBL = makeWolfGodLeg(-0.32, -0.66, false);
    const legBR = makeWolfGodLeg(0.32, -0.66, false);

    return {
      root,
      body,
      head,
      jawPivot,
      tail,
      legFL,
      legFR,
      legBL,
      legBR,
      haloGroup,
      haloOuter,
      haloInner,
      auraRing,
      mistRing,
      baseBodyY,
      walkPhase: 0,
      flashMaterials: [furMat, maneMat, armorMat]
    };
  }

  function animateBloodWolfGod(md, { state, moving, phasePct }, dt, elapsed) {
    if (moving) md.walkPhase += dt * 11.5;
    const s = Math.sin(md.walkPhase);

    if (md.auraRing) md.auraRing.rotation.z += dt * (state === 'exec_blood_qi' ? 4.5 : 1.6);
    if (md.mistRing) md.mistRing.rotation.z -= dt * 2.1;
    if (md.haloOuter) md.haloOuter.rotation.z += dt * (state === 'exec_blood_qi' ? 6.0 : 1.5);
    if (md.haloInner) md.haloInner.rotation.z -= dt * (state === 'exec_blood_qi' ? 8.2 : 2.5);
    if (md.tail) md.tail.rotation.y = Math.sin(elapsed * (moving ? 10 : 4.2)) * 0.42;

    let bodyY = md.baseBodyY + (moving ? Math.abs(s) * 0.26 : Math.sin(elapsed * 2.6) * 0.08);
    let bodyPitch = 0;
    let bodyYaw = 0;
    let headPitch = moving ? 0.06 : Math.sin(elapsed * 2.0) * 0.05;
    let jawOpen = 0.08 + Math.sin(elapsed * 2.8) * 0.04;
    let fl = moving ? s * 0.78 : 0;
    let fr = moving ? -s * 0.78 : 0;
    let bl = moving ? -s * 0.78 : 0;
    let br = moving ? s * 0.78 : 0;

    if (state === 'charge_blood_qi' || state === 'exec_blood_qi') {
      // 騰空蓄力仰嘯、血月神輪暴轉裂空！
      bodyY = md.baseBodyY + 0.95 + Math.sin(elapsed * 14) * 0.16;
      bodyPitch = -0.32;
      headPitch = -0.42;
      jawOpen = 0.65;
      fl = -0.95 + Math.sin(elapsed * 22) * 0.25;
      fr = -0.95 - Math.sin(elapsed * 22) * 0.25;
      bl = 0.45;
      br = 0.45;
    } else if (state === 'demonic_slash') {
      // 普攻・魔血斬：四足巨狼蓄勢微抬前身，隨後猛然揮動巨狼利爪劈出魔血月牙斬！
      const p = Math.min(1, phasePct || 0);
      if (p < 0.48) {
        const w = p / 0.48;
        bodyY = md.baseBodyY + 0.55 * w;
        bodyPitch = -0.38 * w;
        bodyYaw = -0.32 * w;
        headPitch = -0.18 * w;
        jawOpen = 0.55 * w;
        fl = -1.35 * w;
        fr = -0.75 * w;
        bl = 0.35 * w;
        br = 0.35 * w;
      } else {
        const sw = Math.min(1, (p - 0.48) / 0.35);
        const ease = 1 - Math.pow(1 - sw, 3);
        bodyY = md.baseBodyY + 0.55 * (1 - ease);
        bodyPitch = -0.38 + ease * 0.58;
        bodyYaw = -0.32 + ease * 0.68;
        headPitch = 0.18 * ease;
        jawOpen = 0.58 * (1 - ease * 0.6);
        fl = -1.35 + ease * 2.15;
        fr = -0.75 + ease * 1.45;
        bl = 0.35 * (1 - ease);
        br = 0.35 * (1 - ease);
      }
    } else if (state === 'frenzy_run') {
      // 低伏四足極速狂奔！
      const sprint = Math.sin(elapsed * 26);
      bodyY = md.baseBodyY - 0.25 + Math.abs(sprint) * 0.34;
      bodyPitch = 0.14;
      headPitch = 0.18;
      jawOpen = 0.45;
      fl = sprint * 1.15;
      fr = -sprint * 1.15;
      bl = -sprint * 1.15;
      br = sprint * 1.15;
    } else if (state === 'frenzy_bite') {
      // 血盆大口猛撲撕咬！
      const p = Math.min(1, phasePct || 0);
      const snap = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55;
      bodyY = md.baseBodyY + 0.25 * snap;
      bodyPitch = 0.24;
      headPitch = 0.12;
      jawOpen = p < 0.48 ? 0.82 : 0.08;
      fl = -1.05;
      fr = -1.05;
      bl = 0.72;
      br = 0.72;
    } else if (state === 'summon_pack') {
      // 仰天長嘯召喚十隻血狼！
      bodyY = md.baseBodyY + 0.22;
      bodyPitch = -0.22;
      headPitch = -0.72;
      jawOpen = 0.72;
      fl = -0.25;
      fr = -0.25;
    } else if (state === 'retreat') {
      bodyY = md.baseBodyY + 0.6;
      bodyPitch = -0.35;
      fl = -0.9;
      fr = -0.9;
      bl = 0.9;
      br = 0.9;
    }

    const sp = 18;
    md.body.position.y = damp(md.body.position.y, bodyY, sp, dt);
    md.body.rotation.x = damp(md.body.rotation.x, bodyPitch, sp, dt);
    md.body.rotation.y = damp(md.body.rotation.y, bodyYaw, sp, dt);
    md.head.rotation.x = damp(md.head.rotation.x, headPitch, sp, dt);
    if (md.jawPivot) md.jawPivot.rotation.x = damp(md.jawPivot.rotation.x, jawOpen, 24, dt);
    md.legFL.rotation.x = damp(md.legFL.rotation.x, fl, sp, dt);
    md.legFR.rotation.x = damp(md.legFR.rotation.x, fr, sp, dt);
    md.legBL.rotation.x = damp(md.legBL.rotation.x, bl, sp, dt);
    md.legBR.rotation.x = damp(md.legBR.rotation.x, br, sp, dt);
  }

  // --------------------------------------------------------------------------
  // 5b. 血狼神瞬身絕招：【血狼法相下撲】巨大半透明血紅巨狼頭與雙狼爪妖影法相！
  // --------------------------------------------------------------------------
  function createWolfGodAvatarMesh() {
    const grp = new THREE.Group();
    const avatarMat = new THREE.MeshBasicMaterial({
      color: 0xff1e38,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xff9ea8,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    // 巨大俯衝血狼頭與修長狼吻
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.8), avatarMat);
    head.position.set(0, 4.6, 0.2);
    head.rotation.x = 0.42;
    grp.add(head);
    const headWire = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.35, 2.95), wireMat);
    headWire.position.copy(head.position);
    headWire.rotation.copy(head.rotation);
    grp.add(headWire);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 2.6), avatarMat);
    snout.position.set(0, 3.6, 2.2);
    snout.rotation.x = 0.48;
    grp.add(snout);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.85, 4), avatarMat);
      ear.position.set(side * 1.0, 6.2, -0.3);
      ear.rotation.z = -side * 0.22;
      grp.add(ear);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.5, 6), wireMat);
      horn.position.set(side * 1.25, 6.6, -0.8);
      horn.rotation.z = -side * 0.46;
      horn.rotation.x = -0.35;
      grp.add(horn);
      // 雙巨狼前爪向地面猛撲壓下！
      const paw = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 1.6), avatarMat);
      paw.position.set(side * 2.4, 1.35, 1.5);
      paw.rotation.x = 0.55;
      grp.add(paw);
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.3, 4), wireMat);
        claw.position.set(side * 2.4 + c * 0.36, 0.35, 2.45);
        claw.rotation.x = Math.PI * 0.72;
        grp.add(claw);
      }
    });
    return grp;
  }

  // --------------------------------------------------------------------------
  // 5c. 玩家【狼變身】專屬 3D 靈狼化身（玄藍金紋疾影妖狼，區別於一般野狼！）
  // --------------------------------------------------------------------------
  function createPlayerWolfMesh() {
    const md = buildQuadrupedWolf(1.22, false);
    // 覆寫成帥氣的玄黑血金靈狼色澤＋腳下血金疾風環！
    const heroFur = new THREE.MeshStandardMaterial({
      color: 0x161826,
      emissive: 0x5c1122,
      emissiveIntensity: 0.48,
      roughness: 0.58,
      metalness: 0.25
    });
    const heroMane = new THREE.MeshStandardMaterial({
      color: 0xd9384a,
      emissive: 0x9e1828,
      emissiveIntensity: 0.72,
      roughness: 0.45
    });
    md.flashMaterials.forEach((m, idx) => {
      if (idx === 0) {
        m.color.setHex(heroFur.color.getHex());
        m.emissive.setHex(0x5c1122);
        m.emissiveIntensity = 0.48;
      } else {
        m.color.setHex(heroMane.color.getHex());
        m.emissive.setHex(0x9e1828);
        m.emissiveIntensity = 0.72;
      }
    });
    const wolfAura = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.32, 28),
      new THREE.MeshBasicMaterial({ color: 0xff4d66, transparent: true, opacity: 0.45, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    wolfAura.rotation.x = -Math.PI / 2;
    wolfAura.position.y = 0.08;
    md.root.add(wolfAura);
    md.wolfAura = wolfAura;
    md.root.visible = false;
    return md;
  }

  // --------------------------------------------------------------------------
  // 6. 大河小烏龜 3D 模型（血量 1500 / 撞擊 200 / 半血潛水回血 10~20%）
  // --------------------------------------------------------------------------
  function createRiverTurtleMesh() {
    const root = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x1d4d3e, roughness: 0.65, metalness: 0.16 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x3b7a62, roughness: 0.55 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x4b7d65, roughness: 0.72 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x6bffea });

    const body = new THREE.Group();
    body.position.y = 0.58;
    root.add(body);

    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      shellMat
    );
    shell.scale.set(1.0, 0.78, 1.25);
    body.add(shell);

    const shellRim = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.14, 8, 18), rimMat);
    shellRim.rotation.x = Math.PI / 2;
    shellRim.scale.set(1.0, 1.24, 1);
    body.add(shellRim);

    const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.22, 12), rimMat);
    belly.position.y = -0.12;
    belly.scale.set(1, 1, 1.22);
    body.add(belly);

    // 烏龜頭頸與水靈雙瞳
    const head = new THREE.Group();
    head.position.set(0, 0.08, 1.28);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.52, 8), skinMat);
    neck.rotation.x = Math.PI / 2;
    head.add(neck);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), skinMat);
    snout.scale.set(0.92, 0.82, 1.25);
    snout.position.z = 0.34;
    head.add(snout);
    [-0.22, 0.22].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
      eye.position.set(ex, 0.13, 0.54);
      head.add(eye);
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0x091614 })
      );
      pupil.position.set(ex * 1.05, 0.13, 0.6);
      head.add(pupil);
    });
    body.add(head);

    // 四片靈活划水龜鰭
    const flippers = [];
    [
      [-0.95, 0.65], [0.95, 0.65],
      [-0.88, -0.7], [0.88, -0.7]
    ].forEach(([fx, fz]) => {
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.42), skinMat);
      fl.position.set(fx, -0.1, fz);
      body.add(fl);
      flippers.push(fl);
    });

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 6), skinMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, -0.05, -1.38);
    body.add(tail);

    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.52, 24),
      new THREE.MeshBasicMaterial({ color: 0x52f7ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 0.08;
    root.add(ripple);

    return {
      root,
      body,
      head,
      flippers,
      ripple,
      walkPhase: Math.random() * 6.28,
      flashMaterials: [shellMat, skinMat]
    };
  }

  function animateRiverTurtle(md, { moving, ramming, diving }, dt, elapsed) {
    if (moving || ramming) md.walkPhase += dt * (ramming ? 18 : 8.5);
    const s = Math.sin(md.walkPhase);
    if (md.ripple) {
      md.ripple.rotation.z += dt * (ramming ? 4.2 : 1.3);
      const sc = diving ? 1.45 + Math.sin(elapsed * 12) * 0.18 : 1.0 + Math.sin(elapsed * 3) * 0.06;
      md.ripple.scale.setScalar(sc);
    }
    md.body.position.y = damp(md.body.position.y, diving ? -1.85 : 0.58 + Math.sin(elapsed * 2.8) * 0.08, 9, dt);
    md.head.position.z = damp(md.head.position.z, ramming ? 0.92 : 1.28, 16, dt);
    md.flippers.forEach((fl, i) => {
      fl.rotation.y = (i % 2 === 0 ? 1 : -1) * (0.28 + s * (i < 2 ? 0.48 : -0.36));
    });
  }

  // --------------------------------------------------------------------------
  // 6b. 大河野外 Boss：【河底巨鼋】（HP 30000 · 背負上古石碑的千年巨龜！）
  // --------------------------------------------------------------------------
  function createGiantTurtleBossMesh() {
    const root = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x163834, roughness: 0.62, metalness: 0.24 });
    const goldRuneMat = new THREE.MeshStandardMaterial({
      color: 0x52f7ff,
      emissive: 0x1ac9d9,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.4
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x2a544a, roughness: 0.72 });
    const steleMat = new THREE.MeshStandardMaterial({ color: 0x3b4448, roughness: 0.86, metalness: 0.12 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7efffa });

    const body = new THREE.Group();
    body.position.y = 1.45;
    root.add(body);

    // 巨大玄青古龜背甲（寬 6.2m × 長 7.6m）
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      shellMat
    );
    shell.scale.set(1.02, 0.72, 1.22);
    shell.castShadow = true;
    body.add(shell);

    const shellRim = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.36, 8, 24), skinMat);
    shellRim.rotation.x = Math.PI / 2;
    shellRim.scale.set(1.02, 1.22, 1);
    body.add(shellRim);

    // 背甲周圍發光上古水紋稜角
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 5), goldRuneMat);
      spike.position.set(Math.cos(a) * 3.1, 0.55, Math.sin(a) * 3.6);
      spike.rotation.z = -Math.cos(a) * 0.6;
      spike.rotation.x = Math.sin(a) * 0.6;
      body.add(spike);
    }

    // 招牌核心特徵：背負【上古水行巨石碑】（高聳於龜背之上，刻滿發光玄青水符！）
    const steleGroup = new THREE.Group();
    steleGroup.position.set(0, 2.05, -0.35);
    const steleBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 1.45), steleMat);
    steleGroup.add(steleBase);
    const steleBody = new THREE.Mesh(new THREE.BoxGeometry(2.05, 4.9, 0.72), steleMat);
    steleBody.position.y = 2.75;
    steleGroup.add(steleBody);
    const steleCap = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.9, 6), steleMat);
    steleCap.position.y = 5.55;
    steleGroup.add(steleCap);
    // 石碑正反發光水行古篆陣紋
    for (let r = 0; r < 4; r++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.25 - r * 0.14, 0.24, 0.8), goldRuneMat);
      strip.position.y = 1.4 + r * 0.98;
      steleGroup.add(strip);
    }
    const steleHalo = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 1.98, 28),
      new THREE.MeshBasicMaterial({ color: 0x4ef5ff, transparent: true, opacity: 0.58, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    steleHalo.position.set(0, 3.6, -0.45);
    steleGroup.add(steleHalo);
    body.add(steleGroup);

    // 蒼老霸氣巨龍龜首（完整立體五官：立體吻部＋雙鼻孔＋外凸發光龍眼瞳孔＋怒眉＋雙龍角＋可動下顎尖牙＋飄逸龍鬚！）
    const head = new THREE.Group();
    head.position.set(0, 0.42, 3.55);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.96, 1.75, 10), skinMat);
    neck.rotation.x = Math.PI * 0.44;
    neck.position.set(0, -0.05, 0.2);
    head.add(neck);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.12, 1.65), skinMat);
    skull.position.set(0, 0.36, 1.15);
    head.add(skull);

    // 立體前凸上吻與厚重龜喙
    const snout = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 1.05), skinMat);
    snout.position.set(0, 0.2, 2.12);
    head.add(snout);

    const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.26, 0.95), shellMat);
    noseBridge.position.set(0, 0.58, 2.02);
    head.add(noseBridge);

    // 清晰雙鼻孔
    const darkFeatureMat = new THREE.MeshBasicMaterial({ color: 0x091514 });
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xf4f0dc, roughness: 0.32 });
    [-0.28, 0.28].forEach((nx) => {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), darkFeatureMat);
      nostril.scale.set(1.0, 0.75, 1.2);
      nostril.position.set(nx, 0.46, 2.58);
      head.add(nostril);
    });

    // 口腔內裡（暗紅幽藍喉光）
    const mouthCavity = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.34, 1.05),
      new THREE.MeshBasicMaterial({ color: 0x10282c })
    );
    mouthCavity.position.set(0, -0.14, 1.92);
    head.add(mouthCavity);

    // 上顎四顆銳利龍牙
    [-0.46, -0.2, 0.2, 0.46].forEach((tx, idx) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.085, idx === 0 || idx === 3 ? 0.34 : 0.24, 5), toothMat);
      fang.rotation.x = Math.PI;
      fang.position.set(tx, -0.18, 2.48 - Math.abs(tx) * 0.25);
      head.add(fang);
    });

    // 可開合下顎（樞紐在後方，蓄力吼叫時自然張嘴）
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.2, 1.05);
    const jawPlate = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.38, 1.55), shellMat);
    jawPlate.position.set(0, -0.16, 0.8);
    jaw.add(jawPlate);
    [-0.38, 0.38].forEach((tx) => {
      const lowFang = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 5), toothMat);
      lowFang.position.set(tx, 0.1, 1.38);
      jaw.add(lowFang);
    });
    head.add(jaw);

    // 外凸霸氣雙眼（清楚浮於臉龐左右前側，絕不被頭骨遮擋！）＋怒眉＋後掠龍角＋雙長水鬚
    [-1, 1].forEach((side) => {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 8), shellMat);
      socket.position.set(side * 0.78, 0.64, 1.88);
      head.add(socket);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), eyeMat);
      eye.position.set(side * 0.84, 0.64, 2.02);
      head.add(eye);

      const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.08), darkFeatureMat);
      pupil.position.set(side * 0.87, 0.64, 2.21);
      head.add(pupil);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.42), shellMat);
      brow.position.set(side * 0.74, 0.92, 1.98);
      brow.rotation.z = side * -0.26;
      brow.rotation.y = side * -0.18;
      head.add(brow);

      // 千年蒼龍雙角
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.65, 7), goldRuneMat);
      horn.position.set(side * 0.62, 1.22, 0.68);
      horn.rotation.x = -0.82;
      horn.rotation.z = side * -0.35;
      head.add(horn);

      // 龍龜雙長鬚（清楚位於嘴角外側）
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.02, 2.15, 6), goldRuneMat);
      whisker.position.set(side * 0.95, -0.05, 2.38);
      whisker.rotation.z = side * -0.62;
      whisker.rotation.x = 0.25;
      head.add(whisker);
    });
    body.add(head);

    // 四隻肩關節樞紐巨龜爪足（牢牢錨定於龜甲邊緣，舉腳／重拍絕不脫節變形！）
    const limbs = [];
    [
      [-2.55, 1.95], [2.55, 1.95],
      [-2.45, -2.05], [2.45, -2.05]
    ].forEach(([lx, lz], idx) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.05, lz);
      legPivot.userData.baseY = 0.05;

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 8), skinMat);
      legPivot.add(shoulder);

      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 1.45, 10), skinMat);
      upper.position.y = -0.72;
      legPivot.add(upper);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 1.38), shellMat);
      foot.position.set(0, -1.42, 0.16);
      legPivot.add(foot);

      // 三根巨型青光利爪
      [-0.36, 0, 0.36].forEach((cx) => {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 5), idx < 2 ? goldRuneMat : toothMat);
        claw.rotation.x = Math.PI * 0.48;
        claw.position.set(cx, -1.48, 0.96);
        legPivot.add(claw);
      });

      body.add(legPivot);
      limbs.push(legPivot);
    });

    const auraOuter = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.85, 42),
      new THREE.MeshBasicMaterial({ color: 0x38f2ff, transparent: true, opacity: 0.46, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    auraOuter.rotation.x = -Math.PI / 2;
    auraOuter.position.y = 0.12;
    root.add(auraOuter);

    return {
      root,
      body,
      head,
      jaw,
      limbs,
      steleGroup,
      steleHalo,
      auraOuter,
      walkPhase: 0,
      flashMaterials: [shellMat, skinMat, steleMat]
    };
  }

  function animateGiantTurtleBoss(md, { state, moving, phasePct = 0 }, dt, elapsed) {
    if (moving) md.walkPhase += dt * 5.2;
    const s = Math.sin(md.walkPhase);
    if (md.auraOuter) md.auraOuter.rotation.z += dt * 0.9;
    if (md.steleHalo) md.steleHalo.rotation.z -= dt * 1.4;

    const bob = Math.sin(elapsed * 2.1) * 0.12;
    let bodyY = 1.48 + bob;
    let bodyPitch = 0;
    let headPitch = Math.sin(elapsed * 1.8) * 0.05;
    let jawOpen = 0.04 + Math.max(0, Math.sin(elapsed * 2.1)) * 0.06;
    let frontLegY = 0.05;
    let frontLegRotX = moving ? s * 0.38 : 0;
    let backLegRotX = moving ? -s * 0.38 : 0;

    if (state === 'fountain_stomp') {
      // 噴泉前搖：穩健仰身抬起雙前爪蓄力（張口咆哮），隨後俐落重拍水面（保持水平穩固絕不歪斜沉水！）
      const p = Math.max(0, Math.min(1, phasePct));
      if (p < 0.72) {
        const w = Math.min(1, p / 0.62);
        const ease = 1 - Math.pow(1 - w, 2);
        bodyY = 1.48 + ease * 0.62;
        bodyPitch = -0.2 * ease;
        headPitch = -0.24 * ease;
        jawOpen = 0.06 + ease * 0.38;
        frontLegY = 0.05 + ease * 0.24;
        frontLegRotX = -1.18 * ease;
        backLegRotX = 0.22 * ease;
      } else {
        const sl = Math.min(1, (p - 0.72) / 0.22);
        const ease = 1 - Math.pow(1 - sl, 3);
        bodyY = 2.1 - ease * 0.78;
        bodyPitch = -0.2 + ease * 0.25;
        headPitch = -0.24 + ease * 0.3;
        jawOpen = 0.44 * (1 - ease);
        frontLegY = 0.29 - ease * 0.24;
        frontLegRotX = -1.18 + ease * 1.3;
        backLegRotX = 0.22 * (1 - ease);
      }
    } else if (state === 'cast_fountain') {
      // 拍下後的短暫收勢穩住
      bodyY = 1.38;
      bodyPitch = 0.03;
      headPitch = 0.04;
      jawOpen = 0.06;
      frontLegRotX = 0.08;
    } else if (state === 'charge_tsunami' || state === 'charge_giant_blade') {
      bodyY = 1.85;
      headPitch = -0.22;
      jawOpen = 0.36;
    } else if (state === 'fire_blades') {
      headPitch = -0.1;
      jawOpen = 0.22;
    }

    const sp = state === 'fountain_stomp' ? 18 : 9;
    md.body.position.y = damp(md.body.position.y, bodyY, sp, dt);
    md.body.rotation.x = damp(md.body.rotation.x, bodyPitch, sp, dt);
    md.head.rotation.x = damp(md.head.rotation.x, headPitch, 14, dt);
    if (md.jaw) {
      md.jaw.rotation.x = damp(md.jaw.rotation.x, jawOpen, 14, dt);
    }
    md.limbs.forEach((leg, i) => {
      const isFront = i < 2;
      const baseY = leg.userData && leg.userData.baseY !== undefined ? leg.userData.baseY : 0.05;
      const targetY = isFront ? frontLegY : baseY;
      const targetRot = isFront
        ? ((state === 'fountain_stomp' || state === 'cast_fountain') ? frontLegRotX : (i === 0 ? frontLegRotX : -frontLegRotX))
        : (i === 2 ? backLegRotX : -backLegRotX);
      leg.position.y = damp(leg.position.y, targetY, sp, dt);
      leg.rotation.x = damp(leg.rotation.x, targetRot, sp, dt);
    });
  }

  // --------------------------------------------------------------------------
  // 6c. 河底巨鼋召喚：【萬古亡魂】（HP 3000 / 傷 200 · 幽藍浮空古戰魂！）
  // --------------------------------------------------------------------------
  function createAncientWaterSoulMesh() {
    const root = new THREE.Group();
    const soulMat = new THREE.MeshStandardMaterial({
      color: 0x52f2ff,
      emissive: 0x1ea8c9,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.84,
      roughness: 0.2
    });
    const cloakMat = new THREE.MeshBasicMaterial({
      color: 0x1c7a99,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const body = new THREE.Group();
    body.position.y = 1.45;
    root.add(body);

    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.2, 10, 1, true), cloakMat);
    cloak.position.y = -0.25;
    body.add(cloak);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), soulMat);
    core.position.y = 0.2;
    body.add(core);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), soulMat);
    head.position.y = 0.92;
    body.add(head);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.045, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x9bfff4, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    halo.position.y = 0.95;
    body.add(halo);

    return {
      root,
      body,
      halo,
      flashMaterials: [soulMat]
    };
  }

  // --------------------------------------------------------------------------
  // 6d. 噴泉必殺演出替身：【千古水靈・水神】（歐拉歐拉歐拉疾風連打巨型水神法身！）
  // --------------------------------------------------------------------------
  function createWaterGodStandMesh() {
    const grp = new THREE.Group();
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x3ceeff,
      emissive: 0x16a8ff,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.78,
      metalness: 0.35,
      roughness: 0.18
    });
    const armorMat = new THREE.MeshBasicMaterial({
      color: 0xc2ffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.78, 2.6, 12), standMat);
    torso.position.y = 2.6;
    grp.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), standMat);
    head.position.y = 4.55;
    grp.add(head);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.3, 6), armorMat);
    crown.position.y = 5.45;
    grp.add(crown);
    const backHalo = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.65, 32), armorMat);
    backHalo.position.set(0, 3.6, -0.95);
    grp.add(backHalo);

    const armL = new THREE.Group();
    armL.position.set(-1.5, 3.4, 0.4);
    const fistL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 1.45), armorMat);
    fistL.position.z = 0.9;
    armL.add(fistL);
    grp.add(armL);

    const armR = new THREE.Group();
    armR.position.set(1.5, 3.4, 0.4);
    const fistR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 1.45), armorMat);
    fistR.position.z = 0.9;
    armR.add(fistR);
    grp.add(armR);

    grp.userData = { armL, armR, backHalo };
    return grp;
  }

  // --------------------------------------------------------------------------
  // 6e. 水下龍宮野怪：【水人】（HP 2000 · 傷害 130 · 每個都會發射水線！）
  // --------------------------------------------------------------------------
  function createWatermanMesh() {
    const root = new THREE.Group();
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x2edcff,
      emissive: 0x0e7ca8,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.84,
      roughness: 0.18,
      metalness: 0.22
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xd8ffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const body = new THREE.Group();
    root.add(body);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 1.15, 10), waterMat);
    torso.position.y = 1.45;
    body.add(torso);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), coreMat);
    core.position.set(0, 1.5, 0.12);
    body.add(core);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), waterMat);
    head.position.y = 2.3;
    body.add(head);
    [-0.12, 0.12].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), coreMat);
      eye.position.set(ex, 2.34, 0.3);
      body.add(eye);
    });

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.92, 8), waterMat);
    legL.position.set(-0.2, 0.48, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.92, 8), waterMat);
    legR.position.set(0.2, 0.48, 0);
    body.add(legL, legR);

    const armL = new THREE.Group();
    armL.position.set(-0.56, 1.85, 0);
    const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.82, 8), waterMat);
    armLMesh.position.y = -0.36;
    armL.add(armLMesh);

    const armR = new THREE.Group();
    armR.position.set(0.56, 1.85, 0);
    const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.82, 8), waterMat);
    armRMesh.position.y = -0.36;
    armR.add(armRMesh);
    body.add(armL, armR);

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.95, 20),
      new THREE.MeshBasicMaterial({ color: 0x48f2ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.08;
    root.add(aura);

    return {
      root,
      body,
      core,
      armL,
      armR,
      legL,
      legR,
      aura,
      walkPhase: Math.random() * 6.28,
      flashMaterials: [waterMat]
    };
  }

  function animateWaterman(md, { moving, casting }, dt, elapsed) {
    if (moving) md.walkPhase += dt * 7.5;
    const s = Math.sin(md.walkPhase);
    md.body.position.y = Math.sin(elapsed * 3.4 + md.walkPhase) * 0.1;
    if (md.core) md.core.rotation.y += dt * 3.5;
    if (md.aura) md.aura.rotation.z += dt * (casting ? 5.5 : 1.4);
    md.legL.rotation.x = moving ? s * 0.5 : 0;
    md.legR.rotation.x = moving ? -s * 0.5 : 0;
    const armTarget = casting ? -Math.PI * 0.52 : (moving ? -s * 0.4 : 0);
    md.armL.rotation.x = damp(md.armL.rotation.x, armTarget, 14, dt);
    md.armR.rotation.x = damp(md.armR.rotation.x, casting ? -Math.PI * 0.52 : (moving ? s * 0.4 : 0), 14, dt);
  }

  // --------------------------------------------------------------------------
  // 6f. 3D 傳奇三叉戟模型工廠（水人王手持／投擲迴旋 & 玩家連點兩下迴旋投擲共用！）
  // --------------------------------------------------------------------------
  function createTridentProjectileMesh(scale = 1.0) {
    const grp = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd55c,
      emissive: 0x9c6010,
      emissiveIntensity: 0.62,
      metalness: 0.85,
      roughness: 0.2
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x6ef8ff,
      emissive: 0x1ed8ff,
      emissiveIntensity: 0.95,
      metalness: 0.4,
      roughness: 0.18
    });

    // 指向 +Z 方向，方便 lookAt 瞄準目標飛行！
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 3.2, 8), goldMat);
    shaft.rotation.x = Math.PI / 2;
    grp.add(shaft);

    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.16), goldMat);
    cross.position.z = 1.48;
    grp.add(cross);

    const mid = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.05, 6), bladeMat);
    mid.rotation.x = Math.PI / 2;
    mid.position.z = 2.08;
    grp.add(mid);

    [-0.42, 0.42].forEach((tx) => {
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.85, 6), bladeMat);
      prong.rotation.x = Math.PI / 2;
      prong.rotation.z = tx < 0 ? 0.16 : -0.16;
      prong.position.set(tx, 0, 1.92);
      grp.add(prong);
    });

    const spinRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.06, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x62f7ff, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    spinRing.position.z = 1.25;
    grp.add(spinRing);

    grp.scale.setScalar(scale);
    grp.userData = { spinRing };
    return grp;
  }

  // --------------------------------------------------------------------------
  // 6g. 水下小 Boss：【水人王】（HP 5000 · 攻擊 300 · 三叉戟投擲＆突刺！）
  // --------------------------------------------------------------------------
  function createWaterKingBossMesh() {
    const root = new THREE.Group();
    const kingMat = new THREE.MeshStandardMaterial({
      color: 0x168fff,
      emissive: 0x0a4ea8,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.88,
      roughness: 0.18,
      metalness: 0.28
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd252,
      emissive: 0x8f560c,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.22
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff3a3 });

    const body = new THREE.Group();
    root.add(body);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.62, 1.85, 12), kingMat);
    torso.position.y = 2.15;
    body.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 0.85), goldMat);
    chestPlate.position.set(0, 2.38, 0.15);
    body.add(chestPlate);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), kingMat);
    head.position.y = 3.55;
    body.add(head);

    // 海皇黃金三叉冠
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.48, 0.26, 10), goldMat);
    crownBase.position.y = 4.02;
    body.add(crownBase);
    [-0.32, 0, 0.32].forEach((cx, i) => {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, i === 1 ? 0.68 : 0.48, 5), goldMat);
      sp.position.set(cx, 4.35, 0.12);
      body.add(sp);
    });
    [-0.18, 0.18].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), eyeMat);
      eye.position.set(ex, 3.6, 0.46);
      body.add(eye);
    });

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 1.35, 8), kingMat);
    legL.position.set(-0.36, 0.72, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 1.35, 8), kingMat);
    legR.position.set(0.36, 0.72, 0);
    body.add(legL, legR);

    const armL = new THREE.Group();
    armL.position.set(-1.05, 2.85, 0);
    const aL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 1.32, 8), kingMat);
    aL.position.y = -0.58;
    armL.add(aL);
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(1.05, 2.85, 0);
    const aR = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 1.32, 8), kingMat);
    aR.position.y = -0.58;
    armR.add(aR);

    // 手持巨型海皇傳奇三叉戟
    const trident = createTridentProjectileMesh(1.15);
    trident.position.set(0.1, -1.15, 0.55);
    armR.add(trident);
    body.add(armR);

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.15, 32),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.56, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.1;
    root.add(aura);

    return {
      root,
      body,
      armL,
      armR,
      legL,
      legR,
      trident,
      aura,
      walkPhase: 0,
      flashMaterials: [kingMat, goldMat]
    };
  }

  function animateWaterKingBoss(md, { state, moving, hasTrident = true }, dt, elapsed) {
    if (moving) md.walkPhase += dt * 6.8;
    const s = Math.sin(md.walkPhase);
    md.body.position.y = Math.sin(elapsed * 2.8) * 0.12;
    if (md.aura) md.aura.rotation.z += dt * 1.6;
    if (md.trident) md.trident.visible = hasTrident;

    md.legL.rotation.x = moving ? s * 0.45 : 0;
    md.legR.rotation.x = moving ? -s * 0.45 : 0;

    let rX = moving ? s * 0.35 : -0.18;
    let lX = moving ? -s * 0.35 : 0;
    if (state === 'charge_thrust') {
      rX = 0.65;
      lX = -0.55;
    } else if (state === 'exec_thrust') {
      rX = -1.42;
      lX = 0.4;
    } else if (state === 'charge_throw') {
      rX = -2.35;
      lX = -0.65;
    } else if (state === 'wait_trident') {
      rX = -0.95;
      lX = -0.35;
    }
    md.armR.rotation.x = damp(md.armR.rotation.x, rX, 16, dt);
    md.armL.rotation.x = damp(md.armL.rotation.x, lX, 12, dt);
  }

  // --------------------------------------------------------------------------
  // 6h. 青雲宗外門弟子：【青雲弟子】（HP 3000 · 傷 150 · 血量 <=30% 御劍飛天！）
  // --------------------------------------------------------------------------
  function createQingyunDiscipleMesh() {
    const root = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x1c3a5e, emissive: 0x0a182b, emissiveIntensity: 0.32, roughness: 0.58 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe09b34, emissive: 0x7a380c, emissiveIntensity: 0.52, roughness: 0.38 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c7a4, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.85 });
    const swordMat = new THREE.MeshStandardMaterial({
      color: 0xbff7ff,
      emissive: 0x32d6ff,
      emissiveIntensity: 0.82,
      metalness: 0.72,
      roughness: 0.18
    });

    const body = new THREE.Group();
    root.add(body);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.92, 10), robeMat);
    skirt.position.y = 0.5;
    body.add(skirt);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.78, 10), robeMat);
    torso.position.y = 1.28;
    body.add(torso);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.16, 10), trimMat);
    sash.position.y = 0.98;
    body.add(sash);

    const shoulderTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.38), trimMat);
    shoulderTrim.position.y = 1.62;
    body.add(shoulderTrim);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skinMat);
    head.position.y = 1.92;
    body.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.255, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hair.position.y = 1.96;
    body.add(hair);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hairMat);
    bun.position.y = 2.24;
    body.add(bun);

    const armL = new THREE.Group();
    armL.position.set(-0.42, 1.56, 0);
    const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.65, 8), robeMat);
    sleeveL.position.y = -0.3;
    armL.add(sleeveL);
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.42, 1.56, 0);
    const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.65, 8), robeMat);
    sleeveR.position.y = -0.3;
    armR.add(sleeveR);
    const handSword = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 0.12), swordMat);
    handSword.rotation.x = Math.PI * 0.45;
    handSword.position.set(0, -0.58, 0.48);
    armR.add(handSword);
    body.add(armR);

    // 腳下御劍飛劍（血量 <=30% 御劍飛天時亮起並承載弟子御空！）
    // 腳下微紅敵方識別光環（在青玄廣場上遠遠即可一眼鎖定青雲弟子！）
    const enemyRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.78, 20),
      new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false })
    );
    enemyRing.rotation.x = -Math.PI / 2;
    enemyRing.position.y = 0.05;
    root.add(enemyRing);

    const flightSword = new THREE.Group();
    flightSword.position.set(0, 0.04, 0);
    flightSword.visible = false;
    const fBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 2.35), swordMat);
    flightSword.add(fBlade);
    const fRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.05, 22),
      new THREE.MeshBasicMaterial({ color: 0x52f7ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    fRing.rotation.x = -Math.PI / 2;
    flightSword.add(fRing);
    root.add(flightSword);

    return {
      root,
      body,
      armL,
      armR,
      handSword,
      flightSword,
      fRing,
      walkPhase: Math.random() * 6.28,
      flashMaterials: [robeMat, trimMat]
    };
  }

  function animateQingyunDisciple(md, { moving, flying, attackAnim }, dt, elapsed) {
    if (moving && !flying) md.walkPhase += dt * 8.0;
    const s = Math.sin(md.walkPhase);
    if (md.flightSword) {
      md.flightSword.visible = !!flying;
      if (flying && md.fRing) md.fRing.rotation.z += dt * 4.5;
    }
    if (md.handSword) md.handSword.visible = !flying;
    md.body.position.y = flying ? 0.12 + Math.sin(elapsed * 4.5) * 0.14 : Math.abs(s) * (moving ? 0.06 : 0);
    md.armL.rotation.x = flying ? -0.55 : (moving ? -s * 0.42 : 0);
    md.armR.rotation.x = attackAnim > 0
      ? -1.45
      : (flying ? -0.95 : (moving ? s * 0.42 : -0.2));
  }

  // --------------------------------------------------------------------------
  // 6i. 青雲宗外門長老：【趙無極】（仙風道骨修長八頭身劍仙建模：雲紋青白長袍、飄逸披帛、背後旋轉仙環、三柄浮空靈劍！）
  // --------------------------------------------------------------------------
  function createZhaoWujiMesh() {
    const root = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x162e47, emissive: 0x071a2e, emissiveIntensity: 0.34, roughness: 0.48 });
    const innerRobeMat = new THREE.MeshStandardMaterial({ color: 0xd8eef5, emissive: 0x1d4b63, emissiveIntensity: 0.22, roughness: 0.52 });
    const mistSilkMat = new THREE.MeshBasicMaterial({
      color: 0x9cf7ff,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf2ca6b,
      emissive: 0x7c5012,
      emissiveIntensity: 0.55,
      metalness: 0.78,
      roughness: 0.24
    });
    const jadeAccentMat = new THREE.MeshStandardMaterial({
      color: 0x45d4c8,
      emissive: 0x147a78,
      emissiveIntensity: 0.62,
      roughness: 0.26,
      metalness: 0.32
    });
    const crimsonAccentMat = new THREE.MeshStandardMaterial({
      color: 0xa82432,
      emissive: 0x4a0b14,
      emissiveIntensity: 0.42,
      roughness: 0.48
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0ccb0, roughness: 0.6 });
    const silverHairMat = new THREE.MeshStandardMaterial({ color: 0xe6eff5, emissive: 0x3b4d5e, emissiveIntensity: 0.2, roughness: 0.45 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7afff2 });
    const redGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff2228,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xdcfaff,
      emissive: 0x34d4ff,
      emissiveIntensity: 0.85,
      metalness: 0.88,
      roughness: 0.12
    });
    const bladeAuraMat = new THREE.MeshBasicMaterial({
      color: 0xff2a22,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    // 修長仙尊身形（標準八頭身挺拔比例，總高約 3.2m，徹底告別胖短 Q 版！）
    const body = new THREE.Group();
    body.scale.setScalar(1.22);
    root.add(body);

    // 1. 修長垂墜仙袍下裳（內白外青、四片分叉飄逸下擺＋金邊滾線）
    const innerSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.32, 1.24, 12), innerRobeMat);
    innerSkirt.position.y = 0.64;
    innerSkirt.castShadow = true;
    body.add(innerSkirt);

    const robeFront = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.18, 0.045), robeMat);
    robeFront.position.set(0, 0.62, 0.24);
    robeFront.rotation.x = -0.06;
    body.add(robeFront);
    const frontGoldStrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.16, 0.052), goldTrimMat);
    frontGoldStrip.position.set(0, 0.62, 0.245);
    frontGoldStrip.rotation.x = -0.06;
    body.add(frontGoldStrip);

    const robeBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.24, 0.05), robeMat);
    robeBack.position.set(0, 0.64, -0.23);
    robeBack.rotation.x = 0.1;
    body.add(robeBack);

    const robeSides = [];
    [-1, 1].forEach((side) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.16, 0.34), robeMat);
      panel.position.set(side * 0.24, 0.62, 0);
      panel.rotation.z = side * 0.1;
      body.add(panel);
      robeSides.push(panel);
    });

    // 2. 挺拔收腰上身與交領右衽青雲長老仙袍（俐落收腰＋高立領）
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.19, 0.84, 12), robeMat);
    torso.position.y = 1.62;
    torso.scale.set(1.06, 1.0, 0.72);
    torso.castShadow = true;
    body.add(torso);

    // 交領白玉內襯 V 領與金線描邊
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.56, 0.04), innerRobeMat);
    lapelL.position.set(-0.07, 1.72, 0.19);
    lapelL.rotation.z = -0.32;
    body.add(lapelL);
    const lapelR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.56, 0.04), goldTrimMat);
    lapelR.position.set(0.07, 1.72, 0.195);
    lapelR.rotation.z = 0.32;
    body.add(lapelR);

    // 仙氣高立領
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 12, 1, true, Math.PI * 0.3, Math.PI * 1.4), goldTrimMat);
    collar.position.set(0, 2.04, -0.02);
    body.add(collar);

    // 纖細鎏金玉帶＋垂掛碧玉流蘇佩
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.11, 12), goldTrimMat);
    belt.position.y = 1.24;
    belt.scale.set(1.06, 1, 0.76);
    body.add(belt);
    const beltJade = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), jadeAccentMat);
    beltJade.position.set(0, 1.24, 0.19);
    body.add(beltJade);

    // 輕盈雲紋雙肩披肩（不臃腫，展現仙尊寬肩輪廓）
    [-0.32, 0.32].forEach((sx) => {
      const shCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.26), goldTrimMat);
      shCap.position.set(sx, 2.02, 0);
      shCap.rotation.z = sx < 0 ? 0.28 : -0.28;
      body.add(shCap);
    });

    // 3. 飄逸修長雲紗外氅披風（從雙肩輕盈垂落至腳踝）
    const cape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 1.92),
      new THREE.MeshStandardMaterial({ color: 0x10253b, emissive: 0x061524, emissiveIntensity: 0.35, roughness: 0.62, side: THREE.DoubleSide })
    );
    cape.position.set(0, 1.12, -0.25);
    cape.rotation.x = 0.12;
    body.add(cape);

    // 4. 仙尊專屬【背後旋轉青金仙輪】＋【雙條懸浮飄動仙氣披帛】＋【三柄護身懸浮青雲靈劍】！
    const immortalHaloGroup = new THREE.Group();
    immortalHaloGroup.position.set(0, 1.95, -0.34);
    const haloOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.022, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0x7ef7ff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const haloInner = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.47, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.68, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    immortalHaloGroup.add(haloOuter, haloInner);
    body.add(immortalHaloGroup);

    // 雙條飄動仙氣披帛（環繞肩後如仙人雲帶！）
    const silkRibbons = [];
    [-1, 1].forEach((side) => {
      const ribGroup = new THREE.Group();
      ribGroup.position.set(side * 0.28, 1.98, -0.14);
      const upperArc = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.042, 6, 18, Math.PI * 0.82), mistSilkMat);
      upperArc.position.set(side * 0.16, 0.14, -0.06);
      upperArc.rotation.z = side < 0 ? 0.45 : -Math.PI + 0.45;
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 1.45), mistSilkMat);
      tail.position.set(side * 0.48, -0.58, -0.16);
      tail.rotation.z = side * 0.18;
      tail.rotation.x = 0.18;
      ribGroup.add(upperArc, tail);
      body.add(ribGroup);
      silkRibbons.push(ribGroup);
    });

    // 背後三柄懸浮護身青雲小靈劍
    const orbitSwordGroup = new THREE.Group();
    orbitSwordGroup.position.set(0, 1.88, -0.44);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const miniSw = new THREE.Group();
      const mb = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.78, 0.02), bladeMat);
      const mg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.03), goldTrimMat);
      mg.position.y = -0.32;
      miniSw.add(mb, mg);
      miniSw.position.set(Math.cos(ang) * 0.66, Math.sin(ang) * 0.46, 0);
      miniSw.rotation.z = ang - Math.PI / 2;
      orbitSwordGroup.add(miniSw);
    }
    body.add(orbitSwordGroup);

    // 5. 修長頸部＋清癯俊逸劍仙頭顱、蓮花玉冠、飄逸銀髮與三綹仙鬚（比例精準絕不顯大頭！）
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.17, 10), skinMat);
    neck.position.y = 2.11;
    body.add(neck);

    const head = new THREE.Group();
    head.position.y = 2.31;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 12), skinMat);
    skull.scale.set(0.92, 1.08, 0.95);
    head.add(skull);

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), silverHairMat);
    hairCap.scale.set(0.94, 1.06, 0.98);
    hairCap.position.y = 0.03;
    head.add(hairCap);

    // 飄揚銀白長髮垂於背後
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.06), silverHairMat);
    backHair.position.set(0, -0.44, -0.14);
    backHair.rotation.x = 0.14;
    head.add(backHair);

    // 蓮花青金玉冠與冠帶
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.092, 0.16, 8), goldTrimMat);
    crownBase.position.y = 0.25;
    head.add(crownBase);
    const crownJade = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), jadeAccentMat);
    crownJade.position.set(0, 0.28, 0.06);
    head.add(crownJade);
    const crownPin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.028), goldTrimMat);
    crownPin.position.y = 0.27;
    head.add(crownPin);

    // 飄逸修長銀白仙鬚（纖細飄灑，仙風道骨！）
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.42, 8), silverHairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.28, 0.13);
    head.add(beard);

    // 銳利劍眉＋冷冽雙眼（劍御時雙眼爆燃赤紅眼芒！）
    [-0.064, 0.064].forEach((ex) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.02, 0.025), silverHairMat);
      brow.position.set(ex, 0.065, 0.155);
      brow.rotation.z = ex < 0 ? -0.22 : 0.22;
      head.add(brow);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), eyeMat);
      eye.position.set(ex, 0.022, 0.152);
      head.add(eye);
      const flare = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.88, 6), redGlowMat);
      flare.rotation.x = Math.PI / 2;
      flare.position.set(ex, 0.022, 0.56);
      head.add(flare);
    });
    body.add(head);

    // 6. 修長仙袍廣袖雙臂（左持玉葫蘆／右執修長青雲仙劍）
    const armL = new THREE.Group();
    armL.position.set(-0.34, 1.94, 0);
    const upperL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.11, 0.44, 8), robeMat);
    upperL.position.y = -0.22;
    const cuffL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.44, 8), innerRobeMat);
    cuffL.position.y = -0.62;
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
    handL.position.y = -0.86;
    armL.add(upperL, cuffL, handL);

    const gourdGroup = new THREE.Group();
    const gourdMat = new THREE.MeshStandardMaterial({ color: 0xe3b14f, emissive: 0x6b3e0a, emissiveIntensity: 0.48, roughness: 0.3, metalness: 0.32 });
    const gBot = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), gourdMat);
    const gTop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), gourdMat);
    gTop.position.y = 0.17;
    const gNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.09, 8), crimsonAccentMat);
    gNeck.position.y = 0.26;
    gourdGroup.add(gBot, gTop, gNeck);
    gourdGroup.position.set(0.02, -0.9, 0.12);
    gourdGroup.visible = false;
    armL.add(gourdGroup);
    body.add(armL);

    // 腰間常駐精巧仙酒玉葫蘆
    const hipGourd = gourdGroup.clone();
    hipGourd.visible = true;
    hipGourd.position.set(-0.26, 1.18, 0.08);
    hipGourd.rotation.z = 0.32;
    body.add(hipGourd);

    const armR = new THREE.Group();
    armR.position.set(0.34, 1.94, 0);
    const upperR = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.11, 0.44, 8), robeMat);
    upperR.position.y = -0.22;
    const cuffR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.44, 8), innerRobeMat);
    cuffR.position.y = -0.62;
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
    handR.position.y = -0.86;
    armR.add(upperR, cuffR, handR);

    // 纖長鋒銳【青雲長老神劍】（全長 2.5m，劍御期間通體赤紅燃燒！）
    const swordGroup = new THREE.Group();
    swordGroup.position.set(0, -0.86, 0.06);
    swordGroup.rotation.x = Math.PI * 0.46;
    const sHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.34, 8), crimsonAccentMat);
    swordGroup.add(sHilt);
    const sGuard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.085), goldTrimMat);
    sGuard.position.y = 0.19;
    swordGroup.add(sGuard);
    const sBlade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.15, 0.036), bladeMat);
    sBlade.position.y = 1.28;
    swordGroup.add(sBlade);
    const sTip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.38, 4), bladeMat);
    sTip.position.y = 2.52;
    sTip.rotation.y = Math.PI / 4;
    swordGroup.add(sTip);
    const sRedAura = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 2.5, 8, 1, true), bladeAuraMat);
    sRedAura.position.y = 1.38;
    swordGroup.add(sRedAura);
    armR.add(swordGroup);
    body.add(armR);

    // 腳下長老青金飛劍（50% 血量以下御劍升空時顯現！）
    const flyingSword = new THREE.Group();
    flyingSword.position.set(0, 0.1, 0);
    flyingSword.visible = false;
    const fBlade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 3.85), bladeMat);
    flyingSword.add(fBlade);
    const fGuard = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.22), goldTrimMat);
    fGuard.position.z = -1.55;
    flyingSword.add(fGuard);
    const fRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.55, 32),
      new THREE.MeshBasicMaterial({ color: 0x6ef8ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    fRing.rotation.x = -Math.PI / 2;
    flyingSword.add(fRing);
    root.add(flyingSword);

    // 【劍御】3 秒周身殘影劍幕防護結界（高速旋轉的 12 道紅白殘影刀輪！）
    const bladeBarrierGroup = new THREE.Group();
    bladeBarrierGroup.position.y = 1.9;
    bladeBarrierGroup.visible = false;
    const barrierRingMat = new THREE.MeshBasicMaterial({
      color: 0xff4048,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const barrierSilverMat = new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(4.8 + (i % 3) * 0.72, 0.09, 6, 18, Math.PI * 0.65),
        i % 2 === 0 ? barrierRingMat : barrierSilverMat
      );
      arc.rotation.set(Math.PI / 2 + (i % 3 - 1) * 0.42, (i % 4) * 0.35, a);
      arc.position.y = ((i % 3) - 1) * 0.85;
      bladeBarrierGroup.add(arc);
    }
    const barrierFloorRing = new THREE.Mesh(
      new THREE.RingGeometry(5.8, 6.45, 42),
      new THREE.MeshBasicMaterial({ color: 0xff2b38, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false })
    );
    barrierFloorRing.rotation.x = -Math.PI / 2;
    barrierFloorRing.position.y = -1.75;
    bladeBarrierGroup.add(barrierFloorRing);
    root.add(bladeBarrierGroup);

    // 腳下青金雲紋仙陣
    const elderAura = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.58, 36),
      new THREE.MeshBasicMaterial({ color: 0x7ef7ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    elderAura.rotation.x = -Math.PI / 2;
    elderAura.position.y = 0.08;
    root.add(elderAura);

    return {
      root,
      body,
      head,
      backHair,
      cape,
      robeBack,
      robeSides,
      immortalHaloGroup,
      haloOuter,
      haloInner,
      silkRibbons,
      orbitSwordGroup,
      armL,
      armR,
      swordGroup,
      gourdGroup,
      hipGourd,
      flyingSword,
      fRing,
      bladeBarrierGroup,
      elderAura,
      eyeMat,
      redGlowMat,
      bladeMat,
      bladeAuraMat,
      walkPhase: 0,
      flashMaterials: [robeMat, innerRobeMat]
    };
  }

  function animateZhaoWuji(md, { state, moving, flying, redHeat = 0, phasePct = 0 }, dt, elapsed) {
    if (moving && !flying) md.walkPhase += dt * 7.2;
    const s = Math.sin(md.walkPhase);

    if (md.elderAura) md.elderAura.rotation.z += dt * 1.1;
    if (md.haloOuter) md.haloOuter.rotation.z += dt * 0.85;
    if (md.haloInner) md.haloInner.rotation.z -= dt * 1.35;
    if (md.orbitSwordGroup) {
      md.orbitSwordGroup.rotation.z += dt * (state === 'sword_defense' ? 8.5 : 1.45);
      md.orbitSwordGroup.position.y = 1.88 + Math.sin(elapsed * 2.8) * 0.06;
    }
    if (md.silkRibbons) {
      md.silkRibbons.forEach((rib, idx) => {
        const sign = idx === 0 ? -1 : 1;
        rib.rotation.x = 0.14 + (moving || flying ? 0.28 : 0) + Math.sin(elapsed * 3.4 + idx * 1.5) * 0.12;
        rib.rotation.z = sign * (0.08 + Math.cos(elapsed * 2.7 + idx) * 0.09);
      });
    }
    if (md.backHair) {
      md.backHair.rotation.x = 0.16 + (moving || flying ? 0.34 : 0.04) + Math.sin(elapsed * 4.5) * 0.07;
    }
    if (md.robeBack) {
      md.robeBack.rotation.x = 0.1 + (moving || flying ? 0.28 : 0.03) + Math.sin(elapsed * 3.8) * 0.05;
    }
    if (md.flyingSword) {
      md.flyingSword.visible = Boolean(flying);
      if (flying) {
        md.flyingSword.position.y = 0.08 + Math.sin(elapsed * 5.2) * 0.08;
        md.fRing.rotation.z += dt * 3.8;
      }
    }

    // 雙眼與劍身熾紅變化（劍御蓄力與紅眼重劈時通體燒紅！）
    const hot = Math.max(0, Math.min(1, redHeat));
    if (hot > 0.05) {
      md.eyeMat.color.setHex(0xff1e24);
      md.redGlowMat.opacity = 0.88 * hot;
      md.bladeMat.color.setHex(0xff7866);
      md.bladeMat.emissive.setHex(0xff1810);
      md.bladeMat.emissiveIntensity = 0.9 + hot * 1.4;
      md.bladeAuraMat.opacity = 0.74 * hot;
    } else {
      md.eyeMat.color.setHex(0x7afff2);
      md.redGlowMat.opacity = 0;
      md.bladeMat.color.setHex(0xdcfaff);
      md.bladeMat.emissive.setHex(0x34d4ff);
      md.bladeMat.emissiveIntensity = 0.85;
      md.bladeAuraMat.opacity = 0;
    }

    // 劍御 3 秒殘影劍幕高速狂轉！
    if (md.bladeBarrierGroup) {
      md.bladeBarrierGroup.visible = state === 'sword_defense';
      if (md.bladeBarrierGroup.visible) {
        md.bladeBarrierGroup.rotation.y += dt * 22.0;
        md.bladeBarrierGroup.children.forEach((ch, idx) => {
          if (idx < 12) ch.rotation.z += dt * (idx % 2 === 0 ? 16 : -18);
        });
      }
    }

    // 飲酒動作：左手高舉玉葫蘆仰頭暢飲！
    const isDrinking = state === 'drinking';
    md.gourdGroup.visible = isDrinking;
    md.hipGourd.visible = !isDrinking;

    let armRX = moving ? s * 0.36 : -0.22;
    let armRY = 0;
    let armLX = moving ? -s * 0.36 : -0.18;
    let armLZ = 0;
    let headX = 0;
    let bodyY = flying ? Math.sin(elapsed * 4.5) * 0.14 : Math.sin(elapsed * 2.4) * 0.04;

    if (state === 'sword_defense') {
      armRX = -1.15 + Math.sin(elapsed * 42) * 0.65;
      armRY = Math.cos(elapsed * 38) * 1.1;
      armLX = -0.85;
      armLZ = 0.35;
    } else if (state === 'red_cleave_windup') {
      armRX = -2.65;
      armRY = 0.1;
      armLX = -1.9;
      armLZ = 0.45;
      headX = -0.15;
    } else if (state === 'red_cleave_slam') {
      armRX = 0.55;
      armLX = 0.35;
      headX = 0.25;
    } else if (isDrinking) {
      armLX = -2.25;
      armLZ = 0.52;
      headX = -0.42;
      armRX = 0.15;
    } else if (state === 'giant_sword_throw') {
      armRX = -2.55;
      armLX = -1.1;
      headX = -0.35;
    } else if (state === 'thrust_windup') {
      armRX = -1.55;
      armRY = -0.25;
      armLX = 0.45;
    } else if (state === 'thrust_dash') {
      armRX = -1.55;
      armLX = 0.85;
    } else if (state === 'charge_81_swords') {
      armRX = -1.75;
      armLX = -1.75;
      armLZ = -0.4;
    } else if (state === 'basic_slash' || state === 'chaos_blink_slash') {
      armRX = -2.2 + phasePct * 2.85;
      armRY = -0.7 + phasePct * 1.5;
    }

    md.body.position.y = damp(md.body.position.y, bodyY, 10, dt);
    md.head.rotation.x = damp(md.head.rotation.x, headX, 14, dt);
    md.armR.rotation.x = damp(md.armR.rotation.x, armRX, 22, dt);
    md.armR.rotation.y = damp(md.armR.rotation.y, armRY, 22, dt);
    md.armL.rotation.x = damp(md.armL.rotation.x, armLX, 18, dt);
    md.armL.rotation.z = damp(md.armL.rotation.z, armLZ, 18, dt);
    md.cape.rotation.x = 0.12 + (moving || flying ? 0.36 : 0.05) + Math.sin(elapsed * 4.2) * 0.08;
  }

  // 天降大劍：16m 巨型青金靈劍模型（劍尖朝下 -Y，從九天直墜插地！）
  function createColossalSpiritSwordMesh() {
    const grp = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xb8f6ff,
      emissive: 0x24b8ff,
      emissiveIntensity: 1.1,
      metalness: 0.82,
      roughness: 0.14
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd25a,
      emissive: 0xb86d10,
      emissiveIntensity: 0.72,
      metalness: 0.78,
      roughness: 0.22
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x5ef5ff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    // 劍尖位於 y = 0，劍身向上延伸至 y = 16m
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.18, 3.2, 4), bladeMat);
    tip.rotation.x = Math.PI;
    tip.rotation.y = Math.PI / 4;
    tip.scale.set(1.1, 1, 0.35);
    tip.position.y = 1.6;
    grp.add(tip);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 10.6, 0.45), bladeMat);
    blade.position.y = 8.4;
    grp.add(blade);

    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.42, 10.2, 0.56), new THREE.MeshBasicMaterial({ color: 0xfff5bd }));
    vein.position.y = 8.4;
    grp.add(vein);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 1.15), goldMat);
    guard.position.y = 13.9;
    grp.add(guard);

    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 2.8, 8), goldMat);
    hilt.position.y = 15.6;
    grp.add(hilt);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), goldMat);
    pommel.position.y = 17.2;
    grp.add(pommel);

    const aura = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.7, 13.5, 12, 1, true), glowMat);
    aura.position.y = 7.4;
    grp.add(aura);

    return grp;
  }

  // --------------------------------------------------------------------------
  // 青雲宗秘境隱藏 Boss：【劍冢守墓靈・無名殘魂】＋【四尊古劍神像法相】＋【以身化劍・開天巨劍】
  // --------------------------------------------------------------------------
  function createHeavenSplittingSwordMesh(scale = 1.0) {
    const grp = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xf4ffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const jadeMat = new THREE.MeshBasicMaterial({
      color: 0x3ef8c4,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffdc72,
      emissive: 0xc28a1e,
      emissiveIntensity: 0.9,
      metalness: 0.88,
      roughness: 0.18
    });

    // 劍尖朝下（y = 0），劍身向上延伸至 18m！
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.8, 4), coreMat);
    tip.rotation.x = Math.PI;
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 1.9;
    grp.add(tip);

    const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(1.45, 12.2, 0.42), coreMat);
    bladeCore.position.y = 9.9;
    grp.add(bladeCore);

    const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(2.35, 13.4, 0.2), jadeMat);
    bladeEdge.position.y = 9.4;
    grp.add(bladeEdge);

    // 炫目雙翼護手與金龍紋劍柄
    const guard = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 1.15), goldMat);
    guard.position.y = 16.0;
    grp.add(guard);
    [-2.5, 2.5].forEach((gx) => {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 4), goldMat);
      wing.position.set(gx, 16.4, 0);
      wing.rotation.z = gx < 0 ? 0.85 : -0.85;
      grp.add(wing);
    });
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 3.2, 8), goldMat);
    hilt.position.y = 17.9;
    grp.add(hilt);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), coreMat);
    pommel.position.y = 19.7;
    grp.add(pommel);

    // 劍身纏繞青金神環與劍氣流罩
    const aura = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 0.9, 17.5, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x62ffe0,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    aura.position.y = 9.2;
    grp.add(aura);

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.16, 8, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffe27a,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 15.8;
    grp.add(haloRing);

    grp.scale.setScalar(scale);
    grp.userData.haloRing = haloRing;
    grp.userData.aura = aura;
    return grp;
  }

  function createNamelessSoulMesh() {
    const root = new THREE.Group();

    // 幽冥青玉殘魂材質（飄逸仙靈劍尊質感，絕不臃腫！）
    const robeDarkMat = new THREE.MeshStandardMaterial({
      color: 0x102830,
      emissive: 0x072629,
      emissiveIntensity: 0.55,
      roughness: 0.58,
      metalness: 0.22,
      transparent: true,
      opacity: 0.92
    });
    const robeSpiritMat = new THREE.MeshStandardMaterial({
      color: 0x2de8bd,
      emissive: 0x129e80,
      emissiveIntensity: 0.72,
      roughness: 0.32,
      metalness: 0.35,
      transparent: true,
      opacity: 0.78
    });
    const ghostSkinMat = new THREE.MeshStandardMaterial({
      color: 0xc8f5ee,
      emissive: 0x2c7872,
      emissiveIntensity: 0.45,
      roughness: 0.4
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4d275,
      emissive: 0x7a5614,
      emissiveIntensity: 0.55,
      metalness: 0.82,
      roughness: 0.24
    });
    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0x7affdf });
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0x4effcc,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const body = new THREE.Group();
    body.scale.setScalar(1.26);
    root.add(body);

    // 懸浮幽靈魂尾（無雙腳，化作飄搖青玉殘煙！）
    const wispGroup = new THREE.Group();
    wispGroup.position.y = 0.85;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 5), i % 2 === 0 ? robeDarkMat : robeSpiritMat);
      wisp.rotation.x = Math.PI;
      wisp.position.set(Math.cos(ang) * 0.22, -0.35, Math.sin(ang) * 0.22);
      wispGroup.add(wisp);
    }
    body.add(wispGroup);

    // 修長挺拔劍靈身軀與收腰仙袍
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.32, 0.78, 10), robeDarkMat);
    waist.position.y = 1.25;
    body.add(waist);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.76, 10), robeDarkMat);
    chest.position.y = 1.98;
    body.add(chest);

    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 6, 18), goldMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 1.52;
    body.add(sash);

    // 交領青玉護肩與飄帶披風
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.26), robeSpiritMat);
    lapel.position.set(0, 1.98, 0.14);
    body.add(lapel);

    [-0.38, 0.38].forEach((sx) => {
      const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 5), goldMat);
      pauldron.position.set(sx, 2.26, 0);
      pauldron.rotation.z = sx < 0 ? 0.55 : -0.55;
      body.add(pauldron);
    });

    const capePivot = new THREE.Group();
    capePivot.position.set(0, 2.25, -0.2);
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.2), mistMat);
    cape.position.y = -1.05;
    capePivot.add(cape);
    body.add(capePivot);

    // 頸部、古銅劍面具與銀白飄揚長髮
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.18, 8), ghostSkinMat);
    neck.position.y = 2.44;
    body.add(neck);

    const head = new THREE.Group();
    head.position.y = 2.68;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), ghostSkinMat);
    skull.scale.set(0.92, 1.08, 0.96);
    head.add(skull);

    // 半截古玉劍面甲與發光靈眸
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.2), goldMat);
    mask.position.set(0, 0.02, 0.09);
    head.add(mask);
    [-0.075, 0.075].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeGlowMat);
      eye.position.set(ex, 0.03, 0.19);
      head.add(eye);
    });

    // 浮空古冠與飄揚銀髮
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 6), goldMat);
    crown.position.y = 0.34;
    head.add(crown);
    const hairBack = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 1.35, 7),
      new THREE.MeshStandardMaterial({ color: 0xe2fff9, emissive: 0x3da898, emissiveIntensity: 0.4, roughness: 0.45 })
    );
    hairBack.rotation.x = Math.PI + 0.18;
    hairBack.position.set(0, -0.45, -0.18);
    head.add(hairBack);
    body.add(head);

    // 左臂（結劍指）與右臂（持無名古神劍）
    const armL = new THREE.Group();
    armL.position.set(-0.38, 2.22, 0);
    const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.16, 0.85, 8), robeDarkMat);
    sleeveL.position.y = -0.38;
    armL.add(sleeveL);
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.38, 2.22, 0);
    const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.16, 0.85, 8), robeDarkMat);
    sleeveR.position.y = -0.38;
    armR.add(sleeveR);

    // 【無名古神劍】
    const swordGroup = new THREE.Group();
    swordGroup.position.set(0, -0.78, 0.1);
    swordGroup.rotation.x = Math.PI * 0.46;
    const swHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.38, 6), goldMat);
    const swGuard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.14), goldMat);
    swGuard.position.y = 0.22;
    const swBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.045), robeSpiritMat);
    swBlade.position.y = 1.42;
    const swCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 2.45, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xe6ffff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    swCore.position.y = 1.44;
    swordGroup.add(swHilt, swGuard, swBlade, swCore);
    armR.add(swordGroup);
    body.add(armR);

    // 背後 9 柄殘劍組成的萬古劍輪！
    const swordHaloGroup = new THREE.Group();
    swordHaloGroup.position.set(0, 2.05, -0.45);
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.04, 6, 32),
      new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    swordHaloGroup.add(haloRing);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.72, 0.025), i % 3 === 0 ? goldMat : robeSpiritMat);
      sh.position.set(Math.cos(ang) * 1.25, Math.sin(ang) * 1.25, 0);
      sh.rotation.z = ang - Math.PI / 2;
      swordHaloGroup.add(sh);
    }
    body.add(swordHaloGroup);

    // 腳下幽靈青綠劍陣環
    const footRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.55, 28),
      new THREE.MeshBasicMaterial({ color: 0x4effc9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    footRing.rotation.x = -Math.PI / 2;
    footRing.position.y = 0.08;
    root.add(footRing);

    // 隱藏的【以身化劍・一劍開天】巨劍形態（施展一劍開天時現身！）
    const swordFormGroup = createHeavenSplittingSwordMesh(1.0);
    swordFormGroup.visible = false;
    root.add(swordFormGroup);

    return {
      root,
      body,
      wispGroup,
      capePivot,
      armL,
      armR,
      swordGroup,
      swordHaloGroup,
      footRing,
      swordFormGroup
    };
  }

  function animateNamelessSoul(md, info, dt, elapsed) {
    if (!md) return;
    const { state, phasePct = 0 } = info || {};
    const isSwordForm = state === 'heaven_sword_form';
    md.body.visible = !isSwordForm;
    if (md.swordFormGroup) {
      md.swordFormGroup.visible = isSwordForm;
      if (isSwordForm) {
        md.swordFormGroup.rotation.y += dt * 5.2;
        if (md.swordFormGroup.userData.haloRing) {
          md.swordFormGroup.userData.haloRing.rotation.z -= dt * 7.5;
        }
      }
    }

    const hover = Math.sin(elapsed * 2.8) * 0.24;
    md.body.position.y = 0.45 + hover;
    md.wispGroup.rotation.y += dt * 1.8;
    md.capePivot.rotation.x = 0.28 + Math.sin(elapsed * 4.5) * 0.14;
    md.swordHaloGroup.rotation.z += dt * (state === 'windup_10800' || state === 'cast_rain' ? 4.5 : 1.15);
    md.footRing.rotation.z -= dt * 1.8;

    let rX = -0.35;
    let rZ = 0.28;
    let lX = -0.45;
    let lZ = -0.25;
    if (state === 'charge_sky_slash') {
      rX = -1.65 - phasePct * 0.65;
      rZ = 0.95;
      lX = -0.95;
    } else if (state === 'charge_god_slash' || state === 'cast_rain') {
      rX = -2.85;
      rZ = 0.12;
      lX = -2.1;
      lZ = -0.4;
    } else if (state === 'windup_10800') {
      // 舉劍 1 秒蓄勢：雙手高舉古劍、渾身劍氣沸騰！
      rX = -2.95;
      rZ = -0.18;
      lX = -2.65;
      lZ = 0.22;
    } else if (state === 'slash_release') {
      rX = 0.95;
      rZ = -0.45;
      lX = 0.45;
    }
    md.armR.rotation.x = damp(md.armR.rotation.x, rX, 16, dt);
    md.armR.rotation.z = damp(md.armR.rotation.z, rZ, 16, dt);
    md.armL.rotation.x = damp(md.armL.rotation.x, lX, 14, dt);
    md.armL.rotation.z = damp(md.armL.rotation.z, lZ, 14, dt);
  }

  // 四尊古劍神像法相（10800 連斬終段登場，四尊神像同斬！）
  function createSwordGodStatueMesh() {
    const grp = new THREE.Group();
    const spiritMat = new THREE.MeshBasicMaterial({
      color: 0x3ef8c4,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const goldMat = new THREE.MeshBasicMaterial({
      color: 0xffe27a,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xeaffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // 巍峨半身古神像法相（高達 13.5m！）
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.7, 7.2, 8), spiritMat);
    torso.position.y = 4.2;
    grp.add(torso);
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.0, 2.4), spiritMat);
    shoulders.position.y = 8.2;
    grp.add(shoulders);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 1), goldMat);
    head.position.y = 10.6;
    grp.add(head);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 6), goldMat);
    crown.position.y = 12.6;
    grp.add(crown);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.22, 8, 28), goldMat);
    halo.position.set(0, 9.6, -1.5);
    grp.add(halo);

    // 可大幅劈斬的巨神右臂＋巨型神劍！
    const armPivot = new THREE.Group();
    armPivot.position.set(2.9, 8.3, 0.5);
    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 4.2, 7), spiritMat);
    armMesh.position.y = -2.1;
    armPivot.add(armMesh);

    const godSword = new THREE.Group();
    godSword.position.set(0, -4.0, 0.6);
    godSword.rotation.x = Math.PI * 0.45;
    const swGuard = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 0.65), goldMat);
    const swBlade = new THREE.Mesh(new THREE.BoxGeometry(0.95, 11.5, 0.24), coreMat);
    swBlade.position.y = 5.8;
    const swGlow = new THREE.Mesh(new THREE.BoxGeometry(1.65, 12.2, 0.14), spiritMat);
    swGlow.position.y = 5.9;
    godSword.add(swGuard, swBlade, swGlow);
    armPivot.add(godSword);
    grp.add(armPivot);

    grp.userData.armPivot = armPivot;
    grp.userData.halo = halo;
    return grp;
  }

  // --------------------------------------------------------------------------
  // 8. 【護宗陣道古師・陣法老者】（血量 100 · 三重開局大陣光環 · 分身 · 盤古巨斧）
  // --------------------------------------------------------------------------
  function createArrayElderMesh(isClone = false) {
    const root = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({
      color: isClone ? 0x165f52 : 0x103b38,
      emissive: isClone ? 0x0d9488 : 0x064e3b,
      emissiveIntensity: isClone ? 0.55 : 0.25,
      transparent: isClone,
      opacity: isClone ? 0.76 : 1.0,
      roughness: 0.55,
      side: THREE.DoubleSide
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf6c959,
      emissive: 0x926412,
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.3
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: isClone ? 0xa7f3d0 : 0xdec0a8, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });

    const body = new THREE.Group();
    body.scale.setScalar(isClone ? 1.15 : 1.38);
    root.add(body);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.64, 1.05, 14), robeMat);
    skirt.position.y = 0.52;
    body.add(skirt);

    const upper = new THREE.Group();
    upper.position.y = 1.02;
    body.add(upper);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.82, 14), robeMat);
    torso.position.y = 0.4;
    upper.add(torso);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.38, 0.14, 14), goldMat);
    sash.position.y = 0.08;
    upper.add(sash);

    // 仙風道骨白鬚老者頭雕＋玉冠
    const head = new THREE.Group();
    head.position.set(0, 0.98, 0.02);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), skinMat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 8), goldMat);
    crown.position.y = 0.24;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 7), hairMat);
    beard.position.set(0, -0.26, 0.15);
    beard.rotation.x = Math.PI - 0.18;
    const hairBack = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), hairMat);
    hairBack.position.set(0, -0.18, -0.18);
    hairBack.rotation.x = Math.PI + 0.18;
    head.add(skull, crown, beard, hairBack);
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.02), new THREE.MeshBasicMaterial({ color: 0x5effe8 }));
      eye.position.set(s * 0.072, 0.03, 0.21);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.02), hairMat);
      brow.position.set(s * 0.075, 0.075, 0.21);
      head.add(eye, brow);
    });
    upper.add(head);

    // 雙臂＋右手法杖（翠玉陣道拂塵杖）
    const armL = new THREE.Group();
    armL.position.set(-0.46, 0.68, 0);
    const slL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.62, 10), robeMat);
    slL.position.set(-0.04, -0.28, 0.1);
    slL.rotation.x = -0.35;
    armL.add(slL);

    const armR = new THREE.Group();
    armR.position.set(0.46, 0.68, 0);
    const slR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.62, 10), robeMat);
    slR.position.set(0.04, -0.28, 0.1);
    slR.rotation.x = -0.35;
    armR.add(slR);

    if (!isClone) {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.25, 8), goldMat);
      staff.position.set(0.08, 0.12, 0.34);
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshBasicMaterial({ color: 0x5effe8 })
      );
      orb.position.set(0.08, 1.32, 0.34);
      armR.add(staff, orb);
    }
    upper.add(armL, armR);

    // 背後八卦陣盤光輪＋三重腳下開局 Buff 陣環（限縮陣・強法陣・取靈陣）
    let backHalo = null;
    const buffRings = [];
    if (!isClone) {
      backHalo = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.12, 8),
        new THREE.MeshBasicMaterial({ color: 0x3effcf, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      backHalo.position.set(0, 0.62, -0.42);
      upper.add(backHalo);

      const ringColors = [0x38bdf8, 0xfbbf24, 0x34d399];
      const ringRadii = [3.2, 4.8, 6.6];
      for (let i = 0; i < 3; i++) {
        const rg = new THREE.Mesh(
          new THREE.RingGeometry(ringRadii[i] - 0.24, ringRadii[i], 32),
          new THREE.MeshBasicMaterial({ color: ringColors[i], transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        rg.rotation.x = -Math.PI / 2;
        rg.position.y = 0.15 + i * 0.05;
        root.add(rg);
        buffRings.push(rg);
      }
      // 【限縮陣】半透明天青結界護罩 ＋ 【靈力枯竭】純金輸出光柱
      const shieldDome = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, wireframe: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      shieldDome.position.y = 2.0;
      root.add(shieldDome);
      const vulnBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 2.2, 22, 14, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      vulnBeam.position.y = 11.0;
      root.add(vulnBeam);
      root.userData.shieldDome = shieldDome;
      root.userData.vulnBeam = vulnBeam;
    }

    return {
      root,
      body,
      upper,
      head,
      armL,
      armR,
      backHalo,
      buffRings,
      shieldDome: root.userData.shieldDome || null,
      vulnBeam: root.userData.vulnBeam || null,
      walkPhase: 0,
      flashMaterials: [robeMat, skinMat]
    };
  }

  function animateArrayElder(md, { state, moving, buffsCount = 0, exhausted = false }, dt, elapsed) {
    if (md.backHalo) {
      md.backHalo.rotation.z += dt * (exhausted ? 0.35 : 1.65);
      md.backHalo.material.opacity = exhausted ? 0.15 : 0.72;
    }
    if (md.buffRings) {
      md.buffRings.forEach((rg, idx) => {
        const active = !exhausted && idx < buffsCount;
        rg.material.opacity = active ? 0.62 + Math.sin(elapsed * 4 + idx) * 0.16 : 0;
        rg.rotation.z += dt * (idx % 2 === 0 ? 1.15 : -1.4);
      });
    }
    if (md.shieldDome) {
      const hasShield = !exhausted && buffsCount >= 1;
      md.shieldDome.material.opacity = hasShield ? 0.24 + Math.sin(elapsed * 5) * 0.06 : 0;
      md.shieldDome.rotation.y += dt * 0.85;
    }
    if (md.vulnBeam) {
      md.vulnBeam.material.opacity = exhausted ? 0.42 + Math.sin(elapsed * 7) * 0.14 : 0;
      md.vulnBeam.rotation.y -= dt * 1.4;
    }
    if (exhausted) {
      md.body.position.y = -0.36;
      md.upper.rotation.x = 0.38;
      md.armL.rotation.x = 0.35;
      md.armR.rotation.x = 0.35;
      return;
    }
    md.body.position.y = Math.sin(elapsed * 2.6) * 0.12 + (moving ? 0.05 : 0.18);
    if (state === 'opening_buff' || state === 'pangu_axe') {
      md.upper.rotation.x = -0.16;
      md.armL.rotation.x = -2.2 + Math.sin(elapsed * 8) * 0.15;
      md.armR.rotation.x = -2.2 + Math.cos(elapsed * 8) * 0.15;
    } else if (state === 'fire_rain' || state === 'thunder_array' || state === 'ground_spikes' || state === 'clone_summon') {
      md.upper.rotation.x = -0.06;
      md.armL.rotation.x = -1.35 + Math.sin(elapsed * 6) * 0.2;
      md.armR.rotation.x = -1.55 + Math.cos(elapsed * 6) * 0.2;
    } else {
      md.upper.rotation.x = 0.04;
      md.armL.rotation.x = Math.sin(elapsed * 2.4) * 0.16;
      md.armR.rotation.x = -Math.sin(elapsed * 2.4) * 0.16;
    }
  }

  // 盤古開天巨斧模型（寬度近 56m，媲美青雲宗城牆的霸氣巨型開天斧氣！原點位於斧刃底緣方便精準斬地！）
  function createPanguAxeMesh() {
    const grp = new THREE.Group();
    const handleMat = new THREE.MeshBasicMaterial({ color: 0xd99b26, transparent: true, opacity: 0.95 });
    const bladeOuterMat = new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const bladeCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff4c2, transparent: true, opacity: 0.98, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, opacity: 0.68, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.4, 42, 10), handleMat);
    handle.position.y = 26;
    grp.add(handle);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), handleMat);
    pommel.position.y = 47;
    grp.add(pommel);

    // 雙翼巨型開天斧刃（總跨幅約 56m，跟青雲宗城牆一樣震撼！底緣對齊 y = 0）
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(18, -2, 28, 10);
    bladeShape.quadraticCurveTo(30, 24, 24, 34);
    bladeShape.quadraticCurveTo(12, 26, 0, 22);
    bladeShape.quadraticCurveTo(-12, 26, -24, 34);
    bladeShape.quadraticCurveTo(-30, 24, -28, 10);
    bladeShape.quadraticCurveTo(-18, -2, 0, 0);
    const bladeGeo = new THREE.ShapeGeometry(bladeShape);
    const bladeOuter = new THREE.Mesh(bladeGeo, bladeOuterMat);
    const bladeCore = new THREE.Mesh(bladeGeo, bladeCoreMat);
    bladeCore.position.set(0, 1.8, 0.25);
    bladeCore.scale.set(0.84, 0.84, 1);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.55, 8, 24), haloMat);
    coreRing.position.set(0, 14, 0.4);
    grp.add(bladeOuter, bladeCore, coreRing);

    grp.userData = { handleMat, bladeOuterMat, bladeCoreMat, haloMat };
    return grp;
  }

  // 深海巨獸（巨齒鯊魚血盆巨顎 / 深海觸手海怪，供【汪洋大海】竄出海面撕咬敵人！）
  function createSeaMonsterMesh(isKraken = false) {
    const grp = new THREE.Group();
    if (!isKraken) {
      // 巨齒鯊：龐大深藍鯊頭＋上下血盆巨顎＋兩排銳利白牙＋背鰭
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x16425b, emissive: 0x0a2538, emissiveIntensity: 0.45, roughness: 0.38 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, roughness: 0.5 });
      const fangMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.1, 4.6, 12), bodyMat);
      trunk.position.y = 2.0;
      grp.add(trunk);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.4, 12), bodyMat);
      snout.position.set(0, 5.2, 0.35);
      snout.rotation.x = 0.25;
      grp.add(snout);
      const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.9, 10), bellyMat);
      lowerJaw.position.set(0, 4.1, -0.75);
      lowerJaw.rotation.x = -0.42;
      grp.add(lowerJaw);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 5), fangMat);
        fang.position.set(Math.cos(a) * 1.15, 4.45, Math.sin(a) * 1.15);
        fang.rotation.x = Math.PI;
        grp.add(fang);
      }
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 4), bodyMat);
      fin.position.set(0, 2.8, -1.7);
      fin.rotation.x = -0.55;
      grp.add(fin);
    } else {
      // 深海巨型海怪：幽藍發光獨眼巨首＋6 條狂舞深海觸手！
      const krakenMat = new THREE.MeshStandardMaterial({ color: 0x1b3a5c, emissive: 0x0e6b78, emissiveIntensity: 0.55, roughness: 0.35 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.85, 12, 10), krakenMat);
      head.scale.set(1.0, 1.35, 1.0);
      head.position.y = 3.2;
      grp.add(head);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
      eye.position.set(0, 3.4, 1.55);
      grp.add(eye);
      for (let t = 0; t < 6; t++) {
        const a = (t / 6) * Math.PI * 2;
        const tent = new THREE.Mesh(new THREE.ConeGeometry(0.42, 5.2, 7), krakenMat);
        tent.position.set(Math.cos(a) * 2.1, 2.2, Math.sin(a) * 2.1);
        tent.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
        grp.add(tent);
      }
    }
    return grp;
  }

  // ============================================================================
  // 【青雲宗・守門傀儡】（核心四象廣場第一隻 Boss · 跑速 50 極速重甲超人戰傀！）
  // ============================================================================
  function createGateGolemMesh() {
    const root = new THREE.Group();
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x2a3b48, emissive: 0x0b2230, emissiveIntensity: 0.35, metalness: 0.82, roughness: 0.28 });
    const jadeMat = new THREE.MeshStandardMaterial({ color: 0x1e5c5e, emissive: 0x0c3e42, emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.32 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcf4d, emissive: 0xb36a0a, emissiveIntensity: 0.65, metalness: 0.9, roughness: 0.2 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x58ffd2 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe6f8ff, emissive: 0xffc83d, emissiveIntensity: 0.72, metalness: 0.92, roughness: 0.16 });
    const flashMaterials = [armorMat, jadeMat, goldMat];

    const body = new THREE.Group();
    body.position.y = 1.65;
    root.add(body);

    // 厚重雙腿（玄甲戰脛＋金箍膝甲）
    const makeLeg = (sx) => {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.46, 0, 0);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.82, 0.5), armorMat);
      thigh.position.y = -0.38;
      const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
      knee.position.set(0, -0.78, 0.22);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.86, 0.48), jadeMat);
      shin.position.y = -1.16;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.72), goldMat);
      foot.position.set(0, -1.52, 0.12);
      leg.add(thigh, knee, shin, foot);
      return leg;
    };
    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    body.add(legL, legR);

    // 魁梧玄金胸甲＋胸口發光靈核＋雙層護肩
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.52, 0.92), armorMat);
    torso.position.y = 0.78;
    body.add(torso);
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.96, 0.22), jadeMat);
    chestPlate.position.set(0, 0.92, 0.44);
    body.add(chestPlate);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), coreMat);
    core.position.set(0, 0.94, 0.58);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 6, 16), goldMat);
    coreRing.position.set(0, 0.94, 0.56);
    body.add(core, coreRing);

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.36, 8), goldMat);
    waist.position.y = 0.06;
    body.add(waist);

    // 背後旋轉青金神輪（極速奔襲時高速旋轉！）
    const backRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 24), goldMat);
    backRing.position.set(0, 1.15, -0.62);
    body.add(backRing);

    // 玄甲戰盔＋發光雙目護目鏡＋沖天金冠
    const head = new THREE.Group();
    head.position.set(0, 1.82, 0);
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 0.68), armorMat);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.14), coreMat);
    visor.position.set(0, 0.04, 0.32);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.68, 4), goldMat);
    crest.position.set(0, 0.62, 0);
    head.add(helm, visor, crest);
    body.add(head);

    // 左重甲盾臂
    const armL = new THREE.Group();
    armL.position.set(-0.98, 1.32, 0);
    const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.84), goldMat);
    pauldronL.position.set(-0.08, 0.14, 0);
    const foreL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.24, 0.44), armorMat);
    foreL.position.y = -0.58;
    armL.add(pauldronL, foreL);
    body.add(armL);

    // 右巨劍戰臂（持 3.4m 青雲玄金大劍！）
    const armR = new THREE.Group();
    armR.position.set(0.98, 1.32, 0);
    const pauldronR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.84), goldMat);
    pauldronR.position.set(0.08, 0.14, 0);
    const foreR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.24, 0.44), armorMat);
    foreR.position.y = -0.58;
    const swordPivot = new THREE.Group();
    swordPivot.position.set(0.06, -1.12, 0.16);
    swordPivot.rotation.x = Math.PI * 0.42;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.68, 8), goldMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.2), goldMat);
    guard.position.y = 0.34;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.08), bladeMat);
    blade.position.y = 1.72;
    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 4), bladeMat);
    bladeTip.rotation.y = Math.PI / 4;
    bladeTip.position.y = 3.35;
    swordPivot.add(hilt, guard, blade, bladeTip);
    armR.add(pauldronR, foreR, swordPivot);
    body.add(armR);

    // 腳下玄金戰陣微光圈
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.72, 28),
      new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.08;
    root.add(baseRing);

    return {
      root, body, legL, legR, armL, armR, swordPivot, backRing, core, bladeMat, flashMaterials,
      walkPhase: 0
    };
  }

  function animateGateGolem(md, { state, moving, phasePct = 0 }, dt, elapsed) {
    if (!md) return;
    if (moving) md.walkPhase += dt * 26;
    const s = Math.sin(md.walkPhase);

    md.backRing.rotation.z += dt * (moving ? 9.5 : 2.2);
    md.core.rotation.y += dt * 3.5;

    if (state === 'raise') {
      // 0.2s 疾速高舉重劍蓄勢！
      const p = Math.min(1, phasePct);
      md.body.rotation.x = -0.14 * p;
      md.body.rotation.y = -0.32 * p;
      md.armR.rotation.x = -2.55 * p;
      md.armR.rotation.z = -0.18 * p;
      md.armL.rotation.x = 0.45 * p;
      md.bladeMat.emissiveIntensity = 0.8 + p * 1.4;
    } else if (state === 'slash') {
      // 0.2s 雷霆揮劍劈斬！
      const p = Math.min(1, phasePct);
      md.body.rotation.x = -0.14 + 0.48 * p;
      md.body.rotation.y = -0.32 + 0.78 * p;
      md.armR.rotation.x = -2.55 + 3.55 * p;
      md.armR.rotation.z = -0.18 + 0.32 * p;
      md.armL.rotation.x = 0.45 - 0.85 * p;
      md.bladeMat.emissiveIntensity = 2.2 - p * 1.2;
    } else {
      md.body.rotation.x = moving ? 0.26 : Math.sin(elapsed * 2.2) * 0.025;
      md.body.rotation.y = moving ? s * 0.14 : 0;
      md.legL.rotation.x = moving ? s * 0.82 : 0;
      md.legR.rotation.x = moving ? -s * 0.82 : 0;
      md.armL.rotation.x = moving ? -s * 0.65 : 0.08;
      md.armR.rotation.x = moving ? -0.35 + s * 0.35 : -0.18;
      md.armR.rotation.z = 0;
      md.bladeMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 5) * 0.15;
    }
    md.body.position.y = 1.65 + (moving ? Math.abs(s) * 0.14 : Math.sin(elapsed * 2.4) * 0.04);
  }

  // ============================================================================
  // 【青雲宗・二長老】（重製精緻仙俠劍尊：修身層疊仙袍、飄逸披帛、蓮華金冠、12劍雙環法輪、金身回魂光柱！）
  // ============================================================================
  function createSecondElderMesh() {
    const root = new THREE.Group();
    const outerRobeMat = new THREE.MeshStandardMaterial({ color: 0x0f1d2e, emissive: 0x08192b, emissiveIntensity: 0.36, roughness: 0.52, metalness: 0.16 });
    const innerRobeMat = new THREE.MeshStandardMaterial({ color: 0xeef6ff, emissive: 0x2c567a, emissiveIntensity: 0.28, roughness: 0.44 });
    const jadeClothMat = new THREE.MeshStandardMaterial({ color: 0x165e68, emissive: 0x0d424a, emissiveIntensity: 0.42, roughness: 0.42, side: THREE.DoubleSide });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xc47708, emissiveIntensity: 0.72, metalness: 0.9, roughness: 0.18 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xedd3ba, roughness: 0.58 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.65 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xfffbe0, emissive: 0xffca3a, emissiveIntensity: 1.05, metalness: 0.94, roughness: 0.12 });
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x6effdf, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const flashMaterials = [outerRobeMat, innerRobeMat, goldMat];

    const body = new THREE.Group();
    body.position.y = 1.28;
    root.add(body);

    // 1. 修長流線型層疊仙袍下擺（LatheGeometry 飄逸寬擺＋金邊底環＋前襟繡金垂帶）
    const robePts = [
      new THREE.Vector2(0.86, -1.24),
      new THREE.Vector2(0.68, -0.82),
      new THREE.Vector2(0.46, -0.35),
      new THREE.Vector2(0.36, 0.08),
      new THREE.Vector2(0.44, 0.58),
      new THREE.Vector2(0.52, 1.05),
      new THREE.Vector2(0.28, 1.2)
    ];
    const robeMesh = new THREE.Mesh(new THREE.LatheGeometry(robePts, 18), outerRobeMat);
    body.add(robeMesh);
    const innerVest = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.34, 1.12, 14), innerRobeMat);
    innerVest.position.set(0, 0.62, 0.07);
    const goldBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.18, 16), goldMat);
    goldBelt.position.y = 0.08;
    const beltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cyanGlowMat);
    beltGem.position.set(0, 0.08, 0.43);
    const frontStole = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.24, 0.05), jadeClothMat);
    frontStole.position.set(0, -0.56, 0.42);
    frontStole.rotation.x = -0.14;
    const stoleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.06), goldMat);
    stoleTrim.position.set(0, -1.16, 0.51);
    const hemRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.036, 6, 24), goldMat);
    hemRing.rotation.x = Math.PI / 2;
    hemRing.position.y = -1.22;
    body.add(innerVest, goldBelt, beltGem, frontStole, stoleTrim, hemRing);

    // 雙肩層疊青雲金甲護肩＋兩條凌空飄舞仙俠披帛（Pibo）
    [-1, 1].forEach((sx) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
      sh.position.set(sx * 0.56, 1.06, 0);
      sh.rotation.z = sx * -0.35;
      sh.scale.set(1.1, 0.72, 1.05);
      body.add(sh);
    });
    const piboL = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 6, 24, Math.PI * 1.15), jadeClothMat);
    piboL.position.set(-0.22, 1.08, -0.22);
    piboL.rotation.set(0.55, 0.35, 0.75);
    const piboR = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 6, 24, Math.PI * 1.15), jadeClothMat);
    piboR.position.set(0.22, 1.08, -0.22);
    piboR.rotation.set(0.55, -0.35, -2.35);
    body.add(piboL, piboR);

    // 背後漸寬多節仙尊大披風
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.92, 2.15, 10, 1, true, Math.PI * 0.65, Math.PI * 0.7), outerRobeMat);
    cape.position.set(0, 0.08, -0.18);
    cape.rotation.x = 0.12;
    body.add(cape);

    // 2. 精緻仙尊頭雕：清癯威嚴五官、金芒仙目、三縷飄逸銀髯、長銀髮、蓮華紫金道冠＋雙金簪！
    const head = new THREE.Group();
    head.position.set(0, 1.48, 0.03);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10), skinMat);
    neck.position.y = -0.18;
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
    cranium.scale.set(0.9, 1.08, 0.94);
    const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.095, 0.16, 10), skinMat);
    jaw.position.set(0, -0.1, 0.03);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.085, 0.055), skinMat);
    nose.position.set(0, 0.01, 0.22);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe46b });
    [-1, 1].forEach((sx) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.022, 0.025), hairMat);
      brow.position.set(sx * 0.076, 0.082, 0.215); brow.rotation.z = sx * -0.22;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
      eye.position.set(sx * 0.072, 0.038, 0.212); eye.scale.set(1.3, 0.65, 0.6);
      const sideBeard = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 6), hairMat);
      sideBeard.rotation.x = Math.PI; sideBeard.position.set(sx * 0.085, -0.28, 0.15);
      head.add(brow, eye, sideBeard);
    });
    const mainBeard = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.72, 7), hairMat);
    mainBeard.rotation.x = Math.PI; mainBeard.position.set(0, -0.44, 0.18);
    const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.15, 10, 1, true, Math.PI * 0.55, Math.PI * 0.9), hairMat);
    backHair.position.set(0, -0.44, -0.08);
    // 蓮華紫金道冠＋玉珠＋雙貫髮金簪
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 8), goldMat);
    crownBase.position.y = 0.26;
    const crownLotus = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.24, 6), goldMat);
    crownLotus.position.y = 0.44;
    const crownPin = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 6), goldMat);
    crownPin.rotation.z = Math.PI / 2; crownPin.position.y = 0.28;
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), cyanGlowMat);
    crownGem.position.set(0, 0.3, 0.19);
    head.add(neck, cranium, jaw, nose, mainBeard, backHair, crownBase, crownLotus, crownPin, crownGem);
    body.add(head);

    // 3. 寬袖道袍雙臂＋精緻劍尊長劍（蓮花金格、劍脊發光青紋、垂金穗！）
    const armL = new THREE.Group();
    armL.position.set(-0.62, 1.0, 0);
    const upL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.48, 8), outerRobeMat); upL.position.y = -0.22;
    const cuffL = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.58, 10), innerRobeMat); cuffL.position.y = -0.6;
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat); handL.position.y = -0.88;
    armL.add(upL, cuffL, handL);
    body.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.62, 1.0, 0);
    const upR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.48, 8), outerRobeMat); upR.position.y = -0.22;
    const cuffR = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.58, 10), innerRobeMat); cuffR.position.y = -0.6;
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat); handR.position.y = -0.88;
    const swordPivot = new THREE.Group();
    swordPivot.position.set(0.04, -0.9, 0.12);
    swordPivot.rotation.x = Math.PI * 0.45;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.5, 8), goldMat);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), cyanGlowMat); pommel.position.y = -0.28;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.14), goldMat); guard.position.y = 0.24;
    const guardWingL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), goldMat); guardWingL.position.set(-0.28, 0.3, 0); guardWingL.rotation.z = 0.7;
    const guardWingR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), goldMat); guardWingR.position.set(0.28, 0.3, 0); guardWingR.rotation.z = -0.7;
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 2.45, 4), bladeMat);
    blade.scale.set(1.25, 1, 0.32); blade.position.y = 1.48;
    const bladeVein = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.25, 0.06), cyanGlowMat);
    bladeVein.position.y = 1.46;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.46, 4), bladeMat);
    tip.scale.set(1.25, 1, 0.32); tip.position.y = 2.92;
    swordPivot.add(hilt, pommel, guard, guardWingL, guardWingR, blade, bladeVein, tip);
    armR.add(upR, cuffR, handR, swordPivot);
    body.add(armR);

    // 4. 背後雙層反向旋轉【十二劍萬法金輪】法相！
    const swordWheel = new THREE.Group();
    swordWheel.position.set(0, 1.15, -0.76);
    const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.065, 8, 36), goldMat);
    const haloInner = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.045, 6, 28), cyanGlowMat);
    swordWheel.add(haloOuter, haloInner);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const sw = new THREE.Group();
      sw.position.set(Math.cos(a) * 1.98, Math.sin(a) * 1.98, 0);
      sw.rotation.z = a - Math.PI / 2;
      const sb = new THREE.Mesh(new THREE.ConeGeometry(0.065, 1.38, 4), bladeMat);
      sb.position.y = 0.35;
      const sg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.06), goldMat);
      sg.position.y = -0.32;
      sw.add(sb, sg);
      swordWheel.add(sw);
    }
    body.add(swordWheel);

    // 5. 腳下青金劍意蓮花微陣 ＋ 復活二階段【金光大漲通天金身氣場】！
    const footAura = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.65, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    footAura.rotation.x = -Math.PI / 2; footAura.position.y = 0.08;
    root.add(footAura);

    const reviveAuraMat = new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const reviveAura = new THREE.Group();
    const revShell = new THREE.Mesh(new THREE.SphereGeometry(2.5, 16, 12), reviveAuraMat); revShell.position.y = 1.9;
    const revPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 18, 16, 1, true), reviveAuraMat); revPillar.position.y = 9.0;
    reviveAura.add(revShell, revPillar);
    reviveAura.visible = false;
    root.add(reviveAura);

    root.scale.setScalar(1.24);
    return { root, body, armL, armR, piboL, piboR, swordPivot, swordWheel, haloInner, footAura, bladeMat, reviveAura, reviveAuraMat, flashMaterials };
  }

  function animateSecondElder(md, { state, moving, chargePct = 0, revived = false }, dt, elapsed) {
    if (!md) return;
    md.swordWheel.rotation.z += dt * (revived ? 3.8 : 1.5);
    if (md.haloInner) md.haloInner.rotation.z -= dt * 3.2;
    if (md.footAura) md.footAura.rotation.z += dt * 1.4;
    if (md.piboL && md.piboR) {
      const wave = Math.sin(elapsed * 4.2) * 0.14;
      md.piboL.rotation.x = 0.55 + wave;
      md.piboR.rotation.x = 0.55 - wave;
    }
    md.body.position.y = 1.32 + Math.sin(elapsed * 2.8) * 0.16;
    if (md.reviveAura) {
      md.reviveAura.visible = revived;
      if (revived) {
        md.reviveAuraMat.opacity = 0.24 + Math.sin(elapsed * 8) * 0.09;
        const sc = 1.0 + Math.sin(elapsed * 5.5) * 0.06;
        md.reviveAura.scale.set(sc, 1, sc);
      }
    }
    if (state === 'charge_slash2' || state === 'sword_array') {
      md.armR.rotation.x = -2.7;
      md.armL.rotation.x = -1.45;
      md.body.rotation.x = -0.1;
      md.bladeMat.emissiveIntensity = 1.4 + chargePct * 2.2;
    } else if (state === 'slash1_strike' || state === 'slash3') {
      md.armR.rotation.x = -1.55 + Math.sin(elapsed * 26) * 1.45;
      md.armL.rotation.x = -0.45;
      md.body.rotation.y = Math.sin(elapsed * 26) * 0.35;
      md.bladeMat.emissiveIntensity = 2.3;
    } else {
      md.body.rotation.x = moving ? 0.14 : 0;
      md.body.rotation.y = 0;
      md.armR.rotation.x = moving ? -0.48 : -0.26 + Math.sin(elapsed * 2.2) * 0.1;
      md.armL.rotation.x = moving ? 0.38 : -0.14;
      md.bladeMat.emissiveIntensity = revived ? 1.8 : 1.05;
    }
  }

  // 程序化烘焙精緻【萬法劍陣】512×512 金青八卦劍紋大陣（屋頂與玩家頭頂共用！）
  let _sharedSwordArrayTex = null;
  function createSwordArrayDiscMesh(radius = 14) {
    if (!_sharedSwordArrayTex) {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const g = c.getContext('2d');
      g.translate(256, 256);
      const rad = g.createRadialGradient(0, 0, 12, 0, 0, 250);
      rad.addColorStop(0, 'rgba(110, 255, 223, 0.42)');
      rad.addColorStop(0.55, 'rgba(255, 208, 72, 0.22)');
      rad.addColorStop(0.92, 'rgba(255, 184, 48, 0.35)');
      rad.addColorStop(1, 'rgba(255, 184, 48, 0)');
      g.fillStyle = rad; g.beginPath(); g.arc(0, 0, 250, 0, Math.PI * 2); g.fill();
      [242, 228, 174, 158, 96].forEach((r, idx) => {
        g.strokeStyle = idx % 2 === 0 ? 'rgba(255, 224, 102, 0.92)' : 'rgba(110, 255, 223, 0.78)';
        g.lineWidth = idx === 0 ? 6 : 3;
        g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      });
      // 16 道放射古劍光紋與八方陣符
      for (let i = 0; i < 16; i++) {
        g.save(); g.rotate((i * Math.PI) / 8);
        g.strokeStyle = i % 2 === 0 ? 'rgba(255, 232, 130, 0.85)' : 'rgba(110, 255, 223, 0.55)';
        g.lineWidth = i % 2 === 0 ? 3.5 : 2;
        g.beginPath(); g.moveTo(0, -96); g.lineTo(0, -228); g.stroke();
        g.fillStyle = 'rgba(255, 240, 160, 0.95)';
        g.beginPath(); g.moveTo(0, -246); g.lineTo(8, -226); g.lineTo(-8, -226); g.closePath(); g.fill();
        g.restore();
      }
      _sharedSwordArrayTex = new THREE.CanvasTexture(c);
    }
    const g = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 48),
      new THREE.MeshBasicMaterial({ map: _sharedSwordArrayTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.96, radius * 1.03, 48),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    outerRing.rotation.x = -Math.PI / 2; outerRing.position.y = -0.15;
    const veil = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.9, radius * 0.65, 5.5, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.14, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    veil.position.y = -2.8;
    g.add(disc, outerRing, veil);
    return g;
  }

  // 共用立體飛劍幾何（15把/秒高效繪製，真正有劍鋒、劍格、金光尾焰的 3D 飛劍！）
  const _SW_BLADE_GEO = new THREE.ConeGeometry(0.12, 2.55, 4);
  _SW_BLADE_GEO.rotateX(Math.PI / 2);
  const _SW_GUARD_GEO = new THREE.BoxGeometry(0.5, 0.09, 0.1);
  const _SW_MAT_CACHE = new Map();

  function createFlyingSpiritSwordMesh(colorHex = 0xffe066, scale = 1.0) {
    let mats = _SW_MAT_CACHE.get(colorHex);
    if (!mats) {
      mats = [
        new THREE.MeshBasicMaterial({ color: 0xfff8d6 }),
        new THREE.MeshBasicMaterial({ color: colorHex })
      ];
      _SW_MAT_CACHE.set(colorHex, mats);
    }
    const g = new THREE.Group();
    const blade = new THREE.Mesh(_SW_BLADE_GEO, mats[0]); blade.position.z = 0.55;
    const guard = new THREE.Mesh(_SW_GUARD_GEO, mats[1]); guard.position.z = -0.55;
    g.add(blade, guard);
    g.scale.setScalar(scale);
    g.userData.sharedMats = true;
    return g;
  }

  // 真正彎月弧形 3D 劍氣（零分配共享幾何＋精簡 2 層銳利月牙，徹底消除 96 道齊射過繪卡頓！）
  const _CRES_ARC = Math.PI * 0.92;
  const _CRES_OUTER_GEO = new THREE.TorusGeometry(1.0, 0.13, 5, 14, _CRES_ARC);
  const _CRES_CORE_GEO = new THREE.TorusGeometry(0.97, 0.055, 4, 12, _CRES_ARC * 0.88);
  const _CRES_MAT_CACHE = new Map();

  function createCrescentSwordQiMesh(colorHex = 0xffcf40, coreHex = 0xfffbe6, radius = 2.0, tiltZ = 0) {
    const key = colorHex + '_' + coreHex;
    let mats = _CRES_MAT_CACHE.get(key);
    if (!mats) {
      mats = [
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
        new THREE.MeshBasicMaterial({ color: coreHex, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false })
      ];
      _CRES_MAT_CACHE.set(key, mats);
    }
    const grp = new THREE.Group();
    const roll = new THREE.Group();
    roll.rotation.z = tiltZ;
    const plane = new THREE.Group();
    plane.rotation.x = Math.PI / 2;
    const outer = new THREE.Mesh(_CRES_OUTER_GEO, mats[0]);
    outer.rotation.z = Math.PI / 2 - _CRES_ARC / 2;
    const core = new THREE.Mesh(_CRES_CORE_GEO, mats[1]);
    core.rotation.z = Math.PI / 2 - (_CRES_ARC * 0.88) / 2;
    plane.add(outer, core);
    roll.add(plane);
    grp.add(roll);
    grp.scale.setScalar(radius);
    grp.userData.sharedMats = true;
    return grp;
  }

  // 「定」仙氣光球（白金法印雙環旋轉，共享幾何與材質）
  const _SEAL_CORE_GEO = new THREE.OctahedronGeometry(0.72, 1);
  const _SEAL_RING_GEO = new THREE.TorusGeometry(1.35, 0.09, 6, 18);
  const _SEAL_HALO_GEO = new THREE.SphereGeometry(1.25, 10, 8);
  const _SEAL_MATS = [
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 }),
    new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
    new THREE.MeshBasicMaterial({ color: 0x70f8ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })
  ];

  function createSealQiOrbMesh() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(_SEAL_CORE_GEO, _SEAL_MATS[0]);
    const ring1 = new THREE.Mesh(_SEAL_RING_GEO, _SEAL_MATS[1]);
    const ring2 = new THREE.Mesh(_SEAL_RING_GEO, _SEAL_MATS[1]);
    ring2.rotation.x = Math.PI / 2;
    const halo = new THREE.Mesh(_SEAL_HALO_GEO, _SEAL_MATS[2]);
    g.add(core, ring1, ring2, halo);
    g.userData.ring1 = ring1; g.userData.ring2 = ring2;
    g.userData.sharedMats = true;
    return g;
  }

  // 木系神通【木鎮】神木牢柱（10 根圍困敵人，每根 1000 血！）
  function createWoodPillarMesh() {
    const g = new THREE.Group();
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, emissive: 0x164a22, emissiveIntensity: 0.45, roughness: 0.82 });
    const vineMat = new THREE.MeshBasicMaterial({ color: 0x4eff7a, transparent: true, opacity: 0.85 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 7.6, 8), barkMat);
    trunk.position.y = 3.8;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 8), barkMat);
    tip.position.y = 8.2;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 6, 12), vineMat);
    ring1.rotation.x = Math.PI / 2; ring1.position.y = 2.4;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.07, 6, 12), vineMat);
    ring2.rotation.x = Math.PI / 2; ring2.position.y = 5.2;
    g.add(trunk, tip, ring1, ring2);
    g.userData = { barkMat, vineMat };
    return g;
  }

  // --------------------------------------------------------------------------
  // 【青雲宗・大長老】高精細赤焰丹尊 3D 模型（烈日炎輪光背＋六顆懸浮神火珠＋天眼預知印＋赤金仙袍！）
  // --------------------------------------------------------------------------
  function createFirstElderMesh() {
    const root = new THREE.Group();
    const robeMat = new THREE.MeshLambertMaterial({ color: 0x3b0f14, emissive: 0x26080b, emissiveIntensity: 0.45 });
    const innerMat = new THREE.MeshLambertMaterial({ color: 0xffe8cc, emissive: 0x5c2614, emissiveIntensity: 0.25 });
    const trimGoldMat = new THREE.MeshLambertMaterial({ color: 0xffc83d, emissive: 0xb35c00, emissiveIntensity: 0.65 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf0d2b6 });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0xf7f8fc });
    const fireCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff5c0 });
    const fireGlowMat = new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false });
    const flashMaterials = [robeMat, innerMat, trimGoldMat];

    const body = new THREE.Group();
    body.position.y = 1.32;
    root.add(body);

    // 1. 威嚴赤金仙袍長擺（LatheGeometry 層疊寬袖道袍）
    const robePts = [
      new THREE.Vector2(0.92, -1.28),
      new THREE.Vector2(0.72, -0.82),
      new THREE.Vector2(0.48, -0.32),
      new THREE.Vector2(0.38, 0.12),
      new THREE.Vector2(0.48, 0.62),
      new THREE.Vector2(0.56, 1.08),
      new THREE.Vector2(0.3, 1.24)
    ];
    body.add(new THREE.Mesh(new THREE.LatheGeometry(robePts, 16), robeMat));
    const innerFront = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.9, 0.34), innerMat);
    innerFront.position.set(0, -0.1, 0.28);
    const hemRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.055, 6, 20), trimGoldMat);
    hemRing.rotation.x = Math.PI / 2; hemRing.position.y = -1.22;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.45, 0.22, 14), trimGoldMat);
    belt.position.y = 0.16;
    const beltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), fireGlowMat);
    beltGem.position.set(0, 0.16, 0.45);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.2, 0.06), trimGoldMat);
    sash.position.set(0, -0.44, 0.44);
    body.add(innerFront, hemRing, belt, beltGem, sash);

    // 炎肩金甲與飄帶
    [-1, 1].forEach((s) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), trimGoldMat);
      sh.scale.set(1.15, 0.72, 1.0);
      sh.position.set(s * 0.62, 1.06, 0);
      body.add(sh);
    });

    // 2. 威嚴仙尊頭雕（銀白長髮＋飄逸長髯＋赤金炎冠＋額心預判未來金印天眼！）
    const headG = new THREE.Group();
    headG.position.set(0, 1.48, 0.04);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), skinMat);
    head.scale.set(0.92, 1.06, 0.96);
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 8), trimGoldMat);
    crownBase.position.y = 0.28;
    const crownFlame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 5), fireGlowMat);
    crownFlame.position.set(0, 0.52, 0.05);
    const thirdEye = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), fireCoreMat);
    thirdEye.position.set(0, 0.11, 0.265);
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), fireCoreMat);
      eye.position.set(s * 0.1, 0.03, 0.25);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.03), hairMat);
      brow.position.set(s * 0.1, 0.09, 0.25); brow.rotation.z = s * -0.18;
      headG.add(eye, brow);
    });
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.76, 8), hairMat);
    beard.rotation.x = Math.PI; beard.position.set(0, -0.44, 0.18);
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.08, 0.14), hairMat);
    backHair.position.set(0, -0.34, -0.22);
    headG.add(head, crownBase, crownFlame, thirdEye, beard, backHair);
    body.add(headG);

    // 3. 雙臂與寬大炎袖（右手掌心常駐熾熱神火球，單手舉起即可狂射神火！）
    const rightArm = new THREE.Group();
    rightArm.position.set(-0.62, 1.0, 0.02);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.28, 0.92, 8), robeMat);
    rSleeve.position.y = -0.42;
    const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 12), trimGoldMat);
    rCuff.rotation.x = Math.PI / 2; rCuff.position.y = -0.86;
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
    rHand.position.y = -0.94;
    const palmFire = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), fireGlowMat);
    palmFire.position.set(0, -1.1, 0.12);
    const palmCore = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), fireCoreMat);
    palmCore.position.copy(palmFire.position);
    rightArm.add(rSleeve, rCuff, rHand, palmFire, palmCore);
    body.add(rightArm);

    const leftArm = new THREE.Group();
    leftArm.position.set(0.62, 1.0, 0.02);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.28, 0.92, 8), robeMat);
    lSleeve.position.y = -0.42;
    const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 12), trimGoldMat);
    lCuff.rotation.x = Math.PI / 2; lCuff.position.y = -0.86;
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
    lHand.position.y = -0.94;
    leftArm.add(lSleeve, lCuff, lHand);
    body.add(leftArm);

    // 4. 背後【赤焰烈日神輪】＋ 6 顆懸浮神火珠（極具大長老威壓！）
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.2, -0.58);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.065, 6, 24), trimGoldMat);
    const haloInner = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.035, 6, 20), fireGlowMat);
    haloGroup.add(haloRing, haloInner);
    const fireOrbGeo = new THREE.SphereGeometry(0.16, 8, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orb = new THREE.Mesh(fireOrbGeo, fireGlowMat);
      orb.position.set(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0);
      haloGroup.add(orb);
    }
    body.add(haloGroup);

    // 腳下灼熱赤金丹火光環
    const footRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 28), fireGlowMat);
    footRing.rotation.x = -Math.PI / 2;
    footRing.position.y = 0.08;
    root.add(footRing);

    root.scale.setScalar(1.25);
    return { root, body, headG, rightArm, leftArm, palmFire, haloGroup, footRing, flashMaterials };
  }

  function animateFirstElder(md, opts, dt, elapsed) {
    if (!md) return;
    const st = (opts && opts.state) || 'idle';
    const moving = Boolean(opts && opts.moving);
    md.body.position.y = 1.32 + Math.sin(elapsed * 2.8) * 0.14;
    if (md.haloGroup) md.haloGroup.rotation.z += dt * (st === 'idle' ? 0.8 : 2.8);
    if (md.footRing) md.footRing.rotation.z -= dt * 1.5;

    let rX = -0.25, rZ = -0.15, lX = -0.25, lZ = 0.15;
    if (st === 'divine_fire') {
      // 單手高舉朝玩家瘋狂射出神火！
      rX = -2.45 + Math.sin(elapsed * 22) * 0.16;
      rZ = -0.18;
      lX = 0.2; lZ = 0.4;
    } else if (st === 'fire_cannon') {
      rX = -1.55; rZ = 0.05;
      lX = -0.5; lZ = 0.3;
    } else if (st === 'fire_array' || st === 'meteor' || st === 'repair') {
      rX = -2.75; rZ = -0.35;
      lX = -2.75; lZ = 0.35;
    } else if (st === 'hell_hand') {
      rX = -0.4; rZ = -0.35;
      lX = -2.2 + Math.sin(elapsed * 10) * 0.3; lZ = 0.25;
    } else if (moving) {
      rX = -0.3 + Math.sin(elapsed * 6) * 0.25;
      lX = -0.3 - Math.sin(elapsed * 6) * 0.25;
    }
    const k = Math.min(1, dt * 12);
    md.rightArm.rotation.x += (rX - md.rightArm.rotation.x) * k;
    md.rightArm.rotation.z += (rZ - md.rightArm.rotation.z) * k;
    md.leftArm.rotation.x += (lX - md.leftArm.rotation.x) * k;
    md.leftArm.rotation.z += (lZ - md.leftArm.rotation.z) * k;
    if (md.palmFire) {
      const ps = (st === 'divine_fire' || st === 'fire_cannon' || st === 'meteor') ? (1.45 + Math.sin(elapsed * 24) * 0.28) : 0.9;
      md.palmFire.scale.setScalar(ps);
    }
  }

  // 天花板【赤焰焚天火陣】512×512 程式化法陣紋理（共用快取）
  let _sharedFireArrayTex = null;
  function createFireArrayDiscMesh(radius = 46) {
    if (!_sharedFireArrayTex) {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const g = c.getContext('2d');
      g.translate(256, 256);
      const rad = g.createRadialGradient(0, 0, 14, 0, 0, 250);
      rad.addColorStop(0, 'rgba(255, 240, 150, 0.52)');
      rad.addColorStop(0.5, 'rgba(255, 92, 24, 0.34)');
      rad.addColorStop(0.9, 'rgba(200, 24, 12, 0.42)');
      rad.addColorStop(1, 'rgba(200, 24, 12, 0)');
      g.fillStyle = rad; g.beginPath(); g.arc(0, 0, 250, 0, Math.PI * 2); g.fill();
      [242, 224, 170, 152, 92].forEach((r, idx) => {
        g.strokeStyle = idx % 2 === 0 ? 'rgba(255, 210, 80, 0.95)' : 'rgba(255, 86, 28, 0.85)';
        g.lineWidth = idx === 0 ? 7 : 3.5;
        g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      });
      for (let i = 0; i < 12; i++) {
        g.save(); g.rotate((i * Math.PI) / 6);
        g.strokeStyle = 'rgba(255, 196, 68, 0.88)';
        g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(0, -92); g.lineTo(0, -224); g.stroke();
        g.fillStyle = 'rgba(255, 236, 140, 0.95)';
        g.beginPath(); g.moveTo(0, -246); g.lineTo(10, -222); g.lineTo(-10, -222); g.closePath(); g.fill();
        g.restore();
      }
      _sharedFireArrayTex = new THREE.CanvasTexture(c);
    }
    const g = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 40),
      new THREE.MeshBasicMaterial({ map: _sharedFireArrayTex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    disc.rotation.x = Math.PI / 2;
    g.add(disc);
    return g;
  }

  // --------------------------------------------------------------------------
  // 程式化高精細【熔岩裂紋 / 動態流火 / 焦黑熔岩坑】共用貼圖與全面升級版 3D 火焰模型池！
  // --------------------------------------------------------------------------
  let _fireTexBundle = null;
  function _getFireTexBundle() {
    if (_fireTexBundle) return _fireTexBundle;

    // 1. 512×512 熔岩隕石表殼貼圖（焦黑玄武岩龜裂＋熾白金黃熔漿脈絡！）
    const mc = document.createElement('canvas'); mc.width = mc.height = 512;
    const mg = mc.getContext('2d');
    mg.fillStyle = '#1b0907';
    mg.fillRect(0, 0, 512, 512);
    // 焦黑火山岩塊底紋
    for (let i = 0; i < 420; i++) {
      const x = (i * 97) % 512, y = (i * 173) % 512;
      const r = 10 + (i % 24);
      mg.fillStyle = i % 3 === 0 ? 'rgba(48, 16, 10, 0.72)' : 'rgba(14, 5, 4, 0.78)';
      mg.beginPath(); mg.arc(x, y, r, 0, Math.PI * 2); mg.fill();
    }
    // 熾熱熔岩龜裂網路（外暈赤紅 → 中層金橘 → 內核熾白！）
    const crackPaths = [];
    for (let c = 0; c < 26; c++) {
      const pts = [];
      let cx = (c * 79) % 512, cy = (c * 131) % 512;
      let ang = (c * 1.7) % (Math.PI * 2);
      pts.push([cx, cy]);
      for (let s = 0; s < 9; s++) {
        ang += Math.sin(c * 3.1 + s * 2.3) * 0.9;
        cx += Math.cos(ang) * (24 + (s % 3) * 14);
        cy += Math.sin(ang) * (24 + (s % 2) * 16);
        pts.push([cx, cy]);
      }
      crackPaths.push(pts);
    }
    [
      { w: 18, col: 'rgba(255, 58, 12, 0.55)' },
      { w: 9, col: 'rgba(255, 136, 26, 0.88)' },
      { w: 3.5, col: 'rgba(255, 246, 175, 0.98)' }
    ].forEach((st) => {
      mg.strokeStyle = st.col;
      mg.lineWidth = st.w;
      mg.lineCap = 'round';
      mg.lineJoin = 'round';
      crackPaths.forEach((pts) => {
        mg.beginPath();
        pts.forEach((p, idx) => idx === 0 ? mg.moveTo(p[0], p[1]) : mg.lineTo(p[0], p[1]));
        mg.stroke();
      });
    });
    const magmaTex = new THREE.CanvasTexture(mc);
    magmaTex.wrapS = magmaTex.wrapT = THREE.RepeatWrapping;

    // 2. 256×512 動態奔騰烈焰紋理（可供火柱、流星焰尾、火球拖尾、地面火舌每幀流動捲動！）
    const fc = document.createElement('canvas'); fc.width = 256; fc.height = 512;
    const fg = fc.getContext('2d');
    fg.clearRect(0, 0, 256, 512);
    for (let t = 0; t < 18; t++) {
      const bx = (t / 18) * 256 + ((t % 3) - 1) * 7;
      const bw = 22 + (t % 4) * 10;
      const bh = 300 + (t % 5) * 44;
      const gr = fg.createLinearGradient(bx, 512, bx, 512 - bh);
      gr.addColorStop(0.0, 'rgba(255, 252, 210, 0.95)');
      gr.addColorStop(0.22, 'rgba(255, 188, 48, 0.9)');
      gr.addColorStop(0.58, 'rgba(255, 68, 14, 0.72)');
      gr.addColorStop(0.86, 'rgba(170, 18, 6, 0.3)');
      gr.addColorStop(1.0, 'rgba(120, 10, 0, 0)');
      fg.fillStyle = gr;
      fg.beginPath();
      fg.moveTo(bx - bw * 0.5, 512);
      fg.quadraticCurveTo(bx - bw * 0.65, 512 - bh * 0.45, bx + Math.sin(t * 2.1) * 14, 512 - bh);
      fg.quadraticCurveTo(bx + bw * 0.65, 512 - bh * 0.45, bx + bw * 0.5, 512);
      fg.closePath();
      fg.fill();
    }
    // 向上飛舞火星亮點
    for (let s = 0; s < 48; s++) {
      const sx = (s * 53) % 256, sy = (s * 89) % 440;
      fg.fillStyle = s % 2 === 0 ? 'rgba(255, 245, 175, 0.92)' : 'rgba(255, 140, 32, 0.85)';
      fg.beginPath(); fg.arc(sx, sy, 2 + (s % 3), 0, Math.PI * 2); fg.fill();
    }
    const flameTex = new THREE.CanvasTexture(fc);
    flameTex.wrapS = flameTex.wrapT = THREE.RepeatWrapping;

    // 3. 256×256 地面熔岩焦坑貼圖（熾熱裂縫核心漸層過渡至焦黑邊緣）
    const sc = document.createElement('canvas'); sc.width = sc.height = 256;
    const sg = sc.getContext('2d');
    sg.translate(128, 128);
    const sRad = sg.createRadialGradient(0, 0, 8, 0, 0, 124);
    sRad.addColorStop(0.0, 'rgba(255, 246, 175, 0.95)');
    sRad.addColorStop(0.28, 'rgba(255, 120, 22, 0.85)');
    sRad.addColorStop(0.62, 'rgba(195, 32, 10, 0.58)');
    sRad.addColorStop(0.86, 'rgba(32, 10, 8, 0.35)');
    sRad.addColorStop(1.0, 'rgba(16, 4, 4, 0)');
    sg.fillStyle = sRad;
    sg.beginPath(); sg.arc(0, 0, 124, 0, Math.PI * 2); sg.fill();
    for (let r = 0; r < 14; r++) {
      const a = (r / 14) * Math.PI * 2;
      sg.strokeStyle = r % 2 === 0 ? 'rgba(255, 232, 128, 0.82)' : 'rgba(255, 86, 18, 0.72)';
      sg.lineWidth = r % 2 === 0 ? 3.2 : 2.0;
      sg.beginPath();
      sg.moveTo(0, 0);
      sg.lineTo(Math.cos(a + 0.14) * 52, Math.sin(a + 0.14) * 52);
      sg.lineTo(Math.cos(a - 0.08) * 104, Math.sin(a - 0.08) * 104);
      sg.stroke();
    }
    const scorchTex = new THREE.CanvasTexture(sc);

    _fireTexBundle = { magmaTex, flameTex, scorchTex };
    return _fireTexBundle;
  }

  function updateFireTextures(dt) {
    if (!_fireTexBundle) return;
    if (_fireTexBundle.flameTex && _fireTexBundle.flameTex.offset) {
      _fireTexBundle.flameTex.offset.y = (_fireTexBundle.flameTex.offset.y - dt * 1.85) % 1;
    }
    if (_fireTexBundle.magmaTex && _fireTexBundle.magmaTex.offset) {
      _fireTexBundle.magmaTex.offset.x = (_fireTexBundle.magmaTex.offset.x + dt * 0.08) % 1;
    }
  }

  // 雕塑崎嶇火山隕石幾何體（確定性位移造出真實岩稜與隕石坑，告別光滑多面體！）
  function _buildSculptedAsteroidGeo(detail = 2) {
    const geo = new THREE.IcosahedronGeometry(1.0, detail);
    const pos = geo.attributes && geo.attributes.position;
    if (pos) {
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        const ridge = Math.sin(vx * 5.2 + vy * 3.7) * 0.11 + Math.cos(vy * 6.4 - vz * 4.8) * 0.09 + Math.sin(vz * 7.5 + vx * 4.1) * 0.06;
        const crater = Math.max(0, Math.sin(vx * 3.1) * Math.cos(vz * 3.3)) * -0.14;
        const s = 0.96 + ridge + crater;
        pos.setXYZ(i, vx * s, vy * s, vz * s);
      }
      if (geo.computeVertexNormals) geo.computeVertexNormals();
    }
    return geo;
  }

  // 1. 升級版【火砲／神火】彗星炎球模型（熔岩核＋流動焰尾＋旋轉火環！）
  let _fbCache = null;
  function createFireballProjMesh(isCannon = false) {
    if (!_fbCache) {
      const tb = _getFireTexBundle();
      const tailGeo = new THREE.ConeGeometry(0.95, 3.6, 10, 1, true);
      tailGeo.rotateX(-Math.PI / 2); // 焰尾朝 -Z 拖曳在飛行後方！
      const innerTailGeo = new THREE.ConeGeometry(0.55, 2.5, 8, 1, true);
      innerTailGeo.rotateX(-Math.PI / 2);
      _fbCache = {
        coreGeo: _buildSculptedAsteroidGeo(1),
        auraGeo: new THREE.SphereGeometry(1.02, 12, 10),
        tailGeo,
        innerTailGeo,
        ringGeo: new THREE.TorusGeometry(1.12, 0.1, 6, 18),
        coreMat: new THREE.MeshBasicMaterial({ map: tb.magmaTex, color: 0xffd28a }),
        cannonAuraMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xff5218, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
        divineAuraMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xff9428, transparent: true, opacity: 0.84, blending: THREE.AdditiveBlending, depthWrite: false }),
        tailOuterMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xff4a12, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        tailInnerMat: new THREE.MeshBasicMaterial({ color: 0xfff0a8, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        ringMat: new THREE.MeshBasicMaterial({ color: 0xffcf40, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      };
    }
    const g = new THREE.Group();
    const core = new THREE.Mesh(_fbCache.coreGeo, _fbCache.coreMat);
    core.scale.setScalar(0.72);
    const aura = new THREE.Mesh(_fbCache.auraGeo, isCannon ? _fbCache.cannonAuraMat : _fbCache.divineAuraMat);
    const tailOuter = new THREE.Mesh(_fbCache.tailGeo, _fbCache.tailOuterMat);
    tailOuter.position.z = -1.85;
    const tailInner = new THREE.Mesh(_fbCache.innerTailGeo, _fbCache.tailInnerMat);
    tailInner.position.z = -1.35;
    g.add(core, aura, tailOuter, tailInner);
    if (isCannon) {
      const r1 = new THREE.Mesh(_fbCache.ringGeo, _fbCache.ringMat);
      const r2 = new THREE.Mesh(_fbCache.ringGeo, _fbCache.ringMat);
      r1.rotation.set(0.6, 0.4, 0);
      r2.rotation.set(-0.6, -0.4, Math.PI / 2);
      g.add(r1, r2);
      g.userData.spinRings = [r1, r2];
    }
    g.userData.core = core;
    g.scale.setScalar(isCannon ? 2.25 : 1.08);
    g.userData.sharedMats = true;
    return g;
  }

  // 2. 升級版【地面持續烈火】熔岩焦坑＋立體交錯流火舌（完全取代生硬圓錐！）
  let _fpCache = null;
  function createGroundFirePatchMesh(radius = 5.0) {
    if (!_fpCache) {
      const tb = _getFireTexBundle();
      _fpCache = {
        craterGeo: new THREE.CircleGeometry(1.0, 22),
        plumeGeo: new THREE.PlaneGeometry(1.0, 1.0),
        craterMat: new THREE.MeshBasicMaterial({ map: tb.scorchTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        flameOuterMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xff6e20, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        flameCoreMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xffe896, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      };
    }
    const g = new THREE.Group();
    const crater = new THREE.Mesh(_fpCache.craterGeo, _fpCache.craterMat);
    crater.rotation.x = -Math.PI / 2;
    crater.scale.setScalar(radius * 1.08);
    crater.position.y = 0.14;
    g.add(crater);

    const flames = [];
    // 中央三片交錯 60° 立體熾熱主火舌（任何視角都飽滿如真火！）
    for (let k = 0; k < 3; k++) {
      const fm = new THREE.Mesh(_fpCache.plumeGeo, k === 0 ? _fpCache.flameCoreMat : _fpCache.flameOuterMat);
      const h = radius * (k === 0 ? 0.92 : 1.08);
      fm.scale.set(radius * 1.15, h, 1);
      fm.position.y = h * 0.45;
      fm.rotation.y = (k * Math.PI) / 3;
      g.add(fm);
      flames.push(fm);
    }
    // 外圍 2 簇跳動側火舌增加層次感
    [0.8, 3.9].forEach((a) => {
      const sf = new THREE.Mesh(_fpCache.plumeGeo, _fpCache.flameOuterMat);
      const h = radius * 0.68;
      sf.scale.set(radius * 0.72, h, 1);
      sf.position.set(Math.cos(a) * radius * 0.42, h * 0.42, Math.sin(a) * radius * 0.42);
      sf.rotation.y = a + 0.5;
      g.add(sf);
      flames.push(sf);
    });
    g.userData.flames = flames;
    g.userData.baseH = radius * 0.92;
    g.userData.sharedMats = true;
    return g;
  }

  // 3. 升級版【火陣移動火柱】螺旋流焰龍捲柱＋3 道傾斜旋炎環＋焦黑熔岩底座！
  let _pillarCache = null;
  function createMovingFirePillarMesh(radius = 3.1) {
    if (!_pillarCache) {
      const tb = _getFireTexBundle();
      _pillarCache = {
        outerGeo: new THREE.CylinderGeometry(1.05, 1.28, 48, 14, 1, true),
        coreGeo: new THREE.CylinderGeometry(0.46, 0.58, 48, 10, 1, true),
        helixGeo: new THREE.TorusGeometry(1.38, 0.16, 6, 20),
        baseGeo: new THREE.CircleGeometry(1.65, 22),
        outerMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xff5a18, transparent: true, opacity: 0.86, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        coreMat: new THREE.MeshBasicMaterial({ color: 0xfff5c0, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        helixMat: new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, opacity: 0.84, blending: THREE.AdditiveBlending, depthWrite: false }),
        baseMat: new THREE.MeshBasicMaterial({ map: tb.scorchTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      };
    }
    const g = new THREE.Group();
    const outer = new THREE.Mesh(_pillarCache.outerGeo, _pillarCache.outerMat);
    outer.position.y = 24; outer.scale.set(radius, 1, radius);
    const core = new THREE.Mesh(_pillarCache.coreGeo, _pillarCache.coreMat);
    core.position.y = 24; core.scale.set(radius, 1, radius);
    const base = new THREE.Mesh(_pillarCache.baseGeo, _pillarCache.baseMat);
    base.rotation.x = -Math.PI / 2; base.position.y = 0.22; base.scale.setScalar(radius);
    g.add(outer, core, base);
    const rings = [];
    [7, 20, 34].forEach((ry, idx) => {
      const hr = new THREE.Mesh(_pillarCache.helixGeo, _pillarCache.helixMat);
      hr.position.y = ry;
      hr.scale.setScalar(radius);
      hr.rotation.set(Math.PI / 2 + (idx % 2 === 0 ? 0.34 : -0.34), idx * 0.9, 0.25);
      g.add(hr);
      rings.push(hr);
    });
    g.userData.rings = rings;
    g.userData.sharedMats = true;
    return g;
  }

  // 4. 史詩升級版【地火流星】末日熔岩星體（雕塑龜裂隕石核＋底部大氣燒蝕激波罩＋雙層咆哮流火彗尾＋雙衝擊火環＋6 塊伴隨飛石！）
  let _meteorCache = null;
  function createEarthfireMeteorMesh(radius = 10.5) {
    if (!_meteorCache) {
      const tb = _getFireTexBundle();
      _meteorCache = {
        rockGeo: _buildSculptedAsteroidGeo(2),
        magmaCoreGeo: new THREE.DodecahedronGeometry(0.86, 1),
        bowShockGeo: new THREE.SphereGeometry(1.16, 18, 12, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
        tailOuterGeo: new THREE.ConeGeometry(1.38, 4.2, 16, 1, true),
        tailInnerGeo: new THREE.ConeGeometry(0.82, 3.1, 12, 1, true),
        shockRingGeo: new THREE.TorusGeometry(1.32, 0.085, 6, 24),
        debrisGeo: _buildSculptedAsteroidGeo(0),
        rockMat: new THREE.MeshLambertMaterial({ map: tb.magmaTex, emissive: 0xd93808, emissiveIntensity: 0.72 }),
        magmaCoreMat: new THREE.MeshBasicMaterial({ color: 0xfff0a0 }),
        bowShockMat: new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        tailOuterMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xff5a18, transparent: true, opacity: 0.86, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        tailInnerMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xffe484, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        shockRingMat: new THREE.MeshBasicMaterial({ color: 0xff9a26, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }),
        debrisMat: new THREE.MeshBasicMaterial({ map: tb.magmaTex, color: 0xff9e5e })
      };
    }
    const g = new THREE.Group();

    // 獨立翻滾的核心隕石星體＋伴隨熔岩衛星碎石
    const coreGroup = new THREE.Group();
    const rock = new THREE.Mesh(_meteorCache.rockGeo, _meteorCache.rockMat);
    const innerCore = new THREE.Mesh(_meteorCache.magmaCoreGeo, _meteorCache.magmaCoreMat);
    coreGroup.add(rock, innerCore);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const d = new THREE.Mesh(_meteorCache.debrisGeo, _meteorCache.debrisMat);
      d.scale.setScalar(0.14 + (i % 3) * 0.06);
      d.position.set(Math.cos(a) * (1.28 + (i % 2) * 0.22), 0.35 + (i % 3) * 0.45, Math.sin(a) * (1.28 + (i % 2) * 0.22));
      d.rotation.set(i, i * 1.4, i * 0.7);
      coreGroup.add(d);
    }
    g.add(coreGroup);

    // 永遠筆直朝天拖曳的大氣燒蝕激波罩＋雙層咆哮彗尾＋雙火環（絕不跟著隕石倒轉！）
    const tailGroup = new THREE.Group();
    const bowShock = new THREE.Mesh(_meteorCache.bowShockGeo, _meteorCache.bowShockMat);
    bowShock.position.y = -0.06;
    const tailOuter = new THREE.Mesh(_meteorCache.tailOuterGeo, _meteorCache.tailOuterMat);
    tailOuter.position.y = 2.05;
    const tailInner = new THREE.Mesh(_meteorCache.tailInnerGeo, _meteorCache.tailInnerMat);
    tailInner.position.y = 1.55;
    const ring1 = new THREE.Mesh(_meteorCache.shockRingGeo, _meteorCache.shockRingMat);
    ring1.rotation.x = Math.PI / 2; ring1.position.y = 0.25;
    const ring2 = new THREE.Mesh(_meteorCache.shockRingGeo, _meteorCache.shockRingMat);
    ring2.rotation.x = Math.PI / 2; ring2.position.y = 1.35; ring2.scale.setScalar(0.84);
    tailGroup.add(bowShock, tailOuter, tailInner, ring1, ring2);
    g.add(tailGroup);

    g.scale.setScalar(radius);
    g.userData = { coreGroup, tailGroup, ring1, ring2, sharedMats: true };
    return g;
  }

  // 【地獄手】巨型黑曜赤焰魔爪手（能直接把御劍中的玩家從空中一把抓下來重摔！）
  function createHellHandMesh() {
    const g = new THREE.Group();
    const obsMat = new THREE.MeshLambertMaterial({ color: 0x1e0b10, emissive: 0x6b1111, emissiveIntensity: 0.72 });
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const palm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 0.9), obsMat);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 2.4, 8), obsMat);
    wrist.position.y = -2.2;
    const rune = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.88, 16), lavaMat);
    rune.position.z = 0.5;
    g.add(palm, wrist, rune);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const fg = new THREE.Group();
      fg.position.set(-1.05 + i * 0.7, 1.35, 0);
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.65, 0.52), obsMat);
      seg1.position.y = 0.8;
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 5), lavaMat);
      claw.position.y = 2.1;
      fg.add(seg1, claw);
      g.add(fg);
      fingers.push(fg);
    }
    const thumb = new THREE.Group();
    thumb.position.set(1.38, 0.1, 0.25);
    thumb.rotation.z = -0.65;
    const tSeg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.4, 0.5), obsMat);
    tSeg.position.y = 0.65;
    const tClaw = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.9, 5), lavaMat);
    tClaw.position.y = 1.65;
    thumb.add(tSeg, tClaw);
    g.add(thumb);
    fingers.push(thumb);
    g.userData = { fingers, obsMat, lavaMat };
    return g;
  }

  // --------------------------------------------------------------------------
  // 【區域守關・青雲宗宗主・玄機子】至高劍火雙絕宗主 3D 模型
  // （帝皇玄金層疊道袍＋左炎右劍雙神肩甲＋背後四劍四火太極雙輪＋玄機天炎仙劍！）
  // --------------------------------------------------------------------------
  function createSectMasterMesh() {
    const root = new THREE.Group();
    const robeMat = new THREE.MeshLambertMaterial({ color: 0x0e1a2e, emissive: 0x071224, emissiveIntensity: 0.48 });
    const innerMat = new THREE.MeshLambertMaterial({ color: 0xf4f8ff, emissive: 0x243b5e, emissiveIntensity: 0.25 });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xffd54f, emissive: 0xb87308, emissiveIntensity: 0.72 });
    const crimsonMat = new THREE.MeshLambertMaterial({ color: 0x8f1a18, emissive: 0x5c0e0c, emissiveIntensity: 0.55 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf0d5bc });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0xf7f9ff });
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x6effdf, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const fireGlowMat = new THREE.MeshBasicMaterial({ color: 0xff6218, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const swordBladeMat = new THREE.MeshBasicMaterial({ color: 0xe6ffff });
    const flashMaterials = [robeMat, innerMat, goldMat, crimsonMat];

    const body = new THREE.Group();
    body.position.y = 1.38;
    root.add(body);

    // 1. 至高宗主玄金道袍長擺
    const robePts = [
      new THREE.Vector2(0.98, -1.34),
      new THREE.Vector2(0.76, -0.84),
      new THREE.Vector2(0.5, -0.32),
      new THREE.Vector2(0.4, 0.14),
      new THREE.Vector2(0.5, 0.66),
      new THREE.Vector2(0.6, 1.14),
      new THREE.Vector2(0.32, 1.3)
    ];
    body.add(new THREE.Mesh(new THREE.LatheGeometry(robePts, 18), robeMat));
    const innerFront = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.0, 0.36), innerMat);
    innerFront.position.set(0, -0.1, 0.28);
    const hemRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 22), goldMat);
    hemRing.rotation.x = Math.PI / 2; hemRing.position.y = -1.28;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.24, 14), goldMat);
    belt.position.y = 0.18;
    const sashFire = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.28, 0.06), crimsonMat);
    sashFire.position.set(-0.14, -0.46, 0.45);
    const sashSword = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.28, 0.06), goldMat);
    sashSword.position.set(0.14, -0.46, 0.45);
    body.add(innerFront, hemRing, belt, sashFire, sashSword);

    // 非對稱「左炎右劍」宗主雙神肩甲
    const shL = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), crimsonMat);
    shL.scale.set(1.2, 0.78, 1.05); shL.position.set(0.68, 1.12, 0);
    const shLFlame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 5), fireGlowMat);
    shLFlame.position.set(0.76, 1.44, 0);
    const shR = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), goldMat);
    shR.scale.set(1.2, 0.78, 1.05); shR.position.set(-0.68, 1.12, 0);
    const shRWing = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 4), cyanGlowMat);
    shRWing.position.set(-0.82, 1.46, 0); shRWing.rotation.z = 0.4;
    body.add(shL, shLFlame, shR, shRWing);

    // 2. 威嚴仙尊頭雕（銀髮飄髯＋帝皇太極玄冠）
    const headG = new THREE.Group();
    headG.position.set(0, 1.56, 0.04);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), skinMat);
    head.scale.set(0.92, 1.06, 0.96);
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.24, 8), goldMat);
    crownBase.position.y = 0.3;
    const crownSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), cyanGlowMat);
    crownSpire.position.set(0, 0.56, 0.04);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), fireGlowMat);
    eyeL.position.set(0.1, 0.03, 0.26);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), cyanGlowMat);
    eyeR.position.set(-0.1, 0.03, 0.26);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.86, 8), hairMat);
    beard.rotation.x = Math.PI; beard.position.set(0, -0.48, 0.18);
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.18, 0.15), hairMat);
    backHair.position.set(0, -0.36, -0.22);
    headG.add(head, crownBase, crownSpire, eyeL, eyeR, beard, backHair);
    body.add(headG);

    // 3. 右臂持【玄機天炎仙劍】＋ 左臂掌心懸浮【熾熱神火球】
    const rightArm = new THREE.Group();
    rightArm.position.set(-0.66, 1.04, 0.02);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 0.96, 8), robeMat);
    rSleeve.position.y = -0.44;
    const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.038, 6, 12), goldMat);
    rCuff.rotation.x = Math.PI / 2; rCuff.position.y = -0.9;
    const swordG = new THREE.Group();
    swordG.position.set(0, -0.98, 0.12);
    swordG.rotation.x = Math.PI * 0.45;
    const sHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6), goldMat);
    const sGuard = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.12), goldMat);
    sGuard.position.y = 0.22;
    const sBlade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.55, 0.035), swordBladeMat);
    sBlade.position.y = 1.5;
    const sAura = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.65, 0.06), cyanGlowMat);
    sAura.position.y = 1.5;
    swordG.add(sHilt, sGuard, sBlade, sAura);
    rightArm.add(rSleeve, rCuff, swordG);
    body.add(rightArm);

    const leftArm = new THREE.Group();
    leftArm.position.set(0.66, 1.04, 0.02);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 0.96, 8), robeMat);
    lSleeve.position.y = -0.44;
    const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.038, 6, 12), crimsonMat);
    lCuff.rotation.x = Math.PI / 2; lCuff.position.y = -0.9;
    const palmOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), fireGlowMat);
    palmOrb.position.set(0, -1.14, 0.14);
    leftArm.add(lSleeve, lCuff, palmOrb);
    body.add(leftArm);

    // 4. 背後至高【太極劍火雙輪光背】（4 柄飛劍＋4 顆神火珠反向旋轉！）
    const haloOuter = new THREE.Group();
    haloOuter.position.set(0, 1.32, -0.66);
    haloOuter.add(new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.075, 6, 28), goldMat));
    const miniSwordGeo = new THREE.ConeGeometry(0.09, 0.95, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const ms = new THREE.Mesh(miniSwordGeo, cyanGlowMat);
      ms.position.set(Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0);
      ms.rotation.z = a - Math.PI / 2;
      haloOuter.add(ms);
    }
    const haloInner = new THREE.Group();
    haloInner.position.set(0, 1.32, -0.58);
    haloInner.add(new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.055, 6, 24), fireGlowMat));
    const miniOrbGeo = new THREE.SphereGeometry(0.18, 8, 6);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const mo = new THREE.Mesh(miniOrbGeo, fireGlowMat);
      mo.position.set(Math.cos(a) * 1.38, Math.sin(a) * 1.38, 0);
      haloInner.add(mo);
    }
    body.add(haloOuter, haloInner);

    // 腳下雙色太極劍火領域光環
    const footRing = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.75, 32), goldMat);
    footRing.rotation.x = -Math.PI / 2;
    footRing.position.y = 0.08;
    root.add(footRing);

    root.scale.setScalar(1.34);
    return { root, body, headG, rightArm, leftArm, palmOrb, haloOuter, haloInner, footRing, flashMaterials };
  }

  function animateSectMaster(md, opts, dt, elapsed) {
    if (!md) return;
    const st = (opts && opts.state) || 'idle';
    const moving = Boolean(opts && opts.moving);
    md.body.position.y = 1.38 + Math.sin(elapsed * 2.6) * 0.16;
    if (md.haloOuter) md.haloOuter.rotation.z += dt * (st === 'idle' ? 0.9 : 3.2);
    if (md.haloInner) md.haloInner.rotation.z -= dt * (st === 'idle' ? 1.2 : 3.8);
    if (md.footRing) md.footRing.rotation.z += dt * 1.4;

    let rX = -0.28, rZ = -0.15, lX = -0.28, lZ = 0.15;
    if (st === 'divine_sword') {
      rX = -2.4 + Math.sin(elapsed * 22) * 0.18; rZ = -0.15;
      lX = 0.15; lZ = 0.4;
    } else if (st === 'sword_cannon' || st === 'slash1_strike') {
      rX = -1.65; rZ = 0.12; lX = -0.6; lZ = 0.35;
    } else if (st === 'charge_slash2' || st === 'myriad_fire_array' || st === 'sword_pillar_array') {
      rX = -2.8; rZ = -0.35; lX = -2.8; lZ = 0.35;
    } else if (st === 'slash3') {
      rX = -1.35 + Math.sin(elapsed * 24) * 1.05; rZ = Math.cos(elapsed * 24) * 0.7;
      lX = -0.6; lZ = 0.35;
    } else if (st === 'domain_cast') {
      rX = -1.8; rZ = -1.15; lX = -1.8; lZ = 1.15;
    } else if (moving) {
      rX = -0.3 + Math.sin(elapsed * 6) * 0.26;
      lX = -0.3 - Math.sin(elapsed * 6) * 0.26;
    }
    const k = Math.min(1, dt * 12);
    md.rightArm.rotation.x += (rX - md.rightArm.rotation.x) * k;
    md.rightArm.rotation.z += (rZ - md.rightArm.rotation.z) * k;
    md.leftArm.rotation.x += (lX - md.leftArm.rotation.x) * k;
    md.leftArm.rotation.z += (lZ - md.leftArm.rotation.z) * k;
    if (md.palmOrb) {
      md.palmOrb.scale.setScalar((st === 'myriad_fire_array' || st === 'domain_cast') ? (1.6 + Math.sin(elapsed * 20) * 0.3) : 1.0);
    }
  }

  // 【劍炮】巨型青金能量劍砲彈（神劍彈頭＋雙旋光環＋彗星劍芒拖尾，共用零分配！）
  let _scCache = null;
  function createSwordCannonMesh() {
    if (!_scCache) {
      const bladeGeo = new THREE.ConeGeometry(0.68, 5.4, 4);
      bladeGeo.rotateX(Math.PI / 2);
      const tailGeo = new THREE.ConeGeometry(1.15, 4.8, 10, 1, true);
      tailGeo.rotateX(-Math.PI / 2);
      _scCache = {
        bladeGeo,
        tailGeo,
        ringGeo: new THREE.TorusGeometry(1.55, 0.14, 6, 20),
        coreMat: new THREE.MeshBasicMaterial({ color: 0xffffff }),
        auraMat: new THREE.MeshBasicMaterial({ color: 0x58ffd2, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        ringMat: new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      };
    }
    const g = new THREE.Group();
    const blade = new THREE.Mesh(_scCache.bladeGeo, _scCache.coreMat); blade.position.z = 1.2;
    const tail = new THREE.Mesh(_scCache.tailGeo, _scCache.auraMat); tail.position.z = -2.2;
    const r1 = new THREE.Mesh(_scCache.ringGeo, _scCache.ringMat);
    const r2 = new THREE.Mesh(_scCache.ringGeo, _scCache.ringMat);
    r1.rotation.set(0.5, 0.4, 0); r2.rotation.set(-0.5, -0.4, Math.PI / 2);
    g.add(blade, tail, r1, r2);
    g.scale.setScalar(1.55);
    g.userData = { spinRings: [r1, r2], sharedMats: true };
    return g;
  }

  // 【劍柱陣】50m 移動青金劍氣龍捲柱（旋渦劍風＋4 條螺旋劍光環＋發光劍紋底座！）
  let _spCache = null;
  function createMovingSwordPillarMesh(radius = 3.1) {
    if (!_spCache) {
      const tb = _getFireTexBundle();
      _spCache = {
        outerGeo: new THREE.CylinderGeometry(1.05, 1.25, 50, 14, 1, true),
        coreGeo: new THREE.CylinderGeometry(0.45, 0.56, 50, 10, 1, true),
        ringGeo: new THREE.TorusGeometry(1.38, 0.15, 6, 20),
        baseGeo: new THREE.RingGeometry(0.65, 1.35, 22),
        outerMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0x48ffe0, transparent: true, opacity: 0.84, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        coreMat: new THREE.MeshBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        ringMat: new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false })
      };
    }
    const g = new THREE.Group();
    const outer = new THREE.Mesh(_spCache.outerGeo, _spCache.outerMat);
    outer.position.y = 25; outer.scale.set(radius, 1, radius);
    const core = new THREE.Mesh(_spCache.coreGeo, _spCache.coreMat);
    core.position.y = 25; core.scale.set(radius, 1, radius);
    const base = new THREE.Mesh(_spCache.baseGeo, _spCache.ringMat);
    base.rotation.x = -Math.PI / 2; base.position.y = 0.22; base.scale.setScalar(radius);
    g.add(outer, core, base);
    [8, 20, 32, 43].forEach((ry, idx) => {
      const r = new THREE.Mesh(_spCache.ringGeo, _spCache.ringMat);
      r.position.y = ry; r.scale.setScalar(radius);
      r.rotation.set(Math.PI / 2 + (idx % 2 ? 0.36 : -0.36), idx * 0.8, 0.25);
      g.add(r);
    });
    g.userData.sharedMats = true;
    return g;
  }

  // 【萬火陣】天降赤焰火箭彈（熔岩箭鏃＋動態流火拖尾，共用零分配！）
  let _faCache = null;
  function createFallingFireArrowMesh(scale = 1.0) {
    if (!_faCache) {
      const tb = _getFireTexBundle();
      const headGeo = new THREE.ConeGeometry(0.28, 2.2, 5);
      headGeo.rotateX(Math.PI / 2);
      const tailGeo = new THREE.ConeGeometry(0.45, 2.8, 7, 1, true);
      tailGeo.rotateX(-Math.PI / 2);
      _faCache = {
        headGeo,
        tailGeo,
        headMat: new THREE.MeshBasicMaterial({ color: 0xfff0a0 }),
        tailMat: new THREE.MeshBasicMaterial({ map: tb.flameTex, color: 0xff5212, transparent: true, opacity: 0.86, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      };
    }
    const g = new THREE.Group();
    const head = new THREE.Mesh(_faCache.headGeo, _faCache.headMat); head.position.z = 0.7;
    const tail = new THREE.Mesh(_faCache.tailGeo, _faCache.tailMat); tail.position.z = -1.3;
    g.add(head, tail);
    g.scale.setScalar(scale);
    g.userData.sharedMats = true;
    return g;
  }

  // 【木・木刺】從地板猛然刺出的參天青靈神木巨刺！
  const _WSPIKE_TRUNK_GEO = new THREE.ConeGeometry(1.65, 13.5, 8);
  const _WSPIKE_SUB_GEO = new THREE.ConeGeometry(0.72, 6.2, 6);
  const _WSPIKE_RING_GEO = new THREE.TorusGeometry(2.2, 0.14, 6, 18);
  const _WSPIKE_MATS = [
    new THREE.MeshLambertMaterial({ color: 0x4d3118, emissive: 0x165c28, emissiveIntensity: 0.55 }),
    new THREE.MeshBasicMaterial({ color: 0x4eff7a, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
  ];

  function createWoodSpikeMesh() {
    const g = new THREE.Group();
    const main = new THREE.Mesh(_WSPIKE_TRUNK_GEO, _WSPIKE_MATS[0]);
    main.position.y = 6.75;
    const ring = new THREE.Mesh(_WSPIKE_RING_GEO, _WSPIKE_MATS[1]);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.35;
    g.add(main, ring);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const sub = new THREE.Mesh(_WSPIKE_SUB_GEO, _WSPIKE_MATS[0]);
      sub.position.set(Math.cos(a) * 1.35, 2.6, Math.sin(a) * 1.35);
      sub.rotation.z = -Math.cos(a) * 0.42;
      sub.rotation.x = Math.sin(a) * 0.42;
      g.add(sub);
    }
    const tipGlow = new THREE.Mesh(_WSPIKE_SUB_GEO, _WSPIKE_MATS[1]);
    tipGlow.position.y = 10.6;
    tipGlow.scale.set(0.65, 0.9, 0.65);
    g.add(tipGlow);
    g.userData.sharedMats = true;
    return g;
  }

  // ==========================================================================
  // 20. 第四域・無盡沙海【毒巨蠍】3D 巨型荒漠毒蠍模型（6 節毒尾可伸長至體長兩倍穿刺！）
  // ==========================================================================
  function createGiantScorpionMesh() {
    const root = new THREE.Group();
    const carapaceMat = new THREE.MeshStandardMaterial({ color: 0x261830, emissive: 0x160721, emissiveIntensity: 0.42, roughness: 0.34, metalness: 0.45 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x3f244f, emissive: 0x240b36, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.55 });
    const venomGlowMat = new THREE.MeshBasicMaterial({ color: 0xc84bff, transparent: true, opacity: 0.92 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff4dff });

    const bodyGrp = new THREE.Group();
    bodyGrp.position.y = 0.82;
    root.add(bodyGrp);

    const thorax = new THREE.Mesh(new THREE.SphereGeometry(1.12, 12, 10), carapaceMat);
    thorax.scale.set(1.02, 0.56, 1.55);
    bodyGrp.add(thorax);
    for (let i = 0; i < 3; i++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.65 - i * 0.16, 0.24, 0.72), armorMat);
      plate.position.set(0, 0.48 - i * 0.04, 0.55 - i * 0.68);
      const vein = new THREE.Mesh(new THREE.BoxGeometry(1.1 - i * 0.12, 0.08, 0.16), venomGlowMat);
      vein.position.set(0, 0.61 - i * 0.04, 0.55 - i * 0.68);
      bodyGrp.add(plate, vein);
    }
    [-0.36, 0.36, -0.18, 0.18].forEach((ex, idx) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(idx < 2 ? 0.11 : 0.075, 8, 6), eyeMat);
      eye.position.set(ex, 0.16, 1.56 + (idx >= 2 ? 0.1 : 0));
      bodyGrp.add(eye);
    });

    const pincers = [];
    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.95, 0.06, 1.15);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.25, 7), armorMat);
      upper.rotation.x = Math.PI * 0.42;
      upper.rotation.z = side * -0.45;
      upper.position.set(side * 0.42, 0.04, 0.52);
      const clawGrp = new THREE.Group();
      clawGrp.position.set(side * 0.85, 0.08, 1.12);
      const clawOuter = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.18, 6), carapaceMat);
      clawOuter.rotation.x = Math.PI * 0.5;
      clawOuter.position.set(side * 0.1, 0, 0.45);
      const clawInner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.88, 6), venomGlowMat);
      clawInner.rotation.x = Math.PI * 0.5;
      clawInner.rotation.y = side * -0.25;
      clawInner.position.set(side * -0.14, 0, 0.36);
      clawGrp.add(clawOuter, clawInner);
      arm.add(upper, clawGrp);
      bodyGrp.add(arm);
      pincers.push(arm);
    });

    const legs = [];
    [-1, 1].forEach((side) => {
      for (let l = 0; l < 4; l++) {
        const leg = new THREE.Group();
        leg.position.set(side * 0.88, -0.1, 0.65 - l * 0.54);
        const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 6), armorMat);
        seg1.rotation.z = side * -1.05;
        seg1.position.set(side * 0.45, 0.18, 0);
        const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 6), carapaceMat);
        seg2.rotation.z = side * 0.35;
        seg2.position.set(side * 1.02, -0.28, 0);
        leg.add(seg1, seg2);
        bodyGrp.add(leg);
        legs.push({ grp: leg, side, idx: l });
      }
    });

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.28, -1.35);
    bodyGrp.add(tailPivot);
    const tailSegs = [];
    let parentSeg = tailPivot;
    for (let s = 0; s < 6; s++) {
      const segGrp = new THREE.Group();
      if (s > 0) segGrp.position.set(0, 0, -0.68);
      const r = 0.34 - s * 0.036;
      const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, 0.74, 8), s % 2 === 0 ? armorMat : carapaceMat);
      segMesh.rotation.x = Math.PI * 0.5;
      segMesh.position.z = -0.34;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.04, 6, 12), venomGlowMat);
      ring.position.z = -0.34;
      segGrp.add(segMesh, ring);
      parentSeg.add(segGrp);
      tailSegs.push(segGrp);
      parentSeg = segGrp;
    }
    const venomBulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), venomGlowMat);
    venomBulb.position.set(0, 0, -0.78);
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 7), new THREE.MeshBasicMaterial({ color: 0xf5b8ff }));
    stinger.rotation.x = -Math.PI * 0.5;
    stinger.position.set(0, 0, -1.36);
    const stabBeamMat = new THREE.MeshBasicMaterial({ color: 0xc84bff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const stabBeam = new THREE.Mesh(new THREE.ConeGeometry(0.36, 4.2, 8, 1, true), stabBeamMat);
    stabBeam.rotation.x = -Math.PI * 0.5;
    stabBeam.position.set(0, 0, -2.9);
    parentSeg.add(venomBulb, stinger, stabBeam);

    return {
      root,
      bodyGrp,
      pincers,
      legs,
      tailPivot,
      tailSegs,
      stabBeamMat,
      flashMaterials: [carapaceMat, armorMat]
    };
  }

  function animateGiantScorpion(md, stateObj, dt, elapsed) {
    if (!md) return;
    const moving = Boolean(stateObj && stateObj.moving);
    const strike = Math.max(0, Math.min(1, (stateObj && stateObj.tailExtend) || 0));
    const freq = moving ? 13.0 : 3.2;

    md.bodyGrp.position.y = 0.82 + Math.sin(elapsed * 5.0) * 0.05 + strike * 0.25;
    md.legs.forEach((l) => {
      const ph = elapsed * freq + l.idx * 1.4 + (l.side > 0 ? Math.PI : 0);
      l.grp.rotation.y = moving ? Math.sin(ph) * 0.28 : Math.sin(ph) * 0.05;
      l.grp.rotation.z = moving ? Math.cos(ph) * 0.12 * l.side : 0;
    });
    md.pincers.forEach((p, idx) => {
      const side = idx === 0 ? -1 : 1;
      p.rotation.y = side * (0.14 + Math.sin(elapsed * 4.5 + idx) * 0.14 - strike * 0.22);
    });

    md.tailPivot.rotation.x = (1 - strike) * (-0.85) + strike * (-2.95);
    md.tailPivot.position.y = 0.28 + strike * 0.85;
    md.tailPivot.position.z = -1.35 + strike * 1.85;
    for (let i = 0; i < md.tailSegs.length; i++) {
      const seg = md.tailSegs[i];
      const baseCurl = i === 0 ? -0.42 : (i < 4 ? -0.46 : -0.32);
      seg.rotation.x = baseCurl * (1 - strike * 0.94);
      seg.scale.set(1.0, 1.0, 1.0 + strike * 0.88);
    }
    if (md.stabBeamMat) {
      md.stabBeamMat.opacity = strike > 0.35 ? Math.min(0.85, (strike - 0.35) * 1.45) : 0;
    }
  }

  // ==========================================================================
  // 21. 無主之城【荒漠罪修路人】＋西漠沙術【沙龍捲】與【沙洞】3D 特效模型
  // ==========================================================================
  const _outlawRobes = [0x6e2822, 0x7a5126, 0x2a4d54, 0x3f332c, 0x5c2c42];
  function createDesertOutlawNpcMesh(seed = 0) {
    const root = new THREE.Group();
    const robeMat = new THREE.MeshLambertMaterial({ color: _outlawRobes[seed % _outlawRobes.length] });
    const scarfMat = new THREE.MeshLambertMaterial({ color: seed % 2 === 0 ? 0xd8b272 : 0xa33228 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xc9966e });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x261d18 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 1.15, 7), robeMat);
    body.position.y = 1.05;
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.85, 7, 1, true), scarfMat);
    cloak.position.y = 1.28;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 7), skinMat);
    head.position.y = 1.82;
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.09, 6, 10), scarfMat);
    turban.rotation.x = Math.PI * 0.5;
    turban.position.y = 1.96;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.62, 6), darkMat);
    legL.position.set(-0.14, 0.31, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.62, 6), darkMat);
    legR.position.set(0.14, 0.31, 0);
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.56, 6), robeMat);
    armL.position.set(-0.36, 1.24, 0);
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.56, 6), robeMat);
    armR.position.set(0.36, 1.24, 0);

    root.add(body, cloak, head, turban, legL, legR, armL, armR);
    return { root, legL, legR, armL, armR, body };
  }

  function animateDesertOutlawNpc(md, moving, dt, elapsed, phase = 0) {
    if (!md) return;
    const s = moving ? Math.sin(elapsed * 6.5 + phase) : 0;
    md.legL.rotation.x = s * 0.52;
    md.legR.rotation.x = -s * 0.52;
    md.armL.rotation.x = -s * 0.42;
    md.armR.rotation.x = s * 0.42;
    md.body.position.y = 1.05 + (moving ? Math.abs(s) * 0.05 : Math.sin(elapsed * 2 + phase) * 0.02);
  }

  function createSandTornadoMesh(radius = 8.5, height = 28) {
    const grp = new THREE.Group();
    const layers = [];
    const rings = [];
    const outerMat = new THREE.MeshBasicMaterial({ color: 0xe6b45c, transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xc98a38, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe299, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });

    for (let i = 0; i < 4; i++) {
      const t0 = i / 4, t1 = (i + 1) / 4;
      const rBot = radius * (0.28 + t0 * 0.78);
      const rTop = radius * (0.28 + t1 * 0.92);
      const segH = height / 4;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 1.0, 14, 1, true), i % 2 === 0 ? outerMat : innerMat);
      cone.position.y = (i + 0.5) * segH;
      grp.add(cone);
      layers.push(cone);
    }
    for (let i = 0; i < 5; i++) {
      const f = (i + 0.5) / 5;
      const rr = radius * (0.34 + f * 0.85);
      const tor = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.28 + f * 0.2, 6, 20), ringMat);
      tor.rotation.x = Math.PI * 0.5 + (i % 2 === 0 ? 0.14 : -0.14);
      tor.position.y = f * height;
      grp.add(tor);
      rings.push(tor);
    }
    // 捲起飛舞的沙礫碎塊
    const shardGrp = new THREE.Group();
    const sGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const sMat = new THREE.MeshLambertMaterial({ color: 0xc29252 });
    for (let k = 0; k < 14; k++) {
      const f = k / 14;
      const a = k * 1.4;
      const rr = radius * (0.35 + f * 0.8);
      const sh = new THREE.Mesh(sGeo, sMat);
      sh.position.set(Math.cos(a) * rr, 2.0 + f * (height - 3.0), Math.sin(a) * rr);
      shardGrp.add(sh);
    }
    grp.add(shardGrp);
    grp.userData = { layers, rings, shardGrp, outerMat, innerMat, ringMat };
    return grp;
  }

  function createSandHoleMesh(radius = 2.6) {
    const grp = new THREE.Group();
    const pitMat = new THREE.MeshBasicMaterial({ color: 0x0b0704, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
    const pit = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.82, 24), pitMat);
    pit.rotation.x = -Math.PI / 2;
    pit.position.y = 0.08;
    const swirlMat = new THREE.MeshBasicMaterial({ color: 0xe6b45c, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const swirl = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius * 1.15, 24), swirlMat);
    swirl.rotation.x = -Math.PI / 2;
    swirl.position.y = 0.12;
    const rimMat = new THREE.MeshLambertMaterial({ color: 0xb88648 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.96, 0.36, 7, 22), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.14;
    grp.add(pit, swirl, rim);
    grp.userData = { swirl, pitMat, swirlMat };
    return grp;
  }

  // ============================================================================
  // 無主之城・沙幫混混（共用幾何／材質快取，30人同場滿幀流暢！）
  // ============================================================================
  let _sandGangShared = null;
  function _getSandGangShared() {
    if (_sandGangShared) return _sandGangShared;
    _sandGangShared = {
      bodyGeo: new THREE.CylinderGeometry(0.38, 0.5, 1.25, 8),
      headGeo: new THREE.SphereGeometry(0.31, 8, 7),
      turbanGeo: new THREE.TorusGeometry(0.28, 0.12, 6, 10),
      veilGeo: new THREE.BoxGeometry(0.46, 0.24, 0.26),
      eyeGeo: new THREE.SphereGeometry(0.045, 5, 5),
      armGeo: new THREE.CylinderGeometry(0.11, 0.09, 0.78, 6),
      legGeo: new THREE.CylinderGeometry(0.13, 0.11, 0.78, 6),
      bladeGeo: new THREE.BoxGeometry(0.08, 1.05, 0.22),
      sashGeo: new THREE.TorusGeometry(0.44, 0.08, 5, 10),
      robeMat: new THREE.MeshLambertMaterial({ color: 0x7c4a24 }),
      crimsonMat: new THREE.MeshLambertMaterial({ color: 0x9e251e }),
      darkMat: new THREE.MeshLambertMaterial({ color: 0x2a1b14 }),
      skinMat: new THREE.MeshLambertMaterial({ color: 0xc29368 }),
      bladeMat: new THREE.MeshLambertMaterial({ color: 0xd9c28c, emissive: 0x5c3a0e, emissiveIntensity: 0.35 }),
      eyeMat: new THREE.MeshBasicMaterial({ color: 0xffc84a })
    };
    return _sandGangShared;
  }

  function createSandGangThugMesh() {
    const sh = _getSandGangShared();
    const root = new THREE.Group();
    const bodyGrp = new THREE.Group();
    root.add(bodyGrp);

    const torso = new THREE.Mesh(sh.bodyGeo, sh.robeMat); torso.position.y = 1.22;
    const sash = new THREE.Mesh(sh.sashGeo, sh.crimsonMat); sash.rotation.x = Math.PI * 0.5; sash.position.y = 0.88;
    const head = new THREE.Mesh(sh.headGeo, sh.skinMat); head.position.y = 2.08;
    const turban = new THREE.Mesh(sh.turbanGeo, sh.crimsonMat); turban.rotation.x = Math.PI * 0.5; turban.position.y = 2.3;
    const veil = new THREE.Mesh(sh.veilGeo, sh.darkMat); veil.position.set(0, 1.98, 0.2);
    const eyeL = new THREE.Mesh(sh.eyeGeo, sh.eyeMat); eyeL.position.set(-0.11, 2.13, 0.27);
    const eyeR = new THREE.Mesh(sh.eyeGeo, sh.eyeMat); eyeR.position.set(0.11, 2.13, 0.27);

    const armL = new THREE.Group(); armL.position.set(-0.46, 1.66, 0);
    const armLM = new THREE.Mesh(sh.armGeo, sh.robeMat); armLM.position.y = -0.34; armL.add(armLM);
    const armR = new THREE.Group(); armR.position.set(0.46, 1.66, 0);
    const armRM = new THREE.Mesh(sh.armGeo, sh.robeMat); armRM.position.y = -0.34;
    const blade = new THREE.Mesh(sh.bladeGeo, sh.bladeMat);
    blade.position.set(0, -0.78, 0.34); blade.rotation.x = 0.72;
    armR.add(armRM, blade);

    const legL = new THREE.Group(); legL.position.set(-0.19, 0.76, 0);
    const legLM = new THREE.Mesh(sh.legGeo, sh.darkMat); legLM.position.y = -0.38; legL.add(legLM);
    const legR = new THREE.Group(); legR.position.set(0.19, 0.76, 0);
    const legRM = new THREE.Mesh(sh.legGeo, sh.darkMat); legRM.position.y = -0.38; legR.add(legRM);

    bodyGrp.add(torso, sash, head, turban, veil, eyeL, eyeR, armL, armR, legL, legR);
    return { root, bodyGrp, armL, armR, legL, legR, torso, flashMaterials: [] };
  }

  function animateSandGangThug(md, moving, attackAnim, elapsed, phase = 0) {
    if (!md) return;
    const spd = moving ? 10.5 : 2.2;
    const sw = Math.sin(elapsed * spd + phase);
    md.legL.rotation.x = moving ? sw * 0.65 : 0;
    md.legR.rotation.x = moving ? -sw * 0.65 : 0;
    md.armL.rotation.x = moving ? -sw * 0.55 : -0.15;
    if (attackAnim > 0) {
      md.armR.rotation.x = -2.1 + (1 - attackAnim / 0.35) * 2.4;
    } else {
      md.armR.rotation.x = moving ? sw * 0.55 - 0.35 : -0.25;
    }
    md.bodyGrp.position.y = moving ? Math.abs(sw) * 0.09 : Math.sin(elapsed * 2.6 + phase) * 0.03;
  }

  // ============================================================================
  // 無主之城鬥獸場冠軍・狂戰魔猿（高大威猛半妖魔猿＋角鬥重甲鐵鍊＋陀螺狂風氣流！）
  // ============================================================================
  function createBerserkApeMesh() {
    const root = new THREE.Group();
    const spinPivot = new THREE.Group();
    root.add(spinPivot);

    const furMat = new THREE.MeshStandardMaterial({ color: 0x2d1c16, roughness: 0.85, metalness: 0.12 });
    const darkFurMat = new THREE.MeshStandardMaterial({ color: 0x1a0e0b, roughness: 0.9 });
    const chestSkinMat = new THREE.MeshStandardMaterial({ color: 0x5c3626, roughness: 0.72 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x7c5426, roughness: 0.38, metalness: 0.78 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3c44, roughness: 0.35, metalness: 0.85 });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb81f18, emissive: 0x4f0a06, emissiveIntensity: 0.45, roughness: 0.5 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a1f });
    const fangMat = new THREE.MeshBasicMaterial({ color: 0xfff5e0 });

    const bodyGrp = new THREE.Group();
    spinPivot.add(bodyGrp);

    // 壯碩巨猿倒三角軀幹與胸肌、背鬃毛
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.02, 2.35, 10), furMat);
    torso.position.set(0, 2.85, 0.08);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(1.36, 12, 10), chestSkinMat);
    chest.scale.set(1.06, 0.92, 0.82); chest.position.set(0, 3.15, 0.45);
    const hump = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), darkFurMat);
    hump.scale.set(1.15, 0.85, 0.9); hump.position.set(0, 3.85, -0.35);

    // 角鬥士冠軍青銅戰帶與血紅腰布
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.16, 0.52, 10), armorMat);
    belt.position.set(0, 1.85, 0.04);
    const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crimsonMat);
    beltBuckle.position.set(0, 1.85, 1.18);
    const loincloth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.16), crimsonMat);
    loincloth.position.set(0, 1.25, 0.96);

    // 雙肩尖刺角鬥肩甲
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.78, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), armorMat);
      pauldron.position.set(side * 1.62, 3.92, 0.05);
      pauldron.rotation.z = -side * 0.35;
      bodyGrp.add(pauldron);
      for (let k = -1; k <= 1; k++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 6), ironMat);
        sp.position.set(side * (1.78 + Math.abs(k) * 0.08), 4.42, k * 0.36);
        sp.rotation.z = -side * 0.45;
        bodyGrp.add(sp);
      }
    });

    // 猙獰狂戰魔猿頭顱（赤眼、獠牙、怒吼血口、狂暴鬃冠）
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 4.48, 0.42);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 9), furMat);
    skull.scale.set(1.04, 1.0, 1.05);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.58, 0.72), chestSkinMat);
    snout.position.set(0, -0.22, 0.52);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.42), darkFurMat);
    brow.position.set(0, 0.24, 0.62);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), eyeMat); eyeL.position.set(-0.28, 0.12, 0.68);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), eyeMat); eyeR.position.set(0.28, 0.12, 0.68);
    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 5), fangMat); fangL.position.set(-0.24, -0.34, 0.84); fangL.rotation.x = Math.PI;
    const fangR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 5), fangMat); fangR.position.set(0.24, -0.34, 0.84); fangR.rotation.x = Math.PI;
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.11, 6, 12), armorMat);
    crownBand.rotation.x = Math.PI * 0.5; crownBand.position.y = 0.38;
    headGrp.add(skull, snout, brow, eyeL, eyeR, fangL, fangR, crownBand);
    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 5), darkFurMat);
      tuft.position.set(Math.cos(a) * 0.55, 0.58, Math.sin(a) * 0.48 - 0.15);
      tuft.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
      headGrp.add(tuft);
    }

    // 超粗巨猿長臂＋角鬥鐵拳套＋斷裂鎖鏈＋霸氣熾焰拳環
    const fistAuras = [];
    const fistAuraMat = new THREE.MeshBasicMaterial({ color: 0xff7b29, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
    function buildApeArm(side) {
      const ag = new THREE.Group();
      ag.position.set(side * 1.68, 3.72, 0.1);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.55, 8), furMat);
      upper.position.set(side * 0.18, -0.68, 0); upper.rotation.z = side * 0.16;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 1.55, 8), armorMat);
      forearm.position.set(side * 0.34, -1.92, 0.18); forearm.rotation.x = -0.18;
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), ironMat);
      fist.position.set(side * 0.36, -2.75, 0.34);
      const knuckleGlow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.25, 0.35), crimsonMat);
      knuckleGlow.position.set(side * 0.36, -2.75, 0.88);
      const fAura = new THREE.Mesh(new THREE.SphereGeometry(1.08, 10, 8), fistAuraMat);
      fAura.position.set(side * 0.36, -2.75, 0.36);
      fistAuras.push(fAura);
      // 斷裂角鬥鎖鏈
      for (let c = 0; c < 3; c++) {
        const lnk = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 5, 8), ironMat);
        lnk.position.set(side * (0.68 + c * 0.12), -2.2 - c * 0.24, -0.18);
        lnk.rotation.y = c * 1.1;
        ag.add(lnk);
      }
      ag.add(upper, forearm, fist, knuckleGlow, fAura);
      return ag;
    }
    const armL = buildApeArm(-1);
    const armR = buildApeArm(1);

    // 粗壯魔猿雙腿與鐵護脛
    function buildApeLeg(side) {
      const lg = new THREE.Group();
      lg.position.set(side * 0.72, 1.72, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 1.05, 8), furMat); thigh.position.y = -0.45;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.92, 8), armorMat); shin.position.y = -1.25;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 1.15), darkFurMat); foot.position.set(0, -1.62, 0.22);
      lg.add(thigh, shin, foot);
      return lg;
    }
    const legL = buildApeLeg(-1);
    const legR = buildApeLeg(1);

    bodyGrp.add(torso, chest, hump, belt, beltBuckle, loincloth, headGrp, armL, armR, legL, legR);

    // 【瘋狂螺旋】精細升級版：紋理颶風錐體＋多層氣流環＋12 道彎月氣刃＋地面漩渦光盤！
    const apeTex = _getApeVfxTextures();
    const spinAuraGrp = new THREE.Group();
    spinAuraGrp.visible = false;
    const spinConeMat = new THREE.MeshBasicMaterial({ map: apeTex.windStreakTex, color: 0xffd166, transparent: true, opacity: 0.76, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const spinInnerMat = new THREE.MeshBasicMaterial({ map: apeTex.windStreakTex, color: 0xfff3c4, transparent: true, opacity: 0.64, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const spinMat = new THREE.MeshBasicMaterial({ color: 0xffb840, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const windMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    const spinOuterCone = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 3.0, 6.8, 24, 1, true), spinConeMat);
    spinOuterCone.position.y = 3.6;
    const spinInnerCone = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 2.2, 5.8, 20, 1, true), spinInnerMat);
    spinInnerCone.position.y = 3.2;
    const spinFloorSwirl = new THREE.Mesh(new THREE.CircleGeometry(8.2, 28), new THREE.MeshBasicMaterial({ map: apeTex.swirlFloorTex, color: 0xffc857, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    spinFloorSwirl.rotation.x = -Math.PI * 0.5; spinFloorSwirl.position.y = 0.16;
    spinAuraGrp.add(spinOuterCone, spinInnerCone, spinFloorSwirl);

    const spinRings = [];
    for (let i = 0; i < 5; i++) {
      const r = 3.2 + i * 1.3;
      const tor = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18 + i * 0.04, 6, 30), i % 2 === 0 ? spinMat : windMat);
      tor.rotation.x = Math.PI * 0.5 + (i % 2 === 0 ? 0.18 : -0.18);
      tor.position.y = 0.9 + i * 1.15;
      spinAuraGrp.add(tor);
      spinRings.push(tor);
    }
    const windBlades = [];
    const crescentGeo = new THREE.RingGeometry(1.1, 2.2, 12, 1, -0.7, 1.4);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const rr = 4.2 + (k % 3) * 1.65;
      const wb = new THREE.Mesh(crescentGeo, k % 2 === 0 ? spinMat : windMat);
      wb.position.set(Math.cos(a) * rr, 0.9 + (k % 4) * 1.3, Math.sin(a) * rr);
      wb.rotation.x = Math.PI * 0.5 + (k % 2 === 0 ? 0.22 : -0.22);
      wb.rotation.z = -a;
      spinAuraGrp.add(wb);
      windBlades.push(wb);
    }
    root.add(spinAuraGrp);

    // 躍空流星俯衝尾焰錐（大跳砸下＆裂空抓下空中專屬！）
    const diveConeMat = new THREE.MeshBasicMaterial({ map: apeTex.windStreakTex, color: 0xff7b29, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const diveCone = new THREE.Mesh(new THREE.ConeGeometry(3.8, 8.5, 16, 1, true), diveConeMat);
    diveCone.position.set(0, 5.2, 0);
    diveCone.visible = false;
    root.add(diveCone);

    return { root, spinPivot, bodyGrp, headGrp, armL, armR, legL, legR, spinAuraGrp, spinOuterCone, spinInnerCone, spinFloorSwirl, spinRings, windBlades, crimsonMat, fistAuraMat, fistAuras, diveCone, diveConeMat };
  }

  let _apeVfxTexCache = null;
  function _getApeVfxTextures() {
    if (_apeVfxTexCache) return _apeVfxTexCache;
    // 1. 狂風氣流條紋貼圖（用於瘋狂螺旋＆金剛大震盪衝擊壁）
    const wc = document.createElement('canvas'); wc.width = wc.height = 256;
    const wg = wc.getContext('2d');
    wg.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 28; i++) {
      const y = (i / 28) * 256;
      const grad = wg.createLinearGradient(0, y, 256, y);
      grad.addColorStop(0, 'rgba(255,240,180,0)');
      grad.addColorStop(0.28, i % 2 === 0 ? 'rgba(255,220,120,0.88)' : 'rgba(255,255,235,0.92)');
      grad.addColorStop(0.68, 'rgba(255,140,48,0.65)');
      grad.addColorStop(1, 'rgba(255,120,30,0)');
      wg.fillStyle = grad;
      wg.fillRect((i * 37) % 90, y, 120 + (i % 5) * 26, 2.5 + (i % 4) * 2.2);
    }
    const windStreakTex = new THREE.CanvasTexture(wc);
    windStreakTex.wrapS = windStreakTex.wrapT = THREE.RepeatWrapping;
    windStreakTex.repeat.set(3, 1);

    // 2. 大漠沙塵暴斜向砂幕貼圖（用於沙塵暴三層漏斗壁）
    const sc = document.createElement('canvas'); sc.width = sc.height = 256;
    const sg = sc.getContext('2d');
    sg.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 42; i++) {
      const y = (i / 42) * 256;
      sg.strokeStyle = i % 3 === 0 ? 'rgba(255,224,148,0.72)' : (i % 2 === 0 ? 'rgba(218,154,70,0.68)' : 'rgba(156,92,34,0.58)');
      sg.lineWidth = 4 + (i % 4) * 3;
      sg.beginPath();
      sg.moveTo(-20, y);
      sg.bezierCurveTo(80, y - 16, 175, y + 18, 276, y - 10);
      sg.stroke();
    }
    for (let k = 0; k < 220; k++) {
      sg.fillStyle = k % 2 === 0 ? 'rgba(255,236,182,0.52)' : 'rgba(130,72,22,0.48)';
      sg.fillRect((k * 61) % 256, (k * 97) % 256, 3 + (k % 4), 2);
    }
    const sandstormTex = new THREE.CanvasTexture(sc);
    sandstormTex.wrapS = sandstormTex.wrapT = THREE.RepeatWrapping;
    sandstormTex.repeat.set(3, 2);

    // 3. 震裂地坑裂縫貼圖（用於大跳砸下＆裂空抓下重摔爆坑！）
    const cc = document.createElement('canvas'); cc.width = cc.height = 512;
    const cg = cc.getContext('2d');
    cg.clearRect(0, 0, 512, 512);
    cg.translate(256, 256);
    const rad = cg.createRadialGradient(0, 0, 8, 0, 0, 246);
    rad.addColorStop(0, 'rgba(255,150,48,0.88)');
    rad.addColorStop(0.28, 'rgba(138,48,18,0.78)');
    rad.addColorStop(0.68, 'rgba(42,20,10,0.55)');
    rad.addColorStop(1, 'rgba(20,10,5,0)');
    cg.fillStyle = rad;
    cg.beginPath(); cg.arc(0, 0, 248, 0, Math.PI * 2); cg.fill();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.08;
      cg.strokeStyle = 'rgba(16,8,4,0.94)';
      cg.lineWidth = i % 2 === 0 ? 7 : 4.5;
      cg.beginPath();
      cg.moveTo(0, 0);
      const r1 = 80 + (i % 4) * 18;
      const r2 = 165 + (i % 3) * 20;
      const r3 = 236;
      cg.lineTo(Math.cos(a + 0.08) * r1, Math.sin(a + 0.08) * r1);
      cg.lineTo(Math.cos(a - 0.07) * r2, Math.sin(a - 0.07) * r2);
      cg.lineTo(Math.cos(a + 0.04) * r3, Math.sin(a + 0.04) * r3);
      cg.stroke();
      cg.strokeStyle = 'rgba(255,176,68,0.82)';
      cg.lineWidth = 2.2;
      cg.stroke();
    }
    const craterCrackTex = new THREE.CanvasTexture(cc);

    // 4. 地面旋風流沙漩渦貼圖
    const fc = document.createElement('canvas'); fc.width = fc.height = 256;
    const fg = fc.getContext('2d');
    fg.clearRect(0, 0, 256, 256);
    fg.translate(128, 128);
    for (let arm = 0; arm < 6; arm++) {
      const baseA = (arm / 6) * Math.PI * 2;
      fg.strokeStyle = arm % 2 === 0 ? 'rgba(255,216,120,0.75)' : 'rgba(220,148,58,0.62)';
      fg.lineWidth = 8;
      fg.beginPath();
      for (let t = 0; t <= 24; t++) {
        const f = t / 24;
        const a = baseA + f * 2.8;
        const rr = 14 + f * 106;
        if (t === 0) fg.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else fg.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      fg.stroke();
    }
    const swirlFloorTex = new THREE.CanvasTexture(fc);

    _apeVfxTexCache = { windStreakTex, sandstormTex, craterCrackTex, swirlFloorTex };
    return _apeVfxTexCache;
  }

  function animateBerserkApe(md, animState, elapsed, dt = 0.016) {
    if (!md) return;
    const isSpin = animState === 'crazy_spin';
    const isPowerSkill = animState === 'leap_windup' || animState === 'leap_air' || animState === 'leap_slam' || animState === 'vajra_quake' || animState === 'anti_air_grab' || isSpin;
    if (md.fistAuraMat) {
      const targetOp = isPowerSkill ? (0.58 + Math.sin(elapsed * 20) * 0.2) : (animState === 'sandstorm' ? 0.35 : 0.0);
      md.fistAuraMat.opacity += (targetOp - md.fistAuraMat.opacity) * Math.min(1, dt * 10);
    }
    if (md.diveCone && md.diveConeMat) {
      const showDive = animState === 'leap_air' || animState === 'anti_air_grab';
      md.diveCone.visible = showDive;
      if (showDive) {
        md.diveConeMat.opacity = 0.55 + Math.sin(elapsed * 26) * 0.16;
        md.diveCone.rotation.y += dt * 14.0;
      }
    }
    if (md.spinAuraGrp) {
      md.spinAuraGrp.visible = isSpin;
      if (isSpin) {
        md.spinAuraGrp.rotation.y += dt * 18.0;
        if (md.spinOuterCone) md.spinOuterCone.rotation.y -= dt * 9.0;
        if (md.spinInnerCone) md.spinInnerCone.rotation.y += dt * 14.0;
        if (md.spinFloorSwirl) md.spinFloorSwirl.rotation.z -= dt * 12.0;
        for (let i = 0; i < md.spinRings.length; i++) {
          md.spinRings[i].rotation.z += dt * (11 + i * 3.5);
        }
      }
    }
    if (isSpin) {
      md.spinPivot.rotation.y += dt * 28.0;
      md.spinPivot.rotation.z = Math.sin(elapsed * 14) * 0.14;
      md.bodyGrp.rotation.x = 0.08;
      md.armL.rotation.set(0, 0, -1.48);
      md.armR.rotation.set(0, 0, 1.48);
      md.bodyGrp.position.y = 0.42 + Math.sin(elapsed * 24) * 0.14;
      return;
    }
    md.spinPivot.rotation.y = 0;
    md.spinPivot.rotation.z = 0;
    md.bodyGrp.rotation.x = 0;
    if (animState === 'leap_windup') {
      md.bodyGrp.position.y = -0.72;
      md.bodyGrp.rotation.x = 0.36;
      md.armL.rotation.set(-0.95, 0, -0.45);
      md.armR.rotation.set(-0.95, 0, 0.45);
      md.legL.rotation.x = -0.58; md.legR.rotation.x = -0.58;
    } else if (animState === 'leap_air') {
      md.bodyGrp.position.y = 0.45;
      md.bodyGrp.rotation.x = 0.28;
      md.armL.rotation.set(-2.75, 0, -0.18);
      md.armR.rotation.set(-2.75, 0, 0.18);
      md.legL.rotation.x = 0.48; md.legR.rotation.x = -0.32;
    } else if (animState === 'leap_slam') {
      md.bodyGrp.position.y = -0.56;
      md.bodyGrp.rotation.x = 0.44;
      md.armL.rotation.set(0.92, 0, -0.22);
      md.armR.rotation.set(0.92, 0, 0.22);
    } else if (animState === 'vajra_quake') {
      const p = Math.sin(elapsed * 26);
      md.bodyGrp.position.y = -0.38 + Math.abs(p) * 0.34;
      md.bodyGrp.rotation.x = 0.26 + Math.abs(p) * 0.16;
      md.armL.rotation.set(-1.45 + p * 1.65, 0, -0.22);
      md.armR.rotation.set(-1.45 - p * 1.65, 0, 0.22);
    } else if (animState === 'sandstorm') {
      const roar = Math.sin(elapsed * 16);
      md.bodyGrp.position.y = 0.18 + Math.abs(roar) * 0.14;
      md.bodyGrp.rotation.x = -0.16;
      md.armL.rotation.set(-2.35 + roar * 0.18, 0, -0.95);
      md.armR.rotation.set(-2.35 - roar * 0.18, 0, 0.95);
    } else if (animState === 'anti_air_grab') {
      md.bodyGrp.position.y = 0.3;
      md.bodyGrp.rotation.x = 0.15;
      md.armL.rotation.set(-2.55, 0, 0.42);
      md.armR.rotation.set(-2.55, 0, -0.42);
    } else if (animState === 'chase') {
      const sw = Math.sin(elapsed * 9.5);
      md.bodyGrp.position.y = Math.abs(sw) * 0.26;
      md.bodyGrp.rotation.x = 0.12;
      md.legL.rotation.x = sw * 0.65; md.legR.rotation.x = -sw * 0.65;
      md.armL.rotation.set(-sw * 0.78, 0, -0.18);
      md.armR.rotation.set(sw * 0.78, 0, 0.18);
    } else {
      const br = Math.sin(elapsed * 2.8);
      md.bodyGrp.position.y = br * 0.12;
      md.legL.rotation.x = 0; md.legR.rotation.x = 0;
      md.armL.rotation.set(-0.2 + br * 0.1, 0, -0.14);
      md.armR.rotation.set(-0.2 - br * 0.1, 0, 0.14);
    }
  }

  // 【大跳砸下】精細多環目標預警陣（外警戒環＋內縮充能盤＋4 旋轉尖標！）
  function createApeLeapWarnMesh(radius = 14.5) {
    const grp = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({ color: 0xff3d1f, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const fillMat = new THREE.MeshBasicMaterial({ color: 0xff6b2b, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const chevMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(radius - 1.1, radius, 40), outerMat);
    outerRing.rotation.x = -Math.PI * 0.5; outerRing.position.y = 0.22;
    const fillDisc = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), fillMat);
    fillDisc.rotation.x = -Math.PI * 0.5; fillDisc.position.y = 0.18;
    fillDisc.scale.set(0.08, 0.08, 1);
    const chevGrp = new THREE.Group();
    const chevGeo = new THREE.ConeGeometry(1.4, 3.2, 3);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const ch = new THREE.Mesh(chevGeo, chevMat);
      ch.position.set(Math.cos(a) * (radius + 0.6), 0.35, Math.sin(a) * (radius + 0.6));
      ch.rotation.set(Math.PI * 0.5, 0, a + Math.PI * 0.5);
      chevGrp.add(ch);
    }
    grp.add(outerRing, fillDisc, chevGrp);
    grp.userData = { fillDisc, chevGrp, outerMat, fillMat };
    return grp;
  }

  // 【大跳砸下／裂空抓下】3D 震裂地坑＋半球衝擊波罩＋爆裂光環！
  function createApeCraterImpactMesh(radius = 14.5) {
    const tex = _getApeVfxTextures();
    const grp = new THREE.Group();
    const crackMat = new THREE.MeshBasicMaterial({ map: tex.craterCrackTex, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const crackDisc = new THREE.Mesh(new THREE.CircleGeometry(radius * 1.08, 32), crackMat);
    crackDisc.rotation.x = -Math.PI * 0.5; crackDisc.position.y = 0.16;
    const domeMat = new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMat);
    dome.position.y = 0.1;
    const waveMat = new THREE.MeshBasicMaterial({ color: 0xffe494, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const waveRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.22, 8, 36), waveMat);
    waveRing.rotation.x = Math.PI * 0.5; waveRing.position.y = 0.55;
    grp.add(crackDisc, dome, waveRing);
    grp.userData = { crackMat, dome, domeMat, waveRing, waveMat, maxR: radius };
    return grp;
  }

  // 【瘋狂螺旋】3D 彎月飛馳氣流刃（取代普通方形片，弧形斬風光影！）
  function createApeSpinCrescentMesh() {
    const grp = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({ color: 0xffa834, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const arcOuter = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.7, 12, 1, -0.78, 1.56), outerMat);
    arcOuter.rotation.x = Math.PI * 0.5;
    const arcCore = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.55, 12, 1, -0.66, 1.32), coreMat);
    arcCore.rotation.x = Math.PI * 0.5; arcCore.position.y = 0.05;
    grp.add(arcOuter, arcCore);
    grp.userData = { outerMat, coreMat };
    return grp;
  }

  // 【金剛大震盪】超精細高壓氣流衝擊圈（斜傾氣浪紋理牆＋白金前緣＋烈焰尾環＋12 道破風尖刺！）
  function createVajraQuakeRingMesh() {
    const tex = _getApeVfxTextures();
    const grp = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({ color: 0xfff2c2, transparent: true, opacity: 0.96, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const trailMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.86, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const wallMat = new THREE.MeshBasicMaterial({ map: tex.windStreakTex, color: 0xff9a2e, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    const leadTor = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.14, 8, 44), outerMat);
    leadTor.rotation.x = Math.PI * 0.5; leadTor.position.y = 1.05;
    const trailTor = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.18, 8, 40), trailMat);
    trailTor.rotation.x = Math.PI * 0.5; trailTor.position.y = 0.52;
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.06, 44), innerMat);
    floorRing.rotation.x = -Math.PI * 0.5; floorRing.position.y = 0.2;
    // 外擴傾斜的動漫高壓氣流壁
    const airWall = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.94, 3.2, 40, 1, true), wallMat);
    airWall.position.y = 1.6;
    // 12 道沿衝擊圈疾馳的破風氣壓刃
    const spikeGeo = new THREE.ConeGeometry(0.14, 0.52, 4);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, outerMat);
      sp.position.set(Math.cos(a) * 1.02, 1.15, Math.sin(a) * 1.02);
      sp.rotation.set(Math.PI * 0.5, 0, -a + Math.PI * 0.5);
      grp.add(sp);
    }
    grp.add(leadTor, trailTor, floorRing, airWall);
    grp.userData = { outerMat, trailMat, innerMat, wallMat, airWall };
    return grp;
  }

  // 【沙塵暴】精細三層紋理旋轉漏斗＋32 顆飛舞砂石＋地面流沙漩渦！
  function createApeSandstormVfxMesh(radius = 26.0) {
    const tex = _getApeVfxTextures();
    const grp = new THREE.Group();
    const outerWallMat = new THREE.MeshBasicMaterial({ map: tex.sandstormTex, color: 0xd99b44, transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false });
    const midWallMat = new THREE.MeshBasicMaterial({ map: tex.sandstormTex, color: 0xffcc66, transparent: true, opacity: 0.52, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const innerEyeMat = new THREE.MeshBasicMaterial({ map: tex.windStreakTex, color: 0xffe8a3, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.08, radius * 0.96, 19, 28, 1, true), outerWallMat);
    wall.position.y = 9.5;
    const midWall = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius * 0.72, 16, 24, 1, true), midWallMat);
    midWall.position.y = 8.0;
    const innerWall = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.44, radius * 0.34, 15, 20, 1, true), innerEyeMat);
    innerWall.position.y = 7.5;
    const floorSwirl = new THREE.Mesh(new THREE.CircleGeometry(radius * 1.0, 32), new THREE.MeshBasicMaterial({ map: tex.swirlFloorTex, color: 0xe6a84c, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false }));
    floorSwirl.rotation.x = -Math.PI * 0.5; floorSwirl.position.y = 0.16;
    const floorEdge = new THREE.Mesh(new THREE.RingGeometry(radius * 0.94, radius * 1.03, 36), edgeMat);
    floorEdge.rotation.x = -Math.PI * 0.5; floorEdge.position.y = 0.22;

    // 32 顆在沙塵暴中螺旋飛騰的立體砂石碎塊
    const debrisGrp = new THREE.Group();
    const rockGeo = new THREE.DodecahedronGeometry(0.75, 0);
    const rockMat = new THREE.MeshLambertMaterial({ color: 0xb0783c });
    for (let k = 0; k < 32; k++) {
      const f = k / 32;
      const a = k * 1.35;
      const rr = radius * (0.28 + (k % 5) * 0.17);
      const rk = new THREE.Mesh(rockGeo, rockMat);
      rk.position.set(Math.cos(a) * rr, 1.2 + f * 15.5, Math.sin(a) * rr);
      rk.scale.setScalar(0.55 + (k % 4) * 0.28);
      debrisGrp.add(rk);
    }

    grp.add(wall, midWall, innerWall, floorSwirl, floorEdge, debrisGrp);
    grp.userData = { wall, midWall, innerWall, floorSwirl, debrisGrp, outerWallMat, midWallMat, innerEyeMat, edgeMat };
    return grp;
  }

  // 【裂空抓下】空中獸爪擒拿爆發＋鎖定赤金光環！
  function createApeGrabClawVfx() {
    const grp = new THREE.Group();
    const clawMat = new THREE.MeshBasicMaterial({ color: 0xff4726, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe082, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = -2; i <= 2; i++) {
      const slash = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.35, 12, 1, -0.9, 1.8), clawMat);
      slash.position.set(i * 0.48, 0, 0);
      slash.rotation.set(0.3, Math.PI * 0.5, i * 0.14);
      grp.add(slash);
    }
    const boomRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.22, 8, 24), coreMat);
    boomRing.rotation.x = Math.PI * 0.5;
    grp.add(boomRing);
    grp.userData = { clawMat, coreMat, boomRing };
    return grp;
  }

  // ============================================================================
  // 流沙地帶小 Boss：沙盜之王・赤蠍（全面精細升級版！4.6m 赤蠍霸王＋7節發光毒尾＋雙層萬沙光輪＋腳下流沙靈渦！）
  // ============================================================================
  function createRedScorpionBossMesh() {
    const tex = _getApeVfxTextures();
    const root = new THREE.Group();
    const bodyGrp = new THREE.Group();
    root.add(bodyGrp);

    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x991612, emissive: 0x450906, emissiveIntensity: 0.42, roughness: 0.68, side: THREE.DoubleSide });
    const darkArmorMat = new THREE.MeshStandardMaterial({ color: 0x2a1812, roughness: 0.36, metalness: 0.82 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x8f5624, roughness: 0.34, metalness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6a838, emissive: 0x6b3f08, emissiveIntensity: 0.42, roughness: 0.26, metalness: 0.88 });
    const sandGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const crimsonGlowMat = new THREE.MeshBasicMaterial({ color: 0xff421f, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb57e54, roughness: 0.62 });

    // 腳下持續旋轉的靈沙操控法陣（展現赤蠍早將靈力灌入整片沙漠之沙！）
    const footVortex = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 28),
      new THREE.MeshBasicMaterial({ map: tex.swirlFloorTex, color: 0xffa834, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    footVortex.rotation.x = -Math.PI * 0.5;
    footVortex.position.y = 0.12;
    root.add(footVortex);

    // 威武修長赤蠍戰甲軀幹＋黃金符紋胸鎧＋雙股飄揚赤血戰披風
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.72, 2.25, 10), darkArmorMat);
    torso.position.y = 2.65;
    const chestPlate = new THREE.Mesh(new THREE.OctahedronGeometry(1.02, 0), goldMat);
    chestPlate.scale.set(1.08, 0.92, 0.56); chestPlate.position.set(0, 3.02, 0.54);
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crimsonGlowMat);
    chestCore.position.set(0, 3.02, 0.98);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.92, 0.44, 10), bronzeMat);
    belt.position.y = 1.72;
    const loincloth = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.45), cloakMat);
    loincloth.position.set(0, 1.05, 0.78);

    const capeGrp = new THREE.Group();
    capeGrp.position.set(0, 3.55, -0.78);
    const capeMain = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 3.45), cloakMat);
    capeMain.position.set(0, -1.72, -0.25); capeMain.rotation.x = 0.18;
    const capeRibbonL = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 3.2), goldMat);
    capeRibbonL.position.set(-1.1, -1.65, -0.15); capeRibbonL.rotation.set(0.22, 0, -0.14);
    const capeRibbonR = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 3.2), goldMat);
    capeRibbonR.position.set(1.1, -1.65, -0.15); capeRibbonR.rotation.set(0.22, 0, 0.14);
    capeGrp.add(capeMain, capeRibbonL, capeRibbonR);

    // 雙肩巨型赤蠍螯甲與黃金銳刺
    [-1, 1].forEach((s) => {
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.55, 6), cloakMat);
      sh.position.set(s * 1.32, 3.68, 0); sh.rotation.z = -s * 0.78;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.1, 6, 12), goldMat);
      trim.position.set(s * 1.15, 3.55, 0); trim.rotation.y = Math.PI * 0.5;
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 5), goldMat);
      horn.position.set(s * 1.58, 4.18, 0.18); horn.rotation.z = -s * 0.35;
      bodyGrp.add(sh, trim, horn);
    });

    // 王者兜帽、黃金赤蠍王冠、黑面紗與熾烈雙瞳
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 4.22, 0.12);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), skinMat);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.15, 8), cloakMat);
    hood.position.set(0, 0.42, -0.08); hood.rotation.x = -0.26;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.15, 6, 16), goldMat);
    crown.rotation.x = Math.PI * 0.5; crown.position.y = 0.28;
    const crownCrest = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 4), crimsonGlowMat);
    crownCrest.position.set(0, 0.58, 0.45);
    const veil = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.38), darkArmorMat);
    veil.position.set(0, -0.15, 0.32);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 6, 6), crimsonGlowMat); eyeL.position.set(-0.19, 0.08, 0.46);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.095, 6, 6), crimsonGlowMat); eyeR.position.set(0.19, 0.08, 0.46);
    headGrp.add(head, hood, crown, crownCrest, veil, eyeL, eyeR);

    // 雙臂＋雙柄巨型赤金流沙弧形彎刀＋能量刃光
    function buildScorpionArm(side) {
      const ag = new THREE.Group();
      ag.position.set(side * 1.22, 3.48, 0.08);
      const u = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 1.2, 7), darkArmorMat); u.position.y = -0.52;
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 1.1, 7), bronzeMat); f.position.set(0, -1.42, 0.18);
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 5, 10), goldMat);
      guard.position.set(0, -1.92, 0.36);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.46), goldMat);
      blade.position.set(0, -2.55, 1.15); blade.rotation.x = 0.92;
      const bladeEdge = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.65, 12, 1, -0.65, 1.3), sandGlowMat);
      bladeEdge.position.set(0, -2.55, 1.15); bladeEdge.rotation.y = Math.PI * 0.5;
      ag.add(u, f, guard, blade, bladeEdge);
      return ag;
    }
    const armL = buildScorpionArm(-1);
    const armR = buildScorpionArm(1);

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 1.72, 7), darkArmorMat); legL.position.set(-0.44, 0.86, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 1.72, 7), darkArmorMat); legR.position.set(0.44, 0.86, 0);

    // 7 節凌空拱起的發光赤沙巨蠍戰尾＋巨型結晶毒鉤！
    const tailGrp = new THREE.Group();
    tailGrp.position.set(0, 2.55, -0.62);
    for (let t = 0; t < 7; t++) {
      const f = t / 6;
      const seg = new THREE.Mesh(new THREE.OctahedronGeometry(0.5 - f * 0.16, 0), t % 2 === 0 ? cloakMat : bronzeMat);
      const sy = f * 3.45;
      const sz = -0.5 - Math.sin(f * Math.PI) * 1.55 + f * 1.45;
      seg.position.set(0, sy, sz);
      const vein = new THREE.Mesh(new THREE.TorusGeometry(0.36 - f * 0.1, 0.05, 5, 10), sandGlowMat);
      vein.position.set(0, sy, sz); vein.rotation.x = Math.PI * 0.5;
      tailGrp.add(seg, vein);
    }
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.55, 6), crimsonGlowMat);
    stinger.position.set(0, 3.85, 1.05); stinger.rotation.x = Math.PI * 0.66;
    const stingerCore = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.35, 5), sandGlowMat);
    stingerCore.position.copy(stinger.position); stingerCore.rotation.copy(stinger.rotation);
    tailGrp.add(stinger, stingerCore);

    // 背後雙層反向旋轉【萬沙光輪】＋ 10 柄懸浮赤金沙刃！
    const sandHalo = new THREE.Group();
    sandHalo.position.set(0, 3.25, -0.78);
    const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.11, 6, 36), sandGlowMat);
    const haloInnerGrp = new THREE.Group();
    const haloInner = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.08, 6, 28), crimsonGlowMat);
    haloInnerGrp.add(haloInner);
    const miniBladeGeo = new THREE.ConeGeometry(0.2, 1.45, 4);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const mb = new THREE.Mesh(miniBladeGeo, k % 2 === 0 ? goldMat : crimsonGlowMat);
      mb.position.set(Math.cos(a) * 2.85, Math.sin(a) * 2.85, 0);
      mb.rotation.z = a - Math.PI * 0.5;
      sandHalo.add(mb);
    }
    sandHalo.add(haloOuter, haloInnerGrp);

    bodyGrp.add(torso, chestPlate, chestCore, belt, loincloth, capeGrp, headGrp, armL, armR, legL, legR, tailGrp, sandHalo);
    return { root, bodyGrp, armL, armR, legL, legR, tailGrp, sandHalo, haloInnerGrp, capeGrp, footVortex };
  }

  function animateRedScorpionBoss(md, animState, elapsed, dt = 0.016) {
    if (!md) return;
    const isCasting = animState === 'cast' || animState === 'sand_blades' || animState === 'sand_saber';
    if (md.sandHalo) md.sandHalo.rotation.z += dt * (isCasting ? 9.5 : 2.6);
    if (md.haloInnerGrp) md.haloInnerGrp.rotation.z -= dt * (isCasting ? 14.0 : 4.2);
    if (md.footVortex) md.footVortex.rotation.z -= dt * (isCasting ? 6.5 : 2.2);
    if (md.capeGrp) md.capeGrp.rotation.x = Math.sin(elapsed * 5.2) * 0.12 + (isCasting ? 0.18 : 0);
    if (md.tailGrp) md.tailGrp.rotation.x = Math.sin(elapsed * 4.6) * 0.16 + (animState === 'sand_saber' ? 0.58 : (isCasting ? 0.25 : 0));

    if (animState === 'sand_blades') {
      md.bodyGrp.position.y = 0.95 + Math.sin(elapsed * 14) * 0.18;
      md.bodyGrp.rotation.x = -0.1;
      md.armL.rotation.set(-2.45 + Math.sin(elapsed * 18) * 0.22, 0, -0.85);
      md.armR.rotation.set(-2.45 - Math.sin(elapsed * 18) * 0.22, 0, 0.85);
    } else if (animState === 'cast') {
      md.bodyGrp.position.y = 0.65 + Math.sin(elapsed * 10) * 0.14;
      md.bodyGrp.rotation.x = -0.06;
      md.armL.rotation.set(-2.15, 0, -0.65);
      md.armR.rotation.set(-2.15, 0, 0.65);
    } else if (animState === 'sand_saber') {
      md.bodyGrp.position.y = -0.18;
      md.bodyGrp.rotation.x = 0.32;
      md.armL.rotation.set(-1.0, 0, -0.35);
      md.armR.rotation.set(-2.2, 0, 0.12);
    } else if (animState === 'chase') {
      const sw = Math.sin(elapsed * 10.5);
      md.bodyGrp.position.y = Math.abs(sw) * 0.22;
      md.bodyGrp.rotation.x = 0.14;
      md.legL.rotation.x = sw * 0.58; md.legR.rotation.x = -sw * 0.58;
      md.armL.rotation.set(-0.4 + sw * 0.52, 0, -0.24);
      md.armR.rotation.set(-0.4 - sw * 0.52, 0, 0.24);
    } else {
      md.bodyGrp.position.y = 0.2 + Math.sin(elapsed * 3.0) * 0.15;
      md.bodyGrp.rotation.x = 0;
      md.legL.rotation.x = 0; md.legR.rotation.x = 0;
      md.armL.rotation.set(-0.35, 0, -0.22);
      md.armR.rotation.set(-0.35, 0, 0.22);
    }
  }

  // 【沙刃 / 普攻沙刃】劍氣風格・沙色弧月斬波（如劍氣般橫掃飛馳的寬刃流沙弧月＋柔沙流尾！）
  function createSandBladeProjMesh(isLarge = false) {
    const grp = new THREE.Group();
    const sc = isLarge ? 1.85 : 1.18;
    const arcSpan = Math.PI * 0.82;
    const plane = new THREE.Group();
    plane.rotation.x = Math.PI * 0.5;

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false });
    const midMat = new THREE.MeshBasicMaterial({ color: 0xefc878, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const sandAuraMat = new THREE.MeshBasicMaterial({ color: 0xc99242, transparent: true, opacity: 0.68, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const wakeMat = new THREE.MeshBasicMaterial({ color: 0xa6702a, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    // 主弧月沙色劍氣（與劍氣相同橫向弧月輪廓，前緣銳利亮白沙金、中層溫潤沙黃、後方拖曳沙塵尾羽）
    const outerArc = new THREE.Mesh(new THREE.TorusGeometry(1.18 * sc, 0.14 * sc, 6, 18, arcSpan), sandAuraMat);
    outerArc.rotation.z = Math.PI * 0.5 - arcSpan * 0.5;
    const midArc = new THREE.Mesh(new THREE.TorusGeometry(1.16 * sc, 0.08 * sc, 5, 16, arcSpan * 0.92), midMat);
    midArc.rotation.z = Math.PI * 0.5 - (arcSpan * 0.92) * 0.5;
    const coreArc = new THREE.Mesh(new THREE.TorusGeometry(1.22 * sc, 0.038 * sc, 4, 14, arcSpan * 0.8), coreMat);
    coreArc.rotation.z = Math.PI * 0.5 - (arcSpan * 0.8) * 0.5;

    // 扁平弧月劍氣刀面與後方拖尾流沙帶
    const fanBlade = new THREE.Mesh(new THREE.RingGeometry(0.62 * sc, 1.24 * sc, 18, 1, Math.PI * 0.5 - arcSpan * 0.5, arcSpan), midMat);
    const tailWake = new THREE.Mesh(new THREE.RingGeometry(0.18 * sc, 0.92 * sc, 16, 1, Math.PI * 0.5 - arcSpan * 0.42, arcSpan * 0.84), wakeMat);
    tailWake.position.y = -0.18 * sc;

    plane.add(outerArc, midArc, coreArc, fanBlade, tailWake);
    // 輕微斜斬傾角讓沙色劍氣飛馳起來更有揮斬動態感
    plane.rotation.z = isLarge ? 0.08 : (Math.random() - 0.5) * 0.42;
    grp.add(plane);
    grp.userData = { coreMat, midMat, glowMat: sandAuraMat, wakeMat };
    return grp;
  }

  // 【沙刺／沙刀】一條直線「一個一個尖刺」依序從地板猛然刺出！（多簇銳利砂岩尖刺＋破土沙環！）
  function createGroundSandSaberMesh(length = 24) {
    const grp = new THREE.Group();
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xd99b43, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreLineMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const spikeBodyMat = new THREE.MeshLambertMaterial({ color: 0xc9944c, emissive: 0x4d280a, emissiveIntensity: 0.42, transparent: true, opacity: 0.98 });
    const spikeTipMat = new THREE.MeshBasicMaterial({ color: 0xffe29c, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf2c26b, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    const track = new THREE.Mesh(new THREE.PlaneGeometry(2.8, length), lineMat);
    track.rotation.x = -Math.PI * 0.5; track.position.set(0, 0.14, length * 0.5);
    const trackCore = new THREE.Mesh(new THREE.PlaneGeometry(0.85, length), coreLineMat);
    trackCore.rotation.x = -Math.PI * 0.5; trackCore.position.set(0, 0.18, length * 0.5);
    grp.add(track, trackCore);

    // 沿直線每隔 ~2.6m 放置一組破土砂岩尖刺（由近至遠高度漸增，依次向上刺出！）
    const count = Math.max(5, Math.min(20, Math.round(length / 2.6)));
    const spikes = [];
    const mainConeGeo = new THREE.ConeGeometry(0.72, 1.0, 5);
    mainConeGeo.translate(0, 0.5, 0);
    const sideConeGeo = new THREE.ConeGeometry(0.42, 1.0, 5);
    sideConeGeo.translate(0, 0.5, 0);
    const tipGlowGeo = new THREE.ConeGeometry(0.28, 0.48, 5);
    tipGlowGeo.translate(0, 0.76, 0);
    const burstRingGeo = new THREE.RingGeometry(0.45, 1.48, 14);

    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? i / (count - 1) : 1;
      const dist = 1.6 + frac * Math.max(2.0, length - 2.0);
      const h = 4.2 + frac * 3.4 + (i % 2 === 0 ? 0.55 : -0.25);
      const xOff = (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.12);

      const spGrp = new THREE.Group();
      spGrp.position.set(xOff, 0, dist);
      spGrp.visible = false;

      const risePivot = new THREE.Group();
      risePivot.scale.set(1, 0.01, 1);
      // 主銳利沙刺（微微前傾突刺！）
      const mainSpike = new THREE.Mesh(mainConeGeo, spikeBodyMat);
      mainSpike.scale.set(1.0 + frac * 0.35, h, 1.0 + frac * 0.35);
      mainSpike.rotation.set(0.18, i * 0.7, (i % 2 === 0 ? 0.06 : -0.06));
      const tipGlow = new THREE.Mesh(tipGlowGeo, spikeTipMat);
      tipGlow.scale.set(1.0 + frac * 0.3, h, 1.0 + frac * 0.3);
      tipGlow.rotation.copy(mainSpike.rotation);
      // 兩根副斜刺從沙地裂縫左右岔出
      const sideL = new THREE.Mesh(sideConeGeo, spikeBodyMat);
      sideL.position.set(-0.55, 0, -0.2);
      sideL.scale.set(0.95, h * 0.56, 0.95);
      sideL.rotation.set(0.12, 0.4, 0.42);
      const sideR = new THREE.Mesh(sideConeGeo, spikeBodyMat);
      sideR.position.set(0.55, 0, 0.15);
      sideR.scale.set(0.9, h * 0.52, 0.9);
      sideR.rotation.set(-0.08, -0.5, -0.44);
      risePivot.add(mainSpike, tipGlow, sideL, sideR);

      const baseRing = new THREE.Mesh(burstRingGeo, ringMat);
      baseRing.rotation.x = -Math.PI * 0.5;
      baseRing.position.y = 0.15;
      spGrp.add(risePivot, baseRing);
      grp.add(spGrp);

      spikes.push({
        group: spGrp,
        risePivot,
        baseRing,
        dist,
        popped: false,
        popAge: 0
      });
    }

    grp.userData = { track, spikes, lineMat, coreLineMat, spikeBodyMat, spikeTipMat, ringMat, length };
    return grp;
  }

  // 【沙漠牢籠】精細升級：12 根內傾古沙符文方尖柱＋半透明流沙結界壁＋三層反向旋轉鎖陣！
  function createDesertCageMesh(radius = 4.0) {
    const tex = _getApeVfxTextures();
    const grp = new THREE.Group();
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0xc98c42, emissive: 0x6b2c0a, emissiveIntensity: 0.52 });
    const runeMat = new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const wallMat = new THREE.MeshBasicMaterial({ map: tex.sandstormTex, color: 0xff8a2b, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const barGeo = new THREE.ConeGeometry(0.38, 8.6, 5);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bar = new THREE.Mesh(barGeo, pillarMat);
      bar.position.set(Math.cos(a) * radius, 4.1, Math.sin(a) * radius);
      bar.rotation.z = Math.cos(a) * 0.16;
      bar.rotation.x = -Math.sin(a) * 0.16;
      grp.add(bar);
    }
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 1.0, 7.6, 24, 1, true), wallMat);
    wall.position.y = 3.8;
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, 0.24, 6, 28), runeMat);
    topRing.rotation.x = Math.PI * 0.5; topRing.position.y = 7.4;
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.96, 0.18, 6, 28), runeMat);
    midRing.rotation.x = Math.PI * 0.5; midRing.position.y = 3.8;
    const baseRing = new THREE.Mesh(new THREE.RingGeometry(radius - 0.65, radius + 0.65, 32), runeMat);
    baseRing.rotation.x = -Math.PI * 0.5; baseRing.position.y = 0.18;
    grp.add(wall, topRing, midRing, baseRing);
    grp.userData = { runeMat, wallMat, wall, topRing, midRing };
    return grp;
  }

  // 【沙漠軟化】精細升級：整片蠕動流沙泥沼＋14 股起伏翻湧的 3D 流沙波紋柱！
  function createDesertSoftenVfxMesh(radius = 46) {
    const tex = _getApeVfxTextures();
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ map: tex.swirlFloorTex, color: 0xe39436, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false });
    const disk = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), mat);
    disk.rotation.x = -Math.PI * 0.5; disk.position.y = 0.15;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 1.8, radius, 40), ringMat);
    ring.rotation.x = -Math.PI * 0.5; ring.position.y = 0.2;
    const waveMat = new THREE.MeshLambertMaterial({ color: 0xc27a34, emissive: 0x4a1f08, emissiveIntensity: 0.35 });
    const rippleGeo = new THREE.SphereGeometry(3.4, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const ripples = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 8 + (i % 3) * 12;
      const rp = new THREE.Mesh(rippleGeo, waveMat);
      rp.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r);
      rp.scale.set(1.2, 0.35, 1.2);
      grp.add(rp);
      ripples.push({ mesh: rp, phase: i * 0.85 });
    }
    grp.add(disk, ring);
    grp.userData = { disk, mat, ringMat, ripples };
    return grp;
  }

  // 【火・噴火】玩家雙側懸浮精細赤炎六芒法陣＋三層咆哮烈焰火柱！

  // ==========================================================================
  // 太古巨型沙蟲（赤蠍死亡動畫升級超大版：粗 26m / 體長超巨多節重甲巨蟲＋22 根旋轉利齒血盆大口！）
  // ==========================================================================
  // ── 太古沙蟲共用零件：xy 為單位半徑、z 為公尺；每節前窄後寬，甲片向後蓋住下一節 ──
  const _wormMats = () => ({
    shellMat: _sculptMat({ metal: 0.1, rough: 0.7, ns: 0.42, bump: 0.35, vary: 0.65, grain: [7.5, 7.5, 0.7], env: 0.16, rim: 0.4, rimC: 0xffc070, emissive: 0x3b1606, ei: 0.35 }),
    headMat: _sculptMat({ metal: 0.1, rough: 0.7, ns: 0.55, bump: 0.3, vary: 0.7, grain: [1, 1, 0.6], env: 0.16, rim: 0.4, rimC: 0xffc070, emissive: 0x3b1606, ei: 0.35 }),
    fleshMat: _sculptMat({ rough: 0.42, ns: 0.5, bump: 0.22, vary: 0.6, env: 0.25, rim: 0.7, rimC: 0xff6040, emissive: 0x5c0808, ei: 0.55 }),
    toothMat: _sculptMat({ rough: 0.35, ns: 0.8, bump: 0.05, vary: 0.4, grain: [2, 2, 0.5], env: 0.35, rim: 0.3, rimC: 0xffe0a0, emissive: 0x543412, ei: 0.25 }),
    ventMat: new THREE.MeshBasicMaterial({ color: 0xff9a30 })
  });
  const _wormSeg = (v) => _efxG('wormseg' + v, () => {
    const b = _loftBuilder(), A = v ? 0x8a5a30 : 0x9c6a3a, D = 0x4a2c18, E = 0xd0a060, BL = 0xb08a68, TAU = Math.PI * 2;
    b.loft([[0, 0, 5.6, 0.82, 0.82, D], [0, 0, 4.0, 0.93, 0.93, D], [0, 0, 1.5, 0.97, 0.97, A], [0, 0, -1.5, 0.95, 0.95, D], [0, 0, -4.2, 0.98, 0.98, A], [0, 0, -5.0, 0.9, 0.9, D]], { seg: 28, sub: 3, lobes: 14, amp: 0.02, belly: BL });
    for (let i = -4; i <= 4; i++) { // 覆瓦狀背甲
      const a0 = i * 0.5 + (v ? 0.12 : -0.12), hw = 0.33, lift = 0.06 + (i % 2 ? 0.05 : 0), long = i % 2 ? 5.6 : 6.6;
      b.surf(6, 7, (u, w) => { const t = (u - 0.5) * 2, k = w < 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((w - 0.55) / 0.46, 2))), a = a0 + t * hw * (0.25 + 0.75 * k), q = 0.97 + lift * (0.4 + w) + (1 - t * t) * 0.07 - (w < 0.05 ? 0.06 : 0) + (Math.abs(t) < 0.1 ? 0.03 : 0); return [Math.sin(a) * q, Math.cos(a) * q, 4.3 - w * (4.3 + long) + t * t * 0.7, w > 0.85 || Math.abs(t) > 0.9 ? E : (w < 0.3 ? D : A)]; });
    }
    for (const [a, l] of [[0, 1], [0.52, 0.62], [-0.52, 0.62]]) { const s = Math.sin(a), c = Math.cos(a), h = v ? l : l * 0.7; b.loft([[s * 1.0, c * 1.0, 0.9, 0.1, 1.5, D], [s * (1.06 + h * 0.2), c * (1.06 + h * 0.2), -0.6, 0.065, 0.95, A], [s * (1.1 + h * 0.46), c * (1.1 + h * 0.46), -3.4, 0.01, 0.01, E]], { seg: 6 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.loft([[s * 0.86, -0.42, 2.6 - i * 2.6, 0.06, 0.45, D], [s * 1.12, -0.62, 2.1 - i * 2.6, 0.045, 0.32, A], [s * 1.16, -0.98, 1.0 - i * 2.6, 0.005, 0.03, E]], { seg: 6 }); // 側足鉤
    return b.build();
  });
  const _wormVent = () => _efxG('wormvent', () => { const b = _loftBuilder(); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.loft([[s * 0.985, -0.18, 2.2 - i * 3.6, 0.012, 0.05, 0xffffff], [s * 1.0, -0.17, 1.2 - i * 3.6, 0.03, 0.28, 0xffffff], [s * 0.985, -0.18, 0.2 - i * 3.6, 0.012, 0.05, 0xffffff]], { seg: 8 }); return b.build(); });
  // 頭部（公尺，半徑 7.5）：岩冠、血肉咽喉、四圈漩渦利齒、六瓣帶齒肉顎
  function _wormHead(seg, M, jaws) {
    const TAU = Math.PI * 2, A = 0x9c6a3a, D = 0x4a2c18, E = 0xd8ac68, F = 0x9a2420, F2 = 0x5a0e10, W = 0xf0dcb4;
    const g = (k, fn) => _efxG('wormhead_' + k, () => { const b = _loftBuilder(); fn(b); return b.build(); });
    const gum = new THREE.Mesh(g('gum', (b) => {
      b.loft([[0, 0, 5.95, 7.0, 7.0, 0xb03428], [0, 0, 5.7, 6.5, 6.5, 0xb03428], [0, 0, 4.4, 5.9, 5.9, F], [0, 0, 2.2, 5.2, 5.2, F2], [0, 0, 0.2, 4.3, 4.3, 0x3a080a], [0, 0, -1.4, 3.0, 3.0, 0x1c0305], [0, 0, -2.1, 0.3, 0.3, 0x0a0002]], { seg: 36, sub: 4, lobes: 12, amp: 0.045, open: true });
    }), M.fleshMat);
    const teeth = new THREE.Mesh(g('teeth', (b) => {
      [[24, 6.05, 5.4, 2.5], [22, 5.35, 3.4, 2.3], [18, 4.7, 1.2, 2.0], [14, 3.9, -1.2, 1.7]].forEach(([n, r, z, L], k) => { for (let i = 0; i < n; i++) { const a = (i + k * 0.4) / n * TAU, c = Math.cos(a), s = Math.sin(a), l = L * (i % 2 ? 1 : 0.72); b.loft([[c * r, s * r, z, 0.36, 0.36, 0xb08850], [c * (r - l * 0.62), s * (r - l * 0.62), z + 0.75, 0.25, 0.25, W], [c * (r - l), s * (r - l), z + 0.1, 0.02, 0.02, W]], { seg: 6 }); } });
    }), M.toothMat);
    const crest = new THREE.Mesh(g('crest', (b) => {
      b.loft([[0, 0, 5.8, 6.9, 6.9, D], [0, 0, 5.0, 7.7, 7.7, E], [0, 0, 3.4, 8.0, 8.0, A], [0, 0, 0.5, 7.7, 7.7, D], [0, 0, -5.5, 7.5, 7.5, A]], { seg: 36, sub: 3, lobes: 12, amp: 0.035, open: true });
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.22, c = Math.cos(a), s = Math.sin(a), up = 0.75 + Math.max(0, s) * 0.75; b.loft([[c * 7.3, s * 7.3, 3.4, 0.95, 0.95, D], [c * (8.6 + up), s * (8.6 + up), 1.6, 0.7, 0.7, A], [c * (9.4 + up * 1.7), s * (9.4 + up * 1.7), -2.4 - up * 1.5, 0.35, 0.35, A], [c * (9.0 + up * 2.4), s * (9.0 + up * 2.4), -5.8 - up * 2.4, 0.03, 0.03, E]], { seg: 8 }); }
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; b.rock(Math.cos(a) * 7.65, Math.sin(a) * 7.65, 3.2 + (i % 3) * 0.6, 0.85, 0.85, 1.0, i % 2 ? A : D, i, 0.3); }
    }), M.headMat);
    const eyes = new THREE.Mesh(g('eyes', (b) => { for (let i = 0; i < 12; i++) { const a = 0.45 + i / 11 * (Math.PI - 0.9), q = i % 2 ? 8.25 : 7.9, r = i % 2 ? 0.34 : 0.55; b.orb(Math.cos(a) * q, Math.sin(a) * q, i % 2 ? 4.4 : 5.0, r, r, r, 0xffffff, 8); } }), M.ventMat);
    seg.add(gum, teeth, crest, eyes);
    // 顎瓣：外側岩甲、內側血肉、邊緣倒齒；原點在顎根，+z 向前、+y 向外
    const prof = (v) => (Math.sin(Math.min(1, v * 1.35 + 0.32) * Math.PI * 0.62) * 3.3) * (v > 0.5 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.5) / 0.51, 2))) : 1);
    const at = (t, v, o) => { const w = prof(v); return [t * w, 0.8 + o + Math.sin(v * 2.6) * 1.3 - t * t * w * 0.32, v * 9.2]; };
    const petal = (o, c0, c1) => (b) => b.surf(10, 14, (u, v) => { const t = (u - 0.5) * 2, p = at(t, v, o * (1 - t * t)); return [...p, Math.abs(t) > 0.88 || v > 0.92 ? c1 : c0]; });
    const inner = g('jawin', (b) => { petal(-0.45, F, F2)(b); for (let i = 0; i < 5; i++) b.orb(0, 0.95 + Math.sin((i + 1) / 6 * 2.6) * 1.3 - 0.35, (i + 1) * 1.5, 0.6 - i * 0.07, 0.28, 0.5, 0xc04038, 8); });
    const outer = g('jawout', (b) => { petal(0.5, A, E)(b); for (let i = 0; i < 4; i++) { const p = at(0, 0.12 + i * 0.2, 0.4); b.loft([[0, p[1], p[2] + 0.6, 0.5, 0.75, D], [0, p[1] + 1.0, p[2] - 0.2, 0.3, 0.4, A], [0, p[1] + 1.8 - i * 0.25, p[2] - 1.4, 0.02, 0.02, E]], { seg: 6 }); } });
    const jt = g('jawteeth', (b) => { for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const v = 0.16 + i * 0.1, p = at(s * 0.95, v, 0), l = 1.5 - Math.abs(i - 4) * 0.13; b.loft([[p[0], p[1], p[2], 0.24, 0.24, 0xb08850], [p[0] - s * 0.25, p[1] - l * 0.7, p[2] + 0.2, 0.16, 0.16, W], [p[0] - s * 0.65, p[1] - l * 1.25, p[2] - 0.1, 0.01, 0.01, W]], { seg: 6 }); } const p = at(0, 0.97, 0); b.loft([[0, p[1], p[2] - 0.5, 0.75, 0.6, 0xb08850], [0, p[1] - 0.2, p[2] + 1.4, 0.5, 0.45, W], [0, p[1] - 1.6, p[2] + 3.0, 0.03, 0.03, W]], { seg: 8 }); });
    for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU, jp = new THREE.Group(); jp.position.set(Math.cos(a) * 6.3, Math.sin(a) * 6.3, 4.2); jp.rotation.order = 'ZXY'; jp.rotation.z = a - Math.PI * 0.5; jp.add(new THREE.Mesh(outer, M.headMat), new THREE.Mesh(inner, M.fleshMat), new THREE.Mesh(jt, M.toothMat)); seg.add(jp); jaws.push(jp); }
    const maw = new THREE.Sprite(new THREE.SpriteMaterial({ map: _texGlow(), color: 0xff5a18, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); maw.scale.set(9, 9, 1); maw.position.z = 0.5; seg.add(maw);
  }
  const _wormTail = () => _efxG('wormtail', () => { const b = _loftBuilder(), A = 0x9c6a3a, D = 0x4a2c18, E = 0xd8ac68; b.loft([[0, 0, 4.5, 0.95, 0.95, D], [0, 0, -2, 0.9, 0.9, A], [0, 0.2, -9, 0.55, 0.6, D], [0, 0.9, -16, 0.25, 0.3, A], [0, 2.3, -21, 0.02, 0.02, E]], { seg: 14, lobes: 7, amp: 0.05 }); for (const s of [-1, 1]) b.loft([[s * 0.5, 0.2, -7, 0.18, 1.0, D], [s * 1.7, 0.3, -11, 0.12, 0.9, A], [s * 2.3, 0.7, -17, 0.01, 0.05, E]], { seg: 6 }); return b.build(); });

  function createGiantSandwormMesh() {
    const root = new THREE.Group(), M = _wormMats(), segments = [], jaws = [], segCount = 18;
    for (let i = 0; i < segCount; i++) {
      const rad = i === 0 ? 7.2 : (7.5 - i / (segCount - 1) * 2.5), seg = new THREE.Group();
      if (i === 0) _wormHead(seg, M, jaws);
      const m = new THREE.Mesh(i === segCount - 1 ? _wormTail() : _wormSeg(i % 2), M.shellMat); m.scale.set(rad, rad, 0.62); if (i) seg.add(m);
      if (i > 0 && i < segCount - 1) { const v = new THREE.Mesh(_wormVent(), M.ventMat); v.scale.set(rad, rad, 0.62); seg.add(v); }
      seg.position.set(0, 0, -i * 4.4); root.add(seg); segments.push(seg);
    }
    return { root, segments, jaws };
  }

  // ==========================================================================
  // 巨型 Boss：【太古噬沙巨蟲王】體寬 15 公尺的圓 (r=7.5m) × 體長 250 公尺！
  // 32 節共享幾何超省效能巨龍沙蟲＋6 片開合大顎＋24 根巨齒＋過熱外露 10 倍弱點核心！
  // ==========================================================================
  function createSandwormKingMesh() {
    const root = new THREE.Group(), M = _wormMats(), { shellMat, headMat, fleshMat, toothMat, ventMat } = M;
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffea70, transparent: true, opacity: 0.96 });
    const coreRingMat = new THREE.MeshBasicMaterial({ color: 0xff3b0f, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const segCount = 32, segSpacing = 8.0; // 31 * 8 + head ≈ 250 公尺
    const segments = [], jaws = [];
    let coreGroup = null;
    for (let i = 0; i < segCount; i++) {
      // 前中段半徑 7.5m（直徑 15m），後段漸收成甩尾
      const rad = i < 14 ? 7.5 : Math.max(1.8, 7.5 * (1 - ((i - 14) / (segCount - 14)) * 0.76));
      const seg = new THREE.Group();
      if (i === 0) _wormHead(seg, M, jaws);
      const m = new THREE.Mesh(i === segCount - 1 ? _wormTail() : _wormSeg(i % 2), shellMat); m.scale.set(rad, rad, 1); if (i) seg.add(m);
      if (i > 0 && i < segCount - 1) { const v = new THREE.Mesh(_wormVent(), ventMat); v.scale.set(rad, rad, 1); seg.add(v); }

      if (i === 2) {
        // 過熱開啟的【10 倍傷害弱點核心】（平時閉合隱藏，每 5 招過熱倒地時爆裂外露！）
        coreGroup = new THREE.Group();
        coreGroup.position.set(0, 7.5, 0);
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(3.8, 1), coreMat);
        const halo1 = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.45, 6, 24), coreRingMat);
        const halo2 = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.35, 6, 24), coreRingMat);
        halo2.rotation.x = Math.PI * 0.5;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.8, 42, 14, 1, true), coreRingMat);
        pillar.position.y = 20;
        coreGroup.add(crystal, halo1, halo2, pillar);
        coreGroup.visible = false;
        coreGroup.userData = { crystal, halo1, halo2 };
        seg.add(coreGroup);
      }

      seg.position.set(0, rad, -i * segSpacing);
      root.add(seg);
      segments.push({ group: seg, baseRad: rad, index: i, spacing: segSpacing });
    }

    const flashMaterials = [
      { mat: shellMat, baseEmissive: shellMat.emissive.clone(), baseIntensity: shellMat.emissiveIntensity },
      { mat: headMat, baseEmissive: headMat.emissive.clone(), baseIntensity: headMat.emissiveIntensity },
      { mat: fleshMat, baseEmissive: fleshMat.emissive.clone(), baseIntensity: fleshMat.emissiveIntensity },
      { mat: toothMat, baseEmissive: toothMat.emissive.clone(), baseIntensity: toothMat.emissiveIntensity }
    ];
    return { root, segments, jaws, coreGroup, ventMat, flashMaterials, totalLength: segCount * segSpacing };
  }

  // 【太古沙蟲王・滅世吐沙巨柱】(張開 15m 大嘴吐出的超巨型高壓流沙光柱！)
  function createSandwormSandBeamMesh(length = 340, radius = 4.8) {
    const tex = _getApeVfxTextures();
    const grp = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({ map: tex.sandstormTex, color: 0xd99642, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    const midMat = new THREE.MeshBasicMaterial({ map: tex.windStreakTex, color: 0xffcc66, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff6d6, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });

    const outer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.65, length, 16, 1, true), outerMat);
    outer.rotation.x = Math.PI * 0.5; outer.position.z = length * 0.5;
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.42, length, 14, 1, true), midMat);
    mid.rotation.x = Math.PI * 0.5; mid.position.z = length * 0.5;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.22, length, 10, 1, true), coreMat);
    core.rotation.x = Math.PI * 0.5; core.position.z = length * 0.5;
    grp.add(outer, mid, core);
    grp.userData = { outer, mid, core, outerMat, midMat };
    return grp;
  }

  // 【玩家新絕學・天火】：從九霄降下的巨大無比焚天火光柱（直徑 24m × 高 165m！）

  // 【玩家新能力・噴火大成】：雙側法陣化為超熾熱集中火柱，直貫並聚集到滑鼠指向之處！

  // 【玩家新能力・召喚沙蟲】：於敵人腳下召喚正版 15m 體寬太古巨型沙蟲破土衝天猛咬一口（5 倍基傷）！
  function createPlayerSummonSandwormMesh() {
    const m = createGiantSandwormMesh();
    m.root.position.set(0, 0, 0);
    m.root.rotation.set(0, 0, 0);
    return m;
  }

  // ==========================================================================
  // 流沙蟲原新小怪：【小沙蟲】(15000 血 · 粗約玩家兩倍 1.44m · 長約玩家三倍 5.6m！)
  // 一般狀態潛伏地板，玩家靠近 0.5s 預警破土猛咬 (1000傷)，隨後於地面蠕動時不時咬人 (700傷)！
  // ==========================================================================
  function createSmallSandwormMesh() {
    const root = new THREE.Group();
    const shellMat = new THREE.MeshLambertMaterial({ color: 0xb07840, emissive: 0x381908, emissiveIntensity: 0.3 });
    const ringDarkMat = new THREE.MeshLambertMaterial({ color: 0x6e4120, emissive: 0x220c04, emissiveIntensity: 0.26 });
    const ridgeMat = new THREE.MeshLambertMaterial({ color: 0xd9a864, emissive: 0x4a2408, emissiveIntensity: 0.28 });
    const gumMat = new THREE.MeshLambertMaterial({ color: 0x992020, emissive: 0x520a0a, emissiveIntensity: 0.55 });
    const toothMat = new THREE.MeshLambertMaterial({ color: 0xfff0cc, emissive: 0x4a3014, emissiveIntensity: 0.25 });
    const moundMat = new THREE.MeshLambertMaterial({ color: 0xc29252, emissive: 0x2e1a08, emissiveIntensity: 0.2 });
    const warnMat = new THREE.MeshBasicMaterial({ color: 0xff451c, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const warnInnerMat = new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

    // 地底潛伏時地表微露的小沙包
    const burrowMound = new THREE.Mesh(new THREE.SphereGeometry(1.35, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), moundMat);
    burrowMound.scale.set(1.15, 0.32, 1.15);
    burrowMound.position.y = -0.04;
    root.add(burrowMound);

    // 0.5 秒破土預警紅金雙環
    const warnGroup = new THREE.Group();
    const warnRing = new THREE.Mesh(new THREE.RingGeometry(2.65, 3.45, 24), warnMat);
    warnRing.rotation.x = -Math.PI * 0.5; warnRing.position.y = 0.14;
    const warnFill = new THREE.Mesh(new THREE.CircleGeometry(2.7, 20), warnInnerMat);
    warnFill.rotation.x = -Math.PI * 0.5; warnFill.position.y = 0.11;
    warnGroup.add(warnRing, warnFill);
    warnGroup.visible = false;
    root.add(warnGroup);

    // 沙蟲本體群組：9 節體節，直徑 ~1.44m（約玩家寬度 2 倍）、總長 ~5.6m（約玩家身高 3 倍）！
    const bodyGroup = new THREE.Group();
    const segments = [];
    const jaws = [];
    const segCount = 9;
    for (let i = 0; i < segCount; i++) {
      const frac = i / (segCount - 1);
      const rad = i === 0 ? 0.72 : (0.76 - frac * 0.48);
      const segLen = 0.78;
      const seg = new THREE.Group();
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.92, rad, segLen, 10), i % 2 === 0 ? shellMat : ringDarkMat);
      cyl.rotation.x = Math.PI * 0.5;
      const band = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.96, 0.085, 5, 12), ridgeMat);
      seg.add(cyl, band);

      if (i > 0 && i < segCount - 1) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), ridgeMat);
        sp.position.set(0, rad + 0.12, 0);
        sp.rotation.x = -0.35;
        seg.add(sp);
      }

      if (i === 0) {
        const gum = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.14, 6, 12), gumMat);
        gum.position.z = 0.36;
        const throat = new THREE.Mesh(new THREE.CircleGeometry(0.52, 10), new THREE.MeshBasicMaterial({ color: 0x260406 }));
        throat.position.z = 0.34;
        seg.add(gum, throat);

        const tGeo = new THREE.ConeGeometry(0.085, 0.38, 4);
        for (let t = 0; t < 10; t++) {
          const a = (t / 10) * Math.PI * 2;
          const th = new THREE.Mesh(tGeo, toothMat);
          th.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.46);
          th.rotation.z = a + Math.PI * 0.5;
          th.rotation.x = 0.42;
          seg.add(th);
        }
        const jGeo = new THREE.ConeGeometry(0.28, 0.85, 4);
        jGeo.translate(0, 0.4, 0);
        for (let j = 0; j < 4; j++) {
          const ja = (j / 4) * Math.PI * 2 + Math.PI * 0.25;
          const jp = new THREE.Group();
          jp.position.set(Math.cos(ja) * 0.58, Math.sin(ja) * 0.58, 0.28);
          jp.rotation.z = ja - Math.PI * 0.5;
          const jm = new THREE.Mesh(jGeo, shellMat);
          jm.rotation.x = Math.PI * 0.5;
          jp.add(jm);
          seg.add(jp);
          jaws.push(jp);
        }
      }

      seg.position.set(0, rad, 0.95 - i * 0.68);
      bodyGroup.add(seg);
      segments.push({ group: seg, baseRad: rad, baseZ: 0.95 - i * 0.68 });
    }
    bodyGroup.visible = false;
    root.add(bodyGroup);

    const flashMaterials = [
      { mat: shellMat, baseEmissive: shellMat.emissive.clone(), baseIntensity: shellMat.emissiveIntensity },
      { mat: ringDarkMat, baseEmissive: ringDarkMat.emissive.clone(), baseIntensity: ringDarkMat.emissiveIntensity },
      { mat: ridgeMat, baseEmissive: ridgeMat.emissive.clone(), baseIntensity: ridgeMat.emissiveIntensity }
    ];
    return { root, burrowMound, warnGroup, warnFill, warnRing, bodyGroup, segments, jaws, flashMaterials };
  }

  function animateSmallSandworm(md, opts, dt, elapsed) {
    if (!md || !md.segments) return;
    const state = opts.wormState || 'burrowed';
    const warnP = opts.warnProgress || 0;
    const emergeP = opts.emergeProgress || 0;
    const biteAnim = opts.biteAnim || 0;
    const phase = opts.phase || 0;

    if (state === 'burrowed') {
      md.burrowMound.visible = true;
      const pulse = 1.0 + Math.sin(elapsed * 2.4 + phase) * 0.06;
      md.burrowMound.scale.set(1.15 * pulse, 0.30 + Math.sin(elapsed * 2.4 + phase) * 0.04, 1.15 * pulse);
      md.warnGroup.visible = false;
      md.bodyGroup.visible = false;
      return;
    }

    if (state === 'emerge_warn') {
      md.burrowMound.visible = true;
      const shake = Math.sin(elapsed * 42 + phase) * 0.16;
      md.burrowMound.scale.set(1.25 + warnP * 0.55, 0.36 + warnP * 0.45, 1.25 + warnP * 0.55);
      md.burrowMound.position.x = shake;
      md.warnGroup.visible = true;
      const s = 0.45 + warnP * 0.62;
      md.warnFill.scale.set(s, s, 1);
      md.warnRing.rotation.z += dt * 6.0;
      md.bodyGroup.visible = false;
      return;
    }

    md.burrowMound.position.x = 0;
    md.burrowMound.visible = state === 'emerge_bite';
    md.warnGroup.visible = false;
    md.bodyGroup.visible = true;

    if (state === 'emerge_bite') {
      const arc = Math.sin(emergeP * Math.PI);
      const settle = Math.min(1, emergeP * 1.35);
      for (let i = 0; i < md.segments.length; i++) {
        const s = md.segments[i];
        const segDelay = Math.max(0, Math.min(1, (emergeP * 1.45) - i * 0.08));
        const liftY = (i < 4 ? (1 - i * 0.22) * arc * 3.4 : 0) + (segDelay - 1) * 2.6;
        s.group.position.set(
          Math.sin(elapsed * 14 - i * 0.6) * 0.18 * (1 - i * 0.08),
          Math.max(-2.2, s.baseRad + liftY),
          s.baseZ * settle + (1 - settle) * 0.2
        );
        s.group.rotation.x = i < 3 ? -(1 - emergeP) * 0.72 + Math.max(0, emergeP - 0.5) * 0.55 : 0;
        s.group.rotation.y = Math.sin(elapsed * 12 - i * 0.5) * 0.12;
      }
      const jawOpen = 0.25 + Math.sin(emergeP * Math.PI) * 0.65;
      for (let j = 0; j < md.jaws.length; j++) md.jaws[j].rotation.x = -jawOpen;
      return;
    }

    // 地面真實 S 形波浪＋伸縮蠕動（slither），咬擊時前段昂首撲咬！
    const spd = opts.moving ? 7.8 : 3.2;
    const amp = opts.moving ? 0.52 : 0.16;
    const biteP = biteAnim > 0 ? Math.sin(Math.min(1, biteAnim / 0.42) * Math.PI) : 0;
    for (let i = 0; i < md.segments.length; i++) {
      const s = md.segments[i];
      const w = elapsed * spd - i * 0.78 + phase;
      const sx = Math.sin(w) * amp * (0.35 + (i / md.segments.length) * 0.85);
      const inchZ = Math.cos(w) * (opts.moving ? 0.16 : 0.05);
      const hunchY = Math.max(0, Math.sin(w)) * (opts.moving ? 0.22 : 0.05);
      const rearLift = (i < 3 && biteP > 0) ? (3 - i) * 0.42 * biteP : 0;
      const lungeZ = (i < 3 && biteP > 0) ? (3 - i) * 0.34 * biteP : 0;
      s.group.position.set(sx, s.baseRad + hunchY + rearLift, s.baseZ + inchZ + lungeZ);
      s.group.rotation.y = Math.cos(w) * (opts.moving ? 0.32 : 0.1);
      s.group.rotation.x = (i < 2 && biteP > 0) ? -0.35 * biteP : 0;
    }
    const jawOpen = 0.12 + biteP * 0.78 + Math.sin(elapsed * 4.5 + phase) * 0.06;
    for (let j = 0; j < md.jaws.length; j++) {
      md.jaws[j].rotation.x = -jawOpen;
    }
  }

  // ==========================================================================
  // 地下古國遺跡豪宅精英小怪：【大祭司沙漠保鑣】(50,000血 · 沙洞＆1000傷沙刃！)
  // ==========================================================================
  function createDesertPriestGuardMesh() {
    const root = new THREE.Group();
    const obsMat = new THREE.MeshLambertMaterial({ color: 0x1e1816, emissive: 0x140b06, emissiveIntensity: 0.3 });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xe6b64c, emissive: 0x5c3c08, emissiveIntensity: 0.45 });
    const capeMat = new THREE.MeshLambertMaterial({ color: 0x8c1e1e, emissive: 0x2e0606, emissiveIntensity: 0.3, side: THREE.DoubleSide });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x45ffdc });
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0xffd266 });

    const body = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 1.5, 8), obsMat);
    torso.position.y = 1.65;
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.82, 0.68), goldMat);
    chestPlate.position.y = 1.82;
    const waistSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 0.95, 8), capeMat);
    waistSkirt.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), obsMat);
    head.position.y = 2.65;
    // 胡狼古國頭冠雙耳＋碧綠鬼眼
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 4), goldMat);
      ear.position.set(s * 0.22, 3.05, 0); ear.rotation.z = s * -0.18;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), eyeMat);
      eye.position.set(s * 0.14, 2.68, 0.32);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), goldMat);
      pauldron.position.set(s * 0.66, 2.2, 0);
      body.add(ear, eye, pauldron);
    }
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.0), capeMat);
    cape.position.set(0, 1.35, -0.45); cape.rotation.x = 0.14;
    const armR = new THREE.Group(); armR.position.set(0.68, 2.1, 0);
    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.95, 6), obsMat);
    armMesh.position.y = -0.42;
    const khopesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.65, 0.28), bladeMat);
    khopesh.position.set(0, -1.05, 0.45); khopesh.rotation.x = 0.45;
    armR.add(armMesh, khopesh);
    body.add(torso, chestPlate, waistSkirt, head, cape, armR);
    body.scale.setScalar(1.32);
    root.add(body);

    const flashMaterials = [obsMat, goldMat, capeMat];
    return { root, body, armR, flashMaterials };
  }

  // ==========================================================================
  // 地下古國遺跡壁畫神殿小 Boss：【古國祭司・迦樓羅】(100 萬血 · 亡靈法師大祭司！)
  // 黃金金翅鳥法老冠＋碧焰亡靈面具＋旋轉古國太陽輪＋沙漠權杖刀＋無敵金罩！
  // ==========================================================================
  function createGarudaPriestMesh() {
    const root = new THREE.Group();
    const robeMat = new THREE.MeshLambertMaterial({ color: 0x241428, emissive: 0x1b0824, emissiveIntensity: 0.42, side: THREE.DoubleSide });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xffcc4d, emissive: 0x7a4c08, emissiveIntensity: 0.65 });
    const crimsonMat = new THREE.MeshLambertMaterial({ color: 0x9e1c24, emissive: 0x4a080c, emissiveIntensity: 0.48, side: THREE.DoubleSide });
    const boneMat = new THREE.MeshLambertMaterial({ color: 0xe6dcc5, emissive: 0x3b2d1c, emissiveIntensity: 0.3 });
    const soulMat = new THREE.MeshBasicMaterial({ color: 0x4effd6, transparent: true, opacity: 0.95 });
    const saberMat = new THREE.MeshBasicMaterial({ color: 0xffb838, transparent: true, opacity: 0.96 });

    const body = new THREE.Group();
    body.position.y = 0.65; // 亡靈法師懸浮離地！

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.35, 2.35, 12, 1, true), robeMat);
    skirt.position.y = 1.25;
    const innerRobe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 2.2, 10), crimsonMat);
    innerRobe.position.y = 1.3;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.5, 1.4, 10), robeMat);
    torso.position.y = 2.85;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.14, 6, 16), goldMat);
    collar.rotation.x = Math.PI * 0.5; collar.position.y = 3.45;
    // 亡靈法師骷髏面容＋碧綠雙瞳＋迦樓羅黃金展翅王冠
    const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), boneMat);
    skull.position.y = 3.92;
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.44, 8), goldMat);
    crownBase.position.y = 4.3;
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe46b }));
    sunDisc.position.set(0, 4.82, 0);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), soulMat);
      eye.position.set(s * 0.16, 3.94, 0.36);
      // 金翅鳥冠翼
      const wingCrown = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.25, 4), goldMat);
      wingCrown.position.set(s * 0.68, 4.55, -0.05); wingCrown.rotation.z = s * -0.82;
      // 背後亡靈黃金大翼
      const backWing = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.72, 0.12), goldMat);
      backWing.position.set(s * 1.42, 3.25, -0.58); backWing.rotation.set(0.1, s * -0.25, s * 0.32);
      body.add(eye, wingCrown, backWing);
    }

    // 背後旋轉的【古國太陽法輪】
    const haloGrp = new THREE.Group();
    haloGrp.position.set(0, 3.35, -0.78);
    const hRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.09, 6, 24), goldMat);
    const hRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 6, 18), soulMat);
    haloGrp.add(hRing1, hRing2);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 4), goldMat);
      ray.position.set(Math.cos(a) * 2.15, Math.sin(a) * 2.15, 0);
      ray.rotation.z = a - Math.PI * 0.5;
      haloGrp.add(ray);
    }
    body.add(haloGrp);

    // 右手：【古國沙漠巨刀權杖】(普攻 3000 傷！)
    const rightArm = new THREE.Group();
    rightArm.position.set(0.88, 3.2, 0.15);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.15, 8), crimsonMat);
    rSleeve.position.y = -0.48;
    const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 3.8, 8), goldMat);
    staffShaft.position.set(0, -0.45, 0.65); staffShaft.rotation.x = 0.55;
    const saberBlade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 0.58), saberMat);
    saberBlade.position.set(0, 0.65, 1.45); saberBlade.rotation.x = 0.55;
    rightArm.add(rSleeve, staffShaft, saberBlade);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.88, 3.2, 0.15);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.15, 8), crimsonMat);
    lSleeve.position.y = -0.48;
    const soulOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), soulMat);
    soulOrb.position.set(0, -1.05, 0.42);
    leftArm.add(lSleeve, soulOrb);

    body.add(skirt, innerRobe, torso, collar, skull, crownBase, sunDisc, rightArm, leftArm);
    root.add(body);

    // 召喚五名保鑣期間開啟的【亡靈金剛無敵護罩】！
    const invulnShieldMesh = new THREE.Group();
    invulnShieldMesh.position.y = 3.2;
    const shDome = new THREE.Mesh(
      new THREE.SphereGeometry(3.85, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffd24d, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const shRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(4.1, 0.14, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0x45ffdc, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const shRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(4.1, 0.14, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    shRing2.rotation.x = Math.PI * 0.5;
    invulnShieldMesh.add(shDome, shRing1, shRing2);
    invulnShieldMesh.visible = false;
    invulnShieldMesh.userData = { shDome, shRing1, shRing2 };
    root.add(invulnShieldMesh);

    const flashMaterials = [
      { mat: robeMat, baseEmissive: robeMat.emissive.clone(), baseIntensity: robeMat.emissiveIntensity },
      { mat: goldMat, baseEmissive: goldMat.emissive.clone(), baseIntensity: goldMat.emissiveIntensity },
      { mat: crimsonMat, baseEmissive: crimsonMat.emissive.clone(), baseIntensity: crimsonMat.emissiveIntensity }
    ];
    return { root, body, haloGrp, rightArm, leftArm, invulnShieldMesh, flashMaterials };
  }

  // 【迦樓羅・喚風斥退】狂暴青金沙風衝擊波特效！
  function createWindGaleVfxMesh() {
    const grp = new THREE.Group();
    const mat1 = new THREE.MeshBasicMaterial({ color: 0x6effe8, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const mat2 = new THREE.MeshBasicMaterial({ color: 0xffdc85, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 3; i++) {
      const arc = new THREE.Mesh(new THREE.RingGeometry(4.5 + i * 3.8, 6.2 + i * 3.8, 22, 1, -0.95, 1.9), i % 2 === 0 ? mat1 : mat2);
      arc.rotation.x = -Math.PI * 0.5;
      arc.position.y = 1.4 + i * 1.15;
      grp.add(arc);
    }
    grp.userData = { mat1, mat2 };
    return grp;
  }

  // ==========================================================================
  // 【區域守關】聖地巡察使・冷無霜（三道金光帝姿・太一極冰仙尊）＋ 全套精雕極冰招式 & 紫隕究極爆炸 VFX！
  // ==========================================================================
  let _taiyiFrostRuneTexCache = null;
  function _getTaiyiFrostRuneTex() {
    if (_taiyiFrostRuneTexCache) return _taiyiFrostRuneTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.translate(256, 256);
    const rg = g.createRadialGradient(0, 0, 12, 0, 0, 248);
    rg.addColorStop(0, 'rgba(18, 92, 160, 0.24)');
    rg.addColorStop(0.55, 'rgba(14, 72, 136, 0.14)');
    rg.addColorStop(1, 'rgba(10, 48, 96, 0)');
    g.fillStyle = rg; g.fillRect(-256, -256, 512, 512);
    // 多重同心太一極冰星環（深藍高對比底＋銳利冰藍紋線，絕不致盲泛白！）
    [232, 212, 168, 122, 68].forEach((r, idx) => {
      g.strokeStyle = idx % 2 === 0 ? 'rgba(155, 236, 255, 0.88)' : 'rgba(56, 189, 248, 0.78)';
      g.lineWidth = idx === 0 ? 6 : 3.2;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
    });
    // 雙層交錯六芒雪花星陣
    for (let rot = 0; rot < 2; rot++) {
      g.save();
      g.rotate(rot * (Math.PI / 6));
      g.strokeStyle = rot === 0 ? 'rgba(186, 244, 255, 0.88)' : 'rgba(56, 189, 248, 0.82)';
      g.lineWidth = 4;
      g.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 208, py = Math.sin(a) * 208;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
      g.restore();
    }
    // 12 道冰晶雪花分叉主脈
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.save(); g.rotate(a);
      g.strokeStyle = i % 2 === 0 ? 'rgba(195, 248, 255, 0.9)' : 'rgba(72, 205, 255, 0.72)';
      g.lineWidth = i % 2 === 0 ? 4.2 : 2.2;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -230); g.stroke();
      if (i % 2 === 0) {
        [95, 148, 192].forEach((d) => {
          g.beginPath(); g.moveTo(0, -d); g.lineTo(-24, -d - 22);
          g.moveTo(0, -d); g.lineTo(24, -d - 22); g.stroke();
        });
      }
      g.restore();
    }
    _taiyiFrostRuneTexCache = new THREE.CanvasTexture(c);
    return _taiyiFrostRuneTexCache;
  }

  let _frostWindStreakTexCache = null;
  function _getFrostWindStreakTex() {
    if (_frostWindStreakTexCache) return _frostWindStreakTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 34; i++) {
      const y = (i / 34) * 256;
      g.strokeStyle = i % 3 === 0 ? 'rgba(240,254,255,0.92)' : (i % 2 === 0 ? 'rgba(125,244,255,0.72)' : 'rgba(56,189,248,0.52)');
      g.lineWidth = 3 + (i % 4) * 2.5;
      g.beginPath(); g.moveTo(-16, y); g.bezierCurveTo(85, y - 22, 170, y + 20, 272, y - 12); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    _frostWindStreakTexCache = tex;
    return tex;
  }

  function createTaiyiFrostPortalMesh(radius = 8.0) {
    const grp = new THREE.Group();
    const runeMat = new THREE.MeshBasicMaterial({ map: _getTaiyiFrostRuneTex(), transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.1, radius * 2.1), runeMat);
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius, radius * 0.036, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, depthWrite: false })
    );
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.68, radius * 0.025, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.78, depthWrite: false })
    );
    grp.add(disc, outerRing, innerRing);
    grp.userData = { disc, outerRing, innerRing };
    return grp;
  }

  // 太一冰劍（劍尖朝 +y，全長約 4.4）
  const _gLengSword = () => _efxG('lengsword', () => {
    const b = _loftBuilder(), W = 0xeafcff, C = 0x7fd4ff, B = 0x2f86d8, S = 0xcfe6f6;
    b.loft([[0, 0.15, 0, 0.15, 0.07, B], [0, 0.6, 0, 0.12, 0.055, C], [0, 2.4, 0, 0.13, 0.05, W], [0, 3.3, 0, 0.11, 0.045, W], [0, 4.1, 0, 0.005, 0.005, W]], { seg: 4, sub: 2 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.loft([[s * 0.1, 0.7 + i * 0.62, 0, 0.05, 0.03, C], [s * 0.21, 0.92 + i * 0.62, 0, 0.035, 0.02, W], [s * 0.24, 1.2 + i * 0.62, 0, 0.005, 0.005, W]], { seg: 4, sub: 1 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.loft([[0, 0.1 - i * 0.04, 0, 0.06, 0.06, S], [s * (0.25 + i * 0.03), 0.14 - i * 0.09, 0, 0.06, 0.04, S], [s * (0.56 - i * 0.1), 0.42 - i * 0.2, 0, 0.005, 0.005, W]], { seg: 6 });
    b.loft([[0, 0.1, 0, 0.055, 0.055, S], [0, -0.45, 0, 0.045, 0.045, B], [0, -0.55, 0, 0.08, 0.08, S], [0, -0.68, 0, 0.01, 0.01, C]], { seg: 8 }); b.orb(0, 0.1, 0.05, 0.1, 0.12, 0.06, C, 8);
    return b.build();
  });
  // 六出雪花（半徑 1，xy 平面）
  const _gLengFlake = () => _efxG('lengflake', () => {
    const b = _loftBuilder(), W = 0xeafcff, C = 0x70c8ff;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, P = (q, w) => [Math.cos(a) * q - Math.sin(a) * w, Math.sin(a) * q + Math.cos(a) * w, 0];
      b.loft([[...P(0.1, 0), 0.03, 0.05, C], [...P(0.7, 0), 0.025, 0.05, W], [...P(1, 0), 0.004, 0.004, W]], { seg: 4, sub: 1 });
      for (const [q, l] of [[0.38, 0.2], [0.58, 0.26], [0.78, 0.14]]) for (const s of [-1, 1]) b.loft([[...P(q, 0), 0.02, 0.035, C], [...P(q + l * 0.75, s * l * 0.8), 0.004, 0.004, W]], { seg: 4, sub: 1 }); }
    return b.build();
  });

  // 太一冰帝・冷無霜：雪綾曳地宮裝、霜藍廣袖外袍、冰鳳羽肩、飛仙髻與九翎冰冠，背負三道帝印金光與雪花神輪
  function createLengWushuangMesh() {
    const root = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.85; root.add(body);
    const W = 0xc9d8e8, I = 0x8fc4ea, A = 0x1f509a, N = 0x102a62, S = 0xb4c8dc, C = 0x86d6ff, K = 0xdcbcae, H = 0xc4d4e8, H2 = 0x8eaed6, X = [1, 0, 0], Z = [0, 0, 1], TAU = Math.PI * 2;
    const flashMaterials = [], track = (m) => { flashMaterials.push({ mat: m, baseEmissive: m.emissive.clone(), baseIntensity: m.emissiveIntensity }); return m; };
    const silkMat = track(_sculptMat({ rough: 0.5, ns: 1.6, vary: 0.12, env: 0.12, sway: 0.07, rim: 0.55, rimC: 0x70c8ff, emissive: 0x1a5f8a, ei: 0.22 }));
    const robeMat = track(_sculptMat({ rough: 0.42, ns: 2, vary: 0.25, env: 0.22, sway: 0.1, crack: 0.75, cs: 2.6, cw: 0.07, hot: 0xeafaff, warm: 0x58b8ff, rim: 0.7, rimC: 0x80d0ff, emissive: 0x0e4d7a, ei: 0.3 }));
    const silverMat = track(_sculptMat({ metal: 0.35, rough: 0.25, ns: 4, vary: 0.15, env: 0.6, rim: 0.4, rimC: 0xa0e0ff, emissive: 0x52c8ff, ei: 0.12 }));
    const crystalMat = track(_sculptMat({ metal: 0.1, rough: 0.12, ns: 2.5, bump: 0.02, vary: 0.35, env: 0.38, crack: 0.7, cs: 2.2, cw: 0.12, hot: 0xffffff, warm: 0x50b8ff, rim: 1.1, rimC: 0x9ae4ff, emissive: 0x2a90e0, ei: 0.4 }));
    const skinMat = track(_sculptMat({ rough: 0.55, rim: 0.3, rimC: 0xa8d8ff, emissive: 0xffd8c8, ei: 0.42 }));
    const hairMat = _sculptMat({ rough: 0.4, ns: 3, vary: 0.35, grain: [4, 0.35, 4], env: 0.2, sway: 0.1, rim: 0.6, rimC: 0x90d4ff, emissive: 0x226699, ei: 0.22 });
    const gauzeMat = new THREE.MeshBasicMaterial({ color: 0x8fdcff, vertexColors: true, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const glowTex = (c, o) => new THREE.SpriteMaterial({ map: _texGlow(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const spr = (p, c, o, w, h, x, y, z) => { const m = new THREE.Sprite(glowTex(c, o)); m.scale.set(w, h, 1); m.position.set(x, y, z); p.add(m); return m; };
    const add = (p, b, mat) => { const m = new THREE.Mesh(b.build ? b.build() : b, mat); p.add(m); return m; };
    const silk = _loftBuilder(), robe = _loftBuilder(), sv = _loftBuilder(), cr = _loftBuilder(), sk = _loftBuilder(), hr = _loftBuilder(), gz = _loftBuilder();
    const mix = (a, b, t) => { let r = 0; for (const s of [16, 8, 0]) { const p = a >> s & 255, q = b >> s & 255; r |= Math.round(p + (q - p) * t) << s; } return r; };

    // 1. 雪綾長裙（細褶）＋霜藍外袍（前開、後襬曳地）
    silk.surf(84, 14, (u, v) => { const a = u * TAU, q = 0.3 + 0.22 * Math.sin(Math.min(1, v * 2.4) * 1.57) + Math.pow(v, 1.5) * 0.92 + Math.sin(a * 16) * 0.055 * v; return [Math.sin(a) * q, 2.78 - v * 2.72, Math.cos(a) * q * 0.94, v > 0.95 ? C : mix(W, I, v * v)]; });
    robe.surf(76, 16, (u, v) => { const a = 0.42 + v * 0.2 + u * (TAU - 0.84 - v * 0.4), bk = Math.max(0, -Math.cos(a)), q = 0.37 + 0.25 * Math.sin(Math.min(1, v * 2.2) * 1.57) + Math.pow(v, 1.6) * (1.0 + bk * 1.25) + Math.sin(a * 11 + 1) * 0.07 * v, e = Math.min(u, 1 - u); return [Math.sin(a) * q * (1 - bk * v * 0.12), 2.86 - v * (2.5 + bk * 0.42), Math.cos(a) * q, e < 0.03 || v > 0.94 ? S : mix(A, N, v * 0.8)]; });
    // 冰蓮裙瓣
    for (let i = 0; i < 9; i++) { const a = 0.75 + i / 8 * (TAU - 1.5), s = Math.sin(a), c = Math.cos(a); cr.loft([[s * 0.5, 2.62, c * 0.48, 0.12, 0.03, C], [s * 0.72, 2.2, c * 0.7, 0.2, 0.035, W], [s * 0.86, 1.75, c * 0.84, 0.13, 0.03, C], [s * 1.0, 1.35, c * 0.98, 0.005, 0.005, W]], { seg: 6 }); }

    // 2. 上身：交領束腰、寬腰封、垂珮
    silk.loft([[0, 2.6, 0, 0.36, 0.29, W], [0, 2.85, 0, 0.29, 0.23, W], [0, 3.15, 0.02, 0.36, 0.28, W], [0, 3.42, 0.03, 0.43, 0.31, W], [0, 3.68, -0.02, 0.44, 0.24, W], [0, 3.84, -0.03, 0.2, 0.16, W]], { seg: 22 });
    robe.loft([[0, 2.62, 0, 0.42, 0.35, N], [0, 2.72, 0, 0.37, 0.31, A], [0, 2.95, 0, 0.34, 0.28, A], [0, 3.05, 0, 0.36, 0.3, N]], { seg: 24, sub: 2 });
    for (const y of [2.63, 3.05]) sv.ring(0, y, 0, X, [0, 0, 0.83], y < 2.8 ? 0.42 : 0.365, 0.024, S, { n: 30, seg: 6 });
    for (const s of [-1, 1]) {
      robe.loft([[s * 0.24, 3.86, -0.1, 0.05, 0.05, A], [s * 0.25, 3.74, 0.12, 0.075, 0.05, A], [s * 0.12, 3.4, 0.33, 0.08, 0.04, A], [-s * 0.08, 3.06, 0.29, 0.07, 0.03, N]], { seg: 8 });
      sv.loft([[s * 0.17, 3.84, -0.02, 0.014, 0.014, S], [s * 0.18, 3.72, 0.16, 0.016, 0.016, S], [s * 0.05, 3.4, 0.365, 0.016, 0.016, S], [-s * 0.1, 3.06, 0.315, 0.014, 0.014, S]], { seg: 5 });
      robe.surf(3, 12, (u, v) => { const x = s * (0.12 + v * 0.05) + (u - 0.5) * 0.14; return [x, 2.62 - v * 2.0, 0.42 + Math.pow(v, 1.5) * 0.78 + Math.sin(v * 6 + s) * 0.03, v > 0.9 || Math.abs(u - 0.5) > 0.4 ? S : A]; });
      sv.chain([[s * 0.3, 2.62, 0.33], [s * 0.4, 2.0, 0.62]], 0.035, 0.009, S); cr.orb(s * 0.41, 1.9, 0.68, 0.07, 0.1, 0.03, C, 8); sv.tuft([s * 0.41, 1.8, 0.69], [s * 0.43, 1.35, 0.86], 0.03, S, C);
    }
    cr.orb(0, 2.84, 0.32, 0.11, 0.13, 0.05, C, 8); sv.ring(0, 2.84, 0.32, X, [0, 1, 0], 0.15, 0.018, S, { n: 20, seg: 5 }); cr.orb(0, 3.66, 0.26, 0.05, 0.08, 0.03, C, 6);

    // 3. 冰鳳羽肩、扇形冰晶高領、月白紗披風
    for (const s of [-1, 1]) {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const z = (i - 2) * 0.13, L = 0.62 + r * 0.2 - Math.abs(i - 1.4) * 0.07; (r === 1 ? cr : sv).loft([[s * 0.36, 3.8 - r * 0.07, z * 0.7, 0.05, 0.025, S], [s * (0.36 + L * 0.55), 3.93 - r * 0.15, z * 1.2 - 0.03, 0.09, 0.025, r === 1 ? C : S], [s * (0.36 + L), 3.98 - r * 0.3 + 0.1, z * 1.7 - 0.14, 0.005, 0.005, W]], { seg: 6, sub: 2 }); }
      cr.orb(s * 0.44, 3.86, 0.13, 0.07, 0.07, 0.05, C, 8);
    }
    for (let i = -4; i <= 4; i++) { const a = i * 0.27, L = 0.95 - Math.abs(i) * 0.05; cr.loft([[Math.sin(a) * 0.3, 3.72, -0.2, 0.06, 0.03, C], [Math.sin(a) * (0.42 + L * 0.3), 3.85 + Math.cos(a) * L * 0.5, -0.34, 0.085, 0.025, W], [Math.sin(a) * (0.5 + L * 0.62), 3.85 + Math.cos(a) * L, -0.5, 0.005, 0.005, W]], { seg: 6, sub: 2 }); }
    gz.surf(30, 16, (u, v) => { const t = (u - 0.5) * 2, w = 0.5 + v * 1.35; return [t * w, 3.7 - v * 3.45, -0.3 - Math.pow(v, 1.3) * 1.55 + t * t * 0.3 + Math.sin(u * 30) * 0.05 * v, v > 0.93 || Math.abs(t) > 0.94 ? 0xffffff : mix(0x5090d0, 0xb0e4ff, v)]; });

    // 4. 仙顏
    sk.loft([[0, 3.62, 0, 0.17, 0.15, K], [0, 3.8, -0.01, 0.115, 0.11, K], [0, 4.0, -0.02, 0.11, 0.11, K]], { seg: 14 });
    const head = new THREE.Group(); head.position.set(0, 4.3, 0); head.scale.setScalar(1.12); body.add(head);
    const fc = _loftBuilder(), eyeB = _loftBuilder(), ink = _loftBuilder(), hc = _loftBuilder(), cs = _loftBuilder(), cc = _loftBuilder(), LIP = 0xc85a68, INK = 0x24365c;
    fc.loft([[0, -0.318, 0.15, 0.03, 0.03, K], [0, -0.285, 0.125, 0.09, 0.1, K], [0, -0.2, 0.07, 0.18, 0.198, K], [0, -0.05, 0.02, 0.255, 0.268, K], [0, 0.12, 0, 0.275, 0.29, K], [0, 0.26, -0.02, 0.235, 0.25, K], [0, 0.36, -0.03, 0.08, 0.08, K]], { seg: 28, sub: 4 });
    fc.loft([[0, 0.07, 0.275, 0.014, 0.012, K], [0, -0.03, 0.292, 0.017, 0.017, K], [0, -0.09, 0.305, 0.024, 0.022, K], [0, -0.115, 0.28, 0.015, 0.01, K]], { seg: 8 });
    ink.loft([[-0.055, -0.186, 0.247, 0.004, 0.004, LIP], [-0.018, -0.176, 0.268, 0.013, 0.012, LIP], [0, -0.181, 0.27, 0.011, 0.01, LIP], [0.018, -0.176, 0.268, 0.013, 0.012, LIP], [0.055, -0.186, 0.247, 0.004, 0.004, LIP]], { seg: 6 }); ink.loft([[-0.036, -0.196, 0.253, 0.004, 0.004, LIP], [0, -0.206, 0.262, 0.014, 0.014, LIP], [0.036, -0.196, 0.253, 0.004, 0.004, LIP]], { seg: 6 });
    for (const s of [-1, 1]) {
      eyeB.loft([[s * 0.045, 0.028, 0.268, 0.006, 0.006, 0xf6fbff], [s * 0.1, 0.036, 0.26, 0.012, 0.034, 0xf6fbff], [s * 0.155, 0.036, 0.232, 0.012, 0.03, 0xf6fbff], [s * 0.196, 0.046, 0.192, 0.005, 0.005, 0xf6fbff]], { seg: 8 });
      const iris = new THREE.Mesh(_gBall(), new THREE.MeshBasicMaterial({ color: 0x3fb4ff })); iris.scale.set(0.029, 0.036, 0.012); iris.position.set(s * 0.116, 0.036, 0.266); iris.rotation.y = s * 0.4;
      const pup = new THREE.Mesh(_gBall(), new THREE.MeshBasicMaterial({ color: 0x0c2450 })); pup.scale.set(0.013, 0.02, 0.008); pup.position.set(s * 0.118, 0.036, 0.276);
      const hl = new THREE.Mesh(_gBall(), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.scale.setScalar(0.007); hl.position.set(s * 0.116 - 0.01, 0.05, 0.283); head.add(iris, pup, hl);
      ink.loft([[s * 0.04, 0.034, 0.276, 0.004, 0.004, INK], [s * 0.095, 0.074, 0.274, 0.009, 0.008, INK], [s * 0.158, 0.074, 0.244, 0.01, 0.009, INK], [s * 0.205, 0.066, 0.196, 0.008, 0.007, INK], [s * 0.238, 0.094, 0.165, 0.002, 0.002, INK]], { seg: 6 });
      ink.loft([[s * 0.045, 0.118, 0.277, 0.004, 0.004, 0x6a86b4], [s * 0.115, 0.142, 0.265, 0.007, 0.008, 0x6a86b4], [s * 0.21, 0.13, 0.19, 0.002, 0.002, 0x6a86b4]], { seg: 6 });
      fc.loft([[s * 0.262, 0.06, 0, 0.018, 0.035, K], [s * 0.283, 0.0, 0, 0.022, 0.045, K], [s * 0.262, -0.075, 0.015, 0.014, 0.02, K]], { seg: 8 }); cc.tuft([s * 0.28, -0.08, 0.02], [s * 0.29, -0.36, 0.04], 0.018, C, W);
     
    }
    cc.loft([[0, 0.145, 0.288, 0.004, 0.004, C], [0, 0.19, 0.29, 0.018, 0.012, C], [0, 0.25, 0.268, 0.003, 0.003, C]], { seg: 4 }); // 額間霜紋
    // 銀髮：貼頭髮帽、分邊瀏海、飛仙環髻、垂腰長髮與鬢絲
    hc.surf(40, 12, (u, v) => { const a = u * TAU, c = Math.cos(a), low = 1.6 - _sat((c - 0.3) / 0.45) * 0.86, f = v * low, q = 0.318 + Math.sin(a * 20) * 0.004; return [Math.sin(f) * Math.sin(a) * q, 0.06 + Math.cos(f) * q * 1.06, -0.02 + Math.sin(f) * c * q, Math.sin(a * 20) > 0 ? H : H2]; });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) hc.loft([[s * 0.01, 0.36, 0.13, 0.04, 0.025, H], [s * (0.1 + i * 0.02), 0.27 - i * 0.02, 0.27 - i * 0.02, 0.045, 0.02, i % 2 ? H2 : H], [s * (0.21 + i * 0.012), 0.12 - i * 0.02, 0.21 - i * 0.04, 0.035, 0.018, H], [s * (0.262 + i * 0.008), -0.05 - i * 0.05, 0.13 - i * 0.03, 0.005, 0.005, H2]], { seg: 6 });
      hc.ring(s * 0.17, 0.52, -0.12, [0.78, s * 0.4, 0], [-s * 0.4, 0.95, -0.15], 0.17, 0.055, H, { n: 26, r2: 0.045 }); hc.ring(s * 0.3, 0.3, -0.2, [0.7, 0, 0.3], [0, 1, 0], 0.12, 0.04, H2, { n: 20 });
      hr.surf(2, 14, (u, v) => { const w = (u - 0.5) * 0.14 * Math.min(1, 0.15 + v * 5) * (1 - v * v * 0.95); return [s * (0.27 + Math.sin(Math.min(1, v * 4) * 1.57) * 0.05 + v * 0.13 + Math.sin(v * 7) * 0.03) + w, 4.56 - v * 2.2, 0.12 + Math.sin(v * 3) * 0.2 + (u === 0.5 ? 0.025 : 0), v > 0.7 ? H2 : H]; });
    }
    hc.orb(0, 0.42, -0.14, 0.17, 0.13, 0.15, H, 14);
    for (let i = 0; i < 26; i++) { const t = i / 25, a = Math.PI * (0.42 + t * 1.16), s = Math.sin(a), c = Math.cos(a), L = 2.35 + ((i * 7) % 5) * 0.16, w = 0.075; hr.surf(2, 14, (u, v) => { const q = 0.31 + Math.sin(Math.min(1, v * 2) * 1.57) * 0.1 + v * 0.22, k = (u - 0.5) * 2 * w * (1 - Math.pow(v, 3) * 0.95) * (1 + v); return [s * q + c * k + Math.sin(v * 5 + i) * 0.03, 4.38 - v * L, c * q * 0.9 - s * k - 0.02 - v * 0.38 - (u === 0.5 ? 0.02 : 0), v > 0.75 ? 0x90bce8 : (i % 3 ? H : H2)]; }); }
    // 九翎冰鳳冠與步搖
    cs.ring(0, 0.27, -0.01, X, [0, 0.25, 0.97], 0.3, 0.018, S, { n: 30, seg: 6, r2: 0.03 });
    for (let i = -4; i <= 4; i++) { const a = i * 0.26, L = 0.62 - Math.abs(i) * 0.06, s = Math.sin(a), c = Math.cos(a); (i % 2 ? cs : cc).loft([[s * 0.29, 0.3, 0.05 + c * 0.2, 0.03, 0.014, S], [s * (0.33 + L * 0.35), 0.32 + L * 0.5 * c, 0.2 * c, 0.05, 0.014, i % 2 ? S : C], [s * (0.36 + L * 0.7), 0.32 + L * c, 0.06, 0.003, 0.003, W]], { seg: 6 }); }
    cc.orb(0, 0.37, 0.27, 0.045, 0.06, 0.025, C, 8);
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { cs.chain([[s * (0.31 + j * 0.03), 0.27, 0.02 - j * 0.07], [s * (0.33 + j * 0.035), -0.02 - j * 0.09, 0.03 - j * 0.07]], 0.014, 0.004, S); cc.orb(s * (0.333 + j * 0.035), -0.05 - j * 0.09, 0.03 - j * 0.07, 0.017, 0.028, 0.017, C, 6); }
    add(head, fc, skinMat); add(head, eyeB, new THREE.MeshBasicMaterial({ vertexColors: true })); add(head, ink, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x201820 })); add(head, hc, hairMat); add(head, cs, silverMat); add(head, cc, crystalMat);
    add(body, silk, silkMat).frustumCulled = false; add(body, robe, robeMat).frustumCulled = false; add(body, sv, silverMat); add(body, cr, crystalMat); add(body, sk, skinMat); add(body, hr, hairMat).frustumCulled = false; add(body, gz, gauzeMat);

    // 5. 飄舞仙綾（左右各一）
    const mkRibbon = (s) => { const g = new THREE.Group(); g.position.set(s * 0.62, 3.4, -0.3); const b = _loftBuilder(); b.surf(3, 40, (u, v) => { const a = v * 5.2, w = (u - 0.5) * 0.3 * Math.min(1, v * 6, (1 - v) * 5); return [s * (0.15 + Math.sin(a * 0.75) * 0.75 + v * 1.15), 0.2 + Math.sin(a * 1.2) * 0.6 - v * 2.5 + w, -0.3 - Math.sin(a) * 0.5 - v * 0.9, Math.abs(u - 0.5) > 0.4 ? S : mix(I, C, v)]; }); add(g, b, silkMat).frustumCulled = false; body.add(g); return g; };
    const ribbonL = mkRibbon(-1), ribbonR = mkRibbon(1);

    // 6. 三道帝印金光＋雪花神輪
    const threeBeamsGrp = new THREE.Group(); threeBeamsGrp.position.set(0, 3.85, -0.95); body.add(threeBeamsGrp);
    const seal = _efxG('lengseal', () => { const b = _loftBuilder(), G = 0xffc848, L = 0xfff4c8; b.loft([[0, -2.1, 0, 0.01, 0.01, G], [0, -1.2, 0, 0.09, 0.03, G], [0, 1.4, 0, 0.12, 0.035, L], [0, 2.7, 0, 0.005, 0.005, L]], { seg: 4, sub: 2 }); for (const y of [-0.9, 1.3]) for (const s of [-1, 1]) b.loft([[0, y, 0, 0.05, 0.03, G], [s * 0.26, y + 0.12, 0, 0.05, 0.02, L], [s * 0.4, y + 0.42, 0, 0.004, 0.004, L]], { seg: 5 }); return b.build(); }), sealMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
    for (let i = -1; i <= 1; i++) { const w = new THREE.Group(); w.position.set(i * 1.0, 0.7 + (i ? 0 : 0.4), -0.12); w.rotation.z = -i * 0.28; w.add(new THREE.Mesh(seal, sealMat)); const h = new THREE.Mesh(_gFace(), new THREE.MeshBasicMaterial({ map: _texGlow(), color: 0xffb428, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); h.scale.set(1.3, 6.2, 1); h.position.z = -0.03; w.add(h); threeBeamsGrp.add(w); }
    const haloRing = createTaiyiFrostPortalMesh(2.05); threeBeamsGrp.add(haloRing);
    const hb = _loftBuilder(); hb.ring(0, 0, 0, X, [0, 1, 0], 2.05, 0.045, S, { n: 64, seg: 6 }); hb.ring(0, 0, 0, X, [0, 1, 0], 1.72, 0.022, S, { n: 56, seg: 5 });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, c = Math.cos(a), s = Math.sin(a), q = i % 2 ? 2.45 : (i % 4 ? 2.75 : 3.15); hb.loft([[c * 2.05, s * 2.05, 0, 0.02, 0.05, C], [c * (2.05 + (q - 2.05) * 0.4), s * (2.05 + (q - 2.05) * 0.4), 0, 0.025, i % 2 ? 0.06 : 0.1, W], [c * q, s * q, 0, 0.004, 0.004, W]], { seg: 4, sub: 2 }); }
    add(haloRing, hb, crystalMat); const fl = new THREE.Mesh(_gLengFlake(), crystalMat); fl.scale.setScalar(1.7); haloRing.add(fl);

    // 身旁四座浮空法陣，各懸一柄冰劍
    const bossFourArrays = [[-2.25, 4.15, -0.35], [2.25, 4.15, -0.35], [-1.85, 2.35, 0.25], [1.85, 2.35, 0.25]].map(([x, y, z], k) => {
      const ag = createTaiyiFrostPortalMesh(0.72), sw = new THREE.Mesh(_gLengSword(), crystalMat); sw.scale.setScalar(0.34); sw.position.set(0, -0.62, 0.08); ag.add(sw); ag.position.set(x, y, z); body.add(ag);
      return { grp: ag, base: { x, y, z }, phase: k * 1.57 };
    });

    // 7. 雙臂：窄袖＋垂地廣袖＋素手；右手持太一冰劍
    const buildArm = (s) => {
      const g = new THREE.Group(); g.position.set(s * 0.47, 3.66, 0); const a = _loftBuilder(), r = _loftBuilder(), h = _loftBuilder(), t = _loftBuilder();
      a.loft([[0, 0.08, 0, 0.13, 0.14, W], [s * 0.05, -0.3, 0, 0.12, 0.13, W], [s * 0.09, -0.75, 0.03, 0.095, 0.1, W], [s * 0.1, -1.22, 0.1, 0.075, 0.075, I]], { seg: 12 });
      r.surf(30, 12, (u, v) => { const n = u * TAU, dn = Math.max(0, -Math.cos(n)), q = 0.15 + v * 0.14 + Math.sin(n * 6) * 0.018 * v; return [s * (0.02 + v * 0.1) + Math.sin(n) * q * 0.8, 0.1 - v * (1.0 + dn * 0.62), v * 0.08 + Math.cos(n) * (q + dn * v * 0.38), v > 0.92 ? S : mix(A, N, v * 0.7)]; });
      for (let i = 0; i < 2; i++) t.ring(s * 0.1, -1.18 + i * 0.07, 0.09, X, Z, 0.085, 0.014, S, { n: 16, seg: 5 });
      h.loft([[s * 0.1, -1.2, 0.1, 0.05, 0.045, K], [s * 0.1, -1.32, 0.12, 0.062, 0.035, K], [s * 0.1, -1.42, 0.14, 0.05, 0.03, K]], { seg: 10 });
      for (let f = 0; f < 4; f++) { const x = s * 0.1 + (f - 1.5) * 0.028, c = s > 0 ? 0.1 : 0.02; h.loft([[x, -1.4, 0.14, 0.015, 0.015, K], [x, -1.48, 0.16 + c * 0.5, 0.013, 0.013, K], [x, -1.56 + c * 0.7, 0.18 + c, 0.004, 0.004, K]], { seg: 6 }); }
      h.loft([[s * 0.05, -1.28, 0.13, 0.016, 0.016, K], [s * 0.03, -1.38, 0.19, 0.015, 0.015, K], [s * 0.06, -1.45, 0.23, 0.004, 0.004, K]], { seg: 6 });
      add(g, a, silkMat); add(g, r, robeMat).frustumCulled = false; add(g, t, silverMat); add(g, h, skinMat); body.add(g); return g;
    };
    const leftArm = buildArm(-1), rightArm = buildArm(1);
    const fl2 = new THREE.Mesh(_gLengFlake(), crystalMat); fl2.scale.setScalar(0.24); fl2.position.set(-0.1, -1.78, 0.24); leftArm.add(fl2); spr(leftArm, 0x58c0ff, 0.8, 0.95, 0.95, -0.1, -1.78, 0.26);
    const bossSword = new THREE.Group(); bossSword.position.set(0.1, -1.44, 0.2); bossSword.rotation.x = Math.PI * 0.44; const bl = new THREE.Mesh(_gLengSword(), crystalMat); bossSword.add(bl); rightArm.add(bossSword);
    const au = new THREE.Mesh(_gFace(), new THREE.MeshBasicMaterial({ map: _texGlow(), color: 0x4ab8ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); au.scale.set(0.9, 5, 1); au.position.y = 2.1; bossSword.add(au);

    // 8. 腳下雪花星印
    const footRing = createTaiyiFrostPortalMesh(2.65); footRing.rotation.x = -Math.PI * 0.5; footRing.position.y = 0.14; const ff = new THREE.Mesh(_gLengFlake(), crystalMat); ff.scale.set(2.3, 2.3, 0.6); footRing.add(ff); root.add(footRing);
    return { root, body, leftArm, rightArm, ribbonL, ribbonR, threeBeamsGrp, haloRing, bossFourArrays, footRing, flashMaterials };
  }

  // 精雕 18 節東方仙俠【太一寒霜冰龍】（可動巨顎＋雙叉冰晶龍角＋冰晶長龍鬚＋四隻龍爪＋極光冰翼＋冰鳳尾羽！）
  function createIceDragonMesh(scale = 1.0) {
    const root = new THREE.Group();
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x72dcff, emissive: 0x1678b8, emissiveIntensity: 0.72, roughness: 0.15, metalness: 0.52 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe6fbff, emissive: 0x52c8ff, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.35 });
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0xd8fcff, emissive: 0x67e8f9, emissiveIntensity: 1.05, roughness: 0.06, metalness: 0.42, transparent: true, opacity: 0.94 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const wingMat = new THREE.MeshBasicMaterial({ color: 0x9ef6ff, transparent: true, opacity: 0.56, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const auraMat = new THREE.MeshBasicMaterial({ color: 0x45c8ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

    // 1. 威嚴精雕龍首（可動下顎＋上下利齒＋雙分叉鹿角冰龍角＋雙長龍鬚＋頸鬃冰棘！）
    const headGrp = new THREE.Group();
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.85, 3.2), scaleMat);
    cranium.position.set(0, 0.35, -0.4);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 3.2), scaleMat);
    snout.position.set(0, 0.05, 2.25);
    const browRidge = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.45, 1.4), crystalMat);
    browRidge.position.set(0, 1.15, 0.6);

    const jaw = new THREE.Group();
    jaw.position.set(0, -0.55, -0.2);
    jaw.rotation.x = 0.38;
    const jawBone = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.85, 4.4), bellyMat);
    jawBone.position.set(0, -0.35, 2.0);
    jaw.add(jawBone);
    for (let tf = 0; tf < 4; tf++) {
      for (const side of [-1, 1]) {
        const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.82, 4), crystalMat);
        lFang.position.set(side * 0.82, 0.22, 1.2 + tf * 0.85);
        jaw.add(lFang);
      }
    }

    const throatGlow = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), new THREE.MeshBasicMaterial({ color: 0xd8fcff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }));
    throatGlow.position.set(0, -0.15, 1.15);

    for (const side of [-1, 1]) {
      // 主龍角＋分叉副角
      const hornMain = new THREE.Mesh(new THREE.ConeGeometry(0.36, 4.8, 6), crystalMat);
      hornMain.position.set(side * 1.18, 2.15, -1.75); hornMain.rotation.x = -0.95; hornMain.rotation.z = -side * 0.28;
      const hornBranch = new THREE.Mesh(new THREE.ConeGeometry(0.2, 2.2, 5), crystalMat);
      hornBranch.position.set(side * 1.65, 2.55, -2.05); hornBranch.rotation.x = -0.65; hornBranch.rotation.z = -side * 0.72;
      // 熾白極寒龍瞳
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), eyeMat);
      eye.position.set(side * 1.32, 0.65, 0.82);
      // 上顎利齒
      for (let uf = 0; uf < 4; uf++) {
        const uFang = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 4), crystalMat);
        uFang.position.set(side * 0.92, -0.78, 1.1 + uf * 0.82); uFang.rotation.x = Math.PI;
        headGrp.add(uFang);
      }
      // 飄逸冰晶長龍鬚
      const whisk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 5.4, 6), crystalMat);
      whisk.position.set(side * 2.15, -0.35, 1.65); whisk.rotation.z = side * 1.05; whisk.rotation.x = -0.65;
      // 頰側寒霜鬃棘
      for (let m = 0; m < 3; m++) {
        const mane = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.3, 4), crystalMat);
        mane.position.set(side * (1.55 + m * 0.15), 0.35 - m * 0.55, -1.2 - m * 0.45);
        mane.rotation.z = -side * 1.15; mane.rotation.x = -0.4;
        headGrp.add(mane);
      }
      headGrp.add(hornMain, hornBranch, eye, whisk);
    }
    headGrp.add(cranium, snout, browRidge, jaw, throatGlow);
    root.add(headGrp);

    // 2. 18 節蜿蜒龍軀＋背脊菱面冰棘＋雙對極光冰翼＋四隻關節三趾冰龍爪＋冰鳳尾羽！
    const segments = [];
    for (let i = 0; i < 18; i++) {
      const seg = new THREE.Group();
      const t = i / 17;
      const r = 1.85 * (1 - t * 0.72);
      const bodySeg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, 2.35, 10), scaleMat);
      bodySeg.rotation.x = Math.PI * 0.5;
      const bellyPlate = new THREE.Mesh(new THREE.BoxGeometry(r * 1.2, r * 0.45, 2.1), bellyMat);
      bellyPlate.position.y = -r * 0.78;
      const ridgeRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.12 * (1 - t * 0.5), 6, 12), crystalMat);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.36 * (1 - t * 0.45), 2.8 * (1 - t * 0.38), 4), crystalMat);
      fin.position.set(0, r + 0.95 * (1 - t * 0.35), 0); fin.rotation.x = -0.45;
      seg.add(bodySeg, bellyPlate, ridgeRing, fin);

      // 肩部展開巨大半透明極光冰翼（第 3 節）
      if (i === 3) {
        for (const side of [-1, 1]) {
          const wGrp = new THREE.Group();
          wGrp.position.set(side * r, 0.6, 0);
          for (let wf = 0; wf < 3; wf++) {
            const feather = new THREE.Mesh(new THREE.PlaneGeometry(5.6 - wf * 1.1, 1.85), wingMat);
            feather.position.set(side * (2.8 - wf * 0.4), 1.4 - wf * 0.7, -wf * 0.95);
            feather.rotation.y = side * -0.35; feather.rotation.z = side * (0.42 - wf * 0.18);
            wGrp.add(feather);
          }
          seg.add(wGrp);
        }
      }
      // 前後四隻三趾冰晶龍爪（第 3、9 節）
      if (i === 3 || i === 9) {
        for (const side of [-1, 1]) {
          const leg = new THREE.Group();
          leg.position.set(side * (r + 0.45), -0.65, 0);
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 2.4, 6), scaleMat);
          arm.position.set(side * 0.55, -0.95, 0.35); arm.rotation.z = side * 0.55; arm.rotation.x = 0.35;
          leg.add(arm);
          for (let cl = -1; cl <= 1; cl++) {
            const talon = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.35, 4), crystalMat);
            talon.position.set(side * 1.15 + cl * 0.28, -2.15, 0.95); talon.rotation.x = 0.72;
            leg.add(talon);
          }
          seg.add(leg);
        }
      }
      // 尾端冰鳳扇形晶羽（最後一節）
      if (i === 17) {
        for (let tf = -2; tf <= 2; tf++) {
          const plume = new THREE.Mesh(new THREE.ConeGeometry(0.32, 4.2 - Math.abs(tf) * 0.65, 4), crystalMat);
          plume.position.set(tf * 0.55, 0.25, -2.2);
          plume.rotation.x = -Math.PI * 0.5; plume.rotation.z = -tf * 0.24;
          seg.add(plume);
        }
      }
      seg.position.set(0, 0, -2.35 - i * 2.05);
      root.add(seg);
      segments.push(seg);
    }

    const frostAura = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 1.4, 38, 12, 1, true), auraMat);
    frostAura.rotation.x = Math.PI * 0.5; frostAura.position.z = -18;
    root.add(frostAura);
    root.scale.setScalar(scale);
    root.userData = { headGrp, jaw, segments };
    return root;
  }

  // 【冰河時代】高精細裂冰星陣擴散冰原＋24 根環形破土冰脊（深冰藍柔光，絕不刺眼！）
  function createIceAgeSheetMesh() {
    const grp = new THREE.Group();
    const runeDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 44),
      new THREE.MeshBasicMaterial({ map: _getTaiyiFrostRuneTex(), transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false })
    );
    runeDisc.rotation.x = -Math.PI * 0.5;
    const solidSheet = new THREE.Mesh(
      new THREE.CircleGeometry(0.98, 40),
      new THREE.MeshLambertMaterial({ color: 0x1b5c8a, transparent: true, opacity: 0.32, depthWrite: false })
    );
    solidSheet.rotation.x = -Math.PI * 0.5; solidSheet.position.y = -0.004;
    const rimRing = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1.02, 44),
      new THREE.MeshBasicMaterial({ color: 0x56c8f5, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false })
    );
    rimRing.rotation.x = -Math.PI * 0.5; rimRing.position.y = 0.005;
    grp.add(runeDisc, solidSheet, rimRing);
    const spGeo = new THREE.ConeGeometry(0.055, 0.24, 4);
    const spMat = new THREE.MeshStandardMaterial({ color: 0xc2fbff, emissive: 0x38bdf8, emissiveIntensity: 0.85, roughness: 0.1, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const sp = new THREE.Mesh(spGeo, spMat);
      sp.position.set(Math.cos(a) * 0.95, 0.09, Math.sin(a) * 0.95);
      sp.rotation.z = Math.cos(a) * -0.32;
      sp.rotation.x = Math.sin(a) * 0.32;
      grp.add(sp);
    }
    return grp;
  }

  // 50×50 公尺超巨型精雕冰川巨堡（頂部聳立冰峰＋25 根底端倒垂巨冰錐＋太一冰印＋下墜極寒氣旋！）
  function createGiantIceBlockMesh() {
    const grp = new THREE.Group();
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x9ef4ff,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.6,
      roughness: 0.1,
      metalness: 0.38,
      transparent: true,
      opacity: 0.88
    });
    const darkIceMat = new THREE.MeshStandardMaterial({ color: 0x2277aa, emissive: 0x0c4a73, emissiveIntensity: 0.45, roughness: 0.16, metalness: 0.42, transparent: true, opacity: 0.9 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.38, depthWrite: false });
    const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(50, 24, 50), iceMat);
    const innerCore = new THREE.Mesh(new THREE.BoxGeometry(38, 16, 38), coreMat);
    const bevelRim = new THREE.Mesh(new THREE.BoxGeometry(52.2, 6.0, 52.2), darkIceMat);
    bevelRim.position.y = 4.0;
    const edgeFrame = new THREE.Mesh(new THREE.BoxGeometry(50.8, 24.6, 50.8), new THREE.MeshBasicMaterial({ color: 0xd8fcff, wireframe: true, transparent: true, opacity: 0.48 }));
    const topSeal = createTaiyiFrostPortalMesh(22.0);
    topSeal.rotation.x = -Math.PI * 0.5; topSeal.position.y = 12.6;
    const fallCone = new THREE.Mesh(
      new THREE.ConeGeometry(34, 48, 16, 1, true),
      new THREE.MeshBasicMaterial({ map: _getFrostWindStreakTex(), color: 0x7dd3fc, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
    );
    fallCone.position.y = 32;
    grp.add(mainBlock, innerCore, bevelRim, edgeFrame, topSeal, fallCone);

    // 頂部聳立 9 座冰川晶峰＋底部 25 根倒垂巨冰錐！
    const peakGeo = new THREE.ConeGeometry(6.5, 18, 5);
    for (let px = -1; px <= 1; px++) {
      for (let pz = -1; pz <= 1; pz++) {
        const pk = new THREE.Mesh(peakGeo, (px === 0 && pz === 0) ? iceMat : darkIceMat);
        pk.position.set(px * 15, 19 + (px === 0 && pz === 0 ? 5 : 0), pz * 15);
        pk.scale.setScalar(px === 0 && pz === 0 ? 1.35 : 0.85);
        grp.add(pk);
      }
    }
    const icicleGeo = new THREE.ConeGeometry(2.4, 12.5, 5);
    for (let ix = -2; ix <= 2; ix++) {
      for (let iz = -2; iz <= 2; iz++) {
        const ic = new THREE.Mesh(icicleGeo, iceMat);
        ic.position.set(ix * 10.5, -17.5 - ((Math.abs(ix) + Math.abs(iz)) % 2) * 2.5, iz * 10.5);
        ic.rotation.x = Math.PI;
        grp.add(ic);
      }
    }
    return grp;
  }

  // 💥🧊 50×50m【大冰塊砸落巨型冰爆特效】（擴散冰爆衝擊罩＋三層冰晶衝擊環＋16座爆裂冰柱＋32塊噴飛巨冰塊＋48m冰霧菇柱！）
  function createGiantIceBlockExplosionMesh() {
    const grp = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(16, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
    );
    const innerDome = new THREE.Mesh(
      new THREE.SphereGeometry(11, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x9ef6ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    const mistPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(12, 22, 48, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false })
    );
    mistPillar.position.y = 24;

    const rings = [];
    const ringColors = [0x9ef6ff, 0x38bdf8, 0x0ea5e9];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(18 + i * 5, 1.4 - i * 0.25, 8, 36),
        new THREE.MeshBasicMaterial({ color: ringColors[i], transparent: true, opacity: 0.85, depthWrite: false })
      );
      r.rotation.x = Math.PI * 0.5 + (i - 1) * 0.18;
      r.position.y = 1.8 + i * 3.2;
      grp.add(r);
      rings.push(r);
    }

    const pillars = [];
    const pilGeo = new THREE.ConeGeometry(2.6, 22, 5);
    const pilMat = new THREE.MeshStandardMaterial({ color: 0x8ef2ff, emissive: 0x0e7490, emissiveIntensity: 0.55, roughness: 0.14, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const p = new THREE.Mesh(pilGeo, pilMat);
      p.position.set(Math.cos(a) * 18, 8, Math.sin(a) * 18);
      p.rotation.z = Math.cos(a) * -0.52;
      p.rotation.x = Math.sin(a) * 0.52;
      grp.add(p);
      pillars.push(p);
    }

    const chunks = [];
    const chkGeo = new THREE.DodecahedronGeometry(2.6, 0);
    const chkMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x1680b8, emissiveIntensity: 0.5, roughness: 0.12 });
    for (let i = 0; i < 32; i++) {
      const ch = new THREE.Mesh(chkGeo, chkMat);
      const a = (i / 32) * Math.PI * 2 + (i % 3) * 0.15;
      const spd = 22 + (i % 5) * 11;
      const vy = 16 + (i % 4) * 10;
      ch.scale.setScalar(0.65 + (i % 4) * 0.32);
      ch.position.set(Math.cos(a) * 8, 3, Math.sin(a) * 8);
      grp.add(ch);
      chunks.push({ mesh: ch, vx: Math.cos(a) * spd, vy, vz: Math.sin(a) * spd });
    }

    grp.add(dome, innerDome, mistPillar);
    grp.userData = { dome, innerDome, mistPillar, rings, pillars, chunks };
    return grp;
  }

  // 巨型精雕太一極冰聖劍（十劍天降）與彎月冰劍氣（普攻）
  function createIceSwordProjMesh(isGiant = false) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xbaf8ff, emissive: 0x38bdf8, emissiveIntensity: 0.95, roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.94 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xe6fbff, emissive: 0x0ea5e9, emissiveIntensity: 0.68, roughness: 0.14, metalness: 0.85 });
    const core = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const auraMat = new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    if (!isGiant) {
      // 普攻：彎月極寒冰劍氣弧刃（鋒利凸刃朝前斬向玩家、凹面朝冷無霜自己！）
      const arcOuter = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.75, 22, 1, -0.85, 1.7), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      const arcCore = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.35, 22, 1, -0.75, 1.5), new THREE.MeshBasicMaterial({ color: 0xe0fbff, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false }));
      arcOuter.rotation.z = Math.PI * 0.5; arcCore.rotation.z = Math.PI * 0.5;
      grp.add(arcOuter, arcCore);
      return grp;
    }
    const s = 2.85;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.48 * s, 4.9 * s, 0.18 * s), mat);
    blade.position.y = 2.45 * s;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.38 * s, 1.45 * s, 4), mat);
    tip.position.y = 5.45 * s; tip.rotation.y = Math.PI * 0.25;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 4.7 * s, 0.24 * s), core);
    spine.position.y = 2.45 * s;
    const guardL = new THREE.Mesh(new THREE.ConeGeometry(0.24 * s, 1.35 * s, 4), trim);
    guardL.position.set(-0.68 * s, 0.15 * s, 0); guardL.rotation.z = 1.15;
    const guardR = new THREE.Mesh(new THREE.ConeGeometry(0.24 * s, 1.35 * s, 4), trim);
    guardR.position.set(0.68 * s, 0.15 * s, 0); guardR.rotation.z = -1.15;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34 * s, 0), core);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.15 * s, 1.2 * s, 8), trim);
    grip.position.y = -0.65 * s;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 * s, 0), mat);
    pommel.position.y = -1.35 * s;
    const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * s, 0.58 * s, 5.8 * s, 10, 1, true), auraMat);
    aura.position.y = 2.6 * s;
    grp.add(blade, tip, spine, guardL, guardR, gem, grip, pommel, aura);
    return grp;
  }

  // 【冰凍光】捲動極寒光流紋理＋雪花砲口星陣＋4 道螺旋寒霜環！
  function createFrostBeamMesh() {
    const grp = new THREE.Group();
    const len = 115;
    const outerTex = _getFrostWindStreakTex().clone();
    outerTex.wrapS = outerTex.wrapT = THREE.RepeatWrapping;
    outerTex.repeat.set(4, 2);
    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 4.2, len, 16, 1, true),
      new THREE.MeshBasicMaterial({ map: outerTex, color: 0x38bdf8, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    outer.rotation.x = Math.PI * 0.5; outer.position.z = len * 0.5;
    const mid = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 2.4, len, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    mid.rotation.x = Math.PI * 0.5; mid.position.z = len * 0.5;
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.92, len, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    core.rotation.x = Math.PI * 0.5; core.position.z = len * 0.5;
    const muzzle = createTaiyiFrostPortalMesh(4.2);
    const beamRings = [];
    for (let r = 0; r < 5; r++) {
      const br = new THREE.Mesh(
        new THREE.TorusGeometry(3.2 + (r % 2) * 0.6, 0.22, 6, 24),
        new THREE.MeshBasicMaterial({ color: 0xc8fbff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      br.position.z = 8 + r * 18;
      grp.add(br);
      beamRings.push(br);
    }
    grp.add(outer, mid, core, muzzle);
    grp.userData = { outer, outerTex, mid, core, muzzle, beamRings };
    return grp;
  }

  // 【冰氣】48 公尺寬彎弧極寒暴雪風牆（捲動風雪流光＋24 根飛射冰針＋上下寒霧旋流！）
  function createFrostGaleWallMesh() {
    const grp = new THREE.Group();
    const galeTex = _getFrostWindStreakTex().clone();
    galeTex.wrapS = galeTex.wrapT = THREE.RepeatWrapping;
    galeTex.repeat.set(4, 1);
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 14),
      new THREE.MeshBasicMaterial({ map: galeTex, color: 0x9ef6ff, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    wall.position.y = 6.8;
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 11),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    backWall.position.set(0, 5.5, -1.6);
    const coreLine = new THREE.Mesh(
      new THREE.BoxGeometry(50, 1.35, 2.8),
      new THREE.MeshBasicMaterial({ color: 0xf0fdff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    coreLine.position.y = 4.2;
    const baseMist = new THREE.Mesh(
      new THREE.BoxGeometry(50, 2.2, 5.5),
      new THREE.MeshBasicMaterial({ color: 0xbaf8ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    baseMist.position.y = 1.1;
    grp.add(wall, backWall, coreLine, baseMist);
    const shardGeo = new THREE.ConeGeometry(0.65, 5.8, 4);
    const shardMat = new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 24; i++) {
      const sh = new THREE.Mesh(shardGeo, shardMat);
      sh.rotation.x = Math.PI * 0.5;
      sh.position.set(-23 + i * 2.0, 1.5 + (i % 5) * 2.3, (i % 2 === 0 ? 1.2 : -0.6));
      grp.add(sh);
    }
    grp.userData = { galeTex };
    return grp;
  }

  // 多簇菱面極寒冰晶尖刺（主刺＋三側副晶刺＋發光霜環底座）
  function createIceSpikeMesh(scale = 1.0) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xb8f8ff, emissive: 0x22b8f0, emissiveIntensity: 0.9, roughness: 0.08, metalness: 0.42, transparent: true, opacity: 0.94 });
    const core = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.68 * scale, 4.6 * scale, 5), mat);
    cone.position.y = 2.3 * scale;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.28 * scale, 3.9 * scale, 4), core);
    inner.position.y = 2.15 * scale;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const side = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 2.2 * scale, 4), mat);
      side.position.set(Math.cos(a) * 0.42 * scale, 1.0 * scale, Math.sin(a) * 0.42 * scale);
      side.rotation.z = Math.cos(a) * -0.35;
      side.rotation.x = Math.sin(a) * 0.35;
      grp.add(side);
    }
    grp.add(cone, inner);
    return grp;
  }

  function createPlayerIceFreezeBlockMesh() {
    const grp = new THREE.Group();
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xa5f3fc, emissive: 0x38bdf8, emissiveIntensity: 0.72, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.6 });
    const block = new THREE.Mesh(new THREE.OctahedronGeometry(1.85, 0), iceMat);
    block.scale.set(0.98, 1.62, 0.98);
    block.position.y = 1.7;
    const wire = new THREE.Mesh(new THREE.OctahedronGeometry(1.94, 0), new THREE.MeshBasicMaterial({ color: 0xf0fdff, wireframe: true, transparent: true, opacity: 0.78 }));
    wire.scale.set(0.98, 1.62, 0.98);
    wire.position.y = 1.7;
    const baseSeal = createTaiyiFrostPortalMesh(2.2);
    baseSeal.rotation.x = -Math.PI * 0.5; baseSeal.position.y = 0.12;
    grp.add(block, wire, baseSeal);
    return grp;
  }



  // ==========================================================================
  // 第四章：萬妖山脈・迷霧沼澤【迷霧小妖】＆ AAA 10 公尺高雙持龍翼劍魔【沼澤毒蛟】全套精雕模型！
  // ==========================================================================
  let _dragonWingTexCache = null;
  function _getDragonWingTex() {
    if (_dragonWingTexCache) return _dragonWingTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, '#0c241b'); bg.addColorStop(0.55, '#194a34'); bg.addColorStop(1, '#2a163d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
    // 龍翼血管與幽綠毒脈紋理
    for (let i = 0; i < 18; i++) {
      g.strokeStyle = i % 3 === 0 ? 'rgba(68, 255, 146, 0.52)' : 'rgba(20, 82, 54, 0.65)';
      g.lineWidth = i % 3 === 0 ? 4 : 2.5;
      g.beginPath(); g.moveTo(0, i * 28); g.quadraticCurveTo(220, i * 26 + 40, 512, i * 32 - 30); g.stroke();
    }
    _dragonWingTexCache = new THREE.CanvasTexture(c);
    return _dragonWingTexCache;
  }

  let _swampFlameTexCache = null;
  function _getSwampFlameTex() {
    if (_swampFlameTexCache) return _swampFlameTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * 256;
      const gr = g.createLinearGradient(x, 256, x, 0);
      gr.addColorStop(0, 'rgba(255, 224, 92, 0.95)');
      gr.addColorStop(0.42, 'rgba(255, 92, 24, 0.85)');
      gr.addColorStop(0.82, 'rgba(180, 28, 12, 0.45)');
      gr.addColorStop(1, 'rgba(120, 12, 8, 0)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x - 10, 256);
      g.quadraticCurveTo(x + (i % 2 === 0 ? 18 : -18), 130, x, 10 + (i % 4) * 24);
      g.quadraticCurveTo(x + (i % 2 === 0 ? -10 : 12), 140, x + 12, 256);
      g.closePath();
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    _swampFlameTexCache = tex;
    return tex;
  }

  // 精雕【迷霧小妖】（佝僂狂暴沼澤妖鬼：雙彎角、獠牙、骨甲護肩、脊刺、鋸齒骨刃！）
  function createSwampMinorDemonMesh() {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x264430, roughness: 0.78 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.82 });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xd2cbb0, roughness: 0.55 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xb8ff3b });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 1.18, 8), skinMat);
    torso.position.set(0, 1.52, 0.08); torso.rotation.x = 0.16;
    const chestBelt = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.58), armorMat);
    chestBelt.position.set(0, 1.56, 0.08); chestBelt.rotation.z = 0.35;
    const loin = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.85, 7, 1, true), armorMat);
    loin.position.y = 0.92;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), skinMat);
    head.scale.set(0.95, 0.9, 1.15); head.position.set(0, 2.38, 0.24);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.38), skinMat);
    jaw.position.set(0, 2.16, 0.42);
    for (let sp = 0; sp < 3; sp++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 4), boneMat);
      spine.position.set(0, 1.98 - sp * 0.36, -0.32); spine.rotation.x = -1.05;
      root.add(spine);
    }
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.78, 5), boneMat);
      horn.position.set(side * 0.3, 2.78, 0.12); horn.rotation.z = -side * 0.52; horn.rotation.x = -0.3;
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 4), boneMat);
      tusk.position.set(side * 0.16, 2.26, 0.62); tusk.rotation.x = 0.3;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 6, 6), eyeMat);
      eye.position.set(side * 0.17, 2.45, 0.58);
      const paul = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), boneMat);
      paul.position.set(side * 0.62, 2.02, 0.05);
      root.add(horn, tusk, eye, paul);
    }
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.98, 7), skinMat); legL.position.set(-0.26, 0.49, 0);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.98, 7), skinMat); legR.position.set(0.26, 0.49, 0);
    const armL = new THREE.Group(); armL.position.set(-0.62, 1.98, 0.08);
    const armLM = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.98, 6), skinMat); armLM.position.y = -0.46; armL.add(armLM);
    const armR = new THREE.Group(); armR.position.set(0.62, 1.98, 0.08);
    const armRM = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.98, 6), skinMat); armRM.position.y = -0.46;
    const cleaver = new THREE.Group(); cleaver.position.set(0, -0.88, 0.32); cleaver.rotation.x = Math.PI * 0.36;
    const cBlade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.45, 0.42), boneMat); cBlade.position.y = 0.6;
    const cEdge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.35, 0.12), eyeMat); cEdge.position.set(0, 0.6, 0.24);
    cleaver.add(cBlade, cEdge);
    armR.add(armRM, cleaver);
    root.add(torso, chestBelt, loin, head, jaw, legL, legR, armL, armR);
    return { root, legL, legR, armL, armR };
  }

  // AAA 精雕【沼澤毒蛟】：高度 10 公尺！雙手持 10.5m 鋸齒龍骨巨劍、背後展開 22m 翼展真・鋸齒蝙蝠龍翼的暗黑仙俠龍騎士！
  function createSwampDragonBossMesh() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const flashMaterials = [];
    const track = (mat) => {
      flashMaterials.push({ mat, baseEmissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0), baseIntensity: mat.emissiveIntensity || 0 });
      return mat;
    };

    const scaleArmorMat = track(new THREE.MeshStandardMaterial({ color: 0x16382b, emissive: 0x0b2a1e, emissiveIntensity: 0.48, roughness: 0.3, metalness: 0.68 }));
    const obsidianMat = track(new THREE.MeshStandardMaterial({ color: 0x0e1918, emissive: 0x132b22, emissiveIntensity: 0.38, roughness: 0.36, metalness: 0.78 }));
    const venomGlowMat = track(new THREE.MeshStandardMaterial({ color: 0x39ff88, emissive: 0x1ee672, emissiveIntensity: 0.96, roughness: 0.12, metalness: 0.38 }));
    const goldTrimMat = track(new THREE.MeshStandardMaterial({ color: 0xe2b34c, emissive: 0x73490a, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.88 }));
    const wingMemMat = new THREE.MeshStandardMaterial({ map: _getDragonWingTex(), color: 0x38a872, emissive: 0x134a2e, emissiveIntensity: 0.52, roughness: 0.42, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
    const auraMat = new THREE.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });

    // 1. 龍鱗重甲雙腿與龍爪戰靴 (y: 0 .. 4.1m)
    const legL = new THREE.Group(); legL.position.set(-1.15, 4.1, 0);
    const legR = new THREE.Group(); legR.position.set(1.15, 4.1, 0);
    for (const lg of [legL, legR]) {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.56, 2.25, 10), scaleArmorMat); thigh.position.y = -1.12;
      const thighPlate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.65, 0.42), obsidianMat); thighPlate.position.set(0, -1.05, 0.48);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 2.05, 10), obsidianMat); shin.position.y = -3.05;
      const kneeGuard = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), goldTrimMat); kneeGuard.position.set(0, -2.05, 0.55);
      const kneeSpike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 4), venomGlowMat); kneeSpike.position.set(0, -1.9, 0.88); kneeSpike.rotation.x = 0.72;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.62, 1.85), obsidianMat); boot.position.set(0, -3.78, 0.35);
      for (let cl = -1; cl <= 1; cl++) {
        const talon = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), goldTrimMat);
        talon.position.set(cl * 0.36, -3.88, 1.38); talon.rotation.x = Math.PI * 0.45;
        lg.add(talon);
      }
      lg.add(thigh, thighPlate, shin, kneeGuard, kneeSpike, boot);
    }
    body.add(legL, legR);

    // 2. 雄壯龍鱗胸甲、六片戰甲裙擺與雙層發光【毒蛟龍心】 (y: 4.1 .. 7.9m)
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.28, 1.38, 12), obsidianMat); waist.position.y = 4.72;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.24, 8, 24), goldTrimMat); belt.rotation.x = Math.PI * 0.5; belt.position.y = 4.45;
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), venomGlowMat); buckle.position.set(0, 4.45, 1.56);
    for (let ts = 0; ts < 6; ts++) {
      const ang = (ts / 6) * Math.PI * 2 + 0.52;
      const tasset = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.15, 0.22), ts % 2 === 0 ? scaleArmorMat : obsidianMat);
      tasset.position.set(Math.cos(ang) * 1.48, 3.45, Math.sin(ang) * 1.48);
      tasset.rotation.y = -ang + Math.PI * 0.5;
      tasset.rotation.x = -0.22;
      body.add(tasset);
    }
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 1.52, 2.75, 12), scaleArmorMat); chest.position.y = 6.55;
    for (let rib = 0; rib < 3; rib++) {
      const rp = new THREE.Mesh(new THREE.TorusGeometry(1.85 - rib * 0.14, 0.14, 6, 18, Math.PI), obsidianMat);
      rp.rotation.x = Math.PI * 0.5; rp.position.set(0, 7.25 - rib * 0.62, 0.35);
      body.add(rp);
    }
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), venomGlowMat); chestCore.position.set(0, 6.65, 1.85);
    const chestHalo = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 6, 20), goldTrimMat); chestHalo.position.set(0, 6.65, 1.82);
    body.add(waist, belt, buckle, chest, chestCore, chestHalo);

    // 雙肩三層疊加【展翼龍鱗巨肩甲】
    for (const side of [-1, 1]) {
      const shGrp = new THREE.Group(); shGrp.position.set(side * 2.38, 7.65, 0);
      for (let tier = 0; tier < 3; tier++) {
        const plate = new THREE.Mesh(new THREE.ConeGeometry(0.82 - tier * 0.14, 1.85 + tier * 0.38, 5), tier === 1 ? obsidianMat : scaleArmorMat);
        plate.position.set(side * (0.28 + tier * 0.34), 0.35 - tier * 0.35, -tier * 0.1);
        plate.rotation.z = -side * (0.95 + tier * 0.25);
        shGrp.add(plate);
      }
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 5), venomGlowMat);
      sp.position.set(side * 0.65, 1.35, 0.15); sp.rotation.z = -side * 0.42;
      shGrp.add(sp);
      body.add(shGrp);
    }

    // 3. 精雕威嚴【龍角戰首】（雙分叉彎龍角直達 10.0 公尺高度、獠牙龍顎、熾金龍瞳！）
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.85, 0.92, 10), obsidianMat); neck.position.y = 8.05;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), scaleArmorMat); head.scale.set(0.95, 1.08, 1.2); head.position.set(0, 8.85, 0.22);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.58, 1.25), obsidianMat); snout.position.set(0, 8.65, 1.05);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.36, 1.05), scaleArmorMat); lowerJaw.position.set(0, 8.26, 0.98); lowerJaw.rotation.x = 0.18;
    const crownCrest = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 4), venomGlowMat); crownCrest.position.set(0, 9.75, -0.08); crownCrest.rotation.x = -0.35;
    for (const side of [-1, 1]) {
      const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.45, 6), goldTrimMat);
      hornBase.position.set(side * 0.78, 9.72, -0.45); hornBase.rotation.x = -0.65; hornBase.rotation.z = -side * 0.42;
      const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.55, 5), venomGlowMat);
      hornTip.position.set(side * 1.42, 10.2, -1.25); hornTip.rotation.x = -0.32; hornTip.rotation.z = -side * 0.22;
      const cheekSpine = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.25, 4), obsidianMat);
      cheekSpine.position.set(side * 0.96, 8.55, 0.22); cheekSpine.rotation.z = -side * 1.15;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), eyeMat);
      eye.position.set(side * 0.45, 8.98, 0.96);
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), goldTrimMat);
      fang.position.set(side * 0.36, 8.38, 1.48); fang.rotation.x = Math.PI;
      body.add(hornBase, hornTip, cheekSpine, eye, fang);
    }
    body.add(neck, head, snout, lowerJaw, crownCrest);

    // 4. 22 公尺翼展【真・鋸齒蝙蝠龍翼】（ShapeGeometry 弧形翼膜＋5 根放射狀骨翼指＋翼尖利爪！）
    const buildDragonWing = (side) => {
      const wGrp = new THREE.Group();
      wGrp.position.set(side * 1.15, 7.25, -1.35);
      // 翼膜輪廓（真實三連弧形蝙蝠龍翼邊緣！）
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.lineTo(side * 4.4, 3.8);
      sh.lineTo(side * 10.6, 5.2);
      sh.quadraticCurveTo(side * 9.2, 1.8, side * 8.4, -0.4);
      sh.quadraticCurveTo(side * 6.4, 0.8, side * 5.2, -2.2);
      sh.quadraticCurveTo(side * 2.8, -0.8, side * 1.4, -3.2);
      sh.closePath();
      const memMesh = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), wingMemMat);
      memMesh.position.z = -0.35;
      memMesh.rotation.y = -side * 0.22;
      wGrp.add(memMesh);

      // 主臂骨＋肘部翼爪＋4 根放射狀翼指骨
      const upperBone = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 5.8, 7), obsidianMat);
      upperBone.position.set(side * 2.2, 1.9, -0.3); upperBone.rotation.z = -side * 0.85;
      const foreBone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 6.4, 7), obsidianMat);
      foreBone.position.set(side * 7.5, 4.5, -1.0); foreBone.rotation.z = -side * 1.35;
      const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.85, 5), goldTrimMat);
      thumbClaw.position.set(side * 4.4, 4.4, -0.5); thumbClaw.rotation.z = -side * 0.25;
      wGrp.add(upperBone, foreBone, thumbClaw);

      const fingerEnds = [
        [side * 10.6, 5.2], [side * 8.4, -0.4], [side * 5.2, -2.2], [side * 1.4, -3.2]
      ];
      fingerEnds.forEach(([fx, fy]) => {
        const dx = fx - side * 4.4, dy = fy - 3.8;
        const len = Math.hypot(dx, dy);
        const fBone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, len, 6), obsidianMat);
        fBone.position.set(side * 4.4 + dx * 0.5, 3.8 + dy * 0.5, -0.42);
        fBone.rotation.z = Math.atan2(dy, dx) - Math.PI * 0.5;
        wGrp.add(fBone);
      });
      return wGrp;
    };
    const wingL = buildDragonWing(-1);
    const wingR = buildDragonWing(1);
    body.add(wingL, wingR);

    // 5. 10 節可動棘刺毒龍尾（尾端帶發光毒矢尾刃！）
    const tail = new THREE.Group();
    tail.position.set(0, 4.1, -1.35);
    const tailSegments = [];
    for (let t = 0; t < 10; t++) {
      const sg = new THREE.Group();
      const frac = t / 9;
      const r = 0.72 * (1 - frac * 0.75);
      const ts = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, 1.25, 8), t % 2 === 0 ? scaleArmorMat : obsidianMat);
      ts.rotation.x = Math.PI * 0.45;
      const tSpike = new THREE.Mesh(new THREE.ConeGeometry(0.18 * (1 - frac * 0.4), 0.95 * (1 - frac * 0.3), 4), venomGlowMat);
      tSpike.position.set(0, r + 0.35, 0); tSpike.rotation.x = -0.35;
      sg.add(ts, tSpike);
      if (t === 9) {
        const tipBlade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 4), venomGlowMat);
        tipBlade.rotation.x = -Math.PI * 0.5; tipBlade.position.z = -1.2;
        sg.add(tipBlade);
      }
      sg.position.set(0, -t * 0.32, -0.7 - t * 1.05);
      tail.add(sg);
      tailSegments.push(sg);
    }
    body.add(tail);

    // 6. 【雙手持劍】橫斜持於右側（平著、拿在右邊、微斜 17° 上揚＋21° 前傾，雙臂以精準關節緊握劍柄絕不穿模！）
    const swordPivot = new THREE.Group();
    swordPivot.position.set(0, 7.0, 0.35);

    // 精準起訖點連桿輔助函式（以純 Euler 角對齊任意兩點，確保雙臂、手肘、龍爪護手與劍柄 100% 密合！）
    const addDragonLimb = (p1, p2, rTop, rBot, mat) => {
      const dx = p2[0] - p1[0], dy = p2[1] - p1[1], dz = p2[2] - p1[2];
      const len = Math.hypot(dx, dy, dz) || 0.001;
      const ux = dx / len, uy = dy / len, uz = dz / len;
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 8), mat);
      mesh.position.set((p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5, (p1[2] + p2[2]) * 0.5);
      mesh.rotation.set(Math.atan2(uz, uy), 0, Math.asin(Math.max(-1, Math.min(1, -ux))));
      swordPivot.add(mesh);
      return mesh;
    };

    // 劍身方向向量（平著朝右 +X、微斜向上 16.7°、微向前傾 20.6°，絕不碰觸背後龍翼！）
    // 對應 greatsword.rotation.set(0, -0.36, -1.28) => D = (+0.897, +0.287, +0.337)
    const hiltCenter = [2.05, -0.80, 2.15];
    const bladeDir = [0.897, 0.287, 0.337];
    const handOuter = [
      hiltCenter[0] + bladeDir[0] * 0.58,
      hiltCenter[1] + bladeDir[1] * 0.58,
      hiltCenter[2] + bladeDir[2] * 0.58
    ];
    const handInner = [
      hiltCenter[0] - bladeDir[0] * 0.68,
      hiltCenter[1] - bladeDir[1] * 0.68,
      hiltCenter[2] - bladeDir[2] * 0.68
    ];

    // 右側臂（肩 → 肘 → 靠近護手之上握點）
    const shR = [2.35, 0.60, -0.35], elR = [2.85, -0.10, 0.95];
    addDragonLimb(shR, elR, 0.46, 0.38, scaleArmorMat);
    addDragonLimb(elR, handOuter, 0.36, 0.30, obsidianMat);
    const elbowCapR = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldTrimMat);
    elbowCapR.position.set(elR[0], elR[1], elR[2]);
    const gauntR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), goldTrimMat);
    gauntR.position.set(handOuter[0], handOuter[1], handOuter[2]);
    swordPivot.add(elbowCapR, gauntR);

    // 左側臂（橫越胸前，肩 → 肘 → 靠近劍尾之下握點，完全在胸鎧前方不穿模！）
    const shL = [-2.35, 0.60, -0.35], elL = [-1.20, -0.55, 1.55];
    addDragonLimb(shL, elL, 0.46, 0.38, scaleArmorMat);
    addDragonLimb(elL, handInner, 0.36, 0.30, obsidianMat);
    const elbowCapL = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldTrimMat);
    elbowCapL.position.set(elL[0], elL[1], elL[2]);
    const gauntL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), goldTrimMat);
    gauntL.position.set(handInner[0], handInner[1], handInner[2]);
    swordPivot.add(elbowCapL, gauntL);

    const greatsword = new THREE.Group();
    greatsword.position.set(hiltCenter[0], hiltCenter[1], hiltCenter[2]);
    greatsword.rotation.set(0, -0.36, -1.28);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.4, 8), goldTrimMat);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), venomGlowMat); pommel.position.y = -1.38;
    const guardCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), venomGlowMat); guardCore.position.y = 1.25;
    for (const side of [-1, 1]) {
      const gHorn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.25, 5), goldTrimMat);
      gHorn.position.set(side * 1.15, 1.55, 0); gHorn.rotation.z = -side * 1.18;
      greatsword.add(gHorn);
    }
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.05, 8.2, 0.26), obsidianMat); blade.position.y = 5.4;
    const bladeVein = new THREE.Mesh(new THREE.BoxGeometry(0.34, 7.6, 0.34), venomGlowMat); bladeVein.position.y = 5.4;
    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.2, 4), venomGlowMat); bladeTip.position.y = 10.6; bladeTip.rotation.y = Math.PI * 0.25;
    const bladeAura = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 9.6, 8, 1, true), auraMat); bladeAura.position.y = 5.8;
    for (let t = 0; t < 5; t++) {
      for (const side of [-1, 1]) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 4), goldTrimMat);
        tooth.position.set(side * 0.68, 2.4 + t * 1.45, 0); tooth.rotation.z = -side * 1.25;
        greatsword.add(tooth);
      }
    }
    greatsword.add(hilt, pommel, guardCore, blade, bladeVein, bladeTip, bladeAura);
    swordPivot.add(greatsword);
    body.add(swordPivot);

    return { root, body, legL, legR, wingL, wingR, tail, tailSegments, swordPivot, greatsword, flashMaterials };
  }

  // 【沼澤毒蛟・吐息 100×100 公尺熾金黃星陣預警】（中央 10m 紅金直擊核心 ＋ 外圍 100×100m 耀金爆區！）
  function createSwampBreathWarnMesh(size = 100.0) {
    const grp = new THREE.Group();
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(72, 42, 6, 0.34)'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255, 206, 56, 0.9)'; g.lineWidth = 8; g.strokeRect(8, 8, 496, 496);
    g.strokeStyle = 'rgba(255, 178, 36, 0.46)'; g.lineWidth = 3;
    for (let r = 80; r <= 230; r += 50) { g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke(); }
    const cr = g.createRadialGradient(256, 256, 4, 256, 256, 58);
    cr.addColorStop(0, 'rgba(255, 110, 22, 0.78)'); cr.addColorStop(1, 'rgba(255, 180, 20, 0)');
    g.fillStyle = cr; g.beginPath(); g.arc(256, 256, 58, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255, 232, 92, 0.96)'; g.lineWidth = 5;
    g.beginPath(); g.arc(256, 256, 52, 0, Math.PI * 2); g.stroke();
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.84, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI * 0.5;
    grp.add(disc);
    const beaconGeo = new THREE.ConeGeometry(2.0, 12, 4);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffcf38, transparent: true, opacity: 0.8, depthWrite: false });
    for (const cx of [-1, 1]) {
      for (const cz of [-1, 1]) {
        const b = new THREE.Mesh(beaconGeo, beaconMat);
        b.position.set(cx * size * 0.48, 6.0, cz * size * 0.48);
        grp.add(b);
      }
    }
    return grp;
  }

  // 【沼澤毒蛟・吐息】直徑 10 公尺巨型熾金黃太陽等離子能量球！
  function createSwampBreathOrbMesh() {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(3.8, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff6b8 }));
    const mid = new THREE.Mesh(
      new THREE.SphereGeometry(5.0, 22, 16),
      new THREE.MeshStandardMaterial({ color: 0xffc424, emissive: 0xff9500, emissiveIntensity: 1.15, transparent: true, opacity: 0.82, roughness: 0.16 })
    );
    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(5.45, 1),
      new THREE.MeshBasicMaterial({ color: 0xffe46b, wireframe: true, transparent: true, opacity: 0.72, depthWrite: false })
    );
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.46, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffb71b, transparent: true, opacity: 0.9, depthWrite: false }));
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.36, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.85, depthWrite: false }));
    ring2.rotation.x = Math.PI * 0.5;
    const ring3 = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.28, 8, 36), new THREE.MeshBasicMaterial({ color: 0xff7718, transparent: true, opacity: 0.78, depthWrite: false }));
    ring3.rotation.y = Math.PI * 0.45;
    grp.add(core, mid, wire, ring1, ring2, ring3);
    grp.userData = { core, mid, wire, ring1, ring2, ring3 };
    return grp;
  }

  // 💥💛 【吐息落地 100×100 公尺熾金黃核爆級大爆炸特效】（耀金衝擊罩＋三環金炎震波＋64m 黃金蘑菇雲柱＋36 塊噴飛熔金巨岩！）
  function createSwampBreathExplosionMesh() {
    const grp = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(24, 22, 16), new THREE.MeshBasicMaterial({ color: 0xffbe24, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false }));
    const innerDome = new THREE.Mesh(new THREE.SphereGeometry(16, 18, 14), new THREE.MeshBasicMaterial({ color: 0xfff099, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false }));
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(16, 30, 64, 16, 1, true), new THREE.MeshBasicMaterial({ map: _getSwampFlameTex(), color: 0xffcf38, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }));
    pillar.position.y = 32;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(32, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffa818, transparent: true, opacity: 0.64, depthWrite: false }));
    cap.scale.set(1.35, 0.55, 1.35); cap.position.y = 62;
    const rings = [];
    const cols = [0xfff099, 0xffc82b, 0xff7e14];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(26 + i * 9, 2.0 - i * 0.3, 8, 40), new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.9, depthWrite: false }));
      r.rotation.x = Math.PI * 0.5 + (i - 1) * 0.16; r.position.y = 2.0 + i * 4.0;
      grp.add(r); rings.push(r);
    }
    const chunks = [];
    const chGeo = new THREE.DodecahedronGeometry(3.0, 0);
    const chMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xff8c00, emissiveIntensity: 0.9 });
    for (let i = 0; i < 36; i++) {
      const ch = new THREE.Mesh(chGeo, chMat);
      const a = (i / 36) * Math.PI * 2;
      const spd = 28 + (i % 6) * 13;
      const vy = 18 + (i % 5) * 10;
      ch.position.set(Math.cos(a) * 10, 3, Math.sin(a) * 10);
      grp.add(ch); chunks.push({ mesh: ch, vx: Math.cos(a) * spd, vy, vz: Math.sin(a) * spd });
    }
    grp.add(dome, innerDome, pillar, cap);
    grp.userData = { dome, innerDome, pillar, cap, rings, chunks };
    return grp;
  }

  // 【沼澤毒蛟・30連巨型鋸齒毒炎彎月劍氣】（鋒利凸弧朝前、凹面朝毒蛟！）
  function createSwampSwordQiMesh() {
    const grp = new THREE.Group();
    const arcOuter = new THREE.Mesh(new THREE.RingGeometry(2.2, 5.1, 24, 1, -0.92, 1.84), new THREE.MeshBasicMaterial({ color: 0x16c764, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }));
    const arcMid = new THREE.Mesh(new THREE.RingGeometry(2.8, 4.4, 24, 1, -0.84, 1.68), new THREE.MeshBasicMaterial({ color: 0x62ff9b, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    const arcCore = new THREE.Mesh(new THREE.RingGeometry(3.25, 3.9, 24, 1, -0.74, 1.48), new THREE.MeshBasicMaterial({ color: 0xeeff9e, transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false }));
    arcOuter.rotation.z = Math.PI * 0.5; arcMid.rotation.z = Math.PI * 0.5; arcCore.rotation.z = Math.PI * 0.5;
    grp.add(arcOuter, arcMid, arcCore);
    return grp;
  }

  // 【劍刺 / 叉燒】高速俯衝音爆鑽風氣旋罩！
  function createSwampLungeConeMesh() {
    const grp = new THREE.Group();
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(5.5, 16.0, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    cone1.rotation.x = Math.PI * 0.5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.35, 8, 28), new THREE.MeshBasicMaterial({ color: 0xd9ff78, transparent: true, opacity: 0.85, depthWrite: false }));
    grp.add(cone1, ring);
    return grp;
  }

  // 【橫砍】26 公尺寬巨型毒炎橫斬刀弧衝擊波！
  function createSwampCleaveWaveMesh() {
    const grp = new THREE.Group();
    const arc1 = new THREE.Mesh(new THREE.RingGeometry(7.0, 13.5, 28, 1, -1.1, 2.2), new THREE.MeshBasicMaterial({ color: 0x22e868, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false }));
    const arc2 = new THREE.Mesh(new THREE.RingGeometry(9.5, 12.2, 28, 1, -0.95, 1.9), new THREE.MeshBasicMaterial({ color: 0xf4ff9e, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
    arc1.rotation.x = -Math.PI * 0.5; arc2.rotation.x = -Math.PI * 0.5;
    grp.add(arc1, arc2);
    return grp;
  }

  // 【領域・萬火】10 道捲動烈焰火柱龍捲（捲動火焰貼圖＋白金核心＋3 道螺旋火環＋熔岩焦土陣！）
  function createSwampFlamePillarMesh() {
    const grp = new THREE.Group();
    const fTex = _getSwampFlameTex().clone();
    fTex.wrapS = fTex.wrapT = THREE.RepeatWrapping;
    fTex.repeat.set(2, 2);
    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 5.8, 36, 16, 1, true),
      new THREE.MeshBasicMaterial({ map: fTex, color: 0xff5a1f, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    outer.position.y = 18;
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 3.0, 34, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd24d, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })
    );
    inner.position.y = 17;
    const fireRings = [];
    for (let r = 0; r < 3; r++) {
      const fr = new THREE.Mesh(
        new THREE.TorusGeometry(4.6 + r * 0.6, 0.34, 6, 24),
        new THREE.MeshBasicMaterial({ color: r === 1 ? 0xffe066 : 0xff6218, transparent: true, opacity: 0.82, depthWrite: false })
      );
      fr.rotation.x = Math.PI * 0.5 + (r - 1) * 0.22;
      fr.position.y = 6 + r * 10;
      grp.add(fr);
      fireRings.push(fr);
    }
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(3.8, 6.2, 24),
      new THREE.MeshBasicMaterial({ color: 0xff7722, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    baseRing.rotation.x = -Math.PI * 0.5; baseRing.position.y = 0.2;
    grp.add(outer, inner, baseRing);
    grp.userData = { outer, fTex, inner, fireRings, baseRing };
    return grp;
  }

  // ============================================================================
  // 妖族護族機關核心 Boss：【九大元素之神・金神分身】（8.5m 液態帝金神尊＋九元素雙法輪＋妖族鎮神紅金鎖鏈！）
  // ============================================================================
  // 帝金神尊：玄銅神軀披鎏金重鎧，冕旒帝冠、緋紅披帛、鎮神紅鏈，背負九元素法輪與八方神戟
  function createGoldGodBossMesh() {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const G = 0xcf8a1c, L = 0xf2b440, D = 0x7c4a0a, K = 0x35241a, K2 = 0x4c3422, R = 0xb81a1a, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], TAU = Math.PI * 2;
    const goldMat = _sculptMat({ metal: 0.35, rough: 0.3, ns: 2.2, bump: 0.014, vary: 0.3, env: 0.72, rim: 0.3, rimC: 0xffc060, emissive: 0x8f5606, ei: 0.16 });
    const darkMat = _sculptMat({ metal: 0.4, rough: 0.42, ns: 2.6, bump: 0.05, vary: 0.4, env: 0.55, crack: 1.1, cs: 0.95, cw: 0.07, hot: 0xffe9a0, warm: 0xff9a18, rim: 0.4, rimC: 0xffb040, emissive: 0x8f5606, ei: 0.05 });
    const chainMat = _sculptMat({ metal: 0.3, rough: 0.35, ns: 3, vary: 0.3, env: 0.5, emissive: 0xa01208, ei: 0.55, rim: 0.4, rimC: 0xff5030 });
    const clothMat = _sculptMat({ rough: 0.7, ns: 1.2, vary: 0.25, sway: 0.3, rim: 0.5, rimC: 0xffa040, emissive: 0x5a0808, ei: 0.35 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfffbe0 });
    const spr = (p, c, s, o, x, y, z) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: _texGlow(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.set(s, s, 1); m.position.set(x, y, z); p.add(m); return m; };
    const add = (p, b, mat) => { const m = new THREE.Mesh(b.build(), mat); p.add(m); return m; };
    const g = _loftBuilder(), d = _loftBuilder(), r = _loftBuilder(), c = _loftBuilder();

    // 1. 神軀：寬肩窄腰，胸腹肌甲
    d.loft([[0, 3.1, 0, 1.0, 0.8, K], [0, 3.9, 0, 1.02, 0.8, K], [0, 4.6, 0, 1.0, 0.78, K2], [0, 5.4, 0, 1.45, 0.98, K2], [0, 6.2, -0.05, 1.85, 1.08, K2], [0, 6.75, -0.1, 1.55, 0.85, K], [0, 7.05, 0, 0.62, 0.58, K], [0, 7.6, 0.05, 0.46, 0.48, K]], { seg: 22 });
    for (const s of [-1, 1]) {
      g.loft([[s * 0.95, 6.75, 0.35, 0.5, 0.2, G], [s * 0.88, 6.38, 0.7, 0.8, 0.26, L], [s * 0.84, 5.92, 0.84, 0.82, 0.24, G], [s * 0.68, 5.55, 0.84, 0.56, 0.16, G], [s * 0.5, 5.3, 0.78, 0.1, 0.05, D]], { seg: 14 });
      for (let i = 0; i < 3; i++) {
        g.orb(s * 0.3, 5.08 - i * 0.36, 0.86 - i * 0.03, 0.29, 0.19, 0.14, i % 2 ? G : L, 10);
        g.loft([[s * 0.55, 5.0 - i * 0.34, 0.8, 0.16, 0.05, G], [s * 1.05, 5.14 - i * 0.34, 0.58, 0.19, 0.08, G], [s * 1.34, 5.42 - i * 0.34, 0.05, 0.15, 0.08, D], [s * 1.2, 5.6 - i * 0.34, -0.6, 0.04, 0.03, D]], { seg: 7 });
      }
      g.loft([[s * 0.12, 6.95, 0.72, 0.13, 0.13, L], [s * 0.7, 7.0, 0.62, 0.17, 0.13, L], [s * 1.5, 6.95, 0.25, 0.17, 0.15, G], [s * 1.75, 6.9, -0.5, 0.06, 0.06, G]], { seg: 8 });
      // 三疊龍鱗肩鎧＋外揚肩翼
      for (let t = 3; t >= 0; t--) g.loft([[s * (1.3 + t * 0.22), 7.16 - t * 0.24, 0, 0.5, 0.12, D], [s * (1.75 + t * 0.26), 7.3 - t * 0.27, 0, 0.98 - t * 0.06, 0.24, t % 2 ? G : L], [s * (2.3 + t * 0.27), 7.08 - t * 0.33, 0, 1.0 - t * 0.07, 0.24, t % 2 ? G : L], [s * (2.72 + t * 0.22), 6.62 - t * 0.36, 0, 0.72 - t * 0.06, 0.14, D]], { seg: 14 });
      for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.62, h = i === 1 ? 1 : 0.72; g.loft([[s * 2.1, 7.2, z, 0.12, 0.26, G], [s * 2.75, 7.55, z * 1.15, 0.13, 0.3, L], [s * (2.75 + 0.85 * h), 7.55 + 0.75 * h, z * 1.35 - 0.1, 0.09, 0.2, L], [s * (2.75 + 1.05 * h), 7.6 + 1.9 * h, z * 1.5 - 0.3, 0.01, 0.01, L]], { seg: 6 }); }
      r.orb(s * 2.12, 7.2, 0.92, 0.2, 0.2, 0.12, 0xe03020);
    }
    // 高領護頸（後高前低）
    g.surf(26, 5, (u, v) => { const a = (u - 0.5) * 4.5, k = Math.cos(a) * 0.5 + 0.5, q = 0.72 + v * 0.5; return [Math.sin(a) * q * 1.15, 6.85 + v * (0.35 + k * 0.95), -Math.cos(a) * q, v > 0.75 ? L : G]; });
    // 腰封獸面
    g.ring(0, 3.98, 0, X, [0, 0, 0.8], 1.14, 0.2, L, { r2: 0.13 }); g.ring(0, 3.7, 0, X, [0, 0, 0.8], 1.18, 0.1, D);
    g.orb(0, 3.85, 1.0, 0.5, 0.42, 0.26, L, 14); g.orb(0, 3.72, 1.24, 0.2, 0.14, 0.14, G);
    for (const s of [-1, 1]) { g.loft([[s * 0.2, 4.1, 1.12, 0.1, 0.1, L], [s * 0.55, 4.32, 1.12, 0.1, 0.1, L], [s * 0.72, 4.68, 1.0, 0.02, 0.02, L]], { seg: 6 }); r.orb(s * 0.2, 3.94, 1.22, 0.09, 0.07, 0.06, 0xff4030); g.tuft([s * 0.16, 3.62, 1.2], [s * 0.18, 3.3, 1.3], 0.06, L, L); }
    // 層疊魚鱗戰裙（六片）＋前垂帶
    for (let k = 0; k < 6; k++) {
      const a0 = (k + 0.5) / 6 * TAU;
      for (let t = 3; t >= 0; t--) for (let i = -2; i <= 2; i++) {
        const a = a0 + i * 0.19 + (t % 2) * 0.08, q = 1.2 + t * 0.17, y = 3.62 - t * 0.44, sx = Math.sin(a), cz = Math.cos(a) * 0.86;
        if (Math.abs(sx) < 0.2 && cz > 0) continue;
        g.loft([[sx * q, y, cz * q, 0.17, 0.05, D], [sx * (q + 0.09), y - 0.3, cz * (q + 0.09), 0.19, 0.06, t % 2 ? G : L], [sx * (q + 0.13), y - 0.66, cz * (q + 0.13), 0.02, 0.02, L]], { seg: 6, sub: 2 });
      }
    }
    c.surf(6, 10, (u, v) => { const x = (u - 0.5) * (0.95 + v * 0.25); return [x, 3.55 - v * 2.55, 1.16 + Math.sin(v * 2.4) * 0.35 + Math.sin(u * 12.5) * 0.04, u < 0.12 || u > 0.88 || v > 0.93 ? L : R]; });
    // 背後披風與兩道飄飛披帛
    c.surf(22, 14, (u, v) => { const a = (u - 0.5) * 2, w = 1.5 + v * 0.95; return [a * w, 6.85 - v * 6.1 + Math.abs(a) * v * 0.5, -0.95 - Math.sin(v * 1.6) * 0.3 + Math.sin(u * 28) * (0.05 + v * 0.13) + a * a * 0.2, Math.abs(a) > 0.9 || v > 0.95 ? G : (Math.sin(u * 28) > 0.3 ? 0xc82020 : 0x8a1212)]; });
    for (const s of [-1, 1]) c.surf(3, 30, (u, v) => { const a = v * 4.6, w = (u - 0.5) * 0.62 * Math.min(1, (1 - v) * 5, v * 7); return [s * (2.0 + Math.sin(a * 0.9) * 1.1 + v * 1.7), 7.0 - v * 5.6 + Math.sin(a * 1.5) * 0.75 + w, 0.55 + Math.cos(a) * 0.95 - v * 1.6, Math.abs(u - 0.5) > 0.4 ? L : (v > 0.8 ? 0xe8a030 : 0xc42222)]; });

    // 2. 帝首：怒目長髯，五嶽朝天冠
    g.loft([[0, 7.28, 0.42, 0.16, 0.16, G], [0, 7.48, 0.34, 0.44, 0.44, G], [0, 7.8, 0.2, 0.6, 0.62, G], [0, 8.18, 0.14, 0.64, 0.68, L], [0, 8.52, 0.06, 0.58, 0.62, G], [0, 8.75, 0, 0.3, 0.3, G]], { seg: 20 });
    g.loft([[0, 8.3, 0.8, 0.07, 0.06, L], [0, 8.1, 0.9, 0.08, 0.09, L], [0, 7.9, 1.0, 0.13, 0.11, L], [0, 7.83, 0.9, 0.12, 0.05, G]], { seg: 9 });
    d.loft([[-0.2, 7.63, 0.79, 0.03, 0.03, 0x4a1a10], [0, 7.67, 0.86, 0.05, 0.05, 0x4a1a10], [0.2, 7.63, 0.79, 0.03, 0.03, 0x4a1a10]], { seg: 6 });
    for (const s of [-1, 1]) {
      g.loft([[s * 0.08, 8.2, 0.86, 0.06, 0.05, D], [s * 0.32, 8.32, 0.83, 0.09, 0.08, D], [s * 0.52, 8.44, 0.62, 0.02, 0.02, D]], { seg: 7 });
      g.orb(s * 0.36, 7.86, 0.68, 0.17, 0.12, 0.12, L); g.loft([[s * 0.62, 8.3, 0.1, 0.08, 0.16, G], [s * 0.72, 8.0, 0.1, 0.08, 0.17, L], [s * 0.7, 7.55, 0.12, 0.09, 0.12, G]], { seg: 8 });
      d.orb(s * 0.28, 8.1, 0.7, 0.2, 0.11, 0.12, 0x1c0e08);
      const e = new THREE.Mesh(_gBall(), glowMat); e.scale.set(0.15, 0.05, 0.06); e.position.set(s * 0.28, 8.1, 0.79); e.rotation.set(0, s * 0.32, s * 0.3); body.add(e); spr(body, 0xffd040, 0.75, 0.6, s * 0.3, 8.1, 0.9);
      g.tuft([s * 0.08, 7.76, 0.92], [s * 0.62, 7.35, 0.82], 0.07, L, L, -0.12);
      c.surf(2, 14, (u, v) => [s * (0.8 + v * 0.75 + Math.sin(v * 5) * 0.12) + (u - 0.5) * 0.2, 8.6 - v * 2.6, 0.0 - v * 0.3 + Math.sin(v * 6) * 0.15, u === 0.5 ? R : L]);
    }
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) g.tuft([i * 0.11, 7.5 + Math.abs(i) * 0.05, 0.66 - j * 0.15 - Math.abs(i) * 0.05], [i * 0.13, 6.35 + Math.abs(i) * 0.2 + j * 0.15, 1.18 - j * 0.12], 0.1, G, L, -0.08);
    g.ring(0, 8.55, 0.05, X, Z, 0.7, 0.14, L, { r2: 0.09 });
    for (let i = -4; i <= 4; i++) { const a = i * 0.36, h = 1.55 - Math.abs(i) * 0.2, sx = Math.sin(a), cz = Math.cos(a); g.loft([[sx * 0.7, 8.58, cz * 0.7 + 0.05, 0.15, 0.06, G], [sx * 0.86, 8.58 + h * 0.45, cz * 0.8 + 0.05, 0.2, 0.06, L], [sx * 1.02, 8.58 + h, cz * 0.78, 0.01, 0.01, L]], { seg: 6 }); if (i % 2 === 0) r.orb(sx * 0.9, 8.6 + h * 0.4, cz * 0.88 + 0.06, 0.09, 0.12, 0.05, 0xff3020); }

    // 3. 鎮神紅鏈：斜纏胸腰，垂落斷鏈
    const loop = (y, tilt, rx, rz, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU; return [Math.sin(a) * rx, y + Math.sin(a) * tilt, Math.cos(a) * rz]; });
    r.chain(loop(4.35, 0.32, 1.36, 1.14), 0.17, 0.05, R); r.chain([[-1.9, 6.7, 0.75], [-1.1, 5.9, 1.3], [0, 5.15, 1.22], [1.0, 4.6, 1.02], [1.35, 4.35, 0.3]], 0.17, 0.05, R);
    r.chain([[-1.25, 4.1, 0.75], [-1.5, 3.0, 1.15], [-1.45, 1.7, 1.2]], 0.17, 0.05, R); r.chain([[1.3, 4.5, -0.6], [1.7, 3.2, -0.9], [1.75, 2.2, -0.7]], 0.17, 0.05, R);
    add(body, g, goldMat); add(body, d, darkMat); add(body, r, chainMat); add(body, c, clothMat).frustumCulled = false;
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), glowMat); chestCore.scale.set(1, 1.35, 0.7); chestCore.position.set(0, 5.98, 1.22); body.add(chestCore); spr(body, 0xffb428, 2.6, 0.75, 0, 5.98, 1.35);

    // 4. 雙腿：護膝獸首、脛甲立鰭、翹頭戰靴（左右共用幾何）
    const lg = _loftBuilder(), ld = _loftBuilder();
    ld.loft([[0, 0.25, 0, 0.6, 0.62, K], [0, -0.7, 0.08, 0.64, 0.66, K2], [0, -1.5, 0.08, 0.44, 0.47, K], [0, -2.2, -0.06, 0.5, 0.52, K2], [0, -3.05, 0, 0.32, 0.36, K]], { seg: 14 });
    lg.loft([[0, 0.05, 0.42, 0.42, 0.2, D], [0, -0.6, 0.55, 0.52, 0.24, G], [0, -1.35, 0.42, 0.34, 0.16, L]], { seg: 12 });
    lg.orb(0, -1.62, 0.5, 0.36, 0.34, 0.22, L, 12); lg.loft([[0, -1.55, 0.62, 0.13, 0.13, L], [0, -1.4, 0.95, 0.1, 0.1, L], [0, -1.0, 1.12, 0.01, 0.01, L]], { seg: 6 });
    lg.loft([[0, -1.85, 0.12, 0.52, 0.52, G], [0, -2.3, 0.02, 0.58, 0.58, G], [0, -2.95, 0.05, 0.42, 0.44, G], [0, -3.12, 0.05, 0.5, 0.5, L]], { seg: 16 });
    lg.loft([[0, -1.85, 0.62, 0.07, 0.12, L], [0, -2.4, 0.64, 0.07, 0.14, L], [0, -3.0, 0.5, 0.05, 0.06, L]], { seg: 6 });
    for (const s of [-1, 1]) lg.loft([[s * 0.45, -2.6, 0, 0.05, 0.2, G], [s * 0.8, -2.15, -0.12, 0.05, 0.2, L], [s * 0.98, -1.55, -0.3, 0.01, 0.01, L]], { seg: 6 });
    lg.loft([[0, -3.18, -0.5, 0.3, 0.2, D], [0, -3.14, 0.1, 0.48, 0.28, G], [0, -3.2, 0.75, 0.42, 0.2, G], [0, -3.12, 1.15, 0.24, 0.16, L], [0, -2.86, 1.35, 0.03, 0.03, L]], { seg: 12 });
    const lgG = lg.build(), ldG = ld.build(), mkLeg = (x) => { const q = new THREE.Group(); q.position.set(x, 3.4, 0); q.add(new THREE.Mesh(ldG, darkMat), new THREE.Mesh(lgG, goldMat)); body.add(q); return q; };
    const legL = mkLeg(-1.05), legR = mkLeg(1.05);

    // 5. 雙臂：臂環、喇叭護腕、斷鏈鐐銬、握拳神手
    const buildArm = (s) => {
      const q = new THREE.Group(); q.position.set(s * 2.25, 6.45, 0.1);
      const a = _loftBuilder(), b = _loftBuilder(), h = _loftBuilder();
      b.loft([[0, 0.3, 0, 0.5, 0.52, K], [0, -0.5, 0, 0.56, 0.58, K2], [0, -1.35, 0.02, 0.43, 0.46, K], [0, -1.8, 0.05, 0.4, 0.44, K], [0, -2.3, 0.12, 0.46, 0.46, K2], [0, -3.2, 0.32, 0.27, 0.28, K]], { seg: 14 });
      a.ring(0, -0.95, 0, X, Z, 0.55, 0.13, L, { r2: 0.07, n: 20 }); a.ring(0, -1.18, 0, X, Z, 0.5, 0.06, D, { n: 20 });
      a.loft([[0, -1.95, 0.08, 0.62, 0.62, L], [0, -2.1, 0.1, 0.54, 0.54, G], [0, -2.6, 0.2, 0.47, 0.47, G], [0, -3.05, 0.3, 0.38, 0.38, G], [0, -3.18, 0.33, 0.46, 0.46, L]], { seg: 16 });
      a.loft([[0, -1.75, -0.3, 0.2, 0.16, G], [0, -1.6, -0.75, 0.13, 0.12, L], [0, -1.15, -1.15, 0.01, 0.01, L]], { seg: 6 });
      for (let i = 0; i < 3; i++) a.loft([[s * 0.42, -2.15 - i * 0.28, 0.1 + i * 0.05, 0.05, 0.15, G], [s * 0.72, -1.98 - i * 0.28, 0, 0.05, 0.14, L], [s * (0.98 - i * 0.1), -1.6 - i * 0.28, -0.12, 0.01, 0.01, L]], { seg: 6 });
      a.loft([[0, -3.25, 0.34, 0.28, 0.24, G], [0, -3.55, 0.4, 0.42, 0.34, L], [0, -3.85, 0.42, 0.42, 0.34, G], [0, -4.0, 0.42, 0.3, 0.24, G]], { seg: 12 });
      for (let f = 0; f < 4; f++) { const x = -0.3 + f * 0.2; a.loft([[x, -3.72, 0.7, 0.12, 0.12, L], [x, -4.05, 0.7, 0.125, 0.12, L], [x, -4.13, 0.42, 0.12, 0.11, G], [x, -3.98, 0.22, 0.09, 0.08, G]], { seg: 7 }); }
      a.loft([[-s * 0.4, -3.45, 0.45, 0.13, 0.13, G], [-s * 0.5, -3.75, 0.68, 0.13, 0.12, L], [-s * 0.22, -3.88, 0.86, 0.1, 0.1, L]], { seg: 7 });
      h.ring(0, -3.32, 0.34, X, Z, 0.46, 0.1, R, { n: 18 }); h.chain([[s * 0.5, -3.35, 0.34], [s * 0.62, -4.1, 0.2], [s * 0.6, -4.9, 0.1]], 0.15, 0.045, R);
      add(q, b, darkMat); add(q, a, goldMat); add(q, h, chainMat); body.add(q); return q;
    };
    const armL = buildArm(-1), armR = buildArm(1);

    // 6. 九元素法輪：外輪蓮瓣＋八方神戟＋九色元素珠，內輪日芒
    const haloOuter = new THREE.Group(); haloOuter.position.set(0, 6.2, -1.95);
    const ho = _loftBuilder(); ho.ring(0, 0, 0, X, Y, 4.75, 0.16, L, { n: 72, r2: 0.2 }); ho.ring(0, 0, 0, X, Y, 4.2, 0.07, G, { n: 72 }); ho.ring(0, 0, 0, X, Y, 3.35, 0.12, G, { n: 60 });
    const rad = (a, q, w = 0) => [Math.cos(a) * q - Math.sin(a) * w, Math.sin(a) * q + Math.cos(a) * w];
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, p = rad(a, 3.45), q = rad(a, 3.8), e = rad(a, 4.12); ho.loft([[...p, 0, 0.05, 0.05, D], [...q, 0, 0.06, 0.2, i % 2 ? G : L], [...e, 0, 0.02, 0.02, L]], { seg: 6, sub: 2 }); }
    for (let i = 0; i < 24; i++) { if (i % 3 === 0) continue; const a = i / 24 * TAU, p = rad(a, 4.85), q = rad(a, 5.15), e = rad(a, 5.65); ho.loft([[...p, 0, 0.07, 0.16, G], [...q, 0, 0.07, 0.16, L], [...e, 0, 0.01, 0.01, L]], { seg: 6, sub: 2 }); }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU, P3 = (q, w = 0) => [...rad(a, q, w), 0];
      ho.loft([[...P3(4.6), 0.09, 0.09, D], [...P3(5.9), 0.09, 0.09, D]], { seg: 6, sub: 1 }); ho.loft([[...P3(5.8), 0.08, 0.14, L], [...P3(6.15), 0.09, 0.3, L], [...P3(7.4), 0.01, 0.01, L]], { seg: 4 });
      for (const s of [-1, 1]) ho.loft([[...P3(6.55, s * 0.5), 0.02, 0.02, L], [...P3(6.1, s * 0.62), 0.05, 0.14, L], [...P3(5.7, s * 0.4), 0.05, 0.12, G], [...P3(5.65, s * 0.05), 0.05, 0.05, G]], { seg: 6 });
    }
    add(haloOuter, ho, goldMat);
    const seal = new THREE.Mesh(_gFace(), new THREE.MeshBasicMaterial({ map: _texSeal(false), color: 0xffb838, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); seal.scale.set(8.6, 8.6, 1); seal.position.z = -0.05; haloOuter.add(seal);
    [0xffd84a, 0x4ad86a, 0x3aa0ff, 0xff5020, 0xc08a40, 0xb060ff, 0x9af0ff, 0xf4f4ff, 0x7030c0].forEach((col, i) => { const p = rad(i / 9 * TAU + 0.2, 4.47), m = new THREE.Mesh(_gBall(), new THREE.MeshBasicMaterial({ color: col })); m.scale.setScalar(0.24); m.position.set(p[0], p[1], 0.18); haloOuter.add(m); spr(haloOuter, col, 1.9, 0.8, p[0], p[1], 0.25); });
    const haloInner = new THREE.Group(); haloInner.position.set(0, 6.2, -1.7);
    const hi = _loftBuilder(); hi.ring(0, 0, 0, X, Y, 2.5, 0.1, L, { n: 48 });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, p = rad(a, 2.55), e = rad(a, i % 2 ? 2.95 : 3.3); hi.loft([[...p, 0, 0.05, 0.12, G], [...e, 0, 0.01, 0.01, L]], { seg: 4, sub: 1 }); }
    add(haloInner, hi, goldMat); body.add(haloOuter, haloInner);
    return { root, body, legL, legR, armL, armR, haloOuter, haloInner, chestCore, flashMaterials: [goldMat, darkMat] };
  }

  // ============================================================================
  // 妖族內部小怪：【樹妖】（4.2m 盤根古木樹妖 · 30,000 血 / 2,000 傷 / 樹捆 2 秒！）
  // ============================================================================
  let _treantShared = null;
  function _getTreantShared() {
    if (_treantShared) return _treantShared;
    _treantShared = {
      barkMat: new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.9 }),
      darkBarkMat: new THREE.MeshStandardMaterial({ color: 0x24170e, roughness: 0.92 }),
      leafMat: new THREE.MeshStandardMaterial({ color: 0x1e5c34, emissive: 0x0a2614, emissiveIntensity: 0.35, roughness: 0.72 }),
      eyeMat: new THREE.MeshBasicMaterial({ color: 0x62ff9b }),
      vineMat: new THREE.MeshStandardMaterial({ color: 0x2f8f4e, emissive: 0x124d24, emissiveIntensity: 0.55, roughness: 0.65 })
    };
    return _treantShared;
  }

  function createYaozuTreantMesh() {
    const sh = _getTreantShared();
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const legL = new THREE.Group(); legL.position.set(-0.62, 1.35, 0);
    const legR = new THREE.Group(); legR.position.set(0.62, 1.35, 0);
    for (const lg of [legL, legR]) {
      const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.38, 7), sh.darkBarkMat);
      rl.position.y = -0.68;
      lg.add(rl);
    }
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.08, 2.35, 8), sh.barkMat);
    trunk.position.y = 2.45;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), sh.eyeMat);
    core.position.set(0, 2.55, 0.88);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), sh.eyeMat); eyeL.position.set(-0.32, 3.25, 0.78);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), sh.eyeMat); eyeR.position.set(0.32, 3.25, 0.78);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), sh.leafMat);
    crown.scale.set(1.25, 0.75, 1.25); crown.position.set(0, 4.15, -0.05);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 5), sh.darkBarkMat);
      horn.position.set(s * 0.78, 3.95, 0.15); horn.rotation.z = -s * 0.55;
      body.add(horn);
    }
    const buildTreeArm = (side) => {
      const ag = new THREE.Group(); ag.position.set(side * 1.12, 3.15, 0.05);
      const u = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 1.45, 6), sh.barkMat); u.position.y = -0.65;
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.55, 6), sh.darkBarkMat); f.position.set(0, -1.85, 0.25); f.rotation.x = -0.3;
      const vine = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 5, 10), sh.vineMat); vine.rotation.x = Math.PI * 0.5; vine.position.set(0, -2.25, 0.35);
      ag.add(u, f, vine);
      return ag;
    };
    const armL = buildTreeArm(-1);
    const armR = buildTreeArm(1);
    body.add(legL, legR, trunk, core, eyeL, eyeR, crown, armL, armR);
    return { root, body, legL, legR, armL, armR, flashMaterials: [] };
  }

  // 【樹妖・樹捆】捆住玩家 2 秒的纏身古木靈藤牢籠特效！
  function createTreantVineBindMesh() {
    const sh = _getTreantShared();
    const grp = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95 - i * 0.05, 0.12, 6, 18), i % 2 === 0 ? sh.vineMat : sh.barkMat);
      ring.rotation.x = Math.PI * 0.5 + (i % 2 === 0 ? 0.22 : -0.22);
      ring.position.y = 0.45 + i * 0.45;
      grp.add(ring);
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const shoot = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.2, 5), sh.vineMat);
      shoot.position.set(Math.cos(a) * 0.9, 1.1, Math.sin(a) * 0.9);
      shoot.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
      grp.add(shoot);
    }
    return grp;
  }

  // 【金靴・踏金履空】連按兩下空格起飛時，腳下不斷浮現承托玩家的純金光磚地板！
  let _goldBootTileShared = null;
  function createGoldBootsTileMesh() {
    if (!_goldBootTileShared) {
      _goldBootTileShared = {
        plateGeo: new THREE.CylinderGeometry(1.55, 1.35, 0.16, 6),
        rimGeo: new THREE.TorusGeometry(1.58, 0.075, 6, 6)
      };
    }
    const grp = new THREE.Group();
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xc27b08, emissiveIntensity: 0.85, metalness: 0.92, roughness: 0.16, transparent: true, opacity: 0.92 });
    const rimMat = new THREE.MeshBasicMaterial({ color: 0xfff6b8, transparent: true, opacity: 0.95 });
    const plate = new THREE.Mesh(_goldBootTileShared.plateGeo, plateMat);
    const rim = new THREE.Mesh(_goldBootTileShared.rimGeo, rimMat);
    rim.rotation.x = Math.PI * 0.5; rim.position.y = 0.06;
    grp.add(plate, rim);
    grp.userData = { plateMat, rimMat };
    return grp;
  }

  // ============================================================================
  // 妖族古木林 Boss：【千手樹妖・姥姥】（12m 千年枯木樹母＋8條蠕動根鬚＋血紅精血樹心＋18臂千手枯藤輪＋妖魂燈籠！）
  // ============================================================================
  let _laolaoShared = null;
  function _getLaolaoShared() {
    if (_laolaoShared) return _laolaoShared;
    _laolaoShared = {
      barkMat: new THREE.MeshStandardMaterial({ color: 0x2a1b14, roughness: 0.92 }),
      darkWoodMat: new THREE.MeshStandardMaterial({ color: 0x1a100c, roughness: 0.95 }),
      paleWoodMat: new THREE.MeshStandardMaterial({ color: 0xd9cbb8, emissive: 0x3b2c20, emissiveIntensity: 0.25, roughness: 0.72 }),
      bloodCoreMat: new THREE.MeshStandardMaterial({ color: 0xff2438, emissive: 0xc20c1e, emissiveIntensity: 1.25, roughness: 0.2 }),
      bloodVineMat: new THREE.MeshStandardMaterial({ color: 0x991220, emissive: 0x5c0810, emissiveIntensity: 0.65, roughness: 0.5 }),
      emeraldGlowMat: new THREE.MeshBasicMaterial({ color: 0x58ffb2 }),
      crimsonGlowMat: new THREE.MeshBasicMaterial({ color: 0xff3b4a }),
      leafCanopyMat: new THREE.MeshStandardMaterial({ color: 0x1d2b1c, emissive: 0x1a080a, emissiveIntensity: 0.3, roughness: 0.85 })
    };
    return _laolaoShared;
  }

  // 姥姥各部位幾何（分身會重複建立，因此全部走快取）
  const _laoGeo = (k) => _efxG('laoboss_' + k, () => {
    const B = 0x4a3226, D = 0x2a1a14, E = 0x6a4a34, P = 0xcbb89c, Q = 0x9c8468, V = 0x8a1420, W = 0xe4e0d4, b = _loftBuilder(), TAU = Math.PI * 2;
    if (k === 'trunk') { // 佝僂樹軀：主幹＋纏繞木筋，胸腔裂開如肋骨
      b.loft([[0, 0.7, -0.2, 2.7, 2.5, D], [0, 2.2, -0.3, 2.1, 2.0, B], [0, 4.2, -0.4, 1.5, 1.4, B], [0, 6.0, -0.35, 1.65, 1.3, D], [0, 7.8, -0.1, 2.0, 1.35, B], [0, 8.9, 0.3, 1.5, 1.05, B], [0, 9.4, 0.8, 0.65, 0.6, D]], { seg: 26, sub: 4, lobes: 9, amp: 0.08 });
      for (let i = 0; i < 13; i++) { const a0 = i / 13 * TAU, tw = i % 2 ? 1.5 : -1.1; b.loft(Array.from({ length: 9 }, (_, j) => { const t = j / 8, a = a0 + tw * t, y = 0.4 + t * 8.2, q = 2.75 - Math.sin(Math.min(1, t * 1.7) * 1.57) * 1.2 + Math.max(0, t - 0.55) * 0.95, open = (y > 5.5 && y < 8 && Math.cos(a) > 0.55) ? 0.72 : 1; return [Math.sin(a) * q, y, -0.3 + Math.cos(a) * q * 0.85 * open, 0.32 - t * 0.12, 0.3 - t * 0.12, i % 3 ? B : E]; }), { seg: 8, sub: 3 }); }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) { const y = 8.1 - i * 0.55; b.loft([[s * 1.75, y + 0.35, 0.1, 0.2, 0.2, B], [s * 1.75, y + 0.1, 1.2, 0.18, 0.18, E], [s * 1.25, y - 0.2, 2.1, 0.14, 0.14, Q], [s * 0.72, y - 0.42, 2.45 - Math.abs(i - 2) * 0.12, 0.03, 0.03, P]], { seg: 7 }); }
        b.loft([[s * 0.4, 9.0, 0.6, 0.55, 0.5, B], [s * 1.5, 8.9, 0.4, 0.75, 0.65, E], [s * 2.35, 8.35, 0.5, 0.75, 0.72, B], [s * 2.6, 7.5, 0.6, 0.45, 0.45, D]], { seg: 12, lobes: 5, amp: 0.1 });
        for (let i = 0; i < 4; i++) b.loft([[s * (1.5 + i * 0.3), 8.9, 0.1 - i * 0.1, 0.2, 0.2, D], [s * (1.9 + i * 0.42), 10.0 - i * 0.2, -0.3, 0.14, 0.14, B], [s * (2.0 + i * 0.75), 11.0 - i * 0.45, -0.8, 0.02, 0.02, E]], { seg: 6 });
      }
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2, L = 2.6 + (i % 3) * 0.9; b.loft([[Math.sin(a) * 1.4, 1.6, Math.cos(a) * 1.4, 0.45, 0.45, B], [Math.sin(a) * 2.6, 0.75, Math.cos(a) * 2.6, 0.36, 0.36, D], [Math.sin(a + 0.15) * (2.4 + L * 0.6), 0.32, Math.cos(a + 0.15) * (2.4 + L * 0.6), 0.22, 0.2, B], [Math.sin(a - 0.1) * (2.4 + L), -0.15, Math.cos(a - 0.1) * (2.4 + L), 0.03, 0.03, D]], { seg: 7 }); }
    } else if (k === 'root') { // 活動巨根：沿 +z 拱起再扎入地
      b.loft([[0, 0.3, -0.4, 0.62, 0.62, B], [0, 0.1, 0.9, 0.56, 0.56, D], [0, -0.7, 2.3, 0.46, 0.46, B], [0.25, -2.1, 3.3, 0.36, 0.36, E], [-0.15, -2.75, 4.6, 0.24, 0.22, B], [0.35, -2.6, 5.9, 0.12, 0.12, D], [0, -2.9, 6.8, 0.02, 0.02, D]], { seg: 10, sub: 4, lobes: 4, amp: 0.1 });
      for (const s of [-1, 1]) b.loft([[0, -0.9, 2.4, 0.22, 0.22, B], [s * 0.9, -1.9, 3.2, 0.16, 0.16, D], [s * 1.6, -2.7, 4.3, 0.1, 0.1, B], [s * 1.9, -2.85, 5.2, 0.02, 0.02, D]], { seg: 6 });
      for (let i = 0; i < 4; i++) b.loft([[0, 0.4 - i * 0.55, 0.9 + i * 0.75, 0.12, 0.12, D], [(i % 2 ? 0.2 : -0.2), 1.1 - i * 0.6, 1.0 + i * 0.85, 0.02, 0.02, E]], { seg: 5 });
    } else if (k === 'vines') { // 血藤：纏身＋垂掛
      for (let i = 0; i < 5; i++) b.loft(Array.from({ length: 15 }, (_, j) => { const t = j / 14, a = i * 1.26 + t * 7.5, y = 0.7 + t * 8, q = 2.95 - Math.sin(Math.min(1, t * 1.7) * 1.57) * 1.15 + Math.max(0, t - 0.55) * 1.1; return [Math.sin(a) * q, y, -0.3 + Math.cos(a) * q * 0.88, 0.1, 0.1, V]; }), { seg: 6, sub: 3 });
      for (let i = 0; i < 9; i++) { const a = i * 0.7, x = Math.sin(a) * 0.35, y = 6.8 + Math.cos(a) * 0.35; b.loft([[x, y, 1.6, 0.11, 0.11, 0xc01c30], [x * 3, y + (y - 6.8) * 2, 1.35, 0.09, 0.09, V], [x * 5, y + (y - 6.8) * 4.4, 0.7, 0.04, 0.04, V]], { seg: 6 }); }
    } else if (k === 'head') { // 枯木老嫗：深陷眼窩、鷹勾鼻、裂口獠牙
      b.loft([[0, -1.35, 0.72, 0.2, 0.16, P], [0, -1.05, 0.55, 0.42, 0.42, P], [0, -0.55, 0.3, 0.66, 0.68, Q], [0, 0.05, 0.12, 0.86, 0.88, P], [0, 0.6, 0.0, 0.9, 0.95, P], [0, 1.05, -0.1, 0.72, 0.75, P], [0, 1.35, -0.15, 0.25, 0.25, Q]], { seg: 22, sub: 4 });
      b.loft([[0, 0.38, 0.92, 0.09, 0.08, P], [0, 0.05, 1.2, 0.11, 0.12, P], [0, -0.25, 1.42, 0.13, 0.12, P], [0, -0.42, 1.28, 0.05, 0.05, Q]], { seg: 9 });
      b.loft([[-0.46, -0.55, 0.78, 0.03, 0.05, 0x1a0508], [0, -0.66, 0.96, 0.05, 0.17, 0x1a0508], [0.46, -0.55, 0.78, 0.03, 0.05, 0x1a0508]], { seg: 8 });
      for (const s of [-1, 1]) {
        b.orb(s * 0.37, 0.2, 0.8, 0.25, 0.19, 0.13, 0x120608); b.loft([[s * 0.08, 0.36, 1.0, 0.08, 0.08, Q], [s * 0.4, 0.52, 0.98, 0.11, 0.1, P], [s * 0.78, 0.4, 0.62, 0.05, 0.05, Q]], { seg: 7 });
        b.loft([[s * 0.3, -0.08, 0.93, 0.09, 0.07, P], [s * 0.6, -0.14, 0.75, 0.13, 0.11, P], [s * 0.8, 0.0, 0.35, 0.05, 0.05, Q]], { seg: 7 });
        for (let i = 0; i < 4; i++) b.tuft([s * (0.1 + i * 0.1), -0.53 + i * 0.015, 0.99 - i * 0.045], [s * (0.1 + i * 0.1), -0.72 - (i === 2 ? 0.16 : 0), 1.02 - i * 0.045], 0.035, W, W);
        for (let i = 0; i < 4; i++) b.loft([[s * (0.45 + i * 0.09), -0.3 - i * 0.07, 0.75 - i * 0.12, 0.025, 0.02, Q], [s * (0.35 + i * 0.08), -0.9 - i * 0.03, 0.65 - i * 0.1, 0.015, 0.015, Q]], { seg: 5, sub: 1 });
      }
    } else if (k === 'hair') { // 及腰白髮（uv.y 供擺動）
      for (let i = 0; i < 34; i++) { const t = i / 33, a = 0.75 + t * (TAU - 1.5), L = 3.6 + ((i * 7) % 5) * 0.75, w = 0.17 + (i % 3) * 0.05, sx = Math.sin(a), cz = Math.cos(a), hs = Math.sin(i * 5.3) * 0.25;
        b.surf(2, 12, (u, v) => { const q = 0.72 + Math.sin(Math.min(1, v * 3) * 1.57) * 0.32 + v * 0.75, k = (u - 0.5) * w * 2 * (1 - v * v * 0.95), n = Math.abs(u - 0.5) < 0.1 ? 0.04 : 0; return [sx * (q + n) + cz * k + hs * v, 1.25 - v * L + Math.cos(v * 3) * 0.1 - 0.15, cz * (q + n) - sx * k - 0.1 - v * 0.25, v > 0.7 ? 0xa8b0a4 : (i % 4 ? W : 0xc4c4b8)]; }); }
    } else if (k === 'crown') { // 鹿角狀枯枝冠
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.42 + Math.PI, s = Math.sin(a), c = Math.cos(a), H = 3.4 - Math.abs(i - 4) * 0.28, x = (i - 4) / 4;
        b.loft([[x * 0.6, -0.4, -0.1 + c * 0.2, 0.26, 0.26, D], [x * 1.9, H * 0.45, c * 0.7, 0.2, 0.2, B], [x * 3.1, H * 0.72, c * 1.1, 0.13, 0.13, D], [x * 4.3, H * 1.12, c * 1.5, 0.02, 0.02, E]], { seg: 7, sub: 4, lobes: 3, amp: 0.12 });
        for (let j = 0; j < 4; j++) { const t = 0.35 + j * 0.16, px = x * (0.6 + t * 3.6), py = H * t * 1.1 - 0.1, pz = c * (0.2 + t * 1.3), d = j % 2 ? 1 : -1; b.loft([[px, py, pz, 0.1, 0.1, D], [px + d * 0.5, py + 0.55, pz + 0.35 * d, 0.07, 0.07, B], [px + d * 0.7, py + 1.25 - j * 0.12, pz + 0.7 * d, 0.01, 0.01, E]], { seg: 5 }); } }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.loft([[Math.cos(a) * 0.6, -0.1, Math.sin(a) * 0.6, 0.24, 0.24, D], [Math.cos(a) * 2.5, 0.95, Math.sin(a) * 2.5, 0.17, 0.17, B], [Math.cos(a) * 4.0, 0.75, Math.sin(a) * 4.0, 0.1, 0.1, D], [Math.cos(a) * 4.7, 0.1, Math.sin(a) * 4.7, 0.02, 0.02, E]], { seg: 7 }); }
    } else if (k === 'leaves') { // 血葉與垂藤簾
      for (let i = 0; i < 230; i++) { const h = (n) => { const v = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return v - Math.floor(v); }, a = h(1) * TAU, q = 1.2 + h(2) * 3.4, y = 0.55 + h(3) * 1.9 - Math.abs(q - 2.4) * 0.15, w = 0.2 + h(4) * 0.2, d = h(5) * TAU, c = h(6) < 0.55 ? 0x8a1822 : (h(6) < 0.8 ? 0x4a1a1c : 0x2e4028), x = Math.cos(a) * q, z = Math.sin(a) * q * 0.85;
        b.surf(2, 2, (u, v) => { const e = (u - 0.5) * w * 2 * Math.sin(v * 2.7 + 0.25), l = v * w * 3.4; return [x + Math.cos(d) * l - Math.sin(d) * e, y - v * v * 0.35 + Math.abs(u - 0.5) * 0.12, z + Math.sin(d) * l + Math.cos(d) * e, c]; }); }
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + 0.15, q = 3.0 + (i % 3) * 0.65, L = 2.4 + (i * 5 % 4) * 0.8; if (Math.sin(a) > 0.75) continue; b.surf(1, 8, (u, v) => [Math.cos(a) * q + (u - 0.5) * 0.22 * (1.1 - v), 0.6 - v * L, Math.sin(a) * q, v > 0.6 ? 0x8a1822 : 0x33402a]); }
    } else if (k === 'arm') { // 主臂：樹皮袖＋枯骨前臂＋長爪
      b.loft([[0, 0.5, 0, 0.62, 0.62, B], [0, -0.6, 0, 0.55, 0.55, E], [0, -1.9, -0.05, 0.38, 0.38, B], [0, -2.9, 0, 0.44, 0.44, D], [0, -4.2, 0.4, 0.27, 0.27, Q], [0, -5.3, 0.85, 0.22, 0.2, P]], { seg: 12, sub: 4, lobes: 5, amp: 0.12 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.loft([[Math.cos(a) * 0.38, -2.6, Math.sin(a) * 0.38, 0.12, 0.12, D], [Math.cos(a) * 0.42, -3.5, Math.sin(a) * 0.42 + 0.15, 0.1, 0.1, B], [Math.cos(a) * 0.7, -4.3 - (i % 2) * 0.5, Math.sin(a) * 0.7 + 0.3, 0.01, 0.01, E]], { seg: 5 }); }
      b.loft([[0, -2.8, -0.3, 0.2, 0.2, D], [0, -2.6, -0.9, 0.12, 0.12, B], [0, -2.0, -1.4, 0.01, 0.01, E]], { seg: 6 });
      b.orb(0, -5.55, 0.95, 0.42, 0.42, 0.2, P, 12);
      for (let f = -2; f <= 2; f++) { const x = f * 0.18, l = 1 - Math.abs(f) * 0.12; b.loft([[x, -5.75, 1.0, 0.1, 0.1, P], [x * 2.1, -6.4 * (0.98 + l * 0.02), 1.3, 0.075, 0.075, Q], [x * 2.5, -6.55 - l * 0.35, 1.45, 0.1, 0.1, P], [x * 2.8, -6.7 - l * 0.9, 1.35, 0.065, 0.065, P], [x * 2.7, -6.9 - l * 1.55, 0.95, 0.01, 0.01, V]], { seg: 7 }); }
    } else { // 千手輪的枯枝鬼手（三種長度）
      const L = 3.4 + (+k.slice(4)) * 0.85;
      b.loft([[0, -0.4, 0, 0.3, 0.3, D], [0, L * 0.3, 0.12, 0.2, 0.2, Q], [0, L * 0.52, 0, 0.24, 0.24, P], [0, L * 0.85, 0.1, 0.14, 0.14, P], [0, L, 0.15, 0.17, 0.15, P]], { seg: 9, sub: 3, lobes: 4, amp: 0.08 });
      b.orb(0, L + 0.28, 0.2, 0.33, 0.36, 0.15, P, 10);
      for (let f = -2; f <= 2; f++) { const x = f * 0.15, q = 1 - Math.abs(f) * 0.1, th = Math.abs(f) === 2 ? 0.5 : 1; b.loft([[x, L + 0.45 * th, 0.2, 0.085, 0.085, P], [x * 2.2, L + 0.5 * th + 0.45 * q, 0.42, 0.06, 0.06, Q], [x * 2.6, L + 0.5 * th + 0.85 * q, 0.62, 0.075, 0.075, P], [x * 2.7, L + 0.5 * th + 1.25 * q, 0.98, 0.01, 0.01, V]], { seg: 6 }); }
    }
    return b.build();
  });

  // 千手樹妖・姥姥：佝僂老嫗自千年妖樹中長出，白髮垂腰、肋間血心搏動、背後千手鬼輪
  function createLaolaoBossMesh() {
    const root = new THREE.Group(), body = new THREE.Group(), TAU = Math.PI * 2; root.add(body);
    const bMat = _sculptMat({ rough: 0.9, ns: 1.3, bump: 0.16, vary: 0.75, grain: [2.2, 0.45, 2.2], rim: 0.55, rimC: 0x58c890, crack: 0.9, cs: 0.7, cw: 0.06, hot: 0xff7080, warm: 0xd01028, emissive: 0x3b1214, ei: 0.35 });
    const pMat = _sculptMat({ rough: 0.65, ns: 2.4, bump: 0.05, vary: 0.55, grain: [2, 0.5, 2], rim: 0.5, rimC: 0x90ffc8, emissive: 0x3b1214, ei: 0.3 });
    const cMat = _sculptMat({ rough: 0.25, ns: 1.6, bump: 0.12, vary: 0.4, env: 0.3, crack: 2.2, cs: 1.4, cw: 0.2, hot: 0xff9080, warm: 0xff1a30, rim: 1.2, rimC: 0xff4058, emissive: 0x3b1214, ei: 1.0 });
    const vineMat = _sculptMat({ rough: 0.4, ns: 2, vary: 0.4, env: 0.25, emissive: 0x8a0a1c, ei: 0.7, rim: 0.6, rimC: 0xff4050 });
    const hairMat = _sculptMat({ rough: 0.6, ns: 3, vary: 0.4, grain: [4, 0.4, 4], sway: 0.35, rim: 0.4, rimC: 0xa0ffd0, emissive: 0x20302a, ei: 0.5 });
    const leafMat = _sculptMat({ rough: 0.8, ns: 1, vary: 0.4, sway: 0.12, rim: 0.4, rimC: 0xff5060, emissive: 0x300a0c, ei: 0.5 });
    const add = (p, k, mat) => { const m = new THREE.Mesh(_laoGeo(k), mat); p.add(m); return m; };
    const spr = (p, c, s, o, x, y, z) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: _texGlow(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.set(s, s, 1); m.position.set(x, y, z); p.add(m); return m; };
    add(body, 'trunk', bMat); add(body, 'vines', vineMat);

    // 八條會爬行的巨根
    const roots = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rg = new THREE.Group(); rg.position.set(Math.cos(a) * 1.4, 2.8, Math.sin(a) * 1.4); rg.rotation.order = 'YXZ'; rg.rotation.y = -a + Math.PI * 0.5; add(rg, 'root', bMat).scale.set(i % 2 ? 1 : -1, 1, 0.85 + (i % 3) * 0.14); body.add(rg); roots.push({ grp: rg, phase: i * 0.8 }); }

    // 肋間搏動的精血樹心
    const bloodCore = new THREE.Group(); bloodCore.position.set(0, 6.8, 1.35);
    const heart = new THREE.Mesh(_efxG('laoheart', () => { const b = _loftBuilder(), V = 0xc01c30; b.loft([[0, -1.05, 0.1, 0.12, 0.12, V], [0.05, -0.55, 0.1, 0.52, 0.46, V], [0, 0.1, 0, 0.78, 0.62, V], [-0.05, 0.6, 0, 0.6, 0.5, V], [0, 0.9, 0, 0.2, 0.2, V]], { seg: 16 }); for (const s of [-1, 1]) b.loft([[s * 0.25, 0.5, 0, 0.2, 0.2, V], [s * 0.4, 1.1, -0.1, 0.17, 0.17, 0x701020], [s * 0.9, 1.5, -0.5, 0.1, 0.1, 0x701020]], { seg: 8 }); return b.build(); }), cMat);
    bloodCore.add(heart); spr(bloodCore, 0xff2038, 5.2, 0.8, 0, 0, 0.6); body.add(bloodCore);

    // 首級：慘白木面、左碧右赤雙瞳、白髮
    const head = new THREE.Group(); head.position.set(0, 9.75, 1.45); head.rotation.x = 0.16; head.scale.setScalar(1.18); body.add(head);
    add(head, 'head', pMat); const hair = add(head, 'hair', hairMat); hair.frustumCulled = false;
    for (const s of [-1, 1]) { const e = new THREE.Mesh(_gBall(), new THREE.MeshBasicMaterial({ color: s < 0 ? 0x9affd0 : 0xff6a70 })); e.scale.set(0.12, 0.085, 0.07); e.position.set(s * 0.37, 0.2, 0.92); head.add(e); spr(head, s < 0 ? 0x30ff98 : 0xff2030, 1.15, 0.85, s * 0.38, 0.2, 1.05); }

    // 枯枝冠、血葉與六盞妖魂燈籠
    const crownGrp = new THREE.Group(); crownGrp.position.set(0, 10.6, 0.4); body.add(crownGrp); add(crownGrp, 'crown', bMat); add(crownGrp, 'leaves', leafMat).frustumCulled = false;
    const lanterns = [], cage = _efxG('laolantern', () => { const b = _loftBuilder(), D = 0x3a2418; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); b.loft([[c * 0.12, 0.55, s * 0.12, 0.04, 0.04, D], [c * 0.42, 0.15, s * 0.42, 0.04, 0.04, D], [c * 0.38, -0.3, s * 0.38, 0.04, 0.04, D], [c * 0.1, -0.6, s * 0.1, 0.03, 0.03, D]], { seg: 5, sub: 2 }); } b.loft([[0, 1.5, 0, 0.03, 0.03, D], [0, 0.5, 0, 0.03, 0.03, D]], { seg: 5, sub: 1 }); b.orb(0, 0.55, 0, 0.24, 0.1, 0.24, D, 8); b.tuft([0, -0.55, 0], [0, -1.3, 0], 0.07, 0x8a1420, 0x8a1420); return b.build(); });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, gp = new THREE.Group(), col = i % 2 ? 0x46ffa0 : 0xff3848; gp.position.set(Math.cos(a) * 4.4, -0.9, Math.sin(a) * 4.4); const soul = new THREE.Mesh(_gBall(), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xc8ffe4 : 0xffc0c0 })); soul.scale.set(0.22, 0.3, 0.22); gp.add(soul, new THREE.Mesh(cage, bMat)); spr(gp, col, 2.8, 0.8, 0, 0, 0); crownGrp.add(gp); lanterns.push({ mesh: gp, phase: i * 1.05 }); }

    const mkArm = (s) => { const ag = new THREE.Group(); ag.position.set(s * 2.35, 8.2, 0.6); add(ag, 'arm', pMat).scale.x = s; body.add(ag); return ag; };
    const armL = mkArm(-1), armR = mkArm(1);

    // 千手鬼輪：荊棘血環＋十八鬼手
    const thousandHandsWheel = new THREE.Group(); thousandHandsWheel.position.set(0, 7.6, -1.65); body.add(thousandHandsWheel);
    thousandHandsWheel.add(new THREE.Mesh(_efxG('laowheel', () => { const b = _loftBuilder(); for (let j = 0; j < 3; j++) b.loft(Array.from({ length: 61 }, (_, i) => { const a = i / 60 * TAU, w = a * 9 + j * 2.09, q = 3.9 + Math.cos(w) * 0.24; return [Math.cos(a) * q, Math.sin(a) * q, Math.sin(w) * 0.24, 0.14, 0.14, j ? 0x5a2020 : 0x8a1420]; }), { seg: 6, sub: 2 }); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = i % 2 ? 3.3 : 4.5, c = Math.cos(a), s = Math.sin(a); b.loft([[c * 3.9, s * 3.9, 0, 0.09, 0.09, 0x5a2020], [c * q, s * q, 0.25, 0.01, 0.01, 0xd08070]], { seg: 5, sub: 1 }); } return b.build(); }), vineMat));
    const ghostArms = [];
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, ga = new THREE.Group(); ga.position.set(Math.cos(a) * 4.0, Math.sin(a) * 4.0, (i % 2) * 0.35); ga.rotation.z = a - Math.PI * 0.5; add(ga, 'hand' + i % 3, i % 3 === 1 ? bMat : pMat).scale.x = i % 2 ? 1 : -1; thousandHandsWheel.add(ga); ghostArms.push({ grp: ga, baseZ: a - Math.PI * 0.5, phase: i * 0.65 }); }
    return { root, body, roots, bloodCore, armL, armR, thousandHandsWheel, ghostArms, lanterns, flashMaterials: [bMat, pMat, cMat] };
  }

  // 【千手抓天 / 鬼手連拍】蒼白枯木巨爪鬼手

  // 【十歲屠村之夜】夢魘黑衣神秘人剪影（10 萬血 · 揮出 4,500 傷赤金斬擊！）
  function createNightmareShadowSilhouetteMesh() {
    const grp = new THREE.Group();
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x09080c, emissive: 0x26060a, emissiveIntensity: 0.45, roughness: 0.85 });
    const eyeGoldMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0xff4228 });
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.4, 8), blackMat); cloak.position.y = 1.7;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 8), blackMat); head.position.y = 3.55;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.1, 7), blackMat); hood.position.set(0, 3.9, -0.1);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.08), eyeGoldMat); eyeL.position.set(-0.18, 3.6, 0.46);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.08), eyeGoldMat); eyeR.position.set(0.18, 3.6, 0.46);
    const armR = new THREE.Group(); armR.position.set(0.85, 2.75, 0.2);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.4, 0.42), bladeMat);
    blade.position.set(0, 0.5, 1.1); blade.rotation.x = 0.85;
    armR.add(blade);
    const aura = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.1, 20), new THREE.MeshBasicMaterial({ color: 0xff3b28, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }));
    aura.rotation.x = -Math.PI * 0.5; aura.position.y = 0.14;
    grp.add(cloak, head, hood, eyeL, eyeR, armR, aura);
    grp.userData = { armR, aura };
    return grp;
  }

  // 【木・千手藤獄】（玩家獎勵神通）：8 隻青靈巨木手環形合攏抓取敵人 3 秒！
  function createPlayerThousandHandsPrisonMesh(radius = 10.0) {
    const grp = new THREE.Group();
    const jadeWoodMat = new THREE.MeshStandardMaterial({ color: 0x1eb864, emissive: 0x0c6b38, emissiveIntensity: 0.65, roughness: 0.45 });
    const glowTipMat = new THREE.MeshBasicMaterial({ color: 0x7dffbe });
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius - 1.2, radius, 28),
      new THREE.MeshBasicMaterial({ color: 0x4effa6, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI * 0.5; ring.position.y = 0.2;
    grp.add(ring);
    const hands = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const hg = new THREE.Group();
      hg.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
      hg.rotation.y = -a - Math.PI * 0.5;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.75, 6.2, 6), jadeWoodMat);
      arm.position.set(0, 3.0, 1.4); arm.rotation.x = 0.35;
      const palm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), glowTipMat);
      palm.position.set(0, 6.0, 2.6);
      hg.add(arm, palm);
      grp.add(hg);
      hands.push(hg);
    }
    grp.userData = { hands, ring };
    return grp;
  }

  // ============================================================================
  // 懸空山巔 Boss：【金翅大鵬王】（精雕 11m 高威嚴人型金甲大鵬帝王＋三層 32m 翼展純金烈羽雙翼＋太陽神輪！）
  // ============================================================================
  function createRocKingBossMesh() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4d7b4, emissive: 0x3b2208, emissiveIntensity: 0.14, roughness: 0.48 });
    const hairGoldMat = new THREE.MeshStandardMaterial({ color: 0xe8a828, emissive: 0x6e3b04, emissiveIntensity: 0.36, roughness: 0.34 });
    const hairTipMat = new THREE.MeshStandardMaterial({ color: 0xd63618, emissive: 0x6b1004, emissiveIntensity: 0.45, roughness: 0.36 });
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x181312, emissive: 0x120a04, emissiveIntensity: 0.22, metalness: 0.86, roughness: 0.24 });
    const goldArmorMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xb06506, emissiveIntensity: 0.56, metalness: 0.94, roughness: 0.15, side: THREE.DoubleSide });
    const sunGoldMat = new THREE.MeshStandardMaterial({ color: 0xfff5b0, emissive: 0xf29f12, emissiveIntensity: 0.9, metalness: 0.95, roughness: 0.1, side: THREE.DoubleSide });
    const crimsonSilkMat = new THREE.MeshStandardMaterial({ color: 0xc92212, emissive: 0x730c04, emissiveIntensity: 0.48, roughness: 0.38, side: THREE.DoubleSide });
    const featherGlowMat = new THREE.MeshStandardMaterial({ color: 0xffe470, emissive: 0xe6840c, emissiveIntensity: 0.82, metalness: 0.85, roughness: 0.16, side: THREE.DoubleSide });
    const featherCrimsonMat = new THREE.MeshStandardMaterial({ color: 0xff4c1a, emissive: 0xc21e06, emissiveIntensity: 0.86, roughness: 0.22, side: THREE.DoubleSide });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff8a6 });
    const flashMaterials = [goldArmorMat, sunGoldMat, obsidianMat, featherGlowMat];

    // Helper: 精雕漸細鋒利羽刃（取代方塊，真正羽片輪廓！）
    const makeFeatherGeo = (len, width) => {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.quadraticCurveTo(width * 0.58, len * 0.28, width * 0.44, len * 0.72);
      sh.lineTo(0, len);
      sh.lineTo(-width * 0.44, len * 0.72);
      sh.quadraticCurveTo(-width * 0.58, len * 0.28, 0, 0);
      sh.closePath();
      return new THREE.ShapeGeometry(sh, 8);
    };

    // 1. 倒三角健美帝王軀幹＋分片黑金戰鎧＋胸口旋轉烈陽金核 (y: 4.5 .. 8.3m)
    const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 0.88, 2.35, 12), obsidianMat);
    upperTorso.scale.set(1.18, 1.0, 0.7);
    upperTorso.position.set(0, 6.95, 0);
    const waistCore = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 1.25, 12), obsidianMat);
    waistCore.scale.set(1.12, 1.0, 0.72);
    waistCore.position.set(0, 5.25, 0);
    body.add(upperTorso, waistCore);

    // 精雕左右分片金色胸甲＋高立帝王領鎧
    for (const s of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.38, 0.62), goldArmorMat);
      pec.position.set(s * 0.62, 7.12, 0.58);
      pec.rotation.y = -s * 0.24;
      pec.rotation.z = -s * 0.08;
      const ribTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.5), sunGoldMat);
      ribTrim.position.set(s * 0.56, 6.22, 0.62);
      ribTrim.rotation.z = s * 0.22;
      body.add(pec, ribTrim);
    }
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.84, 0.72, 12, 1, true, Math.PI * 0.35, Math.PI * 1.3), goldArmorMat);
    collar.position.set(0, 8.22, -0.05);
    const solarCore = new THREE.Group();
    solarCore.position.set(0, 7.05, 0.98);
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), sunGoldMat);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 6, 18), featherCrimsonMat);
    solarCore.add(coreGem, coreRing);
    body.add(collar, solarCore);

    // 獸首金腰帶＋分片戰裙甲＋雙叉飄飛赤金帝袍！
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.08, 0.44, 12), goldArmorMat);
    belt.scale.set(1.14, 1.0, 0.76);
    belt.position.set(0, 4.78, 0.02);
    const beltCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), sunGoldMat);
    beltCrest.position.set(0, 4.78, 0.86);
    body.add(belt, beltCrest);

    // 左右四片精雕戰裙護甲（取代死板長方塊！）
    for (const s of [-1, 1]) {
      const hipPlate = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.25, 4), goldArmorMat);
      hipPlate.scale.set(1.1, 1.0, 0.35);
      hipPlate.rotation.x = Math.PI;
      hipPlate.rotation.z = s * 0.16;
      hipPlate.position.set(s * 1.08, 3.68, 0.08);
      body.add(hipPlate);
    }
    // 飄逸分叉赤金戰袍前擺與後擺
    const frontBanner = new THREE.Mesh(makeFeatherGeo(2.85, 1.12), crimsonSilkMat);
    frontBanner.rotation.x = Math.PI - 0.18;
    frontBanner.position.set(0, 4.58, 0.76);
    const frontTrim = new THREE.Mesh(makeFeatherGeo(2.92, 0.42), sunGoldMat);
    frontTrim.rotation.x = Math.PI - 0.18;
    frontTrim.position.set(0, 4.58, 0.82);
    body.add(frontBanner, frontTrim);

    for (const s of [-1, 1]) {
      const ribbon = new THREE.Mesh(makeFeatherGeo(4.5, 1.35), crimsonSilkMat);
      ribbon.rotation.x = Math.PI + 0.32;
      ribbon.rotation.z = s * 0.18;
      ribbon.position.set(s * 0.62, 4.65, -0.74);
      const ribbonEdge = new THREE.Mesh(makeFeatherGeo(4.65, 0.36), sunGoldMat);
      ribbonEdge.rotation.x = Math.PI + 0.32;
      ribbonEdge.rotation.z = s * 0.18;
      ribbonEdge.position.set(s * 0.62, 4.65, -0.78);
      body.add(ribbon, ribbonEdge);
    }

    // 疊層大鵬展翼護肩（三層上揚鋒利金羽肩鎧！）
    for (const s of [-1, 1]) {
      for (let tier = 0; tier < 3; tier++) {
        const shBlade = new THREE.Mesh(makeFeatherGeo(2.05 - tier * 0.25, 0.92 - tier * 0.1), tier === 1 ? sunGoldMat : goldArmorMat);
        shBlade.position.set(s * (1.28 + tier * 0.24), 7.62 + tier * 0.22, 0.05 - tier * 0.06);
        shBlade.rotation.z = -s * (1.05 - tier * 0.18);
        shBlade.rotation.y = s * 0.2;
        body.add(shBlade);
      }
    }

    // 2. 俊美冷峻妖王頭像、額間金鵬神印、烈金銳瞳、多層飄揚金紅長髮與【九翎金鵬帝冠】(y: 8.1 .. 11.4m)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.68, 10), skinMat);
    neck.position.set(0, 8.28, 0.06);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.74, 14, 12), skinMat);
    head.scale.set(0.88, 1.08, 0.94);
    head.position.set(0, 9.08, 0.14);
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.68, 6), skinMat);
    jaw.rotation.x = Math.PI;
    jaw.scale.set(1.0, 1.0, 0.82);
    jaw.position.set(0, 8.52, 0.28);
    // 額間金鵬烈焰神印
    const browMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), featherCrimsonMat);
    browMark.scale.set(0.6, 1.4, 0.4);
    browMark.position.set(0, 9.36, 0.82);
    body.add(neck, head, jaw, browMark);

    for (const s of [-1, 1]) {
      const eyeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.06), eyeMat);
      eyeGlow.position.set(s * 0.24, 9.12, 0.8);
      eyeGlow.rotation.z = s * 0.2;
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.08), hairGoldMat);
      brow.position.set(s * 0.25, 9.26, 0.79);
      brow.rotation.z = -s * 0.24;
      // 兩側垂落臉頰的飄逸金紅鬢髮
      const sideLock = new THREE.Mesh(makeFeatherGeo(1.75, 0.28), hairGoldMat);
      sideLock.rotation.x = Math.PI - 0.1;
      sideLock.rotation.z = s * 0.14;
      sideLock.position.set(s * 0.56, 9.35, 0.36);
      body.add(eyeGlow, brow, sideLock);
    }

    // 九翎金鵬帝冠＋兩條隨風狂舞的帝王長赤翎！
    const crownBase = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.09, 6, 20), goldArmorMat);
    crownBase.rotation.x = Math.PI * 0.5;
    crownBase.position.set(0, 9.54, 0.14);
    const crownPeak = new THREE.Mesh(makeFeatherGeo(1.38, 0.52), sunGoldMat);
    crownPeak.position.set(0, 9.48, 0.76);
    crownPeak.rotation.x = -0.18;
    const crownRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), featherCrimsonMat);
    crownRuby.position.set(0, 9.72, 0.84);
    body.add(crownBase, crownPeak, crownRuby);

    for (const s of [-1, 1]) {
      const cWing = new THREE.Mesh(makeFeatherGeo(1.85, 0.48), sunGoldMat);
      cWing.position.set(s * 0.52, 9.55, 0.06);
      cWing.rotation.z = -s * 0.58;
      cWing.rotation.x = -0.25;
      // 帝王長紅翎（從頭冠向後上方優雅彎揚 3.6 公尺！）
      const longPlume = new THREE.Mesh(makeFeatherGeo(3.6, 0.32), featherCrimsonMat);
      longPlume.position.set(s * 0.42, 9.78, -0.22);
      longPlume.rotation.x = -1.08;
      longPlume.rotation.z = -s * 0.32;
      body.add(cWing, longPlume);
    }

    // 層次感金色披肩狂髮（7 束漸層長髮隨風飛揚）
    for (let h = -3; h <= 3; h++) {
      const hLen = 3.1 - Math.abs(h) * 0.25;
      const hairLock = new THREE.Mesh(makeFeatherGeo(hLen, 0.46), Math.abs(h) === 2 ? hairTipMat : hairGoldMat);
      hairLock.position.set(h * 0.22, 9.48, -0.56);
      hairLock.rotation.x = Math.PI + 0.42;
      hairLock.rotation.z = h * 0.1;
      body.add(hairLock);
    }

    // 3. 精雕人型雙臂＋肘部金翼鰭＋三刃能量金鵬利爪拳套 (talonL / talonR)
    const buildHumanArm = (side) => {
      const ag = new THREE.Group();
      ag.position.set(side * 1.54, 7.45, 0.06);
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 1.72, 10), obsidianMat);
      upperArm.position.set(side * 0.14, -0.82, 0);
      upperArm.rotation.z = side * 0.18;
      const elbowFin = new THREE.Mesh(makeFeatherGeo(1.25, 0.38), sunGoldMat);
      elbowFin.position.set(side * 0.36, -1.62, -0.18);
      elbowFin.rotation.x = -0.85;
      elbowFin.rotation.z = -side * 0.45;
      const vambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 1.65, 10), goldArmorMat);
      vambrace.position.set(side * 0.32, -2.28, 0.34);
      vambrace.rotation.x = -0.44;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), goldArmorMat);
      hand.position.set(side * 0.36, -3.05, 0.72);
      ag.add(upperArm, elbowFin, vambrace, hand);
      // 拳背三道修長鋒利金鵬利爪刃
      for (let c = -1; c <= 1; c++) {
        const clawBlade = new THREE.Mesh(makeFeatherGeo(1.65 - Math.abs(c) * 0.2, 0.18), c === 0 ? sunGoldMat : featherCrimsonMat);
        clawBlade.position.set(side * 0.36 + c * 0.14, -3.02, 0.82);
        clawBlade.rotation.x = Math.PI * 0.68;
        ag.add(clawBlade);
      }
      return ag;
    };
    const talonL = buildHumanArm(-1);
    const talonR = buildHumanArm(1);
    body.add(talonL, talonR);

    // 4. 修長人型雙腿＋鷹喙護膝＋【踏雲金翼戰靴】（凌空帝王站姿！）
    const buildHumanLeg = (side) => {
      const lg = new THREE.Group();
      lg.position.set(side * 0.62, 4.55, 0.0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 2.02, 10), obsidianMat);
      thigh.position.set(0, -1.0, side > 0 ? 0.26 : -0.1);
      thigh.rotation.x = side > 0 ? -0.36 : 0.14;
      const kneeGuard = new THREE.Mesh(makeFeatherGeo(0.95, 0.48), sunGoldMat);
      kneeGuard.position.set(0, -2.18, side > 0 ? 0.78 : 0.18);
      kneeGuard.rotation.x = -0.25;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 2.18, 10), goldArmorMat);
      shin.position.set(0, -3.02, side > 0 ? 0.42 : -0.45);
      shin.rotation.x = side > 0 ? 0.22 : 0.26;
      const boot = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.15, 6), obsidianMat);
      boot.rotation.x = Math.PI * 0.54;
      boot.position.set(0, -4.05, side > 0 ? 0.68 : -0.32);
      const ankleWing = new THREE.Mesh(makeFeatherGeo(1.15, 0.34), sunGoldMat);
      ankleWing.position.set(side * 0.28, -3.72, side > 0 ? 0.22 : -0.68);
      ankleWing.rotation.x = -0.95;
      ankleWing.rotation.z = -side * 0.35;
      lg.add(thigh, kneeGuard, shin, boot, ankleWing);
      return lg;
    };
    const legL = buildHumanLeg(-1);
    const legR = buildHumanLeg(1);
    body.add(legL, legR);

    // 5. 背後一對【32 公尺三層精雕純金大鵬雙翼】（翼骨＋肩羽層＋10根次級飛羽＋9根超長主烈羽！）
    const buildRocBackWing = (side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.72, 7.45, -0.78);

      // 拱形純金雙節翼骨＋翼肘金刃
      const bone1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 6.8, 8), sunGoldMat);
      bone1.position.set(side * 3.1, 2.25, -0.35);
      bone1.rotation.z = -side * 0.98;
      const elbowCrest = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 5), featherCrimsonMat);
      elbowCrest.position.set(side * 6.0, 4.65, -0.52);
      elbowCrest.rotation.z = -side * 0.42;
      const bone2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 9.6, 8), sunGoldMat);
      bone2.position.set(side * 10.2, 4.45, -0.72);
      bone2.rotation.z = -side * 1.48;
      wg.add(bone1, elbowCrest, bone2);

      // 第一層：肩部覆羽（9 片華麗金紅層疊小羽）
      for (let c = 0; c < 9; c++) {
        const t = c / 8;
        const fx = side * (1.2 + t * 11.2);
        const fy = 0.6 + Math.sin(t * Math.PI * 0.72) * 3.8;
        const cov = new THREE.Mesh(makeFeatherGeo(2.8 + t * 0.8, 0.88), c % 2 === 0 ? goldArmorMat : featherCrimsonMat);
        cov.position.set(fx, fy, -0.45 - t * 0.35);
        cov.rotation.z = -side * (2.15 - t * 0.45);
        cov.rotation.y = -side * 0.18;
        wg.add(cov);
      }

      // 第二層：10 根弧形次級飛羽（明亮純金流光羽刃）
      for (let m = 0; m < 10; m++) {
        const t = m / 9;
        const fx = side * (1.5 + t * 12.2);
        const fy = 0.4 + Math.sin(t * Math.PI * 0.75) * 3.6;
        const sec = new THREE.Mesh(makeFeatherGeo(4.8 + t * 2.4, 1.05), m % 3 === 1 ? sunGoldMat : featherGlowMat);
        sec.position.set(fx, fy, -0.58 - t * 0.42);
        sec.rotation.z = -side * (2.52 - t * 0.72);
        sec.rotation.y = -side * 0.2;
        wg.add(sec);
      }

      // 第三層：9 根霸氣展開超長主飛羽（向翼尖華麗張開，最長達 10.5 公尺！）
      for (let p = 0; p < 9; p++) {
        const t = p / 8;
        const fx = side * (4.2 + t * 10.8);
        const fy = 2.6 + Math.sin(t * Math.PI * 0.68) * 2.2;
        const pLen = 6.8 + t * 3.8;
        const pri = new THREE.Mesh(makeFeatherGeo(pLen, 1.18), p >= 6 ? featherCrimsonMat : (p % 2 === 0 ? sunGoldMat : featherGlowMat));
        pri.position.set(fx, fy, -0.72 - t * 0.52);
        pri.rotation.z = -side * (2.28 - t * 0.88);
        pri.rotation.y = -side * 0.24;
        wg.add(pri);
      }

      return wg;
    };
    const wingL = buildRocBackWing(-1);
    const wingR = buildRocBackWing(1);
    body.add(wingL, wingR);

    // 6. 背後雙層【烈陽大鵬神輪】（12 道光芒尖刺＋內外雙金環，死亡時會震撼碎裂！）
    const backHalo = new THREE.Group();
    backHalo.position.set(0, 8.5, -1.35);
    const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.14, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.78 }));
    const haloInner = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.09, 6, 28), new THREE.MeshBasicMaterial({ color: 0xff7b18, transparent: true, opacity: 0.72 }));
    backHalo.add(haloOuter, haloInner);
    const spokeMat = new THREE.MeshBasicMaterial({ color: 0xfff5b8, transparent: true, opacity: 0.82 });
    for (let r = 0; r < 12; r++) {
      const a = (r / 12) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, r % 2 === 0 ? 1.45 : 0.9, 4), spokeMat);
      sp.position.set(Math.cos(a) * 3.65, Math.sin(a) * 3.65, 0);
      sp.rotation.z = a - Math.PI * 0.5;
      backHalo.add(sp);
    }
    body.add(backHalo);

    return { root, body, wingL, wingR, talonL, talonR, legL, legR, tail: backHalo, solarCore, flashMaterials };
  }

  // 【金翅大鵬王死亡過場用：漫天飄落金紅大鵬羽毛】
  function createRocFallingFeatherMesh(isCrimson = false) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.quadraticCurveTo(0.45, 0.9, 0.34, 2.1);
    sh.lineTo(0, 3.0);
    sh.lineTo(-0.34, 2.1);
    sh.quadraticCurveTo(-0.45, 0.9, 0, 0);
    sh.closePath();
    const mat = new THREE.MeshBasicMaterial({
      color: isCrimson ? 0xff5a22 : 0xffe46b,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    return new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), mat);
  }

  // 【金翅大鵬王死亡覺醒用：時間之力・青金時間星輪法陣】
  function createRocTimeClockRingMesh() {
    const grp = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.TorusGeometry(16, 0.45, 8, 48), new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.88, depthWrite: false }));
    outer.rotation.x = Math.PI * 0.5;
    const inner = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.28, 6, 36), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85, depthWrite: false }));
    inner.rotation.x = Math.PI * 0.5;
    const handLong = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 13.5), new THREE.MeshBasicMaterial({ color: 0xfff8cc, transparent: true, opacity: 0.92, depthWrite: false }));
    handLong.position.z = -5.2;
    const handShort = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 8.8), new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.92, depthWrite: false }));
    handShort.rotation.y = 1.1; handShort.position.set(3.2, 0, -1.6);
    grp.add(outer, inner, handLong, handShort);
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, h % 3 === 0 ? 2.4 : 1.3), new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.86, depthWrite: false }));
      tick.position.set(Math.cos(a) * 14.2, 0, Math.sin(a) * 14.2);
      tick.rotation.y = -a + Math.PI * 0.5;
      grp.add(tick);
    }
    grp.userData = { outer, inner, handLong, handShort };
    return grp;
  }

  // 【金翅大鵬王・炙熱吐息光線】（多層太陽螺旋光柱：口前雙旋轉法陣＋三層雷射柱＋雙螺旋烈焰光帶＋高速前衝能量環！）
  function createRocSolarBeamMesh() {
    const grp = new THREE.Group();

    // 1. 三層同軸高能光柱（熾白核心 ＋ 亮金電漿層 ＋ 熾橙外暈）
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.35, 1.0, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfffef0, transparent: true, opacity: 0.98, side: THREE.DoubleSide, depthWrite: false })
    );
    core.rotation.x = Math.PI * 0.5; core.position.z = 0.5;

    const mid = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 2.8, 1.0, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    mid.rotation.x = Math.PI * 0.5; mid.position.z = 0.5;

    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 4.6, 1.0, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff6b08, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
    );
    outer.rotation.x = Math.PI * 0.5; outer.position.z = 0.5;

    // 2. 雙螺旋烈焰能量絲帶（隨光柱高速旋轉纏繞，超有動畫大招質感！）
    const helixGroup = new THREE.Group();
    const helixMatA = new THREE.MeshBasicMaterial({ color: 0xfff5b8, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    const helixMatB = new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
    for (let strand = 0; strand < 2; strand++) {
      const phase0 = strand * Math.PI;
      const mat = strand === 0 ? helixMatA : helixMatB;
      for (let s = 0; s < 14; s++) {
        const t = (s + 0.5) / 14;
        const ang = phase0 + t * Math.PI * 6.0;
        const rad = 2.1 + t * 1.1;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.085), mat);
        seg.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, t);
        seg.rotation.z = ang + Math.PI * 0.5;
        helixGroup.add(seg);
      }
    }

    // 3. 5 道沿光柱向前奔湧的高壓能量衝擊環
    const pulseRings = [];
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe875, transparent: true, opacity: 0.82, depthWrite: false });
    for (let r = 0; r < 5; r++) {
      const rg = new THREE.Mesh(new THREE.TorusGeometry(2.6 + r * 0.25, 0.22, 6, 20), ringMat);
      rg.position.z = (r + 0.5) / 5;
      rg.scale.z = 0.04;
      grp.add(rg);
      pulseRings.push({ mesh: rg, phase: r / 5 });
    }

    // 4. 口前雙層逆向旋轉太陽法陣＋烈日核心球（保持恆定比例不隨光柱拉長變形）
    const muzzleGrp = new THREE.Group();
    const muzzleCore = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfffbe6, transparent: true, opacity: 0.94, depthWrite: false }));
    const muzzleRing1 = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.32, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.92, depthWrite: false }));
    const muzzleRing2 = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.22, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff7b14, transparent: true, opacity: 0.8, depthWrite: false }));
    muzzleGrp.add(muzzleCore, muzzleRing1, muzzleRing2);
    muzzleGrp.scale.z = 0.04;

    grp.add(core, mid, outer, helixGroup, muzzleGrp);
    grp.userData = { core, mid, outer, helixGroup, pulseRings, muzzleGrp, muzzleRing1, muzzleRing2 };
    return grp;
  }

  // 【吐息落點焦炎爆裂特效】（光線掃過地面時持續噴湧的焦金岩漿裂縫＋火柱＋飛濺火星！）
  let _rocImpactTexCache = null;
  function _getRocImpactTex() {
    if (_rocImpactTexCache) return _rocImpactTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.translate(128, 128);
    const rad = g.createRadialGradient(0, 0, 8, 0, 0, 122);
    rad.addColorStop(0, 'rgba(255, 252, 210, 0.95)');
    rad.addColorStop(0.35, 'rgba(255, 178, 30, 0.78)');
    rad.addColorStop(0.7, 'rgba(255, 72, 12, 0.42)');
    rad.addColorStop(1, 'rgba(60, 16, 0, 0)');
    g.fillStyle = rad; g.fillRect(-128, -128, 256, 256);
    g.strokeStyle = 'rgba(255, 240, 140, 0.85)'; g.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath(); g.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); g.lineTo(Math.cos(a) * 112, Math.sin(a) * 112); g.stroke();
    }
    _rocImpactTexCache = new THREE.CanvasTexture(c);
    return _rocImpactTexCache;
  }

  function createRocBeamImpactMesh() {
    const grp = new THREE.Group();
    const scorch = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshBasicMaterial({ map: _getRocImpactTex(), transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
    );
    scorch.rotation.x = -Math.PI * 0.5; scorch.position.y = 0.22;

    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(4.8, 14.5, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffb824, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false })
    );
    plume.rotation.x = Math.PI; plume.position.y = 7.2;

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.2, 0.48, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe878, transparent: true, opacity: 0.85, depthWrite: false })
    );
    shockRing.rotation.x = Math.PI * 0.5; shockRing.position.y = 0.6;

    const sparks = [];
    const spMat = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.9, depthWrite: false });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.2, 4), spMat);
      sp.position.set(Math.cos(a) * 3.5, 2.0 + (i % 3) * 1.8, Math.sin(a) * 3.5);
      sp.rotation.z = -Math.cos(a) * 0.5;
      sp.rotation.x = Math.sin(a) * 0.5;
      grp.add(sp);
      sparks.push({ mesh: sp, angle: a, phase: i * 0.62 });
    }
    grp.add(scorch, plume, shockRing);
    grp.userData = { scorch, plume, shockRing, sparks };
    return grp;
  }

  // 【狂風】（會動、會翻湧的遮天黃金颶風牆！流動風紋貼圖＋獨立翻飛金羽＋高速抽離風切絲帶＋翻滾漩渦弧環！）
  let _rocGaleWindTexCache = null;
  function _getRocGaleWindTex() {
    if (_rocGaleWindTexCache) return _rocGaleWindTexCache;
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 256);
    // 多層流動斜向氣流條紋與亮白風壓切痕
    for (let i = 0; i < 28; i++) {
      const y = (i / 28) * 256;
      const h = 4 + (i % 4) * 4;
      const grad = g.createLinearGradient(0, y, 512, y);
      grad.addColorStop(0, 'rgba(255, 224, 96, 0.04)');
      grad.addColorStop(0.25, i % 3 === 0 ? 'rgba(255, 252, 220, 0.88)' : 'rgba(255, 212, 72, 0.62)');
      grad.addColorStop(0.55, 'rgba(255, 168, 32, 0.18)');
      grad.addColorStop(0.8, i % 2 === 0 ? 'rgba(255, 246, 170, 0.78)' : 'rgba(255, 196, 52, 0.5)');
      grad.addColorStop(1, 'rgba(255, 224, 96, 0.04)');
      g.fillStyle = grad;
      g.fillRect(0, y, 512, h);
    }
    // 細銳高速氣流白線
    g.strokeStyle = 'rgba(255, 255, 235, 0.92)';
    g.lineWidth = 2.5;
    for (let k = 0; k < 16; k++) {
      const y0 = (k / 16) * 256;
      g.beginPath();
      g.moveTo((k * 73) % 512, y0);
      g.quadraticCurveTo(((k * 73 + 140) % 512), y0 + 14, ((k * 73 + 280) % 512), y0 - 8);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.2, 1.5);
    _rocGaleWindTexCache = tex;
    return tex;
  }

  function createRocGaleWaveMesh(scale = 1.0) {
    const grp = new THREE.Group();
    const s = scale;
    const baseTex = _getRocGaleWindTex();
    const outerTex = baseTex.clone ? baseTex.clone() : baseTex;
    outerTex.needsUpdate = true;
    const midTex = baseTex.clone ? baseTex.clone() : baseTex;
    midTex.needsUpdate = true;
    const coreTex = baseTex.clone ? baseTex.clone() : baseTex;
    coreTex.needsUpdate = true;

    // 1. 三層弧形立體高聳風牆（綁定流動風紋貼圖，每一幀像真實狂風壓境般翻騰捲動！）
    const wallOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(11.6 * s, 14.4 * s, 13.0 * s, 24, 1, true, -Math.PI * 0.44, Math.PI * 0.88),
      new THREE.MeshBasicMaterial({ map: outerTex, color: 0xffa818, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false })
    );
    wallOuter.position.set(0, 5.8 * s, -4.6 * s);

    const wallMid = new THREE.Mesh(
      new THREE.CylinderGeometry(9.8 * s, 12.2 * s, 9.8 * s, 24, 1, true, -Math.PI * 0.4, Math.PI * 0.8),
      new THREE.MeshBasicMaterial({ map: midTex, color: 0xffe066, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
    );
    wallMid.position.set(0, 4.5 * s, -3.5 * s);

    const wallCore = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6 * s, 9.9 * s, 5.8 * s, 22, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
      new THREE.MeshBasicMaterial({ map: coreTex, color: 0xfffef0, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false })
    );
    wallCore.position.set(0, 3.1 * s, -2.4 * s);

    // 2. 四層獨立翻滾脈動的氣流漩渦弧環
    const vortexRings = new THREE.Group();
    const vortexList = [];
    const vrMat = new THREE.MeshBasicMaterial({ color: 0xfff2a6, transparent: true, opacity: 0.82, depthWrite: false });
    for (let v = 0; v < 4; v++) {
      const vr = new THREE.Mesh(new THREE.TorusGeometry((9.2 + v * 1.45) * s, (0.36 - v * 0.04) * s, 6, 28, Math.PI * 0.95), vrMat);
      const baseY = (1.6 + v * 2.9) * s;
      vr.rotation.x = Math.PI * 0.5 + (v % 2 === 0 ? 0.16 : -0.16);
      vr.rotation.z = -Math.PI * 0.47;
      vr.position.set(0, baseY, -3.5 * s);
      vortexRings.add(vr);
      vortexList.push({ mesh: vr, baseY, idx: v, phase: v * 1.55 });
    }

    // 3. 16 片各自在狂風中翻滾螺旋狂飆的【精雕金紅利羽】
    const feathersGroup = new THREE.Group();
    const feathersList = [];
    const fSh = new THREE.Shape();
    fSh.moveTo(0, 0); fSh.quadraticCurveTo(0.42 * s, 1.0 * s, 0.32 * s, 2.3 * s); fSh.lineTo(0, 3.4 * s);
    fSh.lineTo(-0.32 * s, 2.3 * s); fSh.quadraticCurveTo(-0.42 * s, 1.0 * s, 0, 0); fSh.closePath();
    const fGeo = new THREE.ShapeGeometry(fSh, 6);
    const featherGoldMat = new THREE.MeshBasicMaterial({ color: 0xffe875, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
    const featherRedMat = new THREE.MeshBasicMaterial({ color: 0xff5a22, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    for (let f = 0; f < 16; f++) {
      const a0 = ((f / 15) - 0.5) * Math.PI * 0.82;
      const rad = (9.8 + (f % 4) * 1.4) * s;
      const baseY = (1.2 + (f % 5) * 2.3) * s;
      const fm = new THREE.Mesh(fGeo, f % 3 === 0 ? featherRedMat : featherGoldMat);
      fm.position.set(Math.sin(a0) * rad, baseY, Math.cos(a0) * rad - 4.0 * s);
      feathersGroup.add(fm);
      feathersList.push({ mesh: fm, a0, rad, baseY, phase: f * 0.78, spin: (f % 2 === 0 ? 1 : -1) * (8.0 + (f % 4) * 2.5) });
    }

    // 4. 12 道高速向後抽離的【白色破空風切流光線】（讓狂風速度感與流動感瞬間爆棚！）
    const windStreaksGroup = new THREE.Group();
    const windStreaksList = [];
    const streakMat = new THREE.MeshBasicMaterial({ color: 0xfffce6, transparent: true, opacity: 0.82, depthWrite: false });
    for (let k = 0; k < 12; k++) {
      const a = ((k / 11) - 0.5) * Math.PI * 0.78;
      const rad = (9.4 + (k % 3) * 1.9) * s;
      const y = (1.1 + (k % 4) * 2.8) * s;
      const len = (5.5 + (k % 3) * 2.6) * s;
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.22 * s, len), streakMat);
      st.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad - 4.0 * s);
      windStreaksGroup.add(st);
      windStreaksList.push({ mesh: st, baseX: Math.sin(a) * rad, baseY: y, baseZ: Math.cos(a) * rad - 3.5 * s, phase: k / 12, travel: 11.5 * s });
    }

    // 5. 貼地翻湧捲起的金色沙雲氣浪尾跡
    const groundWake = new THREE.Mesh(
      new THREE.RingGeometry(6.5 * s, 15.2 * s, 28, 1, -1.05, 2.1),
      new THREE.MeshBasicMaterial({ map: outerTex, color: 0xffe07d, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    groundWake.rotation.x = Math.PI * 0.5; groundWake.position.set(0, 0.35, -3.5 * s);

    grp.add(wallOuter, wallMid, wallCore, vortexRings, feathersGroup, windStreaksGroup, groundWake);
    grp.userData = {
      scale: s, wallOuter, wallMid, wallCore, outerTex, midTex, coreTex,
      torus: vortexRings, vortexList, feathersGroup, feathersList, windStreaksList, groundWake
    };
    return grp;
  }

  // 【動態驅動狂風颶風牆】（每幀讓風紋高速滾動、氣流弧環翻湧、16片羽毛翻飛、12道風切流光抽離！）
  function animateRocGaleWaveMesh(grp, dt, elapsed, age01 = 0) {
    if (!grp || !grp.userData) return;
    const u = grp.userData;
    const s = u.scale || 1.0;

    // 1. 三層風牆紋理錯速滾動＋呼吸起伏（活生生的狂風壓境！）
    if (u.outerTex && u.outerTex.offset) { u.outerTex.offset.x -= dt * 2.4; u.outerTex.offset.y += dt * 1.1; }
    if (u.midTex && u.midTex.offset) { u.midTex.offset.x += dt * 3.6; u.midTex.offset.y -= dt * 1.6; }
    if (u.coreTex && u.coreTex.offset) { u.coreTex.offset.x -= dt * 5.2; u.coreTex.offset.y += dt * 2.2; }

    if (u.wallOuter) {
      u.wallOuter.rotation.y = Math.sin(elapsed * 7.5) * 0.08;
      u.wallOuter.scale.y = 0.94 + Math.sin(elapsed * 14.0) * 0.1;
    }
    if (u.wallMid) {
      u.wallMid.rotation.y = -Math.sin(elapsed * 9.5) * 0.1;
      u.wallMid.scale.y = 0.95 + Math.cos(elapsed * 16.0) * 0.12;
    }
    if (u.wallCore) {
      u.wallCore.rotation.y = Math.sin(elapsed * 12.5) * 0.12;
    }

    // 2. 四層漩渦弧環錯頻前湧翻滾
    if (u.vortexList) {
      for (let i = 0; i < u.vortexList.length; i++) {
        const v = u.vortexList[i];
        v.mesh.position.y = v.baseY + Math.sin(elapsed * 11.0 + v.phase) * 1.05 * s;
        v.mesh.position.z = -3.5 * s + Math.cos(elapsed * 13.0 + v.phase) * 1.35 * s;
        v.mesh.rotation.x = Math.PI * 0.5 + Math.sin(elapsed * 8.5 + v.phase) * 0.24;
        const sc = 0.94 + Math.sin(elapsed * 14.0 + v.phase) * 0.11;
        v.mesh.scale.set(sc, sc, 1);
      }
    }

    // 3. 16 片金紅大鵬利羽在狂風牆中各自翻滾、螺旋上下狂飆！
    if (u.feathersList) {
      for (let i = 0; i < u.feathersList.length; i++) {
        const f = u.feathersList[i];
        const a = f.a0 + Math.sin(elapsed * 5.5 + f.phase) * 0.24;
        const r = f.rad + Math.cos(elapsed * 9.0 + f.phase) * 1.15 * s;
        f.mesh.position.set(
          Math.sin(a) * r,
          f.baseY + Math.sin(elapsed * 10.5 + f.phase) * 1.65 * s,
          Math.cos(a) * r - 4.0 * s + Math.sin(elapsed * 12.0 + f.phase) * 1.2 * s
        );
        f.mesh.rotation.x += f.spin * dt;
        f.mesh.rotation.y += f.spin * 0.7 * dt;
        f.mesh.rotation.z = -a + Math.sin(elapsed * 8.0 + f.phase) * 0.6;
      }
    }

    // 4. 12 道高速破空風切絲帶持續由前沿向後飛掠抽離！
    if (u.windStreaksList) {
      for (let i = 0; i < u.windStreaksList.length; i++) {
        const st = u.windStreaksList[i];
        const cyc = (st.phase + elapsed * 3.8) % 1.0;
        st.mesh.position.set(
          st.baseX + Math.sin(elapsed * 15 + i) * 0.5 * s,
          st.baseY + Math.cos(elapsed * 12 + i) * 0.55 * s,
          st.baseZ + (0.35 - cyc) * st.travel
        );
      }
    }

    // 5. 貼地氣浪隨推進自然擴張並微幅翻湧
    const grow = 0.86 + age01 * 0.5;
    grp.scale.set(grow, grow * (0.96 + Math.sin(elapsed * 12) * 0.06), grow);
    if (u.groundWake) {
      u.groundWake.rotation.z = Math.sin(elapsed * 10) * 0.14;
    }
  }

  // 【超音速破空音爆錐】（衝刺 300 速 / 炙熱 300 速俯衝 / 極限 500 速隕落時包覆大鵬王全身的激波光錐！）
  function createRocSonicConeMesh(scale = 1.0) {
    const grp = new THREE.Group();
    const s = scale;
    const innerCone = new THREE.Mesh(
      new THREE.ConeGeometry(3.8 * s, 16.0 * s, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfffce6, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    innerCone.rotation.x = Math.PI * 0.5; innerCone.position.z = -2.0 * s;

    const midCone = new THREE.Mesh(
      new THREE.ConeGeometry(6.8 * s, 22.0 * s, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffcc2e, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false })
    );
    midCone.rotation.x = Math.PI * 0.5; midCone.position.z = -5.0 * s;

    const outerCone = new THREE.Mesh(
      new THREE.ConeGeometry(9.6 * s, 28.0 * s, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
    );
    outerCone.rotation.x = Math.PI * 0.5; outerCone.position.z = -8.0 * s;

    const boomRings = [];
    for (let i = 0; i < 3; i++) {
      const br = new THREE.Mesh(
        new THREE.TorusGeometry((4.4 + i * 2.5) * s, (0.34 - i * 0.06) * s, 8, 24),
        new THREE.MeshBasicMaterial({ color: i === 0 ? 0xfff9cc : 0xffd23f, transparent: true, opacity: 0.85 - i * 0.18, depthWrite: false })
      );
      br.position.z = -(3.5 + i * 5.8) * s;
      grp.add(br);
      boomRings.push(br);
    }

    // 12 道高速破空金色流光尾線
    const streaks = new THREE.Group();
    const stMat = new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.84, depthWrite: false });
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const rad = (3.4 + (k % 3) * 1.9) * s;
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.18 * s, (10 + (k % 4) * 4) * s), stMat);
      st.position.set(Math.cos(a) * rad, Math.sin(a) * rad, -(7 + (k % 3) * 4) * s);
      streaks.add(st);
    }

    grp.add(innerCone, midCone, outerCone, streaks);
    grp.userData = { innerCone, midCone, outerCone, boomRings, streaks };
    return grp;
  }

  // 【極速衝刺鎖定光道預警線】（衝刺 200m 後撤蓄勢 ＆ 炙熱 0.45s 蓄勢時的筆直金紅衝刺軌跡線！）
  function createRocDashLineMesh() {
    const grp = new THREE.Group();
    const coreLine = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xfff6b8, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
    );
    coreLine.rotation.x = -Math.PI * 0.5; coreLine.position.z = 0.5;
    const outerBand = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xff6218, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
    );
    outerBand.rotation.x = -Math.PI * 0.5; outerBand.position.set(0, -0.04, 0.5);
    grp.add(outerBand, coreLine);
    grp.userData = { coreLine, outerBand };
    return grp;
  }

  // 【盤旋俯衝鎖定準星】（盤旋 10 秒每次降襲前精準鎖定落地的鷹眼金紅陣＋垂直光束！）
  function createRocDiveReticleMesh() {
    const grp = new THREE.Group();
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.translate(128, 128);
    g.fillStyle = 'rgba(255, 86, 18, 0.24)'; g.beginPath(); g.arc(0, 0, 114, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255, 224, 90, 0.96)'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 112, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255, 72, 24, 0.92)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 62, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      g.strokeStyle = 'rgba(255, 248, 170, 0.95)'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a) * 122, Math.sin(a) * 122); g.stroke();
    }
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(23, 23),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI * 0.5; disc.position.y = 0.25;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 2.4, 34, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
    );
    pillar.position.y = 17.0;
    grp.add(disc, pillar);
    grp.userData = { disc, pillar };
    return grp;
  }

  // 【極限】300m 高空 500 速轟砸預警陣（100×100m 外圈 2,000 傷 ＋ 中央 10×10m 紅金致命核心 12,000 傷 ＋ 沖天鎖定光柱！）
  function createRocExtremeWarnMesh() {
    const grp = new THREE.Group();
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(80, 46, 6, 0.36)'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255, 210, 64, 0.94)'; g.lineWidth = 8; g.strokeRect(8, 8, 496, 496);
    g.strokeStyle = 'rgba(255, 178, 36, 0.52)'; g.lineWidth = 3;
    for (let r = 80; r <= 230; r += 50) { g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = 'rgba(255, 42, 24, 0.78)'; g.fillRect(230, 230, 52, 52);
    g.strokeStyle = 'rgba(255, 245, 140, 0.98)'; g.lineWidth = 5; g.strokeRect(230, 230, 52, 52);
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 100),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI * 0.5;
    // 中央 10×10 致命核心沖天紅金警示光柱
    const centerBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 5.2, 160, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff4518, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
    );
    centerBeacon.position.y = 80;
    grp.add(disc, centerBeacon);
    grp.userData = { disc, centerBeacon };
    return grp;
  }

  // 【爪擊】背後 3 秒瘋狂金色利爪交叉撕裂特效（5 道雙層漸細彎月爪刃＋十字爆閃＋10 道飛濺金紅火花針！）
  function createRocClawSlashMesh() {
    const grp = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({ color: 0xff6b14, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff8cc, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false });
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.92, depthWrite: false });

    // 5 道平行彎月裂空利爪痕（中間最長、兩側漸短，每道皆有赤金外刃＋熾白內刃！）
    for (let i = -2; i <= 2; i++) {
      const lenScale = 1.0 - Math.abs(i) * 0.14;
      const sh = new THREE.Shape();
      sh.moveTo(-4.4 * lenScale, -0.35);
      sh.quadraticCurveTo(0, 1.35 * lenScale, 4.4 * lenScale, -0.35);
      sh.quadraticCurveTo(0, 0.55 * lenScale, -4.4 * lenScale, -0.35);
      const outerArc = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), outerMat);
      outerArc.position.set(0, i * 0.68, 0);
      outerArc.scale.set(1.06, 1.25, 1.0);

      const innerArc = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), coreMat);
      innerArc.position.set(0, i * 0.68, 0.06);
      innerArc.scale.set(0.92, 0.58, 1.0);
      grp.add(outerArc, innerArc);
    }

    // 撕裂爆發星芒衝擊環＋10 道飛濺火花針
    const burstRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 6, 20), sparkMat);
    grp.add(burstRing);
    for (let s = 0; s < 10; s++) {
      const a = (s / 10) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 2.4 + (s % 3) * 0.8, 4), s % 2 === 0 ? coreMat : sparkMat);
      sp.position.set(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.1);
      sp.rotation.z = a - Math.PI * 0.5;
      grp.add(sp);
    }

    grp.userData = { mat: outerMat, coreMat, sparkMat, burstRing };
    return grp;
  }

  // ============================================================================
  // 🌋 熔岩巨獸・炎魔 V2 共享快取紋理與共享幾何體池（徹底消除連發 15 顆流星卡頓與顯存洩漏！）
  // ============================================================================
  let _lavaCrustTexCache = null;
  let _lavaFlameScrollTexCache = null;
  let _lavaVentCraterTexCache = null;
  let _lavaMeteorWarnTexCache = null;
  let _lavaSharedGeosCache = null;

  function _getLavaCrustTex() {
    if (_lavaCrustTexCache) return _lavaCrustTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#1d1413'; g.fillRect(0, 0, 256, 256);
    // 深色火山玄武岩肌理
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(46, 30, 26, 0.55)' : 'rgba(18, 11, 10, 0.65)';
      g.fillRect((i * 47) % 240, (i * 83) % 240, 24 + (i % 5) * 8, 18 + (i % 4) * 7);
    }
    // 熾熱發光熔岩龜裂脈絡（橘紅外暈＋金白高溫裂心！）
    for (let k = 0; k < 14; k++) {
      const x0 = (k * 59) % 256, y0 = (k * 37) % 256;
      const x1 = (x0 + 95 + (k % 3) * 30) % 256, y1 = (y0 + 75) % 256;
      const xm = (x0 + x1) * 0.5 + ((k % 2 === 0 ? 1 : -1) * 26);
      const ym = (y0 + y1) * 0.5 + ((k % 3 - 1) * 22);
      g.strokeStyle = 'rgba(255, 72, 12, 0.85)'; g.lineWidth = 7.5;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(xm, ym, x1, y1); g.stroke();
      g.strokeStyle = 'rgba(255, 224, 96, 0.96)'; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(xm, ym, x1, y1); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    _lavaCrustTexCache = tex;
    return tex;
  }

  function _getLavaFlameScrollTex() {
    if (_lavaFlameScrollTexCache) return _lavaFlameScrollTexCache;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 18; i++) {
      const x = (i / 18) * 256;
      const w = 10 + (i % 4) * 7;
      const gr = g.createLinearGradient(x, 0, x, 256);
      gr.addColorStop(0, 'rgba(255, 62, 10, 0.08)');
      gr.addColorStop(0.28, i % 2 === 0 ? 'rgba(255, 138, 22, 0.78)' : 'rgba(255, 88, 12, 0.65)');
      gr.addColorStop(0.55, 'rgba(255, 240, 148, 0.94)');
      gr.addColorStop(0.82, 'rgba(255, 102, 18, 0.72)');
      gr.addColorStop(1, 'rgba(255, 62, 10, 0.08)');
      g.fillStyle = gr;
      g.fillRect(x, 0, w, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.0, 1.8);
    _lavaFlameScrollTexCache = tex;
    return tex;
  }

  function _getLavaVentCraterTex() {
    if (_lavaVentCraterTexCache) return _lavaVentCraterTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.translate(128, 128);
    const rad = g.createRadialGradient(0, 0, 8, 0, 0, 124);
    rad.addColorStop(0, 'rgba(255, 252, 200, 0.96)');
    rad.addColorStop(0.38, 'rgba(255, 118, 18, 0.88)');
    rad.addColorStop(0.74, 'rgba(180, 28, 6, 0.56)');
    rad.addColorStop(1, 'rgba(30, 8, 4, 0)');
    g.fillStyle = rad; g.fillRect(-128, -128, 256, 256);
    g.strokeStyle = 'rgba(255, 232, 110, 0.95)'; g.lineWidth = 6;
    g.beginPath(); g.arc(0, 0, 108, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath(); g.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); g.lineTo(Math.cos(a) * 116, Math.sin(a) * 116); g.stroke();
    }
    _lavaVentCraterTexCache = new THREE.CanvasTexture(c);
    return _lavaVentCraterTexCache;
  }

  function _getLavaMeteorWarnTex() {
    if (_lavaMeteorWarnTexCache) return _lavaMeteorWarnTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.translate(128, 128);
    const rad = g.createRadialGradient(0, 0, 10, 0, 0, 122);
    rad.addColorStop(0, 'rgba(255, 58, 12, 0.68)');
    rad.addColorStop(0.62, 'rgba(255, 126, 24, 0.36)');
    rad.addColorStop(1, 'rgba(255, 230, 102, 0.96)');
    g.fillStyle = rad; g.beginPath(); g.arc(0, 0, 120, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255, 244, 140, 0.98)'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 118, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255, 92, 18, 0.9)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 68, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.beginPath(); g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); g.lineTo(Math.cos(a) * 118, Math.sin(a) * 118); g.stroke();
    }
    _lavaMeteorWarnTexCache = new THREE.CanvasTexture(c);
    return _lavaMeteorWarnTexCache;
  }

  function _getLavaSharedGeos() {
    if (_lavaSharedGeosCache) return _lavaSharedGeosCache;
    _lavaSharedGeosCache = {
      ventCrater: new THREE.PlaneGeometry(16, 16),
      ventRim: new THREE.TorusGeometry(6.8, 0.9, 6, 18),
      ventCore: new THREE.CylinderGeometry(2.6, 3.6, 38, 12, 1, true),
      ventMid: new THREE.CylinderGeometry(4.8, 6.2, 40, 14, 1, true),
      ventOuter: new THREE.CylinderGeometry(6.6, 8.0, 42, 14, 1, true),
      ventRing: new THREE.TorusGeometry(6.0, 0.42, 6, 18),
      meteorBoulder: new THREE.IcosahedronGeometry(9.0, 1),
      meteorWire: new THREE.DodecahedronGeometry(9.35, 0),
      meteorCore: new THREE.SphereGeometry(7.8, 10, 8),
      meteorTailCore: new THREE.ConeGeometry(8.8, 36, 12, 1, true),
      meteorTailOuter: new THREE.ConeGeometry(12.6, 48, 14, 1, true),
      meteorRing: new THREE.TorusGeometry(10.2, 0.58, 6, 20),
      warnDisc: new THREE.PlaneGeometry(22, 22),
      warnInnerRing: new THREE.RingGeometry(4.5, 5.8, 20),
      warnShaft: new THREE.CylinderGeometry(1.5, 2.8, 56, 10, 1, true),
      expDome: new THREE.SphereGeometry(11.8, 14, 10),
      expInner: new THREE.SphereGeometry(7.4, 12, 8),
      expPillar: new THREE.CylinderGeometry(5.5, 9.8, 50, 12, 1, true),
      expCap: new THREE.SphereGeometry(13.0, 12, 8),
      expRing: new THREE.TorusGeometry(9.2, 0.72, 6, 22),
      expChunk: new THREE.DodecahedronGeometry(1.35, 0),
      eruptVent: new THREE.TorusGeometry(7.2, 1.35, 8, 20),
      eruptGlow: new THREE.CircleGeometry(6.6, 18),
      eruptWarn: new THREE.PlaneGeometry(14.5, 118),
      eruptBorder: new THREE.PlaneGeometry(0.9, 118),
      eruptCore: new THREE.CylinderGeometry(3.1, 4.0, 118, 10, 1, true),
      eruptMid: new THREE.CylinderGeometry(5.6, 7.0, 118, 12, 1, true),
      eruptOuter: new THREE.CylinderGeometry(7.4, 8.8, 118, 12, 1, true),
      eruptRing: new THREE.TorusGeometry(6.4, 0.5, 6, 18),
      fbCore: new THREE.SphereGeometry(2.1, 10, 8),
      fbShell: new THREE.DodecahedronGeometry(2.85, 0),
      fbRing: new THREE.TorusGeometry(3.6, 0.24, 6, 18),
      fbTail: new THREE.ConeGeometry(2.5, 10.5, 10, 1, true),
      hfArrayOuter: new THREE.TorusGeometry(16.0, 0.65, 8, 32),
      hfArrayInner: new THREE.TorusGeometry(10.5, 0.45, 6, 24),
      hfBeamCore: new THREE.CylinderGeometry(3.6, 4.8, 72, 12, 1, true),
      hfBeamMid: new THREE.CylinderGeometry(6.8, 8.6, 72, 14, 1, true),
      hfBeamOuter: new THREE.CylinderGeometry(9.8, 11.4, 72, 14, 1, true)
    };
    return _lavaSharedGeosCache;
  }

  // ============================================================================
  // 地心火山小怪：【熔岩小石頭怪】（5 萬血 · 熔岩龜裂黑曜石軀＋雙肩烈焰！）
  // ============================================================================
  function createLavaGolemMobMesh() {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const crustTex = _getLavaCrustTex();
    const rockMat = new THREE.MeshStandardMaterial({ map: crustTex, color: 0x997066, emissive: 0x3b1004, emissiveIntensity: 0.45, roughness: 0.88, metalness: 0.2 });
    const magmaMat = new THREE.MeshStandardMaterial({ color: 0xff5a14, emissive: 0xe63b06, emissiveIntensity: 1.0, roughness: 0.28 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb824, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff3a8 });

    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), magmaMat);
    core.position.y = 2.0;
    const chestRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 0), rockMat);
    chestRock.scale.set(1.15, 0.92, 0.88); chestRock.position.set(0, 2.2, 0.08);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), rockMat);
    head.position.set(0, 3.25, 0.2);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.1), eyeMat);
      eye.position.set(s * 0.24, 3.32, 0.78);
      const shRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), rockMat);
      shRock.position.set(s * 1.32, 2.65, 0);
      const shFlame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.3, 5), flameMat);
      shFlame.position.set(s * 1.32, 3.55, 0);
      body.add(eye, shRock, shFlame);
    }
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.55, 0.55), rockMat); armL.position.set(-1.35, 1.55, 0.15);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.55, 0.55), rockMat); armR.position.set(1.35, 1.55, 0.15);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 0.6), rockMat); legL.position.set(-0.52, 0.6, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 0.6), rockMat); legR.position.set(0.52, 0.6, 0);
    body.add(core, chestRock, head, armL, armR, legL, legR);
    return { root, body, hips: body, torso: chestRock, leftArm: armL, rightArm: armR, leftLeg: legL, rightLeg: legR, armL, armR, legL, legR, flashMaterials: [rockMat, magmaMat] };
  }

  // ============================================================================
  // 地心火山 Boss V2：【熔岩巨獸・炎魔】（1 億血 · 熔岩龜裂黑曜石甲四腳巨獸＋4座背脊火山＋20處全身活火＋12倍弱點地心反應核！）
  // ============================================================================
  const _gBossFlame = () => _efxG('bossflame', () => { const g = new THREE.CylinderGeometry(0.12, 0.8, 1, 16, 8, true); g.translate(0, 0.5, 0); return g; });
  // 焚世炎魔獸：熔岩血肉外覆黑曜板甲，盤角獅首、火焰鬃毛、背脊火山群、流星錘尾
  function createLavaBehemothBossMesh() {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const K = 0x4a3a38, B = 0x6a4e46, H = 0x2c2226, M = 0x74250e, W = 0xffe6b0, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], TAU = Math.PI * 2;
    const rockMat = _sculptMat({ metal: 0.1, rough: 0.72, ns: 0.75, bump: 0.32, vary: 0.65, env: 0.12, crack: 1.5, cs: 0.34, cw: 0.13, hot: 0xffdc70, warm: 0xff3a04, rim: 0.9, rimC: 0xff5a18, emissive: 0x3b0e04, ei: 0.35 });
    const fleshMat = _sculptMat({ rough: 0.6, ns: 0.6, bump: 0.25, vary: 0.8, crack: 1.7, cs: 0.6, cw: 0.24, hot: 0xffe890, warm: 0xff4a06, rim: 0.7, rimC: 0xff7020, emissive: 0x3b0e04, ei: 0.9 });
    const hornMat = _sculptMat({ metal: 0.35, rough: 0.35, ns: 1.1, bump: 0.12, vary: 0.45, env: 0.45, grain: [1, 2.4, 1], rim: 1.0, rimC: 0xff6a20, emissive: 0x3b0e04, ei: 0.25 });
    const hotMat = new THREE.MeshBasicMaterial({ color: 0xffd060 }), eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), fangMat = _sculptMat({ rough: 0.4, ns: 2, vary: 0.3, env: 0.3, rim: 0.5, rimC: 0xff8030, emissive: 0x803010, ei: 0.3 });
    const glowS = (p, c, s, o, x, y, z) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: _texGlow(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.set(s, s, 1); m.position.set(x, y, z); p.add(m); return m; };
    const add = (p, b, mat) => { const m = new THREE.Mesh(b.build(), mat); p.add(m); return m; };

    // 0. 腳下熔岩池
    const groundAura = new THREE.Mesh(_gFace(), _fxMat('pool', 'fire', { s: 4, spd: 0.5, bias: 0.05 }));
    groundAura.scale.set(27, 27, 1); groundAura.rotation.x = -Math.PI * 0.5; groundAura.position.y = 0.24; root.add(groundAura);

    // 活火：每簇一片外焰＋一片內焰
    const bodyFlames = [], outerM = [0, 1, 2].map(() => _fxMat('flame', 'fire', { p: 6, s: 1.3, spd: 1.5, tip: 0.75, bias: 0.38, rim: 0.9, a: 0.1, b: 0.5 })), innerM = _fxMat('flame', 'fire', { p: 5, s: 1.0, spd: 2.0, tip: 0.6, bias: 0.65, rim: 1.4, a: 0.12, b: 0.6 });
    const plume = (parent, x, y, z, r, h, tilt = 0, roll = 0) => {
      const fg = new THREE.Group(), i = bodyFlames.length; fg.position.set(x, y, z); fg.scale.set(r * 1.25, h * 1.3, r * 1.25); fg.rotation.set(tilt, 0, roll);
      const outer = new THREE.Mesh(_gBossFlame(), outerM[i % 3]), holder = new THREE.Group(), inner = new THREE.Mesh(_gBossFlame(), innerM); holder.scale.set(0.58, 0.7, 0.58); holder.add(inner); fg.add(outer, holder); parent.add(fg);
      bodyFlames.push({ grp: fg, outer, inner, phase: i * 1.3 }); return fg;
    };

    // 1. 熔岩血肉軀幹：厚肩、收腰、隆臀
    const f = _loftBuilder(), k = _loftBuilder(), h = _loftBuilder();
    f.loft([[0, 7.0, -8.6, 1.3, 1.3, M], [0, 7.3, -6.6, 3.2, 3.0, M], [0, 7.0, -3.8, 3.7, 3.3, M], [0, 6.9, -0.6, 3.5, 2.9, M], [0, 7.4, 2.4, 4.5, 3.7, M], [0, 7.8, 4.8, 3.9, 3.4, M], [0, 8.0, 6.6, 2.6, 2.5, M], [0, 8.0, 8.0, 1.9, 1.9, M]], { seg: 26, sub: 5, lobes: 5, amp: 0.03 });
    // 板甲：由尾向首層層覆蓋，縫隙透出岩漿
    for (let r = 0; r < 7; r++) for (let c = -3; c <= 3; c++) {
      const z = -6.8 + r * 1.95, fat = 1 - Math.abs(r - 4.2) * 0.075, a = c * 0.43 + (r % 2 ? 0.2 : 0), q = 4.1 * fat;
      if (Math.abs(a) > 1.45) continue;
      k.rock(Math.sin(a) * q * 1.04, 7.0 + (r > 3 ? 0.5 : 0) + Math.cos(a) * q * 0.86, z, 0.98 - Math.abs(a) * 0.08, 0.8, 1.22, (r + c) % 2 ? K : B, r * 13 + c + 5, 0.34);
    }
    for (const s of [-1, 1]) for (let r = 0; r < 5; r++) k.rock(s * (3.9 - Math.abs(r - 3) * 0.28), 5.9 + (r % 2) * 0.5, -5.2 + r * 2.35, 0.75, 1.45, 1.15, r % 2 ? H : K, r * 7 + s + 30, 0.3);
    for (let r = 0; r < 4; r++) k.rock(0, 4.35 + r * 0.42, 1.5 + r * 1.35, 1.9 - r * 0.15, 0.6, 0.95, r % 2 ? B : K, r + 60, 0.25); // 胸骨
    // 背脊刀棘：兩側小、中央大
    for (let i = 0; i < 7; i++) { const z = 4.9 - i * 1.95, y = 11.0 - Math.abs(i - 1.8) * 0.42, L = 3.7 - Math.abs(i - 2) * 0.36; h.loft([[0, y - 1.0, z + 0.5, 0.42, 1.1, H], [0, y + L * 0.45, z - 0.25, 0.32, 0.8, H], [0, y + L, z - 1.5, 0.02, 0.03, 0xd05010]], { seg: 6 });
      for (const s of [-1, 1]) h.loft([[s * 1.5, y - 1.0, z - 0.4, 0.24, 0.6, H], [s * 2.0, y + 0.1, z - 0.8, 0.18, 0.42, H], [s * 2.5, y + 1.0, z - 1.6, 0.02, 0.02, 0xd05010]], { seg: 6 }); }
    // 四座背火山口
    for (const [x, z, q] of [[-2.9, 2.9, 1.1], [2.9, 2.9, 1.1], [-2.6, -2.7, 0.92], [2.6, -2.7, 0.92]]) {
      const s = Math.sign(x), y = 9.7;
      k.loft([[x, y - 0.6, z, 1.65 * q, 1.65 * q, H], [x + s * 0.3, y + 0.6, z, 1.22 * q, 1.22 * q, K], [x + s * 0.6, y + 1.75, z, 0.9 * q, 0.9 * q, B], [x + s * 0.62, y + 1.85, z, 0.66 * q, 0.66 * q, H], [x + s * 0.5, y + 1.3, z, 0.5 * q, 0.5 * q, H]], { seg: 11, lobes: 5, amp: 0.13 });
      const m = new THREE.Mesh(_gBall(), hotMat); m.scale.set(0.74 * q, 0.2, 0.74 * q); m.position.set(x + s * 0.6, y + 1.72, z); body.add(m);
      plume(body, x + s * 0.6, y + 1.5, z, 1.35 * q, 6.4 * q, -0.12, -s * 0.13);
    }
    add(body, f, fleshMat); add(body, k, rockMat); add(body, h, hornMat);
    plume(body, 0, 10.6, 5.6, 2.1, 4.8, -0.5); for (const s of [-1, 1]) { plume(body, s * 2.2, 9.8, 5.7, 1.7, 4.4, -0.55, -s * 0.5); plume(body, s * 3.0, 7.8, 5.8, 1.4, 3.6, -0.6, -s * 1.1); plume(body, s * 3.6, 8.6, -4.6, 1.1, 3.4, -0.4, -s * 0.5); }

    // 2. 獅龍魔首：眉骨壓眼、寬吻利齒、盤旋巨角
    const headGroup = new THREE.Group(); headGroup.position.set(0, 7.9, 7.6); body.add(headGroup);
    const hf = _loftBuilder(), hk = _loftBuilder(), hh = _loftBuilder(), hw = _loftBuilder();
    hf.loft([[0, 0.2, -1.2, 1.8, 1.8, M], [0, 0.3, 0.6, 2.2, 1.7, M], [0, 0.1, 2.4, 1.6, 1.1, M], [0, -0.1, 3.9, 1.2, 0.65, M]], { seg: 18 });
    hk.loft([[0, 1.1, -1.5, 1.9, 1.1, K], [0, 1.45, 0.2, 2.25, 1.15, B], [0, 1.2, 1.7, 1.75, 0.95, K], [0, 0.72, 3.0, 1.35, 0.78, B], [0, 0.5, 4.3, 1.28, 0.72, K], [0, 0.35, 5.0, 0.85, 0.5, H], [0, 0.25, 5.2, 0.3, 0.2, H]], { seg: 18, lobes: 6, amp: 0.045 });
    for (let i = 0; i < 5; i++) hk.rock(0, 2.25 - i * 0.24, -0.6 + i * 1.15, 0.75 - i * 0.07, 0.42, 0.75, i % 2 ? K : H, i + 80, 0.25);
    for (const s of [-1, 1]) {
      hk.loft([[s * 0.35, 1.45, 3.0, 0.32, 0.3, H], [s * 1.15, 1.75, 2.5, 0.42, 0.42, H], [s * 2.05, 2.05, 1.6, 0.4, 0.42, H], [s * 2.6, 2.5, 0.4, 0.1, 0.12, H]], { seg: 8 }); // 眉骨
      hk.rock(s * 2.0, 0.0, 1.2, 0.62, 0.85, 1.25, K, 90 + s, 0.25); hk.rock(s * 1.95, -0.9, -0.1, 0.55, 0.85, 0.95, H, 94 + s, 0.25);
      hk.loft([[s * 0.95, 0.35, 3.0, 0.28, 0.4, K], [s * 1.2, 0.05, 4.1, 0.3, 0.42, B], [s * 0.85, 0.05, 4.95, 0.2, 0.3, K]], { seg: 8 });
      const nose = new THREE.Mesh(_gBall(), hotMat); nose.scale.set(0.2, 0.13, 0.12); nose.position.set(s * 0.42, 0.62, 4.98); headGroup.add(nose);
      const eye = new THREE.Mesh(_gBall(), eyeMat); eye.scale.set(0.62, 0.24, 0.3); eye.position.set(s * 1.42, 1.02, 2.72); eye.rotation.set(0.1, s * 0.75, s * 0.34); headGroup.add(eye); glowS(headGroup, 0xff9020, 3.2, 0.8, s * 1.5, 1.05, 3.0);
      // 盤旋巨角（帶環節）
      const hp = Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = -0.5 + t * 4.4, q = 2.35 - t * 0.95; return [s * (1.7 + t * 2.6 + Math.sin(t * 3.1) * 0.5), 2.0 + Math.sin(a + 0.5) * q * 0.95, -0.9 - (1 - Math.cos(a + 0.5)) * q * 0.75 + t * t * 2.6, (0.95 - t * 0.9) * (i % 2 ? 1 : 1.13), (0.95 - t * 0.9) * (i % 2 ? 1 : 1.13), t > 0.82 ? 0xe06018 : (i % 2 ? H : 0x44343a)]; });
      hh.loft(hp, { seg: 12, sub: 3 });
      for (let i = 0; i < 3; i++) hh.loft([[s * 2.0, 0.4 - i * 0.65, -0.3, 0.3, 0.36, H], [s * 2.9, 0.4 - i * 0.75, -0.9, 0.22, 0.26, H], [s * (3.7 - i * 0.3), 0.75 - i * 0.9, -1.9, 0.02, 0.02, 0xd05010]], { seg: 6 });
      hw.loft([[s * 1.0, -0.05, 4.2, 0.27, 0.27, W], [s * 1.12, -0.95, 4.45, 0.2, 0.2, W], [s * 1.02, -1.75, 4.3, 0.02, 0.02, W]], { seg: 8 });
      for (let i = 0; i < 6; i++) hw.loft([[s * (1.08 + i * 0.09), -0.1, 3.7 - i * 0.52, 0.15, 0.18, W], [s * (1.1 + i * 0.09), -0.68 - (i % 2) * 0.16, 3.7 - i * 0.52, 0.01, 0.01, W]], { seg: 6 });
    }
    for (let i = -2; i <= 2; i++) hw.loft([[i * 0.32, -0.05, 4.85 - Math.abs(i) * 0.08, 0.13, 0.13, W], [i * 0.32, -0.55, 4.9 - Math.abs(i) * 0.08, 0.01, 0.01, W]], { seg: 6 });
    add(headGroup, hf, fleshMat); add(headGroup, hk, rockMat); add(headGroup, hh, hornMat); add(headGroup, hw, fangMat);
    const throat = new THREE.Mesh(_gBall(), hotMat); throat.scale.set(1.15, 0.5, 1.8); throat.position.set(0, -0.55, 1.5); headGroup.add(throat); glowS(headGroup, 0xff6a10, 5, 0.65, 0, -0.7, 3.2);
    const jawGroup = new THREE.Group(); jawGroup.position.set(0, -1.1, 0.4); headGroup.add(jawGroup);
    const jk = _loftBuilder(), jw = _loftBuilder();
    jk.loft([[0, 0.1, -0.5, 1.7, 0.7, K], [0, -0.25, 1.2, 1.55, 0.6, B], [0, -0.35, 2.9, 1.2, 0.5, K], [0, -0.25, 4.1, 0.7, 0.4, H], [0, -0.2, 4.4, 0.2, 0.2, H]], { seg: 16, lobes: 5, amp: 0.05 });
    for (let i = 0; i < 4; i++) jk.loft([[0, -0.7, 3.6 - i * 0.85, 0.26, 0.3, H], [0, -1.35 + i * 0.1, 3.5 - i * 0.9, 0.16, 0.2, H], [0, -2.0 + i * 0.2, 2.9 - i * 0.95, 0.02, 0.02, 0xd05010]], { seg: 6 }); // 岩鬚
    for (const s of [-1, 1]) { jw.loft([[s * 0.8, 0.0, 3.65, 0.25, 0.25, W], [s * 1.0, 0.85, 3.85, 0.18, 0.18, W], [s * 0.95, 1.55, 3.65, 0.02, 0.02, W]], { seg: 8 }); for (let i = 0; i < 5; i++) jw.loft([[s * (1.0 + i * 0.09), 0.02, 3.1 - i * 0.55, 0.14, 0.17, W], [s * (1.02 + i * 0.09), 0.52 + (i % 2) * 0.16, 3.1 - i * 0.55, 0.01, 0.01, W]], { seg: 6 }); }
    const tongue = new THREE.Mesh(_gBall(), hotMat); tongue.scale.set(0.95, 0.2, 1.9); tongue.position.set(0, 0.02, 1.9); jawGroup.add(tongue); add(jawGroup, jk, rockMat); add(jawGroup, jw, fangMat);

    // 3. 四肢：熔岩肌肉＋岩塊臂甲＋三趾黑曜巨爪
    const buildLeg = (s, hind) => {
      const lg = new THREE.Group(); lg.position.set(s * 5.2, 6.2, hind ? -4.7 : 4.7);
      const a = _loftBuilder(), b = _loftBuilder(), c = _loftBuilder(), z = hind ? -1 : 1, kx = -s;
      a.loft([[kx * 1.6, 1.9, 0, 1.3, 1.8, M], [kx * 0.5, 0.9, 0, 2.0, 2.2, M], [0, -0.9, z * -0.25, 1.75, 1.85, M], [0, -2.5, z * -0.6, 1.2, 1.3, M], [0, -4.0, z * -0.15, 1.05, 1.15, M], [0, -5.3, 0.1, 1.25, 1.35, M]], { seg: 16 });
      for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) b.rock(s * (1.25 - Math.abs(j) * 0.4 - i * 0.12), 1.35 - i * 1.25, j * 1.3 - z * i * 0.15, 0.95, 0.9, 0.98, (i + j) % 2 ? K : B, i * 5 + j + (hind ? 100 : 120) + s, 0.32);
      for (let i = 0; i < 9; i++) { const g = i / 9 * TAU, t = i % 3; b.rock(Math.cos(g) * 1.15, -3.2 - t * 0.75, Math.sin(g) * 1.2 - z * 0.3, 0.72, 0.95, 0.75, i % 2 ? K : H, i + 140, 0.28); }
      c.loft([[s * 1.4, 1.2, 0, 0.45, 0.6, H], [s * 2.4, 2.1, -0.4, 0.32, 0.42, H], [s * 3.0, 3.7, -1.1, 0.02, 0.02, 0xd05010]], { seg: 7 }); c.loft([[0, -1.9, z * -1.5, 0.4, 0.4, H], [0, -1.7, z * -2.5, 0.25, 0.25, H], [0, -1.1, z * -3.3, 0.02, 0.02, 0xd05010]], { seg: 6 });
      b.rock(0, -5.45, 0.25, 1.9, 0.85, 2.0, K, 160, 0.16);
      for (const t of [-1, 0, 1]) { b.loft([[t * 0.8, -5.4, 0.9, 0.6, 0.6, B], [t * 1.15, -5.5, 2.1, 0.62, 0.56, K], [t * 1.25, -5.75, 2.9, 0.4, 0.36, H]], { seg: 8 }); c.loft([[t * 1.22, -5.5, 2.7, 0.36, 0.36, H], [t * 1.35, -5.45, 3.6, 0.27, 0.27, H], [t * 1.42, -6.1, 4.5, 0.02, 0.02, 0xe07020]], { seg: 7 }); }
      add(lg, a, fleshMat); add(lg, b, rockMat); add(lg, c, hornMat); plume(lg, -s * 0.2, -4.9, hind ? 1.0 : -1.4, 1.15, 3.1, z * -0.35); body.add(lg); return lg;
    };
    const legFL = buildLeg(-1, false), legFR = buildLeg(1, false), legBL = buildLeg(-1, true), legBR = buildLeg(1, true);

    // 4. 節尾＋燃燒的流星錘
    const tailGroup = new THREE.Group(); tailGroup.position.set(0, 6.4, -8.2); body.add(tailGroup);
    const tf = _loftBuilder(), tk = _loftBuilder(), th = _loftBuilder(), tp = [[0, 0.6, 1.0, 1.7], [0, 0.5, -1.6, 1.5], [0, -0.3, -4.2, 1.1], [0, -0.7, -6.6, 0.85], [0, 0.0, -8.8, 0.8], [0, 0.9, -10.2, 0.9]];
    tf.loft(tp.map((p) => [p[0], p[1], p[2], p[3], p[3], M]), { seg: 14, sub: 4 });
    for (let i = 0; i < 9; i++) { const t = i / 9 * 4.6, j = Math.floor(t), e = t - j, p = tp[j], q = tp[j + 1], y = p[1] + (q[1] - p[1]) * e, z = p[2] + (q[2] - p[2]) * e, w = p[3] + (q[3] - p[3]) * e; for (const s of [-1, 0, 1]) tk.rock(s * w * 0.78, y + w * (s ? 0.42 : 0.85), z, w * 0.62, w * 0.5, 0.78, (i + s) % 2 ? K : B, i * 3 + s + 200, 0.3); th.loft([[0, y + w, z, 0.2, 0.36, H], [0, y + w + 1.2, z - 0.8, 0.02, 0.02, 0xd05010]], { seg: 6 }); }
    tk.rock(0, 1.1, -11.4, 2.05, 2.0, 2.1, K, 230, 0.3);
    for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 7, a = i * 2.4, q = Math.sqrt(1 - y * y), d = [Math.cos(a) * q, y, Math.sin(a) * q]; th.loft([[d[0] * 1.5, 1.1 + d[1] * 1.5, -11.4 + d[2] * 1.5, 0.45, 0.45, H], [d[0] * 3.3, 1.1 + d[1] * 3.3, -11.4 + d[2] * 3.3, 0.02, 0.02, 0xe07020]], { seg: 6, sub: 2 }); }
    add(tailGroup, tf, fleshMat); add(tailGroup, tk, rockMat); add(tailGroup, th, hornMat); plume(tailGroup, 0, 1.4, -11.4, 2.3, 5.6, -0.15);

    // 5. 地心熔核（過熱時外露 9 秒的 12 倍弱點）
    const coreGroup = new THREE.Group(); coreGroup.position.set(0, 13.6, 0.5);
    const coreShell = new THREE.Mesh(_gBall(), _fxMat('flame', 'fire', { p: 8, s: 3, spd: 1.2, tip: 0, bias: 0.4, rim: 0.4, a: 0.01, b: 0.01 })); coreShell.scale.setScalar(3.6);
    const ringM = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreRing1 = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.28, 8, 48), ringM(0xffe890, 0.95)), coreRing2 = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.2, 8, 48), ringM(0xff6a1c, 0.9)); coreRing2.rotation.x = Math.PI * 0.5;
    const coreBeam = new THREE.Mesh(_gBossFlame(), _fxMat('flame', 'gold', { p: 6, s: 3, spd: 2.4, tip: 0.2, bias: 0.3, a: 0.02, b: 0.5 })); coreBeam.scale.set(3.0, 46, 3.0);
    coreGroup.add(new THREE.Mesh(new THREE.IcosahedronGeometry(2.5, 1), eyeMat), coreShell, coreRing1, coreRing2, coreBeam); glowS(coreGroup, 0xffb040, 16, 0.8, 0, 0, 0);
    coreGroup.visible = false; body.add(coreGroup);
    return { root, body, groundAura, headGroup, jawGroup, legFL, legFR, legBL, legBR, tailGroup, coreGroup, coreRing1, coreRing2, bodyFlames, flameTex: null, flashMaterials: [rockMat, fleshMat, hornMat] };
  }

  // 【地板火焰 V2】（快取熔岩裂口＋流動火焰貼圖沖天火柱＋4道高速上升火環！）
  // 流星預警：方框＝實際判定（±10.5m），內圈隨隕石接近而填滿
  const _texLavaWarn = () => _efxCanvasTex('lavawarn', 512, (g, s) => {
    const h = s / 2; g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    for (const [w, a] of [[26, 0.15], [14, 0.35], [5, 1]]) { g.globalAlpha = a; g.lineWidth = w; g.strokeRect(16, 16, s - 32, s - 32); g.beginPath(); g.arc(h, h, h * 0.8, 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 0.9; g.translate(h, h);
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(h * 0.93, h * 0.93); g.lineTo(h * 0.56, h * 0.93); g.lineTo(h * 0.93, h * 0.56); g.fill(); }
    for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillRect(h * 0.68, -3, h * (i % 3 ? 0.05 : 0.1), 6); }
  });

  // 【地板火焰】判定半徑 7.8m：anim(age, warn, total)
  function createLavaFloorVentMesh() {
    const f = _efx();
    const pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 3, bias: 0.1 }), ring = f.mesh(_gFlat(), 0xffc24a, 0, _texRing()), gl = f.mesh(_gFlat(), 0xff5a10, 0, _texGlow());
    const out = _fxAdd(f, 'flame', _gVase(), 'fire', { p: 7, s: 2.4, spd: 2.6, tip: 0.75, bias: 0.35, b: 0.5 }), mid = _fxAdd(f, 'flame', _gVase(), 'fire', { p: 5, s: 2, spd: 3.4, tip: 0.6, bias: 0.55, b: 0.4 }), core = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 4, s: 1.6, spd: 4.2, tip: 0.5, bias: 0.7, rim: 1.8, b: 0.5 });
    const em = f.points(_gCloud('column', 70), 0xffb03c, 0, 1.5), deb = _fxDebris(f, 10, new THREE.MeshBasicMaterial({ color: 0xff7a1c }), 0.8, 17), shock = f.mesh(_gFlat(), 0xffe08a, 0, _texRing());
    pool.position.y = 0.3; pool.scale.set(16.4, 1, 16.4); ring.position.y = 0.4; gl.position.y = 0.25; gl.scale.set(30, 1, 30); shock.position.y = 0.5;
    f.g.userData.anim = (age, warn, total) => {
      const w = _sat(age / warn), t = age - warn, k = t > 0 ? _easeOut(t / 0.3) * _sat((total - age) / 0.45) : 0;
      pool.fill(t > 0 ? 1 : 0.1 + w * 0.88); pool.o((0.35 + w * 0.65) * _sat((total - age) / 0.45)); _setRingR(ring, 7.8 + (1 - w) * 7); ring.material.opacity = t > 0 ? 0 : w;
      gl.material.opacity = t > 0 ? k * 0.7 : w * 0.3;
      const fl = 1 + Math.sin(age * 23) * 0.05, h = 42 * k * fl + 0.1;
      out.scale.set(8.6 * fl, h, 8.6 * fl); mid.scale.set(6.2, h * 0.86, 6.2); core.scale.set(2.6, h * 0.7, 2.6);
      [out, mid, core].forEach((m) => { m.position.y = m.scale.y / 2; }); out.o(k); mid.o(k); core.o(k);
      em.scale.set(8, 36, 8); em.position.y = t > 0 ? (t * 22) % 9 : 0; em.rotation.y = age * 2; em.material.opacity = k * 0.95;
      const b = _sat(t / 0.9); shock.visible = t > 0 && b < 1; _setRingR(shock, 6 + _easeOut(b) * 13); shock.material.opacity = 1 - b; deb(t > 0 && t < 1.5 ? t : 9);
    };
    return f.g;
  }

  // 【岩漿流星】熔岩巨岩＋包覆烈焰＋長尾：anim(age)
  function createLavaMeteorMesh() {
    const f = _efx();
    const boulder = new THREE.Mesh(_getLavaSharedGeos().meteorBoulder, new THREE.MeshStandardMaterial({ map: _getLavaCrustTex(), color: 0xd98a72, emissive: 0xc83206, emissiveIntensity: 0.9, roughness: 0.76 })); f.g.add(boulder);
    const gl = f.sprite(0xff6a18, 0.75, 52), sheath = _fxAdd(f, 'flame', _gBall(), 'fire', { p: 7, s: 3, spd: 2.8, tip: -0.55, bias: -0.18, rim: 0.4, a: 0.01, b: 0.01 });
    const t1 = _fxAdd(f, 'flame', _gSpike(), 'fire', { p: 7, s: 2.6, spd: 4, tip: 0.55, bias: 0.45, b: 0.6 }), t2 = _fxAdd(f, 'flame', _gSpike(), 'gold', { p: 5, s: 2, spd: 5, tip: 0.7, bias: 0.6, rim: 1.8, b: 0.6 });
    const nose = f.sprite(0xffb050, 0.6, 24), em = f.points(_gCloud('column', 60), 0xffa030, 0.95, 2.2);
    sheath.scale.setScalar(10.8); t1.scale.set(12.4, 78, 12.4); t1.position.y = 37; t2.scale.set(7.4, 52, 7.4); t2.position.y = 25; nose.position.y = -7; em.scale.set(11, 70, 11);
    f.g.userData = { boulder, anim: (age) => { boulder.rotation.set(age * 4.2, age * 3.5, 0); em.position.y = 4 + (age * 60) % 14; em.rotation.y = age * 5; gl.material.opacity = 0.65 + Math.sin(age * 30) * 0.12; } };
    return f.g;
  }

  // 【流星落點預警】anim(p, elapsed)，p＝0..1 越接近落地
  function createLavaMeteorWarnMesh() {
    const f = _efx();
    const fr = f.mesh(_gFlat(), 0xff9a2e, 0, _texLavaWarn()), pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 3.2, bias: 0 }), shaft = _fxAdd(f, 'flame', _gCyl(), 'fire', { p: 5, s: 3, spd: -2.6, tip: 0.2, bias: 0.05, a: 0.02, b: 0.8 });
    fr.scale.set(22.6, 1, 22.6); fr.position.y = 0.42; pool.scale.set(20, 1, 20); pool.position.y = 0.34; shaft.scale.set(2.6, 60, 2.6); shaft.position.y = 30;
    f.g.userData.anim = (p, el) => { fr.material.opacity = 0.55 + p * 0.3 + Math.sin(el * (10 + p * 22)) * 0.15; pool.fill(0.08 + p * 0.92); pool.o(0.35 + p * 0.65); shaft.o(0.45 + p * 0.4); };
    return f.g;
  }

  // 【火山大爆炸】白熱閃光 → 翻騰火球 → 蘑菇火柱 → 灼裂地面；anim(p, age)
  function createLavaMeteorExplosionMesh() {
    const f = _efx();
    const ck = f.mesh(_gFlat(), 0xff8a22, 0, _texCrack()), gl = f.mesh(_gFlat(), 0xff5a10, 0, _texGlow()), rA = f.mesh(_gFlat(), 0xffe08a, 0, _texRing()), rB = f.mesh(_gFlat(), 0xff6a14, 0, _texRing());
    const ball = _fxAdd(f, 'flame', _gBall(), 'fire', { p: 8, s: 4, spd: 1.8, tip: 0.1, bias: 0.4, rim: 0.7, a: 0.01, b: 0.01 }), hot = _fxAdd(f, 'flame', _gBall(), 'gold', { p: 6, s: 3, spd: 2.4, tip: 0, bias: 0.7, rim: 1.4, a: 0.01, b: 0.01 });
    const col = _fxAdd(f, 'flame', _gVase(), 'fire', { p: 6, s: 2.4, spd: 2.6, tip: 0.45, bias: 0.4, b: 0.3 }), cap = _fxAdd(f, 'flame', _gBall(), 'fire', { p: 8, s: 3, spd: 1.2, tip: 0, bias: 0.3, rim: 0.8, a: 0.01, b: 0.01 });
    const fl = f.sprite(0xfff2c8, 0, 60), pt = f.points(_gCloud('ball', 70), 0xffb640, 0, 2), deb = _fxDebris(f, 14, new THREE.MeshBasicMaterial({ color: 0xff7a1c }), 1.3, 24);
    ck.position.y = 0.36; gl.position.y = 0.3; rA.position.y = 0.6; rB.position.y = 0.5; fl.position.y = 8;
    f.g.userData.anim = (p, age) => {
      const e = _easeOut(p), k = 1 - p;
      fl.material.opacity = _sat(1 - p * 5); fl.scale.setScalar(40 + e * 40); ck.scale.set(38, 1, 38); ck.material.opacity = k; gl.scale.set(54, 1, 54); gl.material.opacity = k * k * 0.8;
      _setRingR(rA, 4 + e * 25); _setRingR(rB, 3 + e * 18); rA.material.opacity = k * k; rB.material.opacity = k;
      const s = 6 + e * 9; ball.scale.set(s, s * 0.85, s); ball.position.y = 2 + e * 6; ball.material.fx.uBias.value = 0.5 - p * 0.75; ball.o(_sat(k * 1.6)); hot.scale.setScalar(4 + e * 6); hot.position.y = 3 + e * 4; hot.o(_sat(1 - p * 1.9));
      const h = 8 + e * 44; col.scale.set(6 + e * 3, h, 6 + e * 3); col.position.y = h / 2; col.material.fx.uBias.value = 0.45 - p * 0.55; col.o(_sat(k * 1.5)); cap.scale.set(8 + e * 11, 4 + e * 6, 8 + e * 11); cap.position.y = h * 0.94; cap.material.fx.uBias.value = 0.35 - p * 0.55; cap.o(_sat(p * 6) * _sat(k * 1.5));
      pt.scale.set(e * 24, e * 20, e * 24); pt.material.opacity = k; deb(age);
    };
    return f.g;
  }

  // 【大噴火】沿 +z 118m、半寬 7.2m（邊線＝安全界線）；anim(age, warn, total)
  function createGrandEruptionPillarMesh() {
    const f = _efx();
    const lane = f.mesh(_gFlat(), 0xff6a1c, 0, _texLane()), pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 3, bias: 0.15 });
    const mouth = new THREE.Mesh(_getLavaSharedGeos().eruptVent, new THREE.MeshStandardMaterial({ map: _getLavaCrustTex(), color: 0x9a6a5a, emissive: 0xc83206, emissiveIntensity: 0.9 })); f.g.add(mouth);
    const out = _fxAdd(f, 'flame', _gPipe(), 'fire', { p: 7, s: 5, spd: 5, tip: 0.2, bias: 0.3, b: 0.12, rim: 1 }), mid = _fxAdd(f, 'flame', _gPipe(), 'fire', { p: 5, s: 4, spd: 7, tip: 0.15, bias: 0.5, b: 0.14 }), core = _fxAdd(f, 'flame', _gPipe(), 'gold', { p: 4, s: 3, spd: 9, tip: 0.1, bias: 0.75, rim: 1.8, b: 0.14 });
    const h1 = f.mesh(_gHelix(5, 0.35, false), 0xffd070, 0, _texLine()), gl = f.sprite(0xff8a2a, 0, 40), hot = f.sprite(0xfff0c0, 0, 20), burn = f.mesh(_gFlat(), 0xff5a10, 0, _texLine());
    lane.scale.set(14.4, 1, 118); lane.position.set(0, -2.95, 59); burn.rotation.y = Math.PI / 2; burn.scale.set(118, 1, 26); burn.position.set(0, -3, 59); pool.scale.set(17, 1, 17); pool.position.y = -2.85;
    f.g.userData.anim = (age, warn, total) => {
      const w = _sat(age / warn), t = age - warn, end = _sat((total - age) / 0.4), k = t > 0 ? _easeOut(t / 0.22) * end : 0, len = 118 * (t > 0 ? _easeOut(t / 0.22) : 0) + 0.1, fl = 1 + Math.sin(age * 31) * 0.05;
      lane.material.opacity = t > 0 ? 0 : 0.45 + 0.4 * w + Math.sin(age * 26) * 0.12; pool.fill(0.2 + w * 0.8); pool.o((0.4 + w * 0.6) * end); burn.material.opacity = k * 0.6;
      out.scale.set(8.2 * fl, 8.2 * fl, len); mid.scale.set(5.8, 5.8, len); core.scale.set(2.8, 2.8, len); out.o(k); mid.o(k); core.o(k);
      h1.scale.set(7, 7, len); h1.rotation.z = -age * 9; h1.material.opacity = k * 0.7; gl.scale.setScalar(26 + w * 8 + k * 12); gl.material.opacity = Math.max(w * 0.4 * end, k * 0.9); hot.material.opacity = k;
    };
    return f.g;
  }

  // 【天火】天頂法陣壓下烈焰，判定半徑 9.5m；anim(age, life)
  function createLavaHeavenFirePillarMesh() {
    const f = _efx();
    const seal = f.mesh(_gFlat(), 0xffc04a, 0, _texSeal(false)), rays = f.mesh(_gFlat(), 0xff8a2a, 0, _texRays()), pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 3.4, bias: 0.2 }), gl = f.mesh(_gFlat(), 0xff5a10, 0, _texGlow());
    const out = _fxAdd(f, 'flame', _gTaper(), 'fire', { p: 8, s: 3, spd: -3.4, tip: 0, bias: 0.28, a: 0.02, b: 0.06, rim: 1 }), mid = _fxAdd(f, 'flame', _gCyl(), 'fire', { p: 6, s: 3, spd: -5, tip: 0, bias: 0.5, a: 0.02, b: 0.06 }), core = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 4, s: 2, spd: -7, tip: 0, bias: 0.8, a: 0.02, b: 0.06, rim: 1.8 });
    const spl = _fxAdd(f, 'flame', _gVase(), 'fire', { p: 9, s: 1.4, spd: 2.4, tip: 0.85, bias: 0.4, a: 0.3, b: 0.6 }), rg = [0, 1, 2].map(() => f.mesh(_gFlat(), 0xffd070, 0, _texRing())), em = f.points(_gCloud('column', 80), 0xffb03c, 0, 1.6);
    seal.position.y = 72; seal.scale.set(48, 1, 48); rays.position.y = 71; rays.scale.set(70, 1, 70); pool.position.y = 0.34; pool.scale.set(20, 1, 20); gl.position.y = 0.28; gl.scale.set(44, 1, 44); em.scale.set(13, 40, 13);
    f.g.userData.anim = (age, life) => {
      const k = _easeOut(age / 0.35) * _sat((life - age) / 0.4), y = _easeOut(age / 0.3), fl = 1 + Math.sin(age * 27) * 0.04, h = 72 * y + 0.1;
      seal.rotation.y = -age * 2; rays.rotation.y = age; seal.material.opacity = _sat(age / 0.15) * _sat((life - age) / 0.4) * 0.95; rays.material.opacity = k * 0.5;
      [[out, 9.6 * fl], [mid, 6.2], [core, 3]].forEach(([m, r]) => { m.scale.set(r, h, r); m.position.y = 72 - h / 2; m.o(k); });
      pool.o(k); gl.material.opacity = k * 0.75; spl.scale.set(15 * fl, 9, 15 * fl); spl.position.y = 4.5; spl.o(k); em.rotation.y = age * 2; em.position.y = (age * 16) % 8; em.material.opacity = k;
      rg.forEach((r, i) => { const q = (age * 1.3 + i / 3) % 1; r.position.y = 0.5 + i * 0.05; _setRingR(r, 5 + q * 16); r.material.opacity = (1 - q) * k * 0.8; });
    };
    return f.g;
  }

  // 【追蹤火球】anim(age)
  function createLavaHomingFireballMesh() {
    const f = _efx();
    const gl = f.sprite(0xff6a18, 0.85, 17), hot = f.sprite(0xfff0b8, 1, 8), sh = _fxAdd(f, 'flame', _gBall(), 'fire', { p: 6, s: 3, spd: 3, tip: 0, bias: 0.4, rim: 0.7, a: 0.01, b: 0.01 });
    const tl = _fxAdd(f, 'flame', _gSpike(), 'fire', { p: 6, s: 2, spd: 4, tip: 0.5, bias: 0.5, b: 0.6 }), sp = new THREE.Group(); f.g.add(sp);
    const hx = [0, 1].map((i) => { const h = f.mesh(_gHelix(3, 0.55, true), i ? 0xffe08a : 0xff7a1c, 0.9, _texLine(), sp); h.scale.set(3.6, 3.6, -16); h.rotation.z = i * Math.PI; return h; });
    sh.scale.setScalar(3.3); tl.rotation.x = -Math.PI / 2; tl.scale.set(3.2, 17, 3.2); tl.position.z = -8;
    f.g.userData.anim = (age) => { sp.rotation.z = age * 11; gl.scale.setScalar(16 + Math.sin(age * 26) * 2); };
    return f.g;
  }

  // 【岩漿吐息】光束本體沿 +z（scale.z＝長度）＋落點熔池（判定半徑 6.8m）；anim(age)
  function createLavaBreathMesh() {
    const f = _efx();
    const out = _fxAdd(f, 'flame', _gPipe(), 'fire', { p: 6, s: 6, spd: 8, tip: 0, bias: 0.35, a: 0.02, b: 0.02, rim: 1 }), mid = _fxAdd(f, 'flame', _gPipe(), 'fire', { p: 5, s: 5, spd: 11, tip: 0, bias: 0.6, a: 0.02, b: 0.02 }), core = _fxAdd(f, 'flame', _gPipe(), 'gold', { p: 4, s: 4, spd: 14, tip: 0, bias: 0.9, a: 0.02, b: 0.02, rim: 1.8 });
    const hx = f.mesh(_gHelix(5, 0.4, false), 0xffd070, 0.8, _texLine()), gl = f.sprite(0xff7a20, 0.95, 17), hot = f.sprite(0xfff0c0, 1, 8);
    f.g.userData.anim = (age) => { const s = _easeOut(age / 0.25) * (1 + Math.sin(age * 37) * 0.06); out.scale.set(3.8 * s, 3.8 * s, 1); mid.scale.set(2.5 * s, 2.5 * s, 1); core.scale.set(1.3 * s, 1.3 * s, 1); hx.scale.set(4 * s, 4 * s, 1); hx.rotation.z = -age * 12; };
    return f.g;
  }
  function createLavaBreathImpactMesh() {
    const f = _efx();
    const pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 3, bias: 0.35 }), spl = _fxAdd(f, 'flame', _gVase(), 'fire', { p: 8, s: 1.6, spd: 3.4, tip: 0.8, bias: 0.5, a: 0.3, b: 0.6 }), gl = f.sprite(0xff8a2a, 0.8, 26), rg = f.mesh(_gFlat(), 0xffd070, 0, _texRing()), pt = f.points(_gCloud('column', 50), 0xffc050, 0.95, 1.4);
    pool.scale.set(14.4, 1, 14.4); pool.position.y = -0.9; spl.position.y = 4.5; gl.position.y = 2; rg.position.y = -0.7; pt.scale.set(8, 15, 8);
    f.g.userData.anim = (age) => { const s = 1 + Math.sin(age * 29) * 0.06, q = (age * 2.4) % 1; spl.scale.set(8.4 * s, 11 * s, 8.4 * s); _setRingR(rg, 3 + q * 9); rg.material.opacity = 1 - q; pt.rotation.y = age * 5; pt.position.y = (age * 20) % 5 - 1; };
    return f.g;
  }

  // 【本命神兵・焦黑玉佩（特級火）胸口射出烈焰火柱】（敵人靠近即從玩家胸前法陣射出一道翻湧火柱直轟敵人！）
  function createPendantChestFireBeamMesh() {
    const grp = new THREE.Group();
    const flameTex = _getLavaFlameScrollTex();

    // 胸前旋轉浴火玉印法陣
    const chestSeal = new THREE.Group();
    const sealOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.065, 6, 22),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.92, depthWrite: false })
    );
    const sealInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.045, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0xff5a12, transparent: true, opacity: 0.88, depthWrite: false })
    );
    const sealCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff8cc, transparent: true, opacity: 0.96, depthWrite: false })
    );
    chestSeal.add(sealOuter, sealInner, sealCore);

    // 三層同軸流動烈焰火柱（長度沿 +Z 軸歸一化 0..1，執行時直接依距離縮放！）
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.36, 1.0, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfffbe0, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false })
    );
    core.rotation.x = Math.PI * 0.5; core.position.z = 0.5;

    const mid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.82, 1.0, 12, 1, true),
      new THREE.MeshBasicMaterial({ map: flameTex, color: 0xff7b14, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
    );
    mid.rotation.x = Math.PI * 0.5; mid.position.z = 0.5;

    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 1.24, 1.0, 12, 1, true),
      new THREE.MeshBasicMaterial({ map: flameTex, color: 0xe62e08, transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false })
    );
    outer.rotation.x = Math.PI * 0.5; outer.position.z = 0.5;

    // 4 道由胸口沿火柱高速衝向敵人的烈焰氣環
    const pulseRings = [];
    const prMat = new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.86, depthWrite: false });
    for (let r = 0; r < 4; r++) {
      const rg = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.085, 6, 18), prMat);
      rg.position.z = (r + 0.5) / 4;
      grp.add(rg);
      pulseRings.push({ mesh: rg, phase: r / 4 });
    }

    // 命中點爆炎球
    const impactCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff981c, transparent: true, opacity: 0.78, depthWrite: false })
    );
    impactCore.position.z = 1.0;

    grp.add(chestSeal, core, mid, outer, impactCore);
    grp.userData = { chestSeal, sealOuter, sealInner, core, mid, outer, pulseRings, impactCore, flameTex };
    return grp;
  }

  // 【本命神兵・焦黑玉佩（特級火）「遇火重生」華麗浴火鳳凰重生特效！】
  function createPhoenixRebirthVfxMesh() {
    const grp = new THREE.Group();
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 5.8, 42, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff6b14, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }));
    pillar.position.y = 21;
    const innerPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.8, 40, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }));
    innerPillar.position.y = 20;
    const buildPhoenixWing = (side) => {
      const wg = new THREE.Group(); wg.position.set(side * 0.6, 3.2, -0.5);
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.lineTo(side * 4.5, 4.2); sh.lineTo(side * 11.2, 5.8);
      sh.quadraticCurveTo(side * 9.5, 1.2, side * 7.8, -0.8);
      sh.quadraticCurveTo(side * 4.6, 0.2, side * 2.2, -2.5); sh.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), new THREE.MeshBasicMaterial({ color: 0xff8c18, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false }));
      const m2 = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }));
      m2.scale.setScalar(0.72); m2.position.z = 0.08;
      wg.add(m, m2);
      return wg;
    };
    const wingL = buildPhoenixWing(-1);
    const wingR = buildPhoenixWing(1);
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const rg = new THREE.Mesh(new THREE.TorusGeometry(4.2 + i * 2.2, 0.34, 8, 28), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xfff2a8 : 0xff5512, transparent: true, opacity: 0.9, depthWrite: false }));
      rg.rotation.x = Math.PI * 0.5; rg.position.y = 1.0 + i * 3.0;
      grp.add(rg); rings.push(rg);
    }
    grp.add(pillar, innerPillar, wingL, wingR);
    grp.userData = { pillar, innerPillar, wingL, wingR, rings };
    return grp;
  }

  // 【光之力・光速遁行（200 速飛行聖光羽翼與破空光錐！）】

  // ============================================================================
  // 🦊 第四章區域守關：【萬妖女皇・九尾天狐】（16m 長威嚴華美黃金九尾天狐＋九尾靈動擺尾＋藍炎魂燈！）
  // ============================================================================
  let _empressSunSurfTexCache = null;
  let _empressSunWarnTexCache = null;

  function _getEmpressSunSurfTex() {
    if (_empressSunSurfTexCache) return _empressSunSurfTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#ff7a12'; g.fillRect(0, 0, 512, 512);
    // 沸騰米粒組織：小顆柔光斑，左右上下都補畫一份，球面接縫才不會露出來
    let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 620; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 7 + rnd() * 24, k = i % 4;
      const col = k === 0 ? '196, 34, 4' : (k === 1 ? '255, 244, 176' : (k === 2 ? '255, 190, 60' : '255, 122, 16'));
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
        if (x + ox < -r || x + ox > 512 + r || y + oy < -r || y + oy > 512 + r) continue;
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, `rgba(${col}, 0.6)`); gr.addColorStop(1, `rgba(${col}, 0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 2);
    _empressSunSurfTexCache = tex;
    return tex;
  }

  function _getEmpressSunWarnTex() {
    if (_empressSunWarnTexCache) return _empressSunWarnTexCache;
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.translate(256, 256);
    const rad = g.createRadialGradient(0, 0, 14, 0, 0, 250);
    rad.addColorStop(0, 'rgba(255, 240, 150, 0.55)');
    rad.addColorStop(0.5, 'rgba(255, 118, 18, 0.38)');
    rad.addColorStop(0.88, 'rgba(255, 42, 12, 0.52)');
    rad.addColorStop(1, 'rgba(255, 224, 96, 0.96)');
    g.fillStyle = rad; g.beginPath(); g.arc(0, 0, 248, 0, Math.PI * 2); g.fill();
    for (const rr of [244, 224, 172, 116, 62]) {
      g.strokeStyle = rr >= 220 ? 'rgba(255, 244, 150, 0.96)' : 'rgba(255, 186, 64, 0.72)';
      g.lineWidth = rr >= 220 ? 7 : 3.5;
      g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.strokeStyle = 'rgba(255, 232, 120, 0.78)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); g.lineTo(Math.cos(a) * 244, Math.sin(a) * 244); g.stroke();
    }
    _empressSunWarnTexCache = new THREE.CanvasTexture(c);
    return _empressSunWarnTexCache;
  }

  // ── 曲面放樣建模器：沿路徑掃出橢圓截面，多段毛束可併成單一網格（一次繪製）──
  // 點格式 [x, y, z, 橫半徑, 縱半徑, 顏色]；belly＝下腹顏色；lobes＝毛束起伏
  function _loftBuilder(minR = 0.01) { // minR：最細半徑；真人尺寸的模型要傳小一點，尖端才會尖
    const P = [], C = [], U = [], I = [];
    const rgb = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
    const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const api = {
      loft(pts, o = {}) {
        const seg = o.seg || 12, sub = o.sub || 3, rings = [];
        const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), cb = rgb(b[5]), cc = rgb(c[5]);
          for (let k = 0; k < sub + (i === pts.length - 2 ? 1 : 0); k++) {
            const t = k / sub, r = [];
            for (let j = 0; j < 5; j++) {
              const v = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
              r.push(j > 2 ? Math.max(minR, v) : v);
            }
            r.push(cb.map((v, j) => v + (cc[j] - v) * t)); rings.push(r);
          }
        }
        const base = P.length / 3, belly = o.belly !== undefined ? rgb(o.belly) : null;
        let side = null, len = 0;
        rings.forEach((r, i) => {
          const p = rings[Math.max(0, i - 1)], n = rings[Math.min(rings.length - 1, i + 1)], t = norm([n[0] - p[0], n[1] - p[1], n[2] - p[2]]);
          if (!side) side = norm(cross(Math.abs(t[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0], t));
          else { const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]; side = norm([side[0] - t[0] * d, side[1] - t[1] * d, side[2] - t[2] * d]); }
          const up = cross(t, side);
          if (i) len += Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
          for (let s = 0; s < seg; s++) {
            const a = (s / seg) * Math.PI * 2, w = 1 + (o.lobes ? Math.sin(a * o.lobes + i * 0.8) * (o.amp || 0.08) : 0), cx = Math.cos(a) * r[3] * w, sy = Math.sin(a) * r[4] * w;
            for (let j = 0; j < 3; j++) P.push(r[j] + side[j] * cx + up[j] * sy);
            const m = belly ? Math.max(0, Math.min(1, (-Math.sin(a) - 0.25) * 2.2)) : 0;
            for (let j = 0; j < 3; j++) C.push(r[5][j] * (1 - m) + (belly ? belly[j] * m : 0));
            U.push(Math.abs(s / seg * 2 - 1) * (o.uRep || 2), len * 0.22);
          }
        });
        for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < seg; s++) {
          const a = base + i * seg + s, b = base + i * seg + (s + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg);
        }
        if (!o.open) for (const e of [0, rings.length - 1]) { // 兩端封口
          const r = rings[e], c = P.length / 3; P.push(r[0], r[1], r[2]); C.push(...r[5]); U.push(0, 0);
          for (let s = 0; s < seg; s++) { const a = base + e * seg + s, b = base + e * seg + (s + 1) % seg; if (e) I.push(a, b, c); else I.push(b, a, c); }
        }
        return api;
      },
      // 毛束：根粗尖細、尾端帶弧度
      tuft(b, e, r, c0, c1, bend = 0) {
        const m = (k) => b.map((v, j) => v + (e[j] - v) * k), a = m(0.4), d = m(0.75);
        return api.loft([[...b, r * 0.7, r * 0.55, c0], [a[0], a[1] - bend, a[2], r, r * 0.6, c0], [d[0], d[1] - bend * 0.7, d[2], r * 0.55, r * 0.36, c1], [...e, 0.02, 0.02, c1]], { seg: 6, sub: 2 });
      },
      // 橢球／甲片：沿 y 軸放樣
      orb(x, y, z, rx, ry, rz, c, seg = 10) {
        return api.loft([-1, -0.8, -0.35, 0.35, 0.8, 1].map((v) => { const k = Math.sqrt(1 - v * v); return [x, y + v * ry, z, rx * k + minR, rz * k + minR, c]; }), { seg, sub: 2 });
      },
      // 圓環（u、v 為環面兩軸），a0..a1 可只取一段弧
      ring(x, y, z, u, v, R, r, c, o = {}) {
        const n = o.n || 32, a0 = o.a0 || 0, a1 = o.a1 === undefined ? Math.PI * 2 : o.a1;
        return api.loft(Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, k = Math.cos(a) * R, s = Math.sin(a) * R; return [x + u[0] * k + v[0] * s, y + u[1] * k + v[1] * s, z + u[2] * k + v[2] * s, r, o.r2 || r, c]; }), { seg: o.seg || 8, sub: 1 });
      },
      // 鎖鏈：沿折線逐節交錯
      chain(pts, R, r, c) {
        let left = 0, k = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, t = norm(d), s = norm(cross(Math.abs(t[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0], t)), w = cross(t, s);
          for (; left < L; left += R * 1.75, k++) { const e = left / L, v = (k % 2 ? s : w).map((q) => q * 0.66); api.ring(a[0] + d[0] * e, a[1] + d[1] * e, a[2] + d[2] * e, t, v, R * 1.25, r, c, { n: 10, seg: 5 }); }
          left -= L;
        }
        return api;
      },
      // 岩塊：不共用頂點，保留銳利切面
      rock(x, y, z, rx, ry, rz, c, seed = 1, jag = 0.22) {
        const S = 8, H = 5, col = rgb(c), hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v); };
        const at = (h, s) => { const q = (h % H === 0) ? 0 : s % S, f = h / H * Math.PI, a = (q + (h % 2) * 0.5) / S * Math.PI * 2, k = 1 - jag * 0.5 + (hs(h, q) - 0.5) * 2 * jag; return [x + Math.sin(f) * Math.cos(a) * rx * k, y + Math.cos(f) * ry * k, z + Math.sin(f) * Math.sin(a) * rz * k]; };
        const tri = (a, b, d, sh) => { for (const p of [a, b, d]) { I.push(P.length / 3); P.push(...p); C.push(col[0] * sh, col[1] * sh, col[2] * sh); U.push(p[0] * 0.2, p[1] * 0.2); } };
        for (let h = 0; h < H; h++) for (let s = 0; s < S; s++) { const a = at(h, s), b = at(h, s + 1), d = at(h + 1, s), e = at(h + 1, s + 1), sh = 0.75 + hs(h + 9, s) * 0.5; if (h) tri(a, b, d, sh); if (h < H - 1) tri(b, e, d, sh * 0.94); }
        return api;
      },
      // 任意曲面：fn(u, v) → [x, y, z, 顏色]；uv 為 (u, v)，供布料擺動使用
      surf(nu, nv, fn) {
        const base = P.length / 3;
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv); P.push(q[0], q[1], q[2]); C.push(...rgb(q[3])); U.push(i / nu, j / nv); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
        return api;
      },
      build() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2));
        g.setIndex(I); g.computeVertexNormals();
        return g;
      }
    };
    return api;
  }

  // ── 雕塑材質：立體雜訊（凹凸＋色差）、發光裂紋、假環境反射、邊緣光、布料擺動，同一支著色器靠參數切換 ──
  const _SCULPT_FN = `uniform float uT, uNs, uBump, uVar, uCs, uCw, uCi, uEnv, uRimI; uniform vec3 uGrain, uHot, uWarm, uRimC; varying vec3 vSP; float sH, sK;
    float sh1(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float sn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(sh1(i), sh1(i + vec3(1,0,0)), f.x), mix(sh1(i + vec3(0,1,0)), sh1(i + vec3(1,1,0)), f.x), f.y), mix(mix(sh1(i + vec3(0,0,1)), sh1(i + vec3(1,0,1)), f.x), mix(sh1(i + vec3(0,1,1)), sh1(i + vec3(1,1,1)), f.x), f.y), f.z); }
  `;
  function _sculptMat(o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: o.metal || 0, roughness: o.rough === undefined ? 0.8 : o.rough, emissive: o.emissive || 0, emissiveIntensity: o.ei === undefined ? 0.4 : o.ei, side: THREE.DoubleSide });
    const V = (a) => new THREE.Vector3(a[0], a[1], a[2]), u = {
      uT: _fxTime, uNs: { value: o.ns || 1 }, uBump: { value: o.bump || 0 }, uVar: { value: o.vary || 0 }, uCs: { value: o.cs || 1 }, uCw: { value: o.cw || 0.1 }, uCi: { value: o.crack || 0 }, uEnv: { value: o.env || 0 }, uRimI: { value: o.rim || 0 },
      uGrain: { value: V(o.grain || [1, 1, 1]) }, uHot: { value: new THREE.Color(o.hot || 0xffe080) }, uWarm: { value: new THREE.Color(o.warm || 0xff4a08) }, uRimC: { value: new THREE.Color(o.rimC || 0xffffff) }, uSway: { value: o.sway || 0 }
    };
    m.extensions = { derivatives: true };
    m.sculpt = u;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'uniform float uT, uSway; varying vec3 vSP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vSP = position;
        #ifdef USE_UV
          transformed.x += sin(uT * 1.9 - uv.y * 4.5 + position.x) * uSway * uv.y * uv.y; transformed.z += cos(uT * 1.5 - uv.y * 5.0 + position.x * 1.7) * uSway * uv.y * uv.y;
        #endif`);
      sh.fragmentShader = _SCULPT_FN + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 sq = vSP * uGrain * uNs; sH = sn(sq) * 0.5 + sn(sq * 2.3 + 7.0) * 0.3 + sn(sq * 5.9) * 0.2;
        diffuseColor.rgb *= mix(1.0, 0.35 + sH * 1.3, uVar); sK = 0.0;
        if (uCi > 0.0) { vec3 cq = vSP * uCs; float w = sn(cq * 1.7 + 3.0), n = sn(cq + w * 1.1); sK = smoothstep(1.0 - uCw, 1.0, 1.0 - abs(n * 2.0 - 1.0)) * smoothstep(0.22, 0.6, sn(cq * 0.55 + 11.0) + 0.1); diffuseColor.rgb *= 1.0 - 0.6 * sK; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float bh = (sH - sK * 0.5) * uBump; vec3 bx = dFdx(vViewPosition), by = dFdy(vViewPosition), r1 = cross(by, normal), r2 = cross(normal, bx); float dt = dot(bx, r1);
          vec3 gr = sign(dt) * (dFdx(bh) * r1 + dFdy(bh) * r2); normal = normalize(abs(dt) * normal + gr + normal * 1e-7); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 vd = normalize(vViewPosition); float fr = pow(1.0 - abs(dot(normal, vd)), 3.0); vec3 rf = reflect(-vd, normal);
          totalEmissiveRadiance += mix(uWarm, uHot, smoothstep(0.35, 1.0, sK)) * sK * uCi * (0.8 + 0.3 * sin(uT * 2.1 + vSP.y * 0.7 + vSP.z * 0.5)) + uRimC * fr * uRimI;
          float ev = 0.22 + 0.4 * smoothstep(-0.4, 0.8, rf.y) + 0.95 * smoothstep(0.42, 0.55, rf.y) * smoothstep(0.86, 0.7, rf.y) + 0.4 * smoothstep(0.12, 0.0, abs(rf.y + 0.12 + rf.x * 0.15)) - 0.2 * smoothstep(-0.2, -0.7, rf.y);
          totalEmissiveRadiance += diffuseColor.rgb * ev * uEnv; }`);
    };
    m.defines = Object.assign(m.defines || {}, { USE_UV: '' });
    return m;
  }

  const _texFur = () => _efxCanvasTex('fur', 256, (g, s) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
    let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 1500; i++) {
      const x = rnd() * s, y = rnd() * s, l = 14 + rnd() * 34, d = (rnd() - 0.5) * 7;
      g.strokeStyle = rnd() < 0.6 ? `rgba(120,70,20,${0.06 + rnd() * 0.14})` : `rgba(255,255,255,${0.15 + rnd() * 0.3})`; g.lineWidth = 0.8 + rnd() * 1.4;
      for (const oy of [-s, 0, s]) { g.beginPath(); g.moveTo(x, y + oy); g.lineTo(x + d, y + oy + l); g.stroke(); }
    }
  }, [1, 1]);

  // 毛皮材質：毛流紋理＋頂點色＋邊緣金光；sway 有值時尾巴會在顯示卡上做柔軟擺動
  function _foxFurMat(sway) {
    const m = new THREE.MeshStandardMaterial({ map: _texFur(), color: 0xffffff, vertexColors: true, emissive: 0xffa030, emissiveIntensity: 0.1, metalness: 0.0, roughness: 0.62, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFoxT = sway ? sway.t : { value: 0 }; sh.uniforms.uFoxP = { value: sway ? sway.phase : 0 }; sh.uniforms.uFoxA = { value: sway ? 1 : 0 };
      sh.vertexShader = 'uniform float uFoxT, uFoxP, uFoxA;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float fk = uFoxA * pow(clamp(-transformed.z / 15.0, 0.0, 1.2), 1.7);
        transformed.x += sin(uFoxT - fk * 2.2 + uFoxP) * 2.0 * fk; transformed.y += cos(uFoxT * 0.8 - fk * 2.0 + uFoxP * 1.3) * 1.2 * fk;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float foxRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);
        totalEmissiveRadiance += vec3(1.0, 0.72, 0.32) * foxRim * 0.42;`);
    };
    return m;
  }

  // 🦊 萬妖女皇・九尾天狐：流線放樣狐身、蓬鬆九尾、鳳冠與赤綾（腳底 y=0 貼地）
  function createNineTailEmpressBossMesh() {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const GOLD = 0xd9820f, LIGHT = 0xeeb04a, CREAM = 0xe6d8c4, DEEP = 0xa04a08, ICE = 0x5cbcf0, RED = 0xb0122a;
    const furMat = _foxFurMat(null);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffdf80, emissive: 0xc88414, emissiveIntensity: 0.6, metalness: 0.75, roughness: 0.22 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x74ecff }), darkMat = new THREE.MeshBasicMaterial({ color: 0x1a0a14 });
    const redMat = new THREE.MeshStandardMaterial({ color: RED, emissive: 0x7a0818, emissiveIntensity: 0.6, roughness: 0.4 });
    const jadeMat = new THREE.MeshStandardMaterial({ color: 0x7deaff, emissive: 0x1f9fe0, emissiveIntensity: 1.1, metalness: 0.2, roughness: 0.1 });
    const glowMat = (c, op) => new THREE.SpriteMaterial({ map: _texGlow(), color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const blueGlow = glowMat(0x2f9dff, 0.85), softGlow = glowMat(0x3fb4ff, 0.6);
    const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    const glow = (parent, mat, size, x, y, z) => { const m = new THREE.Sprite(mat); m.scale.set(size, size, 1); m.position.set(x, y, z); parent.add(m); return m; };

    // 1. 狐身：臀 → 收腰 → 胸廓 → 揚起的頸線
    const bb = _loftBuilder();
    bb.loft([[0, 6.6, -5.2, 0.6, 0.7, DEEP], [0, 6.75, -4.4, 1.5, 1.65, GOLD], [0, 6.6, -3, 1.9, 2.05, GOLD], [0, 6.45, -1.2, 1.55, 1.6, GOLD], [0, 6.35, 0.8, 1.75, 1.95, GOLD],
      [0, 6.6, 2.4, 1.85, 2.2, GOLD], [0, 7.3, 3.6, 1.55, 1.8, GOLD], [0, 8.1, 4.5, 1.25, 1.35, LIGHT], [0, 8.75, 5.2, 1.05, 1.05, LIGHT]], { seg: 22, sub: 4, belly: CREAM });
    // 胸前雪白鬃毛（由下往上疊層）
    for (let r = 6; r >= 0; r--) for (let c = -3; c <= 3; c++) {
      const k = (c + (r % 2) * 0.5) * 0.44, y = 8.2 - r * 0.52, z = 5.15 - r * 0.2 - Math.abs(k) * 0.55;
      bb.tuft([k, y, z - 0.45], [k * 1.55, y - 1.9, z + 0.25 - Math.abs(k) * 0.25], 0.46, CREAM, 0xffffff, -0.25);
    }
    // 頸背金鬃與臀側毛流
    for (let i = 0; i < 9; i++) for (const s of [-1, 0, 1]) {
      const t = i / 8; bb.tuft([s * 0.7, 9.35 - t * 1.0 - Math.abs(s) * 0.3, 4.6 - t * 3.6], [s * 1.25, 9.6 - t * 1.1 - Math.abs(s) * 0.6, 2.7 - t * 3.6], 0.42, GOLD, 0xffe49a);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bb.tuft([s * 1.5, 7.3 - i * 0.42, -3.6 + (i % 2) * 0.5], [s * 2.1, 6.9 - i * 0.5, -5.7], 0.4, GOLD, 0xffe49a);
    add(body, bb.build(), furMat);

    // 2. 狐首
    const headGroup = new THREE.Group(); headGroup.position.set(0, 8.6, 6.2); body.add(headGroup);
    const hb = _loftBuilder();
    hb.loft([[0, 0.1, -1.6, 0.85, 0.8, GOLD], [0, 0.28, -0.8, 1.35, 1.15, GOLD], [0, 0.3, 0, 1.5, 1.25, GOLD], [0, 0.16, 0.75, 1.24, 1.08, GOLD], [0, -0.12, 1.35, 0.74, 0.68, LIGHT],
      [0, -0.27, 1.95, 0.44, 0.42, LIGHT], [0, -0.33, 2.5, 0.3, 0.28, CREAM], [0, -0.34, 2.72, 0.15, 0.15, CREAM]], { seg: 20, sub: 4, belly: CREAM });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) hb.tuft([s * 1.05, 0.25 - i * 0.2, 0.35 - i * 0.08], [s * (2.35 - i * 0.16), 0.05 - i * 0.36, -0.95 + i * 0.05], 0.4, i < 2 ? GOLD : CREAM, CREAM); // 頰鬃
      hb.loft([[s * 0.8, 1.0, -0.35, 0.72, 0.34, GOLD], [s * 1.02, 2.0, -0.42, 0.66, 0.26, GOLD], [s * 1.3, 3.2, -0.6, 0.36, 0.16, LIGHT], [s * 1.52, 4.25, -0.82, 0.03, 0.03, ICE]], { seg: 10 }); // 耳
      hb.loft([[s * 0.84, 1.15, -0.1, 0.44, 0.12, RED], [s * 1.04, 2.0, -0.2, 0.4, 0.1, RED], [s * 1.28, 3.1, -0.44, 0.16, 0.08, 0xff9a70]], { seg: 8 });
      hb.tuft([s * 0.62, 1.15, 0.05], [s * 1.0, 2.35, 0.12], 0.2, CREAM, 0xffffff);
      hb.loft([[s * 0.36, 0.22, 1.5, 0.03, 0.03, RED], [s * 0.72, 0.66, 1.18, 0.1, 0.08, RED], [s * 1.12, 0.92, 0.74, 0.1, 0.08, RED], [s * 1.55, 1.3, 0.05, 0.02, 0.02, RED]], { seg: 6 }); // 赤紅眼線
      hb.tuft([s * 0.25, -0.45, 2.1], [s * 0.24, -0.9, 2.2], 0.07, 0xffffff, 0xffffff); // 犬齒
      const eye = add(headGroup, _gBall(), eyeMat, s * 0.76, 0.4, 1.2); eye.scale.set(0.42, 0.21, 0.16); eye.rotation.set(-0.25, s * 0.62, s * 0.42);
      const pupil = add(headGroup, _gBall(), darkMat, s * 0.8, 0.4, 1.3); pupil.scale.set(0.055, 0.17, 0.1); pupil.rotation.y = s * 0.62;
      glow(headGroup, softGlow, 1.7, s * 0.85, 0.42, 1.4);
    }
    add(headGroup, hb.build(), furMat);
    add(headGroup, _gBall(), darkMat, 0, -0.2, 2.72).scale.set(0.19, 0.14, 0.14);
    const browMark = add(headGroup, new THREE.OctahedronGeometry(0.4, 0), jadeMat, 0, 1.05, 1.0); browMark.scale.set(0.6, 1.3, 0.45); browMark.rotation.x = -0.85;
    // 鳳冠：七瓣金翎＋冰玉珠
    const cb = _loftBuilder();
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.3, x = Math.sin(a), y = Math.cos(a), L = 2.5 - Math.abs(i) * 0.36, z = -0.45;
      cb.loft([[x * 1.42, 0.3 + y * 1.16, z + 0.3, 0.2, 0.09, GOLD], [x * (1.42 + L * 0.5), 0.3 + y * (1.16 + L * 0.5), z, 0.22, 0.07, GOLD], [x * (1.42 + L), 0.3 + y * (1.16 + L), z - 0.5, 0.02, 0.02, GOLD]], { seg: 6 });
      add(headGroup, _gBall(), jadeMat, x * (1.42 + L * 0.42), 0.3 + y * (1.16 + L * 0.42), z + 0.12).scale.setScalar(i ? 0.13 : 0.22);
    }
    const band = add(headGroup, new THREE.TorusGeometry(1.42, 0.11, 8, 30, Math.PI * 0.8), goldMat, 0, 0.3, -0.15); band.rotation.z = Math.PI * 0.1; band.scale.y = 0.86;
    add(headGroup, cb.build(), goldMat);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(headGroup, _gBall(), i === 3 ? jadeMat : goldMat, s * (1.62 + i * 0.05), 0.35 - i * 0.42, -0.2).scale.setScalar(i === 3 ? 0.17 : 0.09); // 步搖
    const jawGroup = new THREE.Group(); jawGroup.position.set(0, -0.5, 0.6); headGroup.add(jawGroup);
    add(jawGroup, _loftBuilder().loft([[0, 0, -0.3, 0.72, 0.32, CREAM], [0, -0.1, 0.6, 0.46, 0.22, CREAM], [0, -0.08, 1.3, 0.27, 0.15, CREAM], [0, 0, 1.85, 0.1, 0.08, CREAM]], { seg: 12 }).build(), furMat);

    // 3. 四肢：前腿挺直、後腿帶飛節；雪白襪、金踝環、足下狐火
    const buildLeg = (s, hind) => {
      const lg = new THREE.Group(), h = hind ? 6.2 : 6.0; lg.position.set(s * (hind ? 1.35 : 1.25), h, hind ? -3.3 : 2.7);
      const z = hind ? -0.35 : 0.1, f = -h + 0.36, lb = _loftBuilder();
      if (hind) lb.loft([[0, 0.9, 0.1, 0.7, 1.2, GOLD], [s * 0.15, -0.6, 0.35, 0.92, 1.5, GOLD], [s * 0.1, -2.0, 0.5, 0.6, 0.85, GOLD], [0, -3.0, -0.2, 0.4, 0.48, GOLD], [0, -3.9, -0.95, 0.33, 0.38, LIGHT], [0, -5.0, -0.7, 0.31, 0.35, CREAM], [0, f, z, 0.4, 0.4, CREAM]], { seg: 14 });
      else lb.loft([[0, 0.8, 0, 0.6, 1.0, GOLD], [s * 0.1, -0.7, 0, 0.7, 0.95, GOLD], [0, -2.1, -0.15, 0.46, 0.58, GOLD], [0, -3.3, 0.05, 0.35, 0.41, LIGHT], [0, -4.5, 0.05, 0.32, 0.36, CREAM], [0, f, z, 0.4, 0.4, CREAM]], { seg: 14 });
      lb.loft([[0, f, z - 0.45, 0.28, 0.26, CREAM], [0, f, z + 0.2, 0.52, 0.36, CREAM], [0, f - 0.08, z + 0.85, 0.46, 0.27, CREAM], [0, f - 0.14, z + 1.2, 0.2, 0.15, CREAM]], { seg: 12 });
      for (const t of [-1, 0, 1]) lb.tuft([t * 0.25, f - 0.12, z + 1.0], [t * 0.3, f - 0.3, z + 1.55], 0.1, 0xffd870, 0xfff4c0);
      for (let i = 0; i < 3; i++) lb.tuft([0, -2.0 - i * 0.7, hind ? -0.1 - i * 0.35 : -0.35], [0, -2.9 - i * 0.7, hind ? -1.2 - i * 0.3 : -1.0], 0.26, GOLD, 0xffe49a);
      add(lg, lb.build(), furMat);
      const ring = add(lg, new THREE.TorusGeometry(0.5, 0.1, 8, 20), goldMat, 0, hind ? -4.6 : -4.3, hind ? -0.8 : 0.05); ring.rotation.x = Math.PI / 2;
      glow(lg, softGlow, 3.4, 0, f + 0.35, z + 0.3); body.add(lg);
      return lg;
    };
    const legFL = buildLeg(-1, false), legFR = buildLeg(1, false), legBL = buildLeg(-1, true), legBR = buildLeg(1, true);

    // 4. 九尾：九條共用同一份幾何，各自相位擺動；金 → 雪白 → 冰藍尾尖
    const tb = _loftBuilder();
    const path = [[0, 0, 0, 0.4], [0, 0.1, -1.6, 0.7], [0, 0.1, -4, 1.15], [0, 0.6, -7, 1.55], [0, 1.7, -10, 1.62], [0, 3.3, -12.6, 1.22], [0, 5.2, -14.4, 0.68], [0, 7.1, -15.2, 0.04]];
    const tCol = [DEEP, DEEP, GOLD, LIGHT, 0xe8d6b8, 0xd8dce6, 0x9fd4f2, ICE];
    tb.loft(path.map((p, i) => [p[0], p[1], p[2], p[3], p[3], tCol[i]]), { seg: 20, sub: 4, lobes: 7, amp: 0.07 });
    for (let i = 2; i < 7; i++) for (let k = 0; k < 11; k++) {
      const p = path[i], q = path[i + 1], sp = i > 4 ? 0.75 : 1.32, a = (k / 11) * Math.PI * 2 + i * 0.5, r = p[3] * 0.82, cx = Math.cos(a), sy = Math.sin(a);
      tb.tuft([p[0] + cx * r, p[1] + sy * r, p[2]], [cx * r * sp, p[1] + (q[1] - p[1]) * 1.2 + sy * r * sp, p[2] + (q[2] - p[2]) * 1.25], 0.4 - (i - 2) * 0.045, tCol[i], tCol[i + 1]);
    }
    const tailGeo = tb.build(), swayT = { value: 0 }, tails = [], tailLamps = [], tailMats = [];
    const lampGeo = new THREE.OctahedronGeometry(0.62, 0);
    for (let i = 0; i < 9; i++) {
      const n = (i - 4) / 4, tg = new THREE.Group(), phase = i * 0.72, mat = _foxFurMat({ t: swayT, phase });
      tg.position.set(n * 0.75, 7.1 + (1 - Math.abs(n)) * 0.35, -4.6);
      const baseYaw = n * 1.2, basePitch = 0.34 + (1 - Math.abs(n)) * 0.5 + (i % 2) * 0.1, baseRoll = -n * 0.35;
      tg.rotation.set(basePitch, baseYaw, baseRoll);
      const m = add(tg, tailGeo, mat); m.frustumCulled = false; tailMats.push(mat);
      const lamp = new THREE.Group(); lamp.position.set(0, 8.7, -15.2);
      add(lamp, lampGeo, eyeMat); glow(lamp, blueGlow, 6.5, 0, 0, 0); tg.add(lamp); body.add(tg);
      tails.push({ grp: tg, baseYaw, basePitch, baseRoll, phase }); tailLamps.push(lamp);
    }

    // 5. 頸環、胸玉、兩道赤綾、背後九曜神輪
    const collar = add(body, new THREE.TorusGeometry(1.55, 0.17, 10, 36), goldMat, 0, 7.75, 4.0); collar.rotation.x = -0.75;
    const chestJade = add(body, new THREE.OctahedronGeometry(0.62, 0), jadeMat, 0, 6.55, 5.75); chestJade.scale.set(0.8, 1.35, 0.6); glow(body, softGlow, 3.6, 0, 6.55, 6.1);
    const sb = _loftBuilder();
    for (const s of [-1, 1]) sb.loft([[s * 1.5, 8.3, 3.7, 0.3, 0.05, RED], [s * 2.5, 9.3, 1.6, 0.6, 0.05, RED], [s * 3.2, 8.7, -1.6, 0.68, 0.05, RED], [s * 4.1, 9.7, -5, 0.62, 0.05, RED], [s * 5.0, 9.0, -8.5, 0.5, 0.05, 0xff5a4a], [s * 6.2, 10.2, -11.5, 0.03, 0.03, 0xffc070]], { seg: 8, sub: 5 });
    const sashMat = _foxFurMat({ t: swayT, phase: 1.1 }); sashMat.emissive = new THREE.Color(0xa01020); sashMat.emissiveIntensity = 0.5;
    add(body, sb.build(), sashMat).frustumCulled = false;
    const backHalo = new THREE.Group(); backHalo.position.set(0, 14.6, -2.6); body.add(backHalo);
    const seal = add(backHalo, _gFace(), new THREE.MeshBasicMaterial({ map: _texSeal(false), color: 0xffc848, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); seal.scale.set(10.8, 10.8, 1);
    add(backHalo, new THREE.TorusGeometry(5.3, 0.1, 8, 64), goldMat);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add(backHalo, lampGeo, goldMat, Math.cos(a) * 5.3, Math.sin(a) * 5.3, 0).scale.setScalar(0.55); }

    // 尾巴在顯示卡上擺動，魂燈要用同一條公式跟上尾尖
    const animate = (dt, elapsed, energy) => {
      swayT.value += dt * (1.5 + energy * 2.4);
      const T = swayT.value, k = Math.pow(15.2 / 15, 1.7);
      tailLamps.forEach((l, i) => { const p = tails[i].phase; l.position.set(Math.sin(T - k * 2.2 + p) * 2 * k, 8.7 + Math.cos(T * 0.8 - k * 2 + p * 1.3) * 1.2 * k + Math.sin(elapsed * 2 + i) * 0.25, -15.2); });
      headGroup.rotation.set(Math.sin(elapsed * 1.3) * 0.04, Math.sin(elapsed * 0.7) * 0.09, 0);
    };
    return { root, body, headGroup, jawGroup, legFL, legFR, legBL, legBR, tails, tailLamps, backHalo, animate, flashMaterials: [furMat, ...tailMats] };
  }

  // ==========================================================================
  // 🦊 九尾天狐特效套件：幾何／貼圖全部共用快取，材質隨物件池重複使用（由 main.js 回收，不需 dispose）
  //    每個物件的動畫都在 userData.anim(...)，只由時間推算、沒有累積狀態，因此可安全重複取用
  // ==========================================================================
  const _efxGeo = {};
  const _efxTex = {};
  const _efxG = (k, fn) => _efxGeo[k] || (_efxGeo[k] = fn());
  const _sat = (v) => Math.max(0, Math.min(1, v));
  const _easeOut = (v, n = 3) => 1 - Math.pow(1 - _sat(v), n);
  const _pulseIn = (p, a, b) => _sat(p / a) * _sat((1 - p) / b); // 快速淡入、尾段淡出

  function _efxCanvasTex(key, size, draw, repeat) {
    if (_efxTex[key]) return _efxTex[key];
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    draw(g, size);
    const t = new THREE.CanvasTexture(c);
    if (repeat) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    _efxTex[key] = t;
    return t;
  }
  const _texGlow = () => _efxCanvasTex('glow', 128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.72)');
    r.addColorStop(0.45, 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  // 柔光圓環：亮峰固定在半徑的 90%，搭配 _setRingR() 可精準對齊判定半徑
  const _texRing = () => _efxCanvasTex('ring', 512, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.6, 'rgba(255,255,255,0.02)');
    r.addColorStop(0.84, 'rgba(255,255,255,0.28)'); r.addColorStop(0.9, 'rgba(255,255,255,1)');
    r.addColorStop(0.93, 'rgba(255,255,255,0.3)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  // 可無縫捲動的能量流（光柱、光束、火尾共用；由 tickEmpressFxTextures 統一捲動）
  const _texFlow = () => _efxCanvasTex('flow', 256, (g, s) => {
    for (let i = 0; i < 46; i++) {
      const x = (i * 97) % s, y = (i * 61) % s, w = 3 + (i % 5) * 3, h = 60 + (i % 4) * 34, a = 0.25 + (i % 4) * 0.18;
      for (const oy of [0, -s]) {
        const gr = g.createLinearGradient(0, y + oy, 0, y + oy + h);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x, y + oy, w, h);
      }
    }
  }, [3, 2]);
  const _texLine = () => _efxCanvasTex('line', 64, (g, s) => {
    const l = g.createLinearGradient(0, 0, 0, s);
    l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,1)'); l.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = l; g.fillRect(0, 0, s, s);
  });
  // 不規則撕裂：由鋸齒折線逐層疊出發光邊緣（直向）
  const _texRift = () => _efxCanvasTex('rift', 512, (g, s) => {
    const n = 18, L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = Math.sin(t * Math.PI) * s * 0.105, j = ((i * 53) % 17) / 17 - 0.5, k = ((i * 37) % 13) / 13;
      const cx = s / 2 + j * s * 0.12 * Math.sin(t * Math.PI), y = s * 0.04 + t * s * 0.92;
      L.push([cx - w * (0.45 + k * 0.75), y]); R.push([cx + w * (1.15 - k * 0.6), y]);
    }
    const trace = () => {
      g.beginPath(); g.moveTo(L[0][0], L[0][1]);
      L.forEach((p) => g.lineTo(p[0], p[1])); R.slice().reverse().forEach((p) => g.lineTo(p[0], p[1]));
      g.closePath();
    };
    g.lineJoin = 'round';
    for (const [w, a] of [[64, 0.05], [42, 0.08], [24, 0.14], [12, 0.3], [5, 0.9]]) {
      g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; trace(); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.4)'; trace(); g.fill();
  });
  const _texCrack = () => _efxCanvasTex('crack', 1024, (g, s) => {
    const h = s / 2;
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const branch = (x, y, a, len, w, depth) => {
      const segs = 7;
      for (let i = 0; i < segs; i++) {
        a += (rnd() - 0.5) * 0.75;
        const nx = x + Math.cos(a) * len / segs, ny = y + Math.sin(a) * len / segs;
        const lw = w * (1 - i / segs * 0.75);
        for (const [m, al] of [[4.5, 0.1], [2.2, 0.25], [1, 0.95]]) {
          g.strokeStyle = `rgba(255,255,255,${al})`; g.lineWidth = lw * m;
          g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        }
        if (depth < 2 && rnd() < 0.42) branch(nx, ny, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), len * 0.42, lw * 0.6, depth + 1);
        x = nx; y = ny;
      }
    };
    g.lineCap = 'round';
    for (let i = 0; i < 13; i++) branch(h, h, (i / 13) * Math.PI * 2 + rnd() * 0.3, h * (0.68 + rnd() * 0.26), 6, 0);
  });
  // 法陣盤：雙圈、符文刻度、九芒星（clock = 時鐘刻度版）
  const _texSeal = (clock) => _efxCanvasTex(clock ? 'clock' : 'seal', 1024, (g, s) => {
    const h = s / 2; g.translate(h, h); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.fillStyle = 'rgba(255,255,255,0.95)';
    for (const [r, w] of [[492, 8], [468, 3], [380, 5], [250, 3], [120, 5]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
    const n = clock ? 60 : 36;
    for (let i = 0; i < n; i++) {
      g.save(); g.rotate((i / n) * Math.PI * 2);
      const big = i % (clock ? 5 : 4) === 0;
      g.fillRect(-(big ? 5 : 2), -462, big ? 10 : 4, big ? 72 : 30);
      if (!clock && !big) g.strokeRect(-11, -426, 22, 28);
      g.restore();
    }
    if (clock) {
      g.font = 'bold 62px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'].forEach((ch, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2; g.fillText(ch, Math.cos(a) * 315, Math.sin(a) * 315);
      });
    } else {
      g.lineWidth = 4;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, b = ((i + 4) / 9) * Math.PI * 2;
        g.beginPath(); g.moveTo(Math.cos(a) * 380, Math.sin(a) * 380); g.lineTo(Math.cos(b) * 380, Math.sin(b) * 380); g.stroke();
      }
    }
  });
  const _texRays = () => _efxCanvasTex('rays', 512, (g, s) => {
    g.translate(s / 2, s / 2);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2, len = s * (0.3 + ((i * 7) % 11) / 11 * 0.19), w = 0.018 + ((i * 5) % 7) / 7 * 0.035;
      const gr = g.createRadialGradient(0, 0, s * 0.08, 0, 0, len);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len); g.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len); g.closePath(); g.fill();
    }
  });
  // 衝刺路徑箭頭（v 往 +z 方向流動）
  const _texLane = () => _efxCanvasTex('lane', 256, (g, s) => {
    const e = g.createLinearGradient(0, 0, s, 0);
    e.addColorStop(0, 'rgba(255,255,255,0.95)'); e.addColorStop(0.05, 'rgba(255,255,255,0.32)'); e.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    e.addColorStop(0.95, 'rgba(255,255,255,0.32)'); e.addColorStop(1, 'rgba(255,255,255,0.95)');
    g.fillStyle = e; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 20; g.lineJoin = 'miter';
    g.beginPath(); g.moveTo(s * 0.24, s * 0.3); g.lineTo(s * 0.5, s * 0.66); g.lineTo(s * 0.76, s * 0.3); g.stroke();
  }, [1, 7]);
  // 女皇法相：九尾展開的巨狐剪影（正面）；眼睛另外一張以便獨立發亮
  const _texPhantom = () => _efxCanvasTex('phantom', 1024, (g, s) => {
    const cx = s / 2, by = s * 0.8;
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const f = (i - 4) / 4, ex = cx + f * s * 0.41, ey = s * (0.1 + Math.abs(f) * Math.abs(f) * 0.34);
      const mx = cx + f * s * 0.46, my = s * 0.62;
      // 沿曲線疊圓點：根部細、中段蓬鬆、尾尖收束
      for (let k = 0; k <= 70; k++) {
        const t = k / 70, u = 1 - t, x0 = cx + f * 40;
        const x = u * u * x0 + 2 * u * t * mx + t * t * ex, y = u * u * by + 2 * u * t * my + t * t * ey;
        const rad = 7 + 50 * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.5)), 0.8);
        g.fillStyle = `rgba(255,255,255,${0.05 + t * 0.05})`; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(cx + f * 40, by); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
    }
    const head = () => {
      g.beginPath(); g.moveTo(cx, s * 0.8);
      g.lineTo(cx - s * 0.055, s * 0.7); g.lineTo(cx - s * 0.17, s * 0.6); g.lineTo(cx - s * 0.155, s * 0.49); g.lineTo(cx - s * 0.2, s * 0.29);
      g.lineTo(cx - s * 0.075, s * 0.43); g.lineTo(cx, s * 0.415); g.lineTo(cx + s * 0.075, s * 0.43);
      g.lineTo(cx + s * 0.2, s * 0.29); g.lineTo(cx + s * 0.155, s * 0.49); g.lineTo(cx + s * 0.17, s * 0.6); g.lineTo(cx + s * 0.055, s * 0.7); g.closePath();
    };
    const hg = g.createLinearGradient(0, s * 0.3, 0, s * 0.8);
    hg.addColorStop(0, 'rgba(255,255,255,0.75)'); hg.addColorStop(1, 'rgba(255,255,255,0.35)');
    g.fillStyle = hg; head(); g.fill();
    for (const [w, a] of [[26, 0.12], [12, 0.3], [4, 0.95]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; head(); g.stroke(); }
  });
  const _texEyes = () => _efxCanvasTex('eyes', 512, (g, s) => {
    for (const d of [-1, 1]) {
      const x = s / 2 + d * s * 0.082, y = s * 0.565;
      const r = g.createRadialGradient(x, y, 0, x, y, s * 0.075);
      r.addColorStop(0, 'rgba(255,255,255,0.85)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(x - s * 0.08, y - s * 0.08, s * 0.16, s * 0.16);
      g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.moveTo(x - d * s * 0.042, y + s * 0.014);
      g.quadraticCurveTo(x, y - s * 0.03, x + d * s * 0.055, y - s * 0.032); g.quadraticCurveTo(x + d * s * 0.02, y + s * 0.026, x - d * s * 0.042, y + s * 0.014); g.fill();
    }
  });
  // 太虛星空：靛藍星雲＋金色銀河＋繁星（領域結界內壁與太虛幻界天幕共用，左右無縫）
  const _texCosmos = () => _efxCanvasTex('cosmos', 1024, (g, s) => {
    g.fillStyle = '#04061a'; g.fillRect(0, 0, s, s);
    let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const blob = (x, y, r, c) => { for (const ox of [-s, 0, s]) { if (x + ox < -r || x + ox > s + r) continue; const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - r, y - r, r * 2, r * 2); } };
    for (let i = 0; i < 90; i++) {
      const x = rnd() * s, band = s * 0.4 + Math.sin(x / s * Math.PI * 4) * s * 0.1, y = band + (rnd() + rnd() - 1) * s * 0.3, k = i % 5;
      blob(x, y, s * (0.05 + rnd() * 0.12), k === 0 ? 'rgba(255,176,84,0.15)' : k < 3 ? 'rgba(48,120,255,0.17)' : 'rgba(142,70,230,0.15)');
    }
    for (let i = 0; i < 1500; i++) {
      const b = rnd(), r = b > 0.985 ? 2.6 : 0.5 + b * 0.9; g.fillStyle = `rgba(${i % 6 ? '210,235,255' : '255,224,160'},${0.35 + rnd() * 0.65})`;
      g.beginPath(); g.arc(rnd() * s, rnd() * s, r, 0, Math.PI * 2); g.fill();
      if (r > 2) blob(rnd() * s, rnd() * s, 14, 'rgba(150,215,255,0.5)');
    }
  });
  // 女皇法相：直接複製本尊模型（共用幾何），換成暗色身軀＋金色輪廓光（走一般混色，疊加會把臉洗白）；anim(p) 先睜眼、再顯形
  function createEmpressSpirit(meshData) {
    const g = meshData.root.clone();
    const mat = new THREE.MeshStandardMaterial({ color: 0x1c1430, transparent: true, opacity: 0, roughness: 1, metalness: 0, side: THREE.DoubleSide, fog: false });
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float spN = abs(dot(normalize(normal), normalize(vViewPosition)));
        totalEmissiveRadiance += mix(vec3(1.0, 0.62, 0.2), vec3(0.35, 0.75, 1.0), smoothstep(0.35, 0.8, spN)) * (pow(1.0 - spN, 2.0) * 1.5 + 0.035);`);
    };
    const eye = new THREE.MeshBasicMaterial({ color: 0xd8fbff, transparent: true, opacity: 0, fog: false });
    const hide = [], body = g.children[meshData.root.children.indexOf(meshData.body)], pick = (o) => body && body.children[meshData.body.children.indexOf(o)];
    const head = pick(meshData.headGroup) || g; if (head !== g) head.rotation.set(0.62, 0, 0); // 低頭俯視眾生
    meshData.tails.forEach((t) => { const c = pick(t.grp); if (c) c.rotation.set(t.basePitch + 0.5, t.baseYaw * 1.12, t.baseRoll); });
    g.traverse((o) => {
      if (o.isSprite) { hide.push(o); return; }
      if (!o.isMesh || !o.material) return;
      const m = o.material;
      if (m.isMeshBasicMaterial) { if (m.color.getHex() === 0x74ecff) { o.material = eye; o.renderOrder = 3; } else hide.push(o); } else { o.material = mat; o.renderOrder = 2; }
      o.frustumCulled = false;
    });
    hide.forEach((o) => { o.visible = false; });
    const eg = [-1, 1].map((s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: _texGlow(), color: 0x8fe9ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); m.position.set(s * 0.8, 0.45, 1.4); m.scale.set(2.2, 1.4, 1); m.renderOrder = 4; head.add(m); return m; });
    g.userData = { anim(p) { mat.opacity = _sat((p - 0.22) / 0.3); eye.opacity = _sat(p / 0.16); eg.forEach((m) => { m.material.opacity = eye.opacity; }); g.scale.setScalar(6 + _easeOut(p, 2) * 0.9); } };
    return g;
  }

  function createEmpressCosmosDome(radius) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 24), new THREE.MeshBasicMaterial({ map: _texCosmos(), side: THREE.BackSide, fog: false }));
    return m;
  }

  function tickEmpressFxTextures(dt) {
    const f = _efxTex.flow, l = _efxTex.lane;
    if (f) f.offset.y = (f.offset.y - dt * 2.1) % 1;
    if (l) l.offset.y = (l.offset.y + dt * 2.6) % 1;
  }

  const _gFlat = () => _efxG('flat', () => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; });
  const _gCyl = () => _efxG('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 28, 1, true));
  const _gTaper = () => _efxG('taper', () => new THREE.CylinderGeometry(0.55, 1, 1, 28, 1, true));
  const _gBall = () => _efxG('ball', () => new THREE.SphereGeometry(1, 28, 20));
  const _gFace = () => _efxG('face', () => new THREE.PlaneGeometry(1, 1));
  // 螺旋光帶：沿 z 由 0 到 1，半徑 1（taper = 尾端收攏）
  const _gHelix = (turns, width, taper) => _efxG(`helix${turns}_${width}_${taper}`, () => {
    const N = Math.max(24, turns * 22), pos = new Float32Array(N * 18), uv = new Float32Array(N * 12);
    const pt = (i, e) => { const t = i / N, a = t * turns * Math.PI * 2 + e * width, r = taper ? Math.pow(1 - t, 0.7) : 1; return [Math.cos(a) * r, Math.sin(a) * r, t]; };
    for (let i = 0; i < N; i++) {
      const q = [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]];
      q.forEach(([k, e], j) => { pos.set(pt(k, e), (i * 6 + j) * 3); uv.set([k / N, e], (i * 6 + j) * 2); });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  });
  // 粒子雲：mode = ball（球形炸開）／ring（貼地環狀）／column（向上飄升）
  const _gCloud = (mode, n) => _efxG(`cloud_${mode}_${n}`, () => {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.35 + Math.random() * 0.65, u = Math.random() * 2 - 1, k = Math.sqrt(1 - u * u);
      if (mode === 'ball') pos.set([Math.cos(a) * k * r, u * r, Math.sin(a) * k * r], i * 3);
      else if (mode === 'ring') pos.set([Math.cos(a) * r, Math.random() * 0.12, Math.sin(a) * r], i * 3);
      else pos.set([Math.cos(a) * r, Math.random(), Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  });
  const _setRingR = (m, r) => m.scale.set(r * 2 / 0.9, 1, r * 2 / 0.9);

  // 發光疊加材質必須 fog:false，否則霧色會被加進畫面形成方塊
  function _efx() {
    const g = new THREE.Group(), mats = [];
    g.userData = { mats };
    // 藍色若用疊加，疊到金色光效或亮色地面會被洗成淡黃白；所以藍色系走一般混色墊底，白／金色才疊加發光
    const isBlue = (c) => (c & 255) > 0xc0 && (c >> 16) < 0xa0;
    const base = (color, opacity, map) => ({ color, opacity, map: map || null, transparent: true, blending: isBlue(color) ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, fog: false });
    const put = (m, color, parent) => { if (isBlue(color)) m.renderOrder = -1; mats.push(m.material); (parent || g).add(m); return m; };
    return {
      g,
      mesh(geo, color, op, map, parent) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign(base(color, op, map), { side: THREE.DoubleSide })));
        return put(m, color, parent);
      },
      sprite(color, op, size, map, parent) {
        const m = new THREE.Sprite(new THREE.SpriteMaterial(base(color, op, map || _texGlow())));
        m.scale.set(size, size, 1); return put(m, color, parent);
      },
      points(geo, color, op, size, parent) {
        const m = new THREE.Points(geo, new THREE.PointsMaterial(Object.assign(base(color, op, _texGlow()), { size, sizeAttenuation: true })));
        return put(m, color, parent);
      }
    };
  }

  // ══ 四大 Boss 共用【能量材質】：火焰／寒霧／沙暴／血氣都由同一支著色器產生，只換色盤 ══
  // flame＝沿 v 方向翻捲並侵蝕邊緣（圓柱、圓錐、球皆可）；pool＝貼地圓盤（裂紋＋亮邊，半徑 1 即判定邊界）
  const _fxTime = { value: 0 };
  const _FX_PAL = { // [亮部, 中間, 暗部, 遮蔽度（0＝純發光、1＝實色）]
    fire: [0xffd870, 0xff7410, 0xa81402, 0.85], ice: [0xd2f5ff, 0x3aa6ff, 0x0b48b8, 0.95], sand: [0xffe9b8, 0xd8933c, 0x5e3310, 0.95],
    blood: [0xffd4dc, 0xf01840, 0x48000f, 0.8], ghost: [0xeaffe2, 0x46f090, 0x064a30, 0.7], gold: [0xfff2b8, 0xffb430, 0xc06a08, 0.8],
    violet: [0xffdcff, 0xc13cff, 0x3c0a78, 0.85], holy: [0xffffff, 0xffe696, 0xd89a30, 0.6], wind: [0xfffbe0, 0xffd66a, 0xa8782a, 0.7]
  };
  const _FX_VS = `varying vec2 vUv; varying vec3 vN, vV;
    void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const _FX_FS = `uniform float uT, uO, uK, uSpd, uP, uS, uRim, uBias, uTip, uA, uB, uSeed, uFill; uniform vec3 c0, c1, c2;
    varying vec2 vUv; varying vec3 vN, vV;
    float hs(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mod(i.x, per), b = mod(i.x + 1.0, per);
      return mix(mix(hs(vec2(a, i.y)), hs(vec2(b, i.y)), f.x), mix(hs(vec2(a, i.y + 1.0)), hs(vec2(b, i.y + 1.0)), f.x), f.y); }
    float fbm(vec2 p, float per) { float s = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { s += a * vn(p, per); p *= 2.0; per *= 2.0; a *= 0.5; } return s; }
    void main() {
      float i;
      #ifdef POOL
        vec2 p = (vUv - 0.5) * 2.0; float r = length(p); if (r > 1.0) discard;
        vec2 q = p * uS + uSeed; float w = fbm(q + uT * uSpd * 0.3, 512.0), n = fbm(q + w * 1.5 - uT * uSpd * 0.2, 512.0);
        float cr = pow(1.0 - abs(n * 2.0 - 0.95), 5.0), inside = smoothstep(uFill, uFill - 0.12, r);
        i = (cr * 0.9 + 0.16 + uBias) * inside * smoothstep(1.0, 0.8, r) + smoothstep(0.05, 0.0, abs(r - 0.95)) * 0.9 + smoothstep(0.07, 0.0, abs(r - uFill)) * 0.5 * step(uFill, 0.99);
      #else
        vec2 q = vec2(vUv.x * uP, vUv.y * uS - uT * uSpd + uSeed);
        float w = fbm(q, uP), n = fbm(q + vec2(w * 1.3, w * 1.7), uP);
        i = smoothstep(0.35, 1.0, n * 1.5 + uBias - vUv.y * uTip) * pow(abs(dot(normalize(vN), normalize(vV))), uRim);
        i *= smoothstep(0.0, uA, vUv.y) * smoothstep(0.0, uB, 1.0 - vUv.y);
      #endif
      vec3 c = mix(mix(c2, c1, smoothstep(0.08, 0.5, i)), c0, smoothstep(0.55, 1.0, i));
      i = clamp(i, 0.0, 1.2) * uO; gl_FragColor = vec4(c * i, clamp(i * uK, 0.0, 1.0));
    }`;
  // o：spd 流速、p 環向格數、s 縱向密度、rim 邊緣柔化、bias 濃度、tip 尾端侵蝕、a/b 兩端淡入長度
  function _fxMat(type, pal, o = {}) {
    const P = _FX_PAL[pal], u = { uT: _fxTime, uSeed: { value: Math.random() * 40 } };
    const def = { uO: 1, uK: P[3], uSpd: 1.6, uP: 6, uS: 3, uRim: 1.3, uBias: 0.25, uTip: 0.35, uA: 0.04, uB: 0.25, uFill: 1 };
    for (const k in def) { const s = k.slice(1).toLowerCase(); u[k] = { value: o[s] !== undefined ? o[s] : def[k] }; }
    P.slice(0, 3).forEach((c, i) => { u['c' + i] = { value: new THREE.Color(c) }; });
    const m = new (THREE.ShaderMaterial || THREE.MeshBasicMaterial)({ uniforms: u, vertexShader: _FX_VS, fragmentShader: (type === 'pool' ? '#define POOL\n' : '') + _FX_FS, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide });
    m.fx = u;
    return m;
  }
  // 在 _efx() 群組內加一片能量面；回傳 mesh，亮度用 mesh.o(v)
  function _fxAdd(f, type, geo, pal, o, parent) {
    const m = new THREE.Mesh(geo, _fxMat(type, pal, o));
    m.o = (v) => { m.material.fx.uO.value = v; m.visible = v > 0.004; };
    m.fill = (v) => { m.material.fx.uFill.value = v; };
    (parent || f.g).add(m); return m;
  }
  const tickBossFx = (elapsed) => { _fxTime.value = elapsed % 600; };
  const _gVase = () => _efxG('vase', () => new THREE.CylinderGeometry(1, 0.62, 1, 28, 6, true));   // 上寬下窄：噴發
  const _gSpike = () => _efxG('fxcone', () => new THREE.CylinderGeometry(0.02, 1, 1, 28, 8, true)); // 尾焰
  const _gRock = () => _efxG('fxrock', () => new THREE.DodecahedronGeometry(1, 0));
  const _gPipe = () => _efxG('fxpipe', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 28, 6, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5); return g; }); // 沿 +z 由 0 到 1 的光束
  // 飛濺碎塊：回傳 upd(age)，拋物線飛散
  function _fxDebris(f, n, mat, size, spd, geo) {
    const L = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, k = 0.45 + ((i * 7) % 10) / 14, m = new THREE.Mesh(geo || _gRock(), mat); f.g.add(m);
      L.push({ m, x: Math.cos(a) * spd * k, z: Math.sin(a) * spd * k, y: spd * (0.9 + ((i * 5) % 7) / 7), s: size * (0.5 + ((i * 3) % 5) / 5), a });
    }
    return (t, g = 46) => L.forEach((d) => { d.m.position.set(d.x * t, Math.max(0.2, 1 + d.y * t - g * t * t * 0.5), d.z * t); d.m.rotation.set(d.a + t * 7, t * 5, 0); d.m.scale.setScalar(d.s); });
  }

  // ══ 如來佛掌（玩家與鐵掌翻江共用）：天降佛掌、遠方佛陀法相、落點法陣；落地爆發見 EMPRESS_FX.heroPalmBlast ══
  const _texWan = () => _efxCanvasTex('wan', 512, (g, s) => { // 佛門「卍」金印：外圈＋蓮瓣
    g.translate(s / 2, s / 2); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineCap = 'square';
    for (const [r, w] of [[236, 12], [206, 4]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
    g.lineWidth = 34; const a = 112;
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -a); g.lineTo(-a, -a); g.stroke(); g.restore(); }
  });
  const _PALM_FINGERS = [[-1.06, 1.25, 2.25, 0.36, -0.17], [-0.36, 1.5, 2.6, 0.38, -0.05], [0.35, 1.42, 2.4, 0.36, 0.07], [1.0, 1.1, 1.85, 0.3, 0.22]]; // x, z, 長, 粗, 張開角
  const _texPalmPrint = () => _efxCanvasTex('palmprint', 512, (g, s) => { // 地上的發光掌印（與佛掌同一組尺寸）
    const X = (x) => s / 2 + x * 62, Y = (z) => s * 0.4 + z * 62 * 1; g.lineCap = 'round'; g.lineJoin = 'round';
    const hand = (grow, col) => {
      g.strokeStyle = g.fillStyle = col;
      _PALM_FINGERS.forEach(([x, z, L, r, y]) => { g.lineWidth = r * 118 + grow; g.beginPath(); g.moveTo(X(x), Y(z)); g.lineTo(X(x + Math.sin(y) * L), Y(z + Math.cos(y) * L)); g.stroke(); });
      g.lineWidth = 48 + grow; g.beginPath(); g.moveTo(X(-0.8), Y(-1.1)); g.lineTo(X(-1.8), Y(-0.1)); g.lineTo(X(-2.35), Y(0.95)); g.stroke();
      g.lineWidth = 70 + grow; g.beginPath(); g.moveTo(X(-0.75), Y(-1.2)); g.lineTo(X(0.65), Y(-1.2)); g.lineTo(X(0.8), Y(0.9)); g.lineTo(X(-0.85), Y(0.95)); g.closePath(); g.stroke(); g.fill();
    };
    hand(30, 'rgba(255,255,255,0.14)'); hand(16, 'rgba(255,255,255,0.3)'); hand(0, 'rgba(255,255,255,0.85)');
  });
  const _buddhaGold = (o = {}) => { const m = _sculptMat(Object.assign({ metal: 0.4, rough: 0.3, ns: 1.6, bump: 0.02, vary: 0.22, env: 0.62, rim: 0.75, rimC: 0xffd070, emissive: 0x8a4c06, ei: 0.35 }, o)); m.transparent = true; m.fog = false; return m; };

  // 掌心朝下、指尖朝 +z；1 單位約為掌寬的三分之一。anim(o 不透明度, age, p 下壓進度)
  function createHeroBuddhaPalmMesh() {
    const f = _efx(), mat = _buddhaGold(), G = 0xf0a828, L = 0xffd470, D = 0xb06a14;
    const geo = _efxG('buddhaHand', () => {
      const b = _loftBuilder(), P = 0xffc850;
      b.loft([[0, 0.12, -2.5, 0.86, 0.62, G], [0, 0.06, -1.9, 1.02, 0.56, G], [-0.04, 0, -1.0, 1.42, 0.52, G], [-0.02, 0.05, 0.1, 1.5, 0.46, G], [0, 0.08, 1.0, 1.42, 0.42, G], [0.02, 0.05, 1.55, 1.2, 0.3, G]], { seg: 28, sub: 5, belly: P });
      b.orb(-0.86, -0.27, -0.85, 0.66, 0.27, 1.1, P, 24); b.orb(0.86, -0.22, -0.5, 0.52, 0.25, 1.25, P, 24); // 大小魚際
      _PALM_FINGERS.forEach(([x, z, len, r, y]) => {
        const at = (t, dy) => [x + Math.sin(y) * len * t, dy, z + Math.cos(y) * len * t], S = [[-0.14, 0.06, 0.92], [0.06, 0.06, 1.04], [0.2, 0.05, 0.98], [0.4, 0.06, 1.07], [0.52, 0.02, 0.92], [0.7, -0.05, 0.98], [0.82, -0.12, 0.86], [0.95, -0.21, 0.72], [1.02, -0.27, 0.3]];
        b.loft(S.map(([t, dy, k]) => [...at(t, dy), r * k, r * k * 0.9, G]), { seg: 16, sub: 3, belly: P });
        const n = at(0.92, -0.2 + r * 0.6); b.orb(n[0], n[1], n[2], r * 0.52, 0.06, r * 0.66, 0xfff0c0, 10);
        const k = at(0.02, r * 0.78); b.orb(k[0], k[1], k[2], r * 0.7, 0.08, r * 0.8, L, 10); // 指節
        b.loft([[x * 0.92, 0.4, z - 0.15, 0.12, 0.08, G], [x * 0.72, 0.5, -0.4, 0.1, 0.07, G], [x * 0.45, 0.55, -1.7, 0.06, 0.05, G]], { seg: 6 });
      });
      b.loft([[-0.7, -0.08, -1.3, 0.5, 0.42, G], [-1.35, -0.12, -0.75, 0.5, 0.42, G], [-1.85, -0.16, -0.1, 0.4, 0.36, G], [-2.12, -0.2, 0.45, 0.4, 0.34, G], [-2.32, -0.26, 0.95, 0.3, 0.26, G], [-2.4, -0.3, 1.18, 0.1, 0.1, G]], { seg: 16, sub: 4, belly: P });
      b.orb(-2.33, -0.04, 0.88, 0.17, 0.06, 0.24, 0xfff0c0, 10);
      const C = 0x9a5a10; // 掌紋
      b.loft([[-1.25, -0.4, 0.75, 0.03, 0.03, C], [-0.5, -0.41, 0.72, 0.05, 0.05, C], [0.3, -0.4, 0.45, 0.05, 0.05, C], [1.1, -0.36, 0.1, 0.03, 0.03, C]], { seg: 6 }); b.loft([[1.15, -0.34, 0.85, 0.03, 0.03, C], [0.4, -0.37, 0.95, 0.05, 0.05, C], [-0.35, -0.34, 1.35, 0.03, 0.03, C]], { seg: 6 });
      return b.build();
    });
    const deco = _efxG('buddhaArm', () => { // 手腕金環、蓮瓣護腕與伸入雲端的袈裟大袖
      const b = _loftBuilder(), a = Math.PI * 2;
      b.loft([[0, 0.12, -2.3, 0.84, 0.64, G], [0, 0.4, -3.3, 0.95, 0.85, G], [0, 1.5, -4.6, 1.1, 1.05, G]], { seg: 20 });
      for (const [z, y, R, r, c] of [[-2.45, 0.14, 0.98, 0.13, L], [-2.75, 0.2, 1.06, 0.18, D], [-3.05, 0.28, 1.08, 0.13, L]]) b.ring(0, y, z, [1, 0, 0], [0, 0.82, 0.2], R, r, c, { n: 36, seg: 8 });
      for (let i = 0; i < 14; i++) { const t = i / 14 * a, x = Math.cos(t), y = Math.sin(t); b.tuft([x * 0.95, 0.3 + y * 0.8, -3.1], [x * 1.5, 0.35 + y * 1.3, -2.15], 0.3, G, L, 0.05); }
      b.loft([[0, 0.75, -3.6, 1.35, 1.25, L], [0, 1.5, -4.4, 1.95, 1.8, 0xd8861c], [0, 3.2, -5.6, 2.5, 2.2, 0xc8741a], [0, 6, -6.8, 2.9, 2.5, D], [0, 11, -7.8, 3.2, 2.8, D], [0, 18, -8.8, 3.5, 3.1, 0x7a4410]], { seg: 42, sub: 5, lobes: 9, amp: 0.07, open: true });
      return b.build();
    });
    const H = new THREE.Mesh(geo, mat), A = new THREE.Mesh(deco, mat); f.g.add(H, A);
    const wan = f.mesh(_gFace(), 0xfff2b0, 0, _texWan()), wg = f.mesh(_gFace(), 0xff9a20, 0, _texGlow()); for (const m of [wan, wg]) { m.rotation.x = Math.PI / 2; m.position.set(0.02, -0.66, -0.1); } wan.scale.set(1.75, 1.75, 1); wg.scale.set(4, 4, 1);
    const halo = f.mesh(_gFlat(), 0xffd060, 0, _texSeal(false)), halo2 = f.mesh(_gFlat(), 0xfff0b0, 0, _texRing()); halo.position.set(0, 1.5, 0.2); halo2.position.set(0, 1.1, 0.2);
    const aura = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 12, s: 2.2, spd: 3.2, tip: 0.6, bias: 0.12, a: 0.1, b: 0.6, rim: 0.6 }); aura.scale.set(2.7, 5, 3.4); aura.position.set(-0.2, 2.1, 0.6);
    const press = [0, 1, 2].map(() => f.mesh(_gFlat(), 0xffe08a, 0, _texRing())), dust = f.points(_gCloud('column', 90), 0xffe6a0, 0, 0.9); dust.scale.set(3.2, 7, 3.8); dust.position.y = 0.3;
    const cloud = Array.from({ length: 9 }, (_, i) => { const m = f.sprite(0xffb040, 0, 5 + i % 3 * 1.6), a = i * 2.4; m.position.set(Math.cos(a) * 2.8, 12 + (i % 3) * 2, -8 + Math.sin(a) * 2.2); return m; });
    f.g.userData.anim = (o, age, p = 0) => {
      mat.opacity = o; H.visible = A.visible = o > 0.01; H.castShadow = false;
      wan.material.opacity = o * (0.75 + 0.25 * Math.sin(age * 9)); wg.material.opacity = o * (0.45 + 0.35 * p);
      halo.scale.set(9, 1, 9); halo.rotation.y = age * 0.9; halo.material.opacity = o * 0.4; halo2.scale.setScalar(8.4 + Math.sin(age * 5) * 0.3); halo2.material.opacity = o * 0.45;
      aura.o(o * (0.25 + 0.6 * p)); dust.rotation.y = age; dust.material.opacity = o * 0.7;
      press.forEach((m, i) => { const q = (age * 1.5 + i / 3) % 1; m.position.y = -0.8 - q * 1.6; m.scale.setScalar(4 + q * 7); m.material.opacity = o * p * (1 - q) * 0.55; });
      cloud.forEach((m, i) => { m.material.opacity = o * (0.3 + 0.08 * Math.sin(age * 2 + i)); });
    };
    return f.g;
  }

  // 遠方佛陀法相：盤坐蓮台、右手施印，面向 +z，高約 11 單位。anim(o, age, p)
  function createHeroBuddhaGhostMesh() {
    const f = _efx(), mat = _buddhaGold({ ns: 0.8, env: 0.5, rim: 1.1, ei: 0.5 }), S = 0xf4b43c, R = 0xc8761c, R2 = 0xe09a30, H = 0x7a4410, L = 0xffe09a;
    const geo = _efxG('buddhaBody', () => {
      const b = _loftBuilder();
      for (const [n, y, r0, r1, h, o] of [[18, 0, 3.4, 5.3, 1.1, 0], [18, 0.35, 3.2, 4.7, 1.25, 0.5]]) for (let i = 0; i < n; i++) { const a = (i + o) / n * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); b.tuft([x * r0, y - 0.7, z * r0], [x * r1, y + h, z * r1], 0.95, R, L, 0.35); }
      b.orb(0, 0.1, 0, 4.1, 0.75, 4.0, R, 28);
      b.loft([[-1.2, 1.6, -0.6, 1.2, 1.0, R], [-3.2, 1.35, 0.5, 1.25, 0.95, R2], [-3.0, 1.15, 2.0, 1.05, 0.8, R2], [-0.6, 1.1, 2.9, 0.85, 0.65, R2], [1.7, 1.2, 2.6, 0.55, 0.45, S]], { seg: 20, sub: 5 });
      b.loft([[1.2, 1.6, -0.6, 1.2, 1.0, R], [3.2, 1.35, 0.5, 1.25, 0.95, R2], [3.0, 1.1, 1.9, 1.05, 0.75, R2], [0.6, 0.95, 2.4, 0.85, 0.6, R2]], { seg: 20, sub: 5 });
      b.loft([[0, 1.0, 0, 2.4, 1.7, R], [0, 2.4, 0, 1.95, 1.4, R], [0, 4.2, -0.05, 2.05, 1.35, R2], [0, 5.7, -0.1, 2.25, 1.15, R2], [0, 6.45, -0.1, 1.5, 0.85, S], [0, 6.85, 0, 0.72, 0.66, S], [0, 7.5, 0.05, 0.64, 0.62, S]], { seg: 30, sub: 5 });
      for (let i = 0; i < 6; i++) { const t = i * 0.42; b.loft([[1.75 - i * 0.12, 6.15 - t * 0.35, 0.55, 0.13, 0.1, L], [0.7 - t * 0.3, 5.0 - t, 1.28, 0.13, 0.1, R], [-0.9 - t * 0.12, 3.6 - t * 0.75, 1.36, 0.13, 0.1, R], [-1.95, 2.7 - t * 0.45, 0.7, 0.1, 0.08, R]], { seg: 6, sub: 4 }); } // 袈裟衣褶
      b.loft([[-1.8, 5.9, -0.1, 0.75, 0.72, S], [-3.0, 4.7, 0.3, 0.68, 0.66, S], [-3.3, 3.9, 0.9, 0.62, 0.6, S], [-3.0, 5.0, 2.0, 0.48, 0.46, S], [-2.8, 6.0, 2.45, 0.34, 0.32, S], [-2.76, 6.5, 2.53, 0.3, 0.2, S]], { seg: 16, sub: 5 });
      b.orb(-1.85, 5.65, -0.1, 0.86, 0.9, 0.82, S, 18); b.orb(1.85, 5.65, -0.1, 0.96, 0.95, 0.88, R2, 18); // 肩
      b.orb(-2.75, 6.75, 2.55, 0.62, 0.72, 0.26, S, 16); for (let i = 0; i < 4; i++) b.loft([[-3.18 + i * 0.29, 7.2, 2.58, 0.15, 0.15, S], [-3.22 + i * 0.32, 7.75, 2.62, 0.15, 0.15, S], [-3.24 + i * 0.33, 8.2 + (i === 1 || i === 2 ? 0.18 : 0), 2.72, 0.07, 0.07, S]], { seg: 8 }); b.tuft([-2.25, 6.6, 2.6], [-1.85, 7.35, 2.85], 0.17, S, S, 0);
      b.loft([[1.8, 5.9, -0.1, 0.85, 0.8, R2], [2.9, 4.5, 0.2, 0.95, 0.85, R2], [2.9, 3.0, 1.0, 0.85, 0.75, R], [1.6, 2.35, 2.1, 0.5, 0.42, S], [0.3, 2.2, 2.5, 0.5, 0.25, S], [-0.6, 2.2, 2.5, 0.25, 0.14, S]], { seg: 16, sub: 5 });
      b.loft([[0, 7.2, 0.15, 0.4, 0.4, S], [0, 7.55, 0.2, 0.78, 0.8, S], [0, 8.2, 0.14, 1.03, 1.0, S], [0, 8.9, 0.08, 1.06, 1.02, S], [0, 9.6, 0, 0.82, 0.82, S], [0, 9.95, 0, 0.2, 0.2, S]], { seg: 24, sub: 5 });
      b.orb(0, 9.2, -0.2, 1.13, 1.05, 1.08, H, 20); b.orb(0, 10.25, -0.15, 0.52, 0.48, 0.52, H, 14);
      for (let i = 0; i < 120; i++) { const u = 1 - i / 150, k = Math.sqrt(1 - u * u), a = i * 2.39996, x = Math.cos(a) * k, z = Math.sin(a) * k; if (z > 0.35 && u < 0.62) continue; b.orb(x * 1.15, 9.2 + u * 1.05, -0.2 + z * 1.1, 0.13, 0.13, 0.13, H, 5); }
      for (const s of [-1, 1]) {
        b.loft([[s * 1.06, 9.05, 0, 0.12, 0.24, S], [s * 1.16, 8.6, 0, 0.13, 0.26, S], [s * 1.12, 7.95, 0.05, 0.11, 0.18, S], [s * 1.08, 7.45, 0.1, 0.1, 0.14, L]], { seg: 8 });
        b.loft([[s * 0.16, 8.72, 1.13, 0.03, 0.03, H], [s * 0.42, 8.62, 1.1, 0.06, 0.05, H], [s * 0.74, 8.74, 0.88, 0.02, 0.03, H]], { seg: 6 }); // 垂目
        b.loft([[s * 0.1, 8.98, 1.12, 0.03, 0.03, H], [s * 0.45, 9.12, 1.02, 0.05, 0.04, H], [s * 0.82, 8.98, 0.78, 0.02, 0.02, H]], { seg: 6 });
      }
      b.loft([[0, 8.95, 1.06, 0.08, 0.06, S], [0, 8.5, 1.2, 0.12, 0.12, S], [0, 8.3, 1.18, 0.19, 0.12, S], [0, 8.2, 1.06, 0.08, 0.06, S]], { seg: 8 });
      b.loft([[-0.32, 7.98, 0.98, 0.03, 0.03, R], [0, 7.92, 1.1, 0.07, 0.06, R], [0.32, 7.98, 0.98, 0.03, 0.03, R]], { seg: 6 });
      return b.build();
    });
    const B = new THREE.Mesh(geo, mat); f.g.add(B);
    const back = f.mesh(_gFace(), 0xffb838, 0, _texGlow()), seal = f.mesh(_gFace(), 0xffd878, 0, _texSeal(false)), ring = f.mesh(_gFace(), 0xfff0b8, 0, _texRing()), rays = f.mesh(_gFace(), 0xffc850, 0, _texRays());
    back.position.set(0, 6.5, -2.2); back.scale.set(22, 22, 1); rays.position.set(0, 8.4, -2.0); seal.position.set(0, 8.4, -1.7); ring.position.set(0, 8.4, -1.5); ring.scale.set(5.4, 5.4, 1); seal.scale.set(11, 11, 1);
    const urna = f.sprite(0xffffff, 0, 1.5); urna.position.set(0, 9.25, 1.25);
    const base = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 16, s: 1.4, spd: 1.6, tip: 0.9, bias: 0.25, a: 0.03, b: 0.7, rim: 0.4 }); base.scale.set(5.8, 6, 5.8); base.position.y = 2;
    f.g.userData.anim = (o, age, p = 0) => {
      mat.opacity = o; B.visible = o > 0.01; const k = 0.85 + 0.15 * Math.sin(age * 3);
      back.material.opacity = o * 0.45 * k; seal.material.opacity = o * 0.55; seal.rotation.z = age * 0.35; ring.material.opacity = o * 0.8 * k; rays.scale.setScalar(20 + p * 8); rays.rotation.z = -age * 0.2; rays.material.opacity = o * (0.3 + 0.35 * p);
      urna.scale.setScalar(1 + p * 3.5); urna.material.opacity = o * (0.5 + 0.5 * p); base.o(o * 0.6);
    };
    return f.g;
  }

  // 落點法陣：水平半徑 1＝判定範圍（外層用 scale(r,1,r)）。anim(k 亮度, age, h 佛掌高度, r)
  function _buddhaWarn(boss) {
    const f = _efx(), c = boss ? 0xff5a26 : 0xffc848, pal = boss ? 'fire' : 'gold', pool = _fxAdd(f, 'pool', _gFlat(), pal, { s: 2.2, spd: 0.5, bias: -0.1 }), seal = f.mesh(_gFlat(), c, 0, _texSeal(false)), wan = f.mesh(_gFlat(), 0xffe9a0, 0, _texWan()), ring = f.mesh(_gFlat(), 0xffffff, 0, _texRing()), sky = f.mesh(_gFlat(), 0xffd070, 0, _texSeal(false)), sky2 = f.mesh(_gFlat(), 0xffb038, 0, _texRays());
    pool.scale.set(2, 1, 2); pool.position.y = 0.16; seal.scale.set(2, 1, 2); seal.position.y = 0.24; wan.position.y = 0.3; ring.position.y = 0.34; 
    const col = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 14, s: 1.4, spd: -2.2, tip: 0, bias: 0.02, a: 0.3, b: 0.25, rim: 1.1 }), core = _fxAdd(f, 'flame', _gCyl(), 'holy', { p: 8, s: 1.2, spd: -3, tip: 0, bias: 0.08, a: 0.35, b: 0.3, rim: 1.4 }), st = f.points(_gCloud('column', 80), 0xffe6a0, 0, 0.8);
    f.g.userData.anim = (k, age, h, p = 0) => {
      pool.o(k * 0.75); pool.fill(Math.max(0.02, p)); seal.material.opacity = k * 0.5; seal.rotation.y = age * 0.5; wan.scale.set(0.75, 1, 0.75); wan.material.opacity = k * (0.26 + 0.3 * p); _setRingR(ring, 1.25 - p * 0.25); ring.material.opacity = k * 0.7 * p;
      sky.position.y = h + 9; sky2.position.y = h + 10; sky.scale.set(3.4, 1, 3.4); sky2.scale.set(5, 1, 5); sky.rotation.y = -age * 0.6; sky.material.opacity = k * 0.6; sky2.material.opacity = k * 0.5;
      col.scale.set(0.62, h, 0.62); core.scale.set(0.24, h, 0.24); col.position.y = core.position.y = h / 2; col.o(k * 0.4); core.o(k * 0.45); st.scale.set(0.8, h, 0.8); st.rotation.y = age * 0.8; st.material.opacity = k * 0.8;
    };
    return f.g;
  }
  const createHeroBuddhaWarnMesh = () => _buddhaWarn(false), createHeroBuddhaWarnBossMesh = () => _buddhaWarn(true);

  // ── 一次性特效：createEmpressFx(kind)，anim(p, age, elapsed, opts)，p = 0..1 ──
  const EMPRESS_FX = {
    // 領域・睜眼：橫向十字星芒
    domainEye() {
      const f = _efx();
      const gl = f.sprite(0x35b8ff, 0, 5), a = f.sprite(0xffffff, 0, 1), b = f.sprite(0x9af0ff, 0, 1);
      f.g.userData.anim = (p) => {
        const k = _pulseIn(p, 0.18, 0.7), w = _easeOut(p / 0.3);
        a.scale.set(1 + w * 10, 0.5, 1); b.scale.set(0.35, 0.6 + w * 3, 1); gl.scale.setScalar(2 + w * 3.5);
        gl.material.opacity = k * 0.8; a.material.opacity = b.material.opacity = k;
      };
      return f.g;
    },
    // 領域・起陣：腳下九芒大陣鋪開，九道狐火光柱依序沖天（opts.lit＝已點亮的盞數）
    domainCast() {
      const f = _efx();
      const seal = f.mesh(_gFlat(), 0xffc548, 0, _texSeal(false)), clk = f.mesh(_gFlat(), 0x6fdcff, 0, _texSeal(true)), rim = f.mesh(_gFlat(), 0xffe08a, 0, _texRing()), ck = f.mesh(_gFlat(), 0x58d0ff, 0, _texCrack());
      seal.position.y = 0.5; clk.position.y = 0.45; rim.position.y = 0.55; ck.position.y = 0.4;
      const cols = []; for (let i = 0; i < 9; i++) cols.push([f.mesh(_gTaper(), 0x2f9dff, 0, _texFlow()), f.mesh(_gCyl(), 0xffffff, 0, _texFlow()), f.mesh(_gFlat(), 0x9af0ff, 0, _texRing())]);
      const up = f.points(_gCloud('column', 160), 0x9fe8ff, 0, 1.5);
      f.g.userData.anim = (p, age, el, o) => {
        const lit = o.lit || 0, k = _sat(age / 0.4), e = _easeOut(age / 1.4);
        seal.scale.set(76 * e, 1, 76 * e); seal.rotation.y = age * 0.7; seal.material.opacity = k * 0.9;
        clk.scale.set(112 * e, 1, 112 * e); clk.rotation.y = -age * 0.4; clk.material.opacity = k * 0.6;
        _setRingR(rim, 0.1 + 58 * e); rim.material.opacity = k * 0.9; ck.scale.set(120 * e, 1, 120 * e); ck.material.opacity = k * 0.5;
        cols.forEach((c, i) => {
          const q = _sat(lit - i), a = (i / 9) * Math.PI * 2 + age * 0.25, h = 90 * _easeOut(q), x = Math.cos(a) * 38, z = Math.sin(a) * 38, fl = 0.85 + 0.15 * Math.sin(el * 22 + i * 2);
          c[0].scale.set(3.4 * fl, h + 0.1, 3.4 * fl); c[1].scale.set(1 * fl, h + 0.1, 1 * fl); c[0].position.set(x, h / 2, z); c[1].position.set(x, h / 2, z);
          c[2].position.set(x, 0.6, z); _setRingR(c[2], 0.1 + 6 * q); c[0].material.opacity = q * 0.85; c[1].material.opacity = q * 0.9; c[2].material.opacity = q;
        });
        up.scale.set(56, 46, 56); up.position.y = (age * 9) % 8; up.rotation.y = age * 0.5; up.material.opacity = _sat(lit / 9) * 0.9;
      };
      return f.g;
    },
    // 領域・結界：漆黑星空球由女皇身上擴張，吞沒天宮（opts.r＝目前半徑）
    domainOrb() {
      const f = _efx();
      const mk = (geo, side, map, color) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, map, side, fog: false })); f.g.add(m); return m; };
      const outer = mk(_gBall(), THREE.FrontSide, null, 0x03040f), inner = mk(_gBall(), THREE.BackSide, _texCosmos(), 0xffffff);
      const disc = mk(_efxG('disc', () => { const g = new THREE.CircleGeometry(1, 64); g.rotateX(-Math.PI / 2); return g; }), THREE.DoubleSide, _texCosmos(), 0x7f8fc8);
      const flow = f.mesh(_gBall(), 0x3a8dff, 0.6, _texFlow()), rim = f.mesh(_gFlat(), 0xffd46a, 1, _texRing()), rim2 = f.mesh(_gFlat(), 0x7fe6ff, 1, _texRing());
      const seal = f.mesh(_gFlat(), 0xffd05a, 0, _texSeal(false));
      const bands = [0, 1, 2].map((i) => { const h = f.mesh(_gHelix(3, 0.2, false), i ? 0x8fe8ff : 0xffdf90, 0.9, _texLine()); h.rotation.x = -Math.PI / 2; return h; });
      disc.position.y = 0.7; rim.position.y = 0.95; rim2.position.y = 0.9; seal.position.y = 0.85;
      f.g.userData.anim = (p, age, el, o) => {
        const r = Math.max(0.1, o.r || 0.1), far = _sat((r - 60) / 60);
        outer.scale.setScalar(r); inner.scale.setScalar(r * 0.995); inner.rotation.y = age * 0.12; disc.scale.set(r * 0.99, 1, r * 0.99);
        flow.scale.setScalar(r * 1.015); flow.rotation.y = age * 1.6; flow.material.opacity = 0.6 * (1 - far);
        _setRingR(rim, r * 1.04); _setRingR(rim2, r * 1.12); rim.material.opacity = rim2.material.opacity = 1 - far * 0.8;
        seal.scale.set(130 * far + 0.1, 1, 130 * far + 0.1); seal.rotation.y = age * 0.5; seal.material.opacity = far * 0.8;
        bands.forEach((b, i) => { const br = r * (1.05 + i * 0.03); b.scale.set(br, br, r * 0.9); b.rotation.z = age * (2 + i) + i * 2.1; b.material.opacity = 0.9 * (1 - far); });
      };
      return f.g;
    },
    // 領域・碎界：結界炸成鏡片四散（落入幻界與幻界消散共用）
    domainShatter() {
      const f = _efx();
      const tri = _efxG('shard', () => new THREE.CircleGeometry(1, 3)), sh = [];
      const mats = [0x5cc4ff, 0xffd98a, 0xffffff].map((c, i) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: i ? THREE.AdditiveBlending : THREE.NormalBlending }));
      for (let i = 0; i < 90; i++) {
        const m = new THREE.Mesh(tri, mats[i % 3]), y = 1 - (i + 0.5) / 90 * 1.15, a = i * 2.39996, k = Math.sqrt(Math.max(0, 1 - y * y)), s = 1.5 + (i * 7 % 11) / 11 * 4.5;
        m.scale.set(s, s * 1.7, 1); f.g.add(m); sh.push({ m, d: [Math.cos(a) * k, y, Math.sin(a) * k], v: 0.6 + (i * 5 % 9) / 9, a });
      }
      const fl = f.sprite(0xffffff, 0, 60), rg = f.mesh(_gFlat(), 0xffdc84, 0, _texRing()), rb = f.mesh(_gFlat(), 0x7fe6ff, 0, _texRing()); rg.position.y = 0.6; rb.position.y = 0.5; fl.position.y = 8;
      f.g.userData.anim = (p, age) => {
        const e = _easeOut(p, 2), k = 1 - p;
        sh.forEach((s) => { const r = 16 + e * 62 * s.v; s.m.position.set(s.d[0] * r, 10 + s.d[1] * r - age * age * 7, s.d[2] * r); s.m.rotation.set(s.a + age * 3 * s.v, s.a * 2 + age * 4, age * 2); });
        mats.forEach((m) => { m.opacity = k * 0.75; });
        fl.material.opacity = _sat(1 - p * 3.5); fl.scale.setScalar(50 + e * 90); _setRingR(rg, 4 + e * 88); _setRingR(rb, 2 + e * 66); rg.material.opacity = rb.material.opacity = k;
      };
      return f.g;
    },
    // 領域・降臨：幻界九根金柱依序射出狐火，天頂法陣壓下
    domainArrive() {
      const f = _efx(), cols = [];
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, c = f.mesh(_gCyl(), 0x46b4ff, 0, _texFlow()), g = f.sprite(0x7fe0ff, 0, 22); c.position.set(Math.cos(a) * 84, 58, Math.sin(a) * 84); c.scale.set(2.6, 62, 2.6); g.position.set(Math.cos(a) * 84, 29, Math.sin(a) * 84); cols.push([c, g]); }
      const seal = f.mesh(_gFlat(), 0xffcf5a, 0, _texSeal(false)), rays = f.mesh(_gFlat(), 0xffdf9a, 0, _texRays());
      f.g.userData.anim = (p, age) => {
        const k = _sat((1 - p) / 0.3);
        cols.forEach(([c, g], i) => { const q = _sat((age - 0.15 - i * 0.09) / 0.2); c.material.opacity = q * k * 0.85; g.material.opacity = q * k; g.scale.setScalar(14 + 22 * (1 - q) * q * 4); });
        const d = _easeOut(age / 1.5); seal.position.y = 70 - d * 24; rays.position.y = seal.position.y - 0.5; seal.scale.set(150, 1, 150); rays.scale.set(190, 1, 190); seal.rotation.y = age * 0.6; rays.rotation.y = -age * 0.2;
        seal.material.opacity = d * k * 0.8; rays.material.opacity = d * k * 0.4;
      };
      return f.g;
    },
    // 魂燈聚氣：光點吸入燈芯後閃亮
    gather() {
      const f = _efx();
      const pt = f.points(_gCloud('ball', 26), 0x7fe9ff, 1, 0.9), gl = f.sprite(0x39bfff, 0, 8), hot = f.sprite(0xffffff, 0, 3);
      f.g.userData.anim = (p) => {
        const q = _sat(p / 0.6);
        pt.scale.setScalar(0.2 + (1 - q) * 6.5); pt.rotation.y = p * 5; pt.material.opacity = q < 1 ? 0.25 + q * 0.75 : 0;
        const k = _pulseIn(p, 0.6, 0.4); gl.material.opacity = k * 0.95; hot.material.opacity = k; gl.scale.setScalar(4 + k * 7);
      };
      return f.g;
    },
    // 藍色狐火花（出手、命中、衝刺撞擊共用；opts.scale 控制大小）
    burst() {
      const f = _efx();
      const fl = f.sprite(0xffffff, 1, 6), gl = f.sprite(0x2f9dff, 1, 14), rg = f.sprite(0x86efff, 1, 4, _texRing());
      const pt = f.points(_gCloud('ball', 44), 0x7fe2ff, 1, 1.3);
      const petals = [];
      for (let i = 0; i < 5; i++) { const m = f.mesh(_gFace(), 0x46b6ff, 0.8, _texRift()); m.rotation.y = (i / 5) * Math.PI; petals.push(m); }
      f.g.userData.anim = (p) => {
        const e = _easeOut(p), k = 1 - p;
        fl.material.opacity = _sat(1 - p * 4); gl.material.opacity = k * k; rg.material.opacity = k; pt.material.opacity = k;
        rg.scale.setScalar(3 + e * 17); gl.scale.setScalar(9 + e * 9); pt.scale.set(e * 9, e * 7 + p * p * 3, e * 9);
        petals.forEach((m, i) => { m.scale.set(4 + e * 3, 3 + e * (9 + i % 3 * 2), 1); m.position.y = e * 3.4; m.material.opacity = k * k * 0.8; });
      };
      return f.g;
    },
    // 天光灼痕：貼地裂紋逐漸冷卻
    scorch() {
      const f = _efx();
      const ck = f.mesh(_gFlat(), 0xffc14a, 0.9, _texCrack()), gl = f.mesh(_gFlat(), 0xff8a1e, 0.5, _texGlow());
      ck.position.y = 0.32; gl.position.y = 0.28;
      f.g.userData.anim = (p, a, el, o) => {
        ck.rotation.y = o.seed || 0; ck.scale.set(17, 1, 17); gl.scale.set(19, 1, 19);
        ck.material.opacity = (1 - p) * 0.9; gl.material.opacity = (1 - p) * (1 - p) * 0.45;
      };
      return f.g;
    },
    // 爪擊衝刺路徑：寬度＝實際判定（±13.5m），長度＝300 速 × 0.72s
    lane() {
      const f = _efx();
      const ln = f.mesh(_gFlat(), 0x37b4ff, 0, _texLane()), nose = f.mesh(_gFlat(), 0xbff4ff, 0, _texRing());
      nose.position.y = 0.42;
      f.g.userData.anim = (p, age) => {
        const grow = _easeOut(age / 0.24), k = p < 0.55 ? 0.45 + 0.55 * _sat(age / 0.3) : _sat((1 - p) / 0.45);
        const len = 216 * grow; ln.scale.set(27, 1, Math.max(0.1, len)); ln.position.set(0, 0.36, len / 2); ln.material.opacity = k * 0.9;
        _setRingR(nose, 13.5); nose.material.opacity = k;
      };
      return f.g;
    },
    // 狐形殘影（衝刺與瞬移共用；opts.delay 可依序浮現）
    ghost() {
      const f = _efx();
      const mt = f.mesh(_gBall(), 0x3aaeff, 0.5).material;
      const body = f.g.children[0]; body.scale.set(2.3, 2.2, 5.6); body.position.set(0, 6.4, 0);
      const part = (geo, sx, sy, sz, x, y, z, rx, ry) => { const m = new THREE.Mesh(geo, mt); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); f.g.add(m); };
      const cone = _efxG('cone', () => new THREE.ConeGeometry(1, 1, 8));
      part(_gBall(), 1.5, 1.4, 2.6, 0, 8.7, 6.8);
      for (const s of [-1, 1]) part(cone, 0.6, 3.2, 0.4, s * 1.15, 11, 5.8);
      for (let i = 0; i < 5; i++) { const n = (i - 2) / 2; part(cone, 1.5, 13, 1.5, n * 6, 11 - Math.abs(n) * 2, -10, -1.0, n * 0.7); }
      f.g.userData.anim = (p, a, el, o) => {
        const d = o.delay || 0, q = _sat((p - d) / (1 - d));
        mt.opacity = p < d ? 0 : (1 - q) * (1 - q) * 0.5; if (mt.color.setHex) mt.color.setHex(o.gold ? 0xffc545 : 0x3aaeff);
      };
      return f.g;
    },
    // 混沌鐘時機提示：套在玩家身上的收縮圈，歸零瞬間即為衝刺時機
    bellCue() {
      const f = _efx();
      const rg = f.mesh(_gFlat(), 0xffd35a, 1, _texRing()), inn = f.mesh(_gFlat(), 0x8df4ff, 1, _texRing()), gl = f.mesh(_gFlat(), 0x8df4ff, 0, _texGlow());
      rg.position.y = 0.4; inn.position.y = 0.42; gl.position.y = 0.38;
      f.g.userData.anim = (p, age, el) => {
        const hot = p > 0.8;
        _setRingR(rg, 6 + (1 - p) * 26); _setRingR(inn, 6); gl.scale.set(26, 1, 26);
        if (rg.material.color.setHex) rg.material.color.setHex(hot ? 0x9ffbff : 0xffd35a);
        inn.material.opacity = 0.55 + 0.45 * Math.sin(el * 20); gl.material.opacity = hot ? 0.9 : p * 0.25;
      };
      return f.g;
    },
    // 威壓：女皇法相自背後升起，金瞳睜開後消散
    phantom() {
      const f = _efx();
      const au = f.sprite(0xff9a1e, 0, 110), fx = f.sprite(0xffb83a, 0, 92, _texPhantom()), rim = f.sprite(0x55c8ff, 0, 97, _texPhantom()), ey = f.sprite(0xfff0a0, 0, 92, _texEyes());
      const waves = [0, 1, 2].map(() => f.mesh(_gFlat(), 0xffc53d, 0, _texRing()));
      const sl = f.mesh(_gFlat(), 0xffc53d, 0, _texSeal(false)); sl.position.y = 0.4;
      f.g.userData.anim = (p, age) => {
        const k = _pulseIn(p, 0.22, 0.32), y = 20 + _easeOut(p, 2) * 24;
        [au, fx, rim, ey].forEach((m) => { m.position.y = y; });
        const s = 0.8 + _easeOut(p) * 0.25; fx.scale.set(92 * s, 92 * s, 1); rim.scale.set(97 * s, 97 * s, 1); ey.scale.set(92 * s, 92 * s, 1);
        au.material.opacity = k * 0.22; fx.material.opacity = k * 0.9; rim.material.opacity = k * 0.3;
        ey.material.opacity = _sat((p - 0.18) / 0.08) * _sat((1 - p) / 0.15);
        waves.forEach((w, i) => { const q = _sat((p - i * 0.13) / 0.55); w.position.y = 0.4 + i * 0.05; _setRingR(w, 6 + _easeOut(q, 2) * 150); w.material.opacity = q > 0 ? (1 - q) * 0.95 : 0; });
        sl.rotation.y = age * 0.6; sl.scale.set(64, 1, 64); sl.material.opacity = k * 0.75;
      };
      return f.g;
    },
    // 空間裂隙：撕開 → 吞吐光點 → 閉合
    rift() {
      const f = _efx();
      const bl = f.sprite(0x2f8dff, 0, 30, _texRift()), go = f.sprite(0xffd15a, 0, 26, _texRift()), wh = f.sprite(0xffffff, 0, 22, _texRift());
      const gl = f.sprite(0x3aa0ff, 0, 40), rg = f.mesh(_gFlat(), 0x7fdcff, 0, _texRing()), pt = f.points(_gCloud('ball', 40), 0xffe08a, 0, 1.3);
      [bl, go, wh, gl, pt].forEach((m) => { m.position.y = 11; }); rg.position.y = 0.4;
      f.g.userData.anim = (p) => {
        const op = _easeOut(p / 0.22) * _easeOut((1 - p) / 0.45, 2);
        bl.scale.set(34 * op + 0.5, 36, 1); go.scale.set(24 * op + 0.4, 31, 1); wh.scale.set(12 * op + 0.3, 26, 1);
        bl.material.opacity = op; go.material.opacity = op * 0.9; wh.material.opacity = op; gl.material.opacity = op * 0.55;
        const e = _easeOut(p); _setRingR(rg, 3 + e * 26); rg.material.opacity = 1 - p; pt.scale.setScalar(2 + e * 17); pt.material.opacity = 1 - p;
      };
      return f.g;
    },
    // 時間之力：時鐘陣展開，指針倒轉後凝滯，外圈光點停在半空
    clock() {
      const f = _efx();
      const dial = f.mesh(_gFlat(), 0x7fe6ff, 0, _texSeal(true)), rim = f.mesh(_gFlat(), 0xffd76a, 0, _texRing()), gl = f.mesh(_gFlat(), 0x2a78ff, 0, _texGlow());
      const hand = (len, w, col) => { const pv = new THREE.Group(); const m = f.mesh(_gFlat(), col, 0, _texLine(), pv); m.scale.set(len, 1, w); m.position.x = len / 2 - 1; pv.position.y = 0.6; f.g.add(pv); return { pv, m }; };
      const hl = hand(13, 1.8, 0xffffff), hs = hand(8.5, 2.4, 0xffd76a);
      const motes = []; for (let i = 0; i < 12; i++) motes.push(f.sprite(i % 3 ? 0x8ff0ff : 0xffe08a, 0, 2.2));
      dial.position.y = 0.45; rim.position.y = 0.5; gl.position.y = 0.4;
      f.g.userData.anim = (p, age, el) => {
        const k = _pulseIn(p, 0.12, 0.3), e = _easeOut(p / 0.22), turn = _easeOut(p / 0.75, 3);
        dial.scale.set(34 * e, 1, 34 * e); dial.rotation.y = turn * 1.4; dial.material.opacity = k; _setRingR(rim, 17 * e + 0.1); rim.material.opacity = k * 0.9;
        gl.scale.set(40, 1, 40); gl.material.opacity = k * 0.4;
        hl.pv.rotation.y = turn * Math.PI * 7; hs.pv.rotation.y = 1.2 + turn * Math.PI * 2; hl.m.material.opacity = hs.m.material.opacity = k;
        motes.forEach((m, i) => { const a = (i / 12) * Math.PI * 2 + turn * 2.2; m.position.set(Math.cos(a) * 15, 1.5 + turn * (2.5 + (i * 5 % 7)), Math.sin(a) * 15); m.material.opacity = k * (0.7 + 0.3 * Math.sin(el * 6 + i)); });
      };
      return f.g;
    }
  };
  // ── 姥姥特效：枯手與血藤以曲面放樣雕塑，共用幾何 ──
  const _laoFurMat = () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.82, emissive: 0x4a0a10, emissiveIntensity: 0.35, side: THREE.DoubleSide }); return m; };
  const _gLaoArm = () => _efxG('laoarm', () => { // 枯瘦前臂＋掌骨（掌心朝 +z，手腕以下纏黑藤）
    const b = _loftBuilder(), P = 0xcfc0a8, D = 0x4a3326;
    b.loft([[0, -1, 0, 0.75, 0.7, D], [0.15, 1, -0.1, 0.55, 0.5, D], [-0.1, 2.6, 0, 0.42, 0.38, 0x8a7560], [0, 3.8, 0.05, 0.4, 0.3, P], [0, 4.6, 0.1, 0.85, 0.36, P], [0, 5.4, 0.12, 0.98, 0.32, P], [0, 5.75, 0.12, 0.8, 0.22, P]], { seg: 14, lobes: 5, amp: 0.1 });
    for (let k = 0; k < 3; k++) { const L = []; for (let i = 0; i <= 9; i++) { const a = i * 0.95 + k * 2.1, r = 0.75 - i * 0.035; L.push([Math.cos(a) * r, i * 0.42 - 0.6, Math.sin(a) * r, 0.12, 0.12, i > 7 ? 0xb0122a : 0x2a1712]); } b.loft(L, { seg: 6, sub: 2 }); }
    return b.build();
  });
  const _gLaoFinger = () => _efxG('laofinger', () => { // 三節指骨＋血紅利爪，原點在指根
    const P = 0xcfc0a8;
    return _loftBuilder().loft([[0, 0, 0, 0.19, 0.19, P], [0, 0.55, 0.05, 0.14, 0.14, P], [0, 0.95, 0.1, 0.18, 0.18, 0xb8a68c], [0, 1.45, 0.28, 0.12, 0.12, P], [0, 1.8, 0.5, 0.15, 0.15, 0xb8a68c], [0, 2.1, 0.85, 0.1, 0.1, 0x8a1020], [0, 2.2, 1.45, 0.015, 0.015, 0xff2840]], { seg: 8 }).build();
  });
  function _laoHand(parent, mat) {
    const h = new THREE.Group(); h.add(new THREE.Mesh(_gLaoArm(), mat)); const fs = [];
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Mesh(_gLaoFinger(), mat), th = i === 4;
      g.position.set(th ? 0.92 : -0.72 + i * 0.48, th ? 4.75 : 5.6 - Math.abs(i - 1.5) * 0.12, 0.14); g.scale.setScalar(th ? 0.85 : 1.05 - Math.abs(i - 1.5) * 0.1);
      h.add(g); fs.push({ g, z: th ? -0.95 : (1.5 - i) * 0.16 });
    }
    parent.add(h);
    return { h, grip: (c) => fs.forEach((f) => f.g.rotation.set(-0.35 + c * 1.35, 0, f.z * (1 - c * 0.5))) };
  }

  // 【千手抓天】血窪預警（判定半徑 3.1m）→ 枯手破土 → 五指猛然收攏；anim(age, warn, life)
  function createLaolaoGhostHandMesh() {
    const f = _efx(), mat = _laoFurMat();
    const pool = _fxAdd(f, 'pool', _gFlat(), 'blood', { s: 2.2, bias: -0.08 }), ring = f.mesh(_gFlat(), 0xff4a60, 0, _texRing()), au = _fxAdd(f, 'flame', _gVase(), 'blood', { p: 6, s: 1.8, spd: 1.8, tip: 0.8, bias: 0.2, a: 0.2, b: 0.6 });
    const hd = _laoHand(f.g, mat), deb = _fxDebris(f, 6, new THREE.MeshStandardMaterial({ color: 0x3a241a, roughness: 1 }), 0.5, 10);
    pool.position.y = 0.2; pool.scale.set(6.6, 1, 6.6); ring.position.y = 0.26;
    f.g.userData.anim = (age, warn, life) => {
      const w = _sat(age / warn), t = age - warn, end = _sat((life - age) / 0.35), up = t > 0 ? _easeOut(t / 0.14) * end : 0;
      pool.fill(0.15 + w * 0.85); pool.o((0.4 + w * 0.35) * end); _setRingR(ring, 3.1 + (1 - w) * 4); ring.material.opacity = t > 0 ? 0 : w;
      hd.h.visible = t > 0; hd.h.position.y = -7.6 * (1 - up); hd.h.scale.setScalar(1.05); hd.h.rotation.set(Math.sin(age * 9) * 0.08, 0, Math.sin(age * 7 + 1) * 0.1); hd.grip(_easeOut((t - 0.16) / 0.16) * 0.95);
      au.scale.set(3.4, 7 * up + 0.1, 3.4); au.position.y = 3.5 * up; au.o(up * 0.85); deb(t > 0 ? t : 9);
    };
    return f.g;
  }

  // 【萬藤穿心】四股荊棘血藤盤繞纏身，血氣上湧；anim(age)
  function createLaolaoBloodVineMesh() {
    const f = _efx();
    const geo = _efxG('laovine', () => {
      const b = _loftBuilder();
      for (let k = 0; k < 4; k++) {
        const L = []; for (let i = 0; i <= 16; i++) { const a = i * 0.62 * (k % 2 ? -1 : 1) + k * 1.57, r = 2.3 - i * 0.075; L.push([Math.cos(a) * r, i * 0.26 - 0.1, Math.sin(a) * r, 0.2 - i * 0.008, 0.2 - i * 0.008, i > 12 ? 0xff2a40 : 0x6a0c18]); }
        b.loft(L, { seg: 7, sub: 3 });
        for (let i = 1; i < 16; i += 1) { const p = L[i], m = i % 2 ? 1.28 : 0.7; b.tuft([p[0], p[1], p[2]], [p[0] * m, p[1] + 0.35, p[2] * m], 0.1, 0xa01224, 0xffa0a8); }
      }
      return b.build();
    });
    const v = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, emissive: 0x8a0a18, emissiveIntensity: 0.8, roughness: 0.4, side: THREE.DoubleSide })); f.g.add(v);
    const pool = _fxAdd(f, 'pool', _gFlat(), 'blood', { s: 2.5, bias: 0 }), au = _fxAdd(f, 'flame', _gCyl(), 'blood', { p: 6, s: 2, spd: 2.4, tip: 0.6, bias: 0.15, a: 0.15, b: 0.6 }), pt = f.points(_gCloud('column', 40), 0xff5068, 0.95, 0.6);
    pool.scale.set(7, 1, 7); pool.position.y = 0.2; au.scale.set(2.7, 6, 2.7); au.position.y = 3; pt.scale.set(2.6, 6, 2.6);
    f.g.userData.anim = (age) => { const s = 1 - Math.abs(Math.sin(age * 6)) * 0.14; v.scale.set(s, 1, s); v.rotation.y = age * 0.9; pt.rotation.y = -age * 3; pt.position.y = (age * 5) % 2; };
    return f.g;
  }

  // 【血雨凋零】血霧法陣（判定半徑 12m）＋漫天血葉；anim(age, life 總長)
  const _texLeaf = () => _efxCanvasTex('leaf', 64, (g, s) => { g.translate(s / 2, s / 2); g.rotate(0.6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -s * 0.46); g.quadraticCurveTo(s * 0.34, -s * 0.05, 0, s * 0.46); g.quadraticCurveTo(-s * 0.34, -s * 0.05, 0, -s * 0.46); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -s * 0.4); g.lineTo(0, s * 0.4); g.stroke(); });
  function createLaolaoBloodLeafZoneMesh(radius = 12.0) {
    const f = _efx();
    const pool = _fxAdd(f, 'pool', _gFlat(), 'blood', { s: 4, bias: -0.18 }), mist = _fxAdd(f, 'flame', _gCyl(), 'blood', { p: 10, s: 1.2, spd: 0.7, tip: 0.9, bias: 0.15, a: 0.08, b: 0.6, rim: 0.4 }), rg = f.mesh(_gFlat(), 0xff5068, 0, _texRing());
    const lf = [0, 1, 2].map((i) => { const m = new THREE.Points(_gCloud('column', 46 + i), new THREE.PointsMaterial({ map: _texLeaf(), color: [0xff2a40, 0xb00a20, 0xff7050][i], size: 1.3 + i * 0.35, transparent: true, alphaTest: 0.3, fog: false })); f.g.add(m); return m; });
    const rain = _fxAdd(f, 'flame', _gCyl(), 'blood', { p: 26, s: 1.2, spd: -5, tip: 0, bias: -0.12, a: 0.2, b: 0.2, rim: 0.3 });
    pool.position.y = 0.22; pool.scale.set(radius * 2.1, 1, radius * 2.1); mist.scale.set(radius * 0.98, 5, radius * 0.98); mist.position.y = 2.5; rg.position.y = 0.3; rain.scale.set(radius * 0.8, 20, radius * 0.8); rain.position.y = 10;
    f.g.userData.anim = (age, total) => {
      const k = _sat(age / 0.35) * _sat((total - age) / 0.6), q = (age * 0.8) % 1;
      pool.fill(_easeOut(age / 0.5)); pool.o(k * 0.7); mist.o(k * 0.6); rain.o(k * 0.35); _setRingR(rg, 0.1 + radius * q); rg.material.opacity = (1 - q) * k * 0.7;
      lf.forEach((m, i) => { const c = (age * (0.28 + i * 0.07) + i / 3) % 1; m.scale.set(radius * 0.95, 9, radius * 0.95); m.position.y = 13 * (1 - c) - 1; m.rotation.y = age * (0.7 + i * 0.3); m.material.opacity = k * Math.min(1, c * 5, (1 - c) * 5); });
    };
    return f.g;
  }

  // 【精血噬魂】三股血脈絞成鎖鏈，血流由玩家倒灌樹心；本體沿 +z（scale.z＝長度）；anim(age)
  function createLaolaoSoulSiphonBeamMesh() {
    const f = _efx();
    const out = _fxAdd(f, 'flame', _gPipe(), 'blood', { p: 6, s: 5, spd: -6, tip: 0, bias: 0.12, a: 0.03, b: 0.03, rim: 1 }), core = _fxAdd(f, 'flame', _gPipe(), 'blood', { p: 4, s: 4, spd: -9, tip: 0, bias: 0.75, a: 0.02, b: 0.02, rim: 1.6 });
    const hx = [0, 1, 2].map((i) => f.mesh(_gHelix(4, 0.5, false), i === 1 ? 0xffb0b8 : 0xff2040, 0.95, _texLine()));
    const orbs = [0, 1, 2, 3].map(() => f.sprite(0xff5a6c, 0.95, 3)), g1 = f.sprite(0xff2040, 0.9, 11), g2 = f.sprite(0xff2040, 0.8, 7); g2.position.z = 1;
    f.g.userData.anim = (age) => {
      const s = _easeOut(age / 0.25), b = 1 + Math.sin(age * 9) * 0.12; out.scale.set(1.5 * s * b, 1.5 * s * b, 1); core.scale.set(0.6 * s, 0.6 * s, 1);
      hx.forEach((h, i) => { h.scale.set(1.3 * s, 1.3 * s, 1); h.rotation.z = age * 5 + i * 2.1; }); orbs.forEach((o, i) => { o.position.z = 1 - (age * 0.9 + i / 4) % 1; }); g1.scale.setScalar(10 + Math.sin(age * 12) * 2);
    };
    return f.g;
  }

  // 【枯木替身】與本尊同模的枯朽空殼：碧眼、腳下幽綠鬼火（認得出是假的）；anim(age)
  function createLaolaoDecoyMesh() {
    const f = _efx(), md = createLaolaoBossMesh(); md.root.scale.setScalar(0.92); f.g.add(md.root);
    const pool = _fxAdd(f, 'pool', _gFlat(), 'ghost', { s: 3, bias: 0.15 }), au = _fxAdd(f, 'flame', _gVase(), 'ghost', { p: 8, s: 1.6, spd: 1.2, tip: 0.85, bias: 0.25, a: 0.15, b: 0.6 });
    pool.scale.set(15, 1, 15); pool.position.y = 0.2; au.scale.set(6.5, 9, 6.5); au.position.y = 4.5;
    f.g.userData.anim = (age) => { md.root.rotation.z = Math.sin(age * 1.6) * 0.03; };
    return f.g;
  }

  Object.assign(EMPRESS_FX, {
    // 噬魂蓄力：血氣吸入樹心
    laoCharge() {
      const f = _efx();
      const pt = f.points(_gCloud('ball', 80), 0xff4a60, 0, 1.1), gl = f.sprite(0xff1a38, 0, 14), hot = f.sprite(0xffc0c8, 0, 5), sh = _fxAdd(f, 'flame', _gBall(), 'blood', { p: 6, s: 3, spd: -2, tip: 0, bias: 0.25, rim: 0.7, a: 0.01, b: 0.01 }), rg = [0, 1].map(() => f.sprite(0xff5a6c, 0, 10, _texRing()));
      f.g.userData.anim = (p, age) => {
        const q = (age * 1.6) % 1, k = _sat(p * 5) * _sat((1 - p) * 8); pt.scale.setScalar(1 + (1 - q) * 13); pt.rotation.set(age, age * 2, 0); pt.material.opacity = k * q;
        gl.scale.setScalar(8 + p * 12 + Math.sin(age * 22) * 2); gl.material.opacity = k; hot.scale.setScalar(2 + p * 6); hot.material.opacity = k * p; sh.scale.setScalar(1 + p * 2.4); sh.o(k);
        rg.forEach((r, i) => { const c = 1 - (age * 1.1 + i * 0.5) % 1; r.scale.setScalar(4 + c * 22); r.material.opacity = k * (1 - c); });
      };
      return f.g;
    },
    // 鬼手連拍：兩隻巨手左右合拍
    laoSlap() {
      const f = _efx(), mat = _laoFurMat(), hs = [-1, 1].map((s) => { const p = new THREE.Group(); f.g.add(p); const h = _laoHand(p, mat); h.h.position.y = -5; return { p, h, s }; });
      const fl = f.sprite(0xffb0b8, 0, 16), rg = f.mesh(_gFlat(), 0xff4a60, 0, _texRing()), ck = f.mesh(_gFlat(), 0xff2a44, 0, _texCrack()), pt = f.points(_gCloud('ball', 50), 0xff5068, 0, 1); rg.position.y = 0.4; ck.position.y = 0.3; fl.position.y = 3; pt.position.y = 2;
      f.g.userData.anim = (p, age) => {
        const c = _sat(age / 0.13), t = _sat((p - 0.2) / 0.8), k = 1 - t, a = t > 0 ? k : 0;
        hs.forEach(({ p: g, h, s }) => { g.position.set(s * (1.2 + (1 - c) * 9), 4.2, 0); g.rotation.set(-0.25, -s * Math.PI / 2, 0); g.scale.setScalar(1.5 * _sat(k * 3)); h.grip(0.15 + c * 0.25); });
        const e = _easeOut(t); fl.material.opacity = t > 0 ? _sat(1 - t * 3) : 0; fl.scale.setScalar(10 + e * 12); _setRingR(rg, 1 + e * 11); rg.material.opacity = a; ck.scale.set(20, 1, 20); ck.material.opacity = a; pt.scale.setScalar(1 + e * 9); pt.material.opacity = a;
      };
      return f.g;
    },
    // 枯葉遁走（opts.poison＝毒霧爆裂，半徑 15m）
    laoLeaf() {
      const f = _efx();
      const mk = (pal, o) => _fxAdd(f, 'flame', _gBall(), pal, Object.assign({ p: 8, s: 3, spd: 0.9, tip: 0, bias: 0.3, rim: 0.7, a: 0.01, b: 0.01 }, o)), gas = mk('ghost'), gas2 = mk('ghost', { p: 6, s: 2 }), rg = f.mesh(_gFlat(), 0x6affa0, 0, _texRing()); rg.position.y = 0.4;
      const lf = [0, 1].map((i) => { const m = new THREE.Points(_gCloud('ball', 90 + i), new THREE.PointsMaterial({ map: _texLeaf(), color: i ? 0x8a5a2a : 0xb03020, size: 1.5, transparent: true, alphaTest: 0.3, fog: false })); m.position.y = 6; f.g.add(m); return m; });
      f.g.userData.anim = (p, age, el, o) => {
        const e = _easeOut(p), k = 1 - p, R = o.poison ? 15 : 7;
        gas.scale.set(2 + e * (R - 2), 2 + e * R * 0.55, 2 + e * (R - 2)); gas.position.y = 3 + e * 2; gas.material.fx.uBias.value = 0.45 - p * 0.6; gas.o(_sat(k * 1.6) * (o.poison ? 1 : 0.5)); gas2.scale.setScalar(1 + e * R * 0.6); gas2.position.y = 4 + e * 4; gas2.o(_sat(k * 1.4) * (o.poison ? 1 : 0.4));
        _setRingR(rg, 1 + e * R); rg.material.opacity = k; lf.forEach((m, i) => { m.scale.set(2 + e * (13 + i * 4), 6 + e * 5, 2 + e * (13 + i * 4)); m.position.y = 6 - p * p * 5; m.rotation.y = age * (3 - i * 5); m.material.opacity = k; });
      };
      return f.g;
    }
  });

  // ── 沙蟲王特效：流沙、沙暴與吐沙巨柱 ──
  const _wormRock = () => _efxG('wormrockmat', () => new THREE.MeshStandardMaterial({ color: 0xa8763c, roughness: 1, flatShading: true }));

  // 【破土咬預警】流沙漩渦（判定半徑 13.5m）：沙面向內塌陷，外圈收攏；anim(age, warn)
  function createWormCraterMesh() {
    const f = _efx(), R = 13.5;
    const pool = _fxAdd(f, 'pool', _gFlat(), 'sand', { s: 3, bias: -0.05, spd: 2.5 }), hole = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 5, bias: -0.1, spd: 3 }), ring = f.mesh(_gFlat(), 0xff7a2a, 0, _texRing());
    const arms = [0, 1, 2].map((i) => { const h = f.mesh(_gHelix(1, 0.9, true), i ? 0xc07a30 : 0xff7a20, 0.6, _texLine()); h.rotation.x = -Math.PI / 2; return h; });
    const wall = _fxAdd(f, 'flame', _gCyl(), 'sand', { p: 14, s: 1.4, spd: 1.6, tip: 0.9, bias: 0.3, a: 0.1, b: 0.6, rim: 0.4 }), pt = f.points(_gCloud('column', 60), 0xf4cf8c, 0.9, 1.6);
    pool.position.y = 0.3; pool.scale.set(R * 2.1, 1, R * 2.1); hole.position.y = 0.4; ring.position.y = 0.5; wall.scale.set(R, 5, R); wall.position.y = 2.5; pt.scale.set(R * 0.9, 9, R * 0.9);
    f.g.userData.anim = (age, warn) => {
      const w = _sat(age / warn), k = _sat(age / 0.15);
      pool.o(k); hole.scale.set(R * 1.7 * w + 1, 1, R * 1.7 * w + 1); hole.fill(1); hole.o(k * w); _setRingR(ring, R + (1 - w) * 9); ring.material.opacity = k * (0.65 + 0.35 * Math.sin(age * 26));
      arms.forEach((h, i) => { const s = R * 0.92; h.scale.set(s, s, 1.2); h.position.y = 0.6; h.rotation.z = -age * (5 + w * 6) + i * 2.1; });
      wall.o(k * (0.4 + w * 0.6)); pt.rotation.y = age * 5; pt.position.y = (age * 14) % 4 - 1;
    };
    return f.g;
  }

  // 【狂尾橫掃預警】半徑 145m 的沙暴圈，由中心往外填滿；anim(age, warn)
  function createWormTailWarnMesh() {
    const f = _efx(), R = 145;
    const pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 9, bias: -0.12, spd: 2 }), ring = f.mesh(_gFlat(), 0xff8a3a, 0, _texRing()), wall = _fxAdd(f, 'flame', _gCyl(), 'sand', { p: 60, s: 1.2, spd: 1.4, tip: 0.8, bias: 0.35, a: 0.08, b: 0.6, rim: 0.2 }), sw = f.mesh(_gFlat(), 0xffc070, 0, _texRing());
    pool.scale.set(R * 2.1, 1, R * 2.1); _setRingR(ring, R); ring.position.y = 0.2; sw.position.y = 0.3; wall.scale.set(R, 12, R); wall.position.y = 6;
    f.g.userData.anim = (age, warn) => { const w = _sat(age / warn), k = _sat(age / 0.2); pool.fill(0.06 + w * 0.94); pool.o(k * 0.6); ring.material.opacity = k; wall.o(k * 0.9); _setRingR(sw, 1 + R * w); sw.material.opacity = k * 0.8; };
    return f.g;
  }

  // 【衝刺咬預警】貼著沙丘起伏鋪開的長條，寬度＝判定寬 23m；fit(終點位移 x, z, 取地面高函式) 後 anim(age)
  function createWormLaneMesh() {
    const f = _efx(), N = 48;
    const strips = [[0, 23], [-11.2, 0.8], [11.2, 0.8]].map(([o, w], i) => {
      const geo = new THREE.PlaneGeometry(1, 1, 1, N);
      const m = i ? f.mesh(geo, 0xffa040, 1) : _fxAdd(f, 'flame', geo, 'fire', { p: 5, s: 9, spd: 5, tip: 0, bias: -0.08, a: 0.02, b: 0.05, rim: 0 });
      m.frustumCulled = false; return { m, o, w, p: geo.attributes.position };
    });
    f.g.userData.fit = (dx, dz, hAt) => {
      const l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
      strips.forEach(({ o, w, p }, i) => {
        for (let r = 0; r <= N; r++) for (let c = 0; c < 2; c++) { const k = 1 - r / N, s = o + (c - 0.5) * w, x = dx * k + nx * s, z = dz * k + nz * s; p.setXYZ(r * 2 + c, x, hAt(x, z) + (i ? 1 : 0.8), z); }
        p.needsUpdate = true;
      });
    };
    f.g.userData.anim = (age) => { const k = _sat(age / 0.25); strips[0].m.o(k * 0.75); strips[1].m.material.opacity = strips[2].m.material.opacity = k * (0.6 + 0.4 * Math.sin(age * 20)); };
    return f.g;
  }

  // 【滅世吐沙巨柱】沿 +z（scale.z＝長度），可見半徑＝判定半徑；anim(age)
  function createWormSandTorrentMesh() {
    const f = _efx();
    const out = _fxAdd(f, 'flame', _gPipe(), 'sand', { p: 7, s: 9, spd: 11, tip: 0, bias: 0.42, a: 0.01, b: 0.01, rim: 0.7 }), mid = _fxAdd(f, 'flame', _gPipe(), 'gold', { p: 5, s: 8, spd: 15, tip: 0, bias: 0.4, a: 0.01, b: 0.01, rim: 1 }), core = _fxAdd(f, 'flame', _gPipe(), 'gold', { p: 4, s: 6, spd: 19, tip: 0, bias: 0.9, a: 0.01, b: 0.01, rim: 1.8 });
    const hx = [0, 1].map((i) => f.mesh(_gHelix(9, 0.3, false), i ? 0xffe0a0 : 0xffa03a, 0.85, _texLine())), gl = f.sprite(0xffb050, 0.9, 30), rg = [0, 1, 2].map(() => { const m = f.mesh(_gFlat(), 0xffd890, 0.8, _texRing()); m.rotation.x = Math.PI / 2; return m; });
    f.g.userData.anim = (age) => {
      const s = _easeOut(age / 0.25) * (1 + Math.sin(age * 33) * 0.05); out.scale.set(5.3 * s, 5.3 * s, 1); mid.scale.set(3.7 * s, 3.7 * s, 1); core.scale.set(1.9 * s, 1.9 * s, 1);
      hx.forEach((h, i) => { h.scale.set(5.8 * s, 5.8 * s, 1); h.rotation.z = -age * 9 + i * Math.PI; }); rg.forEach((r, i) => { const q = (age * 2.2 + i / 3) % 1; r.position.z = q; _setRingR(r, 6 + q * 3); r.material.opacity = (1 - q) * 0.8; }); gl.scale.setScalar(26 + Math.sin(age * 40) * 4);
    };
    return f.g;
  }
  function createWormSandImpactMesh() {
    const f = _efx();
    const pool = _fxAdd(f, 'pool', _gFlat(), 'sand', { s: 3, bias: 0.35, spd: 3 }), spl = _fxAdd(f, 'flame', _gVase(), 'sand', { p: 9, s: 1.5, spd: 3.6, tip: 0.8, bias: 0.55, a: 0.25, b: 0.6 }), hot = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 6, s: 1.6, spd: 4, tip: 0.9, bias: 0.4, a: 0.25, b: 0.6 }), rg = f.mesh(_gFlat(), 0xffd890, 0, _texRing()), pt = f.points(_gCloud('column', 60), 0xffdc9c, 0.95, 1.7);
    pool.scale.set(15.4, 1, 15.4); pool.position.y = -1.1; spl.position.y = 6; hot.position.y = 4; rg.position.y = -0.9; pt.scale.set(9, 18, 9);
    f.g.userData.anim = (age) => { const s = 1 + Math.sin(age * 27) * 0.06, q = (age * 2.2) % 1; spl.scale.set(9 * s, 15 * s, 9 * s); hot.scale.set(5 * s, 10 * s, 5 * s); _setRingR(rg, 3 + q * 12); rg.material.opacity = 1 - q; pt.rotation.y = age * 6; pt.position.y = (age * 24) % 6 - 1; };
    return f.g;
  }

  // 【狂沙龍捲】三層反向旋轉的漏斗，腳下判定圈半徑 7.5m；anim(age, life 總長)
  function createWormTwisterMesh() {
    const f = _efx();
    const geo = _efxG('twister', () => { const g = new THREE.CylinderGeometry(1, 0.22, 1, 26, 10, true), p = g.attributes.position; if (p.getX) for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, k = (0.3 + 0.7 * y * y) / (0.22 + 0.78 * y), w = Math.sin(y * 7) * 0.09; p.setXYZ(i, p.getX(i) * k + w, p.getY(i), p.getZ(i) * k + Math.cos(y * 6) * 0.09); } g.translate(0, 0.5, 0); return g; });
    const L = [['sand', 1, 26, 0.5], ['gold', 0.66, 24, 0.1], ['sand', 1.25, 17, 0.12]].map(([pal, r, h, b], i) => { const m = _fxAdd(f, 'flame', geo, pal, { p: 5, s: 2.4, spd: 1.2 + i * 0.5, tip: 0.15, bias: b, a: 0.03, b: 0.35, rim: 0.7 }); m.userData.r = r * 7.4; m.userData.h = h; return m; });
    const pool = _fxAdd(f, 'pool', _gFlat(), 'sand', { s: 2.4, bias: 0.15, spd: 3 }), hx = f.mesh(_gHelix(4, 0.35, true), 0xffe2a8, 0.7, _texLine()), pt = f.points(_gCloud('column', 46), 0xf8d8a0, 0.9, 1.3), rk = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(_gRock(), _wormRock()); f.g.add(m); return m; });
    pool.position.y = 0.25; pool.scale.set(15.8, 1, 15.8); hx.rotation.x = -Math.PI / 2; hx.position.y = 0.5; pt.scale.set(6, 22, 6);
    f.g.userData.anim = (age, total) => {
      const k = _easeOut(age / 0.4) * _sat((total - age) / 0.5);
      L.forEach((m, i) => { m.scale.set(m.userData.r * (0.4 + 0.6 * k), m.userData.h * k + 0.1, m.userData.r * (0.4 + 0.6 * k)); m.rotation.y = age * (9 - i * 2); m.o(k); });
      pool.o(k * 0.85); hx.scale.set(6.5 * k + 0.01, 6.5 * k + 0.01, 20 * k + 0.01); hx.rotation.z = age * 10; hx.material.opacity = k * 0.7; pt.rotation.y = age * 9; pt.material.opacity = k;
      rk.forEach((m, i) => { const c = (age * 0.35 + i / 5) % 1, a = age * 7 + i * 1.9, r = 2.5 + c * 5; m.position.set(Math.cos(a) * r, 1 + c * 20 * k, Math.sin(a) * r); m.rotation.set(age * 5 + i, age * 4, 0); m.scale.setScalar(k * (0.5 + (i % 3) * 0.3)); });
    };
    return f.g;
  }

  Object.assign(EMPRESS_FX, {
    // 破土：沙柱噴發＋碎岩＋衝擊沙牆
    wormBurst() {
      const f = _efx();
      const col = _fxAdd(f, 'flame', _gVase(), 'sand', { p: 10, s: 2, spd: 2.8, tip: 0.55, bias: 0.6, a: 0.02, b: 0.5 }), hot = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 7, s: 2, spd: 3.6, tip: 0.8, bias: 0.4, a: 0.02, b: 0.6 }), wv = _fxAdd(f, 'flame', _gCyl(), 'sand', { p: 26, s: 1, spd: 1.6, tip: 0.9, bias: 0.5, a: 0.04, b: 0.6, rim: 0.3 });
      const rg = f.mesh(_gFlat(), 0xffc870, 0, _texRing()), ck = f.mesh(_gFlat(), 0xff8a30, 0, _texCrack()), fl = f.sprite(0xffd080, 0, 40), pt = f.points(_gCloud('ball', 110), 0xffdca0, 0, 2.2), deb = _fxDebris(f, 14, _wormRock(), 2.6, 34);
      rg.position.y = 0.6; ck.position.y = 0.5; fl.position.y = 8;
      f.g.userData.anim = (p, age) => {
        const e = _easeOut(age / 0.45), k = _sat((1 - p) * 1.7), h = 62 * e * (1 - p * 0.45);
        col.scale.set(13 + e * 5, h + 0.1, 13 + e * 5); col.position.y = h / 2; col.o(k); hot.scale.set(8, h * 0.7 + 0.1, 8); hot.position.y = h * 0.35; hot.o(_sat(1 - p * 1.8));
        const r = 6 + _easeOut(p) * 44; wv.scale.set(r, 13 * (1 - p) + 0.1, r); wv.position.y = 6.5 * (1 - p); wv.o(k); _setRingR(rg, r + 3); rg.material.opacity = k * 0.8; ck.scale.set(58, 1, 58); ck.material.opacity = k * 0.9;
        fl.material.opacity = _sat(1 - p * 5); fl.scale.setScalar(30 + p * 90); pt.scale.setScalar(6 + _easeOut(p) * 34); pt.position.y = 12; pt.material.opacity = k; deb(age);
      };
      return f.g;
    },
    // 狂尾橫掃：沙浪由蟲身推到 145m
    wormSweep() {
      const f = _efx();
      const w = [0, 1, 2].map((i) => _fxAdd(f, 'flame', _gCyl(), i === 1 ? 'gold' : 'sand', { p: 48, s: 1, spd: 1.2 + i * 0.6, tip: 0.85, bias: 0.55 - i * 0.1, a: 0.03, b: 0.6, rim: 0.25 })), rg = f.mesh(_gFlat(), 0xffb050, 0, _texRing()), ck = f.mesh(_gFlat(), 0xff7a28, 0, _texCrack()), pt = f.points(_gCloud('column', 160), 0xffdca0, 0, 2.6);
      rg.position.y = 0.7; ck.position.y = 0.6;
      f.g.userData.anim = (p) => {
        const e = _easeOut(p), k = _sat((1 - p) * 2);
        w.forEach((m, i) => { const r = 8 + 137 * Math.max(0, e - i * 0.09), h = (22 - i * 5) * (0.4 + k * 0.6); m.scale.set(r, h, r); m.position.y = h / 2; m.o(k); });
        _setRingR(rg, 8 + 137 * e); rg.material.opacity = k; ck.scale.set(200 * e + 1, 1, 200 * e + 1); ck.material.opacity = k * 0.7; const r = 8 + 130 * e; pt.scale.set(r, 26, r); pt.rotation.y = p * 2; pt.material.opacity = k;
      };
      return f.g;
    },
    // 衝刺咬：包住蟲首的沙暴尾流（+z 為前進方向）
    wormDash() {
      const f = _efx(), g = new THREE.Group(); f.g.add(g); g.rotation.x = -Math.PI / 2;
      const a = _fxAdd(f, 'flame', _gSpike(), 'sand', { p: 9, s: 3, spd: 4, tip: 0.5, bias: 0.5, a: 0.04, b: 0.4, rim: 0.7 }, g), b = _fxAdd(f, 'flame', _gSpike(), 'fire', { p: 7, s: 3, spd: 6, tip: 0.7, bias: 0.25, a: 0.04, b: 0.4 }, g), rg = [0, 1].map(() => { const m = f.mesh(_gFlat(), 0xffd890, 0, _texRing()); m.rotation.x = Math.PI / 2; return m; });
      a.scale.set(15, 90, 15); a.position.y = 36; b.scale.set(12, 60, 12); b.position.y = 20;
      f.g.userData.anim = (p, age) => { const k = _sat(age / 0.15) * _sat((1 - p) * 6); a.o(k); b.o(k * 0.9); rg.forEach((r, i) => { const q = (age * 3 + i * 0.5) % 1; r.position.z = 14 - q * 60; _setRingR(r, 13 + q * 14); r.material.opacity = k * (1 - q); }); };
      return f.g;
    },
    // 吐沙蓄力：沙塵捲入巨口
    wormInhale() {
      const f = _efx();
      const pt = f.points(_gCloud('ball', 120), 0xffd890, 0, 2), gl = f.sprite(0xff9a30, 0, 20), hot = f.sprite(0xfff0c0, 0, 8), rg = [0, 1, 2].map(() => f.sprite(0xffc870, 0, 10, _texRing()));
      f.g.userData.anim = (p, age) => { const k = _sat(p * 6) * _sat((1 - p) * 10), q = (age * 2) % 1; pt.scale.setScalar(2 + (1 - q) * 32); pt.rotation.set(0, age * 5, age * 3); pt.material.opacity = k; gl.scale.setScalar(12 + p * 26); gl.material.opacity = k; hot.scale.setScalar(3 + p * 13); hot.material.opacity = k * p; rg.forEach((r, i) => { const c = 1 - (age * 1.6 + i / 3) % 1; r.scale.setScalar(8 + c * 52); r.material.opacity = k * (1 - c); }); };
      return f.g;
    },
    // 過熱：核心噴出熱浪，提示可以猛攻
    wormHeat() {
      const f = _efx();
      const a = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 8, s: 2, spd: 1.8, tip: 0.8, bias: 0.3, a: 0.2, b: 0.6 }), b = _fxAdd(f, 'flame', _gVase(), 'fire', { p: 9, s: 1.8, spd: 1.4, tip: 0.8, bias: 0.25, a: 0.2, b: 0.6 }), pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 4, bias: 0.1 }), rays = f.sprite(0xffc050, 0, 60, _texRays()), rg = f.mesh(_gFlat(), 0xffd060, 0, _texRing()), pt = f.points(_gCloud('column', 80), 0xffc860, 0, 1.8);
      pool.scale.set(56, 1, 56); pool.position.y = -5.5; rg.position.y = -5.2; b.scale.set(20, 34, 20); b.position.y = 11; a.scale.set(11, 30, 11); a.position.y = 11; rays.position.y = 8; pt.scale.set(18, 34, 18);
      f.g.userData.anim = (p, age) => { const k = _sat(age / 0.4) * _sat((1 - p) * 14), q = (age * 0.9) % 1; a.o(k); b.o(k * 0.8); pool.o(k); rays.material.rotation = age * 0.6; rays.material.opacity = k * 0.55; _setRingR(rg, 4 + q * 40); rg.material.opacity = k * (1 - q); pt.position.y = (age * 16) % 8 - 4; pt.rotation.y = age; pt.material.opacity = k * 0.9; };
      return f.g;
    }
  });

  // ── 金神特效：實體鎏金（劍、刺、璽、壁、拳）＋金焰、陣紋與方孔銅錢 ──
  const _goldFxMat = () => _efxG('goldfxmat', () => _sculptMat({ metal: 0.35, rough: 0.28, ns: 0.9, bump: 0.05, vary: 0.4, env: 0.6, rim: 0.6, rimC: 0xffb030, emissive: 0x7a4204, ei: 0.22 }));
  const _GL = 0xf2b23a, _GG = 0xc07c16, _GD = 0x6a3c08;
  const _gCoin = () => _efxG('goldcoin', () => _loftBuilder().surf(32, 7, (u, v) => { // 方孔銅錢（xy 平面，半徑 1）
    const a = u * Math.PI * 2, i = Math.round(v * 7), q = 0.3 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), [r, z] = [[q, 0.09], [q + 0.1, 0.09], [q + 0.12, 0.05], [0.84, 0.05], [0.87, 0.11], [1, 0.1], [1, -0.1], [q, -0.09]][i];
    return [Math.cos(a) * r, Math.sin(a) * r, z, i === 3 || i === 2 ? _GD : _GL];
  }).build());
  const _texCoin = () => _efxCanvasTex('coin', 64, (g, s) => { g.translate(s / 2, s / 2); g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(0, 0, 28, 0, 7); g.fill(); g.strokeStyle = '#fff2b0'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.stroke(); g.fillStyle = '#6a3a04'; g.fillRect(-8, -8, 16, 16); });
  const _texGoldChar = (ch, col) => _efxCanvasTex('goldchar' + ch + col, 512, (g, s) => {
    g.strokeStyle = g.fillStyle = col; g.lineWidth = 16; g.strokeRect(22, 22, s - 44, s - 44); g.lineWidth = 6; g.strokeRect(48, 48, s - 96, s - 96);
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.strokeRect(x ? s - 116 : 66, y ? s - 116 : 66, 50, 50); g.strokeRect(x ? s - 102 : 80, y ? s - 102 : 80, 22, 22); }
    g.font = '900 300px "Noto Serif TC","Songti TC",STSong,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, s / 2, s / 2 + 12);
  });
  const _charPlane = (parent, ch, col, w, h, op = 1, add = false) => { const m = new THREE.Mesh(_gFace(), new THREE.MeshBasicMaterial({ map: _texGoldChar(ch, col), color: 0xffffff, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.scale.set(w, h, 1); parent.add(m); return m; };

  // 【萬金刺】懸空帝金飛劍（+z 為劍尖）；材質全部共用，每柄只有劍身＋光尾兩次繪製；fly(true) 才拖出光尾
  function createGoldSpikeProjMesh() {
    const g = new THREE.Group(), sw = new THREE.Mesh(_efxG('goldsword', () => {
      const b = _loftBuilder(); b.loft([[0, 0, -0.6, 0.2, 0.1, _GG], [0, 0, 0.1, 0.3, 0.1, _GL], [0, 0, 2.6, 0.24, 0.08, 0xffe9a0], [0, 0, 4.0, 0.01, 0.01, 0xfff6d0]], { seg: 4, sub: 2 });
      for (const s of [-1, 1]) b.loft([[0, 0, -0.55, 0.1, 0.1, _GD], [s * 0.45, 0, -0.45, 0.12, 0.08, _GL], [s * 0.8, 0, 0.05, 0.01, 0.01, _GL]], { seg: 5, sub: 1 });
      b.loft([[0, 0, -0.5, 0.08, 0.08, 0xa02018], [0, 0, -1.4, 0.08, 0.08, 0xa02018], [0, 0, -1.6, 0.16, 0.16, _GL], [0, 0, -1.8, 0.02, 0.02, _GL]], { seg: 6, sub: 1 }); return b.build();
    }), _goldFxMat());
    const tail = new THREE.Mesh(_efxG('goldtail', () => { const b = _loftBuilder(); for (const k of [0, 1]) b.surf(2, 4, (u, v) => { const w = (u - 0.5) * 1.5 * (1 - v * 0.8), c = [0xffe08a, 0xffb020, 0x9a5200, 0x3a1c00, 0][Math.round(v * 4)], q = u === 0.5 ? c : 0; return k ? [w, 0, 2 - v * 13, q] : [0, w, 2 - v * 13, q]; }); return b.build(); }), _efxG('goldtailmat', () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })));
    g.add(sw, tail); g.userData.fly = (v) => { tail.visible = v; }; g.userData.anim = (age, v) => g.userData.fly(v);
    return g;
  }

  // 【金地刺】陣紋＝真實判定圈（半徑 3.5m），注滿即爆；anim(t, 預警秒數, 剩餘秒數)
  function createGoldGroundSpikeMesh() {
    const f = _efx(), pool = _fxAdd(f, 'pool', _gFlat(), 'gold', { s: 3, bias: 0.1, spd: 2 }), seal = f.mesh(_gFlat(), 0xffd060, 0, _texSeal(false)), fl = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 6, s: 1.4, spd: 2.8, tip: 0.8, bias: 0.4, a: 0.15, b: 0.6 }), rg = f.mesh(_gFlat(), 0xffe08a, 0, _texRing()), ck = f.mesh(_gFlat(), 0xffa020, 0, _texCrack());
    const sp = new THREE.Group(), sm = new THREE.Mesh(_efxG('goldthorn', () => {
      const b = _loftBuilder(); b.loft([[0, -1.2, 0, 1.35, 1.35, _GD], [0, 1.5, 0, 1.05, 1.05, _GG], [0.25, 5.2, 0.1, 0.6, 0.6, _GL], [0, 9, 0, 0.01, 0.01, 0xfff0b8]], { seg: 5, sub: 2 });
      for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, h = 2.6 + (i * 5 % 4) * 0.8, s = Math.sin(a), c = Math.cos(a), q = 1.1 + (i % 2) * 0.55; b.loft([[s * q * 0.7, -0.8, c * q * 0.7, 0.6, 0.6, _GD], [s * q, h * 0.35, c * q, 0.45, 0.45, _GG], [s * (q + h * 0.3), h, c * (q + h * 0.3), 0.01, 0.01, 0xffe9a0]], { seg: 5, sub: 2 }); }
      return b.build();
    }), _goldFxMat()); sp.add(sm); f.g.add(sp);
    pool.scale.set(7, 1, 7); pool.position.y = 0.2; seal.position.y = 0.26; seal.scale.set(6.6, 1, 6.6); rg.position.y = 0.4; ck.position.y = 0.3; ck.scale.set(11, 1, 11);
    f.g.userData.anim = (t, warn, left) => {
      const w = _sat(t / warn), e = t - warn, out = _sat((left - 0.2) / 0.4); pool.fill(Math.max(0.05, w)); pool.o(e < 0 ? 1 : out * 0.8); seal.rotation.y = t * 5; seal.material.opacity = e < 0 ? 0.9 : 0;
      sp.visible = e >= 0; sp.position.y = (_easeOut(e / 0.09, 2) - 1) * 9.5 - (1 - out) * 9.5; const k = e < 0 ? 0 : _sat(1 - e / 0.5), q = _easeOut(e / 0.5);
      fl.scale.set(2.6 + q, 9 * q + 0.1, 2.6 + q); fl.position.y = 4.5 * q; fl.o(k); _setRingR(rg, 1 + q * 5); rg.material.opacity = k; ck.material.opacity = e < 0 ? 0 : out * 0.9;
    };
    return f.g;
  }

  // 【金版子】鎮神金壁：自地底升起；厚寬高與實際碰撞相同；anim(age, 剩餘秒數)
  function createGoldWallPanelMesh(width = 18.0, height = 10.5, thickness = 2.6) {
    const f = _efx(), W = width, H = height, T = thickness, up = new THREE.Group(); f.g.add(up);
    const slab = new THREE.Mesh(_efxG(`goldslab${W}_${H}_${T}`, () => {
      const b = _loftBuilder(), box = (x0, x1, y0, y1, z, c) => { for (const s of [-1, 1]) { b.surf(1, 1, (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, s * z, c]); b.surf(1, 1, (u, v) => [s > 0 ? x1 : x0, y0 + (y1 - y0) * v, (u - 0.5) * 2 * z, c]); } b.surf(1, 1, (u, v) => [x0 + (x1 - x0) * u, y1, (v - 0.5) * 2 * z, _GL]); };
      box(-W / 2 + 0.6, W / 2 - 0.6, 0, H - 0.6, T * 0.38, _GG); box(-W / 2 + 0.3, W / 2 - 0.3, 0, 1.1, T / 2, _GD); box(-W / 2 + 0.3, W / 2 - 0.3, H - 1.3, H - 0.2, T / 2, _GL);
      for (const s of [-1, 1]) { const x = s * (W / 2 - 0.7); b.loft([[x, 0, 0, 0.75, T * 0.5, _GD], [x, 1, 0, 0.6, T * 0.44, _GG], [x, H - 1.6, 0, 0.6, T * 0.44, _GG], [x, H - 0.8, 0, 0.85, T * 0.52, _GL], [x, H + 0.1, 0, 0.5, 0.5, _GL], [x, H + 1.5, 0, 0.01, 0.01, 0xffe9a0]], { seg: 12 }); b.loft(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 15; return [x + Math.cos(a) * 0.72, 1 + i / 24 * (H - 3), Math.sin(a) * T * 0.5, 0.16, 0.16, _GL]; }), { seg: 6 }); }
      for (let i = -3; i <= 3; i++) b.loft([[i * 2.1, H - 0.4, 0, 0.5, 0.3, _GG], [i * 2.1, H + 0.4, 0, 0.42, 0.2, _GL], [i * 2.1, H + 1.3 - Math.abs(i) * 0.12, 0, 0.01, 0.01, 0xffe9a0]], { seg: 6 });
      for (const s of [-1, 1]) { b.ring(0, H * 0.5, s * T * 0.42, [1, 0, 0], [0, 1, 0], 3.35, 0.26, _GL, { n: 40 }); for (const x of [-1, 1]) for (const y of [0.32, 0.7]) b.ring(x * 5.4, H * y, s * T * 0.42, [1, 0, 0], [0, 1, 0], 1.25, 0.16, _GL, { n: 24 }); }
      return b.build();
    }), _goldFxMat()); up.add(slab);
    const ch = [-1, 1].map((s) => { const m = _charPlane(up, '鎮', '#ffe88a', 5.0, 5.0, 1, true); m.position.set(0, H * 0.5, s * (T * 0.39 + 0.03)); if (s < 0) m.rotation.y = Math.PI; return m; }), coins = [-1, 1].flatMap((s) => [-1, 1].flatMap((x) => [0.32, 0.7].map((y) => { const m = new THREE.Mesh(_gCoin(), _goldFxMat()); m.position.set(x * 5.4, H * y, s * T * 0.42); m.scale.setScalar(0.95); up.add(m); return m; })));
    const dust = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 12, s: 1.2, spd: 1.8, tip: 0.8, bias: 0.4, a: 0.05, b: 0.6 }), pool = _fxAdd(f, 'pool', _gFlat(), 'gold', { s: 4, bias: 0.05 }), sweep = f.mesh(_gFace(), 0xfff0b0, 0, _texGlow()); pool.scale.set(W + 4, 1, 9); pool.position.y = 0.2; dust.scale.set(W * 0.56, 6, 3.2); dust.position.y = 3; sweep.scale.set(4, H * 1.5, 1);
    f.g.userData.anim = (age, left) => {
      const r = _easeOut(age / 0.2), o = _sat(left / 0.4); up.position.y = (r - 1) * (H + 1.6) - (1 - o) * (H + 1.6); const k = _sat(1 - age / 0.8); dust.o(k); dust.scale.y = 3 + r * 6; pool.o((0.35 + k * 0.6) * o);
      ch.forEach((m) => { m.material.opacity = o * (0.65 + 0.35 * Math.sin(age * 5)); }); coins.forEach((m, i) => { m.rotation.z = age * (i % 2 ? 0.8 : -0.8); });
      const q = (age * 0.55) % 1; sweep.position.set((q - 0.5) * W, H * 0.5, T * 0.55); sweep.material.opacity = Math.sin(q * Math.PI) * 0.35 * o;
    };
    return f.g;
  }

  // 【大金塊】天降帝璽（26×20×26m，中心為原點）；anim(phase, p, age)
  function createGoldColossalBlockMesh() {
    const f = _efx(), k = new THREE.Group(); f.g.add(k); const box = (w, h, y) => { const m = new THREE.Mesh(_efxG(`gbox${w}_${h}`, () => { const b = _loftBuilder(), a = w / 2, q = h / 2, e = Math.min(0.9, h * 0.2); // 倒角方塊
      const R = [[a - e, -q], [a, -q + e], [a, q - e], [a - e, q]]; for (let s = 0; s < 4; s++) { const c = Math.round(Math.cos(s * Math.PI / 2)), n = Math.round(Math.sin(s * Math.PI / 2)); for (let j = 0; j < 3; j++) b.surf(1, 1, (u, v) => { const [r, yy] = R[j + v], t = (u - 0.5) * 2 * r; return [c * r - n * t, yy, n * r + c * t, j === 1 ? _GG : 0xffe08a]; }); }
      for (const s of [-1, 1]) b.surf(1, 1, (u, v) => [(u - 0.5) * 2 * (a - e), s * q, (v - 0.5) * 2 * (a - e), _GG]); return b.build(); }), _goldFxMat()); m.position.y = y; k.add(m); return m; };
    box(26, 13, -3.5); box(22, 3, 4.6); box(17, 2.2, 7.1);
    k.add(new THREE.Mesh(_efxG('goldsealtop', () => { // 盤龍印鈕
      const b = _loftBuilder(); b.loft(Array.from({ length: 26 }, (_, i) => { const t = i / 25, a = t * 13, q = 6.2 - t * 4.2; return [Math.cos(a) * q, 8.8 + t * 5.5, Math.sin(a) * q, 1.25 - Math.abs(t - 0.45) * 1.1, 1.25 - Math.abs(t - 0.45) * 1.1, i % 2 ? _GG : _GL]; }), { seg: 10 });
      b.orb(1.8, 14.8, 0.8, 1.5, 1.2, 1.7, _GL, 12); b.loft([[1.8, 14.7, 2, 1.0, 0.8, _GL], [1.9, 14.5, 3.6, 0.75, 0.5, _GG], [1.9, 14.5, 4.3, 0.2, 0.2, _GD]], { seg: 10 });
      for (const s of [-1, 1]) { b.loft([[1.8 + s * 0.7, 15.6, 0.4, 0.3, 0.3, _GL], [1.8 + s * 1.5, 16.9, -0.8, 0.2, 0.2, _GL], [1.8 + s * 1.4, 18.6, -1.6, 0.01, 0.01, 0xfff0b8]], { seg: 6 }); for (let j = 0; j < 4; j++) { const x = s * 12.4, z = -9 + j * 6; b.orb(x, 3.6, z, 0.9, 0.9, 0.9, _GL, 8); b.orb(z, 3.6, x, 0.9, 0.9, 0.9, _GL, 8); } }
      return b.build();
    }), _goldFxMat()));
    ['財', '寶', '金', '玉'].forEach((c, i) => { const m = _charPlane(k, c, '#6a2a00', 11.5, 11.5, 0.9), a = i * Math.PI / 2; m.position.set(Math.sin(a) * 13.06, -3.5, Math.cos(a) * 13.06); m.rotation.y = a; });
    const btm = _charPlane(k, '金', '#ff3a10', 23, 23); btm.rotation.x = Math.PI / 2; btm.position.y = -10.1; const halo = f.mesh(_gFlat(), 0xffc040, 0, _texSeal(false), k), rays = f.sprite(0xffc848, 0, 80, _texRays(), k), tail = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 11, s: 2, spd: 3, tip: 0.75, bias: 0.4, a: 0.04, b: 0.6 }, k), pt = f.points(_gCloud('ball', 90), 0xffd870, 0, 2.2, k); halo.position.y = -1;
    const cs = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(_gCoin(), _goldFxMat()); m.scale.setScalar(2.1); k.add(m); m.userData.i = i; return m; });
    f.g.userData.anim = (phase, p, age) => {
      const ch = phase === 'charge', fa = phase === 'fall', q = 1 - (age * 1.1) % 1; halo.scale.set(58, 1, 58); halo.rotation.y = -age * 1.2; halo.material.opacity = ch ? 0.7 * p : 0; rays.material.opacity = ch ? 0.35 + p * 0.3 : 0; rays.material.rotation = age * 0.5; rays.scale.setScalar(50 + p * 40);
      tail.scale.set(19, 52, 19); tail.position.y = 22; tail.o(fa ? 1 : 0); pt.scale.setScalar(12 + q * 34); pt.rotation.y = age * 2; pt.material.opacity = ch ? (1 - q) * 0.9 : 0;
      cs.forEach((m, i) => { const a = age * 2.2 + i * 0.628; m.visible = ch; m.position.set(Math.cos(a) * 22, Math.sin(a * 2 + i) * 3, Math.sin(a) * 22); m.rotation.set(0, -a + Math.PI / 2 + age * 3, 0); });
    };
    return f.g;
  }
  // 大金塊落點：半徑 1 單位＝判定半徑（由呼叫端以 scale 指定 19m）；anim(p, age)
  function createGoldBlockWarnMesh() {
    const f = _efx(), pool = _fxAdd(f, 'pool', _gFlat(), 'gold', { s: 5, bias: -0.02, spd: 1.4 }), seal = f.mesh(_gFlat(), 0xffc040, 0, _texSeal(false)), sq = f.mesh(_gFlat(), 0xff5a18, 0, _texGoldChar('金', '#ffffff')), wall = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 26, s: 1, spd: 1, tip: 0.9, bias: 0.3, a: 0.02, b: 0.6, rim: 0.2 });
    pool.scale.set(2, 1, 2); seal.position.y = 0.006; seal.scale.set(1.9, 1, 1.9); sq.position.y = 0.012; wall.position.y = 0.11; wall.scale.set(1, 0.22, 1);
    f.g.userData.anim = (p, age) => { const k = _sat(age / 0.2); pool.fill(Math.max(0.04, p)); pool.o(k); seal.rotation.y = age * 0.9; seal.material.opacity = k * 0.55; const s = 0.5 + p * 0.87; sq.scale.set(s, 1, s); sq.material.opacity = k * (0.35 + p * 0.45 + (p > 0.74 ? Math.sin(age * 34) * 0.2 : 0)); wall.o(k * (0.4 + p * 0.6)); };
    return f.g;
  }

  // 【金斬】腰際一線金芒 → 橫掃月牙；anim(t, 預警秒數, 總秒數)
  function createGoldWaistSlashMesh() {
    const f = _efx(), line = f.mesh(_gFace(), 0xfff4c0, 0, _texGlow()), line2 = f.sprite(0xffffff, 0, 3), tilt = new THREE.Group(); f.g.add(tilt); tilt.rotation.z = 0.1;
    const arcs = [0, 1, 2].map((i) => _fxAdd(f, 'flame', _gArc(), i === 1 ? 'fire' : 'gold', { p: 14, s: 1.2, spd: 2.2, tip: -0.6, bias: 0.55 - i * 0.12, a: 0.2, b: 0.01, rim: 0 }, tilt)), body = f.mesh(_gArc(), 0xe08a10, 0, null, tilt), edge = f.mesh(_gArc(), 0xffb840, 0, null, tilt), rg = f.mesh(_gFlat(), 0xffd060, 0, _texRing()), pt = f.points(_gCloud('ring', 60), 0xffe08a, 0, 0.9), fl = f.sprite(0xffd870, 0, 10);
    f.g.userData.anim = (t, warn, total) => {
      const w = _sat(t / warn), e = t - warn, q = _easeOut(e / 0.14), k = e < 0 ? 0 : _sat(1 - e / (total - warn)); line.scale.set(30 * w + 0.1, 0.55, 1); line.material.opacity = e < 0 ? 1 : k * 0.8; line2.scale.setScalar(1 + w * 3); line2.material.opacity = e < 0 ? w : 0;
      tilt.rotation.y = (1 - q) * 2.4 - 0.3; arcs.forEach((m, i) => { const r = 14 - i * 1.6; m.scale.set(r, 1, r); m.position.y = -i * 0.12; m.o(k * (0.55 - i * 0.12)); }); body.scale.set(14.2, 1, 14.2); body.position.y = 0.05; body.material.opacity = k * 0.8; edge.scale.set(12.2, 1, 9.2); edge.position.set(0, 0.12, 2.4); edge.material.opacity = k * k;
      _setRingR(rg, 1 + q * 14); rg.material.opacity = k * 0.7; pt.scale.set(2 + q * 14, 3, 2 + q * 14); pt.material.opacity = k; fl.material.opacity = e < 0 ? 0 : _sat(1 - e / 0.12); fl.scale.setScalar(8 + q * 10);
    };
    return f.g;
  }

  // 【金鐵陣】陣紋半徑＝判定半徑；中招後八戟鎖籠困住玩家；anim(t, 預警秒數, 0 預警｜1 困住｜2 落空, 剩餘秒數)
  function createGoldIronArrayCageMesh(radius = 7.5) {
    const f = _efx(), pool = _fxAdd(f, 'pool', _gFlat(), 'gold', { s: 4, bias: 0.12, spd: 2 }), seal = f.mesh(_gFlat(), 0xffc848, 0, _texSeal(true)), wall = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 16, s: 1, spd: 2, tip: 0.8, bias: 0.4, a: 0.03, b: 0.6, rim: 0.2 });
    const ironMat = _efxG('goldiron', () => _sculptMat({ metal: 0.4, rough: 0.35, ns: 2, vary: 0.4, env: 0.55, rim: 0.7, rimC: 0xffb040, emissive: 0x6a3c06, ei: 0.35 }));
    const cage = new THREE.Group(), pikes = Array.from({ length: 8 }, (_, i) => { const p = new THREE.Group(), a = i * Math.PI / 4; p.rotation.y = a; const m = new THREE.Mesh(_efxG('goldpike', () => { const b = _loftBuilder(); b.loft([[0, -1, 2.7, 0.17, 0.17, _GD], [0, 1.5, 2.55, 0.14, 0.14, _GG], [0, 4.4, 1.9, 0.12, 0.12, _GD]], { seg: 7 }); b.loft([[0, 4.3, 1.95, 0.3, 0.12, _GL], [0, 5.0, 1.6, 0.34, 0.1, _GL], [0, 6.3, 0.75, 0.01, 0.01, 0xfff0b8]], { seg: 4, sub: 2 }); for (const s of [-1, 1]) b.loft([[0, 4.3, 1.95, 0.08, 0.08, _GG], [s * 0.5, 4.5, 1.9, 0.09, 0.06, _GL], [s * 0.62, 5.2, 1.6, 0.01, 0.01, _GL]], { seg: 5 }); return b.build(); }), _goldFxMat()); p.add(m); cage.add(p); return m; });
    const chain = new THREE.Mesh(_efxG('goldcagechain', () => { const b = _loftBuilder(), I = 0x6a6258, lp = (y, q, w) => Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [Math.sin(a) * q, y + Math.sin(a * 2) * w, Math.cos(a) * q]; }); b.chain(lp(1.1, 2.75, 0.2), 0.25, 0.075, I); b.chain(lp(2.4, 2.6, -0.25), 0.25, 0.075, _GG); b.chain(lp(3.7, 2.3, 0.2), 0.25, 0.075, I); return b.build(); }), ironMat); cage.add(chain);
    const pull = Array.from({ length: 6 }, (_, i) => { const p = new THREE.Group(); p.rotation.y = i * Math.PI / 3 + 0.4; const m = new THREE.Mesh(_efxG('goldpullchain', () => _loftBuilder().chain([[0, 0, 0], [0, 0.6, 3.4], [0, 0, 7]], 0.26, 0.08, 0x8a6a30).build()), ironMat); p.add(m); f.g.add(p); return m; }); f.g.add(cage);
    const ta = f.sprite(0xffc040, 0, 6), rg = f.mesh(_gFlat(), 0xffe08a, 0, _texRing()); ta.position.y = 2.4; rg.position.y = 0.4; pool.position.y = 0.18; seal.position.y = 0.26;
    f.g.userData.anim = (t, warn, st, left) => {
      const e = t - warn, c = _easeOut(e / 0.16), out = st ? _sat(left / 0.25) : 1, r = st === 1 ? radius - (radius - 3.4) * c : radius; pool.scale.set(r * 2, 1, r * 2); pool.fill(_sat(t / warn)); pool.o(out * (st === 1 ? 0.7 : 1)); seal.scale.set(r * 1.9, 1, r * 1.9); seal.rotation.y = t * (st === 1 ? 0.8 : 6); seal.material.opacity = out * 0.8;
      wall.scale.set(r, 2.6, r); wall.position.y = 1.3; wall.o(out * (st === 1 ? 0.35 : 0.8)); cage.visible = st === 1; pikes.forEach((m, i) => { m.position.set(0, (_easeOut((e - i * 0.012) / 0.14) - 1) * 6.5 - (1 - out) * 6.5, 0); }); chain.scale.setScalar(st === 1 ? 1 + (1 - c) * 1.6 : 1); chain.rotation.y = t * 0.5; chain.visible = e > 0.04 && out > 0.5;
      pull.forEach((m) => { m.visible = st > 0 && e < 0.32; m.scale.set(1, 1, Math.max(0.05, 1 - c * 0.75)); m.position.y = 0.6 + c * 1.6; }); ta.material.opacity = st === 1 ? out * (0.25 + 0.1 * Math.sin(t * 6)) : 0; ta.scale.setScalar(8); const q = _sat(e / 0.4); _setRingR(rg, 7.5 - q * 5); rg.material.opacity = st === 1 ? 1 - q : 0;
    };
    return f.g;
  }

  // 【金神組合拳】巨靈金拳（+z 為出拳方向）；side(±1) 換左右手；anim(p, age)
  function createGoldPhantomFistMesh() {
    const f = _efx(), h = new THREE.Group(); f.g.add(h);
    h.add(new THREE.Mesh(_efxG('goldfist', () => {
      const b = _loftBuilder(); b.loft([[0, 0, -6.8, 1.0, 1.0, _GD], [0, 0, -4.6, 1.35, 1.3, _GG], [0, 0, -2.4, 1.0, 1.0, _GG], [0, 0, -1.4, 0.95, 0.85, _GG]], { seg: 16 });
      b.loft([[0, 0, -5.6, 1.75, 1.75, _GL], [0, 0, -5.2, 1.5, 1.5, _GG], [0, 0, -3.0, 1.18, 1.18, _GG], [0, 0, -2.0, 1.12, 1.12, _GG], [0, 0, -1.7, 1.38, 1.38, _GL]], { seg: 18 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.loft([[Math.cos(a) * 1.4, Math.sin(a) * 1.4, -4.9, 0.25, 0.25, _GL], [Math.cos(a) * 2.1, Math.sin(a) * 2.1, -5.7, 0.18, 0.18, _GL], [Math.cos(a) * 2.5, Math.sin(a) * 2.5, -7.2, 0.01, 0.01, 0xfff0b8]], { seg: 5 }); }
      b.loft([[0, 0.05, -1.5, 1.0, 0.9, _GG], [0, 0.1, -0.4, 1.6, 1.25, _GG], [0, 0.1, 0.7, 1.75, 1.25, _GL], [0, 0.1, 1.2, 1.2, 0.9, _GG]], { seg: 16 });
      for (let i = 0; i < 4; i++) { const x = -1.26 + i * 0.84, r = 0.45 - Math.abs(i - 1.4) * 0.03; b.loft([[x, 0.95, 0.5, r, r, _GG], [x, 0.85, 1.55, r * 1.1, r * 1.05, _GL], [x, -0.25, 1.85, r, r, _GL], [x, -0.95, 1.3, r * 0.95, r * 0.95, _GG], [x, -0.85, 0.3, r * 0.7, r * 0.7, _GD]], { seg: 9 }); b.ring(x, 0.35, 1.72, [1, 0, 0], [0, 0.35, 0.94], r * 1.12, 0.09, 0xffe9a0, { n: 16, seg: 5 }); }
      b.loft([[-1.6, 0.1, -0.3, 0.45, 0.45, _GG], [-1.95, -0.6, 0.7, 0.42, 0.42, _GL], [-1.0, -1.05, 1.75, 0.38, 0.38, _GL], [-0.4, -1.05, 1.95, 0.2, 0.2, _GG]], { seg: 9 }); return b.build();
    }), _goldFxMat()));
    const rot = new THREE.Group(); rot.rotation.x = -Math.PI / 2; f.g.add(rot); const sh = _fxAdd(f, 'flame', _gSpike(), 'gold', { p: 7, s: 2.4, spd: 4, tip: 0.6, bias: 0.4, a: 0.04, b: 0.5 }, rot), sh2 = _fxAdd(f, 'flame', _gSpike(), 'fire', { p: 9, s: 2, spd: 5, tip: 0.8, bias: 0.2, a: 0.04, b: 0.5 }, rot); sh.scale.set(3.4, 17, 3.4); sh.position.y = 6; sh2.scale.set(4.2, 13, 4.2); sh2.position.y = 4.5;
    const rg = [0, 1].map(() => { const m = f.mesh(_gFlat(), 0xffe08a, 0, _texRing()); m.rotation.x = Math.PI / 2; return m; }), gl = f.sprite(0xffc040, 0, 9); gl.position.z = 1;
    f.g.userData.side = (s) => { h.scale.x = s; }; f.g.userData.anim = (p, age) => { const k = _sat(age / 0.05) * _sat((0.38 - age) / 0.12), s = 0.5 + 0.6 * _easeOut(p); h.scale.set(Math.sign(h.scale.x || 1) * s, s, s); h.visible = k > 0.05; sh.o(k); sh2.o(k * 0.8); gl.material.opacity = k * 0.7; rg.forEach((r, i) => { const q = (age * 6 + i * 0.5) % 1; r.position.z = 2 - q * 9; _setRingR(r, 2 + q * 3); r.material.opacity = k * (1 - q); }); };
    return f.g;
  }

  // 【領域・掏金人的夢想】展開：巨錢當空、萬錢飛旋、金穹吞沒天地；anim(t)，全長 2.55 秒
  function createGoldDreamDomeMesh() {
    const f = _efx(), dome = _fxAdd(f, 'flame', _gBall(), 'gold', { p: 16, s: 5, spd: 0.8, tip: 0, bias: 0.22, rim: 0.35, a: 0.01, b: 0.01 }), pool = _fxAdd(f, 'pool', _gFlat(), 'gold', { s: 9, bias: 0.15, spd: 2 }), big = new THREE.Mesh(_gCoin(), _goldFxMat()), rays = f.sprite(0xffc040, 0, 60, _texRays()), seal = f.mesh(_gFlat(), 0xffd060, 0, _texSeal(false)), col = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 10, s: 3, spd: 3, tip: 0.3, bias: 0.4, a: 0.02, b: 0.5 }), hot = f.sprite(0xfff4c8, 0, 20), rg = [0, 1, 2].map(() => f.mesh(_gFlat(), 0xffe08a, 0, _texRing()));
    f.g.add(big); const N = 70, cs = Array.from({ length: N }, () => { const m = new THREE.Mesh(_gCoin(), _goldFxMat()); f.g.add(m); return m; }), chars = ['財', '寶', '夢', '貪'].map((c) => _charPlane(f.g, c, '#ffd860', 5, 5, 0, true));
    f.g.userData.anim = (t) => {
      const e = _easeOut(t / 1.2), k = _sat(t / 0.15) * _sat((2.5 - t) / 0.7), boom = _sat((t - 1.2) / 0.9), R = 4 + e * 22 + boom * 130; dome.scale.setScalar(R); dome.position.y = 4; dome.o(k * (0.55 + boom * 0.5)); pool.scale.set(R * 1.9, 1, R * 1.9); pool.position.y = 0.3; pool.o(k);
      seal.scale.set(e * 46 + 1, 1, e * 46 + 1); seal.position.y = 0.5; seal.rotation.y = t * 2; seal.material.opacity = k; col.scale.set(3 + e * 2, 60, 3 + e * 2); col.position.y = 30; col.o(k * 0.7);
      big.position.y = 19 + e * 3; big.rotation.y = t * (3 + boom * 12); big.scale.setScalar(0.1 + e * 5.6 + boom * 3); big.visible = k > 0.03; rays.position.y = big.position.y; rays.scale.setScalar(30 + e * 50); rays.material.rotation = t; rays.material.opacity = k * 0.7; hot.position.y = 5; hot.scale.setScalar(12 + boom * 200); hot.material.opacity = t > 1.1 ? Math.sin(_sat((t - 1.1) / 0.7) * Math.PI) : 0;
      cs.forEach((m, i) => { const v = (i % 14) / 14, a = i * 2.4 + t * (3.4 - v), q = (7 + (i % 5) * 2.6) * (0.3 + e * 0.9) + boom * 70; m.position.set(Math.cos(a) * q, 1 + v * 24 * e + Math.sin(t * 3 + i) * 0.8, Math.sin(a) * q); m.rotation.set(t * 5 + i, t * 4 + i * 2, 0); m.scale.setScalar(0.7 + (i % 4) * 0.22); m.visible = k > 0.05; });
      chars.forEach((m, i) => { const a = t * 1.6 + i * Math.PI / 2, q = 12 + boom * 40; m.position.set(Math.sin(a) * q, 8, Math.cos(a) * q); m.rotation.y = a; m.material.opacity = k * e; });
      rg.forEach((r, i) => { const q = (t * 1.1 + i / 3) % 1; r.position.y = 1 + i; _setRingR(r, 4 + q * 40); r.material.opacity = k * (1 - q); });
    };
    return f.g;
  }

  Object.assign(EMPRESS_FX, {
    // 施法起手：腳下金陣＋金焰
    goldCast() {
      const f = _efx(), pool = _fxAdd(f, 'pool', _gFlat(), 'gold', { s: 4, bias: 0.05, spd: 2 }), fl = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 9, s: 1.8, spd: 2.2, tip: 0.8, bias: 0.25, a: 0.15, b: 0.6 }), rays = f.sprite(0xffc040, 0, 26, _texRays()), rg = f.mesh(_gFlat(), 0xffe08a, 0, _texRing()), pt = f.points(_gCloud('column', 50), 0xffd870, 0, 0.9); pool.position.y = 0.25; rg.position.y = 0.4; rays.position.set(0, 7, -2);
      f.g.userData.anim = (p, age) => { const k = _sat(age / 0.12) * _sat((1 - p) * 3), e = _easeOut(p); pool.scale.set(15, 1, 15); pool.o(k); fl.scale.set(4 + e * 2, 12, 4 + e * 2); fl.position.y = 6; fl.o(k * 0.75); rays.material.opacity = k * 0.6; rays.material.rotation = age; _setRingR(rg, 2 + e * 10); rg.material.opacity = k * (1 - p); pt.scale.set(6, 14, 6); pt.position.y = e * 5; pt.material.opacity = k; };
      return f.g;
    },
    // 萬金刺：背後巨大金陣
    goldSeal() {
      const f = _efx(), s1 = f.mesh(_gFace(), 0xffc848, 0, _texSeal(false)), s2 = f.mesh(_gFace(), 0xffe89a, 0, _texSeal(true)), rays = f.mesh(_gFace(), 0xffb030, 0, _texRays()), gl = f.sprite(0xffb030, 0, 30), pt = f.points(_gCloud('ball', 90), 0xffe08a, 0, 1.1); for (const m of [s1, s2, rays, gl, pt]) m.position.set(0, 7.5, -4.6); rays.position.z = -4.8;
      f.g.userData.anim = (p, age) => { const k = _sat(age / 0.25) * _sat((1 - p) * 6), e = _easeOut(age / 0.5); s1.scale.set(33 * e + 0.1, 33 * e + 0.1, 1); s1.rotation.z = age * 0.9; s1.material.opacity = k * 0.85; s2.scale.set(17 * e + 0.1, 17 * e + 0.1, 1); s2.rotation.z = -age * 1.8; s2.material.opacity = k * 0.8; rays.scale.set(46 * e, 46 * e, 1); rays.rotation.z = -age * 0.4; rays.material.opacity = k * 0.5; gl.material.opacity = k * 0.35; const q = 1 - (age * 1.5) % 1; pt.scale.set(5 + q * 14, 4 + q * 9, 3); pt.material.opacity = k * (1 - q); };
      return f.g;
    },
    // 大金塊落地：地裂、金焰牆推到判定邊緣（opts.R）、銅錢四濺
    goldSlam() {
      const f = _efx(), pool = _fxAdd(f, 'pool', _gFlat(), 'gold', { s: 6, bias: 0.25, spd: 2 }), ck = f.mesh(_gFlat(), 0xffa020, 0, _texCrack()), wv = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 28, s: 1, spd: 1.8, tip: 0.9, bias: 0.55, a: 0.03, b: 0.6, rim: 0.25 }), col = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 12, s: 1.8, spd: 3, tip: 0.8, bias: 0.4, a: 0.1, b: 0.6 }), fl = f.sprite(0xffe8a0, 0, 40), rg = [0, 1].map(() => f.mesh(_gFlat(), 0xffe08a, 0, _texRing())), pt = f.points(_gCloud('ball', 120), 0xffd870, 0, 1.8), deb = _fxDebris(f, 26, _goldFxMat(), 1.3, 26, _gCoin()); pool.position.y = 0.3; ck.position.y = 0.36; fl.position.y = 6;
      f.g.userData.anim = (p, age, el, o) => { const R = o.R || 19, e = _easeOut(age / 0.4), k = _sat((1 - p) * 1.8), r = 12 + e * (R - 12); pool.scale.set(R * 2, 1, R * 2); pool.o(k); ck.scale.set(R * 2.3, 1, R * 2.3); ck.material.opacity = k; wv.scale.set(r, 13 * (1 - p) + 0.1, r); wv.position.y = 6.5 * (1 - p); wv.o(k); col.scale.set(17, 34 * e + 0.1, 17); col.position.y = 17 * e; col.o(_sat(1 - p * 1.7)); fl.material.opacity = _sat(1 - p * 6); fl.scale.setScalar(40 + p * 120); rg.forEach((m, i) => { m.position.y = 0.5 + i; _setRingR(m, 8 + e * (R - 8) * (1 - i * 0.25)); m.material.opacity = k; }); pt.scale.setScalar(8 + _easeOut(p) * 24); pt.position.y = 5; pt.material.opacity = k; deb(age); };
      return f.g;
    },
    // 拳勁落點：圈即判定半徑 6.2m
    goldPunch() {
      const f = _efx(), ck = f.mesh(_gFlat(), 0xffa020, 0, _texCrack()), rg = f.mesh(_gFlat(), 0xffe08a, 0, _texRing()), wv = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 14, s: 1, spd: 2.4, tip: 0.9, bias: 0.45, a: 0.03, b: 0.6, rim: 0.2 }), fl = f.sprite(0xfff0b8, 0, 8), rays = f.sprite(0xffc040, 0, 12, _texRays()), deb = _fxDebris(f, 6, _goldFxMat(), 0.42, 12, _gCoin()); ck.position.y = 0.2; rg.position.y = 0.3; fl.position.y = rays.position.y = 1.8;
      f.g.userData.anim = (p, age) => { const e = _easeOut(p, 4), k = 1 - p, r = 1 + e * 5.2; ck.scale.set(13, 1, 13); ck.material.opacity = k; _setRingR(rg, r); rg.material.opacity = k; wv.scale.set(r, 3 * k + 0.1, r); wv.position.y = 1.5 * k; wv.o(k); fl.material.opacity = _sat(1 - p * 3); fl.scale.setScalar(5 + e * 7); rays.material.opacity = k * 0.8; rays.scale.setScalar(6 + e * 12); deb(age); };
      return f.g;
    },
    // 夢境常駐：金錢雨（跟隨玩家）
    goldRain() {
      const f = _efx(), L = [0, 1, 2].map((i) => { const m = new THREE.Points(_gCloud('column', 60 + i), new THREE.PointsMaterial({ map: _texCoin(), color: 0xffffff, size: 0.8 + i * 0.35, transparent: true, alphaTest: 0.3, fog: false })); f.g.add(m); return m; }), pt = f.points(_gCloud('column', 80), 0xffd060, 0, 0.7);
      f.g.userData.anim = (p, age) => { const k = _sat(age / 0.6) * _sat((1 - p) * 20); L.forEach((m, i) => { const q = (age * (0.22 + i * 0.07) + i / 3) % 1; m.scale.set(34, 26, 34); m.position.y = 22 - q * 44; m.rotation.y = i * 2 + age * 0.15; m.material.opacity = k * _sat(q * 6) * _sat((1 - q) * 6); }); pt.scale.set(26, 16, 26); pt.position.y = (age * 2) % 5 - 2; pt.material.opacity = k * 0.6; };
      return f.g;
    }
  });

  // ── 冷無霜特效：切面冰晶、寒霧與劍光（雪地偏白，主體用實色冰藍，不靠疊加發光） ──
  const _iceMat = () => _efxG('icemat', () => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x1a78cc, emissiveIntensity: 0.42, roughness: 0.12, metalness: 0.15, flatShading: true, side: THREE.DoubleSide }));
  // 一叢六角冰晶併成一個幾何：list = [x, z, 高, 半徑, 傾斜x, 傾斜z, 底部y]
  const _gIce = (key, mk) => _efxG('ice_' + key, () => {
    const P = [], C = [], c0 = [0.09, 0.36, 0.78], c1 = [0.42, 0.78, 1], c2 = [0.95, 1, 1];
    for (const [x, z, h, r, lx = 0, lz = 0, y = 0] of mk()) {
      const at = (k, rr, a) => [x + lx * h * k + Math.cos(a) * rr, y + h * k, z + lz * h * k + Math.sin(a) * rr], tip = [x + lx * h, y + h, z + lz * h];
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + h, b = a + Math.PI / 3, A = at(0, r, a), B = at(0, r, b), D = at(0.66, r * 0.8, a), E = at(0.66, r * 0.8, b);
        P.push(...A, ...D, ...B, ...B, ...D, ...E, ...D, ...tip, ...E); C.push(...c0, ...c1, ...c0, ...c0, ...c1, ...c1, ...c1, ...c2, ...c1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); g.computeVertexNormals(); return g;
  });
  const _ice = (f, key, mk, parent) => { const m = new THREE.Mesh(_gIce(key, mk), _iceMat()); (parent || f.g).add(m); return m; };
  const _hsh = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  // 放射冰叢：n 根、分佈半徑 r0~r1、高 h、向外傾 lean
  const _iceRing = (n, r0, r1, h, w, lean, seed = 0) => () => Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + seed, k = _hsh(i + seed), r = r0 + (r1 - r0) * Math.sqrt((i + 0.5) / n); return [Math.cos(a) * r, Math.sin(a) * r, h * (0.55 + k * 0.75), w * (0.7 + _hsh(i * 3 + seed) * 0.7), Math.cos(a) * lean, Math.sin(a) * lean]; });
  // 月牙：弧面平躺於 xz，凸面朝 +z
  const _gArc = () => _efxG('frostarc', () => {
    const N = 40, P = [], U = [], I = [];
    for (let i = 0; i <= N; i++) { const t = i / N, a = (t - 0.5) * 2.7, k = Math.sin(t * Math.PI), ro = 1, ri = 1 - 0.42 * k; for (const [r, v] of [[ri, 0], [ro, 1]]) { P.push(Math.sin(a) * r, 0, Math.cos(a) * r - 0.55); U.push(t, v); } if (i < N) { const j = i * 2; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  });

  // 【冰劍氣】雙層月牙劍光，後拖三道殘影；+z 為飛行方向；anim(age)
  function createFrostSlashMesh() {
    const f = _efx(), tilt = new THREE.Group(); f.g.add(tilt); tilt.rotation.z = 0.42;
    const gh = [0, 1, 2].map((i) => { const m = _fxAdd(f, 'flame', _gArc(), 'ice', { p: 9, s: 1.2, spd: 1.6, tip: -0.6, bias: 0.3 - i * 0.12, a: 0.25, b: 0.01, rim: 0 }, tilt); m.scale.set(3.4 - i * 0.35, 1, 3.4 - i * 0.2); m.position.z = -i * 1.5; return m; });
    const body = f.mesh(_gArc(), 0x2f9dff, 0.85, null, tilt), edge = f.mesh(_gArc(), 0xffffff, 1, null, tilt), pt = f.points(_gCloud('ball', 26), 0x7fd8ff, 0.9, 0.7);
    body.scale.set(3.5, 1, 3.6); body.position.y = 0.06; edge.scale.set(3.1, 1, 2.5); edge.position.set(0, 0.12, 0.35); pt.scale.set(2.6, 1.2, 3.5); pt.position.z = -3.5;
    f.g.userData.anim = (age) => { const s = _easeOut(age / 0.12); tilt.scale.set(s, 1, s); gh.forEach((m, i) => m.o(0.95 - i * 0.28)); pt.rotation.z = age * 8; };
    return f.g;
  }

  // 【大冰塊】50×50m 方形預警（判定即此方框）＋墜落冰山；anim(p, age, 已落地)
  function createFrostBlockMesh() {
    const f = _efx(), H = 25;
    const fill = _fxAdd(f, 'flame', _gFlat(), 'ice', { p: 9, s: 9, spd: 0.8, tip: 0, bias: -0.02, a: 0.01, b: 0.01, rim: 0 }), seal = f.mesh(_gFlat(), 0x2f9dff, 0, _texSeal(true)), sweep = f.mesh(_gFlat(), 0x1f7fff, 0);
    const edge = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, z]) => { const m = f.mesh(_gFlat(), 0x1f8fff, 1); m.position.set(x * H, 0.5, z * H); m.scale.set(x ? 0.9 : 50.9, 1, x ? 50.9 : 0.9); return m; });
    const cor = _ice(f, 'corner', () => [[H, H], [H, -H], [-H, H], [-H, -H]].flatMap(([x, z]) => [[x, z, 9, 1.3], [x + 1.6, z, 5, 0.8, 0.25, 0], [x, z - 1.6, 4.2, 0.8, 0, -0.25]]));
    const berg = new THREE.Group(); f.g.add(berg);
    const core = new THREE.Mesh(_efxG('bergcore', () => { const g = new THREE.BoxGeometry(47, 22, 47, 5, 3, 5), p = g.attributes.position; if (g.index) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = Math.round(x * 7 + y * 13 + z * 29), q = 1 - 0.16 * Math.abs(y) / 11 - _hsh(s) * 0.1; p.setXYZ(i, x * q, y + (_hsh(s + 5) - 0.5) * 5, z * q); } g.computeVertexNormals(); return g; }), new THREE.MeshStandardMaterial({ color: 0x8fd6ff, emissive: 0x1a78cc, emissiveIntensity: 0.4, roughness: 0.14, metalness: 0.15, flatShading: true })); berg.add(core);
    const dn = _ice(f, 'bergdown', _iceRing(20, 2, 21, 13, 3.4, 0.12, 3), berg), up = _ice(f, 'bergup', _iceRing(18, 0, 20, 12, 3.6, 0.28, 9), berg); dn.rotation.x = Math.PI; dn.position.y = -8; up.position.y = 8;
    const tail = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 12, s: 2, spd: 2.6, tip: 0.75, bias: 0.3, a: 0.05, b: 0.6 }, berg); tail.scale.set(27, 80, 27); tail.position.y = 36;
    fill.scale.set(50, 1, 50); fill.position.y = 0.3; seal.scale.set(48, 1, 48); seal.position.y = 0.42; sweep.position.y = 0.36;
    f.g.userData.anim = (p, age, done) => {
      const k = done ? 0 : _sat(age / 0.15); fill.o(k * 0.75); seal.rotation.y = age * 1.4; seal.material.opacity = k * 0.8; sweep.scale.set(50 * p + 0.1, 1, 50 * p + 0.1); sweep.material.opacity = k * 0.3;
      edge.forEach((m) => { m.material.opacity = k * (0.7 + 0.3 * Math.sin(age * 22)); }); cor.scale.y = _easeOut(age / 0.25) + 0.01; cor.visible = berg.visible = !done;
      berg.position.y = 13 + (1 - p * p) * 100; berg.rotation.y = (1 - p) * 0.5;
    };
    return f.g;
  }

  // 【十劍天降】天門、落劍、霜圈（半徑 5.2m）與落地冰花合為一體；anim(age, fall, life 總長)
  const _gFrostSword = () => _efxG('frostsword', () => {
    const W = 0xeaffff, L = 0x9fe2ff, B = 0x2f8fe0, D = 0x1c4f9c;
    return _loftBuilder().loft([[0, 0, 0, 0.05, 0.05, W], [0, 2.4, 0, 1.15, 0.34, W], [0, 5, 0, 1.0, 0.36, L], [0, 12, 0, 1.3, 0.46, L], [0, 13.2, 0, 0.9, 0.6, B]], { seg: 4, sub: 2 })
      .loft([[-3.6, 14.6, 0, 0.05, 0.05, W], [-1.9, 13.5, 0, 0.42, 0.5, B], [0, 13.2, 0, 0.7, 0.85, D], [1.9, 13.5, 0, 0.42, 0.5, B], [3.6, 14.6, 0, 0.05, 0.05, W]], { seg: 6, sub: 2 })
      .loft([[0, 13.3, 0, 0.36, 0.36, D], [0, 16.4, 0, 0.3, 0.3, D], [0, 17, 0, 0.72, 0.72, L], [0, 18.2, 0, 0.04, 0.04, W]], { seg: 6, sub: 2 }).build();
  });
  function createFrostSwordMesh() {
    const f = _efx(), R = 5.2;
    const pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 2.2, bias: 0 }), ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), gate = f.mesh(_gFlat(), 0x2f9dff, 0, _texSeal(true)), gl = f.sprite(0x4ab8ff, 0, 20);
    const sw = new THREE.Group(); f.g.add(sw); sw.add(new THREE.Mesh(_gFrostSword(), _iceMat()));
    const tr = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 6, s: 2.4, spd: 3, tip: 0.8, bias: 0.4, a: 0.02, b: 0.6 }, sw), fl = _ice(f, 'swordburst', _iceRing(14, 1.6, 4.6, 4.4, 0.62, 0.42, 5)), wv = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 14, s: 1, spd: 1.8, tip: 0.8, bias: 0.4, a: 0.05, b: 0.6, rim: 0.3 }), rg = f.mesh(_gFlat(), 0x3aa8ff, 0, _texRing());
    pool.scale.set(R * 2.1, 1, R * 2.1); pool.position.y = 0.25; ring.position.y = 0.35; rg.position.y = 0.4; gate.position.y = gl.position.y = 66; tr.scale.set(1.9, 34, 1.9); tr.position.y = 18;
    f.g.userData.anim = (age, fall, life) => {
      const p = _sat(age / fall), t = age - fall, end = _sat((life - age) / 0.25), q = _easeOut(t / 0.3);
      pool.fill(0.15 + p * 0.85); pool.o((0.55 + p * 0.45) * end); _setRingR(ring, R + (1 - p) * 5); ring.material.opacity = t > 0 ? 0 : 1;
      gate.scale.set(17 * _easeOut(age / 0.2) + 0.1, 1, 17 * _easeOut(age / 0.2) + 0.1); gate.rotation.y = -age * 4; gate.material.opacity = gl.material.opacity = _sat(1 - t * 4);
      sw.position.y = t > 0 ? -1.6 : (1 - p * p) * 66; sw.rotation.y = age * (t > 0 ? 0 : 6); sw.scale.setScalar(Math.max(0.01, end)); tr.o(t > 0 ? _sat(1 - t * 5) : 1);
      fl.visible = t > 0; fl.scale.set(0.6 + q * 0.4, Math.max(0.01, q * end), 0.6 + q * 0.4); wv.scale.set(1 + q * 7, 3.4, 1 + q * 7); wv.position.y = 1.7; wv.o(t > 0 ? _sat(1 - t * 2.4) : 0); _setRingR(rg, 1 + q * 8); rg.material.opacity = t > 0 ? _sat(1 - t * 2.6) : 0;
    };
    return f.g;
  }

  // 【冰封世界・天降冰刺】半徑 4m；anim(age, fall, life)
  function createFrostIcicleMesh() {
    const f = _efx(), R = 4;
    const pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 2, bias: 0 }), ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), g = new THREE.Group(); f.g.add(g);
    const ic = _ice(f, 'icicle', () => [[0, 0, 9, 1.1], [0.9, 0.3, 5.5, 0.6, 0.05, 0], [-0.8, 0.5, 6, 0.6, -0.05, 0.02], [0, -0.9, 5, 0.55, 0, -0.06]], g), tr = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 6, s: 2, spd: 3, tip: 0.8, bias: 0.3, a: 0.02, b: 0.6 }, g), fl = _ice(f, 'icicleburst', _iceRing(9, 0.8, 3.2, 3.2, 0.5, 0.5, 2));
    ic.rotation.x = Math.PI; ic.position.y = 9; tr.scale.set(1.3, 22, 1.3); tr.position.y = 14; pool.scale.set(R * 2.1, 1, R * 2.1); pool.position.y = 0.2; ring.position.y = 0.28;
    f.g.userData.anim = (age, fall, life) => { const p = _sat(age / fall), t = age - fall, end = _sat((life - age) / 0.2), q = _easeOut(t / 0.15); pool.fill(0.15 + p * 0.85); pool.o((0.5 + p * 0.5) * end); _setRingR(ring, R + (1 - p) * 4); ring.material.opacity = t > 0 ? 0 : 1; g.visible = t <= 0; g.position.y = (1 - p * p) * 52; fl.visible = t > 0; fl.scale.set(1, Math.max(0.01, q * end), 1); };
    return f.g;
  }

  // 【太一冰龍】龍身外裹寒流與冰晶尾跡；anim(age)
  function createFrostDragonMesh() {
    const f = _efx(), d = createIceDragonMesh(1.45), g = new THREE.Group(); f.g.add(d, g); g.rotation.x = -Math.PI / 2;
    const a = _fxAdd(f, 'flame', _gSpike(), 'ice', { p: 8, s: 3, spd: 4, tip: 0.5, bias: 0.3, a: 0.05, b: 0.4, rim: 0.8 }, g), hx = [0, 1].map((i) => f.mesh(_gHelix(4, 0.35, true), i ? 0x8fe0ff : 0x2f9dff, 0.85, _texLine())), pt = f.points(_gCloud('column', 60), 0x6fd0ff, 0.95, 1.1, g), rg = [0, 1].map(() => { const m = f.mesh(_gFlat(), 0x3aa8ff, 0, _texRing()); m.rotation.x = Math.PI / 2; return m; });
    a.scale.set(6.5, 44, 6.5); a.position.y = 17; pt.scale.set(5, 34, 5); hx.forEach((h) => { h.scale.set(6, 6, -36); h.position.z = 5; });
    f.g.userData.anim = (age) => { const k = _easeOut(age / 0.3); d.scale.setScalar(k); a.o(k); hx.forEach((h, i) => { h.rotation.z = age * 6 + i * Math.PI; }); pt.rotation.y = age * 3; rg.forEach((r, i) => { const q = (age * 2 + i / 2) % 1; r.position.z = 5 - q * 34; _setRingR(r, 5 + q * 6); r.material.opacity = (1 - q) * k; }); };
    f.g.userData.jaw = d.userData.jaw; f.g.userData.segments = d.userData.segments;
    return f.g;
  }

  // 【冰氣】48m 寬的冰風牆：三層翻湧寒霧，浪頭帶著一排破土冰晶；+z 為前進方向；anim(age, life 總長)
  function createFrostWallMesh() {
    const f = _efx();
    const L = [[0, 15, 0.35], [-3, 11, 0.45], [-6.5, 7, 0.35], [2.2, 6, 0.3]].map(([z, h, b]) => { const m = _fxAdd(f, 'flame', _gFace(), 'ice', { p: 14, s: 1.2, spd: 1.7 + h * 0.04, tip: 0.65, bias: b, a: 0.03, b: 0.4, rim: 0 }); m.scale.set(48, h, 1); m.position.set(0, h / 2 - 0.3, z); m.rotation.x = 0.12; return m; });
    const row = [0, 1].map((k) => _ice(f, 'wallrow' + k, () => Array.from({ length: 15 }, (_, i) => [-23 + i * 3.28, _hsh(i + k * 40) * 2.6 - 1 - k * 2.6, 3 + _hsh(i * 2 + k * 9) * 4.5, 0.8 + _hsh(i + 7) * 0.5, (_hsh(i * 5) - 0.5) * 0.4, 0.45]))), pt = f.points(_gCloud('ball', 90), 0x6fd0ff, 0.95, 1.2), bar = f.mesh(_gFlat(), 0x1f8fff, 0.9), wake = _fxAdd(f, 'flame', _gFlat(), 'ice', { p: 12, s: 3, spd: -2.5, tip: 0, bias: 0.1, a: 0.3, b: 0.05, rim: 0 });
    pt.scale.set(24, 9, 5); pt.position.y = 6; bar.scale.set(48, 1, 0.8); bar.position.set(0, 0.35, 3.6); wake.scale.set(48, 1, 18); wake.position.set(0, 0.25, -8);
    f.g.userData.anim = (age, total) => { const k = _easeOut(age / 0.3) * _sat((total - age) / 0.4); L.forEach((m) => { m.o(k); }); wake.o(k * 0.8); bar.material.opacity = k * 0.9; pt.material.opacity = k; pt.position.x = Math.sin(age * 7) * 2; row.forEach((r, i) => { r.scale.y = Math.max(0.01, k * (0.85 + 0.3 * Math.sin(age * 15 + i * 2.4))); }); };
    return f.g;
  }

  // 【冰刺圍殺】半徑 11.5m 冰牢逐漸合攏，時限到中央巨晶穿出；anim(age, escape, life)
  function createFrostPrisonMesh() {
    const f = _efx(), R = 11.5;
    const pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 3.2, bias: -0.05 }), ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), wall = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 18, s: 1.2, spd: 1.2, tip: 0.8, bias: 0.25, a: 0.05, b: 0.6, rim: 0.3 });
    const cage = [0, 1].map((k) => _ice(f, 'cage' + k, () => Array.from({ length: 14 }, (_, i) => { const a = (i + k * 0.5) / 14 * Math.PI * 2, h = k ? 3 : 6, r = R + (k ? 0.9 : 0); return [Math.cos(a) * r, Math.sin(a) * r, h * (0.8 + _hsh(i + k * 9) * 0.5), k ? 0.7 : 1.05, -Math.cos(a) * (k ? -0.25 : 0.3), -Math.sin(a) * (k ? -0.25 : 0.3)]; })));
    const big = _ice(f, 'impale', () => [[0, 0, 23, 2.1], [2.8, 0.8, 15, 1.4, 0.2, 0.05], [-2.4, 1.6, 17, 1.8, -0.18, 0.1], [0.4, -2.8, 14, 1.6, 0.03, -0.22], [-1.6, -1.9, 10, 1.3, -0.3, -0.28], [2.2, -2.1, 10, 1.3, 0.35, -0.25], [1.4, 3, 11, 1.3, 0.15, 0.36], ..._iceRing(14, 4.5, 9.8, 6.5, 0.95, 0.35, 4)()]), rg = f.mesh(_gFlat(), 0x3aa8ff, 0, _texRing()), mist = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 10, s: 1.6, spd: 2.4, tip: 0.8, bias: 0.35, a: 0.05, b: 0.6 });
    pool.scale.set(R * 2.1, 1, R * 2.1); pool.position.y = 0.25; ring.position.y = 0.35; _setRingR(ring, R); rg.position.y = 0.45; wall.scale.set(R, 5, R); wall.position.y = 2.5;
    f.g.userData.anim = (age, esc, life) => {
      const w = _sat(age / esc), t = age - esc, end = _sat((life - age) / 0.3), q = _easeOut(t / 0.12), g = _easeOut(age / 0.22);
      pool.fill(0.05 + w * 0.95); pool.o((0.5 + w * 0.5) * end); ring.material.opacity = end * (0.65 + 0.35 * Math.sin(age * (14 + w * 22))); wall.o(end * 0.8);
      cage.forEach((c, i) => { c.scale.set(1, Math.max(0.01, g * end), 1); c.rotation.y = Math.sin(age * 40 + i) * 0.006 * w; });
      big.visible = t > 0; big.scale.set(0.7 + q * 0.3, Math.max(0.01, q * end), 0.7 + q * 0.3); _setRingR(rg, 2 + _easeOut(t / 0.5) * 16); rg.material.opacity = t > 0 ? _sat(1 - t * 2) : 0; mist.scale.set(9, 20, 9); mist.position.y = 10; mist.o(t > 0 ? _sat(1 - t * 1.6) : 0);
    };
    return f.g;
  }

  // 【冰河時代】冰面與冰晶隨半徑一路竄起（最大 56m）；anim(R 目前半徑, age, fade)
  function createFrostGlacierMesh() {
    const f = _efx(), M = 56;
    const pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 8, bias: 0.05, spd: 0.4 }), seal = f.mesh(_gFlat(), 0x2f9dff, 0, _texSeal(true)), ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), wall = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 40, s: 1.1, spd: 1.6, tip: 0.7, bias: 0.45, a: 0.03, b: 0.6, rim: 0.2 });
    const bands = [8, 16, 24, 32, 40, 48, 54].map((r, b) => ({ r, m: _ice(f, 'glacier' + b, () => Array.from({ length: 7 + b * 2 }, (_, i) => { const a = (i + _hsh(i + b * 31) * 0.7) / (7 + b * 2) * Math.PI * 2, q = r + (_hsh(i * 7 + b) - 0.5) * 5, k = _hsh(i * 3 + b * 11); return [Math.cos(a) * q, Math.sin(a) * q, 1.6 + k * k * (3 + b * 0.9), 0.6 + k * 0.7, Math.cos(a) * 0.35, Math.sin(a) * 0.35]; })) }));
    pool.position.y = 0.15; seal.position.y = 0.25; ring.position.y = 0.4;
    f.g.userData.anim = (R, age, fade = 1) => {
      const w = _sat((M - R) / 6); pool.scale.set(R * 2.1, 1, R * 2.1); pool.o(fade * 0.9); seal.scale.set(R * 1.3, 1, R * 1.3); seal.rotation.y = age * 0.25; seal.material.opacity = fade * 0.55; _setRingR(ring, R); ring.material.opacity = 0.35 * fade + w * 0.65;
      wall.scale.set(R, 9, R); wall.position.y = 4.5; wall.o(w); bands.forEach(({ r, m }) => { const k = _easeOut((R - r) / 7) * fade; m.visible = k > 0.01; m.scale.y = Math.max(0.01, k * (1 + 0.5 * Math.sin(Math.PI * _sat((R - r) / 14)))); });
    };
    return f.g;
  }

  // 【冰凍光】沿 +z（scale.z＝長度），可見半徑＝判定半徑 3.6m；anim(age)
  function createFrostRayMesh() {
    const f = _efx();
    const o1 = _fxAdd(f, 'flame', _gPipe(), 'ice', { p: 6, s: 7, spd: 8, tip: 0, bias: 0.3, a: 0.01, b: 0.01, rim: 0.7 }), o2 = _fxAdd(f, 'flame', _gPipe(), 'ice', { p: 4, s: 6, spd: 13, tip: 0, bias: 0.85, a: 0.01, b: 0.01, rim: 1.6 });
    const hx = [0, 1, 2].map((i) => f.mesh(_gHelix(7, 0.35, false), i === 1 ? 0x9ff0ff : 0x1f8fff, 0.95, _texLine())), seal = [0, 1].map((i) => { const m = f.mesh(_gFace(), i ? 0x7fdcff : 0x2f9dff, 1, _texSeal(true)); m.position.z = i ? 0.02 : 0; return m; }), gl = f.sprite(0x4ab8ff, 0.9, 13), rg = [0, 1, 2].map(() => { const m = f.mesh(_gFlat(), 0x3aa8ff, 0.8, _texRing()); m.rotation.x = Math.PI / 2; return m; });
    f.g.userData.anim = (age) => { const s = _easeOut(age / 0.2) * (1 + Math.sin(age * 31) * 0.05); o1.scale.set(3.6 * s, 3.6 * s, 1); o2.scale.set(1.9 * s, 1.9 * s, 1); hx.forEach((h, i) => { h.scale.set(3.9 * s, 3.9 * s, 1); h.rotation.z = -age * 8 + i * 2.1; }); seal.forEach((m, i) => { m.scale.set((13 - i * 5) * s, (13 - i * 5) * s, 1); m.rotation.z = age * (i ? -4 : 3); }); rg.forEach((r, i) => { const q = (age * 1.8 + i / 3) % 1; r.position.z = q; _setRingR(r, 4 + q * 2.5); r.material.opacity = 1 - q; }); gl.scale.setScalar(12 + Math.sin(age * 38) * 2); };
    return f.g;
  }
  function createFrostRayHitMesh() {
    const f = _efx();
    const pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 2.4, bias: 0.1 }), spl = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 8, s: 1.6, spd: 3, tip: 0.8, bias: 0.4, a: 0.2, b: 0.6 }), cr = _ice(f, 'rayhit', _iceRing(16, 1.5, 5.4, 4.6, 0.6, 0.5, 8)), rg = f.mesh(_gFlat(), 0x3aa8ff, 0, _texRing()), pt = f.points(_gCloud('column', 46), 0x6fd0ff, 0.95, 1.1);
    pool.scale.set(12.4, 1, 12.4); pool.position.y = -1.1; cr.position.y = -1.6; spl.position.y = 3; rg.position.y = -0.9; pt.scale.set(6, 10, 6);
    f.g.userData.anim = (age) => { const q = (age * 2.2) % 1; spl.scale.set(5.5, 8.5, 5.5); cr.scale.set(1, _easeOut(age / 0.3) * (0.9 + 0.12 * Math.sin(age * 25)) + 0.01, 1); cr.rotation.y = Math.floor(age * 6) * 1.3; _setRingR(rg, 2 + q * 8); rg.material.opacity = 1 - q; pt.rotation.y = age * 5; pt.position.y = (age * 14) % 4 - 1; };
    return f.g;
  }

  // 【領域・冰封世界】擴張中的寒冰穹頂（單位半徑）；fade(v)、anim(age)
  function createFrostDomeMesh() {
    const f = _efx();
    const a = _fxAdd(f, 'flame', _gBall(), 'ice', { p: 12, s: 5, spd: 0.7, tip: 0, bias: 0.35, a: 0.01, b: 0.01, rim: 0.15 }), b = _fxAdd(f, 'flame', _gBall(), 'ice', { p: 24, s: 9, spd: -1.1, tip: 0, bias: 0.1, a: 0.01, b: 0.01, rim: 0.1 }), hx = [0, 1].map((i) => { const h = f.mesh(_gHelix(3, 0.2, false), i ? 0x9ff0ff : 0x1f8fff, 0.9, _texLine()); h.rotation.x = -Math.PI / 2; return h; }); b.scale.setScalar(1.02);
    f.g.userData.fade = (v) => { a.o(v); b.o(v * 0.8); hx.forEach((h) => { h.material.opacity = v * 0.9; }); };
    f.g.userData.anim = (age) => { a.rotation.y = age * 0.8; b.rotation.y = -age * 1.2; hx.forEach((h, i) => { h.scale.set(1.04, 1.04, 1); h.position.y = -0.1; h.rotation.z = age * (i ? -3 : 3); }); };
    return f.g;
  }

  Object.assign(EMPRESS_FX, {
    // 內圈冰晶刻意壓低：玩家常站在正中央，太高會把鏡頭整個擋住
    // 冰山炸裂：冰晶由內而外破土，寒潮外推（原尺寸對應 50×50m）
    frostBlast() {
      const f = _efx();
      const B = [[6, 8, 3.2, 1, 0.4], [13, 12, 3.6, 1.1, 0.5], [24, 20, 14, 1.8, 0.45]].map(([r, n, h, w, l], b) => ({ d: b * 0.07, m: _ice(f, 'blast' + b, _iceRing(n, r - 4, r + 4, h, w, l, b * 5 + 1)) }));
      const wv = [0, 1].map((i) => _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 30, s: 1, spd: 1.5 + i, tip: 0.8, bias: 0.45, a: 0.03, b: 0.6, rim: 0.25 })), col = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 12, s: 1.8, spd: 2.4, tip: 0.7, bias: 0.4, a: 0.03, b: 0.6 }), rg = f.mesh(_gFlat(), 0x2f9dff, 0, _texRing()), ck = f.mesh(_gFlat(), 0x1f8fff, 0, _texCrack()), fl = f.sprite(0xdff6ff, 0, 60), pt = f.points(_gCloud('ball', 120), 0x6fd0ff, 0, 2), deb = _fxDebris(f, 16, _iceMat(), 2.3, 30, _gIce('shard', () => [[0, 0, 1.6, 0.6], [0, 0, 1, 0.6, 0.2, 0, -0.8]]));
      rg.position.y = 0.7; ck.position.y = 0.6; fl.position.y = 8; pt.position.y = 8;
      f.g.userData.anim = (p, age) => {
        const e = _easeOut(p), k = _sat((1 - p) * 2), end = _sat((0.75 - p) * 5); B.forEach(({ d, m }) => { m.scale.y = Math.max(0.01, _easeOut((age - d) / 0.16) * end); });
        wv.forEach((w, i) => { const r = 8 + e * (32 - i * 9); w.scale.set(r, (15 - i * 4) * (0.35 + k * 0.65), r); w.position.y = w.scale.y / 2; w.o(k); }); col.scale.set(17, 46 * _easeOut(age / 0.3) + 0.1, 17); col.position.y = col.scale.y / 2; col.o(_sat(1 - p * 1.7));
        _setRingR(rg, 6 + e * 38); rg.material.opacity = k; ck.scale.set(76, 1, 76); ck.material.opacity = k; fl.material.opacity = _sat(1 - p * 6); fl.scale.setScalar(50 + p * 80); pt.scale.setScalar(8 + e * 30); pt.material.opacity = k; deb(age);
      };
      return f.g;
    },
    // 寒氣匯聚（冰凍光／冰河時代蓄力）
    frostCharge() {
      const f = _efx();
      const pt = f.points(_gCloud('ball', 90), 0x4ab8ff, 0, 0.9), gl = f.sprite(0x2f9dff, 0, 9), hot = f.sprite(0xffffff, 0, 3), seal = f.sprite(0x2f9dff, 0, 8, _texSeal(true)), rg = [0, 1].map(() => f.sprite(0x3aa8ff, 0, 10, _texRing()));
      f.g.userData.anim = (p, age) => { const k = _sat(p * 6) * _sat((1 - p) * 10), q = (age * 1.9) % 1; pt.scale.setScalar(0.8 + (1 - q) * 11); pt.rotation.set(age, age * 3, 0); pt.material.opacity = k; gl.scale.setScalar(5 + p * 8); gl.material.opacity = k * 0.8; hot.scale.setScalar(1 + p * 4); hot.material.opacity = k * p; seal.scale.setScalar(4 + p * 9); seal.material.rotation = age * 5; seal.material.opacity = k; rg.forEach((r, i) => { const c = 1 - (age * 1.5 + i / 2) % 1; r.scale.setScalar(3 + c * 18); r.material.opacity = k * (1 - c); }); };
      return f.g;
    },
    // 寒霜龍門（直立，+z 朝目標）
    frostGate() {
      const f = _efx();
      const s = [0, 1].map((i) => { const m = f.mesh(_gFace(), i ? 0x7fdcff : 0x1f8fff, 0, _texSeal(true)); m.position.z = i * 0.4; return m; }), vx = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 3, bias: 0.25, spd: 4 }), hold = new THREE.Group(); f.g.add(hold); hold.rotation.x = Math.PI / 2; const cr = _ice(f, 'gate', () => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [Math.cos(a) * 8.4, Math.sin(a) * 8.4, 2.6 + _hsh(i) * 2.4, 0.75, Math.cos(a) * 1.1, Math.sin(a) * 1.1]; }), hold); vx.rotation.x = Math.PI / 2; vx.position.z = -0.3;
      f.g.userData.anim = (p, age) => { const k = _easeOut(age / 0.18) * _sat((1 - p) * 5); s.forEach((m, i) => { m.scale.set((21 - i * 8) * k + 0.1, (21 - i * 8) * k + 0.1, 1); m.rotation.z = age * (i ? -5 : 3); m.material.opacity = k; }); vx.scale.set(17 * k + 0.1, 1, 17 * k + 0.1); vx.o(k); cr.scale.setScalar(Math.max(0.01, k)); };
      return f.g;
    },
    // 劍光一閃：opts.tilt 為傾角
    frostCut() {
      const f = _efx(), g = new THREE.Group(); f.g.add(g);
      const a = f.mesh(_gArc(), 0x2f9dff, 0, null, g), b = f.mesh(_gArc(), 0xffffff, 0, null, g), ln = f.mesh(_gFlat(), 0xe6fbff, 0, _texLine(), g), st = f.sprite(0xdff6ff, 0, 4); b.position.y = 0.05;
      f.g.userData.anim = (p, age, el, o) => { const e = _easeOut(p * 2.2), k = _sat((1 - p) * 1.8); g.rotation.set(0, (e - 0.5) * 2.4, o.tilt || 0); a.scale.set(5 * e + 0.1, 1, 5 * e + 0.1); b.scale.set(4.9 * e + 0.1, 1, 4.2 * e + 0.1); a.material.opacity = k * 0.9; b.material.opacity = k; ln.scale.set(11 * e, 1, 0.5 * k + 0.01); ln.material.opacity = k; st.scale.setScalar(1 + 5 * k); st.material.opacity = _sat(1 - p * 3); };
      return f.g;
    },
    // 瞬移：身形碎成冰晶
    frostBlink() {
      const f = _efx();
      const cr = _ice(f, 'blink', _iceRing(10, 0.4, 2.2, 5, 0.42, 0.25, 6)), au = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 6, s: 1.6, spd: 2.2, tip: 0.8, bias: 0.4, a: 0.1, b: 0.6 }), rg = f.mesh(_gFlat(), 0x2f9dff, 0, _texRing()), pt = f.points(_gCloud('ball', 40), 0x6fd0ff, 0, 0.8); rg.position.y = 0.3; pt.position.y = 2.4;
      f.g.userData.anim = (p, age) => { const k = _sat((1 - p) * 2), e = _easeOut(p); cr.scale.y = Math.max(0.01, _easeOut(age / 0.08) * _sat((1 - p) * 3)); au.scale.set(2.6, 7, 2.6); au.position.y = 3.5; au.o(k); _setRingR(rg, 0.5 + e * 7); rg.material.opacity = k; pt.scale.setScalar(1 + e * 5); pt.material.opacity = k; };
      return f.g;
    }
  });

  // ══ 玩家後期神通特效 ══ 由 main.js 的 bossFxMesh／spawnBossVfx 取用並回收；尺寸對齊實際判定半徑
  const _gFar = (near) => _efxG('far' + near, () => { const g = new THREE.CylinderGeometry(1, near, 1, 28, 8, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5); return g; }); // 沿 +z 噴出、末端較寬
  const _poolR = (m, r) => m.scale.set(r * 2.1, 1, r * 2.1);
  // 羽翼：sp 展幅、n 片羽毛，v 由羽根流向羽尖
  const _gFeatherWing = (side, sp, n) => _efxG(`fwing${side}_${sp}_${n}`, () => {
    const b = _loftBuilder(); for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x0 = t * sp * 0.55, y0 = Math.sin(t * 2.2) * sp * 0.2, a = 2.5 - t * 1.45, L = sp * (0.34 + t * 0.3) * (1 - k * 0.27), w = sp * 0.075;
      b.surf(2, 7, (u, v) => { const q = (u - 0.5) * 2 * w * Math.pow(Math.sin((v * 0.93 + 0.07) * Math.PI), 0.6), d = v * L; return [side * (x0 + Math.sin(a) * d + Math.cos(a) * q), y0 + Math.cos(a) * d - Math.sin(a) * q, -k * sp * 0.02 - v * v * L * 0.22, 0xffffff]; });
    }
    return b.build();
  });
  const _heroRock = (hot, warm) => _sculptMat({ rough: 0.8, ns: 0.16, bump: 0.9, vary: 0.7, crack: 1.5, cs: 0.085, cw: 0.24, hot, warm, rim: 0.7, rimC: warm });
  const _gHeroMeteor = () => _efxG('heroMeteor', () => _loftBuilder().surf(44, 30, (u, v) => {
    const a = u * Math.PI * 2, b = v * Math.PI, x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a);
    const n = Math.sin(x * 3.1 + 1) * Math.sin(y * 3.7 + 2) * Math.sin(z * 3.3 + 0.5), m = Math.abs(Math.sin(x * 7 + z * 4) * Math.sin(y * 6 - x * 3)), r = 23.5 * (1 + n * 0.16 - Math.pow(m, 3) * 0.12);
    return [x * r, y * r, z * r, m > 0.7 ? 0x2a1238 : 0x5c3a70];
  }).build());

  // 【流星降落】落點預警：圈＝判定半徑 38m；anim(k 0..1, age)
  function createHeroMeteorWarnMesh() {
    const f = _efx(), pool = _fxAdd(f, 'pool', _gFlat(), 'violet', { s: 5, bias: -0.12, spd: 2 }), seal = f.mesh(_gFlat(), 0xe070ff, 0, _texSeal(false)), ring = f.mesh(_gFlat(), 0xffc0ff, 0, _texRing());
    pool.position.y = 0.5; _poolR(pool, 38); seal.position.y = 0.6; seal.scale.set(52, 1, 52); ring.position.y = 0.7;
    f.g.userData.anim = (k, age) => { const o = _sat(age / 0.2); pool.o(o * 0.6); pool.fill(0.05 + k * 0.95); seal.rotation.y = age * 1.4; seal.material.opacity = o * 0.7; _setRingR(ring, 38 - k * 30); ring.material.opacity = o * k; };
    return f.g;
  }
  // 【流星降落】50m 紫晶巨隕：熔裂岩體＋包覆烈焰＋長尾；anim(age)
  function createHeroMeteorMesh() {
    const f = _efx(), rock = new THREE.Mesh(_gHeroMeteor(), _heroRock(0xffe0ff, 0xc02cff)); f.g.add(rock);
    const tilt = new THREE.Group(); tilt.rotation.set(0.19, 0, -0.24); f.g.add(tilt); // 尾焰對齊來向
    const T = (geo, pal, o, r, h, y) => { const m = _fxAdd(f, 'flame', geo, pal, o, tilt); m.scale.set(r, h, r); m.position.y = y; return m; };
    T(_gBall(), 'violet', { p: 8, s: 3, spd: 3, tip: -0.5, bias: -0.2, rim: 0.3, a: 0.01, b: 0.01 }, 27.5, 28, 1);
    T(_gSpike(), 'violet', { p: 9, s: 2.4, spd: 3.6, tip: 0.5, bias: 0.4, b: 0.6 }, 29, 150, 68); T(_gSpike(), 'blood', { p: 7, s: 2, spd: 4.6, tip: 0.6, bias: 0.35, b: 0.6 }, 19, 120, 56); T(_gSpike(), 'violet', { p: 5, s: 2, spd: 6, tip: 0.7, bias: 0.8, rim: 1.8, b: 0.6 }, 10, 90, 44);
    const nose = f.sprite(0xff9aff, 0.55, 62), em = f.points(_gCloud('column', 90), 0xf0b0ff, 0.95, 3.4, tilt); nose.position.y = -20; em.scale.set(27, 130, 27);
    f.g.userData.anim = (age) => { rock.rotation.set(age * 1.3, age * 1.7, 0); em.position.y = 8 + (age * 90) % 18; em.rotation.y = age * 4; nose.material.opacity = 0.5 + Math.sin(age * 30) * 0.1; };
    return f.g;
  }
  // 三招共用的巨型爆炸骨架：R＝判定半徑；冲擊環、火牆、蕈狀雲、裂地、碎岩。只在外圈堆亮度，中央保留能看清敵人的空間
  function _heroBlast(o) {
    const f = _efx(), R = o.R, P = o.pal, ck = f.mesh(_gFlat(), o.c1, 0, _texCrack()), gl = f.mesh(_gFlat(), o.c1, 0, _texGlow()), rg = [0, 1, 2].map((i) => f.mesh(_gFlat(), i ? o.c1 : o.c0, 0, _texRing())), rays = f.sprite(o.c0, 0, 1, _texRays());
    const F = (geo, pal, q) => _fxAdd(f, 'flame', geo, pal, q);
    const wall = F(_gCyl(), P, { p: 22, s: 1.1, spd: 2, tip: 0.85, bias: 0.4, a: 0.03, b: 0.6, rim: 0.4 }), col = F(_gVase(), P, { p: 8, s: 2.2, spd: 2.8, tip: 0.4, bias: 0.35, b: 0.3 }), core = F(_gCyl(), o.pal2, { p: 5, s: 2, spd: 4, tip: 0.5, bias: 0.6, rim: 1.8 }), cap = F(_gBall(), P, { p: 9, s: 3, spd: 1.1, tip: 0, bias: 0.3, rim: 0.7, a: 0.01, b: 0.01 }), dome = F(_gBall(), P, { p: 10, s: 4, spd: 1.4, tip: 0.2, bias: 0, rim: 0.2, a: 0.01, b: 0.01 });
    const fl = f.sprite(o.c0, 0, 60), pt = f.points(_gCloud('ball', 110), o.c0, 0, R * 0.075), deb = _fxDebris(f, 18, _heroRock(o.hot, o.warm), R * 0.075, R * 0.95, _efxG('heroShard', () => { const g = new THREE.IcosahedronGeometry(1, 0), n = g.attributes && g.attributes.position && g.attributes.position.count; if (n && THREE.BufferAttribute) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.4), 3)); return g; }));
    ck.position.y = 0.6; gl.position.y = 0.5; rg.forEach((r, i) => { r.position.y = 0.8 + i * R * 0.09; }); fl.position.y = rays.position.y = R * 0.3;
    f.g.userData.anim = (p, age, el, opts) => {
      const e = _easeOut(p, 3), k = 1 - p, q = _easeOut(age / 0.5);
      fl.material.opacity = _sat(1 - p * 6) * 0.85; fl.scale.setScalar(R * (1.2 + e)); rays.material.opacity = _sat(1 - p * 3) * 0.8; rays.scale.setScalar(R * (1.5 + e * 2)); rays.material.rotation = age;
      ck.scale.set(R * 2.2, 1, R * 2.2); ck.material.opacity = _sat(k * 1.6); gl.scale.set(R * 2.8, 1, R * 2.8); gl.material.opacity = k * k * 0.75;
      rg.forEach((r, i) => { const t = _sat((p - i * 0.06) / 0.55); _setRingR(r, R * (0.2 + _easeOut(t) * (1.25 - i * 0.22))); r.material.opacity = t > 0 ? (1 - t) : 0; });
      const w = R * (0.25 + _easeOut(p / 0.6) * 0.78); wall.scale.set(w, R * 0.42 * k + 0.1, w); wall.position.y = R * 0.21 * k; wall.o(_sat(k * 1.5));
      dome.scale.set(w * 0.8, R * 0.55 * q, w * 0.8); dome.o(_sat(1 - p * 2.4) * 0.6);
      const h = R * o.h * q; col.scale.set(R * (0.2 + e * 0.1), h + 0.1, R * (0.2 + e * 0.1)); col.position.y = h / 2; col.material.fx.uBias.value = 0.4 - p * 0.6; col.o(_sat(k * 1.6)); core.scale.set(R * 0.085 * k + 0.05, h * 1.1 + 0.1, R * 0.085 * k + 0.05); core.position.y = h * 0.55; core.o(_sat(1 - p * 1.8));
      const c = R * (0.2 + e * 0.36); cap.scale.set(c, c * 0.5, c); cap.position.y = h * 0.95; cap.material.fx.uBias.value = 0.35 - p * 0.55; cap.o(_sat(p * 7) * _sat(k * 1.6)); cap.rotation.y = age * 0.7;
      pt.scale.set(R * e * 1.15, R * e * 0.9, R * e * 1.15); pt.position.y = R * 0.2; pt.material.opacity = k; deb(age, R * 1.7); if (o.extra) o.extra(f, p, age, opts || {});
    };
    return f.g;
  }

  // 天穹裂口：兩招共用的頂端雲火漩渦（朝下看得到的圓盤）
  const _skyMouth = (f, pal, y, r) => { const m = _fxAdd(f, 'pool', _gFlat(), pal, { s: 2.6, bias: 0.3, spd: 4 }); m.position.y = y; _poolR(m, r); return m; };
  // 【火・天火】白金天罰光柱：四重天陣＋螺旋金帶；anim(age, left)；尺寸以小成（判定 17.5m）為準，大成由 scale.x/z 放大
  function createHeroHeavenlyFireMesh() {
    const f = _efx(), H = 130, F = (geo, pal, o) => _fxAdd(f, 'flame', geo, pal, o);
    const out = F(_gTaper(), 'fire', { p: 10, s: 3.4, spd: -3.6, tip: 0, bias: 0.12, a: 0.02, b: 0.05, rim: 0.8 }), mid = F(_gCyl(), 'gold', { p: 7, s: 3, spd: -5.4, tip: 0, bias: 0.15, a: 0.02, b: 0.05 }), core = F(_gCyl(), 'holy', { p: 4, s: 2, spd: -8, tip: 0, bias: 1, a: 0.02, b: 0.05, rim: 1.6 });
    const seals = [[30, 26, 1.1], [46, 38, -0.8], [66, 54, 0.5], [90, 78, -0.35]].map(([y, d, sp], i) => { const m = f.mesh(_gFlat(), i % 2 ? 0xff9a3a : 0xffe29a, 0, _texSeal(i % 2 === 1)); m.position.y = y; m.scale.set(d, 1, d); m.userData.sp = sp; return m; });
    const mouth = _skyMouth(f, 'gold', 92, 46), pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 5, bias: -0.1, spd: 2.4 }), ck = f.mesh(_gFlat(), 0xffb040, 0, _texCrack()), gl = f.mesh(_gFlat(), 0xffa030, 0, _texGlow()), spl = F(_gVase(), 'gold', { p: 11, s: 1.4, spd: 2.6, tip: 0.85, bias: 0.4, a: 0.2, b: 0.6 });
    const hx = [0, 1].map((i) => { const h = f.mesh(_gHelix(5, 0.3, false), i ? 0xff9a30 : 0xfff0b8, 0, _texLine()); h.rotation.x = -Math.PI / 2; return h; }), rg = [0, 1, 2].map(() => f.mesh(_gFlat(), 0xffe0a0, 0, _texRing())), em = f.points(_gCloud('column', 100), 0xffe0a0, 0, 1.5), fl = f.sprite(0xffc060, 0, 60);
    pool.position.y = 0.45; _poolR(pool, 17.5); ck.position.y = 0.55; ck.scale.set(36, 1, 36); gl.position.y = 0.4; gl.scale.set(56, 1, 56); em.scale.set(15, 60, 15); fl.position.y = 6;
    f.g.userData.anim = (age, left) => {
      const y = _easeOut(age / 0.28), o = _sat(left / 0.6), k = _sat(age / 0.12) * o, h = H * y + 0.1, b = 1 + Math.sin(age * 23) * 0.05;
      [[out, 10.5 * b], [mid, 6.6], [core, 3.1 / b]].forEach(([m, r]) => { r *= 0.25 + 0.75 * o; m.scale.set(r, h, r); m.position.y = H - h / 2; m.o(k); });
      seals.forEach((s, i) => { s.rotation.y = age * s.userData.sp * 2; s.material.opacity = k * _sat(age * 5 - i * 0.2) * 0.9; }); mouth.o(k * 0.9); const g = _sat((age - 0.18) / 0.2) * o;
      pool.o(g * 0.7); ck.material.opacity = g * 0.45; gl.material.opacity = g * 0.22; spl.scale.set(13 * b, 9, 13 * b); spl.position.y = 4.5; spl.o(g * 0.75); hx.forEach((q, i) => { const r = 9 + i * 2.6; q.scale.set(r, r, H * 0.8); q.rotation.z = age * (i ? 5 : -6.5); q.material.opacity = g * 0.75; });
      rg.forEach((r, i) => { const q = (age * 1.1 + i / 3) % 1; r.position.y = 0.7 + i * 0.05; _setRingR(r, 5 + q * 15); r.material.opacity = (1 - q) * g * 0.45; }); em.rotation.y = age * 1.8; em.position.y = (age * 22) % 9; em.material.opacity = g; fl.material.opacity = _sat(1 - Math.abs(age - 0.25) * 6) * 0.4;
    };
    return f.g;
  }
  // 【火・火柱鋪天】赤焰龍捲柱：扭轉的火龍捲、柱腳捲起火浪；anim(age, left)
  function createHeroSkyPillarMesh() {
    const f = _efx(), H = 105, twist = _efxG('fireTwist', () => { const g = new THREE.CylinderGeometry(1.25, 0.8, 1, 24, 26, true), p = g.attributes && g.attributes.position; if (p && p.getX && p.setXYZ) for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, k = 1 + Math.pow(1 - y, 6) * 1.1 + Math.sin(y * 21) * 0.09, w = 0.24 * y * (1.6 - y); p.setXYZ(i, p.getX(i) * k + Math.sin(y * 9) * w, y, p.getZ(i) * k + Math.cos(y * 9) * w); } return g; });
    const L = [['fire', 7.2, { p: 8, s: 5, spd: -2.4, bias: 0.22, rim: 0.9 }], ['blood', 5.4, { p: 7, s: 5, spd: -3.6, bias: 0.15 }], ['gold', 2.9, { p: 5, s: 4, spd: -5, bias: 0.6, rim: 1.6 }]].map(([pal, r, o]) => { const m = _fxAdd(f, 'flame', twist, pal, Object.assign({ tip: 0, a: 0.01, b: 0.05 }, o)); m.userData.r = r; return m; });
    const mouth = _skyMouth(f, 'fire', 84, 30), pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 4, bias: 0.05, spd: 3 }), wave = _fxAdd(f, 'flame', _gVase(), 'fire', { p: 13, s: 1.3, spd: 2.2, tip: 0.9, bias: 0.45, a: 0.12, b: 0.6, rim: 0.6 }), hx = f.mesh(_gHelix(6, 0.35, false), 0xffc050, 0, _texLine()), em = f.points(_gCloud('column', 60), 0xffa040, 0, 1.4);
    pool.position.y = 0.45; _poolR(pool, 17.5); hx.rotation.x = -Math.PI / 2; em.scale.set(12, 46, 12);
    f.g.userData.anim = (age, left) => {
      const y = _easeOut(age / 0.4), o = _sat(left / 0.6), k = _sat(age / 0.12) * o, h = H * y + 0.1; L.forEach((m, i) => { const r = m.userData.r * (0.3 + 0.7 * o); m.scale.set(r, h, r); m.position.y = H - h; m.rotation.y = age * (5 + i * 2.5); m.o(k); });
      const g = _sat((age - 0.3) / 0.2) * o; mouth.o(k * 0.9); mouth.rotation.y = -age * 3; pool.o(g * 0.5); wave.scale.set(14, 8 + Math.sin(age * 8), 14); wave.position.y = 4; wave.rotation.y = age * 4; wave.o(g); hx.scale.set(8.5, 8.5, 70); hx.rotation.z = age * 9; hx.material.opacity = g * 0.7; em.rotation.y = age * 5; em.position.y = (age * 16) % 7; em.material.opacity = g;
    };
    return f.g;
  }

  // 光束零件：beam 沿 +z 長度 1（main.js 以 scale.z 拉長），hit 為落點；噴火大成與光噴射共用
  function _heroBeam(cfg) {
    const f = _efx(), beam = new THREE.Group(), hit = new THREE.Group(), head = new THREE.Group(); f.g.add(beam, hit, head);
    const L = cfg.layers.map(([pal, r, o]) => { const m = _fxAdd(f, 'flame', cfg.near ? _gFar(cfg.near) : _gPipe(), pal, Object.assign({ tip: 0, a: 0.01, b: 0.02 }, o), beam); m.userData.r = r; return m; }), hx = cfg.helix.map(([c, r, n]) => { const h = f.mesh(_gHelix(n, 0.32, false), c, 0.5, _texLine(), beam); h.userData.r = r; return h; });
    const seals = cfg.seals.map(([c, d, z], i) => { const m = f.mesh(_gFace(), c, 0.95, _texSeal(i % 2 === 1), head); m.scale.set(d, d, 1); m.position.z = z; return m; }), hg = f.sprite(cfg.c1, 0.8, cfg.hs * 0.55, null, head);
    const R = cfg.R, pool = _fxAdd(f, 'pool', _gFlat(), cfg.pal, { s: 4, bias: 0.15, spd: 3 }, hit), spl = _fxAdd(f, 'flame', _gVase(), cfg.pal, { p: 10, s: 1.5, spd: 3, tip: 0.8, bias: 0.45, a: 0.08, b: 0.6 }, hit), col = _fxAdd(f, 'flame', _gCyl(), cfg.pal2, { p: 6, s: 2, spd: 4, tip: 0.8, bias: 0.6, rim: 1.4, b: 0.6 }, hit), ck = f.mesh(_gFlat(), cfg.c1, 0.9, _texCrack(), hit), gl = f.sprite(cfg.c1, 0.35, R * 2.4, null, hit), rays = f.sprite(cfg.c0, 0.45, R * 2.6, _texRays(), hit), rg = [0, 1].map(() => f.mesh(_gFlat(), cfg.c0, 0, _texRing(), hit)), pt = f.points(_gCloud('ball', 50), cfg.c0, 0.95, cfg.ps, hit);
    pool.position.y = 0.4; _poolR(pool, R); ck.position.y = 0.5; ck.scale.set(R * 2, 1, R * 2); gl.position.y = rays.position.y = R * 0.25;
    f.g.userData = Object.assign(f.g.userData, { beam, hit, head, anim: (age) => {
      const s = _easeOut(age / 0.22) * (1 + Math.sin(age * 41) * 0.06); L.forEach((m) => m.scale.set(m.userData.r * s, m.userData.r * s, 1)); hx.forEach((h, i) => { const r = h.userData.r * s; h.scale.set(r, r, 1); h.rotation.z = age * (i % 2 ? 13 : -10); });
      seals.forEach((m, i) => { m.rotation.z = age * (i % 2 ? -3.4 : 2.4); }); hg.scale.setScalar(cfg.hs * (0.5 + Math.sin(age * 33) * 0.06)); const b = 1 + Math.sin(age * 27) * 0.08;
      spl.scale.set(R * 0.72 * b, R * 0.95, R * 0.72 * b); spl.position.y = R * 0.47; spl.rotation.y = age * 3; col.scale.set(R * 0.26, R * cfg.colH * b, R * 0.26); col.position.y = R * cfg.colH * 0.5; rays.material.rotation = age * 2.4; gl.scale.setScalar(R * 2.3 * b); hit.visible = age > 0.1;
      rg.forEach((r, i) => { const q = (age * 2.2 + i / 2) % 1; r.position.y = 0.6; _setRingR(r, R * (0.25 + q * 0.95)); r.material.opacity = (1 - q) * 0.9; }); const q = (age * 1.9) % 1; pt.scale.set(R * q * 1.2, R * q, R * q * 1.2); pt.rotation.y = age; pt.material.opacity = 1 - q;
    } });
    return f.g;
  }
  // 【火・噴火】大成：聚能火龍柱（落點判定 9.5m）
  const createHeroFireBeamMesh = () => _heroBeam({ near: 0.42, R: 9.5, pal: 'fire', pal2: 'gold', c0: 0xffe0a0, c1: 0xff7a20, hs: 3.6, ps: 1.1, colH: 2.2, layers: [['fire', 2.7, { p: 7, s: 5, spd: 7, bias: 0.3, rim: 0.9 }], ['blood', 1.9, { p: 6, s: 5, spd: 9, bias: 0.3 }], ['gold', 1.05, { p: 4, s: 4, spd: 13, bias: 0.8, rim: 1.7 }]], helix: [[0xffc860, 2.9, 5]], seals: [[0xffa040, 3.4, 1.1], [0xffe0a0, 2.3, 2.2], [0xff6a20, 4.6, 0.1]] });
  // 【光・光噴射】聖光洪流
  const createHeroLightBeamMesh = () => _heroBeam({ near: 0.55, R: 5.5, pal: 'holy', pal2: 'holy', c0: 0xfffbe0, c1: 0xffdc80, hs: 2.6, ps: 0.7, colH: 3, layers: [['gold', 1.7, { p: 6, s: 7, spd: 12, bias: 0.05, rim: 0.7 }], ['holy', 0.95, { p: 5, s: 5, spd: 16, bias: 0.2 }], ['holy', 0.42, { p: 3, s: 3, spd: 22, bias: 1.1, rim: 1.4 }]], helix: [[0xffdc80, 1.5, 3]], seals: [[0xffe08a, 2.3, 0.9], [0xffc860, 3.2, 0]] });
  // 【火・噴火】雙側火龍法陣；anim(age)
  function createHeroTwinFireMesh() {
    const f = _efx(), S = [-1, 1].map((s) => {
      const g = new THREE.Group(); g.position.set(s * 2.1, 1.9, 0.4); f.g.add(g);
      const seals = [[0xff8a30, 2.5, 0, 0], [0xffd080, 1.6, 0.5, 1]].map(([c, d, z, k]) => { const m = f.mesh(_gFace(), c, 0.95, _texSeal(k === 1), g); m.material.opacity = 0.8; m.scale.set(d, d, 1); m.position.z = z; return m; });
      const L = [['fire', 3, 19.5, { p: 7, s: 3, spd: 3, tip: 0.15, bias: 0.6, rim: 0.5, b: 0.3 }], ['blood', 2.2, 17, { p: 6, s: 3, spd: 3.8, tip: 0.25, bias: 0.55, rim: 0.8, b: 0.4 }], ['gold', 1.3, 13, { p: 5, s: 2.4, spd: 5, tip: 0.6, bias: 0.75, rim: 1.6, b: 0.5 }]].map(([pal, r, l, o]) => { const m = _fxAdd(f, 'flame', _gFar(0.2), pal, Object.assign({ a: 0.02 }, o), g); m.userData.r = r; m.userData.l = l; m.position.z = 0.8; return m; });
      const gl = f.sprite(0xffa040, 0.8, 3, null, g), hx = f.mesh(_gHelix(3, 0.4, false), 0xffb850, 0.3, _texLine(), g), pt = f.points(_gCloud('ball', 40), 0xffc060, 0.9, 0.55, g); gl.position.z = 0.8; hx.position.z = 1; return { s, seals, L, gl, hx, pt };
    });
    f.g.userData.anim = (age) => S.forEach((q) => { const e = _easeOut(age / 0.35), b = 1 + Math.sin(age * 31 + q.s) * 0.06; q.seals.forEach((m, i) => { m.rotation.z = q.s * age * (i % 2 ? -3.2 : 2.2); }); q.L.forEach((m) => m.scale.set(m.userData.r * b * e, m.userData.r * b * e, m.userData.l * e + 0.01)); q.hx.scale.set(1.9 * e, 1.9 * e, 15 * e + 0.01); q.hx.rotation.z = q.s * age * 11; q.gl.scale.setScalar(2.6 * b); q.pt.scale.set(2.3, 1.8, 8); q.pt.position.z = 8 + (age * 14) % 5; });
    return f.g;
  }
  // 【光・光速遁行】光羽＋音爆錐＋翼尖流光。鏡頭就在背後，身後只留兩側細流光；anim(age, left)
  function createHeroLightWingsMesh() {
    const f = _efx(), wings = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.25, 1.75, -0.35); f.g.add(g); [['gold', 6.2, 7], ['holy', 5, 6]].forEach(([pal, sp, n], i) => { const m = _fxAdd(f, 'flame', _gFeatherWing(s, sp, n), pal, { p: 3, s: 1.6, spd: 1.6, tip: 0.25, bias: 0.55 + i * 0.2, a: 0.02, b: 0.35, rim: 0.15 }, g); m.position.z = i * 0.08; }); g.userData.s = s; return g; });
    const cone = _fxAdd(f, 'flame', _gFar(0.04), 'holy', { p: 8, s: 2, spd: 5, tip: 0.6, bias: 0.1, rim: 0.4, a: 0.02, b: 0.6 }), halo = f.mesh(_gFace(), 0xffe9a8, 0, _texSeal(false)), rg = [0, 1, 2].map(() => f.mesh(_gFace(), 0xfff2c0, 0, _texRing())), pt = f.points(_gCloud('ball', 50), 0xfff2c0, 0, 0.35);
    const tr = [-1, 1].map((s) => { const m = _fxAdd(f, 'flame', _gFar(0.05), 'holy', { p: 4, s: 3, spd: 6, tip: 0.5, bias: 0.5, a: 0.02, b: 0.6 }); m.rotation.y = Math.PI; m.position.set(s * 5, 2.5, -1); return m; });
    cone.rotation.y = Math.PI; cone.position.set(0, 1.4, 4.2); halo.position.set(0, 2.1, -0.7);
    f.g.userData.anim = (age, left) => {
      const e = _easeOut(age / 0.4), o = _sat(left / 0.4), fl = Math.sin(age * 5.5) * 0.16; wings.forEach((g) => { const s = g.userData.s; g.scale.setScalar(0.2 + 0.8 * e * o); g.rotation.set(0.1, s * (0.32 + fl), s * (0.12 + fl * 0.7)); g.children.forEach((m) => m.o(e * o)); });
      cone.scale.set(2.6, 2.6, 7); cone.o(o * 0.5); halo.scale.set(3.4 * e, 3.4 * e, 1); halo.rotation.z = age * 1.6; halo.material.opacity = o * 0.6; tr.forEach((m) => { m.scale.set(0.35, 0.35, 16 * e + 0.1); m.o(o * 0.9); });
      rg.forEach((r, i) => { const q = (age * 1.8 + i / 3) % 1, d = 2 + q * 9; r.position.set(0, 1.4, 4 - q * 11); r.scale.set(d, d, 1); r.material.opacity = (1 - q) * o * 0.45; }); const q = (age * 2) % 1; pt.position.set(0, 1.6, -q * 8); pt.scale.set(5, 2.4, 5); pt.material.opacity = (1 - q) * o;
    };
    return f.g;
  }
  // 【風・狂風】金鵬法相推著 30m 寬風浪前進（+z 為前）；anim(age, left)
  function createHeroGaleMesh() {
    const f = _efx(), wave = (s, k) => _efxG(`galeWave${s}_${k}`, () => _loftBuilder().surf(14, 22, (u, v) => { const a = v * 1.25, h = (8.5 - k * 2) * (1 - v * v * 0.5), r = 15.5 - k * 2.4, c = u * u * 3.6 * (1 - v * 0.4); return [s * Math.sin(a) * r, u * h, Math.cos(a) * r - 11 + c - k * 1.2, 0xffffff]; }).build());
    const W = []; for (const s of [-1, 1]) [['wind', { p: 9, s: 1.6, spd: 2.6, bias: 0.1 }], ['gold', { p: 11, s: 1.4, spd: 3.6, bias: -0.08 }], ['wind', { p: 14, s: 1.2, spd: 5, bias: -0.08 }]].forEach(([pal, o], k) => { const m = _fxAdd(f, 'flame', wave(s, k), pal, Object.assign({ tip: 0.25, a: 0.001, b: 0.4, rim: 0.25 }, o)); if (s > 0 && m.material.fx) m.material.fx.uSeed.value = W[k].material.fx.uSeed.value; W.push(m); /* 左右同一組雜訊，中線才不會有接縫 */ });
    const tw = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 12.5, 0, -6); f.g.add(g); const m = _fxAdd(f, 'flame', _gVase(), 'wind', { p: 6, s: 3, spd: 2.4, tip: 0.3, bias: 0.05, rim: 0.7 }, g), h = f.mesh(_gHelix(5, 0.4, true), 0xfff0b0, 0, _texLine(), g); h.rotation.x = -Math.PI / 2; m.scale.set(3.2, 17, 3.2); m.position.y = 8.5; return { g, m, h, s }; });
    const roc = new THREE.Group(); roc.position.set(0, 8.5, -6); f.g.add(roc); const wings = [-1, 1].map((s) => { const g = new THREE.Group(); roc.add(g); g.userData.s = s; const m = _fxAdd(f, 'flame', _gFeatherWing(s, 20, 9), 'wind', { p: 3, s: 2, spd: 1.8, tip: 0.2, bias: 0.4, b: 0.3, rim: 0.1 }, g); g.userData.m = m; return g; });
    const body = _fxAdd(f, 'flame', _efxG('rocGhost', () => { const b = _loftBuilder(); b.loft([[0, 0.2, -7, 0.3, 0.3, 0xffffff], [0, 0, -3, 1.7, 1.5, 0xffffff], [0, 0.4, 1, 2.1, 1.9, 0xffffff], [0, 1.8, 4, 1.1, 1.1, 0xffffff], [0, 2.4, 5.6, 1.25, 1.2, 0xffffff], [0, 1.9, 7.4, 0.55, 0.6, 0xffffff], [0, 0.9, 8.6, 0.1, 0.1, 0xffffff]], { seg: 14 }); return b.build(); }), 'gold', { p: 5, s: 2, spd: 1.5, tip: 0, bias: 0.4, a: 0.01, b: 0.01, rim: 0.3 }, roc), eyes = [-1, 1].map((s) => { const m = f.sprite(0xffffff, 0, 1.6, null, roc); m.position.set(s * 0.9, 2.9, 6.2); return m; });
    const dust = f.points(_gCloud('ring', 90), 0xffe6a8, 0, 1.3), gr = f.mesh(_gFlat(), 0xffd878, 0, _texRing()), st = f.points(_gCloud('ball', 60), 0xffe6a0, 0, 0.6); gr.position.y = 0.5; dust.position.y = 0.5; st.position.set(0, 6, -3);
    f.g.userData.anim = (age, left) => {
      const e = _easeOut(age / 0.3), o = _sat(left / 0.4), k = e * o; W.forEach((m, i) => { m.scale.set(0.5 + 0.5 * e, (0.35 + 0.65 * e) * (1 + Math.sin(age * 13 + i % 3) * 0.07), 1); m.o(k * 0.8); });
      tw.forEach((t) => { t.g.rotation.y = t.s * age * 9; t.g.rotation.z = Math.sin(age * 6 + t.s) * 0.1; t.m.o(k * 0.65); t.h.scale.set(3.6, 3.6, 15); t.h.rotation.z = t.s * age * 10; t.h.material.opacity = k * 0.7; });
      const fl = Math.sin(age * 7) * 0.4; roc.scale.setScalar(0.4 + 0.6 * e); wings.forEach((g) => { g.rotation.set(0, g.userData.s * 0.25, g.userData.s * (0.15 + fl)); g.userData.m.o(k * 0.85); }); body.o(k * 0.9); eyes.forEach((m) => { m.material.opacity = k; });
      _setRingR(gr, 15.5); gr.material.opacity = k * 0.4; dust.scale.set(16, 14, 16); dust.rotation.y = age * 5; dust.material.opacity = k * 0.8; st.scale.set(15, 6, 9); st.rotation.y = age * 6; st.material.opacity = k * 0.9;
    };
    return f.g;
  }
  // 【超大斧氣】落點預警：圈＝判定半徑 28m；anim(k, age)
  function createHeroAxeWarnMesh() {
    const f = _efx(), pool = _fxAdd(f, 'pool', _gFlat(), 'fire', { s: 5, bias: -0.15, spd: 2 }), seal = f.mesh(_gFlat(), 0xffc060, 0, _texSeal(false)), line = f.mesh(_gFlat(), 0xffe0a0, 0, _texGlow()); pool.position.y = 0.5; _poolR(pool, 28); seal.position.y = 0.6; seal.scale.set(40, 1, 40); line.position.y = 0.7;
    f.g.userData.anim = (k, age) => { pool.o(0.75); pool.fill(0.05 + k * 0.95); seal.rotation.y = age * 2; seal.material.opacity = _sat(age * 6) * 0.75; line.scale.set(5, 1, 70 * k + 1); line.material.opacity = k; };
    return f.g;
  }
  // 【超大斧氣】城牆級開天斧：斧刃朝下（刃口 y = 0）、柄朝天，跨幅 56m；anim(o 不透明度, age)
  function createHeroPanguAxeMesh() {
    const f = _efx(), mk = (o) => { const m = _sculptMat(o); m.transparent = true; return m; }, stone = mk({ metal: 0.35, rough: 0.45, ns: 0.28, bump: 0.8, vary: 0.5, crack: 1.7, cs: 0.1, cw: 0.2, hot: 0xffe9a0, warm: 0xff6a10, env: 0.35, rim: 0.8, rimC: 0xffb050 }), gold = mk({ metal: 0.6, rough: 0.3, ns: 0.5, bump: 0.25, vary: 0.3, env: 0.6, rim: 0.6, rimC: 0xffe0a0, emissive: 0x7a4408, ei: 0.5 });
    const blade = _efxG('hAxeBlade', () => { const b = _loftBuilder(); for (const s of [-1, 1]) b.surf(48, 14, (u, v) => { const q = u * 2 - 1, y0 = 10 * q * q, top = 21 + 9 * Math.pow(Math.abs(q), 3), y = y0 + (top - y0) * v, x = q * 28 * (1 - 0.72 * Math.pow(v, 1.5) * (1 - Math.pow(Math.abs(q), 6))), th = 2.4 * Math.pow(v, 0.55) * (1 - Math.pow(Math.abs(q), 4)); return [x, y, s * th, v < 0.09 ? 0xfff0c8 : v < 0.2 ? 0xc87a38 : 0x4c3630]; }); return b.build(); });
    const deco = _efxG('hAxeDeco', () => { const b = _loftBuilder(), G = 0xe0a030, L = 0xffe09a; b.loft([[0, 17, 0, 3.6, 3.4, G], [0, 25, 0, 3, 3, L], [0, 30, 0, 1.7, 1.7, G], [0, 66, 0, 1.5, 1.5, 0x5a3424], [0, 70, 0, 2.7, 2.7, L], [0, 75, 0, 0.1, 0.1, L]], { seg: 14 }); b.loft(Array.from({ length: 41 }, (_, i) => [Math.cos(i * 0.8) * 1.8, 31 + i * 0.85, Math.sin(i * 0.8) * 1.8, 0.38, 0.38, G]), { seg: 6, sub: 1 });
      for (const s of [-1, 1]) { b.ring(0, 14.5, s * 2.3, [1, 0, 0], [0, 1, 0], 5.6, 0.75, L, { n: 36, seg: 8 }); b.orb(0, 14.5, s * 2.2, 2.1, 2.1, 1, 0xffd070, 14); for (let i = 0; i < 3; i++) b.tuft([s * 2.5, 24 - i * 2, 0], [s * (11 - i * 2), 34 - i * 5, 0], 1.3, G, L, -1.2); for (const x of [-1, 1]) b.loft([[x * 7, 16, s * 2.1, 0.5, 0.4, G], [x * 14, 12.5, s * 1.9, 0.6, 0.4, L], [x * 20, 14, s * 1.4, 0.4, 0.3, G]], { seg: 6 }); } return b.build(); });
    const A = new THREE.Mesh(blade, stone), D = new THREE.Mesh(deco, gold); f.g.add(A, D);
    const aura = _fxAdd(f, 'flame', _gCyl(), 'fire', { p: 12, s: 1.6, spd: 2.6, tip: 0.8, bias: 0.3, a: 0.05, b: 0.6, rim: 0.5 }), tail = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 14, s: 1.6, spd: 4, tip: 0.7, bias: 0.2, a: 0.05, b: 0.6, rim: 0.3 }), gl = f.sprite(0xffb040, 0, 26), rays = f.sprite(0xffe0a0, 0, 44, _texRays()); aura.scale.set(27, 34, 4.5); aura.position.y = 22; tail.scale.set(22, 60, 3); tail.position.y = 48; gl.position.y = rays.position.y = 14.5;
    f.g.userData.anim = (o, age) => { stone.opacity = gold.opacity = o; A.visible = D.visible = o > 0.01; aura.o(o * 0.8); tail.o(o * 0.7); gl.material.opacity = o * 0.5; rays.material.opacity = o * 0.4; rays.material.rotation = age; };
    return f.g;
  }
  // 【召喚沙蟲】巨口預兆：沙渦＋一圈蟲牙自沙中豎起；anim(age, warn, out)
  function createHeroWormMawMesh() {
    const f = _efx(), sw = createWormCraterMesh(), an = sw.userData.anim; f.g.add(sw); const teeth = new THREE.Mesh(_efxG('wormMaw', () => { const b = _loftBuilder(); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = 13.4 + (i % 2) * 1.1, h = 6 + (i % 3) * 1.7, X = Math.cos(a), Z = Math.sin(a); b.loft([[X * r, -1, Z * r, 1.1, 1.1, 0x6a4830], [X * (r + 0.5), h * 0.5, Z * (r + 0.5), 0.8, 0.8, 0xd8c090], [X * (r - 2), h, Z * (r - 2), 0.05, 0.05, 0xfff2d0]], { seg: 7 }); } return b.build(); }), _sculptMat({ rough: 0.5, ns: 0.8, bump: 0.15, vary: 0.4, rim: 0.5, rimC: 0xffc070 })); f.g.add(teeth);
    f.g.userData.anim = (age, warn, k) => { an(age, warn); const u = _easeOut(age / warn); teeth.position.y = -9 + 9 * u * k; teeth.rotation.y = age * 0.5; sw.scale.setScalar(0.05 + 0.95 * k); };
    return f.g;
  }

  Object.assign(EMPRESS_FX, {
    // 流星降落：天幕撕裂
    heroPalmBlast() { // 佛掌落地：金蓮綻放、發光掌印、環狀氣浪（以半徑 16 為 1 倍）
      const f = _efx(), print = f.mesh(_gFlat(), 0xffc040, 0, _texPalmPrint()), cr = f.mesh(_gFlat(), 0xff9a28, 0, _texCrack()), pool = _fxAdd(f, 'pool', _gFlat(), 'gold', { s: 2.6, spd: 0.5, bias: -0.05 });
      print.scale.set(45, 1, 45); print.position.set(0, 0.42, 4.5); cr.position.y = 0.3; pool.position.y = 0.2;
      const petal = _efxG('lotusPetal', () => _loftBuilder().surf(12, 14, (u, v) => { const q = u * 2 - 1, w = Math.sin(Math.PI * Math.pow(v * 0.94 + 0.03, 0.72)) * 0.3; return [q * w, v, (q * q * 0.16 + v * v * 0.34) * (1 - v * 0.2), 0xffffff]; }).build());
      const L = []; [[10, 13, 1.12, 'gold', 0], [10, 10.5, 0.72, 'gold', 0.5], [8, 7.5, 0.32, 'holy', 0]].forEach(([n, len, open, pal, o], k) => { for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.rotation.y = (i + o) / n * Math.PI * 2; f.g.add(g); const m = _fxAdd(f, 'flame', petal, pal, { p: 3, s: 1.2, spd: 0.9, tip: -0.1, bias: 0.42, a: 0.001, b: 0.06, rim: 0.25 }, g); L.push({ m, len, open, k }); } });
      const col = _fxAdd(f, 'flame', _gCyl(), 'gold', { p: 12, s: 1.6, spd: 4, tip: 0.6, bias: 0.25, b: 0.6 }), core = _fxAdd(f, 'flame', _gCyl(), 'holy', { p: 8, s: 1.4, spd: 5, tip: 0.5, bias: 0.3, b: 0.6 }), wave = _fxAdd(f, 'flame', _gVase(), 'gold', { p: 26, s: 1.2, spd: 3, tip: 0.8, bias: 0.2, b: 0.6, rim: 0.4 });
      const R = [0, 1, 2].map((i) => { const m = f.mesh(_gFlat(), i ? 0xffc850 : 0xffffff, 0, _texRing()); m.position.y = 0.6 + i * 0.7; return m; }), fl = f.sprite(0xffe0a0, 0, 40), rays = f.sprite(0xffd070, 0, 50, _texRays()), dust = f.points(_gCloud('ring', 110), 0xffe0a0, 0, 1.5), em = f.points(_gCloud('column', 120), 0xffeab0, 0, 0.9), deb = _fxDebris(f, 18, _goldFxMat(), 1.0, 17), deb2 = _fxDebris(f, 12, _efxG('palmStone', () => _sculptMat({ rough: 0.9, ns: 0.8, bump: 0.3, vary: 0.5, emissive: 0x584430, ei: 0.35 })), 1.3, 13);
      fl.position.y = rays.position.y = 5; const D = f.g.children.filter((m) => m.material === _goldFxMat() || m.geometry === _gRock());
      f.g.userData.anim = (p, age, el, opts) => { // opts.dim：鏡頭在掌內時調暗，避免整個畫面變白
        const dim = (opts && opts.dim) || 1;
        const o = _sat((1 - p) / 0.4), hit = _sat(1 - age / 0.35);
        fl.material.opacity = hit * 0.7 * dim; rays.scale.setScalar(26 + age * 60); rays.material.opacity = hit * 0.7 * dim;
        const nr = dim < 1 ? 0.32 : 1; print.material.opacity = o * 0.85 * nr; cr.scale.setScalar(38 * _easeOut(age / 0.25)); cr.material.opacity = o * 0.75; pool.scale.set(32, 1, 32); pool.o(o * 0.55 * nr);
        const lo = _sat((1.75 - age) / 0.6); L.forEach(({ m, len, open, k }) => { const e = _easeOut((age - k * 0.06) / 0.55), s = len * (0.25 + 0.75 * e); m.rotation.x = 0.1 + open * e + age * 0.05; m.scale.set(s, s, s); m.position.set(0, 0.2, 1.5 + k * -0.4); m.o(lo * _sat((age - k * 0.06) / 0.1) * 0.8 * dim); });
        const c = _sat((0.95 - age) / 0.7); col.scale.set(4.5 + age * 3, 52, 4.5 + age * 3); core.scale.set(2, 56, 2); col.position.y = 26; core.position.y = 28; col.o(c * 0.8 * dim); core.o(c * 0.9 * dim);
        const w = _easeOut(age / 0.7), wr = 3 + 14 * w; wave.scale.set(wr, 5 * (1 - w * 0.4), wr); wave.position.y = wave.scale.y / 2; wave.o(_sat((0.85 - age) / 0.5) * 0.8 * dim);
        R.forEach((m, i) => { const q = _sat((age - i * 0.1) / 0.75); _setRingR(m, 1 + _easeOut(q) * (22 - i * 4)); m.material.opacity = age < i * 0.1 ? 0 : (1 - q) * 0.9; });
        dust.scale.set(4 + 16 * w, 18, 4 + 16 * w); dust.material.opacity = _sat((1.2 - age) / 0.7) * 0.6; em.scale.set(13, 6 + age * 9, 13); em.rotation.y = age * 0.5; em.material.opacity = o * 0.9;
        const d = age < 1.5; D.forEach((m) => { m.visible = d; }); if (d) { deb(age); deb2(age); if (nr < 1) D.forEach((m) => m.scale.multiplyScalar(0.3)); if (age > 1.1) D.forEach((m) => { m.scale.multiplyScalar(_sat((1.5 - age) / 0.4)); }); }
      };
      return f.g;
    },
    heroSkyRift() {
      const f = _efx(), ck = f.mesh(_gFlat(), 0xf0a0ff, 0, _texCrack()), sl = f.mesh(_gFlat(), 0xc060ff, 0, _texSeal(true)), m = _skyMouth(f, 'violet', 0, 40), ry = f.mesh(_gFlat(), 0xe090ff, 0, _texRays());
      f.g.userData.anim = (p, age) => { const k = _sat(age / 0.25) * _sat((1 - p) * 3), e = _easeOut(age / 0.5); m.o(k); ck.scale.set(120 * e, 1, 120 * e); ck.material.opacity = k; sl.scale.set(95 * e, 1, 95 * e); sl.rotation.y = age; sl.material.opacity = k * 0.8; ry.scale.set(150, 1, 150); ry.rotation.y = -age * 0.6; ry.material.opacity = k * 0.5; };
      return f.g;
    },
    heroMeteorBlast: () => _heroBlast({ R: 38, pal: 'violet', pal2: 'blood', c0: 0xffd8ff, c1: 0xd050ff, hot: 0xffe0ff, warm: 0xc02cff, h: 2 }),
    heroAxeBlast() { // 大地沿劈砍方向（+z）裂開
      let rift = null, lips = null;
      return _heroBlast({ R: 28, pal: 'fire', pal2: 'gold', c0: 0xffe8b0, c1: 0xff8a28, hot: 0xffe9a0, warm: 0xff5a10, h: 1.7, extra: (f, p, age) => {
        if (!rift) { rift = [-1, 1].map((s) => { const m = _fxAdd(f, 'flame', _efxG('riftWall' + s, () => _loftBuilder().surf(40, 6, (u, v) => { const q = 1 - Math.abs(u * 2 - 1); return [Math.sin(u * 23) * 1.3 + Math.sin(u * 9) * 1.6 + s * q * 1.5, v, (u - 0.32) * 78, 0xffffff]; }).build()), s > 0 ? 'fire' : 'gold', { p: 22, s: 1.2, spd: 2.4, tip: 0.9, bias: 0.6, a: 0.01, b: 0.6, rim: 0.05 }); return m; });
          lips = new THREE.Mesh(_efxG('riftLips', () => { const b = _loftBuilder(); for (let i = 0; i < 26; i++) { const u = i / 25, s = i % 2 ? 1 : -1, z = (u - 0.32) * 78, x = Math.sin(u * 23) * 1.3 + Math.sin(u * 9) * 1.6 + s * 3.2, h = 2 + (i * 7 % 5) * 0.8; b.loft([[x, -1, z, 1.8, 1.5, 0x4a342c], [x + s * 1.2, h * 0.6, z, 1.2, 1, 0x5a4036], [x + s * 2.4, h, z + 0.6, 0.1, 0.1, 0x7a5a48]], { seg: 5, sub: 1 }); } return b.build(); }), _heroRock(0xffe9a0, 0xff5a10)); f.g.add(lips); }
        const e = _easeOut(age / 0.25), k = _sat((1 - p) * 2.2); rift.forEach((m, i) => { m.scale.set(1, (i ? 9 : 14) * e * k + 0.05, e); m.o(k); }); lips.position.y = -4 + 4 * e * _sat((1 - p) * 4); lips.scale.set(1, 1, e);
      } });
    },
    heroFireStart() { const f = _efx(), s = f.mesh(_gFlat(), 0xff9a40, 0, _texSeal(false)), w = _fxAdd(f, 'flame', _gCyl(), 'fire', { p: 12, s: 1.2, spd: 2, tip: 0.9, bias: 0.4, b: 0.6, rim: 0.4 }); s.position.y = 0.3; f.g.userData.anim = (p, age) => { const k = _sat(age / 0.1) * _sat((1 - p) * 2.5), e = _easeOut(p); s.scale.set(3 + e * 3.5, 1, 3 + e * 3.5); s.rotation.y = age * 3; s.material.opacity = k * 0.6; w.scale.set(1.8 + e * 2.6, 2.6 * (1 - p) + 0.1, 1.8 + e * 2.6); w.position.y = 1.3 * (1 - p); w.o(k * 0.8); }; return f.g; },
    // 光速遁行：起飛／落地聖光爆
    heroLightBurst() {
      const f = _efx(), sl = f.mesh(_gFlat(), 0xffe9a8, 0, _texSeal(false)), rg = [0, 1, 2].map(() => f.mesh(_gFlat(), 0xfff2c8, 0, _texRing())), col = _fxAdd(f, 'flame', _gCyl(), 'holy', { p: 6, s: 2, spd: 6, tip: 0.6, bias: 0.6, rim: 1.2, b: 0.6 }), ry = f.sprite(0xfff0c0, 0, 1, _texRays()), pt = f.points(_gCloud('ball', 90), 0xfff0c0, 0, 0.7); sl.position.y = 0.3; ry.position.y = 2;
      f.g.userData.anim = (p, age) => { const e = _easeOut(p), k = 1 - p; sl.scale.set(6 + e * 16, 1, 6 + e * 16); sl.rotation.y = age * 2; sl.material.opacity = k; rg.forEach((r, i) => { const q = _sat(p * 1.5 - i * 0.18); r.position.y = 0.4 + i * 2.2; _setRingR(r, 1 + _easeOut(q) * (22 - i * 5)); r.material.opacity = q > 0 ? 1 - q : 0; }); col.scale.set(2.4 * k + 0.1, 46 * e + 0.1, 2.4 * k + 0.1); col.position.y = 23 * e; col.o(k); ry.scale.setScalar(8 + e * 26); ry.material.opacity = k * k * 0.8; ry.material.rotation = age; pt.scale.setScalar(2 + e * 15); pt.position.y = 2; pt.material.opacity = k; };
      return f.g;
    }
  });
  // ══════════════════════════════════════════════════════════════════════════
  // 第五章・極北冰原：冰原猛獁象、冰原猛獁王、虎鯨與全部招式特效
  // ══════════════════════════════════════════════════════════════════════════
  // 幾何只建一次，20 隻共用；king＝史前巨王（冰晶背甲、四牙、額甲）。單位：小怪站立頭頂 15m
  const _mamGeo = (king) => {
    const T = king ? 'mamK' : 'mamM', G = (k, fn) => _efxG(T + k, () => { const b = _loftBuilder(); if (!king) b.tuft = (p, e, r, c0, c1, bend = 0) => { const m = (k) => p.map((v, j) => v + (e[j] - v) * k), a = m(0.4), d = m(0.75); return b.loft([[...p, r * 0.7, r * 0.55, c0], [a[0], a[1] - bend, a[2], r, r * 0.6, c0], [d[0], d[1] - bend * 0.7, d[2], r * 0.55, r * 0.36, c1], [...e, 0.02, 0.02, c1]], { seg: 4, sub: 1, open: true }); }; fn(b); return b.build(); });
    const D = king ? 0x2a2430 : 0x3a271c, M = king ? 0x463a48 : 0x5e3f2a, L = king ? 0x7d7488 : 0x8a6442, SN = 0xe8f4ff, SK = king ? 0x4c4654 : 0x5a463c, IV = 0xf6e9cc, IV2 = 0xb99a68, h = (i) => _hsh(i + (king ? 50 : 0));
    const n = king ? 1.5 : 1;
    return {
      body: G('body', (b) => {
        b.loft([[0, 7.0, -6.3, 0.8, 1.0, D], [0, 7.6, -5.3, 2.5, 2.7, D], [0, 8.3, -3.0, 3.1, 3.2, M], [0, 8.8, -0.2, 3.2, 3.3, M], [0, 9.8, 2.4, 3.2, 3.9, M], [0, 10.4, 4.3, 2.5, 3.2, M], [0, 10.7, 5.8, 1.7, 2.2, D]], { seg: 26, sub: 5, lobes: 5, amp: 0.025, belly: D });
        // 背上積雪
        b.loft([[0, 11.0, -3.8, 0.5, 0.2, SN], [0, 11.55, -1.6, 1.5, 0.45, SN], [0, 12.4, 0.6, 1.5, 0.5, SN], [0, 13.6, 2.6, 1.45, 0.5, SN], [0, 13.2, 4.4, 0.5, 0.2, SN]], { seg: 12, sub: 3, lobes: 4, amp: 0.12 });
      }),
      fur: G('fur', (b) => {
        // 側腹長毛裙：三層垂掛，下層最長
        for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 13 * n; i++) {
          const t = i / (13 * n - 1), z = -5.4 + t * 9.6, k = Math.sin(0.35 + t * 2.4), y = 9.3 - r * 1.35 + t * 1.3, x = s * (2.35 + k * 0.85 - r * 0.02), q = h(i * 7 + r * 31 + s), len = 2.6 + q * 1.4 + (r === 2 ? 1.0 : 0);
          b.tuft([x * (1 - r * 0.05), y, z], [x * 1.04 + s * 0.25, y - len, z - 0.5 + (q - 0.5) * 0.8], 0.58, r ? D : M, q > 0.55 ? L : M, 0.12);
        }
        for (let i = 0; i < 9 * n; i++) { const t = i / (9 * n), q = h(i + 300); b.tuft([(q - 0.5) * 2.4, 5.9 + t * 1.2, -3.6 + t * 8], [(q - 0.5) * 2.8, 3.5 + t + q, -4 + t * 8], 0.6, D, M, 0); } // 腹毛
        for (let i = 0; i < 16 * n; i++) { const t = i / (16 * n), q = h(i + 500), a = (q - 0.5) * 1.8, z = -3 + t * 7.4; b.tuft([Math.sin(a) * 2.4, 11.2 + t * 2.0 - Math.abs(a) * 0.9, z], [Math.sin(a) * 3.4, 11.4 + t * 2.0 - Math.abs(a) * 1.7, z - 1.7], 0.46, M, L, -0.3); }
        for (let i = 0; i < 12; i++) { const a = (i / 11 - 0.5) * 3.6; b.tuft([Math.sin(a) * 2.2, 10.6 + Math.cos(a) * 2.3, 5.0], [Math.sin(a) * 3.0, 9.0 + Math.cos(a) * 2.6, 4.4 - h(i) * 0.8], 0.6, M, i % 3 ? D : L, -0.2); } // 頸鬃
      }),
      leg: G('leg', (b) => { b.loft([[0, 1.0, 0, 1.0, 1.4, D], [0, 0, 0, 1.4, 1.6, M], [0, -1.6, 0, 1.2, 1.35, M], [0, -3.3, 0, 0.98, 1.05, D]], { seg: 16, sub: 4 });
        for (let i = 0; i < 14; i++) { const a = i * 2.4, q = h(i + 700); b.tuft([Math.cos(a) * 1.15, -0.4 - (i % 3) * 0.8, Math.sin(a) * 1.25], [Math.cos(a) * 1.35, -2.7 - (i % 3) * 0.7 - q, Math.sin(a) * 1.4], 0.42, D, q > 0.6 ? L : M, 0); } }),
      shin: G('shin', (b) => { b.loft([[0, 0.5, 0, 0.9, 0.95, D], [0, -1.2, 0, 0.92, 0.95, SK], [0, -2.6, 0.05, 1.1, 1.2, SK], [0, -3.45, 0.12, 1.32, 1.42, SK], [0, -3.7, 0.12, 1.25, 1.35, D]], { seg: 16, sub: 3, lobes: 7, amp: 0.02 });
        for (let i = 0; i < 9; i++) { const a = i * 2.4, q = h(i + 800); b.tuft([Math.cos(a) * 0.8, 0.1, Math.sin(a) * 0.85], [Math.cos(a) * 1.15, -1.7 - q * 1.2, Math.sin(a) * 1.2], 0.36, D, M, 0); }
        for (let i = -2; i <= 2; i++) b.orb(Math.sin(i * 0.5) * 1.22, -3.35, 0.12 + Math.cos(i * 0.5) * 1.3, 0.3, 0.32, 0.2, IV2, 8); }),
      head: G('head', (b) => {
        b.loft([[0, 0.0, -1.2, 1.5, 1.7, M], [0, 0.9, 0.3, 2.0, 2.4, M], [0, 1.2, 1.6, 1.85, 2.3, M], [0, 0.4, 2.7, 1.35, 1.7, SK], [0, -0.7, 3.3, 1.0, 1.1, SK], [0, -1.3, 3.5, 0.7, 0.7, SK]], { seg: 22, sub: 5 });
        b.orb(0, 3.0, 0.55, 1.4, 1.5, 1.5, M, 16); // 高聳額丘
        b.loft([[0, -1.2, 0.6, 0.9, 0.7, SK], [0, -1.9, 1.9, 0.75, 0.5, SK], [0, -2.0, 2.8, 0.4, 0.3, SK]], { seg: 12 }); // 下顎
        for (const s of [-1, 1]) {
          b.loft([[s * 0.75, 1.55, 2.85, 0.3, 0.3, D], [s * 1.35, 1.6, 2.35, 0.4, 0.35, D], [s * 1.8, 1.4, 1.5, 0.3, 0.3, D]], { seg: 8 });  // 眉骨
          b.loft([[s * 0.95, 0.2, 2.6, 0.62, 0.7, SK], [s * 1.0, -0.9, 3.0, 0.62, 0.62, SK], [s * 1.05, -1.5, 3.3, 0.5, 0.5, SK]], { seg: 12 }); // 牙根鞘
          b.loft([[s * 1.65, 1.3, -0.1, 0.3, 0.7, M], [s * 2.5, 0.8, -0.6, 0.24, 1.25, D], [s * 3.0, -0.5, -0.9, 0.16, 1.0, D], [s * 3.0, -1.6, -0.8, 0.05, 0.3, D]], { seg: 12 }); // 耳
        }
      }),
      headFur: G('headfur', (b) => {
        for (let i = 0; i < 22 * n; i++) { const a = i * 2.4, r = 0.3 + (i / (22 * n)) * 1.2, q = h(i + 900); b.tuft([Math.cos(a) * r, 4.2 - r * r * 0.5, 0.55 + Math.sin(a) * r], [Math.cos(a) * r * 1.7, 4.2 - r * 1.1 - q * 0.7, 0.4 + Math.sin(a) * r * 1.6], 0.36, M, q > 0.5 ? L : D, -0.3); } // 頭頂毛冠
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const q = h(i + 950); b.tuft([s * (1.75 - i * 0.05), 0.6 - i * 0.12, 1.6 - i * 0.36], [s * (2.0 - i * 0.05), -2.3 - q * 1.5, 1.4 - i * 0.4], 0.42, M, q > 0.6 ? L : D, 0); }
        for (let i = 0; i < 9; i++) b.tuft([(i - 4) * 0.2, -1.9, 1.4 + (i % 3) * 0.4], [(i - 4) * 0.26, -4.0 - h(i + 980) * 1.3, 1.2 + (i % 3) * 0.4], 0.32, D, M, 0); // 下巴長鬚
      }),
      tusk: G('tusk', (b) => { for (const s of [-1, 1]) {
        b.loft([[s * 0.95, -1.1, 2.9, 0.46, 0.46, IV2], [s * 1.5, -2.8, 4.0, 0.46, 0.46, IV], [s * 2.5, -4.0, 5.9, 0.42, 0.42, IV], [s * 3.0, -3.7, 8.1, 0.35, 0.35, IV], [s * 2.5, -2.2, 9.9, 0.24, 0.24, IV], [s * 1.4, -0.5, 10.7, 0.02, 0.02, 0xffffff]], { seg: 14, sub: 6 });
        for (const [x, y, z] of [[1.1, -1.6, 3.2], [1.3, -2.25, 3.6]]) b.ring(s * x, y, z, [1, 0, 0], [0, 0.55, 0.83], 0.5, 0.1, IV2, { n: 18, seg: 6 });
        if (king) b.loft([[s * 0.7, -1.7, 2.6, 0.3, 0.3, IV2], [s * 1.3, -3.4, 3.4, 0.3, 0.3, IV], [s * 1.9, -4.8, 5.0, 0.22, 0.22, IV], [s * 1.8, -5.0, 6.8, 0.02, 0.02, 0xffffff]], { seg: 10, sub: 5 });
      } }),
      seg: [0, 1, 2, 3, 4, 5].map((i) => G('seg' + i, (b) => { const r0 = 0.92 - i * 0.12, r1 = 0.92 - (i + 1) * 0.12; b.loft([[0, 0.35, 0, r0 * 0.7, r0 * 0.7, SK], [0, 0, 0, r0, r0, SK], [0, -0.42, 0, r0 * 0.93, r0 * 0.93, D], [0, -0.75, 0, (r0 + r1) * 0.52, (r0 + r1) * 0.52, SK], [0, -1.15, 0, r1 * 0.96, r1 * 0.96, D], [0, -1.55, 0, r1, r1, SK]], { seg: 14, sub: 2 }); if (i === 5) { b.loft([[0, -1.4, 0.05, 0.3, 0.3, SK], [0, -1.95, 0.2, 0.2, 0.16, D]], { seg: 8 }); } else for (const s of [-1, 1]) if (i < 3) b.tuft([s * r0 * 0.7, 0, 0], [s * r0 * 1.15, -1.7, 0.1], 0.28, D, M, 0); })),
      tail: G('tail', (b) => { b.loft([[0, 0.4, 0.4, 0.5, 0.5, M], [0, -0.8, -0.6, 0.32, 0.32, M], [0, -2.6, -0.8, 0.2, 0.2, D]], { seg: 8 }); for (let i = 0; i < 7; i++) b.tuft([Math.cos(i) * 0.12, -2.3, -0.8 + Math.sin(i) * 0.12], [Math.cos(i) * 0.5, -4.3 - h(i), -0.9 + Math.sin(i) * 0.5], 0.22, D, M, 0); })
    };
  };
  // 冰原猛獁：回傳 pose(o) 統一擺姿勢。o：walk 步幅、ph 步伐相位、t 時間、rear 人立、stomp 抬前腳、crouch 蹲、head 低頭、hy 轉頭、raise 舉鼻、sw 甩鼻、curl 捲鼻
  function _buildMammoth(king) {
    const g = _mamGeo(king), root = new THREE.Group(), body = new THREE.Group(), inner = new THREE.Group(); root.add(body); body.add(inner); body.position.z = -3.8; inner.position.z = 3.8;
    const furMat = _sculptMat({ rough: 0.95, ns: 1.1, grain: [3.2, 0.4, 3.2], bump: 0.1, vary: 0.75, rim: king ? 0.7 : 0.45, rimC: king ? 0x78c8ff : 0xbfe0ff, emissive: king ? 0x16283c : 0x1c130c, ei: 0.5 });
    const hairMat = _sculptMat({ rough: 0.9, ns: 1.4, grain: [4, 0.35, 4], vary: 0.7, sway: 0.16, rim: king ? 0.7 : 0.45, rimC: king ? 0x78c8ff : 0xbfe0ff, emissive: king ? 0x16283c : 0x1c130c, ei: 0.5 });
    const skinMat = _sculptMat(Object.assign({ rough: 0.8, ns: 2.2, bump: 0.12, vary: 0.6, rim: 0.4, rimC: 0xa8d8ff, emissive: 0x1a1a20, ei: 0.5 }, king ? { crack: 1.3, cs: 0.7, cw: 0.07, hot: 0xeaffff, warm: 0x2f9dff } : {}));
    const ivory = _sculptMat({ rough: 0.35, ns: 1.6, grain: [1, 1, 1], bump: 0.03, vary: 0.35, env: 0.3, rim: 0.4, rimC: 0xdff2ff, emissive: 0x3a3020, ei: 0.4 });
    const add = (p, geo, mat) => { const m = new THREE.Mesh(geo, mat); p.add(m); return m; };
    add(inner, g.body, furMat); add(inner, g.fur, hairMat);
    const legs = [[-1.75, 3.0, 0], [1.75, 3.0, Math.PI], [-1.7, -3.8, Math.PI * 1.45], [1.7, -3.8, Math.PI * 0.45]].map(([x, z, off]) => {
      const hip = new THREE.Group(), knee = new THREE.Group(); hip.position.set(x, 7.1, z); knee.position.y = -3.3; hip.add(knee); inner.add(hip); add(hip, g.leg, hairMat); add(knee, g.shin, skinMat); return { hip, knee, off, front: z > 0 };
    });
    const headGroup = new THREE.Group(); headGroup.position.set(0, 10.7, 5.5); inner.add(headGroup);
    add(headGroup, g.head, skinMat); add(headGroup, g.headFur, hairMat); add(headGroup, g.tusk, ivory);
    const eyeC = king ? 0x9ff0ff : 0xffb040;
    for (const s of [-1, 1]) { const e = new THREE.Mesh(_gBall(), new THREE.MeshBasicMaterial({ color: eyeC })); e.scale.set(0.16, 0.2, 0.22); e.position.set(s * 1.5, 1.05, 2.3); headGroup.add(e); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: _texGlow(), color: king ? 0x3aa8ff : 0xff8a20, transparent: true, opacity: king ? 0.95 : 0.5, blending: king ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, fog: false })); gl.scale.set(king ? 2.1 : 1.1, king ? 2.1 : 1.1, 1); gl.position.set(s * 1.62, 1.05, 2.45); headGroup.add(gl); }
    const trunk = [], yaw = new THREE.Group(); yaw.position.set(0, -0.5, 3.35); headGroup.add(yaw); let par = yaw;
    for (let i = 0; i < 6; i++) { const j = new THREE.Group(); if (i) j.position.y = -1.5; par.add(j); add(j, g.seg[i], skinMat); trunk.push(j); par = j; }
    const trunkTip = new THREE.Group(); trunkTip.position.y = -1.8; par.add(trunkTip);
    const tail = new THREE.Group(); tail.position.set(0, 8.3, -6.0); inner.add(tail); add(tail, g.tail, hairMat);
    if (king) {
      const ice = (key, list, parent) => { const m = new THREE.Mesh(_gIce(key, () => list), _iceMat()); parent.add(m); return m; };
      // 背脊冰晶山脈：中央高聳、兩側外張
      const L = []; for (let i = 0; i < 9; i++) { const t = i / 8, z = -4.4 + t * 8.2, y = 10.2 + t * 2.6, H = 3.2 + Math.sin(t * Math.PI) * 3.4; L.push([(_hsh(i) - 0.5) * 0.7, z, H, 0.62 + Math.sin(t * 3.1) * 0.35, (_hsh(i + 3) - 0.5) * 0.3, -0.38, y]); for (const s of [-1, 1]) L.push([s * (1.3 + _hsh(i + 9) * 0.5), z + 0.3, H * 0.58, 0.46, s * 0.55, -0.35, y - 0.7], [s * 2.35, z + 0.6, H * 0.36, 0.34, s * 1.0, -0.3, y - 1.9]); }
      ice('mamback', L, inner);
      // 額甲冰冠
      ice('mamcrown', [[0, 1.0, 3.6, 0.5, 0, 0.25, 3.7], [-0.7, 0.8, 2.7, 0.4, -0.4, 0.2, 3.5], [0.7, 0.8, 2.7, 0.4, 0.4, 0.2, 3.5], [-1.25, 0.4, 1.9, 0.32, -0.85, 0.1, 3.0], [1.25, 0.4, 1.9, 0.32, 0.85, 0.1, 3.0], [0, 1.9, 1.7, 0.34, 0, 1.0, 2.7]], headGroup);
      // 肩甲、腿環冰刺
      for (const s of [-1, 1]) ice('mamsh' + s, Array.from({ length: 7 }, (_, i) => { const a = -0.9 + i * 0.3; return [s * 2.7, 2.6 + Math.sin(a) * 1.7, 2.2 + _hsh(i) * 1.6, 0.4, s * 0.9, Math.sin(a) * 0.5, 9.4 + Math.cos(a) * 1.5]; }), inner);
      legs.forEach((l, k) => ice('mamleg', Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283; return [Math.cos(a) * 1.0, Math.sin(a) * 1.05, 1.3, 0.26, Math.cos(a) * 0.7, Math.sin(a) * 0.7, -2.2]; }), l.knee));
      for (const s of [-1, 1]) { const m = ice('mamtusk', [[2.2, 5.2, 1.7, 0.3, 0.2, 0, -3.7], [2.75, 6.6, 1.4, 0.26, 0.3, 0.1, -3.75], [2.98, 7.9, 1.2, 0.22, 0.2, 0.2, -3.55]], headGroup); m.scale.x = s; }
    }
    const pose = (o) => {
      const w = o.walk || 0, ph = o.ph || 0, t = o.t || 0, rear = o.rear || 0, st = o.stomp || 0, cr = o.crouch || 0, br = Math.sin(t * 1.5) * 0.02;
      body.rotation.x = -rear * 0.62 - st * 0.1 + (o.lean || 0); body.position.y = Math.abs(Math.sin(ph)) * 0.28 * w - cr * 1.6; inner.rotation.z = Math.sin(ph) * 0.03 * w; inner.scale.set(1 + br, 1 + br * 0.5, 1);
      legs.forEach((l, i) => {
        const a = ph + l.off, lift = Math.max(0, Math.cos(a)); let hx = Math.sin(a) * 0.5 * w, kx = lift * 0.75 * w;
        if (l.front) { hx -= rear * (0.55 + 0.25 * (i ? 1 : 0)) + (i ? st * 0.95 : st * 0.1); kx += rear * 1.25 + (i ? st * 1.3 : 0); } else hx += rear * 0.62;
        hx -= cr * (l.front ? 0.5 : -0.5) * 0.8; kx += cr * (l.front ? 0.9 : -0.9) * 0.8; if (o.tuck) { hx += (l.front ? -0.7 : 0.8) * o.tuck; kx += (l.front ? 1.1 : -0.2) * o.tuck; }
        l.hip.rotation.x = hx; l.knee.rotation.x = kx;
      });
      headGroup.rotation.set((o.head || 0) + Math.sin(ph * 2) * 0.05 * w + Math.sin(t * 1.1) * 0.03 + rear * 0.25, (o.hy || 0), Math.sin(ph) * 0.03 * w);
      const R = o.raise || 0, sw = o.sw || 0, c = o.curl === undefined ? 0.7 : o.curl;
      yaw.rotation.set(0, sw * Math.min(1, R * 1.4), 0);
      trunk.forEach((j, i) => { const k = i / 5; j.rotation.set((i ? 0 : -0.15 - R * 1.35) - c * 0.24 * k * 1.6 + Math.sin(t * 1.4 - i * 0.6) * 0.07 * (1 - R) , 0, Math.sin(t * 1.1 - i * 0.55) * 0.09 * (1 - R) + (i ? sw * 0.16 : 0) * (1 - R * 0.6)); });
      tail.rotation.set(0.25 + Math.sin(t * 2.1) * 0.12 + w * 0.3, 0, Math.sin(t * 2.7) * 0.3);
    };
    pose({});
    root.traverse((o) => { if (o.isMesh && !o.material.transparent) { o.castShadow = !!king; } });
    return { root, body, headGroup, legs, trunk, trunkTip, tail, pose, flashMaterials: [furMat, hairMat, skinMat] };
  }
  function createIceMammothMesh() { return _buildMammoth(false); }
  function createMammothKingMesh() {
    const md = _buildMammoth(true), holder = new THREE.Group(), S = 1.75; md.root.scale.setScalar(S); holder.add(md.root); md.model = md.root; md.root = holder; md.S = S;
    const mist = new THREE.Mesh(_gFlat(), _fxMat('pool', 'ice', { s: 3, spd: 0.6, bias: -0.1 })); mist.scale.set(34, 1, 34); mist.position.y = 0.3; holder.add(mist); md.aura = mist; return md;
  }

  // 虎鯨：頭朝 +z；swim(t) 擺尾、張嘴
  function createOrcaMesh() {
    const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
    const K = 0x0c1420, W = 0xf2f8ff, G = 0x7f94a6, mat = _sculptMat({ rough: 0.22, metal: 0.1, ns: 1.2, vary: 0.2, env: 0.45, rim: 0.9, rimC: 0x8fd8ff, emissive: 0x0c2438, ei: 0.5 });
    const A = (p, fn, m) => { const b = _loftBuilder(); fn(b); const x = new THREE.Mesh(b.build(), m || mat); p.add(x); return x; };
    const up = new THREE.Group(); g.add(up);
    A(up, (b) => { b.loft([[0, 0, -4.5, 1.2, 1.3, K], [0, 0.1, -1.5, 2.2, 2.3, K], [0, 0.2, 2, 2.6, 2.6, K], [0, 0.4, 5, 2.2, 2.0, K], [0, 0.5, 7.4, 1.4, 1.05, K], [0, 0.4, 8.6, 0.6, 0.4, K]], { seg: 20, sub: 5, belly: W });
      b.loft([[0, 2.3, 0.6, 0.3, 1.5, K], [0, 4.4, -0.4, 0.22, 1.0, K], [0, 6.6, -1.7, 0.03, 0.15, K]], { seg: 8 });
      b.loft([[0, 2.55, -1.3, 1.2, 0.2, G], [0, 2.2, -3, 1.4, 0.2, G]], { seg: 8 });
      for (const s of [-1, 1]) { b.orb(s * 1.75, 1.35, 5.0, 0.3, 0.42, 1.0, W, 10); b.loft([[s * 1.9, -0.8, 3.0, 0.9, 0.3, K], [s * 3.9, -1.9, 2.2, 1.0, 0.2, K], [s * 5.2, -2.9, 1.2, 0.25, 0.06, K]], { seg: 10 }); } });
    const tm = _sculptMat({ rough: 0.4, vary: 0.2 }), R = new THREE.MeshBasicMaterial({ color: 0xa82038 });
    const teeth = (p, y, d, z0) => A(p, (b) => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.loft([[s * (1.55 - i * 0.14), y, z0 + i * 0.52, 0.17, 0.17, W], [s * (1.5 - i * 0.14), y + d * 0.75, z0 + i * 0.52, 0.01, 0.01, W]], { seg: 5, sub: 1 }); }, tm); teeth(up, -0.45, -1, 4.6);
    const jaw = new THREE.Group(); jaw.position.set(0, -0.9, 3.6); g.add(jaw); A(jaw, (b) => b.loft([[0, -0.2, -0.6, 1.8, 0.9, W], [0, -0.1, 1.6, 1.5, 0.65, W], [0, 0.1, 3.6, 0.95, 0.45, W], [0, 0.2, 4.6, 0.3, 0.2, K]], { seg: 14 })); teeth(jaw, 0.4, 1, 1.0);
    const mouth = new THREE.Mesh(_gBall(), R); mouth.scale.set(1.35, 0.45, 2.2); mouth.position.set(0, 0.35, 1.9); jaw.add(mouth);
    const t1 = new THREE.Group(); t1.position.z = -4.2; g.add(t1); A(t1, (b) => b.loft([[0, 0, 0.6, 1.25, 1.35, K], [0, 0, -2, 0.75, 0.9, K], [0, 0, -4, 0.4, 0.45, K]], { seg: 14, belly: W }));
    const t2 = new THREE.Group(); t2.position.z = -4; t1.add(t2); A(t2, (b) => { for (const s of [-1, 1]) b.loft([[0, 0, 0.3, 0.7, 0.3, K], [s * 1.8, 0, -0.8, 0.9, 0.2, K], [s * 3.4, 0, -2.2, 0.15, 0.05, K]], { seg: 8 }); });
    root.userData.swim = (t, open) => { t1.rotation.x = Math.sin(t * 9) * 0.35; t2.rotation.x = Math.sin(t * 9 - 1) * 0.5; jaw.rotation.x = open * 0.75; up.rotation.x = -open * 0.12; };
    root.userData.swim(0, 0); return root;
  }

  const _gChunk = () => _gIce('chunk', () => [[0, 0, 1.5, 0.7, 0.1, 0, -0.5], [0.3, 0.2, 1.0, 0.5, 0.5, 0.2, -0.4], [-0.2, -0.3, 0.9, 0.5, -0.6, -0.2, -0.3]]);
  // 【冰凍氣息】鼻口噴出的寒流錐（+z，長度由 scale.z 決定，末端半徑＝8m）；anim(age, k)
  function createMammothBreathMesh() {
    const f = _efx(), g = new THREE.Group(); f.g.add(g); g.rotation.x = Math.PI / 2;
    const cone = (r, bias, spd, pal) => { const m = _fxAdd(f, 'flame', _efxG('mamcone', () => new THREE.CylinderGeometry(1, 0.13, 1, 30, 10, true)), pal, { p: 9, s: 2.2, spd, tip: 0.25, bias, a: 0.03, b: 0.35, rim: 0.7 }, g); m.position.y = 0.5; m.scale.set(r, 1, r); return m; };
    const L = [cone(8, 0.25, 3.4, 'ice'), cone(5.6, 0.45, 4.6, 'ice'), cone(2.6, 0.6, 6, 'holy')], hx = [0, 1, 2].map((i) => { const m = f.mesh(_gHelix(3, 0.4, false), i ? 0x7fd8ff : 0xffffff, 0.7, _texLine()); m.position.z = 0; return m; });
    const pts = [0, 1, 2].map(() => f.points(_gCloud('ball', 40), 0xc8f2ff, 0.95, 1.3)), gl = f.sprite(0x9fe8ff, 0.9, 8);
    f.g.userData.anim = (age, k = 1) => { L.forEach((m) => m.o(k)); hx.forEach((m, i) => { m.rotation.z = -age * 9 + i * 2.09; m.scale.set(1.5 + i, 1.5 + i, 1); m.material.opacity = k * 0.55; }); pts.forEach((m, i) => { const q = (age * 1.7 + i / 3) % 1; m.position.z = q; m.scale.set(1 + q * 7, 1 + q * 7, 0.12); m.rotation.z = age * 4; m.material.opacity = k * Math.sin(q * Math.PI); }); gl.scale.set(7 + Math.sin(age * 40), 7, 1); gl.material.opacity = k; };
    return f.g;
  }

  // 【冰河時代】冰面以施法點向外蔓延，前緣推著一圈冰晶；anim(半徑, 濃度 0..1, age)
  const _texIceSheet = () => _efxCanvasTex('icesheet', 1024, (g, s) => {
    const h = s / 2, r = g.createRadialGradient(h, h, 0, h, h, h); r.addColorStop(0, 'rgba(216,246,255,0.95)'); r.addColorStop(0.5, 'rgba(120,200,240,0.88)'); r.addColorStop(0.93, 'rgba(74,160,220,0.86)'); r.addColorStop(1, 'rgba(190,240,255,0)');
    g.fillStyle = r; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832, q = h * (0.95 + _hsh(i % 90) * 0.05); g.lineTo(h + Math.cos(a) * q, h + Math.sin(a) * q); } g.fill();
    let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; g.lineCap = 'round';
    for (let i = 0; i < 70; i++) { let a = rnd() * 6.283, d = rnd() * h * 0.7, x = h + Math.cos(a) * d, y = h + Math.sin(a) * d, dir = rnd() * 6.283; const w = 1 + rnd() * 3; for (let k = 0; k < 7; k++) { dir += (rnd() - 0.5) * 1.1; const nx = x + Math.cos(dir) * 34, ny = y + Math.sin(dir) * 34; if (Math.hypot(nx - h, ny - h) > h * 0.92) break; g.strokeStyle = 'rgba(8,60,120,0.35)'; g.lineWidth = w * 2.4; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(nx + 2, ny + 2); g.stroke(); g.strokeStyle = 'rgba(245,255,255,0.85)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; } }
  });
  function createMammothIceAgeMesh() {
    const f = _efx(), sheet = new THREE.Mesh(_gFlat(), new THREE.MeshStandardMaterial({ map: _texIceSheet(), color: 0xffffff, transparent: true, roughness: 0.08, metalness: 0.2, emissive: 0x1a5f9a, emissiveIntensity: 0.45, depthWrite: false })); f.g.add(sheet); sheet.position.y = 0.34;
    const ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), mist = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 40, s: 1.1, spd: 1.4, tip: 0.8, bias: 0.4, a: 0.04, b: 0.6, rim: 0.2 }), pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 9, bias: -0.18, spd: 0.5 }), pt = f.points(_gCloud('ring', 160), 0xd8f6ff, 0, 1.5); ring.position.y = 0.55; pool.position.y = 0.42;
    // 前緣冰晶：每根獨立放置，圓周隨半徑擴張
    const N = 72, sh = Array.from({ length: N }, (_, i) => { const m = _ice(f, 'agefront' + i % 4, () => [[0, 0, 4 + (i % 4) * 1.4, 0.9, 0.12, 0.42], [1.4, 0.3, 3, 0.6, 0.4, 0.35], [-1.3, 0.2, 2.6, 0.6, -0.4, 0.3]]); return { m, a: i / N * Math.PI * 2, k: _hsh(i) }; });
    f.g.userData.anim = (r, k, age) => {
      sheet.scale.set(r * 2.05, 1, r * 2.05); sheet.material.opacity = k * 0.92; pool.scale.set(r * 2, 1, r * 2); pool.o(k * 0.5); _setRingR(ring, r); ring.material.opacity = k * 0.9;
      mist.scale.set(r, 5, r); mist.position.y = 2.4; mist.o(k * 0.85); pt.scale.set(r, 26, r); pt.position.y = (age * 1.5) % 2; pt.material.opacity = k * 0.8;
      sh.forEach((q) => { q.m.position.set(Math.cos(q.a) * r * 0.985, 0, Math.sin(q.a) * r * 0.985); q.m.rotation.y = Math.PI / 2 - q.a; q.m.scale.setScalar(Math.max(0.01, k * (0.6 + q.k * 0.7) * Math.min(1, r / 30))); });
    };
    return f.g;
  }

  // 【南極・裂冰】半徑 R=7：裂紋預警 → 冰板崩落成黑海洞口 → 重新封凍；anim(age, warn, life)
  function createAntarcticHoleMesh() {
    const f = _efx(), R = 7;
    const water = new THREE.Mesh(_efxG('holewater', () => { const g = new THREE.CircleGeometry(1, 30); g.rotateX(-Math.PI / 2); return g; }), new THREE.MeshStandardMaterial({ color: 0x03182c, roughness: 0.08, metalness: 0.5, emissive: 0x04304e, emissiveIntensity: 0.6 })); f.g.add(water); water.position.y = 0.14;
    const swirl = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 2.5, bias: -0.12, spd: 1.8 }), ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), crack = f.mesh(_gFlat(), 0x0a3f7c, 0, _texCrack()), crack2 = f.mesh(_gFlat(), 0xe8fbff, 0, _texCrack());
    ring.position.y = 0.32; crack.position.y = 0.22; crack2.position.y = 0.26; swirl.position.y = 0.2; swirl.scale.set(R * 2, 1, R * 2);
    const slabs = Array.from({ length: 9 }, (_, i) => { const m = _ice(f, 'floe' + i % 3, () => { const o = []; for (let j = 0; j < 4; j++) o.push([(_hsh(i % 3 * 9 + j) - 0.5) * 2.6, (_hsh(i % 3 * 5 + j + 40) - 0.5) * 2.6, 0.9 + j * 0.25, 1.5, 0, 0, -0.7]); return o; }); return { m, a: i / 9 * 6.283, k: _hsh(i + 3) }; });
    const rim = _ice(f, 'holerim', () => Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283, k = _hsh(i); return [Math.cos(a) * (R + 0.4), Math.sin(a) * (R + 0.4), 0.8 + k * 1.7, 0.8, Math.cos(a) * 0.8, Math.sin(a) * 0.8]; }));
    const col = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 9, s: 1.4, spd: 2.2, tip: 0.7, bias: 0.35, a: 0.03, b: 0.6 }), deb = _fxDebris(f, 9, _iceMat(), 0.8, 9, _gChunk());
    f.g.userData.anim = (age, warn, life) => {
      const p = _sat(age / warn), t = age - warn, end = _sat((life - age) / 0.6), open = t > 0 ? _easeOut(t / 0.25) * end : 0;
      crack.scale.set(R * 2.6 * (0.3 + p * 0.7), 1, R * 2.6 * (0.3 + p * 0.7)); crack.material.opacity = t > 0 ? 0 : p; crack2.scale.set(crack.scale.x, crack.scale.y, crack.scale.z); crack2.material.opacity = t > 0 ? 0 : p * (0.5 + 0.5 * Math.sin(age * 30));
      _setRingR(ring, R); ring.material.opacity = t > 0 ? end * 0.8 : 0.5 + p * 0.5; water.visible = t > 0; water.scale.set(R * open + 0.01, 1, R * open + 0.01); swirl.o(open * 0.55); rim.visible = t > 0; rim.scale.set(1, Math.max(0.01, open), 1);
      slabs.forEach((q) => { q.m.visible = t > 0 && t < 1.2; const d = 2 + q.k * 3.2; q.m.position.set(Math.cos(q.a) * d, 0.3 + Math.sin(Math.min(1, t * 2.4) * 3.14) * 2.2 - t * t * 5, Math.sin(q.a) * d); q.m.rotation.set(t * (1 + q.k * 2), q.a, t * 1.6); });
      const w = _sat(1 - t * 1.5); col.scale.set(R * 0.9, 9 * _easeOut(t / 0.3) + 0.1, R * 0.9); col.position.y = col.scale.y / 2; col.o(t > 0 ? w : 0); deb(t > 0 ? t : 99);
    };
    return f.g;
  }

  Object.assign(EMPRESS_FX, {
    // 【震地】環形震波：opts.r0 起始半徑、opts.v 擴張速度，判定半徑＝前緣亮圈
    mamQuake() {
      const f = _efx(), rg = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), rw = f.mesh(_gFlat(), 0xffffff, 0, _texRing()), cr = f.mesh(_gFlat(), 0x0d4c8c, 0, _texCrack()), wall = [0, 1].map((i) => _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 44, s: 1.1, spd: 2.2 + i, tip: 0.75, bias: 0.45 - i * 0.12, a: 0.03, b: 0.55, rim: 0.2 }));
      const N = 40, sh = Array.from({ length: N }, (_, i) => ({ m: _ice(f, 'quake' + i % 3, () => [[0, 0, 5 + (i % 3) * 1.6, 1.1, 0, 0.35], [1.7, 0, 3.4, 0.8, 0.35, 0.3], [-1.6, 0.2, 3, 0.7, -0.35, 0.3]]), a: i / N * 6.2832, k: _hsh(i) })), deb = _fxDebris(f, 14, _iceMat(), 1.6, 26, _gChunk()); rg.position.y = 0.5; rw.position.y = 0.6; cr.position.y = 0.3;
      f.g.userData.anim = (p, age, el, o) => { const r = (o.r0 || 6) + age * (o.v || 40), k = _sat((1 - p) * 4); _setRingR(rg, r); _setRingR(rw, r * 0.97); rg.material.opacity = k; rw.material.opacity = k * 0.8; cr.scale.set(60, 1, 60); cr.material.opacity = _sat((1 - p) * 2) * 0.9; wall.forEach((w, i) => { w.scale.set(r - i * 2.5, 7 - i * 2, r - i * 2.5); w.position.y = w.scale.y / 2 - 0.2; w.o(k * (1 - i * 0.3)); }); sh.forEach((q) => { q.m.position.set(Math.cos(q.a) * r, -0.3, Math.sin(q.a) * r); q.m.rotation.y = Math.PI / 2 - q.a; q.m.scale.setScalar(Math.max(0.01, k * (0.55 + q.k * 0.7))); }); deb(age); };
      return f.g;
    },
    // 【大跳】落點預警：opts.R 判定半徑；亮圈由外收攏
    mamJumpWarn() {
      const f = _efx(), pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 5, bias: 0 }), a = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), b = f.mesh(_gFlat(), 0xffffff, 0, _texRing()), sh = f.mesh(_gFlat(), 0x02101e, 0, _texGlow()); sh.material.blending = THREE.NormalBlending; pool.position.y = 0.3; sh.position.y = 0.36; a.position.y = 0.45; b.position.y = 0.5;
      f.g.userData.anim = (p, age, el, o) => { const R = o.R || 22; pool.scale.set(R * 2, 1, R * 2); pool.fill(0.1 + p * 0.9); pool.o(0.55 + p * 0.45); _setRingR(a, R); a.material.opacity = 0.75 + 0.25 * Math.sin(age * 24); _setRingR(b, R * (1 + (1 - p) * 1.1)); b.material.opacity = 0.9; sh.scale.set(R * 2.4 * (0.3 + p * 0.7), 1, R * 2.4 * (0.3 + p * 0.7)); sh.material.opacity = 0.25 + p * 0.5; };
      return f.g;
    },
    // 【巨獸落地】冰爆：opts.R；裂地＋冰峰＋雪浪
    mamLand() {
      const f = _efx(), cr = f.mesh(_gFlat(), 0x0d4c8c, 0, _texCrack()), cw = f.mesh(_gFlat(), 0xe8fbff, 0, _texCrack()), sp = [0, 1].map((i) => _ice(f, 'land' + i, i ? _iceRing(22, 13, 21, 12, 1.9, 0.6, 3) : _iceRing(16, 4, 12, 7, 1.4, 0.4, 8))), dome = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 16, s: 1.3, spd: 2, tip: 0.7, bias: 0.45, a: 0.03, b: 0.6 }), wv = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 40, s: 1, spd: 2, tip: 0.8, bias: 0.4, a: 0.03, b: 0.6, rim: 0.2 }), rg = f.mesh(_gFlat(), 0xffffff, 0, _texRing()), fl = f.sprite(0xbfeaff, 0, 70), pt = f.points(_gCloud('ball', 90), 0xe8faff, 0, 1.7), deb = _fxDebris(f, 18, _iceMat(), 2, 30, _gChunk());
      cr.position.y = 0.3; cw.position.y = 0.36; rg.position.y = 0.6; fl.position.y = 5;
      f.g.userData.anim = (p, age) => { const q = _easeOut(age / 0.18), e = _sat((1 - p) * 3.5), w = _easeOut(age / 0.9); cr.scale.set(62, 1, 62); cr.material.opacity = e; cw.scale.set(60, 1, 60); cw.material.opacity = _sat(1 - age * 2.2); sp.forEach((m, i) => { const z = _easeOut((age - i * 0.06) / 0.16); m.visible = z > 0; m.scale.set(1, Math.max(0.01, z * e), 1); }); dome.scale.set(20 + w * 8, 26 * q + 0.1, 20 + w * 8); dome.position.y = dome.scale.y / 2; dome.o(_sat(1 - age * 1.3)); wv.scale.set(8 + w * 38, 8, 8 + w * 38); wv.position.y = 3.6; wv.o(_sat(1 - age * 1.1)); _setRingR(rg, 6 + w * 44); rg.material.opacity = _sat(1 - age * 1.2); fl.material.opacity = _sat(1 - age * 5) * 0.8; pt.scale.set(8 + w * 26, 5 + w * 18, 8 + w * 26); pt.position.y = 5; pt.material.opacity = _sat(1 - age * 0.9); deb(age); };
      return f.g;
    },
    // 【衝撞】路徑預警：+z；opts.len 長、opts.w 寬
    mamLane() {
      const f = _efx(), a = f.mesh(_gFlat(), 0x1f8fff, 0, _texLane()), b = f.mesh(_gFlat(), 0x2f7fff, 0), e = [-1, 1].map(() => f.mesh(_gFlat(), 0xffffff, 0)), end = f.mesh(_gFlat(), 0xffffff, 0);
      f.g.userData.anim = (p, age, el, o) => { const L = o.len || 60, W = o.w || 14, q = _easeOut(age / 0.25), k = _sat((1 - p) * 8); a.rotation.y = Math.PI; a.scale.set(W, 1, L * q + 0.1); a.position.set(0, 0.42, L * q / 2); a.material.opacity = k * 0.95; b.scale.set(W, 1, L * p + 0.1); b.position.set(0, 0.36, L * p / 2); b.material.opacity = k * 0.45; e.forEach((m, i) => { m.scale.set(0.5, 1, L * q + 0.1); m.position.set((i ? 1 : -1) * W / 2, 0.46, L * q / 2); m.material.opacity = k; }); end.scale.set(W, 1, 0.8); end.position.set(0, 0.46, L * p); end.material.opacity = k; };
      return f.g;
    },
    // 【衝撞】身前衝擊錐＋兩側雪浪（follow 跟著巨獸）
    mamRush() {
      const f = _efx(), g = new THREE.Group(); f.g.add(g); g.rotation.x = -Math.PI / 2; g.position.set(0, 0, 0);
      const c = [0, 1].map((i) => { const m = _fxAdd(f, 'flame', _gSpike(), i ? 'holy' : 'ice', { p: 10, s: 2, spd: 3.5 + i, tip: 0.4, bias: 0.35, a: 0.03, b: 0.35, rim: 0.7 }, g); m.scale.set(13 - i * 4, 34, 13 - i * 4); m.rotation.x = Math.PI; return m; }), wk = [-1, 1].map((s) => { const m = _fxAdd(f, 'flame', _gFace(), 'ice', { p: 12, s: 1.2, spd: 2, tip: 0.6, bias: 0.45, a: 0.03, b: 0.5, rim: 0 }); m.scale.set(44, 13, 1); m.position.set(s * 9, 6, -14); m.rotation.y = Math.PI / 2 - s * 0.16; return m; }), pt = f.points(_gCloud('ball', 80), 0xf0fbff, 0, 1.6), rg = [0, 1, 2].map(() => { const m = f.mesh(_gFlat(), 0x7fd0ff, 0, _texRing()); m.rotation.x = Math.PI / 2; return m; });
      f.g.userData.anim = (p, age) => { const k = _easeOut(age / 0.15) * _sat((1 - p) * 6); c.forEach((m, i) => { m.o(k * 0.75); m.position.set(0, -4, 12); }); wk.forEach((m) => m.o(k)); pt.scale.set(13, 8, 22); pt.position.set(0, 7, -12); pt.rotation.z = age * 6; pt.material.opacity = k; rg.forEach((r, i) => { const q = (age * 3 + i / 3) % 1; r.position.set(0, 12, 22 - q * 46); _setRingR(r, 9 + q * 9); r.material.opacity = k * (1 - q) * 0.8; }); };
      return f.g;
    },
    // 【鼻掃】貼地大月牙＋雪花飛濺（+z 為正前方，半徑＝opts.R）
    mamSwipe() {
      const f = _efx(), g = new THREE.Group(); f.g.add(g); const a = [0, 1, 2].map((i) => { const m = _fxAdd(f, 'flame', _gArc(), i === 2 ? 'holy' : 'ice', { p: 12, s: 1.2, spd: 2, tip: -0.6, bias: 0.45 - i * 0.1, a: 0.25, b: 0.02, rim: 0 }, g); m.position.y = 3 - i * 0.9; return m; }), e = f.mesh(_gArc(), 0xffffff, 0, null, g), w = _fxAdd(f, 'flame', _gArc(), 'ice', { p: 14, s: 1.5, spd: 2, tip: -0.3, bias: 0.3, a: 0.2, b: 0.05, rim: 0 }, g), pt = f.points(_gCloud('ring', 70), 0xf0fbff, 0, 1.4, g);
      f.g.userData.anim = (p, age, el, o) => { const R = o.R || 24, s = o.side || 1, q = _easeOut(p / 0.5), k = _sat((1 - p) * 2.2); g.rotation.y = s * (1.3 - q * 2.1); a.forEach((m, i) => { m.scale.set(R * (1 - i * 0.05), 1, R * (1.05 - i * 0.03)); m.o(k); }); e.scale.set(R * 0.97, 1, R * 0.8); e.position.set(0, 3.4, R * 0.16); e.material.opacity = k; w.scale.set(R * 1.06, 1, R * 1.1); w.position.y = 0.6; w.o(k); pt.scale.set(R, 40, R); pt.material.opacity = k; };
      return f.g;
    },
    // 【南極】領域展開：冰穹合攏＋暴雪漩渦（opts.R）
    mamDomain() {
      const f = _efx(), dome = new THREE.Mesh(_efxG('domeIce', () => new THREE.SphereGeometry(1, 40, 20, 0, 6.2832, 0, 1.5708)), _fxMat('flame', 'ice', { p: 18, s: 5, spd: -1.2, tip: -0.2, bias: 0.25, a: 0.01, b: 0.01, rim: 0 })); f.g.add(dome); const seal = f.mesh(_gFlat(), 0x1f8fff, 0, _texSeal(false)), seal2 = f.mesh(_gFlat(), 0xffffff, 0, _texSeal(false)), cr = f.mesh(_gFlat(), 0xe8fbff, 0, _texCrack()), st = [0, 1, 2].map((i) => _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 20, s: 1.4, spd: 1 + i, tip: 0.6, bias: 0.35, a: 0.04, b: 0.5, rim: 0.3 })), pt = [0, 1, 2].map(() => f.points(_gCloud('column', 140), 0xf4fcff, 0, 1.8)), teeth = _ice(f, 'domteeth', () => Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 6.2832, k = _hsh(i); return [Math.cos(a) * 50, Math.sin(a) * 50, 16 + k * 20, 2.6, -Math.cos(a) * 0.35, -Math.sin(a) * 0.35]; }));
      seal.position.y = 0.5; seal2.position.y = 0.6; cr.position.y = 0.4;
      f.g.userData.anim = (p, age) => { const q = _easeOut(p / 0.55, 2), c = _sat((p - 0.35) / 0.45); seal.scale.setScalar(110 * q + 0.1); seal.rotation.y = age * 0.7; seal.material.opacity = 0.9; seal2.scale.setScalar(60 * q + 0.1); seal2.rotation.y = -age * 1.2; seal2.material.opacity = 0.8; cr.scale.set(120 * q + 0.1, 1, 120 * q + 0.1); cr.material.opacity = 0.9; teeth.scale.set(1, Math.max(0.01, _easeOut((p - 0.12) / 0.3)), 1); dome.visible = c > 0; dome.scale.set(58, 58 * c + 0.1, 58); dome.material.fx.uO.value = c * 0.9; st.forEach((m, i) => { m.scale.set(52 - i * 13, 16 + p * 34, 52 - i * 13); m.position.y = m.scale.y / 2; m.o(_sat(p * 3) * 0.7); }); pt.forEach((m, i) => { m.scale.set(48, 52, 48); m.rotation.y = age * (2 + i); m.material.opacity = _sat(p * 4); }); };
      return f.g;
    },
    // 虎鯨破水：水柱（opts 無）
    orcaSplash() {
      const f = _efx(), a = [0, 1].map((i) => _fxAdd(f, 'flame', _gVase(), 'ice', { p: 10, s: 1.4, spd: 2.6, tip: 0.7, bias: 0.5 - i * 0.1, a: 0.03, b: 0.55 })), rg = f.mesh(_gFlat(), 0xffffff, 0, _texRing()), pt = f.points(_gCloud('ball', 80), 0xeafaff, 0, 1.4), deb = _fxDebris(f, 12, _iceMat(), 1.1, 15, _gChunk()); rg.position.y = 0.5;
      f.g.userData.anim = (p, age) => { const q = _easeOut(age / 0.35), k = _sat(1 - age * 0.95); a.forEach((m, i) => { m.scale.set(8 - i * 3, (18 + i * 9) * q + 0.1, 8 - i * 3); m.position.y = m.scale.y / 2; m.o(k); }); _setRingR(rg, 5 + q * 12); rg.material.opacity = k; pt.scale.set(7 + q * 5, 7 + q * 9, 7 + q * 5); pt.position.y = 5 + q * 8 - age * age * 9; pt.material.opacity = k; deb(age, 34); };
      return f.g;
    },
    // 【光・光斬】一閃：opts.len 為飛行距離；光刃瞬間劃到底、沿途留下裂空光痕
    lightSlash() {
      const f = _efx(), g = new THREE.Group(); f.g.add(g);
      const b = [0, 1, 2].map((i) => { const m = f.mesh(_gArc(), i === 1 ? 0xffd25a : 0xffffff, 0, null, g); return m; }), fl = _fxAdd(f, 'flame', _gArc(), 'holy', { p: 12, s: 1.2, spd: 3, tip: -0.6, bias: 0.6, a: 0.25, b: 0.01, rim: 0 }, g), gl = f.sprite(0xffe9a8, 0, 20, null, g);
      const cut = [0, 1].map((i) => f.mesh(_gFlat(), i ? 0xffffff : 0xffc040, 0, _texLine())), wall = f.mesh(_gFace(), 0xffe9a0, 0, _texLine()), pt = f.points(_gCloud('ball', 70), 0xfff0b8, 0, 0.8), hx = [0, 1].map((i) => f.mesh(_gHelix(4, 0.35, false), i ? 0xffffff : 0xffcf50, 0, _texLine())); wall.rotation.y = Math.PI / 2; wall.visible = true; cut.forEach((m) => { m.rotation.y = Math.PI / 2; m.position.y = 0.25; });
      f.g.userData.anim = (p, age, el, o) => { const L = o.len || 50, q = _sat(age / (o.fly || 0.14)), z = L * q, k = _sat(1 - (age - (o.fly || 0.14)) / 0.12), t = _sat((1 - p) * 1.6); g.position.set(0, 1.9, z); g.rotation.z = o.tilt === undefined ? 0.5 : o.tilt; b[0].scale.set(11, 1, 9); b[1].scale.set(12, 1, 10.6); b[1].position.y = -0.05; b[2].scale.set(10, 1, 6); b[2].position.set(0, 0.06, 0.9); b.forEach((m, i) => { m.material.opacity = k * (i === 1 ? 0.8 : 1); }); fl.scale.set(13, 1, 15); fl.position.z = -2.4; fl.o(k); gl.material.opacity = k * 0.8;
        cut.forEach((m, i) => { m.scale.set(z + 0.1, 1, (i ? 0.7 : 3.2) * t); m.position.z = z / 2; m.material.opacity = t; }); wall.scale.set(z + 0.1, 3.4 * t + 0.01, 1); wall.position.set(0, 1.9, z / 2); wall.material.opacity = t * 0.45; pt.scale.set(2.5, 2, z / 2 + 0.1); pt.position.set(0, 2, z / 2); pt.material.opacity = t; hx.forEach((h, i) => { h.scale.set(2.4 * t + 0.4, 2.4 * t + 0.4, z + 0.1); h.position.y = 1.9; h.rotation.z = age * 16 + i * Math.PI; h.material.opacity = t * 0.7; }); };
      return f.g;
    },
    // 【光・光斬】終點聖光爆裂：opts.R 爆炸半徑
    lightSlashBoom() {
      const f = _efx(), core = f.mesh(_gBall(), 0xffffff, 0), hal = _fxAdd(f, 'flame', _gBall(), 'holy', { p: 10, s: 3, spd: 2, tip: 0, bias: 0.5, a: 0.02, b: 0.02, rim: 0.6 }), ray = [0, 1].map((i) => f.sprite(i ? 0xffffff : 0xffcf60, 0, 10, _texRays())), gl = f.sprite(0xffd060, 0, 10), rg = [0, 1].map((i) => f.mesh(_gFlat(), i ? 0xffffff : 0xffc040, 0, _texRing())), pil = _fxAdd(f, 'flame', _gTaper(), 'holy', { p: 8, s: 2, spd: 3, tip: 0.5, bias: 0.5, a: 0.02, b: 0.5 }), x = [0, 1, 2].map((i) => { const m = f.mesh(_gFace(), 0xffffff, 0, _texLine()); m.rotation.z = i * 1.047 + 0.3; return m; }), cr = f.mesh(_gFlat(), 0xffd060, 0, _texCrack()), pt = f.points(_gCloud('ball', 90), 0xfff0b0, 0, 1.2), wv = _fxAdd(f, 'flame', _gCyl(), 'holy', { p: 24, s: 1, spd: 2, tip: 0.8, bias: 0.4, a: 0.03, b: 0.6, rim: 0.2 });
      f.g.userData.anim = (p, age, el, o) => { const R = o.R || 14, q = _easeOut(age / 0.25), k = _sat(1 - p * 1.25), h = _sat(1 - age * 4); core.scale.setScalar(R * 0.5 * q * (0.4 + h * 0.6) + 0.01); core.material.opacity = h; hal.scale.setScalar(R * 0.8 * q + 0.01); hal.o(k * 0.85); ray.forEach((m, i) => { const s = R * (3.4 - i) * q; m.scale.set(s, s, 1); m.material.rotation = age * (i ? -1.6 : 1.1); m.material.opacity = k * 0.9; }); gl.scale.set(R * 3.6, R * 3.6, 1); gl.material.opacity = h * 0.8; rg.forEach((m, i) => { m.position.y = -1.4 + i * 0.1; _setRingR(m, R * (0.2 + q * (0.8 + i * 0.35))); m.material.opacity = k; }); pil.scale.set(R * 0.32 * k + 0.01, R * 3.4, R * 0.32 * k + 0.01); pil.position.y = R * 1.6; pil.o(k); x.forEach((m, i) => { m.scale.set(R * 4.4 * q + 0.1, 1.5 * k + 0.01, 1); m.material.opacity = k; }); cr.position.y = -1.5; cr.scale.set(R * 2.3, 1, R * 2.3); cr.material.opacity = k; pt.scale.setScalar(R * (0.3 + q * 1.1)); pt.material.opacity = k; wv.scale.set(R * (0.2 + q), 4, R * (0.2 + q)); wv.position.y = 0.4; wv.o(k * 0.8); };
      return f.g;
    }
  });

  // ══ 寒冰魔女・雪姬 ══ 模型（約 10m 高）、冰拳、冰手、冰神與全部招式特效
  const _xCry = (o = {}) => _sculptMat(Object.assign({ metal: 0.1, rough: 0.12, ns: 1.6, bump: 0.02, vary: 0.35, env: 0.4, crack: 0.7, cs: 1.4, cw: 0.1, hot: 0xffffff, warm: 0x50b8ff, rim: 1.1, rimC: 0x9ae4ff, emissive: 0x2a90e0, ei: 0.4 }, o));
  const _mixC = (a, b, t) => { let r = 0; t = Math.max(0, Math.min(1, t)); for (const s of [16, 8, 0]) { const p = a >> s & 255, q = b >> s & 255; r |= Math.round(p + (q - p) * t) << s; } return r; };
  function createSnowWitchMesh() {
    const root = new THREE.Group(), model = new THREE.Group(), body = new THREE.Group(); model.add(body); root.add(model); model.scale.setScalar(2.3); body.position.y = 1.1;
    const TAU = Math.PI * 2, K = 0xaeb4dc, N = 0x140f38, V = 0x3a2a86, C = 0x9fe2ff, W = 0xf2faff, H = 0xc4ccf0, H2 = 0x8878e0, S = 0xb8c8e8, D = 0x0c1836;
    const gownM = _sculptMat({ rough: 0.4, ns: 1.8, vary: 0.3, env: 0.25, sway: 0.09, crack: 0.8, cs: 2.4, cw: 0.06, hot: 0xeafaff, warm: 0x7a8cff, rim: 0.9, rimC: 0x9ab8ff, emissive: 0x2a1c78, ei: 0.35 });
    const furM = _sculptMat({ rough: 0.8, ns: 5, vary: 0.25, sway: 0.04, rim: 0.6, rimC: 0xc0e4ff, emissive: 0x4a6a98, ei: 0.12 }), silverM = _sculptMat({ metal: 0.4, rough: 0.25, ns: 4, vary: 0.15, env: 0.6, rim: 0.5, rimC: 0xa0e0ff, emissive: 0x52c8ff, ei: 0.12 });
    const skinM = _sculptMat({ rough: 0.5, rim: 0.45, rimC: 0x8fc0ff, emissive: 0x98a4e0, ei: 0.2 }), hairM = _sculptMat({ rough: 0.38, ns: 3, vary: 0.35, grain: [4, 0.35, 4], env: 0.2, sway: 0.13, rim: 0.7, rimC: 0xb0b8ff, emissive: 0x5a60b8, ei: 0.25 }), cryM = _xCry(), darkM = _xCry({ warm: 0x8a6cff, emissive: 0x2a2a90, ei: 0.45 });
    const add = (p, b, m) => { const x = new THREE.Mesh(b.build(), m); x.frustumCulled = false; p.add(x); return x; }, spr = (p, c, o, s, x, y, z) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: _texGlow(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.set(s, s, 1); m.position.set(x, y, z); p.add(m); return m; };
    const X = [1, 0, 0], Z = [0, 0, 1], gown = _loftBuilder(0.004), fur = _loftBuilder(0.004), sv = _loftBuilder(0.004), cr = _loftBuilder(0.004), dk = _loftBuilder(0.004), sk = _loftBuilder(0.004), hr = _loftBuilder(0.004);
    // 長裙：緊腰魚尾，裙襬碎成冰晶尖角並向後拖曳
    gown.surf(96, 22, (u, v) => { const a = u * TAU, bk = Math.max(0, -Math.cos(a)), q = 0.3 + 0.25 * Math.sin(Math.min(1, v * 2.6) * 1.57) - 0.1 * Math.sin(Math.min(1, Math.max(0, v - 0.3) * 2.6) * 3.14) + Math.pow(v, 3.2) * (1.35 + bk * 1.7) + Math.sin(a * 14) * 0.05 * v, z = v > 0.95 ? Math.abs(Math.sin(a * 12)) * 0.35 : 0; return [Math.sin(a) * q, 2.8 - v * 3.3 + z, Math.cos(a) * q * 0.95, v > 0.93 ? C : _mixC(N, V, v * v * 1.1)]; });
    // 外層雪紗：前開衩
    gown.surf(60, 16, (u, v) => { const a = 0.7 + v * 0.25 + u * (TAU - 1.4 - v * 0.5), bk = Math.max(0, -Math.cos(a)), q = 0.36 + 0.27 * Math.sin(Math.min(1, v * 2.4) * 1.57) + Math.pow(v, 2.2) * (1.05 + bk * 2.4) + Math.sin(a * 9) * 0.08 * v, e = Math.min(u, 1 - u); return [Math.sin(a) * q, 2.86 - v * (2.7 + bk * 0.5), Math.cos(a) * q, e < 0.03 || v > 0.93 ? 0xd8f0ff : _mixC(0x2c4c9c, 0x7fb4e4, v)]; });
    for (let i = 0; i < 11; i++) { const a = 0.6 + i / 10 * (TAU - 1.2), s = Math.sin(a), c = Math.cos(a), L = 1.1 + (i % 2) * 0.5; cr.loft([[s * 0.46, 2.7, c * 0.44, 0.09, 0.03, C], [s * 0.7, 2.2, c * 0.68, 0.15, 0.04, W], [s * (0.62 + L * 0.22), 2.6 - L, c * (0.6 + L * 0.22), 0.004, 0.004, W]], { seg: 6 }); }
    // 上身：低肩束腰、冰晶胸甲
    sk.loft([[0, 3.2, 0.02, 0.33, 0.26, K], [0, 3.42, 0.04, 0.41, 0.29, K], [0, 3.66, -0.02, 0.43, 0.22, K], [0, 3.82, -0.03, 0.18, 0.15, K], [0, 4.05, -0.02, 0.11, 0.11, K], [0, 4.2, 0, 0.11, 0.11, K]], { seg: 22 });
    gown.loft([[0, 2.6, 0, 0.37, 0.3, N], [0, 2.86, 0, 0.27, 0.22, N], [0, 3.14, 0.02, 0.35, 0.28, V], [0, 3.38, 0.04, 0.435, 0.325, N], [0, 3.5, 0.04, 0.42, 0.3, C]], { seg: 24 });
    for (const s of [-1, 1]) { cr.loft([[s * 0.04, 3.05, 0.31, 0.05, 0.03, C], [s * 0.2, 3.38, 0.36, 0.12, 0.05, C], [s * 0.36, 3.62, 0.24, 0.08, 0.04, W], [s * 0.5, 3.95, 0.08, 0.004, 0.004, W]], { seg: 6 }); sv.chain([[s * 0.26, 2.7, 0.3], [s * 0.36, 2.1, 0.62]], 0.035, 0.009, S); cr.orb(s * 0.37, 2.0, 0.66, 0.05, 0.12, 0.04, C, 6); }
    cr.orb(0, 3.3, 0.37, 0.07, 0.12, 0.05, 0xc8b8ff, 6); sv.ring(0, 2.84, 0, X, Z, 0.285, 0.03, S, { n: 30, seg: 6 }); sv.ring(0, 3.98, 0, X, Z, 0.125, 0.02, S, { n: 24, seg: 6 }); cr.orb(0, 3.9, 0.13, 0.035, 0.06, 0.03, C, 6);
    // 雪狐毛領、冰棘高領
    for (let i = 0; i < 46; i++) { const a = Math.PI * (0.32 + i / 45 * 1.36), s = Math.sin(a), c = Math.cos(a), k = _hsh(i); fur.tuft([s * 0.44, 3.62 + k * 0.08, c * 0.3 - 0.04], [s * (0.72 + k * 0.2), 3.72 + k * 0.25 - Math.abs(s) * 0.12, c * (0.6 + k * 0.2) - 0.1], 0.09, 0xa8c0e0, 0xd0e4f8); }
    for (let i = -6; i <= 6; i++) { const a = i * 0.24, L = 1.45 - Math.abs(i) * 0.07 + (i % 2 ? -0.25 : 0), s = Math.sin(a), c = Math.cos(a); (i % 2 ? dk : cr).loft([[s * 0.34, 3.7, -0.26, 0.07, 0.03, i % 2 ? V : C], [s * (0.45 + L * 0.35), 3.8 + c * L * 0.5, -0.42, 0.1, 0.03, C], [s * (0.55 + L * 0.72), 3.8 + c * L, -0.66, 0.004, 0.004, W]], { seg: 6, sub: 2 }); }
    // 頭
    const head = new THREE.Group(); head.position.set(0, 4.36, 0.02); head.scale.setScalar(1.1); body.add(head);
    const fc = _loftBuilder(0.002), ink = _loftBuilder(0.001), hc = _loftBuilder(0.003), cc = _loftBuilder(0.003), dc = _loftBuilder(0.003), LIP = 0x5c2c9c, INK = 0x1c1448;
    fc.loft([[0, -0.325, 0.155, 0.025, 0.025, K], [0, -0.285, 0.128, 0.08, 0.095, K], [0, -0.2, 0.07, 0.172, 0.195, K], [0, -0.05, 0.02, 0.25, 0.268, K], [0, 0.12, 0, 0.272, 0.29, K], [0, 0.26, -0.02, 0.235, 0.25, K], [0, 0.36, -0.03, 0.08, 0.08, K]], { seg: 28, sub: 4 });
    fc.loft([[0, 0.07, 0.275, 0.013, 0.012, K], [0, -0.03, 0.292, 0.016, 0.017, K], [0, -0.09, 0.307, 0.022, 0.022, K], [0, -0.115, 0.28, 0.014, 0.01, K]], { seg: 8 });
    ink.loft([[-0.06, -0.182, 0.245, 0.004, 0.004, LIP], [-0.018, -0.172, 0.268, 0.013, 0.012, LIP], [0, -0.178, 0.27, 0.011, 0.01, LIP], [0.018, -0.172, 0.268, 0.013, 0.012, LIP], [0.06, -0.182, 0.245, 0.004, 0.004, LIP]], { seg: 6 }); ink.loft([[-0.038, -0.194, 0.253, 0.004, 0.004, LIP], [0, -0.206, 0.262, 0.016, 0.015, LIP], [0.038, -0.194, 0.253, 0.004, 0.004, LIP]], { seg: 6 });
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xd8fbff }), irM = new THREE.MeshBasicMaterial({ color: 0x38b8ff }), puM = new THREE.MeshBasicMaterial({ color: 0x0a1040 });
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(_gBall(), eyeM); e.scale.set(0.066, 0.032, 0.02); e.position.set(s * 0.118, 0.038, 0.246); e.rotation.set(0, s * 0.42, s * 0.16); const ir = new THREE.Mesh(_gBall(), irM); ir.scale.set(0.027, 0.033, 0.011); ir.position.set(s * 0.114, 0.038, 0.264); ir.rotation.y = s * 0.4; const pu = new THREE.Mesh(_gBall(), puM); pu.scale.set(0.008, 0.026, 0.008); pu.position.set(s * 0.116, 0.038, 0.273); head.add(e, ir, pu);
      ink.loft([[s * 0.036, 0.026, 0.274, 0.004, 0.004, INK], [s * 0.095, 0.074, 0.274, 0.011, 0.01, INK], [s * 0.16, 0.08, 0.244, 0.013, 0.011, INK], [s * 0.212, 0.086, 0.196, 0.01, 0.008, INK], [s * 0.262, 0.135, 0.15, 0.001, 0.001, INK]], { seg: 6 });
      ink.loft([[s * 0.042, 0.112, 0.279, 0.005, 0.005, 0x4a3c98], [s * 0.12, 0.152, 0.266, 0.008, 0.008, 0x4a3c98], [s * 0.226, 0.166, 0.186, 0.002, 0.002, 0x4a3c98]], { seg: 6 });
      cc.loft([[s * 0.17, -0.03, 0.225, 0.01, 0.008, C], [s * 0.2, -0.09, 0.185, 0.012, 0.008, W], [s * 0.19, -0.16, 0.14, 0.002, 0.002, C]], { seg: 4 }); cc.tuft([s * 0.28, -0.08, 0.02], [s * 0.3, -0.44, 0.04], 0.022, C, W);
    }
    cc.loft([[0, 0.14, 0.289, 0.004, 0.004, C], [0, 0.2, 0.29, 0.02, 0.013, W], [0, 0.29, 0.262, 0.003, 0.003, C]], { seg: 4 });
    hc.surf(40, 12, (u, v) => { const a = u * TAU, c = Math.cos(a), low = 1.62 - _sat((c - 0.3) / 0.45) * 0.84, f = v * low, q = 0.32 + Math.sin(a * 20) * 0.004; return [Math.sin(f) * Math.sin(a) * q, 0.06 + Math.cos(f) * q * 1.06, -0.02 + Math.sin(f) * c * q, Math.sin(a * 20) > 0 ? H : 0xcfd0fa]; });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) hc.loft([[s * 0.01, 0.36, 0.13, 0.04, 0.025, H], [s * (0.11 + i * 0.02), 0.27 - i * 0.02, 0.27 - i * 0.02, 0.045, 0.02, H], [s * (0.225 + i * 0.012), 0.1 - i * 0.02, 0.2 - i * 0.04, 0.035, 0.018, H], [s * (0.27 + i * 0.01), -0.14 - i * 0.07, 0.13 - i * 0.03, 0.004, 0.004, H2]], { seg: 6 });
    // 狂舞長髮：向後向外散開
    for (let i = 0; i < 34; i++) { const t = i / 33, a = Math.PI * (0.36 + t * 1.28), s = Math.sin(a), c = Math.cos(a), L = 2.7 + (i * 7 % 5) * 0.28; hr.surf(2, 18, (u, v) => { const q = 0.31 + v * (0.55 + (i % 3) * 0.22) + Math.sin(v * 6 + i * 1.7) * 0.1 * v, k = (u - 0.5) * 0.19 * (1 - Math.pow(v, 3) * 0.96) * (1 + v * 0.8); return [s * q + c * k, 4.48 - v * L * (0.75 + 0.25 * v) + Math.sin(v * 5 + i) * 0.08 * v, c * q - s * k - v * 0.75 - (u === 0.5 ? 0.02 : 0), _mixC(H, H2, v * 1.3 - 0.25)]; }); }
    // 冰棘王冠：中央高晶、兩側鹿角般分岔的黑冰
    for (let i = -5; i <= 5; i++) { const a = i * 0.25, L = 1.0 - Math.abs(i) * 0.1 + (i % 2 ? -0.2 : 0), s = Math.sin(a), c = Math.cos(a); (i % 2 ? dc : cc).loft([[s * 0.29, 0.27, 0.04 + c * 0.2, 0.035, 0.018, i % 2 ? V : C], [s * (0.33 + L * 0.25), 0.3 + L * 0.5, 0.2 * c, 0.055, 0.02, C], [s * (0.36 + L * 0.42), 0.32 + L, 0.05, 0.002, 0.002, W]], { seg: 6 }); }
    for (const s of [-1, 1]) { dc.loft([[s * 0.24, 0.24, -0.04, 0.06, 0.05, D], [s * 0.52, 0.6, -0.12, 0.055, 0.045, V], [s * 0.7, 1.1, -0.1, 0.04, 0.035, 0x6a5ce0], [s * 0.6, 1.65, -0.05, 0.003, 0.003, W]], { seg: 7 }); for (const [y, l] of [[0.62, 0.46], [0.95, 0.36], [1.2, 0.24]]) dc.loft([[s * (0.42 + y * 0.22), y, -0.12, 0.04, 0.035, V], [s * (0.42 + y * 0.22 + l * 0.7), y + l * 0.45, -0.1, 0.025, 0.02, C], [s * (0.42 + y * 0.22 + l), y + l * 1.1, -0.08, 0.002, 0.002, W]], { seg: 6 }); }
    add(head, fc, skinM); add(head, ink, new THREE.MeshBasicMaterial({ vertexColors: true })); add(head, hc, hairM); add(head, cc, cryM); add(head, dc, darkM); for (const s of [-1, 1]) spr(head, 0x58c8ff, 0.5, 0.26, s * 0.116, 0.04, 0.3);
    add(body, gown, gownM); add(body, fur, furM); add(body, sv, silverM); add(body, cr, cryM); add(body, dk, darkM); add(body, sk, skinM); add(body, hr, hairM);
    // 六片冰棘光翼
    const wings = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const g = new THREE.Group(), b = _loftBuilder(0.004); g.position.set(s * 0.22, 3.35 - i * 0.16, -0.36); const n = 5 - i, base = 0.95 - i * 0.75; for (let j = 0; j < n; j++) { const a = base + (j - n / 2) * 0.17, L = (3.6 - i * 0.7) * (1 - Math.abs(j - n * 0.4) * 0.13); b.loft([[0, 0, 0, 0.05, 0.03, V], [s * Math.cos(a) * L * 0.4, Math.sin(a) * L * 0.4, -0.15, 0.13, 0.03, 0x4a9cf0], [s * Math.cos(a) * L * 0.75, Math.sin(a) * L * 0.75, -0.32, 0.1, 0.025, C], [s * Math.cos(a) * L, Math.sin(a) * L, -0.5, 0.002, 0.002, W]], { seg: 6, sub: 2 }); } add(g, b, i === 1 ? darkM : cryM); body.add(g); wings.push({ g, s, i }); }
    // 雙臂：上臂＋前臂兩節，冰晶長甲
    const arm = (s) => {
      const up = new THREE.Group(), lo = new THREE.Group(); up.position.set(s * 0.45, 3.62, 0); lo.position.set(s * 0.05, -0.72, 0); up.add(lo); body.add(up);
      const a = _loftBuilder(0.004), l = _loftBuilder(0.004), g = _loftBuilder(0.004), c = _loftBuilder(0.003), r = _loftBuilder(0.004);
      a.loft([[0, 0.06, 0, 0.11, 0.12, K], [s * 0.03, -0.3, 0, 0.095, 0.1, K], [s * 0.05, -0.74, 0, 0.075, 0.078, K]], { seg: 12 }); l.loft([[0, 0.02, 0, 0.076, 0.078, K], [0, -0.3, 0.01, 0.078, 0.08, K], [0, -0.7, 0.02, 0.045, 0.045, K], [0, -0.82, 0.03, 0.062, 0.034, K], [0, -0.92, 0.04, 0.05, 0.028, K]], { seg: 12 });
      g.surf(30, 12, (u, v) => { const n = u * TAU, dn = Math.max(0, -Math.cos(n)), q = 0.1 + v * 0.3 + Math.sin(n * 6) * 0.02 * v; return [Math.sin(n) * q * 0.8, 0.05 - v * (0.62 + dn * 1.1), Math.cos(n) * (q + dn * v * 0.5) - v * 0.05, v > 0.9 ? C : _mixC(N, 0x5a5ad0, v)]; });
      for (let i = 0; i < 4; i++) c.loft([[s * (0.07 + i * 0.01), -0.12 - i * 0.14, -0.02, 0.03, 0.05, C], [s * (0.22 - i * 0.02), 0.02 - i * 0.14, -0.08, 0.002, 0.002, W]], { seg: 5 });
      for (let f = 0; f < 4; f++) { const x = (f - 1.5) * 0.03; l.loft([[x, -0.9, 0.04, 0.014, 0.014, K], [x * 1.4, -1.0, 0.07, 0.012, 0.012, K], [x * 1.6, -1.08, 0.12, 0.009, 0.009, K]], { seg: 6 }); c.loft([[x * 1.6, -1.06, 0.11, 0.011, 0.009, C], [x * 1.8, -1.24, 0.2, 0.001, 0.001, W]], { seg: 5 }); } l.loft([[-s * 0.05, -0.84, 0.05, 0.015, 0.015, K], [-s * 0.09, -0.95, 0.11, 0.004, 0.004, K]], { seg: 6 });
      add(up, a, skinM); add(lo, l, skinM); add(lo, g, gownM); add(lo, c, cryM); const gl = spr(lo, 0x58c8ff, 0.75, 1.1, 0, -1.05, 0.15), fk = new THREE.Mesh(_gLengFlake(), cryM); fk.scale.setScalar(0.22); fk.position.set(0, -1.32, 0.2); lo.add(fk); return { up, lo, gl, fk, s };
    };
    const L = arm(-1), R = arm(1);
    // 背後冰輪、腳下霜陣
    const halo = new THREE.Group(); halo.position.set(0, 3.9, -1.0); body.add(halo); const hb = _loftBuilder(0.004); hb.ring(0, 0, 0, X, [0, 1, 0], 1.75, 0.035, S, { n: 60, seg: 6 }); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, c = Math.cos(a), s = Math.sin(a), q = i % 2 ? 2.05 : (i % 4 ? 2.5 : 2.9); hb.loft([[c * 1.75, s * 1.75, 0, 0.02, 0.05, C], [c * (1.75 + (q - 1.75) * 0.4), s * (1.75 + (q - 1.75) * 0.4), 0, 0.025, 0.08, W], [c * q, s * q, 0, 0.002, 0.002, W]], { seg: 4, sub: 2 }); } add(halo, hb, cryM); const hf = new THREE.Mesh(_gLengFlake(), darkM); hf.scale.setScalar(1.35); halo.add(hf); const hg = spr(halo, 0x6a7cff, 0.45, 5.2, 0, 0, -0.1);
    const foot = new THREE.Mesh(_gFlat(), _fxMat('pool', 'ice', { s: 2.4, spd: 0.7, bias: -0.1 })); foot.scale.set(17, 1, 17); foot.position.y = 0.22; root.add(foot); const seal = new THREE.Mesh(_gFlat(), new THREE.MeshBasicMaterial({ map: _texSeal(false), color: 0x7ab8ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); seal.scale.set(14.5, 1, 14.5); seal.position.y = 0.3; root.add(seal);
    // pose：castL／castR 0..1 舉手前推、up 0..1 雙手向天、stomp、lean、spin、fold 0..1 抱胸待機
    const pose = (o) => {
      const t = o.t || 0, cl = o.castL || 0, crr = o.castR || 0, up = o.up || 0, st = o.stomp || 0, hv = 1.25 * (1 - (o.ground || 0));
      body.position.y = 0.65 + hv * 0.45 + Math.sin(t * 1.6) * 0.12 - st * 0.35; body.rotation.set((o.lean || 0) + Math.sin(t * 0.9) * 0.02, (o.spin || 0), Math.sin(t * 0.8) * 0.02); head.rotation.set((o.head || 0) - up * 0.3, 0, Math.sin(t * 0.7) * 0.03);
      for (const [a, k] of [[L, cl], [R, crr]]) { const s = a.s; a.up.rotation.set(-0.18 - k * 1.35 - up * 2.5, 0, s * (0.42 - k * 0.2 + up * 0.25 + Math.sin(t * 1.3 + s) * 0.05)); a.lo.rotation.set(-0.55 + k * 0.4 + up * 0.35, 0, -s * 0.25 * (1 - k)); const g = 0.45 + 0.55 * Math.max(k, up); a.gl.material.opacity = g * (0.8 + 0.2 * Math.sin(t * 20)); a.gl.scale.set(0.8 + g * 1.5, 0.8 + g * 1.5, 1); a.fk.rotation.z = t * (2 + g * 5); a.fk.scale.setScalar(0.14 + g * 0.22); }
      wings.forEach((w) => { w.g.rotation.set(0, w.s * (0.35 - 0.5 * Math.max(up, cl, crr) + Math.sin(t * 1.7 - w.i * 0.6) * 0.12), w.s * Math.sin(t * 1.7 - w.i * 0.5) * 0.06); }); halo.rotation.z = t * 0.25; hg.material.opacity = 0.4 + 0.3 * Math.max(up, cl, crr); seal.rotation.y = -t * 0.5;
    };
    pose({ t: 0 }); body.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
    return { root, body, model, head, pose, aura: foot, flashMaterials: [gownM, furM, skinM, hairM] };
  }

  // 握拳：指節朝 +z、寬約 2.4；開掌：掌心朝下、指尖朝 +z，可收攏
  const _gXFist = () => _efxG('xfist', () => { const b = _loftBuilder(), D = 0x1f6fc4, M = 0x6fc4f4, W = 0xf0fcff;
    b.loft([[0, 0, -1.9, 0.62, 0.58, D], [0, 0, -1.1, 0.8, 0.72, M], [0, 0.05, -0.2, 1.12, 0.86, M], [0, 0.08, 0.6, 1.16, 0.8, M], [0, 0.05, 0.9, 0.9, 0.55, D]], { seg: 14, lobes: 5, amp: 0.05 });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.57, q = 1 - Math.abs(i - 1.3) * 0.06; b.loft([[x, 0.5, 0.45, 0.27, 0.27, M], [x, 0.56 * q, 1.12, 0.33, 0.33, W], [x, 0.08, 1.52 * q, 0.31, 0.3, M], [x, -0.46, 1.25, 0.3, 0.28, M], [x, -0.56, 0.6, 0.24, 0.22, D]], { seg: 10 }); b.loft([[x, 0.68 * q, 1.12, 0.17, 0.17, M], [x, 1.02 * q, 1.42, 0.02, 0.02, W]], { seg: 6 }); }
    b.loft([[1.08, -0.05, -0.3, 0.34, 0.32, M], [1.22, -0.42, 0.5, 0.34, 0.3, M], [0.62, -0.72, 1.18, 0.3, 0.27, W], [0.0, -0.74, 1.3, 0.2, 0.2, M]], { seg: 10 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, c = Math.cos(a), s = Math.sin(a); b.loft([[c * 0.6, s * 0.56, -1.5, 0.25, 0.2, D], [c * 1.05, s * 1.0, -2.0, 0.16, 0.12, M], [c * 1.35, s * 1.3, -2.9 - _hsh(i) * 0.8, 0.02, 0.02, W]], { seg: 6 }); } return b.build(); });
  const _xFistMat = () => _efxG('xfistmat', () => _xCry({ ns: 1.1, cs: 1.1 }));
  function createXueFistMesh() { const f = _efx(), m = new THREE.Mesh(_gXFist(), _xFistMat()), a = _fxAdd(f, 'flame', _gSpike(), 'ice', { p: 8, s: 2, spd: 4, tip: 0.5, bias: 0.3, a: 0.05, b: 0.4, rim: 0.8 }); f.g.add(m); a.rotation.x = -Math.PI / 2; a.scale.set(1.7, 7, 1.7); a.position.z = -3; f.g.userData.anim = (age, k = 1) => { a.o(k * 0.8); }; return f.g; }
  // 【冰手】自體內射出的巨大冰爪；anim(age, 收攏 0..1)
  function createXueHandMesh() {
    const f = _efx(), g = new THREE.Group(); f.g.add(g); const D = 0x1f6fc4, M = 0x7accf6, W = 0xf2fcff, mat = _xFistMat(), mk = (fn) => { const b = _loftBuilder(); fn(b); return new THREE.Mesh(b.build(), mat); };
    g.add(mk((b) => { b.loft([[0, 0, -9, 0.08, 0.08, D], [0.2, 0.15, -5.5, 0.5, 0.45, D], [0, 0, -2.6, 0.72, 0.6, M], [0, 0.05, -1, 1.25, 0.6, M], [0, 0.1, 0.5, 1.45, 0.55, M], [0, 0.05, 1.05, 1.15, 0.4, W]], { seg: 14, lobes: 5, amp: 0.07 }); for (let i = 0; i < 16; i++) { const a = i * 2.4, z = -1.8 - i * 0.42, r = 0.62 - i * 0.02; b.loft([[Math.cos(a) * r, Math.sin(a) * r, z, 0.2, 0.18, M], [Math.cos(a) * (r + 0.9), Math.sin(a) * (r + 0.9), z - 1.4, 0.02, 0.02, W]], { seg: 6 }); } }));
    const jo = []; for (let i = 0; i < 5; i++) { const th = i === 4, a = new THREE.Group(), c = new THREE.Group(); a.position.set(th ? 1.35 : (i - 1.5) * 0.78, th ? -0.05 : 0.08, th ? -0.4 : 1.0); a.rotation.y = th ? 0.75 : (i - 1.5) * 0.17; const L = th ? 1.15 : 1.55 - Math.abs(i - 1.3) * 0.16; c.position.z = L; a.add(mk((b) => b.loft([[0, 0, -0.1, 0.36, 0.33, M], [0, 0.08, L * 0.5, 0.31, 0.29, M], [0, 0, L, 0.33, 0.31, W]], { seg: 10 })), c); c.add(mk((b) => { b.loft([[0, 0, 0, 0.31, 0.29, W], [0, -0.05, L * 0.6, 0.25, 0.23, M], [0, -0.3, L * 1.05, 0.14, 0.12, M], [0, -0.75, L * 1.55, 0.02, 0.02, W]], { seg: 10 }); })); g.add(a); jo.push([a, c, th]); }
    const tr = _fxAdd(f, 'flame', _gSpike(), 'ice', { p: 9, s: 3, spd: 4, tip: 0.5, bias: 0.35, a: 0.05, b: 0.4, rim: 0.8 }), pt = f.points(_gCloud('ball', 50), 0xc8f2ff, 0.9, 1), hx = f.mesh(_gHelix(4, 0.35, true), 0x8fe0ff, 0.8, _texLine()), gl = f.sprite(0x4ab8ff, 0.6, 9); tr.rotation.x = -Math.PI / 2; tr.scale.set(2.8, 17, 2.8); tr.position.z = -6; pt.scale.set(2.6, 2.6, 8); pt.position.z = -6; hx.scale.set(2.5, 2.5, -14);
    f.g.userData.anim = (age, k = 0) => { jo.forEach(([a, c, th], i) => { a.rotation.x = -0.35 + k * 1.25 + Math.sin(age * 14 + i) * 0.05 * (1 - k); c.rotation.x = 0.15 + k * 1.2; if (th) a.rotation.y = 0.75 - k * 1.5; }); tr.o(0.9 - k * 0.5); hx.rotation.z = age * 9; hx.material.opacity = 0.8 * (1 - k); pt.rotation.z = age * 7; gl.scale.setScalar(8 + Math.sin(age * 30)); };
    f.g.userData.anim(0, 0); return f.g;
  }

  // 【冰神】虛影：半身巨神，約 70m；anim(age, 濃度, 左拳 0..1, 右拳 0..1)
  function createXueGodMesh() {
    const f = _efx(), g = new THREE.Group(); f.g.add(g); g.scale.setScalar(7.5); const D = 0x1a4fa0, M = 0x5aaef0, W = 0xe8faff, mat = _xCry({ ns: 0.5, cs: 0.55, cw: 0.07, crack: 1, rim: 1.8, ei: 0.65 }); mat.transparent = true; mat.opacity = 0; mat.fog = false;
    const mk = (p, fn) => { const b = _loftBuilder(); fn(b); const m = new THREE.Mesh(b.build(), mat); m.frustumCulled = false; p.add(m); return m; }, TAU = 6.2832;
    mk(g, (b) => {
      b.loft([[0, -3.4, 0, 0.5, 0.4, D], [0, -2, 0, 1.0, 0.75, D], [0, -0.6, 0, 1.25, 0.85, M], [0, 0.8, 0.05, 1.75, 1.05, M], [0, 1.9, 0, 2.05, 0.95, M], [0, 2.4, -0.05, 1.1, 0.7, M], [0, 2.75, 0, 0.45, 0.42, M], [0, 3.1, 0, 0.42, 0.42, M]], { seg: 26, lobes: 2, amp: 0.05 });
      for (const s of [-1, 1]) { b.orb(s * 0.8, 1.25, 0.72, 0.85, 0.62, 0.42, M, 14); for (let i = 0; i < 3; i++) b.orb(s * 0.36, 0.45 - i * 0.55, 0.78 - i * 0.05, 0.34, 0.26, 0.2, M, 10); for (let i = 0; i < 6; i++) b.loft([[s * 1.7, 2.2 - i * 0.08, (i - 2.5) * 0.25, 0.3, 0.22, D], [s * (2.4 + i % 2 * 0.3), 3.0 + _hsh(i) * 0.5, (i - 2.5) * 0.45, 0.2, 0.14, M], [s * (2.9 + _hsh(i + 4) * 0.7), 4.0 + _hsh(i + 9), (i - 2.5) * 0.6, 0.02, 0.02, W]], { seg: 6 }); }
      // 頭、怒目、冰鬚、冰冠
      b.loft([[0, 2.95, 0.12, 0.32, 0.34, M], [0, 3.3, 0.1, 0.55, 0.58, M], [0, 3.75, 0.02, 0.66, 0.7, M], [0, 4.2, -0.04, 0.6, 0.64, M], [0, 4.5, -0.05, 0.2, 0.2, M]], { seg: 20 }); b.loft([[0, 3.95, 0.68, 0.1, 0.08, M], [0, 3.6, 0.82, 0.14, 0.13, W], [0, 3.5, 0.68, 0.1, 0.06, M]], { seg: 8 });
      for (const s of [-1, 1]) b.loft([[s * 0.08, 3.86, 0.74, 0.08, 0.06, W], [s * 0.34, 3.98, 0.64, 0.11, 0.08, M], [s * 0.62, 4.2, 0.35, 0.03, 0.03, W]], { seg: 6 });
      for (let i = -5; i <= 5; i++) b.loft([[i * 0.09, 3.22 + Math.abs(i) * 0.05, 0.6 - Math.abs(i) * 0.05, 0.11, 0.08, M], [i * 0.13, 2.6 + Math.abs(i) * 0.06, 0.85 - Math.abs(i) * 0.05, 0.09, 0.07, M], [i * 0.12, 1.5 + Math.abs(i) * 0.14, 1.0, 0.01, 0.01, W]], { seg: 6 });
      for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, h = i % 2 ? 0.7 : 1.3; b.loft([[Math.sin(a) * 0.58, 4.15, Math.cos(a) * 0.6, 0.15, 0.1, D], [Math.sin(a) * 0.76, 4.4 + h * 0.4, Math.cos(a) * 0.78, 0.12, 0.08, M], [Math.sin(a) * 0.85, 4.4 + h, Math.cos(a) * 0.86, 0.01, 0.01, W]], { seg: 6 }); }
    });
    const eyes = [-1, 1].map((s) => { const m = f.sprite(0xdffaff, 0, 0.7, null, g); m.position.set(s * 0.25, 3.8, 0.82); return m; });
    const arms = [-1, 1].map((s) => { const u = new THREE.Group(), l = new THREE.Group(); u.position.set(s * 2.05, 1.75, 0); g.add(u); l.position.set(s * 0.35, -2.1, 0); u.add(l); mk(u, (b) => b.loft([[0, 0.2, 0, 0.72, 0.72, M], [s * 0.15, -0.8, 0, 0.78, 0.74, M], [s * 0.35, -2.1, 0, 0.5, 0.5, M]], { seg: 14 })); mk(l, (b) => { b.loft([[0, 0.1, 0, 0.5, 0.5, M], [0, -0.8, 0.05, 0.62, 0.58, M], [0, -2.0, 0.1, 0.4, 0.38, M]], { seg: 14 }); for (let i = 0; i < 5; i++) b.loft([[s * 0.5, -0.4 - i * 0.3, 0, 0.16, 0.14, M], [s * 1.15, 0 - i * 0.3, -0.1, 0.01, 0.01, W]], { seg: 6 }); }); const h = new THREE.Mesh(_gXFist(), mat); h.scale.setScalar(0.72); h.rotation.x = Math.PI / 2; h.position.set(0, -2.9, 0.12); l.add(h); return { u, l, s }; });
    const halo = f.mesh(_gFace(), 0x6ac0ff, 0, _texSeal(false), g), hal2 = f.mesh(_gFace(), 0xe8faff, 0, _texRays(), g), base = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 18, s: 1.6, spd: 1.2, tip: 0.7, bias: 0.3, a: 0.04, b: 0.6 }), pt = f.points(_gCloud('ball', 150), 0xeafaff, 0, 2.4); halo.scale.setScalar(12); halo.position.set(0, 3.4, -1.4); hal2.scale.setScalar(15); hal2.position.set(0, 3.4, -1.6); base.scale.set(26, 34, 26); base.position.y = -18; pt.scale.set(34, 40, 24);
    f.g.userData.anim = (age, k, a = 0, b = 0) => { mat.opacity = k * 0.82; g.visible = k > 0.01; halo.rotation.z = age * 0.3; halo.material.opacity = k * 0.8; hal2.rotation.z = -age * 0.12; hal2.material.opacity = k * 0.5; base.o(k * 0.6); pt.rotation.y = age * 0.4; pt.material.opacity = k * 0.8; eyes.forEach((e) => { e.material.opacity = k; const q = 0.75 + 0.2 * Math.sin(age * 16); e.scale.set(q * 1.6, q * 0.7, 1); }); g.position.y = Math.sin(age * 1.2) * 0.8; arms.forEach((r, i) => { const q = i ? b : a, lift = _sat(q / 0.55), hit = _sat((q - 0.55) / 0.2) * _sat((1 - q) / 0.25); r.u.rotation.set(-0.25 - lift * 2.3 * (1 - hit) - hit * 1.15, 0, r.s * (0.32 - lift * 0.2)); r.l.rotation.set(-0.9 + hit * 0.8, 0, 0); }); };
    return f.g;
  }
  // 冰神之拳：半徑 R=7.5；anim(age, fall, life)
  function createXueGodFistMesh() {
    const f = _efx(), R = 7.5, pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 3, bias: 0 }), ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), rw = f.mesh(_gFlat(), 0xffffff, 0, _texRing()), g = new THREE.Group(), m = new THREE.Mesh(_gXFist(), _xFistMat()); f.g.add(g); g.add(m); m.rotation.x = Math.PI / 2; m.scale.setScalar(4.6);
    const tr = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 9, s: 2.4, spd: 3.6, tip: 0.8, bias: 0.4, a: 0.02, b: 0.6 }, g), sp = _ice(f, 'xgodburst', _iceRing(18, 3.5, 7.6, 7, 1.1, 0.55, 6)), cr = f.mesh(_gFlat(), 0x0d4c8c, 0, _texCrack()), wv = _fxAdd(f, 'flame', _gCyl(), 'ice', { p: 24, s: 1, spd: 2, tip: 0.8, bias: 0.4, a: 0.03, b: 0.6, rim: 0.2 }), deb = _fxDebris(f, 9, _iceMat(), 1, 15, _gChunk());
    tr.scale.set(5.2, 44, 5.2); tr.position.y = 28; pool.scale.set(R * 2, 1, R * 2); pool.position.y = 0.3; ring.position.y = 0.42; rw.position.y = 0.46; cr.position.y = 0.26;
    f.g.userData.anim = (age, fall, life) => { const p = _sat(age / fall), t = age - fall, end = _sat((life - age) / 0.3), q = _easeOut(t / 0.14); pool.fill(0.1 + p * 0.9); pool.o((t > 0 ? _sat(1 - t * 3) : 0.6 + p * 0.4)); _setRingR(ring, R); ring.material.opacity = t > 0 ? 0 : 1; _setRingR(rw, t > 0 ? R * (0.6 + _easeOut(t / 0.5)) : R * (2.1 - p * 1.1)); rw.material.opacity = t > 0 ? _sat(1 - t * 2.2) : 0.9; g.position.y = (t > 0 ? 5.6 : 5.6 + (1 - p * p) * 78) - _sat((t - 0.35) * 2) * 13; g.visible = end > 0.05; tr.o(t > 0 ? _sat(1 - t * 6) : 1); sp.visible = t > 0; sp.scale.set(1, Math.max(0.01, q * end), 1); cr.scale.set(R * 2.9, 1, R * 2.9); cr.material.opacity = t > 0 ? end : 0; wv.scale.set(3 + q * 8, 5, 3 + q * 8); wv.position.y = 2.4; wv.o(t > 0 ? _sat(1 - t * 2) : 0); deb(t > 0 ? t : 99); };
    return f.g;
  }
  // 【冰龍卷】半徑約 6.5、高 34；anim(age, 濃度)
  function createXueTornadoMesh() {
    const f = _efx(), L = [0, 1, 2].map((i) => _fxAdd(f, 'flame', _efxG('xtorn' + i, () => new THREE.CylinderGeometry(1, 0.24 + i * 0.05, 1, 32, 8, true)), 'ice', { p: 14 - i * 3, s: 2.2, spd: 1.2 + i, tip: 0.25, bias: 0.26 - i * 0.14, a: 0.03, b: 0.25, rim: 0.4 })), hx = [0, 1, 2, 3].map((i) => { const h = f.mesh(_gHelix(3, 0.5, true), i % 2 ? 0xffffff : 0x4aa8ff, 0.8, _texLine()); h.rotation.x = Math.PI / 2; return h; });
    const ch = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(_gChunk(), _iceMat()); f.g.add(m); return { m, k: _hsh(i), i }; }), pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 3, spd: 2.4, bias: -0.05 }), ring = f.mesh(_gFlat(), 0x1f8fff, 0.9, _texRing()), pt = f.points(_gCloud('column', 120), 0xf0fbff, 0.95, 1.4); pool.position.y = 0.3; pool.scale.set(15, 1, 15); ring.position.y = 0.4; _setRingR(ring, 6.5);
    f.g.userData.anim = (age, k = 1) => { const H = 34 * Math.max(0.01, k); L.forEach((m, i) => { m.scale.set((12 - i * 3) * (0.4 + 0.6 * k), H * (1 - i * 0.06), (12 - i * 3) * (0.4 + 0.6 * k)); m.position.set(Math.sin(age * 2.2 + i) * 0.6, H / 2, Math.cos(age * 1.9 + i) * 0.6); m.rotation.y = -age * (4 + i * 2.5); m.o(k * (0.8 - i * 0.18)); }); hx.forEach((h, i) => { h.scale.set(6.5 + i, 6.5 + i, -H * 0.8); h.position.y = 0.6; h.rotation.z = age * (7 + i) + i * 1.57; h.material.opacity = k * 0.6; }); ch.forEach((q) => { const y = (q.k + age * (0.28 + q.k * 0.2)) % 1, r = 2.6 + y * 9, a = age * (6 - y * 2.5) + q.i * 2.4; q.m.position.set(Math.cos(a) * r, y * H, Math.sin(a) * r); q.m.rotation.set(age * 5 + q.i, age * 4, 0); q.m.scale.setScalar(k * (0.7 + q.k * 1.1)); }); pool.o(k); ring.material.opacity = k * 0.9; pt.scale.set(9, H * 0.9, 9); pt.rotation.y = age * 5; pt.material.opacity = k; };
    return f.g;
  }
  // 【冰城牆】單面：寬 24、高 15，內側朝 +z；anim(升起 0..1, 損毀 0..1, age)
  const _gXWall = () => _efxG('xwall', () => { const P = [], C = [], cs = [[0.12, 0.4, 0.78], [0.3, 0.64, 0.95], [0.5, 0.82, 1], [0.86, 0.97, 1]];
    const box = (x, y, z, w, h, d, c, tp = 1) => { const q = (sx, sy, sz) => [x + sx * w / 2 * (sy > 0 ? tp : 1), y + sy * h / 2, z + sz * d / 2 * (sy > 0 ? tp : 1)], F = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]]; F.forEach((v, i) => { for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q(...v[k])); const cc = cs[Math.min(3, c + (i === 4 || v[k][1] > 0 ? 1 : 0))]; C.push(...cc); } }); };
    for (let r = 0; r < 6; r++) for (let i = 0; i < 7; i++) { const k = _hsh(r * 7 + i), o = r % 2 ? 1.6 : 0; box(-10.4 + i * 3.46 + o - 0.8, 1.05 + r * 2.1, k * 0.5 - 0.25, 3.3, 1.98, 2.7, k > 0.6 ? 2 : k > 0.25 ? 1 : 0); }
    box(0, 12.95, 0, 25, 0.7, 3.7, 2); for (let i = 0; i < 8; i++) box(-10.9 + i * 3.12, 14.3, 0.9, 1.9, 2.1, 1.3, 1); for (const s of [-1, 1]) { box(s * 12, 8.2, 0, 4.4, 16.4, 4.6, 1, 0.94); box(s * 12, 16.9, 0, 5.4, 1, 5.6, 2); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(s * 12 + a * 2, 18.1, b * 2, 1.2, 1.6, 1.2, 2); box(s * 12, 20.3, 0, 3.4, 6, 3.4, 1, 0.02); }
    for (let i = 0; i < 13; i++) box(-10.5 + i * 1.75, 11.7 - _hsh(i) * 0.6, 1.62, 0.5, -1.8 - _hsh(i + 3) * 1.6, 0.4, 2, 1); for (const s of [-1, 1]) box(s * 6, 7.4, 1.4, 1, 3.4, 0.4, 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); g.computeVertexNormals(); return g; });
  function createXueRampartMesh() {
    const f = _efx(), g = new THREE.Group(); f.g.add(g); g.add(new THREE.Mesh(_gXWall(), _iceMat())); const cr = [0, 1, 2].map((i) => { const m = f.mesh(_gFace(), 0xffffff, 0, _texCrack(), g); m.scale.set(15, 13, 1); m.position.set((i - 1) * 7, 6 + (i % 2) * 1.4, 1.75); m.rotation.z = i * 1.3; return m; }), mist = _fxAdd(f, 'flame', _gFace(), 'ice', { p: 14, s: 1.2, spd: 1.8, tip: 0.65, bias: 0.4, a: 0.03, b: 0.4, rim: 0 }), row = _ice(f, 'xwallrow', () => Array.from({ length: 13 }, (_, i) => [-12 + i * 2, 1.6 + _hsh(i) * 0.8, 1.4 + _hsh(i + 5) * 2.4, 0.55, (_hsh(i * 3) - 0.5) * 0.5, 0.35])); mist.scale.set(28, 7, 1); mist.position.set(0, 3.2, 2.4);
    f.g.userData.anim = (rise, dmg, age) => { g.position.y = -21 * (1 - _easeOut(rise)); g.rotation.z = rise < 1 ? Math.sin(age * 50) * 0.008 : Math.sin(age * 60) * 0.004 * dmg; mist.o(0.35 + (1 - rise) * 0.6); row.scale.y = Math.max(0.01, _easeOut(rise)); cr.forEach((m, i) => { m.material.opacity = _sat(dmg * 3 - i) * 0.95; }); }; return f.g;
  }
  // 【冰刺】半徑 4；anim(age, warn, life)　【冰氣】半徑 8 的霜圈；同參數
  function createXueSpikeMesh() {
    const f = _efx(), R = 4, pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 2, bias: 0 }), ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), cr = f.mesh(_gFlat(), 0x0d4c8c, 0, _texCrack()), sp = _ice(f, 'xspike', () => [[0, 0, 12, 1.15], [1.5, 0.4, 8, 0.85, 0.16, 0.05], [-1.3, 0.9, 8.6, 0.85, -0.15, 0.1], [0.2, -1.6, 7.6, 0.8, 0.02, -0.18], ..._iceRing(9, 2, 3.9, 4, 0.55, 0.45, 3)()]), fl = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 8, s: 1.5, spd: 2.6, tip: 0.8, bias: 0.4, a: 0.04, b: 0.6 }), pt = f.points(_gCloud('ball', 30), 0xeafaff, 0, 1);
    pool.scale.set(R * 2, 1, R * 2); pool.position.y = 0.26; ring.position.y = 0.36; cr.position.y = 0.3; cr.scale.set(10, 1, 10);
    f.g.userData.anim = (age, warn, life) => { const p = _sat(age / warn), t = age - warn, end = _sat((life - age) / 0.18), q = _easeOut(t / 0.09); pool.fill(0.1 + p * 0.9); pool.o((0.6 + p * 0.4) * end); _setRingR(ring, R); ring.material.opacity = t > 0 ? 0 : 1; cr.material.opacity = p * end; sp.visible = t > 0; sp.scale.set(0.7 + q * 0.3, Math.max(0.01, q * end), 0.7 + q * 0.3); fl.scale.set(4.4, 9, 4.4); fl.position.y = 4.4; fl.o(t > 0 ? _sat(1 - t * 3) : 0); pt.scale.setScalar(3 + _easeOut(t / 0.4) * 6); pt.position.y = 4; pt.material.opacity = t > 0 ? _sat(1 - t * 2.4) : 0; }; return f.g;
  }
  function createXueMistMesh() {
    const f = _efx(), R = 8, pool = _fxAdd(f, 'pool', _gFlat(), 'ice', { s: 3, bias: 0 }), seal = f.mesh(_gFlat(), 0x7ab8ff, 0, _texSeal(false)), ring = f.mesh(_gFlat(), 0x1f8fff, 0, _texRing()), W = [0, 1, 2].map((i) => _fxAdd(f, 'flame', i ? _gVase() : _gCyl(), 'ice', { p: 16 - i * 4, s: 1.5, spd: 1.4 + i * 0.5, tip: 0.8, bias: 0.45 - i * 0.08, a: 0.04, b: 0.6, rim: 0.3 })), pt = f.points(_gCloud('column', 110), 0xf4fcff, 0, 1.6), cr = _ice(f, 'xmist', _iceRing(22, 5.6, 8, 2.8, 0.6, 0.35, 2)); pool.position.y = 0.26; seal.position.y = 0.34; ring.position.y = 0.42; pool.scale.set(R * 2, 1, R * 2);
    f.g.userData.anim = (age, warn, life) => { const p = _sat(age / warn), t = age - warn, end = _sat((life - age) / 0.5), q = _easeOut(t / 0.2); pool.fill(0.1 + p * 0.9); pool.o((0.55 + p * 0.45) * end); seal.scale.set(R * 2, 1, R * 2); seal.rotation.y = age * 2; seal.material.opacity = end * (0.4 + p * 0.6); _setRingR(ring, R); ring.material.opacity = end; W.forEach((m, i) => { m.scale.set(R * (1 - i * 0.28), (9 + i * 5) * Math.max(0.01, q), R * (1 - i * 0.28)); m.position.y = m.scale.y / 2; m.rotation.y = age * (i ? 1.4 : -0.8); m.o(t > 0 ? end * 0.95 : 0); }); pt.scale.set(R, 11, R); pt.rotation.y = age * 2; pt.material.opacity = t > 0 ? end : 0; cr.visible = t > 0; cr.scale.y = Math.max(0.01, q * end); }; return f.g;
  }
  // 【冰力場】環繞玩家的單塊冰晶；anim(age, 命中閃光 0..1)
  function createXueOrbMesh() {
    const f = _efx(), g = new THREE.Group(); f.g.add(g); const m = _ice(f, 'xorb', () => [[0, 0, 0.95, 0.42], [0.16, 0.05, 0.65, 0.26, 0.35, 0.1], [-0.15, 0.1, 0.6, 0.24, -0.35, 0.15]], g), d = _ice(f, 'xorb', () => [], g); d.rotation.x = Math.PI; const gl = f.sprite(0x4ab8ff, 0.6, 2.2), tr = f.mesh(_gFlat(), 0x7fd8ff, 0.7, _texLine()); tr.rotation.y = 0; tr.scale.set(1.7, 1, 0.55); tr.position.x = -0.85;
    f.g.userData.anim = (age, hit = 0) => { g.rotation.set(Math.sin(age * 1.7) * 0.3, age * 2.4, 0); g.scale.setScalar(1 + hit * 0.7); gl.scale.setScalar(2 + hit * 4 + Math.sin(age * 5) * 0.2); gl.material.opacity = 0.5 + hit * 0.5; }; return f.g;
  }
  Object.assign(EMPRESS_FX, {
    // 冰拳連打的單次衝擊：opts.R
    xuePunch() { const f = _efx(), a = f.sprite(0xffffff, 0, 1, _texRays()), g = f.sprite(0x58b8ff, 0, 1), r = f.mesh(_gFace(), 0x9fe4ff, 0, _texRing()), deb = _fxDebris(f, 7, _iceMat(), 0.35, 11, _gChunk()); f.g.userData.anim = (p, age, el, o) => { const R = o.R || 3, q = _easeOut(p / 0.4), k = 1 - p; a.scale.set(R * 2.4 * q, R * 2.4 * q, 1); a.material.rotation = (o.rot || 0); a.material.opacity = k; g.scale.set(R * 3, R * 3, 1); g.material.opacity = k * 0.7; r.scale.setScalar(R * 2.6 * q + 0.01); r.material.opacity = k; deb(age); }; return f.g; },
    // 冰晶炸裂：opts.R（擊中、破牆、瞬移共用）
    xueBurst() { const f = _efx(), sp = _ice(f, 'xburst', _iceRing(20, 1.5, 6.5, 6, 0.9, 0.6, 7)), v = _fxAdd(f, 'flame', _gVase(), 'ice', { p: 12, s: 1.4, spd: 2.4, tip: 0.7, bias: 0.45, a: 0.03, b: 0.6 }), r = f.mesh(_gFlat(), 0xffffff, 0, _texRing()), fl = f.sprite(0x8fd8ff, 0, 10), pt = f.points(_gCloud('ball', 60), 0xeafaff, 0, 1.2), deb = _fxDebris(f, 12, _iceMat(), 0.8, 17, _gChunk()); r.position.y = 0.5; fl.position.y = 3;
      f.g.userData.anim = (p, age, el, o) => { const s = (o.R || 7) / 7, q = _easeOut(age / 0.14), e = _sat((1 - p) * 3); f.g.scale.setScalar(s); sp.scale.set(1, Math.max(0.01, q * e), 1); v.scale.set(7, 13 * q + 0.1, 7); v.position.y = v.scale.y / 2; v.o(_sat(1 - p * 1.4)); _setRingR(r, 2 + _easeOut(p) * 11); r.material.opacity = 1 - p; fl.scale.set(24, 24, 1); fl.material.opacity = _sat(1 - age * 5); pt.scale.setScalar(3 + _easeOut(p) * 9); pt.position.y = 3; pt.material.opacity = 1 - p; deb(age); }; return f.g; }
  });

  function createEmpressFx(kind) { return EMPRESS_FX[kind](); }

  // 【九尾魂燈】魂火彈：白熱核心＋藍焰光暈＋雙螺旋拖尾
  function createFoxBlueLampBoltMesh() {
    const f = _efx();
    const halo = f.sprite(0x1f8cff, 0.95, 13), inner = f.sprite(0x9cf3ff, 1, 6);
    const core = f.mesh(_gBall(), 0xffffff, 1); core.scale.setScalar(1.25);
    const tail = f.mesh(_gTaper(), 0x2b98ff, 0.85, _texFlow()); tail.rotation.x = -Math.PI * 0.5; tail.scale.set(2.1, 17, 2.1); tail.position.z = -8.5;
    const spin = new THREE.Group(); f.g.add(spin);
    for (let i = 0; i < 2; i++) {
      const h = f.mesh(_gHelix(3, 0.55, true), i ? 0xffffff : 0x59d8ff, 0.9, _texLine(), spin);
      h.scale.set(2.7, 2.7, -20); h.rotation.z = i * Math.PI;
    }
    const ring = f.sprite(0x8cf4ff, 0.7, 8, _texRing());
    f.g.userData.ring = ring;
    f.g.userData.anim = (el, i) => {
      spin.rotation.z = el * 13; const k = 1 + Math.sin(el * 31 + i * 1.7) * 0.13;
      halo.scale.set(13 * k, 13 * k, 1); inner.scale.set(6 * k, 6 * k, 1); ring.scale.set(6.5 + (el * 2.4 + i * 0.3) % 1 * 5, 6.5 + (el * 2.4 + i * 0.3) % 1 * 5, 1);
      ring.material.opacity = 0.85 * (1 - (el * 2.4 + i * 0.3) % 1);
    };
    return f.g;
  }

  // 【天光】蒼穹撕裂＋螺旋神光柱；地面亮圈＝8.5m 判定
  function createEmpressHeavenLightMesh() {
    const f = _efx();
    const sky = new THREE.Group(); sky.position.y = 95; f.g.add(sky);
    const skyRift = f.mesh(_gFlat(), 0xffffff, 0.95, _texRift(), sky), riftGold = f.mesh(_gFlat(), 0xffb52e, 0.9, _texRift(), sky), riftHalo = f.mesh(_gFlat(), 0xffd76a, 0.85, _texSeal(false), sky);
    riftHalo.position.y = 1.5; const skyGlow = f.sprite(0xffc84a, 0.5, 90, null, sky);
    const shaft = new THREE.Group(); f.g.add(shaft);
    const cyl = (r, col, op, map) => { const m = f.mesh(_gCyl(), col, op, map, shaft); m.scale.set(r, 96, r); m.position.y = 48; m.rotation.x = Math.PI; return m; };
    const core = cyl(1.7, 0xffe6a8, 0.4), mid = cyl(4.8, 0xffcf4a, 0.75, _texFlow()), outer = cyl(8.2, 0x45b8ff, 0.42, _texFlow());
    const coil = new THREE.Group(); shaft.add(coil);
    for (let i = 0; i < 2; i++) { const h = f.mesh(_gHelix(5, 0.42, false), i ? 0x66d9ff : 0xffe28a, 0.85, _texLine(), coil); h.rotation.x = -Math.PI / 2; h.rotation.z = i * Math.PI; h.scale.set(7.2, 7.2, 96); }
    const rings = [];
    for (let i = 0; i < 5; i++) rings.push({ mesh: f.mesh(_gFlat(), 0xffe28a, 0.8, _texRing(), shaft), phase: i / 5 });
    const edge = f.mesh(_gFlat(), 0xffe9a0, 1, _texRing()), pool = f.mesh(_gFlat(), 0xffc23a, 0.8, _texGlow());
    edge.position.y = 0.45; pool.position.y = 0.38; _setRingR(edge, 8.5); pool.scale.set(24, 1, 24);
    const hit = f.sprite(0xffc860, 0.45, 18), pt = f.points(_gCloud('column', 46), 0xffe28a, 0.95, 1.1); hit.position.y = 1.5;
    Object.assign(f.g.userData, { skyRift, riftHalo, core, mid, outer, rings });
    f.g.userData.anim = (el, age, life) => {
      const open = _easeOut(age / 0.45), close = _sat(life / 0.4), k = open * close, r = (0.3 + 0.7 * open) * close;
      skyRift.scale.set(20 * k + 1, 1, 74); riftGold.scale.set(34 * k + 1, 1, 84); riftHalo.scale.set(66 * k + 1, 1, 66 * k + 1); riftHalo.rotation.y = el * 0.7; skyGlow.material.opacity = 0.5 * k;
      shaft.scale.set(r + 0.001, 1, r + 0.001); coil.rotation.y = -el * 5; core.material.opacity = 0.34 + Math.sin(el * 40) * 0.08;
      rings.forEach((q) => { const t = (q.phase + 1 - (el * 0.95) % 1) % 1; q.mesh.position.y = t * 95; _setRingR(q.mesh, 8.4 + (1 - t) * 2.2); });
      edge.material.opacity = close; hit.scale.setScalar((16 + Math.sin(el * 27) * 3) * r + 0.01);
      pt.scale.set(8.5, 9 + Math.sin(el * 4) * 2, 8.5); pt.rotation.y = el * 2.2; pt.position.y = (el * 6) % 3; pt.material.opacity = 0.9 * k;
    };
    return f.g;
  }

  // 【妖燈光束】z 軸長度由 main.js 縮放，所以只使用平面環與精靈，避免被拉長變形；外層半徑＝5.2m 判定
  function createFoxBlueBeamMesh() {
    const f = _efx();
    const tube = new THREE.Group(); f.g.add(tube);
    const cyl = (r, col, op, map) => { const m = f.mesh(_gCyl(), col, op, map, tube); m.rotation.x = Math.PI * 0.5; m.position.z = 0.5; m.scale.set(r, 1, r); return m; };
    const core = cyl(1.2, 0xf2fdff, 0.95), mid = cyl(2.9, 0x3cc6ff, 0.85, _texFlow()), outer = cyl(5.2, 0x1a5cff, 0.5, _texFlow());
    const coil = new THREE.Group(); tube.add(coil);
    for (let i = 0; i < 2; i++) { const h = f.mesh(_gHelix(9, 0.5, false), i ? 0xffffff : 0x63dcff, 0.85, _texLine(), coil); h.scale.set(4.1, 4.1, 1); h.rotation.z = i * Math.PI; }
    const pulseRings = [];
    for (let r = 0; r < 7; r++) pulseRings.push({ mesh: f.mesh(_gFace(), 0x9df2ff, 0.9, _texRing(), tube), phase: r / 7 });
    const muzzleGrp = new THREE.Group(); f.g.add(muzzleGrp);
    const muzzleRing1 = f.mesh(_gFace(), 0x9df2ff, 0.95, _texSeal(false), muzzleGrp), muzzleRing2 = f.mesh(_gFace(), 0x2f7dff, 0.9, _texRing(), muzzleGrp);
    const flare = f.sprite(0x49b8ff, 1, 26), hot = f.sprite(0xffffff, 1, 10), end = f.sprite(0x49b8ff, 1, 34), endHot = f.sprite(0xffffff, 1, 14), endRing = f.sprite(0x9df2ff, 1, 20, _texRing());
    end.position.z = endHot.position.z = endRing.position.z = 1;
    Object.assign(f.g.userData, { core, mid, outer, muzzleGrp, muzzleRing1, muzzleRing2, pulseRings });
    f.g.userData.anim = (el, age, left) => {
      const on = _easeOut(age / 0.28) * _sat(left / 0.3), k = Math.max(0.02, on) * (1 + Math.sin(el * 46) * 0.05);
      tube.scale.set(k, k, 1); coil.rotation.z = el * 9;
      pulseRings.forEach((q) => { const t = (q.phase + el * 1.5) % 1; q.mesh.position.z = t; q.mesh.scale.set(10 + t * 5, 10 + t * 5, 1); q.mesh.material.opacity = 0.9 * Math.sin(t * Math.PI); });
      muzzleRing1.rotation.z = el * 3; muzzleRing2.rotation.z = -el * 5; muzzleRing1.scale.setScalar(17 * on + 0.1); muzzleRing2.scale.setScalar(13 * on + (el * 3 % 1) * 6);
      flare.scale.set(26 * k, 26 * k, 1); hot.scale.set(10 * k, 10 * k, 1); end.scale.set(34 * k, 34 * k, 1); endHot.scale.set(14 * k, 14 * k, 1);
      const w = (el * 2.6) % 1; endRing.scale.set(14 + w * 34, 14 + w * 34, 1); endRing.material.opacity = (1 - w) * on;
    };
    return f.g;
  }

  // 【爪擊】五道裂空爪痕：由細到寬撕開，尾段錯位碎散
  function createFoxBlueClawMesh() {
    const f = _efx();
    const shape = _efxG('clawShape', () => { const sh = new THREE.Shape(); sh.moveTo(-1, -0.2); sh.quadraticCurveTo(0, 0.42, 1, -0.2); sh.quadraticCurveTo(0, 0.1, -1, -0.2); return new THREE.ShapeGeometry(sh, 16); });
    const blades = [];
    for (let i = -2; i <= 2; i++) {
      const pv = new THREE.Group(); f.g.add(pv);
      const a = f.mesh(shape, 0x1c7dff, 0.95, null, pv), b = f.mesh(shape, 0x6fe4ff, 0.95, null, pv), c = f.mesh(shape, 0xffffff, 1, null, pv);
      const w = 10.5 - Math.abs(i) * 1.5; a.scale.set(w * 1.12, 7.5, 1); b.scale.set(w, 5, 1); c.scale.set(w * 0.9, 2.2, 1); b.position.z = 0.1; c.position.z = 0.2;
      blades.push({ pv, i, m: [a.material, b.material, c.material] });
    }
    const gl = f.sprite(0x1668ff, 0.45, 30), pt = f.points(_gCloud('ball', 40), 0x8feaff, 1, 1.2);
    f.g.userData.outerMat = blades[0].m[0]; f.g.userData.coreMat = blades[0].m[2];
    f.g.userData.anim = (age, life) => {
      const e = _easeOut(age / 0.16), end = _sat(life / 0.5), br = 1 - end;
      blades.forEach((b) => {
        const q = _easeOut((age - (b.i + 2) * 0.025) / 0.16);
        b.pv.scale.set(0.1 + q * 0.9 + br * 0.5, 0.15 + q * 0.85 * end, 1); b.pv.position.set(b.i * br * 4, b.i * (1.7 + br * 2.4), -Math.abs(b.i) * 0.7); b.pv.rotation.z = 0.32 + b.i * br * 0.22;
        b.m.forEach((m) => { m.opacity = end; });
      });
      gl.material.opacity = 0.45 * end; pt.scale.set(11 * e + br * 8, 7 * e + br * 8, 6); pt.position.z = -5; pt.material.opacity = end;
    };
    return f.g;
  }

  // 【混沌鐘】自天而降罩住女皇 → 三圈符文依序點亮 → 收縮蓄爆 → 多層金色音波
  function createChaosBellMesh() {
    const f = _efx();
    const bell = new THREE.Group(); f.g.add(bell);
    const bellMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xc27808, emissiveIntensity: 0.82, metalness: 0.92, roughness: 0.16, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    // 鐘形剖面以多段圓台堆疊：肩窄、腰直、口沿外擴
    const prof = [[0, 14.6], [2.2, 13.2], [6, 11.8], [12, 10.9], [17, 10], [20.5, 8.2], [23, 5], [24, 1.2]];
    const bellBody = new THREE.Group(); bell.add(bellBody);
    for (let i = 0; i < prof.length - 1; i++) {
      const [y0, r0] = prof[i], [y1, r1] = prof[i + 1];
      const m = new THREE.Mesh(_efxG(`bell${i}`, () => new THREE.CylinderGeometry(r1, r0, y1 - y0, 32, 1, true)), bellMat); m.position.y = (y0 + y1) / 2; bellBody.add(m);
    }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, m = new THREE.Mesh(_efxG('bellRib', () => new THREE.BoxGeometry(0.5, 8, 0.5)), bellMat); m.position.set(Math.cos(a) * 11.3, 10.4, Math.sin(a) * 11.3); bellBody.add(m); }
    const torus = (r) => _efxG(`bellRing${r}`, () => new THREE.TorusGeometry(r, 0.42, 8, 48));
    const bands = [[14.6, 0.6], [11.9, 6.2], [10.9, 14.5]].map(([r, y]) => { const m = f.mesh(torus(r), 0x8df4ff, 0.2, null, bell); m.rotation.x = Math.PI / 2; m.position.y = y; return m; });
    const runeBand = f.mesh(_gFlat(), 0xffdf80, 0.9, _texSeal(false)); runeBand.position.y = 0.5;
    const waveDome = f.mesh(_gBall(), 0xffc23a, 0); waveDome.position.y = 8;
    const aura = f.sprite(0xffb52e, 0.4, 60), flash = f.sprite(0xffffff, 0, 60); aura.position.y = flash.position.y = 12;
    const waves = [0, 1, 2, 3].map((i) => f.mesh(_gFlat(), i % 2 ? 0x7fe6ff : 0xffcf4a, 0, _texRing()));
    const pt = f.points(_gCloud('ring', 90), 0xffe28a, 0, 2.4);
    f.g.userData.mats.push(bellMat);
    Object.assign(f.g.userData, { bellBody, runeBand, waveDome });
    // charge：0..1 蓄力；blast：0..1 爆發（尚未爆發傳 -1）
    f.g.userData.anim = (el, charge, blast) => {
      if (blast < 0) {
        const drop = _easeOut(charge / 0.34, 2), sq = charge > 0.8 ? (charge - 0.8) / 0.2 : 0;
        bell.visible = true; bell.position.y = (1 - drop) * 62; bell.scale.set(1 - sq * 0.16, 1 - sq * 0.08, 1 - sq * 0.16); bellBody.rotation.y = el * 1.6 + sq * 2;
        bellMat.opacity = 0.35 + drop * 0.5; bellMat.emissiveIntensity = 0.6 + charge * 0.4 + sq * 0.7;
        bands.forEach((b, i) => { b.material.opacity = charge > 0.34 + i * 0.16 ? 1 : 0.15; });
        runeBand.scale.set(46 * drop + 1, 1, 46 * drop + 1); runeBand.rotation.y = -el * 1.5; runeBand.material.opacity = drop * 0.9;
        waveDome.scale.setScalar(20 - sq * 6); waveDome.material.opacity = sq * 0.2; aura.material.opacity = 0.25 + charge * 0.4; aura.scale.setScalar(60 - sq * 18);
        flash.material.opacity = sq * sq * 0.8; flash.scale.setScalar(40 - sq * 16); waves.forEach((w) => { w.material.opacity = 0; }); pt.material.opacity = 0;
      } else {
        const e = _easeOut(blast, 2), k = 1 - blast;
        bell.position.y = 0; bell.visible = blast < 0.55; bell.scale.setScalar(1 + blast * 0.35); bellMat.opacity = _sat(1 - blast / 0.5) * 0.85;
        bands.forEach((b) => { b.material.opacity = k; });
        waveDome.scale.setScalar(16 + e * 230); waveDome.material.opacity = k * k * 0.12; runeBand.scale.set(46 + e * 260, 1, 46 + e * 260); runeBand.material.opacity = k * 0.8;
        aura.scale.setScalar(60 + e * 110); aura.material.opacity = k * 0.8; flash.scale.setScalar(70 + e * 90); flash.material.opacity = _sat(1 - blast * 3.4);
        waves.forEach((w, i) => { const q = _sat((blast - i * 0.12) / 0.62); w.position.y = 0.6 + i * 3.2; _setRingR(w, 14 + _easeOut(q, 2) * 250); w.material.opacity = q > 0 ? 1 - q : 0; });
        pt.scale.set(14 + e * 170, 40 * e + 1, 14 + e * 170); pt.material.opacity = k;
      }
    };
    return f.g;
  }

  // 🌟 【幻日墮落】300×300m 幻日：沸騰本體＋發光日冕＋旋轉光芒＋星軌神環＋墜落火尾
  function createIllusionSunMesh(radius = 150.0) {
    const f = _efx(), grp = f.g, s = radius / 150.0, surfTex = _getEmpressSunSurfTex();
    const photosphere = new THREE.Mesh(_gBall(), new THREE.MeshBasicMaterial({ map: surfTex, color: 0xffe9a0, fog: false }));
    photosphere.scale.setScalar(150 * s); grp.add(photosphere); grp.userData.mats.push(photosphere.material);
    const corona = f.sprite(0xff8a1c, 0.95, 620 * s), halo = f.sprite(0xffd870, 0.7, 460 * s), rays = f.sprite(0xffb640, 0.75, 780 * s, _texRays()), rays2 = f.sprite(0xff6a14, 0.6, 660 * s, _texRays());
    const skin = f.mesh(_gBall(), 0xffa428, 0.55, _texFlow()); skin.scale.setScalar(154 * s);
    const ring = (r, w, col, op) => f.mesh(_efxG(`sunRing${r}`, () => new THREE.TorusGeometry(r, w, 8, 72)), col, op);
    const ring1 = ring(186, 2.6, 0xfff0a8, 0.9), ring2 = ring(212, 2.0, 0xff981c, 0.85), ring3 = ring(236, 1.6, 0x4fc8ff, 0.8);
    [ring1, ring2, ring3].forEach((r) => r.scale.setScalar(s));
    const flaresGrp = new THREE.Group(); grp.add(flaresGrp);
    const fg = _efxG('sunFlare', () => new THREE.TorusGeometry(32, 1.3, 6, 28, Math.PI));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, y = (i % 3 - 1) * 0.42, k = Math.sqrt(1 - y * y), fl = f.mesh(fg, i % 2 ? 0xffc23a : 0xff7a1c, 0.8, null, flaresGrp);
      fl.position.set(Math.cos(a) * 148 * s * k, y * 148 * s, Math.sin(a) * 148 * s * k); fl.rotation.y = -a + Math.PI * 0.5; fl.scale.setScalar(s * (0.8 + (i % 4) * 0.22));
    }
    const wake = f.mesh(_gTaper(), 0xff8a1c, 0.6, _texFlow()); wake.scale.set(146 * s, 330 * s, 146 * s); wake.position.y = 175 * s;
    Object.assign(grp.userData, { photosphere, corona, ring1, ring2, ring3, flaresGrp, surfTex });
    grp.userData.anim = (el, p) => {
      photosphere.rotation.set(el * 0.16, el * 0.48, 0); skin.rotation.y = -el * 0.6; flaresGrp.rotation.y = -el * 0.35;
      ring1.rotation.set(1.2, 0, el * 0.85); ring2.rotation.set(Math.PI * 0.42, 0.5 - el * 0.72, 0); ring3.rotation.set(-Math.PI * 0.38 + el * 0.65, 0, 0.7);
      const b = 1 + Math.sin(el * 7) * 0.04 + p * 0.12; corona.scale.set(620 * s * b, 620 * s * b, 1); halo.scale.set(460 * s * b, 460 * s * b, 1);
      rays.material.rotation = el * 0.12; rays2.material.rotation = -el * 0.19; wake.material.opacity = 0.25 + p * 0.5; wake.rotation.y = el * 0.9;
    };
    return grp;
  }

  // 【幻日墮落】預警：外圈固定＝判定邊界；內圈分四段收緊；裂紋隨墜落蔓延
  function createIllusionSunWarnMesh(size = 300.0) {
    const f = _efx(), grp = f.g;
    const disc = new THREE.Mesh(_gFlat(), new THREE.MeshBasicMaterial({ map: _getEmpressSunWarnTex(), transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    disc.scale.set(size, 1, size); disc.position.y = 0.35; grp.add(disc); grp.userData.mats.push(disc.material);
    const edge = f.mesh(_gFlat(), 0xffe07a, 1, _texRing()), innerCountdown = f.mesh(_gFlat(), 0xffffff, 1, _texRing()), crack = f.mesh(_gFlat(), 0xff7a1c, 0, _texCrack()), glow = f.mesh(_gFlat(), 0xff9a2a, 0, _texGlow());
    const skyPillar = f.mesh(_gTaper(), 0xffc23a, 0.35, _texFlow()); skyPillar.scale.set(size * 0.13, 440, size * 0.13); skyPillar.position.y = 220;
    edge.position.y = 0.6; innerCountdown.position.y = 0.65; crack.position.y = 0.5; glow.position.y = 0.45; _setRingR(edge, size / 2); glow.scale.set(size, 1, size);
    Object.assign(grp.userData, { disc, innerCountdown, skyPillar });
    grp.userData.anim = (el, p) => {
      const q = p * 4, st = Math.floor(q), step = Math.min(1, (st + _easeOut((q - st) / 0.35)) / 4);
      disc.rotation.y = el * 0.55; _setRingR(innerCountdown, size * 0.5 * Math.max(0.04, 1 - step));
      edge.material.opacity = 0.7 + 0.3 * Math.sin(el * (6 + p * 22)); const c = size * (0.25 + 0.75 * step); crack.scale.set(c, 1, c); crack.material.opacity = 0.3 + step * 0.7; glow.material.opacity = p * p * 0.8;
      skyPillar.rotation.y = el; skyPillar.material.opacity = 0.35 * (1 - p * 0.6);
    };
    return grp;
  }

  // 🌟 【幻日墮落】爆炸：白光一瞬 → 火球與衝擊波 → 火柱、餘燼、灼地裂紋
  function createIllusionSunExplosionMesh(scale = 1.0) {
    const f = _efx(), grp = f.g, s = scale;
    const flash = f.sprite(0xffffff, 1, 420 * s), bloom = f.sprite(0xffa630, 1, 500 * s), rays = f.sprite(0xffd870, 1, 520 * s, _texRays());
    const core = f.mesh(_gBall(), 0xfff2c0, 0.9), dome = f.mesh(_gBall(), 0xff7a18, 0.6, _texFlow()), pillar = f.mesh(_gTaper(), 0xffa62a, 0.9, _texFlow()), pillarIn = f.mesh(_gTaper(), 0xfff0b0, 0.8, _texFlow());
    const rings = [];
    for (let i = 0; i < 5; i++) { const r = f.mesh(_gFlat(), [0xfff0b0, 0xff7a1c, 0x55c8ff][i % 3], 0.9, _texRing()); r.position.y = (1 + i * 9) * s; rings.push(r); }
    const crack = f.mesh(_gFlat(), 0xff8a22, 1, _texCrack()), ground = f.mesh(_gFlat(), 0xff6a10, 0.8, _texGlow()); crack.position.y = 0.55; ground.position.y = 0.5;
    const sparks = f.points(_gCloud('ball', 150), 0xffd870, 1, 5 * s), embers = f.points(_gCloud('column', 130), 0xff9a30, 1, 3.4 * s);
    bloom.position.y = rays.position.y = flash.position.y = 40 * s;
    Object.assign(grp.userData, { core, dome, pillar, rings, disposeMats: grp.userData.mats });
    grp.userData.anim = (p, el) => {
      const t = _sat((p - 0.035) / 0.965), e = _easeOut(t, 2.5), k = 1 - t, on = p > 0.035 ? 1 : 0;
      flash.material.opacity = _sat(1 - p / 0.13); flash.scale.setScalar((300 + p * 2200) * s);
      bloom.material.opacity = k * k; bloom.scale.setScalar((260 + e * 260) * s); rays.material.opacity = on * k * k * 0.9; rays.material.rotation = el * 0.3; rays.scale.setScalar((260 + e * 380) * s);
      core.scale.setScalar((16 + e * 62) * s); core.material.opacity = on * _sat(1 - t / 0.4) * 0.9; dome.scale.setScalar((30 + e * 135) * s); dome.material.opacity = on * k * k * 0.75; dome.rotation.y = el;
      const h = _easeOut(t / 0.35), th = _sat((1 - t) / 0.6); pillar.scale.set(62 * s * th + 0.1, 400 * s * h + 1, 62 * s * th + 0.1); pillar.position.y = 200 * s * h; pillar.material.opacity = on * th * 0.9; pillar.rotation.y = el * 2.2;
      pillarIn.scale.set(28 * s * th + 0.1, 430 * s * h + 1, 28 * s * th + 0.1); pillarIn.position.y = 215 * s * h; pillarIn.material.opacity = on * th; pillarIn.rotation.y = -el * 3;
      rings.forEach((r, i) => { const q = _sat((t - i * 0.07) / 0.6); _setRingR(r, (20 + _easeOut(q, 2) * (190 - i * 18)) * s); r.material.opacity = q > 0 ? 1 - q : 0; });
      crack.scale.set(205 * s, 1, 205 * s); crack.material.opacity = on * _sat(k * 1.6); ground.scale.set(260 * s, 1, 260 * s); ground.material.opacity = k * 0.8;
      sparks.scale.set(e * 170 * s, (e * 110 - t * t * 55) * s + 1, e * 170 * s); sparks.material.opacity = on * k; embers.scale.set(105 * s, (15 + t * 120) * s, 105 * s); embers.rotation.y = el * 0.25; embers.material.opacity = on * _sat(t * 6) * k;
    };
    return grp;
  }

  // ✨ 【玩家光能力：光・光噴射】（朝滑鼠位置持續噴射的璀璨聖光洪流！）

  return {
    createPlayerMesh,
    updatePlayerEquipmentVisuals,
    animatePlayer,
    createPlayerWolfMesh,
    createBloodWolfGodMesh,
    animateBloodWolfGod,
    createWolfGodAvatarMesh,
    createRiverTurtleMesh,
    animateRiverTurtle,
    createGiantTurtleBossMesh,
    animateGiantTurtleBoss,
    createAncientWaterSoulMesh,
    createWaterGodStandMesh,
    createWatermanMesh,
    animateWaterman,
    createTridentProjectileMesh,
    createWaterKingBossMesh,
    animateWaterKingBoss,
    createQingyunDiscipleMesh,
    animateQingyunDisciple,
    createZhaoWujiMesh,
    animateZhaoWuji,
    createColossalSpiritSwordMesh,
    createHeavenSplittingSwordMesh,
    createNamelessSoulMesh,
    animateNamelessSoul,
    createSwordGodStatueMesh,
    createGangThugMesh,
    animateThug,
    createStreetPunkMesh,
    createRisenCorpseMesh,
    createAllyZombieMesh,
    animateCorpse,
    createBossScarLiuMesh,
    animateBoss,
    createCorpseDaoistMesh,
    animateCorpseDaoist,
    createWolfMesh,
    animateWolf,
    createBloodWolfKingMesh,
    animateBloodWolfKing,
    createCitizenMesh,
    animateCitizen,
    createBlackMarketThugMesh,
    createThousandFacesMesh,
    animateThousandFaces,
    createPoisonWidowMesh,
    animatePoisonWidow,
    createCh2WolfMesh,
    createWaterGhostMesh,
    createHeroBuddhaPalmMesh, createHeroBuddhaGhostMesh, createHeroBuddhaWarnMesh, createHeroBuddhaWarnBossMesh,
    createArrayElderMesh,
    animateArrayElder,
    createPanguAxeMesh,
    createSeaMonsterMesh,
    createGateGolemMesh,
    animateGateGolem,
    createSecondElderMesh,
    animateSecondElder,
    createFirstElderMesh,
    animateFirstElder,
    createSectMasterMesh,
    animateSectMaster,
    createSwordCannonMesh,
    createMovingSwordPillarMesh,
    createFallingFireArrowMesh,
    createFireArrayDiscMesh,
    createFireballProjMesh,
    createGroundFirePatchMesh,
    createMovingFirePillarMesh,
    createEarthfireMeteorMesh,
    updateFireTextures,
    createHellHandMesh,
    createWoodSpikeMesh,
    createSwordArrayDiscMesh,
    createFlyingSpiritSwordMesh,
    createCrescentSwordQiMesh,
    createSealQiOrbMesh,
    createWoodPillarMesh,
    createIronPalmBossMesh,
    animateIronPalmBoss,
    createGiantScorpionMesh,
    animateGiantScorpion,
    createDesertOutlawNpcMesh,
    animateDesertOutlawNpc,
    createSandTornadoMesh,
    createSandHoleMesh,
    createSandGangThugMesh,
    animateSandGangThug,
    createBerserkApeMesh,
    animateBerserkApe,
    createApeLeapWarnMesh,
    createApeCraterImpactMesh,
    createApeSpinCrescentMesh,
    createVajraQuakeRingMesh,
    createApeSandstormVfxMesh,
    createApeGrabClawVfx,
    createRedScorpionBossMesh,
    animateRedScorpionBoss,
    createSandBladeProjMesh,
    createGroundSandSaberMesh,
    createDesertCageMesh,
    createDesertSoftenVfxMesh,
    createGiantSandwormMesh,
    createSandwormKingMesh,
    createSandwormSandBeamMesh,
    createFrostSlashMesh, createFrostBlockMesh, createFrostSwordMesh, createFrostIcicleMesh, createFrostDragonMesh, createFrostWallMesh, createFrostPrisonMesh, createFrostGlacierMesh, createFrostRayMesh, createFrostRayHitMesh, createFrostDomeMesh,
    createWormCraterMesh, createWormTailWarnMesh, createWormLaneMesh, createWormSandTorrentMesh, createWormSandImpactMesh, createWormTwisterMesh,
    createPlayerSummonSandwormMesh,
    createDesertPriestGuardMesh,
    createGarudaPriestMesh,
    createWindGaleVfxMesh,
    createLengWushuangMesh,
    createTaiyiFrostPortalMesh,
    createIceAgeSheetMesh,
    createIceDragonMesh,
    createGiantIceBlockMesh,
    createGiantIceBlockExplosionMesh,
    createIceSwordProjMesh,
    createFrostBeamMesh,
    createFrostGaleWallMesh,
    createIceSpikeMesh,
    createPlayerIceFreezeBlockMesh,
    createSwampMinorDemonMesh,
    createSwampDragonBossMesh,
    createSwampBreathWarnMesh,
    createSwampBreathOrbMesh,
    createSwampBreathExplosionMesh,
    createSwampSwordQiMesh,
    createSwampLungeConeMesh,
    createSwampCleaveWaveMesh,
    createSwampFlamePillarMesh,
    createGoldGodBossMesh,
    createGoldSpikeProjMesh,
    createGoldGroundSpikeMesh,
    createGoldWallPanelMesh,
    createGoldColossalBlockMesh,
    createGoldWaistSlashMesh,
    createGoldIronArrayCageMesh,
    createGoldPhantomFistMesh,
    createGoldBlockWarnMesh,
    createGoldDreamDomeMesh,
    createYaozuTreantMesh,
    createTreantVineBindMesh,
    createGoldBootsTileMesh,
    createLaolaoBossMesh,
    createLaolaoGhostHandMesh,
    createLaolaoBloodVineMesh,
    createLaolaoBloodLeafZoneMesh,
    createLaolaoSoulSiphonBeamMesh,
    createLaolaoDecoyMesh,
    createNightmareShadowSilhouetteMesh,
    createPlayerThousandHandsPrisonMesh,
    createRocKingBossMesh,
    createRocFallingFeatherMesh,
    createRocTimeClockRingMesh,
    createRocSolarBeamMesh,
    createRocBeamImpactMesh,
    createRocGaleWaveMesh,
    animateRocGaleWaveMesh,
    createRocSonicConeMesh,
    createRocDashLineMesh,
    createRocDiveReticleMesh,
    createRocExtremeWarnMesh,
    createRocClawSlashMesh,
    createLavaGolemMobMesh,
    createLavaBehemothBossMesh,
    createLavaFloorVentMesh,
    createLavaMeteorMesh,
    createLavaMeteorWarnMesh,
    createLavaMeteorExplosionMesh,
    createGrandEruptionPillarMesh,
    createLavaHeavenFirePillarMesh,
    createLavaHomingFireballMesh,
    createLavaBreathMesh,
    createLavaBreathImpactMesh,
    tickBossFx,
    createPendantChestFireBeamMesh,
    createPhoenixRebirthVfxMesh,
    createNineTailEmpressBossMesh,
    createEmpressFx,
    createHeroMeteorWarnMesh,
    createHeroMeteorMesh,
    createHeroHeavenlyFireMesh,
    createHeroSkyPillarMesh,
    createHeroFireBeamMesh,
    createHeroLightBeamMesh,
    createHeroTwinFireMesh,
    createHeroLightWingsMesh,
    createHeroGaleMesh,
    createHeroAxeWarnMesh,
    createHeroPanguAxeMesh,
    createHeroWormMawMesh,
    createIceMammothMesh,
    createMammothKingMesh,
    createOrcaMesh,
    createMammothBreathMesh,
    createMammothIceAgeMesh,
    createAntarcticHoleMesh,
    createSnowWitchMesh,
    createXueFistMesh,
    createXueHandMesh,
    createXueGodMesh,
    createXueGodFistMesh,
    createXueTornadoMesh,
    createXueRampartMesh,
    createXueSpikeMesh,
    createXueMistMesh,
    createXueOrbMesh,
    createEmpressCosmosDome,
    createEmpressSpirit,
    tickEmpressFxTextures,
    createFoxBlueLampBoltMesh,
    createEmpressHeavenLightMesh,
    createFoxBlueBeamMesh,
    createFoxBlueClawMesh,
    createChaosBellMesh,
    createIllusionSunMesh,
    createIllusionSunWarnMesh,
    createIllusionSunExplosionMesh,
    createSmallSandwormMesh,
    animateSmallSandworm,
    createLootOrbMesh
  };
})();
