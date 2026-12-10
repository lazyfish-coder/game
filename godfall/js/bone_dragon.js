// 死寂大陸（絕地）第一隻 BOSS：【萬骸骨龍・燼滅】（盤踞於寂滅深陸火山骨坑 z = -2980）
// 血量：22000｜基礎傷害：300（二階狂暴 360）｜外型：龐大白骨龍軀＋胸口跳動橘紅餘燼核心＋破損骨翼＋龍首巨顎
// 特色機制：
//   1. 龍爪／骨尾橫掃：300 傷＋擊退
//   2. 骨牢鎖地：從地下冒出環狀巨骨將玩家困在 6.5m 骨牢內，須用【瞬間移動 (R)】或高速衝刺繞出，否則引爆骨牢 300 傷
//   3. 餘燼吐息：張開巨顎掃射地面留下一整條燃燒餘燼帶，踩到持續灼燒扣血（65 傷 / 0.5s）
//   4. 骸骨重組（二階段，30% 血觸發）：散架成白骨堆並暴露跳動的【餘燼核心】，3 秒內打爆核心（1800 盾）則重創 2500 並眩暈阻止狂暴；否則重組回血 +5500 進入狂暴燼滅形態！
(function (global) {
  class BoneDragonBoss3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.world = world;
      this.name = '萬骸骨龍・燼滅';
      this.tag = '死寂大陸・絕地骸骨巨獸';
      this.spawnX = x;
      this.spawnZ = z;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;

      this.radius = 4.2;
      this.maxHp = 22000;
      this.hp = 22000;
      this.baseDamage = 300;
      this.enraged = false;
      this.reassembleTriggered = false;
      this.dead = false;
      this.engaged = false;
      this.isArmored = false;
      this.armorCycleTimer = 0;

      this.facingYaw = 0;
      this.animTime = 0;
      this.walkPhase = 0;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;
      this.stunTimer = 0;

      // 技能狀態機：'idle' | 'chase' | 'claw_sweep' | 'bone_prison' | 'ember_breath' | 'reassemble' | 'stunned'
      this.state = 'idle';
      this.subState = '';
      this.stateTimer = 0;
      this.skillCooldown = 2.0;
      this.skillBag = [];
      this.castLabel = '';

      // 骸骨重組核心狀態
      this.coreMaxHp = 1800;
      this.coreHp = 1800;
      this.coreHitRing = null;

      // 骨牢、燃燒餘燼帶、蓄力光球、雷射光束與泥土飛濺粒子
      this.prison = null;
      this.emberPatches = [];
      this.dirtChunks = [];
      this.chargeOrb = null;
      this.breathBeam = null;
      this.breathImpact = null;
      this.breathStartYaw = 0;
      this.breathCurYaw = 0;
      this.breathHitDist = 16;
      this.breathPatchAcc = 0;
      this.breathDirectTick = 0;
      this.legs = [];

      this.telegraphGroup = new THREE.Group();
      this.scene.add(this.telegraphGroup);
      this.warnObj = null;
      this.warnFill = null;

      this.boneParts = []; // 儲存骨架組件原位，供二階「散架成白骨堆」動畫使用！
      this.bodyMats = [];
      this._buildMesh();
      this.mesh.position.set(this.x, this.y, this.z);
      scene.add(this.mesh);
    }

    getCurrentDamage() {
      return this.enraged ? Math.round(this.baseDamage * 1.2) : this.baseDamage; // 300 -> 360
    }

    _registerBonePart(obj) {
      this.boneParts.push({
        obj,
        homePos: obj.position.clone(),
        homeRot: obj.rotation.clone(),
        scatterX: (Math.random() - 0.5) * 9.5,
        scatterZ: (Math.random() - 0.5) * 9.5,
        scatterRotX: (Math.random() - 0.5) * 2.4,
        scatterRotZ: (Math.random() - 0.5) * 2.4,
      });
    }

    _buildMesh() {
      const root = new THREE.Group();
      this.mesh = root;

      const body = new THREE.Group();
      this.body = body;
      root.add(body);

      const boneMat = new THREE.MeshStandardMaterial({
        color: 0xe7e2d5,
        emissive: 0x3b2618,
        emissiveIntensity: 0.22,
        roughness: 0.62,
        metalness: 0.14,
      });
      const darkBoneMat = new THREE.MeshStandardMaterial({
        color: 0xa8a29e,
        emissive: 0x291812,
        emissiveIntensity: 0.2,
        roughness: 0.72,
        metalness: 0.18,
      });
      const emberCoreMat = new THREE.MeshStandardMaterial({
        color: 0xff6b00,
        emissive: 0xff4500,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.3,
      });
      const emberGlowMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.9,
      });
      const wingMembraneMat = new THREE.MeshBasicMaterial({
        color: 0x9a3412,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.boneMat = boneMat;
      this.emberCoreMat = emberCoreMat;
      this.bodyMats.push(boneMat, darkBoneMat);

      // ===== 1. 胸口跳動的【橘紅餘燼核心】（獨立於散架骨架，重組時暴露於場地中央！） =====
      this.coreGroup = new THREE.Group();
      this.coreGroup.position.set(0, 3.6, 0.5);
      const coreHeart = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), emberCoreMat);
      const coreInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), emberGlowMat);
      const coreRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.08, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      const coreLight = new THREE.PointLight(0xff5500, 3.2, 24);
      this.coreGroup.add(coreHeart, coreInner, coreRing, coreLight);
      this.coreRing = coreRing;
      body.add(this.coreGroup);

      // 重組期間的核心受擊標記光圈
      const hitRingGeo = new THREE.RingGeometry(2.6, 3.1, 32);
      hitRingGeo.rotateX(-Math.PI / 2);
      this.coreHitRing = new THREE.Mesh(
        hitRingGeo,
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
      );
      this.coreHitRing.position.set(0, 0.22, 0.5);
      this.coreHitRing.visible = false;
      body.add(this.coreHitRing);

      // ===== 2. 龐大白骨胸腔（7 對巨型弧形肋骨＋脊椎骨柱） =====
      const spineGroup = new THREE.Group();
      spineGroup.position.set(0, 3.6, 0);
      const spineBar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 6.2, 8), darkBoneMat);
      spineBar.rotation.x = Math.PI / 2;
      spineBar.position.y = 1.1;
      spineGroup.add(spineBar);
      for (let i = 0; i < 7; i++) {
        const zOff = 2.4 - i * 0.85;
        const ribR = 1.95 - Math.abs(i - 2.5) * 0.22;
        [-1, 1].forEach((side) => {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(ribR, 0.16, 6, 14, Math.PI * 0.78), boneMat);
          rib.position.set(side * 0.2, 0.05, zOff);
          rib.rotation.y = side === 1 ? -0.15 : Math.PI + 0.15;
          rib.rotation.z = -0.35;
          rib.castShadow = true;
          spineGroup.add(rib);
        });
        const dorsalSpike = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.25, 4), boneMat);
        dorsalSpike.position.set(0, 1.85, zOff);
        dorsalSpike.rotation.x = -0.3;
        spineGroup.add(dorsalSpike);
      }
      body.add(spineGroup);
      this._registerBonePart(spineGroup);

      // ===== 3. 龍頸與猙獰巨型白骨龍首（可動下顎＋燃燒眼窩＋雙彎古龍角） =====
      const neckHead = new THREE.Group();
      neckHead.position.set(0, 4.6, 3.2);
      for (let i = 0; i < 4; i++) {
        const v = new THREE.Mesh(new THREE.CylinderGeometry(0.42 - i * 0.04, 0.48 - i * 0.04, 0.95, 8), boneMat);
        v.position.set(0, i * 0.68, i * 0.65);
        v.rotation.x = 0.55;
        neckHead.add(v);
      }
      const skull = new THREE.Group();
      skull.position.set(0, 2.75, 2.75);
      const cranium = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 2.2), boneMat);
      cranium.castShadow = true;
      const snout = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 1.65), boneMat);
      snout.position.set(0, -0.15, 1.55);
      // 雙彎巨龍骨角
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.35, 6), darkBoneMat);
        horn.position.set(side * 0.72, 0.95, -0.85);
        horn.rotation.x = -0.85;
        horn.rotation.z = -side * 0.32;
        const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), emberGlowMat);
        eye.position.set(side * 0.54, 0.14, 0.85);
        skull.add(horn, eye);
      });
      // 上顎利齒
      for (let i = -2; i <= 2; i++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 4), boneMat);
        tooth.rotation.x = Math.PI;
        tooth.position.set(i * 0.22, -0.58, 1.95 - Math.abs(i) * 0.18);
        skull.add(tooth);
      }
      // 可張合下顎（吐息時大張！）
      const jaw = new THREE.Group();
      jaw.position.set(0, -0.45, 0.35);
      const jawBone = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.34, 2.2), darkBoneMat);
      jawBone.position.set(0, -0.15, 1.0);
      jaw.add(jawBone);
      skull.add(cranium, snout, jaw);
      neckHead.add(skull);
      this.neckHead = neckHead;
      this.jawGroup = jaw;
      body.add(neckHead);
      this._registerBonePart(neckHead);

      // ===== 4. 巨大破損雙骨翼（總翼展逾 16 公尺！） =====
      const buildWing = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 1.45, 4.9, 1.2);
        const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 4.2, 7), boneMat);
        arm1.position.set(side * 1.8, 1.5, -0.3);
        arm1.rotation.z = -side * 0.92;
        const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.6, 7), boneMat);
        arm2.position.set(side * 5.2, 2.1, -0.9);
        arm2.rotation.z = -side * 1.38;
        pivot.add(arm1, arm2);
        // 4 根長骨翼指＋破損餘燼翼膜
        for (let f = 0; f < 4; f++) {
          const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 4.8 - f * 0.55, 6), darkBoneMat);
          finger.position.set(side * (3.6 + f * 1.25), 0.35 - f * 0.4, -1.6 - f * 0.45);
          finger.rotation.z = -side * (0.42 + f * 0.24);
          finger.rotation.x = -0.35;
          pivot.add(finger);
        }
        const membrane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.2), wingMembraneMat);
        membrane.position.set(side * 4.4, 0.65, -1.55);
        membrane.rotation.y = side * 0.18;
        membrane.rotation.z = -side * 0.2;
        pivot.add(membrane);
        return pivot;
      };
      this.leftWing = buildWing(-1);
      this.rightWing = buildWing(1);
      body.add(this.leftWing, this.rightWing);
      this._registerBonePart(this.leftWing);
      this._registerBonePart(this.rightWing);

      // ===== 5. 四條可動關節白骨巨爪腿（會自然邁步彎膝＋踩地濺泥！）＋ 棘刺長骨尾 =====
      const legOffsets = [
        { x: -1.8, z: 1.9, front: true, phaseOff: 0 },
        { x: 1.8, z: 1.9, front: true, phaseOff: Math.PI },
        { x: -1.9, z: -2.0, front: false, phaseOff: Math.PI },
        { x: 1.9, z: -2.0, front: false, phaseOff: 0 },
      ];
      this.frontLeftLeg = null;
      this.frontRightLeg = null;
      this.legs = [];
      legOffsets.forEach((lo) => {
        const leg = new THREE.Group();
        leg.position.set(lo.x, 2.8, lo.z);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 1.75, 7), boneMat);
        upper.position.y = -0.85;
        const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 7), darkBoneMat);
        kneeJoint.position.y = -1.68;

        // 獨立小腿與龍爪關節（走路時可靈活彎曲抬腳！）
        const lowerPivot = new THREE.Group();
        lowerPivot.position.set(0, -1.68, 0);
        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 1.45, 7), darkBoneMat);
        lower.position.set(0, -0.68, 0.22);
        lower.rotation.x = 0.24;
        for (let c = -1; c <= 1; c++) {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 4), boneMat);
          claw.position.set(c * 0.28, -1.12, 0.72);
          claw.rotation.x = Math.PI * 0.45;
          lowerPivot.add(claw);
        }
        lowerPivot.add(lower);
        leg.add(upper, kneeJoint, lowerPivot);
        body.add(leg);
        this._registerBonePart(leg);
        this.legs.push({
          hip: leg,
          knee: lowerPivot,
          localX: lo.x,
          localZ: lo.z,
          front: lo.front,
          phaseOff: lo.phaseOff,
          prevDown: false,
        });
        if (lo.front && lo.x < 0) this.frontLeftLeg = leg;
        if (lo.front && lo.x > 0) this.frontRightLeg = leg;
      });

      // 口中蓄力光球（噴吐雷射光束前在嘴裡急速凝聚旋轉！）
      const orbGrp = new THREE.Group();
      const orbCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      const orbOuter = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const orbRing1 = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.08, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
      );
      const orbRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.2, 0.06, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending })
      );
      orbRing2.rotation.x = Math.PI / 2;
      const orbLight = new THREE.PointLight(0xff6b00, 4.0, 22);
      orbGrp.add(orbCore, orbOuter, orbRing1, orbRing2, orbLight);
      orbGrp.visible = false;
      orbGrp.ring1 = orbRing1;
      orbGrp.ring2 = orbRing2;
      this.chargeOrb = orbGrp;
      this.scene.add(orbGrp);

      // 長鞭白骨尾（7 節尾骨＋尾尖巨刺）
      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 3.2, -3.2);
      for (let i = 0; i < 7; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.32 - i * 0.035, 0.38 - i * 0.035, 1.15, 7), i % 2 === 0 ? boneMat : darkBoneMat);
        seg.rotation.x = Math.PI / 2;
        seg.position.set(0, -i * 0.25, -i * 1.05);
        tailGroup.add(seg);
      }
      const tailBlade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.65, 4), emberCoreMat);
      tailBlade.rotation.x = -Math.PI / 2;
      tailBlade.position.set(0, -1.75, -7.8);
      tailGroup.add(tailBlade);
      this.tailGroup = tailGroup;
      body.add(tailGroup);
      this._registerBonePart(tailGroup);
    }

    _clearTelegraphs() {
      while (this.telegraphGroup.children.length > 0) {
        this.telegraphGroup.remove(this.telegraphGroup.children[0]);
      }
      this.warnObj = null;
      this.warnFill = null;
    }

    _clearBreathBeam() {
      if (this.chargeOrb) this.chargeOrb.visible = false;
      if (this.breathBeam && this.breathBeam.parent) {
        this.scene.remove(this.breathBeam);
      }
      this.breathBeam = null;
      if (this.breathImpact && this.breathImpact.parent) {
        this.scene.remove(this.breathImpact);
      }
      this.breathImpact = null;
    }

    _getMouthWorldPos() {
      const sinY = Math.sin(this.facingYaw);
      const cosY = Math.cos(this.facingYaw);
      return {
        x: this.x + sinY * 6.8,
        y: this.y + 6.9,
        z: this.z + cosY * 6.8,
      };
    }

    // 腳踩地／骨刺破土時噴出立體 3D 泥土碎石飛濺＋地面塵煙圈！
    _spawnDirtSplash(wx, wz, power) {
      const count = power >= 2 ? 18 : 9;
      const gy = this.world.getHeight(wx, wz);
      const dirtColors = [0x574233, 0x3f352e, 0x78716c, 0x292524];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (power >= 2 ? 4.5 : 2.6) + Math.random() * (power >= 2 ? 7.5 : 4.2);
        const sz = (power >= 2 ? 0.34 : 0.22) + Math.random() * 0.22;
        const mat = new THREE.MeshStandardMaterial({
          color: dirtColors[i % dirtColors.length],
          roughness: 0.95,
          transparent: true,
          opacity: 0.95,
        });
        const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), mat);
        mesh.position.set(wx + Math.cos(a) * 0.6, gy + 0.25, wz + Math.sin(a) * 0.6);
        this.scene.add(mesh);
        this.dirtChunks.push({
          mesh,
          mat,
          vx: Math.cos(a) * spd,
          vy: (power >= 2 ? 5.5 : 3.2) + Math.random() * (power >= 2 ? 5.2 : 3.0),
          vz: Math.sin(a) * spd,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 1.0,
          isRing: false,
        });
      }
      // 貼地擴散塵土衝擊環
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xa8a29e,
        transparent: true,
        opacity: power >= 2 ? 0.65 : 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rGeo = new THREE.RingGeometry(0.4, 1.0, 20);
      rGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.position.set(wx, gy + 0.16, wz);
      this.scene.add(ring);
      this.dirtChunks.push({
        mesh: ring,
        mat: rMat,
        life: 0.48,
        maxLife: 0.48,
        maxScale: power >= 2 ? 5.2 : 2.6,
        isRing: true,
      });
    }

    _animateLegs(dt, isWalking) {
      if (!this.legs || this.legs.length === 0) return;
      const cosY = Math.cos(this.facingYaw);
      const sinY = Math.sin(this.facingYaw);
      if (isWalking) {
        this.walkPhase += dt * (this.enraged ? 7.2 : 5.4);
        for (const lg of this.legs) {
          const ph = this.walkPhase + lg.phaseOff;
          const s = Math.sin(ph);
          const c = Math.cos(ph);
          lg.hip.rotation.x = s * 0.56;
          // 抬腳時彎曲小腿關節，落地時伸直踏地！
          lg.knee.rotation.x = Math.max(0, -c) * 0.68;
          const isDown = c > 0.65;
          if (isDown && !lg.prevDown) {
            // 腳掌重重踏地瞬間：於該腳世界座標激起泥土飛濺！
            const fx = this.x + lg.localX * cosY + lg.localZ * sinY;
            const fz = this.z - lg.localX * sinY + lg.localZ * cosY;
            this._spawnDirtSplash(fx, fz, 1);
          }
          lg.prevDown = isDown;
        }
        // 邁步時龍身隨重心輕微起伏
        this.body.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.36;
      } else {
        // 待機／原地對峙時也有呼吸屈膝與微幅重心擺動，毫不僵硬！
        for (let i = 0; i < this.legs.length; i++) {
          const lg = this.legs[i];
          const breathe = Math.sin(this.animTime * 2.4 + (lg.front ? 0 : 1.2)) * 0.09;
          lg.hip.rotation.x += (breathe - lg.hip.rotation.x) * Math.min(1, dt * 7);
          lg.knee.rotation.x += (Math.abs(breathe) * 1.4 - lg.knee.rotation.x) * Math.min(1, dt * 7);
          lg.prevDown = false;
        }
        this.body.position.y += (Math.sin(this.animTime * 2.4) * 0.14 - this.body.position.y) * Math.min(1, dt * 6);
      }
    }

    _clearPrison() {
      if (this.prison && this.prison.group && this.prison.group.parent) {
        this.scene.remove(this.prison.group);
      }
      this.prison = null;
    }

    _clearEmberPatches() {
      for (const ep of this.emberPatches) {
        if (ep.mesh && ep.mesh.parent) this.scene.remove(ep.mesh);
      }
      this.emberPatches = [];
    }

    _restoreBonePositions(tLerp) {
      for (const bp of this.boneParts) {
        bp.obj.position.lerp(bp.homePos, tLerp);
        bp.obj.rotation.x += (bp.homeRot.x - bp.obj.rotation.x) * tLerp;
        bp.obj.rotation.y += (bp.homeRot.y - bp.obj.rotation.y) * tLerp;
        bp.obj.rotation.z += (bp.homeRot.z - bp.obj.rotation.z) * tLerp;
      }
    }

    _lerpAngle(a, b, t) {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    }

    _pickNextSkill() {
      if (this.skillBag.length === 0) {
        this.skillBag = ['claw_sweep', 'bone_prison', 'ember_breath', 'claw_sweep', 'ember_breath'];
        for (let i = this.skillBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.skillBag[i], this.skillBag[j]] = [this.skillBag[j], this.skillBag[i]];
        }
      }
      return this.skillBag.pop();
    }

    update(dt, time, player, game) {
      this._updateFieldHazards(dt, player, game);
      if (this.dead) return;
      this.animTime += dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;

      // 胸口餘燼核心跳動
      const heartPulse = 1 + Math.sin(this.animTime * (this.enraged ? 11 : 6)) * 0.14;
      this.coreGroup.scale.setScalar(heartPulse);
      if (this.coreRing) this.coreRing.rotation.z += dt * (this.enraged ? 4.5 : 2.0);

      // 支援自然之神【吹風】擊退（重組散架中除外）
      if (this.state !== 'reassemble') {
        this.x += this.knockVx * dt;
        this.z += this.knockVz * dt;
      }
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      // 材質光效（狂暴時整具白骨透出熾熱猩紅餘燼光！）
      const baseEmissive = this.enraged ? 0x7c2d12 : 0x3b2618;
      for (const mat of this.bodyMats) {
        mat.emissive.setHex(this.hurtFlash > 0 ? 0xfde047 : baseEmissive);
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      if (!this.engaged && dist < 52) {
        this.engaged = true;
        this.state = 'chase';
        this.skillCooldown = 1.6;
        game.showToast('寂滅深陸響起萬骸龍吟！【萬骸骨龍・燼滅】甦醒（HP 22000）！');
      } else if (this.engaged && this.state === 'chase' && dist > 96) {
        this.engaged = false;
        this.state = 'idle';
        this.castLabel = '';
        this._clearTelegraphs();
      }

      if (this.state === 'reassemble') {
        this._updateReassemble(dt, player, game);
      } else if (this.state === 'stunned') {
        this.stunTimer -= dt;
        this.castLabel = `💫 核心碎裂眩暈中 (${Math.max(0, this.stunTimer).toFixed(1)}s)`;
        this._restoreBonePositions(Math.min(1, dt * 6));
        if (this.stunTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.5;
          this.castLabel = '';
        }
      } else if (!this.engaged) {
        this.castLabel = '';
        this.leftWing.rotation.z = Math.sin(this.animTime * 2.2) * 0.16;
        this.rightWing.rotation.z = -Math.sin(this.animTime * 2.2) * 0.16;
        this.tailGroup.rotation.y = Math.sin(this.animTime * 1.8) * 0.2;
        this.jawGroup.rotation.x = 0.08 + Math.sin(this.animTime * 2.0) * 0.05;
        this._animateLegs(dt, false);
      } else if (this.state === 'chase') {
        this.castLabel = '';
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 3.8));
        this.leftWing.rotation.z = Math.sin(this.animTime * (this.enraged ? 5.2 : 3.2)) * 0.24;
        this.rightWing.rotation.z = -Math.sin(this.animTime * (this.enraged ? 5.2 : 3.2)) * 0.24;
        this.tailGroup.rotation.y = Math.sin(this.animTime * 3.0) * 0.28;
        this.jawGroup.rotation.x = 0.12;
        let isMoving = false;
        if (dist > 11.5) {
          isMoving = true;
          const spd = this.enraged ? 7.6 : 5.8;
          this.x += (dx / dist) * spd * dt;
          this.z += (dz / dist) * spd * dt;
        }
        this._animateLegs(dt, isMoving);
        this.skillCooldown -= dt * (this.enraged ? 1.3 : 1.0);
        if (this.skillCooldown <= 0) {
          this._startSkill(this._pickNextSkill(), player, game);
        }
      } else if (this.state === 'claw_sweep') {
        this._updateClawSweep(dt, player, game);
      } else if (this.state === 'bone_prison') {
        this._updateBonePrison(dt, player, game);
      } else if (this.state === 'ember_breath') {
        this._updateEmberBreath(dt, player, game);
      }

      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.mesh.position.set(this.x, this.y + this.jumpY, this.z);
      this.mesh.rotation.y = this.facingYaw;
    }

    _startSkill(skill, player, game) {
      this._clearTelegraphs();
      this.state = skill;
      if (skill === 'claw_sweep') {
        this.facingYaw = Math.atan2(player.x - this.x, player.z - this.z);
        this.subState = 'charge';
        this.stateTimer = this.enraged ? 0.85 : 1.05;
        const fanGeo = new THREE.RingGeometry(2.0, 13.5, 28, 1, -0.95, 1.9);
        fanGeo.rotateX(Math.PI / 2);
        fanGeo.rotateY(-Math.PI / 2);
        const fill = new THREE.Mesh(
          fanGeo,
          new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
        );
        fill.position.set(this.x, this.y + 0.18, this.z);
        fill.rotation.y = this.facingYaw;
        this.telegraphGroup.add(fill);
        this.warnObj = fill;
        this.warnFill = fill;
        this.castLabel = `骨龍重爪橫掃 (${this.getCurrentDamage()} 傷)`;
      } else if (skill === 'bone_prison') {
        // 骨牢鎖地：於玩家腳下生成 1.15s 預警圈，隨後冒出環狀巨骨困住玩家！
        this.subState = 'charge';
        this.stateTimer = 1.15;
        this.prisonTargetX = player.x;
        this.prisonTargetZ = player.z;
        const rGeo = new THREE.RingGeometry(5.6, 6.8, 32);
        rGeo.rotateX(-Math.PI / 2);
        const fill = new THREE.Mesh(
          rGeo,
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
        );
        fill.position.set(player.x, this.world.getHeight(player.x, player.z) + 0.2, player.z);
        this.telegraphGroup.add(fill);
        this.warnObj = fill;
        this.warnFill = fill;
        this.castLabel = '🦴 骨牢鎖地蓄力！（準備按 R 瞬移或加速繞出！）';
        game.addFloatingText(this.x, this.y + 7.5, this.z, '【骨牢鎖地！】', '#fde047', 23);
      } else if (skill === 'ember_breath') {
        // 餘燼吐息：口中先凝聚熾熱蓄力光球 1.85 秒（充分準備時間＋超帥蓄能！），再射出一道筆直雷射光線，只有射到的地面才會起火燃燒！
        this.facingYaw = Math.atan2(player.x - this.x, player.z - this.z);
        this.breathStartYaw = this.facingYaw - 0.72;
        this.breathCurYaw = this.breathStartYaw;
        this.breathHitDist = Math.max(10.5, Math.min(26.0, Math.hypot(player.x - this.x, player.z - this.z)));
        this.breathPatchAcc = 0;
        this.breathDirectTick = 0;
        this.subState = 'charge';
        this.stateTimer = 1.85;
        this.castLabel = '🔥 口中凝聚餘燼光球蓄力中 (1.8s)…';
        game.addFloatingText(this.x, this.y + 7.8, this.z, '【餘燼光球蓄力！】', '#fde047', 23);
      }
    }

    _updateClawSweep(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 1.0);
        if (this.frontRightLeg) this.frontRightLeg.rotation.x = -1.6 * p;
        if (this.warnFill) this.warnFill.material.opacity = 0.24 + p * 0.45;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          if (this.frontRightLeg) this.frontRightLeg.rotation.x = 0.9;
          // 龍爪狠狠踏碎地面：激起大片 3D 泥土碎石飛濺＋塵煙環！
          const stompX = this.x + Math.sin(this.facingYaw) * 4.2 + Math.cos(this.facingYaw) * 1.6;
          const stompZ = this.z + Math.cos(this.facingYaw) * 4.2 - Math.sin(this.facingYaw) * 1.6;
          this._spawnDirtSplash(stompX, stompZ, 2);
          global.Sound.playBossSlam();
          game.shakeTime = 0.35;
          game.shakePower = 0.65;
          const dx = player.x - this.x;
          const dz = player.z - this.z;
          const dist = Math.hypot(dx, dz) || 1;
          const dot = (dx / dist) * Math.sin(this.facingYaw) + (dz / dist) * Math.cos(this.facingYaw);
          if (dist <= 13.5 && (dot > 0.32 || dist < 5.5)) {
            const dmg = this.getCurrentDamage();
            if (game.damagePlayer(dmg, (dx / dist) * 34, (dz / dist) * 34)) {
              game.addFloatingText(player.x, player.y + 2.8, player.z, `-${dmg} (骨龍重爪!)`, '#f97316', 23);
            }
          }
          this.subState = 'recover';
          this.stateTimer = 0.75;
          this.castLabel = '';
        }
      } else {
        if (this.frontRightLeg) this.frontRightLeg.rotation.x *= Math.max(0, 1 - dt * 8);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.65;
        }
      }
    }

    // ==================== 特色機制 1：骨牢鎖地（環狀巨骨困住玩家，需瞬移 R 或加速脫逃！） ====================
    _updateBonePrison(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        // 前 0.75s 微幅追蹤玩家，最後 0.4s 鎖定讓時間加速／瞬步有機會繞開
        if (this.stateTimer > 0.4 && this.warnObj) {
          this.prisonTargetX = player.x;
          this.prisonTargetZ = player.z;
          this.warnObj.position.set(player.x, this.world.getHeight(player.x, player.z) + 0.2, player.z);
        }
        this.leftWing.rotation.z = 0.55;
        this.rightWing.rotation.z = -0.55;
        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this._spawnBonePrison(this.prisonTargetX, this.prisonTargetZ, game);
          this.subState = 'recover';
          this.stateTimer = 0.9;
          this.castLabel = '';
        }
      } else {
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 2.0;
        }
      }
    }

    _spawnBonePrison(cx, cz, game) {
      this._clearPrison();
      const gy = this.world.getHeight(cx, cz);
      const grp = new THREE.Group();
      grp.position.set(cx, gy, cz);
      const ribMat = new THREE.MeshStandardMaterial({ color: 0xe7e2d5, emissive: 0x7c2d12, emissiveIntensity: 0.25, roughness: 0.65 });
      const radius = 6.5;
      const ribs = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.ConeGeometry(0.48, 6.2, 5), ribMat);
        // 初始埋在地板之下，隨後依序由地板破土向上冒出！
        rib.position.set(Math.cos(a) * radius, -3.4, Math.sin(a) * radius);
        rib.scale.set(0.65, 0.18, 0.65);
        rib.rotation.z = Math.cos(a) * 0.24;
        rib.rotation.x = -Math.sin(a) * 0.24;
        grp.add(rib);
        ribs.push({
          mesh: rib,
          delay: i * 0.025,
          wx: cx + Math.cos(a) * radius,
          wz: cz + Math.sin(a) * radius,
          splashed: false,
        });
      }
      const floorWarn = new THREE.Mesh(
        new THREE.CircleGeometry(radius - 0.2, 28),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
      );
      floorWarn.rotation.x = -Math.PI / 2;
      floorWarn.position.y = 0.16;
      grp.add(floorWarn);
      this.scene.add(grp);

      global.Sound.playBossSlam();
      game.shakeTime = 0.35;
      game.shakePower = 0.62;
      game.showToast('🦴 【骨牢鎖地】巨骨從地板破土冒出封鎖退路！快用【瞬間移動 (R)】瞬出骨牢避免引爆！');

      this.prison = {
        group: grp,
        ribs,
        floorWarn,
        cx,
        cz,
        radius,
        age: 0,
        life: 6.5,
        blastTimer: 2.6,
        blasted: false,
      };
    }

    // ==================== 特色機制 2：口中蓄力光球 → 筆直雷射光線（射到地面才起火燃燒！） ====================
    _updateEmberBreath(dt, player, game) {
      this.stateTimer -= dt;
      this._animateLegs(dt, false);
      const mouth = this._getMouthWorldPos();

      if (this.subState === 'charge') {
        const totalCharge = 1.85;
        const p = 1 - Math.max(0, this.stateTimer / totalCharge);
        this.jawGroup.rotation.x = 0.25 + p * 0.72;
        this.castLabel = `🔥 龍口蓄力光球 (${Math.max(0, this.stateTimer).toFixed(1)}s · 即將發射餘燼光束！)`;

        // 嘴巴裡凝聚並急速膨脹旋轉的熾熱蓄力光球！
        if (this.chargeOrb) {
          this.chargeOrb.visible = true;
          this.chargeOrb.position.set(mouth.x, mouth.y, mouth.z);
          const sc = 0.18 + p * 1.48 + Math.sin(this.animTime * 28) * 0.08;
          this.chargeOrb.scale.setScalar(sc);
          this.chargeOrb.ring1.rotation.z += dt * (4 + p * 10);
          this.chargeOrb.ring1.rotation.x += dt * 3;
          this.chargeOrb.ring2.rotation.y -= dt * (5 + p * 12);
        }
        // 周遭火星向龍口光球倒吸凝聚
        if (Math.random() < 0.85) {
          const a = Math.random() * Math.PI * 2;
          const r = 2.6 * (1 - p * 0.55) + 0.6;
          game.spawnParticle(
            mouth.x + Math.cos(a) * r,
            mouth.y + (Math.random() - 0.5) * r,
            mouth.z + Math.sin(a) * r,
            Math.random() < 0.5 ? 0xfde047 : 0xff5500,
            0.28, 0.35
          );
        }

        if (this.stateTimer <= 0) {
          this.subState = 'sweep';
          this.stateTimer = 2.35;
          if (this.chargeOrb) this.chargeOrb.scale.setScalar(0.95);
          global.Sound.playGaleGust();
          global.Sound.playBossSlam();
          game.shakeTime = 0.32;
          game.shakePower = 0.55;

          // 建立「一條筆直的雷射光束」（中心白金核心線＋外層熾橙光柱，沿 +Z 長度 1，再動態縮放對齊落點！）
          const beamGrp = new THREE.Group();
          const coreGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.0, 10, 1, true);
          coreGeo.rotateX(Math.PI / 2);
          coreGeo.translate(0, 0, 0.5);
          const coreMat = new THREE.MeshBasicMaterial({
            color: 0xfef9c3,
            transparent: true,
            opacity: 0.96,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const outerGeo = new THREE.CylinderGeometry(0.64, 0.72, 1.0, 12, 1, true);
          outerGeo.rotateX(Math.PI / 2);
          outerGeo.translate(0, 0, 0.5);
          const outerMat = new THREE.MeshBasicMaterial({
            color: 0xff4500,
            transparent: true,
            opacity: 0.72,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          beamGrp.add(new THREE.Mesh(coreGeo, coreMat), new THREE.Mesh(outerGeo, outerMat));
          this.breathBeam = beamGrp;
          this.scene.add(beamGrp);

          // 光束直射地面的熾熱焦灼撞擊光爆點
          const impGrp = new THREE.Group();
          const impCore = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 10, 8),
            new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          const impRingGeo = new THREE.RingGeometry(0.9, 2.1, 20);
          impRingGeo.rotateX(-Math.PI / 2);
          const impRing = new THREE.Mesh(
            impRingGeo,
            new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          impRing.position.y = 0.15;
          impGrp.add(impCore, impRing);
          this.breathImpact = impGrp;
          this.scene.add(impGrp);
        }
      } else if (this.subState === 'sweep') {
        const p = 1 - Math.max(0, this.stateTimer / 2.35);
        this.breathCurYaw = this.breathStartYaw + p * 1.48;
        this.facingYaw = this.breathCurYaw;
        this.jawGroup.rotation.x = 0.92;
        this.castLabel = `🔥 餘燼光束掃射中 (${Math.max(0, this.stateTimer).toFixed(1)}s)`;

        const curMouth = this._getMouthWorldPos();
        if (this.chargeOrb) {
          this.chargeOrb.visible = true;
          this.chargeOrb.position.set(curMouth.x, curMouth.y, curMouth.z);
          this.chargeOrb.scale.setScalar(0.85 + Math.sin(this.animTime * 36) * 0.12);
          this.chargeOrb.ring1.rotation.z += dt * 14;
        }

        // 精準計算雷射光束射在地面的「唯一落點」(hitX, hitY, hitZ)！
        const curHitDist = this.breathHitDist + Math.sin(p * Math.PI) * 3.5;
        const hitX = this.x + Math.sin(this.facingYaw) * curHitDist;
        const hitZ = this.z + Math.cos(this.facingYaw) * curHitDist;
        const hitY = this.world.getHeight(hitX, hitZ) + 0.12;
        const beamLen = Math.hypot(hitX - curMouth.x, hitY - curMouth.y, hitZ - curMouth.z) || 1;

        if (this.breathBeam) {
          this.breathBeam.position.set(curMouth.x, curMouth.y, curMouth.z);
          this.breathBeam.lookAt(hitX, hitY, hitZ);
          this.breathBeam.scale.set(1, 1, beamLen);
        }
        if (this.breathImpact) {
          this.breathImpact.position.set(hitX, hitY, hitZ);
          this.breathImpact.rotation.y += dt * 10;
        }

        // 只有雷射光線「實際射到的落點」才會燒起來並留下燃燒餘燼帶！
        this.breathPatchAcc += dt;
        if (this.breathPatchAcc >= 0.11) {
          this.breathPatchAcc = 0;
          this._spawnEmberPatch(hitX, hitZ);
          game.spawnParticle(hitX, hitY + 0.4, hitZ, Math.random() < 0.5 ? 0xfde047 : 0xff4500, 0.34, 0.5);
        }

        // 雷射直擊玩家判定
        this.breathDirectTick -= dt;
        if (this.breathDirectTick <= 0 && Math.hypot(player.x - hitX, player.z - hitZ) <= 2.7) {
          this.breathDirectTick = 0.3;
          if (game.damagePlayer(90, 0, 0)) {
            game.addFloatingText(player.x, player.y + 2.7, player.z, '-90 (餘燼光束直擊!)', '#fde047', 19);
          }
        }

        if (this.stateTimer <= 0) {
          this._clearBreathBeam();
          this.jawGroup.rotation.x = 0.12;
          this.subState = 'recover';
          this.stateTimer = 0.8;
          this.castLabel = '';
        }
      } else {
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 1.9;
        }
      }
    }

    _spawnEmberPatch(x, z) {
      if (this.emberPatches.length >= 34) {
        const old = this.emberPatches.shift();
        if (old && old.mesh && old.mesh.parent) this.scene.remove(old.mesh);
      }
      const gy = this.world.getHeight(x, z);
      const grp = new THREE.Group();
      grp.position.set(x, gy + 0.16, z);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xff4500,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(2.45, 16), mat);
      disc.rotation.x = -Math.PI / 2;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 1.55, 5),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      flame.position.y = 0.72;
      grp.add(disc, flame);
      this.scene.add(grp);
      this.emberPatches.push({ mesh: grp, mat, x, z, radius: 2.5, life: 8.0, tickCd: 0.15 });
    }

    // ==================== 特色機制 3：骸骨重組（30% 血散架暴露餘燼核心，3 秒未打爆則回血 +5500 進入狂暴！） ====================
    _triggerReassemble(game) {
      this.reassembleTriggered = true;
      this._clearTelegraphs();
      this._clearBreathBeam();
      this.state = 'reassemble';
      this.subState = 'scattered';
      this.stateTimer = 3.0; // 精準 3 秒打爆核心視窗！
      this.coreHp = this.coreMaxHp;
      this.coreHitRing.visible = true;
      this.coreGroup.position.set(0, 1.4, 0.5);
      global.Sound.playBossSlam();
      game.shakeTime = 0.5;
      game.shakePower = 0.85;
      game.addFloatingText(this.x, this.y + 6.5, this.z, '💀 骸骨散架！3 秒內打爆餘燼核心！', '#fde047', 24);
      game.showToast('【骸骨重組】骨龍散架成白骨堆！3 秒內全力輸出打爆中央【餘燼核心】，否則將回血並狂暴！');
    }

    _updateReassemble(dt, player, game) {
      this.stateTimer -= dt;
      // 所有白骨散落在地面上，只留中央跳動的橘紅核心！
      for (const bp of this.boneParts) {
        bp.obj.position.x += (bp.scatterX - bp.obj.position.x) * Math.min(1, dt * 8);
        bp.obj.position.y += (0.55 - bp.obj.position.y) * Math.min(1, dt * 8);
        bp.obj.position.z += (bp.scatterZ - bp.obj.position.z) * Math.min(1, dt * 8);
        bp.obj.rotation.x += (bp.scatterRotX - bp.obj.rotation.x) * Math.min(1, dt * 6);
        bp.obj.rotation.z += (bp.scatterRotZ - bp.obj.rotation.z) * Math.min(1, dt * 6);
      }
      this.coreHitRing.rotation.z += dt * 4.0;
      const rem = Math.max(0, this.stateTimer);
      this.castLabel = `🔥 骸骨重組倒數 ${rem.toFixed(1)}s · 餘燼核心 ${Math.ceil(this.coreHp)} / ${this.coreMaxHp}`;

      if (this.stateTimer <= 0) {
        // 3 秒到未打爆核心：白骨重組回血 +5500 並進入二階狂暴燼滅形態！
        this.coreHitRing.visible = false;
        this.coreGroup.position.set(0, 3.6, 0.5);
        this._restoreBonePositions(1.0);
        const healAmt = 5500;
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
        this.enraged = true;
        this.state = 'chase';
        this.skillCooldown = 1.2;
        this.castLabel = '';
        global.Sound.playLevelUp();
        global.Sound.playBossSlam();
        game.shakeTime = 0.55;
        game.shakePower = 0.92;
        game.addFloatingText(this.x, this.y + 7.5, this.z, `🔥 骸骨重組成功！+${healAmt} HP · 狂暴！`, '#ef4444', 25);
        game.showToast('未能及時擊破餘燼核心！【萬骸骨龍・燼滅】重組回血 +5500 並進入二階狂暴（傷害 360）！');
      }
    }

    _updateFieldHazards(dt, player, game) {
      // 0. 3D 泥土碎石飛濺與地面塵煙圈物理動畫
      for (let i = this.dirtChunks.length - 1; i >= 0; i--) {
        const dc = this.dirtChunks[i];
        dc.life -= dt;
        if (dc.life <= 0) {
          if (dc.mesh && dc.mesh.parent) this.scene.remove(dc.mesh);
          dc.mat.dispose();
          this.dirtChunks.splice(i, 1);
          continue;
        }
        const ratio = dc.life / dc.maxLife;
        if (dc.isRing) {
          const p = 1 - ratio;
          dc.mesh.scale.setScalar(1 + p * dc.maxScale);
          dc.mat.opacity = ratio * 0.55;
        } else {
          dc.vy -= 18.0 * dt;
          dc.mesh.position.x += dc.vx * dt;
          dc.mesh.position.y += dc.vy * dt;
          dc.mesh.position.z += dc.vz * dt;
          dc.mesh.rotation.x += dt * 7;
          dc.mesh.rotation.z += dt * 5;
          dc.mat.opacity = Math.min(1, ratio * 1.4);
        }
      }

      // 1. 骨牢鎖地：巨骨尖刺從地板依序破土冒出＋物理約束＋2.6 秒後引爆！
      if (this.prison) {
        const pr = this.prison;
        pr.age += dt;
        pr.life -= dt;
        if (pr.ribs) {
          for (const r of pr.ribs) {
            const tRise = Math.max(0, Math.min(1, (pr.age - r.delay) / 0.34));
            if (tRise > 0.02 && !r.splashed) {
              r.splashed = true;
              this._spawnDirtSplash(r.wx, r.wz, 1); // 每根骨刺破土而出時激起泥土飛濺！
            }
            // 帶一點破土衝出回彈感（easeOutBack）
            const c1 = 1.7;
            const c3 = c1 + 1;
            const ease = tRise <= 0 ? 0 : 1 + c3 * Math.pow(tRise - 1, 3) + c1 * Math.pow(tRise - 1, 2);
            r.mesh.position.y = -3.4 + ease * 6.2; // -3.4 → 2.8
            const sy = 0.18 + Math.min(1.06, ease) * 0.82;
            const sxz = 0.65 + tRise * 0.35;
            r.mesh.scale.set(sxz, Math.max(0.18, sy), sxz);
          }
        }
        const dx = player.x - pr.cx;
        const dz = player.z - pr.cz;
        const dist = Math.hypot(dx, dz) || 0.01;
        // 如果玩家在骨牢範圍內（dist < radius + 0.5），阻擋步行走出骨牢——但按 R 瞬間移動可直接跳出牢外！
        if (dist < pr.radius + 0.5 && dist > pr.radius - 0.9) {
          player.x = pr.cx + (dx / dist) * (pr.radius - 0.9);
          player.z = pr.cz + (dz / dist) * (pr.radius - 0.9);
          player.y = this.world.getHeight(player.x, player.z);
          player.mesh.position.set(player.x, player.y, player.z);
        }
        if (!pr.blasted) {
          pr.blastTimer -= dt;
          if (pr.floorWarn) pr.floorWarn.material.opacity = 0.22 + (1 - Math.max(0, pr.blastTimer / 2.6)) * 0.48;
          if (pr.blastTimer <= 0) {
            pr.blasted = true;
            global.Sound.playBossSlam();
            for (let i = 0; i < 24; i++) {
              const a = (i / 24) * Math.PI * 2;
              game.spawnParticle(pr.cx + Math.cos(a) * 4, this.world.getHeight(pr.cx, pr.cz) + 1.2, pr.cz + Math.sin(a) * 4, 0xf97316, 0.34, 0.7);
            }
            if (Math.hypot(player.x - pr.cx, player.z - pr.cz) <= pr.radius) {
              const dmg = this.getCurrentDamage();
              if (game.damagePlayer(dmg, 0, 0)) {
                game.addFloatingText(player.x, player.y + 2.8, player.z, `-${dmg} (骨牢餘燼爆破!)`, '#ef4444', 23);
              }
            } else {
              game.addFloatingText(player.x, player.y + 2.6, player.z, '成功逃出骨牢!', '#67e8f9', 18);
            }
          }
        }
        if (pr.life <= 0) this._clearPrison();
      }

      // 2. 餘燼吐息留下的燃燒餘燼帶（踩到每 0.5s 扣 65 血！）
      for (let i = this.emberPatches.length - 1; i >= 0; i--) {
        const ep = this.emberPatches[i];
        ep.life -= dt;
        ep.tickCd -= dt;
        ep.mat.opacity = Math.min(0.72, ep.life * 0.25);
        if (ep.tickCd <= 0 && Math.hypot(player.x - ep.x, player.z - ep.z) <= ep.radius) {
          ep.tickCd = 0.5;
          if (game.damagePlayer(65, 0, 0)) {
            game.addFloatingText(player.x, player.y + 2.5, player.z, '-65 (餘燼灼燒)', '#fb923c', 17);
          }
        }
        if (ep.life <= 0) {
          if (ep.mesh && ep.mesh.parent) this.scene.remove(ep.mesh);
          ep.mat.dispose();
          this.emberPatches.splice(i, 1);
        }
      }
    }

    takeDamage(rawDamage, game) {
      if (this.dead) return null;
      if (!this.engaged) {
        this.engaged = true;
        this.state = 'chase';
      }
      this.hurtFlash = 0.14;

      // 若正在「骸骨重組」中，玩家攻擊直接轟擊中央【餘燼核心】！
      if (this.state === 'reassemble') {
        this.coreHp = Math.max(0, this.coreHp - rawDamage);
        this.hp = Math.max(1, this.hp - Math.round(rawDamage * 0.35));
        if (this.coreHp <= 0) {
          // 3 秒內打爆核心！阻止回血與狂暴，額外造成 2500 碎核重創並眩暈 2.5 秒！
          this.coreHitRing.visible = false;
          this.coreGroup.position.set(0, 3.6, 0.5);
          this._restoreBonePositions(1.0);
          this.hp = Math.max(0, this.hp - 2500);
          this.state = 'stunned';
          this.stunTimer = 2.5;
          if (game) {
            global.Sound.playLevelUp();
            game.shakeTime = 0.55;
            game.shakePower = 0.95;
            game.addFloatingText(this.x, this.y + 6.5, this.z, '💥 餘燼核心碎裂！-2500 & 眩暈!', '#fde047', 25);
            game.showToast('成功在 3 秒內打爆【餘燼核心】！阻止骸骨重組與狂暴，造成 2500 爆發傷害並眩暈骨龍！');
          }
          if (this.hp <= 0) {
            this.dead = true;
            this._clearTelegraphs();
            this._clearBreathBeam();
            this._clearPrison();
            if (this.mesh.parent) this.scene.remove(this.mesh);
          }
          return { dmg: rawDamage + 2500, isCoreBreak: true, isArmored: false };
        }
        return { dmg: rawDamage, isCoreHit: true, isArmored: false };
      }

      this.hp = Math.max(0, this.hp - rawDamage);
      // 血量首次跌落至 30%（6600）以下 → 立即觸發【骸骨重組】二階段！
      if (!this.reassembleTriggered && this.hp > 0 && this.hp <= this.maxHp * 0.3) {
        if (game) this._triggerReassemble(game);
      }

      if (this.hp <= 0) {
        this.dead = true;
        this._clearTelegraphs();
        this._clearBreathBeam();
        this._clearPrison();
        if (this.mesh.parent) this.scene.remove(this.mesh);
      }
      return { dmg: rawDamage, isArmored: false };
    }

    resetForRematch() {
      this._clearTelegraphs();
      this._clearBreathBeam();
      this._clearPrison();
      this._clearEmberPatches();
      this._restoreBonePositions(1.0);
      this.body.position.y = 0;
      this.coreHitRing.visible = false;
      this.coreGroup.position.set(0, 3.6, 0.5);
      this.x = this.spawnX;
      this.z = this.spawnZ;
      this.y = this.world.getHeight(this.x, this.z);
      this.jumpY = 0;
      this.knockVx = 0;
      this.knockVz = 0;
      this.hp = this.maxHp;
      this.coreHp = this.coreMaxHp;
      this.enraged = false;
      this.reassembleTriggered = false;
      this.dead = false;
      this.engaged = false;
      this.state = 'idle';
      this.subState = '';
      this.castLabel = '';
      this.skillCooldown = 1.8;
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.visible = true;
      if (!this.mesh.parent) this.scene.add(this.mesh);
    }
  }

  global.BoneDragonBoss3D = BoneDragonBoss3D;
})(window);
