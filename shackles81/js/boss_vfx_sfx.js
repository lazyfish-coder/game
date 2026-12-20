(function (global) {
  'use strict';

/**
 * 新手村五大 Boss 完整整合模組 (UnifiedBossVFX + UnifiedBossSFX)
 * 01 刀疤劉 / 02 腐屍道人 / 03 血狼王 / 04 千面鬼(悟空瞬身) / 05 毒寡婦(仙門靈石)
 */
class UnifiedBossVFX {
            constructor(maxParticles = 500) {
                this.maxParticles = maxParticles;
                this.slashes = []; this.jumps = []; this.slams = []; this.thrusts = [];
                this.punches = []; this.poisonFields = []; this.blasts = [];
                this.claws = []; this.howls = []; this.bites = []; this.avatarSlams = [];
                this.blinks = []; this.disguises = []; this.cracks = [];
                this.webs = []; this.needles = []; this.spiritDets = [];
                this.particles = [];

                this.hitstopTimer = 0; this.impactFrameTimer = 0; this.impactColor = '#ffffff';
                this.shakeTimer = 0; this.shakeDuration = 0.14; this.shakeXPower = 0; this.shakeYPower = 0;

                this.glowCache = new Map(); this.cloudCache = new Map();
                this.baseGlow = this._bakeSprite(64, false);
                this.baseCloud = this._bakeSprite(64, true);
            }

            _bakeSprite(size, isCloud) {
                const c = document.createElement('canvas'); c.width = c.height = size;
                const g = c.getContext('2d'), h = size*0.5;
                const gr = g.createRadialGradient(h, h, 0, h, h, h);
                if (isCloud) {
                    gr.addColorStop(0, 'rgba(255,255,255,0.88)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.52)');
                    gr.addColorStop(0.78, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
                } else {
                    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.28, 'rgba(255,255,255,0.65)');
                    gr.addColorStop(0.62, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
                }
                g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
            }

            getSprite(color, isCloud = false) {
                const cache = isCloud ? this.cloudCache : this.glowCache;
                if (cache.has(color)) return cache.get(color);
                const c = document.createElement('canvas'); c.width = c.height = 64;
                const g = c.getContext('2d');
                g.drawImage(isCloud ? this.baseCloud : this.baseGlow, 0, 0);
                g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, 64, 64);
                cache.set(color, c); return c;
            }

            _drawSpr(ctx, x, y, r, color, alpha, isCloud = false) {
                if (r <= 1 || alpha <= 0.01) return;
                ctx.globalAlpha = alpha;
                ctx.drawImage(this.getSprite(color, isCloud), x - r, y - r, r * 2, r * 2);
            }

            _pushPt(pt) {
                if (this.particles.length >= this.maxParticles) this.particles.shift();
                this.particles.push(pt);
            }

            clearAll() {
                this.slashes = []; this.jumps = []; this.slams = []; this.thrusts = [];
                this.punches = []; this.poisonFields = []; this.blasts = [];
                this.claws = []; this.howls = []; this.bites = []; this.avatarSlams = [];
                this.blinks = []; this.disguises = []; this.cracks = [];
                this.webs = []; this.needles = []; this.spiritDets = []; this.particles = [];
            }
            // --- BOSS 4: 千面鬼（悟空式瞬間移動強化版） ---
            spawnBlink(x1, y1, x2, y2, opts) {
                if (this.blinks.length >= 8) this.blinks.shift();
                const slices = [];
                for (let i = 0; i < 15; i++) {
                    const frac = i / 14 - 0.5;
                    const bodyProfile = Math.cos(frac * Math.PI * 0.92);
                    slices.push({
                        yOff: frac * 116,
                        w: bodyProfile * 48 + 14,
                        h: 1.8 + Math.random() * 3.4,
                        dir: i % 2 === 0 ? 1 : -1,
                        speed: 0.8 + Math.random() * 0.75
                    });
                }
                this.blinks.push({ x1, y1, x2, y2, slices, coreColor: opts.coreColor, color: opts.color, age: 0, duration: 0.32 });

                for (let i = 0; i < 24; i++) {
                    const atEnd = i >= 12;
                    const ox = atEnd ? x2 : x1, oy = (atEnd ? y2 : y1) - 18;
                    const a = (Math.PI * 2 * (i % 12)) / 12 + (Math.random() - 0.5) * 0.2;
                    const spd = 250 + Math.random() * 290;
                    this._pushPt({
                        type: 'spark', x: ox, y: oy,
                        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.42,
                        drag: 0.025, width: 1.4 + Math.random() * 1.4,
                        color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#fef08a' : opts.coreColor),
                        age: 0, life: 0.16 + Math.random() * 0.07
                    });
                }
                if (opts.hitstop) this.hitstopTimer = 0.016;
                this.shakeDuration = 0.08; this.shakeTimer = 0.08; this.shakeXPower = 4.8; this.shakeYPower = 1.6;
            }

            spawnDisguise(x, y, opts) {
                if (this.disguises.length >= 4) this.disguises.shift();
                this.disguises.push({ x, y, coreColor: opts.coreColor, color: opts.color, toCivilian: opts.toCivilian, age: 0, duration: 0.68 });
                for (let i = 0; i < 16; i++) {
                    const a = (Math.PI*2*i)/16, spd = 95 + Math.random()*135;
                    this._pushPt({ type: 'miasma', x, y: y - 10, vx: Math.cos(a)*spd, vy: Math.sin(a)*spd*0.6 - 30, drag: 0.16, size: 28+Math.random()*20, color: i%2 ? opts.color : opts.coreColor, darkColor: '#130722', age: 0, life: 0.72 });
                }
                if (opts.impactFrame) { this.impactFrameTimer = 0.024; this.impactColor = '#f5d0fe'; }
                this.shakeDuration = 0.11; this.shakeTimer = 0.11; this.shakeXPower = 3.5; this.shakeYPower = 3.5;
            }

            // --- BOSS 5: 毒寡婦（百毒門外門執事） ---
            spawnSpiderWeb(x, y, opts) {
                if (this.webs.length >= 5) this.webs.shift();
                this.webs.push({ x, y, maxR: opts.radius, spokes: 8, rings: 4, coreColor: opts.coreColor, color: opts.color, rot: Math.random() * 0.5, age: 0, duration: 0.92 });
                for (let i = 0; i < 22; i++) {
                    const a = (Math.PI * 2 * i) / 22 + Math.random() * 0.2, spd = 160 + Math.random() * 260;
                    this._pushPt({ type: i % 2 ? 'venom' : 'spark', x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.72, drag: i % 2 ? 0.2 : 0.04, size: 3.2, width: 1.6, color: i % 3 === 0 ? '#a3e635' : (i % 2 ? opts.color : opts.coreColor), age: 0, life: 0.34 });
                }
                if (opts.hitstop) this.hitstopTimer = 0.032;
                this.shakeDuration = 0.13; this.shakeTimer = 0.13; this.shakeXPower = 5.5; this.shakeYPower = 4.5;
            }

            spawnVenomNeedles(x, y, baseAngle, opts) {
                const count = opts.count ?? 13;
                const spread = 0.92;
                for (let i = 0; i < count; i++) {
                    const frac = count === 1 ? 0 : (i / (count - 1) - 0.5);
                    const ang = baseAngle + frac * spread + (Math.random() - 0.5) * 0.04;
                    const spd = 680 + Math.random() * 240;
                    this.needles.push({
                        x: x + Math.cos(ang) * 14, y: y + Math.sin(ang) * 14,
                        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                        angle: ang, len: 38 + Math.random() * 24,
                        coreColor: opts.coreColor, color: i % 3 === 0 ? '#a3e635' : opts.color,
                        age: 0, duration: 0.42
                    });
                }
                for (let i = 0; i < 16; i++) {
                    const a = baseAngle + (Math.random() - 0.5) * spread, spd = 220 + Math.random() * 340;
                    this._pushPt({ type: 'spark', x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, drag: 0.04, width: 1.5, color: i % 2 ? opts.coreColor : opts.color, age: 0, life: 0.22 });
                }
                this.shakeDuration = 0.1; this.shakeTimer = 0.1; this.shakeXPower = 4.5; this.shakeYPower = 3.0;
            }

            spawnSpiritDetonation(x, y, opts) {
                if (this.spiritDets.length >= 4) this.spiritDets.shift();
                this.spiritDets.push({ x, y, maxR: opts.maxRadius, coreColor: opts.coreColor, color: opts.color, age: 0, duration: 0.95 });
                this._spawnCracks(x, y, opts.maxRadius, 0.44, '#38bdf8');
                for (let i = 0; i < 32; i++) {
                    const a = (Math.PI * 2 * i) / 32 + Math.random() * 0.15, spd = 150 + Math.random() * 280;
                    const isMist = i % 2 === 0;
                    this._pushPt({
                        type: isMist ? 'miasma' : 'spark',
                        x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 8,
                        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.44 - (isMist ? 36 : 130),
                        drag: isMist ? 0.15 : 0.04, size: 32, width: 2.2,
                        color: i % 3 === 0 ? '#38bdf8' : (i % 3 === 1 ? opts.color : '#fef08a'),
                        darkColor: '#100414', age: 0, life: isMist ? 0.95 : 0.38
                    });
                }
                if (opts.impactFrame) { this.impactFrameTimer = 0.042; this.impactColor = '#bae6fd'; }
                if (opts.hitstop) this.hitstopTimer = 0.056;
                this.shakeDuration = 0.3; this.shakeTimer = 0.3; this.shakeXPower = 7; this.shakeYPower = 12;
            }

            // --- BOSS 1: 刀疤劉 ---
            spawnSlash(x, y, angle, opts) {
                if (this.slashes.length >= 14) this.slashes.shift();
                const dir = opts.clockwise ? 1 : -1;
                const span = Math.PI * 0.92;
                const spd = opts.speed ?? 1.0;
                this.slashes.push({
                    x, y, midAngle: angle, radius: opts.radius, sx: 1.18, sy: 0.78,
                    startAngle: -span * 0.5 * dir, endAngle: span * 0.5 * dir, dir,
                    coreColor: opts.coreColor, color: opts.color,
                    age: 0, duration: 0.28 / spd
                });
                for (let i = 0; i < 16; i++) {
                    const a = angle + (Math.random() - 0.5) * 1.4, pSpd = (240 + Math.random() * 340) * spd;
                    this._pushPt({
                        type: 'spark',
                        x: x + Math.cos(a) * opts.radius * 0.85,
                        y: y + Math.sin(a) * opts.radius * 0.65,
                        vx: Math.cos(a + Math.PI * 0.5 * dir) * pSpd,
                        vy: Math.sin(a + Math.PI * 0.5 * dir) * pSpd,
                        drag: 0.04, width: 1.5,
                        color: i % 2 ? opts.color : opts.coreColor,
                        age: 0, life: 0.22
                    });
                }
                if (opts.hitstop) this.hitstopTimer = 0.036;
                this.shakeDuration = 0.12; this.shakeTimer = 0.12; this.shakeXPower = 6; this.shakeYPower = 4;
            }

            spawnJumpSlam(x, y, opts) {
                this.jumps.push({ x, y, age: 0, duration: 0.4, opts });
            }

            _triggerSlam(x, y, opts) {
                if (this.slams.length >= 6) this.slams.shift();
                const segs = [];
                for (let i = 0; i < 14; i++) segs.push({ a: (Math.PI*2*i)/14, span: (Math.PI*2/14)*0.86, jit: 0.92+Math.random()*0.16, w: 2.4+Math.random()*2 });
                this.slams.push({ x, y, maxR: opts.maxRadius, flat: opts.flatness, coreColor: opts.coreColor, color: opts.color, segs, age: 0, duration: 0.62 });
                this._spawnCracks(x, y, opts.maxRadius, opts.flatness, opts.color);
                for (let i = 0; i < 16; i++) {
                    const a = (Math.PI*2*i)/16, spd = 120 + Math.random()*140;
                    this._pushPt({ type: 'dust', x: x+Math.cos(a)*18, y: y+Math.sin(a)*18*opts.flatness, vx: Math.cos(a)*spd, vy: Math.sin(a)*spd*opts.flatness - 25, drag: 0.12, size: 12+Math.random()*10, color: opts.color, age: 0, life: 0.55 });
                }
                if (opts.impactFrame) { this.impactFrameTimer = 0.03; this.impactColor = '#ffffff'; }
                if (opts.hitstop) this.hitstopTimer = 0.044;
                this.shakeDuration = 0.18; this.shakeTimer = 0.18; this.shakeXPower = 2.5; this.shakeYPower = 8.5;
                if (opts.onImpact) opts.onImpact();
            }

            spawnWindThrust(x, y, angle, opts) {
                if (this.thrusts.length >= 8) this.thrusts.shift();
                this.thrusts.push({ x, y, angle, length: 290, coreColor: opts.coreColor, color: opts.color, age: 0, duration: 0.36 });
                for (let i = 0; i < 18; i++) {
                    const dist = Math.random()*240, spd = 280 + Math.random()*320;
                    this._pushPt({ type: 'spark', x: x+Math.cos(angle)*dist, y: y+Math.sin(angle)*dist+(Math.random()-0.5)*28, vx: Math.cos(angle)*spd, vy: Math.sin(angle)*spd+(Math.random()-0.5)*45, drag: 0.04, width: 1.5, color: i%2 ? opts.color : opts.coreColor, age: 0, life: 0.24 });
                }
                if (opts.hitstop) this.hitstopTimer = 0.028;
                this.shakeDuration = 0.12; this.shakeTimer = 0.12; this.shakeXPower = 6; this.shakeYPower = 2.5;
            }

            // --- BOSS 2: 腐屍道人 ---
            spawnCorpsePunch(x, y, angle, opts) {
                if (this.punches.length >= 14) this.punches.shift();
                this.punches.push({ x, y, angle, size: opts.size * (opts.isFinisher ? 1.38 : 1), coreColor: opts.coreColor, color: opts.color, isFinisher: opts.isFinisher, age: 0, duration: opts.isFinisher ? 0.36 : 0.24 });
                const cnt = opts.isFinisher ? 20 : 12;
                for (let i = 0; i < cnt; i++) {
                    const sp = (Math.random()-0.5)*1.2, spd = 190 + Math.random()*320;
                    this._pushPt({ type: i%2 ? 'venom' : 'spark', x, y, vx: Math.cos(angle+sp)*spd, vy: Math.sin(angle+sp)*spd - (i%2?55:0), drag: i%2?0.22:0.04, size: i%2?(3+Math.random()*3):1.5, width: 1.5, color: i%3 ? opts.color : opts.coreColor, age: 0, life: 0.32 });
                }
                for (let m = 0; m < (opts.isFinisher ? 6 : 3); m++) {
                    this._pushPt({ type: 'miasma', x: x+(Math.random()-0.5)*24, y: y+(Math.random()-0.5)*24, vx: Math.cos(angle)*(70+Math.random()*90), vy: -24, drag: 0.16, size: 22*opts.size, color: opts.color, darkColor: '#052e16', age: 0, life: 0.65 });
                }
                if (opts.hitstop) this.hitstopTimer = opts.isFinisher ? 0.044 : 0.022;
                if (opts.isFinisher && opts.impactFrame) { this.impactFrameTimer = 0.028; this.impactColor = '#d9f99d'; }
                this.shakeDuration = opts.isFinisher ? 0.16 : 0.09; this.shakeTimer = this.shakeDuration; this.shakeXPower = opts.isFinisher ? 8 : 4; this.shakeYPower = 4;
            }

            spawnPoisonField(x, y, opts) {
                if (this.poisonFields.length >= 4) this.poisonFields.shift();
                this.poisonFields.push({ x, y, radius: opts.radius, duration: opts.duration ?? 3.4, density: opts.density, flat: 0.44, coreColor: opts.coreColor, color: opts.color, darkColor: opts.darkColor ?? '#041f11', onTick: opts.onTick, age: 0, emitAcc: 0, tickAcc: 0.25 });
                for (let i = 0; i < Math.round(12*opts.density); i++) {
                    const a = (Math.PI*2*i)/12, spd = 90 + Math.random()*130;
                    this._pushPt({ type: 'miasma', x: x+Math.cos(a)*16, y: y+Math.sin(a)*16*0.44, vx: Math.cos(a)*spd, vy: Math.sin(a)*spd*0.44 - 22, drag: 0.16, size: 26+Math.random()*22, color: opts.color, darkColor: opts.darkColor ?? '#052e16', age: 0, life: 0.95 });
                }
                this.shakeDuration = 0.14; this.shakeTimer = 0.14; this.shakeXPower = 2; this.shakeYPower = 5;
            }

            spawnPoisonBlast(x, y, angle, opts) {
                if (this.blasts.length >= 6) this.blasts.shift();
                this.blasts.push({ x, y, angle, range: 280, coreColor: opts.coreColor, color: opts.color, age: 0, duration: 0.48 });
                for (let i = 0; i < 20; i++) {
                    const a = angle + (Math.random()-0.5)*0.75, spd = 200 + Math.random()*300;
                    this._pushPt({ type: i%3===0 ? 'venom' : 'miasma', x, y, vx: Math.cos(a)*spd, vy: Math.sin(a)*spd - 14, drag: 0.16, size: i%3===0 ? 3 : 22, color: i%2 ? opts.color : opts.coreColor, darkColor: '#052e16', age: 0, life: 0.58 });
                }
                this.shakeDuration = 0.12; this.shakeTimer = 0.12; this.shakeXPower = 4.5; this.shakeYPower = 3;
            }

            // --- BOSS 3: 血狼王 ---
            spawnWolfClaw(x, y, angle, opts) {
                if (this.claws.length >= 12) this.claws.shift();
                this.claws.push({ x, y, angle, radius: opts.radius, lines: opts.lines, clockwise: opts.clockwise, coreColor: opts.coreColor, color: opts.color, age: 0, duration: 0.28 });
                for (let i = 0; i < 20; i++) {
                    const a = angle + (Math.random()-0.5)*1.4, spd = 240 + Math.random()*360;
                    this._pushPt({ type: i%3===0 ? 'miasma' : 'spark', x, y, vx: Math.cos(a)*spd, vy: Math.sin(a)*spd, drag: i%3===0 ? 0.18 : 0.04, size: i%3===0 ? 20 : 1.8, width: 1.8, color: i%3===0 ? '#450a0a' : (i%2 ? opts.color : opts.coreColor), darkColor: '#090306', age: 0, life: i%3===0 ? 0.55 : 0.22 });
                }
                if (opts.hitstop) this.hitstopTimer = 0.036;
                this.shakeDuration = 0.13; this.shakeTimer = 0.13; this.shakeXPower = 6.5; this.shakeYPower = 4.5;
            }

            spawnWolfHowl(x, y, opts) {
                if (this.howls.length >= 5) this.howls.shift();
                this.howls.push({ x, y, maxR: opts.maxRadius, coreColor: opts.coreColor, color: opts.color, age: 0, duration: 0.72 });
                for (let i = 0; i < Math.round(18 * opts.density); i++) {
                    const a = (Math.PI*2*i)/18 + Math.random()*0.2, spd = 120 + Math.random()*190;
                    this._pushPt({ type: 'miasma', x: x+Math.cos(a)*20, y: y+Math.sin(a)*14, vx: Math.cos(a)*spd, vy: Math.sin(a)*spd*0.6 - 24, drag: 0.16, size: 28+Math.random()*26, color: i%3===0 ? opts.color : '#2e0812', darkColor: '#090306', age: 0, life: 0.85 });
                }
                if (opts.impactFrame) { this.impactFrameTimer = 0.028; this.impactColor = '#fecdd3'; }
                this.shakeDuration = 0.24; this.shakeTimer = 0.24; this.shakeXPower = 5.5; this.shakeYPower = 5.5;
            }

            spawnWolfBite(x, y, angle, opts) {
                if (this.bites.length >= 6) this.bites.shift();
                this.bites.push({ x, y, angle, size: opts.size, coreColor: opts.coreColor, color: opts.color, age: 0, duration: 0.36 });
                for (let i = 0; i < 22; i++) {
                    const a = Math.random()*Math.PI*2, spd = 180 + Math.random()*360;
                    this._pushPt({ type: 'spark', x, y, vx: Math.cos(a)*spd, vy: Math.sin(a)*spd, drag: 0.04, width: 2.0, color: i%2 ? opts.color : opts.coreColor, age: 0, life: 0.25 });
                }
                if (opts.impactFrame) { this.impactFrameTimer = 0.03; this.impactColor = '#ffe4e6'; }
                if (opts.hitstop) this.hitstopTimer = 0.046;
                this.shakeDuration = 0.18; this.shakeTimer = 0.18; this.shakeXPower = 7; this.shakeYPower = 8;
            }

            spawnWolfAvatarSlam(x, y, opts) {
                if (this.avatarSlams.length >= 4) this.avatarSlams.shift();
                this.avatarSlams.push({ x, y, maxR: opts.maxRadius, coreColor: opts.coreColor, color: opts.color, age: 0, duration: 0.85 });
                this._spawnCracks(x, y, opts.maxRadius, 0.44, opts.color);
                for (let i = 0; i < 28; i++) {
                    const a = (Math.PI*2*i)/28 + Math.random()*0.15, spd = 160 + Math.random()*240;
                    this._pushPt({ type: i%2 ? 'miasma' : 'spark', x: x+Math.cos(a)*20, y: y+Math.sin(a)*10, vx: Math.cos(a)*spd, vy: Math.sin(a)*spd*0.44 - (i%2?32:120), drag: i%2?0.15:0.05, size: 32, width: 2.2, color: i%3 ? opts.color : opts.coreColor, darkColor: '#090306', age: 0, life: i%2 ? 0.9 : 0.35 });
                }
                if (opts.impactFrame) { this.impactFrameTimer = 0.04; this.impactColor = '#fecdd3'; }
                if (opts.hitstop) this.hitstopTimer = 0.055;
                this.shakeDuration = 0.28; this.shakeTimer = 0.28; this.shakeXPower = 6; this.shakeYPower = 12;
            }

            _spawnCracks(x, y, maxR, flat, color) {
                const branches = [];
                for (let i = 0; i < 8; i++) {
                    const a = (Math.PI*2*i)/8 + (Math.random()-0.5)*0.3;
                    const len = maxR * (0.45 + Math.random()*0.32);
                    const b = (Math.random()-0.5)*0.35;
                    branches.push({ mx: Math.cos(a+b)*len*0.5, my: Math.sin(a+b)*len*0.5*flat, ex: Math.cos(a)*len, ey: Math.sin(a)*len*flat });
                }
                this.cracks.push({ x, y, branches, color, age: 0, duration: 1.6 });
            }

            update(rawDt, timeScale = 1.0) {
                if (this.impactFrameTimer > 0) this.impactFrameTimer = Math.max(0, this.impactFrameTimer - rawDt);
                let simDt = rawDt * timeScale;
                if (this.hitstopTimer > 0) { this.hitstopTimer -= rawDt; simDt = 0; }

                const tickList = (arr, onEnd) => {
                    for (let i = arr.length - 1; i >= 0; i--) {
                        arr[i].age += simDt;
                        if (arr[i].age >= arr[i].duration) { if (onEnd) onEnd(arr[i]); arr.splice(i, 1); }
                    }
                };
                tickList(this.slashes);
                tickList(this.jumps, jp => this._triggerSlam(jp.x, jp.y, jp.opts));
                tickList(this.slams); tickList(this.thrusts); tickList(this.punches);
                tickList(this.blasts); tickList(this.claws); tickList(this.howls);
                tickList(this.bites); tickList(this.avatarSlams); tickList(this.blinks);
                tickList(this.disguises); tickList(this.cracks);
                tickList(this.webs); tickList(this.spiritDets);
                for (let i = this.needles.length - 1; i >= 0; i--) {
                    const nd = this.needles[i];
                    nd.age += simDt; nd.x += nd.vx * simDt; nd.y += nd.vy * simDt;
                    if (nd.age >= nd.duration) this.needles.splice(i, 1);
                }
                for (let i = this.poisonFields.length - 1; i >= 0; i--) {
                    const pf = this.poisonFields[i];
                    pf.age += simDt;
                    if (pf.age >= pf.duration) { this.poisonFields.splice(i, 1); continue; }
                    const active = pf.age < pf.duration - 0.5 ? 1 : Math.max(0, (pf.duration - pf.age) / 0.5);
                    pf.emitAcc += simDt * 16 * pf.density * active;
                    while (pf.emitAcc >= 1) {
                        pf.emitAcc -= 1;
                        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * pf.radius * 0.88;
                        this._pushPt({
                            type: 'miasma',
                            x: pf.x + Math.cos(a) * r,
                            y: pf.y + Math.sin(a) * r * pf.flat,
                            vx: (Math.random() - 0.5) * 24,
                            vy: -(24 + Math.random() * 34),
                            drag: 0.45, size: 22 + Math.random() * 20,
                            color: Math.random() > 0.3 ? pf.color : pf.coreColor,
                            darkColor: pf.darkColor,
                            age: 0, life: 0.8 + Math.random() * 0.45
                        });
                    }
                    if (pf.onTick && active > 0.2) {
                        pf.tickAcc += simDt;
                        if (pf.tickAcc >= 0.52) { pf.tickAcc = 0; pf.onTick(pf.x, pf.y, pf.radius); }
                    }
                }

                for (let i = this.particles.length - 1; i >= 0; i--) {
                    const pt = this.particles[i];
                    pt.age += simDt;
                    if (pt.age >= pt.life) { this.particles.splice(i, 1); continue; }
                    if (pt.type === 'venom') {
                        pt.x += pt.vx*simDt; pt.y += pt.vy*simDt; pt.vy += 420*simDt; pt.vx *= Math.pow(pt.drag, simDt);
                    } else {
                        const d = Math.pow(pt.drag ?? 0.1, simDt);
                        pt.x += pt.vx*simDt; pt.y += pt.vy*simDt; pt.vx *= d; pt.vy *= d;
                    }
                }

                let shakeX = 0, shakeY = 0;
                if (this.shakeTimer > 0) {
                    this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
                    const r = this.shakeTimer / this.shakeDuration;
                    shakeX = (Math.random()*2 - 1) * this.shakeXPower * r;
                    shakeY = (Math.random()*2 - 1) * this.shakeYPower * r;
                }
                return { shakeX, shakeY };
            }

            draw(ctx, w, h) {
                // === 第一層 (source-over)：地裂紋、毒霧暗底、刀光暗襯 ===
                ctx.save();
                ctx.globalCompositeOperation = 'source-over';
                for (const c of this.cracks) {
                    const p = c.age / c.duration, fade = p < 0.55 ? 1 : 1 - (p-0.55)/0.45;
                    ctx.save(); ctx.translate(c.x, c.y); ctx.globalAlpha = fade*0.8; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
                    ctx.beginPath(); for (const b of c.branches) { ctx.moveTo(0,0); ctx.lineTo(b.mx,b.my); ctx.lineTo(b.ex,b.ey); } ctx.stroke();
                    ctx.globalAlpha = fade*(p<0.35 ? 0.9 : 0.35); ctx.strokeStyle = p<0.35 ? c.color : '#64748b'; ctx.lineWidth = 1.6; ctx.stroke();
                    ctx.restore();
                }
                for (const pf of this.poisonFields) {
                    const p = pf.age/pf.duration, fade = p > 0.78 ? 1 - (p-0.78)/0.22 : 1;
                    ctx.save(); ctx.translate(pf.x, pf.y); ctx.globalAlpha = fade*0.58; ctx.fillStyle = pf.darkColor;
                    ctx.beginPath(); ctx.ellipse(0, 0, pf.radius, pf.radius*pf.flat, 0, 0, Math.PI*2); ctx.fill(); ctx.restore();
                }
                for (const pt of this.particles) {
                    if (pt.type === 'miasma') {
                        const p = pt.age/pt.life, fade = Math.sin(p*Math.PI);
                        this._drawSpr(ctx, pt.x, pt.y+4, pt.size*(0.65+p*0.9), pt.darkColor, fade*0.6, true);
                    }
                }
                for (const jp of this.jumps) {
                    const p = jp.age/jp.duration, r = jp.opts.maxRadius*(0.85 - p*0.45);
                    ctx.save(); ctx.globalAlpha = 0.3 + p*0.5; ctx.strokeStyle = jp.opts.color; ctx.lineWidth = 1.8; ctx.setLineDash([7,5]);
                    ctx.beginPath(); ctx.ellipse(jp.x, jp.y, r, r*jp.opts.flatness, 0, 0, Math.PI*2); ctx.stroke(); ctx.restore();
                }
                ctx.restore();

                // === 第二層 (lighter 光效疊加) ===
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';

                for (const s of this.slashes) this._drawSlash(ctx, s);
                for (const sl of this.slams) this._drawSlam(ctx, sl);
                for (const tr of this.thrusts) this._drawThrust(ctx, tr);
                for (const pu of this.punches) this._drawPunch(ctx, pu);
                for (const pf of this.poisonFields) this._drawPoisonGlow(ctx, pf);
                for (const bl of this.blasts) this._drawBlast(ctx, bl);
                for (const cl of this.claws) this._drawClaw(ctx, cl);
                for (const hw of this.howls) this._drawHowl(ctx, hw);
                for (const bt of this.bites) this._drawBite(ctx, bt);
                for (const av of this.avatarSlams) this._drawAvatarSlam(ctx, av);
                for (const bk of this.blinks) this._drawBlink(ctx, bk);
                for (const dg of this.disguises) this._drawDisguise(ctx, dg);
                for (const wb of this.webs) this._drawSpiderWeb(ctx, wb);
                for (const nd of this.needles) this._drawVenomNeedle(ctx, nd);
                for (const sd of this.spiritDets) this._drawSpiritDetonation(ctx, sd);

                for (const pt of this.particles) {
                    const p = pt.age / pt.life;
                    if (pt.type === 'spark') {
                        const spd = Math.hypot(pt.vx, pt.vy); if (spd < 1) continue;
                        const tail = Math.min(28, 6 + spd*0.045)*(1 - p*0.5);
                        ctx.globalAlpha = (1-p)*0.92; ctx.strokeStyle = pt.color; ctx.lineWidth = pt.width || 1.5;
                        ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x - (pt.vx/spd)*tail, pt.y - (pt.vy/spd)*tail); ctx.stroke();
                    } else if (pt.type === 'venom') {
                        ctx.globalAlpha = (1-p)*0.92; ctx.fillStyle = pt.color;
                        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size*(1-p*0.45), 0, Math.PI*2); ctx.fill();
                    } else if (pt.type === 'dust' || pt.type === 'miasma') {
                        const fade = pt.type === 'miasma' ? Math.sin(p*Math.PI)*0.34 : (1-p)*0.38;
                        this._drawSpr(ctx, pt.x, pt.y, pt.size*(0.65+p*0.9), pt.color, fade, true);
                    }
                }
                ctx.restore();

                // === 第三層：衝擊幀 ===
                if (this.impactFrameTimer > 0) {
                    ctx.save(); ctx.globalCompositeOperation = 'difference';
                    ctx.fillStyle = this.impactColor; ctx.fillRect(0, 0, w, h); ctx.restore();
                }
            }

            _drawCrossStar(ctx, len, w) {
                ctx.beginPath(); ctx.moveTo(0,-len); ctx.lineTo(w,0); ctx.lineTo(0,len); ctx.lineTo(-w,0); ctx.closePath(); ctx.fill();
                ctx.beginPath(); ctx.moveTo(-len,0); ctx.lineTo(0,w); ctx.lineTo(len,0); ctx.lineTo(0,-w); ctx.closePath(); ctx.fill();
            }

            _fillCrescent(ctx, r, a0, a1, maxT) {
                const steps = 16; ctx.beginPath();
                for (let i = 0; i <= steps; i++) {
                    const t = i/steps, a = a0 + (a1-a0)*t, prof = Math.pow(Math.sin(t*Math.PI), 0.72)*(0.25+0.75*t);
                    const px = Math.cos(a)*(r + prof*maxT*0.16), py = Math.sin(a)*(r + prof*maxT*0.16);
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
                for (let i = steps; i >= 0; i--) {
                    const t = i/steps, a = a0 + (a1-a0)*t, prof = Math.pow(Math.sin(t*Math.PI), 0.72)*(0.25+0.75*t);
                    const ri = Math.max(4, r - prof*maxT);
                    ctx.lineTo(Math.cos(a)*ri, Math.sin(a)*ri);
                }
                ctx.closePath(); ctx.fill();
            }

            _drawSlash(ctx, s) {
                const p = Math.min(1, s.age/s.duration), headP = 1 - Math.pow(1 - Math.min(1, p*4.4), 3), tailP = p < 0.14 ? 0 : Math.pow((p-0.14)/0.86, 1.55);
                const hA = s.startAngle + (s.endAngle - s.startAngle)*headP, tA = s.startAngle + (s.endAngle - s.startAngle)*tailP;
                if (Math.abs(hA - tA) < 0.02) return;
                const fade = Math.max(0, 1 - Math.pow(p, 1.85)), maxT = s.radius*0.25*(1 - p*0.4);
                ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.midAngle); ctx.scale(s.sx, s.sy);
                ctx.globalAlpha = fade*0.84; ctx.fillStyle = s.color; this._fillCrescent(ctx, s.radius, tA, hA, maxT*1.16);
                ctx.globalAlpha = Math.min(1, fade*1.15); ctx.fillStyle = s.coreColor; this._fillCrescent(ctx, s.radius*1.005, tA, hA, maxT*0.34);
                if (p < 0.34) {
                    const fp = 1 - p/0.34;
                    this._drawSpr(ctx, s.radius*0.95, 0, 48*fp, s.color, fp*0.85);
                    ctx.save(); ctx.translate(s.radius*0.95, 0); ctx.globalAlpha = fp; ctx.fillStyle = s.coreColor;
                    this._drawCrossStar(ctx, 44*fp, 2.8*fp); ctx.restore();
                }
                ctx.restore();
            }

            _drawSlam(ctx, sl) {
                const p = Math.min(1, sl.age/sl.duration), ease = 1 - Math.pow(1-p, 3), fade = Math.max(0, 1 - Math.pow(p, 1.7));
                ctx.save(); ctx.translate(sl.x, sl.y);
                if (p < 0.32) { ctx.save(); ctx.scale(1, sl.flat); this._drawSpr(ctx, 0, 0, sl.maxR*0.48, sl.color, (1-p/0.32)*0.9); ctx.restore(); }
                const r = 18 + ease*sl.maxR;
                ctx.globalAlpha = fade*0.92; ctx.strokeStyle = sl.coreColor; ctx.lineWidth = Math.max(1.2, 6*(1-p));
                ctx.beginPath(); ctx.ellipse(0, 0, r*0.85, r*0.85*sl.flat, 0, 0, Math.PI*2); ctx.stroke();
                ctx.strokeStyle = sl.color;
                for (const sg of sl.segs) {
                    ctx.globalAlpha = fade*0.82; ctx.lineWidth = Math.max(1, sg.w*(1-p*0.65));
                    ctx.beginPath(); ctx.ellipse(0, 0, r*sg.jit, r*sg.jit*sl.flat, 0, sg.a, sg.a + sg.span*(1-p*0.65)); ctx.stroke();
                }
                ctx.restore();
            }

            _drawThrust(ctx, tr) {
                const p = Math.min(1, tr.age/tr.duration), ease = 1 - Math.pow(1 - Math.min(1, p*1.8), 3), fade = Math.max(0, 1 - Math.pow(p, 1.8));
                const len = tr.length*ease, bw = 24*(1 - p*0.65);
                ctx.save(); ctx.translate(tr.x, tr.y); ctx.rotate(tr.angle);
                this._drawSpr(ctx, 12, 0, 44*fade, tr.color, fade*0.8);
                ctx.globalAlpha = fade*0.7; ctx.fillStyle = tr.color;
                ctx.beginPath(); ctx.moveTo(len,0); ctx.lineTo(-14,-bw); ctx.lineTo(14,0); ctx.lineTo(-14,bw); ctx.closePath(); ctx.fill();
                ctx.globalAlpha = fade*0.96; ctx.fillStyle = tr.coreColor;
                ctx.beginPath(); ctx.moveTo(len*1.04,0); ctx.lineTo(0,-bw*0.35); ctx.lineTo(0,bw*0.35); ctx.closePath(); ctx.fill();
                for (let k = 0; k < 4; k++) {
                    const rx = len*(0.2 + k*0.22), ry = (22 + (3-k)*6)*(0.6 + ease*0.6);
                    ctx.globalAlpha = fade*0.75; ctx.strokeStyle = k%2 ? tr.color : tr.coreColor; ctx.lineWidth = 2.4*(1-p*0.6);
                    ctx.beginPath(); ctx.ellipse(rx, 0, ry*0.3, ry, 0, 0, Math.PI*2); ctx.stroke();
                }
                ctx.restore();
            }

            _drawPunch(ctx, pu) {
                const p = Math.min(1, pu.age/pu.duration), ease = 1 - Math.pow(1-p, 3), fade = Math.max(0, 1 - Math.pow(p, 1.8)), fwd = -16 + ease*58;
                ctx.save(); ctx.translate(pu.x, pu.y); ctx.rotate(pu.angle); ctx.scale(pu.size, pu.size);
                this._drawSpr(ctx, fwd+14, 0, (pu.isFinisher?66:46)*(0.7+ease*0.5), pu.color, fade*0.85);
                ctx.globalAlpha = fade*0.85; ctx.fillStyle = pu.color;
                ctx.beginPath(); ctx.moveTo(fwd+50,0); ctx.quadraticCurveTo(fwd,-34,fwd-46,-18); ctx.lineTo(fwd-16,0); ctx.lineTo(fwd-46,18); ctx.quadraticCurveTo(fwd,34,fwd+50,0); ctx.closePath(); ctx.fill();
                ctx.globalAlpha = Math.min(1, fade*1.1); ctx.fillStyle = pu.coreColor;
                ctx.beginPath(); ctx.moveTo(fwd+42,0); ctx.quadraticCurveTo(fwd+4,-14,fwd-24,-6); ctx.lineTo(fwd-8,0); ctx.lineTo(fwd-24,6); ctx.quadraticCurveTo(fwd+4,14,fwd+42,0); ctx.closePath(); ctx.fill();
                for (let w = 0; w < 4; w++) {
                    const rx = fwd - 10 - w*14 - ease*16, ry = (22 + w*10)*(0.5 + ease*0.85);
                    ctx.globalAlpha = fade*(0.85 - w*0.16); ctx.strokeStyle = w===0 ? pu.coreColor : pu.color; ctx.lineWidth = Math.max(1.2, 3.6*(1-p*0.6));
                    ctx.beginPath(); ctx.ellipse(rx, 0, ry*0.3, ry, 0, 0, Math.PI*2); ctx.stroke();
                }
                ctx.restore();
            }

            _drawPoisonGlow(ctx, pf) {
                const p = pf.age/pf.duration, fade = p > 0.78 ? 1 - (p-0.78)/0.22 : 1, rad = pf.radius*(1 + Math.sin(pf.age*7)*0.03);
                ctx.save(); ctx.translate(pf.x, pf.y);
                ctx.save(); ctx.scale(1, pf.flat); this._drawSpr(ctx, 0, 0, rad*0.85, pf.color, fade*0.44); ctx.restore();
                ctx.globalAlpha = fade*0.75; ctx.strokeStyle = pf.color; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.ellipse(0, 0, rad, rad*pf.flat, 0, 0, Math.PI*2); ctx.stroke();
                ctx.globalAlpha = fade*0.55; ctx.strokeStyle = pf.coreColor; ctx.lineWidth = 1.6; ctx.setLineDash([12,9]);
                ctx.beginPath(); ctx.ellipse(0, 0, rad*0.76, rad*0.76*pf.flat, 0, pf.age*1.4, pf.age*1.4 + Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
                ctx.restore();
            }

            _drawBlast(ctx, bl) {
                const p = Math.min(1, bl.age/bl.duration), ease = 1 - Math.pow(1 - Math.min(1, p*1.6), 3), fade = Math.max(0, 1 - Math.pow(p, 1.7)), len = bl.range*ease;
                ctx.save(); ctx.translate(bl.x, bl.y); ctx.rotate(bl.angle);
                this._drawSpr(ctx, 12, 0, 42*fade, bl.coreColor, fade*0.8);
                ctx.globalAlpha = fade*0.34; ctx.fillStyle = bl.color;
                ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0, 0, len, -0.36, 0.36); ctx.closePath(); ctx.fill();
                ctx.strokeStyle = bl.coreColor; ctx.lineWidth = 2*(1-p*0.5);
                for (let s = -1; s <= 1; s++) {
                    ctx.globalAlpha = fade*0.65; ctx.beginPath(); ctx.moveTo(0,0);
                    ctx.quadraticCurveTo(len*0.5, s*len*0.22 + Math.sin(p*16+s)*12, Math.cos(s*0.32)*len, Math.sin(s*0.32)*len); ctx.stroke();
                }
                ctx.restore();
            }

            _drawClaw(ctx, cl) {
                const p = Math.min(1, cl.age/cl.duration), headP = 1 - Math.pow(1 - Math.min(1, p*4.0), 3), fade = Math.max(0, 1 - Math.pow(p, 1.8));
                const dir = cl.clockwise ? 1 : -1;
                ctx.save(); ctx.translate(cl.x, cl.y); ctx.rotate(cl.angle);
                for (let i = 0; i < cl.lines; i++) {
                    const off = (i - (cl.lines - 1)*0.5) * 26;
                    const len = cl.radius * (1.28 - Math.abs(i - (cl.lines-1)*0.5)*0.12);
                    const x0 = -len*0.55*dir, x1 = x0 + len*headP*dir;
                    ctx.globalAlpha = fade*0.85; ctx.strokeStyle = cl.color; ctx.lineWidth = (9 - Math.abs(off)*0.06)*(1-p*0.55); ctx.lineCap = 'round';
                    ctx.beginPath(); ctx.moveTo(x0, off); ctx.quadraticCurveTo(0, off - 24*dir, x1, off + 10*dir); ctx.stroke();
                    ctx.globalAlpha = fade; ctx.strokeStyle = cl.coreColor; ctx.lineWidth = Math.max(1.2, 3.2*(1-p*0.55));
                    ctx.stroke();
                }
                if (p < 0.35) this._drawSpr(ctx, 0, 0, 62*(1-p/0.35), cl.color, (1-p/0.35)*0.85);
                ctx.restore();
            }

            _drawHowl(ctx, hw) {
                const p = Math.min(1, hw.age/hw.duration), ease = 1 - Math.pow(1-p, 2.6), fade = Math.max(0, 1 - Math.pow(p, 1.6));
                ctx.save(); ctx.translate(hw.x, hw.y);
                this._drawSpr(ctx, 0, 0, hw.maxR*0.45*(0.5+ease*0.6), hw.color, fade*0.75);
                for (let k = 0; k < 3; k++) {
                    const rp = Math.max(0, Math.min(1, p*1.3 - k*0.16)); if (rp <= 0 || rp >= 1) continue;
                    const r = 24 + (1 - Math.pow(1-rp, 2.5))*hw.maxR;
                    ctx.globalAlpha = (1-rp)*0.88; ctx.strokeStyle = k===0 ? hw.coreColor : hw.color; ctx.lineWidth = Math.max(1.5, (6.5 - k*1.8)*(1-rp*0.6));
                    ctx.beginPath(); ctx.ellipse(0, 0, r, r*0.75, 0, 0, Math.PI*2); ctx.stroke();
                }
                ctx.restore();
            }

            _drawBite(ctx, bt) {
                const p = Math.min(1, bt.age/bt.duration), clamp = Math.min(1, p*3.6), fade = Math.max(0, 1 - Math.pow(p, 1.9));
                const gap = (1 - Math.pow(clamp, 2.2)) * 74;
                ctx.save(); ctx.translate(bt.x, bt.y); ctx.rotate(bt.angle); ctx.scale(bt.size, bt.size);
                this._drawSpr(ctx, 0, 0, 78*fade, bt.color, fade*0.82);
                for (const s of [-1, 1]) {
                    ctx.save(); ctx.translate(0, s * gap);
                    ctx.globalAlpha = fade*0.92; ctx.fillStyle = bt.color;
                    for (let f = -2; f <= 2; f++) {
                        const fx = f * 24, fh = (36 - Math.abs(f)*6) * (0.85 + clamp*0.25);
                        ctx.beginPath(); ctx.moveTo(fx - 10, 0); ctx.lineTo(fx, -s * fh); ctx.lineTo(fx + 10, 0); ctx.closePath(); ctx.fill();
                        ctx.fillStyle = bt.coreColor;
                        ctx.beginPath(); ctx.moveTo(fx - 4, 0); ctx.lineTo(fx, -s * fh * 0.92); ctx.lineTo(fx + 4, 0); ctx.closePath(); ctx.fill();
                        ctx.fillStyle = bt.color;
                    }
                    ctx.restore();
                }
                if (p > 0.2 && p < 0.55) {
                    const fp = 1 - (p-0.2)/0.35;
                    ctx.globalAlpha = fp; ctx.fillStyle = bt.coreColor; this._drawCrossStar(ctx, 56*fp, 3.5*fp);
                }
                ctx.restore();
            }

            _drawAvatarSlam(ctx, av) {
                const p = Math.min(1, av.age/av.duration), ease = 1 - Math.pow(1-p, 3), fade = Math.max(0, 1 - Math.pow(p, 1.6));
                ctx.save(); ctx.translate(av.x, av.y);
                // 沖天血煞光柱
                if (p < 0.55) {
                    const cp = 1 - p/0.55, pw = 64*cp;
                    ctx.globalAlpha = cp*0.55; ctx.fillStyle = av.color;
                    ctx.fillRect(-pw, -420, pw*2, 420);
                    ctx.globalAlpha = cp*0.85; ctx.fillStyle = av.coreColor;
                    ctx.fillRect(-pw*0.32, -420, pw*0.64, 420);
                }
                // 多層巨型法相裂地氣環
                ctx.save(); ctx.scale(1, 0.44); this._drawSpr(ctx, 0, 0, av.maxR*0.65, av.color, fade*0.88); ctx.restore();
                for (let k = 0; k < 3; k++) {
                    const r = (24 + ease*av.maxR)*(1 - k*0.2);
                    ctx.globalAlpha = fade*(0.92 - k*0.2); ctx.strokeStyle = k===0 ? av.coreColor : av.color; ctx.lineWidth = Math.max(1.5, (8 - k*2)*(1-p*0.65));
                    ctx.beginPath(); ctx.ellipse(0, 0, r, r*0.44, 0, 0, Math.PI*2); ctx.stroke();
                }
                ctx.restore();
            }

            _drawBlink(ctx, bk) {
                const p = Math.min(1, bk.age / bk.duration);

                // 1. 起點：悟空式極速橫向波紋切層震散（前 48% 時間，瞬間瓦解身形）
                if (p < 0.5) {
                    const dp = p / 0.5;
                    const dFade = 1 - Math.pow(dp, 1.3);
                    ctx.save();
                    ctx.translate(bk.x1, bk.y1 - 18);
                    // 瞬間白金爆閃光暈
                    if (dp < 0.45) {
                        const fp = 1 - dp / 0.45;
                        this._drawSpr(ctx, 0, 0, 56 * fp, '#ffffff', fp * 0.9);
                        this._drawSpr(ctx, 0, 0, 82 * fp, bk.color, fp * 0.7);
                    }
                    // 高速橫向殘影條紋拉扯（經典七龍珠瞬移視覺符號）
                    for (const sl of bk.slices) {
                        const stretch = 1 + Math.pow(dp, 0.7) * 5.2 * sl.speed;
                        const shiftX = sl.dir * dp * 46 * sl.speed;
                        const w = sl.w * stretch;
                        ctx.globalAlpha = dFade * 0.85;
                        ctx.fillStyle = bk.color;
                        ctx.fillRect(shiftX - w * 0.5, sl.yOff, w, sl.h * (1 - dp * 0.5));
                        ctx.globalAlpha = dFade;
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(shiftX - w * 0.4, sl.yOff + sl.h * 0.2, w * 0.8, Math.max(1, sl.h * 0.45));
                    }
                    // 起點真空壓縮氣環＋極尖十字星芒
                    const r1 = 12 + (1 - Math.pow(1 - dp, 3)) * 84;
                    ctx.globalAlpha = dFade * 0.85;
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = Math.max(1, 3.2 * dFade);
                    ctx.beginPath(); ctx.ellipse(0, 0, r1, r1 * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = dFade;
                    this._drawCrossStar(ctx, 54 * dFade, 2.2 * dFade);
                    ctx.restore();
                }

                // 2. 僅存在 2~3 幀的極細空間折躍閃線（不拖泥帶水）
                if (p > 0.08 && p < 0.28) {
                    const lp = 1 - Math.abs((p - 0.18) / 0.1);
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, lp) * 0.72;
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1.6 * lp;
                    ctx.beginPath(); ctx.moveTo(bk.x1, bk.y1 - 18); ctx.lineTo(bk.x2, bk.y2 - 18); ctx.stroke();
                    ctx.restore();
                }

                // 3. 終點：由寬至窄「啪！」地收束成形 ＋ 雙層真空氣壓波 ＋ 耀眼十字瞬閃
                if (p > 0.18) {
                    const ap = Math.min(1, (p - 0.18) / 0.82);
                    const aFade = 1 - Math.pow(ap, 1.55);
                    ctx.save();
                    ctx.translate(bk.x2, bk.y2 - 18);
                    if (ap < 0.36) {
                        const conv = 1 - ap / 0.36;
                        for (const sl of bk.slices) {
                            const w = sl.w * (1 + Math.pow(conv, 1.2) * 4.6 * sl.speed);
                            const shiftX = -sl.dir * conv * 42 * sl.speed;
                            ctx.globalAlpha = (1 - ap / 0.36) * 0.95;
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(shiftX - w * 0.5, sl.yOff, w, sl.h * 0.9);
                            ctx.globalAlpha = (1 - ap / 0.36) * 0.75;
                            ctx.fillStyle = bk.coreColor;
                            ctx.fillRect(shiftX - w * 0.65, sl.yOff, w * 1.3, sl.h * 0.5);
                        }
                    }
                    this._drawSpr(ctx, 0, 0, 82 * aFade, bk.color, aFade * 0.82);
                    this._drawSpr(ctx, 0, 0, 38 * aFade, '#ffffff', aFade * 0.98);
                    const r2 = 12 + (1 - Math.pow(1 - ap, 3.2)) * 112;
                    ctx.globalAlpha = aFade * 0.92; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, 3.8 * aFade);
                    ctx.beginPath(); ctx.ellipse(0, 0, r2, r2 * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.globalAlpha = aFade * 0.68; ctx.strokeStyle = bk.coreColor; ctx.lineWidth = Math.max(1, 2.2 * aFade);
                    ctx.beginPath(); ctx.ellipse(0, 0, r2 * 1.32, r2 * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = aFade;
                    this._drawCrossStar(ctx, 68 * aFade, 3.0 * aFade);
                    ctx.restore();
                }
            }

            _drawDisguise(ctx, dg) {
                const p = Math.min(1, dg.age/dg.duration), fade = Math.max(0, 1 - Math.pow(p, 1.65));
                ctx.save(); ctx.translate(dg.x, dg.y - 12);
                this._drawSpr(ctx, 0, 0, 88*fade, dg.toCivilian ? '#fef08a' : dg.color, fade*0.85);
                // 4 枚旋轉的虛影面具光環
                for (let m = 0; m < 4; m++) {
                    const a = p*Math.PI*3.2 + (m*Math.PI*0.5), rad = 26 + Math.sin(p*Math.PI)*68;
                    const mx = Math.cos(a)*rad, my = Math.sin(a)*rad*0.48;
                    ctx.save(); ctx.translate(mx, my); ctx.globalAlpha = fade*0.9;
                    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI*2); ctx.fill();
                    ctx.fillStyle = dg.color; ctx.fillRect(-4, -3, 3, 2); ctx.fillRect(1, -3, 3, 2);
                    ctx.restore();
                }
                const ringR = 20 + (1 - Math.pow(1-p, 2.5))*115;
                ctx.globalAlpha = fade*0.82; ctx.strokeStyle = dg.coreColor; ctx.lineWidth = Math.max(1.2, 4*(1-p));
                ctx.beginPath(); ctx.ellipse(0, 0, ringR, ringR*0.44, 0, 0, Math.PI*2); ctx.stroke();
                ctx.restore();
            }

            _drawSpiderWeb(ctx, wb) {
                const p = Math.min(1, wb.age / wb.duration);
                const snap = 1 - Math.pow(1 - Math.min(1, p * 4.2), 3);
                const fade = p < 0.6 ? 1 : Math.max(0, 1 - (p - 0.6) / 0.4);
                const rad = wb.maxR * snap;

                ctx.save();
                ctx.translate(wb.x, wb.y);
                ctx.rotate(wb.rot + p * 0.14);
                this._drawSpr(ctx, 0, 0, rad * 0.55, wb.color, fade * 0.55);

                // 放射狀八股毒蛛主絲
                ctx.globalAlpha = fade * 0.9;
                ctx.strokeStyle = wb.coreColor;
                ctx.lineWidth = Math.max(1.2, 2.8 * (1 - p * 0.4));
                ctx.beginPath();
                for (let s = 0; s < wb.spokes; s++) {
                    const a = (Math.PI * 2 * s) / wb.spokes;
                    ctx.moveTo(0, 0);
                    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * 0.72);
                }
                ctx.stroke();

                // 同心弧形收緊蛛網環
                for (let r = 1; r <= wb.rings; r++) {
                    const rr = (rad * r) / wb.rings;
                    ctx.globalAlpha = fade * (0.85 - r * 0.12);
                    ctx.strokeStyle = r % 2 === 0 ? wb.color : wb.coreColor;
                    ctx.lineWidth = Math.max(1, 2.2 * fade);
                    ctx.beginPath();
                    for (let s = 0; s <= wb.spokes; s++) {
                        const a0 = (Math.PI * 2 * s) / wb.spokes;
                        const a1 = (Math.PI * 2 * (s + 1)) / wb.spokes;
                        const am = (a0 + a1) * 0.5;
                        const x0 = Math.cos(a0) * rr, y0 = Math.sin(a0) * rr * 0.72;
                        const x1 = Math.cos(a1) * rr, y1 = Math.sin(a1) * rr * 0.72;
                        const cx = Math.cos(am) * rr * 0.84, cy = Math.sin(am) * rr * 0.84 * 0.72;
                        if (s === 0) ctx.moveTo(x0, y0);
                        ctx.quadraticCurveTo(cx, cy, x1, y1);
                    }
                    ctx.stroke();
                }
                ctx.restore();
            }

            _drawVenomNeedle(ctx, nd) {
                const p = nd.age / nd.duration, fade = Math.max(0, 1 - Math.pow(p, 2));
                ctx.save();
                ctx.translate(nd.x, nd.y);
                ctx.rotate(nd.angle);
                ctx.globalAlpha = fade * 0.72;
                ctx.strokeStyle = nd.color;
                ctx.lineWidth = 4.2 * (1 - p * 0.4);
                ctx.beginPath(); ctx.moveTo(-nd.len * 1.4, 0); ctx.lineTo(nd.len * 0.4, 0); ctx.stroke();
                ctx.globalAlpha = fade;
                ctx.fillStyle = nd.coreColor;
                ctx.beginPath();
                ctx.moveTo(nd.len * 0.55, 0); ctx.lineTo(-nd.len * 0.4, -2.4); ctx.lineTo(-nd.len * 0.2, 0); ctx.lineTo(-nd.len * 0.4, 2.4);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            }

            _drawSpiritDetonation(ctx, sd) {
                const p = Math.min(1, sd.age / sd.duration), ease = 1 - Math.pow(1 - p, 3), fade = Math.max(0, 1 - Math.pow(p, 1.65));
                ctx.save();
                ctx.translate(sd.x, sd.y);
                // 仙門靈石青金光柱與黑霧毒紫交織
                if (p < 0.58) {
                    const cp = 1 - p / 0.58, pw = 68 * cp;
                    ctx.globalAlpha = cp * 0.52; ctx.fillStyle = sd.color;
                    ctx.fillRect(-pw, -440, pw * 2, 440);
                    ctx.globalAlpha = cp * 0.75; ctx.fillStyle = '#38bdf8';
                    ctx.fillRect(-pw * 0.52, -440, pw * 1.04, 440);
                    ctx.globalAlpha = cp * 0.95; ctx.fillStyle = '#fef9c3';
                    ctx.fillRect(-pw * 0.22, -440, pw * 0.44, 440);
                }
                ctx.save(); ctx.scale(1, 0.44);
                this._drawSpr(ctx, 0, 0, sd.maxR * 0.68, sd.color, fade * 0.85);
                this._drawSpr(ctx, 0, 0, sd.maxR * 0.36, '#38bdf8', fade * 0.9);
                ctx.restore();
                for (let k = 0; k < 3; k++) {
                    const r = (24 + ease * sd.maxR) * (1 - k * 0.22);
                    ctx.globalAlpha = fade * (0.92 - k * 0.2);
                    ctx.strokeStyle = k === 0 ? '#fef08a' : (k === 1 ? '#38bdf8' : sd.color);
                    ctx.lineWidth = Math.max(1.5, (8 - k * 2) * (1 - p * 0.6));
                    ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.44, 0, 0, Math.PI * 2); ctx.stroke();
                }
                ctx.restore();
            }
        }

