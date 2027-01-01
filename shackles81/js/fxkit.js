// 高階特效零件：體積煙火、碎屑、立體碎石、刀光、水面、沙捲、地面痕跡。
// 全部在顯示卡上算，一個零件只畫一次；玩家技能與天外魔神共用。用法：const X = Entities3D._kit.fx2。
(() => {
  const E = window.Entities3D; if (!E || !E._kit) return;
  const K = E._kit, G = K._efxG, PI = Math.PI, TAU = PI * 2, MOB = window.GAME_DEVICE === 'mobile';
  const sat = (v) => Math.max(0, Math.min(1, v)), ease = (v, n = 3) => 1 - Math.pow(1 - sat(v), n), pulse = (p, a, b) => sat(p / a) * sat((1 - p) / b), lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); }, back = (v, s = 1.7) => { const t = sat(v) - 1; return t * t * ((s + 1) * t + s) + 1; };
  const hs = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const col = (c) => new THREE.Color(c), Mat = THREE.ShaderMaterial || THREE.MeshBasicMaterial;
  const uni = (o) => { const u = {}; for (const k in o) u[k] = { value: o[k] }; u.uT = u.uT || { value: 0 }; return u; };
  const mk = (vs, fs, u, o = {}) => { const m = new Mat(Object.assign({ uniforms: u, vertexShader: vs, fragmentShader: fs, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide }, o)); m.fx = u; return m; };

  // 場景明暗：煙塵、碎石這類不發光的東西要跟著環境光走（world3d.js 每格更新）
  const amb = { value: col(0xb0a8a0) };
  const light = (h, d) => { const c = amb.value, f = (k) => Math.max(0.34, Math.min(1.12, h.color[k] * h.intensity * 0.55 + d.color[k] * d.intensity * 0.45)); c.r = f('r'); c.g = f('g'); c.b = f('b'); };

  // 雜訊貼圖：R 雲狀、G 脈狀（亮線）、B 橫向條紋
  const noi = () => noi.t || (noi.t = (() => {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
    const d = g.createImageData && g.createImageData(n, n);
    if (d && d.data) {
      const T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = hs(i * 0.713, i * 0.137);
      const vn = (x, y, px, py, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, q = y - j, u = f * f * (3 - 2 * f), v = q * q * (3 - 2 * q), i1 = (i + 1) % px, j1 = (j + 1) % py, h = (a, b) => T[(a * 197 + b * 7919 + s * 3571) & 65535]; return (h(i, j) * (1 - u) + h(i1, j) * u) * (1 - v) + (h(i, j1) * (1 - u) + h(i1, j1) * u) * v; };
      const D = d.data;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const X = x / n, Y = y / n, i = (y * n + x) * 4; let f = 0, r = 0, a = 0.5;
        for (let o = 0, p = 4; o < 5; o++, p *= 2, a *= 0.5) { f += a * vn(X * p, Y * p, p, p, o); if (o < 4) r += a * (1 - Math.abs(2 * vn(X * p * 1.25, Y * p * 1.25, p * 1.25, p * 1.25, o + 9) - 1)); }
        D[i] = f / 0.97 * 255; D[i + 1] = Math.pow(r / 0.94, 2.2) * 255; D[i + 2] = (vn(X * 3, Y * 40, 3, 40, 21) * 0.6 + vn(X * 6, Y * 88, 6, 88, 22) * 0.4) * 255; D[i + 3] = 255;
      }
      g.putImageData(d, 0, 0);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })());

  // ── 粒子：每顆的出生點、方向、壽命都寫在幾何裡，由著色器推算位置 ──
  const seedP = {
    ball: (i) => { const a = i * 2.39996, u = hs(i, 2) * 2 - 1, k = Math.sqrt(1 - u * u), r = 0.25 + hs(i, 1) * 0.75, d = [Math.cos(a) * k, u, Math.sin(a) * k]; return [d.map((v) => v * r), d]; },
    dome: (i) => { const a = i * 2.39996, u = Math.pow(hs(i, 2), 1.3), k = Math.sqrt(1 - u * u), r = 0.3 + hs(i, 1) * 0.7, d = [Math.cos(a) * k, u, Math.sin(a) * k]; return [d.map((v) => v * r), d]; },
    ring: (i) => { const a = i * 2.39996, w = 0.94 + hs(i, 1) * 0.12; return [[Math.cos(a) * w, 0, Math.sin(a) * w], [Math.cos(a), 0.05 + hs(i, 2) * 0.35, Math.sin(a)]]; },
    disc: (i) => { const a = i * 2.39996, r = Math.sqrt(hs(i, 1)); return [[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r * 0.3, 0.5 + hs(i, 2) * 0.5, Math.sin(a) * r * 0.3]]; },
    col: (i) => { const a = i * 2.39996, r = 0.25 + Math.sqrt(hs(i, 1)) * 0.75; return [[Math.cos(a) * r, hs(i, 3), Math.sin(a) * r], [(hs(i, 4) - 0.5) * 0.4, 0.5 + hs(i, 2) * 0.5, (hs(i, 5) - 0.5) * 0.4]]; },
    jet: (i) => { const a = i * 2.39996, r = hs(i, 1); return [[Math.cos(a) * r * 0.3, 0, Math.sin(a) * r * 0.3], [Math.cos(a) * r * 0.5, 0.55 + hs(i, 2) * 0.45, Math.sin(a) * r * 0.5]]; },
    beam: (i) => { const a = i * 2.39996, r = 0.5 + hs(i, 1) * 0.5; return [[Math.cos(a) * r, Math.sin(a) * r, hs(i, 3)], [Math.cos(a), Math.sin(a), 0.6 + hs(i, 2)]]; },
    cone: (i) => { const r = 0.08 + 0.92 * Math.sqrt(hs(i, 1)), a = (hs(i, 2) - 0.5) * 2; return [[a * r, 0, r], [a * 0.35, 0.25 + hs(i, 3) * 0.6, 0.6 + 0.4 * hs(i, 4)]]; }, // 平躺的扇形，朝 +z
    line: (i) => { const s = i % 2 ? 1 : -1; return [[(hs(i, 1) - 0.5) * 0.12, 0, hs(i, 3)], [s * (0.35 + hs(i, 2) * 0.65), 0.35 + hs(i, 4) * 0.75, (hs(i, 5) - 0.5) * 0.5]]; }
  };
  const gP = (mode, n) => G(`x2p_${mode}_${n}`, () => {
    const P = new Float32Array(n * 12), U = new Float32Array(n * 8), A = new Float32Array(n * 12), V = new Float32Array(n * 12), R = new Float32Array(n * 16), I = [];
    for (let i = 0; i < n; i++) {
      const [p, v] = seedP[mode](i), r = [hs(i, 11), hs(i, 12), 0.55 + hs(i, 13) * 0.9, hs(i, 14)];
      [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].forEach(([x, y], k) => { const j = i * 4 + k; P.set([x, y, 0], j * 3); U.set([x + 0.5, y + 0.5], j * 2); A.set(p, j * 3); V.set(v, j * 3); R.set(r, j * 4); });
      I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    }
    const g = new THREE.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); at('position', P, 3); at('uv', U, 2); at('aP', A, 3); at('aV', V, 3); at('aR', R, 4); g.setIndex(I); return g;
  });
  // 透視洞：擋在鏡頭和你中間的煙、碎石會化開，才看得到自己（mscore3d.js 每幀更新；w＝0 就是關）。v＝從這一點看回鏡頭的向量
  const XR = { value: THREE.Vector4 ? new THREE.Vector4(0, 0, 0, 0) : { x: 0, y: 0, z: 0, w: 0 } }, XRK = 'uniform vec4 uXr; float xrK(vec3 v, float e) { if (uXr.w <= 0.0 || v.z > uXr.z + e) return 1.0; float w = uXr.w - 2.0 * floor(uXr.w * 0.5); return smoothstep(w * 0.35, w * 1.05, length(-v.xy / max(v.z, 0.1) - uXr.xy)); }\n', XRD = 'float kx = xrK(vV, -0.5); if (kx < 1.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > kx) discard;';
  const P_VS = `attribute vec3 aP, aV; attribute vec4 aR; varying vec3 vX;
    uniform float uT, uLife, uSize, uGrow, uG, uDrag, uSpd, uLoop, uSwirl, uSpin, uStr, uStag, uUp, uSuck, uFlip, uPull, uNr, uGd; uniform vec3 uSh;
    varying vec2 vUv; varying vec4 vI; varying float vF, vG;
    vec3 at(float a, float t) {
      float d = uDrag > 0.0 ? (1.0 - exp(-uDrag * a)) / uDrag : a; vec3 p = aP * uSh * mix(1.0, 1.0 - t * t, uSuck) + aV * uSpd * (0.5 + aR.y * 0.8) * d;
      p.y += uUp * a - 0.5 * uG * a * a; float s = uSwirl * a * (0.7 + 0.6 * aR.w), c = cos(s), n = sin(s); p.xz = vec2(c * p.x - n * p.z, n * p.x + c * p.z); return p; }
    void main() {
      float L = uLife * (0.55 + 0.45 * aR.y), tt = uT - aR.x * uStag, t = uLoop > 0.5 ? fract(uT / L + aR.x) : clamp(tt / L, 0.0, 1.0), a = t * L;
      vec3 pw = at(a, t); vec4 mv = modelViewMatrix * vec4(pw, 1.0); vec2 mc = mv.xy; float s = uSize * aR.z * (1.0 + uGrow * t); vec2 q = position.xy; vF = 1.0;
      if (uFlip > 0.0) { float f = cos(uT * uFlip * (0.5 + aR.w) + aR.x * 6.28); q.x *= f; vF = 0.55 + 0.45 * abs(f); }
      if (uStr > 0.0) { vec4 m2 = modelViewMatrix * vec4(at(max(0.0, a - 0.03), max(0.0, t - 0.03 / L)), 1.0); vec2 dir = mv.xy - m2.xy; float l = length(dir); dir = l > 0.00001 ? dir / l : vec2(0.0, 1.0); mv.xy += dir * q.y * (s + l * uStr * 30.0) + vec2(-dir.y, dir.x) * q.x * s; }
      else { float r = aR.w * 6.28318 + uSpin * (aR.w - 0.5) * (uLoop > 0.5 ? a : uT), c = cos(r), n = sin(r); mv.xy += vec2(c * q.x - n * q.y, n * q.x + c * q.y) * s; }
      vG = uGd > 0.5 ? ((modelMatrix * vec4(pw, 1.0)).y - modelMatrix[3].y + dot(viewMatrix[1].xy, mv.xy - mc)) / (s * 0.26 + 0.5) : 2.0; float nr = uNr > 0.5 ? smoothstep(s * 0.35, s * 1.05 + 3.0, -mv.z) : 1.0; mv.z += s * uPull; vX = -mv.xyz; gl_Position = projectionMatrix * mv; vUv = uv; vI = vec4(t, aR.w, aR.x, (uLoop > 0.5 ? 1.0 : step(0.0001, tt)) * nr); }`;
  // 體積煙：雜訊侵蝕邊緣、上亮下暗；heat 有值時先是火球、再冷卻成煙
  const S_FS = `varying vec3 vX; ${XRK} uniform sampler2D map; uniform vec3 c1, c2, h0, h1, uAmb; uniform float uO, uK, uIn, uOut, uDis, uSoft, uHeat, uT; varying vec2 vUv; varying vec4 vI; varying float vF, vG;
    void main() {
      vec2 p = vUv * 2.0 - 1.0; float r = length(p), t = vI.x; if (r > 1.0) discard;
      vec2 q = vUv * 0.5 + vI.yz * vec2(7.3, 3.7); float n = texture2D(map, q + vec2(0.0, -t * 0.12)).r, m = texture2D(map, q * 2.4 + vec2(t * 0.14, 0.0)).r, e = n * 0.62 + m * 0.38;
      float a = smoothstep(0.0, uSoft, 0.98 - r + (e - 0.5) * 1.9 - t * uDis) * smoothstep(1.0, 0.68, r) * smoothstep(0.0, uIn, t) * (1.0 - smoothstep(uOut, 1.0, t)) * vI.w;
      float lit = clamp(0.44 + p.y * 0.3 + (m - 0.5) * 1.3 + (n - 0.5) * 0.9, 0.0, 1.0); vec3 c = mix(c2, c1, lit) * uAmb; float k = uK;
      if (uHeat > 0.0) { float T = clamp((1.0 - t / uHeat) * 1.45 + (e - 0.5) * 1.8 - r * 0.6, 0.0, 1.3); c = mix(c, mix(h1, h0, smoothstep(0.35, 1.1, T)) * (0.55 + T), smoothstep(0.03, 0.5, T)); k *= mix(1.0, 0.45, smoothstep(0.2, 1.0, T)); }
      a *= uO * smoothstep(-0.1, 1.0, vG) * (0.10 + 0.90 * xrK(vX, 1.5)); gl_FragColor = vec4(c * a, clamp(a * k, 0.0, 1.0)); }`;
  // 有形狀的小東西
  const SHAPE = { dot: 0, streak: 1, leaf: 2, petal: 3, chip: 4, drop: 5, paper: 6, snow: 7, feather: 8 };
  const C_FS = `uniform sampler2D map; uniform vec3 c0, c1, uAmb; uniform float uO, uK, uIn, uOut, uShape, uT; varying vec2 vUv; varying vec4 vI; varying float vF;
    void main() {
      vec2 p = vUv * 2.0 - 1.0; float r = length(p), t = vI.x, a = 0.0, k = uK; vec3 c = mix(c0, c1, vI.y);
      if (uShape < 0.5) { a = exp(-r * r * 5.0) * smoothstep(1.0, 0.6, r); c = mix(c1, c0, exp(-r * r * 13.0)); }
      else if (uShape < 1.5) { float w = 1.0 - abs(p.x); a = w * w * w * smoothstep(-1.0, 0.75, p.y) * smoothstep(1.0, 0.8, p.y); c = mix(c1, c0, smoothstep(0.2, 0.9, a)); }
      else if (uShape < 2.5) { float w = 0.5 * (1.0 - p.y * p.y); a = 1.0 - smoothstep(w - 0.08, w, abs(p.x)); c *= 0.62 + 0.38 * smoothstep(0.0, 0.09, abs(p.x)); c *= vF; }
      else if (uShape < 3.5) { float w = 0.72 * sqrt(max(0.0, 1.0 - p.y * p.y)) * (0.42 + 0.58 * smoothstep(-1.0, 0.7, p.y)); a = 1.0 - smoothstep(w - 0.1, w, abs(p.x)); a *= 1.0 - smoothstep(0.0, 0.06, p.y - 0.86 + (0.18 - abs(p.x)) * 0.9 * step(abs(p.x), 0.18)); c = mix(c1, c0, smoothstep(-0.9, 0.7, p.y)) * vF; }
      else if (uShape < 4.5) { float g = atan(p.y, p.x), w = 0.66 + 0.2 * sin(g * 3.0 + vI.y * 40.0) + 0.1 * sin(g * 5.0 + vI.z * 30.0); a = 1.0 - smoothstep(w - 0.06, w, r); c *= (0.55 + 0.45 * smoothstep(-0.6, 0.7, p.y + p.x * 0.4)) * vF; }
      else if (uShape < 5.5) { a = smoothstep(1.0, 0.82, r) * (0.4 + 0.6 * smoothstep(0.35, 0.9, r)); float h = smoothstep(0.32, 0.1, length(p - vec2(-0.34, 0.36))); c = mix(c1, c0, clamp(h + smoothstep(0.55, 0.95, r) * p.y, 0.0, 1.0)); a = max(a, h); }
      else if (uShape < 6.5) { vec2 q = abs(p); a = step(q.x, 0.46) * step(q.y, 0.97); float ink = max(step(0.36, q.x) * step(q.x, 0.41) * step(q.y, 0.9), max(step(0.86, q.y) * step(q.y, 0.9) * step(q.x, 0.41), smoothstep(0.09, 0.05, abs(p.x - 0.2 * sin(p.y * 13.0))) * step(q.y, 0.72))); c = mix(c0, c1, ink) * vF; }
      else if (uShape < 7.5) { float g = mod(atan(p.y, p.x) + 3.14159, 1.0472) - 0.5236, y = r * sin(abs(g)), x = r * cos(g); a = max(smoothstep(0.09, 0.03, y) * step(x, 0.95), smoothstep(0.07, 0.03, abs(y - (x - 0.55) * 0.9)) * step(0.55, x) * step(x, 0.85)); }
      else { float w = 0.3 * pow(max(0.0, 1.0 - p.y * p.y), 0.6) * (1.0 - 0.3 * p.y), s = 0.8 + 0.2 * sin((p.y * 1.0 - abs(p.x) * 1.6) * 34.0); a = 1.0 - smoothstep(w - 0.05, w, abs(p.x)); c *= s * vF * (0.6 + 0.4 * smoothstep(0.0, 0.06, abs(p.x))); }
      if (uShape > 1.5 && uShape != 5.0) c *= uAmb * 0.75 + 0.3; a *= smoothstep(0.0, uIn, t) * (1.0 - smoothstep(uOut, 1.0, t)) * vI.w * uO; if (a < 0.003) discard; gl_FragColor = vec4(c * a, clamp(a * k, 0.0, 1.0)); }`;
  // part(f, { m 分佈, k 種類, n 數量, c 顏色, life, size, grow, spd, g, drag, up, swirl, spin, str 拉長, stag 錯開, suck 內吸, flip 翻轉, sh 範圍, loop })
  // 回傳 mesh：m.at(秒, 亮度)；m.fx 可逐格改參數；m.sh(x, y, z)；m.sz(倍率)：粒子大小是公尺、不跟著 scale 走，整組放大時要自己乘上去（順便打開「貼近鏡頭就淡掉」）
  function part(f, o, parent) {
    const smoke = o.k === 'smoke' || o.k === 'fire', n = Math.max(4, Math.round((o.n || 40) * (MOB ? 0.55 : 1))), c = o.c || [0xffffff, 0xffc060], s = o.sh || [1, 1, 1];
    const u = uni({ map: noi(), uO: 0, uLife: o.life || 1, uSize: o.size || 0.3, uGrow: o.grow || 0, uG: o.g || 0, uDrag: o.drag || 0, uSpd: o.spd || 0, uLoop: o.loop ? 1 : 0, uSwirl: o.swirl || 0, uSpin: o.spin === undefined ? 1 : o.spin, uStr: o.str || 0, uStag: o.stag || 0, uUp: o.up || 0, uSuck: o.suck || 0, uFlip: o.flip || 0, uPull: o.pull === undefined ? (smoke ? 0.35 : 0) : o.pull, uNr: 0, uGd: 0, uSh: new THREE.Vector3(s[0], s[1], s[2]), uIn: o.in === undefined ? 0.08 : o.in, uOut: o.out === undefined ? 0.5 : o.out, uK: o.K === undefined ? (smoke ? 1 : (o.k === 'dot' || o.k === 'streak' || !o.k ? 0.12 : 1)) : o.K });
    if (smoke) Object.assign(u, uni({ c1: col(c[0]), c2: col(c[1]), h0: col(c[2] || 0xffe0a0), h1: col(c[3] || 0xff5a10), uDis: o.dis === undefined ? 0.55 : o.dis, uSoft: o.soft || 0.5, uHeat: o.k === 'fire' ? (o.heat || 0.4) : 0, uT: 0 }));
    else Object.assign(u, uni({ c0: col(c[0]), c1: col(c[1] === undefined ? c[0] : c[1]), uShape: SHAPE[o.k || 'dot'], uT: 0 }));
    const m = new THREE.Mesh(gP(o.m || 'ball', n), mk(P_VS, smoke ? S_FS : C_FS, u)); m.frustumCulled = false; m.fx = u; m.visible = false; if (o.ro !== undefined) m.renderOrder = o.ro;
    m.at = (t, v = 1) => { u.uT.value = t; u.uO.value = v; m.visible = v > 0.004; }; m.sh = (x, y, z) => { u.uSh.value.set(x, y === undefined ? x : y, z === undefined ? x : z); return m; }; m.sz = (k) => { u.uSize.value = (o.size || 0.3) * k; u.uNr.value = 1; return m; }; m.gd = () => { u.uGd.value = 1; return m; }; // gd：貼地的煙，越靠近地面越淡，才不會被地板切出一條直線
    u.uAmb = amb; if (smoke) u.uXr = XR; (parent || f.g).add(m); return m;
  }

  // ── 立體碎石：整批一次畫完，落地會停住再沉下去；hot 有值時裂縫發光、慢慢變冷 ──
  const gR = (n, kind) => G(`x2r_${n}_${kind}`, () => {
    const P = [], N = [], A = [], V = [], R = [], S = [], b0 = kind === 'plank' ? new THREE.BoxGeometry(0.5, 2, 0.22) : kind === 'shard' ? new THREE.ConeGeometry(0.5, 2, 4) : new THREE.DodecahedronGeometry(1, 0);
    const src = b0.toNonIndexed && b0.index ? b0.toNonIndexed() : b0, sp = (src.getAttribute ? src.getAttribute('position') : src.attributes.position), M = sp.count > 400 ? 0 : sp.count;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, r = hs(i, 1), v = [Math.cos(a) * (0.35 + r * 0.75), 0.5 + hs(i, 2) * 0.9, Math.sin(a) * (0.35 + r * 0.75)], q = [hs(i, 3), hs(i, 4), 0.45 + hs(i, 5) * 0.95, hs(i, 6)], sc = [0.7 + hs(i, 7) * 0.6, 0.6 + hs(i, 8) * 0.6, 0.7 + hs(i, 9) * 0.6];
      for (let k = 0; k < M; k += 3) {
        const t = [0, 1, 2].map((j) => { const x = sp.getX(k + j), y = sp.getY(k + j), z = sp.getZ(k + j), w = kind ? 1 : 0.8 + hs(Math.round(x * 9) + i * 5, Math.round(y * 9) + Math.round(z * 9) * 3) * 0.42; return [x * sc[0] * w, y * sc[1] * w, z * sc[2] * w]; }), e = [0, 1, 2].map((j) => t[1][j] - t[0][j]), h = [0, 1, 2].map((j) => t[2][j] - t[0][j]), m = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]], l = Math.hypot(m[0], m[1], m[2]) || 1, sh = 0.75 + hs(i, k) * 0.5;
        t.forEach((p) => { P.push(...p); N.push(m[0] / l, m[1] / l, m[2] / l); A.push(Math.cos(a) * Math.sqrt(r), 0, Math.sin(a) * Math.sqrt(r)); V.push(...v); R.push(...q); S.push(sh); });
      }
    }
    const g = new THREE.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); at('position', P, 3); at('normal', N, 3); at('aP', A, 3); at('aV', V, 3); at('aR', R, 4); at('aS', S, 1); return g;
  });
  const R_VS = `attribute vec3 aP, aV; attribute vec4 aR; attribute float aS; uniform float uT, uLife, uSize, uSpd, uUp, uG, uSpin, uStag; uniform vec3 uSh; varying vec3 vN, vP, vV; varying float vS, vT;
    vec3 rt(vec3 p, vec3 k, float a) { float c = cos(a), s = sin(a); return p * c + cross(k, p) * s + k * dot(k, p) * (1.0 - c); }
    void main() {
      float a = max(0.0, uT - aR.y * uStag); vec3 v = vec3(aV.x * uSpd, aV.y * uUp, aV.z * uSpd); float tl = 2.0 * v.y / uG, b = min(a, tl), s = uSize * aR.z * smoothstep(0.0, 0.05, a);
      vec3 c = aP * uSh + v * b; c.y += uSh.y - 0.5 * uG * b * b - smoothstep(uLife - 0.55, uLife, a) * uSize * 2.6 + (1.0 - step(tl, a)) * 0.0;
      float nd = length((modelViewMatrix * vec4(c, 1.0)).xyz); s *= min(1.0, mix(0.065, 3.0, smoothstep(26.0, 62.0, nd)) * nd / max(0.001, s * length(modelMatrix[0].xyz)));
      vec3 k = normalize(vec3(aR.x - 0.5, aR.w - 0.5, fract(aR.x * 7.3) - 0.5) + 0.001); float an = b * uSpin * (0.4 + aR.w) + aR.x * 6.0;
      vec3 q = rt(position * s, k, an) + c; vN = rt(normal, k, an); vP = position * 1.3 + aR.x * 9.0; vS = aS; vT = clamp(a / uLife, 0.0, 1.0); vec4 mv = modelViewMatrix * vec4(q, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const R_FS = `${XRK} uniform sampler2D map; uniform vec3 c0, c1, uHotC, uAmb; uniform float uHot, uO; varying vec3 vN, vP, vV; varying float vS, vT;
    void main() { ${XRD} vec3 n = normalize(vN); float l = max(0.0, dot(n, normalize(vec3(0.45, 0.8, 0.35)))), g = texture2D(map, vP.xy * 0.35 + vP.z * 0.21).r; vec3 c = mix(c1, c0, g) * vS * (0.34 + 0.82 * l + 0.12 * max(0.0, n.y)) * uAmb;
      if (uHot > 0.0) { float k = texture2D(map, vP.xy * 0.42 + vP.zx * 0.3).g; c += uHotC * smoothstep(0.32, 0.75, k) * uHot * (1.0 - vT) * 1.6; } gl_FragColor = vec4(c, uO); }`;
  // rocks(f, { n, c:[亮, 暗], hot, size, spd 水平, up 上拋, g, life, sh })：m.at(秒, 不透明度)
  function rocks(f, o = {}, parent) {
    const c = o.c || [0x8a7458, 0x3c2c20], s = o.sh || [0.4, 0.1, 0.4], u = uni({ map: noi(), uT: 0, uLife: o.life || 2, uSize: o.size || 0.3, uSpd: o.spd || 6, uUp: o.up || 9, uG: o.g || 24, uSpin: o.spin || 7, uStag: o.stag || 0, uSh: new THREE.Vector3(s[0], s[1], s[2]), c0: col(c[0]), c1: col(c[1]), uHotC: col(o.hot || 0), uHot: o.hot ? 1 : 0, uO: 0 }); u.uAmb = amb; u.uXr = XR;
    const m = new THREE.Mesh(gR(Math.max(4, Math.round((o.n || 16) * (MOB ? 0.6 : 1))), o.kind || ''), mk(R_VS, R_FS, u, { premultipliedAlpha: false, depthWrite: true })); m.frustumCulled = false; m.fx = u; m.visible = false;
    m.at = (t, v = 1) => { u.uT.value = t; u.uO.value = v; m.visible = v > 0.01 && t > 0; }; m.sh = (x, y, z) => { u.uSh.value.set(x, y, z); return m; }; (parent || f.g).add(m); return m;
  }

  // ── 刀光：u 沿弧、v 由外緣到內緣；head 掃到哪、w 拖尾長度、er 侵蝕 ──
  const L_FS = `uniform sampler2D map; uniform vec3 c0, c1, c2; uniform float uO, uK, uHead, uW, uEr, uT, uSeed, uEdge, uDens, uNr; varying vec2 vUv; varying vec3 vN, vV;
    void main() {
      float u = vUv.x, v = vUv.y, h = (uHead - u) / uW, vis = smoothstep(-0.015, 0.02, h) * smoothstep(1.0, 0.25, h);
      float s = texture2D(map, vec2(u * 0.55 - uT * 0.75 + uSeed, v * 0.62 + uSeed)).b, n = texture2D(map, vec2(u * 1.5 - uT * 0.5 + uSeed, v * 0.8 + uT * 0.15)).r, g = texture2D(map, vec2(u * 2.0 - uT * 0.9, v * 0.7 + uSeed)).g;
      float body = pow(1.0 - v, 1.35), edge = smoothstep(0.0, 0.05, v) * smoothstep(0.2, 0.05, v), i = (body * (0.42 + 1.3 * smoothstep(0.22, 0.7, s)) + g * 0.45 * body) * uDens + edge * uEdge;
      i = max(0.0, i - (n * 0.9 + v * 0.55) * uEr - 0.12 * n) * vis * smoothstep(0.0, 0.1, u) * smoothstep(1.0, 0.95, u);
      vec3 c = mix(mix(c2, c1, smoothstep(0.05, 0.42, i)), c0, smoothstep(0.6, 1.05, i)); i = clamp(i, 0.0, 1.25) * uO * smoothstep(uNr * 0.19, uNr, length(vV)); gl_FragColor = vec4(c * i, clamp(i * uK, 0.0, 1.0)); }`; // 貼近鏡頭的刀光自動淡掉，不擋畫面
  const U_VS = `varying vec2 vUv; varying vec3 vN, vV, vP; void main() { vUv = uv; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  // 弧形面（半徑 1、朝 +z、躺在 xz 平面）；thick 為中段厚度、曲 bow 讓刀面微微鼓起
  const gArc = (span, thick, bow = 0.05) => G(`x2arc_${span}_${thick}_${bow}`, () => K._loftBuilder().surf(56, 6, (u, v) => { const a = (u - 0.5) * span, q = Math.pow(Math.sin(u * PI), 0.7), r = 1 - v * thick * q; return [Math.sin(a) * r, Math.sin(v * PI) * bow * q, Math.cos(a) * r, 0xffffff]; }).build());
  // 立起來的彎月：沿 x 展開、中央往 +z 鼓，劍氣用
  const gMoon = (w, bulge) => G(`x2moon_${w}_${bulge}`, () => K._loftBuilder().surf(48, 6, (u, v) => { const t = u * 2 - 1, q = Math.pow(Math.max(0, 1 - t * t), 0.8); return [t * (1 - v * 0.08), (v - 0.5) * 0.05 * q, Math.sqrt(Math.max(0, 1 - t * t * 0.86)) * bulge - v * w * q, 0xffffff]; }).build());
  function slash(f, geo, c, o = {}, parent) {
    const u = uni({ map: noi(), uT: 0, uO: 0, uK: o.K === undefined ? 0.75 : o.K, uHead: 1, uW: o.w || 1, uEr: 0, uSeed: hs(o.seed || 1, 5), uEdge: o.edge === undefined ? 1.1 : o.edge, uDens: o.dens || 1, uNr: 8, c0: col(c[0]), c1: col(c[1]), c2: col(c[2]) }), m = new THREE.Mesh(geo, mk(U_VS, L_FS, u)); m.fx = u; m.visible = false; m.frustumCulled = false;
    m.at = (t, head, er, v) => { u.uT.value = t; u.uHead.value = head; u.uEr.value = er; u.uO.value = v; m.visible = v > 0.004; }; m.tint = (a, b, d) => { u.c0.value.set(a); u.c1.value.set(b); u.c2.value.set(d); }; m.nr = (d) => { u.uNr.value = d; return m; }; (parent || f.g).add(m); return m; // m.nr(公尺)：離鏡頭多近開始變淡
  }

  // ── 水：sea＝1 時頂點起伏（圓盤半徑 1）；其他形狀靠 uv 流動。foam 泡沫量、lip 前緣泡沫 ──
  const W_VS = `uniform float uT, uAmp, uSea, uRad, uSpin; varying vec2 vUv; varying vec3 vN, vV, vW; varying float vH;
    void main() { vUv = uv; vec3 p = position; vec3 n = normal; vH = 0.0;
      if (uSea > 0.5) { float r = length(p.xz) * uRad, e = smoothstep(uRad, uRad * 0.86, r); vec2 q = p.xz * uRad; float h = 0.0; vec2 g = vec2(0.0);
        for (int i = 0; i < 5; i++) { float k = float(i), an = k * 1.9 + 0.4, f = 0.16 * pow(1.62, k), A = pow(0.62, k); vec2 d = vec2(cos(an), sin(an)); float ph = dot(d, q) * f + uT * (1.1 + k * 0.55); h += A * (1.0 - abs(sin(ph)) * 1.0); g += d * f * A * -cos(ph) * sign(sin(ph)); }
        float an2 = atan(q.y, q.x) * 2.0 - r * 0.22 + uT * uSpin; h += 0.55 * sin(an2); h = (h - 0.7) * e; p.y += h * uAmp / uRad * 1.0; n = normalize(vec3(-g.x * uAmp, 1.0, -g.y * uAmp)); vH = h; }
      vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vN = normalMatrix * n; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const W_FS = `uniform sampler2D map; uniform vec3 c0, c1, c2; uniform float uT, uO, uSea, uFoam, uLip, uFlow, uA, uEr, uS; varying vec2 vUv; varying vec3 vN, vV, vW; varying float vH;
    void main() {
      vec3 V = normalize(vV), n = normalize(vN); if (dot(n, V) < 0.0) n = -n; vec2 q = uSea > 0.5 ? vW.xz * 0.06 : vec2(vUv.x * uS, vUv.y * 0.8 - uT * uFlow);
      float a1 = texture2D(map, q + uT * vec2(0.021, 0.034)).r, a2 = texture2D(map, q * 2.3 - uT * vec2(0.05, 0.02)).r, b1 = texture2D(map, q + vec2(0.012, 0.0) + uT * vec2(0.021, 0.034)).r, b2 = texture2D(map, q + vec2(0.0, 0.012) + uT * vec2(0.021, 0.034)).r;
      n = normalize(n + vec3((a1 - b1) * 5.0, (a1 - b2) * 5.0, 0.0)); float fr = pow(1.0 - max(0.0, dot(n, V)), 3.0), h = uSea > 0.5 ? vH * 0.5 + 0.45 : vUv.y; vec3 c = mix(c2, c1, clamp(h * 0.9 + (a2 - 0.5) * 0.7, 0.0, 1.0));
      vec3 L = normalize(vec3(0.3, 0.75, 0.45)); float sp = pow(max(0.0, dot(reflect(-V, n), L)), 36.0); c = mix(c, c0, fr * 0.6); c += sp * 0.9 + c1 * max(0.0, dot(n, L)) * 0.25;
      float g = texture2D(map, q * 1.7 + vec2(uT * 0.03, -uT * 0.02)).g, g2 = texture2D(map, q * 4.1 + 0.3).r, fo;
      if (uSea > 0.5) { float r = length(vUv - 0.5) * 2.0; fo = smoothstep(0.66, 1.05, g * 0.85 + vH * 0.26 + uFoam) + smoothstep(0.88, 0.98, r + (g2 - 0.5) * 0.12) * uLip; } else fo = smoothstep(0.55, 0.95, g * 0.75 + uFoam + (g2 - 0.5) * 0.4) + smoothstep(1.0 - uLip, 1.0, vUv.y + (g2 - 0.5) * uLip * 1.6);
      fo = clamp(fo, 0.0, 1.0); c = mix(c, vec3(0.9, 0.97, 1.0), fo * 0.92); float al = mix(uA, 1.0, clamp(max(fo, fr), 0.0, 1.0));
      if (uEr > 0.0) al *= smoothstep(uEr - 0.1, uEr + 0.12, a2 * 0.75 + 0.2 + (uSea > 0.5 ? 0.0 : 0.22 - vUv.y * 0.34)); al *= uO; gl_FragColor = vec4(c * al, al); }`;
  function water(f, geo, o = {}, parent) {
    const c = o.c || [0xc8f0ff, 0x2f9ad8, 0x0a3f7a], u = uni({ map: noi(), uT: 0, uO: 0, uSea: o.sea ? 1 : 0, uAmp: o.amp || 1, uRad: o.rad || 1, uSpin: o.spin || 0, uFoam: o.foam || 0, uLip: o.lip === undefined ? 0.2 : o.lip, uFlow: o.flow === undefined ? 1 : o.flow, uA: o.a === undefined ? 0.72 : o.a, uEr: 0, uS: o.s || 2, c0: col(c[0]), c1: col(c[1]), c2: col(c[2]) }), m = new THREE.Mesh(geo, mk(W_VS, W_FS, u)); m.fx = u; m.visible = false; m.frustumCulled = false;
    m.at = (t, v, er = 0) => { u.uT.value = t; u.uO.value = v; u.uEr.value = er; m.visible = v > 0.004; }; (parent || f.g).add(m); return m;
  }
  const gSea = () => G('x2sea', () => { const N = MOB ? 60 : 96, M = MOB ? 18 : 30, P = [0, 0, 0], U = [0.5, 0.5], I = [], nr = [0, 1, 0]; for (let j = 1; j <= M; j++) for (let i = 0; i < N; i++) { const a = i / N * TAU, r = j / M; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); nr.push(0, 1, 0); U.push(0.5 + Math.cos(a) * r / 2, 0.5 + Math.sin(a) * r / 2); } for (let i = 0; i < N; i++) I.push(0, 1 + (i + 1) % N, 1 + i); for (let j = 0; j < M - 1; j++) for (let i = 0; i < N; i++) { const a = 1 + j * N + i, b = 1 + j * N + (i + 1) % N; I.push(a, b, a + N, b, b + N, a + N); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nr), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g; });

  // ── 旋捲：沙、煙、風、火都用這一支；u 環向、v 由下到上，密度靠橫向條紋 ──
  const V_FS = `uniform sampler2D map; uniform vec3 c0, c1, c2, uAmb; uniform float uLit, uT, uO, uK, uSp, uTw, uS, uCut, uSeed, uTop, uBot, uHot; varying vec2 vUv; varying vec3 vN, vV;
    void main() { float u = vUv.x * uS + vUv.y * uTw - uT * uSp, v = vUv.y; float s = texture2D(map, vec2(u * 0.5 + uSeed, v * 0.55 + uSeed - uT * 0.05)).b, n = texture2D(map, vec2(u + uSeed, v * 1.3 - uT * uSp * 0.35)).r, m = texture2D(map, vec2(u * 2.0, v * 2.6 - uT * 0.3)).r;
      float f = abs(dot(normalize(vN), normalize(vV))), d = s * 0.55 + n * 0.55 + m * 0.2, a = smoothstep(uCut, uCut + 0.32, d) * pow(f, 0.55) * smoothstep(0.0, uBot, v) * smoothstep(0.0, uTop, 1.0 - v + (n - 0.5) * 0.3);
      float l = clamp(0.35 + (n - 0.5) * 1.6 + s * 0.45 - (1.0 - f) * 0.4, 0.0, 1.0); vec3 c = mix(mix(c2, c1, smoothstep(0.0, 0.55, l)), c0, smoothstep(0.55, 1.0, l)); c *= mix(vec3(1.0), uAmb, uLit) * (1.0 + uHot * smoothstep(0.6, 1.0, d)); a *= uO; gl_FragColor = vec4(c * a, clamp(a * uK, 0.0, 1.0)); }`;
  // 上寬下窄、微微扭腰的漏斗（半徑 1、高 1）
  const gFunnel = (r0 = 0.28, pw = 1.6) => G(`x2fun_${r0}_${pw}`, () => K._loftBuilder().surf(40, 16, (u, v) => { const a = u * TAU, r = r0 + (1 - r0) * Math.pow(v, pw), b = Math.sin(v * 5) * 0.05; return [Math.cos(a) * r + b, v, Math.sin(a) * r + Math.cos(v * 4) * 0.04, 0xffffff]; }).build());
  function vortex(f, geo, c, o = {}, parent) {
    const u = uni({ map: noi(), uT: 0, uO: 0, uK: o.K === undefined ? 1 : o.K, uSp: o.sp || 1, uTw: o.tw || 0, uS: o.s || 3, uCut: o.cut === undefined ? 0.35 : o.cut, uSeed: hs(o.seed || 1, 3), uTop: o.top || 0.3, uBot: o.bot || 0.06, uHot: o.hot || 0, uLit: o.lit === undefined ? ((o.K === undefined ? 1 : o.K) > 0.6 ? 1 : 0) : o.lit, c0: col(c[0]), c1: col(c[1]), c2: col(c[2]) }); u.uAmb = amb; const m = new THREE.Mesh(geo, mk(U_VS, V_FS, u)); m.fx = u; m.visible = false; m.frustumCulled = false;
    m.at = (t, v) => { u.uT.value = t; u.uO.value = v; m.visible = v > 0.004; }; (parent || f.g).add(m); return m;
  }

  // ── 能量罩：邊緣亮、中間透，帶流動紋路；半球或整球 ──
  const D_FS = `uniform sampler2D map; uniform vec3 c0, c1; uniform float uT, uO, uK, uPw, uEr, uFlow; varying vec2 vUv; varying vec3 vN, vV, vP;
    void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))), g = texture2D(map, vec2(vUv.x * 4.0, vUv.y * 2.0 - uT * uFlow)).g, n = texture2D(map, vec2(vUv.x * 3.0 + uT * 0.05, vUv.y * 1.5)).r, i = pow(f, uPw) * 1.1 + g * 0.3 * (0.35 + f); i *= smoothstep(uEr - 0.02, uEr + 0.2, n + 0.02); vec3 c = mix(c1, c0, smoothstep(0.5, 1.1, i)); i *= uO; gl_FragColor = vec4(c * i, clamp(i * uK, 0.0, 1.0)); }`;
  const gDome = () => G('x2dome', () => new THREE.SphereGeometry(1, 48, 20, 0, TAU, 0, PI / 2));
  function shell(f, c, o = {}, parent) {
    const u = uni({ map: noi(), uT: 0, uO: 0, uK: o.K === undefined ? 0.35 : o.K, uPw: o.pw || 2.4, uEr: 0, uFlow: o.flow || 0.3, c0: col(c[0]), c1: col(c[1]) }), m = new THREE.Mesh(o.geo || (o.full ? K._gBall() : gDome()), mk(U_VS, D_FS, u)); m.fx = u; m.visible = false;
    m.at = (t, v, er = 0) => { u.uT.value = t; u.uO.value = v; u.uEr.value = er; m.visible = v > 0.004; }; (parent || f.g).add(m); return m;
  }

  // ── 地面痕跡 ──
  const _dt = {}, can = (k, n, fn) => _dt[k] || (_dt[k] = (() => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2); fn(g, n / 2); return new THREE.CanvasTexture(c); })());
  const tex = {
    // 焦痕：不規則黑斑往外甩
    scorch: () => can('scorch', 512, (g, h) => { for (let i = 0; i < 240; i++) { const a = hs(i) * TAU, r = Math.pow(hs(i, 1), 0.8) * h * 0.6, s = h * (0.07 + hs(i, 2) * 0.17) * (1.2 - r / h); const q = g.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, s); q.addColorStop(0, 'rgba(255,255,255,0.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, 7); g.fill(); } g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineCap = 'round'; for (let i = 0; i < 60; i++) { const a = hs(i, 7) * TAU, r0 = h * (0.3 + hs(i, 8) * 0.2), r1 = h * (0.6 + hs(i, 9) * 0.36); g.lineWidth = 2 + hs(i, 10) * 9; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); } }),
    // 蓮花：三層花瓣線稿
    lotus: () => can('lotus', 1024, (g, h) => { g.strokeStyle = '#fff'; g.lineJoin = 'round'; for (const [n, r0, r1, w, lw, off] of [[16, 0.62, 0.95, 0.17, 4, 0.5], [12, 0.4, 0.78, 0.2, 5, 0], [8, 0.14, 0.52, 0.2, 5, 0.5]]) for (let i = 0; i < n; i++) { g.save(); g.rotate((i + off) / n * TAU); const y0 = r0 * h, y1 = r1 * h, x = w * h * 0.62; const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgba(255,255,255,0.02)'); q.addColorStop(1, 'rgba(255,255,255,0.34)'); g.fillStyle = q; g.lineWidth = lw; g.beginPath(); g.moveTo(0, y0); g.bezierCurveTo(x, y0 + (y1 - y0) * 0.3, x, y0 + (y1 - y0) * 0.75, 0, y1); g.bezierCurveTo(-x, y0 + (y1 - y0) * 0.75, -x, y0 + (y1 - y0) * 0.3, 0, y0); g.fill(); g.stroke(); g.lineWidth = 1.5; g.globalAlpha = 0.6; for (const s of [-0.4, 0, 0.4]) { g.beginPath(); g.moveTo(0, y0 + 8); g.quadraticCurveTo(x * s * 1.2, (y0 + y1) / 2, x * s * 0.35, y1 - 18); g.stroke(); } g.restore(); } g.lineWidth = 6; g.beginPath(); g.arc(0, 0, h * 0.12, 0, 7); g.stroke(); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(Math.cos(i / 9 * TAU) * h * 0.075, Math.sin(i / 9 * TAU) * h * 0.075, 7, 0, 7); g.stroke(); } }),
    // 印文：方框＋單字（反白），地上的印記與印璽底面共用
    seal: (ch) => can('seal' + ch, 512, (g, h) => { g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 22; g.strokeRect(-h * 0.86, -h * 0.86, h * 1.72, h * 1.72); g.lineWidth = 7; g.strokeRect(-h * 0.73, -h * 0.73, h * 1.46, h * 1.46); g.font = `bold ${h * 1.12}px "Kaiti TC","STKaiti","BiauKai",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 0, h * 0.05); for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.fillRect(x * h * 0.795 - 14, y * h * 0.795 - 14, 28, 28); }),
    // 泡沫環
    foam: () => can('foam', 512, (g, h) => { for (let i = 0; i < 620; i++) { const a = hs(i) * TAU, r = h * (0.72 + (hs(i, 1) + hs(i, 4) - 1) * 0.24), s = 2 + hs(i, 2) * 13; g.strokeStyle = `rgba(255,255,255,${0.25 + hs(i, 3) * 0.6})`; g.lineWidth = 1.5 + hs(i, 5) * 2.5; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, 7); g.stroke(); if (i % 3 === 0) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill(); } } }),
    // 衝擊刮痕：往外噴的粗細線
    blast: () => can('blast', 512, (g, h) => { for (let i = 0; i < 90; i++) { const a = hs(i) * TAU, r0 = h * (0.12 + hs(i, 1) * 0.22), r1 = h * (0.5 + hs(i, 2) * 0.48), w = 0.006 + hs(i, 3) * 0.03; const q = g.createRadialGradient(0, 0, r0, 0, 0, r1); q.addColorStop(0, `rgba(255,255,255,${0.35 + hs(i, 4) * 0.5})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(Math.cos(a - w * 0.3) * r0, Math.sin(a - w * 0.3) * r0); g.lineTo(Math.cos(a - w) * r1, Math.sin(a - w) * r1); g.lineTo(Math.cos(a + w) * r1, Math.sin(a + w) * r1); g.lineTo(Math.cos(a + w * 0.3) * r0, Math.sin(a + w * 0.3) * r0); g.fill(); } }),
    // 骷髏鬼面
    ghost: () => can('ghost', 256, (g, h) => { const q = g.createRadialGradient(0, -h * 0.1, h * 0.1, 0, 0, h * 0.95); q.addColorStop(0, 'rgba(255,255,255,0.9)'); q.addColorStop(0.55, 'rgba(255,255,255,0.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, -h * 0.08, h * 0.6, h * 0.8, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const s of [-1, 1]) { g.save(); g.translate(s * h * 0.24, -h * 0.2); g.rotate(s * 0.35); g.beginPath(); g.ellipse(0, 0, h * 0.17, h * 0.13, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.moveTo(0, h * 0.0); g.lineTo(-h * 0.07, h * 0.13); g.lineTo(h * 0.07, h * 0.13); g.fill(); g.beginPath(); g.ellipse(0, h * 0.42, h * 0.2, h * 0.27, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }),
    // 黃符
    charm: () => can('charm', 256, (g, h) => { g.fillStyle = '#e8c04a'; g.fillRect(-h * 0.42, -h, h * 0.84, h * 2); g.strokeStyle = '#a01408'; g.fillStyle = '#a01408'; g.lineWidth = 6; g.strokeRect(-h * 0.35, -h * 0.93, h * 0.7, h * 1.86); g.font = `bold ${h * 0.46}px serif`; g.textAlign = 'center'; g.fillText('敕', 0, -h * 0.46); g.fillText('令', 0, h * 0.02); g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 26; i++) g.lineTo(Math.sin(i * 0.9) * h * 0.2, h * 0.14 + i * h * 0.025); g.stroke(); g.beginPath(); g.arc(0, h * 0.82, h * 0.07, 0, 7); g.stroke(); })
  };
  // decal(f, 貼圖, 顏色, { dark 不發光 })
  function decal(f, t, color, o = {}, parent) {
    const m = new THREE.Mesh(o.face ? K._gFace() : K._gFlat(), new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: o.dark ? THREE.NormalBlending : THREE.AdditiveBlending })); m.position.y = (o.y || 0) + (parent || o.face ? 0 : 0.07); m.renderOrder = o.dark ? -2 : -1; // 墊高一點，才不會被鋪在地上的石板蓋住
    m.o = (v) => { m.material.opacity = v; m.visible = v > 0.004; }; m.r = (R) => m.scale.set(R * 2, o.face ? R * 2 : 1, R * 2); m.visible = false; (parent || f.g).add(m); return m;
  }
  // 實體雕塑零件：半透明只在淡出時打開
  function solid(f, geo, o = {}, parent) { const mt = K._sculptMat(o); mt.fog = false; const m = new THREE.Mesh(geo, mt); m.o = (v) => { m.visible = v > 0.01; const t = v < 0.995; if (mt.transparent !== t) { mt.transparent = t; mt.needsUpdate = true; } mt.opacity = v; }; (parent || f.g).add(m); return m; }
  const tone = (c, k, w = 0) => { const a = [c >> 16 & 255, c >> 8 & 255, c & 255].map((v) => Math.round(Math.max(0, Math.min(255, v * k + (255 - v * k) * w)))); return a[0] << 16 | a[1] << 8 | a[2]; };

  const vivid = (c, k = 1.5) => { const a = [c >> 16 & 255, c >> 8 & 255, c & 255], l = (a[0] + a[1] + a[2]) / 3, b = a.map((v) => Math.round(Math.max(0, Math.min(255, l + (v - l) * k)))); return b[0] << 16 | b[1] << 8 | b[2]; }; // 後製會把中間調洗淡，光效的主色要先加飽和

  K.fx2 = { XR, XRK, XRD, amb, light, vivid, sat, ease, pulse, lerp, ss, back, hs, col, tone, MOB, noi, part, rocks, slash, gArc, gMoon, water, gSea, vortex, gFunnel, shell, gDome, decal, tex, solid, can, mk, uni, U_VS };
})();
