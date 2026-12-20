(function (global) {
  'use strict';

/**
 * 新手村五大 Boss 程式化 Three.js 3D 模型模組 (Boss3DModels)
 * 內含程序化 PBR 色圖／凹凸貼圖與 5 隻 Boss 完整骨架建模：
 *   - 'scar'   : 01 野狗幫幫主・刀疤劉
 *   - 'daoist' : 02 亂葬崗精英・腐屍道人
 *   - 'wolf'   : 03 黑風林霸主・血狼王（含巨型血狼法相）
 *   - 'ghost'  : 04 黑市情報販・千面鬼（含一般民眾偽裝模型）
 *   - 'widow'  : 05 百毒門外門執事・毒寡婦（含仙門制式靈石）
 *
 * 使用範例 (需先載入 Three.js r128+，或於 ES Module 頂部加入 import * as THREE from 'three';)：
 *   const tex = createSharedPBR();
 *   const wolf = buildWolfBoss3D(tex);
 *   scene.add(wolf.root);
 */
function makeTex(size, fn) {
            const c = document.createElement('canvas'); c.width = c.height = size;
            fn(c.getContext('2d'), size);
            const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
        }

function createSharedPBR() {
            const steelMap = makeTex(256, (g, s) => {
                g.fillStyle = '#9aa6b8'; g.fillRect(0, 0, s, s);
                for (let i = 0; i < 600; i++) {
                    g.fillStyle = Math.random() > 0.45 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.18)';
                    g.fillRect(Math.random()*s, Math.random()*s, 5+Math.random()*32, 1.2);
                }
                for (let i = 0; i < 70; i++) {
                    g.fillStyle = 'rgba(120,53,15,0.13)';
                    g.beginPath(); g.arc(Math.random()*s, Math.random()*s, 2+Math.random()*6, 0, Math.PI*2); g.fill();
                }
            });
            const steelBump = makeTex(256, (g, s) => {
                g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
                for (let i = 0; i < 420; i++) {
                    g.fillStyle = Math.random() > 0.5 ? '#c6c6c6' : '#323232';
                    g.fillRect(Math.random()*s, Math.random()*s, 6+Math.random()*26, 1);
                }
            });
            const leatherMap = makeTex(256, (g, s) => {
                g.fillStyle = '#522514'; g.fillRect(0, 0, s, s);
                for (let i = 0; i < 1200; i++) {
                    g.fillStyle = Math.random() > 0.5 ? 'rgba(140,72,38,0.15)' : 'rgba(24,8,4,0.22)';
                    g.fillRect(Math.random()*s, Math.random()*s, 3, 3);
                }
                g.strokeStyle = 'rgba(214,178,124,0.34)'; g.lineWidth = 2; g.setLineDash([6,6]); g.strokeRect(10,10,s-20,s-20);
            });
            const leatherBump = makeTex(256, (g, s) => {
                g.fillStyle = '#787878'; g.fillRect(0, 0, s, s);
                for (let i = 0; i < 1400; i++) { g.fillStyle = Math.random()>0.5 ? '#a4a4a4' : '#4a4a4a'; g.fillRect(Math.random()*s, Math.random()*s, 2, 2); }
            });
            const clothMap = makeTex(256, (g, s) => {
                g.fillStyle = '#1b2234'; g.fillRect(0, 0, s, s);
                for (let y = 0; y < s; y += 3) { g.fillStyle = 'rgba(255,255,255,0.038)'; g.fillRect(0, y, s, 1); }
                for (let x = 0; x < s; x += 3) { g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, 0, 1, s); }
                for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(71,62,56,0.12)'; g.beginPath(); g.arc(Math.random()*s, Math.random()*s, 8+Math.random()*18, 0, Math.PI*2); g.fill(); }
            });
            const clothBump = makeTex(256, (g, s) => {
                g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
                g.fillStyle = '#a8a8a8'; for (let y = 0; y < s; y += 4) g.fillRect(0, y, s, 1);
                g.fillStyle = '#555555'; for (let x = 0; x < s; x += 4) g.fillRect(x, 0, 1, s);
            });
            const stoneMap = makeTex(256, (g, s) => {
                g.fillStyle = '#1b2232'; g.fillRect(0, 0, s, s);
                for (let i = 0; i < 1100; i++) { g.fillStyle = Math.random()>0.5 ? 'rgba(148,163,184,0.09)' : 'rgba(2,6,23,0.26)'; g.fillRect(Math.random()*s, Math.random()*s, 4, 4); }
                g.strokeStyle = 'rgba(2,6,23,0.82)'; g.lineWidth = 3;
                for (let y = 0; y < s; y += 64) {
                    g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
                    const off = (y / 64) % 2 === 0 ? 0 : 32;
                    for (let x = off; x < s; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); }
                }
                g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.5;
                g.beginPath(); g.moveTo(22,18); g.lineTo(56,50); g.lineTo(84,42); g.lineTo(120,96); g.stroke();
            });
            const stoneBump = makeTex(256, (g, s) => {
                g.fillStyle = '#868686'; g.fillRect(0, 0, s, s);
                for (let i = 0; i < 850; i++) { g.fillStyle = Math.random()>0.5 ? '#b4b4b4' : '#585858'; g.fillRect(Math.random()*s, Math.random()*s, 3, 3); }
                g.strokeStyle = '#181818'; g.lineWidth = 4;
                for (let y = 0; y < s; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); }
            });
            const furBump = makeTex(256, (g, s) => {
                g.fillStyle = '#707070'; g.fillRect(0, 0, s, s);
                for (let i = 0; i < 1600; i++) {
                    g.fillStyle = Math.random() > 0.5 ? '#b8b8b8' : '#383838';
                    g.fillRect(Math.random()*s, Math.random()*s, 1.5, 8 + Math.random()*14);
                }
            });
            const skinBump = makeTex(256, (g, s) => {
                g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
                for (let i = 0; i < 1000; i++) { g.fillStyle = Math.random()>0.5 ? '#949494' : '#6c6c6c'; g.fillRect(Math.random()*s, Math.random()*s, 2, 2); }
            });
            const jadeMap = makeTex(128, (g, s) => {
                const rad = g.createRadialGradient(64,64,8,64,64,62);
                rad.addColorStop(0,'#a7f3d0'); rad.addColorStop(0.45,'#10b981'); rad.addColorStop(0.74,'#065f46'); rad.addColorStop(0.9,'#1c1917'); rad.addColorStop(1,'#0c0a09');
                g.fillStyle = rad; g.fillRect(0,0,s,s);
                g.strokeStyle = 'rgba(255,255,255,0.36)'; g.lineWidth = 2; g.beginPath(); g.arc(64,64,34,0,Math.PI*2); g.stroke();
                g.strokeStyle = 'rgba(12,10,9,0.85)'; g.lineWidth = 2.5;
                g.beginPath(); g.moveTo(18,24); g.lineTo(46,48); g.lineTo(54,62); g.moveTo(106,98); g.lineTo(82,76); g.stroke();
            });
            const talismanMap = makeTex(128, (g, s) => {
                g.fillStyle = '#b49a52'; g.fillRect(0,0,s,s);
                g.strokeStyle = '#14532d'; g.lineWidth = 5; g.strokeRect(8,8,s-16,s-16);
                g.strokeStyle = '#991b1b'; g.lineWidth = 4;
                g.beginPath(); g.moveTo(64,20); g.lineTo(64,108); g.moveTo(32,36); g.lineTo(96,36); g.moveTo(28,60); g.lineTo(100,52); g.moveTo(36,84); g.lineTo(92,94); g.stroke();
            });
            const blackClothMap = makeTex(256, (g, s) => {
                g.fillStyle = '#0c0d10'; g.fillRect(0,0,s,s);
                for (let i = 0; i < 800; i++) { g.fillStyle = Math.random()>0.5 ? 'rgba(39,39,42,0.22)' : 'rgba(0,0,0,0.35)'; g.fillRect(Math.random()*s, Math.random()*s, 3, 3); }
                for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(105,18,18,0.38)'; g.beginPath(); g.arc(Math.random()*s, Math.random()*s, 7+Math.random()*16, 0, Math.PI*2); g.fill(); }
            });
            const spiderSilkMap = makeTex(256, (g, s) => {
                g.fillStyle = '#3b0764'; g.fillRect(0,0,s,s);
                g.strokeStyle = 'rgba(240,171,252,0.16)'; g.lineWidth = 1.5;
                for (let i = 0; i < 8; i++) {
                    const a = (i*Math.PI)/4; g.beginPath(); g.moveTo(128,128); g.lineTo(128+Math.cos(a)*160, 128+Math.sin(a)*160); g.stroke();
                }
                for (let r = 28; r <= 140; r += 28) { g.beginPath(); g.arc(128,128,r,0,Math.PI*2); g.stroke(); }
            });
            const strawMap = makeTex(128, (g, s) => {
                g.fillStyle = '#c8964e'; g.fillRect(0,0,s,s);
                for (let r = 6; r < s; r += 6) { g.strokeStyle = r%12===0 ? 'rgba(120,72,22,0.32)' : 'rgba(254,240,138,0.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0,r); g.lineTo(s,r); g.stroke(); }
                for (let x = 0; x < s; x += 8) { g.strokeStyle = 'rgba(92,52,16,0.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x,0); g.lineTo(x,s); g.stroke(); }
            });
            return { steelMap, steelBump, leatherMap, leatherBump, clothMap, clothBump, stoneMap, stoneBump, furBump, skinBump, jadeMap, talismanMap, blackClothMap, spiderSilkMap, strawMap };
        }

function createDetailedHand(side, skinMat, wrapMat, mode = 'grip', clawMat = null) {
            const hand = new THREE.Group();
            const palm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.115, 0.08), wrapMat);
            hand.add(palm);
            for (let f = 0; f < 4; f++) {
                const oz = (f - 1.5) * 0.023;
                if (mode === 'claw') {
                    const fg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 0.072, 6), skinMat);
                    fg.position.set(side * -0.018, -0.072, oz); fg.rotation.z = side * 0.32;
                    const cl = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.068, 5), clawMat || wrapMat);
                    cl.position.set(side * -0.04, -0.125, oz); cl.rotation.z = side * 0.72 + Math.PI;
                    hand.add(fg, cl);
                } else {
                    const fg = new THREE.Group(); fg.position.set(0, -0.052, oz);
                    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.011, 0.054, 6), skinMat);
                    s1.position.set(side * -0.02, -0.022, 0); s1.rotation.z = side * (mode === 'grip' ? 0.85 : 0.62);
                    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.044, 6), skinMat);
                    s2.position.set(side * -0.046, -0.035, 0); s2.rotation.z = side * (mode === 'grip' ? 1.85 : 1.48);
                    fg.add(s1, s2); hand.add(fg);
                }
            }
            const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.065, 6), mode === 'claw' ? (clawMat || skinMat) : skinMat);
            thumb.position.set(side * -0.044, -0.014, 0.046);
            thumb.rotation.set(0.42, 0, side * 0.95);
            hand.add(thumb);
            return hand;
        }