class UnifiedBossSFX {
            constructor() {
                this.ctx = null; this.masterGain = null; this.compressor = null; this.analyser = null;
                this.reverbNode = null; this.reverbGain = null; this.dryGain = null;
                this.whiteBuf = null; this.pinkBuf = null; this.shaperCurve = null; this.visData = null;
                this.settings = { enabled: true, masterVolume: 0.8, reverbMix: 0.38 };
            }

            _isAudioEnabled() {
                if (!this.settings.enabled) return false;
                if (window.GameAudio && typeof window.GameAudio.isMuted === 'function' && window.GameAudio.isMuted()) return false;
                return true;
            }

            init() {
                if (!this.ctx) {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return;
                    this.ctx = new AC();

                    this.compressor = this.ctx.createDynamicsCompressor();
                    this.compressor.threshold.value = -14; this.compressor.ratio.value = 8;

                    this.masterGain = this.ctx.createGain();
                    this.masterGain.gain.value = this.settings.masterVolume;

                    this.analyser = this.ctx.createAnalyser();
                    this.analyser.fftSize = 256;
                    this.visData = new Uint8Array(this.analyser.frequencyBinCount);

                    this.dryGain = this.ctx.createGain();
                    this.reverbNode = this.ctx.createConvolver();
                    this.reverbNode.buffer = this._impulse(1.3, 2.6);
                    this.reverbGain = this.ctx.createGain();
                    this.reverbGain.gain.value = this.settings.reverbMix;

                    this.dryGain.connect(this.compressor);
                    this.reverbNode.connect(this.reverbGain);
                    this.reverbGain.connect(this.compressor);
                    this.compressor.connect(this.masterGain);
                    this.masterGain.connect(this.analyser);
                    this.analyser.connect(this.ctx.destination);

                    const sr = this.ctx.sampleRate, len = Math.floor(sr * 1.5);
                    this.whiteBuf = this.ctx.createBuffer(1, len, sr);
                    this.pinkBuf = this.ctx.createBuffer(1, len, sr);
                    const wd = this.whiteBuf.getChannelData(0), pd = this.pinkBuf.getChannelData(0);
                    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
                    for (let i = 0; i < len; i++) {
                        const w = Math.random() * 2 - 1; wd[i] = w;
                        b0 = 0.99886*b0 + w*0.0555179; b1 = 0.99332*b1 + w*0.0750759;
                        b2 = 0.96900*b2 + w*0.1538520; b3 = 0.86650*b3 + w*0.3104856;
                        b4 = 0.55000*b4 + w*0.5329522; b5 = -0.7616*b5 - w*0.0168980;
                        pd[i] = (b0+b1+b2+b3+b4+b5+b6 + w*0.5362) * 0.11; b6 = w*0.115926;
                    }
                    this.shaperCurve = new Float32Array(256);
                    for (let i = 0; i < 256; i++) this.shaperCurve[i] = Math.tanh(((i*2)/256 - 1) * 2.4);
                }
                if (this.ctx.state === 'suspended') this.ctx.resume();
            }

