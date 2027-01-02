// 3D版1945：x 左右、z 前後（-z 是畫面上方）、y 高度；飛機和子彈都在 y=0，海面在 y=SEA
(() => {
'use strict';
const T = THREE, $ = (i) => document.getElementById(i), PI = Math.PI, TAU = PI * 2, SEA = -13;
const R = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[Math.random() * a.length | 0];
const OPT = { sens: 100, vm: 50, vs: 70, hi: 0, plane: 0, diff: 1 };
try { Object.assign(OPT, JSON.parse(localStorage.getItem('g1945') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('g1945', JSON.stringify(OPT)); } catch (e) {} };

// ── 畫面 ──
const ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); document.body.prepend(ren.domElement);
ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.1;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, 1, 260), camP = new T.Vector3(), camL = new T.Vector3(0, 0, -6);
const hemi = new T.HemisphereLight(0xcfe6ff, 0x28506a, 0.75), sun = new T.DirectionalLight(0xfff0d0, 1.5); sun.position.set(-18, 40, 14); scene.add(hemi, sun);
let W = 18, BOT = 14, TOP = -34, BS = 1;
function fit() {
  const w = innerWidth, h = innerHeight, a = w / h; ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); ren.setSize(w, h); cam.aspect = a;
  W = a < 0.8 ? 12 : 18; BS = a < 0.8 ? 0.68 : 1; const v = new T.Vector3();
  for (let k = 0.7; k < 4; k += 0.03) { camP.set(0, 42 * k, -6 + 28 * k); cam.position.copy(camP); cam.lookAt(camL); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if ([[W + 1, BOT + 2], [W + 1, -26], [0, -27]].every(([x, z]) => { v.set(x, 0, z).project(cam); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1; })) break; }
  v.set(0, 1, 0.5).unproject(cam).sub(cam.position); TOP = Math.min(-32, cam.position.z - v.z / v.y * cam.position.y - 3);
}
addEventListener('resize', fit); fit();

// ── 模型：把基本形狀合成一個帶顏色的網格 ──
const BOX = new T.BoxGeometry(1, 1, 1), SPH = new T.SphereGeometry(1, 14, 10), CY = new T.CylinderGeometry(1, 1, 1, 16), CN = new T.ConeGeometry(1, 1, 7);
const slab = (p, th) => { const s = new T.Shape(p.map((q) => new T.Vector2(q[0], q[1]))), g = new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: th * 0.35, bevelThickness: th * 0.35, bevelSegments: 1 }); g.rotateX(PI / 2); return g; };
const sym = (p) => p.concat(p.slice().reverse().map((q) => [-q[0], q[1]]));
const body = (p, n = 14) => { const g = new T.LatheGeometry(p.map((q) => new T.Vector2(q[0], q[1])), n); g.rotateX(PI / 2); return g; };
function build(parts) {
  const P = [], N = [], C = [], m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), c = new T.Color();
  for (const [geo, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); m.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new T.Vector3(sx, sy, sz)); g.applyMatrix4(m); c.set(col).convertSRGBToLinear();
    const a = g.attributes.position.array, b = g.attributes.normal.array; for (let i = 0; i < a.length; i++) { P.push(a[i]); N.push(b[i]); } for (let i = 0; i < a.length / 3; i++) C.push(c.r, c.g, c.b);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
}
const MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.25, side: T.DoubleSide }), HIT = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xff7030, emissiveIntensity: 0.4, side: T.DoubleSide }), HITB = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.25, emissive: 0xff5020, emissiveIntensity: 0.07, side: T.DoubleSide });
const SHM = new T.MeshBasicMaterial({ color: 0x00060c, transparent: true, opacity: 0.3, depthWrite: false }), DISC = new T.MeshBasicMaterial({ color: 0xe8eef4, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide }), DG = new T.CircleGeometry(1, 20);
const stripes = (x, z, c) => [-0.28, 0, 0.28].map((d, i) => [BOX, i === 1 ? '#1c1f24' : c, x + d, 0.13, z, 0.22, 0.06, 1.1]);
// 單引擎戰機（機頭朝 -z）
const fighter = (c, c2, o = {}) => { const s = o.span || 2.5, w = o.sweep || 0.3; return build([
  [body([[0, -2.1], [0.2, -2.05], [0.42, -1.8], [0.5, -1.2], [0.48, 0], [0.3, 1.3], [0.1, 2.2], [0, 2.25]]), c], [body([[0, -2.5], [0.17, -2.3], [0.23, -2.03]]), c2],
  [slab(sym([[0, -0.9], [0.5, -0.9], [s, -0.5 + w], [s + 0.12, 0.05 + w], [0.5, 0.55], [0, 0.6]]), 0.13), c, 0, 0.02, 0], [slab(sym([[0, 1.5], [0.95, 1.72], [1, 2.05], [0, 2.15]]), 0.09), c, 0, 0.12, 0],
  [BOX, c2, 0, 0.55, 1.95, 0.1, 0.8, 0.55, -0.35], [SPH, '#7fc4ea', 0, 0.42, -0.2, 0.25, 0.27, 0.68], [BOX, c2, 0, 0.47, 0.72, 0.13, 0.13, 0.9], ...stripes(s * 0.62, 0, c2), ...stripes(-s * 0.62, 0, c2),
  [CY, '#22262c', s * 0.4, 0, -1.0, 0.07, 0.8, 0.07, PI / 2], [CY, '#22262c', -s * 0.4, 0, -1.0, 0.07, 0.8, 0.07, PI / 2]]); };
// 雙尾撐
const twin = (c, c2) => { const b = []; for (const x of [-1, 1]) b.push([body([[0, -1.9], [0.25, -1.8], [0.34, -1.2], [0.27, 0.4], [0.12, 2.2], [0, 2.3]]), c, x * 1.05, 0, 0], [body([[0, -2.25], [0.15, -2.05], [0.2, -1.83]]), c2, x * 1.05, 0, 0], [BOX, c2, x * 1.05, 0.35, 2.05, 0.1, 0.9, 0.6], ...stripes(x * 2.05, 0, c2)); return build([...b,
  [body([[0, -1.5], [0.28, -1.3], [0.4, -0.5], [0.32, 0.5], [0, 0.95]]), c], [SPH, '#7fc4ea', 0, 0.32, -0.35, 0.27, 0.3, 0.6], [slab(sym([[0, -0.75], [1, -0.7], [2.9, -0.25], [2.95, 0.15], [0, 0.55]]), 0.13), c], [slab(sym([[0, 1.85], [1.15, 1.85], [1.15, 2.2], [0, 2.2]]), 0.09), c]]); };
// 多引擎轟炸機
const bomber = (c, c2, s, L, eng) => { const b = []; for (const x of eng) for (const d of [-1, 1]) b.push([body([[0, -1.5], [0.35, -1.45], [0.45, -0.9], [0.35, 0.5], [0, 1]]), c2, d * x, 0, -0.6 + x * 0.09]); return build([...b,
  [body([[0, -L * 0.55], [0.45, -L * 0.52], [0.75, -L * 0.36], [0.72, 0.3], [0.35, L * 0.4], [0, L * 0.5]]), c], [slab(sym([[0, -1.5], [0.7, -1.5], [s, -0.2], [s, 0.45], [0.7, 1.15], [0, 1.2]]), 0.2), c], [slab(sym([[0, L * 0.33], [2, L * 0.38], [2.1, L * 0.5], [0, L * 0.52]]), 0.13), c],
  [BOX, c2, 0, 0.9, L * 0.43, 0.14, 1.4, 1.1], [SPH, '#8cc6e0', 0, 0.55, -L * 0.33, 0.45, 0.4, 0.8], [SPH, '#33424c', 0, 0.62, 0.7, 0.42, 0.42, 0.42], ...stripes(s * 0.75, 0.1, '#d8b040'), ...stripes(-s * 0.75, 0.1, '#d8b040')]); };
