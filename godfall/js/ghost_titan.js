// 陰魂鬼域・守門人 BOSS：【鬼族泰坦】
// 血量：6666｜攻擊力：70｜攻擊方式：揮拳（每 5 秒打一次，每次打之前要先蓄力 3 秒！）
// 世界守衛者評價：「這傢伙弱的要命」
(function (global) {
  class GhostTitanBoss3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.world = world;
      this.name = '鬼族泰坦';
      this.tag = '鬼域守門人';
      this.spawnX = x;
      this.spawnZ = z;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;

      // 精準依照設定：血量 6666、攻擊力 70、每 5 秒打一次（打前蓄力 3 秒）
      this.radius = 3.1;
      this.maxHp = 6666;
      this.hp = 6666;
      this.baseDamage = 70;
      this.expReward = 120;
      this.dead = false;
      this.engaged = false;

      // 沒有硬化護盾（畢竟世界守衛者評價：這傢伙弱的要命）
      this.isArmored = false;
      this.armorCycleTimer = 0;

      this.facingYaw = 0;
      this.walkCycle = 0;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;

      // 揮拳節奏：2.0s 慢吞吞待機／逼近 + 3.0s 超誇張蓄力 = 精準每 5.0 秒揮出一拳（70 傷）！
      this.state = 'idle'; // 'idle' | 'wait' | 'charge' | 'punch'
      this.stateTimer = 1.6;
      this.punchCycleWait = 2.0;   // 2.0s 間隔
      this.punchChargeTime = 3.0;  // 3.0s 蓄力（合計 5.0 秒打一次）
      this.punchSwingTime = 0.42;
      this.punchHand = 1; // 1 = 右拳, -1 = 左拳
      this.punchHitDone = false;
      this.punchDirX = 0;
      this.punchDirZ = 1;
      this.castLabel = '';

      this.telegraphGroup = new THREE.Group();
      this.scene.add(this.telegraphGroup);
      this.punchWarnMesh = null;
      this.punchWarnFill = null;

      this.bodyMats = [];
      this._buildMesh();
      this.mesh.position.set(this.x, this.y, this.z);
      scene.add(this.mesh);
    }

    _buildMesh() {
      const root = new THREE.Group();
      this.mesh = root;

      const body = new THREE.Group();
      this.body = body;
      root.add(body);

      const skinMat = new THREE.MeshStandardMaterial({
        color: 0x3b2654,
        roughness: 0.82,
        metalness: 0.15,
        flatShading: true,
      });
      const armorMat = new THREE.MeshStandardMaterial({
        color: 0x1d1629,
        roughness: 0.52,
        metalness: 0.55,
        flatShading: true,
      });
      const boneMat = new THREE.MeshStandardMaterial({
        color: 0xd6d3d1,
        roughness: 0.65,
      });
      const violetGlowMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      const fistGlowMat = new THREE.MeshStandardMaterial({
        color: 0x6b21a8,
        emissive: 0x9333ea,
        emissiveIntensity: 0.45,
        roughness: 0.48,
      });
      this.bodyMats.push(skinMat, armorMat);
      this.fistGlowMat = fistGlowMat;

      // ===== 粗壯雙腿 =====
      this.leftLeg = new THREE.Group();
      this.leftLeg.position.set(-1.3, 2.3, 0);
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 2.5, 8), armorMat);
      legMesh.position.y = -1.05;
      legMesh.castShadow = true;
      this.leftLeg.add(legMesh);
      body.add(this.leftLeg);

      this.rightLeg = new THREE.Group();
      this.rightLeg.position.set(1.3, 2.3, 0);
      this.rightLeg.add(legMesh.clone());
      body.add(this.rightLeg);

      // ===== 笨重龐大的鬼鎧軀幹 =====
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(2.55, 1), skinMat);
      torso.scale.set(1.18, 1.25, 0.96);
      torso.position.y = 4.6;
      torso.castShadow = true;
      torso.receiveShadow = true;
      body.add(torso);

      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 2.2), armorMat);
      chestPlate.position.set(0, 4.9, 0.45);
      chestPlate.castShadow = true;
      body.add(chestPlate);

      // 胸前陰魂鬼族紫紋印記
      const chestMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), violetGlowMat);
      chestMark.position.set(0, 5.0, 1.62);
      body.add(chestMark);

      // 雙肩尖刺鬼甲
      [-1, 1].forEach((side) => {
        const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), armorMat);
        pauldron.position.set(side * 2.85, 6.1, 0);
        pauldron.castShadow = true;
        body.add(pauldron);
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 6), boneMat);
        spike.position.set(side * 3.35, 7.15, 0);
        spike.rotation.z = -side * 0.48;
        body.add(spike);
      });

      // ===== 鬼角頭顱（看起來很兇但動作慢半拍） =====
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 7.25, 0.4);
      this.headGroup = headGroup;
      body.add(headGroup);

      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), skinMat);
      head.castShadow = true;
      headGroup.add(head);

      const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.15), boneMat);
      jaw.position.set(0, -0.58, 0.45);
      headGroup.add(jaw);

      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.85, 6), boneMat);
        horn.position.set(side * 0.85, 1.05, 0.05);
        horn.rotation.z = -side * 0.45;
        headGroup.add(horn);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), violetGlowMat);
        eye.position.set(side * 0.42, 0.08, 0.98);
        headGroup.add(eye);
      });

      // ===== 兩隻誇張巨大的鬼鐵巨拳（揮拳蓄力 3 秒用） =====
      const buildGiantArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 3.2, 6.0, 0.15);

        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 2.2, 8), skinMat);
        upper.position.y = -1.0;
        upper.castShadow = true;
        pivot.add(upper);

        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 2.1, 8), armorMat);
        forearm.position.set(0, -2.8, 0.2);
        forearm.castShadow = true;
        pivot.add(forearm);

        const giantFist = new THREE.Mesh(new THREE.DodecahedronGeometry(1.42, 0), fistGlowMat);
        giantFist.position.set(0, -4.1, 0.35);
        giantFist.castShadow = true;
        pivot.add(giantFist);

        return pivot;
      };

      this.leftArm = buildGiantArm(-1);
      this.rightArm = buildGiantArm(1);
      body.add(this.leftArm, this.rightArm);
    }

    _clearTelegraphs() {
      while (this.telegraphGroup.children.length > 0) {
        this.telegraphGroup.remove(this.telegraphGroup.children[0]);
      }
      this.punchWarnMesh = null;
      this.punchWarnFill = null;
    }

    _createPunchWarning() {
      this._clearTelegraphs();
      const r = 6.2;
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.38, r, 36),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
      );
      outer.rotation.x = -Math.PI / 2;
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(r, 36),
        new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
      );
      fill.rotation.x = -Math.PI / 2;
      const grp = new THREE.Group();
      grp.add(outer, fill);
      this.telegraphGroup.add(grp);
      this.punchWarnMesh = grp;
      this.punchWarnFill = fill;
    }

    _lerpAngle(a, b, t) {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    }

    _resetLimbs(dt) {
      const k = Math.min(1, dt * 6);
      this.leftLeg.rotation.x *= 1 - k;
      this.rightLeg.rotation.x *= 1 - k;
      this.leftArm.rotation.x *= 1 - k;
      this.leftArm.rotation.z *= 1 - k;
      this.rightArm.rotation.x *= 1 - k;
      this.rightArm.rotation.z *= 1 - k;
      this.body.rotation.x *= 1 - k;
      this.body.rotation.y *= 1 - k;
      this.fistGlowMat.emissiveIntensity += (0.45 - this.fistGlowMat.emissiveIntensity) * k;
    }

    update(dt, time, player, game) {
      if (this.dead) return;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;

      // 支援自然之神【吹風】擊退 20 公尺！
      this.x += this.knockVx * dt;
      this.z += this.knockVz * dt;
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      for (const mat of this.bodyMats) {
        mat.emissive.setHex(this.hurtFlash > 0 ? 0x993344 : 0x000000);
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      if (!this.engaged && dist < 34) {
        this.engaged = true;
        this.state = 'wait';
        this.stateTimer = this.punchCycleWait;
        game.showToast('遭遇鬼域守門人【鬼族泰坦】！（世界守衛者評價：「這傢伙弱的要命」）');
      } else if (this.engaged && this.state === 'wait' && dist > 64) {
        this.engaged = false;
        this.state = 'idle';
        this.castLabel = '';
        this._clearTelegraphs();
      }

      if (!this.engaged) {
        this.castLabel = '';
        this.body.position.y = Math.sin(time * 1.4) * 0.1;
        this._resetLimbs(dt);
      } else if (this.state === 'wait') {
        // 每 5 秒打一次：先花 2 秒慢吞吞移動逼近，再進入 3 秒蓄力
        this.castLabel = '';
        this.stateTimer -= dt;
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 3.0));

        if (dist > 6.5) {
          const slowSpeed = 2.6; // 相當遲緩
          this.x += (dx / dist) * slowSpeed * dt;
          this.z += (dz / dist) * slowSpeed * dt;
          this.walkCycle += dt * 3.2;
          this.leftLeg.rotation.x = Math.sin(this.walkCycle) * 0.35;
          this.rightLeg.rotation.x = -Math.sin(this.walkCycle) * 0.35;
          this.leftArm.rotation.x = -Math.sin(this.walkCycle) * 0.25;
          this.rightArm.rotation.x = Math.sin(this.walkCycle) * 0.25;
          this.body.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.18;
        } else {
          this._resetLimbs(dt);
        }

        if (this.stateTimer <= 0) {
          this.state = 'charge';
          this.stateTimer = this.punchChargeTime; // 精準 3.0 秒蓄力！
          this.punchHitDone = false;
          this.punchHand *= -1;
          this.punchDirX = dx / dist;
          this.punchDirZ = dz / dist;
          this.facingYaw = Math.atan2(this.punchDirX, this.punchDirZ);
          this._createPunchWarning();
          global.Sound.playBossCharge();
          game.addFloatingText(this.x, this.y + 9.2, this.z, '【蓄力揮拳 (3s)】', '#f0abfc', 18);
        }
      } else if (this.state === 'charge') {
        // 蓄力 3 秒：誇張向後拉起巨拳，全身微微發抖，地面大紅圈慢慢填滿
        this.stateTimer -= dt;
        const p = 1 - Math.max(0, this.stateTimer / this.punchChargeTime);
        this.castLabel = `蓄力揮拳 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;

        const activeArm = this.punchHand > 0 ? this.rightArm : this.leftArm;
        const offArm = this.punchHand > 0 ? this.leftArm : this.rightArm;
        const wobble = Math.sin(time * 22) * 0.06 * p;

        activeArm.rotation.x = -2.45 * Math.min(1, p * 1.4) + wobble;
        activeArm.rotation.z = this.punchHand * (0.28 + wobble);
        offArm.rotation.x = -0.35 * p;
        this.body.rotation.y = -this.punchHand * 0.42 * p;
        this.body.rotation.x = -0.14 * p;
        this.fistGlowMat.emissiveIntensity = 0.45 + p * 1.45;

        const impactX = this.x + this.punchDirX * 4.8;
        const impactZ = this.z + this.punchDirZ * 4.8;
        const gy = this.world.getHeight(impactX, impactZ);
        if (this.punchWarnMesh && this.punchWarnFill) {
          this.punchWarnMesh.position.set(impactX, gy + 0.16, impactZ);
          this.punchWarnFill.scale.setScalar(0.18 + p * 0.82);
          this.punchWarnFill.material.opacity = 0.2 + p * 0.45;
        }

        if (this.stateTimer <= 0) {
          this.state = 'punch';
          this.stateTimer = this.punchSwingTime;
          this.castLabel = '巨拳砸落!';
        }
      } else if (this.state === 'punch') {
        this.stateTimer -= dt;
        const p = 1 - Math.max(0, this.stateTimer / this.punchSwingTime);
        const activeArm = this.punchHand > 0 ? this.rightArm : this.leftArm;
        activeArm.rotation.x = -2.45 + Math.min(1, p * 2.4) * 3.1;
        this.body.rotation.y = -this.punchHand * 0.42 + Math.min(1, p * 2.4) * this.punchHand * 0.78;
        this.body.rotation.x = 0.22 * Math.min(1, p * 2.4);

        if (!this.punchHitDone && p >= 0.35) {
          this.punchHitDone = true;
          this._clearTelegraphs();
          global.Sound.playBossSlam();
          game.shakeTime = 0.28;
          game.shakePower = 0.52;

          const impactX = this.x + this.punchDirX * 4.8;
          const impactZ = this.z + this.punchDirZ * 4.8;
          for (let i = 0; i < 28; i++) {
            game.spawnParticle(
              impactX + (Math.random() - 0.5) * 6,
              this.y + 0.6 + Math.random() * 1.6,
              impactZ + (Math.random() - 0.5) * 6,
              i % 2 === 0 ? 0xa855f7 : 0x3b2654,
              0.32, 0.72
            );
          }

          const d = Math.hypot(player.x - impactX, player.z - impactZ);
          if (d <= 6.2 + player.radius * 0.5) {
            const nx = (player.x - this.x) / (dist || 1);
            const nz = (player.z - this.z) / (dist || 1);
            if (game.damagePlayer(this.baseDamage, nx * 18, nz * 18)) {
              game.addFloatingText(player.x, player.y + 2.6, player.z, `-${this.baseDamage} (鬼族巨拳!)`, '#f43f5e', 21);
            }
          }
        }

        if (this.stateTimer <= 0) {
          this.state = 'wait';
          // 扣除剛剛 0.42s 收招時間，讓每次揮拳間隔剛好為 5.0 秒（1.58s 待機 + 0.42s 收招 + 3.0s 蓄力 = 5.0s）
          this.stateTimer = Math.max(0.5, this.punchCycleWait - this.punchSwingTime);
          this.castLabel = '';
        }
      }

      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.y = this.facingYaw;

      if (dist < this.radius + player.radius) {
        const overlap = this.radius + player.radius - dist;
        player.x += (dx / dist) * overlap;
        player.z += (dz / dist) * overlap;
      }
    }

    takeDamage(rawDamage) {
      if (this.dead) return null;
      if (!this.engaged) {
        this.engaged = true;
        this.state = 'wait';
        this.stateTimer = 1.4;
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
      this.knockVx = 0;
      this.knockVz = 0;
      this.hp = this.maxHp;
      this.dead = false;
      this.engaged = false;
      this.state = 'idle';
      this.stateTimer = this.punchCycleWait;
      this.castLabel = '';
      this.body.position.set(0, 0, 0);
      this.body.rotation.set(0, 0, 0);
      this.leftArm.rotation.set(0, 0, 0);
      this.rightArm.rotation.set(0, 0, 0);
      this.mesh.position.set(this.x, this.y, this.z);
      if (!this.mesh.parent) this.scene.add(this.mesh);
    }
  }

  global.GhostTitanBoss3D = GhostTitanBoss3D;
})(window);