function buildScarBoss3D(tex) {
            const root = new THREE.Group();
            const stoneMap = tex.stoneMap.clone(); stoneMap.repeat.set(3, 3); stoneMap.needsUpdate = true;
            const stoneBump = tex.stoneBump.clone(); stoneBump.repeat.set(3, 3); stoneBump.needsUpdate = true;
            const stoneMat = new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneBump, bumpScale: 0.035, roughness: 0.88, metalness: 0.08 });
            const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x0b101b, roughness: 0.92 });
            const skinMat = new THREE.MeshStandardMaterial({ color: 0xbd8560, bumpMap: tex.skinBump, bumpScale: 0.008, roughness: 0.62, metalness: 0.04 });
            const darkSkinMat = new THREE.MeshStandardMaterial({ color: 0x8f5d3e, roughness: 0.72 });
            const hairMat = new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: 0.84 });
            const vestMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, bumpMap: tex.clothBump, bumpScale: 0.015, color: 0x263147, roughness: 0.82, metalness: 0.1 });
            const pantsMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, bumpMap: tex.clothBump, bumpScale: 0.015, color: 0x192030, roughness: 0.88 });
            const capeMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, bumpMap: tex.clothBump, bumpScale: 0.018, color: 0x1e2536, roughness: 0.9, side: THREE.DoubleSide });
            const wrapMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, color: 0x9ca3af, roughness: 0.92 });
            const leatherMat = new THREE.MeshStandardMaterial({ map: tex.leatherMap, bumpMap: tex.leatherBump, bumpScale: 0.02, roughness: 0.58, metalness: 0.12 });
            const darkLeatherMat = new THREE.MeshStandardMaterial({ map: tex.leatherMap, color: 0x2e150b, roughness: 0.65 });
            const furMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, color: 0x453d38, roughness: 0.95 });
            const ironMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, bumpMap: tex.steelBump, bumpScale: 0.022, color: 0x4b586e, roughness: 0.34, metalness: 0.82 });
            const brassMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, color: 0xc29246, roughness: 0.3, metalness: 0.86 });
            const bladeMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, bumpMap: tex.steelBump, bumpScale: 0.018, color: 0xdbe4ef, roughness: 0.22, metalness: 0.92 });
            const bandanaMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, color: 0x8b1e24, roughness: 0.78, side: THREE.DoubleSide });
            const gourdMat = new THREE.MeshStandardMaterial({ color: 0xb46828, roughness: 0.42, metalness: 0.08 });

            // 破廟殘破雙層八角石台與散落殘磚
            const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.78, 0.12, 16), stoneMat); dais1.position.y = -0.06; dais1.receiveShadow = true;
            const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 2.08, 0.14, 16), darkStoneMat); dais2.position.y = -0.19; dais2.receiveShadow = true;
            const floorGlowRing = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.52, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, side: THREE.DoubleSide }));
            floorGlowRing.rotation.x = -Math.PI / 2; floorGlowRing.position.y = 0.004;
            root.add(dais1, dais2, floorGlowRing);
            for (let i = 0; i < 6; i++) {
                const a = i * 1.05 + 0.35, dist = 1.38 + (i % 2) * 0.16;
                const rk = new THREE.Mesh(i % 2 === 0 ? new THREE.BoxGeometry(0.22, 0.07, 0.14) : new THREE.DodecahedronGeometry(0.075, 0), stoneMat);
                rk.position.set(Math.cos(a) * dist, 0.025, Math.sin(a) * dist); rk.rotation.set(i * 0.2, a, i * 0.15); rk.castShadow = true; root.add(rk);
            }

            const brazier = new THREE.Group(); brazier.position.set(-1.26, 0, -0.86);
            const bBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.15, 0.2, 10), ironMat); bBowl.position.y = 0.36;
            const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 6, 12), brassMat); bRim.rotation.x = Math.PI/2; bRim.position.y = 0.45;
            for (let l = 0; l < 3; l++) {
                const la = (l/3)*Math.PI*2;
                const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6), ironMat);
                lg.position.set(Math.cos(la)*0.16, 0.19, Math.sin(la)*0.16); lg.rotation.set(Math.sin(la)*0.22, 0, -Math.cos(la)*0.22); brazier.add(lg);
            }
            const coals = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0xea580c, emissiveIntensity: 1.5 }));
            coals.scale.set(1.15, 0.48, 1.15); coals.position.y = 0.44;
            const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 7), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.85 })); flame.position.y = 0.62;
            const bLight = new THREE.PointLight(0xf97316, 1.45, 5.2); bLight.position.set(0, 0.82, 0.15);
            brazier.add(bBowl, bRim, coals, flame, bLight); root.add(brazier);
            const embers = [];
            const eGeo = new THREE.OctahedronGeometry(0.018, 0), eMat = new THREE.MeshBasicMaterial({ color: 0xfdba74 });
            for (let e = 0; e < 8; e++) {
                const m = new THREE.Mesh(eGeo, eMat); root.add(m);
                embers.push({ mesh: m, phase: Math.random()*6.28, speed: 0.55+Math.random()*0.6, rad: 0.08+Math.random()*0.15 });
            }

            const charGroup = new THREE.Group(); root.add(charGroup);
            // 下半身：褶皺燈籠褲、不對稱護膝、護脛鐵片、戰靴
            for (const s of [-1, 1]) {
                const leg = new THREE.Group(); leg.position.set(s*0.25, 0.86, 0); leg.rotation.z = s*0.065;
                const thigh = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.11,-0.44), new THREE.Vector2(0.165,-0.34), new THREE.Vector2(0.19,-0.18), new THREE.Vector2(0.175,0.02)], 14), pantsMat);
                const knee = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10, 0, Math.PI, 0, Math.PI), s<0 ? ironMat : leatherMat);
                knee.position.set(0, -0.42, 0.025); knee.scale.set(0.95, 1.05, 0.82);
                const stud = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.055, 6), brassMat); stud.position.set(0, -0.42, 0.13); stud.rotation.x = Math.PI/2;
                const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.36, 12), leatherMat); calf.position.y = -0.6;
                const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.098, 0.28, 10, 1, true, -0.85, 1.7), ironMat); greave.position.set(0, -0.6, 0.02);
                const sole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.38), darkLeatherMat); sole.position.set(0, -0.84, 0.08);
                const boot = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.12, 0.31), leatherMat); boot.position.set(0, -0.77, 0.06);
                const toe = new THREE.Mesh(new THREE.SphereGeometry(0.102, 12, 8), ironMat); toe.position.set(0, -0.79, 0.21); toe.scale.set(1, 0.65, 1.15);
                leg.add(thigh, knee, stud, calf, greave, sole, boot, toe);
                for (let b = 0; b < 3; b++) {
                    const wr = new THREE.Mesh(new THREE.TorusGeometry(0.114-b*0.008, 0.016, 6, 14), b===1 ? brassMat : wrapMat);
                    wr.rotation.x = Math.PI/2 + (b%2 ? -0.12 : 0.12); wr.position.y = -0.49 - b*0.095; leg.add(wr);
                }
                charGroup.add(leg);
            }
            const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.24, 14), pantsMat); pelvis.position.y = 0.88; pelvis.scale.set(1.08, 1, 0.72);
            const fFlap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.44, 0.032), bandanaMat); fFlap.position.set(0, 0.64, 0.245); fFlap.rotation.x = -0.09;
            const fTrim = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.03, 0.038), brassMat); fTrim.position.set(0, 0.44, 0.262);
            charGroup.add(pelvis, fFlap, fTrim);
            for (const s of [-1, 1]) {
                const tas = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.28), leatherMat); tas.position.set(s*0.38, 0.68, 0.02); tas.rotation.z = s*0.16; charGroup.add(tas);
            }

            // 上半身：倒三角精壯軀幹、胸肌腹肌、胸疤、馬甲、14簇狼毛領、飛刀、酒壺
            const upperBody = new THREE.Group(); upperBody.position.y = 0.92; charGroup.add(upperBody);
            const torso = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.31,0), new THREE.Vector2(0.33,0.22), new THREE.Vector2(0.41,0.48), new THREE.Vector2(0.46,0.72), new THREE.Vector2(0.32,0.84)], 18), skinMat);
            torso.scale.set(1.06, 1, 0.68); upperBody.add(torso);
            for (const s of [-1, 1]) {
                const pec = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 12), skinMat); pec.position.set(s*0.155, 0.57, 0.21); pec.scale.set(1.08, 0.86, 0.62);
                const clav = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.24, 6), skinMat); clav.position.set(s*0.16, 0.74, 0.18); clav.rotation.set(0.15, s*-0.25, s*1.42);
                upperBody.add(pec, clav);
            }
            for (let r = 0; r < 3; r++) for (const s of [-1, 1]) {
                const ab = new THREE.Mesh(new THREE.SphereGeometry(0.066, 8, 8), skinMat); ab.position.set(s*0.074, 0.39-r*0.105, 0.215-r*0.01); ab.scale.set(1.05, 0.72, 0.45); upperBody.add(ab);
            }
            const cScar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, 0.014), new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 }));
            cScar.position.set(0.09, 0.53, 0.315); cScar.rotation.set(0, 0.22, -0.42); upperBody.add(cScar);

            const vestBack = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.38, 0.74, 16, 1, false, Math.PI*0.42, Math.PI*1.16), vestMat);
            vestBack.position.y = 0.42; vestBack.scale.set(1.08, 1, 0.72); upperBody.add(vestBack);
            for (const s of [-1, 1]) {
                const lap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.14), vestMat); lap.position.set(s*0.33, 0.43, 0.17); lap.rotation.set(0.04, s*-0.35, s*-0.08);
                const rim = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.69, 0.15), leatherMat); rim.position.set(s*0.255, 0.43, 0.195); rim.rotation.copy(lap.rotation);
                upperBody.add(lap, rim);
            }
            for (let f = 0; f < 14; f++) {
                const a = (f/14)*Math.PI*2;
                const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 7), furMat);
                tuft.position.set(Math.cos(a)*0.36, 0.79, Math.sin(a)*0.26 - 0.02); tuft.rotation.set(Math.sin(a)*0.75+0.3, 0, -Math.cos(a)*0.75);
                upperBody.add(tuft);
            }

            // 腰帶、獸首青銅帶扣、斜跨皮帶雙飛刀、左腰流寇酒壺
            const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.38, 0.16, 18), leatherMat); belt.position.y = 0.04; belt.scale.set(1.08, 1, 0.74);
            const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.17, 0.05), brassMat); buckle.position.set(0, 0.04, 0.28);
            const bSkull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.068, 0), brassMat); bSkull.position.set(0, 0.04, 0.312); bSkull.scale.set(1.1, 1, 0.65);
            const baldric = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.042, 8, 24), leatherMat); baldric.position.set(0, 0.44, 0); baldric.rotation.set(0.15, 0.55, 0.68); baldric.scale.set(1.05, 1.18, 0.64);
            upperBody.add(belt, buckle, bSkull, baldric);
            for (let d = 0; d < 2; d++) {
                const dg = new THREE.Group(); dg.position.set(-0.2+d*0.11, 0.46-d*0.08, 0.27); dg.rotation.z = -0.65;
                dg.add(new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.14, 0.024), darkLeatherMat));
                const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.09, 6), bandanaMat); gr.position.y = 0.1;
                const pm = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), brassMat); pm.position.y = 0.15;
                dg.add(gr, pm); upperBody.add(dg);
            }
            const gourdGroup = new THREE.Group(); gourdGroup.position.set(-0.36, -0.02, 0.16);
            const gBot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), gourdMat); gBot.position.y = -0.14;
            const gTop = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), gourdMat); gTop.position.y = -0.02;
            const gRope = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 6, 12), bandanaMat); gRope.rotation.x = Math.PI/2; gRope.position.y = -0.075;
            gourdGroup.add(gBot, gTop, gRope); upperBody.add(gourdGroup);

            // 焦黑玉佩（紅繩盤結＋焦黑玉環＋銅扣＋雲紋碧玉＋三股動態流蘇）
            const jadeGroup = new THREE.Group(); jadeGroup.position.set(0.35, -0.03, 0.27);
            const jCord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.11, 6), bandanaMat); jCord.position.y = 0.06;
            const jKnot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.022, 0.008, 20, 6), bandanaMat); jKnot.position.y = 0.005;
            const jadeRim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.028, 12, 24), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 })); jadeRim.position.y = -0.095;
            const jClamp = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.031, 6, 12, Math.PI*0.65), brassMat); jClamp.position.y = -0.095; jClamp.rotation.z = 0.4;
            const jadeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.032, 20), new THREE.MeshStandardMaterial({ map: tex.jadeMap, emissive: 0x34d399, emissiveIntensity: 0.95, roughness: 0.18 }));
            jadeCore.rotation.x = Math.PI/2; jadeCore.position.y = -0.095;
            const jadeTassels = [];
            for (let ts = -1; ts <= 1; ts++) {
                const tm = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.17, 6), bandanaMat); tm.position.set(ts*0.018, -0.265, 0); jadeGroup.add(tm); jadeTassels.push(tm);
            }
            const jadeLight = new THREE.PointLight(0x34d399, 1.4, 2.4); jadeLight.position.set(0, -0.095, 0.14);
            jadeGroup.add(jCord, jKnot, jadeRim, jClamp, jadeCore, jadeLight); upperBody.add(jadeGroup);

            // 左肩三層疊片鐵肩甲＋五尖刺
            const pauldron = new THREE.Group(); pauldron.position.set(-0.56, 0.72, 0); pauldron.rotation.z = 0.26;
            const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.265, 16, 12, 0, Math.PI*2, 0, Math.PI*0.56), ironMat); p1.scale.set(1.12, 0.9, 1.18);
            const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.016, 6, 20), brassMat); pRim.rotation.x = Math.PI/2; pRim.position.y = -0.02; pRim.scale.set(1.12, 1.18, 1);
            const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI*2, 0, Math.PI*0.42), ironMat); p2.position.set(-0.08, -0.11, 0); p2.rotation.z = 0.34;
            const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI*2, 0, Math.PI*0.38), darkLeatherMat); p3.position.set(-0.14, -0.21, 0); p3.rotation.z = 0.42;
            pauldron.add(p1, pRim, p2, p3);
            for (let k = -2; k <= 2; k++) {
                const sp = new THREE.Mesh(new THREE.ConeGeometry(0.03, k===0 ? 0.17 : 0.125, 6), brassMat);
                sp.position.set(-0.03 - Math.abs(k)*0.025, 0.22 - Math.abs(k)*0.03, k*0.085); sp.rotation.set(k*0.28, 0, 0.24); pauldron.add(sp);
            }
            upperBody.add(pauldron);

            // 撕裂下擺高密度破舊斗篷
            const capeGeo = new THREE.PlaneGeometry(1.22, 1.52, 12, 14);
            const cPos = capeGeo.attributes.position;
            const capeBase = new Float32Array(cPos.array.length);
            for (let i = 0; i < cPos.count; i++) {
                const vx = cPos.getX(i), vy = cPos.getY(i), t = (0.76 - vy)/1.52;
                const jag = t > 0.84 ? (Math.sin(vx*22)*0.085 + Math.cos(vx*34)*0.04) : 0;
                cPos.setXYZ(i, vx*(0.64 + t*0.56), vy + jag, -t*0.2 - Math.cos(vx*2.5)*0.09*t);
            }
            capeBase.set(cPos.array); capeGeo.computeVertexNormals();
            const capeMesh = new THREE.Mesh(capeGeo, capeMat); capeMesh.position.set(-0.03, 0.06, -0.29); upperBody.add(capeMesh);

            // 英雄級頭雕（立體五官＋琥珀雙瞳＋銅耳環＋5縫線深刀疤＋絡腮鬍＋12簇亂髮＋雙飄帶）
            const headGroup = new THREE.Group(); headGroup.position.set(0, 0.95, 0.02);
            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.165, 0.2, 12), darkSkinMat); neck.position.y = -0.12;
            const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.225, 18, 16), skinMat); cranium.scale.set(0.92, 1.07, 0.98); cranium.position.y = 0.06;
            const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.112, 0.165, 12), skinMat); jaw.position.set(0, -0.072, 0.032);
            headGroup.add(neck, cranium, jaw);
            for (const s of [-1, 1]) {
                const ck = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), skinMat); ck.position.set(s*0.115, 0.005, 0.16); ck.scale.set(1, 0.72, 0.75);
                const sk = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), darkSkinMat); sk.position.set(s*0.076, 0.068, 0.182); sk.scale.set(1.15, 0.65, 0.4);
                const sc = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef3c7 })); sc.position.set(s*0.076, 0.068, 0.202); sc.scale.set(1.25, 0.58, 0.42);
                const ir = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b })); ir.position.set(s*0.076, 0.068, 0.214);
                const pp = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), new THREE.MeshBasicMaterial({ color: 0x09090b })); pp.position.set(s*0.076, 0.068, 0.224);
                const eb = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.024, 0.032), hairMat); eb.position.set(s*0.08, 0.105, 0.21); eb.rotation.set(0, s*-0.18, s*0.26);
                const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), darkSkinMat); ear.position.set(s*0.205, 0.04, -0.01); ear.scale.set(0.42, 1.15, 0.72);
                const st = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.11, 6), hairMat); st.position.set(s*0.055, -0.045, 0.208); st.rotation.set(0.2, 0, s*1.18);
                headGroup.add(ck, sk, sc, ir, pp, eb, ear, st);
            }
            const earring = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.007, 6, 14), brassMat); earring.position.set(0.215, -0.015, -0.005); earring.rotation.y = Math.PI/2;
            const nose = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.095, 0.065), skinMat); nose.position.set(0, 0.038, 0.218); nose.rotation.x = -0.22;
            const beard = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), hairMat); beard.position.set(0, -0.105, 0.088); beard.scale.set(1.06, 0.74, 0.88);
            headGroup.add(earring, nose, beard);
            const scarG = new THREE.Group(); scarG.position.set(-0.082, 0.042, 0.214); scarG.rotation.set(0, -0.32, -0.46);
            const scMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.5 });
            scarG.add(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.27, 0.02), scMat));
            for (let st = -2; st <= 2; st++) {
                const sti = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 0.024), hairMat); sti.position.set(0, st*0.048, 0.004); scarG.add(sti);
            }
            headGroup.add(scarG);
            const hb1 = new THREE.Mesh(new THREE.TorusGeometry(0.218, 0.046, 10, 24), bandanaMat); hb1.rotation.x = Math.PI/2 - 0.1; hb1.position.y = 0.165;
            const hb2 = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.032, 8, 22), bandanaMat); hb2.rotation.x = Math.PI/2 - 0.18; hb2.position.set(0, 0.195, -0.01);
            const rGeo = new THREE.PlaneGeometry(0.095, 0.56); rGeo.translate(0, -0.28, 0);
            const ribbon1 = new THREE.Mesh(rGeo, bandanaMat); ribbon1.position.set(-0.21, 0.15, -0.14); ribbon1.rotation.set(0.25, 0.4, -0.35);
            const ribbon2 = new THREE.Mesh(rGeo, bandanaMat); ribbon2.position.set(-0.18, 0.14, -0.17); ribbon2.scale.set(0.84, 0.82, 1); ribbon2.rotation.set(0.35, 0.1, -0.58);
            headGroup.add(hb1, hb2, ribbon1, ribbon2);
            for (let h = 0; h < 12; h++) {
                const a = (h/12)*Math.PI*2, inner = h%2 === 0;
                const tf = new THREE.Mesh(new THREE.ConeGeometry(inner?0.068:0.052, inner?0.25:0.19, 6), hairMat);
                tf.position.set(Math.cos(a)*(inner?0.095:0.145), inner?0.285:0.245, Math.sin(a)*(inner?0.095:0.145)-0.02);
                tf.rotation.set(Math.sin(a)*0.72-0.22, 0, -Math.cos(a)*0.72); headGroup.add(tf);
            }
            upperBody.add(headGroup);

            // 左右臂＋精雕手掌＋三環戰損缺口鬼頭大砍刀
            const leftArm = new THREE.Group(); leftArm.position.set(-0.56, 0.68, 0.02);
            const lBic = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.108, 0.38, 12), skinMat); lBic.position.set(-0.04, -0.18, 0.04); lBic.rotation.set(-0.22, 0, 0.18);
            const lElb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), ironMat); lElb.position.set(-0.075, -0.34, 0.09);
            const lBra = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.092, 0.34, 12), leatherMat); lBra.position.set(-0.095, -0.47, 0.19); lBra.rotation.set(-0.68, 0, 0.1);
            const lHand = createDetailedHand(-1, skinMat, wrapMat, 'fist'); lHand.position.set(-0.105, -0.61, 0.32); lHand.rotation.set(-0.4, 0.25, 0.1);
            leftArm.add(lBic, lElb, lBra, lHand); upperBody.add(leftArm);

            const rightArm = new THREE.Group(); rightArm.position.set(0.56, 0.68, 0.02);
            const rDel = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
            const rBic = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.108, 0.38, 12), skinMat); rBic.position.set(0.04, -0.18, 0.06); rBic.rotation.set(-0.35, 0, -0.14);
            const rBra = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.095, 0.34, 12), ironMat); rBra.position.set(0.085, -0.42, 0.24); rBra.rotation.set(-0.95, 0, -0.06);
            const rHand = createDetailedHand(1, skinMat, wrapMat, 'grip'); rHand.position.set(0.095, -0.54, 0.43); rHand.rotation.set(0.45, 0.18, -0.35);
            rightArm.add(rDel, rBic, rBra, rHand);

            const bladeShape = new THREE.Shape();
            bladeShape.moveTo(0,0); bladeShape.lineTo(0.125,0); bladeShape.lineTo(0.155,0.42); bladeShape.lineTo(0.105,0.47); bladeShape.lineTo(0.168,0.52);
            bladeShape.lineTo(0.205,0.88); bladeShape.lineTo(0.142,0.94); bladeShape.lineTo(0.22,1.01); bladeShape.lineTo(0.245,1.25); bladeShape.lineTo(0.19,1.31);
            bladeShape.lineTo(0.26,1.38); bladeShape.quadraticCurveTo(0.29,1.56,0.05,1.72); bladeShape.lineTo(-0.045,1.52); bladeShape.quadraticCurveTo(-0.015,0.8,-0.032,0); bladeShape.closePath();
            const sword = new THREE.Group(); sword.position.set(0.1, -0.54, 0.44); sword.rotation.set(0.55, 0.22, -0.32);
            const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }), bladeMat);
            blade.position.set(-0.06, 0.16, -0.016);
            const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1.15, 0.058), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.8 })); fuller.position.set(0.01, 0.82, 0);
            const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.44, 10), leatherMat); hilt.position.y = -0.06;
            const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.12), brassMat); guard.position.set(0.02, 0.16, 0);
            const pommel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.019, 8, 20), brassMat); pommel.position.y = -0.36;
            sword.add(blade, fuller, hilt, guard, pommel);
            const bladeRings = [];
            for (let r = 0; r < 3; r++) {
                const rp = new THREE.Group(); rp.position.set(-0.085, 0.96 + r*0.2, 0);
                const rm = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), brassMat); rm.position.x = -0.045;
                rp.add(rm); sword.add(rp); bladeRings.push(rp);
            }
            rightArm.add(sword); upperBody.add(rightArm);

            charGroup.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
            return { root, charGroup, upperBody, headGroup, leftArm, rightArm, capeMesh, capeBase, ribbon1, ribbon2, jadeGroup, jadeTassels, jadeLight, gourdGroup, bladeRings, bLight, flame, embers, hitMats: [skinMat, vestMat, ironMat, bladeMat], jumpTimer: 0, jumpDur: 0.4, action: { type: 'idle', timer: 0, duration: 0.28, dir: 1 } };
        }