const GEO = {
  p0: fighter('#d33a26', '#f4e6c2'), p1: twin('#3f7fd0', '#f2f4f6'), p2: fighter('#3f8a4a', '#ffd34a', { span: 2.8, sweep: 0.05 }), wing: fighter('#c8ced6', '#3a6ea5', { span: 2.2 }),
  zero: fighter('#6f7d52', '#33382a'), swoop: fighter('#8d8f96', '#5a2c6e', { sweep: 0.9 }), kami: fighter('#a82a20', '#1d1d20', { span: 1.9, sweep: 1.2 }), bomber: bomber('#5d6b58', '#3c4438', 4.6, 7, [2]), gun: bomber('#6a5a44', '#3b3228', 7.2, 10, [2.3, 4.5]),
  item: build([[CY, '#ffffff', 0, 0, 0, 1.15, 0.5, 1.15]]),
};
// 炮塔：炮管朝 +z
const turG = build([[CY, '#3a4048', 0, 0.3, 0, 1.15, 0.6, 1.15], [SPH, '#5b646e', 0, 0.55, 0, 0.95, 0.6, 0.95], [CY, '#23272c', 0.35, 0.65, 1.2, 0.17, 1.9, 0.17, PI / 2], [CY, '#23272c', -0.35, 0.65, 1.2, 0.17, 1.9, 0.17, PI / 2], [CY, '#e0662a', 0, 1.1, 0, 0.3, 0.2, 0.3]]);
const bossG = [() => { const b = []; for (const x of [4, 7.5, 11]) for (const d of [-1, 1]) b.push([body([[0, -2.4], [0.6, -2.3], [0.85, -1.4], [0.65, 1], [0, 2]]), '#2c3237', d * x, -0.1, -1.6 + x * 0.16]); for (let i = -7; i <= 7; i++) b.push([BOX, i % 2 ? '#414b46' : '#566058', i * 2, 0.24, 0.6, 1.8, 0.16, 1.6]); // 機頭朝 -z，上場時轉 180 度
  return build([...b, [body([[0, -9], [0.9, -8.6], [1.7, -6.5], [1.9, -2], [1.6, 4], [0.7, 9], [0, 9.6]], 20), '#59645c'], [slab(sym([[0, -3.6], [2, -3.4], [16, 0], [16.6, 1.6], [2, 3.2], [0, 3.4]]), 0.5), '#4c5750'], [slab(sym([[0, 6.6], [5.5, 7.4], [5.8, 9], [0, 9.4]]), 0.3), '#4c5750'], [BOX, '#a8321c', 4.6, 1.3, 8.1, 0.3, 2.8, 2.2], [BOX, '#a8321c', -4.6, 1.3, 8.1, 0.3, 2.8, 2.2], [SPH, '#8fd0ec', 0, 1.1, -6, 1, 0.8, 2], [BOX, '#a8321c', 14, 0.34, 0.9, 0.9, 0.2, 2.4], [BOX, '#a8321c', -14, 0.34, 0.9, 0.9, 0.2, 2.4]]); },
() => { const b = []; for (let i = -3; i <= 3; i++) b.push([BOX, '#8a7654', i * 4, 0.55, 0, 3.8, 0.08, 6]); for (const x of [-3, 2.6]) b.push([CY, '#39414a', x, 4, -1, 0.9, 4.4, 1.2, 0, 0, 0.1], [CY, '#16191d', x + 0.2, 6.3, -1, 0.95, 0.3, 1.25]); for (let i = -6; i <= 6; i++) b.push([CY, '#d5dade', i * 2.2, 0.2, 4.2, 0.28, 0.2, 0.28, PI / 2]);
  return build([...b, [slab([[-19, 0], [-15, -3.4], [-4, -4.4], [9, -4.1], [16, -2.4], [18, 0], [16, 2.4], [9, 4.1], [-4, 4.4], [-15, 3.4]], 4.5), '#56616c', 0, 0.3, 0], [slab([[-9, -2.4], [7, -2.4], [8.6, 0], [7, 2.4], [-9, 2.4], [-10.4, 0]], 1.6), '#6c7883', 0, 1.9, 0], [BOX, '#7d8a96', 0, 2.9, 0.4, 7.5, 2, 3.4], [BOX, '#8b98a4', 0, 4.4, 0.4, 3.6, 1.6, 2.6], [BOX, '#bfe4f4', 0, 4.6, 1.75, 3.2, 0.5, 0.1], [CY, '#aab4bd', 0, 7, 0.4, 0.14, 4, 0.14], [BOX, '#a8321c', 0, 7.6, 0.4, 3, 0.2, 0.3]]); },
() => { const b = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.push([BOX, i % 2 ? '#7a2a20' : '#4a4f58', Math.sin(a) * 6.3, 0.9, Math.cos(a) * 6.3, 2.5, 0.6, 1.5, 0, a]); } for (const d of [-1, 1]) for (const x of [9.5, 13]) b.push([body([[0, -3], [0.8, -2.8], [1.1, -1], [0.9, 2], [0.5, 3.2], [0, 3.2]]), '#2b2e35', d * x, 0, -0.5]);
  return build([...b, [CY, '#3b3f48', 0, 0, 0, 7.8, 1.5, 7.8], [CY, '#565c67', 0, 1, 0, 5, 1, 5], [CY, '#22242a', 0, 1.6, 0, 3, 0.7, 3], [slab(sym([[0, -4.5], [6, -5], [18, 2], [19, 6], [14.5, 3.6], [6, 5], [0, 5]]), 0.9), '#464b55'], [slab(sym([[0, -11], [1.6, -7], [1.6, 0], [0, 0]]), 1.2), '#7a2a20'], [BOX, '#7a2a20', 17.6, 1.2, 3.8, 0.4, 2.6, 2.6], [BOX, '#7a2a20', -17.6, 1.2, 3.8, 0.4, 2.6, 2.6]]); }].map((f) => f());
const BOSS = [
  { n: '空中堡壘・鐵鯨', hp: 1500, rot: PI, y: 0, tur: [[-9, 1], [9, 1], [-4, 3.5], [4, 3.5]], hit: [[0, 0, 3.4], [0, 5, 2.4], [-6, 0, 2.2], [6, 0, 2.2], [-11, 0, 2], [11, 0, 2]], acts: ['fan', 'ring', 'rain', 'burst'] },
  { n: '無畏戰艦・海王', hp: 2300, rot: 0, y: -2, tur: [[-14, 0], [-10.5, 0], [10.5, 0], [14, 0], [-5, 3.3], [5, 3.3]], hit: [[0, 0, 3.8], [-6, 0, 3.4], [6, 0, 3.4], [-12, 0, 2.6], [12, 0, 2.6]], acts: ['burst', 'laser', 'ring', 'fan', 'curtain'] },
  { n: '末日要塞・黑鷹', hp: 3400, rot: PI, y: 0, tur: [[-15, 0], [15, 0], [-10, 1], [10, 1], [-4.4, 4.4], [4.4, 4.4]], hit: [[0, 0, 7], [0, 8, 1.6], [-11, -1, 2.8], [11, -1, 2.8]], acts: ['spiral', 'laser', 'rain', 'curtain', 'ring', 'burst'] }];

