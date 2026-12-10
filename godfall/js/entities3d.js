// 3D 玩家、召喚光劍、三段 3D 斬擊特效、五種立體一級小怪、3D 麻煩技能與裝備光柱
(function (global) {
  const { PLAYER_BASE, COMBO_MOVES, MONSTER_TYPES, getExpRequired } = global.GameData;

  function disposeGroup(scene, group) {
    if (!group) return;
    scene.remove(group);
  }

  // ==================== 3D 玩家（墜落的管理者） ====================
  class Player3D {
    constructor(scene) {
      this.scene = scene;
      this.x = 0;
      this.y = 0;
      this.z = 0;
      this.vx = 0;
      this.vz = 0;
      this.radius = PLAYER_BASE.radius;
      this.facingYaw = 0; // 弧度：0 表示面向 +Z（atan2(dx, dz)）
      this.walkCycle = 0;

      // 核心成長屬性（嚴格對應設定）
      this.level = 1;
      this.exp = 0;
      this.expToNext = getExpRequired(1);
      this.baseDamage = PLAYER_BASE.baseDamage;       // 10
      this.baseMaxHp = PLAYER_BASE.maxHp;             // 100
      this.baseHpRegen = PLAYER_BASE.hpRegen;         // 5/s
      this.baseMaxEnergy = PLAYER_BASE.maxEnergy;     // 100
      this.baseEnergyRegen = PLAYER_BASE.energyRegen; // 15/s
      this.baseMoveSpeed = PLAYER_BASE.moveSpeed;

      this.hp = this.baseMaxHp;
      this.energy = this.baseMaxEnergy;

      // 裝備與背包
      this.equipped = { weapon: null, armor: null, accessory: null, boots: null };
      this.inventory = [];
      this.kills = 0;
      this.shards = 0;
      this.essence = 0; // 歷練精華（每升 1 級獲得 1 點，於增強面板自由消費）
      this.upgradeCounts = { dmg: 0, hp: 0, en: 0, enRegen: 0, time: 0, teleport: 0 };

      // 召喚・劍 連擊狀態
      this.comboStep = 0;
      this.comboResetTimer = 0;
      this.attackCooldown = 0;
      this.attackAnimTimer = 0;
      this.activeSlashMove = null;
      this.swordGlowTimer = 0;
      this.attackYaw = 0;

      // 瞬步閃避
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.dashMaxCooldown = 1.6;
      this.dashDirX = 0;
      this.dashDirZ = 1;

      // 九大古神權能【時間之力】（基礎：200 能量，世界 0.70x 10.0 秒，冷卻 15.0 秒；可升級最多 20 次）
      this.timePowerUnlocked = false;
      this.timePowerLevel = 0;
      this.timePowerMaxLevel = 20;
      this.timeSlowTimer = 0;
      this.timeSlowCooldown = 0;
      this.timeSlowCost = 200;

      // 時間法則進階用法【時間加速】（抹除時間之神殘魂解鎖；長按 T 加快自己速度）
      // 基礎：1.5 倍速、持續 10.0 秒、耗能 200；每次升級 速度 +0.1、持續 +0.5s、耗能 -5（最多 20 次）
      this.timeAccelUnlocked = false;
      this.timeAccelLevel = 0;
      this.timeAccelMaxLevel = 20;
      this.timeAccelTimer = 0;
      this.timeAccelCooldown = 0;
      this.timeAccelMaxCooldown = 12.0;

      // 空間權能【瞬間移動】（完成村莊事件解鎖：基礎冷卻 15s、最遠 30m、耗能 50；最多升級 20 次）
      this.teleportUnlocked = false;
      this.teleportLevel = 0;
      this.teleportMaxLevel = 20;
      this.teleportCooldown = 0;

      // 空間法則進階用法【空間之手】（擊敗鬼族族長讀完創世者卷軸解鎖；長按 R 舉起敵人；20 級後可再升級 20 次）
      // 基礎消耗 100 能量、持續 3.0 秒；每次升級耗能 -2、持續 +0.2s，最多升級 20 次
      this.spaceHandUnlocked = false;
      this.spaceHandLevel = 0;
      this.spaceHandMaxLevel = 20;
      this.spaceHandCooldown = 0;
      this.spaceHandMaxCooldown = 8.0;

      // 自然之神（小神）能力【吹風】（擊敗世界守衛者獲得；無法升級，將敵人擊退吹飛 20 公尺）
      this.windUnlocked = false;
      this.windCooldown = 0;
      this.windMaxCooldown = 6.0;

      // 管理權能進化【萬劍召喚】（擊敗死寂大陸【萬骸骨龍・燼滅】解鎖；按 X 背後浮現 14+ 把光劍自動齊射前方敵人！）
      this.myriadSwordsUnlocked = false;
      this.myriadSwordsLevel = 0;
      this.myriadSwordsMaxLevel = 10;
      this.myriadSwordsCooldown = 0;
      this.myriadSwordsCost = 80;
      this.windCost = 30;
      this.windPushDistance = 20;

      // 外力與減益
      this.godMode = false;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;
      this.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0, timeFreeze: 0, aging: 0 };

      this._buildMesh();
    }

    _buildMesh() {
      const root = new THREE.Group();
      this.mesh = root;

      const bodyGroup = new THREE.Group();
      this.bodyGroup = bodyGroup;
      root.add(bodyGroup);

      // 深藍神官長袍與披風
      const robeMat = new THREE.MeshStandardMaterial({
        color: 0x1e2b3e,
        roughness: 0.65,
        metalness: 0.15,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf0cf85,
        roughness: 0.3,
        metalness: 0.72,
        emissive: 0x3d2e10,
        emissiveIntensity: 0.25,
      });
      const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });

      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 1.18, 12), robeMat);
      robe.position.y = 0.66;
      robe.castShadow = true;
      robe.receiveShadow = true;
      bodyGroup.add(robe);

      // 金色下擺與腰帶
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.04, 8, 20), goldMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.14;
      bodyGroup.add(trim);

      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), goldMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = 0.86;
      bodyGroup.add(belt);

      // 背後飄逸神權披風
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.05, 0.08), robeMat);
      cape.position.set(0, 0.78, -0.32);
      cape.rotation.x = 0.18;
      cape.castShadow = true;
      this.capeMesh = cape;
      bodyGroup.add(cape);

      // 金色肩甲
      const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), goldMat);
      shoulderL.position.set(-0.4, 1.24, 0);
      shoulderL.scale.set(1.1, 0.75, 0.9);
      const shoulderR = shoulderL.clone();
      shoulderR.position.x = 0.4;
      bodyGroup.add(shoulderL, shoulderR);

      // 胸口管理核心晶體
      const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cyanGlowMat);
      chestCore.position.set(0, 1.12, 0.33);
      bodyGroup.add(chestCore);

      // 頭部與深藍金邊神官兜帽（神秘墜落管理者造型）
      const skinMat = new THREE.MeshStandardMaterial({
        color: 0xdcb092,
        roughness: 0.82,
        metalness: 0.02,
      });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.255, 16, 14), skinMat);
      head.position.set(0, 1.53, 0.02);
      head.castShadow = true;
      bodyGroup.add(head);

      // 兜帽陰影下隱約露出的發光管理者雙瞳
      const irisMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x082f49 });
      [-1, 1].forEach((side) => {
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), irisMat);
        iris.scale.set(1.15, 0.72, 0.5);
        iris.position.set(side * 0.085, 1.52, 0.245);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), pupilMat);
        pupil.position.set(side * 0.085, 1.52, 0.262);
        bodyGroup.add(iris, pupil);
      });

      // 兜帽材質（外層深藍絨布、內層深暗陰影）
      const hoodOuterMat = new THREE.MeshStandardMaterial({
        color: 0x1b2940,
        roughness: 0.74,
        metalness: 0.12,
        side: THREE.DoubleSide,
      });
      const hoodInnerMat = new THREE.MeshStandardMaterial({
        color: 0x0b1220,
        roughness: 0.95,
        side: THREE.BackSide,
      });

      const hoodGroup = new THREE.Group();
      hoodGroup.position.set(0, 1.55, 0);
      bodyGroup.add(hoodGroup);

      // 兜帽主體圓罩（開口朝向 +Z 臉部，帽簷微壓出神秘陰影）
      const hoodShellGeo = new THREE.SphereGeometry(0.355, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.72);
      const hoodShell = new THREE.Mesh(hoodShellGeo, hoodOuterMat);
      hoodShell.rotation.x = -Math.PI / 2 + 0.16;
      hoodShell.scale.set(1.04, 1.1, 1.06);
      hoodShell.castShadow = true;
      hoodGroup.add(hoodShell);

      // 內側暗影襯裡（增強帽簷深邃感）
      const hoodLining = new THREE.Mesh(
        new THREE.SphereGeometry(0.33, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68),
        hoodInnerMat
      );
      hoodLining.rotation.x = -Math.PI / 2 + 0.16;
      hoodLining.scale.set(1.02, 1.08, 1.04);
      hoodGroup.add(hoodLining);

      // 經典奇幻尖尾帽尖（往後微垂，背後視角線條俐落）
      const hoodTail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 12), hoodOuterMat);
      hoodTail.position.set(0, 0.02, -0.34);
      hoodTail.rotation.x = -Math.PI / 2 - 0.36;
      hoodTail.castShadow = true;
      this.hoodTailMesh = hoodTail;
      hoodGroup.add(hoodTail);

      // 帽簷金色滾邊（環繞前臉開口）
      const hoodTrim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.024, 8, 28), goldMat);
      hoodTrim.position.set(0, -0.04, 0.21);
      hoodTrim.rotation.x = -0.16;
      hoodTrim.scale.set(0.96, 1.08, 1.0);
      hoodGroup.add(hoodTrim);

      // 帽頂中央金色神紋脊線
      const hoodSpine = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.016, 6, 20, Math.PI * 0.85), goldMat);
      hoodSpine.rotation.y = Math.PI / 2;
      hoodSpine.rotation.z = -0.35;
      hoodSpine.position.set(0, 0.02, -0.03);
      hoodGroup.add(hoodSpine);

      // 兜帽領口披肩（無縫銜接頸部與肩甲）
      const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 0.3, 14), hoodOuterMat);
      cowl.position.set(0, -0.28, -0.02);
      cowl.castShadow = true;
      hoodGroup.add(cowl);

      const cowlGoldRim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.026, 8, 22), goldMat);
      cowlGoldRim.rotation.x = Math.PI / 2;
      cowlGoldRim.position.set(0, -0.41, -0.02);
      hoodGroup.add(cowlGoldRim);

      // 領口青晶神權扣環
      const claspGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), cyanGlowMat);
      claspGem.position.set(0, -0.32, 0.39);
      hoodGroup.add(claspGem);

      // 帽簷下若隱若現的一點深藍碎瀏海
      const hairPeepMat = new THREE.MeshStandardMaterial({ color: 0x24345c, roughness: 0.6 });
      [-1, 1].forEach((side) => {
        const strand = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 6), hairPeepMat);
        strand.position.set(side * 0.14, 0.08, 0.23);
        strand.rotation.x = Math.PI - 0.25;
        strand.rotation.z = side * 0.2;
        hoodGroup.add(strand);
      });

      // 碎裂金色神環（懸浮於背後，象徵墜落的管理者）
      const haloGroup = new THREE.Group();
      haloGroup.position.set(0, 1.48, -0.42);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xf6d88b,
        transparent: true,
        opacity: 0.72,
      });
      const seg1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.025, 8, 24, Math.PI * 1.15), haloMat);
      const seg2 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.025, 8, 16, Math.PI * 0.52), haloMat);
      seg2.rotation.z = Math.PI * 1.32;
      haloGroup.add(seg1, seg2);
      this.haloGroup = haloGroup;
      bodyGroup.add(haloGroup);

      // 腳底減益視覺指示（藤蔓束縛環 / 黏液減速環）
      this.vineVisual = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.08, 8, 18),
        new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.7 })
      );
      this.vineVisual.rotation.x = Math.PI / 2;
      this.vineVisual.position.y = 0.25;
      this.vineVisual.visible = false;
      root.add(this.vineVisual);

      this.slimeVisual = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.92, 20),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
      );
      this.slimeVisual.rotation.x = -Math.PI / 2;
      this.slimeVisual.position.y = 0.08;
      this.slimeVisual.visible = false;
      root.add(this.slimeVisual);

      // 【時間之力】開啟時的 3D 金紫時鐘魔法環
      this.timeRingGroup = new THREE.Group();
      this.timeRingGroup.position.y = 0.14;
      const tOuter = new THREE.Mesh(
        new THREE.RingGeometry(1.55, 1.72, 36),
        new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      tOuter.rotation.x = -Math.PI / 2;
      const tInner = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.18, 12),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      tInner.rotation.x = -Math.PI / 2;
      this.timeRingGroup.add(tOuter, tInner);
      this.timeRingGroup.visible = false;
      root.add(this.timeRingGroup);

      // 過場用：全盛管理者一瞬恢復實力的金色完整神環與通天神柱
      this.fullPowerGroup = new THREE.Group();
      const fullHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.055, 10, 36),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending })
      );
      fullHalo.position.set(0, 1.55, -0.45);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.8, 34, 18, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      pillar.position.y = 17;
      const divineLight = new THREE.PointLight(0xfef08a, 3.5, 22);
      divineLight.position.set(0, 2.2, 0.4);
      this.fullPowerGroup.add(fullHalo, pillar, divineLight);
      this.fullPowerGroup.visible = false;
      root.add(this.fullPowerGroup);

      // 3D 【召喚・劍】實體（懸浮光刃）
      this.swordPivot = new THREE.Group();
      this.swordPivot.position.set(0, 1.1, 0);
      root.add(this.swordPivot);

      const swordGroup = new THREE.Group();
      this.swordMesh = swordGroup;

      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xa5f3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.6,
        transparent: true,
        opacity: 0.92,
      });
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.25, 0.045), bladeMat);
      blade.position.y = 1.32;
      swordGroup.add(blade);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 4), bladeMat);
      tip.position.y = 2.62;
      tip.rotation.y = Math.PI / 4;
      swordGroup.add(tip);

      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.12), goldMat);
      guard.position.y = 0.2;
      swordGroup.add(guard);

      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.48, 8), goldMat);
      hilt.position.y = -0.06;
      swordGroup.add(hilt);

      const swordLight = new THREE.PointLight(0x67e8f9, 0.9, 6.5);
      swordLight.position.y = 1.4;
      swordGroup.add(swordLight);
      this.swordLight = swordLight;

      this.swordPivot.add(swordGroup);
      this.scene.add(root);
    }

    getEquipBonus(key) {
      let total = 0;
      for (const slot of Object.keys(this.equipped)) {
        const item = this.equipped[slot];
        if (item && item.stats[key]) total += item.stats[key];
      }
      return total;
    }

    getTotalDamage() {
      const base = this.baseDamage + this.getEquipBonus('damage');
      // 老化減益：攻擊力減半！
      return this.debuffs.aging > 0 ? Math.max(1, Math.round(base * 0.5)) : base;
    }
    getMaxHp() { return this.baseMaxHp + this.getEquipBonus('maxHp'); }
    getHpRegen() { return Number((this.baseHpRegen + this.getEquipBonus('hpRegen')).toFixed(1)); }
    getMaxEnergy() { return this.baseMaxEnergy + this.getEquipBonus('maxEnergy'); }
    getEnergyRegen() { return this.baseEnergyRegen + this.getEquipBonus('energyRegen'); }
    getResist() { return Math.min(0.65, this.getEquipBonus('resist') / 100); }

    // 【時間之力】動態數值（每次升級：冷卻 -0.5s、時長 +0.2s、倍率 -0.02×，最多 20 次）
    getTimeSlowCooldown() { return Number((15.0 - this.timePowerLevel * 0.5).toFixed(1)); }
    getTimeSlowDuration() { return Number((10.0 + this.timePowerLevel * 0.2).toFixed(1)); }
    getTimeSlowScale() { return Number((0.70 - this.timePowerLevel * 0.02).toFixed(2)); }

    // 【時間加速】動態數值（基礎：1.5×、10.0s、耗能 200；每次升級：速度 +0.1、持續 +0.5s、耗能 -5）
    getTimeAccelSpeed() { return Number((1.5 + this.timeAccelLevel * 0.1).toFixed(1)); }
    getTimeAccelDuration() { return Number((10.0 + this.timeAccelLevel * 0.5).toFixed(1)); }
    getTimeAccelCost() { return Math.max(20, 200 - this.timeAccelLevel * 5); }

    // 【瞬間移動】動態數值（每次升級：冷卻 -0.5s、距離 +1m、耗能 -1，最多 20 次）
    getTeleportCooldown() { return Number((15.0 - this.teleportLevel * 0.5).toFixed(1)); }
    getTeleportRange() { return 30 + this.teleportLevel; }
    getTeleportCost() { return Math.max(1, 50 - this.teleportLevel); }

    // 【空間之手】動態數值（原本耗能 100、持續 3.0s；每次升級耗能 -2、持續 +0.2s，最多再升級 20 次）
    getSpaceHandCost() { return Math.max(10, 100 - this.spaceHandLevel * 2); }
    getSpaceHandDuration() { return Number((3.0 + this.spaceHandLevel * 0.2).toFixed(1)); }

    // 【萬劍召喚】動態數值（基礎 14 把光劍、每劍 1.80×、冷卻 10.0s；每級 +2 劍、+0.15×、冷卻 -0.4s）
    getMyriadSwordCount() { return 14 + this.myriadSwordsLevel * 2; }
    getMyriadSwordMult() { return Number((1.8 + this.myriadSwordsLevel * 0.15).toFixed(2)); }
    getMyriadSwordCooldown() { return Number(Math.max(4.0, 10.0 - this.myriadSwordsLevel * 0.4).toFixed(1)); }

    setFullPowerMode(active) {
      if (this.fullPowerGroup) this.fullPowerGroup.visible = !!active;
    }

    getMoveSpeed() {
      let spd = this.baseMoveSpeed + this.getEquipBonus('moveSpeed');
      if (this.debuffs.slow > 0) {
        const slowFactor = 0.45 * (1 - this.getResist() * 0.6);
        spd *= (1 - slowFactor);
      }
      if (this.debuffs.aging > 0) {
        spd *= 0.5; // 老化：移動速度減半！
      }
      if (this.timeAccelTimer > 0) {
        spd *= this.getTimeAccelSpeed(); // 時間加速：自身移動速度倍增！
      }
      return spd;
    }

    update(dt, time, moveVec, world) {
      // 自然回復
      const maxHp = this.getMaxHp();
      const maxEn = this.getMaxEnergy();
      if (this.hp < maxHp) this.hp = Math.min(maxHp, this.hp + this.getHpRegen() * dt);
      if (this.energy < maxEn) this.energy = Math.min(maxEn, this.energy + this.getEnergyRegen() * dt);

      if (this.attackCooldown > 0) this.attackCooldown -= dt;
      if (this.attackAnimTimer > 0) this.attackAnimTimer -= dt;
      if (this.swordGlowTimer > 0) this.swordGlowTimer -= dt;
      if (this.dashCooldown > 0) this.dashCooldown -= dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.timeSlowTimer > 0) {
        this.timeSlowTimer = Math.max(0, this.timeSlowTimer - dt);
        if (this.timeSlowTimer <= 0) {
          // 能力結束後進入冷卻（基礎 15 秒，隨升級遞減至 5 秒）
          this.timeSlowCooldown = this.getTimeSlowCooldown();
        }
      } else if (this.timeSlowCooldown > 0) {
        this.timeSlowCooldown = Math.max(0, this.timeSlowCooldown - dt);
      }
      if (this.timeAccelTimer > 0) {
        this.timeAccelTimer = Math.max(0, this.timeAccelTimer - dt);
        if (this.timeAccelTimer <= 0) {
          this.timeAccelCooldown = this.timeAccelMaxCooldown;
        }
      } else if (this.timeAccelCooldown > 0) {
        this.timeAccelCooldown = Math.max(0, this.timeAccelCooldown - dt);
      }
      if (this.teleportCooldown > 0) {
        this.teleportCooldown = Math.max(0, this.teleportCooldown - dt);
      }
      if (this.spaceHandCooldown > 0) {
        this.spaceHandCooldown = Math.max(0, this.spaceHandCooldown - dt);
      }
      if (this.windCooldown > 0) {
        this.windCooldown = Math.max(0, this.windCooldown - dt);
      }
      if (this.myriadSwordsCooldown > 0) {
        this.myriadSwordsCooldown = Math.max(0, this.myriadSwordsCooldown - dt);
      }

      if (this.comboResetTimer > 0) {
        this.comboResetTimer -= dt;
        if (this.comboResetTimer <= 0) this.comboStep = 0;
      }

      for (const k of Object.keys(this.debuffs)) {
        if (this.debuffs[k] > 0) this.debuffs[k] = Math.max(0, this.debuffs[k] - dt);
      }

      // 移動（被時間之神【時間禁止】凍結 5 秒期間完全動彈不得！）
      if (this.debuffs.timeFreeze > 0) {
        this.dashTimer = 0;
        this.vx = 0;
        this.vz = 0;
      } else if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        this.vx = this.dashDirX * 26;
        this.vz = this.dashDirZ * 26;
      } else if (this.debuffs.root > 0) {
        this.vx = 0;
        this.vz = 0;
      } else {
        const spd = this.getMoveSpeed() * (this.attackAnimTimer > 0 ? 0.62 : 1.0);
        this.vx = moveVec.x * spd;
        this.vz = moveVec.z * spd;
      }

      this.x += (this.vx + this.knockVx) * dt;
      this.z += (this.vz + this.knockVz) * dt;
      this.knockVx *= Math.pow(0.001, dt);
      this.knockVz *= Math.pow(0.001, dt);

      const hitEdge = world.constrainEntity(this, true);
      this.y = world.getHeight(this.x, this.z);

      // 角色面向（攻擊時鎖定出劍方向，平常順暢轉向移動方向）
      const speedHoriz = Math.hypot(this.vx, this.vz);
      if (this.attackAnimTimer > 0) {
        this.facingYaw = this._lerpAngle(this.facingYaw, this.attackYaw, Math.min(1, dt * 22));
      } else if (speedHoriz > 0.4) {
        const targetYaw = Math.atan2(this.vx, this.vz);
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 12));
        this.walkCycle += dt * 11;
      }

      // 更新 3D 模型位置與動作
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.y = this.facingYaw;

      const bob = speedHoriz > 0.4 ? Math.abs(Math.sin(this.walkCycle)) * 0.14 : Math.sin(time * 2.5) * 0.04;
      this.bodyGroup.position.y = bob;
      this.capeMesh.rotation.x = 0.18 + (speedHoriz > 0.4 ? 0.25 + Math.sin(this.walkCycle * 2) * 0.08 : Math.sin(time * 3) * 0.04);
      if (this.hoodTailMesh) {
        this.hoodTailMesh.rotation.x = -Math.PI / 2 - 0.36 + (speedHoriz > 0.4 ? 0.16 + Math.sin(this.walkCycle * 2) * 0.05 : Math.sin(time * 2.5) * 0.03);
      }
      this.haloGroup.rotation.z = time * 0.85;

      this.vineVisual.visible = this.debuffs.root > 0;
      this.slimeVisual.visible = this.debuffs.slow > 0;
      if (this.timeRingGroup) {
        this.timeRingGroup.visible = this.timeSlowTimer > 0;
        if (this.timeSlowTimer > 0) {
          this.timeRingGroup.rotation.y = -time * 1.1;
        }
      }

      // 更新 3D 召喚劍位置與揮砍軌道
      this._updateSwordVisual(time);

      return hitEdge;
    }

    _updateSwordVisual(time) {
      if (this.attackAnimTimer > 0 && this.activeSlashMove) {
        const move = this.activeSlashMove;
        const p = 1 - this.attackAnimTimer / move.duration;
        this.swordLight.intensity = 2.0;
        this.swordMesh.position.set(0, 0, 0.95);
        this.swordMesh.rotation.set(Math.PI / 2, 0, 0); // 劍尖朝向 +Z 前方

        if (move.slashType === 'horizontal') {
          // 一式・平砍：由右向左寬幅水平橫斬
          const sweep = -1.35 + p * 2.7;
          this.swordPivot.rotation.set(0, sweep, 0.08);
        } else if (move.slashType === 'upward') {
          // 二式・上挑：由左下往右上銳利挑斬
          const sweep = 1.2 - p * 2.4;
          this.swordPivot.rotation.set(-0.22 + p * 0.45, sweep * 0.85, 0.95);
        } else {
          // 三式・斜砍：由右上往左下華麗重斬
          const sweep = -1.55 + p * 3.1;
          this.swordPivot.rotation.set(0.2 - p * 0.4, sweep, -0.66);
        }
      } else {
        // 待機懸浮於右後方肩側，緩緩上下呼吸飄動
        this.swordPivot.rotation.set(0, 0, 0);
        this.swordMesh.position.set(0.85, 0.25 + Math.sin(time * 3.5) * 0.14, -0.55);
        this.swordMesh.rotation.set(0.28, 0.2, -0.42 + Math.sin(time * 2.2) * 0.06);
        this.swordLight.intensity = this.swordGlowTimer > 0 ? 1.2 : 0.65;
      }
    }

    _lerpAngle(a, b, t) {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return a + diff * t;
    }

    tryDash(moveVec) {
      if (this.debuffs.timeFreeze > 0) return false;
      if (this.dashCooldown > 0 || this.dashTimer > 0) return false;
      this.debuffs.root = 0; // 瞬步掙脫藤蔓
      const len = Math.hypot(moveVec.x, moveVec.z);
      if (len > 0.1) {
        this.dashDirX = moveVec.x / len;
        this.dashDirZ = moveVec.z / len;
      } else {
        this.dashDirX = Math.sin(this.facingYaw);
        this.dashDirZ = Math.cos(this.facingYaw);
      }
      this.facingYaw = Math.atan2(this.dashDirX, this.dashDirZ);
      this.dashTimer = 0.16;
      this.dashCooldown = this.dashMaxCooldown;
      return true;
    }

    // 施展【時間之力】：消耗 200 能量，依目前回想次數套用時長、流速與冷卻
    tryTimeSlow() {
      if (!this.timePowerUnlocked) return 'locked';
      if (this.timeSlowTimer > 0) return 'active';
      if (this.timeSlowCooldown > 0) return 'cooldown';
      if (this.energy < this.timeSlowCost) {
        return this.getMaxEnergy() < this.timeSlowCost ? 'low_max_energy' : 'no_energy';
      }
      this.energy -= this.timeSlowCost;
      this.timeSlowTimer = this.getTimeSlowDuration();
      return 'ok';
    }

    // 長按 T 施展【時間加速】（初始 1.5 倍速、持續 10 秒、消耗 200 能量）
    tryTimeAccel() {
      if (!this.timeAccelUnlocked) return { status: 'locked' };
      if (this.timeAccelTimer > 0) return { status: 'active' };
      if (this.timeAccelCooldown > 0) return { status: 'cooldown', remaining: this.timeAccelCooldown };
      const cost = this.getTimeAccelCost();
      if (this.getMaxEnergy() < cost) return { status: 'low_max_energy', cost };
      if (this.energy < cost) return { status: 'no_energy', cost };
      this.energy -= cost;
      this.timeAccelTimer = this.getTimeAccelDuration();
      return { status: 'ok', speed: this.getTimeAccelSpeed(), duration: this.timeAccelTimer, cost };
    }

    // 施展【瞬間移動】：消耗 50(-1/lv) 能量，瞬移至目標點（最遠 30(+1/lv) 公尺），冷卻 15(-0.5/lv) 秒
    tryTeleport(targetX, targetZ, world) {
      if (!this.teleportUnlocked) return { status: 'locked' };
      if (this.teleportCooldown > 0) return { status: 'cooldown', remaining: this.teleportCooldown };
      const cost = this.getTeleportCost();
      if (this.energy < cost) return { status: 'no_energy', cost };

      const fromX = this.x;
      const fromY = this.y;
      const fromZ = this.z;
      const dx = targetX - fromX;
      const dz = targetZ - fromZ;
      const dist = Math.hypot(dx, dz);
      const maxRange = this.getTeleportRange();
      const clampedDist = Math.min(dist, maxRange);

      let nx = Math.sin(this.facingYaw);
      let nz = Math.cos(this.facingYaw);
      if (dist > 0.25) {
        nx = dx / dist;
        nz = dz / dist;
      }

      const destDist = dist > 0.25 ? clampedDist : maxRange * 0.65;
      this.x = fromX + nx * destDist;
      this.z = fromZ + nz * destDist;
      world.constrainEntity(this, true);
      this.y = world.getHeight(this.x, this.z);
      this.facingYaw = Math.atan2(nx, nz);
      this.debuffs.root = 0; // 瞬移可掙脫束縛
      this.knockVx = 0;
      this.knockVz = 0;

      this.energy -= cost;
      this.teleportCooldown = this.getTeleportCooldown();
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.y = this.facingYaw;

      return { status: 'ok', fromX, fromY, fromZ, toX: this.x, toY: this.y, toZ: this.z };
    }

    // 施展空間法則進階用法【空間之手】（長按 R 直接將前方敵人舉到半空中定身，初始耗能 100、持續 3.0s）
    trySpaceHand(yaw) {
      if (!this.spaceHandUnlocked) return { status: 'locked' };
      if (this.spaceHandCooldown > 0) return { status: 'cooldown', remaining: this.spaceHandCooldown };
      const cost = this.getSpaceHandCost();
      if (this.energy < cost) return { status: 'no_energy', cost };
      this.energy -= cost;
      this.spaceHandCooldown = this.spaceHandMaxCooldown;
      if (yaw !== undefined) this.facingYaw = yaw;
      return { status: 'ok', duration: this.getSpaceHandDuration(), cost, yaw: this.facingYaw };
    }

    // 施展自然之神（小神）能力【吹風】（不可升級，耗能 30、冷卻 6 秒，吹飛敵人 20 公尺）
    tryWindGust(yaw) {
      if (!this.windUnlocked) return { status: 'locked' };
      if (this.windCooldown > 0) return { status: 'cooldown', remaining: this.windCooldown };
      if (this.energy < this.windCost) return { status: 'no_energy', cost: this.windCost };
      this.energy -= this.windCost;
      this.windCooldown = this.windMaxCooldown;
      if (yaw !== undefined) this.facingYaw = yaw;
      return { status: 'ok', yaw: this.facingYaw };
    }

    // 施展管理權能進化【萬劍召喚】（按 X 背後浮現 14+ 把星輝光劍，依序高速齊射自動鎖定前方敵人！）
    tryMyriadSwords(yaw) {
      if (!this.myriadSwordsUnlocked) return { status: 'locked' };
      if (this.debuffs.timeFreeze > 0) return { status: 'frozen' };
      if (this.myriadSwordsCooldown > 0) return { status: 'cooldown', remaining: this.myriadSwordsCooldown };
      if (this.energy < this.myriadSwordsCost) return { status: 'no_energy', cost: this.myriadSwordsCost };
      this.energy -= this.myriadSwordsCost;
      this.myriadSwordsCooldown = this.getMyriadSwordCooldown();
      if (yaw !== undefined) this.facingYaw = yaw;
      return {
        status: 'ok',
        yaw: this.facingYaw,
        count: this.getMyriadSwordCount(),
        mult: this.getMyriadSwordMult(),
        cost: this.myriadSwordsCost,
      };
    }

    tryAttack(targetYaw) {
      if (this.debuffs.timeFreeze > 0) return null; // 時間禁止中無法揮劍
      if (this.attackCooldown > 0) return null;
      const move = COMBO_MOVES[this.comboStep];
      if (this.energy < move.energyCost) return 'no_energy';

      this.energy -= move.energyCost;
      const fuzzPenalty = this.debuffs.fuzz > 0 ? 1.28 : 1.0;
      const agingPenalty = this.debuffs.aging > 0 ? 2.0 : 1.0; // 老化：攻擊速度減半（冷卻加倍）
      const accelBoost = this.timeAccelTimer > 0 ? this.getTimeAccelSpeed() : 1.0; // 時間加速：揮劍攻速同步倍增！
      this.attackCooldown = (move.cooldown * fuzzPenalty * agingPenalty) / accelBoost;
      this.attackAnimTimer = move.duration / accelBoost;
      this.activeSlashMove = move;
      this.attackYaw = targetYaw !== undefined ? targetYaw : this.facingYaw;
      this.facingYaw = this.attackYaw;
      this.swordGlowTimer = 1.6;

      // 揮劍前踏衝力
      if (this.debuffs.root <= 0) {
        const lunge = move.index === 2 ? 6.2 : 3.2;
        this.knockVx += Math.sin(this.attackYaw) * lunge;
        this.knockVz += Math.cos(this.attackYaw) * lunge;
      }

      const executed = move;
      this.comboStep = (this.comboStep + 1) % COMBO_MOVES.length;
      this.comboResetTimer = 1.2;
      return executed;
    }

    takeDamage(amount, pushX, pushZ, canKill) {
      if (this.dashTimer > 0 || this.godMode) return false;
      const actual = Math.max(1, Math.round(amount));
      this.hp = canKill ? Math.max(0, this.hp - actual) : Math.max(1, this.hp - actual);
      this.hurtFlash = 0.22;
      const resist = 1 - this.getResist() * 0.65;
      this.knockVx += (pushX || 0) * resist;
      this.knockVz += (pushZ || 0) * resist;
      return true;
    }

    applyPush(pushX, pushZ) {
      const resist = 1 - this.getResist() * 0.65;
      this.knockVx += pushX * resist;
      this.knockVz += pushZ * resist;
    }

    gainExp(amount) {
      this.exp += amount;
      let levelsGained = 0;
      while (this.exp >= this.expToNext) {
        this.exp -= this.expToNext;
        this.level += 1;
        this.expToNext = getExpRequired(this.level);
        this.essence += 1; // 每變強一級獲得 1 點歷練精華
        levelsGained += 1;
      }
      return levelsGained;
    }
  }

  // ==================== 3D 三段召喚劍斬擊光弧 ====================
  class SlashEffect3D {
    constructor(scene, x, y, z, yaw, move) {
      this.scene = scene;
      this.move = move;
      this.maxLife = move.duration + 0.1;
      this.life = this.maxLife;

      const group = new THREE.Group();
      group.position.set(x, y + 1.1, z);
      group.rotation.y = yaw;

      // 主光弧扇面：幾何體先轉至 XZ 平面並對齊 +Z 正前方
      const arcGroup = new THREE.Group();
      const outerR = move.range * 0.94;
      const innerR = move.range * (move.index === 2 ? 0.36 : 0.48);

      const mainGeo = new THREE.RingGeometry(innerR, outerR, 28, 1, -move.arc * 0.5, move.arc);
      mainGeo.rotateX(Math.PI / 2);
      mainGeo.rotateY(-Math.PI / 2);
      const mainMat = new THREE.MeshBasicMaterial({
        color: move.colorPrimary,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mainMesh = new THREE.Mesh(mainGeo, mainMat);
      arcGroup.add(mainMesh);

      // 內層金色邊緣光弧
      const rimGeo = new THREE.RingGeometry(outerR * 0.86, outerR * 1.03, 28, 1, -move.arc * 0.48, move.arc * 0.96);
      rimGeo.rotateX(Math.PI / 2);
      rimGeo.rotateY(-Math.PI / 2);
      const rimMat = new THREE.MeshBasicMaterial({
        color: move.colorSecondary,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      arcGroup.add(rimMesh);

      // 依三段招式傾斜立體斬擊平面
      if (move.slashType === 'horizontal') {
        arcGroup.rotation.z = 0.08;
      } else if (move.slashType === 'upward') {
        arcGroup.rotation.z = 1.02;
        arcGroup.rotation.x = -0.35;
      } else {
        // 三式・斜砍：大角度重斬 + 額外交叉光痕與地面震盪環
        arcGroup.rotation.z = -0.68;
        arcGroup.rotation.x = 0.16;

        const shockGeo = new THREE.RingGeometry(0.4, 0.9, 32);
        const shockMat = new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        this.shockRing = new THREE.Mesh(shockGeo, shockMat);
        this.shockRing.rotation.x = -Math.PI / 2;
        this.shockRing.position.set(0, -0.92, 1.5);
        group.add(this.shockRing);
      }

      group.add(arcGroup);
      this.arcGroup = arcGroup;
      this.mats = [mainMat, rimMat];
      this.mesh = group;
      scene.add(group);
    }

    update(dt) {
      this.life -= dt;
      const p = 1 - Math.max(0, this.life / this.maxLife);
      const fade = Math.max(0, 1 - p * p);
      const sc = 0.85 + p * 0.25;
      this.arcGroup.scale.set(sc, sc, sc);
      for (const m of this.mats) m.opacity = fade * 0.88;

      if (this.shockRing) {
        const s = 1 + p * 5.2;
        this.shockRing.scale.set(s, s, 1);
        this.shockRing.material.opacity = fade * 0.75;
      }

      if (this.life <= 0) {
        disposeGroup(this.scene, this.mesh);
        return false;
      }
      return true;
    }
  }

  // ==================== 五種 3D 魔物（支援 Lv.1 / Lv.2 / Lv.3 / Lv.4 對應倍數數值） ====================
  class Monster3D {
    constructor(scene, typeId, x, z, world, level) {
      this.scene = scene;
      this.def = MONSTER_TYPES[typeId];
      this.typeId = typeId;
      this.level = level || 1;
      const mult = this.level; // Lv.1=1x ... Lv.8=8x, Lv.20~22=20x~22x
      const scaleTable = { 1: 1.0, 2: 1.22, 3: 1.36, 4: 1.5, 5: 1.62, 6: 1.75, 7: 1.88, 8: 2.02, 20: 2.18, 21: 2.28, 22: 2.4 };
      this.baseScale = scaleTable[this.level] || Math.min(2.45, 1 + (this.level - 1) * 0.12);

      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;
      this.jumpVy = 0;

      this.vx = 0;
      this.vz = 0;
      this.knockVx = 0;
      this.knockVz = 0;
      this.radius = this.def.radius * Math.min(2.35, 1 + (this.level - 1) * 0.14);
      this.maxHp = this.def.maxHp * mult;
      this.hp = this.maxHp;
      this.damage = this.def.damage * mult;
      this.expReward = this.def.exp * mult;
      this.dead = false;

      this.animPhase = Math.random() * Math.PI * 2;
      this.hurtFlash = 0;
      this.attackCd = 0.6 + Math.random() * 0.7;
      this.gimmickCd = 1.8 + Math.random() * 2.2;
      this.wanderAngle = Math.random() * Math.PI * 2;
      this.wanderTimer = 1 + Math.random() * 2;

      this.armoredTimer = 0;
      this.panicTimer = 0;
      this.rollTimer = 0;
      this.rollDirX = 0;
      this.rollDirZ = 1;
      this.hitCount = 0;

      this.bodyMats = [];
      this._buildMesh();
      if (this.level >= 2) {
        this.visual.scale.setScalar(this.baseScale);
        const auraColors = {
          2: 0xfacc15, 3: 0x38bdf8, 4: 0xf43f5e, 5: 0xa855f7, 6: 0xfde047, 7: 0x2dd4bf, 8: 0xffffff,
          20: 0xcbd5e1, 21: 0xf97316, 22: 0xe11d48,
        };
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.95 * this.baseScale * 0.85, 1.18 * this.baseScale * 0.88, 22),
          new THREE.MeshBasicMaterial({ color: auraColors[this.level] || 0xfacc15, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.08;
        this.mesh.add(ring);
      }
      this.mesh.position.set(this.x, this.y, this.z);
      scene.add(this.mesh);
    }

    _buildMesh() {
      const root = new THREE.Group();
      this.mesh = root;
      const visual = new THREE.Group();
      this.visual = visual;
      root.add(visual);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

      if (this.typeId === 'slime') {
        // 1. 3D 史萊姆：晶瑩半透明翠藍果凍穹頂 + 內部核心氣泡
        const jellyMat = new THREE.MeshPhongMaterial({
          color: 0x34d399,
          emissive: 0x065f46,
          emissiveIntensity: 0.25,
          shininess: 110,
          specular: 0xd1fae5,
          transparent: true,
          opacity: 0.86,
        });
        this.bodyMats.push(jellyMat);
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.82, 18, 14), jellyMat);
        body.scale.set(1.06, 0.84, 1.06);
        body.position.y = 0.65;
        body.castShadow = true;
        visual.add(body);

        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.75 })
        );
        core.position.set(0, 0.62, 0);
        visual.add(core);

        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
        eyeL.position.set(-0.24, 0.72, 0.72);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.24;
        visual.add(eyeL, eyeR);
      } else if (this.typeId === 'fluff') {
        // 2. 3D 毛怪：層疊蓬鬆米白毛球 + 垂耳 + 閃亮大眼
        const furMat = new THREE.MeshStandardMaterial({ color: 0xf1dec1, roughness: 0.95 });
        const earMat = new THREE.MeshStandardMaterial({ color: 0xd2b185, roughness: 0.9 });
        this.bodyMats.push(furMat);

        const main = new THREE.Mesh(new THREE.SphereGeometry(0.76, 14, 12), furMat);
        main.position.y = 0.82;
        main.castShadow = true;
        visual.add(main);

        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), furMat);
          puff.position.set(Math.cos(a) * 0.52, 0.76 + (i % 2) * 0.16, Math.sin(a) * 0.52);
          puff.castShadow = true;
          visual.add(puff);
        }

        const earL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), earMat);
        earL.scale.set(0.65, 1.4, 0.65);
        earL.position.set(-0.62, 1.32, 0.05);
        earL.rotation.z = 0.45;
        const earR = earL.clone();
        earR.position.x = 0.62;
        earR.rotation.z = -0.45;
        visual.add(earL, earR);

        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), eyeMat);
        eyeL.position.set(-0.24, 0.94, 0.72);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.24;
        visual.add(eyeL, eyeR);
      } else if (this.typeId === 'grassball') {
        // 3. 3D 草球：葉片與野花纏繞的立體草球
        const ballGroup = new THREE.Group();
        ballGroup.position.y = 0.82;
        this.rollBody = ballGroup;
        visual.add(ballGroup);

        const baseMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 });
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.8 });
        this.bodyMats.push(baseMat, leafMat);

        const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), baseMat);
        core.castShadow = true;
        ballGroup.add(core);

        for (let i = 0; i < 12; i++) {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 4), leafMat);
          const phi = Math.acos(1 - (2 * (i + 0.5)) / 12);
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          leaf.position.set(
            Math.sin(phi) * Math.cos(theta) * 0.68,
            Math.cos(phi) * 0.68,
            Math.sin(phi) * Math.sin(theta) * 0.68
          );
          leaf.lookAt(leaf.position.clone().multiplyScalar(2));
          leaf.rotateX(Math.PI / 2);
          ballGroup.add(leaf);
        }

        // 裝飾黃花
        const flower = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.2, 0),
          new THREE.MeshBasicMaterial({ color: 0xfde047 })
        );
        flower.position.set(0.25, 0.78, 0.2);
        ballGroup.add(flower);

        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
        eyeL.position.set(-0.24, 0.1, 0.72);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.24;
        ballGroup.add(eyeL, eyeR);
      } else if (this.typeId === 'earthball') {
        // 4. 3D 土球：泥岩多面體 + 苔蘚 + 繞行浮石 + 硬化護盾殼
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x9a5b37, roughness: 0.92, flatShading: true });
        this.bodyMats.push(rockMat);

        const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), rockMat);
        rock.position.y = 0.92;
        rock.castShadow = true;
        visual.add(rock);

        const moss = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 8, 6),
          new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.95 })
        );
        moss.scale.set(1.2, 0.42, 1.1);
        moss.position.set(-0.15, 1.72, 0);
        visual.add(moss);

        // 3 顆懸浮繞行碎石
        this.orbitRocks = new THREE.Group();
        this.orbitRocks.position.y = 0.95;
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), rockMat);
          pebble.position.set(Math.cos(a) * 1.35, Math.sin(a * 2) * 0.25, Math.sin(a) * 1.35);
          this.orbitRocks.add(pebble);
        }
        visual.add(this.orbitRocks);

        // 琥珀發光眼
        const amberEye = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), amberEye);
        eyeL.position.set(-0.28, 1.0, 0.84);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.28;
        visual.add(eyeL, eyeR);

        // 縮殼硬化立體護盾
        this.shieldMesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.32, 1),
          new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.34,
            wireframe: false,
          })
        );
        this.shieldMesh.position.y = 0.95;
        this.shieldMesh.visible = false;
        const wire = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.34, 1),
          new THREE.MeshBasicMaterial({ color: 0xfde047, wireframe: true, transparent: true, opacity: 0.85 })
        );
        this.shieldMesh.add(wire);
        visual.add(this.shieldMesh);
      } else if (this.typeId === 'airman') {
        // 5. 3D 空氣人：半透明淡青氣流靈體 + 雙層旋轉風環
        const airMat = new THREE.MeshPhongMaterial({
          color: 0xdff5ff,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.38,
          transparent: true,
          opacity: 0.68,
          shininess: 90,
        });
        this.bodyMats.push(airMat);
        this.airMat = airMat;

        const torso = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 12), airMat);
        torso.rotation.x = Math.PI;
        torso.position.y = 1.05;
        visual.add(torso);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), airMat);
        head.position.y = 1.85;
        visual.add(head);

        const ringMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 });
        this.windRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 24), ringMat);
        this.windRing1.position.y = 1.25;
        this.windRing1.rotation.x = Math.PI / 2 + 0.3;
        this.windRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 8, 20), ringMat);
        this.windRing2.position.y = 0.82;
        this.windRing2.rotation.x = Math.PI / 2 - 0.35;
        visual.add(this.windRing1, this.windRing2);

        const cyanEye = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), cyanEye);
        eyeL.position.set(-0.14, 1.88, 0.35);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.14;
        visual.add(eyeL, eyeR);
      }
    }

    update(dt, time, player, world, game) {
      this.animPhase += dt * 4.5;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.attackCd > 0) this.attackCd -= dt;
      if (this.gimmickCd > 0) this.gimmickCd -= dt;
      if (this.armoredTimer > 0) this.armoredTimer -= dt;
      if (this.panicTimer > 0) this.panicTimer -= dt;
      if (this.spaceLiftTimer > 0) {
        this.mesh.rotation.y += dt * 3.2;
        return; // 被【空間之手】舉在半空中時完全定身動彈不得！
      }

      // 簡易垂直物理（二式上挑浮空 & 史萊姆跳躍）
      if (this.jumpY > 0 || this.jumpVy !== 0) {
        this.jumpY += this.jumpVy * dt;
        this.jumpVy -= 18 * dt;
        if (this.jumpY <= 0) {
          this.jumpY = 0;
          this.jumpVy = 0;
        }
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const nx = dx / dist;
      const nz = dz / dist;

      let moveX = 0;
      let moveZ = 0;
      let speed = this.def.speed;

      if (this.armoredTimer > 0) {
        speed = 0.4;
      } else if (this.rollTimer > 0) {
        this.rollTimer -= dt;
        moveX = this.rollDirX;
        moveZ = this.rollDirZ;
        speed = 11.2;
        if (Math.random() < 0.35) game.spawnParticle(this.x, this.y + 0.5, this.z, 0xa3e635, 0.18, 0.35);
      } else if (this.panicTimer > 0) {
        moveX = Math.sin(this.wanderAngle);
        moveZ = Math.cos(this.wanderAngle);
        speed = 7.4;
      } else if (dist < 22) {
        moveX = nx;
        moveZ = nz;
        if (this.gimmickCd <= 0 && dist < 13) {
          this._triggerGimmick(player, dx, dz, dist, nx, nz, game);
        }
      } else {
        this.wanderTimer -= dt;
        if (this.wanderTimer <= 0) {
          this.wanderTimer = 1.6 + Math.random() * 2.5;
          this.wanderAngle = Math.random() * Math.PI * 2;
        }
        moveX = Math.sin(this.wanderAngle) * 0.45;
        moveZ = Math.cos(this.wanderAngle) * 0.45;
      }

      if (this.typeId === 'slime' && dist < 14 && Math.random() < dt * 0.42) {
        game.spawnHazard('slime', this.x, this.z, 2.3, 4.4);
      }

      this.vx = moveX * speed;
      this.vz = moveZ * speed;
      this.x += (this.vx + this.knockVx) * dt;
      this.z += (this.vz + this.knockVz) * dt;
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      world.constrainEntity(this, false);
      // 魔物不得闖入晨霧村莊安全區（依原位置向外徑向推離，避免擋到北方的 Lv.3 / Lv.4 魔物）
      if (world.isInVillageSafeZone && world.isInVillageSafeZone(this.x, this.z)) {
        const vx = this.x - world.villageCenter.x;
        const vz = this.z - world.villageCenter.z;
        const vd = Math.hypot(vx, vz) || 1;
        const safeR = world.villageSafeRadius + 6;
        this.x = world.villageCenter.x + (vx / vd) * safeR;
        this.z = world.villageCenter.z + (vz / vd) * safeR;
      }
      this.y = world.getHeight(this.x, this.z);

      // 近身碰撞輕傷（Lv.2 傷害為 Lv.1 的兩倍）
      const hitDist = this.radius + player.radius;
      if (dist < hitDist) {
        const overlap = hitDist - dist;
        this.x -= nx * overlap * 0.6;
        this.z -= nz * overlap * 0.6;
        if (this.attackCd <= 0) {
          this.attackCd = 1.35;
          const pushPower = this.rollTimer > 0 ? 12 : 4.2;
          const hit = player.takeDamage(this.damage, nx * pushPower, nz * pushPower);
          if (hit) {
            game.addFloatingText(player.x, player.y + 2.3, player.z, `-${this.damage}`, '#fda4af', 15);
          }
        }
      }

      // 更新 3D 模型動畫與受擊閃白
      this.mesh.position.set(this.x, this.y + this.jumpY, this.z);
      if (Math.hypot(this.vx, this.vz) > 0.2) {
        this.mesh.rotation.y = Math.atan2(this.vx, this.vz);
      }

      const flashColor = this.hurtFlash > 0 ? 0xff7a7a : 0x000000;
      for (const m of this.bodyMats) {
        if (m.emissive && this.typeId !== 'airman' && this.typeId !== 'slime') {
          m.emissive.setHex(flashColor);
        }
      }

      // 專屬立體動態
      if (this.typeId === 'slime') {
        const s = Math.sin(this.animPhase * 1.8) * 0.1;
        const bs = this.baseScale || 1.0;
        this.visual.scale.set(bs * (1 + s), bs * (1 - s), bs * (1 + s));
      } else if (this.typeId === 'fluff') {
        this.visual.position.y = Math.abs(Math.sin(this.animPhase * 1.6)) * 0.25;
      } else if (this.typeId === 'grassball' && this.rollBody) {
        this.rollBody.rotation.x += dt * (this.rollTimer > 0 ? 14 : 2.5);
      } else if (this.typeId === 'earthball') {
        if (this.orbitRocks) this.orbitRocks.rotation.y = time * 1.8;
        if (this.shieldMesh) {
          this.shieldMesh.visible = this.armoredTimer > 0;
          this.shieldMesh.rotation.y = time * 1.4;
        }
      } else if (this.typeId === 'airman') {
        this.visual.position.y = Math.sin(this.animPhase * 1.3) * 0.25;
        if (this.windRing1) this.windRing1.rotation.z = time * 4.2;
        if (this.windRing2) this.windRing2.rotation.z = -time * 3.4;
        if (this.airMat) {
          this.airMat.opacity = this.hurtFlash > 0 ? 0.95 : 0.36 + 0.42 * (0.5 + 0.5 * Math.sin(this.animPhase * 1.4));
        }
      }
    }

    _triggerGimmick(player, dx, dz, dist, nx, nz, game) {
      if (this.typeId === 'slime') {
        this.gimmickCd = 3.5 + Math.random() * 1.4;
        this.jumpVy = 6.2;
        game.spawnHazard('slime', this.x, this.z, 2.7, 5.0);
        const side = Math.random() < 0.5 ? 1 : -1;
        this.knockVx += (-nz * side - nx * 0.45) * 8.5;
        this.knockVz += (nx * side - nz * 0.45) * 8.5;
        global.Sound.playGimmick('slime');
      } else if (this.typeId === 'fluff') {
        this.gimmickCd = 3.6 + Math.random() * 1.5;
        game.spawnHazard('fuzz', this.x + nx * 1.2, this.z + nz * 1.2, 2.9, 4.4);
        for (let i = 0; i < 8; i++) game.spawnParticle(this.x, this.y + 1.1, this.z, 0xfff8e6, 0.24, 0.65);
        global.Sound.playGimmick('fuzz');
      } else if (this.typeId === 'grassball') {
        this.gimmickCd = 3.6 + Math.random() * 1.4;
        if (Math.random() < 0.52) {
          this.rollTimer = 0.72;
          this.rollDirX = nx;
          this.rollDirZ = nz;
          game.addFloatingText(this.x, this.y + 2.0, this.z, '翻滾衝撞!', '#bef264', 13);
        } else {
          game.spawnHazard('vine', player.x, player.z, 2.0, 1.9);
          game.addFloatingText(this.x, this.y + 2.0, this.z, '草藤束縛!', '#a3e635', 13);
        }
        global.Sound.playGimmick('grass');
      } else if (this.typeId === 'earthball') {
        this.gimmickCd = 4.2 + Math.random() * 1.5;
        if (dist < 6.5) {
          game.spawnHazard('tremor', this.x, this.z, 6.2, 0.5);
          player.applyPush(nx * 16, nz * 16);
          game.addFloatingText(this.x, this.y + 2.2, this.z, '震地震退!', '#fdba74', 14);
          global.Sound.playGimmick('stone');
        }
        this.armoredTimer = 2.0;
      } else if (this.typeId === 'airman') {
        this.gimmickCd = 3.2 + Math.random() * 1.4;
        if (dist < 7.8) {
          game.spawnHazard('wind', this.x, this.z, 6.5, 0.42);
          player.applyPush(nx * 18, nz * 18);
          game.addFloatingText(player.x, player.y + 2.4, player.z, '被微風吹開!', '#bae6fd', 13);
        }
        for (let i = 0; i < 8; i++) game.spawnParticle(this.x, this.y + 1.2, this.z, 0xe0f2fe, 0.22, 0.45);
        const sideAngle = Math.atan2(dx, dz) + (Math.random() < 0.5 ? 1.35 : -1.35);
        this.x += Math.sin(sideAngle) * 5.2;
        this.z += Math.cos(sideAngle) * 5.2;
        global.Sound.playGimmick('wind');
      }
    }

    takeDamage(rawDamage, pushX, pushZ, lift, game) {
      const isArmored = this.armoredTimer > 0;
      const dmg = isArmored ? Math.max(1, Math.round(rawDamage * 0.5)) : rawDamage;
      this.hp -= dmg;
      this.hurtFlash = 0.16;
      this.hitCount += 1;

      const kbFactor = isArmored ? 0.3 : 1.0;
      this.knockVx += pushX * kbFactor;
      this.knockVz += pushZ * kbFactor;
      if (lift && !isArmored) this.jumpVy = Math.max(this.jumpVy, lift);

      if (this.hp > 0) {
        if (this.typeId === 'slime' && Math.random() < 0.65) {
          game.spawnHazard('slime', this.x, this.z, 2.2, 4.0);
        } else if (this.typeId === 'fluff') {
          this.panicTimer = 0.9;
          this.wanderAngle = Math.atan2(pushX, pushZ) + (Math.random() - 0.5) * 1.4;
          if (Math.random() < 0.6) game.spawnHazard('fuzz', this.x, this.z, 2.5, 3.8);
        } else if (this.typeId === 'earthball' && this.hitCount === 2 && this.armoredTimer <= 0) {
          this.armoredTimer = 1.9;
          game.addFloatingText(this.x, this.y + 2.2, this.z, '硬化縮殼!', '#fcd34d', 13);
          global.Sound.playGimmick('stone');
        } else if (this.typeId === 'airman' && Math.random() < 0.38) {
          const a = Math.random() * Math.PI * 2;
          this.knockVx += Math.sin(a) * 11;
          this.knockVz += Math.cos(a) * 11;
        }
      }

      if (this.hp <= 0) {
        this.dead = true;
        disposeGroup(this.scene, this.mesh);
      }
      return { dmg, isArmored };
    }
  }

  // ==================== 3D 地面與空中麻煩效果 ====================
  class Hazard3D {
    constructor(scene, kind, x, z, radius, duration, world) {
      this.scene = scene;
      this.kind = kind;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.radius = radius;
      this.maxLife = duration;
      this.life = duration;
      this.age = 0;
      this.triggered = false;

      const group = new THREE.Group();
      group.position.set(x, this.y + 0.08, z);

      if (kind === 'slime') {
        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(radius, 22),
          new THREE.MeshPhongMaterial({
            color: 0x10b981,
            emissive: 0x059669,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.58,
            shininess: 90,
            side: THREE.DoubleSide,
          })
        );
        disc.rotation.x = -Math.PI / 2;
        group.add(disc);
        this.fadeMat = disc.material;
      } else if (kind === 'fuzz') {
        const mat = new THREE.MeshStandardMaterial({
          color: 0xfff8e6,
          transparent: true,
          opacity: 0.72,
          roughness: 1,
        });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), mat);
          puff.position.set(Math.cos(a) * radius * 0.4, 0.9 + (i % 2) * 0.45, Math.sin(a) * radius * 0.4);
          group.add(puff);
        }
        this.fadeMat = mat;
      } else if (kind === 'vine') {
        const warn = new THREE.Mesh(
          new THREE.RingGeometry(radius * 0.78, radius, 24),
          new THREE.MeshBasicMaterial({ color: 0xbef264, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
        );
        warn.rotation.x = -Math.PI / 2;
        group.add(warn);
        this.warnMesh = warn;

        const vines = new THREE.Group();
        const vMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 });
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const coil = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.35, 6), vMat);
          coil.position.set(Math.cos(a) * 0.75, 0.55, Math.sin(a) * 0.75);
          coil.rotation.z = Math.cos(a) * 0.35;
          coil.rotation.x = -Math.sin(a) * 0.35;
          vines.add(coil);
        }
        vines.visible = false;
        group.add(vines);
        this.vinesMesh = vines;
      } else if (kind === 'tremor' || kind === 'wind') {
        const col = kind === 'tremor' ? 0xfbbf24 : 0xe0f2fe;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.95, 32),
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.86,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = kind === 'wind' ? 0.9 : 0.14;
        group.add(ring);
        this.ringMesh = ring;
        this.fadeMat = ring.material;
      }

      this.mesh = group;
      scene.add(group);
    }

    update(dt, player, game) {
      this.life -= dt;
      this.age += dt;
      const dist = Math.hypot(player.x - this.x, player.z - this.z);

      if (this.kind === 'slime') {
        if (dist < this.radius) player.debuffs.slow = Math.max(player.debuffs.slow, 0.35);
        if (this.fadeMat) this.fadeMat.opacity = 0.58 * Math.min(1, this.life / 0.8);
      } else if (this.kind === 'fuzz') {
        this.mesh.rotation.y += dt * 0.8;
        this.mesh.position.y = this.y + 0.1 + Math.sin(this.age * 2.5) * 0.25;
        if (dist < this.radius) {
          if (player.debuffs.fuzz <= 0.1) {
            game.addFloatingText(player.x, player.y + 2.4, player.z, '哈啾! 攻速下降', '#fef08a', 13);
          }
          player.debuffs.fuzz = Math.max(player.debuffs.fuzz, 2.2);
        }
        if (this.fadeMat) this.fadeMat.opacity = 0.72 * Math.min(1, this.life / 0.8);
      } else if (this.kind === 'vine') {
        if (!this.triggered && this.age >= 0.38) {
          this.triggered = true;
          if (this.warnMesh) this.warnMesh.visible = false;
          if (this.vinesMesh) this.vinesMesh.visible = true;
          if (dist < this.radius + 0.4 && player.dashTimer <= 0) {
            const dur = 0.95 * (1 - player.getResist() * 0.55);
            player.debuffs.root = Math.max(player.debuffs.root, dur);
            game.addFloatingText(player.x, player.y + 2.4, player.z, '藤蔓束縛!', '#bef264', 14);
          }
        }
      } else if (this.ringMesh) {
        const p = 1 - Math.max(0, this.life / this.maxLife);
        const s = 1 + p * this.radius;
        this.ringMesh.scale.set(s, s, 1);
        this.fadeMat.opacity = (1 - p) * 0.86;
      }

      if (this.life <= 0) {
        disposeGroup(this.scene, this.mesh);
        return false;
      }
      return true;
    }
  }

  // ==================== 3D 掉落裝備寶珠＋直衝天際光柱 ====================
  class LootDrop3D {
    constructor(scene, item, x, z, world) {
      this.scene = scene;
      this.item = item;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.vx = (Math.random() - 0.5) * 6;
      this.vz = (Math.random() - 0.5) * 6;
      this.age = 0;
      this.collected = false;

      const rar = item.rarity;
      const group = new THREE.Group();
      group.position.set(x, this.y, z);

      // 稀有度沖天光柱
      const beamH = 4.2 + rar.tier * 2.1;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 + rar.tier * 0.04, 0.36 + rar.tier * 0.06, beamH, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: rar.hex,
          transparent: true,
          opacity: 0.38 + rar.tier * 0.08,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      beam.position.y = beamH / 2;
      group.add(beam);

      // 懸浮晶石寶珠
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.38, 0),
        new THREE.MeshStandardMaterial({
          color: rar.hex,
          emissive: rar.hex,
          emissiveIntensity: 0.85,
          roughness: 0.15,
          metalness: 0.5,
        })
      );
      crystal.position.y = 0.85;
      this.crystal = crystal;
      group.add(crystal);

      // 地面光環
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 20),
        new THREE.MeshBasicMaterial({ color: rar.hex, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      group.add(ring);

      this.mesh = group;
      scene.add(group);
    }

    update(dt, time, player, world) {
      this.age += dt;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
      this.vx *= Math.pow(0.01, dt);
      this.vz *= Math.pow(0.01, dt);

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      if (this.age > 0.35 && dist < 6.0) {
        const pull = 16 * dt;
        this.x += (dx / dist) * pull;
        this.z += (dz / dist) * pull;
        if (dist < 1.35) {
          this.collected = true;
          disposeGroup(this.scene, this.mesh);
          return true;
        }
      }

      this.y = world.getHeight(this.x, this.z);
      this.mesh.position.set(this.x, this.y, this.z);
      this.crystal.rotation.y = time * 2.6;
      this.crystal.position.y = 0.85 + Math.sin(time * 4 + this.x) * 0.18;
      return false;
    }
  }

  // ==================== 3D 時間之力啟動穹頂衝擊波 ====================
  class TimeBurst3D {
    constructor(scene, x, y, z) {
      this.scene = scene;
      this.maxLife = 0.85;
      this.life = this.maxLife;

      const group = new THREE.Group();
      group.position.set(x, y + 1.0, z);

      // 擴張中的半透明紫青時空球殼
      const domeMat = new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        wireframe: false,
      });
      this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), domeMat);

      // 擴張中的金紫星盤地面光環
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 48), ringMat);
      this.ring.rotation.x = -Math.PI / 2;
      this.ring.position.y = -0.85;

      const ring2Mat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.ring2 = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.65, 36), ring2Mat);
      this.ring2.rotation.x = -Math.PI / 2;
      this.ring2.position.y = -0.82;

      group.add(this.dome, this.ring, this.ring2);
      this.mesh = group;
      scene.add(group);
    }

    update(dt) {
      this.life -= dt;
      const p = 1 - Math.max(0, this.life / this.maxLife);
      const ease = 1 - Math.pow(1 - p, 3);
      const r = 1 + ease * 42;
      this.dome.scale.setScalar(r);
      this.dome.material.opacity = (1 - p) * 0.34;
      this.ring.scale.setScalar(1 + ease * 48);
      this.ring.material.opacity = (1 - p) * 0.9;
      this.ring2.scale.setScalar(1 + ease * 34);
      this.ring2.material.opacity = (1 - p) * 0.78;
      this.ring2.rotation.z += dt * 4;

      if (this.life <= 0) {
        disposeGroup(this.scene, this.mesh);
        return false;
      }
      return true;
    }
  }

  // ==================== 3D 瞬間移動空間裂隙特效 ====================
  class TeleportRift3D {
    constructor(scene, x, y, z, colorHex) {
      this.scene = scene;
      this.maxLife = 0.55;
      this.life = this.maxLife;

      const group = new THREE.Group();
      group.position.set(x, y + 0.15, z);

      const ringMat = new THREE.MeshBasicMaterial({
        color: colorHex || 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.15, 28), ringMat);
      this.ring.rotation.x = -Math.PI / 2;

      const colMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.column = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 5.5, 14, 1, true), colMat);
      this.column.position.y = 2.75;

      group.add(this.ring, this.column);
      this.mesh = group;
      scene.add(group);
    }

    update(dt) {
      this.life -= dt;
      const p = 1 - Math.max(0, this.life / this.maxLife);
      const s = 1 + p * 2.2;
      this.ring.scale.set(s, s, 1);
      this.ring.material.opacity = (1 - p) * 0.9;
      this.column.scale.set(1 - p * 0.5, 1 + p * 0.5, 1 - p * 0.5);
      this.column.material.opacity = (1 - p) * 0.55;

      if (this.life <= 0) {
        disposeGroup(this.scene, this.mesh);
        return false;
      }
      return true;
    }
  }

  // ==================== 3D 自然之神【吹風】翡翠狂風氣旋波特效 ====================
  class WindGust3D {
    constructor(scene, x, y, z, yaw) {
      this.scene = scene;
      this.maxLife = 0.65;
      this.life = this.maxLife;
      this.dirX = Math.sin(yaw);
      this.dirZ = Math.cos(yaw);

      const group = new THREE.Group();
      group.position.set(x, y + 1.15, z);
      group.rotation.y = yaw;

      this.rings = [];
      for (let i = 0; i < 4; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x6ee7b7 : 0xe0f2fe,
          transparent: true,
          opacity: 0.88 - i * 0.14,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2 + i * 0.55, 0.11, 8, 28), mat);
        ring.position.z = 1.5 + i * 1.4;
        group.add(ring);
        this.rings.push(ring);
      }

      // 扇形狂風光幕
      const arcGeo = new THREE.RingGeometry(1.4, 16.5, 28, 1, -Math.PI * 0.36, Math.PI * 0.72);
      arcGeo.rotateX(Math.PI / 2);
      arcGeo.rotateY(-Math.PI / 2);
      this.fan = new THREE.Mesh(
        arcGeo,
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.fan.position.y = -0.35;
      group.add(this.fan);

      this.mesh = group;
      scene.add(group);
    }

    update(dt) {
      this.life -= dt;
      const p = 1 - Math.max(0, this.life / this.maxLife);
      const ease = 1 - Math.pow(1 - p, 2);
      this.rings.forEach((r, idx) => {
        r.position.z = 1.5 + idx * 1.4 + ease * 19.5;
        const sc = 1 + ease * (2.6 + idx * 0.35);
        r.scale.set(sc, sc * 0.75, 1);
        r.rotation.z += dt * (idx % 2 === 0 ? 7 : -7);
        r.material.opacity = (1 - p) * (0.85 - idx * 0.12);
      });
      this.fan.scale.setScalar(0.55 + ease * 0.65);
      this.fan.material.opacity = (1 - p) * 0.38;

      if (this.life <= 0) {
        disposeGroup(this.scene, this.mesh);
        return false;
      }
      return true;
    }
  }

  // ==================== 【空間之手】3D 巨型空間大手握住怪物，並可隨滑鼠／視角轉來轉去甩動！ ====================
  class SpaceHandLift3D {
    constructor(scene, target, duration, game, slotIdx, totalSlots) {
      this.scene = scene;
      this.target = target;
      this.game = game || null;
      this.life = duration;
      this.maxLife = duration;
      this.elapsed = 0;
      this.slotIdx = slotIdx || 0;
      this.totalSlots = Math.max(1, totalSlots || 1);
      this.liftHeight = target.maxHp && target.maxHp >= 2000 ? 6.6 : 5.0;

      // 初始相對玩家角度與抓握半徑（之後可隨滑鼠／視角自由轉來轉去！）
      const p = game && game.player ? game.player : { x: target.x, z: target.z - 8, facingYaw: 0 };
      const initDx = target.x - p.x;
      const initDz = target.z - p.z;
      this.orbitDist = Math.max(6.2, Math.min(16.5, Math.hypot(initDx, initDz) || 9.0));
      this.curYaw = Math.atan2(initDx, initDz);
      this.slotAngleOffset = this.totalSlots > 1
        ? ((this.slotIdx / (this.totalSlots - 1)) - 0.5) * Math.min(1.05, (this.totalSlots - 1) * 0.34)
        : 0;
      this.swingVx = 0;
      this.swingVz = 0;
      this.handSpin = 0;
      this._plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this._hitVec = new THREE.Vector3();

      const grp = new THREE.Group();
      const s = Math.max(1.15, (target.radius || 1.0) * 1.18);
      this.handScale = s;

      this.handMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.76,
        roughness: 0.22,
        metalness: 0.4,
      });
      this.wireMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
      });
      this.ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.goldMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
      });

      // ===== 立體 3D 巨型空間大手（手掌 + 五根關節彎曲手指 + 空間裂隙手腕袖環） =====
      this.handPivot = new THREE.Group();
      this.handPivot.scale.setScalar(s);
      grp.add(this.handPivot);

      // 厚實掌心（托握在怪物背後與下方）
      const palm = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.48, 0.36), this.handMat);
      palm.position.set(0, -0.05, -0.92);
      const palmWire = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.5, 0.38), this.wireMat);
      palmWire.position.copy(palm.position);
      const palmCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), this.goldMat);
      palmCore.position.set(0, -0.05, -0.78);
      this.handPivot.add(palm, palmWire, palmCore);

      // 四根長指（食指、中指、無名指、小指）：兩段關節從掌心上方彎向前方緊緊握住怪物！
      this.fingers = [];
      const fingerSpecs = [
        { x: -0.58, len1: 0.78, len2: 0.66, r: 0.145, spread: 0.12 },
        { x: -0.20, len1: 0.90, len2: 0.74, r: 0.155, spread: 0.04 },
        { x:  0.19, len1: 0.84, len2: 0.70, r: 0.15,  spread: -0.04 },
        { x:  0.56, len1: 0.70, len2: 0.58, r: 0.135, spread: -0.14 },
      ];
      fingerSpecs.forEach((f) => {
        const base = new THREE.Group();
        base.position.set(f.x, 0.68, -0.84);
        base.rotation.z = f.spread;

        const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(f.r * 0.9, f.r, f.len1, 8), this.handMat);
        seg1.position.y = f.len1 * 0.5;
        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(f.r * 1.05, 8, 6), this.goldMat);
        knuckle.position.y = f.len1;

        const mid = new THREE.Group();
        mid.position.y = f.len1;
        const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(f.r * 0.72, f.r * 0.9, f.len2, 8), this.handMat);
        seg2.position.y = f.len2 * 0.5;
        const tip = new THREE.Mesh(new THREE.SphereGeometry(f.r * 0.8, 8, 6), this.goldMat);
        tip.position.y = f.len2;
        mid.add(seg2, tip);

        base.add(seg1, knuckle, mid);
        this.handPivot.add(base);
        this.fingers.push({ base, mid, isThumb: false });
      });

      // 大拇指（從側面伸出對握鎖死怪物！）
      const thumbBase = new THREE.Group();
      thumbBase.position.set(-0.82, -0.22, -0.78);
      thumbBase.rotation.z = 0.85;
      thumbBase.rotation.y = 0.45;
      const tSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.72, 8), this.handMat);
      tSeg1.position.y = 0.36;
      const tMid = new THREE.Group();
      tMid.position.y = 0.72;
      const tSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.62, 8), this.handMat);
      tSeg2.position.y = 0.31;
      const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), this.goldMat);
      tTip.position.y = 0.62;
      tMid.add(tSeg2, tTip);
      thumbBase.add(tSeg1, tMid);
      this.handPivot.add(thumbBase);
      this.fingers.push({ base: thumbBase, mid: tMid, isThumb: true });

      // 手腕與空間裂隙袖環（像從空間門伸出的巨掌）
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.82, 10), this.handMat);
      wrist.position.set(0, -1.12, -0.98);
      wrist.rotation.x = 0.25;
      this.wristRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 8, 28), this.ringMat);
      this.wristRing1.position.set(0, -1.38, -1.04);
      this.wristRing1.rotation.x = Math.PI / 2 + 0.25;
      this.wristRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 28), this.goldMat);
      this.wristRing2.position.copy(this.wristRing1.position);
      this.wristRing2.rotation.x = Math.PI / 2 + 0.25;
      this.handPivot.add(wrist, this.wristRing1, this.wristRing2);

      this.mesh = grp;
      scene.add(grp);
    }

    _resolveAimPoint() {
      const g = this.game;
      if (!g || !g.player) return null;
      const p = g.player;
      let aimYaw = this.curYaw;
      let aimDist = this.orbitDist;

      if (g.raycaster && g.camera && g.mouseNDC && typeof g.raycaster.setFromCamera === 'function') {
        g.raycaster.setFromCamera(g.mouseNDC, g.camera);
        this._plane.constant = -p.y;
        if (g.raycaster.ray && g.raycaster.ray.intersectPlane(this._plane, this._hitVec)) {
          const dx = this._hitVec.x - p.x;
          const dz = this._hitVec.z - p.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.6) {
            aimYaw = Math.atan2(dx, dz) + this.slotAngleOffset;
            aimDist = Math.max(5.8, Math.min(18.5, d));
          }
        }
      } else {
        aimYaw = p.facingYaw + this.slotAngleOffset;
      }
      return { yaw: aimYaw, dist: aimDist, px: p.x, pz: p.z };
    }

    update(dt) {
      this.life -= dt;
      this.elapsed += dt;
      const t = this.target;
      if (!t || t.dead || this.life <= 0) {
        if (t && !t.dead) {
          t.spaceLiftTimer = 0;
          // 鬆開空間之手時把旋轉慣性甩出去，並從高空重重摔落！
          if (t.knockVx !== undefined) t.knockVx += Math.max(-42, Math.min(42, this.swingVx * 1.35));
          if (t.knockVz !== undefined) t.knockVz += Math.max(-42, Math.min(42, this.swingVz * 1.35));
          if (t.jumpVy !== undefined) t.jumpVy = -14;
          else if (t.jumpY !== undefined) t.jumpY = 0;
          if (t.mesh) {
            t.mesh.rotation.x = 0;
            t.mesh.rotation.z = 0;
          }
        }
        disposeGroup(this.scene, this.mesh);
        return false;
      }

      t.spaceLiftTimer = this.life;
      const prevX = t.x;
      const prevZ = t.z;

      // ===== 隨玩家滑鼠／視角方向把大手連同怪物「轉來轉去」！ =====
      const aim = this._resolveAimPoint();
      if (aim) {
        let diff = aim.yaw - this.curYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.curYaw += diff * Math.min(1, dt * 11.5);
        this.orbitDist += (aim.dist - this.orbitDist) * Math.min(1, dt * 8.0);

        const desiredX = aim.px + Math.sin(this.curYaw) * this.orbitDist;
        const desiredZ = aim.pz + Math.cos(this.curYaw) * this.orbitDist;
        t.x += (desiredX - t.x) * Math.min(1, dt * 14);
        t.z += (desiredZ - t.z) * Math.min(1, dt * 14);

        if (this.game && this.game.world) {
          this.game.world.constrainEntity(t, false);
          t.y = this.game.world.getHeight(t.x, t.z);
        }
      }

      const safeDt = Math.max(0.008, dt);
      const instVx = (t.x - prevX) / safeDt;
      const instVz = (t.z - prevZ) / safeDt;
      this.swingVx += (instVx - this.swingVx) * Math.min(1, dt * 10);
      this.swingVz += (instVz - this.swingVz) * Math.min(1, dt * 10);
      const swingSpeed = Math.hypot(this.swingVx, this.swingVz);

      // 高度舉空並隨甩動速度微幅揚起
      const targetH = this.liftHeight + Math.min(2.2, swingSpeed * 0.06) + Math.sin(this.elapsed * 5.2) * 0.35;
      t.jumpY = (t.jumpY || 0) + (targetH - (t.jumpY || 0)) * Math.min(1, dt * 10);
      if (t.jumpVy !== undefined) t.jumpVy = 0;

      // 大手與掌中怪物同步旋轉、跟著甩動方向傾斜翻轉！
      this.handSpin += dt * (2.2 + Math.min(6.0, swingSpeed * 0.16));
      const tiltAmt = Math.min(0.45, swingSpeed * 0.015);
      if (t.mesh) {
        t.mesh.position.set(t.x, t.y + t.jumpY, t.z);
        t.mesh.rotation.y = this.curYaw + Math.sin(this.handSpin) * 0.55;
        t.mesh.rotation.z = Math.sin(this.handSpin * 0.8) * (0.14 + tiltAmt);
        t.mesh.rotation.x = Math.cos(this.handSpin * 0.7) * (0.1 + tiltAmt * 0.7);
      }

      // 五根手指由張開迅速握緊鎖死怪物（最後 0.25 秒鬆掌放開）
      const grabT = Math.min(1, this.elapsed / 0.18);
      const releaseT = this.life < 0.25 ? (0.25 - this.life) / 0.25 : 0;
      const grip = Math.max(0, grabT - releaseT * 0.85);
      for (const f of this.fingers) {
        if (f.isThumb) {
          f.base.rotation.x = 0.25 + grip * 0.88;
          f.mid.rotation.x = 0.18 + grip * 0.85;
        } else {
          f.base.rotation.x = 0.22 + grip * 0.92;
          f.mid.rotation.x = 0.2 + grip * 0.96;
        }
      }

      // 空間巨手對準怪物身體中心緊握，並隨揮甩角度同步轉向傾斜
      const centerOffsetY = Math.max(0.95, (t.radius || 1.0) * 1.05);
      this.mesh.position.set(t.x, t.y + t.jumpY + centerOffsetY, t.z);
      this.handPivot.rotation.y = this.curYaw + Math.PI + Math.sin(this.handSpin * 0.5) * 0.28;
      this.handPivot.rotation.z = Math.sin(this.handSpin * 0.8) * (0.12 + tiltAmt);
      this.handPivot.rotation.x = 0.15 + Math.cos(this.handSpin * 0.7) * (0.08 + tiltAmt * 0.5);

      this.wristRing1.rotation.z += dt * 4.2;
      this.wristRing2.rotation.z -= dt * 3.1;

      const fade = Math.min(1, this.life / 0.32);
      this.handMat.opacity = 0.76 * fade;
      this.wireMat.opacity = 0.45 * fade;
      this.ringMat.opacity = 0.88 * fade;
      this.goldMat.opacity = 0.9 * fade;
      return true;
    }
  }

  // ==================== 【萬劍召喚】3D 背後懸浮扇形光劍陣＋自動齊射追蹤敵人！ ====================
  class MyriadSwords3D {
    constructor(scene, game, yaw, count, damagePerSword) {
      this.scene = scene;
      this.game = game;
      this.baseYaw = yaw;
      this.damagePerSword = damagePerSword;
      this.elapsed = 0;
      this.swords = [];

      const bladeGeo = new THREE.BoxGeometry(0.11, 2.05, 0.05);
      const tipGeo = new THREE.ConeGeometry(0.085, 0.42, 4);
      const guardGeo = new THREE.BoxGeometry(0.46, 0.09, 0.1);
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

      // 背後雙層半圓扇形懸浮劍陣（內圈 + 外圈，超帥氣的萬劍歸宗視覺！）
      for (let i = 0; i < count; i++) {
        const ratio = count > 1 ? (i / (count - 1)) - 0.5 : 0; // -0.5 ~ +0.5
        const arcA = ratio * Math.PI * 1.15;
        const isOuter = i % 2 === 0;
        const rFan = isOuter ? 2.85 : 2.1;

        const bMat = new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xfef08a : 0x67e8f9,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
        });
        const grp = new THREE.Group();
        const blade = new THREE.Mesh(bladeGeo, bMat);
        blade.rotation.x = Math.PI / 2; // 劍尖朝向 +Z 飛行方向
        blade.position.z = 0.9;
        const tip = new THREE.Mesh(tipGeo, bMat);
        tip.rotation.x = Math.PI / 2;
        tip.position.z = 2.12;
        const guard = new THREE.Mesh(guardGeo, goldMat);
        guard.position.z = -0.06;
        grp.add(blade, tip, guard);
        scene.add(grp);

        this.swords.push({
          mesh: grp,
          mat: bMat,
          arcA,
          rFan,
          launchDelay: 0.28 + i * 0.048,
          launched: false,
          hit: false,
          life: 1.55,
          x: 0,
          y: 0,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          target: null,
        });
      }
    }

    _pickTarget(idx, originX, originZ) {
      const g = this.game;
      if (!g) return null;
      const pool = [];
      const addIfValid = (ent, priority) => {
        if (!ent || ent.dead) return;
        const dx = ent.x - originX;
        const dz = ent.z - originZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 46) return;
        const ang = Math.atan2(dx, dz);
        let diff = ang - this.baseYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= 1.45 || dist < 10) {
          pool.push({ ent, score: dist - priority * 18 });
        }
      };

      if (g.monsters) for (const m of g.monsters) addIfValid(m, 0);
      if (g.villageEvent && g.villageEvent.soldiers) for (const s of g.villageEvent.soldiers) addIfValid(s, 0);
      addIfValid(g.boss, 2);
      addIfValid(g.worldGuardian, 2);
      addIfValid(g.ghostTitan, 2);
      addIfValid(g.bashi, 2);
      addIfValid(g.ghostChief, 2);
      addIfValid(g.timeGod, 3);
      addIfValid(g.boundaryKeeper, 3);
      addIfValid(g.boneDragon, 3);

      if (pool.length === 0) return null;
      pool.sort((a, b) => a.score - b.score);
      // 輪流分配給前方最近的數名目標，對單體 Boss 則全數萬劍集火！
      const topN = Math.min(pool.length, 4);
      return pool[idx % topN].ent;
    }

    update(dt) {
      this.elapsed += dt;
      const g = this.game;
      const p = g && g.player ? g.player : null;
      let anyAlive = false;

      for (let i = 0; i < this.swords.length; i++) {
        const sw = this.swords[i];
        if (sw.hit || sw.life <= 0) continue;
        anyAlive = true;

        if (!sw.launched) {
          // 懸浮於玩家背後成扇形星輝劍陣！
          if (p) {
            const rightX = Math.cos(this.baseYaw);
            const rightZ = -Math.sin(this.baseYaw);
            const fwdX = Math.sin(this.baseYaw);
            const fwdZ = Math.cos(this.baseYaw);
            const sideOff = Math.sin(sw.arcA) * sw.rFan;
            const upOff = 1.65 + Math.cos(sw.arcA) * sw.rFan * 0.72;
            const backOff = -1.25;
            sw.x = p.x + rightX * sideOff + fwdX * backOff;
            sw.y = p.y + upOff;
            sw.z = p.z + rightZ * sideOff + fwdZ * backOff;
            sw.mesh.position.set(sw.x, sw.y, sw.z);
            sw.mesh.rotation.set(0, this.baseYaw, 0);
          }

          if (this.elapsed >= sw.launchDelay) {
            sw.launched = true;
            sw.target = this._pickTarget(i, sw.x, sw.z);
            let dx = Math.sin(this.baseYaw + (Math.random() - 0.5) * 0.14);
            let dy = -0.04;
            let dz = Math.cos(this.baseYaw + (Math.random() - 0.5) * 0.14);
            if (sw.target && !sw.target.dead) {
              dx = sw.target.x - sw.x;
              dy = (sw.target.y + (sw.target.jumpY || 0) + Math.max(1.2, (sw.target.radius || 1) * 0.9)) - sw.y;
              dz = sw.target.z - sw.z;
            }
            const len = Math.hypot(dx, dy, dz) || 1;
            const spd = 46;
            sw.vx = (dx / len) * spd;
            sw.vy = (dy / len) * spd;
            sw.vz = (dz / len) * spd;
            if (i % 3 === 0) global.Sound.playSlash(2);
          }
        } else {
          sw.life -= dt;
          // 飛行中柔和追蹤鎖定目標
          if (sw.target && !sw.target.dead) {
            const tx = sw.target.x;
            const ty = sw.target.y + (sw.target.jumpY || 0) + Math.max(1.2, (sw.target.radius || 1) * 0.9);
            const tz = sw.target.z;
            const dx = tx - sw.x;
            const dy = ty - sw.y;
            const dz = tz - sw.z;
            const dist = Math.hypot(dx, dy, dz) || 1;
            const spd = 48;
            sw.vx += ((dx / dist) * spd - sw.vx) * Math.min(1, dt * 11);
            sw.vy += ((dy / dist) * spd - sw.vy) * Math.min(1, dt * 11);
            sw.vz += ((dz / dist) * spd - sw.vz) * Math.min(1, dt * 11);
          }

          sw.x += sw.vx * dt;
          sw.y += sw.vy * dt;
          sw.z += sw.vz * dt;
          sw.mesh.position.set(sw.x, sw.y, sw.z);
          sw.mesh.rotation.y = Math.atan2(sw.vx, sw.vz);

          // 命中判定（小怪、鬼兵與全路 BOSS）
          const hitTarget = this._checkCollision(sw);
          if (hitTarget) {
            sw.hit = true;
            this.scene.remove(sw.mesh);
            if (g && g._applyMyriadSwordHit) {
              g._applyMyriadSwordHit(hitTarget, this.damagePerSword, sw.x, sw.y, sw.z);
            }
            continue;
          }
          if (sw.life <= 0) {
            this.scene.remove(sw.mesh);
          }
        }
      }

      if (!anyAlive) {
        for (const sw of this.swords) {
          if (sw.mesh && sw.mesh.parent) this.scene.remove(sw.mesh);
          if (sw.mat) sw.mat.dispose();
        }
        return false;
      }
      return true;
    }

    _checkCollision(sw) {
      const g = this.game;
      if (!g) return null;
      const testEnt = (ent) => {
        if (!ent || ent.dead) return false;
        const r = Math.max(1.4, (ent.radius || 1.0) + 0.85);
        return Math.hypot(ent.x - sw.x, ent.z - sw.z) <= r;
      };
      if (sw.target && testEnt(sw.target)) return sw.target;
      const bosses = [g.boneDragon, g.boundaryKeeper, g.timeGod, g.ghostChief, g.bashi, g.ghostTitan, g.worldGuardian, g.boss];
      for (const b of bosses) if (testEnt(b)) return b;
      if (g.monsters) for (const m of g.monsters) if (testEnt(m)) return m;
      if (g.villageEvent && g.villageEvent.soldiers) {
        for (const s of g.villageEvent.soldiers) if (testEnt(s)) return s;
      }
      return null;
    }
  }

  global.GameEntities3D = {
    Player3D,
    SlashEffect3D,
    Monster3D,
    Hazard3D,
    LootDrop3D,
    TimeBurst3D,
    TeleportRift3D,
    WindGust3D,
    SpaceHandLift3D,
    MyriadSwords3D,
  };
})(window);
