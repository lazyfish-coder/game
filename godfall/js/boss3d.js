// 區域 Boss：大自然精靈（泥土巨人＋全身青草野花＋身旁毛霧＋腳旁灰霧，體型約玩家 3.5 倍）
// 血量 2500｜傷害 50｜技能：大跳(50)、煙霧彈(0傷遮視野5秒)、揮拳連招(25+25+衝刺50)、尖刺地板(50)
// 特性：每 10 秒有 5 秒開硬化(減傷50%)｜腳旁灰霧讓靠近的玩家視野灰濛濛
(function (global) {
  class NatureSpiritBoss3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.world = world;
      this.name = '大自然精靈';
      this.spawnX = x;
      this.spawnZ = z;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;

      this.radius = 2.55;
      this.maxHp = 2500;
      this.hp = 2500;
      this.baseDamage = 50;
      this.dead = false;
      this.engaged = false;

      this.facingYaw = 0;
      this.walkCycle = 0;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;

      // 特性 1：每 10 秒有 5 秒開著硬化（玩家傷害減半）
      this.armorCycleTimer = 0;
      this.isArmored = true;

      // 特性 2：腳旁灰霧半徑（玩家靠近視野灰濛濛）
      this.footMistRadius = 11.2;

      // 攻擊 AI 狀態機
      this.state = 'idle'; // 'idle' | 'chase' | 'leap' | 'smoke' | 'punch' | 'spikes'
      this.subState = '';
      this.stateTimer = 0;
      this.skillCooldown = 1.8;
      this.skillBag = [];
      this.castLabel = '';

      // 動態攻擊物件
      this.telegraphGroup = new THREE.Group();
      this.scene.add(this.telegraphGroup);
      this.smokeProjectiles = [];
      this.activeSpikes = [];

      // 技能暫存參數
      this.leapTargetX = x;
      this.leapTargetZ = z;
      this.leapWarnOuter = null;
      this.leapWarnFill = null;

      this.punchHitFlags = { left: false, right: false, dash: false };
      this.dashDirX = 0;
      this.dashDirZ = 1;
      this.dashWarnMesh = null;

      this.spikeYaw = 0;
      this.spikeWarnMesh = null;
      this.spikeHitPlayer = false;
      this.spikeEruptProgress = 0;

      this.bodyMats = [];
      this.fuzzSprites = [];
      this.footMistSprites = [];

      this._buildTextures();
      this._buildMesh();
      this.mesh.position.set(this.x, this.y, this.z);
      scene.add(this.mesh);
    }

    _buildTextures() {
      // 柔和毛霧貼圖（米白蓬鬆質感）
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

      const body = new THREE.Group();
      this.body = body;
      root.add(body);

      const mudMat = new THREE.MeshStandardMaterial({
        color: 0x7a4e32,
        roughness: 0.94,
        metalness: 0.04,
        flatShading: true,
      });
      const darkMudMat = new THREE.MeshStandardMaterial({
        color: 0x563520,
        roughness: 0.96,
        flatShading: true,
      });
      const grassMat = new THREE.MeshStandardMaterial({
        color: 0x4d9938,
        roughness: 0.85,
      });
      const brightGrassMat = new THREE.MeshStandardMaterial({
        color: 0x76c947,
        roughness: 0.8,
      });
      const vineMat = new THREE.MeshStandardMaterial({
        color: 0x3f6e26,
        roughness: 0.88,
      });
      this.bodyMats.push(mudMat, darkMudMat);

      // ===== 雙腿（粗壯泥岩巨柱） =====
      this.leftLeg = new THREE.Group();
      this.leftLeg.position.set(-1.1, 1.8, 0);
      const legMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 2.0, 8), darkMudMat);
      legMeshL.position.y = -0.8;
      legMeshL.castShadow = true;
      legMeshL.receiveShadow = true;
      this.leftLeg.add(legMeshL);
      body.add(this.leftLeg);

      this.rightLeg = new THREE.Group();
      this.rightLeg.position.set(1.1, 1.8, 0);
      const legMeshR = legMeshL.clone();
      this.rightLeg.add(legMeshR);
      body.add(this.rightLeg);

      // ===== 巨型泥土軀幹（高約 6.4 公尺，為玩家 3.5 倍） =====
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(2.15, 1), mudMat);
      torso.scale.set(1.12, 1.24, 0.92);
      torso.position.y = 3.55;
      torso.castShadow = true;
      torso.receiveShadow = true;
      body.add(torso);

      // 胸口發光翡翠自然核心
      const coreGlow = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshBasicMaterial({ color: 0xa3e635 })
      );
      coreGlow.position.set(0, 3.8, 1.72);
      this.coreMesh = coreGlow;
      body.add(coreGlow);

      // 纏繞軀幹的粗藤蔓帶
      const vineBelt = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.16, 8, 20), vineMat);
      vineBelt.rotation.x = Math.PI / 2 + 0.2;
      vineBelt.position.y = 3.1;
      body.add(vineBelt);

      // ===== 寬闊巨肩與草皮覆蓋 =====
      [-1, 1].forEach((side) => {
        const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), mudMat);
        sh.position.set(side * 2.25, 4.75, 0);
        sh.castShadow = true;
        body.add(sh);

        // 肩頭茂密草皮層
        const turf = new THREE.Mesh(new THREE.SphereGeometry(1.08, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), grassMat);
        turf.position.set(side * 2.25, 5.15, 0);
        turf.scale.set(1.15, 0.65, 1.1);
        body.add(turf);

        // 肩上長滿立體草葉叢與野花
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          const r = 0.25 + (i % 3) * 0.28;
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72 + (i % 2) * 0.28, 4), i % 2 === 0 ? brightGrassMat : grassMat);
          blade.position.set(side * 2.25 + Math.cos(a) * r, 5.75, Math.sin(a) * r);
          blade.rotation.z = (Math.random() - 0.5) * 0.35;
          blade.rotation.x = (Math.random() - 0.5) * 0.35;
          body.add(blade);
        }
        const flower = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.24, 0),
          new THREE.MeshBasicMaterial({ color: side === -1 ? 0xfde047 : 0xf9a8d4 })
        );
        flower.position.set(side * 2.45, 5.95, 0.25);
        body.add(flower);
      });

      // 背部草毯與草葉
      const backTurf = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), grassMat);
      backTurf.position.set(0, 4.95, -0.55);
      backTurf.scale.set(1.25, 0.55, 1.0);
      body.add(backTurf);

      for (let i = 0; i < 14; i++) {
        const bx = (Math.random() - 0.5) * 2.8;
        const bz = -0.2 - Math.random() * 1.4;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 4), i % 2 === 0 ? brightGrassMat : grassMat);
        blade.position.set(bx, 5.55, bz);
        blade.rotation.x = -0.35;
        body.add(blade);
      }

      // ===== 巨人頭部（泥岩頭顱＋頭頂長草小樹芽＋發光巨眼） =====
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 5.65, 0.35);
      body.add(headGroup);

      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), mudMat);
      head.scale.set(1.05, 0.95, 0.95);
      head.castShadow = true;
      headGroup.add(head);

      // 頭頂草帽草皮
      const headGrass = new THREE.Mesh(new THREE.SphereGeometry(1.08, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), grassMat);
      headGrass.position.y = 0.22;
      headGrass.scale.set(1.06, 0.72, 1.0);
      headGroup.add(headGrass);

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.75, 4), brightGrassMat);
        blade.position.set(Math.cos(a) * 0.52, 0.98, Math.sin(a) * 0.52);
        blade.rotation.z = -Math.cos(a) * 0.3;
        blade.rotation.x = Math.sin(a) * 0.3;
        headGroup.add(blade);
      }

      // 雙眼（發光翡翠琥珀瞳）
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), eyeMat);
        eye.scale.set(1.25, 0.75, 0.6);
        eye.position.set(side * 0.42, 0.05, 0.9);
        headGroup.add(eye);
      });

      // ===== 雙巨臂（左拳、右拳連招與敲地板動畫用） =====
      const buildArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 2.65, 4.55, 0);

        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.9, 8), mudMat);
        upper.position.y = -0.95;
        upper.castShadow = true;
        pivot.add(upper);

        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 1.85, 8), darkMudMat);
        forearm.position.set(0, -2.55, 0.15);
        forearm.castShadow = true;
        pivot.add(forearm);

        // 巨大泥石拳頭 + 纏繞藤蔓
        const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), darkMudMat);
        fist.position.set(0, -3.55, 0.25);
        fist.castShadow = true;
        pivot.add(fist);

        const fistVine = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.12, 6, 14), vineMat);
        fistVine.position.set(0, -3.45, 0.25);
        fistVine.rotation.x = Math.PI / 2;
        pivot.add(fistVine);

        return pivot;
      };

      this.leftArm = buildArm(-1);
      this.rightArm = buildArm(1);
      body.add(this.leftArm, this.rightArm);

      // 蓄力煙霧彈手掌預覽球
      this.chargeSmokeOrb = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.78 })
      );
      this.chargeSmokeOrb.position.set(0, -3.7, 0.7);
      this.chargeSmokeOrb.visible = false;
      this.rightArm.add(this.chargeSmokeOrb);

      // ===== 岩土硬化護盾（每 10 秒開 5 秒，減傷 50%） =====
      this.armorShell = new THREE.Group();
      this.armorShell.position.y = 3.5;
      const shellFill = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3.45, 1),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        })
      );
      const shellWire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3.52, 1),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          wireframe: true,
          transparent: true,
          opacity: 0.58,
        })
      );
      this.armorShell.add(shellFill, shellWire);
      body.add(this.armorShell);

      // ===== 身旁的毛霧（14 團蓬鬆米白毛霧飄繞身側） =====
      for (let i = 0; i < 14; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.fuzzTex,
            transparent: true,
            opacity: 0.64,
            depthWrite: false,
          })
        );
        const sc = 2.0 + Math.random() * 1.4;
        sp.scale.set(sc, sc, 1);
        const angle = (i / 14) * Math.PI * 2;
        const dist = 2.8 + Math.random() * 1.6;
        const yOff = 2.4 + Math.random() * 3.4;
        sp.position.set(Math.cos(angle) * dist, yOff, Math.sin(angle) * dist);
        body.add(sp);
        this.fuzzSprites.push({ sp, angle, dist, yOff, speed: 0.45 + Math.random() * 0.45, phase: Math.random() * 6.28 });
      }

      // ===== 腳旁的一圈灰霧（20 團翻湧灰霧環繞腳邊，令玩家視野灰濛濛） =====
      this.footMistGroup = new THREE.Group();
      root.add(this.footMistGroup);

      const footRingDisc = new THREE.Mesh(
        new THREE.RingGeometry(2.2, this.footMistRadius - 1.2, 36),
        new THREE.MeshBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      footRingDisc.rotation.x = -Math.PI / 2;
      footRingDisc.position.y = 0.14;
      this.footMistGroup.add(footRingDisc);

      for (let i = 0; i < 20; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.greyMistTex,
            color: 0xb6c0c9,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          })
        );
        const sc = 4.2 + Math.random() * 2.2;
        sp.scale.set(sc * 1.25, sc * 0.8, 1);
        const angle = (i / 20) * Math.PI * 2;
        const dist = 4.4 + (i % 2) * 2.8;
        sp.position.set(Math.cos(angle) * dist, 1.15 + Math.random() * 0.8, Math.sin(angle) * dist);
        this.footMistGroup.add(sp);
        this.footMistSprites.push({ sp, angle, dist, yBase: sp.position.y, speed: (i % 2 === 0 ? 1 : -1) * 0.28, phase: Math.random() * 6.28 });
      }
    }

    // 清除目前的地面預警幾何體
    _clearTelegraphs() {
      while (this.telegraphGroup.children.length > 0) {
        this.telegraphGroup.remove(this.telegraphGroup.children[0]);
      }
      this.leapWarnOuter = null;
      this.leapWarnFill = null;
      this.dashWarnMesh = null;
      this.spikeWarnMesh = null;
      this.chargeSmokeOrb.visible = false;
    }

    // 供玩家距離判斷：是否在腳旁灰霧範圍內
    getFootMistFactor(px, pz) {
      if (this.dead || this.jumpY > 8) return 0;
      const dist = Math.hypot(px - this.x, pz - this.z);
      if (dist >= this.footMistRadius) return 0;
      return Math.min(1, (this.footMistRadius - dist) / (this.footMistRadius * 0.65));
    }

    _pickNextSkill() {
      if (this.skillBag.length === 0) {
        // 洗牌確保 4 種技能都會輪流施放，玩家很快就能體驗全部招式！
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

      // ===== 特性 1：每 10 秒有 5 秒開硬化（傷害減一半） =====
      this.armorCycleTimer = (this.armorCycleTimer + dt) % 10.0;
      const wasArmored = this.isArmored;
      this.isArmored = this.armorCycleTimer < 5.0;
      if (this.engaged && this.isArmored !== wasArmored) {
        game.addFloatingText(
          this.x, this.y + 6.8, this.z,
          this.isArmored ? '岩土硬化開啟! (減傷50%)' : '硬化解除!',
          this.isArmored ? '#fde047' : '#a7f3d0',
          16
        );
      }

      // 更新硬化視覺
      this.armorShell.visible = this.isArmored;
      if (this.isArmored) {
        this.armorShell.rotation.y = time * 0.7;
        this.armorShell.rotation.x = Math.sin(time * 0.8) * 0.15;
      }

      // 更新身旁毛霧與腳旁灰霧旋轉
      for (const f of this.fuzzSprites) {
        const a = f.angle + time * f.speed;
        f.sp.position.set(
          Math.cos(a) * f.dist,
          f.yOff + Math.sin(time * 1.8 + f.phase) * 0.35,
          Math.sin(a) * f.dist
        );
      }
      this.footMistGroup.visible = this.jumpY < 6;
      for (const m of this.footMistSprites) {
        const a = m.angle + time * m.speed;
        m.sp.position.set(
          Math.cos(a) * m.dist,
          m.yBase + Math.sin(time * 1.4 + m.phase) * 0.3,
          Math.sin(a) * m.dist
        );
      }

      // 受擊閃光
      for (const mat of this.bodyMats) {
        mat.emissive.setHex(this.hurtFlash > 0 ? 0x993322 : 0x000000);
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      // 進入仇恨距離（22m 內才開戰，避免干擾玩家在草原其他地方刷怪）
      if (!this.engaged && dist < 22) {
        this.engaged = true;
        this.state = 'chase';
        game.showToast('區域 BOSS【大自然精靈】甦醒了！小心它的蓄力重擊與腳邊灰霧！');
        global.Sound.playBossCharge();
      } else if (this.engaged && this.state === 'chase' && dist > 46) {
        // 玩家拉遠脫戰時自動返回北方領地
        this.engaged = false;
        this.state = 'idle';
        this.castLabel = '';
        this._clearTelegraphs();
      }

      // ===== 狀態機更新 =====
      if (!this.engaged) {
        this.castLabel = '';
        this.body.position.y = Math.sin(time * 1.8) * 0.12;
        this._resetLimbs(dt);
      } else if (this.state === 'chase') {
        this.castLabel = '';
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 4.5));
        this.skillCooldown -= dt;

        // 緩慢邁步逼近玩家
        if (dist > 5.2) {
          const spd = 3.5;
          this.x += (dx / dist) * spd * dt;
          this.z += (dz / dist) * spd * dt;
          this.walkCycle += dt * 4.2;
          this.leftLeg.rotation.x = Math.sin(this.walkCycle) * 0.42;
          this.rightLeg.rotation.x = -Math.sin(this.walkCycle) * 0.42;
          this.leftArm.rotation.x = -Math.sin(this.walkCycle) * 0.3;
          this.rightArm.rotation.x = Math.sin(this.walkCycle) * 0.3;
          this.body.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.25;
        } else {
          this._resetLimbs(dt);
        }

        if (this.skillCooldown <= 0) {
          const next = this._pickNextSkill();
          this._startSkill(next, player, game);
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

      // 防止與玩家完全重疊（大跳滯空時除外）
      if (this.jumpY < 3 && dist < this.radius + player.radius) {
        const overlap = this.radius + player.radius - dist;
        player.x += (dx / dist) * overlap;
        player.z += (dz / dist) * overlap;
      }

      // 更新煙霧彈飛行物與尖刺地板實體
      this._updateProjectilesAndSpikes(dt, player, game);
    }

    _resetLimbs(dt) {
      const k = Math.min(1, dt * 8);
      this.leftLeg.rotation.x *= 1 - k;
      this.rightLeg.rotation.x *= 1 - k;
      this.leftArm.rotation.x *= 1 - k;
      this.leftArm.rotation.z *= 1 - k;
      this.rightArm.rotation.x *= 1 - k;
      this.rightArm.rotation.z *= 1 - k;
      this.body.scale.set(1, 1, 1);
      this.body.rotation.x *= 1 - k;
    }

    _startSkill(skill, player, game) {
      this._clearTelegraphs();
      this.state = skill;
      global.Sound.playBossCharge();

      if (skill === 'leap') {
        // 技能 1：大跳（蓄力 2 秒 → 跳出畫面追蹤紅圈 → 最後 1 秒停下 → 砸落泥土飛揚，傷 50）
        this.subState = 'charge';
        this.stateTimer = 2.0;
        this.castLabel = '蓄力：大跳 (2s)';
        game.addFloatingText(this.x, this.y + 6.9, this.z, '【蓄力：大跳】', '#fda4af', 18);
      } else if (skill === 'smoke') {
        // 技能 2：煙霧彈（蓄力 2 秒 → 射出煙霧彈，0 傷害但遮蔽視野 5 秒）
        this.subState = 'charge';
        this.stateTimer = 2.0;
        this.castLabel = '蓄力：煙霧彈 (2s)';
        this.chargeSmokeOrb.visible = true;
        this.chargeSmokeOrb.scale.setScalar(0.2);
        game.addFloatingText(this.x, this.y + 6.9, this.z, '【蓄力：煙霧彈】', '#cbd5e1', 18);
      } else if (skill === 'punch') {
        // 技能 3：揮拳連招（蓄力 1 秒 → 左拳 25 → 右拳 25 → 衝刺 50）
        this.subState = 'charge';
        this.stateTimer = 1.0;
        this.castLabel = '蓄力：連拳衝刺 (1s)';
        this.punchHitFlags = { left: false, right: false, dash: false };
        game.addFloatingText(this.x, this.y + 6.9, this.z, '【蓄力：連拳衝刺】', '#fca5a5', 18);
      } else if (skill === 'spikes') {
        // 技能 4：尖刺地板（蓄力 3 秒預警地板 → 敲地板召喚一整排尖刺，傷 50）
        this.subState = 'charge';
        this.stateTimer = 3.0;
        this.castLabel = '蓄力：尖刺地板 (3s)';
        this.spikeHitPlayer = false;
        this.spikeYaw = Math.atan2(player.x - this.x, player.z - this.z);
        this._createSpikeWarning();
        game.addFloatingText(this.x, this.y + 6.9, this.z, '【蓄力：尖刺地板】', '#fb923c', 18);
      }
    }

    // ==================== 技能 1：大跳 ====================
    _createLeapWarning() {
      const r = 5.4;
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.35, r, 40),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;

      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(r, 40),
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
        // 蓄力 2 秒深蹲壓縮
        const p = 1 - Math.max(0, this.stateTimer / 2.0);
        this.castLabel = `蓄力：大跳 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        this.body.scale.set(1 + p * 0.14, 1 - p * 0.24, 1 + p * 0.14);
        this.leftArm.rotation.x = 0.65 * p;
        this.rightArm.rotation.x = 0.65 * p;
        if (Math.random() < 0.45) game.spawnParticle(this.x + (Math.random() - 0.5) * 4, this.y + 0.3, this.z + (Math.random() - 0.5) * 4, 0x9a5b37, 0.26, 0.45);

        if (this.stateTimer <= 0) {
          this.subState = 'air_track';
          this.stateTimer = 1.6; // 跳出畫面並持續追蹤玩家
          this.body.scale.set(1, 1, 1);
          this.leapTargetX = player.x;
          this.leapTargetZ = player.z;
          this._createLeapWarning();
          global.Sound.playBossSlam();
          for (let i = 0; i < 20; i++) game.spawnParticle(this.x, this.y + 0.5, this.z, 0x7a4e32, 0.34, 0.6);
        }
      } else if (this.subState === 'air_track') {
        // 一躍跳出畫面，紅色預警圈緊跟玩家
        this.castLabel = '大跳滯空：追蹤中!';
        this.jumpY = Math.min(42, this.jumpY + 75 * dt);
        this.leapTargetX = player.x;
        this.leapTargetZ = player.z;
        const gy = this.world.getHeight(this.leapTargetX, this.leapTargetZ);
        if (this.leapWarnOuter) {
          this.leapWarnOuter.position.set(this.leapTargetX, gy + 0.14, this.leapTargetZ);
          this.leapWarnFill.scale.setScalar(0.55 + 0.1 * Math.sin(time * 12));
        }

        if (this.stateTimer <= 0) {
          // 掉落前最後 1 秒：紅圈停下鎖定！
          this.subState = 'air_lock';
          this.stateTimer = 1.0;
          this.castLabel = '大跳墜落：鎖定落點 (1.0s)';
          this.x = this.leapTargetX;
          this.z = this.leapTargetZ;
        }
      } else if (this.subState === 'air_lock') {
        // 最後 1 秒紅圈停止追蹤並閃爍充能，最後 0.22 秒極速墜落砸地
        const p = 1 - Math.max(0, this.stateTimer / 1.0);
        this.castLabel = `大跳墜落 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        if (this.leapWarnFill) {
          this.leapWarnFill.scale.setScalar(0.35 + p * 0.65);
          this.leapWarnFill.material.opacity = 0.32 + p * 0.42;
        }
        if (this.stateTimer < 0.24) {
          this.jumpY = Math.max(0, (this.stateTimer / 0.24) * 38);
        }

        if (this.stateTimer <= 0) {
          this.jumpY = 0;
          this._clearTelegraphs();
          global.Sound.playBossSlam();
          game.shakeTime = 0.45;
          game.shakePower = 0.85;

          // 大量泥土飛揚與草塊粒子 + 地面衝擊波
          for (let i = 0; i < 42; i++) {
            const col = i % 3 === 0 ? 0x65a30d : i % 2 === 0 ? 0x7a4e32 : 0x563520;
            game.spawnParticle(
              this.x + (Math.random() - 0.5) * 6.5,
              this.y + 0.4 + Math.random() * 1.4,
              this.z + (Math.random() - 0.5) * 6.5,
              col,
              0.32 + Math.random() * 0.25,
              0.85 + Math.random() * 0.45
            );
          }
          game.spawnHazard('tremor', this.x, this.z, 7.8, 0.55);

          // 命中判定（傷害 50）
          const d = Math.hypot(player.x - this.x, player.z - this.z);
          if (d <= 5.4 + player.radius * 0.5) {
            const nx = (player.x - this.x) / (d || 1);
            const nz = (player.z - this.z) / (d || 1);
            if (game.damagePlayer(50, nx * 18, nz * 18, '大跳重擊')) {
              game.addFloatingText(player.x, player.y + 2.6, player.z, '-50 (大跳!)', '#ef4444', 22);
            }
          }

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

    // ==================== 技能 2：煙霧彈（蓄力 2 秒，0 傷害但遮視野 5 秒） ====================
    _updateSmokeSkill(dt, time, player, game) {
      this.stateTimer -= dt;
      const targetYaw = Math.atan2(player.x - this.x, player.z - this.z);
      this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 6));

      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 2.0);
        this.castLabel = `蓄力：煙霧彈 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        this.rightArm.rotation.x = -1.65 * p;
        this.chargeSmokeOrb.visible = true;
        this.chargeSmokeOrb.scale.setScalar(0.35 + p * 1.05);
        this.chargeSmokeOrb.rotation.y = time * 4;

        if (this.stateTimer <= 0) {
          this.chargeSmokeOrb.visible = false;
          global.Sound.playSmokePop();

          // 朝玩家射出一顆大型 3D 翻湧煙霧彈
          const orbGroup = new THREE.Group();
          const core = new THREE.Mesh(
            new THREE.SphereGeometry(1.15, 14, 12),
            new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.85 })
          );
          const puff = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: this.greyMistTex, color: 0xe2e8f0, transparent: true, opacity: 0.9, depthWrite: false })
          );
          puff.scale.set(4.2, 4.2, 1);
          orbGroup.add(core, puff);

          const sx = this.x + Math.sin(this.facingYaw) * 2.8;
          const sy = this.y + 3.2;
          const sz = this.z + Math.cos(this.facingYaw) * 2.8;
          orbGroup.position.set(sx, sy, sz);
          this.scene.add(orbGroup);

          const dx = player.x - sx;
          const dy = (player.y + 1.1) - sy;
          const dz = player.z - sz;
          const len = Math.hypot(dx, dy, dz) || 1;
          const spd = 22;

          this.smokeProjectiles.push({
            mesh: orbGroup,
            x: sx, y: sy, z: sz,
            vx: (dx / len) * spd,
            vy: (dy / len) * spd,
            vz: (dz / len) * spd,
            life: 2.6,
          });

          this.subState = 'recover';
          this.stateTimer = 0.65;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.8;
        }
      }
    }

    // ==================== 技能 3：揮拳連招（蓄力 1 秒 → 左拳 25 → 右拳 25 → 衝刺 50） ====================
    _createDashWarning(yaw) {
      const length = 17.5;
      const width = 4.8;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, length),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, 0.16, length / 2);

      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, length)),
        new THREE.LineBasicMaterial({ color: 0xfca5a5 })
      );
      border.rotation.x = -Math.PI / 2;
      border.position.set(0, 0.18, length / 2);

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

      if (this.subState === 'charge') {
        // 蓄力 1 秒
        const p = 1 - Math.max(0, this.stateTimer / 1.0);
        this.castLabel = `蓄力：連拳衝刺 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 7));
        this.leftArm.rotation.x = -0.7 * p;
        this.rightArm.rotation.x = -0.7 * p;
        this.leftArm.rotation.z = -0.55 * p;
        this.rightArm.rotation.z = 0.55 * p;

        if (this.stateTimer <= 0) {
          this.subState = 'left_punch';
          this.stateTimer = 0.44;
          this.castLabel = '連招：左巨拳 (25)';
          global.Sound.playSlash(2);
        }
      } else if (this.subState === 'left_punch') {
        const p = 1 - Math.max(0, this.stateTimer / 0.44);
        this.leftArm.rotation.x = -1.6 + Math.sin(p * Math.PI) * 0.4;
        this.leftArm.rotation.z = -0.9 + p * 1.9;
        this.x += Math.sin(this.facingYaw) * 6.5 * dt;
        this.z += Math.cos(this.facingYaw) * 6.5 * dt;

        if (!this.punchHitFlags.left && p > 0.25 && p < 0.8 && dist <= 6.2) {
          this.punchHitFlags.left = true;
          const nx = dx / dist, nz = dz / dist;
          if (game.damagePlayer(25, nx * 10, nz * 10, '左巨拳')) {
            game.addFloatingText(player.x, player.y + 2.5, player.z, '-25 (左拳)', '#fca5a5', 19);
            global.Sound.playHit(true, false);
          }
        }
        if (this.stateTimer <= 0) {
          this.subState = 'right_punch';
          this.stateTimer = 0.44;
          this.castLabel = '連招：右巨拳 (25)';
          this.facingYaw = targetYaw;
          global.Sound.playSlash(2);
        }
      } else if (this.subState === 'right_punch') {
        const p = 1 - Math.max(0, this.stateTimer / 0.44);
        this.leftArm.rotation.z *= 0.85;
        this.rightArm.rotation.x = -1.6 + Math.sin(p * Math.PI) * 0.4;
        this.rightArm.rotation.z = 0.9 - p * 1.9;
        this.x += Math.sin(this.facingYaw) * 6.5 * dt;
        this.z += Math.cos(this.facingYaw) * 6.5 * dt;

        if (!this.punchHitFlags.right && p > 0.25 && p < 0.8 && dist <= 6.2) {
          this.punchHitFlags.right = true;
          const nx = dx / dist, nz = dz / dist;
          if (game.damagePlayer(25, nx * 10, nz * 10, '右巨拳')) {
            game.addFloatingText(player.x, player.y + 2.5, player.z, '-25 (右拳)', '#fca5a5', 19);
            global.Sound.playHit(true, false);
          }
        }
        if (this.stateTimer <= 0) {
          this.subState = 'dash_prep';
          this.stateTimer = 0.45;
          this.castLabel = '連招：終結衝刺 (50)!';
          this.facingYaw = targetYaw;
          this.dashDirX = Math.sin(this.facingYaw);
          this.dashDirZ = Math.cos(this.facingYaw);
          this._createDashWarning(this.facingYaw);
        }
      } else if (this.subState === 'dash_prep') {
        this.body.rotation.x = 0.35;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.subState = 'dash';
          this.stateTimer = 0.56;
          global.Sound.playBossSlam();
        }
      } else if (this.subState === 'dash') {
        // 猛力衝刺（最後這下傷害 50！）
        this.body.rotation.x = 0.42;
        this.x += this.dashDirX * 30 * dt;
        this.z += this.dashDirZ * 30 * dt;
        if (Math.random() < 0.7) {
          game.spawnParticle(this.x + (Math.random() - 0.5) * 3, this.y + 0.4, this.z + (Math.random() - 0.5) * 3, 0x7a4e32, 0.32, 0.5);
        }

        if (!this.punchHitFlags.dash && dist <= this.radius + player.radius + 1.65) {
          this.punchHitFlags.dash = true;
          if (game.damagePlayer(50, this.dashDirX * 22, this.dashDirZ * 22, '巨靈衝刺')) {
            game.addFloatingText(player.x, player.y + 2.7, player.z, '-50 (衝刺重擊!)', '#ef4444', 22);
            game.shakeTime = 0.3;
            game.shakePower = 0.65;
          }
        }
        if (this.stateTimer <= 0) {
          this.subState = 'recover';
          this.stateTimer = 0.75;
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

    // ==================== 技能 4：尖刺地板（蓄力 3 秒預警地板 → 敲地板召喚一整排尖刺，傷 50） ====================
    _createSpikeWarning() {
      const length = 24;
      const width = 4.8;
      const group = new THREE.Group();

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(width, length),
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(0, 0.16, length / 2 + 2.2);

      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, length)),
        new THREE.LineBasicMaterial({ color: 0xfef08a })
      );
      border.rotation.x = -Math.PI / 2;
      border.position.set(0, 0.19, length / 2 + 2.2);

      group.add(floor, border);
      group.position.set(this.x, this.y, this.z);
      group.rotation.y = this.spikeYaw;
      this.telegraphGroup.add(group);
      this.spikeWarnMesh = group;
      this.spikeWarnFloor = floor;
    }

    _updateSpikesSkill(dt, time, player, game) {
      this.stateTimer -= dt;

      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 3.0);
        this.castLabel = `蓄力：尖刺地板 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;

        // 前 1.8 秒微微追蹤玩家，最後 1.2 秒完全鎖定預警地板讓玩家閃躲
        if (this.stateTimer > 1.2) {
          const targetYaw = Math.atan2(player.x - this.x, player.z - this.z);
          this.spikeYaw = this._lerpAngle(this.spikeYaw, targetYaw, Math.min(1, dt * 3.5));
          this.facingYaw = this.spikeYaw;
        }

        // 雙拳高舉過頭準備重敲地板
        this.leftArm.rotation.x = -2.65 * Math.min(1, p * 1.4);
        this.rightArm.rotation.x = -2.65 * Math.min(1, p * 1.4);

        if (this.spikeWarnMesh) {
          this.spikeWarnMesh.position.set(this.x, this.y, this.z);
          this.spikeWarnMesh.rotation.y = this.spikeYaw;
          this.spikeWarnFloor.material.opacity = 0.25 + p * 0.42 + (this.stateTimer <= 1.2 ? Math.sin(time * 22) * 0.12 : 0);
        }

        if (this.stateTimer <= 0) {
          // 雙拳狠砸大地！召喚一整排 10 組巨大尖刺破土而出！
          this._clearTelegraphs();
          this.leftArm.rotation.x = 0.35;
          this.rightArm.rotation.x = 0.35;
          global.Sound.playBossSlam();
          game.shakeTime = 0.42;
          game.shakePower = 0.72;

          const dirX = Math.sin(this.spikeYaw);
          const dirZ = Math.cos(this.spikeYaw);
          const sideX = Math.cos(this.spikeYaw);
          const sideZ = -Math.sin(this.spikeYaw);

          const spikeMat = new THREE.MeshStandardMaterial({
            color: 0x6b4226,
            roughness: 0.88,
            flatShading: true,
          });
          const tipMat = new THREE.MeshStandardMaterial({
            color: 0x4d7c0f,
            roughness: 0.75,
          });

          for (let i = 0; i < 10; i++) {
            const distAlong = 3.2 + i * 2.25;
            const sx = this.x + dirX * distAlong;
            const sz = this.z + dirZ * distAlong;
            const gy = this.world.getHeight(sx, sz);

            const cluster = new THREE.Group();
            // 中央巨型主尖刺＋兩側副尖刺構成一整排震撼地形刺
            const mainSpike = new THREE.Mesh(new THREE.ConeGeometry(0.92, 4.2, 6), spikeMat);
            mainSpike.position.y = 2.0;
            mainSpike.castShadow = true;
            cluster.add(mainSpike);

            [-1, 1].forEach((side) => {
              const sub = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.8, 5), side === 1 ? spikeMat : tipMat);
              sub.position.set(sideX * side * 1.15, 1.3, sideZ * side * 1.15);
              sub.rotation.z = side * -0.22;
              sub.castShadow = true;
              cluster.add(sub);
            });

            cluster.position.set(sx, gy - 4.2, sz);
            this.scene.add(cluster);

            this.activeSpikes.push({
              mesh: cluster,
              x: sx,
              z: sz,
              gy,
              delay: i * 0.045, // 由近到遠連鎖刺出！
              erupted: false,
              hitDone: false,
              life: 1.9 + i * 0.045,
            });
          }

          this.subState = 'recover';
          this.stateTimer = 1.05;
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

    // 更新飛行煙霧彈與破土尖刺排
    _updateProjectilesAndSpikes(dt, player, game) {
      // 1. 煙霧彈（命中 0 傷害，但遮蔽視野 5 秒）
      for (let i = this.smokeProjectiles.length - 1; i >= 0; i--) {
        const s = this.smokeProjectiles[i];
        s.life -= dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.mesh.position.set(s.x, s.y, s.z);
        s.mesh.rotation.y += dt * 5;

        if (Math.random() < 0.75) {
          game.spawnParticle(s.x, s.y, s.z, 0xcbd5e1, 0.34, 0.45);
        }

        const hitDist = Math.hypot(player.x - s.x, player.z - s.z);
        const groundY = this.world.getHeight(s.x, s.z);
        const hitPlayer = hitDist < 1.9 && Math.abs(s.y - (player.y + 1.1)) < 2.2 && player.dashTimer <= 0;

        if (hitPlayer || s.y <= groundY + 0.3 || s.life <= 0) {
          this.scene.remove(s.mesh);
          this.smokeProjectiles.splice(i, 1);
          global.Sound.playSmokePop();
          for (let k = 0; k < 22; k++) {
            game.spawnParticle(s.x, Math.max(groundY + 0.6, s.y), s.z, 0xdbe4ec, 0.45, 0.75);
          }

          if (hitPlayer) {
            // 無傷害，遮蔽視野 5 秒！
            player.debuffs.smokeBlind = 5.0;
            game.addFloatingText(player.x, player.y + 2.6, player.z, '煙霧彈命中! 視野遮蔽 5 秒', '#e2e8f0', 18);
          }
        }
      }

      // 2. 尖刺地板連鎖破土與命中判定（傷害 50）
      for (let i = this.activeSpikes.length - 1; i >= 0; i--) {
        const sp = this.activeSpikes[i];
        sp.life -= dt;
        if (sp.delay > 0) {
          sp.delay -= dt;
          continue;
        }
        if (!sp.erupted) {
          sp.erupted = true;
          for (let k = 0; k < 8; k++) {
            game.spawnParticle(sp.x + (Math.random() - 0.5) * 2, sp.gy + 0.4, sp.z + (Math.random() - 0.5) * 2, 0x7a4e32, 0.28, 0.55);
          }
        }

        // 快速竄出後於最後 0.35 秒沉回地底
        if (sp.life > 0.35) {
          sp.mesh.position.y += (sp.gy - sp.mesh.position.y) * Math.min(1, dt * 24);
          if (!sp.hitDone && !this.spikeHitPlayer) {
            const d = Math.hypot(player.x - sp.x, player.z - sp.z);
            if (d <= 2.35) {
              sp.hitDone = true;
              this.spikeHitPlayer = true;
              if (game.damagePlayer(50, (player.x - sp.x) * 4, (player.z - sp.z) * 4, '尖刺地板')) {
                game.addFloatingText(player.x, player.y + 2.7, player.z, '-50 (尖刺穿刺!)', '#ef4444', 22);
              }
            }
          }
        } else {
          sp.mesh.position.y -= 14 * dt;
        }

        if (sp.life <= 0) {
          this.scene.remove(sp.mesh);
          this.activeSpikes.splice(i, 1);
        }
      }
    }

    takeDamage(rawDamage, game) {
      if (this.dead || this.jumpY > 8) return null; // 大跳跳出畫面時無法被平砍命中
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
        this.scene.remove(this.mesh);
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
      this.skillCooldown = 1.6;
      this.armorCycleTimer = 0;
      this.isArmored = true;
      this.mesh.position.set(this.x, this.y, this.z);
      if (!this.mesh.parent) this.scene.add(this.mesh);
    }
  }

  global.NatureSpiritBoss3D = NatureSpiritBoss3D;
})(window);