// ── 海、島、雲 ──
const seaU = { t: { value: 0 }, s: { value: 0 }, a: { value: new T.Color() }, b: { value: new T.Color() }, g: { value: new T.Color() } };
const sea = new T.Mesh(new T.PlaneGeometry(360, 260), new T.ShaderMaterial({ uniforms: seaU, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform float t,s;uniform vec3 a,b,g;varying vec3 p;float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float w(vec2 v){float r=0.,k=.5;for(int i=0;i<4;i++){r+=k*n(v+t*vec2(.25,.16)*float(i+1)*.6);v=mat2(1.6,1.2,-1.2,1.6)*v;k*=.5;}return r;}
  void main(){vec2 v=vec2(p.x,p.z-s)*.13;float c=w(v),e=.14,dx=w(v+vec2(e,0.))-c,dy=w(v+vec2(0.,e))-c;vec3 N=normalize(vec3(-dx*2.,1.,-dy*2.)),V=normalize(cameraPosition-p),L=normalize(vec3(-.45,.75,-.5));float sp=pow(max(dot(reflect(-L,N),V),0.),38.);
  vec3 o=mix(a,b,smoothstep(.28,.72,c));o+=g*sp*.13;o+=g*smoothstep(.76,.86,c+.10*n(v*9.))*.14;gl_FragColor=vec4(pow(o,vec3(1./2.2)),1.);}` }));
sea.rotation.x = -PI / 2; sea.position.set(0, SEA, -30); scene.add(sea);
const isle = (sd) => { const g = new T.PlaneGeometry(30, 30, 44, 44); g.rotateX(-PI / 2); const q = g.attributes.position, C = [], c = new T.Color(); for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z) / (10 + 2.2 * Math.sin(a * 2 + sd) + 1.5 * Math.sin(a * 3 + sd * 2) + 0.8 * Math.sin(a * 7 + sd)); const k = Math.max(0, 1 - r), y = -0.9 + (k > 0 ? Math.min(1.5, k * 9) + Math.pow(k, 1.6) * 7 * (0.7 + 0.3 * Math.sin(x * 0.9 + sd) * Math.cos(z * 1.1)) : Math.max(-1, (1 - r) * 4)); q.setY(i, y); c.set(y < 0.75 ? '#e3cf94' : y < 3.2 ? (Math.sin(x * 3 + z * 2) > 0 ? '#35602c' : '#416d33') : '#7b7564').convertSRGBToLinear(); C.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const o = new T.Group(); o.add(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }))); const b = []; for (let i = 0; i < 26; i++) { const a = i * 2.4 + sd, r = 2.5 + (i * 1.7) % 5.5, x = Math.cos(a) * r, z = Math.sin(a) * r; b.push([CY, '#6a4c2e', x, 2.4, z, 0.09, 2.6, 0.09], [CN, i % 2 ? '#22491f' : '#2d5a28', x, 3.5, z, 0.6, 1.3, 0.6]); } o.add(new T.Mesh(build(b), MAT)); return o; };
const ISL = [1, 2.6, 4.4].map((s, i) => { const o = isle(s); o.position.set([-20, 17, -6][i], SEA, -40 - i * 62); scene.add(o); return o; });
const tex = (f, s = 64) => { const c = document.createElement('canvas'); c.width = c.height = s; f(c.getContext('2d'), s); return new T.CanvasTexture(c); };
const rad = (g, s, L, r = 0.5) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * r); L.forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, s, s); };
const cloudT = tex((g, s) => { for (let i = 0; i < 26; i++) { const x = s / 2 + R(-0.26, 0.26) * s, y = s / 2 + R(-0.14, 0.14) * s, r = R(0.09, 0.2) * s, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); } }, 256);
const cloudM = new T.MeshBasicMaterial({ map: cloudT, transparent: true, depthWrite: false, opacity: 0.55 }), CLD = []; for (let i = 0; i < 10; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), cloudM); m.rotation.x = -PI / 2; m.scale.set(R(16, 32), R(12, 20), 1); m.position.set(R(-34, 34), R(-10, -6), -90 + i * 13); m.renderOrder = 1; scene.add(m); CLD.push(m); } // 雲都在飛機底下，不會擋到畫面
const SKY = [{ n: '第一關　碧海', a: 0x063a63, b: 0x1278a0, g: 0xfff2d0, s: 0xfff0d0, h: 0xcfe6ff, c: 0xffffff, cl: 0xffffff }, { n: '第二關　夕陽群島', a: 0x2a1f4a, b: 0x8a4a50, g: 0xffb060, s: 0xffb070, h: 0xe0b8d0, c: 0xffd0a8, cl: 0xffc8a8 }, { n: '第三關　黑鷹風暴', a: 0x03101c, b: 0x0e3a44, g: 0x8fd8ff, s: 0xb8d8ff, h: 0x8fb4d8, c: 0x8fa8c0, cl: 0x607488 }];
function look(i) { const k = SKY[i]; seaU.a.value.set(k.a).convertSRGBToLinear(); seaU.b.value.set(k.b).convertSRGBToLinear(); seaU.g.value.set(k.g).convertSRGBToLinear(); sun.color.set(k.s); hemi.color.set(k.h); cloudM.color.set(k.cl); scene.background = new T.Color(k.a); }

// ── 子彈與粒子 ──
const BT = tex((g, s) => rad(g, s, [[0, '#fff'], [0.3, '#fff'], [0.42, '#999'], [0.68, '#777'], [0.8, 'rgba(0,0,0,.75)'], [1, 'rgba(0,0,0,0)']])), LT = tex((g, s) => { g.scale(1, 1); rad(g, s, [[0, '#fff'], [0.35, '#fff'], [0.6, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]); });
const O3 = new T.Object3D(), COL = new T.Color(); O3.rotation.order = 'YXZ';
class Pool { constructor(max, tx, flat, add) { this.L = []; this.max = max; this.flat = flat; this.m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: add ? T.AdditiveBlending : T.NormalBlending }), max); this.m.setColorAt(0, COL); this.m.frustumCulled = false; this.m.renderOrder = flat ? 8 : 12; scene.add(this.m); }
  add(o) { if (this.L.length < this.max) this.L.push(o); return o; }
  draw() { const n = this.L.length; for (let i = 0; i < n; i++) { const b = this.L[i]; O3.position.set(b.x, 0.3, b.z); if (this.flat) { O3.rotation.set(-PI / 2, Math.atan2(-b.vx, -b.vz), 0); O3.scale.set(b.w, b.l, 1); } else { O3.quaternion.copy(cam.quaternion); O3.scale.setScalar(b.r * 2.7); } O3.updateMatrix(); this.m.setMatrixAt(i, O3.matrix); this.m.setColorAt(i, COL.set(b.c)); } this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; } }
const pB = new Pool(400, LT, 1, 1), eB = new Pool(900, BT, 0, 0), pt = { n: 1600, i: 0, L: [] };
{ const g = new T.BufferGeometry(); pt.p = new Float32Array(pt.n * 3); pt.c = new Float32Array(pt.n * 4); pt.s = new Float32Array(pt.n); g.setAttribute('position', new T.BufferAttribute(pt.p, 3)); g.setAttribute('k', new T.BufferAttribute(pt.c, 4)); g.setAttribute('s', new T.BufferAttribute(pt.s, 1)); pt.u = { m: { value: LT }, h: { value: 800 } };
  pt.g = g; const m = new T.Points(g, new T.ShaderMaterial({ uniforms: pt.u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 k;attribute float s;uniform float h;varying vec4 v;void main(){v=k;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=s*h/-q.z;}', fragmentShader: 'uniform sampler2D m;varying vec4 v;void main(){float a=texture2D(m,gl_PointCoord).a*v.a;gl_FragColor=vec4(v.rgb*a,a*step(0.,1.)*(v.r>.9?.15:1.));}' })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); for (let i = 0; i < pt.n; i++) pt.L.push({ t: 0 }); }
const puff = (x, y, z, vx, vy, vz, life, s0, s1, c, a = 1) => { Object.assign(pt.L[pt.i], { x, y, z, vx, vy, vz, t: life, life, s0, s1, c, a }); pt.i = (pt.i + 1) % pt.n; };
const FIRE = [[1, 0.75, 0.3], [1, 0.45, 0.12], [1, 0.28, 0.06]], SMK = [[0.13, 0.12, 0.12], [0.22, 0.2, 0.19]];
function boom(x, z, k = 1, y = 0) { const n = Math.min(44, 9 + 9 * k); for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(1, 7) * Math.sqrt(k); puff(x, y, z, Math.cos(a) * v, R(-1, 5), Math.sin(a) * v, R(0.25, 0.6) * (0.8 + k * 0.15), 1.5 * Math.sqrt(k), 0.3, pick(FIRE)); if (i % 2) puff(x + R(-k, k) * 0.5, y, z + R(-k, k) * 0.5, Math.cos(a) * v * 0.4, 1, Math.sin(a) * v * 0.4 + 3, R(0.5, 1.1), 1.2 * Math.sqrt(k), 3 * Math.sqrt(k), pick(SMK), 0.55); } for (let i = 0; i < 5 + k * 3; i++) { const a = R(0, TAU), v = R(9, 20); puff(x, y, z, Math.cos(a) * v, R(0, 8), Math.sin(a) * v, R(0.3, 0.6), 0.5, 0.1, FIRE[0]); } ring(x, z, 2.2 * Math.sqrt(k) + 1); }
const RG = new T.RingGeometry(0.82, 1, 40), RN = []; const ring = (x, z, r, c = 0xffa040, life = 0.35) => { let m = RN.find((q) => !q.visible); if (!m) { if (RN.length > 24) return; m = new T.Mesh(RG, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.rotation.x = -PI / 2; m.renderOrder = 7; scene.add(m); RN.push(m); } m.visible = true; m.position.set(x, 0.2, z); m.material.color.set(c); Object.assign(m.userData, { t: 0, life, r }); };

// ── 聲音 ──
let AC = null, gM, gS, nz, mus = null; const last = {};
function audio() { if (AC) { if (AC.state === 'suspended') AC.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; AC = new A(); const cp = AC.createDynamicsCompressor(); cp.connect(AC.destination); gM = AC.createGain(); gS = AC.createGain(); gM.connect(cp); gS.connect(cp); vol(); nz = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
const vol = () => { if (AC) { gM.gain.value = OPT.vm / 100 * 0.5; gS.gain.value = OPT.vs / 100; } };
function tone(f, f2, d, ty, v, t = AC.currentTime, out = gS) { const o = AC.createOscillator(), g = AC.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }
function noise(d, v, f, f2, t = AC.currentTime, out = gS, ty = 'lowpass') { const s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = nz; s.loop = true; q.type = ty; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(q).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d); }
const SFX = { shot: [0.09, () => tone(900, 260, 0.06, 'square', 0.025)], hit: [0.06, () => noise(0.04, 0.06, 5000, 2000)], boom: [0.05, () => { noise(0.4, 0.4, 1800, 90); tone(150, 40, 0.3, 'sine', 0.3); }], big: [0.1, () => { noise(1.3, 0.8, 1400, 50); tone(110, 28, 1, 'sine', 0.7); }], up: [0, () => [660, 880, 1320].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.25, AC.currentTime + i * 0.06))], coin: [0.03, () => tone(1500, 2100, 0.07, 'triangle', 0.1)], warn: [0, () => [0, 0.5, 1, 1.5].forEach((d) => tone(480, 900, 0.4, 'sawtooth', 0.14, AC.currentTime + d))], laser: [0.1, () => { tone(1400, 90, 0.8, 'sawtooth', 0.2); noise(0.8, 0.25, 3000, 400); }], die: [0, () => { noise(1, 0.7, 2500, 60); tone(500, 50, 0.8, 'sawtooth', 0.25); }] };
const snd = (k) => { if (!AC || OPT.vs < 1) return; const [gap, f] = SFX[k], n = AC.currentTime; if (n - (last[k] || -9) < gap) return; last[k] = n; f(); };
const MU = { a: { bpm: 138, b: [45, 45, 41, 43, 45, 48, 41, 40], m: '69.76.74 72 69.72.|74 76 77.76.74.72|72.76.79.77 76 74.|76.74.71.74.76 .|81.79 77 76.74.72|76.79.84.83 79 76.|77.76 74 72.69.72|71 72 74.76.68 . .' }, b: { bpm: 164, b: [38, 38, 39, 38, 43, 41, 39, 37], m: '62 62.65 62.68 67 65|62 62.65 62.70 69 67|63.67.70.69 67 66.|65 62.60.61 62 . .|74.72 70 69.70.67|72 70.69.67 65.69.|70.67.63.70 69 67.|61.64.67.70.73 . .' } };
for (const k in MU) MU[k].s = MU[k].m.split('|').map((b) => { const r = []; for (const q of b.match(/\d+|\.| /g)) if (q === '.') r.push(0); else if (q !== ' ') r.push(+q); while (r.length < 16) r.push(0); return r.slice(0, 16); });
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12), play = (k) => { mus = AC ? { k, i: 0, t: AC.currentTime + 0.1 } : { k, i: 0, t: 0 }; };
setInterval(() => { if (!AC || !mus || G.st !== 'play' || AC.state !== 'running' || OPT.vm < 1) { if (mus && AC) mus.t = Math.max(mus.t, AC.currentTime + 0.05); return; } const S = MU[mus.k], d = 60 / S.bpm / 4; if (mus.t < AC.currentTime) mus.t = AC.currentTime + 0.05; while (mus.t < AC.currentTime + 0.18) { const i = mus.i % 128, q = i % 16, bar = i >> 4, t = mus.t, n = S.s[bar][q], rt = S.b[bar]; if (n) { tone(hz(n), hz(n), d * 3.4, 'sawtooth', 0.11, t, gM); tone(hz(n - 12), hz(n - 12), d * 3, 'square', 0.05, t, gM); } if (q % 2 === 0) tone(hz(rt - (q % 8 === 6 ? 0 : 12)), hz(rt - 12), d * 1.7, 'triangle', 0.32, t, gM); if (q % 8 === 0) tone(130, 42, 0.14, 'sine', 0.6, t, gM); if (q % 8 === 4) noise(0.13, 0.26, 3500, 900, t, gM); if (q % 2 === 0 || q > 12) noise(0.04, 0.07, 9000, 7000, t, gM, 'highpass'); mus.t += d; mus.i++; } }, 50);

// ── 遊戲狀態 ──
const PL = [{ n: '烈風', d: '扇形散彈，打得最廣', c: '#ffcf50' }, { n: '閃電', d: '集中直射，打 Boss 最痛', c: '#78ccff' }, { n: '雷霆', d: '追蹤飛彈，自己找敵人', c: '#8cff7c' }], DF = [['簡單', 0.78, 5], ['普通', 1, 3], ['困難', 1.25, 2]];
const G = { st: 'title', t: 0, shake: 0, E: [], I: [], Q: [], Z: [], boss: null, stage: 0, loop: 0 }, P = { x: 0, z: 8 }, keys = {}; let ptr = null, mouse = null;
const mk = (g, y = 0) => { const o = new T.Group(), m = new T.Mesh(g, MAT), s = new T.Mesh(g, SHM); s.scale.set(0.85, 0.01, 0.85); s.position.set(3.5, SEA + 0.6 - y, 3); o.add(m, s); o.m = m; o.s = s; scene.add(o); return o; }, prop = (o, L) => L.forEach(([x, z, r]) => { const d = new T.Mesh(DG, DISC); d.position.set(x, 0, z); d.scale.setScalar(r); o.m.add(d); }), gone = (o) => { if (o) scene.remove(o); };
const dot = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: BT, color: 0x60ffe0, transparent: true, depthTest: false, depthWrite: false })); dot.renderOrder = 13; scene.add(dot); dot.visible = false;
const later = (t, f) => G.Q.push({ t, f }), dk = () => DF[OPT.diff][1] * (1 + G.loop * 0.25), hpK = () => (1 + G.stage * 0.35) * (1 + G.loop * 0.6) * (0.75 + 0.25 * DF[OPT.diff][1]);
let mT = 0; const msg = (a, b = '', t = 2.2, w = 0) => { $('msg').innerHTML = a + (b ? `<small>${b}</small>` : ''); $('msg').className = w ? 'warn' : ''; mT = t; };
function pModel() { gone(P.o); P.o = mk(GEO['p' + OPT.plane]); prop(P.o, OPT.plane === 1 ? [[-1.05, -2, 0.85], [1.05, -2, 0.85]] : [[0, -2.15, 1]]); (P.w || []).forEach(gone); P.w = [-1, 1].map(() => { const o = mk(GEO.wing); o.scale.setScalar(0.55); o.visible = false; return o; }); }
function start(stage, keep) {
  clearAll(); G.stage = stage; G.T = 0; G.wi = 0; G.boss = null; G.bossT = 0; G.st = 'play'; if (!keep) { G.loop = 0; G.score = 0; Object.assign(P, { lives: DF[OPT.diff][2], lv: 1, bomb: 3, wing: 0 }); G.next = 50000; }
  Object.assign(P, { x: 0, z: BOT + 8, inv: 3, cd: 0, mc: 0, dead: 0, enter: 1.1 }); pModel(); mouse = null; look(stage); msg(SKY[stage].n, G.loop ? `第 ${G.loop + 1} 輪：敵人更強` : '出擊！'); play('a'); makeWaves(); ['title', 'pause'].forEach((i) => $(i).classList.add('hide')); $('hud').classList.remove('hide'); $('boss').classList.add('hide'); dot.visible = true; hud();
}
function clearAll() { G.E.forEach((e) => gone(e.o)); G.I.forEach((e) => gone(e.o)); G.Z.forEach((z) => gone(z.o)); G.E = []; G.I = []; G.Q = []; G.Z = []; pB.L = []; eB.L = []; G.boss = null; }
// 每關約 60 秒，照時間放出編隊；red＝整隊打光會掉補給
function makeWaves() {
  const L = [], a = (t, f) => L.push({ t, f }), s = G.stage, sp = () => R(-0.7, 0.7) * W;
  const row = (k, n, o) => () => { const g = { n, drop: o.drop }; for (let i = 0; i < n; i++) later(i * (o.gap || 0), () => foe(k, (o.x === undefined ? 0 : o.x) + (o.dx || 0) * (i - (n - 1) / 2), TOP - (o.dz || 0) * Math.abs(i - (n - 1) / 2), Object.assign({ g, i }, o.o))); };
  const side = (k, n, d, drop) => () => { const g = { n, drop }; for (let i = 0; i < n; i++) later(i * 0.28, () => foe(k, d * (W + 5), -20 + (i % 2) * 2, { g, d })); };
  a(2.5, row('zero', 5, { dx: 4.5, dz: 2, drop: 'P' })); a(6, side('swoop', 5, 1)); a(8.5, side('swoop', 5, -1, 'P')); a(12, row('zero', 6, { x: -W * 0.5, gap: 0.35, o: { sin: 5 } })); a(13.5, row('zero', 6, { x: W * 0.5, gap: 0.35, o: { sin: -5 } }));
  a(17, row('bomber', 2, { dx: W * 0.9 })); a(20, row('kami', 4 + s, { dx: 5, gap: 0.3 })); a(24, side('swoop', 7, 1, 'W')); a(25, side('swoop', 7, -1)); a(28, row('gun', 1, {})); a(33, row('zero', 7, { dx: 4, dz: 1.6, drop: 'P' })); a(36, row('kami', 5 + s, { dx: 5, gap: 0.25 })); a(39, row('bomber', 3, { dx: W * 0.6, dz: 3 }));
  a(44, row('zero', 8, { x: 0, gap: 0.25, o: { sin: W * 0.7 }, drop: 'B' })); a(47, side('swoop', 8, 1)); a(48, side('swoop', 8, -1, 'P')); a(51, row('gun', s ? 2 : 1, { dx: W * 0.9 }));
  if (s) for (let t = 4; t < 52; t += 7 - s) { const q = pick(['zero', 'kami', 'swoop']); a(t + R(0, 1.5), q === 'swoop' ? side(q, 3 + s, Math.random() < 0.5 ? 1 : -1) : row(q, 2 + s, { x: sp() * 0.6, dx: 4, gap: 0.2 })); }
  G.waves = L.sort((p, q) => p.t - q.t);
}
const KIND = { zero: { hp: 3, r: 1.5, s: 100 }, swoop: { hp: 3, r: 1.5, s: 120 }, kami: { hp: 4, r: 1.4, s: 150 }, bomber: { hp: 42, r: 2.9, s: 800 }, gun: { hp: 150, r: 4, s: 3000 } };
function foe(k, x, z, o = {}) { const d = KIND[k], e = Object.assign({ k, x, z, x0: x, t: 0, r: d.r, hp: d.hp * hpK(), s: d.s, cd: R(0.6, 2), vx: 0, vz: 16, fl: 0 }, o); e.o = mk(GEO[k]); e.o.m.rotation.y = e.o.s.rotation.y = PI; prop(e.o, k === 'bomber' ? [[-2, -2, 1], [2, -2, 1]] : k === 'gun' ? [-4.5, -2.3, 2.3, 4.5].map((q) => [q, -1.8, 1.05]) : [[0, -2.1, 0.95]]); if (o.g && o.g.drop) e.o.scale.setScalar(1.08); G.E.push(e); return e; }
const shoot = (x, z, a, v, r = 0.5, c = '#ff4a7a') => eB.add({ x, z, vx: Math.sin(a) * v * (0.85 + dk() * 0.15), vz: Math.cos(a) * v * (0.85 + dk() * 0.15), r, c, t: 0 }), aim = (x, z) => Math.atan2(P.x - x, P.z - z);
const fan = (x, z, n, w, v, r, c, a = aim(x, z)) => { for (let i = 0; i < n; i++) shoot(x, z, a + (n > 1 ? (i / (n - 1) - 0.5) * w : 0), v, r, c); }, circ = (x, z, n, v, a = 0, r, c) => { for (let i = 0; i < n; i++) shoot(x, z, a + i / n * TAU, v, r, c); };
function foeTick(e, dt) {
  e.t += dt; e.fl -= dt; const ox = e.x, on = e.z > -30 && e.z < 2 && !P.dead;
  if (e.k === 'zero') { e.z += 15 * dt; e.x = e.x0 + (e.sin ? Math.sin(e.t * 2) * e.sin : 0); if ((e.cd -= dt) < 0 && on) { e.cd = 2.6; if (Math.random() < 0.55 * dk()) shoot(e.x, e.z + 1.5, aim(e.x, e.z), 15); } }
  else if (e.k === 'swoop') { const u = e.t * 0.55; e.x = e.d * (W + 5) * Math.cos(u * 1.9); e.z = -20 + Math.sin(u * 1.9) * 15 + e.t * 3; if (u > 1.7) e.z = 99; if ((e.cd -= dt) < 0 && on) { e.cd = 3; if (Math.random() < 0.45 * dk()) shoot(e.x, e.z, aim(e.x, e.z), 14); } }
  else if (e.k === 'kami') { if (e.t < 1.1) { e.z += (-17 - e.z) * Math.min(1, dt * 3.5); } else { if (!e.go) { e.go = 1; const a = aim(e.x, e.z); e.vx = Math.sin(a) * 27; e.vz = Math.max(14, Math.cos(a) * 27); } e.x += e.vx * dt; e.z += e.vz * dt; } }
  else { const big = e.k === 'gun', sz = big ? -17 : -14, life = big ? 15 : 9; if (e.t < life) e.z += (sz - e.z) * Math.min(1, dt * 1.4); else e.z += (e.t - life) * 14 * dt; e.x = e.x0 + Math.sin(e.t * 0.8) * 3; if (e.t > 1.6 && e.t < life && (e.cd -= dt) < 0 && on) { if (big) { e.n = (e.n || 0) + 1; e.cd = 1.15 / dk(); e.n % 3 ? fan(e.x, e.z + 3, 5, 0.9, 13, 0.55) : circ(e.x, e.z, 16, 10, e.t, 0.6, '#ffa030'); } else { e.cd = 1.6 / dk(); fan(e.x, e.z + 2, 3, 0.5, 13); } } }
  const o = e.o; o.position.set(e.x, 0, e.z); const vx = (e.x - ox) / Math.max(dt, 0.001); o.m.rotation.z += (cl(vx * 0.045, -0.9, 0.9) - o.m.rotation.z) * Math.min(1, dt * 8); o.m.material = e.fl > 0 ? HIT : MAT;
  if (e.z > BOT + 10) e.out = 1;
  if (!P.dead && Math.hypot(e.x - P.x, e.z - P.z) < e.r + 0.3) { hurt(); if (e.hp < 50) kill(e); }
}
function kill(e) { if (e.out) return; e.out = 1; G.score += e.s; const k = e.k === 'gun' ? 6 : e.k === 'bomber' ? 3.5 : 1; boom(e.x, e.z, k); snd(k > 3 ? 'big' : 'boom'); G.shake = Math.max(G.shake, k * 0.09); if (k > 5) for (let i = 0; i < 5; i++) later(0.08 * i, () => boom(e.x + R(-5, 5), e.z + R(-3, 3), 2));
  if (e.g && --e.g.n === 0 && e.g.drop) item(e.g.drop, e.x, e.z); if (e.k === 'bomber') item(Math.random() < 0.5 ? 'P' : 'S', e.x, e.z); if (e.k === 'gun') { item('P', e.x - 2, e.z); item('B', e.x + 2, e.z); } const n = k > 3 ? 6 : Math.random() < 0.3 ? 1 : 0; for (let i = 0; i < n; i++) item('S', e.x + R(-3, 3), e.z + R(-2, 2)); }
const IC = { P: ['#e03a20', 'P'], B: ['#3068d8', 'B'], W: ['#2c9a4a', 'W'], S: ['#e0a010', '★'], L: ['#d83a8a', '♥'] }, IM = {}; for (const k in IC) IM[k] = new T.SpriteMaterial({ map: tex((g, s) => { g.fillStyle = IC[k][0]; g.beginPath(); g.arc(s / 2, s / 2, s * 0.45, 0, TAU); g.fill(); g.lineWidth = s * 0.07; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = `900 ${s * 0.56}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(IC[k][1], s / 2, s * 0.53); }, 128), depthTest: false, toneMapped: false });
function item(k, x, z) { const o = new T.Sprite(IM[k]); o.scale.setScalar(k === 'S' ? 1.5 : 2.7); o.renderOrder = 9; scene.add(o); G.I.push({ k, x: cl(x, -W, W), z, vx: R(-3, 3), t: 0, o }); }
function take(k) { if (k === 'S') { G.score += 200; snd('coin'); return; } snd('up'); G.score += 500; ring(P.x, P.z, 5, 0x80ffd0, 0.4); if (k === 'P') { if (P.lv < 5) P.lv++; else G.score += 2000; } if (k === 'B') P.bomb = Math.min(9, P.bomb + 1); if (k === 'W') P.wing = 22; if (k === 'L') P.lives++; }