            _impulse(dur, decay) {
                const sr = this.ctx.sampleRate, len = Math.floor(sr * dur), b = this.ctx.createBuffer(2, len, sr);
                for (let c = 0; c < 2; c++) {
                    const d = b.getChannelData(c);
                    for (let i = 0; i < len; i++) d[i] = (Math.random()*2 - 1) * Math.pow(1 - i/len, decay);
                }
                return b;
            }

            _bus(pan = 0, wetAmt = 0.65) {
                const inp = this.ctx.createGain(); let out = inp;
                if (this.ctx.createStereoPanner) {
                    const p = this.ctx.createStereoPanner();
                    p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
                    inp.connect(p); out = p;
                }
                out.connect(this.dryGain);
                if (wetAmt > 0 && this.reverbNode) {
                    const w = this.ctx.createGain(); w.gain.value = wetAmt;
                    out.connect(w); w.connect(this.reverbNode);
                }
                return inp;
            }

            _rate(slowMo = false) { return (slowMo ? 0.45 : 1.0) * (0.92 + Math.random() * 0.16); }

            updateSettings(p) {
                Object.assign(this.settings, p);
                if (this.masterGain && this.ctx) this.masterGain.gain.setTargetAtTime(this.settings.masterVolume, this.ctx.currentTime, 0.02);
            }

