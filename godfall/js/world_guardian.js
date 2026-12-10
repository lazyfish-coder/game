// 終極區域 BOSS：世界守衛者（大自然精靈 2 倍巨型體型約 13 公尺高、四隻巨臂、長草泥岩神像＋毛霧＋巨型腳旁灰霧）
// HP: 7500｜攻擊: 100｜擊敗獲 200 EXP＋自然之神（小神）能力【吹風】｜重生時間: 2 分鐘 (120s)
// 進階技能：大跳(100)、三顆煙霧彈(0傷遮視野5秒)、四手連拳(50×4)＋衝刺(100)、一整圈 360° 尖刺地板(100)
(function (global) {
  class WorldGuardianBoss3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.world = world;
      this.name = '世界守衛者';
      this.tag = '高階 BOSS';
      this.spawnX = x;
      this.spawnZ = z;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;

      // 體型為大自然精靈的兩倍（半徑 ~4.9m，高 ~13m）
      this.radius = 4.9;
      this.maxHp = 7500;
      this.hp = 7500;
      this.baseDamage = 100;
      this.expReward = 200;
      this.dead = false;
      this.engaged = false;

      this.facingYaw = 0;
      this.walkCycle = 0;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;

      // 特性：每 10 秒有 5 秒開啟岩土硬化（玩家傷害減一半）
      this.armorCycleTimer = 0;
      this.isArmored = true;

      // 腳旁超大圈灰霧（玩家進入視野灰濛濛）
      this.footMistRadius = 18.5;

      // 攻擊狀態機
      this.state = 'idle';
      this.subState = '';
      this.stateTimer = 0;
      this.skillCooldown = 2.0;
      this.skillBag = [];
      this.castLabel = '';

      this.telegraphGroup = new THREE.Group();
      this.scene.add(this.telegraphGroup);
      this.smokeProjectiles = [];
      this.activeSpikes = [];

      this.leapTargetX = x;
      this.leapTargetZ = z;
      this.leapWarnOuter = null;
      this.leapWarnFill = null;

      this.punchHitFlags = { ul: false, ur: false, ll: false, lr: false, dash: false };
      this.dashDirX = 0;
      this.dashDirZ = 1;
      this.dashWarnMesh = null;

      this.spikeWarnRing = null;
      this.spikeHitPlayer = false;

      this.bodyMats = [];
      this.fuzzSprites = [];
      this.footMistSprites = [];

      this._buildTextures();
      this._buildMesh();
      this.mesh.position.set(this.x, this.y, this.z);
      scene.add(this.mesh);
    }

    _buildTextures() {
      const makeCloudTex = (inner, mid, outer) => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
        g.addColorStop(0, inner);
        g.addColorStop(0.5, mid);
        g.addColorStop(1, outer);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
      };
      this.fuzzTex = makeCloudTex('rgba(255,250,235,0.9)', 'rgba(240,234,216,0.52)', 'rgba(240,234,216,0)');
      this.greyMistTex = makeCloudTex('rgba(168,178,186,0.88)', 'rgba(146,156,165,0.48)', 'rgba(146,156,165,0)');
    }

    _buildMesh() {
      const root = new THREE.Group();
      this.mesh = root;

      // 內層巨人模型整體 2.0 倍體型放大（高約 13 公尺！）
      const scaleWrap = new THREE.Group();
      scaleWrap.scale.setScalar(2.0);
      this.scaleWrap = scaleWrap;
      root.add(scaleWrap);

      const body = new THREE.Group();
      this.body = body;
      scaleWrap.add(body);

      const mudMat = new THREE.MeshStandardMaterial({
        color: 0x6c462e,
        roughness: 0.92,
        metalness: 0.08,
        flatShading: true,
      });
      const darkMudMat = new THREE.MeshStandardMaterial({
        color: 0x472c1c,
        roughness: 0.95,
        flatShading: true,
      });
      const grassMat = new THREE.MeshStandardMaterial({ color: 0x3f8f34, roughness: 0.84 });
      const brightGrassMat = new THREE.MeshStandardMaterial({ color: 0x76d650, roughness: 0.78 });
      const vineMat = new THREE.MeshStandardMaterial({ color: 0x365e20, roughness: 0.88 });
      const goldRuneMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      this.bodyMats.push(mudMat, darkMudMat);

      // ===== 雙腿 =====
      this.leftLeg = new THREE.Group();
      this.leftLeg.position.set(-1.15, 1.85, 0);
      const legMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.92, 2.05, 8), darkMudMat);
      legMeshL.position.y = -0.82;
      legMeshL.castShadow = true;
      legMeshL.receiveShadow = true;
      this.leftLeg.add(legMeshL);
      body.add(this.leftLeg);

      this.rightLeg = new THREE.Group();
      this.rightLeg.position.set(1.15, 1.85, 0);
      this.rightLeg.add(legMeshL.clone());
      body.add(this.rightLeg);

      // ===== 巨型泥岩軀幹＋世界古神核心 =====
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(2.22, 1), mudMat);
      torso.scale.set(1.16, 1.28, 0.96);
      torso.position.y = 3.6;
      torso.castShadow = true;
      torso.receiveShadow = true;
      body.add(torso);

      // 胸口發光翡翠金核心＋符文光環
      const coreGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.66, 0), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
      coreGlow.position.set(0, 3.85, 1.85);
      this.coreGlow = coreGlow;
      const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 20), goldRuneMat);
      coreRing.position.set(0, 3.85, 1.75);
      body.add(coreGlow, coreRing);

      const vineBelt = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.18, 8, 20), vineMat);
      vineBelt.rotation.x = Math.PI / 2 + 0.18;
      vineBelt.position.y = 3.05;
      body.add(vineBelt);

      // ===== 巨肩長草與野花 =====
      [-1, 1].forEach((side) => {
        const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.22, 0), mudMat);
        sh.position.set(side * 2.35, 4.85, 0);
        sh.castShadow = true;
        body.add(sh);

        const turf = new THREE.Mesh(new THREE.SphereGeometry(1.14, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), grassMat);
        turf.position.set(side * 2.35, 5.28, 0);
        turf.scale.set(1.18, 0.65, 1.12);
        body.add(turf);

        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.85, 4), i % 2 === 0 ? brightGrassMat : grassMat);
          blade.position.set(side * 2.35 + Math.cos(a) * 0.5, 5.9, Math.sin(a) * 0.5);
          body.add(blade);
        }
      });

      const backTurf = new THREE.Mesh(new THREE.SphereGeometry(1.85, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), grassMat);
      backTurf.position.set(0, 5.05, -0.55);
      backTurf.scale.set(1.28, 0.58, 1.0);
      body.add(backTurf);

      // ===== 頭顱（長草古岩冠冕＋熾金巨眼） =====
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 5.8, 0.35);
      this.headGroup = headGroup;
      body.add(headGroup);

      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), mudMat);
      head.castShadow = true;
      headGroup.add(head);

      const headGrass = new THREE.Mesh(new THREE.SphereGeometry(1.12, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), grassMat);
      headGrass.position.y = 0.25;
      headGrass.scale.set(1.08, 0.72, 1.0);
      headGroup.add(headGrass);

      const crown = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.1, 6, 16), goldRuneMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 0.65;
      headGroup.add(crown);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      this.eyeMat = eyeMat;
      [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), eyeMat);
        eye.scale.set(1.3, 0.75, 0.6);
        eye.position.set(side * 0.44, 0.06, 0.94);
        headGroup.add(eye);
      });

      // ===== 四隻巨臂！（兩隻上臂＋兩隻下臂，三隻掌心掛載蓄力煙霧球） =====
      const buildArm = (side, yPos, zOff, armScale) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * (2.68 + (armScale < 1 ? -0.18 : 0)), yPos, zOff);

        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.52 * armScale, 0.6 * armScale, 1.85 * armScale, 8), mudMat);
        upper.position.y = -0.9 * armScale;
        upper.castShadow = true;
        pivot.add(upper);

        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.6 * armScale, 0.76 * armScale, 1.8 * armScale, 8), darkMudMat);
        forearm.position.set(0, -2.45 * armScale, 0.16);
        forearm.castShadow = true;
        pivot.add(forearm);

        const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92 * armScale, 0), darkMudMat);
        fist.position.set(0, -3.45 * armScale, 0.26);
        fist.castShadow = true;
        pivot.add(fist);

        const fistVine = new THREE.Mesh(new THREE.TorusGeometry(0.82 * armScale, 0.12, 6, 14), vineMat);
        fistVine.position.set(0, -3.35 * armScale, 0.26);
        fistVine.rotation.x = Math.PI / 2;
        pivot.add(fistVine);

        return pivot;
      };

      this.upperLeftArm = buildArm(-1, 4.75, 0.1, 1.0);
      this.upperRightArm = buildArm(1, 4.75, 0.1, 1.0);
      this.lowerLeftArm = buildArm(-1, 3.15, -0.35, 0.88);
      this.lowerRightArm = buildArm(1, 3.15, -0.35, 0.88);
      this.lowerLeftArm.rotation.z = -0.22;
      this.lowerRightArm.rotation.z = 0.22;
      body.add(this.upperLeftArm, this.upperRightArm, this.lowerLeftArm, this.lowerRightArm);

      // 三連煙霧彈蓄力預覽球（分佈於三隻手掌！）
      this.chargeSmokeOrbs = [this.upperLeftArm, this.upperRightArm, this.lowerRightArm].map((arm) => {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.82 })
        );
        orb.position.set(0, -3.5, 0.65);
        orb.visible = false;
        arm.add(orb);
        return orb;
      });

      // ===== 岩土硬化巨型金色護盾 =====
      this.armorShell = new THREE.Group();
      this.armorShell.position.y = 3.6;
      const shellFill = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3.85, 1),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.16, depthWrite: false })
      );
      const shellWire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3.92, 1),
        new THREE.MeshBasicMaterial({ color: 0xfde047, wireframe: true, transparent: true, opacity: 0.56 })
      );
      this.armorShell.add(shellFill, shellWire);
      body.add(this.armorShell);

      // ===== 身旁的毛霧（16 團大型蓬鬆毛霧） =====
      for (let i = 0; i < 16; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: this.fuzzTex, transparent: true, opacity: 0.62, depthWrite: false })
        );
        const sc = 4.2 + Math.random() * 2.4;
        sp.scale.set(sc, sc, 1);
        const angle = (i / 16) * Math.PI * 2;
        const dist = 5.8 + Math.random() * 2.8;
        const yOff = 4.8 + Math.random() * 6.5;
        sp.position.set(Math.cos(angle) * dist, yOff, Math.sin(angle) * dist);
        root.add(sp);
        this.fuzzSprites.push({ sp, angle, dist, yOff, speed: 0.38 + Math.random() * 0.4, phase: Math.random() * 6.28 });
      }

      // ===== 腳旁的巨大一圈灰霧（半徑 18.5m） =====
      this.footMistGroup = new THREE.Group();
      root.add(this.footMistGroup);

      const footRingDisc = new THREE.Mesh(
        new THREE.RingGeometry(4.2, this.footMistRadius - 1.5, 42),
        new THREE.MeshBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      footRingDisc.rotation.x = -Math.PI / 2;
      footRingDisc.position.y = 0.16;
      this.footMistGroup.add(footRingDisc);

      for (let i = 0; i < 24; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: this.greyMistTex, color: 0xb6c0c9, transparent: true, opacity: 0.56, depthWrite: false })
        );
        const sc = 7.2 + Math.random() * 3.4;
        sp.scale.set(sc * 1.25, sc * 0.8, 1);
        const angle = (i / 24) * Math.PI * 2;
        const dist = 8.5 + (i % 2) * 5.2;
        sp.position.set(Math.cos(angle) * dist, 2.0 + Math.random() * 1.2, Math.sin(angle) * dist);
        this.footMistGroup.add(sp);
        this.footMistSprites.push({ sp, angle, dist, yBase: sp.position.y, speed: (i % 2 === 0 ? 1 : -1) * 0.24, phase: Math.random() * 6.28 });
      }
    }

    _clearTelegraphs() {
      while (this.telegraphGroup.children.length > 0) {
        this.telegraphGroup.remove(this.telegraphGroup.children[0]);
      }
      this.leapWarnOuter = null;
      this.leapWarnFill = null;
      this.dashWarnMesh = null;
      this.spikeWarnRing = null;
      for (const orb of this.chargeSmokeOrbs) orb.visible = false;
    }

    getFootMistFactor(px, pz) {
      if (this.dead || this.jumpY > 12) return 0;
      const dist = Math.hypot(px - this.x, pz - this.z);
      if (dist >= this.footMistRadius) return 0;
      return Math.min(1, (this.footMistRadius - dist) / (this.footMistRadius * 0.65));
    }

    _pickNextSkill() {
      if (this.skillBag.length === 0) {
        this.skillBag = ['leap', 'smoke', 'punch', 'spikes'];
        for (let i = this.skillBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.skillBag[i], this.skillBag[j]] = [this.skillBag[j], this.skillBag[i]];
        }
      }
      return this.skillBag.pop();
    }

    _lerpAngle(a, b, t) {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    }

    _resetLimbs(dt) {
      const k = Math.min(1, dt * 8);
      this.leftLeg.rotation.x *= 1 - k;
      this.rightLeg.rotation.x *= 1 - k;
      [this.upperLeftArm, this.upperRightArm, this.lowerLeftArm, this.lowerRightArm].forEach((a) => {
        a.rotation.x *= 1 - k;
      });
      this.upperLeftArm.rotation.z *= 1 - k;
      this.upperRightArm.rotation.z *= 1 - k;
      this.lowerLeftArm.rotation.z += (-0.22 - this.lowerLeftArm.rotation.z) * k;
      this.lowerRightArm.rotation.z += (0.22 - this.lowerRightArm.rotation.z) * k;
      this.body.scale.set(1, 1, 1);
      this.body.rotation.x *= 1 - k;
    }

    update(dt, time, player, game) {
      if (this.dead) {
        this._updateProjectilesAndSpikes(dt, player, game);
        return;
      }

      if (this.hurtFlash > 0) this.hurtFlash -= dt;

      // 外力（如自然之神【吹風】擊退）
      this.x += this.knockVx * dt;
      this.z += this.knockVz * dt;
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      // 特性：每 10 秒有 5 秒開著硬化（傷害減一半）
      this.armorCycleTimer = (this.armorCycleTimer + dt) % 10.0;
      const wasArmored = this.isArmored;
      this.isArmored = this.armorCycleTimer < 5.0;
      if (this.engaged && this.isArmored !== wasArmored) {
        game.addFloatingText(
          this.x, this.y + 13.4, this.z,
          this.isArmored ? '世界岩土硬化! (減傷50%)' : '硬化解除!',
          this.isArmored ? '#fde047' : '#a7f3d0',
          18
        );
      }

      this.armorShell.visible = this.isArmored;
      if (this.isArmored) {
        this.armorShell.rotation.y = time * 0.65;
        this.armorShell.rotation.x = Math.sin(time * 0.7) * 0.14;
      }

      for (const f of this.fuzzSprites) {
        const a = f.angle + time * f.speed;
        f.sp.position.set(Math.cos(a) * f.dist, f.yOff + Math.sin(time * 1.6 + f.phase) * 0.6, Math.sin(a) * f.dist);
      }
      this.footMistGroup.visible = this.jumpY < 10;
      for (const m of this.footMistSprites) {
        const a = m.angle + time * m.speed;
        m.sp.position.set(Math.cos(a) * m.dist, m.yBase + Math.sin(time * 1.3 + m.phase) * 0.45, Math.sin(a) * m.dist);
      }

      for (const mat of this.bodyMats) {
        mat.emissive.setHex(this.hurtFlash > 0 ? 0x993322 : 0x000000);
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      if (!this.engaged && dist < 34) {
        this.engaged = true;
        this.state = 'chase';
        game.showToast('高階領主【世界守衛者】甦醒了！巨型四臂泰坦降下威壓！');
        global.Sound.playBossCharge();
      } else if (this.engaged && this.state === 'chase' && dist > 68) {
        this.engaged = false;
        this.state = 'idle';
        this.castLabel = '';
        this._clearTelegraphs();
      }

      if (!this.engaged) {
        this.castLabel = '';
        this.body.position.y = Math.sin(time * 1.5) * 0.1;
        this._resetLimbs(dt);
      } else if (this.state === 'chase') {
        this.castLabel = '';
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 3.8));
        this.skillCooldown -= dt;

        if (dist > 8.5) {
          const spd = 4.2;
          this.x += (dx / dist) * spd * dt;
          this.z += (dz / dist) * spd * dt;
          this.walkCycle += dt * 3.4;
          this.leftLeg.rotation.x = Math.sin(this.walkCycle) * 0.38;
          this.rightLeg.rotation.x = -Math.sin(this.walkCycle) * 0.38;
          this.upperLeftArm.rotation.x = -Math.sin(this.walkCycle) * 0.28;
          this.upperRightArm.rotation.x = Math.sin(this.walkCycle) * 0.28;
          this.lowerLeftArm.rotation.x = Math.sin(this.walkCycle) * 0.22;
          this.lowerRightArm.rotation.x = -Math.sin(this.walkCycle) * 0.22;
          this.body.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.2;
        } else {
          this._resetLimbs(dt);
        }

        if (this.skillCooldown <= 0) {
          this._startSkill(this._pickNextSkill(), player, game);
        }
      } else if (this.state === 'leap') {
        this._updateLeapSkill(dt, time, player, game);
      } else if (this.state === 'smoke') {
        this._updateSmokeSkill(dt, time, player, game);
      } else if (this.state === 'punch') {
        this._updatePunchSkill(dt, time, player, game);
      } else if (this.state === 'spikes') {
        this._updateSpikesSkill(dt, time, player, game);
      }

      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.mesh.position.set(this.x, this.y + this.jumpY, this.z);
      this.mesh.rotation.y = this.facingYaw;

      if (this.jumpY < 5 && dist < this.radius + player.radius) {
        const overlap = this.radius + player.radius - dist;
        player.x += (dx / dist) * overlap;
        player.z += (dz / dist) * overlap;
      }

      this._updateProjectilesAndSpikes(dt, player, game);
    }

    _startSkill(skill, player, game) {
      this._clearTelegraphs();
      this.state = skill;
      global.Sound.playBossCharge();

      if (skill === 'leap') {
        this.subState = 'charge';
        this.stateTimer = 2.0;
        this.castLabel = '蓄力：巨神大跳 (2s)';
        game.addFloatingText(this.x, this.y + 13.2, this.z, '【蓄力：巨神大跳】', '#fda4af', 20);
      } else if (skill === 'smoke') {
        this.subState = 'charge';
        this.stateTimer = 2.0;
        this.castLabel = '蓄力：三連煙霧彈 (2s)';
        for (const orb of this.chargeSmokeOrbs) {
          orb.visible = true;
          orb.scale.setScalar(0.2);
        }
        game.addFloatingText(this.x, this.y + 13.2, this.z, '【蓄力：三連煙霧彈】', '#cbd5e1', 20);
      } else if (skill === 'punch') {
        this.subState = 'charge';
        this.stateTimer = 1.0;
        this.castLabel = '蓄力：四手連拳衝刺 (1s)';
        this.punchHitFlags = { ul: false, ur: false, ll: false, lr: false, dash: false };
        game.addFloatingText(this.x, this.y + 13.2, this.z, '【蓄力：四手連拳衝刺】', '#fca5a5', 20);
      } else if (skill === 'spikes') {
        this.subState = 'charge';
        this.stateTimer = 3.0;
        this.castLabel = '蓄力：整圈尖刺地板 (3s)';
        this.spikeHitPlayer = false;
        this._createCircleSpikeWarning();
        game.addFloatingText(this.x, this.y + 13.2, this.z, '【蓄力：360° 尖刺環】', '#fb923c', 20);
      }
    }

    // ==================== 技能 1：巨神大跳（傷 100） ====================
    _createLeapWarning() {
      const r = 8.6;
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.5, r, 48),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.94, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(r, 48),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
      );
      fill.rotation.x = -Math.PI / 2;
      const group = new THREE.Group();
      group.add(outer, fill);
      this.telegraphGroup.add(group);
      this.leapWarnOuter = group;
      this.leapWarnFill = fill;
    }

    _updateLeapSkill(dt, time, player, game) {
      this.stateTimer -= dt;

      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 2.0);
        this.castLabel = `蓄力：巨神大跳 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        this.body.scale.set(1 + p * 0.14, 1 - p * 0.22, 1 + p * 0.14);
        if (this.stateTimer <= 0) {
          this.subState = 'air_track';
          this.stateTimer = 1.6;
          this.body.scale.set(1, 1, 1);
          this.leapTargetX = player.x;
          this.leapTargetZ = player.z;
          this._createLeapWarning();
          global.Sound.playBossSlam();
        }
      } else if (this.subState === 'air_track') {
        this.castLabel = '巨神滯空：追蹤落點!';
        this.jumpY = Math.min(62, this.jumpY + 110 * dt);
        this.leapTargetX = player.x;
        this.leapTargetZ = player.z;
        const gy = this.world.getHeight(this.leapTargetX, this.leapTargetZ);
        if (this.leapWarnOuter) {
          this.leapWarnOuter.position.set(this.leapTargetX, gy + 0.16, this.leapTargetZ);
          this.leapWarnFill.scale.setScalar(0.55 + 0.1 * Math.sin(time * 12));
        }
        if (this.stateTimer <= 0) {
          this.subState = 'air_lock';
          this.stateTimer = 1.0;
          this.castLabel = '巨神墜落：鎖定 (1.0s)';
          this.x = this.leapTargetX;
          this.z = this.leapTargetZ;
        }
      } else if (this.subState === 'air_lock') {
        const p = 1 - Math.max(0, this.stateTimer / 1.0);
        this.castLabel = `巨神墜落 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        if (this.leapWarnFill) {
          this.leapWarnFill.scale.setScalar(0.35 + p * 0.65);
          this.leapWarnFill.material.opacity = 0.32 + p * 0.44;
        }
        if (this.stateTimer < 0.24) {
          this.jumpY = Math.max(0, (this.stateTimer / 0.24) * 58);
        }
        if (this.stateTimer <= 0) {
          this.jumpY = 0;
          this._clearTelegraphs();
          global.Sound.playBossSlam();
          game.shakeTime = 0.55;
          game.shakePower = 1.1;

          for (let i = 0; i < 56; i++) {
            const col = i % 3 === 0 ? 0x65a30d : i % 2 === 0 ? 0x6c462e : 0x472c1c;
            game.spawnParticle(
              this.x + (Math.random() - 0.5) * 11,
              this.y + 0.6 + Math.random() * 2.2,
              this.z + (Math.random() - 0.5) * 11,
              col, 0.42 + Math.random() * 0.3, 1.0
            );
          }
          game.spawnHazard('tremor', this.x, this.z, 12.0, 0.6);

          const d = Math.hypot(player.x - this.x, player.z - this.z);
          if (d <= 8.6 + player.radius * 0.5) {
            const nx = (player.x - this.x) / (d || 1);
            const nz = (player.z - this.z) / (d || 1);
            if (game.damagePlayer(100, nx * 24, nz * 24)) {
              game.addFloatingText(player.x, player.y + 2.8, player.z, '-100 (巨神大跳!)', '#ef4444', 24);
            }
          }
          this.subState = 'recover';
          this.stateTimer = 0.9;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 2.0;
        }
      }
    }

    // ==================== 技能 2：三連煙霧彈（原本 1 顆變 3 顆，0 傷遮視野 5 秒） ====================
    _updateSmokeSkill(dt, time, player, game) {
      this.stateTimer -= dt;
      const targetYaw = Math.atan2(player.x - this.x, player.z - this.z);
      this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 5.5));

      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 2.0);
        this.castLabel = `蓄力：三連煙霧彈 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        this.upperLeftArm.rotation.x = -1.55 * p;
        this.upperRightArm.rotation.x = -1.55 * p;
        this.lowerRightArm.rotation.x = -1.4 * p;
        for (const orb of this.chargeSmokeOrbs) {
          orb.visible = true;
          orb.scale.setScalar(0.35 + p * 1.15);
          orb.rotation.y = time * 4;
        }

        if (this.stateTimer <= 0) {
          for (const orb of this.chargeSmokeOrbs) orb.visible = false;
          global.Sound.playSmokePop();

          // 一次朝玩家發射三顆大型煙霧彈（扇形 -18° / 0° / +18°）
          const baseYaw = Math.atan2(player.x - this.x, player.z - this.z);
          const spreads = [-0.32, 0, 0.32];
          for (const off of spreads) {
            const yaw = baseYaw + off;
            const orbGroup = new THREE.Group();
            const core = new THREE.Mesh(
              new THREE.SphereGeometry(1.35, 14, 12),
              new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.88 })
            );
            const puff = new THREE.Sprite(
              new THREE.SpriteMaterial({ map: this.greyMistTex, color: 0xe2e8f0, transparent: true, opacity: 0.92, depthWrite: false })
            );
            puff.scale.set(5.2, 5.2, 1);
            orbGroup.add(core, puff);

            const sx = this.x + Math.sin(yaw) * 5.2;
            const sy = this.y + 5.8;
            const sz = this.z + Math.cos(yaw) * 5.2;
            orbGroup.position.set(sx, sy, sz);
            this.scene.add(orbGroup);

            const targetDist = Math.max(10, Math.hypot(player.x - this.x, player.z - this.z));
            const tx = this.x + Math.sin(yaw) * targetDist;
            const tz = this.z + Math.cos(yaw) * targetDist;
            const dx = tx - sx;
            const dy = (player.y + 1.1) - sy;
            const dz = tz - sz;
            const len = Math.hypot(dx, dy, dz) || 1;
            const spd = 23;

            this.smokeProjectiles.push({
              mesh: orbGroup,
              x: sx, y: sy, z: sz,
              vx: (dx / len) * spd,
              vy: (dy / len) * spd,
              vz: (dz / len) * spd,
              life: 3.0,
            });
          }

          this.subState = 'recover';
          this.stateTimer = 0.7;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.9;
        }
      }
    }

    // ==================== 技能 3：四手連拳（每拳 50 傷）＋終結衝刺（100 傷） ====================
    _createDashWarning(yaw) {
      const length = 26;
      const width = 9.2;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, length),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, 0.18, length / 2);

      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, length)),
        new THREE.LineBasicMaterial({ color: 0xfca5a5 })
      );
      border.rotation.x = -Math.PI / 2;
      border.position.set(0, 0.2, length / 2);

      const group = new THREE.Group();
      group.add(mesh, border);
      group.position.set(this.x, this.y, this.z);
      group.rotation.y = yaw;
      this.telegraphGroup.add(group);
      this.dashWarnMesh = group;
    }

    _updatePunchSkill(dt, time, player, game) {
      this.stateTimer -= dt;
      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      const swingArm = (arm, flagKey, label, sideSign, nextState) => {
        const p = 1 - Math.max(0, this.stateTimer / 0.36);
        arm.rotation.x = -1.6 + Math.sin(p * Math.PI) * 0.4;
        arm.rotation.z = sideSign * (-0.9 + p * 1.9);
        this.x += Math.sin(this.facingYaw) * 7.5 * dt;
        this.z += Math.cos(this.facingYaw) * 7.5 * dt;

        if (!this.punchHitFlags[flagKey] && p > 0.25 && p < 0.8 && dist <= 10.2) {
          this.punchHitFlags[flagKey] = true;
          const nx = dx / dist, nz = dz / dist;
          if (game.damagePlayer(50, nx * 14, nz * 14)) {
            game.addFloatingText(player.x, player.y + 2.6, player.z, `-50 (${label})`, '#fca5a5', 21);
            global.Sound.playHit(true, false);
          }
        }
        if (this.stateTimer <= 0) {
          this.subState = nextState;
          this.stateTimer = nextState === 'dash_prep' ? 0.5 : 0.36;
          this.facingYaw = targetYaw;
          if (nextState === 'dash_prep') {
            this.castLabel = '四手連招：終結衝刺 (100)!';
            this.dashDirX = Math.sin(this.facingYaw);
            this.dashDirZ = Math.cos(this.facingYaw);
            this._createDashWarning(this.facingYaw);
          } else {
            global.Sound.playSlash(2);
          }
        }
      };

      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 1.0);
        this.castLabel = `蓄力：四手連拳衝刺 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 6));
        [this.upperLeftArm, this.upperRightArm, this.lowerLeftArm, this.lowerRightArm].forEach((a) => {
          a.rotation.x = -0.8 * p;
        });
        if (this.stateTimer <= 0) {
          this.subState = 'ul';
          this.stateTimer = 0.36;
          this.castLabel = '四手連拳：1/4 左上巨拳 (50)';
          global.Sound.playSlash(2);
        }
      } else if (this.subState === 'ul') {
        swingArm(this.upperLeftArm, 'ul', '左上巨拳', 1, 'ur');
      } else if (this.subState === 'ur') {
        this.castLabel = '四手連拳：2/4 右上巨拳 (50)';
        swingArm(this.upperRightArm, 'ur', '右上巨拳', -1, 'll');
      } else if (this.subState === 'll') {
        this.castLabel = '四手連拳：3/4 左下巨拳 (50)';
        swingArm(this.lowerLeftArm, 'll', '左下巨拳', 1, 'lr');
      } else if (this.subState === 'lr') {
        this.castLabel = '四手連拳：4/4 右下巨拳 (50)';
        swingArm(this.lowerRightArm, 'lr', '右下巨拳', -1, 'dash_prep');
      } else if (this.subState === 'dash_prep') {
        this.body.rotation.x = 0.32;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.subState = 'dash';
          this.stateTimer = 0.62;
          global.Sound.playBossSlam();
        }
      } else if (this.subState === 'dash') {
        this.body.rotation.x = 0.4;
        this.x += this.dashDirX * 36 * dt;
        this.z += this.dashDirZ * 36 * dt;
        if (Math.random() < 0.75) {
          game.spawnParticle(this.x + (Math.random() - 0.5) * 6, this.y + 0.6, this.z + (Math.random() - 0.5) * 6, 0x6c462e, 0.42, 0.55);
        }
        if (!this.punchHitFlags.dash && dist <= this.radius + player.radius + 2.2) {
          this.punchHitFlags.dash = true;
          if (game.damagePlayer(100, this.dashDirX * 28, this.dashDirZ * 28)) {
            game.addFloatingText(player.x, player.y + 2.9, player.z, '-100 (世界衝刺!)', '#ef4444', 24);
            game.shakeTime = 0.4;
            game.shakePower = 0.9;
          }
        }
        if (this.stateTimer <= 0) {
          this.subState = 'recover';
          this.stateTimer = 0.85;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 2.0;
        }
      }
    }

    // ==================== 技能 4：整圈 360° 尖刺地板（原本一整排變一整圈，傷 100） ====================
    _createCircleSpikeWarning() {
      const innerR = 4.6;
      const outerR = 19.2;
      const group = new THREE.Group();

      const ringFloor = new THREE.Mesh(
        new THREE.RingGeometry(innerR, outerR, 56),
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ringFloor.rotation.x = -Math.PI / 2;
      ringFloor.position.y = 0.18;

      const outerEdge = new THREE.Mesh(
        new THREE.RingGeometry(outerR - 0.35, outerR, 56),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      outerEdge.rotation.x = -Math.PI / 2;
      outerEdge.position.y = 0.21;

      group.add(ringFloor, outerEdge);
      group.position.set(this.x, this.y, this.z);
      this.telegraphGroup.add(group);
      this.spikeWarnRing = group;
      this.spikeWarnFloor = ringFloor;
    }

    _updateSpikesSkill(dt, time, player, game) {
      this.stateTimer -= dt;

      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 3.0);
        this.castLabel = `蓄力：整圈尖刺地板 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;

        // 四隻巨拳同時高舉過頭！
        const lift = -2.65 * Math.min(1, p * 1.35);
        this.upperLeftArm.rotation.x = lift;
        this.upperRightArm.rotation.x = lift;
        this.lowerLeftArm.rotation.x = lift * 0.85;
        this.lowerRightArm.rotation.x = lift * 0.85;

        if (this.spikeWarnRing) {
          this.spikeWarnRing.position.set(this.x, this.y, this.z);
          this.spikeWarnFloor.material.opacity = 0.24 + p * 0.44 + (this.stateTimer <= 1.0 ? Math.sin(time * 24) * 0.14 : 0);
        }

        if (this.stateTimer <= 0) {
          // 四拳轟砸大地！環繞 360° 召喚雙環共 32 組巨型 3D 泥岩尖刺！
          this._clearTelegraphs();
          this.upperLeftArm.rotation.x = 0.35;
          this.upperRightArm.rotation.x = 0.35;
          this.lowerLeftArm.rotation.x = 0.35;
          this.lowerRightArm.rotation.x = 0.35;
          global.Sound.playBossSlam();
          game.shakeTime = 0.55;
          game.shakePower = 1.0;

          const spikeMat = new THREE.MeshStandardMaterial({ color: 0x5c3620, roughness: 0.88, flatShading: true });
          const tipMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.75 });

          // 內環（12 組，半徑 8.5m）＋ 外環（20 組，半徑 15.2m）構成完整一整圈 360° 致命尖刺陣！
          const rings = [
            { count: 12, radius: 8.6, delayBase: 0.0 },
            { count: 20, radius: 15.2, delayBase: 0.14 },
          ];
          for (const rSpec of rings) {
            for (let i = 0; i < rSpec.count; i++) {
              const a = (i / rSpec.count) * Math.PI * 2;
              const sx = this.x + Math.cos(a) * rSpec.radius;
              const sz = this.z + Math.sin(a) * rSpec.radius;
              const gy = this.world.getHeight(sx, sz);

              const cluster = new THREE.Group();
              const mainSpike = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.6, 6), spikeMat);
              mainSpike.position.y = 2.7;
              mainSpike.castShadow = true;
              const subSpike = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.6, 5), tipMat);
              subSpike.position.set(Math.cos(a + 0.4) * 1.1, 1.6, Math.sin(a + 0.4) * 1.1);
              cluster.add(mainSpike, subSpike);
              cluster.position.set(sx, gy - 5.6, sz);
              this.scene.add(cluster);

              this.activeSpikes.push({
                mesh: cluster,
                x: sx, z: sz, gy,
                delay: rSpec.delayBase + (i % 4) * 0.02,
                erupted: false,
                life: 2.0 + rSpec.delayBase,
              });
            }
          }

          // 整圈範圍判定（4.6m ~ 19.2m 環內造成 100 傷！）
          const d = Math.hypot(player.x - this.x, player.z - this.z);
          if (d >= 4.4 && d <= 19.4) {
            const nx = (player.x - this.x) / (d || 1);
            const nz = (player.z - this.z) / (d || 1);
            if (game.damagePlayer(100, nx * 20, nz * 20)) {
              game.addFloatingText(player.x, player.y + 2.9, player.z, '-100 (整圈尖刺!)', '#ef4444', 24);
            }
          }

          this.subState = 'recover';
          this.stateTimer = 1.1;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 2.2;
        }
      }
    }

    _updateProjectilesAndSpikes(dt, player, game) {
      // 三連煙霧彈飛行與命中（0 傷但遮視野 5 秒）
      for (let i = this.smokeProjectiles.length - 1; i >= 0; i--) {
        const s = this.smokeProjectiles[i];
        s.life -= dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.mesh.position.set(s.x, s.y, s.z);
        s.mesh.rotation.y += dt * 5;
        if (Math.random() < 0.7) game.spawnParticle(s.x, s.y, s.z, 0xcbd5e1, 0.38, 0.45);

        const hitDist = Math.hypot(player.x - s.x, player.z - s.z);
        const groundY = this.world.getHeight(s.x, s.z);
        const hitPlayer = hitDist < 2.2 && Math.abs(s.y - (player.y + 1.1)) < 2.4 && player.dashTimer <= 0;

        if (hitPlayer || s.y <= groundY + 0.3 || s.life <= 0) {
          this.scene.remove(s.mesh);
          this.smokeProjectiles.splice(i, 1);
          global.Sound.playSmokePop();
          for (let k = 0; k < 20; k++) {
            game.spawnParticle(s.x, Math.max(groundY + 0.6, s.y), s.z, 0xdbe4ec, 0.5, 0.75);
          }
          if (hitPlayer) {
            player.debuffs.smokeBlind = 5.0;
            game.addFloatingText(player.x, player.y + 2.6, player.z, '煙霧彈命中! 視野遮蔽 5 秒', '#e2e8f0', 18);
          }
        }
      }

      // 整圈尖刺破土動畫
      for (let i = this.activeSpikes.length - 1; i >= 0; i--) {
        const sp = this.activeSpikes[i];
        sp.life -= dt;
        if (sp.delay > 0) {
          sp.delay -= dt;
          continue;
        }
        if (!sp.erupted) {
          sp.erupted = true;
          for (let k = 0; k < 5; k++) {
            game.spawnParticle(sp.x + (Math.random() - 0.5) * 2.2, sp.gy + 0.5, sp.z + (Math.random() - 0.5) * 2.2, 0x6c462e, 0.32, 0.55);
          }
        }
        if (sp.life > 0.4) {
          sp.mesh.position.y += (sp.gy - sp.mesh.position.y) * Math.min(1, dt * 22);
        } else {
          sp.mesh.position.y -= 16 * dt;
        }
        if (sp.life <= 0) {
          this.scene.remove(sp.mesh);
          this.activeSpikes.splice(i, 1);
        }
      }
    }

    // 過場專用：單膝下跪低首祈求姿態（p: 0=站立 → 1=完全單膝跪地，headBow: 額外低頭仰視微調）
    setKneelPose(p, headBow) {
      const k = Math.max(0, Math.min(1, p));
      const ease = 1 - Math.pow(1 - k, 3);
      this.armorShell.visible = false;
      this.footMistGroup.visible = false;
      this.body.scale.set(1, 1, 1);

      // 巨軀沉降單膝跪下、上半身恭敬前傾
      this.body.position.y = -1.65 * ease;
      this.body.rotation.x = 0.24 * ease;

      // 左腿前屈支撐、右腿向後跪地
      this.leftLeg.rotation.x = -1.15 * ease;
      this.rightLeg.rotation.x = 1.25 * ease;

      // 四隻巨臂收斂垂地／伏胸行禮
      this.upperLeftArm.rotation.set(-0.62 * ease, 0, 0.28 * ease);
      this.upperRightArm.rotation.set(-0.62 * ease, 0, -0.28 * ease);
      this.lowerLeftArm.rotation.set(-0.42 * ease, 0, -0.22 - 0.18 * ease);
      this.lowerRightArm.rotation.set(-0.42 * ease, 0, 0.22 + 0.18 * ease);

      if (this.headGroup) {
        this.headGroup.rotation.x = 0.34 * ease + (headBow || 0);
      }
      if (this.eyeMat && this.eyeMat.color) {
        // 雙瞳自狂暴金黃逐漸清明為溫潤翡翠光
        this.eyeMat.color.setHex(k > 0.65 ? 0x6ee7b7 : 0xfef08a);
      }
      for (const mat of this.bodyMats) {
        mat.emissive.setHex(0x000000);
      }
    }

    takeDamage(rawDamage, keepMeshForCutscene) {
      if (this.dead || this.jumpY > 12) return null;
      if (!this.engaged) {
        this.engaged = true;
        this.state = 'chase';
      }
      const dmg = this.isArmored ? Math.max(1, Math.round(rawDamage * 0.5)) : rawDamage;
      this.hp = Math.max(0, this.hp - dmg);
      this.hurtFlash = 0.14;
      if (this.hp <= 0) {
        this.dead = true;
        this._clearTelegraphs();
        if (!keepMeshForCutscene) {
          this.scene.remove(this.mesh);
        }
      }
      return { dmg, isArmored: this.isArmored };
    }

    resetForRematch() {
      this._clearTelegraphs();
      for (const s of this.smokeProjectiles) this.scene.remove(s.mesh);
      for (const sp of this.activeSpikes) this.scene.remove(sp.mesh);
      this.smokeProjectiles = [];
      this.activeSpikes = [];

      this.x = this.spawnX;
      this.z = this.spawnZ;
      this.y = this.world.getHeight(this.x, this.z);
      this.jumpY = 0;
      this.knockVx = 0;
      this.knockVz = 0;
      this.hp = this.maxHp;
      this.dead = false;
      this.engaged = false;
      this.state = 'idle';
      this.castLabel = '';
      this.skillCooldown = 1.8;
      this.armorCycleTimer = 0;
      this.isArmored = true;

      // 還原下跪過場後的骨架與外觀
      this.body.position.set(0, 0, 0);
      this.body.rotation.set(0, 0, 0);
      this.body.scale.set(1, 1, 1);
      this.leftLeg.rotation.set(0, 0, 0);
      this.rightLeg.rotation.set(0, 0, 0);
      this.upperLeftArm.rotation.set(0, 0, 0);
      this.upperRightArm.rotation.set(0, 0, 0);
      this.lowerLeftArm.rotation.set(0, 0, -0.22);
      this.lowerRightArm.rotation.set(0, 0, 0.22);
      if (this.headGroup) this.headGroup.rotation.set(0, 0, 0);
      if (this.eyeMat && this.eyeMat.color) this.eyeMat.color.setHex(0xfef08a);
      this.footMistGroup.visible = true;
      this.scaleWrap.visible = true;

      this.mesh.position.set(this.x, this.y, this.z);
      if (!this.mesh.parent) this.scene.add(this.mesh);
    }
  }

  // ==================== 初次擊敗世界守衛者：3D 實機運鏡下跪祈求過場動畫 ====================
  class GuardianDefeatCutscene {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.flags = {};
      this.windOrb = null;
      this.onComplete = null;
      this.gx = 0;
      this.gy = 0;
      this.gz = -645;
      this.px = 0;
      this.py = 0;
      this.pz = -627;
    }

    isPlaying() {
      return this.active;
    }

    start(guardian, onComplete) {
      if (!guardian) {
        if (onComplete) onComplete();
        return;
      }
      const g = this.game;
      const p = g.player;
      this.guardian = guardian;
      this.onComplete = onComplete;
      this.active = true;
      this.timer = 0;
      this.flags = {};

      // 清理場上干擾與彈窗，確保 3D 運鏡純淨莊嚴
      g.closeModal();
      guardian._clearTelegraphs();
      for (const s of guardian.smokeProjectiles) this.scene.remove(s.mesh);
      for (const sp of guardian.activeSpikes) this.scene.remove(sp.mesh);
      guardian.smokeProjectiles = [];
      guardian.activeSpikes = [];

      p.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0 };
      p.knockVx = 0;
      p.knockVz = 0;
      p.dashTimer = 0;

      // 確保世界守衛者與玩家正面相對、距離 18 公尺
      this.gx = guardian.spawnX;
      this.gz = guardian.spawnZ;
      this.gy = this.world.getHeight(this.gx, this.gz);
      guardian.x = this.gx;
      guardian.z = this.gz;
      guardian.y = this.gy;
      guardian.jumpY = 0;
      guardian.facingYaw = 0; // 面朝南方（玩家方向）
      guardian.scaleWrap.visible = true;
      guardian.mesh.position.set(this.gx, this.gy, this.gz);
      guardian.mesh.rotation.y = 0;
      guardian.setKneelPose(0, 0);
      if (!guardian.mesh.parent) this.scene.add(guardian.mesh);

      this.px = this.gx;
      this.pz = this.gz + 18;
      this.py = this.world.getHeight(this.px, this.pz);
      p.x = this.px;
      p.z = this.pz;
      p.y = this.py;
      p.facingYaw = Math.PI; // 面朝北方仰望世界守衛者
      p.mesh.position.set(this.px, this.py, this.pz);
      p.mesh.rotation.y = Math.PI;

      // 開啟電影上下黑邊與字幕
      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      g.el.cinemaSceneBadge.textContent = '✦ 古神遺境 · 世界守衛者的最後理智 ✦';
      g.el.cinemaSubtitle.textContent = '巨型四臂泰坦身軀劇震，狂暴迷霧散盡……龐大的身軀朝你緩緩單膝跪下。';
      global.Sound.playBossCharge();
    }

    skip() {
      if (!this.active) return;
      this._finish();
    }

    update(dt, time) {
      if (!this.active) return;
      this.timer += dt;
      const t = this.timer;
      const g = this.game;
      const p = g.player;
      const cam = g.camera;
      const boss = this.guardian;

      // 保持玩家微光神環緩緩旋轉
      if (p.haloGroup) p.haloGroup.rotation.z = time * 1.1;

      if (t < 3.4) {
        // 鏡頭 1（0~3.4s）：巨神劇震、重重單膝跪地！
        const k = Math.min(1, t / 2.4);
        const tremble = t < 2.2 ? Math.sin(t * 26) * 0.16 * (1 - k) : 0;
        boss.setKneelPose(k, 0);
        boss.mesh.position.set(this.gx + tremble, this.gy, this.gz);

        if (t >= 2.25 && !this.flags.kneelThud) {
          this.flags.kneelThud = true;
          global.Sound.playBossSlam();
          for (let i = 0; i < 36; i++) {
            g.spawnParticle(
              this.gx + (Math.random() - 0.5) * 9,
              this.gy + 0.5 + Math.random() * 1.6,
              this.gz + (Math.random() - 0.5) * 9,
              i % 2 === 0 ? 0x8b6244 : 0x6ee7b7,
              0.38, 0.9
            );
          }
        }

        const shake = t >= 2.25 && t < 2.75 ? (Math.random() - 0.5) * 0.55 : 0;
        const pCam = t / 3.4;
        cam.position.set(
          this.px + 6.5 - pCam * 2.5 + shake,
          this.py + 3.2 + pCam * 1.8 + shake,
          this.pz + 5.5 - pCam * 3.0
        );
        cam.lookAt(this.gx, this.gy + 6.8 - k * 2.2, this.gz);
      } else if (t < 7.6) {
        // 鏡頭 2（3.4~7.6s）：特寫下跪的巨神微微抬首，雙瞳恢復清明，顫聲詢問
        const sub = (t - 3.4) / 4.2;
        boss.setKneelPose(1, -0.18 * Math.sin(Math.min(1, sub * 1.4) * Math.PI * 0.5));
        boss.mesh.position.set(this.gx, this.gy, this.gz);

        if (!this.flags.line1) {
          this.flags.line1 = true;
          g.el.cinemaSubtitle.textContent = '世界守衛者：「您……是……創世者嗎……」';
          if (global.Sound.playStoryPage) global.Sound.playStoryPage(0);
        }

        // 鏡頭緩慢推近世界守衛者低首祈望的面容
        cam.position.set(
          this.gx + 5.2 - sub * 1.4,
          this.gy + 5.6 + sub * 0.8,
          this.gz + 11.5 - sub * 1.8
        );
        cam.lookAt(this.gx, this.gy + 7.2, this.gz + 0.8);
      } else if (t < 13.4) {
        // 鏡頭 3（7.6~13.4s）：雙人全景環繞——巨神以最後一絲理智沉痛祈求打敗陰魂鬼族族長！
        const sub = (t - 7.6) / 5.8;
        const nod = Math.sin(sub * Math.PI) * 0.14;
        boss.setKneelPose(1, nod);
        boss.mesh.position.set(this.gx, this.gy, this.gz);

        if (!this.flags.line2) {
          this.flags.line2 = true;
          g.el.cinemaSubtitle.textContent = '世界守衛者：「若您真是，我會以我這最後一絲理智祈求您——打敗陰魂鬼族的族長……他……快把世界毀滅了！」';
          if (global.Sound.playStoryPage) global.Sound.playStoryPage(1);
        }

        // 偶爾飄散出不安的紫黑不祥氣息象徵鬼族族長的威脅
        if (Math.random() < 0.25) {
          g.spawnParticle(
            this.gx + (Math.random() - 0.5) * 18,
            this.gy + 5 + Math.random() * 8,
            this.gz - 10 + (Math.random() - 0.5) * 8,
            0x9333ea, 0.35, 1.0
          );
        }

        const angle = -0.55 + sub * 1.1;
        const midZ = (this.gz + this.pz) * 0.5;
        cam.position.set(
          this.gx + Math.sin(angle) * 20,
          this.gy + 6.4 + Math.sin(sub * Math.PI) * 1.4,
          midZ + Math.cos(angle) * 18
        );
        cam.lookAt(this.gx, this.gy + 4.4, midZ - 2.0);
      } else if (t < 17.8) {
        // 鏡頭 4（13.4~17.8s）：最後一絲理智消失前，遞出《鬼族情報》與自然之神（小神）遺風【吹風】飛向玩家，巨神化光消散
        const sub = (t - 13.4) / 4.4;
        boss.setKneelPose(1, 0.28 * Math.min(1, sub * 1.6));

        if (!this.flags.giftWind) {
          this.flags.giftWind = true;
          g.el.cinemaSubtitle.textContent = '理智徹底消散前，世界守衛者將一本【鬼族情報】與自然之神遺風【吹風】託付於你：「鬼門守門人是鬼族泰坦……這傢伙弱的要命……」';
          global.Sound.playGaleGust();
          this._spawnWindGiftOrb();
        }

        if (this.windOrb) {
          const fly = Math.min(1, sub / 0.56);
          const ease = 1 - Math.pow(1 - fly, 2);
          const ox = this.gx;
          const oy = this.gy + 5.2 + Math.sin(fly * Math.PI) * 4.0 + (this.py + 1.4 - (this.gy + 5.2)) * ease;
          const oz = this.gz + 3.0 + (this.pz - (this.gz + 3.0)) * ease;
          this.windOrb.position.set(ox, oy, oz);
          this.windOrb.rotation.y += dt * 6;
          this.windOrb.rotation.x += dt * 3;
          if (Math.random() < 0.85) g.spawnParticle(ox, oy, oz, Math.random() < 0.45 ? 0xc084fc : 0x6ee7b7, 0.28, 0.55);

          if (fly >= 1 && !this.flags.orbArrived) {
            this.flags.orbArrived = true;
            this.scene.remove(this.windOrb);
            this.windOrb = null;
            global.Sound.playLevelUp();
            g.vfxEffects.push(new global.GameEntities3D.WindGust3D(this.scene, this.px, this.py, this.pz, Math.PI));
            boss.scaleWrap.visible = false;
            for (let i = 0; i < 60; i++) {
              g.spawnParticle(
                this.gx + (Math.random() - 0.5) * 9,
                this.gy + 1.0 + Math.random() * 8,
                this.gz + (Math.random() - 0.5) * 9,
                i % 3 === 0 ? 0xfde047 : i % 2 === 0 ? 0x6ee7b7 : 0xc084fc,
                0.42, 1.3
              );
            }
          }
        }

        cam.position.set(
          this.px - 6.8 + sub * 2.5,
          this.py + 3.6 + sub * 1.2,
          this.pz + 8.0 - sub * 1.2
        );
        cam.lookAt(this.px, this.py + 1.8, (this.pz + this.gz) * 0.5 + 4);
      } else {
        this._finish();
      }
    }

    _spawnWindGiftOrb() {
      const grp = new THREE.Group();
      // 浮動的《鬼族情報》暗紫金書卷＋自然之神翠綠風核
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.26, 1.45),
        new THREE.MeshStandardMaterial({ color: 0x4c1d95, emissive: 0x7e22ce, emissiveIntensity: 0.7, roughness: 0.4 })
      );
      const clasp = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.32, 0.38),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      clasp.position.x = 0.52;
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 1),
        new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })
      );
      core.position.y = 0.75;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.35, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88 })
      );
      grp.add(book, clasp, core, ring);
      grp.position.set(this.gx, this.gy + 5.2, this.gz + 3.0);
      this.windOrb = grp;
      this.scene.add(grp);
    }

    _finish() {
      this.active = false;
      if (this.windOrb) {
        this.scene.remove(this.windOrb);
        this.windOrb = null;
      }
      if (this.guardian && this.guardian.mesh.parent) {
        this.scene.remove(this.guardian.mesh);
      }
      const g = this.game;
      g.el.cinemaBars.classList.add('hidden');
      g.el.hud.classList.remove('hidden');
      g.camYaw = 0;
      g.camLookTarget.set(g.player.x, g.player.y + 1.5, g.player.z);

      const cb = this.onComplete;
      this.onComplete = null;
      if (cb) cb();
    }
  }

  global.WorldGuardianBoss3D = WorldGuardianBoss3D;
  global.GuardianDefeatCutscene = GuardianDefeatCutscene;
})(window);