// ── 玩家 ──
const S1 = (x, z, a, d, v = 52, w = 0.7, l = 3.2, c = PL[OPT.plane].c, h = 0) => pB.add({ x, z, vx: Math.sin(a) * v, vz: -Math.cos(a) * v, d, w, l, c, h, t: 0 });
function fire() {
  const l = P.lv, x = P.x, z = P.z - 2; snd('shot');
  if (OPT.plane === 0) { const n = l + 1; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; S1(x + k * 0.55, z, k * (0.035 + l * 0.014), 1.15); } }
  else if (OPT.plane === 1) { const n = [2, 2, 3, 4, 5][l - 1], d = [1.15, 1.5, 1.5, 1.45, 1.5][l - 1]; for (let i = 0; i < n; i++) S1(x + (i - (n - 1) / 2) * 0.75, z, 0, d, 60, 0.85, 4); }
  else { const n = [2, 2, 3, 3, 4][l - 1]; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; S1(x + k * 0.7, z, k * 0.03, 1.0); } if (++P.mc % Math.max(3, 7 - l) === 0) for (const s of [-1, 1]) S1(x + s * 1.6, z + 1, s * 0.9, 3.2 + l * 0.5, 30, 1.1, 2.2, '#ffb060', 1); }
  if (P.wing > 0) for (const s of [-1, 1]) S1(x + s * 3.6, z + 1.5, s * 0.02, 0.9, 52, 0.55, 2.6, '#e8f4ff');
}
function bomb() { if (G.st !== 'play' || P.dead || P.bomb < 1 || P.enter > 0) return; P.bomb--; P.inv = Math.max(P.inv, 2.2); snd('big'); G.shake = 1.1; for (let i = 0; i < 6; i++) later(i * 0.13, () => { ring(P.x, -8, 26 + i * 3, i % 2 ? 0xff7020 : 0xffb040, 0.6); for (let j = 0; j < 4; j++) boom(R(-W, W), R(-27, 4), 3.5); eB.L.forEach((b) => puff(b.x, 0, b.z, 0, 2, 0, 0.35, 0.9, 0.1, FIRE[0])); eB.L = []; G.E.slice().forEach((e) => { if (e.z > -32) dmg(e, 22); }); if (G.boss) bossHit(G.boss, 26, null); }); hud(); }
function hurt() { if (P.inv > 0 || P.dead || G.god) return; P.dead = 1.5; P.lives--; P.lv = Math.max(1, P.lv - 1); P.wing = 0; P.o.visible = false; boom(P.x, P.z, 5); snd('die'); G.shake = 0.9; item('P', P.x, Math.max(-10, P.z - 9)); if (P.lives < 0) later(1.3, () => over()); hud(); }
const dmg = (e, d) => { e.hp -= d; e.fl = 0.05; if (e.hp <= 0) kill(e); };
function pTick(dt) {
  P.inv -= dt; if (P.wing > 0) P.wing -= dt;
  if (P.dead) { P.dead -= dt; if (P.dead <= 0 && P.lives >= 0) { P.dead = 0; Object.assign(P, { x: 0, z: BOT + 8, enter: 0.9, inv: 3, bomb: Math.max(P.bomb, 2) }); mouse = null; P.o.visible = true; } else if (P.dead <= 0) P.dead = 0.01; dot.visible = false; P.w.forEach((w) => { w.visible = false; }); return; }
  const ox = P.x; if (P.enter > 0) { P.enter -= dt; P.z += (8 - P.z) * Math.min(1, dt * 4); } else {
    const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), kz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); let v = 25 * (0.6 + 0.4 * OPT.sens / 100); if (kx || kz) { mouse = null; if (kx && kz) v *= 0.72; P.x += kx * v * dt; P.z += kz * v * dt; } else if (mouse) { const dx = mouse.x - P.x, dz = mouse.z - P.z, d = Math.hypot(dx, dz), m = Math.min(d * Math.min(1, dt * 16), 62 * OPT.sens / 100 * dt); if (d > 0.01) { P.x += dx / d * m; P.z += dz / d * m; } }
  }
  P.x = cl(P.x, -W, W); if (P.enter <= 0) P.z = cl(P.z, -26, BOT); const o = P.o; o.position.set(P.x, 0, P.z); o.m.rotation.z += (cl(-(P.x - ox) / Math.max(dt, 0.001) * 0.035, -0.75, 0.75) - o.m.rotation.z) * Math.min(1, dt * 10); o.visible = P.inv <= 0 || P.inv > 3.1 || (G.t * 14 | 0) % 3 > 0; dot.visible = true; dot.position.set(P.x, 0.9, P.z); dot.quaternion.copy(cam.quaternion);
  P.w.forEach((w, i) => { w.visible = P.wing > 0 && (P.wing > 3 || (G.t * 8 | 0) % 2 > 0); w.position.set(P.x + (i ? 3.6 : -3.6), 0, P.z + 1.5); w.m.rotation.z = o.m.rotation.z; });
  if (Math.random() < 0.5) puff(P.x + (OPT.plane === 1 ? pick([-1.05, 1.05]) : 0), 0, P.z + 2.4, 0, 0, 9, 0.18, 0.55, 0.1, FIRE[1], 0.7); if (P.enter <= 0 && (P.cd -= dt) <= 0) { P.cd += 0.1; if (P.cd < 0) P.cd = 0; fire(); }
}

