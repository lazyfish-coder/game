// 第二部共用的寫實材質：開場烘焙的岩石貼圖（凹凸、縫隙、裂紋）、三面投影材質、真的像石頭的石頭、碎裂行星、島嶼地表。
// 掛在 MSWorld 上：rockTex、rockMat、gRock、shellPlanet、isleGeo、coreM。
(() => {
  const W = window.MSWorld; if (!W) return; const { K, X, G3, V3, put, isle, NO } = W, { mk, uni, noi, ss, sat, lerp, hs, tone, col, MOB } = X, G = K._efxG, PI = Math.PI, TAU = PI * 2;

  // ══ JS 端的立體雜訊（捏幾何用）══
  const h3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), L = (a, b, t) => a + (b - a) * t; return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w); };
  const fbm = (x, y, z, o = 4) => { let a = 0.5, r = 0; for (let i = 0; i < o; i++) { r += a * vn(x, y, z); x = x * 2.03 + 11.3; y = y * 2.03 + 7.7; z = z * 2.03 + 3.1; a *= 0.5; } return r / (1 - Math.pow(0.5, o)); }, ridge = (x, y, z, o = 4) => 1 - Math.abs(fbm(x, y, z, o) * 2 - 1);

  // ══ 烘焙貼圖：RG 法線、B 高低、A 裂縫距離（1＝正中央）。種類：rock 岩板、ice 冰、lava 熔殼、tile 石磚、wood 木紋、cloth 織品（A＝祥雲刺繡）、skin 皮膚（A＝血脈）、armor 甲（A＝雲雷紋刻線）══
  const KIND = { rock: 0, ice: 1, lava: 2, tile: 3, wood: 4, cloth: 5, skin: 6, armor: 7 }, texs = {}, wait = {};
  const BK_FS = `precision highp float; varying vec2 vUv; uniform float uK;
    float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float vn(vec2 x, float n) { vec2 i = floor(x), f = fract(x); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h1(mod(i, n)), h1(mod(i + vec2(1, 0), n)), f.x), mix(h1(mod(i + vec2(0, 1), n)), h1(mod(i + vec2(1, 1), n)), f.x), f.y); }
    float fb(vec2 u, float n) { float a = 0.5, r = 0.0; for (int i = 0; i < 6; i++) { r += a * vn(u * n + float(i) * 17.0, n); n *= 2.0; a *= 0.5; } return r / 0.984; } float rg(vec2 u, float n) { return 1.0 - abs(fb(u, n) * 2.0 - 1.0); }
    vec4 vr(vec2 x, float n) { vec2 i = floor(x), f = fract(x), mg = vec2(0.0), mr = vec2(0.0); float md = 9.0; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 g = vec2(float(a), float(b)), r = g + h2(mod(i + g, n) + n) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } } float e = 9.0; for (int a = -2; a <= 2; a++) for (int b = -2; b <= 2; b++) { vec2 g = mg + vec2(float(a), float(b)), r = g + h2(mod(i + g, n) + n) - f, k = r - mr; if (dot(k, k) > 1e-5) e = min(e, dot(0.5 * (mr + r), normalize(k))); } return vec4(e, h1(mod(i + mg, n) + 3.7), mr); }
    float cur(vec2 p, float R, float s) { float r = length(p), a = atan(p.y, p.x * s) / 6.28318, d = abs(fract(r / R * 2.3 - a) - 0.5) * R / 2.3; return smoothstep(R * 0.125, R * 0.06, d) * smoothstep(R * 1.0, R * 0.95, r); }
    float cld(vec2 p) { float a = length(p - vec2(0.0, 0.05)) - 0.21, b = length(p - vec2(0.25, -0.09)) - 0.135, c = length(p - vec2(-0.24, -0.10)) - 0.125, d = min(a, min(b, c)), l = smoothstep(0.016, 0.007, abs(d - 0.012)) + 0.7 * smoothstep(0.010, 0.004, abs(d - 0.045)); l += cur(p - vec2(0.0, 0.05), 0.20, 1.0) * step(0.0, min(b, c)) + cur(p - vec2(0.25, -0.09), 0.125, -1.0) * step(b, 0.0) + cur(p - vec2(-0.24, -0.10), 0.115, 1.0) * step(c, 0.0) * step(0.0, b); float t = abs(p.y + 0.27 + 0.03 * sin(p.x * 14.0)); l += smoothstep(0.012, 0.005, t) * smoothstep(0.42, 0.34, abs(p.x)); return min(1.0, l); }
    float scr(vec2 u, vec2 d, float n, float s) { float x = dot(u, d) * n, y = dot(u, vec2(-d.y, d.x)), i = floor(x), f = abs(fract(x) - 0.5 - (h1(vec2(mod(i, n * 40.0), s)) - 0.5) * 0.5); float l = h1(vec2(mod(i, n), s + 3.0)), m = fract(y * 1.0 + l * 7.0); return smoothstep(0.045, 0.0, f) * step(0.72, l) * smoothstep(0.0, 0.06, m) * smoothstep(0.10 + 0.4 * l, 0.02, m); }
    float hgt(vec2 u, out float ck) {
      vec2 w = vec2(fb(u, 5.0), fb(u + 0.37, 5.0)) - 0.5, w2 = vec2(fb(u + 0.11, 14.0), fb(u + 0.63, 14.0)) - 0.5; float f1 = fb(u + 0.2, 6.0), f2 = fb(u + 0.71, 22.0), f3 = fb(u + 0.43, 64.0), h = 0.0; ck = 0.0;
      if (uK < 0.5) { vec2 q = u + w * 0.10 + w2 * 0.028; vec4 a = vr(q * 5.0, 5.0), b = vr(q * 13.0, 13.0), c = vr(q * 34.0, 34.0); vec2 t = h2(vec2(a.y, 4.2) * 57.0) - 0.5, t2 = h2(vec2(b.y, 1.3) * 31.0) - 0.5; float on = step(0.42, fract(a.y * 7.31 + 0.2)), k1 = smoothstep(0.05, 0.0, a.x), k2 = smoothstep(0.06, 0.0, b.x) * on, k3 = smoothstep(0.09, 0.0, c.x) * step(0.55, fract(b.y * 5.7)); h = 0.5 + dot(a.zw, t) * 0.42 + (dot(b.zw, t2) * 0.22 + (b.y - 0.5) * 0.12) * on + (f1 - 0.5) * 0.36 + (f2 - 0.5) * 0.24 + (f3 - 0.5) * 0.12 + (c.y - 0.5) * 0.05 * on - k1 * 0.34 - k2 * 0.16 - k3 * 0.07; ck = max(smoothstep(0.16, 0.0, a.x), smoothstep(0.12, 0.0, b.x) * on * 0.8); }
      else if (uK < 1.5) { vec2 q = u + w * 0.16; vec4 a = vr(q * 4.0, 4.0), b = vr(q * 11.0 + w2 * 1.2, 11.0); vec2 t = h2(vec2(a.y, 2.2) * 37.0) - 0.5; float k1 = smoothstep(0.022, 0.0, a.x), k2 = smoothstep(0.018, 0.0, b.x) * step(0.5, fract(a.y * 5.3 + b.y)); h = 0.55 + dot(a.zw, t) * 0.34 + (f1 - 0.5) * 0.22 + (f2 - 0.5) * 0.07 + pow(rg(u + 0.3, 9.0), 6.0) * 0.07 - k1 * 0.22 - k2 * 0.10; ck = max(smoothstep(0.10, 0.0, a.x), smoothstep(0.06, 0.0, b.x) * step(0.5, fract(a.y * 5.3 + b.y)) * 0.85); }
      else if (uK < 2.5) { vec2 q = u + w * 0.13 + w2 * 0.03; vec4 a = vr(q * 6.0, 6.0), b = vr(q * 19.0, 19.0); float d = smoothstep(0.0, 0.42, a.x), rp = sin((a.z * 3.0 + a.w * 2.0 + w2.x * 9.0) * 14.0) * 0.5 + 0.5; h = 0.12 + 0.62 * d + (f1 - 0.5) * 0.22 + (f2 - 0.5) * 0.18 + (f3 - 0.5) * 0.10 + rp * 0.045 * d - smoothstep(0.05, 0.0, b.x) * 0.09 * step(0.4, b.y); ck = smoothstep(0.17, 0.0, a.x + (f2 - 0.5) * 0.05); }
      else if (uK < 3.5) { vec2 g = u * 6.0; g.x += mod(floor(g.y), 2.0) * 0.5; vec2 id = floor(g), f = fract(g); float r = h1(mod(id, 6.0) + 5.0), e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) + (f2 - 0.5) * 0.018, k = smoothstep(0.030, 0.012, e); vec2 t = h2(mod(id, 6.0) + 9.0) - 0.5; vec4 b = vr((u + w * 0.08) * 9.0, 9.0); float c2 = smoothstep(0.022, 0.0, b.x) * step(0.72, r); h = 0.6 + dot(f - 0.5, t) * 0.10 + (r - 0.5) * 0.10 + (f1 - 0.5) * 0.05 + (f2 - 0.5) * 0.05 + (f3 - 0.5) * 0.045 - k * 0.42 - c2 * 0.22 + smoothstep(0.03, 0.07, e) * 0.04; ck = max(smoothstep(0.07, 0.0, e), c2 * 0.7); }
      else if (uK < 4.5) { vec2 q = vec2(u.x + w.x * 0.05, u.y + w.y * 0.22), g = vec2(q.x * 24.0, q.y * 3.0); float a = fb(vec2(q.x, q.y * 0.25), 28.0), b = rg(vec2(q.x * 1.0, q.y * 0.25) + 0.2, 16.0); vec4 v = vr(vec2(q.x * 9.0, q.y * 2.0) + w2 * 0.7, 18.0); h = 0.3 + 0.5 * pow(b, 2.0) + (a - 0.5) * 0.5 + (f3 - 0.5) * 0.10 - smoothstep(0.07, 0.0, v.x) * 0.3; ck = smoothstep(0.12, 0.0, v.x); }
      else if (uK < 5.5) { vec2 g = u * 3.0, id = floor(g); g.x += mod(id.y, 2.0) * 0.5; id = floor(g); vec2 f = fract(g) - 0.5; float r = h1(mod(id, 3.0) + 2.0); if (r > 0.5) f.x = -f.x; f *= 1.02 + 0.25 * r; ck = cld(f); float tw = sin(6.28318 * (u.x * 150.0 + u.y * 75.0)) * 0.5 + 0.5, cr = pow(rg(u + w * 0.16, 4.0), 5.0), c2 = pow(rg(u * vec2(1.0, 1.0) + w2 * 0.06 + 0.4, 9.0), 6.0); h = 0.52 + (f1 - 0.5) * 0.5 + (f2 - 0.5) * 0.14 + cr * 0.20 + c2 * 0.07 + tw * 0.035 + ck * 0.10 + (f3 - 0.5) * 0.05; }
      else if (uK < 6.5) { vec4 a = vr((u + w2 * 0.02) * 40.0, 40.0), b = vr((u + w * 0.05) * 11.0, 11.0); float v = rg(u + w * 0.24, 4.0), v2 = rg(u + 0.4 + w2 * 0.08, 9.0), wr = pow(rg(u + w * 0.10 + 0.17, 7.0), 4.0); ck = max(smoothstep(0.90, 1.0, v), smoothstep(0.93, 1.0, v2) * 0.75); h = 0.50 + (f1 - 0.5) * 0.50 + (f2 - 0.5) * 0.26 + (f3 - 0.5) * 0.14 + smoothstep(0.0, 0.22, a.x) * 0.055 + smoothstep(0.0, 0.10, b.x) * 0.06 - wr * 0.13 + ck * 0.13; }
      else { vec2 g = u * 6.0, id = floor(g), f = fract(g) - 0.5; float r = h1(mod(id, 6.0) + 3.0), q; if (r > 0.5) f.x = -f.x; if (fract(r * 7.0) > 0.5) f.y = -f.y; if (fract(r * 13.0) > 0.5) f = f.yx; float s = max(abs(f.x), abs(f.y)); if (abs(f.x) > abs(f.y)) q = (f.x > 0.0 ? 0.0 : 0.5) + 0.125 * f.y / f.x; else q = (f.y > 0.0 ? 0.25 : 0.75) - 0.125 * f.x / f.y; float sp = fract(s * 5.6 - q), ln = smoothstep(0.30, 0.46, sp) * smoothstep(0.98, 0.84, sp) * step(s, 0.455) * smoothstep(0.03, 0.06, s); ln = max(ln, smoothstep(0.468, 0.482, s)); ck = ln;
        vec4 a = vr((u + w * 0.05) * 9.0, 9.0), b = vr(u * 24.0, 24.0); float sc = scr(u, vec2(3.0, 11.0), 5.0, 1.0) + scr(u, vec2(-9.0, 4.0), 6.0, 2.0) + scr(u, vec2(13.0, 5.0), 4.0, 5.0) + scr(u, vec2(2.0, -7.0), 9.0, 7.0), pt = smoothstep(0.30, 0.05, length(b.zw)) * step(0.86, b.y); h = 0.70 + (f1 - 0.5) * 0.16 + (f2 - 0.5) * 0.08 + (f3 - 0.5) * 0.04 + dot(a.zw, a.zw) * 0.14 - sc * 0.10 - pt * 0.10 - ln * 0.24; }
      return h; }
    void main() { float c, q, e = 1.0 / 1024.0, h = hgt(vUv, c), hx = hgt(vUv + vec2(e, 0.0), q), hy = hgt(vUv + vec2(0.0, e), q); vec2 n = vec2(h - hx, h - hy) * 16.0; n /= sqrt(1.0 + dot(n, n)); gl_FragColor = vec4(n * 0.5 + 0.5, clamp(h, 0.0, 1.0), c); }`;
  function rockTex(kind = 'rock') { // 沒有顯示卡（測試）時回傳 null，材質會退回只有頂點色
    if (texs[kind]) return texs[kind]; const rd = window.MSW && window.MSW.renderer; if (!rd || !rd.setRenderTarget || !THREE.WebGLRenderTarget || !THREE.OrthographicCamera) return null;
    const n = MOB ? 512 : 1024, rt = new THREE.WebGLRenderTarget(n, n, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: MOB ? 2 : 8, depthBuffer: false }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), m = new THREE.ShaderMaterial({ uniforms: { uK: { value: KIND[kind] || 0 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: BK_FS, blending: THREE.NoBlending, depthTest: false, depthWrite: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q);
    const old = rd.getRenderTarget(), a = rd.autoClear, s = rd.shadowMap && rd.shadowMap.autoUpdate; if (rd.shadowMap) rd.shadowMap.autoUpdate = false; rd.setRenderTarget(rt); rd.render(sc, cam); rd.setRenderTarget(old); rd.autoClear = a; if (rd.shadowMap) rd.shadowMap.autoUpdate = s; m.dispose(); q.geometry.dispose(); (wait[kind] || []).forEach((f) => f(rt.texture)); return (texs[kind] = rt.texture);
  }
  const later = (kind, f) => { const t = rockTex(kind); if (t) f(t); else (wait[kind] = wait[kind] || []).push(f); };

  // ══ 岩石材質：三面投影、兩種尺度的凹凸、縫隙陰影、只有某幾區會發光的裂縫、映出真正天空的光澤 ══
  // o：{ kind, s 大紋理幾公尺一片, s2 細節幾公尺一片, n 凹凸, glow 裂光強度, gw 裂縫寬 0~1, gm 哪些地方發光（越大越多）, hot, warm, env 映天, sky, rough, metal, rim, rimC, emissive, ei, top:[顏色, 量], flow 光往外流, heat 幾何自帶熱度, side, loc 會動的東西用：斑紋跟著物體走（倍率）, xr 擋在你前面時自動挖洞, fd 可以整個變半透明（m.fx.uFd.value 0..1，要一件一份材質）, ao 明暗斑駁的程度（0 素面～1） }
  function rockMat(o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: o.color || 0xffffff, vertexColors: true, metalness: o.metal || 0, roughness: o.rough === undefined ? 0.92 : o.rough, side: o.side === undefined ? THREE.FrontSide : o.side, emissive: o.emissive || 0, emissiveIntensity: o.ei === undefined ? 0.4 : o.ei }), top = o.top || [0, 0];
    const u = { uRT: { value: null }, uNz: { value: noi() }, uSc: { value: V3(1 / (o.s || 24), 1 / (o.s2 || 5.3), o.n === undefined ? 1 : o.n) }, uGl: { value: V3(o.glow || 0, o.gw === undefined ? 0.35 : o.gw, o.gm === undefined ? 0.5 : o.gm) }, uFl: { value: o.flow || 0 }, uHot: { value: col(o.hot || 0xffe8c0) }, uWarm: { value: col(o.warm || 0xff5010) }, uCube: { value: null }, uEnv: { value: o.env || 0 }, uRm: { value: o.rim || 0 }, uRmC: { value: col(o.rimC || 0xffffff) }, uTop: { value: col(top[0]) }, uTopK: { value: top[1] }, uHeat: { value: o.heat || 0 }, uT: K._fxTime, uOn: { value: 0 }, uAo: { value: o.ao === undefined ? 1 : o.ao } }, xr = (o.loc || o.xr) && window.MS3D; if (xr) u.uXr = xr.XR; if (o.fd) u.uFd = { value: 1 };
    later(o.kind || 'rock', (t) => { u.uRT.value = t; u.uOn.value = 1; }); if (o.sky) o.sky.use((t) => { u.uCube.value = t; }); m.fx = u; m.extensions = { derivatives: true };
    m.defines = Object.assign(m.defines || {}, { USE_UV: '' }); if (o.sky && o.env) m.defines.MS_ENV = ''; if (o.glow) m.defines.MS_GLOW = ''; if (MOB) m.defines.MS_LOW = ''; if (o.loc) m.defines.MS_LOCAL = o.loc.toFixed(2); if (o.fd) m.defines.MS_FD = '';
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec3 vMP, vMN, vMX, vMY, vMZ; varying vec2 vWG;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { mat3 mm = mat3(modelMatrix); vec3 q = position, nn = normal;
        #ifdef USE_INSTANCING
          mat3 im = mat3(instanceMatrix); mm = mm * im; q += instanceMatrix[3].xyz * 0.37 / max(0.001, length(im[0]));
        #endif
          vec3 sc = vec3(length(mm[0]), length(mm[1]), length(mm[2])); vMP = q * sc; vMN = normalize(nn / sc); mat3 vm = mat3(viewMatrix) * mm;
        #ifdef USE_SKINNING
          vm = vm * mat3(skinMatrix);
        #endif
          vMX = normalize(vm[0]); vMY = normalize(vm[1]); vMZ = normalize(vm[2]);
          vec4 wg = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wg = instanceMatrix * wg;
        #endif
          vWG = (modelMatrix * wg).xz;
        #ifdef MS_LOCAL
          vWG = (vMP.xz + vMP.yy * vec2(0.63, 0.37)) * MS_LOCAL;
        #endif
        }`);
      if (xr) sh.fragmentShader = `#ifdef MS_FD\nuniform float uFd;\n#endif\n` + xr.XR_H + sh.fragmentShader.replace('#include <clipping_planes_fragment>', xr.XR_F + `\n#ifdef MS_FD\n if (uFd < 0.99 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > uFd) discard;\n#endif`); sh.fragmentShader = `uniform sampler2D uRT, uNz; uniform samplerCube uCube; uniform vec3 uSc, uGl, uHot, uWarm, uRmC, uTop; uniform float uEnv, uRm, uTopK, uFl, uT, uHeat, uOn, uAo; varying vec3 vMP, vMN, vMX, vMY, vMZ; varying vec2 vWG; vec3 mDN; float mCk, mMk, mHg, mGw;
        vec4 mTri(vec3 p, vec3 w, float k) { vec4 a = vec4(0.5, 0.5, 0.5, 0.0), b = a, c = a; a = texture2D(uRT, p.zy); b = texture2D(uRT, p.xz); c = texture2D(uRT, p.xy); vec3 x = a.xyz * 2.0 - 1.0, y = b.xyz * 2.0 - 1.0, z = c.xyz * 2.0 - 1.0; mDN += k * (w.x * vec3(0.0, x.y, x.x) + w.y * vec3(y.x, 0.0, y.y) + w.z * vec3(z.x, z.y, 0.0)); return a * w.x + b * w.y + c * w.z; }
      ` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        mDN = vec3(0.0); mCk = 0.0; mMk = 0.0; mHg = 0.5; mGw = 0.3; if (uOn > 0.5) { vec3 tw = pow(abs(normalize(vMN)), vec3(5.0)); tw /= tw.x + tw.y + tw.z; vec4 mc = texture2D(uNz, vWG * 0.0047), md = texture2D(uNz, vWG * 0.0131 + 0.37); vec4 ta = mTri(vMP * uSc.x, tw, 1.0);
        #ifdef MS_LOW
          vec4 tb = ta;
        #else
          vec4 tb = mTri(vMP * uSc.y + 0.31, tw, 0.75);
        #endif
          mHg = ta.b; mCk = ta.a; float ao = mix(0.34, 1.24, smoothstep(0.12, 0.78, ta.b)) * mix(0.62, 1.2, smoothstep(0.15, 0.85, tb.b)); diffuseColor.rgb *= mix(1.0, ao * (0.62 + 0.62 * mc.r) * (0.8 + 0.4 * md.r) * (1.0 - 0.55 * smoothstep(0.5, 1.0, ta.a)), uAo);
          float up = normalize(vMN).y * 0.5 + 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, uTop * (0.7 + 0.6 * tb.b), uTopK * smoothstep(0.62, 0.95, up) * smoothstep(0.30, 0.62, ta.b * 0.6 + mc.r * 0.5));
          mMk = smoothstep(1.02 - uGl.z, 1.30 - uGl.z, mc.r * 0.75 + md.g * 0.35 + 0.1); vec4 me = texture2D(uNz, vWG * 0.031 + 0.7); mGw = uGl.y * (0.35 + 1.1 * me.r * me.r + 0.35 * mMk); mMk *= 0.25 + 1.1 * smoothstep(0.3, 0.68, me.r); }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * (0.78 + 0.44 * mHg), 0.05, 1.0);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (vMX * mDN.x + vMY * mDN.y + vMZ * mDN.z) * uSc.z * faceDirection2);`.replace('faceDirection2', '1.0'))
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 vd = normalize(vViewPosition); float nv = max(0.0, dot(normal, vd)), fr = pow(1.0 - nv, 3.0); totalEmissiveRadiance += uRmC * fr * uRm * (0.35 + 0.65 * mHg);
        #ifdef MS_GLOW
          float pu = 0.72 + 0.28 * sin(uT * 1.6 - length(vWG) * 0.02) + uFl * 0.8 * pow(0.5 + 0.5 * sin(uT * 1.3 - length(vMP.xz) * 0.045), 6.0), ck = smoothstep(1.0 - mGw, 1.0, mCk); totalEmissiveRadiance += (mix(uWarm, uHot, ck * ck) * ck * 1.5 + uWarm * mCk * mCk * 0.22) * mMk * uGl.x * pu;
        #endif
          if (uHeat > 0.0) { float ht = max(0.0, vUv.x) * (0.7 + 0.6 * mHg); totalEmissiveRadiance += mix(uWarm, uHot, smoothstep(0.55, 1.1, ht)) * pow(ht, 1.6) * uHeat; }
        #ifdef MS_ENV
          vec3 wr = inverseTransformDirection(reflect(-vd, normal), viewMatrix); vec3 en = textureCube(uCube, wr, 1.0 + 5.0 * roughnessFactor).rgb; totalEmissiveRadiance += en * uEnv * mix(vec3(0.05 + 0.95 * pow(1.0 - nv, 5.0)) * (1.0 - 0.75 * roughnessFactor) + 0.06, diffuseColor.rgb * 1.25, metalnessFactor) * (0.4 + 0.8 * mHg);
        #endif
        }`);
    };
    return m;
  }

  // ══ 石頭：先被切掉好幾刀（平整的斷面），再加起伏；法線用差分算，稜線才會利 ══
  // o：{ d 細緻度, cut 幾刀, s:[x,y,z] 比例, rug 粗糙, deep 切多深 }
  const seedDir = (i, sd) => { const u = hs(i, sd) * 2 - 1, a = hs(i, sd + 0.37) * TAU, k = Math.sqrt(1 - u * u); return [Math.cos(a) * k, u, Math.sin(a) * k]; };
  function rockFn(sd, o = {}) {
    const cut = o.cut === undefined ? 12 : o.cut, deep = o.deep || 0.3, rug = o.rug === undefined ? 1 : o.rug, S = o.s || [1, 1, 1], P = Array.from({ length: cut }, (_, i) => [...seedDir(i, sd * 3.1 + 1), 1 - deep * (0.35 + 0.65 * hs(i, sd + 9))]), ox = sd * 7.3;
    return (x, y, z) => { let r = 0.86 + 0.34 * vn(x * 1.4 + ox, y * 1.4, z * 1.4), px = x * r, py = y * r, pz = z * r; for (const q of P) { const k = px * q[0] + py * q[1] + pz * q[2] - q[3]; if (k > 0) { const m = k * 0.94; px -= q[0] * m; py -= q[1] * m; pz -= q[2] * m; } } const e = ((ridge(px * 2.3 + ox, py * 2.3, pz * 2.3, 3) - 0.6) * 0.11 + (vn(px * 7 + ox, py * 7, pz * 7) - 0.5) * 0.045) * rug, l = Math.hypot(px, py, pz) || 1, k = 1 + e / l; return [px * k * S[0], py * k * S[1], pz * k * S[2]]; };
  }
  function icoPts(d) { return G(`msico_${d}`, () => { const g = new THREE.IcosahedronGeometry(1, d), A = g.attributes.position.array, M = new Map(), P = [], I = []; for (let i = 0; i < A.length; i += 3) { const k = `${Math.round(A[i] * 5e3)},${Math.round(A[i + 1] * 5e3)},${Math.round(A[i + 2] * 5e3)}`; let j = M.get(k); if (j === undefined) { j = P.length / 3; M.set(k, j); const l = Math.hypot(A[i], A[i + 1], A[i + 2]) || 1; P.push(A[i] / l, A[i + 1] / l, A[i + 2] / l); } I.push(j); } return { P, I }; }); }
  // 直接寫進頂點陣列，可以把很多顆石頭併成一個網格
  function rockBuild() {
    const P = [], N = [], C = [], U = [], I = [], api = {
      add(sd, x, y, z, s, c = 0x8a8a8a, o = {}) { // s：數字或 [x,y,z]；o.r＝[轉x,轉y,轉z]
        const q = icoPts(o.d || 7), f = rockFn(sd, o), S = Array.isArray(s) ? s : [s, s, s], b = P.length / 3, cr = (c >> 16 & 255) / 255, cg = (c >> 8 & 255) / 255, cb = (c & 255) / 255, R = o.r || [0, 0, 0], [cx, sx, cy, sy, cz, sz] = [Math.cos(R[0]), Math.sin(R[0]), Math.cos(R[1]), Math.sin(R[1]), Math.cos(R[2]), Math.sin(R[2])];
        const rot = (v) => { let [a, d, e] = v, t; t = a * cz - d * sz; d = a * sz + d * cz; a = t; t = d * cx - e * sx; e = d * sx + e * cx; d = t; t = a * cy + e * sy; e = -a * sy + e * cy; return [t, d, e]; }, at = (i, j, k) => { const v = f(i, j, k); return [v[0] * S[0], v[1] * S[1], v[2] * S[2]]; };
        for (let i = 0; i < q.P.length; i += 3) { const a = q.P[i], d = q.P[i + 1], e = q.P[i + 2], l = Math.abs(d) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let t1 = [l[1] * e - l[2] * d, l[2] * a - l[0] * e, l[0] * d - l[1] * a]; const tl = Math.hypot(...t1); t1 = t1.map((v) => v / tl); const t2 = [d * t1[2] - e * t1[1], e * t1[0] - a * t1[2], a * t1[1] - d * t1[0]], h = 0.035, nm = (v) => { const m = Math.hypot(...v); return v.map((w) => w / m); }, p0 = at(a, d, e), pa = at(...nm([a + t1[0] * h, d + t1[1] * h, e + t1[2] * h])), pb = at(...nm([a + t2[0] * h, d + t2[1] * h, e + t2[2] * h])), u = pa.map((v, j) => v - p0[j]), w = pb.map((v, j) => v - p0[j]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const nl = Math.hypot(...n) || 1; n = n.map((v) => v / nl); if (n[0] * p0[0] + n[1] * p0[1] + n[2] * p0[2] < 0) n = n.map((v) => -v);
          const pr = rot(p0), nr = rot(n), m = 0.72 + 0.5 * vn(p0[0] / S[0] * 3 + sd, p0[1] / S[1] * 3, p0[2] / S[2] * 3); P.push(pr[0] + x, pr[1] + y, pr[2] + z); N.push(...nr); C.push(cr * m, cg * m, cb * m); U.push(o.heat ? o.heat(pr, nr) : 0, 0); }
        for (const i of q.I) I.push(b + i); return api;
      },
      build() { const g = new THREE.BufferGeometry(), at = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('uv', U, 2); g.setIndex(I); return g; }
    }; return api;
  }
  const gRock = (sd, o = {}) => G(`msrk_${sd}_${o.d || 7}_${o.cut === undefined ? 12 : o.cut}_${(o.s || [1, 1, 1]).join('_')}_${o.c || 0}_${o.rug === undefined ? 1 : o.rug}`, () => rockBuild().add(sd, 0, 0, 0, 1, o.c || 0xb0b0b0, o).build());

  // ══ 滾燙的星核：用立體座標取樣，不會有極點的圈圈 ══
  const coreM = (core) => mk('varying vec3 vP, vN, vV; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', NO + 'uniform float uT; uniform vec3 c0, c1, c2; varying vec3 vP, vN, vV; void main() { vec3 p = normalize(vP) * 2.6, w = vec3(fb(p + uT * 0.05), fb(p + 5.2 - uT * 0.04), fb(p + 9.1)); float a = fb(p * 1.6 + w * 2.6 + uT * 0.03), r = 1.0 - abs(fb(p * 3.2 + w * 2.0 - uT * 0.05) * 2.0 - 1.0), f = max(0.0, dot(normalize(vN), normalize(vV))); float i = a * 0.62 + pow(r, 5.0) * 0.55 + f * 0.22; vec3 c = mix(c2, c1, smoothstep(0.28, 0.62, i)); c = mix(c, c0, smoothstep(0.62, 1.02, i)); c += c1 * pow(1.0 - f, 3.0) * 0.8; gl_FragColor = vec4(c * 1.3, 1.0); }', uni({ c0: col(core[0]), c1: col(core[1]), c2: col(core[2]) }), { transparent: false, premultipliedAlpha: false, depthWrite: true, side: THREE.FrontSide, fog: false });

  // ══ 碎裂的行星：外殼照板塊裂開往外飄，斷面看得到地層，越往裡越燙 ══
  function shellPlanet(o = {}) {
    const { n = 26, c = [0x4a4058, 0x6a5a78, 0x2c2438], open = [0.5, 0.35, 0.8], gap = 0.5, seed = 1, core = [0xfff0c0, 0xff6a20, 0x5a0c04], size = 200 } = o, det = o.det || (MOB ? 15 : 30), g = G3(), P = [], N = [], C = [], U = [], op = V3(...open).normalize(), cen = Array.from({ length: n }, (_, i) => V3(...seedDir(i, seed))), { P: A, I: F } = icoPts(det), nv = A.length / 3;
    const cr = Array.from({ length: 16 }, (_, i) => [...seedDir(i, seed + 5), 0.05 + Math.pow(hs(i, seed + 6), 2) * 0.24]), rad = (x, y, z) => { let r = 1 + (ridge(x * 2.4 + seed, y * 2.4, z * 2.4, 4) - 0.62) * 0.075 + (fbm(x * 9 + seed, y * 9, z * 9, 3) - 0.5) * 0.02; for (const q of cr) { const d = Math.acos(Math.max(-1, Math.min(1, x * q[0] + y * q[1] + z * q[2]))) / q[3]; if (d < 1.4) r += d < 1 ? -0.10 * q[3] * 2 * (1 - d * d) : 0.05 * q[3] * 2 * (1 - (d - 1) / 0.4); } return r; };
    const R = new Float32Array(nv), NR = new Float32Array(nv * 3), CO = new Float32Array(nv * 3), own = new Int16Array(nv), pal = c.map((v) => [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]);
    for (let i = 0; i < nv; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2], r = R[i] = rad(x, y, z), l = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let t = [l[1] * z - l[2] * y, l[2] * x - l[0] * z, l[0] * y - l[1] * x]; const tl = Math.hypot(...t); t = t.map((v) => v / tl); const b = [y * t[2] - z * t[1], z * t[0] - x * t[2], x * t[1] - y * t[0]], h = 0.02, r1 = rad(x + t[0] * h, y + t[1] * h, z + t[2] * h), r2 = rad(x + b[0] * h, y + b[1] * h, z + b[2] * h), d1 = (r1 - r) / h, d2 = (r2 - r) / h; let q = [x - t[0] * d1 - b[0] * d2, y - t[1] * d1 - b[1] * d2, z - t[2] * d1 - b[2] * d2]; const ql = Math.hypot(...q); NR.set(q.map((v) => v / ql), i * 3); const m = fbm(x * 1.8 + seed * 3, y * 1.8, z * 1.8, 4), k = sat((m - 0.3) / 0.4) * (pal.length - 1), i0 = Math.floor(k), i1 = Math.min(pal.length - 1, i0 + 1), f = k - i0, br = 0.75 + (r - 0.96) * 5; for (let j = 0; j < 3; j++) CO[i * 3 + j] = (pal[i0][j] * (1 - f) + pal[i1][j] * f) * br;
      const wx = x + (vn(x * 5, y * 5, z * 5 + seed) - 0.5) * 0.24, wy = y + (vn(x * 5 + 9, y * 5, z * 5) - 0.5) * 0.24, wz = z + (vn(x * 5, y * 5 + 9, z * 5) - 0.5) * 0.24; let bi = 0, bd = -9; cen.forEach((v, j) => { const d = v.x * wx + v.y * wy + v.z * wz + hs(j, 9) * 0.1; if (d > bd) { bd = d; bi = j; } }); own[i] = bi; }
    const tri = {}; for (let i = 0; i < F.length; i += 3) { const a = own[F[i]], b = own[F[i + 1]], d = own[F[i + 2]], j = a === b || a === d ? a : b === d ? b : a; (tri[j] = tri[j] || []).push([F[i], F[i + 1], F[i + 2]]); }
    const push = (p, nn, cl, ht) => { P.push(...p); N.push(...nn); C.push(...cl); U.push(ht, 0); }, th = [1, 0.93, 0.86, 0.77], HT = [0, 0.1, 0.42, 1], SC = [[0.30, 0.26, 0.24], [0.20, 0.15, 0.13], [0.30, 0.14, 0.08], [0.5, 0.2, 0.06]];
    Object.keys(tri).forEach((j) => { const q = cen[j], f = q.dot(op), aw = f < 0.02 ? 0 : Math.pow(ss(0.0, 1, f), 1.3) * gap * (0.45 + 0.75 * hs(+j, 5)) + 0.02, ax = [q.x * aw, q.y * aw, q.z * aw], tl = aw ? (hs(+j, 21) - 0.5) * 0.34 * ss(0.1, 0.8, f) : 0, ca = Math.cos(tl), sa = Math.sin(tl), E = {}, rt = (p) => { const dx = p[0] - q.x, dy = p[1] - q.y; return [q.x + dx * ca - dy * sa, q.y + dx * sa + dy * ca, p[2]]; }, V = (i, k) => { const r = k === 0 ? R[i] : th[k] + (hs(i, k * 3 + 1) - 0.5) * 0.02, w = rt([A[i * 3] * r, A[i * 3 + 1] * r, A[i * 3 + 2] * r]); return [w[0] + ax[0], w[1] + ax[1], w[2] + ax[2]]; }, nr = (i) => { const w = [NR[i * 3], NR[i * 3 + 1], NR[i * 3 + 2]]; return [w[0] * ca - w[1] * sa, w[0] * sa + w[1] * ca, w[2]]; }, cl = (i) => [CO[i * 3], CO[i * 3 + 1], CO[i * 3 + 2]];
      tri[j].forEach(([a, b, d]) => { for (const i of [a, b, d]) push(V(i, 0), nr(i), cl(i), 0); for (const i of [d, b, a]) push(V(i, 3), nr(i).map((v) => -v), SC[3], 0.75 + 0.35 * hs(i, 4)); for (const [u, v] of [[a, b], [b, d], [d, a]]) { const k1 = v + '|' + u; if (E[k1]) delete E[k1]; else E[u + '|' + v] = [u, v]; } });
      Object.values(E).forEach(([a, b]) => { for (let k = 0; k < 3; k++) { const p = [V(b, k), V(a, k), V(a, k + 1), V(b, k + 1)], u = p[1].map((v, i) => v - p[0][i]), w = p[3].map((v, i) => v - p[0][i]); let m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...m) || 1; m = m.map((v) => v / l); [[0, k], [1, k], [2, k + 1], [0, k], [2, k + 1], [3, k + 1]].forEach(([i, h]) => push(p[i], m, SC[h], HT[h] * (0.8 + 0.4 * hs(a, h)))); } }); });
    const geo = new THREE.BufferGeometry(), at = (k, a, s) => geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('uv', U, 2);
    const m = put(g, geo, rockMat(Object.assign({ s: size * 0.62, s2: size * 0.17, n: 0.9, heat: 1.5, hot: core[0], warm: core[1], glow: 0.7, gw: 0.3, gm: 0.45, rim: 0.4, rimC: core[1], side: THREE.DoubleSide }, o.mat || {}))); m.material.fog = false; const sh = put(g, new THREE.SphereGeometry(0.66, 56, 40), coreM(core));
    const f = K._efx(), gl = f.sprite(core[1], 0.7, 4.2), g2 = f.sprite(core[0], 0.5, 2.0); g.add(f.g); g.tick = (t) => { sh.material.fx.uT.value = t; gl.material.opacity = 0.4 + 0.07 * Math.sin(t * 0.8); g2.material.opacity = 0.3 + 0.06 * Math.sin(t * 1.3); }; g.shellM = m; return g;
  }

  // ══ 島嶼地表：中央平整、越靠邊越碎，外緣沉進鏡面；細節交給 rockMat ══
  function isleGeo(n, cs, o = {}) {
    const seg = o.seg || 120, rn = o.rn || 40, r1 = n.R * 1.16 + (n.ramp || 26) + 4, sd = n.x * 0.013 + n.z * 0.017, P = [], N = [], C = [], U = [], I = [], pal = cs.map((v) => [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]);
    const H = (x, z) => { const r = Math.hypot(x, z), h = isle(n, n.x + x, n.z + z), rim = ss(n.R * 0.9, n.R * 1.08, r) * (1 - ss(0.93, 1, r / r1)); return h - 0.05 + rim * ((ridge((x + n.x) * 0.045, sd, (z + n.z) * 0.045, 4) - 0.66) * 5.2 + (fbm((x + n.x) * 0.16, sd, (z + n.z) * 0.16, 3) - 0.5) * 1.8) * (h > 0.4 ? 1 : 0.35) - ss(0.9, 1, r / r1) * 3.4; };
    for (let j = 0; j <= rn; j++) for (let i = 0; i < seg; i++) { const v = j / rn, r = (v < 0.5 ? v * 1.24 : 0.62 + (v - 0.5) * 0.76) * r1, a = (i + (j % 2) * 0.5) / seg * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, y = H(x, z), e = 1.4, dx = (H(x + e, z) - H(x - e, z)) / (2 * e), dz = (H(x, z + e) - H(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz), m = fbm((x + n.x) * 0.021, sd, (z + n.z) * 0.021, 4), k = sat((m - 0.28) / 0.44) * (pal.length - 1), i0 = Math.floor(k), i1 = Math.min(pal.length - 1, i0 + 1), f = k - i0; P.push(x, y, z); N.push(-dx / l, 1 / l, -dz / l); U.push(0, 0); for (let q = 0; q < 3; q++) C.push(pal[i0][q] * (1 - f) + pal[i1][q] * f); }
    for (let j = 0; j < rn; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; if (j % 2) I.push(a, b, d, a, d, c); else I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(), at = (k, q, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(q), s)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('uv', U, 2); g.setIndex(I); return g;
  }
  Object.assign(W, { rockTex, later, rockMat, rockFn, rockBuild, gRock, icoPts, shellPlanet, isleGeo, coreM, vn, fbm, ridge, seedDir });
})();