function buildDaoistBoss3D(tex) {
            const root = new THREE.Group();
            const stoneMap = tex.stoneMap.clone(); stoneMap.repeat.set(3, 3); stoneMap.needsUpdate = true;
            const stoneMat = new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: tex.stoneBump, bumpScale: 0.03, color: 0x16241c, roughness: 0.92 });
            const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x07100b, roughness: 0.95 });
            const skinMat = new THREE.MeshStandardMaterial({ color: 0x7c9078, bumpMap: tex.skinBump, bumpScale: 0.01, roughness: 0.68 });
            const darkSkinMat = new THREE.MeshStandardMaterial({ color: 0x4b5c49, roughness: 0.78 });
            const robeMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, bumpMap: tex.clothBump, bumpScale: 0.018, color: 0x13261d, roughness: 0.86, side: THREE.DoubleSide });
            const trimMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.72, metalness: 0.2 });
            const blackClothMat = new THREE.MeshStandardMaterial({ map: tex.blackClothMap, bumpMap: tex.clothBump, bumpScale: 0.02, roughness: 0.92, side: THREE.DoubleSide });
            const talismanMat = new THREE.MeshStandardMaterial({ map: tex.talismanMap, roughness: 0.75, side: THREE.DoubleSide });
            const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3c4, roughness: 0.58 });
            const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c201e, roughness: 0.85 });
            const clawMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 1.2, roughness: 0.25 });

            // 亂葬崗雙層墳台 ＋ 邪陣環 ＋ 帶鎮屍符的雙殘碑 ＋ 散落白骨
            const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.86, 0.14, 16), stoneMat); dais1.position.y = -0.07; dais1.receiveShadow = true;
            const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.14, 0.14, 16), darkStoneMat); dais2.position.y = -0.21;
            const toxicRing = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.48, 48), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.3, side: THREE.DoubleSide }));
            toxicRing.rotation.x = -Math.PI/2; toxicRing.position.y = 0.005;
            root.add(dais1, dais2, toxicRing);
            for (const [x, z, ry, tz, h] of [[-1.28, -0.82, 0.52, 0.14, 0.92], [1.32, -0.78, -0.58, -0.12, 0.74]]) {
                const tb = new THREE.Group(); tb.position.set(x, 0, z); tb.rotation.set(0.08, ry, tz);
                const slab = new THREE.Mesh(new THREE.BoxGeometry(0.42, h, 0.12), stoneMat); slab.position.y = h*0.5; slab.castShadow = true;
                const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.12, 10, 1, false, 0, Math.PI), stoneMat); cap.rotation.set(Math.PI/2, 0, Math.PI/2); cap.position.y = h;
                const ts = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.3), talismanMat); ts.position.set(0.03, h*0.62, 0.064); ts.rotation.z = -0.1;
                tb.add(slab, cap, ts); root.add(tb);
            }
            // 地台邊緣散落枯骨與小頭骨
            const skullProp = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 1), boneMat); skullProp.position.set(0.95, 0.07, 0.85); skullProp.rotation.set(0.2, -0.6, 0.3); root.add(skullProp);
            const boneProp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6), boneMat); boneProp.position.set(-0.92, 0.02, 0.92); boneProp.rotation.set(Math.PI/2, 0, 0.65); root.add(boneProp);

            const ghostFlames = [];
            for (let g = 0; g < 3; g++) {
                const fg = new THREE.Group();
                fg.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 1), new THREE.MeshBasicMaterial({ color: 0xbef264 })));
                fg.add(new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.35 })));
                const fl = new THREE.PointLight(0x4ade80, 0.9, 2.8); fg.add(fl);
                root.add(fg);
                ghostFlames.push({ group: fg, light: fl, angle: (g*Math.PI*2)/3, rad: 1.08 + g*0.14, baseY: 1.15 + g*0.32 });
            }

            const charGroup = new THREE.Group(); root.add(charGroup);
            // Lathe 寬大道袍下擺＋布靴
            const skirt = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.56,0.02), new THREE.Vector2(0.47,0.32), new THREE.Vector2(0.39,0.64), new THREE.Vector2(0.33,0.92)], 16), robeMat);
            skirt.scale.set(1.02, 1, 0.86); charGroup.add(skirt);
            for (const s of [-1, 1]) {
                const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.3), darkStoneMat); boot.position.set(s*0.2, 0.055, 0.08); charGroup.add(boot);
            }

            const upperBody = new THREE.Group(); upperBody.position.y = 0.9; charGroup.add(upperBody);
            const torso = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.31,0), new THREE.Vector2(0.33,0.28), new THREE.Vector2(0.38,0.56), new THREE.Vector2(0.34,0.78)], 16), robeMat);
            torso.scale.set(1.04, 1, 0.74); upperBody.add(torso);
            // Y 字道袍交領與腰帶
            for (const s of [-1, 1]) {
                const col = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.05), trimMat); col.position.set(s*0.12, 0.52, 0.25); col.rotation.z = s*0.42; upperBody.add(col);
            }
            const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.36, 0.13, 16), trimMat); sash.position.y = 0.06; sash.scale.set(1.06, 1, 0.76); upperBody.add(sash);

            // 9 顆骷髏念珠＋3 張動態搖擺邪修符籙
            for (let b = 0; b < 9; b++) {
                const a = (b/8 - 0.5)*Math.PI*0.88;
                const bead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.044, 0), boneMat);
                bead.position.set(Math.sin(a)*0.26, 0.74 - Math.cos(a)*0.27, 0.24 + Math.cos(a)*0.06); upperBody.add(bead);
            }
            const talismans = [];
            for (let t = 0; t < 3; t++) {
                const tGeo = new THREE.PlaneGeometry(0.13, 0.34); tGeo.translate(0, -0.17, 0);
                const tm = new THREE.Mesh(tGeo, talismanMat); const ax = (t-1)*0.24;
                tm.position.set(ax, 0.04, 0.28 - Math.abs(ax)*0.12); tm.rotation.y = ax*0.6;
                upperBody.add(tm); talismans.push(tm);
            }

            // 劇情關鍵遺物：屠村當晚遺落的「殘破黑衣」（焦痕血漬＋撕裂下擺＋左肩束帶）
            const bcGeo = new THREE.PlaneGeometry(0.95, 1.38, 12, 14);
            const bcPos = bcGeo.attributes.position;
            const bcBase = new Float32Array(bcPos.array.length);
            for (let i = 0; i < bcPos.count; i++) {
                const vx = bcPos.getX(i), vy = bcPos.getY(i), t = (0.69 - vy)/1.38;
                const tear = t > 0.76 ? Math.sin(vx*26)*0.12 : 0;
                bcPos.setXYZ(i, vx*(0.62 + t*0.52), vy + tear, -t*0.18 - Math.cos(vx*3)*0.08*t);
            }
            bcBase.set(bcPos.array); bcGeo.computeVertexNormals();
            const bcMesh = new THREE.Mesh(bcGeo, blackClothMat); bcMesh.position.set(-0.16, 0.14, -0.26); bcMesh.rotation.y = 0.25;
            const shWrap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.048, 8, 16), blackClothMat); shWrap.position.set(-0.34, 0.74, 0.02); shWrap.rotation.set(0.3, 0.5, 0.45);
            upperBody.add(bcMesh, shWrap);

            // 陰邪枯槁頭雕（深眼窩＋發光鬼綠雙瞳＋鷹鉤鼻＋山羊鬍＋10縷長散髮＋道冠骨簪）
            const headGroup = new THREE.Group(); headGroup.position.set(0, 0.9, 0.06);
            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.18, 10), darkSkinMat); neck.position.y = -0.11;
            const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), skinMat); skull.scale.set(0.86, 1.12, 0.94); skull.position.y = 0.06;
            const gJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.075, 0.17, 10), skinMat); gJaw.position.set(0, -0.075, 0.03);
            headGroup.add(neck, skull, gJaw);
            for (const s of [-1, 1]) {
                const sock = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), darkSkinMat); sock.position.set(s*0.068, 0.068, 0.165); sock.scale.set(1.15, 0.72, 0.45);
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xa3e635 })); eye.position.set(s*0.068, 0.068, 0.185);
                const brw = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.018, 0.025), hairMat); brw.position.set(s*0.072, 0.105, 0.185); brw.rotation.z = s*0.28;
                headGroup.add(sock, eye, brw);
            }
            const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.095, 5), skinMat); nose.position.set(0, 0.03, 0.205); nose.rotation.x = 0.45;
            const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.24, 6), hairMat); goatee.position.set(0, -0.22, 0.115); goatee.rotation.x = Math.PI - 0.15;
            const topknot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), hairMat); topknot.position.set(0, 0.285, -0.02);
            const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.11, 8), trimMat); crown.position.set(0, 0.31, -0.02);
            const bonePin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.44, 6), boneMat); bonePin.position.set(0, 0.31, -0.02); bonePin.rotation.z = Math.PI/2 - 0.08;
            headGroup.add(nose, goatee, topknot, crown, bonePin);
            for (let h = 0; h < 10; h++) {
                const a = Math.PI*0.25 + (h/9)*Math.PI*1.5;
                const str = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.46, 5), hairMat);
                str.position.set(Math.cos(a)*0.175, 0.04, Math.sin(a)*0.16 - 0.02); str.rotation.x = Math.PI + 0.12; headGroup.add(str);
            }
            upperBody.add(headGroup);

            // 左右寬大道袖＋乾枯前臂＋五指發光劇毒屍爪
            const mkArm = (side) => {
                const a = new THREE.Group(); a.position.set(side*0.44, 0.68, 0.04);
                const sl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.165, 0.36, 10), robeMat); sl1.position.set(side*0.03, -0.16, 0.06); sl1.rotation.set(-0.38, 0, side*-0.14);
                const sl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.34, 10, 1, true), robeMat); sl2.position.set(side*0.06, -0.34, 0.22); sl2.rotation.set(-0.98, 0, side*-0.08);
                const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.3, 8), skinMat); fore.position.set(side*0.06, -0.36, 0.24); fore.rotation.set(-1.02, 0, side*-0.08);
                const clawH = createDetailedHand(side, skinMat, skinMat, 'claw', clawMat); clawH.position.set(side*0.07, -0.45, 0.42); clawH.rotation.set(-0.85, 0, side*-0.2);
                const hl = new THREE.PointLight(0x4ade80, 1.1, 2.2); hl.position.set(side*0.07, -0.45, 0.48);
                a.add(sl1, sl2, fore, clawH, hl); return a;
            };
            const leftArm = mkArm(-1), rightArm = mkArm(1);
            upperBody.add(leftArm, rightArm);

            charGroup.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
            return { root, charGroup, upperBody, headGroup, leftArm, rightArm, bcMesh, bcBase, talismans, ghostFlames, hitMats: [skinMat, robeMat, blackClothMat, boneMat], action: { type: 'idle', timer: 0, duration: 0.26, hand: 1 } };
        }