// ── Boss ──
function bossIn() { const d = BOSS[G.stage], b = { d, x: 0, z: TOP - 22, t: 0, hp: d.hp * hpK() / (1 + G.stage * 0.35), fl: 0, cd: 1.5, i: 0, ph: 0, tur: [] }; b.max = b.hp; b.o = mk(bossG[G.stage], d.y); b.o.m.rotation.y = b.o.s.rotation.y = d.rot; b.o.scale.setScalar(BS); b.o.position.y = d.y; d.tur.forEach(([x, z], i) => { const m = new T.Mesh(turG, MAT); m.position.set(x, G.stage === 1 ? (Math.abs(z) > 1 ? 0.6 : 0.5) : 0.5, z); if (G.stage === 1) m.scale.setScalar(1.25); b.o.add(m); b.tur.push({ m, x, z, hp: b.max * 0.07, cd: 2 + i * 0.5, fl: 0 }); }); G.boss = b; $('boss').classList.remove('hide'); $('boss').firstElementChild.textContent = d.n; }
function bossHit(b, v, q) { if (b.dead || b.t < 2.2) return; if (q) { q.hp -= v; q.fl = 0.05; if (q.hp <= 0) { q.m.visible = false; q.off = 1; boom(b.x + q.x * BS, b.z + q.z * BS, 4); snd('big'); G.shake = 0.5; G.score += 2000; b.hp -= b.max * 0.03; item('S', b.x + q.x * BS, b.z + q.z * BS); } } b.hp -= v; b.fl = 0.04; if (b.hp <= 0) bossDie(b); }
function bossDie(b) { b.dead = 1; if (P.lives < 0) P.lives = 0; /* 同歸於盡算你贏 */ eB.L = []; G.Z.forEach((z) => gone(z.o)); G.Z = []; G.Q = []; P.inv = 12; G.score += 20000 * (G.stage + 1); mus = null; for (let i = 0; i < 26; i++) later(i * 0.12, () => { boom(b.x + R(-13, 13) * BS, b.z + R(-5, 5) * BS, R(2, 5)); snd('boom'); G.shake = 0.5; }); later(3.2, () => { for (let i = 0; i < 9; i++) boom(b.x + R(-9, 9) * BS, b.z + R(-4, 4), 9); ring(b.x, b.z, 36, 0xff8030, 1); snd('big'); G.shake = 1.5; gone(b.o); G.boss = null; $('boss').classList.add('hide'); for (let i = 0; i < 14; i++) item('S', b.x + R(-12, 12) * BS, b.z + R(-4, 4)); item('L', b.x, b.z); msg('擊破！', b.d.n); });
  later(8, () => { if (G.stage < 2) start(G.stage + 1, 1); else { G.loop++; win(); } }); }
