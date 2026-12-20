(function (global) {
  'use strict';

/**
 * 新手村五大 Boss 真 3D 立體特效模組 (UnifiedBossVFX3D + UnifiedBossSFX)
 * 01 刀疤劉 / 02 腐屍道人 / 03 血狼王 / 04 千面鬼(3D悟空瞬身) / 05 毒寡婦(3D蛛網・仙門靈石)
 * 全部以 Three.js 世界座標與 3D 幾何渲染，貼合地形、具備真實透視與前後遮擋。
 */
class UnifiedBossVFX3D {
  constructor(scene, getHeightAt) {
    this.scene = scene;
    this.getHeightAt = typeof getHeightAt === 'function' ? getHeightAt : () => 0;
    this.effects = [];
    this.particles = [];
    this.maxParticles = 320;

    // 共用基礎幾何體，降低 GC 與 draw call 開銷
    this.sphereGeo = new THREE.SphereGeometry(0.18, 6, 6);
    this.boxGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this.ringGeo = new THREE.RingGeometry(0.84, 1.0, 28);
    this.ringGeo.rotateX(-Math.PI / 2);
    this.discGeo = new THREE.CircleGeometry(1.0, 28);
    this.discGeo.rotateX(-Math.PI / 2);
    this.cylGeo = new THREE.CylinderGeometry(1.0, 1.0, 1.0, 16, 1, true);
    this.coneGeo = new THREE.ConeGeometry(0.35, 1.0, 8);
  }

  _groundY(x, z, fallbackY = 0) {
    const gy = this.getHeightAt(x, z);
    return Number.isFinite(gy) ? gy : fallbackY;
  }

  _matAdd(color, opacity = 0.9, doubleSide = true) {
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
  }

  _matAlpha(color, opacity = 0.72, doubleSide = true) {
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
  }

  _addEffect(group, duration, onUpdate, ownGeos = []) {
    this.scene.add(group);
    this.effects.push({ group, age: 0, duration, onUpdate, ownGeos });
  }

  _spawnParticles(origin, count, opts = {}) {
    const color = opts.color ?? 0xffffff;
    const speedMin = opts.speedMin ?? 4;
    const speedMax = opts.speedMax ?? 11;
    const upMin = opts.upMin ?? 1.5;
    const upMax = opts.upMax ?? 5.5;
    const gravity = opts.gravity ?? 12;
    const lifeMin = opts.lifeMin ?? 0.28;
    const lifeMax = opts.lifeMax ?? 0.58;
    const scale = opts.scale ?? 1.0;
    const isBox = Boolean(opts.isBox);

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        const old = this.particles.shift();
        this.scene.remove(old.mesh);
        old.mesh.material.dispose();
      }
      const mat = isBox ? this._matAlpha(color, 0.92, false) : this._matAdd(color, 0.92, false);
      const mesh = new THREE.Mesh(isBox ? this.boxGeo : this.sphereGeo, mat);
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * (opts.spread || 0.8),
        origin.y + (Math.random() - 0.5) * 0.4,
        origin.z + (Math.random() - 0.5) * (opts.spread || 0.8)
      );
      mesh.scale.setScalar(scale * (0.65 + Math.random() * 0.7));
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: upMin + Math.random() * (upMax - upMin),
        vz: Math.sin(a) * spd,
        gravity,
        age: 0,
        life: lifeMin + Math.random() * (lifeMax - lifeMin)
      });
    }
  }

  _spawnGroundCracks3D(pos, radius, colorHex, duration = 1.45) {
    const g = new THREE.Group();
    const gy = this._groundY(pos.x, pos.z, pos.y) + 0.09;
    g.position.set(pos.x, gy, pos.z);
    const ownGeos = [];
    const glowMats = [];
    const darkMats = [];

    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.28;
      const len = radius * (0.55 + Math.random() * 0.42);
      const segGeo = new THREE.PlaneGeometry(0.28, len);
      segGeo.rotateX(-Math.PI / 2);
      segGeo.translate(0, 0, len * 0.5);
      ownGeos.push(segGeo);

      const dMat = this._matAlpha(0x0b1220, 0.85);
      darkMats.push(dMat);
      const dark = new THREE.Mesh(segGeo, dMat);
      dark.rotation.y = ang;
      g.add(dark);

      const gGeo = new THREE.PlaneGeometry(0.11, len * 0.94);
      gGeo.rotateX(-Math.PI / 2);
      gGeo.translate(0, 0.02, len * 0.47);
      ownGeos.push(gGeo);
      const glMat = this._matAdd(colorHex, 0.95);
      glowMats.push(glMat);
      const glow = new THREE.Mesh(gGeo, glMat);
      glow.rotation.y = ang;
      g.add(glow);
    }

    this._addEffect(g, duration, (p) => {
      const fade = p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45;
      for (const m of darkMats) m.opacity = fade * 0.82;
      for (const m of glowMats) m.opacity = fade * (p < 0.35 ? 0.95 : 0.42);
    }, ownGeos);
  }

  // === BOSS 01：刀疤劉（3D 月牙刀氣、裂地重斬、疾風突刺） ===
  spawnSlash3D(pos, rotY, opts = {}) {
    const r = opts.radius || 5.2;
    const color = opts.color ?? 0xff5722;
    const coreColor = opts.coreColor ?? 0xfef08a;
    const dir = opts.clockwise ? 1 : -1;
    const dur = opts.duration || 0.32;

    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + (opts.yOff ?? 1.45), pos.z);
    g.rotation.y = rotY;

    const outerGeo = new THREE.TorusGeometry(r, r * 0.14, 8, 28, Math.PI * 0.88);
    outerGeo.rotateX(Math.PI / 2);
    const coreGeo = new THREE.TorusGeometry(r * 1.01, r * 0.055, 8, 28, Math.PI * 0.82);
    coreGeo.rotateX(Math.PI / 2);

    const oMat = this._matAdd(color, 0.88);
    const cMat = this._matAdd(coreColor, 0.98);
    const outer = new THREE.Mesh(outerGeo, oMat);
    const core = new THREE.Mesh(coreGeo, cMat);
    const tilt = opts.tilt ?? (dir > 0 ? 0.22 : -0.22);
    outer.rotation.z = tilt;
    core.rotation.z = tilt;
    g.add(outer, core);

    this._spawnParticles(new THREE.Vector3(pos.x, pos.y + 1.4, pos.z), 14, { color: coreColor, speedMin: 6, speedMax: 14, scale: 0.75 });

    this._addEffect(g, dur, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.7));
      g.rotation.y = rotY + (-0.95 + ease * 1.9) * dir;
      g.scale.setScalar(0.75 + ease * 0.45);
      oMat.opacity = fade * 0.88;
      cMat.opacity = fade;
    }, [outerGeo, coreGeo]);
  }

  spawnSlam3D(pos, opts = {}) {
    const maxR = opts.radius || 7.5;
    const color = opts.color ?? 0xff4b26;
    const coreColor = opts.coreColor ?? 0xfef08a;
    const gy = this._groundY(pos.x, pos.z, pos.y);
    this._spawnGroundCracks3D(pos, maxR, color, 1.5);

    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.14, pos.z);
    const rMat1 = this._matAdd(coreColor, 0.96);
    const rMat2 = this._matAdd(color, 0.84);
    const ring1 = new THREE.Mesh(this.ringGeo, rMat1);
    const ring2 = new THREE.Mesh(this.ringGeo, rMat2);
    ring2.position.y = 0.08;
    const flashMat = this._matAdd(color, 0.65);
    const flashDisc = new THREE.Mesh(this.discGeo, flashMat);
    g.add(ring1, ring2, flashDisc);

    this._spawnParticles(new THREE.Vector3(pos.x, gy + 0.5, pos.z), 18, { color, speedMin: 5, speedMax: 13, upMin: 3, upMax: 9, gravity: 18, scale: 1.15, isBox: true });

    this._addEffect(g, 0.62, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.65));
      ring1.scale.setScalar(0.8 + ease * maxR);
      ring2.scale.setScalar(0.5 + ease * maxR * 1.18);
      flashDisc.scale.setScalar(0.6 + ease * maxR * 0.55);
      rMat1.opacity = fade * 0.95;
      rMat2.opacity = fade * 0.82;
      flashMat.opacity = Math.max(0, (1 - p * 2.6) * 0.65);
    });
  }

  spawnWindThrust3D(pos, rotY, opts = {}) {
    const len = opts.length || 9.5;
    const color = opts.color ?? 0xfb923c;
    const coreColor = opts.coreColor ?? 0xfef08a;

    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.45, pos.z);
    g.rotation.y = rotY;

    const lanceGeo = new THREE.ConeGeometry(0.9, len, 10, 1, true);
    lanceGeo.rotateX(Math.PI / 2);
    lanceGeo.translate(0, 0, len * 0.5);
    const lMat = this._matAdd(color, 0.76);
    const lance = new THREE.Mesh(lanceGeo, lMat);
    g.add(lance);

    const coreGeo = new THREE.ConeGeometry(0.32, len * 1.05, 8);
    coreGeo.rotateX(Math.PI / 2);
    coreGeo.translate(0, 0, len * 0.52);
    const cMat = this._matAdd(coreColor, 0.96);
    g.add(new THREE.Mesh(coreGeo, cMat));

    const rings = [];
    const rMats = [];
    const torusGeo = new THREE.TorusGeometry(1.1, 0.08, 8, 20);
    for (let k = 0; k < 4; k++) {
      const rm = this._matAdd(k % 2 ? color : coreColor, 0.85);
      const rg = new THREE.Mesh(torusGeo, rm);
      rg.position.z = 1.6 + k * (len * 0.21);
      g.add(rg);
      rings.push(rg);
      rMats.push(rm);
    }

    this._addEffect(g, 0.38, (p) => {
      const ease = 1 - Math.pow(1 - Math.min(1, p * 1.9), 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.75));
      g.scale.set(1 - p * 0.35, 1 - p * 0.35, 0.3 + ease * 0.95);
      lMat.opacity = fade * 0.76;
      cMat.opacity = fade * 0.96;
      rings.forEach((rg, k) => {
        rg.scale.setScalar(0.55 + ease * (1.25 - k * 0.14));
        rMats[k].opacity = fade * 0.82;
      });
    }, [lanceGeo, coreGeo, torusGeo]);
  }

  // === BOSS 02：腐屍道人（3D 腐屍重拳、貼地毒沼領域、毒氣噴流） ===
  spawnCorpsePunch3D(pos, rotY, opts = {}) {
    const isFinisher = Boolean(opts.isFinisher);
    const color = opts.color ?? 0x4ade80;
    const coreColor = opts.coreColor ?? 0xecfccb;
    const sc = (opts.scale || 1.0) * (isFinisher ? 1.42 : 1.0);

    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.35, pos.z);
    g.rotation.y = rotY;

    const coneGeo = new THREE.ConeGeometry(1.15 * sc, 3.8 * sc, 10, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0, 1.9 * sc);
    const cMat = this._matAdd(color, 0.85);
    g.add(new THREE.Mesh(coneGeo, cMat));

    const tGeo = new THREE.TorusGeometry(0.95 * sc, 0.09 * sc, 8, 20);
    const rMats = [];
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const rm = this._matAdd(k === 0 ? coreColor : color, 0.9);
      const rg = new THREE.Mesh(tGeo, rm);
      rg.position.z = (0.6 + k * 0.95) * sc;
      g.add(rg);
      rings.push(rg);
      rMats.push(rm);
    }

    this._spawnParticles(new THREE.Vector3(pos.x, pos.y + 1.3, pos.z), isFinisher ? 16 : 9, { color, speedMin: 4, speedMax: 11, scale: isFinisher ? 1.1 : 0.8 });

    this._addEffect(g, isFinisher ? 0.38 : 0.26, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.8));
      g.position.x = pos.x + Math.sin(rotY) * (ease * 1.8 * sc);
      g.position.z = pos.z + Math.cos(rotY) * (ease * 1.8 * sc);
      cMat.opacity = fade * 0.85;
      rings.forEach((rg, k) => {
        rg.scale.setScalar(0.5 + ease * (1.2 + k * 0.35));
        rMats[k].opacity = fade * (0.9 - k * 0.18);
      });
    }, [coneGeo, tGeo]);
  }

  spawnPoisonField3D(pos, opts = {}) {
    const r = opts.radius || 7.2;
    const dur = opts.duration || 3.4;
    const color = opts.color ?? 0x22c55e;
    const coreColor = opts.coreColor ?? 0xbef264;
    const darkColor = opts.darkColor ?? 0x052e16;
    const gy = this._groundY(pos.x, pos.z, pos.y);

    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.1, pos.z);

    const dMat = this._matAlpha(darkColor, 0.56);
    const baseDisc = new THREE.Mesh(this.discGeo, dMat);
    baseDisc.scale.setScalar(r);
    g.add(baseDisc);

    const rMat1 = this._matAdd(color, 0.82);
    const outerRing = new THREE.Mesh(this.ringGeo, rMat1);
    outerRing.scale.setScalar(r);
    outerRing.position.y = 0.04;
    g.add(outerRing);

    const rMat2 = this._matAdd(coreColor, 0.65);
    const innerRing = new THREE.Mesh(this.ringGeo, rMat2);
    innerRing.scale.setScalar(r * 0.72);
    innerRing.position.y = 0.06;
    g.add(innerRing);

    let emitAcc = 0;
    this._addEffect(g, dur, (p, dt) => {
      const fade = p > 0.78 ? 1 - (p - 0.78) / 0.22 : Math.min(1, p * 5);
      const pulse = 1 + Math.sin(p * dur * 6) * 0.03;
      baseDisc.scale.setScalar(r * pulse);
      outerRing.scale.setScalar(r * pulse);
      innerRing.rotation.y += dt * 1.8;
      dMat.opacity = fade * 0.56;
      rMat1.opacity = fade * 0.82;
      rMat2.opacity = fade * 0.65;

      emitAcc += dt * 14 * fade;
      while (emitAcc >= 1) {
        emitAcc -= 1;
        const a = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * r * 0.85;
        this._spawnParticles(
          new THREE.Vector3(pos.x + Math.cos(a) * rad, gy + 0.3, pos.z + Math.sin(a) * rad),
          1,
          { color: Math.random() > 0.35 ? color : coreColor, speedMin: 0.4, speedMax: 1.4, upMin: 1.8, upMax: 3.8, gravity: -0.8, lifeMin: 0.55, lifeMax: 0.95, scale: 1.6 }
        );
      }
    });
  }

  spawnPoisonBlast3D(pos, rotY, opts = {}) {
    const len = opts.range || 8.8;
    const color = opts.color ?? 0x4ade80;
    const coreColor = opts.coreColor ?? 0xd9f99d;
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.35, pos.z);
    g.rotation.y = rotY;

    const coneGeo = new THREE.ConeGeometry(2.6, len, 12, 1, true);
    coneGeo.rotateX(-Math.PI / 2);
    coneGeo.translate(0, 0, len * 0.5);
    const mat = this._matAdd(color, 0.52);
    g.add(new THREE.Mesh(coneGeo, mat));

    this._spawnParticles(new THREE.Vector3(pos.x + Math.sin(rotY) * 2.5, pos.y + 1.3, pos.z + Math.cos(rotY) * 2.5), 14, { color: coreColor, speedMin: 5, speedMax: 12, scale: 1.0 });

    this._addEffect(g, 0.45, (p) => {
      const ease = 1 - Math.pow(1 - Math.min(1, p * 1.8), 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.6));
      g.scale.set(0.5 + ease * 0.7, 0.5 + ease * 0.7, 0.25 + ease * 0.85);
      mat.opacity = fade * 0.52;
    }, [coneGeo]);
  }

  // === BOSS 03：血狼王（3D 四道血爪、血狼嚎波、上下顎巨牙撕咬、沖天血煞法相柱） ===
  spawnWolfClaw3D(pos, rotY, opts = {}) {
    const r = opts.radius || 5.4;
    const lines = opts.lines || 4;
    const color = opts.color ?? 0xf43f5e;
    const coreColor = opts.coreColor ?? 0xffe4e6;
    const dir = opts.clockwise ? 1 : -1;

    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.5, pos.z);
    g.rotation.y = rotY;

    const ownGeos = [];
    const mats = [];
    for (let i = 0; i < lines; i++) {
      const yOff = (i - (lines - 1) * 0.5) * 0.48;
      const rad = r * (1.0 - Math.abs(i - (lines - 1) * 0.5) * 0.08);
      const arcGeo = new THREE.TorusGeometry(rad, 0.14, 6, 22, Math.PI * 0.72);
      arcGeo.rotateX(Math.PI / 2);
      ownGeos.push(arcGeo);
      const m = this._matAdd(i % 2 === 0 ? color : coreColor, 0.92);
      mats.push(m);
      const mesh = new THREE.Mesh(arcGeo, m);
      mesh.position.y = yOff;
      mesh.rotation.z = 0.28 * dir;
      g.add(mesh);
    }

    this._spawnParticles(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), 14, { color, speedMin: 6, speedMax: 14, scale: 0.85 });

    this._addEffect(g, 0.3, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.7));
      g.rotation.y = rotY + (-0.85 + ease * 1.7) * dir;
      g.scale.setScalar(0.75 + ease * 0.38);
      for (const m of mats) m.opacity = fade * 0.92;
    }, ownGeos);
  }

  spawnWolfHowl3D(pos, opts = {}) {
    const maxR = opts.radius || 9.5;
    const color = opts.color ?? 0xe11d48;
    const coreColor = opts.coreColor ?? 0xfecdd3;

    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.6, pos.z);
    const rings = [];
    const rMats = [];
    for (let k = 0; k < 3; k++) {
      const m = this._matAdd(k === 0 ? coreColor : color, 0.9);
      const rg = new THREE.Mesh(this.ringGeo, m);
      rg.position.y = k * 0.35;
      g.add(rg);
      rings.push(rg);
      rMats.push(m);
    }

    this._addEffect(g, 0.72, (p) => {
      rings.forEach((rg, k) => {
        const rp = Math.max(0, Math.min(1, p * 1.35 - k * 0.18));
        const sc = 0.6 + (1 - Math.pow(1 - rp, 2.5)) * maxR;
        rg.scale.setScalar(sc);
        rMats[k].opacity = rp > 0 && rp < 1 ? (1 - rp) * 0.88 : 0;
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

    const upperJaw = new THREE.Group();
    const lowerJaw = new THREE.Group();
    const fangGeo = new THREE.ConeGeometry(0.24 * sc, 1.35 * sc, 6);
    const fMat = this._matAdd(color, 0.94);
    const cMat = this._matAdd(coreColor, 0.98);

    for (let f = -2; f <= 2; f++) {
      const fx = f * 0.56 * sc;
      const fz = (1 - Math.abs(f) * 0.22) * 0.65 * sc;
      const fh = 1.0 - Math.abs(f) * 0.14;
      const uf = new THREE.Mesh(fangGeo, f === 0 ? cMat : fMat);
      uf.position.set(fx, 0, fz);
      uf.rotation.x = Math.PI;
      uf.scale.setScalar(fh);
      upperJaw.add(uf);

      const lf = new THREE.Mesh(fangGeo, f === 0 ? cMat : fMat);
      lf.position.set(fx, 0, fz);
      lf.scale.setScalar(fh);
      lowerJaw.add(lf);
    }
    g.add(upperJaw, lowerJaw);

    this._spawnParticles(new THREE.Vector3(pos.x, pos.y + 1.45, pos.z), 16, { color, speedMin: 5, speedMax: 13, scale: 0.9 });

    this._addEffect(g, 0.36, (p) => {
      const clamp = Math.min(1, p * 3.6);
      const gap = (1 - Math.pow(clamp, 2.2)) * 2.1 * sc;
      const fade = Math.max(0, 1 - Math.pow(p, 1.85));
      upperJaw.position.y = gap;
      lowerJaw.position.y = -gap;
      fMat.opacity = fade * 0.94;
      cMat.opacity = fade;
    }, [fangGeo]);
  }

  spawnWolfAvatarSlam3D(pos, opts = {}) {
    const maxR = opts.radius || 10.5;
    const color = opts.color ?? 0xbe123c;
    const coreColor = opts.coreColor ?? 0xfecdd3;
    const gy = this._groundY(pos.x, pos.z, pos.y);
    this._spawnGroundCracks3D(pos, maxR, color, 1.65);

    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.12, pos.z);

    // 沖天血煞光柱（外柱＋內熱核）
    const pMatOuter = this._matAdd(color, 0.62);
    const pillarOuter = new THREE.Mesh(this.cylGeo, pMatOuter);
    pillarOuter.scale.set(2.4, 24, 2.4);
    pillarOuter.position.y = 12;
    g.add(pillarOuter);

    const pMatInner = this._matAdd(coreColor, 0.92);
    const pillarInner = new THREE.Mesh(this.cylGeo, pMatInner);
    pillarInner.scale.set(0.85, 24, 0.85);
    pillarInner.position.y = 12;
    g.add(pillarInner);

    // 三層貼地裂地衝擊環
    const rings = [];
    const rMats = [];
    for (let k = 0; k < 3; k++) {
      const rm = this._matAdd(k === 0 ? coreColor : color, 0.92);
      const rg = new THREE.Mesh(this.ringGeo, rm);
      rg.position.y = 0.06 + k * 0.06;
      g.add(rg);
      rings.push(rg);
      rMats.push(rm);
    }

    this._spawnParticles(new THREE.Vector3(pos.x, gy + 0.6, pos.z), 24, { color, speedMin: 6, speedMax: 16, upMin: 4, upMax: 12, gravity: 16, scale: 1.2, isBox: true });

    this._addEffect(g, 0.86, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.55));
      const pFade = p < 0.58 ? 1 - p / 0.58 : 0;
      pillarOuter.scale.set(2.4 * pFade + 0.1, 24, 2.4 * pFade + 0.1);
      pillarInner.scale.set(0.85 * pFade + 0.05, 24, 0.85 * pFade + 0.05);
      pMatOuter.opacity = pFade * 0.62;
      pMatInner.opacity = pFade * 0.92;
      rings.forEach((rg, k) => {
        rg.scale.setScalar((0.8 + ease * maxR) * (1 - k * 0.2));
        rMats[k].opacity = fade * (0.92 - k * 0.18);
      });
    });
  }

  // === BOSS 04：千面鬼（3D 悟空式橫向切層瞬移、四面具旋轉偽裝） ===
  spawnBlink3D(fromPos, toPos, opts = {}) {
    const color = opts.color ?? 0xa855f7;
    const coreColor = opts.coreColor ?? 0xf5d0fe;
    const g = new THREE.Group();
    const ownGeos = [];

    const makeSliceCluster = (centerPos) => {
      const cg = new THREE.Group();
      cg.position.set(centerPos.x, centerPos.y + 1.2, centerPos.z);
      const slices = [];
      const sliceGeo = new THREE.BoxGeometry(1.5, 0.09, 0.45);
      ownGeos.push(sliceGeo);
      for (let i = 0; i < 11; i++) {
        const frac = i / 10 - 0.5;
        const m = this._matAdd(i % 2 === 0 ? 0xffffff : color, 0.92);
        const s = new THREE.Mesh(sliceGeo, m);
        s.position.y = frac * 2.1;
        cg.add(s);
        slices.push({ mesh: s, mat: m, dir: i % 2 === 0 ? 1 : -1, spd: 0.75 + Math.random() * 0.6 });
      }
      const rMat = this._matAdd(0xffffff, 0.92);
      const ring = new THREE.Mesh(this.ringGeo, rMat);
      ring.position.y = -0.7;
      cg.add(ring);
      g.add(cg);
      return { cg, slices, ring, rMat };
    };

    const startC = makeSliceCluster(fromPos);
    const endC = makeSliceCluster(toPos);

    // 極細 3D 空間折躍光束線（起點直連終點）
    const dx = toPos.x - fromPos.x;
    const dy = (toPos.y + 1.2) - (fromPos.y + 1.2);
    const dz = toPos.z - fromPos.z;
    const dist = Math.max(0.2, Math.hypot(dx, dy, dz));
    const beamGeo = new THREE.CylinderGeometry(0.06, 0.06, dist, 6);
    beamGeo.rotateX(Math.PI / 2);
    ownGeos.push(beamGeo);
    const beamMat = this._matAdd(coreColor, 0.85);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set((fromPos.x + toPos.x) * 0.5, (fromPos.y + toPos.y) * 0.5 + 1.2, (fromPos.z + toPos.z) * 0.5);
    beam.lookAt(toPos.x, toPos.y + 1.2, toPos.z);
    g.add(beam);

    this._spawnParticles(new THREE.Vector3(toPos.x, toPos.y + 1.2, toPos.z), 12, { color: 0xffffff, speedMin: 5, speedMax: 12, scale: 0.65 });

    this._addEffect(g, 0.36, (p) => {
      // 起點橫向拉裂震散（前 55%）
      const dp = Math.min(1, p / 0.55);
      const dFade = p < 0.55 ? 1 - dp : 0;
      startC.slices.forEach((sl) => {
        sl.mesh.scale.x = 1 + dp * 3.8 * sl.spd;
        sl.mesh.position.x = sl.dir * dp * 2.2 * sl.spd;
        sl.mat.opacity = dFade * 0.9;
      });
      startC.ring.scale.setScalar(0.6 + dp * 3.8);
      startC.rMat.opacity = dFade * 0.85;

      // 空間折躍閃線（0.06 ~ 0.34）
      beamMat.opacity = p > 0.06 && p < 0.34 ? (1 - Math.abs((p - 0.2) / 0.14)) * 0.82 : 0;

      // 終點由寬至窄「啪！」地收束成形（0.18 ~ 1.0）
      const ap = Math.max(0, Math.min(1, (p - 0.18) / 0.82));
      const aFade = p > 0.18 ? 1 - Math.pow(ap, 1.5) : 0;
      const conv = Math.max(0, 1 - ap / 0.42);
      endC.slices.forEach((sl) => {
        sl.mesh.scale.x = 1 + conv * 3.6 * sl.spd;
        sl.mesh.position.x = -sl.dir * conv * 2.0 * sl.spd;
        sl.mat.opacity = p > 0.18 && ap < 0.45 ? (1 - ap / 0.45) * 0.95 : 0;
      });
      endC.ring.scale.setScalar(0.6 + (1 - Math.pow(1 - ap, 3)) * 4.8);
      endC.rMat.opacity = aFade * 0.92;
    }, ownGeos);
  }

  spawnDisguise3D(pos, opts = {}) {
    const color = opts.color ?? 0xa855f7;
    const coreColor = opts.coreColor ?? 0xfef08a;
    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 1.35, pos.z);

    const maskGeo = new THREE.BoxGeometry(0.42, 0.56, 0.12);
    const masks = [];
    const mMats = [];
    for (let i = 0; i < 4; i++) {
      const m = this._matAdd(i % 2 === 0 ? 0xf8fafc : coreColor, 0.92);
      const mesh = new THREE.Mesh(maskGeo, m);
      g.add(mesh);
      masks.push(mesh);
      mMats.push(m);
    }
    const rMat = this._matAdd(color, 0.85);
    const ring = new THREE.Mesh(this.ringGeo, rMat);
    ring.position.y = -1.1;
    g.add(ring);

    this._addEffect(g, 0.68, (p) => {
      const fade = Math.max(0, 1 - Math.pow(p, 1.65));
      const rad = 1.1 + Math.sin(p * Math.PI) * 2.8;
      masks.forEach((mesh, i) => {
        const a = p * Math.PI * 3.2 + (i * Math.PI * 0.5);
        mesh.position.set(Math.cos(a) * rad, Math.sin(p * Math.PI * 2 + i) * 0.35, Math.sin(a) * rad);
        mesh.rotation.y = -a + Math.PI / 2;
        mMats[i].opacity = fade * 0.92;
      });
      ring.scale.setScalar(0.8 + (1 - Math.pow(1 - p, 2.5)) * 4.6);
      rMat.opacity = fade * 0.85;
    }, [maskGeo]);
  }

  // === BOSS 05：毒寡婦（3D 貼地八股毒蛛網、扇形立體毒針、仙門靈石三層光柱引爆） ===
  spawnSpiderWeb3D(pos, opts = {}) {
    const maxR = opts.radius || 9.2;
    const color = opts.color ?? 0x9333ea;
    const coreColor = opts.coreColor ?? 0xe879f9;
    const gy = this._groundY(pos.x, pos.z, pos.y);

    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.14, pos.z);
    const ownGeos = [];
    const mats = [];

    // 八股放射狀毒蛛主絲
    const spokeGeo = new THREE.PlaneGeometry(0.16, maxR);
    spokeGeo.rotateX(-Math.PI / 2);
    spokeGeo.translate(0, 0, maxR * 0.5);
    ownGeos.push(spokeGeo);
    const sMat = this._matAdd(coreColor, 0.92);
    mats.push(sMat);
    for (let s = 0; s < 8; s++) {
      const sp = new THREE.Mesh(spokeGeo, sMat);
      sp.rotation.y = (Math.PI * 2 * s) / 8;
      g.add(sp);
    }

    // 四層同心收緊毒蛛網環
    for (let r = 1; r <= 4; r++) {
      const rr = (maxR * r) / 4;
      const rgGeo = new THREE.RingGeometry(rr - 0.12, rr + 0.12, 8);
      rgGeo.rotateX(-Math.PI / 2);
      ownGeos.push(rgGeo);
      const rm = this._matAdd(r % 2 === 0 ? color : coreColor, 0.85);
      mats.push(rm);
      const rmMesh = new THREE.Mesh(rgGeo, rm);
      rmMesh.position.y = 0.02;
      g.add(rmMesh);
    }

    this._spawnParticles(new THREE.Vector3(pos.x, gy + 0.5, pos.z), 16, { color: 0xa3e635, speedMin: 4, speedMax: 11, scale: 0.85 });

    this._addEffect(g, 1.05, (p) => {
      const snap = 1 - Math.pow(1 - Math.min(1, p * 4.0), 3);
      const fade = p < 0.6 ? 1 : Math.max(0, 1 - (p - 0.6) / 0.4);
      g.scale.setScalar(Math.max(0.05, snap));
      g.rotation.y = p * 0.28;
      for (const m of mats) m.opacity = fade * 0.9;
    }, ownGeos);
  }

  spawnVenomNeedles3D(pos, rotY, opts = {}) {
    const count = opts.count || 13;
    const color = opts.color ?? 0xa855f7;
    const coreColor = opts.coreColor ?? 0xecfccb;
    const g = new THREE.Group();
    const needleGeo = new THREE.ConeGeometry(0.11, 2.2, 5);
    needleGeo.rotateX(Math.PI / 2);

    const needles = [];
    const spread = 0.96;
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0 : (i / (count - 1) - 0.5);
      const ang = rotY + frac * spread;
      const mat = this._matAdd(i % 3 === 0 ? 0xa3e635 : (i % 2 === 0 ? color : coreColor), 0.95);
      const m = new THREE.Mesh(needleGeo, mat);
      m.position.set(pos.x + Math.sin(ang) * 1.0, pos.y + 1.45, pos.z + Math.cos(ang) * 1.0);
      m.rotation.y = ang;
      g.add(m);
      needles.push({ mesh: m, mat, vx: Math.sin(ang) * 28, vz: Math.cos(ang) * 28 });
    }

    this._addEffect(g, 0.46, (p, dt) => {
      const fade = Math.max(0, 1 - Math.pow(p, 2));
      for (const nd of needles) {
        nd.mesh.position.x += nd.vx * dt;
        nd.mesh.position.z += nd.vz * dt;
        nd.mat.opacity = fade * 0.95;
      }
    }, [needleGeo]);
  }

  spawnSpiritDetonation3D(pos, opts = {}) {
    const maxR = opts.radius || 11.5;
    const color = opts.color ?? 0xa855f7;
    const gy = this._groundY(pos.x, pos.z, pos.y);
    this._spawnGroundCracks3D(pos, maxR, 0x38bdf8, 1.75);

    const g = new THREE.Group();
    g.position.set(pos.x, gy + 0.14, pos.z);

    // 三層沖天仙門靈石光柱（外毒紫＋中仙青＋內金白）
    const pMat1 = this._matAdd(color, 0.55);
    const p1 = new THREE.Mesh(this.cylGeo, pMat1);
    p1.scale.set(2.8, 28, 2.8);
    p1.position.y = 14;
    g.add(p1);

    const pMat2 = this._matAdd(0x38bdf8, 0.78);
    const p2 = new THREE.Mesh(this.cylGeo, pMat2);
    p2.scale.set(1.55, 28, 1.55);
    p2.position.y = 14;
    g.add(p2);

    const pMat3 = this._matAdd(0xfef9c3, 0.96);
    const p3 = new THREE.Mesh(this.cylGeo, pMat3);
    p3.scale.set(0.68, 28, 0.68);
    p3.position.y = 14;
    g.add(p3);

    // 三層貼地能量擴散波
    const ringColors = [0xfef08a, 0x38bdf8, color];
    const rings = [];
    const rMats = [];
    for (let k = 0; k < 3; k++) {
      const rm = this._matAdd(ringColors[k], 0.92);
      const rg = new THREE.Mesh(this.ringGeo, rm);
      rg.position.y = 0.05 + k * 0.06;
      g.add(rg);
      rings.push(rg);
      rMats.push(rm);
    }

    this._spawnParticles(new THREE.Vector3(pos.x, gy + 0.8, pos.z), 26, { color: 0x38bdf8, speedMin: 6, speedMax: 16, upMin: 4, upMax: 13, gravity: 12, scale: 1.1 });

    this._addEffect(g, 0.96, (p) => {
      const ease = 1 - Math.pow(1 - p, 3);
      const fade = Math.max(0, 1 - Math.pow(p, 1.6));
      const cFade = p < 0.6 ? 1 - p / 0.6 : 0;
      p1.scale.set(2.8 * cFade + 0.1, 28, 2.8 * cFade + 0.1);
      p2.scale.set(1.55 * cFade + 0.08, 28, 1.55 * cFade + 0.08);
      p3.scale.set(0.68 * cFade + 0.04, 28, 0.68 * cFade + 0.04);
      pMat1.opacity = cFade * 0.55;
      pMat2.opacity = cFade * 0.78;
      pMat3.opacity = cFade * 0.96;
      rings.forEach((rg, k) => {
        rg.scale.setScalar((0.8 + ease * maxR) * (1 - k * 0.2));
        rMats[k].opacity = fade * (0.92 - k * 0.18);
      });
    });
  }

  update(dt) {
    if (!dt || dt <= 0) return;
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.age += dt;
      if (ef.age >= ef.duration) {
        this.scene.remove(ef.group);
        ef.group.traverse((obj) => {
          if (obj.material) obj.material.dispose();
        });
        for (const geo of ef.ownGeos) geo.dispose();
        this.effects.splice(i, 1);
      } else {
        ef.onUpdate(Math.min(1, ef.age / ef.duration), dt);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        this.scene.remove(pt.mesh);
        pt.mesh.material.dispose();
        this.particles.splice(i, 1);
      } else {
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.vy -= pt.gravity * dt;
        const p = pt.age / pt.life;
        pt.mesh.material.opacity = (1 - p) * 0.92;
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