function buildWolfBoss3D(tex) {
            const root = new THREE.Group();
            const rockMat = new THREE.MeshStandardMaterial({ map: tex.stoneMap, bumpMap: tex.stoneBump, bumpScale: 0.036, color: 0x1a1015, roughness: 0.92 });
            const furMat = new THREE.MeshStandardMaterial({ color: 0x1d1016, bumpMap: tex.furBump, bumpScale: 0.026, roughness: 0.8 });
            const darkFurMat = new THREE.MeshStandardMaterial({ color: 0x0d060a, bumpMap: tex.furBump, bumpScale: 0.022, roughness: 0.86 });
            const silverFurMat = new THREE.MeshStandardMaterial({ color: 0x3b242e, bumpMap: tex.furBump, bumpScale: 0.02, roughness: 0.78 });
            const maneMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, emissive: 0x5c061d, emissiveIntensity: 0.55, bumpMap: tex.furBump, bumpScale: 0.02, roughness: 0.65 });
            const spineMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 1.05, roughness: 0.22 });
            const clawMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xe11d48, emissiveIntensity: 1.3, roughness: 0.18, metalness: 0.25 });
            const fangMat = new THREE.MeshStandardMaterial({ color: 0xfff5f5, roughness: 0.22, metalness: 0.1 });
            const ironMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, bumpMap: tex.steelBump, bumpScale: 0.022, color: 0x333640, roughness: 0.32, metalness: 0.9 });
            const brassMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, color: 0xb47b38, roughness: 0.3, metalness: 0.88 });

            // 輔助：將 ExtrudeGeometry 沿前向軸進行流線錐形收窄，雕出銳利狼吻與狼顎
            const makeTaperedExtrude = (shape, depth, maxLen, taperAmt) => {
                const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.022, bevelSegments: 2 });
                geo.translate(0, 0, -depth * 0.5);
                const pos = geo.attributes.position;
                for (let i = 0; i < pos.count; i++) {
                    const vx = pos.getX(i), vz = pos.getZ(i);
                    const t = Math.max(0, Math.min(1, vx / maxLen));
                    pos.setZ(i, vz * (1.06 - t * taperAmt));
                }
                geo.computeVertexNormals();
                return geo;
            };

            // 黑風林裂紋巨岩台 ＋ 嶙峋棘岩 ＋ 雙重血煞陣環 ＋ 8 團繞身黑霧狂暴氣息
            const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 2.08, 0.16, 14), rockMat); dais1.position.y = -0.08; dais1.receiveShadow = true;
            const bloodRing = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.59, 48), new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.36, side: THREE.DoubleSide }));
            bloodRing.rotation.x = -Math.PI / 2; bloodRing.position.y = 0.006;
            const innerRing = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.21, 32), new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.2, side: THREE.DoubleSide }));
            innerRing.rotation.x = -Math.PI / 2; innerRing.position.y = 0.006;
            root.add(dais1, bloodRing, innerRing);
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 + 0.32;
                const crag = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62 + (i % 2) * 0.34, 5), rockMat);
                crag.position.set(Math.cos(a) * 1.66, 0.22, Math.sin(a) * 1.66); crag.rotation.set(Math.sin(a) * 0.32, a, -Math.cos(a) * 0.32); crag.castShadow = true; root.add(crag);
            }
            const mistOrbs = [];
            for (let m = 0; m < 8; m++) {
                const og = new THREE.Group();
                og.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), new THREE.MeshBasicMaterial({ color: m % 2 ? 0x9f1239 : 0x16060c, transparent: true, opacity: 0.68 })));
                if (m % 2 === 0) og.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), new THREE.MeshBasicMaterial({ color: 0xf43f5e })));
                root.add(og);
                mistOrbs.push({ mesh: og, angle: (m * Math.PI * 2) / 8, rad: 1.2 + (m % 2) * 0.24, baseY: 0.74 + (m % 3) * 0.45 });
            }

            const charGroup = new THREE.Group(); root.add(charGroup);
            // 蓄勢待發的掠食者姿態：前胸高挺厚實、腰腹收束緊實、蓄力微伏
            const body = new THREE.Group(); body.position.set(0, 1.0, -0.06); charGroup.add(body);

            // 1. 強壯前胸肌廓、收束狼腰、矯健後臀與脊背血晶骨刺
            const chest = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), furMat);
            chest.scale.set(0.95, 0.96, 1.24); chest.position.set(0, 0.16, 0.26);
            const sternumFur = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.56, 7), maneMat);
            sternumFur.position.set(0, -0.14, 0.48); sternumFur.rotation.x = Math.PI + 0.32;
            const shoulderHump = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), darkFurMat);
            shoulderHump.scale.set(1.16, 0.86, 0.92); shoulderHump.position.set(0, 0.3, 0.28);
            const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.76, 14), furMat);
            waist.rotation.x = Math.PI / 2 - 0.1; waist.position.set(0, 0.06, -0.26);
            const rump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), furMat);
            rump.scale.set(0.92, 0.94, 1.15); rump.position.set(0, 0.02, -0.6);
            body.add(chest, sternumFur, shoulderHump, waist, rump);

            // 脊背 7 根銳利後掠血煞晶棘
            for (let sp = 0; sp < 7; sp++) {
                const h = 0.28 - Math.abs(sp - 1.5) * 0.03;
                const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.044, h, 5), spineMat);
                crystal.position.set(0, 0.5 - sp * 0.042, 0.38 - sp * 0.16);
                crystal.rotation.x = -0.68 - sp * 0.03;
                body.add(crystal);
            }

            // 2. 昂首粗壯狼頸 ＋ 碎裂玄鐵封妖項圈 ＋ 層疊後掠血狼狂鬃（芬里爾霸主輪廓）
            const neckGroup = new THREE.Group();
            neckGroup.position.set(0, 0.28, 0.48);
            const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.54, 12), furMat);
            neckMesh.position.set(0, 0.14, 0.14); neckMesh.rotation.x = 0.68;
            neckGroup.add(neckMesh);

            // 掙斷的古銅玄鐵封妖頸環（象徵掙脫封印的狂暴妖王）
            const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18), ironMat);
            collar.position.set(0, 0.08, 0.08); collar.rotation.set(Math.PI / 2 - 0.72, 0, 0);
            neckGroup.add(collar);
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2;
                const stud = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 5), brassMat);
                stud.position.set(Math.cos(a) * 0.34, 0.08 + Math.sin(a) * 0.22, 0.08 - Math.sin(a) * 0.24);
                stud.rotation.set(-Math.sin(a) * 0.8, 0, -Math.cos(a) * 1.1);
                neckGroup.add(stud);
            }

            // 32 簇雙層鋒利後掠血鬃（呈現銳利火焰狀後飛氣勢）
            for (let i = 0; i < 32; i++) {
                const ring = i < 16 ? 0 : 1;
                const a = ((i % 16) / 16) * Math.PI * 2 + ring * 0.18;
                const isTop = Math.sin(a) > -0.35;
                const len = (ring === 0 ? 0.54 : 0.44) * (isTop ? 1.15 : 0.78);
                const rad = ring === 0 ? 0.34 : 0.26;
                const spike = new THREE.Mesh(new THREE.ConeGeometry(ring === 0 ? 0.095 : 0.075, len, 5), (i % 3 === 0) ? darkFurMat : maneMat);
                spike.position.set(
                    Math.cos(a) * rad,
                    (ring === 0 ? 0.12 : 0.24) + Math.sin(a) * rad * 0.82,
                    (ring === 0 ? -0.02 : 0.14) - Math.abs(Math.cos(a)) * 0.08
                );
                spike.rotation.set(-1.12 + Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.85);
                neckGroup.add(spike);
            }
            body.add(neckGroup);

            // 3. 英雄級猛獸頭雕（尖銳楔形狼吻＋倒豎 V 字煞眉＋血紅細長狼瞳＋左眼戰鬥血疤）
            const headGroup = new THREE.Group();
            headGroup.position.set(0, 0.34, 0.34);

            const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), furMat);
            cranium.scale.set(1.06, 0.82, 1.18); cranium.position.set(0, 0.05, 0.02);
            const foreheadRidge = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 4), darkFurMat);
            foreheadRidge.rotation.set(Math.PI / 2 - 0.18, Math.PI / 4, 0); foreheadRidge.position.set(0, 0.14, 0.12);
            headGroup.add(cranium, foreheadRidge);

            const snoutShape = new THREE.Shape();
            snoutShape.moveTo(0, -0.055);
            snoutShape.lineTo(0.46, -0.042);
            snoutShape.lineTo(0.51, 0.015);
            snoutShape.lineTo(0.44, 0.068);
            snoutShape.lineTo(0.14, 0.118);
            snoutShape.lineTo(0, 0.14);
            snoutShape.closePath();
            const snoutGeo = makeTaperedExtrude(snoutShape, 0.24, 0.51, 0.62);
            const snoutMesh = new THREE.Mesh(snoutGeo, furMat);
            snoutMesh.rotation.y = -Math.PI / 2;
            snoutMesh.position.set(0, -0.01, 0.08);

            const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, 0.36), darkFurMat);
            noseBridge.position.set(0, 0.088, 0.34); noseBridge.rotation.x = 0.14;
            const noseTip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.048, 0), darkFurMat);
            noseTip.scale.set(1.1, 0.78, 0.9); noseTip.position.set(0, 0.028, 0.59);
            headGroup.add(snoutMesh, noseBridge, noseTip);

            const eyeScar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.18, 0.02), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
            eyeScar.position.set(0.132, 0.06, 0.245); eyeScar.rotation.set(0.2, 0.42, -0.35);
            headGroup.add(eyeScar);

            for (const s of [-1, 1]) {
                // 倒豎 V 字煞眉 (\/)
                const brow = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.048, 0.18), darkFurMat);
                brow.position.set(s * 0.118, 0.125, 0.185);
                brow.rotation.set(0.16, s * -0.28, s * 0.42);

                const browCrest = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 4), maneMat);
                browCrest.position.set(s * 0.185, 0.165, 0.12);
                browCrest.rotation.set(-0.75, 0, s * -0.62);

                // 深邃眼窩 ＋ 銳利上挑的發光血紅細長狼眼（白金熱核）
                const socket = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.046, 0.06), darkFurMat);
                socket.position.set(s * 0.12, 0.072, 0.215);
                socket.rotation.set(0.06, s * -0.38, s * 0.34);

                const eyeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.024, 0.022), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
                eyeGlow.position.set(s * 0.124, 0.072, 0.242);
                eyeGlow.rotation.set(0.06, s * -0.38, s * 0.36);

                const eyeCore = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.026), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
                eyeCore.position.set(s * 0.126, 0.072, 0.248);
                eyeCore.rotation.copy(eyeGlow.rotation);

                // 高聳銳利、威武後掠的長狼耳
                const earOut = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.42, 4), darkFurMat);
                earOut.scale.set(0.75, 1, 1.15);
                earOut.position.set(s * 0.155, 0.32, -0.06);
                earOut.rotation.set(-0.36, s * 0.28, s * -0.18);
                const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.3, 4), maneMat);
                earIn.position.set(s * 0.152, 0.3, -0.025);
                earIn.rotation.copy(earOut.rotation);

                // 三道如刀鋒般向後張揚的頰毛
                for (let ck = 0; ck < 3; ck++) {
                    const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.062 - ck * 0.008, 0.36 - ck * 0.04, 5), ck === 1 ? maneMat : silverFurMat);
                    ruff.position.set(s * (0.21 + ck * 0.015), 0.03 - ck * 0.065, 0.06 - ck * 0.05);
                    ruff.rotation.set(-0.88 - ck * 0.12, 0, s * (-1.18 - ck * 0.08));
                    headGroup.add(ruff);
                }

                // 兩根長劍齒上犬牙 ＋ 後排鋸齒側牙
                const mainFang = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.135, 5), fangMat);
                mainFang.position.set(s * 0.068, -0.095, 0.48); mainFang.rotation.set(Math.PI + 0.1, 0, s * -0.06);
                headGroup.add(brow, browCrest, socket, eyeGlow, eyeCore, earOut, earIn, mainFang);
                for (let f = 1; f <= 3; f++) {
                    const sf = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.065, 4), fangMat);
                    sf.position.set(s * (0.075 + f * 0.008), -0.072, 0.43 - f * 0.075); sf.rotation.x = Math.PI;
                    headGroup.add(sf);
                }
            }

            // 精雕可動下顎（尖銳下巴＋紅舌＋鋒利下犬牙＋下顎狂鬚）
            const jaw = new THREE.Group();
            jaw.position.set(0, -0.06, 0.1);
            const jawShape = new THREE.Shape();
            jawShape.moveTo(0, -0.065);
            jawShape.lineTo(0.39, -0.045);
            jawShape.lineTo(0.43, 0.015);
            jawShape.lineTo(0, 0.025);
            jawShape.closePath();
            const jawGeo = makeTaperedExtrude(jawShape, 0.18, 0.43, 0.56);
            const jawMesh = new THREE.Mesh(jawGeo, darkFurMat);
            jawMesh.rotation.y = -Math.PI / 2;
            const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.28), new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.35 }));
            tongue.position.set(0, 0.018, 0.2);
            const chinSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 5), maneMat);
            chinSpike.position.set(0, -0.07, 0.28); chinSpike.rotation.x = -1.75;
            jaw.add(jawMesh, tongue, chinSpike);
            for (const s of [-1, 1]) {
                const lf = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.105, 5), fangMat);
                lf.position.set(s * 0.054, 0.048, 0.35); lf.rotation.x = 0.12;
                const lf2 = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.055, 4), fangMat);
                lf2.position.set(s * 0.065, 0.036, 0.26);
                jaw.add(lf, lf2);
            }
            const eyeLight = new THREE.PointLight(0xff1e42, 1.15, 2.5);
            eyeLight.position.set(0, 0.06, 0.42);
            headGroup.add(jaw, eyeLight);
            neckGroup.add(headGroup);

            // 4. 趾行猛獸四肢（前肢強肌＋肘部利毛＋斷裂玄鐵鐐銬；後肢反曲狼膝飛節）
            const chainLinks = [];
            const buildFrontLeg = (side) => {
                const lg = new THREE.Group(); lg.position.set(side * 0.37, 0.02, 0.42);
                const sh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), furMat); sh.scale.set(0.9, 1.15, 1.1);
                const u = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.11, 0.48, 10), furMat);
                u.position.set(0, -0.22, -0.05); u.rotation.x = 0.26;
                const elbowTuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 5), maneMat);
                elbowTuft.position.set(side * 0.04, -0.44, -0.2); elbowTuft.rotation.x = -1.25;
                const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.082, 0.5, 10), darkFurMat);
                fore.position.set(0, -0.66, 0.02); fore.rotation.x = -0.14;
                const paw = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), darkFurMat);
                paw.scale.set(1.12, 0.56, 1.38); paw.position.set(0, -0.92, 0.12);

                const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 8, 14), ironMat);
                shackle.rotation.x = Math.PI / 2; shackle.position.set(0, -0.74, 0.04);
                const ch = new THREE.Group(); ch.position.set(side * 0.12, -0.74, 0.04);
                for (let k = 0; k < 3; k++) {
                    const lk = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 6, 10), ironMat);
                    lk.position.y = -0.04 - k * 0.055; lk.rotation.y = k % 2 ? Math.PI / 2 : 0; ch.add(lk);
                }
                chainLinks.push(ch);
                lg.add(sh, u, elbowTuft, fore, paw, shackle, ch);
                for (let c = -1.5; c <= 1.5; c += 1) {
                    const cl = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.19, 5), clawMat);
                    cl.position.set(c * 0.044, -0.92, 0.24); cl.rotation.x = Math.PI * 0.44; lg.add(cl);
                }
                return lg;
            };
            const buildBackLeg = (side) => {
                const lg = new THREE.Group(); lg.position.set(side * 0.34, 0.0, -0.58);
                const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), furMat);
                thigh.scale.set(0.84, 1.32, 1.12); thigh.position.set(0, -0.14, 0.04); thigh.rotation.x = -0.34;
                const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.44, 10), furMat);
                tibia.position.set(0, -0.44, -0.04); tibia.rotation.x = 0.56;
                const hockTuft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 5), maneMat);
                hockTuft.position.set(0, -0.6, -0.2); hockTuft.rotation.x = -1.1;
                const meta = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.34, 8), darkFurMat);
                meta.position.set(0, -0.76, -0.06); meta.rotation.x = -0.18;
                const paw = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), darkFurMat);
                paw.scale.set(1.06, 0.55, 1.32); paw.position.set(0, -0.92, 0.04);
                lg.add(thigh, tibia, hockTuft, meta, paw);
                for (let c = -1; c <= 1; c++) {
                    const cl = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.16, 5), clawMat);
                    cl.position.set(c * 0.044, -0.92, 0.15); cl.rotation.x = Math.PI * 0.44; lg.add(cl);
                }
                return lg;
            };
            const flLeg = buildFrontLeg(-1), frLeg = buildFrontLeg(1);
            const blLeg = buildBackLeg(-1), brLeg = buildBackLeg(1);
            body.add(flLeg, frLeg, blLeg, brLeg);

            // 5. 高揚 S 型火焰血鬃長尾
            const tail = new THREE.Group(); tail.position.set(0, 0.16, -0.82);
            const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.44, 8), furMat);
            t1.position.set(0, 0.18, -0.16); t1.rotation.x = -0.78;
            const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.78, 7), maneMat);
            t2.position.set(0, 0.44, -0.48); t2.rotation.x = -0.95;
            const t3 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 6), spineMat);
            t3.position.set(0, 0.62, -0.72); t3.rotation.x = -1.15;
            tail.add(t1, t2, t3); body.add(tail);

            // 6. 巨型半透明「3D 血狼法相」（銳利尖吻＋V 字煞眉＋血金裂瞳＋巨大三爪魔掌）
            const avMat = new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.44 });
            const avWire = new THREE.MeshBasicMaterial({ color: 0xffe4e6, transparent: true, opacity: 0.82, wireframe: true });
            const avClawMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 });
            const avatarGroup = new THREE.Group(); avatarGroup.visible = false;
            const avHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.84, 0), avMat); avHead.scale.set(1.06, 0.84, 1.24);
            const avHeadW = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), avWire); avHeadW.scale.set(1.06, 0.84, 1.24);
            const avSnout = new THREE.Mesh(snoutGeo, avMat); avSnout.scale.setScalar(2.75); avSnout.rotation.y = -Math.PI / 2; avSnout.position.set(0, -0.05, 0.25);
            const avSnoutW = new THREE.Mesh(snoutGeo, avWire); avSnoutW.scale.setScalar(2.8); avSnoutW.rotation.y = -Math.PI / 2; avSnoutW.position.set(0, -0.05, 0.25);
            avatarGroup.add(avHead, avHeadW, avSnout, avSnoutW);
            for (const s of [-1, 1]) {
                const avEar = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 4), avMat);
                avEar.position.set(s * 0.5, 0.96, -0.18); avEar.rotation.set(-0.32, s * 0.25, s * -0.18);
                const avEye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.085, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
                avEye.position.set(s * 0.4, 0.24, 0.86); avEye.rotation.set(0, s * -0.35, s * 0.36);
                const avFang = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 5), avClawMat);
                avFang.position.set(s * 0.24, -0.32, 1.24); avFang.rotation.x = Math.PI;
                const avPaw = new THREE.Group(); avPaw.position.set(s * 1.32, -0.82, 0.5);
                avPaw.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.36, 0.86), avMat), new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.88), avWire));
                for (let c = -1; c <= 1; c++) {
                    const ac = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.68, 5), avClawMat);
                    ac.position.set(c * 0.24, -0.22, 0.56); ac.rotation.x = Math.PI * 0.65; avPaw.add(ac);
                }
                avatarGroup.add(avEar, avEye, avFang, avPaw);
            }
            root.add(avatarGroup);

            charGroup.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
            return { root, charGroup, body, neckGroup, headGroup, jaw, flLeg, frLeg, tail, chainLinks, mistOrbs, avatarGroup, hitMats: [furMat, maneMat, clawMat], action: { type: 'idle', timer: 0, duration: 0.3, dir: 1 }, avatarTimer: 0, avatarDur: 0.95 };
        }