const ACT = {
  fan(b) { for (let k = 0; k < 4; k++) later(k * 0.42, () => { if (ok(b)) fan(b.x, b.z + 4 * BS, 5 + b.ph * 2 + (k % 2), 1.3 + b.ph * 0.2, 13 + k, 0.6); }); return 2.6; },
  ring(b) { for (let k = 0; k < 3 + b.ph; k++) later(k * 0.6, () => { if (ok(b)) circ(b.x, b.z, 20 + b.ph * 4, 10.5, k * 0.11, 0.65, '#ffa030'); }); return 3 + b.ph * 0.4; },
  burst(b) { for (let k = 0; k < 14 + b.ph * 5; k++) later(k * 0.11, () => { if (ok(b)) for (const s of [-1, 1]) shoot(b.x + s * 8 * BS, b.z + 2, aim(b.x + s * 8 * BS, b.z) + R(-0.09, 0.09), 19, 0.5); }); return 3; },
  rain(b) { for (let k = 0; k < 34 + b.ph * 12; k++) later(k * 0.07, () => { if (ok(b)) shoot(R(-W, W), b.z + 1, R(-0.18, 0.18), R(10, 17), 0.5, '#70c8ff'); }); return 4; },
  spiral(b) { const a0 = R(0, TAU), s = Math.random() < 0.5 ? 1 : -1; for (let k = 0; k < 44; k++) later(k * 0.075, () => { if (ok(b)) for (let j = 0; j < 3 + b.ph; j++) shoot(b.x, b.z, a0 + s * k * 0.17 + j / (3 + b.ph) * TAU, 11.5, 0.6, j % 2 ? '#c070ff' : '#ff4a7a'); }); return 4.2; },
  curtain(b) { for (let k = 0; k < 4 + b.ph; k++) later(k * 0.85, () => { if (!ok(b)) return; const h = cl(P.x + R(-7, 7), -W + 3, W - 3); for (let x = -W - 2; x <= W + 2; x += 1.9) if (Math.abs(x - h) > 3.3) shoot(x, b.z + 2, 0, 11.5, 0.6, '#5ce0a0'); }); return 4.6; }, // 每一排都留一個缺口
  laser(b) { for (let k = 0; k < 2 + b.ph; k++) later(k * 1.15, () => { if (ok(b)) (b.ph > 1 ? [-6, 0, 6] : b.ph ? [-3.5, 3.5] : [0]).forEach((d) => beam(cl(P.x + d, -W, W), b.z + 3)); }); return 2.4 + b.ph * 1.1; } };
