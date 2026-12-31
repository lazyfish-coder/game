(function (global) {
  'use strict';

/**
 * 新手村五大 Boss 零卡頓高質感 3D 特效模組 (UnifiedBossVFX3D + UnifiedBossSFX)
 * - 全部幾何體、柔光漸層貼圖與粒子池於初始化時一次建立，戰鬥與大跳落地全程 ZERO 幾何體分配，杜絕卡頓！
 * - 採用柔邊羽化程序貼圖（月牙刀氣、貼地裂紋、八股毒蛛網、能量光柱、柔光衝擊環），兼顧 3D 透視與動漫級質感。
 */
class UnifiedBossVFX3D {
  constructor(scene, getHeightAt) {
    this.scene = scene;
    this.getHeightAt = typeof getHeightAt === 'function' ? getHeightAt : () => 0;
    this.effects = [];

    // 1. 預先烘焙柔邊羽化程序貼圖（一次生成，全程共用！）
    this.texGlow = this._makeCanvasTex(128, (g, s) => {
      const h = s * 0.5;
      const gr = g.createRadialGradient(h, h, 0, h, h, h);
      gr.addColorStop(0.0, 'rgba(255,255,255,1.0)');
      gr.addColorStop(0.28, 'rgba(255,255,255,0.72)');
      gr.addColorStop(0.62, 'rgba(255,255,255,0.18)');
      gr.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, s, s);
    });

    this.texRing = this._makeCanvasTex(256, (g, s) => {
      const h = s * 0.5;
      const gr = g.createRadialGradient(h, h, h * 0.62, h, h, h);
      gr.addColorStop(0.0, 'rgba(255,255,255,0.0)');
      gr.addColorStop(0.55, 'rgba(255,255,255,0.18)');
      gr.addColorStop(0.82, 'rgba(255,255,255,0.98)');
      gr.addColorStop(0.92, 'rgba(255,255,255,0.55)');
      gr.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, s, s);
    });

    this.texSlash = this._makeCanvasTex(256, (g, s) => {
      const h = s * 0.5;
      g.save();
      g.translate(h, h);
      for (let layer = 0; layer < 2; layer++) {
        g.beginPath();
        const rOut = h * (layer === 0 ? 0.94 : 0.91);
        const rIn = h * (layer === 0 ? 0.56 : 0.78);
        const steps = 32;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const a = -Math.PI * 0.68 + t * Math.PI * 1.36;
          const x = Math.cos(a) * rOut;
          const y = Math.sin(a) * rOut;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        for (let i = steps; i >= 0; i--) {
          const t = i / steps;
          const a = -Math.PI * 0.68 + t * Math.PI * 1.36;
          const bulge = Math.sin(t * Math.PI);
          const ri = rOut - (rOut - rIn) * Math.pow(bulge, 0.75);
          g.lineTo(Math.cos(a) * ri, Math.sin(a) * ri);
        }
        g.closePath();
        g.fillStyle = layer === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,1.0)';
        g.fill();
      }
      g.restore();
    });

    this.texCrack = this._makeCanvasTex(256, (g, s) => {
      const h = s * 0.5;
      g.translate(h, h);
      // 暗底裂坑＋發光裂縫（單張貼圖取代 16 個幾何體，零卡頓！）
      const gr = g.createRadialGradient(0, 0, 2, 0, 0, h * 0.92);
      gr.addColorStop(0.0, 'rgba(255,255,255,0.92)');
      gr.addColorStop(0.45, 'rgba(255,255,255,0.42)');
      gr.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g.strokeStyle = gr;
      g.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const a = (Math.PI * 2 * i) / 9 + (i % 2 ? 0.14 : -0.1);
        const len = h * (0.62 + (i % 3) * 0.12);
        const midA = a + (i % 2 ? 0.16 : -0.16);
        g.lineWidth = 4.2;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(midA) * len * 0.48, Math.sin(midA) * len * 0.48);
        g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        g.stroke();
        // 分岔裂紋
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(Math.cos(midA) * len * 0.48, Math.sin(midA) * len * 0.48);
        g.lineTo(Math.cos(a + 0.35) * len * 0.8, Math.sin(a + 0.35) * len * 0.8);
        g.stroke();
      }
    });

    this.texWeb = this._makeCanvasTex(256, (g, s) => {
      const h = s * 0.5;
      g.translate(h, h);
      const rad = h * 0.92;
      g.strokeStyle = 'rgba(255,255,255,0.95)';
      g.lineWidth = 2.8;
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        g.stroke();
      }
      for (let r = 1; r <= 4; r++) {
        const rr = (rad * r) / 4;
        g.lineWidth = 2.6 - r * 0.25;
        g.beginPath();
        for (let i = 0; i <= 8; i++) {
          const a0 = (Math.PI * 2 * i) / 8;
          const a1 = (Math.PI * 2 * (i + 1)) / 8;
          const am = (a0 + a1) * 0.5;
          const x0 = Math.cos(a0) * rr, y0 = Math.sin(a0) * rr;
          const x1 = Math.cos(a1) * rr, y1 = Math.sin(a1) * rr;
          const cx = Math.cos(am) * rr * 0.82, cy = Math.sin(am) * rr * 0.82;
          if (i === 0) g.moveTo(x0, y0);
          g.quadraticCurveTo(cx, cy, x1, y1);
        }
        g.stroke();
      }
    });

    this.texBeam = this._makeCanvasTex(128, (g, s) => {
      const gr = g.createLinearGradient(0, 0, 0, s);
      gr.addColorStop(0.0, 'rgba(255,255,255,0.0)');
      gr.addColorStop(0.25, 'rgba(255,255,255,0.85)');
      gr.addColorStop(0.85, 'rgba(255,255,255,1.0)');
      gr.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, s, s);
    });

    // 2. 預先建立所有共用 3D 幾何體（戰鬥中全程零 new Geometry！）
    this.geoGround = new THREE.PlaneGeometry(2, 2);
    this.geoGround.rotateX(-Math.PI / 2);
    this.geoCyl = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true);
    this.geoCone = new THREE.ConeGeometry(0.45, 1, 8, 1, true);
    this.geoConeFwd = new THREE.ConeGeometry(0.45, 1, 8, 1, true);
    this.geoConeFwd.rotateX(Math.PI / 2);
    this.geoConeFwd.translate(0, 0, 0.5);
    this.geoTorus = new THREE.TorusGeometry(1, 0.08, 6, 18);
    this.geoSlice = new THREE.BoxGeometry(1.5, 0.085, 0.35);
    this.geoMask = new THREE.BoxGeometry(0.4, 0.52, 0.1);
    this.geoFang = new THREE.ConeGeometry(0.24, 1.3, 5);
    this.geoNeedle = new THREE.ConeGeometry(0.11, 2.2, 5);
    this.geoNeedle.rotateX(Math.PI / 2);

    // 3. 預先分配粒子池（64 顆重用粒子，大跳落地絕不觸發 GC／Shader 編譯卡頓！）
    this.poolSize = 64;
    this.poolIdx = 0;
    this.pool = [];
    const ptGeo = new THREE.PlaneGeometry(0.55, 0.55);
    for (let i = 0; i < this.poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.texGlow,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(ptGeo, mat);
      mesh.visible = false;
      if (this.scene) this.scene.add(mesh);
      this.pool.push({ mesh, mat, active: false, vx: 0, vy: 0, vz: 0, grav: 10, age: 0, life: 0.4, baseScale: 1 });
    }
  }

  _makeCanvasTex(size, fn) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    fn(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }

  _groundY(x, z, fallbackY = 0) {
    const gy = this.getHeightAt(x, z);
    return Number.isFinite(gy) ? gy : fallbackY;
  }

  _matAdd(color, opacity = 0.9, map = null) {
    return new THREE.MeshBasicMaterial({
      color,
      map,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
  }

  _matAlpha(color, opacity = 0.65, map = null) {
    return new THREE.MeshBasicMaterial({
      color,
      map,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide
    });
  }

  _addEffect(group, duration, onUpdate) {
    this.scene.add(group);
    this.effects.push({ group, age: 0, duration, onUpdate });
  }

  _emitParticles(origin, count, opts = {}) {
    const color = opts.color ?? 0xffffff;
    const speedMin = opts.speedMin ?? 4;
    const speedMax = opts.speedMax ?? 11;
    const upMin = opts.upMin ?? 1.5;
    const upMax = opts.upMax ?? 5.5;
    const grav = opts.gravity ?? 12;
    const lifeMin = opts.lifeMin ?? 0.28;
    const lifeMax = opts.lifeMax ?? 0.52;
    const scale = opts.scale ?? 1.0;

    for (let i = 0; i < count; i++) {
      const pt = this.pool[this.poolIdx];
      this.poolIdx = (this.poolIdx + 1) % this.poolSize;
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      pt.active = true;
      pt.age = 0;
      pt.life = lifeMin + Math.random() * (lifeMax - lifeMin);
      pt.vx = Math.cos(a) * spd;
      pt.vy = upMin + Math.random() * (upMax - upMin);
      pt.vz = Math.sin(a) * spd;
      pt.grav = grav;
      pt.baseScale = scale * (0.7 + Math.random() * 0.6);
      pt.mat.color.setHex(color);
      pt.mat.opacity = 0.95;
      pt.mesh.position.set(
        origin.x + (Math.random() - 0.5) * (opts.spread || 0.7),
        origin.y + (Math.random() - 0.5) * 0.35,
        origin.z + (Math.random() - 0.5) * (opts.spread || 0.7)
      );
      pt.mesh.scale.setScalar(pt.baseScale);
      pt.mesh.visible = true;
    }
  }

  // === BOSS 01：刀疤劉（柔邊月牙刀氣、單張發光地裂＋柔光衝擊波、疾風突刺） ===
  spawnSlash3D(pos, rotY, opts = {}) {
    const r = opts.radius || 5.2;
    const color = opts.color ?? 0xff5722;
    const coreColor = opts.coreColor ?? 0xfef08a;
    const dir = opts.clockwise ? 1 : -1;
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + (opts.yOff ?? 1.45), pos.z);
    g.rotation.y = rotY;

    const m1 = this._matAdd(color, 0.92, this.texSlash);
    const m2 = this._matAdd(coreColor, 0.98, this.texSlash);
    const arc1 = new THREE.Mesh(this.geoGround, m1);
    const arc2 = new THREE.Mesh(this.geoGround, m2);
    arc1.scale.setScalar(r);
    arc2.scale.setScalar(r * 0.92);
    arc2.position.y = 0.04;
    const tilt = opts.tilt ?? (dir > 0 ? 0.24 : -0.24);
    arc1.rotation.z = tilt;
    arc2.rotation.z = tilt;
    g.add(arc1, arc2);

    this._emitParticles(new THREE.Vector3(pos.x, pos.y + 1.4, pos.z), 8, { color: coreColor, speedMin: 6, speedMax: 13, scale: 1.1 });

    this._addEffect(g, opts.duration || 0.3, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.7));
      g.rotation.y = rotY + (-1.05 + ease * 2.1) * dir;
      g.scale.setScalar(0.72 + ease * 0.42);
      m1.opacity = fade * 0.92;
      m2.opacity = fade;
    });
  }

  spawnSlam3D(pos, opts = {}) {
    const maxR = opts.radius || 7.5;
    const color = opts.color ?? 0xff4b26;
    const coreColor = opts.coreColor ?? 0xfef08a;
    const gy = this._groundY(pos.x, pos.z, pos.y);

    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.1, pos.z);

    const crackMat = this._matAdd(color, 0.95, this.texCrack);
    const crack = new THREE.Mesh(this.geoGround, crackMat);
    crack.scale.setScalar(maxR * 0.92);
    crack.rotation.y = Math.random() * Math.PI * 2;
    g.add(crack);

    const ringMat = this._matAdd(coreColor, 0.95, this.texRing);
    const ring = new THREE.Mesh(this.geoGround, ringMat);
    ring.position.y = 0.06;
    g.add(ring);

    const flashMat = this._matAdd(color, 0.78, this.texGlow);
    const flash = new THREE.Mesh(this.geoGround, flashMat);
    flash.position.y = 0.04;
    g.add(flash);

    this._emitParticles(new THREE.Vector3(pos.x, gy + 0.45, pos.z), 10, { color, speedMin: 5, speedMax: 12, upMin: 3, upMax: 8, gravity: 16, scale: 1.45 });

    this._addEffect(g, 1.15, (p) => {
      const ringP = Math.min(1, p * 2.1);
      const ease = 1 - Math.pow(1 - ringP, 3);
      ring.scale.setScalar(0.8 + ease * maxR * 1.12);
      ringMat.opacity = Math.max(0, (1 - Math.pow(ringP, 1.5)) * 0.95);
      flash.scale.setScalar(0.8 + ease * maxR * 0.72);
      flashMat.opacity = Math.max(0, (1 - p * 3.8) * 0.78);
      crackMat.opacity = p < 0.55 ? 0.92 : (1 - (p - 0.55) / 0.45) * 0.92;
    });
  }

  spawnWindThrust3D(pos, rotY, opts = {}) {
    const len = opts.length || 9.0;
    const color = opts.color ?? 0xfb923c;
    const coreColor = opts.coreColor ?? 0xfef08a;
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.45, pos.z);
    g.rotation.y = rotY;

    const lMat = this._matAdd(color, 0.78, this.texBeam);
    const lance = new THREE.Mesh(this.geoConeFwd, lMat);
    lance.scale.set(2.0, 2.0, len);
    g.add(lance);

    const rMats = [];
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const rm = this._matAdd(k === 0 ? coreColor : color, 0.88);
      const rg = new THREE.Mesh(this.geoTorus, rm);
      rg.position.z = 1.6 + k * (len * 0.25);
      g.add(rg);
      rings.push(rg);
      rMats.push(rm);
    }

    this._addEffect(g, 0.36, (p) => {
      const ease = 1 - Math.pow(1 - Math.min(1, p * 1.9), 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.7));
      lance.scale.set(2.0 * (1 - p * 0.35), 2.0 * (1 - p * 0.35), len * (0.3 + ease * 0.85));
      lMat.opacity = fade * 0.78;
      rings.forEach((rg, k) => {
        rg.scale.setScalar(0.6 + ease * (1.35 - k * 0.16));
        rMats[k].opacity = fade * 0.85;
      });
    });
  }

  // === BOSS 02：腐屍道人 ===
  spawnCorpsePunch3D(pos, rotY, opts = {}) {
    const isFinisher = Boolean(opts.isFinisher);
    const color = opts.color ?? 0x4ade80;
    const coreColor = opts.coreColor ?? 0xecfccb;
    const sc = (opts.scale || 1.0) * (isFinisher ? 1.42 : 1.0);
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.35, pos.z);
    g.rotation.y = rotY;

    const cMat = this._matAdd(color, 0.82, this.texBeam);
    const cone = new THREE.Mesh(this.geoConeFwd, cMat);
    cone.scale.set(2.2 * sc, 2.2 * sc, 3.8 * sc);
    g.add(cone);

    const rMat = this._matAdd(coreColor, 0.92);
    const ring = new THREE.Mesh(this.geoTorus, rMat);
    ring.position.z = 1.6 * sc;
    g.add(ring);

    this._emitParticles(new THREE.Vector3(pos.x, pos.y + 1.3, pos.z), isFinisher ? 9 : 5, { color, speedMin: 4, speedMax: 10, scale: isFinisher ? 1.4 : 1.0 });

    this._addEffect(g, isFinisher ? 0.35 : 0.25, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.75));
      g.position.x = pos.x + Math.sin(rotY) * (ease * 1.8 * sc);
      g.position.z = pos.z + Math.cos(rotY) * (ease * 1.8 * sc);
      ring.scale.setScalar((0.6 + ease * 1.4) * sc);
      cMat.opacity = fade * 0.82;
      rMat.opacity = fade * 0.92;
    });
  }

  spawnPoisonField3D(pos, opts = {}) {
    const r = opts.radius || 7.2;
    const dur = opts.duration || 3.2;
    const color = opts.color ?? 0x22c55e;
    const coreColor = opts.coreColor ?? 0xbef264;
    const darkColor = opts.darkColor ?? 0x052e16;
    const gy = this._groundY(pos.x, pos.z, pos.y);

    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.1, pos.z);

    const dMat = this._matAlpha(darkColor, 0.62, this.texGlow);
    const disc = new THREE.Mesh(this.geoGround, dMat);
    disc.scale.setScalar(r);
    g.add(disc);

    const rMat = this._matAdd(color, 0.85, this.texRing);
    const ring = new THREE.Mesh(this.geoGround, rMat);
    ring.scale.setScalar(r);
    ring.position.y = 0.04;
    g.add(ring);

    let emitAcc = 0;
    this._addEffect(g, dur, (p, dt) => {
      const fade = p > 0.78 ? 1 - (p - 0.78) / 0.22 : Math.min(1, p * 5);
      const pulse = 1 + Math.sin(p * dur * 6) * 0.03;
      disc.scale.setScalar(r * pulse);
      ring.scale.setScalar(r * pulse);
      dMat.opacity = fade * 0.62;
      rMat.opacity = fade * 0.85;
      emitAcc += dt * 7 * fade;
      while (emitAcc >= 1) {
        emitAcc -= 1;
        const a = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * r * 0.8;
        this._emitParticles(
          new THREE.Vector3(pos.x + Math.cos(a) * rad, gy + 0.35, pos.z + Math.sin(a) * rad),
          1,
          { color: Math.random() > 0.35 ? color : coreColor, speedMin: 0.4, speedMax: 1.2, upMin: 2.0, upMax: 3.8, gravity: -0.6, lifeMin: 0.5, lifeMax: 0.85, scale: 2.1 }
        );
      }
    });
  }

  spawnPoisonBlast3D(pos, rotY, opts = {}) {
    const len = opts.range || 8.5;
    const color = opts.color ?? 0x4ade80;
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.35, pos.z);
    g.rotation.y = rotY;
    const mat = this._matAdd(color, 0.62, this.texBeam);
    const cone = new THREE.Mesh(this.geoConeFwd, mat);
    cone.scale.set(4.5, 4.5, len);
    g.add(cone);
    this._addEffect(g, 0.42, (p) => {
      const ease = 1 - Math.pow(1 - Math.min(1, p * 1.8), 3);
      cone.scale.set(4.5 * (0.5 + ease * 0.65), 4.5 * (0.5 + ease * 0.65), len * (0.25 + ease * 0.85));
      mat.opacity = Math.max(0, (1 - Math.pow(p, 1.6)) * 0.62);
    });
  }

  // === BOSS 03：血狼王 ===
  spawnWolfClaw3D(pos, rotY, opts = {}) {
    const r = opts.radius || 5.4;
    const lines = Math.min(4, opts.lines || 4);
    const color = opts.color ?? 0xf43f5e;
    const coreColor = opts.coreColor ?? 0xffe4e6;
    const dir = opts.clockwise ? 1 : -1;

    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.5, pos.z);
    g.rotation.y = rotY;
    const mats = [];
    for (let i = 0; i < lines; i++) {
      const m = this._matAdd(i % 2 === 0 ? color : coreColor, 0.92, this.texSlash);
      mats.push(m);
      const arc = new THREE.Mesh(this.geoGround, m);
      arc.position.y = (i - (lines - 1) * 0.5) * 0.46;
      arc.scale.setScalar(r * (1.0 - Math.abs(i - (lines - 1) * 0.5) * 0.08));
      arc.rotation.z = 0.28 * dir;
      g.add(arc);
    }
    this._emitParticles(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), 8, { color, speedMin: 6, speedMax: 13, scale: 1.2 });
    this._addEffect(g, 0.28, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.7));
      g.rotation.y = rotY + (-0.95 + ease * 1.9) * dir;
      g.scale.setScalar(0.75 + ease * 0.35);
      for (const m of mats) m.opacity = fade * 0.92;
    });
  }

  spawnWolfHowl3D(pos, opts = {}) {
    const maxR = opts.radius || 9.2;
    const color = opts.color ?? 0xe11d48;
    const coreColor = opts.coreColor ?? 0xfecdd3;
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.55, pos.z);
    const rings = [];
    const mats = [];
    for (let k = 0; k < 3; k++) {
      const m = this._matAdd(k === 0 ? coreColor : color, 0.92, this.texRing);
      const rg = new THREE.Mesh(this.geoGround, m);
      rg.position.y = k * 0.35;
      g.add(rg);
      rings.push(rg);
      mats.push(m);
    }
    this._addEffect(g, 0.68, (p) => {
      rings.forEach((rg, k) => {
        const rp = Math.max(0, Math.min(1, p * 1.35 - k * 0.18));
        rg.scale.setScalar(0.6 + (1 - Math.pow(1 - rp, 2.5)) * maxR);
        mats[k].opacity = rp > 0 && rp < 1 ? (1 - rp) * 0.9 : 0;
      });
    });
  }

  spawnWolfBite3D(pos, rotY, opts = {}) {
    const color = opts.color ?? 0xe11d48;
    const coreColor = opts.coreColor ?? 0xffe4e6;
    const sc = opts.scale || 1.2;
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.45, pos.z);
    g.rotation.y = rotY;
    const upper = new THREE.Group();
    const lower = new THREE.Group();
    const fMat = this._matAdd(color, 0.94);
    const cMat = this._matAdd(coreColor, 0.98);
    for (let f = -2; f <= 2; f++) {
      const fx = f * 0.54 * sc;
      const fz = (1 - Math.abs(f) * 0.22) * 0.65 * sc;
      const fh = (1.0 - Math.abs(f) * 0.14) * sc;
      const uf = new THREE.Mesh(this.geoFang, f === 0 ? cMat : fMat);
      uf.position.set(fx, 0, fz); uf.rotation.x = Math.PI; uf.scale.setScalar(fh);
      upper.add(uf);
      const lf = new THREE.Mesh(this.geoFang, f === 0 ? cMat : fMat);
      lf.position.set(fx, 0, fz); lf.scale.setScalar(fh);
      lower.add(lf);
    }
    g.add(upper, lower);
    this._emitParticles(new THREE.Vector3(pos.x, pos.y + 1.45, pos.z), 8, { color, speedMin: 5, speedMax: 12, scale: 1.25 });
    this._addEffect(g, 0.34, (p) => {
      const clamp = Math.min(1, p * 3.6);
      const gap = (1 - Math.pow(clamp, 2.2)) * 2.0 * sc;
      const fade = Math.max(0, 1 - Math.pow(p, 1.85));
      upper.position.y = gap;
      lower.position.y = -gap;
      fMat.opacity = fade * 0.94;
      cMat.opacity = fade;
    });
  }

  spawnWolfAvatarSlam3D(pos, opts = {}) {
    const maxR = opts.radius || 10.5;
    const color = opts.color ?? 0xbe123c;
    const coreColor = opts.coreColor ?? 0xfecdd3;
    const gy = this._groundY(pos.x, pos.z, pos.y);
    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.12, pos.z);

    const pMatOuter = this._matAdd(color, 0.68, this.texBeam);
    const pOuter = new THREE.Mesh(this.geoCyl, pMatOuter);
    pOuter.scale.set(2.5, 22, 2.5);
    pOuter.position.y = 11;
    g.add(pOuter);

    const pMatInner = this._matAdd(coreColor, 0.94, this.texBeam);
    const pInner = new THREE.Mesh(this.geoCyl, pMatInner);
    pInner.scale.set(0.9, 22, 0.9);
    pInner.position.y = 11;
    g.add(pInner);

    const crackMat = this._matAdd(color, 0.95, this.texCrack);
    const crack = new THREE.Mesh(this.geoGround, crackMat);
    crack.scale.setScalar(maxR);
    g.add(crack);

    const ringMat = this._matAdd(coreColor, 0.95, this.texRing);
    const ring = new THREE.Mesh(this.geoGround, ringMat);
    ring.position.y = 0.06;
    g.add(ring);

    this._emitParticles(new THREE.Vector3(pos.x, gy + 0.6, pos.z), 12, { color, speedMin: 6, speedMax: 15, upMin: 4, upMax: 11, gravity: 14, scale: 1.6 });

    this._addEffect(g, 0.92, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.5));
      const pFade = p < 0.6 ? 1 - p / 0.6 : 0;
      pOuter.scale.set(2.5 * pFade + 0.1, 22, 2.5 * pFade + 0.1);
      pInner.scale.set(0.9 * pFade + 0.05, 22, 0.9 * pFade + 0.05);
      pMatOuter.opacity = pFade * 0.68;
      pMatInner.opacity = pFade * 0.94;
      ring.scale.setScalar(0.8 + ease * maxR * 1.15);
      ringMat.opacity = fade * 0.95;
      crackMat.opacity = fade * 0.92;
    });
  }

  // === BOSS 04：千面鬼（3D 悟空式橫向切層瞬移、四面具旋轉） ===
  spawnBlink3D(fromPos, toPos, opts = {}) {
    const color = opts.color ?? 0xa855f7;
    const coreColor = opts.coreColor ?? 0xf5d0fe;
    const g = new THREE.Group();

    const makeCluster = (centerPos) => {
      const cg = new THREE.Group();
      cg.position.set(centerPos.x, centerPos.y + 1.25, centerPos.z);
      const sMatW = this._matAdd(0xffffff, 0.95);
      const sMatC = this._matAdd(color, 0.88);
      const slices = [];
      for (let i = 0; i < 8; i++) {
        const s = new THREE.Mesh(this.geoSlice, i % 2 === 0 ? sMatW : sMatC);
        s.position.y = (i / 7 - 0.5) * 2.1;
        cg.add(s);
        slices.push({ mesh: s, dir: i % 2 === 0 ? 1 : -1, spd: 0.8 + (i % 3) * 0.28 });
      }
      const rMat = this._matAdd(coreColor, 0.92, this.texRing);
      const ring = new THREE.Mesh(this.geoGround, rMat);
      ring.position.y = -0.8;
      cg.add(ring);
      g.add(cg);
      return { slices, sMatW, sMatC, ring, rMat };
    };

    const startC = makeCluster(fromPos);
    const endC = makeCluster(toPos);

    this._emitParticles(new THREE.Vector3(toPos.x, toPos.y + 1.25, toPos.z), 8, { color: 0xffffff, speedMin: 5, speedMax: 11, scale: 1.0 });

    this._addEffect(g, 0.34, (p) => {
      const dp = Math.min(1, p / 0.52);
      const dFade = p < 0.52 ? 1 - dp : 0;
      startC.sMatW.opacity = dFade * 0.95;
      startC.sMatC.opacity = dFade * 0.85;
      startC.slices.forEach((sl) => {
        sl.mesh.scale.x = 1 + dp * 3.8 * sl.spd;
        sl.mesh.position.x = sl.dir * dp * 2.2 * sl.spd;
      });
      startC.ring.scale.setScalar(0.6 + dp * 3.8);
      startC.rMat.opacity = dFade * 0.9;

      const ap = Math.max(0, Math.min(1, (p - 0.16) / 0.84));
      const aFade = p > 0.16 ? 1 - Math.pow(ap, 1.5) : 0;
      const conv = Math.max(0, 1 - ap / 0.42);
      const cOp = p > 0.16 && ap < 0.44 ? (1 - ap / 0.44) : 0;
      endC.sMatW.opacity = cOp * 0.95;
      endC.sMatC.opacity = cOp * 0.85;
      endC.slices.forEach((sl) => {
        sl.mesh.scale.x = 1 + conv * 3.6 * sl.spd;
        sl.mesh.position.x = -sl.dir * conv * 2.0 * sl.spd;
      });
      endC.ring.scale.setScalar(0.6 + (1 - Math.pow(1 - ap, 3)) * 4.8);
      endC.rMat.opacity = aFade * 0.92;
    });
  }

  spawnDisguise3D(pos, opts = {}) {
    const color = opts.color ?? 0xa855f7;
    const coreColor = opts.coreColor ?? 0xfef08a;
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.35, pos.z);
    const mMat = this._matAdd(coreColor, 0.92);
    const masks = [];
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(this.geoMask, mMat);
      g.add(mesh);
      masks.push(mesh);
    }
    const rMat = this._matAdd(color, 0.88, this.texRing);
    const ring = new THREE.Mesh(this.geoGround, rMat);
    ring.position.y = -1.1;
    g.add(ring);
    this._addEffect(g, 0.64, (p) => {
      const fade = Math.max(0, 1 - Math.pow(p, 1.65));
      const rad = 1.1 + Math.sin(p * Math.PI) * 2.8;
      masks.forEach((mesh, i) => {
        const a = p * Math.PI * 3.2 + (i * Math.PI * 0.5);
        mesh.position.set(Math.cos(a) * rad, Math.sin(p * Math.PI * 2 + i) * 0.35, Math.sin(a) * rad);
        mesh.rotation.y = -a + Math.PI / 2;
      });
      mMat.opacity = fade * 0.92;
      ring.scale.setScalar(0.8 + (1 - Math.pow(1 - p, 2.5)) * 4.6);
      rMat.opacity = fade * 0.88;
    });
  }

  // === BOSS 05：毒寡婦（單張高精細 3D 貼地毒蛛網、扇形毒針、三層仙門靈石光柱） ===
  spawnSpiderWeb3D(pos, opts = {}) {
    const maxR = opts.radius || 10.5;
    const color = opts.color ?? 0x9333ea;
    const coreColor = opts.coreColor ?? 0xe879f9;
    const gy = this._groundY(pos.x, pos.z, pos.y);
    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.13, pos.z);

    const wMat = this._matAdd(coreColor, 0.94, this.texWeb);
    const web = new THREE.Mesh(this.geoGround, wMat);
    web.scale.setScalar(maxR);
    g.add(web);

    const glowMat = this._matAdd(color, 0.55, this.texGlow);
    const glow = new THREE.Mesh(this.geoGround, glowMat);
    glow.scale.setScalar(maxR * 0.85);
    glow.position.y = -0.02;
    g.add(glow);

    this._emitParticles(new THREE.Vector3(pos.x, gy + 0.5, pos.z), 8, { color: 0xa3e635, speedMin: 4, speedMax: 10, scale: 1.25 });

    this._addEffect(g, 1.05, (p) => {
      const snap = 1 - Math.pow(1 - Math.min(1, p * 4.0), 3);
      const fade = p < 0.6 ? 1 : Math.max(0, 1 - (p - 0.6) / 0.4);
      g.scale.setScalar(Math.max(0.05, snap));
      g.rotation.y = p * 0.25;
      wMat.opacity = fade * 0.94;
      glowMat.opacity = fade * 0.55;
    });
  }

  spawnVenomNeedles3D(pos, rotY, opts = {}) {
    const count = Math.min(13, opts.count || 11);
    const color = opts.color ?? 0xa855f7;
    const g = new THREE.Group();
    const mat = this._matAdd(color, 0.95);
    const needles = [];
    const spread = 0.96;
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0 : (i / (count - 1) - 0.5);
      const ang = rotY + frac * spread;
      const m = new THREE.Mesh(this.geoNeedle, mat);
      m.position.set(pos.x + Math.sin(ang) * 1.0, pos.y + 1.45, pos.z + Math.cos(ang) * 1.0);
      m.rotation.y = ang;
      g.add(m);
      needles.push({ mesh: m, vx: Math.sin(ang) * 28, vz: Math.cos(ang) * 28 });
    }
    this._addEffect(g, 0.44, (p, dt) => {
      mat.opacity = Math.max(0, (1 - Math.pow(p, 2)) * 0.95);
      for (const nd of needles) {
        nd.mesh.position.x += nd.vx * dt;
        nd.mesh.position.z += nd.vz * dt;
      }
    });
  }

  spawnSpiritDetonation3D(pos, opts = {}) {
    const maxR = opts.radius || 12.0;
    const color = opts.color ?? 0xa855f7;
    const gy = this._groundY(pos.x, pos.z, pos.y);
    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.14, pos.z);

    const pMat1 = this._matAdd(color, 0.62, this.texBeam);
    const p1 = new THREE.Mesh(this.geoCyl, pMat1);
    p1.scale.set(2.9, 26, 2.9); p1.position.y = 13;
    const pMat2 = this._matAdd(0x38bdf8, 0.85, this.texBeam);
    const p2 = new THREE.Mesh(this.geoCyl, pMat2);
    p2.scale.set(1.5, 26, 1.5); p2.position.y = 13;
    const pMat3 = this._matAdd(0xfef9c3, 0.98, this.texBeam);
    const p3 = new THREE.Mesh(this.geoCyl, pMat3);
    p3.scale.set(0.62, 26, 0.62); p3.position.y = 13;
    g.add(p1, p2, p3);

    const crackMat = this._matAdd(0x38bdf8, 0.95, this.texCrack);
    const crack = new THREE.Mesh(this.geoGround, crackMat);
    crack.scale.setScalar(maxR);
    g.add(crack);

    const ringMat = this._matAdd(0xfef08a, 0.96, this.texRing);
    const ring = new THREE.Mesh(this.geoGround, ringMat);
    ring.position.y = 0.06;
    g.add(ring);

    this._emitParticles(new THREE.Vector3(pos.x, gy + 0.8, pos.z), 12, { color: 0x38bdf8, speedMin: 6, speedMax: 15, upMin: 4, upMax: 12, gravity: 11, scale: 1.55 });

    this._addEffect(g, 0.96, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.55));
      const cFade = p < 0.6 ? 1 - p / 0.6 : 0;
      p1.scale.set(2.9 * cFade + 0.1, 26, 2.9 * cFade + 0.1);
      p2.scale.set(1.5 * cFade + 0.08, 26, 1.5 * cFade + 0.08);
      p3.scale.set(0.62 * cFade + 0.04, 26, 0.62 * cFade + 0.04);
      pMat1.opacity = cFade * 0.62;
      pMat2.opacity = cFade * 0.85;
      pMat3.opacity = cFade * 0.98;
      ring.scale.setScalar(0.8 + ease * maxR * 1.15);
      ringMat.opacity = fade * 0.96;
      crackMat.opacity = fade * 0.95;
    });
  }

  update(dt, camera = null) {
    if (!dt || dt <= 0) return;
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.age += dt;
      if (ef.age >= ef.duration) {
        this.scene.remove(ef.group);
        const disposed = new Set();
        ef.group.traverse((obj) => {
          if (obj.material && !disposed.has(obj.material)) {
            disposed.add(obj.material);
            obj.material.dispose();
          }
        });
        this.effects.splice(i, 1);
      } else {
        ef.onUpdate(Math.min(1, ef.age / ef.duration), dt);
      }
    }
    for (let i = 0; i < this.poolSize; i++) {
      const pt = this.pool[i];
      if (!pt.active) continue;
      pt.age += dt;
      if (pt.age >= pt.life) {
        pt.active = false;
        pt.mesh.visible = false;
      } else {
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.vy -= pt.grav * dt;
        const p = pt.age / pt.life;
        pt.mat.opacity = (1 - p) * 0.95;
        pt.mesh.scale.setScalar(pt.baseScale * (1 - p * 0.45));
        if (camera) pt.mesh.quaternion.copy(camera.quaternion);
      }
    }
  }
}


