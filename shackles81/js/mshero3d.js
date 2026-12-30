// 第二部【天外魔神】的人形 Boss：共用骨架與動作庫、大型兵器的雕塑零件。各魔神的外觀在自己的檔案（can3d.js 等）。
(() => {
  const E = window.Entities3D, SG = window.Shengdi3D; if (!E || !E._kit || !SG || !window.MS3D) return;
  const K = E._kit, X = K.fx2, G = K._efxG, PI = Math.PI, TAU = PI * 2, { sat, ss, hs, lerp, tone } = X, { rigHuman } = SG.kit, G3 = () => new THREE.Group(), LB = () => K._loftBuilder(0.01);
  const rot = (o, x, y, z) => { if (o) o.rotation.set(x, y, z); };

  // ── 兵器零件：沿 +z 長出去，握點在原點 ──
  // 寬刃刀：L 長、W 寬、cv 彎度、th 厚；c 刃、c1 刀身、c2 刀背；nk 缺口數；rib 血槽發光色（寫進 g）
  function saber(b, o, g) {
    const { L = 1.2, W = 0.16, cv = 0.14, th = 0.02, c = 0x9a8a84, c1 = 0x3a2c2c, c2 = 0x1c1414, nk = 0, z0 = 0.1, hook = 0.05 } = o, wd = (u) => W * (0.52 + 0.62 * ss(0.05, 0.62, u)) * (u > 0.84 ? 1 - Math.pow((u - 0.84) / 0.16, 1.6) * 0.96 : 1), cy = (u) => cv * u * u - cv * 0.15;
    b.surf(48, 12, (u, v) => { const a = v * TAU, q = Math.cos(a), w = wd(u), n = nk && q < -0.75 ? hs(Math.floor(u * nk * 3), 7) > 0.62 ? 0.18 * hs(Math.floor(u * nk * 3), 9) : 0 : 0, x = Math.sin(a) * th * (0.35 + 0.65 * (1 - Math.abs(q))) * (1 - 0.6 * ss(0.8, 1, u)); return [x, cy(u) + (q < 0 ? q * w * (0.66 - n) : q * w * 0.34), z0 + u * L + (q < 0 ? -q * w * 0.18 * ss(0.8, 1, u) : 0), q < -0.72 ? c : q > 0.55 ? c2 : c1, q < -0.62 ? 1 : 0]; });
    if (hook) for (let i = 0; i < 4; i++) { const u = 0.28 + i * 0.16; b.tuft([0, cy(u) + wd(u) * 0.3, z0 + u * L], [0, cy(u) + wd(u) * 0.34 + hook, z0 + u * L - hook * 1.3], th * 0.8, c2, c); }
    if (g) g.surf(30, 2, (u, v) => [th * 0.62 * (v ? 1 : -1), cy(0.08 + u * 0.72) + W * 0.02, z0 + (0.08 + u * 0.72) * L + (hs(Math.round(u * 30), 2) - 0.5) * 0.01, o.glow || 0xff3a20]);
  }
  // 雙刃巨劍：L、W、th
  function great(b, o, g) {
    const { L = 1.3, W = 0.11, th = 0.022, c = 0xb0b8c8, c1 = 0x5a6478, z0 = 0.1, tip = 0.14 } = o; b.surf(36, 8, (u, v) => { const a = v * TAU, q = Math.cos(a), w = W * (u > 1 - tip ? 1 - (u - 1 + tip) / tip : 1) * (1 + 0.06 * Math.sin(u * 9)); return [Math.sin(a) * th * (1 - Math.abs(q) * 0.8), q * w * 0.5, z0 + u * L, Math.abs(q) > 0.8 ? c : c1, Math.abs(q) > 0.7 ? 1 : 0]; }); if (g) g.surf(24, 2, (u, v) => [th * 0.95 * (v ? 1 : -1), (hs(Math.round(u * 24), 5) - 0.5) * W * 0.06, z0 + 0.06 + u * L * 0.74, o.glow || 0x90b0ff]);
  }
  const hilt = (b, m, L = 0.24, r = 0.016, c = 0x2a1812, tr = 0x8a6a30) => { b.loft([[0, 0, -L, r, r, c], [0, 0, 0.1, r * 1.05, r * 1.05, c]], { seg: 9, sub: 7, lobes: 6, amp: 0.12 }); m.orb(0, 0, -L - r, r * 1.7, r * 1.7, r * 1.9, tr, 10); m.ring(0, 0, 0.1, [1, 0, 0], [0, 1, 0], r * 2.4, r * 0.8, tr, { n: 18, seg: 7 }); };

  // ── 動作庫：sx＝兵器在手中的俯仰（0 與前臂垂直、1.5 一直線）、sy 左右 ──
  const POSE = {
    idle: { aL: [0.12, 0, -0.2], aR: [-0.1, 0, 0.3], eL: -0.4, eR: -0.35, sx: 0.95 },
    guard: { by: 0.35, aL: [-0.75, 0, 0.25], aR: [-0.85, 0, -0.15], eL: -1.1, eR: -0.95, sx: 0.6 },
    run: { px: 0.32, aL: [0.5, 0, -0.35], aR: [0.6, 0, 0.45], eL: -0.7, eR: -0.2, sx: 1.2 },
    high: { px: -0.16, aL: [-2.7, 0, 0.3], aR: [-2.85, 0, -0.22], eL: -0.35, eR: -0.15, sx: 1.42, hx: -0.2 },
    chop: { px: 0.5, aL: [-0.8, 0, -0.1], aR: [-0.65, 0, 0.05], eL: -0.15, eR: -0.05, sx: 1.15, hx: 0.1 },
    wind: { by: -1.0, px: 0.1, aL: [-0.9, 0, -0.5], aR: [-1.1, 0, 1.05], eL: -0.6, eR: -0.45, sx: 1.35 },
    sweep: { by: 1.05, px: 0.24, aL: [0.35, 0, -0.85], aR: [-1.4, 0, -0.8], eL: -0.4, eR: -0.05, sx: 1.48 },
    windL: { by: 1.05, px: 0.1, aL: [-0.5, 0, -0.35], aR: [-1.35, 0, -0.95], eL: -0.5, eR: -0.75, sx: 1.3 },
    sweepL: { by: -1.0, px: 0.22, aL: [0.4, 0, -0.7], aR: [-1.35, 0, 1.1], eL: -0.4, eR: -0.05, sx: 1.48 },
    draw: { by: 0.85, px: 0.45, aL: [-0.3, 0, 0.1], aR: [-0.75, 0, -0.75], eL: -0.7, eR: -1.0, sx: 0.4, dip: 0.12 },
    thrust: { by: -0.6, px: 0.38, aL: [0.85, 0, -0.5], aR: [-1.45, 0, 0.12], eL: -0.4, eR: 0, sx: 1.5 },
    pull: { by: 0.7, px: 0.1, aL: [-1.35, 0, 0.0], aR: [0.35, 0, 0.35], eL: -0.1, eR: -1.6, sx: 1.4 },
    leap: { px: 0.25, aL: [-2.4, 0, -0.35], aR: [-2.7, 0, 0.1], eL: -0.6, eR: -0.6, sx: 1.2, hx: -0.1, tuck: 0.9 },
    slam: { px: 0.72, aL: [-1.0, 0, -0.15], aR: [-1.0, 0, 0.15], eL: -0.1, eR: -0.1, sx: 1.3, hx: -0.3, dip: 0.24 },
    roar: { px: -0.24, aL: [-0.35, 0, -1.05], aR: [-0.35, 0, 1.05], eL: -0.85, eR: -0.85, sx: 0.8, hx: -0.42 },
    cast: { px: 0.05, by: 0.2, aL: [-1.5, 0, -0.1], aR: [0.25, 0, 0.45], eL: -0.1, eR: -0.4, sx: 1.0 },
    cast2: { px: -0.06, aL: [-1.35, 0, -0.45], aR: [-1.35, 0, 0.45], eL: -0.35, eR: -0.35, sx: 1.2, hx: -0.08 },
    call: { px: -0.12, by: 0.25, aL: [-2.65, 0, 0.12], aR: [0.12, 0, 0.35], eL: -0.2, eR: -0.3, sx: 1.0, hx: -0.28 },
    call2: { px: -0.2, aL: [-2.6, 0, -0.45], aR: [-2.6, 0, 0.45], eL: -0.25, eR: -0.25, sx: 1.4, hx: -0.4 },
    sky: { px: -0.12, aL: [0.3, 0, -0.5], aR: [-2.95, 0, 0.05], eL: -0.5, eR: 0, sx: 1.5, hx: -0.3 },
    clawR: { by: -0.95, px: 0.12, aL: [0.1, 0, -0.5], aR: [-2.1, 0, 0.75], eL: -0.7, eR: -0.7, sx: 1 }, clawR2: { by: 0.95, px: 0.42, aL: [0.4, 0, -0.6], aR: [-1.0, 0, -0.65], eL: -0.7, eR: -0.1, sx: 1 },
    clawL: { by: 0.95, px: 0.12, aL: [-2.1, 0, -0.75], aR: [0.1, 0, 0.5], eL: -0.7, eR: -0.7, sx: 1 }, clawL2: { by: -0.95, px: 0.42, aL: [-1.0, 0, 0.65], aR: [0.4, 0, 0.6], eL: -0.1, eR: -0.7, sx: 1 },
    float: { px: 0.04, aL: [0.15, 0, -0.55], aR: [0.15, 0, 0.55], eL: -0.35, eR: -0.35, sx: 1.0 },
    lotus: { px: 0.02, aL: [-0.55, 0, 0.15], aR: [-0.55, 0, -0.15], eL: -1.45, eR: -1.45, sx: 0.4, hx: 0.12 },
    kneel: { px: 0.42, aL: [-0.35, 0, -0.1], aR: [-1.1, 0, 0.15], eL: -0.5, eR: -0.35, sx: 1.5, hx: 0.42 },
    limp: { px: 0.6, aL: [-0.5, 0, -0.1], aR: [-0.5, 0, 0.1], eL: -0.1, eR: -0.1, sx: 0.9, hx: 0.6 }
  };
  const KEYS = ['by', 'px', 'eL', 'eR', 'hx', 'sx', 'sy', 'dip', 'tuck', 'bz'];

  // 動作：md 要有 body、head、armL/R、elbowL/R、legL/R{hip,knee}
  function poser(md, S, hand, x = {}) {
    const P0 = Object.assign({}, POSE, x.poses || {}), J = { by: 0, px: 0, eL: 0, eR: 0, hx: 0, sx: 0, sy: 0, dip: 0, tuck: 0, bz: 0, aL: [0, 0, 0], aR: [0, 0, 0], k: 0 };
    md.pose = (q) => {
      const P = P0[q.p || 'idle'] || P0.idle, k = q.snap ? 1 : 1 - Math.exp(-(q.dt || 0.016) * (q.v || 10)), t = q.t || 0; KEYS.forEach((n) => { J[n] += ((P[n] || 0) - J[n]) * k; }); ['aL', 'aR'].forEach((n) => { for (let i = 0; i < 3; i++) J[n][i] += (P[n][i] - J[n][i]) * k; }); J.k += ((q.run || 0) - J.k) * Math.min(1, (q.dt || 0.016) * 8);
      const br = Math.sin(t * 1.5) * 0.03, kn = q.kneel || 0, ph = q.ph === undefined ? t * 8 : q.ph, rn = Math.sin(ph) * 0.8 * J.k, dn = (J.dip + kn * 0.38) * S, fly = q.fly || 0;
      rot(md.body, J.px + br * 0.4 + J.k * 0.14 + (q.lean || 0), J.by, J.bz); rot(md.armL, J.aL[0] + br - rn * 0.35, J.aL[1], J.aL[2]); rot(md.armR, J.aR[0] - br + rn * 0.2, J.aR[1], J.aR[2]); rot(md.elbowL, J.eL, 0, 0); rot(md.elbowR, J.eR, 0, 0); rot(md.head, J.hx - J.px * 0.5, -J.by * 0.6, 0); if (hand) { hand.rotation.set(J.sx, J.sy, 0); hand.visible = !q.noSword; }
      [[md.legL, 1], [md.legR, 0]].forEach(([l, s]) => { const h = l.hip, dg = J.dip * 2.2; if (h.userData.y0 === undefined) h.userData.y0 = h.position.y; h.rotation.x = -kn * (s ? 1.4 : 0.1) + (s ? rn : -rn) - 0.05 - J.px * 0.22 - dg - J.tuck * (s ? 1.1 : 0.5); l.knee.rotation.x = kn * (s ? 1.5 : 1.7) + Math.max(0, s ? -Math.cos(ph) : Math.cos(ph)) * 0.9 * J.k + 0.08 + dg * 1.8 + J.tuck * 1.4; h.position.y = h.userData.y0 - dn + fly; }); md.body.position.y = -dn + fly + Math.abs(Math.cos(ph)) * 0.03 * S * J.k;
      if (x.tick) x.tick(md, q, t);
    }; return md;
  }
  // hero(名稱, 身高倍率, 外觀參數, { wp:(b,m,g) 兵器, wm 兵器材質, body/head/armL/armR/foL/foR/thL/thR/shL/shR:(b,m,g) 加裝零件, poses,
  //   ch 布皮髮材質、ar 盔甲材質、wa 兵器材質（三個都走 mschar3d 的新材質；有 ch 才啟用高面數）、mats 直接指定、more:[[關節, 名稱, (b), 材質]] })
  function hero(key, S, o, x = {}) {
    const M = window.MS3D, hi = (x.ch || x.mats) && M.charMat; if (hi) o = Object.assign({}, o, { mats: Object.assign({ q: x.q || (X.MOB ? 0.6 : 1.3), g: M.glowMat() }, x.ch ? { b: M.charMat(Object.assign({ S }, x.ch)) } : {}, { m: M.armorMat(Object.assign({ S }, x.ar || {})) }, x.mats || {}) });
    const md = rigHuman(key, Object.assign({ S, gripL: false, gripR: true }, o)), hand = G3(), hL = G3(); hand.position.set(0, -0.32 * S, 0.02 * S); hand.rotation.order = 'YXZ'; hL.position.set(0, -0.32 * S, 0.02 * S); md.elbowR.add(hand); md.elbowL.add(hL); md.hand = hand; md.handL = hL; md.S = S;
    const F = md._fig, put = (o2, p, fn) => { if (F && fn) F.R.put(o2, F.P(p, fn)); }; put(md.body, 'xb', x.body); put(md.head, 'xh', x.head); put(md.armL, 'xal', x.armL); put(md.armR, 'xar', x.armR); put(md.elbowL, 'xfl', x.foL); put(md.elbowR, 'xfr', x.foR); put(md.legL.hip, 'xtl', x.thL); put(md.legR.hip, 'xtr', x.thR); put(md.legL.knee, 'xsl', x.shL); put(md.legR.knee, 'xsr', x.shR);
    if (F && x.more) x.more.forEach(([j, p, fn, mt, flat]) => { const o2 = j.split('.').reduce((q, k) => q[k], md), geo = fn.length ? G('msmore_' + key + p, () => { const q = F.P(p, fn).b; if (!flat || !q.toNonIndexed) return q; const n = q.toNonIndexed(); n.computeVertexNormals(); return n; }) : fn(), q = F.R.rel(o2); if (!geo) return; const me = new THREE.Mesh(geo, mt); me.scale.setScalar(S / q.s); me.position.set(-q.x / q.s, -q.y / q.s, -q.z / q.s); me.castShadow = me.receiveShadow = true; o2.add(me); (md.more = md.more || {})[p] = me; });
    const wa = hi && x.wa; if (x.wp) md.weapon = arms(key, x.wp, x.wm, S, hand, wa); if (x.wpL) md.weaponL = arms(key + 'L', x.wpL, x.wm, S, hL, wa);
    poser(md, S, hand, x); md.pose({ t: 0, snap: 1 }); return md;
  }
  // 兵器：回傳群組，尺寸跟著 S
  const WM = { metal: 0.8, rough: 0.34, ns: 12, bump: 0.005, vary: 0.32, env: 0.55, rim: 0.7, rimC: 0xffb0a0, ei: 0.35 };
  function arms(key, fn, wm, S, parent, wa) {
    const g = G3(), F3 = window.Figures3D, TB = () => (wa ? F3.tagged(X.MOB ? 0.7 : 1.3, 0.001) : LB()), geo = G('mswp_' + key + (wa ? 'h' : ''), () => { const b = TB(), m = TB(), gl = TB(); fn(b, m, gl); return { b: b.build(), m: m.build(), g: gl.build() }; }), A = wa ? window.MS3D.armorMat(Object.assign({ S }, wa)) : K._sculptMat(Object.assign({}, WM, wm || {})), GL = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }); [[geo.b, A], [geo.m, A], [geo.g, GL]].forEach(([q, mt]) => { const p = q && q.attributes && q.attributes.position; if (!q || (p && p.count === 0)) return; const m = new THREE.Mesh(q, mt); m.castShadow = mt === A; g.add(m); }); g.scale.setScalar(S); if (parent) parent.add(g); g.userData.mat = A; return g;
  }

  // 尖角、披甲等常用零件（人體座標，肩高 1.41、頭心 1.62）
  const horn = (b, s, p, c, r = 0.02) => { b.loft(p.map(([x, y, z, k], i) => [s * x, y, z, r * k, r * k, i === p.length - 1 ? tone(c, 1.5) : tone(c, 0.55 + 0.45 * i / (p.length - 1))]), { seg: 10, sub: 5, lobes: 5, amp: 0.07 }); };
  const plate = (m, x, y, z, w, h, d, c, tr, rz = 0, seg = 14) => { m.surf(seg, 8, (u, v) => { const a = (u - 0.5) * 2.5, q = v, X = Math.sin(a) * w * (1 - q * 0.18), Y = -q * h + Math.cos(a * 1.1) * h * 0.18, Z = Math.cos(a) * d * (1 + q * 0.12), C = Math.cos(rz), N = Math.sin(rz); return [x + X * C - Y * N, y + X * N + Y * C, z + Z, v > 0.88 || Math.abs(u - 0.5) > 0.46 ? tr : c]; }); };
  Object.assign(window.MS3D, { hero, poser, arms, saber, great, hilt, horn, plate, POSE, G3 });
})();
