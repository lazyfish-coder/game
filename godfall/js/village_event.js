// 晨霧村莊劇情事件：3D 實機運鏡過場動畫（斬旗＋大長老一眼秒殺）＆ 陰魂鬼族 150 大軍攻城戰
(function (global) {
  // ==================== 陰魂鬼兵（血量 250 / 近斬 30 / 勾魂球 10 傷＋暗視 5s / 冷卻 3s / 3 EXP） ====================
  class GhostSoldier3D {
    constructor(scene, x, z, world) {
      this.scene = scene;
      this.x = x;
      this.z = z;
      this.y = world.getHeight(x, z);
      this.jumpY = 0;
      this.jumpVy = 0;

      this.radius = 0.9;
      this.maxHp = 250;
      this.hp = 250;
      this.damage = 30;
      this.soulOrbDamage = 10;
      this.expReward = 3;
      this.attackCd = 1.0 + Math.random() * 2.0; // 冷卻 3 秒
      this.dead = false;

      this.knockVx = 0;
      this.knockVz = 0;
      this.hurtFlash = 0;
      this.animPhase = Math.random() * Math.PI * 2;
      this.def = { name: '陰魂鬼兵', colorHex: 0x7e22ce, accentHex: 0xc084fc };
      this.level = 3;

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

      const cloakMat = new THREE.MeshStandardMaterial({
        color: 0x221233,
        emissive: 0x2e1065,
        emissiveIntensity: 0.35,
        roughness: 0.72,
      });
      this.cloakMat = cloakMat;

      // 飄浮鋸齒幽魂長袍
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.55, 8), cloakMat);
      robe.position.y = 0.95;
      robe.castShadow = true;
      body.add(robe);

      // 兜帽鬼首與發光紫瞳
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), cloakMat);
      hood.position.y = 1.72;
      body.add(hood);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      [-1, 1].forEach((side) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
        eye.position.set(side * 0.1, 1.73, 0.28);
        body.add(eye);
      });

      // 手持紫光勾魂刃
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 1.25, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xa855f7 })
      );
      blade.position.set(0.55, 1.25, 0.25);
      blade.rotation.x = 0.45;
      body.add(blade);
    }

    update(dt, time, player, world, director, game) {
      this.animPhase += dt * 4.5;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.attackCd > 0) this.attackCd -= dt;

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

      // 朝玩家逼近並保持中近距施放勾魂球
      let speed = dist > 7.5 ? 4.8 : dist > 2.2 ? 2.6 : 0;
      this.x += (nx * speed + this.knockVx) * dt;
      this.z += (nz * speed + this.knockVz) * dt;
      this.knockVx *= Math.pow(0.002, dt);
      this.knockVz *= Math.pow(0.002, dt);

      world.constrainEntity(this, false);
      this.y = world.getHeight(this.x, this.z);

      // 每 3 秒冷卻完畢發動攻擊（遠中距射出紫色「勾魂球」，貼身則近斬，皆 30 傷＋暗視 5s）
      if (this.attackCd <= 0 && dist < 24) {
        this.attackCd = 3.0;
        if (dist <= 2.4) {
          if (game.damagePlayer(this.damage, nx * 8, nz * 8)) {
            player.debuffs.soulDark = Math.max(player.debuffs.soulDark, 5.0);
            game.addFloatingText(player.x, player.y + 2.4, player.z, '-30 (勾魂暗視)', '#e879f9', 16);
            global.Sound.playSoulOrb();
          }
        } else {
          director.spawnSoulOrb(this.x, this.y + 1.35, this.z, player, game);
        }
      }

      this.mesh.position.set(this.x, this.y + this.jumpY, this.z);
      this.mesh.rotation.y = Math.atan2(nx, nz);
      this.body.position.y = Math.sin(this.animPhase) * 0.14;
      this.cloakMat.emissive.setHex(this.hurtFlash > 0 ? 0xf0abfc : 0x2e1065);
    }

    takeDamage(rawDamage, pushX, pushZ, lift) {
      this.hp -= rawDamage;
      this.hurtFlash = 0.14;
      this.knockVx += pushX;
      this.knockVz += pushZ;
      if (lift) this.jumpVy = Math.max(this.jumpVy, lift);
      if (this.hp <= 0) {
        this.dead = true;
        this.scene.remove(this.mesh);
      }
      return { dmg: rawDamage, isArmored: false };
    }
  }

  // ==================== 晨霧村莊事件導演（3D 場景道具 + 兩段純 3D 過場運鏡 + 150 大軍） ====================
  class VillageEventDirector {
    constructor(game) {
      this.game = game;
      this.scene = game.scene;
      this.world = game.world;

      // 'none' | 'ready' | 'cutscene_intro' | 'battle' | 'cutscene_elder' | 'cleared'
      this.stage = 'none';
      this.propsBuilt = false;

      // 村口鬼族監聽旗幟
      this.bannerGroup = null;
      this.bannerTop = null;
      this.bannerCut = false;
      this.bannerFallProgress = 0;

      // 護村大陣 3D 穹頂與碎裂晶塊
      this.barrierDome = null;
      this.barrierShards = [];

      // 鬼族大長老 3D 模型與眼神湮滅光束
      this.elderGroup = null;
      this.gazeBeam = null;
      this.elderExploded = false;
      this.elderShards = [];

      // 150 人陰魂鬼族大軍
      this.totalArmy = 150;
      this.spawnedCount = 0;
      this.killedCount = 0;
      this.maxActiveSoldiers = 20;
      this.spawnTimer = 0;
      this.soldiers = [];
      this.soulOrbs = [];

      // 3D 過場導演時間軸狀態
      this.csTime = 0;
      this.csFlags = {};

      // 共用紫色勾魂球幾何體
      this.orbGeo = new THREE.SphereGeometry(0.38, 12, 10);
      this.orbMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
      this.orbHaloMat = new THREE.MeshBasicMaterial({
        color: 0xe879f9,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    }

    // 當大地圖展開建造晨霧村莊後，在村口插上陰魂鬼族監聽旗幟並架設休眠的護村大陣
    ensureVillageProps() {
      if (this.propsBuilt || !this.world.expanded) return;
      this.propsBuilt = true;
      if (this.stage === 'none') this.stage = 'ready';

      // 1. 村口陰魂鬼族監聽旗幟（位於村口牌樓前右側 x=3.8, z=-305）
      const bx = 3.8;
      const bz = -305.5;
      const by = this.world.getHeight(bx, bz);
      const banner = new THREE.Group();
      banner.position.set(bx, by, bz);

      const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.6, metalness: 0.4 });
      const bottomPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.8, 8), poleMat);
      bottomPole.position.y = 0.9;
      bottomPole.castShadow = true;
      banner.add(bottomPole);

      // 上半截旗桿＋黑紫鬼旗（過場會被玩家一刀劈斷倒下！）
      const topGroup = new THREE.Group();
      topGroup.position.set(0, 1.8, 0);
      const upperPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 8), poleMat);
      upperPole.position.y = 1.8;
      upperPole.castShadow = true;
      topGroup.add(upperPole);

      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.12), poleMat);
      crossBar.position.set(0.85, 3.2, 0);
      topGroup.add(crossBar);

      const flagMat = new THREE.MeshStandardMaterial({
        color: 0x3b0764,
        emissive: 0x581c87,
        emissiveIntensity: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.8,
      });
      const flagCloth = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.35), flagMat);
      flagCloth.position.set(0.85, 1.95, 0);
      topGroup.add(flagCloth);

      // 旗面中央發光紫黑「鬼族監聽之眼」
      const listenEye = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshBasicMaterial({ color: 0xe879f9 })
      );
      listenEye.position.set(0.85, 2.15, 0.08);
      this.bannerEye = listenEye;
      topGroup.add(listenEye);

      const bannerLight = new THREE.PointLight(0xa855f7, 1.6, 12);
      bannerLight.position.set(0.85, 2.3, 0.4);
      topGroup.add(bannerLight);

      banner.add(topGroup);
      this.bannerTop = topGroup;
      this.bannerGroup = banner;
      this.scene.add(banner);

      // 2. 護村大陣 3D 保護穹頂（平時隱藏，攻城戰時開啟，大長老降臨時被威壓震得粉碎！）
      const vc = this.world.villageCenter;
      const vy = this.world.getHeight(vc.x, vc.z);
      const domeGroup = new THREE.Group();
      domeGroup.position.set(vc.x, vy, vc.z);
      const domeFill = new THREE.Mesh(
        new THREE.SphereGeometry(31, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.13,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const domeWire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(31.2, 2),
        new THREE.MeshBasicMaterial({
          color: 0xa7f3d0,
          wireframe: true,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
        })
      );
      domeGroup.add(domeFill, domeWire);
      domeGroup.visible = false;
      this.barrierDome = domeGroup;
      this.scene.add(domeGroup);

      // 3. 鬼族大長老 3D 模型（體型高約 5.8m，威壓逼人，於過場登場並被一眼炸碎！）
      this._buildGrandElder();
    }

    _buildGrandElder() {
      const g = new THREE.Group();
      const darkRobe = new THREE.MeshStandardMaterial({
        color: 0x160a24,
        emissive: 0x3b0764,
        emissiveIntensity: 0.45,
        roughness: 0.65,
      });
      const purpleGold = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x6b21a8,
        emissiveIntensity: 0.55,
        metalness: 0.5,
        roughness: 0.35,
      });

      const robe = new THREE.Mesh(new THREE.ConeGeometry(1.85, 4.4, 12), darkRobe);
      robe.position.y = 2.4;
      robe.castShadow = true;
      g.add(robe);

      // 威嚴鬼王肩甲
      [-1, 1].forEach((side) => {
        const pad = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.4, 5), purpleGold);
        pad.position.set(side * 1.45, 4.15, 0);
        pad.rotation.z = side * -0.75;
        g.add(pad);
      });

      // 雙臂
      this.elderLeftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.2, 8), darkRobe);
      this.elderLeftArm.position.set(-1.55, 3.2, 0.4);
      this.elderLeftArm.rotation.z = 0.45;
      this.elderRightArm = this.elderLeftArm.clone();
      this.elderRightArm.position.x = 1.55;
      this.elderRightArm.rotation.z = -0.45;
      g.add(this.elderLeftArm, this.elderRightArm);

      // 骷髏冠冕頭顱與猩紅紫瞳
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), darkRobe);
      head.position.y = 4.95;
      g.add(head);

      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 6, 12), purpleGold);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 5.45;
      g.add(crown);

      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 5), purpleGold);
        horn.position.set(side * 0.58, 5.85, 0);
        horn.rotation.z = side * -0.35;
        g.add(horn);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
        eye.position.set(side * 0.24, 5.0, 0.62);
        g.add(eye);
      });

      // 6 團環繞鬼火
      this.elderFlames = new THREE.Group();
      this.elderFlames.position.y = 3.6;
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xd946ef });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), flameMat);
        f.position.set(Math.cos(a) * 2.5, Math.sin(a * 2) * 0.6, Math.sin(a) * 2.5);
        this.elderFlames.add(f);
      }
      g.add(this.elderFlames);

      const light = new THREE.PointLight(0xc026d3, 3.0, 26);
      light.position.y = 4.0;
      g.add(light);

      g.visible = false;
      this.elderGroup = g;
      this.scene.add(g);
    }

    // ==================== 啟動 3D 實機過場 1：村莊死氣沉沉 → 問村民 → 劈斷鬼旗 → 大軍壓境 ====================
    startIntroCutscene() {
      this.ensureVillageProps();
      this.stage = 'cutscene_intro';
      this.csTime = 0;
      this.csFlags = {};
      this.bannerCut = false;
      this.bannerFallProgress = 0;
      if (this.bannerTop) {
        this.bannerTop.position.set(0, 1.8, 0);
        this.bannerTop.rotation.set(0, 0, 0);
      }

      const g = this.game;
      g.closeModal();
      g.el.hud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      g.el.cinemaSceneBadge.textContent = '✦ 晨霧村莊 · 陰魂壓境 ✦';
      g.el.cinemaSubtitle.textContent = '踏入晨霧村莊……整座村子卻死氣沉沉，村民全都低頭不敢吭聲。';

      // 讓玩家先站在村口南側緩步入村
      g.player.x = 0;
      g.player.z = -302;
      g.player.y = this.world.getHeight(0, -302);
      g.player.facingYaw = Math.PI;
      g.player.mesh.position.set(g.player.x, g.player.y, g.player.z);
      g.player.mesh.rotation.y = Math.PI;
    }

    // ==================== 啟動 3D 實機過場 2：大長老震碎護村大陣 → 全盛一瞬 → 一眼炸爆大長老 ====================
    startElderCutscene() {
      this.ensureVillageProps();
      // 清空場上殘餘鬼兵與勾魂球
      for (const s of this.soldiers) this.scene.remove(s.mesh);
      for (const o of this.soulOrbs) this.scene.remove(o.mesh);
      this.soldiers = [];
      this.soulOrbs = [];

      this.stage = 'cutscene_elder';
      this.csTime = 0;
      this.csFlags = {};
      this.elderExploded = false;

      const g = this.game;
      g.closeModal();
      g.el.hud.classList.add('hidden');
      g.el.invasionHud.classList.add('hidden');
      g.el.cinemaBars.classList.remove('hidden');
      g.el.cinemaSceneBadge.textContent = '✦ 鬼族大長老降臨 · 管理者一瞬覺醒 ✦';
      g.el.cinemaSubtitle.textContent = '陰魂鬼族 150 大軍全數覆滅——漆黑威壓自天際壓落，鬼族大長老親自現身！';

      // 玩家位於村口前方迎面直視大長老
      g.player.x = 0;
      g.player.z = -318;
      g.player.y = this.world.getHeight(0, -318);
      g.player.facingYaw = 0; // 面向南方（+Z，面對村口外降臨的大長老）
      g.player.mesh.position.set(g.player.x, g.player.y, g.player.z);
      g.player.mesh.rotation.y = 0;
      g.player.setFullPowerMode(false);

      // 開啟護村大陣準備被大長老震碎
      if (this.barrierDome) this.barrierDome.visible = true;

      // 鬼族大長老從南方半空緩緩降臨至 (0, -296)
      if (this.elderGroup) {
        const ey = this.world.getHeight(0, -296);
        this.elderGroup.position.set(0, ey + 18, -296);
        this.elderGroup.rotation.y = Math.PI; // 面向北方村莊與玩家
        this.elderGroup.scale.setScalar(1);
        this.elderGroup.visible = true;
      }
      global.Sound.playBossCharge();
    }

    skipCutscene() {
      if (this.stage === 'cutscene_intro') {
        this._finishIntroCutscene();
      } else if (this.stage === 'cutscene_elder') {
        this._finishElderCutscene();
      }
    }

    isCutscenePlaying() {
      return this.stage === 'cutscene_intro' || this.stage === 'cutscene_elder';
    }

    _finishIntroCutscene() {
      const g = this.game;
      // 確保旗幟已被劈倒
      this.bannerCut = true;
      if (this.bannerTop) {
        this.bannerTop.position.set(1.6, -1.2, 0.8);
        this.bannerTop.rotation.set(0.5, 0.2, -1.42);
      }
      if (this.elderGroup) this.elderGroup.visible = false;
      if (this.barrierDome) this.barrierDome.visible = true;

      g.el.cinemaBars.classList.add('hidden');
      g.el.hud.classList.remove('hidden');
      g.el.invasionHud.classList.remove('hidden');

      // 進入 150 人陰魂鬼族攻城保衛戰！
      this.stage = 'battle';
      this.spawnedCount = 0;
      this.killedCount = 0;
      this.spawnTimer = 0;

      // 將玩家擺在村口開戰位置並調整鏡頭面向南方來襲大軍
      g.player.x = 0;
      g.player.z = -304;
      g.player.y = this.world.getHeight(0, -304);
      g.player.facingYaw = 0;
      g.camYaw = Math.PI;

      // 首批先刷 12 名陰魂鬼兵衝上來
      for (let i = 0; i < 12; i++) {
        this._spawnOneGhostSoldier();
      }
      g.showToast('村莊保衛戰開始！擊潰來襲的 150 名陰魂鬼族大軍（小心紫色勾魂球！）');
      g._syncHud();
    }

    _finishElderCutscene() {
      const g = this.game;
      g.player.setFullPowerMode(false);
      if (this.gazeBeam) {
        this.scene.remove(this.gazeBeam);
        this.gazeBeam = null;
      }
      if (this.elderGroup) this.elderGroup.visible = false;
      if (this.barrierDome) this.barrierDome.visible = false;

      g.el.cinemaBars.classList.add('hidden');
      g.el.hud.classList.remove('hidden');
      g.el.invasionHud.classList.add('hidden');

      this.stage = 'cleared';

      // 恢復空間權能【瞬間移動】並散去村莊後方的灰霧牆，開啟 Lv.3／Lv.4 北方練等區！
      const firstUnlock = !g.player.teleportUnlocked;
      g.player.teleportUnlocked = true;
      g.player.hp = g.player.getMaxHp();
      g.player.energy = g.player.getMaxEnergy();

      if (typeof g.onVillageCleared === 'function') {
        g.onVillageCleared();
      }

      // 必掉一件古神遺物慶祝村莊解放
      if (firstUnlock) {
        const leg = global.GameData.generateEquipment(Math.max(8, g.player.level + 3), null, 4);
        g.lootDrops.push(new global.GameEntities3D.LootDrop3D(this.scene, leg, g.player.x, g.player.z + 3, this.world));
      }

      g.showToast('鬼族大長老伏誅！村莊後方灰霧散去，可向北挑戰 Lv.3／Lv.4 魔物，並已恢復【瞬間移動】(按 R)！');
      g.pushLootFeed(
        '🌫 <b>村莊後方灰霧已散去！</b>可往北探索【暮色原野 (Lv.3)】與【古神遺境 (Lv.4)】練等刷裝！',
        '#38bdf8'
      );
      g.pushLootFeed(
        '🌌 <b>恢復權能【瞬間移動】(按 R)</b>：冷卻 15s · 最遠 30m · 耗能 50（可於增強面板 U 升級最多 20 次）',
        '#fde047'
      );
      global.Sound.playLevelUp();
      g._syncHud();
    }

    // ==================== 每幀更新：觸發檢查 / 3D 運鏡過場 / 150 大軍戰鬥 ====================
    update(dt, worldDt, time) {
      this.ensureVillageProps();

      // 鬼旗監聽之眼微旋
      if (this.bannerEye && !this.bannerCut) {
        this.bannerEye.rotation.y = time * 2.4;
      }

      // 更新碎裂的護村大陣晶塊與大長老爆炸碎片
      this._updateShards(dt);

      // 檢查玩家是否首度抵達晨霧村莊（僅限村莊周邊 z: -298 ~ -405，避免作者面板直接傳送北方古神遺境時誤觸發！）
      if (this.stage === 'ready' && this.world.expanded) {
        const p = this.game.player;
        const distV = Math.hypot(p.x - this.world.villageCenter.x, p.z - this.world.villageCenter.z);
        if (distV < 54 || (p.z <= -298 && p.z >= -405)) {
          this.startIntroCutscene();
          return;
        }
      }

      if (this.stage === 'cutscene_intro') {
        this._updateIntroCutscene(dt, time);
        return;
      }

      if (this.stage === 'cutscene_elder') {
        this._updateElderCutscene(dt, time);
        return;
      }

      if (this.stage === 'battle') {
        this._updateBattle(worldDt, time);
      }
    }

    _updateIntroCutscene(dt, time) {
      this.csTime += dt;
      const t = this.csTime;
      const g = this.game;
      const p = g.player;
      const cam = g.camera;
      const bannerPos = this.bannerGroup ? this.bannerGroup.position : new THREE.Vector3(3.8, 0, -305.5);
      const talkVillager = this.world.villagers[0];

      if (t < 3.0) {
        // 鏡頭 1：俯瞰推近，玩家緩緩走進寂靜的晨霧村莊
        const k = t / 3.0;
        p.x = 0;
        p.z = -302 - k * 24;
        p.y = this.world.getHeight(p.x, p.z);
        p.facingYaw = Math.PI;
        p.walkCycle += dt * 7;
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.y = Math.PI;
        p.bodyGroup.position.y = Math.abs(Math.sin(p.walkCycle)) * 0.1;

        cam.position.set(-10 + k * 5, p.y + 7.5 - k * 2.2, -310 - k * 14);
        cam.lookAt(p.x, p.y + 1.6, p.z - 6);
      } else if (t < 6.4) {
        // 鏡頭 2：玩家走向廣場路人詢問，路人驚恐望向村口黑紫旗幟
        if (!this.csFlags.shot2) {
          this.csFlags.shot2 = true;
          g.el.cinemaSubtitle.textContent = '村民（壓低聲音顫抖）：「大人快噤聲！我們長期遭『陰魂鬼族』壓榨……村口那面紫黑旗幟就是他們用來監聽我們的！」';
        }
        const vx = talkVillager ? talkVillager.x : -5;
        const vz = talkVillager ? talkVillager.z : -342;
        const vy = this.world.getHeight(vx, vz);

        p.x = vx + 1.8;
        p.z = vz + 1.4;
        p.y = this.world.getHeight(p.x, p.z);
        p.facingYaw = Math.atan2(vx - p.x, vz - p.z);
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.y = p.facingYaw;
        p.bodyGroup.position.y = 0;

        if (talkVillager) {
          // 村民先看玩家，後半段緊張回頭瞄向村口旗幟
          const lookBanner = t > 4.6;
          talkVillager.mesh.rotation.y = lookBanner
            ? Math.atan2(bannerPos.x - vx, bannerPos.z - vz)
            : Math.atan2(p.x - vx, p.z - vz);
        }

        const k = (t - 3.0) / 3.4;
        cam.position.set(p.x + 3.6 - k * 1.2, p.y + 2.3, p.z + 3.2);
        cam.lookAt(vx, vy + 1.4, vz);
      } else if (t < 9.6) {
        // 鏡頭 3：玩家瞬間折返村口，喚劍一刀劈斷鬼族監聽旗幟！
        if (!this.csFlags.shot3) {
          this.csFlags.shot3 = true;
          g.el.cinemaSubtitle.textContent = '管理者面不改色轉身回到村口，喚出神劍——一刀斬向陰魂鬼族的監聽魂旗！';
          p.x = bannerPos.x - 2.3;
          p.z = bannerPos.z + 1.4;
          p.y = this.world.getHeight(p.x, p.z);
          p.facingYaw = Math.atan2(bannerPos.x - p.x, bannerPos.z - p.z);
          p.mesh.position.set(p.x, p.y, p.z);
          p.mesh.rotation.y = p.facingYaw;
        }

        // 在 7.35 秒正式揮劍劈斷旗幟！
        if (t >= 7.35 && !this.csFlags.slashed) {
          this.csFlags.slashed = true;
          this.bannerCut = true;
          global.Sound.playSlash(2);
          global.Sound.playBossSlam();
          g.slashes.push(new global.GameEntities3D.SlashEffect3D(
            this.scene, p.x, p.y, p.z, p.facingYaw, global.GameData.COMBO_MOVES[2]
          ));
          for (let i = 0; i < 28; i++) {
            g.spawnParticle(bannerPos.x, bannerPos.y + 2.1, bannerPos.z, i % 2 === 0 ? 0xe879f9 : 0xfde047, 0.25, 0.65);
          }
        }

        // 旗幟上半截斷裂翻轉倒地動畫
        if (this.bannerCut && this.bannerTop) {
          this.bannerFallProgress = Math.min(1, this.bannerFallProgress + dt * 2.2);
          const fp = this.bannerFallProgress;
          this.bannerTop.position.set(fp * 1.6, 1.8 - fp * 3.0, fp * 0.8);
          this.bannerTop.rotation.set(fp * 0.5, fp * 0.2, -fp * 1.42);
        }

        const shake = this.csFlags.slashed && t < 7.8 ? (Math.random() - 0.5) * 0.45 : 0;
        cam.position.set(bannerPos.x - 5.5 + shake, bannerPos.y + 3.2 + shake, bannerPos.z + 6.5);
        cam.lookAt(bannerPos.x, bannerPos.y + 2.0, bannerPos.z);
      } else if (t < 13.4) {
        // 鏡頭 4：天際紫光湧動，鬼族大長老虛影震怒感應，護村大陣亮起，150 大軍殺來！
        if (!this.csFlags.shot4) {
          this.csFlags.shot4 = true;
          g.el.cinemaSubtitle.textContent = '旗幟碎裂的剎那，遠方鬼族大長老立刻感應到挑釁——率領 150 陰魂鬼族大軍踏向晨霧村莊！';
          global.Sound.playBossCharge();
          if (this.barrierDome) this.barrierDome.visible = true;
          if (this.elderGroup) {
            this.elderGroup.position.set(0, this.world.getHeight(0, -278) + 9, -278);
            this.elderGroup.rotation.y = Math.PI;
            this.elderGroup.scale.setScalar(1.65);
            this.elderGroup.visible = true;
          }
        }
        if (this.elderFlames) this.elderFlames.rotation.y = time * 3.2;
        const k = (t - 9.6) / 3.8;
        cam.position.set(6 - k * 12, p.y + 6.5 + k * 4.5, -314 - k * 6);
        cam.lookAt(0, p.y + 6.0, -280);
      } else {
        this._finishIntroCutscene();
      }
    }

    _updateElderCutscene(dt, time) {
      this.csTime += dt;
      const t = this.csTime;
      const g = this.game;
      const p = g.player;
      const cam = g.camera;
      const ey = this.world.getHeight(0, -296);

      if (this.elderFlames) this.elderFlames.rotation.y = time * 3.5;

      if (t < 3.2) {
        // 鏡頭 1：鬼族大長老自漆黑高空緩降，壓迫感十足
        const k = Math.min(1, t / 2.6);
        const ease = 1 - Math.pow(1 - k, 3);
        if (this.elderGroup) {
          this.elderGroup.position.set(0, ey + (1 - ease) * 18, -296);
        }
        cam.position.set(-7.5 + k * 3.5, ey + 2.4 + k * 1.8, -306);
        cam.lookAt(0, ey + 4.2 + (1 - ease) * 10, -296);
      } else if (t < 6.4) {
        // 鏡頭 2：大長老雙臂張開釋放威壓，瞬間將整個 3D 護村大陣震得粉碎！
        if (!this.csFlags.shatter) {
          this.csFlags.shatter = true;
          g.el.cinemaSubtitle.textContent = '「區區螻蟻也敢斷我魂旗！」——大長老威壓一震，護村大陣當場崩碎四散！';
          if (this.elderLeftArm && this.elderRightArm) {
            this.elderLeftArm.rotation.z = 1.45;
            this.elderRightArm.rotation.z = -1.45;
          }
          global.Sound.playBossSlam();
          this._shatterVillageBarrier();
        }
        const shake = t < 4.1 ? (Math.random() - 0.5) * 0.75 : 0;
        cam.position.set(11 + shake, ey + 7.5 + shake, -316);
        cam.lookAt(0, ey + 4.5, -310);
      } else if (t < 9.6) {
        // 鏡頭 3：鏡頭急切至管理者兜帽特寫！金色完整神環與通天神柱轟然點燃！
        if (!this.csFlags.fullPower) {
          this.csFlags.fullPower = true;
          g.el.cinemaSubtitle.textContent = '歷經血戰的共鳴——這一瞬，墜落的世界管理者短暫恢復了全盛時期的全部實力！';
          p.setFullPowerMode(true);
          global.Sound.playLevelUp();
          for (let i = 0; i < 36; i++) {
            g.spawnParticle(p.x + (Math.random() - 0.5) * 2.4, p.y + Math.random() * 2.8, p.z + (Math.random() - 0.5) * 2.4, 0xfde047, 0.28, 0.9);
          }
        }
        const k = (t - 6.4) / 3.2;
        cam.position.set(p.x + 1.8 - k * 1.1, p.y + 1.85 + k * 0.35, p.z + 3.4 - k * 1.0);
        cam.lookAt(p.x, p.y + 1.55, p.z);
      } else if (t < 13.0) {
        // 鏡頭 4：管理者僅僅一個眼神——金色裁決視線光束射穿鬼族大長老，將其當場炸碎！
        if (!this.csFlags.obliterate) {
          this.csFlags.obliterate = true;
          g.el.cinemaSubtitle.textContent = '僅僅一個視線——鬼族大長老連慘叫都來不及發出，便在神權威壓下轟然炸裂湮滅！';
          global.Sound.playDivineObliterate();
          this._spawnGazeBeam(p.x, p.y + 1.52, p.z, 0, ey + 3.8, -296);
          this._explodeGrandElder(0, ey + 3.6, -296);
        }
        if (this.gazeBeam) {
          const fade = Math.max(0, 1 - (t - 9.6) / 1.1);
          this.gazeBeam.material.opacity = fade;
        }
        const shake = t < 10.6 ? (Math.random() - 0.5) * 1.1 : 0;
        cam.position.set(-8.5 + shake, ey + 5.0 + shake, -310);
        cam.lookAt(0, ey + 3.6, -296);
      } else if (t < 16.0) {
        // 鏡頭 5：全盛威光退去，空間青金裂隙環繞周身，喚醒【瞬間移動】！
        if (!this.csFlags.awakeTp) {
          this.csFlags.awakeTp = true;
          p.setFullPowerMode(false);
          g.el.cinemaSubtitle.textContent = '全盛威能雖只持續了一瞬，卻徹底喚醒了你原本的空間權能——【瞬間移動】(按 R)！';
          global.Sound.playTeleport();
          g.vfxEffects.push(new global.GameEntities3D.TeleportRift3D(this.scene, p.x, p.y, p.z, 0x38bdf8));
        }
        const k = (t - 13.0) / 3.0;
        cam.position.set(p.x + Math.sin(k * 1.2) * 6.5, p.y + 3.2, p.z + Math.cos(k * 1.2) * 6.5);
        cam.lookAt(p.x, p.y + 1.4, p.z);
      } else {
        this._finishElderCutscene();
      }
    }

    _shatterVillageBarrier() {
      if (this.barrierDome) this.barrierDome.visible = false;
      const vc = this.world.villageCenter;
      const vy = this.world.getHeight(vc.x, vc.z);
      const shardGeo = new THREE.OctahedronGeometry(0.95, 0);
      const shardMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.9 });

      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const elev = 0.15 + Math.random() * 0.9;
        const r = 28;
        const sx = vc.x + Math.cos(a) * Math.cos(elev) * r;
        const sy = vy + Math.sin(elev) * r;
        const sz = vc.z + Math.sin(a) * Math.cos(elev) * r;
        const m = new THREE.Mesh(shardGeo, shardMat.clone());
        m.position.set(sx, sy, sz);
        this.scene.add(m);
        this.barrierShards.push({
          mesh: m,
          vx: Math.cos(a) * (6 + Math.random() * 10),
          vy: 4 + Math.random() * 8,
          vz: Math.sin(a) * (6 + Math.random() * 10),
          life: 2.2,
        });
      }
    }

    _spawnGazeBeam(x1, y1, z1, x2, y2, z2) {
      const dist = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
      const geo = new THREE.CylinderGeometry(0.28, 0.55, dist, 12, 1, true);
      geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(geo, mat);
      beam.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
      beam.lookAt(x2, y2, z2);
      this.gazeBeam = beam;
      this.scene.add(beam);
    }

    _explodeGrandElder(ex, ey, ez) {
      if (this.elderGroup) this.elderGroup.visible = false;
      this.elderExploded = true;
      const g = this.game;
      g.vfxEffects.push(new global.GameEntities3D.TimeBurst3D(this.scene, ex, ey - 1, ez));

      const geo = new THREE.DodecahedronGeometry(0.55, 0);
      for (let i = 0; i < 48; i++) {
        const col = i % 3 === 0 ? 0xfde047 : i % 2 === 0 ? 0xc026d3 : 0x2e1065;
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 }));
        m.position.set(ex + (Math.random() - 0.5) * 2, ey + (Math.random() - 0.5) * 3, ez + (Math.random() - 0.5) * 2);
        this.scene.add(m);
        const a = Math.random() * Math.PI * 2;
        const spd = 8 + Math.random() * 20;
        this.elderShards.push({
          mesh: m,
          vx: Math.cos(a) * spd,
          vy: 5 + Math.random() * 14,
          vz: Math.sin(a) * spd,
          life: 2.0 + Math.random() * 0.8,
        });
      }
    }

    _updateShards(dt) {
      const stepList = (list) => {
        for (let i = list.length - 1; i >= 0; i--) {
          const s = list[i];
          s.life -= dt;
          if (s.life <= 0) {
            this.scene.remove(s.mesh);
            list.splice(i, 1);
            continue;
          }
          s.vy -= 14 * dt;
          s.mesh.position.x += s.vx * dt;
          s.mesh.position.y += s.vy * dt;
          s.mesh.position.z += s.vz * dt;
          s.mesh.rotation.x += dt * 5;
          s.mesh.rotation.y += dt * 4;
          s.mesh.material.opacity = Math.min(1, s.life * 0.7);
        }
      };
      stepList(this.barrierShards);
      stepList(this.elderShards);
    }

    // ==================== 150 鬼族大軍攻城戰邏輯 ====================
    _spawnOneGhostSoldier() {
      if (this.spawnedCount >= this.totalArmy) return;
      this.spawnedCount += 1;
      // 在村口外圍扇形區域蜂擁而來
      const angle = (Math.random() - 0.5) * 2.1;
      const dist = 16 + Math.random() * 22;
      const sx = Math.sin(angle) * dist;
      const sz = -302 + Math.cos(angle) * dist;
      this.soldiers.push(new GhostSoldier3D(this.scene, sx, sz, this.world));
    }

    spawnSoulOrb(x, y, z, player, game) {
      const group = new THREE.Group();
      const core = new THREE.Mesh(this.orbGeo, this.orbMat);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), this.orbHaloMat);
      group.add(core, halo);
      group.position.set(x, y, z);
      this.scene.add(group);

      const dx = player.x - x;
      const dy = (player.y + 1.1) - y;
      const dz = player.z - z;
      const len = Math.hypot(dx, dy, dz) || 1;
      const spd = 15.5;

      this.soulOrbs.push({
        mesh: group,
        x, y, z,
        vx: (dx / len) * spd,
        vy: (dy / len) * spd,
        vz: (dz / len) * spd,
        life: 2.8,
      });
      global.Sound.playSoulOrb();
    }

    _updateBattle(dt, time) {
      const g = this.game;
      const p = g.player;

      // 持續從 150 兵池補兵，直到 150 人全部出擊
      this.spawnTimer += dt;
      if (this.spawnTimer >= 0.45 && this.soldiers.length < this.maxActiveSoldiers && this.spawnedCount < this.totalArmy) {
        this.spawnTimer = 0;
        this._spawnOneGhostSoldier();
      }

      // 更新所有鬼族小兵
      for (const s of this.soldiers) {
        s.update(dt, time, p, this.world, this, g);
      }
      this.soldiers = this.soldiers.filter((s) => !s.dead);

      // 鬼兵彼此防重疊
      for (let i = 0; i < this.soldiers.length; i++) {
        for (let j = i + 1; j < this.soldiers.length; j++) {
          const a = this.soldiers[i];
          const b = this.soldiers[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz) || 0.01;
          const minD = a.radius + b.radius + 0.25;
          if (dist < minD) {
            const push = (minD - dist) * 0.35;
            a.x -= (dx / dist) * push;
            a.z -= (dz / dist) * push;
            b.x += (dx / dist) * push;
            b.z += (dz / dist) * push;
          }
        }
      }

      // 更新紫色勾魂球（命中造成 10 傷＋視線變暗 5 秒！）
      for (let i = this.soulOrbs.length - 1; i >= 0; i--) {
        const o = this.soulOrbs[i];
        o.life -= dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.z += o.vz * dt;
        o.mesh.position.set(o.x, o.y, o.z);
        if (Math.random() < 0.45) g.spawnParticle(o.x, o.y, o.z, 0xa855f7, 0.16, 0.32);

        const d = Math.hypot(p.x - o.x, p.z - o.z);
        const hitP = d < 1.25 && Math.abs(o.y - (p.y + 1.1)) < 1.6 && p.dashTimer <= 0;
        const gy = this.world.getHeight(o.x, o.z);
        if (hitP || o.y <= gy + 0.2 || o.life <= 0) {
          this.scene.remove(o.mesh);
          this.soulOrbs.splice(i, 1);
          if (hitP) {
            if (g.damagePlayer(10, o.vx * 0.35, o.vz * 0.35)) {
              p.debuffs.soulDark = Math.max(p.debuffs.soulDark, 5.0);
              g.addFloatingText(p.x, p.y + 2.5, p.z, '-10 (勾魂暗視 5s!)', '#e879f9', 17);
              global.Sound.playSoulOrb();
            }
          }
        }
      }

      // 150 名鬼族小兵全數斬殺完畢 → 立刻進入鬼族大長老降臨 3D 動畫！
      if (this.killedCount >= this.totalArmy && this.soldiers.length === 0) {
        this.startElderCutscene();
      }
    }

    onSoldierKilled(soldier) {
      this.killedCount += 1;
      const g = this.game;
      global.Sound.playKill();
      g.player.kills += 1;

      for (let i = 0; i < 14; i++) {
        g.spawnParticle(soldier.x, soldier.y + 1.0, soldier.z, i % 2 === 0 ? 0xa855f7 : 0x3b0764, 0.24, 0.55);
      }

      // 每隻陰魂鬼兵給 3 EXP！
      const orbMesh = new THREE.Mesh(g.orbGeo, g.orbMat);
      orbMesh.position.set(soldier.x, soldier.y + 1.0, soldier.z);
      this.scene.add(orbMesh);
      g.expOrbs.push({
        mesh: orbMesh,
        x: soldier.x,
        y: soldier.y + 1.0,
        z: soldier.z,
        vy: 3.8,
        amount: soldier.expReward, // 3 EXP
        age: 0,
      });

      if (Math.random() < 0.22) {
        const item = global.GameData.generateEquipment(g.player.level + 3);
        g.lootDrops.push(new global.GameEntities3D.LootDrop3D(this.scene, item, soldier.x, soldier.z, this.world));
        global.Sound.playLoot(item.rarity.tier);
      }
    }

    getRemainingCount() {
      return Math.max(0, this.totalArmy - this.killedCount);
    }

    // 作者面板測試用：一鍵清空剩餘大軍直接進入大長老 3D 過場
    devClearArmyNow() {
      this.ensureVillageProps();
      for (const s of this.soldiers) this.scene.remove(s.mesh);
      for (const o of this.soulOrbs) this.scene.remove(o.mesh);
      this.soldiers = [];
      this.soulOrbs = [];
      this.spawnedCount = this.totalArmy;
      this.killedCount = this.totalArmy;
      this.startElderCutscene();
    }
  }

  global.VillageEventDirector = VillageEventDirector;
  global.GhostSoldier3D = GhostSoldier3D;
})(window);