class UnifiedBossSFX {
            constructor() {
                this.ctx = null; this.masterGain = null; this.compressor = null; this.analyser = null;
                this.reverbNode = null; this.reverbGain = null; this.dryGain = null;
                this.whiteBuf = null; this.pinkBuf = null; this.shaperCurve = null; this.visData = null;
                this.settings = { enabled: true, masterVolume: 0.8, reverbMix: 0.38 };
            }

            _isAudioEnabled() {
                if (!this.settings.enabled) return false;
                if (window.GameAudio && typeof window.GameAudio.isMuted === 'function' && window.GameAudio.isMuted()) return false;
                if (window.GameAudio && window.GameAudio.sfxVolume) { const v = window.GameAudio.sfxVolume(); if (!v) return false; if (this.masterGain) this.masterGain.gain.value = this.settings.masterVolume * v; } // 跟著設定面板的音效音量
                return true;
            }

            init() {
                if (!this.ctx) {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return;
                    this.ctx = new AC();

                    this.compressor = this.ctx.createDynamicsCompressor();
                    this.compressor.threshold.value = -14; this.compressor.ratio.value = 8;

                    this.masterGain = this.ctx.createGain();
                    this.masterGain.gain.value = this.settings.masterVolume;

                    this.analyser = this.ctx.createAnalyser();
                    this.analyser.fftSize = 256;
                    this.visData = new Uint8Array(this.analyser.frequencyBinCount);

                    this.dryGain = this.ctx.createGain();
                    this.reverbNode = this.ctx.createConvolver();
                    this.reverbNode.buffer = this._impulse(1.3, 2.6);
                    this.reverbGain = this.ctx.createGain();
                    this.reverbGain.gain.value = this.settings.reverbMix;

                    this.dryGain.connect(this.compressor);
                    this.reverbNode.connect(this.reverbGain);
                    this.reverbGain.connect(this.compressor);
                    this.compressor.connect(this.masterGain);
                    this.masterGain.connect(this.analyser);
                    this.analyser.connect(this.ctx.destination);

                    const sr = this.ctx.sampleRate, len = Math.floor(sr * 1.5);
                    this.whiteBuf = this.ctx.createBuffer(1, len, sr);
                    this.pinkBuf = this.ctx.createBuffer(1, len, sr);
                    const wd = this.whiteBuf.getChannelData(0), pd = this.pinkBuf.getChannelData(0);
                    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
                    for (let i = 0; i < len; i++) {
                        const w = Math.random() * 2 - 1; wd[i] = w;
                        b0 = 0.99886*b0 + w*0.0555179; b1 = 0.99332*b1 + w*0.0750759;
                        b2 = 0.96900*b2 + w*0.1538520; b3 = 0.86650*b3 + w*0.3104856;
                        b4 = 0.55000*b4 + w*0.5329522; b5 = -0.7616*b5 - w*0.0168980;
                        pd[i] = (b0+b1+b2+b3+b4+b5+b6 + w*0.5362) * 0.11; b6 = w*0.115926;
                    }
                    this.shaperCurve = new Float32Array(256);
                    for (let i = 0; i < 256; i++) this.shaperCurve[i] = Math.tanh(((i*2)/256 - 1) * 2.4);
                }
                if (this.ctx.state === 'suspended') this.ctx.resume();
            }