function buildGhostBoss3D(tex) {
            const root = new THREE.Group();
            const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stoneMap, bumpMap: tex.stoneBump, bumpScale: 0.03, color: 0x161124, roughness: 0.9 });
            const robeMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, bumpMap: tex.clothBump, bumpScale: 0.016, color: 0x1f1235, roughness: 0.78, side: THREE.DoubleSide });
            const capeMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, bumpMap: tex.clothBump, bumpScale: 0.018, color: 0x120921, roughness: 0.88, side: THREE.DoubleSide });
            const goldMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, color: 0xd97706, roughness: 0.28, metalness: 0.88 });
            const leatherMat = new THREE.MeshStandardMaterial({ map: tex.leatherMap, color: 0x2b1730, roughness: 0.62 });
            const bladeMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, color: 0xe9d5ff, emissive: 0x9333ea, emissiveIntensity: 0.6, roughness: 0.18, metalness: 0.92 });
            const woodMat = new THREE.MeshStandardMaterial({ map: tex.leatherMap, color: 0x3f271a, roughness: 0.85 });
            const scrollMat = new THREE.MeshStandardMaterial({ color: 0xe7d6b0, roughness: 0.82 });

            // 動態繪製 4 種戲劇能面貼圖（主面具＋怒/笑/哭三副懸浮替換面具）
            const makeMaskMat = (accent, style) => new THREE.MeshStandardMaterial({
                map: makeTex(128, (g, s) => {
                    g.fillStyle = '#f8fafc'; g.fillRect(0,0,s,s);
                    g.strokeStyle = accent; g.lineWidth = 4;
                    g.beginPath(); g.moveTo(64,14); g.lineTo(54,36); g.lineTo(74,36); g.closePath(); g.stroke();
                    // 眼眶塗裝
                    g.fillStyle = '#1e1b4b'; g.fillRect(28, 48, 24, 10); g.fillRect(76, 48, 24, 10);
                    g.strokeStyle = accent; g.lineWidth = 3;
                    g.beginPath();
                    if (style === 'smile') { g.arc(64, 82, 22, 0.15, Math.PI-0.15); }
                    else if (style === 'wrath') { g.moveTo(40,94); g.quadraticCurveTo(64,74,88,94); }
                    else { g.moveTo(44,88); g.lineTo(84,88); g.moveTo(38,62); g.lineTo(38,82); g.moveTo(90,62); g.lineTo(90,82); }
                    g.stroke();
                }),
                roughness: 0.3, emissive: 0x3b0764, emissiveIntensity: 0.22
            });
            const mainMaskMat = makeMaskMat('#9333ea', 'smile');

            // 地下黑市石台 ＋ 幽紫六角燈籠 ＋ 情報密箱與羊皮卷軸
            const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.88, 0.16, 16), stoneMat); dais.position.y = -0.08; dais.receiveShadow = true;
            const mRing = new THREE.Mesh(new THREE.RingGeometry(1.44, 1.49, 48), new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
            mRing.rotation.x = -Math.PI/2; mRing.position.y = 0.005;
            root.add(dais, mRing);

            const lanPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 1.62, 8), goldMat); lanPole.position.set(-1.32, 0.81, -0.78);
            const lanArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), goldMat); lanArm.position.set(-1.18, 1.58, -0.78);
            const lanBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 6), new THREE.MeshBasicMaterial({ color: 0xc084fc })); lanBody.position.set(-1.05, 1.42, -0.78);
            const lanCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.1, 6), goldMat); lanCap.position.set(-1.05, 1.58, -0.78);
            const lanLight = new THREE.PointLight(0xa855f7, 1.35, 4.8); lanLight.position.set(-1.05, 1.42, -0.65);
            root.add(lanPole, lanArm, lanBody, lanCap, lanLight);

            // 側後方黑市情報木箱與散落捲軸
            const crate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.36), woodMat); crate.position.set(1.22, 0.17, -0.76); crate.rotation.y = -0.4; crate.castShadow = true; root.add(crate);
            for (let sc = 0; sc < 3; sc++) {
                const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.28, 8), scrollMat);
                scr.position.set(1.18 + (sc-1)*0.08, 0.37, -0.74 + sc*0.03); scr.rotation.set(Math.PI/2, 0, 0.3 + sc*0.35); root.add(scr);
            }

            const charGroup = new THREE.Group(); root.add(charGroup);

            // === A. 千面鬼高精細本體 ===
            const ghostBody = new THREE.Group(); charGroup.add(ghostBody);
            const lowerRobe = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.54,0.02), new THREE.Vector2(0.44,0.34), new THREE.Vector2(0.36,0.65), new THREE.Vector2(0.32,0.92)], 16), robeMat);
            ghostBody.add(lowerRobe);
            const frontTabard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.03), capeMat); frontTabard.position.set(0, 0.48, 0.28);
            const tabGold = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.03, 0.036), goldMat); tabGold.position.set(0, 0.12, 0.285);
            ghostBody.add(frontTabard, tabGold);

            const upperBody = new THREE.Group(); upperBody.position.y = 0.9; ghostBody.add(upperBody);
            const torso = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.3,0), new THREE.Vector2(0.32,0.28), new THREE.Vector2(0.38,0.58), new THREE.Vector2(0.33,0.78)], 16), robeMat);
            torso.scale.set(1.04, 1, 0.72); upperBody.add(torso);
            const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.22, 12, 1, true, Math.PI*0.2, Math.PI*1.6), goldMat); collar.position.y = 0.74;
            const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.14, 16), leatherMat); sash.position.y = 0.06; sash.scale.set(1.06, 1, 0.76);
            upperBody.add(collar, sash);
            // 腰間百毒黑霧毒粉瓶
            for (let v = 0; v < 2; v++) {
                const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.11, 8), new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }));
                vial.position.set(-0.26 + v*0.09, 0.05, 0.26); upperBody.add(vial);
            }
            for (const s of [-1, 1]) {
                const sh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI*2, 0, Math.PI*0.52), goldMat);
                sh.position.set(s*0.42, 0.68, 0); sh.rotation.z = s*-0.28; upperBody.add(sh);
            }

            // 撕裂飄動暗紫披風
            const capeGeo = new THREE.PlaneGeometry(1.16, 1.5, 12, 14);
            const cPos = capeGeo.attributes.position;
            const capeBase = new Float32Array(cPos.array.length);
            for (let i = 0; i < cPos.count; i++) {
                const vx = cPos.getX(i), vy = cPos.getY(i), t = (0.75-vy)/1.5;
                cPos.setXYZ(i, vx*(0.65 + t*0.5), vy + (t>0.82 ? Math.sin(vx*24)*0.09 : 0), -t*0.18);
            }
            capeBase.set(cPos.array); capeGeo.computeVertexNormals();
            const capeMesh = new THREE.Mesh(capeGeo, capeMat); capeMesh.position.set(0, 0.08, -0.26); upperBody.add(capeMesh);

            // 深邃兜帽＋戲劇彩繪白玉鬼面具＋發光紫瞳
            const headGroup = new THREE.Group(); headGroup.position.set(0, 0.92, 0.02);
            const hood = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 14), capeMat); hood.scale.set(0.98, 1.1, 1.05);
            const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.022, 8, 20), goldMat); hoodRim.position.set(0, 0.02, 0.14);
            const mask = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14, -Math.PI*0.42, Math.PI*0.84, Math.PI*0.16, Math.PI*0.68), mainMaskMat);
            mask.position.set(0, 0.01, 0.1);
            headGroup.add(hood, hoodRim, mask);
            for (const s of [-1, 1]) {
                const eye = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 0.02), new THREE.MeshBasicMaterial({ color: 0xd8b4fe }));
                eye.position.set(s*0.062, 0.04, 0.275); eye.rotation.z = s*-0.22; headGroup.add(eye);
            }
            upperBody.add(headGroup);

            // 雙持精雕彎刃短匕 (ExtrudeGeometry)
            const dgrShape = new THREE.Shape();
            dgrShape.moveTo(0,0); dgrShape.lineTo(0.055,0); dgrShape.quadraticCurveTo(0.09,0.34,0.01,0.68); dgrShape.quadraticCurveTo(-0.03,0.32,-0.01,0); dgrShape.closePath();
            const dgrGeo = new THREE.ExtrudeGeometry(dgrShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 });
            const mkArm = (side) => {
                const a = new THREE.Group(); a.position.set(side*0.44, 0.66, 0.04);
                const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.145, 0.54, 10), robeMat); sl.position.set(side*0.04, -0.25, 0.12); sl.rotation.x = -0.55;
                const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 14), goldMat); cuff.position.set(side*0.06, -0.42, 0.25); cuff.rotation.x = Math.PI/2 - 0.55;
                const hand = createDetailedHand(side, leatherMat, leatherMat, 'grip'); hand.position.set(side*0.06, -0.46, 0.34);
                const dagger = new THREE.Group(); dagger.position.set(side*0.06, -0.46, 0.36); dagger.rotation.set(Math.PI*0.45, 0, side*0.18);
                const bl = new THREE.Mesh(dgrGeo, bladeMat); bl.position.set(-0.02, 0.08, -0.008);
                const gd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.04), goldMat); gd.position.y = 0.08;
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 12), goldMat); ring.position.y = -0.14;
                dagger.add(bl, gd, ring); a.add(sl, cuff, hand, dagger); return a;
            };
            const leftArm = mkArm(-1), rightArm = mkArm(1);
            upperBody.add(leftArm, rightArm);

            // 身後 3 副彩繪替換面具（怒、笑、哭三種不同表情）
            const maskStyles = [makeMaskMat('#ef4444','wrath'), makeMaskMat('#f59e0b','smile'), makeMaskMat('#38bdf8','cry')];
            const floatingMasks = [];
            for (let m = 0; m < 3; m++) {
                const mg = new THREE.Group();
                mg.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12, -Math.PI*0.42, Math.PI*0.84, Math.PI*0.18, Math.PI*0.66), maskStyles[m]));
                ghostBody.add(mg);
                floatingMasks.push({ group: mg, angle: (m*Math.PI*2)/3, rad: 0.9, baseY: 1.48 + (m%2)*0.22 });
            }

            // === B. 精細「一般民眾」偽裝模型（編織斗笠＋粗布短褐＋綁腿草鞋＋背簍包袱） ===
            const civilianBody = new THREE.Group(); civilianBody.visible = false; charGroup.add(civilianBody);
            const civCloth = new THREE.MeshStandardMaterial({ map: tex.clothMap, color: 0x8c8275, roughness: 0.92 });
            const civPants = new THREE.MeshStandardMaterial({ map: tex.clothMap, color: 0x4b4640, roughness: 0.92 });
            const civSkin = new THREE.MeshStandardMaterial({ color: 0xd6a481, roughness: 0.68 });
            const strawMat = new THREE.MeshStandardMaterial({ map: tex.strawMap, roughness: 0.88, side: THREE.DoubleSide });
            for (const s of [-1, 1]) {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.088, 0.8, 10), civPants); leg.position.set(s*0.18, 0.42, 0);
                const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), woodMat); shoe.position.set(s*0.18, 0.04, 0.05);
                civilianBody.add(leg, shoe);
            }
            const cUpper = new THREE.Group(); cUpper.position.y = 0.84; civilianBody.add(cUpper);
            const cTorso = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.28,0), new THREE.Vector2(0.3,0.36), new THREE.Vector2(0.32,0.72)], 14), civCloth);
            const cBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.3, 0.1, 14), woodMat); cBelt.position.y = 0.14;
            const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), civSkin); cHead.position.y = 0.86;
            const hat = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.24, 18, 1, true), strawMat); hat.position.y = 1.04;
            const hatTop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), strawMat); hatTop.position.y = 1.16;
            // 背後竹編商販背簍
            const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.48, 12), strawMat); basket.position.set(0, 0.44, -0.32); basket.rotation.x = 0.12;
            const bundle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), civPants); bundle.position.set(0, 0.68, -0.34);
            cUpper.add(cTorso, cBelt, cHead, hat, hatTop, basket, bundle);
            for (const s of [-1, 1]) {
                const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.07, 0.56, 8), civCloth); arm.position.set(s*0.37, 0.42, 0); arm.rotation.z = s*-0.16;
                const cEye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), new THREE.MeshBasicMaterial({ color: 0x1c1917 })); cEye.position.set(s*0.06, 0.88, 0.175);
                cUpper.add(arm, cEye);
            }

            charGroup.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
            return { root, charGroup, ghostBody, civilianBody, cUpper, upperBody, headGroup, leftArm, rightArm, capeMesh, capeBase, floatingMasks, lanLight, hitMats: [robeMat, mainMaskMat, bladeMat], isDisguised: false, disguiseTimer: 0, blinkTimer: 0, blinkDur: 0.34, blinkOffsetX: 0, blinkDir: 1, action: { type: 'idle', timer: 0, duration: 0.26, dir: 1 } };
        }