const ok = (b) => G.boss === b && !b.dead && !P.dead, BM = [new T.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.35, depthWrite: false }), new T.MeshBasicMaterial({ color: 0xff6a28, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending })];
function beam(x, z) { const o = new T.Mesh(BOX, BM[0]); o.scale.set(2.8, 0.1, 60); o.position.set(x, 0.1, z + 30); o.renderOrder = 7; scene.add(o); G.Z.push({ x, z, t: 0, o }); }
function bossTick(b, dt) {
  b.t += dt; b.fl -= dt; if (!b.dead) { b.z += (-19 - b.z) * Math.min(1, dt * 1.5); b.x = Math.sin(Math.max(0, b.t - 3) * 0.45) * W * 0.28; } else b.z += dt * 1.5; b.o.position.set(b.x, b.d.y - (b.dead ? 1 : 0), b.z); b.o.m.material = b.fl > 0 && (G.t * 12 | 0) % 2 ? HITB : MAT; if (G.stage === 2) b.o.m.rotation.z = Math.sin(b.t) * 0.05;
  const f = b.hp / b.max, ph = f > 0.66 ? 0 : f > 0.33 ? 1 : 2; if (ph !== b.ph) { b.ph = ph; boom(b.x, b.z, 6); snd('big'); msg(ph === 1 ? 'Boss 火力增強！' : 'Boss 全力攻擊！', '', 1.3, 1); item(ph === 1 ? 'P' : 'B', b.x, b.z); } if (b.ph > 0 && Math.random() < dt * 14) puff(b.x + R(-9, 9) * BS, 1.5, b.z + R(-3, 3), 0, 3, 5, 0.9, 0.9, 3, pick(SMK), 0.6); $('boss').querySelector('i').style.width = Math.max(0, f * 100) + '%';
  if (b.dead || b.t < 2.6) return; if ((b.cd -= dt) < 0) { b.cd = ACT[b.d.acts[b.i++ % b.d.acts.length]](b) / (0.7 + dk() * 0.3) + 0.5; }
  for (const q of b.tur) { if (q.off) continue; q.fl -= dt; q.m.material = q.fl > 0 ? HIT : MAT; const x = b.x + q.x * BS, z = b.z + q.z * BS; q.m.rotation.y = aim(x, z); if ((q.cd -= dt) < 0 && !P.dead) { q.cd = R(2.2, 3.4) / dk(); shoot(x, z, aim(x, z), 14, 0.5, '#ffe060'); } }
  for (const [x, z, r] of b.d.hit) if (!P.dead && Math.hypot(b.x + x * BS - P.x, b.z + z * BS - P.z) < r * BS) hurt();
}

