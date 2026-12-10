// 鬼族第一天驕・最強體修：【霸世】＋ 命中觸發 3D 連擊處決動畫 ＋ 強闖鬼域「一刀一個」登場動畫
// 血量：8000｜攻擊力：120｜平A打拳(120+氣浪震飛)｜瞬身背拳(120+震飛)｜連擊衝刺→3D連擊動畫(一套250)｜大跳砸地(150)
// 世界守衛者評價：「我全盛時期也只能跟這畜生五五開。」
(function (global) {
  // 拳風氣浪 3D 衝擊特效（平 A 氣浪震飛／大跳砸地／登場煞氣）
  class BashiShockwave3D {
    constructor(scene, x, y, z, colorHex, maxScale) {
      this.scene = scene;
      this.life = 0.48;
      this.maxLife = 0.48;
      this.maxScale = maxScale || 10.5;

      const grp = new THREE.Group();
      grp.position.set(x, y + 0.35, z);

      this.ringMat = new THREE.MeshBasicMaterial({
        color: colorHex || 0xf43f5e,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.25, 32), this.ringMat);
      this.ring.rotation.x = -Math.PI / 2;

      this.domeMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.45,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.dome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), this.domeMat);

      grp.add(this.ring, this.dome);
      this.mesh = grp;
      scene.add(grp);
    }

    update(dt) {
      this.life -= dt;
      const p = 1 - Math.max(0, this.life / this.maxLife);
      const ease = 1 - Math.pow(1 - p, 2);
      const sc = 0.8 + ease * this.maxScale;
      this.ring.scale.setScalar(sc);
      this.dome.scale.setScalar(0.7 + ease * this.maxScale * 0.65);
      this.ringMat.opacity = (1 - p) * 0.92;
      this.domeMat.opacity = (1 - p) * 0.48;
      if (this.life <= 0) {
        this.scene.remove(this.mesh);
        this.ringMat.dispose();
        this.domeMat.dispose();
        return false;
      }
      return true;
    }
  }

  // ==================== 鬼族第一天驕・最強體修【霸世】 ====================
  class BashiBoss3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.world = world;
      this.name = '霸世';
      this.tag = '鬼族第一天驕 · 最強體修';
      this.spawnX = x;
      this.spawnZ = z;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;

      // 精準情報數據：血量 8000、攻擊力 120
      this.radius = 1.45;
      this.maxHp = 8000;
      this.hp = 8000;
      this.baseDamage = 120;
      this.comboDamage = 250; // 60 + 70 + 120 = 250
      this.leapDamage = 150;
      this.expReward = 350;
      this.dead = false;
      this.engaged = false;
      this.isArmored = false;
      this.armorCycleTimer = 0;

      this.facingYaw = 0;
      this.walkCycle = 0;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;

      // 敏捷體修戰鬥狀態機
      this.state = 'idle'; // 'idle' | 'chase' | 'basic_punch' | 'flash_behind' | 'combo_dash' | 'mega_leap'
      this.subState = '';
      this.stateTimer = 0;
      this.actionCooldown = 1.1;
      this.skillBag = [];
      this.castLabel = '';
      this.punchHitDone = false;
      this.punchDirX = 0;
      this.punchDirZ = 1;
      this.dashDirX = 0;
      this.dashDirZ = 1;
      this.leapTargetX = x;
      this.leapTargetZ = z;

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

      // 體型精悍高大（約 2.5 公尺高的人形絕世體修）
      const body = new THREE.Group();
      body.scale.setScalar(1.38);
      this.body = body;
      root.add(body);

      const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6c7b4, roughness: 0.58, metalness: 0.08 });
      const robeMat = new THREE.MeshStandardMaterial({ color: 0x160c1f, roughness: 0.72, metalness: 0.22 });
      const crimsonMat = new THREE.MeshStandardMaterial({
        color: 0x9f1239,
        emissive: 0x4c0519,
        emissiveIntensity: 0.35,
        roughness: 0.5,
      });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.8 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0xf1e8ff, roughness: 0.45 });
      const auraMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
      const goldEyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      this.bodyMats.push(skinMat, robeMat, crimsonMat);

      // ===== 雙腿（勁裝武道褲＋金紋綁腿） =====
      const buildLeg = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.24, 0.88, 0);
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.5, 8), robeMat);
        thigh.position.y = -0.24;
        thigh.castShadow = true;
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.44, 8), crimsonMat);
        shin.position.y = -0.68;
        shin.castShadow = true;
        pivot.add(thigh, shin);
        return pivot;
      };
      this.leftLeg = buildLeg(-1);
      this.rightLeg = buildLeg(1);
      body.add(this.leftLeg, this.rightLeg);

      // ===== 精壯武修上身＋敞胸血金戰袍 =====
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.29, 0.74, 10), skinMat);
      chest.position.y = 1.28;
      chest.castShadow = true;
      body.add(chest);

      // 胸口血金體修戰紋
      const chestMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      chestMark.position.set(0, 1.35, 0.32);
      body.add(chestMark);

      // 腰帶與武道下擺
      const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.2, 10), crimsonMat);
      sash.position.y = 0.92;
      const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.12), goldMat);
      beltBuckle.position.set(0, 0.92, 0.32);
      const skirtBack = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.52, 0.62, 10, 1, true, Math.PI * 0.6, Math.PI * 0.8), robeMat);
      skirtBack.position.y = 0.62;
      body.add(sash, beltBuckle, skirtBack);

      // 披掛肩甲與血紅飄帶
      [-1, 1].forEach((side) => {
        const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), crimsonMat);
        sh.position.set(side * 0.45, 1.56, 0);
        sh.castShadow = true;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 6, 12), goldMat);
        rim.rotation.y = Math.PI / 2;
        rim.position.set(side * 0.45, 1.56, 0);
        body.add(sh, rim);
      });

      // ===== 頭顱（狂放銀紫長髮＋凌厲金瞳＋赤金額飾） =====
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.84, 0.02);
      this.headGroup = headGroup;
      body.add(headGroup);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), skinMat);
      head.castShadow = true;
      headGroup.add(head);

      const crownHair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      crownHair.position.y = 0.03;
      headGroup.add(crownHair);

      // 狂放向後飛揚的銀紫戰髮
      for (let i = 0; i < 6; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.46, 5), hairMat);
        const ang = (i - 2.5) * 0.34;
        spike.position.set(Math.sin(ang) * 0.14, 0.12 + (i % 2) * 0.08, -0.18);
        spike.rotation.x = -0.95;
        spike.rotation.z = -ang * 0.8;
        headGroup.add(spike);
      }

      const headband = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.024, 6, 18), goldMat);
      headband.rotation.x = Math.PI / 2;
      headband.position.y = 0.08;
      headGroup.add(headband);

      [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), goldEyeMat);
        eye.position.set(side * 0.085, 0.01, 0.21);
        headGroup.add(eye);
      });

      // ===== 雙臂（赤裸健碩臂膀＋燃燒血金罡氣拳套） =====
      const buildArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.48, 1.54, 0);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.38, 8), skinMat);
        upper.position.y = -0.19;
        upper.castShadow = true;
        const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.36, 8), crimsonMat);
        wrap.position.set(0, -0.52, 0.04);
        wrap.castShadow = true;
        const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.175, 0), goldMat);
        fist.position.set(0, -0.74, 0.06);
        const fistAura = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 6, 14), auraMat);
        fistAura.position.set(0, -0.72, 0.06);
        fistAura.rotation.x = Math.PI / 2;
        pivot.add(upper, wrap, fist, fistAura);
        pivot.fistAura = fistAura;
        return pivot;
      };
      this.leftArm = buildArm(-1);
      this.rightArm = buildArm(1);
      body.add(this.leftArm, this.rightArm);

      // ===== 背後霸氣血金體修武環 =====
      this.auraRing = new THREE.Group();
      this.auraRing.position.set(0, 1.38, -0.34);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.03, 8, 28), auraMat);
      const r2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.022, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
      );
      this.auraRing.add(r1, r2);
      body.add(this.auraRing);
    }

    _clearTelegraphs() {
      while (this.telegraphGroup.children.length > 0) {
        this.telegraphGroup.remove(this.telegraphGroup.children[0]);
      }
      this.warnObj = null;
      this.warnFill = null;
    }

    _lerpAngle(a, b, t) {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    }

    _resetLimbs(dt) {
      const k = Math.min(1, dt * 10);
      this.leftLeg.rotation.x *= 1 - k;
      this.rightLeg.rotation.x *= 1 - k;
      this.leftArm.rotation.x *= 1 - k;
      this.leftArm.rotation.z *= 1 - k;
      this.rightArm.rotation.x *= 1 - k;
      this.rightArm.rotation.z *= 1 - k;
      this.body.rotation.x *= 1 - k;
      this.body.rotation.y *= 1 - k;
      this.body.position.y *= 1 - k;
    }

    _pickNextSkill() {
      if (this.skillBag.length === 0) {
        // 混合平 A 罡拳、瞬身背刺、連擊衝刺、裂地大跳
        this.skillBag = ['basic_punch', 'flash_behind', 'combo_dash', 'mega_leap', 'basic_punch'];
        for (let i = this.skillBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.skillBag[i], this.skillBag[j]] = [this.skillBag[j], this.skillBag[i]];
        }
      }
      return this.skillBag.pop();
    }

    update(dt, time, player, game) {
      if (this.dead) return;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;

      // 支援自然之神【吹風】擊退 20 公尺
      this.x += this.knockVx * dt;
      this.z += this.knockVz * dt;
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      this.auraRing.rotation.z = time * 2.2;
      this.leftArm.fistAura.rotation.z = time * 4;
      this.rightArm.fistAura.rotation.z = -time * 4;

      for (const mat of this.bodyMats) {
        mat.emissive.setHex(this.hurtFlash > 0 ? 0xcc2244 : mat === this.bodyMats[2] ? 0x4c0519 : 0x000000);
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      if (!this.engaged && dist < 34) {
        this.engaged = true;
        this.state = 'chase';
        this.actionCooldown = 1.0;
        game.showToast('鬼族第一天驕【霸世】戰意爆發：「能走到大殿前，倒有資格接我一拳！」');
        global.Sound.playBossCharge();
      } else if (this.engaged && this.state === 'chase' && dist > 66) {
        this.engaged = false;
        this.state = 'idle';
        this.castLabel = '';
        this._clearTelegraphs();
      }

      if (!this.engaged) {
        this.castLabel = '';
        this._resetLimbs(dt);
      } else if (this.state === 'chase') {
        this.castLabel = '';
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 8));
        this.actionCooldown -= dt;

        // 體修移速極快！
        if (dist > 3.6) {
          const spd = 7.4;
          this.x += (dx / dist) * spd * dt;
          this.z += (dz / dist) * spd * dt;
          this.walkCycle += dt * 11;
          this.leftLeg.rotation.x = Math.sin(this.walkCycle) * 0.65;
          this.rightLeg.rotation.x = -Math.sin(this.walkCycle) * 0.65;
          this.leftArm.rotation.x = -Math.sin(this.walkCycle) * 0.55;
          this.rightArm.rotation.x = Math.sin(this.walkCycle) * 0.55;
          this.body.rotation.x = 0.12;
        } else {
          this._resetLimbs(dt);
        }

        if (this.actionCooldown <= 0) {
          let next = this._pickNextSkill();
          // 太遠時不要原地揮平 A，優先選瞬身／連擊衝刺／大跳拉近！
          if (next === 'basic_punch' && dist > 9.5) {
            next = Math.random() < 0.5 ? 'flash_behind' : 'combo_dash';
          }
          this._startAction(next, player, game);
        }
      } else if (this.state === 'basic_punch') {
        this._updateBasicPunch(dt, player, game);
      } else if (this.state === 'flash_behind') {
        this._updateFlashBehind(dt, player, game);
      } else if (this.state === 'combo_dash') {
        this._updateComboDash(dt, player, game);
      } else if (this.state === 'mega_leap') {
        this._updateMegaLeap(dt, time, player, game);
      }

      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.mesh.position.set(this.x, this.y + this.jumpY, this.z);
      this.mesh.rotation.y = this.facingYaw;
    }

    _startAction(kind, player, game) {
      this._clearTelegraphs();
      this.state = kind;
      this.punchHitDone = false;

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 1;
      this.punchDirX = dx / dist;
      this.punchDirZ = dz / dist;
      this.facingYaw = Math.atan2(this.punchDirX, this.punchDirZ);

      if (kind === 'basic_punch') {
        this.subState = 'windup';
        this.basicPunchChargeTime = 0.98; // 原 0.48s + 0.5s 蓄力，讓玩家有充裕時間看清並閃避
        this.stateTimer = this.basicPunchChargeTime;
        this.castLabel = '平 A 蓄力：罡拳氣浪 (1.0s)';
        this._createPunchTelegraph();
        global.Sound.playBossCharge();
      } else if (kind === 'flash_behind') {
        this.subState = 'prep';
        this.stateTimer = 0.42;
        this.castLabel = '能力：瞬身背擊!';
        global.Sound.playTeleport();
        game.addFloatingText(this.x, this.y + 3.4, this.z, '【瞬身！】', '#fde047', 19);
      } else if (kind === 'combo_dash') {
        this.subState = 'windup';
        this.stateTimer = 0.85;
        this.dashDirX = this.punchDirX;
        this.dashDirZ = this.punchDirZ;
        this.castLabel = '蓄力：霸世連擊衝刺 (250 傷!)';
        this._createDashTelegraph(22);
        global.Sound.playBossCharge();
        game.addFloatingText(this.x, this.y + 3.4, this.z, '【霸世連擊・衝刺！】', '#f43f5e', 20);
      } else if (kind === 'mega_leap') {
        this.subState = 'charge';
        this.stateTimer = 1.05;
        this.castLabel = '蓄力：裂地大跳 (150 傷!)';
        global.Sound.playBossCharge();
        game.addFloatingText(this.x, this.y + 3.4, this.z, '【裂地大跳！】', '#fb7185', 20);
      }
    }

    // ==================== 1. 平 A：罡拳氣浪（120 傷＋氣浪震飛玩家，蓄力 0.98s 含扇形預警） ====================
    _createPunchTelegraph() {
      this._clearTelegraphs();
      const range = 10.2;
      const halfAngle = Math.acos(0.25); // 對應 dot > 0.25 扇形範圍
      const fanGeo = new THREE.RingGeometry(0.6, range, 28, 1, -halfAngle, halfAngle * 2);
      fanGeo.rotateX(Math.PI / 2);
      fanGeo.rotateY(-Math.PI / 2);

      const fill = new THREE.Mesh(
        fanGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const borderGeo = new THREE.RingGeometry(range - 0.35, range, 28, 1, -halfAngle, halfAngle * 2);
      borderGeo.rotateX(Math.PI / 2);
      borderGeo.rotateY(-Math.PI / 2);
      const border = new THREE.Mesh(
        borderGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      const grp = new THREE.Group();
      grp.add(fill, border);
      grp.position.set(this.x, this.y + 0.16, this.z);
      grp.rotation.y = Math.atan2(this.punchDirX, this.punchDirZ);
      this.telegraphGroup.add(grp);
      this.warnObj = grp;
      this.warnFill = fill;
    }

    _updateBasicPunch(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'windup') {
        const dur = this.basicPunchChargeTime || 0.98;
        const p = 1 - Math.max(0, this.stateTimer / dur);
        this.castLabel = `平 A 蓄力：罡拳氣浪 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        this.rightArm.rotation.x = -2.1 * p;
        this.body.rotation.y = -0.62 * p;
        if (this.warnObj && this.warnFill) {
          this.warnObj.position.set(this.x, this.y + 0.16, this.z);
          this.warnFill.material.opacity = 0.2 + p * 0.42;
        }
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.subState = 'strike';
          this.stateTimer = 0.34;
          this.castLabel = '罡拳氣浪!';
          this._deliverShockwavePunch(player, game, '罡拳氣浪!');
        }
      } else {
        this.rightArm.rotation.x = 1.35;
        this.body.rotation.y = 0.45;
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.actionCooldown = 1.15;
          this.castLabel = '';
        }
      }
    }

    _deliverShockwavePunch(player, game, labelText) {
      global.Sound.playBossSlam();
      global.Sound.playGaleGust();
      game.shakeTime = 0.24;
      game.shakePower = 0.48;

      const fx = this.x + this.punchDirX * 2.2;
      const fz = this.z + this.punchDirZ * 2.2;
      game.vfxEffects.push(new BashiShockwave3D(this.scene, fx, this.y, fz, 0xf43f5e, 9.5));
      for (let i = 0; i < 22; i++) {
        game.spawnParticle(
          fx + (Math.random() - 0.5) * 4,
          this.y + 1.1 + Math.random() * 1.4,
          fz + (Math.random() - 0.5) * 4,
          i % 2 === 0 ? 0xf43f5e : 0xfde047,
          0.26, 0.52
        );
      }

      // 拳傷＋前方 10 公尺氣浪衝擊：不只傷害 120，還會把玩家狠狠震飛！
      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 1;
      const dot = (dx / dist) * this.punchDirX + (dz / dist) * this.punchDirZ;
      if (dist <= 10.2 && (dot > 0.25 || dist < 3.4)) {
        const pushX = (dx / dist) * 42;
        const pushZ = (dz / dist) * 42;
        if (game.damagePlayer(this.baseDamage, pushX, pushZ)) {
          game.addFloatingText(player.x, player.y + 2.6, player.z, `-${this.baseDamage} (${labelText})`, '#fb7185', 20);
        }
      }
    }

    // ==================== 2. 瞬身：瞬間移動到玩家背後打出一拳（120 傷＋震飛） ====================
    _updateFlashBehind(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'prep') {
        this.body.rotation.x = 0.35;
        if (this.stateTimer <= 0) {
          // 留下殘影裂隙，瞬間閃現至玩家正背後 2.6 公尺處！
          game.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, this.x, this.y, this.z, 0xf43f5e));
          const behindX = player.x - Math.sin(player.facingYaw) * 2.6;
          const behindZ = player.z - Math.cos(player.facingYaw) * 2.6;
          this.x = behindX;
          this.z = behindZ;
          this.world.constrainEntity(this, false);
          this.y = this.world.getHeight(this.x, this.z);
          game.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, this.x, this.y, this.z, 0xfde047));
          global.Sound.playTeleport();

          const dx = player.x - this.x;
          const dz = player.z - this.z;
          const d = Math.hypot(dx, dz) || 1;
          this.punchDirX = dx / d;
          this.punchDirZ = dz / d;
          this.facingYaw = Math.atan2(this.punchDirX, this.punchDirZ);

          this.subState = 'back_windup';
          this.backPunchChargeTime = 0.92; // 原 0.42s + 0.5s 蓄力，閃到背後後有充裕時間看清並閃避
          this.stateTimer = this.backPunchChargeTime;
          this.castLabel = '背後瞬身蓄力 (0.9s)';
          this._createPunchTelegraph();
          global.Sound.playBossCharge();
          game.addFloatingText(player.x, player.y + 2.8, player.z, '⚠ 背後瞬身蓄力!', '#fde047', 19);
        }
      } else if (this.subState === 'back_windup') {
        const dur = this.backPunchChargeTime || 0.92;
        const p = 1 - Math.max(0, this.stateTimer / dur);
        this.castLabel = `背後瞬身蓄力 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        this.leftArm.rotation.x = -2.1 * p;
        this.body.rotation.y = 0.62 * p;
        if (this.warnObj && this.warnFill) {
          this.warnObj.position.set(this.x, this.y + 0.16, this.z);
          this.warnFill.material.opacity = 0.22 + p * 0.44;
        }
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.subState = 'recover';
          this.stateTimer = 0.4;
          this.castLabel = '瞬身背拳!';
          this._deliverShockwavePunch(player, game, '瞬身背拳!');
        }
      } else {
        this.leftArm.rotation.x = 1.4;
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.actionCooldown = 1.25;
          this.castLabel = '';
        }
      }
    }

    // ==================== 3. 霸世連擊：衝刺命中後直接進入 3D 連擊動畫（一套 250 傷！） ====================
    _createDashTelegraph(len) {
      const w = 3.8;
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(w, len),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.position.set(0, 0.18, len / 2);
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, len)),
        new THREE.LineBasicMaterial({ color: 0xfde047 })
      );
      border.rotation.x = -Math.PI / 2;
      border.position.set(0, 0.2, len / 2);

      const grp = new THREE.Group();
      grp.add(fill, border);
      grp.position.set(this.x, this.y, this.z);
      grp.rotation.y = Math.atan2(this.dashDirX, this.dashDirZ);
      this.telegraphGroup.add(grp);
      this.warnObj = grp;
    }

    _updateComboDash(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'windup') {
        // 蓄力微瞄準前 0.5s，最後 0.35s 鎖定方向
        if (this.stateTimer > 0.35) {
          const dx = player.x - this.x;
          const dz = player.z - this.z;
          const d = Math.hypot(dx, dz) || 1;
          this.dashDirX = dx / d;
          this.dashDirZ = dz / d;
          this.facingYaw = Math.atan2(this.dashDirX, this.dashDirZ);
          if (this.warnObj) {
            this.warnObj.position.set(this.x, this.y, this.z);
            this.warnObj.rotation.y = this.facingYaw;
          }
        }
        this.body.rotation.x = 0.45;
        this.leftArm.rotation.x = -1.2;
        this.rightArm.rotation.x = -1.2;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.subState = 'dashing';
          this.stateTimer = 0.62;
          this.castLabel = '霸世連擊衝刺中!';
          global.Sound.playDash();
          game.vfxEffects.push(new BashiShockwave3D(this.scene, this.x, this.y, this.z, 0xfde047, 5.5));
        }
      } else if (this.subState === 'dashing') {
        const dashSpd = 35;
        this.x += this.dashDirX * dashSpd * dt;
        this.z += this.dashDirZ * dashSpd * dt;
        this.body.rotation.x = 0.55;
        if (Math.random() < 0.8) game.spawnParticle(this.x, this.y + 1.2, this.z, 0xf43f5e, 0.25, 0.35);

        const hitDist = Math.hypot(player.x - this.x, player.z - this.z);
        if (!this.punchHitDone && hitDist < 2.9 && player.dashTimer <= 0) {
          this.punchHitDone = true;
          this.state = 'chase';
          this.actionCooldown = 2.4;
          this.castLabel = '';
          // 命中玩家！立即進入 3D 實機運鏡連擊處決動畫（一套 250 傷害）！
          if (game.bashiComboCutscene) {
            game.bashiComboCutscene.start(this, this.dashDirX, this.dashDirZ);
          } else {
            game.damagePlayer(this.comboDamage, this.dashDirX * 30, this.dashDirZ * 30);
          }
          return;
        }

        if (this.stateTimer <= 0) {
          this.subState = 'recover';
          this.stateTimer = 0.6;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.actionCooldown = 1.4;
        }
      }
    }

    // ==================== 4. 裂地大跳：躍上高空後重重砸回（150 傷害） ====================
    _createLeapWarning() {
      const r = 7.4;
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.45, r, 40),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.94, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(r, 40),
        new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
      );
      fill.rotation.x = -Math.PI / 2;
      const grp = new THREE.Group();
      grp.add(outer, fill);
      this.telegraphGroup.add(grp);
      this.warnObj = grp;
      this.warnFill = fill;
    }

    _updateMegaLeap(dt, time, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 1.05);
        this.body.position.y = -0.35 * p;
        this.body.rotation.x = 0.32 * p;
        if (this.stateTimer <= 0) {
          this.subState = 'air_track';
          this.stateTimer = 1.15;
          this.body.position.y = 0;
          this.leapTargetX = player.x;
          this.leapTargetZ = player.z;
          this._createLeapWarning();
          global.Sound.playBossSlam();
          game.vfxEffects.push(new BashiShockwave3D(this.scene, this.x, this.y, this.z, 0xfde047, 7.5));
        }
      } else if (this.subState === 'air_track') {
        this.castLabel = '大跳滯空：鎖定砸落!';
        this.jumpY = Math.min(48, this.jumpY + 115 * dt);
        this.leapTargetX = player.x;
        this.leapTargetZ = player.z;
        const gy = this.world.getHeight(this.leapTargetX, this.leapTargetZ);
        if (this.warnObj && this.warnFill) {
          this.warnObj.position.set(this.leapTargetX, gy + 0.16, this.leapTargetZ);
          this.warnFill.scale.setScalar(0.5 + 0.1 * Math.sin(time * 14));
        }
        if (this.stateTimer <= 0) {
          this.subState = 'air_lock';
          this.stateTimer = 0.85;
          this.x = this.leapTargetX;
          this.z = this.leapTargetZ;
        }
      } else if (this.subState === 'air_lock') {
        const p = 1 - Math.max(0, this.stateTimer / 0.85);
        this.castLabel = `裂地大跳墜落 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;
        if (this.warnFill) {
          this.warnFill.scale.setScalar(0.35 + p * 0.65);
          this.warnFill.material.opacity = 0.3 + p * 0.45;
        }
        if (this.stateTimer < 0.22) {
          this.jumpY = Math.max(0, (this.stateTimer / 0.22) * 48);
        }
        if (this.stateTimer <= 0) {
          this.jumpY = 0;
          this._clearTelegraphs();
          global.Sound.playBossSlam();
          game.shakeTime = 0.48;
          game.shakePower = 0.95;
          game.vfxEffects.push(new BashiShockwave3D(this.scene, this.x, this.y, this.z, 0xf43f5e, 14.5));
          for (let i = 0; i < 40; i++) {
            game.spawnParticle(
              this.x + (Math.random() - 0.5) * 9,
              this.y + 0.7 + Math.random() * 2.2,
              this.z + (Math.random() - 0.5) * 9,
              i % 2 === 0 ? 0xf43f5e : 0xfde047,
              0.35, 0.85
            );
          }

          const d = Math.hypot(player.x - this.x, player.z - this.z);
          if (d <= 7.4 + player.radius * 0.5) {
            const nx = (player.x - this.x) / (d || 1);
            const nz = (player.z - this.z) / (d || 1);
            if (game.damagePlayer(this.leapDamage, nx * 32, nz * 32)) {
              game.addFloatingText(player.x, player.y + 2.8, player.z, `-${this.leapDamage} (裂地大跳!)`, '#ef4444', 24);
            }
          }
          this.subState = 'recover';
          this.stateTimer = 0.75;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.actionCooldown = 1.4;
        }
      }
    }

    takeDamage(rawDamage) {
      if (this.dead || this.jumpY > 10) return null;
      if (!this.engaged) {
        this.engaged = true;
        this.state = 'chase';
      }
      this.hp = Math.max(0, this.hp - rawDamage);
      this.hurtFlash = 0.14;
      if (this.hp <= 0) {
        this.dead = true;
        this._clearTelegraphs();
        this.scene.remove(this.mesh);
      }
      return { dmg: rawDamage, isArmored: false };
    }

    resetForRematch() {
      this._clearTelegraphs();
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
      this.actionCooldown = 1.1;
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.set(0, 0, 0);
      this.mesh.visible = true;
      if (!this.mesh.parent) this.scene.add(this.mesh);
    }
  }

  // ==================== 霸世連擊命中觸發：專屬 3D 實機運鏡處決動畫（一套 250 傷害！） ====================
  // 流程：一拳打飛 (-60) → 瞬身到背後一腳踢上高空 (-70) → 凌空重重砸下 (-120) = 共 250 傷害！
  class BashiComboCinematic {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.flags = {};
      this.boss = null;
      this.dirX = 0;
      this.dirZ = 1;
      this.startX = 0;
      this.startZ = 0;
      this.midX = 0;
      this.midZ = 0;
      this.baseY = 0;
      this.pendingDamage = 250;
    }

    isPlaying() {
      return this.active;
    }

    start(boss, dirX, dirZ) {
      const g = this.game;
      const p = g.player;
      this.boss = boss;
      this.active = true;
      this.timer = 0;
      this.flags = {};

      const len = Math.hypot(dirX, dirZ) || 1;
      this.dirX = dirX / len;
      this.dirZ = dirZ / len;
      this.startX = p.x;
      this.startZ = p.z;
      this.midX = p.x + this.dirX * 11;
      this.midZ = p.z + this.dirZ * 11;
      this.baseY = this.world.getHeight(this.startX, this.startZ);
      this.pendingDamage = 250;

      p.knockVx = 0;
      p.knockVz = 0;
      p.dashTimer = 0;

      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.add('hidden'); // 攻擊受擊處決動畫不可跳過！
      g.el.cinemaSceneBadge.textContent = '🔥 霸世絕學 · 連擊處決 (250 傷) 🔥';
      g.el.cinemaSubtitle.textContent = '霸世：「抓住你了——接下我這套連擊！」';
    }

    skip() {
      // Boss 攻擊受擊動畫禁止跳過
      return;
    }

    update(dt, time) {
      if (!this.active || !this.boss) return;
      this.timer += dt;
      const t = this.timer;
      const g = this.game;
      const p = g.player;
      const b = this.boss;
      const cam = g.camera;
      const rightX = -this.dirZ;
      const rightZ = this.dirX;

      if (t < 0.95) {
        // 第 1 段（0~0.95s）：一拳把玩家轟飛！
        const k = t / 0.95;
        if (!this.flags.hit1) {
          this.flags.hit1 = true;
          global.Sound.playBossSlam();
          g.vfxEffects.push(new BashiShockwave3D(this.scene, this.startX, this.baseY, this.startZ, 0xf43f5e, 7.5));
          g.el.cinemaSubtitle.textContent = '霸世一拳轟中胸口，狂暴拳勁將你硬生生打飛！ (-60)';
          this._applyStepDamage(60, '重拳打飛 -60');
        }
        b.x = this.startX - this.dirX * 1.4;
        b.z = this.startZ - this.dirZ * 1.4;
        b.y = this.world.getHeight(b.x, b.z);
        b.mesh.position.set(b.x, b.y, b.z);
        b.mesh.rotation.y = Math.atan2(this.dirX, this.dirZ);
        b.rightArm.rotation.x = 1.5;

        const px = this.startX + this.dirX * (k * 11);
        const pz = this.startZ + this.dirZ * (k * 11);
        const py = this.world.getHeight(px, pz) + Math.sin(k * Math.PI) * 3.8 + 0.8;
        p.x = px; p.z = pz; p.y = py;
        p.mesh.position.set(px, py, pz);
        p.mesh.rotation.x = -k * 1.1;

        cam.position.set(px + rightX * 7.5, py + 2.4, pz + rightZ * 7.5);
        cam.lookAt(px, py + 0.6, pz);
      } else if (t < 1.95) {
        // 第 2 段（0.95~1.95s）：瞬身到玩家背後，一腳把玩家踢上高空！
        const k = (t - 0.95) / 1.0;
        const groundMidY = this.world.getHeight(this.midX, this.midZ);
        if (!this.flags.hit2) {
          this.flags.hit2 = true;
          global.Sound.playTeleport();
          global.Sound.playBossSlam();
          g.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, this.midX + this.dirX * 1.8, groundMidY, this.midZ + this.dirZ * 1.8, 0xfde047));
          g.vfxEffects.push(new BashiShockwave3D(this.scene, this.midX, groundMidY + 1.2, this.midZ, 0xfde047, 8.5));
          g.el.cinemaSubtitle.textContent = '霸世瞬身閃現至你背後，凌厲一腳將你直踢上十餘公尺高空！ (-70)';
          this._applyStepDamage(70, '背後踢飛上天 -70');
        }
        // 霸世站在玩家身後揮腿上踢
        b.x = this.midX + this.dirX * 1.7;
        b.z = this.midZ + this.dirZ * 1.7;
        b.y = groundMidY;
        b.mesh.position.set(b.x, b.y, b.z);
        b.mesh.rotation.y = Math.atan2(-this.dirX, -this.dirZ);
        b.rightLeg.rotation.x = -1.65;

        const rise = 1 - Math.pow(1 - k, 2);
        const py = groundMidY + 1.5 + rise * 15.5;
        p.x = this.midX; p.z = this.midZ; p.y = py;
        p.mesh.position.set(this.midX, py, this.midZ);
        p.mesh.rotation.x = -1.1 - k * 4.2;

        cam.position.set(this.midX + rightX * 11.5, groundMidY + 3.5 + rise * 10, this.midZ + rightZ * 11.5);
        cam.lookAt(this.midX, py, this.midZ);
      } else if (t < 3.15) {
        // 第 3 段（1.95~3.15s）：霸世閃至高空上方，重重將玩家砸回大地！
        const k = (t - 1.95) / 1.2;
        const groundMidY = this.world.getHeight(this.midX, this.midZ);
        if (!this.flags.prepSlam) {
          this.flags.prepSlam = true;
          global.Sound.playTeleport();
          g.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, this.midX, groundMidY + 18, this.midZ, 0xf43f5e));
          g.el.cinemaSubtitle.textContent = '霸世瞬息越至高空之上，雙拳合抱將你重重砸向大地！！ (-120 · 總計 250 傷)';
        }

        const fallP = Math.min(1, k / 0.45);
        const slamEase = fallP * fallP;
        const py = groundMidY + 17 * (1 - slamEase);
        p.x = this.midX; p.z = this.midZ; p.y = py;
        p.mesh.position.set(this.midX, py, this.midZ);
        p.mesh.rotation.x = fallP < 1 ? -5.3 - fallP * 2 : 0;

        b.x = this.midX - this.dirX * 1.2;
        b.z = this.midZ - this.dirZ * 1.2;
        b.y = groundMidY + (1 - slamEase) * 18.5;
        b.mesh.position.set(b.x, b.y, b.z);
        b.leftArm.rotation.x = 1.6;
        b.rightArm.rotation.x = 1.6;

        if (fallP >= 1 && !this.flags.hit3) {
          this.flags.hit3 = true;
          global.Sound.playBossSlam();
          g.vfxEffects.push(new BashiShockwave3D(this.scene, this.midX, groundMidY, this.midZ, 0xf43f5e, 16));
          for (let i = 0; i < 44; i++) {
            g.spawnParticle(
              this.midX + (Math.random() - 0.5) * 8,
              groundMidY + 0.5 + Math.random() * 2.5,
              this.midZ + (Math.random() - 0.5) * 8,
              i % 2 === 0 ? 0xf43f5e : 0xfde047,
              0.38, 0.9
            );
          }
          this._applyStepDamage(120, '凌空重砸 -120');
        }

        const shake = fallP >= 1 && k < 0.78 ? (Math.random() - 0.5) * 1.0 : 0;
        cam.position.set(
          this.midX + rightX * 12 + shake,
          groundMidY + 4.5 + (1 - slamEase) * 11 + shake,
          this.midZ + rightZ * 12
        );
        cam.lookAt(this.midX, py + 0.8, this.midZ);
      } else {
        this._finish();
      }
    }

    _applyStepDamage(amount, label) {
      this.pendingDamage = Math.max(0, this.pendingDamage - amount);
      const g = this.game;
      const p = g.player;
      if (!p.godMode) {
        p.hp = Math.max(0, p.hp - amount);
      }
      g.addFloatingText(p.x, p.y + 2.5, p.z, label, '#ef4444', 22);
    }

    _finish() {
      this.active = false;
      const g = this.game;
      const p = g.player;
      const b = this.boss;

      // 若玩家中途跳過演出，補齊剩餘連擊傷害（確保一套總計 250 傷害）
      if (this.pendingDamage > 0 && !p.godMode) {
        p.hp = Math.max(0, p.hp - this.pendingDamage);
      }
      this.pendingDamage = 0;

      p.mesh.rotation.x = 0;
      this.world.constrainEntity(p, true);
      p.y = this.world.getHeight(p.x, p.z);
      p.mesh.position.set(p.x, p.y, p.z);
      p.dashTimer = 0.45; // 起身短暫保護

      if (b) {
        b.y = this.world.getHeight(b.x, b.z);
        b.jumpY = 0;
        b.mesh.position.set(b.x, b.y, b.z);
        b._resetLimbs(1);
      }

      g.el.cinemaBars.classList.add('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.remove('hidden');
      g.el.hud.classList.remove('hidden');

      if (p.hp <= 0) {
        // 陣亡於中央神印重聚復活（沿用 damagePlayer 機制）
        g.damagePlayer(1, 0, 0);
      } else {
        g.showToast('硬吃霸世整套連擊 (-250 傷)！小心他的衝刺紅線！');
      }
      g._syncHud();
    }
  }

  // ==================== 強闖鬼族領地「一刀一個」→ 宗門大殿【霸世】登場 3D 動畫 ====================
  class SectInvasionCutscene {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.flags = {};
      this.guards = [];
      this.onComplete = null;
      this.bashi = null;
    }

    isPlaying() {
      return this.active;
    }

    start(bashi, onComplete) {
      const g = this.game;
      const p = g.player;
      this.bashi = bashi;
      this.onComplete = onComplete;
      this.active = true;
      this.timer = 0;
      this.flags = {};
      this._clearGuards();

      g.closeModal();
      p.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0 };
      p.knockVx = 0;
      p.knockVz = 0;
      p.x = 0;
      p.z = -940;
      p.y = this.world.getHeight(0, -940);
      p.facingYaw = Math.PI;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.PI;

      // 生成 6 名衝上來攔路的鬼族精銳（即將被玩家一刀一個！）
      const spots = [
        { x: -3.2, z: -960, cutAt: 0.9 },
        { x: 3.4,  z: -975, cutAt: 1.65 },
        { x: -3.0, z: -990, cutAt: 2.4 },
        { x: 3.1,  z: -1006, cutAt: 3.15 },
        { x: -2.8, z: -1022, cutAt: 3.9 },
        { x: 2.8,  z: -1038, cutAt: 4.65 },
      ];
      const cloakMat = new THREE.MeshStandardMaterial({ color: 0x241236, emissive: 0x3b0764, emissiveIntensity: 0.4, roughness: 0.7 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });

      spots.forEach((sp, idx) => {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.75, 8), cloakMat);
        body.position.y = 0.95;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), cloakMat);
        head.position.y = 1.85;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
        eye.position.set(0, 1.85, 0.3);
        grp.add(body, head, eye);
        const gy = this.world.getHeight(sp.x, sp.z);
        grp.position.set(sp.x, gy, sp.z);
        this.scene.add(grp);
        this.guards.push({ mesh: grp, x: sp.x, y: gy, z: sp.z, cutAt: sp.cutAt, dead: false, moveIdx: idx % 3 });
      });

      // 霸世先藏在宗門大殿正門深處（z = -1126）蓄勢待發
      if (this.bashi) {
        this.bashi.resetForRematch();
        this.bashi.x = 0;
        this.bashi.z = -1126;
        this.bashi.y = this.world.getHeight(0, -1126);
        this.bashi.mesh.position.set(0, this.bashi.y, -1126);
        this.bashi.mesh.rotation.y = 0;
        this.bashi.mesh.visible = false;
      }

      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      g.el.cinemaSceneBadge.textContent = '✦ 強闖陰魂鬼族 · 宗門大殿前 ✦';
      g.el.cinemaSubtitle.textContent = '破開鬼門關後，你提劍強闖鬼族領地——沿途攔路的鬼族精銳，皆是一刀一個！';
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

      if (p.haloGroup) p.haloGroup.rotation.z = time * 1.4;

      if (t < 5.6) {
        // 鏡頭 1（0~5.6s）：一路北上殺進鬼族領地，劍光如電、一刀一個！
        const prog = t / 5.6;
        const pz = -940 - prog * 122; // -940 → -1062
        const py = this.world.getHeight(0, pz);
        p.x = Math.sin(t * 2.2) * 1.4;
        p.z = pz;
        p.y = py;
        p.facingYaw = Math.PI;
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.y = Math.PI;

        for (const gd of this.guards) {
          if (gd.dead) continue;
          if (t >= gd.cutAt) {
            gd.dead = true;
            this.scene.remove(gd.mesh);
            const move = global.GameData.COMBO_MOVES[gd.moveIdx];
            const yaw = Math.atan2(gd.x - p.x, gd.z - p.z);
            g.slashes.push(new global.GameEntities3D.SlashEffect3D(this.scene, p.x, p.y, p.z, yaw, move));
            global.Sound.playSlash(gd.moveIdx);
            global.Sound.playKill();
            for (let k = 0; k < 18; k++) {
              g.spawnParticle(gd.x, gd.y + 1.1, gd.z, k % 2 === 0 ? 0xc084fc : 0xfde047, 0.25, 0.55);
            }
          }
        }

        cam.position.set(p.x + 8.5, py + 4.2, pz + 11.5);
        cam.lookAt(0, py + 1.5, pz - 10);
      } else if (t < 9.4) {
        // 鏡頭 2（5.6~9.4s）：逼近宗門大殿，一道狂暴血金人影自大殿飛奔衝出！
        const sub = (t - 5.6) / 3.8;
        p.x = 0;
        p.z = -1062;
        p.y = this.world.getHeight(0, -1062);
        p.mesh.position.set(0, p.y, -1062);

        if (!this.flags.bashiRush) {
          this.flags.bashiRush = true;
          g.el.cinemaSubtitle.textContent = '就在你即將踏入宗門大殿之際，一道狂暴血金身影猛然自大殿內衝了出來！';
          global.Sound.playBossCharge();
          if (this.bashi) this.bashi.mesh.visible = true;
        }

        if (this.bashi) {
          const runP = Math.min(1, sub / 0.58);
          const ease = 1 - Math.pow(1 - runP, 3);
          const bz = -1126 + ease * 38; // 衝到 -1088 急煞落地！
          const by = this.world.getHeight(0, bz) + (runP < 0.72 ? Math.sin((runP / 0.72) * Math.PI) * 5.2 : 0);
          this.bashi.x = 0;
          this.bashi.z = bz;
          this.bashi.y = by;
          this.bashi.mesh.position.set(0, by, bz);
          this.bashi.mesh.rotation.y = 0;
          this.bashi.auraRing.rotation.z = time * 4;

          if (runP >= 1 && !this.flags.bashiLand) {
            this.flags.bashiLand = true;
            global.Sound.playBossSlam();
            g.vfxEffects.push(new BashiShockwave3D(this.scene, 0, by, bz, 0xf43f5e, 14));
            for (let i = 0; i < 36; i++) {
              g.spawnParticle((Math.random() - 0.5) * 7, by + 0.8 + Math.random() * 2, bz + (Math.random() - 0.5) * 7, i % 2 === 0 ? 0xf43f5e : 0xfde047, 0.34, 0.8);
            }
          }
        }

        const shake = this.flags.bashiLand && sub < 0.78 ? (Math.random() - 0.5) * 0.7 : 0;
        cam.position.set(6.5 + shake, p.y + 4.0 + shake, -1054 - sub * 10);
        cam.lookAt(0, p.y + 3.2, -1096);
      } else if (t < 14.0) {
        // 鏡頭 3（9.4~14.0s）：環繞特寫鬼族第一天驕・最強體修【霸世】！
        const sub = (t - 9.4) / 4.6;
        if (!this.flags.introText) {
          this.flags.introText = true;
          g.el.cinemaSubtitle.textContent = '來者正是鬼族第一天驕、鬼族最強的體修——【霸世】！（世界守衛者評價：「我全盛時期也只能跟這畜生五五開。」）';
          if (global.Sound.playStoryPage) global.Sound.playStoryPage(1);
        }
        if (this.bashi) {
          this.bashi.auraRing.rotation.z = time * 3.2;
          const by = this.world.getHeight(0, -1088);
          this.bashi.mesh.position.set(0, by, -1088);
          const ang = -0.65 + sub * 1.45;
          cam.position.set(Math.sin(ang) * 9.5, by + 2.8 + Math.sin(sub * Math.PI) * 0.8, -1088 + Math.cos(ang) * 9.5);
          cam.lookAt(0, by + 2.1, -1088);
        }
      } else {
        this._finish();
      }
    }

    _clearGuards() {
      for (const gd of this.guards) {
        if (gd.mesh && gd.mesh.parent) this.scene.remove(gd.mesh);
      }
      this.guards = [];
    }

    _finish() {
      this.active = false;
      this._clearGuards();
      const g = this.game;
      const p = g.player;
      p.x = 0;
      p.z = -1062;
      p.y = this.world.getHeight(0, -1062);
      p.facingYaw = Math.PI;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.PI;

      if (this.bashi) {
        this.bashi.mesh.visible = true;
        this.bashi.resetForRematch();
        this.bashi.x = 0;
        this.bashi.z = -1088;
        this.bashi.y = this.world.getHeight(0, -1088);
        this.bashi.mesh.position.set(0, this.bashi.y, -1088);
      }

      g.el.cinemaBars.classList.add('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.remove('hidden');
      g.el.hud.classList.remove('hidden');
      g.camYaw = 0;
      g.camLookTarget.set(p.x, p.y + 1.5, p.z);

      const cb = this.onComplete;
      this.onComplete = null;
      if (cb) cb();
    }
  }

  global.BashiShockwave3D = BashiShockwave3D;
  global.BashiBoss3D = BashiBoss3D;
  global.BashiComboCinematic = BashiComboCinematic;
  global.SectInvasionCutscene = SectInvasionCutscene;
})(window);
