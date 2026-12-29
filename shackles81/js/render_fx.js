// 畫面後製：場景先畫到浮點畫布，再加上接觸陰影（SSAO）、柔光、電影調色與暗角。
// level：2＝全開（電腦）、1＝只有柔光與調色（手機／較慢的電腦）、0＝關閉；不支援時自動退回直接繪製。
(() => {
  const VS = 'varying vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  let R = null, fail = false; const F = { level: 2, render, off: false };
  const mat = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 v;\n' + fs, depthTest: false, depthWrite: false, fog: false });
  function init(r) {
    const half = r.capabilities.isWebGL2 && r.extensions.get('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, V = () => ({ value: null }), P = () => ({ value: new THREE.Vector2() });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad);
    R = { half, quad, sc, cam: new THREE.Camera(), w: 0, h: 0, lv: -1, rt: {} };
    R.ao = mat(`uniform sampler2D tD; uniform vec2 uPx, uNF, uTan;
      float lz(vec2 p) { float d = texture2D(tD, p).r * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - d * (uNF.y - uNF.x)); }
      vec3 vp(vec2 p) { float z = lz(p); return vec3((p * 2.0 - 1.0) * uTan * z, -z); }
      void main() {
        vec3 P = vp(v); float z = -P.z; if (z > min(uNF.y * 0.9, 160.0)) { gl_FragColor = vec4(1.0); return; }
        vec2 e = uPx * 3.0; vec3 l = P - vp(v - vec2(e.x, 0.0)), r = vp(v + vec2(e.x, 0.0)) - P, d = P - vp(v - vec2(0.0, e.y)), u = vp(v + vec2(0.0, e.y)) - P;
        vec3 N = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
        float rad = 0.55 + z * 0.035, o = 0.0, a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
        vec2 sr = rad / (uTan * z) * 0.5; sr = min(sr, vec2(0.16));
        for (int i = 0; i < 12; i++) { float k = (float(i) + 0.5) / 12.0, t = a + float(i) * 2.39996; vec3 q = vp(v + vec2(cos(t), sin(t)) * sr * k) - P; float L = length(q); o += max(0.0, dot(N, q) / (L + 0.02) - 0.14 - z * 0.0012) * smoothstep(rad * 2.0, rad * 0.4, L); }
        float ao = clamp(1.0 - o / 12.0 * 2.3, 0.0, 1.0); gl_FragColor = vec4(vec3(mix(ao, 1.0, smoothstep(70.0, 150.0, z))), 1.0);
      }`, { tD: V(), uPx: P(), uNF: P(), uTan: P() });
    R.br = mat(`uniform sampler2D tC; uniform vec2 uPx; vec3 g(vec2 o) { vec3 c = min(texture2D(tC, v + o * uPx).rgb, vec3(4.0)); float m = max(c.r, max(c.g, c.b)); return c * smoothstep(0.62, 1.15, m); }
      void main() { gl_FragColor = vec4((g(vec2(-1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0))) * 0.25, 1.0); }`, { tC: V(), uPx: P() });
    R.bl = mat(`uniform sampler2D tC; uniform vec2 uD; void main() { vec3 c = texture2D(tC, v).rgb * 0.227; c += (texture2D(tC, v + uD * 1.385).rgb + texture2D(tC, v - uD * 1.385).rgb) * 0.316; c += (texture2D(tC, v + uD * 3.231).rgb + texture2D(tC, v - uD * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`, { tC: V(), uD: P() });
    R.out = mat(`uniform sampler2D tC, tA, tB, tB2, tD; uniform vec2 uPx, uNF; uniform float uAo, uB, uW; uniform vec3 uPn;
      float lz(vec2 p) { float d = texture2D(tD, p).r * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - d * (uNF.y - uNF.x)); }
      void main() {
        vec3 c = texture2D(tC, v).rgb; if (uPn.x > 0.0) { vec2 d = (v - uPn.yz) * uPn.x; for (int i = 1; i < 7; i++) c += min(texture2D(tC, v - d * float(i) / 6.0).rgb, vec3(3.0)); c /= 7.0; } // 重擊瞬間的放射模糊
        vec3 rw = min(c, vec3(1.0));   // 純白領域（uW）：整張直接用原色，白就是白，淺色衣服的明暗也留得住
        if (uAo > 0.5) { float z = lz(v), s = 0.0, w = 0.0; for (int i = -1; i <= 2; i++) for (int j = -1; j <= 2; j++) { vec2 p = v + (vec2(float(i), float(j)) - 0.5) * uPx * 2.0; float k = exp(-abs(lz(p) - z) / (0.12 + z * 0.02)); s += texture2D(tA, p).r * k; w += k; }
          float ao = w > 0.01 ? s / w : 1.0, m = max(c.r, max(c.g, c.b)); c *= mix(vec3(1.0), mix(vec3(0.16, 0.18, 0.24), vec3(1.0), ao), 1.0 - smoothstep(0.7, 1.1, m)); }
        c += (texture2D(tB, v).rgb * 0.3 + texture2D(tB2, v).rgb * 0.34) * uB;
        float l = dot(c, vec3(0.28, 0.6, 0.12)), m = max(c.r, max(c.g, c.b));
        c = mix(vec3(l), c, mix(0.8, 1.0, smoothstep(0.65, 1.1, m)));                                // 暗處與中間調收飽和，亮光保留顏色
        c = max(vec3(0.0), c * mix(vec3(0.94, 0.99, 1.09), vec3(1.05, 1.0, 0.94), smoothstep(0.05, 0.55, l))); // 冷影暖光
        c = pow(c, vec3(0.9)) * 1.04; vec3 x = max(vec3(0.0), c - 0.5); c = min(c, vec3(0.5)) + 0.48 * (1.0 - exp(-x / 0.62));   // 高光柔和收尾，不死白
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.3);
        vec2 q = v - 0.5; c *= 1.0 - dot(q, q) * 0.42; c = mix(c, rw, uW);
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0 * (1.0 - uW);
        gl_FragColor = vec4(c, 1.0);
      }`, { tC: V(), tA: V(), tB: V(), tB2: V(), tD: V(), uPx: P(), uNF: P(), uAo: { value: 1 }, uB: { value: 1 }, uW: { value: 0 }, uPn: { value: new THREE.Vector3() } });
  }
  function size(w, h) {
    Object.values(R.rt).forEach((t) => { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); });
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: R.half }, T = (k, d) => new THREE.WebGLRenderTarget(Math.max(1, w / k | 0), Math.max(1, h / k | 0), Object.assign({ depthBuffer: !!d, stencilBuffer: false }, o));
    const ms = F.level > 1 && THREE.WebGLMultisampleRenderTarget && R.gl2, main = ms ? new THREE.WebGLMultisampleRenderTarget(w, h, Object.assign({ stencilBuffer: false }, o)) : T(1, true);
    if (F.level > 1) { main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); }
    R.rt = { main, a: T(4), b: T(4), c: T(16), d: T(16) }; if (F.level > 1) { R.rt.ao = T(2); R.rt.ao.texture.type = THREE.UnsignedByteType; }
    R.w = w; R.h = h; R.lv = F.level;
  }
  const sz = { x: 0, y: 0 };
  function pass(r, m, to) { R.quad.material = m; r.setRenderTarget(to); r.render(R.sc, R.cam); }
  function render(r, scene, cam) {
    if (F.level < 1 || fail || !THREE.ShaderMaterial || !r.capabilities) { r.render(scene, cam); return; }
    try {
      if (!R) { init(r); R.gl2 = r.capabilities.isWebGL2; if (!R.gl2) F.level = 1; F.v2 = new THREE.Vector2(); }
      r.getDrawingBufferSize(F.v2); if (F.v2.x !== R.w || F.v2.y !== R.h || R.lv !== F.level) size(F.v2.x, F.v2.y);
      const t = R.rt, W = R.w, H = R.h; r.setRenderTarget(t.main); r.render(scene, cam);
      const C = t.main.texture, D = t.main.depthTexture || null, set = (m, o) => { for (const k in o) { const u = m.uniforms[k]; if (Array.isArray(o[k])) u.value.set(o[k][0], o[k][1]); else u.value = o[k]; } return m; };
      const NF = [cam.near, cam.far], ty = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1);
      if (D) pass(r, set(R.ao, { tD: D, uPx: [1 / W, 1 / H], uNF: NF, uTan: [ty * cam.aspect, ty] }), t.ao);
      pass(r, set(R.br, { tC: C, uPx: [1 / W, 1 / H] }), t.a);
      pass(r, set(R.bl, { tC: t.a.texture, uD: [4 / W, 0] }), t.b); pass(r, set(R.bl, { tC: t.b.texture, uD: [0, 4 / H] }), t.a);
      pass(r, set(R.bl, { tC: t.a.texture, uD: [16 / W, 0] }), t.c); pass(r, set(R.bl, { tC: t.c.texture, uD: [0, 16 / H] }), t.d); pass(r, set(R.bl, { tC: t.d.texture, uD: [32 / W, 0] }), t.c); pass(r, set(R.bl, { tC: t.c.texture, uD: [0, 32 / H] }), t.d);
      const pn = F.punch; R.out.uniforms.uPn.value.set(pn ? pn[0] : 0, pn ? pn[1] : 0.5, pn ? pn[2] : 0.5);
      pass(r, set(R.out, { tC: C, tA: D ? t.ao.texture : t.a.texture, tB: t.a.texture, tB2: t.d.texture, tD: D || t.a.texture, uPx: [1 / W, 1 / H], uNF: NF, uAo: D && !(F.white > 0.5) ? 1 : 0, uB: F.bloom === undefined ? 1 : F.bloom, uW: F.white || 0 }), null);
    } catch (e) { fail = true; console.warn('後製關閉', e); r.setRenderTarget(null); r.render(scene, cam); }
  }
  window.RenderFX = F;
})();
