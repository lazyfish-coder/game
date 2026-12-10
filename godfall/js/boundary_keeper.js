// 死寂大陸邊界 BOSS：【守界者】（擋住所有想跨越邊界進入死寂大陸的孤高劍客傀儡，位於 z = -2340）
// 血量：13000｜傷害：250｜外型：浪人斗笠孤傲劍客傀儡＋雙手古紋大劍
// 能力：
//   1. 普攻：八連斬的一斬（瞬移至玩家背後蓄力 0.7s 劈下），傷害 250
//   2. 劍氣：揮動大劍斬出高速半月劍氣波（250 傷）
//   3. 八連斬：連續 8 次瞬移到玩家背後砍下，每次 0.7s，每下 50 傷
//   4. 斬地：砍地板向外擴散劍氣環，必須按 Shift 衝刺閃避（250 傷）
//   5. 絕招：舉劍蓄力 5 秒 → 瞬步背後虛晃一槍 → 瞬移正面一刀砍下 → 命中進入不可跳過 3D 動畫（玩家倒飛 → 背後連砍 66 刀 → 最後爆擊打飛，共 350 傷）
(function (global) {
  class BoundaryKeeperBoss3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.world = world;
      this.name = '守界者';
      this.tag = '死寂邊界 · 劍客傀儡';
      this.spawnX = x;
      this.spawnZ = z;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;

      this.radius = 1.95;
      this.maxHp = 13000;
      this.hp = 13000;
      this.baseDamage = 250;
      this.dead = false;
      this.engaged = false;
      this.isArmored = false;
      this.armorCycleTimer = 0;

      this.facingYaw = 0;
      this.walkCycle = 0;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;

      // 技能狀態機
      // 'idle' | 'chase' | 'basic_slash' | 'sword_qi' | 'eight_slash' | 'ground_cleave' | 'ultimate_feint'
      this.state = 'idle';
      this.subState = '';
      this.stateTimer = 0;
      this.skillCooldown = 1.6;
      this.skillBag = [];
      this.castLabel = '';

      this.eightRemaining = 0;
      this.eightHitIndex = 0;
      this.attackDirX = 0;
      this.attackDirZ = 1;

      // 飛行劍氣波與斬地擴散環
      this.qiWaves = [];
      this.groundWaves = [];
      this.afterimages = [];

      this.telegraphGroup = new THREE.Group();
      this.scene.add(this.telegraphGroup);
      this.warnObj = null;
      this.warnFill = null;

      this.bodyMats = [];
      this._buildMesh();
      this.mesh.position.set(this.x, this.y, this.z);
      scene.add(this.mesh);
    }

    _buildMesh() {
      const root = new THREE.Group();
      this.mesh = root;

      const body = new THREE.Group();
      body.scale.setScalar(1.48);
      this.body = body;
      root.add(body);

      // ===== 孤高劍客傀儡材質（玄墨劍袍 × 蒼白傀儡瓷甲 × 寒銀古劍 × 幽青魂縫） =====
      const cloakMat = new THREE.MeshStandardMaterial({
        color: 0x1e222a,
        emissive: 0x0f172a,
        emissiveIntensity: 0.25,
        roughness: 0.82,
        metalness: 0.18,
      });
      const puppetMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        emissive: 0x334155,
        emissiveIntensity: 0.24,
        roughness: 0.48,
        metalness: 0.42,
      });
      const jointMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.52,
        roughness: 0.35,
        metalness: 0.72,
      });
      const sashMat = new THREE.MeshStandardMaterial({
        color: 0x7f1d1d,
        roughness: 0.75,
        metalness: 0.15,
      });
      const hatMat = new THREE.MeshStandardMaterial({
        color: 0x27272a,
        roughness: 0.85,
        metalness: 0.22,
      });
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x67e8f9,
        emissiveIntensity: 0.55,
        roughness: 0.18,
        metalness: 0.92,
      });
      const guardMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.3,
        metalness: 0.85,
      });
      const soulCyanMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
      this.bodyMats.push(cloakMat, puppetMat);

      // ===== 1. 傀儡雙腿（明顯球型傀儡關節＋束腳劍客綁腿） =====
      const buildLeg = (side) => {
        const leg = new THREE.Group();
        leg.position.set(side * 0.22, 0.95, 0);
        const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), jointMat);
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.46, 8), cloakMat);
        thigh.position.y = -0.24;
        const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), jointMat);
        kneeJoint.position.y = -0.48;
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.46, 8), puppetMat);
        shin.position.y = -0.72;
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.28), cloakMat);
        boot.position.set(0, -0.94, 0.05);
        leg.add(hipJoint, thigh, kneeJoint, shin, boot);
        return leg;
      };
      this.leftLeg = buildLeg(-1);
      this.rightLeg = buildLeg(1);
      body.add(this.leftLeg, this.rightLeg);

      // ===== 2. 劍客長袍軀幹 ＋ 傀儡核心魂紋 ＋ 飄逸殘破披風與血色腰帶 =====
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.82, 10), cloakMat);
      torso.position.y = 1.42;
      torso.castShadow = true;
      const chestArmor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.36), puppetMat);
      chestArmor.position.set(0, 1.54, 0.06);
      const soulCrack = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), soulCyanMat);
      soulCrack.position.set(0, 1.54, 0.26);
      const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.18, 10), sashMat);
      sash.position.y = 1.06;
      body.add(torso, chestArmor, soulCrack, sash);

      // 背後飄逸殘破劍客大披風
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.38, 0.06), cloakMat);
      cape.position.set(0, 1.15, -0.28);
      cape.rotation.x = 0.2;
      this.capeMesh = cape;
      body.add(cape);

      // 兩片垂落劍客下擺
      [-1, 1].forEach((side) => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.05), cloakMat);
        skirt.position.set(side * 0.26, 0.68, 0.08);
        skirt.rotation.z = side * 0.08;
        body.add(skirt);
      });

      // 背後斜掛巨型古劍鞘
      const scabbard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.15, 0.1), hatMat);
      scabbard.position.set(-0.12, 1.52, -0.34);
      scabbard.rotation.z = 0.58;
      body.add(scabbard);

      // ===== 3. 浪人劍客頭顱（蒼白傀儡假面 ＋ 寬大劍客斗笠 ＋ 幽青雙瞳） =====
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 2.02, 0.02);
      this.headGroup = headGroup;
      body.add(headGroup);

      const neckJoint = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), jointMat);
      neckJoint.position.y = -0.14;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), puppetMat);
      head.scale.set(0.92, 1.06, 0.96);
      // 傀儡面縫與幽青魂眼
      const maskBand = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.16), cloakMat);
      maskBand.position.set(0, 0.01, 0.14);
      [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.028, 0.04), soulCyanMat);
        eye.position.set(side * 0.085, 0.01, 0.22);
        eye.rotation.z = side * 0.18;
        headGroup.add(eye);
      });
      // 標誌性寬邊孤高浪人劍客斗笠！
      const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.34, 16), hatMat);
      hatCone.position.y = 0.22;
      hatCone.castShadow = true;
      const hatRim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.028, 6, 24), guardMat);
      hatRim.rotation.x = Math.PI / 2;
      hatRim.position.y = 0.06;
      headGroup.add(neckJoint, head, maskBand, hatCone, hatRim);

      // ===== 4. 傀儡雙臂 ＋ 右手緊握【守界古紋大劍】 =====
      const buildArm = (side, withSword) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.46, 1.72, 0);
        const shJoint = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), jointMat);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.44, 8), cloakMat);
        upper.position.y = -0.22;
        const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), jointMat);
        elbow.position.y = -0.45;
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.42, 8), puppetMat);
        forearm.position.y = -0.68;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), jointMat);
        hand.position.y = -0.9;
        pivot.add(shJoint, upper, elbow, forearm, hand);

        if (withSword) {
          // 霸氣雙手巨劍（長逾 2.7m，劍身銀青發光！）
          const sword = new THREE.Group();
          sword.position.set(0, -0.9, 0.12);
          sword.rotation.x = Math.PI / 2 - 0.18;
          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.62, 8), sashMat);
          hilt.position.y = -0.26;
          const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), guardMat);
          pommel.position.y = -0.58;
          const crossGuard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.14), guardMat);
          crossGuard.position.y = 0.06;
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.35, 0.055), bladeMat);
          blade.position.y = 1.26;
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.56, 4), bladeMat);
          tip.position.y = 2.7;
          tip.rotation.y = Math.PI / 4;
          const runeCore = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.95, 0.075), soulCyanMat);
          runeCore.position.y = 1.18;
          sword.add(hilt, pommel, crossGuard, blade, tip, runeCore);
          this.swordMesh = sword;
          this.swordBladeMat = bladeMat;
          pivot.add(sword);
        }
        return pivot;
      };
      this.leftArm = buildArm(-1, false);
      this.rightArm = buildArm(1, true);
      body.add(this.leftArm, this.rightArm);
    }

    _clearTelegraphs() {
      while (this.telegraphGroup.children.length > 0) {
        this.telegraphGroup.remove(this.telegraphGroup.children[0]);
      }
      this.warnObj = null;
      this.warnFill = null;
    }

    _clearProjectiles() {
      for (const q of this.qiWaves) {
        if (q.mesh && q.mesh.parent) this.scene.remove(q.mesh);
      }
      this.qiWaves = [];
      for (const gw of this.groundWaves) {
        if (gw.mesh && gw.mesh.parent) this.scene.remove(gw.mesh);
      }
      this.groundWaves = [];
      for (const a of this.afterimages) {
        if (a.mesh && a.mesh.parent) this.scene.remove(a.mesh);
      }
      this.afterimages = [];
    }

    _spawnAfterimage(x, y, z, yaw, colorHex) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex || 0x67e8f9,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const grp = new THREE.Group();
      const sil = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.5, 8), mat);
      sil.position.y = 1.25;
      const hat = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.45, 10), mat);
      hat.position.y = 2.85;
      grp.add(sil, hat);
      grp.position.set(x, y, z);
      grp.rotation.y = yaw;
      this.scene.add(grp);
      this.afterimages.push({ mesh: grp, mat, life: 0.42, maxLife: 0.42 });
    }

    _lerpAngle(a, b, t) {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    }

    _resetLimbs(dt) {
      const k = Math.min(1, dt * 10);
      this.leftArm.rotation.x *= 1 - k;
      this.rightArm.rotation.x *= 1 - k;
      this.rightArm.rotation.z *= 1 - k;
      this.leftLeg.rotation.x *= 1 - k;
      this.rightLeg.rotation.x *= 1 - k;
      this.body.rotation.x *= 1 - k;
      this.body.rotation.y *= 1 - k;
      if (this.swordBladeMat) this.swordBladeMat.emissive.setHex(0x67e8f9);
    }

    _pickNextSkill() {
      if (this.skillBag.length === 0) {
        this.skillBag = ['basic_slash', 'sword_qi', 'eight_slash', 'ground_cleave', 'basic_slash', 'ultimate_feint'];
        for (let i = this.skillBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.skillBag[i], this.skillBag[j]] = [this.skillBag[j], this.skillBag[i]];
        }
      }
      return this.skillBag.pop();
    }

    _teleportBehindPlayer(player, distBehind) {
      this._spawnAfterimage(this.x, this.y, this.z, this.facingYaw, 0x67e8f9);
      const backAngle = player.facingYaw + Math.PI;
      this.x = player.x + Math.sin(backAngle) * (distBehind || 3.4);
      this.z = player.z + Math.cos(backAngle) * (distBehind || 3.4);
      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.facingYaw = Math.atan2(player.x - this.x, player.z - this.z);
      this.attackDirX = Math.sin(this.facingYaw);
      this.attackDirZ = Math.cos(this.facingYaw);
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.y = this.facingYaw;
      global.Sound.playTeleport();
    }

    _teleportInFrontOfPlayer(player, distFront) {
      this._spawnAfterimage(this.x, this.y, this.z, this.facingYaw, 0xf43f5e);
      const frontAngle = player.facingYaw;
      this.x = player.x + Math.sin(frontAngle) * (distFront || 3.4);
      this.z = player.z + Math.cos(frontAngle) * (distFront || 3.4);
      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.facingYaw = Math.atan2(player.x - this.x, player.z - this.z);
      this.attackDirX = Math.sin(this.facingYaw);
      this.attackDirZ = Math.cos(this.facingYaw);
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.y = this.facingYaw;
      global.Sound.playTeleport();
    }

    _createSlashTelegraph(len, width, colorHex) {
      this._clearTelegraphs();
      const geo = new THREE.PlaneGeometry(width || 3.6, len || 6.4);
      geo.rotateX(-Math.PI / 2);
      const fill = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: colorHex || 0xf43f5e,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      fill.position.set(0, 0.16, (len || 6.4) * 0.5);
      const grp = new THREE.Group();
      grp.add(fill);
      grp.position.set(this.x, this.y, this.z);
      grp.rotation.y = this.facingYaw;
      this.telegraphGroup.add(grp);
      this.warnObj = grp;
      this.warnFill = fill;
    }

    update(dt, time, player, game) {
      // 更新殘影、劍氣波與斬地波（即使 Boss 陣亡也把特效收尾清乾淨）
      this._updateProjectiles(dt, player, game);
      if (this.dead) return;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;

      // 支援自然之神【吹風】擊退 20 公尺
      this.x += this.knockVx * dt;
      this.z += this.knockVz * dt;
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      for (const mat of this.bodyMats) {
        mat.emissive.setHex(this.hurtFlash > 0 ? 0x67e8f9 : mat === this.bodyMats[0] ? 0x0f172a : 0x334155);
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      if (!this.engaged && dist < 44) {
        this.engaged = true;
        this.state = 'chase';
        this.skillCooldown = 1.4;
        game.showToast('死寂邊界傀儡【守界者】拔劍攔路！「生者止步——此門之後唯餘死寂！」');
      } else if (this.engaged && this.state === 'chase' && dist > 86) {
        this.engaged = false;
        this.state = 'idle';
        this.castLabel = '';
        this._clearTelegraphs();
      }

      if (!this.engaged) {
        this.castLabel = '';
        this._resetLimbs(dt);
        if (this.capeMesh) this.capeMesh.rotation.x = 0.2 + Math.sin(time * 2.4) * 0.06;
      } else if (this.state === 'chase') {
        this.castLabel = '';
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 6));
        this.skillCooldown -= dt;
        if (dist > 8.5) {
          const spd = 7.4;
          this.x += (dx / dist) * spd * dt;
          this.z += (dz / dist) * spd * dt;
          this.walkCycle += dt * 9;
          this.leftLeg.rotation.x = Math.sin(this.walkCycle) * 0.45;
          this.rightLeg.rotation.x = -Math.sin(this.walkCycle) * 0.45;
          if (this.capeMesh) this.capeMesh.rotation.x = 0.36 + Math.sin(this.walkCycle) * 0.08;
        } else {
          this._resetLimbs(dt);
        }
        if (this.skillCooldown <= 0) {
          this._startSkill(this._pickNextSkill(), player, game);
        }
      } else if (this.state === 'basic_slash') {
        this._updateBasicSlash(dt, player, game);
      } else if (this.state === 'sword_qi') {
        this._updateSwordQi(dt, player, game);
      } else if (this.state === 'eight_slash') {
        this._updateEightSlash(dt, player, game);
      } else if (this.state === 'ground_cleave') {
        this._updateGroundCleave(dt, player, game);
      } else if (this.state === 'ultimate_feint') {
        this._updateUltimateFeint(dt, player, game);
      }

      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.mesh.position.set(this.x, this.y + this.jumpY, this.z);
      this.mesh.rotation.y = this.facingYaw;
    }

    _startSkill(skill, player, game) {
      this._clearTelegraphs();
      this.state = skill;
      if (skill === 'basic_slash') {
        // 普攻：就是八連斬的一斬（瞬移背後 0.7s 劈落），但傷害 250！
        this._teleportBehindPlayer(player, 3.4);
        this.subState = 'charge';
        this.stateTimer = 0.7;
        this._createSlashTelegraph(6.4, 3.8, 0xf43f5e);
        this.castLabel = '普攻・背身一斬 (0.7s · 250 傷)';
        game.addFloatingText(this.x, this.y + 4.4, this.z, '【背身一斬！】', '#e2e8f0', 18);
      } else if (skill === 'sword_qi') {
        this.facingYaw = Math.atan2(player.x - this.x, player.z - this.z);
        this.attackDirX = Math.sin(this.facingYaw);
        this.attackDirZ = Math.cos(this.facingYaw);
        this.subState = 'charge';
        this.stateTimer = 0.95;
        this._createSlashTelegraph(22, 4.4, 0x38bdf8);
        this.castLabel = '劍技：大劍劍氣 (250 傷)';
        game.addFloatingText(this.x, this.y + 4.4, this.z, '【大劍劍氣！】', '#67e8f9', 20);
      } else if (skill === 'eight_slash') {
        this.eightRemaining = 8;
        this.eightHitIndex = 1;
        this._teleportBehindPlayer(player, 3.4);
        this.subState = 'charge';
        this.stateTimer = 0.7;
        this._createSlashTelegraph(6.2, 3.6, 0x38bdf8);
        this.castLabel = '劍技：八連斬 (1/8 · 每次 0.7s · 50 傷)';
        game.addFloatingText(this.x, this.y + 4.4, this.z, '【八連斬！】', '#67e8f9', 21);
      } else if (skill === 'ground_cleave') {
        this.subState = 'charge';
        this.stateTimer = 1.35;
        const ringGeo = new THREE.RingGeometry(1.0, 7.5, 32);
        ringGeo.rotateX(-Math.PI / 2);
        const fill = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
        );
        fill.position.set(this.x, this.y + 0.16, this.z);
        this.telegraphGroup.add(fill);
        this.warnObj = fill;
        this.warnFill = fill;
        this.castLabel = '劍技：斬地擴散波（按 Shift 衝刺閃躲！）';
        game.addFloatingText(this.x, this.y + 4.6, this.z, '【斬地！（Shift 衝刺躲）】', '#fda4af', 21);
      } else if (skill === 'ultimate_feint') {
        // 絕招：舉劍蓄力 5 秒 → 瞬步背後虛晃一槍 → 瞬移正面劈落 → 命中進入 66 刀處決動畫（共 350 傷）！
        this.subState = 'charge5';
        this.stateTimer = 5.0;
        this.castLabel = '⚡ 絕招舉劍蓄力中… (5.0s)';
        game.addFloatingText(this.x, this.y + 5.0, this.z, '⚔ 【守界絕招・舉劍蓄力 5 秒！】', '#fde047', 23);
        game.showToast('【守界者】高舉大劍蓄力 5 秒！即將瞬步背後虛晃一槍再轉正面斬落（命中觸發 66 刀爆擊 350 傷）！');
      }
    }

    _executeSwordArcHit(player, game, dmg, labelColor, pushPower) {
      global.Sound.playBossSlam();
      if (global.GameEntities3D && global.GameEntities3D.SlashEffect3D) {
        const fakeMove = {
          index: 2,
          colorPrimary: 0xe2e8f0,
          colorSecondary: 0x67e8f9,
          range: 6.2,
          arc: 2.2,
          slashType: 'diagonal',
          duration: 0.24,
        };
        game.slashes.push(new global.GameEntities3D.SlashEffect3D(this.scene, this.x, this.y + 1.4, this.z, this.facingYaw, fakeMove));
      }
      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 1;
      const dot = (dx / dist) * Math.sin(this.facingYaw) + (dz / dist) * Math.cos(this.facingYaw);
      if (dist <= 6.2 && (dot > 0.25 || dist < 3.0)) {
        if (game.damagePlayer(dmg, (dx / dist) * (pushPower || 18), (dz / dist) * (pushPower || 18))) {
          game.addFloatingText(player.x, player.y + 2.5, player.z, `-${dmg}`, labelColor || '#ef4444', 21);
          return true;
        }
      }
      return false;
    }

    // ==================== 1. 普攻：背身一斬（0.7s，傷害 250） ====================
    _updateBasicSlash(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 0.7);
        this.rightArm.rotation.x = -2.45 * p;
        this.castLabel = `普攻・背身一斬 (${Math.max(0, this.stateTimer).toFixed(1)}s · 250 傷)`;
        if (this.warnFill) this.warnFill.material.opacity = 0.25 + p * 0.48;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.rightArm.rotation.x = 1.35;
          this._executeSwordArcHit(player, game, this.baseDamage, '#ef4444', 24);
          this.subState = 'recover';
          this.stateTimer = 0.65;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.45;
        }
      }
    }

    // ==================== 2. 劍氣（揮動大劍斬出巨型半月劍氣波，250 傷） ====================
    _updateSwordQi(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 0.95);
        this.facingYaw = Math.atan2(player.x - this.x, player.z - this.z);
        this.attackDirX = Math.sin(this.facingYaw);
        this.attackDirZ = Math.cos(this.facingYaw);
        if (this.warnObj) this.warnObj.rotation.y = this.facingYaw;
        this.rightArm.rotation.x = -1.6 * p;
        this.rightArm.rotation.z = -1.1 * p;
        this.body.rotation.y = -0.55 * p;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.rightArm.rotation.x = 0.9;
          this.rightArm.rotation.z = 0.9;
          this.body.rotation.y = 0.55;
          global.Sound.playGaleGust();

          // 生成巨型半月飛行劍氣波
          const grp = new THREE.Group();
          const arcGeo = new THREE.RingGeometry(1.4, 3.2, 22, 1, -1.05, 2.1);
          arcGeo.rotateX(Math.PI / 2);
          arcGeo.rotateY(-Math.PI / 2);
          const qMat = new THREE.MeshBasicMaterial({
            color: 0x67e8f9,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const coreGeo = new THREE.RingGeometry(2.1, 2.85, 20, 1, -0.95, 1.9);
          coreGeo.rotateX(Math.PI / 2);
          coreGeo.rotateY(-Math.PI / 2);
          const coreMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.95,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          grp.add(new THREE.Mesh(arcGeo, qMat), new THREE.Mesh(coreGeo, coreMat));
          const sx = this.x + this.attackDirX * 2.2;
          const sz = this.z + this.attackDirZ * 2.2;
          grp.position.set(sx, this.y + 1.5, sz);
          grp.rotation.y = this.facingYaw;
          this.scene.add(grp);
          this.qiWaves.push({
            mesh: grp,
            x: sx,
            z: sz,
            vx: this.attackDirX * 28,
            vz: this.attackDirZ * 28,
            life: 1.55,
            hit: false,
          });

          this.subState = 'recover';
          this.stateTimer = 0.65;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.6;
        }
      }
    }

    // ==================== 3. 八連斬（連續 8 次瞬移到玩家背後砍下，每次 0.7s，每下 50 傷） ====================
    _updateEightSlash(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 0.7);
        this.rightArm.rotation.x = -2.45 * p;
        this.castLabel = `劍技：八連斬 (${this.eightHitIndex}/8 · ${Math.max(0, this.stateTimer).toFixed(1)}s · 50 傷)`;
        if (this.warnFill) this.warnFill.material.opacity = 0.24 + p * 0.5;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.rightArm.rotation.x = 1.35;
          this._executeSwordArcHit(player, game, 50, '#7dd3fc', 12);
          this.eightRemaining -= 1;
          if (this.eightRemaining > 0) {
            this.eightHitIndex += 1;
            this._teleportBehindPlayer(player, 3.4);
            this.stateTimer = 0.7; // 每下精準 0.7 秒！
            this._createSlashTelegraph(6.2, 3.6, 0x38bdf8);
          } else {
            this.subState = 'recover';
            this.stateTimer = 0.9;
            this.castLabel = '';
          }
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.9;
        }
      }
    }

    // ==================== 4. 斬地（砍地板向外擴散劍氣環，必須用衝刺 Shift 才能閃躲！） ====================
    _updateGroundCleave(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 1.35);
        this.rightArm.rotation.x = -2.6 * p;
        this.leftArm.rotation.x = -2.2 * p;
        this.castLabel = `劍技：斬地 (${Math.max(0, this.stateTimer).toFixed(1)}s · 按 Shift 衝刺穿過！)`;
        if (this.warnFill) {
          this.warnFill.scale.setScalar(0.6 + p * 0.95);
          this.warnFill.material.opacity = 0.24 + p * 0.46;
        }
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.rightArm.rotation.x = 1.55;
          global.Sound.playBossSlam();
          game.shakeTime = 0.42;
          game.shakePower = 0.72;

          // 生成向外高速擴張的地面劍氣衝擊環（r: 1.5 → 30m）
          const wMat = new THREE.MeshBasicMaterial({
            color: 0x67e8f9,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.0, 44), wMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(this.x, this.y + 0.22, this.z);
          this.scene.add(ring);
          this.groundWaves.push({
            mesh: ring,
            mat: wMat,
            cx: this.x,
            cz: this.z,
            radius: 1.5,
            maxRadius: 30.0,
            speed: 25.0,
            hit: false,
          });
          for (let i = 0; i < 28; i++) {
            const a = (i / 28) * Math.PI * 2;
            game.spawnParticle(this.x + Math.cos(a) * 2.5, this.y + 0.5, this.z + Math.sin(a) * 2.5, 0x67e8f9, 0.32, 0.65);
          }

          this.subState = 'recover';
          this.stateTimer = 0.85;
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

    // ==================== 5. 絕招：舉劍蓄力 5 秒 → 背後虛晃一槍 → 正面斬落 → 命中觸發 66 刀＋爆擊 350 傷！ ====================
    _updateUltimateFeint(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge5') {
        const rem = Math.max(0, this.stateTimer);
        this.facingYaw = Math.atan2(player.x - this.x, player.z - this.z);
        this.rightArm.rotation.x = -2.95; // 高舉大劍指向蒼穹！
        this.leftArm.rotation.x = -2.6;
        if (this.swordBladeMat) this.swordBladeMat.emissive.setHex(Math.floor(rem * 8) % 2 === 0 ? 0xfde047 : 0xf43f5e);
        this.castLabel = `⚡ 絕招・舉劍蓄力中 (${rem.toFixed(1)}s · 66 刀爆擊 350 傷！)`;
        if (Math.random() < 0.72) {
          const a = Math.random() * Math.PI * 2;
          const r = 1.2 + Math.random() * 2.6;
          game.spawnParticle(this.x + Math.cos(a) * r, this.y + 2.5 + Math.random() * 3.5, this.z + Math.sin(a) * r, Math.random() < 0.5 ? 0xfde047 : 0x67e8f9, 0.28, 0.55);
        }
        if (this.stateTimer <= 0) {
          // 第一步：瞬步到玩家背後「虛晃一槍」！
          this._teleportBehindPlayer(player, 3.2);
          this.subState = 'feint_behind';
          this.stateTimer = 0.45;
          this.rightArm.rotation.x = 0.4;
          this.castLabel = '⚡ 絕招：背後虛晃一槍！';
          game.addFloatingText(this.x, this.y + 4.4, this.z, '「虛晃一槍！」', '#fde047', 21);
          this._createSlashTelegraph(5.2, 3.0, 0xfde047);
        }
      } else if (this.subState === 'feint_behind') {
        if (this.stateTimer <= 0) {
          // 第二步：立刻瞬移到玩家正面一刀重劈砍下！
          this._clearTelegraphs();
          this._teleportInFrontOfPlayer(player, 3.4);
          this.subState = 'front_strike';
          this.stateTimer = 0.42;
          this.rightArm.rotation.x = -2.5;
          this.castLabel = '⚡ 絕招：瞬移正面一刀砍下！';
          this._createSlashTelegraph(6.8, 4.2, 0xf43f5e);
          game.addFloatingText(this.x, this.y + 4.5, this.z, '「破綻在前面！」', '#f43f5e', 22);
        }
      } else if (this.subState === 'front_strike') {
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.rightArm.rotation.x = 1.45;
          global.Sound.playBossSlam();
          if (global.GameEntities3D && global.GameEntities3D.SlashEffect3D) {
            const fakeMove = { index: 2, colorPrimary: 0xf43f5e, colorSecondary: 0xfde047, range: 6.8, arc: 2.4, slashType: 'diagonal', duration: 0.28 };
            game.slashes.push(new global.GameEntities3D.SlashEffect3D(this.scene, this.x, this.y + 1.5, this.z, this.facingYaw, fakeMove));
          }
          const dx = player.x - this.x;
          const dz = player.z - this.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= 6.5 && player.dashTimer <= 0 && !player.godMode && game.boundaryExecCutscene) {
            // 砍中！進入不可跳過的「玩家倒飛 → 守界者瞬移背後連砍 66 刀 → 爆擊打飛（共 350 傷）」3D 動畫！
            this.state = 'chase';
            this.skillCooldown = 2.6;
            this.castLabel = '';
            game.boundaryExecCutscene.start(this, () => {
              game._syncHud();
            });
            return;
          } else {
            if (dist <= 6.5 && player.dashTimer > 0) {
              game.addFloatingText(player.x, player.y + 2.8, player.z, '瞬步閃過守界絕招!', '#67e8f9', 19);
            }
            this.subState = 'recover';
            this.stateTimer = 1.1;
            this.castLabel = '';
          }
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 2.2;
        }
      }
    }

    _updateProjectiles(dt, player, game) {
      // 1. 殘影淡出
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const a = this.afterimages[i];
        a.life -= dt;
        if (a.life <= 0) {
          this.scene.remove(a.mesh);
          a.mat.dispose();
          this.afterimages.splice(i, 1);
          continue;
        }
        a.mat.opacity = (a.life / a.maxLife) * 0.5;
      }

      // 2. 飛行大劍劍氣波
      for (let i = this.qiWaves.length - 1; i >= 0; i--) {
        const q = this.qiWaves[i];
        q.life -= dt;
        q.x += q.vx * dt;
        q.z += q.vz * dt;
        const gy = this.world.getHeight(q.x, q.z);
        q.mesh.position.set(q.x, gy + 1.45, q.z);
        if (!q.hit && Math.hypot(player.x - q.x, player.z - q.z) < 3.1) {
          q.hit = true;
          const spd = Math.hypot(q.vx, q.vz) || 1;
          if (game.damagePlayer(this.baseDamage, (q.vx / spd) * 28, (q.vz / spd) * 28)) {
            game.addFloatingText(player.x, player.y + 2.6, player.z, `-${this.baseDamage} (劍氣!)`, '#67e8f9', 22);
          }
        }
        if (q.life <= 0) {
          this.scene.remove(q.mesh);
          this.qiWaves.splice(i, 1);
        }
      }

      // 3. 斬地擴散波（必須按 Shift 衝刺 dashTimer > 0 才能穿過閃躲！）
      for (let i = this.groundWaves.length - 1; i >= 0; i--) {
        const gw = this.groundWaves[i];
        gw.radius += gw.speed * dt;
        gw.mesh.scale.setScalar(gw.radius);
        const fade = Math.max(0, 1 - gw.radius / gw.maxRadius);
        gw.mat.opacity = 0.92 * fade;

        if (!gw.hit) {
          const distP = Math.hypot(player.x - gw.cx, player.z - gw.cz);
          // 衝擊環帶寬 ±1.6m：若玩家正在 Shift 衝刺（dashTimer > 0）則安全穿過，否則受 250 傷！
          if (Math.abs(distP - gw.radius) < 1.65) {
            if (player.dashTimer > 0) {
              gw.hit = true;
              game.addFloatingText(player.x, player.y + 2.6, player.z, '💨 衝刺穿過斬地波!', '#67e8f9', 18);
            } else {
              gw.hit = true;
              const nx = distP > 0.1 ? (player.x - gw.cx) / distP : 0;
              const nz = distP > 0.1 ? (player.z - gw.cz) / distP : 1;
              if (game.damagePlayer(this.baseDamage, nx * 32, nz * 32)) {
                game.addFloatingText(player.x, player.y + 2.6, player.z, `-${this.baseDamage} (斬地!)`, '#ef4444', 22);
              }
            }
          }
        }
        if (gw.radius >= gw.maxRadius) {
          this.scene.remove(gw.mesh);
          gw.mat.dispose();
          this.groundWaves.splice(i, 1);
        }
      }
    }

    takeDamage(rawDamage) {
      if (this.dead) return null;
      if (!this.engaged) {
        this.engaged = true;
        this.state = 'chase';
      }
      this.hp = Math.max(0, this.hp - rawDamage);
      this.hurtFlash = 0.14;
      if (this.hp <= 0) {
        this.dead = true;
        this._clearTelegraphs();
        this._clearProjectiles();
        if (this.mesh.parent) this.scene.remove(this.mesh);
      }
      return { dmg: rawDamage, isArmored: false };
    }

    resetForRematch() {
      this._clearTelegraphs();
      this._clearProjectiles();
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
      this.subState = '';
      this.castLabel = '';
      this.skillCooldown = 1.6;
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.visible = true;
      if (!this.mesh.parent) this.scene.add(this.mesh);
    }
  }

  // ==================== 【守界者絕招處決 3D 動畫】（不可跳過：倒飛 → 背後連砍 66 刀 → 爆擊打飛，總傷害 350！） ====================
  class BoundaryExecCutscene {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.boss = null;
      this.onComplete = null;
      this.slashesDone = 0;
      this.totalSlashes = 66;
      this.totalDamage = 350; // 66 刀 + 最後爆擊總共 350 傷！
      this.critDone = false;
      this.startPx = 0;
      this.startPz = 0;
      this.flyDirX = 0;
      this.flyDirZ = 1;
    }

    isPlaying() { return this.active; }

    start(boss, onComplete) {
      const g = this.game;
      const p = g.player;
      this.boss = boss;
      this.onComplete = onComplete;
      this.active = true;
      this.timer = 0;
      this.slashesDone = 0;
      this.critDone = false;

      g.closeModal();
      this.startPx = p.x;
      this.startPz = p.z;
      const dx = p.x - boss.x;
      const dz = p.z - boss.z;
      const d = Math.hypot(dx, dz) || 1;
      this.flyDirX = dx / d;
      this.flyDirZ = dz / d;

      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      // 敵人處決動畫不可跳過！
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.add('hidden');
      g.el.cinemaSceneBadge.textContent = '⚔ 守界者絕招 · 斷界六十六斬 ⚔';
      g.el.cinemaSubtitle.textContent = '錚——！正面重斬將你狠狠劈飛向後倒飛！';
      global.Sound.playBossSlam();
    }

    update(dt, time) {
      if (!this.active) return;
      this.timer += dt;
      const t = this.timer;
      const g = this.game;
      const p = g.player;
      const b = this.boss;
      const cam = g.camera;
      const groundY = this.world.getHeight(this.startPx, this.startPz);

      if (t < 1.25) {
        // 鏡頭 1：玩家中刀向後倒飛升空！
        const k = t / 1.25;
        const flyDist = k * 11.5;
        const flyY = groundY + Math.sin(k * Math.PI * 0.65) * 6.5;
        p.x = this.startPx + this.flyDirX * flyDist;
        p.z = this.startPz + this.flyDirZ * flyDist;
        this.world.constrainEntity(p, true);
        p.y = flyY;
        p.mesh.position.set(p.x, flyY, p.z);
        p.mesh.rotation.x = -k * 0.9;
        if (Math.random() < 0.6) {
          g.spawnParticle(p.x, flyY + 1.0, p.z, 0xf43f5e, 0.25, 0.45);
        }
        cam.position.set(p.x + 11, flyY + 3.2, p.z + 9);
        cam.lookAt(p.x, flyY + 1.2, p.z);
      } else if (t < 4.55) {
        // 鏡頭 2：守界者瞬移到半空玩家背後，狂風暴雨般連砍 66 刀！
        const sub = (t - 1.25) / 3.3;
        const holdY = groundY + 6.2;
        p.mesh.position.set(p.x, holdY + Math.sin(time * 32) * 0.16, p.z);

        const targetSlashes = Math.min(this.totalSlashes, Math.floor(sub * this.totalSlashes) + 1);
        while (this.slashesDone < targetSlashes) {
          this.slashesDone += 1;
          const ang = Math.atan2(-this.flyDirX, -this.flyDirZ) + (this.slashesDone % 2 === 0 ? 0.35 : -0.35);
          if (b) {
            // 守界者緊貼玩家背後高速出劍！
            b.x = p.x + this.flyDirX * 2.5;
            b.z = p.z + this.flyDirZ * 2.5;
            b.facingYaw = Math.atan2(p.x - b.x, p.z - b.z);
            b.mesh.position.set(b.x, holdY - 0.6, b.z);
            b.mesh.rotation.y = b.facingYaw;
            b.rightArm.rotation.x = this.slashesDone % 2 === 0 ? 1.45 : -2.1;
          }
          if (this.slashesDone % 3 === 1) {
            global.Sound.playHit(false, false);
          }
          if (global.GameEntities3D && global.GameEntities3D.SlashEffect3D && this.slashesDone % 2 === 0) {
            const fm = {
              index: this.slashesDone % 3,
              colorPrimary: this.slashesDone % 4 === 0 ? 0xf43f5e : 0x67e8f9,
              colorSecondary: 0xffffff,
              range: 4.5,
              arc: 2.3,
              slashType: this.slashesDone % 2 === 0 ? 'horizontal' : 'diagonal',
              duration: 0.16,
            };
            g.slashes.push(new global.GameEntities3D.SlashEffect3D(this.scene, p.x, holdY + 1.0, p.z, ang + this.slashesDone * 0.45, fm));
          }
          if (this.slashesDone % 6 === 0 || this.slashesDone === 66) {
            g.spawnParticle(p.x + (Math.random() - 0.5) * 1.6, holdY + 1.0 + (Math.random() - 0.5) * 1.4, p.z + (Math.random() - 0.5) * 1.6, 0x67e8f9, 0.28, 0.4);
          }
          g.el.cinemaSubtitle.textContent = `守界者瞬移至你背後連砍 ${this.slashesDone} / 66 刀！劍影如潮封鎖退路！`;
        }

        const camAng = sub * Math.PI * 1.3;
        cam.position.set(p.x + Math.cos(camAng) * 10.5, holdY + 2.6, p.z + Math.sin(camAng) * 10.5);
        cam.lookAt(p.x, holdY + 1.0, p.z);
      } else if (t < 6.0) {
        // 鏡頭 3：最後一記超重爆擊把玩家狠狠打飛落地（精準結算共 350 傷！）
        const sub = (t - 4.55) / 1.45;
        if (!this.critDone) {
          this.critDone = true;
          global.Sound.playBossSlam();
          global.Sound.playGaleGust();
          g.shakeTime = 0.55;
          g.shakePower = 0.95;
          g.el.cinemaSubtitle.textContent = '轟——！！第 66 刀接最後一記【斷界爆擊】把你狠狠打飛！（總傷害 -350）';
          for (let i = 0; i < 42; i++) {
            g.spawnParticle(p.x, groundY + 6.0, p.z, i % 2 === 0 ? 0xf43f5e : 0xfde047, 0.36, 0.85);
          }
          if (global.GameEntities3D && global.GameEntities3D.SlashEffect3D) {
            const critMove = { index: 2, colorPrimary: 0xf43f5e, colorSecondary: 0xfde047, range: 8.5, arc: 2.8, slashType: 'diagonal', duration: 0.4 };
            g.slashes.push(new global.GameEntities3D.SlashEffect3D(this.scene, p.x, groundY + 6.0, p.z, Math.atan2(-this.flyDirX, -this.flyDirZ), critMove));
          }
        }
        const knockD = sub * 14.0;
        const px = this.startPx + this.flyDirX * (11.5 + knockD);
        const pz = this.startPz + this.flyDirZ * (11.5 + knockD);
        p.x = px;
        p.z = pz;
        this.world.constrainEntity(p, true);
        const curGround = this.world.getHeight(p.x, p.z);
        const arcY = curGround + Math.max(0, (1 - sub) * 6.2);
        p.y = arcY;
        p.mesh.position.set(p.x, arcY, p.z);
        p.mesh.rotation.x = (1 - sub) * -1.1;
        cam.position.set(p.x + 13, curGround + 5.0, p.z + 11);
        cam.lookAt(p.x, arcY + 1.0, p.z);
      } else {
        this._finish();
      }
    }

    _finish() {
      const g = this.game;
      const p = g.player;
      const b = this.boss;
      this.active = false;

      p.y = this.world.getHeight(p.x, p.z);
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x = 0;
      p.mesh.rotation.z = 0;

      if (b && !b.dead) {
        b.y = this.world.getHeight(b.x, b.z);
        b.mesh.position.set(b.x, b.y, b.z);
        b.rightArm.rotation.x = 0;
      }

      g.el.cinemaBars.classList.add('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.remove('hidden');
      g.el.hud.classList.remove('hidden');
      g.camLookTarget.set(p.x, p.y + 1.5, p.z);

      // 精準扣除共 350 點總傷害（66 刀＋最後爆擊）！
      p.dashTimer = 0;
      g.damagePlayer(this.totalDamage, this.flyDirX * 36, this.flyDirZ * 36);
      g.addFloatingText(p.x, p.y + 3.0, p.z, `-${this.totalDamage} (66 刀＋爆擊！)`, '#ef4444', 25);

      if (this.onComplete) {
        const cb = this.onComplete;
        this.onComplete = null;
        cb();
      }
    }
  }

  global.BoundaryKeeperBoss3D = BoundaryKeeperBoss3D;
  global.BoundaryExecCutscene = BoundaryExecCutscene;
})(window);