            _impulse(dur, decay) {
                const sr = this.ctx.sampleRate, len = Math.floor(sr * dur), b = this.ctx.createBuffer(2, len, sr);
                for (let c = 0; c < 2; c++) {
                    const d = b.getChannelData(c);
                    for (let i = 0; i < len; i++) d[i] = (Math.random()*2 - 1) * Math.pow(1 - i/len, decay);
                }
                return b;
            }

            _bus(pan = 0, wetAmt = 0.65) {
                const inp = this.ctx.createGain(); let out = inp;
                if (this.ctx.createStereoPanner) {
                    const p = this.ctx.createStereoPanner();
                    p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
                    inp.connect(p); out = p;
                }
                out.connect(this.dryGain);
                if (wetAmt > 0 && this.reverbNode) {
                    const w = this.ctx.createGain(); w.gain.value = wetAmt;
                    out.connect(w); w.connect(this.reverbNode);
                }
                return inp;
            }

            _rate(slowMo = false) { return (slowMo ? 0.45 : 1.0) * (0.92 + Math.random() * 0.16); }

            updateSettings(p) {
                Object.assign(this.settings, p);
                if (this.masterGain && this.ctx) this.masterGain.gain.setTargetAtTime(this.settings.masterVolume, this.ctx.currentTime, 0.02);
            }

