// Three.js 3D 原初草原世界：天空穹頂、暖陽即時陰影、起伏綠丘、Instanced 3D 草叢與野花、墜落神印遺跡、飄浮靈塵與立體灰霧邊界牆
(function (global) {
  class MeadowWorld3D {
    constructor(scene) {
      this.scene = scene;
      this.radius = global.GameData.WORLD_RADIUS; // 135m
      this.expanded = false;
      this.beyondVillageExpanded = false; // 擊敗鬼族大長老後散去村後灰霧，開啟 Lv.3 & Lv.4 區域
      this.ghostRealmExpanded = false; // 擊敗世界守衛者取得《鬼族情報》後，開啟北方陰魂鬼域・鬼門關
      this.ghostSectExpanded = false; // 擊敗守門人鬼族泰坦後，破開鬼門直闖【陰魂宗門大殿】
      this.beyondSectExpanded = false; // 擊敗鬼族族長並讀完創世者卷軸後，展開鬼族後方 Lv.5 & Lv.6 + 六級之外的時間聖殿
      this.beyondTimeExpanded = false; // 抹除時間之神殘魂後，展開 Lv.7 時隙回廊 & Lv.8 命運星海 + 界碑死門（守界者）
      this.deadContinentExpanded = false; // 擊敗【守界者】後，跨過界碑進入死寂大陸（Lv.20 / Lv.21 / Lv.22）
      this.northExtent = 0; // 0 → -295 → -615 → -855 → -1120 → -1680 → -2360 → -2960
      this.timeGateSealZ = -1800;
      this.boundaryGateSealZ = -2440;
      this.boundaryBarrier = null;
      this.timeSanctumClock = null;
      this.villageNorthMistZ = -392;
      this.ghostGateSealZ = -900;
      this.villageCenter = { x: 0, z: -348 };
      this.villageSafeRadius = 46;
      this.ghostFlames = [];
      this.ghostGatePortal = null;

      this.sunLight = null;
      this.altarRings = [];
      this.mistGroup = new THREE.Group();
      this.scene.add(this.mistGroup);
      this.villageBackMistGroup = new THREE.Group();
      this.scene.add(this.villageBackMistGroup);
      this.villageBackMistSprites = [];
      this.mistSprites = [];
      this.mistTex = null;
      this.grassTex = null;
      this.motes = null;
      this.moteData = [];
      this.grassMesh = null;
      this.pillarColliders = [];
      this.villagers = [];
      this.chimneySmokes = [];
      this.simTime = 0;

      this._setupFogAndLights();
      this._createSkyDome();
      this._createTerrain();
      this._createFallenAltar();
      this._createAncientRuins();
      this._createInstancedGrassAndFlowers();
      this._createGreyMistWall();
      this._createAmbientMotes();
    }

    // 柔和起伏的 3D 地形高度（中央出生點、晨霧村莊與鬼門關廣場皆平滑整平）
    getHeight(x, z) {
      const distCenter = Math.hypot(x, z);
      const flatCenter = Math.min(1, Math.max(0, (distCenter - 8) / 14));
      const distVillage = Math.hypot(x - this.villageCenter.x, z - this.villageCenter.z);
      const flatVillage = Math.min(1, Math.max(0, (distVillage - 40) / 18));
      const distGhost = Math.hypot(x, z - (-868));
      const flatGhost = Math.min(1, Math.max(0, (distGhost - 44) / 20));
      const distSect = Math.hypot(x, z - (-1075));
      const flatSect = Math.min(1, Math.max(0, (distSect - 68) / 22));
      const distTime = Math.hypot(x, z - (-1700));
      const flatTime = Math.min(1, Math.max(0, (distTime - 64) / 22));
      const distBoundary = Math.hypot(x, z - (-2340));
      const flatBoundary = Math.min(1, Math.max(0, (distBoundary - 64) / 22));
      const distDragon = Math.hypot(x, z - (-2980));
      const flatDragon = Math.min(1, Math.max(0, (distDragon - 62) / 22));
      const h =
        Math.sin(x * 0.055) * Math.cos(z * 0.055) * 1.15 +
        Math.sin(x * 0.11 + z * 0.08) * 0.45 +
        Math.cos(distCenter * 0.09) * 0.3;
      return h * flatCenter * flatVillage * flatGhost * flatSect * flatTime * flatBoundary * flatDragon;
    }

    getZone(x, z) {
      if (!this.expanded || z > -135) return { id: 'meadow1', name: '原初草原 (Lv.1)' };
      if (this.deadContinentExpanded && z < -2860) return { id: 'dead22', name: '死寂大陸 · 寂滅深陸 (Lv.22)' };
      if (this.deadContinentExpanded && z < -2660) return { id: 'dead21', name: '死寂大陸 · 枯骨荒原 (Lv.21)' };
      if (this.deadContinentExpanded && z < -2455) return { id: 'dead20', name: '死寂大陸 · 死寂外域 (Lv.20)' };
      if (this.beyondTimeExpanded && z < -2230) return { id: 'boundary_gate', name: '死寂邊界 · 守界死門' };
      if (this.beyondTimeExpanded && z < -2020) return { id: 'fate8', name: '命運星海 (Lv.8)' };
      if (this.beyondTimeExpanded && z < -1810) return { id: 'chrono7', name: '時隙回廊 (Lv.7)' };
      if (this.beyondSectExpanded && z < -1580) return { id: 'time_sanctum', name: '六級之外 · 時間聖殿' };
      if (this.beyondSectExpanded && z < -1340) return { id: 'abyss6', name: '太古星淵 (Lv.6)' };
      if (this.beyondSectExpanded && z < -1165) return { id: 'nether5', name: '幽冥荒境 (Lv.5)' };
      if (this.ghostSectExpanded && z < -906) return { id: 'ghost_sect', name: '陰魂鬼族・宗門大殿前' };
      if (this.ghostRealmExpanded && z < -740) return { id: 'ghost_gate', name: '陰魂鬼域・鬼門關' };
      if (this.beyondVillageExpanded && z < -540) return { id: 'ruins4', name: '古神遺境 (Lv.4)' };
      if (this.beyondVillageExpanded && z < -396) return { id: 'highland3', name: '暮色原野 (Lv.3)' };
      const distV = Math.hypot(x - this.villageCenter.x, z - this.villageCenter.z);
      if (distV < this.villageSafeRadius || (z < -298 && z >= -396)) return { id: 'village', name: '晨霧村莊 (安全區)' };
      return { id: 'meadow2', name: '深層草原 (Lv.2)' };
    }

    isInVillageSafeZone(x, z) {
      if (!this.expanded) return false;
      return Math.hypot(x - this.villageCenter.x, z - this.villageCenter.z) < this.villageSafeRadius + 4;
    }

    _setupFogAndLights() {
      // 寬闊草原清澈遠景霧，與邊界灰霧無縫融合
      this.scene.fog = new THREE.FogExp2(0x9eaab2, 0.0068);

      // 天空與草地反光半球光
      const hemi = new THREE.HemisphereLight(0xdff4ff, 0x457342, 0.92);
      hemi.position.set(0, 50, 0);
      this.scene.add(hemi);

      // 暖金色斜射日光 + 即時軟陰影
      const sun = new THREE.DirectionalLight(0xfff2d2, 1.25);
      sun.position.set(36, 48, 28);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 140;
      const d = 34;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);
      this.scene.add(sun.target);
      this.sunLight = sun;

      // 柔和冷色補光增加立體層次
      const rim = new THREE.DirectionalLight(0x8be2ff, 0.28);
      rim.position.set(-30, 18, -28);
      this.scene.add(rim);
    }

    _createSkyDome() {
      const skyGeo = new THREE.SphereGeometry(380, 32, 20);
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          topColor: { value: new THREE.Color(0x3a82c4) },
          midColor: { value: new THREE.Color(0x8ecae6) },
          horizonColor: { value: new THREE.Color(0xb2bdc4) },
          sunDir: { value: new THREE.Vector3(36, 48, 28).normalize() },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 midColor;
          uniform vec3 horizonColor;
          uniform vec3 sunDir;
          varying vec3 vWorldPos;
          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y, 0.0, 1.0);
            vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.34, h));
            col = mix(col, topColor, smoothstep(0.28, 0.88, h));
            float sunDot = max(dot(dir, sunDir), 0.0);
            col += vec3(1.0, 0.94, 0.78) * pow(sunDot, 22.0) * 0.55;
            col += vec3(1.0, 0.98, 0.9) * pow(sunDot, 220.0) * 1.1;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });
      this.scene.add(new THREE.Mesh(skyGeo, skyMat));
    }

    _createGrassTexture() {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#53944e';
      ctx.fillRect(0, 0, size, size);

      let seed = 4201;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const tones = [
        'rgba(116, 178, 86, 0.32)',
        'rgba(62, 122, 64, 0.28)',
        'rgba(156, 198, 98, 0.22)',
        'rgba(92, 148, 76, 0.26)',
      ];
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = tones[i % tones.length];
        const x = rand() * size;
        const y = rand() * size;
        const r = 18 + rand() * 48;
        for (const ox of [-size, 0, size]) {
          for (const oy of [-size, 0, size]) {
            if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
            ctx.beginPath();
            ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 細膩草地筆觸
      for (let i = 0; i < 950; i++) {
        const x = rand() * size;
        const y = rand() * size;
        ctx.strokeStyle = rand() > 0.5 ? 'rgba(176, 218, 114, 0.28)' : 'rgba(42, 88, 48, 0.26)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 5, y - 4 - rand() * 6);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(28, 28);
      this.grassTex = tex;
      return tex;
    }

    _createTerrain() {
      // 區塊 1（原初草原 Lv.1）：嚴格覆蓋 z: +180 ~ -150（與後續北方區塊完全零重疊、無縫拼接，杜絕地板閃爍！）
      const geo = new THREE.PlaneGeometry(360, 330, 96, 88);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cCenter = new THREE.Color(0x9ab08e);
      const cMeadow = new THREE.Color(0xffffff);
      const cSun = new THREE.Color(0xf6ffd6);
      const cEdge = new THREE.Color(0x909ca3);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i) + 15; // z: +180 ~ -150
        pos.setZ(i, z);
        const y = this.getHeight(x, z);
        pos.setY(i, y);

        const dist = Math.hypot(x, z);
        tmp.copy(cMeadow);
        if (y > 0.4) tmp.lerp(cSun, Math.min(0.45, (y - 0.4) * 0.45));
        if (dist < 7.5) tmp.lerp(cCenter, (1 - dist / 7.5) * 0.45);
        if (dist > this.radius - 10) {
          const t = Math.min(1, (dist - (this.radius - 10)) / 18);
          tmp.lerp(cEdge, t * 0.82);
        }
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        map: this._createGrassTexture(),
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02,
      });

      const terrain = new THREE.Mesh(geo, mat);
      terrain.receiveShadow = true;
      this.scene.add(terrain);
      this.terrainMesh = terrain;
    }

    // 中央墜落神座遺跡（玩家出生點）
    _createFallenAltar() {
      const group = new THREE.Group();

      // 古老石板圓台
      const baseGeo = new THREE.CylinderGeometry(5.6, 6.4, 0.34, 24);
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0xb7c0bc,
        roughness: 0.85,
        metalness: 0.08,
      });
      const base = new THREE.Mesh(baseGeo, stoneMat);
      base.position.y = 0.08;
      base.receiveShadow = true;
      group.add(base);

      // 8 塊碎裂神紋石碑環繞
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.7), stoneMat);
        slab.position.set(Math.cos(a) * 5.2, 0.22, Math.sin(a) * 5.2);
        slab.rotation.y = -a + Math.PI / 2;
        slab.rotation.z = (Math.random() - 0.5) * 0.16;
        slab.castShadow = true;
        slab.receiveShadow = true;
        group.add(slab);
      }

      // 兩層懸浮發光金色＋青色神權法陣環
      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(3.8, 4.05, 48),
        new THREE.MeshBasicMaterial({
          color: 0xf0cf85,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.3;
      group.add(outerRing);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(2.1, 2.28, 36),
        new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          transparent: true,
          opacity: 0.58,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.34;
      group.add(innerRing);

      // 柔和神印點光
      const altarLight = new THREE.PointLight(0xf6d88b, 0.9, 14);
      altarLight.position.set(0, 1.8, 0);
      group.add(altarLight);

      this.altarRings.push(outerRing, innerRing);
      this.scene.add(group);
    }

    // 散布草原的遠古傾倒石柱與巨石遺跡
    _createAncientRuins() {
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0xc2cbc6,
        roughness: 0.88,
        metalness: 0.05,
      });
      const runeMat = new THREE.MeshBasicMaterial({
        color: 0xf0cf85,
        transparent: true,
        opacity: 0.72,
      });
      const mossMat = new THREE.MeshStandardMaterial({
        color: 0x4f8a42,
        roughness: 0.95,
      });

      const ruinSpots = [
        { a: 0.35, d: 28, tall: true },
        { a: 1.45, d: 42, tall: false },
        { a: 2.55, d: 34, tall: true },
        { a: 3.65, d: 56, tall: true },
        { a: 4.85, d: 38, tall: false },
        { a: 5.75, d: 68, tall: true },
        { a: 0.95, d: 86, tall: true },
        { a: 2.15, d: 92, tall: false },
        { a: 3.35, d: 102, tall: true },
        { a: 5.35, d: 98, tall: true },
        { a: 4.45, d: 78, tall: false },
      ];

      for (const s of ruinSpots) {
        const x = Math.cos(s.a) * s.d;
        const z = Math.sin(s.a) * s.d;
        const y = this.getHeight(x, z);
        const g = new THREE.Group();
        g.position.set(x, y, z);

        if (s.tall) {
          // 斷裂立柱
          const h = 3.2 + (s.d % 3);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, h, 8), stoneMat);
          col.position.y = h / 2 - 0.15;
          col.rotation.z = (Math.random() - 0.5) * 0.12;
          col.castShadow = true;
          col.receiveShadow = true;
          g.add(col);

          // 金色符文環帶
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.67, 0.69, 0.16, 8), runeMat);
          band.position.y = h * 0.55;
          g.add(band);

          // 苔蘚帽
          const moss = new THREE.Mesh(new THREE.SphereGeometry(0.65, 7, 6), mossMat);
          moss.scale.set(1.1, 0.45, 1.1);
          moss.position.set(0.15, h - 0.25, 0);
          g.add(moss);

          this.pillarColliders.push({ x, z, r: 1.15 });
        } else {
          // 傾倒巨柱 + 附石
          const fallen = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 3.6, 8), stoneMat);
          fallen.rotation.z = Math.PI / 2 - 0.08;
          fallen.rotation.y = s.a;
          fallen.position.y = 0.42;
          fallen.castShadow = true;
          fallen.receiveShadow = true;
          g.add(fallen);
        }

        this.scene.add(g);
      }
    }

    // InstancedMesh 數千株 3D 草叢與彩色野花
    _createInstancedGrassAndFlowers() {
      const dummy = new THREE.Object3D();

      // 1. 3D 十字交錯草叢
      const bladeGeo = new THREE.ConeGeometry(0.11, 0.78, 3);
      bladeGeo.translate(0, 0.39, 0);
      const grassMat = new THREE.MeshStandardMaterial({
        color: 0x6ec454,
        roughness: 0.85,
        side: THREE.DoubleSide,
      });

      const grassCount = 5200;
      const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
      grassMesh.receiveShadow = true;
      const colorTmp = new THREE.Color();

      for (let i = 0; i < grassCount; i++) {
        const dist = 6.2 + Math.sqrt(Math.random()) * (this.radius - 7.5);
        const angle = Math.random() * Math.PI * 2;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const y = this.getHeight(x, z);

        const s = 0.65 + Math.random() * 0.95;
        dummy.position.set(x, y - 0.05, z);
        dummy.rotation.set(
          (Math.random() - 0.5) * 0.28,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 0.28
        );
        dummy.scale.set(s, s * (0.85 + Math.random() * 0.5), s);
        dummy.updateMatrix();
        grassMesh.setMatrixAt(i, dummy.matrix);

        // 豐富翠綠～嫩黃綠漸層色
        colorTmp.setHSL(0.26 + (Math.random() - 0.5) * 0.06, 0.52 + Math.random() * 0.16, 0.42 + Math.random() * 0.16);
        grassMesh.setColorAt(i, colorTmp);
      }
      grassMesh.instanceMatrix.needsUpdate = true;
      if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
      this.scene.add(grassMesh);
      this.grassMesh = grassMesh;

      // 2. 3D 草原野花（小雛菊、金盞、薰衣草、淺藍風鈴）
      const flowerGeo = new THREE.DodecahedronGeometry(0.18, 0);
      const flowerMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.55,
        emissive: 0x222211,
        emissiveIntensity: 0.25,
      });
      const flowerCount = 900;
      const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
      const palette = [0xfffbeb, 0xfde047, 0xf9a8d4, 0xc4b5fd, 0x7dd3fc];

      for (let i = 0; i < flowerCount; i++) {
        const dist = 7 + Math.sqrt(Math.random()) * (this.radius - 9);
        const angle = Math.random() * Math.PI * 2;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const y = this.getHeight(x, z);

        dummy.position.set(x, y + 0.34, z);
        dummy.rotation.set(Math.random(), Math.random(), Math.random());
        const sc = 0.75 + Math.random() * 0.75;
        dummy.scale.set(sc, sc * 0.65, sc);
        dummy.updateMatrix();
        flowerMesh.setMatrixAt(i, dummy.matrix);

        colorTmp.setHex(palette[i % palette.length]);
        flowerMesh.setColorAt(i, colorTmp);
      }
      flowerMesh.instanceMatrix.needsUpdate = true;
      if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
      this.scene.add(flowerMesh);
    }

    // 柔和雲霧貼圖（用於周圍 3D 灰霧牆）
    _createMistTexture() {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
      g.addColorStop(0, 'rgba(182, 190, 196, 0.92)');
      g.addColorStop(0.45, 'rgba(164, 174, 182, 0.58)');
      g.addColorStop(0.8, 'rgba(150, 160, 168, 0.18)');
      g.addColorStop(1, 'rgba(145, 155, 163, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      return new THREE.CanvasTexture(canvas);
    }

    // 周圍邊界的多層立體翻湧灰霧牆（支援初始圓形與展開後的大地圖膠囊形邊界）
    _createGreyMistWall() {
      while (this.mistGroup.children.length > 0) {
        this.mistGroup.remove(this.mistGroup.children[0]);
      }
      this.mistSprites = [];
      if (!this.mistTex) this.mistTex = this._createMistTexture();
      const mistTex = this.mistTex;
      const R = this.radius;

      if (!this.expanded) {
        // 1. 初始圓形外圍灰霧幕牆
        const wallGeo = new THREE.CylinderGeometry(R + 18, R + 18, 48, 64, 1, true);
        const wallMat = new THREE.MeshBasicMaterial({
          color: 0x9aa6af,
          transparent: true,
          opacity: 0.88,
          side: THREE.BackSide,
          depthWrite: false,
        });
        const wall = new THREE.Mesh(wallGeo, wallMat);
        wall.position.y = 18;
        this.mistGroup.add(wall);

        for (let layer = 0; layer < 3; layer++) {
          const count = 64 + layer * 18;
          const distBase = R + 3 + layer * 8.5;
          for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.06;
            const mat = new THREE.SpriteMaterial({
              map: mistTex,
              color: layer === 0 ? 0xb4bec6 : layer === 1 ? 0x9faab3 : 0x8f9aa3,
              transparent: true,
              opacity: layer === 0 ? 0.56 : layer === 1 ? 0.72 : 0.85,
              depthWrite: false,
            });
            const sp = new THREE.Sprite(mat);
            const scale = 22 + layer * 7.5 + Math.random() * 8;
            sp.scale.set(scale * 1.3, scale * 0.95, 1);

            const x = Math.cos(angle) * distBase;
            const z = Math.sin(angle) * distBase;
            const yBase = 6.2 + layer * 3.0 + Math.random() * 4.5;
            sp.position.set(x, yBase, z);
            this.mistGroup.add(sp);

            this.mistSprites.push({
              sprite: sp,
              mode: 'circle',
              baseAngle: angle,
              dist: distBase,
              yBase,
              driftSpeed: (layer % 2 === 0 ? 1 : -1) * (0.012 + Math.random() * 0.012),
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
      } else {
        // 2. 展開後的大地圖灰霧牆：沿著膠囊邊界（南半圓 + 東西兩側走廊 + 北半圓村莊外緣）密布立體翻湧灰霧
        const minZ = this.northExtent; // -295
        const pts = [];
        // 南半圓（z >= 0）
        for (let i = 0; i <= 26; i++) {
          const a = (i / 26) * Math.PI; // 0 -> PI (x:+R -> -R, z:+R)
          pts.push({ x: Math.cos(a) * R, z: Math.sin(a) * R });
        }
        // 西側長牆（z: 0 -> minZ）
        for (let i = 1; i < 20; i++) {
          pts.push({ x: -R, z: (i / 20) * minZ });
        }
        // 北半圓（村莊外圍 z <= minZ）
        for (let i = 0; i <= 26; i++) {
          const a = Math.PI + (i / 26) * Math.PI; // PI -> 2PI (x:-R -> +R, z:minZ-R)
          pts.push({ x: Math.cos(a) * R, z: minZ + Math.sin(a) * R });
        }
        // 東側長牆（z: minZ -> 0）
        for (let i = 1; i < 20; i++) {
          pts.push({ x: R, z: minZ * (1 - i / 20) });
        }

        for (let layer = 0; layer < 2; layer++) {
          const outPad = 5 + layer * 14;
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const cz = Math.max(minZ, Math.min(0, p.z));
            const len = Math.hypot(p.x, p.z - cz) || 1;
            const bx = p.x + (p.x / len) * outPad;
            const bz = p.z + ((p.z - cz) / len) * outPad;

            const mat = new THREE.SpriteMaterial({
              map: mistTex,
              color: layer === 0 ? 0xb4bec6 : 0x94a0aa,
              transparent: true,
              opacity: layer === 0 ? 0.64 : 0.84,
              depthWrite: false,
            });
            const sp = new THREE.Sprite(mat);
            const scale = 28 + layer * 10 + Math.random() * 8;
            sp.scale.set(scale * 1.35, scale * 1.0, 1);
            const yBase = 7.5 + layer * 3.5 + Math.random() * 4;
            sp.position.set(bx, yBase, bz);
            this.mistGroup.add(sp);

            this.mistSprites.push({
              sprite: sp,
              mode: 'static_sway',
              bx,
              bz,
              yBase,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
    }

    // ==================== 擊敗大自然精靈後：展開大地圖（Lv.2 深層草原 + 晨霧村莊 + 村民） ====================
    expandWorld() {
      if (this.expanded) return;
      this.expanded = true;
      this.northExtent = -295;

      // 1. 區塊 2（Lv.2 深層草原＋晨霧村莊）：嚴格覆蓋 z: -150 ~ -450，與區塊 1 零重疊無縫銜接
      const extGeo = new THREE.PlaneGeometry(360, 300, 96, 80);
      extGeo.rotateX(-Math.PI / 2);
      const pos = extGeo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cLv2 = new THREE.Color(0xdcf5cc);     // 深層草原：更濃郁青翠
      const cRoad = new THREE.Color(0xd2bfa0);    // 通往村莊的泥石大道
      const cVillage = new THREE.Color(0xe6d7b8); // 晨霧村莊石板廣場
      const cEdge = new THREE.Color(0x909ca3);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i) - 300; // 世界 Z 座標：-150 ~ -450
        pos.setZ(i, lz);
        const y = this.getHeight(lx, lz);
        pos.setY(i, y);

        tmp.copy(cLv2);
        // 蜿蜒泥石大道（從 Boss 領地北緣一路通往村莊入口）
        const roadCenterX = Math.sin(lz * 0.025) * 9;
        const roadDist = Math.abs(lx - roadCenterX);
        if (lz < -105 && lz > -312 && roadDist < 5.5) {
          tmp.lerp(cRoad, Math.min(1, (5.5 - roadDist) / 2.8) * 0.82);
        }
        // 村莊中央暖色石板廣場
        const vDist = Math.hypot(lx - this.villageCenter.x, lz - this.villageCenter.z);
        if (vDist < 38) {
          tmp.lerp(cVillage, Math.min(1, (38 - vDist) / 14) * 0.85);
        }
        // 外圍過渡至灰霧色
        const cz = Math.max(this.northExtent, Math.min(0, lz));
        const edgeDist = Math.hypot(lx, lz - cz);
        if (edgeDist > this.radius - 12) {
          tmp.lerp(cEdge, Math.min(1, (edgeDist - (this.radius - 12)) / 20) * 0.84);
        }

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      extGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      extGeo.computeVertexNormals();

      const extMat = new THREE.MeshStandardMaterial({
        map: this.grassTex,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02,
      });
      const extTerrain = new THREE.Mesh(extGeo, extMat);
      extTerrain.receiveShadow = true;
      this.scene.add(extTerrain);

      // 2. 深層草原（Lv.2）3D 草叢與野花
      const dummy = new THREE.Object3D();
      const colorTmp = new THREE.Color();
      const bladeGeo = new THREE.ConeGeometry(0.12, 0.88, 3);
      bladeGeo.translate(0, 0.44, 0);
      const lv2Grass = new THREE.InstancedMesh(
        bladeGeo,
        new THREE.MeshStandardMaterial({ color: 0x5cb84d, roughness: 0.85, side: THREE.DoubleSide }),
        3600
      );
      let gIdx = 0;
      for (let i = 0; i < 4200 && gIdx < 3600; i++) {
        const z = -135 - Math.random() * 275;
        const cz = Math.max(this.northExtent, Math.min(0, z));
        const maxX = Math.sqrt(Math.max(10, this.radius * this.radius - (z - cz) * (z - cz))) - 6;
        const x = (Math.random() * 2 - 1) * maxX;
        const roadCenterX = Math.sin(z * 0.025) * 9;
        if (Math.abs(x - roadCenterX) < 5.5 && z > -312) continue;
        if (Math.hypot(x - this.villageCenter.x, z - this.villageCenter.z) < 38) continue;

        const y = this.getHeight(x, z);
        const s = 0.75 + Math.random() * 1.05;
        dummy.position.set(x, y - 0.05, z);
        dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * 6.28, (Math.random() - 0.5) * 0.25);
        dummy.scale.set(s, s * (0.9 + Math.random() * 0.5), s);
        dummy.updateMatrix();
        lv2Grass.setMatrixAt(gIdx, dummy.matrix);
        colorTmp.setHSL(0.29 + (Math.random() - 0.5) * 0.05, 0.55, 0.36 + Math.random() * 0.16);
        lv2Grass.setColorAt(gIdx, colorTmp);
        gIdx++;
      }
      lv2Grass.count = gIdx;
      lv2Grass.instanceMatrix.needsUpdate = true;
      if (lv2Grass.instanceColor) lv2Grass.instanceColor.needsUpdate = true;
      this.scene.add(lv2Grass);

      // 3. 沿著道路兩旁的古燈柱路標（引導玩家一路向北抵達村莊）
      const postMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      for (let z = -140; z >= -295; z -= 31) {
        const roadX = Math.sin(z * 0.025) * 9;
        const side = (Math.abs(z) % 62 < 31) ? 1 : -1;
        const px = roadX + side * 6.4;
        const py = this.getHeight(px, z);
        const post = new THREE.Group();
        post.position.set(px, py, z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.2, 6), postMat);
        pole.position.y = 1.6;
        pole.castShadow = true;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.12), postMat);
        arm.position.set(-side * 0.35, 3.1, 0);
        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lampMat);
        lantern.position.set(-side * 0.72, 2.82, 0);
        post.add(pole, arm, lantern);
        this.scene.add(post);
      }

      // 4. 建造 3D 晨霧村莊（入口牌樓、石板廣場、水井、7 棟木石屋舍、樹林與 8 位漫步村民）
      this._buildVillage();

      // 5. 在村莊後方（z = -392）架設濃密灰霧封鎖牆（打敗鬼族大長老後才會散去！）
      this._createVillageBackMistWall();

      // 6. 退散舊灰霧牆，於大地圖外緣重新環繞灰霧
      this._createGreyMistWall();
    }

    // 村莊後方專屬 3D 灰霧封鎖牆（打敗鬼族大長老前阻擋玩家繼續向北）
    _createVillageBackMistWall() {
      while (this.villageBackMistGroup.children.length > 0) {
        this.villageBackMistGroup.remove(this.villageBackMistGroup.children[0]);
      }
      this.villageBackMistSprites = [];
      if (this.beyondVillageExpanded) return;
      if (!this.mistTex) this.mistTex = this._createMistTexture();

      const wallZ = this.villageNorthMistZ - 4;
      for (let layer = 0; layer < 2; layer++) {
        for (let x = -112; x <= 112; x += 14) {
          const sp = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: this.mistTex,
              color: layer === 0 ? 0xb4bec6 : 0x8e99a3,
              transparent: true,
              opacity: layer === 0 ? 0.78 : 0.9,
              depthWrite: false,
            })
          );
          const sc = 24 + layer * 10 + Math.random() * 6;
          sp.scale.set(sc * 1.35, sc * 0.95, 1);
          const bx = x + (Math.random() - 0.5) * 4;
          const bz = wallZ - layer * 12;
          const yBase = 6.5 + layer * 2.5 + Math.random() * 3;
          sp.position.set(bx, yBase, bz);
          this.villageBackMistGroup.add(sp);
          this.villageBackMistSprites.push({ sp, bx, bz, yBase, phase: Math.random() * 6.28 });
        }
      }
    }

    // ==================== 擊敗鬼族大長老後：村後灰霧散去，開啟 Lv.3 暮色原野 & Lv.4 古神遺境 ====================
    expandBeyondVillage() {
      if (!this.expanded) this.expandWorld();
      if (this.beyondVillageExpanded) return;
      this.beyondVillageExpanded = true;
      this.northExtent = -615;

      // 1. 散去村莊後方的灰霧封鎖牆！
      while (this.villageBackMistGroup.children.length > 0) {
        this.villageBackMistGroup.remove(this.villageBackMistGroup.children[0]);
      }
      this.villageBackMistSprites = [];

      // 2. 區塊 3（Lv.3 暮色原野＋Lv.4 古神遺境）：嚴格覆蓋 z: -450 ~ -760，零重疊無縫銜接
      const geo = new THREE.PlaneGeometry(360, 310, 96, 82);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cLv3 = new THREE.Color(0xcab678);    // Lv.3 暮色原野：秋金暮草色
      const cLv4 = new THREE.Color(0x6e6a94);    // Lv.4 古神遺境：幽紫蒼苔岩地
      const cRoad = new THREE.Color(0xbfb097);   // 北上古道
      const cEdge = new THREE.Color(0x909ca3);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i) - 605; // z: -450 ~ -760
        pos.setZ(i, lz);
        const y = this.getHeight(lx, lz);
        pos.setY(i, y);

        // 平滑從 Lv.3 暮色秋草過渡到 Lv.4 古神遺境幽紫大地
        const t4 = Math.min(1, Math.max(0, (-515 - lz) / 55));
        tmp.copy(cLv3).lerp(cLv4, t4);

        const roadX = Math.sin(lz * 0.022) * 11;
        const rDist = Math.abs(lx - roadX);
        if (lz < -385 && lz > -685 && rDist < 5.2) {
          tmp.lerp(cRoad, Math.min(1, (5.2 - rDist) / 2.6) * 0.65);
        }

        const cz = Math.max(this.northExtent, Math.min(0, lz));
        const edgeDist = Math.hypot(lx, lz - cz);
        if (edgeDist > this.radius - 14) {
          tmp.lerp(cEdge, Math.min(1, (edgeDist - (this.radius - 14)) / 22) * 0.85);
        }

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ map: this.grassTex, vertexColors: true, roughness: 0.92, metalness: 0.04 })
      );
      terrain.receiveShadow = true;
      this.scene.add(terrain);

      // 3. Lv.3 暮色原野與 Lv.4 古神遺境的 3D 草叢與遠古方尖碑
      const dummy = new THREE.Object3D();
      const colTmp = new THREE.Color();
      const bladeGeo = new THREE.ConeGeometry(0.13, 0.95, 3);
      bladeGeo.translate(0, 0.48, 0);
      const hiGrass = new THREE.InstancedMesh(
        bladeGeo,
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, side: THREE.DoubleSide }),
        3200
      );
      let gi = 0;
      for (let i = 0; i < 3600 && gi < 3200; i++) {
        const z = -402 - Math.random() * 320;
        const cz = Math.max(this.northExtent, Math.min(0, z));
        const maxX = Math.sqrt(Math.max(10, this.radius * this.radius - (z - cz) * (z - cz))) - 8;
        const x = (Math.random() * 2 - 1) * maxX;
        const roadX = Math.sin(z * 0.022) * 11;
        if (Math.abs(x - roadX) < 5.5) continue;

        const y = this.getHeight(x, z);
        const s = 0.8 + Math.random() * 1.1;
        dummy.position.set(x, y - 0.05, z);
        dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * 6.28, (Math.random() - 0.5) * 0.25);
        dummy.scale.set(s, s * (0.9 + Math.random() * 0.5), s);
        dummy.updateMatrix();
        hiGrass.setMatrixAt(gi, dummy.matrix);

        if (z > -540) {
          // Lv.3 暮色金秋草色
          colTmp.setHSL(0.14 + Math.random() * 0.08, 0.48, 0.42 + Math.random() * 0.14);
        } else {
          // Lv.4 古神遺境幽紫青草色
          colTmp.setHSL(0.68 + Math.random() * 0.08, 0.38, 0.34 + Math.random() * 0.14);
        }
        hiGrass.setColorAt(gi, colTmp);
        gi++;
      }
      hiGrass.count = gi;
      hiGrass.instanceMatrix.needsUpdate = true;
      if (hiGrass.instanceColor) hiGrass.instanceColor.needsUpdate = true;
      this.scene.add(hiGrass);

      // 4. 古神遺境方尖碑與符文巨柱點綴
      const obeliskMat = new THREE.MeshStandardMaterial({ color: 0x3b3554, roughness: 0.78, metalness: 0.22 });
      const runeGold = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
      const runeCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const obeliskSpots = [
        { x: -24, z: -455, lv4: false }, { x: 28, z: -475, lv4: false },
        { x: -46, z: -510, lv4: false }, { x: 44, z: -520, lv4: false },
        { x: -26, z: -585, lv4: true },  { x: 26, z: -595, lv4: true },
        { x: -52, z: -645, lv4: true },  { x: 50, z: -655, lv4: true },
        { x: 0,   z: -690, lv4: true },
      ];
      for (const s of obeliskSpots) {
        const y = this.getHeight(s.x, s.z);
        const ob = new THREE.Group();
        ob.position.set(s.x, y, s.z);
        const h = s.lv4 ? 7.8 : 5.2;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, h, 6), obeliskMat);
        body.position.y = h / 2;
        body.castShadow = true;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 6, 16), s.lv4 ? runeGold : runeCyan);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = h * 0.65;
        ob.add(body, ring);
        this.scene.add(ob);
        this.pillarColliders.push({ x: s.x, z: s.z, r: 1.4 });
      }

      // 5. 將最外圍灰霧牆推移至北方新邊境（z ≈ -750）
      this._createGreyMistWall();
    }

    // ==================== 擊敗世界守衛者取得情報後：強闖【陰魂鬼域・鬼門關】 ====================
    expandGhostRealm() {
      if (!this.beyondVillageExpanded) this.expandBeyondVillage();
      if (this.ghostRealmExpanded) return;
      this.ghostRealmExpanded = true;
      this.northExtent = -855;

      // 1. 區塊 4（陰魂鬼域・鬼門關）：嚴格覆蓋 z: -760 ~ -940，零重疊無縫銜接
      const geo = new THREE.PlaneGeometry(360, 180, 96, 48);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cRuins = new THREE.Color(0x6e6a94);
      const cGhost = new THREE.Color(0x281c3a);   // 鬼域黑曜紫土
      const cRoad = new THREE.Color(0x4a315e);    // 鬼門石磚大道
      const cEdge = new THREE.Color(0x524864);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i) - 850; // z: -760 ~ -940
        pos.setZ(i, lz);
        const y = this.getHeight(lx, lz);
        pos.setY(i, y);

        const tG = Math.min(1, Math.max(0, (-735 - lz) / 55));
        tmp.copy(cRuins).lerp(cGhost, tG);

        // 通往鬼門關的筆直暗紫石磚道
        if (lz < -730 && lz > -912 && Math.abs(lx) < 8.5) {
          tmp.lerp(cRoad, Math.min(1, (8.5 - Math.abs(lx)) / 3.2) * 0.72);
        }

        const cz = Math.max(this.northExtent, Math.min(0, lz));
        const edgeDist = Math.hypot(lx, lz - cz);
        if (edgeDist > this.radius - 14) {
          tmp.lerp(cEdge, Math.min(1, (edgeDist - (this.radius - 14)) / 22) * 0.85);
        }

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ map: this.grassTex, vertexColors: true, roughness: 0.9, metalness: 0.12 })
      );
      terrain.receiveShadow = true;
      this.scene.add(terrain);

      // 2. 鬼火石燈柱大道（6 座燃燒幽紫鬼火的暗岩巨柱）
      const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1c1528, roughness: 0.72, metalness: 0.35 });
      const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x312347, roughness: 0.55, metalness: 0.5 });
      const purpleGlowMat = new THREE.MeshBasicMaterial({ color: 0xd946ef });
      const cyanFlameMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });

      const brazierRows = [-785, -824, -864];
      for (const bz of brazierRows) {
        for (const side of [-1, 1]) {
          const bx = side * 14.5;
          const by = this.getHeight(bx, bz);
          const pillar = new THREE.Group();
          pillar.position.set(bx, by, bz);

          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.25, 6.2, 6), obsidianMat);
          col.position.y = 3.1;
          col.castShadow = true;
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.85, 0.9, 8), darkMetalMat);
          bowl.position.y = 6.4;
          const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), purpleGlowMat);
          flame.position.y = 7.6;
          const innerFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), cyanFlameMat);
          innerFlame.position.y = 7.8;

          pillar.add(col, bowl, flame, innerFlame);
          this.scene.add(pillar);
          this.pillarColliders.push({ x: bx, z: bz, r: 1.5 });
          this.ghostFlames.push({ mesh: flame, inner: innerFlame, baseY: 7.6, phase: Math.random() * 6.28 });
        }
      }

      // 3. 宏偉的【陰魂鬼族・鬼門關巨門】（z = -906）
      const gateZ = -906;
      const gateY = this.getHeight(0, gateZ);
      const gateGroup = new THREE.Group();
      gateGroup.position.set(0, gateY, gateZ);

      // 左右雙巨型鬼門黑曜柱（高 22 公尺）
      [-12.5, 12.5].forEach((gx) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 5.2), obsidianMat);
        base.position.set(gx, 1.6, 0);
        base.castShadow = true;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.35, 20, 8), obsidianMat);
        shaft.position.set(gx, 12.0, 0);
        shaft.castShadow = true;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4.2, 6), darkMetalMat);
        cap.position.set(gx, 23.6, 0);
        const runeRing = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.14, 8, 20), purpleGlowMat);
        runeRing.rotation.x = Math.PI / 2;
        runeRing.position.set(gx, 14.5, 0);
        gateGroup.add(base, shaft, cap, runeRing);
        this.pillarColliders.push({ x: gx, z: gateZ, r: 2.8 });
      });

      // 橫樑與飛簷鬼角
      const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(33, 2.6, 3.4), obsidianMat);
      upperBeam.position.set(0, 19.2, 0);
      upperBeam.castShadow = true;
      const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(27, 1.5, 2.4), darkMetalMat);
      lowerBeam.position.set(0, 15.6, 0);
      gateGroup.add(upperBeam, lowerBeam);

      [-16.2, 16.2].forEach((hx) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5.5, 6), darkMetalMat);
        horn.position.set(hx, 21.4, 0);
        horn.rotation.z = hx < 0 ? 0.52 : -0.52;
        gateGroup.add(horn);
      });

      // 中央懸掛陰魂鬼族紫炎印記
      const crestRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.22, 8, 24), purpleGlowMat);
      crestRing.position.set(0, 17.5, 1.8);
      const crestCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      crestCore.position.set(0, 17.5, 1.8);
      gateGroup.add(crestRing, crestCore);

      // 門內深紫封印帷幕（後續劇情通道）
      const portalMat = new THREE.MeshBasicMaterial({
        color: 0x581c87,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const portal = new THREE.Mesh(new THREE.PlaneGeometry(21.5, 15.2), portalMat);
      portal.position.set(0, 7.6, -0.4);
      gateGroup.add(portal);
      this.ghostGatePortal = portal;

      // 鬼門冷紫照明
      const gateLight = new THREE.PointLight(0xc026d3, 2.2, 55);
      gateLight.position.set(0, 12, 8);
      gateGroup.add(gateLight);

      this.scene.add(gateGroup);

      // 4. 更新最外圍灰霧邊界牆至鬼域北緣
      this._createGreyMistWall();
    }

    // ==================== 擊敗鬼族泰坦後：破開鬼門，進入【陰魂鬼族・宗門大殿前】 ====================
    expandGhostSect() {
      if (!this.ghostRealmExpanded) this.expandGhostRealm();
      if (this.ghostSectExpanded) return;
      this.ghostSectExpanded = true;
      this.northExtent = -1120;

      // 1. 解除鬼門封印帷幕！
      if (this.ghostGatePortal) {
        this.ghostGatePortal.visible = false;
      }

      // 2. 區塊 5（宗門大殿前演武廣場）：嚴格覆蓋 z: -940 ~ -1180，零重疊無縫銜接
      const geo = new THREE.PlaneGeometry(360, 240, 96, 64);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cGhost = new THREE.Color(0x231733);
      const cPlaza = new THREE.Color(0x362044);   // 宗門演武石磚廣場
      const cCarpet = new THREE.Color(0x6b1d36);  // 血紅鬼族大道
      const cEdge = new THREE.Color(0x453b54);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i) - 1060; // z: -940 ~ -1180
        pos.setZ(i, lz);
        const y = this.getHeight(lx, lz);
        pos.setY(i, y);

        const dArena = Math.hypot(lx, lz - (-1075));
        tmp.copy(cGhost);
        if (dArena < 52) {
          tmp.lerp(cPlaza, Math.min(1, (52 - dArena) / 14));
        }
        if (lz < -906 && lz > -1140 && Math.abs(lx) < 7.5) {
          tmp.lerp(cCarpet, Math.min(1, (7.5 - Math.abs(lx)) / 3.0) * 0.72);
        }

        const cz = Math.max(this.northExtent, Math.min(0, lz));
        const edgeDist = Math.hypot(lx, lz - cz);
        if (edgeDist > this.radius - 14) {
          tmp.lerp(cEdge, Math.min(1, (edgeDist - (this.radius - 14)) / 22) * 0.85);
        }

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ map: this.grassTex, vertexColors: true, roughness: 0.88, metalness: 0.14 })
      );
      terrain.receiveShadow = true;
      this.scene.add(terrain);

      // 3. 演武場周圍血炎戰柱與宗門大殿（z = -1145）
      const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x181124, roughness: 0.7, metalness: 0.4 });
      const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.58, metalness: 0.35 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.72 });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      const goldGlow = new THREE.MeshBasicMaterial({ color: 0xfde047 });

      // 演武大道兩側 8 座血炎龍柱
      const colZs = [-950, -990, -1030, -1095];
      for (const cz of colZs) {
        for (const side of [-1, 1]) {
          const cx = side * (cz === -1095 ? 24 : 15);
          const cy = this.getHeight(cx, cz);
          const colGrp = new THREE.Group();
          colGrp.position.set(cx, cy, cz);

          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 8.5, 8), obsidianMat);
          shaft.position.y = 4.25;
          shaft.castShadow = true;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.12, 6, 16), goldMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 7.4;
          const fire = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), flameMat);
          fire.position.y = 9.4;
          const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), goldGlow);
          inner.position.y = 9.6;

          colGrp.add(shaft, ring, fire, inner);
          this.scene.add(colGrp);
          this.pillarColliders.push({ x: cx, z: cz, r: 1.65 });
          this.ghostFlames.push({ mesh: fire, inner, baseY: 9.4, phase: Math.random() * 6.28 });
        }
      }

      // 演武場中央武道圓陣（霸世與玩家對決處 z = -1075）
      const arenaRing = new THREE.Mesh(
        new THREE.RingGeometry(24.5, 26.2, 48),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })
      );
      arenaRing.rotation.x = -Math.PI / 2;
      arenaRing.position.set(0, this.getHeight(0, -1075) + 0.12, -1075);
      this.scene.add(arenaRing);

      // 4. 巍峨的【陰魂鬼族・宗門大殿】（z = -1148）
      const hallZ = -1148;
      const hallY = this.getHeight(0, hallZ);
      const hall = new THREE.Group();
      hall.position.set(0, hallY, hallZ);

      // 三層石階高台
      const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(58, 2.2, 26), obsidianMat);
      plinth1.position.set(0, 1.1, 0);
      plinth1.receiveShadow = true;
      const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(46, 2.0, 20), obsidianMat);
      plinth2.position.set(0, 3.2, -2);
      hall.add(plinth1, plinth2);

      // 主殿巨牆與朱金殿門
      const mainBody = new THREE.Mesh(new THREE.BoxGeometry(40, 15, 16), obsidianMat);
      mainBody.position.set(0, 11.5, -4);
      mainBody.castShadow = true;
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(11.5, 11.5, 1.8), goldMat);
      doorFrame.position.set(0, 9.8, 4.2);
      const doorVoid = new THREE.Mesh(
        new THREE.PlaneGeometry(9.2, 10.2),
        new THREE.MeshBasicMaterial({ color: 0x2e0b45, side: THREE.DoubleSide })
      );
      doorVoid.position.set(0, 9.5, 5.15);
      hall.add(mainBody, doorFrame, doorVoid);

      // 雙層飛簷巨頂
      const roof1 = new THREE.Mesh(new THREE.ConeGeometry(34, 8.5, 4), crimsonMat);
      roof1.rotation.y = Math.PI / 4;
      roof1.scale.set(1.25, 1, 0.72);
      roof1.position.set(0, 22.8, -4);
      const roof2 = new THREE.Mesh(new THREE.ConeGeometry(22, 7.2, 4), crimsonMat);
      roof2.rotation.y = Math.PI / 4;
      roof2.scale.set(1.25, 1, 0.72);
      roof2.position.set(0, 29.2, -4);
      hall.add(roof1, roof2);

      // 大殿門前四根朱紅大柱
      [-15, -7.5, 7.5, 15].forEach((px) => {
        const pCol = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 15, 10), crimsonMat);
        pCol.position.set(px, 11.5, 5.2);
        pCol.castShadow = true;
        hall.add(pCol);
      });

      // 大殿冷血金光照
      const hallLight = new THREE.PointLight(0xf43f5e, 2.4, 72);
      hallLight.position.set(0, 16, 16);
      hall.add(hallLight);

      this.scene.add(hall);
      // 阻止玩家穿模走入尚未開啟的宗門大殿內部
      this.sectHallSealZ = -1132;

      // 5. 將外圍灰霧牆推移至宗門大殿之後
      this._createGreyMistWall();
    }

    // ==================== 擊敗鬼族族長後：鬼族後方解封，開啟 Lv.5 幽冥荒境 & Lv.6 太古星淵 ====================
    expandBeyondGhostSect() {
      if (!this.ghostSectExpanded) this.expandGhostSect();
      if (this.beyondSectExpanded) return;
      this.beyondSectExpanded = true;
      this.sectHallSealZ = null; // 解除宗門大殿阻擋，可由大殿左右通道自由繞行前往鬼族後方！
      this.northExtent = -1680; // 直接延伸涵蓋六級之外的時間聖殿（z: -1600 ~ -1820）

      // 1. 區塊 6（鬼族後方 Lv.5 幽冥荒境 & Lv.6 太古星淵）：嚴格覆蓋 z: -1180 ~ -1600，零重疊無縫銜接
      const geo = new THREE.PlaneGeometry(360, 420, 96, 112);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cLv5 = new THREE.Color(0x3a205c); // Lv.5 幽冥荒境：深紫冥土
      const cLv6 = new THREE.Color(0x16284a); // Lv.6 太古星淵：星藍金紋古域
      const cRoad = new THREE.Color(0x6d4a88);
      const cEdge = new THREE.Color(0x475569);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i) - 1390; // z: -1180 ~ -1600
        pos.setZ(i, lz);
        const y = this.getHeight(lx, lz);
        pos.setY(i, y);

        const t6 = Math.min(1, Math.max(0, (-1315 - lz) / 55));
        tmp.copy(cLv5).lerp(cLv6, t6);

        const roadX = Math.sin(lz * 0.02) * 12;
        if (Math.abs(lx - roadX) < 6.0) {
          tmp.lerp(cRoad, 0.55);
        }

        const cz = Math.max(this.northExtent, Math.min(0, lz));
        const edgeDist = Math.hypot(lx, lz - cz);
        if (edgeDist > this.radius - 14) {
          tmp.lerp(cEdge, Math.min(1, (edgeDist - (this.radius - 14)) / 22) * 0.85);
        }

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ map: this.grassTex, vertexColors: true, roughness: 0.88, metalness: 0.18 })
      );
      terrain.receiveShadow = true;
      this.scene.add(terrain);

      // 2. 幽冥晶柱與星淵方尖碑點綴
      const crystalMat5 = new THREE.MeshStandardMaterial({ color: 0x7e22ce, emissive: 0x581c87, emissiveIntensity: 0.45, roughness: 0.35 });
      const crystalMat6 = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.5, roughness: 0.3 });
      const goldRingMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

      const landmarks = [
        { x: -34, z: -1210, lv6: false }, { x: 36, z: -1225, lv6: false },
        { x: -52, z: -1285, lv6: false }, { x: 48, z: -1295, lv6: false },
        { x: -30, z: -1385, lv6: true },  { x: 32, z: -1400, lv6: true },
        { x: -54, z: -1465, lv6: true },  { x: 52, z: -1475, lv6: true },
        { x: 0,   z: -1510, lv6: true },
      ];
      for (const s of landmarks) {
        const y = this.getHeight(s.x, s.z);
        const grp = new THREE.Group();
        grp.position.set(s.x, y, s.z);
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(s.lv6 ? 2.4 : 1.9, 0), s.lv6 ? crystalMat6 : crystalMat5);
        crystal.scale.set(0.8, 2.8, 0.8);
        crystal.position.y = s.lv6 ? 4.8 : 3.8;
        crystal.castShadow = true;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.1, 6, 18), goldRingMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = s.lv6 ? 5.2 : 4.0;
        grp.add(crystal, ring);
        this.scene.add(grp);
        this.pillarColliders.push({ x: s.x, z: s.z, r: 1.9 });
      }

      // 3. 區塊 7（六級之外・太古時間聖殿）：嚴格覆蓋 z: -1600 ~ -1820，與區塊 6 零重疊無縫拼接！
      const sGeo = new THREE.PlaneGeometry(360, 220, 96, 58);
      sGeo.rotateX(-Math.PI / 2);
      const sPos = sGeo.attributes.position;
      const sColors = new Float32Array(sPos.count * 3);
      const cSanctum = new THREE.Color(0x1f1938);
      const cGoldFloor = new THREE.Color(0x4b3b24);
      for (let i = 0; i < sPos.count; i++) {
        const lx = sPos.getX(i);
        const lz = sPos.getZ(i) - 1710; // z: -1600 ~ -1820
        sPos.setZ(i, lz);
        sPos.setY(i, this.getHeight(lx, lz));
        const dC = Math.hypot(lx, lz - (-1700));
        tmp.copy(cSanctum);
        if (dC < 44) tmp.lerp(cGoldFloor, Math.min(1, (44 - dC) / 16) * 0.65);
        const cz = Math.max(this.northExtent, Math.min(0, lz));
        const edgeDist = Math.hypot(lx, lz - cz);
        if (edgeDist > this.radius - 14) tmp.lerp(cEdge, Math.min(1, (edgeDist - (this.radius - 14)) / 22) * 0.85);
        sColors[i * 3] = tmp.r;
        sColors[i * 3 + 1] = tmp.g;
        sColors[i * 3 + 2] = tmp.b;
      }
      sGeo.setAttribute('color', new THREE.BufferAttribute(sColors, 3));
      sGeo.computeVertexNormals();
      const sanctumTerrain = new THREE.Mesh(
        sGeo,
        new THREE.MeshStandardMaterial({ map: this.grassTex, vertexColors: true, roughness: 0.85, metalness: 0.22 })
      );
      sanctumTerrain.receiveShadow = true;
      this.scene.add(sanctumTerrain);

      // 巨型太古黃金日晷地陣（旋轉於時間之神腳下 z = -1700）
      const clockGrp = new THREE.Group();
      clockGrp.position.set(0, this.getHeight(0, -1700) + 0.16, -1700);
      const dialMat = new THREE.MeshBasicMaterial({
        color: 0xfde047, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      const rOut = new THREE.Mesh(new THREE.RingGeometry(32, 33.4, 64), dialMat);
      rOut.rotation.x = -Math.PI / 2;
      const rMid = new THREE.Mesh(new THREE.RingGeometry(20, 21.0, 48), dialMat);
      rMid.rotation.x = -Math.PI / 2;
      const hand1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 31), dialMat);
      hand1.rotation.x = -Math.PI / 2;
      hand1.position.z = -15.5;
      const hand2 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 20), dialMat);
      hand2.rotation.x = -Math.PI / 2;
      hand2.rotation.z = 1.2;
      clockGrp.add(rOut, rMid, hand1, hand2);
      this.scene.add(clockGrp);
      this.timeSanctumClock = clockGrp;

      // 聖殿周圍 8 根懸浮時光金柱
      const colMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.5, metalness: 0.55 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * 40;
        const pz = -1700 + Math.sin(a) * 40;
        const py = this.getHeight(px, pz);
        const col = new THREE.Group();
        col.position.set(px, py, pz);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 14, 8), colMat);
        shaft.position.y = 7;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.12, 8, 20), goldRingMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 12.5;
        col.add(shaft, ring);
        this.scene.add(col);
        this.pillarColliders.push({ x: px, z: pz, r: 1.8 });
      }

      this._createGreyMistWall();
    }

    // ==================== 抹除時間之神殘魂後：開啟七、八級小怪區域（時隙回廊 Lv.7 & 命運星海 Lv.8） ====================
    expandBeyondTimeGod() {
      if (!this.beyondSectExpanded) this.expandBeyondGhostSect();
      if (this.beyondTimeExpanded) return;
      this.beyondTimeExpanded = true;
      this.timeGateSealZ = null;
      this.northExtent = -2360;

      // 區塊 8（Lv.7 時隙回廊 & Lv.8 命運星海）：嚴格覆蓋 z: -1820 ~ -2240，零重疊無縫拼接！
      const geo = new THREE.PlaneGeometry(360, 420, 96, 112);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cLv7 = new THREE.Color(0x134e4a); // Lv.7 時隙回廊：翡翠青金時空大地
      const cLv8 = new THREE.Color(0x1e1b4b); // Lv.8 命運星海：深靛白金星穹大地
      const cRoad = new THREE.Color(0x94a3b8);
      const cEdge = new THREE.Color(0x64748b);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i) - 2030; // z: -1820 ~ -2240
        pos.setZ(i, lz);
        pos.setY(i, this.getHeight(lx, lz));

        const t8 = Math.min(1, Math.max(0, (-2005 - lz) / 55));
        tmp.copy(cLv7).lerp(cLv8, t8);

        const roadX = Math.sin(lz * 0.022) * 14;
        if (Math.abs(lx - roadX) < 6.0) tmp.lerp(cRoad, 0.45);

        const cz = Math.max(this.northExtent, Math.min(0, lz));
        const edgeDist = Math.hypot(lx, lz - cz);
        if (edgeDist > this.radius - 14) tmp.lerp(cEdge, Math.min(1, (edgeDist - (this.radius - 14)) / 22) * 0.85);

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ map: this.grassTex, vertexColors: true, roughness: 0.85, metalness: 0.22 })
      );
      terrain.receiveShadow = true;
      this.scene.add(terrain);

      // 星海命運門柱點綴
      const mat7 = new THREE.MeshStandardMaterial({ color: 0x0d9488, emissive: 0x115e59, emissiveIntensity: 0.45, roughness: 0.35 });
      const mat8 = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x6366f1, emissiveIntensity: 0.5, roughness: 0.25 });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const spots = [
        { x: -32, z: -1890, lv8: false }, { x: 34, z: -1910, lv8: false },
        { x: -48, z: -1975, lv8: false }, { x: 46, z: -1985, lv8: false },
        { x: -30, z: -2080, lv8: true },  { x: 32, z: -2095, lv8: true },
        { x: -50, z: -2160, lv8: true },  { x: 50, z: -2170, lv8: true },
      ];
      for (const s of spots) {
        const y = this.getHeight(s.x, s.z);
        const grp = new THREE.Group();
        grp.position.set(s.x, y, s.z);
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(s.lv8 ? 2.6 : 2.1, 0), s.lv8 ? mat8 : mat7);
        spire.scale.set(0.75, 3.0, 0.75);
        spire.position.y = s.lv8 ? 5.6 : 4.4;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 8, 22), goldMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = s.lv8 ? 5.8 : 4.6;
        grp.add(spire, ring);
        this.scene.add(grp);
        this.pillarColliders.push({ x: s.x, z: s.z, r: 2.0 });
      }

      // ===== 區塊 9（守界死門 · 【守界者】領地）：嚴格覆蓋 z: -2240 ~ -2460，零重疊無縫拼接！ =====
      const bGeo = new THREE.PlaneGeometry(360, 220, 96, 58);
      bGeo.rotateX(-Math.PI / 2);
      const bPos = bGeo.attributes.position;
      const bCol = new Float32Array(bPos.count * 3);
      const cAshStone = new THREE.Color(0x272a30);
      const cAshCenter = new THREE.Color(0x3f434c);
      const cAshEdge = new THREE.Color(0x181a1f);
      for (let i = 0; i < bPos.count; i++) {
        const lx = bPos.getX(i);
        const lz = bPos.getZ(i) - 2350; // z: -2240 ~ -2460
        bPos.setZ(i, lz);
        bPos.setY(i, this.getHeight(lx, lz));
        const dArena = Math.hypot(lx, lz - (-2340));
        tmp.copy(cAshStone);
        if (dArena < 44) tmp.lerp(cAshCenter, 1 - dArena / 44);
        if (Math.abs(lx) > 95) tmp.lerp(cAshEdge, 0.7);
        bCol[i * 3] = tmp.r;
        bCol[i * 3 + 1] = tmp.g;
        bCol[i * 3 + 2] = tmp.b;
      }
      bGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
      bGeo.computeVertexNormals();
      const boundaryTerrain = new THREE.Mesh(
        bGeo,
        new THREE.MeshStandardMaterial({ map: this.grassTex, vertexColors: true, roughness: 0.92, metalness: 0.14 })
      );
      boundaryTerrain.receiveShadow = true;
      this.scene.add(boundaryTerrain);

      // 守界死門巨型殘碑拱門與插地古劍（z = -2435，後方即為死寂大陸！）
      const by = this.getHeight(0, -2340);
      const ashRockMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.9, metalness: 0.18 });
      const paleBladeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, emissive: 0x64748b, emissiveIntensity: 0.25, roughness: 0.28, metalness: 0.8 });
      const sealMat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const gateArch = new THREE.Group();
      gateArch.position.set(0, this.getHeight(0, -2435), -2435);
      [-15, 15].forEach((sx) => {
        const monolith = new THREE.Mesh(new THREE.BoxGeometry(4.4, 24, 4.4), ashRockMat);
        monolith.position.set(sx, 12, 0);
        monolith.rotation.z = sx < 0 ? 0.06 : -0.06;
        monolith.castShadow = true;
        gateArch.add(monolith);
        this.pillarColliders.push({ x: sx, z: -2435, r: 2.8 });
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(36, 3.6, 4.8), ashRockMat);
      lintel.position.set(0, 23.2, 0);
      gateArch.add(lintel);
      const barrier = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), sealMat);
      barrier.position.set(0, 11, 0);
      gateArch.add(barrier);
      this.boundaryBarrier = barrier;
      this.scene.add(gateArch);

      // 場地周圍插在地面的 10 柄斷裂古劍碑林（劍客領地氛圍！）
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const px = Math.cos(a) * 34;
        const pz = -2340 + Math.sin(a) * 32;
        if (Math.abs(px) < 10 && pz > -2315) continue; // 留出南側入口
        const swordStone = new THREE.Group();
        swordStone.position.set(px, by, pz);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.2 + (i % 3) * 1.4, 0.22), paleBladeMat);
        blade.position.y = 3.0;
        const guard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.45), ashRockMat);
        guard.position.y = 5.4;
        swordStone.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
        swordStone.rotation.y = a;
        swordStone.add(blade, guard);
        this.scene.add(swordStone);
        this.pillarColliders.push({ x: px, z: pz, r: 1.1 });
      }

      this._createGreyMistWall();
    }

    // 擊敗【守界者】後呼叫：破開死門結界，展開死寂大陸（Lv.20 / Lv.21 / Lv.22 小怪區域）！
    expandDeadContinent() {
      if (!this.beyondTimeExpanded) this.expandBeyondTimeGod();
      if (this.deadContinentExpanded) return;
      this.deadContinentExpanded = true;
      this.boundaryGateSealZ = null;
      this.northExtent = -2960;
      if (this.boundaryBarrier) this.boundaryBarrier.visible = false;

      // 區塊 10（死寂大陸 Lv.20 / Lv.21 / Lv.22）：嚴格覆蓋 z: -2460 ~ -3060，零重疊無縫拼接！
      const geo = new THREE.PlaneGeometry(360, 600, 96, 150);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cDead20 = new THREE.Color(0x3a3d45); // Lv.20 死寂外域：死灰枯石
      const cDead21 = new THREE.Color(0x2c2523); // Lv.21 枯骨荒原：焦灰餘燼
      const cDead22 = new THREE.Color(0x16141a); // Lv.22 寂滅深陸：黑曜死寂
      const cCrack = new THREE.Color(0x52525b);
      const cEdge = new THREE.Color(0x0f1115);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i) - 2760; // z: -2460 ~ -3060
        pos.setZ(i, lz);
        pos.setY(i, this.getHeight(lx, lz));

        const t21 = Math.min(1, Math.max(0, (-2640 - lz) / 60));
        const t22 = Math.min(1, Math.max(0, (-2840 - lz) / 60));
        tmp.copy(cDead20).lerp(cDead21, t21).lerp(cDead22, t22);

        const crack = Math.sin(lx * 0.08 + lz * 0.04) * Math.cos(lz * 0.09);
        if (crack > 0.72) tmp.lerp(cCrack, 0.35);

        const cz = Math.max(this.northExtent, Math.min(0, lz));
        const edgeDist = Math.hypot(lx, lz - cz);
        if (edgeDist > this.radius - 14) tmp.lerp(cEdge, Math.min(1, (edgeDist - (this.radius - 14)) / 22) * 0.88);

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ map: this.grassTex, vertexColors: true, roughness: 0.96, metalness: 0.08 })
      );
      terrain.receiveShadow = true;
      this.scene.add(terrain);

      // 死寂大陸裝飾：焦黑枯樹、蒼白巨骨與斷裂碑林
      const deadWoodMat = new THREE.MeshStandardMaterial({ color: 0x1f2024, roughness: 0.96 });
      const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.78 });
      const emberMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72 });
      const landmarks = [
        { x: -34, z: -2520, kind: 'tree' }, { x: 38, z: -2550, kind: 'bone' },
        { x: -52, z: -2610, kind: 'bone' }, { x: 44, z: -2630, kind: 'tree' },
        { x: -30, z: -2710, kind: 'bone' }, { x: 36, z: -2745, kind: 'tree' },
        { x: -56, z: -2805, kind: 'tree' }, { x: 52, z: -2820, kind: 'bone' },
        { x: -28, z: -2905, kind: 'bone' }, { x: 32, z: -2935, kind: 'bone' },
        { x: -48, z: -2995, kind: 'tree' }, { x: 46, z: -3010, kind: 'tree' },
      ];
      for (const lm of landmarks) {
        const y = this.getHeight(lm.x, lm.z);
        const g = new THREE.Group();
        g.position.set(lm.x, y, lm.z);
        if (lm.kind === 'tree') {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.95, 9.5, 7), deadWoodMat);
          trunk.position.y = 4.7;
          trunk.rotation.z = 0.08;
          const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 4.8, 6), deadWoodMat);
          b1.position.set(1.4, 7.6, 0);
          b1.rotation.z = -0.82;
          const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 4.2, 6), deadWoodMat);
          b2.position.set(-1.3, 6.8, 0.4);
          b2.rotation.z = 0.76;
          g.add(trunk, b1, b2);
        } else {
          const rib1 = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.42, 7, 16, Math.PI * 0.78), boneMat);
          rib1.position.y = 1.2;
          rib1.rotation.y = 0.4;
          const rib2 = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.34, 7, 14, Math.PI * 0.74), boneMat);
          rib2.position.set(0.8, 0.9, -2.0);
          rib2.rotation.y = 0.55;
          const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), emberMat);
          ember.position.y = 1.2;
          g.add(rib1, rib2, ember);
        }
        this.scene.add(g);
        this.pillarColliders.push({ x: lm.x, z: lm.z, r: 1.6 });
      }

      // 寂滅深陸盡頭：【萬骸骨龍・燼滅】巨型骸骨餘燼祭壇（z = -2980）
      const dy = this.getHeight(0, -2980);
      const caldera = new THREE.Group();
      caldera.position.set(0, dy, -2980);
      const emberRingMat = new THREE.MeshBasicMaterial({
        color: 0xff5500,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const outerEmber = new THREE.Mesh(new THREE.RingGeometry(24, 27, 40), emberRingMat);
      outerEmber.rotation.x = -Math.PI / 2;
      outerEmber.position.y = 0.16;
      const innerEmber = new THREE.Mesh(new THREE.RingGeometry(10, 11.4, 32), emberRingMat);
      innerEmber.rotation.x = -Math.PI / 2;
      innerEmber.position.y = 0.18;
      caldera.add(outerEmber, innerEmber);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        if (Math.sin(a) > 0.7 && Math.abs(Math.cos(a)) < 0.45) continue;
        const rib = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.52, 7, 16, Math.PI * 0.65), boneMat);
        rib.position.set(Math.cos(a) * 30, 0.4, Math.sin(a) * 30);
        rib.rotation.y = -a + Math.PI / 2;
        caldera.add(rib);
      }
      this.scene.add(caldera);

      this._createGreyMistWall();
    }

    _buildVillage() {
      const vc = this.villageCenter; // (0, -348)
      const baseY = this.getHeight(vc.x, vc.z);
      const vGroup = new THREE.Group();
      this.scene.add(vGroup);

      const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.9 });
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.92 });
      const plasterMat = new THREE.MeshStandardMaterial({ color: 0xefe5d1, roughness: 0.85 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88 });
      const roofMats = [
        new THREE.MeshStandardMaterial({ color: 0xb4533c, roughness: 0.78 }),
        new THREE.MeshStandardMaterial({ color: 0x476878, roughness: 0.78 }),
        new THREE.MeshStandardMaterial({ color: 0x8f5b3c, roughness: 0.82 }),
      ];
      const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

      // 1. 村莊入口木造牌樓（z = -308）
      const archY = this.getHeight(0, -308);
      const arch = new THREE.Group();
      arch.position.set(0, archY, -308);
      [-4.2, 4.2].forEach((sx) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.2, 8), woodMat);
        pillar.position.set(sx, 2.6, 0);
        pillar.castShadow = true;
        arch.add(pillar);
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), winGlowMat);
        lantern.position.set(sx * 0.82, 4.1, 0.35);
        arch.add(lantern);
        this.pillarColliders.push({ x: sx, z: -308, r: 0.65 });
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.55, 0.75), darkWoodMat);
      beam.position.set(0, 5.05, 0);
      beam.castShadow = true;
      const archRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 1.5, 4), roofMats[1]);
      archRoof.scale.set(1.15, 0.7, 0.32);
      archRoof.rotation.y = Math.PI / 4;
      archRoof.position.set(0, 5.75, 0);
      arch.add(beam, archRoof);
      const archLight = new THREE.PointLight(0xfde68a, 1.1, 18);
      archLight.position.set(0, 4.4, 0.5);
      arch.add(archLight);
      vGroup.add(arch);

      // 2. 中央石板廣場圓盤＋古老石造水井
      const plaza = new THREE.Mesh(
        new THREE.CylinderGeometry(14.5, 15.2, 0.16, 32),
        new THREE.MeshStandardMaterial({ color: 0xc2bcb0, roughness: 0.92 })
      );
      plaza.position.set(vc.x, baseY + 0.04, vc.z);
      plaza.receiveShadow = true;
      vGroup.add(plaza);

      const well = new THREE.Group();
      well.position.set(vc.x, baseY + 0.1, vc.z);
      const wellRim = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 1.15, 14), stoneMat);
      wellRim.position.y = 0.58;
      wellRim.castShadow = true;
      const wellWater = new THREE.Mesh(
        new THREE.CircleGeometry(1.45, 14),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      wellWater.rotation.x = -Math.PI / 2;
      wellWater.position.y = 0.95;
      [-1.4, 1.4].forEach((sx) => {
        const wp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 6), woodMat);
        wp.position.set(sx, 2.0, 0);
        well.add(wp);
      });
      const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.4, 4), roofMats[0]);
      wellRoof.rotation.y = Math.PI / 4;
      wellRoof.position.y = 3.55;
      wellRoof.castShadow = true;
      well.add(wellRim, wellWater, wellRoof);
      vGroup.add(well);
      this.pillarColliders.push({ x: vc.x, z: vc.z, r: 2.1 });

      // 村莊暖陽照明點光
      const plazaLight = new THREE.PointLight(0xffefc2, 1.15, 36);
      plazaLight.position.set(vc.x, baseY + 8, vc.z);
      vGroup.add(plazaLight);

      // 3. 七棟溫馨 3D 奇幻木石村舍
      const houseSpecs = [
        { x: -20, z: -326, yaw: 0.72, w: 6.4, d: 5.4, h: 3.8, roof: 0 },
        { x: 20,  z: -326, yaw: -0.72, w: 6.8, d: 5.6, h: 4.0, roof: 1 },
        { x: -26, z: -348, yaw: Math.PI / 2, w: 7.2, d: 5.8, h: 4.2, roof: 2 },
        { x: 26,  z: -348, yaw: -Math.PI / 2, w: 6.6, d: 5.4, h: 3.9, roof: 0 },
        { x: -19, z: -372, yaw: 2.4, w: 6.5, d: 5.5, h: 3.8, roof: 1 },
        { x: 19,  z: -372, yaw: -2.4, w: 7.0, d: 5.8, h: 4.1, roof: 2 },
        { x: 0,   z: -380, yaw: 0, w: 8.4, d: 6.4, h: 4.6, roof: 0 }, // 村長大屋
      ];

      houseSpecs.forEach((hs, idx) => {
        const hy = this.getHeight(hs.x, hs.z);
        const house = new THREE.Group();
        house.position.set(hs.x, hy, hs.z);
        house.rotation.y = hs.yaw;

        // 石基座 + 白灰牆身
        const base = new THREE.Mesh(new THREE.BoxGeometry(hs.w + 0.3, 0.7, hs.d + 0.3), stoneMat);
        base.position.y = 0.35;
        base.receiveShadow = true;
        const walls = new THREE.Mesh(new THREE.BoxGeometry(hs.w, hs.h, hs.d), plasterMat);
        walls.position.y = hs.h / 2 + 0.4;
        walls.castShadow = true;
        walls.receiveShadow = true;
        house.add(base, walls);

        // 四角木柱框架
        [-1, 1].forEach((sx) => {
          [-1, 1].forEach((sz) => {
            const beamCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, hs.h + 0.2, 0.32), darkWoodMat);
            beamCol.position.set(sx * (hs.w / 2), hs.h / 2 + 0.4, sz * (hs.d / 2));
            house.add(beamCol);
          });
        });

        // 斜坡屋頂
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hs.w, hs.d) * 0.78, 2.9, 4), roofMats[hs.roof]);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = hs.h + 1.75;
        roof.castShadow = true;
        house.add(roof);

        // 木門與溫暖發光窗戶
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.25, 0.16), darkWoodMat);
        door.position.set(0, 1.4, hs.d / 2 + 0.04);
        house.add(door);

        [-1, 1].forEach((side) => {
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.14), winGlowMat);
          win.position.set(side * (hs.w * 0.28), 2.35, hs.d / 2 + 0.04);
          house.add(win);
        });

        // 煙囪與緩緩升起的炊煙粒子
        if (idx % 2 === 0) {
          const chim = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.4, 0.85), stoneMat);
          chim.position.set(hs.w * 0.26, hs.h + 2.1, -hs.d * 0.15);
          house.add(chim);
          const puff = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: this.mistTex, color: 0xe2e8f0, transparent: true, opacity: 0.48, depthWrite: false })
          );
          puff.scale.set(2.2, 2.2, 1);
          const worldX = hs.x + Math.cos(hs.yaw) * (hs.w * 0.26);
          const worldZ = hs.z - Math.sin(hs.yaw) * (hs.w * 0.26);
          puff.position.set(worldX, hy + hs.h + 3.6, worldZ);
          vGroup.add(puff);
          this.chimneySmokes.push({ sp: puff, bx: worldX, by: hy + hs.h + 3.4, bz: worldZ, phase: idx * 1.4 });
        }

        vGroup.add(house);
        this.pillarColliders.push({ x: hs.x, z: hs.z, r: Math.max(hs.w, hs.d) * 0.56 });
      });

      // 4. 村莊周圍的翠綠 3D 樹木
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 });
      const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x3b8c3e, roughness: 0.85 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x5cb84d, roughness: 0.82 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + 0.18;
        if (Math.abs(a - Math.PI / 2) < 0.35) continue; // 讓開南方入口大道
        const dist = 36 + (i % 3) * 8;
        const tx = vc.x + Math.cos(a) * dist;
        const tz = vc.z + Math.sin(a) * dist;
        const ty = this.getHeight(tx, tz);
        const tree = new THREE.Group();
        tree.position.set(tx, ty, tz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.52, 3.4, 7), trunkMat);
        trunk.position.y = 1.7;
        trunk.castShadow = true;
        const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3, 1), leafMat1);
        crown1.position.y = 4.2;
        crown1.castShadow = true;
        const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65, 1), leafMat2);
        crown2.position.set(0.6, 5.4, -0.4);
        tree.add(trunk, crown1, crown2);
        vGroup.add(tree);
        this.pillarColliders.push({ x: tx, z: tz, r: 0.9 });
      }

      // 5. 八位 3D 村民（自在漫步與閒聊，目前無功能互動）
      const villagerConfigs = [
        { x: -5,  z: -342, tunic: 0x3b82f6, hat: 0xd97706, name: '村民', roam: true },
        { x: 6,   z: -344, tunic: 0x10b981, hat: 0x78350f, name: '村民', roam: true },
        { x: -11, z: -332, tunic: 0xd97706, hat: 0xfef3c7, name: '村民', roam: false },
        { x: 11,  z: -334, tunic: 0x8b5cf6, hat: 0x475569, name: '村民', roam: true },
        { x: -14, z: -356, tunic: 0xe11d48, hat: 0x92400e, name: '村民', roam: false },
        { x: 13,  z: -358, tunic: 0x0ea5e9, hat: 0x334155, name: '村民', roam: true },
        { x: -3,  z: -366, tunic: 0x65a30d, hat: 0xfde68a, name: '村莊長者', roam: false },
        { x: 4,   z: -365, tunic: 0xb45309, hat: 0x78350f, name: '村民', roam: true },
      ];

      const vSkinMat = new THREE.MeshStandardMaterial({ color: 0xefc09e, roughness: 0.8 });
      const vEyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

      for (const cfg of villagerConfigs) {
        const g = new THREE.Group();
        const vy = this.getHeight(cfg.x, cfg.z);
        g.position.set(cfg.x, vy, cfg.z);

        const bodyMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.44, 1.15, 10),
          new THREE.MeshStandardMaterial({ color: cfg.tunic, roughness: 0.78 })
        );
        bodyMesh.position.y = 0.62;
        bodyMesh.castShadow = true;

        const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), vSkinMat);
        headMesh.position.y = 1.44;
        headMesh.castShadow = true;

        const hatMesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.38, 0.28, 10),
          new THREE.MeshStandardMaterial({ color: cfg.hat, roughness: 0.85 })
        );
        hatMesh.position.y = 1.68;

        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), vEyeMat);
        eyeL.position.set(-0.08, 1.45, 0.22);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.08;

        g.add(bodyMesh, headMesh, hatMesh, eyeL, eyeR);
        vGroup.add(g);

        this.villagers.push({
          mesh: g,
          name: cfg.name,
          homeX: cfg.x,
          homeZ: cfg.z,
          x: cfg.x,
          y: vy,
          z: cfg.z,
          roam: cfg.roam,
          angle: Math.random() * Math.PI * 2,
          timer: 1 + Math.random() * 3,
          walkCycle: Math.random() * 6,
        });
      }
    }

    // 空中飄散的金色靈塵與蒲公英
    _createAmbientMotes() {
      const count = 260;
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const dist = Math.sqrt(Math.random()) * (this.radius - 4);
        const angle = Math.random() * Math.PI * 2;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const y = this.getHeight(x, z) + 0.8 + Math.random() * 7.5;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        const gold = Math.random() < 0.5;
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = gold ? 0.93 : 1.0;
        colors[i * 3 + 2] = gold ? 0.58 : 0.95;

        this.moteData.push({
          vx: 0.45 + Math.random() * 0.55,
          vy: (Math.random() - 0.5) * 0.25,
          phase: Math.random() * Math.PI * 2,
        });
      }

      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.PointsMaterial({
        size: 0.28,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      this.motes = new THREE.Points(geo, mat);
      this.scene.add(this.motes);
    }

    update(dt, time, playerPos) {
      this.simTime += dt;
      const t = this.simTime;

      // 陰影攝影機跟隨玩家，確保角色與魔物周圍陰影永遠銳利
      if (this.sunLight && playerPos) {
        this.sunLight.position.set(playerPos.x + 36, 48, playerPos.z + 28);
        this.sunLight.target.position.set(playerPos.x, 0, playerPos.z);
        this.sunLight.target.updateMatrixWorld();
      }

      // 中央神印緩慢旋轉
      if (this.altarRings.length >= 2) {
        this.altarRings[0].rotation.z = t * 0.24;
        this.altarRings[1].rotation.z = -t * 0.42;
      }

      // 灰霧牆緩緩翻湧旋轉（受時間之力 0.7x 影響！）
      for (const m of this.mistSprites) {
        if (m.mode === 'circle') {
          const a = m.baseAngle + t * m.driftSpeed;
          m.sprite.position.x = Math.cos(a) * m.dist;
          m.sprite.position.z = Math.sin(a) * m.dist;
          m.sprite.position.y = m.yBase + Math.sin(t * 0.8 + m.phase) * 0.85;
        } else {
          m.sprite.position.x = m.bx + Math.sin(t * 0.45 + m.phase) * 2.2;
          m.sprite.position.z = m.bz + Math.cos(t * 0.4 + m.phase) * 2.2;
          m.sprite.position.y = m.yBase + Math.sin(t * 0.7 + m.phase) * 0.9;
        }
      }

      // 村莊後方封鎖灰霧（打敗鬼族大長老前緩緩翻湧）
      for (const vm of this.villageBackMistSprites) {
        vm.sp.position.x = vm.bx + Math.sin(t * 0.55 + vm.phase) * 2.4;
        vm.sp.position.y = vm.yBase + Math.sin(t * 0.8 + vm.phase) * 0.85;
      }

      // 鬼門關鬼火搖曳動畫
      for (const gf of this.ghostFlames) {
        const pulse = 0.88 + Math.sin(t * 5.2 + gf.phase) * 0.18;
        gf.mesh.position.y = gf.baseY + Math.sin(t * 3.8 + gf.phase) * 0.22;
        gf.mesh.rotation.y = t * 1.8 + gf.phase;
        gf.mesh.scale.setScalar(pulse);
        gf.inner.position.y = gf.baseY + 0.2 + Math.cos(t * 4.5 + gf.phase) * 0.16;
        gf.inner.rotation.y = -t * 2.6;
      }
      if (this.ghostGatePortal && this.ghostGatePortal.material) {
        this.ghostGatePortal.material.opacity = 0.54 + Math.sin(t * 2.4) * 0.12;
      }
      if (this.timeSanctumClock) {
        this.timeSanctumClock.rotation.y = -t * 0.18;
      }

      // 村莊炊煙緩緩飄升
      for (const cs of this.chimneySmokes) {
        const cycle = (t * 0.35 + cs.phase) % 1;
        cs.sp.position.set(cs.bx + Math.sin(t + cs.phase) * 0.4, cs.by + cycle * 4.5, cs.bz);
        cs.sp.material.opacity = (1 - cycle) * 0.45;
      }

      // 村莊村民悠閒散步（目前無功能互動）
      for (const v of this.villagers) {
        if (v.roam) {
          v.timer -= dt;
          if (v.timer <= 0) {
            v.timer = 2.0 + Math.random() * 3.0;
            const toHome = Math.hypot(v.homeX - v.x, v.homeZ - v.z);
            if (toHome > 7.5) {
              v.angle = Math.atan2(v.homeX - v.x, v.homeZ - v.z);
            } else {
              v.angle = Math.random() * Math.PI * 2;
            }
          }
          const spd = 1.45;
          v.x += Math.sin(v.angle) * spd * dt;
          v.z += Math.cos(v.angle) * spd * dt;
          v.walkCycle += dt * 5.5;
          v.y = this.getHeight(v.x, v.z);
          v.mesh.position.set(v.x, v.y + Math.abs(Math.sin(v.walkCycle)) * 0.08, v.z);
          v.mesh.rotation.y = v.angle;
        } else {
          v.mesh.position.y = v.y + Math.sin(t * 2 + v.walkCycle) * 0.03;
          if (playerPos && Math.hypot(playerPos.x - v.x, playerPos.z - v.z) < 8) {
            v.mesh.rotation.y = Math.atan2(playerPos.x - v.x, playerPos.z - v.z);
          }
        }
      }

      // 飄浮靈塵更新
      if (this.motes) {
        const pos = this.motes.geometry.attributes.position;
        const R = this.radius - 3;
        for (let i = 0; i < this.moteData.length; i++) {
          const d = this.moteData[i];
          let x = pos.getX(i) + d.vx * dt;
          let y = pos.getY(i) + (d.vy + Math.sin(t * 1.4 + d.phase) * 0.22) * dt;
          let z = pos.getZ(i) + Math.cos(t * 0.7 + d.phase) * 0.18 * dt;
          if (Math.hypot(x, z) > R) {
            x = -x * 0.88;
            z = -z * 0.88;
          }
          if (y < 0.7) y = 7.5;
          if (y > 9.5) y = 1.2;
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
      }

      // 玩家靠近灰霧邊界時動態增加霧氣濃度
      if (playerPos) {
        const mf = this.getMistFactor(playerPos.x, playerPos.z);
        this.scene.fog.density = 0.0068 + mf * 0.024;
      }
    }

    constrainEntity(ent, isPlayer) {
      // 避開石柱、房屋與水井碰撞
      for (const p of this.pillarColliders) {
        const dx = ent.x - p.x;
        const dz = ent.z - p.z;
        const dist = Math.hypot(dx, dz) || 0.01;
        const minD = p.r + ent.radius;
        if (dist < minD) {
          ent.x = p.x + (dx / dist) * minD;
          ent.z = p.z + (dz / dist) * minD;
        }
      }

      // 打敗鬼族大長老前，村莊後方（z = -392）由灰霧牆封鎖不可越界
      let hitVillageBackMist = false;
      if (this.expanded && !this.beyondVillageExpanded && ent.z < this.villageNorthMistZ) {
        ent.z = this.villageNorthMistZ;
        hitVillageBackMist = true;
      }

      // 鬼門關深處尚未開啟（擊敗鬼族泰坦前，z = -900 處為巨型鬼門封印結界）
      if (this.ghostRealmExpanded && !this.ghostSectExpanded && ent.z < this.ghostGateSealZ) {
        ent.z = this.ghostGateSealZ;
        return 'ghost_gate_sealed';
      }
      // 宗門大殿正門阻擋（避免穿模進入大殿內部）
      if (this.ghostSectExpanded && this.sectHallSealZ && ent.z < this.sectHallSealZ) {
        ent.z = this.sectHallSealZ;
        return 'sect_hall_sealed';
      }
      // 抹除時間之神殘魂前，時間聖殿北界（z = -1800）由時光結界封鎖
      if (this.beyondSectExpanded && !this.beyondTimeExpanded && this.timeGateSealZ && ent.z < this.timeGateSealZ) {
        ent.z = this.timeGateSealZ;
        return 'time_gate_sealed';
      }
      // 擊敗【守界者】前，死寂邊界死門（z = -2440）擋住所有想進入死寂大陸的生者！
      if (this.beyondTimeExpanded && !this.deadContinentExpanded && this.boundaryGateSealZ && ent.z < this.boundaryGateSealZ) {
        ent.z = this.boundaryGateSealZ;
        return 'boundary_gate_sealed';
      }

      // 膠囊邊界約束（未展開 0 → 破精靈 -295 → 破鬼族長老 -615）
      const cz = Math.max(this.northExtent, Math.min(0, ent.z));
      const dx = ent.x;
      const dz = ent.z - cz;
      const dist = Math.hypot(dx, dz);
      const limit = this.radius - (isPlayer ? 2.2 : 3.2);
      if (dist > limit) {
        ent.x = (dx / dist) * limit;
        ent.z = cz + (dz / dist) * limit;
        return hitVillageBackMist ? 'village_back' : true;
      }
      return hitVillageBackMist ? 'village_back' : false;
    }

    getMistFactor(x, z) {
      let factor = 0;
      if (this.expanded && !this.beyondVillageExpanded && z < this.villageNorthMistZ + 18) {
        factor = Math.max(factor, Math.min(1, (this.villageNorthMistZ + 18 - z) / 18));
      }
      const cz = Math.max(this.northExtent, Math.min(0, z));
      const dist = Math.hypot(x, z - cz);
      const start = this.radius - 16;
      if (dist > start) {
        factor = Math.max(factor, Math.min(1, (dist - start) / 16));
      }
      return factor;
    }
  }

  global.MeadowWorld3D = MeadowWorld3D;
})(window);
