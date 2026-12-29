// 打擊感：命中停頓、鏡頭推近、受擊火花、敵人後仰、連擊數。main.js 只在命中時呼叫 hit()／number()，畫面前後呼叫 pre()／post()。
window.HitFeel = (() => {
  // 等級：1 普攻、2 第三下與重招、3 大招、4 終極。stop＝停頓秒數、slow＝停頓後的慢動作秒數、gap＝同級最短間隔
  const LV = [null, { stop: 0.03, gap: 0.12, fov: 0.35, blur: 0, shake: 0.1, size: 0.8 }, { stop: 0.065, gap: 0.24, fov: 1.5, blur: 0.02, shake: 0.38, size: 1.25 }, { stop: 0.095, gap: 0.5, fov: 3.6, blur: 0.05, shake: 0.85, size: 2.2 }, { stop: 0.13, slow: 0.22, gap: 1.6, fov: 6.5, blur: 0.1, shake: 1.5, size: 3.4 }];
  const F = { on: true, atk: 1, combo: 0, comboT: 0, comboPop: 0, best: 0 }; let stop = 0, slow = 0, since = 9, lastLv = 0, kick = 0, blur = 0, bx = 0.5, by = 0.5, now = 0;
  const pool = [], live = [], react = []; let scene = null, geo = null; const POOL = 12;

  const VS = `attribute vec2 aC; attribute vec4 aD; varying vec2 vC; varying float vK, vS; uniform float uP, uS, uA;
    void main() {
      vC = aC; vK = floor(aD.w); vS = fract(aD.w); float e = 1.0 - pow(1.0 - uP, 3.0); vec4 o = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 q = o.xyz;
      if (vK < 0.5) { float s = uS * (1.5 + e * 0.9) * (1.0 - uP * 0.35), a = uA; q.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * aC * s; }                       // 星芒
      else if (vK < 1.5) { vec3 d = normalize(mat3(viewMatrix) * aD.xyz); vec2 ax = length(d.xy) > 0.05 ? normalize(d.xy) : vec2(1.0, 0.0); q += d * uS * (0.35 + 3.4 * vS) * e; q.y -= uS * uP * uP * 0.9; q.xy += ax * aC.x * uS * (0.25 + 0.55 * vS) * (1.0 - uP) + vec2(-ax.y, ax.x) * aC.y * uS * 0.055 * (1.0 - uP * 0.7); } // 火星
      else if (vK < 2.5) { q.xy += aC * uS * (0.5 + 2.5 * e); }                                                                                                         // 氣浪圈
      else { float a = uA + (vS - 0.5) * 2.2; vec2 ax = vec2(cos(a), sin(a)); q.xy += ax * aC.x * uS * (1.2 + 2.3 * min(1.0, uP * 5.0)) + vec2(-ax.y, ax.x) * aC.y * uS * 0.17 * (1.0 - uP); } // 斬痕
      gl_Position = projectionMatrix * vec4(q, 1.0);
    }`;
  const FS = `precision highp float; varying vec2 vC; varying float vK, vS; uniform float uP, uO; uniform vec3 uC;
    void main() {
      float a = 0.0, h = 0.0, f = 1.0 - uP; vec2 c = vC;
      if (vK < 0.5) { float r = length(c), s = max(0.0, 1.0 - r); float x = max(0.0, 1.0 - abs(c.x) * 22.0) * s + max(0.0, 1.0 - abs(c.y) * 22.0) * s; a = (s * s * s * 0.8 + x * 0.9) * pow(f, 2.2); h = s * s * 1.5 + x * 0.5; }
      else if (vK < 1.5) { a = (1.0 - abs(c.y)) * (1.0 - c.x * c.x) * f * 1.5; h = f * 0.7; }
      else if (vK < 2.5) { float r = length(c); a = smoothstep(0.72, 0.94, r) * smoothstep(1.0, 0.95, r) * f * f * 0.55; h = 0.15; }
      else { float w = 1.0 - c.x * c.x; a = smoothstep(1.0, 0.0, abs(c.y) / max(0.05, w)) * f * 1.6; h = 0.9 * f; }
      gl_FragColor = vec4(mix(uC, vec3(1.0), clamp(h, 0.0, 1.0)) * a * uO, 1.0);
    }`;
  function makeGeo() {
    const C = [], D = [], I = []; let n = 0; const quad = (x, y, z, w) => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((q) => { C.push(q[0], q[1]); D.push(x, y, z, w); }); I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
    quad(0, 0, 0, 0.5); quad(0, 0, 0, 2.5); quad(0, 0, 0, 3.5); quad(0, 0, 0, 3.86);
    for (let i = 0; i < 18; i++) { const a = i * 2.39996, y = 1 - (i + 0.5) / 9, r = Math.sqrt(1 - y * y); quad(Math.cos(a) * r, y * 0.8 + 0.2, Math.sin(a) * r, 1 + 0.12 + ((i * 0.618) % 1) * 0.86); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(C), 2)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(D), 4)); g.setIndex(I); return g;
  }
  function spark(p, size, color, life) {
    if (!scene || !THREE.ShaderMaterial) return; geo = geo || makeGeo();
    let m = pool.pop(); if (!m) { if (live.length >= POOL) { m = live.shift().m; } else { m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uP: { value: 0 }, uS: { value: 1 }, uA: { value: 0 }, uO: { value: 1 }, uC: { value: new THREE.Color() } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; m.renderOrder = 60; } }
    const u = m.material.uniforms || {}; if (u.uC) { u.uC.value.setHex(color); u.uS.value = size; u.uA.value = Math.random() * 6.28; u.uP.value = 0; } m.position.copy(p); scene.add(m); live.push({ m, t: 0, life });
  }

  // p＝命中位置、o：{ color, root, dx, dz, far, kill }。回傳這次有沒有觸發停頓
  F.hit = (lv, p, o = {}) => {
    if (!F.on) return false; const L = LV[lv], far = o.far || 0;
    if (since < LV[Math.max(1, Math.min(lastLv, lv))].gap && lv <= lastLv) return false;
    since = 0; lastLv = lv; stop = Math.max(stop, L.stop); slow = Math.max(slow, L.slow || 0); kick = Math.max(kick, L.fov); blur = Math.max(blur, L.blur);
    spark(p, L.size * (o.kill ? 1.35 : 1) * (1 + Math.min(4, far * 0.045)), o.color || 0xffc060, lv > 2 ? 0.5 : 0.32); F.aim = p.clone ? p.clone() : p;
    if (o.root) F.flinch(o.root, o.dx || 0, o.dz || 0, o.amp || 0.18);
    if (F.shake) F.shake(L.shake); if (lv > 1 && F.touch && F.touch() && navigator.vibrate) { try { navigator.vibrate(lv > 2 ? 45 : 14); } catch (e) {} }
    return true;
  };
  F.flinch = (root, dx, dz, amp) => { const e = react.find((r) => r.root === root); if (e) { e.t = 0; e.amp = amp; e.dx = dx; e.dz = dz; } else if (react.length < 14) react.push({ root, dx, dz, amp, t: 0 }); };
  // 每一個傷害數字都會經過這裡：算連擊、依倍率決定份量。回傳倍率
  F.number = (v) => { const r = v / Math.max(1, F.atk); F.combo = F.comboT > 0 ? F.combo + 1 : 1; F.comboT = 2.4; F.comboPop = 1; F.best = Math.max(F.best, F.combo); return r; };
  F.level = (r) => r >= 14 ? 4 : r >= 7 ? 3 : r >= 2.2 ? 2 : 0;
  F.hurt = (part) => { if (!F.on || part < 0.06) return; stop = Math.max(stop, 0.05); kick = Math.max(kick, 2.4); blur = Math.max(blur, 0.035); F.aim = null; };

  // 每格開頭：把真實時間換成遊戲時間
  F.step = (raw) => {
    now += raw; since += raw; F.comboT = Math.max(0, F.comboT - raw); F.comboPop = Math.max(0, F.comboPop - raw * 7); if (F.comboT <= 0) F.combo = 0;
    const k = Math.exp(-raw * 11); kick *= k; blur *= Math.exp(-raw * 8);
    for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; e.t += raw; const u = e.m.material.uniforms; if (e.t >= e.life) { scene.remove(e.m); live.splice(i, 1); pool.push(e.m); } else if (u && u.uP) u.uP.value = e.t / e.life; }
    for (let i = react.length - 1; i >= 0; i--) if ((react[i].t += raw) > 0.26) react.splice(i, 1);
    if (stop > 0) { stop -= raw; return raw * 0.06; }
    if (slow > 0) { slow -= raw; return raw * 0.35; }
    return raw;
  };
  F.reset = () => { stop = slow = kick = blur = 0; };
  F.bind = (s) => { scene = s; };
  // 畫面前：鏡頭與敵人的位移只加在這一格，畫完立刻還原，不影響碰撞與動畫
  const V = () => (F._v = F._v || new THREE.Vector3());
  F.pre = (cam) => {
    react.forEach((e) => { const q = e.t / 0.26, a = e.amp * (1 - q) * (1 - q), j = Math.sin(e.t * 95) * a * 0.45, P = e.root.position; e.ox = P.x; e.oy = P.y; e.oz = P.z; P.x += e.dx * a + j * e.dz; P.z += e.dz * a - j * e.dx; P.y += Math.abs(j) * 0.25; e.k = 1; });
    if (kick > 0.02 && cam.fov) { F.fov = cam.fov; cam.fov -= kick; cam.updateProjectionMatrix(); } else F.fov = 0;
    if (window.RenderFX) { if (blur > 0.004 && F.aim && cam.matrixWorldInverse) { const v = V().copy(F.aim).project(cam); if (isFinite(v.x) && Math.abs(v.x) < 1.4 && Math.abs(v.y) < 1.4) { bx = v.x * 0.5 + 0.5; by = v.y * 0.5 + 0.5; } } else if (!F.aim) { bx = by = 0.5; } window.RenderFX.punch = blur > 0.004 ? [blur, bx, by] : null; }
  };
  F.post = (cam) => { react.forEach((e) => { if (e.k) { e.root.position.x = e.ox; e.root.position.y = e.oy; e.root.position.z = e.oz; e.k = 0; } }); if (F.fov) { cam.fov = F.fov; cam.updateProjectionMatrix(); } };

  // 連擊數
  F.draw = (c, W, H, mobile) => {
    if (!F.on || F.combo < 3) return; const a = Math.min(1, F.comboT / 0.5), k = 1 + F.comboPop * 0.4, x = W * (mobile ? 0.6 : 0.77), y = H * (mobile ? 0.2 : 0.4), n = F.combo, col = n >= 100 ? '#ff7a4a' : n >= 30 ? '#ffc23c' : '#ffe9b0', s = (mobile ? 26 : 40) + Math.min(14, n * 0.12);
    c.save(); c.globalAlpha = a; c.translate(x, y); c.transform(1, 0, -0.16, 1, 0, 0); c.textAlign = 'right'; c.lineJoin = 'round';
    c.save(); c.scale(k, k); c.font = `900 ${s}px "Noto Serif TC","PingFang TC",serif`; c.lineWidth = 6; c.strokeStyle = 'rgba(30,10,2,.85)'; c.strokeText(n, 0, 0); c.fillStyle = col; c.fillText(n, 0, 0); c.restore();
    c.textAlign = 'left'; c.font = `800 ${mobile ? 13 : 17}px "Noto Serif TC","PingFang TC",serif`; c.lineWidth = 4; c.strokeText('連擊', 6, -2); c.fillStyle = '#fff3d2'; c.fillText('連擊', 6, -2);
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(-58, 8, 104, 3); c.fillStyle = col; c.fillRect(-58, 8, 104 * F.comboT / 2.4, 3); c.restore();
  };
  F.stats = () => ({ stop, slow, live: live.length, react: react.length, kick, blur });
  return F;
})();