function buildWidowBoss3D(tex) {
            const root = new THREE.Group();
            const obsidianMat = new THREE.MeshStandardMaterial({ map: tex.stoneMap, bumpMap: tex.stoneBump, bumpScale: 0.032, color: 0x180a1c, roughness: 0.86, metalness: 0.18 });
            const robeMat = new THREE.MeshStandardMaterial({ map: tex.spiderSilkMap, bumpMap: tex.clothBump, bumpScale: 0.015, roughness: 0.68, side: THREE.DoubleSide });
            const silkMat = new THREE.MeshStandardMaterial({ map: tex.clothMap, color: 0x86198f, roughness: 0.58, side: THREE.DoubleSide });
            const veilMat = new THREE.MeshStandardMaterial({ color: 0x701a75, transparent: true, opacity: 0.78, roughness: 0.5, side: THREE.DoubleSide });
            const skinMat = new THREE.MeshStandardMaterial({ color: 0xd8b4a6, bumpMap: tex.skinBump, bumpScale: 0.006, roughness: 0.5 });
            const goldMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, color: 0xf59e0b, roughness: 0.26, metalness: 0.9 });
            const spiderLegMat = new THREE.MeshStandardMaterial({ map: tex.steelMap, bumpMap: tex.steelBump, bumpScale: 0.02, color: 0x1f0a24, emissive: 0x9d174d, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.9 });
            const venomMat = new THREE.MeshStandardMaterial({ color: 0xd946ef, emissive: 0xa21caf, emissiveIntensity: 1.25, roughness: 0.2 });
            const spiritMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.45, roughness: 0.1, metalness: 0.32, transparent: true, opacity: 0.92 });
            const hairMat = new THREE.MeshStandardMaterial({ color: 0x110814, roughness: 0.72 });

            // 百毒門黑曜石雙層祭壇 ＋ 雙重毒紫陣環
            const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.9, 0.14, 16), obsidianMat); dais1.position.y = -0.07; dais1.receiveShadow = true;
            const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.16, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0x0d0410, roughness: 0.92 })); dais2.position.y = -0.21;
            const rune1 = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.48, 48), new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0.36, side: THREE.DoubleSide }));
            rune1.rotation.x = -Math.PI/2; rune1.position.y = 0.006;
            const rune2 = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.15, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
            rune2.rotation.x = -Math.PI/2; rune2.position.y = 0.006;
            root.add(dais1, dais2, rune1, rune2);

            // 側後方精雕「三足獸耳百毒煉毒藥鼎」＋ 上升毒氣泡
            const cauldron = new THREE.Group(); cauldron.position.set(-1.28, 0, -0.82);
            const pot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), obsidianMat); pot.position.y = 0.38; pot.scale.set(1.08, 0.88, 1.08);
            const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.044, 8, 18), goldMat); potRim.rotation.x = Math.PI/2; potRim.position.y = 0.6;
            for (let l = 0; l < 3; l++) {
                const a = (l/3)*Math.PI*2;
                const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.34, 8), goldMat);
                cLeg.position.set(Math.cos(a)*0.22, 0.16, Math.sin(a)*0.22); cauldron.add(cLeg);
            }
            for (const s of [-1, 1]) {
                const ear = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12), goldMat); ear.position.set(s*0.32, 0.52, 0); cauldron.add(ear);
            }
            const brew = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16), new THREE.MeshBasicMaterial({ color: 0xa3e635 })); brew.position.y = 0.58;
            const brewLight = new THREE.PointLight(0xd946ef, 1.35, 4.8); brewLight.position.set(0, 0.84, 0.12);
            cauldron.add(pot, potRim, brew, brewLight); root.add(cauldron);
            const brewBubbles = [];
            for (let b = 0; b < 6; b++) {
                const bm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), new THREE.MeshBasicMaterial({ color: b%2 ? 0xa3e635 : 0xf0abfc, transparent: true, opacity: 0.78 }));
                root.add(bm); brewBubbles.push({ mesh: bm, phase: Math.random()*6.28, speed: 0.5+Math.random()*0.5, rad: 0.06+Math.random()*0.12 });
            }

            // 劇情線索：「仙門制式靈石」（六稜晶體＋內部純白靈核＋雙層交錯金道環＋4枚繞飛晶屑）
            const spiritStoneGroup = new THREE.Group(); spiritStoneGroup.position.set(1.12, 1.62, -0.18);
            const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), spiritMat); crystal.scale.set(0.72, 1.55, 0.72);
            const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })); innerCore.scale.set(0.6, 1.4, 0.6);
            const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.014, 8, 28), goldMat);
            const haloRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.01, 6, 24), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65 }));
            const spiritLight = new THREE.PointLight(0x38bdf8, 1.65, 4.5);
            spiritStoneGroup.add(crystal, innerCore, haloRing, haloRing2, spiritLight);
            for (let s = 0; s < 4; s++) {
                const a = (s*Math.PI)/2;
                const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), spiritMat); sh.position.set(Math.cos(a)*0.36, Math.sin(a)*0.12, Math.sin(a)*0.36); haloRing.add(sh);
            }
            root.add(spiritStoneGroup);

            const charGroup = new THREE.Group(); root.add(charGroup);
            // 高衩蛛網紋毒袍＋修長戰靴腿
            const skirt = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.56,0.02), new THREE.Vector2(0.44,0.34), new THREE.Vector2(0.32,0.68), new THREE.Vector2(0.24,0.94)], 18, 0.36, Math.PI*1.64), robeMat);
            charGroup.add(skirt);
            for (const s of [-1, 1]) {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.062, 0.86, 10), obsidianMat); leg.position.set(s*0.14, 0.43, 0.04);
                const heel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.24), goldMat); heel.position.set(s*0.14, 0.045, 0.08);
                charGroup.add(leg, heel);
            }

            const upperBody = new THREE.Group(); upperBody.position.y = 0.92; charGroup.add(upperBody);
            const waist = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.21,0), new THREE.Vector2(0.19,0.22), new THREE.Vector2(0.28,0.52), new THREE.Vector2(0.24,0.74)], 16), robeMat);
            waist.scale.set(1.04, 1, 0.72);
            const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.215, 0.26, 14), goldMat); corset.position.y = 0.16; corset.scale.set(1.06, 1, 0.76);
            const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), venomMat); gem.position.set(0, 0.16, 0.21);
            const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.22, 0.3, 14, 1, true, Math.PI*0.16, Math.PI*1.68), silkMat); collar.position.y = 0.76;
            const colRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.014, 6, 18, Math.PI*1.68), goldMat); colRim.rotation.set(Math.PI/2, 0, Math.PI*0.16); colRim.position.y = 0.91;
            upperBody.add(waist, corset, gem, collar, colRim);

            // 動態飄逸毒紗披帛
            const sashGeo = new THREE.PlaneGeometry(1.02, 1.5, 12, 14);
            const sPos = sashGeo.attributes.position;
            const sashBase = new Float32Array(sPos.array.length);
            for (let i = 0; i < sPos.count; i++) {
                const vx = sPos.getX(i), vy = sPos.getY(i), t = (0.75-vy)/1.5;
                sPos.setXYZ(i, vx*(0.68 + t*0.48), vy, -t*0.16);
            }
            sashBase.set(sPos.array); sashGeo.computeVertexNormals();
            const sashMesh = new THREE.Mesh(sashGeo, silkMat); sashMesh.position.set(0, 0.08, -0.25); upperBody.add(sashMesh);

            // 背部蜘蛛甲殼底座 ＋ 4 根三段式關節金屬毒蛛骨刃
            const backPack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), spiderLegMat); backPack.position.set(0, 0.52, -0.22); backPack.scale.set(1.0, 1.25, 0.65); upperBody.add(backPack);
            const spiderLegs = [];
            for (let i = 0; i < 4; i++) {
                const side = i < 2 ? -1 : 1, upper = i % 2 === 0;
                const legPivot = new THREE.Group(); legPivot.position.set(side*0.2, upper ? 0.64 : 0.42, -0.22);
                const joint1 = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), goldMat);
                const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.78, 8), spiderLegMat);
                seg1.position.set(side*0.35, upper ? 0.24 : 0.06, -0.14); seg1.rotation.set(-0.3, 0, side*(upper ? -0.95 : -1.35));
                const joint2 = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), goldMat);
                joint2.position.set(side*0.66, upper ? 0.44 : 0.14, -0.26);
                const seg2 = new THREE.Mesh(new THREE.ConeGeometry(0.038, 1.02, 6), spiderLegMat);
                seg2.position.set(side*0.78, upper ? -0.06 : -0.38, 0.1); seg2.rotation.set(0.48, 0, side*(upper ? 2.55 : 2.75));
                const tipGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), venomMat);
                tipGlow.position.set(side*0.92, upper ? -0.48 : -0.82, 0.28);
                legPivot.add(joint1, seg1, joint2, seg2, tipGlow); upperBody.add(legPivot);
                spiderLegs.push({ pivot: legPivot, side, upper });
            }

            // 妖豔頭雕（精緻瓜子臉＋半透鑲金面紗＋發光鳳眼＋高盤髮髻＋金蛛冠＋6支金步搖）
            const headGroup = new THREE.Group(); headGroup.position.set(0, 0.88, 0.02);
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), skinMat); head.scale.set(0.86, 1.06, 0.94);
            const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.142, 0.15, 14, 1, true, -Math.PI*0.44, Math.PI*0.88), veilMat); veil.position.set(0, -0.06, 0.02);
            const veilRim = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.008, 6, 16, Math.PI*0.88), goldMat); veilRim.rotation.set(Math.PI/2, 0, -Math.PI*0.44 + Math.PI/2); veilRim.position.set(0, 0.012, 0.02);
            headGroup.add(head, veil, veilRim);
            for (const s of [-1, 1]) {
                const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.02), new THREE.MeshBasicMaterial({ color: 0xf0abfc })); eye.position.set(s*0.06, 0.036, 0.174); eye.rotation.z = s*-0.22;
                const brow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.01, 0.015), hairMat); brow.position.set(s*0.064, 0.068, 0.174); brow.rotation.z = s*-0.16;
                headGroup.add(eye, brow);
            }
            const hairMain = new THREE.Mesh(new THREE.SphereGeometry(0.192, 14, 12, 0, Math.PI*2, 0, Math.PI*0.58), hairMat); hairMain.position.set(0, 0.03, -0.02);
            const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hairMat); hairBun.position.set(0, 0.18, -0.08);
            const crown = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 6, 16, Math.PI), goldMat); crown.position.set(0, 0.165, 0.06);
            const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), venomMat); crownGem.position.set(0, 0.21, 0.14);
            headGroup.add(hairMain, hairBun, crown, crownGem);
            for (let p = -2; p <= 2; p++) {
                if (p === 0) continue;
                const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.38, 6), goldMat);
                pin.position.set(p*0.085, 0.24 - Math.abs(p)*0.02, -0.06); pin.rotation.z = p*-0.36;
                const bead = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), venomMat); bead.position.y = 0.19; pin.add(bead);
                headGroup.add(pin);
            }
            upperBody.add(headGroup);

            // 修長雙臂＋金絲護腕＋五指纖長發光毒甲刃套
            const mkArm = (side) => {
                const a = new THREE.Group(); a.position.set(side*0.34, 0.64, 0.02);
                const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.125, 0.52, 10), robeMat); sl.position.set(side*0.06, -0.24, 0.1); sl.rotation.x = -0.5;
                const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 6, 14), goldMat); cuff.position.set(side*0.08, -0.4, 0.22); cuff.rotation.x = Math.PI/2 - 0.5;
                const clawH = createDetailedHand(side, skinMat, skinMat, 'claw', venomMat); clawH.position.set(side*0.09, -0.45, 0.34); clawH.rotation.set(-0.8, 0, side*-0.15);
                a.add(sl, cuff, clawH); return a;
            };
            const leftArm = mkArm(-1), rightArm = mkArm(1);
            upperBody.add(leftArm, rightArm);

            charGroup.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
            return { root, charGroup, upperBody, headGroup, leftArm, rightArm, sashMesh, sashBase, spiderLegs, spiritStoneGroup, crystal, haloRing, haloRing2, spiritLight, brewLight, brewBubbles, hitMats: [robeMat, silkMat, spiderLegMat], ultTimer: 0, ultDur: 0.92, action: { type: 'idle', timer: 0, duration: 0.3, dir: 1 } };
        }

function createStarterBoss3D(bossId, sharedTex = createSharedPBR()) {
    const builders = {
        scar: buildScarBoss3D,
        daoist: buildDaoistBoss3D,
        wolf: buildWolfBoss3D,
        ghost: buildGhostBoss3D,
        widow: buildWidowBoss3D
    };
    const fn = builders[bossId];
    return fn ? fn(sharedTex) : null;
}

  let _cachedPBR = null;
  function getSharedPBR() {
    if (!_cachedPBR) _cachedPBR = createSharedPBR();
    return _cachedPBR;
  }

  global.Boss3DModels = {
    makeTex,
    createSharedPBR,
    getSharedPBR,
    createDetailedHand,
    buildScarBoss3D,
    buildDaoistBoss3D,
    buildWolfBoss3D,
    buildGhostBoss3D,
    buildWidowBoss3D,
    createStarterBoss3D
  };
})(window);