// ── 主迴圈 ──
function tick(dt) {
  G.t += dt; G.T += dt; for (let i = G.Q.length - 1; i >= 0; i--) { const q = G.Q[i]; if (q && (q.t -= dt) <= 0) { G.Q.splice(i, 1); q.f(); if (G.st !== 'play') return; } }
  while (G.wi < G.waves.length && G.waves[G.wi].t < G.T) G.waves[G.wi++].f();
  if (G.wi >= G.waves.length && !G.bossT && (!G.E.length || G.T > 72)) { G.bossT = 1; msg('⚠ 警告 ⚠', BOSS[G.stage].n + ' 接近中', 2.6, 1); snd('warn'); mus = null; later(2.4, () => { bossIn(); play('b'); }); }
  pTick(dt); G.E.slice().forEach((e) => { if (!e.out) foeTick(e, dt); }); G.E = G.E.filter((e) => { if (e.out) gone(e.o); return !e.out; }); if (G.boss) bossTick(G.boss, dt);
  const b = G.boss; for (const q of pB.L) { q.t += dt; if (q.h && q.t > 0.12) { let t = null, m = 1e9; for (const e of G.E) { const d = Math.hypot(e.x - q.x, e.z - q.z); if (d < m && e.z > -30) { m = d; t = e; } } if (b && !b.dead && !t) t = b; if (t) { const a = Math.atan2(t.x - q.x, t.z - q.z), c = Math.atan2(q.vx, q.vz), d = Math.atan2(Math.sin(a - c), Math.cos(a - c)), n = c + cl(d, -8 * dt, 8 * dt), v = Math.min(46, 30 + q.t * 30); q.vx = Math.sin(n) * v; q.vz = Math.cos(n) * v; } if (Math.random() < 0.5) puff(q.x, 0, q.z, 0, 0, 2, 0.3, 0.5, 0.9, SMK[1], 0.4); }
    q.x += q.vx * dt; q.z += q.vz * dt; if (q.z < TOP - 2 || q.t > 3 || Math.abs(q.x) > W + 14) { q.x0 = 1; continue; }
    for (const e of G.E) if (!e.out && Math.abs(e.x - q.x) < e.r + 0.3 && Math.abs(e.z - q.z) < e.r + 1) { dmg(e, q.d); q.x0 = 1; break; }
    if (!q.x0 && b && !b.dead) { const lx = (q.x - b.x) / BS, lz = (q.z - b.z) / BS; for (const u of b.tur) if (!u.off && Math.hypot(u.x - lx, u.z - lz) < 1.8) { bossHit(b, q.d, u); q.x0 = 1; break; } if (!q.x0) for (const [x, z, r] of b.d.hit) if (Math.hypot(x - lx, z - lz) < r) { bossHit(b, q.d, null); q.x0 = 1; break; } }
    if (q.x0) { snd('hit'); puff(q.x, 0.5, q.z, R(-5, 5), 3, R(-2, 6), 0.16, 0.9, 0.2, FIRE[0]); } }
  pB.L = pB.L.filter((q) => !q.x0);
  for (const q of eB.L) { q.x += q.vx * dt; q.z += q.vz * dt; q.t += dt; if (!P.dead && Math.hypot(q.x - P.x, q.z - P.z) < q.r * 0.7 + 0.32) { q.x0 = 1; hurt(); } if (q.z > BOT + 7 || q.z < TOP - 12 || Math.abs(q.x) > W + 12 || q.t > 12) q.x0 = 1; } eB.L = eB.L.filter((q) => !q.x0);
  for (const z of G.Z) { z.t += dt; const on = z.t > 0.85; if (on && !z.on) { z.on = 1; z.o.material = BM[1]; snd('laser'); G.shake = Math.max(G.shake, 0.3); } z.o.scale.x = on ? 2.8 * (1 - cl((z.t - 1.25) / 0.25, 0, 1)) * (0.9 + 0.1 * Math.sin(z.t * 70)) : 2.8 * (0.25 + 0.75 * ((z.t * 9 | 0) % 2)); if (on && z.t < 1.35 && Math.abs(P.x - z.x) < 1.5 && P.z > z.z) hurt(); if (z.t > 1.5) gone(z.o); } G.Z = G.Z.filter((z) => z.t <= 1.5);
  for (const q of G.I) { q.t += dt; const d = Math.hypot(P.x - q.x, P.z - q.z); if (!P.dead && d < 7) { q.x += (P.x - q.x) / d * 24 * dt; q.z += (P.z - q.z) / d * 24 * dt; } else { q.x += q.vx * dt; q.z += (q.k === 'S' ? 9 : 5.5) * dt; if (Math.abs(q.x) > W) q.vx = -Math.sign(q.x) * Math.abs(q.vx); } q.o.position.set(q.x, 0.5 + Math.sin(q.t * 5) * 0.2, q.z); if (!P.dead && d < 2) { q.out = 1; take(q.k); } if (q.z > BOT + 6) q.out = 1; } G.I = G.I.filter((q) => { if (q.out) gone(q.o); return !q.out; });
  if (G.score >= G.next) { G.next *= 2; P.lives++; snd('up'); msg('加一架！', '', 1.2); } if (mT > 0 && (mT -= dt) <= 0) $('msg').innerHTML = ''; hud();
}
let hk = ''; function hud() { const k = [G.score, P.lives, P.lv, P.bomb, G.stage].join(); if (k === hk) return; hk = k; OPT.hi = Math.max(OPT.hi, G.score); $('score').textContent = G.score.toLocaleString(); $('hi').textContent = '最高 ' + OPT.hi.toLocaleString(); $('lv').textContent = '✈'.repeat(Math.max(0, Math.min(8, P.lives))); $('pw').innerHTML = [1, 2, 3, 4, 5].map((i) => `<i class="${i <= P.lv ? 'on' : ''}"></i>`).join(''); $('bBtn').innerHTML = `炸彈<br>× ${P.bomb}`; $('stage').textContent = SKY[G.stage].n; }
function bg(dt) { // 就算暫停或在主選單，海和雲也會動
  const v = 11 * dt; seaU.t.value += dt; seaU.s.value += v; for (const o of ISL) { o.position.z += v; if (o.position.z > 50) { o.position.z -= 190; o.position.x = R(-30, 30); o.rotation.y = R(0, TAU); } } for (const c of CLD) { c.position.z += v * 1.5; if (c.position.z > 40) { c.position.z -= 135; c.position.x = R(-34, 34); } }
  let n = 0; pt.u.h.value = ren.domElement.height / (2 * Math.tan(cam.fov * PI / 360)); for (let i = 0; i < pt.n; i++) { const q = pt.L[i]; if (q.t <= 0) continue; q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const u = 1 - Math.max(0, q.t) / q.life; pt.p.set([q.x, q.y, q.z], n * 3); pt.c.set([q.c[0], q.c[1], q.c[2], q.a * (1 - u)], n * 4); pt.s[n++] = q.s0 + (q.s1 - q.s0) * u; } pt.g.setDrawRange(0, n); for (const k of ['position', 'k', 's']) pt.g.attributes[k].needsUpdate = true;
  for (const m of RN) if (m.visible) { const d = m.userData; d.t += dt; const u = d.t / d.life; if (u >= 1) m.visible = false; else { m.scale.setScalar(d.r * (1 - (1 - u) * (1 - u))); m.material.opacity = 0.8 * (1 - u); } }
  G.shake = Math.max(0, G.shake - dt * 1.8); cam.position.set(camP.x + R(-1, 1) * G.shake, camP.y, camP.z + R(-1, 1) * G.shake); pB.draw(); eB.draw(); }
let l = 0; function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.04, (t - l) / 1000 || 0.016); l = t; if (G.hold) return; if (G.st === 'play') tick(dt); if (G.st !== 'pause') bg(dt); ren.render(scene, cam); }

// ── 選單與操作 ──
function panel(t, s, b, f) { $('pT').textContent = t; $('pS').innerHTML = s; $('resume').textContent = b; $('resume').onclick = () => { audio(); $('pause').classList.add('hide'); f(); }; $('sens').value = OPT.sens; $('sensV').textContent = OPT.sens + '%'; $('vm').value = OPT.vm; $('vs').value = OPT.vs; $('pause').classList.remove('hide'); }
function pause() { if (G.st !== 'play') return; G.st = 'pause'; for (const k in keys) keys[k] = 0; ptr = null; panel('暫停', '', '繼續', () => { G.st = 'play'; }); }
function over() { G.st = 'over'; save(); const s = G.stage; panel('任務失敗', `得分 ${G.score.toLocaleString()}<br>最高 ${OPT.hi.toLocaleString()}`, '從這一關再來', () => { const lp = G.loop; start(s); G.loop = lp; }); }
function win() { G.st = 'over'; save(); panel('大獲全勝！', `黑鷹軍團被你打垮了<br>得分 ${G.score.toLocaleString()}　最高 ${OPT.hi.toLocaleString()}`, '挑戰下一輪（更難）', () => start(0, 1)); }
function title() { clearAll(); mus = null; G.st = 'title'; gone(P.o); (P.w || []).forEach(gone); dot.visible = false; look(0); ['hud', 'pause'].forEach((i) => $(i).classList.add('hide')); $('title').classList.remove('hide'); menu(); }
function menu() { $('planes').innerHTML = PL.map((p, i) => `<button class="pl ${i === OPT.plane ? 'sel' : ''}" data-p="${i}"><b style="color:${p.c}">${p.n}</b><small>${p.d}</small></button>`).join(''); $('diffs').innerHTML = DF.map((d, i) => `<button class="df ${i === OPT.diff ? 'sel' : ''}" data-d="${i}">${d[0]}</button>`).join(''); }
$('title').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; audio(); if (b.dataset.p) OPT.plane = +b.dataset.p; if (b.dataset.d) OPT.diff = +b.dataset.d; save(); menu(); snd('coin'); if (b.id === 'start') start(0); });
$('quit').onclick = () => { save(); title(); }; $('pBtn').onclick = pause; $('bBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); bomb(); });
[['sens', (v) => { $('sensV').textContent = v + '%'; }], ['vm', vol], ['vs', vol]].forEach(([k, f]) => { $(k).oninput = () => { OPT[k] = +$(k).value; f(OPT[k]); save(); }; });
addEventListener('keydown', (e) => { if (e.code === 'KeyP' || e.code === 'Escape') { if (G.st === 'pause') $('resume').click(); else pause(); return; } if (/^Arrow|Space/.test(e.code)) { if (G.st === 'play') e.preventDefault(); } if (!e.repeat && (e.code === 'Space' || e.code === 'KeyB')) bomb(); keys[e.code] = 1; }); addEventListener('keyup', (e) => { keys[e.code] = 0; });
const cv = ren.domElement, ray = new T.Vector3(), at = (e) => { ray.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0.5).unproject(cam).sub(cam.position); const k = -cam.position.y / ray.y; return { x: cl(cam.position.x + ray.x * k, -W, W), z: cl(cam.position.z + ray.z * k, -26, BOT) }; };
cv.addEventListener('pointerdown', (e) => { if (G.st !== 'play') return; if (e.pointerType === 'mouse') { if (e.button === 2) bomb(); return; } if (!ptr) ptr = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => { if (G.st !== 'play') return; if (e.pointerType === 'mouse') { mouse = at(e); return; } if (ptr && ptr.id === e.pointerId && !P.dead && P.enter <= 0) { const k = 52 / innerHeight * OPT.sens / 100 * 1.15; P.x = cl(P.x + (e.clientX - ptr.x) * k, -W, W); P.z = cl(P.z + (e.clientY - ptr.y) * k * 1.15, -26, BOT); } if (ptr && ptr.id === e.pointerId) { ptr.x = e.clientX; ptr.y = e.clientY; } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (ptr && ptr.id === e.pointerId) ptr = null; }); addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.__G = { G, P, OPT, start, eB, pB, step: (s) => { for (let i = 0; i < s * 50; i++) { if (G.st === 'play') tick(0.02); bg(0.02); } ren.render(scene, cam); }, bomb, get W() { return W; }, set mouse(v) { mouse = v; } };
title(); requestAnimationFrame(loop);
})();