            // === BOSS 1：刀疤劉 ===
            playSlash(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.9+speed*0.14), dur = 0.21/Math.max(0.38, r), bus = this._bus(pan, 0.6);
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.5;
                    bp.frequency.setValueAtTime(4200*r, now); bp.frequency.exponentialRampToValueAtTime(340*r, now + dur*0.85);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.55, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random()*0.4, dur+0.04);

                    [1880, 3120].forEach((f, idx) => {
                        const o = this.ctx.createOscillator(), og = this.ctx.createGain();
                        o.type = idx ? 'sine' : 'sawtooth';
                        o.frequency.setValueAtTime(f*r, now); o.frequency.exponentialRampToValueAtTime(f*0.72*r, now + dur*0.75);
                        og.gain.setValueAtTime(idx ? 0.1 : 0.08, now); og.gain.exponentialRampToValueAtTime(0.001, now + dur*0.78);
                        o.connect(og); og.connect(bus); o.start(now); o.stop(now + dur);
                    });
                } catch(e) {}
            }

            playSlamImpact(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.9+speed*0.1), dur = 0.46/Math.max(0.38, r), bus = this._bus(pan, 0.85);
                    const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; sub.frequency.setValueAtTime(135*r, now); sub.frequency.exponentialRampToValueAtTime(30*r, now + dur*0.85);
                    sg.gain.setValueAtTime(0.65, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur + 0.02);

                    const w = this.ctx.createBufferSource(); w.buffer = this.pinkBuf;
                    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(1100*r, now); lp.frequency.exponentialRampToValueAtTime(100*r, now + dur);
                    const wg = this.ctx.createGain(); wg.gain.setValueAtTime(0.45, now); wg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    w.connect(lp); lp.connect(wg); wg.connect(bus); w.start(now, Math.random()*0.4, dur+0.04);
                } catch(e) {}
            }

            playWindThrust(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.9+speed*0.1), dur = 0.34/Math.max(0.38, r), bus = this._bus(pan, 0.72);
                    const b = this.ctx.createOscillator(), bg = this.ctx.createGain();
                    b.type = 'triangle'; b.frequency.setValueAtTime(1800*r, now); b.frequency.exponentialRampToValueAtTime(180*r, now + 0.05/r);
                    bg.gain.setValueAtTime(0.36, now); bg.gain.exponentialRampToValueAtTime(0.001, now + 0.09/r);
                    b.connect(bg); bg.connect(bus); b.start(now); b.stop(now + 0.1/r);

                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4.0;
                    bp.frequency.setValueAtTime(3400*r, now); bp.frequency.exponentialRampToValueAtTime(520*r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.38, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random()*0.4, dur+0.04);
                } catch(e) {}
            }

            // === BOSS 2：腐屍道人 ===
            playCorpsePunch(hitIndex = 0, speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, heavy = hitIndex >= 2;
                    const r = this._rate(slowMo)*(heavy ? 0.84 : 1.0 + hitIndex*0.06), dur = (heavy ? 0.34 : 0.2)/Math.max(0.4, r), bus = this._bus(pan, heavy ? 0.8 : 0.5);
                    const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; sub.type = heavy ? 'sine' : 'triangle';
                    sub.frequency.setValueAtTime((heavy ? 165 : 220)*r, now); sub.frequency.exponentialRampToValueAtTime((heavy ? 34 : 52)*r, now + dur*0.8);
                    sg.gain.setValueAtTime(heavy ? 0.62 : 0.42, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur + 0.02);

                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.0;
                    bp.frequency.setValueAtTime(2800*r, now); bp.frequency.exponentialRampToValueAtTime(420*r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(heavy ? 0.42 : 0.28, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random()*0.4, dur+0.04);
                    if (heavy) this._bubble(now + 0.06/r, r, bus, 0.2);
                } catch(e) {}
            }

            playPoisonGas(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.82/Math.max(0.4, r), bus = this._bus(pan, 0.9);
                    const src = this.ctx.createBufferSource(); src.buffer = this.pinkBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
                    bp.frequency.setValueAtTime(1900*r, now); bp.frequency.exponentialRampToValueAtTime(340*r, now + dur);
                    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.45, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    src.connect(bp); bp.connect(g); g.connect(bus); src.start(now, Math.random()*0.4, dur+0.04);
                    for (let i=0;i<4;i++) this._bubble(now + (0.08+i*0.12)/r, r, bus, 0.16);
                } catch(e) {}
            }

            playPoisonBlast(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.9+speed*0.1), dur = 0.44/Math.max(0.4, r), bus = this._bus(pan, 0.75);
                    const src = this.ctx.createBufferSource(); src.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.6;
                    bp.frequency.setValueAtTime(3100*r, now); bp.frequency.exponentialRampToValueAtTime(380*r, now + dur);
                    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.42, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    src.connect(bp); bp.connect(g); g.connect(bus); src.start(now, Math.random()*0.4, dur+0.04);
                } catch(e) {}
            }

            playPoisonTick(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    this._bubble(this.ctx.currentTime, this._rate(slowMo)*1.15, this._bus(pan, 0.35), 0.12);
                } catch(e) {}
            }

            // === BOSS 3：血狼王 ===
            playWolfClaw(speed = 1, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo)*(0.92+speed*0.1), dur = 0.22/Math.max(0.4, r), bus = this._bus(pan, 0.65);
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.4;
                    bp.frequency.setValueAtTime(3600*r, now); bp.frequency.exponentialRampToValueAtTime(520*r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.55, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random()*0.4, dur+0.04);

                    const gr = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), gg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; gr.type = 'sawtooth';
                    gr.frequency.setValueAtTime(145*r, now); gr.frequency.exponentialRampToValueAtTime(52*r, now + dur*0.85);
                    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420*r;
                    gg.gain.setValueAtTime(0.32, now); gg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    gr.connect(lp); lp.connect(sh); sh.connect(gg); gg.connect(bus); gr.start(now); gr.stop(now + dur + 0.02);
                } catch(e) {}
            }

            playWolfHowl(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.92/Math.max(0.4, r), bus = this._bus(pan, 0.95);
                    [1.0, 1.49].forEach((mult, idx) => {
                        const o = this.ctx.createOscillator(), bp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
                        o.type = idx === 0 ? 'sawtooth' : 'triangle';
                        o.frequency.setValueAtTime(175*mult*r, now);
                        o.frequency.exponentialRampToValueAtTime(340*mult*r, now + dur*0.24);
                        o.frequency.exponentialRampToValueAtTime(130*mult*r, now + dur*0.92);
                        bp.type = 'bandpass'; bp.Q.value = 3.2;
                        bp.frequency.setValueAtTime(650*r, now); bp.frequency.exponentialRampToValueAtTime(1150*r, now + dur*0.3); bp.frequency.exponentialRampToValueAtTime(420*r, now + dur);
                        g.gain.setValueAtTime(0.01, now); g.gain.linearRampToValueAtTime(idx===0 ? 0.34 : 0.22, now + dur*0.14); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        o.connect(bp); bp.connect(g); g.connect(bus); o.start(now); o.stop(now + dur + 0.03);
                    });
                    const sub = this.ctx.createOscillator(), sg = this.ctx.createGain();
                    sub.frequency.setValueAtTime(110*r, now); sub.frequency.exponentialRampToValueAtTime(28*r, now + dur*0.8);
                    sg.gain.setValueAtTime(0.55, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur*0.85);
                    sub.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur);
                } catch(e) {}
            }

            playWolfBite(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), bus = this._bus(pan, 0.72);
                    const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; sub.type = 'triangle';
                    sub.frequency.setValueAtTime(240*r, now); sub.frequency.exponentialRampToValueAtTime(36*r, now + 0.16/r);
                    sg.gain.setValueAtTime(0.66, now); sg.gain.exponentialRampToValueAtTime(0.001, now + 0.22/r);
                    sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + 0.24/r);

                    const snap = this.ctx.createBufferSource(); snap.buffer = this.whiteBuf;
                    const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1850*r; hp.Q.value = 1.4;
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.48, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1/r);
                    snap.connect(hp); hp.connect(ng); ng.connect(bus); snap.start(now, Math.random()*0.4, 0.12/r);
                } catch(e) {}
            }

            playWolfAvatarCharge(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.56/Math.max(0.4, r), bus = this._bus(pan, 0.92);
                    [95, 142].forEach((f, idx) => {
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = idx === 0 ? 'sawtooth' : 'triangle';
                        o.frequency.setValueAtTime(f*r, now);
                        o.frequency.exponentialRampToValueAtTime(f*2.2*r, now + dur);
                        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
                        lp.frequency.setValueAtTime(320*r, now); lp.frequency.exponentialRampToValueAtTime(1600*r, now + dur);
                        g.gain.setValueAtTime(0.01, now); g.gain.linearRampToValueAtTime(idx===0 ? 0.28 : 0.18, now + dur*0.8); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        o.connect(lp); lp.connect(g); g.connect(bus); o.start(now); o.stop(now + dur + 0.03);
                    });
                } catch(e) {}
            }

            playWolfAvatarSlam(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.78/Math.max(0.38, r), bus = this._bus(pan, 0.95);
                    const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                    sh.curve = this.shaperCurve; sub.type = 'sine';
                    sub.frequency.setValueAtTime(155*r, now); sub.frequency.exponentialRampToValueAtTime(24*r, now + dur*0.88);
                    sg.gain.setValueAtTime(0.82, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur + 0.03);

                    const roar = this.ctx.createOscillator(), bp = this.ctx.createBiquadFilter(), rg = this.ctx.createGain();
                    roar.type = 'sawtooth';
                    roar.frequency.setValueAtTime(210*r, now); roar.frequency.exponentialRampToValueAtTime(68*r, now + dur*0.7);
                    bp.type = 'bandpass'; bp.Q.value = 2.6; bp.frequency.setValueAtTime(880*r, now); bp.frequency.exponentialRampToValueAtTime(240*r, now + dur*0.7);
                    rg.gain.setValueAtTime(0.36, now); rg.gain.exponentialRampToValueAtTime(0.001, now + dur*0.75);
                    roar.connect(bp); bp.connect(rg); rg.connect(bus); roar.start(now); roar.stop(now + dur*0.8);

                    const w = this.ctx.createBufferSource(); w.buffer = this.pinkBuf;
                    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(1800*r, now); lp.frequency.exponentialRampToValueAtTime(120*r, now + dur);
                    const wg = this.ctx.createGain(); wg.gain.setValueAtTime(0.58, now); wg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    w.connect(lp); lp.connect(wg); wg.connect(bus); w.start(now, Math.random()*0.4, dur+0.04);
                } catch(e) {}
            }

            // === BOSS 4：千面鬼 ===
            playGhostSlash(hitIndex = 0, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, fin = hitIndex >= 2;
                    const r = this._rate(slowMo) * (1.02 + hitIndex * 0.12), dur = (fin ? 0.24 : 0.16) / Math.max(0.4, r), bus = this._bus(pan, 0.65);
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.6;
                    bp.frequency.setValueAtTime(4800 * r, now); bp.frequency.exponentialRampToValueAtTime(620 * r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(fin ? 0.56 : 0.42, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);

                    [2350, 3680].forEach((f, idx) => {
                        const o = this.ctx.createOscillator(), og = this.ctx.createGain();
                        o.type = idx === 0 ? 'triangle' : 'sine';
                        o.frequency.setValueAtTime(f * r, now); o.frequency.exponentialRampToValueAtTime(f * 0.78 * r, now + dur * 0.8);
                        og.gain.setValueAtTime(fin ? 0.12 : 0.08, now); og.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.82);
                        o.connect(og); og.connect(bus); o.start(now); o.stop(now + dur);
                    });
                } catch(e) {}
            }

            playBlackMist(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.88 / Math.max(0.4, r), bus = this._bus(pan, 0.92);
                    const n = this.ctx.createBufferSource(); n.buffer = this.pinkBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.9;
                    bp.frequency.setValueAtTime(1600 * r, now); bp.frequency.exponentialRampToValueAtTime(260 * r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.01, now); ng.gain.linearRampToValueAtTime(0.48, now + 0.08 / r); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);

                    const o = this.ctx.createOscillator(), og = this.ctx.createGain();
                    o.type = 'sine'; o.frequency.setValueAtTime(128 * r, now); o.frequency.exponentialRampToValueAtTime(52 * r, now + dur);
                    og.gain.setValueAtTime(0.28, now); og.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    o.connect(og); og.connect(bus); o.start(now); o.stop(now + dur + 0.02);
                } catch(e) {}
            }

            playBlink(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), bus = this._bus(pan, 0.42);

                    // 悟空瞬間移動招牌「咻叮！」雙連瞬態高頻彈跳滑音（極致俐落、無拖泥帶水）
                    [0, 0.036 / r].forEach((offset, idx) => {
                        const t0 = now + offset;
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = idx === 0 ? 'sine' : 'triangle';
                        o.frequency.setValueAtTime((idx === 0 ? 1180 : 1650) * r, t0);
                        o.frequency.exponentialRampToValueAtTime((idx === 0 ? 4450 : 5400) * r, t0 + 0.024 / r);
                        o.frequency.exponentialRampToValueAtTime((idx === 0 ? 1720 : 2280) * r, t0 + 0.052 / r);
                        g.gain.setValueAtTime(0.005, t0);
                        g.gain.linearRampToValueAtTime(idx === 0 ? 0.38 : 0.3, t0 + 0.007 / r);
                        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.064 / r);
                        o.connect(g); g.connect(bus);
                        o.start(t0); o.stop(t0 + 0.07 / r);
                    });

                    // 空間折躍微金屬泛音叮聲
                    const ping = this.ctx.createOscillator(), pingG = this.ctx.createGain();
                    ping.type = 'sine';
                    ping.frequency.setValueAtTime(3950 * r, now + 0.03 / r);
                    ping.frequency.exponentialRampToValueAtTime(2950 * r, now + 0.11 / r);
                    pingG.gain.setValueAtTime(0.11, now + 0.03 / r);
                    pingG.gain.exponentialRampToValueAtTime(0.001, now + 0.115 / r);
                    ping.connect(pingG); pingG.connect(bus);
                    ping.start(now + 0.03 / r); ping.stop(now + 0.12 / r);

                    // 終點空氣真空回填「啪！」短促氣壓爆音
                    const popTime = now + 0.044 / r;
                    const pop = this.ctx.createOscillator(), pg = this.ctx.createGain();
                    pop.type = 'sine';
                    pop.frequency.setValueAtTime(360 * r, popTime);
                    pop.frequency.exponentialRampToValueAtTime(64 * r, popTime + 0.055 / r);
                    pg.gain.setValueAtTime(0.42, popTime);
                    pg.gain.exponentialRampToValueAtTime(0.001, popTime + 0.068 / r);
                    pop.connect(pg); pg.connect(bus);
                    pop.start(popTime); pop.stop(popTime + 0.075 / r);

                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 3.2;
                    hp.frequency.setValueAtTime(3800 * r, now); hp.frequency.exponentialRampToValueAtTime(1250 * r, now + 0.075 / r);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.24, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08 / r);
                    n.connect(hp); hp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, 0.095 / r);
                } catch(e) {}
            }

            playDisguise(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.52 / Math.max(0.4, r), bus = this._bus(pan, 0.85);
                    [520, 780, 1180].forEach((f, idx) => {
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = idx === 1 ? 'triangle' : 'sine';
                        const t0 = now + idx * 0.045 / r;
                        o.frequency.setValueAtTime(f * r, t0);
                        o.frequency.exponentialRampToValueAtTime(f * 1.45 * r, t0 + dur * 0.65);
                        g.gain.setValueAtTime(0.001, t0);
                        g.gain.linearRampToValueAtTime(0.14, t0 + 0.025 / r);
                        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.72);
                        o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur * 0.76);
                    });
                    const n = this.ctx.createBufferSource(); n.buffer = this.pinkBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.0;
                    bp.frequency.setValueAtTime(2200 * r, now); bp.frequency.exponentialRampToValueAtTime(480 * r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.32, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);
                } catch(e) {}
            }

            // === BOSS 5：毒寡婦（百毒門外門執事） ===
            playWidowWeb(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.36 / Math.max(0.4, r), bus = this._bus(pan, 0.72);
                    // 毒絲繃緊震弦聲
                    [620, 930, 1480].forEach((f, i) => {
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = i === 0 ? 'sawtooth' : 'triangle';
                        o.frequency.setValueAtTime(f * r, now + i * 0.02 / r);
                        o.frequency.exponentialRampToValueAtTime(f * 0.55 * r, now + dur);
                        const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 1.4 * r; bp.Q.value = 2.5;
                        g.gain.setValueAtTime(0.18 - i * 0.03, now + i * 0.02 / r); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        o.connect(bp); bp.connect(g); g.connect(bus); o.start(now + i * 0.02 / r); o.stop(now + dur + 0.02);
                    });
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const hp = this.ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 3.0;
                    hp.frequency.setValueAtTime(4200 * r, now); hp.frequency.exponentialRampToValueAtTime(900 * r, now + dur * 0.7);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.36, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.75);
                    n.connect(hp); hp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur);
                } catch(e) {}
            }

            playWidowNeedles(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), bus = this._bus(pan, 0.55);
                    for (let i = 0; i < 6; i++) {
                        const t0 = now + i * 0.026 / r;
                        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                        o.type = 'sine';
                        o.frequency.setValueAtTime((2800 + i * 260) * r, t0);
                        o.frequency.exponentialRampToValueAtTime(820 * r, t0 + 0.08 / r);
                        g.gain.setValueAtTime(0.14, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.085 / r);
                        o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 0.09 / r);
                    }
                    const n = this.ctx.createBufferSource(); n.buffer = this.whiteBuf;
                    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600 * r;
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.32, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24 / r);
                    n.connect(hp); hp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, 0.26 / r);
                } catch(e) {}
            }

            playWidowCauldron(pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), dur = 0.85 / Math.max(0.4, r), bus = this._bus(pan, 0.9);
                    const sub = this.ctx.createOscillator(), sg = this.ctx.createGain();
                    sub.type = 'triangle'; sub.frequency.setValueAtTime(145 * r, now); sub.frequency.exponentialRampToValueAtTime(38 * r, now + dur * 0.6);
                    sg.gain.setValueAtTime(0.5, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.65);
                    sub.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur * 0.7);

                    const n = this.ctx.createBufferSource(); n.buffer = this.pinkBuf;
                    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.7;
                    bp.frequency.setValueAtTime(2200 * r, now); bp.frequency.exponentialRampToValueAtTime(320 * r, now + dur);
                    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.46, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                    n.connect(bp); bp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);
                    for (let i = 0; i < 5; i++) this._bubble(now + (0.06 + i * 0.11) / r, r * 1.15, bus, 0.18);
                } catch(e) {}
            }

            playWidowUltimate(isDetonate = false, pan = 0, slowMo = false) {
                if (!this._isAudioEnabled()) return;
                try {
                    this.init(); if (!this.ctx) return;
                    const now = this.ctx.currentTime, r = this._rate(slowMo), bus = this._bus(pan, 0.92);
                    if (!isDetonate) {
                        // 仙門制式靈石高頻晶鳴蓄力
                        [880, 1320, 1760].forEach((f, idx) => {
                            const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                            o.type = 'sine';
                            o.frequency.setValueAtTime(f * r, now);
                            o.frequency.exponentialRampToValueAtTime(f * 1.65 * r, now + 0.46 / r);
                            g.gain.setValueAtTime(0.005, now); g.gain.linearRampToValueAtTime(0.14 - idx * 0.03, now + 0.36 / r); g.gain.exponentialRampToValueAtTime(0.001, now + 0.48 / r);
                            o.connect(g); g.connect(bus); o.start(now); o.stop(now + 0.5 / r);
                        });
                    } else {
                        // 靈石催化黑霧大爆發
                        const dur = 0.82 / Math.max(0.38, r);
                        const sub = this.ctx.createOscillator(), sh = this.ctx.createWaveShaper(), sg = this.ctx.createGain();
                        sh.curve = this.shaperCurve; sub.type = 'sine';
                        sub.frequency.setValueAtTime(180 * r, now); sub.frequency.exponentialRampToValueAtTime(26 * r, now + dur * 0.85);
                        sg.gain.setValueAtTime(0.78, now); sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        sub.connect(sh); sh.connect(sg); sg.connect(bus); sub.start(now); sub.stop(now + dur + 0.03);

                        const n = this.ctx.createBufferSource(); n.buffer = this.pinkBuf;
                        const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
                        lp.frequency.setValueAtTime(2600 * r, now); lp.frequency.exponentialRampToValueAtTime(140 * r, now + dur);
                        const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.55, now); ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
                        n.connect(lp); lp.connect(ng); ng.connect(bus); n.start(now, Math.random() * 0.4, dur + 0.04);

                        const chime = this.ctx.createOscillator(), cg = this.ctx.createGain();
                        chime.type = 'triangle'; chime.frequency.setValueAtTime(2640 * r, now); chime.frequency.exponentialRampToValueAtTime(660 * r, now + 0.32 / r);
                        cg.gain.setValueAtTime(0.22, now); cg.gain.exponentialRampToValueAtTime(0.001, now + 0.35 / r);
                        chime.connect(cg); cg.connect(bus); chime.start(now); chime.stop(now + 0.38 / r);
                    }
                } catch(e) {}
            }

            _bubble(t0, r, bus, vol) {
                const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                o.type = 'sine';
                const f = (260 + Math.random()*240)*r;
                o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f*2.3, t0 + 0.045/r);
                g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01/r); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.055/r);
                o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 0.06/r);
            }

            drawVisualizer(vCtx, w, h, strokeColor = '#38bdf8') {
                vCtx.fillStyle = '#04060a'; vCtx.fillRect(0, 0, w, h);
                vCtx.strokeStyle = 'rgba(148,163,184,0.18)'; vCtx.lineWidth = 1;
                vCtx.beginPath(); vCtx.moveTo(0, h*0.5); vCtx.lineTo(w, h*0.5); vCtx.stroke();
                if (!this.analyser || !this.visData || !this.settings.enabled) return;
                this.analyser.getByteTimeDomainData(this.visData);
                vCtx.strokeStyle = strokeColor; vCtx.lineWidth = 1.5; vCtx.beginPath();
                const sl = w / this.visData.length;
                for (let i = 0; i < this.visData.length; i++) {
                    const y = h*0.5 + ((this.visData[i]-128)/128)*(h*0.46);
                    i === 0 ? vCtx.moveTo(0, y) : vCtx.lineTo(i*sl, y);
                }
                vCtx.stroke();
            }
        }

  global.UnifiedBossVFX = UnifiedBossVFX;
  global.UnifiedBossSFX = UnifiedBossSFX;
})(window);