            // === BOSS 1：刀疤劉 ===
            playSlash(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.9+speed*0.14), dur = 0.21/Math.max(0.38, r), bus = this._bus(pan, 0.6);
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.5;
                    bp.frequency.setValueAtTime(4200*r, now); bp.frequency.exponentialRampToValueAtTime(340*r, now + dur*0.85);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.55, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random()*0.4, dur+0.04);

                    [1880, 3120].forEach((f, idx) => {
                        const o = this.ctx.createOscillator(), og = this.ctx.createGain();
                        o.type = idx ? 'sine' : 'sawtooth';
                        o.frequency.setValueAtTime(f*r, now); o.frequency.exponentialRampToValueAtTime(f*0.72*r, now + dur*0.75);
                        og.gain.setValueAtTime(idx ? 0.1 : 0.08, now); og.gain.exponentialRampToValueAtTime(0.001, now + dur*0.78);
                        o.connect(og); og.connect(bus); o.start(now); o.stop(now + dur);
                    });
                } catch(e) {}
            }

            playSlamImpact(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.9+speed*0.1), dur = 0.46/Math.max(0.38, r), bus = this._bus(pan, 0.85);
                    const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; sub.frequency.setValueAtTime(135*r, now); sub.frequency.exponentialRampToValueAtTime(30*r, now + dur*0.85);
                    sg.gain.setValueAtTime(0.65, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur + 0.02);

                    const w = this.ctx.createBufferSource(); w.buffer = this.pinkBuf;
                    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(1100*r, now); lp.frequency.exponentialRampToValueAtTime(100*r, now + dur);
                    const wg = this.ctx.createGain(); wg.gain.setValueAtTime(0.45, now); wg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    w.connect(lp); lp.connect(wg); wg.connect(bus); w.start(now, Math.random()*0.4, dur+0.04);
                } catch(e) {}
            }

            playWindThrust(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.9+speed*0.1), dur = 0.34/Math.max(0.38, r), bus = this._bus(pan, 0.72);
                    const b = this.ctx.createOscillator(), bg = this.ctx.createGain();
                    b.type = 'triangle'; b.frequency.setValueAtTime(1800*r, now); b.frequency.exponentialRampToValueAtTime(180*r, now + 0.05/r);
                    bg.gain.setValueAtTime(0.36, now); bg.gain.exponentialRampToValueAtTime(0.001, now + 0.09/r);
                    b.connect(bg); bg.connect(bus); b.start(now); b.stop(now + 0.1/r);

                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4.0;
                    bp.frequency.setValueAtTime(3400*r, now); bp.frequency.exponentialRampToValueAtTime(520*r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.38, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random()*0.4, dur+0.04);
                } catch(e) {}
            }

            // === BOSS 2：腐屍道人 ===
            playCorpsePunch(hitIndex = 0, speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, heavy = hitIndex >= 2;
                    const r = this._rate(slowMo)*(heavy ? 0.84 : 1.0 + hitIndex*0.06), dur = (heavy ? 0.34 : 0.2)/Math.max(0.4, r), bus = this._bus(pan, heavy ? 0.8 : 0.5);
                    const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; sub.type = heavy ? 'sine' : 'triangle';
                    sub.frequency.setValueAtTime((heavy ? 165 : 220)*r, now); sub.frequency.exponentialRampToValueAtTime((heavy ? 34 : 52)*r, now + dur*0.8);
                    sg.gain.setValueAtTime(heavy ? 0.62 : 0.42, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur + 0.02);

                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.0;
                    bp.frequency.setValueAtTime(2800*r, now); bp.frequency.exponentialRampToValueAtTime(420*r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(heavy ? 0.42 : 0.28, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random()*0.4, dur+0.04);
                    if (heavy) this._bubble(now + 0.06/r, r, bus, 0.2);
                } catch(e) {}
            }

            playPoisonGas(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.82/Math.max(0.4, r), bus = this._bus(pan, 0.9);
                    const src = this.ctx.createBufferSource(); src.buffer = this.pinkBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
                    bp.frequency.setValueAtTime(1900*r, now); bp.frequency.exponentialRampToValueAtTime(340*r, now + dur);
                    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.45, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    src.connect(bp); bp.connect(g); g.connect(bus); src.start(now, Math.random()*0.4, dur+0.04);
                    for (let i=0;i<4;i++) this._bubble(now + (0.08+i*0.12)/r, r, bus, 0.16);
                } catch(e) {}
            }

            playPoisonBlast(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.9+speed*0.1), dur = 0.44/Math.max(0.4, r), bus = this._bus(pan, 0.75);
                    const src = this.ctx.createBufferSource(); src.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.6;
                    bp.frequency.setValueAtTime(3100*r, now); bp.frequency.exponentialRampToValueAtTime(380*r, now + dur);
                    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.42, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    src.connect(bp); bp.connect(g); g.connect(bus); src.start(now, Math.random()*0.4, dur+0.04);
                } catch(e) {}
            }

            playPoisonTick(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    this._bubble(this.ctx.currentTime, this._rate(slowMo)*1.15, this._bus(pan, 0.35), 0.12);
                } catch(e) {}
            }

            // === BOSS 3：血狼王 ===
            playWolfClaw(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.92+speed*0.1), dur = 0.22/Math.max(0.4, r), bus = this._bus(pan, 0.65);
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.4;
                    bp.frequency.setValueAtTime(3600*r, now); bp.frequency.exponentialRampToValueAtTime(520*r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.55, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random()*0.4, dur+0.04);

                    const gr = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), gg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; gr.type = 'sawtooth';
                    gr.frequency.setValueAtTime(145*r, now); gr.frequency.exponentialRampToValueAtTime(52*r, now + dur*0.85);
                    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420*r;
                    gg.gain.setValueAtTime(0.32, now); gg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    gr.connect(lp); lp.connect(sh); sh.connect(gg); gg.connect(bus); gr.start(now); gr.stop(now + dur + 0.02);
                } catch(e) {}
            }

            playWolfHowl(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.92/Math.max(0.4, r), bus = this._bus(pan, 0.95);
                    [1.0, 1.49].forEach((mult, idx) => {
                        const o = this.ctx.createOscillator(), bp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
                        o.type = idx === 0 ? 'sawtooth' : 'triangle';
                        o.frequency.setValueAtTime(175*mult*r, now);
                        o.frequency.exponentialRampToValueAtTime(340*mult*r, now + dur*0.24);
                        o.frequency.exponentialRampToValueAtTime(130*mult*r, now + dur*0.92);
                        bp.type = 'bandpass'; bp.Q.value = 3.2;
                        bp.frequency.setValueAtTime(650*r, now); bp.frequency.exponentialRampToValueAtTime(1150*r, now + dur*0.3); bp.frequency.exponentialRampToValueAtTime(420*r, now + dur);
                        g.gain.setValueAtTime(0.01, now); g.gain.linearRampToValueAtTime(idx===0 ? 0.34 : 0.22, now + dur*0.14); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        o.connect(bp); bp.connect(g); g.connect(bus); o.start(now); o.stop(now + dur + 0.03);
                    });
                    const sub = this.ctx.createOscillator(), sg = this.ctx.createGain();
                    sub.frequency.setValueAtTime(110*r, now); sub.frequency.exponentialRampToValueAtTime(28*r, now + dur*0.8);
                    sg.gain.setValueAtTime(0.55, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur*0.85);
                    sub.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur);
                } catch(e) {}
            }

            playWolfBite(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), bus = this._bus(pan, 0.72);
                    const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; sub.type = 'triangle';
                    sub.frequency.setValueAtTime(240*r, now); sub.frequency.exponentialRampToValueAtTime(36*r, now + 0.16/r);
                    sg.gain.setValueAtTime(0.66, now); sg.gain.exponentialRampToValueAtTime(0.001, now + 0.22/r);
                    sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + 0.24/r);

                    const snap = this.ctx.createBufferSource(); snap.buffer = this.whiteBuf;
                    const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1850*r; hp.Q.value = 1.4;
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.48, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1/r);
                    snap.connect(hp); hp.connect(ng); ng.connect(bus); snap.start(now, Math.random()*0.4, 0.12/r);
                } catch(e) {}
            }

            playWolfAvatarCharge(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.56/Math.max(0.4, r), bus = this._bus(pan, 0.92);
                    [95, 142].forEach((f, idx) => {
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = idx === 0 ? 'sawtooth' : 'triangle';
                        o.frequency.setValueAtTime(f*r, now);
                        o.frequency.exponentialRampToValueAtTime(f*2.2*r, now + dur);
                        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
                        lp.frequency.setValueAtTime(320*r, now); lp.frequency.exponentialRampToValueAtTime(1600*r, now + dur);
                        g.gain.setValueAtTime(0.01, now); g.gain.linearRampToValueAtTime(idx===0 ? 0.28 : 0.18, now + dur*0.8); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        o.connect(lp); lp.connect(g); g.connect(bus); o.start(now); o.stop(now + dur + 0.03);
                    });
                } catch(e) {}
            }

            playWolfAvatarSlam(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.78/Math.max(0.38, r), bus = this._bus(pan, 0.95);
                    const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; sub.type = 'sine';
                    sub.frequency.setValueAtTime(155*r, now); sub.frequency.exponentialRampToValueAtTime(24*r, now + dur*0.88);
                    sg.gain.setValueAtTime(0.82, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur + 0.03);

                    const roar = this.ctx.createOscillator(), bp = this.ctx.createBiquadFilter(), rg = this.ctx.createGain();
                    roar.type = 'sawtooth';
                    roar.frequency.setValueAtTime(210*r, now); roar.frequency.exponentialRampToValueAtTime(68*r, now + dur*0.7);
                    bp.type = 'bandpass'; bp.Q.value = 2.6; bp.frequency.setValueAtTime(880*r, now); bp.frequency.exponentialRampToValueAtTime(240*r, now + dur*0.7);
                    rg.gain.setValueAtTime(0.36, now); rg.gain.exponentialRampToValueAtTime(0.001, now + dur*0.75);
                    roar.connect(bp); bp.connect(rg); rg.connect(bus); roar.start(now); roar.stop(now + dur*0.8);

                    const w = this.ctx.createBufferSource(); w.buffer = this.pinkBuf;
                    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(1800*r, now); lp.frequency.exponentialRampToValueAtTime(120*r, now + dur);
                    const wg = this.ctx.createGain(); wg.gain.setValueAtTime(0.58, now); wg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    w.connect(lp); lp.connect(wg); wg.connect(bus); w.start(now, Math.random()*0.4, dur+0.04);
                } catch(e) {}
            }

            // === BOSS 4：千面鬼 ===
            playGhostSlash(hitIndex = 0, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, fin = hitIndex >= 2;
                    const r = this._rate(slowMo) * (1.02 + hitIndex * 0.12), dur = (fin ? 0.24 : 0.16) / Math.max(0.4, r), bus = this._bus(pan, 0.65);
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.6;
                    bp.frequency.setValueAtTime(4800 * r, now); bp.frequency.exponentialRampToValueAtTime(620 * r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(fin ? 0.56 : 0.42, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);

                    [2350, 3680].forEach((f, idx) => {
                        const o = this.ctx.createOscillator(), og = this.ctx.createGain();
                        o.type = idx === 0 ? 'triangle' : 'sine';
                        o.frequency.setValueAtTime(f * r, now); o.frequency.exponentialRampToValueAtTime(f * 0.78 * r, now + dur * 0.8);
                        og.gain.setValueAtTime(fin ? 0.12 : 0.08, now); og.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.82);
                        o.connect(og); og.connect(bus); o.start(now); o.stop(now + dur);
                    });
                } catch(e) {}
            }

            playBlackMist(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.88 / Math.max(0.4, r), bus = this._bus(pan, 0.92);
                    const n = this.ctx.createBufferSource(); n.buffer = this.pinkBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.9;
                    bp.frequency.setValueAtTime(1600 * r, now); bp.frequency.exponentialRampToValueAtTime(260 * r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.01, now); ng.gain.linearRampToValueAtTime(0.48, now + 0.08 / r); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);

                    const o = this.ctx.createOscillator(), og = this.ctx.createGain();
                    o.type = 'sine'; o.frequency.setValueAtTime(128 * r, now); o.frequency.exponentialRampToValueAtTime(52 * r, now + dur);
                    og.gain.setValueAtTime(0.28, now); og.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    o.connect(og); og.connect(bus); o.start(now); o.stop(now + dur + 0.02);
                } catch(e) {}
            }

            playBlink(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), bus = this._bus(pan, 0.42);

                    // 悟空瞬間移動招牌「咻叮！」雙連瞬態高頻彈跳滑音（極致俐落、無拖泥帶水）
                    [0, 0.036 / r].forEach((offset, idx) => {
                        const t0 = now + offset;
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = idx === 0 ? 'sine' : 'triangle';
                        o.frequency.setValueAtTime((idx === 0 ? 1180 : 1650) * r, t0);
                        o.frequency.exponentialRampToValueAtTime((idx === 0 ? 4450 : 5400) * r, t0 + 0.024 / r);
                        o.frequency.exponentialRampToValueAtTime((idx === 0 ? 1720 : 2280) * r, t0 + 0.052 / r);
                        g.gain.setValueAtTime(0.005, t0);
                        g.gain.linearRampToValueAtTime(idx === 0 ? 0.38 : 0.3, t0 + 0.007 / r);
                        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.064 / r);
                        o.connect(g); g.connect(bus);
                        o.start(t0); o.stop(t0 + 0.07 / r);
                    });

                    // 空間折躍微金屬泛音叮聲
                    const ping = this.ctx.createOscillator(), pingG = this.ctx.createGain();
                    ping.type = 'sine';
                    ping.frequency.setValueAtTime(3950 * r, now + 0.03 / r);
                    ping.frequency.exponentialRampToValueAtTime(2950 * r, now + 0.11 / r);
                    pingG.gain.setValueAtTime(0.11, now + 0.03 / r);
                    pingG.gain.exponentialRampToValueAtTime(0.001, now + 0.115 / r);
                    ping.connect(pingG); pingG.connect(bus);
                    ping.start(now + 0.03 / r); ping.stop(now + 0.12 / r);

                    // 終點空氣真空回填「啪！」短促氣壓爆音
                    const popTime = now + 0.044 / r;
                    const pop = this.ctx.createOscillator(), pg = this.ctx.createGain();
                    pop.type = 'sine';
                    pop.frequency.setValueAtTime(360 * r, popTime);
                    pop.frequency.exponentialRampToValueAtTime(64 * r, popTime + 0.055 / r);
                    pg.gain.setValueAtTime(0.42, popTime);
                    pg.gain.exponentialRampToValueAtTime(0.001, popTime + 0.068 / r);
                    pop.connect(pg); pg.connect(bus);
                    pop.start(popTime); pop.stop(popTime + 0.075 / r);

                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 3.2;
                    hp.frequency.setValueAtTime(3800 * r, now); hp.frequency.exponentialRampToValueAtTime(1250 * r, now + 0.075 / r);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.24, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08 / r);
                    n.connect(hp); hp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, 0.095 / r);
                } catch(e) {}
            }

            playDisguise(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.52 / Math.max(0.4, r), bus = this._bus(pan, 0.85);
                    [520, 780, 1180].forEach((f, idx) => {
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = idx === 1 ? 'triangle' : 'sine';
                        const t0 = now + idx * 0.045 / r;
                        o.frequency.setValueAtTime(f * r, t0);
                        o.frequency.exponentialRampToValueAtTime(f * 1.45 * r, t0 + dur * 0.65);
                        g.gain.setValueAtTime(0.001, t0);
                        g.gain.linearRampToValueAtTime(0.14, t0 + 0.025 / r);
                        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.72);
                        o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur * 0.76);
                    });
                    const n = this.ctx.createBufferSource(); n.buffer = this.pinkBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.0;
                    bp.frequency.setValueAtTime(2200 * r, now); bp.frequency.exponentialRampToValueAtTime(480 * r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.32, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);
                } catch(e) {}
            }

            // === BOSS 5：毒寡婦（百毒門外門執事） ===
            playWidowWeb(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.36 / Math.max(0.4, r), bus = this._bus(pan, 0.72);
                    // 毒絲繃緊震弦聲
                    [620, 930, 1480].forEach((f, i) => {
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = i === 0 ? 'sawtooth' : 'triangle';
                        o.frequency.setValueAtTime(f * r, now + i * 0.02 / r);
                        o.frequency.exponentialRampToValueAtTime(f * 0.55 * r, now + dur);
                        const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 1.4 * r; bp.Q.value = 2.5;
                        g.gain.setValueAtTime(0.18 - i * 0.03, now + i * 0.02 / r); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        o.connect(bp); bp.connect(g); g.connect(bus); o.start(now + i * 0.02 / r); o.stop(now + dur + 0.02);
                    });
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 3.0;
                    hp.frequency.setValueAtTime(4200 * r, now); hp.frequency.exponentialRampToValueAtTime(900 * r, now + dur * 0.7);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.36, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.75);
                    n.connect(hp); hp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur);
                } catch(e) {}
            }

            playWidowNeedles(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), bus = this._bus(pan, 0.55);
                    for (let i = 0; i < 6; i++) {
                        const t0 = now + i * 0.026 / r;
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = 'sine';
                        o.frequency.setValueAtTime((2800 + i * 260) * r, t0);
                        o.frequency.exponentialRampToValueAtTime(820 * r, t0 + 0.08 / r);
                        g.gain.setValueAtTime(0.14, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.085 / r);
                        o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 0.09 / r);
                    }
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600 * r;
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.32, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24 / r);
                    n.connect(hp); hp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, 0.26 / r);
                } catch(e) {}
            }

            playWidowCauldron(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.85 / Math.max(0.4, r), bus = this._bus(pan, 0.9);
                    const sub = this.ctx.createOscillator(), sg = this.ctx.createGain();
                    sub.type = 'triangle'; sub.frequency.setValueAtTime(145 * r, now); sub.frequency.exponentialRampToValueAtTime(38 * r, now + dur * 0.6);
                    sg.gain.setValueAtTime(0.5, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.65);
                    sub.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur * 0.7);

                    const n = this.ctx.createBufferSource(); n.buffer = this.pinkBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.7;
                    bp.frequency.setValueAtTime(2200 * r, now); bp.frequency.exponentialRampToValueAtTime(320 * r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.46, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);
                    for (let i = 0; i < 5; i++) this._bubble(now + (0.06 + i * 0.11) / r, r * 1.15, bus, 0.18);
                } catch(e) {}
            }

            playWidowUltimate(isDetonate = false, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), bus = this._bus(pan, 0.92);
                    if (!isDetonate) {
                        // 仙門制式靈石高頻晶鳴蓄力
                        [880, 1320, 1760].forEach((f, idx) => {
                            const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                            o.type = 'sine';
                            o.frequency.setValueAtTime(f * r, now);
                            o.frequency.exponentialRampToValueAtTime(f * 1.65 * r, now + 0.46 / r);
                            g.gain.setValueAtTime(0.005, now); g.gain.linearRampToValueAtTime(0.14 - idx * 0.03, now + 0.36 / r); g.gain.exponentialRampToValueAtTime(0.001, now + 0.48 / r);
                            o.connect(g); g.connect(bus); o.start(now); o.stop(now + 0.5 / r);
                        });
                    } else {
                        // 靈石催化黑霧大爆發
                        const dur = 0.82 / Math.max(0.38, r);
                        const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                        sh.curve = this.shaperCurve; sub.type = 'sine';
                        sub.frequency.setValueAtTime(180 * r, now); sub.frequency.exponentialRampToValueAtTime(26 * r, now + dur * 0.85);
                        sg.gain.setValueAtTime(0.78, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur + 0.03);

                        const n = this.ctx.createBufferSource(); n.buffer = this.pinkBuf;
                        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
                        lp.frequency.setValueAtTime(2600 * r, now); lp.frequency.exponentialRampToValueAtTime(140 * r, now + dur);
                        const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.55, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        n.connect(lp); lp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);

                        const chime = this.ctx.createOscillator(), cg = this.ctx.createGain();
                        chime.type = 'triangle'; chime.frequency.setValueAtTime(2640 * r, now); chime.frequency.exponentialRampToValueAtTime(660 * r, now + 0.32 / r);
                        cg.gain.setValueAtTime(0.22, now); cg.gain.exponentialRampToValueAtTime(0.001, now + 0.35 / r);
                        chime.connect(cg); cg.connect(bus); chime.start(now); chime.stop(now + 0.38 / r);
                    }
                } catch(e) {}
            }

            _bubble(t0, r, bus, vol) {
                const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                o.type = 'sine';
                const f = (260 + Math.random()*240)*r;
                o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f*2.3, t0 + 0.045/r);
                g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01/r); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.055/r);
                o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 0.06/r);
            }

            drawVisualizer(vCtx, w, h, strokeColor = '#38bdf8') {
                vCtx.fillStyle = '#04060a'; vCtx.fillRect(0, 0, w, h);
                vCtx.strokeStyle = 'rgba(148,163,184,0.18)'; vCtx.lineWidth = 1;
                vCtx.beginPath(); vCtx.moveTo(0, h*0.5); vCtx.lineTo(w, h*0.5); vCtx.stroke();
                if (!this.analyser || !this.visData || !this.settings.enabled) return;
                this.analyser.getByteTimeDomainData(this.visData);
                vCtx.strokeStyle = strokeColor; vCtx.lineWidth = 1.5; vCtx.beginPath();
                const sl = w / this.visData.length;
                for (let i = 0; i < this.visData.length; i++) {
                    const y = h*0.5 + ((this.visData[i]-128)/128)*(h*0.46);
                    i === 0 ? vCtx.moveTo(0, y) : vCtx.lineTo(i*sl, y);
                }
                vCtx.stroke();
            }
        }

  global.UnifiedBossVFX3D = UnifiedBossVFX3D;
  global.UnifiedBossSFX = UnifiedBossSFX;
})(window);
