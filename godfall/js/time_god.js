// 九大古神之一：【時間之神・殘魂】（位於六級之外的太古時間聖殿 z = -1700）
// 血量：1000 億 (100,000,000,000)｜原始傷害：20 億 → 受世界之神（普神）本尊「9981 道枷鎖」束縛後傷害剩 220！
// 能力：時間禁止(凍住玩家 5 秒)｜時間回溯(血量回復到 10 秒前的樣子)｜老化(移速/攻速/攻擊力減半)｜揮拳(220 傷並掀起一片大風)
// 觸發決戰：當玩家打掉他 7000 血 → 切大號恢復萬分之一實力 → 雙方開法相 → 瞬移背後以【命運能力】一碰抹除存在！
(function (global) {
  const MAX_HP_100B = 100000000000; // 1000 億
  const RAW_DMG_2B = 2000000000;    // 20 億
  const SEALED_DMG = 220;           // 9981 道世界枷鎖壓制後傷害：220
  const AWAKEN_DAMAGE_GOAL = 7000;  // 打掉 7000 血觸發切大號雙法相動畫！

  class TimeGodBoss3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.world = world;
      this.name = '時間之神・殘魂';
      this.tag = '九大古神之一 · 9981 道枷鎖束縛中';
      this.spawnX = x;
      this.spawnZ = z;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;

      this.radius = 2.6;
      this.maxHp = MAX_HP_100B;
      this.hp = MAX_HP_100B;
      this.rawUnsealedDamage = RAW_DMG_2B;
      this.baseDamage = SEALED_DMG; // 受 9981 道枷鎖束縛剩 220
      this.awakenThreshold = AWAKEN_DAMAGE_GOAL;
      this.shackled = false;
      this.introPlayed = false;
      this.erased = false; // 已被命運能力抹除存在（可透過作者面板重新召喚）
      this.dead = false;
      this.engaged = false;
      this.isArmored = false;
      this.armorCycleTimer = 0;

      this.facingYaw = 0;
      this.floatPhase = 0;
      this.hurtFlash = 0;
      this.knockVx = 0;
      this.knockVz = 0;

      // 過去 10 秒血量歷史紀錄（用於【時間回溯】回復到 10 秒前的樣子！）
      this.hpHistory = [];
      this.historyTime = 0;
      this.historySampleAcc = 0;

      // 技能狀態機
      this.state = 'idle'; // 'idle' | 'chase' | 'time_stop' | 'time_rewind' | 'aging' | 'gale_punch'
      this.subState = '';
      this.stateTimer = 0;
      this.skillCooldown = 1.9;
      this.skillBag = [];
      this.castLabel = '';
      this.punchDirX = 0;
      this.punchDirZ = 1;

      this.telegraphGroup = new THREE.Group();
      this.scene.add(this.telegraphGroup);
      this.warnObj = null;
      this.warnFill = null;

      this.bodyMats = [];
      this._buildMesh();
      this.mesh.position.set(this.x, this.y, this.z);
      scene.add(this.mesh);
    }

    getDamageDealt() {
      return Math.max(0, this.maxHp - this.hp);
    }

    _buildMesh() {
      const root = new THREE.Group();
      this.mesh = root;

      const body = new THREE.Group();
      body.scale.setScalar(2.05);
      this.body = body;
      root.add(body);

      // ===== 聖白 × 帝王鉑金 × 蒼青星砂（徹底遠離鬼族暗紫色調！） =====
      const ivoryArmorMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.22,
        roughness: 0.24,
        metalness: 0.35,
      });
      const astralNavyMat = new THREE.MeshStandardMaterial({
        color: 0x0f2948,
        emissive: 0x0369a1,
        emissiveIntensity: 0.32,
        roughness: 0.36,
        metalness: 0.55,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0x92400e,
        emissiveIntensity: 0.26,
        roughness: 0.16,
        metalness: 0.92,
      });
      const brightGoldMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.14,
        metalness: 0.95,
      });
      const cyanEnergyMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
      });
      const starWhiteGlow = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const goldGlowMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.9,
      });
      this.bodyMats.push(ivoryArmorMat, astralNavyMat);

      // ===== 1. 英武懸浮戰甲軀幹 ＋ 胸口懸浮【太古時間沙漏核心】 =====
      // 倒梯形寬肩胸甲（神明戰神體態，絕非鬼族寬大長袍）
      const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.36, 0.88, 8), ivoryArmorMat);
      upperTorso.position.y = 1.88;
      upperTorso.castShadow = true;
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.52, 0.44), goldMat);
      chestPlate.position.set(0, 1.98, 0.08);
      const waistCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.42, 8), astralNavyMat);
      waistCore.position.y = 1.32;
      const beltRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 20), brightGoldMat);
      beltRing.rotation.x = Math.PI / 2;
      beltRing.position.y = 1.22;
      body.add(upperTorso, chestPlate, waistCore, beltRing);

      // 胸前立體懸浮黃金沙漏（上下雙錐＋蒼青星砂晶核）
      const hourglassGroup = new THREE.Group();
      hourglassGroup.position.set(0, 1.92, 0.35);
      const hgTop = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 6), brightGoldMat);
      hgTop.rotation.x = Math.PI;
      hgTop.position.y = 0.12;
      const hgBot = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 6), brightGoldMat);
      hgBot.position.y = -0.12;
      const hgCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cyanEnergyMat);
      const hgFrame = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 6, 18), goldGlowMat);
      hourglassGroup.add(hgTop, hgBot, hgCrystal, hgFrame);
      this.chestHourglass = hourglassGroup;
      body.add(hourglassGroup);

      // ===== 2. 懸浮星甲長腿 ＋ 四片飄逸聖白金邊戰袍燕尾（取代鬼族圓錐長裙！） =====
      [-1, 1].forEach((side) => {
        const leg = new THREE.Group();
        leg.position.set(side * 0.23, 1.15, 0);
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.56, 8), astralNavyMat);
        thigh.position.y = -0.26;
        const kneeGuard = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), brightGoldMat);
        kneeGuard.position.set(0, -0.52, 0.08);
        const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.58, 8), ivoryArmorMat);
        greave.position.y = -0.82;
        const bootTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), goldMat);
        bootTip.rotation.x = Math.PI * 0.65;
        bootTip.position.set(0, -1.08, 0.06);
        // 微微錯落懸浮姿態
        leg.rotation.x = side === -1 ? 0.14 : -0.12;
        leg.add(thigh, kneeGuard, greave, bootTip);
        body.add(leg);
      });

      // 四條飄逸的聖白金邊下擺燕尾
      this.coattails = [];
      const tailAngles = [-0.55, 0.55, Math.PI - 0.38, Math.PI + 0.38];
      tailAngles.forEach((ang, idx) => {
        const tailPivot = new THREE.Group();
        tailPivot.position.set(Math.sin(ang) * 0.34, 1.18, Math.cos(ang) * 0.34);
        tailPivot.rotation.y = ang;
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.96, 0.04), idx < 2 ? ivoryArmorMat : astralNavyMat);
        cloth.position.y = -0.48;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.055), brightGoldMat);
        trim.position.y = -0.94;
        tailPivot.add(cloth, trim);
        tailPivot.rotation.x = idx < 2 ? -0.16 : 0.26;
        body.add(tailPivot);
        this.coattails.push(tailPivot);
      });

      // ===== 3. 展翼日晷肩甲（雙層向天揚起的黃金翼刃！） =====
      [-1, 1].forEach((side) => {
        const sh = new THREE.Group();
        sh.position.set(side * 0.66, 2.18, 0);
        const baseDome = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 1), ivoryArmorMat);
        baseDome.scale.set(1.15, 0.85, 1.0);
        const blade1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), brightGoldMat);
        blade1.position.set(side * 0.28, 0.24, 0);
        blade1.rotation.z = -side * 0.78;
        const blade2 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.52, 4), cyanEnergyMat);
        blade2.position.set(side * 0.16, 0.34, -0.06);
        blade2.rotation.z = -side * 0.42;
        sh.add(baseDome, blade1, blade2);
        body.add(sh);
      });

      // ===== 4. 尊貴神明頭盔：聖白黃金日輪假面 ＋ 七芒太陽帝冠 ＋ 銳利星瞳 =====
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 2.6, 0.04);
      this.headGroup = headGroup;
      body.add(headGroup);

      // 稜角分明的聖白戰神假面（取代圓球鬼頭）
      const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), ivoryArmorMat);
      helm.scale.set(0.92, 1.12, 1.0);
      const visorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), astralNavyMat);
      visorPlate.position.set(0, 0.02, 0.16);
      const browGold = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), brightGoldMat);
      browGold.position.set(0, 0.16, 0.24);
      browGold.rotation.x = 0.25;
      headGroup.add(helm, visorPlate, browGold);

      // 七芒太古太陽帝冠（放射狀銳利金芒！）
      const crownBase = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 8, 20), brightGoldMat);
      crownBase.rotation.x = Math.PI / 2 - 0.15;
      crownBase.position.y = 0.22;
      headGroup.add(crownBase);
      for (let i = -3; i <= 3; i++) {
        const spikeH = 0.36 - Math.abs(i) * 0.045;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.042, spikeH, 4), i === 0 ? starWhiteGlow : brightGoldMat);
        const a = i * 0.34;
        spike.position.set(Math.sin(a) * 0.26, 0.28 + spikeH * 0.42, Math.cos(a) * 0.22);
        spike.rotation.z = -a * 0.72;
        spike.rotation.x = 0.18;
        headGroup.add(spike);
      }

      // 銳利上揚的蒼青星光神瞳（英氣逼人！）
      [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.04), cyanEnergyMat);
        eye.position.set(side * 0.1, 0.03, 0.27);
        eye.rotation.z = side * 0.24;
        headGroup.add(eye);
      });

      // 腦後傾斜懸浮的細金神環
      const headHalo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 6, 28), goldGlowMat);
      headHalo.position.set(0, 0.18, -0.24);
      headHalo.rotation.x = 0.22;
      headGroup.add(headHalo);

      // ===== 5. 霸氣時空拳甲雙臂（附旋轉蒼青腕環，揮出狂風巨拳更有力量感！） =====
      const buildArm = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.72, 2.08, 0);
        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.46, 8), astralNavyMat);
        upperArm.position.y = -0.22;
        const elbow = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), brightGoldMat);
        elbow.position.y = -0.48;
        const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.48, 6), ivoryArmorMat);
        gauntlet.position.y = -0.76;
        const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 18), cyanEnergyMat);
        wristRing.rotation.x = Math.PI / 2;
        wristRing.position.y = -0.82;
        const fist = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), brightGoldMat);
        fist.scale.set(1.05, 1.1, 1.25);
        fist.position.y = -1.04;
        pivot.add(upperArm, elbow, gauntlet, wristRing, fist);
        return pivot;
      };
      this.leftArm = buildArm(-1);
      this.rightArm = buildArm(1);
      body.add(this.leftArm, this.rightArm);

      // ===== 6. 背後標誌性【萬古星辰渾天儀】＋【六翼光羽】（三軸立體陀螺儀＋黃金時針，絕非鬼族平面紫輪！） =====
      this.clockHalo = new THREE.Group();
      this.clockHalo.position.set(0, 2.02, -0.68);

      // 立體三軸交錯旋轉渾天金環
      this.ringOuter = new THREE.Group();
      const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.055, 8, 40), brightGoldMat);
      this.ringOuter.add(outerTorus);
      // 12 枚黃金羅馬時刻尖芒
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const isCardinal = i % 3 === 0;
        const tick = new THREE.Mesh(
          new THREE.ConeGeometry(isCardinal ? 0.075 : 0.045, isCardinal ? 0.38 : 0.22, 4),
          isCardinal ? starWhiteGlow : goldMat
        );
        tick.position.set(Math.cos(a) * 1.92, Math.sin(a) * 1.92, 0);
        tick.rotation.z = a - Math.PI / 2;
        this.ringOuter.add(tick);
      }

      this.ringMid = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.042, 8, 32), cyanEnergyMat);
      this.ringMid.rotation.x = 0.55;
      this.ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.036, 8, 24), goldGlowMat);
      this.ringInner.rotation.y = 0.65;

      // 雙黃金巨劍型時針／分針
      this.clockHands = new THREE.Group();
      const hHand = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.15, 4), brightGoldMat);
      hHand.position.y = 0.56;
      const mHand = new THREE.Mesh(new THREE.ConeGeometry(0.05, 1.58, 4), starWhiteGlow);
      mHand.position.set(0.62, 0.42, 0.02);
      mHand.rotation.z = -1.0;
      const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), cyanEnergyMat);
      this.clockHands.add(hHand, mHand, centerGem);

      this.clockHalo.add(this.ringOuter, this.ringMid, this.ringInner, this.clockHands);
      body.add(this.clockHalo);

      // 六片懸浮蒼青黃金光羽（左右各三片，展開神明威儀！）
      this.wingGroup = new THREE.Group();
      this.wingGroup.position.set(0, 2.05, -0.34);
      [-1, 1].forEach((side) => {
        for (let i = 0; i < 3; i++) {
          const feather = new THREE.Group();
          const len = 1.45 - i * 0.22;
          const goldSpine = new THREE.Mesh(new THREE.BoxGeometry(0.07, len, 0.04), brightGoldMat);
          const crystalBlade = new THREE.Mesh(
            new THREE.ConeGeometry(0.16 - i * 0.02, len * 0.92, 4),
            i === 1 ? cyanEnergyMat : ivoryArmorMat
          );
          crystalBlade.position.y = len * 0.1;
          feather.add(goldSpine, crystalBlade);
          feather.position.set(side * (0.85 + i * 0.34), 0.48 - i * 0.42, -0.15 - i * 0.08);
          feather.rotation.z = -side * (0.72 + i * 0.34);
          feather.rotation.y = side * 0.24;
          this.wingGroup.add(feather);
        }
      });
      body.add(this.wingGroup);

      // 環繞身側緩緩公轉的 6 枚星砂晶石
      this.orbitShards = new THREE.Group();
      this.orbitShards.position.y = 1.65;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const shard = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.1, 0),
          i % 2 === 0 ? cyanEnergyMat : brightGoldMat
        );
        shard.position.set(Math.cos(a) * 1.35, Math.sin(a * 2) * 0.35, Math.sin(a) * 1.35);
        this.orbitShards.add(shard);
      }
      body.add(this.orbitShards);

      // ===== 7. 世界之神（普神）本尊設下的【9981 道翡翠黃金法則枷鎖】 =====
      this.shackleGroup = new THREE.Group();
      this.shackleGroup.position.y = 1.65;
      const chainMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.84,
        blending: THREE.AdditiveBlending,
      });
      const goldChainMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
      });
      for (let i = 0; i < 6; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18 + (i % 2) * 0.22, 0.036, 6, 28), i % 2 === 0 ? goldChainMat : chainMat);
        ring.rotation.set(i * 0.52, i * 0.78, i * 0.4);
        this.shackleGroup.add(ring);
      }
      this.shackleGroup.visible = false;
      body.add(this.shackleGroup);
    }

    setShackled(active) {
      this.shackled = !!active;
      if (this.shackleGroup) this.shackleGroup.visible = this.shackled;
      this.baseDamage = this.shackled ? SEALED_DMG : RAW_DMG_2B;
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
      const k = Math.min(1, dt * 8);
      this.leftArm.rotation.x *= 1 - k;
      this.rightArm.rotation.x *= 1 - k;
      this.body.rotation.x *= 1 - k;
      this.body.rotation.y *= 1 - k;
    }

    _pickNextSkill() {
      if (this.skillBag.length === 0) {
        this.skillBag = ['gale_punch', 'time_stop', 'aging', 'gale_punch', 'time_rewind'];
        for (let i = this.skillBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.skillBag[i], this.skillBag[j]] = [this.skillBag[j], this.skillBag[i]];
        }
      }
      return this.skillBag.pop();
    }

    _recordHpHistory(dt) {
      this.historyTime += dt;
      this.historySampleAcc += dt;
      if (this.hpHistory.length === 0 || this.historySampleAcc >= 0.25) {
        this.historySampleAcc = 0;
        this.hpHistory.push({ t: this.historyTime, hp: this.hp });
        // 僅保留最近 14 秒紀錄
        while (this.hpHistory.length > 0 && this.historyTime - this.hpHistory[0].t > 14.0) {
          this.hpHistory.shift();
        }
      }
    }

    getHpTenSecondsAgo() {
      const targetT = this.historyTime - 10.0;
      if (this.hpHistory.length === 0) return this.maxHp;
      // 尋找最接近 10 秒前的血量快照
      let best = this.hpHistory[0];
      for (const snap of this.hpHistory) {
        if (snap.t <= targetT) best = snap;
        else break;
      }
      return best.hp;
    }

    update(dt, time, player, game) {
      if (this.dead) return;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      this.floatPhase += dt * 2.2;
      this._recordHpHistory(dt);

      // 支援自然之神【吹風】擊退 20 公尺
      this.x += this.knockVx * dt;
      this.z += this.knockVz * dt;
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      // 背後立體【萬古星辰渾天儀】三軸運轉 ＋ 光羽微震 ＋ 星砂晶石公轉（時間回溯時高速逆轉！）
      const spinDir = this.state === 'time_rewind' ? -8.5 : 1.05;
      this.ringOuter.rotation.z += dt * spinDir * 0.65;
      this.ringMid.rotation.x += dt * spinDir * 1.1;
      this.ringMid.rotation.y -= dt * spinDir * 0.85;
      this.ringInner.rotation.y += dt * spinDir * 1.6;
      this.ringInner.rotation.z -= dt * spinDir * 1.2;
      if (this.clockHands) this.clockHands.rotation.z -= dt * spinDir * 1.4;
      if (this.chestHourglass) this.chestHourglass.rotation.y += dt * (this.state === 'time_rewind' ? -6.5 : 1.4);
      if (this.orbitShards) this.orbitShards.rotation.y += dt * (this.state === 'time_rewind' ? -5.0 : 0.9);
      if (this.wingGroup) {
        const wingPulse = Math.sin(this.floatPhase * 0.9) * 0.06;
        this.wingGroup.scale.set(1 + wingPulse, 1 + wingPulse * 0.5, 1);
      }
      if (this.coattails) {
        for (let i = 0; i < this.coattails.length; i++) {
          this.coattails[i].rotation.x = (i < 2 ? -0.16 : 0.26) + Math.sin(this.floatPhase * 1.2 + i) * 0.08;
        }
      }
      if (this.shackleGroup && this.shackleGroup.visible) {
        this.shackleGroup.rotation.y += dt * 0.7;
      }

      for (const mat of this.bodyMats) {
        mat.emissive.setHex(this.hurtFlash > 0 ? 0xfef08a : mat === this.bodyMats[0] ? 0x0c4a6e : 0x0369a1);
      }

      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 0.01;
      const targetYaw = Math.atan2(dx, dz);

      // 初次靠近時間之神領地 → 自動播放「世界之神（普神）本尊設下 9981 道枷鎖」開戰動畫！
      if (!this.introPlayed && dist < 44 && game.timeGodIntroCutscene) {
        this.introPlayed = true;
        game.timeGodIntroCutscene.start(this, () => {
          this.setShackled(true);
          this.engaged = true;
          this.state = 'chase';
          this.skillCooldown = 1.6;
          game.showToast('世界之神已設下 9981 道枷鎖！時間之神傷害被壓制至 220（削去 7000 血即可觸發覺醒切大號！）');
          game._syncHud();
        });
        return;
      }

      if (!this.engaged && dist < 42) {
        this.engaged = true;
        this.state = 'chase';
        if (!this.shackled) this.setShackled(true);
      } else if (this.engaged && this.state === 'chase' && dist > 78) {
        this.engaged = false;
        this.state = 'idle';
        this.castLabel = '';
        this._clearTelegraphs();
      }

      if (!this.engaged) {
        this.castLabel = '';
        this.body.position.y = Math.sin(this.floatPhase) * 0.25;
        this._resetLimbs(dt);
      } else if (this.state === 'chase') {
        this.castLabel = '';
        this.facingYaw = this._lerpAngle(this.facingYaw, targetYaw, Math.min(1, dt * 4.5));
        this.skillCooldown -= dt;
        this.body.position.y = Math.sin(this.floatPhase) * 0.25;
        this._resetLimbs(dt);

        if (dist > 9.5) {
          const spd = 5.2;
          this.x += (dx / dist) * spd * dt;
          this.z += (dz / dist) * spd * dt;
        }

        if (this.skillCooldown <= 0) {
          let next = this._pickNextSkill();
          // 若完全還沒扣血，不浪費回合放時間回溯，改放其他招
          if (next === 'time_rewind' && this.getDamageDealt() < 120) {
            next = 'gale_punch';
          }
          this._startSkill(next, player, game);
        }
      } else if (this.state === 'time_stop') {
        this._updateTimeStop(dt, player, game);
      } else if (this.state === 'time_rewind') {
        this._updateTimeRewind(dt, game);
      } else if (this.state === 'aging') {
        this._updateAging(dt, player, game);
      } else if (this.state === 'gale_punch') {
        this._updateGalePunch(dt, player, game);
      }

      this.world.constrainEntity(this, false);
      this.y = this.world.getHeight(this.x, this.z);
      this.mesh.position.set(this.x, this.y + this.jumpY, this.z);
      this.mesh.rotation.y = this.facingYaw;
    }

    _startSkill(skill, player, game) {
      this._clearTelegraphs();
      this.state = skill;
      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz) || 1;
      this.punchDirX = dx / dist;
      this.punchDirZ = dz / dist;
      this.facingYaw = Math.atan2(this.punchDirX, this.punchDirZ);
      global.Sound.playBossCharge();

      if (skill === 'time_stop') {
        this.subState = 'charge';
        this.stateTimer = 1.6;
        this.castLabel = '古神權能：時間禁止 (將凍結玩家 5 秒!)';
        game.addFloatingText(this.x, this.y + 7.4, this.z, '【時間禁止！】', '#c084fc', 23);
      } else if (skill === 'time_rewind') {
        this.subState = 'charge';
        this.stateTimer = 1.5;
        this.castLabel = '古神權能：時間回溯 (回復 10 秒前血量!)';
        game.addFloatingText(this.x, this.y + 7.4, this.z, '【時間回溯！】', '#fde047', 23);
      } else if (skill === 'aging') {
        this.subState = 'charge';
        this.stateTimer = 1.4;
        this.castLabel = '古神權能：歲月老化 (移速/攻速/攻擊減半!)';
        game.addFloatingText(this.x, this.y + 7.4, this.z, '【歲月老化！】', '#d6d3d1', 22);
      } else if (skill === 'gale_punch') {
        this.subState = 'charge';
        this.stateTimer = 1.15;
        this.castLabel = '古神重拳：狂風拳 (220 傷 + 掀大風!)';
        this._createGalePunchTelegraph();
        game.addFloatingText(this.x, this.y + 7.4, this.z, '【狂風巨拳 (220 傷)】', '#fda4af', 22);
      }
    }

    // ==================== 能力 1：時間禁止（凍結玩家 5 秒） ====================
    _updateTimeStop(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        this.leftArm.rotation.x = -1.8;
        this.rightArm.rotation.x = -1.8;
        if (this.stateTimer <= 0) {
          global.Sound.playTimeSlow();
          if (global.GameEntities3D && global.GameEntities3D.TimeBurst3D) {
            game.vfxEffects.push(new global.GameEntities3D.TimeBurst3D(this.scene, this.x, this.y, this.z));
          }
          if (player.dashTimer <= 0 && !player.godMode) {
            player.debuffs.timeFreeze = 5.0; // 精準凍結 5 秒！
            player.knockVx = 0;
            player.knockVz = 0;
            game.addFloatingText(player.x, player.y + 2.8, player.z, '❄ 時間禁止！凍結 5 秒', '#c084fc', 22);
            game.showToast('時間之神發動【時間禁止】！你被徹底凍結在時間裡 5 秒！');
          } else {
            game.addFloatingText(player.x, player.y + 2.8, player.z, '瞬步閃過時間禁止!', '#67e8f9', 18);
          }
          this.subState = 'recover';
          this.stateTimer = 1.2;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 2.6;
        }
      }
    }

    // ==================== 能力 2：時間回溯（血量回復到 10 秒前的樣子） ====================
    _updateTimeRewind(dt, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        this.leftArm.rotation.x = -2.4;
        if (Math.random() < 0.7) {
          game.spawnParticle(this.x + (Math.random() - 0.5) * 4, this.y + 2 + Math.random() * 4, this.z + (Math.random() - 0.5) * 4, 0xfde047, 0.3, 0.65);
        }
        if (this.stateTimer <= 0) {
          const pastHp = this.getHpTenSecondsAgo();
          const healed = Math.max(0, pastHp - this.hp);
          this.hp = Math.max(this.hp, pastHp);
          global.Sound.playTimeSlow();
          if (global.GameEntities3D && global.GameEntities3D.TimeBurst3D) {
            game.vfxEffects.push(new global.GameEntities3D.TimeBurst3D(this.scene, this.x, this.y, this.z));
          }
          game.addFloatingText(this.x, this.y + 7.2, this.z, `⏪ 時間回溯！+${healed} HP`, '#fde047', 22);
          game.showToast(`【時間回溯】發動！時間之神將自身血量回復到 10 秒前的樣子（+${healed} HP）！`);
          this.subState = 'recover';
          this.stateTimer = 0.9;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 3.2;
        }
      }
    }

    // ==================== 能力 3：老化（減速玩家攻速、移速、攻擊力全部減半） ====================
    _updateAging(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        this.rightArm.rotation.x = -1.5;
        if (this.stateTimer <= 0) {
          global.Sound.playSoulOrb();
          if (global.BashiShockwave3D) {
            game.vfxEffects.push(new global.BashiShockwave3D(this.scene, this.x, this.y, this.z, 0xa8a29e, 24));
          }
          if (player.dashTimer <= 0 && !player.godMode) {
            player.debuffs.aging = 7.0; // 7 秒老化：移速/攻速/攻擊力全部減半！
            game.addFloatingText(player.x, player.y + 2.8, player.z, '⌛ 老化！(移速/攻速/攻擊減半)', '#d6d3d1', 20);
            game.showToast('時間之神施展【老化】！你的移動速度、攻擊速度與攻擊力全部減半！');
          }
          this.subState = 'recover';
          this.stateTimer = 0.9;
          this.castLabel = '';
        }
      } else {
        this._resetLimbs(dt);
        if (this.stateTimer <= 0) {
          this.state = 'chase';
          this.skillCooldown = 2.4;
        }
      }
    }

    // ==================== 能力 4：揮拳（220 傷＋掀起一片狂暴大風！） ====================
    _createGalePunchTelegraph() {
      const range = 18.0;
      const halfA = 0.88;
      const fanGeo = new THREE.RingGeometry(1.0, range, 32, 1, -halfA, halfA * 2);
      fanGeo.rotateX(Math.PI / 2);
      fanGeo.rotateY(-Math.PI / 2);
      const fill = new THREE.Mesh(
        fanGeo,
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })
      );
      const bGeo = new THREE.RingGeometry(range - 0.45, range, 32, 1, -halfA, halfA * 2);
      bGeo.rotateX(Math.PI / 2);
      bGeo.rotateY(-Math.PI / 2);
      const border = new THREE.Mesh(
        bGeo,
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
      );
      const grp = new THREE.Group();
      grp.add(fill, border);
      grp.position.set(this.x, this.y + 0.18, this.z);
      grp.rotation.y = Math.atan2(this.punchDirX, this.punchDirZ);
      this.telegraphGroup.add(grp);
      this.warnObj = grp;
      this.warnFill = fill;
    }

    _updateGalePunch(dt, player, game) {
      this.stateTimer -= dt;
      if (this.subState === 'charge') {
        const p = 1 - Math.max(0, this.stateTimer / 1.15);
        this.castLabel = `蓄力：狂風巨拳 (${Math.max(0, this.stateTimer).toFixed(1)}s · 220 傷)`;
        this.rightArm.rotation.x = -2.3 * p;
        this.body.rotation.y = -0.65 * p;
        if (this.warnFill) this.warnFill.material.opacity = 0.2 + p * 0.46;

        if (this.stateTimer <= 0) {
          this._clearTelegraphs();
          this.subState = 'recover';
          this.stateTimer = 0.65;
          this.rightArm.rotation.x = 1.45;
          this.body.rotation.y = 0.5;
          global.Sound.playBossSlam();
          global.Sound.playGaleGust();
          game.shakeTime = 0.42;
          game.shakePower = 0.78;

          const yaw = Math.atan2(this.punchDirX, this.punchDirZ);
          if (global.GameEntities3D && global.GameEntities3D.WindGust3D) {
            game.vfxEffects.push(new global.GameEntities3D.WindGust3D(this.scene, this.x, this.y + 1.2, this.z, yaw));
            game.vfxEffects.push(new global.GameEntities3D.WindGust3D(this.scene, this.x, this.y + 2.4, this.z, yaw + 0.25));
            game.vfxEffects.push(new global.GameEntities3D.WindGust3D(this.scene, this.x, this.y + 2.4, this.z, yaw - 0.25));
          }
          for (let i = 0; i < 36; i++) {
            const a = yaw + (Math.random() - 0.5) * 1.6;
            const r = 2 + Math.random() * 16;
            game.spawnParticle(this.x + Math.sin(a) * r, this.y + 1.0 + Math.random() * 2.5, this.z + Math.cos(a) * r, i % 2 === 0 ? 0xfde047 : 0x6ee7b7, 0.35, 0.75);
          }

          const dx = player.x - this.x;
          const dz = player.z - this.z;
          const dist = Math.hypot(dx, dz) || 1;
          const dot = (dx / dist) * this.punchDirX + (dz / dist) * this.punchDirZ;
          if (dist <= 18.0 && (dot > 0.55 || dist < 4.5)) {
            // 220 傷＋掀起一片大風把玩家吹飛！
            const pushX = this.punchDirX * 56;
            const pushZ = this.punchDirZ * 56;
            if (game.damagePlayer(this.baseDamage, pushX, pushZ)) {
              game.addFloatingText(player.x, player.y + 2.8, player.z, `-${this.baseDamage} (狂風巨拳!)`, '#ef4444', 24);
            }
          }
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

    takeDamage(rawDamage) {
      if (this.dead) return null;
      if (!this.engaged) {
        this.engaged = true;
        this.state = 'chase';
      }
      this.hp = Math.max(0, this.hp - rawDamage);
      this.hurtFlash = 0.14;
      const reachedThreshold = this.getDamageDealt() >= this.awakenThreshold;
      return { dmg: rawDamage, isArmored: false, reachedThreshold };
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
      this.hpHistory = [{ t: 0, hp: this.maxHp }];
      this.historyTime = 0;
      this.dead = false;
      this.erased = false;
      this.engaged = false;
      this.state = 'idle';
      this.castLabel = '';
      this.skillCooldown = 1.8;
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.visible = true;
      if (!this.mesh.parent) this.scene.add(this.mesh);
    }
  }

  // ==================== 開戰前動畫：世界之神（普神）本尊設下 9981 道枷鎖！ ====================
  class TimeGodIntroCutscene {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.flags = {};
      this.boss = null;
      this.worldGodMesh = null;
      this.chainBeams = [];
      this.onComplete = null;
    }

    isPlaying() { return this.active; }

    start(boss, onComplete) {
      const g = this.game;
      const p = g.player;
      this.boss = boss;
      this.onComplete = onComplete;
      this.active = true;
      this.timer = 0;
      this.flags = {};
      this._cleanup();

      g.closeModal();
      p.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0, timeFreeze: 0, aging: 0 };
      p.x = 0; p.z = -1674; p.y = this.world.getHeight(0, -1674);
      p.facingYaw = Math.PI;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.PI;

      if (this.boss) {
        this.boss.mesh.visible = true;
        this.boss.x = 0; this.boss.z = -1700; this.boss.y = this.world.getHeight(0, -1700);
        this.boss.mesh.position.set(0, this.boss.y, -1700);
        this.boss.mesh.rotation.y = 0;
        this.boss.setShackled(false);
        if (!this.boss.mesh.parent) this.scene.add(this.boss.mesh);
      }

      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.remove('hidden');
      g.el.cinemaSceneBadge.textContent = '⏳ 六級之外 · 九大古神之一【時間之神・殘魂】 ⏳';
      g.el.cinemaSubtitle.textContent = '太古星淵盡頭，九大古神之一【時間之神・殘魂】現身！血量 1000 億、傷害高達 20 億的絕望威壓籠罩天地！';
      global.Sound.playBossCharge();
    }

    skip() { if (this.active) this._finish(); }

    _spawnWorldGod() {
      const grp = new THREE.Group();
      const emeraldMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
      const robe = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8.5, 14), emeraldMat);
      robe.position.y = 4.2;
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), goldMat);
      head.position.y = 9.2;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.16, 8, 32), goldMat);
      halo.position.set(0, 7.6, -1.2);
      grp.add(robe, head, halo);
      grp.position.set(-14, this.world.getHeight(-14, -1688) + 6, -1688);
      grp.lookAt(0, 4, -1700);
      this.worldGodMesh = grp;
      this.scene.add(grp);
    }

    _spawnGoldenShackles() {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.14, 8, 32), mat);
        ring.position.set(0, 3.8 + (i % 3) * 1.4, -1700);
        ring.rotation.set(a, a * 0.7, i * 0.4);
        this.scene.add(ring);
        this.chainBeams.push(ring);
      }
    }

    update(dt, time) {
      if (!this.active) return;
      this.timer += dt;
      const t = this.timer;
      const g = this.game;
      const cam = g.camera;
      const gy = this.world.getHeight(0, -1700);

      if (this.boss) {
        this.boss.ringOuter.rotation.z += dt * 1.8;
        this.boss.ringMid.rotation.z -= dt * 2.4;
      }

      if (t < 3.6) {
        // 鏡頭 1：仰望時間之神殘魂
        const k = t / 3.6;
        cam.position.set(Math.sin(k * 0.8) * 14, gy + 4.5 + k * 2.0, -1680 - k * 6);
        cam.lookAt(0, gy + 4.4, -1700);
      } else if (t < 8.0) {
        // 鏡頭 2：世界之神（普神）本尊現身，降下編織數個紀元的 9981 道枷鎖！
        const sub = (t - 3.6) / 4.4;
        if (!this.flags.worldGod) {
          this.flags.worldGod = true;
          this._spawnWorldGod();
          this._spawnGoldenShackles();
          global.Sound.playTimeSlow();
          global.Sound.playBossSlam();
          g.el.cinemaSubtitle.textContent = '蒼穹綻放翡翠神輝——【世界之神（普神）本尊】親臨！降下自己編織了數個紀元的「9981 道法則枷鎖」！';
        }
        // 9981 道金色鎖環轟鳴向時間之神收緊！
        const tight = Math.min(1, sub / 0.75);
        const sc = 1.6 - tight * 1.25;
        this.chainBeams.forEach((r, idx) => {
          r.scale.setScalar(Math.max(0.28, sc));
          r.rotation.z += dt * (idx % 2 === 0 ? 4 : -4);
        });
        if (Math.random() < 0.7) {
          g.spawnParticle((Math.random() - 0.5) * 6, gy + 2 + Math.random() * 5, -1700 + (Math.random() - 0.5) * 6, 0xfde047, 0.35, 0.7);
        }
        cam.position.set(-18 + sub * 10, gy + 9.5 - sub * 2.0, -1678);
        cam.lookAt(0, gy + 4.5, -1700);
      } else if (t < 11.4) {
        // 鏡頭 3：鎖鏈徹底封印，傷害自 20 億壓制為 220！
        if (!this.flags.sealed) {
          this.flags.sealed = true;
          if (this.boss) this.boss.setShackled(true);
          if (this.worldGodMesh) this.worldGodMesh.visible = false;
          global.Sound.playBossSlam();
          g.el.cinemaSubtitle.textContent = '9981 道世界枷鎖徹底鎖死！時間之神殘魂的傷害被硬生生壓制至【220】——世界之神：「去吧，喚醒你真正的實力！」';
        }
        cam.position.set(7.5, gy + 4.8, -1672);
        cam.lookAt(0, gy + 4.0, -1700);
      } else {
        this._finish();
      }
    }

    _cleanup() {
      if (this.worldGodMesh) { this.scene.remove(this.worldGodMesh); this.worldGodMesh = null; }
      for (const r of this.chainBeams) this.scene.remove(r);
      this.chainBeams = [];
    }

    _finish() {
      this.active = false;
      this._cleanup();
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

  // ==================== 打掉 7000 血觸發：切大號恢復萬分之一實力 → 雙方開巨型法相 → 瞬移背後【命運抹除】！ ====================
  class TimeGodFateCutscene {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;
      this.active = false;
      this.timer = 0;
      this.flags = {};
      this.boss = null;
      this.playerAvatar = null;
      this.timeAvatar = null;
      this.fateWeb = null;
      this.onComplete = null;
    }

    isPlaying() { return this.active; }

    start(boss, onComplete) {
      const g = this.game;
      const p = g.player;
      this.boss = boss;
      this.onComplete = onComplete;
      this.active = true;
      this.timer = 0;
      this.flags = {};
      this._cleanup();

      g.closeModal();
      p.debuffs = { slow: 0, fuzz: 0, root: 0, smokeBlind: 0, soulDark: 0, timeFreeze: 0, aging: 0 };
      p.x = 0; p.z = -1676; p.y = this.world.getHeight(0, -1676);
      p.facingYaw = Math.PI;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.PI;

      if (this.boss) {
        this.boss._clearTelegraphs();
        this.boss.x = 0; this.boss.z = -1706; this.boss.y = this.world.getHeight(0, -1706);
        this.boss.mesh.position.set(0, this.boss.y, -1706);
        this.boss.mesh.rotation.y = 0;
        this.boss.mesh.visible = true;
      }

      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      if (g.el.btnSkipCinema) g.el.btnSkipCinema.classList.remove('hidden');
      g.el.cinemaSceneBadge.textContent = '✦ 切大號覺醒 · 雙法相對決・命運抹除 ✦';
      g.el.cinemaSubtitle.textContent = '轟——！削去時間之神 7000 血量的瞬間，你透過戰鬥喚醒了萬分之一的創世實力——直接切大號！';
      p.setFullPowerMode(true);
      global.Sound.playLevelUp();
    }

    skip() { if (this.active) this._finish(); }

    _buildColossalAvatar(isPlayer) {
      const grp = new THREE.Group();
      // 玩家法相：純白創世星輝 × 帝金｜時間之神法相：烈陽鉑金 × 蒼青時砂（徹底擺脫鬼族紫色！）
      const bodyColor = isPlayer ? 0xf8fafc : 0xfbbf24;
      const trimColor = isPlayer ? 0x38bdf8 : 0x67e8f9;
      const bodyMat = new THREE.MeshBasicMaterial({
        color: bodyColor, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const wireMat = new THREE.MeshBasicMaterial({
        color: trimColor, wireframe: true, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending,
      });

      // 高達 26~28 公尺的巍峨法相巨身！
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 3.1, 13.5, 10), bodyMat);
      torso.position.y = 12.2;
      const torsoWire = new THREE.Mesh(new THREE.CylinderGeometry(5.35, 3.25, 13.7, 10), wireMat);
      torsoWire.position.y = 12.2;
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(2.7, 1), bodyMat);
      head.position.y = 21.8;
      // 太陽帝冠 / 創世神冠
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.25, 8, 24), wireMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = 24.1;
      // 背後立體渾天雙環
      const halo = new THREE.Group();
      halo.position.set(0, 19.5, -3.0);
      const hOuter = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.34, 10, 36), wireMat);
      const hInner = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.24, 8, 28), bodyMat);
      hInner.rotation.x = 0.65;
      halo.add(hOuter, hInner);

      // 背後六翼巨型光羽
      [-1, 1].forEach((side) => {
        for (let i = 0; i < 3; i++) {
          const wing = new THREE.Mesh(new THREE.ConeGeometry(1.3, 11 - i * 1.8, 4), i === 1 ? wireMat : bodyMat);
          wing.position.set(side * (6.8 + i * 2.2), 18.5 - i * 2.8, -2.6);
          wing.rotation.z = -side * (0.75 + i * 0.32);
          grp.add(wing);
        }
      });

      // 巨型右臂（供時間之神法相轟拳／玩家法相抬手施展命運！）
      const rightArm = new THREE.Group();
      rightArm.position.set(6.2, 17.5, 0);
      const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 11, 8), bodyMat);
      armMesh.position.y = -5.0;
      const fist = new THREE.Mesh(new THREE.OctahedronGeometry(2.9, 0), wireMat);
      fist.position.y = -10.8;
      rightArm.add(armMesh, fist);

      const leftArm = new THREE.Group();
      leftArm.position.set(-6.2, 17.5, 0);
      leftArm.add(armMesh.clone(), fist.clone());

      grp.add(torso, torsoWire, head, crownRing, halo, rightArm, leftArm);
      grp.rightArm = rightArm;
      grp.halo = halo;
      return grp;
    }

    update(dt, time) {
      if (!this.active) return;
      this.timer += dt;
      const t = this.timer;
      const g = this.game;
      const p = g.player;
      const cam = g.camera;
      const gy = this.world.getHeight(0, -1700);

      if (t < 3.4) {
        // 鏡頭 1：玩家神格爆發・切大號！
        const k = t / 3.4;
        if (Math.random() < 0.75) {
          g.spawnParticle((Math.random() - 0.5) * 4, p.y + 1 + Math.random() * 4, p.z + (Math.random() - 0.5) * 4, 0xfde047, 0.3, 0.7);
        }
        cam.position.set(Math.sin(k * 1.4) * 8, p.y + 3.0 + k * 2.5, p.z + Math.cos(k * 1.4) * 8);
        cam.lookAt(0, p.y + 2.0, p.z);
      } else if (t < 7.6) {
        // 鏡頭 2：雙方同時開啟高達 26~28 公尺的遮天巨型法相！
        const sub = (t - 3.4) / 4.2;
        if (!this.flags.avatars) {
          this.flags.avatars = true;
          this.playerAvatar = this._buildColossalAvatar(true);
          this.playerAvatar.position.set(0, gy, -1676);
          this.playerAvatar.rotation.y = Math.PI;
          this.timeAvatar = this._buildColossalAvatar(false);
          this.timeAvatar.position.set(0, gy, -1706);
          this.timeAvatar.rotation.y = 0;
          this.scene.add(this.playerAvatar, this.timeAvatar);
          if (this.boss) this.boss.setShackled(false); // 掙斷枷鎖全開法相！
          global.Sound.playBossSlam();
          global.Sound.playTimeSlow();
          g.el.cinemaSubtitle.textContent = '天搖地動！時間之神與你同時展開高達數十丈的【遮天法相】，星辰在兩尊神明之間震顫！';
        }
        const grow = Math.min(1, sub / 0.5);
        const sc = 0.25 + grow * 0.75;
        if (this.playerAvatar) { this.playerAvatar.scale.setScalar(sc); this.playerAvatar.halo.rotation.z = time * 1.2; }
        if (this.timeAvatar) { this.timeAvatar.scale.setScalar(sc); this.timeAvatar.halo.rotation.z = -time * 1.5; }
        cam.position.set(36 - sub * 8, gy + 16 + sub * 6, -1691);
        cam.lookAt(0, gy + 13, -1691);
      } else if (t < 11.4) {
        // 鏡頭 3：時間之神法相一拳打出！但玩家一個瞬間移動直接閃到時間之神背後！
        const sub = (t - 7.6) / 3.8;
        if (!this.flags.punch) {
          this.flags.punch = true;
          global.Sound.playBossSlam();
          global.Sound.playGaleGust();
          g.el.cinemaSubtitle.textContent = '時間之神法相凝聚滅世一拳轟然打出——卻在拳鋒及體的剎那，你一個【瞬間移動】閃現至時間之神背後！';
        }
        if (this.timeAvatar) {
          this.timeAvatar.rightArm.rotation.x = -1.6 + Math.min(1, sub * 2.5) * 3.1;
        }
        if (sub >= 0.42 && !this.flags.blinkBehind) {
          this.flags.blinkBehind = true;
          global.Sound.playTeleport();
          g.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, 0, gy + 2, -1676, 0x38bdf8));
          // 玩家與創世法相瞬間移動到時間之神正背後（z = -1716）！
          p.x = 0; p.z = -1714; p.y = this.world.getHeight(0, -1714);
          p.facingYaw = 0;
          p.mesh.position.set(0, p.y, -1714);
          p.mesh.rotation.y = 0;
          if (this.playerAvatar) {
            this.playerAvatar.position.set(0, gy, -1722);
            this.playerAvatar.rotation.y = 0;
          }
          g.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, 0, gy + 2, -1714, 0xfde047));
        }
        cam.position.set(-28 + sub * 14, gy + 15, -1706 + sub * 14);
        cam.lookAt(0, gy + 11, -1708);
      } else if (t < 16.0) {
        // 鏡頭 4：玩家使用【命運能力】，輕輕一碰時間之神——直接抹除這個殘魂的存在！
        const sub = (t - 11.4) / 4.6;
        if (!this.flags.fateErase) {
          this.flags.fateErase = true;
          global.Sound.playLevelUp();
          global.Sound.playTimeSlow();
          g.el.cinemaSubtitle.textContent = '你緩緩抬手，掌心亮起至高無上的【命運能力】——輕輕一碰時間之神的背後，直接從因果長河中抹除了這道殘魂的存在！';

          // 白金命運絲網籠罩時間之神並寸寸抹除
          const web = new THREE.Mesh(
            new THREE.IcosahedronGeometry(14, 1),
            new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
          );
          web.position.set(0, gy + 11, -1706);
          this.fateWeb = web;
          this.scene.add(web);
        }
        if (this.fateWeb) {
          this.fateWeb.rotation.y += dt * 3.0;
          this.fateWeb.scale.setScalar(1 + sub * 0.45);
          this.fateWeb.material.opacity = Math.max(0, 1 - sub * 1.15);
        }
        // 時間之神本體與 26 公尺法相逐漸縮小、崩解化作白金虛無塵埃！
        const shrink = Math.max(0.001, 1 - sub * 1.25);
        if (this.timeAvatar) this.timeAvatar.scale.setScalar(shrink);
        if (this.boss) {
          this.boss.mesh.scale.setScalar(shrink);
          if (shrink <= 0.02) this.boss.mesh.visible = false;
        }
        if (sub < 0.85) {
          for (let k = 0; k < 4; k++) {
            g.spawnParticle((Math.random() - 0.5) * 14, gy + 2 + Math.random() * 18, -1706 + (Math.random() - 0.5) * 14, k % 2 === 0 ? 0xffffff : 0xfde047, 0.45, 1.0);
          }
        }
        cam.position.set(16 - sub * 6, gy + 10, -1726 + sub * 14);
        cam.lookAt(0, gy + 8, -1706);
      } else {
        this._finish();
      }
    }

    _cleanup() {
      if (this.playerAvatar) { this.scene.remove(this.playerAvatar); this.playerAvatar = null; }
      if (this.timeAvatar) { this.scene.remove(this.timeAvatar); this.timeAvatar = null; }
      if (this.fateWeb) { this.scene.remove(this.fateWeb); this.fateWeb = null; }
    }

    _finish() {
      this.active = false;
      this._cleanup();
      const g = this.game;
      const p = g.player;
      p.setFullPowerMode(false);
      p.x = 0; p.z = -1680; p.y = this.world.getHeight(0, -1680);
      p.facingYaw = Math.PI;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y = Math.PI;

      if (this.boss) {
        this.boss.hp = 0;
        this.boss.dead = true;
        this.boss.erased = true;
        this.boss.mesh.scale.setScalar(1);
        this.boss.mesh.visible = false;
        if (this.boss.mesh.parent) this.scene.remove(this.boss.mesh);
      }

      g.el.cinemaBars.classList.add('hidden');
      g.el.hud.classList.remove('hidden');
      g.camYaw = 0;
      g.camLookTarget.set(p.x, p.y + 1.5, p.z);

      const cb = this.onComplete;
      this.onComplete = null;
      if (cb) cb();
    }
  }

  global.TimeGodBoss3D = TimeGodBoss3D;
  global.TimeGodIntroCutscene = TimeGodIntroCutscene;
  global.TimeGodFateCutscene = TimeGodFateCutscene;
})(window);
