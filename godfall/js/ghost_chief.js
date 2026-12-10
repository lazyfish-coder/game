// 終極 BOSS：【陰魂鬼族・族長】＋ 霸世飛進大殿登場動畫 ＋ 陰魂鬼劍 108 連斬動畫 ＋ 大殿卷軸恢復記憶動畫
// 血量：10000｜傷害：150
// 能力：
//   1. 勾魂球：手高高舉起蓄力 2 秒，從四面八方射出勾魂球（按 Shift 衝刺可閃躲）
//   2. 陰魂鬼劍：高速衝刺，撞到玩家進入 3D 動畫連續砍出 108 劍（每劍傷害 2，共 216 傷）
//   3. 陰魂鬼光：蓄力 3 秒，從背後輪盤射出追蹤光束，持續 5 秒，碰到玩家每秒傷害 200
//   4. 鬼地：手碰地蓄力 3 秒，整片地板變黑（暗黑鬼地領域侵蝕）
(function (global) {
  class GhostChiefBoss3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.world = world;
      this.name = '鬼族族長';
      this.tag = '陰魂鬼族 · 終極主宰';
      this.spawnX = x;
      this.spawnZ = z;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;

      // 精準情報數值：血量 10000、基礎傷害 150
      this.radius = 1.85;
      this.maxHp = 10000;
      this.hp = 10000;
      this.baseDamage = 150;
      this.expReward = 600;
      this.dead = false;
      this.engaged = false;
      this.isArmored = false;
      this.armorCycleTimer = 0;

      this.facingYaw = 0;
      this.floatPhase = 0;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;

      // 戰鬥狀態機
      this.state = 'idle'; // 'idle' | 'chase' | 'soul_barrage' | 'ghost_sword' | 'ghost_beam' | 'ghost_ground'
      this.subState = '';
      this.stateTimer = 0;
      this.skillCooldown = 1.6;
      this.skillBag = [];
      this.castLabel = '';

      this.dashDirX = 0;
      this.dashDirZ = 1;
      this.dashHitDone = false;

      // 追蹤光束狀態（陰魂鬼光：每秒 200 傷，持續 5 秒）
      this.beamYaw = 0;
      this.beamTickTimer = 0;
      this.beamMesh = null;

      // 四面八方勾魂球清單與黑化鬼地
      this.soulOrbs = [];
      this.blackGroundMesh = null;
      this.blackGroundTimer = 0;
      this.blackGroundTick = 0;
      this.groundEruptions = [];
      this.groundWarnObj = null;
      this.groundWarnFill = null;

      this.telegraphGroup = new THREE.Group();
      this.scene.add(this.telegraphGroup);
      this.warnObj = null;

      this.bodyMats = [];
      this._buildMesh();
      this.mesh.position.set(this.x, this.y, this.z);
      scene.add(this.mesh);
    }

    _buildMesh() {
      const root = new THREE.Group();
      this.mesh = root;

      const body = new THREE.Group();
      body.scale.setScalar(1.55);
      this.body = body;
      root.add(body);

      const robeMat = new THREE.MeshStandardMaterial({
        color: 0x0f071a,
        emissive: 0x240a42,
        emissiveIntensity: 0.4,
        roughness: 0.6,
        metalness: 0.28,
      });
      const royalMat = new THREE.MeshStandardMaterial({
        color: 0x581c87,
        emissive: 0x3b0764,
        emissiveIntensity: 0.35,
        roughness: 0.48,
        metalness: 0.45,
      });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.85 });
      const glowViolet = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      const glowCrimson = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      this.bodyMats.push(robeMat, royalMat);

      // ===== 帝王鬼袍長身 =====
      const lowerRobe = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.48, 12), robeMat);
      lowerRobe.position.y = 0.78;
      lowerRobe.castShadow = true;
      const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.76, 10), royalMat);
      upperChest.position.y = 1.48;
      upperChest.castShadow = true;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.08, 6, 16), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.82;
      body.add(lowerRobe, upperChest, collar);

      // 雙肩黑曜金棘肩甲
      [-1, 1].forEach((side) => {
        const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), royalMat);
        p.position.set(side * 0.54, 1.72, 0);
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 5), goldMat);
        sp.position.set(side * 0.66, 1.98, 0);
        sp.rotation.z = -side * 0.45;
        body.add(p, sp);
      });

      // ===== 鬼皇冠冕頭顱 =====
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 2.08, 0.04);
      this.headGroup = headGroup;
      body.add(headGroup);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), robeMat);
      headGroup.add(head);
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.14), goldMat);
      mask.position.set(0, -0.02, 0.17);
      headGroup.add(mask);

      // 帝王三叉鬼皇冠
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 16), goldMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = 0.14;
      headGroup.add(crownRing);
      [-0.18, 0, 0.18].forEach((cx, idx) => {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, idx === 1 ? 0.36 : 0.26, 5), idx === 1 ? glowCrimson : goldMat);
        spike.position.set(cx, idx === 1 ? 0.34 : 0.28, 0.06);
        headGroup.add(spike);
      });

      [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), glowCrimson);
        eye.position.set(side * 0.085, 0.02, 0.25);
        headGroup.add(eye);
      });

      // ===== 雙臂＋右手持【陰魂鬼劍】 =====
      const buildArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.56, 1.66, 0);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.72, 8), robeMat);
        sleeve.position.y = -0.34;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowViolet);
        hand.position.y = -0.74;
        pivot.add(sleeve, hand);
        return pivot;
      };
      this.leftArm = buildArm(-1);
      this.rightArm = buildArm(1);

      // 陰魂鬼劍（長柄發光紫紅邪劍）
      const sword = new THREE.Group();
      sword.position.set(0, -0.76, 0.12);
      sword.rotation.x = Math.PI / 2 - 0.15;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6), goldMat);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.08), goldMat);
      guard.position.y = 0.16;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.65, 0.025),
        new THREE.MeshBasicMaterial({ color: 0xe879f9 })
      );
      blade.position.y = 1.02;
      sword.add(hilt, guard, blade);
      this.rightArm.add(sword);
      this.swordMesh = sword;
      body.add(this.leftArm, this.rightArm);

      // ===== 背後巨大的旋轉【陰魂輪盤】（陰魂鬼光發射核心！） =====
      this.wheelGroup = new THREE.Group();
      this.wheelGroup.position.set(0, 1.72, -0.52);
      const outerWheel = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.085, 8, 32), goldMat);
      const innerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 8, 24), glowViolet);
      const wheelCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), glowCrimson);
      this.wheelCore = wheelCore;
      this.wheelGroup.add(outerWheel, innerWheel, wheelCore);

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.75, 0.06), i % 2 === 0 ? goldMat : royalMat);
        spoke.rotation.z = a;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), i % 2 === 0 ? glowCrimson : glowViolet);
        orb.position.set(Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0);
        this.wheelGroup.add(spoke, orb);
      }
      body.add(this.wheelGroup);
    }

    _clearTelegraphs() {
      while (this.telegraphGroup.children.length > 0) {
        this.telegraphGroup.remove(this.telegraphGroup.children[0]);
      }
      this.warnObj = null;
      this.groundWarnObj = null;
      this.groundWarnFill = null;
      if (this.beamMesh) {
        this.scene.remove(this.beamMesh);
        this.beamMesh = null;
      }
    }

    _clearBlackGround() {
      if (this.blackGroundMesh) {
        this.scene.remove(this.blackGroundMesh);
        this.blackGroundMesh = null;
      }
      for (const er of this.groundEruptions) {
        if (er.mesh) this.scene.remove(er.mesh);
      }
      this.groundEruptions = [];
      this.blackGroundTimer = 0;
    }

    _lerpAngle(a, b, t) {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    }

    _resetLimbs(dt) {
      const k = Math.min(1, dt * 8);
      this.leftArm.rotation.x *= 1 - k;
      this.leftArm.rotation.z *= 1 - k;
      this.rightArm.rotation.x *= 1 - k;
      this.rightArm.rotation.z *= 1 - k;
      this.body.rotation.x *= 1 - k;
      this.body.position.y *= 1 - k;
    }

    _pickNextSkill() {
      if (this.skillBag.length === 0) {
        this.skillBag = ['soul_barrage', 'ghost_sword', 'ghost_beam', 'ghost_ground'];
        for (let i = this.skillBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.skillBag[i], this.skillBag[j]] = [this.skillBag[j], this.skillBag[i]];
        }
      }
      return this.skillBag.pop();
    }

    update(dt, time, player, game) {
      if (this.dead) {
        this._updateSoulOrbs(dt, player, game);
        this._updateBlackGround(dt, time, player, game);
        return;
      }

      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      this.floatPhase += dt * 2.6;

      // 支援自然之神【吹風】擊退 20 公尺
      this.x += this.knockVx * dt;
      this.z += this.knockVz * dt;
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      // 背後陰魂輪盤旋轉（施放陰魂鬼光時加速狂轉！）
      const wheelSpd = this.state === 'ghost_beam' ? 7.5 : 1.6;
      this.wheelGroup.rotation.z += dt * wheelSpd;

      for (const mat of this.bodyMats) {
        mat.emissive.setHex(this.hurtFlash > 0 ? 0xbb2266 : mat === this.bodyMats[0] ? 0x240a42 : 0x3b0764);
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      if (!this.engaged && dist < 38) {
        this.engaged = true;
        this.state = 'chase';
        this.skillCooldown = 1.4;
        game.showToast('終極主宰【鬼族族長】降臨：「敢傷我愛徒、闖我大殿——今日便拿你祭旗！」');
        global.Sound.playBossCharge();
      } else if (this.engaged && this.state === 'chase' && dist > 72) {
        this.engaged = false;
        this.state = 'idle';
        this.castLabel = '';
        this._clearTelegraphs();
      }

      if (!this.engaged) {
        this.castLabel = '';
        this.body.position.y = Math.sin(this.floatPhase) * 0.16;
        this._resetLimbs(dt);
      } else if (this.state === 'chase') {
        this.castLabel = '';
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 5));
        this.skillCooldown -= dt;
        this.body.position.y = Math.sin(this.floatPhase) * 0.16;
        this._resetLimbs(dt);

        if (dist > 10) {
          const spd = 5.4;
          this.x += (dx / dist) * spd * dt;
          this.z += (dz / dist) * spd * dt;
        }

        if (this.skillCooldown <= 0) {
          this._startSkill(this._pickNextSkill(), player, game);
        }
      } else if (this.state === 'soul_barrage') {
        this._updateSoulBarrage(dt, player, game);
      } else if (this.state === 'ghost_sword') {
        this._updateGhostSword(dt, player, game);
      } else if (this.state === 'ghost_beam') {
        this._updateGhostBeam(dt, time, player, game);
      } else if (this.state === 'ghost_ground') {
        this._updateGhostGround(dt, time, player, game);
      }

      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.mesh.position.set(this.x, this.y + this.jumpY, this.z);
      this.mesh.rotation.y = this.facingYaw;

      this._updateSoulOrbs(dt, player, game);
      this._updateBlackGround(dt, time, player, game);
    }

    _startSkill(skill, player, game) {
      this._clearTelegraphs();
      this.state = skill;
      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 1;
      this.dashDirX = dx / dist;
      this.dashDirZ = dz / dist;
      this.facingYaw = Math.atan2(this.dashDirX, this.dashDirZ);
      global.Sound.playBossCharge();

      if (skill === 'soul_barrage') {
        // 1. 勾魂球：手高高舉起蓄力 2 秒，四面八方射出勾魂球（按 Shift 衝刺可閃躲）
        this.subState = 'charge';
        this.stateTimer = 2.0;
        this.castLabel = '蓄力：四面八方勾魂球 (2.0s · 按 Shift 閃躲!)';
        game.addFloatingText(this.x, this.y + 5.2, this.z, '【勾魂球・四面八方！】', '#e879f9', 21);
      } else if (skill === 'ghost_sword') {
        // 2. 陰魂鬼劍：高速衝刺，撞到玩家進入 108 劍動畫（每劍 2 傷 = 216 傷）
        this.subState = 'windup';
        this.stateTimer = 0.9;
        this.dashHitDone = false;
        this.castLabel = '蓄力：陰魂鬼劍突襲 (命中砍 108 劍!)';
        this._createSwordDashTelegraph(26);
        game.addFloatingText(this.x, this.y + 5.2, this.z, '【陰魂鬼劍・突襲！】', '#f43f5e', 21);
      } else if (skill === 'ghost_beam') {
        // 3. 陰魂鬼光：蓄力 3 秒，從背後輪盤射出追蹤光束，持續 5 秒（每秒 200 傷）
        this.subState = 'charge';
        this.stateTimer = 3.0;
        this.beamYaw = this.facingYaw;
        this.beamTickTimer = 0;
        this.castLabel = '蓄力：陰魂鬼光 (3.0s · 背後輪盤蓄能!)';
        game.addFloatingText(this.x, this.y + 5.2, this.z, '【陰魂鬼光・輪盤蓄能 (3s)】', '#fb7185', 22);
      } else if (skill === 'ghost_ground') {
        // 4. 鬼地：手碰地蓄力 3 秒，顯示全場預警地板，蓄力結束後整片地板變黑！
        this.subState = 'charge';
        this.stateTimer = 3.0;
        this.castLabel = '蓄力：鬼地降臨 (3.0s · 地板黑化預警!)';
        this._createGroundChargeWarning();
        game.addFloatingText(this.x, this.y + 5.2, this.z, '【鬼地・萬土皆墨 (3s)】', '#c084fc', 22);
      }
    }

    // ==================== 能力 1：勾魂球（手高舉蓄力 2 秒 → 四面八方齊射，按 Shift 可閃躲） ====================
    _updateSoulBarrage(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 2.0);
        this.castLabel = `蓄力：四面八方勾魂球 (${Math.max(0, this.stateTimer).toFixed(1)}s · Shift 可閃)`;
        // 雙手高高舉向天際蓄力！
        this.leftArm.rotation.x = -Math.PI * 0.92 * Math.min(1, p * 1.4);
        this.rightArm.rotation.x = -Math.PI * 0.92 * Math.min(1, p * 1.4);
        this.body.position.y = 0.55 * p;
        if (Math.random() < 0.6) {
          game.spawnParticle(this.x + (Math.random() - 0.5) * 3, this.y + 4.4, this.z + (Math.random() - 0.5) * 3, 0xe879f9, 0.24, 0.45);
        }
        if (this.stateTimer <= 0) {
          this._spawnAllDirectionSoulOrbs(player);
          global.Sound.playSoulOrb();
          this.subState = 'recover';
          this.stateTimer = 0.85;
          this.castLabel = '四面八方勾魂球齊射! (按 Shift 衝刺閃躲)';
          game.showToast('鬼族族長召喚四面八方【勾魂球】！快按 Shift 衝刺閃躲！');
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.9;
          this.castLabel = '';
        }
      }
    }

    _spawnAllDirectionSoulOrbs(player) {
      const count = 16;
      const ringR = 17.5;
      const orbGeo = new THREE.SphereGeometry(0.45, 10, 8);
      const orbMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      const haloGeo = new THREE.SphereGeometry(0.75, 10, 8);
      const haloMat = new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending });

      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const sx = player.x + Math.cos(a) * ringR;
        const sz = player.z + Math.sin(a) * ringR;
        const sy = this.world.getHeight(sx, sz) + 1.25;

        const grp = new THREE.Group();
        grp.add(new THREE.Mesh(orbGeo, orbMat), new THREE.Mesh(haloGeo, haloMat));
        grp.position.set(sx, sy, sz);
        this.scene.add(grp);

        const spd = 14.5;
        this.soulOrbs.push({
          mesh: grp,
          x: sx,
          y: sy,
          z: sz,
          vx: -Math.cos(a) * spd,
          vz: -Math.sin(a) * spd,
          life: 2.6,
        });
      }
    }

    _updateSoulOrbs(dt, player, game) {
      for (let i = this.soulOrbs.length - 1; i >= 0; i--) {
        const o = this.soulOrbs[i];
        o.life -= dt;
        o.x += o.vx * dt;
        o.z += o.vz * dt;
        o.mesh.position.set(o.x, this.world.getHeight(o.x, o.z) + 1.25, o.z);
        o.mesh.rotation.y += dt * 6;

        const dist = Math.hypot(player.x - o.x, player.z - o.z);
        // 按下 Shift 衝刺時（player.dashTimer > 0）完美閃躲勾魂球！
        const hit = dist < 1.35 && player.dashTimer <= 0;
        if (hit || o.life <= 0) {
          this.scene.remove(o.mesh);
          this.soulOrbs.splice(i, 1);
          if (hit) {
            if (game.damagePlayer(Math.round(this.baseDamage * 0.5), o.vx * 0.6, o.vz * 0.6)) {
              player.debuffs.soulDark = Math.max(player.debuffs.soulDark, 3.0);
              game.addFloatingText(player.x, player.y + 2.5, player.z, `-${Math.round(this.baseDamage * 0.5)} (勾魂球!)`, '#e879f9', 18);
              global.Sound.playSoulOrb();
            }
          }
        }
      }
    }

    // ==================== 能力 2：陰魂鬼劍（衝刺撞到玩家 → 進入 3D 動畫連續砍出 108 劍，每劍 2 傷！） ====================
    _createSwordDashTelegraph(len) {
      const w = 3.8;
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(w, len),
        new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.position.set(0, 0.18, len / 2);
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, len)),
        new THREE.LineBasicMaterial({ color: 0xf43f5e })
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

    _updateGhostSword(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'windup') {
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
        this.rightArm.rotation.x = -1.7;
        this.body.rotation.x = 0.35;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.subState = 'dashing';
          this.stateTimer = 0.68;
          this.castLabel = '陰魂鬼劍衝刺中!';
          global.Sound.playDash();
        }
      } else if (this.subState === 'dashing') {
        const spd = 36;
        this.x += this.dashDirX * spd * dt;
        this.z += this.dashDirZ * spd * dt;
        if (Math.random() < 0.85) game.spawnParticle(this.x, this.y + 1.5, this.z, 0xe879f9, 0.26, 0.35);

        const hitDist = Math.hypot(player.x - this.x, player.z - this.z);
        if (!this.dashHitDone && hitDist < 3.0 && player.dashTimer <= 0) {
          this.dashHitDone = true;
          this.state = 'chase';
          this.skillCooldown = 2.6;
          this.castLabel = '';
          // 撞到玩家！立刻進入【陰魂鬼劍・108 連斬】專屬 3D 動畫（108 劍 × 每劍 2 傷 = 216 傷）！
          if (game.ghostSword108Cutscene) {
            game.ghostSword108Cutscene.start(this);
          } else {
            game.damagePlayer(216, this.dashDirX * 20, this.dashDirZ * 20);
          }
          return;
        }
        if (this.stateTimer <= 0) {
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

    // ==================== 能力 3：陰魂鬼光（蓄力 3 秒 → 背後輪盤射出追蹤光束，持續 5 秒，每秒 200 傷！） ====================
    _createBeamMesh(isPreview) {
      if (this.beamMesh) this.scene.remove(this.beamMesh);
      const len = 42;
      const radius = isPreview ? 0.16 : 1.15;
      const geo = new THREE.CylinderGeometry(radius, radius * 1.15, len, 14, 1, true);
      geo.rotateX(Math.PI / 2);
      geo.translate(0, 0, len / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: isPreview ? 0xfde047 : 0xf43f5e,
        transparent: true,
        opacity: isPreview ? 0.55 : 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const grp = new THREE.Group();
      const outer = new THREE.Mesh(geo, mat);
      grp.add(outer);
      if (!isPreview) {
        const coreGeo = new THREE.CylinderGeometry(0.45, 0.52, len, 10, 1, true);
        coreGeo.rotateX(Math.PI / 2);
        coreGeo.translate(0, 0, len / 2);
        const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending }));
        grp.add(core);
      }
      this.beamMesh = grp;
      this.scene.add(grp);
    }

    _updateGhostBeam(dt, time, player, game) {
      this.stateTimer -= dt;
      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const targetYaw = Math.atan2(dx, dz);

      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 3.0);
        this.castLabel = `蓄力：陰魂鬼光 (${Math.max(0, this.stateTimer).toFixed(1)}s · 背後輪盤蓄能)`;
        this.beamYaw = this._lerpAngle(this.beamYaw, targetYaw, Math.min(1, dt * 3.5));
        this.facingYaw = this.beamYaw;
        if (!this.beamMesh) this._createBeamMesh(true);
        if (this.beamMesh) {
          this.beamMesh.position.set(this.x, this.y + 2.65, this.z);
          this.beamMesh.rotation.y = this.beamYaw;
        }
        this.wheelCore.scale.setScalar(1 + p * 1.4);
        if (this.stateTimer <= 0) {
          this.subState = 'firing';
          this.stateTimer = 5.0; // 持續整整 5 秒！
          this.beamTickTimer = 0;
          this._createBeamMesh(false);
          global.Sound.playBossSlam();
          game.showToast('【陰魂鬼光】自背後輪盤爆發！快走位閃避追蹤光束（每秒 200 傷，持續 5 秒）！');
        }
      } else if (this.subState === 'firing') {
        this.castLabel = `陰魂鬼光追蹤射擊 (${Math.max(0, this.stateTimer).toFixed(1)}s · 200/s)`;
        // 追蹤速度上限與玩家目前跑步移速一致（v_beam = ω * r = playerMoveSpeed）
        let diff = targetYaw - this.beamYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const playerRunSpeed = player.getMoveSpeed ? player.getMoveSpeed() : (player.baseMoveSpeed || 8.6);
        const distToPlayer = Math.max(4.0, Math.hypot(dx, dz));
        const maxTurn = (playerRunSpeed / distToPlayer) * dt;
        this.beamYaw += Math.max(-maxTurn, Math.min(maxTurn, diff));
        this.facingYaw = this.beamYaw;

        if (this.beamMesh) {
          this.beamMesh.position.set(this.x, this.y + 2.65, this.z);
          this.beamMesh.rotation.y = this.beamYaw;
          const pulse = 1 + Math.sin(time * 28) * 0.14;
          this.beamMesh.scale.set(pulse, pulse, 1);
        }

        // 精準點到線段距離判定：碰到玩家每秒造成 200 傷害（每 0.25 秒跳 50 傷 = 200/s）
        const bx = Math.sin(this.beamYaw);
        const bz = Math.cos(this.beamYaw);
        const relX = player.x - this.x;
        const relZ = player.z - this.z;
        const proj = relX * bx + relZ * bz;
        if (proj > 0 && proj < 42) {
          const perp = Math.abs(relX * bz - relZ * bx);
          if (perp < 1.65 && player.dashTimer <= 0) {
            this.beamTickTimer -= dt;
            if (this.beamTickTimer <= 0) {
              this.beamTickTimer += 0.25; // 50 * 4 = 精準 200 傷害／秒！
              if (game.damagePlayer(50, bx * 6, bz * 6)) {
                game.addFloatingText(player.x, player.y + 2.6, player.z, '-50 (鬼光灼燒 200/s)', '#f43f5e', 18);
              }
            }
          }
        }

        if (this.stateTimer <= 0) {
          this.wheelCore.scale.setScalar(1);
          this._clearTelegraphs();
          this.state = 'chase';
          this.skillCooldown = 2.2;
          this.castLabel = '';
        }
      }
    }

    // ==================== 能力 4：鬼地（手碰地蓄力 3 秒含預警 → 整片地板變黑＋每次地爆前皆顯示腳底預警圈！） ====================
    _createGroundChargeWarning() {
      const r = 48;
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.85, r, 56),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
      );
      outer.rotation.x = -Math.PI / 2;
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(r, 56),
        new THREE.MeshBasicMaterial({ color: 0x9333ea, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.scale.setScalar(0.08);
      const grp = new THREE.Group();
      grp.add(outer, fill);
      grp.position.set(this.x, this.world.getHeight(this.x, this.z) + 0.16, this.z);
      this.telegraphGroup.add(grp);
      this.groundWarnObj = grp;
      this.groundWarnFill = fill;
    }

    _updateGhostGround(dt, time, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 3.0);
        this.castLabel = `蓄力：鬼地降臨 (${Math.max(0, this.stateTimer).toFixed(1)}s · 地板預警中)`;
        // 俯身單手按地蓄力！
        this.body.position.y = -0.58 * Math.min(1, p * 1.4);
        this.body.rotation.x = 0.55 * Math.min(1, p * 1.4);
        this.leftArm.rotation.x = 0.95;
        this.rightArm.rotation.x = 0.95;
        if (this.groundWarnFill) {
          this.groundWarnFill.scale.setScalar(0.08 + p * 0.92);
          this.groundWarnFill.material.opacity = 0.18 + p * 0.36;
        }
        if (Math.random() < 0.7) {
          game.spawnParticle(this.x + (Math.random() - 0.5) * 14 * p, this.y + 0.35, this.z + (Math.random() - 0.5) * 14 * p, 0x1e0836, 0.4, 0.7);
        }
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this._activateBlackGround(game);
          this.subState = 'recover';
          this.stateTimer = 0.8;
          this.castLabel = '鬼地降臨：整片地板變黑!';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 2.4;
          this.castLabel = '';
        }
      }
    }

    _activateBlackGround(game) {
      this._clearBlackGround();
      global.Sound.playBossSlam();
      game.shakeTime = 0.55;
      game.shakePower = 0.85;

      const grp = new THREE.Group();
      const gy = this.world.getHeight(this.x, this.z);
      grp.position.set(this.x, gy + 0.14, this.z);

      // 整片地板瞬間變黑（直徑 96 公尺的漆黑鬼地領域！加 polygonOffset 防止遠景 Z-fighting 閃爍）
      const blackDisc = new THREE.Mesh(
        new THREE.CircleGeometry(48, 48),
        new THREE.MeshBasicMaterial({
          color: 0x050208,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      blackDisc.rotation.x = -Math.PI / 2;

      const cursedRing = new THREE.Mesh(
        new THREE.RingGeometry(46.5, 48.2, 48),
        new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
      );
      cursedRing.rotation.x = -Math.PI / 2;
      cursedRing.position.y = 0.04;

      grp.add(blackDisc, cursedRing);
      this.blackGroundMesh = grp;
      this.blackGroundTimer = 8.0;
      this.blackGroundTick = 1.0;
      this.scene.add(grp);

      game.showToast('【鬼地】降臨！整片地板徹底變黑，暗影死氣不斷自腳底湧出！');
      for (let i = 0; i < 45; i++) {
        game.spawnParticle(
          this.x + (Math.random() - 0.5) * 44,
          gy + 0.4 + Math.random() * 1.5,
          this.z + (Math.random() - 0.5) * 44,
          i % 2 === 0 ? 0x11051f : 0x9333ea,
          0.45, 1.0
        );
      }
    }

    _spawnGroundEruptionWarn(tx, tz) {
      const r = 4.2;
      const gy = this.world.getHeight(tx, tz);
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.32, r, 32),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })
      );
      outer.rotation.x = -Math.PI / 2;
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(r, 32),
        new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.scale.setScalar(0.15);
      const grp = new THREE.Group();
      grp.add(outer, fill);
      grp.position.set(tx, gy + 0.22, tz);
      this.scene.add(grp);

      this.groundEruptions.push({
        mesh: grp,
        fill,
        x: tx,
        z: tz,
        y: gy,
        radius: r,
        timer: 0.85,     // 攻擊前 0.85 秒清晰紅圈預警！
        maxTimer: 0.85,
      });
    }

    _updateBlackGround(dt, time, player, game) {
      // 更新進行中的鬼地腳底預警地爆（即使黑地剛消失也把已出的預警結算完）
      for (let i = this.groundEruptions.length - 1; i >= 0; i--) {
        const er = this.groundEruptions[i];
        er.timer -= dt;
        const p = 1 - Math.max(0, er.timer / er.maxTimer);
        er.fill.scale.setScalar(0.15 + p * 0.85);
        er.fill.material.opacity = 0.22 + p * 0.48;

        if (er.timer <= 0) {
          this.scene.remove(er.mesh);
          this.groundEruptions.splice(i, 1);
          global.Sound.playBossSlam();
          for (let k = 0; k < 16; k++) {
            game.spawnParticle(
              er.x + (Math.random() - 0.5) * 4.5,
              er.y + 0.6 + Math.random() * 2.2,
              er.z + (Math.random() - 0.5) * 4.5,
              k % 2 === 0 ? 0xa855f7 : 0xf43f5e,
              0.32, 0.65
            );
          }
          const distP = Math.hypot(player.x - er.x, player.z - er.z);
          if (distP <= er.radius + player.radius * 0.4 && player.dashTimer <= 0) {
            if (game.damagePlayer(45, 0, 0)) {
              player.debuffs.slow = Math.max(player.debuffs.slow, 1.0);
              game.addFloatingText(player.x, player.y + 2.4, player.z, '-45 (鬼地噴發!)', '#e879f9', 18);
            }
          }
        }
      }

      if (!this.blackGroundMesh || this.blackGroundTimer <= 0) return;
      this.blackGroundTimer -= dt;
      if (this.blackGroundTimer <= 0) {
        this._clearBlackGround();
        return;
      }

      const d = Math.hypot(player.x - this.blackGroundMesh.position.x, player.z - this.blackGroundMesh.position.z);
      if (d <= 48) {
        this.blackGroundTick -= dt;
        if (this.blackGroundTick <= 0) {
          this.blackGroundTick = 1.45;
          // 每次鬼地攻擊前先在玩家腳底鎖定出現 0.85 秒紅圈預警，走位即可閃避！
          this._spawnGroundEruptionWarn(player.x, player.z);
        }
      }
    }

    takeDamage(rawDamage, keepMeshForCutscene) {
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
        this._clearBlackGround();
        for (const o of this.soulOrbs) this.scene.remove(o.mesh);
        this.soulOrbs = [];
        if (!keepMeshForCutscene) {
          this.scene.remove(this.mesh);
        }
      }
      return { dmg: rawDamage, isArmored: false };
    }

    resetForRematch() {
      this._clearTelegraphs();
      this._clearBlackGround();
      for (const o of this.soulOrbs) this.scene.remove(o.mesh);
      this.soulOrbs = [];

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
      this.wheelCore.scale.setScalar(1);
      this.body.position.set(0, 0, 0);
      this.body.rotation.set(0, 0, 0);
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.visible = true;
      if (!this.mesh.parent) this.scene.add(this.mesh);
    }
  }

  // ==================== 能力 2 命中專屬動畫：【陰魂鬼劍・108 連斬】（每劍 2 傷 = 216 傷！） ====================
  class GhostSword108Cinematic {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.duration = 3.2;
      this.slashesDone = 0;
      this.totalSlashes = 108;
      this.dmgPerSlash = 2;
      this.boss = null;
      this.cx = 0;
      this.cy = 0;
      this.cz = 0;
    }

    isPlaying() {
      return this.active;
    }

    start(boss) {
      const g = this.game;
      const p = g.player;
      this.boss = boss;
      this.active = true;
      this.timer = 0;
      this.slashesDone = 0;
      this.cx = p.x;
      this.cz = p.z;
      this.cy = this.world.getHeight(this.cx, this.cz);

      p.knockVx = 0;
      p.knockVz = 0;
      p.dashTimer = 0;

      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.add('hidden'); // 108 劍受擊動畫不可跳過！
      g.el.cinemaSceneBadge.textContent = '⚔ 鬼族族長絕學 · 陰魂鬼劍 108 連斬 ⚔';
      g.el.cinemaSubtitle.textContent = '陰魂鬼劍命中！無數紫黑劍影將你團團圍困——連斬開始！';
    }

    skip() {
      // Boss 攻擊受擊動畫禁止跳過
      return;
    }

    update(dt, time) {
      if (!this.active || !this.boss) return;
      this.timer += dt;
      const g = this.game;
      const p = g.player;
      const b = this.boss;
      const cam = g.camera;

      const prog = Math.min(1, this.timer / 2.75);
      const targetCount = Math.min(this.totalSlashes, Math.floor(prog * this.totalSlashes));

      if (targetCount > this.slashesDone) {
        const delta = targetCount - this.slashesDone;
        this.slashesDone = targetCount;
        const dmg = delta * this.dmgPerSlash;
        if (!p.godMode) p.hp = Math.max(0, p.hp - dmg);

        // 每次遞增都閃現鬼族族長高速繞身斬擊＋紫金劍光弧！
        const ang = (this.slashesDone * 1.17) % (Math.PI * 2);
        b.x = this.cx + Math.cos(ang) * 2.6;
        b.z = this.cz + Math.sin(ang) * 2.6;
        b.y = this.cy;
        b.mesh.position.set(b.x, b.y, b.z);
        b.mesh.rotation.y = Math.atan2(this.cx - b.x, this.cz - b.z);
        b.rightArm.rotation.x = Math.sin(this.slashesDone * 2.3) * 1.8;

        const move = global.GameData.COMBO_MOVES[this.slashesDone % 3];
        g.slashes.push(new global.GameEntities3D.SlashEffect3D(this.scene, b.x, b.y, b.z, b.mesh.rotation.y, move));
        if (this.slashesDone % 4 === 0) global.Sound.playSlash(this.slashesDone % 3);
        for (let k = 0; k < 3; k++) {
          g.spawnParticle(this.cx + (Math.random() - 0.5) * 2.4, this.cy + 0.8 + Math.random() * 1.5, this.cz + (Math.random() - 0.5) * 2.4, k % 2 === 0 ? 0xe879f9 : 0xf43f5e, 0.22, 0.3);
        }

        g.el.cinemaSubtitle.textContent = `【陰魂鬼劍】連續斬擊中——第 ${this.slashesDone} / 108 劍！（每劍 2 傷 · 累計 -${this.slashesDone * 2}）`;
      }

      // 攝影機緊貼高速環繞，營造 108 劍窒息快感
      const camAng = time * 2.6;
      const shake = prog < 1 ? (Math.random() - 0.5) * 0.35 : 0;
      cam.position.set(this.cx + Math.sin(camAng) * 8.2 + shake, this.cy + 3.2 + shake, this.cz + Math.cos(camAng) * 8.2);
      cam.lookAt(this.cx, this.cy + 1.4, this.cz);

      if (this.timer >= this.duration) {
        this._finish();
      }
    }

    _finish() {
      this.active = false;
      const g = this.game;
      const p = g.player;
      const rem = (this.totalSlashes - this.slashesDone) * this.dmgPerSlash;
      if (rem > 0 && !p.godMode) {
        p.hp = Math.max(0, p.hp - rem);
      }
      this.slashesDone = this.totalSlashes;
      p.dashTimer = 0.5;

      g.el.cinemaBars.classList.add('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.remove('hidden');
      g.el.hud.classList.remove('hidden');

      if (p.hp <= 0) {
        g.damagePlayer(1, 0, 0);
      } else {
        g.showToast('硬吃【陰魂鬼劍】108 連斬 (-216 傷)！注意閃躲族長的突襲紅線！');
      }
      g._syncHud();
    }
  }

  // ==================== 鬼族族長登場 3D 動畫（霸世往後飛進大殿 → 怒吼 → 族長猛然瞬現面前） ====================
  class ChiefIntroCutscene {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.flags = {};
      this.bashi = null;
      this.chief = null;
      this.onComplete = null;
    }

    isPlaying() {
      return this.active;
    }

    start(bashi, chief, onComplete) {
      const g = this.game;
      const p = g.player;
      this.bashi = bashi;
      this.chief = chief;
      this.onComplete = onComplete;
      this.active = true;
      this.timer = 0;
      this.flags = {};

      g.closeModal();
      p.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0 };
      p.x = 0;
      p.z = -1072;
      p.y = this.world.getHeight(0, -1072);
      p.facingYaw = Math.PI;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.PI;

      if (this.bashi) {
        this.bashi.mesh.visible = true;
        if (!this.bashi.mesh.parent) this.scene.add(this.bashi.mesh);
        this.bashi.x = 0;
        this.bashi.z = -1085;
        this.bashi.y = this.world.getHeight(0, -1085);
        this.bashi.mesh.position.set(0, this.bashi.y, -1085);
      }
      if (this.chief) {
        this.chief.resetForRematch();
        this.chief.mesh.visible = false;
      }

      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      g.el.cinemaSceneBadge.textContent = '✦ 宗門大殿 · 鬼族族長降臨 ✦';
      g.el.cinemaSubtitle.textContent = '伴隨最後一記重斬，鬼族第一天驕【霸世】如斷線風箏般往後倒飛出去，直直撞進宗門大殿！';
      global.Sound.playBossSlam();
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

      if (t < 3.2) {
        // 鏡頭 1（0~3.2s）：霸世翻滾倒飛進宗門大殿！
        const k = Math.min(1, t / 2.2);
        if (this.bashi) {
          const bz = -1085 - k * 58; // -1085 → -1143（撞進大殿殿門！）
          const by = this.world.getHeight(0, bz) + Math.sin(k * Math.PI) * 9.5 + 1.2;
          this.bashi.mesh.position.set(0, by, bz);
          this.bashi.mesh.rotation.x = -k * 7.5;
          if (k >= 1 && !this.flags.crash) {
            this.flags.crash = true;
            this.bashi.mesh.visible = false;
            global.Sound.playBossSlam();
            for (let i = 0; i < 42; i++) {
              g.spawnParticle((Math.random() - 0.5) * 10, by + Math.random() * 4, -1140, i % 2 === 0 ? 0xf43f5e : 0x581c87, 0.42, 1.0);
            }
          }
        }
        cam.position.set(11, p.y + 5.5, -1068 - k * 24);
        cam.lookAt(0, p.y + 7.0, -1142);
      } else if (t < 6.4) {
        // 鏡頭 2（3.2~6.4s）：大殿內傳來一聲震天動地的怒吼！
        const sub = (t - 3.2) / 3.2;
        if (!this.flags.roar) {
          this.flags.roar = true;
          g.el.cinemaSubtitle.textContent = '大殿深處驟然傳來一聲震碎蒼穹的怒吼：「何方狂徒，敢闖我陰魂鬼族大殿——！！」';
          global.Sound.playElderRoar ? global.Sound.playElderRoar() : global.Sound.playBossSlam();
          if (global.BashiShockwave3D) {
            g.vfxEffects.push(new global.BashiShockwave3D(this.scene, 0, p.y + 6, -1138, 0xa855f7, 26));
          }
        }
        const shake = sub < 0.72 ? (Math.random() - 0.5) * 1.15 : 0;
        cam.position.set(shake, p.y + 6.5 + shake, -1096);
        cam.lookAt(0, p.y + 9.0, -1148);
      } else if (t < 9.6) {
        // 鏡頭 3（6.4~9.6s）：一個身影猛然瞬現出現在玩家正面前！
        const sub = (t - 6.4) / 3.2;
        if (!this.flags.appear) {
          this.flags.appear = true;
          global.Sound.playTeleport();
          global.Sound.playBossSlam();
          g.el.cinemaSubtitle.textContent = '一道漆黑紫電閃落——一個背負陰魂輪盤的恐怖身影，猛然出現在你的面前！【鬼族族長】現身！';
          if (this.chief) {
            this.chief.mesh.visible = true;
            this.chief.x = 0;
            this.chief.z = -1082; // 猛然貼近出現在玩家（-1072）面前！
            this.chief.y = this.world.getHeight(0, -1082);
            this.chief.mesh.position.set(0, this.chief.y, -1082);
            this.chief.mesh.rotation.y = 0;
          }
          g.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, 0, p.y, -1082, 0xe879f9));
          if (global.BashiShockwave3D) {
            g.vfxEffects.push(new global.BashiShockwave3D(this.scene, 0, p.y, -1082, 0xe879f9, 14));
          }
        }
        if (this.chief) {
          this.chief.wheelGroup.rotation.z = time * 3.8;
        }
        const shake = sub < 0.25 ? (Math.random() - 0.5) * 0.75 : 0;
        cam.position.set(5.5 - sub * 3.0 + shake, p.y + 3.2 + sub * 1.2 + shake, -1066 - sub * 3);
        cam.lookAt(0, p.y + 2.8, -1082);
      } else {
        this._finish();
      }
    }

    _finish() {
      this.active = false;
      if (this.bashi) {
        this.bashi.dead = true;
        this.bashi._clearTelegraphs();
        this.bashi.mesh.rotation.x = 0;
        this.bashi.mesh.visible = false;
        if (this.bashi.mesh.parent) this.scene.remove(this.bashi.mesh);
      }
      if (this.chief) {
        this.chief.mesh.visible = true;
        this.chief.x = 0;
        this.chief.z = -1084;
        this.chief.y = this.world.getHeight(0, -1084);
        this.chief.mesh.position.set(0, this.chief.y, -1084);
        this.chief.engaged = true;
        this.chief.state = 'chase';
      }
      const g = this.game;
      g.el.cinemaBars.classList.add('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.remove('hidden');
      g.el.hud.classList.remove('hidden');
      g.camYaw = 0;
      g.camLookTarget.set(g.player.x, g.player.y + 1.5, g.player.z);

      const cb = this.onComplete;
      this.onComplete = null;
      if (cb) cb();
    }
  }

  // ==================== 擊敗鬼族族長後 3D 動畫（走進大殿 → 殿內激戰聲 → 持創世者卷軸走出 → 覺醒【空間之手】！） ====================
  class ChiefVictoryCutscene {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.flags = {};
      this.scrollMesh = null;
      this.onComplete = null;
    }

    isPlaying() {
      return this.active;
    }

    start(onComplete) {
      const g = this.game;
      const p = g.player;
      this.onComplete = onComplete;
      this.active = true;
      this.timer = 0;
      this.flags = {};

      g.closeModal();
      p.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0 };
      p.x = 0;
      p.z = -1112;
      p.y = this.world.getHeight(0, -1112);
      p.facingYaw = Math.PI;
      p.mesh.visible = true;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.PI;

      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      g.el.cinemaSceneBadge.textContent = '✦ 陰魂宗門大殿 · 創世者的遺卷 ✦';
      g.el.cinemaSubtitle.textContent = '鬼族族長伏誅！你提劍邁步，獨自走進幽深陰森的陰魂宗門大殿……';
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

      if (t < 3.4) {
        // 鏡頭 1（0~3.4s）：玩家昂首走進宗門大殿正門
        const k = t / 3.4;
        const pz = -1112 - k * 32; // -1112 → -1144（走入大殿內部）
        const py = this.world.getHeight(0, pz) + (pz < -1135 ? 2.4 : 0);
        p.x = 0; p.z = pz; p.y = py;
        p.mesh.position.set(0, py, pz);
        p.mesh.rotation.y = Math.PI;
        p.mesh.visible = k < 0.92;

        cam.position.set(8.5, py + 4.5, -1104 - k * 14);
        cam.lookAt(0, py + 4.0, -1146);
      } else if (t < 7.6) {
        // 鏡頭 2（3.4~7.6s）：鏡頭停在大殿外，殿內傳來一陣陣激烈打鬥聲響與爆閃光柱！
        const sub = (t - 3.4) / 4.2;
        p.mesh.visible = false;
        if (!this.flags.fightText) {
          this.flags.fightText = true;
          g.el.cinemaSubtitle.textContent = '轟——！鏘鏘鏘！大殿深處傳來一陣陣震耳欲聾的激烈打鬥與劍氣轟鳴聲！';
        }
        // 節奏性爆發劍聲、震擊與殿門光閃
        const beat = Math.floor(sub * 7);
        if (beat > (this.flags.lastBeat || -1)) {
          this.flags.lastBeat = beat;
          global.Sound.playSlash(beat % 3);
          if (beat % 2 === 1) global.Sound.playBossSlam();
          for (let k = 0; k < 18; k++) {
            g.spawnParticle((Math.random() - 0.5) * 9, 8 + Math.random() * 5, -1141, k % 2 === 0 ? 0xfde047 : 0x38bdf8, 0.36, 0.65);
          }
        }
        const shake = (Math.random() - 0.5) * 0.65;
        cam.position.set(shake, 11 + shake, -1104);
        cam.lookAt(0, 10, -1148);
      } else if (t < 14.5) {
        // 鏡頭 3（7.6~14.5s）：玩家手持發光的《創世者卷軸》走出大殿，讀完恢復記憶、覺醒【空間之手】！
        const sub = (t - 7.6) / 6.9;
        p.mesh.visible = true;
        const walkK = Math.min(1, sub / 0.35);
        const pz = -1140 + walkK * 24; // 走出到 -1116
        const py = this.world.getHeight(0, pz);
        p.x = 0; p.z = pz; p.y = py;
        p.mesh.position.set(0, py, pz);
        p.mesh.rotation.y = 0; // 面朝外方鏡頭

        if (!this.flags.emerge) {
          this.flags.emerge = true;
          this._spawnCreatorScroll(0, py + 1.6, pz + 0.9);
          g.el.cinemaSubtitle.textContent = '片刻後，你安然走出大殿，手中緊握著一本泛著太古星輝的卷軸——上面記載的，竟是「創世者」（也就是你自己）的記憶！';
          if (global.Sound.playStoryPage) global.Sound.playStoryPage(0);
        }

        if (this.scrollMesh) {
          this.scrollMesh.position.set(0, py + 1.65 + Math.sin(time * 3) * 0.14, pz + 1.0);
          this.scrollMesh.rotation.y = time * 1.4;
        }

        if (sub >= 0.48 && !this.flags.memoryAwake) {
          this.flags.memoryAwake = true;
          p.setFullPowerMode(true);
          global.Sound.playLevelUp();
          global.Sound.playTeleport();
          g.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, 0, py, pz, 0x38bdf8));
          g.el.cinemaSubtitle.textContent = '看完卷軸的瞬間，塵封的記憶湧入腦海！空間法則覺醒全新用法——長按 R 施展【空間之手】可直接將敵人舉到半空中！';
          for (let k = 0; k < 48; k++) {
            g.spawnParticle((Math.random() - 0.5) * 4, py + 1.5 + Math.random() * 2.5, pz + (Math.random() - 0.5) * 4, k % 2 === 0 ? 0x38bdf8 : 0xfde047, 0.28, 1.0);
          }
        }

        const ang = -0.35 + sub * 0.7;
        cam.position.set(Math.sin(ang) * 7.5, py + 2.8, pz + Math.cos(ang) * 7.5);
        cam.lookAt(0, py + 1.6, pz);
      } else {
        this._finish();
      }
    }

    _spawnCreatorScroll(x, y, z) {
      const grp = new THREE.Group();
      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.62, 0.06),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
      );
      const rollerMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.8 });
      [-0.5, 0.5].forEach((rx) => {
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 10), rollerMat);
        roll.position.x = rx;
        grp.add(roll);
      });
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.04, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      grp.add(paper, halo);
      grp.position.set(x, y, z);
      this.scrollMesh = grp;
      this.scene.add(grp);
    }

    _finish() {
      this.active = false;
      if (this.scrollMesh) {
        this.scene.remove(this.scrollMesh);
        this.scrollMesh = null;
      }
      const g = this.game;
      const p = g.player;
      p.mesh.visible = true;
      p.setFullPowerMode(false);
      p.x = 0;
      p.z = -1112;
      p.y = this.world.getHeight(0, -1112);
      p.facingYaw = Math.PI;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.PI;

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

  global.GhostChiefBoss3D = GhostChiefBoss3D;
  global.GhostSword108Cinematic = GhostSword108Cinematic;
  global.ChiefIntroCutscene = ChiefIntroCutscene;
  global.ChiefVictoryCutscene = ChiefVictoryCutscene;
})(window);
